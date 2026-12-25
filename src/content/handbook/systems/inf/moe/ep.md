---
uid: sys.inf.moe.ep
kind: unit
title: "专家并行与 all-to-all 推理"
description: "从专家分片、dispatch/combine 字节与延迟推导到 DeepEP/DeepGEMM 内核和 DeepSeek-V3 部署，解释 EP 的收益边界、重叠机制与常见失效条件。"
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

MoE 用稀疏激活压低每 token 计算：DeepSeek-V3 总参数 671B，每 token 只激活约 37B；Kimi K2 总参数 1T，每 token 激活约 32B。但激活参数少不等于推理便宜。专家权重总量仍接近整个模型，解码时每个 token 仍要读取被选中专家的权重，而这些专家分片在多张 GPU 上；token 要先 dispatch 到专家所在卡，算完再 combine 回原卡，形成专家并行（Expert Parallelism，EP）特有的 all-to-all 通信。推理系统同时受三件事挤压：每卡放得下分到的专家权重、放得下 KV cache、每层 dispatch/combine 不拖慢流水线。本单元从推理阶段回答：专家如何放置、EP 度如何与显存和 batch 耦合；dispatch/combine 为什么必须与专家 GEMM 重叠；DeepEP/DeepGEMM 提供什么；批大小、序列长度与专家热度如何改变 EP 收益；attention 与 expert 的分片差异在哪里。

学完本单元，你应能：① 写出每卡专家权重、每层 all-to-all 字节与通信时间，并手算给定配置；② 解释 dispatch/combine 数据流、FP8 dispatch 与 BF16 combine 的字节差异以及 FP8 细粒度量化约束；③ 推导 all-to-all 与专家 GEMM 的算术强度，判断瓶颈在链路、HBM 还是 Tensor Core；④ 描述 DeepEP 高吞吐/低延迟路径、DeepGEMM 与 DeepSeek-V3 的两阶段部署；⑤ 识别“激活参数少就省显存”“EP 越大越好”“带宽够就不慢”等误区。

## 先修与直觉

先修包括 [混合专家模型（MoE）](topic:core.arch.moe) 的路由与共享专家、[分布式推理与分离部署](topic:sys.inf.distributed) 的 TP/PP/DP、[KV Cache 与自回归解码](topic:sys.inf.kv) 的容量模型，以及 [专用加速器与互联](topic:sys.hw.accelerators) 的 NVLink/RDMA 拓扑。训练侧通信可参考 [专家并行与 All-to-All 通信](unit:sys.train.moe.comm)，本单元只讨论推理。

直觉上，attention 像“每张卡各自保管对话记忆”的桌子，请求的 KV 留在本地；专家像一排只做特定菜品的厨房，token 是外卖单，先 dispatch 到目标厨房，做完再 combine 回原桌。EP 用 token 的网络往返换取每卡专家权重下降和专家批大小上升。这个直觉有三个边界：每层有同步屏障，步时间由最热 rank 决定；通信与计算争用 SM 和网络（DeepSeek-V3 在 H800 上为通信保留 132 个 SM 中的 20 个，DeepEP 的 dispatch/combine 也需要 SM）；EP 不切 KV，KV 仍留在 attention 所在 rank，Wide-EP 用 DP attention 复制后才扩大总 KV 容量。

## 定义、符号与假设

设每层 $E$ 个路由专家、top-$k$、$L_{\text{moe}}$ 个 MoE 层、隐藏维度 $d$、专家中间维度 $d_{\text{ff}}$。SwiGLU 专家经门控/上/下三组矩阵，单专家权重 $P_e\approx 3dd_{\text{ff}}$ 个参数，每元素 $b_w$ 字节时 $s_e=P_e b_w$ 字节。EP 度为 $N_{\text{ep}}$，物理槽位数（含副本）为 $R$，每卡平均专家数 $R/N_{\text{ep}}$。仅计路由专家时

$$
M_{\text{exp/gpu}} \approx \frac{R}{N_{\text{ep}}}\,L_{\text{moe}}\,s_e,\qquad
M_{\text{gpu}} = M_{\text{attn}} + M_{\text{exp/gpu}} + M_{\text{kv}} + M_{\text{buf}}.
$$

**定义（EP、Wide-EP、dispatch/combine）**：EP 把每层专家分片到 $N_{\text{ep}}$ 张卡，token 按路由经 all-to-all 发往目标卡；Wide-EP 把 EP 与 attention 数据并行（DP）组合，attention 在各 DP 组复制并各自保存 KV，专家在大 EP 组共享（DeepSeek-V3 解码的 EP320+DP80、vLLM 的 `--enable-expert-parallel` 即此类）。某层 rank $r$ 持有 $B$ 个 token，dispatch 把隐状态及路由元数据发往专家所在卡，combine 把专家输出按路由权重重加并送回源卡。

| 符号 | 含义 | 约定 |
| --- | --- | --- |
| $E,k$ | 每层路由专家数、top-$k$ | 不含共享专家；解码可把共享专家并计 |
| $B$ | 单 rank 一步发出的 token 数 | 总 batch $B_{\text{tot}}=N_{\text{ep}}B$ |
| $b_{\text{disp}},b_{\text{comb}}$ | dispatch/combine 每元素字节 | FP8 dispatch 取 1，BF16 取 2 |
| $\mathrm{BW}_{\text{eff}}$ | 每 rank 有效链路带宽 | 注明 NVLink/IB、单向/双向与协议开销 |
| $\alpha$ | 单次 all-to-all 固定延迟 | 小消息主导，随拓扑与 rank 数变化 |
| $F_{\text{eff}}$ | 专家 GEMM 有效算力 | 低于标称峰值，受 shape/精度/占用率影响 |
| $\rho$ | 最热 rank 负载 / 平均负载 | 第 2 单元负载均衡使用 |

算例中的硬件数字均为明确标注的示例假设，不把厂商标称峰值当作有效算力。

## 机制推导：专家放置、all-to-all 与重叠

### 每卡权重与 EP 度

无冗余时 $R=E$，$M_{\text{exp/gpu}}=(E/N_{\text{ep}})L_{\text{moe}}s_e$。DeepSeek-V3 公开配置：$d=7168$、$d_{\text{ff}}=2048$、$E=256$、58 个 MoE 层、FP8 每参数 1 字节。单专家 $3\times7168\times2048=44{,}040{,}192$ 参数，约 44.04 MB；全部路由专家 $256\times58\times44.04\text{ MB}\approx653.9\text{ GB}$，加共享专家约 2.55 GB，合计约 656.4 GB，与 671B 总量级吻合——MoE 省的是 FLOPs，不是权重容量。

| EP 度 | 每卡专家/层（$R=256$） | 每卡路由专家权重（58 层，FP8） | 说明 |
| ---: | ---: | ---: | --- |
| 32 | 8 | 20.43 GB | 预填充常用；每专家批较大 |
| 64 | 4 | 10.22 GB | 通信域扩大 |
| 128 | 2 | 5.11 GB | 权重更低，同步更多 |
| 320 | 0.8（平均） | 2.04 GB | 解码规模；每卡约 1 槽位 |

DeepSeek-V3 解码用 320 卡、256 路由专家，另 64 槽位用于冗余与共享专家，每卡约 $58\times44.04\text{ MB}=2.55\text{ GB}$ 专家权重。EP 度提高释放每卡专家显存，可换更大 KV 或 batch；但 attention 权重、KV、激活与通信缓冲占比上升，边际收益下降。

### dispatch/combine 的字节与时间模型

每 rank 每层忽略元数据的发送字节为

$$
S_{\text{disp}}=Bkdb_{\text{disp}},\qquad
S_{\text{comb}}=Bkdb_{\text{comb}},\qquad
S=Bkd(b_{\text{disp}}+b_{\text{comb}}).
$$

每个 token 向 $k$ 个专家各发一份隐状态；元数据（专家编号、路由权重、源下标，典型 $4+4$ 字节）在 $d$ 较大时可忽略。均衡时每 rank 收发近似相等。通信时间用延迟—带宽模型：

$$
T_{\text{a2a}}\approx \alpha+\frac{S}{\mathrm{BW}_{\text{eff}}}.
$$

分层拓扑可拆为节点内 NVLink 段与跨节点 IB 段，$S_{\text{local}}$ 取决于专家放置与路由局部性。专家计算时间为

$$
T_{\text{exp}}\approx \frac{6Bkdd_{\text{ff}}}{F_{\text{eff}}},
$$

其中 6 是三门 GEMM 的乘加因子；均衡放置下每 rank 平均处理 $Bk$ 个 token-专家对，所以 $T_{\text{exp}}$ 不显含 $N_{\text{ep}}$，但 $F_{\text{eff}}$ 随每专家批大小与分组形状变化。两者相除得与 $k$ 无关的 all-to-all 算术强度：

$$
\mathrm{AI}_{\text{a2a}}=\frac{6Bkdd_{\text{ff}}}{Bkd(b_{\text{disp}}+b_{\text{comb}})}
=\frac{6d_{\text{ff}}}{b_{\text{disp}}+b_{\text{comb}}}.
$$

$d_{\text{ff}}=2048$、FP8 dispatch 与 BF16 combine（$1+2=3$ 字节）时约 4096 FLOP/Byte。若跨节点有效 25 GB/s、有效算力 600 TFLOPS，拐点 $600\times10^{12}/(25\times10^9)=24{,}000$ FLOP/Byte，all-to-all 带宽受限；若都在节点内 NVLink（假设有效 150 GB/s），拐点降到 4000 FLOP/Byte，计算与通信接近。权重访存强度则取决于每专家被多少 token 复用：$n_e$ 个 token 时

$$
\mathrm{AI}_{\text{weight}}\approx\frac{6n_edd_{\text{ff}}}{3dd_{\text{ff}}b_w}=\frac{2n_e}{b_w}.
$$

按 H800 量级数量级假设（FP8 稠密约 1.98 PFLOPS、HBM 约 3.35 TB/s），计算/带宽拐点约 295 token/专家；DeepSeek-V3 报告解码每专家 batch 通常不超过 256 token，瓶颈在访存而非计算。该阈值随 GPU 与有效算力移动，不是固定常数。

### 批大小、序列长度与专家热度

- **批大小**：固定每卡 $B$ 时，$S$ 与 $T_{\text{exp}}$ 都随 $B$ 线性增长，吞吐可线性扩展但固定延迟被摊薄；$B$ 很小时 $\alpha$ 与低占用率主导，EP 的收益被通信吃掉。固定全局 batch 时提高 EP 会让每卡 $B$ 下降，单请求延迟未必改善，收益主要在显存与总吞吐。
- **序列长度**：预填充每请求贡献 $n$ 个 token，长序列推高 $B$ 与每专家批，使专家 GEMM 更接近 compute-bound，all-to-all 变成大消息带宽问题；同时 attention 与 KV 增长，长上下文瓶颈会从专家通信转向 attention/KV。解码每请求每步通常 1 个 token（或 MTP 少量 token），$B$ 受并发数限制；上下文变长主要增加 KV 读取，expert all-to-all 的每 token 载荷仍近似 $kd$。
- **专家热度**：均匀路由只是理想。若某 rank 收到 $\rho$ 倍平均 token，其专家计算与收发量都按 $\rho$ 增长；每层同步屏障使整组步时间由最热 rank 决定，热点集中在同一节点还会放大该节点 ingress/egress。

### 与专家 GEMM 的重叠

不重叠时单层 $T_{\text{layer}}=T_{\text{attn}}+T_{\text{a2a}}+T_{\text{exp}}$。用两个微批交错，使一个微批的 dispatch/combine 与另一个微批的 attention/专家计算并行时，

$$
T_{\text{layer}}^{\text{overlap}}
=\max\!\left(T_{\text{attn}}+T_{\text{exp}},\;T_{\text{a2a}}\right),
$$

加速比为 $(T_{\text{attn}}+T_{\text{exp}}+T_{\text{a2a}})/\max(\cdots)$，理论上界为 2（两项相等时），实际受依赖、缓冲、SM 争用与调度限制。若只有专家 GEMM 与通信重叠而 attention 串行，则下界为 $T_{\text{attn}}+\max(T_{\text{exp}},T_{\text{a2a}})$，收益更小。DeepSeek-V3 预填充同时处理两个计算量相近的微批，让一个微批的 attention+MoE 与另一个微批的 dispatch/combine 重叠；解码让一个微批的 attention 与另一个微批的 dispatch+MoE+combine 重叠。vLLM 的 Dual-Batch Overlap（DBO）先 all-reduce 判断微批是否值得，再由两个 microbatch worker 线程在模块化 MoE all-to-all 内核的让出点交替，从而在通信占比较大的高 EP 度 decode 中提高利用率。重叠并非免费：需要额外缓冲、图捕获、微批切分与同步控制，且可能提高单请求延迟。

单层 EP 推理的简化流程：

```text
输入: 本 rank 的 B 个 token 隐状态 X[B,d]；路由 expert_id[B,k]、weight[B,k]；
      本地专家权重 W_local；EP 组大小 N_ep；dispatch/combine 精度
输出: 聚合后的层输出 Y[B,d]
1 若 FP8 dispatch: 按 1×128 块量化 X → (X_q, scale)
2 统计各目标 rank 的 token-专家数，all-to-all 交换计数
3 dispatch: 发送 (X_q/X, scale, 源 token 下标, 路由权重)
4 各 rank 按专家分组，运行 grouped GEMM（SwiGLU 三门）
5 combine: 专家输出以 BF16 发回源 rank，按路由权重重加 k 路
6 return Y
复杂度: 通信 O(B k d (b_disp+b_comb)) 字节/rank/层；
        计算 O(B k d d_ff) FLOPs/rank/层；缓冲 O(B k d) 元素
```

### attention 与 expert 的 KV/权重分片差异

| 维度 | attention（TP/DP/SP） | expert（EP） | 后果 |
| --- | --- | --- | --- |
| 切分对象 | 头、层、序列；MLA 处理潜向量投影 | 每层 $E$ 个专家权重 | 注意力权重小、KV 大；专家权重大、每 token 用少部分 |
| 常用并行 | 机内 TP、DP 复制 attention、SP 切序列 | 跨节点 EP；Wide-EP 用 DP attention + 大 EP | TP 过大会增加每层 all-reduce；EP 需要 all-to-all 与均衡 |
| KV 归属 | 留在 attention rank；TP 按头分片，DP 每组一份 | EP 不切 KV；token 算完回原 attention rank | 总 KV 容量随 DP/TP 变化，不能靠 EP 扩容；EP 释放的显存可反哺 KV |
| 通信模式 | 每层 TP all-reduce/all-gather，通常限于 NVLink 域 | 每 MoE 层 dispatch/combine，token 驱动，可跨 IB | TP 与 EP 网络需求不同，避免跨节点 TP |
| 负载特征 | 头/序列较均匀，长上下文 KV 读取主导 | 路由随内容变化，热点导致长尾 | attention 适合复制扩批，expert 需冗余/迁移 |

DeepSeek-V3 解码是典型：attention TP4+SP 与 DP80，MoE EP320。TP 只做到 4 以限制 all-reduce；80 个 attention DP 组各自保存 KV 与 batch；320 卡共享 EP。vLLM 也指出 MLA 下 TP 会重复保存潜向量投影，而 DP attention 让各 rank 有独立 latents 与更大有效 batch，因此 Wide-EP 采用 EP+DP 而非单纯加大 TP。

## 内核与协议：DeepEP、DeepGEMM 与 FP8

**DeepEP** 是 DeepSeek 开源的专家并行 all-to-all 通信库。2025 年最初设计把内核分为高吞吐路径（训练/预填充，NVLink+RDMA，追求带宽）与低延迟路径（decode，小批量，跨节点 RDMA，支持 FP8 dispatch，hook 式通信—计算重叠）。当前 V2（README 为 2026 年 V2.6）把两类 API 统一到 `EPBuffer`，改用 NCCL Gin 后端并移除 NVSHMEM，新增分析式 SM/QP 估算、延迟 epilogue、缓存展开布局、可选 FP32 combine 输出、128 元素 combine 对齐，以及 NVLink 上冗余专家权重交换与梯度交换原语（`lb_prefetch_weights`、`lb_reduce_grads`、跨 scale-out EP 组的 `lb_get_redundancy_mapping`）。仓库明确：dispatch/combine 仍需要 GPU SM，zero-SM RDMA EP 尚不支持；实验分支在探索 zero-copy、更少 SM、PCIe/NVFP4 等。接口上 dispatch 接受 BF16 或 FP8（数据+scale 二元组），combine 输入必须是 BF16、可选 FP32 输出，并用 expanded layout 把各专家 token 连续排布以便 grouped GEMM。推理需注意：FP8 dispatch 让 dispatch 载荷减半，但 combine 常仍为 BF16；通信占用 SM，与计算争用资源；计数交换与同步需要所有 rank 参与，空闲 rank 也可能执行 dummy 工作，这正是 PD 分离在 EP 中特别有价值的原因。

**DeepGEMM** 是 DeepSeek 开源的高性能张量核 GEMM 库。当前 README（2026）称其覆盖 FP8、FP4、BF16 GEMM、融合 MoE（Mega MoE）、MQA scoring 等内核，通过 DeepJIT 运行时编译，要求 SM90/SM100。2025-04 它在 H800 上报告的 FP8 GEMM 峰值 1550 TFLOPS 是特定形状与配置下的结果；2025-07 起支持 SM90/SM100 并重构 JIT。vLLM 在 2025-12 大规模服务博客中已默认启用 DeepGEMM。DeepSeek-V3 报告的 FP8 配方是细粒度量化：激活按 1×128 tile、权重按 128×128 block 取缩放因子，Tensor Core 部分累积后按 128 元素间隔提升到 CUDA Core 做 FP32 累加；报告指出 H800 的 FP8 累积精度约 14 bit。FP8 因此不是“换成一字节就结束”，而是量化粒度、缩放布局、累加精度与内核形状共同决定的系统问题。

| 后端/内核 | 用途 | 特征 | 适用条件与边界 |
| --- | --- | --- | --- |
| DeepEP 高吞吐 | 训练、预填充、大批量 | NVLink+RDMA，大消息 | 大 batch 摊薄固定开销；占 SM |
| DeepEP 低延迟 | decode、小批量 | 跨节点 RDMA、FP8 dispatch、hook | 小消息延迟敏感；仍需 SM；需对齐缓冲 |
| vLLM DBO+DeepEP | 高 EP 度 decode | 双微批交替通信与计算 | 需微批阈值与图捕获；单请求延迟可能增加 |
| NCCL AllGather-ReduceScatter | 通用 EP 备选 | 以 all-gather+reduce-scatter 模拟 | 易部署，通常比专用 all-to-all 多流量/同步 |
| DeepGEMM grouped FP8 GEMM | 专家 GEMM、MLA | 变长 M、FP8/FP4/BF16 | 受架构、布局、缩放格式与数值精度约束 |

## 手算示例：EP=32 的单层 all-to-all 与重叠收益

**示例假设**：DeepSeek-V3 量级配置 $d=7168$、$d_{\text{ff}}=2048$、$E=256$、$k=8$、58 个 MoE 层、FP8 权重；$N_{\text{ep}}=32$；decode 每 rank 每步发出 $B=64$ 个 token；dispatch FP8（1 字节）、combine BF16（2 字节）；每 rank 有效链路 25 GB/s（约 400 Gbps 标称的 50%，仅示例）；有效算力 600 TFLOPS；固定延迟 $\alpha=0.01$ ms。

**1. 每卡权重**：每卡每层 $256/32=8$ 个专家，$8\times58\times44.04\text{ MB}=20.43\text{ GB}$；若 $R=288$（32 冗余），每卡 9 个/层，22.99 GB，多 2.55 GB（详见第 2 单元）。

**2. 字节**：

$$
S_{\text{disp}}=64\times8\times7168\times1=3{,}670{,}016\text{ B}\approx3.67\text{ MB},
$$

$$
S_{\text{comb}}=64\times8\times7168\times2=7{,}340{,}032\text{ B}\approx7.34\text{ MB},
$$

合计 11.01 MB/rank/层；元数据 $64\times8\times8=4\text{ KB}$ 可忽略。若 dispatch 用 BF16，则合计 14.68 MB；FP8 dispatch 把总量从 $4d$ 降到 $3d$，约省 25%。

**3. 通信时间**：

$$
T_{\text{a2a}}\approx 0.01+\frac{11.01\times10^6}{25\times10^9}
=0.450\text{ ms}.
$$

NVLink 有效 150 GB/s 时 $T_{\text{a2a}}\approx0.01+0.073=0.083\text{ ms}$。

**4. 专家批与计算**：总 token $32\times64=2048$，token-专家对 $2048\times8=16{,}384$；每 rank 512 对，每专家 $512/8=64$ 个 token（$E=256,k=8$ 时恰等于 $B$）。$\mathrm{FLOPs}=512\times6\times7168\times2048\approx45.10\text{ GFLOP}$，

$$
T_{\text{exp}}=\frac{45.10\times10^9}{600\times10^{12}}\approx0.075\text{ ms}.
$$

**5. 重叠**：设 $T_{\text{attn}}=0.05$ ms。串行 $0.05+0.45+0.075=0.575$ ms；完全重叠 $\max(0.05+0.075,0.45)=0.45$ ms，加速 1.28×；仅专家 GEMM 重叠则 $0.05+\max(0.45,0.075)=0.50$ ms，加速 1.15×。NVLink 假设下串行 $0.208$ ms、完全重叠 $0.125$ ms，加速 1.66×。链路越快，通信占比越低，重叠收益绝对值越小，但计算与通信更接近平衡，系统对批大小与调度更敏感。

| $B$（token/rank） | 总 token/步（EP32） | dispatch/rank | combine/rank | 通信@25GB/s | 每专家 token | 计算@600TFLOPS |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 16 | 512 | 0.92 MB | 1.84 MB | 0.12 ms | 16 | 0.019 ms |
| 64 | 2048 | 3.67 MB | 7.34 MB | 0.45 ms | 64 | 0.075 ms |
| 256 | 8192 | 14.68 MB | 29.36 MB | 1.77 ms | 256 | 0.301 ms |

$B=64$ 时每专家 64 个 token 远低于约 295 token 的 FP8 拐点，故专家 GEMM 访存受限，而跨节点 all-to-all 又可能带宽受限；这正是“EP 度提高释放显存，但必须重叠通信并保持专家批”的量化依据。

## 变体、比较与权衡

| 方案 | 权重放置 | 主要通信 | 优势 | 代价/适用 |
| --- | --- | --- | --- | --- |
| 纯 TP | 每个专家矩阵按 TP 切分 | 每层 all-reduce/all-gather | 成熟；机内 NVLink 低延迟 | 每卡仍放全部专家的 1/TP；跨节点 TP 慢；MLA 投影重复 |
| 标准 EP | 每卡 $E/N_{\text{ep}}$ 个专家 | dispatch/combine | 专家权重分散，专家批可合并 | 依赖均衡与 all-to-all；KV 不随 EP 扩展 |
| Wide-EP（EP+DP attention） | attention 按 DP 复制；专家大 EP 分片 | EP 大 all-to-all | 总 KV 与有效 batch 上升，MLA 友好 | 大 EP 组、高带宽网络、路由/均衡复杂 |
| PD 分离 + EP | 预填充/解码池各自选 EP 度 | 池内 all-to-all + 跨池 KV 传输 | 预填充不阻塞解码，可按阶段配 EP/冗余 | KV 传输、池配比与路由复杂 |
| Attention–expert 解耦 | attention 节点与 expert 节点独立池 | 每层 M2N | 独立扩缩、异构硬件、提高 FFN 批 | 每层跨节点传输、流水复杂（见第 3 单元） |

选择先看瓶颈：单卡放不下专家权重或需更大 KV，优先提高 EP/Wide-EP；长预填充阻塞解码，加入 PD 分离；attention 与 FFN 负载长期失配或需异构部署，再考虑模块解耦。DeepSeek-V3 预填充用 EP32（每卡 8 专家、批大、效率高），解码用 EP320（每卡约 1 专家、释放显存给 KV、低延迟链路），两阶段最优 EP 度完全不同；Kimi K2 在 128 张 H200 上用 1P1D（4 个预填充节点 + 12 个解码节点）与大规模 EP，也是同一模型按阶段配置不同并行的例子。

## 常见误区、反例与失效条件

1. **误区：激活参数少，显存和带宽都省。** DeepSeek-V3 每 token 只激活约 37B，但总权重 671B；解码时被选专家仍要整块读权重。激活稀疏省的是 FLOPs，不减少专家权重总量；每专家批小时权重读取使 decode 访存受限。EP 只是把权重摊到更多卡，不缩小总权重。
2. **误区：EP 度越高越好、吞吐线性增长。** 提高 EP 减少每卡专家权重，但 all-to-all 的 rank 数、同步、热点概率、链路跳数与 SM 争用都上升；固定总 batch 时每卡 token 下降、每专家批变小、grouped GEMM 效率下降。预填充 EP32 与解码 EP320 的差异说明最优 EP 度由阶段、batch、KV 与网络共同决定。
3. **误区：all-to-all 只是带宽问题。** 小消息下 $\alpha$ 与协议开销主导；dispatch/combine 需要计数交换、同步与 SM。DeepSeek-V3 为通信占用 20/132 个 SM，DeepEP 当前版本也明确 dispatch/combine 仍需 GPU SM、zero-SM RDMA EP 不支持。空闲 rank 的 dummy 工作与热点屏障等待都不是加带宽能消除的。
4. **误区：attention 与 expert 可以用同一套并行切分。** KV 随上下文在请求维度增长，TP 切头、DP 复制 attention，KV 留在 attention rank；EP 只切专家，不会把 KV 分到更多卡。把 attention 也按 EP 切、或把 TP 拉到跨节点，会把每层 all-reduce 放在慢链路上；MLA 下 TP 还会重复潜向量投影。Wide-EP 的“DP attention + 大 EP”就是为避免这种错误组合。
5. **误区：FP8 dispatch+DeepGEMM 一定更快。** FP8 dispatch 只把 dispatch 载荷减半，combine 仍常为 BF16，总字节从 $4d$ 降到 $3d$（25%）；量化/反量化、scale 布局、对齐都有成本。DeepGEMM 的 1550 TFLOPS 是 H800 特定形状实测，小 batch、非对齐形状、SM90/SM100 之外架构或与通信争用 SM 时收益可能消失。
6. **误区：重叠免费。** 微批切分、额外缓冲、图捕获与同步增加复杂度；DBO 需先判断微批是否有益。重叠可能提高吞吐，却未必降低单请求延迟。

**其他失效条件**：$E$ 不能被 $N_{\text{ep}}$ 整除或放置不均，导致每卡负载不同；热点专家在远端导致接收量激增；计数缓冲未按 `num_max_tokens_per_rank` 预留而溢出；FP8 缩放格式（SM90 的 FP32 与 SM100 的 packed UE8M0）与内核不匹配；通信库与 CUDA/NCCL 版本不兼容；长预填充与短解码混批，某个微批拖慢整组。

## 2024 年后的前沿与开放问题

**DeepSeek-V3 技术报告**（技术报告/预印本，2024，arXiv:2412.19437）给出 671B/37B、256 路由 + 1 共享专家、top-8、FP8 配方与两阶段 EP：预填充最小 4 节点 32 GPU（attention TP4+SP+DP8、MoE EP32、32 冗余专家、双微批重叠），解码最小 40 节点 320 GPU（attention TP4+SP+DP80、MoE EP320、每卡一槽位、64 槽位用于冗余与共享、IB 直连点对点与 IBGDA）；还给出 node-limited routing（每 token 最多发往 4 节点）与跨节点 all-to-all 内核，并建议把通信从 SM 卸载到专用协处理器。**DeepEP 仓库**（开源项目，2025 起，V2.6 文档 2026）统一高吞吐/低延迟 API、支持 FP8 dispatch 与冗余专家 NVLink 权重交换，同时说明 dispatch/combine 需要 SM、zero-SM 尚不支持。**DeepGEMM 仓库**（开源项目，2025 起，2026 扩展）从 FP8 扩展到 FP4/BF16 与 Mega MoE；H800 上 1550 TFLOPS 是内核级实测，说明低精度 GEMM 高度依赖形状、缩放布局与架构。**vLLM 大规模服务博客**（官方博客，2025-12-17）在 CoreWeave H200 + InfiniBand ConnectX-7 集群报告 2.2k tokens/s/H200 的持续吞吐，归因于 Wide-EP、DBO、EPLB、DeepGEMM 与 DeepEP 集成，属特定模型/硬件/负载下的生产级结果。**MegaScale-Infer**（预印本，2025，arXiv:2504.02263）把 attention 与 FFN 在同层解耦，用 ping-pong 流水与 M2N 通信提高每 GPU 吞吐，详见第 3 单元。

开放问题：① 通信从 SM 卸载到什么粒度，能否兼顾低延迟与计算资源释放；② 高吞吐/低延迟内核能否按 batch 与拓扑自动选择；③ 弹性 EP 与专家迁移如何与 in-flight 请求、CUDA Graph 和路由一致性协同；④ FP8/FP4 dispatch 与 combine 的数值契约、缩放布局与确定性如何统一；⑤ PD 分离、长上下文、MTP/投机解码叠加时，EP 度、冗余与 KV 容量如何联合优化；⑥ 跨厂商 GPU/加速器（仓库已出现 Ascend 版本与 ROCm/MORI 分支）的 all-to-all 语义与性能如何可移植。

## 自测与面试追问

以下 5 题按概念、计算、推导、设计与诊断递进，用于自测，非企业真题。

**1. 概念：为什么 MoE 解码瓶颈往往不是“激活参数少”的 FLOPs，而是显存或 all-to-all？** 激活参数只决定每 token FLOPs；每 token 仍要读被选专家权重，专家批小时权重访存无法摊薄，decode 常受 HBM 访存限制。专家分布在不同卡上又有 dispatch/combine 的 all-to-all，链路慢或消息小时成为另一瓶颈。EP 释放每卡显存，但不消除总权重与通信。

**2. 计算：EP=32、$B=64$、$k=8$、$d=7168$、FP8 dispatch/BF16 combine、有效带宽 25 GB/s、有效算力 600 TFLOPS，求每 rank 每层通信字节、时间、每专家 token 与计算时间。** dispatch 3.67 MB、combine 7.34 MB、合计 11.01 MB；时间约 $0.01+11.01/25=0.45$ ms；总 token 2048、token-专家对 16384、每 rank 512 对、每专家 64 token；FLOPs $512\times6\times7168\times2048\approx45.1$ GFLOP，时间约 0.075 ms。跨节点下通信约为计算 6 倍；换 NVLink 假设后两者接近。

**3. 推导：all-to-all 算术强度为何与 $k$ 无关？与权重访存强度有何不同？** 每 token-专家计算 $6dd_{\text{ff}}$、通信字节 $d(b_{\text{disp}}+b_{\text{comb}})$，$k$ 抵消，得 $6d_{\text{ff}}/(b_{\text{disp}}+b_{\text{comb}})$。权重访存强度 $2n_e/b_w$ 取决于每专家被多少 token 复用：$n_e$ 小时访存主导，$n_e$ 大时才接近计算受限；前者由链路与精度决定，后者由 batch/路由决定。

**4. 设计：为什么 DeepSeek-V3 预填充用 EP32、解码用 EP320？解码降回 EP32 会怎样？** 预填充序列长、每卡 token 多、每专家批大，EP32 已有足够工作量且避免过大 all-to-all/同步；解码每卡 token 少、KV 压力大、每卡少放专家才能释放显存给 KV，所以 EP320。降低解码 EP 会增加每卡专家权重、压缩 KV 与并发，可能使 batch/每专家批更小；rank 数减少降低全交换延迟，但总 token 不变时每卡发送量上升。是否值得需按 KV 需求、TPOT SLO 与网络用容量模型和实测比较。

**5. 诊断：高峰时 TPOT P99 上升但平均吞吐变化不大，部分 rank GPU 利用率更低，看哪些指标、可能原因？** 看每层每 rank token-专家计数与 max/mean、热点专家、dispatch/combine 时间（均值/P99）、专家等待/屏障时间、SM 占用、NVLink/IB 流量与重传、每专家批大小、空闲 rank 的 dummy。可能原因：路由热点、专家放置不均/跨域、热点未复制或迁移、某 DP 组 prefill 请求拖慢整个 EP 组、重叠退化、批变小导致 GEMM 低占用；解决见 [专家负载均衡、冗余与迁移](unit:sys.inf.moe.balance)。

## 参考资料

- [DeepSeek-V3 Technical Report](source:deepseek-v3-2024)：技术报告/预印本（2024，arXiv:2412.19437）；671B/37B、256+1 专家、top-8、FP8、EP32/EP320、冗余专家与 IBGDA。
- [deepseek-ai/DeepEP repository](source:deepep-repo)：开源项目（2025 起，V2.6 文档 2026）；高吞吐/低延迟 all-to-all、FP8 dispatch、NVLink 冗余专家权重交换、SM 边界。
- [deepseek-ai/DeepGEMM repository](source:deepgemm-repo)：开源项目（2025 起，2026 扩展）；FP8/FP4/BF16 GEMM、Mega MoE、H800 1550 TFLOPS 内核级报告。
- [vLLM Large Scale Serving: DeepSeek @ 2.2k tok/s/H200 with Wide-EP](source:vllm-large-scale-serving-blog)：官方博客（2025-12-17）；Wide-EP、DBO、EPLB、DeepGEMM 默认与 DeepEP 集成，特定 H200 集群结果。
- [MegaScale-Infer: Serving Mixture-of-Experts at Scale with Disaggregated Expert Parallelism](source:megascale-infer)：预印本（2025，arXiv:2504.02263）；attention/FFN 解耦、ping-pong 与 M2N，详见第 3 单元。
- [DeepSeekMoE: Towards Ultimate Expert Specialization in Mixture-of-Experts Language Models](source:deepseek-moe-2024)：同行评议（ACL 2024）；细粒度专家与共享专家背景。

## 覆盖检查与边界

本单元覆盖 `sys.inf.moe.ep` 全部要点：① 专家放置与 EP 度同显存、batch、每卡权重的关系（$M_{\text{exp/gpu}}$、DeepSeek-V3 数值与 EP 度表）；② top-k 路由的 all-to-all、dispatch/combine 字节延迟模型及与专家 GEMM 重叠的推导；③ DeepEP/DeepGEMM 的 dispatch/combine、FP8 dispatch 与 FP8 GEMM 内核及 SM/Layout 边界；④ 批大小、序列长度、专家热度对 EP 收益的影响；⑤ attention 与 expert 的 KV/权重分片差异及 Wide-EP/DP attention 落点。

边界：训练侧专家并行通信、梯度重叠、容量因子/辅助损失/专家放置算法归 [混合专家（MoE）训练系统](topic:sys.train.moe)（通信见 [专家并行与 All-to-All 通信](unit:sys.train.moe.comm)），本单元只在推理部署语境引用；通用 TP/PP/PD 分离、KV 传输与路由归 [分布式推理与分离部署](topic:sys.inf.distributed)；KV cache 的分页、容量与前缀复用归 [KV Cache 与自回归解码](topic:sys.inf.kv)，其驱逐、分层池化与生命周期归 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)；负载均衡、冗余专家、EPLB 与迁移归 [专家负载均衡、冗余与迁移](unit:sys.inf.moe.balance)；attention–expert 解耦、专家分页与主机/SSD 卸载归 [Attention–Expert 解耦与专家分页](unit:sys.inf.moe.disagg)。本单元不重复这些单元的长段推导。

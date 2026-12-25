---
uid: sys.train.parallel.ep
kind: unit
title: "专家并行（EP）"
description: "推导 MoE 路由、容量因子与 dispatch/combine all-to-all 的通信量，比较 EP、TP、DP 的分工与专家放置约束，手算 64 专家 8 卡 EP 的负载、丢 token 与专家计算，并列出 2024+ 系统进展。"
order: 5
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

混合专家（Mixture-of-Experts，MoE）用少量激活参数扩展总参数量：671B 总参数的 MoE 每 token 只激活约 37B 参数。但专家 FFN 是 $E$ 个独立专家，每个 token 只路由到其中 top-$k$ 个。把专家放在不同 GPU 上、按 token 路由做 all-to-all，就得到**专家并行（Expert Parallelism，EP）**：不线性增加单 token 计算即可扩展总参数量，代价是负载不均、通信热点、容量因子与专家放置问题。本单元回答：**EP 切分什么、token 如何找到专家、通信量怎么算、容量因子如何影响丢 token、专家如何与 TP/DP 组合？**

学完应能：① 写出门控 top-$k$ 与 dispatch/combine all-to-all 流程；② 掌握容量因子、token 丢弃与负载均衡损失（含 2024+ 细粒度/共享专家、无辅助损失均衡、EPLB/DeepEP 方向）；③ 推导每层每卡 all-to-all 字节量并解释负载不均与缓解手段；④ 说明 EP 与 TP/DP/PP 组合及专家放置；⑤ 手算负载、丢 token、通信与专家计算。

## 先修与直觉

先修包括 [混合专家模型（MoE）](topic:core.arch.moe)、[集合通信与重叠](topic:sys.train.communication)、[数据并行（DP / FSDP）](unit:sys.train.parallel.dp) 与 [张量并行（TP）](unit:sys.train.parallel.tp)；DeepEP/EPLB、token 置换与内核细节放在 [混合专家（MoE）训练系统](topic:sys.train.moe)。直觉上，EP 像把 $E$ 个部门放到不同办公楼（GPU）：前台（门控）把任务（token）分派给 1–2 个部门，复印件经班车（all-to-all）送达，处理完送回汇总。边界：EP 只切 MoE 专家，注意力/嵌入/稠密层仍靠 DP/TP/PP/FSDP；它不减少每 token 激活参数量（由结构与 top-$k$ 决定），也不保证负载均衡；专家分布与 NVLink/IB 拓扑共同决定实际代价。

## 定义、符号与假设

设专家总数 $E$，EP 度 $e$（每卡约 $E/e$ 个专家），每 token 选 top-$k$ 个；EP 组内每微步 token 总数 $T$，隐藏维 $h$，BF16 激活每 token $2h$ 字节。记平均每专家 token 数 $\bar n=Tk/E$，容量因子 $\gamma>0$，容量上限 $C=\gamma\bar n$；$f_e$ 为分派到专家 $e$ 的 token 比例，$P_e$ 为平均门控概率。通信量按每卡每层发送字节计。**假设**：忽略门控本身、top-$k$ 归一化、共享专家与注意力层；专家与 token 均匀分布、无冗余；BF16 激活；忽略容量 padding 的额外缓冲与分组 GEMM 开销。

**定义（门控与 top-$k$ 路由）**：给定 $x\in\mathbb{R}^{h}$ 与 $W_g\in\mathbb{R}^{h\times E}$：

$$
s(x)=xW_g,\quad
p_e(x)=\frac{\exp(s_e(x))}{\sum_{j=1}^{E}\exp(s_j(x))},\quad
y(x)=\sum_{e\in\mathcal{S}(x)}\tilde p_e(x)\,\mathrm{Expert}_e(x),
$$

$\tilde p_e$ 为选中的 top-$k$ 概率。GShard 与 Switch 等确立了“门控+top-$k$+容量因子”（[GShard](source:gshard)，同行评议，ICLR 2021；[DeepSpeed-MoE](source:deepspeed-moe)，同行评议，ICML 2022）。

**定义（EP 两步 all-to-all）**：源 rank 本地算门控与 top-$k$，把 token 发到目标专家所在 rank（dispatch）；目标 rank 按专家做 FFN，再把输出发回源 rank（combine）；本地专家可直通，训练反向沿相反方向再走两次。

**定义（容量因子）**：每专家可接收 token 上限 $C=\gamma Tk/E$，超过的 token 被丢弃（不参与该专家计算，通常也不产生梯度）；$\gamma>1$ 减少丢弃但增加 padding/缓冲，默认值与丢弃策略依实现。

## 推导：路由、容量因子与 all-to-all 通信量

### 容量因子、丢 token 与 padding

设专家实际收到 $n_e$ 个 token（top-$k$ 分配计数）。容量上限 $C$ 下溢出量为 $\max(0,n_e-C)$，丢弃比例

$$
d_e=\frac{\max(0,n_e-C)}{n_e}=\max\!\left(0,\,1-\frac{C}{n_e}\right).
$$

若补齐到固定容量再分组 GEMM，padding 比例 $(C-n_e)/C$（$n_e\le C$）；动态分组 padding 更小，但容量仍决定缓冲与最大处理量。令 $r_e=n_e/\bar n$：$\gamma\ge r_e$ 不丢弃，否则丢弃 $1-\gamma/r_e$；$\gamma=1$ 无保护，$\gamma=1.25$ 吸收 25% 偏斜但均匀时浪费 25% 槽位，$\gamma=2$ 吸收 100% 偏斜但最坏计算/缓冲 2 倍。

**辅助负载均衡损失**：$f_e$ 为分派到专家 $e$ 的 token 比例，$P_e$ 为所有 token 对专家 $e$ 的平均门控概率，损失常写为

$$
\mathcal{L}_{\text{aux}}=\alpha\cdot E\sum_{e=1}^{E} f_eP_e.
$$

均匀时 $f_e=P_e=1/E$，损失最小 $\alpha$；路由集中时损失增大推动分散。但它只约束概率，不保证离散 top-$k$ 计数均匀，$\alpha$ 过大可能损害质量。DeepSeek-V3 用无辅助损失偏置更新：为每个专家维护偏置，按近期负载高于/低于平均更新，从而不加辅助损失梯度而影响路由，并配合节点受限路由与细粒度/共享专家；细节见 [MoE 训练系统](topic:sys.train.moe)。

### EP 的 all-to-all 通信量

考虑 EP 组内前向，总 token 数 $T$，每 token 选 $k$ 个专家，假设均匀分布、忽略本地命中与 padding，每 token 表示 $2h$ 字节。

**Dispatch**：源 rank 上每个 token 发给 $k$ 个专家；每个目标 rank 平均承载 $k/e$ 个目标专家，所以源 rank 平均向每个目标 rank 发送 $(T/e)(k/e)(2h)$ 字节。对 $e-1$ 个远程目标求和，每卡每层 dispatch 发送量约

$$
C_{\text{dispatch}} \approx (e-1)\cdot\frac{T}{e}\cdot\frac{k}{e}\cdot 2h
= \frac{2Tkh(e-1)}{e^2}.
$$

**Combine** 与 dispatch 同量；前向 dispatch+combine 合计

$$
C_{\text{fwd,layer}} \approx \frac{4Tkh(e-1)}{e^2}.
$$

反向梯度沿相反方向再走一次（忽略重算与丢弃），训练每层每卡发送量约

$$
C_{\text{layer}} \approx \frac{8Tkh(e-1)}{e^2}.
$$

**与 TP 对比**：TP 每层每卡发送约 $16\frac{t-1}{t}BSh$；EP 每卡字节随 $e$ 近似按 $1/e$ 下降（每卡只处理 $T/e$ 源 token 且每 token 只走 $k$ 条路径），但 all-to-all 多对多、小消息、依赖路由，延迟、拥塞与不均会让实际时间远高于字节/带宽估算。

### 负载不均的连锁效应

热点专家 $e^*$ 收到 $r\bar n$ 个 token 时，包含它的 token 都要等它完成；目标 rank 有多个热点则成为 straggler，其它 rank 在 combine 空等。同步训练步时间由最慢 rank 决定，所以平均通信量不大也可能被最大负载 rank 放大。监控 $r_{\max}$、丢弃率与每 rank 字节方差；缓解包括辅助损失、无辅助损失偏置、容量调节、冗余专家、EPLB 分层重排与节点受限路由，详见 [MoE 训练系统](topic:sys.train.moe)。

## 机制、伪代码与复杂度

```text
输入: 本 rank token X_r (T/e × h), 门控 W_g, 本地专家 Expert_{r,1..E/e},
      EP 组大小 e, top-k, 容量 C
1  本地门控: 对每个 token x 算 s ← x W_g, 选 top-k 专家集合 S(x), 记录目标 rank/专家 id
2  按目标 rank 打包待发送 token（每 token 含 k 份）到 send_buf[0..e-1]
3  recv_buf ← AllToAll(send_buf, group=EP)                 # dispatch
4  for 每个本地专家 e:
5      tokens_e ← recv_buf 中路由到 e 的项
6      if |tokens_e| > C: 截断或丢弃超出部分
7      out_e ← Expert_e(tokens_e)                            # 分组 GEMM/逐专家 FFN
8  send_back ← 按源 rank 打包 recv_buf 输出
9  recv_out ← AllToAll(send_back, group=EP)                 # combine
10 Y_r ← Σ_{e∈S(x)} weight_e * recv_out[x,e]
```

**复杂度**：每卡本地专家计算 $O((T/e)\cdot k\cdot h\cdot h_{\text{ff}})$；通信每卡每层约 $O(Tkh(e-1)/e^2)$ 字节（前向 dispatch+combine）；显存包括 token 表示、send/recv 缓冲（约 $O(Tkh/e)$）、本地专家权重（$E/e$）与容量 padding 缓冲；固定容量实现按 $C$ 计费。

**专家放置与拓扑**：节点内 NVLink 域带宽远高于机间 IB/RDMA，应让每个 token 的 $k$ 个专家尽量留在同一节点；DeepSeek-V3 报告采用节点受限路由，把每 token 路由限制在少量节点内。$E/e$ 须为整数（或冗余/不等分布局）；$e$ 太大则每卡专家少、单专家 batch 小、GEMM 效率低且 all-to-all 对端多，太小则放不下专家或总参受限。常见 4D 布局是“TP=8（节点内）×EP×DP×PP”：注意力与稠密层用 TP+DP/FSDP，专家层用 EP，PP 按层分 stage；要避免 TP 组与 EP 组重叠造成通信组冲突或专家权重被重复切分（见 [训练框架](topic:sys.train.frameworks)）。细粒度/共享专家（DeepSeekMoE 等）增加 $E$ 与路由表、降低单专家 batch，需要更强的分组 GEMM 与 all-to-all；共享专家不参与 EP 路由。

## 手算示例：64 专家、8 卡 EP、4096 token

取 $E=64$、$e=8$（每卡 8 个专家）、$T=4096$、$k=2$、$h=4096$、BF16、$\gamma=1.25$。

**1. 平均负载与容量**：$\bar n=Tk/E=4096\times2/64=128$；$C=\gamma\bar n=160$ token/专家。每卡平均接收 $Tk/e=4096\times2/8=1024$ 个分配；均匀时每专家只收 128，固定容量分组浪费 32 槽位（25% 额外计算/缓冲）。

**2. 热点专家与丢 token**：若 $e^*$ 收到 $400$，$r=400/128=3.125$，容量 160，则溢出 $240$，该专家丢弃 $60\%$；240 个分配占全部 $Tk=8192$ 的 $\approx2.93\%$。若一个 token 的两个专家都被丢弃，该 token 在该层失去专家梯度，影响训练质量。若 $\gamma=2$，$C=256$，同一热点仍丢 144（36%），但缓冲与最坏计算更大。

**3. 每卡 all-to-all 通信量**：每 token 表示 $2h=8192$ 字节。单层前向 dispatch 每卡发送

$$
C_{\text{dispatch}} \approx \frac{2Tkh(e-1)}{e^2}
= \frac{2\times4096\times2\times4096\times7}{64}
= 7{,}340{,}032\ \text{B} = 7\ \text{MiB}.
$$

所以 dispatch 约 7 MiB、combine 约 7 MiB，前向合计约 14 MiB/卡/层；训练前后向合计约 28 MiB/卡/层。32 个 MoE 层时每卡每步 all-to-all 约 $32\times28=896$ MiB（约 0.94 GB；不含 padding 与重算）。

**4. 专家计算时间**：每个分配经过专家 FFN（$h\to4h\to h$）前向 FLOPs 为 $2h\cdot4h+2\cdot4h\cdot h=16h^2=16\times4096^2=268{,}435{,}456$ FLOPs（268.4 MFLOP）。每卡每层约 $Tk/e=1024$ 个分配，前向约 274.9 GFLOP；按训练约 3 倍前向计约 0.825 TFLOP/卡/层。300 TFLOPS 时约 2.75 ms/层；100 TFLOPS 时约 8.25 ms/层；容量从 128 补到 160 时最坏计算再乘 1.25。

**5. 与通信对比**：50 GB/s 时单层 29.4 MB 约 0.587 ms，远小于 2.75–8.25 ms 专家计算；若跨机且拥塞使有效带宽降到 10 GB/s，则约 2.94 ms，接近甚至超过低算力场景的专家计算；再加热点排队会进一步拉长步时间。

## 对比与权衡：EP、TP、DP 与容量因子

| 维度 | EP | TP | DP / FSDP |
| --- | --- | --- | --- |
| 切分对象 | MoE 专家 | 层内矩阵/头/隐藏维 | 数据微批与模型状态 |
| 主要通信 | dispatch/combine all-to-all（前向）+反向 | 每层 2 次前向 AllReduce + 反向 | 梯度 AllReduce、参数 AllGather/ReduceScatter |
| 每卡通信（量级） | $\frac{8Tkh(e-1)}{e^2}$（训练，每层） | $16\frac{t-1}{t}BSh$（每层，前后向） | 每步约 $2M$–$3M$ 字节 |
| 单 token 激活计算 | top-$k$ 个专家，不随 $E$ 线性增长 | 每卡 $1/t$ 层计算，总计算不变 | 每卡 $1/N_{\text{dp}}$ 数据，总计算不变 |
| 显存节省 | 每卡存 $E/e$ 个专家权重 | 权重与分片激活约 $1/t$ | 模型状态约 $1/N$（ZeRO-3/FSDP） |
| 约束与风险 | 负载不均、丢 token、all-to-all 拥塞、放置 | 头数整除、NVLink 域、GEMM 变小 | 网络带宽、同步、状态容量 |

**容量因子 $\gamma$**：

| $\gamma$ | 容量 $C$（$\bar n=128$） | 可吸收偏斜 | 丢 token 风险 | padding/最坏计算 |
| ---: | ---: | ---: | --- | --- |
| 1.0 | 128 | 0% | 高（任何高于平均的专家都会丢） | 无额外 padding |
| 1.25 | 160 | 25% | 中 | 最坏约 25% 额外槽位 |
| 2.0 | 256 | 100% | 低（对 ≤2 倍偏斜） | 最坏约 100% 额外槽位 |

实际选择取决于路由分布（训练早期/长尾）、分组 GEMM 对 padding 的敏感度、显存预算与是否使用冗余专家/EPLB；没有“$\gamma$ 越大越好”的普适答案，应监控 $r_{\max}$、丢弃率与槽位利用率并在验证集比较质量。

**组合原则**：注意力/稠密层留在 TP/DP 侧，专家层放 EP 侧；专家放置优先把通信频繁的专家与 token 放在同一 NVLink 域；专家数超过节点容量时，跨节点 EP 需配合节点受限路由、层级 all-to-all、冗余专家/EPLB，并在机间网络留出 bisection 余量；容量因子、专家数与 EP 度共同决定每卡显存，需与 DP/PP 的显存预算一起核算。

## 常见误区、反例与失效条件

1. **误区：EP 扩展总参会等比例增加每 token 计算。** 每 token 只激活 top-$k$ 个专家，专家 FFN 计算与 $k\times$ 单专家大小成正比，与 $E$ 无关；扩展 $E$ 主要增加总权重显存与路由/通信复杂度。但容量 padding 严重或单专家 token 太少导致 GEMM 效率下降时，实际时间可能随 $E$ 增加；把总参当激活参算 FLOPs 是常见错误。
2. **误区：EP 的 all-to-all 字节比 TP AllReduce 小，所以 EP 一定更快。** EP 每卡字节随 $e$ 按 $1/e$ 下降，但 all-to-all 是多对多、依赖路由的小消息通信，延迟、拥塞、负载不均与排序/置换开销都可能主导；$e$ 很大、专家分散到不同节点或热点专家排队时，实际时间可远高于字节/带宽估算。判断看 P95 通信时间、热点 rank 与同步等待。
3. **误区：容量因子越大越好或越小越省。** $\gamma$ 增大减少丢 token，但提高容量缓冲与固定容量分组 GEMM 的最坏计算；$\gamma=1$ 省 padding，却让任何偏斜直接变成 token 丢弃，可能损害质量。应以 $r_{\max}$、丢弃率、padding 利用率与质量曲线联合选择。
4. **误区：有辅助损失就不会丢 token 或不均。** 辅助损失只对门控概率施加软约束，不保证离散 top-$k$ 的每专家计数均衡；路由偏斜、容量与热点仍可能出现，需要容量因子、冗余专家、EPLB 与监控。无辅助损失偏置也需配套节点受限路由与系统级均衡。
5. **误区：EP 可替代 TP 或 DP。** EP 只处理 MoE 专家；注意力、嵌入、稠密 FFN 与优化器状态仍依赖 TP/DP/FSDP/PP。EP 与 TP 常叠加，专家内部是否张量并行取决于单专家大小与 EP 度，专家放置要与 TP 组、DP 组、PP stage 的拓扑对齐。
6. **误区：token 丢弃只影响吞吐，不影响质量。** 被丢弃的 token 在该层没有对应专家的前向/梯度（或按实现置零/跳过），改变有效计算图与梯度信号；长期或高比例丢弃可能损害收敛与长尾能力。不同实现对丢弃 token 的处理不同，须按框架核对。

**失效条件**：专家数不能被 EP 度整除且不支持不等分/冗余布局；每卡专家太少导致分组 GEMM 形状过小；跨机 all-to-all 带宽不足或路由分散到所有节点；热点专家持续过载导致容量溢出与 straggler；EP 组与 TP/DP 组重叠造成通信组死锁；FP8 专家计算与 all-to-all 的缩放/量化误差未验证；路由重放/确定性配置缺失导致不可复现。

## 2024 年后的前沿与开放问题

- **细粒度与共享专家**：DeepSeekMoE 提出细粒度专家与共享专家（[DeepSeekMoE](source:deepseek-moe-2024)，论文，2024）；对 EP 的影响是专家数更多、路由表更大、单专家 batch 更小，需要更高效的分组 GEMM 与 all-to-all。
- **大规模 MoE 训练系统**：DeepSeek-V3 技术报告给出 671B 总参/37B 激活 MoE 的训练实践，包括无辅助损失负载均衡、细粒度/共享专家、节点受限路由与通信—计算重叠（[DeepSeek-V3](source:deepseek-v3-2024)，技术报告，2024）；其配置依赖其集群与内核栈，不能当作所有 MoE 的默认。
- **专用 EP 通信与负载均衡**：DeepEP 提供高吞吐（训练）与低延迟（推理）两种 dispatch/combine 内核，支持 NVLink/RDMA 与通信计算重叠（[DeepEP 仓库](source:deepep-repo)，开源项目，2025）；EPLB 实现分层专家重排与冗余专家放置（[EPLB 仓库](source:eplb-repo)，开源项目，2025）；2026 年预印本探索用相关放置与 token 洗牌降低 all-to-all 开销（[Expert Coupling](source:expert-coupling-2026)，预印本，2026）。

开放问题：① 万亿参数 MoE 与异构集群上，如何自动决定专家数、EP 度、冗余副本与放置？② 无辅助损失均衡能否在长周期训练稳定替代辅助损失，如何避免路由振荡与专家坍缩？③ 节点受限路由、层级 all-to-all 与 DeepEP 类内核怎样与 TP/DP/PP 共享瓶颈？④ 低精度（FP8/FP4）专家计算与通信的误差、缩放和负载均衡如何联动？⑤ 专家并行下的检查点、路由重放与确定性如何保证可复现与故障恢复（见 [集群调度、容错与检查点](topic:sys.train.cluster)）？

## 自测与面试追问

5 道自测追问（非企业真题）：

**1. 概念：EP 与 TP、DP 的切分对象有什么不同？为什么 MoE 需要 EP？** TP 切单层矩阵/头并用层内 AllReduce；DP 复制模型处理不同数据并归约梯度/分片状态；EP 把不同专家放到不同卡，token 经 dispatch/combine all-to-all 找专家。MoE 专家多且每 token 只用 top-$k$ 个：DP 复制全部专家浪费显存，TP 切每个专家会切碎并增加通信，EP 可扩展总专家数且每卡只存 $E/e$ 个专家。

**2. 推导：EP 每层每卡前向与训练通信量公式及各符号含义？** 设 $T$ 为 EP 组内 token 数，$k$ 为 top-$k$，$h$ 为隐藏维，$e$ 为 EP 度，BF16 每 token $2h$ 字节。前向 dispatch 每卡约 $2Tkh(e-1)/e^2$，combine 同量，前向合计 $4Tkh(e-1)/e^2$；反向再乘 2，训练合计约 $8Tkh(e-1)/e^2$ 字节/卡/层。

**3. 计算：$E=64$、$e=8$、$T=4096$、$k=2$、$h=4096$、BF16、$\gamma=1.25$，平均每专家、容量、dispatch 与 32 层训练通信？** $\bar n=Tk/E=4096\times2/64=128$；$C=1.25\times128=160$。dispatch 每卡 $2Tkh(e-1)/e^2=2\times4096\times2\times4096\times7/64=7$ MiB；前向 dispatch+combine 14 MiB；训练合计 28 MiB/卡/层；32 层约 896 MiB（0.94 GB）；容量 160 比 128 多 25% 槽位。

**4. 诊断：EP=64 的作业平均 all-to-all 字节不大，但步时间比 EP=8 长很多，可能原因？** ① 专家分布到 64 卡后 top-$k$ 专家跨节点概率高，all-to-all 变成大量跨机小消息；② 负载不均使某些专家/rank 成为 straggler，所有 rank 在 combine 等待；③ 每卡专家太少，分组 GEMM 形状小、效率低；④ 容量与 padding 或丢 token 导致额外计算；⑤ EP 组与 TP/DP 通信组共享链路或产生跨组通信；⑥ token 置换/排序/分组 GEMM 内核开销。验证：看每 rank dispatch/combine 字节与 P95 时间、专家负载直方图与最大/平均比、分组 GEMM 效率与 NCCL 拓扑。

**5. 设计：671B 总参、37B 激活 MoE 在 64 节点 × 8 卡集群上如何组织 EP/TP/DP/PP 与专家放置？** 节点内 TP 处理注意力/稠密层，专家层优先节点内 EP（如 EP=8）或跨少量节点；用节点受限路由把每 token 的 top-$k$ 专家限制在少量节点；用 DP×FSDP/分布式优化器分摊非专家参数与状态；PP 按 MoE 层切分。专家放置按负载与拓扑分层（EPLB 类）：热点专家复制、优先节点内、跨节点只保留必要流量；容量因子与无辅助损失偏置按负载调节；用 DeepEP 类高吞吐 dispatch/combine 并与计算重叠。验证：每卡显存、all-to-all 时间分布、专家负载比与专家 GEMM 有效 TFLOPS。

## 参考资料

- [GShard](source:gshard)：同行评议（ICLR 2021）；专家并行、容量因子与负载均衡损失。
- [DeepSpeed-MoE](source:deepspeed-moe)：同行评议（ICML 2022）；MoE 并行、容量因子与训练/推理优化。
- [DeepSeekMoE](source:deepseek-moe-2024)：论文（2024）；细粒度专家与共享专家。
- [DeepSeek-V3](source:deepseek-v3-2024)：技术报告（2024）；671B/37B MoE、无辅助损失均衡、节点受限路由与通信重叠。
- [DeepEP repository](source:deepep-repo)：开源项目（2025）；高吞吐/低延迟 dispatch/combine all-to-all 内核。
- [EPLB repository](source:eplb-repo)：开源项目（2025）；分层专家负载均衡与冗余专家放置。
- [Expert Coupling](source:expert-coupling-2026)：预印本（2026）；相关放置与 token 重排降低 all-to-all 开销。

## 覆盖检查与边界

本单元覆盖 `sys.train.parallel.ep` 的全部要点：① 门控为每个 token 选 top-$k$ 专家，token 经 all-to-all 发到专家所在卡、计算后再 combine 回来；② GShard/Switch/DeepSpeed-MoE 确立专家并行与容量因子，2024–2026 的细粒度/共享专家、无辅助损失均衡、EPLB 与 DeepEP 方向，详细机制指向 `sys.train.moe`；③ 负载不均导致专家过载、token 丢弃或长尾等待，辅助损失、无辅助损失偏置、冗余专家与 EPLB 重排的缓解思路；④ EP 与 TP/DP/PP 的组合原则，以及专家放置匹配节点内 NVLink 与机间 IB 带宽。边界：EP 只管专家切分、路由通信与组合；[层内矩阵](unit:sys.train.parallel.tp)、[数据与状态](unit:sys.train.parallel.dp)、[层间流水](unit:sys.train.parallel.pp)、[序列与上下文](unit:sys.train.parallel.sp-cp) 另见对应单元。路由算法、负载均衡损失、EPLB/DeepEP 实现、token 置换/分组 GEMM/路由重放与 MoE 吞吐口径归 [混合专家（MoE）训练系统](topic:sys.train.moe) 与 [MoE 架构](topic:core.arch.moe)；MoE 缩放律归 [Scaling Laws](topic:core.pretrain.scaling)；显存与重计算归 [显存管理与重计算](topic:sys.train.memory)；通信/拓扑归 [集合通信与重叠](topic:sys.train.communication)；框架配置归 [训练框架](topic:sys.train.frameworks)。

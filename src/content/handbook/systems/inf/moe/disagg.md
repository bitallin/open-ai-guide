---
uid: sys.inf.moe.disagg
kind: unit
title: "Attention–Expert 解耦与专家分页"
description: "比较 MegaScale-Infer 的 attention/expert 分离池、PD 分离与 EP 组合、SGLang Paged Experts 与 MoE-Infinity 的专家分页/卸载预取，并推导副本字节、容量规划与故障边界。"
order: 3
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

MoE 推理有三类“放不下或配不齐”的矛盾，单靠增大 EP 度无法全部解决。第一类是**模块间负载失配**：解码时 attention 读取历史 KV、显存带宽压力大，而 FFN 若按小 batch 运行，每个专家分到的 token 很少、GPU 利用率低；把多个 attention 副本的请求汇聚到同一组专家能提高 FFN 批大小，但二者最优并行与硬件需求不同，MegaScale-Infer 因此把同层 attention 与 FFN 拆到独立节点池。第二类是**模型大于单卡显存**：Qwen3-30B-A3B 的 4-bit 版本约 17 GB、FP8 版本约 31 GB，Qwen3-Next-80B-A3B 的 NVFP4 版本约 48 GB，而消费级 GPU 常见只有 8–16 GB；SGLang Paged Experts 每层只在 GPU 保留 $K$ 个专家槽位、全部专家放在锁页主机内存或 NVMe，缺失专家按路由拷入 GPU；MoE-Infinity 则面向个人设备、batch=1，用请求级专家激活轨迹预测与预取。第三类是**阶段间干扰**：EP 组每层有同步屏障，单个计算量大的 prefill 请求可能拖慢整组；DeepSeek-V3、Kimi K2 与 vLLM 用 prefill/decode（PD）分离让两个池各自选 EP 度与冗余。

学完本单元，你应能：① 解释 MegaScale-Infer 的分离池、ping-pong 流水与 M2N 通信，并用利用率公式说明解耦为何提高 FFN 批；② 画出 PD+EP 的拓扑与 KV/路由数据流，列举 DeepSeek-V3、Kimi K2、vLLM 的差异；③ 推导专家分页的命中、每 token 复制字节与步时间，比较主机内存与 SSD 卸载；④ 用容量公式规划 $K$、VRAM、锁页主机内存与上下文/并发；⑤ 识别解耦的传输延迟、一致性、确定性与故障域边界。

## 先修与直觉

先修包括 [专家并行与 all-to-all 推理](unit:sys.inf.moe.ep) 的 EP 通信、[分布式推理与分离部署](topic:sys.inf.distributed) 的 PD 与 KV 传输、[KV Cache 与自回归解码](topic:sys.inf.kv) 的容量模型、[KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache) 的分层 offload，以及 [RDMA](unit:sys.hw.accelerators.rdma) 与 [集群拓扑与通信域](unit:sys.hw.accelerators.topology)。KV cache 自身的驱逐/分层池化归 `sys.inf.kv`/`sys.inf.kvcache`，本单元只讨论专家权重分页与模块解耦。

直觉上，attention 是掌握对话记录（KV）的前台，expert 是存放专用设备（权重）的后厨。前台可多开桌子（DP 复制 attention）把订单汇总给后厨，后厨按菜品分给不同灶台（EP）；设备多于一个厨房容量时，把暂不用的设备放仓库货架（主机内存）或远端冷库（NVMe），需要时用货车（PCIe）运到灶台。Paged Experts 像虚拟内存：专家是固定大小的页，路由不变，缺页时把专家页从主机内存搬入 GPU 槽位；MoE-Infinity 像按历史订单预测下一层要用的设备并提前搬运。边界：分页不改变计算位置（仍在 GPU）；PD 是阶段分离，MegaScale-Infer 是层内模块分离；解耦会引入跨节点往返与故障域，收益强依赖模型、硬件与负载。

## 定义、符号与假设

**解耦与流水**：设 attention 节点数 $M$、expert 节点数 $N$，每层 attention 与 FFN 之间交换 token 隐状态；传统 all-to-all 变为 $M$ 个发送者到 $N$ 个接收者的 M2N（及反向）。Ping-pong 流水把请求 batch 分成 $m$ 个微批，使 attention 与 expert 节点交错工作；$T_a$、$T_e$、$T_c$ 分别为微批 attention、expert 计算与通信时间。

**专家分页**：每层 $E$ 个路由专家、top-$k$、$L_{\text{moe}}$ 个 MoE 层、单专家权重 $s_e$ 字节。每层 GPU 保留 $K\ge\text{top}_k$ 个槽位，全部 $E$ 个专家在锁页主机内存（可选 NVMe 第三级）。路由仍在全部 $E$ 个专家上做；未命中时按 LRU 选一个本步不用的槽位拷入。均匀缺失率 $m_u=1-K/E$，实测缺失率 $m(K)$ 由负载局部性决定，集中度

$$
\kappa(K)=\frac{1-K/E}{m(K)}.
$$

每 token 复制字节与复制时间：

$$
C_{\text{miss}}(K)=m(K)\cdot\text{top}_k\cdot L_{\text{moe}}\cdot s_e,
\qquad
T_{\text{copy}}=\frac{C_{\text{miss}}}{\mathrm{BW}_{\text{link}}}.
$$

若比例 $p$ 的缺失被上一层预取（pre-copy）隐藏，关键路径近似 $T_{\text{step}}\approx T_{\text{base}}+(1-p)T_{\text{copy}}$（忽略链路争用）。显存预算决定 $K$：

$$
K\approx\left\lfloor\frac{M_{\text{gpu}}-M_{\text{attn}}-M_{\text{kv}}-M_{\text{buf}}}{L_{\text{moe}}s_e}\right\rfloor,
$$

host store 至少需 $E L_{\text{moe}}s_e$ 减去可放 NVMe 的部分；本步路由到的不同专家数 $D>K$ 时，分 $W=\lceil D/K\rceil$ 个 wave，各 wave 共享 LRU 状态。

**假设**：Paged Experts 的测量为单请求、单 GPU、decode 稳态、关闭 radix cache；$K$ 每层相同；路由与未分页时一致；拷贝带宽按实测 PCIe 5.0 52.8 GB/s 或 NVMe 约 11 GB/s。Paged Experts 当前只支持单 GPU，不支持 TP/EP 与投机解码（博客/文档口径，2026）。MegaScale-Infer 数据来自 2025 预印本，模型为 Mixtral 8x22B、DBRX 与 Scaled-MoE 317B，bf16，A100 80GB；Kimi K2 数据来自 2025-07 官方博客，128 张 H200、2000 输入/100 输出、decode batch 480。

## 机制推导：为什么解耦与分页能工作

### 模块解耦：注意力与 FFN 的利用率失配

对 $b\times h$ 与 $h\times n$ 的 GEMM，计算量为 $2bhn$ FLOPs，权重数据量 $2hn$ 字节（BF16）。计算不慢于访存的条件是

$$
\frac{2bhn}{F}\ge\frac{2hn}{B}
\quad\Longrightarrow\quad
b\ge\frac{F}{B}.
$$

在 A100-SXM-80GB（论文假设 BF16 312 TFLOPS、HBM 2 TB/s）上需 $b\ge156$ 个 token。Mixtral 8x22B 每层 $E=8$、top-$k=2$，batch 156 时平均每专家只收到 $156\times2/8=39$ 个 token，FFN 利用率

$$
u=\min\!\left(\frac{k}{E}\cdot\frac{B}{F}\cdot b,\;1\right)
=\frac{2}{8}\times\frac{2\times10^{12}}{312\times10^{12}}\times156=25\%.
$$

若 4 个 attention 副本的请求汇聚到同一组专家，等效 batch 624，每专家约 156 个 token，理论利用率可到 100%。这就是解耦的直接收益：attention 按 DP 复制、各自保存 KV 并独立扩缩，expert 按 EP 放在独立节点，接收多个 attention 副本的 token 把每专家批做大；attention 节点与 expert 节点还可异构部署（attention 需要显存容量/带宽，expert 需要计算性价比）。

代价是每层都要在 attention 与 expert 节点间传输中间结果，而不再是在同一组 GPU 内 all-to-all。**Ping-pong pipeline** 把 batch 切成 $m$ 个微批，让两类节点交错处理并隐藏通信；效果依赖 $T_a$ 与 $T_e$ 接近，否则一侧等待。部署计划由性能模型搜索并行策略、微批数、最大 batch 与硬件。论文明确承认：ping-pong 以吞吐为目标，**不一定降低单微批的每 token 延迟，甚至可能增加延迟**，因此必须满足 TBT 约束（论文设为 150 ms）。**M2N 通信**去掉不必要的 GPU 到 CPU 拷贝、组初始化与 GPU 同步；论文在 256 KB 消息微基准中相对 NCCL 报告中位延迟降 68.2%、尾延迟降 92.9%、吞吐高 4.2×（特定消息大小/拓扑的结果）。

**端到端结果的条件**：论文在 8 节点 ×8 张 A100 80GB（节点内 400 GB/s NVLink、每节点 8 张 200 Gbps IB）上评测 Mixtral 8x22B、DBRX 与 Scaled-MoE 317B，bf16，生产数据中位输入 571、输出 159 token，TBT 150 ms。每 GPU 解码吞吐相对 TensorRT-LLM 最高 1.90×（Scaled-MoE），相对 vLLM 为 7.11×；Mixtral/DBRX 上相对 vLLM 2.56×、相对 TensorRT-LLM 1.28×。异构 H20/L40S 上按单位成本解码吞吐相对 H20 上基线最高 3.24×/1.86×；含 prefill 的端到端单位成本吞吐最高 1.66×。论文称已在约 10,000 GPU 生产集群部署，异构部署降本 1.5–2.0×；这些是预印本/作者报告口径。

### PD 分离 + EP 的部署拓扑与 KV/路由数据流

典型数据流分三块：① **路由/入口**按 P/D 角色、队列长度、KV 亲和与模型版本选池；② **Prefill 池**做 prompt 的 attention 与 MoE 前向，生成每层 KV，池内 attention 用 TP/SP 与 DP、MoE 用 EP，完成后经 RDMA（NIXL/LMCache 等传输层）把 KV 写入 decode 池的 attention rank；③ **Decode 池**读取 KV 逐 token 生成，池内同样有 attention TP/DP 与 MoE EP，并按解码负载配置不同 EP 度与冗余。要点：**KV 始终属于 attention 侧**，只在 P→D 边界跨池传输；**token 的 dispatch/combine 留在各自池的 EP 组内**，专家权重不随 KV 传输。路由若不了解 P/D 拓扑，可能把请求放到错误池或把 KV 传到无容量的 decode rank。

- **DeepSeek-V3**：预填充最小 4 节点 32 GPU，attention TP4+SP+DP8、MoE EP32、32 冗余专家（每 GPU 在原有 8 个专家外多 1 个），节点内重排以避免增加跨节点 all-to-all，双微批重叠 attention+MoE 与 dispatch/combine；解码最小 40 节点 320 GPU，attention TP4+SP+DP80、MoE EP320，每卡一槽位，64 槽位用于冗余与共享专家，IB 直连点对点与 IBGDA，每专家 batch 通常 ≤256 token、访存受限，故只给通信少量 SM。
- **Kimi K2**：128 张 H200 做 1P1D（4 个 P 节点 + 12 个 D 节点，共 16 节点 ×8 卡），384 个路由专家、32B 激活；解码侧配置 96 个冗余专家、NUMA 感知分组与 EPLB，并通过动态 dispatch、DeepEP 低延迟模式与 RDMA KV 传输衔接 P/D 池，SGLang Router 做服务发现与负载均衡。其吞吐、每 token 成本与冗余槽位数字见 [专家负载均衡、冗余与迁移](unit:sys.inf.moe.balance)（厂商博客自报口径），本单元不重复。
- **vLLM**：Wide-EP 博客指出 EP 组内 token 可能被路由到任意 rank 的专家，层间同步且空闲 rank 执行 dummy pass，因此单个计算量大的 prefill 请求会拖慢整组，PD 分离在 EP 中尤其有价值；DeepEP 可按负载选高吞吐（prefill）或低延迟（decode）内核。

### 专家分页：命中、字节、预取与波次

Paged Experts 博客用三组事实解释可行性：

1. **稀疏 + 时间局部性**。Qwen3-30B-A3B 每层 128 个专家、top-8；GPTQ-Int4 下专家共 13.9 GiB，每个 token 每层只读其中 8 个约 0.87 GiB 的权重。若路由均匀，K=91/128 时均匀缺失 $28.9\%$，实测仅 0.80%，集中度 $36$；FP8 的 K=44/128 时均匀 65.6%、实测 9.9%（$6.6\times$）；Qwen3-Next-80B NVFP4 Top-10、K=99/512 时均匀 80.7%、实测 12.4%（$6.5\times$）。缓存相对 $E$ 越大，越能装下热门头部。
2. **decode 是字节问题**。博客用 CUPTI 追踪 256 个捕获步：Qwen3-Next 的线性注意力投影读到 90%、lm_head 到 97% 的实测 843 GB/s；Qwen3-30B GPTQ 的 routed Marlin GEMM 1.417 ms，读取下界 1.11 ms，完美内核也只能省 7% 步时间；剩余工程空间在拷贝（占步 4.5%–36%）与 kernel 间开销。
3. **PCIe 比 VRAM 慢约 16 倍**（843 vs 52.8 GB/s）。每 token 都读的稠密权重 offload 6% 就会让步时间翻倍；只有并非每 token 都读的专家权重适合按需拷贝。这也是 Paged Experts 与 `--cpu-offload-gb`（每步搬所有 offload 权重）不同的地方。

**逐 token 复算**：Qwen3-30B GPTQ，128 专家 ×48 个 MoE 层，host store 13.9 GiB，故 $s_e=13.9\times2^{30}/(128\times48)\approx2.43\text{ MB}$。K=91 时 $m=0.80\%$，每 token 复制 $0.0080\times8\times48=3.07$ 个专家、约 7.4 MB；按 52.8 GB/s 约 0.14 ms，实测 0.195 ms、步长 4.376 ms（4.5%）。FP8 版本 host store 27.0 GiB、$s_e\approx4.72\text{ MB}$；K=44 时复制 38.0 个专家、约 179 MB，按 52.8 GB/s 约 3.39 ms，实测 3.525 ms、步长 9.824 ms（36%）。K 降低与量化格式变大都会显著放大拷贝。

**预取（pre-copy）**：在上一层计算时预取下一层预测会用的专家，把部分拷贝移出关键路径；博客报告相比关闭 pre-copy，decode 分别提升 2.4%（GPTQ）、9.5%（FP8）、12.4%（Qwen3-Next）。以 FP8 为例，若 1/3 缺失被完全隐藏，关键路径约剩 119 MB、按 52.8 GB/s 约 2.26 ms，可省约 1.27 ms（步长降约 13%、吞吐升约 15%）；实测 9.5% 说明预测覆盖与链路争用会吃掉部分理论收益。GPTQ 拷贝仅占 4.5%，上限约 4.6%，实测 2.4% 量级一致。

**波次与三级存储**：prefill chunk 或 decode batch 超过 $K/\text{top}_k$ 个请求时，$D$ 可能大于 $K$，此时按最多 $K$ 个专家一个 wave 在 CPU 上规划，共享 LRU；各 wave 返回按路由权重加权但尚未对 top-$k$ 求和的输出，最后统一求和，结果与 wave 切分无关。prefill 几乎路由到全部专家，会读遍整个 tier：博客报告 DeepSeek-V4-Flash 167 GB（专家 137.1 GiB）在 16 GB GPU + 62 GB RAM（约 45 GiB 锁页）+ NVMe 上，约 1.5k token 的 prefill 需读约 93 GB、按约 11 GB/s 得 TTFT 8.88/8.91 s，因此 recipe 对 disk tier 用每 prompt 一个 prefill chunk。三级存储为 GPU 槽位、锁页 host rows 与 NVMe 文件；文件按 kernel 布局写一次，仅磁盘的专家用 `O_DIRECT` 读入 host row。博客总结：① **不写回**：host rows 保留副本，槽位淘汰直接覆盖；初版 swap 使 57.7 ms 花在 90.6 ms 步里，改单向搬运后 decode 13.75 vs 11.01 tok/s（+24.9%）；② **CPU 不进步内**：GPU 规划 kernel 标记仅磁盘专家，host 线程在其他拷贝进行时读盘，捕获图在该层等待；③ **prefill 读整个 tier**，故用单 chunk。host store 需锁页，WSL2 下锁页上限约为系统 RAM 一半。

**MoE-Infinity**（2024 预印本）面向个人设备、batch=1：完整 MoE 在主机内存，attention/KV 等稠密参数常驻 GPU，仅激活专家取入 GPU。单请求解码内专家复用高度偏斜、跨请求趋于均匀，因此用请求级专家激活矩阵（EAM/EAMC）做在线匹配、预测并预取，并考虑层位置对缓存优先级的影響。论文报告约 100 专家模型中单请求反复激活的专家不足 5%，Mixtral 约 25%；在单张 A5000 24 GB、PCIe 4.0 24 GB/s 上相对 vLLM、Ollama、DeepSpeed、BrainStorm 取得 3.1–16.7× 每 token 延迟改善（DeepSeek 与 Mixtral 多种任务）。与 Paged Experts 相比，MoE-Infinity 更依赖 batch=1 的请求级轨迹与预取；Paged Experts 是通用生产实现，按层 LRU 槽位、在 decode CUDA Graph 内 decide/copy、支持多量化格式与磁盘 tier，但当前仅单 GPU、无 TP/EP/投机。

### 冷热分离与容量规划

**命中率的边际**：Qwen3-30B GPTQ 在 10,240 token KV 时 $K=91$（241.5 tok/s），满 40,960 上下文时 $K=62$（218.3 tok/s），4 个各 16,384 token 请求时 $K=44$（183.1 tok/s）。按 $s_e=2.43\text{ MB}$、48 层，$K$ 从 91 降到 62 释放 $29\times48\times2.43\text{ MB}\approx3.38\text{ GB}$，换来 30,720 个 KV token，粗略 9,100 token/GB（不同配置反推 8.5万–11万 B/token，受块分配与运行时开销影响，应按引擎实测校准）。分页把显存变成可交易资源：给 KV 更多，就接受更低的 $K$、更高缺失与更低 tok/s。

**自适应而非固定热集**：博客报告 Qwen3-Next 在 3 个 prose prompt 上每层只触及 169/512 个专家，固定最热集与自适应缓存相近；但 12 个混合 prompt（prose、code、math、JSON、德语、法语）触及 450 个，固定热集在拟合轨迹上损失 28 个百分点命中率、未见数据上损失 53 个百分点；中位专家 22 次访问后回归，99 分位 4,723 次。替换策略模拟显示 LRU-2、衰减 LFU、路由分数平均与普通 LRU 的拷贝次数相差在 5% 以内，而多 32 个槽位可把拷贝减少 25%——容量比替换策略更关键，但预取仍有价值。

**容量规划步骤**：① 由模型/精度算 $s_e$、$E$、$L_{\text{moe}}$ 与专家总字节；② 由目标上下文 $n$ 与并发 $C$ 得 $M_{\text{kv}}$；③ 由剩余显存取 $K$（容量公式），$K\ge\text{top}_k$，并希望 $K\ge\text{top}_k\times C_{\text{decode}}$ 避免 decode wave；④ 由 $C_{\text{miss}}(K)$ 与带宽估 $T_{\text{copy}}$、按 $p$ 检查 TPOT SLO；⑤ 规划锁页主机内存（至少放全部 $E$ 个专家或按 disk tier 保留 host rows）；⑥ 不足时降 $K$、缩短上下文/并发、降精度或启用 disk tier/CPU offload，并接受 prefill TTFT 上升。热点会漂移，多请求 batch 要付“并集”专家集合，因此必须按最坏 workload 留预算，不能靠把最热专家钉进 GPU 永久解决。

**CPU offload 判据**：设 paging 拷贝比例 $m$，CPU offload 在相同 VRAM 下把比例 $1-K/E$ 的专家放 CPU 计算，CPU 专家带宽 $B_{\text{cpu}}$、拷贝带宽 $B_{\text{link}}$，则 paging 占优约当

$$
\frac{1-K/E}{m}>\frac{B_{\text{cpu}}}{B_{\text{link}}}.
$$

均匀路由时左边为 1，实测集中度使左边为 6.5–36，因此链路接近内存速度（如 PCIe 5.0 x16 对双通道 DDR5）时 paging 在 decode 更占优；但短 prompt prefill 几乎路由全部专家，paging 要拷所有非驻留专家，而 CPU offload 可就地算，因此 prefill TTFT 是 CPU offload 的相对优势区。博客未实测 CPU offload，这是分析框架，还需看 CPU 算力、内存带宽与量化内核。

分页层的简化 decode 流程：

```text
输入: 本层路由 expert_id[B,k]、weight[B,k]；GPU 槽位 slot[K] 与 LRU 时间戳；
      host_store[E]（锁页）；可选 disk file[E]
输出: 本层专家输出 Y[B,d]（或按路由权重加权、待汇总的 partial）
1 命中检查: 对每个 routed id，若在 slot 则命中并更新时间；否则记 miss
2 对 miss: 选本步不需要的最久未用槽位 victim；生成 copy 列表
3 可选预取: 按下一层预测把候选专家拷入空闲/可淘汰槽位（与上一层计算重叠）
4 GPU decide kernel（decode 时在图内）: 输出 slot 映射与 copy 列表
5 copy kernel: 从 pinned host 读入槽位；仅磁盘专家先用 host 线程 O_DIRECT 读入 host row
6 用原 fused-MoE kernel 在 K 个槽位上计算（routed id 重映射为 slot id）
7 若去重专家数 D>K: 以 wave 循环（每 wave ≤K 个），partial 写同一缓冲，最后统一求和
8 返回 Y / partial
复杂度: 命中检查 O(Bk)；LRU 更新 O(1) 摊还；每 wave 拷贝 = 缺失专家数 × s_e；
        wave 数 W = ceil(D/K)；磁盘读与 PCIe 拷贝串行或部分重叠
```

## 手算示例：分页复制字节、KV 置换与预取收益

**算例 A：Qwen3-30B 分页复制与步占比。** $E=128$、top-$k=8$、48 个 MoE 层、单 GPU 16 GB、PCIe 5.0 52.8 GB/s。GPTQ-Int4 的 128×48 个专家共 13.9 GiB，$s_e=13.9\times2^{30}/(128\times48)\approx2.43\text{ MB}$；FP8 共 27.0 GiB，$s_e\approx4.72\text{ MB}$。

| 配置 | $K/128$ | 实测 $m$ | 均匀 $1-K/E$ | 集中度 $\kappa$ | 每 token 复制 | 字节 | 按 52.8 GB/s | 博客实测步长/占比 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| GPTQ-Int4 | 91 | 0.80% | 28.9% | 36× | 3.07 专家 | 7.4 MB | 0.14 ms | 0.195 ms / 4.376 ms（4.5%） |
| FP8 | 44 | 9.9% | 65.6% | 6.6× | 38.0 专家 | 179 MB | 3.39 ms | 3.525 ms / 9.824 ms（36%） |
| Qwen3-Next-80B NVFP4（Top-10） | 99/512 | 12.4% | 80.7% | 6.5× | 见博客 | 见博客 | — | 预取使 decode +12.4% |

复算 GPTQ：$0.0080\times8\times48=3.072$ 个专家/token，$3.072\times2.43\text{ MB}=7.47\text{ MB}$。FP8：$0.099\times8\times48=38.02$ 个专家，$38.02\times4.72\text{ MB}=179.5\text{ MB}$。实测时间略高于纯字节/带宽，因拷贝 kernel 效率、计数与同步有开销；这也说明博客强调的“其余算子已在读下界，工程空间只剩拷贝与 kernel 间开销”。

**算例 B：KV 与 $K$ 置换。** 仍取 Qwen3-30B GPTQ：$K=91$ 时 10,240 token KV、241.5 tok/s；$K=62$ 时 40,960 token 上下文、218.3 tok/s。释放槽位 $29\times48\times2.43\text{ MB}=3.38\text{ GB}$，换 30,720 个 KV token，约 9,100 token/GB；$K$ 从 62 降到 44（4 个 16,384 token 请求）释放 $18\times48\times2.43\text{ MB}=2.10\text{ GB}$，总 KV token 从 40,960 增到 65,536（+24,576），约 11,700 token/GB；差异来自 KV 分配与运行时开销，工程上应以目标引擎实测的 `max_total_tokens` 与 $K$ 曲线为准。博客中 gpt-oss-20b 全驻留 179.4 tok/s，分页 31/32 为 176.8 tok/s（仅慢 1.5%），说明即使模型能装下，也可主动少放专家换上下文/并发。

**算例 C：预取收益。** FP8 每 token 拷贝 179 MB、对应 3.525 ms；若预取隐藏比例 $p$，步长从 $9.824$ ms 降为 $9.824-p\times3.525$ ms。$p=1/3$ 时步长约 8.65 ms，吞吐提升 $9.824/8.65\approx1.14$（+14%）；博客实测 pre-copy +9.5%（对应有效 $p\approx0.26$，考虑预测覆盖与遮挡后合理）。GPTQ 拷贝仅占 4.5%，即使 $p=1$ 上限约 4.6%，实测 2.4% 与之相符。结论：预取对拷贝占比高的低 $K$/大专家模型收益最大；拷贝已在舍入误差内的配置，优先把显存给 KV 或并发。

## 变体、比较与权衡

| 方案 | 分离/卸载对象 | 计算位置 | 传输/存储 | 适用条件 | 主要代价 |
| --- | --- | --- | --- | --- | --- |
| MegaScale-Infer | 同层 attention 与 FFN 拆到独立节点池 | attention 与 expert 节点各自 GPU | 每层 M2N token 交换；KV 留 attention 池 | 大规模 decode；负载失配；异构部署 | 每层跨节点通信；ping-pong 与性能模型复杂；单请求延迟未必下降 |
| PD 分离 + EP | prefill 池与 decode 池分开，池内 EP | 两池各自 GPU | 池内 all-to-all；KV 从 P 传到 D；专家权重不跨池 | 大规模 MoE；prefill 阻塞 decode；两阶段 EP/冗余不同 | KV 传输、路由、池配比、两套资源与监控 |
| SGLang Paged Experts | 专家权重放 host RAM/NVMe，GPU 留 K 槽位 | GPU（原 fused-MoE kernel） | PCIe 拷贝（缺失）；可选 NVMe→host→GPU | 专家 > VRAM；或用显存换 KV/并发；单 GPU | 拷贝占步 4.5%–36%；wave/预取复杂；当前单 GPU、无 TP/EP/投机 |
| MoE-Infinity | 完整 MoE 在主机内存，GPU 缓存激活专家 | GPU | 缓存替换 + 请求级轨迹预取 | 个人设备、batch=1、单用户 | 依赖 batch=1 轨迹；多请求/批处理未验证 |
| CPU expert offload | 部分专家放 CPU 并计算 | CPU（与 GPU 混合） | 无需每步拷贝 offload 权重，但 CPU 算得慢 | 短 prompt prefill；CPU 带宽/算力足够 | CPU 计算/内存带宽限制；decode 常不如 paging |
| KV offload/分层 | KV cache 溢出到主机/SSD（不是专家权重） | GPU attention | KV 传输/预取 | 长上下文/多会话 | 属 `sys.inf.kvcache.tiered`，本单元不展开 |

**选择**：模型专家能进 GPU 但 prefill 拖慢 decode，优先 PD+按阶段 EP；attention 与 FFN 批/负载长期失配或希望异构部署，考虑 MegaScale-Infer 式解耦；专家放不进 GPU 或想用显存换上下文/并发，使用专家分页（单卡）或 EP+分页/卸载（更大规模）；batch=1 的个人设备更适合 MoE-Infinity 的请求级轨迹与预取。实际系统可组合（PD+EP 负责集群扩展，decode 池内对冷专家做主机 offload），但会叠加传输延迟、一致性与故障域，需逐层核算。

## 常见误区、反例与失效条件

1. **误区：专家分页 = CPU offload，计算在 CPU 上变慢。** Paged Experts 只把专家**存储**放主机内存，计算始终在 GPU 原 fused-MoE 内核上，通过“路由到才拷贝”利用稀疏性；`--cpu-offload-gb`/CPU expert offload 则把计算放到 CPU 或每步搬权重。paging 在 decode 常占优，CPU offload 在 prefill/短 prompt 有优势，均需按负载判断。
2. **误区：解耦总是降低延迟。** MegaScale-Infer 明确说 ping-pong 提高吞吐，但不一定降低单微批每 token 延迟，甚至可能增加；PD 分离增加 KV 传输与跨池调度；专家分页把拷贝放上关键路径（4.5%–36% 步时间）或需预取隐藏。解耦主要改善吞吐/成本/资源配比，延迟需单独验收。
3. **误区：分页对任意 batch/请求都同样有效。** 博客测量的是单请求 decode；多请求 batch 要付“并集”专家集合，单流结果一般不能外推。prefill 几乎路由全部专家，会触发 wave 与整 tier 读取（disk tier 约 1.5k prompt 的 TTFT 约 8.9 s）；Paged Experts 当前仅单 GPU、无 TP/EP/投机；MoE-Infinity 的轨迹预测依赖 batch=1。
4. **误区：分页会改变路由/模型输出。** Paged Experts 保持 $E$ 宽路由，只把 routed id 重映射到槽位；bf16、FP8、INT8 且启用确定性推理时可与未分页层逐位一致。但并非所有格式都严格可复现：Marlin 内核在 SM90+ 上本身 run-to-run 有噪声，博客对 Marlin 格式改查槽位与 host store 字节一致 + GSM8K；`flashinfer_cutlass` 在多 wave 时以 16 位 partial 求和，可能有一次 16 位舍入差异。确定性/审计场景要按格式与内核核对。
5. **误区：PD+EP 只是把网络和 GPU 分开，路由随便。** 池内 EP 仍有 dispatch/combine 与同步屏障，单 prefill 请求会拖慢整组；KV 要跨池传输，路由必须 PD-aware 且知道 KV 位置；P/D 池的 EP 度、冗余、KV 容量不同（DeepSeek-V3 32 vs 320 GPU；Kimi K2 4P/12D、96 冗余在 decode）。随意路由会造成池间失衡、KV 传错或 decode 池显存被冗余挤爆。
6. **误区：主机内存大就能无限分页。** host store 需要锁页内存，WSL2 锁页上限约系统 RAM 一半；显存要先给 KV 才能定 $K$；NVMe 约 11 GB/s，prefill 读整 tier 让 TTFT 到秒级；热点会漂移，固定热集在混合 workload 下命中率大降。容量规划要同时看 VRAM、锁页主机内存、NVMe、PCIe 带宽与上下文/并发。

**失效条件与故障边界**：显存不足使 $K<\text{top}_k$ 或无法为 KV 留空间；host store 锁页失败/内存不足且未启 disk tier；NVMe 读延迟/IOPS 不足；PCIe 与计算争用；热点使某层 $D\gg K$ 触发多 wave；默认 decode CUDA Graph 并发上限（$K/\text{top}_k$ 个请求）与目标并发不匹配；模型版本/量化格式/缩放因子与 host store 布局不一致；分布式解耦下 M2N 网络分区、attention 池故障丢失 KV、expert 池故障影响所有请求、路由表版本不一致；PD 场景 KV 传输失败或 decode 池容量不足。这些是系统级失效，不能只靠单层优化解决。

## 2024 年后的前沿与开放问题

**MegaScale-Infer**（预印本，2025，arXiv:2504.02263）是 attention–expert 解耦的代表：同层拆分、独立扩缩/异构、ping-pong、M2N 与性能模型驱动的部署计划；论文报告最高 1.90× 每 GPU 解码吞吐（Scaled-MoE vs TensorRT-LLM，A100 80GB bf16）与异构 H20/L40S 上最高 3.24×/1.86× 单位成本吞吐，并在约 10,000 GPU 生产集群报告 1.5–2.0× 成本下降（预印本/作者报告口径）。**SGLang Paged Experts**（官方文档 + 官方博客，2026-12-02）把专家分页合入 SGLang main，支持 host RAM 与 NVMe 三级、decode CUDA Graph 内 decide/copy、pre-copy、wave 与多量化格式；当前明确仅单 GPU、无投机解码、无 TP/EP。**MoE-Infinity**（预印本，2024，arXiv:2401.14361，v3 2025）用请求级专家激活轨迹做预取与缓存替换，报告个人设备 3.1–16.7× 每 token 延迟改善。**DeepSeek-V3**（技术报告/预印本，2024，arXiv:2412.19437）与 **Kimi K2**（官方博客，2025-07-20）展示 PD+EP 的生产拓扑：不同 EP 度、冗余、IB 直连/IBGDA、RDMA KV 传输与路由；**vLLM 大规模服务博客**（官方博客，2025-12-17）说明 PD 分离在 EP 中的必要性、DeepEP 高吞吐/低延迟选择与 Wide-EP 的 2.2k tok/s/H200（特定 H200 集群）。

开放问题：① 如何把 attention–expert 解耦、PD 分离与专家分页/EP 组合成统一架构，避免多次跨节点往返与多层复制；② 分页预取如何从单请求轨迹扩展到连续批处理、多租户与混合 workload，并把预测误差纳入 SLO；③ 主机内存/NVMe/CXL 等更大内存层级的带宽、容量、锁页内存、NUMA 与 PCIe 争用调度；④ 分页与 TP/EP、投机解码/MTP、量化格式（FP8/FP4）的兼容性与确定性；⑤ KV 传输与模型版本/缓存一致性的端到端协议；⑥ attention 池与 expert 池的故障隔离、弹性扩缩、副本放置与成本模型；⑦ 异构 GPU 下的最优配比与能效。

## 自测与面试追问

以下 5 题按概念、计算、推导、设计与诊断递进，用于自测，非企业真题。

**1. 概念：MegaScale-Infer 与 PD 分离都叫“解耦”，分离对象有何不同？** PD 按阶段拆为 prefill 池与 decode 池，KV 从 P 传到 D，池内仍是完整 attention+FFN；MegaScale-Infer 按模块拆，同层 attention 与 FFN 放不同节点池，每层做 M2N token 交换，attention 复制并保存 KV，expert 用 EP。两者可叠加（论文先做 prefill/decode 分离，再聚焦 decode 的模块解耦），但通信路径与容量模型不同。

**2. 计算：Qwen3-30B GPTQ，$E=128$、top-$k=8$、48 层、host store 13.9 GiB、$K=91$、$m=0.80\%$。求 $s_e$、每 token 复制专家数、字节与 52.8 GB/s 下时间。** $s_e=13.9\times2^{30}/(128\times48)\approx2.43\text{ MB}$；复制专家 $0.0080\times8\times48=3.07$；字节 $3.07\times2.43\text{ MB}\approx7.4\text{ MB}$；时间 $7.4\text{ MB}/52.8\text{ GB/s}\approx0.14\text{ ms}$（实测 0.195 ms，含 kernel 开销）。若 $K$ 降到 44（FP8、$s_e$ 更大），每 token 可达 38 个专家、179 MB、约 3.4 ms。

**3. 推导：为什么 paging 在 decode 可能优于 CPU offload，而 prefill 可能反过来？** paging 只拷贝缺失比例 $m$，CPU offload 在相同 VRAM 下把约 $1-K/E$ 的专家放到 CPU 计算；paging 占优近似当 $(1-K/E)/m>B_{\text{cpu}}/B_{\text{link}}$。decode 路由集中，左边 6.5–36，通常大于 CPU/PCIe 带宽比；prefill 几乎路由全部专家，左边接近 1，且 paging 要拷全部非驻留专家，而 CPU offload 可就地算，所以短 prompt prefill 可能 CPU offload 更好。

**4. 设计：80B NVFP4（48 GB）跑在 16 GB GPU，要求 4k 上下文、4 并发。如何选 $K$、host RAM、是否用 NVMe？如何检查 SLO？** 先算专家总字节与 $s_e$；由 $M_{\text{gpu}}$ 减去 attention、KV（4k×4 并发）与缓冲得专家预算，$K=\lfloor$预算$/(L_{\text{moe}}s_e)\rfloor$，$K\ge\text{top}_k$，希望 $K\ge\text{top}_k\times C$ 避免 decode wave；host RAM 至少放全部 $E$ 专家（锁页），不够则 NVMe tier；用 $C_{\text{miss}}(K)$、52.8 GB/s 与预取比例估拷贝/步，检查 TPOT SLO；prefill 要估读整 tier 的 TTFT（NVMe 约 11 GB/s），必要时限制 chunk/并发。博客中 16 GB GPU + 62 GB RAM 下 Qwen3-Next-80B NVFP4 得 116.2 tok/s，可作量级参考。

**5. 诊断：分页服务在混合 workload 下 TPOT 波动大，某些层很慢，可能原因与排查？** 看每层缺失率、路由不同专家数 $D$、是否多 wave、$K$ 是否因 KV/并发下降、host store 是否锁页失败或触发 disk tier、PCIe/NVMe 带宽与争用、预取命中率、是否有热点专家反复被淘汰（thrash）、batch 是否扩大专家并集。混合 workload 下热点漂移，固定热集/小 $K$ 会让某些层缺失骤增；$D>K$ 时 decode 也进 wave，拷贝与 kernel 次数放大。对策：增加 $K$（减 KV/并发）、启用/改进预取、降上下文/精度、把热点层单独规划或换更大显存/多卡 EP+分页；若 P99 仍差，按 SLO 重新分配显存与批量。

## 参考资料

- [MegaScale-Infer: Serving Mixture-of-Experts at Scale with Disaggregated Expert Parallelism](source:megascale-infer)：预印本（2025，arXiv:2504.02263）；attention/FFN 解耦、ping-pong、M2N、A100 80GB bf16 的吞吐/异构结果与 TBT 约束。
- [Paged Experts - SGLang](source:sglang-paged-experts-doc)：官方文档（2026）；$K$ 槽位、host store、disk tier、支持的量化格式、确定性与限制（单 GPU、无 TP/EP/投机）。
- [Paged Experts: Serving MoE Models Larger Than Your GPU in SGLang](source:sglang-paged-experts-blog)：官方博客（2026-12-02）；Qwen3/GPTQ/FP8/NVFP4 的命中、拷贝时间、KV 与 $K$ 置换、预取与 disk tier 细节。
- [MoE-Infinity: Efficient MoE Inference on Personal Machines with Sparsity-Aware Expert Cache](source:moe-infinity-2024)：预印本（2024，arXiv:2401.14361，v3 2025）；batch=1 请求级轨迹、预取与缓存替换、3.1–16.7× 延迟改善。
- [DeepSeek-V3 Technical Report](source:deepseek-v3-2024)：技术报告/预印本（2024，arXiv:2412.19437）；PD 分离 + EP32/EP320 与 KV/路由数据流。
- [Deploying Kimi K2 with PD Disaggregation and Large-Scale Expert Parallelism on 128 H200 GPUs](source:sglang-kimi-k2-ep-blog)：官方博客（2025-07-20）；1P1D、96 冗余专家、RDMA KV、动态 dispatch 与 128 H200 结果。
- [vLLM Large Scale Serving: DeepSeek @ 2.2k tok/s/H200 with Wide-EP](source:vllm-large-scale-serving-blog)：官方博客（2025-12-17）；EP 同步/dummy pass 与 PD 分离、DeepEP 高吞吐/低延迟选择。

## 覆盖检查与边界

本单元覆盖 `sys.inf.moe.disagg` 全部要点：① MegaScale-Infer 的 attention/expert 分离池与独立扩缩容（含异构、ping-pong、M2N、收益条件）；② PD 分离 + EP 的部署拓扑与 KV/路由数据流（DeepSeek-V3、Kimi K2、vLLM）；③ 专家分页（Paged Experts）与主机/SSD 卸载的预取、命中、字节与波次（含 MoE-Infinity 请求级轨迹对比）；④ 专家权重冷热分离与容量规划（$K$、VRAM、锁页主机内存、NVMe、KV 置换、热点漂移与 CPU offload 判据）；⑤ 传输延迟、一致性/确定性、故障域边界与失效条件。

边界：EP 的 dispatch/combine、重叠与 DeepEP/DeepGEMM 归 [专家并行与 all-to-all 推理](unit:sys.inf.moe.ep)；冗余、EPLB、迁移与负载度量归 [专家负载均衡、冗余与迁移](unit:sys.inf.moe.balance)；通用 TP/PP、PD 资源池与 KV 传输协议归 [分布式推理与分离部署](topic:sys.inf.distributed)；KV cache 自身容量/分页/前缀归 [KV Cache 与自回归解码](topic:sys.inf.kv)，其驱逐、分层池化与生命周期归 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)；训练侧 MoE 归 [混合专家（MoE）训练系统](topic:sys.train.moe)。本单元把专家分页与模块解耦视为推理系统问题，不重复 KV 分页/前缀缓存内部机制，也不展开通用容错设计。

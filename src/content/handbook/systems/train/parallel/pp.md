---
uid: sys.train.parallel.pp
kind: unit
title: "流水线并行（PP）"
description: "推导 GPipe 同步气泡公式、1F1B 激活显存压缩、interleaved 1F1B 与 Zero Bubble/DualPipe 的调度差异，计算激活峰值与权重陈旧代价，并给出微批数与 stage 数的手算示例。"
order: 3
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

张量并行把一层矩阵切到多卡，但若模型有 80 层、每卡还想少放通信，就需要沿**深度**切分：把不同层放进不同 stage，一批数据依次流过 stage 1、2……直到最后一个 stage 得到 loss，再反向传回梯度。这就是流水线并行（Pipeline Parallelism，PP）。问题在于流水线在填充和排空阶段会有“气泡”：前面的 stage 等数据、后面的 stage 等梯度；不把大批次拆成微批（micro-batch）并交错调度，GPU 会大量空闲。GPipe 用同步微批流水线证明超大模型可训练（[GPipe](source:gpipe)，同行评议，NeurIPS 2019），PipeDream 进一步提出 1F1B 调度与异步权重陈旧问题（[PipeDream](source:pipedream)，同行评议，SOSP 2019）。

本单元回答：**气泡怎么算、微批如何填充、1F1B 为什么省激活显存、interleaved/Zero Bubble/DualPipe 各改了什么？** 现象上：8 个 stage、32 个微批时气泡约 18%，微批加到 64 个降到约 10%；GPipe 能跑通但显存随微批数线性增长，1F1B 在同等气泡下把激活压到与 stage 数相关；异步 PipeDream 吞吐更高却要处理权重陈旧。

学完本单元，你应能：

1. 推导 GPipe 同步调度的气泡比例 $(p-1)/(m+p-1)$，解释总时隙与有用计算时隙的来源。
2. 说明 1F1B 如何在稳定阶段交替前向/反向、把在途微批从 $O(m)$ 降到 $O(p)$，并区分它与 GPipe 的气泡关系。
3. 解释 interleaved 1F1B 的气泡公式与代价、Zero Bubble 拆分输入梯度与权重梯度的思路，以及 DualPipe 双向重叠通信与计算的动机。
4. 描述 PipeDream 的权重陈旧（weight staleness）及版本控制、权重快照、2BW 等校正手段，判断异步流水线的收敛与一致性风险。
5. 用给定 $p$、$m$、层数、序列长度与隐藏维手算气泡比例、激活峰值与 stage 间通信量，并给出微批数选择依据。

## 先修与直觉

先修包括 [神经网络与反向传播](topic:fnd.dl.neural)（前反向依赖与链式法则）、[Transformer 与注意力](topic:core.arch.attention)（每层计算量与激活张量），以及 [集合通信与重叠](topic:sys.train.communication) 的点到点通信概念。若对激活构成不熟，先看 [显存管理与重计算](topic:sys.train.memory)；若对单层切分不熟，看 [张量并行（TP）](unit:sys.train.parallel.tp)。

直觉上，PP 像一条多道工序的工厂：每道工序（stage）只做一部分层，原料（微批）依次流过。若每次只投一整批，第一道工序做完后要等后续所有工序和梯度回来，其他工序大量空闲；把大批拆成许多小批依次投入，各工序就能同时工作。生产线的“爬坡”和“收尾”无法满载，这部分时间就是气泡；每个工件等待后续工序时，中间产物（激活）必须暂存，暂存数量决定显存。边界：PP 切的是**层**，不切单层矩阵，一个 stage 内的单层仍要完整放进一张卡；气泡比例只衡量 stage 忙碌程度，不等于端到端吞吐，微批太小会降低 GEMM 效率，stage 间 p2p 通信、负载不均与慢卡也会吞掉收益。

## 定义、符号与假设

设 stage 数（并行度）为 $p$，一个优化器步内微批数为 $m$，每 stage 含 $L_s=L/p$ 层（总层数 $L$），微批大小（每卡每微批 token 数）$B_m$，序列长度 $S$，隐藏维 $h$。记：

- $t_f$、$t_b$：一个 stage 处理一个微批的前向、反向时间；假设各 stage 同构且 $t_f=t_b=T$（若 $t_f\ne t_b$ 但各 stage 相等，气泡比例不变，总时间按 $(t_f+t_b)$ 缩放）；
- $A_{\text{layer}}$：单层、单微批激活字节；$A_{\text{stage}}=L_sA_{\text{layer}}$；
- 气泡比例 $b$：一个优化器步中流水线空闲时隙占总时隙的比例；
- 权重陈旧（staleness）：异步流水线中某微批前向与反向使用的参数版本与其他 stage 当前版本的差异。

**假设**：同步流水线（GPipe/1F1B/interleaved/Zero Bubble 同步变体）在一个优化器步末统一同步梯度；各 stage 计算时间相等；忽略 stage 间 p2p 通信与优化器步时间（后文单独估算）。真实集群中，嵌入层/LM head 所在 stage、层间注意力与 MLP 比例、重计算开关、跨机拓扑都会破坏同构假设。

**定义（微批）**：把全局批大小 $B_{\text{global}}$ 拆成 $m$ 份，每份 $B_{\text{global}}/m$（含数据并行维时除以 DP 度），沿流水线依次流过各 stage；$m$ 越大，气泡越小，但单个微批 token 数越少。

**定义（1F1B）**：稳定阶段每个 stage 交替执行一个微批的前向（Forward）与一个更早微批的反向（Backward），在保持梯度依赖正确的前提下限制在途微批数量。

## 推导：流水线气泡、1F1B 与激活显存

### GPipe 同步调度的气泡公式

GPipe 先把 $m$ 个微批依次送进流水线做前向，全部前向结束后再做全部反向，最后统一同步梯度。在 $t_f=t_b=T$ 的同构假设下：

- 前向阶段：stage 1 在 $t=1$ 开始第 1 个微批，stage $p$ 在 $t=p$ 才收到第 1 个；到 stage $p$ 完成第 $m$ 个，共 $m+p-1$ 个前向时隙。
- 反向阶段：反向从最后 stage 收获 loss 后开始，同样需 $m+p-1$ 个反向时隙。
- 总时隙 $2(m+p-1)$，有用前向+反向时隙 $2m$，气泡时隙 $2(p-1)$。

于是

$$
b_{\text{GPipe}} = \frac{2(p-1)}{2(m+p-1)} = \frac{p-1}{m+p-1},
\qquad
T_{\text{GPipe}} = 2(m+p-1)T,
\qquad
\eta_{\text{GPipe}} = \frac{m}{m+p-1}.
$$

推导只要求各 stage 的 $t_f$、$t_b$ 相同；即使前向与反向时间不同，只要各 stage 一致，比例不变。若某些 stage 层数不同（如首尾含 embedding/LM head），慢 stage 成为瓶颈，实际气泡大于公式值。

### 1F1B 调度与激活峰值

1F1B 不再“全部前向再全部反向”，而是在完成 $p-1$ 个左右微批的预热后进入“1 前向、1 反向”的交替稳态，最后排空剩余反向。假设 $m\ge p$ 且各 stage 同构，总时隙数与 GPipe 相同，仍为 $2(m+p-1)$，同步 1F1B 的气泡比例也近似 $(p-1)/(m+p-1)$；它的核心收益是**激活显存**而非气泡。GPipe 必须同时保存全部 $m$ 个微批在前向中的激活直到反向回来；1F1B 在稳定阶段尽快消费早期微批的激活，任一 stage 同时保存的“已前向、未反向”微批数不超过约 $p$ 个：

$$
M_{\text{act,GPipe}} \approx m\cdot A_{\text{stage}},
\qquad
M_{\text{act,1F1B}} \approx p\cdot A_{\text{stage}}.
$$

当 $m\gg p$ 时，1F1B 把激活峰值从 $O(m)$ 降到 $O(p)$；它不减少权重与优化器状态（由 stage 内层数决定，必要时需 TP/DP 分片），也不减少 stage 间传输的激活总量（每个微批仍要跨 $p-1$ 个边界传一次前向激活与一次反向梯度）。

### interleaved 1F1B、Zero Bubble 与 DualPipe

把每张卡负责的 $L_s$ 层再切成 $v$ 个虚拟 chunk，一个微批依次经过 $p\cdot v$ 个 chunk，调度器按 chunk 轮转。在等 chunk 时间、$m$ 个微批假设下，气泡比例近似为

$$
b_{\text{interleaved}} \approx \frac{p-1}{m\cdot v + p - 1}.
$$

$v=2$ 或 $4$ 时气泡约按因子 $v$ 下降；代价是每 stage 为多个 chunk 维护激活与调度状态，峰值激活高于普通 1F1B（具体倍数取决于 $v$、$m$、chunk 划分与重算），p2p 消息更小更多、固定延迟与复杂度上升。

- **Zero Bubble（ZB）**：反向包含对输入的梯度（B，必须尽快传回前一层解除依赖）与对权重的梯度（W，只影响参数更新，可延后）。ZB 优先调度 B，把 W 塞进原本空闲的气泡时隙；论文报告在相近显存下把气泡压到 1F1B 的约 1/3（ZB-H1），放宽显存与调度约束可继续降低（ZB-H2）（[Zero Bubble](source:zero-bubble-pp)，预印本，2023）。代价是额外 W 缓冲、更新/同步顺序更复杂，且实际内核上 B/W 不总能独立拆分。
- **DualPipe**：DeepSeek-V3 面向含大量跨机 all-to-all 的 MoE 训练，把微批拆成两个方向同时注入，让一部分微批前向与另一部分反向在同一 stage 重叠，并把专家并行 all-to-all 塞进计算空隙（[DualPipe 仓库](source:dualpipe-repo)，开源项目，2025；[DeepSeek-V3](source:deepseek-v3-2024)，技术报告，2024）。它主要用于“计算—通信重叠”而不仅是压缩纯气泡，代价是调度复杂、激活/权重副本与实现耦合更高。

### PipeDream 的异步调度与权重陈旧

PipeDream 允许每个 stage 收到反向梯度后立即更新本地权重，不必等整个优化器步结束；微批在各 stage 间异步流动，没有全局填充/排空气泡，吞吐更高。但代价是权重陈旧：某微批在 stage 1 前向时用版本 $v$ 的权重，到达 stage $k$ 时可能已更新到 $v+\Delta$；反向时同一微批在不同 stage 可能用不同版本算梯度，导致前向与反向不一致；各 stage 独立更新也可能让同一参数暂时不一致。PipeDream 用 **weight stashing（权重暂存）**为每个在途微批记录前向使用的权重版本，在反向时复用同一版本，并用版本号/权重快照管理更新；实务中还有 **2BW（两版本权重缓冲）** 这类只保留少量权重版本的简化校正方案，以及周期同步、版本上限、梯度裁剪等组合。2BW 只是其中一种工程折中，不是异步流水线收敛的充分条件；判断可用性要看陈旧上界（由 $p$、在途微批数与更新频率决定）、任务对陈旧梯度的敏感度，以及与同步基线的对比验证。对收敛敏感的大模型预训练，常见保守做法仍是同步 1F1B 或仅在经验证的范围内有限异步。

## 机制、伪代码与复杂度

```text
输入: p 个 stage, m 个微批, 每 stage 的层集合 L_s
1  # 预热: 尽快填满流水线
2  for i = 1..min(m, p-1):
3      stage s 计算 F(i) 的前向; 若有下一 stage 则发送激活
4  # 稳定阶段: 1F1B
5  for i = 1..m:
6      若尚有未做前向的微批 j: 计算 F(j), 发送激活
7      取最早已完成前向的微批 i, 计算其反向 B(i), 传回输入梯度
8  # 排空
9  for 剩余微批: 计算 B(i)
10 步末: 对所有参数梯度执行数据并行 AllReduce/ReduceScatter（若启用 DP）
```

**复杂度**：每卡每步计算 $m$ 个微批在其 $L_s$ 层上的前向与反向，时间 $O(m L_s B_m S)$；激活空间 1F1B 为 $O(p A_{\text{stage}})$，GPipe 为 $O(m A_{\text{stage}})$；p2p 通信为每微批每个边界一次前向激活与一次反向梯度，每 stage 每条相邻边界每步发送约

$$
C_{\text{p2p,stage}} \approx 2\cdot m\cdot V_{\text{act}} = 4m B_m S h\ \text{字节},
$$

其中 $V_{\text{act}}=2B_m S h$。与 stage 计算量 $6mB_mS\cdot P_{\text{stage}}$ 相比，通信/计算比约 $O(h/P_{\text{stage}})$，对每 stage 有数亿到数十亿参数的模型通常很小；PP 真正的大头通常是气泡、stage 负载不均与激活显存，但微批很小、$m$ 很大或跨机延迟高时，p2p 固定延迟与排队会成为不可忽略的次要项。

## 手算示例：气泡比例与激活显存

### 示例 A：8 个 stage、32 个微批的气泡与效率

取 $p=8$、$m=32$、单微批单 stage 前向时间 $T=0.15$ s：

$$
b = \frac{p-1}{m+p-1} = \frac{7}{39} \approx 17.95\%.
$$

有用时间 $2mT=2\times32\times0.15=9.6$ s；气泡 $2(p-1)T=2\times7\times0.15=2.1$ s；总时间 11.7 s；有效率 $9.6/11.7=82.05\%$。$m=64$ 时 $b=7/71=9.86\%$；$m=128$ 时 $7/135=5.19\%$。$m$ 翻倍使气泡约减半，但每微批 token 数缩小。改用 interleaved 1F1B、$v=4$、仍 $p=8$、$m=32$：

$$
b_{\text{interleaved}} \approx \frac{7}{32\times4+7} = \frac{7}{135} \approx 5.19\%,
$$

与非交错 $m=128$ 同量级，但不必把微批再切小 4 倍；代价是激活显存与调度复杂度上升。

### 示例 B：激活显存——GPipe 与 1F1B

取 $p=4$、$m=16$、$L=40$ 层（每 stage 10 层）、$h=5120$、$S=2048$、$B_m=1$、BF16，假设单层激活含 $c=12$ 个 $B_mS h$ 量级的 BF16 张量（量级假设，随架构、FlashAttention、SwiGLU 与重算变化）。单个 $B_mS h$ 张量

$$
B_m\cdot S\cdot h\cdot 2 = 1\times2048\times5120\times2 = 20.97\ \text{MB}.
$$

单层 $A_{\text{layer}}\approx12\times20.97=251.7$ MB；每 stage 单微批 $A_{\text{stage}}=10\times251.7=2.517$ GB。

- GPipe：$m=16$ 个微批同时在途 → $16\times2.517=40.3$ GB 激活/卡；
- 1F1B：在途约 $p=4$ 个微批 → $4\times2.517=10.1$ GB/卡；
- 逐层检查点：只存层输入（约 2 个张量量级，$c'\approx2$）→ $A_{\text{stage}}\approx10\times2\times20.97=0.419$ GB/微批；1F1B 下 $4\times0.419=1.68$ GB，但反向重算使计算量增加约一次前向（约 33% FLOPs）。

### 示例 C：微批选择的连带影响

固定全局批 $B_{\text{global}}$ 与 DP 度，每卡每微批 token 数 $B_m=B_{\text{global}}/(m\cdot\text{DP})$。若全局批 2M token、DP=8、$m=32$，$B_m=2{,}000{,}000/(32\times8)=7812$ token；$m=64$ 时 3906；$m=128$ 时 1953。气泡随 $m$ 下降，但 GEMM 的 $M$ 维同步下降；当 $B_m$ 接近单样本甚至更小时，GEMM 效率与 Tensor Core 利用率下降，收益被抵消。工程上常用 $m$ 为 $4p$–$8p$ 量级并实测 MFU 与显存，而不是无脑增大 $m$。

## 对比与权衡：GPipe、1F1B、interleaved、Zero Bubble、PipeDream 与 DualPipe

| 调度 | 气泡（同构同步假设） | 激活峰值 | 权重一致性 | 主要代价与适用 |
| --- | --- | --- | --- | --- |
| GPipe | $(p-1)/(m+p-1)$ | $O(mA_{\text{stage}})$ | 步末同步，一致 | 实现最简单；$m$ 大时激活爆炸 |
| 1F1B | 约 $(p-1)/(m+p-1)$ | $O(pA_{\text{stage}})$ | 同步，一致 | 显存与吞吐平衡，主流同步选择 |
| interleaved 1F1B | 约 $(p-1)/(mv+p-1)$ | 高于 1F1B（随 $v$ 增） | 同步，一致 | 小气泡换显存与更多 p2p 消息 |
| Zero Bubble | 约 1F1B 的 1/3（ZB-H1 报告） | 相近或更高 | 同步变体一致 | 拆 B/W 延迟权重梯度；内核依赖强 |
| PipeDream（异步） | 无全局气泡 | 取决于在途窗口 | 允许陈旧，需 stashing/2BW | 吞吐高但收敛风险，需验证 |
| DualPipe | 低于同步 1F1B | 较高，需双份在途 | 同步语义为主 | 服务 MoE/通信重叠，实现复杂 |

**为何同步场景仍以 1F1B 为基线？** 它把激活从 $O(m)$ 降到 $O(p)$，让 $m$ 可以更大以压缩气泡，同时不引入权重陈旧；interleaved、Zero Bubble、DualPipe 都是在它之上的调度改进，各有显存、实现或硬件前提。PipeDream 类异步调度在推理/小模型或可接受一定陈旧的任务上更有空间，但大模型预训练常要求严格或可验证的收敛。

## 常见误区、反例与失效条件

1. **误区：气泡公式对所有 PP 调度成立。** 它只描述各 stage 同构、同步的 GPipe；同步 1F1B 气泡相近，但 interleaved 约为 $(p-1)/(mv+p-1)$，Zero Bubble 与 DualPipe 不同，异步 PipeDream 没有统一全局气泡。若各 stage 层数不均（embedding、LM head、不同注意力/MLP 比例），慢 stage 决定步时间，公式会低估气泡。
2. **误区：1F1B 的主要好处是消除气泡。** 同步 1F1B 气泡与 GPipe 同阶，收益是把激活从 $m A_{\text{stage}}$ 降到约 $p A_{\text{stage}}$；把它当“零气泡”会低估显存或在 $m$ 不够大时误判吞吐。
3. **误区：微批数 $m$ 越大越好。** 增大 $m$ 降气泡，但固定全局批会缩小 $B_m$，GEMM 的 $M$ 维变小、有效 TFLOPS 下降；GPipe 还会线性增激活。反例：$m=128$ 气泡仅 5%，但每微批仅 1–2 个样本，GEMM 效率从 45% 降到 20%，端到端更慢。
4. **误区：PipeDream 可无代价替换 GPipe/1F1B。** 异步更新导致权重陈旧与梯度版本不一致；无 weight stashing/版本控制或 2BW 等校正时，前向与反向可能用不同权重，收敛可能变差甚至发散。2BW 只是两版本缓冲的折中，不保证任意 $p$、$m$ 下收敛，必须做与同步基线的 loss/梯度对比并监控版本差。
5. **误区：PP 通信可忽略，所以只看气泡。** p2p 字节通常远小于计算，但每微批每边界都有前向激活与反向梯度消息；$m$ 大、微批小、跨机或多路小消息时，固定延迟、排队与端点调度会累积。更常见的是 stage 负载不均与慢卡让所有 stage 互相等待。
6. **误区：PP 能解决单层放不下。** PP 只按层切分；若某层（超大词表 embedding、长上下文注意力中间量）本身超过单卡显存，PP 无效，必须结合 TP、序列并行、词表并行或重计算。

**失效条件**：stage 划分不合理使首尾 stage 偏重；$m$ 小于 stage 数时 1F1B 无法进入稳态；微批过小导致内核效率崩坏；重计算与流水线叠加使 $t_b\ne t_f$ 或反向变长；异步流水线权重版本管理出错会造成静默梯度错误，需要版本号校验与回归测试。

## 2024 年后的前沿与开放问题

- **Zero Bubble 与调度细分**：Zero Bubble 把反向拆成输入梯度与权重梯度，用延迟的权重梯度填气泡（[Zero Bubble](source:zero-bubble-pp)，预印本，2023）；实际收益依赖模型形状与 kernel 能否独立计算 B/W。
- **双向流水线与通信重叠**：DeepSeek-V3 报告与开源 DualPipe 仓库描述面向 MoE 训练的双向流水线，把前向/反向计算与专家并行 all-to-all 重叠（[DeepSeek-V3](source:deepseek-v3-2024)，技术报告，2024；[DualPipe](source:dualpipe-repo)，开源项目，2025）；Llama 3 技术报告给出大规模训练中流水线并行与 TP/DP/CP 组合的实践（[Llama 3](source:llama3-2024)，技术报告，2024）。这些配置依赖集群与模型，不能直接照搬。

开放问题：① 异构层、MoE 与长上下文注意力下，如何自动划分 stage 与 chunk 使气泡和显存同时最优？② Zero Bubble 的 B/W 拆分能否在主流 GPU 内核与通信库上稳定获得报告中的气泡缩减？③ DualPipe 类双向调度与 FSDP2/TP/EP 组合时，参数版本、显存与检查点如何统一？④ 有限异步流水线（带陈旧上界）能否替代同步 1F1B，如何验证收敛与可复现？⑤ 万卡故障/慢卡频发时，stage 重排与弹性如何减少整步等待（见 [集群调度、容错与检查点](topic:sys.train.cluster)）？

## 自测与面试追问

下面 5 道递进题用于自测，不是企业真题。

**1. 推导：$p=8$、$m=32$，GPipe 气泡比例、有效利用率、总时隙与气泡时隙各多少？** $b=(p-1)/(m+p-1)=7/39\approx17.95\%$；总时隙 $2(m+p-1)=78$，有用 $2m=64$，气泡 $2(p-1)=14$；有效率 $64/78=82.05\%$。

**2. 机制：1F1B 为什么降低激活显存？与 GPipe 气泡差多少？** 预热后交替做前向与反向，及时消费早期微批的激活，使每 stage 在途微批数约 $p$ 而不是 $m$，激活从 $mA_{\text{stage}}$ 降到 $pA_{\text{stage}}$；同步且同构时总时隙同为 $2(m+p-1)$，气泡同阶，收益主要是显存而非气泡。

**3. 计算：$p=8$、$m=32$、$v=4$ 的 interleaved 1F1B 气泡？与普通 $m=128$ 相比？** $7/(32\times4+7)=7/135\approx5.19\%$，与 $m=128$ 的 $7/(128+7)=5.19\%$ 同量级；interleaved 无需把微批再切小 4 倍，代价是激活显存、p2p 消息与调度复杂度上升。

**4. 机制：PipeDream 权重陈旧如何产生？2BW 解决什么、不解决什么？** 各 stage 收到反向梯度即更新权重，导致不同微批前向/反向及不同 stage 使用不同版本；weight stashing/版本快照记录前向权重并在反向复用，2BW 通过只保留两份权重缓冲限制版本差；它能缓解版本不一致，但不保证收敛，仍需陈旧上界、同步/刷新策略与基线验证。

**5. 设计：70B、64 张 80 GB 卡、PP=8、DP=8，如何选微批并核算？** 把 80 层均分为每 stage 10 层；每 GPU 参数+梯度约 $70/8\times4=35$ GB，优化器状态若由 DP 侧 ZeRO-1 分片约 $12\times70/(8\times8)=16.4$ GB，余约 28 GB 给激活与通信。若每微批激活 $A_{\text{stage}}\approx2.5$ GB，1F1B $p=8$ 约需 20 GB，需检查点或减小每微批 token；$m=32$ 气泡 $7/39=17.9\%$，$m=64$ 为 $7/71=9.9\%$，但 $B_m$ 减半降低 GEMM 效率；建议在 $m=32$–64 之间实测 MFU、激活峰值与 p2p 时间，必要时用 interleaved $v=2$ 或 Zero Bubble，并核对 stage 负载与跨机带宽。

## 参考资料

- [GPipe](source:gpipe)：同行评议（NeurIPS 2019）；同步微批流水线与气泡公式。
- [PipeDream](source:pipedream)：同行评议（SOSP 2019）；1F1B 调度、异步流水线与权重陈旧。
- [Zero Bubble](source:zero-bubble-pp)：预印本（2023）；拆分输入梯度与权重梯度填气泡。
- [Llama 3](source:llama3-2024)：技术报告（2024）；大规模训练中流水线并行与整体并行组合。
- [DeepSeek-V3](source:deepseek-v3-2024)：技术报告（2024）；DualPipe 与计算—通信重叠。
- [DualPipe repository](source:dualpipe-repo)：开源项目（2025）；双向流水线调度实现。

## 覆盖检查与边界

本单元覆盖 `sys.train.parallel.pp` 的全部要点：① GPipe 把大批拆成微批顺序流过各 stage、步末统一同步梯度，并推导气泡 $(p-1)/(m+p-1)$；② 1F1B 稳定阶段交替前向/反向，把激活峰值从 $O(m)$ 降到约 $O(p)$，并说明其与 GPipe 气泡的关系；③ interleaved 1F1B 的气泡公式与显存/消息代价，Zero Bubble 拆 B/W、DualPipe 双向重叠的动机与差异；④ PipeDream 的权重陈旧、版本控制/权重快照/2BW 等校正与异步收敛风险。边界：PP 只管层与微批调度；[层内矩阵](unit:sys.train.parallel.tp)、[数据与状态](unit:sys.train.parallel.dp)、[序列并行](unit:sys.train.parallel.sp-cp)、[专家并行](unit:sys.train.parallel.ep) 由其他单元负责。激活重计算/offload 细节归 [显存管理与重计算](topic:sys.train.memory)，微批与全局批配置归 [训练框架](topic:sys.train.frameworks)。

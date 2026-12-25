---
uid: sys.train.rl-infra.orchestration
kind: unit
title: "编排框架：verl 与 OpenRLHF"
description: "拆解 verl（HybridFlow）的单控制器 actor/资源池模型与 OpenRLHF 的 Ray 多角色调度，推导控制面与数据搬运开销，给出角色内存、批量 RPC 与失败重试的工程规则。"
order: 3
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

一个 RLHF/RL 作业不是单个模型的一次前向，而是多个模型、多个阶段组成的数据流：策略（actor）先 rollout 出回答，奖励模型或规则验证器打分，参考模型（reference）计算 KL 基准，有时 critic 估计价值，然后 actor 更新，再把新权重同步回 rollout 引擎。每个角色需要的并行策略、显存与执行时间都不同；若用若干独立脚本手工串联，常见的现象是：某个阶段 GPU 空转等待上一阶段文件落盘；几十万条轨迹经 Python 对象逐条传递，控制进程 CPU 打满而 GPU 利用率只有 30%；某条 reward 计算超时导致整批卡死；实验配置与样本版本散落在临时目录，无法复现。

编排框架要解决的是：**用什么编程模型表达这条多模型数据流，如何把角色映射到有限的 GPU 资源池，控制面与数据面各自要花多少代价，以及在大规模 prompt 集、异步生成与失败样本存在时如何保持吞吐和可复现。** 本单元以 verl（HybridFlow）与 OpenRLHF 为主线，学完你应能：

1. 说明单控制器编程模型如何用 actor 抽象与资源池表达 rollout/训练混合流，以及 actor 内部如何组织 SPMD 并行。
2. 描述 OpenRLHF 的 Ray 角色调度（actor、critic、reward、reference）、vLLM 后端与 PPO/GRPO/DPO 的数据流差异。
3. 用 RPC 次数、数据量与对象存储带宽推导控制面开销，给出“按块批处理而非逐样本调用”的定量理由。
4. 规划角色内存与 GPU 占用，解释省略 critic、共享 reference、colocate 等做法对峰值显存与步时间的影响。
5. 设计 prompt 流式读取、异步队列、失败重试与版本记录，识别控制面瓶颈、对象存储溢写与重试偏差等失效模式。

## 先修与直觉

需要先了解 [大语言模型的强化学习](topic:core.rl.llm-rl) 中 PPO 的 actor/critic/reference 角色与 [可验证奖励强化学习](topic:core.rl.rlvr) 中无需价值模型的组相对方法；系统侧需要 [并行策略](topic:sys.train.parallel)、[集合通信与重叠](topic:sys.train.communication)，以及前序的 [Rollout 生成与推理引擎](unit:sys.train.rl-infra.rollout) 与 [权重同步与并行重排](unit:sys.train.rl-infra.weightsync)。

直觉上，RL 训练是一个“多车间工厂”：rollout 车间负责把原料（prompt）加工成半成品（轨迹），奖励车间质检，参考车间提供基准，训练车间用带标签的半成品更新机器（策略）。编排框架就是生产调度系统：单控制器像中央调度室，按配方依次呼叫各车间；Ray 像分布式任务市场，把每个车间注册为 actor，由运行时负责放置与通信。两条边界：第一，编排只决定“谁在什么时候、在哪张卡上、按什么数据流执行”，不定义 RL 目标函数（在 core 领域）也不实现并行 kernel（在 parallel 主题）；第二，数据面吞吐（tokens/s、GPU FLOPs）与数据搬运/控制面吞吐是两本账，前者很高时后者可能先成为瓶颈。

## 定义、符号与假设

- **角色（role）**：数据流中的一个模型实例或函数，常见有 actor（可训练策略）、critic（价值模型）、reference（冻结参考策略）、reward（奖励模型或验证器）；GRPO 等可省略 critic，规则型奖励可省略 reward model。DPO 只使用 actor 与 reference 在离线偏好对上优化，不经过 rollout 与 reward 循环。
- **actor 抽象**：把“一个模型 + 其并行策略 + 一组 worker”封装成可远程调用的对象；调用者看到的是 `generate`、`log_prob`、`update` 等方法，内部由多张卡 SPMD 执行。
- **资源池（resource pool）**：一组 GPU rank 及其拓扑/放置约束；actor 被绑定到资源池，多个 actor 可共享同一池（colocate、按阶段切换），也可分别占用互不相交的池（disaggregated）。
- **单控制器（single-controller）**：由一个控制进程运行 Python 数据流，顺序或异步地调用各 actor；actor 内部是多控制器/多 worker 的并行执行（HybridFlow 的“混合编程模型”即单控制器数据流 + actor 内多控制器并行）。
- **Ray actor 与 placement group**：Ray 的分布式对象模型；placement group 以 bundle（通常一个 GPU）为单位预留资源，OpenRLHF 用它把多个模型角色放置到 GPU 上并支持 colocate。

**符号与假设**：$B_p$ 为每步 prompt 数，$G$ 为每 prompt 采样组大小，$L$ 为总序列长度，$N_{\text{seq}}=B_p G$，Token 记录包含 token id（4 字节）、行为 logprob（4 字节）、loss mask（1 字节）与 advantage（4 字节）等；控制面 RPC 次数记为 $N_{\text{rpc}}$，单次 RPC 固定延迟 $t_{\text{rpc}}$，数据量 $V$，控制面有效带宽 $\beta_{\text{ctrl}}$。示例假设单次 RPC 2 ms、节点内/集群间对象传输有效带宽 10 GB/s、GPU 峰值 1 PFLOP/s BF16、MFU 40%，均为教学假设。文档不假设某个版本的框架 API 细节，具体接口以官方文档为准。

## 推导：数据流、控制面与资源映射

### 1. 一条 RL 步的数据流

以 PPO/GRPO 为例，编排器在每个优化步要驱动以下阶段：

1. **取 prompt**：从大规模数据集流式取一个 batch，必要时按长度分桶或去重。
2. **rollout**：actor 的推理实例按组大小 $G$ 生成回答，记录 token、行为 logprob、停止原因与策略版本。
3. **奖励/验证**：调用奖励模型（GPU）或规则验证器、代码沙箱（CPU），得到标量/过程奖励；可并行执行但需超时与重试。
4. **参考与旧策略打分**：reference 计算每个 token 的参考 logprob（可选但通常用于 KL）；actor 重算旧 logprob（或直接使用 rollout 记录的 logprob），供比率与优势计算。
5. **优势与损失**：按算法计算 GAE（PPO）或组内归一化优势（GRPO），打包成训练张量。
6. **更新**：actor（以及 critic）执行前向/反向与优化器步；若有 critic，其更新与 actor 类似。
7. **同步**：把新权重重排并同步到 rollout 引擎（见 [权重同步](unit:sys.train.rl-infra.weightsync)），开始下一步。

这条链中每个阶段都有“计算在 GPU、数据在 CPU/内存、控制流在控制器”的三层结构。编排框架若把每个阶段做成全局 barrier，则步时间是各阶段之和；若用队列把 rollout 与训练解耦，则步周期受最慢阶段约束，但会引入策略滞后（见 [异步 rollout](unit:sys.train.rl-infra.async)）。

### 2. 数据量核算

一步需要搬运的 token 级记录量约为

$$
V_{\text{step}} \approx N_{\text{seq}}\, L\,(b_{\text{id}} + b_{\text{logp}} + b_{\text{mask}} + b_{\text{adv}}),
$$

其中 $b_{\text{id}}=4$、$b_{\text{logp}}=4$、$b_{\text{mask}}=1$、$b_{\text{adv}}=4$ 字节，合计 13 字节/token。若同一份轨迹要分别送给奖励、参考模型与训练，可能重复搬运 2–4 次。取 rollout 单元示例 $B_p=128$、$G=8$、$L=2560$，则 $N_{\text{seq}}=1024$、token 总数 $2{,}621{,}440$：

$$
V_{\text{step}} \approx 2.62144\times10^6 \times 13\ \text{字节} \approx 34.1\ \text{MB}.
$$

三次传递约 100 MB，按 10 GB/s 只需约 10 ms，远小于数百秒的步时间。**结论：只要按张量块打包，数据体量本身通常不是瓶颈；真正的风险是把数据拆成大量 Python 对象/小 RPC。**

### 3. 控制面开销

控制器发起 $N_{\text{rpc}}$ 次远程调用的总开销可写成

$$
T_{\text{ctrl}} = N_{\text{rpc}}\,t_{\text{rpc}} + \frac{V_{\text{step}}}{\beta_{\text{ctrl}}} + N_{\text{barrier}}\,t_{\text{barrier}}.
$$

沿用上例：若逐条序列调用一个返回对象，$N_{\text{rpc}}=1024$，$t_{\text{rpc}}=2$ ms，仅固定延迟就 $1024\times2=2.05$ s；若按 prompt 合并，$N_{\text{rpc}}=128$，约 0.26 s；若把 16 个 prompt 合成一个含张量列表的调用，$N_{\text{rpc}}=8$，约 16 ms，再加 10 ms 数据传输，总约 26 ms。相比 2.05 s，批处理带来约 80 倍的控制面加速。步时间 222 s 时 2 s 约占 0.9%，但小模型/短步（例如 20 s 一步）时就是 10%，足以拖垮扩展效率。经验规则是：**按块（chunk/micro-batch）批处理，返回连续张量或 NumPy/共享内存块，避免逐样本 RPC 与逐 token Python 对象。**

若使用 Ray object store，大对象会进入共享内存（同节点零拷贝，跨节点走网络）；当并发对象超过 object store 容量时会溢写到磁盘，表现为延迟骤增、吞吐抖动。因此需要在控制器侧做背压与流式消费，不能无限把轨迹堆在对象存储中。

### 4. 资源池与角色放置

一个资源池可表示为 GPU 集合与放置策略。若多个角色共享同一池并**顺序**执行（colocate），每卡峰值显存约为各阶段峰值的最大值；若所有角色**同时驻留**，则峰值约为各角色状态之和。前者的约束是

$$
M_{\text{per-gpu}} \ge \max_{r}\left(M_r + A_r\right),
$$

其中 $M_r$ 是角色 $r$ 的权重/优化器状态/缓存，$A_r$ 是激活与临时工作区；后者则是 $\sum_r$ 之和。训练状态通常按每参数 16 字节（BF16 权重 2 + 梯度 2 + FP32 主权重 4 + Adam 矩 8）估算，推理权重约 2 字节/参数，参考/奖励前向只需权重与激活。以 70B 模型、64 张 80 GB 卡、FSDP-64 为例：

- actor 训练状态：$70\times10^9\times16/64=17.5$ GB/卡；
- critic 训练状态（若 PPO）：再 17.5 GB/卡；
- reference 前向权重：$140/64=2.19$ GB/卡；
- reward model（假设同规模）：2.19 GB/卡。

仅模型状态合计约 39.4 GB/卡；若再叠加激活（可能 10 GB 级）与 rollout 的 KV cache（长上下文可达 20 GB 级），同时驻留就会超过 80 GB。用 GRPO 省略 critic 可省下 17.5 GB/卡与约一半训练计算；把 reference/reward 与 actor 顺序共享资源池，则每卡只需容纳各阶段峰值的最大值。这说明**角色是否省略、是否共享、是否同时驻留，直接决定 80 GB 卡能否跑起来**，不是纯配置细节。

### 5. 同步编排与流水线编排

若把各阶段视为串行阶段，同步编排的步时间为 $T_{\text{step}}=\sum_i T_i$；若把 rollout 与训练拆到独立资源池并用队列连接，理想流水线周期为 $T_{\text{period}}=\max_i T_i$（需承担滞后与版本管理）。以 rollout 单元的工作量为例，7B、8 卡时 rollout 约 175 s、训练与参考约 46 s：colocate 顺序执行约 221 s；若固定 6 卡 rollout/2 卡训练并同步 barrier，周期约 $1400/6+367/2\approx 233+184=417$ s，反而更慢。因此**同步编排下，把所有卡集中做完一个阶段再切下一阶段，往往比固定分池更快**；只有当阶段可异步重叠、硬件异构或需要独立扩缩容时，分池才有收益。

## 机制、伪代码与复杂度

### verl/HybridFlow 的单控制器数据流

HybridFlow 的核心是“单控制器 + actor + 资源池”：控制器用普通 Python 代码描述数据流，actor 封装模型及并行策略，资源池把 actor 映射到 GPU 并支持 colocate；actor 内部由多控制器 worker 组执行 TP/PP/DP，模型切换时由 3D-HybridEngine 重排权重（[HybridFlow](source:verl-2024)，预印本，2024；[verl 文档](source:verl-docs)，官方文档，2025）。下面的伪代码展示其数据流与资源调用关系（接口为概念示意，不代表某个版本的精确 API）：

```text
输入: prompt 流 D, 资源池 P(含 rollout 与训练角色), group G,
      采样参数 s, 算法 alg, 每步 prompt 数 B_p
输出: 更新后的策略与训练指标
1  controller 循环 step = 1..S:
2      prompts ← D.next_batch(B_p)                # 流式读取、去重、长度分桶
3      trajs ← P.actor_rollout.generate(prompts, n=G, params=s)
4      rewards, meta ← P.reward.score(prompts, trajs)   # RM 或规则验证器/沙箱
5      ref_lp ← P.reference.log_prob(prompts, trajs)     # 可选: 若启用 KL
6      old_lp ← P.actor.log_prob(prompts, trajs)         # 或复用 rollout 的 behavior logprob
7      adv ← alg.compute_advantage(rewards, old_lp, ref_lp)   # GAE 或组内归一化
8      P.actor.update(trajs, adv, ref_lp)                # 训练阶段, 内部 DP/TP/PP
9      if alg.needs_critic: P.critic.update(trajs, rewards)
10     P.sync_weights(step)                               # 重排后同步到 rollout
11     metrics.record(step, rewards, throughput, clip_frac, lag, versions)
```

**复杂度**：每步 GPU 计算约 $6P\times N_{\text{actor}} + 2P\times N_{\text{ref}} + 6P\times N_{\text{critic}}$ FLOPs（$N$ 为对应 token 数）；数据搬运 $O(N_{\text{seq}}L)$；控制器开销 $O(N_{\text{rpc}}\,t_{\text{rpc}} + V/\beta)$。当模型较小、步时间缩短时，控制器与数据搬运的占比上升。

### OpenRLHF 的 Ray 角色调度

OpenRLHF 基于 Ray 组织多个模型角色：Actor、Critic、Reference、Reward 各自作为 Ray actor/actor group，使用 placement group 把角色放到 GPU 上，支持通过 vLLM 做 rollout 推理，也支持 PPO、GRPO 等策略梯度方法与 DPO 等偏好优化方法（[OpenRLHF](source:openrlhf)，预印本，2024）。其数据流与 verl 类似，区别在编排层由 Ray 的任务/对象模型承担：

- **四个模型角色**：PPO 下通常需要 actor、critic、reference、reward 四个角色；GRPO 可去掉 critic（组内归一化替代价值基线）；规则奖励（如数学/代码验证）可去掉 reward model；reference 通常用于 KL 或 DPO 参考。
- **colocate 与资源放置**：Ray placement group 预留 bundle 后，可让多个角色共享同一批 GPU 并按阶段切换，或让 rollout 与训练占用不同 bundle；放置策略决定显存是否够用与能否复用权重。
- **算法边界**：PPO/GRPO 是带在线生成的策略梯度 RL 循环；DPO 直接使用离线偏好对 $(y_w,y_l)$，不经过 rollout 与 reward，只计算 actor 与 reference 的 logprob 并优化偏好损失。把 DPO 与 PPO 并列为“RLHF 训练”可以，但在系统容量规划中必须分开——DPO 没有 KV cache 与长生成负载，接近纯监督式前向/反向。

## 对比与权衡：算法角色、框架与放置

下表按数据流需求比较三种常见算法在编排侧的资源差异，再比较几个框架的定位。选择时先看算法是否需要 critic、是否需要 reward model、是否有在线 rollout，再决定用单控制器还是 Ray 多角色，以及角色是顺序共享资源池还是同时常驻。

| 角色/算法 | 所需模型角色 | 是否需要在线 rollout | 主要显存与计算特征 |
| --- | --- | --- | --- |
| PPO | actor、critic、reference、reward | 是 | 角色最多、显存与计算最重；critic 约增加一倍策略训练计算 |
| GRPO | actor、reference（KL 可选）、reward/verifier | 是 | 无 critic，组采样 $G$ 条；显存与训练量低于 PPO |
| DPO | actor、reference | 否（使用固定偏好对） | 只做前向/反向与成对损失，无 rollout 引擎与 KV 压力 |

| 框架 | 编排模型 | 资源抽象 | 推理后端与算法 | 主要优点 | 主要代价 |
| --- | --- | --- | --- | --- | --- |
| verl / HybridFlow | 单控制器数据流 + actor 内部并行 | actor、resource pool、colocate | FSDP/Megatron；vLLM/SGLang；PPO/GRPO 等 | 数据流表达清晰，资源池可复用，支持权重重排 | 需理解 actor/资源池配置；控制器需批处理 |
| OpenRLHF | Ray 多角色调度 | Ray actor、placement group | DeepSpeed/FSDP；vLLM；PPO/GRPO/DPO | 上手简单，角色清晰，Ray 生态 | 多角色放置与对象存储调优复杂 |
| ReaL | 参数重分配为中心的 RLHF 系统 | GPU 间参数重分配计划 | 支持训练/生成不同并行策略 | 减少重排开销、提升 colocate 效率 | 需要专门的重分配计划与实现 |
| AReaL | 异步解耦生成与训练 | 生成/训练分离的资源与队列 | 异步 rollout、滞后控制 | 可提高生成/训练重叠与资源利用率 | 版本、滞后与一致性管理复杂 |

**选型取舍**：若团队需要把 critic、reference、自定义奖励、不同并行策略自由组合，并希望在同一套资源池上表达 rollout 与训练的混合流，verl 的 actor/资源池模型更直接；若更看重 Ray 生态、快速接入 vLLM 与多算法，OpenRLHF 的角色抽象更易上手。共同代价是控制面开销与多角色放置复杂度：角色越多，显存与同步点越多；RPC 越碎，控制器越容易成为瓶颈。对 DPO 这类离线偏好优化，则可以直接使用其数据流而不必搭建 rollout 引擎。

## 手算示例：角色内存、控制面与 PPO/GRPO 差异

### 示例 A：8 卡 7B 的 PPO 与 GRPO

沿用 rollout 单元配置：7B 模型、8 张 80 GB 卡、$B_p=128$、$G=8$、$L=2560$、$N_{\text{train}}=2{,}621{,}440$ token；BF16 训练、FSDP-8、峰值 1 PFLOP/s、MFU 40%。

- **模型状态**：actor 训练状态 $7\times10^9\times16/8=14$ GB/卡；critic 同为 14 GB/卡；reference 前向权重 $14/8=1.75$ GB/卡；reward（假设同为 7B）1.75 GB/卡。若四角色同时驻留，仅状态就 $14+14+1.75+1.75=31.5$ GB/卡，再加激活与 rollout KV（此前估计约 40 GiB/卡）必然超过 80 GB。
- **顺序 colocate**：各阶段峰值取最大。训练阶段（actor+激活）约 $14+6=20$ GB；rollout 阶段（7B 权重 14 GB + KV 约 40 GiB + 工作区）约 60 GB；reference/reward 阶段约 1.75+2≈4 GB。顺序共享资源池时每卡峰值约 60 GB，可以放下；若所有角色同时常驻则放不下。
- **PPO 与 GRPO 的训练时间**：actor 训练 34.4 s（6P 口径）；PPO 的 critic 再需约 34.4 s，训练部分合计约 68.8 s；GRPO 无 critic，训练约 34.4 s。步时间从 PPO 约 $175+68.8+11.5+1\approx256$ s 降到 GRPO 约 $175+34.4+11.5+1\approx222$ s，约省 13%；同时省下 critic 的 14 GB/卡状态。注意这不代表 GRPO 在算法上必然更好，只是系统成本更低（算法比较见 [大语言模型的强化学习](topic:core.rl.llm-rl)）。

### 示例 B：控制面与数据面谁更贵

仍用上例，$L=2560$、$N_{\text{seq}}=1024$、总 token $2{,}621{,}440$，每 token 记录 13 字节：

- 每步记录量约 $2.62144\times10^6\times13\approx34.1$ MB；假设轨迹在奖励、参考、训练之间传递三次，约 102 MB；按 10 GB/s 约 10 ms。
- 逐样本 RPC：$1024\times2$ ms $\approx2.05$ s；按 prompt（128 次）约 0.26 s；按 16 prompt 分块（8 次）约 16 ms。
- 若步时间约 222 s，逐样本 RPC 占 $2.05/222\approx0.9\%$，分块后约 $16+10$ ms，占比约 0.01%。但若一个 1.5B 小模型步时间只有 20 s，逐样本 RPC 占比超过 10%，必须分块；这是“小模型 RL 更依赖编排效率”的定量解释。

## 常见误区、反例与失效条件

1. **误区：用了 Ray 或单控制器，系统就自动可扩展。** 控制器是串行调用点，逐样本 RPC、Python 对象序列化、对象存储溢写都会让 GPU 等控制面。反例：1024 条序列逐条调用 2 ms RPC 就多出 2 s；轨迹若以 Python list/dict 存入 Ray object store，内存与序列化开销远大于 34 MB 连续张量。应批处理、传张量、做背压，并监控控制器 CPU 与对象存储溢出。
2. **误区：四个模型角色必须同时驻留在 GPU 上。** 顺序 colocate 时峰值是各阶段最大值而非总和；GRPO 可省略 critic；规则奖励可省略 reward model；reference 可与 actor 共享资源池按阶段切换。反例：7B 四角色同时驻留约 31.5 GB 状态加 KV/激活会 OOM，而顺序切换峰值约 60 GB 可运行。
3. **误区：DPO 与 PPO/GRPO 是同一种 RL 循环。** DPO 使用离线偏好对，不需要 rollout、reward model 与 KV cache，数据流与成本结构接近监督学习；把它按在线 RL 的方式规划资源（预留大量 rollout GPU 与长生成时间）会严重错配。OpenRLHF 同时支持 DPO 与 PPO/GRPO 只是框架能力共享，不代表系统负载相同。
4. **误区：失败重试只是小概率事件，不影响统计。** 超时、OOM、验证器报错、工具失败等往往与样本长度、任务难度相关（长题更容易超时）；只重试到成功会改变样本分布，直接丢弃会引入缺失偏差。重试若跨越了权重更新，还会混入不同策略版本。应记录失败原因、尝试次数与生成版本，报告接受率/丢弃率，并按版本过滤或加权。
5. **误区：控制面开销只取决于数据量，与调用方式无关。** 同一 34 MB 数据，按块传是一次张量拷贝，逐样本传是上千次 RPC 加数千个小对象；固定延迟项 $N_{\text{rpc}}t_{\text{rpc}}$ 往往主导。优化顺序应是先减少 RPC 次数、再优化带宽。
6. **误区：异步就是给队列加个缓冲区。** 没有版本标签、滞后上界、背压与样本过滤，异步队列会积累旧策略样本甚至无限增长；训练侧必须知道每个 token 的行为版本并选择裁剪/丢弃策略（见异步单元）。此外，同步编排下“分池”不一定更快：上面例子中 6/2 固定分池 barrier 要 417 s，而 colocate 顺序执行约 221 s。

**失效条件**：控制器单点故障导致所有在途 rollout 丢失；Ray worker 或资源池回收时 NCCL 组不匹配；placement group 申请不到连续 GPU 导致作业排队；对象存储容量不足触发溢写；prompt 分布偏斜（大量超长样本）造成批内长尾与 padding 浪费；奖励服务超时拖住整批；样本记录只保存文本而丢失 token id/logprob/版本，导致无法复现或无法计算比率；动态采样（如 DAPO 过滤全对/全错组，见 [DAPO](source:dapo-2025)，技术报告/预印本，2025）若未记录被丢弃样本的分布，会改变训练 prompt 分布。

## 2024 年后的前沿与开放问题

- **单控制器与资源池的成熟**：HybridFlow/verl 把 RLHF 数据流表达为单控制器 + actor + 资源池，支持训练/推理混合与 3D-HybridEngine 重排（[HybridFlow](source:verl-2024)，预印本，2024；[verl 文档](source:verl-docs)，官方文档，2025；[verl 仓库](source:verl-repo)，开源项目，2025）。
- **Ray 多角色与算法覆盖**：OpenRLHF 以 Ray 管理 actor/critic/reference/reward 四角色，集成 vLLM 与 PPO/GRPO/DPO（[OpenRLHF](source:openrlhf)，预印本，2024）；其工程价值在于把角色放置、并行策略与算法封装成可组合组件。
- **参数重分配与异步化**：ReaL 把参数重分配作为系统核心（[ReaL](source:real-2024)，预印本，2024）；AReaL 把编排从同步步进推进到异步解耦的生成/训练流水线（[AReaL](source:areal-2025)，预印本，2025）；Agent Lightning 进一步把“Agent 执行”与“RL 训练”解耦为通用轨迹存储与独立训练器（[Agent Lightning](source:agent-lightning-2025)，预印本，2025），编排对象从四角色模型扩展到任意 Agent 轨迹。
- **开放问题**：① 面向不同算法的统一角色/资源抽象，使 critic、reference、reward、verifier 可插拔且不重复搬运；② 控制器从单进程扩展到多控制器/ actor 内调度，同时保持数据流可读与可复现；③ 在不停机的情况下动态重分配 rollout/训练 GPU 配额；④ 跨 Ray actor、推理引擎与沙箱的统一故障模型与 exactly-once/幂等语义；⑤ 大规模 prompt 集上的流式采样、动态采样与分布审计；⑥ 轨迹存储的标准化与零拷贝传输，支撑 Agentic RL 的任意多轮结构。

## 自测与面试追问

以下 5 题用于自测，并非企业真题。

**1. 概念：单控制器模型与 Ray 多角色模型各由谁负责什么？** 单控制器下，一个控制进程按 Python 数据流顺序/异步调用各 actor；actor 封装模型与内部 SPMD 并行，资源池负责 GPU 映射与 colocate。Ray 模型把每个角色注册为 Ray actor/actor group，由 Ray 负责放置、远程调用与对象传递，placement group 预留 GPU bundle。两者都可表达同一数据流，区别在控制面由框架控制器还是 Ray 运行时承担。

**2. 计算：$N_{\text{seq}}=1024$、$L=2560$、每 token 13 字节，一次传递的数据量是多少？逐样本 2 ms RPC 的控制面开销是多少？** 数据量 $1024\times2560\times13\approx34.1$ MB；逐样本 RPC $1024\times2=2.05$ s；若每 16 个 prompt 合并成一次调用（$128/16=8$ 次），固定延迟仅 16 ms。数据体量按 10 GB/s 约 3.4 ms。

**3. 计算：7B、8 卡 FSDP-8、BF16 训练，actor 与 critic 的模型状态各占多少？PPO 比 GRPO 多多少训练时间？** actor 状态 $7\times10^9\times16/8=14$ GB/卡；critic 同为 14 GB/卡。若 6P 训练口径的 actor 更新约 34.4 s，critic 再增加约 34.4 s；步时间约从 222 s 增至 256 s（约 +13%），同时多占 14 GB/卡状态。

**4. 设计：16 张 80 GB 卡、70B 模型，PPO 的四个角色如何放置？** 先算状态：actor 与 critic 各 17.5 GB/卡（FSDP-16，按 16 字节/参数），reference 与 reward 各约 8.75 GB/卡（2 字节/参数、16 卡 FSDP）；同时常驻已超过 52.5 GB/卡，再加激活与 KV 极易 OOM。可行方案：用 GRPO 去掉 critic；或用顺序 colocate，把 reference/reward 与训练阶段复用资源池；把 rollout 与训练分阶段执行并重排权重；或增加卡数/采用更小 reward 模型。必须按阶段峰值而非角色总和做容量规划。

**5. 诊断：训练 100 步后步时间突然从 200 s 涨到 400 s，GPU 利用率正常，可能原因？** 优先查编排与数据侧：控制器 RPC 是否随并发/重试增多；Ray object store 是否溢写到磁盘；是否有角色共享 GPU 导致互相抢占；prompt 长度分布是否变长或出现长尾；失败重试是否堆积导致重复生成；是否在某步触发了动态采样/重采样或参考模型同步；样本队列是否积压导致某阶段等待。用时间线分解 rollout/奖励/参考/训练与控制面耗时，并对照对象存储和失败率指标。

## 参考资料

- [HybridFlow: A Flexible and Efficient RLHF Framework](source:verl-2024)：预印本（2024）；单控制器、actor、资源池与 3D-HybridEngine。
- [OpenRLHF: An Easy-to-use, Scalable and High-performance RLHF Framework](source:openrlhf)：预印本（2024）；Ray 多角色编排、vLLM 集成与 PPO/GRPO/DPO 支持。
- [verl documentation](source:verl-docs)：官方文档（2025）；混合引擎、资源池与配置的一手说明。
- [ReaL: Efficient RLHF Training of Large Language Models with Parameter Reallocation](source:real-2024)：预印本（2024）；参数重分配与并行策略切换。
- [AReaL: A Large-Scale Asynchronous Reinforcement Learning System for Language Reasoning](source:areal-2025)：预印本（2025）；异步解耦的生成/训练编排。
- [Agent Lightning: Train ANY AI Agents with Reinforcement Learning](source:agent-lightning-2025)：预印本（2025）；通用 Agent 轨迹存储与训练器解耦。
- [DAPO: An Open-Source LLM Reinforcement Learning System at Scale](source:dapo-2025)：技术报告/预印本（2025）；动态采样与 token 级损失等大规模 RL 工程改进。

## 覆盖检查与边界

本单元覆盖 `sys.train.rl-infra.orchestration` 的全部要点：① 单控制器编程模型用 actor 抽象与资源池表达 rollout/训练混合流，并说明 actor 内部并行与资源池 colocate；② OpenRLHF 用 Ray 调度 actor/critic/reward/reference 四个角色，支持 vLLM 后端与 PPO/GRPO/DPO，并明确 DPO 不是在线 RL 循环；③ 分析灵活编排 critic、参考模型与自定义奖励的优势，以及控制面 RPC 与数据搬运开销，给出批量 RPC 的定量依据；④ 讨论大规模 prompt 集流式读取、异步生成、失败样本重试、动态采样与版本记录。边界：RL 目标函数与 PPO/GRPO/DPO 的数学推导归 [大语言模型的强化学习](topic:core.rl.llm-rl) 与 [可验证奖励强化学习](topic:core.rl.rlvr)；训练并行与通信归 [并行策略](topic:sys.train.parallel) 与 [集合通信与重叠](topic:sys.train.communication)；rollout 引擎内部调度归 [推理引擎](topic:sys.inf.engine)，服务化 SLO 与多租户归 [推理服务系统](topic:sys.inf.serving)；本单元聚焦 RL 训练系统编排。权重如何重排见 [权重同步](unit:sys.train.rl-infra.weightsync)，异步滞后与校正见 [异步 rollout 与策略滞后](unit:sys.train.rl-infra.async)，多轮 Agent 与沙箱编排见 [Agentic RL 训练系统](unit:sys.train.rl-infra.agentic)。

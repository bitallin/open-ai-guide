---
uid: sys.inf.reliability.determinism
kind: unit
title: "确定性推理与训练-推理一致性"
description: "解释批大小、内核归约与并行顺序如何造成数值漂移，比较 batch-invariant 内核、全栈固定（SamePath）与训练-推理逐位一致的机制、收益、性能代价与适用边界。"
order: 5
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

即使把 `temperature` 设为 0，同一个提示在同一个推理服务上仍可能每次输出不同。原因不是采样随机数，而是 **GPU 计算顺序随批大小、内核选择与并行配置变化**：不同 batch 会改变 GEMM 的分块与 K 维归约拆分，改变 attention 的 split-KV 大小和归约树形状；浮点加法不满足结合律，归约顺序一变，末位就变；末位差异又可能通过 argmax、采样或后续自回归步骤放大为不同 token。[SGLang 确定性推理博客](source:sglang-deterministic-blog)（2025，厂商博客）报告在 Qwen3-8B 上做 50 次采样试验，普通模式下“相同提示、不同批大小”的 unique 输出可达 3–18 个，启用确定性模式后均为 1 个；[vLLM 逐位一致博客](source:vllm-bitwise-blog)（2025，厂商博客）进一步说明，训练与推理若使用不同内核，on-policy RL 中 trainer 与 sampler 的概率会不一致，`kl_div` 不为 0，奖励与收敛都受影响。

这个问题的重要性来自三类场景。**On-policy 强化学习**需要 rollout 的 logprob 与训练前向一致，否则“on-policy”在数值上变成 off-policy，微小差异会被策略梯度放大；[SGLang 与 slime](source:sglang-deterministic-blog) 报告在 Qwen3-8B 上用确定性推理实现两次独立训练曲线完全一致，[vLLM + TorchTitan](source:vllm-bitwise-blog) 在 Qwen3-1.7B 上展示了 bitwise 一致时 `kl_div` 恒为 0 的 RL 实验。**回归测试、调试与审计**需要复现同一输出与 logprob，才能判断质量变化来自模型、提示还是引擎。**跨 GPU 代际/厂商部署**需要在不同硬件上得到相同结果，以保证可信评估与一致服务；[SamePath](source:samepath-2026)（2026，预印本）报告了首个跨 NVIDIA 与 AMD 的 BF16 逐位确定性推理系统。

本单元要回答：非确定性到底来自哪些层；batch-invariant 内核如何定义与实现；训练-推理一致为何比单机可复现更难；严格/近似模式如何按场景选择与监控；性能与确定性的代价如何估算。学完应能分析一个“同 prompt 不同输出”的案例，设计最小确定性方案，并正确解读确定性相关的性能数字。

## 先修与直觉

先修包括 [低精度数值格式与训练数值](topic:sys.hw.precision)（FP16/BF16/FP32、舍入与误差）、[GPU 编程与算子](topic:sys.hw.kernels) 或 [内核、图捕获与编译](unit:sys.inf.engine.kernels)（GEMM/attention 内核、split-K、CUDA Graph）、[连续批处理与内存管理](topic:sys.inf.batching)（动态批大小、chunked prefill）与 [KV Cache 与自回归解码](topic:sys.inf.kv)（前缀缓存与 decode）。RL 侧关联 [RL 训练系统与 Rollout](topic:sys.train.rl-infra) 与 [Rollout 与采样系统](unit:sys.train.rl-infra.rollout)。

直觉上，浮点数的加法像“有限精度天平”：每次相加都可能把低位舍入掉，先加谁后加谁会影响结果。GPU 为了快，会把一个大归约拆成很多线程/块并行求和，再拼起来；批大小改变时，线程块数量、每块负责的元素数、是否 split-K 都会变，于是**同一行数据的求和树变了**。确定性推理要求：对每一个输出元素，从输入到输出的每一次算术与舍入都按同一顺序发生，不管这个请求和多少其他请求同批、被调度到哪个并行组、命中多少前缀缓存。

直觉的边界：① 固定随机种子只固定采样随机数，不固定浮点归约；② 只在同一 GPU 上重复跑同一 batch 才算“run-to-run 可复现”，不等于 batch-invariant；③ batch-invariant 也不等于跨 GPU 代际/厂商可复现，因为指令集、Tensor Core 与编译器仍可能改变运算；④ “数值差异很小”不等于“业务无影响”，在 RL 比率、长序列累积与边界采样中，小差异可能被放大。

## 定义、符号与假设

**确定性（determinism）**：给定相同模型 checkpoint、相同提示、相同采样种子与相同配置，推理输出（token 序列与 logprob）逐位相同（bit-identical）。**可复现（reproducibility）**通常指同一实验设置下重复得到相同结果，可包含确定性与固定环境；**run-to-run 确定性**只要求同一输入在同一 batch 配置下多次运行一致；**batch invariance** 要求同一输入在任意批大小/批组成下结果逐位一致；**跨硬件确定性**要求不同 GPU 代际或厂商也一致。**训练-推理一致性**要求 rollout 引擎计算的条件概率（logprobs）与训练框架前向逐位（或至少在允许误差内）一致。

符号：设输入样本为 $x_i$，批大小为 $B$，模型计算写成 $f_\theta(x_i;B)$；batch invariance 定义为

$$
f_\theta(x_i;B)=f_\theta(x_i;B')\quad\text{（逐位相等）}\qquad
\forall B,B'\ \text{包含}\ x_i.
$$

设浮点有效精度为 $p$ 位（含隐含位），单位舍入误差 $u=2^{-p}$：FP32 为 $2^{-24}\approx5.96\times10^{-8}$，FP16 为 $2^{-11}\approx4.88\times10^{-4}$，BF16 为 $2^{-8}\approx3.91\times10^{-3}$。对 $n$ 项求和，顺序归约的误差界为

$$
\left\lvert \hat s-s\right\rvert\le\gamma_{n-1}\sum_{i=1}^{n}\lvert x_i\rvert,\qquad
\gamma_k=\frac{k u}{1-k u},
$$

树形/成对归约的深度为 $\lceil\log_2 n\rceil$，误差界相应约为 $\gamma_{\lceil\log_2 n\rceil}\sum\lvert x_i\rvert$（忽略输入表示误差）。设 trainer 与 sampler 对同一 token 的 logprob 差为 $\delta=\log\pi_\theta-\log\pi_{\mathrm{roll}}$，则重要性比

$$
r=\exp(\delta)=\frac{\pi_\theta(a\mid s)}{\pi_{\mathrm{roll}}(a\mid s)}.
$$

假设：模型、tokenizer、模板与权重完全相同；采样种子固定且采样算法使用逐请求、与批顺序无关的随机数；内核无未排序 atomics；除明确声明的近似/随机模式外无 dropout；硬件与驱动版本固定时，指令顺序决定运算结果。若这些假设不成立，即使开启 batch-invariant 也不一定逐位一致；后文逐条说明。

## 机制与推导

### 1. 浮点非结合性：为什么归约顺序会改变结果

以 FP32 为例，$2^{24}=16{,}777{,}216$，在 $[2^{24},2^{25})$ 区间内相邻可表示数间距为 2，因此 $2^{24}+1$ 恰好是中间值，按“最近偶数”舍入到 $2^{24}$。于是

$$
(2^{24}+1)-2^{24}=0,
$$

而先算 $1-2^{24}=-16{,}777{,}215$（在 $[2^{23},2^{24})$ 区间内可精确表示，间距为 1），再加 $2^{24}$ 得

$$
2^{24}+(1-2^{24})=1.
$$

同样的三个数，因结合顺序不同得到 0 与 1。真实内核中每个元素都带误差，差异通常小得多，但机制相同：不同的求和树对应不同的舍入点。误差界公式给出量级：$n=4096$、FP32 累加时，$\gamma_{4095}\approx2.44\times10^{-4}$ 是最坏情况相对界；若误差随机符号，典型量级约 $\sqrt{n}u\approx64\times5.96\times10^{-8}=3.8\times10^{-6}$。如果累加也用 BF16（$u\approx3.9\times10^{-3}$），最坏界早已超过 1，典型随机游走约 $64\times3.9\times10^{-3}\approx0.25$——这解释了为什么内核通常用 FP32 累加 BF16/FP16 输入：累加精度直接决定归约误差与顺序敏感性。

精度还会让微小 logit 差异在最后表示时“消失”或造成 argmax 翻转：在 $[4,8)$ 区间，BF16 间距为 $2^{-5}\approx0.03125$，FP16 为 $2^{-8}\approx0.0039$，FP32 为 $2^{-21}\approx4.8\times10^{-7}$。当两个候选 logit 只差 $10^{-3}$ 时，FP32 能区分，BF16 输出可能舍入到同一值；而在临界情况下，不同归约顺序造成的 $10^{-4}$ 级差异就足以改变 argmax 或改变 softmax 后的采样概率。对 greedy 解码，一个 token 翻转会通过自回归改变后续所有 token；对 RL，logprob 差异会进入比率与梯度。

### 2. 批大小如何改变 GEMM、attention 与归约

非确定性并非只来自“浮点本身”，而是来自运行时根据 batch/shape 改变并行划分：

- **GEMM**：矩阵乘的行维（batch/token 数）变化时，cuBLAS/CUTLASS/Triton 会选不同的 tile 形状、warp 配置与 split-K 数量；K 维被拆成不同数量的部分和，再以不同顺序归约。批越大，可能选择更大的 tile、减少 split-K；批越小，可能为占满 SM 而增加 split-K。同一行输出因此在不同 batch 下走不同归约树。
- **Attention**：decode 时 KV 长度与 batch 数决定 split-KV 的分块数；FlashInfer/FA3/Triton 等后端可能按 batch 或序列长度选择不同 kernel/split 策略；prefill 的因果 mask、chunked prefill 的分块边界也会改变 softmax 与输出归约的分组。prefix cache 命中与否会改变 prefill 长度与批次组成，从而改变执行路径。
- **RMSNorm、LayerNorm、softmax、log-softmax**：沿 hidden 维的归约通常用多 warp/多块并行，再合并部分和；不同 batch 下，为占用 SM 可能改变每块处理的行数或归约方式。
- **MoE 路由**：token 按专家分组，分组顺序、top-k 的 tie-break、all-to-all 的到达顺序可能随 batch 改变；若路由与归约顺序不稳定，专家输出与合并顺序也会变。
- **并行与通信**：TP/PP/EP 下，all-reduce/all-to-all 的 ring/tree 算法、分块与参与 rank 数会改变加法顺序；不同并行度下同一层的归约顺序不同。
- **采样与随机数**：若 RNG 按批顺序消费或依赖全局步数，batch 组成变化会改变同一请求的随机数；多请求共享一个随机流时更严重。需要逐请求 seed 与与批无关的计数式 RNG（按 request seed + token 位置/步数生成）。
- **内核 autotune/编译**：同一 shape 首次运行时可能 autotune 选不同算法；缓存 key 未包含影响数值的配置时，不同进程/实例可能选中不同 kernel。CUDA Graph 捕获固定了图，但捕获时的 shape、地址与内核选择也可能因配置而变。
- **硬件与驱动**：不同 GPU 代际/厂商的指令集、融合乘加、Tensor Core 舍入与归约指令不同；即使同一套代码，运算语义也可能不同。

| 来源 | 表现 | 是否被固定种子解决 | 缓解方式 |
| --- | --- | --- | --- |
| 批大小/批组成 | 同请求不同 run 的 logits/token 不同 | 否 | batch-invariant 内核、固定归约顺序、固定 split |
| 内核算法/autotune | 不同实例/首次运行选择不同 kernel | 否 | 固定内核与配置、锁定版本、预热 |
| 归约/split-K/atomics | 末位漂移、非确定顺序 | 否 | 固定 split、避免无序 atomics、确定性归约 |
| 并行/TP/PP/EP 顺序 | 不同并行度结果不同 | 否 | 固定并行度，或全栈固定通信顺序（SamePath） |
| 采样 RNG | 同 logits 但 token 不同 | 是（若逐请求 seed） | 请求级 seed、计数式 RNG、固定 temperature/top-k |
| 前缀缓存/chunked prefill | 命中改变 prefill 批次与内核路径 | 否 | 测试缓存开/关、固定分块、batch-invariant 覆盖 |
| 硬件指令/厂商 | 跨代/跨厂商不同 | 否 | 全栈固定（SamePath Family/Cross/XV）或只承诺同机 |
| tokenizer/模板/权重 | 语义不同 | 否 | 版本绑定与校验（见更新单元） |

### 3. Batch-invariant 内核：定义、实现与条件

Batch invariance 的关键不是“所有请求使用同一全局批”，而是**每个输出行的计算与归约调度只依赖该行自身，不依赖批大小或其他行**。实现手段包括：

1. **固定 K 维归约顺序**：矩阵乘的每一行按固定大小的 K 块分块，块内与块间求和顺序固定；无论 batch 多大，split-K 的数量与合并顺序不变。可以用固定 split 数（例如总是切成 4 份）或按行独立计算，牺牲部分小 batch 性能换取不变性。
2. **Attention 固定 split-KV**：为每个 query 行固定 KV 分块大小与部分和合并顺序；不因 batch 大小或序列长度改变 split 策略。[SGLang 博客](source:sglang-deterministic-blog) 明确提到实现固定 split-KV 大小的 batch-invariant attention 内核，并结合来自 Thinking Machines Lab 的 mean、log-softmax、matmul 等 batch-invariant 算子。
3. **固定 tile/padding**：将行 padding 到固定 tile 大小，或让每行独立走固定归约路径；padding 不能改变真实行的归约深度。注意：如果 padding 后仍按整批归约并合并，pad 行可能改变分组，因此需要验证。
4. **确定性采样**：按请求 seed 与 token 位置生成随机数，采样不依赖批内顺序；greedy 对 logits 的 argmax 在 batch-invariant 下自然稳定；非 greedy 时同一 seed 可复现，但不同 seed 产生不同样本（这是设计目标）。
5. **固定算子序列**：所有融合/分解（如 RMSNorm 是否融合 residual、SiLU MLP 是否融合）必须固定；训练与推理要使用同一套前向实现，或至少审计每个 kernel 调用，确保逐位等价。

**适用条件**：模型、tokenizer、模板、权重、 dtype、量化配置与内核版本固定；无未排序 atomics；所有影响归约的 shape（batch、序列长度、chunk、并行度）都被覆盖；CUDA Graph 捕获与 eager 执行路径一致；prefix cache 命中/未命中都要测试。**不适用/边界**：只保证同 GPU 上 batch 不变，不保证跨 GPU 代际/厂商；只保证 forward 数值，不保证采样算法差异；对某些后端，启用确定性可能与 radix cache、投机解码、CUDA Graph 等特性不兼容，需要查版本文档；性能会下降，需要按场景选择。

[SGLang 确定性推理文档](source:sglang-deterministic-doc)（2025，官方文档）给出的使用入口是 `--enable-deterministic-inference`，并说明支持的后端包括 `flashinfer`、`fa3`、`fa4`、`triton` 等，也列出特性兼容矩阵（例如某些后端在确定性模式下是否支持 CUDA Graph、chunked prefill、radix cache、非 greedy 采样）。文档还说明：确定性模式默认采样 seed 为 42，可通过请求参数 `sampling_seed` 生成多个可复现样本（对 GRPO 等场景有用）；即使未开启确定性，`sampling_seed` 也会生效，但投机解码下仍需开启确定性标志；不同版本与后端的支持范围会变化，使用前应查当前文档。

### 4. 确定性等级：从 run-to-run 到全栈跨厂商

| 级别 | 保证 | 典型实现 | 性能代价（公开报告/条件） | 适用场景 |
| --- | --- | --- | --- | --- |
| L0 默认随机 | 无 | 动态批、默认内核、全局 RNG | 最高吞吐 | 普通聊天、对复现无要求的场景 |
| L1 run-to-run（同配置） | 同一 batch 配置重复运行一致 | 固定种子、确定性算法、禁用无序 atomics、固定并行 | 取决于内核；可能仍不 batch-invariant | 单机调试、回归测试的初步检查 |
| L2 batch-invariant（同 GPU） | 同 GPU/后端/配置下任意批大小逐位一致 | batch-invariant 算子、固定 split、固定 seed | SGLang 博客：平均慢 34.35%（对比基线 61.5%）；CUDA Graph 可带来 2.8× 加速 | RL rollout、回归、审计、生产可复现 |
| L3 跨 GPU 代际（同厂商） | 跨多代 NVIDIA GPU 逐位一致 | 全栈固定算子顺序（SamePath Family/Cross） | SamePath：保留同家族默认吞吐 60–81%；相对 SGLang 同 GPU 确定性模式最高 2.6× | 多代硬件混合部署、可信评估 |
| L4 跨厂商（NVIDIA/AMD） | 不同厂商 BF16 逐位一致 | 信任更少硬件操作、固定指令序列（SamePath XV） | SamePath：跨厂商最高保留 55% 默认吞吐；相对 SGLang 确定性模式最高 2.0× | 多厂商供应、跨平台审计 |

关于表中数字的解读必须谨慎：[SGLang 博客](source:sglang-deterministic-blog) 的 34.35% 是其在 Qwen3-8B、FlashInfer/FA3 后端上的平均延迟增加（相对无确定性），而 Thinking Machines Lab 的基线报告为 61.5%；CUDA Graph 在该博客的测试中带来 2.79–2.93× 吞吐提升（16 个请求、输入/输出各 1024 token 的工作负载），因此“开启 CUDA Graph 后确定性开销”要按具体设置计算；[SamePath](source:samepath-2026) 的 60–81%/最高 55% 是其跨 8 种 GPU、4 个模型的评测结果，且为预印本，不能当作所有模型/硬件的常数。

### 5. 训练-推理一致性与 on-policy RL

在 on-policy RL 中，采样器用当前策略 $\pi_{\theta_{\mathrm{old}}}$ 生成轨迹与 logprob，训练器用 $\pi_\theta$ 计算损失。如果两者对同一 token 的 logprob 有差 $\delta$，则重要性比 $r=\exp(\delta)$ 偏离 1；若 $\delta$ 在序列上系统性累积，长度为 $T$ 的序列比率偏差可达 $\exp(\sum_{t=1}^T\delta_t)$（当然会被 PPO/GRPO 的 clip 等限制，但偏差仍会改变梯度）。[vLLM 逐位一致博客](source:vllm-bitwise-blog) 指出，训练与推理框架使用不同内核（高 batch 更偏 batch 维并行，低 batch 更偏单实例内并行）、不同融合（SiLU MLP、带 residual 的 RMSNorm）都会造成数值差异；他们审计了前向中每一次 kernel 调用，复用 vLLM 的 batch-invariant forward 算子，并为这些算子编写简单反向，使 TorchTitan 训练与 vLLM 推理逐位一致。在 Qwen3-1.7B、GSM8K 正确性奖励的演示中，`batch_inv_ON` 时 `kl_div` 恒等于 0.0，奖励在 100 步内高于 `batch_inv_OFF`；代价是 bitwise RL 运行比非 bitwise 慢 2.4 倍（演示条件，eager 模式、未使用 torch.compile）。博客也指出当前仍有训练/推理两份模型代码，容易因改动破坏一致性；未来方向包括统一模型定义与编译支持。

[SGLang 与 slime](source:sglang-deterministic-blog) 则报告把确定性推理接入 RL 框架后，Qwen3-8B 上两次独立训练产生完全相同的曲线；这依赖 batch-invariant 算子、CUDA Graph、chunked prefill、radix cache（按后端支持情况）与请求级 seed 的配合。**注意**：确定性推理只保证“同样输入与 seed 得到同样输出”，不自动保证训练框架与推理框架使用相同算子；要实现 bitwise train-inference，必须像 vLLM 博客那样逐算子审计前向与反向、锁定精度与融合、并在同一模型定义上维护；若做不到，至少应监控 logprob 差异与 KL，评估是否需要用重要性采样修正或限制 off-policy 程度。

### 6. 性能与确定性的权衡、模式选择与监控

确定性会增加计算或限制优化。典型代价来源：不能根据 batch 动态选择 split-K、必须固定归约/填充、不能使用无序 atomic、可能关闭某些融合或使用更保守的内核、必须避免依赖批顺序的采样、跨硬件时要求更通用的算子。因此生产上应按场景选择模式，而不是全局强制：

- **严格模式（L2/L3/L4）**：RL rollout、回归测试、审计与跨厂商一致性；接受吞吐下降，使用固定配置与版本锁定；对每个模型/后端做基准与覆盖测试。
- **近似/同机模式（L1）**：只需同机同批可复现；固定种子与确定性算法，允许 batch-invariant 不保证；用于调试与小规模复现。
- **审计模式**：默认高效执行，但在抽样请求上记录 seed、prompt hash、模型/引擎版本、logprob 与内核配置，定期跑固定 prompt 套件检查漂移；对 RL 可定期做 bitwise 校验与 KL 监控。
- **监控**：对固定 prompt 集合在不同 batch 大小、不同副本、不同 GPU 上运行，比较 unique 输出数、logprob 最大差与平均差、argmax 不一致率、KL（train vs infer）；记录确定性开关、后端、seed、CUDA Graph 状态与版本；如需回归门禁，应连同吞吐/延迟与成本一起报告。

**重放/回滚成本**：若发现一次大规模 rollout 不满足确定性，需要从分歧点重放。设预填充 $n_{\mathrm{prompt}}$、输出 $n_{\mathrm{out}}$、prefill 吞吐 $R_{\mathrm{pre}}$、单请求 decode 吞吐 $R_{\mathrm{dec}}$，则单条轨迹耗时约

$$
T_{\mathrm{rollout}}\approx\frac{n_{\mathrm{prompt}}}{R_{\mathrm{pre}}}+\frac{n_{\mathrm{out}}}{R_{\mathrm{dec}}}.
$$

例如 $n_{\mathrm{prompt}}=1024$、$n_{\mathrm{out}}=4096$、$R_{\mathrm{pre}}=2000$ token/s、$R_{\mathrm{dec}}=80$ token/s，则 $T\approx0.512+51.2=51.7$ s；若 1000 条轨迹都需重放，约 14.4 GPU·h。重放若能从已保存前缀/中间状态开始，可省去前段 prefill 与 decode；若只能从头，成本按完整 $T$ 计。因此确定性测试应在小规模、固定种子的校验集上尽早发现问题，而不是等大规模训练后重放。

### 7. 确定性推理的校验与重放伪代码

```text
输入: 模型 m、引擎配置 c、固定提示集 P、批大小集合 B_set、
      采样种子 s、GPU/版本白名单
输出: 确定性报告与失败样本
1  固定 m、c、tokenizer/template、dtype、后端与 CUDA Graph 配置
2  for b in B_set:
3      for p in P:
4          out[b,p] ← greedy 或 seeded_sample(prompt=p, seed=s, batch_size=b)
5          记录 tokens、logprobs、输出长度、kernel/后端版本
6  以最小 batch 为参考，比较所有 out[b,p] 的 tokens 与 logprobs 是否逐位相等
7  if 不一致:
8      定位首个分歧 token 与 logprob 差；检查是否由 batch、前缀缓存、
         chunked prefill、采样 RNG、autotune 或并行顺序引起
9      复现并归档: 配置、GPU 型号/驱动、引擎 commit、输入哈希、seed
10 若无法修复且业务要求严格: 缩小支持批大小/关闭相关特性/限制 GPU 白名单
11 若用于 RL: 在 trainer 与 sampler 之间比较同 token logprob，
    计算 KL/最大差；必要时对齐前向算子或接受近似并配置重要性修正
12 输出报告: 通过率、unique 输出数、logprob 最大差、吞吐/延迟代价
```

复杂度：对 $|P|\times|B\_set|$ 次推理，比较为 $O(|P||B\_set|L)$（$L$ 为输出长度）；校验应放在独立小流量环境，避免影响生产；若用于 RL 的 trainer/sampler 对比，需对同一批 token 做前向或保存 logprob，额外存储 $O(T)$。

## 手算示例

**示例 1：FP32 与 BF16 的归约误差量级。** FP32 单位舍入 $u=2^{-24}\approx5.96\times10^{-8}$；$n=4096$ 时顺序归约最坏界 $\gamma_{4095}\approx4095\times5.96\times10^{-8}/(1-2.44\times10^{-4})\approx2.44\times10^{-4}$；随机符号下典型量级约 $\sqrt{4096}\,u=64\times5.96\times10^{-8}\approx3.8\times10^{-6}$。若用 BF16 累加（$u\approx3.9\times10^{-3}$），最坏界已无意义，典型随机游走约 $64\times3.9\times10^{-3}\approx0.25$；因此高性能内核通常以 FP32 累加 BF16/FP16 乘积累加结果。即便如此，FP32 累加的 $10^{-6}$–$10^{-4}$ 级差异仍可改变 argmax 或采样概率，尤其在 logits 接近时。

**示例 2：批大小与输出差异。** 按 [SGLang 博客](source:sglang-deterministic-blog) 在 Qwen3-8B、50 次采样试验的测试（CUDA Graph 与 chunked prefill 开启；当时 FlashInfer/Triton 的 radix cache 未启用），普通模式单提示子测试出现 3–4 个不同输出，混合提示子测试为 2–3 个，前缀子测试最高 18 个（FlashInfer prefix 2048）；确定性模式下所有子测试均为 1 个不同输出：

| 后端与模式 | 单提示 unique | 混合提示 unique | 前缀子测试 unique |
| --- | ---: | ---: | ---: |
| FlashInfer 普通 | 4 | 3 / 3 / 2 | 5 / 8 / 18 / 2 |
| FlashInfer 确定性 | 1 | 1 / 1 / 1 | 1 / 1 / 1 / 1 |
| FA3 普通 | 3 | 3 / 2 / 2 | 4 / 4 / 10 / 1 |
| FA3 确定性 | 1 | 1 / 1 / 1 | 1 / 1 / 1 / 1 |
| Triton 普通 | 3 | 2 / 3 / 1 | 5 / 4 / 13 / 2 |
| Triton 确定性 | 1 | 1 / 1 / 1 | 1 / 1 / 1 / 1 |

表中“3 / 3 / 2”等为对应子测试的不同输出数（越低越确定）；这些是特定模型/版本/后端的结果，说明 batch 与缓存路径是实际非确定性的主要来源之一。

**示例 3：确定性开销换算。** 若 SGLang 博客的 34.35% 被理解为延迟增加，则吞吐变为基准的 $1/1.3435\approx74.4\%$，即下降约 25.6%；若 Thinking Machines Lab 的 61.5% 同理，则吞吐约 $61.9\%$。在 CUDA Graph 测试中，16 个请求（输入/输出各 1024 token）下吞吐从约 420–448 token/s 提升到约 1228–1248 token/s（2.79–2.93×），说明开启 CUDA Graph 能显著抵消确定性开销。vLLM bitwise RL 演示慢 2.4×，吞吐约 $1/2.4\approx41.7\%$ 基准；SamePath 保留 60–81% 默认吞吐，跨厂商最高 55%，即损失约 19–40% / 45%。这些数字不能互相直接比较，因为测试模型、GPU、负载与基线不同。

**示例 4：重放成本。** 取 $n_{\mathrm{prompt}}=1024$、$n_{\mathrm{out}}=4096$、$R_{\mathrm{pre}}=2000$ token/s、$R_{\mathrm{dec}}=80$ token/s，则单条轨迹约 $0.512+51.2=51.7$ s。若大规模 RL 训练后才发现 1000 条轨迹因 train-inference 不一致需要重放，从头重放约 14.4 GPU·h；若能在分歧 token 处保存前缀/状态，从一半序列重放可节省约一半 decode 时间。若 1000 步、每步 100 s 的训练，bitwise 模式慢 2.4× 会使总时长从约 27.8 h 增至约 66.7 h（增加约 38.9 h），这是“确定性成本”与“重放/失败训练成本”之间的权衡。

**示例 5：极小的 logprob 差异为何能放大。** 若 trainer 与 sampler 的 logprob 差 $\delta=0.01$，单 token 比率 $r=e^{0.01}\approx1.010$；若 $\delta=0.1$，$r\approx1.105$。若差异系统性同号且持续 100 token，序列比率可达 $e^{1}=2.72$、$e^{10}\approx22026$（会被 PPO/GRPO 的 clip 限制，但偏差仍会进入梯度）。实际差异符号随机时累积通常按 $\sqrt{T}$ 增长，但 RL 对尾部样本与长序列敏感，因此 bitwise 一致（`kl_div=0`）仍是消除系统性偏差的强保证。该例只用于说明机制，不代表具体算法的实际梯度大小。

## 变体、比较与权衡

| 模式 | 保证范围 | 实现成本 | 性能代价 | 适用场景 | 主要风险 |
| --- | --- | --- | --- | --- | --- |
| 默认非确定 | 无 | 无 | 最低 | 普通在线服务 | 调试/审计不可复现 |
| 同配置可复现（L1） | 同 GPU、同 batch、同配置 | 固定种子/算法/并行 | 小到中 | 单机调试、初筛 | 仍不 batch-invariant，线上动态批不同 |
| Batch-invariant（L2） | 同 GPU/后端下任意批大小 | batch-invariant 算子、固定 split、固定 RNG | 中（博客 34.35% 平均延迟增加；CUDA Graph 可抵消） | RL rollout、回归、生产可复现 | 与某些后端/特性不兼容；跨 GPU 不保证 |
| 全栈同厂商（L3） | 跨 NVIDIA 多代 | 全栈固定算子顺序（SamePath Family/Cross） | 保留 60–81% 默认吞吐 | 多代 GPU 混部、可信评估 | 预印本，模型/GPU 覆盖有限；吞吐下降 |
| 跨厂商（L4） | NVIDIA/AMD 逐位 | 信任更少硬件操作（SamePath XV） | 最高保留 55% 默认吞吐 | 多供应商、跨平台审计 | 兼容性与性能代价高；尚需复现 |
| 训练-推理逐位 | trainer 前向 = sampler | 共享前向算子、定制反向、audit 所有 kernel | 演示慢 2.4×（eager、未 compile） | on-policy RL、GRPO、审计 | 两份模型代码易漂移；需维护统一模型定义 |

**模式选择原则**：先明确“需要复现什么”——是同样 seed 的同批输出、任意批大小、跨副本、跨 GPU 代际，还是 trainer 与 sampler 对齐；保证范围每扩大一层，性能和工程成本通常上升。对 RL，优先保证 rollout 与训练前向一致（至少同模型、同精度、同融合），再考虑跨硬件；对普通推理，L1 或默认模式加审计抽样可能已足够；对跨厂商部署与审计，采用 L3/L4 但需接受吞吐下降并记录硬件白名单。

## 误区、反例与失效条件

1. **“temperature=0 就一定确定。”** greedy 解码仍依赖 logits 的精确值；动态批改变 GEMM/attention 归约，logits 末位可能不同，接近 tie 时 argmax 翻转。SGLang 普通模式在 50 次试验中同一提示可产生 3–4 个不同输出（混合/前缀测试更多），确定性模式才降到 1。
2. **“设置固定 seed 就 batch-invariant。”** seed 只控制采样随机数，不控制浮点归约顺序、内核选择或并行 all-reduce；如果 RNG 还按批顺序消费，batch 组成变化会直接改变随机数。需要逐请求 seed + 计数式 RNG + batch-invariant 前向；SGLang 文档指出确定性标志还影响投机解码下的 seed 行为。
3. **“batch-invariant 就等于跨 GPU/厂商确定。”** batch-invariant 只固定同一后端/硬件上的计算顺序；不同 GPU 代际的指令、Tensor Core 舍入与归约不同。SamePath 需要全栈固定并区分 Family/Cross/XV 三个层级，才实现跨代/跨厂商的 BF16 逐位一致。
4. **“打开 PyTorch deterministic 开关就够了。”** `torch.use_deterministic_algorithms` 主要约束单进程算子选择与无序操作，不能保证不同 batch 的 GEMM/attention 归约树相同，也不能保证引擎的 chunked prefill、prefix cache、CUDA Graph 与分布式通信顺序一致；需要针对 serving 路径做测试。
5. **“确定性一定慢很多/一定不慢。”** 开销取决于实现与负载：SGLang 报告平均延迟增加 34.35%，CUDA Graph 可带来 2.8× 吞吐提升；vLLM bitwise RL 演示慢 2.4×；SamePath 保留 60–81% 吞吐。没有单一常数，应报告模型、GPU、后端、批大小、序列长度与是否用图捕获。
6. **“前缀缓存只影响性能，不影响确定性。”** 缓存命中改变 prefill 长度、分块与批组成，可能改变内核路径；SGLang 文档列出不同后端在确定性模式下对 radix cache 的兼容性差异。必须测试缓存开/关与前缀长度变化下的逐位一致。
7. **“小数值差无所谓，业务看不出来。”** 对普通聊天可能如此，但对 RL 的 logprob 比率、长序列自回归、接近 tie 的采样、回归测试与审计，小差异会被放大或导致不可复现；vLLM bitwise 实验显示 `kl_div=0` 与非 0 的奖励曲线可不同。
8. **“训练-推理一致只需用同一个推理框架。”** trainer 与 sampler 的 batch shape、融合算子、精度与反向实现仍不同；vLLM 博客需要审计每个 kernel 调用并为 batch-invariant forward 写反向，且仍面临两份模型代码维护问题。

**失效条件**：模型或 tokenizer/模板版本变化；权重更新后缓存键未隔离；内核 autotune/后端版本变化；TP/PP/EP 并行度变化；MoE top-k tie 或专家分组顺序变化；投机解码草稿模型/验证逻辑变化；非 greedy 采样中 RNG 依赖批顺序；CUDA Graph 捕获的 shape 集合与真实 batch 不匹配；前端 tokenizer 不一致；跨 GPU/驱动版本。上述条件都会让“看起来相同”的配置产生不同结果，需纳入校验用例与版本记录。

## 前沿、开放问题与争议

- **SGLang 确定性推理：** [Deterministic Inference - SGLang](source:sglang-deterministic-doc)（2025，官方文档）与 [Towards Deterministic Inference in SGLang and Reproducible RL Training](source:sglang-deterministic-blog)（2025，厂商博客，非同行评议）给出 batch-invariant 算子、固定 split-KV、后端兼容矩阵、请求 seed 与性能结果；博客报告 Qwen3-8B 上平均延迟增加 34.35%（对比基线 61.5%）、CUDA Graph 带来 2.8× 加速，并与 slime 实现 100% 可复现 RL 训练。其测试覆盖与支持范围随版本变化。
- **vLLM 训练-推理逐位一致：** [No More Train-Inference Mismatch](source:vllm-bitwise-blog)（2025，厂商博客，非同行评议）在 Qwen3-1.7B、TorchTitan+vLLM 上展示 `batch_inv_ON` 时 `kl_div=0.0`、奖励提升与 2.4× 训练变慢；当前使用 eager 模式、两份模型代码，统一模型定义与编译支持仍在路线图中。尚未经同行评议，结论依赖具体 RL 设置。
- **SamePath：** [SamePath: Full-Stack Deterministic LLM Inference Across GPU Generations and Vendors](source:samepath-2026)（2026，预印本，arXiv:2612.11575）提出全栈固定“同一输出值由同一算术操作、同一顺序计算”的不变式，分 Family（Hopper/Blackwell）、Cross（四代 NVIDIA）、XV（NVIDIA 与 AMD）三层；在 8 种 GPU、4 个模型上保留同家族 60–81%、跨厂商最高 55% 的默认吞吐，并相对 SGLang 同 GPU 确定性模式最高提升 2.6×/2.0×。该文是预印本，代码承诺后续发布，跨厂商确定性仍需独立复现与更多模型验证。
- **争议/开放问题：** ① 确定性的正式定义与认证（比特级、token 级、logprob 容差、seed 语义、跨版本兼容）尚未统一；② batch-invariant 与投机解码、MoE、量化（FP8/FP4）、PD 分离、prefix cache 的兼容性仍需逐项验证；③ 跨 GPU 代际/厂商确定性的性能损失能否进一步降低，是否需要硬件/编译器协同契约；④ 训练与推理统一模型定义（如共享算子库）如何在不牺牲性能的前提下维护；⑤ 如何在生产中以低开销监控确定性漂移（抽样审计、固定探针、KL 监控）；⑥ 确定性、隐私（seed/输出可复现与缓存侧信道）与公平调度之间如何权衡；⑦ 如何为 RL 建立标准化的 bitwise 校验基准与回滚流程。

## 自测与面试追问

以下 5 题按概念、计算、诊断、训练一致、设计递进，用于自测，并非企业真题。

**1. 概念：为什么 `temperature=0` 仍可能不确定？固定 seed 能解决什么？** greedy 仍依赖 logits；动态批改变 GEMM/attention 的归约树与 split，浮点非结合性使末位不同，接近 tie 的 argmax 翻转。设 `temperature=0` 不控制归约顺序。固定 seed 只固定采样随机数（且需逐请求、与批无关的 RNG），不能固定浮点顺序；还需要 batch-invariant 内核或固定计算路径。

**2. 计算：FP32 中 $(2^{24}+1)-2^{24}$ 与 $2^{24}+(1-2^{24})$ 各是多少？BF16 与 FP32 的单位舍入误差差多少？** 前者 0，后者 1（$2^{24}+1$ 舍入到 $2^{24}$；$1-2^{24}$ 可精确表示）。FP32 $u=2^{-24}\approx5.96\times10^{-8}$，BF16 $u=2^{-8}\approx3.91\times10^{-3}$，BF16 单位舍入约大 $2^{16}=65536$ 倍；因此累加精度与归约顺序对结果影响显著。

**3. 诊断：同一提示在服务上偶尔输出不同，如何定位是否由批大小/缓存/采样引起？** 固定模型、tokenizer、模板与配置；先在 batch=1 重复运行看是否 run-to-run 一致；再改变 batch 大小/混合提示、开关 prefix cache 与 chunked prefill、切换后端/是否 CUDA Graph；记录第一个分歧 token 与 logprob 差；检查 seed 是否逐请求、RNG 是否按批顺序、kernel 是否固定；对比 SGLang 50 次 unique 输出测试方法。

**4. 训练：on-policy RL 中 trainer 与 sampler 的 logprob 不一致会怎样？如何做到 bitwise 一致？** 重要性比 $r=\exp(\delta)$ 偏离 1，系统性偏差会让 on-policy 变 off-policy、梯度有偏；需审计前向每个 kernel，使用相同 batch-invariant forward、相同精度/融合与权重重排，写对应反向，固定 eager/编译与并行；验证 `kl_div=0`，接受性能代价并监控。vLLM 博客演示 2.4× 变慢，且仍面临两份模型代码维护问题。

**5. 设计：为 RL 平台与多厂商推理选择确定性方案。** 区分需求：普通在线服务可用默认模式+审计抽样；RL rollout 要求 batch-invariant + 请求 seed + 固定后端；跨 GPU 代际/厂商用 SamePath 类全栈固定并接受吞吐下降；训练-推理用共享算子/审计 kernel 达到 bitwise 或用 KL 监控与重要性修正；建立固定 prompt 校验集、版本/硬件白名单、unique/logprob/KL 报告；权衡性能、回滚与重放成本，按场景选择严格/近似模式。

## 参考资料

- [Deterministic Inference - SGLang](source:sglang-deterministic-doc)（2025，官方文档，一手）：batch-invariant、启用参数、后端与特性兼容矩阵、采样 seed。
- [Towards Deterministic Inference in SGLang and Reproducible RL Training](source:sglang-deterministic-blog)（2025，厂商技术博客，非同行评议）：唯一输出统计、CUDA Graph 加速、34.35%/61.5% 开销与可复现 RL。
- [No More Train-Inference Mismatch: Bitwise Consistent On-Policy Reinforcement Learning with vLLM and TorchTitan](source:vllm-bitwise-blog)（2025，厂商技术博客，非同行评议）：逐位一致的训练-推理、KL=0、2.4× 变慢与工程限制。
- [SamePath: Full-Stack Deterministic LLM Inference Across GPU Generations and Vendors](source:samepath-2026)（2026，预印本，arXiv:2612.11575）：跨 NVIDIA/AMD 的 BF16 逐位确定性、Family/Cross/XV 分层与吞吐数据。

## 覆盖检查与边界

本单元覆盖简报全部要点：① 批大小变化改变 GEMM/attention 归约顺序，导致数值漂移（FP 非结合性、误差界、批与内核机制）；② batch-invariant kernel 与固定算子顺序实现逐位一致（定义、实现手段、SGLang 文档/博客与 50 次试验）；③ 确定性对 on-policy RL、调试与审计的重要性（训练-推理 logprob/KL、vLLM bitwise、SGLang+slime）；④ 跨 GPU 代际/厂商更困难，需要全栈固定（SamePath 三层）；⑤ 性能与确定性权衡，按场景选择严格/近似模式并监控（开销换算、模式表、校验伪代码）。也覆盖了确定性 batch 差异与重放成本的手算。

边界：数值格式、精度与训练数值稳定性属于 [低精度数值格式与训练数值](topic:sys.hw.precision)；内核实现与图捕获属于 [GPU 编程与算子](topic:sys.hw.kernels) 与 [推理引擎架构](topic:sys.inf.engine)；批调度与 chunked prefill 属于 [连续批处理与内存管理](topic:sys.inf.batching)；KV/前缀缓存机制、隔离与生命周期属于 [KV Cache 与自回归解码](topic:sys.inf.kv) 与 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)（尤其 [缓存生命周期、会话与隔离](unit:sys.inf.kvcache.lifecycle)）；服务指标、SLO 与容量属于 [服务指标、调度与容量](topic:sys.inf.serving)；路由与副本放置属于 [路由与缓存感知放置](unit:sys.inf.distributed.routing)；训练容错、慢卡与检查点属于 [集群调度、容错与检查点](topic:sys.train.cluster)，训练侧 rollout/权重同步属于 [RL 训练系统与 Rollout](topic:sys.train.rl-infra)；版本更新与缓存失效见 [模型更新、回滚与一致性](unit:sys.inf.reliability.update)；故障处理见 [故障检测、重试与降级](unit:sys.inf.reliability.fault)。

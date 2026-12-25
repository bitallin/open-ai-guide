# 写作简报 · RL 训练系统与 Rollout

- 主题 ID：`sys.train.rl-infra`
- 所属方向：`sys.train` · 大模型训练系统
- 主题页文件：`src/content/handbook/systems/train/rl-infra.md`
- 单元目录：`src/content/handbook/systems/train/rl-infra/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：sys.train.parallel, sys.inf.engine
- 相关主题：core.rl.llm-rl, core.rl.rlvr, agt.harness.loop, agt.infra.runtime
- 方向调研笔记：`docs/systems-theory/research/sys.train.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

大模型 RL 训练把生成（rollout）、奖励/验证、参考模型打分与策略更新串成数据流；系统需要在高吞吐推理引擎、权重同步、样本生成与训练并行之间做资源复用，并处理异步 rollout 带来的策略滞后。

## 本模块知识单元（按顺序写独立文件）

### 1. Rollout 生成与推理引擎（`sys.train.rl-infra.rollout`）
- 文件：`src/content/handbook/systems/train/rl-infra/rollout.md`
- order：1
- 摘要：RL 的样本来自策略模型的在线生成，通常复用 vLLM/SGLang 等推理引擎做批量、KV cache 与 continuous batching 加速；生成与训练争夺同一批 GPU，需要分时或分池部署。
- 必须覆盖的要点：
  - rollout 阶段以生成 token 吞吐为主，训练阶段以反向计算为主，资源画像不同
  - 用推理引擎加速采样需对齐采样参数、精度与停止条件
  - 长思维链 rollout 使 KV cache 与生成长度成为显存瓶颈
  - 常见做法是 colocate（时分复用）或分离池（独立训练/推理资源）
- 绑定来源 ID：vllm、sglang、deepseek-r1-2025、verl-2024

### 2. 权重同步与并行重排（`sys.train.rl-infra.weightsync`）
- 文件：`src/content/handbook/systems/train/rl-infra/weightsync.md`
- order：2
- 摘要：训练后需把更新后的策略权重同步到 rollout 引擎；训练并行（FSDP/TP/PP）与推理并行（TP/EP）布局不同，混合引擎要重排与重分片权重，避免每步全量拷贝。
- 必须覆盖的要点：
  - 训练使用 FSDP/TP 分片，推理引擎按自己的 TP/EP 切分，两套布局需转换
  - HybridFlow 的 3D-HybridEngine 按训练/推理布局重分片权重，减少同步开销
  - 权重同步频率决定策略新鲜度，可每步同步或延迟若干步
  - 同步需处理 dtype/量化格式差异，如训练 BF16 与推理 FP8/AWQ
- 绑定来源 ID：verl-2024、verl-docs、real-2024

### 3. 编排框架：verl 与 OpenRLHF（`sys.train.rl-infra.orchestration`）
- 文件：`src/content/handbook/systems/train/rl-infra/orchestration.md`
- order：3
- 摘要：verl（HybridFlow）用单控制器与多 worker 模型编排 RLHF 数据流，OpenRLHF 基于 Ray 组织 actor/critic/reward/reference；二者把推理、训练、奖励模型与并行策略封装为可组合组件。
- 必须覆盖的要点：
  - 单控制器编程模型用 actor 抽象与资源池表达 rollout 与训练混合流
  - OpenRLHF 用 Ray 调度四个模型角色，支持 vLLM 后端与 PPO/GRPO/DPO
  - 优势是灵活编排 critic、参考模型与奖励函数，代价是控制面与数据搬运开销
  - 系统需支持大规模 prompt 集、异步生成与失败样本重试
- 绑定来源 ID：openrlhf、verl-docs、agent-lightning-2025、areal-2025

### 4. 异步 rollout 与策略滞后（`sys.train.rl-infra.async`）
- 文件：`src/content/handbook/systems/train/rl-infra/async.md`
- order：4
- 摘要：异步生成把 rollout 与训练流水化以提高 GPU 利用率，但生成样本来自旧策略，存在 off-policy 偏差；系统通过限制滞后步数、重要性采样或裁剪、版本化权重与部分回放控制方差与稳定性。
- 必须覆盖的要点：
  - 策略滞后（policy lag）使梯度基于旧分布，需 importance sampling 或裁剪修正
  - 按 staleness 阈值丢弃过期样本，或调节生成/训练速度平衡
  - 异步控制面需版本化权重、样本来源与策略步，确保可复现
  - 过度异步会降低样本效率甚至导致训练不稳定，需实测吞吐-质量曲线
- 绑定来源 ID：verl-2024、openrlhf、areal-2025、pipelinelr-2025

### 5. Agentic RL 训练系统（`sys.train.rl-infra.agentic`）
- 文件：`src/content/handbook/systems/train/rl-infra/agentic.md`
- order：5
- 摘要：讲多轮工具调用、代码执行与环境交互的 rollout：沙箱并发、部分轨迹与截断、可验证奖励、环境与训练解耦，以及模板/tokenizer/logprob/精度造成的训练-推理不一致。
- 必须覆盖的要点：
  - 环境/沙箱/并发执行与可验证奖励的工程组织
  - partial rollout、轨迹拼接、截断与 loss mask
  - 环境与推理/训练解耦的资源池、调度与失败重试
  - 模板/tokenizer/logprob/MoE routing/精度导致的训练-推理不一致
  - Agent Lightning、SkyRL-Agent、IsoExec 等系统与轨迹级吞吐评估
- 绑定来源 ID：agent-lightning-2025、skyrl-agent-2025、isoexec-2026、areal-2025、verl-2024、deepseek-r1-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `verl-2024` · paper · 2024 · HybridFlow: A Flexible and Efficient RLHF Framework — Guangming Sheng et al.；预印本；开源 RLHF 框架 verl/HybridFlow https://arxiv.org/abs/2409.19256
- `openrlhf` · paper · 2024 · OpenRLHF: An Easy-to-use, Scalable and High-performance RLHF Framework — Hu et al.；预印本；基于 Ray 的 RLHF 训练与推理编排 https://arxiv.org/abs/2405.11143
- `verl-repo` · project · 2025 · volcengine/verl repository — verl Team；开源项目（一手）；RLHF/RL 后训练框架 https://github.com/volcengine/verl
- `areal-2025` · paper · 2025 · AReaL: A Large-Scale Asynchronous Reinforcement Learning System for Language Reasoning — Wei Fu, Jiaxuan Gao, Xujie Shen et al.；AReaL：大规模异步强化学习系统 https://arxiv.org/abs/2505.24298
- `agent-lightning-2025` · paper · 2025 · Agent Lightning: Train ANY AI Agents with Reinforcement Learning — Xufang Luo, Yuge Zhang, Zhiyuan He et al.；Agent Lightning：面向任意 AI Agent 的强化学习训练 https://arxiv.org/abs/2508.03680

单元绑定来源：
- `agent-lightning-2025` · paper · 2025 · Agent Lightning: Train ANY AI Agents with Reinforcement Learning — Xufang Luo, Yuge Zhang, Zhiyuan He et al.；Agent Lightning：面向任意 AI Agent 的强化学习训练 https://arxiv.org/abs/2508.03680
- `areal-2025` · paper · 2025 · AReaL: A Large-Scale Asynchronous Reinforcement Learning System for Language Reasoning — Wei Fu, Jiaxuan Gao, Xujie Shen et al.；AReaL：大规模异步强化学习系统 https://arxiv.org/abs/2505.24298
- `deepseek-r1-2025` · paper · 2025 · DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning — DeepSeek-AI；技术报告/预印本；大规模 RLVR 推理训练 https://arxiv.org/abs/2501.12948
- `isoexec-2026` · paper · 2026 · IsoExec: Eliminating Training-Inference Mismatch in LLM Reinforcement Learning Systems — Alexander Jiang, Han-Ju Chen, Jia-Wei Jiang et al.；消除 LLM 强化学习系统中的训练-推理不一致 https://arxiv.org/abs/2612.27534
- `openrlhf` · paper · 2024 · OpenRLHF: An Easy-to-use, Scalable and High-performance RLHF Framework — Hu et al.；预印本；基于 Ray 的 RLHF 训练与推理编排 https://arxiv.org/abs/2405.11143
- `pipelinelr-2025` · paper · 2025 · PipelineRL: Faster On-policy Reinforcement Learning for Long Sequence Generation — Alexandre Piché, Ehsan Kamalloo, Rafael Pardinas et al.；PipelineRL：长序列生成的流水线 on-policy RL https://arxiv.org/abs/2509.19128
- `real-2024` · paper · 2024 · ReaL: Efficient RLHF Training of Large Language Models with Parameter Reallocation — Zhiyu Mei, Wei Fu, Kaiwei Li et al.；ReaL：参数重分配的 RLHF 训练系统 https://arxiv.org/abs/2406.14088
- `sglang` · paper · 2023 · SGLang: Efficient Execution of Structured Language Model Programs — Zheng et al.；同行评议（NeurIPS 2024）；RadixAttention 与结构化程序前端 https://arxiv.org/abs/2312.07104
- `skyrl-agent-2025` · paper · 2025 · SkyRL-Agent: Efficient RL Training for Multi-turn LLM Agent — Shiyi Cao, Dacheng Li, Fangzhou Zhao et al.；SkyRL-Agent：多轮 LLM Agent 的 RL 训练系统 https://arxiv.org/abs/2511.16108
- `verl-2024` · paper · 2024 · HybridFlow: A Flexible and Efficient RLHF Framework — Guangming Sheng et al.；预印本；开源 RLHF 框架 verl/HybridFlow https://arxiv.org/abs/2409.19256
- `verl-docs` · docs · 2025 · verl documentation — verl Team；官方文档（一手） https://verl.readthedocs.io/en/latest/
- `vllm` · paper · 2023 · Efficient Memory Management for Large Language Model Serving with PagedAttention — Kwon et al.；同行评议（SOSP 2023）；PagedAttention 与连续批处理 https://arxiv.org/abs/2309.06180

## 技术演进上下文

- 阶段「方法分化」：框架路线出现 Megatron-LM 的手工 3D 并行、DeepSpeed 的 ZeRO 配置化体系、FSDP 的原生分片与 JAX/Pathways 的自动分片编译；RLHF 兴起后又分化出 rollout 与训练耦合的 RL 系统，以及异步与弹性训练路线。（局限：自动并行可移植但难以极致调优，手工并行性能高却绑定模型结构与硬件，生态碎片化。）
- 阶段「前沿探索」：前沿方向包括 FP8/FP4 训练、MoE 专家并行与无辅助损失负载均衡、长上下文 CP（Composable/Lightning CP、AutoSP）与变长序列并行（NSP/BASP）、4D 并行自动搜索、异步/弹性训练与 RL 训练系统（Agentic RL、训练-推理一致性）、以及数据管线的可复现与配比实验。（局限：异步与弹性带来策略滞后与一致性难题，MoE 与长序列通信更难优化，低精度收敛与跨硬件可复现性仍需验证。）
- 阶段「开放问题」：开放问题包括如何把 MFU 与 goodput 损失逐项归因并自动搜索并行组合；MoE 的 all-to-all、专家放置与负载均衡如何随规模持续下降；长上下文训练中 CP/TP/PP 与重计算的最优组合；异步 RL rollout 的策略滞后如何用算法与系统手段共同控制；万卡故障恢复/检查点开销的帕累托边界；低精度训练在超大规模下的稳定性。（局限：这些问题依赖昂贵的万卡级实验，公开可复现的对照数据仍有限，结论易受硬件与配置影响。）

## 岗位路径出现位置

- 强化学习工程师（`rl`）：核心阶段 · Agentic RL 与训练系统
- AI Infra 工程师（`ai-infra`）：核心阶段 · 训练效率与 RL 训练系统

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

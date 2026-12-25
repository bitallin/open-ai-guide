# 写作简报 · 世界模型与环境交互

- 主题 ID：`agt.found.world`
- 所属方向：`agt.found` · Agent 基础、推理、规划与决策
- 主题页文件：`src/content/handbook/agents/found/world.md`
- 单元目录：`src/content/handbook/agents/found/world/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.found.decision, core.rl.foundations
- 相关主题：agt.harness.loop, core.mm.embodied
- 方向调研笔记：`docs/agents-theory/research/agt.found.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

世界模型是 Agent 对环境动态、状态转移与后果的内部预测；本主题覆盖基于模型的学习、潜空间世界模型、生成式交互环境，以及 Agent 与真实/模拟环境交互的接口与评测。

## 本模块知识单元（按顺序写独立文件）

### 1. 基于模型的规划与想象 rollout（`agt.found.world.model-rollout`）
- 文件：`src/content/handbook/agents/found/world/model-rollout.md`
- order：1
- 摘要：世界模型学习预测下一状态或观测，Agent 可在内部想象中展开多步 rollout 来评估动作，从而减少真实环境交互成本；核心风险是模型误差累积。
- 必须覆盖的要点：
  - 学习从状态与动作预测下一状态和奖励，用于规划或策略改进
  - 基于模型的强化学习在想象轨迹上训练策略，减少真实样本
  - 复合误差使长 rollout 偏差放大，需短视野或不确定性惩罚
  - DreamerV3 在潜空间学习世界模型并用想象轨迹训练 actor-critic
  - Dreamer 4 在可扩展世界模型内训练 Agent；长 rollout 的误差累积需要短视野、不确定性惩罚与真实环境校准
- 绑定来源 ID：dreamerv3-2023、dreamer4-2025、cosmos-2025

### 2. 潜空间与生成式世界模型（`agt.found.world.latent-generative`）
- 文件：`src/content/handbook/agents/found/world/latent-generative.md`
- order：2
- 摘要：世界模型可在压缩潜空间或像素/视频生成空间中建模环境；生成式模型能产出可交互、可预测的未来帧，但仍难保持长期一致性。
- 必须覆盖的要点：
  - 潜空间模型用 VAE 或 RSSM 压缩观测并预测潜状态动态
  - Ha 与 Schmidhuber 用 VAE+MDN-RNN 在赛车环境学习可选策略
  - Genie 从无标注视频学习可控制的生成式交互环境
  - 一致性、动作可控性与物理合理性仍是主要障碍
  - 从潜空间 RSSM 到生成式视频世界模型（Genie、Cosmos）；长程一致性、动作可控性与物理合理性仍是主要障碍
- 绑定来源 ID：world-models-2018、genie-2024、cosmos-2025、dreamer4-2025

### 3. 环境接口与交互式基准（`agt.found.world.env-interface`）
- 文件：`src/content/handbook/agents/found/world/env-interface.md`
- order：3
- 摘要：Agent 与环境的接口决定可观测、动作与反馈形式；ALFWorld、WebShop、WebArena、OSWorld 等把文本或视觉环境标准化，用于训练与评测交互能力。
- 必须覆盖的要点：
  - 观测可以是文本描述、HTML/DOM、截图或混合模态
  - 动作空间从离散命令到鼠标键盘、API 调用不等
  - ALFWorld 对齐文本与具身环境，检验跨模态策略迁移
  - 环境可重置、可复现与防作弊是评测设计关键
  - OSWorld 与 τ-bench 把交互环境扩展到真实桌面与用户对话；可复现、防作弊与成本控制是评测设计关键
- 绑定来源 ID：alfworld-2020、webshop-2022、osworld-2024、taubench-2024

### 4. LLM Agent 的环境建模（`agt.found.world.model-based-llm`）
- 文件：`src/content/handbook/agents/found/world/model-based-llm.md`
- order：4
- 摘要：对 LLM Agent 而言，世界模型常隐含在上下文与提示中：它需预测工具返回、网页状态变化与代码执行结果，并在观测与预测不符时更新信念。
- 必须覆盖的要点：
  - 显式预测：行动前先写出预期结果，再与实际观测比对
  - 隐式模型：从训练语料与上下文学习常见软件与系统行为
  - 偏差即信号：不符触发反思、重规划或请求澄清
  - 视频与物理世界模型为具身 Agent 提供预测式规划基础
  - LLM Agent 的隐式环境模型可通过显式预测—观测比对校准；与 Cosmos/Dreamer 的预测式世界模型互补
- 绑定来源 ID：vjepa2-2025、minedojo-2022、cosmos-2025、dreamer4-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `world-models-2018` · paper · 2018 · World Models — David Ha, Jürgen Schmidhuber；同行评议（NeurIPS 2018）；VAE+RNN 世界模型 https://arxiv.org/abs/1803.10122
- `dreamerv3-2023` · paper · 2023 · Mastering Diverse Domains through World Models — Danijar Hafner et al.；预印本；DreamerV3 通用潜空间世界模型 https://arxiv.org/abs/2301.04104
- `genie-2024` · paper · 2024 · Genie: Generative Interactive Environments — Jake Bruce et al.；同行评议（ICML 2024）；无标注视频学习生成式交互环境 https://arxiv.org/abs/2402.15391
- `dreamer4-2025` · paper · 2025 · Training Agents Inside of Scalable World Models — Danijar Hafner, Wilson Yan, Timothy Lillicrap；预印本；Dreamer 4 在可扩展世界模型内部训练 Agent https://arxiv.org/abs/2509.24527v1
- `cosmos-2025` · paper · 2025 · Cosmos World Foundation Model Platform for Physical AI —  NVIDIA,  :, Niket Agarwal et al.；预印本/技术报告；NVIDIA Cosmos 世界基础模型平台（物理 AI） https://arxiv.org/abs/2501.03575v3

单元绑定来源：
- `alfworld-2020` · paper · 2020 · ALFWorld: Aligning Text and Embodied Environments for Interactive Learning — Mohit Shridhar et al.；同行评议（ICLR 2021）；文本与具身环境对齐的交互基准 https://arxiv.org/abs/2010.03768
- `cosmos-2025` · paper · 2025 · Cosmos World Foundation Model Platform for Physical AI —  NVIDIA,  :, Niket Agarwal et al.；预印本/技术报告；NVIDIA Cosmos 世界基础模型平台（物理 AI） https://arxiv.org/abs/2501.03575v3
- `dreamer4-2025` · paper · 2025 · Training Agents Inside of Scalable World Models — Danijar Hafner, Wilson Yan, Timothy Lillicrap；预印本；Dreamer 4 在可扩展世界模型内部训练 Agent https://arxiv.org/abs/2509.24527v1
- `dreamerv3-2023` · paper · 2023 · Mastering Diverse Domains through World Models — Danijar Hafner et al.；预印本；DreamerV3 通用潜空间世界模型 https://arxiv.org/abs/2301.04104
- `genie-2024` · paper · 2024 · Genie: Generative Interactive Environments — Jake Bruce et al.；同行评议（ICML 2024）；无标注视频学习生成式交互环境 https://arxiv.org/abs/2402.15391
- `minedojo-2022` · paper · 2022 · MineDojo: Building Open-Ended Embodied Agents with Internet-Scale Knowledge — Linxi Fan et al.；同行评议（NeurIPS 2022）；Minecraft 开放世界基准 https://arxiv.org/abs/2206.08853
- `osworld-2024` · paper · 2024 · OSWorld: Benchmarking Multimodal Agents for Open-Ended Tasks in Real Computer Environments — Tianbao Xie et al.；同行评议（NeurIPS 2024）；真实操作系统任务基准 https://arxiv.org/abs/2404.07972
- `taubench-2024` · paper · 2024 · $τ$-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains — Shunyu Yao et al.；预印本；τ-bench 工具-用户交互基准 https://arxiv.org/abs/2406.12045
- `vjepa2-2025` · paper · 2025 · V-JEPA 2: Self-Supervised Video Models Enable Understanding, Prediction and Planning — Mido Assran et al.；预印本；视频自监督表征用于预测与规划 https://arxiv.org/abs/2506.09985
- `webshop-2022` · paper · 2022 · WebShop: Towards Scalable Real-World Web Interaction with Grounded Language Agents — Shunyu Yao et al.；同行评议（NeurIPS 2022）；模拟电商网页交互环境 https://arxiv.org/abs/2207.01206
- `world-models-2018` · paper · 2018 · World Models — David Ha, Jürgen Schmidhuber；同行评议（NeurIPS 2018）；VAE+RNN 世界模型 https://arxiv.org/abs/1803.10122

## 技术演进上下文

- 阶段「核心瓶颈」：传统 Agent 的瓶颈在于知识表示与规划搜索的规模，以及强化学习对样本与奖励的依赖；环境开放、目标模糊、多步策略难以手工定义，导致系统在真实任务中难以泛化。（局限：RL Agent 样本效率低，奖励设计与可解释性同样困难。）
- 阶段「前沿探索」：前沿研究转向搜索增强推理（ToT、LATS 与 MCTS 结合环境反馈）、经验与技能记忆（ExpeL、AWM、Voyager）、学习型世界模型（Dreamer、Genie、V-JEPA 2）以及元认知与自我修正的机制化。（局限：计算成本高、评估困难，自评与反思在缺少外部信号时可靠性存疑。）
- 阶段「开放问题」：开放问题集中在 LLM 推理的理论边界与忠实性、长程任务的错误累积与目标漂移、记忆的可靠写入与遗忘和隐私，以及如何用可验证反馈替代自评来校准 Agent。（局限：现有基准难以覆盖开放环境与长期自主性，评测与方法论均未成熟。）

## 岗位路径出现位置

- 强化学习工程师（`rl`）：进阶 · 样例效率、搜索与决策
- 多模态算法工程师（`multimodal`）：进阶 · 具身与世界模型基础
- Agent 应用工程师（`agent-app`）：前沿 · 长程任务的验证与环境反馈
- Agent Harness 工程师（`agent-harness`）：进阶 · 反思、搜索与决策理论
- 具身智能算法工程师（`embodied`）：核心阶段 · 决策、规划与策略学习

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

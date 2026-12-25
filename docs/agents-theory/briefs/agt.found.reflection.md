# 写作简报 · 反思、自我修正与元认知

- 主题 ID：`agt.found.reflection`
- 所属方向：`agt.found` · Agent 基础、推理、规划与决策
- 主题页文件：`src/content/handbook/agents/found/reflection.md`
- 单元目录：`src/content/handbook/agents/found/reflection/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.found.reasoning
- 相关主题：core.reasoning.verifier, agt.harness.verification
- 方向调研笔记：`docs/agents-theory/research/agt.found.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

反思让 Agent 从自己的输出与失败中提取可操作反馈并改进后续行为；本主题覆盖自我反思、自我修正、经验归纳、元认知与校准，以及它们的可靠性边界。

## 本模块知识单元（按顺序写独立文件）

### 1. Self-Refine 与迭代式自我反馈（`agt.found.reflection.self-refine`）
- 文件：`src/content/handbook/agents/found/reflection/self-refine.md`
- order：1
- 摘要：Self-Refine 让同一模型先生成初稿，再对自己的输出给出具体反馈并修订，循环多轮；无需额外训练即可在写作、代码与推理任务上提升质量。
- 必须覆盖的要点：
  - 生成-反馈-修订三段循环，反馈需具体且可操作
  - 同一模型既当生成者又当批评者，降低对外部标注的依赖
  - 在代码可读性、对话与数学任务上有增益，但收益随轮数递减
  - 模型难以发现自身系统性盲区，可能自信地改错
  - 自我修正的适用边界：有可验证外部反馈时才稳定；无外部 oracle 时可能只做表面修改或改错
- 绑定来源 ID：self-refine-2023、self-correction-survey-2024、criticgpt-2024

### 2. Reflexion 的尝试级学习（`agt.found.reflection.reflexion`）
- 文件：`src/content/handbook/agents/found/reflection/reflexion.md`
- order：2
- 摘要：Reflexion 在每次尝试后让模型总结失败原因并写入情景记忆，下次尝试把反思作为上下文；它把强化学习式试错转为自然语言层面的策略更新。
- 必须覆盖的要点：
  - Actor、Evaluator 与 Self-Reflection 三角色循环
  - 评估器可基于环境信号（测试、断言）或 LLM 自评
  - 反思以文本存储在记忆，跨试验复用，无需梯度更新
  - 在代码修复与推理基准上提升显著，但依赖评估信号真实性
  - Reflexion 依赖 evaluator 的真实性；本单元讲跨尝试记忆与策略更新，不重复 Thought–Action–Observation 模板
- 绑定来源 ID：reflexion-2023、self-correction-survey-2024、semantic-entropy-probes-2024

### 3. 元认知与策略选择（`agt.found.reflection.meta-cognition`）
- 文件：`src/content/handbook/agents/found/reflection/meta-cognition.md`
- order：3
- 摘要：元认知指 Agent 对自身知识、能力与推理过程的监控与调节；在 LLM 中体现为判断是否需要拆解、搜索、调用工具或承认不知道。
- 必须覆盖的要点：
  - 元认知监控估计完成度、置信度与错误风险，触发重规划
  - 策略选择决定何时直接回答、用 CoT、调用工具或检索
  - Self-Discover 让模型自组合推理结构，属于推理策略的元层设计
  - 元认知信号缺乏可靠校准，模型可能无法准确报告“我不会”
  - 元认知的可靠信号包括弃答与求助判断；AbstentionBench 显示推理模型在不可回答问题上仍倾向作答
- 绑定来源 ID：coala-2023、self-discover-2024、abstentionbench-2025

### 4. 跨任务经验提炼（`agt.found.reflection.experience`）
- 文件：`src/content/handbook/agents/found/reflection/experience.md`
- order：4
- 摘要：反思不止于单次修正，还可把多个轨迹对比后的经验沉淀为规则、工作流或技能库，供后续任务检索；ExpeL、AWM 与 Voyager 是代表。
- 必须覆盖的要点：
  - 对比成功与失败轨迹，抽取可迁移的经验规则
  - 工作流记忆把常见子任务序列模板化，减少重复规划
  - 技能库需带可执行验证，避免错误技能被复用
  - 经验迁移会放大偏差，需要定期评估与淘汰过时经验
  - 本单元强调跨任务反思的迁移与偏差放大，不重复 ExpeL/AWM/Voyager 的机制细节；经验复用需按记忆评测维度检验
- 绑定来源 ID：expel-2023、awm-2024、memos-2025、memoryagentbench-2025

### 5. 自我修正的局限与外评（`agt.found.reflection.limits`）
- 文件：`src/content/handbook/agents/found/reflection/limits.md`
- order：5
- 摘要：没有外部信号时，LLM 的自我修正容易局限于表面修改或强化原错误；可靠反思需要测试、工具执行、独立评审或可验证奖励等外部接地。
- 必须覆盖的要点：
  - 无外部 oracle 的自我修正在推理基准上增益有限或退化
  - 批评者与生成者同源时共享盲区，需要异构模型或规则评审
  - 过程奖励模型与验证器比纯自评更可靠，但训练与部署成本高
  - 反思应记录假设与证据，避免把猜测固化为经验
  - 2024 批判综述给出自我修正有效的条件：可靠反馈、可验证任务、独立批评者；否则收益有限
- 绑定来源 ID：criticgpt-2024、lets-verify-2023、self-correction-survey-2024、illusion-comment-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `reflexion-2023` · paper · 2023 · Reflexion: Language Agents with Verbal Reinforcement Learning — Shinn et al.；同行评议；语言化反思记忆 https://arxiv.org/abs/2303.11366
- `self-refine-2023` · paper · 2023 · Self-Refine: Iterative Refinement with Self-Feedback — Madaan et al.；同行评议；生成-批评-修改循环 https://arxiv.org/abs/2303.17651
- `expel-2023` · paper · 2023 · ExpeL: LLM Agents Are Experiential Learners — Andrew Zhao et al.；同行评议（AAAI 2024）；跨任务经验规则提炼 https://arxiv.org/abs/2308.10144
- `self-correction-survey-2024` · survey · 2024 · When Can LLMs Actually Correct Their Own Mistakes? A Critical Survey of Self-Correction of LLMs — Ryo Kamoi, Yusen Zhang, Nan Zhang et al.；同行评议综述（TACL 2024）；系统梳理 LLM 自我修正的效果、条件与评测缺陷 https://arxiv.org/abs/2406.01297v3

单元绑定来源：
- `abstentionbench-2025` · paper · 2025 · AbstentionBench: Reasoning LLMs Fail on Unanswerable Questions — Polina Kirichenko, Mark Ibrahim, Kamalika Chaudhuri et al.；预印本；不可回答问题上的弃答能力评测，推理模型表现弱 https://arxiv.org/abs/2506.09038v1
- `awm-2024` · paper · 2025 · Agent Workflow Memory — Zora Zhiruo Wang et al.；同行评议（ICML 2025；arXiv 2024）；从轨迹归纳可复用工作流 https://arxiv.org/abs/2409.07429
- `coala-2023` · paper · 2023 · Cognitive Architectures for Language Agents — Theodore R. Sumers et al.；同行评议（TMLR）；语言 Agent 的认知架构框架 https://arxiv.org/abs/2309.02427
- `criticgpt-2024` · paper · 2024 · LLM Critics Help Catch LLM Bugs — Nat McAleese et al.；预印本；LLM Critic 发现代码缺陷 https://arxiv.org/abs/2407.00215
- `expel-2023` · paper · 2023 · ExpeL: LLM Agents Are Experiential Learners — Andrew Zhao et al.；同行评议（AAAI 2024）；跨任务经验规则提炼 https://arxiv.org/abs/2308.10144
- `illusion-comment-2025` · paper · 2025 · Comment on The Illusion of Thinking: Understanding the Strengths and Limitations of Reasoning Models via the Lens of Problem Complexity — A. Lawsen；预印本评论；对 The Illusion of Thinking 的实验设计与复杂度结论提出质疑 https://arxiv.org/abs/2506.09250v2
- `lets-verify-2023` · paper · 2023 · Let's Verify Step by Step — Hunter Lightman et al.；同行评议（ICLR 2024）；过程监督与过程奖励模型 https://arxiv.org/abs/2305.20050
- `memoryagentbench-2025` · paper · 2025 · Evaluating Memory in LLM Agents via Incremental Multi-Turn Interactions — Yuanzhe Hu, Yu Wang, Julian McAuley；预印本；增量多轮交互下的记忆评测（检索、测试时学习、长程理解、冲突消解） https://arxiv.org/abs/2507.05257v4
- `memos-2025` · paper · 2025 · MemOS: A Memory OS for AI System — Zhiyu Li, Chenyang Xi, Chunyu Li et al.；预印本；MemOS 记忆操作系统，将记忆作为可调度系统资源 https://arxiv.org/abs/2507.03724v4
- `reflexion-2023` · paper · 2023 · Reflexion: Language Agents with Verbal Reinforcement Learning — Shinn et al.；同行评议；语言化反思记忆 https://arxiv.org/abs/2303.11366
- `self-correction-survey-2024` · survey · 2024 · When Can LLMs Actually Correct Their Own Mistakes? A Critical Survey of Self-Correction of LLMs — Ryo Kamoi, Yusen Zhang, Nan Zhang et al.；同行评议综述（TACL 2024）；系统梳理 LLM 自我修正的效果、条件与评测缺陷 https://arxiv.org/abs/2406.01297v3
- `self-discover-2024` · paper · 2024 · Self-Discover: Large Language Models Self-Compose Reasoning Structures — Pei Zhou et al.；同行评议（NeurIPS 2024）；自组合推理结构 https://arxiv.org/abs/2402.03620
- `self-refine-2023` · paper · 2023 · Self-Refine: Iterative Refinement with Self-Feedback — Madaan et al.；同行评议；生成-批评-修改循环 https://arxiv.org/abs/2303.17651
- `semantic-entropy-probes-2024` · paper · 2024 · Semantic Entropy Probes: Robust and Cheap Hallucination Detection in LLMs — Jannik Kossen, Jiatong Han, Muhammed Razzak et al.；预印本；语义熵探针用于低成本幻觉检测与不确定性估计 https://arxiv.org/abs/2406.15927v1

## 技术演进上下文

- 阶段「当前主流」：当前主流把 LLM Agent 描述为 profile、memory、planning、action 四模块与感知-规划-行动-反思循环：ReAct 式轨迹、结构化工具调用、外部记忆与验证器成为系统标配，CoALA 提供统一认知架构语言。（局限：主流实现仍依赖提示与工程拼接，缺少端到端可靠性与理论保证。）
- 阶段「前沿探索」：前沿研究转向搜索增强推理（ToT、LATS 与 MCTS 结合环境反馈）、经验与技能记忆（ExpeL、AWM、Voyager）、学习型世界模型（Dreamer、Genie、V-JEPA 2）以及元认知与自我修正的机制化。（局限：计算成本高、评估困难，自评与反思在缺少外部信号时可靠性存疑。）

## 岗位路径出现位置

- 强化学习工程师（`rl`）：进阶 · 多智能体与自主学习
- 多模态算法工程师（`multimodal`）：进阶 · 具身与世界模型基础
- Agent 应用工程师（`agent-app`）：核心阶段 · 规划、记忆与工具调用
- Agent Harness 工程师（`agent-harness`）：进阶 · 反思、搜索与决策理论
- 具身智能算法工程师（`embodied`）：进阶 · 世界模型与搜索

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

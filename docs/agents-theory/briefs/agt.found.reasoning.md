# 写作简报 · Agent 推理

- 主题 ID：`agt.found.reasoning`
- 所属方向：`agt.found` · Agent 基础、推理、规划与决策
- 主题页文件：`src/content/handbook/agents/found/reasoning.md`
- 单元目录：`src/content/handbook/agents/found/reasoning/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.found.llm, core.reasoning.cot
- 相关主题：agt.found.reflection, core.reasoning.limits
- 方向调研笔记：`docs/agents-theory/research/agt.found.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

Agent 推理关注模型如何把中间思考、动作选择与观测反馈结合起来完成多步任务；涵盖 CoT、Self-Ask、ReAct、Reflexion 等方法，以及关于 LLM 作为推理器的忠实性与组合性局限。

## 本模块知识单元（按顺序写独立文件）

### 1. 思维链与提示式推理（`agt.found.reasoning.cot`）
- 文件：`src/content/handbook/agents/found/reasoning/cot.md`
- order：1
- 摘要：思维链（CoT）通过少样本示例或“Let's think step by step”引导模型生成中间步骤，把多步推理转化为序列生成，显著提升算术与符号任务表现。
- 必须覆盖的要点：
  - 少样本 CoT 与零样本 CoT 都依赖显式中间步骤而非增加参数
  - 把组合问题拆为可局部求解的子步骤，降低单步错误率
  - 推理链长度与 token 预算直接相关，受上下文窗口限制
  - 模型可能生成看似合理但错误的推理链，需要外部验证
  - RL 内化长 CoT 后显式 CoT 提示的边际收益变化；CoT 长度不等于推理深度
- 绑定来源 ID：cot-2022、reasoning-faithful-2025、longcot-survey-2025、deepseek-r1-2025

### 2. Self-Ask 与分解式提问（`agt.found.reasoning.self-ask`）
- 文件：`src/content/handbook/agents/found/reasoning/self-ask.md`
- order：2
- 摘要：Self-Ask 让模型显式提出后续子问题并先回答它们，再综合出最终答案；它把组合性缺口转化为可自行推理或检索的子问题，减少多跳错误。
- 必须覆盖的要点：
  - 显式生成 follow-up question，再逐步回答并综合
  - 可与搜索工具结合，把子问题交给外部检索
  - 针对组合性差距：多跳组合时模型准确率显著下降
  - 相比隐式 CoT，子问题结构更可检查，但仍依赖分解质量
  - 子问题分解在 agentic RAG/搜索中变成检索子查询，分解质量与检索噪声共同决定多跳效果
- 绑定来源 ID：self-ask-2022、agentic-rag-survey-2025、agentic-reasoning-2025

### 3. ReAct 与工具增强推理（`agt.found.reasoning.act-interleave`）
- 文件：`src/content/handbook/agents/found/reasoning/act-interleave.md`
- order：3
- 摘要：ReAct 在推理轨迹中插入工具动作，让环境观测纠正模型的错误假设；它把推理与行动统一为序列决策过程，是 LLM Agent 最基础的推理模式。
- 必须覆盖的要点：
  - Thought-Action-Observation 三元组循环，观测更新后续推理
  - 适合需要外部事实、计算或环境状态的多步任务
  - 动作空间与提示模板决定可用行为，错误观测触发重规划
  - 与纯 CoT 相比更落地，但需要可靠执行接口与终止机制
  - 需区分工具学习（Toolformer 类自监督调用）与推理—行动交错（ReAct 类轨迹）；交错轨迹可被 RL 训练
- 绑定来源 ID：react-2022、toolformer-2023、re-tool-2025、search-r1-2025、agentic-reasoning-2025

### 4. Reflexion 与语言化反馈（`agt.found.reasoning.reflexion-head`）
- 文件：`src/content/handbook/agents/found/reasoning/reflexion-head.md`
- order：4
- 摘要：Reflexion 用自然语言把失败经验写入记忆，在后续尝试中作为额外条件；它不更新模型权重，却能在尝试级学习并提升任务成功率。
- 必须覆盖的要点：
  - 自我评估生成语言化反馈，而非标量奖励
  - 情景记忆跨尝试保留反思，形成试错-总结-再试循环
  - 在 ALFWorld、HotPotQA 与代码生成等任务上提升 pass@1
  - 依赖评估器质量，错误自评会把模型引向错误修正
  - 无外部可验证信号时语言化反思可能无效或有害；本单元只讲推理—行动轨迹中的语言化反馈机制，跨尝试记忆与边界见反思主题
- 绑定来源 ID：reflexion-2023、self-correction-survey-2024、criticgpt-2024

### 5. LLM-as-Reasoner 的局限（`agt.found.reasoning.limits-reasoner`）
- 文件：`src/content/handbook/agents/found/reasoning/limits-reasoner.md`
- order：5
- 摘要：尽管 CoT 提升表面性能，但模型在组合推理、长链一致性与解释忠实性上存在系统性缺陷；把 LLM 当作可靠逻辑推理器需要外部验证与更强结构。
- 必须覆盖的要点：
  - Faith and Fate 显示 Transformer 在多步组合任务上随深度增加迅速失准
  - CoT 解释可能不忠实：模型答案不受所给推理步骤影响
  - 非推理任务上 CoT 未必优于直接回答，甚至引入额外错误
  - 需要外部工具、验证器与测试把推理结果锚定到可检查证据
  - 推理模型时代的新证据：CoT 不忠实、GSM-Symbolic 的模板与无关子句敏感性、Illusion of Thinking 及其评论争议
- 绑定来源 ID：faith-fate-2023、turpin-2023-unfaithful、reasoning-faithful-2025、gsm-symbolic-2024、illusion-thinking-2025、illusion-comment-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `cot-2022` · paper · 2022 · Chain-of-Thought Prompting Elicits Reasoning in Large Language Models — Wei et al.；同行评议；CoT 原始论文 https://arxiv.org/abs/2201.11903
- `react-2022` · paper · 2022 · ReAct: Synergizing Reasoning and Acting in Language Models — Yao et al.；同行评议；推理与行动交替 https://arxiv.org/abs/2210.03629
- `faith-fate-2023` · paper · 2023 · Faith and Fate: Limits of Transformers on Compositionality — Nouha Dziri et al.；同行评议（NeurIPS 2023）；组合推理的系统性局限 https://arxiv.org/abs/2305.18654
- `self-correction-survey-2024` · survey · 2024 · When Can LLMs Actually Correct Their Own Mistakes? A Critical Survey of Self-Correction of LLMs — Ryo Kamoi, Yusen Zhang, Nan Zhang et al.；同行评议综述（TACL 2024）；系统梳理 LLM 自我修正的效果、条件与评测缺陷 https://arxiv.org/abs/2406.01297v3
- `agentic-reasoning-2025` · paper · 2025 · Agentic Reasoning: A Streamlined Framework for Enhancing LLM Reasoning with Agentic Tools — Junde Wu, Jiayuan Zhu, Yuyuan Liu et al.；同行评议（ACL 2025）；用搜索、代码、记忆等 agentic tools 增强 LLM 推理 https://arxiv.org/abs/2502.04644v2
- `illusion-thinking-2025` · paper · 2025 · The Illusion of Thinking: Understanding the Strengths and Limitations of Reasoning Models via the Lens of Problem Complexity — Parshin Shojaee et al.；预印本；推理模型复杂度边界（方法论存在争议） https://arxiv.org/abs/2506.06941
- `illusion-comment-2025` · paper · 2025 · Comment on The Illusion of Thinking: Understanding the Strengths and Limitations of Reasoning Models via the Lens of Problem Complexity — A. Lawsen；预印本评论；对 The Illusion of Thinking 的实验设计与复杂度结论提出质疑 https://arxiv.org/abs/2506.09250v2

单元绑定来源：
- `agentic-rag-survey-2025` · survey · 2025 · Agentic Retrieval-Augmented Generation: A Survey on Agentic RAG — Singh et al.；综述；Agentic RAG 分类与设计 https://arxiv.org/abs/2501.09136
- `agentic-reasoning-2025` · paper · 2025 · Agentic Reasoning: A Streamlined Framework for Enhancing LLM Reasoning with Agentic Tools — Junde Wu, Jiayuan Zhu, Yuyuan Liu et al.；同行评议（ACL 2025）；用搜索、代码、记忆等 agentic tools 增强 LLM 推理 https://arxiv.org/abs/2502.04644v2
- `cot-2022` · paper · 2022 · Chain-of-Thought Prompting Elicits Reasoning in Large Language Models — Wei et al.；同行评议；CoT 原始论文 https://arxiv.org/abs/2201.11903
- `criticgpt-2024` · paper · 2024 · LLM Critics Help Catch LLM Bugs — Nat McAleese et al.；预印本；LLM Critic 发现代码缺陷 https://arxiv.org/abs/2407.00215
- `deepseek-r1-2025` · paper · 2025 · DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning — DeepSeek-AI；技术报告/预印本；大规模 RLVR 推理训练 https://arxiv.org/abs/2501.12948
- `faith-fate-2023` · paper · 2023 · Faith and Fate: Limits of Transformers on Compositionality — Nouha Dziri et al.；同行评议（NeurIPS 2023）；组合推理的系统性局限 https://arxiv.org/abs/2305.18654
- `gsm-symbolic-2024` · paper · 2024 · GSM-Symbolic: Understanding the Limitations of Mathematical Reasoning in Large Language Models — Mirzadeh et al.；同行评议；模板化变体与无关子句降低准确率，质疑形式推理 https://arxiv.org/abs/2410.05229
- `illusion-comment-2025` · paper · 2025 · Comment on The Illusion of Thinking: Understanding the Strengths and Limitations of Reasoning Models via the Lens of Problem Complexity — A. Lawsen；预印本评论；对 The Illusion of Thinking 的实验设计与复杂度结论提出质疑 https://arxiv.org/abs/2506.09250v2
- `illusion-thinking-2025` · paper · 2025 · The Illusion of Thinking: Understanding the Strengths and Limitations of Reasoning Models via the Lens of Problem Complexity — Parshin Shojaee et al.；预印本；推理模型复杂度边界（方法论存在争议） https://arxiv.org/abs/2506.06941
- `longcot-survey-2025` · survey · 2025 · Towards Reasoning Era: A Survey of Long Chain-of-Thought for Reasoning Large Language Models — Chen et al.；综述；长 CoT 的特征、训练范式、测试时扩展与开放问题 https://arxiv.org/abs/2503.09567
- `re-tool-2025` · paper · 2025 · ReTool: Reinforcement Learning for Strategic Tool Use in LLMs — Jiazhan Feng et al.；预印本；代码执行工具的战略性使用 https://arxiv.org/abs/2504.11536
- `react-2022` · paper · 2022 · ReAct: Synergizing Reasoning and Acting in Language Models — Yao et al.；同行评议；推理与行动交替 https://arxiv.org/abs/2210.03629
- `reasoning-faithful-2025` · paper · 2025 · Reasoning Models Don't Always Say What They Think — Chen et al.；预印本；推理模型利用提示线索时 CoT 往往不提及该线索 https://arxiv.org/abs/2505.05410
- `reflexion-2023` · paper · 2023 · Reflexion: Language Agents with Verbal Reinforcement Learning — Shinn et al.；同行评议；语言化反思记忆 https://arxiv.org/abs/2303.11366
- `search-r1-2025` · paper · 2025 · Search-R1: Training LLMs to Reason and Leverage Search Engines with Reinforcement Learning — Jin et al.；同行评议（COLM 2025）；RL 训练搜索交互策略 https://arxiv.org/abs/2503.09516
- `self-ask-2022` · paper · 2022 · Measuring and Narrowing the Compositionality Gap in Language Models — Press et al.；同行评议；Self-Ask 分解提示 https://arxiv.org/abs/2210.03350
- `self-correction-survey-2024` · survey · 2024 · When Can LLMs Actually Correct Their Own Mistakes? A Critical Survey of Self-Correction of LLMs — Ryo Kamoi, Yusen Zhang, Nan Zhang et al.；同行评议综述（TACL 2024）；系统梳理 LLM 自我修正的效果、条件与评测缺陷 https://arxiv.org/abs/2406.01297v3
- `toolformer-2023` · paper · 2023 · Toolformer: Language Models Can Teach Themselves to Use Tools — Timo Schick et al.；同行评议（NeurIPS 2023）；自监督工具调用学习 https://arxiv.org/abs/2302.04761
- `turpin-2023-unfaithful` · paper · 2023 · Language Models Don't Always Say What They Think: Unfaithful Explanations in Chain-of-Thought Prompting — Turpin et al.；同行评议；偏差线索改变答案时 CoT 不揭示真实原因 https://arxiv.org/abs/2305.04388

## 技术演进上下文

- 阶段「技术突破」：预训练 LLM 提供了通用语言理解与推理接口，ReAct 把推理与工具行动交错，Self-Ask 与思维链显著改善多步问题；模型开始充当无需专门训练的推理内核，Agent 进入自然语言驱动阶段。（局限：LLM 推理存在组合性、忠实性与幻觉缺陷，错误会沿轨迹传播。）
- 阶段「方法分化」：之后出现多条并行路线：提示式推理（CoT、Self-Ask、ToT）、推理-行动交错（ReAct、Reflexion）、记忆与检索增强（Generative Agents、MemGPT），以及符号规划与 LLM 结合（LLM+P、HTN），它们对“谁负责规划”给出不同答案。（局限：各路线工具与接口不统一，难以比较，且都受上下文与评估限制。）
- 阶段「当前主流」：当前主流把 LLM Agent 描述为 profile、memory、planning、action 四模块与感知-规划-行动-反思循环：ReAct 式轨迹、结构化工具调用、外部记忆与验证器成为系统标配，CoALA 提供统一认知架构语言。（局限：主流实现仍依赖提示与工程拼接，缺少端到端可靠性与理论保证。）

## 岗位路径出现位置

- Agent 应用工程师（`agent-app`）：核心阶段 · Agent 概念与基础范式
- Agent Harness 工程师（`agent-harness`）：进阶 · 反思、搜索与决策理论
- 具身智能算法工程师（`embodied`）：先修知识

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

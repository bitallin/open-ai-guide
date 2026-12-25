# 写作简报 · Agentic RAG

- 主题 ID：`app.rag.agentic`
- 所属方向：`app.rag` · 信息检索与 RAG
- 主题页文件：`src/content/handbook/apps/rag/agentic.md`
- 单元目录：`src/content/handbook/apps/rag/agentic/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：app.prompt.workflow, app.rag.arch
- 相关主题：agt.found.llm, app.rag.eval
- 方向调研笔记：`docs/apps-theory/research/app.rag.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

Agentic RAG 让模型自主决定是否检索、检索什么、如何分解问题与迭代改进；从 ReAct、IRCoT 到强化学习搜索策略，核心是检索动作与推理控制的耦合。

## 本模块知识单元（按顺序写独立文件）

### 1. 推理-检索循环与工具调用（`app.rag.agentic.loop`）
- 文件：`src/content/handbook/apps/rag/agentic/loop.md`
- order：1
- 摘要：Agentic RAG 把检索视为可调用的动作，模型在推理过程中交替发出查询、读取结果并决定下一步，形成闭环。
- 必须覆盖的要点：
  - ReAct 交替生成思考与行动，检索结果作为观察更新后续推理
  - 相比一次性检索，循环可按证据缺口生成新查询与子问题
  - 需要最大步数、重复查询检测与预算控制，防止循环
  - 工具描述、结果截断与引用格式影响循环稳定性
- 绑定来源 ID：react-2022、agentic-rag-survey-2025

### 2. 多跳分解与迭代检索（`app.rag.agentic.multihop`）
- 文件：`src/content/handbook/apps/rag/agentic/multihop.md`
- order：2
- 摘要：多跳问题需要跨文档桥接实体，IRCoT 等方法用中间推理步骤生成下一跳查询，逐步积累证据。
- 必须覆盖的要点：
  - IRCoT 用链式思考的中间句指导检索，再用检索内容扩展推理
  - 多跳查询可基于已发现实体与缺失槽位动态构造
  - 迭代检索需合并去重证据，并跟踪每条事实的来源
  - 单跳检索器在多跳基准上召回不足，需专门训练或规划
  - 多跳问题需分解子问题、跨轮维护证据与实体；错误子问题会级联污染后续检索
- 绑定来源 ID：ircot-2022、multihop-rag-2024、deepresearcher-2025

### 3. 搜索策略学习与强化学习（`app.rag.agentic.learning`）
- 文件：`src/content/handbook/apps/rag/agentic/learning.md`
- order：3
- 摘要：将检索决策纳入训练目标，用强化学习或过程监督教会模型何时搜索、如何构造查询与何时停止。
- 必须覆盖的要点：
  - Search-R1 用结果奖励训练模型在推理中调用搜索引擎
  - Search-o1 让推理模型按需触发搜索并管理检索文档
  - 奖励需区分答案正确、检索有效与步数成本，防止过度搜索
  - 训练环境依赖可复现的搜索引擎与防作弊的检索缓存
  - RL 训练搜索策略（Search-R1、R1-Searcher、DeepResearcher）将检索决策内化到策略，依赖可验证奖励与稳定环境
- 绑定来源 ID：search-r1-2025、search-o1-2025、r1-searcher-2025、deepresearcher-2025

### 4. 多代理与检索编排（`app.rag.agentic.orchestration`）
- 文件：`src/content/handbook/apps/rag/agentic/orchestration.md`
- order：4
- 摘要：复杂任务可由多个检索代理或角色分工：查询规划、检索、阅读、综合与批评各司其职，由编排器协调证据流。
- 必须覆盖的要点：
  - 规划器分解任务，检索代理选择源与查询，综合器整合证据
  - 子代理可并行处理独立子问题，但需处理重复、冲突与上下文膨胀
  - 共享状态与证据账本比自由对话更利于可追溯
  - 多代理增加延迟与调试难度，应按任务复杂度启用
- 绑定来源 ID：agentic-rag-survey-2025、anthropic-agents-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `agentic-rag-survey-2025` · survey · 2025 · Agentic Retrieval-Augmented Generation: A Survey on Agentic RAG — Singh et al.；综述；Agentic RAG 分类与设计 https://arxiv.org/abs/2501.09136
- `react-2022` · paper · 2022 · ReAct: Synergizing Reasoning and Acting in Language Models — Yao et al.；同行评议；推理与行动交替 https://arxiv.org/abs/2210.03629
- `ircot-2022` · paper · 2022 · Interleaving Retrieval with Chain-of-Thought Reasoning for Knowledge-Intensive Multi-Step Questions — Trivedi et al.；同行评议；IRCoT 交替检索与推理 https://arxiv.org/abs/2212.10509
- `r1-searcher-2025` · paper · 2025 · R1-Searcher: Incentivizing the Search Capability in LLMs via Reinforcement Learning — Huatong Song, Jinhao Jiang, Yingqian Min et al.；预印本；RL 激励搜索 https://arxiv.org/abs/2503.05592v2
- `deepresearcher-2025` · paper · 2025 · DeepResearcher: Scaling Deep Research via Reinforcement Learning in Real-world Environments — Yuxiang Zheng, Dayuan Fu, Xiangkun Hu et al.；同行评议（EMNLP 2025；arXiv 2025）；真实环境 RL 深度研究 https://arxiv.org/abs/2504.03160v4

单元绑定来源：
- `agentic-rag-survey-2025` · survey · 2025 · Agentic Retrieval-Augmented Generation: A Survey on Agentic RAG — Singh et al.；综述；Agentic RAG 分类与设计 https://arxiv.org/abs/2501.09136
- `anthropic-agents-2024` · blog · 2024 · Building effective agents — Anthropic；工程博客（一手）；workflow 与 agent 模式区分 https://www.anthropic.com/engineering/building-effective-agents
- `deepresearcher-2025` · paper · 2025 · DeepResearcher: Scaling Deep Research via Reinforcement Learning in Real-world Environments — Yuxiang Zheng, Dayuan Fu, Xiangkun Hu et al.；同行评议（EMNLP 2025；arXiv 2025）；真实环境 RL 深度研究 https://arxiv.org/abs/2504.03160v4
- `ircot-2022` · paper · 2022 · Interleaving Retrieval with Chain-of-Thought Reasoning for Knowledge-Intensive Multi-Step Questions — Trivedi et al.；同行评议；IRCoT 交替检索与推理 https://arxiv.org/abs/2212.10509
- `multihop-rag-2024` · paper · 2024 · MultiHop-RAG: Benchmarking Retrieval-Augmented Generation for Multi-Hop Queries — Tang, Yang；同行评议（COLM 2024）；多跳 RAG 基准 https://arxiv.org/abs/2401.15391
- `r1-searcher-2025` · paper · 2025 · R1-Searcher: Incentivizing the Search Capability in LLMs via Reinforcement Learning — Huatong Song, Jinhao Jiang, Yingqian Min et al.；预印本；RL 激励搜索 https://arxiv.org/abs/2503.05592v2
- `react-2022` · paper · 2022 · ReAct: Synergizing Reasoning and Acting in Language Models — Yao et al.；同行评议；推理与行动交替 https://arxiv.org/abs/2210.03629
- `search-o1-2025` · paper · 2025 · Search-o1: Agentic Search-Enhanced Large Reasoning Models — Li et al.；同行评议（EMNLP 2025；arXiv 2025）；推理模型按需触发搜索 https://arxiv.org/abs/2501.05366
- `search-r1-2025` · paper · 2025 · Search-R1: Training LLMs to Reason and Leverage Search Engines with Reinforcement Learning — Jin et al.；同行评议（COLM 2025）；RL 训练搜索交互策略 https://arxiv.org/abs/2503.09516

## 技术演进上下文

- 阶段「方法分化」：架构分化为模块化可编排 RAG、Agentic RAG（迭代检索、多跳规划、RL 搜索）与 GraphRAG 等结构化路线；生成侧分化出引用、核验与拒答策略，业界也争论长上下文是否会替代 RAG。（局限：自主检索增加不可控步数与成本，图结构维护复杂，长上下文在成本与位置利用上仍受限。）
- 阶段「前沿探索」：前沿包括 Agentic RAG 与强化学习搜索、图/多模态/长文档统一索引、声明级核验与知识冲突裁决、以及权限感知与抗投毒的生产治理；评估走向细粒度诊断和在线闭环。 2024–2026 年的 GraphRAG/LightRAG/HippoRAG 2、ColPali/VisRAG、Agentic RAG 与 RL 搜索、RAGChecker/RAGTruth 评估把检索增强推进到多模态、多跳与可验证引用；Fusion Tax 与 BM25 at Scale 同时提醒混合与稀疏基线必须条件化讨论。（局限：多步检索的错误累积与成本难控，引用忠实性和自动裁判偏置仍缺可信校准。）
- 阶段「开放问题」：该领域仍待回答：固定延迟与成本预算下混合召回与重排的收益边界；模块化 RAG 与 Agentic RAG 在多跳任务上的成功率、步数与成本差异；无人工标注时引用级忠实度评估的一致性；以及权限与删除在多索引和缓存中的传播延迟。 仍需回答：模块化与自主检索的成本-成功率边界、图/多模态索引的维护成本、提示/知识库投毒与缓存隔离的防御下限，以及删除与权限在多层索引中的传播一致性。（局限：这些问题依赖可复现基准与真实的权限、成本数据，现有评测常与线上条件脱节。）

## 岗位路径出现位置

- 强化学习工程师（`rl`）：前沿 · 真实环境与长程智能体
- RAG 与搜索算法工程师（`rag-search`）：核心阶段 · 结构化、多模态与生产治理
- LLM 应用工程师（`llm-app`）：进阶 · 记忆与知识组织
- Agent 应用工程师（`agent-app`）：核心阶段 · 多步任务、RAG 与决策

## 写作要求

严格遵循 `docs/apps-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain apps` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

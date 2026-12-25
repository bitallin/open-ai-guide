# 写作简报 · 任务分解与规划

- 主题 ID：`agt.found.planning`
- 所属方向：`agt.found` · Agent 基础、推理、规划与决策
- 主题页文件：`src/content/handbook/agents/found/planning.md`
- 单元目录：`src/content/handbook/agents/found/planning/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.found.reasoning, fnd.math.discrete
- 相关主题：agt.found.search, agt.harness.patterns
- 方向调研笔记：`docs/agents-theory/research/agt.found.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

规划是把目标拆成可执行步骤并在环境变化中维护计划的过程；本主题覆盖经典符号规划（HTN、PDDL）、LLM 任务分解、Plan-and-Execute、LLM+P 以及规划与执行的接口。

## 本模块知识单元（按顺序写独立文件）

### 1. 经典规划、PDDL 与 HTN（`agt.found.planning.classical`）
- 文件：`src/content/handbook/agents/found/planning/classical.md`
- order：1
- 摘要：经典规划在确定性、完全可观测环境中搜索从初始状态到目标状态的动作序列；PDDL 标准化领域与问题描述，HTN 则把高阶任务递归分解为子任务或基本动作。
- 必须覆盖的要点：
  - PDDL 用谓词、动作前置条件与效果描述状态转移，供规划器求解
  - 前向/后向搜索与启发式函数决定经典规划器效率
  - HTN 从复合任务出发按方法网络分解，适合层次化领域知识
  - 经典规划假设封闭世界与确定效果，真实环境需处理不确定性
  - 经典规划的封闭世界与确定效果假设，与 LLM 规划面对的真实环境存在差距；PDDL/HTN 原始文献待正文核验
- 绑定来源 ID：planbench-2022、planning-survey-2024

### 2. LLM 任务分解（`agt.found.planning.llm-decompose`）
- 文件：`src/content/handbook/agents/found/planning/llm-decompose.md`
- order：2
- 摘要：LLM 借助自然语言知识把模糊目标分解为子目标与步骤；但分解质量依赖提示、领域知识与上下文，且容易出现不可执行或遗漏约束的计划。
- 必须覆盖的要点：
  - 分解粒度需与可执行动作对齐，过粗无法执行、过细则膨胀
  - Plan-and-Solve 等提示模式先制定计划再执行，提升零样本推理
  - 任务分解可与 HTN 结合：LLM 产出高层方法，符号层负责验证
  - PlanBench 显示 LLM 在严格规划与状态变化任务上弱于规划器
  - 2024 综述把 LLM 规划分为任务分解、计划选择、外部模块、反思与记忆五类
- 绑定来源 ID：plan-and-solve-2023、planbench-2022、planning-survey-2024、plan-and-act-2025

### 3. Plan-and-Execute 与 ReWOO 类方法（`agt.found.planning.plan-execute`）
- 文件：`src/content/handbook/agents/found/planning/plan-execute.md`
- order：3
- 摘要：Plan-and-Execute 先让模型生成完整计划，再由执行器逐步调用工具并回填结果；ReWOO 把推理与观测解耦，先产出带变量的计划，减少重复推理与上下文开销。
- 必须覆盖的要点：
  - 先规划再分步执行，执行阶段主要做参数填充与工具调用
  - ReWOO 用计划节点与证据引用把观测结果拼接回最终求解
  - 降低 LLM 调用次数，减少中间观察污染上下文
  - 环境变化时计划易失效，需要重规划信号与失败恢复
  - Plan-and-Act 解耦 planner/executor 并用合成轨迹训练 planner；环境变化需要重规划信号
- 绑定来源 ID：rewoo-2023、plan-and-act-2025、replan-benchmark-2026

### 4. LLM+P 与神经符号规划（`agt.found.planning.llm-p-formal`）
- 文件：`src/content/handbook/agents/found/planning/llm-p-formal.md`
- order：4
- 摘要：LLM+P 把自然语言问题翻译为 PDDL 文件，交由经典规划器求解后再把计划翻译回自然语言；这是一种把符号规划正确性与 LLM 语言理解结合的开环做法。
- 必须覆盖的要点：
  - LLM 负责建模：从自然语言抽取对象、初始状态、目标与域描述
  - 外部规划器求解，保证动作序列可执行性与最优性
  - 适合域可形式化、状态变化可描述的任务
  - 关键瓶颈是生成 PDDL 的语义正确性与领域适配
  - LLM-Modulo 用外部 critic/verifier 迭代检验候选计划，比 LLM+P 的开环翻译更稳健；外部验证器质量是瓶颈
- 绑定来源 ID：llm-p-2023、llm-modulo-2024、planning-survey-2024

### 5. 执行监控、重规划与计划修复（`agt.found.planning.replan`）
- 文件：`src/content/handbook/agents/found/planning/replan.md`
- order：5
- 摘要：计划在真实环境中会因工具失败、观测变化与目标更新而失效；Agent 需在执行中监控进展、判断修复/重规划/放弃，并以验证器或环境反馈约束新计划，避免无限重试与计划漂移。
- 必须覆盖的要点：
  - 执行监控把预期结果与实际观测比对，偏差超过阈值或出现工具错误时触发修复/重规划
  - 计划修复复用原计划结构并只改失败子目标，重规划从当前状态重新搜索，放弃则需显式停止条件与预算
  - LLM-Modulo 用外部 critic/verifier 迭代检验候选计划，Plan-and-Act 通过独立 planner/executor 与合成轨迹训练降低长程规划误差
  - 重规划不是免费：频繁重规划会增加成本与上下文污染，需权衡承诺阈值、计划稳定性与失败恢复率
  - 需记录假设、证据与失败原因，防止错误观测被写入上下文后反复放大
- 绑定来源 ID：plan-and-act-2025、llm-modulo-2024、replan-benchmark-2026、plan-commitment-2026、planning-survey-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `llm-p-2023` · paper · 2023 · LLM+P: Empowering Large Language Models with Optimal Planning Proficiency — Bo Liu et al.；预印本；自然语言→PDDL→经典规划器 https://arxiv.org/abs/2304.11477
- `planbench-2022` · paper · 2022 · PlanBench: An Extensible Benchmark for Evaluating Large Language Models on Planning and Reasoning about Change — Karthik Valmeekam et al.；同行评议（NeurIPS 2023 Datasets）；LLM 规划能力基准 https://arxiv.org/abs/2206.10498
- `plan-and-solve-2023` · paper · 2023 · Plan-and-Solve Prompting: Improving Zero-Shot Chain-of-Thought Reasoning by Large Language Models — Lei Wang et al.；同行评议（ACL 2023）；先计划后求解的零样本提示 https://arxiv.org/abs/2305.04091
- `planning-survey-2024` · survey · 2024 · Understanding the planning of LLM agents: A survey — Xu Huang, Weiwen Liu, Xiaolong Chen et al.；预印本综述；LLM Agent 规划方法分类（分解、计划选择、外部模块、反思、记忆） https://arxiv.org/abs/2402.02716v1
- `llm-modulo-2024` · paper · 2024 · LLMs Can't Plan, But Can Help Planning in LLM-Modulo Frameworks — Subbarao Kambhampati, Karthik Valmeekam, Lin Guan et al.；预印本；LLM 生成候选计划 + 外部 critic/verifier 的 LLM-Modulo 框架 https://arxiv.org/abs/2402.01817v3
- `plan-and-act-2025` · paper · 2025 · Plan-and-Act: Improving Planning of Agents for Long-Horizon Tasks — Lutfi Eren Erdogan, Nicholas Lee, Sehoon Kim et al.；预印本；Planner/Executor 解耦与合成轨迹训练，改进长程 Web Agent 规划 https://arxiv.org/abs/2503.09572v3
- `replan-benchmark-2026` · paper · 2026 · When Tools Fail: Benchmarking Dynamic Replanning and Anomaly Recovery in LLM Agents — Dongsheng Zhu, Xuchen Ma, Yucheng Shen et al.；预印本；工具失败下的动态重规划与异常恢复基准 https://arxiv.org/abs/2606.05806v1
- `plan-commitment-2026` · paper · 2026 · When AI Agents Should Repair, Replan, or Abandon: A Threshold Theory of Plan Commitment — Gaurav Tewari；预印本；Agent 修复/重规划/放弃的阈值理论（计划承诺） https://arxiv.org/abs/2611.19663v1

单元绑定来源：
- `llm-modulo-2024` · paper · 2024 · LLMs Can't Plan, But Can Help Planning in LLM-Modulo Frameworks — Subbarao Kambhampati, Karthik Valmeekam, Lin Guan et al.；预印本；LLM 生成候选计划 + 外部 critic/verifier 的 LLM-Modulo 框架 https://arxiv.org/abs/2402.01817v3
- `llm-p-2023` · paper · 2023 · LLM+P: Empowering Large Language Models with Optimal Planning Proficiency — Bo Liu et al.；预印本；自然语言→PDDL→经典规划器 https://arxiv.org/abs/2304.11477
- `plan-and-act-2025` · paper · 2025 · Plan-and-Act: Improving Planning of Agents for Long-Horizon Tasks — Lutfi Eren Erdogan, Nicholas Lee, Sehoon Kim et al.；预印本；Planner/Executor 解耦与合成轨迹训练，改进长程 Web Agent 规划 https://arxiv.org/abs/2503.09572v3
- `plan-and-solve-2023` · paper · 2023 · Plan-and-Solve Prompting: Improving Zero-Shot Chain-of-Thought Reasoning by Large Language Models — Lei Wang et al.；同行评议（ACL 2023）；先计划后求解的零样本提示 https://arxiv.org/abs/2305.04091
- `plan-commitment-2026` · paper · 2026 · When AI Agents Should Repair, Replan, or Abandon: A Threshold Theory of Plan Commitment — Gaurav Tewari；预印本；Agent 修复/重规划/放弃的阈值理论（计划承诺） https://arxiv.org/abs/2611.19663v1
- `planbench-2022` · paper · 2022 · PlanBench: An Extensible Benchmark for Evaluating Large Language Models on Planning and Reasoning about Change — Karthik Valmeekam et al.；同行评议（NeurIPS 2023 Datasets）；LLM 规划能力基准 https://arxiv.org/abs/2206.10498
- `planning-survey-2024` · survey · 2024 · Understanding the planning of LLM agents: A survey — Xu Huang, Weiwen Liu, Xiaolong Chen et al.；预印本综述；LLM Agent 规划方法分类（分解、计划选择、外部模块、反思、记忆） https://arxiv.org/abs/2402.02716v1
- `replan-benchmark-2026` · paper · 2026 · When Tools Fail: Benchmarking Dynamic Replanning and Anomaly Recovery in LLM Agents — Dongsheng Zhu, Xuchen Ma, Yucheng Shen et al.；预印本；工具失败下的动态重规划与异常恢复基准 https://arxiv.org/abs/2606.05806v1
- `rewoo-2023` · paper · 2023 · ReWOO: Decoupling Reasoning from Observations for Efficient Augmented Language Models — Binfeng Xu et al.；预印本；计划与观测解耦的推理-执行框架 https://arxiv.org/abs/2305.18323

## 技术演进上下文

- 阶段「早期方法」：早期方法走符号规划与反应式两条路：STRIPS、PDDL 与 HTN 用搜索和分层分解生成计划，Brooks 包容架构与规则系统用快速条件-动作响应环境；BDI 系统尝试把承诺与重规划结合。（局限：符号方法在开放环境中脆弱且难扩展，反应式方法缺乏长期目标与反思。）
- 阶段「核心瓶颈」：传统 Agent 的瓶颈在于知识表示与规划搜索的规模，以及强化学习对样本与奖励的依赖；环境开放、目标模糊、多步策略难以手工定义，导致系统在真实任务中难以泛化。（局限：RL Agent 样本效率低，奖励设计与可解释性同样困难。）
- 阶段「技术突破」：预训练 LLM 提供了通用语言理解与推理接口，ReAct 把推理与工具行动交错，Self-Ask 与思维链显著改善多步问题；模型开始充当无需专门训练的推理内核，Agent 进入自然语言驱动阶段。（局限：LLM 推理存在组合性、忠实性与幻觉缺陷，错误会沿轨迹传播。）
- 阶段「方法分化」：之后出现多条并行路线：提示式推理（CoT、Self-Ask、ToT）、推理-行动交错（ReAct、Reflexion）、记忆与检索增强（Generative Agents、MemGPT），以及符号规划与 LLM 结合（LLM+P、HTN），它们对“谁负责规划”给出不同答案。（局限：各路线工具与接口不统一，难以比较，且都受上下文与评估限制。）

## 岗位路径出现位置

- 强化学习工程师（`rl`）：前沿 · 真实环境与长程智能体
- 多模态算法工程师（`multimodal`）：进阶 · 具身与世界模型基础
- Agent 应用工程师（`agent-app`）：核心阶段 · 规划、记忆与工具调用
- Agent Harness 工程师（`agent-harness`）：核心阶段 · Agent 循环与工具契约
- 具身智能算法工程师（`embodied`）：核心阶段 · 决策、规划与策略学习

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

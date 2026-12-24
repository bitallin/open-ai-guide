# 写作简报 · 采样、搜索与自洽

- 主题 ID：`core.reasoning.search`
- 所属方向：`core.reasoning` · 推理能力与 Test-Time Scaling
- 主题页文件：`src/content/handbook/core/reasoning/search.md`
- 单元目录：`src/content/handbook/core/reasoning/search/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.reasoning.cot, fnd.math.probability
- 相关主题：core.reasoning.tts, core.reasoning.verifier, agt.found.search, core.reasoning.supervision
- 方向调研笔记：`docs/core-theory/research/core.reasoning.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

既然单条思维链易出错，就可以采样多条路径并聚合：自洽性用多数投票选出最一致答案，树搜索引入状态评估与回溯，Best-of-N 用验证器重排。核心问题是覆盖（找到正确解）与选择（识别正确解）之间的分离，以及搜索预算如何分配。

## 本模块知识单元（按顺序写独立文件）

### 1. 自洽性采样与多数投票（`core.reasoning.search.self-consistency`）
- 文件：`src/content/handbook/core/reasoning/search/self-consistency.md`
- order：1
- 摘要：Self-Consistency 对同一问题以非零温度采样多条 CoT 路径，对最终答案做边缘化多数投票。它假设不同推理路径更可能汇聚到正确解，用采样多样性替代单一贪婪解码。
- 必须覆盖的要点：
  - 标准形式是采样 k 条完整推理链，对抽取的答案做 maj@k 投票
  - 在算术与常识推理上稳定优于单条 CoT，且与模型规模正相关
  - 权重投票、归一化答案与答案聚类方式会显著影响收益
  - 少数情况下多数路径共同错误，投票无法弥补系统性先验偏差
- 绑定来源 ID：wang-2022-sc

### 2. 思维树与前瞻搜索（`core.reasoning.search.tree`）
- 文件：`src/content/handbook/core/reasoning/search/tree.md`
- order：2
- 摘要：Tree of Thoughts 把线性思考扩展为树：在每一步生成多个候选思维，由价值函数评估状态并选择扩展或回溯，从而支持全局规划与“先探索再定稿”的搜索式推理。
- 必须覆盖的要点：
  - 将问题状态表示为中间思维序列，节点可被评估、剪枝与回溯
  - 使用 BFS 或 DFS 调度，配合值评估提示或投票评估选最优分支
  - 在 24 点游戏与创意写作等需要试错的任务上明显优于线性 CoT
  - 计算成本随分支因子与深度增长，依赖自评估质量，难以直接扩展到开放数学题
- 绑定来源 ID：tot-2023

### 3. Best-of-N 与验证器重排序（`core.reasoning.search.best-of-n`）
- 文件：`src/content/handbook/core/reasoning/search/best-of-n.md`
- order：3
- 摘要：Best-of-N 先生成 N 个候选解，再用验证器或奖励模型打分选最高分；它把“生成器”和“选择器”解耦，是测试时扩展最直接的形态，也暴露出验证器校准与分布外泛化问题。
- 必须覆盖的要点：
  - 候选来自温度采样或束搜索，选择器可以是 ORM、PRM 或过程奖励
  - Cobbe 等人的验证器在 GSM8K 上用 N 路采样与重排显著提升覆盖率
  - 当 N 增大时，分布内高置信错误会被奖励模型放大，出现选择瓶颈
  - 训练验证器需与生成策略分布匹配，否则重排收益随 N 饱和甚至下降
- 绑定来源 ID：cobbe-2021-verifier

### 4. 搜索预算与计算最优分配（`core.reasoning.search.budget`）
- 文件：`src/content/handbook/core/reasoning/search/budget.md`
- order：4
- 摘要：搜索不是免费午餐：并行采样条数、步级分支、验证器调用次数共享固定 compute 预算。Snell 等人表明不同难度题目应选择不同扩展轴，按题目难度自适应分配可优于单纯扩大模型。
- 必须覆盖的要点：
  - 固定推理预算下，顺序延长单链与并行采样 N 条存在明确权衡
  - 简单题更多靠顺序修订，难题更多靠并行搜索与验证器选择
  - 按题目难度预测最优分配策略（compute-optimal scaling）可提升单位算力收益
  - 过程奖励引导的步级搜索比只看最终答案的重排更省预算但实现更复杂
- 绑定来源 ID：snell-2024-tts

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `wang-2022-sc` · paper · 2022 · Self-Consistency Improves Chain of Thought Reasoning in Language Models — Wang et al.；同行评议；自洽性采样与边缘化投票 https://arxiv.org/abs/2203.11171
- `tot-2023` · paper · 2023 · Tree of Thoughts: Deliberate Problem Solving with Large Language Models — Yao et al.；同行评议；思维树搜索式推理 https://arxiv.org/abs/2305.10601
- `cobbe-2021-verifier` · paper · 2021 · Training Verifiers to Solve Math Word Problems — Cobbe et al.；预印本；提出 GSM8K 与结果验证器（ORM）及 Best-of-N 重排序 https://arxiv.org/abs/2110.14168

单元绑定来源：
- `cobbe-2021-verifier` · paper · 2021 · Training Verifiers to Solve Math Word Problems — Cobbe et al.；预印本；提出 GSM8K 与结果验证器（ORM）及 Best-of-N 重排序 https://arxiv.org/abs/2110.14168
- `snell-2024-tts` · paper · 2024 · Scaling LLM Test-Time Compute Optimally can be More Effective than Scaling Model Parameters — Snell et al.；同行评议；推理时 compute 的两种轴与 compute-optimal 分配 https://arxiv.org/abs/2408.03314
- `tot-2023` · paper · 2023 · Tree of Thoughts: Deliberate Problem Solving with Large Language Models — Yao et al.；同行评议；思维树搜索式推理 https://arxiv.org/abs/2305.10601
- `wang-2022-sc` · paper · 2022 · Self-Consistency Improves Chain of Thought Reasoning in Language Models — Wang et al.；同行评议；自洽性采样与边缘化投票 https://arxiv.org/abs/2203.11171

## 技术演进上下文

- 阶段「理论基础」：语言模型按 token 条件概率分解序列，生成长度为推理提供额外前向计算；从概率角度，多次采样可近似边缘化潜在推理路径，验证器可视为对候选解的条件概率估计，强化学习则把推理过程视为带终局奖励的序列决策。（局限：理论只说明“可能”，未给出采样、验证与长度之间的最优预算分配，也难以刻画推理文本与内部计算的因果对应。）
- 阶段「早期方法」：Wei 等人的少样本 CoT 与 Kojima 等人的零样本触发提示让模型显式写出推理步骤；Self-Consistency 通过多链投票提升准确率，ToT 引入树搜索，PoT/PAL 与 ReAct 开始把计算与工具执行外包给外部系统。（局限：这些方法仍依赖提示与手工流程，收益随任务与模型规模波动，错误链会级联且缺少可靠的步骤级信号。）
- 阶段「核心瓶颈」：单条 CoT 的中间错误无法定位，结果监督只在最终答案上给稀疏奖励；自我修正缺少外部反馈而难以奏效；并行采样的 pass@k 覆盖提升无法自动转化为 maj@k 准确率，人类步骤标注又昂贵又难扩展。（局限：验证器可靠性、过程标注成本与选择瓶颈限制了测试时计算的收益，模型还会用表面格式投机奖励。）
- 阶段「方法分化」：路线一沿提示与搜索扩展，用 CoT、自洽性、ToT、验证器重排提升现成模型；路线二用 RLVR 与长 CoT 训练改变模型能力本身。监督上分化为过程奖励 PRM 与结果奖励 ORM，测试时扩展分化为并行采样与顺序长思考。（局限：路线各有适用域：提示式受基座能力上限约束，RL 式依赖可验证奖励，PRM 泛化弱、ORM 选择差。）

## 岗位路径出现位置

- 强化学习工程师（`rl`）：核心阶段 · Agentic RL 与训练系统
- 大模型算法研究员（`researcher`）：前沿 · 推理、搜索与泛化
- 多模态算法工程师（`multimodal`）：前沿 · 实时交互与视觉推理
- 推理优化工程师（`inference`）：前沿 · 推理时计算的调度
- RAG 与搜索算法工程师（`rag-search`）：前沿 · Agentic 检索与证据
- Agent 应用工程师（`agent-app`）：先修知识

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

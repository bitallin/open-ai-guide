# 写作简报 · 推理提示与反思

- 主题 ID：`app.prompt.reasoning`
- 所属方向：`app.prompt` · Prompt Engineering 与 Context Engineering
- 主题页文件：`src/content/handbook/apps/prompt/reasoning.md`
- 单元目录：`src/content/handbook/apps/prompt/reasoning/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：app.prompt.basics
- 相关主题：core.reasoning.cot, app.prompt.workflow
- 方向调研笔记：`docs/apps-theory/research/app.prompt.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

推理提示通过显式中间步骤、任务分解与自我检查提升多步任务表现；同时带来延迟、幻觉链与不可信解释等代价，需与模型内建推理、验证器配合使用。

## 本模块知识单元（按顺序写独立文件）

### 1. 思维链与零样本触发（`app.prompt.reasoning.cot`）
- 文件：`src/content/handbook/apps/prompt/reasoning/cot.md`
- order：1
- 摘要：CoT 用带推理过程的少样本示例或“Let's think step by step”触发中间步骤，把复杂问题分解为可追踪的子判断。
- 必须覆盖的要点：
  - Wei et al. 的 few-shot CoT 在算术、常识与符号推理上随参数规模涌现
  - 零样本 CoT 仅凭触发短语激活循序推理，无需人工编写步骤示例
  - 中间步骤占用输出 token 并可能合理化错误答案，忠实性需要单独评测
  - 对简单抽取或格式转换任务，CoT 只增加成本并可能引入无关假设
  - RL 内化的推理模型（如 DeepSeek-R1）会自行生成长思考，显式 CoT 提示收益变小，且思维链未必忠实反映内部计算
- 绑定来源 ID：cot-2022、kojima-2022-zcot、deepseek-r1-2025、cot-faithfulness-2025、s1-2025、prompt-report-2024

### 2. 问题分解与 self-ask（`app.prompt.reasoning.decompose`）
- 文件：`src/content/handbook/apps/prompt/reasoning/decompose.md`
- order：2
- 摘要：分解提示把多跳问题拆成子问题序列，并可显式询问是否需要追问；least-to-most 则按难度递增安排可复用的子任务。
- 必须覆盖的要点：
  - self-ask 先生成子问题再逐条作答，适合需要桥接实体的组合性问题
  - least-to-most 先分解再顺序求解，后一子问题可复用前一步结论
  - 分解粒度需与工具和检索能力对齐，避免生成无法验证的中间假设
  - 分解链会放大单步错误，需要子问题答案校验或回退策略
  - 分解子问题适合多跳检索与复杂计算，但每步子问题需可验证或由检索、工具闭环校验，否则误差沿链放大
- 绑定来源 ID：self-ask-2022、least-to-most-2022、prompt-report-2024

### 3. 多样本、树搜索与程序辅助（`app.prompt.reasoning.search`）
- 文件：`src/content/handbook/apps/prompt/reasoning/search.md`
- order：3
- 摘要：推理不止线性草稿：自洽投票、思维树与程序执行把单次采样扩展为搜索或可执行推导，以更多计算换取正确率。
- 必须覆盖的要点：
  - Self-Consistency 对多条推理路径多数投票，边际收益随采样数递减
  - Tree of Thoughts 将状态展开为可回溯分支，需要评估器给中间状态打分
  - PAL 等程序辅助方法把计算与逻辑交给解释器，模型只生成可执行步骤
  - 搜索类方法显著抬高 token 与延迟，需按任务价值设置预算上限
  - 并行采样与测试时预算控制（如 s1 的 budget forcing）用更多推理计算换准确率，边际收益随任务与采样数递减
- 绑定来源 ID：wang-2022-sc、tot-2023、s1-2025、prompt-report-2024

### 4. 自我反思与迭代修正（`app.prompt.reasoning.reflection`）
- 文件：`src/content/handbook/apps/prompt/reasoning/reflection.md`
- order：4
- 摘要：反思提示让模型审阅自身输出、接收反馈并重写，适用于代码、写作与多轮工具任务，但自我评估的可靠性有限。
- 必须覆盖的要点：
  - Self-Refine 以生成-批评-修改的单模型循环提升可读性与约束遵循
  - Reflexion 把失败轨迹转成语言化经验存入记忆，供下一次尝试调用
  - 反思需外部信号（测试、检索、规则）校准，纯自评易出现确认偏误
  - 反思轮次设停止条件与预算，防止无限自我修改或收益递减
  - 缺少外部反馈时模型难以可靠纠正自身推理错误，自我反思需要测试、检索、验证器或人工反馈锚定
- 绑定来源 ID：self-refine-2023、reflexion-2023、self-correct-limits-2023、prompt-report-2024、agent-as-judge

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `cot-2022` · paper · 2022 · Chain-of-Thought Prompting Elicits Reasoning in Large Language Models — Wei et al.；同行评议；CoT 原始论文 https://arxiv.org/abs/2201.11903
- `kojima-2022-zcot` · paper · 2022 · Large Language Models are Zero-Shot Reasoners — Kojima et al.；同行评议；提出零样本 CoT 与“Let's think step by step”触发提示 https://arxiv.org/abs/2205.11916
- `self-refine-2023` · paper · 2023 · Self-Refine: Iterative Refinement with Self-Feedback — Madaan et al.；同行评议；生成-批评-修改循环 https://arxiv.org/abs/2303.17651
- `deepseek-r1-2025` · paper · 2025 · DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning — DeepSeek-AI；技术报告/预印本；大规模 RLVR 推理训练 https://arxiv.org/abs/2501.12948
- `s1-2025` · paper · 2025 · s1: Simple test-time scaling — Muennighoff et al.；预印本；1000 条精选样本与 budget forcing 强行延长思考 https://arxiv.org/abs/2501.19393
- `cot-faithfulness-2025` · paper · 2025 · Reasoning Models Don't Always Say What They Think — Yanda Chen, Joe Benton, Ansh Radhakrishnan et al.；预印本；推理模型思维链忠实性 https://arxiv.org/abs/2505.05410v1
- `prompt-report-2024` · survey · 2024 · The Prompt Report: A Systematic Survey of Prompt Engineering Techniques — Schulhoff et al.；综述；提示技术系统分类 https://arxiv.org/abs/2406.06608

单元绑定来源：
- `agent-as-judge` · paper · 2024 · Agent-as-a-Judge: Evaluate Agents with Agents — Mingchen Zhuge, Changsheng Zhao, Dylan Ashley et al.；预印本；用智能体检查中间步骤与最终产物 https://arxiv.org/abs/2410.10934
- `cot-2022` · paper · 2022 · Chain-of-Thought Prompting Elicits Reasoning in Large Language Models — Wei et al.；同行评议；CoT 原始论文 https://arxiv.org/abs/2201.11903
- `cot-faithfulness-2025` · paper · 2025 · Reasoning Models Don't Always Say What They Think — Yanda Chen, Joe Benton, Ansh Radhakrishnan et al.；预印本；推理模型思维链忠实性 https://arxiv.org/abs/2505.05410v1
- `deepseek-r1-2025` · paper · 2025 · DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning — DeepSeek-AI；技术报告/预印本；大规模 RLVR 推理训练 https://arxiv.org/abs/2501.12948
- `kojima-2022-zcot` · paper · 2022 · Large Language Models are Zero-Shot Reasoners — Kojima et al.；同行评议；提出零样本 CoT 与“Let's think step by step”触发提示 https://arxiv.org/abs/2205.11916
- `least-to-most-2022` · paper · 2022 · Least-to-Most Prompting Enables Complex Reasoning in Large Language Models — Zhou et al.；同行评议；由易到难分解提示 https://arxiv.org/abs/2205.10625
- `prompt-report-2024` · survey · 2024 · The Prompt Report: A Systematic Survey of Prompt Engineering Techniques — Schulhoff et al.；综述；提示技术系统分类 https://arxiv.org/abs/2406.06608
- `reflexion-2023` · paper · 2023 · Reflexion: Language Agents with Verbal Reinforcement Learning — Shinn et al.；同行评议；语言化反思记忆 https://arxiv.org/abs/2303.11366
- `s1-2025` · paper · 2025 · s1: Simple test-time scaling — Muennighoff et al.；预印本；1000 条精选样本与 budget forcing 强行延长思考 https://arxiv.org/abs/2501.19393
- `self-ask-2022` · paper · 2022 · Measuring and Narrowing the Compositionality Gap in Language Models — Press et al.；同行评议；Self-Ask 分解提示 https://arxiv.org/abs/2210.03350
- `self-correct-limits-2023` · paper · 2023 · Large Language Models Cannot Self-Correct Reasoning Yet — Huang et al.；同行评议；无外部反馈时内在自我修正难以提升推理 https://arxiv.org/abs/2310.01798
- `self-refine-2023` · paper · 2023 · Self-Refine: Iterative Refinement with Self-Feedback — Madaan et al.；同行评议；生成-批评-修改循环 https://arxiv.org/abs/2303.17651
- `tot-2023` · paper · 2023 · Tree of Thoughts: Deliberate Problem Solving with Large Language Models — Yao et al.；同行评议；思维树搜索式推理 https://arxiv.org/abs/2305.10601
- `wang-2022-sc` · paper · 2022 · Self-Consistency Improves Chain of Thought Reasoning in Language Models — Wang et al.；同行评议；自洽性采样与边缘化投票 https://arxiv.org/abs/2203.11171

## 技术演进上下文

- 阶段「早期方法」：少样本提示、角色设定与思维链成为主流：CoT 用推理示例激发多步推导，Self-Consistency 以多样本投票提升正确率，Self-Ask 与 Least-to-Most 把组合问题拆成子问题。（局限：人工模板覆盖不了长尾任务，推理链增加 token 与延迟，并可能为错误答案编造看似合理的步骤。）

## 岗位路径出现位置

- LLM 应用工程师（`llm-app`）：核心阶段 · 提示、调用与结构化输出

## 写作要求

严格遵循 `docs/apps-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain apps` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

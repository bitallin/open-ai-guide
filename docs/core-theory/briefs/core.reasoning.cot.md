# 写作简报 · 思维链与提示式推理

- 主题 ID：`core.reasoning.cot`
- 所属方向：`core.reasoning` · 推理能力与 Test-Time Scaling
- 主题页文件：`src/content/handbook/core/reasoning/cot.md`
- 单元目录：`src/content/handbook/core/reasoning/cot/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.pretrain.objective, core.posttrain.sft
- 相关主题：core.reasoning.search, core.reasoning.limits, app.prompt.reasoning, agt.found.reasoning
- 方向调研笔记：`docs/core-theory/research/core.reasoning.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

思维链（Chain-of-Thought）让模型在给出答案前显式生成中间步骤，是提示式推理的起点。它包含少样本示范与零样本触发两条路径，并衍生出分解、计划等结构化提示；其收益依赖模型规模与任务性质，同时带来 token 成本与“推理是否真实”的质疑。

## 本模块知识单元（按顺序写独立文件）

### 1. 少样本思维链与规模涌现（`core.reasoning.cot.few-shot`）
- 文件：`src/content/handbook/core/reasoning/cot/few-shot.md`
- order：1
- 摘要：Wei 等人在 2022 年提出用若干含中间步骤的示范引导模型逐步推理，在 GSM8K 等算术、常识与符号任务上显著超越直接问答，并发现该能力主要在大模型上涌现。
- 必须覆盖的要点：
  - 示范由“问题 + 推理过程 + 答案”三元组构成，模型模仿的是解题轨迹而非答案格式
  - 收益随参数规模非线性放大：小模型生成错误链反而可能拉低准确率
  - 在 GSM8K 上 PaLM 540B 配合 8 条 CoT 示范把准确率提升到约 57% 的新高
  - 中间步骤提供额外前向计算，把“单步映射”问题改写为多步可分解任务
- 绑定来源 ID：cot-2022

### 2. 零样本思维链与触发提示（`core.reasoning.cot.zero-shot`）
- 文件：`src/content/handbook/core/reasoning/cot/zero-shot.md`
- order：2
- 摘要：Kojima 等人发现无需示范，只要在题后附加“Let's think step by step”等触发语即可生成推理过程；先写理由再抽答案的两阶段解码使它成为低成本基线。
- 必须覆盖的要点：
  - 核心是触发语而非示例，说明指令微调后的模型已内隐具备逐步输出能力
  - 典型两阶段流程：先生成理由，再以“The answer is”抽取最终答案
  - 在 GSM8K 上零样本 CoT 相对标准零样本提示带来数量级提升，接近部分少样本方法
  - 触发语措辞与温度会影响结果，表现不如图示稳定的少样本 CoT
- 绑定来源 ID：kojima-2022-zcot

### 3. 分解式、计划式与自问自答提示（`core.reasoning.cot.structured`）
- 文件：`src/content/handbook/core/reasoning/cot/structured.md`
- order：3
- 摘要：为缓解一步到位的长链误差，后续工作把推理拆成子问题、先写计划再执行，或显式生成“子问题—检索—回答”循环；这些结构化提示把 CoT 从自由文本推向可控制的推理流程。
- 必须覆盖的要点：
  - Least-to-Most 先分解问题再按由易到难顺序求解，减少一次性跳跃
  - Plan-and-Solve 先让模型制定步骤清单，再逐步执行并补全缺失信息
  - Self-Ask 生成子问题并插入外部搜索，是 ReAct 与搜索增强推理的前身
  - 结构化提示增加调用轮次与 token 开销，收益依赖分解质量与任务可分解性

### 4. 收益条件、成本与解释性争议（`core.reasoning.cot.conditions`）
- 文件：`src/content/handbook/core/reasoning/cot/conditions.md`
- order：4
- 摘要：CoT 并非普遍增益：任务是否可分解、模型规模、示范质量与解码预算都会改变效果；额外中间 token 提高成本，而模型给出的推理文本也未必真实反映其内部计算。
- 必须覆盖的要点：
  - 对简单映射或依赖记忆的事实题，CoT 收益有限甚至引入噪声
  - 少样本示范的噪声、顺序与格式敏感，提示工程稳定性是实际难点
  - 长链 token 直接抬高首 token 延迟与单位请求成本，需与准确率权衡
  - 推理文本可能事后合理化，为忠实性与监控问题埋下伏笔
- 绑定来源 ID：reasoning-survey-2022

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `cot-2022` · paper · 2022 · Chain-of-Thought Prompting Elicits Reasoning in Large Language Models — Wei et al.；同行评议；CoT 原始论文 https://arxiv.org/abs/2201.11903
- `kojima-2022-zcot` · paper · 2022 · Large Language Models are Zero-Shot Reasoners — Kojima et al.；同行评议；提出零样本 CoT 与“Let's think step by step”触发提示 https://arxiv.org/abs/2205.11916
- `reasoning-survey-2022` · survey · 2022 · Towards Reasoning in Large Language Models: A Survey — Huang & Chang；同行评议综述；系统整理 CoT 兴起前的推理方法与评测 https://arxiv.org/abs/2212.10403

单元绑定来源：
- `cot-2022` · paper · 2022 · Chain-of-Thought Prompting Elicits Reasoning in Large Language Models — Wei et al.；同行评议；CoT 原始论文 https://arxiv.org/abs/2201.11903
- `kojima-2022-zcot` · paper · 2022 · Large Language Models are Zero-Shot Reasoners — Kojima et al.；同行评议；提出零样本 CoT 与“Let's think step by step”触发提示 https://arxiv.org/abs/2205.11916
- `reasoning-survey-2022` · survey · 2022 · Towards Reasoning in Large Language Models: A Survey — Huang & Chang；同行评议综述；系统整理 CoT 兴起前的推理方法与评测 https://arxiv.org/abs/2212.10403

## 技术演进上下文

- 阶段「问题背景」：标准自回归模型倾向直接给出答案，在需要多步算术、符号操作和常识链式推理的任务上准确率很低；早期评测与提示研究把问题定位为缺少中间计算与错误检查，而不是单纯知识不足。（局限：缺少可解释的中间步骤，错误难以定位，也无法在推理阶段通过追加计算补救。）
- 阶段「理论基础」：语言模型按 token 条件概率分解序列，生成长度为推理提供额外前向计算；从概率角度，多次采样可近似边缘化潜在推理路径，验证器可视为对候选解的条件概率估计，强化学习则把推理过程视为带终局奖励的序列决策。（局限：理论只说明“可能”，未给出采样、验证与长度之间的最优预算分配，也难以刻画推理文本与内部计算的因果对应。）
- 阶段「早期方法」：Wei 等人的少样本 CoT 与 Kojima 等人的零样本触发提示让模型显式写出推理步骤；Self-Consistency 通过多链投票提升准确率，ToT 引入树搜索，PoT/PAL 与 ReAct 开始把计算与工具执行外包给外部系统。（局限：这些方法仍依赖提示与手工流程，收益随任务与模型规模波动，错误链会级联且缺少可靠的步骤级信号。）
- 阶段「方法分化」：路线一沿提示与搜索扩展，用 CoT、自洽性、ToT、验证器重排提升现成模型；路线二用 RLVR 与长 CoT 训练改变模型能力本身。监督上分化为过程奖励 PRM 与结果奖励 ORM，测试时扩展分化为并行采样与顺序长思考。（局限：路线各有适用域：提示式受基座能力上限约束，RL 式依赖可验证奖励，PRM 泛化弱、ORM 选择差。）

## 岗位路径出现位置

- 大模型后训练工程师（`posttraining`）：核心阶段 · 推理能力强化与验证器
- 强化学习工程师（`rl`）：先修知识
- 大模型算法研究员（`researcher`）：先修知识
- 多模态算法工程师（`multimodal`）：先修知识
- RAG 与搜索算法工程师（`rag-search`）：进阶 · 查询理解与提示工程
- Agent 应用工程师（`agent-app`）：先修知识
- Agent Harness 工程师（`agent-harness`）：先修知识
- AI 评估与安全工程师（`eval-safety`）：先修知识
- 具身智能算法工程师（`embodied`）：先修知识

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

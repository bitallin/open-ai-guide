# 写作简报 · 程序执行与工具增强推理

- 主题 ID：`core.reasoning.tools`
- 所属方向：`core.reasoning` · 推理能力与 Test-Time Scaling
- 主题页文件：`src/content/handbook/core/reasoning/tools.md`
- 单元目录：`src/content/handbook/core/reasoning/tools/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.reasoning.cot, agt.harness.tools
- 相关主题：agt.harness.coding, app.rag.agentic, core.reasoning.tts, core.reasoning.search
- 方向调研笔记：`docs/core-theory/research/core.reasoning.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

工具增强把部分推理外包给确定性执行器或外部信息源：程序化提示让模型写代码由解释器计算，ReAct 交替推理与行动，ToRA/MathCoder 训练工具使用轨迹。它能显著缓解算术与知识错误，但引入工具选择、沙箱与误差传播的新问题。

## 本模块知识单元（按顺序写独立文件）

### 1. 程序化思维与 PAL（`core.reasoning.tools.pot`）
- 文件：`src/content/handbook/core/reasoning/tools/pot.md`
- order：1
- 摘要：PoT 与 PAL 把数值计算从自然语言推理中剥离：模型负责把问题形式化为程序，Python 解释器执行计算并返回结果。两者验证了“推理与计算解耦”能显著减少大模型的算术错误。
- 必须覆盖的要点：
  - 模型生成可执行语句或函数，由运行时计算，答案来源可复现
  - 对需要精确多步算术、表格操作与符号计算的任务提升明显
  - 程序正确性依赖问题形式化，模型仍可能写出逻辑错误的代码
  - 需处理执行环境、依赖、异常与结果回填的工程细节
- 绑定来源 ID：pot-2022、pal-2022

### 2. ReAct 与 Toolformer 的行动学习（`core.reasoning.tools.react`）
- 文件：`src/content/handbook/core/reasoning/tools/react.md`
- order：2
- 摘要：ReAct 每步交替生成“思考”与“行动”并观察环境反馈；Toolformer 以自监督学会在文本中插入 API 调用。两者分别代表提示式编排与训练式工具调用。
- 必须覆盖的要点：
  - ReAct 轨迹由 Thought、Action、Observation 交替组成，可结合搜索或环境交互
  - Toolformer 通过采样、过滤与困惑度筛选自动构造工具调用监督
  - 工具调用引入新错误源：选错工具、参数错误、观察噪声与循环调用
  - 工具增强将部分计算移出参数，使小模型也能完成精确任务
- 绑定来源 ID：react-2022、toolformer-2023

### 3. 工具集成推理代理（ToRA/MathCoder）（`core.reasoning.tools.tora`）
- 文件：`src/content/handbook/core/reasoning/tools/tora.md`
- order：3
- 摘要：ToRA 与 MathCoder 把代码解释器嵌入数学推理流程，并用合成轨迹训练模型在推理中何时写代码、何时自然语言解释、何时检查结果，把工具调用内化为策略行为。
- 必须覆盖的要点：
  - 训练数据由自然语言推理、代码块与执行结果交错拼接，支持模仿学习
  - 执行反馈可作为验证信号，用于筛选正确轨迹或强化学习奖励
  - 模型学习工具使用策略：调用时机、参数构造与失败重试
  - 基准提升明显，但需防止过拟合到特定解释器接口与格式
- 绑定来源 ID：tora-2023、mathcoder-2023

### 4. 搜索增强、解释器与工具安全（`core.reasoning.tools.search`）
- 文件：`src/content/handbook/core/reasoning/tools/search.md`
- order：4
- 摘要：除代码执行外，检索、计算器与其他 API 可补充模型缺失的知识与精确计算；深度推理系统将搜索与代码解释器组合为多轮工具循环。随之而来的不只是收益，还有不可信内容注入与沙箱风险。
- 必须覆盖的要点：
  - 检索增强推理需过滤来源冲突，避免模型把错误网页内容当依据
  - 工具返回应附来源与可复现信息，便于验证与审计
  - 多轮工具循环要限制步数、成本与权限，防止循环调用与越权
  - 沙箱隔离、输出解析与提示注入防护是生产部署的必需条件
- 绑定来源 ID：react-2022、tora-2023

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `pot-2022` · paper · 2022 · Program of Thoughts Prompting: Disentangling Computation from Reasoning for Numerical Reasoning Tasks — Chen et al.；同行评议；用程序语句表达计算、由解释器执行 https://arxiv.org/abs/2211.12588
- `pal-2022` · paper · 2022 · PAL: Program-aided Language Models — Gao et al.；同行评议；模型写代码、Python 运行时做计算 https://arxiv.org/abs/2211.10435
- `react-2022` · paper · 2022 · ReAct: Synergizing Reasoning and Acting in Language Models — Yao et al.；同行评议；推理与行动交替 https://arxiv.org/abs/2210.03629

单元绑定来源：
- `mathcoder-2023` · paper · 2023 · MathCoder: Seamless Code Integration in LLMs for Enhanced Mathematical Reasoning — Wang et al.；同行评议；生成可执行代码交替代数推理并自动验证 https://arxiv.org/abs/2310.03731
- `pal-2022` · paper · 2022 · PAL: Program-aided Language Models — Gao et al.；同行评议；模型写代码、Python 运行时做计算 https://arxiv.org/abs/2211.10435
- `pot-2022` · paper · 2022 · Program of Thoughts Prompting: Disentangling Computation from Reasoning for Numerical Reasoning Tasks — Chen et al.；同行评议；用程序语句表达计算、由解释器执行 https://arxiv.org/abs/2211.12588
- `react-2022` · paper · 2022 · ReAct: Synergizing Reasoning and Acting in Language Models — Yao et al.；同行评议；推理与行动交替 https://arxiv.org/abs/2210.03629
- `toolformer-2023` · paper · 2023 · Toolformer: Language Models Can Teach Themselves to Use Tools — Timo Schick et al.；同行评议（NeurIPS 2023）；自监督工具调用学习 https://arxiv.org/abs/2302.04761
- `tora-2023` · paper · 2023 · ToRA: A Tool-Integrated Reasoning Agent for Mathematical Problem Solving — Gou et al.；同行评议；工具集成推理 agent 与轨迹模仿学习 https://arxiv.org/abs/2309.17452

## 技术演进上下文

- 阶段「早期方法」：Wei 等人的少样本 CoT 与 Kojima 等人的零样本触发提示让模型显式写出推理步骤；Self-Consistency 通过多链投票提升准确率，ToT 引入树搜索，PoT/PAL 与 ReAct 开始把计算与工具执行外包给外部系统。（局限：这些方法仍依赖提示与手工流程，收益随任务与模型规模波动，错误链会级联且缺少可靠的步骤级信号。）
- 阶段「当前主流」：主流推理系统采用混合配方：基座先做长 CoT 冷启动与 SFT，再用 RLVR 强化，推理时按预算使用长思维链、验证器、Best-of-N 与工具调用；s1/budget forcing 与 Qwen3 等探索思考/非思考模式切换，效率方法开始进入产品。（局限：系统复杂、成本高且难复现，各阶段贡献难以归因；验证器与奖励模型可能过拟合评测分布，长度控制仍是人工调参。）
- 阶段「前沿探索」：2025–2026 的前沿包括：长 CoT 与测试时扩展的 scaling law、按难度自适应预算与过度思考抑制、过程奖励与验证器的自动扩展、工具集成与环境交互 RL、无数据自我博弈，以及 CoT 忠实性和推理模型安全监控。（局限：许多结论来自特定基准与受控任务，跨域泛化与规模化可复现性尚未解决，忠实性监控假设受到实证挑战。）

## 岗位路径出现位置

- 强化学习工程师（`rl`）：前沿 · 真实环境与长程智能体
- 大模型算法研究员（`researcher`）：前沿 · 推理、搜索与泛化
- 多模态算法工程师（`multimodal`）：前沿 · 实时交互与视觉推理
- RAG 与搜索算法工程师（`rag-search`）：前沿 · Agentic 检索与证据
- LLM 应用工程师（`llm-app`）：前沿 · 长上下文、检索与记忆的边界
- Agent 应用工程师（`agent-app`）：进阶 · Coding 与 Computer Use 应用
- 具身智能算法工程师（`embodied`）：核心阶段 · 视觉语言行动模型

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

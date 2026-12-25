# 写作简报 · 提示优化与自动提示

- 主题 ID：`app.prompt.optimization`
- 所属方向：`app.prompt` · Prompt Engineering 与 Context Engineering
- 主题页文件：`src/content/handbook/apps/prompt/optimization.md`
- 单元目录：`src/content/handbook/apps/prompt/optimization/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：app.prompt.basics
- 相关主题：app.prompt.reasoning, app.product.eval
- 方向调研笔记：`docs/apps-theory/research/app.prompt.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

自动提示优化把提示当作可搜索、可学习的参数，用离散搜索、文本梯度、反思式进化（GEPA）或声明式程序编译改进指令与示例；关注泛化、成本与可复现，而非在测试集上过拟合。

## 本模块知识单元（按顺序写独立文件）

### 1. 离散搜索与进化（`app.prompt.optimization.search`）
- 文件：`src/content/handbook/apps/prompt/optimization/search.md`
- order：1
- 摘要：自动提示把候选指令视为离散空间中的点，用候选生成、评分与迭代变异寻找更高性能的提示。
- 必须覆盖的要点：
  - APE 让 LLM 生成候选指令并按验证集准确率选择，属于提示级搜索
  - OPRO 把优化轨迹与目标值写进提示，让模型充当优化器迭代候选解
  - AutoPrompt 用梯度引导触发词搜索，Promptbreeder 用进化式变异指令
  - 搜索目标必须使用独立验证集，避免对测试集过拟合与评测污染
  - 离散搜索覆盖指令与示例空间；进化与反思式方法（PromptWizard、GEPA）在候选多样性、成本与评测过拟合间权衡
- 绑定来源 ID：ape-2022、opro-2023、promptwizard-2024、gepa-2025

### 2. 声明式程序与自动编译（`app.prompt.optimization.dspy`）
- 文件：`src/content/handbook/apps/prompt/optimization/dspy.md`
- order：2
- 摘要：DSPy 把 LLM 调用抽象为签名与模块，用训练样例自动优化指令和示例，把提示工程变成可编译的程序。
- 必须覆盖的要点：
  - 模块签名声明输入输出语义，优化器据此生成指令与 few-shot 演示
  - 多阶段程序可联合优化各模块提示，避免局部手工拼接失配
  - 优化依赖指标函数与训练/验证划分，指标设计直接决定模型行为
  - 编译产物需版本化与回归评测，防止模型升级后性能漂移
  - DSPy 程序由签名、模块与优化器组成；换模型或任务需重新编译并回归评测，编译产物需版本管理
- 绑定来源 ID：dspy-2023、dspy-mipro-2024

### 3. 文本梯度与反馈优化（`app.prompt.optimization.gradient`）
- 文件：`src/content/handbook/apps/prompt/optimization/gradient.md`
- order：3
- 摘要：文本梯度方法把自然语言反馈当作梯度信号，反向传播给提示、代码或中间产物以迭代改进。
- 必须覆盖的要点：
  - TextGrad 用 LLM 生成对输出与目标的批评，作为“梯度”更新文本变量
  - 优化对象可以是提示、推理步骤、代码片段或任意文本产物
  - 反馈质量依赖评判模型与任务描述，缺乏可验证指标时容易漂移
  - 文本更新应保留候选历史并设早停，控制调用成本与偶然波动
  - 文本梯度依赖自然语言批评的质量、预算与回滚策略；与标量搜索、反思式进化在不同任务上各有适用面
- 绑定来源 ID：textgrad-2024、gepa-2025

### 4. 优化与评估闭环（`app.prompt.optimization.eval`）
- 文件：`src/content/handbook/apps/prompt/optimization/eval.md`
- order：4
- 摘要：提示优化的收益必须通过稳定评测、方差估计与留出集验证；离线提升需在在线指标与人工抽检中复核。
- 必须覆盖的要点：
  - 记录提示版本、模型版本、解码参数与评测样本，保证结果可复现
  - 用多次采样与置信区间区分真实改进与随机噪声
  - 优化后的提示可能牺牲鲁棒性，需加入对抗、越界与多语言用例
  - 把自动优化纳入 CI 门禁，并保留人工否决与回滚机制
  - 自动优化容易过拟合评测集；需独立留出集、成本预算、统计不确定性与回归门禁共同判定收益
- 绑定来源 ID：dspy-mipro-2024、prompt-report-2024、gepa-2025

### 5. 反思式提示进化与 GEPA（`app.prompt.optimization.gepa`）
- 文件：`src/content/handbook/apps/prompt/optimization/gepa.md`
- order：5
- 摘要：GEPA 用自然语言反思执行轨迹与多目标反馈来进化提示或程序，维护 Pareto 候选前沿；它把优化从标量搜索推进到可解释文本批评，但依赖可靠反馈并需要防过拟合。
- 必须覆盖的要点：
  - GEPA 读取轨迹、失败原因与多目标反馈，生成自然语言修改并保留多个 Pareto 候选
  - 论文报告以显著更少的 rollout 在多项任务上优于 GRPO 等 RL 微调，属于 ICLR 2026 同行评议结果、仍需独立复现
  - 反思信号取决于评测器或奖励质量，噪声与单一指标会被放大并导致提示过拟合
  - 适合提示与程序级迭代；需要独立留出集、预算上限、版本管理与回归门禁
- 绑定来源 ID：gepa-2025、dspy-mipro-2024、textgrad-2024、prompt-report-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `ape-2022` · paper · 2022 · Large Language Models Are Human-Level Prompt Engineers — Zhou et al.；同行评议；APE 自动提示搜索 https://arxiv.org/abs/2211.01910
- `dspy-2023` · paper · 2023 · DSPy: Compiling Declarative Language Model Calls into Self-Improving Pipelines — Khattab et al.；同行评议；声明式 LM 程序与编译器 https://arxiv.org/abs/2310.03714
- `opro-2023` · paper · 2023 · Large Language Models as Optimizers — Yang et al.；同行评议；OPRO 以 LLM 作为优化器 https://arxiv.org/abs/2309.03409
- `gepa-2025` · paper · 2025 · GEPA: Reflective Prompt Evolution Can Outperform Reinforcement Learning — Lakshya A Agrawal, Shangyin Tan, Dilara Soylu et al.；同行评议（ICLR 2026 Oral）；反思式提示进化与 Pareto 候选集合 https://arxiv.org/abs/2507.19457v2
- `promptwizard-2024` · paper · 2024 · PromptWizard: Task-Aware Prompt Optimization Framework — Eshaan Agarwal, Joykirat Singh, Vivek Dani et al.；同行评议（ACL Findings 2025）；任务感知提示优化框架 https://arxiv.org/abs/2405.18369v2

单元绑定来源：
- `ape-2022` · paper · 2022 · Large Language Models Are Human-Level Prompt Engineers — Zhou et al.；同行评议；APE 自动提示搜索 https://arxiv.org/abs/2211.01910
- `dspy-2023` · paper · 2023 · DSPy: Compiling Declarative Language Model Calls into Self-Improving Pipelines — Khattab et al.；同行评议；声明式 LM 程序与编译器 https://arxiv.org/abs/2310.03714
- `dspy-mipro-2024` · paper · 2024 · Optimizing Instructions and Demonstrations for Multi-Stage Language Model Programs — Opsahl-Ong et al.；同行评议；MIPROv2 多阶段指令与示例优化 https://arxiv.org/abs/2406.11695
- `gepa-2025` · paper · 2025 · GEPA: Reflective Prompt Evolution Can Outperform Reinforcement Learning — Lakshya A Agrawal, Shangyin Tan, Dilara Soylu et al.；同行评议（ICLR 2026 Oral）；反思式提示进化与 Pareto 候选集合 https://arxiv.org/abs/2507.19457v2
- `opro-2023` · paper · 2023 · Large Language Models as Optimizers — Yang et al.；同行评议；OPRO 以 LLM 作为优化器 https://arxiv.org/abs/2309.03409
- `prompt-report-2024` · survey · 2024 · The Prompt Report: A Systematic Survey of Prompt Engineering Techniques — Schulhoff et al.；综述；提示技术系统分类 https://arxiv.org/abs/2406.06608
- `promptwizard-2024` · paper · 2024 · PromptWizard: Task-Aware Prompt Optimization Framework — Eshaan Agarwal, Joykirat Singh, Vivek Dani et al.；同行评议（ACL Findings 2025）；任务感知提示优化框架 https://arxiv.org/abs/2405.18369v2
- `textgrad-2024` · paper · 2024 · TextGrad: Automatic "Differentiation" via Text — Yuksekgonul et al.；同行评议（后续期刊版）；自然语言反向传播优化 https://arxiv.org/abs/2406.07496

## 技术演进上下文

- 阶段「技术突破」：结构化输出、函数调用与受限解码让模型结果可被程序消费；上下文工程把窗口当预算，结合压缩、分段与检索；APE、DSPy 把提示变成可搜索与可编译程序，工作流把单次调用扩展为可校验流程。（局限：受限解码只保语法不保语义，优化与编排引入新组件和失效模式，评测与调试成本上升。）
- 阶段「方法分化」：方法分成几条路线：继续打磨提示与上下文（自动提示、压缩、缓存）、把复杂度交给工作流与工具、或用 RAG 替代无限长上下文；工程上依风险在确定性 workflow 与自主 Agent 之间分工。（局限：路线间缺少统一的成本-质量模型，组件叠加导致延迟、调试与归因困难。）
- 阶段「前沿探索」：前沿聚焦面向智能体的上下文工程（压缩、记忆、工件与子代理）、长时程上下文管理、自动提示与程序优化、以及提示注入的隔离与形式化防御，并开始量化位置利用与 token 预算。 2025–2026 年的 GEPA 反思式进化、ACON 上下文压缩、CaMeL 设计级隔离与 Context Rot 评测把上下文工程从经验技巧推进到可量化、可防御的系统问题。（局限：自动优化易过拟合评测集，注入防御尚无完备保证，压缩对忠实性与关键细节的影响仍缺稳定验证。）

## 岗位路径出现位置

- RAG 与搜索算法工程师（`rag-search`）：进阶 · 查询理解与提示工程
- LLM 应用工程师（`llm-app`）：核心阶段 · 上下文、工作流与安全

## 写作要求

严格遵循 `docs/apps-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain apps` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

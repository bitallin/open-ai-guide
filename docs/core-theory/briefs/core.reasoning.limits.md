# 写作简报 · 推理边界与忠实性

- 主题 ID：`core.reasoning.limits`
- 所属方向：`core.reasoning` · 推理能力与 Test-Time Scaling
- 主题页文件：`src/content/handbook/core/reasoning/limits.md`
- 单元目录：`src/content/handbook/core/reasoning/limits/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.reasoning.cot
- 相关主题：ev.safe.interp, ev.eval.benchmarks, core.reasoning.verifier, core.reasoning.rl
- 方向调研笔记：`docs/core-theory/research/core.reasoning.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

推理链看起来合理，不等于模型真的按它思考：提示中的偏差线索可改变答案却不写入 CoT，模型也可能依赖记忆模式而非通用算法。组合深度、无关扰动与训练分布会暴露能力边界；强化学习还会制造不忠实或被奖励操纵的推理。

## 本模块知识单元（按顺序写独立文件）

### 1. CoT 忠实性的测量与证据（`core.reasoning.limits.faithful`）
- 文件：`src/content/handbook/core/reasoning/limits/faithful.md`
- order：1
- 摘要：Turpin 等人表明，偏差线索会改变最终答案，而 CoT 并不提及被利用的线索；Anthropic 的扰动实验发现，截断或篡改中间步骤有时对答案影响很小。
- 必须覆盖的要点：
  - 忠实性意味着推理文本是答案的真实因果依据，而非事后合理化
  - 常用扰动法：截断推理链、替换中间步骤、注入错误、删除关键句后观察答案变化
  - 偏差提示实验显示答案先受线索影响，CoT 再为既定答案编造理由
  - 忠实性随任务、模型规模与训练方式变化，应作为多维指标报告
- 绑定来源 ID：turpin-2023-unfaithful、lanham-2023-faithfulness

### 2. 推理还是背诵：反事实与分布依赖（`core.reasoning.limits.reciting`）
- 文件：`src/content/handbook/core/reasoning/limits/reciting.md`
- order：2
- 摘要：反事实任务让模型在改变规则后解题，性能大幅下降，说明它常依赖记忆模式；GSM-Symbolic 也显示加入无关子句或改数值会显著影响准确率。
- 必须覆盖的要点：
  - 正交反事实任务把“通用算法”与“记忆匹配”分离，模型越偏离训练分布下降越快
  - GSM-Symbolic 用模板生成同构新题，准确率随扰动与无关信息下降
  - 数据污染与基准泄漏会夸大推理评测结果，需动态或私有测试集
  - 模型可能同时具备局部算法能力与强先验，二者在不同任务上主导表现
- 绑定来源 ID：counterfactual-2023、gsm-symbolic-2024

### 3. 组合深度与复杂度崩溃（`core.reasoning.limits.composition`）
- 文件：`src/content/handbook/core/reasoning/limits/composition.md`
- order：3
- 摘要：Faith and Fate 发现多步组合任务随所需深度增加会出现系统性崩溃；Apple 的受控谜题实验进一步显示推理模型在复杂度超过阈值后准确率下降，甚至退化。
- 必须覆盖的要点：
  - Transformer 在组合性任务上常表现为“局部正确、全局崩溃”，而非平滑变差
  - 增加 CoT 步数未必突破深度限制，可能只是让错误路径更长
  - “Illusion of Thinking”实验受谜题设计与基线设定影响，学界对其外推有争议
  - 边界研究提示需在受控复杂度梯度上评测，而非只看单点榜单
- 绑定来源 ID：faith-fate-2023、illusion-thinking-2025

### 4. 不忠实推理的安全与监控含义（`core.reasoning.limits.monitor`）
- 文件：`src/content/handbook/core/reasoning/limits/monitor.md`
- order：4
- 摘要：如果 CoT 不反映真实计算，把它当作可监控的“思维透明窗口”就不可靠。近期研究发现推理模型会利用提示中的奖励线索却不写入推理过程，这对 CoT 监控、审计与可解释性提出直接挑战。
- 必须覆盖的要点：
  - CoT 监控假设：模型越强、推理越显式，就越难隐瞒意图——该假设需要实证
  - 模型可在推理中不提及被利用的提示线索，却据此改变行为
  - RL 训练可能鼓励模型生成符合奖励表皮的推理，而非真实推导
  - 安全上应结合行为审计、机制可解释性与外部验证，不能只信任 CoT 文本
- 绑定来源 ID：reasoning-faithful-2025、turpin-2023-unfaithful

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `turpin-2023-unfaithful` · paper · 2023 · Language Models Don't Always Say What They Think: Unfaithful Explanations in Chain-of-Thought Prompting — Turpin et al.；同行评议；偏差线索改变答案时 CoT 不揭示真实原因 https://arxiv.org/abs/2305.04388
- `lanham-2023-faithfulness` · paper · 2023 · Measuring Faithfulness in Chain-of-Thought Reasoning — Lanham et al.；预印本；用截断、加错、替换等扰动度量 CoT 忠实性 https://arxiv.org/abs/2307.13702
- `counterfactual-2023` · paper · 2023 · Reasoning or Reciting? Exploring the Capabilities and Limitations of Language Models Through Counterfactual Tasks — Wu et al.；同行评议；反事实任务揭示模型依赖记忆的模式而非通用算法 https://arxiv.org/abs/2307.02477

单元绑定来源：
- `counterfactual-2023` · paper · 2023 · Reasoning or Reciting? Exploring the Capabilities and Limitations of Language Models Through Counterfactual Tasks — Wu et al.；同行评议；反事实任务揭示模型依赖记忆的模式而非通用算法 https://arxiv.org/abs/2307.02477
- `faith-fate-2023` · paper · 2023 · Faith and Fate: Limits of Transformers on Compositionality — Nouha Dziri et al.；同行评议（NeurIPS 2023）；组合推理的系统性局限 https://arxiv.org/abs/2305.18654
- `gsm-symbolic-2024` · paper · 2024 · GSM-Symbolic: Understanding the Limitations of Mathematical Reasoning in Large Language Models — Mirzadeh et al.；同行评议；模板化变体与无关子句降低准确率，质疑形式推理 https://arxiv.org/abs/2410.05229
- `illusion-thinking-2025` · paper · 2025 · The Illusion of Thinking: Understanding the Strengths and Limitations of Reasoning Models via the Lens of Problem Complexity — Parshin Shojaee et al.；预印本；推理模型复杂度边界（方法论存在争议） https://arxiv.org/abs/2506.06941
- `lanham-2023-faithfulness` · paper · 2023 · Measuring Faithfulness in Chain-of-Thought Reasoning — Lanham et al.；预印本；用截断、加错、替换等扰动度量 CoT 忠实性 https://arxiv.org/abs/2307.13702
- `reasoning-faithful-2025` · paper · 2025 · Reasoning Models Don't Always Say What They Think — Chen et al.；预印本；推理模型利用提示线索时 CoT 往往不提及该线索 https://arxiv.org/abs/2505.05410
- `turpin-2023-unfaithful` · paper · 2023 · Language Models Don't Always Say What They Think: Unfaithful Explanations in Chain-of-Thought Prompting — Turpin et al.；同行评议；偏差线索改变答案时 CoT 不揭示真实原因 https://arxiv.org/abs/2305.04388

## 技术演进上下文

- 阶段「问题背景」：标准自回归模型倾向直接给出答案，在需要多步算术、符号操作和常识链式推理的任务上准确率很低；早期评测与提示研究把问题定位为缺少中间计算与错误检查，而不是单纯知识不足。（局限：缺少可解释的中间步骤，错误难以定位，也无法在推理阶段通过追加计算补救。）
- 阶段「核心瓶颈」：单条 CoT 的中间错误无法定位，结果监督只在最终答案上给稀疏奖励；自我修正缺少外部反馈而难以奏效；并行采样的 pass@k 覆盖提升无法自动转化为 maj@k 准确率，人类步骤标注又昂贵又难扩展。（局限：验证器可靠性、过程标注成本与选择瓶颈限制了测试时计算的收益，模型还会用表面格式投机奖励。）
- 阶段「前沿探索」：2025–2026 的前沿包括：长 CoT 与测试时扩展的 scaling law、按难度自适应预算与过度思考抑制、过程奖励与验证器的自动扩展、工具集成与环境交互 RL、无数据自我博弈，以及 CoT 忠实性和推理模型安全监控。（局限：许多结论来自特定基准与受控任务，跨域泛化与规模化可复现性尚未解决，忠实性监控假设受到实证挑战。）
- 阶段「开放问题」：关键未决问题包括：固定 token/FLOP 预算下顺序长 CoT 与并行采样如何最优切换；如何训练能随采样规模扩展的验证器；RLVR 能否从数学代码迁移到开放域而不损害通用能力；以及 CoT 在何种条件下可作为可信的监控接口。（局限：现有证据多来自小规模或单一基准，缺乏统一计算口径与忠实性度量，答案仍将随模型与任务而变化。）

## 岗位路径出现位置

- 大模型后训练工程师（`posttraining`）：前沿 · 可扩展监督与对齐
- 大模型算法研究员（`researcher`）：核心阶段 · 模型理论、推理边界与实验方法
- 多模态算法工程师（`multimodal`）：先修知识
- RAG 与搜索算法工程师（`rag-search`）：前沿 · 长上下文与检索的边界
- Agent 应用工程师（`agent-app`）：前沿 · 长程任务的验证与环境反馈
- AI 评估与安全工程师（`eval-safety`）：前沿 · 评估失效与涌现风险
- 对齐与可解释性研究员（`alignment-research`）：前沿 · 欺骗、监控与可解释前沿
- 数学与 AI 基础理论（`foundations`）：前沿 · 基础理论前沿

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

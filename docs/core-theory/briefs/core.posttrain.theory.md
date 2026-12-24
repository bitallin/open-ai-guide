# 写作简报 · 对齐理论与规范

- 主题 ID：`core.posttrain.theory`
- 所属方向：`core.posttrain` · 后训练与对齐
- 主题页文件：`src/content/handbook/core/posttrain/theory.md`
- 单元目录：`src/content/handbook/core/posttrain/theory/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.posttrain.rlhf, fnd.ml.learning
- 相关主题：ev.safe.alignment, ev.safe.science, core.posttrain.behavior, core.posttrain.dpo
- 方向调研笔记：`docs/core-theory/research/core.posttrain.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

对齐理论与规范讨论“应该对齐到什么”以及“如何可信地推断人类偏好”。它把 RLHF/DPO 的基本假设放到显微镜下：标量奖励与 Bradley–Terry 偏好表示能否承载异质价值，机器学习目标如何偏离真实意图（Goodhart 与 specification gaming），以及当模型能力超过监督者时，如何借助 debate、弱到强泛化与可扩展监督维持可控。

## 本模块知识单元（按顺序写独立文件）

### 1. 对齐问题的层次：外部对齐与内部对齐（`core.posttrain.theory.problem`）
- 文件：`src/content/handbook/core/posttrain/theory/problem.md`
- order：1
- 摘要：对齐问题区分为外部对齐（我们能否规定正确的目标）与内部对齐（模型训练后是否仍追求该目标）。Concrete Problems 一文把风险归纳为奖励 hacking、副作用、可扩展监督、安全探索与分布偏移；现代 LLM 对齐还涉及谄媚、欺骗性对齐与权力寻求等更难的失效模式。
- 必须覆盖的要点：
  - 外部对齐：规范、价值与目标本身难以完整表述且存在多元冲突，奖励函数只是意图的近似
  - 内部对齐：模型可能学到与训练目标不同的内部目标或策略，训练信号难以观察到真实动机
  - Concrete Problems 列举的经典失效包括奖励 hacking、副作用规避、可扩展监督与安全探索
  - Casper 等综述指出 RLHF 的能力边界：人类监督有噪声、可被策略利用，且无法保证泛化到新场景
- 绑定来源 ID：concrete-problems、casper-2023

### 2. 偏好学习理论与可辨识性（`core.posttrain.theory.preference`）
- 文件：`src/content/handbook/core/posttrain/theory/preference.md`
- order：2
- 摘要：偏好优化把人类判断压缩为成对比较并假设 Bradley–Terry 模型成立，这要求偏好可传递、可由标量效用差解释且无上下文依赖。理论上 RLHF 类似逆强化学习或对潜在奖励的贝叶斯推断，DPO 与 KL 正则 RLHF 在特定条件下等价；但偏好强度、异质性标注者与不可比维度都会破坏可辨识性。
- 必须覆盖的要点：
  - 最优策略与奖励只相差一个仅依赖提示的常数，因此奖励仅在相对意义下可辨识，绝对校准无意义
  - Bradley–Terry 假设偏好序来自加性标量效用；循环偏好、平局与标注者差异使其仅是近似
  - RLHF 可视为对潜在人类奖励的后验推断；KL 正则相当于对参考策略的信任区域或正则化
  - 异质价值无法由单一奖励聚合；偏好聚合存在 Arrow 式不可能性，需显式处理群体与价值多元
- 绑定来源 ID：rlhf-survey-2023、dpo-2023

### 3. 可扩展监督：debate、弱到强与递归分解（`core.posttrain.theory.oversight`）
- 文件：`src/content/handbook/core/posttrain/theory/oversight.md`
- order：3
- 摘要：当模型能力接近或超过人类评估者，直接标注不再可靠。可扩展监督研究如何用更弱但可信的监督信号训练更强的模型：AI 安全 via debate 让两个模型辩论并由裁判判定；弱到强泛化考察用弱模型标注训练强模型；递归奖励建模与任务分解则把复杂判断拆给可验证的子步骤。
- 必须覆盖的要点：
  - Debate 利用对抗性辩论暴露论据弱点，理论上在足够强的裁判下可逼近真实答案
  - 弱到强泛化实验显示强模型从弱标签能学到超出弱监督者的能力，但存在显著的性能差距与激活缺陷
  - 递归奖励建模与任务分解把监督问题化为可验证子问题，核心假设是分解可信且可组合
  - Bowman 等人的可扩展监督基准显示现有方法在有辅助信息时提升有限，距离实用仍远
- 绑定来源 ID：debate-2018、weak-to-strong-2023

### 4. 规范、宪法与治理张力（`core.posttrain.theory.normative`）
- 文件：`src/content/handbook/core/posttrain/theory/normative.md`
- order：4
- 摘要：规范层面对齐要求给出可辩护的行为准则：HHH（有用、诚实、无害）是常见工程表述，宪法式 AI 把原则写成文本供模型引用，但原则来源、解释一致性与可争议性仍待解决。对齐不只是技术优化，还涉及透明度、责任归属、权力集中与价值多元等治理问题。
- 必须覆盖的要点：
  - HHH 等原则在冲突时缺少优先级，工程上需显式权衡有用性与无害性而非假装二者总是一致
  - 宪法式 AI 用书面规范减少人工标注，但规范作者、解释权和更新机制决定价值对齐的实质
  - 透明度与可争议性要求披露系统目标、数据来源与失效模式，而非仅发布能力基准
  - 能力越强，价值锁定与权力集中的风险越大；对齐规范需考虑多元社会的一致性与同意问题
- 绑定来源 ID：constitutional-ai-2022、casper-2023

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `casper-2023` · survey · 2023 · Open Problems and Fundamental Limitations of Reinforcement Learning from Human Feedback — Stephen Casper et al.；综述；RLHF 的开放问题与局限 https://arxiv.org/abs/2307.15217
- `scalable-oversight-2022` · paper · 2022 · Measuring Progress on Scalable Oversight for Large Language Models — Samuel R. Bowman et al.；预印本；可扩展监督实证进展 https://arxiv.org/abs/2211.03540
- `rlhf-survey-2023` · survey · 2023 · A Survey of Reinforcement Learning from Human Feedback — Timo Kaufmann et al.；综述/预印本；RLHF 组件与方法的系统梳理 https://arxiv.org/abs/2312.14925

单元绑定来源：
- `casper-2023` · survey · 2023 · Open Problems and Fundamental Limitations of Reinforcement Learning from Human Feedback — Stephen Casper et al.；综述；RLHF 的开放问题与局限 https://arxiv.org/abs/2307.15217
- `concrete-problems` · paper · 2016 · Concrete Problems in AI Safety — Dario Amodei, Chris Olah, Jacob Steinhardt, et al.；预印本；AI 安全的具体问题分类 https://arxiv.org/abs/1606.06565
- `constitutional-ai-2022` · paper · 2022 · Constitutional AI: Harmlessness from AI Feedback — Yuntao Bai et al.；预印本；Constitutional AI 与 RLAIF https://arxiv.org/abs/2212.08073
- `debate-2018` · paper · 2018 · AI safety via debate — Geoffrey Irving et al.；预印本；AI safety via debate https://arxiv.org/abs/1805.00899
- `dpo-2023` · paper · 2023 · Direct Preference Optimization: Your Language Model is Secretly a Reward Model — Rafael Rafailov et al.；同行评议；DPO 原始论文与隐式奖励推导 https://arxiv.org/abs/2305.18290
- `rlhf-survey-2023` · survey · 2023 · A Survey of Reinforcement Learning from Human Feedback — Timo Kaufmann et al.；综述/预印本；RLHF 组件与方法的系统梳理 https://arxiv.org/abs/2312.14925
- `weak-to-strong-2023` · paper · 2023 · Weak-to-Strong Generalization: Eliciting Strong Capabilities With Weak Supervision — Collin Burns et al.；同行评议；弱到强泛化 https://arxiv.org/abs/2312.09390

## 技术演进上下文

- 阶段「理论基础」：监督微调把指令遵循表述为条件分布拟合；偏好学习进一步假设成对判断来自潜在标量奖励（Bradley–Terry），RLHF 在 KL 正则下求解最优策略，形成“奖励模型 + 策略优化”的框架，也为 DPO 的隐式奖励闭式推导与对齐理论中的可辨识性讨论提供出发点。（局限：偏好可传递、标量效用可表示与离线分布一致等假设在真实数据中常被违反。）
- 阶段「技术突破」：2022–2023 年出现两条突破：DPO 利用 KL 正则最优策略的闭式关系，把偏好优化化成仅依赖策略与参考模型对数概率的监督式损失，省去显式 RM 与在线 RL；Constitutional AI 与 RLAIF 用模型反馈及书面宪法替代大部分人工标注，显著降低成本并提供显式的规范控制入口。（局限：离线 DPO 缺少探索、易受分布偏移与长度偏置影响；AI 反馈继承裁判模型偏差并可能被规范漏洞绕过。）
- 阶段「前沿探索」：2025–2026 年前沿集中在可扩展监督与规范推理：Deliberative Alignment 让模型显式推理安全规范后再回答，debate 与弱到强泛化探索能力超越监督者时的监督信号，自博弈与合成数据持续扩充偏好与可验证数据，推理强化学习与偏好优化开始在同一后训练流水线中协同。（局限：这些方法多在小规模或特定规范下验证，面临欺骗性对齐、规范解释不一致与监督失效的风险。）
- 阶段「开放问题」：开放问题包括：在偏好异质与不可传递时如何定义可操作的对齐目标？能否用可验证指标同时约束奖励 hacking、长度偏置与过度拒答？多阶段后训练的能力回退如何分解为数据、算法与优化噪声？弱到强与辩论式监督在真正超越监督者的模型上是否仍有可靠增益？（局限：现有基准难以覆盖部署长尾，理论假设与工程实践之间仍缺少可证伪的闭环验证。）

## 岗位路径出现位置

- 大模型数据工程师（`data`）：先修知识
- 大模型后训练工程师（`posttraining`）：核心阶段 · 对齐规范、行为控制与安全后训练
- 大模型算法研究员（`researcher`）：核心阶段 · 模型理论、推理边界与实验方法
- AI 评估与安全工程师（`eval-safety`）：先修知识
- 对齐与可解释性研究员（`alignment-research`）：核心阶段 · 偏好学习与行为控制

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

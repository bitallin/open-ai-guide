# 写作简报 · 后训练评估与能力回退

- 主题 ID：`core.posttrain.eval`
- 所属方向：`core.posttrain` · 后训练与对齐
- 主题页文件：`src/content/handbook/core/posttrain/eval.md`
- 单元目录：`src/content/handbook/core/posttrain/eval/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.posttrain.sft, fnd.ml.statistics
- 相关主题：ev.eval.benchmarks, ev.eval.safety, core.posttrain.behavior, core.pretrain.eval
- 方向调研笔记：`docs/core-theory/research/core.posttrain.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

后训练评估衡量模型是否更有用、更安全、更遵循指令，也检查它在获得新行为时是否损失原有能力。评估对象横跨能力基准、指令遵循、人评与 LLM 裁判、安全红队和校准；关键问题是基准污染、裁判偏差、指标能否预测部署效果，以及如何公平比较 SFT、DPO、RLHF 与 RLVR 等配方的消融与能力回退。

## 本模块知识单元（按顺序写独立文件）

### 1. 评估维度：能力、指令遵循、安全与校准（`core.posttrain.eval.axes`）
- 文件：`src/content/handbook/core/posttrain/eval/axes.md`
- order：1
- 摘要：后训练评估至少覆盖四类维度：知识与推理、代码、数学等能力基准确认能力未退步；指令遵循检查格式与约束遵守；安全红队覆盖有害请求与越狱；校准与不确定性评估输出置信是否匹配正确率。不同配方可能在维度间此消彼长，必须同时报告而不能只展示单一胜率。
- 必须覆盖的要点：
  - 能力基准需随机化顺序、使用留出题并检测污染；否则 SFT 与 RLVR 的收益可能来自记忆而非泛化
  - 指令遵循可用细粒度约束集（长度、格式、禁止项）与自动检验，避免只看整体胜率
  - 安全检查应同时包含直接有害请求、越狱模板、边缘良性请求与多轮升级，报告分层结果
  - 校准与拒答概率反映模型是否“知道自己不会”，对高风险部署与路由决策至关重要
- 绑定来源 ID：tulu3-2024、xstest-2023

### 2. 能力回退、对齐税与灾难性遗忘（`core.posttrain.eval.regression`）
- 文件：`src/content/handbook/core/posttrain/eval/regression.md`
- order：2
- 摘要：后训练在提升对齐的同时可能降低基座能力，尤其是推理、多语言、长尾知识和代码；这类代价常称对齐税。原因包括分布收窄、格式过拟合、偏好数据偏置与过度优化。LIMA 的表层对齐假说提示少量数据通常不破坏能力，但大规模安全与偏好训练、量化或持续 RL 可能造成明显遗忘。
- 必须覆盖的要点：
  - 能力回退需用同版本基座与固定评测比较，并区分格式适配收益与真实能力变化
  - 安全训练若只有拒答样本，会稀释知识分布并带来假拒答与推理退化，需混合数据与回放
  - 灾难性遗忘可用 KL 正则、冻结部分参数、数据回放与多任务混合缓解
  - 应追踪训练全程的基准确率曲线、长度分布与熵，而不是只在最后 checkpoint 评估
- 绑定来源 ID：lima-2023、casper-2023

### 3. 人评、LLM-as-a-Judge 与基准（`core.posttrain.eval.methods`）
- 文件：`src/content/handbook/core/posttrain/eval/methods.md`
- order：3
- 摘要：后训练评估依赖人评、自动基准与 LLM 裁判三类信号的组合。人评最贴近真实偏好但昂贵且主观；自动基准可复现但易被优化和污染；LLM 裁判可扩展但存在位置偏差、长度偏差、自我偏好与对参考答案的敏感性。可靠评估需要多信号三角验证与置信区间。
- 必须覆盖的要点：
  - 成对盲评与随机顺序可减轻位置偏差，但仍需多人标注、一致性统计与样本量规划
  - LLM 裁判要报告裁判模型、提示模板、温度与偏差审计，避免用与策略同源的模型自评
  - 基准分数需给出标准误与重复运行方差；小样本提示级差异可能不显著
  - 静态基准分数与部署胜率可能脱节，应加入领域任务、多轮对话与真实用户分布评估
- 绑定来源 ID：rlhf-book-2024、tulu3-2024

### 4. 后训练实验协议与配方消融（`core.posttrain.eval.protocol`）
- 文件：`src/content/handbook/core/posttrain/eval/protocol.md`
- order：4
- 摘要：公平的后训练研究需要固定基座、数据去污染、控制计算预算并隔离变量：数据配方、训练算法、参考模型与评测集都应有明确版本与消融。Tulu 3 把后训练拆成偏好微调、可验证奖励 RL 与 RLHF 的独立组件比较；Llama 3 的多轮流程还展示了各阶段在能力与安全上的复利与冲突。
- 必须覆盖的要点：
  - 实验网格要匹配数据量、训练 token 与计算预算，否则算法比较会把预算差异误读为方法优势
  - 需报告训练数据来源、许可、去重与基准污染检查；否则跨论文结果不可比
  - 消融应分别考察算法本身、数据配方与超参（β、KL、学习率、长度惩罚）的交互作用
  - 最终报告应包含失败案例、训练不稳定性、能力回退与安全指标，而非只选最佳 checkpoint
- 绑定来源 ID：tulu3-2024、llama3-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `tulu3-2024` · report · 2024 · Tulu 3: Pushing Frontiers in Open Language Model Post-Training — Nathan Lambert et al.；技术报告/预印本；开源后训练配方、数据与消融 https://arxiv.org/abs/2411.15124
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783
- `cs336-2025` · course · 2025 · Stanford CS336: Language Modeling from Scratch (Spring 2025) — Stanford University；课程；覆盖预训练、后训练与 RL 的公开讲义与作业 https://stanford-cs336.github.io/spring2025/

单元绑定来源：
- `casper-2023` · survey · 2023 · Open Problems and Fundamental Limitations of Reinforcement Learning from Human Feedback — Stephen Casper et al.；综述；RLHF 的开放问题与局限 https://arxiv.org/abs/2307.15217
- `lima-2023` · paper · 2023 · LIMA: Less Is More for Alignment — Chunting Zhou et al.；同行评议；1000 条精选样本与表层对齐假说 https://arxiv.org/abs/2305.11206
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783
- `rlhf-book-2024` · book · 2024 · The RLHF Book — Nathan Lambert；开源教材（Web 版持续更新）；系统整理 RLHF 与后训练实践 https://rlhfbook.com/
- `tulu3-2024` · report · 2024 · Tulu 3: Pushing Frontiers in Open Language Model Post-Training — Nathan Lambert et al.；技术报告/预印本；开源后训练配方、数据与消融 https://arxiv.org/abs/2411.15124
- `xstest-2023` · paper · 2023 · XSTest: A Test Suite for Identifying Exaggerated Safety Behaviours in Large Language Models — Paul Röttger et al.；同行评议；过度拒答评测套件 https://arxiv.org/abs/2308.01263

## 技术演进上下文

- 阶段「当前主流」：2024–2025 年的开源与工业配方趋于多阶段流水线：持续预训练与 SFT 之后，组合偏好优化、可验证奖励强化学习与安全微调；Tulu 3、Llama 3 等报告公开数据配比、KL 调度与逐阶段消融，评估也从单一胜率扩展到能力回退、安全红队与校准，并强调训练数据的透明度。（局限：阶段叠加造成归因困难，能力税、过度拒答与奖励过优化随规模和优化强度放大。）
- 阶段「前沿探索」：2025–2026 年前沿集中在可扩展监督与规范推理：Deliberative Alignment 让模型显式推理安全规范后再回答，debate 与弱到强泛化探索能力超越监督者时的监督信号，自博弈与合成数据持续扩充偏好与可验证数据，推理强化学习与偏好优化开始在同一后训练流水线中协同。（局限：这些方法多在小规模或特定规范下验证，面临欺骗性对齐、规范解释不一致与监督失效的风险。）
- 阶段「开放问题」：开放问题包括：在偏好异质与不可传递时如何定义可操作的对齐目标？能否用可验证指标同时约束奖励 hacking、长度偏置与过度拒答？多阶段后训练的能力回退如何分解为数据、算法与优化噪声？弱到强与辩论式监督在真正超越监督者的模型上是否仍有可靠增益？（局限：现有基准难以覆盖部署长尾，理论假设与工程实践之间仍缺少可证伪的闭环验证。）

## 岗位路径出现位置

- 大模型后训练工程师（`posttraining`）：核心阶段 · 对齐规范、行为控制与安全后训练
- AI 评估与安全工程师（`eval-safety`）：核心阶段 · 专项与领域评估

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

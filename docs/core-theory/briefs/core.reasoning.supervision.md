# 写作简报 · 过程监督与结果监督

- 主题 ID：`core.reasoning.supervision`
- 所属方向：`core.reasoning` · 推理能力与 Test-Time Scaling
- 主题页文件：`src/content/handbook/core/reasoning/supervision.md`
- 单元目录：`src/content/handbook/core/reasoning/supervision/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.reasoning.cot, core.posttrain.reward
- 相关主题：core.reasoning.verifier, core.reasoning.search, core.rl.rlvr, core.reasoning.rl
- 方向调研笔记：`docs/core-theory/research/core.reasoning.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

训练推理器或验证器时，监督信号可以只标注最终答案（结果监督 ORM），也可以标注每一步是否正确（过程监督 PRM）。PRM800K 等工作显示过程监督更利于可靠验证与信用分配，但步骤标注昂贵，如何自动生成与使用过程奖励成为后续焦点。

## 本模块知识单元（按顺序写独立文件）

### 1. 结果监督与最终答案验证器（`core.reasoning.supervision.orm`）
- 文件：`src/content/handbook/core/reasoning/supervision/orm.md`
- order：1
- 摘要：结果监督只依据最终答案是否正确给出二值奖励，训练出的 ORM 用于重排序或作为 RLHF 奖励。它易于自动获得且与任务目标一致，但把多步过程压缩为单一信号，难以定位中间错误。
- 必须覆盖的要点：
  - Cobbe 等人的验证器在生成后对完整解答打分，用于 Best-of-N 重排
  - 标签来自答案匹配，无需人工标注步骤，可随采样规模自动扩展
  - 稀疏信用分配导致早期错误与最终失败难以对应，验证器易被表面特征欺骗
  - 结果奖励在 RL 中容易产生奖励黑客，如冗长、格式投机或错误推理蒙对答案
- 绑定来源 ID：cobbe-2021-verifier

### 2. 过程监督与步骤级奖励（`core.reasoning.supervision.prm`）
- 文件：`src/content/handbook/core/reasoning/supervision/prm.md`
- order：2
- 摘要：过程监督对推理链每一步标注正误并训练 PRM。PRM800K 以约 80 万条人工步骤标签支撑 Let's Verify，使较小模型在 MATH 上以更少采样达到更高准确率。
- 必须覆盖的要点：
  - PRM800K 含约 80 万条人工步骤标签，覆盖 12 万条生成解答
  - 过程监督相比结果监督在最终答案正确率上更优，且对训练集外题目更稳健
  - 摘要评分与最佳步骤聚合时，PRM 可同时用于重排和步级搜索
  - 人工过程标注成本高、标注一致性难保证，且步骤定义与切分方式影响可用性
- 绑定来源 ID：lets-verify-2023、uesato-2023-process

### 3. 自动过程标注与无监督 PRM（`core.reasoning.supervision.auto`）
- 文件：`src/content/handbook/core/reasoning/supervision/auto.md`
- order：3
- 摘要：为避免人工标注，Math-Shepherd 等方法用蒙特卡洛补全估计每个步骤通向正确答案的概率，自动生成过程标签；也有工作用模型自我评估或采样一致性替代人工步骤监督。
- 必须覆盖的要点：
  - 对前缀步骤做多次补全采样，以“从该步出发求出正确答案的比例”作为步骤价值
  - 完成模型与验证模型可相互迭代，形成不依赖人工标签的强化闭环
  - 过程标签本质是估计值，方差高时会把错误步骤标为高价值，放大噪声
  - 自动 PRM 与策略模型同源可能导致自信盲区，需要独立验证与校准
- 绑定来源 ID：math-shepherd-2023

### 4. PRM 与 ORM 的取舍与评测陷阱（`core.reasoning.supervision.compare`）
- 文件：`src/content/handbook/core/reasoning/supervision/compare.md`
- order：4
- 摘要：两类监督并非简单替代：PRM 提供更细信用与更强测试时引导，但更依赖步骤分布和标注质量；ORM 简单、通用，却对过程不敏感。比较时还要区分训练信号与推理时选择器的角色。
- 必须覆盖的要点：
  - Uesato 等人的受控对比显示过程反馈在多数设置下优于结果反馈，但差距依赖任务
  - PRM 在跨任务/跨策略泛化上可能退化，步骤级错误会级联影响整链打分
  - 用 PRM 做训练奖励时须防止其过优化，需正则、截断或与结果奖励混合
  - 报告结果应控制模型规模、采样数、答案抽取与验证器预算等混杂因素
- 绑定来源 ID：uesato-2023-process、lets-verify-2023

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `lets-verify-2023` · paper · 2023 · Let's Verify Step by Step — Hunter Lightman et al.；同行评议（ICLR 2024）；过程监督与过程奖励模型 https://arxiv.org/abs/2305.20050
- `uesato-2023-process` · paper · 2023 · Solving math word problems with process- and outcome-based feedback — Uesato et al.；预印本；系统对比过程监督与结果监督反馈 https://arxiv.org/abs/2211.14275
- `math-shepherd-2023` · paper · 2023 · Math-Shepherd: Verify and Reinforce LLMs Step-by-step without Human Annotations — Wang et al.；同行评议；用补全采样自动构造步骤级标签 https://arxiv.org/abs/2312.08935

单元绑定来源：
- `cobbe-2021-verifier` · paper · 2021 · Training Verifiers to Solve Math Word Problems — Cobbe et al.；预印本；提出 GSM8K 与结果验证器（ORM）及 Best-of-N 重排序 https://arxiv.org/abs/2110.14168
- `lets-verify-2023` · paper · 2023 · Let's Verify Step by Step — Hunter Lightman et al.；同行评议（ICLR 2024）；过程监督与过程奖励模型 https://arxiv.org/abs/2305.20050
- `math-shepherd-2023` · paper · 2023 · Math-Shepherd: Verify and Reinforce LLMs Step-by-step without Human Annotations — Wang et al.；同行评议；用补全采样自动构造步骤级标签 https://arxiv.org/abs/2312.08935
- `uesato-2023-process` · paper · 2023 · Solving math word problems with process- and outcome-based feedback — Uesato et al.；预印本；系统对比过程监督与结果监督反馈 https://arxiv.org/abs/2211.14275

## 技术演进上下文

- 阶段「理论基础」：语言模型按 token 条件概率分解序列，生成长度为推理提供额外前向计算；从概率角度，多次采样可近似边缘化潜在推理路径，验证器可视为对候选解的条件概率估计，强化学习则把推理过程视为带终局奖励的序列决策。（局限：理论只说明“可能”，未给出采样、验证与长度之间的最优预算分配，也难以刻画推理文本与内部计算的因果对应。）
- 阶段「核心瓶颈」：单条 CoT 的中间错误无法定位，结果监督只在最终答案上给稀疏奖励；自我修正缺少外部反馈而难以奏效；并行采样的 pass@k 覆盖提升无法自动转化为 maj@k 准确率，人类步骤标注又昂贵又难扩展。（局限：验证器可靠性、过程标注成本与选择瓶颈限制了测试时计算的收益，模型还会用表面格式投机奖励。）
- 阶段「技术突破」：Let's Verify Step by Step 的 PRM800K 证明过程监督可训练更强验证器，Math-Shepherd 自动化步骤标注；STaR/ReST^EM 用拒绝采样自训练；DeepSeek-R1-Zero 与 Kimi k1.5 以可验证奖励和简化 RL 训练出长 CoT，Snell 等人则表明按难度分配测试时计算可胜过大模型。（局限：突破集中在数学、代码等可验证域，RL 奖励可被投机、训练成本高，且长 CoT 带来显著推理开销。）
- 阶段「前沿探索」：2025–2026 的前沿包括：长 CoT 与测试时扩展的 scaling law、按难度自适应预算与过度思考抑制、过程奖励与验证器的自动扩展、工具集成与环境交互 RL、无数据自我博弈，以及 CoT 忠实性和推理模型安全监控。（局限：许多结论来自特定基准与受控任务，跨域泛化与规模化可复现性尚未解决，忠实性监控假设受到实证挑战。）

## 岗位路径出现位置

- 大模型后训练工程师（`posttraining`）：核心阶段 · 推理能力强化与验证器
- 强化学习工程师（`rl`）：核心阶段 · LLM 强化学习与推理

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

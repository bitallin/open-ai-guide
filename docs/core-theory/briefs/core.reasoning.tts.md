# 写作简报 · Test-Time Scaling

- 主题 ID：`core.reasoning.tts`
- 所属方向：`core.reasoning` · 推理能力与 Test-Time Scaling
- 主题页文件：`src/content/handbook/core/reasoning/tts.md`
- 单元目录：`src/content/handbook/core/reasoning/tts/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.reasoning.search, core.reasoning.cot
- 相关主题：core.reasoning.rl, core.reasoning.verifier, sys.inf.serving, ev.eval.benchmarks
- 方向调研笔记：`docs/core-theory/research/core.reasoning.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

Test-Time Scaling 研究如何把推理阶段额外计算转化为准确率：可分为并行轴（多次采样、投票/搜索）与顺序轴（生成更长的思维链），并受预算分配、长度控制与过度思考制约。pass@k 与 maj@k 的差异揭示了覆盖率与选择率的根本区别。

## 本模块知识单元（按顺序写独立文件）

### 1. 推理时扩展的两条轴与计算最优（`core.reasoning.tts.axes`）
- 文件：`src/content/handbook/core/reasoning/tts/axes.md`
- order：1
- 摘要：推理预算可花在并行采样或顺序延长思维链上。Snell 等人显示，按难度自适应的 compute-optimal 分配能用较小模型超过大模型，且两轴最优配比随难度变化。
- 必须覆盖的要点：
  - 并行轴通过多次采样获得覆盖，顺序轴通过更长推导与自我修订改善单条答案
  - 简单题上顺序扩展的边际收益高，难题上并行搜索与验证器更重要
  - 最优策略须由难度预测器路由，固定“一律多采样”或“一律长思考”都次优
  - 扩展收益会饱和，验证器与答案聚合能力成为瓶颈
- 绑定来源 ID：snell-2024-tts

### 2. pass@k、maj@k 与采样覆盖（`core.reasoning.tts.passmaj`）
- 文件：`src/content/handbook/core/reasoning/tts/passmaj.md`
- order：2
- 摘要：pass@k 衡量 k 次采样至少一次正确的覆盖；maj@k 对多数答案投票衡量准确率。重复采样使 pass@k 上升，但 maj@k 与 Best-of-N 会因选择困难饱和。
- 必须覆盖的要点：
  - pass@k 是无偏覆盖指标，只要单次成功概率大于零，k 足够大时趋于 1
  - maj@k 要求错误答案分散、正确答案汇聚，否则投票增益有限
  - Large Language Monkeys 在代码与数学上显示 pass@k 随采样数幂律提升
  - 把 pass@k 的提升转化为可用答案，需要验证器、测试执行或训练过的选择器
- 绑定来源 ID：monkeys-2024、wang-2022-sc

### 3. 长思维链与 budget forcing（`core.reasoning.tts.longcot`）
- 文件：`src/content/handbook/core/reasoning/tts/longcot.md`
- order：3
- 摘要：长 CoT 会生成长达数十倍 token 的思考；budget forcing 在解码时注入“Wait”或提前终止以控制长度，s1 用精选数据与简单方法验证了可控长度扩展。
- 必须覆盖的要点：
  - 预算控制可在解码期注入延续语或终止符，无需重新训练模型
  - 顺序扩展要求模型具备自我检查与纠错行为，否则只是拉长错误路径
  - 训练方法上可用长度奖励、截断与 SFT 数据分布塑造思考长度
  - 长 CoT 的训练与推理成本高，需明确质量—长度曲线而非盲目延长
- 绑定来源 ID：s1-2025、longcot-survey-2025

### 4. 过度思考、效率与能力边界（`core.reasoning.tts.overthink`）
- 文件：`src/content/handbook/core/reasoning/tts/overthink.md`
- order：4
- 摘要：推理模型常在简单题上生成冗余步骤，浪费延迟与成本；受控实验还显示复杂度超过阈值后准确率可能下降。效率与能力边界共同界定 test-time scaling 的有效区间。
- 必须覆盖的要点：
  - 过度思考表现为简单题也生成远超必要的推理，且更正机会有限
  - 效率方法包括长度惩罚、动态早停、模式路由与推理压缩
  - 受控谜题实验显示复杂度升高时推理模型崩溃，甚至不及其无推理基线
  - 该结论受任务设计与提示影响存在争议，但凸显长度不等于能力的风险
- 绑定来源 ID：overthinking-2024、efficient-reasoning-survey-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `snell-2024-tts` · paper · 2024 · Scaling LLM Test-Time Compute Optimally can be More Effective than Scaling Model Parameters — Snell et al.；同行评议；推理时 compute 的两种轴与 compute-optimal 分配 https://arxiv.org/abs/2408.03314
- `monkeys-2024` · paper · 2024 · Large Language Monkeys: Scaling Inference Compute with Repeated Sampling — Brown et al.；预印本；重复采样下 pass@k 随覆盖扩展而持续提升 https://arxiv.org/abs/2407.21787
- `s1-2025` · paper · 2025 · s1: Simple test-time scaling — Muennighoff et al.；预印本；1000 条精选样本与 budget forcing 强行延长思考 https://arxiv.org/abs/2501.19393

单元绑定来源：
- `efficient-reasoning-survey-2025` · survey · 2025 · Stop Overthinking: A Survey on Efficient Reasoning for Large Language Models — Qu et al.；综述；系统梳理推理长度压缩与高效推理方法 https://arxiv.org/abs/2503.16419
- `longcot-survey-2025` · survey · 2025 · Towards Reasoning Era: A Survey of Long Chain-of-Thought for Reasoning Large Language Models — Chen et al.；综述；长 CoT 的特征、训练范式、测试时扩展与开放问题 https://arxiv.org/abs/2503.09567
- `monkeys-2024` · paper · 2024 · Large Language Monkeys: Scaling Inference Compute with Repeated Sampling — Brown et al.；预印本；重复采样下 pass@k 随覆盖扩展而持续提升 https://arxiv.org/abs/2407.21787
- `overthinking-2024` · paper · 2024 · Do NOT Think That Much for 2+3=? On the Overthinking of o1-Like LLMs — Chen et al.；同行评议；量化 o1 类模型的过度思考与效率指标 https://arxiv.org/abs/2412.21187
- `s1-2025` · paper · 2025 · s1: Simple test-time scaling — Muennighoff et al.；预印本；1000 条精选样本与 budget forcing 强行延长思考 https://arxiv.org/abs/2501.19393
- `snell-2024-tts` · paper · 2024 · Scaling LLM Test-Time Compute Optimally can be More Effective than Scaling Model Parameters — Snell et al.；同行评议；推理时 compute 的两种轴与 compute-optimal 分配 https://arxiv.org/abs/2408.03314
- `wang-2022-sc` · paper · 2022 · Self-Consistency Improves Chain of Thought Reasoning in Language Models — Wang et al.；同行评议；自洽性采样与边缘化投票 https://arxiv.org/abs/2203.11171

## 技术演进上下文

- 阶段「技术突破」：Let's Verify Step by Step 的 PRM800K 证明过程监督可训练更强验证器，Math-Shepherd 自动化步骤标注；STaR/ReST^EM 用拒绝采样自训练；DeepSeek-R1-Zero 与 Kimi k1.5 以可验证奖励和简化 RL 训练出长 CoT，Snell 等人则表明按难度分配测试时计算可胜过大模型。（局限：突破集中在数学、代码等可验证域，RL 奖励可被投机、训练成本高，且长 CoT 带来显著推理开销。）
- 阶段「方法分化」：路线一沿提示与搜索扩展，用 CoT、自洽性、ToT、验证器重排提升现成模型；路线二用 RLVR 与长 CoT 训练改变模型能力本身。监督上分化为过程奖励 PRM 与结果奖励 ORM，测试时扩展分化为并行采样与顺序长思考。（局限：路线各有适用域：提示式受基座能力上限约束，RL 式依赖可验证奖励，PRM 泛化弱、ORM 选择差。）
- 阶段「当前主流」：主流推理系统采用混合配方：基座先做长 CoT 冷启动与 SFT，再用 RLVR 强化，推理时按预算使用长思维链、验证器、Best-of-N 与工具调用；s1/budget forcing 与 Qwen3 等探索思考/非思考模式切换，效率方法开始进入产品。（局限：系统复杂、成本高且难复现，各阶段贡献难以归因；验证器与奖励模型可能过拟合评测分布，长度控制仍是人工调参。）
- 阶段「前沿探索」：2025–2026 的前沿包括：长 CoT 与测试时扩展的 scaling law、按难度自适应预算与过度思考抑制、过程奖励与验证器的自动扩展、工具集成与环境交互 RL、无数据自我博弈，以及 CoT 忠实性和推理模型安全监控。（局限：许多结论来自特定基准与受控任务，跨域泛化与规模化可复现性尚未解决，忠实性监控假设受到实证挑战。）
- 阶段「开放问题」：关键未决问题包括：固定 token/FLOP 预算下顺序长 CoT 与并行采样如何最优切换；如何训练能随采样规模扩展的验证器；RLVR 能否从数学代码迁移到开放域而不损害通用能力；以及 CoT 在何种条件下可作为可信的监控接口。（局限：现有证据多来自小规模或单一基准，缺乏统一计算口径与忠实性度量，答案仍将随模型与任务而变化。）

## 岗位路径出现位置

- 大模型后训练工程师（`posttraining`）：前沿 · 推理后训练前沿
- 强化学习工程师（`rl`）：进阶 · 样例效率、搜索与决策
- 推理优化工程师（`inference`）：前沿 · 推理时计算的调度

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

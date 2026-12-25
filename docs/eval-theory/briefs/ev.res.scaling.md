# 写作简报 · 小规模实验与规模化外推

- 主题 ID：`ev.res.scaling`
- 所属方向：`ev.res` · 科学研究方法与实验理论
- 主题页文件：`src/content/handbook/eval/res/scaling.md`
- 单元目录：`src/content/handbook/eval/res/scaling/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：ev.res.experiment, core.pretrain.scaling
- 相关主题：ev.res.stats, ev.eval.theory, core.reasoning.limits, ev.res.repro, core.pretrain.eval
- 方向调研笔记：`docs/eval-theory/research/ev.res.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

小模型和小数据实验便宜、迭代快，但结论能否外推到大规模是核心问题。主题覆盖缩放律拟合、计算最优与数据受限训练、涌现能力争议、迁移与代理指标，以及外推误差；核心争议是平滑缩放律是否足以预测下游能力，以及不连续指标是否会制造虚假“涌现”。

## 本模块知识单元（按顺序写独立文件）

### 1. 缩放律：幂律、拟合与外推（`ev.res.scaling.laws`）
- 文件：`src/content/handbook/eval/res/scaling/laws.md`
- order：1
- 摘要：Kaplan 等发现语言模型损失随参数量、数据量和算力平滑呈幂律，可用小规模拟合外推。缩放律拟合区间、常数和指数决定外推可信度；它预测的是平均损失，不等于下游任务、安全行为或推理能力同步改善，超区间外推需谨慎。
- 必须覆盖的要点：
  - 损失随参数量、数据量与训练算力呈平滑幂律，可拟合后预测更大规模
  - 拟合区间、常数与指数不确定性决定外推可信度，超出区间风险高
  - 预测的是平均交叉熵损失，不等于下游任务能力、安全或校准同步提升
  - 应报告拟合数据、参数置信区间与残差，支持独立复现
  - 观测缩放与训练时程/推理成本会改变外推结论；需报告拟合区间、残差与下游能力≠损失的边界
- 绑定来源 ID：kaplan-2020、chinchilla-2022、observational-scaling-2024、beyond-horizon-2024

### 2. 计算最优与数据受限训练（`ev.res.scaling.compute`）
- 文件：`src/content/handbook/eval/res/scaling/compute.md`
- order：2
- 摘要：Chinchilla 指出在固定算力下参数量与训练 token 应按比例扩展，许多早期大模型训练不足。数据受限时，重复数据收益递减，需要权衡模型大小、重复次数与算力；缩放律随数据分布、架构、优化器与正则化变化，不能跨设置照搬。
- 必须覆盖的要点：
  - Chinchilla 计算最优：固定算力下参数与训练 token 同步扩展，原模型训练不足
  - 数据受限时重复训练收益递减，需要权衡模型规模、重复次数与算力
  - 缩放律依赖数据分布、架构、优化器与正则化，跨设置外推需重新拟合
  - 小规模实验应匹配目标的数据/参数/算力配比，而非只放大模型
  - 推理成本感知训练、固定预算训练时程与低精度缩放修正最优模型尺寸；模型裁剪/升级策略也需纳入
- 绑定来源 ID：chinchilla-2022、data-constrained-2023、inference-optimal-2024、precision-scaling-2024、upcycling-2025

### 3. 涌现能力争议与指标伪影（`ev.res.scaling.emergent`）
- 文件：`src/content/handbook/eval/res/scaling/emergent.md`
- order：3
- 摘要：Wei 等报告某些能力在小模型近随机、大模型突然出现；Schaeffer 等指出“涌现”可能来自不连续指标（如精确匹配）和阈值选择。用连续指标时能力常平滑提升；任务难度、评测分辨率与答案格式会改变观察结果，外推需多指标与多阈值验证。
- 必须覆盖的要点：
  - 涌现报告：部分任务在小模型接近随机、大模型突然达到较高准确率
  - 指标伪影：精确匹配、全对才得分等不连续指标会制造“突然跃升”
  - 改用连续指标或多阈值，能力常呈平滑提升；结论依赖度量选择
  - 外推应报告多指标、多个难度层级与不确定性，避免宣称跳跃必然发生
  - 重复运行与口径不确定性会改变「涌现」判断；不连续指标的阈值选择需做敏感性分析与置信区间
- 绑定来源 ID：emergent-2022、mirage-2023、errorbars-2024

### 4. 代理指标、排名稳定性与外推误差（`ev.res.scaling.proxy`）
- 文件：`src/content/handbook/eval/res/scaling/proxy.md`
- order：4
- 摘要：小模型/小数据实验常作为方法筛选代理，但方法排名可能随规模反转。需检验不同规模/数据量下排名相关性；架构、优化器与数据配比的影响会随规模变化，需做交叉消融。外推还应报告拟合误差、分布偏移与外推区间，多任务分别拟合。
- 必须覆盖的要点：
  - 小规模代理实验可能发生排名反转，需检验跨规模排名稳定性与相关性
  - 架构、优化器与数据配比的影响随规模变化，需做跨规模交叉消融
  - 外推需报告拟合区间、残差、分布偏移与多任务分别拟合结果
  - 公开训练日志、算力配比与拟合代码，支持社区独立复核缩放预测
  - 测试时/推理缩放与重复采样改变代理排名；需报告等预算、验证器质量与跨规模排名相关性
- 绑定来源 ID：scalingtransfer-2021、errorbars-2024、snell-2024-tts、monkeys-2024、s1-2025

### 5. 推理/测试时扩展、能力预测与外推不确定性（`ev.res.scaling.forecast`）
- 文件：`src/content/handbook/eval/res/scaling/forecast.md`
- order：5
- 摘要：2024–2026 缩放研究从预训练参数/数据扩展到推理（测试时）计算、重复采样、RL 与推理成本感知训练。本单元讲如何从少规模观测外推、如何量化拟合与外推不确定性、如何评估预测未来能力的主张，以及缩放结论的证据边界。
- 必须覆盖的要点：
  - 测试时或推理缩放：增加采样或推理步数可在特定任务上等效扩大参数，但收益依任务、验证器与预算
  - 训练与推理成本权衡：推理感知最优、固定预算训练时程、低精度缩放改变最优模型尺寸结论
  - 外推方法：观测缩放律用少量模型拟合下游能力，但依赖模型池代表性、指标与任务分布；需报告拟合区间、残差与分布偏移
  - 重复采样与验证器：pass@k 或覆盖提升依赖验证器选择，需报告等预算、验证器质量与污染
  - 预测与排名稳定性：专家调查与情景预测是主观/条件性证据；小规模代理排名可随规模反转，需跨规模验证与置信区间
- 绑定来源 ID：snell-2024-tts、ai-forecasts-2024、observational-scaling-2024、inference-optimal-2024、beyond-horizon-2024、precision-scaling-2024、monkeys-2024、s1-2025、kimi-k15-2025、dapo-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `kaplan-2020` · paper · 2020 · Scaling Laws for Neural Language Models — Kaplan et al.；预印本；提出 N/D/C 幂律及早期计算最优外推 https://arxiv.org/abs/2001.08361
- `chinchilla-2022` · paper · 2022 · Training Compute-Optimal Large Language Models — Hoffmann et al.；同行评议（NeurIPS 2022）；修正缩放律为约 20 token/参数，提出 Chinchilla https://arxiv.org/abs/2203.15556
- `mirage-2023` · paper · 2023 · Are Emergent Abilities of Large Language Models a Mirage? — Schaeffer et al.；同行评议（NeurIPS 2023）；指出突现可能源于非线性/不连续指标 https://arxiv.org/abs/2304.15004
- `observational-scaling-2024` · paper · 2024 · Observational Scaling Laws and the Predictability of Language Model Performance — Ruan et al.；同行评议（NeurIPS 2024 Spotlight）；用少量模型观测外推能力，降低缩放实验成本 https://arxiv.org/abs/2405.10938
- `beyond-horizon-2024` · paper · 2024 · Scaling Laws and Compute-Optimal Training Beyond Fixed Training Durations — Hagele et al.；同行评议（NeurIPS 2024 Spotlight）；固定 token 预算下模型尺寸与训练时长的权衡，常数学习率+冷却 https://arxiv.org/abs/2405.18392
- `inference-optimal-2024` · paper · 2024 · Beyond Chinchilla-Optimal: Accounting for Inference in Language Model Scaling Laws — Sardana et al.；同行评议（ICML 2024）；把推理成本纳入缩放决策，提出推理感知的最优配比 https://arxiv.org/abs/2401.00448
- `precision-scaling-2024` · paper · 2024 · Scaling Laws for Precision — Kumar et al.；同行评议（ICLR 2025 Oral）；量化精度对训练与推理缩放律的影响 https://arxiv.org/abs/2411.04330
- `snell-2024-tts` · paper · 2024 · Scaling LLM Test-Time Compute Optimally can be More Effective than Scaling Model Parameters — Snell et al.；同行评议；推理时 compute 的两种轴与 compute-optimal 分配 https://arxiv.org/abs/2408.03314
- `ai-forecasts-2024` · paper · 2024 · Thousands of AI Authors on the Future of AI — Katja Grace, Harlan Stewart, Julia Fabienne Sandkühler et al.；同行评议期刊（JAIR 2025，journal_ref；arXiv 2024）；AI 研究者对 AI 里程碑的预测调查 https://arxiv.org/abs/2401.02843v3
- `data-constrained-2023` · paper · 2023 · Scaling Data-Constrained Language Models — Muennighoff et al.；同行评议（NeurIPS 2023）；重复数据最多约 4 epoch 的价值与衰减 https://arxiv.org/abs/2305.16264
- `upcycling-2025` · paper · 2025 · Scaling Laws for Upcycling Mixture-of-Experts Language Models — Liew et al.；同行评议（ICML 2025）；将稠密模型上循环为 MoE 的缩放行为 https://arxiv.org/abs/2502.03009
- `emergent-2022` · paper · 2022 · Emergent Abilities of Large Language Models — Wei et al.；同行评议（TMLR 2022）；讨论规模到达阈值后能力突现的观测 https://arxiv.org/abs/2206.07682
- `errorbars-2024` · paper · 2024 · Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations — Evan Miller；预印本；评估误差棒与统计方法 https://arxiv.org/abs/2411.00640
- `scalingtransfer-2021` · paper · 2021 · Scaling Laws for Transfer — Danny Hernandez et al.；预印本；迁移缩放律 https://arxiv.org/abs/2102.01293
- `monkeys-2024` · paper · 2024 · Large Language Monkeys: Scaling Inference Compute with Repeated Sampling — Brown et al.；预印本；重复采样下 pass@k 随覆盖扩展而持续提升 https://arxiv.org/abs/2407.21787
- `s1-2025` · paper · 2025 · s1: Simple test-time scaling — Muennighoff et al.；预印本；1000 条精选样本与 budget forcing 强行延长思考 https://arxiv.org/abs/2501.19393
- `kimi-k15-2025` · paper · 2025 · Kimi k1.5: Scaling Reinforcement Learning with LLMs — Kimi Team；技术报告/预印本；无 critic 的简化 RL 与长上下文推理扩展 https://arxiv.org/abs/2501.12599
- `dapo-2025` · report · 2025 · DAPO: An Open-Source LLM Reinforcement Learning System at Scale — Qiying Yu et al.；同行评议（NeurIPS 2025 Poster）；DAPO 四项改进 https://arxiv.org/abs/2503.14476

单元绑定来源：
- `ai-forecasts-2024` · paper · 2024 · Thousands of AI Authors on the Future of AI — Katja Grace, Harlan Stewart, Julia Fabienne Sandkühler et al.；同行评议期刊（JAIR 2025，journal_ref；arXiv 2024）；AI 研究者对 AI 里程碑的预测调查 https://arxiv.org/abs/2401.02843v3
- `beyond-horizon-2024` · paper · 2024 · Scaling Laws and Compute-Optimal Training Beyond Fixed Training Durations — Hagele et al.；同行评议（NeurIPS 2024 Spotlight）；固定 token 预算下模型尺寸与训练时长的权衡，常数学习率+冷却 https://arxiv.org/abs/2405.18392
- `chinchilla-2022` · paper · 2022 · Training Compute-Optimal Large Language Models — Hoffmann et al.；同行评议（NeurIPS 2022）；修正缩放律为约 20 token/参数，提出 Chinchilla https://arxiv.org/abs/2203.15556
- `dapo-2025` · report · 2025 · DAPO: An Open-Source LLM Reinforcement Learning System at Scale — Qiying Yu et al.；同行评议（NeurIPS 2025 Poster）；DAPO 四项改进 https://arxiv.org/abs/2503.14476
- `data-constrained-2023` · paper · 2023 · Scaling Data-Constrained Language Models — Muennighoff et al.；同行评议（NeurIPS 2023）；重复数据最多约 4 epoch 的价值与衰减 https://arxiv.org/abs/2305.16264
- `emergent-2022` · paper · 2022 · Emergent Abilities of Large Language Models — Wei et al.；同行评议（TMLR 2022）；讨论规模到达阈值后能力突现的观测 https://arxiv.org/abs/2206.07682
- `errorbars-2024` · paper · 2024 · Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations — Evan Miller；预印本；评估误差棒与统计方法 https://arxiv.org/abs/2411.00640
- `inference-optimal-2024` · paper · 2024 · Beyond Chinchilla-Optimal: Accounting for Inference in Language Model Scaling Laws — Sardana et al.；同行评议（ICML 2024）；把推理成本纳入缩放决策，提出推理感知的最优配比 https://arxiv.org/abs/2401.00448
- `kaplan-2020` · paper · 2020 · Scaling Laws for Neural Language Models — Kaplan et al.；预印本；提出 N/D/C 幂律及早期计算最优外推 https://arxiv.org/abs/2001.08361
- `kimi-k15-2025` · paper · 2025 · Kimi k1.5: Scaling Reinforcement Learning with LLMs — Kimi Team；技术报告/预印本；无 critic 的简化 RL 与长上下文推理扩展 https://arxiv.org/abs/2501.12599
- `mirage-2023` · paper · 2023 · Are Emergent Abilities of Large Language Models a Mirage? — Schaeffer et al.；同行评议（NeurIPS 2023）；指出突现可能源于非线性/不连续指标 https://arxiv.org/abs/2304.15004
- `monkeys-2024` · paper · 2024 · Large Language Monkeys: Scaling Inference Compute with Repeated Sampling — Brown et al.；预印本；重复采样下 pass@k 随覆盖扩展而持续提升 https://arxiv.org/abs/2407.21787
- `observational-scaling-2024` · paper · 2024 · Observational Scaling Laws and the Predictability of Language Model Performance — Ruan et al.；同行评议（NeurIPS 2024 Spotlight）；用少量模型观测外推能力，降低缩放实验成本 https://arxiv.org/abs/2405.10938
- `precision-scaling-2024` · paper · 2024 · Scaling Laws for Precision — Kumar et al.；同行评议（ICLR 2025 Oral）；量化精度对训练与推理缩放律的影响 https://arxiv.org/abs/2411.04330
- `s1-2025` · paper · 2025 · s1: Simple test-time scaling — Muennighoff et al.；预印本；1000 条精选样本与 budget forcing 强行延长思考 https://arxiv.org/abs/2501.19393
- `scalingtransfer-2021` · paper · 2021 · Scaling Laws for Transfer — Danny Hernandez et al.；预印本；迁移缩放律 https://arxiv.org/abs/2102.01293
- `snell-2024-tts` · paper · 2024 · Scaling LLM Test-Time Compute Optimally can be More Effective than Scaling Model Parameters — Snell et al.；同行评议；推理时 compute 的两种轴与 compute-optimal 分配 https://arxiv.org/abs/2408.03314
- `upcycling-2025` · paper · 2025 · Scaling Laws for Upcycling Mixture-of-Experts Language Models — Liew et al.；同行评议（ICML 2025）；将稠密模型上循环为 MoE 的缩放行为 https://arxiv.org/abs/2502.03009

## 技术演进上下文

- 阶段「方法分化」：研究方法分成并行路线：确认性（预注册、假设检验、复制） vs 探索性（大规模试错、benchmark 驱动）；系统综述/证据分级 vs 快速迭代的 ML 实验；小规模代理实验 vs 大规模缩放验证。不同路线对样本量、报告规范和外部效度的要求不同。（局限：路线之间标准不兼容，探索性发现难以进入系统性证据，小规模结论又难以外推。）
- 阶段「前沿探索」：2025–2026 前沿关注缩放律外推的可信度与拟合 uncertainties、LLM 辅助系统综述与文献筛选的风险、Agent 自动化实验的可审计性、模型评估的可复现性（私有 API 与版本漂移）、数据许可与双重用途审查，以及在开放科学与安全控制之间建立分级发布规范。（局限：自动化研究与 LLM 辅助综述带来幻觉引用、选择性综合与责任归属问题，尚无成熟标准。）
- 阶段「开放问题」：开放问题包括：小规模缩放律在何种区间、指标与数据分布下能可靠外推到前沿规模；如何为 LLM 驱动的研究自动化建立可审计的假设—证据链与复现标准；模型卡/数据卡是否真正改变下游风险决策；以及双重用途研究与开放科学之间如何制定可操作的发布阈值与审查流程。（局限：这些问题涉及方法学、激励结构与制度设计，缺少跨学科长期数据与统一评估。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：前沿 · 数据墙、计算最优与合成数据
- 大模型算法研究员（`researcher`）：核心阶段 · 研究流程与科学交付
- 对齐与可解释性研究员（`alignment-research`）：前沿 · 欺骗、监控与可解释前沿

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

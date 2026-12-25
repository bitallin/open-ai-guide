# 统计显著性与长上下文评估（ev.eval.stats / ev.eval.context）独立复核报告

- 复核日期：2026-12-25
- 复核范围：`ev.eval.stats`（主题页 + `ci`、`compare`、`multiple`、`report`、`adaptive` 5 单元）与 `ev.eval.context`（主题页 + `bench`、`reason`、`position`、`measure` 4 单元），共 11 个 Markdown 文件
- 复核方法：完整通读全部主题页与单元页 + 自动门禁（`check-eval-topic`、`eval-audit`）+ 数值逐项复算 + `sources.json` 元数据核对 + 联网抽查 arXiv 摘要/论文正文与 ACL PDF
- 统计：单元页 9 个；按 `theory-report` 统计，单元页非空白字符约 102,930、汉字约 47,078；含两个主题页共 112,902 字符、50,559 汉字。分主题：`ev.eval.stats` 主题页 4,972 字符/1,682 汉字，单元合计 56,942/23,907；`ev.eval.context` 主题页 5,000/1,799，单元合计 45,988/23,171

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| ev.eval.stats | 主题页 | Pass with fixes（受单元影响） | 主题页自身结构、SVG、导航、来源标注正确；需同步修复单元中的阻断项 |
| ev.eval.stats | ci | Fail（阻断项） | 0.4 pp 与 0.05 pp 数值不符；Wilson 区间误标；二值方差分解重复计项；自测 bootstrap 解释错误 |
| ev.eval.stats | compare | Pass with fixes | 仅 1 条来源方法表述 minor（Koehn 2004 的“符号检验”）；其余推导与复算通过 |
| ev.eval.stats | multiple | Pass | 未发现需修复问题；BH/Holm/Bonferroni、并列与赢家诅咒推导及算例均复算一致 |
| ev.eval.stats | report | Fail（阻断项） | 最优运行分配公式 `n/m=...` 推导错误；标注噪声未纳入方差分解（minor 覆盖问题） |
| ev.eval.stats | adaptive | Fail（阻断项） | 3PL 信息量公式漏 `/(1-c_j)^2`，连带 0.0844/132 等数字错误；Deep CAT、Fair-IRT、IRT for AI Safety 来源描述需校正 |
| ev.eval.context | 主题页 | Pass with fixes | 结构、SVG、导航正确；需同步修复单元事实错误；个别正文引用不在 `eval.json` topic sources 数组（数据一致性 minor） |
| ev.eval.context | bench | Fail（阻断项） | LongBench v2 人类专家成绩写成“约九成”（实为 53.7%）；∞Bench 平均长度 192,640/19.3 万未获来源支持 |
| ev.eval.context | reason | Pass with fixes | 仅 BABILong 的 RAG/长度表述 minor；公式、Wilson 区间、2×2 干扰算例均通过 |
| ev.eval.context | position | Pass | 未发现需修复问题；位置分解、截断改写、DEFF 与聚类算例均复算一致 |
| ev.eval.context | measure | Pass with fixes | 有效长度区间的“逐点反演”文字定义与示例矛盾（major）；成本/KV/prefill 算例全部复算一致 |

统计：blocker 5 条，major 7 条，minor 若干（见第 6 节）。

## 2. 逐单元发现

### ev.eval.stats.ci 把分数当作随机变量：抽样方差与置信区间

- [blocker] `src/content/handbook/eval/eval/stats/ci.md:155` — 原文：“把运行次数从 3 提到 50 只换来约 0.4 pp 的标准误下降”。按同段公式复算，`m=3` 时 `SE = sqrt(0.145024/1000 + 0.04/3000) = 0.012584`（1.258 pp），`m=50` 时 `SE = 0.012076`（1.208 pp），降幅只有 **0.050 pp**（相对约 4.0%），不是 0.4 pp。建议改为“约 0.05 pp（约 4%）”，其余成本论证保留。
- [blocker] `src/content/handbook/eval/eval/stats/ci.md:161` — 原文：“Wilson 区间约为 `[0.392,0.897]`”。按同页 Wilson 公式（`n=10, p_hat=0.7, z=1.96`）复算得 `[0.3968,0.8922]`；`[0.392,0.897]` 实际是 Agresti–Coull 区间（`n_tilde=13.8416, p_tilde=0.64449` 加 `z sqrt(p_tilde(1-p_tilde)/n_tilde)`）。建议改为 `[0.397,0.892]`，或明确写“Agresti–Coull 区间”。
- [major] `src/content/handbook/eval/eval/stats/ci.md:148-155` — 原文：“设 `sigma_w^2=0.04`（同一题两次独立运行结果的条件方差），题目间方差取 `p(1-p)=0.1450`”。若 `Y_ir` 是二值准确率，则 `Var(Y_ir)=p(1-p)=0.145024`，且按方差分解 `Var(Y)=Var(E[Y|题])+E[Var(Y|题)]=sigma_b^2+sigma_w^2`；若 `sigma_w^2=0.04`，只能有 `sigma_b^2=0.105024`，不能同时把它取为 0.145024。当前取值使单次运行总方差变成 `0.185024`，与二项基线 0.145024 不可比。建议二选一：(a) 明确声明 `Y` 为连续/过离散得分并重新说明总方差；(b) 保留二值模型，改为 `sigma_b^2=0.105024` 并重算本段及误区、自测引用（此时 `m=3` 的 SE≈1.088 pp、`m=50`≈1.029 pp）。
- [major] `src/content/handbook/eval/eval/stats/ci.md:210-211` — 自测第 1 题问“二项标准误 1.20 pp，按题 bootstrap 1.60 pp”，答案称“按题 bootstrap 若每题只跑一次且存在运行噪声/题目异质性，经验分布会比插件二项更宽”。对“每题只跑一次”的二值准确率，按题重抽得到 `p*=K/n`、`K~Binomial(n,p_hat)`，其 bootstrap 标准误恰为 `sqrt(p_hat(1-p_hat)/n)=1.20 pp`（同页 `n=10` 例也明确说二者必然一致）；题目异质性已经包含在 Bernoulli 方差 0.145024 中，单次运行也观测不到运行噪声。要让 bootstrap 变宽，必须说明是多运行/嵌套重采样、非线性指标（如宏 F1）或实现/聚类错误。建议改写题目与答案，明确给出“1.60 pp 只能说明统计量/重采样层级不是单一独立二值题均值”的原因。
- [minor] `src/content/handbook/eval/eval/stats/ci.md:146` — “忽略聚类会把区间低估约 20%”：按 2.36 pp 对 2.84 pp 半宽（或 4.72 对 5.68 宽度）计算为约 17%，建议改为“约 17%”。
- [minor] `src/content/handbook/eval/eval/stats/ci.md:89` — “BCa 或基本 bootstrap 的覆盖通常更好”：基本（basic/反射）bootstrap 与百分位同为一阶，并不普遍优于百分位；建议改为“BCa 或学生化 bootstrap 在偏态/小样本下通常更好”，或标明条件。
- [minor/覆盖] `src/content/handbook/eval/eval/stats/ci.md:231` — 覆盖检查声称覆盖“逐题均值/方差”，正文尚未给出“逐题均值与方差应作为报告字段”的明确清单或示例（只在方差分量中涉及 `sigma_b^2, sigma_w^2`）；建议补一个报告清单项或收窄措辞。

其余推导与数字通过：二项 SE/CI、`n=5572` 与 `n=1393`、聚类 DEFF=1.45/`n_eff≈690`、bootstrap 伪代码、`n=10` 的精确二项分布、百分位/正态/Wilson 公式本身、误区与边界均自洽（除上述列出的几项）。

### ev.eval.stats.compare 显著性检验与成对比较

未发现阻断或主要问题。配对差值方差、McNemar 校正与精确 p 值（`a=360,b=70,c=40,d=30` 得 `chi^2=8.182`、`p≈0.0042`、精确 `p≈0.00545`）、连续性校正 `p≈0.0057`、差值 SE/区间、独立公式反例（`z≈2.53, p≈0.0113`）、`rho=0.5` 功效翻转、Monte Carlo 标准误以及自测 1–5 均复算一致；假设与边界（不相交题集、聚类、自适应）交代清楚。

- [minor] `src/content/handbook/eval/eval/stats/compare.md:213` — 原文：“Koehn 的《Statistical Significance Tests for Machine Translation Evaluation》较早把配对 bootstrap/符号检验与多系统比较引入机器翻译评测”。抽查 ACL Anthology `W04-3250` 页面与 PDF 文本，主要方法是 bootstrap resampling（含 paired bootstrap/性能置信界），未检出 sign test/Wilcoxon 的具体方法描述；建议改为“配对 bootstrap 重采样与多系统显著性检验”，或若确需提符号检验则补充准确出处。

### ev.eval.stats.multiple 多重比较、排行榜选择偏差与校正

未发现需修复问题。核验通过：`m=10` 的三方法阈值与 BH q 值（0.010/0.040/0.040/0.075/0.082/0.117/0.171/0.250/0.389/0.600）、`m=720` 与 `m=45` 的阈值、FWER 0.401/0.642/0.871、独立/相关误差下 `M=5/10/20` 的期望最大值 `1.163/1.539/1.867`、5 模型并列阈值与 20 模算例；BH 的 FDR 依赖假设（独立/PRDS）、BY 保守性与预注册边界均明确。

### ev.eval.stats.report 效应量、方差分解、功效与报告规范

- [blocker] `src/content/handbook/eval/eval/stats/report.md:76` — 原文：“最优分配满足 `n/m = (sigma_I/sigma_s) sqrt(c_m/c_n)`”。按同页 `Var = sigma_I^2/n + sigma_s^2/(nm)`、成本 `C=c_n n+c_m nm` 做拉格朗日或固定预算/固定方差优化，均得到 **每题的种子数** `m* = (sigma_s/sigma_I) sqrt(c_n/c_m)`，等价于 `1/m* = (sigma_I/sigma_s) sqrt(c_m/c_n)`；`n` 由预算或目标方差另行决定，`n/m` 不是常数。建议把左式改为 `1/m`（或直接写 `m*=` 式），并保留“`sigma_I` 远大于 `sigma_s` 时少加种子、多加题”的结论。
- [minor/覆盖] `src/content/handbook/eval/eval/stats/report.md:31-41,86` — 两向方差分解只建模模型/题目/模型×题目/重复，标注者噪声在效应量衰减与报告清单中单列；若知识数据 keypoint 2 要求“方差分解区分标注者噪声”，建议在方差模型处补一句“标注噪声另列/另建模”或扩展描述，避免读者以为它已包含在 `SS_重复` 中。

其余检查通过：2×5×2 方差分解（SS=0.45/2.70/0.30/1.50、df 与 MS、方差分量、F=6.0 与配对 t=2.449 的等价性）、示例二效应量/功效/种子分配（1069、974、962）、示例三挑种子与标注噪声、PAC-Bayes-kl 数值（0.04169、R≈0.234）均复算一致；报告清单完整。

### ev.eval.stats.adaptive 项目反应理论、题目标定与自适应测试

- [blocker] `src/content/handbook/eval/eval/stats/adaptive.md:60`（错误波及 `:62`、`:117`、`:137`、`:178`、`:200`，以及 `stats.md:71` 的复算指引） — 原文 3PL 信息量公式为 `I_j(theta)=a_j^2 (P_j-c_j)^2(1-P_j)/P_j`。正确推导：`P'=(1-c)aQ(1-Q)`，`I=(P')^2/[P(1-P)]`；由 `(1-c)Q=P-c`、`(1-c)(1-Q)=1-P` 得
  `I_j(theta)=a_j^2 (P_j-c_j)^2(1-P_j)/[P_j(1-c_j)^2]`。
  原文漏了 `(1-c_j)^2`。示例一 `a=1,b=0,c=0.25,theta=0` 时 `P=0.625`，正确 `I=0.15`（不是 0.0844），与同参数 2PL 的 0.25 相比少 40%；`I>=11.111` 需 `11.111/0.15≈74.07`，即约 **75 题**（不是 132 题）。请同步修正公式、`0.0844`、`132`、3PL 表格行、自测第 2 题与覆盖检查中的数字。
- [major] `src/content/handbook/eval/eval/stats/adaptive.md:80` — 原文：“Deep CAT……用贝叶斯/神经网络建模能力与作答、改进选题，适合高维题目特征或稀疏作答；网络是响应/后验的近似”。抽查 arXiv:2502.19275v4 摘要：论文是 **Bayesian sparse multivariate IRT** 对多维潜特质建模、直接从潜因子后验采样以加速信息论选题，并用 **double deep Q-learning** 学习选题策略；摘要没有“神经网络建模能力与作答”“高维题目特征或稀疏作答”的说法。建议改写为“贝叶斯稀疏多维 IRT + 后验采样 + 双深度 Q 学习选题”，并明确神经网络是选题策略而非能力/响应模型。
- [major] `src/content/handbook/eval/eval/stats/adaptive.md:88` — 原文：“Fair-IRT（2024 预印本）即用于此，但参数跨群体是否相同本身需要检验”。抽查 arXiv:2411.02414v1：Fair-IRT 评估的是**预测模型在个体样本上的公平性**，用 IRT 提取预测模型公平预测能力、个体难度/区分度与 ICC 平坦度，不是 LLM 基准题目跨群体测量不变性/DIF 检验。建议改为“IRT 在公平性评估中的类比/参数解释（Fair-IRT）”，不要把“即用于此”写成 LLM DIF 证据；LLM 题目仍需单独做不变性/DIF 检验。
- [major] `src/content/handbook/eval/eval/stats/adaptive.md:88` — 原文：“把题目严重度建模为题目参数、模型易感性/拒绝倾向建模为潜在特质，可估计给定危害程度下的脆弱性”。抽查 arXiv:2608.05086 摘要与正文，论文对 8 个安全基准、5,255 题、192 个模型拟合 IRT，报告三个潜因子（refusal strictness、truthfulness、contextual harm）、心理测量选题降低评测成本约 97–99%，以及 person-fit 审计 sandbagging；未见以“题目严重度”为题目参数的模型。建议改为摘要口径（多因子潜能力、基准题目参数、选题目/审计用途），并请主代理同步核对 `sources.json` 的 `irt-safety-2026` note 与 `eval.json` keypoint 中的“严重度建模”表述。
- 其余计算通过：2PL 信息量（θ=0/0.5/1/2 得 0.4903/0.5625/0.4903/0.1941）、CAT 选题信息 0.25 vs 0.5500、锚题 SE 0.1667/0.0333 与 0.0833/0.0167、DIF 概率差 0.1698、2PL/DIF 与 1PL 信息公式、CAT 伪代码与边界均正确。

### ev.eval.context.bench 长上下文基准族：RULER、LongBench v2 与 ∞Bench

- [blocker] `src/content/handbook/eval/eval/context/bench.md:94`、`:222` — 原文两处：“LongBench v2……当时最佳模型约五成、人类专家约九成”。抽查 arXiv:2412.15204v2 摘要与正文：503 道多选题、8K–2M 词、6 大类；**人类专家在 15 分钟限制下正确率为 53.7%**（随机猜测 25%）；直接作答的最佳模型 50.1%；带长推理的 o1-preview 为 57.7%（超过人类基线）。因此“人类专家约九成”错误，“最佳模型约五成”也需限定为直接作答；建议改为“最佳直接作答模型约 50.1%，o1-preview 57.7%，人类专家限时 53.7%”。
- [major] `src/content/handbook/eval/eval/context/bench.md:98`、`:190`、`:223`、`:246` — 原文反复写“∞Bench……12 个任务、平均上下文约 192,640 token（平均约 19.3 万 token）”。抽查 arXiv:2402.13718v3 摘要只称“average data length surpassing 100K tokens”；论文 Table 2/README 中 **En.QA 单任务**为 192.6k，Zh.QA 为 2068.6k；按 Table 2/README 的示例数加权平均约 20.5 万 token（且表中 En.QA/Zh.QA 示例数在论文与 README 间略有差异）。`192,640` 目前无法落到来源，疑似把 En.QA 单任务值当成全基准平均。建议改为可核验的“平均超过 100K token（任务均值约 43.9K–2.07M）”，或在主代理核对原文页码后再保留精确数字，并同步修改 4 处。
- [minor] `src/content/handbook/eval/eval/context/bench.md:248` — 参考列表称 `Benchmarks as Software` “讨论版本化与污染控制”；该文摘要主要讨论 benchmark maintenance debt、社区报告/修复/持续验证与版本修复，未特别讨论污染控制。建议把“污染控制”改成“持续维护与版本修复”，或另引污染来源。
- 其余计算通过：RULER/∞Bench 任务数与来源类型、LongBench v2 503 题/6 类/8K–2M 词、长度-任务构成分解、有效长度插值（23,406 token、利用率 17.9%）、二项标准误/样本量（897）及自测 2 的数字均一致。

### ev.eval.context.reason 长程推理与干扰：BABILong、NoLiMa 与多跳 haystack

未发现阻断或主要问题。多跳分解 `p=R·a^h`、机会校正后 `q=(p-g)/(1-g)`、四跳反推、2×2 干扰交互、Wilson 区间 `[0.4241,0.5364]`、自测算例均复算一致；BABILong/NoLiMa 的总体描述与摘要一致。

- [minor] `src/content/handbook/eval/eval/context/reason.md:112` — 原文“检索增强或长上下文训练能缓解，但随长度仍明显下降”。BABILong 摘要称 RAG 在单事实问答上约 60% 且**不随长度下降**，长上下文/循环记忆方法可扩展到很长上下文但随推理复杂度/长度仍退化；建议明确区分“RAG 约 60% 且近似与长度无关”和“长上下文训练/检索在复杂多跳上仍退化”，避免把两类方法合并成同一趋势。

### ev.eval.context.position 位置效应与长度控制：Lost in the Middle 与随机化设计

未发现需修复问题。核验通过：位置分层均值/加权分解（0.7895 对平衡 0.766，差 0.0235）、长度-任务构成分解（-0.132/-0.174 与 -0.258/-0.048）、截断率与 offset 改写、DEFF=2.6/有效样本 385/半宽 2.84 vs 4.58 pp、自测 1–4 均一致；Lost in the Middle 的 U 形证据与边界表述符合来源摘要。

### ev.eval.context.measure 有效上下文长度、口径与成本测量

- [major] `src/content/handbook/eval/eval/context/measure.md:67` — 原文：“逐点反演取‘下置信界首次低于阈值的最短长度’为下界、‘上置信界首次低于阈值的最长长度’为上界”。按单调下降曲线与示例一，正确的保守网格区间应取：**下界 = 满足下置信界仍不低于阈值 `tau` 的最大网格长度**（示例为 16K），**上界 = 上置信界首次低于阈值的最小网格长度**（示例为 64K）。按原文“下置信界首次低于阈值的最短长度”会得到 32K，与示例的 `[16K,64K]` 自相矛盾；“最长长度”用词也不对。建议把这句改成上述可计算定义（或直接写按置信界与阈值交点插值），并与 120 行示例一致。
- 其余核验通过：有效长度交点 33,587 token/利用率 25.6%、各点二项区间 `[0.739,0.821]` 等、样本量 2,017、KV 显存 512 KiB/token 与 4/64/512 GiB、GQA 1/16/128 GiB、128K 解码下界 8.59/34.36 ms、prefill 0.166/11.10 PFLOPs 与 66.8 倍、单位正确成本 0.00695/0.08501 与盈亏平衡 6.14/12.29 点、锚题/分词器算例均复算一致；自测 1–4 正确。

## 3. 主题页发现

### `ev.eval.stats` 主题页

- 七个 `##` 章节完整，知识树表格链接全部 5 个单元，学习路线/三项可观察成果/研究前沿/检查顺序齐全；没有把单元摘要简单拼接，而是以“抽样—配对—多重—效应量与报告—IRT/自适应”的张力串联。
- 内联 SVG 通过 XML 解析，`role="img"`、`<title>`/`<desc>` 与 `aria-labelledby` 完整，箭头连接与五单元分工一致；`figcaption` 为纯文本。
- frontmatter 与 `eval.json` 一致（uid/kind/title/reviewed/status）；无 H1、无标题内公式、无占位语；内部链接与来源链接全部可解析；2024+ 引言与前沿中的 [Error Bars]、[BetterBench]、[tinyBenchmarks]、[Leaderboard Illusion]、[Deep CAT]、[Fair-IRT]、[IRT for AI Safety]、[PAC-Bayes] 类型标注与 `sources.json` 一致。
- 主题页自身未发现独立学术错误；`stats.md:71` 的单元检查清单提到“算 2PL/3PL 信息量”，会随 `stats.adaptive` 的 3PL 修复而获得正确期待值。

### `ev.eval.context` 主题页

- 结构（问题与目标、四单元知识树、演进主线、先修/岗位、学习路线与成果、研究前沿、阅读顺序与检查）完整；知识树链接全部 4 个单元，SVG 合法且 `title`/`desc`/`aria-labelledby` 齐全，方向箭头与四段测量链一致；无 H1、无标题公式、无占位语。
- 主题页研究前沿中的 RULER/LongBench v2/∞Bench/BABILong/NoLiMa/Lost in the Middle/长上下文综述/Benchmarks as Software 的 evidence type 与 sources.json 一致；正文来源链接均可解析。注意 `context.md:83` 引用的 `leaderboard-illusion-2025` 不在 `eval.json` 该主题的 `sources` 数组（global source 记录存在，不阻断）；同类数据一致性小项另见 `bench.md` 的 `benchmarks-as-software-2026`、`reason.md` 的 `infinitebench-2024`、`measure.md` 的 `leaderboard-illusion-2025`/`errorbars-2024`，建议主代理按需要同步主题/单元 sources 数组。
- 主题页自身未发现独立公式/数值错误；`context.md:81-82` 的 NoLiMa/Lost in the Middle 概述符合摘要的定性结论。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| ev.eval.stats.ci | 第 3 条“逐题均值/方差”仅部分覆盖（只在方差分量中涉及，未给逐题报告字段/示例）；其余 4 条实质覆盖 | 无（动机/定义/推导/伪代码/手算/对比/误区/前沿/自测/来源均具备） | 边界清晰；与 compare/multiple/report/adaptive 分工明确；跨域链接可解析 |
| ev.eval.stats.compare | 无 | 无 | 边界清晰；自适应配对与 IRT 指向 adaptive，未重复多重比较 |
| ev.eval.stats.multiple | 无 | 无 | 边界清晰；预注册与统计并列、赢家诅咒均有实质展开 |
| ev.eval.stats.report | 第 2 条“标注者噪声”未进入两向方差分解，仅在效应量衰减/报告清单单列（部分覆盖） | 无 | 边界清晰；与 res.stats 研究统计分工明确 |
| ev.eval.stats.adaptive | 5 条均覆盖；但第 1/4 条涉及 3PL 信息量与来源方法描述，数值/来源 fidelity 有 blocker/major | 无 | 边界清晰；DIF/公平性/自适应泄露/安全评估均与边界邻接主题划清 |
| ev.eval.context.bench | 5 条均覆盖；LongBench v2 人类专家与 ∞Bench 平均长度的事实错误影响第 2/3/4 条可信度 | 无 | 边界清晰；与 RAG/推理极限/上下文工程分工明确 |
| ev.eval.context.reason | 无 | 无 | 边界清晰；RAG/推理机制/裁判校准明确外链 |
| ev.eval.context.position | 无 | 无 | 边界清晰；截断、分块、模板与重复测量均覆盖 |
| ev.eval.context.measure | 无 | 无 | 边界清晰；KV/prefill 推导与应用侧账本、复现清单分工明确 |

总体：9 个单元全部具备 9 类认知要素（含 3–6 条误区、4–5 道带要点自测、3–9 条来源、至少 1 条 2024+ 来源与可复算手算例），无一单元靠关键词空泛覆盖；未发现跨单元长段落复制（audit duplicates=0）或与 `eval.json` 相矛盾的核心口径。

## 5. 门禁输出

```text
node scripts/check-eval-topic.mjs ev.eval.stats
  count: 0, problems: []
  files:
    ev.eval.stats         chars=4972  cjk=1682
    ev.eval.stats.ci      chars=10972 cjk=5490
    ev.eval.stats.compare chars=11485 cjk=4957
    ev.eval.stats.multiple chars=11500 cjk=5037
    ev.eval.stats.report  chars=11487 cjk=4246
    ev.eval.stats.adaptive chars=11498 cjk=4177

node scripts/check-eval-topic.mjs ev.eval.context
  count: 0, problems: []
  files:
    ev.eval.context          chars=5000  cjk=1799
    ev.eval.context.bench    chars=11504 cjk=5999
    ev.eval.context.reason   chars=11499 cjk=6217
    ev.eval.context.position chars=11489 cjk=6230
    ev.eval.context.measure  chars=11496 cjk=4725
```

- 两个主题均通过 `theory-report` 的 frontmatter、字数、公式/表格/代码块、链接解析、占位语、表格裸竖线、标题公式、`<figcaption>` 检查；问题数均为 `count: 0`。
- `node scripts/eval-audit.mjs --write`：全局输出 `expected=193, present=182, units=148, issues=11, warnings=0, duplicates=0`；11 条全局 issues 均为 `ev.res.*` 的 `content file missing`（不在本次范围）。按 `ev.eval.stats`/`ev.eval.context` 过滤：`issues=0, warnings=0, duplicates=0`，两个主题相关 11 个页面在 `rows` 中均有记录且 2024+ 来源非空。
- 额外检查：两个主题内联 SVG 均通过 `xml.etree` 解析；`sources.json` 中被引用 ID 全部存在；正文 evidence-type 标记/venue/year 与 `sources.json` 对照未发现类型或年份错标（事实数值错误见第 2 节；`psychometric-judge-2026` 的 AACL-IJCNLP 2026 状态沿用 `sources.json`，调研笔记已标明未另行打开会议页，需主代理复核）。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/eval/eval/stats/adaptive.md:60`（连带 `:62`、`:117`、`:137`、`:178`、`:200`）— 3PL 信息量漏 `/(1-c_j)^2`，示例与自测数字随之错误 — 改为 `I_j=a_j^2(P_j-c_j)^2(1-P_j)/[P_j(1-c_j)^2]`；`0.0844→0.15`，`132→75`，并同步公式表、自测和覆盖检查。
2. [blocker] `src/content/handbook/eval/eval/stats/report.md:76` — 最优运行分配公式左式写成 `n/m`，与目标函数/成本无关 — 改为 `1/m = (sigma_I/sigma_s) sqrt(c_m/c_n)`，等价 `m* = (sigma_s/sigma_I) sqrt(c_n/c_m)`，并说明 `n` 由预算/目标方差决定。
3. [blocker] `src/content/handbook/eval/eval/context/bench.md:94`、`:222` — LongBench v2 人类专家写成“约九成”（实际 53.7%，限时 15 分钟），最佳模型写成“约五成”也未区分直接作答/长推理 — 改为“直接作答最佳约 50.1%，o1-preview 57.7%，人类专家限时 53.7%”（503 题、8K–2M 词、6 类保留）。
4. [blocker] `src/content/handbook/eval/eval/stats/ci.md:155` — 标准误降幅写成 0.4 pp，按同段公式复算为 0.050 pp — 改为“约 0.05 pp（约 4%）”。
5. [blocker] `src/content/handbook/eval/eval/stats/ci.md:161` — 把 `[0.392,0.897]` 标为 Wilson，按同页公式应为 `[0.397,0.892]`（前者是 Agresti–Coull）— 改数字或改方法名。
6. [major] `src/content/handbook/eval/eval/context/bench.md:98`、`:190`、`:223`、`:246` — ∞Bench 全基准平均长度 `192,640/19.3 万` 无法由来源支持，疑似把 En.QA 单任务 192.6k 当平均 — 核实后改为“平均超过 100K（任务均值约 43.9K–2.07M）”或引用 Table 2 加权口径。
7. [major] `src/content/handbook/eval/eval/stats/ci.md:148-155` — 二值准确率下 `sigma_b^2+sigma_w^2` 应等于 `p(1-p)=0.145024`，不能同时取 `.145024` 与 `.04` — 改成 `sigma_b^2=0.105024` 并重算（或声明 `Y` 为连续/过离散并重设基线），同步修正相关自测/误区。
8. [major] `src/content/handbook/eval/eval/stats/ci.md:210-211` — 自测答案称“每题只跑一次且有运行噪声”可使按题 bootstrap 从 1.20 变成 1.60 pp，与二项 bootstrap 分布矛盾 — 重写题目/答案，说明单次二值按题 bootstrap 必等于 `sqrt(p(1-p)/n)`，1.60 只能来自多运行/嵌套重采样/非线性指标或实现错误。
9. [major] `src/content/handbook/eval/eval/context/measure.md:67` — 有效长度置信区间“逐点反演”文字把下界定义成“下置信界首次低于阈值的最短长度”，会得 32K 而非示例 16K，上界“最长长度”也用词错误 — 改为“下界：下置信界仍≥τ 的最大网格长度；上界：上置信界首次<τ 的最小网格长度”。
10. [major] `src/content/handbook/eval/eval/stats/adaptive.md:80` — Deep CAT 被描述为“贝叶斯/神经网络建模能力与作答、适合高维题目特征或稀疏作答”，与 arXiv:2502.19275v4 摘要（Bayesian sparse multivariate IRT + double deep Q-learning 选题）不符 — 按摘要改写方法贡献与适用场景。
11. [major] `src/content/handbook/eval/eval/stats/adaptive.md:88` — 把 Fair-IRT 写成跨群体 DIF/测量不变性“即用于此”，但 Fair-IRT 评估预测模型×个体的公平性，不是 LLM 题目 DIF — 改为“IRT 公平性评估类比；LLM DIF 仍需另行检验”，并在 `stats/ci.md:204` 同步避免过度外推。
12. [major] `src/content/handbook/eval/eval/stats/adaptive.md:88`（并可核对 `sources.json` `irt-safety-2026` note 与 `eval.json` keypoint 4）— “题目严重度建模/给定危害程度下脆弱性”与 arXiv:2608.05086 摘要/正文（8 基准、5,255 题、192 模型、三潜因子、选题省 97–99%、person-fit 审计）不一致 — 按摘要改写，并决定是否修正元数据中的“严重度建模”。

建议随主修复的 minor（不单独阻断验收）：`ci.md:146` 约 17% vs 20%；`ci.md:89` “基本 bootstrap 更好”；`ci.md:231` “逐题均值/方差”报告字段补足；`report.md:31-41/86` 标注噪声与方差分解的口径说明；`compare.md:213` 删去/核实 Koehn“符号检验”；`context/reason.md:112` 区分 RAG 与长上下文训练趋势；`context/bench.md:248` “污染控制”措辞；`context` 主题/单元 `eval.json.sources` 与正文引用同步（`leaderboard-illusion-2025`、`errorbars-2024`、`infinitebench-2024`、`benchmarks-as-software-2026`）。

## 7. 亮点与总体判断

- **优质推导与算例**：`compare` 的 McNemar 精确/连续性校正与配对 SE/区间（`a=360,b=70,c=40,d=30` 全链可复算）、`multiple` 的 BH q 值与 `M=5/10/20` 次序统计量、`report` 的两向方差分解与配对 t 等价性、`adaptive` 的 2PL 信息量/锚题误差传播/DIF 概率差、`context.bench` 的任务构成分解与有效长度插值、`context.position` 的 DEFF/截断 offset、`context.measure` 的 KV 显存/带宽/prefill FLOPs/单位正确成本均结构完整、数值自洽；多数单元明确写出成立条件、边界与反例，质量高于一般综述式教材。
- **来源与证据类型**：逐条核对 `sources.json` 中的 year/venue/type 与正文标注，未发现把 ICML/COLM/NeurIPS/TACL/EMNLP 论文误写成预印本的情况；`lost-middle-2023`（TACL 2024/arXiv 2023）、`deep-cat-2025`（Psychometrika 2026/2025 预印本）、`betterbench-2024`（NeurIPS 2024 Spotlight）等复合信息标注正确。`sources.json` 与正文引用的 arXiv 摘要抽查（2026-12-25）证实 LongBench v2 人类专家 53.7%、∞Bench 平均 >100K、Deep CAT 的 Bayesian sparse multivariate IRT/DQN、Fair-IRT 的预测模型/个体设定、IRT for AI Safety 的三因子/选题结果；上述事实错误需按第 6 节修复。
- **总体判断**：两个主题不宜在现状直接验收通过；`ev.eval.stats` 有 4 个阻断项（3PL 公式、最优分配公式、0.4 pp、Wilson 区间），`ev.eval.context` 有 1 个阻断项（LongBench v2 人类专家成绩）及 ∞Bench 平均长度等 major。修复后，两主题的结构、导航、覆盖与大部分推导可达到“Pass with fixes”；建议主代理同时复核 `irt-safety-2026` 来源 note/keypoint、`psychometric-judge-2026` 会议状态以及 `context` 相关 `eval.json.sources` 数据一致性。
- 本报告仅写 `docs/eval-theory/reviews/eval-4.md`，未修改正文、数据或脚本；上述“需主代理复核”项均已在正文注明核验依据或来源位置。

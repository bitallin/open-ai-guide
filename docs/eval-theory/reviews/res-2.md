# ev.res.literature 与 ev.res.scaling 独立复核报告

- 复核日期：2026-12-25
- 复核范围：`ev.res.literature`（主题页 + `search` / `appraisal` / `synthesis` / `read` 4 单元）与 `ev.res.scaling`（主题页 + `laws` / `compute` / `emergent` / `proxy` / `forecast` 5 单元），共 11 个 Markdown 文件；对照 `src/data/knowledge/domains/eval.json`、`src/data/knowledge/sources.json` 中相关 keypoints 与来源元数据。
- 复核方法：完整通读 11 个文件；运行 `check-eval-topic` 与 `eval-audit --write`；用 Python 逐项复算全部手算示例、拟合与统计公式；对 arXiv 元数据（`export.arxiv.org` abs/comment/journal_ref）、OpenReview venue 字段做来源证据类型核对（2026-12-25）。
- 统计：单元页 9 个，非空白字符 143,279，汉字 76,153；主题页 2 个，非空白字符 17,792，汉字 8,593；合计 11 文件 161,071 非空白字符、84,746 汉字。
- 严重度口径：blocker = 直接导致核心结论/证据分级/核心推导或算法失效；major = 实质覆盖缺口或局部学术错误；minor = 口径、表述或小数值误差；nit = 体例/舍入/交叉引用建议。

## 1. 结论总表

| 主题 | 单元 | 结论 | 主要问题 |
| --- | --- | --- | --- |
| ev.res.literature | 主题页 + 4 单元 | Pass with fixes | 0 blocker、2 major（均在 synthesis）；minor/nit：appraisal 中间量舍入、GRADE 维度措辞、read 表述与覆盖声明、search keypoint 与 LLM4SCREENLIT 摘述 |
| ev.res.literature.search | 单元 | Pass with fixes | minor：keypoint 3 “减少发表偏倚”与正文纠正性表述不一致；LLM4SCREENLIT 核心指标/实证结果摘述偏少 |
| ev.res.literature.appraisal | 单元 | Pass with fixes | minor：`0.00004712` 应为 `0.00004704`；“四个维度”应为“五个维度/三个维度”；nit：双侧 p 公式写法、边界严格不等号 |
| ev.res.literature.synthesis | 单元 | Pass with fixes | major：τ² 算例分母写成 `400-400^2/400`（按式得 0）；预测区间小样本仍用 1.96 未说明需要 t/t 近似；nit：“温度由 τ² 控制”措辞 |
| ev.res.literature.read | 单元 | Pass with fixes | minor：7.2% 上界被写成“期望”；覆盖检查声称的“被引/施引关系”正文仅有弱覆盖 |
| ev.res.scaling | 主题页 + 5 单元 | Fail | 1 类系统性 blocker（7 个同行评议来源被标为预印本/技术报告/预印本）；另 2 个 blocker 与 6 个 major 在 compute / synthesis / forecast 等单元 |
| ev.res.scaling.laws | 单元 | Fail | blocker：observational-scaling-2024、beyond-horizon-2024 均误标为预印本；minor：外推点 0.6038；keypoint 5 推理成本未在正文展开 |
| ev.res.scaling.compute | 单元 | Fail | blocker：4 个来源证据类型误标 + `D*/N*` 公式错误 + 伪代码 `D ≤ D_eff` 反向；major：keypoint 5 “模型裁剪”未覆盖；nit：D* 舍入 |
| ev.res.scaling.emergent | 单元 | Fail | blocker：emergent-2022 实为 TMLR 2022 期刊论文却写预印本；minor：导数在 p=0.5 处写成 L/2^L（应为 2L/2^L） |
| ev.res.scaling.proxy | 单元 | Pass | 未发现需修复的学术问题；仅 nit：s1-2025 可注记 ICLR 2025 workshop |
| ev.res.scaling.forecast | 单元 | Fail | blocker：5 个来源误标预印本/技术报告；major：验证器公式定义混用、自测 3 结论与数值矛盾、keypoint 5 代理排名反转未实质覆盖 |

## 2. 逐单元发现

### ev.res.literature.search 检索策略、纳排标准与可复现筛选

结论：Pass with fixes。PRISMA 计数、筛选混淆矩阵、WSS、捕获—再捕获与 0/40 上界的算式均复算通过，示例 1–3 的数字与正文一致。

- [minor] `src/content/handbook/eval/res/literature/search.md:115` — 原文：“它也只能找到已经进入引文网络的研究，无法暴露从未发表或未进入索引的‘文件抽屉’研究，因此不能校正发表偏倚，只能部分弥补数据库收录不全造成的漏检。” → 该表述学术上正确，但与 `eval.json` 的 `ev.res.literature.search` keypoint 3 “滚雪球与引文追踪补充数据库检索，减少漏检与发表偏倚”冲突；`search.md:289` 又写成“对漏检/发表偏倚的有限作用”。建议主代理把 keypoint 3 改为“减少漏检；对发表偏倚作用有限且可能放大引用偏差”，保持数据与正文一致，而不是把正文改回不准确表述。
- [minor] `src/content/handbook/eval/res/literature/search.md:133` — 原文：“LLM4SCREENLIT……核心立场是：不能只报告‘LLM 很准’或一个准确率，而要报告任务、模型与版本、提示、阈值、参照标注、敏感度/特异性等指标以及人工验证流程。” → 对照 arXiv:2511.12635 摘要，该文核心是成本非对称筛选下的 Lost Evidence 与 WMCC（并报告 29 篇中仅 10% 报 MCC、24% 报全混淆矩阵、非 LLM 基线等实证结论）。现文未错但不完整，且 keypoint 5 要求“LLM4SCREENLIT 给出实证评估”缺少实证数字。建议补一句 WMCC/Lost Evidence、把不可分类输出按阳性送人工复核，以及上述实证比例。
- [nit] `src/content/handbook/eval/res/literature/search.md:131` — “按精确单侧 95% 上界，仍有约 7.2% 的漏检率可能未被排到”与 `1-0.05^(1/40)=7.22%` 一致，无误；仅建议写明“抽样独立同分布”前提。
- [nit] 示例 1 与示例 2 都使用 800 条题摘记录，但示例 1 最终 12 份报告、示例 2 假设 40 条相关，读者可能误认为同一数据集；建议注明“两个独立示意数据集”。

### ev.res.literature.appraisal 批判性阅读与证据分级

结论：Pass with fixes。GRADE 五维、适配说明、污染/标签噪声模型与 GRADE 概要表均核查通过；示例 1–5 的结论与算式除下述舍入与措辞外一致。

- [minor] `src/content/handbook/eval/res/literature/appraisal.md:175` — 原文：“$\approx\sqrt{0.00004712}\approx0.00686$。” → 按上一行 `0.64×0.36/10000 + 0.60×0.40/10000 = 0.4704/10000 = 0.00004704`，不是 `0.00004712`（后者是 `2×0.62×0.38/10000`）。建议改为 `\sqrt{0.00004704}`；最终 `0.00686` 不变。
- [minor] `src/content/handbook/eval/res/literature/appraisal.md:229` — 原文：“四个维度中的偏倚、间接性与不精确都可能改善” → GRADE 有五个维度，此句只列了三个（偏倚风险、间接性、不精确）；建议改为“五个维度中的偏倚风险、间接性与不精确这三个维度都可能改善”。
- [nit] `src/content/handbook/eval/res/literature/appraisal.md:111` — 原文：`p=\Pr(T(X)\ge t_{obs}\mid H_0)` 在“双侧检验中”应为 `\Pr(|T(X)|\ge|t_{obs}|\mid H_0)`（或注明单侧）；`appraisal.md:178` “区间下界也超过 3 个百分点（点估计保持 4 个百分点、半宽不超过 1 个百分点）”严格说需半宽 `<0.01` 才使下界 `>3`，写“约”或 `<1` 更严谨。两处为表述精度 nit，不影响结论。
- 其余核查：`appraisal.md:174-184` 的 z、CI、n≈18,102 复算一致；标签噪声 0.84 因子、15% 污染 73.75%、失败运行 64% 均与正文一致；GRADE 概要表与“严重降 1、非常严重降 2”自洽。

### ev.res.literature.synthesis 证据综合、元分析与异质性

结论：Pass with fixes（2 个 major，需修）。固定/随机效应、Q、I²、Egger、trim-and-fill、OR/RD 手算均可复算，但两处公式/区间存在实质问题。

- [major] `src/content/handbook/eval/res/literature/synthesis.md:202` — 原文：
  `\hat\tau^2=\frac{14.0-3}{400-400^2/400}=\frac{11}{400-100}=\frac{11}{300}\approx0.0367.`
  → `400^2/400=400`，第一式分母为 0，且与第二式 `400-100` 矛盾。按 `Σw_i²/Σw_i = 4×100²/400 = 100`，正确写法应为 `\frac{14.0-3}{400-4\times100^2/400}`（或 `400-40000/400`），结果 `11/300` 不变。建议修正并保留计算过程。该错误属于手算推导的可见中间式错误，必须修复。
- [major] `src/content/handbook/eval/res/literature/synthesis.md:84` 与 `:212` — 原文：“预测区间（例如 $\hat\theta_R\pm1.96\sqrt{\tau^2+\operatorname{Var}(\hat\theta_R)}$）”、“预测区间约为 $0.30\pm1.96\sqrt{0.0367+0.0117}=(-0.131,\ 0.731)$”。→ 当研究数 $k=4$ 时，随机效应预测区间应使用 $t_{k-2,0.975}$（$df=2$ 时 4.303），不是 1.96；按 $t$ 计算约 $0.30\pm4.303\sqrt{0.0484}=(-0.646,\ 1.246)$，明显宽于正文。建议把一般式写为 $\hat\theta_R\pm t_{k-2,1-\alpha/2}\sqrt{\hat\tau^2+\operatorname{Var}(\hat\theta_R)}$，或明确注明“大 $k$ 正态近似”，并在 $k=4$ 算例中改用 t 或删除该“95% 预测区间”数值。否则会低估小样本预测不确定性。
- [nit] `src/content/handbook/eval/res/literature/synthesis.md:84` — 原文“大研究不再压倒一切，温度由 $\tau^2$ 控制”中“温度”应为“权重/拉平程度”（疑为笔误）。
- 复算说明：`synthesis.md:181-212` 的固定效应 0.30、Q=14、I²=78.6%、$w^*\approx21.43$、$SE_R\approx0.1080$、Wald 区间 $(0.088,0.512)$ 均一致；`synthesis.md:216-244` Egger 回归的 $b=0.1221$、$a=1.525$、$SE(a)=0.3337$、$t=4.57$、$p\approx0.010$ 均与正文一致；`synthesis.md:248-258` trim-and-fill 示意 $-0.30$ 与调整后 0.10 一致；OR 1.50/2.25 与 lnOR 0.405/0.811 一致。
- 说明：keypoint 2（定性综合）与 keypoint 3（统计显著/实践重要/外部效度）在正文中主要由伪代码、对照表与效应尺度讨论承载，未单独展开操作细节；属展开深度偏薄，不构成硬缺口，建议按篇幅允许补一段或明确交叉引用。

### ev.res.literature.read 三遍阅读法、笔记与 LLM 辅助综述

结论：Pass with fixes。三遍阅读预算 1,580/7,200 分钟、节省 78.1%、幻觉引用概率 87.6%/64.0%、Wilson 区间 (3.15%,18.84%)、0/40 上界 7.2%、250/400 条错误数均复算一致；L1–L4 与披露框架完整。

- [minor] `src/content/handbook/eval/res/literature/read.md:185` — 原文：“若全文有 400 条引用，最坏情况下可能有约 29 条错误；即使按 7.2% 的期望，也有约 29 条。” → 7.2% 是 0/40 的单侧 95% 上界，不是“期望”错误率；同句“最坏情况”与“期望”重复使用同一数值。建议改为：“即使按该 95% 上界 7.2% 折算，也最多约 29 条错误；真实错误率可能更低，但抽样不能证明未抽查条目正确。”
- [minor] `src/content/handbook/eval/res/literature/read.md:256` — 覆盖检查声称覆盖“追踪关键数字来源与被引/施引关系”，但正文主要讲主张台账、反向核验与 L1–L4 引用核验；除 `read.md:75` 的“引用目标与核验状态”外，没有展开被引/施引关系（谁引用谁、引文网络追踪）。建议在文献矩阵字段中补“被引/施引/关键二手转引”并链接 `search.md:113-115`，或把覆盖检查改为“追踪关键数字来源与引用目标核验（被引/施引关系见检索单元）”。
- [nit] `read.md:223` 称 PaperQA2“报告优于人类基线的结果”，arXiv:2409.13740 摘要为“matches or exceeds subject matter expert performance on three realistic literature research tasks”，建议写“达到或超过”；同段已充分说明预印本与配置边界。

### ev.res.scaling.laws 缩放律：幂律、拟合与外推

结论：Fail（blocker + minor）。五点对数线性拟合、残差、斜率区间、杠杆 2.357、均值/预测区间、指数敏感性（1.7400–1.9070）均复算通过；主要问题为来源证据等级与两处小口径。

- [blocker B1] `src/content/handbook/eval/res/scaling/laws.md:261` — 原文：“2024 年的两项预印本把边界推到更现实的条件。[观测缩放](source:observational-scaling-2024)……[固定预算之外的训练](source:beyond-horizon-2024)（预印本）……两项工作都是预印本”。→ `observational-scaling-2024` arXiv:2405.10938 comment 为“Accepted at NeurIPS 2024 as a spotlight”，OpenReview `On5WIN7xyD` venue 为“NeurIPS 2024 spotlight”；`beyond-horizon-2024` arXiv:2405.18392 comment 为“Spotlight at NeurIPS 2024”。二者均为 NeurIPS 2024 同行评议论文，不是预印本。同文件 `laws.md:283-284` 参考文献也把二者标为“预印本”；`scaling.md:68,88` 同样误标。应按 §6 B1 统一修正，并相应调整“预印本所以证据有限”的句子（改为会议论文但仍是特定模型/数据配置下的经验规律）。
- [minor] `src/content/handbook/eval/res/scaling/laws.md:209` — 原文：“$\hat y_0=0.9392-0.07287\times4.605=0.6038$”。按精确拟合 $\hat a=0.9391775,\hat b=-0.0728735,x_0=4.60517$ 得 $\hat y_0=0.60358$，四舍五入为 0.6036（`L0=1.8287` 正对应 $e^{0.60358}$；若取 0.6038 则 $e^{0.6038}=1.8291$）。建议改为 0.6036。
- [minor] `src/content/handbook/eval/res/scaling/laws.md:286` — 覆盖检查只写“观测缩放与固定预算训练时程对外推结论的影响”，未覆盖 `eval.json` 本单元 keypoint 5 中的“推理成本会改变外推结论”。正文边界段（`laws.md:31`）也只提到观测缩放，训练时程见 `:261`，推理成本未在本单元出现。建议在边界或推导末补一句“推理成本通过改变目标预算与最优模型尺寸影响外推，详见 compute/forecast 单元并给出 `2NG` 项”，或同步 keypoint 表述；属覆盖深度 minor。
- 复算确认：`laws.md:178-221` 的 $x̄=1.3863$、$S_{xx}=4.8045$、$\bar y=0.8382$、$b=-0.07287$、$a=0.9392$、$s=0.000962$、$R^2=0.99989$、SE(b)=0.000439、95%CI [-0.07427,-0.07148]、杠杆 2.3565、预测点 1.8287、均值区间 [1.8201,1.8373]、单次运行区间 [1.8184,1.8389] 与 $0.167$ 对 $0.021$ 的 8 倍比较均正确。自测 2 中前三点拟合 1.819 与五点 1.829 亦复算一致。

### ev.res.scaling.compute 计算最优与数据受限训练

结论：Fail（3 个 blocker + 1 个 major + nit）。Chinchilla 最优配比、数据受限 toy 表、推理账单三组算例的数值与一阶条件均复算通过，但公式推导、伪代码可行性条件和覆盖检查存在必须修复的问题。

- [blocker B1] `src/content/handbook/eval/res/scaling/compute.md:286` — 原文：“2024–2025 年的三项预印本把问题扩展到部署与复用：[推理感知缩放](source:inference-optimal-2024)（预印本）……[固定预算之外的训练](source:beyond-horizon-2024)（预印本）……[精度缩放](source:precision-scaling-2024)（预印本）……[上循环](source:upcycling-2025)（预印本）……上述 2024–2025 结论证据等级均为预印本”。→ 实际：inference-optimal 为 ICML 2024 Poster（arXiv comment “In the 41st International Conference on Machine Learning, 2024”；OpenReview `0bmXrtTDUu`）；beyond-horizon 为 NeurIPS 2024 Spotlight；precision-scaling 为 ICLR 2025 Oral（OpenReview `wg1PCg3CUP`）；upcycling 为 ICML 2025 Poster（arXiv comment “ICML 2025”；OpenReview `ZBBo19jldX`）。四项均非预印本；且句首写“三项”却列出四项。`compute.md:308-311` 参考文献同样误标。按 §6 B1 统一修复。
- [blocker B2] `src/content/handbook/eval/res/scaling/compute.md:102-106` — 原文公式（行 102-106）：
  $$\frac{D^\ast}{N^\ast}=\left(\frac{\beta B}{\alpha A}\right)^{1/\beta}\left(\frac{C}{6}\right)^{\frac{\alpha-\beta}{\alpha(\alpha+\beta)}}.$$
  → 由 `compute.md:94-97` 的 $N^\ast,D^\ast$ 联立化简，正确结果应为
  $$\frac{D^\ast}{N^\ast}=\left(\frac{\beta B}{\alpha A}\right)^{\frac{2}{\alpha+\beta}}\left(\frac{C}{6}\right)^{\frac{\alpha-\beta}{\alpha+\beta}}.$$
  正文式中系数的幂写成 $1/\beta$（应为 $2/(\alpha+\beta)$），$C/6$ 的指数多了一个 $\alpha$ 分母（$\frac{0.06}{0.34\times0.62}\approx0.2846$，正确为 $\frac{0.06}{0.62}\approx0.0968$）。可用玩具参数 $\alpha=.34,\beta=.28,A=.5,B=1.28$ 核对：正确系数 $(2.1082)^{3.2258}\approx11.1$ 与后续算例 $D^\ast/N^\ast=55.07/3.027\approx18.2$ 一致；正文式会给出不同量级。`compute.md:108` 后面的定性结论（比例随算力缓慢上升）在正确指数下仍成立，但公式必须修正。
- [blocker B3] `src/content/handbook/eval/res/scaling/compute.md:180` — 原文：“5. 检查边界与可行性：D ≤ D_eff、N 在拟合区间内、G 与延迟/显存约束可行；”。→ 按 `compute.md:43-48` 的定义 $D=UR$、$D_{\mathrm{eff}}=Ug(R)$，当 $R>1$ 时 $D_{\mathrm{eff}}<D$；正文算例 $R=4$ 正是 $D=40$B、$D_{\mathrm{eff}}=27.64$B 且为最优可行点。条件 `D ≤ D_eff` 会把所有重复训练点判为不可行，逻辑方向反了。建议改为 `D_eff ≤ D`（并检查 `D_eff` 及 R 在已拟合/验证范围，R 为整数，D 不超过预算与数据许可；若固定 token 预算另有 `D ≤ D_max`）。
- [major] `src/content/handbook/eval/res/scaling/compute.md:313`（及 `:160`、`:254`） — 原文：“……以及推理成本感知训练、固定预算训练时程、低精度缩放与模型裁剪/上循环策略对最优尺寸的影响。”→ `eval.json` 的 `ev.res.scaling.compute` keypoint 5 为“推理成本感知训练、固定预算训练时程与低精度缩放修正最优模型尺寸；模型裁剪/升级策略也需纳入”。正文只覆盖 upcycling（上循环，`:160`、`:254`），全文没有“模型裁剪/剪枝/降参/downscaling”的机制、条件或来源。覆盖检查宣称已覆盖“模型裁剪/上循环策略”不实。建议在“变体/权衡”或“误区”补 1–2 段说明模型裁剪（pruning/checkpoint 删除/蒸馏缩小模型）如何改变有效 N、训练/推理成本与最优尺寸，并给出适用条件与来源；若确定不覆盖，应把覆盖检查改为“上循环；模型裁剪不在本单元边界”，并同步 keypoint。
- [nit] `src/content/handbook/eval/res/scaling/compute.md:233` — 原文“$D^\ast\approx79.9\,\mathrm{B}$”；用 `6ND+2NG=1000`（N,D,G 以 B 计）数值求解得 $D^\ast\approx79.84$B（四舍五入一位为 79.8B），$N^\ast\approx1.4727$B、$L^\ast\approx2.41382$。数值偏差 0.1B 不影响结论，建议统一舍入；`compute.md:239` 的 $\rho_{\mathrm{inf}}\approx29.4\%$ 与精确值 29.45% 一致。
- 复算确认：`compute.md:195-228` 玩具模型 $N^\ast=3.027$B、$D^\ast=55.07$B、$L^\ast=2.3598$；100 倍算力 $N$ 扩大 8.00、$D$ 扩大 12.50；数据受限表 $R=1..6$ 的 $D_{\mathrm{eff}}$ 与 $L$（除 R=5 末位 0.0001 舍入）一致，$R=3$ 最优、$R=4$ 有效数据 69.1%、数据墙代价 0.0426 nat 均一致；推理账单 $N=1.47$B、$D\approx79.8$B、$D/N\approx54.2$、$\rho\approx29.4\%$、纯训练配置超支 60.5%、token +45% 均与正文一致。

### ev.res.scaling.emergent 涌现能力争议与指标伪影

结论：Fail（blocker + minor）。$p^L$、过渡宽度、阈值上尾、Wilson 区间、样本量 384、表内 5 个尺度的 Wilson 区间与阈值 5%/10%/40% 的起跳移动均复算通过；问题集中在来源证据类型与一处导数表述。

- [blocker B1] `src/content/handbook/eval/res/scaling/emergent.md:178` — 原文：“2022 年 [Wei 等](source:emergent-2022)（预印本）把‘涌现能力’定义为……该预印本提出了重要问题”。→ arXiv:2206.07682 的 comment 为“Transactions on Machine Learning Research (TMLR), 2022”，OpenReview `yzkSU5zdwD` 显示“Accepted by TMLR”；`emergent-2022` 应为同行评议期刊（TMLR 2022），不是预印本。同文件 `:202` 参考文献与 `scaling.md:66` 同样误标；按 §6 B1 统一修复。
- [minor] `src/content/handbook/eval/res/scaling/emergent.md:90` — 原文：“其最大值在 $p=1$ 处为 $L$，而在 $p=0.5$ 处为 $L/2^L$，随 $L$ 指数下降。”→ 对 $A_L(p)=p^L$ 有 $dA_L/dp=Lp^{L-1}$；在 $p=0.5$ 处为 $L(1/2)^{L-1}=2L/2^L=L/2^{L-1}$，不是 $L/2^L$。建议改为 $L/2^{L-1}$（或 $2L/2^L$）。不影响后续“指数下降”的定性结论。
- [nit] `emergent.md:182` 与前文一致地承认“没有 2024+ 一手直接涌现复现”；这是诚实边界，不是缺陷；可继续保留。`emergent.md:129` 表内“连续指标 95% 区间（N=1000）”实际按 Wilson 形式算得，建议在表头注明“Wilson”，以免读者按 Wald 公式复算出现末位差。

### ev.res.scaling.proxy 代理指标、排名稳定性与外推误差

结论：Pass。未发现需修复的学术问题；Spearman/Kendall/精确置换、交叉点、McNemar、等预算重复采样阈值与表中五方法三尺度数字全部复算一致。

- [nit] `src/content/handbook/eval/res/scaling/proxy.md:244`、`:268`（以及 `forecast.md:224,254,282`） — s1 现标为“预印本”；OpenReview `LdH0vrgAHm` venue 为“Reasoning and Planning for LLMs @ ICLR2025”（ICLR 2025 workshop，非主会）。若按非 archival workshop 处理，保留“预印本/工作坊论文”均可，但建议在首次出现处注明“ICLR 2025 workshop”，以免读者误解为仅 arXiv 或误当成 ICLR 主会论文。
- 复算确认：`proxy.md:179-204` 表内名次与 $\rho(20,22)=0.900$、$\rho(22,24)=0.800$、$\rho(20,24)=0.500$、$\tau=0.40$、一致率 0.70、$x^\ast=23.33$、$\hat\Delta=-0.05$、SE≈0.0264、CI≈[-0.102,0.002]、z≈1.89、p≈0.059 均一致；`:206-210` 测试时预算 $C_{10}^{(s)}=0.8926$、$p_b$ 阈值 0.6723 一致；M=5 精确置换分布（120 种，ρ≥0.9 为 5/120、ρ≥0.8 为 8/120、ρ≥0.5 为 27/120）与源码逐项一致。

### ev.res.scaling.forecast 推理/测试时扩展、能力预测与外推不确定性

结论：Fail（blocker + 3 个 major）。pass@k 无偏估计、pass^k、异质题目饱和、等预算翻转阈值与全部文献实证数字（Snell 4×/14×、Monkeys 15.9%→56% vs 43%、s1 27%/50%→57%、DAPO 50 分、AI 调查 2778 人/各年份）均与 arXiv/OpenReview 摘要一致；问题在来源证据类型、验证器公式、自测 3 与 keypoint 5 覆盖。

- [blocker B1] `src/content/handbook/eval/res/scaling/forecast.md:226-228` — 原文表格：“[Kimi k1.5]（技术报告/预印本）；[DAPO]（技术报告/预印本）”、“[Ruan 等]（预印本）”、“[推理感知]、[固定预算训练]、[精度缩放]（均为预印本）”；`:248` “多为预印本或技术报告”；`:256` “DAPO……（技术报告/预印本）”；`:258` “Ruan 等（预印本）……[推理感知缩放]（预印本）……[固定预算之外的训练]（预印本）……[精度缩放]（预印本）”；`:283-289` 参考文献同样误标。→ 按 §6 B1：observational-scaling=NeurIPS 2024 spotlight、inference-optimal=ICML 2024 poster、beyond-horizon=NeurIPS 2024 spotlight、precision-scaling=ICLR 2025 Oral、dapo=NeurIPS 2025 poster（OpenReview `2a36EMSSTp`，作者/标题一致；arXiv 尚无 venue 字段）；均不应写作“预印本/仅技术报告”。`topic scaling.md:68,88` 同步修正。
- [major] `src/content/handbook/eval/res/scaling/forecast.md:136-141` — 原文：“设验证器在至少一个正确样本存在时最终输出正确答案的概率为 $q_n$……错误接受率为 $r_n$；粗略地可写
  $S_{\mathrm{real}}\approx q_n C_n+(1-q_n)C_n\cdot r_n$（错误接受带来的假成功）且真实可靠成功不超过 $C_n$。”→ 若 $q_n$ 定义为“至少一个正确样本存在时输出正确答案的概率”，则真实可靠成功 $S_{\mathrm{true}}=q_n C_n\le C_n$；第二项 $(1-q_n)C_n r_n$ 属于错误接受造成的**表面通过**，不应计入 $S_{\mathrm{real}}$；且当不存在正确样本（概率 $1-C_n$）时验证器也可错误接受（记 $r_n'$），该项也遗漏。建议改写为：
  $S_{\mathrm{true}}=q_n C_n\le C_n$；
  $S_{\mathrm{obs}}=q_n C_n+(1-q_n)C_n r_n+(1-C_n)r_n'$（表面/观察成功率），并说明 $S_{\mathrm{obs}}$ 可高于 $S_{\mathrm{true}}$ 且增加 $n$ 不一定提高 $S_{\mathrm{true}}$。后续 `:143` 关于 SWE-bench Lite 的实证不受影响。
- [major] `src/content/handbook/eval/res/scaling/forecast.md:272` — 原文自测 3 要点：“前者 $0.5(1-0.8^{10})=0.4463$，极限 $0.5$；后者 $1-0.9^{10}=0.6513$，极限 $1$。仅看 $n=10$ 会误判前者更强，必须看饱和与题目分层。”→ 数值本身正确，但结论与数值矛盾：$n=10$ 时后者 0.6513 > 前者 0.4463，$n\to\infty$ 时后者 1 > 前者 0.5，两个时点都是后者更强，不存在“误判前者更强”。建议二选一修复：(a) 把另一模型单次成功率改为 $p=0.02$：则 $n=10$ 时 $1-0.98^{10}\approx0.1829<0.4463$（有限样本下后者/均匀模型看起来更弱），但极限 $1>0.5$，才真正展示“只看 n=10 会误判”；或 (b) 保留 $p=0.1$，把结论改为“两者在 n=10 与极限下均为后者更强；此例说明不能只看 n=10 的排序，还需报告上限 q 与分层”。
- [major] `src/content/handbook/eval/res/scaling/forecast.md:291`（keypoint 5，对照 `eval.json:ev.res.scaling.forecast.keypoints[4]`） — 原文覆盖检查：“……小规模代理排名反转，需跨规模验证和置信区间。”但正文 `:27` 把“排名反转”作为先修归 `ev.res.scaling.proxy`，`:291` 边界又称“小规模排名稳定性、跨规模因子消融与代理外推误差归 proxy”；全文除测试时等预算翻转阈值（`:211-217`）外，没有讨论小规模代理实验的跨规模排名反转、跨规模排名相关及置信区间。keypoint 5 明确要求本单元覆盖“预测与排名稳定性……小规模代理排名可随规模反转，需跨规模验证与置信区间”，只出现于目标与覆盖检查，属实质未覆盖。建议补一小节（约 600–900 字）：说明观测缩放/公开模型预测或小规模测试时扩展若用于排名，必须报告跨规模排名相关（Spearman/Kendall）+配对区间/置换、留出模型族或任务验证、等预算与验证器质量；细节链接 proxy，但给出量化判据与反例。
- 复算确认：`:193-217` 的 $n=10,c=2,k=5$ 无偏 0.7778、naive 0.6723、$0.2^5=0.00032$、异质题目 $C_{10}=0.4463$、$C_{50}\approx0.5$、等预算 $C_{12}^{(s)}=0.8578$、$p_b$ 阈值 0.4780、$p_b=0.50$ 时 0.875、$p_b=0.45$ 时 0.8336 均一致；$n=10,c=2,k=5$ 无偏估计 0.7778 与 pass^5 0.03125 一致。

## 3. 主题页发现

### `ev.res.literature`（`src/content/handbook/eval/res/literature.md`）

- 结构完整：7 个 H2 覆盖模块问题/目标、四单元知识树与分工、技术演进、先修/关联/岗位、学习路线与成果、前沿开放问题、阅读顺序与检查方式；28 个站内链接覆盖全部 4 个单元和相邻主题。
- SVG：内联 `<figure class="theory-figure">`，XML 结构合法，`role="img"`，含 `<title>`/`<desc>` 与纯文本 `<figcaption>`；四框与贯穿横条和正文四单元分工一致。
- 来源与叙述：PRISMA（BMJ 2021）、Cochrane（2024 手册）、GRADE（2008）、Egger/Duval-Tweedie、Keshav、REFORMS、污染分类（ACL 2024 CONDA）、多宇宙（FAccT 2024）、PaperQA2（预印本）、LLM4SCREENLIT（IST 2026）、Phantom References（预印本 2026-07）标注均与 `sources.json` 一致，未发现把近年来预印本写成定论的问题。
- [nit] 篇幅 9,388 非空白字符 / 4,241 汉字，高于写作简报目标 3,000–5,000 非空白字符（未违反 2,500 字符下限，check 无 problem）；若需严格统一体例可压缩约 40%，不影响验收。
- [nit] `eval.json` 主题 `sources` 绑定 13 条，主题页引用 12 条；`llm-peer-review-risks-2024` 未在主题页或四个单元出现。可在前沿/开放问题补一条同行评审风险引用，或清理主题级绑定。
- 外部依赖提醒：主题页/`search.md`/`synthesis.md`/`read.md` 链接 `topic:ev.res.automation`；本次审计时 `src/content/handbook/eval/res/automation.md` 仍缺失（仅单元文件存在），`eval.json` 与 `check-eval-topic` 视 ID 可通过，但构建前需主代理确认该主题页补齐。

### `ev.res.scaling`（`src/content/handbook/eval/res/scaling.md`）

- 结构完整：7 个 H2 覆盖模块问题/目标、五单元知识树、技术演进、先修/关联/岗位、学习路线、前沿开放问题、阅读顺序与检查；31 个站内链接覆盖全部 5 个单元；SVG XML 合法，含 `<title>`/`<desc>`、`role="img"` 与纯文本 `<figcaption>`，五框 + 底部横条与正文一致。
- [blocker B1] `src/content/handbook/eval/res/scaling.md:66,68,88` — 证据类型标注重复误标：`:66` “涌现能力（预印本）”应为 TMLR 2022 期刊论文；`:68` “Beyond Fixed Durations，预印本”“Inference-Optimal、Precision Scaling，均为预印本”“观测缩放（预印本）”分别应为 NeurIPS 2024 spotlight、ICML 2024、ICLR 2025 Oral、NeurIPS 2024 spotlight；`:88` “推理感知最优、固定预算训练时程与精度缩放（均为预印本）”“Ruan 等（预印本）”同样错误。此外 `:68,88` “DAPO（技术报告/预印本）”应补注 NeurIPS 2025 poster。修复见 §6 B1。
- 除证据类型外，主题页对 2024–2026 年路线的综合（测试时/重复采样/RL/观测缩放/专家调查）与各单元边界清晰，未发现把单一预印本最佳结果写成普适律；测试时扩展、观测缩放与专家调查的主观/条件性均有强调。
- [nit] 篇幅 8,404 非空白字符 / 4,352 汉字，高于目标 3,000–5,000（不违反下限）；可在保持前沿/导航前提下压缩。
- 来源绑定说明：主题页引用 15 条来源（`eval.json` 主题绑定 18 条）；`upcycling-2025`、`errorbars-2024`、`scalingtransfer-2021` 未在主题页出现但在对应单元被完整引用，不构成缺失。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| ev.res.literature.search | 无硬缺口；keypoint 3 “减少发表偏倚”与正文 `:115` 的纠正式表述不一致（minor） | 无；先修/直觉融入问题动机与边界段（未单列 H2，nit） | 与 appraisal/synthesis/read 及 method/integrity/automation 边界清楚；`topic:ev.res.automation` 页面待主代理补齐 |
| ev.res.literature.appraisal | 无 | 无 | 单篇判断与检索/综合/阅读单元边界清楚；GRADE 适配明确非官方 ML 扩展，表述审慎 |
| ev.res.literature.synthesis | 无硬缺口；keypoint 2 定性综合与 keypoint 3 外部效度/实践重要展开偏薄（minor 观察） | 无 | 检索→单篇→综合→阅读与引用链分工清楚；明确相关性非因果、AI 不可比与多宇宙 |
| ev.res.literature.read | 无硬缺口；keypoint 2 “被引/施引关系”仅弱覆盖（见 minor） | 无 | 检索/筛选、分级、综合归相邻单元；引用核验与披露职责清楚 |
| ev.res.scaling.laws | keypoint 5 的“推理成本会改变外推结论”未在正文展开（minor，仅在边界/相邻单元交叉引用） | 无 | 拟合外推与 compute/emergent/forecast 边界清楚；跨预训练缩放律主题不重复 |
| ev.res.scaling.compute | keypoint 5 “模型裁剪”未覆盖（major），覆盖检查 `:313` 却声称覆盖“模型裁剪/上循环策略”；keypoint 3 优化器/正则化依赖仅声明未展开（minor 观察） | 无 | 配比/重复/推理/精度/上循环边界清楚；需修正 `D <= D_eff` 可行性条件与 D*/N* 公式 |
| ev.res.scaling.emergent | 无；全部 5 条 keypoints 实质覆盖，且诚实声明无 2024+ 直接涌现复现 | 无 | 指标伪影与 eval 指标定义、proxy/forecast 测试时扩展边界清楚 |
| ev.res.scaling.proxy | 无；跨规模排名、交叉消融、外推误差、公开日志、测试时预算均覆盖 | 无 | 与 laws/compute/emergent/forecast 边界清楚；明确等预算口径与验证器质量 |
| ev.res.scaling.forecast | keypoint 5 “小规模代理排名可随规模反转，需跨规模验证与置信区间”未实质覆盖（major；正文只委托 proxy） | 无 | 测试时扩展/观测缩放/专家调查/成本精度路线覆盖扎实；但需补排名稳定性应用段而非仅覆盖检查宣称 |

补充说明：
- 九类认知要素（问题动机、定义/假设、推导/机制、手算示例、对比权衡、误区/反例、前沿、自测、来源）在 9 个单元中均实质具备；每单元均有 ≥3 条误区、5 题自测及参考来源，未发现模板化空壳或跨单元复制段落（审计 0 重复）。
- 文献 4 单元未设置独立“先修与直觉”H2，但以问题场景和边界段的先修链接承载（content-brief 第 2 要素）；若追求体例严格统一可补小节，不影响九要素判断。

## 5. 门禁输出

### `node scripts/check-eval-topic.mjs ev.res.literature`

- `count: 0`，`problems: []`。
- `files`: `ev.res.literature.appraisal` 17,643 chars / 9,509 汉字 / formulas 110 / tables 22 / codeBlocks 1 / sourceLinks 10 / internalLinks 15；`read` 16,459 / 8,966 / 99 / 15 / 1 / 10 / 13；`search` 17,710 / 9,991 / 132 / 14 / 1 / 8 / 11；`synthesis` 18,666 / 8,698 / 264 / 12 / 1 / 11 / 12；主题页 `ev.res.literature` 9,388 / 4,241 / 12 / 6 / 0 / 15 / 28；所有文件 `problems: []`。

### `node scripts/check-eval-topic.mjs ev.res.scaling`

- `count: 0`，`problems: []`。
- `files`: `compute` 15,872 chars / 7,416 汉字 / formulas 280 / tables 23 / codeBlocks 1 / sourceLinks 26 / internalLinks 10；`emergent` 11,538 / 6,969 / 218 / 20 / 1 / 9 / 11；`forecast` 18,153 / 9,886 / 213 / 15 / 1 / 53 / 16；`laws` 12,670 / 6,875 / 179 / 19 / 1 / 14 / 11；`proxy` 14,568 / 7,843 / 251 / 14 / 1 / 18 / 11；主题页 `ev.res.scaling` 8,404 / 4,352 / 17 / 7 / 0 / 15 / 31；所有文件 `problems: []`。

### `node scripts/eval-audit.mjs --write`

- 最近一次运行（`output/eval-audit.json` summary，generatedAt `2026-12-25T18:54:32.940Z`）：`expected: 193`，`present: 192`，`units: 155`，`issues: 2`，`warnings: 0`。
- 过滤本次 11 个文件：`issues: 0`、`warnings: 0`、28 字 shingle 重复对 `0`。即本复核范围内无审计问题、无重复段落告警。
- 全库残留 2 条均不在本复核范围：`ev.res.automation`（topic，content file missing）；`ev.res.automation.governance`（unit，exact paragraph duplicated with `ev.res.method.question`）。提醒主代理在补齐 automation 主题页时一并处理。
- 说明：复核期间其他主题文件在并行补齐，早先一次 audit 曾显示 11 个 missing，最新输出为上述状态；本报告以 18:54:32 的运行结果为准。

## 6. 必须由主代理修复的清单

按严重程度排序；同一来源在多个文件的重复误标合并为 B1，不重复计数。

### Blocker（3 项）

| 编号 | 位置 | 问题与原文 | 核验依据与建议修复 |
| --- | --- | --- | --- |
| B1 | `src/data/knowledge/sources.json` 及 scaling 主题页/4 单元共 12 处以上 | 7 个同行评议来源被系统性写成“预印本/技术报告/预印本”：`emergent-2022`、`observational-scaling-2024`、`beyond-horizon-2024`、`inference-optimal-2024`、`precision-scaling-2024`、`upcycling-2025`、`dapo-2025`（另 `s1-2025` 为 workshop，见 nit） | 2026-12-25 核验：① `emergent-2022`：arXiv:2206.07682 comment “Transactions on Machine Learning Research (TMLR), 2022”；OpenReview `yzkSU5zdwD` “Accepted by TMLR”。② `observational-scaling-2024`：arXiv:2405.10938 comment “Accepted at NeurIPS 2024 as a spotlight”；OpenReview `On5WIN7xyD` “NeurIPS 2024 spotlight”。③ `beyond-horizon-2024`：arXiv:2405.18392 comment “Spotlight at NeurIPS 2024”。④ `inference-optimal-2024`：arXiv:2401.00448 comment “In the 41st International Conference on Machine Learning, 2024”；OpenReview `0bmXrtTDUu` “ICML 2024 Poster”。⑤ `precision-scaling-2024`：OpenReview `wg1PCg3CUP` “ICLR 2025 Oral”（bibtex ICLR 2025）。⑥ `upcycling-2025`：arXiv:2502.03009 comment “ICML 2025”；OpenReview `ZBBo19jldX` “ICML 2025 poster”。⑦ `dapo-2025`：OpenReview `2a36EMSSTp` “NeurIPS 2025 poster”（标题、作者与 arXiv:2503.14476 一致）。修复：更新 `sources.json` 的 `venue`/`note`/必要时 `year`（`verified` 改 2026-12-25）；把正文所有“预印本”改为对应“同行评议会议/期刊”标注，并删除/改写“均为预印本，所以证据等级有限”的推理；`dapo` 改为“技术报告/预印本（NeurIPS 2025 poster）”。具体误标位置：`scaling.md:66,68,88`；`laws.md:261,283,284`；`compute.md:286,308-311`；`emergent.md:178,202`；`forecast.md:226-228,233,248,256,258,284-288`（`:281-282,289` 的 Monkeys/s1/AI 调查标注正确，不在误标内）；`sources.json` 行：`dapo` 723-732、`upcycling` 1893-1902、`beyond-horizon` 2143-2152、`inference-optimal` 2776-2785、`observational-scaling` 3277-3286、`precision-scaling` 3481-3490、`emergent` 6295-6304。 |
| B2 | `src/content/handbook/eval/res/scaling/compute.md:102-106` | `D*/N*` 公式系数幂与 C/6 指数均错（见 §2 推导） | 正确推导：`D*/N*=(βB/(αA))^{2/(α+β)}(C/6)^{(α-β)/(α+β)}`。请替换公式并用玩具参数校验（或用 `N*,D*` 两式直接相除）。 |
| B3 | `src/content/handbook/eval/res/scaling/compute.md:180` | 伪代码可行性 `D ≤ D_eff` 方向反了；按定义 $D=UR$、$D_{\mathrm{eff}}=U g(R)$，$R>1$ 时 $D_{\mathrm{eff}}<D$，会错误排除全部重复训练点（包括正文最优的 R=4） | 改为 `D_eff ≤ D`（并检查 $D_{\mathrm{eff}}$、$R$ 在拟合/验证范围且 $R$ 为整数，$D$ 满足预算与数据许可；固定 token 预算另加 `D ≤ D_max`）。 |

### Major（6 项）

| 编号 | 位置 | 问题与原文 | 建议修复 |
| --- | --- | --- | --- |
| M1 | `src/content/handbook/eval/res/literature/synthesis.md:202` | `\hat\tau^2=\frac{14.0-3}{400-400^2/400}=...=\frac{11}{400-100}`：`400^2/400=400`，第一式分母 0 且与下一式矛盾 | 改为 `\frac{11}{400-4\times100^2/400}`（即 `400-40000/400=300`）；结果 11/300 不变 |
| M2 | `src/content/handbook/eval/res/literature/synthesis.md:84,212` | 预测区间公式/算例用 1.96，k=4 时应用 $t_{k-2,0.975}=4.303$；现区间 `(-0.131,0.731)` 过窄 | 一般式改用 $t_{k-2,1-\alpha/2}$ 或明确大 k 正态近似；k=4 时给出约 `(-0.646,1.246)` 或删除数值 |
| M3 | `src/content/handbook/eval/res/scaling/forecast.md:136-141` | 验证器公式把 `(1-q_n)C_n r_n`（假成功）计入 `S_real`，并漏掉无正确样本时的错误接受；定义自相矛盾 | 区分 `S_true=q_n C_n` 与 `S_obs=q_n C_n+(1-q_n)C_n r_n+(1-C_n)r_n'`；说明 `S_true≤C_n` 与 `S_obs` 可虚高 |
| M4 | `src/content/handbook/eval/res/scaling/forecast.md:272` | 自测 3 要点称“仅看 n=10 会误判前者更强”，但其数值 0.4463<0.6513、极限 0.5<1，前后者都是后者更强 | 改题中另一模型为 p=0.02（n=10 时 0.1829<0.4463，极限 1>0.5）以真正展示有限样本误判；或改结论为说明饱和上限与分层 |
| M5 | `src/content/handbook/eval/res/scaling/forecast.md:291`（对照 `eval.json` keypoint 5） | 覆盖检查宣称覆盖“小规模代理排名反转，需跨规模验证和置信区间”，正文 `:27` 却委托 proxy，且无实质段落 | 补一小节：跨规模排名相关/配对区间、留出模型族/任务验证、等预算与验证器质量，引用 proxy 但不重复其全部推导；或同步 keypoint |
| M6 | `src/content/handbook/eval/res/scaling/compute.md:313`（对照 keypoint 5） | 覆盖检查宣称覆盖“模型裁剪/上循环策略”，正文只有 upcycling（`:160`、`:254`），没有模型裁剪/剪枝机制与条件 | 补 1–2 段“模型裁剪/剪枝/缩小有效 N 对最优尺寸的影响与失效条件”，附来源/假设；或明确剔除该子项并同步 keypoint 与覆盖检查 |

### Minor（9 项）

| 编号 | 位置 | 问题与修复 |
| --- | --- | --- |
| m1 | `literature/appraisal.md:175` | `0.00004712` → `0.00004704`（`0.64×0.36+0.60×0.40=0.4704`，除以 10000）；最终 0.00686 不变 |
| m2 | `literature/appraisal.md:229` | “四个维度中的……”→“五个维度中的偏倚风险、间接性与不精确这三个维度……” |
| m3 | `scaling/laws.md:209` | `\hat y_0=...=0.6038` → 0.6036（精确 0.60358，且与 $\hat L_0=1.8287$ 对应） |
| m4 | `scaling/laws.md:286` | keypoint 5 的“推理成本会改变外推结论”未在正文展开；建议在边界补一句并指向 compute/forecast，或同步 keypoint |
| m5 | `literature/read.md:185` | “按 7.2% 的期望”应为“按该单侧 95% 上界 7.2% 折算最多约 29 条”；7.2% 是上界不是期望 |
| m6 | `literature/read.md:256` | 覆盖检查称覆盖“被引/施引关系”，正文仅弱覆盖；补文献矩阵的引文关系字段/交叉引用 `search.md:113-115`，或收窄覆盖声明 |
| m7 | `literature/search.md:115,289` vs `eval.json` keypoint 3 | 正文“不能校正发表偏倚，只能部分弥补漏检”学术上正确；建议同步 keypoint 为“减少漏检；对发表偏倚作用有限且可能放大引用偏差”，避免数据/正文相反 |
| m8 | `literature/search.md:133` | LLM4SCREENLIT 仅概述“不能只报准确率”；建议补 WMCC/Lost Evidence、混淆矩阵完整性、不可分类输出按阳性复核及摘要中的实证比例（仅 10% 报 MCC、24% 报全混淆矩阵等），以匹配 keypoint 5 的“实证评估” |
| m9 | `scaling/emergent.md:90` | 导数在 $p=0.5$ 处为 $L/2^{L-1}$（或 $2L/2^L$），不是 $L/2^L$ |

### Nit（4 项）

| 编号 | 位置 | 建议 |
| --- | --- | --- |
| n1 | `literature/appraisal.md:111,178` | 双侧检验 p 值公式用绝对值 `\Pr(|T(X)|\ge|t_obs|`；严格“下界>3”需“半宽<1个百分点” |
| n2 | `scaling/compute.md:233` | $D^\ast\approx79.9$B 精确约 79.84B（→79.8B）；$N^\ast\approx1.47$B、$L^\ast\approx2.4138$ 不变 |
| n3 | `scaling/proxy.md:244,268`、`forecast.md:224,254,282`、`scaling.md:68,88` | s1-2025 为 ICLR 2025 workshop（OpenReview `LdH0vrgAHm`）“Reasoning and Planning for LLMs @ ICLR2025”；建议注记“预印本/ICLR 2025 workshop（非主会）”，避免误解 |
| n4 | `literature.md`、`scaling.md` | 篇幅 9,388/8,404 高于主题页目标 3,000–5,000（check 无 problem）；`eval.json` 主题绑定 `llm-peer-review-risks-2024` 未被引用；`topic:ev.res.automation` 目标页待主代理补齐 |

### 范围外/需主代理确认

- `output/eval-audit.json` 中 `ev.res.automation` 主题页缺失、`ev.res.automation.governance` 与 `ev.res.method.question` 存在整段重复：不属于本次两主题，但会影响全站构建/验收，请主代理一并处理。
- `sources.json` 中相关 `verified` 字段当前为 `2026-12-23`；按 B1 修复后建议统一更新为 `2026-12-25` 并在来源 notes 中写入 venue。
- 文献单元未单列“先修与直觉”H2（内容融入动机/边界段）；若按 content-brief 逐项体例检查，可选择性补小节，不阻断。

## 7. 亮点与总体判断

**ev.res.literature（建议验收通过，修复 minor 后更佳）**
- 证据链组织清晰：检索/PRISMA → 批判性阅读/GRADE → 元分析/异质性 → 三遍阅读/引用核验，四单元边界与输入输出衔接明确，没有重复段落。
- 手算质量高：PRISMA 计数恒等式与 9 研究/12 报告映射、筛选混淆矩阵、WSS@95、Lincoln–Petersen/Chapman、0/40 上界、GRADE 10,000 题/臂的 CI 与 18,102 样本量、标签噪声 84% 因子、15% 污染、20% 失败运行、Q/I²/τ²、Egger 回归、trim-and-fill、三遍阅读 78.1% 节省、幻觉引用概率 87.6% 与 Wilson 区间均可复算且相互自洽（除 M1/M2 与 m1 外无数字误差）。
- 学术审慎：反复区分预印本/同行评议/官方手册/研讨会；明确 GRADE 是 AI 适配建议而非官方规则；对观测/相关性非因果、AI 不可比、发表偏倚的小样本局限、LLM 筛选/引用的通报与责任均有实质讨论；自我批评性边界（如引文追踪不能校正发表偏倚）表述准确。
- 唯一较明显的学术统计问题是 synthesis 的小样本预测区间与中间式（M1/M2）；修复后文献主题可达高质量验收标准。

**ev.res.scaling（当前 Fail，修复 B1–B3 与 M3–M6 后再复验）**
- 内容深度与可学习性很强：laws 的五点对数线性回归、杠杆与预测区间；compute 的固定算力最优推导、数据受限 toy 表、推理账单平衡；emergent 的 $p^L$ 过渡宽度、Wilson 与阈值敏感性；proxy 的 Spearman/Kendall/精确置换、交叉点、McNemar 与等预算翻转阈值；forecast 的 pass@k/pass^k、异质饱和、等预算阈值与四档证据分级，均围绕“口径—推导—反例—自测”展开，且 9 个单元所有数值算例（除本文列出的舍入/笔误）经复算一致。
- 对前沿的克制值得保留：观测缩放、专家调查、RL 技术报告、精度/推理成本缩放均标明适用条件与争议，没有把单一最佳结果写成普适缩放律；emergent 单元明确承认缺 2024+ 直接复现，forecast 将主观调查与实验证据分开，符合本领域“测量、风险与证据”的定位。
- 主要风险是**证据等级系统性误标（B1）**：把 7 个 NeurIPS/ICML/ICLR/TMLR 同行评议工作反复写成预印本/技术报告，直接削弱本主题“区分证据类型”的教学主张，且 `compute.md:286` “三项预印本”还列出四项；必须全局修正并同步 `sources.json`。其次是 compute 的两处公式/伪代码错误（B2/B3）与 forecast 的验证器定义、自测结论、keypoint 覆盖缺口（M3–M5），均为可定位、可执行的局部修复。
- 修复后的复验重点建议：重跑 `check-eval-topic` 与 `eval-audit`；抽查 B1 的 7 个来源正文标注与 `sources.json` 是否一致；重新手工复算 `compute.md:103-105`、`:180` 与 `synthesis.md:202,212`、`forecast.md:136-141,272`；补写 M5/M6 后核对 keypoint 覆盖与覆盖检查文字；确认 `ev.res.automation` 主题页已补齐且所有站内链接可解析。

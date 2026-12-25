# ev.res.method / ev.res.artifact / ev.res.ethics 独立复核报告

- 复核日期：2026-12-25
- 复核范围：`ev.res.method`（主题页 + `question` / `hypothesis` / `falsify` / `practice` 4 单元）、`ev.res.artifact`（主题页 + `paper` / `model` / `data` / `open` 4 单元）、`ev.res.ethics`（主题页 + `human` / `data` / `dualuse` / `review` 4 单元），共 15 个页面（3 主题页 + 12 单元页）。
- 复核方法：完整通读 15 页；运行 `node scripts/check-eval-topic.mjs <topic>` 与 `node scripts/eval-audit.mjs --write`；用 Node/Python 逐项复算手算示例、公式与自测答案；对照 `src/data/knowledge/sources.json` 核验年份、venue、类型与注释，并用 arXiv API/HTML、OpenReview API、Crossref、欧盟委员会、美国版权局、International AI Safety Report、NeurIPS 与 ICMJE 官方页面抽查来源、日期与证据类型（检索日期 2026-12-25）。本报告之外未修改任何正文、数据或脚本。
- 统计：主题页 3 个、单元页 12 个；非空白字符 157,105、汉字 73,819。分主题：`ev.res.method` 50,997 字符 / 22,670 汉字；`ev.res.artifact` 50,898 / 23,965；`ev.res.ethics` 55,210 / 27,184。
- 严重度口径：blocker = 证据等级误标、核心推导/公式失效或手算示例明示数值相互矛盾；major = 实质性的来源内容误述或框架/边界错误；minor = 局部数值、日期口径或表述不严谨；nit = 体例、舍入与图示建议。

## 1. 结论总表

| 主题 | 单元 | 结论 | 主要问题 |
| --- | ---: | --- | --- |
| `ev.res.method` | 4 | Pass with fixes | 1 major（`question` 把 Palavalli 等的污染分类误述为“预训练/后训练/基准任务”）；2 minor（`question` 自测答案 SE；`method`/`falsify` 对 Evaluation Power 论文的推断式转述） |
| `ev.res.artifact` | 4 | Pass with fixes | 2 blocker（DCLM 实为 NeurIPS 2024 D&B Poster，却在 `artifact`/`ethics` 多处标成预印本；`data.md:139` 近重复计数 36,000 与总数 97,600 矛盾）；1 major（`open.md:85` MOF 等级名与顺序错）；4 minor/nit（Wilson 舍入、许可审计样本口径、主题页“系统卡”边界措辞、MOF 来源注记） |
| `ev.res.ethics` | 4 | Pass with fixes | 1 blocker（继承同一 DCLM 证据等级误标：`data.md:95,170,192`）；2 minor（EU AI Act 适用时间线未单列 GPAI 2025-08-02 且 Omnibus 缺来源指针；主题页超推荐长度、`data.md:125` 份额措辞） |

全局去重后：**blocker 2 项、major 2 项**、minor 6 项、nit 4 项。`check-eval-topic` 三主题均 `count: 0`；范围内无未解析链接、占位语、H1、标题公式、表格裸 `|`、figcaption 公式/Markdown，也无 28 字 shingle 重复警告。

## 2. 逐单元发现

### ev.res.method.question 从现象到可回答的问题

- [major] `src/content/handbook/eval/res/method/question.md:119`、`src/content/handbook/eval/res/method/question.md:244`（并见主题页 `src/content/handbook/eval/res/method.md:63`）— 原文：“Palavalli 等把污染分为预训练、后训练与基准任务污染等类型”（119）；“Palavalli 等区分预训练、后训练与基准任务污染”（244）；主题页“LLM 污染又分为预训练、后训练与基准任务”（63）→ 与来源不符。核验：arXiv:2407.08716v1 摘要明确说本文 taxonomy 分类的是 “contamination encountered by LLMs **during the pretraining phase**”；正文 §2.1 的类别是**数据集级**（selection / distribution；identity 即 verbatim）与**实例级**变换（masking / noising / augmenting 等），§2.2 还区分不构成污染的现象（language understanding、prior task understanding、transductive learning）。全文没有 “post-training” 或 “benchmark-task contamination” 类型（HTML 检索零命中）。→ 建议把三处改写为“Palavalli 等按数据集级（selection/distribution，含 verbatim）与实例级（masking/noising/augmenting 等）组织**预训练阶段**污染分类，并区分语言理解、先验任务理解与转导学习等非污染现象”；若确实要讲“预训练/后训练/基准任务”的三层泛化分类，应另引真正提出该分层的来源，不能挂在 Palavalli 等名下。`question.md:82` 的“预训练重叠、后训练污染或重复样本”可保留为一般受污染子集示例，但避免与 Palavalli 分类连读。
- [minor] `src/content/handbook/eval/res/method/question.md:255` — 原文自测 2 答案：“SE $=\sqrt{0.68\times0.32/500+0.71\times0.29/500}\approx0.0299$；差距 0.03；$z\approx1.00$，双侧 $p\approx0.32$。”→ 复算：$0.2176/500+0.2059/500=0.0008470$，$\sqrt{}=0.02910$（不是 0.0299）；$z=0.03/0.02910=1.031$，双侧 $p\approx0.303$。→ 将 0.0299 改为 0.0291，将 $z\approx1.00$、$p\approx0.32$ 改为 $z\approx1.03$、$p\approx0.30$；结论“还需检查配对与污染”不变。
- 其余复算通过：400 题 Wilson 区间 $[0.6534,0.7428]$ 与 $[0.6949,0.7806]$（逐项验证）、SE $0.03172$、$z=1.26$、$p\approx0.21$、MDE $8.89$ 个百分点、每组 1,977；污染混合关系与干净差距（$c=0.10$ 时 $71.11\%$ 对 $71.11\%$，干净差距 0）；96%→98% 的饱和例子、headroom 4 个百分点与 $g_{\rm rel}=50\%$ 均与正文一致。问题规格六元组、探索/验证分离、审计流程与自测 3–5 的答案要点完整。

### ev.res.method.hypothesis 假设、竞争解释与可证伪预测

- 未发现需修复问题。实质评价：假设六元组、竞争解释五类（机制/捷径/污染/预算/测量）与区分实验设计齐全；经典测量模型下的信度衰减 $\rho_{MY}=\rho_{CY}\sqrt{\rho_{xx}}$、$d_M=d_C\sqrt{\rho_{xx}}$ 及功效公式成立。算例均复算一致：$n=1{,}977$/组、$400$ 题时功效 $24.2\%$；$\Delta=6/8$ 个百分点对应 $n=859/471$、$24.2\%\to48.1\%/73.3\%$；想法评分 $S(A)=0.750$、$S(B)=0.7125$，等权 $0.63/0.78$，门槛可翻转排序；$d_M=0.40\times0.8=0.32$、样本量约按 $1/0.64$ 增加。来源元数据核对通过：ResearchAgent 为 NAACL 2025 同行评议会议论文，AI Idea Bench 2025 为 2025-04 预印本（OpenReview/DBLP 仅 CoRR），前沿、反例与自测覆盖完整。

### ev.res.method.falsify 可证伪性、反例与预注册

- [minor] `src/content/handbook/eval/res/method.md:80`、`src/content/handbook/eval/res/method/falsify.md:208` — 原文：“评估功效研究提示许多比较样本不足（预印本，2026-12）”（主题页 80）；“Evaluation Power 区分……‘展示’与‘比较’，关注小样本/低功效比较的可靠性”（falsify 208）→ 超出摘要/正文可支持范围。核验 arXiv:2612.31804v1：摘要与正文主张通过失真/样本复杂度比较 evaluation power，指出数据源选择常是 heuristic、比较在若干情形更具统计优势/更样本高效；HTML 中没有 “underpowered”“insufficient sample”“small sample” 等经验断言，也未声称“许多比较样本不足”。→ 建议改为“评估功效研究把展示与比较两类评估数据的失真与样本复杂度形式化，比较在若干条件下更样本高效（预印本，2026-12）”；`falsify.md:208` 同步改为“把展示/比较的样本复杂度与失真保证形式化，说明比较的相对样本效率随任务/裁判变化”。不要把它写成对现实中比较样本不足率的实证测量。
- [nit] `src/content/handbook/eval/res/method/falsify.md:170` — “TOST 同样功效下每组约需 1,039 题”是按 $p\approx0.70$ 的方差口径计算（$2\times0.21\times(1.6449+0.8416)^2/0.05^2\approx1{,}039$）；若按 $p\approx0.725$ 或 $2\bar p(1-\bar p)$ 会得到约 983–986。→ 补一句“按 $p\approx0.70$ 估算”，避免读者用平均方差复算时对不上。
- 其余复算通过：零失败上界 $q_U=1-0.05^{1/50}=5.82\%$、$q=1\%$ 时 50 次全过概率 $60.5\%$、$n\ge299$；FWER $1-0.95^{20}=64.15\%$、Bonferroni $0.05/20=0.0025$、校正 $p=0.24$；32 规格 $80.63\%$；$n=200$/组时 SE $0.04583$、区间 $\pm8.98$ 个百分点、5 个百分点功效约 $20\%$、$n=1{,}251$；TOST 与 p 值定义、ASA 声明的解释、辅助假设/严重性/主动证伪边界均正确。来源标签（ASA 2016、REFORMS Science Advances 2024、FAccT 2024、Evaluation Power preprint）与元数据一致。

### ev.res.method.practice 常见方法谬误与迭代研究管理

- 未发现需修复问题。实质评价：五类谬误的形式化、部署权重与相关/因果分解、Trace 指标与探索/确认标签、实验登记/配置版本化/完整日志/harness 披露/AI 责任均覆盖；所有关键算例复算一致：$\sigma_\epsilon=2.5$ 时单次 SE $3.54$、$z=0.51$、$p\approx0.61$；$R=10$ 时 SE $1.12$、$z=1.61$、$p\approx0.11$、功效约 $36\%$；$R\approx30.3\Rightarrow31$ 次/组；10 个正态最大期望 $1.54\times2.5\approx3.85$ 个百分点；30 语言等权 $55.77\%$ 与 20/80 部署 $59.6\%$；$\rho=0.30,\sigma_C=15,\sigma_B=10$ 时 5 点基准变化对应 $2.25$ 点条件期望。来源 `nature-repro-2016`（新闻调查，非同行评议）、`cos-prereg`（平台文档）、`harness-disclosure-2026`（预印本）、`integritybench-2026`（NeurIPS 2026 Main 同行评议会议）证据类型无误；反例与自测完整。

### ev.res.artifact.paper 论文结构与可审计报告

- [minor] `src/content/handbook/eval/res/artifact/paper.md:175` — 原文：“若 292 篇仍观察到约 72.5% 缺失，Wilson 区间约 $[67.2\%,77.4\%]$，半宽约 5.1 个百分点。”→ 复算（$z=1.96,p=0.725,n=292$）：中心约 $72.21\%$，半宽约 $5.10$ 个百分点，区间为 $[67.111\%,77.304\%]$，即 $[67.1\%,77.3\%]$；原文两端各偏 0.1 个百分点。→ 将 $[67.2\%,77.4\%]$ 改为 $[67.1\%,77.3\%]$（半宽 5.1 不变）。
- 其余复算通过：80 篇试点 $58/80=72.5\%$、Wilson $[61.86\%,81.08\%]$；$p=0.5$ 保守 $n_0=384.16\to385$；有限总体校正 $385/(1+384/1{,}200)=291.67\to292$；选择报告 200 次检验中 $\pi=0.4$ 假阳性占 $8.6\%$、$\pi=0.1$ 占 $36\%$；截断正态 $\mathbb{E}[Z\mid Z>1.96]=\phi(1.96)/(1-\Phi(1.96))\approx2.338$、SE 2 个百分点时平均报告提升约 $4.68$ 个百分点；自测 2（$n=218$）与自测 3（20%/5.9%）均正确。NeurIPS 清单、REFORMS、ICMJE 2024、GPT-4o 系统卡、IntegrityBench 的证据等级标注与元数据一致，未把清单写成质量分。

### ev.res.artifact.model 模型卡：用途、性能、偏差与局限

- 未发现需修复问题。实质评价：用途/越界、训练与评估数据、分群与校准、版本哈希、红队/第三方审计分工完整；数学与算例全部复算一致：700/300 组加权总体 $85.0\%$、组间差 $16.67$ 个百分点、独立 SE $0.02794$、区间 $[11.2,22.1]$ 个百分点；A 组 Wilson $[87.6\%,92.0\%]$（$87.554\%$ 按一位小数进到 $87.6\%$ 正确）、B 组 $[68.1\%,78.0\%]$、B 组半宽 $4.98$ 个百分点、半宽 5 点所需 $n_B\gtrsim301$；四箱 ECE 贡献 $0.004+0.004+0.0072+0.016=0.0312$；Simpson 组成反转 $82.4\%<85.0\%$；自测 2 的 SE $4.82$ 个百分点、区间约 $[10.6,29.4]$ 与自测 3 的 $79.0\%$、ECE $0.07$ 均一致。Model Cards（FAT* 2019）、GPT-4（2023）、GPT-4o（2024）、MOF（2024  preprint）与 EU AI Act（2024）的标注与 `sources.json` 一致；对 `ev.safe.defense.cards` 的安全文档分工引用清楚。

### ev.res.artifact.data 数据卡与数据集文档

- [blocker] `src/content/handbook/eval/res/artifact/data.md:139` — 原文：“即精确重复 60,000 条、剩余中近似重复 36,000 条，共移除 97,600 条（9.76%）。”→ 复算：精确去重后剩余 $1{,}000{,}000\times(1-0.06)=940{,}000$ 条，近重复 $940{,}000\times0.04=37{,}600$ 条（不是 36,000）；$60{,}000+37{,}600=97{,}600$，保留 $902{,}400$，$1-902{,}400/1{,}000{,}000=9.76\%$，与第 134 行 $N=902{,}400$ 一致。若按 36,000，则总移除仅 96,000（9.6%）、保留 904,000，三处互相矛盾。→ 将“36,000 条”改为“37,600 条”；其余“97,600 条（9.76%）”、$N=902{,}400$ 与 6%+4% 顺序口径均保持不变。
- [blocker] `src/content/handbook/eval/res/artifact/data.md:119,216,234` — 原文分别称 DataComp-LM “预印本，2024，arXiv 2406.11794”（119）、“Li 等，预印本，2024，arXiv 2406.11794……局限是预印本”（216）、“Li 等，预印本，2024，arXiv 2406.11794”（234）→ 证据等级误标。核验：arXiv:2406.11794 的 OpenReview 记录 `NeurIPS.cc/2024/Datasets_and_Benchmarks_Track/Submission1114`（forum `CNWdWn47IE`）Decision 为 **Accept (Poster)**，即 NeurIPS 2024 Datasets and Benchmarks Track 同行评议会议论文；`sources.json` 的 `dclm-2024`.venue 现却为 “arXiv preprint”、note 以“预印本；”开头。→ 将本单元及跨主题所有“预印本”改为“同行评议会议（NeurIPS 2024 Datasets and Benchmarks Track，Poster；arXiv 2024）”，并把“局限是预印本”改为“局限是单篇会议论文/单一预训练设置”；同步修改 `sources.json` 的 `dclm-2024` venue/note。保留“单篇结果、非普遍定律”的限定语。其他出现位置见 §6 第 1 条。
- [minor] `src/content/handbook/eval/res/artifact/data.md:129` 与 `:159` — 配置段说“1,000 条审计样本用于许可记录”，第三步却直接“抽 400 条查来源条款、许可与同意”。→ 两者不是矛盾，但需明确关系：改为“从 1,000 条许可审计样本中抽 400 条做条款/许可核对”，或将配置改为 400 条，避免读者以为随机抽样的分母/样本量前后不一致。
- 其余复算通过：$1{,}000{,}000\times0.94\times0.96=902{,}400$，9.76%；$c=0.10$ 的 Wilson $[8.76\%,11.39\%]$、$c=0.15$ 干净准确率 $(1{,}680-285)/1{,}700=82.06\%$、干净 $82.78\%$；许可抽样 Wilson $[70.5\%,79.0\%]$；PII $1/2{,}000$ Wilson $[0.0088\%,0.283\%]$、$1-0.05^{1/3000}=0.0998\%$、$8/16{,}000$ Wilson 上界 $0.0986\%$；自测 2–4 全部一致。Datasheets 七区块、DCLM、USCO 2025-05-09 预发布版、EU AI Act 的引用与日期核对无误（EU 时间线补充见 `ethics.data`）。

### ev.res.artifact.open 开源许可、发布策略与供应链

- [major] `src/content/handbook/eval/res/artifact/open.md:85`（并牵连 `:94`）— 原文：“Model Openness Framework……按完整性与开放程度分级：Class I Open（关键组件开放）、Class II Open with restrictions（部分受限/缺失）、Class III Closed（关键组件不开放或仅 API）。”→ 与所引 arXiv:2403.13784v6 完全不符。核验该文 §4.2 与 Table 1：MOF 实际为**倒序**三层——Class III **Open Model**（入门：model architecture、final checkpoints、technical report/research paper、evaluation results、model card、data card 等）；Class II **Open Tooling**（在 Class III 之上加 training/validation/testing code、inference code、evaluation code、evaluation data、supporting libraries/tools）；Class I **Open Science**（最高：加 research paper、datasets、data preprocessing code、intermediate checkpoints 等）。不存在名为 “Class III Closed” 的等级；不满足 Class III 全部必需要素的发布只是“不被 MOF 视为开放”，不是 Closed 等级。→ 按上述三层改写 85 行，并相应修改 94 行“不能把 Class I 当安全认证，也不能只凭 Class II 推断质量差”为“不能把任一等级（包括 Class I Open Science）当安全认证，也不能只凭等级推断质量差或安全性”；常见混合（权重/代码/评估/卡开放而数据不开放）可注“在满足全部必需组件时通常对应 Class II Open Tooling，缺数据集因此达不到 Class I”。
- 其余复算通过：$1-0.995^{120}=45.2\%$、期望异常 0.6、联合界 60%、60 依赖 $25.97\%$；$\eta=80\%$ 残余未发现异常 $11.3\%$、$\eta\ge91.45\%$；$6/120=5\%$ Wilson $[2.31\%,10.48\%]$；0/60 上界 $4.87\%$、0/300 $0.994\%$；开放度 $S_A=0.80$、$S_B=0.60$，新权重 $0.75/0.50$，$S_C=0.35$；自测 2/3 全部一致。CC 许可表、GPL/AGPL/MPL 义务与“无许可默认保留”表述稳妥；来源 `choosealicense`、`cc-licenses`、`usco`、`eu`、`model-openness` 日期/类型一致（MOF 另有 RegML 2025 Poster，见 §7 注记）。

### ev.res.ethics.human 人类受试者、IRB 与知情同意

- 未发现需修复问题。实质评价：人类受试者/审查路径、最小风险与弱势群体、同意要素、风险—受益、同意理解 Wilson、失访偏差、k-匿名再识别与复评触发均覆盖；所有算例复算一致：$300\times0.8\times0.8=192$、需 $200/(0.64)=312.5\to313$（校验 $313\times0.64=200.32$）；206/240 的 Wilson $[80.86\%,89.69\%]$、190/240 的 $[73.59\%,83.83\%]$；失访偏差 $0.2\times(3.80-3.20)=0.12$、SE $0.9/\sqrt{192}=0.065$、半宽 $0.127$；$k_{\min}=1$ 时形式平均 $10/480=2.08\%$、抑制 10 条后 $6/470=1.28\%$、最坏 $20\%$；自测 2/3 正确（$255$ 人、$393$ 邀请、$3.8$ 与 $0.2$）。APA 2017 修订版、Common Rule 2018 修订版、NeurIPS 2024 伦理准则与 International AI Safety Report 2025（100+ 专家、30 国/国际组织、2025-01-29）均已与官方页面核对；明确写出“2024+ 专门 LLM 用户研究/标注者/社区同意指引不足”的证据缺口。

### ev.res.ethics.data 数据许可、版权与数据集来源

- [blocker] `src/content/handbook/eval/res/ethics/data.md:95,170,192` — 原文分别称 DataComp-LM “Li 等，2024，预印本，arXiv:2406.11794……单篇预印本结果，非普遍定律”（95）、“数据筛选基准（2024，预印本）……单篇预印本结论不普遍适用”（170）、“Li 等，2024，预印本，arXiv:2406.11794”（192）→ 与 §`artifact.data` 同一个证据等级误标：该文为 NeurIPS 2024 Datasets and Benchmarks Track **Accept (Poster)** 同行评议会议论文，不是预印本。→ 改为“同行评议会议（NeurIPS 2024 D&B Poster；arXiv 2024）”；保留“单篇会议论文/特定预训练设置结果”的限定，不要再用“预印本”限定语。同时更新 `sources.json` 的 `dclm-2024`。
- [minor] `src/content/handbook/eval/res/ethics/data.md:93` — 原文：“……2024-08-01 生效，2026-08-02 起适用，部分条款分阶段/例外……据欧盟委员会 2026-12 访问的官方页面，简化修订（Omnibus）已于 2026-07-27 生效”。→ 主日期正确，Omnibus 生效日**经官方页面核实为真**（2025-11-19 通过提案、2026-05-07 政治协议、2026-07-27 生效），但有两处可改进：① 欧盟委员会官方时间线明确 GPAI 义务与治理规则自 **2025-08-02** 适用，禁止性实践/AI 素养自 2025-02-02，Annex III 高风险经 Omnibus 延至 **2027-12-02**、Annex I 至 **2028-08-02**；现文把“2026-08-02 起适用”紧接在通用 AI 模型义务前，读者可能误以为 GPAI 义务从 2026 才开始；② “据官方页面”没有 URL/`source:` 记录，无法由 `sources.json` 复核。→ 建议写成“2024-08-01 生效；禁止性实践/AI 素养 2025-02-02、GPAI 义务与治理 2025-08-02、总体 2026-08-02 起适用，Annex III/Annex I 高风险经 Omnibus 分别延至 2027-12-02/2028-08-02（以最新合并文本为准）”，并给出欧盟委员会官方页面 URL 或新增 `sources.json` 条目。
- [nit] `src/content/handbook/eval/res/ethics/data.md:125` — “网页从 70% 升到 84.3%，代码从 8% 升到 9.6%”容易误读：原始来源 C 总代码为 12%（144M，其中宽松 8%、GPL 4%）；过滤后保留的是宽松代码 96M，占保留语料 9.64%。→ 改为“宽松代码份额由 8% 升至 9.64%（GPL 4% 已过滤；原总代码 12%）”。
- 其余复算通过：受限集合 $120+36+48=204$M（17.0%）、保留 996M、$f=1/0.83=1.2048$、新权重 84.34%/6.02%/9.64%；来源覆盖 $3{,}400{,}000$、$2{,}992{,}000$ 得 88.0%/74.8%，差 13.2 个百分点；$0.95^5=0.774$、$0.95^{10}=0.599$；CC 4.0 表、自测 2/3 正确。USCO 2025-05-09 预发布版“最终版预计不作实质修改”与版权局页面一致；DCLM 64% MMLU/2.6T/240T/53 评测/412M–7B 与 arXiv 摘要一致（仅证据等级需按 blocker 修正）。

### ev.res.ethics.dualuse 双重用途、安全审查与发布风险

- 未发现需修复问题。实质评价：威胁模型、能力门槛、相对/绝对 uplift、配对 McNemar、预期伤害乘性缓解 $m^*$、发布控制与自动科研责任链均覆盖；算例复算一致：100 任务基线 $8\%$、辅助 $24\%$、绝对 uplift $16$ 个百分点、相对 $17.4\%$；McNemar $\chi^2=10.67$（$p\approx0.0011$）、连续性校正 $9.38$（$p\approx0.0022$）、精确双侧 $p\approx0.0015$；配对 SE $0.0463$、95% 区间 $[6.9,25.1]$ 个百分点、OR $5.0$；发布闸门 $E[H]=20,\tau=2$ 时：$a=1,m=0.5$ 残余 10、$m^*=90\%$；$a=0.25,m=0.5$ 残余 2.5、$m^*=60\%$；$a=0.10$ 时 $m^*=0$；$m=0.3$ 时残余 3.5。自测 2/3 数值也一致。15 处来源为 2023–2026 的预印本、会议准则、专家报告与 NeurIPS 2026 Main 论文（IntegrityBench 的 36 对任务、5 级压力、3 领域/4 阶段、18 模型变体、约 1/3 失败率、85.7 vs 79.4 与 arXiv:2608.12345v2 摘要逐项相符），证据类型标注准确。

### ev.res.ethics.review 署名、利益冲突与同行评审伦理

- 未发现需修复问题。实质评价：ICMJE 四项署名标准、CRediT 角色、COI、双盲/开放评审、AI 披露、审稿人义务与流程完整；算例复算一致：5 位审稿人 $[5,5,6,6,5]$ 均值为 5.4，单份 5→9 后 6.2、偏移 +0.8，最低操纵分 $30-22=8$；7 人情形总和 38、需一份 5 升到 9 才到 42；$r=0.15\to r^2=0.0225$、Fisher $z=0.1511$、SE $0.072$、95% 区间 $z$ $[0.0115,0.2908]$、$r$ $[0.0115,0.2829]$、信度校正 $0.15/\sqrt{0.63}\approx0.189$；产能 $R=45{,}000$、人均 9 份、增 50% 后 13.5 份/人、保持 9 需 7,500 人、27 小时→40.5 小时；自测 2/3 一致。ICMJE 2024 的 AI 披露/聊天机器人不得署名/审稿人保密与上传限制经官方页面核对；Ye 等（扰动 5% 评审、12% 论文跌出前 30%、不完整稿高分、单盲偏好知名作者）、Akella 等（$r\approx0.15$、高估 3–5 分、置信度 8.0–9.0/10、post-publication 指标相关性）、Zhou 等（ScholarLens/LLMetrica）均与 arXiv 摘要一致。

## 3. 主题页发现

### `ev.res.method` 主题页（`src/content/handbook/eval/res/method.md`）

- 结构完整：模块问题/目标、四单元知识树（4 行、18 个站内链接）、“技术演进主线”（`story:ev.res`）、先修与岗位路径（`fnd.ml.statistics`、`path:researcher/eval-safety/alignment-research`）、学习路线与成果、研究前沿、阅读顺序与检查方式齐备；正文 4,998 非空白字符、1,461 汉字，符合主题页目标。
- SVG：`viewBox="0 0 760 180"`、`role="img"`、`aria-labelledby="method-map-title method-map-desc"`、`<title>/<desc>` 和纯文本 figcaption 齐全，XML 通过解析；四个方框、顺序箭头、底部共同证据基线及边界说明与正文一致。
- 问题：`method.md:63` 的“LLM 污染又分为预训练、后训练与基准任务”属于 §2 `question` 的同一 [major] 污染分类误述；`method.md:80`“评估功效研究提示许多比较样本不足”属于同一 [minor] 来源推断（见 §2）。其余无问题；主题页未把四单元正文简单拼接，学习路线可执行。
- 小观察：19 个站内链接全部解析（含 `unit:ev.res.method.*` 4 个与跨主题 `topic:*`/`path:*`/`story:*`），本主题无跨域边界矛盾。

### `ev.res.artifact` 主题页（`src/content/handbook/eval/res/artifact.md`）

- 结构完整：四单元分工表、SVG、演进主线、先修与岗位、学习路线与成果（4 条可观察能力）、开放问题、阅读检查点齐全；4,999 非空白字符、1,894 汉字；23 个站内链接全部解析，4 个单元均被链接；正文明确了“前一份文档由后一份支撑/反馈”的架构，不是单元摘要拼接。
- SVG：`viewBox="0 0 860 150"`、`role="img"`、`aria-labelledby="art-t art-d"`、`<title>/<desc>`、纯文本 figcaption 与反馈虚线/方框坐标均合法（XML 解析通过），框图为“论文报告→模型卡→数据卡→开源与供应链”，与正文一致。
- [minor] `artifact.md:49` — 原文：“安全红队与系统卡归 [防御、红队与系统卡](topic:ev.safe.defense)”与 `artifact/model.md` 自身内容冲突：后者覆盖模型卡/系统卡的适用范围、分群校准、版本绑定，并专门链接 `unit:ev.safe.defense.cards`（“模型卡、系统卡与透明披露”）作安全文档分工。→ 建议改为“系统卡中的安全/红队评估与分级披露细节归 `ev.safe.defense`；本主题讲系统卡作为发布文档的结构、分群/校准与版本绑定”，避免读者误以为本主题不覆盖系统卡。
- [blocker] `artifact.md:58,74` — DCLM 被标为“预印本 2024”（同一 DCLM 证据等级误标 blocker，见 §2 `artifact.data` 与 §6 #1）；`model-openness` 的“预印本 2024”按 arXiv v6 标注可保留（另有 RegML 2025 Poster，见 §7）。
- 其余核查：先修/边界（`ev.res.method`、`ev.res.repro`、`ev.res.ethics`、`ev.res.integrity`、`core.pretrain.reports`）均解析；学习检查点引用的复算数字（80 篇/292 篇、85%/16.7/Ece 3.12/82.4%、9.76%/82.78%/0.283%、45.2%/[2.3,10.5]/0.80/0.60）与对应单元一致。注意 58 行“受控数据配方（DataComp-LM，预印本 2024）”与 74 行“DCLM 用受控数据配方……（预印本 2024）”需随 DCLM 一起改。

### `ev.res.ethics` 主题页（`src/content/handbook/eval/res/ethics.md`）

- 结构完整：核心张力论述、四单元边界表、SVG、演进主线、先修/关联/岗位路径（`path:researcher`、`path:eval-safety` 等）、固定顺序学习路线与四项可观察成果、前沿/开放问题、阅读检查方式齐全；27 个站内链接全部解析，4 单元均被链接。
- SVG：`viewBox="0 0 960 430"`、`role="img"`、`aria-labelledby="ethics-tree-title ethics-tree-desc"`、`<title>/<desc>`、纯文本 figcaption 合法（XML 解析通过）；四个阶段方框、箭头、贯穿机制横带与底部反馈回路与正文一致。
- [nit] `ethics.md:101` 以原始 source id 作链接文本（`[llm-peer-review-risks-2024]`、`[llm-scholarly-peer-review-2025]`、`[prereview-pitfalls-2025]`、`[integritybench-2026]`）；可读性弱于 `[Ye 等，2024]` 等写法，建议改成作者年份/短标题。
- [minor] 文件 9,233 非空白字符（3,040 汉字），显著高于内容简报主题页 3,000–5,000 的目标上限；内容是高密度结构、演进、前沿而非单元摘要拼接，建议主代理评估是否压缩 2–3 段历史/前沿描述。另：SVG 从左侧方框下来的虚线 `M 130 212 L 130 310 ...` 实际穿过中间“贯穿机制”横带（y 238–294），虽未压住文字但视觉线条穿过方框，建议绕行或调整 `x`（nit）。
- [blocker] `ethics.md:83` “DCLM（2024，预印本）”是全局 DCLM 证据等级 blocker 的一处（见 §6 #1）；`ethics.md:85` 的 NeurIPS 2024、International AI Safety Report 2025、Ye/Zhou/Akella 与 IntegrityBench 证据类型标注正确。其余 2024–2026 年法规/报告日期（EU AI Act 2024-08-01 生效、USCO 2025-05-09 预发布版、报告 2025-01-29）与官方页面核对一致。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| `ev.res.method.question` | 无 | 无（问题/先修/定义/推导/算例/对比/边界/前沿/自测/来源齐备） | 无；与 `ev.res.experiment`/`ev.res.integrity`/`ev.res.stats` 边界清楚。但 Palavalli 污染分类误述为 major |
| `ev.res.method.hypothesis` | 无 | 无 | 无；操作化/功效/竞争解释与 `ev.eval.theory`、`fnd.ml.statistics` 分工清楚 |
| `ev.res.method.falsify` | 无 | 无 | 无；预注册/TOST/多宇宙与 `ev.res.stats.*`、`ev.res.integrity` 边界清楚；Evaluation Power 转述偏强（minor） |
| `ev.res.method.practice` | 无 | 无 | 无；登记/披露/日志与 `ev.res.repro.audit`、`ev.res.automation`、`ev.res.ethics` 划分清楚 |
| `ev.res.artifact.paper` | 无 | 无 | 无；报告规范与 `ev.res.repro`、`ev.res.ethics` 分工清楚；仅 Wilson 舍入 minor |
| `ev.res.artifact.model` | 无 | 无 | 单元本身与 `ev.safe.defense.cards` 互引明确；主题页 `artifact.md:49` 对“系统卡”归属措辞与单元内容有张力（minor） |
| `ev.res.artifact.data` | 无 | 无 | 数据卡与 `ev.res.ethics.data`/`ev.res.integrity.leakage`/`ev.safe.privacy.memorization` 边界清楚；含 DCLM blocker 与算例 blocker |
| `ev.res.artifact.open` | 无 | 无 | 许可/发布与 `ev.safe.governance`、`ev.safe.privacy` 边界清楚；MOF 等级名称与顺序 major |
| `ev.res.ethics.human` | 无 | 无 | 无；IRB/同意与 `ev.eval.human.protocol`、`ev.safe.privacy`、`ev.res.artifact.data` 边界清楚 |
| `ev.res.ethics.data` | 无 | 无 | 无；许可/版权与 `ev.res.artifact.data`、`ev.safe.privacy.regulation`、`ev.res.ethics.human` 边界清楚；继承 DCLM blocker，EU 时间线 minor |
| `ev.res.ethics.dualuse` | 无 | 无 | 无；与 `ev.safe.capability.dangerous`、`ev.safe.harm.*`、`ev.res.automation` 边界清楚且不构造危险任务 |
| `ev.res.ethics.review` | 无 | 无 | 无；署名/COI/评审与 `ev.res.integrity.peerreview`、`ev.eval.human`、`ev.res.automation` 边界清楚 |

覆盖说明：12 个单元对 `eval.json` 的 keypoints 均做到实质覆盖（不是只出现关键词）；每单元至少有 1 个 2024 年及以后来源真正支撑前沿/机制讨论，并逐处标注预印本/同行评议会议/期刊/技术报告/官方文档/法规/标准。每单元均有 5–10 个来源链接、12–20 个表格/结构化行、1 个伪代码块与 6+ 条反例/误区；仅见上述来源表述、证据等级与少量数值/日期问题。

## 5. 门禁输出

### `node scripts/check-eval-topic.mjs <topic>`

| 主题 | count | problems | 文件指标（chars / cjk / formulas / tables / codeBlocks / sourceLinks / internalLinks） |
| --- | ---: | --- | --- |
| `ev.res.method` | 0 | `[]` | 主题 4,998 / 1,461 / 1 / 6 / 0 / 11 / 19；question 11,500 / 5,290 / 71 / 14 / 1 / 12 / 23；hypothesis 11,500 / 5,154 / 106 / 12 / 1 / 14 / 23；falsify 11,499 / 5,665 / 102 / 12 / 1 / 15 / 21；practice 11,500 / 5,100 / 70 / 13 / 1 / 13 / 29 |
| `ev.res.artifact` | 0 | `[]` | 主题 4,999 / 1,894 / 0 / 6 / 0 / 10 / 23；paper 11,493 / 5,517 / 102 / 16 / 1 / 13 / 21；model 11,418 / 5,569 / 78 / 12 / 1 / 12 / 18；data 11,493 / 5,241 / 80 / 16 / 1 / 13 / 17；open 11,495 / 5,744 / 77 / 18 / 1 / 14 / 17 |
| `ev.res.ethics` | 0 | `[]` | 主题 9,233 / 3,040 / 0 / 6 / 0 / 13 / 27；human 11,498 / 6,292 / 98 / 20 / 1 / 6 / 11；data 11,499 / 5,913 / 75 / 15 / 1 / 15 / 14；dualuse 11,480 / 6,057 / 112 / 13 / 1 / 8 / 15；review 11,500 / 5,882 / 83 / 13 / 1 / 10 / 14 |

三主题均 `count: 0`、`problems: []`。逐项检查：无未解析 `topic:/unit:/branch:/source:/story:/path:` 链接；全部 frontmatter `uid/kind/title/order` 与 `eval.json` 一致，`reviewed: "2026-12-25"`、`status: published`；无 H1、无标题内公式、无占位语、无表格裸 `|` 公式、无 figcaption Markdown/公式；SVG XML 解析通过且 `aria-labelledby` 引用的 `<title>/<desc>` id 均存在。

### `node scripts/eval-audit.mjs --write`

- 最终快照（生成时间 `2026-12-25T19:11:15.962Z`）：`expected=193, present=193, units=155, issues=0, warnings=0, duplicates=0`，结构检查全部齐备（34 主题、155 单元）。
- 过滤本复核 3 主题的 12 个单元（对应 `rows`）：`issues=0`、`warnings=0`、`duplicates=0`。另一个 18:59 早期快照出现的 1 条 overlap warning 属于 `ev.res.automation.governance|ev.res.automation.verification`（不在本范围）；复核期间其它主题并发落盘使全局 char 统计略有变化，最终无本范围问题。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/eval/res/artifact/data.md:119,216,234`、`src/content/handbook/eval/res/artifact.md:58,74`、`src/content/handbook/eval/res/ethics.md:83`、`src/content/handbook/eval/res/ethics/data.md:95,170,192` 及 `src/data/knowledge/sources.json` 的 `dclm-2024` — DataComp-LM 实为 **NeurIPS 2024 Datasets and Benchmarks Track (Poster)** 同行评议会议论文（OpenReview `NeurIPS.cc/2024/Datasets_and_Benchmarks_Track/Submission1114`，forum `CNWdWn47IE`），却全范围标为“预印本”；`sources.json` venue 仍为 `arXiv preprint` — 全部改为“同行评议会议（NeurIPS 2024 D&B Poster；arXiv 2024）”，更新 `dclm-2024.venue/note`，保留“单篇会议论文/单一预训练设置、非普遍定律”的限定语。
2. [blocker] `src/content/handbook/eval/res/artifact/data.md:139` — “剩余中近似重复 36,000 条，共移除 97,600 条（9.76%）”与算术矛盾（$940{,}000\times0.04=37{,}600$；$60{,}000+36{,}000=96{,}000$）— 将 36,000 改为 37,600，保持 97,600 条（9.76%）与 902,400 保留量。
3. [major] `src/content/handbook/eval/res/method/question.md:119,244` 与 `src/content/handbook/eval/res/method.md:63` — 将 Palavalli 等的预训练污染 taxonomy（数据集级 selection/distribution/verbatim、实例级 masking/noising/augmenting 等，并区分语言理解/先验任务理解/转导学习等非污染现象）误写为“预训练、后训练与基准任务污染”三类 — 按原论文重写三处；若要保留“预训练/后训练/基准任务”分层，另引真正提出该分层的来源。
4. [major] `src/content/handbook/eval/res/artifact/open.md:85,94` — MOF 等级名与顺序全错：所引 arXiv:2403.13784v6 为 Class III Open Model → Class II Open Tooling → Class I Open Science（最高），且无“Class III Closed”等级 — 按 §4.2/Table 1 改写 85 行；94 行改为“不能把任一等级（包括 Class I）当安全认证，也不能只凭等级推断质量差”；不满足 Class III 必需要素只说明“不被 MOF 视为开放”，不是 Closed。
5. [minor] `src/content/handbook/eval/res/method/question.md:255` — 自测 2 的 SE 0.0299 应为 0.0291，$z\approx1.03$、$p\approx0.30$，不是 $z\approx1.00$、$p\approx0.32$ — 修正答案要点。
6. [minor] `src/content/handbook/eval/res/artifact/paper.md:175` — $p=0.725,n=292$ 的 Wilson 区间应约 $[67.1\%,77.3\%]$ 而非 $[67.2\%,77.4\%]$ — 修正区间端点（半宽 5.1 不变）。
7. [minor] `src/content/handbook/eval/res/method.md:80` 与 `src/content/handbook/eval/res/method/falsify.md:208` — “提示许多比较样本不足”“关注小样本/低功效比较的可靠性”超出 Evaluation Power 摘要/正文依据 — 改为“把展示/比较的失真与样本复杂度形式化，比较在若干条件下更样本高效/相对效率随任务与裁判变化”。
8. [minor] `src/content/handbook/eval/res/ethics/data.md:93` — EU AI Act 时间线未单列 GPAI 义务 2025-08-02、Annex III 2027-12-02/Annex I 2028-08-02（Omnibus 已验证 2026-07-27 生效但无来源指针）— 补全分阶段日期，并为官方页面增加 URL/source 条目。
9. [minor] `src/content/handbook/eval/res/artifact/data.md:129,159` — 配置写“1,000 条审计样本用于许可记录”，第三步只抽 400 条 — 明确“从 1,000 条许可审计样本中抽 400 条”，或统一为 400 条。
10. [minor] `src/content/handbook/eval/res/artifact.md:49` — 主题页称“系统卡归 `ev.safe.defense`”，与 `artifact/model.md` 及 `ev.safe.defense.cards` 的分工冲突 — 改为“系统卡中的安全/红队评估与分级披露归 `ev.safe.defense`；本主题讲系统卡文档结构与版本绑定”。
11. [nit] `src/content/handbook/eval/res/ethics/data.md:125` — “代码从 8% 升到 9.6%”易误解原总代码 12% — 改为“宽松代码份额由 8% 升至 9.64%（原总代码 12%，GPL 4% 已过滤）”。
12. [nit] `src/content/handbook/eval/res/ethics/data.md:93` 的 Omnibus 官方页面（及 `:21` 的法律/文档分级）— 补充可访问 URL；`src/content/handbook/eval/res/ethics.md:101` 四个 source id 裸链接改为作者年份/短标题；主题页 9,233 字符可酌情压缩（非阻断）；`ethics.md` SVG 虚线路径穿过中部横带可绕行。
13. [nit] `src/content/handbook/eval/res/method/falsify.md:170` — TOST 1,039 题对应 $p\approx0.70$ 的方差；补充该前提可避免读者按 $\bar p=0.725$ 复算得约 983–986。

## 7. 亮点与总体判断

- **可复算性与内容质量**：12 个单元的手算示例、公式推导、伪代码流程与自测答案绝大多数经独立复算一致；亮点包括：question 的 Wilson/MDE/污染混合分解与饱和区间；hypothesis 的空间/竞争解释与信度衰减、功效规划；falsify 的零失败上界、FWER、32 规格与 TOST；practice 的单次运行/种子选择偏差、部署权重与灰色误用诊断；paper 的有限总体校正、选择报告 PPV 与截断正态膨胀；model 的分群 Wilson、ECE 分解与 Simpson 组成反转；data 的 3/n 法则、污染干净准确率与 Wilson 上界；open 的供应链独立乘积/签名覆盖、许可矩阵与开放度评分；human 的拒绝/失访乘积、理解度 Wilson、失访偏差与 k-匿名；ethics.data 的权限集合、混料权重、provenance 双口径与链接衰减；dualuse 的配对 McNemar、uplift、预期伤害与所需缓解；review 的评审翻转、Fisher z/衰减校正与产能恒等式。
- **来源与证据分级**：除 DCLM 一项系统误标外，所有 `source:` 链接均能落到 `sources.json`；抽查的 arXiv 摘要/注释与 venue（ResearchAgent→NAACL 2025、FAccT 2024 journal_ref、REFORMS→Science Advances 2024-05-03、Kapoor→Patterns 2023、Datasheets→CACM 2021、Model Cards→FAT* 2019、IntegrityBench→NeurIPS 2026 Main、Evaluaton Power 2026-12、Harness disclosure 2026-05、Prereview/Akella 2025-12、Ye 2024-12、Zhou 2025-02 等）与正文陈述一致；2026 年法规/报告事实（EU AI Act 2024-08-01 生效、Omnibus 2026-07-27 生效、USCO Part 3 2025-05-09 预发布版及最终版预计不作实质修改、International AI Safety Report 2025-01-29 与 100+ 专家/30 国支持、NeurIPS/ICMJE/APA/Common Rule 要点）均与官方页面/Crossref 核对相符，未发现编造条款或把预印本写成同行评议的其它案例。`model-openness-2024` 在 OpenReview 另有 RegML 2025 Poster（workshop）；按所引 arXiv v6 标“预印本”可接受，若引用 2025 版本可补注 workshop。`harness-disclosure-2026` 曾被 NeurIPS 2026 Position Paper Track 拒稿、已投 ICML 2026 AIWILD workshop，当前标“预印本/待同行评议”不构成误标。
- **主题页与导航**：三主题页均具备问题/目标、四单元分工、演进主线、先修与岗位、学习路线与成果、前沿与开放问题、阅读检查方式；均有合法 SVG（role/aria/title/desc/纯文本图注）和全部单元链接，不是单元摘要拼接。`artifact`/`method` 主题页长度贴合 5,000 字符目标；`ethics` 9,233 字符偏高（非阻断，建议压缩）。三个 SVG 中仅 `ethics` 的虚线穿过中部横带，属图示 nit。
- **总体判断**：三主题均判 **Pass with fixes**；无系统性覆盖缺口、无伪造来源、无核心推导结构失效。验收前必须修复 2 个 blocker（DCLM 证据等级全范围误标；`artifact/data.md:139` 算例计数矛盾）与 2 个 major（Palavalli 污染分类误述；MOF 等级名/顺序错误），并按 §6 清理少量 minor/nit。残余风险：主题页/官方文档版本注记（NeurIPS 2024 文档年份与当前页面年份选择；`model-openness` 2025 workshop）、`ethics` 主题页篇幅，以及来源元数据结构差异（`reforms-2024`/`multiverse-analysis-2024` 的 `year` 取 arXiv 年 2023 而内容正确标注 2024 venue；建议后续统一元数据口径，不属于正文错误）。

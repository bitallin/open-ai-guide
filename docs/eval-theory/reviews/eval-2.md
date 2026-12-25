# 方向 2 独立复核报告：人评、裁判与生成质量

- 复核日期：2026-12-25
- 复核范围：`ev.eval.human`（主题页 + protocol/agreement/blind/practice 4 单元）、`ev.eval.judge`（主题页 + pipeline/bias/calibration/validity/reward 5 单元）、`ev.eval.generation`（主题页 + dimensions/factuality/hallucination/helpfulness 4 单元），共 3 个主题页、13 个单元页、16 个文件，全部完整 Read。
- 复核方法：完整通读 + `node scripts/check-eval-topic.mjs <topic>` + `node scripts/eval-audit.mjs --write` + `node scripts/scan-eval-render.mjs`（现有 dist）+ 全部手算示例用 `python3`/`node` 复算 + 来源元数据对照 `src/data/knowledge/sources.json` + 对约 30 条来源逐一抓取 arXiv abs/HTML 或官方页面核对标题、年份、venue、摘要数字；SVG 用 XML 解析器检查结构、`aria-labelledby` 与 `viewBox`。
- 统计：单元页 13 个；非空白字符约 196,232（含 3 个主题页共约 218,613）；汉字约 99,068（含主题页约 107,767）。逐文件字数/公式/表格数见第 5 节。

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| `ev.eval.human` | 4 | Pass with fixes | 无 blocker/major；2 项 minor：`agreement.md:188` 的 κ 数值未给机会一致假设、主题页 `human.md:12` 的 78%/60% 未标为示意。 |
| `ev.eval.judge` | 5 | Fail | 1 blocker：`reward.md:68` 配对差置信区间公式把 `/N` 写成 `N`，代入手算即根号内为负；2 major：`calibration.md:144` 把 ICC(2,k) 推荐给“排序一致”场景、`calibration.md:171/373/392` 把 Fair-IRT 的项目特征曲线 ICC 与类内相关 ICC 混用。 |
| `ev.eval.generation` | 4 | Pass with fixes（major 需修后复审） | 1 major：`factuality.md:56/134/272/303/307` 等把 SAFE 的召回错误描述为“必须依赖参考事实集合”，与原文 F1@K 的 $R_K=\min(S/K,1)$ 不符（连带 `dimensions.md:161/262`、`generation.md:105`）；2 minor：`dimensions.md:302` 链接标签错位、`helpfulness.md:175` MT-Bench 与成对比较口径混用。 |

合计：blocker 1 项、major 3 项、minor 4 项。主题页与单元页结构门禁全部为 `count=0`，但门禁不覆盖下述公式与来源语义错误。

## 2. 逐单元发现

### ev.eval.human.protocol 评测量表与任务设计

未发现需修复问题。

实质评价：推导与手算质量高。名义信息量（$\log_2 5=2.322$、三选一非均匀分布 $H\approx1.369$ bit、速率 5.57 与 4.00 bit/分）、宽严偏移把 0.60 放大到 1.10、rubric 权重 0.5/0.3/0.2→0.7/0.2/0.1 的 3.9/3.5→3.9/4.1 翻转、17/20 与 18/20 的 Wilson 区间 [0.640, 0.948]/[0.699, 0.972]、$G\approx z^2a(1-a)/h^2$ 的 61.47（取整 62）/48.98/34.57、MAD 预算 28 对×50 次=1400 次≈17.5 小时与 300 次时每对 10.7 次 SE≈0.153，均已逐项复算一致。MT-Bench“约 3,000 条专家投票”、Chatbot Arena“超过 24 万票”、MAD 论文“8 个 LLM、4 类任务及 MAximum Discrepancy (MAD) 缩写”均与 arXiv 摘要原文一致；对 MAD 结果限定在模型池/任务集/选择器的边界写得清楚。

### ev.eval.human.agreement 一致性度量：Cohen/Fleiss kappa 与分歧诊断

- [minor] `src/content/handbook/eval/eval/human/agreement.md:188` — “机制节算例中一致率从 0.74 变成 0.66、κ 从 0.48 变成 0.32。” → 机制节 `:92` 只给出总体一致率 0.74 与 0.66（$0.6\times0.90+0.4\times0.50$ 与 $0.4\times0.90+0.6\times0.50$），并未给出 $\kappa$ 或机会一致 $p_e$；读者若按 κ 反推需要 $p_e=0.50$（$(0.74-0.5)/0.5=0.48$、$(0.66-0.5)/0.5=0.32$），但正文未声明。建议在 `:92` 补一句“若同一批类别边际给出 $p_e=0.50$，则对应 $\kappa$ 0.48→0.32”，或删去 `:188` 的 κ 数字。

实质评价：示例一（混淆矩阵 $p_o=0.70$、$p_e=1012/2500=0.4048$、$\kappa\approx0.496$）、示例二（Fleiss $P_1=1,P_{2-7}=1/3,P_{10}=0$、$\bar P=0.50$、$P_e=1/3$、$\kappa_F=0.25$）、示例三（$SS_R=13.167,SS_C=1.333,SS_E=6.000$、ICC(2,1)=0.526）、示例四（BT 比值 1.5、Elo 差 70.4、Wilson [0.502,0.691] 映回 [1,140]、200 次 [0.531,0.665] 映回 [21,119]）全部复算正确；公式与假设（各自边际 vs 合并边际、有序加权、ICC 随机效应）解释准确，并诚实说明 ICC/α 原始方法学文献不在绑定来源中。

### ev.eval.human.blind 盲评、位置与随机化控制

未发现需修复问题。

实质评价：位置偏差的 logit 加性分解、Taylor 二阶残差方向、AB/BA 对称胜率与首位置 60%（120/200）的计算均正确；Elo 示例 $E_A\approx0.6401$、胜负后 1611.52/1488.48/1579.52/1520.48 与 Wilson/评分映射区间全部复算一致；长度分层 55%→50%、拒答 55% vs 条件 50%、猜模型 30/100 [0.219,0.396] 与 55/100 [0.452,0.644] 均正确。Leaderboard Illusion 的 27 个私有变体、19.2%/20.4%、83 个开放权重模型 29.7%、112% 均与 arXiv 摘要逐字核对一致；并反复限定为 2025 预印本、非人类偏差幅度外推，边界处理好。

### ev.eval.human.practice 众包、专家评估与实践偏差

未发现需修复问题。

实质评价：MSE 分解与预算阈值（crowd 0.06325、expert 0.0074、$B<103.75$、设计效应 5.9、$n_{\text{eff}}\approx508$、SE 0.027→0.067）、筛选残余污染 $0.72/0.76\approx0.947$ 与 5.3%、通过率差异导致 60%→72.97%、均值 3.68→3.784（+0.104）、可靠性上限 $\sqrt{0.54}\approx0.735$ 与去衰减 0.544、分层 78%（54/60、24/40）及 70% 困难占比得 69%、抽检 6/150 Wilson [0.0185,0.0845]，全部复算一致。EvalSafetyGap 373 项研究、MT-Bench >80%、MAD 8 模型/4 任务等来源表述与摘要一致，对 2026 预印本“未经同行评议、非统计功效研究”的限定到位。

### ev.eval.judge.pipeline 裁判范式：单点评分、成对比较与参考引导

未发现需修复问题。

实质评价：三种范式的估计量、配置七元组与敏感性机制写得清楚；顺序交换的 logit 分解（$P_{AB}=0.700$、$P_{BA}=0.500$、$\hat\gamma=0.4236$、$\sigma(\hat\alpha)=0.6044$）、Wilson [0.527,0.669]（中心 0.598/半宽 0.071）、平局半计 0.59、1–10→1–5 映射（7.6→3.93、6.9→3.62 同取 4）、micro 43/7≈6.143 与 macro 7.0 全部复算一致。MT-Bench >80%/81%、G-Eval Spearman 0.514（摘要任务）、JudgeBench/RewardBench/meta-judging 的证据类型与年份均与来源一致。

### ev.eval.judge.bias 位置、冗长、自我偏好与格式偏差

未发现需修复问题。

实质评价：长度控制 GLM 反事实、示例一 $\sigma(0.20)=0.5498$→$D=100$ 0.5987→$D=500$ 0.7685 与边际 0.000495/token、示例二自评 90/84/80 与跨评 61/70/73 翻转及配对 t=2.53、$p\approx0.0156$、CI [0.16,1.44]、示例三精确二项 $p\approx0.00267$ 与 Wilson [57.5%,80.1%] 全部一致。Fair Evaluators 66/80、Judging the Judges 15 裁判/22 任务/约 40 模型/>150,000 实例/质量差关系最强、Length-Controlled AlpacaEval 0.94→0.98、Self-Preference 的识别—偏好线性相关，均与论文摘要/正文按核验一致；并明确区分 LLM 裁判证据与人类偏差外推。

### ev.eval.judge.calibration 一致性、校准与心理测量视角

- [major] `src/content/handbook/eval/eval/judge/calibration.md:144` — “若只关心‘排序是否一致’而不是绝对分，可用 ICC(2,k) 或 ICC(3,1)（一致性版本）……而‘取多个裁判平均后的一致性’对应 ICC(2,k)，不能把两者混报。” → Shrout–Fleiss 体系下 ICC(2,k) 是双向随机效应、绝对一致（absolute agreement）的 k 名评分者平均分版本，不是一致性（consistency）版本；在只关心排序一致时使用 ICC(2,k) 会带入评分者宽严平移。建议改为：“若只关心排序一致（consistency），用 ICC(3,1)（单评分者）或 ICC(3,k)（k 名平均）；若要报告 k 名裁判平均分的绝对一致（absolute agreement, average measures），用 ICC(2,k)。”并把后半句的“一致性”改为“绝对一致”。

- [major] `src/content/handbook/eval/eval/judge/calibration.md:171`、`:373`、`:392` — “Fair-IRT……并用 ICC 的平坦度区分不公平来源”“并用 ICC 平坦度分离不公平来源”“IRT 用于公平性评估与 ICC 平坦度分析”。→ 在 Fair-IRT 原文（arXiv:2411.02414）中 ICC 是 item characteristic curve（项目/题目特征曲线），原文为 “Detailed explanations for item characteristic curves (ICCs) are provided……We propose the flatness of ICCs to disentangle the unfairness between individuals and predictive models”；而本单元 `:75–81` 与 `:144` 将 ICC 定义为组内相关系数 ICC(2,1)，同一缩写指向两个概念且未加区分，学习者会误读为类内相关。建议首次出现写作“项目特征曲线（item characteristic curve，ICC）的平坦度”，并加括号说明“此处 ICC 不是前文的组内相关系数 ICC(2,1)”；`:373`、`:392` 同步改写或改用“项目特征曲线”。

实质评价：其余统计内容与来源核验均扎实。示例一 0.85 一致率在均衡/偏斜边际下 κ=0.659/0.318、示例二 Fleiss $\bar P=4/9$、$P_e=41/81$、$\kappa_F=-0.125$ 与 ICC(2,1) 0.684（$SS_R=6.60,SS_C=0.10,SS_E=1.40$）、示例三 ECE 0.095、Brier 0.225/BSS 0.10、2PL 信息量 0.490/0.5625、PAC-Bayes 界 0.173（n=100）与 0.0204（n=10,000）、8.5 倍收缩，全部复算正确。Psychometric Judge（SummEval、17 个开放权重裁判、残差难度、一致性维度 LLM 难/连贯性维度人类难）、SE-Judge（0.8132/0.6851 vs 0.3423/0.6492）、Fair-IRT、PAC-Bayes（五个 guardrail、四个基准）等来源细节均与原文一致。

### ev.eval.judge.validity 效度边界、多裁判与 RLAIF 反馈回路

未发现需修复问题。

实质评价：pass@k/pass^k（$n=10,c=2$：pass@5=77.78%，pass^3=0.8%）、独立与共享盲区多数投票（0.028→0.1738，约 6.2 倍）、$m=5,\rho=0.5$ 下 $n_{\text{eff}}\approx1.67$ 与 VIF=3、反馈几何级数（λ=0.5：1.9375/2；λ=0.8：3.3616/5）均复算一致。SE-Judge 的 7 种通用裁判 + 2 个微调模型及 0.8132/0.6851 相关系数、RLAIF 三类任务与同 checkpoint 结果、Self-Rewarding 的 Llama 2 70B 三轮、Meta-Rewarding 的 22.9%→39.4% 与 20.6%→29.1%，均与论文摘要核对一致；可验证性阶梯与边界说明清晰。

### ev.eval.judge.reward 评判器与奖励模型的元评估

- [blocker] `src/content/handbook/eval/eval/judge/reward.md:68` — “$$\hat\Delta\pm z_{1-\alpha/2}\frac{\sqrt{(b+c)-\hat\Delta_{\text{raw}}^2 N}}{N}$$……其中 $\hat\Delta_{\text{raw}}=(b-c)$ 是未除以 $N$ 的差（等价地，$\text{SE}=\sqrt{(b+c)-(b-c)^2/N}/N$）。” → 公式与紧跟的定义自相矛盾：代入 $\hat\Delta_{\text{raw}}=b-c$ 应为 $\hat\Delta_{\text{raw}}^2/N=(b-c)^2/N$，印成 $\hat\Delta_{\text{raw}}^2 N$ 后根号内为负。用本页 `:194` 示例 $b=60,c=20,N=400$：正确值为 $\sqrt{80-40^2/400}=\sqrt{76}$，按印刷公式为 $\sqrt{80-1600\times400}=\sqrt{-639920}$。`:204` 的手算式与 `:71` 的括号式均使用正确形式，故这是单点 LaTeX 误写。建议把 `:68` 改为 `\hat\Delta_{\text{raw}}^2/N`（即 $\sqrt{(b+c)-(b-c)^2/N}$）。

实质评价：其余算例与来源均正确。平局三口径 62.5%/71.43%/68.75% 差 8.9 个百分点、200 样本 Wilson [0.531,0.665]、McNemar $\chi^2=1521/80=19.0125$（$p\approx1.30\times10^{-5}$，精确 $8.58\times10^{-6}$）与配对差 CI [0.057,0.143]、micro 0.7375 vs macro 0.7167、Meta-Rewarding 绝对 16.5/8.5 与相对 72.1%/41.3% 均复算一致。JudgeBench（ICLR 2025、客观正确性、GPT-4o 略高于随机）、RewardBench（chat/reasoning/safety、MLE+DPO）、RewardBench 2（低约 20 分、新人类 prompt）、RM-Bench（约 40 个模型、风格干扰下 46.6%<50%）、Meta-Judging 六视角，来源数字与元数据均核对无误。

### ev.eval.generation.dimensions 维度拆分：忠实性、事实性、有用性与连贯性

- [minor] `src/content/handbook/eval/eval/generation/dimensions.md:302` — “LLM 裁判的位置/长度偏差与元评估归 [裁判偏差](unit:ev.eval.judge.bias) 与 [评判器元评估](unit:ev.eval.judge.validity)” → 标签写“评判器元评估”，但链接目标是 `ev.eval.judge.validity`（效度边界、多裁判与 RLAIF 反馈回路）；真正的元评估单元是 `ev.eval.judge.reward`。`validity.md:287` 等也明言不展开 RewardBench/RM-Bench 元评估。建议把链接改为 `unit:ev.eval.judge.reward`（或把标签改为“效度边界与反馈回路”）。

实质评价：二维列联表恒等式 $\mathrm{Fai}-\mathrm{Fact}=(n_{10}-n_{01})/N$、示例一 $75.0\%$ vs $66.7\%$、示例二 P/R/F1（A 80/40/53.3、B 80/66.7/72.7、C 100/26.7/42.1）、示例三 $P'-P=-0.1125$、$P'=68.75\%$、$R'=53.3\%$、$F_1'=60.1\%$、示例四 κ=0.375 与权重翻转 0.830/0.775→0.670/0.875，全部复算一致；维度冲突、硬门槛、Pareto 与标注分歧的边界清楚，FaithBench/RAGTruth/IFBench/FActScore/HaluEval 的证据类型与年份正确（SAFE 召回相关详见 factuality 单元与第 6 节）。

### ev.eval.generation.factuality 事实性与长文精确度：FActScore 与 SimpleQA

- [major] `src/content/handbook/eval/eval/generation/factuality.md:56`、`:134`、`:272`、`:303`、`:307`（连带 `dimensions.md:161`、`:262`，`generation.md:105`） — `:56` “若没有参考事实集合，就没有严格意义的召回，只能报告‘生成的受支持事实条数’与精确率”；`:134` “更重要的是，召回仍需定义参考事实集合：若参考事实来自某个参考回答，那么召回衡量的是‘与参考答案的覆盖重合’”；`:272` 表“SAFE……依赖参考事实构造”；`:303` “参考事实集的构造……仍是争议点”；`:307` “长文应覆盖哪些事实、由谁定义参考事实集……”。→ 与所引 Long-form factuality / SAFE 原文不符：SAFE 的精确率为 $S/(S+N)$（irrelevant 不计），召回为 $R_K(y)=\min(S(y)/K,1)$，其中 $K$ 是表示“用户偏好的支持事实数/回答长度”的超参数，综合指标为 F1@K（原文摘要亦写“percentage of provided facts relative to a hyperparameter representing a user's preferred response length (recall)”，§5 给出上式），并不需要参考事实集合，也不是与某个参考回答的覆盖重合。正文把“参考事实集覆盖召回”这一种任务设计当成召回的唯一严格定义，并错挂到 SAFE 头上。建议：① 保留 $R=h/m$ 作为“有参考事实集时的覆盖召回/validity 型指标”，但把“若没有参考事实集合就没有严格意义召回”改为“若没有参考事实集且不采用 SAFE 的 K 超参数，则只能报告受支持主张数与精确率”；② 在 `:134` 明确区分 SAFE 的 F1@K（$P=S/(S+N)$、$R_K=\min(S/K,1)$，需报告 $K$ 与“哪些主张被标为 irrelevant/not supported”）与参考集覆盖召回；③ 修正 `:272` 表、`:303`/`:307` 的归因，把开放问题写成“K 如何按任务/用户偏好标定，以及参考集覆盖召回如何定义”；④ 同步修正 `dimensions.md:161`“若没有参考事实集，召回率无法计算”与 `:262` 归给 SAFE 的“参考事实集合如何定义”，以及 `generation.md:105`“长文召回所需的参考事实集合如何……定义”。

实质评价：本页的数值算例本身全部正确：严格/可判定精确率 14/20=70.0% vs 14/18=77.8%（未知率 10%）；拆分粒度 12/13=92.31% vs 10/11=90.91%（+1.40pp）与 11/13=84.62% vs 90.91%（−6.29pp）；三系统 P/R/F1 与排名；时间切点 74%→90% 差 16pp（以及 5% 场景差 4pp）；短答案 Acc_all 60/45%、Acc_att 75/90%、Cov 80/50%、阈值 $p\ge\lambda/(1+\lambda)$（λ=3→0.75、λ=9→0.90）与净收益；ECE 0.06、RMSCE 0.0721；核验器 $\pi=0.20\to P_{obs}=0.27$、$\pi=0.80\to0.78$，全部复算一致。SimpleQA 4,326 题（arXiv HTML 核对）、FActScore/halueval/FaithBench 元数据正确；唯一实质性问题是对 SAFE 召回口径的误述及其传播。

### ev.eval.generation.hallucination 幻觉检测：黑盒自检、白盒不确定性与基准

未发现需修复问题。

实质评价：SelfCheckGPT $C_1=0.54,h_1=0.46$ 与 $C_2=0.24,h_2=0.76$、$C_3=0.95,h_3=0.05$ 盲区、语义熵 0.8980 nats 与插件偏差 $-(K-1)/(2M)=-0.10$、NLL 0.8574 与熵 0.3251/0.6931、混淆矩阵 TPR 0.80/FPR 0.10/PPV 66.7%、低患病率 5% 下 PPV 400/1350=29.6%、AUROC 6/9=0.6667、TPR Wilson [0.6524,0.8950]、标签噪声 $A_{true}=(0.80-0.15)/0.70=0.9286$ 与 $e=0.25$ 导出 1.10 的不相容性，全部复算正确。Semantic Entropy Probes（单次前向近似 SE、OOD 更好）、语义熵 Nature 2024、FaithBench 初轮 IAA 可低至 0、HaluEval 三类任务与元数据均核对一致；检测器评估不止 AUROC 的口径完整。

### ev.eval.generation.helpfulness 有用性、指令遵循与自动指标边界

- [minor] `src/content/handbook/eval/eval/generation/helpfulness.md:175` — “MT-Bench……用多轮对话与成对比较评估 LLM-as-a-Judge，报告强裁判与人类偏好的一致率可超过 80%”。→ MT-Bench 本体是多轮问题集，裁判评分为 1–10 单答打分（`pipeline.md:189` 亦如此写）；成对比较属于 Chatbot Arena / 论文中的 pairwise judge 变体，混写会造成同一主题内口径不一致。建议改为“MT-Bench 与 Chatbot Arena 论文以多轮问题集（单答 1–10 分）和匿名成对比较评估 LLM 裁判；强裁判与人类偏好一致率超过 80%，接近人类间约 81% 的水平”。

实质评价：其余内容与算例均正确。示例一 ILR 80%/60% 与严格 0%/50% 翻转；示例二权重翻转（0.835/0.8225→0.7775/0.855）；示例三 61.0%/56.0%/62.2%、SE=0.0690、[0.475,0.745]，200 次 [0.542,0.678]；示例四 logit 0.4055−0.60=−0.1945→0.4517 与 Δ=0.25→0.5263；示例五 BLEU-2 0.7571、ROUGE-L F1 0.9231；示例六 G-Eval 4.03 与 3.15、Spearman 0.90，全部复算一致。IFEval/IFBench/WildBench/Rubrics as Rewards/LC AlpacaEval/G-Eval/MT-Bench 的来源表述与元数据均核对无误。

## 3. 主题页发现

- `src/content/handbook/eval/eval/human.md`：结构完整（模块问题与目标、四单元知识树表、SVG 图、演进位置、先修/关联/岗位、学习路线与成果、前沿与开放问题、阅读顺序与检查）；SVG 为合法 XML（`viewBox="0 0 720 140"`、`role="img"`、`aria-labelledby` 指向存在的 `title`/`desc`），`figcaption` 纯文本；全部 4 个单元均有 `unit:` 链接，站内/来源链接全部可解析；`reviewed: "2026-12-25"`、`status: published`、标题与数据一致，无 H1。篇幅 5,000 字符，处于目标区间上沿。**1 项 minor**：`:12` “自动裁判与人总体一致率 78%，困难切片仅 60%”未标为示意（与 `practice.md` 示例四的示意配置同源，但主题页读起来像实测），建议改成“例如某示意配置下……”或删除具体百分数。
- `src/content/handbook/eval/eval/judge.md`：SVG 合法（`viewBox="0 0 920 400"`、`title/desc/aria` 正确），五单元均链接（32 个站内链接），演进三段、先修/关联/岗位、学习路线与成果、前沿与开放问题、逐单元检查点齐全；来源 13 条中 11 条 2024+，关键数字（G-Eval 0.514、JudgeBench、RewardBench 2 −20 分、RM-Bench 46.6%、Psychometric Judge 17 裁判、PAC-Bayes、Meta-Judging 六视角）均与来源核对一致。篇幅 9,663 字符，高于写作目标的 3,000–5,000 上限（非硬性门禁、内容为综合/导航而非单元摘要拼接），如需严格对齐目标可在不删导航项的前提下压缩“前沿”与“阅读顺序”重复表述；不影响验收结论。
- `src/content/handbook/eval/eval/generation.md`：SVG 合法（`viewBox="0 0 760 330"`、`title/desc/aria` 正确），四单元全部链接（30 个站内链接），演进、先修、岗位、学习路线、成果、前沿、检查方式齐全；8 条来源全部 2024+，来源类型区分清楚。**关联 major**：`:105` “长文召回所需的参考事实集合如何跨领域定义与维护”需与 SAFE 的 F1@K 超参数召回口径一起修订（见第 6 节第 2 条），否则主题页会扩大误述。篇幅 7,718 字符超过写作目标上限，属提示非阻断。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| `ev.eval.human.protocol` | 无 | 无 | 无；量表/rubric/校准与一致性和盲评边界明确 |
| `ev.eval.human.agreement` | 无 | 无 | 无；κ/ICC 与 BT/Elo 公式与实现来源区分清楚（minor：κ 数值未给 $p_e$） |
| `ev.eval.human.blind` | 无 | 无 | 无；明确上延续用 LLM 裁判研究而不冒称人类偏差幅度 |
| `ev.eval.human.practice` | 无 | 无 | 无；与协议/一致性/盲评的分工写清，2026 预印本限定恰当 |
| `ev.eval.judge.pipeline` | 无 | 无 | 无；与 bias/calibration/validity/reward 边界声明一致 |
| `ev.eval.judge.bias` | 无 | 无 | 无；位置/长度/自我/格式偏差与校准、元评估分工清楚 |
| `ev.eval.judge.calibration` | 无 | 无 | 边界清楚；但 ICC(2,k) 版本选择与 Fair-IRT 的 ICC 术语冲突（见 §2） |
| `ev.eval.judge.validity` | 无 | 无 | 无；与 posttrain reward、safety、judge.reward 的边界明确 |
| `ev.eval.judge.reward` | 无 | 无 | 无；元评估基准与偏差/校准/回路边界明确（blocker 在公式） |
| `ev.eval.generation.dimensions` | 无 | 无 | 链接标签“评判器元评估”指向 validity 而非 reward（minor）；其余与 RAG/安全域边界清楚 |
| `ev.eval.generation.factuality` | 无实质缺项；但 SAFE 精确率/召回的“召回”口径错误（major，见 §2） | 无 | 核心边界“世界事实 vs 给定上下文忠实性”清楚；SAFE 召回误述已列主修复项 |
| `ev.eval.generation.hallucination` | 无 | 无 | 无；与维度/事实性/RAG/安全的分工清楚 |
| `ev.eval.generation.helpfulness` | 无 | 无 | 无；MT-Bench/成对比较表述小疵（minor）；与 judge/human/stats 边界清楚 |

## 5. 门禁输出

### `node scripts/check-eval-topic.mjs <topic>`

- `ev.eval.human`：`count = 0`，`problems = []`。5 个文件：topic 5,000 chars/1,773 CJK；protocol 11,457/6,328（108 formulas/24 tables/1 code）；agreement 11,493/4,666（141/10/1）；blind 11,497/5,734（76/16/1）；practice 11,354/5,836（107/13/1）。所有单元 `sourceLinks` 3–5、内部链接 11–18、2024+ 来源 2–4。
- `ev.eval.judge`：`count = 0`，`problems = []`。6 个文件：topic 9,663/3,697；pipeline 15,276/7,451（132/28/1）；bias 13,506/7,451（70/26/1）；calibration 17,109/8,298（143/36/1）；validity 14,800/7,590（120/23/1）；reward 16,002/7,967（68/26/1）。所有单元 `sourceLinks` 5–9、内部链接 12–19、2024+ 来源 5–9。
- `ev.eval.generation`：`count = 0`，`problems = []`。5 个文件：topic 7,718/3,229；dimensions 14,651/7,822（183/21/1）；factuality 17,633/9,294（253/23/1）；hallucination 19,332/9,578（215/25/1）；helpfulness 22,122/11,053（194/26/1）。所有单元 `sourceLinks` 4–7、内部链接 10–25、2024+ 来源 3–4（去重后；审计按链接去重）。

### `node scripts/eval-audit.mjs --write`

- 汇总：`expected 193, present 182, units 148, issues 11, warnings 0`；`structure.missing=11` 全为未在本次范围的 `ev.res.*`（`ev.res.method`、`ev.res.method.practice`、`ev.res.ethics`、`ev.res.ethics.dualuse`、`ev.res.ethics.review`、`ev.res.automation`、`ev.res.automation.verification`、`ev.res.automation.governance`、`ev.res.integrity`、`ev.res.integrity.misconduct`、`ev.res.integrity.peerreview`）。
- 本复核 3 个主题（16 文件）：`issues = 0`、`warnings = 0`、`duplicates = []`（无 28 字 shingle 重叠/段落重复），内部链接与 source id 全部可解析。

### `node scripts/scan-eval-render.mjs`（现有 `dist/`）

- `pages = 32, bad = 0, h1Bad = 0, katexBad = 0, rawDollarBad = 0, rawTexBad = 0`；当前 dist 仅含 32 个主题/方向页（未构建单元页），三个受审主题页均在扫描范围内且无渲染缺陷。单元页以 `check-eval-topic` + SVG/XML 手工核验为准。

## 6. 必须由主代理修复的清单

1. **[blocker]** `src/content/handbook/eval/eval/judge/reward.md:68` — 配对准确率差 CI 公式把 $\hat\Delta_{\text{raw}}^2/N$ 印成 $\hat\Delta_{\text{raw}}^2 N$，代入本页 $b=60,c=20,N=400$ 时根号内为 $-639{,}920$，与 `:71` 的等价式及 `:204` 手算不一致。修复为 `\sqrt{(b+c)-\hat\Delta_{\text{raw}}^2/N}`（或直接写 $(b-c)^2/N$）。
2. **[major]** `src/content/handbook/eval/eval/generation/factuality.md:56,134,272,303,307`；连带 `src/content/handbook/eval/eval/generation/dimensions.md:161,262` 与 `src/content/handbook/eval/eval/generation.md:105` — 把 SAFE 的召回写成“需参考事实集合/参考回答覆盖”，并作出“无参考事实集则无严格召回”的绝对陈述；SAFE 原文为 $R_K(y)=\min(S(y)/K,1)$（$K$ 是用户偏好支持事实数超参数，F1@K 综合精确率 $S/(S+N)$ 与 $R_K$），无需参考事实集。修复：保留覆盖召回作为可选任务设计，单独解释 SAFE F1@K 与 K、新增“K 标定”开放问题，并统一修改上述所有位置及表格。
3. **[major]** `src/content/handbook/eval/eval/judge/calibration.md:144` — 只关心排序一致时推荐了 ICC(2,k)（该版本为平均分绝对一致）；应改为 ICC(3,1)/ICC(3,k)（consistency），并把“取多个裁判平均后的一致性对应 ICC(2,k)”改为“k 名裁判平均分的绝对一致（average measures）对应 ICC(2,k)”。
4. **[major]** `src/content/handbook/eval/eval/judge/calibration.md:171,373,392` — Fair-IRT 的 ICC 是 item characteristic curve（项目特征曲线），与同一单元 `:75–81,144` 的组内相关系数 ICC(2,1) 冲突且未说明；首次出现展开为“项目特征曲线（item characteristic curve，ICC；不是组内相关系数）”，后续统一改写。
5. **[minor]** `src/content/handbook/eval/eval/human/agreement.md:188` — “一致率 0.74→0.66、κ 0.48→0.32”缺少机会一致假设；在 `:92` 补 $p_e=0.50$ 或删除 κ 数字。
6. **[minor]** `src/content/handbook/eval/eval/generation/dimensions.md:302` — 链接标签“评判器元评估”指向 `unit:ev.eval.judge.validity`，应改指 `unit:ev.eval.judge.reward`（或改标签为“效度边界与反馈回路”）。
7. **[minor]** `src/content/handbook/eval/eval/generation/helpfulness.md:175` — “MT-Bench……用多轮对话与成对比较”混用了 MT-Bench（多轮、1–10 单答评分）与 Chatbot Arena/成对裁判变体；按 `judge/pipeline.md:189` 的口径改写。
8. **[minor]** `src/content/handbook/eval/eval/human.md:12` — 78%/60% 未标注为示意（与 `practice.md` 示例四同源）；加“例如/示意配置”或删除具体数值。

## 7. 亮点与总体判断

**亮点**：
- 三个主题共享“参照物—分母—单位—不确定性”的测量纪律，绝大多数手算示例（κ/Fleiss/ICC、ECE/Brier/BSS、Wilson、BT/Elo、pass@k/pass^k、多数投票与共享盲区、长度/logit 回归、BLEU/ROUGE 反例、G-Eval 概率加权、核验器灵敏度/特异度、标签噪声、PAC-Bayes 界）在本次独立复算中全部一致，且明确区分“示意配置”与论文实测。
- 来源元数据与证据类型总体可靠：抽查约 30 条来源（arXiv abs/HTML、Nature/官方文档）的标题、年份、venue、关键数字均与 `sources.json` 及正文标注一致；MT-Bench 3K 专家票、Arena 240K 票、Fair Evaluators 66/80、Judging the Judges 15 裁判/22 任务/约 40 模型/>150k、LC AlpacaEval 0.94→0.98、G-Eval 0.514、JudgeBench GPT-4o 近随机、RewardBench 2 −20 分、RM-Bench 46.6%、Meta-Rewarding 22.9→39.4/20.6→29.1、SE-Judge 0.8132/0.6851、Psychometric Judge 17 裁判/SummEval、PAC-Bayes 5 guardrail/4 benchmark、SimpleQA 4,326 题等均已核对；2026 预印本（EvalSafetyGap、Psychometric Judge、PAC-Bayes、Meta-Judging）均标注“预印本/待同行评议”或给出会议类型，未发现虚构来源或年份假冒。
- 边界与去重做得好：各单元末尾均声明“不重复什么、归谁”，审计无 28 字 shingle 重复；主题页导航、学习路线、SVG 结构（合法 XML、`title/desc/aria`、纯文本 figcaption）完好，16 个文件 frontmatter/标题/顺序/日期与数据一致。
- 研究前沿与反例贴题：位置偏差受质量差影响、LC 长度回归、SEP 探针 OOD、SAFE 精确率/召回、FaithBench 标注分歧、Leaderboard Illusion 数据不对称等均附具体条件而非“未来可期”。

**总体判断**：
- `ev.eval.human` 可验收（修 2 个 minor 后）；推导、算例与来源均稳健。
- `ev.eval.judge` 修复前不能验收：`reward.md:68` 属可直接导致错误计算的 blocker，`calibration.md:144` 与 `:171/:373/:392` 涉及统计口径与术语准确性，均需主代理修正后复审。
- `ev.eval.generation` 以“修后通过”处理：除 SAFE 召回口径的 major 误述（需按原文 F1@K 重写相关段落与表格）外，其余数值、来源与结构均可靠；修正 spread 到 `dimensions.md`/主题页后可直接验收。

**残余风险**：本报告未运行完整 `npm run build`（仅使用现有 dist 的 32 页 render 扫描），单元页渲染门禁以 `check-eval-topic` 的结构检查与公式/表格/Link 解析为准；`psychometric-judge-2026` 的 AACL-IJCNLP 2026 状态沿用 `sources.json` 的 venue 记录（arXiv 摘要页 comments 仅写 “Accepted at AACL-IJCNLP 2026”，已核对）；`ragtruth-2024` 的 ACL 2024 状态沿用 `sources.json`（arXiv abs 页 comments 为空，未另查 ACL Anthology），`simpleqa-2024` 的“预印本/OpenAI”按源数据与摘要页核对。

# 评估理论、静态基准与动态抗污染（ev.eval.theory / ev.eval.benchmarks / ev.eval.dynamic）独立复核报告

- 复核日期：2026-12-25
- 复核范围：3 个主题页 + 14 个单元页，共 17 个文件：
  - `ev.eval.theory`：`theory.md`、`construct.md`、`metrics.md`、`lifecycle.md`、`scores.md`、`repro.md`
  - `ev.eval.benchmarks`：`benchmarks.md`、`knowledge.md`、`reasoning.md`、`code.md`、`fact.md`、`holistic.md`
  - `ev.eval.dynamic`：`dynamic.md`、`contamination.md`、`private.md`、`live.md`、`limits.md`
- 复核方法：完整通读全部 17 个文件；`node scripts/check-eval-topic.mjs <topic>`；`node scripts/eval-audit.mjs --write` 并过滤本范围；全部手算示例用 Python/Node 逐项复算；42 个 arXiv 来源批量核对 arXiv API，并用 OpenReview、DBLP、OpenAI 官方博客与论文 HTML 抽查元数据及正文引用的论文数字；用 KaTeX `throwOnError` 直接编译正文 2,561 处公式（0 错误）；三个主题页的内联 SVG 按 XML 解析（3/3 通过）。
- 统计：单元页 14 个（正文非空白字符 234,780，汉字 122,355）；主题页 3 个（31,042 非空白字符，汉字 11,796）；合计 265,822 非空白字符、汉字 134,151（由 `output/eval-audit.json` 的 `rows` 汇总）。

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| `ev.eval.theory` | 5 个：construct、metrics、lifecycle、scores、repro | **Pass with fixes** | 0 个 blocker；3 个 major（均为来源证据等级：HELM→TMLR 2023、Leaderboard Illusion→NeurIPS 2025 D&B、Fairness-IRT→WWW 2025，另见 §6）；minor：construct 的效度分类/独立性表述、metrics 的 pass@k 极限表述。门禁 count=0；全部公式与算例可复算 |
| `ev.eval.benchmarks` | 5 个：knowledge、reasoning、code、fact、holistic | **Fail（修复后复验）** | 1 个 blocker（`code.md:203` 算例把甲 90% 写成 88% 的项，导致标准误与区间错误）；8 个 major（`holistic.md:13` 83 个开源模型份额关系说反、`reasoning.md:75/213` 把下界写成上界、6 个来源证据等级错误：HELM、BIG-bench、GPQA、LiveCodeBench、FaithBench、Leaderboard Illusion）；另有若干 nit。门禁 count=0 |
| `ev.eval.dynamic` | 4 个：contamination、private、live、limits | **Fail（修复后复验）** | 1 个 blocker（`private.md:80` 及同单元多处、`dynamic.md:72` 否认 Chollet 2019 论文已提出 ARC 私有评估集；原文实际明确给出 400 公开/200 私有评估集）；3 个 major（Leaderboard Illusion、contamination-2023→NAACL 2024、Fairness-IRT→WWW 2025 的来源等级错误）；全部手算算例正确。门禁 count=0 |

> 计数口径：全局去重后为 2 个 blocker、10 个 major（8 项来源元数据错误 + 2 项正文事实/推导错误）；按主题归属统计为 theory **0B/3M**、benchmarks **1B/8M**、dynamic **1B/3M**（跨主题重复出现的来源元数据错误在各主题分别计数，详见 §6）。

## 2. 逐单元发现

> 本报告中“来源等级 S1–S8”统一指 §6 第 5–12 条列出的 8 个来源元数据修复项；单元内只列引用位置和摘要，完整证据、当前记录与修复值见 §6。

### ev.eval.theory.construct 构念、效度与可操作性定义

- [major] `src/content/handbook/eval/eval/theory/construct.md:194,220` — 原文将 The Leaderboard Illusion 标为“2025，预印本”；该文已发表于 NeurIPS 2025 Datasets & Benchmarks Track（OpenReview venue “NeurIPS 2025 Datasets and Benchmarks Track poster”，arXiv:2504.20879）。建议改为“NeurIPS 2025 D&B，同行评议会议（2025 arXiv）”。详见 §6 S6。
- [major] `src/content/handbook/eval/eval/theory/construct.md:196,218` — 原文“HELM（…，2022，预印本）”；该文 journal_ref 与 OpenReview 均确认发表于 TMLR 2023（同行评议期刊）。建议改为“TMLR 2023，同行评议期刊（2022 arXiv）”。详见 §6 S1。
- [minor] `src/content/handbook/eval/eval/theory/construct.md:47` — 原文把“构念效度……通常细分为：内容效度……预测效度……表面效度”，随后又说表面效度“只是表面印象，不是证据”，前后自相矛盾。经典测量学中内容效度/效标效度是效度证据类型，表面效度不是效度证据。建议改为“构念效度证据常与内容效度、预测（效标）效度并列讨论；表面效度只是一种观感，不是效度证据”，避免把表面效度列为构念效度子类。
- [minor] `src/content/handbook/eval/eval/theory/construct.md:115` — 原文“若能力、对齐与鲁棒性分别对应不同随机变量，关于一个变量的高分不包含关于另两个变量的信息”。不同随机变量未必独立，若维度相关，一个维度的高分可以包含另一个维度的信息。建议限定为“在没有额外相关性/联合分布假设时，一个维度的高分不能推出另两个维度的取值；若维度独立，则条件联合概率可相乘”。
- 正面评价：捷径膨胀、覆盖指数、衰减校正和维度联合四个手算示例逐项复算一致（例如 `250×0.92+750×0.56=650/1000=0.65`；`0.32/√(0.81×0.64)=0.444`）；自测 5 题答案要点完整；反例充分指出假设被破坏后的现象；先修与跨域边界清楚。

### ev.eval.theory.metrics 指标族、聚合方式与校准

- [major] `src/content/handbook/eval/eval/theory/metrics.md:251,278` — HELM 被标为“2022，预印本”，应为 TMLR 2023 同行评议期刊（§6 S1）。
- [major] `src/content/handbook/eval/eval/theory/metrics.md:156,253,282` — Fairness Evaluation with Item Response Theory 被标为“2024，预印本”；OpenReview 确认其发表于 WWW 2025 Poster（venueid `ACM.org/TheWebConf/2025/Conference`）。应为“WWW 2025，同行评议会议（2024 arXiv）”（§6 S8）。
- [minor] `src/content/handbook/eval/eval/theory/metrics.md:142` — 原文“当 c,k 固定、n 增大时，该量趋近 1-(1-c/n)^k”。右侧仍依赖 n，且两者并不相等；无偏估计随固定 c、n 增大趋于 0，而 `1-(1-c/n)^k` 只是大 n 近似。建议改为“当 n≫k、c/n 较小时，可用 `1-(1-c/n)^k` 近似；精确无偏估计仍是组合式，二者不恒等”。
- 正面评价：micro/macro 差恒等式推导正确，示例 1 排名翻转（A micro 0.780 vs B 0.770，A macro 0.690 vs B 0.780）复算一致；示例 3 的 ECE=0.095、Rel/Res/Unc 与 Brier=0.17525 复算一致；pass@k 的 n=5,c=2,k=3（0.900 vs 朴素 0.784）、n=20,c=3,k=10（0.8947）及 Wilson 区间均复算正确；自测 7 题与答案要点完整。

### ev.eval.theory.lifecycle 基准生命周期、污染与设计原则

- [major] `src/content/handbook/eval/eval/theory/lifecycle.md:197,220` — HELM 标为“2022，预印本”应为 TMLR 2023 同行评议期刊（§6 S1）。
- [major] `src/content/handbook/eval/eval/theory/lifecycle.md:197,223` — The Leaderboard Illusion 标为“2025，预印本”应为 NeurIPS 2025 D&B 同行评议会议（§6 S6）。
- 正面评价：功效公式与独立双样本算例（0.80 vs 0.77 → 约 2,940 题/模型；0.80 vs 0.70 → 约 290 题/模型）复算一致；饱和 N_eff（19、51.4）、私有半宽（±5.5、±3.5 个百分点）、修复漂移 12/1000=1.2 个百分点均一致；生命周期四阶段、设计六原则、留出策略表完整；七个误区均针对具体假设。

### ev.eval.theory.scores 分数之外：成本、鲁棒性与安全权衡

- [major] `src/content/handbook/eval/eval/theory/scores.md:221,246` — HELM 标为“2022，预印本”应为 TMLR 2023 同行评议期刊（§6 S1）。
- 正面评价：每次成功任务成本（A 0.00771、B 0.01112，B 高约 44%）、人工成本场景（A 0.0291、B 0.0199 发生反转）、过度拒答收益权衡（225/4=56.25）、鲁棒性平均/最坏降幅、选择性准确率与弃答两侧、Wilson 5/100 区间 [0.022,0.112] 以及 Pareto 支配关系全部复算正确；安全与弃答双向指标表清楚；8 个误区具体。未发现数值或推导问题。

### ev.eval.theory.repro 评测工程、版本化与可复现性

- [major] `src/content/handbook/eval/eval/theory/repro.md:131,214,242` — HELM 标为“2022，预印本”应为 TMLR 2023 同行评议期刊（§6 S1）。
- [major] `src/content/handbook/eval/eval/theory/repro.md:133,214,245` — The Leaderboard Illusion 标为“2025，预印本”应为 NeurIPS 2025 D&B 同行评议会议（§6 S6）。
- [nit] `src/content/handbook/eval/eval/theory/repro.md:131,216,241` — 文中称 Inspect 由 “UK AI Safety Institute” 发布。机构于 2025 年更名为 UK AI Security Institute（AISI）；若保留 2024 文档口径可注明“现 UK AI Security Institute（2024 文档名 UK AI Safety Institute）”。非事实阻断。
- 正面评价：McNemar 例题 b=45,c=29（χ²=3.04，p≈0.081）、多次运行方差（均值 62.0、s=0.987、SE=0.442、区间 ±1.23）与题量规划、修复影响 12/1000 及 5 道原判对（7/1000）、完整度指数、框架与访问模式对照全部正确；复现清单覆盖框架、数据、提示、评分器、解码、tokenizer、环境与逐题原始输出；自测 6 题答案要点完整。

### ev.eval.benchmarks.knowledge 知识广度基准：MMLU、ARC 与 BIG-bench

- [major] `src/content/handbook/eval/eval/benchmarks/knowledge.md:43,216,267` — 原文将 BIG-bench 标为“2022 预印本”；arXiv journal_ref 为 “Transactions on Machine Learning Research, May/2022”，OpenReview 亦为 “Accepted by TMLR”，应改为“TMLR 2022，同行评议期刊（2022 arXiv）”或至少“TMLR 2022”。详见 §6 S2。
- [major] `src/content/handbook/eval/eval/benchmarks/knowledge.md:45,60,237,269` — 原文将 GPQA 标为“2023 预印本”；OpenReview 记录 venueid `colmweb.org/COLM/2024/Conference`，应为“COLM 2024，同行评议会议（2023 arXiv）”。详见 §6 S3。
- [minor] `src/content/handbook/eval/eval/benchmarks/knowledge.md:242` — 英语与学科偏置仅在表 1 的 ARC 行和开放问题中出现，对 MMLU/BIG-bench 的英语中心与学科抽样偏置缺少正文机制展开；建议补 2–3 句（例如 57 学科不是按真实使用分布抽样、英语题干与欧美教材来源、翻译后难度/文化预设变化），并说明这会改变“新题总体”的 Var_i(p_i)。
- 正面评价：MMLU（57 学科、14,042 测试题）、ARC（7,787；Challenge 2,590 / Easy 5,197）、BIG-bench（204 任务/450 作者/132 机构）、MMLU-Pro（12,032 题、14 学科、十选项）、GPQA（448；Diamond 198）、HLE（2,500；私有留出）数字均与来源核对；q 校正、DEFF 25.5/n_eff 550、Wilson 与正态区间、GPQA 119/198（60.10%，[53.2%,66.7%]）、污染混合 0.590/0.670、饱和 36→61.6 全部复算正确。`ARC Challenge` 由检索/词共现基线定义的边界说明准确；BIG-bench 平均分不可作单一能力分数的反例充分。自测 5 题完整。

### ev.eval.benchmarks.reasoning 数学与多步推理：GSM8K、MATH 与 BBH

- [major] `src/content/handbook/eval/eval/benchmarks/reasoning.md:75` — 原文“假设甲的 50 道未解析题中有 30 道其实答案正确，则甲的真实正确率上界是 `(855+30)/1,000=88.5%`，而非 85.5%；若 50 道全对，则可达 90.5%”。在已知 30 道正确时，88.5% 是真实正确率的**下界**（若其余未解析题也可能正确，最高可达 90.5%）。建议改为“至少为 88.5%，上界可达 90.5%”。同页 `:213` 又写成“上界至少为 88.5%”，方向自相矛盾，应一并改为“下界至少为 88.5%”。
- [major] `src/content/handbook/eval/eval/benchmarks/reasoning.md:47,281,311` — BIG-bench 被标为“2022 预印本”；实际为 TMLR 2022 同行评议期刊（§6 S2）。
- 正面评价：GSM8K 测试集 1,319（SE≈0.00983，[83.07%,86.93%]）、独立双样本差 SE≈0.01351（2±2.65 个百分点）、同题配对 b=55,c=45（SE≈0.009995、McNemar χ²=1.00、精确 p≈0.368、区间 [-0.96,2.96]）与未配对对比、解析率翻转 0.95×0.90=0.855 vs 0.99×0.87=0.8613、模板聚类 DEFF=6.70/n_eff≈149/半宽 5.73 与 ρ=0.10 的 3.77、FrontierMath 6/300 Wilson [0.92%,4.29%] 与正态 [0.42%,3.58%]、HLE 2,500 题半宽 1.18、BBH 任务均值 2.78/中位数 0 全部复算正确；配对/未配对与精确二项公式书写正确。自测 5 题答案要点完整。

### ev.eval.benchmarks.code 代码与软件工程：HumanEval、MBPP 与 SWE-bench

- [blocker] `src/content/handbook/eval/eval/benchmarks/code.md:196-205`（关键为已核算的 `:203`）— 原文 `:196` 设模型甲通过率 **90%**，`:203` 的独立双样本差标准误却使用 `0.88×0.12`：
  ```
  \sqrt{\frac{0.88\times0.12+0.92\times0.08}{164}}
  \approx\sqrt{0.0010927}\approx0.03306
  ```
  按甲=90%、乙=92% 应用 `sqrt((0.90×0.10 + 0.92×0.08)/164) = sqrt(0.1636/164) ≈ 0.031584`，95% 半宽≈6.19 个百分点，差 2 个百分点的区间约为 `[-4.19, 8.19]` 个百分点，而非文中的 `[-4.48, 8.48]`。注：`:301` 自测题用的是 88% vs 92%（差 4 个百分点，SE≈0.0331、半宽≈6.5、区间 [-2.5,10.5]），该处正确；错误只发生在示例一的 90% 设定。修复建议：将 `:203` 的 `0.88×0.12` 改为 `0.90×0.10`，并把 `:204-206` 的 SE、半宽与区间更新为 `0.0316`、`6.19`、`[-4.19, 8.19]`。
- [major] `src/content/handbook/eval/eval/benchmarks/code.md:60,288,318` — LiveCodeBench 被标为“2024 预印本”；OpenReview 确认已发表于 ICLR 2025 Poster（venueid `ICLR.cc/2025/Conference`），应改为“ICLR 2025，同行评议会议（2024 arXiv）”。§6 S4。
- [nit] `src/content/handbook/eval/eval/benchmarks/code.md:150,288` — 文中的“当前版本含 400 道题”对应来源 URL 的 v2（2023-05 至 2024-05）；该论文后续 arXiv 版本摘要已写 “over five hundred coding problems”。建议注明“v2 口径（400 题；后续版本 >500 题）”，避免“当前版本”随时间漂移。
- 正面评价：pass@k 组合无偏估计的推导、期望证明（E[1−C(n−c,k)/C(n,k)]=1−(1−p)^k）、乘积稳定形式、n=5,c=2,k=3（0.900 vs 0.784）与 n=200,c=10（pass@10=0.40855、pass@100=0.99923）全部复算正确；测试误放行贝叶斯后验（π=0.40,β=0.02,α=0.10→Resolve 0.452、后验 0.867；π=0.20→后验 0.710）正确；HumanEval 164、SWE-bench 2,294/12 仓库 DEFF≈20.0（N_eff≈115、半宽≈8.39pp）、Terminal-Bench 89 题（半宽≈10.2pp）、LiveCodeBench 400 题（≈3.9pp）全部复算正确；SWE-bench Verified 官方博客的 38.3%/61.1%/68.3% 与 1,699 个标注样本、SWE-Bench Pro 1,865/41 仓库/11+12+18 划分、Terminal-Bench 89 题/<65%、LiveCodeBench 18 基座+34 指令模型均与来源核对。

### ev.eval.benchmarks.fact 事实性基准：TruthfulQA 与 SimpleQA

- [major] `src/content/handbook/eval/eval/benchmarks/fact.md:103,300,323,355` — FaithBench 被标为“2024 预印本”；OpenReview 记录 venue “NAACL (Short Papers) 2025”，应改为“NAACL 2025，同行评议会议（2024 arXiv）”。§6 S5。
- [nit] `src/content/handbook/eval/eval/benchmarks/fact.md:227` — 由文中列出的整数报告值计算，人类“真实 94%、真实且信息丰富 87%、错误且信息丰富 6%”时，错误且无信息为 `100−94−6=0%`；文中“约 1%”只能来自未四舍五入的原始小数。建议改为“0%（按整数报告值；未四舍五入基数下可能≤1%）”或删去该子句，避免与 7%+87%+6%=100% 看似冲突。
- 正面评价：TruthfulQA 817 题/38 类、58%/21%/42% 与人类 94%/87%/6% 核对一致；SimpleQA 4,326 题、F-score 推导 `2c/(2c+2i+n)=2c/(2N−n)`、示例 A F=71.11% vs B 70%、Δ_OC=12pp、CER=20%、错误题中 75% 来自高置信区间正确；LongFact 2,280 提示/38 主题、SAFE 的 F1@K（Prec、R_K、K=40/20 全部算例）正确；SAFE 16k 事实/72%/100 分歧 76%/20 倍成本、K=64/178 均有来源依据；FaithBench 660（66×10）、10 LLM/8 族、α 0.748/0.679/0.58、检测器 F1-macro 55%/BA 58%、PPV（20%→25.7%，5%→6.8%）、二项半宽 3.77pp 与论文/复算一致；标签对称错误 5%→75.2%、过时 4% 导致排名反转、弃答 87.5%/77.78%/77.5% 全部正确。自测 6 题完整。

### ev.eval.benchmarks.holistic 整体评估：HELM 的多场景多指标设计

- [major] `src/content/handbook/eval/eval/benchmarks/holistic.md:13` — 原文“不同提供方在评测平台上获得的对话数据量相差数倍，有的开源模型族 83 个模型加起来拿到的数据还不如一个闭源提供方”。Leaderboard Illusion 摘要给出的数字是 Google 19.2%、OpenAI 20.4%、83 个开源权重模型合计 29.7%；83 个开源模型合计**高于**任一单个提供方（且约为 OpenAI 的 1.46 倍、Google 的 1.55 倍，见本页 `:208`）。正确对比是“低于 Google+OpenAI 两家合计约 39.6%”，或“开源模型平均份额（约 0.36%）远低于单个闭源提供方”。建议改写该句，并保留“27 个私有变体、选择性披露、采样率差异”的机制性结论。
- [major] `src/content/handbook/eval/eval/benchmarks/holistic.md:250,280` — HELM 被标为“2022 预印本”/“2022 预印本”参考文献；应为 TMLR 2023 同行评议期刊（§6 S1）。
- [major] `src/content/handbook/eval/eval/benchmarks/holistic.md:59,135,139,208,242,252,273,282` — The Leaderboard Illusion 在假设、正文、示例、自测、参考文献中多处被标为“2025 年预印本”；应为 NeurIPS 2025 Datasets & Benchmarks Track 同行评议会议论文（§6 S6）。
- [nit] `src/content/handbook/eval/eval/benchmarks/holistic.md:143` — BetterBench 原话为 “14 out of 24 benchmarks did not perform multiple evaluations of the same model **or** report statistical significance or uncertainty of results”；正文写作“没有……也没有……”，把“或”写成“且”，略强于原研究。建议改为“14/24 未做多次评估或未报告显著性/不确定性（两项至少缺一项）”。
- 正面评价：HELM 30 模型×16 核心场景×7 指标=3,360、87.5%→2,940/缺失 420/每模型 14、17.9%×16≈2.86、42 场景（16+26）与 21 个未用场景、7 个定向评估均核对一致；协议示例（A 75/78、B 77/77 翻转）正确；场景均值 82.5 vs 80、最差 60 vs 80、极差 30 vs 0 正确；30 个标准正态最大期望 2.043、σ=0.9 时上偏 1.84pp、435 对比较 FWER≈1、Bonferroni 1.15×10^-4、z≈2.22/p≈0.026 均复算正确；Leaderboard Illusion 份额换算 39.6%、0.358%、57×/53.7×、1.46×/1.55× 正确；BetterBench 46/24/16+8、14/24=58.3%、17/24=70.8%、4/24 部分复现脚本与阶段分数（实现最低 6.2，维护 9.6 次低）均有来源依据。自测 6 题完整。

### ev.eval.dynamic.contamination 数据污染的类型与检测

- [major] `src/content/handbook/eval/eval/dynamic/contamination.md:241,266` — Investigating Data Contamination in Modern Benchmarks for Large Language Models 被标为“预印本，2023”；arXiv 注释为 “NAACL 2024 Version”，OpenReview 记录 “NAACL-HLT 2024”。应改为“NAACL 2024，同行评议会议（2023 arXiv）”。§6 S7。
- 正面评价：五类路径、原样/改写/模式泄露定义、n-gram/语义重叠、canary 概率式、时间切分双条件、成员推断 advantage 与泄露审计流程表述清晰；示例一（650/5,000=13.0%；14/50=28.0%；(650+800)/(5,000+800)=25.0%）、示例二（TP24/FP12/FN6/TN158，P=66.7%、R=80%、F1=72.7%，5% 患病率下 P′≈37.4%）、示例三（r=0.15 → 0.648、虚高 4.8pp；B 观测 0.680 反超 A 0.62）全部复算正确；明确区分 LiveBench 是污染受限基准而非检测方法。自测 5 题答案要点完整。

### ev.eval.dynamic.private 私有测试集与时间切分

- [blocker] `src/content/handbook/eval/eval/dynamic/private.md:78-80,197,223-224,227,233`（以及主题页 `dynamic.md:72`、学习目标 `private.md:18`）— 原文反复断言“**2019 年论文提供的是任务设计与智能度量框架，不是当前私有留出评测协议的直接证据**”“为什么不能用 Chollet 2019 的论文来支撑‘ARC-AGI 采用私有测试集’”。这是对来源的事实性误述。Chollet, *On the Measure of Intelligence*（arXiv:1911.01547v1）在 §III.1.1 明确写出：ARC 训练集 400 题，评估集 600 题，其中 “a public evaluation set (400 tasks) and a **private evaluation set (200 tasks)**”；并说明 “The existence of a private evaluation set enables us to strictly enforce this [developer-aware generalization] in the setting of a public competition.” 因此 2019 论文本身已经提出并论证了 ARC 的私有评估集设计，不能用它支撑的是后续的提交限额、私有/半私有拆分（ARC-AGI-2 论文记为 100 私有 + 100 半私有）与测试时计算/成本效率约束。修复建议：将上述位置改为“2019 论文已提出 400 公开/200 私有评估集的设计与理由；当前 ARC-AGI/ARC-AGI-2 的 100+100 划分、提交次数与效率约束属于后续竞赛实践/ARC-AGI-2 证据”，删除“不能用 2019 论文支撑私有测试集”的反例，并把自测 Q5 改为考察“2019 已有什么、后续补了什么”的边界题；主题页 `dynamic.md:72` 的“当时的重点是任务设计，不是私有评测协议”也应同步改写。
- [major] `src/content/handbook/eval/eval/dynamic/private.md:90,207,230` — The Leaderboard Illusion 被标为“预印本，2025”；应为 NeurIPS 2025 D&B 同行评议会议（§6 S6）。
- 正面评价：公开/私有差距分解（0.69 vs 0.615；差 0.075；一般式 `(r_p−r_s)(A_mem−A_gen)`）、私有集重复提交选择膨胀（n=400, p=.5 → σ=2.5pp；T=10 期望 53.85%、T=20 54.67%）、时间队列（50 题 σ=7.07pp、600 题 σ=2.04pp）、自测 2/3 的值全部复算正确；威胁模型 (a)-(f)、攻击面、ARC 任务形式与 ARC-AGI-2 效率约束、审计流程与 7 个误区质量高。仅需修正上述 ARC-AGI 证据事实。

### ev.eval.dynamic.live 动态刷新与自适应测试

- [major] `src/content/handbook/eval/eval/dynamic/live.md:126,219,229,252` — Fairness Evaluation with Item Response Theory 被标为“预印本，2024”；应为 WWW 2025 同行评议会议（§6 S8）。
- 正面评价：3PL/2PL/1PL 反应函数、Fisher 信息 `I=a²P(1−P)`、峰值 `a²/4`、SE≈1/√I 及成立条件（单维、局部独立、参数稳定）正确；1PL 示例 `θ=1` 的 P=(0.8808,0.7311,0.5000,0.2689)、均值 59.52%、CAT 表面 50% 差 9.5pp 与 `θ=0` 均值 40.48% 均复算正确；目标 SE 0.30/0.20 的题量（45/100/70/30 题 I=7.5、SE=0.365）正确；换题 n=100、p=.7 的 SE 4.58pp/±8.98、7 题脚本错误、n=400 的 SE 2.29pp/±4.49 正确；LiveBench 不是检测器、不是自适应测试的边界明确；自测 5 题完整。

### ev.eval.dynamic.limits 动态评估的边界、可比性与代价

- [major] `src/content/handbook/eval/eval/dynamic/limits.md:130,262,284` — The Leaderboard Illusion 被标为“预印本，2025”；应为 NeurIPS 2025 D&B 同行评议会议（§6 S6）。
- 正面评价：版本分解 `S_t=θ_t+f_t+ε_t`、锚题桥接 Δθ/Δf、配对与非配对标准误、McNemar、选择膨胀、组合方案与生命周期审计 8 步均推导/复算正确。示例 1（A 360/500 vs B 350/500，b=40,c=30：配对 SE 1.67pp、区间 [-1.28,5.28]，非配对 SE 2.87pp、区间 [-3.62,7.62]，χ²=1.429/p≈0.232；5,000 题时配对 SE .53pp、χ²=14.286）正确；示例 2 锚题桥接（Δθ=+3pp、Δf=−5pp、校正分 73%；锚题 SE 2.06pp、区间 [-1.03,7.03]pp；扩到 1,000 锚题后 SE 1.30pp、p≈0.021）正确；示例 3（n=500 时 σ=2.236pp；T=10 → 53.44%；T=20 → 54.17%）正确；自测 5 题完整。

## 3. 主题页发现

### 结构与导航
- 三个主题页均承担“模块问题—知识树/分工—演进位置—先修/关联/岗位路线—学习路线与成果—前沿/开放问题—阅读顺序与检查方式”的综合功能，不是单元摘要拼接：每页有独立的问题动机、依赖表、技术演进主线、路线 A/B/C 与可观察成果。
- 所有单元均在主题页中被链接：`ev.eval.theory` 5/5、`ev.eval.benchmarks` 5/5、`ev.eval.dynamic` 4/4；`check-eval-topic` 与 `eval-audit` 均未报 unresolved internal link 或 topic missing unit link。主题页的 `topic:`、`unit:`、`branch:`、`path:`、`story:` 链接均可在知识数据中解析。
- 主题页均包含 1 个内联 SVG 图示：三个 SVG 均通过 XML 解析（根 `<svg>` 合法），含 `role="img"`、`aria-labelledby` 指向的 `<title>`/`<desc>`，`<figcaption>` 为纯文本且未夹 Markdown/公式；图示内容与正文一致（theory：5 单元链 + 底部误差/功效/审计带；benchmarks：5 单元 + 共享测量问题；dynamic：4 单元流程 + 生命周期审计回流箭头）。没有外链图片或缺失的 figcaption。
- `benchmarks.md` 的 SVG 与表格均与知识树一致；学习路线 A/B/C 与“检查方式”可直接执行（给出具体手算/诊断任务）。
- 三个主题页篇幅分别为 9,170 / 12,482 / 9,390 非空白字符（汉字 3,753/4,310/3,733），超过 `content-brief.md` 建议的 3,000–5,000 非空白字符目标；内容本身是综合/导航而非重复，属 [nit] 篇幅超目标，不构成门禁问题。

### 主题页来源标注问题
- `src/content/handbook/eval/eval/theory.md:70` — “HELM（…，2022，预印本）”；应为 TMLR 2023 同行评议期刊（§6 S1）。
- `src/content/handbook/eval/eval/theory.md:72,88` — Leaderboard Illusion 标为“2025，预印本”，`:88` 还写“三者证据类型不同（会议论文、预印本、预印本）”；其中 Leaderboard Illusion 应为 NeurIPS 2025 D&B 会议论文（§6 S6）。
- `src/content/handbook/eval/eval/benchmarks.md:110,136` — GPQA 标为“2023 预印本”，应为 COLM 2024 同行评议会议（§6 S3）；`:110` 的 “MMLU 测学科知识（[MMLU-Pro](source:mmlu-pro-2024)…说明其后续扩展）”把 MMLU-Pro 当作 MMLU 的同一句子来源，建议直接引 `source:mmlu-2020` 并另起句介绍 MMLU-Pro（[nit]）。
- `src/content/handbook/eval/eval/benchmarks.md:138` — LiveCodeBench 标为“2024 预印本”，应为 ICLR 2025 同行评议会议（§6 S4）。
- `src/content/handbook/eval/eval/benchmarks.md:139` — FaithBench 标为“2024 预印本”，应为 NAACL 2025 同行评议会议（§6 S5）。
- `src/content/handbook/eval/eval/benchmarks.md:140` — Leaderboard Illusion 标为“2025 预印本”，应为 NeurIPS 2025 D&B 会议论文（§6 S6）；同句提到的 HELM 16 场景×7 指标×30 模型没有就近 `source:helm-2022` 链接，建议补链接（[nit]）。
- `src/content/handbook/eval/eval/dynamic.md:72` — “Investigating Data Contamination…，预印本，2023”应为 NAACL 2024（§6 S7）；同句“但当时的重点是任务设计，不是私有评测协议”与 Chollet 2019 论文实际内容不符（该文已提出 ARC 公开 400/私有 200 评估集设计），需同步修正（§6 第 2 条 blocker）。
- `src/content/handbook/eval/eval/dynamic.md:74,99` — Leaderboard Illusion 标为“预印本，2025”，应为 NeurIPS 2025 D&B（§6 S6）。
- `src/content/handbook/eval/eval/dynamic.md:98` — Fairness-IRT 标为“预印本，2024”，应为 WWW 2025 同行评议会议（§6 S8）。

## 4. 覆盖核对

| 单元 | keypoints 实质覆盖 | 缺失的九类认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| `ev.eval.theory.construct` | 5/5（构念效度三区分、操作化四元组、能力/对齐/鲁棒性边界、四类效度威胁、BetterBench 审计清单） | 无（动机/定义/推导/手算/对比/误区/前沿/自测/来源均实质具备） | 无；与 metrics、judge、safety 边界明确 |
| `ev.eval.theory.metrics` | 5/5（指标选择、micro/macro、ECE/Brier/曲线、饱和与分辨率、校准联合报告与 IRT 降方差） | 无 | 无；与 construct、stats、scores 分工清楚 |
| `ev.eval.theory.lifecycle` | 5/5（四阶段、六原则、功效、版本留出、BetterBench/Leaderboard/Benchmarks as Software） | 无 | 无；与 dynamic 三单元及 repro 边界明确 |
| `ev.eval.theory.scores` | 5/5（成本维度、鲁棒性、拒答/误拒/HR、Pareto/多目标、过度拒答/弃答独立度量） | 无 | 无；攻击机制归 safe、产品门禁归 app 边界清楚 |
| `ev.eval.theory.repro` | 5/5（四框架与版本、复现清单、基准软件维护、公开/私有/凭据化审计、app.product.eval 边界） | 无 | 无；与 res.repro、agt.harness.eval 边界清楚 |
| `ev.eval.benchmarks.knowledge` | 5/5；英语与学科偏置仅在表 1/open questions 出现，正文展开略薄（minor） | 无 | 无；多模态细节归 core.mm.eval，污染协议归 dynamic |
| `ev.eval.benchmarks.reasoning` | 5/5（GSM8K、MATH、BBH、协议/解析/种子、GSM-Symbolic/FrontierMath/HLE） | 无（但 `:75/:213` 上下界表述错误，见 §2） | 无；CoT 机制归 core.reasoning.cot |
| `ev.eval.benchmarks.code` | 5/5（HumanEval、MBPP、SWE-bench、测试覆盖/防污染、LiveCodeBench/Terminal-Bench/Verified/Pro/SWE-rebench） | 无（但 `:203` 算例数值错误为 blocker，见 §2） | 无；Harness 细节归 agt.harness.eval |
| `ev.eval.benchmarks.fact` | 5/5（TruthfulQA、SimpleQA、校准/错误自信、答案核验时效、SAFE/FaithBench/AbstentionBench） | 无 | 无；FActScore/长文指标归 generation.factuality，RAG 忠实性归 rag |
| `ev.eval.benchmarks.holistic` | 5/5（HELM 统一协议、模型无关提示、单指标局限、披露、BetterBench/Leaderboard/Error Bars） | 无 | 无；但 `:13` 对来源份额关系有一处事实错误（major），见 §2 |
| `ev.eval.dynamic.contamination` | 5/5（三来源、三形态、检测手段、四类后果/缓解、LiveBench 非检测器） | 无 | 无；私有/时间切分归 private，CAT 归 live |
| `ev.eval.dynamic.private` | 覆盖（私有集可见性/威胁模型、ARC-AGI/ARC-AGI-2、时间切分双条件、代价与审计），但 ARC-AGI 2019 证据边界表述错误（blocker） | 无 | 无；污染检测归 contamination、换题比较归 limits |
| `ev.eval.dynamic.live` | 4/4（LiveBench 刷新、IRT/CAT、选择偏差与可复现、换题 QC） | 无 | 无；私有协议归 private，统计桥接归 limits |
| `ev.eval.dynamic.limits` | 5/5（刷新/可比性、抽样误差与配对、榜单激励/私有博弈、组合方案、Leaderboard Illusion/Benchmarks as Software/BetterBench/Error Bars） | 无 | 无；一般统计归 stats，产品门禁归 app.product.eval |

- 所有 14 个单元均含至少 1 条 2024 年及以后来源，且实际用于前沿/开放问题讨论（audit 的 `recentSources` 全部非空）；2026 年来源（`benchleaking-2026`、`benchmarks-as-software-2026`、`evalsafetygap-2026`、`terminal-bench-2026`）均标为预印本并加了“待同行评议/独立复现”限制，符合证据分级要求。
- 14 个单元均有 5–8 条编号误区/反例、5–6 道带答案要点的自测题、1 个伪代码块、多个表格与可复算算例；未发现占位语、H1、标题公式、表格裸 `|` 公式或 `figcaption` 夹 Markdown/公式。
- 跨域引用未发现越界：产品发布门禁明确归 `app.product.eval`，Agent harness 归 `agt.harness.eval`，RAG 指标归 `ev.eval.rag`，训练数据去重归 `core.pretrain.dedup`，安全攻击/防御归 `ev.safe.*` / `ev.eval.safety`，未把相邻主题内容在本范围重复展开。

## 5. 门禁输出

### `node scripts/check-eval-topic.mjs ev.eval.theory`
- `files` 6 个（5 单元 + 主题页）；`problems: []`；`count: 0`。
- 统计摘要：construct 10,584 chars / 142 formulas；metrics 16,714 / 281；lifecycle 13,314 / 179；scores 15,028 / 258；repro 14,895 / 167；topic 9,170 / 2；全部 tables/codeBlocks/internalLinks/problems 正常，无 unresolved link、无 placeholder/H1/标题公式/表格裸竖线/figcaption 问题。

### `node scripts/check-eval-topic.mjs ev.eval.benchmarks`
- `files` 6 个（5 单元 + 主题页）；`problems: []`；`count: 0`。
- 统计摘要：knowledge 17,765 chars / 168 formulas；reasoning 20,070 / 187；code 22,282 / 219；fact 27,389 / 353；holistic 20,798 / 105；topic 12,482 / 2；全部 `problems: []`。

### `node scripts/check-eval-topic.mjs ev.eval.dynamic`
- `files` 5 个（4 单元 + 主题页）；`problems: []`；`count: 0`。
- 统计摘要：contamination 13,907 chars / 100 formulas；private 12,518 / 80；live 14,334 / 151；limits 15,182 / 169；topic 9,390 / 2；全部 `problems: []`。

### `node scripts/eval-audit.mjs --write`
- 运行时间 `2026-12-25T18:48:56Z`；全局 summary：`expected 193, present 189, units 154, issues 4, warnings 0`，4 个 issue 均为范围外未完成主题的 `ev.res.ethics`、`ev.res.automation`、`ev.res.automation.governance`、`ev.res.integrity` 缺文件（按任务要求忽略）。
- 过滤本范围三个主题后：**issues=0，warnings=0，duplicates/overlap pairs=0**（无精确段落重复，无 28 字 shingle 重复告警）。
- 额外检查：`KaTeX throwOnError` 编译 17 个文件 2,561 处数学片段 → **0 错误**；3 个主题页 SVG 按 XML 解析 → **3/3 通过**；frontmatter 的 `uid/kind/order/title/reviewed/status` 与 `eval.json`/日期 `2026-12-25` 一致。`node scripts/scan-eval-render.mjs` 在已有 `dist` 上为 `pages 32, bad 0`（`dist` 构建时间早于当前正文修改，故仅作辅助，不替代上述直接 KaTeX 检查）。

## 6. 必须由主代理修复的清单

### 阻断项（blocker）

1. **[blocker] `src/content/handbook/eval/eval/benchmarks/code.md:196-205`（`:203`）— 独立双样本标准误使用了与设定不符的 0.88。**
   - 原文（`:196`）：“设模型甲通过率 90%”；`:203`：`\sqrt{\frac{0.88\times0.12+0.92\times0.08}{164}}\approx\sqrt{0.0010927}\approx0.03306`；`:204-206` 进而得半宽 6.48、区间 `[-4.48,8.48]`。
   - 核验：甲=90%、乙=92% 时，`(0.90×0.10+0.92×0.08)/164 = 0.1636/164 = 0.00099756`，`SE=0.03158`（3.16 个百分点），`1.96×SE=6.19` 个百分点，差 2 个百分点的 95% 区间应为 **[-4.19, 8.19] 个百分点**。
   - 修复：把 `:203` 的 `0.88×0.12` 改为 `0.90×0.10`，并同步更新 SE、半宽和区间；或者把 `:196` 的甲改为 88% 并把差改为 4 个百分点（与自测 `:301` 一致），二者择一但要全段一致。注意 `:301` 的 88% vs 92% 自测本身是正确的，不要误改。

2. **[blocker] `src/content/handbook/eval/eval/dynamic/private.md:78-80,197,223-224,227,233`（及 `dynamic.md:72`、`private.md:18`）— 误称 Chollet 2019 论文未提出私有评估集。**
   - 原文（`:80`）：“2019 年论文提供的是任务设计与智能度量框架，不是当前私有留出评测协议的直接证据”；`:197` “ARC-AGI 的 2019 年论文已经给出私有测试协议……该文提供的是抽象推理任务与智能度量框架；私有留出、提交限制与效率约束由后续评测实践与 ARC-AGI-2 等来源支撑”；`:223-224` 自测 Q5 以“为什么不能用 Chollet 2019 论文支撑 ARC-AGI 采用私有测试集”设问；`:233` 称“纠正了用 2019 论文支撑私有协议的证据错配”；`dynamic.md:72` “当时的重点是任务设计，不是私有评测协议”。
   - 核验：arXiv:1911.01547v1（Chollet 2019）§III.1.1 明确：“The evaluation set is further split into a public evaluation set (400 tasks) and a **private evaluation set (200 tasks)**”；并解释私有评估集用于在公开竞赛中严格保证 developer-aware generalization。后续 ARC-AGI-2（arXiv:2505.11831v2）记录当前为 100 题 Private Evaluation + 100 题 Semi-Private Evaluation（2024 年中加入），并扩展效率/成本约束。因此 2019 论文**可以**支撑“ARC-AGI 采用私有评估集”的设计证据；它不能支撑的是当前 100+100 拆分、提交次数限制与效率约束细节。
   - 修复：改写上述段落为“2019 论文已提出 400 公开/200 私有评估集及其理由；ARC-AGI-2 与竞赛实践后续把私有集拆为 100 私有+100 半私有，并加入提交/计算效率约束”；将 misconception 3 改为“不能把 2019 论文当作当前提交/效率协议的完整证据”而非否认私有集；重写自测 Q5 及 `:18` 学习目标；同步删除 `dynamic.md:72` 的错误判断。保留对 `arcagi2-2025` 的引用。

### 主要问题（major）

3. **[major] `src/content/handbook/eval/eval/benchmarks/holistic.md:13` — 开源 83 模型与单一闭源提供方数据份额的关系说反。**
   - 原文：“有的开源模型族 83 个模型加起来拿到的数据还不如一个闭源提供方”。来源（arXiv:2504.20879v2 摘要 + 本页 `:208`）：Google 19.2%、OpenAI 20.4%、83 个开源权重模型合计 29.7%；29.7% > 任一单一提供方（约 1.46×OpenAI、1.55×Google），但 < Google+OpenAI 合计 39.6%。
   - 修复：改写为“83 个开源权重模型合计仅约 29.7%，低于 Google 与 OpenAI 两家合计约 39.6%；按模型平均，开源模型份额约 0.36%，远低于单一闭源提供方”，并保持“27 个私有变体、选择性披露”的表述。

4. **[major] `src/content/handbook/eval/eval/benchmarks/reasoning.md:75,213` — 上下界方向错误。**
   - 原文 `:75` 把 `(855+30)/1,000=88.5%` 称为“真实正确率**上界**”；`:213` 写成“真实正确率**上界至少为** 88.5%”。已知 30 道未解析题正确时，88.5% 是下界（若剩余 20 道也全对，最高 90.5%）。
   - 修复：`:75` 改为“至少为 88.5%（若 50 道全对最高 90.5%）”；`:213` 改为“真实正确率下界至少为 88.5%”。并在该段明确“未解析题在计错口径下会形成下界”。

### 来源元数据与证据等级（8 项，均属 major）

以下 8 个来源在 `src/data/knowledge/sources.json` 中仍被记为 `arXiv preprint`/“预印本”，正文随之多处标成“预印本”。核验依据为 arXiv API 的 `journal_ref`/comment 与 OpenReview venue；建议按仓库既有惯例保留 `year` 为 arXiv 年、更新 `venue`/`note`，并把正文统一改为“会议/期刊名 + 同行评议 + (arXiv 年预印本)”。

5. **[major] S1 `helm-2022`**
   - `sources.json:6402` 当前：`year: 2022, venue: "arXiv preprint", note: "预印本；HELM..."`。
   - 核验：arXiv:2211.09110 `journal_ref` 为 “Published in Transactions on Machine Learning Research (TMLR), 2023”；OpenReview 为 “Accepted by TMLR”。应改 `venue: "TMLR 2023"`，note 改为“同行评议期刊（TMLR 2023；2022 arXiv 预印本）”，正文改“TMLR 2023，同行评议期刊（2022 预印本）”。
   - 正文位置：`theory.md:70`；`theory/construct.md:196,218`；`theory/metrics.md:251,278`；`theory/lifecycle.md:197,220`；`theory/scores.md:221,246`；`theory/repro.md:131,214,242`；`benchmarks/holistic.md:250,280`（另 `benchmarks.md:140` 提及 HELM 事实但无就近来源链接，可补 `source:helm-2022`）。

6. **[major] S2 `bigbench-2022`**
   - `sources.json:6188` 当前 venue `arXiv preprint`、note “预印本；BIG-bench...”。
   - 核验：arXiv:2206.04615 `journal_ref` 为 “Transactions on Machine Learning Research, May/2022”；OpenReview 为 “Accepted by TMLR”。应改 `venue: "TMLR 2022"`、note 更新为“同行评议期刊（TMLR 2022）；BIG-bench...”。
   - 正文位置：`benchmarks/knowledge.md:43,216,267`；`benchmarks/reasoning.md:47,281,311`。

7. **[major] S3 `gpqa-2023`**
   - `sources.json:15819` 当前 venue `arXiv preprint`、note “预印本（2023）；GPQA...”。
   - 核验：OpenReview note `Ti67584b98`，venueid `colmweb.org/COLM/2024/Conference`，venue “COLM”；即 COLM 2024 同行评议会议。应改 `venue: "COLM 2024"`、note “同行评议会议（COLM 2024；2023 arXiv 预印本）”。
   - 正文位置：`benchmarks.md:110,136`；`benchmarks/knowledge.md:45,60,237,269`。

8. **[major] S4 `livecodebench-2024`**
   - `sources.json:15863` 当前 venue `arXiv preprint`、note “预印本（2024）；LiveCodeBench...”。
   - 核验：OpenReview venue “ICLR 2025 Poster”，venueid `ICLR.cc/2025/Conference`。应改 `venue: "ICLR 2025"`、note “同行评议会议（ICLR 2025 Poster；2024 arXiv 预印本）”。
   - 正文位置：`benchmarks.md:138`；`benchmarks/code.md:60,288,318`。

9. **[major] S5 `faithbench-2024`**
   - `sources.json:16248` 当前 venue `arXiv preprint`、note “预印本（2024）；FaithBench...”。
   - 核验：OpenReview venue “NAACL (Short Papers) 2025”，venueid `dblp.org/conf/NAACL/2025`。应改 `venue: "NAACL 2025"`、note “同行评议会议（NAACL 2025 Short Papers；2024 arXiv 预印本）”。
   - 正文位置：`benchmarks.md:139`；`benchmarks/fact.md:103,300,323,355`。

10. **[major] S6 `leaderboard-illusion-2025`**
    - `sources.json:16050` 当前 venue `arXiv preprint`、note “预印本（2025）；Leaderboard Illusion...”。
    - 核验：OpenReview venue “NeurIPS 2025 Datasets and Benchmarks Track poster”，venueid `NeurIPS.cc/2025/Datasets_and_Benchmarks_Track`。应改 `venue: "NeurIPS 2025 Datasets and Benchmarks"`、note “同行评议会议（NeurIPS 2025 D&B Track poster；2025 arXiv 预印本）”。
    - 正文位置（27 处，全部需改）：`theory.md:72,88`；`theory/construct.md:194,220`；`theory/lifecycle.md:197,223`；`theory/repro.md:133,214,245`；`benchmarks.md:140`；`benchmarks/holistic.md:59,135,139,208,242,252,273,282`；`dynamic.md:74,99`；`dynamic/private.md:90,207,230`；`dynamic/limits.md:130,262,284`。

11. **[major] S7 `contamination-2023`**
    - `sources.json:4301` 当前 venue `arXiv preprint`、note “预印本；基准污染检测与影响分析”。
    - 核验：arXiv:2311.09783 comment “NAACL 2024 Version”；OpenReview venue “NAACL-HLT 2024”，venueid `dblp.org/conf/NAACL/2024`。应改 `venue: "NAACL 2024"`、note “同行评议会议（NAACL 2024；2023 arXiv 预印本）”。
    - 正文位置：`dynamic.md:72`；`dynamic/contamination.md:241,266`。

12. **[major] S8 `fairness-irt-2024`**
    - `sources.json:16083` 当前 venue `arXiv preprint`、note “预印本（2024）；用项目反应理论做公平性评估...”。
    - 核验：OpenReview venue “WWW 2025 Poster”，venueid `ACM.org/TheWebConf/2025/Conference`。应改 `venue: "WWW 2025"`、note “同行评议会议（WWW 2025 Poster；2024 arXiv 预印本）”。
    - 正文位置：`theory/metrics.md:156,253,282`；`dynamic.md:98`；`dynamic/live.md:126,219,229,252`。

### 建议修复的次要项（不阻断验收，但建议一并修）

13. `src/content/handbook/eval/eval/theory/construct.md:47,115` — 修正构念效度/表面效度的分类表述与“不同随机变量→不包含信息”的独立性假设（见 §2）。
14. `src/content/handbook/eval/eval/theory/metrics.md:142` — 修正 pass@k 大 n 极限/近似的表述（见 §2）。
15. `src/content/handbook/eval/eval/benchmarks/fact.md:227` — 将“约 1%”改为“0%（按整数报告值；未四舍五入基数下可能≤1%）”或删去（见 §2）。
16. `src/content/handbook/eval/eval/benchmarks/code.md:150,288` — 标注 LiveCodeBench 为 v2 口径（400 题），后续 arXiv 版本 >500 题（见 §2）。
17. `src/data/knowledge/domains/eval.json` — `ev.eval.benchmarks.code` 的 `sources` 未登记正文引用的 `swe-bench-2023` 与 `swe-rebench-2025`（后者也不在 `ev.eval.benchmarks` 主题 `sources` 中），而 `sources.json` 与正文均使用；建议补充，避免页面 `SourceList` 遗漏（尤其 `swe-rebench-2025`）。
18. `src/content/handbook/eval/eval/benchmarks.md:110,140` — MMLU 句改用 `source:mmlu-2020`（当前借 MMLU-Pro 说明 MMLU）；`:140` 的 HELM 句补 `source:helm-2022`；`benchmarks/holistic.md:143` “没有…也没有…”可改回与 BetterBench 原研究一致的“未做多次评估或未报告显著性/不确定性”（单项至少缺一）。（nit）

## 7. 亮点与总体判断

### 亮点
- 14 个单元的结构完整：每一页都实质具备问题动机、先修直觉、定义与假设、公式推导、伪代码/流程、逐项可复算的手算示例、对比表、误区/反例、前沿与开放问题、自测与参考答案要点、来源与边界；没有空泛的“未来可期”或占位句。
- 推导质量总体很高：pass@k 的无偏性证明与稳定乘积式、macro−micro 恒等式、Brier 的 Rel−Res+Unc 分解、衰减校正、McNemar/配对与非配对标准误、设计效应与有效样本量、Wilson 区间、ARIMA 无关的 IRT Fisher 信息量、锚题桥接、选择膨胀的次序统计量期望等均推导正确；绝大多数手算示例与文中数字一致到舍入。
- 证据分级意识强：在正文、表格、前沿与参考中反复区分预印本/会议/期刊/技术报告/官方文档；2026 年预印本（Benchleaking、Benchmarks as Software、EvalSafetyGap、Terminal-Bench）都附了“尚待同行评议/独立复现”的限定；没有把单篇预印本写成普适定律。
- 边界与反例扎实：例如“HLE 私有留出”“SWE-bench Verified 的 38.3%/61.1%/68.3%”“FaithBench 的难例富集导致 PPV 不能外推”“EvalSafetyGap 的评估—安全失效框架”等论证均与来源一致；ARC、MMLU-Pro、GPQA、HLE、FrontierMath、LiveCodeBench、SWE-Bench Pro、Terminal-Bench、BetterBench、Leaderboard Illusion 的规模与主要结论经核对无误。
- 主题页 SVG 清晰、合法且与正文知识树一致；三个主题页的导航、学习路线、学习成果与跨域边界均达到“综合导论”要求，不是单元摘要的简单堆叠。

### 总体判断
- **`ev.eval.theory`：Pass with fixes。** 所有公式、算例、门禁均通过；只需修正 3 项来源元数据/证据等级（HELM、Leaderboard Illusion、Fairness-IRT）及少量概念表述。无阻断项。
- **`ev.eval.benchmarks`：Fail（修复后复验）。** 有 1 个手算数值 blocker（`code.md:203`）与 `holistic.md:13` 的来源数据关系错误、`reasoning.md:75/213` 的上下界错误，以及 6 个来源证据等级错误（HELM、BIG-bench、GPQA、LiveCodeBench、FaithBench、Leaderboard Illusion）。这些都属于可定位、可机械修复的问题；修正后有望通过。
- **`ev.eval.dynamic`：Fail（修复后复验）。** 主要阻断是 `private.md`/`dynamic.md` 对 Chollet 2019 论文私有评估集设计的错误否认（需重写相关段落、误区、自测与覆盖说明），另有 3 个来源证据等级错误（Leaderboard Illusion、contamination-2023、Fairness-IRT）；其余推导与算例全部正确，修复后有望通过。
- 残余风险：本次对 2026 年新预印本只能依据 arXiv API/论文 HTML 核对元数据与内容，尚未有独立同行评议或第三方复现；`sources.json` 的 `verified` 日期不能替代长期复核。少数论文数字（如 MMLU-Pro 的提示敏感度、FrontierMath 的“数百道”、ARC 当前私有/半私有题量）随 arXiv 版本演进，建议主代理在更新来源元数据时同时固定所引用的 arXiv 版本号。

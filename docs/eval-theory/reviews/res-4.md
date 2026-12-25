# ev.res.automation 与 ev.res.integrity 独立复核报告

- 复核日期：2026-12-25
- 复核范围：`ev.res.automation`（主题页 `src/content/handbook/eval/res/automation.md` + `benchmarks` / `end2end` / `hypothesis` / `verification` / `governance` 5 单元）与 `ev.res.integrity`（主题页 `src/content/handbook/eval/res/integrity.md` + `leakage` / `qrp` / `misconduct` / `peerreview` 4 单元），共 11 个 Markdown 文件；对照 `src/data/knowledge/domains/eval.json` 的 keypoints/sources 与 `src/data/knowledge/sources.json` 的 year/venue/type/note。
- 复核方法：完整通读 11 个文件；运行 `node scripts/check-eval-topic.mjs <topic>` 与 `node scripts/eval-audit.mjs --write`；用 Python 逐项复算全部手算示例、Wilson 区间、κ/PPV、McNemar、BH、截断正态、Egger 与 trim-and-fill；逐条抽取 `source:` 链接并与 `sources.json` 比对；对本文引用到的 33 个 arXiv ID 抓取 `https://arxiv.org/abs/<id>` 的 `citation_title`/`citation_date`/comments/journal_ref 元数据，对 Virtual Lab、REFORMS 查 Crossref DOI 元数据，对 ICMJE、NeurIPS Ethics 官方页面做抽查（抓取日期均为 2026-12-25）。
- 统计：单元页 9 个，非空白字符 103,612，汉字 49,145；主题页 2 个，非空白字符 14,901，汉字 5,919；合计 11 文件，非空白字符 118,513，汉字 55,064。
- 严重度口径：blocker = 核心定义、公式、推导或核心手算结论与正文/自测矛盾，足以误导学习；major = 局部学术/统计错误、证据等级错误或实质覆盖缺口；minor = 单位/口径、小数值或表述精度问题；nit = 体例、交叉引用或措辞建议。

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| ev.res.automation | 主题页 + 5 单元 | Fail | 2 blocker（benchmarks pass@n 边界错误；verification rubric 叶平均错误）；2 major（verification 0.432 指代矛盾；漏记 20 次差值 13.3pp 应为 22.9pp）；minor：Wilson 端点、MLE-bench 证据注记、ICMJE 版本 |
| ev.res.automation.benchmarks | 单元 | Fail | blocker：`pass@n=c/n` 与 pass@k 公式矛盾；minor：MLE-bench 预印本标注与 arXiv comment “ICLR version” 待核 |
| ev.res.automation.end2end | 单元 | Pass with fixes | minor：70/100 的 Wilson 区间 `[0.606, 0.779]` 应为 `[0.604, 0.781]`；其余算例均复算通过 |
| ev.res.automation.hypothesis | 单元 | Pass | 未发现需修复的学术/数值问题；五维评估、多样性、Bayes、Wilson、τ、泄漏校正均可复算 |
| ev.res.automation.verification | 单元 | Fail | blocker：rubric 7 叶等权平均写成 4/7（应为 5/7），差值 9.5pp（应为 4.8pp）且大小关系写反；major：0.432 指代矛盾；漏记 20 次与 80% 差 13.3pp（应为 22.9pp） |
| ev.res.automation.governance | 单元 | Pass with fixes | minor：keypoint 2 的“人工修改比例”只覆盖“人工修改”字段，未给比例口径；nit：950 项抽检区间的 FPC、ICMJE 版本 |
| ev.res.integrity | 主题页 + 4 单元 | Pass with fixes | 0 blocker；major：contamination-2023 同行评议被写成预印本；泄漏章开篇 60.4%/41.8%/59.7% 无来源；peerreview “14 个百分点”分解错误；minor：ICMJE 版本、FPC 表述 |
| ev.res.integrity.leakage | 单元 | Pass with fixes | major：`contamination-2023` 为 NAACL 2024 同行评议，却两处写成预印本；major：开篇 60.4%/41.8%/59.7% 无来源且未标教学构造 |
| ev.res.integrity.qrp | 单元 | Pass | 未发现需修复问题；8 规格统计/BH、截断正态、Egger、trim-and-fill 均复算通过 |
| ev.res.integrity.misconduct | 单元 | Pass | 未发现需修复问题；存在性/支持性、PPV、Jaccard/包含度均复算通过 |
| ev.res.integrity.peerreview | 单元 | Pass with fixes | major：回应率下降“额外贡献约 14 个百分点”口径/数值错误（绝对差 16.5pp，相对乘 1.143）；intro 6.0/6.92 与算例 7.5/9.89 基线混用 |

## 2. 逐单元发现

### ev.res.automation.benchmarks 研究代理基准：ML 工程与科学发现

- [blocker] `src/content/handbook/eval/res/automation/benchmarks.md:84` — 原文：“边界：$k=n$ 时 $\widehat{\mathrm{pass}@n}=c/n$；$k=1$ 时 $\widehat{\mathrm{pass}@1}=c/n=\hat p$。” → 与同页 `:80-82` 的无偏估计量 $\widehat{\mathrm{pass}@k}=1-\binom{n-c}{k}/\binom{n}{k}$ 矛盾：当 $k=n$ 且 $c>0$ 时 $\binom{n-c}{n}=0$，估计值为 $1$；例如 $n=10,c=1$ 时公式给出 pass@10 = 1，而不是 0.1。$c/n$ 只是 $k=1$ 的结果。建议改为“$k=1$ 时 $\widehat{\mathrm{pass}@1}=c/n=\hat p$；$k=n$ 时 $\widehat{\mathrm{pass}@n}=\mathbf{1}[c>0]$（即全取 $n$ 次时至少一次成功）；一般 $k$ 单调非降趋于 1”，并检查 `:84` 后对“pass@k 单调上升”的文字解释，避免把 $k$ 变大后的选择机会与单次可靠性混为一谈。
- [minor] `src/content/handbook/eval/res/automation/benchmarks.md:241,277`（并在 `:210` 及 `src/content/handbook/eval/res/automation.md:72`） — 原文把 MLE-bench 标为“预印本，2024” → `https://arxiv.org/abs/2410.07095v6` 的 abs comment 为“ICLR version”（2026-12-25 抓取），说明存在 ICLR 会议版本；`sources.json` 仍记 `venue: arXiv preprint`、note“预印本（2024）”。建议主代理核对具体 ICLR 年份：若确认同行评议，更新 `sources.json` 与正文/表格证据类型；若年份未确认，至少写“预印本（2024；arXiv comment 标注 ICLR 版本）”，不要写成纯预印本。
- 其余核查：五元组、预算/pass@k 公式（除 $k=n$ 边界外）、尝试成本排名、污染混合账本、κ/PPV 与微/宏平均算例全部复算一致；`MLAgentBench`、`RE-Bench`、`MLGym`、`ScienceAgentBench`、`AstaBench` 的年份/会议/预印本标注与 `sources.json` 一致（ScienceAgentBench ICLR 2025、AstaBench ICLR 2026 已由 arXiv comment 核对）。

### ev.res.automation.end2end 端到端发现系统：从假设到实验闭环

- [minor] `src/content/handbook/eval/res/automation/end2end.md:193` — 原文：“若扩到 100 个且命中 70 个，区间约 $[0.606,\,0.779]$。” → 按同句 $z=1.96$ 的 Wilson 公式，$k=70,n=100$ 应为 $[0.604,\,0.781]$（中点 $0.6926$、半宽 $0.0885$）；同句 7/10 的 $[0.397,\,0.892]$ 复算一致。建议把 70/100 端点改为 $[0.604,\,0.781]$；“区间仍宽”的结论不变。
- [nit] `src/content/handbook/eval/res/automation/end2end.md:149` — 原文：“最弱环节直接使整链折半；绝对失败率最大的是 0.80 阶段（20 个百分点）” → 前句先列五阶段 0.80 的短板，再说新增 0.50 评审环节，读者容易把“最弱环节使整链折半”误指 0.80；建议明确“新增的 0.50 评审环节使整链再折半”。
- 其余核查：五阶段乘积 $0.52326$、加 0.50 后 $0.26163$、$0.9^5=0.59049$、20 相关分支 $k_{\mathrm{eff}}\approx4.17$、FWER/Bonferroni、队列积压 450/90 天与 950/190 天、成本 537.5 与 93.0%、湿实验 top-10 与总体命中率均复算一致；AI Scientist/v2、Co-Scientist（含 Nature 2026 版本备注）、Virtual Lab（Nature 2025-07-29，Crossref 核对）、PaperBench 的证据类型与 `sources.json` 一致。

### ev.res.automation.hypothesis 假设生成、想法评估与新颖性

未发现需修复问题。

- 复算：权重翻转 A/B（4.05 vs 3.80）、多样性 $(7,1,1,1)$ 与 $(3,3,2,2)$ 的 $C$、$N_{\mathrm{eff}}$、$1-C$、$(4,3,2,1)$ 对照、LR/后验概率（0.308、0.64、0.151）、62/100 Wilson 区间 $[0.522,0.709]$、Kendall τ=0.60、top-2 重合率 0.50、泄漏校正 0.50（敏感性 0.40–0.567）均与正文一致。
- 覆盖评价：五维（新颖性/可行性/可检验性/重要性/文献依据）、硬约束与 Pareto、文献检索支撑竞争假设与可证伪预测、NoveltyBench 多样性指标、LLM 自我偏好/表面/位置偏差、盲化随机多评审与评估集泄漏均有实质展开；与 `ev.res.method`、`ev.eval.generation`、`ev.eval.judge`、`ev.res.integrity.leakage` 的边界清楚，无跨单元段落重复。

### ev.res.automation.verification 验证、复现与科学可信度

- [blocker] `src/content/handbook/eval/res/automation/verification.md:143-150`（并 `:258` 自测 2 答案） — 原文：“核心结果 $w=0.5$（3 叶过 1）、方法复现 $w=0.3$（2 叶全过）、文档图表 $w=0.2$（2 叶全过）……7 叶等权仅 $4/7\approx0.571$（57.1%），两口径差约 9.5 个百分点……” → 已过叶子数为 $1+2+2=5$，总叶数 $3+2+2=7$，等权叶平均应为 $5/7\approx0.714$（71.4%），与加权 $0.667$ 的差为 $4.8$ 个百分点；并且等权叶平均高于加权，不是正文所写的低于加权。加权式 $0.5/3+0.3+0.2=0.667$ 正确，门槛结论（核心只过 1/3 → 不通过）仍成立，但 `:150` 与 `:258` 的数值、差值及相对关系均需改写。
- [major] `src/content/handbook/eval/res/automation/verification.md:139` — 原文：“前三层 $(0.99,0.95,0.95)$、L4 为 $0.50$ 时整链约 $0.447$；L4 升到 $0.80$、其余不变则为 $0.432$。” → 按前句“其余不变”计算 $0.99\times0.95\times0.95\times0.80=0.71478\approx0.715$，不是 $0.432$；$0.432$ 恰为算例一前三层 $0.90\times0.80\times0.75$ 再乘 $0.80$ 的结果。建议改为“若沿用算例一前三层 $0.90/0.80/0.75$ 且 L4 升到 $0.80$，则 $0.432$”；若指前三层 $0.99/0.95/0.95$，则改为 $0.715$。
- [major] `src/content/handbook/eval/res/automation/verification.md:204` — 原文：“漏记 20 次则 $40/70\approx0.571$（57.1%）；与原 80% 差 13.3 个百分点，全来自分母。” → $80\%-57.1\%=22.9$ 个百分点；$13.3$ 个百分点是漏记 10 次时 $80\%-66.7\%$ 的结果。建议改为“漏记 20 次时比原 80% 低 22.9 个百分点（漏记 10 次时低 13.3 个百分点），差异全来自分母”。
- 其余核查：四层链 $0.9\times0.8\times0.75\times0.6=0.324$、$0.99\times0.95\times0.95\times0.5\approx0.447$、覆盖率 $Q=0.50$ 与高估 $0.30$、验证器四格 TP=18/FN=2/FP=27/TN=153、PPV=0.40/NPV≈0.987/准确率 0.855、所需特异度 0.975、McNemar $\chi^2=4.00$（$p\approx0.0455$）、校正 3.0625（$p\approx0.080$）、精确 $p\approx0.0768$ 均复算一致；`REPRO-Bench`（ACL 2025 Findings）、`IntegrityBench`（NeurIPS 2026 Main）、`REFORMS`（Science Advances 2024）等来源标注与 `sources.json` 一致。
- 覆盖评价：L1–L4、rubric 覆盖/门槛、验证器校准、证据链与反例均齐备；与 `ev.res.repro`、`ev.res.integrity` 的边界清楚，无整段重复。

### ev.res.automation.governance 人类监督、披露与责任

- [minor] `src/content/handbook/eval/res/automation/governance.md:18,49,226,274` — 对照 `eval.json` 的 keypoint 2“披露 AI 使用范围、模型/工具版本、提示与人工修改**比例**”，正文只把“人工修改”列为披露字段，没有给出比例/幅度的可计算口径（如改写字数/段落占比、AI 草稿与人工终稿差异），披露向量中的 $d_{\mathrm{edit}}$ 也未定义度量。建议在披露字段定义、算例四或自测中补“人工修改比例”的口径与示例。
- [nit] `src/content/handbook/eval/res/automation/governance.md:161,253` — 原文：“整批 950 项预计遗漏 28.5，区间约 $[9.7,80.3]$（无放回乘 FPC $\sqrt{850/949}\approx0.946$）。” → 该区间是 $950\times$ 未校正 Wilson 区间 $[0.01025,0.08452]$ 的结果；若实际应用 FPC 应约为 $[9.2,76.0]$。建议明确“此处未乘 FPC；若按无放回 FPC 应乘 0.946 得约 [9.2,76.0]”。
- [minor] `src/content/handbook/eval/res/automation/governance.md:237,271`（另见 `misconduct.md:95,205,241`、`automation.md:72`） — 正文统一写“ICMJE 2024”；`https://www.icmje.org/recommendations/` 页面当前显示“Updated January 2026”（2026-12-25 抓取），`sources.json` 的 `year` 仍为 2024。建议主代理确认本稿引用的是 2024 版还是 2026-01 更新版，并同步 `sources.json` 与正文日期。
- 其余核查：监督容量 1200/15=80、覆盖率 20%、全覆 100 小时/2.5 名全职、30 秒点击 3.3 小时、3/100 Wilson $[0.0103,0.0845]$、零失败 $n\approx299/149/59$、$q_{\mathrm{upper}}\approx2.95\%$、18/180 Wilson $[0.0642,0.1525]$、两层联合灵敏度 0.98/FPR 0.235/TP 29.4/FP 227.95/精准率 11.4% 均复算一致；高风险领域、生命周期、禁止 LLM 替代外部评审等论述完整，特别是对提示注入、隐私与自评偏差的边界讲得清楚。

### ev.res.integrity.leakage 数据泄漏、基准污染与检测

- [major] `src/content/handbook/eval/res/integrity/leakage.md:231,265` — 原文：“Xu 等（[基准污染检测](source:contamination-2023)，预印本，2023）…”及参考列表“（预印本，2023）” → `sources.json` 的 `contamination-2023` 记录为 `venue: NAACL 2024`、`note: 同行评议（NAACL 2024；arXiv 2023）…`；arXiv:2311.09783 abs comment 为“NAACL 2024 Version”（2026-12-25 抓取）。这是把同行评议会议论文误写成预印本。建议两处均改为“同行评议会议，NAACL 2024（arXiv 2023）”，并相应调整“期刊/会议论文与预印本的证据强度不同”段落的归类说明。
- [major] `src/content/handbook/eval/res/integrity/leakage.md:13`（并被 `src/content/handbook/eval/res/integrity.md:12` 复用 60.4%） — 原文：“两份论文在同一医疗风险数据上都报告 60.4% 的准确率……甲降到 41.8%，乙只降到 59.7%。” → 这些精确百分比没有 `source:` 链接，也未标“教学构造”；对 `https://arxiv.org/html/2207.07048`（`kapoor-2023-leakage`，arXiv 2022）全文检索不到 60.4、41.8、59.7 或 readmission 相关段落，末尾提到 Kapoor 与 Narayanan 只是为“泄漏分类”提供框架，不能支撑该具体医疗案例数字。按 content-brief“论文数字必须可回溯、手算示例须标注教学构造”的要求，建议：①若能定位原始医疗泄漏研究，补 `source:<id>` 及数据/划分/特征口径；②否则明确改成“以下为教学构造示例（非真实论文结果）”，并同步 `integrity.md:12` 的开头表述。
- 其余核查：混合账本（0.705、Δ=0.105、敏感性 57.9%–66.4%）、二项标准误 0.0228 与正态区间、检测器 PPV 45.7%/13.9%/80.8%、canary 12/100 Wilson $[0.070,0.198]$ 均复算一致；`REFORMS`、`LiveBench`、`BenchLeaking` 等来源标注与 `sources.json` 一致（LiveBench ICLR 2025 Spotlight 已由 arXiv comment 核对）。

### ev.res.integrity.qrp 可疑研究实践、选择性报告与发表偏倚

未发现需修复问题。

- 复算：8 个规格的中位数 0.335、Q1 0.30、Q3 0.375、IQR 0.075、3/8 显著与 BH 全不拒绝、截断正态期望 0.406（膨胀 103%）/功效 0.639、$\theta=0.10$ 时 0.306/0.259、Egger 回归 $\hat\beta_1=0.0747$、$\hat\beta_0=2.592$、残差平方和 2.006、SE 1.011、t=2.56（df=3，临界 3.182）、trim-and-fill 的 0.406→0.338→0.270 均与正文一致。
- 覆盖评价：HARKing/p-hacking/选择性报告/文件抽屉/发表偏倚的层次区分、多宇宙/规格曲线、BH 与独立性/PRDS 条件、Egger 与 trim-and-fill 的异质性局限、预注册/注册报告与探索/确认分离均实质覆盖；与 `ev.res.stats`、`ev.res.literature.synthesis` 边界清楚。

### ev.res.integrity.misconduct 论文工厂、引用幻觉与撤稿

未发现需修复问题。

- 复算：20 条引用的 $p_E=0.90$、$p_S=0.75$、$p_U=0.10$、$p_M=0.15$、可解析支持率 15/18≈83.3%，人工补齐后 16/20、3/20、1/20；检测器 PPV 47.6%/90.9%/15.4%，Sp≥99.77%；Jaccard 150/300=0.50 与包含度 150/210≈0.714 均与正文一致。
- 覆盖评价：论文工厂/引用幻觉/引用错配/图像复用/署名买卖/撤稿与关注声明的区分、存在性—支持性两级核验、未解析不直接判假、AI 辅助写作与伪造证据边界、IntegrityBench 独立诚信维度均有实质论述；来源类型（三篇 2026 预印本、IntegrityBench NeurIPS 2026 Main、ICMJE 标准）与 `sources.json` 一致。

### ev.res.integrity.peerreview 同行评审危机与 LLM 辅助审稿

- [major] `src/content/handbook/eval/res/integrity/peerreview.md:149`（并 `:241` 自测 1 要点） — 原文：“增长 $9.89/7.5\approx1.32$，约 32%。只看名义池子会以为负担只增 $1.2/1.04-1\approx15.4\%$；回应率下降额外贡献约 14 个百分点。” → $L_0=7.5$、$L_1=9.890$，实际增长 $31.9\%$；只看投稿与池子的名义增长 $15.4\%$，两者绝对差 $16.5$ 个百分点；回应率因子 $0.8/0.7=1.143$ 是相对乘法 $+14.3\%$，不是“14 个百分点”。建议改为“回应率下降使负担相对再乘 1.143（+14.3%），比只看投稿/池子的 15.4% 多出 16.5 个百分点”，并同步自测答案。另 `:13` 先写 6.0→6.92（忽略回应率），再写“叠加回应率到约 9.9”，与算例一实际基期 7.5 的基线不同，建议注明“6.0/6.92 为忽略回应率的名义口径；含 80% 基期回应率时基期为 7.5、本期为 9.89”。
- 其余核查：算例二 $p_o=0.85$、$p_e=0.65$、$\kappa\approx0.571$、敏感度 0.75、特异度 0.875、PPV 0.60、NPV≈0.933、5% 接收率时 PPV≈0.24；算例三人类—人类 $\kappa\approx0.429$；算例四 $n\ge246$、$\pm2.5$pp 时 $n\ge984$、100 篇标准误 0.04（±7.8pp）均复算一致。
- 覆盖评价：评审负荷/回应率、单盲/双盲/开放评审机制偏差、LLM 辅助评审的可用任务与高风险边界、保密/提示注入/评分偏差/自我偏好/幻觉/反向偏见、人类评审作含噪参照的评估设计、披露与责任均有实质展开；与 `ev.res.ethics.review`、`ev.eval.human` 的边界清楚。

## 3. 主题页发现

### `src/content/handbook/eval/res/automation.md`

- frontmatter：`uid=ev.res.automation`、`kind=topic`、标题、`reviewed="2026-12-25"`、`status=published` 与 `eval.json` 一致；无 H1、无占位语；正文 9,901 非空白字符、3,951 汉字，在主题页 3,000–5,000 非空白字符目标内。
- 图示与结构：SVG 为合法内联结构，`viewBox="0 0 760 214"`，`role="img"`、`aria-labelledby` 指向存在的 `<title id="automation-map-title">` / `<desc id="automation-map-desc">`，五个单元矩形与箭头均在画布内；`<figcaption>` 为纯文本，图示与正文五单元分工一致。
- 导航与边界：表格和阅读顺序均链接全部 5 个单元；知识树、先修（method/experiment/repro）、跨域关联、技术演进三波、岗位路线、学习路线 A/B/C、可观察成果、研究前沿与开放问题、检查方式齐全；47 个站内链接与 14 个来源链接均可解析，未发现重复单元摘要拼接或矛盾。
- 问题：与 `benchmarks.md` 共用的 MLE-bench 证据标注（`automation.md:72` 写“预印本，2024”，但 arXiv comment 标注 ICLR 版本）见 §2 与 §6；ICMJE 年份版本问题见 §2/§6；另 `automation.md:72` 将 AstaBench（ICLR 2026）放在“2023–2025”第一波，属轻微时间边界 nit，可在编辑时顺手改为“2023–2026”。

### `src/content/handbook/eval/res/integrity.md`

- frontmatter：`uid=ev.res.integrity`、`kind=topic`、标题、`reviewed="2026-12-25"`、`status=published` 与 `eval.json` 一致；无 H1、无占位语；正文 5,000 非空白字符、1,968 汉字，正好落在主题页 3,000–5,000 非空白字符目标上界（未超限，但后续增补需注意 5,000 字符上限）。
- 图示与结构：SVG `viewBox="0 0 720 46"`、`role="img"`、`aria-labelledby` 指向存在的 `<title id="im-title">` / `<desc id="im-desc">`，四个单元矩形与反馈虚线均在画布内；`<figcaption>` 为纯文本；图示“测量—分析—产出—把关”与四单元分工一致。
- 导航与边界：表格与阅读顺序链接全部 4 个单元；知识树、主线位置、先修/关联/岗位路线、学习路线 A/B/C、可观察成果、前沿与开放问题、检查方式齐全；28 个站内链接与 11 个来源链接均可解析，无重复段落。
- 问题：`integrity.md:12` 开头复用了 `leakage.md:13` 的“60.4%”具体案例，同样缺少来源或教学构造标注（见 §2 `leakage` major 与 §6 M4），修复时需同步；其余导航、SVG、链接与来源标注正常。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| ev.res.automation.benchmarks | 无（5 项均有实质覆盖） | 无；五元组/推导/伪代码/手算/对照表/误区/前沿/自测/来源齐全（手算 pass@n 边界有误，见 §2） | 与 `ev.eval.agent`、`agt.harness.research`、`ev.res.repro` 边界清楚；正文额外引用 `evalsafetygap-2026` 已在 `sources.json`，但不在该单元 `eval.json.sources` 数组（数据对齐 nit，非阻断） |
| ev.res.automation.end2end | 无 | 无；闭环定义、乘积/相关分支/FWER/队列/成本推导、算例、误区与来源齐全 | 与 benchmarks/verification/governance、`ev.res.method`/`ev.res.experiment` 分工清楚；无重复 |
| ev.res.automation.hypothesis | 无 | 无；五维、文献驱动、多样性、LLM 偏差、盲化评审与泄漏审计齐全 | 与 `ev.res.method`、`ev.eval.generation`、`ev.eval.judge` 边界明确；无越界 |
| ev.res.automation.verification | 无 | 无；L1–L4、rubric/覆盖、混淆矩阵、McNemar、失败漏记、证据链俱全（算例数值错误见 §2） | 与 `ev.res.repro`、`ev.res.integrity`、`ev.res.artifact` 边界清楚；无重复段落 |
| ev.res.automation.governance | keypoint 2 的“人工修改比例”仅覆盖为“人工修改”字段，未给比例口径（minor） | 无重大缺失；监督决策点、披露向量、注入/隐私/COI、分层审查、生命周期完整 | 与 `ev.res.ethics`、`ev.res.integrity.peerreview`、`ev.safe.governance` 边界清楚；链接均有效 |
| ev.res.integrity.leakage | 无 | 无重大缺失；五类泄漏、检测证据链、再分析、LLM 暴露路径、误区与来源齐全（intro 60.4 数字无来源、来源证据类型见 §2） | 与 `ev.eval.theory.lifecycle`、`ev.eval.dynamic`、`ev.res.repro`、`ev.res.integrity.qrp` 边界清楚 |
| ev.res.integrity.qrp | 无 | 无；QRP 类型、多宇宙、BH/截断正态、Egger/trim-and-fill、预注册/全运行报告与自测齐全 | 统计数学委托 `ev.res.stats`，系统综述委托 `ev.res.literature.synthesis`，边界清楚 |
| ev.res.integrity.misconduct | 无 | 无；论文工厂、引用幻觉/错配、引用核验、撤稿链、AI 辅助与伪造边界、IntegrityBench 维度齐全 | 与 `ev.res.ethics.review`、`ev.res.literature.read`、`ev.res.automation` 边界明确 |
| ev.res.integrity.peerreview | 无 | 无；负荷、模式偏差、LLM 边际、偏差/注入/保密、含噪人类参照评估、披露治理齐全（负荷分解数值错误见 §2） | 与 `ev.eval.human`、`ev.eval.judge`、`ev.res.ethics.review`、`ev.res.automation.governance` 边界清楚；无重复 |

## 5. 门禁输出

### `node scripts/check-eval-topic.mjs ev.res.automation`

- `count: 0`，`problems: []`；共 6 个文件（主题页 + 5 单元）。
- 统计：主题页 chars=9,901、cjk=3,951；5 单元 chars=57,651、cjk=25,788（benchmarks 11,498/5,240；end2end 11,577/5,329；hypothesis 11,586/5,523；verification 11,668/4,674；governance 11,322/5,022）；各单元 formulas≥96、tables≥13、codeBlocks=1、sourceLinks≥10、internalLinks≥13，单元 problems 均为 `[]`。

### `node scripts/check-eval-topic.mjs ev.res.integrity`

- `count: 0`，`problems: []`；共 5 个文件（主题页 + 4 单元）。
- 统计：主题页 chars=5,000、cjk=1,968；4 单元 chars=45,961、cjk=23,357（leakage 11,496/5,536；qrp 11,486/5,144；misconduct 11,485/6,435；peerreview 11,494/6,242）；各单元 formulas≥94、tables≥17、codeBlocks=1、sourceLinks≥11、internalLinks≥11，单元 problems 均为 `[]`。

### `node scripts/eval-audit.mjs --write`

- 全局汇总：`expected: 193`、`present: 193`、`units: 155`、`issues: 0`、`warnings: 0`；结构完整性 `missing: 0`、`domainComplete: true`、`branchesComplete: true`、`topicsComplete: true`、`unitsComplete: true`；`duplicates` 为空。
- 过滤 `ev.res.automation` 与 `ev.res.integrity`（含全部 9 单元）后：issues=0、warnings=0、重复 shingle 对=0；两主题没有未解析站内/来源链接、没有 H1/标题公式、没有占位语、没有 28 字符段落重复。
- 说明：`--write` 写入的 `output/eval-audit.json` 是脚本要求的校验产物（已被 `.gitignore` 忽略）；本复核未改动任何正文、数据或脚本。

## 6. 必须由主代理修复的清单

### Blocker（2 项）

| 编号 | 位置 | 问题与原文 | 核验依据与建议修复 |
| --- | --- | --- | --- |
| B1 | `src/content/handbook/eval/res/automation/benchmarks.md:84` | “边界：$k=n$ 时 $\widehat{\mathrm{pass}@n}=c/n$；$k=1$ 时 $\widehat{\mathrm{pass}@1}=c/n=\hat p$。” | 与 `:80-82` 公式 $1-\binom{n-c}{k}/\binom{n}{k}$ 矛盾：$k=n,c>0$ 时为 1，不是 $c/n$；$n=10,c=1$ 时 pass@10=1 而非 0.1。改为“$k=1$ 时 pass@1=c/n；$k=n$ 时 pass@n=1[c>0]（$c=0$ 为 0）”，并修正后续单调性解释。 |
| B2 | `src/content/handbook/eval/res/automation/verification.md:143-150`（并 `:258`） | 核心 3 叶过 1、方法 2 叶全过、文档 2 叶全过；“7 叶等权仅 $4/7\approx0.571$，两口径差约 9.5 个百分点” | 已过叶数 $1+2+2=5$，等权叶平均 $5/7\approx0.714$，与加权 $0.667$ 差 $4.8$ 个百分点且叶平均高于加权。改为 $5/7\approx0.714$、差值约 4.8 个百分点，并同步自测 2 答案；加权式与硬门槛结论不变。 |

### Major（5 项）

| 编号 | 位置 | 问题与原文 | 核验依据与建议修复 |
| --- | --- | --- | --- |
| M1 | `src/content/handbook/eval/res/automation/verification.md:139` | “前三层 $(0.99,0.95,0.95)$、L4 为 $0.50$ 时整链约 $0.447$；L4 升到 $0.80$、其余不变则为 $0.432$。” | 按“其余不变” $0.99\times0.95\times0.95\times0.80=0.715$；$0.432$ 对应算例一前三层 $0.90\times0.80\times0.75\times0.80$。明确指代：若沿用算例一前三层则 $0.432$，若前三层为 $0.99/0.95/0.95$ 则 $0.715$。 |
| M2 | `src/content/handbook/eval/res/automation/verification.md:204` | “漏记 20 次则 $40/70\approx0.571$（57.1%）；与原 80% 差 13.3 个百分点，全来自分母。” | $80\%-57.1\%=22.9$ 个百分点；13.3pp 是漏记 10 次（80%−66.7%）的结果。改为“漏记 20 次低 22.9 个百分点（漏记 10 次低 13.3 个百分点）”。 |
| M3 | `src/content/handbook/eval/res/integrity/leakage.md:231,265` | `contamination-2023` 写作“预印本，2023” | `sources.json` 记录 venue `NAACL 2024`、note“同行评议（NAACL 2024；arXiv 2023）”；arXiv:2311.09783 comment “NAACL 2024 Version”。改为“同行评议会议，NAACL 2024（arXiv 2023）”，并同步参考列表和同段“期刊/会议论文与预印本”的归类。 |
| M4 | `src/content/handbook/eval/res/integrity/leakage.md:13` 与 `src/content/handbook/eval/res/integrity.md:12` | 60.4% 准确率、去重/重建后甲 41.8%、乙 59.7% 的具体医疗案例无来源 | 全文检索 `arxiv.org/html/2207.07048`（Kapoor & Narayanan）无 60.4/41.8/59.7/readmission 数据；无 `source:` 指向原始研究，也未标教学构造。补原始来源与口径，或改为明确的“教学构造示例”并同步主题页。 |
| M5 | `src/content/handbook/eval/res/integrity/peerreview.md:149,241`（并 `:13`） | “回应率下降额外贡献约 14 个百分点” | 实际增长 31.9%、名义增长 15.4%，绝对差 16.5pp；$0.8/0.7=1.143$ 是相对 +14.3%，不是 14 个百分点。改为“相对再乘 1.143（+14.3%），绝对多 16.5 个百分点”；并注明 6.0/6.92 是忽略回应率名义口径，含 80% 基期时 7.5→9.89。 |

### Minor / Nit（建议修复，不阻断验收）

| 编号 | 位置 | 问题与建议 |
| --- | --- | --- |
| m1 | `src/content/handbook/eval/res/automation/end2end.md:193` | 70/100 且 $z=1.96$ 的 Wilson 区间应为 $[0.604,0.781]$，正文写 $[0.606,0.779]$；改端点，结论不变。 |
| m2 | `src/content/handbook/eval/res/automation/governance.md:18,49,226,274` | 补 keypoint 2 的“人工修改比例”口径/示例；现仅把“人工修改”作为字段列出。 |
| m3 | `src/content/handbook/eval/res/automation/benchmarks.md:210,241,277` 与 `automation.md:72` | MLE-bench（arXiv:2410.07095v6）abs comment 为“ICLR version”，正文与 `sources.json` 仍写预印本；核对 ICLR 年份后更新证据类型，或注记“arXiv comment 标注 ICLR 版本”。 |
| m4 | `src/content/handbook/eval/res/automation/governance.md:237,271`、`integrity/misconduct.md:95,205,241`、`automation.md:72` | ICMJE 官网当前显示“Updated January 2026”，正文与 `sources.json` 写 2024；确认引用版本并同步日期/来源元数据。 |
| m5 | `src/content/handbook/eval/res/automation/governance.md:161,253` | [9.7,80.3] 为未乘 FPC 的区间；若按括号内 FPC≈0.946 应用应约 [9.2,76.0]，建议写清是否已应用。 |
| m6 | `src/content/handbook/eval/res/automation/end2end.md:149` | “最弱环节直接使整链折半”易与前面 0.80 短板混淆；改为“新增的 0.50 评审环节使整链再折半”。 |
| m7 | `src/content/handbook/eval/res/automation.md:72` | “第一波 2023–2025”包含 AstaBench（ICLR 2026）；编辑时改为“2023–2026”或注明会议年份。 |
| m8 | `src/content/handbook/eval/res/automation/benchmarks.md:243`（数据对齐） | 正文引用了 `evalsafetygap-2026`，但该单元 `eval.json.sources` 未列；如要求数据—正文完全同步可由主代理补入数据（非内容缺陷）。 |

## 7. 亮点与总体判断

**ev.res.automation（当前 Fail，修复 B1/B2、M1/M2 与 minor 后建议复验通过）**

- 框架完整、可学习性强：benchmarks 把“任务—环境—评分器—预算—人工基线”五元结构、预算混淆、污染混合与 κ/PPV 讲成了可测量对象；end2end 用串联乘积、相关分支 $k_{\mathrm{eff}}$、FWER 与验证积压/成本把“能产论文”与“可靠发现”分开；hypothesis 以五维向量、硬约束、Pareto 与多样性/新颖性分离避免“创意分”误导；verification 的 L1–L4、rubric 覆盖/门槛、混淆矩阵与 McNemar 形成完整证据链；governance 的监督容量、零失败样本、分层审查与披露向量均是可执行设计。
- 数值质量总体较高：除 B1/B2 与 M1/M2 外，pass@k、预算翻转、污染分解、κ/PPV、相关分支、FWER、队列、成本、多样性、Bayes、Wilson、τ、四层联合、验证器 PPV、McNemar、零失败、披露门槛、分层灵敏度等几十处算例均与独立 Python 复算一致。
- 学术审慎：明确区分预印本/同行会议/期刊/专家报告/标准，反复标注配置、预算、污染与独立性前提；对湿实验、自动评审、LLM 自评偏差、高风险实验边界有具体失效条件；没有把单次成功或论文数量写成通用科学能力。
- 主要风险是 benchmark 核心定义与 verification 两个手算示例的数值错误：这些错误不改变章节主要结论，但会直接误导学习者复算与对 pass@k/叶平均的理解，必须在验收前修复。`mle-bench` 的 ICLR 版本、ICMJE 版本年份属于来源元数据同步项，建议主代理一并处理。

**ev.res.integrity（当前 Pass with fixes，修复 M3/M4/M5 后建议验收通过）**

- 结构清楚：leakage → qrp → misconduct → peerreview 形成“测量—分析—产出—把关”的完整证据链；qrp 的多宇宙/规格曲线与 Egger/trim-and-fill、leakage 的混合账本与检测器 PPV、misconduct 的存在性/支持性与 PPV、peerreview 的负荷/κ/PPV/样本量都有完整推导与手算，且大多数算例已复算无误。
- 概念边界与反例质量高：明确“泄漏不等于作弊”“未检索到不等于伪造”“Egger 不显著不等于无偏”“人类评审不是金标准”“一致率高不等于效度高”“AI 辅助不等于伪造证据”等关键区分；对低流行率下的 PPV、异质性/小样本对 Egger/trim-and-fill 的破坏、提示注入与保密风险的说明具体且可操作。
- 需要修复的主要是来源与局部数值：`contamination-2023` 的同行评议身份被误写成预印本（M3），泄漏章开篇的 60.4%/41.8%/59.7% 具体医疗案例无来源（M4），peerreview 对回应率贡献的百分比/百分点分解错误（M5）；修复后不影响主题整体教学质量。
- 残余风险：本复核对 arXiv 来源主要核对了 abs 元数据与 comments，对 2026 年预印本的具体实验数字/结论只做元数据级核验；`integritybench-2026`、`evaluation-power-2026` 等未来日期预印本的全文结论仍需主代理在引用处结合摘要/正文再确认；`ICMJE` 官网当前版本为“Updated January 2026”，若更新来源年份需同步全站相关引用。

**总体建议**：`ev.res.automation` 在修复 2 个 blocker 与 2 个 major 之后复验；`ev.res.integrity` 在修复 3 个 major 之后通过。本轮未发现伪造来源或整段复制问题，门禁 `check-eval-topic` 两主题 count=0，`eval-audit` filtered issues/warnings/duplicates 均为 0；上述问题均已在正文中给出可核对的文件、行号、算式与修复建议。

# 评估、安全与研究（ev.res.experiment / ev.res.stats / ev.res.repro）独立复核报告

- 复核日期：2026-12-25
- 复核范围：`ev.res.experiment`（主题页 + control / confound / ablation / baseline / causal 5 单元）、`ev.res.stats`（主题页 + estimate / test / effect / multiple / variance 5 单元）、`ev.res.repro`（主题页 + determinism / config / tracking / crisis / audit 5 单元），共 18 个页面（3 主题 + 15 单元）
- 复核方法：完整通读 18 页；运行 `node scripts/check-eval-topic.mjs <topic>` 与 `node scripts/eval-audit.mjs --write`；用 Node/Python 逐项复算关键公式、手算示例与自测答案；对照 `src/data/knowledge/sources.json` 核验来源年份/会议/类型，并用 arXiv API 摘要、Nature 调查报道、NeurIPS checklist、SGLang 团队博客、Power Hungry 论文 HTML 与本地 SHA-256 计算抽查关键事实
- 统计：主题页 3 个、单元页 15 个；非空白字符约 314,264（单元 288,571 + 主题 25,693）；汉字约 157,122（单元 146,516 + 主题 10,606）。分主题：experiment 92,623 字符 / 52,064 汉字；stats 119,678 / 56,697；repro 101,963 / 48,361

## 1. 结论总表

| 主题 | 单元 | 结论 | 主要问题 |
| --- | --- | --- | --- |
| `ev.res.experiment` | 5 | Pass with fixes | 2 blocker（control 无偏性推导首行等式不成立；causal DiD 标准误推导中间算术错误）；3 minor（causal 残留英文词、baseline “上界”措辞、5 单元缺独立“先修与直觉”块） |
| `ev.res.stats` | 5 | Pass with fixes | 3 major（effect 配对/独立非中心参数等价关系错误；effect 自测事后功效数值错误；variance 失败边界公式缺括号）；5 minor（test Wilcoxon 功效说法、test 残留问号、multiple FWER/FDR 措辞、multiple E[max] 1.865 vs 1.867、effect 标准化示例 p 值说明不严谨） |
| `ev.res.repro` | 5 | Pass with fixes | 1 blocker（determinism float32 反结合律算例第二式错误，应等于 0 而非 1）；7 minor（SGLang 唯一输出范围口径、8 次运行半宽 √2 表述、config 引文拼写、config 玩具清单哈希不可复算、crisis Wilson 项系数与省略号、crisis/tracking 运行时长口径、audit 自测 2×4 笔误） |

## 2. 逐单元发现

### ev.res.experiment.control 自变量、因变量与对照设计

- [blocker] `src/content/handbook/eval/res/experiment/control.md:66-69` — 原文“$\mathbb{E}[\bar Y_T]=\frac{1}{N_T}\sum_{i=1}^{N}\mathbb{E}\left[T_iY_i(1)+(1-T_i)Y_i(0)\right]=\frac{1}{N_T}\sum_{i=1}^{N}\frac{N_T}{N}\mathbb{E}[Y_i(1)]=\frac{1}{N}\sum_{i=1}^{N}\mathbb{E}[Y_i(1)]$” → 第一行求和项包含了 $T_i=0$ 的对照观测 $(1-T_i)Y_i(0)$，而分母为处理组人数 $N_T$；这既不是 $\bar Y_T=\frac1{N_T}\sum_iT_iY_i$ 的期望，也与第二行把对照项直接丢掉不自洽（按第一行展开会多出 $\frac{N-N_T}{NN_T}\sum_iE[Y_i(0)]$）。→ 建议改为 $\mathbb{E}[\bar Y_T]=\frac{1}{N_T}\sum_i\mathbb{E}[T_iY_i(1)]$（或先写 $\bar Y_T=\frac1{N_T}\sum_iT_iY_i$、$T_iY_i=T_iY_i(1)$），再得到 $\frac1N\sum_iE[Y_i(1)]$；结果与后文结论不变。
- 其余复算与推导通过：配对差值方差 $\sigma_D=0.28$、配对/不配对功效 57.3%/22.7%、样本量 171 对与每组 535（向上取整）、分层 10.0→4.2 个百分点、整群 DEFF 10.95 与有效题量 73.1、精确随机化 $p=2/70$ 与 $2/256$ 均一致。对照四分类、A1–A5 假设与设计伪代码结构完整。

### ev.res.experiment.confound 混杂变量与计算预算匹配

- 未发现需修复问题。实质评价：遗漏变量偏差代数 $\beta+\gamma\delta$、协方差调整 $1-\rho^2$ 与对撞变量 $S=X+U$ 反例推导正确；7.4→5.0 个百分点、1.5/2/4 倍算力 nats 与 4/40 组搜索概率（18.5%/87.1%）逐项复算一致；isoFLOPs/等数据/等推理/等调参的边界、调参公平流程与 DAG 最小回顾均实质覆盖，并明确区分了 EvalSafetyGap 的“评估—安全失败例证”与混杂理论证据。

### ev.res.experiment.ablation 消融、因子设计与归因

- 未发现需修复问题。实质评价：移除/替换/打乱/负对照的操作语义与估计目标区分清楚；2×2 效应编码、主效应 5.5/3.5、交互 3.0、SE 4.5/9.0、每格 526/7065 与四格 2104/28260、正态近似功效 23%/5% 均复算一致；$2^{3-1}$ 与 $2^{4-1}$ 的别名关系正确；打乱标签 $z\approx5.52$、9 变体 Bonferroni/Holm/BH（仅第 1 个拒绝）与 $37.0\%/51.2\%$ 均正确。对“因子设计在可承受运行数与交互假设下更高效”的表述已按调研意见修正，未写成无条件优势。

### ev.res.experiment.baseline 基线公平性、提示敏感性与内外效度

- [minor] `src/content/handbook/eval/res/experiment/baseline.md:100` — 原文“在独立同分布假设下，若单次正确概率为 $p$，$k$ 次中至少一次正确的上界为 $1-(1-p)^k$” → 独立同分布时该式是精确值；作为“上界”只在多次采样呈正相关（如 $P(\text{至少一次})\le1-(1-p)^k$ 的正相关/可交换情形）成立；下一句“错误高度相关，实际通常远低于该上界”正是后一口径。→ 建议改为“独立时为 $1-(1-p)^k$；正相关重复采样下实际通常低于该上界”。
- 其余复算通过：4 提示×3 种子方差分解（$MS_B=20$、$MS_W=1$、$\sigma_p^2=6.333$、ICC 0.864、SE 1.291 vs 0.289、$t_3=3.182$/$t_8=2.306$ 区间）、5 种子区间 $[69.0,73.0]$、$1-0.975^{20}=39.7\%$、等推理预算 3.5 个百分点残差、域重加权 $-6.0$、harness/快照加法记账 6.0 均一致。

### ev.res.experiment.causal 因果识别、准实验与干扰效应

- [blocker] `src/content/handbook/eval/res/experiment/causal.md:198-200` — 原文“$\operatorname{SE}(\hat\tau_{\text{DiD}})=\sqrt{\frac{4\times45^2\times(1-0.6)}{200}}=\sqrt{\frac{16200}{200}}=\sqrt{16.2}\approx4.02$ 个百分点” → 复算 $4\times45^2\times0.4=3240$，$3240/200=16.2$；而 $16200/200=81$，中间等式不成立（最终 4.02 与后文 $t\approx0.99$ 是对的）。→ 将 `16200` 改为 `3240`（或删除该中间式，直接写 $\sqrt{3240/200}=\sqrt{16.2}$）。
- [minor] `src/content/handbook/eval/res/experiment/causal.md:265` — 原文“排他限制若被直接效应违反，偏差为 $d/ (D_{Z=1}-D_{Z=0})$ divide，弱第一阶段会放大偏差” → 残留英文 `divide`，影响可读性。→ 删除 `divide`，或写为“偏差为 $d/(D_{Z=1}-D_{Z=0})$”。
- 其余复算通过：DiD 4.0、独立/配对方差（6.36 vs 4.02）、每臂约 1590 题、IV 12.5/10.0 与 2.5 偏差、第一阶段 $z\approx14.14$/$F\approx200$、RDD 9.0 与堆积 3 倍、饱和设计直接 4.5/溢出 3.0/总 5.75、中介 33.3% 均一致；识别假设、SUTVA、干扰溢出与机制边界表述稳妥。

### ev.res.stats.estimate 估计、标准误与置信区间

- 未发现需修复问题。实质评价：二项、配对、整群、重复运行四组算例全部复算一致（0.82 的 SE 1.215/1.718、配对 0.192 方差与 1.386/1.789 标准误及 $p=0.043/0.118$、DEFF 1.45/690/1.463、$\sigma_Q^2=0.09,\sigma_w^2=0.04$ 时 SE 1.140→1.000→0.951）；配对 bootstrap 保持题目联合结构的方向与“独立重采样会过宽/过窄”两种错误方向区分正确；delta 方法梯度、MSE 偏差分解与置信区间解释边界均正确；来源标签（Efron 1979、errorbars-2024、judge-verdict-variance-2026）与元数据一致。

### ev.res.stats.test 假设检验、p 值与常见检验

- [minor] `src/content/handbook/eval/res/stats/test.md:120` — 原文“Wilcoxon 符号秩检验…代价是在正态且无异常值时相对 $t$ 检验降低约 5% 的功效（渐近效率约 0.955）” → 0.955 是渐近相对效率（约需多 $4.5\%$ 样本），不是功效下降 5 个百分点；在常见设计下正态数据实际功效降幅约 0.5–3 个百分点（如 $n=64,d_z=0.5$ 约 0.976→0.971）。→ 建议改为“渐近相对效率约 0.955，即约需多 4.5% 样本，功效仅略有下降”。
- [minor] `src/content/handbook/eval/res/stats/test.md:127` — 原文“注意不可直接对异方差两组做标签交换？在两样本可交换设计下标签交换有效的前提是原假设下分布相同” → 句中残留疑问号，像是编辑批注；语义本身正确。→ 删除“？”并改为陈述句“注意异方差两组不能直接做标签交换：置换检验的原假设要求原假设下分布相同（关心均值时可用学生化统计量）”。
- 其余复算通过：McNemar 卡方 7.367（$p=0.0066$）、连续校正 6.612（$p=0.0101$）、精确双侧 $p=0.0094$、配对差值 SE 1.390 与区间 $[1.08,6.52]$、独立 $z=1.528,p=0.126$；配对 $t$（20 题：$t=2.236,p=0.038$；5 题：$t=2.064,p=0.108$，精确符号翻转 $6/32=0.1875$）；先验/后验反例、MDES $\approx3.36$ 与功效 0.385 均正确。来源与 arXiv 摘要一致。

### ev.res.stats.effect 效应量、统计功效与样本量

- [minor] `src/content/handbook/eval/res/stats/effect.md:89` — 原文“如果题集只保留高难题，$s_p$ 缩小，$d$ 变大而 $p$ 值可能不变（因为 $t$ 同时取决于 $d$ 与 $n$ 以及 $d_z$ 的关系）” → 在固定两组样本量 $n$ 的独立比较中 $t=d\sqrt{n/2}$，$d$ 变大必然使 $|t|$ 变大、$p$ 变小；$p$ 不变只在原始均值差和方差同时缩小、或题目子集导致 $n$ 变化等其他因素时可能。→ 建议改为“$d$ 变大时 $p$ 取决于 $n$ 与原始差值/方差是否同比变化；不同样本量研究之间不能只看 $d$ 推断 $p$”。
- [major] `src/content/handbook/eval/res/stats/effect.md:91` — 原文“在 $\rho=0.5$ 时，同样的 $n$ 个配对对象与两组各 $n$ 个独立对象（总共 $2n$ 个测量）达到同等 $\lambda$” → 同段公式给出配对 $\lambda=d\sqrt{n/(2(1-\rho))}$ 在 $\rho=0.5$ 时为 $d\sqrt n$；两组各 $n$ 的独立设计 $\lambda=d\sqrt{n/2}$，二者不等（相差 $\sqrt2$）。正确对应是：配对 $n$ 对（$2n$ 次测量，$\lambda=d\sqrt n$）与独立两组各 $2n$ 个对象（$4n$ 次测量，$\lambda=d\sqrt n$）同功效；或配对 $n/2$ 对与独立两组各 $n$ 个对象同功效。→ 修正该句：可写“在 $\rho=0.5$ 时，$n$ 对配对与独立两组各 $2n$ 个对象达到同等 $\lambda$，因此配对用约一半测量数；等价地，$n/2$ 对配对与两组各 $n$ 个独立对象同功效”。
- [major] `src/content/handbook/eval/res/stats/effect.md:287-288` — 自测 4 题面“某研究 $p=0.12$，作者写‘事后功效仅 0.25’”，答案要点称“给定的 $p=0.12$ 已决定它约为 0.25” → 按同页 137 行定义，双侧 $p=0.12$ 对应 $z=1.555$，$\hat\pi_{\text{post}}=\Phi(1.555-1.96)+\Phi(-1.555-1.96)\approx0.343$；0.25 对应的是 $z\approx1.28$（$p\approx0.20$）。→ 将题面与答案的 0.25 改为约 0.34，或把题面的 $p=0.12$ 改为 $p\approx0.20$（并保持定性讨论）。
- 其余复算通过：$d=0.5$ 的 SE 0.287 与 CI $[-0.063,1.063]$、功效约 42.4%；Hedges $g\approx0.492$；$\eta^2=0.30,\ \omega^2=0.242,\ F=5.786,p=0.0081$；样本量（独立 $d=0.2/0.5/1.0$ 的 393/63/16，配对 197/32，精度 246/62，比例每组 906/3826）、$\hat\pi_{\text{post}}$（1.96/1.5/1.28 对应 0.500/0.323/0.249）与 PPV（0.308/0.526/0.640）均核对一致；来源标签与 arXiv 摘要一致。

### ev.res.stats.multiple 多重比较、选择偏差与等效性检验

- [minor] `src/content/handbook/eval/res/stats/multiple.md:47` — 原文“显然 $\mathrm{FWER}\ge\mathrm{FDR}$ 的关系不是逐样本比较，而是在控制目标上：$V=0$ 时 $V/R=0$，$V\ge1$ 时 $V/R\le1$ 且可为小数” → 该关系恰可由逐结果不等式 $V/\max(R,1)\le\mathbf1\{V\ge1\}$ 取期望得到（$\mathrm{FDR}=\mathbb E[V/\max(R,1)]\le\Pr(V\ge1)=\mathrm{FWER}$），说“不是逐样本比较”易误导。→ 建议改为“由逐结果不等式 $V/\max(R,1)\le\mathbf1\{V\ge1\}$ 取期望，立得 $\mathrm{FWER}\ge\mathrm{FDR}$；二者控制目标不同”。
- [minor] `src/content/handbook/eval/res/stats/multiple.md:126`（并见 259、344 行） — 原文“$k=5,8,10,20,50$ 时 $\mathbb{E}[\max_j Z_j]$ 分别约为 $1.163,1.424,1.539,1.865,2.250$” → 数值积分得 $k=20$ 为 $1.8675$、$k=50$ 为 $2.2491$；同项目 `repro/tracking.md:78` 用的是 $1.867$。→ 将 $1.865$ 改为 $1.867$（$2.250$ 可改 $2.249$），保持跨单元一致。
- 其余复算通过：Bonferroni/Holm/BH 的 10 个 $p$ 值示例（BH 拒绝前 2 个、$q_{(2)}=0.04$、$q_{(3)}=0.096$）正确；TOST 两情形（$p_1=0.0527,p_2=0.2414$；$p_1<0.0001,p_2=0.0176$，90% 区间 $[-0.067,0.867]$ 与普通 $p=0.159$）及 174 对精度均正确；20 个模型的赢家诅咒 1.87 个百分点、10/28 对比较 FWER 0.401/0.762、Bonferroni/Holm 差异与 BH/PRDS 条件表述正确。

### ev.res.stats.variance 评估方差分解、多宇宙分析与稳健推断

- [major] `src/content/handbook/eval/res/stats/variance.md:94` — 原文“$\mu_{\text{worst}}=\frac{N_{\text{comp}}\hat\mu_{\text{comp}}+N_{\text{att}}-N_{\text{comp}}\cdot 0}{N_{\text{att}}}=c\,\hat\mu_{\text{comp}}$” → 缺括号：按字面分子为 $N_{\text{comp}}\hat\mu_{\text{comp}}+N_{\text{att}}$，除以 $N_{\text{att}}$ 不等于 $c\hat\mu_{\text{comp}}$；应为 $N_{\text{comp}}\hat\mu_{\text{comp}}+(N_{\text{att}}-N_{\text{comp}})\cdot0$。下一行 $\mu_{\text{best}}$ 已正确加括号。→ 修正括号，或改写为 $c\hat\mu_{\text{comp}}+(1-c)\cdot0$。
- 其余复算通过：交叉/嵌套方差公式与 $\mathrm{DEFF}=1+(R-1)\mathrm{ICC}$；示例一（$\sigma_Q^2=0.038,\sigma_w^2=0.030$、ICC 0.5588、DEFF 2.676、SE 0.954 vs 朴素 0.583、$R=16$ 的 0.893 与地板 0.872）逐项正确；示例二裁判设计效应（$J=4/8$ 的 DEFF 2.05/3.45、SE 0.573/0.525）正确；分层反转示例与 80/20 标准化值、失败边界 $[77.3\%,85.3\%]$、等效性 SE 0.608/方差缩小 4.57 倍、8 规格多宇宙（中位数 0.5、均值 0.6125、范围 $[-0.5,2.2]$、正方向 6/8）及自测 Wilson 区间/样本量均一致。来源（errorbars-2024、judge-verdict-variance-2026、judge-aggregation-2026、psychometric-judge-2026 等）与 arXiv 摘要元数据核对相符。

### ev.res.repro.determinism 随机性、种子与确定性

- [blocker] `src/content/handbook/eval/res/repro/determinism.md:68-69` — 原文“$\operatorname{fl}\big(\operatorname{fl}(a+b)+c\big)=0,\qquad \operatorname{fl}\big(a+\operatorname{fl}(b+c)\big)=1$” → 取 $a=10^8,b=1,c=-10^8$ 的 float32 计算，$(a+b)+c=0$，但 $a+(b+c)$ 中 $b+c=-99999999$ 先舍入为 $-10^8$，再与 $a$ 相加仍为 $0$；得到 $1$ 的分组是 $(a+c)+b$（$a+c=0$，再加 $b$）。同页 198 行的手算也正确写成“$a+(b+c)$ 得 0、$(a+c)+b$ 得 1”，与 68–69 行公式矛盾。→ 将第二式改为 $\operatorname{fl}\big(\operatorname{fl}(a+c)+b\big)=1$（或把三式并列为 $(a+b)+c=0,\ a+(b+c)=0,\ (a+c)+b=1$）。
- [minor] `src/content/handbook/eval/res/repro/determinism.md:121` — 原文“普通模式出现 4 到 18 种不同输出，确定性模式全部为 1 种” → 按 SGLang 博客表格（50 sampling trials，FlashInfer/FA3/Triton 三后端），普通模式跨越三类子测试与后端为 1–18 种（如 FA3 前缀长度 4097 为 1；单测为 3–4，混合为 1–3，前缀可到 18）；“4 到 18”只是部分子集范围。→ 建议改为“最多 18 种（不同子测试/后端约 1–18 种，确定模式全为 1）”，或明确引用 FlashInfer 行（4、3/3/2、5/8/18/2）。
- [minor] `src/content/handbook/eval/res/repro/determinism.md:184` — 原文“重复次数从 4 增到 8 时半宽约按 $\sqrt{2}$ 缩小” → 同段给出的实际半宽为约 0.88 与 0.49，比值约 1.8（因为前 4 次 $s=0.556$、$t_{3}=3.182$，8 次 $s=0.590$、$t_{7}=2.365$，并非同一 $\sigma$ 与大样本 $z$ 近似）。→ 建议改为“在共同 $\sigma$ 与大样本近似下标准误按 $\sqrt2$ 缩小；本例因 $s$ 与 $t$ 临界值差异，半宽约缩小 1.8 倍”。
- 其余复算通过：8 次运行（均值 80.60、$s=0.590$、SE 0.209、$t_7=2.365$、区间 $[80.11,81.09]$）、前 4 次（80.575、0.556、0.278、$t_3=3.182$、$[79.69,81.46]$）；样本量 16/44/41 次/组；长序列翻转 39.4%/4.9%/63.2% 与自测 $q\le1.32\times10^{-4}$ 均一致；IEEE TC token 概率结论与 SGLang 34.35%/2.8×/Qwen3-8B RL 曲线均与原文核对一致。

### ev.res.repro.config 配置、版本控制与数据快照

- [minor] `src/content/handbook/eval/res/repro/config.md:151` — 原文“提出‘Bindings Constraint Thesis’” → arXiv 摘要原文为 “Binding Constraint Thesis”（单数 Binding；`audit.md:139` 拼写正确）。→ 改为 “Binding Constraint Thesis”。
- [minor] `src/content/handbook/eval/res/repro/config.md:94,218` — 原文给出三个玩具文件叶子摘要（`0f05a6cc1d6dc27f…`、`e49208674953a652…`、`62d99ac75e0e840d1…`）与根摘要 `c4b3064f518959c0…`，但未给出三个文件内容、字节编码与清单拼接的精确序列化格式，读者无法按文复算这些摘要（配置原文/规范化 JSON 的四个 SHA-256 我已本地复算，完全一致：`bfcfd5aa…`、`ea6b45cf…`、`03c53f75…`、`a2ae7cd5…`）。→ 建议在示例中补出三文件字节（或可执行的小脚本/序列化规范）供复算；否则标注为示意值并列入“需主代理复核”。
- 其余复算通过：10000×1000×1000 期望重叠 100（占 10%，Jaccard 5.26%）与 500 情况（25 条、5%、Jaccard 2.56%）、$M=10^9$ 碰撞界 $4.3\times10^{-60}$、2×2 模型/提示分解（模型效应 2.0、提示效应 3.0、交互 2.0、总差 5.0）、8/9 完整度 88.9% 均正确；$h_{\text{env}}$ 与 OCI/DCLM/Turing Way/W&B 来源标注妥当。

### ev.res.repro.tracking 实验追踪、运行台账与超参搜索

- [minor] `src/content/handbook/eval/res/repro/tracking.md:110`（对照 `repro/tracking.md:210` 与 `repro/crisis.md:137`） — 原文“40 次尝试、每次 4 卡 2 小时，总预算是 $40\times4\times2=320$ GPU 小时；被报告的最佳 run 只花了 $4\times1.5=6$ GPU 小时” → 若每次固定 2 小时，作为其中一次的最佳 run 不应只花 1.5 小时；后文 210 行已改为“平均 2 小时”，更自洽。→ 建议将 110 行改为“平均每次 4 卡 2 小时（最佳 run 只用了 1.5 小时）”，或在样例中明确提前终止/早停。
- 其余复算通过：$K=20$ 的 $\mathbb{E}[\max Z]=1.867$、$0.93$ 个百分点膨胀、$1-\Phi(2)^{20}=36.9\%$、$1-0.975^{20}=39.7\%$、$1-0.95^{20}=64.2\%$；审计混淆矩阵 P 62.5%、R 83.3%、F1 71.4%、工作量减少 60%、漏报 5/30=16.7%、未标记抽 15 期望漏报 1.25；总预算 320 与最佳 6 的 $53.3$ 倍；CORE-Bench/REPRO-Bench/2026 自动复现评估的 180/11/169、80%/24%、95%/83%、40%/28% 均与 arXiv 摘要一致。

### ev.res.repro.crisis 可复现性危机、产物打包与制度改进

- [minor] `src/content/handbook/eval/res/repro/crisis.md:71,192` — 71 行 Wilson 公式以 `\sqrt{\cdots}` 省略中间项；192 行完整式写为“$\sqrt{0.6999\times0.3001/1576+1.92/1576^2}$”，而 Wilson 公式中该项应为 $z^2/(4n^2)=3.8416/(4\times1576^2)=0.9604/1576^2$（不是 $1.92/1576^2$）；因 $n$ 大，结果仍四舍五入为 $[0.677,0.722]$。→ 将 192 行的 `1.92/1576^2` 改为 `0.9604/1576^2`（或写出 $\frac{z^2}{4n^2}$），并在 71 行写全或指向完整式。
- [minor] `src/content/handbook/eval/res/repro/crisis.md:137` — 原文“20 个 run…每个 run 使用 4 张 GPU 训练 6 小时，总计算量为 $480$ GPU 小时；最佳 run 只用 1.5 小时，计 $6$ GPU 小时” → 与 tracking 同样存在“每个固定 6h”与“最佳 run 只用 1.5h”的口径冲突（若均为 6h，单个 run 为 24 GPU 小时）。→ 改为“平均每个 run 使用 4 张 GPU 训练 6 小时，最佳 run 因早停只用 1.5 小时”，或调整单次时长使 20×4×?=480 与最佳 4×1.5=6 自洽。
- 其余复算通过：1,576 调查的两组 Wilson 区间 $[67.7\%,72.2\%]$、$[49.6\%,54.5\%]$（与 Nature 2016 调查报道及维基百科引文核对一致）；合成表 80%/10%、RD 70pp、RR 8.0、OR 36.0、91.3% 失败来自不完整组与 52.0% 情景计算正确；Nature、NeurIPS checklist、DCLM 与 Power Hungry 的关键数字已对照原文核对，OCI v1.1.1 日期（2025-03-03）按 `sources.json` 记录（GitHub API 本次限流，未能独立复核 release 页）。

### ev.res.repro.audit 可复现性审计、确定性推理与能耗核算

- [minor] `src/content/handbook/eval/res/repro/audit.md:125` — 原文列出“普通模式在单请求/混合/前缀三类测试分别出现 4、3/3/2、5/8/18/2 种唯一输出” → 这组数字对应博客表格中的 **FlashInfer** 后端，FA3/Triton 的对应值不同（且 FA3 前缀 4097 为 1）；正文括注虽提到内核后端，但读者容易把数字当作全体后端。→ 明确写“以 FlashInfer 为例：4、3/3/2、5/8/18/2；FA3/Triton 另见原表”。
- [minor] `src/content/handbook/eval/res/repro/audit.md:332` — 自测 4 题面是“2×2 的模型×harness 比较”，答案要点写“报告 2×4 全表、每格重复与区间” → 应为“2×2 全表（4 格）”。→ 修改 `2×4` 为 `2×2`。
- 其余复算通过：零缺陷抽样 $n=29/59/14$、3/50 Wilson $[2.1\%,16.2\%]$、2×3 harness 方差分解（grand mean 69.17、$SS_{\text{model}}\approx0.17$、$SS_{\text{harness}}\approx58.33$、$SS_{\text{int}}\approx4.33$，占比 0.3%/92.8%/6.9%）、8B 模型 $3.2\times10^{19}$ FLOPs、有效算力 $9.36\times10^{13}$、94.97 GPU 小时、41.79 kWh、12.4 kg CO₂eq，以及 47 kWh/14.0 kg 实证对照、图像生成 61.7 倍与 2900 kWh/863 kg 均复算一致；CORE-Bench（90 篇/270 任务/最难题 21%）、REPRO-Bench（112 任务/21.4%/+71%）、自动评估（180/169、80%/24%、95%/83%、40%/28%）与 LLM-SE（640 篇/7 类）均与 arXiv 摘要一致。

## 3. 主题页发现

### ev.res.experiment 主题页

- 结构完整：七个二级节覆盖问题/目标、单元地图、演进、先修与关联、学习路线与成果、前沿、阅读检查；链接到全部 5 个单元及 `ev.res.stats`、`ev.res.repro`、`ev.res.scaling`、`fnd.ml.causal` 等边界，35 个站内链接均解析成功。
- SVG 图（`experiment.md:34-67`）：`role="img"`、`aria-labelledby="ex-t ex-d"`、`<title>`/`<desc>` 与图注均为纯文本，五个方框与箭头关系与单元地图一致。
- 自检中的复算数字（DEFF 10.95、有效样本 73.1、SE 0.90→2.98、配对功效 57.3%/22.7%、分层 10.0→4.2、精确 $p=2/70$、OVB 2.4、算力 0.0241、4/40 组 18.5%/87.1%、2×2 5.5/3.5/3.0、9 变体 37.0%、$z\approx5.52$、方差分解 ICC 0.864、1.29 vs 0.29、5 种子 $[69.0,73.0]$、$-6.0$、3.5、DiD 4.0、SE 4.02、IV 12.5、饱和 4.5/3.0/5.75）与各单元逐一核对一致。
- 小问题：5 个单元均未单列内容简报第 2 项要求的“先修与直觉”小节；先修链接分散在导语/分工段，直觉说明多为概念性而非独立小节（minor；见 §4、§6）。主题页本身不重复单元摘要，而是以“设计链 + 阅读顺序 + 复算检查点”导航，符合综合页定位。

### ev.res.stats 主题页

- 结构完整，七个二级节齐备，含五单元分工表、学习路线 A/B/C、四项可观察成果与 2024–2026 前沿；所有 49 个站内链接可解析，来源链接（errorbars-2024、judge-verdict-variance-2026、judge-aggregation-2026、psychometric-judge-2026、evaluation-power-2026、multiverse-analysis-2024 等）标注与元数据一致。
- SVG（`stats.md:36-66`）含 `role="img"`、标题/描述、四单元上排与第 5 单元汇合的虚线结构，图示与“1→2→3→4→5”阅读路线一致；图注纯文本。
- 自检点（McNemar 表、$n=25$ 的 $d$、10 个 $p$ 值、$Q=500/0.182/0.030$、裁判多重性与 ROPE）均对应单元算例且复算一致；主题页承担综合与导航，未把单元正文简单拼接。

### ev.res.repro 主题页

- 结构完整，五个单元分工表、SVG 证据链图（`repro.md:26-57`，aria/title/desc/图注合法）、演进主线、先修与关联、三条学习路线与成果、五项前沿/开放问题齐全；21 个站内链接均可解析，`story:ev.res`、`path:*`、跨主题链接均有效。
- 自检列出的复算点（8 次运行均值/SE/CI、44 次重复、配置规范化哈希、重叠 100、2×2 分解 5.0=2.0+3.0、$K=20$ 0.93/64.2%、P 62.5%/R 83.3%/F1 71.4%、Wilson 区间、480/6=80 倍、$n=29$、3/50 区间、$3.2\times10^{19}$ FLOPs/95 GPU h/41.8 kWh/12.4 kg）与单元一致。
- 篇幅 6,632 非空白字符，高于内容简报的 5,000 目标上限但高于下限且以导航/复算清单为主，无注水迹象；建议作为残余风险而非阻断。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| `ev.res.experiment.control` | 无 | 九类核心要素齐备；缺独立的“先修与直觉”块（content-brief 第 2 项，minor） | 无；与 `ev.res.stats`、`fnd.ml.statistics` 边界清晰 |
| `ev.res.experiment.confound` | 无 | 同上（先修链接在分工段，无独立直觉块，minor） | 无；与 `fnd.ml.causal` 边界已写清 |
| `ev.res.experiment.ablation` | 无 | 同上（minor） | 无；与因子设计/多重比较/多宇宙衔接准确 |
| `ev.res.experiment.baseline` | 无 | 同上（minor） | 无；与 `ev.eval.theory.construct` 及复现工程边界清楚 |
| `ev.res.experiment.causal` | 无 | 同上（minor） | 无；准实验与 `fnd.ml.causal` 分工明确 |
| `ev.res.stats.estimate` | 无 | 无 | 无；与 `ev.eval.stats.ci`、bootstrap 数学边界清楚 |
| `ev.res.stats.test` | 无 | 无 | 无；与 `ev.eval.stats.compare` 互参恰当 |
| `ev.res.stats.effect` | 无 | 无 | 无；与指标定义/校准及 `ev.eval.stats.report` 分工清楚 |
| `ev.res.stats.multiple` | 无 | 无 | 无；与 `ev.eval.stats.multiple`、`ev.res.integrity.qrp` 分工清楚 |
| `ev.res.stats.variance` | 无 | 无 | 无；明确把 IRT/心理测量正推导让渡给 `ev.eval.stats.adaptive`/`ev.eval.theory` |
| `ev.res.repro.determinism` | 无 | 无 | 无；与配置版本、统计抽样边界清楚 |
| `ev.res.repro.config` | 无 | 无 | 无；环境快照与许可/数据卡边界清楚 |
| `ev.res.repro.tracking` | 无 | 无 | 无；与台账/声明映射、自动化研究基准边界清楚 |
| `ev.res.repro.crisis` | 无 | 无 | 无；与复现包/伦理/自动化治理边界清楚 |
| `ev.res.repro.audit` | 无 | 无 | 无；仅在摘要处完成跨域衔接，未越界 |

覆盖检查说明：对照 `src/data/knowledge/domains/eval.json`，15 个单元的 keypoints 均被实质覆盖（不仅出现关键词）；每单元至少引用 1 个 2024+ 来源并说明预印本/同行评议/会议/期刊/标准/官方文档类型。仅发现“先修与直觉”形式性缺块与上述个别数值/陈述问题。

## 5. 门禁输出

### `node scripts/check-eval-topic.mjs <topic>`

| 主题 | count | problems | 文件指标（chars / cjk / formulas / tables / codeBlocks / sourceLinks / internalLinks） |
| --- | ---: | --- | --- |
| `ev.res.experiment` | 0 | [] | 主题 8,477/3,904/3/7/0/13/35；control 14,132/8,187/107/20/1/8/15；confound 15,326/8,736/204/29/1/10/17；ablation 16,750/9,453/173/19/1/8/11；baseline 17,734/9,967/121/22/1/9/16；causal 20,204/11,817/185/25/1/7/16 |
| `ev.res.stats` | 0 | [] | 主题 10,584/4,230/31/7/0/17/49；estimate 16,018/7,483/189/16/1/6/20；test 19,116/9,501/305/20/1/15/19；effect 19,911/8,836/384/17/1/11/21；multiple 22,962/10,842/325/16/1/15/27；variance 31,087/15,805/309/38/1/21/38 |
| `ev.res.repro` | 0 | [] | 主题 6,632/2,472/4/7/0/16/21；determinism 15,905/7,380/141/27/2/10/18；config 18,296/9,410/81/35/3/11/26；tracking 17,921/8,772/120/34/2/11/31；crisis 19,182/9,807/50/39/3/19/26；audit 24,027/10,520/113/51/1/25/25 |

三个主题均 `count: 0`、`problems: []`；所有 frontmatter 的 `uid`/`kind`/`title`/`order` 与 `eval.json` 一致，`reviewed: "2026-12-25"`、`status: published`，无 H1、无未解析站内链接、无占位语、无表格公式裸 `|`、无 figcaption Markdown/公式。

### `node scripts/eval-audit.mjs --write`

- 生成快照（2026-12-25T18:43:10Z）：全局 `expected=193, present=187, units=153, issues=6, warnings=0`；6 个缺失项分别为 `ev.res.method`、`ev.res.ethics`、`ev.res.automation`（及其 governance）、`ev.res.integrity`（及其 peerreview），均不在本次 18 页复核范围内（复核过程中其他主题仍在并发落盘，此处仅记录当时快照）。
- 过滤本次 3 个主题（18 个 `rows`）：`issues=0`、`warnings=0`、`duplicates=0`。`check-eval-topic` 与审计均无阻断格式问题。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/eval/res/experiment/control.md:66-69` — 处理组均值期望公式首行误含对照项 $(1-T_i)Y_i(0)$，致等式链不成立 — 改为 $\mathbb E[\bar Y_T]=\frac1{N_T}\sum_i\mathbb E[T_iY_i(1)]$（先令 $\bar Y_T=\frac1{N_T}\sum_iT_iY_i$ 即可）。
2. [blocker] `src/content/handbook/eval/res/experiment/causal.md:198-200` — DiD SE 推导中间式 $\sqrt{16200/200}$ 与 $\sqrt{16.2}$ 不相等（应为 $3240/200$） — 将 `16200` 改为 `3240` 或删去错误中间式。
3. [blocker] `src/content/handbook/eval/res/repro/determinism.md:68-69` — float32 反结合律算例把 $a+(b+c)$ 写成等于 1，实际等于 0；得到 1 的是 $(a+c)+b$ — 第二式改为 $\operatorname{fl}(\operatorname{fl}(a+c)+b)=1$，与 198 行手算一致。
4. [major] `src/content/handbook/eval/res/stats/effect.md:91` — $\rho=0.5$ 时错误宣称 $n$ 对配对与两组各 $n$ 的独立设计“同等 $\lambda$”；正确为配对 $n$ 对（$\lambda=d\sqrt n$）等于独立两组各 $2n$ 个对象（$\lambda=d\sqrt{n}$） — 改写该句并给出等价关系，避免与公式矛盾。
5. [major] `src/content/handbook/eval/res/stats/effect.md:287-288` — 自测 4 将 $p=0.12$ 的事后功效写作约 0.25；按本页公式应为 $z\approx1.555$ → $\approx0.343$ — 将 0.25 改为约 0.34，或把题面 $p$ 改为约 0.20。
6. [major] `src/content/handbook/eval/res/stats/variance.md:94` — $\mu_{\text{worst}}$ 分子缺括号，按字面不等于 $c\hat\mu_{\text{comp}}$ — 改为 $(N_{\text{att}}-N_{\text{comp}})\cdot0$。
7. [minor] `src/content/handbook/eval/res/stats/test.md:120` — 将 Wilcoxon 的 0.955 渐近效率说成“降低约 5% 的功效”不准确 — 改为“约需多 4.5% 样本，功效略降”。
8. [minor] `src/content/handbook/eval/res/stats/test.md:127` — 残留疑问号“标签交换？” — 改为陈述句并明确异方差下的置换原假设。
9. [minor] `src/content/handbook/eval/res/stats/multiple.md:47` — “不是逐样本比较”与随后的逐样本解释矛盾 — 改为由 $V/\max(R,1)\le\mathbf1\{V\ge1\}$ 取期望直接得 $\mathrm{FWER}\ge\mathrm{FDR}$。
10. [minor] `src/content/handbook/eval/res/stats/multiple.md:126,259,344` — $\mathbb E[\max Z_{20}]$ 写 1.865，精确值 1.8675（与 tracking 的 1.867 不一致）；$k=50$ 的 2.250 可改 2.249 — 统一数值。
11. [minor] `src/content/handbook/eval/res/stats/effect.md:89` — “$d$ 变大而 $p$ 值可能不变”缺少条件、易误导 — 说明固定 $n$ 下独立设计 $t=d\sqrt{n/2}$，$d$ 增大则 $p$ 减小；不同研究不可仅凭 $d$ 推 $p$。
12. [minor] `src/content/handbook/eval/res/experiment/causal.md:265` — 残留 `divide` — 删除该英文词。
13. [minor] `src/content/handbook/eval/res/experiment/baseline.md:100` — i.i.d. 下 $1-(1-p)^k$ 是精确概率而非上界 — 改为“独立时精确；正相关重复采样下通常低于该上界”。
14. [minor] `src/content/handbook/eval/res/experiment/{control,confound,ablation,baseline,causal}.md` — 5 个实验单元均未设置内容简报第 2 项要求的独立“先修与直觉”小节（其余 stats/repro 单元均有） — 各补 3–5 句含 `topic:`/`unit:` 链接的直觉图像与适用边界块。
15. [minor] `src/content/handbook/eval/res/repro/determinism.md:121` 及 `src/content/handbook/eval/res/repro/audit.md:125` — SGLang 普通模式唯一输出范围写“4 到 18”不精确（跨后端/子测试实为 1–18），audit 的数值仅对应 FlashInfer — 改为“最多 18 种（跨子测试/后端约 1–18 种）”，并给 audit 的数值标注 FlashInfer。
16. [minor] `src/content/handbook/eval/res/repro/determinism.md:184` — 4→8 次运行半宽“按 √2 缩小”与同段 0.88/0.49（约 1.8 倍）不符 — 注明是标准误在共同 σ/大样本下的关系，或统一用同一 σ 重算。
17. [minor] `src/content/handbook/eval/res/repro/config.md:151` — “Bindings Constraint Thesis”应为原文 “Binding Constraint Thesis” — 修正拼写。
18. [minor] `src/content/handbook/eval/res/repro/config.md:94,218` — 玩具数据清单叶子/根哈希未给出文件内容与序列化字节，无法从正文复算（需主代理复核作者是否持有生成脚本） — 补样例字节/脚本或标注示意值。
19. [minor] `src/content/handbook/eval/res/repro/crisis.md:71,192` — 71 行含 `\sqrt{\cdots}` 省略；192 行 Wilson 项系数 `1.92/1576^2` 应为 `0.9604/1576^2`（$z^2/(4n^2)$） — 写全公式并修正系数（结果四舍五入不变）。
20. [minor] `src/content/handbook/eval/res/repro/crisis.md:137` 与 `src/content/handbook/eval/res/repro/tracking.md:110` — “每个 run 6 小时/每次 2 小时”与“最佳 run 只用 1.5 小时”口径冲突（tracking 210 行已有“平均 2 小时”） — 加“平均/因早停”说明或调整示例数字。
21. [minor] `src/content/handbook/eval/res/repro/audit.md:332` — 自测 4 为 $2\times2$ 设计，答案写“报告 2×4 全表” — 改为“2×2 全表（4 格）”。

## 7. 亮点与总体判断

- **可复算性与内容质量**：三主题的绝大多数手算示例、公式推导、伪代码与表格经独立复算一致；亮点包括：control 的配对/整群/精确随机化解码；confound 的遗漏变量偏差、预算弹性与调参选择偏差；ablation 的 2×2 效应编码/交互方差/部分因子别名与负对照；causal 的 DiD/IV/RDD/饱和设计分层；stats 的 McNemar 与精确置换、效应量与功效、TOST 两情形、多宇宙规格分布；variance 的题内-题间方差分解、裁判设计效应、失败边界与等效性精度；repro 的种子清单、浮点归约、内容寻址/划分重叠、best-of-K 与审计混淆矩阵、零缺陷抽样与 FLOPs/kWh/CO₂ 核算链。
- **来源与证据分级**：所有 `source:` 链接均解析到 `sources.json`；抽查的 arXiv 摘要与元数据（errorbars-2024、judge-verdict-variance-2026、judge-aggregation-2026、evaluation-power-2026、multiverse-analysis-2024、frauen-2026-causal-llm、causal-discovery-bench-2026、corebench-2024、reprobench-2025、repro-assessment-llm-2026、nondeterminism-token-2026、harness-disclosure-2026、psychometric-judge-2026 等）与正文数字/结论一致；Nature 2016 调查、NeurIPS checklist、SGLang 博客与 Power Hungry 论文文本抽查均相符（其中 Power Hungry 论文自身 754.66 kWh 与 178.97 kg 的比值与其引用的 297.6 g/kWh 有内部差异，正文如实引用并另用 297.6 做自身估算，非本教材错误）。未发现编造来源或把预印本伪标为同行评议的情况。
- **边界与可学习性**：主题页六/七块结构齐备，SVG 均有 `role="img"`/`title`/`desc`/纯文本 figcaption，单元地图、阅读路线、复算检查点与跨域边界（`fnd.ml.causal`、`fnd.ml.statistics`、`ev.eval.*`、`ev.res.integrity` 等）分工清晰；统计/可复现性两主题的“先修、直觉与适用边界”写法值得 experiment 5 单元补齐。
- **总体判断**：三主题均判 **Pass with fixes**；没有发现主题层面不可挽救的覆盖缺口或证据伪造。但按复核规则，上列 3 个 blocker 与 3 个 major 应在验收前修复（均为局部改动，不影响整体论证框架），minor 项建议一并清理，尤其是跨单元 `1.867` 数值统一与 `experiment` 缺“先修与直觉”块。残余风险：`repro.md` 主题页 6,632 字符高于 5,000 目标上限、`stats.variance` 31,087 字符远高于 7.5k–11.5k 目标但内容为高密度推导与算例而非注水，学习负担偏重；`config.md` 玩具数据清单哈希需作者脚本复核；`stats.effect` 的 0.25 自测错值与 `experiment.control` 的推导首行等 blocker 已单列。

---
uid: ev.eval.rag.endtoend
kind: unit
title: "端到端效果与组件归因：ARES、RAGChecker"
description: "说明端到端正确率与胜率为何混合检索和生成误差，推导 2x2 受控对照与交互项，手算 ARES 的 PPI 区间与 RAGChecker claim 级诊断，并梳理真实查询与多跳基准。"
order: 3
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

两个 RAG 系统端到端正确率都是 62%，线上问题却不同：系统甲常漏关键证据，拿到完整证据后几乎总能答对；系统乙检索覆盖很好，生成器却常忽略证据、照先验乱答或把噪声当事实。只看 62%，无法判断预算该投向检索、重排、提示还是基座模型。胜率也一样：它只回答“在给定对手、裁判与查询分布下谁更常被偏好”，不回答优势来自哪个组件、能否在另一套组件上复现。

本单元处理端到端评估口径、组件归因设计与真实查询基准。学完应能：

1. 写出端到端正确率与成对胜率的定义，说明它们为何混淆检索误差、生成误差与查询难度。
2. 推导检索器与生成器的受控对照、主效应与交互项，并用 2x2 小表复算。
3. 解释 ARES 的合成查询、轻量裁判与预测驱动推断（PPI），推导其均值估计与区间，理解适用条件。
4. 说出 RAGChecker 的 claim 级总体、检索器与生成器诊断指标，并用小算例定位“没检到”与“检到没用对”。
5. 说明 RAGBench、TREC RAG、MultiHop-RAG、CRUD-RAG 的查询分布与标注来源，写出端到端报告必要字段。

## 先修与直觉

先修是 [检索指标：recall@k、MRR、nDCG 与基准](unit:ev.eval.rag.retrieval) 的候选集口径、[忠实性与上下文相关：RAGAS 系列指标](unit:ev.eval.rag.faithfulness) 的声明级支持与 F1、[统计显著性与不确定性](topic:ev.eval.stats) 的区间与配对比较，及 [区间与误差棒](unit:ev.eval.stats.ci) 的方差传播。裁判偏差与校准见 [LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge)；领域与多跳见 [领域、多跳、噪声与生产监控](unit:ev.eval.rag.domain)。

直觉上，端到端评估像看病人能否走完一百米，组件指标像测肌力、平衡与视力；总分低可能出在任何一环。定位最直接的办法是交叉配对：同批题目与评测器下把检索器 A/B 与生成器 A/B 两两组合，看换检索器、换生成器各带来多少分，以及两者是否互相依赖。另一种办法是给生成器直接提供标准证据（oracle context），看“检到但没用对”占多少；或用 claim 级检查逐条判定。类比有边界：检索与生成常通过提示、上下文长度与拒答耦合，交叉配对要求接口兼容与切换成本可控。

## 定义、符号与假设

设 $\mathcal{D}=\{(q_i,a_i^\star,E_i^\star)\}_{i=1}^{n}$：$q_i$ 查询、$a_i^\star$ 金标准答案、$E_i^\star$ 支持证据；字段缺失须注明。系统由检索器 $R$ 与生成器 $G$ 组成，$G$ 读取查询与前 $k$ 个片段 $R_k(q)$。令 $c_i(R,G)\in\{0,1\}$ 表示第 $i$ 条是否被判对，则

$$
\mathrm{Acc}(R,G)=\frac{1}{n}\sum_{i=1}^{n}c_i(R,G).
$$

成对胜率用 $W_i\in\{0,1,1/2\}$ 表示第 $i$ 条对 $S_1$ 的偏好（胜 1、平 1/2、负 0）：

$$
\mathrm{WinRate}(S_1,S_2)=\frac{1}{n}\sum_{i=1}^{n}W_i.
$$

平局也可剔除后重归一；若交换位置后胜率不等于 $1-\mathrm{WinRate}$，存在位置偏差。$c_i$ 的来源（精确匹配、人工、裁判或规则）与二值/分级口径必须统一。

| 符号 | 含义 | 约定 |
| --- | --- | --- |
| $R\in\{R_A,R_B\}$ | 检索器（切块与 top-k） | 同评测用相同 $k$ 与语料 |
| $G\in\{G_A,G_B\}$ | 生成器（提示、模型、解码） | 固定解码参数与长度 |
| $Y_{ij}$ | $\mathrm{Acc}(R_i,G_j)$ | 2x2 单元均值 |
| $E_i^\star$ | 标准支持证据 | 用于 oracle-context 对照 |
| $k$ | 检索片段数 | 与切块策略同报 |
| $G_{\mathrm{claim}},M_{\mathrm{claim}}$ | 金标准与回答 claim 集合 | 按固定抽取器得到 |

**假设：** (a) 各系统看到相同查询、语料、切块与 $k$，返回不足补空。(b) 交叉配对时接口一致，切换组件不改提示模板。(c) oracle-context 只在标准证据准确完整时可用。(d) claim 判定依赖抽取器与蕴含裁判，须固定提示、模型与版本；粒度不可横比。(e) 报告样本量、区间与配对结构；同批查询重复使用优先配对分析。

## 推导、原理与机制

### 端到端正确率为什么混合误差

把查询按“检索是否覆盖必要证据”分为覆盖集合 $A$ 与未覆盖集合 $B$，令 $p=\Pr(A)$；生成器在覆盖与未覆盖时答对的条件概率分别为 $a_1$、$a_0$，则

$$
\mathrm{Acc}=p\,a_1+(1-p)\,a_0.
$$

检索覆盖率 $p$、覆盖时正确率 $a_1$、未覆盖时先验正确率 $a_0$ 都会改变总分；当 $a_0$ 高，改进检索的边际收益只有 $a_1-a_0$。因此端到端分须连同 $p$（证据覆盖率/claim recall）、$a_1$（gold-context 正确率）与 $a_0$（closed-book 正确率）报告。

### 2x2 受控对照与交互项

固定评测集与评测器，做四种配对：$Y_{AA}=\mathrm{Acc}(R_A,G_A)$、$Y_{AB}=\mathrm{Acc}(R_A,G_B)$、$Y_{BA}=\mathrm{Acc}(R_B,G_A)$、$Y_{BB}=\mathrm{Acc}(R_B,G_B)$，第一下标为检索器、第二为生成器。定义

$$
\Delta_R(G_j)=Y_{Aj}-Y_{Bj},
\qquad
\Delta_G(R_i)=Y_{iA}-Y_{iB},
$$

它们分别是固定生成器时换检索器、固定检索器时换生成器的效应。平均主效应与交互项为

$$
\bar\Delta_R=\frac{\Delta_R(G_A)+\Delta_R(G_B)}{2},
\qquad
\bar\Delta_G=\frac{\Delta_G(R_A)+\Delta_G(R_B)}{2},
$$

$$
\mathrm{DiD}=\Delta_R(G_A)-\Delta_R(G_B)
=Y_{AA}-Y_{BA}-Y_{AB}+Y_{BB}.
$$

$\mathrm{DiD}\neq0$ 表示检索收益取决于配套生成器（或反之），组件不可简单相加；把四格写成 $Y_{ij}=\mu+\alpha_i+\beta_j+\gamma_{ij}$ 时 $\mathrm{DiD}=\gamma_{AA}-\gamma_{BA}-\gamma_{AB}+\gamma_{BB}$（零和约束下为交互项四倍）。主效应只是两水平平均；存在提示长度、噪声比、$k$ 等协变量或超过两组水平时，二维表不足。四格独立时 $\mathrm{DiD}$ 方差为四格方差之和；同批查询重复使用时应用配对 bootstrap 或 McNemar，见 [统计显著性与不确定性](topic:ev.eval.stats)。

### ARES：合成查询、轻量裁判与 PPI 区间

ARES 流程分三层：用 LLM 从目标语料合成查询及参考回答/证据；在少量人工标注上微调轻量裁判，分别评估 context relevance、answer faithfulness 与 answer relevance；在合成集上用裁判打分，再用少量人工标注做预测驱动推断（prediction-powered inference，PPI）估计总体与区间。论文在 KILT、SuperGLUE、AIS 等 8 个知识密集任务上仅用数百条人工标注，故比全量人工或全量端到端重生成便宜。

设未标注集（合成查询）规模 $N$，裁判预测 $f_i$，人工标注随机子集 $\mathcal{L}$ 规模 $n$，人工真值 $y_i$，则

$$
\hat\theta_{\mathrm{PPI}}
=\frac{1}{N}\sum_{i=1}^{N}f_i
+\frac{1}{n}\sum_{i\in\mathcal{L}}\big(y_i-f_i\big).
$$

其期望为 $\mathbb{E}[f]+\mathbb{E}[y-f]=\theta$，前提是标注子集随机且与合成集同分布；若标注偏向某些查询类型，偏差不抵消。在 $f$ 固定、两组样本独立且残差方差有限时，

$$
\operatorname{Var}(\hat\theta_{\mathrm{PPI}})
\approx\frac{\sigma_{y-f}^2}{n}+\frac{\sigma_f^2}{N},
$$

其中 $\sigma_{y-f}^2$ 为人工与裁判之差的方差。若残差方差远小于人工标签方差，扩大 $N$ 可用便宜裁判缩小区间；若裁判系统偏（偏差大、方差小），估计有偏且区间不含偏差。三个维度应分别报告。

### RAGChecker：claim 级总体、检索器与生成器指标

把金标准答案与回答都拆成 claim。设金标准 claim 数 $n$、回答 claim 数 $m$，$TP$ 为同时匹配两者的 claim 数，则 $FN=n-TP$、$FP=m-TP$，总体指标

$$
P=\frac{TP}{m},\qquad R=\frac{TP}{n},\qquad F_1=\frac{2PR}{P+R}.
$$

记 $G_{\mathrm{cov}}$ 为被检索片段覆盖的金标准 claim 集合，$C_{\mathrm{rel}}$ 为含至少一条金标准 claim 的检索片段集合，则检索器侧

$$
\mathrm{CR}=\frac{\lvert G_{\mathrm{cov}}\rvert}{n},
\qquad
\mathrm{CP}=\frac{\lvert C_{\mathrm{rel}}\rvert}{k}.
$$

这里 CP 是块级查准率，与 RAGAS 在相关位置平均查准率的 context precision 不同。生成器侧令 $V$ 为检索片段中出现的金标准 claim 集合，$U\subseteq V$ 为其中也出现在回答中的 claim；令 $M_+$、$M_-$ 为回答中正确与错误的 claim 集合，$R_{\mathrm{rel}}$、$R_{\mathrm{irr}}$、$R_{\varnothing}$ 分别为被相关片段、无关片段、任何片段都不蕴含的回答 claim 集合，则

$$
\mathrm{CU}=\frac{\lvert U\rvert}{\lvert V\rvert},\qquad
\mathrm{NS}_{\mathrm{rel}}=\frac{\lvert M_-\cap R_{\mathrm{rel}}\rvert}{m},\qquad
\mathrm{NS}_{\mathrm{irr}}=\frac{\lvert M_-\cap R_{\mathrm{irr}}\rvert}{m},
$$

$$
\mathrm{Hallu}=\frac{\lvert M_-\cap R_{\varnothing}\rvert}{m},
\qquad
\mathrm{SK}=\frac{\lvert M_+\cap R_{\varnothing}\rvert}{m}.
$$

CU 衡量有效证据被生成器用上的比例；NS 分开“被相关噪声”与“被无关片段”带偏；Hallu 是凭空添加的错误 claim；SK 是不靠证据答对的比例。于是“没检到”（CR/CP 低）、“检到没用对”（CR 高、CU 低）、“用了用错”（NS 高）、“自己编”（Hallu 高）落入不同格子。指标依赖拆分器、蕴含裁判、片段切分与 $k$，报告须附版本。

```text
输入: 查询集 D；检索/生成器 A、B；评测器 J；金标准 claim/证据；k
输出: 四格 Acc、主效应、DiD、PPI 估计、RAGChecker 诊断与区间
1. 固定 D、语料快照、切块、k、提示与评测器；核查标签来源
2. 若做 2x2: 对 (R,G) in {A,B}x{A,B} 跑四种配对，得 Y_ij
3.   Delta_R(G_j)=Y_Aj-Y_Bj；Delta_G(R_i)=Y_iA-Y_iB；DiD=Y_AA-Y_BA-Y_AB+Y_BB
4.   按查询配对记录；bootstrap/McNemar 估计区间与交互显著性
5. 若用 ARES: 合成查询得预测 f；小批人工得 y；theta=mean(f)+(1/n)sum(y-f)
6.   逐维度报告，检查残差均值/方差与合成-真实分布差
7. 若用 RAGChecker: 拆 claim、蕴含判定；算 P/R/F1、CR、CP、CU、NS、Hallu、SK
8. 报告查询分布、标注来源、裁判/提示版本、样本量与配对结构
复杂度: 2x2 四次系统运行；ARES 另计 N 次裁判+n 次人工；RAGChecker 计 (n+m) 次判定
```

## 手算示例

以下数字均为教学构造，不代表论文实测。

**2x2 配对与交互。** 设 200 条查询，四格端到端正确率为：

| 检索器 | 生成器 A | 生成器 B |
| --- | --- | --- |
| 检索器 A | 0.62 | 0.50 |
| 检索器 B | 0.58 | 0.54 |

固定生成器 A，检索器 A 相对 B 的效应 $\Delta_R(G_A)=0.62-0.58=0.04$；固定生成器 B 则为 $\Delta_R(G_B)=0.50-0.54=-0.04$，方向翻转。平均检索主效应为 $(0.04-0.04)/2=0$。交互项

$$
\mathrm{DiD}=(0.62-0.58)-(0.50-0.54)=0.04-(-0.04)=0.08.
$$

生成器侧：固定检索器 A，生成器 A 比 B 高 $0.12$；固定检索器 B，高 $0.04$；平均 $\bar\Delta_G=0.08$。若只比较“A 配 A”与“B 配 B”，会得到“系统 A 高 8 个点”，却不知道这 8 个点恰好等于生成器平均优势，而检索器平均优势为 0；交叉配对还显示检索器优势在生成器 B 下反转。统计上，若四格各 200 条独立样本且 $p\approx0.55$，单格方差约 $0.55\times0.45/200=0.00124$、标准误约 0.0352，交互项标准误约 $\sqrt{4\times0.00124}\approx0.0704$，0.08 仅约 1.14 个标准误，95% 区间约 $[-0.058,0.218]$，不能仅凭 8 个点断言交互存在；同批查询重复使用时应用配对 McNemar 或 bootstrap。

**ARES/PPI 估计。** 设合成查询 $N=1000$，裁判平均分 $\bar f=0.72$；随机抽 $n=100$ 条人工标注，人工与裁判差值均值 $\bar d=0.03$、差值标准差 $s_d=0.10$，则

$$
\hat\theta_{\mathrm{PPI}}=0.72+0.03=0.75,
\qquad
\widehat{\mathrm{SE}}=\frac{0.10}{\sqrt{100}}=0.01,
\qquad
95\%\ \text{CI}=0.75\pm1.96\times0.01=[0.7304,0.7696].
$$

若只看 100 条人工标注且人工分标准差约 $0.25$，朴素标准误为 $0.025$，区间约 $[0.701,0.799]$；PPI 把宽度从约 0.098 缩到 0.039。前提是裁判残差小、标注随机、合成分布即目标分布；若难例在人工样本占 30% 而合成集仅 10%，估计偏向难例。

**RAGChecker claim 诊断。** 设金标准答案 $n=5$ 条 claim；检索 $k=5$ 个片段，其中 3 个片段含金标准 claim，共覆盖 4 条金标准 claim；回答 $m=6$ 条 claim：4 条匹配金标准，1 条是相关片段可支持但金标准未列的额外正确 claim，1 条不被任何片段蕴含。则

$$
P=\frac{4}{6}\approx0.6667,\quad R=\frac{4}{5}=0.8,\quad
F_1=\frac{2\times0.6667\times0.8}{0.6667+0.8}\approx0.7273,
$$

$$
\mathrm{CR}=\frac{4}{5}=0.8,\quad \mathrm{CP}=\frac{3}{5}=0.6,\quad
\mathrm{CU}=\frac{4}{4}=1.0,\quad \mathrm{Hallu}=\frac{1}{6}\approx0.1667.
$$

5 条正确 claim 均有片段支持，故 $\mathrm{SK}=0$；错误 claim 不被任何片段蕴含，故 NS 均为 0。诊断是生成器对检索到的 4 条有效 claim 全部用上（CU = 1.0），但检索漏 1 条金标准 claim（CR = 0.8）并混入 2 个无关片段（CP = 0.6），生成器还多编 1 条无依据 claim（0.1667）。若把回答压成“只有一个词的正确 claim”来刷精确率，则 $P=1$、$R=0.2$、$F_1=0.3333$，端到端仍不可能正确，因此必须同时看 P、R、F1。

## 对比、变体与权衡

| 方法/口径 | 回答的问题 | 成本 | 输出 | 主要局限 |
| --- | --- | --- | --- | --- |
| 端到端正确率 | 最终答对比例 | 答案真值/裁判；每查询一次完整流水线 | 单点总分 | 混合检索、生成与先验 |
| 成对胜率 | A 相对 B 常被偏好多少 | 裁判与提示；需交换顺序 | 相对分 | 依赖对手、裁判与位置 |
| 2x2 交叉配对 | 组件主效应与交互 | 4 组运行 | 主效应、DiD | 仅两组水平；接口约束 |
| ARES | 多维度表现与区间 | 合成查询 + 少量人工 | 三维分数与 PPI 区间 | 合成分布偏离真实流量 |
| RAGChecker | claim 级检索/生成诊断 | 金标准 claim 与裁判 | P/R/F1、CR、CP、CU、NS、Hallu、SK | 依赖抽取与裁判；跨域需验证 |
| RAGAS 系列（对照） | 声明支持与答案相关 | 免参考指标 + 裁判 | 忠实度、相关性、上下文 P/R | 不分离组件因果；见第 2 单元 |

| 基准 | 查询/领域 | 语言与构成 | 标注来源 | 用途与边界 |
| --- | --- | --- | --- | --- |
| RAGBench | 5 个工业领域，10 万条 | 工业语料 | TRACe 标签（预印本，2024） | 领域可解释评估；不覆盖实时动态事实 |
| TREC RAG | 真实用户查询与共享语料 | 英文共享任务 | TREC 人类协议（评测项目，2024） | 真实查询分布；年份与批次须对齐 |
| MultiHop-RAG | 新闻多跳查询与证据 | 英文新闻 | 金标准与证据（同行评议，COLM 2024） | 测跨文档多跳；单跳分数不可直比 |
| CRUD-RAG | 中文多场景（增删改查） | 中文多类文本 | 多组件评估（同行评议，2025） | 测中文场景；跨语言不可直接迁移 |

选择取决于“想回答什么”：只比较完整产品时端到端正确率与胜率成本最低但归因弱；要决定投资检索还是生成，用 2x2 配对或 oracle-context 对照；接口不可拆或预算不允许四组运行时，用 RAGChecker 在现有日志诊断；没有金标准且标注预算极低时，ARES 式合成与 PPI 有吸引力，但须用真实小样本验证分布与残差。报告都应列模型、提示、$k$、裁判、标签来源与区间，否则跨基准总分不可横比。

## 误区、反例与失效条件

1. **误区：两套系统端到端分差就是组件差异。** “A 配 A”0.62 对“B 配 B”0.54 差 8 个点，但生成器平均主效应本身是 8 个点，检索器平均主效应为 0；换一组检索器结论会翻转。失效条件是只跑各自配套单组、没有交叉对照；应补 2x2 或 oracle-context 对照并报告交互项与配对区间。

2. **误区：换更好的检索器在任何生成器上都能加分。** 同一四格中检索器 A 对 B 的效应在生成器 A 下 +0.04、在生成器 B 下 -0.04；生成器不会利用新增证据或片段顺序触发截断时，检索改进可能没有收益。失效条件是把单配对差异当普适排序；需在目标生成器复测，并看 CU 与 CR 是否同时改善。

3. **误区：ARES 的高分与窄区间就是对真实用户的保证。** PPI 无偏性要求合成与真实查询同分布、标注随机、残差方差有限；难例占比低时区间会低估真实误差。裁判用合成数据微调，可能忽略真实用户的短查询、错别字或领域术语。失效现象是“合成集 0.84，线上抽检 0.70”；应在真实日志再抽小批人工标注，分层检查残差均值与方差。

4. **误区：claim precision 高或匹配金标准就是回答好、事实对。** 回答只写一条正确 claim 时 $P=1$、$R=0.2$；堆无关 claim 会拉低 precision 却不提升完整性。且这些指标只比较回答与金标准/上下文，金标准有错时忠实复述仍得高分。失效条件是不看 recall/F1、把“金标准即真理”当假设；应同时报 P/R/F1 并抽检金标准与裁判一致性。

5. **误区：成对胜率可跨裁判、对手与提示直接比较。** 胜率依赖对手强弱、裁判提示、展示顺序、长度与引用格式；对弱对手 80% 的系统换强对手可能只有 45%，绝对正确率未必大变。失效条件是只给总胜率而无对手描述、裁判版本、顺序交换与平局处理；应公开完整配对、位置交换稳定性、平局率与区间。

6. **误区：不同基准的端到端分数可直接排座次。** TREC RAG 的真实查询、RAGBench 的工业域、MultiHop-RAG 的新闻多跳与 CRUD-RAG 的中文场景，在分布、答案粒度与标注者上均不同；名次变化不表示能力跳跃。失效条件是把跨基准平均当普适能力；应在报告分布与标注来源后于目标域留出集复测。

## 前沿与开放问题

端到端评估走向自动评估与细粒度归因，代表工作证据类型不同：

- **ARES**（[ARES 论文](source:ares-2023)，同行评议，NAACL 2024；arXiv 2023）提出 context relevance、answer faithfulness、answer relevance 三维自动评估，用合成数据微调轻量裁判并以少量人工标注做 PPI 区间；在 KILT、SuperGLUE、AIS 的 8 个知识密集任务上报告结果。开放问题是合成-真实分布差、长上下文裁判可靠性与 PPI 非随机抽样偏差。
- **RAGChecker**（[RAGChecker 论文](source:ragchecker-2024)，同行评议，NeurIPS 2024）提出 claim 级诊断指标，在 8 个 RAG 系统上展示检索器/生成器分解，并报告与人类判断相关性优于已有指标。开放问题是抽取与蕴含误差传播、跨语言迁移、多轮 Agentic RAG 归因。
- **RAGBench**（[RAGBench 论文](source:ragbench-2024)，预印本，arXiv 2024）提供 10 万条工业样本与 TRACe 标签；论文报告微调 RoBERTa 优于若干 LLM 评估方法。开放问题是数据授权、标签一致性与跨域泛化。
- **TREC 2024 RAG Track**（[TREC RAG](source:trec-rag)，评测项目，2024）以真实用户查询与共享语料组织评测；开放问题是评估成本、裁判与人工一致性、跨年度查询漂移。
- **MultiHop-RAG**（[MultiHop-RAG 论文](source:multihop-rag-2024)，同行评议，COLM 2024）与 **CRUD-RAG**（[CRUD-RAG 论文](source:crud-rag-2024)，同行评议，ACM TOIS 2025；arXiv 2024）补新闻多跳与中文多场景；开放问题是中间步骤归因、中文覆盖与跨语言可比性。

未解问题还包括生产流量分布未知时的指标估计、交互项与路由/重排联合优化、不调用 $k$ 次生成器的 claim 诊断，以及有成本预算的 Pareto 比较；它们与领域噪声、动态事实和弃答测量相连（见 [领域、多跳、噪声与生产监控](unit:ev.eval.rag.domain)）。

## 自测与面试追问

以下题目用于自测，不是企业真题。

1. **概念题：** 用公式说明端到端正确率为何混合检索与生成误差，列出三个必报中间量。
   要点：$\mathrm{Acc}=p a_1+(1-p)a_0$；报 $p$、gold-context 正确率 $a_1$、closed-book 正确率 $a_0$，并交代评测器与 $k$。

2. **计算题：** $Y_{AA}=0.70$、$Y_{AB}=0.58$、$Y_{BA}=0.60$、$Y_{BB}=0.56$（第一下标检索器、第二生成器）。求主效应与 DiD。
   要点：$\Delta_R(G_A)=0.10$、$\Delta_R(G_B)=0.02$，平均 0.06；$\Delta_G(R_A)=0.12$、$\Delta_G(R_B)=0.04$，平均 0.08；$\mathrm{DiD}=0.08$，说明检索器在生成器 A 下收益更大，是否显著看配对区间与样本量。

3. **推导题：** 写出 PPI 均值估计的期望与近似方差，说明三个假设。
   要点：期望 $\mathbb{E}[y]$，需标注随机且与合成分布一致或 $f$ 不依赖 $y$；方差约 $\sigma_{y-f}^2/n+\sigma_f^2/N$；另需残差方差有限、合成分布代表目标、预测在标注外可计算。

4. **诊断题：** RAGChecker 的 CR = 0.85、CP = 0.75、CU = 0.55、Hallu = 0.12、NS_rel = 0.08、NS_irr = 0.05。主要瓶颈与下一步实验？
   要点：检索覆盖尚可但 CU 仅 0.55，约一半有效证据没用上，是生成器利用不足信号；做“同一检索结果 + 改提示/模型”对照，检查位置、截断与排序，用 gold-context 看生成器上限。

5. **设计题：** 只有 300 条人工标注、真实日志分布未知，设计 ARES + RAGChecker 季度评估方案与报告字段。
   要点：先按日志分层抽样小批真实查询检验合成集差异；ARES 做大样本维度分数与 PPI 区间，人工标注校准裁判与估计残差；RAGChecker 做子集 claim 诊断；报告抽样权重、合成/真实比例、裁判与提示版本、$k$ 与切块、P/R/F1/CR/CP/CU/NS/Hallu、区间及外推边界。

## 参考资料与覆盖检查

- [ARES](source:ares-2023)（同行评议，NAACL 2024）：合成查询、轻量裁判与 PPI 区间。
- [RAGChecker](source:ragchecker-2024)（同行评议，NeurIPS 2024）：claim 级总体、检索器与生成器指标。
- [RAGBench](source:ragbench-2024)（预印本，arXiv 2024）：10 万条、5 个工业领域与 TRACe 标签。
- [TREC 2024 RAG Track](source:trec-rag)（评测项目，2024）：真实用户查询、共享语料与评估协议。
- [MultiHop-RAG](source:multihop-rag-2024)（同行评议，COLM 2024）：新闻多跳查询、答案与证据。
- [CRUD-RAG](source:crud-rag-2024)（同行评议，ACM TOIS 2025；arXiv 2024）：中文多场景 RAG 基准。

### 覆盖检查与边界

本单元覆盖：端到端正确率/胜率混合误差分解；ARES 合成查询/裁判/PPI；RAGChecker 的 claim 级总体与组件分解；受控对照与交互项；RAGBench、TREC RAG、MultiHop-RAG、CRUD-RAG 的分布与标注来源要求。边界：检索指标与 BEIR/MTEB/BRIGHT 见 [检索指标：recall@k、MRR、nDCG 与基准](unit:ev.eval.rag.retrieval)；RAGAS 维度与裁判偏差见 [忠实性与上下文相关：RAGAS 系列指标](unit:ev.eval.rag.faithfulness)；CRAG 领域/动态事实、弃答、噪声投毒与监控见 [领域、多跳、噪声与生产监控](unit:ev.eval.rag.domain)。评测集与线上回放归 [信息检索与 RAG 评估](topic:app.rag.eval)，统计推断归 [统计显著性与不确定性](topic:ev.eval.stats)，裁判校准归 [LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge)。

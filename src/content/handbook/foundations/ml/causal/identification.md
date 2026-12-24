---
uid: fnd.ml.causal.identification
kind: unit
title: 潜在结果、识别假设与 do-演算
description: 从 Neyman–Rubin 潜在结果出发推导随机化、后门/前门调整、工具变量、断点回归与双重差分的识别公式，并逐项检查 SUTVA、一致性、正性与可忽略性等不可检验假设。
order: 2
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

[因果图、d-分离与结构因果模型](unit:fnd.ml.causal.graphs) 给了我们“因果效应是什么”的语义，但没有回答更实际的问题：**手里的观测数据或实验数据，究竟能不能唯一确定这个效应？** 一个社区观察研究发现“参加职业培训的人收入更高”，但这可能是培训的效果，也可能是本来更有能力的人更愿意参加；一个新药试验给患者分配了新药，但有人没按时服药；一个平台在用户活跃度超过阈值后发放优惠券，想比较阈值两侧的用户；两个地区在政策实施前后都有变化，想扣除共同趋势。对应到统计语言，就是：目标因果量能否写成观测分布的泛函？需要哪些不可由数据单独检验的假设？如果假设不成立，会偏多少？

这个问题先于任何估计器。把“识别”（identification）与“估计”（estimation）分开，是因果推断最关键的纪律：识别问的是无限样本下、给定假设时目标量是否唯一确定；估计问的是有限样本下如何构造无偏/一致/有效的统计量。如果识别失败，再复杂、再精确的机器学习模型只是更精确地估计了一个错误的量。

**历史脉络。** 潜在结果的思想可追溯到 Neyman 1923 年关于随机化实验的论文，Rubin 1974 年将其系统化为处理效应模型；Fisher 与 Neyman 的随机化、区组与整群设计传统奠定了实验识别的基础。Pearl 1995 年的 Biometrika 论文与 2009 年教材给出因果图、后门/前门准则与 do-演算，把图结构与分布层识别公式联系起来；Rosenbaum 与 Rubin 1983 年把倾向得分引入观测研究，Robins 与 Hernán 的 g-方法传统系统化了正性、可交换性与敏感性分析。工具变量、断点回归与双重差分则在计量经济学与政策评估中各自发展成识别策略。本单元结束时，你应能：

- 用潜在结果定义 ATE、ATT、CATE 与 LATE，并解释 SUTVA、一致性、正性与条件可交换性；
- 解释随机实验为何识别因果效应，以及区组随机化、整群随机化与非依从分别改变什么；
- 写出并推导后门调整公式、前门公式与 do-演算三条规则的使用条件；
- 推导工具变量的 Wald 比与 LATE，说明断点回归与双重差分的识别假设与局限；
- 对给定因果图或研究设计判断是否可识别，并识别需要做哪些敏感性分析与证伪检验。

边界说明：本单元聚焦**识别**与识别公式；倾向得分、匹配、IPW、双重稳健、元学习器与置信区间等有限样本估计方法放在 [因果效应估计、元学习器与双重稳健](unit:fnd.ml.causal.estimation)。随机实验的对照设计、区组与消融细节属于 [对照实验、消融与混杂](topic:ev.res.experiment)；分布偏移下的统计修正属于 [分布偏移、鲁棒性与 OOD 泛化](topic:fnd.ml.shift)，本单元不重复。因果发现（从数据学图）放在 [因果发现、因果表示学习与稳健性](unit:fnd.ml.causal.discovery)。

## 先修与直觉

先修包括 [条件概率与贝叶斯推断](unit:fnd.math.probability.bayes-conditioning) 中的条件期望与全概率公式，[因果图、d-分离与结构因果模型](unit:fnd.ml.causal.graphs) 中的 DAG、截断分解与 do-算子，以及 [模型评估与统计推断](topic:fnd.ml.statistics) 中的抽样偏差、置信区间与假设检验。若想先建立实验设计的直觉，可浏览 [对照实验、消融与混杂](topic:ev.res.experiment)。

**潜在结果的直觉。** 对每个个体同时想象两个平行世界：接受处理的 $Y_i(1)$ 与不接受处理的 $Y_i(0)$。因果效应就是这两个世界之差；但现实中每人只处于其中一个世界，另一个永远缺失。于是因果推断被重述为一个带有结构性缺失的缺失数据问题：**我们能否在某种“可交换性”假设下，用被观测到的那一半世界去修补未被观测到的那一半？** 随机化之所以强大，是因为抛硬币独立于两个潜在结果，所以处理组的 $Y(0)$ 分布在期望上等于对照组的 $Y(0)$ 分布；观测研究之所以困难，是因为处理往往由人、医生或平台按与潜在结果相关的因素决定。

**图的直觉。** 在 DAG 中，让处理 $T$ 与结局 $Y$ 之间除因果路径外的“后门路径”全部被一组处理前变量 $Z$ 阻断，就像在混杂通道上装上阀门；只要 $Z$ 不包含处理的后代，条件化 $Z$ 后，处理在每一层内就像被随机分配一样。若后门路径无法观测或无法阻断，就需要寻找别的识别装置：中介变量（前门）、外部冲击（工具变量）、阈值规则（断点）或时间前后的对照（双重差分）。

直觉的边界在于：这些“像随机”的论证都依赖**不可检验或只能部分检验的假设**。后门准则需要知道所有相关混杂都已观测；工具变量需要排除限制；断点回归需要潜在结果在阈值处连续；双重差分需要平行趋势。数据无法证明这些假设，只能做证伪性检查与敏感性分析，或通过设计（随机化、鼓励设计、断点规则）让假设更可信。

<figure class="theory-figure">
<svg viewBox="0 0 700 270" role="img" aria-labelledby="ident-title ident-desc" xmlns="http://www.w3.org/2000/svg">
<title id="ident-title">因果识别的四条常见路径</title>
<desc id="ident-desc">四个并排面板分别表示后门调整、前门调整、工具变量与断点回归的基本图结构：后门用观测混杂 Z 阻断 T 与 Y 的反向路径；前门用中介 M 连接 T 到 Y 且混杂 U 不直接连 M；工具变量 Z 只通过 T 影响 Y；断点回归用阈值 R 决定处理。</desc>
<defs>
<marker id="id-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker>
</defs>
<g font-family="sans-serif" font-size="13" fill="#152234" stroke-width="1.7" stroke="#586779" fill-opacity="1">
<g transform="translate(5 0)">
<circle cx="70" cy="40" r="15" fill="none"/><text x="70" y="45" text-anchor="middle" stroke="none">Z</text>
<circle cx="70" cy="150" r="15" fill="none"/><text x="70" y="155" text-anchor="middle" stroke="none">T</text>
<circle cx="170" cy="150" r="15" fill="none"/><text x="170" y="155" text-anchor="middle" stroke="none">Y</text>
<line x1="70" y1="55" x2="70" y2="133" marker-end="url(#id-arrow)"/>
<line x1="85" y1="150" x2="153" y2="150" marker-end="url(#id-arrow)"/>
<line x1="85" y1="43" x2="163" y2="138" marker-end="url(#id-arrow)"/>
<text x="120" y="200" text-anchor="middle" stroke="none" font-size="12">后门：调整 Z</text>
</g>
<g transform="translate(180 0)">
<circle cx="70" cy="40" r="15" fill="none"/><text x="70" y="45" text-anchor="middle" stroke="none">U</text>
<circle cx="25" cy="150" r="15" fill="none"/><text x="25" y="155" text-anchor="middle" stroke="none">T</text>
<circle cx="115" cy="150" r="15" fill="none"/><text x="115" y="155" text-anchor="middle" stroke="none">M</text>
<circle cx="205" cy="150" r="15" fill="none"/><text x="205" y="155" text-anchor="middle" stroke="none">Y</text>
<line x1="55" y1="65" x2="35" y2="133" marker-end="url(#id-arrow)"/>
<line x1="85" y1="65" x2="195" y2="133" marker-end="url(#id-arrow)"/>
<line x1="40" y1="150" x2="98" y2="150" marker-end="url(#id-arrow)"/>
<line x1="130" y1="150" x2="188" y2="150" marker-end="url(#id-arrow)"/>
<text x="115" y="200" text-anchor="middle" stroke="none" font-size="12">前门：经 M</text>
</g>
<g transform="translate(400 0)">
<circle cx="60" cy="150" r="15" fill="none"/><text x="60" y="155" text-anchor="middle" stroke="none">Z</text>
<circle cx="130" cy="150" r="15" fill="none"/><text x="130" y="155" text-anchor="middle" stroke="none">T</text>
<circle cx="200" cy="150" r="15" fill="none"/><text x="200" y="155" text-anchor="middle" stroke="none">Y</text>
<circle cx="130" cy="50" r="15" fill="#d18a28" fill-opacity="0.25" stroke="#d18a28"/><text x="130" y="55" text-anchor="middle" stroke="none">U</text>
<line x1="75" y1="150" x2="113" y2="150" marker-end="url(#id-arrow)"/>
<line x1="145" y1="150" x2="183" y2="150" marker-end="url(#id-arrow)"/>
<line x1="125" y1="65" x2="125" y2="133" marker-end="url(#id-arrow)"/>
<text x="130" y="200" text-anchor="middle" stroke="none" font-size="12">工具变量 Z</text>
</g>
<g transform="translate(565 0)">
<circle cx="55" cy="150" r="15" fill="none"/><text x="55" y="155" text-anchor="middle" stroke="none">R</text>
<circle cx="130" cy="150" r="15" fill="none"/><text x="130" y="155" text-anchor="middle" stroke="none">T</text>
<circle cx="200" cy="150" r="15" fill="none"/><text x="200" y="155" text-anchor="middle" stroke="none">Y</text>
<line x1="70" y1="150" x2="113" y2="150" marker-end="url(#id-arrow)"/>
<line x1="145" y1="150" x2="183" y2="150" marker-end="url(#id-arrow)"/>
<line x1="48" y1="165" x2="48" y2="185" stroke="#057465"/>
<text x="95" y="45" text-anchor="middle" stroke="none" font-size="12" fill="#057465">R ≥ c 才处理</text>
<text x="130" y="200" text-anchor="middle" stroke="none" font-size="12">断点 R = c</text>
</g>
</g>
</svg>
<figcaption>

图 1：四类常见识别策略的结构直觉。后门靠观测混杂把反向路径切断；前门在无法观测 $U$ 时借用中介 $M$ 作为信息通道；工具变量 $Z$ 只通过处理 $T$ 影响结局（排除限制）；断点回归利用阈值两侧处理概率的跳变，只识别阈值附近的局部效应。

</figcaption>
</figure>

## 定义、符号与假设

### 潜在结果框架

设 $T_i\in\{0,1\}$ 为处理（可推广到多值或连续 $t$），$Y_i$ 为观测结局，$X_i$ 为处理前协变量。对每个个体定义两个潜在结果 $Y_i(0),Y_i(1)$，并称它们与外生特征一起构成潜在结果的实现。观测一致性写作

$$
Y_i = T_i Y_i(1)+(1-T_i)Y_i(0).
\tag{1}
$$

个体处理效应 $\tau_i=Y_i(1)-Y_i(0)$ 一般不可观测。常用的总体因果量有：

$$
\begin{aligned}
\text{ATE}&=\mathbb{E}\big[Y(1)-Y(0)\big],\\
\text{ATT}&=\mathbb{E}\big[Y(1)-Y(0)\mid T=1\big],\\
\text{CATE}(x)&=\mathbb{E}\big[Y(1)-Y(0)\mid X=x\big],\\
\text{LATE}&=\mathbb{E}\big[Y(1)-Y(0)\mid \text{complier}\big],
\end{aligned}
\tag{2}
$$

其中 complier 是在工具变量部分定义的人群。还有未处理者平均效应 ATC、重叠权重目标 ATO 等；选择哪个量取决于政策问题：给所有人推广看 ATE，只对已接受处理的人群评估看 ATT，做个体化决策看 CATE。

**识别。** 设观测数据分布为 $P_{\text{obs}}$，假设集合为 $\mathcal A$。称参数 $\theta(P)$ 在 $\mathcal A$ 下可识别，如果对所有满足 $\mathcal A$ 且 $P_{\text{obs}}$ 相同的 $P,P'$，都有 $\theta(P)=\theta(P')$。换言之，识别公式只使用观测分布（或实验设计已知的分配机制）与假设，不使用潜在结果本身。识别与估计的区别是：前者是分布层唯一性，后者是样本统计量及其抽样性质。

**SUTVA（稳定单位处理值假设）。** 包括两点：其一，**无干扰**：个体 $i$ 的潜在结果只依赖自己的处理，不依赖其他人的处理，即 $Y_i(t_1,\dots,t_n)=Y_i(t_i)$；其二，**处理版本唯一/一致性**：若有多种版本的处理（不同剂量、不同药物、不同数据配比），则观测到的 $Y_i$ 等于对应版本的潜在结果，不能把不同版本混为同一个 $T=1$。SUTVA 往往被默认，但在疫苗、推荐系统、社交网络、共享预训练数据的 LLM 实验中经常被破坏。

**一致性、正性与条件可交换性。** 在观测数据中，识别 ATE 最常用的三项假设是：

- **一致性（consistency）**：$T=t\Rightarrow Y=Y(t)$，与 (1) 相同；
- **条件可交换性/可忽略性（conditional exchangeability / unconfoundedness）**：
  $$
  \big(Y(0),Y(1)\big)\perp T\mid X;
  \tag{3}
  $$
- **正性/重叠（positivity / overlap）**：
  $$
  0 < e(X) < 1,\qquad e(X)=P(T=1\mid X),
  \tag{4}
  $$
  几乎处处成立。正性保证每个 $X$ 层内同时有处理组与对照组可供比较；若存在 $e(x)=0$ 或 $1$ 的区域，则该区域没有反事实支持，只能在限制人群或外推假设下讨论。

条件可交换性 (3) 有时用较弱版本：均值可交换 $\mathbb{E}[Y(t)\mid T=1,X]=\mathbb{E}[Y(t)\mid T=0,X]$ 对所有 $t$；对 ATE 与线性模型，均值可交换足够，对分布效应则需要全分布可交换。它无法由观测数据单独检验，因为 $Y(0)$ 在 $T=1$ 组不可见。

### 图上的识别准则

**后门准则。** 对处理 $T$ 与结局 $Y$，称节点集合 $Z$（不含 $T,Y$）满足后门准则，如果：

1. $Z$ 中没有任何节点是 $T$ 的后代；
2. $Z$ 阻断了所有从 $T$ 到 $Y$ 的、以指向 $T$ 的箭头开始的后门路径。

则 $P(y\mid do(t))$ 可由观测分布识别为**后门调整公式**（也称 g-formula）：

$$
P\big(y\mid do(t)\big)=\sum_{z}P(y\mid t,z)\,P(z).
\tag{5}
$$

若目标是条件效应 $\mathbb{E}[Y\mid do(t),X=x]$，把 $X$ 放入条件或在相应层内应用公式。

**前门准则。** 若存在中介集合 $M$ 满足：

1. $M$ 截断所有从 $T$ 到 $Y$ 的有向路径；
2. 从 $T$ 到 $M$ 没有未被阻断的后门路径；
3. 从 $M$ 到 $Y$ 的所有后门路径都被 $T$ 阻断；

则

$$
P\big(y\mid do(t)\big)
=\sum_{m}P(m\mid t)\sum_{t'}P(y\mid m,t')\,P(t').
\tag{6}
$$

这里 $M$ 通常是个体可观测的中介变量，如吸烟研究中的“焦油沉积”，其关键价值是即使存在未观测混杂 $U$（同时影响 $T$ 与 $Y$），仍能通过 $M$ 的中介通路识别效应。

**do-演算。** 上一单元给出了三条规则，这里复述其图条件（$G_{\overline X}$ 删指向 $X$ 的边，$G_{\underline X}$ 删从 $X$ 出发的边）：

$$
\begin{aligned}
P(y\mid do(x),z,w)&=P(y\mid do(x),w) &&\text{若 }(Y\perp Z\mid X,W)_{G_{\overline X}},\\
P(y\mid do(x),do(z),w)&=P(y\mid do(x),z,w) &&\text{若 }(Y\perp Z\mid X,W)_{G_{\overline X\,\underline Z}},\\
P(y\mid do(x),do(z),w)&=P(y\mid do(x),w) &&\text{若 }(Y\perp Z\mid X,W)_{G_{\overline X\,\overline{Z(W)}}}.
\end{aligned}
\tag{7}
$$

其中 $Z(W)$ 是 $G_{\overline X}$ 中不是 $W$ 祖先的 $Z$ 节点。三条规则对因果 DAG 识别是完备的：如果 $P(y\mid do(x))$ 不可识别，就不存在仅通过规则 (7) 把干预消去的推导。后门公式对应规则 2（行动/观测交换）加 $P(z\mid do(t))=P(z)$；前门公式对应规则 2 与规则 3 的组合。

### 工具变量、断点回归与双重差分

**工具变量（IV）。** 设 $Z$ 为工具变量，$T$ 为内生的二值/连续处理，$Y$ 为结局。对二值 $Z$ 与二值 $T$，定义潜在处理 $T(0),T(1)$ 与潜在结局 $Y(z,t)$。常用假设为：

- **相关性（relevance）**：$Z$ 影响 $T$，即 $\operatorname{Cov}(Z,T)\ne0$ 或 $P(T=1\mid Z=1)\ne P(T=1\mid Z=0)$；
- **独立性**：$Z\perp\big(T(0),T(1),Y(0),Y(1)\big)$（或 $Z$ 与结构方程噪声独立）；
- **排除限制（exclusion）**：$Y(z,t)=Y(t)$ 对所有 $z,t$，即 $Z$ 只通过 $T$ 影响 $Y$；
- **单调性（monotonicity）**：$T_i(1)\ge T_i(0)$ 对所有 $i$，即不存在“逆反者”（defier）；
- 以及一致性、SUTVA。

在这组假设下，Wald 比识别局部平均处理效应：

$$
\text{LATE}=\frac{\mathbb{E}[Y\mid Z=1]-\mathbb{E}[Y\mid Z=0]}
{\mathbb{E}[T\mid Z=1]-\mathbb{E}[T\mid Z=0]}
=\frac{\text{ITT}_Y}{\text{ITT}_T},
\tag{8}
$$

其目标人群是 complier（$T(1)=1,T(0)=0$）。在线性常效应模型 $Y=\alpha+\beta T+U$、$T=\gamma_0+\gamma_1Z+V$ 且 $\mathbb{E}[U\mid Z]=0$ 下，Wald 比等于 $\beta$，也可写成 $\operatorname{Cov}(Z,Y)/\operatorname{Cov}(Z,T)$。

**断点回归（RD）。** 设运行变量 $R$ 与阈值 $c$，处理规则为 $T=\mathbb{1}[R\ge c]$（Sharp RD；Fuzzy RD 中 $P(T=1\mid R=r)$ 在 $c$ 处跳变但不必从 0 到 1）。假设条件期望 $\mathbb{E}[Y(0)\mid R=r]$ 与 $\mathbb{E}[Y(1)\mid R=r]$ 在 $r=c$ 处连续，则在 Sharp RD 下

$$
\tau_{\text{RD}}
=\lim_{r\downarrow c}\mathbb{E}[Y\mid R=r]-\lim_{r\uparrow c}\mathbb{E}[Y\mid R=r]
=\mathbb{E}\big[Y(1)-Y(0)\mid R=c\big].
\tag{9}
$$

Fuzzy RD 的识别量是阈值处结局跳跃与处理概率跳跃之比，形式与 Wald 比相同。RD 只识别**阈值局部**的处理效应，且依赖运行变量不能被个体精确操纵、阈值两侧协变量平滑等假设。

**双重差分（DiD）。** 设有两期 $t=0,1$，处理组 $G=1$ 在 $t=1$ 接受处理，对照组 $G=0$ 始终不受处理；$Y_{it}(0),Y_{it}(1)$ 为潜在结果。假设**平行趋势**：

$$
\mathbb{E}\big[Y_{i1}(0)-Y_{i0}(0)\mid G_i=1\big]
=\mathbb{E}\big[Y_{i1}(0)-Y_{i0}(0)\mid G_i=0\big],
\tag{10}
$$

且无预期（处理前 $t=0$ 不受 $t=1$ 处理影响）、SUTVA 与一致性。则经典的 $2\times 2$ DiD 估计量识别处理组的平均处理效应：

$$
\tau_{\text{DiD}}
=\big(\mathbb{E}[Y_1\mid G=1]-\mathbb{E}[Y_0\mid G=1]\big)
-\big(\mathbb{E}[Y_1\mid G=0]-\mathbb{E}[Y_0\mid G=0]\big)
=\mathbb{E}\big[Y_{i1}(1)-Y_{i1}(0)\mid G_i=1\big].
\tag{11}
$$

多期与交错处理时，双向固定效应回归（TWFE）在异质效应与不同处理时点下可能产生负权重与偏误；应采用稳健的组别-时期估计量（如事件研究、Callaway–Sant'Anna 类方法）或以队列聚合的识别框架。

## 推导：识别公式从哪里来

### 1. 从潜在结果到 g-formula

在一致性 (1)、条件可交换性 (3) 与正性 (4) 下，对 $t\in\{0,1\}$：

$$
\begin{aligned}
\mathbb{E}[Y(t)]
&=\mathbb{E}_X\big[\mathbb{E}[Y(t)\mid X]\big] &&\text{全期望公式}\\
&=\mathbb{E}_X\big[\mathbb{E}[Y(t)\mid T=t,X]\big] &&\text{由 (3) 与正性}\\
&=\mathbb{E}_X\big[\mathbb{E}[Y\mid T=t,X]\big] &&\text{由一致性 (1)}.
\end{aligned}
\tag{12}
$$

因此

$$
\text{ATE}=\mathbb{E}_X\big[\mathbb{E}[Y\mid T=1,X]-\mathbb{E}[Y\mid T=0,X]\big],
\tag{13}
$$

这就是标准化（standardization）/g-formula 的识别形式：先对每个 $X$ 层估计处理组与对照组的结局均值，再在 $X$ 的观测分布上平均。正性在此步不可少：若某 $x$ 处 $P(T=t\mid X=x)=0$，则 $\mathbb{E}[Y\mid T=t,X=x]$ 未定义，无法计算该层的反事实期望。

**随机实验为何是其特例。** 若 $T$ 由独立抛硬币决定，则 $T\perp(Y(0),Y(1))$，即 (3) 取 $X=\varnothing$ 成立；若 $0<P(T=1)<1$，正性也成立。于是 $\mathbb{E}[Y(t)]=\mathbb{E}[Y\mid T=t]$，ATE 就是组间均值差。更一般地，**区组随机化**保证条件于区组 $B$ 的可交换性，识别时对区组做标准化；**整群随机化**在群内存在溢出时会破坏 SUTVA，此时识别的是群水平（或暴露映射）效应，而非个体水平效应；**非依从**使实际接受的处理 $T$ 不等于随机分配的 $Z$，此时随机化识别的是意向治疗效应（ITT），若要识别实际处理效应需借助工具变量假设得到 LATE。

**观测差异的偏差分解。** 若直接比较观测均值，则有

$$
\begin{aligned}
\mathbb{E}[Y\mid T=1]-\mathbb{E}[Y\mid T=0]
&=\underbrace{\mathbb{E}[Y(1)-Y(0)\mid T=1]}_{\text{ATT}}\\
&\quad+\underbrace{\mathbb{E}[Y(0)\mid T=1]-\mathbb{E}[Y(0)\mid T=0]}_{\text{基线选择偏差}}.
\end{aligned}
\tag{14}
$$

第一项是处理组的 ATT；第二项是基线选择偏差 $\mathbb E[Y(0)\mid T=1]-\mathbb E[Y(0)\mid T=0]$，即处理组与对照组在未处理时的潜在结果差异。当处理组本来结局就更高（$Y(0)$ 更大）时，该偏差为正，观测差异会高估处理效应；反之可能低估甚至符号反转。条件可交换性要求在给定 $X$ 后该选择偏差为零，从而可用 $X$ 层内的对照来替代处理组的反事实。

### 2. 后门调整公式的推导

设 $Z$ 满足后门准则。先看 $P(z\mid do(t))$：因为 $Z$ 不是 $T$ 的后代，在 $G_{\overline T}$ 中从 $T$ 到 $Z$ 没有有向路径，干预 $T$ 不改变 $Z$ 的边缘分布，所以

$$
P(z\mid do(t))=P(z).
\tag{15}
$$

其次看 $P(y\mid do(t),z)$。在 $G_{\underline T}$（删除从 $T$ 出发的边）中，从 $T$ 到 $Y$ 的路径只剩下从反向边开始的后门路径；条件 (2) 保证这些路径全被 $Z$ 阻断。于是 $(Y\perp T\mid Z)_{G_{\underline T}}$，由 do-演算规则 2（行动/观测交换）得

$$
P(y\mid do(t),z)=P(y\mid t,z).
\tag{16}
$$

最后用全概率公式在 $do(t)$ 分布下展开：

$$
\begin{aligned}
P(y\mid do(t))
&=\sum_z P(y,z\mid do(t))
=\sum_z P(y\mid do(t),z)P(z\mid do(t))\\
&=\sum_z P(y\mid t,z)P(z).
\end{aligned}
\tag{17}
$$

这就是 (5)。从 SCM 的截断分解也能得到同一结果：若 $U$ 已被 $Z$ 包含且无未观测混杂，则把 (3) 中与 $z$ 有关的因子重排、对非目标变量求和即得 (5)。注意后门准则要求 $Z$ 不含 $T$ 的后代：若把中介变量放入 $Z$，条件化中介会切断部分因果路径，无法恢复总效应；若放入对撞，反而打开额外路径。

后门准则与潜在结果条件可交换性不是逐字等价的，但在具有因果马尔可夫性与忠实性的 DAG 中，调节集 $X$ 满足后门准则对应条件可交换性 $Y(t)\perp T\mid X$；在存在未观测混杂的图中，后门准则直接考察可观测变量 $Z$ 是否足以阻断所有含潜在变量的后门路径，比潜在结果记号更便于发现哪些观测变量组合可行。

### 3. 前门公式的推导

考虑经典前门结构

$$
U\to T,\quad U\to Y,\quad T\to M,\quad M\to Y,
$$

其中 $U$ 未观测，$M$ 是中介，$T\to M$ 无其他混杂（条件 2），且 $M$ 到 $Y$ 的后门路径只有经 $T$ 与 $U$ 的通道（条件 3）。设 $T$ 与 $M$ 的结构方程只带独立噪声，联合分布分解为

$$
P(u,t,m,y)=P(u)\,P(t\mid u)\,P(m\mid t)\,P(y\mid m,u).
\tag{18}
$$

干预 $do(T=t)$ 删除 $U\to T$ 并固定 $T=t$，得到

$$
P(y,m,u\mid do(t))=P(u)\,P(m\mid t)\,P(y\mid m,u).
$$

对 $u$ 求和得到 $P(y,m\mid do(t))=P(m\mid t)\sum_u P(u)P(y\mid m,u)$。记

$$
P(y\mid do(m))=\sum_u P(u)P(y\mid m,u),
\tag{19}
$$

因为干预 $M=m$ 也保留 $U$ 的边缘分布 $P(u)$，并固定 $M$；于是

$$
P(y\mid do(t))=\sum_m P(m\mid t)\,P(y\mid do(m)).
\tag{20}
$$

现在计算 $P(y\mid do(m))$。在 $do(M=m)$ 下，从 $M$ 到 $Y$ 的后门路径经 $T$ 与 $U$；条件 3 表明在观测分布中对 $T$ 做调整即可消除 $U$ 的混杂，即后门公式（以 $M$ 为处理、$T$ 为调整集）给出

$$
P(y\mid do(m))=\sum_{t'}P(y\mid m,t')\,P(t').
\tag{21}
$$

代入 (20) 即得 (6)。这个推导用到 $P(m\mid do(t))=P(m\mid t)$（条件 2：$T\to M$ 无后门混杂）与 $M\to Y$ 的后门可调整性（条件 3）。前门公式直观上把总效应拆成两段：$T\to M$ 的效应由 $P(m\mid t)$ 给出，$M\to Y$ 的效应由调整 $T$ 后的 $P(y\mid m,t')$ 给出，再对 $t'$ 按观测分布加权以消除 $T$ 的分布差异。

### 4. 工具变量的 Wald 比与 LATE

先看线性常效应模型。设

$$
Y=\alpha+\beta T+U,\qquad T=\gamma_0+\gamma_1 Z+V,
$$

其中 $\mathbb{E}[U\mid Z]=0$（由独立性）、$\mathbb{E}[V\mid Z]=0$，且排除限制保证 $Z$ 不直接出现在 $Y$ 方程中。于是

$$
\operatorname{Cov}(Z,Y)=\beta\operatorname{Cov}(Z,T)+\operatorname{Cov}(Z,U)
=\beta\operatorname{Cov}(Z,T),
$$

故 $\beta=\operatorname{Cov}(Z,Y)/\operatorname{Cov}(Z,T)$。对二值 $Z$，$\operatorname{Cov}(Z,Y)/\operatorname{Cov}(Z,T)=\text{ITT}_Y/\text{ITT}_T$，即 (8)。

再看异质效应与二值工具。按 $(T(0),T(1))$ 把总体分为四类：always-taker $(1,1)$、never-taker $(0,0)$、complier $(0,1)$、defier $(1,0)$。单调性排除 defier。由独立性，$Z$ 与类型独立；由排除限制，$Y$ 对 $Z$ 的潜在结果只通过 $T$。计算 ITT：

$$
\begin{aligned}
\mathbb{E}[Y\mid Z=1]
&=p_A\mathbb{E}[Y(1)\mid A]+p_C\mathbb{E}[Y(1)\mid C]+p_N\mathbb{E}[Y(0)\mid N],\\
\mathbb{E}[Y\mid Z=0]
&=p_A\mathbb{E}[Y(1)\mid A]+p_C\mathbb{E}[Y(0)\mid C]+p_N\mathbb{E}[Y(0)\mid N].
\end{aligned}
\tag{22}
$$

两式相减，always 与 never 的项完全抵消：

$$
\text{ITT}_Y=\mathbb{E}[Y\mid Z=1]-\mathbb{E}[Y\mid Z=0]
=p_C\,\mathbb{E}[Y(1)-Y(0)\mid C].
\tag{23}
$$

另一方面，

$$
\text{ITT}_T=\mathbb{E}[T\mid Z=1]-\mathbb{E}[T\mid Z=0]
=p_C\cdot1+p_A\cdot0+p_N\cdot0=p_C.
\tag{24}
$$

相除即得 LATE $=\mathbb{E}[Y(1)-Y(0)\mid C]$。推导清楚显示了 IV 的三个边界：若存在 defier，则 $p_C$ 不再是分母中的净变化；若排除限制失效，$Z$ 直接进入 $Y$ 方程，分子会混入 $Z\to Y$ 的直接效应；若存在未观测混杂影响 $Z$ 与 $Y$，分子会混入 $Z$ 与 $U$ 的相关；若工具很弱，$\text{ITT}_T$ 接近 0，比值方差爆炸且有限样本偏误大。

### 5. 断点回归与双重差分的识别证明

**RD 的极限论证。** 在 Sharp RD 中，对 $r<c$，处理概率为 0，一致性给出 $\mathbb{E}[Y\mid R=r]=\mathbb{E}[Y(0)\mid R=r]$。对 $r\ge c$，$\mathbb{E}[Y\mid R=r]=\mathbb{E}[Y(1)\mid R=r]$。若 $r\mapsto\mathbb{E}[Y(0)\mid R=r]$ 与 $r\mapsto\mathbb{E}[Y(1)\mid R=r]$ 在 $c$ 处连续，则

$$
\begin{aligned}
\lim_{r\uparrow c}\mathbb{E}[Y\mid R=r]
&=\lim_{r\uparrow c}\mathbb{E}[Y(0)\mid R=r]
=\mathbb{E}[Y(0)\mid R=c],\\
\lim_{r\downarrow c}\mathbb{E}[Y\mid R=r]
&=\mathbb{E}[Y(1)\mid R=c].
\end{aligned}
\tag{25}
$$

两式相减得到 (9)。若处理概率在 $c$ 处只从 $p_0$ 跳到 $p_1$（Fuzzy RD），则

$$
\lim_{r\downarrow c}\mathbb{E}[Y\mid R=r]-\lim_{r\uparrow c}\mathbb{E}[Y\mid R=r]
=\big(p_1-p_0\big)\,\mathbb{E}\big[Y(1)-Y(0)\mid R=c\big]
$$

在局部处理效应不随 $r$ 在 $c$ 附近剧烈变化、且处理只通过 $T$ 影响 $Y$ 的条件下成立；两边除以 $p_1-p_0$ 即得 Fuzzy RD 识别式。连续性假设不可直接检验全部（只能看可观测协变量与伪结局是否平滑）；若个体能精确操纵 $R$（如为了达到分数线而修改测试成绩），断点处样本组成会跳变，识别失效。

**DiD 的识别证明。** 对处理组与对照组分别写观测结果。处理前 $t=0$，两组均未处理：$\mathbb{E}[Y_{i0}\mid G=1]=\mathbb{E}[Y_{i0}(0)\mid G=1]$，$\mathbb{E}[Y_{i0}\mid G=0]=\mathbb{E}[Y_{i0}(0)\mid G=0]$。处理后 $t=1$，处理组接受处理、对照组不接受：

$$
\mathbb{E}[Y_{i1}\mid G=1]=\mathbb{E}[Y_{i1}(1)\mid G=1],\qquad
\mathbb{E}[Y_{i1}\mid G=0]=\mathbb{E}[Y_{i1}(0)\mid G=0].
$$

于是处理组的时间差为

$$
\mathbb{E}[Y_{i1}\mid G=1]-\mathbb{E}[Y_{i0}\mid G=1]
=\mathbb{E}[Y_{i1}(1)-Y_{i1}(0)\mid G=1]
+\mathbb{E}[Y_{i1}(0)-Y_{i0}(0)\mid G=1],
$$

对照组的时间差为

$$
\mathbb{E}[Y_{i1}\mid G=0]-\mathbb{E}[Y_{i0}\mid G=0]
=\mathbb{E}[Y_{i1}(0)-Y_{i0}(0)\mid G=0].
$$

两式相减并代入平行趋势 (10)，第二项抵消，剩下 $\mathbb{E}[Y_{i1}(1)-Y_{i1}(0)\mid G=1]$，即处理组的 ATT（若处理在 $t=1$ 对所有处理组同时发生）。平行趋势是反事实假设：它说的是“若处理组没接受处理，其变化会与对照组一样”；数据中只能看到处理前趋势，不能直接验证处理后反事实；预处理期趋势检验功效常低，且“通过”不证明处理后平行。

### 6. 敏感性分析的基本算术

识别假设无法完全检验，敏感性分析要回答：**需要多强的未观测混杂，才能把观测到的效应解释掉？** 以线性模型为例，设真实模型为

$$
Y=\tau T+\beta U+\varepsilon,\qquad T=\gamma U+\eta,
$$

其中 $U$ 未观测，$\varepsilon,\eta$ 与 $U$ 无关且均值为零。把 $Y$ 对 $T$ 做简单回归，其概率极限为

$$
\operatorname{plim}\hat\tau_{\text{OLS}}
=\tau+\beta\frac{\operatorname{Cov}(T,U)}{\operatorname{Var}(T)}
=\tau+\beta\gamma\frac{\operatorname{Var}(U)}{\gamma^2\operatorname{Var}(U)+\operatorname{Var}(\eta)}.
\tag{26}
$$

若将 $U$ 与 $T$ 标准化为方差 1，则 $\operatorname{plim}\hat\tau=\tau+\beta\gamma$。偏误是“混杂对处理影响 $\gamma$”与“混杂对结局影响 $\beta$”的乘积。敏感性分析可报告：要使效应从观测值 $\hat\tau$ 降到 0，$\beta\gamma$ 至少有多大；或反过来，给定合理的 $\beta,\gamma$ 范围，真实 $\tau$ 的可能区间。对二值结局与匹配研究，常用 Rosenbaum 的 $\Gamma$ 界：若匹配对内处理分配几率最多相差 $\Gamma$ 倍，则计算在此范围内 $p$ 值或置信区间最多能移动多少；对风险比，E-value 型指标给出“解释掉观测风险比所需的最小混杂-暴露与混杂-结局关联强度”。这些分析都只是条件性论证，不能证明“没有混杂”。

## 算法机制与复杂度

### 从图到识别公式的流程

给定因果图与目标查询，识别工作可以按以下流程执行：

```text
输入: DAG G=(V,E), 处理 T, 结局 Y, 可观测集合 O, 目标 do(t)
1. 若 G 已知且全部变量可观测:
2.   搜索满足后门准则的调整集 Z ⊆ O \ {T, Y}
3.   若找到: 返回公式 P(y|do(t)) = Σ_z P(y|t,z) P(z)
4.   否则检查前门准则（寻找中介 M 满足三条）
5.   若找到: 返回公式 P(y|do(t)) = Σ_m P(m|t) Σ_{t'} P(y|m,t') P(t')
6.   否则尝试 do-演算规则系统（含潜在变量时用 ID 类算法）
7.   若不可识别: 报告"需额外假设/工具变量/实验"
8. 对识别公式做正性与支撑检查: 所有需条件的分支 P(·)>0
```

**复杂度。** 朴素枚举调整集需要检查 $O(2^{|V|})$ 个子集，每个子集做一次 $O(|V|+|E|)$ 的 d-分离/路径阻断检验；因此朴素算法指数级。实际中可用图算法与工具（如 d-separation 查询、最小充分调整集搜索）降低开销，但问题规模大或含潜在变量时仍应把图结构和变量选择当作建模工作，而非盲目自动化。do-演算的规则系统对可识别查询是完备的；其实现需要反复做图变换与独立性检验，单次查询代价取决于图规模与规则重写次数。前门/后门公式本身的计算成本在识别层面是 $O(|V|)$ 级别的符号检查，真正的数值代价发生在有限样本估计阶段。

**RD/DiD/IV 的数值算法（识别到估计的接口）。**

```text
Sharp RD:
输入: 样本 (R_i, Y_i), 阈值 c, 带宽 h, 核函数 K
1. 取 |R_i - c| ≤ h 的样本
2. 在左右两侧分别拟合局部线性回归 Y ~ a + b (R_i - c)
3. 用两侧截距估计 lim_{r↓c} E[Y|R=r] 与 lim_{r↑c} E[Y|R=r]
4. 输出二者之差; 对 h 做敏感性报告
```

复杂度：局部线性回归一次拟合 $O(nh)$ 范围内样本的线性代数运算，总代价随带宽 $h$ 增大而近似 $O(n)$（所有样本参与），带宽选择通过交叉验证或 MCCrary 操纵检验辅助。IV 的两阶段最小二乘与 DiD 的双向固定效应回归在估计单元里由最小二乘/加权最小二乘实现，时间主要花在矩阵分解上；但在本单元我们只关心识别式是否成立以及分母是否接近零（弱工具）或处理概率跳变是否足够大（Fuzzy RD 的弱识别问题）。

## 手算示例：后门调整、IV 与 DiD

### 示例 1：二值混杂下的后门公式

设观测混杂 $X\in\{0,1\}$，$P(X=1)=0.4$。处理与结局条件概率如下：

| 层 | $P(T=1\mid X)$ | $P(Y=1\mid T=1,X)$ | $P(Y=1\mid T=0,X)$ |
| --- | ---: | ---: | ---: |
| $X=1$ | 0.7 | 0.8 | 0.5 |
| $X=0$ | 0.1 | 0.4 | 0.1 |

先算观测关联。处理概率

$$
P(T=1)=0.4\times0.7+0.6\times0.1=0.28+0.06=0.34.
$$

联合概率

$$
P(T=1,Y=1)=0.4\times0.7\times0.8+0.6\times0.1\times0.4
=0.224+0.024=0.248,
$$

$$
P(T=0,Y=1)=0.4\times0.3\times0.5+0.6\times0.9\times0.1
=0.06+0.054=0.114.
$$

所以

$$
P(Y=1\mid T=1)=\frac{0.248}{0.34}\approx0.7294,\qquad
P(Y=1\mid T=0)=\frac{0.114}{0.66}\approx0.1727,
$$

粗风险差约 $0.5567$。再用后门公式 (5)：

$$
P(Y=1\mid do(T=1))=0.4\times0.8+0.6\times0.4=0.32+0.24=0.56,
$$

$$
P(Y=1\mid do(T=0))=0.4\times0.5+0.6\times0.1=0.20+0.06=0.26.
$$

干预风险差为 $0.30$，正好等于每个 $X$ 层内风险差（$0.3$ 与 $0.3$）的加权平均；粗关联 $0.5567$ 因 $X$ 与 $T$ 正相关且 $X$ 提高结局风险而被放大。注意这里 $\mathbb{E}[Y\mid do(T=1)]\ne\mathbb{E}[Y\mid T=1]$：如果忽略 $X$，把观测条件分布当成干预分布，会把 $0.30$ 的效应误估成 $0.5567$。

### 示例 2：IV 的 LATE 不等于 ATE

设随机化工具 $Z\sim\text{Bernoulli}(1/2)$，人群按 $(T(0),T(1))$ 分为三类，比例与潜在结局如下（排除限制下 $Y=Y(T)$）：

| 类型 | 比例 | $T(0)$ | $T(1)$ | $Y(0)$ | $Y(1)$ | 类型效应 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| complier $C$ | 0.4 | 0 | 1 | 0 | 2 | 2 |
| always $A$ | 0.2 | 1 | 1 | 1 | 1 | 0 |
| never $N$ | 0.4 | 0 | 0 | 3 | 3 | 0 |

先算 ITT。$Z=1$ 时 $C$ 与 $A$ 接受处理，$N$ 不接受：

$$
\mathbb{E}[Y\mid Z=1]=0.4\times2+0.2\times1+0.4\times3=0.8+0.2+1.2=2.2.
$$

$Z=0$ 时只有 $A$ 接受处理：

$$
\mathbb{E}[Y\mid Z=0]=0.4\times0+0.2\times1+0.4\times3=0+0.2+1.2=1.4.
$$

故 $\text{ITT}_Y=0.8$。处理概率：

$$
\mathbb{E}[T\mid Z=1]=0.4+0.2=0.6,\qquad
\mathbb{E}[T\mid Z=0]=0.2,
$$

$\text{ITT}_T=0.4$，Wald 比 $=0.8/0.4=2$，等于 complier 的效应。另一方面总体的 ATE 是

$$
\text{ATE}=0.4\times2+0.2\times0+0.4\times0=0.8,
$$

不等于 LATE；IV 只对“被工具推动而改变处理”的 complier 有效。有趣的是，若直接比较观测到的处理组与对照组：

- $T=1$ 的人群来自 $(Z=1,C)$（概率 $0.5\times0.4=0.2$，均值 2）、$(Z=1,A)$（$0.1$，均值 1）与 $(Z=0,A)$（$0.1$，均值 1），总概率 $0.4$，均值 $\frac{0.2\times2+0.1\times1+0.1\times1}{0.4}=\frac{0.6}{0.4}=1.5$；
- $T=0$ 的人群来自 $(Z=0,C)$（$0.2$，均值 0）、$(Z=0,N)$（$0.2$，均值 3）与 $(Z=1,N)$（$0.2$，均值 3），总概率 $0.6$，均值 $\frac{0+0.6+0.6}{0.6}=2.0$。

观测均值差为 $1.5-2.0=-0.5$，符号与真实效应相反；原因是 always-taker 的基线低、never-taker 的基线高，类型同时决定了处理概率与结局。IV 的 Wald 比 $+2$ 修正了这种选择，但仍只是 LATE。

### 示例 3：DiD 的算术

某政策前处理组与对照组均值均为 10；政策后处理组为 14，对照组为 12。则

$$
\tau_{\text{DiD}}=(14-10)-(12-10)=4-2=2.
$$

若对照组政策后实际为 13，则 $\tau_{\text{DiD}}=4-3=1$。可见 DiD 把对照组的变化当作处理组的反事实时间趋势：若对照组受到与本政策无关的同期冲击（例如宏观周期或另一项政策），平行趋势被破坏，DiD 会把该冲击误归因于处理。实际研究应报告处理前多期事件研究系数，检查是否在政策前已出现趋势差异，并说明处理时点是否交错。

## 对比与权衡：识别策略的假设与失效模式

| 策略 | 识别目标 | 关键假设 | 识别公式 | 可检验/证伪手段 | 典型失效 |
| --- | --- | --- | --- | --- | --- |
| 随机实验 | ATE/ITT | 随机分配、SUTVA、依从/无失访 | $\mathbb{E}[Y\mid T=1]-\mathbb{E}[Y\mid T=0]$ | 平衡性检验、分配机制审计、依从监测 | 非依从、失访、干扰、多重版本 |
| 后门调整 | ATE/ATT/CATE | 条件可交换、正性、一致性、调整集正确 | $\sum_zP(y\mid t,z)P(z)$ | 不可直接检验；安慰剂结局、负对照、敏感性分析 | 未观测混杂、对撞/中介误调、支撑不足 |
| 前门调整 | ATE | 中介截断所有路径、无 T-M 后门、M-Y 后门被 T 阻断 | $\sum_mP(m\mid t)\sum_{t'}P(y\mid m,t')P(t')$ | 部分可检验（中介与结局关系）；不可检验无 U→M | 中介测量误差、直接路径、条件 2 或 3 失效 |
| 工具变量 | LATE | 相关、独立、排除限制、单调性 | $\text{ITT}_Y/\text{ITT}_T$ | 第一阶段 F、过度识别检验（多工具）、安慰剂 | 弱工具、排除限制违约、defier、LATE 外推 |
| 断点回归 | 阈值局部效应 | 运行变量连续、潜在结果连续、无精确操纵 | 左右极限差（Fuzzy 为比值） | 操纵检验、协变量平滑、带宽敏感性、密度检验 | 阈值操纵、其他政策同时跳变、带宽/模型误设 |
| 双重差分 | ATT | 平行趋势、无预期、SUTVA、同质/加权明确 | 组别时间差之差 | 处理前趋势、事件研究、安慰剂组/假处理时点 | 平行趋势失效、交错处理 TWFE 偏误、同期冲击 |

| 调整集选择 | 是否阻断后门 | 是否引入新偏误 | 结论 |
| --- | --- | --- | --- |
| 处理前混杂 $Z$ | 是 | 否 | 合法，优先使用 |
| 处理的后代（中介 $M$） | 否（切断因果路径） | 是（过度调整） | 不能用于估计总效应 |
| 对撞变量 $C$ | 否（打开路径） | 是（选择偏倚） | 不能调整；若因抽样条件化需专门建模 |
| 工具变量 $Z$ | 与后门无关 | 是（放大方差、条件化处理导致偏倚） | 不应放入调整集 |
| 处理前但受处理影响的变量 | 可能 | 是 | 需分清时间顺序与因果图 |

| 假设 | 被破坏时发生什么 | 如何检查/缓解 |
| --- | --- | --- |
| SUTVA/无干扰 | 个体效应相互污染，组间比较不再对应 | 整群/饱和设计、暴露映射、溢出建模 |
| 一致性 | 多种处理版本混在一起，目标效应含糊 | 明确处理定义、版本分层、记录剂量 |
| 条件可交换性 | 未观测混杂导致选择偏差 | 负对照、安慰剂、敏感性分析、准实验设计 |
| 正性/重叠 | 某些层无对照，外推依赖模型 | 检查倾向得分分布、裁剪/重叠权重、报告目标人群 |
| 排除限制 | IV 混入直接效应，Wald 比偏离 LATE | 理论论证、安慰剂结局、多工具检验 |
| 单调性 | 存在 defier，Wald 比无清晰 LATE 解释 | 领域知识、部分识别界 |
| 平行趋势 | DiD 把组别固有趋势当成效应 | 事件研究、处理前趋势、稳健 DiD 估计量 |

## 成立条件、反例与误区

1. **“把能观测到的协变量全放进回归就控制了混杂。”** 错。若变量是处理的后代（中介）、对撞、工具变量或受处理影响的变量，调整会引入过度调整偏倚、选择偏倚或方差膨胀。正确顺序是先画因果图、确认变量相对于处理的时间顺序与因果角色，再按后门/前门准则选取调整集。M-bias 是一个经典反例：即使 $X$ 是处理与结局的共同原因之前的变量，只要它本身是对撞（由两个分别影响处理与结局的未观测变量共同导致），调整它反而打开后门路径。
2. **“随机化就自动识别了处理效应。”** 只在依从、无干扰、无失访、处理版本唯一时成立。**非依从**（随机分配到新药但未服用）使实际处理内生于未观测因素；此时随机分配 $Z$ 识别的是 ITT，若用 IV 解释实际处理效应还需要排除限制、单调性，且得到的是 LATE 而非 ATE。**整群随机化**中，同群个体相互影响会破坏 SUTVA；**失访**若与潜在结果相关，会破坏可交换性。分析时至少报告 CONSORT 流程、依从率、失访敏感性。
3. **“IV 估计的是总体平均处理效应。”** 错。在异质效应下 Wald 比识别的是 complier 的 LATE；always-taker 与 never-taker 不贡献识别。若政策只可能推动一部分人（如 incentivized take-up），LATE 对那部分人最相关，但外推到全人群需要额外的同质性或单调性加权假设。并且排除限制无法直接用数据检验，弱工具会使估计极度不稳。
4. **“DiD 只要画图看政策前平行就可以了。”** 处理前平行不能证明处理后反事实平行；预处理期检验在样本少、噪声大时功效很低，且若政策效应随时间变化，处理前趋势检验也无法捕捉。交错处理下，传统双向固定效应回归会对不同队列赋负权重，即使每个队列的 $2\times2$ DiD 都成立，也可能出现整体负偏误。应采用队列-时期聚合、事件研究或异质性稳健估计量，并明确目标权重（如 ATT 的加权平均）。
5. **“RD 识别的是总体 ATE。”** 错。RD 只识别阈值处（局部）效应，且依赖运行变量在阈值附近连续、潜在结果条件期望连续、个体不能精确操纵阈值；若阈值附近还存在同时改变的其他政策（如同时改变保险资格或补贴），左右跳变会把其他政策效应混入。带宽选择也是偏差-方差权衡：带宽越大方差越小但可能引入曲率偏误，带宽越小越局部但方差越大。
6. **“正性在样本量大时自然满足。”** 正性是结构性质，不随样本量自动成立。若处理在某些 $X$ 区域从不发生（例如只有重症患者才用药），则这些区域没有处理组支持，模型外推到这些区域得到的 CATE 或 ATE 完全依赖函数形式假设。诊断上应看倾向得分重叠、权重分布与有效样本量；若重叠差，应裁剪到共同支撑人群或改用重叠权重并明确目标人群改变。
7. **“敏感性分析证明没有未观测混杂。”** 敏感性分析只是参数化“如果存在混杂，它需要多强才能解释观测效应”，无法证明混杂不存在。它依赖具体的偏误模型（线性、Rosenbaum、E-value 等）与参数范围；不同的未观测结构可能产生不同结论。稳健做法是同时报告多种敏感性分析、负对照结局、不同识别策略的结果是否一致。
8. **“识别等于估计，拿到公式后点估计与显著性就说明因果结论可靠。”** 识别是无限样本下的唯一性；有限样本中正性差、方差大、模型错设、多重比较、选择性报告仍会让估计偏离识别目标。置信区间的覆盖保证以识别假设成立为前提；如果识别假设错误，再小的置信区间也不含真实因果效应。

## 前沿与开放问题

- **LLM 数据与评估的因果识别**：Frauen 等人将数据配比、奖励建模、模型路由与基准评估视为因果问题，强调明确处理、结局与混杂，并指出共享预训练数据使模型单元之间不满足 SUTVA、多个 checkpoint 的选择造成处理定义漂移、评估污染等价于结果测量误差（[Frauen et al., 2026](source:frauen-2026-causal-llm)，KDD 2026，同行评议）。开放问题包括：在模型之间存在共享训练数据时如何定义单位与干预；偏好/奖励模型作为结局代理的效度如何评估；以及如何做交叉污染下的敏感性分析。文中结论依赖其设定的处理与混杂假设，不能直接当成“LLM 评估已经因果化”的普遍结论。
- **序贯决策与时变混杂**：因果强化学习综述把观测数据中的离线策略评估、干预历史与动态治疗策略纳入统一框架，讨论随时间变化的混杂、部分可观测状态与反事实策略评估（[Cunha et al., 2025](source:causal-rl-survey-2025)，arXiv 预印本）。与静态一把处理不同，序贯场景中“在时刻 $t$ 的处理会改变未来混杂”使后门准则需要逐时刻版本（g-methods、边际结构模型）；在 LLM 智能体的多轮工具调用与对话中，这一设定越来越现实，但可识别性条件与安全性评估仍缺少统一标准。
- **潜在混杂与潜变量识别**：Zheng 等人提出的 DSReg 在无重建、无标签条件下利用结构多样性约束恢复个体潜变量，试图为世界模型提供可识别的潜在表示（[Zheng et al., 2026](source:zheng-2026-dsreg)，arXiv 预印本）。它把“未观测混杂/潜在因子”从需要敏感性分析的障碍，转为可通过多环境/结构约束识别的对象；但可识别性所需的结构多样性假设在高维真实数据上是否成立、有限样本方差与优化稳定性如何，仍需验证。

更大的开放问题包括：如何把观测研究中的识别假设与实验/准实验设计系统结合，形成可审计的因果证据等级；如何处理 interference 与网络溢出下的部分识别；以及如何让基础模型评估中的因果量（如某数据配方对能力的效应）在分布持续漂移时仍保持可解释性。

## 自测与面试追问

1. **概念题**：写出 ATE、ATT 与 CATE 的定义，并说明为什么随机对照试验（完全依从、无失访）能识别 ATE 却不能自动识别 CATE。  
   *要点*：$\text{ATE}=\mathbb{E}[Y(1)-Y(0)]$，$\text{ATT}=\mathbb{E}[Y(1)-Y(0)\mid T=1]$，$\text{CATE}(x)=\mathbb{E}[Y(1)-Y(0)\mid X=x]$；随机化保证 $T\perp(Y(0),Y(1))$，所以组间均值差识别 ATE；CATE 需要每个 $x$ 层内有足够处理与对照样本（正性）并能对 $X$ 条件建模，分层后仍可能有小样本方差与层内不平衡。
2. **推导题**：设 $Z$ 满足后门准则。请从 do-演算规则与 $P(z\mid do(t))=P(z)$ 推导 $P(y\mid do(t))=\sum_zP(y\mid t,z)P(z)$，并指出哪一步用到了“$Z$ 不是 $T$ 的后代”。  
   *要点*：$P(z\mid do(t))=P(z)$ 用到无有向路径从 $T$ 到 $Z$；在 $G_{\underline T}$ 中 $(Y\perp T\mid Z)$ 由后门路径被阻断与规则 2 给出 $P(y\mid do(t),z)=P(y\mid t,z)$；再用全概率公式；若 $Z$ 含处理后代则 $P(z\mid do(t))\ne P(z)$ 且可能切断因果路径。
3. **辨析题**：一个 DAG 为 $U\to T$、$U\to Y$、$T\to M\to Y$，其中 $U$ 未观测、$M$ 观测。给出两种识别 $P(Y\mid do(T=t))$ 的方法（若存在），并说明为什么不能直接调整 $M$ 或把 $M$ 当作普通混杂。  
   *要点*：前门公式可识别（条件满足时）：$P(y\mid do(t))=\sum_mP(m\mid t)\sum_{t'}P(y\mid m,t')P(t')$；$M$ 是处理后代，调整它会阻断 $T\to M\to Y$ 路径，无法识别总效应；若 $U$ 可观测则后门调整 $U$ 也可行，但本题 $U$ 未观测。
4. **计算题**：某 IV 研究中 $Z$ 随机化，$\mathbb{E}[T\mid Z=1]=0.7$、$\mathbb{E}[T\mid Z=0]=0.2$；结局均值 $\mathbb{E}[Y\mid Z=1]=5.2$、$\mathbb{E}[Y\mid Z=0]=3.1$。求 ITT 与 Wald 比；若真实 defier 比例不可忽略，这个数还解释为 LATE 吗？  
   *要点*：$\text{ITT}_Y=2.1$，$\text{ITT}_T=0.5$，Wald 比 $=4.2$；单调性不成立时存在 defier，分子分母不再只由 complier 贡献，Wald 比不再是干净的 LATE，需转向部分识别或额外假设。
5. **设计题**：某平台想估计“给用户推送优惠券对留存的影响”，但优惠券由用户活跃度超过阈值后自动发放；同时平台在阈值前后还改了推荐策略。请判断标签/阈值两侧哪些混杂与对撞需注意，给出至少两个识别方案或证伪检验，并说明需要做的敏感性分析。  
   *要点*：阈值规则可用 RD，但阈值处推荐策略同时变化会污染断点，需要排除同时政策或改用 Fuzzy/断点差分；若用观测调整，需注意活跃度、历史留存等处理前变量，以及“是否被推送”与“是否留存”共同决定的对撞（如是否进入样本）；可考虑以阈值附近用户做局部比较、检查协变量平滑与安慰剂结局、做带宽与处理跳变敏感性；无法排除未观测混杂时报告 E-value/Rosenbaum 类敏感性，并避免把局部效应外推到全体用户。

## 参考资料与覆盖检查

- Judea Pearl, *Causality: Models, Reasoning, and Inference*（2nd ed., Cambridge University Press, 2009）：后门/前门准则、do-演算与反事实（[pearl-2009-causality](source:pearl-2009-causality)）。
- Judea Pearl, *Causal diagrams for empirical research*（Biometrika, 1995）：因果图识别策略的原始论文（[pearl-1995-causal-diagrams](source:pearl-1995-causal-diagrams)）。
- Miguel A. Hernán & James M. Robins, *Causal Inference: What If*（2020）：潜在结果、可交换性、正性、IPW/g-方法与实践示例（[hernan-robin-2020-whatif](source:hernan-robin-2020-whatif)）。
- Donald B. Rubin, *Estimating causal effects of treatments in randomized and nonrandomized studies*（1974）：潜在结果模型基础（[rubin-1974](source:rubin-1974)）。
- Jonas Peters, Dominik Janzing & Bernhard Schölkopf, *Elements of Causal Inference*（MIT Press, 2017）：结构因果模型、干预与识别（[peters-2017-causal-inference](source:peters-2017-causal-inference)）。

**覆盖检查。** 本单元逐项覆盖知识数据要点：① 潜在结果、ATE/ATT/CATE 与 SUTVA——见“定义、符号与假设”与推导 1；② 随机实验、区组与整群随机化——见推导 1 与误区 2；③ 后门准则、前门准则与 do-演算——见定义、推导 2–3 与对比表；④ 工具变量、断点回归与双重差分——见定义、推导 4–5 与手算示例 2、3；⑤ 一致性、正性、可忽略性与敏感性分析——见定义、推导 6、对比表与误区 6–8。与 [因果效应估计、元学习器与双重稳健](unit:fnd.ml.causal.estimation) 的边界是：本单元证明目标量可从分布识别并给出公式，下一单元研究有限样本估计器、方差与置信区间；与 [因果发现、因果表示学习与稳健性](unit:fnd.ml.causal.discovery) 的边界是：本单元把图或识别装置当作已知，下一单元讨论如何从数据推断图结构；与 [分布偏移、鲁棒性与 OOD 泛化](topic:fnd.ml.shift) 的边界是：偏移主题讨论分布变化下的校正与不变性，本单元讨论给定因果结构下的效应识别。

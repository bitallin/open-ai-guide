---
uid: fnd.ml.statistics.metrics-calibration
kind: unit
title: 指标、校准与分布偏移
description: 从混淆矩阵与代价决策出发，区分精确率/召回率/F1、ROC-AUC 与 PR-AUC，推导 Brier 与对数损失等 proper scoring rule、校准曲线与温度缩放，并说明指标置信区间及与分布偏移、NLP 指标和 LLM 评估的边界。
order: 4
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

设一个疾病筛查模型面对 1% 的阳性率。它把所有样本都判为阴性，准确率仍有 99%，但召回率为 0、F1 为 0、ROC-AUC 为 0.5、PR-AUC 只有 0.01（约等于阳性率本身）。如果只盯准确率，这个“什么都不做”的模型看起来近乎完美；一旦上线，所有真正患病者都会被漏掉。反过来，若一个模型把预测概率 0.9 当作“90% 会患病”交付给医生，而实际该分箱的阳性率只有 50%，即使它的排序能力（AUC）很高，基于概率做出的成本决策也会系统出错。

模型评估因此必须同时回答三个不同问题：

1. **决策质量**：在选定阈值下，错误类型（假阳性 vs 假阴性）的分布如何？精确率、召回率、F1 和代价敏感指标给出什么？
2. **排序质量**：改变阈值时，模型区分正负样本的整体能力如何？ROC-AUC 与 PR-AUC 从不同角度刻画排序，且在类别不平衡下含义不同。
3. **概率质量**：模型输出的概率是否可信？校准曲线、Brier 分数、对数损失、ECE 与 proper scoring rule 回答这个问题，并决定预测概率能否直接用于成本决策。

不同指标对应不同的错误代价与使用方式；把 accuracy、AUC、F1、Brier 混用，或把“排序好”误当成“概率准”，是评估中最常见的系统性错误。同时，指标本身是从有限测试集估计出来的，带有抽样不确定性；在跨数据集、不同阳性率或分布偏移下，同一指标的数值也可能不可直接比较。

学完本单元，你应能：

- 从混淆矩阵计算精确率、召回率、F1、特异度、平衡准确率与 MCC，并解释阈值与类别不平衡如何改变它们；
- 推导 ROC-AUC 的概率解释与 PR 指标对阳性率的依赖，说明为何 PR-AUC 在正类稀少时更敏感，以及为何 ROC-AUC 可能显得乐观；
- 推出 Brier 分数与对数损失的 properness，完成 Brier 的可靠性–区分度–不确定性分解；
- 定义校准曲线、ECE、Brier 分数并解释温度缩放的机制、凸性与局限；
- 由代价矩阵推导最优阈值，区分指标阈值调优与概率校准，并给出指标置信区间；
- 明确本单元与分布偏移、选择性预测、NLP 指标（BLEU/ROUGE）和 LLM 评估协议的边界。

## 先修与直觉

先修包括 [随机变量、分布与矩](unit:fnd.math.probability.distributions)、[条件概率、贝叶斯定理与推断](unit:fnd.math.probability.bayes-conditioning) 中的条件概率与后验优势、[极大似然、MAP 与估计性质](unit:fnd.math.probability.estimation) 中的估计与方差，以及 [假设检验、置信区间与多重比较](unit:fnd.ml.statistics.hypothesis-multiple) 中的置信区间与多重比较。重采样区间细节见 [自助法与重采样估计](unit:fnd.ml.statistics.bootstrap)；评估数据划分见 [训练/验证/测试划分与交叉验证](unit:fnd.ml.statistics.splits-cv)。

**直觉图像：排序与报数分开看。** 把每个样本按模型分数从高到低排队：

- 若只关心“谁应该排在前面”，看 ROC 曲线：横轴是“被误排进来的负样本比例”（FPR），纵轴是“排进来的正样本比例”（TPR）。ROC-AUC 是整条曲线下的面积，也等于随机抽一个正样本和一个负样本、正样本分数更高的概率。
- 若正样本很稀少，更关心“排在前面的名单里有多少是真的”，看 PR 曲线：纵轴是精确率，横轴是召回率。假阳性在 PR 里直接进入精确率分母，因此少量假阳性会显著拉低精确率；在 ROC 里，只要负样本基数巨大，同样的假阳性数只造成很小的 FPR。
- **校准** 是另一根轴：如果模型给所有样本打分 0.7，实际应有约 70% 是正样本；校准曲线把“预测置信度”与“实际正类频率”对照，理想情况落在对角线上。排序好（AUC 高）不代表报数准（校准好）：一个模型可以把正样本排在负样本前面，却对所有样本都报 0.99；也可以把概率报得很准却在某些局部区间排序一般。
- **决策** 是在上述信息上再加代价：假阳性与假阴性代价不同时，最优阈值由 $C_{FP}/(C_{FP}+C_{FN})$ 决定；只有概率校准到真实后验，这个阈值才可以直接使用。

## 定义、符号与假设

设测试集为 $\{(x_i,y_i)\}_{i=1}^N$，$y_i\in\{0,1\}$，阳性率（prevalence）$\pi=\mathbb P(Y=1)$，模型输出分数 $s(x)\in\mathbb R$；二分类概率可写为 $q(x)=\sigma(s(x))$ 或经过 softmax 的概率，阈值 $t$ 下预测 $\hat y=\mathbf 1\{s(x)\ge t\}$。

**混淆矩阵。** 在阈值 $t$ 下：

| | 预测正 | 预测负 |
| --- | --- | --- |
| 实际正 | TP（真正例） | FN（假负例） |
| 实际负 | FP（假正例） | TN（真负例） |

由此定义 $\mathrm{TPR}=\mathrm{Recall}=\frac{TP}{TP+FN}=1-\frac{FN}{P}$，$\mathrm{FPR}=\frac{FP}{FP+TN}$，$\mathrm{TNR}=\mathrm{Specificity}=\frac{TN}{TN+FP}=1-\mathrm{FPR}$，$\mathrm{Precision}=\mathrm{PPV}=\frac{TP}{TP+FP}$，$\mathrm{NPV}=\frac{TN}{TN+FN}$，以及

$$
\mathrm{Accuracy}=\frac{TP+TN}{N},\qquad
\mathrm{BalancedAcc}=\frac{\mathrm{TPR}+\mathrm{TNR}}{2},
$$

$$
F_1=\frac{2\,\mathrm{Precision}\cdot\mathrm{Recall}}{\mathrm{Precision}+\mathrm{Recall}}
=\frac{2TP}{2TP+FP+FN},\qquad
F_\beta=\frac{(1+\beta^2)\mathrm{Precision}\cdot\mathrm{Recall}}{\beta^2\mathrm{Precision}+\mathrm{Recall}},
$$

$$
\mathrm{MCC}=\frac{TP\cdot TN-FP\cdot FN}
{\sqrt{(TP+FP)(TP+FN)(TN+FP)(TN+FN)}}.
$$

$F_1$ 是精确率与召回率的调和平均（故 $1/F_1=\frac12(1/P+1/R)$）；$\beta>1$ 更重视召回，$\beta<1$ 更重视精确率。MCC 同时使用四个格子，取值 $[-1,1]$，0 表示不优于随机；它对类别比例不像 accuracy 那样容易被多数类主导，但在极端不平衡且预测几乎不变时方差大。多分类中还有 macro（各类等权）、micro（按样本汇总）、weighted（按类样本数加权）平均，必须明确报告口径。

**ROC 曲线与 AUC。** 令阈值 $t$ 从高到低移动，得到点 $\big(\mathrm{FPR}(t),\mathrm{TPR}(t)\big)$ 组成的 ROC 曲线；随机打分器落在对角线（AUC=0.5）。连续且无并列时，

$$
\mathrm{AUROC}=\int_0^1 \mathrm{TPR}\,d(\mathrm{FPR})
=\mathbb P\big(S_+>S_-\big),
$$

其中 $S_+$ 是随机正样本分数、$S_-$ 是随机负样本分数；存在并列时加 $\frac12\mathbb P(S_+=S_-)$。ROC-AUC 仅依赖分数的排序，对任意严格单调变换 $s\mapsto g(s)$ 不变；它不关心分数的绝对大小，因此**不衡量校准**。ROC 曲线的基线是 0.5，与阳性率无关。

**PR 曲线与 AP/PR-AUC。** 精度–召回曲线由点 $\big(\mathrm{Recall}(t),\mathrm{Precision}(t)\big)$ 构成。平均精度（average precision, AP）通常定义为

$$
\mathrm{AP}=\sum_{n=1}^{N}\big(R_n-R_{n-1}\big)P_n,
$$

其中 $R_n,P_n$ 是依次把样本按分数从高到低纳入正预测时的召回率与精确率（在正样本处取样）。另一常见口径是用梯形法计算 PR 曲线下面积，称为 PR-AUC；两者在实现与数值上可能不同，必须说明使用哪一种（`scikit-learn` 的 `average_precision_score` 与 `auc(recall, precision)` 就不同，见 [scikit-learn 指标文档](source:scikit-eval)）。**随机分类器的 AP 基线约等于 $\pi$**，而不是 0.5；PR 曲线随阳性率变化而改变，即使模型对类条件分数的排序不变。

**校准、可靠性图与 ECE。** 二分类分数 $s$（先视作概率预测 $s\in[0,1]$）是**完美校准**的，若对几乎所有 $s$，

$$
\mathbb P\big(Y=1\mid S=s\big)=s.
$$

对连续分数常按分箱 $B_1,\dots,B_m$ 检验：每个箱 $b$ 有样本数 $n_b$、平均置信度 $\mathrm{conf}_b=\frac{1}{n_b}\sum_{i\in B_b}s_i$、平均实际正类率 $\mathrm{acc}_b=\frac{1}{n_b}\sum_{i\in B_b}y_i$；可靠性图把 $\mathrm{conf}_b$ 对 $\mathrm{acc}_b$ 作图，理想为对角线。常用标量汇总为

$$
\mathrm{ECE}=\sum_{b=1}^{m}\frac{n_b}{N}\,\big|\mathrm{acc}_b-\mathrm{conf}_b\big|,
\qquad
\mathrm{MCE}=\max_{b:n_b>0}\big|\mathrm{acc}_b-\mathrm{conf}_b\big|.
$$

ECE/MCE 依赖分箱方式（等宽、等频）与箱数，且不是 proper scoring rule；它们是有用的诊断量，但不能替代 Brier/对数损失等严格评分规则。对二分类与多分类，校准定义可推广为“预测概率向量与真实条件分布一致”；多分类常用 top-1 置信度与准确率的分箱校准误差，或类别条件校准误差，二者可能不一致。

<figure class="theory-figure">
<svg viewBox="0 0 430 250" role="img" aria-labelledby="cal-title cal-desc" xmlns="http://www.w3.org/2000/svg">
<title id="cal-title">可靠性图示意</title>
<desc id="cal-desc">横轴为预测置信度，纵轴为实际正类率。虚线是对角线，代表完美校准；两个点表示分箱 (0.6,0.5) 与 (0.9,0.85)，都位于对角线下方，说明模型略微过度自信。</desc>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="52" y="34" width="292" height="176" fill="#f7fafc" stroke="#8aa0b3"/>
<line x1="52" y1="210" x2="344" y2="210" stroke="#586779" stroke-width="1.5"/>
<line x1="52" y1="210" x2="52" y2="34" stroke="#586779" stroke-width="1.5"/>
<line x1="52" y1="210" x2="332" y2="34" stroke="#8aa0b3" stroke-width="1.5" stroke-dasharray="5 5"/>
<line x1="220" y1="122" x2="220" y2="210" stroke="#b8c6d1" stroke-dasharray="3 3"/>
<line x1="52" y1="122" x2="220" y2="122" stroke="#b8c6d1" stroke-dasharray="3 3"/>
<line x1="304" y1="60" x2="304" y2="210" stroke="#b8c6d1" stroke-dasharray="3 3"/>
<line x1="52" y1="60" x2="304" y2="60" stroke="#b8c6d1" stroke-dasharray="3 3"/>
<circle cx="220" cy="122" r="5" fill="#057465"/>
<circle cx="304" cy="60" r="5" fill="#b5651d"/>
<text x="226" y="136">(0.60, 0.50)</text>
<text x="252" y="50">(0.90, 0.85)</text>
<text x="56" y="226">0</text>
<text x="192" y="226">0.5</text>
<text x="330" y="226">1.0</text>
<text x="164" y="244">预测置信度</text>
<text x="12" y="130">实际</text>
<text x="12" y="146">正类率</text>
<text x="236" y="190" fill="#586779">完美校准</text>
</g>
</svg>
<figcaption>

图 1：可靠性图（校准曲线）示意。横轴为分箱平均置信度，纵轴为分箱实际正类率；对角虚线是完美校准。两个分箱都略在对角线下方，表示模型在对应区间略微过度自信。

</figcaption>
</figure>

**评分规则与 properness。** 评分规则 $S(q,y)$ 给概率预测 $q$（对二元结果 $q\in[0,1]$，实际标签 $y\in\{0,1\}$）打分，方向为越小越好。若对任意真实分布 $p$ 与任意预测 $q$，

$$
\mathbb E_{Y\sim p}\big[S(p,Y)\big]\le\mathbb E_{Y\sim p}\big[S(q,Y)\big],
$$

则称规则是 **proper**；若等号只在 $q=p$ 时成立，称**严格 proper**（strictly proper）。常用例子：

- Brier 分数（二次损失）：$S_{\text{Brier}}(q,y)=(q-y)^2$；
- 对数损失（log loss / cross-entropy）：$S_{\log}(q,y)=-\big[y\log q+(1-y)\log(1-q)\big]$；
- 球形分数（spherical score）等；回归对应有 CRPS 等。

Brier 分数越小越好，0 为完美；它的自然基线是恒输出 $\bar y$ 的 Brier 分数 $\bar y(1-\bar y)$，可定义 Brier skill score $1-BS/BS_{\text{ref}}$。log loss 对应负对数似然，与 [信息论与熵](topic:fnd.math.information) 中的交叉熵一致；它惩罚极端错误预测（如真实为 1 却报 $q=10^{-6}$）非常重，因此对异常值和概率下溢敏感，实现时要加小 $\epsilon$ 或使用 logits 稳定计算。AUC 只依赖排序而非概率值，不是针对概率预测的 proper scoring rule；accuracy、F1 等在固定阈值下也不对概率预测严格 proper。

**阈值、代价与决策。** 设假阳性代价 $C_{FP}>0$、假阴性代价 $C_{FN}>0$（可含成本矩阵的类别/子群差异）。在给定阈值 $t$ 下，测试集或总体上的期望代价为

$$
C(t)=C_{FP}\,(1-\pi)\,\mathrm{FPR}(t)+C_{FN}\,\pi\,\big(1-\mathrm{TPR}(t)\big),
$$

外加与决策无关的常数项。若模型输出的是校准概率 $p(x)=\mathbb P(Y=1\mid x)$，逐样本比较“判正”的期望代价 $C_{FP}(1-p)$ 与“判负”的期望代价 $C_{FN}p$，最优决策为

$$
\hat y=1\quad\Longleftrightarrow\quad p(x)\ge p^*=\frac{C_{FP}}{C_{FP}+C_{FN}}.
$$

这个阈值与 prevalence 无关（因为已在后验概率中体现），但依赖代价比；若分数未校准或部署 prevalence 改变，直接使用 $p^*$ 会出错。实际中常用验证集选择阈值以最大化 F1、平衡准确率、Youden $J=\mathrm{TPR}-\mathrm{FPR}$ 或最小化代价；若代价已知且模型已校准，则应使用代价最优阈值。

**假设与边界。** 上述定义默认：测试样本来自目标分布（或已知抽样权重）；标签可靠且与部署任务一致；阈值与指标口径事先固定/报告；校准评估需要独立的校准数据（不能既拟合缩放又在同一数据报告校准）。分布偏移下，ROC、PR、校准与决策阈值的行为不同（见末节与 [分布偏移、鲁棒性与 OOD 泛化](topic:fnd.ml.shift)）；选择性预测、拒答、保形预测与 OOD 检测不在本单元范围，见 [OOD 检测与选择性预测](unit:fnd.ml.shift.ood-selective)。

## 推导：混淆矩阵、proper scoring 与 Brier 分解

### 1. 精确率、召回率与 F1 的代数关系及不平衡陷阱

用比率形式重写精确率。由 $\mathrm{TP}=\pi N\cdot\mathrm{TPR}$、$\mathrm{FP}=(1-\pi)N\cdot\mathrm{FPR}$，得

$$
\mathrm{Precision}
=\frac{\mathrm{TP}}{\mathrm{TP}+\mathrm{FP}}
=\frac{\pi\,\mathrm{TPR}}{\pi\,\mathrm{TPR}+(1-\pi)\,\mathrm{FPR}}.
$$

这个恒等式说明：**固定 TPR 与 FPR 时，阳性率 $\pi$ 越低，精确率越低**；当 $\pi=0.01$、$\mathrm{TPR}=0.5$、$\mathrm{FPR}=0.01$ 时，

$$
\mathrm{Precision}=\frac{0.01\times0.5}{0.01\times0.5+0.99\times0.01}
=\frac{0.005}{0.0149}\approx0.336.
$$

虽然 TPR=0.5 看起来不错，名单中只有约三分之二是错的。ROC 点 $(0.01,0.5)$ 在 ROC 空间中很靠近左上角、容易被误认为优秀；PR 曲线则直接暴露精确率只有 0.336。

F1 是调和平均，$1/F_1=\frac12(1/P+1/R)$。由算术–几何–调和平均关系，$F_1\le\sqrt{PR}\le(P+R)/2$；当 $P$ 与 $R$ 差距大时，$F_1$ 被较小者主导。例如 $P=0.9,R=0.1$ 时 $F_1=0.18$，远低于算术平均 0.5；它隐含地惩罚两者不平衡，并通过固定权重 $\beta=1$ 假定精确率与召回的“重要性”相同。$F_\beta$ 的权重比为 $\beta^2$；选择 $\beta$ 应来自错误代价，而不是默认 $F_1$。此外 $F_1$ 完全不使用 $TN$，因此在正类稀少时对“负类识别很好”不敏感（这可能是优点也可能是缺点）；MCC 使用全部四格，可作为更平衡的单一指标，但解释不如 F1 直观。

### 2. ROC-AUC 的概率解释与排序不变性

设正类分数 $S_+$、负类分数 $S_-$ 独立（给定类别），且连续无并列。对任意阈值 $t$，$\mathrm{TPR}(t)=\mathbb P(S_+\ge t)$、$\mathrm{FPR}(t)=\mathbb P(S_-\ge t)$。ROC 曲线下的面积可写成随机点 $S_-$ 的积分：

$$
\mathrm{AUROC}
=\int_{-\infty}^{\infty}\mathbb P(S_+\ge t)\,d\mathbb P(S_-\le t)
=\mathbb P(S_+\ge S_-)
=\mathbb P(S_+>S_-)+\tfrac12\mathbb P(S_+=S_-).
$$

直观上，随机抽一对正负样本，AUC 就是模型把正样本排在负样本前面的概率。由此立刻得到：对任何严格递增变换 $g$，$\mathbb P(g(S_+)>g(S_-))=\mathbb P(S_+>S_-)$，AUC 不变；AUC 不关心 $q$ 的实际数值，因此无法区分“所有分数都乘以 10”或“把所有概率压到同一侧”的模型，也不衡量概率是否校准。

经验计算时，若有 $P$ 个正样本、$Q$ 个负样本，

$$
\widehat{\mathrm{AUC}}
=\frac{1}{PQ}\sum_{i:y_i=1}\sum_{j:y_j=0}
\left[\mathbf 1\{s_i>s_j\}+\tfrac12\mathbf 1\{s_i=s_j\}\right].
$$

按分数排序后也可用梯形法则计算；复杂度 $\mathcal O(N\log N)$（排序），并列用平均秩处理。由于每个正负对等权，AUC 对不同分数的间隔不敏感；一个只在极高分段把正负分开、在低分段完全混乱的模型，仍可能有不错的 AUC，因为它把更多负样本放在低分。这在正类稀少且业务只关心高分段时可能掩盖问题，因此需要 PR 曲线与高分段精确率。

### 3. PR-AUC 为什么更受阳性率影响

PR 曲线的点 $\big(\mathrm{TPR}(t),\mathrm{Precision}(t)\big)$ 中，Recall 只依赖正类；Precision 由上一节公式依赖 $\pi$。对同一条 ROC 曲线（即同样的 TPR/FPR 函数），改变 $\pi$ 会给出不同的 PR 曲线与 AP：

$$
\mathrm{Precision}_\pi(t)
=\frac{\pi\,\mathrm{TPR}(t)}
{\pi\,\mathrm{TPR}(t)+(1-\pi)\,\mathrm{FPR}(t)}.
$$

当 $\pi\to0$ 时，只要 $\mathrm{FPR}>0$，精确率趋近于 0；随机打分的 $\mathrm{AP}$ 约为 $\pi$，远低于 0.5。因此在正类稀少时，PR-AUC 的 0.6 可能已经远高于基线 0.01，而 ROC-AUC 的 0.9 只说明排序尚可，不能告诉你在高置信名单中有多少真阳性。反过来，PR-AUC 不适合直接跨不同 $\pi$ 的数据集比较，且对正样本少时的估计方差大（几例正样本的变化就能大幅改变 AP）；平均精度与梯形 PR-AUC 的差异在正类稀少时可能更明显。**结论：ROC-AUC 与 PR-AUC 是互补的；不平衡任务应同时报告，并明确 PR 口径与基线 prevalence。**

### 4. proper scoring rule：Brier 与 log loss 的最优性

**Brier 的 properness。** 设真实正类概率为 $p$，预测概率为 $q$。则

$$
\mathbb E_{Y\sim\mathrm{Bernoulli}(p)}\big[(q-Y)^2\big]
=p(q-1)^2+(1-p)q^2
=q^2-2pq+p
=(q-p)^2+p(1-p).
$$

第一项非负且仅在 $q=p$ 时为 0，第二项与 $q$ 无关。因此 $q=p$ 唯一最小化期望 Brier 分数，Brier 是严格 proper 的；最小期望值为 $p(1-p)$（结果自身的不可约不确定性）。这也给出一个直觉：对真实概率 $p$，最优预测是诚实报告 $p$，而不是报得“更有信心”或“更保守”。

**对数损失的 properness。** 二元对数损失的期望为

$$
\mathbb E_{Y\sim p}\big[-Y\log q-(1-Y)\log(1-q)\big]
=-p\log q-(1-p)\log(1-q)
=H(p)+\mathrm{KL}(p\|q),
$$

其中 $H(p)=-p\log p-(1-p)\log(1-p)$ 是熵，$\mathrm{KL}\ge0$ 且当且仅当 $q=p$ 时为 0（见 [KL 散度与 f-散度](unit:fnd.math.information.divergences)）。因此对数损失严格 proper，最小期望为熵 $H(p)$。它与极大似然/交叉熵训练目标一致，对过度自信的错误预测惩罚随 $-\log q$ 发散；这也是“训练用 log loss、评估却用 accuracy”可能掩盖概率质量问题的原因。

**为什么 accuracy 不是 proper scoring rule。** 取 $p=0.3$，预测 $q=0.1$ 和 $q=0.4$ 在阈值 0.5 下都判为负类，0–1 损失相同；但 $q=0.1$ 比 $q=0.4$ 离真实 $p=0.3$ 更远，Brier 与 log loss 更差。更极端地，若只优化 accuracy，模型可以把预测概率做成极端的 0 或 1（只要排序正确），从而避免“概率校准”的要求；因此 accuracy/F1 只衡量某个阈值下的决策，不衡量概率预测的诚实性。AUC 也是排序指标，不是对概率水平的 proper scoring rule。

**多分类推广。** 若真实类别分布为 $p\in\Delta^{K-1}$、预测为 $q$，则 $\mathbb E[\|q-e_Y\|_2^2]=\|q-p\|_2^2+1-\|p\|_2^2$，且 $\mathbb E[-\log q_Y]=H(p)+\mathrm{KL}(p\|q)$；两种分数都严格 proper。评估多分类概率时同样应报告 log loss/Brier 与校准，而不仅 top-1 准确率。

### 5. Brier 的可靠性–区分度–不确定性分解

把样本按预测概率分箱 $b=1,\dots,m$，箱内样本数 $n_b$、平均预测 $\bar f_b$、实际正类率 $p_b=\bar y_b$、总体正类率 $\bar y=p$。假设同箱内预测相同（或直接用箱均值分解），Brier 分数为

$$
\mathrm{BS}
=\frac1N\sum_{b=1}^m n_b\Big[p_b(1-\bar f_b)^2+(1-p_b)\bar f_b^2\Big]
=\frac1N\sum_{b=1}^m n_b\Big[(\bar f_b-p_b)^2+p_b(1-p_b)\Big].
$$

第二部分可改写：利用 $\frac1N\sum_b n_b p_b=\bar y$ 与 $\sum_b \frac{n_b}{N}(p_b-\bar y)=0$，有

$$
\frac1N\sum_{b=1}^m n_b\,p_b(1-p_b)
=\bar y(1-\bar y)
-\frac1N\sum_{b=1}^m n_b(p_b-\bar y)^2.
$$

代回得

$$
\mathrm{BS}
=\underbrace{\frac1N\sum_{b=1}^m n_b(\bar f_b-p_b)^2}_{\text{Reliability（越低越好）}}
-\underbrace{\frac1N\sum_{b=1}^m n_b(p_b-\bar y)^2}_{\text{Resolution（越高越好）}}
+\underbrace{\bar y(1-\bar y)}_{\text{Uncertainty（不可约）}}.
$$

解释：**Reliability** 衡量每个箱内预测均值与实际频率的差距，校准好则小；**Resolution** 衡量模型能否把不同子群的正类率区分开（方差越大越好）；**Uncertainty** 是标签本身的不确定性，与模型无关（$\bar y=0.5$ 时最大 0.25）。这个分解说明 Brier 同时奖励“报数准”（reliability）与“分得开”（resolution），因此仅看 Brier 不够，最好同时报告分解或校准曲线与 AUC/PR。ECE 是分箱校准误差的加权 $L_1$ 版本 $\sum_b\frac{n_b}{N}|\bar f_b-p_b|$，不是 proper scoring rule；它忽略 resolution，且平方项与绝对值项的权重差异会让 ECE 与 reliability 项看起来不一致（下文手算示例中 ECE 为 0.08，而 reliability 项仅 0.007）。

### 6. 温度缩放的机制与凸性

神经网络或大模型常输出 logits $z(x)\in\mathbb R^K$，经 softmax 得到 $q_k=e^{z_k}/\sum_j e^{z_j}$。**温度缩放**引入单一标量 $T>0$：

$$
q_k^{(T)}(x)=\frac{\exp(z_k(x)/T)}{\sum_{j=1}^K\exp(z_j(x)/T)}.
$$

$T>1$ 使分布更平（软化，降低过度自信），$T<1$ 使分布更尖（锐化）。它在 $\arg\max_k q_k$ 不变（正值单调缩放 logits）因而保持 accuracy、AUC 等仅依赖排序的指标不变；它只重新校准概率的“温度”。在独立校准集（或验证集）上最小化负对数似然：

$$
\hat T=\arg\min_{T>0}\ -\sum_{i=1}^{n_{\text{cal}}}
\log q_{y_i}^{(T)}(x_i).
$$

令 $\beta=1/T>0$，则（多分类）负对数似然为

$$
\ell(\beta)=\sum_i\left[\log\sum_{k=1}^K e^{\beta z_{i,k}}-\beta z_{i,y_i}\right],
$$

对 $\beta$ 的二阶导数为

$$
\ell''(\beta)=\sum_i \operatorname{Var}_{q^{(T)}(\cdot\mid x_i)}(z_i)\ \ge0,
$$

因为它是 log-sum-exp 的凸函数减去线性项。因此 $\ell(\beta)$ 是凸函数，原则上可用一维凸优化（或 L-BFGS/牛顿）找到全局最优；若所有样本的 $z$ 在同一常数上无方差，则目标平坦，$T$ 不可识别。二分类时 $q=\sigma(z/T)$，退化形式为 $\ell(T)=\sum_i\log(1+\exp(-y_i z_i/T))$（$y_i\in\{\pm1\}$），在 $\beta=1/T$ 上同样是凸的。

温度缩放有三个重要限制：① 只有一个标量 $T$，无法修复类别条件、子群条件或分数区间的局部错校准；② 它保持排序与阈值排序，不能提升 AUC；③ 必须在校准集上拟合并在独立测试集上评估，不能用测试集调 $T$，否则校准指标会乐观，且分布偏移后需要重估或使用其他方法。Platt 缩放用逻辑回归把分数映射到概率（$q=\sigma(a s+b)$），比单一温度更灵活但需要更多数据；等张回归（isotonic regression）拟合单调非参数映射，灵活但小样本易过拟合、且外推无保证；直方图分箱简单但分箱边界和样本量敏感。选择时要区分“固定模型 logits 的全局温度修正”与“重新学习分数到概率的映射”，并在校准数据上比较 NLL/Brier 与可靠性图。

### 7. 指标置信区间与配对差异

二项准确率 $\hat p=k/N$ 的标准误为 $\sqrt{\hat p(1-\hat p)/N}$，Wald 区间 $\hat p\pm z_{1-\alpha/2}\sqrt{\hat p(1-\hat p)/N}$ 在 $\hat p$ 接近 0/1 或 $N$ 小时可能越界、覆盖差；Wilson 区间更稳健：

$$
\frac{\hat p+\frac{z^2}{2N}}{1+\frac{z^2}{N}}
\pm
\frac{z}{1+\frac{z^2}{N}}
\sqrt{\frac{\hat p(1-\hat p)}{N}+\frac{z^2}{4N^2}}.
$$

例如 $N=200$、$\hat p=0.8$、$z=1.96$：Wald 给出 $[0.745,0.855]$，Wilson 给出 $[0.739,0.850]$（手算见示例 4）。AUC、AP、F1、Brier、ECE 的置信区间通常用配对/分层 bootstrap（见 [自助法与重采样估计](unit:fnd.ml.statistics.bootstrap)）：对测试样本（或按题目/组聚类）有放回重采样，重算指标；比较两个模型时对同一重采样计算差值，保留配对相关。AUC 还可用基于秩的 DeLong 方法给出渐近协方差，但分数少样本、并列多时 bootstrap 更直接。**不要只报点估计**：同一模型在 100 例和 10000 例测试集上，AUC 同为 0.8 的确定性完全不同；计算指标时同时报告分母（正例数/负例数）、置信区间与配对设计。

## 算法、机制与复杂度

### 指标计算、阈值与校准

```text
输入: 测试标签 y[1..N], 概率/分数 s[1..N], 代价 C_FP, C_FN, 阈值选择集(可选)
输出: 混淆矩阵、ROC/PR 指标、校准指标、决策阈值与置信区间

1. 按分数降序排序样本                     // O(N log N)
2. 依次纳入正预测, 记录 (TPR, FPR, Precision, Recall, threshold)
3. 计算 ROC-AUC / AP:
   - ROC-AUC = 梯形积分或正负样本对计数
   - AP = sum_n (R_n - R_{n-1}) * P_n
4. 若需要固定阈值 t: 预测 y_hat = 1[s >= t]; 计算 TP,FP,FN,TN 及 P/R/F1/MCC
5. 校准评估(独立校准/测试集):
   - 计算 Brier = mean((s - y)^2) 与 log loss
   - 按等宽/等频分箱: conf_b, acc_b -> ECE, MCE, 可靠性图
6. 阈值与代价:
   - 若概率已校准: 用 p* = C_FP / (C_FP + C_FN)
   - 否则在独立验证集上搜索使目标代价/F_beta 最优的阈值; 在测试集上只评估
7. 不确定性: 对测试样本(或题目/组)分层/配对 bootstrap, 重算指标与差值 CI
```

### 温度缩放拟合

```text
输入: 校准集 logits z_i (K 维), 标签 y_i, i=1..n_cal
输出: 最优温度 T*>0

1. β <- 1.0
2. repeat:
3.   对每个样本计算 q_i = softmax(β z_i)
4.   计算 NLL(β) = -Σ log q_i[y_i] 与梯度/N 二阶导
5.   用一维凸优化(如黄金分割/牛顿/L-BFGS)更新 β > 0
6. until 收敛
7. T* = 1/β; 部署时 q = softmax(z / T*)
```

温度缩放只需求解一维凸问题，梯度计算与 $n_{\text{cal}}$ 成正比，通常比训练模型便宜得多；但若重新训练/校准大模型，校准集推理仍需一次前向。指标计算中，排序与曲线构造为 $\mathcal O(N\log N)$，混淆矩阵与 Brier/ECE 为 $\mathcal O(N)$；PR 计算中精确率/召回率按每个阈值更新，若朴素地对每个阈值重新统计混淆矩阵会到 $\mathcal O(N^2)$，应按排序增量更新到 $\mathcal O(N\log N)$。bootstrap 置信区间为 $\mathcal O(B\,N\log N)$（AUC/AP/F1）或 $\mathcal O(B\,N)$（accuracy/Brier）；BCa 或分层聚类需额外成本。数值注意：概率可能下溢为 0 导致 log loss 无穷，应使用 log-softmax 或裁剪；分数并列时 ROC/PR 的排序与 AP 口径需固定；多分类 macro/micro 平均与类别不平衡下需明确；ECE 分箱数要报告并做敏感性分析。

## 手算示例：混淆矩阵、ROC/PR、校准与阈值

### 示例 1：混淆矩阵与指标族

设测试集 100 例：$TP=15,FP=5,FN=10,TN=70$。则

$$
P=\frac{15}{15+5}=\frac{15}{20}=0.75,\qquad
R=\frac{15}{15+10}=\frac{15}{25}=0.60,
$$

$$
F_1=\frac{2\times0.75\times0.60}{0.75+0.60}=\frac{0.90}{1.35}=\frac23\approx0.6667,
$$

$$
\mathrm{Specificity}=\frac{70}{70+5}=\frac{70}{75}\approx0.9333,\quad
\mathrm{FPR}\approx0.0667,
$$

$$
\mathrm{Accuracy}=\frac{15+70}{100}=0.85,\quad
\mathrm{BalancedAcc}=\frac{0.60+0.9333}{2}\approx0.7667,
$$

$$
\mathrm{MCC}=\frac{15\cdot70-5\cdot10}{\sqrt{20\cdot25\cdot75\cdot80}}
=\frac{1050-50}{\sqrt{3{,}000{,}000}}
=\frac{1000}{1732.05}\approx0.5774.
$$

同一个混淆矩阵，准确率看似 0.85，召回率只有 0.60，说明假阴性 10 例占全部阳性 25 例的 40%；若临床任务是“尽量少漏诊”，这个模型不可接受。这里精确率 0.75 也说明每 4 个阳性预测中有 1 个是假阳性；不同应用对 P/R 的容忍度不同，必须结合代价与任务选择指标。

### 示例 2：ROC-AUC 与 AP 的差异

取 10 个样例，分数从高到低为 $0.9,0.8,0.7,0.6,0.5,0.4,0.3,0.2,0.1,0.05$，对应标签 $1,0,0,0,0,1,0,0,0,0$（2 个正例，8 个负例，$\pi=0.2$）。

- **AP**：第 1 名是正例，$R=1/2$，$P=1/1=1$；第 6 名是正例，$R=2/2=1$，$P=2/6=1/3$。因此

$$
\mathrm{AP}=\frac12\left(1+\frac13\right)=\frac23\approx0.667.
$$

- **ROC-AUC**：用正负样本对计数。正例 0.9 高于全部 8 个负例，贡献 8；正例 0.4 高于 0.3、0.2、0.1、0.05 共 4 个负例，贡献 4；总计 $12$ 对，$8\times2=16$ 个正负对，故

$$
\mathrm{AUROC}=\frac{12}{16}=0.75.
$$

同一排序给出 ROC-AUC=0.75、AP=0.667，而随机基线分别是 0.5 与 0.2。AP 受“第 6 名才出现第二正例”影响：前 5 名中只有 1 个正例，第 2–5 名 4 个假阳性把精确率从 1 拉到 1/3；ROC 将这些假阳性摊到 8 个负例上，FPR 仅从 0 增到 0.5 的中间过程较平缓。若阳性率降到 1%，同样的 TPR=0.5、FPR=0.01 会给出前面算过的精确率约 0.336——**PR 指标对低阳性率更敏感，ROC 则保持 0.5 的固定基线并可能显得更乐观**。

### 示例 3：校准分箱、ECE 与 Brier 分解

设 100 个样本分为两箱（同箱内预测概率相同）：

| 分箱 | 样本数 $n_b$ | 平均预测 $\bar f_b$ | 实际正类率 $p_b$ | 正例数 |
| --- | --- | --- | --- | --- |
| 高置信箱 | 40 | 0.90 | 0.85 | 34 |
| 中置信箱 | 60 | 0.60 | 0.50 | 30 |

总体正类率 $\bar y=(34+30)/100=0.64$，总体平均预测 $=0.4\cdot0.9+0.6\cdot0.6=0.72$。校准误差

$$
\mathrm{ECE}=0.4|0.85-0.90|+0.6|0.50-0.60|
=0.4\cdot0.05+0.6\cdot0.10=0.02+0.06=0.08.
$$

Brier 分数按样本计算：高箱每个正例贡献 $(0.9-1)^2=0.01$（34 个），每个负例贡献 $(0.9-0)^2=0.81$（6 个）；中箱正例贡献 $(0.6-1)^2=0.16$（30 个），负例贡献 $(0.6-0)^2=0.36$（30 个）。故

$$
\mathrm{BS}=\frac{34(0.01)+6(0.81)+30(0.16)+30(0.36)}{100}
=\frac{0.34+4.86+4.80+10.80}{100}
=\frac{20.8}{100}=0.208.
$$

用分解公式核对：

$$
\mathrm{Reliability}=0.4(0.90-0.85)^2+0.6(0.60-0.50)^2
=0.4(0.0025)+0.6(0.01)=0.001+0.006=0.007,
$$

$$
\mathrm{Resolution}=0.4(0.85-0.64)^2+0.6(0.50-0.64)^2
=0.4(0.0441)+0.6(0.0196)=0.01764+0.01176=0.0294,
$$

$$
\mathrm{Uncertainty}=0.64(1-0.64)=0.2304.
$$

于是 $0.007-0.0294+0.2304=0.208$，与直接计算完全一致。此例的 ECE=0.08 明显大于 Reliability 项 0.007，原因在于 ECE 用绝对偏差（线性）而 Brier 用平方；同时模型通过区分两箱正类率（0.85 vs 0.50）获得 resolution 0.0294，使 Brier（0.208）低于恒定输出 $\bar y$ 的基线 0.2304。注意校准图显示两箱都略微过度自信（预测均值高于实际），但高箱权重较小、偏离也较小。

### 示例 4：准确率的置信区间与代价阈值

设 $N=200$ 个独立测试样本中 160 个正确，$\hat p=0.8$，$z=1.96$。

Wald 区间：$SE=\sqrt{0.8\cdot0.2/200}=\sqrt{0.0008}\approx0.02828$，故

$$
0.8\pm1.96\times0.02828\approx[0.7446,0.8554].
$$

Wilson 区间：$z^2=3.8416$，$z^2/(2N)=0.009604$，$\hat p+z^2/(2N)=0.809604$，分母 $1+z^2/N=1.019208$，中心约为 $0.79435$；半宽为

$$
\frac{1.96}{1.019208}\sqrt{\frac{0.8\cdot0.2}{200}+\frac{3.8416}{4\times200^2}}
\approx1.9231\sqrt{0.0008+0.000024}
\approx1.9231\times0.028707\approx0.05520.
$$

故 Wilson 区间约为 $[0.7392,0.8496]$。样本量 200 时两区间差别尚小；若 $\hat p=0.98$ 或 $N=30$，Wald 可能给出超过 1 的上界或负下界，Wilson 仍保持在 $[0,1]$。

若假阳性代价 $C_{FP}=10$、假阴性代价 $C_{FN}=1$，且模型概率已校准，则最优阈值为

$$
p^*=\frac{10}{10+1}=\frac{10}{11}\approx0.909.
$$

只有预测概率至少约 0.909 才判正。对比两个阈值的混淆矩阵（均为 1000 例示意）：阈值 0.5 时 $TP=80,FP=10,FN=20,TN=890$，总代价 $10\times10+1\times20=120$；阈值 0.909 时 $TP=60,FP=1,FN=40,TN=899$，总代价 $10\times1+1\times40=50$。虽然第二个阈值的召回率从 0.80 降到 0.60、F1 也可能下降，但按给定代价它更优。**指标选择与阈值选择必须对齐错误代价，而不是默认 0.5 或默认最大化 F1。**

### 示例 5：温度缩放降低过度自信的 NLL

设校准集只有两个样本，logits 为 $(3.0,-2.0)$，真实标签为 $(0,1)$（模型都预测错了且很自信）。使用正确类别的负对数损失 $\log(1+e^{-y z/T})$，其中 $y=+1$ 表示正类、$y=-1$ 表示负类：

- $T=1$：样本 1（真实 $y=-1$，$z=3$）损失 $\log(1+e^{3})=3.0486$；样本 2（真实 $y=+1$，$z=-2$）损失 $\log(1+e^{2})=2.1269$；总 NLL $\approx5.1755$。
- $T=2$：样本 1 损失 $\log(1+e^{1.5})=1.7014$；样本 2 损失 $\log(1+e^{1})=1.3133$；总 NLL $\approx3.0147$。

$T=2$ 把过度自信的错误惩罚从 5.18 降到 3.01。相反若两个样本都预测正确，例如标签 $(1,0)$，则 $T=1$ 的 NLL 为 $\log(1+e^{-3})+\log(1+e^{-2})=0.0486+0.1269=0.1755$，$T=2$ 为 $\log(1+e^{-1.5})+\log(1+e^{-1})=0.2014+0.3133=0.5147$，变得更差。温度不是“越大越好”，而是由校准集的 NLL/验证目标决定；真实应用中 $T$ 通过一维凸优化拟合，并在独立测试集上检查校准与 NLL 是否改善。

## 变体、对比与权衡

| 指标 | 定义/口径 | 依赖阈值？ | 不平衡/阳性率敏感性 | 基线 | 衡量什么/不衡量什么 | 适用场景 |
| --- | --- | --- | --- | --- | --- | --- |
| Accuracy | $(TP+TN)/N$ | 是 | 阳性稀少时被负类主导；全判负可很高 | 多数类比例 | 固定阈值正确率；不区分错误类型、不衡量概率 | 类别较平衡且错误代价对称 |
| Balanced Accuracy | $(TPR+TNR)/2$ | 是 | 对类别比例不敏感（类内等权） | 0.5 | 两类的平均召回；不反映精确率/代价 | 类别不平衡、两类同等重要 |
| Precision / PPV | $TP/(TP+FP)$ | 是 | 随阳性率下降而下降；对假阳性敏感 | 阳性率 $\pi$ | 判正名单的纯度；忽略 FN/TN | 高代价假阳性、名单/筛查入选 |
| Recall / TPR | $TP/(TP+FN)$ | 是 | 不直接依赖阴性数；忽略 FP | 0 | 捕获正类的能力；忽略假阳性 | 漏诊代价高、召回优先 |
| $F_1$ / $F_\beta$ | 精确率与召回率的加权调和平均 | 是 | 忽略 TN；$\beta$ 隐含代价比 | 取决于阈值，随机基线低 | 单一 P/R 折中；非 proper、不衡量校准 | 需要一个阈值下的综合分；须报告阈值与 P/R |
| Specificity / TNR | $TN/(TN+FP)$ | 是 | 阴性多时容易高 | 0 | 正确排除负类；忽略 FN | 与 TPR 成对报告/ROC 点 |
| MCC | 四格相关系数 | 是 | 对类别比例较稳健但小样本方差大 | 0 | 综合四格的平衡相关；不直接解释代价 | 不平衡下的单一综合指标 |
| ROC-AUC | ROC 曲线下面积；等于 $P(S_+>S_-)$ | 否（整条曲线） | 阳性稀少时仍可高；对 FPR 基数不敏感 | 0.5 | 排序/区分能力；**不衡量校准、不关心绝对分数** | 模型排序比较、阈值无关评估；需配合 PR/校准 |
| PR-AUC / AP | 精确率–召回率曲线面积或平均精度 | 否（整条曲线） | 随 $\pi$ 明显变化；正类少时方差大；对假阳性敏感 | 约 $\pi$ | 高分段检索质量；**不能跨不同 $\pi$ 直接比较** | 稀有正类、信息检索/检测/筛查；明确 AP vs 梯形 |
| Brier | $(q-y)^2$ 均值 | 否 | 基线 $\bar y(1-\bar y)$ 随 $\pi$ 变 | $\bar y(1-\bar y)$ | 概率预测综合质量（可靠性+分辨率）；非阈值指标 | 概率/风险预测、模型比较、分解分析 |
| Log loss | $-[y\log q+(1-y)\log(1-q)]$ | 否 | 对极端错误敏感；基线为熵 $H(\bar y)$ | $H(\bar y)$ | 似然/交叉熵质量；严格 proper | 概率输出、训练目标一致评估；需 logits 稳定实现 |
| ECE / MCE | 分箱置信度与准确率的加权绝对差/最大差 | 否（依赖分箱） | 受分箱与样本量影响；非 proper | 0（理想） | 分箱校准诊断；不能替代 proper score | 可靠性图配套诊断；报告分箱口径与不确定性 |

| 校准方法/指标 | 形式与需求 | 优点 | 代价/局限 |
| --- | --- | --- | --- |
| 可靠性图 + ECE/MCE | 分箱比较 conf 与 acc | 直观、可发现局部 miscalibration、可画图 | 分箱依赖、样本量敏感、ECE 非 proper；需 CI |
| Brier 分数 | 预测概率与标签的平方误差 | 严格 proper、可分解 reliability/resolution/uncertainty | 对概率尺度有偏好；需与基线/分解一起看 |
| 对数损失 | 交叉熵/负对数似然 | 严格 proper、与似然一致、惩罚极端错误 | 对 0/1 概率敏感、需数值稳定；与 accuracy 目标不完全一致 |
| 温度缩放 | 单一 $T$ 缩放 logits；拟合目标 NLL | 简单、一维凸、保持 argmax/排序、不需改模型 | 仅全局单参数；无法修类别/子群/局部误差；需独立校准集 |
| Platt 缩放 | 用逻辑回归 $q=\sigma(as+b)$ 映射分数 | 比温度多一个尺度/偏移，适合分数非概率 | 需更多校准数据；可能过拟合；仍全局形式 |
| 等张回归 | 拟合单调非参数校准映射 | 灵活、可修局部单调错校准 | 小样本过拟合、阶梯不光滑、外推无保证、需足够校准集 |
| 直方图分箱校准 | 每个分箱用经验频率替换预测 | 实现简单、易解释 | 分箱边界/箱数敏感；样本少时方差大；不连续 |
| 子群/条件校准 | 分组或按特征条件检查 conf 与 acc | 发现公平性/子群问题 | 需要足够子群样本、多重比较、子群定义 |

| 阈值选择方式 | 目标 | 需要的信息 | 优点 | 风险/失效 |
| --- | --- | --- | --- | --- |
| 固定 0.5 | 无特定目标 | 概率输出 | 简单 | 概率未校准或代价不对称时严重次优 |
| 最大化 $F_\beta$ / F1 | 平衡 P/R（给定 $\beta$） | 验证集标签与分数 | 与阈值指标直接对齐 | 忽略 TN 与真实代价；阈值随 prevalence 漂移；需避免测试集调参 |
| Youden $J=TPR-FPR$ | 平衡 TPR/TNR | 验证集 ROC | 类平衡下直观 | 忽略 prevalence 与代价；不平衡时可能差 |
| 代价最小化 | 最小化 $C_{FP}FP+C_{FN}FN$ | 代价矩阵 + 校准概率/验证集 | 与决策目标一致 | 代价难估、子群代价不同、概率未校准/偏移时失效 |
| 校准后 Bayes 阈值 $C_{FP}/(C_{FP}+C_{FN})$ | 逐样本最优决策 | 校准概率 + 代价 | 有决策论保证、阈值不依赖 prevalence | 依赖校准质量；偏移/子群错校准会破坏最优性 |

## 成立条件、反例、误区与边界

1. **“准确率是最客观的指标，类别不平衡也没关系。”** 反例：阳性率 1%，全判负的准确率为 99%，但召回率 0、F1 为 0、ROC-AUC 为 0.5，PR-AUC 等于基线 0.01。准确率把 TN 计入分子，被多数类支配；不平衡任务应至少报告 P/R、F1/F_beta、PR-AUC、MCC 或代价敏感指标，并说明阳性率与阈值。
2. **“F1 是精确率和召回率的公平折中，比 accuracy 更客观。”** $F_1$ 只是 $\beta=1$ 的特例，隐含精确率与召回率的代价相同，且完全不使用 TN；当漏诊代价远高于误诊（或相反）时应使用 $F_\beta$ 与显式代价，或直接优化期望代价。$F_1$ 也依赖阈值，同一模型在不同阈值下 $F_1$ 可差很多；不报告阈值与 P/R 的 $F_1$ 无法比较。
3. **“ROC-AUC 高就说明模型在稀有正类上很好。”** AUC 的平均权重让大量负样本和低分段也参与；在极端不平衡时 FPR 的分母（TN）巨大，少量假阳性即可获得很小的 FPR，ROC 点看起来靠近左上角，但精确率可能很低（示例：$\pi=0.01$、TPR=0.5、FPR=0.01 时精确率仅约 0.336）。高 ROC-AUC 也不等于校准好；应结合 PR 曲线/AP、高分段精确率、校准和代价。
4. **“PR-AUC 总是比 ROC-AUC 好，而且可以跨数据集比较。”** PR 指标依赖阳性率 $\pi$：同一排序在不同 $\pi$ 下 AP 不同，随机基线约等于 $\pi$；比较两个阳性率差异很大的数据集上的 AP 会误导。AP 与梯形 PR-AUC 不是同一口径，实现必须注明；正样本很少时 AP 方差很大，需要置信区间与配对比较。ROC-AUC 对 $\pi$ 不敏感（假设类条件分布不变）是其优势，二者应互补使用。
5. **“AUC/accuracy 高就说明预测概率可信、可以拿来做阈值决策。”** AUC 只看排序，对分数做任意单调变换都不变：一个把正负样本排序完美（AUC=1）但所有分数挤在 0.4/0.6 附近的模型，在阈值 0.5 下可能表现尚可，但其“0.6 表示 60% 概率”完全不可信；反过来，概率校准到真实频率的模型仍可能有中等 AUC。calibration ≠ discrimination；用概率做代价决策前必须检查可靠性图、ECE、Brier/log loss，并在需要时做校准。
6. **“ECE 越小一定越好，可以只看 ECE。”** ECE 不是 proper scoring rule，依赖分箱数/边界与样本量，且只看绝对校准偏差、忽略 resolution；模型可以把所有样本预测为常数 $\bar y$，得到接近 0 的 ECE，却毫无区分能力（AUC=0.5）。示例 3 中 ECE=0.08 而 Brier 的 reliability 项只有 0.007，正说明两者不是同一量。应同时报告可靠性图、Brier/log loss（含分解或基线）与 CI，并在相同分箱口径下比较。
7. **“温度缩放能修复任何校准问题。”** 温度只有单一标量，只调整全局尺度：如果不同类别、子群、置信区间或特征切片有不同方向的错校准，或存在分布偏移，单一 $T$ 无法修复；它保持 argmax 与排序，不能提升 AUC，也不能修正特征层面的错误。拟合 $T$ 必须使用与测试独立的校准/验证集；若在测试集上拟合再报告测试校准，指标会乐观。小校准集上 $T$ 的估计本身有方差，应报告不确定性和可靠性图。Platt/等张回归更灵活但各有过拟合与数据量要求。
8. **“阈值 0.5 是分类模型的自然阈值。”** 当 $C_{FP}\ne C_{FN}$ 或 $\pi\ne0.5$ 时，最优阈值不是 0.5；在校准概率下为 $C_{FP}/(C_{FP}+C_{FN})$（示例 4 中为 0.909），或通过验证集最小化期望代价/最大化业务目标选择。把在一种代价或阳性率下调好的阈值直接迁移到另一种环境通常失效；阈值改变时 P/R/F1 都变，必须报告阈值选择流程与验证数据。
9. **“Brier 分数 0.25 就表示随机水平。”** 随机/恒定基线的 Brier 是 $\bar y(1-\bar y)$，不是固定的 0.25：阳性率 0.1 时基线约 0.09，阳性率 0.5 时才是 0.25。判断模型好坏应比较 Brier skill score 或分解后的 reliability/resolution；仅报 Brier 原始值在不同任务/阳性率之间不可比。
10. **“指标的置信区间可以一律用正态近似。”** 比例在边界附近、样本量小或正类极少时 Wald 区间会越界或覆盖不足，Wilson 或精确二项更好；AUC/AP/F1/校准误差的非线性和重采样相关性使正态近似不可靠，应使用配对/分层 bootstrap 或专门的渐近方法；若测试样本按题目/用户/文档成组，应使用聚类 bootstrap，否则区间过窄（见 [自助法与重采样估计](unit:fnd.ml.statistics.bootstrap)）。
11. **“指标名字一样，数值就一定可比。”** 平均精度 vs 梯形 PR-AUC、macro/micro/weighted 平均、并列分数处理、阈值方向、是否使用样本权重、是否去重/聚类、概率裁剪与 log loss 平滑，都会改变数值；跨论文比较前必须先对齐定义与测试集。LLM 评估还涉及裁判/抽样协议，见 [LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge) 和 [评估理论、指标与基准设计](topic:ev.eval.theory)。

### 分布偏移下的指标边界

本单元只讲指标与校准的统计性质；**分布偏移下的评估、校正、检测与选择性预测属于相邻主题**，这里给出连接点而不重复其方法：

- **标签/先验偏移（label shift）**：若类条件分数分布 $p(s\mid y)$ 不变而阳性率从 $\pi_{\text{old}}$ 变为 $\pi_{\text{new}}$，ROC 曲线不变（TPR/FPR 只依赖类条件分布），但精确率按 $\mathrm{Precision}_{\text{new}}=\frac{\pi_{\text{new}}\mathrm{TPR}}{\pi_{\text{new}}\mathrm{TPR}+(1-\pi_{\text{new}})\mathrm{FPR}}$ 改变，PR-AUC 与阈值指标随之变化；校准后的后验优势需按先验比重新加权，否则概率不再校准。参见 [偏移类型与可识别性](unit:fnd.ml.shift.taxonomy) 与 [密度比估计与偏移校正](unit:fnd.ml.shift.correction)。
- **协变量/概念偏移**：输入分布或 $p(y\mid x)$ 变化会使校准、排序与最优阈值同时改变，仅用旧数据拟合的 $T$ 或阈值可能失效；需要重新评估校准与代价，或使用偏移下的校正/重要性加权方法（见 [分布偏移、鲁棒性与 OOD 泛化](unit:fnd.ml.shift.invariance)）。
- **选择性预测、拒答、保形预测与 OOD 检测**：这些方法决定“哪些样本不预测”或“给预测集覆盖保证”，与校准/指标相关但独立成体系，归 [OOD 检测与选择性预测](unit:fnd.ml.shift.ood-selective)，本单元不展开。
- **NLP 具体指标**：BLEU、ROUGE、chrF 等基于 n-gram 重叠的文本生成指标属于 [NLP 任务与评估](topic:fnd.nlp.tasks)；它们不是 proper scoring rule，也不能直接解释为概率校准，需与校准指标区分。通用评估协议与基准构造见 [评估理论、指标与基准设计](topic:ev.eval.theory)。

## 前沿与开放问题

- **指标误差棒与配对评估。** [Miller 2024](source:errorbars-2024)（arXiv 预印本）系统讨论 LLM 评估的统计误差棒，强调题目/回答的聚类、配对比较与方差缩减；对指标而言，这意味着报告准确率、F1、AUC、Brier 时不能只给点估计，而应按正确的抽样/聚类单位给出置信区间，并对同一测试集上的模型差值使用配对重采样。该文为预印本，具体区间公式与有限样本表现仍需在更多任务、模型与裁判设定下复核。
- **不确定性量化与校准度量。** [Gillis & Trappenberg 2026](source:uncertainty-uq-2026)（arXiv 预印本综述）汇总深度模型不确定性量化方法（含贝叶斯、集成、共形、校准后处理等）与评测度量，指出不同度量（ECE、Brier、log loss、覆盖/选择性风险）关注不同性质，基准与模型规模会显著影响结论。开放问题包括：多分类/结构化输出的校准定义、类条件与子群校准、有限样本下 ECE 的偏差与置信区间、以及分布偏移下如何同时报告区分度、校准与代价。
- **面向 LLM 裁判的风险证书。** [Lamb et al. 2026](source:lamb-2026-pacbayes-llm-judges)（arXiv 预印本）将 PAC-Bayes 压缩界用于大语言模型裁判的安全分类风险认证，并报告在参数高效微调下用 Brier 等损失得到非空洞界。这类工作把 proper scoring rule 与泛化界连接起来，但结论依赖模型、参数化、先验/后验与裁判数据分布；预印本证据仍需独立复现，特别是分布偏移、自适应选参与多分类/开放式评判下的紧致性。
- **开放问题。** ① 在 LLM 生成任务中，如何定义并对齐“概率/置信度”与可验证的正确性，使校准、Brier/log loss 与人工评价一致？② 极端不平衡、少正样本与子群评估中，如何给出可靠的 AP/F1/校准误差置信区间？③ 部署中代价随情境变化、标签延迟且有选择偏差，如何在线更新校准与阈值？④ 如何把多个互补指标（排序、校准、代价、鲁棒性）综合成可解释的评估报告，避免单一数字 Goodhart 化？这些问题与 [评估理论、指标与基准设计](topic:ev.eval.theory)、[统计显著性与不确定性](topic:ev.eval.stats) 以及 [分布偏移、鲁棒性与 OOD 泛化](topic:fnd.ml.shift) 的研究直接交织。

## 自测与面试追问

以下为自测题，不是企业真题；建议先手算再核对答案要点。

1. **概念题**：阳性率 1% 的数据上，一个全判负的分类器在 accuracy、recall、precision、F1、ROC-AUC、PR-AUC 上分别是什么表现？这说明什么？  
   *要点*：accuracy=0.99，recall=0，precision 未定义（0/0，通常按 0 处理），F1=0，ROC-AUC=0.5，PR-AUC/AP≈0.01（基线阳性率）。这说明 accuracy 会被多数类主导、不能单独用于不平衡任务；需要报告 P/R、F1/MCC、PR-AUC、代价敏感指标与校准。
2. **推导题**：证明 Brier 分数是严格 proper scoring rule，并写出其按分箱的 reliability–resolution–uncertainty 分解。  
   *要点*：对真实概率 $p$ 与预测 $q$，$\mathbb E[(q-Y)^2]=(q-p)^2+p(1-p)$，仅 $q=p$ 最小，故严格 proper；分解为 $\mathrm{BS}=\frac1N\sum_b n_b(\bar f_b-p_b)^2-\frac1N\sum_b n_b(p_b-\bar y)^2+\bar y(1-\bar y)$，分别为 reliability、resolution、uncertainty；说明 resolution 越高越好、uncertainty 与模型无关。
3. **计算题**：10 个测试样本分数与标签如示例 2（2 正 8 负），求 ROC-AUC 与 AP；若部署阳性率变为 1%，模型在 TPR=0.5、FPR=0.01 处的精确率是多少？  
   *要点*：AP=(1/2)(1+1/3)=2/3≈0.667；ROC-AUC=12/16=0.75；$\pi=0.01$ 时 precision $=0.01\cdot0.5/(0.01\cdot0.5+0.99\cdot0.01)=0.005/0.0149\approx0.336$。说明 PR 对低阳性率更敏感，ROC 仍可用 0.5 基线。
4. **设计题**：一个信用违约预测模型阳性率约 3%，假阳性成本是假阴性的 10 倍；业务方只关心“审批通过名单中的坏客户率”和“漏掉好客户/坏客户”的成本。请设计评估与阈值方案。  
   *要点*：先定义两类错误的业务代价（可含金额），不要只优化 accuracy；用独立校准集拟合温度/Platt 等并检查可靠性图、Brier/log loss、ECE（分箱与 CI）；报告 ROC-AUC 与 PR-AUC/AP（注明基线 3% 与 AP 口径）、高召回段的精确率/召回率；由代价矩阵得到校准概率阈值 $p^*=C_{FP}/(C_{FP}+C_{FN})=10/11\approx0.909$ 或在验证集最小化期望代价；报告该阈值下混淆矩阵、P/R、F1、期望代价与 bootstrap CI；做阈值/校准敏感性分析、子群评估及分布偏移监控；避免在测试集上调阈值或校准，必要时按时间滚动验证。
5. **面试追问**：线上报告 AUC 0.95，但部署后高置信名单的精确率很差且概率明显过度自信。可能的诊断与修复步骤是什么？  
   *要点*：先查评估数据与部署分布差异（prevalence/协变量/概念偏移、测试集泄漏或重复样本）；检查阈值与阳性率下精确率公式；检查校准（可靠性图、ECE、Brier/log loss）是否过度自信，温度缩放或 Platt/等张回归（用独立校准集）；检查高分段排序是否好（AUC 掩盖低分段/局部排序问题，看 PR 与高分段 P/R）；检查特征/子群错校准与公平性；重新用部署代价选阈值并报告置信区间；若发生偏移，需要偏移校正/监控，参见 [分布偏移、鲁棒性与 OOD 泛化](topic:fnd.ml.shift)。

## 参考资料与覆盖检查

- scikit-learn developers, *Metrics and scoring: quantifying the quality of predictions*（官方文档）：分类/回归指标、混淆矩阵、ROC/PR、Brier/log loss 与交叉验证接口（[scikit-learn](source:scikit-eval)）。
- Trevor Hastie, Robert Tibshirani, Jerome Friedman, *The Elements of Statistical Learning*（2nd ed., 2009）：分类器评估、ROC、损失与模型选择（[ESL](source:esl)）。
- Claude Nadeau, Yoshua Bengio, *Inference for the Generalization Error*（Machine Learning, 2003）：评估估计的方差与修正检验，用于指标置信区间与配对比较（[Nadeau & Bengio 2003](source:nadeau-bengio-2003)）。
- NIST/SEMATECH, *e-Handbook of Statistical Methods*（2012）：比例置信区间、统计检验与测量系统评估参考（[NIST e-Handbook](source:nist-handbook)）。
- Evan Miller, *Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations*（2024, arXiv 预印本）：LLM 评估指标误差棒与配对/聚类设计（[Miller 2024](source:errorbars-2024)）。
- H. Martin Gillis, Thomas Trappenberg, *Uncertainty quantification for trustworthy deep learning: Methods and measures*（2026, arXiv 预印本综述）：不确定性量化与校准度量（[Gillis & Trappenberg 2026](source:uncertainty-uq-2026)）。
- Tom A. Lamb et al., *Tight PAC-Bayes Generalisation Guarantees for Large Language Model Judges*（2026, arXiv 预印本）：LLM 裁判的 Brier 风险证书与非空洞界（[Lamb et al. 2026](source:lamb-2026-pacbayes-llm-judges)）。

**覆盖检查。** 本单元对应知识数据的五条要点：① 混淆矩阵、精确率、召回率与 F1 的取舍——见定义、推导 1、示例 1 与指标对比表；② ROC-AUC 与 PR-AUC 的性质差异及类别不平衡——见定义、推导 2–3、示例 2 与误区 3–5；③ 校准曲线、Brier 分数、ECE 与温度缩放——见定义、推导 4–6、示例 3/5 与校准方法表；④ proper scoring rule 与概率预测评估——见定义、推导 4–5、手算示例与误区 5–6；⑤ 阈值选择、代价敏感决策与置信区间——见定义、推导 7、示例 4、阈值表和误区 7–10。与相邻单元的边界：本单元负责指标、校准、proper scoring、阈值与指标不确定性；数据划分与训练规模偏差见 [训练/验证/测试划分与交叉验证](unit:fnd.ml.statistics.splits-cv)，重采样与 BCa 区间见 [自助法与重采样估计](unit:fnd.ml.statistics.bootstrap)，假设检验、效应量与多重比较见 [假设检验、置信区间与多重比较](unit:fnd.ml.statistics.hypothesis-multiple)；分布偏移、重要性加权与 OOD/选择性预测见 [分布偏移、鲁棒性与 OOD 泛化](topic:fnd.ml.shift)，NLP 文本生成指标（BLEU/ROUGE）见 [NLP 任务与评估](topic:fnd.nlp.tasks)，LLM 基准与评估协议见 [评估理论、指标与基准设计](topic:ev.eval.theory) 与 [统计显著性与不确定性](topic:ev.eval.stats)，LLM 裁判校准的应用见 [LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge)。

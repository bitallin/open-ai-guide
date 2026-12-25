---
uid: ev.eval.stats.adaptive
kind: unit
title: 项目反应理论、题目标定与自适应测试
description: 把基准题目视为测量仪器：推导 1PL/2PL/3PL 模型、题目信息量与锚题映射，解释计算机化自适应测试与深度 CAT 的选题和后验估计，并给出跨群体测量不变性、DIF、安全评估与自适应评测的边界与报告要求。
order: 5
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

把一份 14,000 题的基准全量跑一遍代价很高，但只用 100 道题时准确率标准误约 $\sqrt{0.8\times0.2/100}\approx4$ pp，对只差 1–2 pp 的头部模型无法排序。项目反应理论（Item Response Theory，IRT）把每道题视为有难度、区分度（有时还有猜测）的测量仪器，用题目参数与少量锚题估计能力位置并映射回全量预期得分；计算机化自适应测试（CAT）进一步按当前能力估计选择信息量最大的下一题，减少题量。

IRT 也暴露效度问题：题目对不同群体/模型功能不同（差异题目功能，DIF）时同一能力分数不可比；题目不满足单维/局部独立时区间与排名失真；题库泄露或曝光不均会让省下的样本量以偏差为代价。2024–2026 年，tinyBenchmarks 用 IRT/锚题降低 LLM 评测成本，Fairness-IRT 用 IRT 做预测模型个体公平性评估，Deep CAT 用贝叶斯稀疏多维 IRT、后验采样与双深度 Q 学习选题，IRT for AI Safety 用多维潜因子与题目参数分析安全基准；这些工作也带来“心理测量假设在 LLM 上是否成立”的争议。

学完应能：①写出 1PL/2PL/3PL 概率与 Fisher 信息，推导题目/测验信息量与能力估计标准误；②解释锚题/题目标定的收益与失效条件（题库标定、锚题代表性、参数稳定、区间校准）；③描述 CAT 选题/停止/后验更新与 Deep CAT 的差异并报告可复现配置；④说明测量不变性、DIF、公平比较与安全评估的多维潜因子/题目参数建模；⑤识别自适应/动态换题的选择偏差、曝光泄露与可比性问题。

## 先修、直觉与边界

先修是 [抽样方差与置信区间](unit:ev.eval.stats.ci) 的题目/运行方差口径、[显著性检验与成对比较](unit:ev.eval.stats.compare) 的配对差值，以及 [模型评估与统计推断](topic:fnd.ml.statistics) 的 bootstrap 与估计量基础；自适应统计细节可回看 [Bootstrap 与经验分布](unit:fnd.ml.statistics.bootstrap)。[长上下文评估](topic:ev.eval.context) 与 [预训练评估与科学方法](topic:core.pretrain.eval) 会复用“题目标定/样本效率”的思想；[动态、自适应与抗污染评估](topic:ev.eval.dynamic) 处理换题与污染，本单元只处理题目参数、能力估计与自适应选题。

直觉：难度 $b_j$ 是温度计量程中心，区分度 $a_j$ 是灵敏度，猜测 $c_j$ 是下限，模型能力 $\theta$ 是待测温度；信息量 $I_j(\theta)$ 是某能力位置上的测量精度——量程中心附近最灵敏，两端分辨力下降。CAT 像问诊：在可能位置附近问最能区分的问题，按回答更新估计，直到达到目标精度。

边界：①**单维与局部独立**——同一材料共享上下文、同一模型多种能力、同一模板套多题都会破坏局部独立，导致信息量高估、标准误偏小；②**参数不变性**——$a_j,b_j,c_j$ 对不同模型/群体应稳定；③**自适应用户看到不同题、曝光不均**，原始正确率混淆能力与难度分布；④**安全“严重度”不一定是能力**，单维假设尤其可疑。

## 定义、符号与假设

**定义（IRT 模型）**：设模型/被试 $i$ 的能力为 $\theta_i\in\mathbb{R}$，题目 $j$ 的参数为 $(a_j,b_j,c_j)$，其中 $a_j>0$ 为区分度、$b_j$ 为难度、$c_j\in[0,1)$ 为猜测概率。答对概率 $P_j(\theta)=\Pr(Y_{ij}=1\mid\theta_i)$ 分别写作：

- **1PL（Rasch）**：$P_j(\theta)=\dfrac{1}{1+\exp[-(\theta-b_j)]}$（固定 $a=1,c=0$）；
- **2PL**：$P_j(\theta)=\dfrac{1}{1+\exp[-a_j(\theta-b_j)]}$（$a,b$ 自由，$c=0$）；
- **3PL**：$P_j(\theta)=c_j+(1-c_j)\dfrac{1}{1+\exp[-a_j(\theta-b_j)]}$。

**定义（局部独立与单维性）**：给定 $\theta_i$ 后题目作答独立，且所有题目受同一潜在维度 $\theta$ 支配。

**定义（题目/测验信息与能力估计）**：题目 $j$ 的 Fisher 信息
$$
I_j(\theta)=\frac{(P_j'(\theta))^2}{P_j(\theta)(1-P_j(\theta))},\qquad
I(\theta)=\sum_{j\in \text{所测题}}I_j(\theta),
$$
能力估计的渐近标准误 $\operatorname{SE}(\hat\theta)\ge1/\sqrt{I(\theta)}$（模型成立且参数已知时取等号）；CAT 的目标是用尽量少的题使 $\operatorname{SE}(\hat\theta)\le\tau$。

**定义（锚题与 DIF）**：锚题集 $A$ 是参数已由既有题库标定、跨批次固定并公开的题目子集，用锚题得 $\hat\theta$ 并按全量参数映射分数。若题目 $j$ 在群体 1、2 上的难度或区分度不同（$b_{j1}\ne b_{j2}$ 或 $a_{j1}\ne a_{j2}$）而 $\theta$ 相同，称差异题目功能（DIF）；参数全同而仅 $\theta$ 分布不同则测量不变性成立。

**假设与口径**：固定识别约束（$\mathbb{E}[\theta]=0$ 或 $\mathbb{E}[b]=0$；1PL 固定 $a=1$）；题库标定覆盖目标能力范围；锚题按代表性或预设计信息量选取，报告锚题数、选题规则与估计方法；安全严重度须区分题目固有属性与模型响应评分。区间应含参数、能力与选题不确定性，不能只用 $1/\sqrt I$。

## 推导、原理与机制

### 从 logit 到信息量

2PL 下令 $z_j=a_j(\theta-b_j)$，则 $P_j'=a_jP_j(1-P_j)$，故
$$
I_j(\theta)=\frac{(P_j')^2}{P_j(1-P_j)}=a_j^2P_j(\theta)(1-P_j(\theta)),
$$
在 $\theta=b_j$（$P_j=0.5$）取最大值 $a_j^2/4$，远离 $b_j$ 时按 $P(1-P)$ 衰减；题库若没有与当前 $\theta$ 匹配的难度分布，信息量高的题也会浪费。

3PL 下令 $Q_j=(P_j-c_j)/(1-c_j)=(1+e^{-a_j(\theta-b_j)})^{-1}$，则 $P_j'=(1-c_j)a_jQ_j(1-Q_j)$，由 $(1-c_j)Q_j=P_j-c_j$、$(1-c_j)(1-Q_j)=1-P_j$ 得
$$
I_j(\theta)=a_j^2\,\frac{(P_j-c_j)^2(1-P_j)}{P_j(1-c_j)^2}.
$$
$\theta=b_j$ 时 $P_j=(1+c_j)/2$；猜测 $c_j>0$ 会把信息压扁，$c_j=0.25$ 时 $I_j=0.15a_j^2$（同参数 2PL 为 $0.25a_j^2$，少 40%；示例一）。测验信息在局部独立下相加：$I(\theta)=\sum_jI_j(\theta)$，能力渐近方差下界约 $1/I(\theta)$；设计时先定 $\tau$，要求 $I\ge1/\tau^2$，再按难度/区分度分布配题。

### 锚题估计、tinyBenchmarks 类流程与误差传播

**锚题流程**：给定标定题库 $\{(a_j,b_j,c_j)\}_{j=1}^J$ 与锚题集 $A$，新模型只作答 $A$，由 $\hat\theta$ 最大化 $\prod_{j\in A}P_j(\theta)^{y_j}(1-P_j(\theta))^{1-y_j}$ 或取后验均值，全量预期正确率与误差传播为
$$
\hat p_{\text{full}}(\hat\theta)=\frac{1}{J}\sum_{j=1}^{J}P_j(\hat\theta),\qquad
\widehat{\operatorname{SE}}(p_{\text{full}})\approx\left|p_{\text{full}}'(\hat\theta)\right|\operatorname{SE}(\hat\theta).
$$
锚题有代表性且参数已知时 $\operatorname{SE}(\hat\theta)\approx1/\sqrt{I_A(\hat\theta)}$；参数由有限样本估计还要加标定误差，锚题分布偏离全量产生偏差。**tinyBenchmarks**（[tinyBenchmarks](source:tinybenchmarks-2024)，ICML 2024 会议论文）用 IRT 与约百题量级锚题预测全量表现并降本；收益来自“已标定参数把少量作答映射到全量分数”，不是让少量题获得全量抽样方差。报告须给锚题选择、覆盖能力区间、标定样本与拟合、区间宽度、排名是否保持。

### CAT 选题、后验更新与 Deep CAT

经典 CAT 的更新与选题为
$$
p_t(\theta)\propto p_{t-1}(\theta)P_{j_t}(\theta)^{y_t}(1-P_{j_t}(\theta))^{1-y_t},\qquad
j_t=\arg\max_{j\in B\setminus\{j_1,\dots,j_{t-1}\}}\mathbb{E}_{\theta\sim p_{t-1}}[I_j(\theta)],
$$
停止条件为 $\operatorname{SD}(p_t)\le\tau$ 或题数达 $K$。CAT 把题量集中到 $\theta$ 附近信息最大的题；但题目依赖先前回答，不同模型题目集合不同，直接比较正确率等于把选题差异误当能力差异。应报告 $\hat\theta$、后验/标准误与共同锚题/量表，或用含选题规则的模拟重放校准区间。**Deep CAT**（[Deep Computerized Adaptive Testing](source:deep-cat-2025)，Psychometrika 2026 期刊，2025 预印本）用贝叶斯稀疏多维 IRT 对多维潜特质建模，从潜因子后验直接采样以加速信息论选题，并用 double deep Q-learning 学习选题策略；神经网络用于选题策略而非能力/响应模型，效果依赖训练分布覆盖、后验采样与不确定性校准。

### 公平性、测量不变性与 DIF

**测量不变性**分形态（单维结构相同）、度量（区分度相同）与标量（难度相同）三层；标量不变不成立时群体 $\theta$ 均值差不可直接解释为能力差。**DIF** 是题目层检验，2PL 下比较群体 $g=1,2$：
$$
P_j(\theta,g)=\frac{1}{1+\exp[-a_{jg}(\theta-b_{jg})]}.
$$
**均匀 DIF** 为 $a_{j1}=a_{j2}$、$b_{j1}\ne b_{j2}$；**非均匀 DIF** 为 $a_{j1}\ne a_{j2}$。同能力下 DIF 造成原始正确率差（数值例见示例三），把它归因能力即误读；应在控制 $\theta$ 后做多组 IRT/DIF 检验与多重比较校正。**Fairness-IRT**（[Fairness Evaluation with Item Response Theory](source:fairness-irt-2024)，2024 预印本）提供的是 IRT 在**模型公平性评估**中的类比：提取预测模型在个体样本上的公平预测能力、个体难度/区分度与 ICC 平坦度，并不等于对 LLM 基准题目做了跨群体测量不变性/DIF 检验；题目参数跨群体是否相同仍须另行检验。**IRT 用于安全评估**：安全教育基准上的 IRT 研究对 8 个安全基准、5,255 题、192 个模型拟合多维潜因子（refusal strictness、truthfulness、contextual harm）与题目参数，用于心理测量选题（报告降低评测成本约 97–99%）与 person-fit 审计（如审计 sandbagging）；它并未把“题目严重度”直接建模为单一题目参数，也不能替代安全构念效度与跨群体不变性检验。安全题目常多维、模型可能策略性拒绝/评估感知，多轮与多模态不满足局部独立。**IRT for AI Safety**（[IRT for AI Safety](source:irt-safety-2026)，2026 预印本）属早期探索，须明确潜维度、题目来源、危害/严重度评分者、判定规则与拟合检查。

### 自适应评测的选择偏差、泄露与可比性

自适应评测须公开选题算法、题库版本、种子与停止阈值：不同模型题目集不同（测试形式不等），高信息题反复曝光易泄露或进入提示缓存，应按设计给后验/信息量区间或含选题规则的模拟重放，并处理参数漂移、模型家族变化与题目修订（见 [动态、自适应与抗污染评估](topic:ev.eval.dynamic)）。

### 伪代码与复杂度

```text
输入: Y[模型 i, 题目 j], 锚题集 A, 题库参数, 先验 p0(θ), 停止阈值 τ, 最大题数 K
输出: θ̂_i 与 SE, 曝光统计, 拟合/不变性检查, 题库版本
1 固定识别约束（mean(θ)=0 或 mean(b)=0；1PL 固定 a=1），用 EM/MCMC/边际似然估 a_j,b_j,c_j
2 检查单维性、局部独立与拟合；锚题 A 固定参数并检验跨群体不变性，DIF 单列
3 for 每个模型 i: p(θ) ← p0(θ); t ← 0; 已用题集 ← 空
4   while t < K 且 sd(p) > τ:
5       j* ← argmax_{j ∈ B\已用题} E_{θ~p}[I_j(θ)]（或后验方差下降最大）
6       y ← 模型 i 对 j* 作答; p(θ) ← p(θ)·P_{j*}(θ)^y(1-P_{j*}(θ))^{1-y}/Z; t ← t+1
7   θ̂_i ← 后验均值/MAP; SE_i ← 后验标准差; 记录曝光
8 汇总: 曝光率、停止原因、锚题覆盖、区间与题库版本
复杂度: 标定 O(iter·M·J·d); 每步选题 O(J·G); 总 O(K·J·G)
前提: 单维、局部独立、参数不变; 题库标定覆盖目标能力; 选题随机化与区间校准
```

## 手算示例

### 示例一：2PL 与 3PL 的概率和信息量

2PL 取 $a=1.5,b=0.5$：$\theta=0$ 时 $P\approx0.3208$、$I=1.5^2\times0.3208\times0.6792\approx0.4903$；$\theta=1$ 时 $P\approx0.6792$、$I\approx0.4903$；$\theta=0.5$ 时 $I=0.5625$（最大）；$\theta=2$ 时 $I\approx0.1941$。同一道题在不同位置信息相差近 3 倍。

3PL 取 $a=1,b=0,c=0.25$：$\theta=0$ 时 $P=0.625$，$I=(0.375)^2\times0.375/[0.625\times(0.75)^2]=0.15$，同参数 2PL 为 0.25（少 40%）。$\operatorname{SE}(\hat\theta)\le0.30$ 需 $I\ge11.111$：2PL $a=1.5$ 题约 20 题（SE $\approx0.2981$）；2PL $a=1$ 题约 45 题；3PL 猜测 0.25 题约 75 题。区分度、猜测与题目是否落在目标能力附近决定题量。

### 示例二：CAT 选题与锚题区间

$\hat\theta=0$ 时两候选 2PL 题：X 为 $a=1,b=0$，$I=0.25$；Y 为 $a=1.5,b=0.2$，$P\approx0.4256$，$I=1.5^2\times0.4256\times0.5744\approx0.5499$。CAT 选 Y（信息更大）；答对后后验向正方向移动，下一步改选与新 $\theta$ 匹配的题。

锚题：100 道锚题平均信息 0.36 时 $I_A=36$、$\operatorname{SE}(\hat\theta)\approx0.1667$；全量映射斜率约 0.20 时全量准确率 SE 约 3.33 pp；锚题增至 400（同分布）约 1.67 pp；全量 1,000 题、$p=0.8$ 直接二项 SE 约 1.26 pp。省题同时区间变宽，须报告精度与标定条件。

### 示例三：DIF 导致的同能力概率差

群体 A、B 同一 2PL 题 $a=1$，$b_A=1.2$、$b_B=0.4$：$\theta=0$ 时 $P_A=1/(1+e^{1.2})\approx0.2315$、$P_B=1/(1+e^{0.4})\approx0.4013$，差 0.1698（约 17 pp）。群体能力相同则原始正确率差会被误读为能力差；能力不同则二者混合。应在控制 $\theta$ 后做多组 IRT/DIF 检验与多重比较校正，报告受影响题目/子分数；非均匀 DIF（$a_A\ne a_B$）时简单难度平移不够。

## 对比、变体与权衡

表 1 比较三种 IRT 模型；表 2 比较固定全量、锚题 IRT 与 CAT 三类评测设计。

| 模型 | 参数 | 信息量 | 主要假设 | 适用场景 | 主要风险 |
| --- | --- | --- | --- | --- | --- |
| 1PL Rasch | $b_j$（$a=1,c=0$） | $P(1-P)$ | 所有题区分度相同、无猜测 | 题目等质、需要简洁等值/稳定量表 | 区分度差异大时拟合差；模型冻结 |
| 2PL | $a_j,b_j$（$c=0$） | $a_j^2P(1-P)$ | 单维、局部独立、无猜测 | 多数知识/推理基准的标定与 CAT | 参数标定样本要够；题目曝光与漂移 |
| 3PL | $a_j,b_j,c_j$ | $a_j^2(P-c_j)^2(1-P)/[P(1-c_j)^2]$ | 存在可估计的猜测下限 | 多选题/可蒙对题、低能力易猜对 | 参数相关性高、需大样本；信息被压缩 |

| 设计 | 样本/题量 | 主要收益 | 依赖假设/成本 | 可比性与泄露风险 | 必须报告 |
| --- | --- | --- | --- | --- | --- |
| 固定全量题集 | $J$ 题 | 口径简单、纵向可比 | 每次全覆盖，成本高 | 题目可能泄露/饱和，但同题可比 | 题目数与版本、全量区间、污染审计 |
| 锚题/IRT 映射 | 约 100 量级锚题 | 显著降低推理/标注成本 | 题库已标定、锚题代表性、参数稳定 | 不同模型同锚题可比；但锚题泄露或漂移影响全局 | 锚题集、标定样本、区间/校准、排名稳定性 |
| CAT/Deep CAT | 按信息量自适应，约 20–100+ 题 | 按能力定位题目，缩短题量 | 题库、先验/后验模型、选题与停止规则 | 不同模型题目集不同；高曝光题泄露；需等值 | 选题/停止规则、种子、曝光、后验 SE、题库版本 |

## 误区、反例与失效边界

**误区一：IRT 的 $\theta$ 就是通用智能。** 同一模型在不同基准的 $\theta$ 相关但不可互换；$\theta$ 是相对特定题库/能力维度的位置。多维题库被单维 IRT 压成有偏分数，应做维度检验。

**误区二：锚题能被无条件压到 100 题且排名不变。** 锚题只覆盖容易题或旧题型时，新模型饱和、$\hat\theta$ 被截断；锚题被污染则映射虚高；忽略参数误差会使区间过窄。tinyBenchmarks 的节省是特定题库与条件的经验结果。

**误区三：CAT 自动更省且更公平。** 某能力区间题量少时 SE 增大；高曝光题增加泄露与过拟合；停止规则与回答相关会使后验偏；缺种子、题库版本与曝光报告则不可复现。

**误区四：IRT 模型拟合好就证明测量有效。** 拟合只说明数据符合某模型，不证明构念正确或能预测外部标准；还需内容效度、外部相关与跨群体不变性（见 [评估理论、指标与基准设计](topic:ev.eval.theory)）；安全评估中模型可能策略性作答。

**误区五：人类测验的 IRT 参数可直接搬到 LLM。** 人类考试题与 AI 能力结构、数据暴露和猜测行为不同；2025 年 position 论文 [Stop Evaluating AI with Human Tests](source:stop-human-tests-2025) 主张 AI 专用测试，[LLM Psychometrics Survey](source:llm-psychometrics-survey-2025)（2025 预印本综述）亦指出仍需开放研究。

**误区六：自适应省样本就无需报告不确定性。** 20 题 CAT 达到 $\operatorname{SE}(\theta)=0.30$ 只是理想渐近值；应含标定误差、模型拟合与选题随机性；只报“省了 80% 题”无法判断排名差异是否超出误差。

**边界**：方差/区间见 [抽样方差与置信区间](unit:ev.eval.stats.ci)，配对见 [显著性检验与成对比较](unit:ev.eval.stats.compare)；动态换题与私有测试见 [动态、自适应与抗污染评估](topic:ev.eval.dynamic)；安全风险见 [安全与红队评估](topic:ev.eval.safety)；裁判元评估见 [LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge)。

## 前沿、争议与开放问题

- **会议论文（ICML 2024）** [tinyBenchmarks](source:tinybenchmarks-2024)：IRT 与锚题减少样本量；标定、代表性与跨基准泛化依赖配置。
- **预印本（2024）** [Fairness Evaluation with Item Response Theory](source:fairness-irt-2024)：用 IRT 评估预测模型在个体样本上的公平性；不是 LLM 基准跨群体 DIF 证据，群体定义、样本量与 DIF 多重比较需另行审慎处理。
- **期刊（Psychometrika 2026；2025 预印本）** [Deep Computerized Adaptive Testing](source:deep-cat-2025)：贝叶斯稀疏多维 IRT、后验采样与双深度 Q 学习选题；开放问题是后验校准、训练分布覆盖与可解释性。
- **预印本（2026）** [Item Response Theory for AI Safety](source:irt-safety-2026)：8 个安全基准、5,255 题、192 个模型的多维潜因子与题目参数拟合，用于选题与 person-fit 审计；单维性、局部独立与策略性作答未验证。
- **同行评议（AACL-IJCNLP 2026）** [Psychometric Analysis of Residual Judging Difficulty](source:psychometric-judge-2026)：裁判残差难度的心理测量分析，提示“裁判难例”可能多维。
- **预印本（2025）** [LLM Psychometrics Survey](source:llm-psychometrics-survey-2025)、[Psychometric Leaderboards](source:psychometric-leaderboards-2025)、[Evaluating LLMs with Psychometrics](source:evaluating-llm-psychometrics-2024)：综述、排行榜与评估三视角；构念效度与跨群体不变性仍开放。
- **预印本 position（2025）** [Stop Evaluating AI with Human Tests](source:stop-human-tests-2025)：主张 AI 专用测试；可借用测量学工具，不是人类测验题目。

开放问题：①单维还是多维/分层；②参数漂移与锚题泄露；③CAT 可信区间与“同分”定义；④安全严重度、拒绝与易感性的区分；⑤心理测量工具与 AI 专用任务的边界。2024–2026 仍以预印本/少量会议论文为主，外部效度证据不足。

## 自测与面试追问

1. 写出 2PL 答对概率与信息量；$a=1.5,b=0.5$ 时 $\theta=0$ 与 $\theta=0.5$ 的信息量各多少？  
   要点：$P=1/(1+e^{-1.5(\theta-0.5)})$，$I=a^2P(1-P)$；$\theta=0$ 时 $P\approx0.3208$、$I\approx0.4903$，$\theta=0.5$ 时 $I=0.5625$；离 $b$ 远时 $P(1-P)\to0$。
2. 3PL 的 $c=0.25$ 如何改变信息量？$a=1,b=0,\theta=0$ 时比 2PL 少多少？$\operatorname{SE}=0.3$ 各需多少题？  
   要点：$I=0.15$ vs 2PL 的 0.25（少 40%）；$I\ge11.111$，2PL（$a=1$）约 45 题、3PL 约 75 题。
3. 100 道锚题平均信息 0.36、全量斜率 0.20 时映射分数 SE 多少？全量 1,000 题 $p=0.8$ 直接评测 SE 多少？  
   要点：$\operatorname{SE}(\theta)=0.1667$，$\operatorname{SE}(p)\approx0.0333$（3.33 pp）；直接约 1.26 pp；锚题省题但区间更宽，须报告精度与校准。
4. CAT 选题为什么让两模型比较变难？给出至少两种补救。  
   要点：两模型看到不同题，难度分布随能力与选题变化，原始正确率不可比；补救：共同锚题配对、IRT 统一量表并传播区间、固定测试形式或模拟重放；须报告题库版本、种子、曝光。
5. $\theta=0$、$b_A=1.2$、$b_B=0.4$、$a=1$ 时同能力答对概率差多少？发现 DIF 如何报告处理？  
   要点：$P_A\approx0.2315$、$P_B\approx0.4013$，差 0.1698；确认均匀/非均匀 DIF，控制 $\theta$ 检验参数差异并做多重比较校正，报告受影响题目/群体与分值，必要时分群体报告或等值。

## 参考资料与来源

- [tinyBenchmarks](source:tinybenchmarks-2024)：ICML 2024 会议论文；IRT 与锚题减样本量。
- [Fairness Evaluation with Item Response Theory](source:fairness-irt-2024)：2024 预印本；用 IRT 评估预测模型个体公平性，不是 LLM 跨群体 DIF 证据。
- [Deep Computerized Adaptive Testing](source:deep-cat-2025)：Psychometrika 2026 期刊；贝叶斯稀疏多维 IRT、后验采样与 double deep Q-learning 选题。
- [Item Response Theory for AI Safety](source:irt-safety-2026)：2026 预印本；安全基准多维潜因子（含 contextual harm）与题目参数建模、选题与 person-fit 审计。
- [Psychometric Analysis of Residual Judging Difficulty](source:psychometric-judge-2026)：AACL-IJCNLP 2026 同行评议；裁判残差难度。
- [LLM Psychometrics Survey](source:llm-psychometrics-survey-2025)：2025 预印本综述。
- [Psychometric Leaderboards](source:psychometric-leaderboards-2025)：2025 预印本；心理测量改进排行榜。
- [Evaluating LLMs with Psychometrics](source:evaluating-llm-psychometrics-2024)：2024 预印本。
- [Stop Evaluating AI with Human Tests](source:stop-human-tests-2025)：2025 预印本 position；主张 AI 专用测试。

## 覆盖检查与边界

本单元覆盖 `ev.eval.stats.adaptive` 全部要点：①IRT 将答对概率建模为能力与题目参数（难度、区分度、猜测）的函数，用信息量而非固定题量设计评测；②tinyBenchmarks 用 IRT 与锚题估计减少样本量，并说明其依赖题库标定、代表性与锚题稳定性；③CAT 按后验能力/信息选题，Deep CAT 用贝叶斯稀疏多维 IRT、后验采样与神经网络双深度 Q 学习（选题策略）改进选题与估计；④公平性评估需检验测量不变性与 DIF（Fair-IRT 为个体公平性评估类比，不是 LLM DIF 证据），IRT 也可用于安全评估的多维潜因子（含危害/严重度相关维度）与题目参数建模；⑤自适应与动态换题带来选择偏差、泄露与可比性问题，需固定版本、种子、标定与区间，不能只报省样本。手算数字已复算：2PL/3PL 信息量 0.4903/0.5625/0.1941/0.15；题数 20/45/75；锚题区间 3.33 pp 与 1.67 pp；DIF 差 0.1698。

**边界**：抽样方差与区间见 [抽样方差与置信区间](unit:ev.eval.stats.ci)；配对比较见 [显著性检验与成对比较](unit:ev.eval.stats.compare)；动态刷新与私有测试见 [动态、自适应与抗污染评估](topic:ev.eval.dynamic)；安全风险见 [安全与红队评估](topic:ev.eval.safety)；裁判元评估见 [LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge)。

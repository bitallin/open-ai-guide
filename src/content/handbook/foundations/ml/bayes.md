---
uid: fnd.ml.bayes
kind: topic
title: 贝叶斯推断与概率建模
description: "从后验建模到可计算近似，串起概率图模型、MCMC、变分推断、高斯过程与贝叶斯神经网络，建立不确定性量化与决策的完整路线。"
reviewed: "2026-12-23"
status: published
---

## 模块问题与学习目标

把一个模型参数看成确定常数、只给出一个点估计，在数据稀少、分布可能变化或需要拒绝预测的场景里往往不够。比如只观察到 10 次点击、某个诊所只有 3 个病例、自动驾驶在训练集外看到异常目标，我们需要的不是“最可能的权重”，而是**在看到证据后各种参数值、各种结果各有多大可能**，并据此决定预测、置信程度与下一步行动。贝叶斯推断用先验 $p(\theta)$ 表达建模前的信息，用似然 $p(D\mid\theta)$ 表达数据如何依赖参数，再用贝叶斯规则得到后验 $p(\theta\mid D)$ 与后验预测分布 $p(x_{\text{new}}\mid D)$，把“知道多少”与“知道得有多确定”放进同一个概率语言。

真正的困难不在写公式，而在三个层面：**表示**（怎样把条件独立假设写成概率图模型，怎样选择共轭或层次结构）、**计算**（高维积分 $\int p(D\mid\theta)p(\theta)\,d\theta$ 通常没有闭式解，需要 MCMC 或变分推断）以及**判断**（近似后验可靠吗？先验影响多大？模型比较使用什么目标？不确定性是否校准，能否用于决策？）。因此，本模块不只介绍“先验—似然—后验”的定义，而是沿着“建模语言 → 精确可解的特例 → 两条近似计算路线 → 函数空间与深度模型中的不确定性”逐步展开。

本模块学完后，你应能：

- 写出贝叶斯模型的后验、后验预测与决策规则，并用概率图模型、因子图与 d-分离判断条件独立结构；
- 推导 Beta–Binomial、Dirichlet–Categorical、Normal–Inverse-Wishart 等共轭更新，解释边缘似然、贝叶斯因子、层次先验、经验贝叶斯与收缩；
- 说明 MCMC 的平稳性、细致平衡、混合与诊断量，比较 Metropolis–Hastings、Gibbs、HMC/NUTS 的适用条件与代价；
- 从 Jensen 与 KL 两个角度推导 ELBO，写出平均场坐标上升、重参数化梯度与黑盒变分，并诊断 posterior collapse 等失效；
- 推导高斯过程回归的预测均值与方差、用边缘似然学习核超参数、理解 GP 分类的拉普拉斯近似与稀疏近似；
- 区分认知不确定性与偶然不确定性，解释拉普拉斯近似、Bayes by Backprop、MC Dropout 与深度集成的贝叶斯解释、校准与 OOD 检测的边界。

先修是 [概率论与统计推断](topic:fnd.math.probability)，尤其是其中的 [条件概率、贝叶斯定理与推断](unit:fnd.math.probability.bayes-conditioning) 与 [随机过程、马尔可夫链与混合时间](unit:fnd.math.probability.stochastic)；微积分中的梯度与 Hessian、线性代数中的正定性、信息论中的 KL 散度会反复出现。若只想快速回顾贝叶斯公式与初等共轭更新，可直接阅读先修单元；本模块从“如何把贝叶斯模型真正算出来”开始。

## 知识单元与知识树

本模块由 5 个知识单元组成。它们不是并列的名词清单，而是“一个建模内核 + 两条计算路线 + 两类函数/深度模型”的分工结构：

| 单元 | 核心问题 | 关键工具 | 与相邻单元的分工 |
| --- | --- | --- | --- |
| [贝叶斯推断、概率图模型与证据](unit:fnd.ml.bayes.foundations) | 如何写出一个贝叶斯模型并比较模型？ | 后验与后验预测、DAG/无向图/因子图、d-分离、共轭与层次先验、边缘似然、决策 | 建立建模语言与精确可解结构；高阶近似算法交给单元 2、3 |
| [马尔可夫链蒙特卡洛：Metropolis–Hastings 到 HMC](unit:fnd.ml.bayes.mcmc) | 后验积分算不动时如何采样？ | 细致平衡、平稳分布、MH、Gibbs、HMC/NUTS、ESS、R-hat、散度 | 提供渐近一致的采样路线；马尔可夫链混合理论在概率模块，不在此重复证明 |
| [变分推断、ELBO 与黑盒变分](unit:fnd.ml.bayes.vi) | 如何把推断变成可扩展的优化？ | Jensen/KL、ELBO、平均场 CAVI、重参数化、得分函数、BBVI、归一化流 | 提供有偏但可扩展的优化路线；VAE 架构与生成目标在生成模型主题 |
| [高斯过程、核函数与贝叶斯非参数](unit:fnd.ml.bayes.gp) | 如何直接在函数空间上做贝叶斯推断？ | GP 先验、核函数、预测均值方差、边缘似然、拉普拉斯近似、诱导点 | 覆盖 GP 回归/分类与可扩展近似；核技巧主线在经典模型主题，NTK 在深度学习理论主题 |
| [贝叶斯神经网络、不确定性分解与校准](unit:fnd.ml.bayes.bnn) | 深度模型怎样表达“我不知道”？ | 权重后验、拉普拉斯、Bayes by Backprop、MC Dropout、深度集成、认知/偶然不确定性、校准、OOD | 把贝叶斯思想落到深度网络与部署决策；OOD 评估流程与选择性预测归分布偏移主题 |

<figure class="theory-figure">
<svg viewBox="0 0 760 250" role="img" aria-labelledby="bayes-map-title bayes-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="bayes-map-title">贝叶斯推断知识地图</title>
<desc id="bayes-map-desc">从先验与似然出发得到后验和后验预测；下排从左到右依次是共轭与概率图模型的精确表示、MCMC 采样、变分推断优化、高斯过程和贝叶斯神经网络五类方法。</desc>
<defs><marker id="bayes-map-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<rect x="20" y="24" width="120" height="54" rx="8" fill="#eef5f3" stroke="#057465" stroke-width="1.6"/>
<text x="80" y="46" text-anchor="middle" font-size="13" fill="#152234" font-family="sans-serif">先验</text>
<text x="80" y="64" text-anchor="middle" font-size="13" fill="#152234" font-family="sans-serif">p(θ)</text>
<rect x="190" y="24" width="140" height="54" rx="8" fill="#eef5f3" stroke="#057465" stroke-width="1.6"/>
<text x="260" y="46" text-anchor="middle" font-size="13" fill="#152234" font-family="sans-serif">似然</text>
<text x="260" y="64" text-anchor="middle" font-size="13" fill="#152234" font-family="sans-serif">p(D | θ)</text>
<rect x="380" y="24" width="150" height="54" rx="8" fill="#eef5f3" stroke="#057465" stroke-width="1.6"/>
<text x="455" y="46" text-anchor="middle" font-size="13" fill="#152234" font-family="sans-serif">后验</text>
<text x="455" y="64" text-anchor="middle" font-size="13" fill="#152234" font-family="sans-serif">p(θ | D) ∝ 似然 × 先验</text>
<rect x="590" y="24" width="150" height="54" rx="8" fill="#eef5f3" stroke="#057465" stroke-width="1.6"/>
<text x="665" y="46" text-anchor="middle" font-size="13" fill="#152234" font-family="sans-serif">后验预测与决策</text>
<text x="665" y="64" text-anchor="middle" font-size="13" fill="#152234" font-family="sans-serif">p(x* | D)，贝叶斯风险</text>
<line x1="140" y1="51" x2="188" y2="51" stroke="#586779" stroke-width="1.8" marker-end="url(#bayes-map-arrow)"/>
<line x1="330" y1="51" x2="378" y2="51" stroke="#586779" stroke-width="1.8" marker-end="url(#bayes-map-arrow)"/>
<line x1="530" y1="51" x2="588" y2="51" stroke="#586779" stroke-width="1.8" marker-end="url(#bayes-map-arrow)"/>
<line x1="455" y1="78" x2="455" y2="112" stroke="#586779" stroke-width="1.8" marker-end="url(#bayes-map-arrow)"/>
<line x1="455" y1="112" x2="80" y2="112" stroke="#586779" stroke-width="1.2"/>
<line x1="455" y1="112" x2="250" y2="112" stroke="#586779" stroke-width="1.2"/>
<line x1="455" y1="112" x2="420" y2="112" stroke="#586779" stroke-width="1.2"/>
<line x1="455" y1="112" x2="590" y2="112" stroke="#586779" stroke-width="1.2"/>
<line x1="80" y1="112" x2="80" y2="132" stroke="#586779" stroke-width="1.2" marker-end="url(#bayes-map-arrow)"/>
<line x1="250" y1="112" x2="250" y2="132" stroke="#586779" stroke-width="1.2" marker-end="url(#bayes-map-arrow)"/>
<line x1="420" y1="112" x2="420" y2="132" stroke="#586779" stroke-width="1.2" marker-end="url(#bayes-map-arrow)"/>
<line x1="590" y1="112" x2="590" y2="132" stroke="#586779" stroke-width="1.2" marker-end="url(#bayes-map-arrow)"/>
<rect x="20" y="136" width="124" height="72" rx="8" fill="#f7f9fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="82" y="158" text-anchor="middle" font-size="12" fill="#152234" font-family="sans-serif">共轭、图模型</text>
<text x="82" y="175" text-anchor="middle" font-size="12" fill="#152234" font-family="sans-serif">精确推断 / 证据</text>
<text x="82" y="193" text-anchor="middle" font-size="11" fill="#586779" font-family="sans-serif">单元 1</text>
<rect x="188" y="136" width="124" height="72" rx="8" fill="#f7f9fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="250" y="158" text-anchor="middle" font-size="12" fill="#152234" font-family="sans-serif">MCMC</text>
<text x="250" y="175" text-anchor="middle" font-size="12" fill="#152234" font-family="sans-serif">MH / Gibbs / NUTS</text>
<text x="250" y="193" text-anchor="middle" font-size="11" fill="#586779" font-family="sans-serif">单元 2</text>
<rect x="358" y="136" width="124" height="72" rx="8" fill="#f7f9fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="420" y="158" text-anchor="middle" font-size="12" fill="#152234" font-family="sans-serif">变分推断</text>
<text x="420" y="175" text-anchor="middle" font-size="12" fill="#152234" font-family="sans-serif">ELBO / 重参数化</text>
<text x="420" y="193" text-anchor="middle" font-size="11" fill="#586779" font-family="sans-serif">单元 3</text>
<rect x="528" y="136" width="124" height="72" rx="8" fill="#f7f9fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="590" y="158" text-anchor="middle" font-size="12" fill="#152234" font-family="sans-serif">高斯过程</text>
<text x="590" y="175" text-anchor="middle" font-size="12" fill="#152234" font-family="sans-serif">函数空间先验</text>
<text x="590" y="193" text-anchor="middle" font-size="11" fill="#586779" font-family="sans-serif">单元 4</text>
<rect x="636" y="136" width="104" height="72" rx="8" fill="#f7f9fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="688" y="158" text-anchor="middle" font-size="12" fill="#152234" font-family="sans-serif">贝叶斯</text>
<text x="688" y="175" text-anchor="middle" font-size="12" fill="#152234" font-family="sans-serif">神经网络</text>
<text x="688" y="193" text-anchor="middle" font-size="11" fill="#586779" font-family="sans-serif">单元 5</text>
</svg>
<figcaption>

图 1：本模块的知识地图。上半部分是所有单元共享的“先验—似然—后验—预测/决策”主干；下半部分先回答“精确结构是什么”（单元 1），再沿采样与优化两条路线计算后验（单元 2、3），最后进入函数空间（单元 4）与深度网络（单元 5）两类不确定性建模。

</figcaption>
</figure>

知识树的主轴是**可计算性**：共轭模型与低树宽图模型有闭式或多项式时间推断；一般模型需要近似，于是分成 MCMC（用随机样本逼近积分、渐近无偏）与变分推断（用优化找最接近的可解分布、有偏但可扩展）。GP 与 BNN 则把同一个后验思想放到不同的对象上：GP 在函数空间上做高斯假设，回归时有闭式解；BNN 在庞大权重空间上做后验，必须借助拉普拉斯、变分、Dropout 或集成。理解这条主轴，比记住某个采样器或某个下界的名字更重要。

## 技术演进与跨领域关联

在 [机器学习与优化理论的技术演进](story:fnd.ml) 中，贝叶斯路线从“如何从数据反推未知原因”起步：18–19 世纪拉普拉斯与贝叶斯研究逆概率；20 世纪统计决策理论把先验、损失与后验风险形式化，图模型用条件独立把联合分布压缩为局部因子。计算上，Metropolis 等人在 1953 年用随机抽样研究统计物理中的状态方程（[Metropolis 等，1953](source:metropolis-1953)），Hastings 在 1970 年把它推广为通用的 Metropolis–Hastings 算法（[Hastings，1970](source:hastings-1970)）；2014 年的 NUTS 用哈密顿动力学与自适应路径长度显著改善了连续后验采样（[Hoffman–Gelman，2014](source:hoffman-2014-nuts)）。另一条路线在 20 世纪末至 2010 年代发展为变分推断：用 ELBO 把积分变成优化（综述见 [Blei 等，2017](source:blei-2017-vi)），重参数化技巧又把随机梯度带进隐变量模型与神经网络（[Kingma–Welling，2014](source:kingma-2014-vae)）。与此同时，高斯过程提供了函数空间的闭式贝叶斯回归（[Rasmussen–Williams，2006](source:rasmussen-williams-2006-gpml)），Bayes by Backprop、MC Dropout 与不确定性分解把后验思想带进深度网络（[Blundell 等，2015](source:blundell-2015-bayes-by-backprop)；[Gal–Ghahramani，2016](source:gal-2016-dropout-bayes)；[Kendall–Gal，2017](source:kendall-gal-2017)）。2024 年发表于 *Nature* 的语义熵工作则把“对答案含义进行采样并量化不确定性”用于检测大语言模型的幻觉（[Farquhar 等，2024](source:farquhar-2024-semantic-entropy)）。

跨领域接口可以这样定位：

- 与 [概率论与统计推断](topic:fnd.math.probability)：提供贝叶斯公式、条件独立、马尔可夫链与估计理论；本模块不再重复初等贝叶斯公式与共轭推导，而是处理建模流程、图表示与可计算推断。
- 与 [信息论与熵](topic:fnd.math.information)：KL 散度就是变分目标与证据间隙，互信息用于分解认知不确定性；信息几何的 Fisher 信息还出现在自然梯度、HMC 质量矩阵与拉普拉斯近似中。
- 与 [学习理论与泛化](topic:fnd.ml.learning)：PAC-Bayes 也用先验与后验的 KL 给出频率派泛化界，但它不是贝叶斯后验计算；两者共享工具，目标不同（见 [PAC-Bayes、压缩界与最小描述长度](unit:fnd.ml.learning.pac-bayes)）。
- 与 [生成模型基础](topic:fnd.dl.generative)：VAE 的 ELBO、归一化流与扩散模型的变分下界都使用本模块的推断工具；但 VAE 架构、解码器设计与生成目标归生成模型主题（见 [隐变量模型与变分自编码器](unit:fnd.dl.generative.vae-elbo)）。
- 与 [经典机器学习模型](topic:fnd.ml.classical)：朴素贝叶斯、HMM、CRF 是贝叶斯/概率图方法在序列与分类中的应用，但序列推断（前向-后向、Viterbi）归经典模型主题；本模块只讲通用 PGM 的表示与条件独立。
- 与 [模型评估与统计推断](topic:fnd.ml.statistics) 和 [分布偏移、鲁棒性与 OOD 泛化](topic:fnd.ml.shift)：校准指标、Brier/ECE、OOD 检测与选择性预测的评估细节归这两个主题；本模块负责后验预测、认知/偶然不确定性与 BNN 方法本身。

## 学习路线与学习成果

推荐从单元 1 开始，然后按目标分流；三条常见路线如下：

| 学习路线 | 推荐顺序 | 适合的读者 | 检查点 |
| --- | --- | --- | --- |
| 推断计算路线 | 单元 1 → 单元 2 → 单元 3 | 想从零实现采样或变分推断、做贝叶斯建模 | 能推导细致平衡与 ELBO，解释 MCMC 与 VI 的偏差/方差与收敛诊断 |
| 不确定性与深度模型路线 | 单元 1 → 单元 3 → 单元 4 → 单元 5 | 做模型部署、OOD、校准与大模型评估 | 能区分认知/偶然不确定性，比较 GP/BNN/集成/MC Dropout 的假设与代价 |
| 理论决策路线 | 单元 1 → 单元 2 → 单元 4 → 单元 5 | 研究模型选择、贝叶斯非参数与科学推断 | 能解释边缘似然为何偏好简洁模型、GP 边缘似然如何学核、后验近似何时误导决策 |

可观察的学习成果与知识数据中的主题目标一一对应：

1. **后验计算与近似**：给定一个小型贝叶斯模型，能写出后验、后验预测与决策规则；遇到不可解积分时，能选择共轭、MCMC、VI 或拉普拉斯近似，并说明近似方向与误差来源。
2. **不确定性建模**：能定义认知不确定性与偶然不确定性，解释 GP、BNN、MC Dropout 与深度集成如何近似后验，并从校准、OOD 与计算成本三个维度评价它们。
3. **模型比较与边界意识**：能写出边缘似然与贝叶斯因子，解释先验敏感性、经验贝叶斯收缩与模型错配的影响；能判断一个“贝叶斯”主张是否只是 MAP 正则化、近似后验或频率派风险证书。

每个单元都应配合手算示例与自测题；读完后先不看公式复述推导，再用数值例子核对常数与符号，最后运行 `node scripts/theory-report.mjs` 检查结构完整性。

## 研究前沿与开放问题

2024–2026 年与本模块直接相关的前沿集中在“把不确定性带到深度模型与生成式系统”：

- **语义熵与幻觉检测**。Farquhar 等人在 *Nature* 上提出不是对词序列直接求熵，而是把多次生成按语义等价类聚合后计算语义熵，用于识别大语言模型可能编造的答案（[Farquhar 等，2024](source:farquhar-2024-semantic-entropy)，同行评议）。它把“后验预测分布的熵”思想迁移到输出语义层面，但语义等价判定器、采样预算、长文本与多模态覆盖、以及熵值校准仍是开放问题；它也不是对网络权重的贝叶斯后验。
- **不确定性量化方法与度量的系统比较**。2026 年预印本综述整理可信深度学习中的贝叶斯/集成/拉普拉斯/变分等不确定性方法与评估度量（[Gillis–Trappenberg，2026](source:uncertainty-uq-2026)，预印本），强调校准、OOD、选择性预测与计算成本不能用一个指标概括。该领域的方法报告常受数据集、模型规模与调参预算影响，结论需要跨设置复验。
- **可扩展的近似后验质量**。在基础模型规模上，精确 MCMC 往往不可行，而平均场 VI、拉普拉斯近似与 MC Dropout 可能低估后验方差或过度自信；深度集成经验上强，但其与贝叶斯后验的理论关系仍有限。如何在万亿参数模型上得到既校准又可用于决策的后验近似，是当前核心开放问题。

此外，贝叶斯模型比较在复杂模型上依赖难以准确估计的边缘似然；先验敏感性、模型错配下的“后验集中到 KL 投影”以及层次模型中的可识别性/几何问题，都提醒读者不要把“写出后验”误认为“得到可信不确定性”。

## 模块边界与阅读提示

为避免重复，本模块与其他主题划清如下边界：

- **概率论先修**（[概率论与统计推断](topic:fnd.math.probability)）：负责概率规则、常见分布、估计量性质与马尔可夫链混合理论；本模块负责后验建模、图表示、近似推断与不确定性应用。
- **经典序列模型**（[经典机器学习模型](topic:fnd.ml.classical)）：朴素贝叶斯、HMM、CRF 的序列推断与生成式分类在此；本模块只讲通用 PGM 的表示与条件独立（见 [朴素贝叶斯、HMM 与序列模型](unit:fnd.ml.classical.probabilistic-hmm)）。
- **因果图**（[因果推断与因果机器学习](topic:fnd.ml.causal)）：DAG 的干预语义、结构因果模型、do-演算与反事实在此；本模块只把 DAG 当作条件独立的表示工具（见 [因果图、d-分离与结构因果模型](unit:fnd.ml.causal.graphs)）。
- **生成模型与 VAE**（[生成模型基础](topic:fnd.dl.generative)）：VAE 的架构、解码器、生成目标与扩散/流匹配在此；本模块负责一般变分推断算法与 ELBO 的推断解释。
- **NLP 主题模型**：LDA 等文本主题模型归 [NLP 与文本表示](topic:fnd.nlp.textclass) 相关主题，本模块只在变分推断例子中说明其平均场结构而不展开文本建模。
- **频率派泛化界**：PAC-Bayes 是 [学习理论与泛化](topic:fnd.ml.learning) 的泛化证书，不归入本模块；本模块与它共享 KL 与先验/后验语言。
- **评估与偏移**：校准指标基础、OOD 评估协议、选择性预测与分布偏移校正分别见 [模型评估与统计推断](topic:fnd.ml.statistics) 与 [分布偏移、鲁棒性与 OOD 泛化](topic:fnd.ml.shift)；本模块只定义方法并指出边界。

阅读时建议把“定义—假设—算法—反例”作为一个单元的最小单位：每个单元都给出严格定义、完整推导、可直接复算的手算示例、方法对比、失效条件与自测。单元之间通过 `unit:` 链接交叉引用，主题页只做导航与综合，不复制单元正文。

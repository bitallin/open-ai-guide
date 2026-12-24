---
uid: fnd.dl.generative
kind: topic
title: 生成模型基础
description: 建立自回归、VAE、GAN、归一化流与能量模型五条生成路线的统一地图，推导各自目标函数、比较似然与采样代价，并导航五个知识单元的进入顺序与边界。
order: 3
reviewed: "2026-12-23"
status: published
---

## 模块问题与学习目标

给定一批观测样本 $x\sim p_{\mathrm{data}}(x)$，生成建模要回答三个相互关联的问题：怎样用参数化模型 $p_\theta(x)$ 近似数据分布？怎样从模型采样并估计密度？怎样把隐变量或能量结构变成可学习的表示？与分类、回归不同，生成任务没有逐样本标签，“好模型”必须同时接受**似然、样本质量、多样性、计算成本与评估可靠性**的检验，而这些目标经常彼此冲突。

本模块只负责生成模型的**总体地图与五条经典路线**：自回归分解、变分自编码器（VAE）、生成对抗网络（GAN）、归一化流（flows）与能量模型（EBM）。扩散模型与流匹配把去噪、分数与连续时间传输推到中心，其 ELBO、SDE/ODE、采样器与条件生成的完整推导归入 [扩散模型与流匹配](topic:fnd.dl.diffusion)；本主题不重复这些细节，只在需要时交叉链接。学完本主题，你应能

- 写出五条路线的目标函数，并指出每条路线究竟优化了什么：精确分解似然、似然下界、对抗均衡、变量替换后的精确似然，还是能量差/分数；
- 面对“精确似然、隐空间表示、快速采样、高保真样本”这些需求，判断哪条路线在什么条件下更合适，以及代价是什么；
- 识别并解释典型失效：自回归的曝光偏差、VAE 的后验坍塌、GAN 的模式坍塌与梯度饱和、流的拓扑/维度约束、EBM 的配分函数求解与慢混合；
- 在阅读论文与评估生成模型时，区分训练损失、似然、分布距离与感知指标，不把单一数字当成普遍结论。

## 知识树与单元分工

生成模型之所以分成五条路线，根源在于“如何对待不可解的归一化常数与隐变量积分”。五个单元按以下逻辑分工，而不是五种互不相干的算法清单。

<figure class="theory-figure">
<svg viewBox="0 0 720 250" role="img" aria-labelledby="gen-map-title gen-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="gen-map-title">生成建模五条路线的地图</title>
<desc id="gen-map-desc">中央是待建模的数据分布，五条路线从不同侧面逼近它：自回归逐项分解，VAE 用变分下界和隐变量，GAN 用生成器判别器博弈，归一化流用可逆变换，能量模型用未归一化能量与配分函数。</desc>
<defs><marker id="gm-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<rect x="270" y="95" width="180" height="58" rx="10" fill="#e6f3ef" stroke="#057465" stroke-width="2"/>
<text x="360" y="130" text-anchor="middle" font-size="15" fill="#152234">数据分布 p_data</text>
<g font-size="13" fill="#152234" text-anchor="middle">
<rect x="20" y="15" width="150" height="50" rx="8" fill="#f4f7fa" stroke="#8aa0b3"/>
<text x="95" y="36">自回归分解</text><text x="95" y="54">链式法则 · 精确似然</text>
<rect x="20" y="185" width="150" height="50" rx="8" fill="#f4f7fa" stroke="#8aa0b3"/>
<text x="95" y="206">变分自编码器</text><text x="95" y="224">隐变量 · ELBO</text>
<rect x="285" y="15" width="150" height="50" rx="8" fill="#f4f7fa" stroke="#8aa0b3"/>
<text x="360" y="36">生成对抗网络</text><text x="360" y="54">博弈 · 隐式分布</text>
<rect x="550" y="15" width="150" height="50" rx="8" fill="#f4f7fa" stroke="#8aa0b3"/>
<text x="625" y="36">归一化流</text><text x="625" y="54">可逆变换 · 变量替换</text>
<rect x="550" y="185" width="150" height="50" rx="8" fill="#f4f7fa" stroke="#8aa0b3"/>
<text x="625" y="206">能量模型</text><text x="625" y="224">未归一化势 · 配分函数</text>
</g>
<g stroke="#586779" stroke-width="1.6" fill="none" marker-end="url(#gm-arrow)">
<path d="M170 48 C 220 65, 245 85, 300 110"/>
<path d="M170 200 C 220 185, 245 165, 300 138"/>
<path d="M360 65 V 93"/>
<path d="M550 48 C 500 65, 475 85, 420 110"/>
<path d="M550 200 C 500 185, 475 165, 420 138"/>
</g>
<text x="360" y="243" text-anchor="middle" font-size="12" fill="#586779">扩散 / 流匹配在连续时间上结合分数与传输，见另一主题</text>
</svg>
<figcaption>

图 1：五条经典路线都把数据分布作为目标，但对“归一化常数、隐变量积分和采样路径”的处理方式不同；扩散与流匹配是连续时间上的进一步综合。

</figcaption>
</figure>

| 顺序 | 知识单元 | 核心问题 | 主要产出 | 边界 |
| --- | --- | --- | --- | --- |
| 1 | [自回归分解与似然建模](unit:fnd.dl.generative.autoregressive) | 怎样把联合分布写成可训练的逐项条件概率？ | 链式分解、教师强制并行、顺序采样误差、WaveNet 与连续波形量化 | 负责离散/连续序列的似然分解；不展开 Transformer 注意力计算 |
| 2 | [隐变量模型与变分自编码器](unit:fnd.dl.generative.vae-elbo) | 隐变量积分不可解时怎样学习？ | 边际似然不可解、ELBO 分解、重参数化、后验坍塌与 β 权衡 | 只讲 VAE 特有推导；一般变分推断算法见 [贝叶斯推断](topic:fnd.ml.bayes) |
| 3 | [生成对抗网络与极小极大博弈](unit:fnd.dl.generative.gan-game) | 不显式定义似然能否生成样本？ | 极小极大目标、最优判别器、JS 散度、非饱和损失、FID/IS 评估 | 负责博弈目标与评估；不重复扩散采样器等在扩散主题 |
| 4 | [归一化流、可逆变换与变量替换](unit:fnd.dl.generative.flows) | 如何得到可计算且精确的似然？ | 变量替换、RealNVP 耦合层、MAF/IAF、连续流与神经 ODE | 是精确似然模型与连续流的桥梁；流匹配的回归目标见 [扩散模型与流匹配](topic:fnd.dl.diffusion) |
| 5 | [能量模型、Hopfield 网络与生成建模统一视角](unit:fnd.dl.generative.ebm) | 未归一化能量能否统一记忆与生成？ | Boltzmann 分布、对比散度与 RBM、Hopfield 动力学、现代 Hopfield 与注意力、score 视角 | MCMC 通用算法归 [马尔可夫链蒙特卡洛](unit:fnd.ml.bayes.mcmc)；扩散推导由扩散主题负责 |

这个顺序有依赖关系：单元 1 只用到条件概率，却是理解单元 2“为什么需要隐变量”的参照；单元 2 的变分思想支撑单元 4 中的流式后验改进；单元 3 与它们并列，展示“不写似然”的另一条路；单元 5 用能量和分数把前面几条路线的目标联系起来，也是进入扩散/score 主题的接口。表中所列的边界是唯一归属约定，遇到重复内容时以对应单元为准。

## 在技术演进主线中的位置

生成模型在深度学习发展史中经历了从“显式概率图模型”到“深度参数化 + 大规模采样”的迁移，主线可对照 [深度学习演进主线](story:fnd.dl)：

- **早期：能量与马尔可夫网络。** Hopfield 网络把记忆写成能量极小点 [hopfield-1982](source:hopfield-1982)，20 世纪 80 年代的 Boltzmann 机/受限 Boltzmann 机（RBM）用能量函数定义联合分布，并尝试用 Gibbs 采样与对比散度训练；受限于配分函数和混合速度，很难直接扩展到高维图像。可表示性与可训练性之间的落差，是后来变分与对抗路线出现的背景。
- **2013–2014：隐变量与博弈的突破。** VAE 用变分下界绕开不可解的后验积分，把重参数化变成低方差梯度 [kingma-2014-vae](source:kingma-2014-vae)；GAN 则完全放弃显式似然，用判别器的分类信号引导生成器 [goodfellow-2014-gan](source:goodfellow-2014-gan)。二者分别代表了“近似似然”与“隐式分布”两种哲学，也分别暴露出模糊样本和训练不稳定。
- **2015–2016：精确似然与序列建模。** 归一化流用可逆变换和变量替换构造精确对数似然，在生成质量与数学可处理性之间寻找平衡；自回归模型借助因果网络与教师强制，把似然分解为逐项预测，WaveNet 证明它可以生成高保真波形，随后成为大规模语言模型的标准形式。
- **2020 后：扩散与流匹配成为高维连续生成的主流。** 扩散把去噪写成马尔可夫链或连续时间 SDE，流匹配直接回归概率路径上的速度场；它们和 EBM 的 score 视角共享 $\nabla_x\log p$ 这一核心对象，同时也把 VAE 训练出的潜空间用作压缩表示 [ddpm-2020](source:ddpm-2020)、[sd3-2024](source:sd3-2024)。这部分的详细推导不在本主题。
- **2024 后的当前状态。** 语言/离散 token 仍以自回归为主，图像/视频以扩散或流匹配为主，统一多模态模型在“下一 token 预测”与“图像扩散”之间做融合，例如 [transfusion-2024](source:transfusion-2024)、[chameleon-2024](source:chameleon-2024) 与 [emu3-2024](source:emu3-2024)。这些工作提醒我们，五条路线并不是简单的淘汰关系，而是目标、模态与计算预算的工程权衡。

**阶段局限。** 不同生成路线的比较往往受数据、模型规模和评估协议限制：同一类指标（如 FID）在不同预处理、样本量与特征提取器下不可直接比较；自回归的精确似然依赖于离散化与分词方式；扩散/流匹配的采样质量与步数预算紧密相关。因此，阅读生成模型论文时必须把“质量、多样性、似然、速度、训练稳定性”分开看。

## 先修与跨领域关联

本主题要求先修 [概率论基础](topic:fnd.math.probability) 与 [神经网络与反向传播](topic:fnd.dl.neural)：前者提供条件概率、期望、KL 散度与高斯分布，后者提供参数化网络与梯度计算。需要更细的 KL 与熵工具时，回到 [信息论与熵](topic:fnd.math.information)；需要一般变分推断或 MCMC 算法时，查看 [贝叶斯机器学习](topic:fnd.ml.bayes)。

| 关联主题/单元 | 关系 | 本主题用到的内容 |
| --- | --- | --- |
| [概率论基础](topic:fnd.math.probability) | 先修 | 链式法则、条件分布、高斯分布、期望与抽样 |
| [神经网络与反向传播](topic:fnd.dl.neural) | 先修 | 参数化函数、反向传播、重参数化与目标优化 |
| [扩散模型与流匹配](topic:fnd.dl.diffusion) | 后续主题 | 扩散的 ELBO、score SDE、采样器与条件生成；本主题只提供五条路线地图和 EBM/flows 接口 |
| [注意力机制](topic:core.arch.attention) | 跨领域关联 | 现代 Hopfield 更新与注意力权重的形式联系；注意力推导归对应核心主题 |
| [多模态生成](topic:core.mm.generation) | 应用关联 | LDM、DiT、图像/视频生成架构与训练配方；本主题讲生成目标而非具体模型工程 |
| [表示学习](topic:fnd.ml.representation) | 软关联 | 隐变量表示、对比学习与编码器结构；本主题只讨论概率目标 |
| [数学与 AI 基础理论](path:foundations) | 岗位路径 | 本主题是深度学习、生成建模与理论方向的核心阶段 |

边界原则：**生成模型的基础理论归本主题，扩散与流匹配的连续时间推导归 `fnd.dl.diffusion`，一般 VI/MCMC 算法归 `fnd.ml.bayes`。** 若发现某处重复，以本页表格的“边界”列和单元覆盖检查为准。

## 学习路线与学习成果

**路线 A（完整）：** 按顺序学习五个单元。每个单元先看“为什么需要”，再独立推导核心公式，完成手算示例，最后回答自测题；每完成一单元运行 `node scripts/theory-report.mjs` 查看结构检查结果。

**路线 B（已有概率与网络基础）：** 从单元 3（GAN）与单元 1（自回归）切入，建立“似然 vs 隐式”的主轴；随后读单元 2（VAE）的 ELBO 与重参数化、单元 4（flows）的变量替换和耦合层，最后用单元 5（EBM）把 score、能量与注意力串起来，并按需进入扩散主题。

**路线 C（研究入门）：** 重点掌握单元 2 的变分下界与重参数化方差分析、单元 3 的 JS 推导与评估缺陷、单元 4 的耦合层/连续流约束、单元 5 的 Boltzmann 梯度与 Hopfield 能量；阅读各单元“研究前沿”中的预印本与同行评议工作，注意区分证据等级。

可观察的学习成果：

1. **推导**：独立推导链式分解下的负对数似然、ELBO 及其 gap、最优判别器与 JS 等价式、变量替换公式、对比散度/能量梯度。
2. **计算**：手算至少一个小型序列的似然、一个 VAE 数字例子的 ELBO 与 KL、一个离散 GAN 的 JS 值、一个耦合层的雅可比与密度变化、一个 RBM/Hopfield 的更新步。
3. **比较**：用一张表比较五条路线的似然、采样复杂度、可逆性、训练稳定性与评估难点，并解释“精确似然不等于好样本”。
4. **边界判断**：看到一篇生成模型论文时，能指出它的目标函数、依赖的近似、隐含的分布假设、评估指标可能偏置在哪里。

检查方式：每单元末尾的“覆盖检查”列明要点与边界；手算示例中的数字应能独立复算；概念题要求写出假设与反例，而不是只背结论。

## 研究前沿与开放问题

以下列出 2024 年以后与本主题直接相关、已收入来源库的代表工作，并标注类型与争议：

- **流匹配的系统化与概率路径。** [Flow Matching Guide and Code](source:flow-matching-guide-2024)（2024，arXiv 预印本技术指南）把条件流匹配、概率路径与 ODE/SDE 采样统一成一套推导；它的详细数学归 [扩散模型与流匹配](topic:fnd.dl.diffusion) 的 flow 单元，但其中“用速度场回归替代显式似然”的思想与本主题的归一化流、EBM 形成直接对照。开放问题是：有限样本与离散化误差如何影响速度场学习，以及它与精确似然目标能否在统一目标下权衡。
- **高分辨率生成的规模化。** [Scaling Rectified Flow Transformers](source:sd3-2024)（ICML 2024，同行评议）报告了 rectified flow transformer 的规模实验，并在潜空间中使用自编码器压缩图像。它说明生成建模的前沿往往不是单一目标函数，而是 VAE 潜空间、流/扩散目标与大模型架构的组合；开放问题是潜空间压缩率、训练目标与感知质量之间的系统关系。
- **离散与连续统一多模态。** [Transfusion](source:transfusion-2024)（2024，arXiv 预印本）在同一个 Transformer 上用自回归预测 token、用扩散生成图像；[Chameleon](source:chameleon-2024) 与 [Emu3](source:emu3-2024)（均为 2024 预印本）则尝试统一离散 token 的下一 token 预测。这些工作把本主题的自回归、扩散与 VAE 边界重新推到实验前台，**但预印本结论仍需复现与同行评议**，且统一模型在多模态缩放律与评估上的优势尚未定论。
- **理论统一视角。** [A Unified Measure-Theoretic View of Diffusion, Score-Based, and Flow Matching Generative Models](source:unified-diffusion-view-2026) 与 [Geometry and Stochastic Analysis of Flow and Diffusion Models](source:mirafzali-2026-diffusion-survey)（均为 2026，arXiv 预印本综述）从测度论与随机分析统一扩散、score 与流匹配。它们提示生成建模的“似然、分数、速度场”可以在连续时间上统一，但对离散数据与 EBM 的适用边界仍有争议。

总体开放问题：**能否在固定计算与数据预算下，同时得到可处理的似然/评分、稳定训练、覆盖全部模式且采样高效的生成模型？** 不同路线目前各自在这几个目标上取舍，统一理论仍需更多可证伪预测与跨规模实验。

## 单元阅读顺序与检查方式

推荐按单元 order 顺序阅读，并在每个单元后完成以下最小检查：

1. [自回归分解与似然建模](unit:fnd.dl.generative.autoregressive)（order 1）——检查：写出链式分解并手算一个两步序列的 NLL；解释教师强制与采样时的误差差异。
2. [隐变量模型与变分自编码器](unit:fnd.dl.generative.vae-elbo)（order 2）——检查：从 Jensen 不等式推出 ELBO，手算高斯 VAE 的 KL 与 ELBO；说明重参数化为何比 score-function 估计方差低。
3. [生成对抗网络与极小极大博弈](unit:fnd.dl.generative.gan-game)（order 3）——检查：推导最优判别器并代入得到 JS；用离散分布手算 JS 与梯度；解释 FID/IS 的假设。
4. [归一化流、可逆变换与变量替换](unit:fnd.dl.generative.flows)（order 4）——检查：写出变量替换并计算耦合层 log-det；区分 MAF 与 IAF 何时快；理解连续流的瞬时变量替换。
5. [能量模型、Hopfield 网络与生成建模统一视角](unit:fnd.dl.generative.ebm)（order 5）——检查：推导 Boltzmann 梯度与 RBM 条件分布；手算 Hopfield 能量下降；说明现代 Hopfield 更新与注意力权重的对应。

**跳读建议。** 若只为理解扩散，先读单元 2（ELBO 思想）与单元 5（score=负能量梯度），再进入扩散主题；若面向大模型应用，先读单元 1 与单元 4，把自回归、归一化流与流匹配的差别弄清楚，再用单元 3 与单元 5 补评估和能量视角。每单元末尾的“覆盖检查”给出知识数据要点的逐项落点，完成后以 `node scripts/theory-report.mjs` 确认结构与答题检查均通过。

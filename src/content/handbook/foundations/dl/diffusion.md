---
uid: fnd.dl.diffusion
kind: topic
title: 扩散模型与流匹配
description: 建立从前向加噪与变分下界、去噪分数匹配与 score SDE，到采样加速、条件 guidance 与流匹配的统一理论主线，并给出五个知识单元的学习顺序、边界与前沿问题。
order: 6
reviewed: "2026-12-23"
status: published
---

## 模块问题与学习目标

生成模型的一个核心矛盾是：**既要训练稳定、可扩展到高维连续数据，又要在采样时可控地生成高质量样本**。自回归模型有精确似然但必须顺序采样；VAE 训练稳定但样本常偏模糊；GAN 样本锐利但训练是难平衡的极小极大博弈；归一化流似然精确但受可逆性与雅可比代价限制。扩散模型与流匹配提供了一条不同路径：构造一个已知的“数据到噪声”前向过程或一条概率路径，学习如何逆向去噪/沿路径输运，用多步计算换取稳定训练、似然界与高质量生成。

本模块要回答五个相互衔接的问题：

1. 固定前向加噪链后，为什么任意时刻边缘有闭式高斯，逆向去噪的变分下界如何分解，原始加权 ELBO 与简化噪声损失的差别是什么？
2. 如果不直接算概率密度而只学对数密度的梯度（score），去噪分数匹配、score SDE 与概率流 ODE 如何统一 DDPM、NCSN 与确定性采样？
3. 从 DDPM 的数百步祖先采样到 DDIM、高阶 ODE 求解器、EDM、渐进蒸馏与一致性模型，采样加速在步数、质量、多样性与似然之间如何取舍？
4. 条件生成如何通过分类器 guidance、classifier-free guidance 与条件注入架构实现，引导强度为何牺牲多样性？
5. 流匹配如何直接回归概率路径的速度场，Rectified Flow/最优传输/随机插值如何影响路径直线性与采样效率，它与扩散/score 是对偶还是替代？

学完本模块，你应能独立推导扩散 ELBO、噪声预测与 score 的对应、DDIM 非马尔可夫转移与概率流 ODE，能比较采样器与 guidance 的误差来源，并能解释 Rectified Flow 与概率路径的几何。更具体的学习成果见下文“学习路线与成果”。

本模块的先修是 [生成模型基础](topic:fnd.dl.generative)（尤其是 [隐变量模型与变分自编码器](unit:fnd.dl.generative.vae-elbo)）与 [概率论与统计推断](topic:fnd.math.probability)；没有 VAE/ELBO、马尔可夫链与高斯条件分布的基础，后续推导会变成公式背诵。

## 知识单元与知识树

本主题按“**前向与目标 → score 与连续时间 → 采样与加速 → 条件控制 → 流匹配**”组织五个单元；它们共享同一套概率路径与噪声符号，但各自负责不同层面的推导与应用，不把同一内容重复拆散。

| 顺序 | 知识单元 | 核心问题 | 关键产出 | 依赖与边界 |
| --- | --- | --- | --- | --- |
| 1 | [前向扩散、变分下界与闭式高斯转移](unit:fnd.dl.diffusion.forward) | 前向链为何可闭式表示？如何训练逆向去噪？ | 闭式边缘 $q(x_t\mid x_0)$、后验 $q(x_{t-1}\mid x_t,x_0)$、完整 ELBO、简化噪声损失、噪声/$x_0$/$v$ 参数化、连续极限与 VAE 类比 | 不展开 score SDE 与采样器；先修 VAE 与概率 |
| 2 | [去噪分数匹配、Score SDE 与概率流 ODE](unit:fnd.dl.diffusion.score) | 不归一化如何学密度梯度？离散扩散如何连到 SDE/ODE？ | score 与分数匹配恒等式、去噪分数匹配、噪声—score 对应、Tweedie、Fokker–Planck、逆向 SDE、概率流 ODE | 依赖单元 1 的闭式高斯；为采样器与流匹配提供连续时间语言 |
| 3 | [采样器、DDIM、高阶求解器与蒸馏加速](unit:fnd.dl.diffusion.sampling) | 为什么能少步采样？误差来自哪里？ | DDPM 祖先采样、DDIM 非马尔可夫族与确定性采样、EDM 参数化与 Euler/Heun、渐进蒸馏、一致性模型、NFE/质量/多样性权衡 | 依赖单元 1–2；不重复推导 ELBO/score SDE；与生成模型应用架构边界清楚 |
| 4 | [条件生成、分类器 Guidance 与 CFG](unit:fnd.dl.diffusion.guidance) | 如何按标签/文本/结构条件生成？引导为何有效又有代价？ | 条件 score 的贝叶斯分解、分类器 guidance、CFG 与条件 dropout、交叉注意力注入、指导 scale 与评估 | 依赖单元 1–2 的 score；注意力 Q/K/V 基础归 [注意力机制](topic:core.arch.attention) |
| 5 | [流匹配、Rectified Flow 与概率路径](unit:fnd.dl.diffusion.flow) | 能否直接学速度场？路径/耦合如何设计？与扩散什么关系？ | 连续性方程、CFM 与边际 FM 等价、高斯路径速度—分数对偶、Rectified Flow/重流、OT 耦合、随机插值 | 综合单元 1–4；不重复归一化流的可逆变换基础（归 [生成模型基础](topic:fnd.dl.generative)） |

<figure class="theory-figure">
<svg viewBox="0 0 760 210" role="img" aria-labelledby="diff-tree-title diff-tree-desc" xmlns="http://www.w3.org/2000/svg">
<title id="diff-tree-title">扩散模型与流匹配五个单元的关系</title>
<desc id="diff-tree-desc">图中从左到右依次为前向扩散与ELBO、去噪分数匹配与score SDE、采样器与蒸馏、条件guidance，以及流匹配与概率路径；上方时间轴标注离散时间、连续时间与路径输运三个视角。</desc>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="18" y="70" width="128" height="58" rx="8" fill="#e8f1f5" stroke="#057465"/>
<text x="82" y="94" text-anchor="middle">1 前向扩散</text>
<text x="82" y="114" text-anchor="middle">与 ELBO</text>
<rect x="170" y="70" width="136" height="58" rx="8" fill="#e8f1f5" stroke="#057465"/>
<text x="238" y="94" text-anchor="middle">2 分数匹配</text>
<text x="238" y="114" text-anchor="middle">Score SDE / ODE</text>
<rect x="330" y="70" width="136" height="58" rx="8" fill="#e8f1f5" stroke="#057465"/>
<text x="398" y="94" text-anchor="middle">3 采样器与</text>
<text x="398" y="114" text-anchor="middle">蒸馏加速</text>
<rect x="490" y="70" width="128" height="58" rx="8" fill="#e8f1f5" stroke="#057465"/>
<text x="554" y="94" text-anchor="middle">4 条件生成</text>
<text x="554" y="114" text-anchor="middle">与 CFG</text>
<rect x="642" y="70" width="104" height="58" rx="8" fill="#f5efe5" stroke="#a06a1b"/>
<text x="694" y="94" text-anchor="middle">5 流匹配</text>
<text x="694" y="114" text-anchor="middle">概率路径</text>
<path d="M146 99 H168 M306 99 H328 M466 99 H488 M618 99 H640" stroke="#586779" stroke-width="1.8" marker-end="url(#diff-arrow)"/>
<text x="82" y="48" text-anchor="middle" fill="#586779">离散时间</text>
<text x="238" y="48" text-anchor="middle" fill="#586779">连续时间</text>
<text x="398" y="48" text-anchor="middle" fill="#586779">采样与误差</text>
<text x="554" y="48" text-anchor="middle" fill="#586779">条件控制</text>
<text x="694" y="48" text-anchor="middle" fill="#586779">路径几何</text>
<line x1="20" y1="150" x2="740" y2="150" stroke="#8aa0b3" stroke-width="1.2"/>
<text x="380" y="172" text-anchor="middle" fill="#586779">共享对象：噪声调度 / 高斯条件路径 / score-速度对偶 / 概率流 ODE</text>
<text x="380" y="194" text-anchor="middle" fill="#586779">单元 1–2 给数学基础，3–4 给算法与条件化，5 给另一种路径参数化</text>
</g>
<defs><marker id="diff-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
</svg>
<figcaption>

图 1：五个单元的知识依赖与共享数学对象。前两单元建立离散与连续时间基础，第三、四单元分别解决“如何快速采样”与“如何条件生成”，第五单元把同一对象推广到任意概率路径与速度场。

</figcaption>
</figure>

## 在技术演进主线中的位置

扩散模型并非突然出现。[Sohl-Dickstein et al. 2015](source:sohl-dickstein-2015) 从非平衡热力学出发提出用扩散过程做无监督学习的雏形：构造逐渐破坏数据的马尔可夫链，再学习逆过程；当时受限于采样效率与模型规模，未成为主流。[Ho et al. 2020](source:ddpm-2020) 把噪声预测重新参数化、使用简化等权 MSE 目标，在图像生成上展示了现代 DDPM 的可行性，使训练稳定性和样本质量大幅提升。随后 [Song & Ermon 2019](source:song-2019-ncsn) 的分数匹配/退火 Langevin 与 [Song et al. 2021](source:song-2021-sde) 的 Score SDE 把离散扩散、score 学习、逆向 SDE 与概率流 ODE 统一，说明 DDPM 只是连续时间框架的一个离散近似。

采样效率是另一条主线：[Song et al. 2020/2021](source:song-2021-ddim) 的 DDIM 引入非马尔可夫确定性采样，把数百步压缩到几十步；[Karras et al. 2022](source:karras-2022-edm) 的 EDM 系统整理参数化、尺度预条件、时间步与 Euler/Heun 求解器；[Salimans & Ho 2022](source:salimans-2022-progressive-distill) 的渐进蒸馏与 [Song et al. 2023](source:song-2023-consistency) 的一致性模型进一步走向 1–4 步生成。条件生成方面，[Dhariwal & Nichol 2021](source:dhariwal-2021-diffusion) 用分类器 guidance 与架构改进把扩散用于类别条件生成，[Ho & Salimans 2022](source:cfg-2022) 的 classifier-free guidance 去掉外部分类器、用条件 dropout 联合训练条件与无条件模型，成为大规模文本到图像系统的常见配置。

2022 年以后，流匹配与 Rectified Flow 把视角从“加噪—去噪”转向“概率路径—速度场”：[Lipman et al. 2022](source:flowmatching-2022) 提出条件流匹配，[Liu et al. 2022](source:rectifiedflow-2022) 提出 Rectified Flow 与重流，把路径直线化与最优传输联系起来；[Lipman et al. 2024](source:flow-matching-guide-2024) 的技术指南与 [Esser et al. 2024](source:sd3-2024) 的大规模 Rectified Flow Transformer 配方使这条路线进入主流。2026 年的 [几何与随机分析综述](source:mirafzali-2026-diffusion-survey) 与 [测度论统一视角](source:unified-diffusion-view-2026)（均为预印本）尝试把扩散、score 与流匹配放在同一个几何/测度框架下。完整方向脉络见 [深度学习基础主线](story:fnd.dl)，跨领域应用见 [多模态生成](topic:core.mm.generation)。

## 先修依赖与跨领域关联

本模块的硬先修是 [生成模型基础](topic:fnd.dl.generative) 与 [概率论与统计推断](topic:fnd.math.probability)；其中 VAE 的 ELBO、隐变量与重参数化是理解扩散 ELBO 的直接基础，马尔可夫链、条件高斯与 KL 散度是前向链与后验的数学前提。

| 关联主题/方向 | 关系 | 在本模块中的使用方式 | 边界 |
| --- | --- | --- | --- |
| [生成模型基础](topic:fnd.dl.generative) | 硬先修 | VAE/ELBO、归一化流、GAN、能量模型提供生成路线总览与对照；扩散是其上的深入主题 | VAE/GAN/flow 基础与 EBM 归生成模型主题，本模块不重复；归一化流的可逆变换推导不在此重讲 |
| [概率论与统计推断](topic:fnd.math.probability) | 硬先修 | 高斯分布、条件期望、KL、马尔可夫链与随机过程 | 概率主题负责一般理论；扩散的闭式转移与 SDE 推导在本模块 |
| [信息论与编码](topic:fnd.math.information) | 软关联 | 交叉熵、KL、率失真视角解释 ELBO 与压缩 | 信息论主题负责定义与界；本模块只引用 |
| [贝叶斯推断与 MCMC](topic:fnd.ml.bayes) | 软关联 | MCMC/Langevin、变分推断与 score 的联系 | 一般 MCMC/VI 算法归贝叶斯主题；扩散的退火 Langevin 与条件 score 在此 |
| [注意力机制](topic:core.arch.attention) | 软关联 | 交叉注意力条件注入、Transformer 扩散骨干的注意力计算 | Q/K/V 基础计算归注意力主题；本模块只讲条件注入与形状/成本 |
| [多模态生成](topic:core.mm.generation) | 软关联/应用 | LDM、DiT、MMDiT、SD3、视频扩散等架构与训练配方 | 本模块讲数学与采样/引导理论；具体架构与大规模配方归 core.mm |
| [数学与 AI 基础理论路径](path:foundations) | 学习路线 | 第三阶段“深度学习、生成建模与理论”的核心组成 | 本模块是路径中的扩散/流匹配基础，不承担全部生成应用 |

**唯一归属声明。** 扩散/score/流匹配/Classifier-Free Guidance 的前向链、ELBO、score SDE、采样器、条件引导与概率路径推导归本主题；VAE、GAN、归一化流基础、能量模型与生成模型家族总览归 [生成模型基础](topic:fnd.dl.generative)；一般变分推断与 MCMC/VI 算法归 [贝叶斯推断与 MCMC](topic:fnd.ml.bayes)；LDM/DiT/MMDiT 等应用架构归 [多模态生成](topic:core.mm.generation)。跨主题只做链接与边界说明，不复制核心推导。

## 学习路线与学习成果

**路线 A：系统推导（推荐首次学习）。** 按单元 1 → 2 → 3 → 4 → 5 顺序学习。每单元先读“问题动机”“定义与假设”，再独立推导至少一条核心结论，完成手算示例并对照自测答案。单元 1 的 ELBO 与后验、单元 2 的去噪分数匹配与概率流 ODE、单元 3 的 DDIM 转移与 EDM ODE、单元 4 的 CFG 倾斜分布、单元 5 的 CFM 等价与速度—分数对偶，是本模块的五条主干推导。

**路线 B：有扩散/生成模型经验、赶工程。** 先用单元 1 的自测检查 ELBO/简化损失/参数化是否混淆，再直接读单元 2 的 score 对应、单元 3 的采样器比较、单元 4 的 CFG 公式与单元 5 的速度—分数对偶；对 DDIM 推导与 CFM 等价可暂作选读，但必须理解“权重/路径/耦合”对训练与采样质量的影响，避免只会调用 API。

**路线 C：研究入门。** 完成 A 后重点读各单元“前沿与开放问题”与原始来源，区分同行评议结论与预印本假设；复现一只手算示例、设计一个关于采样器或 guidance 的小消融，再延伸阅读 [Flow Matching Guide and Code](source:flow-matching-guide-2024) 与 2026 年统一视角/几何综述。注意：预印本中的统一表述不等于已被广泛验证的工程规律。

**可观察的学习成果。** 完成本模块后应能：① **推导**：不看笔记推导 DDPM ELBO 分解、噪声—score 对应、DDIM 转移系数、Fokker–Planck 逆向 SDE、CFG 公式与 CFM 等价；② **计算**：手算高斯条件期望、KL、DDIM/DDPM 一步采样、EDM Euler/Heun、CFG 倾斜均值方差与线性路径边际速度，检查维度与符号；③ **比较**：针对给定计算预算与条件类型，选择采样器（DDPM/DDIM/ODE/蒸馏/一致性）、条件注入方式与 guidance 强度，并说明误差来源与评估方案；④ **判断**：识别常见误区（简化损失≠ELBO、score≠概率、条件路径直≠一步生成、引导越大≠越好），说明假设破坏时的反例与局限。

**检查方式。** 每完成一个单元运行 `node scripts/theory-report.mjs`，确认本主题无结构问题；每个单元的自测题应能口述或手算，尤其是“为什么”与“反例”题；能把一个实际扩散系统（如文本到图像模型）拆成前向调度、训练目标、采样器、条件注入与 guidance，并指出每一层的数学假设与失效模式。

## 研究前沿与开放问题

本模块相关的前沿集中在“统一理论、路径几何、采样效率与条件控制”四个方向，且必须区分已同行评议的经典工作与 2024 年后的预印本：

- **扩散、score 与流匹配的统一与几何。** [Flow Matching Guide and Code](source:flow-matching-guide-2024)（2024 年 arXiv 预印本）系统整理条件流匹配、概率路径与 OT 联系；[Mirafzali & Marinescu 2026 综述](source:mirafzali-2026-diffusion-survey) 与 [Ranganath & Singhal 2026 预印本](source:unified-diffusion-view-2026) 从几何、随机分析与测度论角度统一扩散、score 与流匹配。开放问题：统一框架能否导出更好的路径/权重/采样器，有限样本与奇异流形下如何保证严格收敛？预印本结论的可计算性与实际收益仍待验证。
- **大规模 Rectified Flow 与流匹配配方。** [Esser et al. 2024](source:sd3-2024)（ICML 2024，同行评议）在文本到图像上报告 MMDiT 与 Rectified Flow 的训练配方、时间采样（logit-normal）与分辨率缩放行为；这类结果强依赖数据、模型规模与评估协议。开放问题：流匹配与扩散在缩放律上的差异是否本质？路径直线化、引导强度与轨迹曲率如何相互影响？高分辨率/长视频下的误差累积与评估仍是难题。
- **少步生成、蒸馏与一致性。** [Salimans & Ho 2022](source:salimans-2022-progressive-distill) 与 [Song et al. 2023](source:song-2023-consistency)（均已同行评议）分别给出渐进蒸馏与一致性模型框架；后续少步方法在推理成本和训练成本之间继续权衡。开放问题：1 步/少步模型能否同时保持模式覆盖、条件可控与似然质量？蒸馏误差累积与数据记忆/隐私风险如何评估？
- **条件生成的保真度—多样性权衡。** [Dhariwal & Nichol 2021](source:dhariwal-2021-diffusion) 的分类器 guidance 与 [Ho & Salimans 2022](source:cfg-2022) 的 classifier-free guidance 已成为标准工具，但 guidance 的目标分布、过引导伪影、条件组合泛化与公平性/记忆风险仍未解决。开放问题：如何对 guidance scale 做理论刻画与自动选择？如何评测条件对齐、多样性与似然的多目标折中？文本、图像、图、代码等多模态条件是否共享同一套引导理论？

## 单元阅读顺序与检查清单

1. 先读 [前向扩散、变分下界与闭式高斯转移](unit:fnd.dl.diffusion.forward) 与 [去噪分数匹配、Score SDE 与概率流 ODE](unit:fnd.dl.diffusion.score)：这两单元是数学主干；若时间有限，至少掌握 ELBO/简化损失、噪声—score 对应、逆向 SDE 与概率流 ODE。
2. 再读 [采样器、DDIM、高阶求解器与蒸馏加速](unit:fnd.dl.diffusion.sampling) 与 [条件生成、分类器 Guidance 与 CFG](unit:fnd.dl.diffusion.guidance)：把离散采样与条件控制接到实际生成系统上，比较 NFE、质量、多样性与误差来源。
3. 最后读 [流匹配、Rectified Flow 与概率路径](unit:fnd.dl.diffusion.flow)：用统一路径/速度场视角回看扩散，理解路径设计、OT 耦合、重流与速度—分数对偶。
4. 每单元完成后：手算至少一个数值示例；用自己的话解释一个误区/反例；运行 `node scripts/theory-report.mjs` 检查结构；对照 [生成模型基础](topic:fnd.dl.generative) 的相关单元确认边界（尤其 VAE/归一化流/EBM）。
5. 进入下一阶段时，带着本模块的对象去读 [多模态生成](topic:core.mm.generation) 的架构与 [深度学习基础](branch:fnd.dl) 的技术演进：把“训练目标—采样器—条件注入—评估”四层映射到真实系统，避免只记架构名。

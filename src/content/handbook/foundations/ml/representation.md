---
uid: fnd.ml.representation
kind: topic
title: 表示学习与自监督
description: 从分布式与流形假设出发，统一理解对比学习、InfoNCE、对齐-均匀性、掩码与自回归目标，以及表示坍塌和评估争议。
order: 4
reviewed: "2026-12-23"
status: published
---

## 模块问题与学习目标

给模型原始输入 $x$（文本、图像、音频），它究竟应该“看见”什么？如果只把每个词、每张图编码成互不相关的 one-hot 符号，模型就无法把一个样本学到的规律迁移到相近样本；如果依赖人工设计的特征，特征设计者必须事先知道哪些因素重要。**表示学习**要回答的是：能否从数据中自动学出映射 $z=f_\theta(x)$，使 $z$ 保留语义、忽略噪声，并在新任务上只需少量标签即可使用？**自监督学习**则把问题再推进一步：没有人工标签时，用数据本身构造监督信号——同一输入的两个增强视图应相近（对比学习），被遮挡的内容可从上下文恢复（掩码学习），下一个 token 可从历史预测（自回归学习）。

本模块围绕四组问题展开：

1. **为什么有效**：分布式表示、流形假设与平滑先验如何解释深度特征的泛化与迁移？它们何时失效？
2. **目标怎么写**：InfoNCE 为什么是对比学习的标准目标？它与互信息、softmax 交叉熵是什么关系？负样本和温度如何改变梯度？
3. **何时退化**：对齐与均匀性如何权衡？表示坍塌有哪些类型？BYOL/DINO 等无负样本方法为什么看似“没有防止坍塌的力”却常能训练成功？
4. **生成与判别如何取舍**：自编码、掩码语言模型、span corruption、替换 token 检测与自回归下一 token 预测，分别以什么方式塑造表示，又为何存在预训练目标与下游任务之间的落差？

学完本模块，你应能独立回答上述问题，并能把结论落到具体模型诊断与实验设计上。

## 先修与模块知识树

本模块的硬先修是 [神经网络与反向传播](topic:fnd.dl.neural)：你需要熟悉多层网络、损失函数、链式法则与 mini-batch 训练。数学工具主要来自 [线性代数与矩阵分析](topic:fnd.math.linear) 中的 [特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd) 与 [最小二乘、PCA 与注意力矩阵](unit:fnd.math.linear.least-squares-pca)，以及 [信息论与熵](topic:fnd.math.information) 中的 [KL 散度、JS 散度与互信息](unit:fnd.math.information.divergences) 和 [熵、联合熵与编码长度](unit:fnd.math.information.entropy-coding)。概率论中的条件期望与最大似然见 [极大似然、MAP 与估计性质](unit:fnd.math.probability.estimation)。语言模型的结构与训练细节分别在 [自然语言处理基础](topic:fnd.nlp.lm) 与 [预训练理论基础与目标](topic:core.pretrain.objective) 中展开，本模块只在目标函数与表示性质层面建立统一框架。

下面的结构图概括四个单元的分工：单元 1 提供假设与动机；单元 2 和单元 4 是两类主要目标；单元 3 提供几何分析、坍塌诊断与评估协议，反过来约束目标设计。

<figure class="theory-figure">
<svg viewBox="0 0 760 250" role="img" aria-labelledby="rep-tree-title rep-tree-desc" xmlns="http://www.w3.org/2000/svg">
<title id="rep-tree-title">表示学习与自监督四个单元的结构关系</title>
<desc id="rep-tree-desc">单元 1 给出分布式与流形假设，向下连接两类目标：单元 2 的对比学习与单元 4 的掩码和自回归目标；两者都接受单元 3 的对齐均匀性分析与坍塌诊断。右侧是评估协议线性探测、微调和 kNN。</desc>
<defs><marker id="rep-tree-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="13">
<rect x="20" y="30" width="210" height="62" rx="8" fill="#eef5f1" stroke="#057465" stroke-width="1.5"/>
<text x="125" y="55" text-anchor="middle" fill="#152234">假设与动机</text>
<text x="125" y="75" text-anchor="middle" fill="#586779" font-size="12">单元 1 · 分布式 / 流形</text>
<rect x="290" y="30" width="220" height="62" rx="8" fill="#f4f1ea" stroke="#8a6a2f" stroke-width="1.5"/>
<text x="400" y="55" text-anchor="middle" fill="#152234">判别式自监督</text>
<text x="400" y="75" text-anchor="middle" fill="#586779" font-size="12">单元 2 · 对比与 InfoNCE</text>
<rect x="290" y="150" width="220" height="62" rx="8" fill="#f4f1ea" stroke="#8a6a2f" stroke-width="1.5"/>
<text x="400" y="175" text-anchor="middle" fill="#152234">生成式自监督</text>
<text x="400" y="195" text-anchor="middle" fill="#586779" font-size="12">单元 4 · 掩码 / 自回归</text>
<rect x="570" y="86" width="170" height="72" rx="8" fill="#eef3f8" stroke="#3b5b7a" stroke-width="1.5"/>
<text x="655" y="111" text-anchor="middle" fill="#152234">几何与诊断</text>
<text x="655" y="131" text-anchor="middle" fill="#586779" font-size="12">单元 3 · 对齐 / 坍塌</text>
<text x="655" y="148" text-anchor="middle" fill="#586779" font-size="12">线性探测 / kNN</text>
<line x1="230" y1="61" x2="288" y2="61" stroke="#586779" stroke-width="1.5" marker-end="url(#rep-tree-arrow)"/>
<line x1="230" y1="61" x2="288" y2="181" stroke="#586779" stroke-width="1.5" marker-end="url(#rep-tree-arrow)"/>
<line x1="510" y1="61" x2="568" y2="110" stroke="#586779" stroke-width="1.5" marker-end="url(#rep-tree-arrow)"/>
<line x1="510" y1="181" x2="568" y2="136" stroke="#586779" stroke-width="1.5" marker-end="url(#rep-tree-arrow)"/>
<text x="20" y="120" fill="#586779" font-size="12">数据分布假设决定</text>
<text x="20" y="136" fill="#586779" font-size="12">目标、不变量与评估的边界</text>
</g>
</svg>
<figcaption>

图 1：四个单元的依赖关系。单元 1 的假设决定什么该保持、什么该忽略；两类目标都产生表示，而单元 3 提供统一的几何语言和评估协议来检查它们是否退化。

</figcaption>
</figure>

| 顺序 | 知识单元 | 核心问题 | 关键工具 |
| --- | --- | --- | --- |
| 1 | [分布式假设、流形假设与表示动机](unit:fnd.ml.representation.distributed-manifold) | 为什么需要学习表示？什么假设让高维数据可学？ | one-hot、分布式表示、流形、局部线性、解耦与可识别性 |
| 2 | [对比学习、InfoNCE 与负样本](unit:fnd.ml.representation.contrastive-infonce) | 如何用增强视图和负样本构造监督？ | InfoNCE、softmax 梯度、互信息下界、SimCLR、MoCo |
| 3 | [对齐-均匀性、坍塌与无负样本方法](unit:fnd.ml.representation.alignment-collapse) | 表示何时坍塌？如何诊断与评估？ | 对齐/均匀性、有效秩、BYOL/SimSiam/DINO、线性探测与 kNN |
| 4 | [生成式自监督、掩码与自回归目标](unit:fnd.ml.representation.masked-autoregressive) | 重建与下一 token 预测学到什么？取舍何在？ | 自编码、去噪、MLM、span corruption、ELECTRA、自回归与教师强制 |

单元 1 是概念基础；单元 2 与单元 4 分别代表判别式与生成式两条目标路线；单元 3 的几何诊断同时适用于两条路线。建议按 1 → 2 → 3 → 4 阅读。若主要关心预训练目标，可按 1 → 4 → 2 → 3；若关心表示可解释性与评估，可按 1 → 3 → 2 → 4。

## 在技术演进主线中的位置

在 [机器学习与优化理论的技术演进主线](story:fnd.ml) 中，表示学习是“从统计学习到深度表示学习”的关键转折：早期统计模型把特征设计留给专家，one-hot 与 n-gram 计数无法表达相似性；神经概率语言模型展示了分布式表示的可行性（[Bengio et al., 2003](source:bengio-2003)），多任务神经架构进一步说明同一套表示可服务多个 NLP 任务（[Collobert et al., 2011](source:collobert-2011)）。进入深度学习时代后，端到端监督学习在足够标签下取代了大量特征工程，但标注成本与迁移需求促成了自监督预训练：对比学习把“同一输入的不同视图”当作正样本（[Chen et al., 2020](source:chen-2020-simclr); [He et al., 2020](source:he-2020-moco)），掩码与自回归目标则把数据自身当作监督（[Devlin et al., 2018](source:bert-2018); [Brown et al., 2020](source:gpt3-2020)）。

这条主线也解释了本模块的开放问题：当数据和模型规模扩大时，表示学习从“特征工程替代品”变成了“基础模型的预训练阶段”，但**什么样的目标产生可迁移、可解释、可控的表示**仍缺少统一理论。对比目标有明确的几何分解，却依赖数据增强定义不变量；生成目标有明确的似然解释，却可能把容量花在低层细节上；无负样本方法能避免显式负样本，却需要精心设计的停止梯度、动量教师或正则项，机制至今仍有争论。

## 跨领域关联与边界

- **词表示与分布语义**：word2vec、负采样、PMI 矩阵分解与词类比属于 [词表示与分布语义](topic:fnd.nlp.words)，尤其是 [负采样与高频词下采样](unit:fnd.nlp.words.negative-sampling) 和 [分布语义与共现矩阵](unit:fnd.nlp.words.distributional-pmi)。本模块只把分布式假设作为统一理论的起点，不展开词表级算法细节。
- **Token 与线性表示**：嵌入矩阵查找、权重绑定与线性表示假说见 [表示学习与线性表示](topic:core.token.repr)；本模块讨论的是目标函数层面的表示性质。
- **跨模态对齐**：CLIP、ALIGN、SigLIP 的图文对比与 sigmoid 损失见 [对比学习与跨模态对齐](topic:core.mm.alignment)；本模块给出 InfoNCE 的一般形式，跨模态系统设计不在此展开。
- **预训练与目标选择**：自回归、掩码与填充中间（FIM）的工程与规模取舍见 [预训练理论基础与目标](topic:core.pretrain.objective)；本模块负责推导目标性质与比较它们所诱导的表示。
- **生成模型与训练系统**：VAE、扩散与流的生成建模见 [生成模型基础](topic:fnd.dl.generative)；实际分布式训练、混合精度与数据管道见 [深度学习训练实践](topic:fnd.dl.training)。

## 学习路线与学习成果

**路线 A（系统学习，约 10–14 小时）**：单元 1 → 2 → 3 → 4。每读一个单元，先写出定义与假设，再独立完成手算示例和至少两道自测题；最后用“误区”清单检查是否把经验结论当成定理。

**路线 B（面向大模型预训练，约 6–8 小时）**：单元 1 → 4 → 2 → 3，重点掌握掩码/自回归目标的概率解释、InfoNCE 的几何分解、坍塌诊断与线性探测评估，并配合 [预训练目标比较](unit:core.pretrain.objective.comparison)。

**路线 C（面向多模态与检索，约 6–8 小时）**：单元 1 → 2 → 3 → 4，重点掌握负样本、温度、投影头、伪负样本与评估协议，再读 [CLIP](unit:core.mm.alignment.clip) 与 [ALIGN](unit:core.mm.alignment.align)。

完成后，你应能展示以下可观察能力：

- 给定一个自监督目标，写出其概率形式或损失形式，说明它隐含的假设、保持的不变量与可能丢弃的信息。
- 独立推导 InfoNCE 对 logits 的梯度、互信息下界，以及大负样本数极限下的对齐-均匀性近似。
- 用特征范数、有效秩、对齐/均匀性、线性探测和 kNN 诊断表示坍塌与质量，并解释各指标的偏差。
- 针对给定任务在对比、掩码、自回归与自编码目标之间做出选择，说明数据增强、负样本数量、掩码比例、教师强制与评估方式的设计理由。

## 研究前沿与开放问题

- **可识别表示与无重建学习**：DSReg 在无重建、无解码器、无标签条件下，借助结构多样性约束研究个体潜变量的可恢复性，连接非线性 ICA、因果表示学习与 JEPA 式世界模型（[Zheng et al., 2026](source:zheng-2026-dsreg)，arXiv 预印本）。其结构多样性假设在真实高维数据上是否成立、有限样本误差与因果图衔接仍待检验。
- **稀疏自编码器与可解释特征**：OpenAI 的稀疏自编码器缩放研究系统评估了字典学习提取特征的随规模变化（[Gao et al., 2024](source:sae-scaling-2024)，arXiv 预印本）；大规模单义特征提取报告（[Templeton et al., 2024](source:monosemanticity-2024)，工程博客）显示了应用潜力，但评估指标、字典完备性与“特征是否因果参与计算”仍有方法学争议。
- **自监督视频与世界模型**：V-JEPA 2 报告以非对比式潜在预测从视频学习表示，并用于理解、预测与规划（[Assran et al., 2025](source:vjepa2-2025)，arXiv 预印本）。无负样本预测目标的坍塌机制、跨域迁移与真实机器人规划的证据边界是开放问题。
- **表示几何与干预**：FishBack 将 softmax 层的 Fisher 度量经 Jacobian 拉回隐藏层，用于激活 steering（[Wang et al., 2026](source:fishback-2026)，arXiv 预印本）。表示空间的方向是否稳定、干预是否具有因果效度，仍需受控实验。
- **评估争议**：线性探测、微调、kNN 与零样本评测对同一表示可能给出不同排序；基准污染、超参数敏感性与数据增强选择让跨论文比较困难。当前仍没有一个被广泛接受、与下游效用因果对应的“表示质量”统一度量。

## 单元阅读顺序与检查方式

推荐顺序为 1 → 2 → 3 → 4。检查分三层：第一层，不看资料写出每个目标的损失、假设与成立条件；第二层，独立复算单元中的手算示例，尤其是 InfoNCE 的 softmax 梯度、均匀性损失与去噪条件期望；第三层，针对一个具体场景（例如小批量视觉预训练或长文本预训练）说明为什么选某个目标、如何发现坍塌、如何公平比较。

结构完整性可用 `node scripts/theory-report.mjs` 检查，但脚本只验证章节主题、公式与链接数量，不验证数学正确性或结论边界。真正的通过标准是能指出每个结论的假设、给出反例，并在新场景中做出可辩护的设计选择。

## 参考资料与覆盖检查

- Yoshua Bengio et al., *A Neural Probabilistic Language Model*（JMLR, 2003）：分布式词表示与神经语言模型的开创工作（[bengio-2003](source:bengio-2003)）。
- Ronan Collobert et al., *Natural Language Processing (Almost) from Scratch*（JMLR, 2011）：统一多任务神经架构与端到端表示学习（[collobert-2011](source:collobert-2011)）。
- Ting Chen et al., *A Simple Framework for Contrastive Learning of Visual Representations*（ICML 2020）：SimCLR 与强数据增强（[chen-2020-simclr](source:chen-2020-simclr)）。
- Kaiming He et al., *Momentum Contrast for Unsupervised Visual Representation Learning*（CVPR 2020）：MoCo 的队列与动量编码器（[he-2020-moco](source:he-2020-moco)）。
- Tongzhou Wang & Phillip Isola, *Understanding Contrastive Representation Learning through Alignment and Uniformity on the Hypersphere*（ICML 2020）：对齐-均匀性分解（[wang-2022-align-uniformity](source:wang-2022-align-uniformity)）。
- Ashish Jaiswal et al., *A Survey on Contrastive Self-supervised Learning*（2021）：对比自监督方法分类与统一视角（[jaiswal-2021-ssl-survey](source:jaiswal-2021-ssl-survey)）。
- Jacob Devlin et al., *BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding*（NAACL 2019）：MLM 预训练（[bert-2018](source:bert-2018)）。
- Tom Brown et al., *Language Models are Few-Shot Learners*（NeurIPS 2020）：大规模自回归预训练与上下文学习（[gpt3-2020](source:gpt3-2020)）。

**覆盖检查。** 本主题页覆盖：① 分布式假设、流形假设、表示动机与评估争议——单元 1；② 对比学习、InfoNCE、正负样本、SimCLR 与 MoCo——单元 2；③ 对齐-均匀性、坍塌、无负样本方法与线性探测/kNN——单元 3；④ 生成式自监督、自编码/去噪、掩码与自回归目标及预训练-微调差距——单元 4。与 [词表示与分布语义](topic:fnd.nlp.words) 的边界是：词级算法与 PMI 细节归后者，本主题只保留分布式表示的一般理论；与 [预训练理论基础与目标](topic:core.pretrain.objective) 的边界是：后者侧重语言模型目标设计与规模实践，本主题侧重自监督表示的一般数学机制与诊断。请继续完成 [数学与人工智能基础](path:foundations) 领域中的单元练习，并用 [机器学习与优化理论](branch:fnd.ml) 的评估与优化单元巩固实验设计能力。

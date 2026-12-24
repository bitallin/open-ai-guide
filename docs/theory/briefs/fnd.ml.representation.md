# 写作简报 · 表示学习与自监督

- 主题 ID：`fnd.ml.representation`
- 所属方向：`fnd.ml` · 机器学习与优化理论
- 主题页文件：`src/content/handbook/foundations/ml/representation.md`
- 单元目录：`src/content/handbook/foundations/ml/representation/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.dl.neural
- 相关主题：fnd.nlp.words, core.token.repr, core.mm.alignment
- 方向调研笔记：`docs/theory/research/fnd.ml.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

表示学习研究如何从原始数据自动学出可迁移特征，取代手工特征工程；自监督利用数据自身构造监督信号。本主题覆盖分布式表示、对比学习与 InfoNCE、对齐-均匀性、生成式/掩码目标，以及表示坍塌和评估争议。

## 本模块知识单元（按顺序写独立文件）

### 1. 分布式假设、流形假设与表示动机（`fnd.ml.representation.distributed-manifold`）
- 文件：`src/content/handbook/foundations/ml/representation/distributed-manifold.md`
- order：1
- 摘要：分布式表示把概念编码为多个维度的组合，流形假设认为高维数据集中在低维曲面附近。深度网络通过逐层变换学习这种表示，从而缓解维数灾难并支持迁移。
- 必须覆盖的要点：
  - 分布式表示与 one-hot 的泛化差异
  - 流形假设、平滑先验与局部线性近似
  - 解耦因子表示与不变性目标
  - 表示质量缺乏统一度量：线性探测与微调
- 绑定来源 ID：bengio-2003、collobert-2011

### 2. 对比学习、InfoNCE 与负样本（`fnd.ml.representation.contrastive-infonce`）
- 文件：`src/content/handbook/foundations/ml/representation/contrastive-infonce.md`
- order：2
- 摘要：对比学习拉近同一输入的不同增强视图、推远负样本。SimCLR 证明强数据增强与大批量即可取得好表示，MoCo 用队列和动量编码器维持负样本一致性。
- 必须覆盖的要点：
  - 正/负样本对构造与 InfoNCE 损失
  - SimCLR 的数据增强组合与投影头
  - MoCo 的动量编码器与队列机制
  - 温度系数、负样本数量与批量大小影响
- 绑定来源 ID：chen-2020-simclr、he-2020-moco

### 3. 对齐-均匀性、坍塌与无负样本方法（`fnd.ml.representation.alignment-collapse`）
- 文件：`src/content/handbook/foundations/ml/representation/alignment-collapse.md`
- order：3
- 摘要：对比损失可分解为对齐（同类靠近）与均匀性（特征分布均匀）两项。无负样本方法如 BYOL/DINO 依靠停梯度与动量教师避免坍塌，但其机制与稳定性仍有争论。
- 必须覆盖的要点：
  - 对齐性与均匀性两个目标的定义与交易
  - 表示坍塌（constant representation）的识别
  - DINO 的自蒸馏、中心化与风险
  - 线性探测/kNN 评估与超参数敏感性
- 绑定来源 ID：wang-2022-align-uniformity、caron-2021-dino

### 4. 生成式自监督、掩码与自回归目标（`fnd.ml.representation.masked-autoregressive`）
- 文件：`src/content/handbook/foundations/ml/representation/masked-autoregressive.md`
- order：4
- 摘要：生成式自监督通过重建被遮挡内容或预测下一 token 学习表示。掩码语言建模利用双向上下文，自回归目标提供显式密度估计，二者在下游任务与采样能力上各有取舍。
- 必须覆盖的要点：
  - 自编码、去噪自编码与重建目标
  - 掩码语言模型的掩码比例与双向性
  - 自回归下一 token 预测与教师强制
  - 生成式预训练目标与判别式微调之间的差距
- 绑定来源 ID：bert-2018、gpt3-2020

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `bengio-2003` · paper · 2003 · A Neural Probabilistic Language Model — Yoshua Bengio, Réjean Ducharme, Pascal Vincent, Christian Jauvin；同行评议；分布式词表示与神经语言模型 https://www.jmlr.org/papers/v3/bengio03a.html
- `jaiswal-2021-ssl-survey` · paper · 2021 · A Survey on Contrastive Self-supervised Learning — Ashish Jaiswal et al.；同行评议综述；对比自监督方法分类 https://arxiv.org/abs/2011.00362
- `chen-2020-simclr` · paper · 2020 · A Simple Framework for Contrastive Learning of Visual Representations — Ting Chen et al.；同行评议；SimCLR 与强数据增强 https://arxiv.org/abs/2002.05709

单元绑定来源：
- `bengio-2003` · paper · 2003 · A Neural Probabilistic Language Model — Yoshua Bengio, Réjean Ducharme, Pascal Vincent, Christian Jauvin；同行评议；分布式词表示与神经语言模型 https://www.jmlr.org/papers/v3/bengio03a.html
- `bert-2018` · paper · 2018 · BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding — Devlin et al.；同行评议（NAACL 2019）；MLM 预训练与 WordPiece 分词实践 https://arxiv.org/abs/1810.04805
- `caron-2021-dino` · paper · 2021 · Emerging Properties in Self-Supervised Vision Transformers — Mathilde Caron et al.；同行评议；DINO 自蒸馏与无负样本学习 https://arxiv.org/abs/2104.14294
- `chen-2020-simclr` · paper · 2020 · A Simple Framework for Contrastive Learning of Visual Representations — Ting Chen et al.；同行评议；SimCLR 与强数据增强 https://arxiv.org/abs/2002.05709
- `collobert-2011` · paper · 2011 · Natural Language Processing (Almost) from Scratch — Ronan Collobert et al.；同行评议；统一神经网络多任务 NLP 架构 https://arxiv.org/abs/1103.0398
- `gpt3-2020` · paper · 2020 · Language Models are Few-Shot Learners — Brown et al.；同行评议（NeurIPS 2020）；175B 自回归预训练与上下文学习 https://arxiv.org/abs/2005.14165
- `he-2020-moco` · paper · 2020 · Momentum Contrast for Unsupervised Visual Representation Learning — Kaiming He et al.；同行评议；MoCo 队列与动量编码器 https://arxiv.org/abs/1911.05722
- `wang-2022-align-uniformity` · paper · 2020 · Understanding Contrastive Representation Learning through Alignment and Uniformity on the Hypersphere — Tongzhou Wang, Phillip Isola；同行评议；对齐-均匀性分解与表示坍塌 https://arxiv.org/abs/2005.10242

## 技术演进上下文

- 阶段「技术突破」：大规模标注数据、GPU 与深度架构让端到端表示学习取代大量特征工程；自监督与对比学习进一步利用无标注数据，预训练-微调成为获取通用表示的标准方式。（局限：端到端训练代价高昂，数据偏差、复现成本与表示评估困难随之上升。）
- 阶段「方法分化」：方法沿推断范式分化：频率派优化路线、贝叶斯后验与不确定性路线、因果推断与实验设计路线，以及面向分布偏移的鲁棒学习路线。经典方法在小数据、表格与可解释场景仍占优势，深度模型转向大规模预训练与基础模型。（局限：不同社区的基线与评估习惯不同，跨方法结论常不可直接迁移。）
- 阶段「当前主流」：预训练-微调与大模型成为主流范式，优化器、学习率调度与数据规模成为关键变量；交叉验证、置信区间与显著性检验逐渐融入模型比较和基准评估，强调可复现性。（局限：主流基准易饱和、被污染，统计显著未必等于实际效用。）
- 阶段「开放问题」：核心开放问题包括：能否给出解释过参数化与记忆的统一泛化理论？自监督表示的质量如何跨任务度量与比较？统计显著性如何与真实部署收益对齐？（局限：开放问题需要新度量与受控实验，现有基准与理论工具都存在缺口。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：进阶 · 理论与训练诊断
- 大模型数据工程师（`data`）：先修知识
- 大模型后训练工程师（`posttraining`）：先修知识
- 大模型算法研究员（`researcher`）：核心阶段 · 学习、优化与表示理论
- 多模态算法工程师（`multimodal`）：核心阶段 · 视觉表示与跨模态对齐
- RAG 与搜索算法工程师（`rag-search`）：先修知识
- LLM 应用工程师（`llm-app`）：先修知识
- Agent 应用工程师（`agent-app`）：先修知识
- Agent Harness 工程师（`agent-harness`）：先修知识
- AI 评估与安全工程师（`eval-safety`）：先修知识
- 对齐与可解释性研究员（`alignment-research`）：核心阶段 · 表征与机制可解释性
- 具身智能算法工程师（`embodied`）：先修知识
- 数学与 AI 基础理论（`foundations`）：核心阶段 · 深度学习、生成建模与理论

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。

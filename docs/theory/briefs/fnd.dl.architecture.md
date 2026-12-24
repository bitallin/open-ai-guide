# 写作简报 · 深度网络架构与归一化

- 主题 ID：`fnd.dl.architecture`
- 所属方向：`fnd.dl` · 深度学习基础
- 主题页文件：`src/content/handbook/foundations/dl/architecture.md`
- 单元目录：`src/content/handbook/foundations/dl/architecture/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.dl.neural
- 相关主题：core.arch.block, core.arch.attention, core.mm.vision
- 方向调研笔记：`docs/theory/research/fnd.dl.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

架构设计决定信息如何流动与复用：卷积利用局部性与平移不变性，循环模型共享时序参数，状态空间与注意力建模长程依赖。本主题覆盖卷积与池化、归一化层、正则化、残差与架构谱系、序列架构与混合模型，讨论归纳偏置、深度宽度与设计取舍。

## 本模块知识单元（按顺序写独立文件）

### 1. 卷积、池化与归纳偏置（`fnd.dl.architecture.conv-pooling`）
- 文件：`src/content/handbook/foundations/dl/architecture/conv-pooling.md`
- order：1
- 摘要：卷积用局部连接和权值共享提取平移等变特征，池化进一步提供局部不变性与降采样。相比全连接，卷积大幅减少参数并注入视觉先验，是深度视觉的架构基石。
- 必须覆盖的要点：
  - 卷积核、权值共享与局部感受野
  - 步长、填充、膨胀与输出尺寸公式
  - 池化的平移不变性与信息损失
  - CNN 在 ImageNet 上的历史突破与归纳偏置
- 绑定来源 ID：lecun-2015、mit6s191

### 2. 批归一化、层归一化与 RMSNorm（`fnd.dl.architecture.normalization`）
- 文件：`src/content/handbook/foundations/dl/architecture/normalization.md`
- order：2
- 摘要：归一化层稳定激活尺度、改善优化条件，允许更大学习率与更深网络。BatchNorm 使用批统计量，训练/推理不同；LayerNorm 对单样本特征归一化，适配变长序列与 Transformer；后续研究认为其收益主要来自平滑优化景观，而非简单消除内部协变量偏移。
- 必须覆盖的要点：
  - BatchNorm 的批均值/方差与可学习缩放
  - 训练与推理阶段统计量不一致及移动平均
  - LayerNorm 对通道维归一化、GroupNorm/RMSNorm 与序列长度无关
  - Pre-LN/Post-LN 的稳定性取舍与核心边界
  - 归一化收益来源的再审视：ICS 解释的局限与优化景观
- 绑定来源 ID：ioffe-2015、ba-2016、santurkar-2018-bn

### 3. Dropout、权重衰减与数据增强（`fnd.dl.architecture.regularization`）
- 文件：`src/content/handbook/foundations/dl/architecture/regularization.md`
- order：3
- 摘要：正则化通过噪声、约束或数据变换限制模型对训练集的依赖。Dropout 随机屏蔽单元抑制共适应，权重衰减施加参数先验，数据增强把领域不变性注入训练分布。
- 必须覆盖的要点：
  - Dropout 的训练随机性与倒置 Dropout 的缩放
  - Dropout 与模型集成的近似解释
  - L2 权重衰减与高斯先验的对应
  - 数据增强、Mixup/CutMix、标签平滑与早停的适用边界
  - 大模型训练中 Dropout 作用下降的经验观察
- 绑定来源 ID：hinton-2012-dropout、goodfellow-dl

### 4. 残差块、注意力块与架构谱系（`fnd.dl.architecture.blocks-attention`）
- 文件：`src/content/handbook/foundations/dl/architecture/blocks-attention.md`
- order：4
- 摘要：残差块、瓶颈结构与注意力块代表不同的归纳偏置：CNN 利用局部性与平移等变，RNN 共享时序参数，注意力提供全局依赖与并行性。本单元比较架构谱系在参数效率、数据需求、并行性与长度外推上的取舍；注意力计算细节见 core.arch.attention。
- 必须覆盖的要点：
  - ResNet 残差/瓶颈块与深度可训练性的结构演化
  - CNN 局部性、RNN 时序递推、Transformer 全局注意力的归纳偏置比较
  - 参数效率、数据需求、并行性与长度外推的权衡
  - 混合架构与模块化堆叠的设计空间
  - 架构选择取决于先验与数据规模的匹配，而非越通用越好
- 绑定来源 ID：he-2016-resnet、vaswani-2017

### 5. 序列架构、状态空间模型与混合架构（`fnd.dl.architecture.sequence`）
- 文件：`src/content/handbook/foundations/dl/architecture/sequence.md`
- order：5
- 摘要：从 RNN 到线性注意力、状态空间模型（S4/Mamba）与混合 Transformer，序列架构在并行训练、长程记忆、推理状态与复杂度之间取舍；选择性状态空间与门控/卷积混合给出线性时间建模的不同路径。本单元只梳理架构谱系与归纳偏置，细节与工程实现分别见 fnd.nlp.seq2seq 与 core.arch.efficient。
- 必须覆盖的要点：
  - 序列建模的并行性、状态与复杂度谱系
  - 线性注意力、核化与循环化对偶
  - S4 的结构化状态空间与长卷积
  - 选择性状态空间、Mamba 与硬件感知扫描
  - 混合架构（Jamba/Transformer-Mamba）与长上下文评估边界
- 绑定来源 ID：hippo-2020、s4-2021、mamba-2023、mamba2-2024、jamba-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `lecun-2015` · paper · 2015 · Deep learning — Yann LeCun, Yoshua Bengio, Geoffrey Hinton；同行评议综述；表示学习与深度网络 https://www.nature.com/articles/nature14539
- `ioffe-2015` · paper · 2015 · Batch Normalization: Accelerating Deep Network Training by Reducing Internal Covariate Shift — Sergey Ioffe, Christian Szegedy；同行评议；批归一化的原始论文 https://arxiv.org/abs/1502.03167
- `ba-2016` · paper · 2016 · Layer Normalization — Jimmy Lei Ba, Jamie Ryan Kiros, Geoffrey E. Hinton；预印本；层归一化及其在 RNN 中的应用 https://arxiv.org/abs/1607.06450

单元绑定来源：
- `ba-2016` · paper · 2016 · Layer Normalization — Jimmy Lei Ba, Jamie Ryan Kiros, Geoffrey E. Hinton；预印本；层归一化及其在 RNN 中的应用 https://arxiv.org/abs/1607.06450
- `goodfellow-dl` · book · 2016 · Deep Learning — Ian Goodfellow, Yoshua Bengio, Aaron Courville；教材；深度学习数学基础、反向传播与生成模型 https://www.deeplearningbook.org/
- `he-2016-resnet` · paper · 2016 · Deep Residual Learning for Image Recognition — Kaiming He et al.；同行评议；残差网络与百层训练 https://arxiv.org/abs/1512.03385
- `hinton-2012-dropout` · paper · 2012 · Improving neural networks by preventing co-adaptation of feature detectors — Geoffrey E. Hinton et al.；预印本；Dropout 的原始工作 https://arxiv.org/abs/1207.0580
- `hippo-2020` · paper · 2020 · HiPPO: Recurrent Memory with Optimal Polynomial Projections — Albert Gu, Tri Dao, Stefano Ermon, Atri Rudra, Christopher Ré；同行评议；最优多项式投影记忆与 S4 状态矩阵基础；引用：fnd.dl.architecture.sequence https://arxiv.org/abs/2008.07669
- `ioffe-2015` · paper · 2015 · Batch Normalization: Accelerating Deep Network Training by Reducing Internal Covariate Shift — Sergey Ioffe, Christian Szegedy；同行评议；批归一化的原始论文 https://arxiv.org/abs/1502.03167
- `jamba-2024` · paper · 2024 · Jamba: A Hybrid Transformer-Mamba Language Model — Lieber et al.；预印本；Transformer/Mamba 混合块与 MoE https://arxiv.org/abs/2403.19887
- `lecun-2015` · paper · 2015 · Deep learning — Yann LeCun, Yoshua Bengio, Geoffrey Hinton；同行评议综述；表示学习与深度网络 https://www.nature.com/articles/nature14539
- `mamba-2023` · paper · 2023 · Mamba: Linear-Time Sequence Modeling with Selective State Spaces — Gu, Dao；预印本；选择性状态空间（SSM）模型，线性复杂度序列建模代表 https://arxiv.org/abs/2312.00752
- `mamba2-2024` · paper · 2024 · Transformers are SSMs: Generalized Models and Efficient Algorithms Through Structured State Space Duality — Dao, Gu；同行评议（ICML 2024）；SSM 与注意力统一为结构化矩阵对偶，Mamba-2 https://arxiv.org/abs/2405.21060
- `mit6s191` · course · 2025 · MIT 6.S191: Introduction to Deep Learning — MIT；课程；神经网络、CNN/RNN 与生成模型导论 https://introtodeeplearning.com/
- `s4-2021` · paper · 2021 · Efficiently Modeling Long Sequences with Structured State Spaces — Gu et al.；同行评议（ICLR 2022）；S4 结构化状态空间序列模型 https://arxiv.org/abs/2111.00396
- `santurkar-2018-bn` · paper · 2018 · How Does Batch Normalization Help Optimization? — Shibani Santurkar, Dimitris Tsipras, Andrew Ilyas et al.；重新审视 BatchNorm 的作用：优化景观平滑而非 ICS https://arxiv.org/abs/1805.11604v5
- `vaswani-2017` · paper · 2017 · Attention Is All You Need — Ashish Vaswani et al.；同行评议；Transformer 原始论文 https://arxiv.org/abs/1706.03762

## 技术演进上下文

- 阶段「早期方法」：卷积网络 LeNet 在图像识别上展示权值共享的优势，随后 AlexNet 借助 ReLU、Dropout、GPU 与 ImageNet 数据取得突破。RNN/LSTM 则成为序列建模的主力。（局限：模型规模受限，梯度消失/爆炸与过拟合使深层网络难以训练。）
- 阶段「核心瓶颈」：层数加深后，连乘 Jacobian 导致梯度消失或爆炸，初始化与激活敏感；批统计漂移和优化不稳定限制学习率与深度。简单堆叠网络并不能自动带来性能提升。（局限：深层网络的可训练性成为主要瓶颈，而非单纯表达能力。）
- 阶段「技术突破」：ReLU、Xavier/He 初始化、BatchNorm/LayerNorm、残差连接与 Adam 等优化器协同工作，使上百层网络稳定训练。残差提供恒等梯度通路，GPU 与混合精度进一步放大规模。（局限：归一化、残差与优化器引入额外超参数和训练/推理不一致问题。）
- 阶段「方法分化」：架构沿归纳偏置分化：CNN 强调局部平移，RNN/LSTM 强调时序递推，GNN 强调置换等变与消息传递，注意力与 Transformer 强调全局依赖；生成模型分化为自回归、VAE、GAN、归一化流、能量模型与扩散路线。（局限：不同架构在并行性、数据需求与长程依赖上各有短板，难以简单比较。）
- 阶段「开放问题」：开放问题包括：深度网络优化的隐式偏置如何决定泛化？残差/归一化的可训练性机制能否被严格刻画？生成模型如何兼顾似然质量、多样性与采样效率？（局限：这些问题需要可解释的中间指标与跨架构受控实验，目前仍以经验结论为主。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：先修知识
- 大模型数据工程师（`data`）：先修知识
- 大模型后训练工程师（`posttraining`）：先修知识
- 强化学习工程师（`rl`）：先修知识
- 多模态算法工程师（`multimodal`）：核心阶段 · 视觉表示与跨模态对齐
- AI Infra 工程师（`ai-infra`）：先修知识
- 推理优化工程师（`inference`）：先修知识
- RAG 与搜索算法工程师（`rag-search`）：先修知识
- Agent Harness 工程师（`agent-harness`）：先修知识
- Agent Infra 工程师（`agent-infra`）：先修知识
- AI 评估与安全工程师（`eval-safety`）：先修知识
- 对齐与可解释性研究员（`alignment-research`）：先修知识
- 具身智能算法工程师（`embodied`）：先修知识
- 数学与 AI 基础理论（`foundations`）：核心阶段 · 深度学习、生成建模与理论

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。

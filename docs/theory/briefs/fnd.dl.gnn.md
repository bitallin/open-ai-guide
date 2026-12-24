# 写作简报 · 图神经网络与几何深度学习

- 主题 ID：`fnd.dl.gnn`
- 所属方向：`fnd.dl` · 深度学习基础
- 主题页文件：`src/content/handbook/foundations/dl/gnn.md`
- 单元目录：`src/content/handbook/foundations/dl/gnn/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.dl.neural, fnd.math.linear, fnd.math.discrete
- 相关主题：fnd.dl.architecture, fnd.ml.representation, app.rag.structured
- 方向调研笔记：`docs/theory/research/fnd.dl.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

图神经网络在非欧几里得结构上学习节点、边与图的表示。本主题从消息传递范式与 WL 表达能力出发，覆盖谱图卷积、GCN、GraphSAGE/GAT、图 Transformer、过平滑与过挤压，并延伸到等变网络、几何深度学习与图生成。

## 本模块知识单元（按顺序写独立文件）

### 1. 图表示、消息传递与 WL 表达能力（`fnd.dl.gnn.message-passing`）
- 文件：`src/content/handbook/foundations/dl/gnn/message-passing.md`
- order：1
- 摘要：图由节点、边与邻接结构组成；消息传递范式通过聚合邻居消息更新节点表示，GIN 证明在足够条件下其表达能力等价于 1-WL 测试，无法区分某些正则图，并受过度压缩与长程依赖限制。
- 必须覆盖的要点：
  - 图的表示、邻接矩阵与置换等变性
  - 消息传递框架与聚合/更新函数
  - WL 测试、GIN 与 1-WL 表达能力上界
  - 过度压缩（over-squashing）与长程信息瓶颈
  - 图级任务、读出函数与高阶结构
- 绑定来源 ID：gilmer-2017-mpnn、xu-2019-gin、battaglia-2018-relational、alon-yahav-2021-bottleneck

### 2. 谱图理论、谱卷积与过平滑（`fnd.dl.gnn.spectral`）
- 文件：`src/content/handbook/foundations/dl/gnn/spectral.md`
- order：2
- 摘要：图拉普拉斯矩阵的特征基给出图上的傅里叶变换，谱卷积通过截断多项式/Chebyshev 近似实现局部化；GCN 用一阶近似简化传播，深层堆叠导致节点表示趋同（过平滑），残差与归一化无法完全消除。
- 必须覆盖的要点：
  - 图拉普拉斯、特征值与谱图理论
  - 谱卷积与 Chebyshev 多项式近似
  - GCN 的一阶近似与重归一化
  - 过平滑、过压缩与深度限制
  - 谱与空间方法的等价与差异
- 绑定来源 ID：bruna-2014-spectral、defferrard-2016-chebnet、kipf-2017-gcn、oono-2020-oversmoothing、li-2018-gcn-oversmoothing

### 3. GraphSAGE、GAT 与图 Transformer（`fnd.dl.gnn.attention`）
- 文件：`src/content/handbook/foundations/dl/gnn/attention.md`
- order：3
- 摘要：面向大图与归纳学习，GraphSAGE 采样邻居并聚合，GAT 用注意力加权邻居，图 Transformer 引入全局注意力并编码结构偏置；各方法在可扩展性、表达能力与位置/结构编码上权衡。
- 必须覆盖的要点：
  - 归纳学习、邻居采样与 GraphSAGE
  - 图注意力、多头与边特征
  - 图 Transformer 与结构/位置编码
  - 局部消息传递与全局注意力的混合架构
  - 大规模图、采样偏置与表达力争议
- 绑定来源 ID：hamilton-2017-graphsage、velickovic-2018-gat、ying-2021-graphormer、higher-order-graph-transformer-2024、gnn-global-readout-2026

### 4. 等变与不变网络、几何深度学习与图生成（`fnd.dl.gnn.geometric`）
- 文件：`src/content/handbook/foundations/dl/gnn/geometric.md`
- order：4
- 摘要：几何深度学习把对称群与等变性作为归纳偏置：CNN 对平移、GNN 对置换、群等变网络对旋转/反射；等变层通过群表示与特征场构造，图生成则需建模节点/边集合的分布与排列不变性。
- 必须覆盖的要点：
  - 群、群作用、等变与不变特征
  - 群等变卷积与 Steerable CNN
  - 几何图神经网络、流形与点云
  - 图生成、图匹配与置换不变性
  - 分子/蛋白质/物理应用与分布外泛化
- 绑定来源 ID：bronstein-2021-geometric、cohen-welling-2016-gconv、zaheer-2017-deepsets、scarselli-2009-gnn、gnn-modal-logic-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `kipf-2017-gcn` · paper · 2016 · Semi-Supervised Classification with Graph Convolutional Networks — Thomas N. Kipf, Max Welling；图卷积网络 GCN 的一阶谱近似 https://arxiv.org/abs/1609.02907v4
- `hamilton-2017-graphsage` · paper · 2017 · Inductive Representation Learning on Large Graphs — William L. Hamilton, Rex Ying, Jure Leskovec；GraphSAGE：大规模图的归纳表示学习 https://arxiv.org/abs/1706.02216v4
- `velickovic-2018-gat` · paper · 2017 · Graph Attention Networks — Petar Veličković, Guillem Cucurull, Arantxa Casanova et al.；图注意力网络 GAT https://arxiv.org/abs/1710.10903v3
- `bronstein-2021-geometric` · paper · 2021 · Geometric Deep Learning: Grids, Groups, Graphs, Geodesics, and Gauges — Michael M. Bronstein, Joan Bruna, Taco Cohen et al.；几何深度学习综述：网格、群、图与规范 https://arxiv.org/abs/2104.13478v2

单元绑定来源：
- `alon-yahav-2021-bottleneck` · paper · 2021 · On the Bottleneck of Graph Neural Networks and its Practical Implications — Uri Alon, Eran Yahav；GNN 过挤压：长程信息瓶颈 https://arxiv.org/abs/2006.05205v4
- `battaglia-2018-relational` · paper · 2018 · Relational inductive biases, deep learning, and graph networks — Peter W. Battaglia, Jessica B. Hamrick, Victor Bapst et al.；关系归纳偏置与图网络 https://arxiv.org/abs/1806.01261v3
- `bronstein-2021-geometric` · paper · 2021 · Geometric Deep Learning: Grids, Groups, Graphs, Geodesics, and Gauges — Michael M. Bronstein, Joan Bruna, Taco Cohen et al.；几何深度学习综述：网格、群、图与规范 https://arxiv.org/abs/2104.13478v2
- `bruna-2014-spectral` · paper · 2013 · Spectral Networks and Locally Connected Networks on Graphs — Joan Bruna, Wojciech Zaremba, Arthur Szlam et al.；图上谱网络与局部连接网络 https://arxiv.org/abs/1312.6203v3
- `cohen-welling-2016-gconv` · paper · 2016 · Group Equivariant Convolutional Networks — Taco S. Cohen, Max Welling；群等变卷积网络 https://arxiv.org/abs/1602.07576v3
- `defferrard-2016-chebnet` · paper · 2016 · Convolutional Neural Networks on Graphs with Fast Localized Spectral Filtering — Michaël Defferrard, Xavier Bresson, Pierre Vandergheynst；Chebyshev 谱图卷积 https://arxiv.org/abs/1606.09375v3
- `gilmer-2017-mpnn` · paper · 2017 · Neural Message Passing for Quantum Chemistry — Justin Gilmer, Samuel S. Schoenholz, Patrick F. Riley et al.；消息传递神经网络 MPNN https://arxiv.org/abs/1704.01212v2
- `gnn-global-readout-2026` · paper · 2026 · Understanding the Expressive Power of GNNs with Global Readout — Maurice Funk, Daumantas Kojelis；同行评议录用（AAAI-27）；带全局读出的 ACR-GNN 逻辑表达力刻画；引用：fnd.dl.gnn.message-passing https://arxiv.org/abs/2604.22870
- `gnn-modal-logic-2026` · paper · 2026 · Where Modal Logic Meets Machine Learning: Graph Neural Networks — Antti Kuusisto, Carsten Lutz；2026 预印本；GNN 表达力与模态逻辑的联系 https://arxiv.org/abs/2612.02011v1
- `hamilton-2017-graphsage` · paper · 2017 · Inductive Representation Learning on Large Graphs — William L. Hamilton, Rex Ying, Jure Leskovec；GraphSAGE：大规模图的归纳表示学习 https://arxiv.org/abs/1706.02216v4
- `higher-order-graph-transformer-2024` · paper · 2024 · On the Theoretical Expressive Power and the Design Space of Higher-Order Graph Transformers — Cai Zhou, Rose Yu, Yusu Wang；同行评议；高阶图 Transformer 表达力层级与设计空间；引用：fnd.dl.gnn.message-passing、fnd.dl.gnn.inductive-attention https://arxiv.org/abs/2404.03380
- `kipf-2017-gcn` · paper · 2016 · Semi-Supervised Classification with Graph Convolutional Networks — Thomas N. Kipf, Max Welling；图卷积网络 GCN 的一阶谱近似 https://arxiv.org/abs/1609.02907v4
- `li-2018-gcn-oversmoothing` · paper · 2018 · Deeper Insights into Graph Convolutional Networks for Semi-Supervised Learning — Qimai Li, Zhichao Han, Xiao-Ming Wu；深层 GCN 的过度平滑与结构分析 https://arxiv.org/abs/1801.07606v1
- `oono-2020-oversmoothing` · paper · 2019 · Graph Neural Networks Exponentially Lose Expressive Power for Node Classification — Kenta Oono, Taiji Suzuki；深层 GNN 的表达力指数衰减与过平滑 https://arxiv.org/abs/1905.10947v5
- `scarselli-2009-gnn` · paper · 2009 · The Graph Neural Network Model — Franco Scarselli, Marco Gori, Ah Chung Tsoi, Markus Hagenbuchner, Gabriele Monfardini；图神经网络的早期模型 https://doi.org/10.1109/TNN.2008.2005605
- `velickovic-2018-gat` · paper · 2017 · Graph Attention Networks — Petar Veličković, Guillem Cucurull, Arantxa Casanova et al.；图注意力网络 GAT https://arxiv.org/abs/1710.10903v3
- `xu-2019-gin` · paper · 2018 · How Powerful are Graph Neural Networks? — Keyulu Xu, Weihua Hu, Jure Leskovec et al.；GIN：图神经网络表达力与 WL 测试 https://arxiv.org/abs/1810.00826v3
- `ying-2021-graphormer` · paper · 2021 · Do Transformers Really Perform Bad for Graph Representation? — Chengxuan Ying, Tianle Cai, Shengjie Luo, Shuxin Zheng, Guolin Ke, Di He, Yanming Shen, Tie-Yan Liu；同行评议；Graphormer 与图结构偏置/位置编码；引用：fnd.dl.gnn.inductive-attention https://arxiv.org/abs/2106.05234
- `zaheer-2017-deepsets` · paper · 2017 · Deep Sets — Manzil Zaheer, Satwik Kottur, Siamak Ravanbakhsh et al.；Deep Sets：集合的置换不变/等变表示 https://arxiv.org/abs/1703.06114v3

## 技术演进上下文

- 阶段「方法分化」：架构沿归纳偏置分化：CNN 强调局部平移，RNN/LSTM 强调时序递推，GNN 强调置换等变与消息传递，注意力与 Transformer 强调全局依赖；生成模型分化为自回归、VAE、GAN、归一化流、能量模型与扩散路线。（局限：不同架构在并行性、数据需求与长程依赖上各有短板，难以简单比较。）
- 阶段「前沿探索」：缩放律指导参数/数据/计算分配，长上下文、MoE、蒸馏与编译优化成为热点；扩散、score SDE 与流匹配在生成中崛起，图神经网络与几何深度学习拓展非欧结构；NTK、特征学习、双下降与 grokking 推动深度学习理论。（局限：缩放律适用边界、架构可替换性与训练稳定性仍存争议。）
- 阶段「开放问题」：开放问题包括：深度网络优化的隐式偏置如何决定泛化？残差/归一化的可训练性机制能否被严格刻画？生成模型如何兼顾似然质量、多样性与采样效率？（局限：这些问题需要可解释的中间指标与跨架构受控实验，目前仍以经验结论为主。）

## 岗位路径出现位置

- 数学与 AI 基础理论（`foundations`）：核心阶段 · 深度学习、生成建模与理论

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。

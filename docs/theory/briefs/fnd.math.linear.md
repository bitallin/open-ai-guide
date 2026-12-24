# 写作简报 · 线性代数与矩阵分析

- 主题 ID：`fnd.math.linear`
- 所属方向：`fnd.math` · 数学基础
- 主题页文件：`src/content/handbook/foundations/math/linear.md`
- 单元目录：`src/content/handbook/foundations/math/linear/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：无
- 相关主题：fnd.math.calculus, fnd.ml.optimization, core.arch.attention
- 方向调研笔记：`docs/theory/research/fnd.math.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

线性代数为机器学习提供表示空间、投影与谱结构的语言：向量与矩阵描述数据变换，特征值与 SVD 揭示低秩、条件数与数值稳定性，范数与内积定义几何关系。本主题覆盖向量空间、矩阵分解、矩阵微积分、张量运算，以及这些工具如何解释最小二乘、PCA 与注意力矩阵。

## 本模块知识单元（按顺序写独立文件）

### 1. 向量空间、范数与内积（`fnd.math.linear.spaces-norms`）
- 文件：`src/content/handbook/foundations/math/linear/spaces-norms.md`
- order：1
- 摘要：向量空间定义线性组合与基，范数度量大小，内积赋予角度与正交性；矩阵/算子范数、核范数与对偶范数把这一几何推广到线性映射，半正定锥与 Loewner 序支撑优化与核方法。这些概念把样本、参数与梯度放进同一几何框架，是理解距离、投影与正则化的起点。
- 必须覆盖的要点：
  - L1、L2 与无穷范数的定义与单位球几何差异
  - 内积、夹角与余弦相似度在表示学习中的用法
  - 半正定矩阵、正定条件、二次型与 Mahalanobis 距离
  - 谱/算子范数、核范数、Frobenius 范数及其对偶关系
  - 正交基、Gram–Schmidt、子空间投影与半正定锥
- 绑定来源 ID：strang-la、trefethen-bau

### 2. 特征值、SVD 与低秩近似（`fnd.math.linear.eigen-svd`）
- 文件：`src/content/handbook/foundations/math/linear/eigen-svd.md`
- order：2
- 摘要：特征分解描述方阵在不变方向上的伸缩，奇异值分解把任意矩阵分解为正交基与奇异值谱。SVD 直接支撑 PCA、低秩压缩与条件数分析，是数值线性代数的核心工具。
- 必须覆盖的要点：
  - 对称矩阵的正交对角化与谱定理
  - SVD 形式 A=UΣVᵀ 及左右奇异向量的含义
  - Eckart-Young 定理：截断 SVD 给出最优低秩近似
  - 条件数、数值秩与病态系统对求解误差的影响
- 绑定来源 ID：trefethen-bau、strang-la

### 3. 矩阵求导、Jacobian 与 Hessian（`fnd.math.linear.matrix-calculus`）
- 文件：`src/content/handbook/foundations/math/linear/matrix-calculus.md`
- order：3
- 摘要：矩阵微积分将标量对向量、向量对向量的导数写成统一记号，使链式法则可批量计算。它把反向传播、二阶优化与敏感度分析变成矩阵运算，而非逐元素的繁琐推导。
- 必须覆盖的要点：
  - 梯度、Jacobian 与 Hessian 的形状约定和布局
  - 链式法则在计算图上的矩阵形式
  - 二次型梯度与 Hessian 对称性的推导
  - 向量–Jacobian 积（VJP）与反向模式自动微分的对应；前向模式对应 JVP
- 绑定来源 ID：goodfellow-dl、baydin-2018-autodiff

### 4. 最小二乘、PCA 与注意力矩阵（`fnd.math.linear.least-squares-pca`）
- 文件：`src/content/handbook/foundations/math/linear/least-squares-pca.md`
- order：4
- 摘要：最小二乘与 PCA 分别从回归和降维两个方向展示矩阵分解的威力：前者通过伪逆/QR/SVD 求解超定方程，后者提取协方差主轴；岭回归与白化进一步处理病态与特征相关。注意力矩阵的行随机与低秩倾向属于经验现象，需结合具体架构分析。
- 必须覆盖的要点：
  - 正规方程与用 QR/SVD/伪逆稳定求解最小二乘
  - 岭回归、白化与奇异值截断对病态的改善
  - PCA 作为中心化数据协方差矩阵的谱分解
  - 数据缩放、主成分个数与重构误差的权衡
  - 注意力权重矩阵的行随机结构；低秩倾向是经验性、依赖架构的现象
- 绑定来源 ID：strang-la、vaswani-2017

### 5. 张量、爱因斯坦求和与线性映射复合（`fnd.math.linear.tensor-ops`）
- 文件：`src/content/handbook/foundations/math/linear/tensor-ops.md`
- order：5
- 摘要：张量把标量、向量、矩阵与高阶数组统一为多线性映射；爱因斯坦求和与索引约定让批量矩阵乘、注意力和自动微分中的形状关系可追踪。本单元整理张量形状、广播、reshape/转置与链式法则，并给出注意力中的具体形状演算。
- 必须覆盖的要点：
  - 张量阶、形状、索引与多线性映射
  - 爱因斯坦求和约定与批量矩阵乘
  - 广播、reshape/transpose 与内存连续性
  - 张量链式法则与 Jacobian 形状
  - 注意力与自动微分中的形状推导及常见错误
- 绑定来源 ID：strang-la、baydin-2018-autodiff、pytorch-autograd、kolda-bader-2009、hillar-lim-2013、oseledets-tt-2011

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `strang-la` · book · 2016 · Introduction to Linear Algebra (5th ed.) — Gilbert Strang；教材；线性空间、正交性与特征值分解的系统入门 https://math.mit.edu/~gs/linearalgebra/
- `trefethen-bau` · book · 1997 · Numerical Linear Algebra — Lloyd N. Trefethen, David Bau III；教材；QR、SVD、条件数与数值稳定性 https://people.maths.ox.ac.uk/trefethen/text.html
- `goodfellow-dl` · book · 2016 · Deep Learning — Ian Goodfellow, Yoshua Bengio, Aaron Courville；教材；深度学习数学基础、反向传播与生成模型 https://www.deeplearningbook.org/

单元绑定来源：
- `baydin-2018-autodiff` · paper · 2018 · Automatic differentiation in machine learning: a survey — Atılım Güneş Baydin et al.；同行评议综述；前向/反向模式自动微分 https://arxiv.org/abs/1502.05767
- `goodfellow-dl` · book · 2016 · Deep Learning — Ian Goodfellow, Yoshua Bengio, Aaron Courville；教材；深度学习数学基础、反向传播与生成模型 https://www.deeplearningbook.org/
- `hillar-lim-2013` · paper · 2013 · Most tensor problems are NP-hard — Christopher J. Hillar, Lek-Heng Lim；论文；张量秩与多数张量问题 NP-hard。引用：fnd.math.linear.tensor-ops https://arxiv.org/abs/0911.1393
- `kolda-bader-2009` · paper · 2009 · Tensor Decompositions and Applications — Tamara G. Kolda, Brett W. Bader；综述；CP/Tucker 分解与张量应用。引用：fnd.math.linear.tensor-ops；未自动核验（出版页 403，元数据经 Crossref） https://doi.org/10.1137/07070111X
- `oseledets-tt-2011` · paper · 2011 · Tensor-Train Decomposition — Ivan V. Oseledets；论文；张量列/TT 分解与低秩压缩。引用：fnd.math.linear.tensor-ops；未自动核验（出版页 403，元数据经 Crossref） https://doi.org/10.1137/090752286
- `pytorch-autograd` · docs · 2025 · PyTorch Autograd Documentation — PyTorch Team；官方文档；动态图、requires_grad 与 backward 机制 https://pytorch.org/docs/stable/autograd.html
- `strang-la` · book · 2016 · Introduction to Linear Algebra (5th ed.) — Gilbert Strang；教材；线性空间、正交性与特征值分解的系统入门 https://math.mit.edu/~gs/linearalgebra/
- `trefethen-bau` · book · 1997 · Numerical Linear Algebra — Lloyd N. Trefethen, David Bau III；教材；QR、SVD、条件数与数值稳定性 https://people.maths.ox.ac.uk/trefethen/text.html
- `vaswani-2017` · paper · 2017 · Attention Is All You Need — Ashish Vaswani et al.；同行评议；Transformer 原始论文 https://arxiv.org/abs/1706.03762

## 技术演进上下文

- 阶段「问题背景」：19 世纪至 20 世纪中叶，最小二乘、高斯误差理论与矩阵代数逐步结合，研究者开始用向量、矩阵和随机变量描述观测数据与拟合误差。线性模型配平方损失成为最初的“学习”范式，概率分布用于解释噪声。（局限：线性模型、高斯噪声与低维假设在非线性与高维数据上迅速失效。）
- 阶段「核心瓶颈」：数据维度升高后，样本复杂度呈指数增长，协方差矩阵病态、估计方差大；高维球面几何使距离集中、最近邻失去区分度，而深度网络的非凸目标与过参数化行为又超出传统偏差-方差和容量界。理论家需要新的高维工具重新解释泛化。（局限：维度灾难与松散的泛化界使“为什么模型能泛化”成为核心难题。）
- 阶段「当前主流」：当前深度学习的共同底座是线性代数、自动微分与交叉熵目标；概率统计更多承担校准、不确定度、生成建模与评估，离散数学则以图结构、掩码与组合搜索形式进入大模型系统。（局限：理论工具常滞后于工程规模，概率解释有时流于事后包装。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：先修知识
- 大模型数据工程师（`data`）：先修知识
- 大模型后训练工程师（`posttraining`）：先修知识
- 强化学习工程师（`rl`）：先修知识
- 大模型算法研究员（`researcher`）：核心阶段 · 数学语言与基础
- 多模态算法工程师（`multimodal`）：先修知识
- AI Infra 工程师（`ai-infra`）：先修知识
- 推理优化工程师（`inference`）：先修知识
- RAG 与搜索算法工程师（`rag-search`）：核心阶段 · 检索理论与文本表示
- LLM 应用工程师（`llm-app`）：先修知识
- Agent 应用工程师（`agent-app`）：先修知识
- Agent Harness 工程师（`agent-harness`）：先修知识
- Agent Infra 工程师（`agent-infra`）：先修知识
- AI 评估与安全工程师（`eval-safety`）：先修知识
- 对齐与可解释性研究员（`alignment-research`）：先修知识
- 具身智能算法工程师（`embodied`）：先修知识
- 数学与 AI 基础理论（`foundations`）：核心阶段 · 数学语言与计算基础

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。

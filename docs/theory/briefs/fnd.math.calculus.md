# 写作简报 · 微积分与最优化基础

- 主题 ID：`fnd.math.calculus`
- 所属方向：`fnd.math` · 数学基础
- 主题页文件：`src/content/handbook/foundations/math/calculus.md`
- 单元目录：`src/content/handbook/foundations/math/calculus/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.math.linear
- 相关主题：fnd.ml.optimization, fnd.dl.neural
- 方向调研笔记：`docs/theory/research/fnd.math.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

微积分刻画函数的变化率与极值条件，是把学习形式化为最小化目标函数的连续数学基础。本主题覆盖多元微分、泰勒展开、凸性与无约束/约束最优性条件，为梯度下降、反向传播与收敛性分析提供必备工具。

## 本模块知识单元（按顺序写独立文件）

### 1. 偏导、梯度与链式法则（`fnd.math.calculus.gradient-chain`）
- 文件：`src/content/handbook/foundations/math/calculus/gradient-chain.md`
- order：1
- 摘要：偏导数描述单变量方向的变化，梯度把所有偏导组织成最速上升方向。链式法则让复合函数的导数由局部导数相乘得到，是反向传播与任何计算图求导的数学核心。
- 必须覆盖的要点：
  - 偏导数、方向导数与梯度的几何意义
  - 多元链式法则与计算图的局部梯度复用
  - 标量-向量-矩阵导数形状约定及转置规则
  - Hessian 对称性与二阶泰勒近似的输入
- 绑定来源 ID：goodfellow-dl

### 2. 泰勒展开与凸性判别（`fnd.math.calculus.taylor-convex`）
- 文件：`src/content/handbook/foundations/math/calculus/taylor-convex.md`
- order：2
- 摘要：泰勒展开用低阶导数在局部逼近函数，给出梯度下降与牛顿法的误差直觉。凸性则提供全局最优的保证：凸函数的局部极小即全局极小，并支撑收敛率与对偶理论。
- 必须覆盖的要点：
  - 一阶与二阶泰勒近似及拉格朗日余项
  - 凸函数定义、上图与一阶/二阶判别条件
  - 强凸、光滑常数与条件数对收敛速度的影响
  - 凸性在机器学习损失函数中的常见假设与反例
- 绑定来源 ID：boyd-cvx、goodfellow-dl

### 3. 无约束极值与梯度法（`fnd.math.calculus.unconstrained`）
- 文件：`src/content/handbook/foundations/math/calculus/unconstrained.md`
- order：3
- 摘要：无约束极值由一阶驻点和二阶 Hessian 定性；梯度下降沿负梯度迭代逼近极小。步长受平滑常数制约，条件数决定收敛速度，动量与二阶方法试图改善病态方向。
- 必须覆盖的要点：
  - 驻点、局部极小、鞍点与 Hessian 特征值判据
  - 梯度下降更新式与 L-光滑下的下降引理
  - 强凸二次函数上的线性收敛与条件数
  - 动量、牛顿法与拟牛顿法的适用代价
- 绑定来源 ID：boyd-cvx、bottou-2018-optim

### 4. 拉格朗日乘子、KKT 与对偶（`fnd.math.calculus.constrained`）
- 文件：`src/content/handbook/foundations/math/calculus/constrained.md`
- order：4
- 摘要：带等式或不等式约束的优化通过拉格朗日函数引入乘子，KKT 条件把原问题转化为可验证的最优性方程组。对偶问题与强对偶条件支撑 SVM、正则化与内点法的推导。
- 必须覆盖的要点：
  - 等式约束的拉格朗日函数与梯度条件
  - KKT 条件：平稳性、原始可行、对偶可行与互补松弛
  - 约束规范（LICQ/线性约束等）、Slater 条件与强对偶
  - 对偶函数、弱对偶、对偶间隙与敏感性
  - 约束形式在 SVM 与 L2 正则化中的对应
- 绑定来源 ID：boyd-cvx

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `boyd-cvx` · book · 2004 · Convex Optimization — Stephen Boyd, Lieven Vandenberghe；教材；凸集、对偶、KKT 与内点法 https://web.stanford.edu/~boyd/cvxbook/
- `goodfellow-dl` · book · 2016 · Deep Learning — Ian Goodfellow, Yoshua Bengio, Aaron Courville；教材；深度学习数学基础、反向传播与生成模型 https://www.deeplearningbook.org/
- `murphy-pml2` · book · 2023 · Probabilistic Machine Learning: Advanced Topics — Kevin P. Murphy；教材；变分推断、扩散模型与生成建模前沿 https://probml.github.io/pml-book/book2.html

单元绑定来源：
- `bottou-2018-optim` · paper · 2018 · Optimization Methods for Large-Scale Machine Learning — Léon Bottou, Frank E. Curtis, Jorge Nocedal；同行评议综述；SGD 与大规模优化方法 https://arxiv.org/abs/1606.04838
- `boyd-cvx` · book · 2004 · Convex Optimization — Stephen Boyd, Lieven Vandenberghe；教材；凸集、对偶、KKT 与内点法 https://web.stanford.edu/~boyd/cvxbook/
- `goodfellow-dl` · book · 2016 · Deep Learning — Ian Goodfellow, Yoshua Bengio, Aaron Courville；教材；深度学习数学基础、反向传播与生成模型 https://www.deeplearningbook.org/

## 技术演进上下文

- 阶段「问题背景」：19 世纪至 20 世纪中叶，最小二乘、高斯误差理论与矩阵代数逐步结合，研究者开始用向量、矩阵和随机变量描述观测数据与拟合误差。线性模型配平方损失成为最初的“学习”范式，概率分布用于解释噪声。（局限：线性模型、高斯噪声与低维假设在非线性与高维数据上迅速失效。）
- 阶段「理论基础」：20 世纪中后期，测度论概率、凸优化、Fisher 信息与香农信息论相继成熟，学习问题得以统一表述为风险最小化、统计推断与编码问题。矩阵分解、梯度、KL 散度与高维集中不等式成为跨领域的共同语言。（局限：经典理论依赖凸性、独立同分布和渐近假设，难以直接覆盖现代深度网络。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：先修知识
- 大模型数据工程师（`data`）：先修知识
- 大模型后训练工程师（`posttraining`）：先修知识
- 强化学习工程师（`rl`）：先修知识
- 大模型算法研究员（`researcher`）：核心阶段 · 数学语言与基础
- 多模态算法工程师（`multimodal`）：先修知识
- AI Infra 工程师（`ai-infra`）：先修知识
- 推理优化工程师（`inference`）：先修知识
- RAG 与搜索算法工程师（`rag-search`）：先修知识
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

# 写作简报 · 经典机器学习模型

- 主题 ID：`fnd.ml.classical`
- 所属方向：`fnd.ml` · 机器学习与优化理论
- 主题页文件：`src/content/handbook/foundations/ml/classical.md`
- 单元目录：`src/content/handbook/foundations/ml/classical/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.math.linear, fnd.ml.learning, fnd.ml.optimization
- 相关主题：fnd.ml.representation, ev.eval.theory, app.rag.rerank
- 方向调研笔记：`docs/theory/research/fnd.ml.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

经典机器学习在深度表示学习之前建立了监督学习的基本范式：线性模型、核方法、树集成与概率图模型。本主题覆盖最小二乘与逻辑回归、SVM 与核技巧、随机森林与梯度提升、朴素贝叶斯与 HMM，以及它们的偏差-方差取舍和特征工程遗产。

## 本模块知识单元（按顺序写独立文件）

### 1. 线性回归、逻辑回归与正则化（`fnd.ml.classical.linear-logistic`）
- 文件：`src/content/handbook/foundations/ml/classical/linear-logistic.md`
- order：1
- 摘要：线性回归以平方损失拟合条件均值，逻辑回归以 sigmoid 建模类别概率，二者构成广义线性模型的核心。L1/L2 正则控制复杂度，特征映射则把线性模型扩展到非线性边界。
- 必须覆盖的要点：
  - 最小二乘、正规方程与几何投影解释
  - 逻辑回归的对数似然与梯度推导
  - L2 收缩、L1 稀疏与弹性网
  - 基函数展开、多项式特征与偏差-方差取舍
- 绑定来源 ID：esl、cs229

### 2. 支持向量机、间隔与核技巧（`fnd.ml.classical.svm-kernel`）
- 文件：`src/content/handbook/foundations/ml/classical/svm-kernel.md`
- order：2
- 摘要：SVM 通过最大化分类间隔选择决策面，软间隔用松弛变量容忍噪声。对偶形式只依赖样本内积，核技巧因此能在高维特征空间隐式计算，是统计学习理论的标志性成果。
- 必须覆盖的要点：
  - 硬间隔/软间隔最大化与支持向量
  - 拉格朗日对偶、KKT 条件与稀疏解
  - 多项式、RBF 核与 RKHS 解释
  - 核矩阵规模、核选择与 O(n²)-O(n³) 代价
- 绑定来源 ID：vapnik-1995、esl

### 3. 决策树、随机森林与梯度提升（`fnd.ml.classical.trees-ensembles`）
- 文件：`src/content/handbook/foundations/ml/classical/trees-ensembles.md`
- order：3
- 摘要：决策树递归划分特征空间，随机森林通过 Bagging 与特征采样降低方差，梯度提升则逐步拟合损失负梯度。两者是表格数据上仍具竞争力的经典集成方法。
- 必须覆盖的要点：
  - 信息增益/基尼指数与递归划分
  - CART 剪枝、预剪枝与树深度控制
  - Bagging、随机森林的 OOB 误差与特征重要性偏差
  - 梯度提升的残差拟合、学习率与正则化
- 绑定来源 ID：breiman-2001、friedman-2001

### 4. 朴素贝叶斯、HMM 与序列模型（`fnd.ml.classical.probabilistic-hmm`）
- 文件：`src/content/handbook/foundations/ml/classical/probabilistic-hmm.md`
- order：4
- 摘要：朴素贝叶斯用条件独立假设做生成式分类，HMM 用隐状态马尔可夫链建模观测序列，CRF 等判别式模型则直接条件建模。它们体现了生成式与判别式路线的经典对照，是序列标注与序列概率建模的入口。
- 必须覆盖的要点：
  - 朴素贝叶斯的条件独立假设与拉普拉斯平滑
  - HMM 的转移/发射概率与前向-后向算法
  - Viterbi 解码与序列标注任务
  - 生成式 P(x,y) 与判别式 P(y|x) 的取舍
- 绑定来源 ID：bishop-prml、slp3

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `esl` · book · 2009 · The Elements of Statistical Learning (2nd ed.) — Trevor Hastie, Robert Tibshirani, Jerome Friedman；教材；经典监督学习、交叉验证与集成方法 https://www.statlearning.com/
- `bishop-prml` · book · 2006 · Pattern Recognition and Machine Learning — Christopher M. Bishop；教材；贝叶斯视角下的概率模型与统计推断 https://www.microsoft.com/en-us/research/publication/pattern-recognition-machine-learning/
- `vapnik-1995` · paper · 1995 · Support-vector networks — Corinna Cortes, Vladimir Vapnik；同行评议；软间隔 SVM 的经典论文 https://link.springer.com/article/10.1007/BF00994018

单元绑定来源：
- `bishop-prml` · book · 2006 · Pattern Recognition and Machine Learning — Christopher M. Bishop；教材；贝叶斯视角下的概率模型与统计推断 https://www.microsoft.com/en-us/research/publication/pattern-recognition-machine-learning/
- `breiman-2001` · paper · 2001 · Random Forests — Leo Breiman；同行评议；随机森林与泛化误差界 https://link.springer.com/article/10.1023/A:1010933404324
- `cs229` · course · 2024 · CS229: Machine Learning — Andrew Ng et al.；课程；监督学习、优化与学习理论讲义 https://web.stanford.edu/class/cs229/
- `esl` · book · 2009 · The Elements of Statistical Learning (2nd ed.) — Trevor Hastie, Robert Tibshirani, Jerome Friedman；教材；经典监督学习、交叉验证与集成方法 https://www.statlearning.com/
- `friedman-2001` · paper · 2001 · Greedy Function Approximation: A Gradient Boosting Machine — Jerome H. Friedman；同行评议；梯度提升的经典推导 https://projecteuclid.org/journals/annals-of-statistics/volume-29/issue-5/Greedy-function-approximation-A-gradient-boosting-machine/10.1214/aos/1013203451.full
- `slp3` · book · 2026 · Speech and Language Processing (3rd ed. draft) — Daniel Jurafsky, James H. Martin；教材草案（2026-08 更新）；NLP 经典方法、概率模型、文本分类、IR/RAG 与神经网络 https://web.stanford.edu/~jurafsky/slp3/
- `vapnik-1995` · paper · 1995 · Support-vector networks — Corinna Cortes, Vladimir Vapnik；同行评议；软间隔 SVM 的经典论文 https://link.springer.com/article/10.1007/BF00994018

## 技术演进上下文

- 阶段「问题背景」：统计决策理论把学习写成从数据估计决策函数的问题，线性回归、分类器与经验风险最小化构成基本框架。研究者很快发现训练误差低不等于泛化好，需要偏差-方差与样本量分析。（局限：早期理论假设模型类和分布简单，难以指导高维非线性任务。）
- 阶段「理论基础」：VC 维、PAC 学习、结构风险最小化与核方法给出泛化界和算法设计原则；凸优化为 SVM、逻辑回归与正则化提供求解保证。Rademacher 复杂度与稳定性进一步发展了更细的容量理论。（局限：这些界对深度网络往往过于松散，难以解释其实际泛化能力。）
- 阶段「早期方法」：在中小规模数据上，SVM、随机森林、梯度提升与概率图模型是主流。它们依赖特征工程、核函数与集成策略，在表格、文本分类与结构化预测中取得稳定效果。（局限：特征工程成本高，模型难以直接从原始像素、音频或文本端到端扩展。）
- 阶段「核心瓶颈」：数据规模与维度同时上升后，经典模型受限于手工特征与核矩阵规模；深度网络虽能端到端学习，却面临非凸训练、梯度消失与泛化之谜。更关键的是，训练与部署分布不一致时，平均误差指标会掩盖子群与 OOD 失败。（局限：容量理论无法解释深度网络的泛化，优化与泛化的双重难题叠加。）
- 阶段「方法分化」：方法沿推断范式分化：频率派优化路线、贝叶斯后验与不确定性路线、因果推断与实验设计路线，以及面向分布偏移的鲁棒学习路线。经典方法在小数据、表格与可解释场景仍占优势，深度模型转向大规模预训练与基础模型。（局限：不同社区的基线与评估习惯不同，跨方法结论常不可直接迁移。）

## 岗位路径出现位置

- 大模型算法研究员（`researcher`）：核心阶段 · 学习、优化与表示理论
- 数学与 AI 基础理论（`foundations`）：核心阶段 · 机器学习、优化与统计推断

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。

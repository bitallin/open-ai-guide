# 写作简报 · 贝叶斯推断与概率建模

- 主题 ID：`fnd.ml.bayes`
- 所属方向：`fnd.ml` · 机器学习与优化理论
- 主题页文件：`src/content/handbook/foundations/ml/bayes.md`
- 单元目录：`src/content/handbook/foundations/ml/bayes/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.math.probability
- 相关主题：fnd.ml.learning, fnd.ml.classical, fnd.dl.generative, fnd.ml.statistics
- 方向调研笔记：`docs/theory/research/fnd.ml.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

贝叶斯推断以先验与似然构造后验，用后验预测量化不确定性。本主题覆盖概率图模型与层次贝叶斯、MCMC、变分推断、高斯过程与贝叶斯神经网络，讨论可计算性、近似误差、校准与 OOD 不确定性，并区分精确贝叶斯、近似推断与经验贝叶斯。

## 本模块知识单元（按顺序写独立文件）

### 1. 贝叶斯推断、概率图模型与证据（`fnd.ml.bayes.foundations`）
- 文件：`src/content/handbook/foundations/ml/bayes/foundations.md`
- order：1
- 摘要：从先验、似然到后验与预测分布的完整推导；有向/无向概率图模型、因子图与条件独立提供建模语言；共轭族（Beta-Binomial、Dirichlet-Categorical、Normal-Inverse-Wishart）给出闭式更新，边缘似然用于模型比较，但高维与非线性模型需要近似推断。
- 必须覆盖的要点：
  - 贝叶斯定理、后验预测分布与决策
  - 有向/无向图模型、因子图与 d-分离
  - 共轭先验与超参数更新
  - 边缘似然/证据、贝叶斯因子与模型比较
  - 层次先验、经验贝叶斯、收缩与先验敏感性
- 绑定来源 ID：bishop-prml、murphy-pml1、murphy-pml2

### 2. 马尔可夫链蒙特卡洛：Metropolis–Hastings 到 HMC（`fnd.ml.bayes.mcmc`）
- 文件：`src/content/handbook/foundations/ml/bayes/mcmc.md`
- order：2
- 摘要：MCMC 构造以目标后验为平稳分布的马尔可夫链，用样本平均近似后验积分。Metropolis–Hastings、Gibbs、HMC/NUTS 在维度、混合时间与梯度代价间权衡；诊断依赖有效样本量、多链 R-hat 与散度。
- 必须覆盖的要点：
  - 平稳分布、细致平衡与混合时间
  - Metropolis–Hastings 接受率与提议分布
  - Gibbs 采样与条件共轭结构
  - HMC/NUTS 的哈密顿动力学与自适应路径
  - 收敛诊断、有效样本量、预热与偏差-方差
- 绑定来源 ID：metropolis-1953、hastings-1970、hoffman-2014-nuts、murphy-pml2

### 3. 变分推断、ELBO 与黑盒变分（`fnd.ml.bayes.vi`）
- 文件：`src/content/handbook/foundations/ml/bayes/vi.md`
- order：3
- 摘要：变分推断用可优化分布族近似后验，最大化 ELBO 等价于最小化 KL(q||p)。平均场分解带来可计算性但低估后验方差；重参数化、控制变量与黑盒变分使梯度估计可扩展；与 MCMC 在近似方向、偏差和计算成本上形成两条路线。
- 必须覆盖的要点：
  - ELBO 的 Jensen 与 KL 两种推导
  - 平均场分解与坐标上升 VI
  - 重参数化梯度与得分函数估计
  - 黑盒变分、归一化流与分层近似
  - 后验坍塌、mode-seeking 与贝叶斯深度学习
- 绑定来源 ID：blei-2017-vi、kingma-2014-vae、murphy-pml2

### 4. 高斯过程、核函数与贝叶斯非参数（`fnd.ml.bayes.gp`）
- 文件：`src/content/handbook/foundations/ml/bayes/gp.md`
- order：4
- 摘要：高斯过程是函数空间上的贝叶斯模型，核函数编码先验，预测均值与方差有闭式解；边缘似然可用于核超参数学习。稀疏/诱导点近似把三次方复杂度降到可扩展规模，与核岭回归、SVM 和神经正切核共享核视角但推断语义不同。
- 必须覆盖的要点：
  - 高斯过程回归、预测均值与方差
  - 核函数、平稳性与超参数边缘似然
  - 高斯过程分类与拉普拉斯近似
  - 稀疏/诱导点 GP 与大规模近似
  - 与核岭回归、NTK 的联系及适用边界
- 绑定来源 ID：rasmussen-williams-2006-gpml、bishop-prml、murphy-pml2

### 5. 贝叶斯神经网络、不确定性分解与校准（`fnd.ml.bayes.bnn`）
- 文件：`src/content/handbook/foundations/ml/bayes/bnn.md`
- order：5
- 摘要：贝叶斯神经网络用分布权重刻画认知不确定性，可通过拉普拉斯近似、Bayes by Backprop、MC Dropout 与深度集成近似。认知/偶然不确定性分解、后验校准与 OOD 检测是核心目标，但后验近似质量与可扩展性仍是争议点。
- 必须覆盖的要点：
  - 贝叶斯神经网络与后验权重分布
  - 拉普拉斯近似、Bayes by Backprop 与变分 BNN
  - MC Dropout、深度集成及其贝叶斯解释
  - 认知/偶然不确定性分解与校准
  - OOD 检测、后验近似质量与证据边界
- 绑定来源 ID：blundell-2015-bayes-by-backprop、gal-2016-dropout-bayes、kendall-gal-2017、uncertainty-uq-2026、farquhar-2024-semantic-entropy

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `bishop-prml` · book · 2006 · Pattern Recognition and Machine Learning — Christopher M. Bishop；教材；贝叶斯视角下的概率模型与统计推断 https://www.microsoft.com/en-us/research/publication/pattern-recognition-machine-learning/
- `murphy-pml1` · book · 2022 · Probabilistic Machine Learning: An Introduction — Kevin P. Murphy；教材；概率建模、推断与经典机器学习 https://probml.github.io/pml-book/book1.html
- `murphy-pml2` · book · 2023 · Probabilistic Machine Learning: Advanced Topics — Kevin P. Murphy；教材；变分推断、扩散模型与生成建模前沿 https://probml.github.io/pml-book/book2.html
- `blei-2017-vi` · paper · 2017 · Variational Inference: A Review for Statisticians — David M. Blei, Alp Kucukelbir, Jon D. McAuliffe；变分推断综述 https://arxiv.org/abs/1601.00670v9

单元绑定来源：
- `bishop-prml` · book · 2006 · Pattern Recognition and Machine Learning — Christopher M. Bishop；教材；贝叶斯视角下的概率模型与统计推断 https://www.microsoft.com/en-us/research/publication/pattern-recognition-machine-learning/
- `blei-2017-vi` · paper · 2017 · Variational Inference: A Review for Statisticians — David M. Blei, Alp Kucukelbir, Jon D. McAuliffe；变分推断综述 https://arxiv.org/abs/1601.00670v9
- `blundell-2015-bayes-by-backprop` · paper · 2015 · Weight Uncertainty in Neural Networks — Charles Blundell, Julien Cornebise, Koray Kavukcuoglu, Daan Wierstra；同行评议；Bayes by Backprop 与 BNN 权后验变分推断 https://arxiv.org/abs/1505.05424
- `farquhar-2024-semantic-entropy` · paper · 2024 · Detecting hallucinations in large language models using semantic entropy — Sebastian Farquhar, Jannik Kossen, Lorenz Kuhn, Yarin Gal；同行评议；语义熵量化 LLM 生成不确定性并检测幻觉 https://www.nature.com/articles/s41586-024-07421-0
- `gal-2016-dropout-bayes` · paper · 2016 · Dropout as a Bayesian Approximation: Representing Model Uncertainty in Deep Learning — Yarin Gal, Zoubin Ghahramani；Dropout 作为贝叶斯近似 https://arxiv.org/abs/1506.02142v6
- `hastings-1970` · paper · 1970 · Monte Carlo sampling methods using Markov chains and their applications — W. Keith Hastings；Metropolis–Hastings 算法的通用形式 https://doi.org/10.1093/biomet/57.1.97
- `hoffman-2014-nuts` · paper · 2014 · The No-U-Turn Sampler: Adaptively Setting Path Lengths in Hamiltonian Monte Carlo — Matthew D. Hoffman, Andrew Gelman；NUTS：自适应哈密顿蒙特卡洛 https://arxiv.org/abs/1111.4246v1
- `kendall-gal-2017` · paper · 2017 · What Uncertainties Do We Need in Bayesian Deep Learning for Computer Vision? — Alex Kendall, Yarin Gal；计算机视觉中认知与偶然不确定性 https://arxiv.org/abs/1703.04977v2
- `kingma-2014-vae` · paper · 2014 · Auto-Encoding Variational Bayes — Diederik P. Kingma, Max Welling；同行评议；VAE 与重参数化技巧 https://arxiv.org/abs/1312.6114
- `metropolis-1953` · paper · 1953 · Equation of state calculations by fast computing machines — Nicholas Metropolis, Arianna W. Rosenbluth, Marshall N. Rosenbluth, Augusta H. Teller, Edward Teller；Metropolis 算法的原始论文 https://doi.org/10.1063/1.1699114
- `murphy-pml1` · book · 2022 · Probabilistic Machine Learning: An Introduction — Kevin P. Murphy；教材；概率建模、推断与经典机器学习 https://probml.github.io/pml-book/book1.html
- `murphy-pml2` · book · 2023 · Probabilistic Machine Learning: Advanced Topics — Kevin P. Murphy；教材；变分推断、扩散模型与生成建模前沿 https://probml.github.io/pml-book/book2.html
- `rasmussen-williams-2006-gpml` · book · 2006 · Gaussian Processes for Machine Learning — Carl Edward Rasmussen, Christopher K. I. Williams；教材；高斯过程回归/分类、核函数与模型选择（官网 curl 200） https://gaussianprocess.org/gpml/
- `uncertainty-uq-2026` · paper · 2026 · Uncertainty quantification for trustworthy deep learning: Methods and measures — H. Martin Gillis, Thomas Trappenberg；2026 预印本；可信深度学习的不确定性量化方法与度量 https://arxiv.org/abs/2607.28248v1

## 技术演进上下文

- 阶段「理论基础」：VC 维、PAC 学习、结构风险最小化与核方法给出泛化界和算法设计原则；凸优化为 SVM、逻辑回归与正则化提供求解保证。Rademacher 复杂度与稳定性进一步发展了更细的容量理论。（局限：这些界对深度网络往往过于松散，难以解释其实际泛化能力。）
- 阶段「方法分化」：方法沿推断范式分化：频率派优化路线、贝叶斯后验与不确定性路线、因果推断与实验设计路线，以及面向分布偏移的鲁棒学习路线。经典方法在小数据、表格与可解释场景仍占优势，深度模型转向大规模预训练与基础模型。（局限：不同社区的基线与评估习惯不同，跨方法结论常不可直接迁移。）

## 岗位路径出现位置

- 数学与 AI 基础理论（`foundations`）：核心阶段 · 机器学习、优化与统计推断

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。

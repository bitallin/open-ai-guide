# 写作简报 · 信息论与熵

- 主题 ID：`fnd.math.information`
- 所属方向：`fnd.math` · 数学基础
- 主题页文件：`src/content/handbook/foundations/math/information.md`
- 单元目录：`src/content/handbook/foundations/math/information/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.math.probability
- 相关主题：fnd.nlp.lm, fnd.ml.learning, core.pretrain.objective
- 方向调研笔记：`docs/theory/research/fnd.math.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

信息论用熵、条件熵与 KL 散度度量不确定性和分布差异，是交叉熵损失、语言模型困惑度、互信息与压缩极限的共同来源。本主题覆盖编码与熵、KL/JS 散度、最大熵、率失真与信息几何，并说明它们在训练与评估中的角色。

## 本模块知识单元（按顺序写独立文件）

### 1. 熵、联合熵与编码长度（`fnd.math.information.entropy-coding`）
- 文件：`src/content/handbook/foundations/math/information/entropy-coding.md`
- order：1
- 摘要：熵是随机变量平均信息量，也等于最优前缀码的平均码长。联合熵与条件熵刻画变量间依赖，链式法则把序列的联合熵拆成逐项条件熵，对应自回归语言模型的分解。
- 必须覆盖的要点：
  - H(X)=−Σ p(x) log p(x) 与比特/奈特单位；微分熵可为负
  - 联合熵、条件熵与链式法则 H(X,Y)=H(X)+H(Y|X)
  - 前缀码、Kraft 不等式与 Shannon 编码下界（二元/D 元）
  - 交叉熵 H(p,q) 作为平均编码长度与 NLL 损失
  - perplexity 的底数：2^H（比特）或 exp(H_nat)
- 绑定来源 ID：mackay-itila

### 2. KL 散度、JS 散度与互信息（`fnd.math.information.divergences`）
- 文件：`src/content/handbook/foundations/math/information/divergences.md`
- order：2
- 摘要：KL 散度衡量用 q 编码 p 的额外代价，非负且不对称；JS 散度将其对称化。互信息是联合分布与边缘乘积的 KL，度量共享信息，常用于变分推断与表示学习。
- 必须覆盖的要点：
  - KL(p||q)=Σ p log(p/q) 及其非对称、非负性；KL 链式法则
  - 互信息 I(X;Y)=H(X)-H(X|Y) 与数据处理不等式的 Markov 链条件
  - JS 散度使用混合分布 M=(p+q)/2 定义，不是 KL 的平均
  - f-散度、Rényi 散度与 Wasserstein 距离的对比
  - 变分表示与 KL 应用示例（ELBO 推导见变分推断与生成模型）
- 绑定来源 ID：kullback-leibler-1951、mackay-itila

### 3. 最大熵原理与指数族（`fnd.math.information.maxent-softmax`）
- 文件：`src/content/handbook/foundations/math/information/maxent-softmax.md`
- order：3
- 摘要：在给定期望约束下最大化熵，解必为指数族分布；softmax 分类器与逻辑回归正是指数族的条件形式。交叉熵损失对其 logits 的梯度简化为预测减标签，解释了训练目标的数值特性。
- 必须覆盖的要点：
  - 最大熵原理导出指数族与配分函数
  - softmax 作为多类条件指数族与 log-sum-exp
  - 交叉熵梯度 p-y 与数值稳定性技巧
  - 温度、标签平滑与熵正则的作用
- 绑定来源 ID：mackay-itila、murphy-pml1

### 4. 率失真、数据处理与模型压缩（`fnd.math.information.rate-distortion`）
- 文件：`src/content/handbook/foundations/math/information/rate-distortion.md`
- order：4
- 摘要：率失真函数刻画在允许失真 D 下所需的最小码率，数据处理不等式说明信息在变换中不会增加。这些结论连接压缩、表示学习与泛化，并给出困惑度的 bits-per-token 解释。
- 必须覆盖的要点：
  - 率失真函数 R(D) 与率失真曲线的含义
  - 数据处理不等式 I(X;Z)≤I(X;Y)，需 Markov 链 X→Y→Z
  - 互信息上界、压缩视角与泛化界的启发式联系
  - 困惑度/ bits-per-token 的底数换算
- 绑定来源 ID：mackay-itila

### 5. 信息几何、Fisher 信息与自然梯度（`fnd.math.information.geometry`）
- 文件：`src/content/handbook/foundations/math/information/geometry.md`
- order：5
- 摘要：信息几何把概率分布族看作统计流形，Fisher 信息矩阵作为黎曼度量；KL 散度在局部是 Fisher 度量的二次近似，自然梯度用 Fisher 矩阵预条件实现参数化不变的下降方向，与镜像下降、变分推断和策略梯度相联系。
- 必须覆盖的要点：
  - 统计流形与 Fisher 信息矩阵
  - KL 散度的局部二次展开与 Fisher 度量
  - 自然梯度、参数化不变性与计算代价
  - 镜像下降、Bregman 散度与指数族
  - 在策略梯度、变分推断与扩散模型中的应用
- 绑定来源 ID：mackay-itila、amari-2016-information-geometry、murphy-pml2、amari-nagaoka-2000、amari-1998-ng、martens-2020-natural-gradient、ng-lora-2026、fishback-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `kullback-leibler-1951` · paper · 1951 · On Information and Sufficiency — Solomon Kullback, Richard A. Leibler；同行评议；KL 散度（信息量/相对熵）的奠基论文 https://projecteuclid.org/journals/annals-of-mathematical-statistics/volume-22/issue-1/On-Information-and-Sufficiency/10.1214/aoms/1177729694.full
- `mackay-itila` · book · 2003 · Information Theory, Inference, and Learning Algorithms — David J. C. MacKay；教材；熵、KL、编码与学习算法的信息论视角 https://www.inference.org.uk/mackay/itila/
- `goodfellow-dl` · book · 2016 · Deep Learning — Ian Goodfellow, Yoshua Bengio, Aaron Courville；教材；深度学习数学基础、反向传播与生成模型 https://www.deeplearningbook.org/

单元绑定来源：
- `amari-1998-ng` · paper · 1998 · Natural Gradient Works Efficiently in Learning — Shun-ichi Amari；原始论文；自然梯度与 Fisher 信息矩阵。引用：fnd.math.information.geometry；未自动核验（出版页 403，元数据经 Crossref） https://doi.org/10.1162/089976698300017746
- `amari-2016-information-geometry` · book · 2016 · Information Geometry and Its Applications — Shun-ichi Amari；信息几何、Fisher 度量与自然梯度教材 https://doi.org/10.1007/978-4-431-55978-8
- `amari-nagaoka-2000` · book · 2000 · Methods of Information Geometry — Shun-ichi Amari, Hiroshi Nagaoka；专著；统计流形、Fisher–Rao 度量、对偶联络与信息投影（Crossref 在线记录 2007）。引用：fnd.math.information.geometry；未自动核验（出版页 403，元数据经 Crossref） https://doi.org/10.1090/mmono/191
- `fishback-2026` · paper · 2026 · FishBack: Pullback Fisher Geometry for Optimal Activation Steering in Transformers — Sihan Wang, Jiayi Zhao, Qingyan Cao, Hongbo Yao et al.；预印本；softmax Fisher 度量拉回到隐藏层的激活干预。引用：fnd.math.information.geometry；core.posttrain.peft https://arxiv.org/abs/2605.17231
- `kullback-leibler-1951` · paper · 1951 · On Information and Sufficiency — Solomon Kullback, Richard A. Leibler；同行评议；KL 散度（信息量/相对熵）的奠基论文 https://projecteuclid.org/journals/annals-of-mathematical-statistics/volume-22/issue-1/On-Information-and-Sufficiency/10.1214/aoms/1177729694.full
- `mackay-itila` · book · 2003 · Information Theory, Inference, and Learning Algorithms — David J. C. MacKay；教材；熵、KL、编码与学习算法的信息论视角 https://www.inference.org.uk/mackay/itila/
- `martens-2020-natural-gradient` · paper · 2020 · New Insights and Perspectives on the Natural Gradient Method — James Martens；论文综述；自然梯度、Fisher/K-FAC 与二阶方法（JMLR 正式版）。引用：fnd.math.information.geometry https://arxiv.org/abs/1412.1193
- `murphy-pml1` · book · 2022 · Probabilistic Machine Learning: An Introduction — Kevin P. Murphy；教材；概率建模、推断与经典机器学习 https://probml.github.io/pml-book/book1.html
- `murphy-pml2` · book · 2023 · Probabilistic Machine Learning: Advanced Topics — Kevin P. Murphy；教材；变分推断、扩散模型与生成建模前沿 https://probml.github.io/pml-book/book2.html
- `ng-lora-2026` · paper · 2026 · NG-LoRA: Closed-Form Natural-Gradient Low-Rank Adaptation for Large Language Models — Yan Wen, Zhaolu Kang, Siheng Wang, Shenghao Fu et al.；同行评议（录用）；Fisher/K-FAC 自然梯度 LoRA 闭式初始化。引用：fnd.math.information.geometry；fnd.ml.optimization https://arxiv.org/abs/2612.31559

## 技术演进上下文

- 阶段「理论基础」：20 世纪中后期，测度论概率、凸优化、Fisher 信息与香农信息论相继成熟，学习问题得以统一表述为风险最小化、统计推断与编码问题。矩阵分解、梯度、KL 散度与高维集中不等式成为跨领域的共同语言。（局限：经典理论依赖凸性、独立同分布和渐近假设，难以直接覆盖现代深度网络。）
- 阶段「技术突破」：随机梯度优化与自动微分使大规模经验风险最小化可行，交叉熵把概率预测与编码长度连接，矩阵运算与 GPU 放大计算规模。线性代数、微积分与信息论在深度学习中重新汇合为一个可工程化的闭环。（局限：非凸优化仍无全局保证，隐式偏置与学习率敏感等经验现象缺少统一理论。）
- 阶段「方法分化」：研究分化为频率派优化路线、贝叶斯不确定性与生成路线，以及以图论和组合为核心的离散搜索/结构化路线。概率视角强调后验与不确定性，优化视角强调规模与预测，离散视角强调约束与推理。（局限：各路线目标与度量不同，跨范式比较容易失真，也造成解释与方法的割裂。）
- 阶段「前沿探索」：高维集中、随机矩阵、非凸优化动力学、神经正切核与信息几何成为新前沿，尝试为过参数化、训练动力学与泛化提供可检验解释。随机矩阵谱、Johnson–Lindenstrauss 嵌入与最优传输把经典线性代数、概率与生成建模连接起来。（局限：高维分析常依赖线性、无限宽或高斯数据等简化假设，向大模型外推仍有距离。）
- 阶段「开放问题」：开放问题包括双下降与记忆现象的统一理论、概率推断与梯度优化的统一刻画，以及信息论度量（如互信息、压缩）能否预测或解释模型下游能力。这些问题连接理论与可验证的经验现象。（局限：许多开放问题缺少可操作的度量与受控实验，结论易受尺度与实现影响。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：核心阶段 · 预训练目标与数学基础
- 大模型数据工程师（`data`）：先修知识
- 大模型后训练工程师（`posttraining`）：先修知识
- 强化学习工程师（`rl`）：核心阶段 · RL 数学与基础算法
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
- 对齐与可解释性研究员（`alignment-research`）：核心阶段 · 对齐问题与理论基础
- 具身智能算法工程师（`embodied`）：先修知识
- 数学与 AI 基础理论（`foundations`）：核心阶段 · 数学语言与计算基础

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。

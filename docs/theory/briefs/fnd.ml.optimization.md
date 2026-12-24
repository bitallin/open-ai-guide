# 写作简报 · 优化理论

- 主题 ID：`fnd.ml.optimization`
- 所属方向：`fnd.ml` · 机器学习与优化理论
- 主题页文件：`src/content/handbook/foundations/ml/optimization.md`
- 单元目录：`src/content/handbook/foundations/ml/optimization/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.math.calculus, fnd.math.linear
- 相关主题：fnd.ml.classical, fnd.dl.training, core.pretrain.optim, core.pretrain.scaling
- 方向调研笔记：`docs/theory/research/fnd.ml.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

优化理论研究如何在大规模、非凸与随机环境下最小化经验风险。本主题覆盖梯度下降及随机/自适应变体、收敛率与条件数、动量与二阶近似、非凸景观与隐式偏置，以及大规模二阶预条件与 LLM 优化器，解释 AdamW、学习率调度与训练稳定性背后的原理。

## 本模块知识单元（按顺序写独立文件）

### 1. 梯度下降、步长与收敛率（`fnd.ml.optimization.gd-convergence`）
- 文件：`src/content/handbook/foundations/ml/optimization/gd-convergence.md`
- order：1
- 摘要：梯度下降沿负梯度迭代；在 L-光滑、凸或强凸假设下分别给出 O(1/T)、O(1/T²)（加速）与线性收敛率，收敛速度由条件数决定。非凸情形只保证梯度范数趋近驻点。
- 必须覆盖的要点：
  - L-光滑、强凸与条件数的谱解释
  - 凸/强凸假设下的下降引理与 O(1/T)、O(ρ^T) 速率
  - Nesterov 加速、O(1/T²) 速率与迭代下界
  - 固定步长、线搜索与回溯条件
  - 非凸情形仅保证 min‖∇f‖²→0 与驻点
- 绑定来源 ID：boyd-cvx、bottou-2018-optim

### 2. 随机梯度、方差与批量（`fnd.ml.optimization.sgd-variance`）
- 文件：`src/content/handbook/foundations/ml/optimization/sgd-variance.md`
- order：2
- 摘要：SGD 用 mini-batch 梯度无偏估计全梯度，以噪声换取每步低计算成本。学习率需随噪声与步数衰减，批量放大改变方差与并行效率，并引出大步长与泛化的经验争论。
- 必须覆盖的要点：
  - SGD 无偏估计与梯度噪声协方差
  - 步长衰减（如 1/√t、1/t）与对应的收敛速率
  - 批量大小、梯度方差与线性缩放的经验规则及失效条件
  - 临界批大小、噪声兜底与逃离鞍点的条件性结论
  - 噪声与泛化的经验争论：相关证据而非普遍规律
- 绑定来源 ID：bottou-2018-optim

### 3. 动量、自适应学习率与 Adam/AdamW（`fnd.ml.optimization.adaptive-methods`）
- 文件：`src/content/handbook/foundations/ml/optimization/adaptive-methods.md`
- order：3
- 摘要：动量对历史梯度做指数平滑以加速一致方向；自适应方法按坐标二阶矩缩放步长。Adam 结合二者并做偏差修正，AdamW 则把权重衰减与梯度更新解耦。
- 必须覆盖的要点：
  - 动量法的指数滑动平均与 Nesterov 变体
  - RMSProp 与 Adagrad 的逐坐标缩放
  - Adam 的一阶/二阶矩估计与偏差修正
  - L2 正则与解耦权重衰减在 AdamW 中的差异
- 绑定来源 ID：kingma-2015-adam、adamw-2017

### 4. 非凸优化、鞍点与隐式偏置（`fnd.ml.optimization.nonconvex-landscape`）
- 文件：`src/content/handbook/foundations/ml/optimization/nonconvex-landscape.md`
- order：4
- 摘要：深度学习的损失非凸且充满鞍点与平坦方向，随机噪声可帮助逃离鞍点。梯度下降的隐式偏置与参数化方式共同决定最终解，影响泛化与新近的“边缘稳定性”讨论。
- 必须覆盖的要点：
  - 鞍点、局部极小与高阶临界点的区别
  - 噪声注入与逃离严格鞍点的条件
  - 平坦极小、尖锐极小与泛化猜测的争议
  - 隐式正则、参数化对称性与懒惰训练
- 绑定来源 ID：bottou-2018-optim、jacot-2018-ntk

### 5. 大规模优化器：二阶近似与 LLM 优化器（`fnd.ml.optimization.large-scale`）
- 文件：`src/content/handbook/foundations/ml/optimization/large-scale.md`
- order：5
- 摘要：大规模训练中精确 Hessian 不可行，二阶信息被低秩/对角/块近似、拟牛顿与随机曲率估计利用；K-FAC、Shampoo、Adafactor、Lion、Muon 与 GaLore 在内存、通信、收敛与超参稳定性上取舍，理解它们的近似对象比记住名字更重要。
- 必须覆盖的要点：
  - 拟牛顿、L-BFGS 与有限内存
  - 高斯牛顿、K-FAC 与块对角近似
  - Shampoo、Adafactor 与矩阵预条件
  - Lion、Muon 等符号/正交化更新与证据边界
  - 内存/通信/稳定性权衡及 2024–2026 预印本证据
- 绑定来源 ID：shampoo-2018、adafactor-2018、lion-2023、martens-grosse-2015-kfac、liu-2025-muon、zhao-2024-galore

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `boyd-cvx` · book · 2004 · Convex Optimization — Stephen Boyd, Lieven Vandenberghe；教材；凸集、对偶、KKT 与内点法 https://web.stanford.edu/~boyd/cvxbook/
- `bottou-2018-optim` · paper · 2018 · Optimization Methods for Large-Scale Machine Learning — Léon Bottou, Frank E. Curtis, Jorge Nocedal；同行评议综述；SGD 与大规模优化方法 https://arxiv.org/abs/1606.04838
- `kingma-2015-adam` · paper · 2015 · Adam: A Method for Stochastic Optimization — Diederik P. Kingma, Jimmy Ba；同行评议；Adam 优化器原始论文 https://arxiv.org/abs/1412.6980

单元绑定来源：
- `adafactor-2018` · paper · 2018 · Adafactor: Adaptive Learning Rates with Sublinear Memory Cost — Shazeer, Stern；同行评议（ICML 2018）；无动量二阶统计的低显存自适应优化器 https://arxiv.org/abs/1804.04235
- `adamw-2017` · paper · 2017 · Decoupled Weight Decay Regularization — Loshchilov, Hutter；同行评议（ICLR 2019）；AdamW 解耦权重衰减 https://arxiv.org/abs/1711.05101
- `bottou-2018-optim` · paper · 2018 · Optimization Methods for Large-Scale Machine Learning — Léon Bottou, Frank E. Curtis, Jorge Nocedal；同行评议综述；SGD 与大规模优化方法 https://arxiv.org/abs/1606.04838
- `boyd-cvx` · book · 2004 · Convex Optimization — Stephen Boyd, Lieven Vandenberghe；教材；凸集、对偶、KKT 与内点法 https://web.stanford.edu/~boyd/cvxbook/
- `jacot-2018-ntk` · paper · 2018 · Neural Tangent Kernel: Convergence and Generalization in Neural Networks — Arthur Jacot, Franck Gabriel, Clément Hongler；同行评议；神经正切核与无限宽网络的核回归极限 https://arxiv.org/abs/1806.07572
- `kingma-2015-adam` · paper · 2015 · Adam: A Method for Stochastic Optimization — Diederik P. Kingma, Jimmy Ba；同行评议；Adam 优化器原始论文 https://arxiv.org/abs/1412.6980
- `lion-2023` · paper · 2023 · Symbolic Discovery of Optimization Algorithms — Xiangning Chen, Chen Liang, Da Huang et al.；Lion：符号动量优化器，仅需一阶动量 https://arxiv.org/abs/2302.06675v4
- `liu-2025-muon` · paper · 2025 · Muon is Scalable for LLM Training — Jingyuan Liu et al.；预印本（2025-02）；Muon 规模化（weight decay、逐参数更新尺度），报告 3B/16B MoE 训练与约 2× 计算效率，需独立复现 https://arxiv.org/abs/2502.16982
- `martens-grosse-2015-kfac` · paper · 2015 · Optimizing Neural Networks with Kronecker-factored Approximate Curvature — James Martens, Roger Grosse；同行评议；K-FAC 自然梯度/Fisher 的 Kronecker 分解近似 https://arxiv.org/abs/1503.05671
- `shampoo-2018` · paper · 2018 · Shampoo: Preconditioned Stochastic Tensor Optimization — Vineet Gupta, Tomer Koren, Yoram Singer；Shampoo：全矩阵与张量预条件二阶优化 https://arxiv.org/abs/1802.09568v2
- `zhao-2024-galore` · paper · 2024 · GaLore: Memory-Efficient LLM Training by Gradient Low-Rank Projection — Jiawei Zhao et al.；同行评议（ICML 2024 Oral）；GaLore 梯度低秩投影，全参数训练的低内存优化器 https://arxiv.org/abs/2403.03507

## 技术演进上下文

- 阶段「理论基础」：VC 维、PAC 学习、结构风险最小化与核方法给出泛化界和算法设计原则；凸优化为 SVM、逻辑回归与正则化提供求解保证。Rademacher 复杂度与稳定性进一步发展了更细的容量理论。（局限：这些界对深度网络往往过于松散，难以解释其实际泛化能力。）
- 阶段「早期方法」：在中小规模数据上，SVM、随机森林、梯度提升与概率图模型是主流。它们依赖特征工程、核函数与集成策略，在表格、文本分类与结构化预测中取得稳定效果。（局限：特征工程成本高，模型难以直接从原始像素、音频或文本端到端扩展。）
- 阶段「方法分化」：方法沿推断范式分化：频率派优化路线、贝叶斯后验与不确定性路线、因果推断与实验设计路线，以及面向分布偏移的鲁棒学习路线。经典方法在小数据、表格与可解释场景仍占优势，深度模型转向大规模预训练与基础模型。（局限：不同社区的基线与评估习惯不同，跨方法结论常不可直接迁移。）
- 阶段「当前主流」：预训练-微调与大模型成为主流范式，优化器、学习率调度与数据规模成为关键变量；交叉验证、置信区间与显著性检验逐渐融入模型比较和基准评估，强调可复现性。（局限：主流基准易饱和、被污染，统计显著未必等于实际效用。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：核心阶段 · 预训练目标与数学基础
- 大模型数据工程师（`data`）：先修知识
- 大模型后训练工程师（`posttraining`）：核心阶段 · 指令微调与参数高效训练
- 强化学习工程师（`rl`）：核心阶段 · RL 数学与基础算法
- 大模型算法研究员（`researcher`）：核心阶段 · 学习、优化与表示理论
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
- 数学与 AI 基础理论（`foundations`）：核心阶段 · 机器学习、优化与统计推断

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。

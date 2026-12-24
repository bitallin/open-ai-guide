# 写作简报 · 神经网络与反向传播

- 主题 ID：`fnd.dl.neural`
- 所属方向：`fnd.dl` · 深度学习基础
- 主题页文件：`src/content/handbook/foundations/dl/neural.md`
- 单元目录：`src/content/handbook/foundations/dl/neural/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.math.calculus, fnd.math.linear, fnd.ml.optimization
- 相关主题：core.arch.block, fnd.dl.pytorch, fnd.dl.architecture
- 方向调研笔记：`docs/theory/research/fnd.dl.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

神经网络通过多层非线性变换逼近复杂函数，反向传播用链式法则逆序复用中间梯度。本主题覆盖感知机到多层感知机、激活函数、反向传播、初始化与梯度流，以及输出层、损失函数和概率校准，解释深度网络为何可训练、何时出现梯度消失或爆炸。

## 本模块知识单元（按顺序写独立文件）

### 1. 从感知机到多层感知机（`fnd.dl.neural.mlp`）
- 文件：`src/content/handbook/foundations/dl/neural/mlp.md`
- order：1
- 摘要：感知机只能学习线性可分的决策边界，XOR 反例说明单层网络的表达极限。加入隐藏层和非线性激活后，多层感知机成为通用函数逼近器，可通过矩阵乘法和逐元素激活高效实现。
- 必须覆盖的要点：
  - 感知机的线性决策边界与 XOR 不可分反例
  - 隐藏层复合与特征重新表示
  - 前向传播的矩阵形式与批量维度
  - 万能逼近定理的连续函数假设与宽度代价
  - 输出层与损失：softmax/log-sum-exp、交叉熵、MSE 与校准
- 绑定来源 ID：goodfellow-dl、mit6s191

### 2. 激活函数与梯度特性（`fnd.dl.neural.activations`）
- 文件：`src/content/handbook/foundations/dl/neural/activations.md`
- order：2
- 摘要：激活函数提供非线性并决定梯度传播形态。sigmoid/tanh 在饱和区梯度趋零，ReLU 缓解正区间饱和但可能产生死亡神经元，GELU/SiLU 用平滑门控改善优化表现。
- 必须覆盖的要点：
  - sigmoid、tanh 的饱和区与梯度消失
  - ReLU 稀疏激活、死亡神经元与 Leaky 变体
  - GELU/SiLU 的概率门控形式与平滑性
  - 激活选择与初始化、深度可训练性的联动
- 绑定来源 ID：he-2015-prelu、hendrycks-2016

### 3. 反向传播与计算图（`fnd.dl.neural.backprop`）
- 文件：`src/content/handbook/foundations/dl/neural/backprop.md`
- order：3
- 摘要：反向传播沿计算图反向应用链式法则，复用前向中间量计算所有参数梯度。它把代价从逐参数数值微分的高复杂度降到与前向传播同阶，是深度网络可训练的关键算法。
- 必须覆盖的要点：
  - 链式法则在任意计算图上的逆序组织
  - 前向保存激活、反向累积伴随变量的过程
  - 向量–Jacobian 积（VJP）避免显式计算完整 Jacobian；前向模式对应 JVP
  - 数值梯度检验、有限差分与舍入误差
- 绑定来源 ID：rumelhart-1986、baydin-2018-autodiff

### 4. 初始化、梯度流与残差连接（`fnd.dl.neural.init-residual`）
- 文件：`src/content/handbook/foundations/dl/neural/init-residual.md`
- order：4
- 摘要：合适的初始化保持各层激活与梯度方差稳定；否则深层网络出现梯度消失或爆炸。残差连接提供恒等路径，使梯度可直接跨层传播，使上百层网络的优化变得可行。
- 必须覆盖的要点：
  - Xavier 与 He 初始化的方差保持推导
  - 梯度消失/爆炸的连乘 Jacobian 解释
  - 残差块 y=x+F(x) 与恒等映射捷径
  - 归一化与残差共同改善深度可训练性
- 绑定来源 ID：he-2015-prelu、he-2016-resnet

### 5. 输出层、损失函数与概率校准（`fnd.dl.neural.loss-output`）
- 文件：`src/content/handbook/foundations/dl/neural/loss-output.md`
- order：5
- 摘要：输出层把隐藏表示映射为预测，损失函数定义优化目标。本单元比较回归与分类输出层、softmax 与 log-sum-exp 的数值稳定、交叉熵与最大似然的关系、MSE 与概率假设、类别不平衡下的重加权，以及 logits 校准与温度缩放。
- 必须覆盖的要点：
  - 回归/分类输出层与激活选择
  - softmax、log-sum-exp 与数值稳定性
  - 交叉熵、最大似然与前向梯度 p−y
  - MSE、Huber 与不同噪声假设
  - 类别不平衡、标签平滑、focal loss 与校准
- 绑定来源 ID：goodfellow-dl、bishop-dl、d2l

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `rumelhart-1986` · paper · 1986 · Learning representations by back-propagating errors — David E. Rumelhart, Geoffrey E. Hinton, Ronald J. Williams；同行评议；反向传播的经典论文 https://www.nature.com/articles/323533a0
- `goodfellow-dl` · book · 2016 · Deep Learning — Ian Goodfellow, Yoshua Bengio, Aaron Courville；教材；深度学习数学基础、反向传播与生成模型 https://www.deeplearningbook.org/
- `he-2016-resnet` · paper · 2016 · Deep Residual Learning for Image Recognition — Kaiming He et al.；同行评议；残差网络与百层训练 https://arxiv.org/abs/1512.03385

单元绑定来源：
- `baydin-2018-autodiff` · paper · 2018 · Automatic differentiation in machine learning: a survey — Atılım Güneş Baydin et al.；同行评议综述；前向/反向模式自动微分 https://arxiv.org/abs/1502.05767
- `bishop-dl` · book · 2024 · Deep Learning: Foundations and Concepts — Christopher M. Bishop, Hugh Bishop；教材；面向现代深度学习的概率与架构基础 https://www.bishopbook.com/
- `d2l` · book · 2023 · Dive into Deep Learning — Aston Zhang, Zachary C. Lipton, Mu Li, Alex J. Smola；教材；深度学习实现与可运行代码 https://d2l.ai/
- `goodfellow-dl` · book · 2016 · Deep Learning — Ian Goodfellow, Yoshua Bengio, Aaron Courville；教材；深度学习数学基础、反向传播与生成模型 https://www.deeplearningbook.org/
- `he-2015-prelu` · paper · 2015 · Delving Deep into Rectifiers: Surpassing Human-Level Performance on ImageNet Classification — Kaiming He, Xiangyu Zhang, Shaoqing Ren, Jian Sun；同行评议；PReLU 与 He 初始化 https://arxiv.org/abs/1502.01852
- `he-2016-resnet` · paper · 2016 · Deep Residual Learning for Image Recognition — Kaiming He et al.；同行评议；残差网络与百层训练 https://arxiv.org/abs/1512.03385
- `hendrycks-2016` · paper · 2016 · Gaussian Error Linear Units (GELUs) — Dan Hendrycks, Kevin Gimpel；预印本；GELU 激活函数 https://arxiv.org/abs/1606.08415
- `mit6s191` · course · 2025 · MIT 6.S191: Introduction to Deep Learning — MIT；课程；神经网络、CNN/RNN 与生成模型导论 https://introtodeeplearning.com/
- `rumelhart-1986` · paper · 1986 · Learning representations by back-propagating errors — David E. Rumelhart, Geoffrey E. Hinton, Ronald J. Williams；同行评议；反向传播的经典论文 https://www.nature.com/articles/323533a0

## 技术演进上下文

- 阶段「问题背景」：感知机以可学习权重实现线性分类，但 Minsky 等人的 XOR 分析暴露单层局限。研究者转向多层非线性网络与生理启发模型，需要解决如何为隐藏层分配信用的问题。（局限：单层模型表达能力有限，多层网络缺少有效的学习算法。）
- 阶段「理论基础」：反向传播用链式法则高效计算全部参数梯度，万能逼近定理说明足够宽的网络可逼近连续函数。梯度下降、激活函数与损失函数的设计由此获得数学基础。（局限：理论只保证存在性与局部收敛，深层非凸网络的优化仍无保证。）
- 阶段「早期方法」：卷积网络 LeNet 在图像识别上展示权值共享的优势，随后 AlexNet 借助 ReLU、Dropout、GPU 与 ImageNet 数据取得突破。RNN/LSTM 则成为序列建模的主力。（局限：模型规模受限，梯度消失/爆炸与过拟合使深层网络难以训练。）
- 阶段「核心瓶颈」：层数加深后，连乘 Jacobian 导致梯度消失或爆炸，初始化与激活敏感；批统计漂移和优化不稳定限制学习率与深度。简单堆叠网络并不能自动带来性能提升。（局限：深层网络的可训练性成为主要瓶颈，而非单纯表达能力。）
- 阶段「技术突破」：ReLU、Xavier/He 初始化、BatchNorm/LayerNorm、残差连接与 Adam 等优化器协同工作，使上百层网络稳定训练。残差提供恒等梯度通路，GPU 与混合精度进一步放大规模。（局限：归一化、残差与优化器引入额外超参数和训练/推理不一致问题。）
- 阶段「当前主流」：Transformer 块配合大规模预训练成为基座，PyTorch 自动微分、混合精度与分布式训练形成工程标准，残差、RMSNorm 与注意力成为默认组件。（局限：规模带来成本与稳定性挑战，训练细节与数据配比难以复现。）
- 阶段「开放问题」：开放问题包括：深度网络优化的隐式偏置如何决定泛化？残差/归一化的可训练性机制能否被严格刻画？生成模型如何兼顾似然质量、多样性与采样效率？（局限：这些问题需要可解释的中间指标与跨架构受控实验，目前仍以经验结论为主。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：核心阶段 · 预训练目标与数学基础
- 大模型数据工程师（`data`）：先修知识
- 大模型后训练工程师（`posttraining`）：先修知识
- 强化学习工程师（`rl`）：先修知识
- 大模型算法研究员（`researcher`）：先修知识
- 多模态算法工程师（`multimodal`）：核心阶段 · 视觉表示与跨模态对齐
- AI Infra 工程师（`ai-infra`）：先修知识
- 推理优化工程师（`inference`）：核心阶段 · Transformer 推理与硬件基础
- RAG 与搜索算法工程师（`rag-search`）：先修知识
- LLM 应用工程师（`llm-app`）：先修知识
- Agent 应用工程师（`agent-app`）：先修知识
- Agent Harness 工程师（`agent-harness`）：先修知识
- Agent Infra 工程师（`agent-infra`）：先修知识
- AI 评估与安全工程师（`eval-safety`）：先修知识
- 对齐与可解释性研究员（`alignment-research`）：先修知识
- 具身智能算法工程师（`embodied`）：核心阶段 · 感知、表征与交互基础
- 数学与 AI 基础理论（`foundations`）：核心阶段 · 深度学习、生成建模与理论

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。

# 写作简报 · 深度学习训练实践

- 主题 ID：`fnd.dl.training`
- 所属方向：`fnd.dl` · 深度学习基础
- 主题页文件：`src/content/handbook/foundations/dl/training.md`
- 单元目录：`src/content/handbook/foundations/dl/training/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.dl.neural, fnd.ml.optimization
- 相关主题：sys.train.efficiency, core.pretrain.optim, fnd.eng.python
- 方向调研笔记：`docs/theory/research/fnd.dl.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

训练实践把理论落到数据、超参数与调试流程：学习率调度、批大小、混合精度、梯度裁剪、监控与复现共同决定能否扩展。本主题覆盖小批量过拟合调试、学习率与批大小缩放、数值稳定性、常见故障模式与成本权衡。

## 本模块知识单元（按顺序写独立文件）

### 1. 训练循环、过拟合小批量与调试（`fnd.dl.training.loop-debug`）
- 文件：`src/content/handbook/foundations/dl/training/loop-debug.md`
- order：1
- 摘要：可靠的训练从可证伪的小实验开始：先在极少样本上过拟合，确认模型与损失实现无误，再逐步加数据与规模。监控损失、梯度范数与验证指标可快速定位数据、优化或实现问题。
- 必须覆盖的要点：
  - 小批量过拟合作为实现正确性的单位测试
  - 损失曲线、学习率与梯度范数诊断
  - 随机种子、确定性选项与基线对照
  - 一次只改一个因素的消融顺序
- 绑定来源 ID：karpathy-recipe

### 2. 学习率、预热与调度（`fnd.dl.training.lr-warmup`）
- 文件：`src/content/handbook/foundations/dl/training/lr-warmup.md`
- order：2
- 摘要：学习率是最敏感的超参数：过大导致发散，过小导致停滞。大 batch 训练需要线性缩放学习率并配合 warmup 稳定早期，余弦退火、阶梯衰减与热重启在训练后期降低噪声。
- 必须覆盖的要点：
  - 学习率过大/过小的损失曲线特征
  - 线性缩放作为经验规则、临界批大小与失效条件
  - warmup、余弦退火、WSD 与阶梯衰减
  - AdamW 下学习率与权重衰减的解耦设置
  - μP/超参迁移与不同规模训练的适配
- 绑定来源 ID：goyal-2017-largebatch、loshchilov-2017-sgdr

### 3. 混合精度、梯度裁剪与数值稳定性（`fnd.dl.training.numeric-stability`）
- 文件：`src/content/handbook/foundations/dl/training/numeric-stability.md`
- order：3
- 摘要：FP16/BF16 降低显存与提升吞吐，但动态范围问题需要损失缩放与主权重。梯度裁剪防止梯度爆炸，loss spike 需要跳过步、回滚检查点与优化器状态管理。
- 必须覆盖的要点：
  - FP16 动态损失缩放与 BF16 的指数范围
  - 全局范数梯度裁剪与阈值选择
  - loss spike 的诊断、跳过与回滚
  - 优化器状态、EMA 与混合精度权重副本
- 绑定来源 ID：pytorch-amp、cs336

### 4. 批大小、数据管道与常见故障（`fnd.dl.training.batch-data-faults`）
- 文件：`src/content/handbook/foundations/dl/training/batch-data-faults.md`
- order：4
- 摘要：批大小影响梯度噪声、学习率与硬件利用率；数据加载瓶颈会让 GPU 空转。过拟合、欠拟合、标签噪声、分布漂移各有不同诊断信号，需用对照实验区分。
- 必须覆盖的要点：
  - 全局 batch、梯度累积与学习率的关系
  - DataLoader 并行、预取与 I/O 瓶颈
  - 过拟合/欠拟合/标签错误/数值故障的区分
  - 吞吐、MFU 与训练成本的基本核算
- 绑定来源 ID：karpathy-recipe、d2l

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `karpathy-recipe` · blog · 2019 · A Recipe for Training Neural Networks — Andrej Karpathy；工程博客（一手）；调试流程与过拟合小批量 https://karpathy.github.io/2019/04/25/recipe/
- `goyal-2017-largebatch` · paper · 2017 · Accurate, Large Minibatch SGD: Training ImageNet in 1 Hour — Priya Goyal et al.；预印本；线性学习率缩放与 warmup https://arxiv.org/abs/1706.02677
- `loshchilov-2017-sgdr` · paper · 2017 · SGDR: Stochastic Gradient Descent with Warm Restarts — Ilya Loshchilov, Frank Hutter；同行评议；带热重启的余弦学习率 https://arxiv.org/abs/1608.03983

单元绑定来源：
- `cs336` · course · 2025 · CS336: Language Modeling from Scratch — Stanford CS336 Teaching Team；课程（一手）；覆盖分词、Transformer、缩放律、数据与评测的实现型课程 https://cs336.stanford.edu/
- `d2l` · book · 2023 · Dive into Deep Learning — Aston Zhang, Zachary C. Lipton, Mu Li, Alex J. Smola；教材；深度学习实现与可运行代码 https://d2l.ai/
- `goyal-2017-largebatch` · paper · 2017 · Accurate, Large Minibatch SGD: Training ImageNet in 1 Hour — Priya Goyal et al.；预印本；线性学习率缩放与 warmup https://arxiv.org/abs/1706.02677
- `karpathy-recipe` · blog · 2019 · A Recipe for Training Neural Networks — Andrej Karpathy；工程博客（一手）；调试流程与过拟合小批量 https://karpathy.github.io/2019/04/25/recipe/
- `loshchilov-2017-sgdr` · paper · 2017 · SGDR: Stochastic Gradient Descent with Warm Restarts — Ilya Loshchilov, Frank Hutter；同行评议；带热重启的余弦学习率 https://arxiv.org/abs/1608.03983
- `pytorch-amp` · docs · 2025 · Automatic Mixed Precision (AMP) Documentation — PyTorch Team；官方文档；autocast 与 GradScaler 的数值策略 https://pytorch.org/docs/stable/amp.html

## 技术演进上下文

- 阶段「早期方法」：卷积网络 LeNet 在图像识别上展示权值共享的优势，随后 AlexNet 借助 ReLU、Dropout、GPU 与 ImageNet 数据取得突破。RNN/LSTM 则成为序列建模的主力。（局限：模型规模受限，梯度消失/爆炸与过拟合使深层网络难以训练。）
- 阶段「核心瓶颈」：层数加深后，连乘 Jacobian 导致梯度消失或爆炸，初始化与激活敏感；批统计漂移和优化不稳定限制学习率与深度。简单堆叠网络并不能自动带来性能提升。（局限：深层网络的可训练性成为主要瓶颈，而非单纯表达能力。）
- 阶段「当前主流」：Transformer 块配合大规模预训练成为基座，PyTorch 自动微分、混合精度与分布式训练形成工程标准，残差、RMSNorm 与注意力成为默认组件。（局限：规模带来成本与稳定性挑战，训练细节与数据配比难以复现。）
- 阶段「前沿探索」：缩放律指导参数/数据/计算分配，长上下文、MoE、蒸馏与编译优化成为热点；扩散、score SDE 与流匹配在生成中崛起，图神经网络与几何深度学习拓展非欧结构；NTK、特征学习、双下降与 grokking 推动深度学习理论。（局限：缩放律适用边界、架构可替换性与训练稳定性仍存争议。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：先修知识
- 大模型数据工程师（`data`）：先修知识
- 大模型后训练工程师（`posttraining`）：核心阶段 · 指令微调与参数高效训练
- 强化学习工程师（`rl`）：核心阶段 · 深度 RL 与策略优化家族
- AI Infra 工程师（`ai-infra`）：先修知识
- Agent Infra 工程师（`agent-infra`）：先修知识
- 数学与 AI 基础理论（`foundations`）：核心阶段 · 深度学习、生成建模与理论

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。

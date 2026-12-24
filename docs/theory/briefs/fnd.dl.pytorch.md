# 写作简报 · PyTorch 与自动微分

- 主题 ID：`fnd.dl.pytorch`
- 所属方向：`fnd.dl` · 深度学习基础
- 主题页文件：`src/content/handbook/foundations/dl/pytorch.md`
- 单元目录：`src/content/handbook/foundations/dl/pytorch/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.dl.neural, fnd.math.linear
- 相关主题：sys.hw.kernels, sys.hw.compilers, fnd.eng.python
- 方向调研笔记：`docs/theory/research/fnd.dl.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

PyTorch 用动态计算图与张量上的自动微分把模型描述变成可执行程序。本主题覆盖张量与设备、autograd 机制、模块与优化器、混合精度、数据加载、`torch.compile` 与最小 GPT 实现，并对比前向/反向模式微分与静态图框架。

## 本模块知识单元（按顺序写独立文件）

### 1. 张量、广播与设备管理（`fnd.dl.pytorch.tensors`）
- 文件：`src/content/handbook/foundations/dl/pytorch/tensors.md`
- order：1
- 摘要：张量是带形状、步长与设备信息的多维数组，视图与原地操作共享存储。理解广播规则、内存布局与 CPU/GPU 拷贝，是避免静默错误和性能瓶颈的前提。
- 必须覆盖的要点：
  - 形状、步长、存储偏移与视图/拷贝
  - 广播规则与维度对齐的常见错误
  - CPU/GPU/固定内存异步拷贝
  - 原地操作对 autograd 版本计数的影响
- 绑定来源 ID：pytorch-tutorial、numpy-docs

### 2. 计算图、梯度记录与反向模式微分（`fnd.dl.pytorch.autograd`）
- 文件：`src/content/handbook/foundations/dl/pytorch/autograd.md`
- order：2
- 摘要：PyTorch 在前向时动态记录运算得到计算图，backward 时按拓扑逆序累积梯度。反向模式对多输入单输出高效，适合神经网络；前向模式更适合少输入多输出。
- 必须覆盖的要点：
  - requires_grad、叶子张量与 grad 累积
  - 动态图构建与 backward 的拓扑顺序
  - detach/no_grad 与推理模式
  - 前向模式与反向模式自动微分的复杂度对比
- 绑定来源 ID：pytorch-autograd、baydin-2018-autodiff

### 3. nn.Module、损失与优化器（`fnd.dl.pytorch.modules-optim`）
- 文件：`src/content/handbook/foundations/dl/pytorch/modules-optim.md`
- order：3
- 摘要：nn.Module 管理参数注册、子模块与前向逻辑，state_dict 用于检查点。优化器持有参数引用与状态，训练循环需正确清零梯度、切换 train/eval 模式并保存恢复。
- 必须覆盖的要点：
  - Module 参数注册、缓冲区与 state_dict
  - 优化器 zero_grad/step 与参数组
  - train()/eval() 对 Dropout/BN 的影响
  - 检查点、随机状态与断点续训
- 绑定来源 ID：pytorch-tutorial、paszke-2019-pytorch

### 4. 混合精度、数据加载与 torch.compile（`fnd.dl.pytorch.amp-data-compile`）
- 文件：`src/content/handbook/foundations/dl/pytorch/amp-data-compile.md`
- order：4
- 摘要：AMP 用 autocast 选低精度算子，主权重保持 FP32；DataLoader 负责批处理与多进程；torch.compile 以图捕获减少 Python 开销并融合算子。
- 必须覆盖的要点：
  - autocast/GradScaler 与算子回退
  - DataLoader 的 worker、pin_memory 与预取
  - torch.compile 的图断点与动态形状
  - profiler 定位 kernel/内存/Python 开销
- 绑定来源 ID：pytorch-amp、pytorch-compile

### 5. 从最小实现理解训练到生成（`fnd.dl.pytorch.minimal-gpt`）
- 文件：`src/content/handbook/foundations/dl/pytorch/minimal-gpt.md`
- order：5
- 摘要：阅读最小 GPT 实现可以打通张量、因果掩码、注意力、损失与采样。这类项目去掉了框架封装，把注意力块的矩阵形状与 KV 缓存、温度采样等机制暴露出来。
- 必须覆盖的要点：
  - 从 token 索引到嵌入与位置编码
  - 因果掩码、softmax 注意力与残差结构
  - 交叉熵损失、梯度累积与 AdamW
  - 自回归采样中的温度/top-k 与 KV 缓存
- 绑定来源 ID：karpathy-nanogpt、cs336

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `pytorch-autograd` · docs · 2025 · PyTorch Autograd Documentation — PyTorch Team；官方文档；动态图、requires_grad 与 backward 机制 https://pytorch.org/docs/stable/autograd.html
- `paszke-2019-pytorch` · paper · 2019 · PyTorch: An Imperative Style, High-Performance Deep Learning Library — Adam Paszke et al.；同行评议；PyTorch 设计与动态图实现 https://arxiv.org/abs/1912.01703
- `baydin-2018-autodiff` · paper · 2018 · Automatic differentiation in machine learning: a survey — Atılım Güneş Baydin et al.；同行评议综述；前向/反向模式自动微分 https://arxiv.org/abs/1502.05767

单元绑定来源：
- `baydin-2018-autodiff` · paper · 2018 · Automatic differentiation in machine learning: a survey — Atılım Güneş Baydin et al.；同行评议综述；前向/反向模式自动微分 https://arxiv.org/abs/1502.05767
- `cs336` · course · 2025 · CS336: Language Modeling from Scratch — Stanford CS336 Teaching Team；课程（一手）；覆盖分词、Transformer、缩放律、数据与评测的实现型课程 https://cs336.stanford.edu/
- `karpathy-nanogpt` · project · 2023 · nanoGPT — Andrej Karpathy；开源项目；最小可读的 GPT 训练实现 https://github.com/karpathy/nanoGPT
- `numpy-docs` · docs · 2025 · NumPy Documentation — NumPy Developers；官方文档；ndarray、广播、向量化与线性代数 https://numpy.org/doc/stable/
- `paszke-2019-pytorch` · paper · 2019 · PyTorch: An Imperative Style, High-Performance Deep Learning Library — Adam Paszke et al.；同行评议；PyTorch 设计与动态图实现 https://arxiv.org/abs/1912.01703
- `pytorch-amp` · docs · 2025 · Automatic Mixed Precision (AMP) Documentation — PyTorch Team；官方文档；autocast 与 GradScaler 的数值策略 https://pytorch.org/docs/stable/amp.html
- `pytorch-autograd` · docs · 2025 · PyTorch Autograd Documentation — PyTorch Team；官方文档；动态图、requires_grad 与 backward 机制 https://pytorch.org/docs/stable/autograd.html
- `pytorch-compile` · docs · 2025 · torch.compile Documentation — PyTorch Team；官方文档；图捕获、后端与编译优化 https://pytorch.org/docs/stable/torch.compiler.html
- `pytorch-tutorial` · docs · 2025 · Learn the Basics: PyTorch Tutorials — PyTorch Team；官方教程；张量、数据集、模型与优化步骤 https://pytorch.org/tutorials/beginner/basics/intro.html

## 技术演进上下文

- 阶段「当前主流」：Transformer 块配合大规模预训练成为基座，PyTorch 自动微分、混合精度与分布式训练形成工程标准，残差、RMSNorm 与注意力成为默认组件。（局限：规模带来成本与稳定性挑战，训练细节与数据配比难以复现。）
- 阶段「前沿探索」：缩放律指导参数/数据/计算分配，长上下文、MoE、蒸馏与编译优化成为热点；扩散、score SDE 与流匹配在生成中崛起，图神经网络与几何深度学习拓展非欧结构；NTK、特征学习、双下降与 grokking 推动深度学习理论。（局限：缩放律适用边界、架构可替换性与训练稳定性仍存争议。）

## 岗位路径出现位置

- 大模型后训练工程师（`posttraining`）：核心阶段 · 指令微调与参数高效训练
- AI Infra 工程师（`ai-infra`）：核心阶段 · 算子、编译与存储
- 推理优化工程师（`inference`）：进阶 · 编译、量化与显存
- 数学与 AI 基础理论（`foundations`）：核心阶段 · 深度学习、生成建模与理论

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。

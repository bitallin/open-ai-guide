# 写作简报 · 扩散模型与流匹配

- 主题 ID：`fnd.dl.diffusion`
- 所属方向：`fnd.dl` · 深度学习基础
- 主题页文件：`src/content/handbook/foundations/dl/diffusion.md`
- 单元目录：`src/content/handbook/foundations/dl/diffusion/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.dl.generative, fnd.math.probability
- 相关主题：fnd.math.information, fnd.ml.bayes, core.mm.generation, core.arch.attention
- 方向调研笔记：`docs/theory/research/fnd.dl.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

扩散模型定义前向加噪的马尔可夫链并学习逆向去噪；从变分下界与去噪分数匹配出发，可统一到连续时间 SDE/ODE 与流匹配。本主题覆盖前向过程、训练目标、采样器与加速、条件生成与 guidance，以及概率流与流匹配，讨论似然、采样质量与理论联系。

## 本模块知识单元（按顺序写独立文件）

### 1. 前向扩散、变分下界与闭式高斯转移（`fnd.dl.diffusion.forward`）
- 文件：`src/content/handbook/foundations/dl/diffusion/forward.md`
- order：1
- 摘要：前向过程逐步向数据加入高斯噪声，任意时刻边缘有闭式表达；逆向过程用神经网络参数化高斯转移，变分下界可分解为逐时刻 KL 与重建项。DDPM 原始 ELBO 的每一项含时间权重，去掉权重后的简化目标才是等权噪声 MSE。
- 必须覆盖的要点：
  - 前向马尔可夫链、β_t 调度与闭式边缘 q(x_t|x_0)
  - 逆过程参数化与变分下界分解
  - 原始加权 ELBO 与简化等权噪声 MSE 的区别
  - 噪声预测、x_0 预测与信噪比参数化
  - 连续时间极限、最初与 VAE 层次隐变量的关系
- 绑定来源 ID：sohl-dickstein-2015、ddpm-2020、dhariwal-2021-diffusion

### 2. 去噪分数匹配、Score SDE 与概率流 ODE（`fnd.dl.diffusion.score`）
- 文件：`src/content/handbook/foundations/dl/diffusion/score.md`
- order：2
- 摘要：扩散模型可视为学习数据对数密度的梯度（score）。去噪分数匹配避免显式计算配分函数，噪声预测与 score 通过信噪比对应；连续时间下前向 SDE 的逆向 SDE 由 score 驱动，概率流 ODE 给出确定性采样，并与 DDPM 噪声预测建立等价关系。
- 必须覆盖的要点：
  - score 函数 ∇_x log p_t(x) 与退火 Langevin
  - 去噪分数匹配与去噪自编码器
  - 噪声预测参数化与 score 的对应
  - score SDE、Fokker–Planck 与逆向 SDE
  - 概率流 ODE 与确定性采样
- 绑定来源 ID：song-2019-ncsn、song-2021-sde、vincent-2011-denoising、ddpm-2020

### 3. 采样器、DDIM、高阶求解器与蒸馏加速（`fnd.dl.diffusion.sampling`）
- 文件：`src/content/handbook/foundations/dl/diffusion/sampling.md`
- order：3
- 摘要：从 DDPM 的数百步祖先采样到 DDIM 的确定性非马尔可夫采样，再到高阶 ODE 求解器、EDM 参数化、一致性模型与渐进蒸馏，采样加速在步数、质量与多样性之间取舍。误差分析需区分离散化误差与分数估计误差。
- 必须覆盖的要点：
  - 祖先采样与 DDPM 离散反向过程
  - DDIM 非马尔可夫族与确定性采样
  - 高阶 ODE 求解器、DPM-Solver 与 EDM 参数化
  - 渐进蒸馏、一致性模型与少步生成
  - 采样步数、FID/似然、多样性与误差来源
- 绑定来源 ID：ddpm-2020、song-2021-ddim、karras-2022-edm、song-2023-consistency、salimans-2022-progressive-distill

### 4. 条件生成、分类器 Guidance 与 CFG（`fnd.dl.diffusion.guidance`）
- 文件：`src/content/handbook/foundations/dl/diffusion/guidance.md`
- order：4
- 摘要：条件生成通过分类器 guidance、classifier-free guidance 或交叉注意力注入条件；CFG 在条件与无条件噪声预测之间插值，以牺牲多样性换取条件一致性。本单元推导 guidance 的 score 解释、训练目标与条件 dropout，并讨论 guidance scale 的权衡。
- 必须覆盖的要点：
  - 条件扩散与 score 的 Bayes 分解
  - 分类器 guidance 的梯度修正
  - classifier-free guidance 与条件 dropout
  - 交叉注意力与条件注入架构
  - guidance scale、多样性-保真度权衡与评估
- 绑定来源 ID：cfg-2022、dhariwal-2021-diffusion、ddpm-2020

### 5. 流匹配、Rectified Flow 与概率路径（`fnd.dl.diffusion.flow`）
- 文件：`src/content/handbook/foundations/dl/diffusion/flow.md`
- order：5
- 摘要：流匹配直接回归沿概率路径的速度场，把噪声分布沿连续时间 ODE 传输到数据分布；条件流匹配、rectified flow 与随机插值给出不同路径设计，直线化可减少采样步数。与扩散的联系在于共享概率路径与 score/速度场对偶，区别在于目标与采样几何。
- 必须覆盖的要点：
  - 连续流、速度场与连续性方程
  - 条件流匹配与边际流匹配目标
  - 概率路径、最优传输耦合与直线化
  - Rectified Flow、随机插值与蒸馏
  - 与扩散/score 的对偶、训练稳定性与采样效率
- 绑定来源 ID：flowmatching-2022、rectifiedflow-2022、flow-matching-guide-2024、unified-diffusion-view-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `ddpm-2020` · paper · 2020 · Denoising Diffusion Probabilistic Models — Ho et al.；同行评议；扩散模型现代形式与简化噪声预测目标 https://arxiv.org/abs/2006.11239
- `song-2021-sde` · paper · 2020 · Score-Based Generative Modeling through Stochastic Differential Equations — Yang Song, Jascha Sohl-Dickstein, Diederik P. Kingma et al.；score-based 生成建模的连续时间 SDE 框架 https://arxiv.org/abs/2011.13456v2
- `flowmatching-2022` · paper · 2022 · Flow Matching for Generative Modeling — Lipman et al.；同行评议；基于连续流的生成建模范式 https://arxiv.org/abs/2210.02747
- `mirafzali-2026-diffusion-survey` · paper · 2026 · Geometry and Stochastic Analysis of Flow and Diffusion Models: A Survey — Ehsan Mirafzali, Razvan Marinescu；2026 预印本综述；流模型与扩散模型的几何与随机分析 https://arxiv.org/abs/2611.12107v1

单元绑定来源：
- `cfg-2022` · paper · 2022 · Classifier-Free Diffusion Guidance — Ho & Salimans；研讨会论文；无分类器引导的联合条件/无条件训练 https://arxiv.org/abs/2207.12598
- `ddpm-2020` · paper · 2020 · Denoising Diffusion Probabilistic Models — Ho et al.；同行评议；扩散模型现代形式与简化噪声预测目标 https://arxiv.org/abs/2006.11239
- `dhariwal-2021-diffusion` · paper · 2021 · Diffusion Models Beat GANs on Image Synthesis — Prafulla Dhariwal, Alex Nichol；改进扩散概率模型；扩散在图像合成上超越 GAN https://arxiv.org/abs/2105.05233v4
- `flow-matching-guide-2024` · paper · 2024 · Flow Matching Guide and Code — Yaron Lipman, Marton Havasi, Peter Holderrieth, Neta Shaul et al.；预印本技术指南；流匹配统一推导、条件流匹配与代码；引用：fnd.dl.diffusion.guidance-flow https://arxiv.org/abs/2412.06264
- `flowmatching-2022` · paper · 2022 · Flow Matching for Generative Modeling — Lipman et al.；同行评议；基于连续流的生成建模范式 https://arxiv.org/abs/2210.02747
- `karras-2022-edm` · paper · 2022 · Elucidating the Design Space of Diffusion-Based Generative Models — Tero Karras, Miika Aittala, Timo Aila et al.；EDM：扩散模型设计空间与采样器统一分析 https://arxiv.org/abs/2206.00364v2
- `rectifiedflow-2022` · paper · 2022 · Flow Straight and Fast: Learning to Generate and Transfer Data with Rectified Flow — Liu et al.；同行评议；拉直概率流 ODE 以少步生成 https://arxiv.org/abs/2209.03003
- `salimans-2022-progressive-distill` · paper · 2022 · Progressive Distillation for Fast Sampling of Diffusion Models — Tim Salimans, Jonathan Ho；渐进蒸馏：减少扩散采样步数 https://arxiv.org/abs/2202.00512v2
- `sohl-dickstein-2015` · paper · 2015 · Deep Unsupervised Learning using Nonequilibrium Thermodynamics — Jascha Sohl-Dickstein, Eric A. Weiss, Niru Maheswaranathan et al.；扩散概率模型原始论文；非平衡热力学视角 https://arxiv.org/abs/1503.03585v8
- `song-2019-ncsn` · paper · 2019 · Generative Modeling by Estimating Gradients of the Data Distribution — Yang Song, Stefano Ermon；去噪分数匹配与退火 Langevin 采样 https://arxiv.org/abs/1907.05600v3
- `song-2021-ddim` · paper · 2020 · Denoising Diffusion Implicit Models — Jiaming Song, Chenlin Meng, Stefano Ermon；DDIM：非马尔可夫确定性采样与加速 https://arxiv.org/abs/2010.02502v4
- `song-2021-sde` · paper · 2020 · Score-Based Generative Modeling through Stochastic Differential Equations — Yang Song, Jascha Sohl-Dickstein, Diederik P. Kingma et al.；score-based 生成建模的连续时间 SDE 框架 https://arxiv.org/abs/2011.13456v2
- `song-2023-consistency` · paper · 2023 · Consistency Models — Yang Song, Prafulla Dhariwal, Mark Chen et al.；一致性模型：单步/少步生成 https://arxiv.org/abs/2303.01469v2
- `unified-diffusion-view-2026` · paper · 2026 · A Unified Measure-Theoretic View of Diffusion, Score-Based, and Flow Matching Generative Models — Aditya Ranganath, Mukesh Singhal；2026 预印本；扩散、score 与流匹配的测度论统一视角 https://arxiv.org/abs/2605.06829v1
- `vincent-2011-denoising` · paper · 2011 · Software for Generation of Classes of Test Functions with Known Local and Global Minima for Global Optimization — Marco Gaviano, Dmitri E. Kvasov, Daniela Lera et al.；去噪自编码器与 score matching 的联系 https://arxiv.org/abs/1103.2695v1

## 技术演进上下文

- 阶段「方法分化」：架构沿归纳偏置分化：CNN 强调局部平移，RNN/LSTM 强调时序递推，GNN 强调置换等变与消息传递，注意力与 Transformer 强调全局依赖；生成模型分化为自回归、VAE、GAN、归一化流、能量模型与扩散路线。（局限：不同架构在并行性、数据需求与长程依赖上各有短板，难以简单比较。）
- 阶段「前沿探索」：缩放律指导参数/数据/计算分配，长上下文、MoE、蒸馏与编译优化成为热点；扩散、score SDE 与流匹配在生成中崛起，图神经网络与几何深度学习拓展非欧结构；NTK、特征学习、双下降与 grokking 推动深度学习理论。（局限：缩放律适用边界、架构可替换性与训练稳定性仍存争议。）
- 阶段「开放问题」：开放问题包括：深度网络优化的隐式偏置如何决定泛化？残差/归一化的可训练性机制能否被严格刻画？生成模型如何兼顾似然质量、多样性与采样效率？（局限：这些问题需要可解释的中间指标与跨架构受控实验，目前仍以经验结论为主。）

## 岗位路径出现位置

- 数学与 AI 基础理论（`foundations`）：核心阶段 · 深度学习、生成建模与理论

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。

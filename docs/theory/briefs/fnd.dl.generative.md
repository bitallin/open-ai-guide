# 写作简报 · 生成模型基础

- 主题 ID：`fnd.dl.generative`
- 所属方向：`fnd.dl` · 深度学习基础
- 主题页文件：`src/content/handbook/foundations/dl/generative.md`
- 单元目录：`src/content/handbook/foundations/dl/generative/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.math.probability, fnd.dl.neural
- 相关主题：core.mm.generation, fnd.ml.representation
- 方向调研笔记：`docs/theory/research/fnd.dl.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

生成模型学习数据分布以便采样、密度估计与表征。本主题覆盖自回归分解、隐变量模型（VAE）、生成对抗网络（GAN）、归一化流与能量模型五条路线，比较似然、对抗、可逆变换与能量的优劣、训练稳定性与评估困难；扩散与流匹配的详细理论见“扩散模型与流匹配”主题。

## 本模块知识单元（按顺序写独立文件）

### 1. 自回归分解与似然建模（`fnd.dl.generative.autoregressive`）
- 文件：`src/content/handbook/foundations/dl/generative/autoregressive.md`
- order：1
- 摘要：自回归模型用链式法则把联合概率分解为逐项条件概率，训练为逐 token 最大似然，采样则逐项生成。它带来精确似然但受限于顺序采样与长序列误差累积。
- 必须覆盖的要点：
  - 链式分解 p(x)=∏p(x_t|x_<t)
  - 教师强制训练与时间步并行化
  - 自回归采样的顺序性与误差累积
  - WaveNet 等离散序列生成例子；连续波形需量化或密度建模
- 绑定来源 ID：oord-2016-wavenet、bishop-dl

### 2. 隐变量模型与变分自编码器（`fnd.dl.generative.vae-elbo`）
- 文件：`src/content/handbook/foundations/dl/generative/vae-elbo.md`
- order：2
- 摘要：VAE 引入连续隐变量，用变分分布近似不可解的后验，最大化证据下界（ELBO=重建项−KL）。重参数化技巧使采样可导，ELBO 在重建质量与后验 KL 之间权衡；一般变分推断算法见 fnd.ml.bayes.vi。
- 必须覆盖的要点：
  - 边际似然不可解与变分近似
  - ELBO=重建项−KL(q||p) 的推导结构
  - 重参数化技巧与低方差梯度估计
  - 后验坍塌、β-VAE 与先验/后验权衡
- 绑定来源 ID：kingma-2014-vae、murphy-pml2

### 3. 生成对抗网络与极小极大博弈（`fnd.dl.generative.gan-game`）
- 文件：`src/content/handbook/foundations/dl/generative/gan-game.md`
- order：3
- 摘要：GAN 让生成器与判别器互相对抗，理想均衡时生成分布等于数据分布。它避免显式似然计算、样本锐利，但训练是动态博弈，存在模式坍塌与不稳定。
- 必须覆盖的要点：
  - min-max 目标与最优判别器的形式
  - 最优判别器下目标等价于 JS 散度
  - 模式坍塌、梯度消失与非饱和损失
  - FID/inception score 等评估的代偿与缺陷
- 绑定来源 ID：goodfellow-2014-gan、murphy-pml2

### 4. 归一化流、可逆变换与变量替换（`fnd.dl.generative.flows`）
- 文件：`src/content/handbook/foundations/dl/generative/flows.md`
- order：4
- 摘要：归一化流用可逆变换把简单分布映射为复杂分布，借变量替换公式得到精确似然；耦合层、自回归流与连续流在可逆性、雅可比计算与表达能力间权衡，是理解生成建模、变分推断与扩散/流匹配的重要桥梁。
- 必须覆盖的要点：
  - 变量替换公式与精确对数似然
  - 可逆耦合层（RealNVP/Glow）与雅可比计算
  - 自回归流与掩码卷积（MAF/IAF）
  - 连续归一化流与神经常微分方程
  - 可逆性约束、维度压缩与生成质量权衡
- 绑定来源 ID：rezende-2015-flows、dinh-2016-realnvp、goodfellow-dl

### 5. 能量模型、Hopfield 网络与生成建模统一视角（`fnd.dl.generative.ebm`）
- 文件：`src/content/handbook/foundations/dl/generative/ebm.md`
- order：5
- 摘要：能量模型用未归一化势函数定义概率分布，通过对比散度、分数匹配或 MCMC 采样学习；Hopfield 网络把记忆编码为能量极小点，现代连续 Hopfield 与注意力、扩散/score 模型存在深层联系，但配分函数不可解与采样慢是核心困难。
- 必须覆盖的要点：
  - 能量函数、配分函数与 Boltzmann 分布
  - 对比散度、受限 Boltzmann 机与训练困难
  - Hopfield 网络、能量极小点与记忆容量
  - 现代 Hopfield、注意力与能量视角
  - 与 score-based/diffusion 模型的统一与差异
- 绑定来源 ID：lecun-2006-ebm、hopfield-1982、hinton-2006-rbm、ramsauer-2020-hopfield、du-2019-ebm

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `goodfellow-2014-gan` · paper · 2014 · Generative Adversarial Networks — Ian J. Goodfellow et al.；同行评议；GAN 原始论文 https://arxiv.org/abs/1406.2661
- `kingma-2014-vae` · paper · 2014 · Auto-Encoding Variational Bayes — Diederik P. Kingma, Max Welling；同行评议；VAE 与重参数化技巧 https://arxiv.org/abs/1312.6114
- `ddpm-2020` · paper · 2020 · Denoising Diffusion Probabilistic Models — Ho et al.；同行评议；扩散模型现代形式与简化噪声预测目标 https://arxiv.org/abs/2006.11239

单元绑定来源：
- `bishop-dl` · book · 2024 · Deep Learning: Foundations and Concepts — Christopher M. Bishop, Hugh Bishop；教材；面向现代深度学习的概率与架构基础 https://www.bishopbook.com/
- `dinh-2016-realnvp` · paper · 2017 · Density estimation using Real NVP — Laurent Dinh, Jascha Sohl-Dickstein, Samy Bengio；RealNVP 耦合层与仿射归一化流 https://arxiv.org/abs/1605.08803v3
- `du-2019-ebm` · paper · 2019 · Implicit Generation and Generalization in Energy-Based Models — Yilun Du, Igor Mordatch；同行评议；隐式 EBM 的 MCMC 生成训练（arXiv 题名与会议题名略有差异）；引用：fnd.dl.generative.ebm https://arxiv.org/abs/1903.08689
- `goodfellow-2014-gan` · paper · 2014 · Generative Adversarial Networks — Ian J. Goodfellow et al.；同行评议；GAN 原始论文 https://arxiv.org/abs/1406.2661
- `goodfellow-dl` · book · 2016 · Deep Learning — Ian Goodfellow, Yoshua Bengio, Aaron Courville；教材；深度学习数学基础、反向传播与生成模型 https://www.deeplearningbook.org/
- `hinton-2006-rbm` · paper · 2006 · A fast learning algorithm for deep belief nets — Geoffrey E. Hinton, Simon Osindero, Yee-Whye Teh；深度信念网络与受限 Boltzmann 机 https://doi.org/10.1162/neco.2006.18.7.1527
- `hopfield-1982` · paper · 1982 · Neural networks and physical systems with emergent collective computational abilities — John J. Hopfield；同行评议；Hopfield 能量函数与吸引子；PNAS 原页自动请求 403，已用 PMC 全文页核验 200；引用：fnd.dl.generative.ebm https://pmc.ncbi.nlm.nih.gov/articles/PMC346238/
- `kingma-2014-vae` · paper · 2014 · Auto-Encoding Variational Bayes — Diederik P. Kingma, Max Welling；同行评议；VAE 与重参数化技巧 https://arxiv.org/abs/1312.6114
- `lecun-2006-ebm` · paper · 2006 · A Tutorial on Energy-Based Learning — Yann LeCun, Sumit Chopra, Raia Hadsell, Marc Ranzato, Fu Jie Huang；能量模型教程 https://yann.lecun.com/exdb/publis/pdf/lecun-06.pdf
- `murphy-pml2` · book · 2023 · Probabilistic Machine Learning: Advanced Topics — Kevin P. Murphy；教材；变分推断、扩散模型与生成建模前沿 https://probml.github.io/pml-book/book2.html
- `oord-2016-wavenet` · paper · 2016 · WaveNet: A Generative Model for Raw Audio — Aaron van den Oord et al.；预印本；raw audio 的自回归生成模型 https://arxiv.org/abs/1609.03499
- `ramsauer-2020-hopfield` · paper · 2020 · Hopfield Networks is All You Need — Hubert Ramsauer et al.；同行评议；现代 Hopfield 与 Transformer 注意力更新等价；引用：fnd.dl.generative.ebm https://arxiv.org/abs/2008.02217
- `rezende-2015-flows` · paper · 2015 · Variational Inference with Normalizing Flows — Danilo Jimenez Rezende, Shakir Mohamed；归一化流与变分推断中的可逆变换 https://arxiv.org/abs/1505.05770v6

## 技术演进上下文

- 阶段「方法分化」：架构沿归纳偏置分化：CNN 强调局部平移，RNN/LSTM 强调时序递推，GNN 强调置换等变与消息传递，注意力与 Transformer 强调全局依赖；生成模型分化为自回归、VAE、GAN、归一化流、能量模型与扩散路线。（局限：不同架构在并行性、数据需求与长程依赖上各有短板，难以简单比较。）
- 阶段「开放问题」：开放问题包括：深度网络优化的隐式偏置如何决定泛化？残差/归一化的可训练性机制能否被严格刻画？生成模型如何兼顾似然质量、多样性与采样效率？（局限：这些问题需要可解释的中间指标与跨架构受控实验，目前仍以经验结论为主。）

## 岗位路径出现位置

- 多模态算法工程师（`multimodal`）：核心阶段 · 语音、视频与生成
- 具身智能算法工程师（`embodied`）：先修知识
- 数学与 AI 基础理论（`foundations`）：核心阶段 · 深度学习、生成建模与理论

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。

# fnd.dl 深度学习基础 · 调研报告

日期：2026-12-23 · 范围：`fnd.dl` 现有 5 主题 21 单元，拟新增 `diffusion`、`theory`、`gnn` 三主题及 `sequence`、`ebm` 两个单元 · 方法：只读审查 `domains/foundations.json`、`core.json`、`sources.json` 与设计文档；文献用 `scripts/arxiv.py ids/search`、arXiv abs 页 `citation_*` 元数据、PMLR/Springer/PubMed/PMC、课程站点核验，并记录 HTTP 状态码。核验日统一为 2026-12-23。

> 核验备注：arXiv API 多次返回 429 限流，改用 `arxiv.org/abs/<id>` 页面元数据复核；PMLR、Springer、PMC、CS224W、Annotated S4 均为 200。PNAS 期刊页对自动请求返回 403，Hopfield 1982 改用 PMC 全文页（200）核验，并在备注中标注。

## 0. 结论摘要

1. 现有目录的主干正确，但有 3 个必须修正项：`neural.backprop` 把反向模式说成 Jacobian-向量积（应为向量-Jacobian 积）；`generative.diffusion-flow` 对简化损失与流匹配的表述不准确且与新主题边界冲突；`architecture.blocks-attention` 与 `core.arch.attention`/`core.arch.block` 重复，需收窄为架构谱系与归纳偏置比较。
2. `fnd.dl.diffusion`、`fnd.dl.theory`、`fnd.dl.gnn` 三个新主题均成立，4 单元粒度可用，但建议：diffusion 把 `guidance` 与 `flow` 拆开或显式分节；theory 把 `generalization` 与 `fnd.ml.learning.overparameterization` 去重；gnn 把 `attention` 改为覆盖 GraphSAGE/GAT/图表 Transformer 的 `inductive-attention`（或迁移 GraphSAGE 到消息传递单元）。
3. `sequence` 单元有价值，但必须限定为“序列架构谱系与归纳偏置”，避免与 `core.arch.efficient.ssm/hybrid`、`fnd.nlp.seq2seq` 重复。`ebm` 单元范围合理且填补生成模型第三路线，需与 `diffusion.score`、`fnd.ml.bayes.mcmc/vi` 划清推导与算法归属。
4. 建议替换 `fnd.dl.generative.diffusion-flow`：将扩散深度移到新主题后，在生成模型主题改设 `flows`（归一化流）单元，再加 `ebm`，使生成模型保持自回归、VAE、GAN、flows、EBM 五条路线。
5. 文末给出 25 条可直接加入 `sources.json` 的条目（19 条经典/基础 + 6 条 2024–2026 前沿），其中已存在 id 的文献不重复加入，仅在表格中标明复用。

## 1. 现有目录审查（5 主题 21 单元）

### 1.1 神经网络与反向传播（neural，4 单元）

- `mlp`：定义与 XOR 反例正确；万能逼近定理应强调“存在性、连续函数、紧域、宽度可能指数增长”，不等于可学习性。缺失输出层与损失函数（softmax、log-sum-exp、交叉熵、MSE、类别不平衡下的校准）这一组关键内容，建议在 `mlp` 增补 1–2 个要点，或在 `neural` 增设第 5 单元 `loss-output`。
- `activations`：sigmoid/tanh 饱和、ReLU 死亡神经元、GELU/SiLU 门控描述基本准确；“GELU/SiLU 用平滑门控改善优化表现”可补充经验性而非普适定理，并区分精确 GELU 与 tanh 近似。
- `backprop`：**术语错误**。要点“Jacobian-向量积避免显式计算完整 Jacobian”把反向模式写反：反向模式计算向量–Jacobian 积（VJP）\(J^\top v\)，前向模式才计算 Jacobian–向量积（JVP）\(Jv\)。同一错误也出现在 `fnd.math.linear.matrix-calculus` 的“Jacobian-向量积与自动微分反向模式的对应”。需同步修正。
- `init-residual`：Xavier/He 方差保持与残差路径正确；与 `fnd.dl.architecture.normalization`、`core.arch.block` 在 Pre-LN/残差缩放上有重叠，建议本单元只讲方差与梯度流，归一化放置留给 `core.arch.block`。

### 1.2 深度网络架构与归一化（architecture，4 单元）

- `conv-pooling`：卷积平移等变、池化局部不变性、感受野/尺寸公式正确；“池化的平移不变性”应限定为局部近似，全局池化才更强。可补感受野、参数量/FLOPs 估算与现代卷积骨干边界，但非必须。
- `normalization`：**过时表述**。摘要“归一化层稳定每层分布”若沿用 BatchNorm 原始论文的 internal covariate shift（ICS）解释，已受到后续工作质疑（Santurkar et al., NeurIPS 2018 指出 BN 更主要是平滑优化景观）。应改写为“稳定激活尺度、改善优化条件”，并补 GroupNorm/InstanceNorm、小批量与变长序列下 BN 失效、LayerNorm 对通道维归一化的适用条件。Pre-LN/Post-LN 放置与 `core.arch.block.norm-placement` 重复，需分工。
- `regularization`：Dropout、权重衰减、数据增强总体正确；“推理缩放”表述含混：原始 Dropout 在推理阶段乘 \(p\)，现代倒置 Dropout 在训练阶段除以保留概率、推理时不缩放。建议改写并明确在 Transformer 大模型中 Dropout 作用下降。可补 Mixup/CutMix/随机深度作为扩展。
- `blocks-attention`：**边界重叠**。ResNet 瓶颈块、Q/K/V 混合、多头、因果掩码分别与 `core.arch.block`、`core.arch.attention`、`neural.init-residual` 重复。本单元应改为“架构谱系与归纳偏置比较”：CNN 局部性/RNN 递推/Transformer 全局注意力的参数效率、并行性、数据需求与长度外推，具体注意力计算留给 `core.arch.attention`。

### 1.3 生成模型基础（generative，4 单元）

- `autoregressive`：链式分解、教师强制并行训练、顺序采样正确；“精确似然”应限定为“可处理的参数化密度分解”。WaveNet 实际对 μ-law 量化后的离散音频做自回归，不是连续波形直接建模；建议修正例子表述，并补与 LLM 自回归（`core.pretrain.objective.ar`）的边界说明。
- `vae-elbo`：ELBO 应明确写为 \(\mathbb{E}_{q(z\mid x)}[\log p(x\mid z)]-\mathrm{KL}(q(z\mid x)\Vert p(z))\)，摘要的“重建项−KL”是简写；后验坍塌、β-VAE 已覆盖。**缺失归一化流**（可逆变换、变量替换、精确似然、coupling/自回归流），这是经典生成模型家族的主要缺口，建议用 `flows` 单元补齐。
- `gan-game`：最优判别器下等价 JS 散度、模式坍塌、评估缺陷正确；缺失 WGAN/谱归一化、precision/recall 等非似然评估的演进，可作为要点补充，非必改。
- `diffusion-flow`：**定义与边界均有问题**。摘要称训练目标“可简化为预测噪声的加权平方误差”，但 DDPM 的 `L_simple` 是去掉时间权重后的无加权（等权）噪声 MSE，加权形式属于原始变分下界；要点“采样加速：DDIM、蒸馏与流匹配”把流匹配误列为采样加速，流匹配是独立的连续时间条件速度场/概率路径建模范式。新增 `fnd.dl.diffusion` 后，本单元应缩为生成模型总览，或直接由 `flows` 替代；详细推导移入新主题，避免与 `core.mm.generation.ddpm/flow` 重复。

### 1.4 深度学习训练实践（training，4 单元）

- `loop-debug`：小批量过拟合、梯度范数/损失诊断、随机种子与消融顺序正确；可补数据对齐/标签泄漏检查，整体可用。
- `lr-warmup`：摘要“大 batch 训练需要线性缩放学习率”过于绝对；线性缩放是经验规则，受临界批大小、优化器、warmup 与模型宽度影响，应写成“近似/经验规律及其失效条件”。可补 WSD 调度与 μP 超参数迁移（与 `core.pretrain.optim` 明确交叉引用）。
- `numeric-stability`：FP16/BF16、动态损失缩放、梯度裁剪、loss spike 处理正确；FP8 与低精度缩放律可留给 `core.pretrain.optim.precision`，本单元保持机制与诊断。
- `batch-data-faults`：批大小、梯度累积、DataLoader、过拟合/欠拟合/标签噪声区分正确；DataLoader 并行/预取与 `pytorch.amp-data-compile` 有重复，建议前者侧重故障诊断与成本核算，后者侧重 API/性能机制。

### 1.5 PyTorch 与自动微分（pytorch，5 单元）

- `tensors`、`autograd`、`modules-optim`、`amp-data-compile`、`minimal-gpt` 总体准确且实践性强。建议：`autograd` 补梯度检查点、hook 与高阶导的定位；`modules-optim` 明确分布式并行留给 `sys.train`；`minimal-gpt` 定位为集成实践，不重复 `core.arch.attention` 的注意力推导。无必须修正项。

### 1.6 重要内容缺失与必须修正项

除上述缺口外，现有 `fnd.dl` 整体缺少：序列架构从 RNN/LSTM 到 SSM/混合架构的桥梁（RNN 在 `fnd.nlp.seq2seq`，SSM 在 `core.arch.efficient`）、扩散模型的 ELBO/score/采样器系统推导、EBM/Hopfield、深度学习理论（NTK/特征学习/景观/grokking）、图神经网络与几何深度学习。它们与 taxonomy-draft 的三个新主题及两个新增单元对应，方向正确。

**必须修正项（不超过 3）**：

1. **修正反向模式术语**：`fnd.dl.neural.backprop` 与 `fnd.math.linear.matrix-calculus` 将“Jacobian-向量积”改为“向量-Jacobian 积（VJP）”，并说明前向模式对应 JVP。这是定义错误，影响自动微分与计算图理解。
2. **重写 `generative.diffusion-flow` 的目标与边界**：把“加权平方误差”改为“原始 ELBO 含时间权重、简化损失为等权噪声 MSE”；把流匹配从“采样加速”改为“连续时间速度场/概率路径建模范式”；新主题建立后，本单元只保留生成模型家族对照或替换为归一化流，详细推导迁至 `fnd.dl.diffusion`，并同步校对 `core.mm.generation.ddpm` 中“简化损失是去噪得分匹配的加权形式”的表述。
3. **收窄 `architecture.blocks-attention`**：删除与 `core.arch.attention.qkv/multihead`、`core.arch.block`、`neural.init-residual` 重复的 Q/K/V、多头、残差块与瓶颈块细节，改为 CNN/RNN/Transformer 归纳偏置、参数/并行性/长度外推比较；在主题摘要明确“注意力计算见 core.arch.attention”。

次级修订（非必须但建议同步）：`architecture.normalization` 去除 ICS 单因解释；`architecture.regularization` 修正 Dropout 缩放措辞；`training.lr-warmup` 将线性缩放改为经验规律；补输出层/损失函数与归一化流。

## 2. 新主题与新增单元验证

### 2.1 `fnd.dl.diffusion`（扩散模型与流匹配）

4 单元结构合理，覆盖“前向/目标—score—采样—条件/流”的主线。逐单元建议：

- `forward`（前向扩散、变分下界与闭式高斯转移）：保留。要点应含马尔可夫前向链、\(q(x_t\mid x_0)=\mathcal N(\sqrt{\bar\alpha_t}x_0,(1-\bar\alpha_t)I)\)、噪声调度（线性/cosine）、ELBO 分解为各步 KL 与 \(x_0\) 重构项、简化损失与加权 ELBO 的区别、连续时间极限。先修补 `fnd.dl.generative.vae-elbo`，不重复一般变分推断（`fnd.ml.bayes.vi`）。
- `score`（去噪分数匹配、score SDE 与训练目标）：建议 id 保持 `score`，标题可微调为“去噪分数匹配、Score SDE 与概率流 ODE”。要点含 score \(\nabla_x\log p_t(x)\)、denoising score matching（Vincent 2011）、NCSN 退火 Langevin、逆向 SDE、概率流 ODE、与 DDPM 噪声预测的等价性。与 `fnd.dl.generative.ebm` 共享“score = −∇E”恒等式，但本单元负责扩散推导。
- `sampling`：保留。含 DDPM 祖先采样、DDIM 确定性/隐式采样、DPM-Solver 等高阶求解器、consistency/distillation 加速、采样误差与 FID/似然评估。避免把 DDIM 与 DDPM 反向过程混为同一算法。
- `guidance-flow`（条件生成、CFG、连续流与流匹配）：**负载过重**。classifier guidance/CFG 属条件 score/噪声预测的修正；flow matching/rectified flow 属另一套连续时间条件速度场建模，二者适合拆成 `guidance` 与 `flow` 两个单元（主题变 5 单元，符合 3–5 单元上限），或至少改名为 `conditional-flow` 并在要点中明确两半。若保持 4 单元，则应把 flow matching 的主体放到 `forward`/`score` 的连续时间视角，`guidance-flow` 只做条件化与 CFG，否则内容必然拥挤。与 `core.mm.generation.flow` 的边界：`core.mm` 讲 Rectified Flow/Consistency/DiT/SD3 的应用与架构配方，本主题讲条件流、概率路径、速度场回归目标与引导公式推导，不在两处重复完整推导。

**边界与去重**：`fnd.dl.generative` 负责生成模型家族与似然/对抗/能量视角的总览；`fnd.dl.diffusion` 负责扩散/score/流的数学与采样理论；`core.mm.generation`/`core.mm.video.diffusion` 负责 LDM、DiT、MMDiT、视频扩散等架构与应用；`fnd.ml.bayes` 负责一般 VI/MCMC。建议 `fnd.dl.diffusion` 先修保持 `fnd.dl.generative`、`fnd.math.probability`，关联补 `fnd.ml.bayes`、`fnd.math.information`、`fnd.dl.generative.ebm`（或作为关联主题）。

### 2.2 `fnd.dl.theory`（深度学习理论）

4 单元覆盖“表示能力—无限宽极限—优化景观—泛化现象”，合理。逐单元建议：

- `approximation`：万能逼近（Cybenko/Hornik，连续/紧域与宽度代价）、深度分离（Telgarsky 2016）、宽度-深度-参数量权衡；必须区分“表达存在性”与“梯度可学习性”。与 `fnd.ml.learning` 的 VC/PAC 不重复：后者讲经典容量界与分布无关泛化，本单元讲深网结构特有的表达与近似。
- `ntk`：覆盖 NTK（Jacot 2018）、无限宽极限、懒惰训练（Chizat 2019）；**必须补特征学习（rich regime）** 与 μP/有限宽偏离 NTK 的要点，否则会把深度学习理论误化为核方法。建议标题改为“无限宽极限、神经正切核与特征学习”，要点中明确 lazy vs rich 分界及 NTK 的预测局限。
- `landscape`：损失景观、隐式偏置、优化动力学；与 `fnd.ml.optimization.nonconvex-landscape` 的分工是：优化主题讲算法/鞍点/收敛条件，理论主题讲深网特有的隐式偏置（如线性网络/矩阵分解）、神经坍缩（neural collapse）、edge of stability 等几何现象，必须交叉引用而非重复定义。
- `generalization`：过参数化、双下降、良性过拟合、grokking。**与 `fnd.ml.learning.overparameterization` 明显重叠**（后者已含双下降、插值阈值、隐式偏置、NTK 视角）。建议：双下降的现象定义与曲线留在 `fnd.ml.learning.overparameterization`，删除该单元中的 NTK 要点（改链到 `fnd.dl.theory.ntk`）；`fnd.dl.theory.generalization` 聚焦深网机制：良性过拟合（Bartlett 2020）、grokking（Power 2022；Kumar 2024）、特征学习/懒惰-丰富转变、过参数化下的样本复杂度，避免两处重复讲同一定义。

**边界**：`core.arch.theory` 专注 Transformer 表达力/秩塌缩/归纳头/长度泛化，本主题专注一般深度网络理论；`core.pretrain.scaling` 专注经验缩放律，本主题不承担经验 scaling law 综述（可关联）。先修 `fnd.ml.learning`、`fnd.dl.neural` 合理；关联 `fnd.ml.optimization`、`fnd.math.highdim`、`core.arch.theory`。

### 2.3 `fnd.dl.gnn`（图神经网络与几何深度学习）

主题必要，4 单元覆盖消息传递、谱、注意力/Transformer、几何等变，方向正确；建议：

- `message-passing`：图表示、MPNN（Gilmer 2017）、GCN（Kipf 2017）、GIN（Xu 2019）、1-WL 上界正确；应补 over-squashing（长程信息瓶颈）与“1-WL 不是全部表达力”的边界。GCN 可在此作空间解释、在 `spectral` 作谱推导，但需明确同一模型的不同视角，避免重复定义。
- `spectral`：图拉普拉斯、图傅里叶、ChebNet 多项式滤波器、GCN 一阶近似、过平滑（Li 2018）；适合保留，重点放在“谱滤波→局部多项式→过平滑”的推导链，不需展开图信号处理全套。
- `attention`：**命名不准确**。GraphSAGE 是归纳式邻居采样聚合，不是注意力；GAT 是图注意力；Graphormer/GPS 是图 Transformer。建议改名为 `inductive-attention`（或拆出 `graph-transformer`），把 GraphSAGE 移到 `message-passing` 作为归纳变体，本单元讲 GAT、Graphormer（结构偏置/位置编码）、GPS（局部消息传递+全局注意力）与图 Transformer 的表达力/成本。与 `core.arch.attention` 边界清晰：后者是序列注意力，前者是图结构上的邻接/结构偏置与全局读出，不重复 Q/K/V 基础。
- `geometric`：等变/不变网络、群作用、E(3)/SE(3)、几何 GNN、Bronstein 框架正确；但“图生成”与“几何深度学习”混在一起过宽。建议本单元聚焦“对称性、等变性与几何归纳偏置”，图生成（图扩散/DiGress 等）作为可选要点或第 5 单元；若保留图生成，需明确它属于生成模型而非 GNN 主干。当前 `fnd.math` 无群论单元，应在 geometric 中给最小群作用/表示直觉，或关联 `fnd.math.linear`（正交变换）并注明需补基础。

**边界**：`fnd.math.discrete.graphs` 提供图定义/遍历，`fnd.dl.gnn` 负责图上的学习与归纳偏置；`fnd.ml.representation` 的对比学习不是图 GNN 主线；GraphRAG/知识图谱应用属于应用域，不在本主题。缺失的前沿要点：高阶 WL/子图 GNN、图 Transformer 表达力、结构/位置编码、图基础模型与评测；`message-passing` 或 `attention` 应至少各含一个前沿要点。

### 2.4 建议新增 `fnd.dl.architecture.sequence`

范围必要但**重叠风险最高**：`fnd.nlp.seq2seq` 已讲 RNN/LSTM/GRU/BPTT，`core.arch.efficient.ssm/hybrid` 已讲 S4/Mamba/线性注意力/RWKV/RetNet/Mamba-2/Jamba/BLT 的 LLM 工程取舍。建议把 `sequence` 定义为“序列建模架构谱系与归纳偏置”的一单元桥梁，不重复实现细节：

- 要点建议：循环递推与并行扫描；线性递归/SSM 的状态压缩（HiPPO→S4）；选择性/输入相关转移（Mamba）；线性注意力与门控线性递归；注意力-循环对偶（Mamba-2 的结构化矩阵对偶）；混合堆叠的动机与代价（精确检索 vs 长上下文吞吐）。
- 明确不做：RNN/LSTM 门控基础（链到 `fnd.nlp.seq2seq`）、kernel 优化/KV 缓存/长上下文服务细节（链到 `core.arch.efficient`）。若无法保证这一边界，宁可不设该单元，仅保留跨主题关联；否则会出现两处讲 Mamba/S4 的重复。

### 2.5 建议新增 `fnd.dl.generative.ebm`

范围合理且必要，填补“能量模型/Hopfield/统一视角”空白。一单元略宽，但可通过 5 个要点压住：能量函数与 Boltzmann 分布、配分函数不可解与 MCMC/对比散度训练、score matching 与 EBM 的关系、Hopfield 能量/更新规则与现代 Hopfield（Ramsauer 2020 与注意力等价）、EBM 与 diffusion/score 的统一视角及训练不稳定。边界：`fnd.ml.bayes.mcmc/vi` 拥有通用采样/变分推断算法，本单元只引用；`fnd.dl.diffusion.score` 拥有 score SDE/扩散推导，本单元只讲 EBM 侧的 \(\nabla\log p=-\nabla E\) 与 Hopfield。若 generative 主题因迁移 `diffusion-flow` 空出位置，建议同期新增 `flows` 单元而不是拆分 ebm，保持 5 单元上限内的路线完整。

## 3. 经典来源（3 个新主题各 3–5 条；sequence、ebm 各 2–3 条）

以下 `**已有**` 表示 `sources.json` 已有条目、可直接复用；其余为建议新增（均在文末 JSON 中）。核验方式见表内“核验”列。

### 3.1 扩散模型与流匹配

| 建议 id | 标题（作者，年份） | 类型 / venue | URL / 核验 | 支撑单元与说明 |
| --- | --- | --- | --- | --- |
| `sohl-dickstein-2015` | Deep Unsupervised Learning using Nonequilibrium Thermodynamics（Sohl-Dickstein et al., 2015） | paper / ICML 2015 (PMLR v37) | [arXiv:1503.03585](https://arxiv.org/abs/1503.03585)；arXiv/PMLR 200 | `forward`：扩散过程的热力学起源与早期变分表述 |
| `ddpm-2020`（已有） | Denoising Diffusion Probabilistic Models（Ho et al., 2020） | paper / NeurIPS 2020 | [arXiv:2006.11239](https://arxiv.org/abs/2006.11239) | `forward`、`sampling`：简化噪声预测目标与现代 DDPM |
| `song-2019-ncsn` | Generative Modeling by Estimating Gradients of the Data Distribution（Song & Ermon, 2019） | paper / NeurIPS 2019 (Oral) | [arXiv:1907.05600](https://arxiv.org/abs/1907.05600)；arXiv 元数据含 Oral | `score`：去噪分数匹配、NCSN 与退火 Langevin |
| `song-2021-score-sde` | Score-Based Generative Modeling through Stochastic Differential Equations（Song et al., 2021） | paper / ICLR 2021 (Oral) | [arXiv:2011.13456](https://arxiv.org/abs/2011.13456) | `score`：score SDE、逆向 SDE、概率流 ODE |
| `flowmatching-2022`（已有） | Flow Matching for Generative Modeling（Lipman et al., 2022/2023） | paper / ICLR 2023 | [arXiv:2210.02747](https://arxiv.org/abs/2210.02747) | `guidance-flow`：条件流匹配与连续流生成 |

补充（已有/新增）：`song-2021-ddim`（DDIM，ICLR 2021，支撑 `sampling`）、`cfg-2022`（CFG，NeurIPS 2022 Workshop，支撑 `guidance-flow`）、教材 `murphy-pml2` 与 `bishop-dl`（已有，供 ELBO/生成模型背景）。DDIM 与 CFG 条目在文末 JSON 中。

### 3.2 深度学习理论

| 建议 id | 标题（作者，年份） | 类型 / venue | URL / 核验 | 支撑单元与说明 |
| --- | --- | --- | --- | --- |
| `cybenko-1989` | Approximation by superpositions of a sigmoidal function（G. Cybenko, 1989） | paper / Mathematics of Control, Signals and Systems 2:303–314 | [Springer DOI](https://link.springer.com/article/10.1007/BF02551274)；200 | `approximation`：Sigmoid 叠加的万能逼近定理经典来源 |
| `telgarsky-2016-depth` | Benefits of depth in neural networks（M. Telgarsky, 2016） | paper / COLT 2016 | [arXiv:1602.04485](https://arxiv.org/abs/1602.04485) | `approximation`：深度分离与深度带来的表示收益 |
| `jacot-2018-ntk`（已有） | Neural Tangent Kernel: Convergence and Generalization in Neural Networks（Jacot et al., 2018） | paper / NeurIPS 2018 | [arXiv:1806.07572](https://arxiv.org/abs/1806.07572) | `ntk`：无限宽极限与 NTK 核回归 |
| `chizat-2019-lazy` | On Lazy Training in Differentiable Programming（Chizat et al., 2019） | paper / NeurIPS 2019 | [arXiv:1812.07956](https://arxiv.org/abs/1812.07956) | `ntk`、`landscape`：懒惰训练条件及与特征学习的分界 |
| `power-2022-grokking` | Grokking: Generalization Beyond Overfitting on Small Algorithmic Datasets（Power et al., 2022） | paper / arXiv 预印本 | [arXiv:2201.02177](https://arxiv.org/abs/2201.02177) | `generalization`：grokking 现象命名与系统实验（未同行评议） |

补充：`nakkiran-2020-double-descent`（已有，ICLR 2020）、`bartlett-2020-benign`（新增，PNAS 2020，良性过拟合）、教材 `goodfellow-dl`（已有，UAT/反向传播/正则化背景）。Bartlett 在文末 JSON 中。

### 3.3 图神经网络与几何深度学习

| 建议 id | 标题（作者，年份） | 类型 / venue | URL / 核验 | 支撑单元与说明 |
| --- | --- | --- | --- | --- |
| `kipf-2017-gcn` | Semi-Supervised Classification with Graph Convolutional Networks（Kipf & Welling, 2017） | paper / ICLR 2017 | [arXiv:1609.02907](https://arxiv.org/abs/1609.02907)；abs 元数据 2016-09 | `message-passing`、`spectral`：GCN 谱一阶近似与图半监督 |
| `gilmer-2017-mpnn` | Neural Message Passing for Quantum Chemistry（Gilmer et al., 2017） | paper / ICML 2017 | [arXiv:1704.01212](https://arxiv.org/abs/1704.01212) | `message-passing`：MPNN 统一消息传递框架 |
| `xu-2019-gin` | How Powerful are Graph Neural Networks?（Xu et al., 2019） | paper / ICLR 2019 | [arXiv:1810.00826](https://arxiv.org/abs/1810.00826) | `message-passing`：GIN 与 1-WL 表达能力上界 |
| `velickovic-2018-gat` | Graph Attention Networks（Veličković et al., 2018） | paper / ICLR 2018 | [arXiv:1710.10903](https://arxiv.org/abs/1710.10903) | `inductive-attention`：邻域注意力聚合 |
| `bronstein-2021-geometric` | Geometric Deep Learning: Grids, Groups, Graphs, Geodesics, and Gauges（Bronstein et al., 2021） | paper/综述 / arXiv 预印本 | [arXiv:2104.13478](https://arxiv.org/abs/2104.13478) | `geometric`：群/几何归纳偏置的统一框架 |

补充：`ying-2021-graphormer`（新增，NeurIPS 2021，Graphormer）、`chebnet`（Defferrard et al., 2016，[arXiv:1606.09375](https://arxiv.org/abs/1606.09375)，谱滤波）、`over-smoothing`（Li et al., 2018，[arXiv:1801.07606](https://arxiv.org/abs/1801.07606)）、`over-squashing`（Alon & Yahav, 2021，[arXiv:2006.05205](https://arxiv.org/abs/2006.05205)）、课程 [Stanford CS224W: Machine Learning with Graphs](https://web.stanford.edu/class/cs224w/)（200）。Graphormer 在文末 JSON 中；其余为可选补充，不占 25 条预算。

### 3.4 序列架构（sequence）

| 建议 id | 标题（作者，年份） | 类型 / venue | URL / 核验 | 说明 |
| --- | --- | --- | --- | --- |
| `hippo-2020` | HiPPO: Recurrent Memory with Optimal Polynomial Projections（Gu et al., 2020） | paper / NeurIPS 2020 | [arXiv:2008.07669](https://arxiv.org/abs/2008.07669) | S4 状态矩阵的记忆投影基础 |
| `s4-2021`（已有） | Efficiently Modeling Long Sequences with Structured State Spaces（Gu et al., 2021） | paper / ICLR 2022 | [arXiv:2111.00396](https://arxiv.org/abs/2111.00396) | 结构化状态空间与长序列 |
| `mamba-2023`（已有） | Mamba: Linear-Time Sequence Modeling with Selective State Spaces（Gu & Dao, 2023） | paper / arXiv 预印本 | [arXiv:2312.00752](https://arxiv.org/abs/2312.00752) | 输入相关选择机制的 SSM |

补充：`mamba2-2024`（ICML 2024）、`jamba-2024`（2024 预印本）、`linear-attn-2020`（ICML 2020）均已有；教学补充 [The Annotated S4](https://srush.github.io/annotated-s4/)（200）。

### 3.5 能量模型与 Hopfield（ebm）

| 建议 id | 标题（作者，年份） | 类型 / venue | URL / 核验 | 说明 |
| --- | --- | --- | --- | --- |
| `hopfield-1982` | Neural networks and physical systems with emergent collective computational abilities（J. J. Hopfield, 1982） | paper / PNAS 79(8):2554–2558 | [PMC346238](https://pmc.ncbi.nlm.nih.gov/articles/PMC346238/)；200；PNAS 原页 403 | Hopfield 能量函数与吸引子动力学 |
| `ramsauer-2020-hopfield` | Hopfield Networks is All You Need（Ramsauer et al., 2020） | paper / ICLR 2021 | [arXiv:2008.02217](https://arxiv.org/abs/2008.02217) | 现代 Hopfield 与注意力更新等价 |
| `du-2019-ebm` | Implicit Generation and Generalization in Energy-Based Models（Du & Mordatch, 2019） | paper / NeurIPS 2019 | [arXiv:1903.08689](https://arxiv.org/abs/1903.08689) | 隐式 EBM 的 MCMC 生成训练（arXiv 题名与会议题名略有差异） |

补充：Song & Kingma, *How to Train Your Energy-Based Models*（[arXiv:2101.03288](https://arxiv.org/abs/2101.03288)，2021 教程/预印本）；教材 `bishop-dl`/`murphy-pml2`（已有）。

## 4. 研究前沿（2024–2026，记录日期 2026-12-23）

以下均用 arXiv API/abs 页核验；明确区分同行评议与预印本。每个方向列 1–3 项代表工作与开放问题；`architecture`、`training` 为现有主题中至少两个被覆盖的主题（另附 `generative` 交叉说明）。

### 4.1 `fnd.dl.diffusion`：流匹配、缩放与扩散理论

- **Flow Matching Guide and Code**（Lipman et al., 2024, arXiv:2412.06264，预印本技术指南）。贡献：系统化流匹配的条件流匹配目标、概率路径、OT/rectified flow 联系与参考实现，是当前 flow matching 的统一入口。开放问题：学习速度场的有限样本/离散化误差、条件引导与多模态条件的理论保证、采样器阶数与计算预算的权衡。
- **Scaling Rectified Flow Transformers for High-Resolution Image Synthesis**（Esser et al., ICML 2024, arXiv:2403.03206；已有 `sd3-2024`，同行评议）。贡献：MMDiT 与 rectified flow 的大规模训练配方、logit-normal 时间步采样与分辨率/规模实验，验证流匹配 Transformer 的 scaling 行为。开放问题：流匹配与扩散在缩放律上的差异、CFG 与轨迹直线性的交互、数据质量/版权约束下的最优训练配比。
- **First Learn, Then Memorize: The Spectral Bias of Diffusion Models**（Urfin et al., 2026, arXiv:2609.35377，预印本）。贡献：从有限数据训练动力学角度解释扩散模型先学会生成新样本、较晚才记忆训练集的谱偏置机制。开放问题：该机制在不同数据分布/模型规模下是否普适，如何据此设计早停、记忆检测与隐私/版权防护；单组预印本结论尚待复现。
- 关联补充：SiT（Ma et al., ECCV 2024, arXiv:2401.08740，同行评议）系统比较 flow/interpolant 与 diffusion 的 Transformer 训练；Scaling Laws For Diffusion Transformers（Liang et al., 2024, arXiv:2410.08184，预印本）报告扩散 Transformer 的缩放趋势。开放问题集中在：score/flow 收敛速度与实际样本质量差距、引导强度与多样性/保真度权衡、长视频/高分辨率下的误差累积与评估。

### 4.2 `fnd.dl.theory`：特征学习、grokking 与泛化

- **Grokking as the Transition from Lazy to Rich Training Dynamics**（Kumar et al., ICLR 2024, arXiv:2310.06110，同行评议；arXiv 2023）。贡献：用 Hermite 多项式/模运算等受控任务，把 grokking 解释为网络从 NTK 式懒惰训练向特征学习（rich）动力学的转变，连接了 NTK、隐式偏置与延迟泛化。开放问题：该相变在真实大规模模型/自然数据上的可观测性、是否需要特定任务结构、与权重衰减/数据重复的因果分离。
- **Position: Solve Layerwise Linear Models First to Understand Neural Dynamical Phenomena**（Nam et al., ICML 2025 Position Track, arXiv:2502.21009，同行评议）。贡献：主张用逐层线性模型统一分析神经坍缩、能力涌现、懒惰/丰富机制与 grokking，提供可解析的最小模型路径。开放问题：逐层线性近似对真实非线性/注意力架构的保真度、如何把统一解释转化为可预测的训练干预。
- **Deep Learning Through A Telescoping Lens: A Simple Model Provides Empirical Insights On Grokking, Gradient Boosting & Beyond**（Jeffares et al., NeurIPS 2024, arXiv:2411.00247，同行评议）。贡献：以简化 telescoping 模型统一解释 grokking、梯度提升等现象的实证规律。开放问题：模型简化假设与真实网络差距、能否解释不同优化器/架构下的泛化时间尺度。
- 开放问题总括：有限宽特征学习与 NTK 的定量边界；过参数化下良性过拟合的充分必要协方差/谱条件（Bartlett 2020 之后）；grokking 的动力学与可预测性；理论结果向 LLM 规模外推的可检验性。与 `fnd.ml.learning` 的经典 PAC/VC 不同，前沿集中在“深网特定机制”，不宜重复经典容量界。

### 4.3 `fnd.dl.gnn`：表达力、图 Transformer 与图基础模型

- **On the Theoretical Expressive Power and the Design Space of Higher-Order Graph Transformers**（Zhou, Yu & Wang, AISTATS 2024, arXiv:2404.03380，同行评议）。贡献：系统刻画高阶图 Transformer 的表达力层级与设计空间，分析其相对消息传递 GNN/1-WL 的区分能力与所需结构信息。开放问题：高阶结构信息的计算成本、实践中的可训练性与泛化、表达力提升与过拟合/过平滑的权衡。
- **Understanding the Expressive Power of GNNs with Global Readout**（Funk & Kojelis, AAAI-27 录用，arXiv:2604.22870，2026 预印本扩展版）。贡献：从逻辑/一阶性质角度刻画带全局读出的 aggregate-combine-readout GNN 的表达力，细化“全局池化能补足多少 1-WL 局限”的问题。开放问题：与图 Transformer 的严格层级、全局读出在超大规模图上的代价、对异构图/动态图及多关系图的扩展。
- 补充方向（预印本）：Graph Mamba（Behrouz & Hashemi, 2024, arXiv:2402.08678）把状态空间模型引入图学习，代表“图 + SSM”的长程建模尝试；其表达力与相对图 Transformer 的优势仍需系统比较。Graph Foundation Models（Mao et al., 2024, arXiv:2402.02216）与 GraphGPT（Zhao et al., arXiv:2401.00529）代表图预训练/图基础模型路线，但跨图迁移、负迁移与评测协议仍未解决。
- 开放问题：超越 1-WL 的可扩展方案（高阶/子图 WL、随机游走/结构编码）；图 Transformer 的二次注意力成本与长程依赖/过挤压；等变网络在分子/几何数据外的通用性；动态图、异构图与多模态图；图生成与扩散模型的结合（DiGress 等）及评测；与 LLM/GraphRAG 的接口应留在应用域，不挤占基础主题。

### 4.4 `architecture`：序列与混合架构（2024–2026）

- **Mamba-2 / Transformers are SSMs**（Dao & Gu, ICML 2024, arXiv:2405.21060；已有 `mamba2-2024`，同行评议）：用结构化矩阵对偶统一 SSM 与注意力，并给出高效算法；开放问题：与精确注意力在检索/复制任务上的差距、训练并行与推理状态的权衡。
- **Jamba**（Lieber et al., 2024, arXiv:2403.19887；已有 `jamba-2024`，预印本）：Transformer/Mamba/MoE 混合块，验证长上下文吞吐与质量；开放问题：注意力与 SSM 层比例、MoE 路由与混合架构的相互影响、长上下文外推。
- **Samba**（Ren et al., ICLR 2025, arXiv:2406.07522，同行评议）与 **BLT**（2024，已有 `blt-2024`）：分别代表 SSM+MHA 的无限上下文扩展与字节级动态分块。开放问题：混合架构的理论表达力、retrieval/copy 失败模式、训练/推理成本与质量的统一评估。

### 4.5 `training`：精度、优化器与规模化稳定（2024–2026）

- **Scaling Laws for Precision**（Kumar et al., 2024, arXiv:2411.04330，预印本；OpenReview 未见正式 venue）：研究低精度训练对模型/数据缩放律的影响，指出精度与规模/训练 token 数耦合，过度训练会放大低精度损失，并给出精度感知的缩放预测。开放问题：FP8/块级量化下的最优缩放、精度与优化器/批大小的交互、硬件误差与数值稳定性的建模。
- 补充（预印本）：**Muon is Scalable for LLM Training**（Liu et al., 2025, arXiv:2502.16982）报告正交化动量优化器在 LLM 规模的训练效率与稳定性改进；开放问题：Muon 的理论收敛/泛化解释、跨规模超参迁移、与 AdamW 在大规模数据配比下的公平比较。
- 与现有 `core.pretrain.optim` 的边界：本主题不重复优化器实现细节，适合把“精度缩放律、优化器规模化、稳定性诊断”沉淀为可复用的训练前沿条目。

### 4.6 `generative` 交叉前沿（简述）

- `sd3-2024`（ICML 2024，已有）与 `transfusion-2024`（2024，已有）代表“rectified flow 大规模配方”和“自回归+扩散统一多模态”两条路线；开放问题：离散 token 与连续扩散的统一目标、统一模型的多模态缩放律、生成评估与记忆/版权风险。详细流匹配理论已归入 `fnd.dl.diffusion`。

## 5. 建议加入 `sources.json` 的条目（25 条）

字段与 `sources.json` 一致；`note` 末尾用“引用：…”标注建议引用的主题/单元。已存在的来源不重复列出（如 `ddpm-2020`、`flowmatching-2022`、`cfg-2022`、`jacot-2018-ntk`、`nakkiran-2020-double-descent`、`s4-2021`、`mamba-2023`、`mamba2-2024`、`jamba-2024`、`murphy-pml2`、`bishop-dl`、`goodfellow-dl`、`sd3-2024`、`transfusion-2024`）。

```json
[
  {
    "id": "sohl-dickstein-2015",
    "title": "Deep Unsupervised Learning using Nonequilibrium Thermodynamics",
    "authors": "Jascha Sohl-Dickstein, Eric A. Weiss, Niru Maheswaranathan, Surya Ganguli",
    "year": 2015,
    "type": "paper",
    "venue": "ICML 2015 (PMLR v37)",
    "url": "https://arxiv.org/abs/1503.03585",
    "note": "同行评议；扩散模型热力学起源与变分表述；引用：fnd.dl.diffusion.forward",
    "verified": "2026-12-23"
  },
  {
    "id": "song-2019-ncsn",
    "title": "Generative Modeling by Estimating Gradients of the Data Distribution",
    "authors": "Yang Song, Stefano Ermon",
    "year": 2019,
    "type": "paper",
    "venue": "NeurIPS 2019 (Oral)",
    "url": "https://arxiv.org/abs/1907.05600",
    "note": "同行评议（Oral）；噪声条件分数网络与退火 Langevin 采样；引用：fnd.dl.diffusion.score",
    "verified": "2026-12-23"
  },
  {
    "id": "song-2021-score-sde",
    "title": "Score-Based Generative Modeling through Stochastic Differential Equations",
    "authors": "Yang Song, Jascha Sohl-Dickstein, Diederik P. Kingma, Abhishek Kumar, Stefano Ermon, Ben Poole",
    "year": 2021,
    "type": "paper",
    "venue": "ICLR 2021 (Oral)",
    "url": "https://arxiv.org/abs/2011.13456",
    "note": "同行评议（Oral）；score SDE、逆向 SDE 与概率流 ODE 统一框架；引用：fnd.dl.diffusion.score",
    "verified": "2026-12-23"
  },
  {
    "id": "song-2021-ddim",
    "title": "Denoising Diffusion Implicit Models",
    "authors": "Jiaming Song, Chenlin Meng, Stefano Ermon",
    "year": 2021,
    "type": "paper",
    "venue": "ICLR 2021",
    "url": "https://arxiv.org/abs/2010.02502",
    "note": "同行评议；隐式确定性采样与 ODE 联系，少步采样基础；引用：fnd.dl.diffusion.sampling",
    "verified": "2026-12-23"
  },
  {
    "id": "cybenko-1989",
    "title": "Approximation by superpositions of a sigmoidal function",
    "authors": "George Cybenko",
    "year": 1989,
    "type": "paper",
    "venue": "Mathematics of Control, Signals and Systems 2:303-314",
    "url": "https://link.springer.com/article/10.1007/BF02551274",
    "note": "同行评议期刊；Sigmoid 叠加万能逼近定理经典来源；引用：fnd.dl.theory.approximation",
    "verified": "2026-12-23"
  },
  {
    "id": "telgarsky-2016-depth",
    "title": "Benefits of depth in neural networks",
    "authors": "Matus Telgarsky",
    "year": 2016,
    "type": "paper",
    "venue": "COLT 2016",
    "url": "https://arxiv.org/abs/1602.04485",
    "note": "同行评议；深度分离与深度表示收益构造；引用：fnd.dl.theory.approximation",
    "verified": "2026-12-23"
  },
  {
    "id": "chizat-2019-lazy",
    "title": "On Lazy Training in Differentiable Programming",
    "authors": "Lenaic Chizat, Edouard Oyallon, Francis Bach",
    "year": 2019,
    "type": "paper",
    "venue": "NeurIPS 2019",
    "url": "https://arxiv.org/abs/1812.07956",
    "note": "同行评议；懒惰训练条件及与特征学习的分界；引用：fnd.dl.theory.ntk、fnd.dl.theory.landscape",
    "verified": "2026-12-23"
  },
  {
    "id": "power-2022-grokking",
    "title": "Grokking: Generalization Beyond Overfitting on Small Algorithmic Datasets",
    "authors": "Alethea Power, Yuri Burda, Harri Edwards, Igor Babuschkin, Vedant Misra",
    "year": 2022,
    "type": "paper",
    "venue": "arXiv 预印本",
    "url": "https://arxiv.org/abs/2201.02177",
    "note": "预印本；grokking 现象命名与系统实验；引用：fnd.dl.theory.generalization",
    "verified": "2026-12-23"
  },
  {
    "id": "bartlett-2020-benign",
    "title": "Benign Overfitting in Linear Regression",
    "authors": "Peter L. Bartlett, Philip M. Long, Gábor Lugosi, Alexander Tsigler",
    "year": 2020,
    "type": "paper",
    "venue": "PNAS 117(48):30063-30070",
    "url": "https://arxiv.org/abs/1906.11300",
    "note": "同行评议（PNAS 2020）；线性回归良性过拟合的样本与协方差条件；引用：fnd.dl.theory.generalization",
    "verified": "2026-12-23"
  },
  {
    "id": "kipf-2017-gcn",
    "title": "Semi-Supervised Classification with Graph Convolutional Networks",
    "authors": "Thomas N. Kipf, Max Welling",
    "year": 2017,
    "type": "paper",
    "venue": "ICLR 2017",
    "url": "https://arxiv.org/abs/1609.02907",
    "note": "同行评议；GCN 谱一阶近似与图半监督；引用：fnd.dl.gnn.message-passing、fnd.dl.gnn.spectral",
    "verified": "2026-12-23"
  },
  {
    "id": "gilmer-2017-mpnn",
    "title": "Neural Message Passing for Quantum Chemistry",
    "authors": "Justin Gilmer, Samuel S. Schoenholz, Patrick F. Riley, Oriol Vinyals, George E. Dahl",
    "year": 2017,
    "type": "paper",
    "venue": "ICML 2017",
    "url": "https://arxiv.org/abs/1704.01212",
    "note": "同行评议；消息传递神经网络统一框架；引用：fnd.dl.gnn.message-passing",
    "verified": "2026-12-23"
  },
  {
    "id": "xu-2019-gin",
    "title": "How Powerful are Graph Neural Networks?",
    "authors": "Keyulu Xu, Weihua Hu, Jure Leskovec, Stefanie Jegelka",
    "year": 2019,
    "type": "paper",
    "venue": "ICLR 2019",
    "url": "https://arxiv.org/abs/1810.00826",
    "note": "同行评议；GIN 与 1-WL 表达能力上界；引用：fnd.dl.gnn.message-passing",
    "verified": "2026-12-23"
  },
  {
    "id": "velickovic-2018-gat",
    "title": "Graph Attention Networks",
    "authors": "Petar Veličković, Guillem Cucurull, Arantxa Casanova, Adriana Romero, Pietro Liò, Yoshua Bengio",
    "year": 2018,
    "type": "paper",
    "venue": "ICLR 2018",
    "url": "https://arxiv.org/abs/1710.10903",
    "note": "同行评议；图注意力网络与邻域注意力聚合；引用：fnd.dl.gnn.inductive-attention",
    "verified": "2026-12-23"
  },
  {
    "id": "ying-2021-graphormer",
    "title": "Do Transformers Really Perform Bad for Graph Representation?",
    "authors": "Chengxuan Ying, Tianle Cai, Shengjie Luo, Shuxin Zheng, Guolin Ke, Di He, Yanming Shen, Tie-Yan Liu",
    "year": 2021,
    "type": "paper",
    "venue": "NeurIPS 2021",
    "url": "https://arxiv.org/abs/2106.05234",
    "note": "同行评议；Graphormer 与图结构偏置/位置编码；引用：fnd.dl.gnn.inductive-attention",
    "verified": "2026-12-23"
  },
  {
    "id": "bronstein-2021-geometric",
    "title": "Geometric Deep Learning: Grids, Groups, Graphs, Geodesics, and Gauges",
    "authors": "Michael M. Bronstein, Joan Bruna, Taco Cohen, Petar Veličković",
    "year": 2021,
    "type": "paper",
    "venue": "arXiv 预印本",
    "url": "https://arxiv.org/abs/2104.13478",
    "note": "综述/预印本；几何深度学习统一框架；引用：fnd.dl.gnn.geometric",
    "verified": "2026-12-23"
  },
  {
    "id": "hippo-2020",
    "title": "HiPPO: Recurrent Memory with Optimal Polynomial Projections",
    "authors": "Albert Gu, Tri Dao, Stefano Ermon, Atri Rudra, Christopher Ré",
    "year": 2020,
    "type": "paper",
    "venue": "NeurIPS 2020",
    "url": "https://arxiv.org/abs/2008.07669",
    "note": "同行评议；最优多项式投影记忆与 S4 状态矩阵基础；引用：fnd.dl.architecture.sequence",
    "verified": "2026-12-23"
  },
  {
    "id": "hopfield-1982",
    "title": "Neural networks and physical systems with emergent collective computational abilities",
    "authors": "John J. Hopfield",
    "year": 1982,
    "type": "paper",
    "venue": "PNAS 79(8):2554-2558",
    "url": "https://pmc.ncbi.nlm.nih.gov/articles/PMC346238/",
    "note": "同行评议；Hopfield 能量函数与吸引子；PNAS 原页自动请求 403，已用 PMC 全文页核验 200；引用：fnd.dl.generative.ebm",
    "verified": "2026-12-23"
  },
  {
    "id": "ramsauer-2020-hopfield",
    "title": "Hopfield Networks is All You Need",
    "authors": "Hubert Ramsauer et al.",
    "year": 2020,
    "type": "paper",
    "venue": "ICLR 2021",
    "url": "https://arxiv.org/abs/2008.02217",
    "note": "同行评议；现代 Hopfield 与 Transformer 注意力更新等价；引用：fnd.dl.generative.ebm",
    "verified": "2026-12-23"
  },
  {
    "id": "du-2019-ebm",
    "title": "Implicit Generation and Generalization in Energy-Based Models",
    "authors": "Yilun Du, Igor Mordatch",
    "year": 2019,
    "type": "paper",
    "venue": "NeurIPS 2019",
    "url": "https://arxiv.org/abs/1903.08689",
    "note": "同行评议；隐式 EBM 的 MCMC 生成训练（arXiv 题名与会议题名略有差异）；引用：fnd.dl.generative.ebm",
    "verified": "2026-12-23"
  },
  {
    "id": "flow-matching-guide-2024",
    "title": "Flow Matching Guide and Code",
    "authors": "Yaron Lipman, Marton Havasi, Peter Holderrieth, Neta Shaul et al.",
    "year": 2024,
    "type": "paper",
    "venue": "arXiv 预印本",
    "url": "https://arxiv.org/abs/2412.06264",
    "note": "预印本技术指南；流匹配统一推导、条件流匹配与代码；引用：fnd.dl.diffusion.guidance-flow",
    "verified": "2026-12-23"
  },
  {
    "id": "grokking-lazy-2024",
    "title": "Grokking as the Transition from Lazy to Rich Training Dynamics",
    "authors": "Tanishq Kumar, Blake Bordelon, Samuel J. Gershman, Cengiz Pehlevan",
    "year": 2024,
    "type": "paper",
    "venue": "ICLR 2024",
    "url": "https://arxiv.org/abs/2310.06110",
    "note": "同行评议（ICLR 2024，arXiv 2023）；grokking 的懒惰到丰富动力学解释；引用：fnd.dl.theory.generalization、fnd.dl.theory.ntk",
    "verified": "2026-12-23"
  },
  {
    "id": "layerwise-linear-2025",
    "title": "Position: Solve Layerwise Linear Models First to Understand Neural Dynamical Phenomena (Neural Collapse, Emergence, Lazy/Rich Regime, and Grokking)",
    "authors": "Yoonsoo Nam et al.",
    "year": 2025,
    "type": "paper",
    "venue": "ICML 2025 Position Track",
    "url": "https://arxiv.org/abs/2502.21009",
    "note": "同行评议（Position Track）；逐层线性模型统一解释神经坍缩、涌现、懒惰/丰富与 grokking；引用：fnd.dl.theory.generalization、fnd.dl.theory.landscape",
    "verified": "2026-12-23"
  },
  {
    "id": "higher-order-graph-transformer-2024",
    "title": "On the Theoretical Expressive Power and the Design Space of Higher-Order Graph Transformers",
    "authors": "Cai Zhou, Rose Yu, Yusu Wang",
    "year": 2024,
    "type": "paper",
    "venue": "AISTATS 2024",
    "url": "https://arxiv.org/abs/2404.03380",
    "note": "同行评议；高阶图 Transformer 表达力层级与设计空间；引用：fnd.dl.gnn.message-passing、fnd.dl.gnn.inductive-attention",
    "verified": "2026-12-23"
  },
  {
    "id": "gnn-global-readout-2026",
    "title": "Understanding the Expressive Power of GNNs with Global Readout",
    "authors": "Maurice Funk, Daumantas Kojelis",
    "year": 2026,
    "type": "paper",
    "venue": "AAAI-27（录用，预印本扩展版）",
    "url": "https://arxiv.org/abs/2604.22870",
    "note": "同行评议录用（AAAI-27）；带全局读出的 ACR-GNN 逻辑表达力刻画；引用：fnd.dl.gnn.message-passing",
    "verified": "2026-12-23"
  },
  {
    "id": "scaling-precision-2024",
    "title": "Scaling Laws for Precision",
    "authors": "Tanishq Kumar, Zachary Ankner, Benjamin F. Spector, Blake Bordelon, Niklas Muennighoff, Mansheej Paul et al.",
    "year": 2024,
    "type": "paper",
    "venue": "arXiv 预印本",
    "url": "https://arxiv.org/abs/2411.04330",
    "note": "预印本；低精度训练与模型/数据缩放律耦合；引用：fnd.dl.training.numeric-stability、core.pretrain.optim.precision",
    "verified": "2026-12-23"
  }
]
```

## 6. 对 `taxonomy-draft.md` 的修改建议

1. **接受三个新主题，但调整单元边界**：`fnd.dl.diffusion` 建议设 5 单元（`forward`、`score`、`sampling`、`guidance`、`flow`）或在 `guidance-flow` 明确拆两半；`fnd.dl.theory` 保留 4 单元，`ntk` 标题加入“特征学习”，`generalization` 只保留深网机制；`fnd.dl.gnn` 保留 4 单元，`attention` 改名 `inductive-attention`（GraphSAGE 移入消息传递），`geometric` 收窄为等变/几何归纳偏置，图生成作为可选或第 5 单元。
2. **生成模型主题重组**：`fnd.dl.generative` 将 `diffusion-flow` 的深度移入新 `fnd.dl.diffusion` 后，用 `flows`（归一化流：变量替换、coupling/自回归流、精确似然）替换它，并加入 `ebm`；五个单元变为 `autoregressive`、`vae-elbo`、`gan-game`、`flows`、`ebm`。同步改写主题摘要，去掉“扩散与流匹配的基本目标函数”或将之改为指向 `fnd.dl.diffusion` 的一句话；否则摘要与单元列表会矛盾。
3. **明确理论主题与机器学习主题的分工**：把 `fnd.ml.learning.overparameterization` 中的 NTK 要点移除/改为链接，双下降只在该单元作首次定义；`fnd.dl.theory.generalization` 不再重复双下降定义，专注良性过拟合、grokking、特征学习与样本复杂度。`fnd.dl.theory.requires` 可保持 `fnd.ml.learning`、`fnd.dl.neural`，`related` 增加 `core.arch.theory`、`fnd.math.highdim`。
4. **sequence 单元限定为架构谱系**：放在 `fnd.dl.architecture` 下（第 5 单元），标题可改为“序列架构谱系：从循环到状态空间与混合架构”；先修补到 `fnd.nlp.seq2seq` 与 `core.arch.efficient` 的双向链接，明确本单元不重复 LSTM 基础与 SSM/Mamba 工程细节；若主 Agent 不愿承担重叠维护成本，可删除该新增单元而保留关联。
5. **ebm 单元与推理主题分工**：`fnd.dl.generative.ebm` 保留；先修/关联增加 `fnd.ml.bayes`（尤其 `mcmc`/`vi`）与 `fnd.dl.diffusion` 的交叉引用，说明 MCMC/VI 算法本身由贝叶斯主题负责，本单元只讲能量模型、Hopfield 与 score 视角。
6. **补充词条与前修关系**：为新主题补 aliases（如 `Diffusion Models`、`Flow Matching`、`Deep Learning Theory`、`NTK`、`GNN`、`Graph Transformer`、`Geometric Deep Learning`）；`fnd.dl.diffusion` 先修保持 `fnd.dl.generative`、`fnd.math.probability`，关联补 `fnd.ml.bayes`、`fnd.math.information`、`fnd.dl.generative.ebm`；`fnd.dl.gnn` 关联 `fnd.ml.representation`、`core.arch.attention`；`fnd.dl.architecture.sequence` 关联 `core.arch.efficient`、`fnd.nlp.seq2seq`。同时建议在 `fnd.dl.neural` 增设 `loss-output` 单元（输出层、softmax/log-sum-exp、交叉熵/MSE、校准），并在 `storylines.json` 的 `fnd.dl` 主线中为新主题补阶段节点与并行路线。
7. **同步修订现有措辞**：按第 1 节三项必须修正项修改 `neural.backprop`、`generative.diffusion-flow`（若保留）、`architecture.blocks-attention`；另外将 `architecture.normalization` 的 ICS 解释、`architecture.regularization` 的 Dropout 缩放、`training.lr-warmup` 的线性缩放措辞改为带条件的经验规律。已有来源优先复用，新条目按第 5 节 JSON 合入 `sources.json`，并运行 `validateKnowledge()` 与来源核验脚本。

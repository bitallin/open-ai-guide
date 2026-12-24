# 写作简报 · Scaling Laws

- 主题 ID：`core.pretrain.scaling`
- 所属方向：`core.pretrain` · 预训练与数据
- 主题页文件：`src/content/handbook/core/pretrain/scaling.md`
- 单元目录：`src/content/handbook/core/pretrain/scaling/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.pretrain.objective, fnd.math.probability
- 相关主题：core.arch.moe, core.pretrain.optim, core.pretrain.mixture, ev.res.scaling
- 方向调研笔记：`docs/core-theory/research/core.pretrain.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

Scaling Laws 刻画损失随参数量 N、数据量 D 与计算量 C 的可预测幂律关系。Kaplan 等 2020 提出早期幂律与偏向增大模型的分配；Chinchilla 2022 修正为约 20 token/参数的均衡配比，改变了行业训练实践。此后数据受限重复训练、固定预算训练日程、推理成本最优、MoE 稀疏扩展、词表与精度缩放等修正不断出现，同时突现能力与缩放外推的可信度引发方法学争议。

## 本模块知识单元（按顺序写独立文件）

### 1. Kaplan 幂律与早期缩放规范（`core.pretrain.scaling.kaplan`）
- 文件：`src/content/handbook/core/pretrain/scaling/kaplan.md`
- order：1
- 摘要：Kaplan 等用不同规模的 Transformer 拟合损失对参数量、数据量与算力的幂律，发现性能平滑提升并建议算力增加时优先扩大参数量。其结论基于特定学习率日程与小模型拟合协议，后来被 Chinchilla 用更系统的拟合方法部分修正。
- 必须覆盖的要点：
  - 损失随 N、D、C 呈幂律下降，在双对数坐标近似直线
  - 早期分配建议把大部分新增算力投入模型规模而非数据量
  - 拟合协议包含固定学习率日程、有限模型尺寸与特定数据分布
  - 该工作确立了缩放律驱动的大模型资源规划范式，但外推假设受质疑
- 绑定来源 ID：kaplan-2020、autoregressive-scaling-2020

### 2. Chinchilla 与计算最优配比（`core.pretrain.scaling.chinchilla`）
- 文件：`src/content/handbook/core/pretrain/scaling/chinchilla.md`
- order：2
- 摘要：Chinchilla 用三种独立方法（固定模型扫数据、IsoFLOP 剖面、参数化损失拟合）估计最优配比，结论是训练 token 应约为参数量的 20 倍，而非 Kaplan 时代的偏小数据。70B Chinchilla 在相同算力下超越 280B Gopher，促使业界普遍提高数据量并重新设计模型尺寸。
- 必须覆盖的要点：
  - 三种方法交叉验证：固定模型扫数据、等算力剖面与联合拟合
  - 计算最优约每参数 20 个训练 token，模型与数据应同步增长
  - 70B Chinchilla 用与 280B Gopher 相近算力取得更低损失与更好基准
  - 后续 Llama 3 等为降低推理成本主动过训练，数据量远超 20 token/参数
- 绑定来源 ID：chinchilla-2022、gopher-2021

### 3. 超越固定预算：训练日程、过训练与推理最优（`core.pretrain.scaling.horizon`）
- 文件：`src/content/handbook/core/pretrain/scaling/horizon.md`
- order：3
- 摘要：在固定 token 预算下，最优模型尺寸与训练时长取决于学习率日程：常数学习率加冷却可在延长训练时持续获益。为降低服务成本，模型常被过训练（数据量远超 Chinchilla 最优）。Beyond Chinchilla-Optimal 进一步把推理请求量纳入目标，推导推理感知的最优模型尺寸与数据量。
- 必须覆盖的要点：
  - 固定预算下最优 N 与 D 依赖日程，WSD 与冷却延长有效训练
  - 过度训练让较小模型用更多 token 换取更低推理成本与更小服务 footprint
  - 推理感知缩放把部署请求量、延迟和硬件成本纳入目标函数
  - 训练最优与部署最优可能相反，需按业务负载选择工作点
- 绑定来源 ID：beyond-horizon-2024、inference-optimal-2024

### 4. 数据受限缩放与重复训练（`core.pretrain.scaling.data-constrained`）
- 文件：`src/content/handbook/core/pretrain/scaling/data-constrained.md`
- order：4
- 摘要：当高质量 token 接近耗尽，训练需重复数据或扩充来源。Muennighoff 等发现重复数据在有限 epoch 内仍近似有效，但价值随重复次数衰减且需相应调整计算分配；重复过多会导致记忆与收益饱和。该工作给出数据受限条件下算力在模型、新数据与重复轮次间的分配框架。
- 必须覆盖的要点：
  - 可获取的唯一 token 数成为硬约束，算力无法无限换新数据
  - 约 4 个 epoch 内的重复数据仍显著有价值，但每个 epoch 的边际收益下降
  - 重复数据的价值低于同量新数据，且会提高记忆风险
  - 数据受限缩放律同时考虑模型大小、epoch 数与计算预算
- 绑定来源 ID：data-constrained-2023

### 5. MoE 缩放、其他维度与后续修正争议（`core.pretrain.scaling.corrections`）
- 文件：`src/content/handbook/core/pretrain/scaling/corrections.md`
- order：5
- 摘要：缩放律不再只含模型、数据与算力：MoE 路由模型的统一缩放律与细粒度专家缩放律需区分总参数与激活参数，并刻画专家数、激活比与最优粒度；词表大小、数值精度与迁移学习也各有缩放关系。突现能力可能由不连续指标造成（Mirage），观测缩放律主张用少量模型预测能力，而外推假设、数据质量与非平稳性仍是争议核心。
- 必须覆盖的要点：
  - MoE 缩放律需同时建模总参数、激活参数与专家数，不能沿用稠密指数
  - 词表与数值精度等新维度改变最优模型与数据配比
  - 突现能力的指标选择会改变结论，平滑指标下可能并不突现
  - 缩放外推依赖数据分布稳定，高质量数据与合成数据会改变曲线
- 绑定来源 ID：moe-scaling-2024、observational-scaling-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `kaplan-2020` · paper · 2020 · Scaling Laws for Neural Language Models — Kaplan et al.；预印本；提出 N/D/C 幂律及早期计算最优外推 https://arxiv.org/abs/2001.08361
- `chinchilla-2022` · paper · 2022 · Training Compute-Optimal Large Language Models — Hoffmann et al.；同行评议（NeurIPS 2022）；修正缩放律为约 20 token/参数，提出 Chinchilla https://arxiv.org/abs/2203.15556
- `data-constrained-2023` · paper · 2023 · Scaling Data-Constrained Language Models — Muennighoff et al.；同行评议（NeurIPS 2023）；重复数据最多约 4 epoch 的价值与衰减 https://arxiv.org/abs/2305.16264

单元绑定来源：
- `autoregressive-scaling-2020` · paper · 2020 · Scaling Laws for Autoregressive Generative Modeling — Henighan et al.；预印本；将缩放律扩展到多模态自回归建模 https://arxiv.org/abs/2010.14701
- `beyond-horizon-2024` · paper · 2024 · Scaling Laws and Compute-Optimal Training Beyond Fixed Training Durations — Hagele et al.；预印本；固定 token 预算下模型尺寸与训练时长的权衡，常数学习率+冷却 https://arxiv.org/abs/2405.18392
- `chinchilla-2022` · paper · 2022 · Training Compute-Optimal Large Language Models — Hoffmann et al.；同行评议（NeurIPS 2022）；修正缩放律为约 20 token/参数，提出 Chinchilla https://arxiv.org/abs/2203.15556
- `data-constrained-2023` · paper · 2023 · Scaling Data-Constrained Language Models — Muennighoff et al.；同行评议（NeurIPS 2023）；重复数据最多约 4 epoch 的价值与衰减 https://arxiv.org/abs/2305.16264
- `gopher-2021` · paper · 2021 · Scaling Language Models: Methods, Analysis & Insights from Training Gopher — Rae et al.；技术报告（预印本）；数据质量规则与 280B 模型系统评估 https://arxiv.org/abs/2112.11446
- `inference-optimal-2024` · paper · 2024 · Beyond Chinchilla-Optimal: Accounting for Inference in Language Model Scaling Laws — Sardana et al.；预印本；把推理成本纳入缩放决策，提出推理感知的最优配比 https://arxiv.org/abs/2401.00448
- `kaplan-2020` · paper · 2020 · Scaling Laws for Neural Language Models — Kaplan et al.；预印本；提出 N/D/C 幂律及早期计算最优外推 https://arxiv.org/abs/2001.08361
- `moe-scaling-2024` · paper · 2024 · Scaling Laws for Fine-Grained Mixture of Experts — Krajewski et al.；预印本；细粒度 MoE 的激活参数/总参数缩放律 https://arxiv.org/abs/2402.07871
- `observational-scaling-2024` · paper · 2024 · Observational Scaling Laws and the Predictability of Language Model Performance — Ruan et al.；预印本；用少量模型观测外推能力，降低缩放实验成本 https://arxiv.org/abs/2405.10938

## 技术演进上下文

- 阶段「理论基础」：最大似然语言建模把文本概率分解为条件预测，交叉熵与困惑度给出统一训练目标；信息论视角将其视为压缩与预测。word2vec、ELMo 与 RNN/LSTM 语言模型展示大规模无标注语料可以学到可迁移表示；早期缩放观察提示参数、数据与算力存在可预测关系。（局限：循环语言模型训练慢且长程依赖弱，目标函数如何对应下游能力仍缺乏理论保证。）
- 阶段「核心瓶颈」：2020 年 GPT-3 175B 展示少样本学习，但训练算力与数据量急剧上升：高质量文本有限、数据重复与污染、超参不稳、单次训练成本巨大。Kaplan 缩放律建议优先扩大模型，随后 Chinchilla 指出数据与参数需约 20 比 1 均衡，显示资源分配本身成为核心科学与工程问题。（局限：缩放律拟合依赖特定协议，数据质量与分布未进入模型，训练稳定性拖慢大规模实验。）
- 阶段「技术突破」：Chinchilla 用等算力超越 Gopher，GPT-4 展示可预测的能力扩展；Llama 系列以开放权重和 RMSNorm、SwiGLU、RoPE 等现代配方降低复现门槛；DeepSeek-V3、Mixtral 用 MoE 稀疏扩展；Dolma、FineWeb、DCLM 等公开万亿 token 级语料与受控基线，把数据策略变成可比较的研究对象。（局限：开放数据仍以网页为主，长尾与多语言不足；MoE 与超大模型服务成本高，评测可比性受污染影响。）
- 阶段「前沿探索」：前沿围绕数据墙与可持续扩展：重复训练、累积真实与合成数据、模型崩溃缓解、可验证合成数据与多模态及私有数据；缩放律向 MoE、词表、精度、推理成本与测试时计算扩展；评测方法学应对污染、饱和与突现指标争议；2025–2026 年还出现 MoE upcycling 缩放与门控理论等新线索。（局限：外推假设常在新数据分布或架构上失效，合成数据长期效应与稀疏模型效率仍有争议。）
- 阶段「开放问题」：开放问题包括：高质量数据耗尽后，重复、合成与多模态数据的最优组合是什么，模型崩溃在何种条件下可避免？缩放律能否同时建模数据质量、分布偏移与 MoE 稀疏性，并可靠外推到新架构？在推理成本主导的部署下，训练最优与推理最优如何统一？怎样建立抗污染、可复现的基础模型评估与数据治理标准？（局限：实验成本高、数据与算力不可比，公开结果常有污染与选择性报告风险。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：核心阶段 · Transformer 架构与规模设计
- 大模型数据工程师（`data`）：核心阶段 · 配比、合成数据与课程
- 大模型算法研究员（`researcher`）：先修知识
- AI 评估与安全工程师（`eval-safety`）：先修知识
- 数学与 AI 基础理论（`foundations`）：进阶 · 大模型架构与训练理论

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

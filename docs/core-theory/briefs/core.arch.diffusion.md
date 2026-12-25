# 写作简报 · 扩散语言模型与并行解码

- 主题 ID：`core.arch.diffusion`
- 所属方向：`core.arch` · Transformer 与模型架构
- 主题页文件：`src/content/handbook/core/arch/diffusion.md`
- 单元目录：`src/content/handbook/core/arch/diffusion/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.arch.attention, core.arch.efficient
- 相关主题：core.pretrain.objective, core.mm.generation, core.reasoning.tts, sys.inf.kv
- 方向调研笔记：`docs/core-theory/research/core.arch.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

扩散语言模型把文本生成从自回归下一 token 预测改写为对离散噪声序列的迭代去噪：训练学习不同噪声水平下的恢复分布，推理从噪声或掩码序列并行预测并逐步确定 token。块扩散在扩散与自回归之间插值，也带来训练目标、似然界、并行解码与长上下文服务的新问题。

## 本模块知识单元（按顺序写独立文件）

### 1. 离散扩散、掩码过程与训练目标（`core.arch.diffusion.masking`）
- 文件：`src/content/handbook/core/arch/diffusion/masking.md`
- order：1
- 摘要：在离散 token 空间定义前向加噪与掩码过程，推导任意时刻的边缘分布、吸收态与时间分解的变分目标，并说明它与连续高斯扩散及掩码语言模型的联系和差别。
- 必须覆盖的要点：
  - 离散状态空间的前向转移与吸收/掩码过程，[MASK] 作为吸收态
  - 任意时刻边缘 q(x_t|x_0) 由累积保留率决定，可写出闭式采样与替代日程
  - 变分目标按时间步分解为重构项与 KL 项，训练需处理时间加权与噪声日程
  - 扩散目标可建模双向依赖与并行去噪，但似然界的紧致性与采样步数存在权衡
- 绑定来源 ID：d3pm-2021、mdlm-2024

### 2. 训练目标、参数化与似然界（`core.arch.diffusion.objective`）
- 文件：`src/content/handbook/core/arch/diffusion/objective.md`
- order：2
- 摘要：比较掩码语言模型目标与扩散 ELBO 的差别，推导 MDLM 的简化/Rao-Blackwell 化目标、D3PM 转移设计及 SEDD 的比率估计，理解不同参数化与 loss weighting 的取舍。
- 必须覆盖的要点：
  - 固定掩码率 MLM 与多噪声级扩散目标的区别，以及时间加权的必要性
  - MDLM 的连续时间 NELBO、Rao-Blackwell 化与无需显式似然网络的设计
  - D3PM 通过转移矩阵统一均匀、吸收与离散化高斯等离散扩散核
  - SEDD 用 score entropy/比率估计学习状态转移并控制方差，目标不等于样本质量
- 绑定来源 ID：d3pm-2021、sedd-2024、mdlm-2024

### 3. 并行解码、重掩码与块扩散（`core.arch.diffusion.parallel`）
- 文件：`src/content/handbook/core/arch/diffusion/parallel.md`
- order：3
- 摘要：解释从噪声序列恢复文本时的并行解码器：如何决定哪些位置解掩码、何时重掩码，以及块扩散如何用块内扩散加块间自回归在并行性与因果结构中插值。
- 必须覆盖的要点：
  - 逆向解码每一步预测干净 token，并按置信度或采样策略选择保留、重掩码与提交位置
  - 采用双向上下文时可同时修正多位置，但错误提交与步数分配会影响质量与延迟
  - 块扩散把序列分为块，块内用扩散、块间保持因果前缀，在精确似然与并行生成间插值
  - 训练掩码、块大小、采样器与 KV/状态复用的共同设计决定推理吞吐和生成稳定性
- 绑定来源 ID：bd3lm-2025、llada-2025、mercury-2025

### 4. 规模化、系统与开放问题（`core.arch.diffusion.scaling`）
- 文件：`src/content/handbook/core/arch/diffusion/scaling.md`
- order：4
- 摘要：梳理从零训练扩散语言模型到大规模服务的证据：模型、数据与去噪步数如何联合缩放，推理系统为何不同于自回归 KV 缓存，以及评测、长上下文、可控生成与精确检索上的争议和开放问题。
- 必须覆盖的要点：
  - LLaDA 从零训练掩码扩散语言模型并扩展至 8B 量级，检验规模化可行性
  - Mercury 以扩散式并行去噪追求低延迟服务，但评测需与同算力自回归基线对齐
  - 计算最优需同时分配模型规模、训练 token、噪声水平与推理去噪步数，比较口径影响结论
  - 双向去噪、填充编辑与并行生成是潜在优势；长上下文、精确复制、安全与似然评测仍存在争议
- 绑定来源 ID：llada-2025、mercury-2025、bd3lm-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `d3pm-2021` · paper · 2021 · Structured Denoising Diffusion Models in Discrete State-Spaces — Austin et al.；同行评议（ICML 2021）；离散状态空间扩散、转移矩阵与掩码扩散基础 https://arxiv.org/abs/2107.03006
- `mdlm-2024` · paper · 2024 · Simple and Effective Masked Diffusion Language Models — Sahoo et al.；同行评议（NeurIPS 2024）；掩码扩散语言模型的简化目标与无似然界 https://arxiv.org/abs/2406.07524
- `llada-2025` · paper · 2025 · Large Language Diffusion Models — Nie et al.；预印本；大规模掩码扩散语言模型 LLaDA 的从零训练与规模化实验 https://arxiv.org/abs/2502.09992
- `bd3lm-2025` · paper · 2025 · Block Diffusion: Interpolating Between Autoregressive and Diffusion Language Models — Arriola et al.；同行评议（ICLR 2025 Oral）；块扩散在自回归与扩散语言模型之间插值 https://arxiv.org/abs/2503.09573
- `mercury-2025` · report · 2025 · Mercury: Ultra-Fast Language Models Based on Diffusion — Inception Labs et al.；技术报告/预印本；面向并行去噪与低延迟服务的高速扩散语言模型 https://arxiv.org/abs/2506.17298

单元绑定来源：
- `bd3lm-2025` · paper · 2025 · Block Diffusion: Interpolating Between Autoregressive and Diffusion Language Models — Arriola et al.；同行评议（ICLR 2025 Oral）；块扩散在自回归与扩散语言模型之间插值 https://arxiv.org/abs/2503.09573
- `d3pm-2021` · paper · 2021 · Structured Denoising Diffusion Models in Discrete State-Spaces — Austin et al.；同行评议（ICML 2021）；离散状态空间扩散、转移矩阵与掩码扩散基础 https://arxiv.org/abs/2107.03006
- `llada-2025` · paper · 2025 · Large Language Diffusion Models — Nie et al.；预印本；大规模掩码扩散语言模型 LLaDA 的从零训练与规模化实验 https://arxiv.org/abs/2502.09992
- `mdlm-2024` · paper · 2024 · Simple and Effective Masked Diffusion Language Models — Sahoo et al.；同行评议（NeurIPS 2024）；掩码扩散语言模型的简化目标与无似然界 https://arxiv.org/abs/2406.07524
- `mercury-2025` · report · 2025 · Mercury: Ultra-Fast Language Models Based on Diffusion — Inception Labs et al.；技术报告/预印本；面向并行去噪与低延迟服务的高速扩散语言模型 https://arxiv.org/abs/2506.17298
- `sedd-2024` · paper · 2024 · Discrete Diffusion Modeling by Estimating the Ratios of the Data Distribution — Lou, Meng & Ermon；同行评议（ICML 2024 Oral）；离散扩散的 score entropy 与比率估计 https://arxiv.org/abs/2310.16834

## 技术演进上下文

- 阶段「方法分化」：模型在架构上分化为多条路线：稠密 decoder（Llama、Qwen、Gemma）追求稳定配方与工程效率；MoE（Mixtral、DeepSeek-V2/V3）追求稀疏容量；长序列方向分化出滑窗与稀疏注意力、线性注意力、SSM（Mamba）与混合架构（Jamba），并探索 MLA 等 KV 压缩与无分词器字节模型。（局限：各路线评测口径不一，稀疏模型显存与通信成本高，线性与 SSM 在检索任务上仍有差距。）
- 阶段「前沿探索」：前沿探索包括混合 SSM 与注意力架构、动态字节分块的无分词器模型、更大规模 MoE 与无辅助损失路由、FP8 训练、MLA 与多 token 预测，以及通过 QK-Norm、logit soft-capping 等提升稳定性。理论与可解释性研究尝试刻画长度泛化、归纳头与注意力电路，为架构搜索提供机制线索。（局限：多数新架构仅在有限规模验证，硬件效率与生态成熟度低，理论分析常依赖简化假设。）
- 阶段「开放问题」：开放问题包括：在固定训练与推理算力下，MoE、混合 SSM/注意力与稠密模型的最优边界是什么？如何在百万级上下文保持检索质量而不使成本失控？注意力能否被真正线性替代并保住复制与推理能力？Transformer 的表达力分析如何与规模化训练现实对齐、解释长度泛化与突现能力？（局限：现有基准、架构与理论假设不统一，跨路线比较缺少共同算力与任务口径。）

## 岗位路径出现位置

- 大模型算法研究员（`researcher`）：前沿 · 开放研究议程
- 推理优化工程师（`inference`）：进阶 · 模型架构与长上下文优化

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

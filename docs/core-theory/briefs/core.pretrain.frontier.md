# 写作简报 · 前沿研究与开放问题

- 主题 ID：`core.pretrain.frontier`
- 所属方向：`core.pretrain` · 预训练与数据
- 主题页文件：`src/content/handbook/core/pretrain/frontier.md`
- 单元目录：`src/content/handbook/core/pretrain/frontier/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.pretrain.scaling, core.pretrain.eval
- 相关主题：core.pretrain.synthetic, core.pretrain.midtrain, ev.res.scaling, core.arch.moe
- 方向调研笔记：`docs/core-theory/research/core.pretrain.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

2025–2026 的预训练前沿围绕数据与算力的新边界：网页高质量 token 接近耗尽，重复训练、合成数据、多模态与私有数据成为增量来源；推理成本、低精度、MoE 与推理时计算改变训练—部署最优；评测需应对污染、饱和与指标伪影。开放模型、缩放律修正、数据治理与可验证合成数据是主要研究方向，争议集中在合成数据可持续性、缩放外推可信度与稀疏架构的真实效率。

## 本模块知识单元（按顺序写独立文件）

### 1. 数据墙、重复与合成数据的可持续性（`core.pretrain.frontier.data-wall`）
- 文件：`src/content/handbook/core/pretrain/frontier/data-wall.md`
- order：1
- 摘要：公开高质量文本增长慢于算力需求，数据受限缩放、重复训练与合成数据成为主要应对。模型崩溃研究表明纯合成递归会损失尾部，累积真实与合成数据可缓解；但合成数据规模扩大后的分布覆盖、许可与教师偏差仍未知，多模态与私有数据可能成为新来源。
- 必须覆盖的要点：
  - 高质量公开 token 增长慢于算力需求，构成数据墙
  - 重复训练在有限 epoch 内有效但边际收益递减且增加记忆
  - 纯合成递归会丢失尾部，累积真实与合成数据可缓解崩溃
  - 多模态、代码执行轨迹与私有数据可能成为新增长点
- 绑定来源 ID：data-constrained-2023、collapse-2024

### 2. 精度、稀疏与推理感知的规模化（`core.pretrain.frontier.efficiency`）
- 文件：`src/content/handbook/core/pretrain/frontier/efficiency.md`
- order：2
- 摘要：低精度训练（fp8 与低比特）、MoE 稀疏扩展、词表与架构搜索，以及把推理成本纳入训练目标的缩放律，正在重塑最优配比。测试时计算扩展让训练更大模型与推理时多花算力之间产生新权衡；硬件与通信效率（专家并行、混合架构）决定理论收益能否兑现。
- 必须覆盖的要点：
  - 精度缩放律表明低精度会改变最优模型尺寸与数据量
  - fp8 训练与 MoE 稀疏化分别从数值与结构降低训练/推理成本
  - 推理感知缩放把请求量、延迟与服务成本纳入模型选择
  - 测试时计算扩展与参数扩展在特定任务上可相互替代
- 绑定来源 ID：precision-scaling-2024、snell-2024-tts

### 3. 可预测性、评测与方法学（`core.pretrain.frontier.science`）
- 文件：`src/content/handbook/core/pretrain/frontier/science.md`
- order：3
- 摘要：缩放律能否外推到新数据、架构与后训练仍是核心问题；观测缩放律与小型代理实验降低预测成本，但依赖模型池代表性。评测方面，突现指标争议、基准污染、饱和与私有测试集要求更严格的统计与动态基准；开放模型与检查点促进独立复现。
- 必须覆盖的要点：
  - 缩放外推依赖数据分布与架构稳定，数据质量变化会破坏曲线
  - 观测缩放律用少量模型预测能力，但模型池代表性影响有效性
  - 基准饱和、污染与指标选择使排名不稳定，需要动态与私有评测
  - 开放模型、检查点与训练日志是独立复现的基础
- 绑定来源 ID：observational-scaling-2024、mirage-2023

### 4. 2025–2026 开放问题与争议（`core.pretrain.frontier.open-questions`）
- 文件：`src/content/handbook/core/pretrain/frontier/open-questions.md`
- order：4
- 摘要：待解问题包括：合成数据与真实数据的最优配比及长期递归效应；MoE 与混合架构在固定推理成本下是否持续优于稠密；缩放律如何纳入数据质量与分布偏移；如何评估长上下文与智能体能力；以及模型记忆、版权与数据治理。2025 年 MoE upcycling 缩放与门控收敛理论提供了新线索，但结论仍受实验条件限制。
- 必须覆盖的要点：
  - 合成与真实数据的最优配比及长期递归效应仍缺定论
  - 固定推理成本下 MoE、混合架构与稠密模型的优劣需统一口径
  - 缩放律需纳入数据质量、分布偏移与多语言差异
  - 长上下文、Agent 能力评估与记忆、版权治理相互交织
- 绑定来源 ID：upcycling-2025、gemma3-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `data-constrained-2023` · paper · 2023 · Scaling Data-Constrained Language Models — Muennighoff et al.；同行评议（NeurIPS 2023）；重复数据最多约 4 epoch 的价值与衰减 https://arxiv.org/abs/2305.16264
- `observational-scaling-2024` · paper · 2024 · Observational Scaling Laws and the Predictability of Language Model Performance — Ruan et al.；预印本；用少量模型观测外推能力，降低缩放实验成本 https://arxiv.org/abs/2405.10938
- `upcycling-2025` · paper · 2025 · Scaling Laws for Upcycling Mixture-of-Experts Language Models — Liew et al.；预印本（2025）；将稠密模型上循环为 MoE 的缩放行为 https://arxiv.org/abs/2502.03009

单元绑定来源：
- `collapse-2024` · paper · 2024 · Is Model Collapse Inevitable? Breaking the Curse of Recursion by Accumulating Real and Synthetic Data — Gerstgrasser et al.；预印本；保留真实数据并累积合成数据可避免崩溃的条件 https://arxiv.org/abs/2404.01413
- `data-constrained-2023` · paper · 2023 · Scaling Data-Constrained Language Models — Muennighoff et al.；同行评议（NeurIPS 2023）；重复数据最多约 4 epoch 的价值与衰减 https://arxiv.org/abs/2305.16264
- `gemma3-2025` · report · 2025 · Gemma 3 Technical Report — Gemma Team；技术报告（预印本）；2025 年多模态开放模型系列 https://arxiv.org/abs/2503.19786
- `mirage-2023` · paper · 2023 · Are Emergent Abilities of Large Language Models a Mirage? — Schaeffer et al.；同行评议（NeurIPS 2023）；指出突现可能源于非线性/不连续指标 https://arxiv.org/abs/2304.15004
- `observational-scaling-2024` · paper · 2024 · Observational Scaling Laws and the Predictability of Language Model Performance — Ruan et al.；预印本；用少量模型观测外推能力，降低缩放实验成本 https://arxiv.org/abs/2405.10938
- `precision-scaling-2024` · paper · 2024 · Scaling Laws for Precision — Kumar et al.；预印本；量化精度对训练与推理缩放律的影响 https://arxiv.org/abs/2411.04330
- `snell-2024-tts` · paper · 2024 · Scaling LLM Test-Time Compute Optimally can be More Effective than Scaling Model Parameters — Snell et al.；同行评议；推理时 compute 的两种轴与 compute-optimal 分配 https://arxiv.org/abs/2408.03314
- `upcycling-2025` · paper · 2025 · Scaling Laws for Upcycling Mixture-of-Experts Language Models — Liew et al.；预印本（2025）；将稠密模型上循环为 MoE 的缩放行为 https://arxiv.org/abs/2502.03009

## 技术演进上下文

- 阶段「前沿探索」：前沿围绕数据墙与可持续扩展：重复训练、累积真实与合成数据、模型崩溃缓解、可验证合成数据与多模态及私有数据；缩放律向 MoE、词表、精度、推理成本与测试时计算扩展；评测方法学应对污染、饱和与突现指标争议；2025–2026 年还出现 MoE upcycling 缩放与门控理论等新线索。（局限：外推假设常在新数据分布或架构上失效，合成数据长期效应与稀疏模型效率仍有争议。）
- 阶段「开放问题」：开放问题包括：高质量数据耗尽后，重复、合成与多模态数据的最优组合是什么，模型崩溃在何种条件下可避免？缩放律能否同时建模数据质量、分布偏移与 MoE 稀疏性，并可靠外推到新架构？在推理成本主导的部署下，训练最优与推理最优如何统一？怎样建立抗污染、可复现的基础模型评估与数据治理标准？（局限：实验成本高、数据与算力不可比，公开结果常有污染与选择性报告风险。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：前沿 · 数据墙、计算最优与合成数据
- 大模型数据工程师（`data`）：前沿 · 数据配方与合成数据的可扩展性
- 大模型算法研究员（`researcher`）：前沿 · 开放研究议程
- AI Infra 工程师（`ai-infra`）：前沿 · 硬件协同与调度前沿
- RAG 与搜索算法工程师（`rag-search`）：前沿 · 长上下文与检索的边界
- 数学与 AI 基础理论（`foundations`）：前沿 · 基础理论前沿

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

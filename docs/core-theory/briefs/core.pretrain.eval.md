# 写作简报 · 预训练评估与科学方法

- 主题 ID：`core.pretrain.eval`
- 所属方向：`core.pretrain` · 预训练与数据
- 主题页文件：`src/content/handbook/core/pretrain/eval.md`
- 单元目录：`src/content/handbook/core/pretrain/eval/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.pretrain.scaling, fnd.ml.statistics
- 相关主题：ev.eval.benchmarks, ev.eval.dynamic, ev.res.experiment, core.pretrain.frontier
- 方向调研笔记：`docs/core-theory/research/core.pretrain.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

预训练评估既包括验证损失与困惑度，也包括下游基准、上下文学习与缩放外推。基座模型评测需处理分词器可比性（bits-per-byte）、少样本提示、数据污染、指标不连续与大规模评测成本。方法学研究强调对照实验、多随机种子、受控数据与算力、开放检查点；MMLU、BIG-bench、HELM、HumanEval 及缩放律实验构成常用工具，但突现与 mirage 之争表明指标选择会改变结论。

## 本模块知识单元（按顺序写独立文件）

### 1. 损失、困惑度与跨分词器比较（`core.pretrain.eval.loss`）
- 文件：`src/content/handbook/core/pretrain/eval/loss.md`
- order：1
- 摘要：验证集交叉熵或困惑度是预训练最直接的指标，能平滑反映缩放趋势；但困惑度依赖分词器，不能跨词表直接比较。bits-per-byte 将损失按字节归一化，适合比较不同分词器；下游任务表现与验证损失通常相关但不完全一致，需同时报告。
- 必须覆盖的要点：
  - 验证损失是连续、低方差的缩放指标，适合拟合幂律
  - 困惑度等于交叉熵的指数形式，按 token 归一化，受分词器影响
  - bits-per-byte 按字节归一化，可跨分词器比较语言模型
  - 损失与下游任务相关但不一致，需配合多任务评测
- 绑定来源 ID：observational-scaling-2024、scalingtransfer-2021

### 2. 基座基准、少样本与生成评测（`core.pretrain.eval.benchmarks`）
- 文件：`src/content/handbook/core/pretrain/eval/benchmarks.md`
- order：2
- 摘要：基座模型常用 MMLU、BIG-bench、HELM 与 HumanEval 等评估知识与推理；GPT-3 推广少样本上下文学习评测，HELM 强调多场景与多指标。基准选择影响结论：多项选择易受格式与污染影响，生成任务需可执行验证或人工评审。
- 必须覆盖的要点：
  - MMLU 覆盖 57 个学科，是多任务知识的主要基准
  - BIG-bench 由社区构建，覆盖推理、数学、社会偏见等多样任务
  - HELM 强调多场景、多指标与整体评估，而非单一分数
  - HumanEval 用可执行单元测试评测代码生成，pass@k 反映采样成功率
- 绑定来源 ID：mmlu-2020、humaneval-2021

### 3. 方法学：突现、污染与指标选择（`core.pretrain.eval.methodology`）
- 文件：`src/content/handbook/core/pretrain/eval/methodology.md`
- order：3
- 摘要：缩放评估需区分真实能力提升与指标伪影：不连续指标会把平滑改善显示为突现，Mirage 指出这一点；基准污染会虚高分数；小样本方差与提示格式可改变排名。稳健做法包括多指标、多提示、置信区间、动态或私有测试集与受控数据去污染。
- 必须覆盖的要点：
  - 指标不连续或阈值化会把平滑能力改善误读为突现
  - 基准文本进入预训练会造成污染，需去污染与动态测试集
  - 少样本提示格式、选项顺序与温度会显著影响分数排名
  - 报告应包含置信区间、多种子与多个提示的敏感性分析
- 绑定来源 ID：emergent-2022、mirage-2023

### 4. 可复现预训练科学与开放模型（`core.pretrain.eval.science`）
- 文件：`src/content/handbook/core/pretrain/eval/science.md`
- order：4
- 摘要：研究预训练规律需要可控实验：固定数据与算力、扫描单一变量、公开检查点与训练日志。Pythia、OLMo、DCLM 等开放模型与数据填补了复现空白；观测缩放律用已有模型预测新模型，降低实验成本，但依赖模型池代表性。预训练科学仍需标准化报告与独立复现。
- 必须覆盖的要点：
  - Pythia 提供多规模、多检查点的开放训练序列，便于研究训练动态
  - OLMo 公开数据、代码、训练日志与检查点，支持端到端复现
  - DCLM 提供受控数据池与基线，便于比较数据策略
  - 观测缩放律与小型代理实验降低外推成本，但需校准代表性
- 绑定来源 ID：pythia-2023、olmo-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `mmlu-2020` · paper · 2020 · Measuring Massive Multitask Language Understanding — Hendrycks et al.；同行评议（ICLR 2021）；MMLU 多任务知识与少样本评测 https://arxiv.org/abs/2009.03300
- `bigbench-2022` · paper · 2022 · Beyond the Imitation Game: Quantifying and extrapolating the capabilities of language models — Srivastava et al.；预印本；BIG-bench 协作基准与规模外推 https://arxiv.org/abs/2206.04615
- `helm-2022` · paper · 2022 · Holistic Evaluation of Language Models — Liang et al.；预印本；HELM 多场景、多指标整体评估 https://arxiv.org/abs/2211.09110

单元绑定来源：
- `emergent-2022` · paper · 2022 · Emergent Abilities of Large Language Models — Wei et al.；预印本；讨论规模到达阈值后能力突现的观测 https://arxiv.org/abs/2206.07682
- `humaneval-2021` · paper · 2021 · Evaluating Large Language Models Trained on Code — Chen et al.；预印本；HumanEval 代码评测与 pass@k https://arxiv.org/abs/2107.03374
- `mirage-2023` · paper · 2023 · Are Emergent Abilities of Large Language Models a Mirage? — Schaeffer et al.；同行评议（NeurIPS 2023）；指出突现可能源于非线性/不连续指标 https://arxiv.org/abs/2304.15004
- `mmlu-2020` · paper · 2020 · Measuring Massive Multitask Language Understanding — Hendrycks et al.；同行评议（ICLR 2021）；MMLU 多任务知识与少样本评测 https://arxiv.org/abs/2009.03300
- `observational-scaling-2024` · paper · 2024 · Observational Scaling Laws and the Predictability of Language Model Performance — Ruan et al.；预印本；用少量模型观测外推能力，降低缩放实验成本 https://arxiv.org/abs/2405.10938
- `olmo-2024` · paper · 2024 · OLMo: Accelerating the Science of Language Models — Groeneveld et al.；预印本；开放数据、代码、日志与检查点的端到端语言模型 https://arxiv.org/abs/2402.00838
- `pythia-2023` · paper · 2023 · Pythia: A Suite for Analyzing Large Language Models Across Training and Scaling — Biderman et al.；预印本；多规模开放模型与训练检查点套件，用于研究训练动态 https://arxiv.org/abs/2304.01373
- `scalingtransfer-2021` · paper · 2021 · Scaling Laws for Transfer — Danny Hernandez et al.；预印本；迁移缩放律 https://arxiv.org/abs/2102.01293

## 技术演进上下文

- 阶段「当前主流」：当前基座训练通常包含：大规模清洗去重语料、数万亿 token 的自回归预训练、高质量与合成数据配比、长上下文 mid-training，以及 SFT 与 RLHF 后训练。缩放律（数据受限、推理感知、低精度）用于规划资源；开放模型报告（Llama 3、OLMo 2、DeepSeek-V3、Qwen3）成为可复现与审计的共同基础。（局限：高质量数据接近瓶颈，合成数据与低精度带来新风险，训练成本与能耗仍巨大。）
- 阶段「开放问题」：开放问题包括：高质量数据耗尽后，重复、合成与多模态数据的最优组合是什么，模型崩溃在何种条件下可避免？缩放律能否同时建模数据质量、分布偏移与 MoE 稀疏性，并可靠外推到新架构？在推理成本主导的部署下，训练最优与推理最优如何统一？怎样建立抗污染、可复现的基础模型评估与数据治理标准？（局限：实验成本高、数据与算力不可比，公开结果常有污染与选择性报告风险。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：核心阶段 · 并行训练与评估交付
- 大模型数据工程师（`data`）：核心阶段 · 数据管线系统与效果验证
- 大模型算法研究员（`researcher`）：进阶 · 科学产出与伦理
- AI 评估与安全工程师（`eval-safety`）：核心阶段 · 专项与领域评估
- 数学与 AI 基础理论（`foundations`）：前沿 · 跨领域开放问题

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

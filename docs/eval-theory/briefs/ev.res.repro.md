# 写作简报 · 可复现性与实验管理

- 主题 ID：`ev.res.repro`
- 所属方向：`ev.res` · 科学研究方法与实验理论
- 主题页文件：`src/content/handbook/eval/res/repro.md`
- 单元目录：`src/content/handbook/eval/res/repro/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.eng.python, ev.res.experiment
- 相关主题：ev.res.artifact, ev.res.stats, ev.eval.stats, sys.train.cluster, ev.res.integrity, ev.res.automation
- 方向调研笔记：`docs/eval-theory/research/ev.res.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

可复现性要求他人能依据公开信息重现数据、代码、环境与结果；可重复性（ replicability）与可推广性则分别对应新数据/新场景。主题覆盖随机种子与确定性、配置与版本控制、实验追踪、产物打包和可复现性危机；制度化清单和实验管理工具是主要对策。

## 本模块知识单元（按顺序写独立文件）

### 1. 随机性、种子与确定性（`ev.res.repro.determinism`）
- 文件：`src/content/handbook/eval/res/repro/determinism.md`
- order：1
- 摘要：复现实验先要控制随机性：设置 Python、NumPy、PyTorch、CUDA 种子，固定 dataloader 顺序与采样。GPU 原子操作、cuDNN、TF32、并行归约和多卡调度仍可导致非确定性；因此应区分逐位复现与统计复现，记录硬件和驱动版本，报告多次运行分布。
- 必须覆盖的要点：
  - 设置 Python/NumPy/PyTorch/CUDA 种子、worker 初始化与 dataloader 顺序
  - 非确定性来源：GPU 原子操作、cuDNN/TF32、并行归约与多卡调度
  - 逐位复现困难时，以多次运行的均值与区间做统计复现
  - 记录硬件、驱动、CUDA 与依赖版本，同代码在不同环境可得到不同结果
  - LLM 非确定性还包括 token 概率波动、低精度/并行与 API 版本或路由漂移；需重复运行与 token 概率审计
- 绑定来源 ID：pytorch-randomness、ml-repro-checklist、nondeterminism-token-2026、sglang-deterministic-blog

### 2. 配置、版本控制与数据快照（`ev.res.repro.config`）
- 文件：`src/content/handbook/eval/res/repro/config.md`
- order：2
- 摘要：代码、配置、超参、数据划分与依赖必须同一版本可追溯。配置应随代码版本化，命令与日志可重放；数据要记录哈希、版本与预处理脚本，避免数据漂移；模型、tokenizer 与评测集版本分别标注，防止错配和无意复用。
- 必须覆盖的要点：
  - 代码、配置、超参、数据划分与依赖环境一起版本化，形成单一可追溯快照
  - 数据记录哈希/版本、预处理脚本与划分种子，防止数据漂移与泄漏
  - 模型权重、tokenizer、评测集与提示模板分别标注版本
  - 命令日志与配置文件随实验保存，支持重放和审计
  - 配置快照需包含 harness 配置、容器镜像摘要、模型/数据版本；Agent 对比不披露 harness 即不可复现
- 绑定来源 ID：turing-way、wandb-docs、harness-disclosure-2026、oci-image-spec、dclm-2024

### 3. 实验追踪、运行台账与超参搜索（`ev.res.repro.tracking`）
- 文件：`src/content/handbook/eval/res/repro/tracking.md`
- order：3
- 摘要：实验追踪系统记录每个 run 的配置、指标曲线、系统资源、种子与产物。它支持分组对比、复现审计、超参搜索与团队协作；搜索空间、搜索预算与选择准则必须记录，避免只报告最佳尝试。还可将实验与最终论文、模型卡关联。
- 必须覆盖的要点：
  - 记录每次运行的配置、指标、资源、种子、代码版本与产物路径
  - 支持分组、标签、对比视图和实验审计；敏感数据需离线或自托管
  - 记录超参搜索空间、预算与选择规则，防止只报最好一次尝试
  - 把实验 run 与论文、模型卡、发布权重关联，形成可追溯链
  - 审计日志需支持自动复现评估：CORE-Bench/REPRO-Bench 式检查与人工复核结合，定位缺失产物
- 绑定来源 ID：wandb-docs、ml-repro-checklist、repro-assessment-llm-2026、corebench-2024、reprobench-2025

### 4. 可复现性危机、产物打包与制度改进（`ev.res.repro.crisis`）
- 文件：`src/content/handbook/eval/res/repro/crisis.md`
- order：4
- 摘要：大规模调查显示许多研究者经历过复现失败，原因包括数据和代码缺失、超参未记录、随机性与评测脚本差异。改进措施包括容器/锁文件、发布复现代码与原始输出、论文清单与 artifact 评审；还需区分统计复现、概念复现与外部效度。
- 必须覆盖的要点：
  - 调查证据显示复现失败普遍存在，代码/数据缺失与超参不全是主因
  - 环境打包用容器、锁文件与依赖清单，记录硬件与 CUDA 版本
  - 发布代码、评测脚本、原始输出和中间产物，或提供可复现实验包
  - 制度化：论文清单、artifact 评审、开放数据与预注册减少结构性偏差
  - 复现危机证据扩展到计算可复现性基准与 LLM 软件工程研究；需报告算力/能耗并区分可复现、可重复与可推广
- 绑定来源 ID：nature-repro-2016、neurips-paper-checklist、llm-se-repro-crisis-2025、corebench-2024、reprobench-2025、neurips-repro、power-hungry、replicability-social-science-llm-2026

### 5. 可复现性审计、确定性推理与能耗核算（`ev.res.repro.audit`）
- 文件：`src/content/handbook/eval/res/repro/audit.md`
- order：5
- 摘要：可复现性不只是发代码，还需要可执行环境、独立审计、确定性推理与资源或能耗披露。本单元覆盖计算可复现性基准（CORE-Bench、REPRO-Bench）、LLM 软件工程复现危机、token 级非确定性与确定性推理、harness 披露、容器/锁文件与算力/能耗核算。
- 必须覆盖的要点：
  - 独立审计：按产物（代码、数据、配置、日志、结果）清单复核，区分可复现、可重复与可推广
  - 计算可复现性基准：CORE-Bench 与 REPRO-Bench 用真实论文与沙箱任务测 Agent 能否复现，揭示自动复现的瓶颈
  - 非确定性：GPU 原子操作、并行归约、CUDA/cuDNN、低精度与批处理导致非逐位确定性；LLM API 还受版本、温度与路由影响
  - 确定性推理与 harness 披露：固定 kernel 与调度、记录模型快照与 harness 配置，Agent 对比必须报告 harness 否则不可复现
  - 产物与资源核算：容器镜像摘要、锁文件、依赖/硬件/CUDA 版本、数据哈希；报告训练或推理 FLOPs、GPU 小时、能耗与碳排放口径
- 绑定来源 ID：corebench-2024、reprobench-2025、llm-se-repro-crisis-2025、repro-assessment-llm-2026、nondeterminism-token-2026、harness-disclosure-2026、sglang-deterministic-blog、power-hungry、neurips-repro、oci-image-spec、mlperf-training、mlperf-inference

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `pytorch-randomness` · docs · 2024 · Reproducibility — PyTorch Documentation — PyTorch Contributors；官方文档；随机性与确定性控制 https://pytorch.org/docs/stable/notes/randomness.html
- `wandb-docs` · docs · 2024 · Weights & Biases Documentation — Weights & Biases；实验追踪与产物管理官方文档 https://docs.wandb.ai/
- `turing-way` · docs · 2024 · The Turing Way: A handbook for reproducible, ethical and collaborative data science — The Turing Way Community；开放可复现研究手册 https://the-turing-way.netlify.app/
- `corebench-2024` · paper · 2024 · CORE-Bench: Fostering the Credibility of Published Research Through a Computational Reproducibility Agent Benchmark — Zachary S. Siegel, Sayash Kapoor, Nitya Nadgir et al.；预印本（2024-09）；计算可复现性 Agent 基准 CORE-Bench https://arxiv.org/abs/2409.11363v2
- `reprobench-2025` · paper · 2025 · REPRO-Bench: Can Agentic AI Systems Assess the Reproducibility of Social Science Research? — Chuxuan Hu, Liyun Zhang, Yeji Lim et al.；同行评议（ACL 2025 Findings，abs comment）；评估 Agent 判断社会科学研究可复现性的基准 https://arxiv.org/abs/2507.18901v1
- `llm-se-repro-crisis-2025` · paper · 2025 · Large Language Models for Software Engineering: A Reproducibility Crisis — Mohammed Latif Siddiq, Arvin Islam-Gomes, Natalie Sekerak et al.；预印本（2025-11；comment 标注投稿 EMSE）；LLM 软件工程研究的可复现性危机 https://arxiv.org/abs/2512.00651v1
- `nondeterminism-token-2026` · paper · 2026 · Beyond Reproducibility: Token Probabilities Expose Large Language Model Nondeterminism — Tairan Fu, Gonzalo Martínez, Javier Conde et al.；同行评议期刊（IEEE TC 2026，journal_ref）；token 概率揭示 LLM 非确定性 https://arxiv.org/abs/2601.06118v1
- `harness-disclosure-2026` · paper · 2026 · Stop Comparing LLM Agents Without Disclosing the Harness — Yunbei Zhang, Janet Wang, Yingqiang Ge et al.；预印本（2026-05）；Agent 对比必须披露 harness，否则不可复现 https://arxiv.org/abs/2605.23950v1
- `repro-assessment-llm-2026` · paper · 2026 · Automated reproducibility assessments in the social and behavioral sciences using large language models — Tobias Holtdirk, Pietro Marcolongo, Anna Steinberg Schulten et al.；预印本（2026-06）；LLM 自动化评估社会与行为科学的可复现性 https://arxiv.org/abs/2606.13670v2
- `power-hungry` · paper · 2023 · Power Hungry Processing: Watts Driving the Cost of AI Deployment? — Luccioni et al.；同行评议（FAccT 2024）；推理能耗与任务差异测量 https://arxiv.org/abs/2311.16863
- `ml-repro-checklist` · docs · 2020 · NeurIPS 2020 ML Reproducibility Checklist — Joelle Pineau et al.；会议可复现性自查清单 https://www.cs.mcgill.ca/~jpineau/ReproducibilityChecklist.pdf
- `sglang-deterministic-blog` · blog · 2025 · Towards Deterministic Inference in SGLang and Reproducible RL Training — SGLang Team；确定性推理与可复现 RL 训练 https://lmsys.org/blog/2025-09-22-sglang-deterministic/
- `oci-image-spec` · standard · 2025 · Open Container Initiative Image Format Specification v1.1.1 — Open Container Initiative；标准；镜像 manifest、配置、层与内容寻址；v1.1.1（2025-03-03）；仓库主页 200，release 页本次请求超时 https://github.com/opencontainers/image-spec
- `dclm-2024` · paper · 2024 · DataComp-LM: In search of the next generation of training sets for language models — Li et al.；同行评议（NeurIPS 2024 Datasets & Benchmarks Track Poster）；DCLM 数据筛选与开放数据集（DCLM-BASELINE）及缩放分析 https://arxiv.org/abs/2406.11794
- `nature-repro-2016` · report · 2016 · 1,500 scientists lift the lid on reproducibility — Monya Baker；Nature 新闻调查（非同行评议研究）；可复现性危机证据 https://www.nature.com/articles/533452a
- `neurips-paper-checklist` · docs · 2024 · NeurIPS Paper Checklist — NeurIPS；会议论文自查清单 https://neurips.cc/public/guides/PaperChecklist
- `neurips-repro` · paper · 2020 · Improving Reproducibility in Machine Learning Research (A Report from the NeurIPS 2019 Reproducibility Program) — Joelle Pineau, Philippe Vincent-Lamarre, Koustuv Sinha, et al.；预印本；ML 可复现性报告 https://arxiv.org/abs/2003.12206
- `replicability-social-science-llm-2026` · paper · 2026 · Replicability, Reproducibility, and Robustness in Political and Social Science Research with Large Language Models — Joan C. Timoneda, Sebastián Vallejo Vera；预印本书章（2026-11）；LLM 在政治与社会科学中的可重复、可复现与稳健性 https://arxiv.org/abs/2611.06639v1
- `mlperf-training` · standard · 2025 · MLPerf Training Benchmark — MLCommons；行业基准规范（一手） https://mlcommons.org/benchmarks/training/
- `mlperf-inference` · standard · 2025 · MLPerf Inference: Datacenter Benchmark — MLCommons；行业基准规范（一手） https://mlcommons.org/benchmarks/inference-datacenter/

单元绑定来源：
- `corebench-2024` · paper · 2024 · CORE-Bench: Fostering the Credibility of Published Research Through a Computational Reproducibility Agent Benchmark — Zachary S. Siegel, Sayash Kapoor, Nitya Nadgir et al.；预印本（2024-09）；计算可复现性 Agent 基准 CORE-Bench https://arxiv.org/abs/2409.11363v2
- `dclm-2024` · paper · 2024 · DataComp-LM: In search of the next generation of training sets for language models — Li et al.；同行评议（NeurIPS 2024 Datasets & Benchmarks Track Poster）；DCLM 数据筛选与开放数据集（DCLM-BASELINE）及缩放分析 https://arxiv.org/abs/2406.11794
- `harness-disclosure-2026` · paper · 2026 · Stop Comparing LLM Agents Without Disclosing the Harness — Yunbei Zhang, Janet Wang, Yingqiang Ge et al.；预印本（2026-05）；Agent 对比必须披露 harness，否则不可复现 https://arxiv.org/abs/2605.23950v1
- `llm-se-repro-crisis-2025` · paper · 2025 · Large Language Models for Software Engineering: A Reproducibility Crisis — Mohammed Latif Siddiq, Arvin Islam-Gomes, Natalie Sekerak et al.；预印本（2025-11；comment 标注投稿 EMSE）；LLM 软件工程研究的可复现性危机 https://arxiv.org/abs/2512.00651v1
- `ml-repro-checklist` · docs · 2020 · NeurIPS 2020 ML Reproducibility Checklist — Joelle Pineau et al.；会议可复现性自查清单 https://www.cs.mcgill.ca/~jpineau/ReproducibilityChecklist.pdf
- `mlperf-inference` · standard · 2025 · MLPerf Inference: Datacenter Benchmark — MLCommons；行业基准规范（一手） https://mlcommons.org/benchmarks/inference-datacenter/
- `mlperf-training` · standard · 2025 · MLPerf Training Benchmark — MLCommons；行业基准规范（一手） https://mlcommons.org/benchmarks/training/
- `nature-repro-2016` · report · 2016 · 1,500 scientists lift the lid on reproducibility — Monya Baker；Nature 新闻调查（非同行评议研究）；可复现性危机证据 https://www.nature.com/articles/533452a
- `neurips-paper-checklist` · docs · 2024 · NeurIPS Paper Checklist — NeurIPS；会议论文自查清单 https://neurips.cc/public/guides/PaperChecklist
- `neurips-repro` · paper · 2020 · Improving Reproducibility in Machine Learning Research (A Report from the NeurIPS 2019 Reproducibility Program) — Joelle Pineau, Philippe Vincent-Lamarre, Koustuv Sinha, et al.；预印本；ML 可复现性报告 https://arxiv.org/abs/2003.12206
- `nondeterminism-token-2026` · paper · 2026 · Beyond Reproducibility: Token Probabilities Expose Large Language Model Nondeterminism — Tairan Fu, Gonzalo Martínez, Javier Conde et al.；同行评议期刊（IEEE TC 2026，journal_ref）；token 概率揭示 LLM 非确定性 https://arxiv.org/abs/2601.06118v1
- `oci-image-spec` · standard · 2025 · Open Container Initiative Image Format Specification v1.1.1 — Open Container Initiative；标准；镜像 manifest、配置、层与内容寻址；v1.1.1（2025-03-03）；仓库主页 200，release 页本次请求超时 https://github.com/opencontainers/image-spec
- `power-hungry` · paper · 2023 · Power Hungry Processing: Watts Driving the Cost of AI Deployment? — Luccioni et al.；同行评议（FAccT 2024）；推理能耗与任务差异测量 https://arxiv.org/abs/2311.16863
- `pytorch-randomness` · docs · 2024 · Reproducibility — PyTorch Documentation — PyTorch Contributors；官方文档；随机性与确定性控制 https://pytorch.org/docs/stable/notes/randomness.html
- `replicability-social-science-llm-2026` · paper · 2026 · Replicability, Reproducibility, and Robustness in Political and Social Science Research with Large Language Models — Joan C. Timoneda, Sebastián Vallejo Vera；预印本书章（2026-11）；LLM 在政治与社会科学中的可重复、可复现与稳健性 https://arxiv.org/abs/2611.06639v1
- `repro-assessment-llm-2026` · paper · 2026 · Automated reproducibility assessments in the social and behavioral sciences using large language models — Tobias Holtdirk, Pietro Marcolongo, Anna Steinberg Schulten et al.；预印本（2026-06）；LLM 自动化评估社会与行为科学的可复现性 https://arxiv.org/abs/2606.13670v2
- `reprobench-2025` · paper · 2025 · REPRO-Bench: Can Agentic AI Systems Assess the Reproducibility of Social Science Research? — Chuxuan Hu, Liyun Zhang, Yeji Lim et al.；同行评议（ACL 2025 Findings，abs comment）；评估 Agent 判断社会科学研究可复现性的基准 https://arxiv.org/abs/2507.18901v1
- `sglang-deterministic-blog` · blog · 2025 · Towards Deterministic Inference in SGLang and Reproducible RL Training — SGLang Team；确定性推理与可复现 RL 训练 https://lmsys.org/blog/2025-09-22-sglang-deterministic/
- `turing-way` · docs · 2024 · The Turing Way: A handbook for reproducible, ethical and collaborative data science — The Turing Way Community；开放可复现研究手册 https://the-turing-way.netlify.app/
- `wandb-docs` · docs · 2024 · Weights & Biases Documentation — Weights & Biases；实验追踪与产物管理官方文档 https://docs.wandb.ai/

## 技术演进上下文

- 阶段「核心瓶颈」：可复现性危机集中暴露：代码与数据缺失、超参和随机种子未记录、依赖环境漂移、评测脚本不一致；同时 p-hacking、HARKing、只在最佳种子或最佳数据集上报告结果，以及 LLM 算力对比不公平（预算/数据/调参次数不匹配）使结论难以累积。（局限：补做复现成本高、激励不足；论文页数限制和激烈竞赛进一步压缩方法披露。）
- 阶段「技术突破」：制度化工具出现：NeurIPS ML 可复现性清单与论文 checklist、实验追踪（W&B）与配置版本化、PyTorch 随机性文档、OSF 预注册、开放数据与 artifact 评审。模型卡、数据卡与系统卡把用途、偏差、许可和版本记录标准化；bootstrap 与误差棒成为评估报告惯例。（局限：清单可能流于形式，私有模型/数据无法完全开放；模型卡和系统卡未必被下游真正阅读或验证。）
- 阶段「当前主流」：主流研究实践包括：预注册分析计划（或实验登记）、配对/分层 bootstrap 置信区间、效应量与功效报告、多重比较校正、固定随机种子与多次运行、公开代码/数据/提示、使用实验追踪和论文清单；AI 论文普遍附模型卡或系统卡，评估强调误差棒和污染控制。（局限：执行质量参差，计算与隐私限制让完全开放困难；统计规范在会议之间仍不统一。）
- 阶段「前沿探索」：2025–2026 前沿关注缩放律外推的可信度与拟合 uncertainties、LLM 辅助系统综述与文献筛选的风险、Agent 自动化实验的可审计性、模型评估的可复现性（私有 API 与版本漂移）、数据许可与双重用途审查，以及在开放科学与安全控制之间建立分级发布规范。（局限：自动化研究与 LLM 辅助综述带来幻觉引用、选择性综合与责任归属问题，尚无成熟标准。）
- 阶段「开放问题」：开放问题包括：小规模缩放律在何种区间、指标与数据分布下能可靠外推到前沿规模；如何为 LLM 驱动的研究自动化建立可审计的假设—证据链与复现标准；模型卡/数据卡是否真正改变下游风险决策；以及双重用途研究与开放科学之间如何制定可操作的发布阈值与审查流程。（局限：这些问题涉及方法学、激励结构与制度设计，缺少跨学科长期数据与统一评估。）

## 岗位路径出现位置

- 大模型数据工程师（`data`）：先修知识
- 大模型算法研究员（`researcher`）：核心阶段 · 研究流程与科学交付
- AI Infra 工程师（`ai-infra`）：进阶 · 集群运维与研究
- AI 评估与安全工程师（`eval-safety`）：进阶 · 研究质量与证据
- 数学与 AI 基础理论（`foundations`）：进阶 · 评估、因果与科学方法

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

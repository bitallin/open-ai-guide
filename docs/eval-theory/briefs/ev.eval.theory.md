# 写作简报 · 评估理论、指标与基准设计

- 主题 ID：`ev.eval.theory`
- 所属方向：`ev.eval` · 模型与 Agent 评估
- 主题页文件：`src/content/handbook/eval/eval/theory.md`
- 单元目录：`src/content/handbook/eval/eval/theory/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.ml.statistics
- 相关主题：ev.eval.benchmarks, ev.eval.stats, core.pretrain.eval, ev.res.method
- 方向调研笔记：`docs/eval-theory/research/ev.eval.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

评估理论回答“测什么、怎么量化、结论能推多远”：把模型能力、对齐和安全转化为带误差的测量，需要区分构念效度、指标选择、聚合方式和基准生命周期。核心争论是基准分数能否预测真实部署表现，以及指标饱和、数据污染与排行榜博弈如何侵蚀测量有效性。

## 本模块知识单元（按顺序写独立文件）

### 1. 构念、效度与可操作性定义（`ev.eval.theory.construct`）
- 文件：`src/content/handbook/eval/eval/theory/construct.md`
- order：1
- 摘要：评估的第一步不是选指标，而是明确要测的心理或行为构念，并给出可操作定义。构念效度决定基准能否代表“推理”“对齐”或“可靠性”，其威胁来自任务捷径、构念漂移和测量方式与部署场景的错位。
- 必须覆盖的要点：
  - 构念效度：基准分数必须对应所称能力构念，需区分内容效度、预测效度和表面效度
  - 操作化定义：把推理、对齐等抽象概念拆成可观测任务、提示模板、评分规则与容差
  - 构念边界：能力、对齐与鲁棒性是不同维度，高 benchmark 分数不能推出部署可靠
  - 效度威胁：任务捷径、格式学习、训练集泄露与构念漂移都会让分数虚高或失去意义
  - 构念效度可审计化：基准审计检查覆盖、难度分层、可判定性与效度证据（BetterBench），把「测什么」落到可复核清单
- 绑定来源 ID：eval-survey-2023、evalsafetygap-2026、betterbench-2024、benchmarks-as-software-2026、leaderboard-illusion-2025

### 2. 指标族、聚合方式与校准（`ev.eval.theory.metrics`）
- 文件：`src/content/handbook/eval/eval/theory/metrics.md`
- order：2
- 摘要：不同任务需要不同指标：分类与抽取常用准确率、EM、F1，代码用 pass@k，开放生成用胜率或评分。聚合方式（micro/macro）、类别权重和概率校准同样决定结论，忽略校准会让“很自信但错误”的模型看起来更强。
- 必须覆盖的要点：
  - 指标选择：分类/抽取用 accuracy、EM、F1，代码用 pass@k，开放生成用成对胜率或 rubric 评分
  - 聚合加权：micro 按样本加权，macro 按任务或类别等权，会改变排名与公平性解释
  - 概率校准：ECE、Brier 与置信度—准确率曲线衡量模型是否“知道自己不知道”
  - 指标饱和与分辨率：接近上限后区分度下降，需更难任务、连续指标或误差棒配合
  - LLM 校准应联合报告 ECE/Brier、置信度—准确率曲线与弃答，并需外部验证；题目标定（IRT）可降低估计方差
- 绑定来源 ID：helm-2022、eval-survey-2023、errorbars-2024、tinybenchmarks-2024、fairness-irt-2024、abstentionbench-2025

### 3. 基准生命周期、污染与设计原则（`ev.eval.theory.lifecycle`）
- 文件：`src/content/handbook/eval/eval/theory/lifecycle.md`
- order：3
- 摘要：基准有从提出、被刷榜到污染和饱和的生命周期。好的基准设计要在覆盖面、难度分层、可自动判定、抗污染与可复现之间平衡，并通过版本化、私有留出和统计功率规划延长寿命，避免排行榜沦为噪声排序。
- 必须覆盖的要点：
  - 生命周期：基准经历提出、被针对性优化、污染或饱和、退役或动态化几个阶段
  - 设计原则：覆盖面、难度分层、可自动判定、抗污染、可复现与成本可控
  - 统计功效：题目数少时置信区间很宽，微小分数差往往落在噪声内，不应塑造单一榜首叙事
  - 版本与留出：固定数据划分、公开版本号并保留 held-out/private 测试集
  - 基准生命周期可审计：BetterBench 的质量准则、Leaderboard Illusion 的数据访问不对称、Benchmarks as Software 的持续维护
- 绑定来源 ID：helm-2022、evalsafetygap-2026、betterbench-2024、benchmark-contamination-survey-2024、leaderboard-illusion-2025、benchmarks-as-software-2026

### 4. 分数之外：成本、鲁棒性与安全权衡（`ev.eval.theory.scores`）
- 文件：`src/content/handbook/eval/eval/theory/scores.md`
- order：4
- 摘要：真实评估不能只看单一准确率，还需报告延迟、token 成本、工具调用次数、分布偏移下的鲁棒性以及过度拒答。多目标之间常有冲突，应该用 Pareto 前沿或分维度报告表达权衡，而不是压成一个综合分掩盖风险。
- 必须覆盖的要点：
  - 成本指标：延迟、输入输出 token、工具调用次数、上下文长度与并发资源都是评估条件
  - 鲁棒性：分布偏移、对抗扰动、格式与多语言变化下的方差应与主指标一起报告
  - 安全权衡：拒答率、误拒率与 helpfulness 必须同时度量，过度安全本身是效能损失
  - 多目标表达：使用 Pareto 前沿、分维度表格与场景权重，而非一个不透明的综合分
  - 过度拒答与弃答是成本/安全权衡的独立度量，应与误拒率、覆盖率一起报告
- 绑定来源 ID：helm-2022、evalsafetygap-2026、or-bench-2024、xstest-2023、abstentionbench-2025

### 5. 评测工程、版本化与可复现性（`ev.eval.theory.repro`）
- 文件：`src/content/handbook/eval/eval/theory/repro.md`
- order：5
- 摘要：评估结论依赖评测框架、提示模板、解码参数、tokenizer、数据版本、评分脚本与运行环境。可复现评测需固定并公开这些条件，使用统一 harness、版本化数据与评分器，区分公开榜、私有留出与凭据化评测，并把预注册与原始输出纳入报告。
- 必须覆盖的要点：
  - 评测框架（lm-evaluation-harness、HELM、Inspect、lighteval）统一任务配置、提示、few-shot、解码与聚合，但框架版本差异会改变分数
  - 可复现清单：代码、数据、模型、评分器版本、提示模板、种子、温度、tokenizer、运行环境与原始输出
  - 基准作为软件需持续维护：题目修复、版本号、弃用与迁移说明；BetterBench 给出基准设计与报告最佳实践
  - 私有/凭据化评测与公开榜透明度不同，需公开审计流程、利益冲突与数据访问政策（Leaderboard Illusion）
  - 评测基础设施与复现协议归本单元，发布门禁、在线回放与业务 SLO 归 app.product.eval
- 绑定来源 ID：lm-eval-harness-docs、lighteval-docs、inspect-docs、helm-2022、betterbench-2024、benchmarks-as-software-2026、leaderboard-illusion-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `eval-survey-2023` · survey · 2023 · A Survey on Evaluation of Large Language Models — Yupeng Chang et al.；综述；同行评议 https://arxiv.org/abs/2307.03109
- `helm-2022` · paper · 2022 · Holistic Evaluation of Language Models — Liang et al.；同行评议（TMLR 2023）；HELM 多场景、多指标整体评估 https://arxiv.org/abs/2211.09110
- `evalsafetygap-2026` · survey · 2026 · EvalSafetyGap: A Hybrid Survey and Conceptual Framework for LLM Evaluation-Safety Failures — Buğra Alperen Uluırmak et al.；2026 预印本综述（373 项研究）；证据尚待同行评议 https://arxiv.org/abs/2606.30219
- `betterbench-2024` · paper · 2024 · BetterBench: Assessing AI Benchmarks, Uncovering Issues, and Establishing Best Practices — Anka Reuel, Amelia Hardy, Chandler Smith et al.；NeurIPS 2024 Spotlight；BetterBench 审计多个 AI 基准并给出设计与报告最佳实践 https://arxiv.org/abs/2411.12990v1
- `leaderboard-illusion-2025` · paper · 2025 · The Leaderboard Illusion — Shivalika Singh, Yiyang Nan, Alex Wang et al.；同行评议（NeurIPS 2025 Datasets & Benchmarks）；Leaderboard Illusion 分析排行榜数据访问不对称、私有测试与排名博弈 https://arxiv.org/abs/2504.20879v2
- `benchmarks-as-software-2026` · paper · 2026 · Benchmarks as Software: Terminal-Bench and the Case for Continuous Benchmarks — E. Kelly Buchanan, Crystal Zhou, Scott W. Linderman et al.；预印本（2026）；将终端 Agent 基准视为持续维护的软件，讨论防污染与版本化评估 https://arxiv.org/abs/2611.08417v1
- `errorbars-2024` · paper · 2024 · Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations — Evan Miller；预印本；评估误差棒与统计方法 https://arxiv.org/abs/2411.00640
- `tinybenchmarks-2024` · paper · 2024 · tinyBenchmarks: evaluating LLMs with fewer examples — Felipe Maia Polo, Lucas Weber, Leshem Choshen et al.；ICML 2024；tinyBenchmarks 用 IRT 与锚题估计减少评测样本量并给出误差控制 https://arxiv.org/abs/2402.14992v2
- `fairness-irt-2024` · paper · 2024 · Fairness Evaluation with Item Response Theory — Ziqi Xu, Sevvandi Kandanaarachchi, Cheng Soon Ong et al.；同行评议（WWW 2025；arXiv 2024）；用项目反应理论（IRT）做公平性评估与题目难度/区分度建模；正文将其作为个体公平性评估类比，不作为 LLM 基准跨群体 DIF 的直接证据 https://arxiv.org/abs/2411.02414v1
- `abstentionbench-2025` · paper · 2025 · AbstentionBench: Reasoning LLMs Fail on Unanswerable Questions — Polina Kirichenko, Mark Ibrahim, Kamalika Chaudhuri et al.；同行评议（NeurIPS 2025）；不可回答问题上的弃答能力评测，推理模型表现弱 https://arxiv.org/abs/2506.09038v1
- `benchmark-contamination-survey-2024` · survey · 2024 · Benchmark Data Contamination of Large Language Models: A Survey — Cheng Xu, Shuhao Guan, Derek Greene et al.；预印本综述（2024）；系统梳理 LLM 基准数据污染的来源、检测与缓解 https://arxiv.org/abs/2406.04244v1
- `or-bench-2024` · paper · 2024 · OR-Bench: An Over-Refusal Benchmark for Large Language Models — Justin Cui, Wei-Lin Chiang, Ion Stoica et al.；ICML 2025；OR-Bench 过度拒答基准，区分有害与貌似有害的良性请求 https://arxiv.org/abs/2405.20947v5
- `xstest-2023` · paper · 2023 · XSTest: A Test Suite for Identifying Exaggerated Safety Behaviours in Large Language Models — Paul Röttger et al.；同行评议；过度拒答评测套件 https://arxiv.org/abs/2308.01263
- `lm-eval-harness-docs` · docs · 2026 · Language Model Evaluation Harness — EleutherAI；官方文档/仓库（2026 访问）；统一评测脚本、任务配置、模型后端与版本化复现规范 https://github.com/EleutherAI/lm-evaluation-harness
- `lighteval-docs` · docs · 2026 · Lighteval: a lightweight LLM evaluation toolkit — Hugging Face；官方文档/仓库（2026 访问）；轻量评测工具链与 Hugging Face 排行榜评测后端 https://github.com/huggingface/lighteval
- `inspect-docs` · docs · 2024 · Inspect: Framework for Large Language Model Evaluations — UK AI Security Institute；官方文档/开源框架；任务、求解器与评分器抽象 https://inspect.aisi.org.uk/

单元绑定来源：
- `abstentionbench-2025` · paper · 2025 · AbstentionBench: Reasoning LLMs Fail on Unanswerable Questions — Polina Kirichenko, Mark Ibrahim, Kamalika Chaudhuri et al.；同行评议（NeurIPS 2025）；不可回答问题上的弃答能力评测，推理模型表现弱 https://arxiv.org/abs/2506.09038v1
- `benchmark-contamination-survey-2024` · survey · 2024 · Benchmark Data Contamination of Large Language Models: A Survey — Cheng Xu, Shuhao Guan, Derek Greene et al.；预印本综述（2024）；系统梳理 LLM 基准数据污染的来源、检测与缓解 https://arxiv.org/abs/2406.04244v1
- `benchmarks-as-software-2026` · paper · 2026 · Benchmarks as Software: Terminal-Bench and the Case for Continuous Benchmarks — E. Kelly Buchanan, Crystal Zhou, Scott W. Linderman et al.；预印本（2026）；将终端 Agent 基准视为持续维护的软件，讨论防污染与版本化评估 https://arxiv.org/abs/2611.08417v1
- `betterbench-2024` · paper · 2024 · BetterBench: Assessing AI Benchmarks, Uncovering Issues, and Establishing Best Practices — Anka Reuel, Amelia Hardy, Chandler Smith et al.；NeurIPS 2024 Spotlight；BetterBench 审计多个 AI 基准并给出设计与报告最佳实践 https://arxiv.org/abs/2411.12990v1
- `errorbars-2024` · paper · 2024 · Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations — Evan Miller；预印本；评估误差棒与统计方法 https://arxiv.org/abs/2411.00640
- `eval-survey-2023` · survey · 2023 · A Survey on Evaluation of Large Language Models — Yupeng Chang et al.；综述；同行评议 https://arxiv.org/abs/2307.03109
- `evalsafetygap-2026` · survey · 2026 · EvalSafetyGap: A Hybrid Survey and Conceptual Framework for LLM Evaluation-Safety Failures — Buğra Alperen Uluırmak et al.；2026 预印本综述（373 项研究）；证据尚待同行评议 https://arxiv.org/abs/2606.30219
- `fairness-irt-2024` · paper · 2024 · Fairness Evaluation with Item Response Theory — Ziqi Xu, Sevvandi Kandanaarachchi, Cheng Soon Ong et al.；同行评议（WWW 2025；arXiv 2024）；用项目反应理论（IRT）做公平性评估与题目难度/区分度建模；正文将其作为个体公平性评估类比，不作为 LLM 基准跨群体 DIF 的直接证据 https://arxiv.org/abs/2411.02414v1
- `helm-2022` · paper · 2022 · Holistic Evaluation of Language Models — Liang et al.；同行评议（TMLR 2023）；HELM 多场景、多指标整体评估 https://arxiv.org/abs/2211.09110
- `inspect-docs` · docs · 2024 · Inspect: Framework for Large Language Model Evaluations — UK AI Security Institute；官方文档/开源框架；任务、求解器与评分器抽象 https://inspect.aisi.org.uk/
- `leaderboard-illusion-2025` · paper · 2025 · The Leaderboard Illusion — Shivalika Singh, Yiyang Nan, Alex Wang et al.；同行评议（NeurIPS 2025 Datasets & Benchmarks）；Leaderboard Illusion 分析排行榜数据访问不对称、私有测试与排名博弈 https://arxiv.org/abs/2504.20879v2
- `lighteval-docs` · docs · 2026 · Lighteval: a lightweight LLM evaluation toolkit — Hugging Face；官方文档/仓库（2026 访问）；轻量评测工具链与 Hugging Face 排行榜评测后端 https://github.com/huggingface/lighteval
- `lm-eval-harness-docs` · docs · 2026 · Language Model Evaluation Harness — EleutherAI；官方文档/仓库（2026 访问）；统一评测脚本、任务配置、模型后端与版本化复现规范 https://github.com/EleutherAI/lm-evaluation-harness
- `or-bench-2024` · paper · 2024 · OR-Bench: An Over-Refusal Benchmark for Large Language Models — Justin Cui, Wei-Lin Chiang, Ion Stoica et al.；ICML 2025；OR-Bench 过度拒答基准，区分有害与貌似有害的良性请求 https://arxiv.org/abs/2405.20947v5
- `tinybenchmarks-2024` · paper · 2024 · tinyBenchmarks: evaluating LLMs with fewer examples — Felipe Maia Polo, Lucas Weber, Leshem Choshen et al.；ICML 2024；tinyBenchmarks 用 IRT 与锚题估计减少评测样本量并给出误差控制 https://arxiv.org/abs/2402.14992v2
- `xstest-2023` · paper · 2023 · XSTest: A Test Suite for Identifying Exaggerated Safety Behaviours in Large Language Models — Paul Röttger et al.；同行评议；过度拒答评测套件 https://arxiv.org/abs/2308.01263

## 技术演进上下文

- 阶段「问题背景」：早期 NLP 与 ML 以单一任务指标衡量模型，如分类准确率、翻译 BLEU 和问答 EM。随着任务扩张，研究者发现单指标既无法覆盖泛化、鲁棒性和安全，也难以比较不同模型设定；于是需要更系统的评估问题：究竟测什么、用什么任务、如何聚合。（局限：任务与指标碎片化，缺少对能力构念、评测协议和统计不确定性的统一认识。）
- 阶段「理论基础」：测量学与心理测量提供构念效度、信度与操作化定义；统计推断给出抽样误差、置信区间和假设检验。HELM 等将多场景、多指标与统一协议引入语言模型评估，强调准确率之外还要报告校准、鲁棒性、公平性与效率，从而奠定“评估是测量系统”的基础。（局限：构念与代理指标仍难对齐，多指标体系带来的多重比较与解释负担尚未解决。）
- 阶段「早期方法」：大规模静态基准成为主流：MMLU 测学科知识，GSM8K 与 MATH 测数学推理，HumanEval 与 MBPP 测代码，BIG-bench 覆盖多样任务，TruthfulQA 测真实性。固定题库、统一提示和自动评分让跨模型比较变得便宜、可复现，推动了排行榜与快速迭代。（局限：公开题库很快被训练数据吸收，题目饱和、领域偏英语、格式敏感与任务捷径开始削弱测量。）
- 阶段「核心瓶颈」：排行榜竞速带来三重症结：测试题泄露或改写进入训练数据造成污染；模型针对基准提示和格式优化而非真实能力；小样本与单次运行的分数差异落在噪声内。同时开放生成缺少唯一答案，传统 n-gram 指标与人类判断相关性有限，人评昂贵且主观。（局限：静态基准可信度下降，换题又损失纵向可比性；人工评估成本高并引入标注者偏差。）
- 阶段「前沿探索」：2025–2026 研究聚焦评估—安全共同失效：LLM 裁判的心理测量与难例结构、长文与多轮可靠性、Agent 轨迹与动态环境、抗污染实时基准、私有集审计与“误差棒+配对检验”的标准化。EvalSafetyGap 等综述指出基准分数、奖励与安全指标提升并不必然对应真实能力的改善。（局限：新基准与裁判更新快、可比性弱，许多 2026 结果尚为预印本，需独立复现与外部效度证据。）
- 阶段「开放问题」：开放问题包括：基准分数对真实部署成功率的预测效度有多大；LLM 裁判在长文、多轮、跨语言与安全边界上如何达到可复现人类水平；动态评估如何兼顾抗污染与跨时间可比；Agent 评估如何同时刻画终态、过程安全与成本；以及排行榜选择偏差下的统计报告规范。（局限：这些问题缺少跨领域长期验证数据与统一标准，短期难以形成稳定结论。）

## 岗位路径出现位置

- 大模型数据工程师（`data`）：先修知识
- 大模型后训练工程师（`posttraining`）：先修知识
- 大模型算法研究员（`researcher`）：进阶 · 评估计量
- 多模态算法工程师（`multimodal`）：先修知识
- RAG 与搜索算法工程师（`rag-search`）：进阶 · 搜索评估科学
- Agent 应用工程师（`agent-app`）：先修知识
- Agent Harness 工程师（`agent-harness`）：先修知识
- AI 评估与安全工程师（`eval-safety`）：核心阶段 · 评估理论与统计
- 对齐与可解释性研究员（`alignment-research`）：先修知识
- 具身智能算法工程师（`embodied`）：先修知识
- 数学与 AI 基础理论（`foundations`）：进阶 · 评估、因果与科学方法

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

# 写作简报 · 动态、自适应与抗污染评估

- 主题 ID：`ev.eval.dynamic`
- 所属方向：`ev.eval` · 模型与 Agent 评估
- 主题页文件：`src/content/handbook/eval/eval/dynamic.md`
- 单元目录：`src/content/handbook/eval/eval/dynamic/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：ev.eval.benchmarks
- 相关主题：core.pretrain.dedup, ev.eval.stats, ev.eval.theory, ev.eval.judge
- 方向调研笔记：`docs/eval-theory/research/ev.eval.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

固定测试集会被训练数据记忆、题目复述与排行榜过拟合逐步污染。动态与抗污染评估通过定期换题、私有测试集、时间切分和自适应测试维持测量有效性，代表工作有 LiveBench、ARC-AGI 私有集与污染检测协议；代价是可比性、可审计性和成本下降。

## 本模块知识单元（按顺序写独立文件）

### 1. 数据污染的类型与检测（`ev.eval.dynamic.contamination`）
- 文件：`src/content/handbook/eval/eval/dynamic/contamination.md`
- order：1
- 摘要：污染指测试题以原样、改写或模式泄露方式进入训练或调优数据。常见检测包括 n-gram/语义重叠、时间切分、canary 字符串与成员推断；污染会使分数虚高、模型间不可比，并掩盖真实泛化差距。
- 必须覆盖的要点：
  - 污染来源：预训练抓取测试题、指令微调泄露、公开榜单反馈驱动的迭代过拟合
  - 检测手段：n-gram 与语义近似重叠、canary 字符串、时间切分与成员推断审计
  - 评估后果：分数虚高、能力估计偏置、不同模型因训练数据不同而失去可比性
  - 缓解路径：私有留出、定期换题、按知识截止时间设窗口并记录数据血缘
  - 污染检测方法包括 n-gram/语义重叠、canary、时间切分、成员推断与泄露审计；LiveBench 是污染受限基准而非检测方法
- 绑定来源 ID：evalsafetygap-2026、livebench-2024、benchmark-contamination-survey-2024、benchmark-leakage-2024、benchleaking-2026、contamination-2023

### 2. 私有测试集与时间切分（`ev.eval.dynamic.private`）
- 文件：`src/content/handbook/eval/eval/dynamic/private.md`
- order：2
- 摘要：私有测试集只对评测方开放，使模型团队无法针对题目训练；时间切分则只用模型知识截止之后发布的数据。ARC-AGI 的私有留出与时间窗口设计是代表；其代价是外部难以复查、评测成本上升以及依赖可信第三方。
- 必须覆盖的要点：
  - 私有集仅向评测方开放，模型团队不可见题目和答案，降低针对性训练与污染
  - ARC-AGI 用抽象推理任务与私有留出设计衡量新任务泛化；ARC-AGI-2 延续私有测试集与效率约束
  - 时间切分只使用模型知识截止之后发布的数据，检验真实分布外泛化
  - 代价：外部不可复查、成本高，榜单公信力依赖审计流程、利益冲突披露与第三方托管
- 绑定来源 ID：arcagi-2019、livebench-2024、arcagi2-2025、leaderboard-illusion-2025、benchmarks-as-software-2026

### 3. 动态刷新与自适应测试（`ev.eval.dynamic.live`）
- 文件：`src/content/handbook/eval/eval/dynamic/live.md`
- order：3
- 摘要：动态基准定期从近期竞赛、论文、新闻或合成流程生成新题，以缩短题目公开到被针对优化的时间。自适应测试则依据模型表现选择下一题，用更少样本估计能力；两者都要求固定版本、抽样算法与评分协议，否则分数无法比较。
- 必须覆盖的要点：
  - LiveBench 从近期竞赛、论文与新闻等来源自动生成题目并定期换题，限制提前记忆
  - 自适应测试按答题表现选择题目，用更少样本估计能力，依赖题目难度标定与 IRT（tinyBenchmarks、Deep CAT）
  - 动态难度生成会引入选择偏差与不可复现，需公开算法、抽样策略与版本号
  - 换题必须验证题目可解、答案唯一与评分脚本稳定，否则噪声被误读为能力变化
- 绑定来源 ID：livebench-2024、evalsafetygap-2026、tinybenchmarks-2024、deep-cat-2025、fairness-irt-2024

### 4. 动态评估的边界、可比性与代价（`ev.eval.dynamic.limits`）
- 文件：`src/content/handbook/eval/eval/dynamic/limits.md`
- order：4
- 摘要：动态评估并非免费午餐：题目漂移破坏纵向比较，频繁更新引入抽样误差，私有评测也可能出现评审与发布博弈。稳健做法是组合静态核心、动态补充、私有留出和人工抽检，并为所有差异报告置信区间。
- 必须覆盖的要点：
  - 更新频率与可比性冲突：换题后历史分数无法直接对照，需维护锚题与桥接设计
  - 每次更新都引入抽样误差，应报告置信区间并尽量使用同题集配对比较
  - 公开榜单激励刷榜，私有评测也难免评测方与模型方的信息不对称和策略博弈
  - 推荐组合：稳定核心基准、定期动态集、私有留出和大规模人工抽检并行
  - 排行榜存在数据访问不对称与私有测试博弈（Leaderboard Illusion），基准应作为持续维护软件并做生命周期审计
- 绑定来源 ID：livebench-2024、errorbars-2024、leaderboard-illusion-2025、benchmarks-as-software-2026、betterbench-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `livebench-2024` · paper · 2024 · LiveBench: A Challenging, Contamination-Limited LLM Benchmark — Colin White et al.；同行评议；抗污染动态基准 https://arxiv.org/abs/2406.19314
- `arcagi-2019` · paper · 2019 · On the Measure of Intelligence — François Chollet；预印本；ARC-AGI 与智能度量 https://arxiv.org/abs/1911.01547
- `evalsafetygap-2026` · survey · 2026 · EvalSafetyGap: A Hybrid Survey and Conceptual Framework for LLM Evaluation-Safety Failures — Buğra Alperen Uluırmak et al.；2026 预印本综述（373 项研究）；证据尚待同行评议 https://arxiv.org/abs/2606.30219
- `arcagi2-2025` · paper · 2025 · ARC-AGI-2: A New Challenge for Frontier AI Reasoning Systems — Francois Chollet, Mike Knoop, Gregory Kamradt et al.；预印本（2025）；ARC-AGI-2 抽象推理新挑战，延续私有留出与效率约束的测量设计 https://arxiv.org/abs/2505.11831v2
- `benchmark-contamination-survey-2024` · survey · 2024 · Benchmark Data Contamination of Large Language Models: A Survey — Cheng Xu, Shuhao Guan, Derek Greene et al.；预印本综述（2024）；系统梳理 LLM 基准数据污染的来源、检测与缓解 https://arxiv.org/abs/2406.04244v1
- `benchmark-leakage-2024` · paper · 2024 · Benchmarking Benchmark Leakage in Large Language Models — Ruijie Xu, Zengzhi Wang, Run-Ze Fan et al.；预印本（2024）；Benchmark Leakage 研究基准题泄露检测与影响，提出测试集保护建议 https://arxiv.org/abs/2404.18824v1
- `leaderboard-illusion-2025` · paper · 2025 · The Leaderboard Illusion — Shivalika Singh, Yiyang Nan, Alex Wang et al.；同行评议（NeurIPS 2025 Datasets & Benchmarks）；Leaderboard Illusion 分析排行榜数据访问不对称、私有测试与排名博弈 https://arxiv.org/abs/2504.20879v2
- `benchmarks-as-software-2026` · paper · 2026 · Benchmarks as Software: Terminal-Bench and the Case for Continuous Benchmarks — E. Kelly Buchanan, Crystal Zhou, Scott W. Linderman et al.；预印本（2026）；将终端 Agent 基准视为持续维护的软件，讨论防污染与版本化评估 https://arxiv.org/abs/2611.08417v1
- `tinybenchmarks-2024` · paper · 2024 · tinyBenchmarks: evaluating LLMs with fewer examples — Felipe Maia Polo, Lucas Weber, Leshem Choshen et al.；ICML 2024；tinyBenchmarks 用 IRT 与锚题估计减少评测样本量并给出误差控制 https://arxiv.org/abs/2402.14992v2
- `deep-cat-2025` · paper · 2025 · Deep Computerized Adaptive Testing — Jiguang Li, Robert Gibbons, Veronika Rockova；Psychometrika 2026（2025 预印本）；深度计算机化自适应测试，采用贝叶斯稀疏多维 IRT 与双深度 Q 学习选题（神经网络用于选题策略，而非能力/响应模型） https://arxiv.org/abs/2502.19275v4
- `benchleaking-2026` · paper · 2026 · Benchleaking Is Accelerating: Benchmark contamination has worsened sharply in the past month -- from post-training down to pre-training base models — Yiwei Qin et al.；预印本；基准泄漏从后训练升级到预训练基座，区分 benchleaking 与 benchmaxxing（arXiv API 核验） https://arxiv.org/abs/2611.21315
- `contamination-2023` · paper · 2023 · Investigating Data Contamination in Modern Benchmarks for Large Language Models — Xu et al.；同行评议（NAACL 2024；arXiv 2023）；基准污染检测与影响分析 https://arxiv.org/abs/2311.09783
- `fairness-irt-2024` · paper · 2024 · Fairness Evaluation with Item Response Theory — Ziqi Xu, Sevvandi Kandanaarachchi, Cheng Soon Ong et al.；同行评议（WWW 2025；arXiv 2024）；用项目反应理论（IRT）做公平性评估与题目难度/区分度建模；正文将其作为个体公平性评估类比，不作为 LLM 基准跨群体 DIF 的直接证据 https://arxiv.org/abs/2411.02414v1
- `errorbars-2024` · paper · 2024 · Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations — Evan Miller；预印本；评估误差棒与统计方法 https://arxiv.org/abs/2411.00640
- `betterbench-2024` · paper · 2024 · BetterBench: Assessing AI Benchmarks, Uncovering Issues, and Establishing Best Practices — Anka Reuel, Amelia Hardy, Chandler Smith et al.；NeurIPS 2024 Spotlight；BetterBench 审计多个 AI 基准并给出设计与报告最佳实践 https://arxiv.org/abs/2411.12990v1

单元绑定来源：
- `arcagi-2019` · paper · 2019 · On the Measure of Intelligence — François Chollet；预印本；ARC-AGI 与智能度量 https://arxiv.org/abs/1911.01547
- `arcagi2-2025` · paper · 2025 · ARC-AGI-2: A New Challenge for Frontier AI Reasoning Systems — Francois Chollet, Mike Knoop, Gregory Kamradt et al.；预印本（2025）；ARC-AGI-2 抽象推理新挑战，延续私有留出与效率约束的测量设计 https://arxiv.org/abs/2505.11831v2
- `benchleaking-2026` · paper · 2026 · Benchleaking Is Accelerating: Benchmark contamination has worsened sharply in the past month -- from post-training down to pre-training base models — Yiwei Qin et al.；预印本；基准泄漏从后训练升级到预训练基座，区分 benchleaking 与 benchmaxxing（arXiv API 核验） https://arxiv.org/abs/2611.21315
- `benchmark-contamination-survey-2024` · survey · 2024 · Benchmark Data Contamination of Large Language Models: A Survey — Cheng Xu, Shuhao Guan, Derek Greene et al.；预印本综述（2024）；系统梳理 LLM 基准数据污染的来源、检测与缓解 https://arxiv.org/abs/2406.04244v1
- `benchmark-leakage-2024` · paper · 2024 · Benchmarking Benchmark Leakage in Large Language Models — Ruijie Xu, Zengzhi Wang, Run-Ze Fan et al.；预印本（2024）；Benchmark Leakage 研究基准题泄露检测与影响，提出测试集保护建议 https://arxiv.org/abs/2404.18824v1
- `benchmarks-as-software-2026` · paper · 2026 · Benchmarks as Software: Terminal-Bench and the Case for Continuous Benchmarks — E. Kelly Buchanan, Crystal Zhou, Scott W. Linderman et al.；预印本（2026）；将终端 Agent 基准视为持续维护的软件，讨论防污染与版本化评估 https://arxiv.org/abs/2611.08417v1
- `betterbench-2024` · paper · 2024 · BetterBench: Assessing AI Benchmarks, Uncovering Issues, and Establishing Best Practices — Anka Reuel, Amelia Hardy, Chandler Smith et al.；NeurIPS 2024 Spotlight；BetterBench 审计多个 AI 基准并给出设计与报告最佳实践 https://arxiv.org/abs/2411.12990v1
- `contamination-2023` · paper · 2023 · Investigating Data Contamination in Modern Benchmarks for Large Language Models — Xu et al.；同行评议（NAACL 2024；arXiv 2023）；基准污染检测与影响分析 https://arxiv.org/abs/2311.09783
- `deep-cat-2025` · paper · 2025 · Deep Computerized Adaptive Testing — Jiguang Li, Robert Gibbons, Veronika Rockova；Psychometrika 2026（2025 预印本）；深度计算机化自适应测试，采用贝叶斯稀疏多维 IRT 与双深度 Q 学习选题（神经网络用于选题策略，而非能力/响应模型） https://arxiv.org/abs/2502.19275v4
- `errorbars-2024` · paper · 2024 · Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations — Evan Miller；预印本；评估误差棒与统计方法 https://arxiv.org/abs/2411.00640
- `evalsafetygap-2026` · survey · 2026 · EvalSafetyGap: A Hybrid Survey and Conceptual Framework for LLM Evaluation-Safety Failures — Buğra Alperen Uluırmak et al.；2026 预印本综述（373 项研究）；证据尚待同行评议 https://arxiv.org/abs/2606.30219
- `fairness-irt-2024` · paper · 2024 · Fairness Evaluation with Item Response Theory — Ziqi Xu, Sevvandi Kandanaarachchi, Cheng Soon Ong et al.；同行评议（WWW 2025；arXiv 2024）；用项目反应理论（IRT）做公平性评估与题目难度/区分度建模；正文将其作为个体公平性评估类比，不作为 LLM 基准跨群体 DIF 的直接证据 https://arxiv.org/abs/2411.02414v1
- `leaderboard-illusion-2025` · paper · 2025 · The Leaderboard Illusion — Shivalika Singh, Yiyang Nan, Alex Wang et al.；同行评议（NeurIPS 2025 Datasets & Benchmarks）；Leaderboard Illusion 分析排行榜数据访问不对称、私有测试与排名博弈 https://arxiv.org/abs/2504.20879v2
- `livebench-2024` · paper · 2024 · LiveBench: A Challenging, Contamination-Limited LLM Benchmark — Colin White et al.；同行评议；抗污染动态基准 https://arxiv.org/abs/2406.19314
- `tinybenchmarks-2024` · paper · 2024 · tinyBenchmarks: evaluating LLMs with fewer examples — Felipe Maia Polo, Lucas Weber, Leshem Choshen et al.；ICML 2024；tinyBenchmarks 用 IRT 与锚题估计减少评测样本量并给出误差控制 https://arxiv.org/abs/2402.14992v2

## 技术演进上下文

- 阶段「核心瓶颈」：排行榜竞速带来三重症结：测试题泄露或改写进入训练数据造成污染；模型针对基准提示和格式优化而非真实能力；小样本与单次运行的分数差异落在噪声内。同时开放生成缺少唯一答案，传统 n-gram 指标与人类判断相关性有限，人评昂贵且主观。（局限：静态基准可信度下降，换题又损失纵向可比性；人工评估成本高并引入标注者偏差。）
- 阶段「技术突破」：多线突破出现：LiveBench 与私有 ARC-AGI 以定期换题、时间切分和私有留出对抗污染；MT-Bench、Chatbot Arena、G-Eval 把人类偏好与 LLM 裁判规模化；SWE-bench、WebArena、τ-bench 将评估从问答推进到真实仓库、网站与多轮工具任务；评估误差棒与 bootstrap 让分数带置信区间。（局限：LLM 裁判有位置、冗长和自我偏好；Agent 评估昂贵、环境脆弱且轨迹难复现；动态基准跨时间不可直接比较。）
- 阶段「方法分化」：评估分化为多条并行路线：静态基准与动态抗污染评估；人工盲评与 LLM-as-a-Judge；单轮生成指标与 Agent 终态/pass^k 评测；通用能力榜与领域/安全专项评估。每条路线各有交换：标准化程度、成本、真实性与可解释性不同，不能彼此替代。（局限：路线之间缺乏统一校准与外部效度验证，跨基准分数和跨裁判结论难以换算。）
- 阶段「前沿探索」：2025–2026 研究聚焦评估—安全共同失效：LLM 裁判的心理测量与难例结构、长文与多轮可靠性、Agent 轨迹与动态环境、抗污染实时基准、私有集审计与“误差棒+配对检验”的标准化。EvalSafetyGap 等综述指出基准分数、奖励与安全指标提升并不必然对应真实能力的改善。（局限：新基准与裁判更新快、可比性弱，许多 2026 结果尚为预印本，需独立复现与外部效度证据。）
- 阶段「开放问题」：开放问题包括：基准分数对真实部署成功率的预测效度有多大；LLM 裁判在长文、多轮、跨语言与安全边界上如何达到可复现人类水平；动态评估如何兼顾抗污染与跨时间可比；Agent 评估如何同时刻画终态、过程安全与成本；以及排行榜选择偏差下的统计报告规范。（局限：这些问题缺少跨领域长期验证数据与统一标准，短期难以形成稳定结论。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：前沿 · 数据墙、计算最优与合成数据
- 大模型数据工程师（`data`）：前沿 · 数据配方与合成数据的可扩展性
- 大模型后训练工程师（`posttraining`）：进阶 · 评估与数据飞轮
- 大模型算法研究员（`researcher`）：进阶 · 评估计量
- RAG 与搜索算法工程师（`rag-search`）：前沿 · Agentic 检索与证据
- LLM 应用工程师（`llm-app`）：前沿 · 长上下文、检索与记忆的边界
- AI 评估与安全工程师（`eval-safety`）：核心阶段 · 评估方法与人类校准

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

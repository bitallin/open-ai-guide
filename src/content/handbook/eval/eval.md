---
uid: ev.eval
kind: branch
title: 模型与 Agent 评估
description: 从构念效度、指标族与基准生命周期出发，覆盖静态/动态基准、人评与 LLM 裁判、生成与 RAG 质量、Agent 多轮任务与安全红队评估，以及评测统计不确定性，建立可信测量的完整方法体系。
reviewed: "2026-12-25"
status: published
---

## 这个方向回答什么问题

「这个模型比那个模型强」几乎总是过度陈述。我们真正能观测到的是一组有限样本、有限预算下生成的输出与评分：一份基准的子集、一个提示模板、一个裁判模型、一次解码采样、一个人群有限的标注者样本。**分数是估计量，不是能力本身**；它带有抽样方差、裁判偏差、题目污染、提示敏感性与排行榜选择偏差。本方向要回答的是：如何把「推理」「对齐」「可靠性」「 Agent 能力」这些抽象构念变成可操作、可证伪、带误差的测量？在什么条件下一个基准分数可以外推到真实部署？什么时候测到的只是格式学习、数据污染或裁判偏好？

因此本方向覆盖五组相互依存的问题：

1. **测什么（构念与效度）**：如何定义构念、操作化任务、评分规则与容差，区分内容效度、构念效度与预测效度？指标族（准确率、EM、F1、pass@k、胜率、rubric 评分）与聚合方式（micro/macro）、校准（ECE、Brier）如何改变结论？
2. **用什么测（基准与评测形态）**：静态基准（知识、数学、代码、事实性、整体多指标）、动态与抗污染评估（私有留出、时间切分、自适应测试）、人评与标注一致性、LLM-as-a-Judge、开放生成质量、检索/RAG、Agent 多轮任务与安全红队；它们各自测量什么、弱点是什么？
3. **谁来判（裁判与标注）**：人类评审量表、kappa/ICC 一致性、盲评与随机化；LLM 裁判的模板、偏差、校准、效度边界与 RLAIF 反馈回路；如何做裁判元评估与多裁判聚合？
4. **误差有多大、能推多远（统计推断）**：把基准题、运行与标注者视为抽样单元，用 bootstrap、配对检验、McNemar、多重比较校正、效应量与功效分析估计不确定性；如何避免把噪声排序当成能力差异？
5. **如何让评估可信且可持续（基准生命周期与工程）**：基准从提出、刷榜、污染与饱和到退役的生命周期；如何组合静态核心、动态集、私有留出与人工抽检？评测流水线、harness 与证据记录如何保证可复现？

本方向不负责训练算法、系统实现或 Agent 工程细节，而是为这些领域提供「如何知道它有效、可靠、危险」的测量语言。

## 知识树：十二个主题的分工与依赖

本方向由十二个主题构成，沿着「理论 → 基准 → 抗污染 → 人/裁判 → 生成与领域 → Agent/具身与安全 → 统计 → 长上下文与上下文工程」的顺序展开。各主题的分工与边界如下：

| 主题 | 核心问题 | 主要单元与边界 |
| --- | --- | --- |
| [评估理论、指标与基准设计](topic:ev.eval.theory) | 测什么、怎么量化、基准为什么会失效？ | 构念与效度、指标族与聚合/校准、基准生命周期与污染设计原则、成本与鲁棒性/安全权衡。只讲测量学，不展开具体基准清单 |
| [静态基准与能力测量](topic:ev.eval.benchmarks) | 知识、数学、代码、事实性与整体能力用什么固定题集测？ | MMLU/ARC/BIG-bench、GSM8K/MATH/BBH、HumanEval/MBPP/SWE-bench、TruthfulQA/SimpleQA、HELM 多场景多指标。只讲静态基准设计，动态与 Agent 归后续主题 |
| [动态、自适应与抗污染评估](topic:ev.eval.dynamic) | 题目泄露与刷榜后，如何维持测量有效性？ | 污染类型与检测、私有集与时间切分、动态刷新与自适应测试、动态评估的可比性代价与组合策略 |
| [人评、标注一致性与盲评](topic:ev.eval.human) | 人类偏好如何可靠地采集和聚合？ | 量表与 rubric、Cohen/Fleiss κ 与 ICC、盲评/位置随机化与 Bradley-Terry、众包/专家偏差与质量控制 |
| [LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge) | 用模型当裁判，何时可信？ | 评分/成对/参考范式、位置/冗长/自我/格式偏差、一致性与校准、效度边界与 RLAIF 反馈回路（裁判的元评估归此） |
| [生成质量评估](topic:ev.eval.generation) | 开放生成没有唯一答案，如何分维度评？ | 忠实性/事实性/有用性/连贯性分解、FActScore 与 SimpleQA、黑盒/白盒幻觉检测、rubric 与指令遵循、自动指标边界 |
| [Agent 与多轮任务评估](topic:ev.eval.agent) | 多步交互、工具调用与终态任务怎么评？ | τ-bench/WebArena/OSWorld/GAIA 等环境基准、pass^k 可靠性、轨迹与过程质量、预算/成本与部分完成 |
| [具身智能评测与安全评估](topic:ev.eval.embodied) | 机器人策略在仿真/真机/现场怎么测，如何形成安全证据？ | 仿真任务套件与泛化/统计功效、真机现场自主/HIL/干预/聚类/序贯、安全关键故障注入/PPV/停止距离/人机协作与安全案例；只讲具身测量，安全机制归物理安全/Agent 安全 |
| [检索与 RAG 评估](topic:ev.eval.rag) | 检索质量与生成质量如何分开诊断？ | Recall@k/MRR/nDCG 与 BEIR/MTEB、RAGAS 系列忠实性/上下文指标、ARES/RAGChecker 组件归因、领域/多跳/噪声与生产监控 |
| [安全与红队评估](topic:ev.eval.safety) | 如何测量有害输出、越狱与误拒？ | 风险分类与威胁模型、HarmBench/JailbreakBench 标准化、人工/模型/自动化红队、ASR/拒答率/安全裁判与口径 |
| [统计显著性与不确定性](topic:ev.eval.stats) | 分数差异是真实效应还是噪声？ | 抽样方差与 bootstrap 置信区间、配对检验/McNemar/置换、多重比较与排行榜偏差、效应量/方差分解/功效与报告规范 |
| [长上下文、上下文工程与多会话评估](topic:ev.eval.context) | 窗口变大就等于能处理长上下文吗？记忆与成本如何评？ | 有效长度与位置效应（RULER/NoLiMa/LongBench v2/∞Bench/BABILong）、注意力/KV 缓存成本、上下文压缩与检索/流式权衡、多会话与动态异步环境（Gaia2） |

**先修结构**：`ev.eval.theory` 是入口，依赖 `fnd.ml.statistics`（抽样、偏差-方差与区间）；`benchmarks`、`dynamic`、`human`、`stats` 直接依赖理论；`judge` 依赖 `human`（人评是裁判的金标准）；`generation` 与 `agent` 依赖理论与供应链（`generation` 依赖 `core.reasoning.limits`，`agent` 关联 `agt.harness.eval`）；`rag` 依赖 `generation`；`safety` 依赖理论与 `core.posttrain.behavior`。`context` 依赖 `theory` 与 `generation`，并与 `dynamic`、`agent` 在长时程/多会话评测上相连。统计主题为前面所有主题提供不确定性语言，同时自身依赖 `fnd.ml.statistics`。

**与相邻领域的边界**：预训练损失与缩放评估归 [预训练评估与科学方法](topic:core.pretrain.eval)；后训练配方与能力回退评估归 [后训练评估与能力回退](topic:core.posttrain.eval)；多模态模型的具体基准（MMMU、POPE 等）归 [多模态评估、偏差与安全](topic:core.mm.eval)；应用层的评测门禁与在线实验归 [应用评估与质量门禁](topic:app.product.eval) 与 [检索与 RAG 评估](topic:app.rag.eval)；Agent harness 的可观测性与性能评估归 [Harness 评估与可观测性](topic:agt.harness.eval)；多智能体系统评估归 [多 Agent 评估](topic:agt.multi.eval)；安全攻击/防御机制本身归 [AI 安全、对齐与可解释性](branch:ev.safe)，本方向只讲安全「如何测量」。同一方法在基础学科的数学推导归 [模型评估与统计推断](topic:fnd.ml.statistics)。

## 在技术演进主线中的位置

完整演进见 [模型与 Agent 评估演进主线](story:ev.eval)。主线可以概括为五个阶段：

**第一阶段：任务基准与单一准确率（2018–2021）。** AI2 的 ARC（[ARC](source:arc-2018)）用小学科学题挑战检索式问答，MMLU（[MMLU](source:mmlu-2020)）以 57 学科选择题建立知识基线，GSM8K（[GSM8K](source:cobbe-2021-verifier)）、MATH（[MATH](source:math-2021)）、HumanEval（[HumanEval](source:humaneval-2021)）与 MBPP（[MBPP](source:mbpp-2021)）把数学与代码变成可自动判定的基准；TruthfulQA（[TruthfulQA](source:truthfulqa-2021)）与 BIG-bench（[BIG-bench](source:bigbench-2022)）扩展了事实性与任务多样性。HELM（[HELM](source:helm-2022)）率先主张多场景、多指标、统一协议，而不是单一排行榜。

**第二阶段：饱和、污染与动态抗污染（2022–2024）。** 固定测试集被训练数据记忆与针对性优化侵蚀，Benchmark 生命周期问题浮现：MMLU 等接近饱和、提示格式敏感、榜单分数与真实用途脱节。LiveBench（[LiveBench](source:livebench-2024)，ICLR 2025）从近期竞赛、论文与新闻生成并定期换题，ARC-AGI 强调私有留出与分布外泛化（[ARC-AGI](source:arcagi-2019)），时间切分与 n-gram/语义污染检测成为常见审计手段。动态化提高了抗污染性，却引入抽样误差、纵向不可比与审计依赖。

**第三阶段：人评、LLM 裁判与开放生成（2023–2024）。** MT-Bench 与 Chatbot Arena（[MT-Bench](source:mtbench-2023)，NeurIPS 2023）用 LLM 裁判与大众两两偏好规模化评估开放回答；G-Eval（[G-Eval](source:geval-2023)）引入思维链与表单评分。很快，位置、长度、自我偏好被系统记录（[Fair Evaluators](source:fair-evaluators-2023)，ACL 2024；[Self-Preference](source:self-preference-2024)，NeurIPS 2024）。开放生成侧，FActScore（[FActScore](source:factscore-2023)）把长文拆成原子事实，SelfCheckGPT（[SelfCheckGPT](source:selfcheckgpt-2023)）用多次采样一致性检测幻觉，HaluEval（[HaluEval](source:halueval-2023)）提供幻觉正负例，RAGAS（[RAGAS](source:ragas-2023)）与 ARES（[ARES](source:ares-2023)）把 RAG 评估拆成检索与生成维度。

**第四阶段：Agent 环境评估、RAG 归因与统计严格化（2024–2026）。** 评测对象从单轮文本转向交互式环境：τ-bench（[τ-bench](source:taubench-2024)，ICLR 2025）用数据库终态与 pass^k 衡量多轮工具-用户任务，WebArena（[WebArena](source:webarena-2023)）、OSWorld（[OSWorld](source:osworld-2024)）、GAIA（[GAIA](source:gaia-2023)）与 AgentBench（[AgentBench](source:agentbench)）覆盖网页、桌面、通用助手与多环境；RAGChecker（[RAGChecker](source:ragchecker-2024)）与 CRAG（[CRAG](source:crag-benchmark-2024)）把端到端错误分解为 claim 与领域/多跳条件。统计上，Adding Error Bars（[Error Bars](source:errorbars-2024)）主张把题目与解码随机性纳入抽样、报告区间与配对检验；安全红队获得 HarmBench（[HarmBench](source:harmbench-2024)）与 JailbreakBench（[JailbreakBench](source:jailbreakbench-2024)）等标准化行为集与判定协议。

**第五阶段：可信测量、裁判心理学与前沿能力（2024–2026）。** 研究重心从「又一个大基准」转向「测量本身是否可信」：LLM 裁判的心理测量分析（[Psychometric Judge](source:psychometric-judge-2026)）、软件工程评审中的裁判实证（[SE-Judge](source:se-judge-2025)）、动态评估的误差棒、基准审计与元评估、人评标注一致性；前沿难题基准（GPQA、FrontierMath、Humanity's Last Exam、ARC-AGI-2）与危险能力评估把测量从知识/技能推向专家级推理与风险边界；Agent 评测开始联合报告成功率、pass^k、过程安全、成本与延迟。争议集中在：难题分数能否预测部署、裁判能否替代人评、动态与私有集如何兼顾审计与可比、危险能力评估是否会被策略性行为规避。

贯穿演进的核心张力是**可复现 vs 抗污染、规模化 vs 效度、行为分数 vs 真实能力**。每一次评测范式创新都是对旧基准失效的回应，也都带来新的偏差——这正是评估理论、统计与基准生命周期必须同时存在的原因。

## 先修、关联与岗位路线

本方向的硬先修是 [模型评估与统计推断](topic:fnd.ml.statistics)（抽样分布、置信区间、假设检验与多重比较），进入生成与安全主题还需要 [推理边界与忠实性](topic:core.reasoning.limits)、[行为控制与安全后训练](topic:core.posttrain.behavior)。学习 `ev.eval.judge` 前需了解 [人评、标注一致性与盲评](topic:ev.eval.human)；学习 `ev.eval.rag` 前需了解 [生成质量评估](topic:ev.eval.generation)；学习 `ev.eval.agent` 时需能查阅 [Harness 评估与可观测性](topic:agt.harness.eval) 与 [多 Agent 评估](topic:agt.multi.eval) 的工程口径，但本方向只讲评估方法学；学习 `ev.eval.context` 时需了解 [高效序列建模与长上下文架构](topic:core.arch.efficient) 中的注意力复杂度与 KV 缓存，以及 [上下文工程](topic:app.prompt.context) 的压缩与检索策略，但本方向只讲测量与成本评估。

**跨域关联**：`ev.eval.theory` 与 `ev.res.method`（可证伪性与预注册）互为基础；`ev.eval.stats` 与 `ev.res.stats` 的区别是本方向聚焦「LLM 评测的抽样单位、配对题集、解码随机性与排行榜」而 `ev.res.stats` 聚焦研究方法学与效应量报告；`ev.eval.safety` 与 `ev.safe.attack`/`ev.safe.defense` 的区别是本方向定义威胁模型、攻击预算与成功判据，安全方向讲攻击/防御机制；`ev.eval.judge` 与 `ev.safe.science`（可扩展监督）在「用模型评估模型」上交汇但问题不同（裁判偏差 vs 监督者弱于被监督者）；`ev.eval.agent` 与 `agt.harness.eval` 分别回答「如何测量 Agent 能力」与「如何在 harness 中记录/回放指标」。

**岗位路线**：本方向是 [AI 评估与安全工程师](path:eval-safety) 的核心（阶段一评估理论与统计、阶段二评估方法与人类校准、阶段三专项与领域评估）；是 [对齐与可解释性研究员](path:alignment-research) 的方法学基础（`ev.eval.theory`、`ev.eval.benchmarks`、`ev.eval.judge`、`ev.eval.agent`）；也是 [大模型算法研究员](path:researcher) 进阶「评估计量」与 [LLM 应用工程师](path:llm-app)、[Agent 应用工程师](path:agent-app) 质量门禁的理论来源。

## 学习路线与学习成果

**路线 A（系统学习，适合评估工程师）**：先读 [评估理论、指标与基准设计](topic:ev.eval.theory) 建立构念效度、指标与生命周期语言；再读 [静态基准与能力测量](topic:ev.eval.benchmarks) 与 [动态、自适应与抗污染评估](topic:ev.eval.dynamic)，理解「为什么基准会失效」；接着读 [人评、标注一致性与盲评](topic:ev.eval.human) 与 [LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge)，掌握人类与模型裁判；然后读 [生成质量评估](topic:ev.eval.generation)、[检索与 RAG 评估](topic:ev.eval.rag) 与 [Agent 与多轮任务评估](topic:ev.eval.agent)，进入领域评估；再读 [安全与红队评估](topic:ev.eval.safety) 与 [统计显著性与不确定性](topic:ev.eval.stats)，用统计与安全口径回看所有分数；最后读 [长上下文、上下文工程与多会话评估](topic:ev.eval.context) 把长度、记忆与成本纳入测量。

**路线 B（按问题切入）**：榜单分数涨了但线上失败 → 先查 [评估理论、指标与基准设计](topic:ev.eval.theory) 的构念效度与聚合，再查 [动态、自适应与抗污染评估](topic:ev.eval.dynamic) 的污染与饱和；人评和裁判结论不一致 → 读 [人评、标注一致性与盲评](topic:ev.eval.human) 与 [LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge)；RAG 答案错但检索 recall 高 → 读 [检索与 RAG 评估](topic:ev.eval.rag) 的检索/生成归因；Agent 单次成功但上线不稳定 → 读 [Agent 与多轮任务评估](topic:ev.eval.agent) 的 pass^k、轨迹与成本；安全报告 ASR 很高或很低 → 读 [安全与红队评估](topic:ev.eval.safety) 的成功判据与裁判；两个模型差 0.8 分该不该发版 → 读 [统计显著性与不确定性](topic:ev.eval.stats) 的区间、配对检验与功效；窗口标称 1M 但长文任务仍失败 → 读 [长上下文、上下文工程与多会话评估](topic:ev.eval.context) 的有效长度、位置效应与记忆设计。

**路线 C（研究复现）**：对每个基准追问样本量、题目来源、划分时间、提示/解码、裁判模型与版本、聚合方式与置信区间；对每篇预印本检查其是否报告失败案例、成本与数据污染审计；尝试从小样本复算一个指标及其区间，判断结论是否超出数据支撑。

完成本方向后，应具备五类可观察能力：① 能为一个构念写出操作化定义、任务抽样、指标与效度威胁清单；② 能复算 Recall@k/MRR/nDCG、ECE、pass@k/pass^k、bootstrap 区间、McNemar 与多重比较校正；③ 能设计并诊断人评协议与 LLM 裁判校准实验（偏差、盲评、多裁判聚合）；④ 能为生成/RAG/Agent 任务设计分维度、含过程与成本的评估方案；⑤ 能定义安全红队的威胁模型、攻击预算与 ASR/误拒口径，并给出结论的适用边界。

## 研究前沿与开放问题

当前（2024–2026）的前沿集中在以下争议与开放问题：

1. **基准饱和、污染与预测效度**：静态基准快速饱和并被训练数据污染，动态/私有基准提高抗污染性却降低可比性与可审计性。GPQA、FrontierMath、Humanity's Last Exam、ARC-AGI-2 等前沿难题基准是否测到可迁移能力，仍需与真实部署相关性的纵向证据；公开基准的「分数—效用」关系缺乏统一报告标准。
2. **LLM-as-a-Judge 的效度与心理测量**：位置、长度、自我偏好与格式偏差已有充分证据，裁判与人类的总体一致率不能替代难例结构与校准分析。裁判用于 RLAIF 时形成反馈回路，可能放大长度与讨好偏好。裁判元评估（JudgeBench/RewardBench 等）与多裁判聚合、人工抽检的统计保证仍是开放问题。
3. **Agent 评估的可靠性与成本**：pass^k 揭示了多轮任务稳定性远低于单次成功率；环境基准的版本、模拟用户、工具集与终态判定差异影响可比性；成功率、过程安全、预算截断与 token/工具成本如何联合报告尚无共识。
4. **动态/私有评估的治理**：私有测试集与第三方托管可降低污染，但引入评估方与模型方的信息不对称与策略博弈；换题后的桥接设计、锚题与抽样误差需要更成熟的统计方案。
5. **评测统计与排行榜**：配对结构、题目难度方差、解码随机性和选择偏差需要 bootstrap/置换/层级模型处理；排行榜榜首常落在统计并列区间。如何把区间、效应量与预注册纳入评审与发布门禁，是实践与研究的共同缺口。
6. **安全与危险能力评估**：红队成功率的定义（有害内容、可操作细节、政策违反）差异极大；多语言、多模态、多轮与自适应攻击会改变 ASR；安全分类器与风险裁判自身的假阳性/假阴性需要审计；危险能力评估面临评估意识、沙袋与策略性表现的挑战。
7. **评测可复现性与基础设施**：评测 harness、提示模板、答案抽取、随机种子与数据集版本共同决定结果；论文报告的评测配置常不完整，导致复现差异。评测审计与可复现清单尚在形成中。

上述问题没有统一答案；正文按证据类型（预印本/同行评议/会议/技术报告）条件化呈现，不把单次最佳结果当规律。

## 检查方式与阅读顺序

**推荐顺序**：先读 [评估理论、指标与基准设计](topic:ev.eval.theory) 与 [静态基准与能力测量](topic:ev.eval.benchmarks)，建立测量语言；再读 [动态、自适应与抗污染评估](topic:ev.eval.dynamic) 与 [统计显著性与不确定性](topic:ev.eval.stats) 理解基准为何失效与如何量化误差；随后读 [人评、标注一致性与盲评](topic:ev.eval.human) 与 [LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge)；然后按兴趣读 [生成质量评估](topic:ev.eval.generation)、[检索与 RAG 评估](topic:ev.eval.rag)、[Agent 与多轮任务评估](topic:ev.eval.agent)、[安全与红队评估](topic:ev.eval.safety) 与 [长上下文、上下文工程与多会话评估](topic:ev.eval.context)。

**自检方式**：① 任选一个主题，复述其核心构念、至少两个指标的公式与成立条件；② 独立复算一个手算示例（如 κ、ECE、nDCG、pass^k、bootstrap 区间或 ASR 的 Wilson 区间）；③ 指出该主题至少三个失效条件与反例；④ 对一篇 2024–2026 的基准/裁判论文，核对数据集规模、指标分母、裁判配置、数据划分与证据类型，给出「结论可外推到什么范围」的一段判断。完成一个主题后，用其导论页的单元分工表检查是否理解相邻单元的边界；完成本方向后，尝试为一个真实产品设计包含静态核心、动态补充、人评抽检、裁判校准与统计区间的完整评测方案。

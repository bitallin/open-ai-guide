# 强化学习工程师 · 调研日志

- 调研日期：2026-12-26
- 方法：通过企业官方 Greenhouse/Ashby ATS API、企业官方招聘页面与腾讯招聘接口直接抓取并逐条复核 30 条 A 级岗位原文；通过 arXiv API 核验 10 条新增来源元数据（标题、作者、年份、arXiv ID）；与 2024–2026 官方技术报告、综述、预印本及开源训练系统文档交叉建模。搜索摘要、第三方招聘聚合页、薪资传闻与单一公司年限/地点不外推为行业通用条件。
- 证据样本：Anthropic 11、OpenAI 4、Cohere 4、Thinking Machines 4、Mercor 3、Scale AI 1、Tencent 腾讯 3（共 30 条）。
- 已知限制：样本集中于美国头部模型实验室/AI 公司与腾讯；未覆盖其他中国模型实验室与应用公司、欧洲/日韩/印度、传统行业甲方、独角兽、公共部门与高校逐岗样本；不以样本推算薪资、录取率、学历或地域门槛。

## 1. A 级岗位证据（逐条可核验）

| ID | 组织 | 岗位原文 | 职责信号 | 特定条件（不外推为行业标准） | URL |
| --- | --- | --- | --- | --- | --- |
| J-RL-01 | Anthropic | Research Engineer / Research Scientist, RL Frontiers | 研究 RL 随模型规模、上下文长度与算力如何扩展；开发下一代架构/RL 算法并推到前沿规模；构建性能/成本模型；诊断训练动力学、发散与吞吐回归。 | 跨研究与工程；前沿规模 RL 与性能建模；SF。 | [https://job-boards.greenhouse.io/anthropic/jobs/5438044008](https://job-boards.greenhouse.io/anthropic/jobs/5438044008) |
| J-RL-02 | Anthropic | Research Engineer, RL Engineering | 拥有并改进核心 RL 训练系统（编排、环境、训练、推理、评估）；实现稳定、快速、可测试的新训练方法；profiling/benchmark；调试大规模分布式故障。 | Python/大型 ML 代码库；JAX/PyTorch；大规模 RL/预训练/后训练系统经验。 | [https://job-boards.greenhouse.io/anthropic/jobs/4952051008](https://job-boards.greenhouse.io/anthropic/jobs/4952051008) |
| J-RL-03 | Anthropic | Research Engineer / Performance Engineer, RL Distributed Systems | 设计/运行运行在规模上的分布式 RL 系统：调度与放置、数据移动、海量沙箱环境、存储/checkpoint、网络、容错、自动扩缩与可观测性。 | 通用分布式系统性能工程；跨层定位当前瓶颈。 | [https://job-boards.greenhouse.io/anthropic/jobs/5438030008](https://job-boards.greenhouse.io/anthropic/jobs/5438030008) |
| J-RL-04 | Anthropic | Research Engineer, Machine Learning (Reinforcement Learning) | RL 研究覆盖计算机使用、代码生成、基础 RL、可扩展 RL 基础设施与推理能力；与对齐/红队和产品训练团队协作。 | 多个 RL 子团队；研究与工程并重。 | [https://job-boards.greenhouse.io/anthropic/jobs/5115935008](https://job-boards.greenhouse.io/anthropic/jobs/5115935008) |
| J-RL-05 | Anthropic | Research Engineer, Machine Learning (RL Velocity) | 负责 RL Science 栈的效率与可靠性；识别并移除瓶颈（调试、profiling、重构）；与研究者和推理/沙箱团队合作。 | 研究基础设施/工具平台方向。 | [https://job-boards.greenhouse.io/anthropic/jobs/5198108008](https://job-boards.greenhouse.io/anthropic/jobs/5198108008) |
| J-RL-06 | Anthropic | Research Engineer, RL Scaling Science | 设计/运行/解释大规模 RL 实验；研究模型规模、算力与任务时程扩展；构建长时程基准；将验证发现转为生产训练配方。 | 实证 RL 与大规模型训练能力；前沿实验。 | [https://job-boards.greenhouse.io/anthropic/jobs/5264619008](https://job-boards.greenhouse.io/anthropic/jobs/5264619008) |
| J-RL-07 | Anthropic | Staff+ Research Engineer, RL Data | 设计实验改进模型处理复杂、开放、模糊工作的能力；开发新的训练/评估方法；分析结果并决定方向。 | Staff+；小团队、优先级随研究变化。 | [https://job-boards.greenhouse.io/anthropic/jobs/5509744008](https://job-boards.greenhouse.io/anthropic/jobs/5509744008) |
| J-RL-08 | Anthropic | Staff Software Engineer, Environments Infrastructure | 设计被广泛使用的环境框架/API/抽象与平台底层；嵌入研究团队；把生产 RL run 保持健康、可维护、可观测与可排障；处理静默失败。 | 框架/API 设计品味；有状态分布式系统经验加分。 | [https://job-boards.greenhouse.io/anthropic/jobs/5367436008](https://job-boards.greenhouse.io/anthropic/jobs/5367436008) |
| J-RL-09 | Anthropic | Staff Research Engineer, Multi-Agent Scaling | 研究大规模 Agent 团队在 Agent 数、算力预算与任务长度扩展时的性能/成本/协调；构建运行与测量平台及评估。 | 研究与工程边界；多 Agent 团队。 | [https://job-boards.greenhouse.io/anthropic/jobs/5442680008](https://job-boards.greenhouse.io/anthropic/jobs/5442680008) |
| J-RL-10 | Anthropic | Research Engineer, Code RL | 设计编码任务与 RL 环境，构建衡量好代码的奖励/验证器，运行前沿训练实验并诊断能力增益；覆盖 agentic coding 与长时程自治。 | Python/async 与系统调试；RL/RLHF/后训练经验；代码沙箱、eval harness、验证器、程序分析为加分。 | [https://job-boards.greenhouse.io/anthropic/jobs/5254364008](https://job-boards.greenhouse.io/anthropic/jobs/5254364008) |
| J-RL-11 | Anthropic | Research Engineer, Cybersecurity RL | 设计与实现 RL 环境、进行实验与评估、把工作交付到生产训练；提升安全编码与漏洞修复等防御能力。 | 网络安全领域专长 + RL 训练兴趣。 | [https://job-boards.greenhouse.io/anthropic/jobs/5459191008](https://job-boards.greenhouse.io/anthropic/jobs/5459191008) |
| J-RL-12 | OpenAI | Research Engineer/Research Scientist, RL/Reasoning | 推进 RL 推理范式；重视有原则的方法、受控小实验、可信结论与快速迭代；能深入大型 ML 代码库调试与改进。 | SF 混合办公；RL 研究背景。 | [https://jobs.ashbyhq.com/openai/7e198d81-34e0-48b6-b64e-a501a75f9d53](https://jobs.ashbyhq.com/openai/7e198d81-34e0-48b6-b64e-a501a75f9d53) |
| J-RL-13 | OpenAI | Research Engineer/Research Scientist – Post Training | 定义模型能力、构建训练信号并运行实验；覆盖 RL、奖励信号、评分器、环境、评估、数据混合与训练 pipeline，从早期实验到部署。 | 研究/产品交叉；跨数据、评估与工程。 | [https://jobs.ashbyhq.com/openai/4acc3515-887f-4bc9-8c2a-00f36ae480c3](https://jobs.ashbyhq.com/openai/4acc3515-887f-4bc9-8c2a-00f36ae480c3) |
| J-RL-14 | OpenAI | Agent Post-Training, Computer Use Research | 训练模型操作计算机（浏览器/桌面、工具与应用、复杂工作流、长时程任务）；构建数据、环境、grader、训练方法与反馈闭环。 | 研究—产品交叉；强调测量与上线可靠性。 | [https://jobs.ashbyhq.com/openai/34c2ed3f-840f-4a68-9a00-0a0606660abf](https://jobs.ashbyhq.com/openai/34c2ed3f-840f-4a68-9a00-0a0606660abf) |
| J-RL-15 | OpenAI | Research Engineer/Research Scientist – Post Training, Consumer Agents | 构建异质模拟环境与 RL 环境（多工具/多站点、按天工作流）；揭示聚合分数掩盖的失败与错误激励。 | Consumer Agents；研究+系统构建；评估保真度。 | [https://jobs.ashbyhq.com/openai/c33a5bc3-208f-4691-9c6d-8c672ea82fc8](https://jobs.ashbyhq.com/openai/c33a5bc3-208f-4691-9c6d-8c672ea82fc8) |
| J-RL-16 | Cohere | Member of Technical Staff, Integration/RL Team (Research Engineer) | 开发并扩展 LLM 后训练的 ML 算法与基础设施，聚焦大规模分布式 RL；提升代码库、工具、算法与训练周期速度；与基础设施/效率/服务及科学团队协作。 | 全球远程友好（UTC−6 到 UTC+1）；研究+生产代码。 | [https://jobs.ashbyhq.com/cohere/e9ef9420-88e5-403b-82e8-1c36fa010d4d](https://jobs.ashbyhq.com/cohere/e9ef9420-88e5-403b-82e8-1c36fa010d4d) |
| J-RL-17 | Cohere | Member of Technical Staff – Post-Training (Reinforcement Learning & Generalization) | 设计、运行与分析大规模 RLHF/RLVR 实验；研究 OOD 泛化（奖励设计、环境/任务多样性、课程、正则化）；构建 held-out 评估防 reward hacking 与基准过拟合；诊断不稳定、奖励过优化和能力回退。 | 欧洲；与数据基础设施/评估/预训练团队协作。 | [https://jobs.ashbyhq.com/cohere/8a73f59d-41b7-42ed-8cc8-99afa0a2ba5f](https://jobs.ashbyhq.com/cohere/8a73f59d-41b7-42ed-8cc8-99afa0a2ba5f) |
| J-RL-18 | Cohere | Member of Technical Staff – RL Environments | 构建 RL 环境（任务、数据、工具、验证器）；让 Agent 在环境中训练与评估；跨建模与产品识别差距；与外部供应商构建专家环境并保证质量。 | 企业 Agentic 能力；London。 | [https://jobs.ashbyhq.com/cohere/dc523c5b-9477-46c4-a122-4f3b2b8f4b67](https://jobs.ashbyhq.com/cohere/dc523c5b-9477-46c4-a122-4f3b2b8f4b67) |
| J-RL-19 | Cohere | Member of Technical Staff – Agentic Environments | 把 RL 环境做成可扩展的生产系统；用前沿模型做实验；连接研究概念与真实环境实现。 | Senior；生产环境与系统工程经验。 | [https://jobs.ashbyhq.com/cohere/8878b0d0-7d88-4ee9-bc17-b0dd237e39a0](https://jobs.ashbyhq.com/cohere/8878b0d0-7d88-4ee9-bc17-b0dd237e39a0) |
| J-RL-20 | Thinking Machines | Research, RL Scaling | RL 配方与基础设施协同设计；推进异步 RL 算法；优化 rollout 生成与训练集成；量化推理约束（batching、KV cache、MoE serving、speculative decoding）；覆盖算法到并行计划与 run 健康。 | 推荐推理系统、低精度数值与量化知识；高训练算力、长时程 RL。 | [https://jobs.ashbyhq.com/ThinkingMachines/0871bc29-7ca0-4906-a674-7b32527617ab](https://jobs.ashbyhq.com/ThinkingMachines/0871bc29-7ca0-4906-a674-7b32527617ab) |
| J-RL-21 | Thinking Machines | Research, Tinker, RL Systems | 建设 Tinker 的 RL 训练系统（数值、内核等）；跨栈协同设计 RL 算法与训练系统；调试真实 RL run、优化后训练 pipeline。 | Tinker 平台；开放科学与外部合作。 | [https://jobs.ashbyhq.com/ThinkingMachines/3d5af57e-a67d-40be-9a81-166474d2f460](https://jobs.ashbyhq.com/ThinkingMachines/3d5af57e-a67d-40be-9a81-166474d2f460) |
| J-RL-22 | Thinking Machines | Research Engineer, Infrastructure, RL Infra / Systems | 设计/构建/优化大规模 RL 与后训练基础设施；提升分布式 RL 可靠性与吞吐；建设监控/可观测/可复现工具；构建评估与基准基础设施。 | 研究基础设施；长期开放岗位。 | [https://jobs.ashbyhq.com/ThinkingMachines/c09f086c-b34b-4d34-b1fb-e5672c666dd8](https://jobs.ashbyhq.com/ThinkingMachines/c09f086c-b34b-4d34-b1fb-e5672c666dd8) |
| J-RL-23 | Thinking Machines | Research Software Engineer, Post Training | 嵌入研究团队建设 RL 训练系统、沙箱、数据管线与 agent scaffolding；端到端负责大规模/间歇性故障调试。 | SF；$350,000–$500,000；Python 与系统工程。 | [https://jobs.ashbyhq.com/ThinkingMachines/4d51cb65-5e5b-42d2-8c28-7073b8574e4b](https://jobs.ashbyhq.com/ThinkingMachines/4d51cb65-5e5b-42d2-8c28-7073b8574e4b) |
| J-RL-24 | Mercor | Research Engineer – Environments, Data and Post-Training | 参与后训练与 RLVR、合成数据、大规模评估；塑造奖励、运行后训练实验；构建 rubric 与 evaluator、数据集与增强管线。 | SF；现场 5 天；工程+应用研究。 | [https://jobs.ashbyhq.com/mercor/97b8c17e-e438-4b61-bab1-9ae18e2c3f34](https://jobs.ashbyhq.com/mercor/97b8c17e-e438-4b61-bab1-9ae18e2c3f34) |
| J-RL-25 | Mercor | Member of Technical Staff, Deeptune Environments | 构建高保真仿真环境底座、Agent API/工具接口、评分层、人类示范到训练环境的管线与大规模编排/沙箱；与研究者的 RL 侧协作。 | 平台/工具链；需理解后训练/评估/奖励建模。 | [https://jobs.ashbyhq.com/mercor/a24b4495-e8b8-475c-9946-7b7a35403bc2](https://jobs.ashbyhq.com/mercor/a24b4495-e8b8-475c-9946-7b7a35403bc2) |
| J-RL-26 | Mercor | Research Engineer, Real Environments | 把企业数据转成高保真 RL 环境（用于能力评估与训练）；推进 world-building、verifier engineering 与评估自动化。 | 真实工作场景；企业合作。 | [https://jobs.ashbyhq.com/mercor/44cf5f07-342d-4f64-9062-3617beb88b31](https://jobs.ashbyhq.com/mercor/44cf5f07-342d-4f64-9062-3617beb88b31) |
| J-RL-27 | Scale AI | Staff Software Engineer, RL Environments | 拥有 RL 环境平台：沙箱执行、环境打包/版本、rollout 编排、轨迹捕获、验证器框架；规模化构建数千环境、百万级 rollout；grader 必须在 Agent 对抗优化下保持正确。 | 8+ 年分布式系统与系统设计；Python 与第二技术栈。 | [https://job-boards.greenhouse.io/scaleai/jobs/4729820005](https://job-boards.greenhouse.io/scaleai/jobs/4729820005) |
| J-RL-28 | Tencent 腾讯 | 微信-WeLM 强化学习系统研发工程师（RL Infra） | 建设 RL 系统完整链路（推理采样、环境交互、奖励评估、模型训练）；优化训练/推理引擎协同、异步 rollout、权重同步、资源调度、长序列；建设沙箱/状态/故障恢复/轨迹采集与环境；一致性、可观测与自动评测。 | 深圳/上海；微信 WeLM；要求 RL 系统与工程能力。 | [https://careers.tencent.com/detail.html?postId=2121540742668267520](https://careers.tencent.com/detail.html?postId=2121540742668267520) |
| J-RL-29 | Tencent 腾讯 | 混元多模态强化学习（RL）算法研究员 | 多模态模型 RL 算法研究（扩散图像/视频、自回归 VLM、统一多模态）；设计 RL 框架与奖励建模、大规模训练稳定性、奖励作弊；探索下一代 RL 范式。 | 北京/上海；腾讯混元；多模态与生成方向。 | [https://careers.tencent.com/detail.html?postId=2034532284522196992](https://careers.tencent.com/detail.html?postId=2034532284522196992) |
| J-RL-30 | Tencent 腾讯 | 腾讯云-MaaS 产品强化学习专家工程师 | RLHF/RLAIF/DPO/GRPO/PPO 选型与迭代；可验证奖励（数学/代码）驱动 RL 与长思维链；RL 基础设施（大规模 rollout、异步训练、奖励模型服务化）；Agentic RL 与多智能体协作。 | 深圳；CSIG；平台/产品方向。 | [https://careers.tencent.com/detail.html?postId=2097618245824724992](https://careers.tencent.com/detail.html?postId=2097618245824724992) |

## 2. 行业通用能力与公司/岗位特定条件

### 行业通用能力（跨样本复现）

- 把任务写成 MDP/POMDP 或序列 bandit，定义回报、约束、KL 目标与评估指标；区分 token 级与序列级决策。
- 设计规则/测试/ORM/PRM、生成式奖励与 LLM 裁判，做校准、对抗测试、reward hacking 审计与版本管理。
- 建设可复现环境接口、沙箱/工具、任务生成、难度课程与领域随机化；管理 rollout 采样、轨迹 schema、筛选/回放与污染防护。
- 实现并调优 PPO/TRPO、GRPO/GSPO/DAPO/Dr.GRPO、DPO/在线偏好优化、DQN 与离线 RL/OPE；控制方差、KL、熵、长度与裁剪。
- 处理稀疏/长程/多轮信用分配、探索与过程奖励；诊断熵坍缩、长度漂移、全对/全错组与能力回退。
- 训练器—rollout 分离、异步/滞后控制、部分 rollout 调度、并行/显存、推理引擎协同、低精度数值、容错与 run 可观测。
- 设计 seen/unseen 与 OOD 泛化、pass@k/统计置信区间、污染/任务过拟合检查、预算匹配消融与归因、可复现实验台账。
- 把 RL 推进多轮 Agentic、搜索/代码/计算机操作、多智能体/自博弈、持续学习、控制/生成/推荐等领域，并在训练中处理安全约束、权限与审计。

### 公司/岗位特定条件（影响投递匹配，不是行业门槛）

- 语言/框架：Python、PyTorch、JAX/TPU、Ray、vLLM/SGLang、verl/AReaL/OpenRLHF、Megatron/FSDP 或内部训练/rollout/环境平台。
- 平台/产品：Anthropic/OpenAI/Cohere/Thinking Machines 内部 RL 与评估基础设施；Scale AI/Mercor 环境与数据平台；腾讯微信 WeLM、混元与腾讯云 MaaS 业务场景。
- 细分方向：RL Frontier/Scaling Science、RL Distributed Systems、RL Data、Environments Infrastructure、Code/Cybersecurity RL、Multi-Agent Scaling、Computer Use/Consumer Agents、多模态 RL、RL Infra。
- 职级/年限（Senior/Staff、3+/5+/8+ 年、博士/管理经验）、地点/混合办公、on-call/发布轮值、签证与安全审查。
- 经历偏好：RLHF/RLVR 研究、大规模分布式 RL、环境/沙箱、奖励/验证器、推理/代码/Agent 能力、开源模型复现或特定领域（数学/代码/控制/多模态）。
- 薪酬、股权、招聘批次、团队规模与美国/欧洲/加拿大/中国招聘可得性。

## 3. 趋势与前沿证据映射

| 前沿专题 | 状态 | 关键问题 | 证据来源 |
| --- | --- | --- | --- |
| F-RL-01 Agentic RL 与环境规模化 | 主流 | 如何把 RL 从单轮答案扩展到多轮工具、搜索、代码与计算机操作，并把环境数量/质量/还原度做成可规模化的基础设施？ | agentic-rl-survey-2025；search-r1-2025；swe-rl-2025；agentgym-rl-2025 |
| F-RL-02 组相对优化变体与序列级/去偏设计 | 主流 | GRPO 及其变体（GSPO、DAPO、Dr. GRPO、Flat-RLVR）如何改变比值粒度、裁剪、长度/标准差归一化与稳定性？哪些结论可迁移？ | deepseekmath-2024；dapo-2025；gspo-2025；dr-grpo-2025；flat-rlvr-2026 |
| F-RL-03 异步/解耦 RL 与 rollout 经济学 | 主流 | 当 rollout 生成主导成本，训练器与推理引擎如何解耦、权重如何同步与重排、异步滞后如何控制、数值如何保持一致？ | verl-2024；areal-2025；async-posttrain-2026；staleness-control-2026；vllm-bitwise-blog |
| F-RL-04 奖励/验证器工程与 reward hacking 监控 | 主流 | 可验证奖励、过程奖励、生成式裁判与 rubric 如何组合？如何监控并防止奖励过优化/验证器被利用？ | rm-overopt-2022；reward-hacking-2022；monitor-reward-hacking-2026；prm-survey-2025；rubrics-as-rewards-2025 |
| F-RL-05 RL scaling：规模、时程与算力分配 | 规模试点 | RL 随模型规模、任务时程、rollout/训练算力如何扩展？收益递减与计算最优分配在哪里？能否从小规模外推？ | kimi-k15-2025；deepseek-r1-2025；rl-capacity-2025；deepseek-r1-2025 |
| F-RL-06 泛化、多样性与 elicitation 之争 | 规模试点 | RL 提升的是可迁移能力还是任务拟合？pass@1 上升时为何 pass@k/多样性可能下降？如何定义与评估真正的泛化？ | rl-capacity-2025；diversity-rlvr-2026；homogenization-2026；one-shot-rlvr-2025 |
| F-RL-07 多智能体、自博弈与开放式学习 | 规模试点 | 多 Agent 团队与自博弈/种群训练如何扩展能力？非平稳、共谋、策略退化与评估该如何处理？ | alphazero-2017；psro-2017；spo-2024；absolute-zero-2025；dgm-paper |
| F-RL-08 约束/安全 RL、可扩展监督与 AI Control | 规模试点 | 如何把安全约束、风险度量、可扩展监督与 AI Control 纳入 RL 训练与评估，而不是只做事后过滤？ | cpo-2017；safe-exploration-2018；ai-control-2024；control-safety-case-2025；weak-to-strong-2023 |
| F-RL-09 持续学习、可塑性与 RL 自训练闭环 | 观察 | 模型在持续更新/自训练/经验回放中如何保持可塑性、避免遗忘与安全漂移？自进化闭环的边界在哪？ | coles-2026；rl-mitigates-forgetting-2025；dgm-paper；absolute-zero-2025 |
| F-RL-10 生成式/多模态、控制与工业决策的 RL 扩展 | 观察 | 把 RL 用到扩散/视频/多模态生成、机器人控制与推荐/定价时，哪些假设需要重建？如何量化收益与风险？ | ddpo-2023；dpok-2023；human-feedback-diffusion-2023；muzero-2019；dr-ope-2015 |

## 4. 本次新增与复用的知识来源

新增 10 条经 arXiv API 核验的来源：`cpo-2017`（约束策略优化）、`safe-exploration-2018`（安全探索）、`ddpo-2023`（扩散模型 RL 微调）、`dpok-2023`（DPOK）、`human-feedback-diffusion-2023`（无奖励模型的扩散模型人类反馈微调）、`dr-ope-2015`（双重稳健 OPE）、`psro-2017`（多智能体博弈策略空间）、`muzero-2019`（学习模型 + 搜索）、`ope-delayed-bandit-2026`（延迟反馈 bandit 的离线评估诊断）、`anytime-ope-2022`（随时有效 OPE 推断）。同时复用全站既有的 PPO/TRPO/GAE/DQN/DDPG/TD3/SAC/GAIL/CQL/IQL、RLHF/DPO/IPO/KTO、DeepSeek-R1/DAPO/GSPO/Dr.GRPO、verl/OpenRLHF/AReaL、奖励模型/PRM/裁判、Agentic RL/搜索/代码/OSWorld、生成式奖励、scaling/泛化/多样性/安全等来源。

## 5. 调研限制与复核办法

- 岗位命名漂移：同一职责可能叫 RL Engineering、RL Scaling、RL Systems/RL Infra、RL Data、Environments Infrastructure、RL Environments、Agentic Environments、Post-Training、Code RL、Cybersecurity RL、Multi-Agent Scaling、RL/Reasoning、多模态 RL 或“强化学习系统/算法/专家工程师”；本指南按职责建模，投递时仍需逐条核对团队边界。
- 2026 证据时效：RLVR 泛化、Agentic RL 环境、异步/解耦系统、奖励/验证器审计、安全 RL 与 scaling 仍在快速演化；2025–2026 预印本与产品文档未经长期独立复现，指南以条件化表述与“观察信号”标注，需按季度复核。
- 面试答案性质：参考答案是结构化教学答案，不是唯一标准；真实面试会依据任务、奖励/验证器、环境、系统与业务约束调整。

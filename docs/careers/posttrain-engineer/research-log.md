# 大模型后训练工程师 · 调研日志

- 调研日期：2026-12-26
- 方法：通过企业官方 Greenhouse/Ashby ATS API 与岗位页面直接抓取并逐条复核 27 条 A 级岗位原文；通过 arXiv API 核验 26 条新增来源元数据（标题、作者、年份、arXiv ID）；与官方技术报告、综述与 2025–2026 预印本交叉建模。搜索摘要、第三方招聘聚合页、薪资传闻与单一公司年限/地点不外推为行业通用条件。
- 证据样本：Anthropic 7、OpenAI 6、Cohere 4、Thinking Machines 5、Perplexity 1、Scale AI 2、Mercor 2（共 27 条）。

## 1. A 级岗位证据（逐条可核验）

| ID | 组织 | 岗位原文 | 职责信号 | 特定条件（不外推为行业标准） | URL |
| --- | --- | --- | --- | --- | --- |
| J-PT-01 | Anthropic | Research Engineer, Production Model Post-Training | 完整生产后训练栈；实现/扩展 Constitutional AI、RLHF 等对齐方法；构建可靠高效的微调与评估管线；调试训练管线与模型行为；建立可复现后训练最佳实践。 | 多经验级别；Python、深度学习框架与分布式计算为硬要求；生产事故短时响应（含周末）；SF/NY/Seattle。 | [https://job-boards.greenhouse.io/anthropic/jobs/4613592008](https://job-boards.greenhouse.io/anthropic/jobs/4613592008) |
| J-PT-02 | Anthropic | Research Engineer, Post-Training Model Evaluations | 主导生产后训练评估科学：eval mix、实时 eval fleet、指标何时失真、回归调查、评估方法标准、dashboard/告警；把模糊结果转成训练与发布建议。 | 需设计/运行/分析大规模模型评估与统计实验；具备生产系统与 Python 能力；SF/Seattle。 | [https://job-boards.greenhouse.io/anthropic/jobs/5198255008](https://job-boards.greenhouse.io/anthropic/jobs/5198255008) |
| J-PT-03 | Anthropic | Research Engineer, Code RL | 设计编码任务与 RL 环境，构建衡量“好代码”的奖励信号与验证器，运行前沿模型训练实验，诊断能力增益；覆盖 agentic coding、长时程自治与加速器代码。 | 强 Python/async 与系统调试；RL、RLHF、后训练或 LLM 微调经验；代码沙箱、eval harness、验证器、程序分析经验为加分；SF/NY。 | [https://job-boards.greenhouse.io/anthropic/jobs/5254364008](https://job-boards.greenhouse.io/anthropic/jobs/5254364008) |
| J-PT-04 | Anthropic | Research Engineer / Research Scientist, Finetuning | 面向长时程自治 Agent 设计与运行实验；构建 RL 环境与评估、仿真；在稀疏奖励/长时程设置中改进能力；研究—工程—产品紧密协作。 | 早期团队、模糊问题与优先级变化；$500–850k；需训练/微调/评估 ML 模型经验；偏好长时程 RL、仿真或大规模 ML 基础设施经验。 | [https://job-boards.greenhouse.io/anthropic/jobs/5489567008](https://job-boards.greenhouse.io/anthropic/jobs/5489567008) |
| J-PT-05 | Anthropic | Research Engineer, RL Scaling Science | 研究 RL 在模型规模、算力与任务时程上如何扩展；设计/运行/解释大规模 RL 实验；构建长时程基准；把稳健发现转成生产训练配方。 | London；需实证 RL 与大规模型训练能力；代表项目包括长时程 RL 基准与跨规模压力测试。 | [https://job-boards.greenhouse.io/anthropic/jobs/5264619008](https://job-boards.greenhouse.io/anthropic/jobs/5264619008) |
| J-PT-06 | Anthropic | Research Engineer / Scientist, Alignment | 可扩展监督、AI Control、对齐压力测试（misalignment model organisms）、自动化对齐研究、部署前对齐/福利评估与安全案例；多 Agent RL 与安全干预实验。 | SF、偏好湾区；Python 面试；与可解释性、微调、Frontier Red Team 协作。 | [https://job-boards.greenhouse.io/anthropic/jobs/4631822008](https://job-boards.greenhouse.io/anthropic/jobs/4631822008) |
| J-PT-07 | Anthropic | Research Engineer, RL Engineering | 拥有核心 RL 训练系统：编排、环境、训练、推理与评估；把新训练方法实现为稳定、快速、可测试代码；profiling/benchmark；调试大规模分布式故障。 | Python 与大 ML 代码库；JAX/PyTorch；大规模 RL/预训练/后训练系统经验；SF/NY/Seattle。 | [https://job-boards.greenhouse.io/anthropic/jobs/4952051008](https://job-boards.greenhouse.io/anthropic/jobs/4952051008) |
| J-PT-08 | OpenAI | Research Engineer/Research Scientist - Post Training | 定义模型应具备的能力、构建训练信号并运行实验；覆盖 RL、模型行为与对齐、推理、编码、工具/计算机使用与长时程执行；构建数据、环境、评估与训练方法，从早期实验走到部署。 | SF；混合办公每周 3 天；要求强 ML 工程与研究经验，能处理跨研究/工程/数据/评估的模糊问题。 | [https://jobs.ashbyhq.com/openai/4acc3515-887f-4bc9-8c2a-00f36ae480c3](https://jobs.ashbyhq.com/openai/4acc3515-887f-4bc9-8c2a-00f36ae480c3) |
| J-PT-09 | OpenAI | Agent Post-Training, Computer Use Research | 训练模型操作计算机（浏览器/桌面、工具与应用、复杂工作流、长时程任务）；构建数据、环境、grader、训练方法与反馈闭环；在训练、产品行为、评估与系统工程交叉处工作。 | SF；需要研究—产品交叉的高自主性；强调测量、可靠性与上线。 | [https://jobs.ashbyhq.com/openai/34c2ed3f-840f-4a68-9a00-0a0606660abf](https://jobs.ashbyhq.com/openai/34c2ed3f-840f-4a68-9a00-0a0606660abf) |
| J-PT-10 | OpenAI | Research Engineer / Research Scientist, Post-Training — Collective Alignment (User Signals) | 从真实用户交互学习：处理噪声/有偏/难解释的反馈信号；把用户信号用于奖励建模、RL 与后训练；设计受控实验与消融，检验离线指标是否转化为线上体验。 | SF；数据科学、人类反馈与 RL 交叉；强调统计严谨性与线上外推。 | [https://jobs.ashbyhq.com/openai/ce15d226-65db-43f1-98ec-078e96a3a281](https://jobs.ashbyhq.com/openai/ce15d226-65db-43f1-98ec-078e96a3a281) |
| J-PT-11 | OpenAI | Research Engineer/Research Scientist - Post Training, Proactivity | 让模型在 ChatGPT/Dots 中主动理解用户需求与偏好变化；研究 RL、数据集构建、评估与后训练方法；构建追踪模型改进的稳健评估。 | Proactivity Research team；SF；产品驱动研究；需要 LLM 后训练与评估知识。 | [https://jobs.ashbyhq.com/openai/d1906ab2-b829-4a13-b1f2-f4af97d699fa](https://jobs.ashbyhq.com/openai/d1906ab2-b829-4a13-b1f2-f4af97d699fa) |
| J-PT-12 | OpenAI | Research Engineer / Research Scientist - Post Training, Memory | 个性化与记忆能力：记忆架构、后训练、长时程训练/评估任务；RL 研究；让跨会话记忆与个性化迁移到 ChatGPT 及其他 Agent 产品。 | Personalization-Memory team；SF；要求 RL 研究背景、能在大 ML 代码库调试并落地产品影响。 | [https://jobs.ashbyhq.com/openai/ecfe655c-1369-4bcd-aae0-4a3b75fdf61b](https://jobs.ashbyhq.com/openai/ecfe655c-1369-4bcd-aae0-4a3b75fdf61b) |
| J-PT-13 | OpenAI | Research Engineer/Research Scientist - Post Training, Consumer Agents | 为消费者 Agent 构建异质仿真环境与 RL 环境（多工具/多站点/按天的工作流）；基于人类专业与反馈的评估；揭示聚合分数掩盖的失败与错误激励。 | Personal Intelligence – Discovery；SF；研究+系统构建；关注任务完成与评估保真度。 | [https://jobs.ashbyhq.com/openai/c33a5bc3-208f-4691-9c6d-8c672ea82fc8](https://jobs.ashbyhq.com/openai/c33a5bc3-208f-4691-9c6d-8c672ea82fc8) |
| J-PT-14 | Cohere | Member of Technical Staff, Post-Training | 推进 SOTA 模型后训练并发布到生产；设计与编写高性能可扩展训练软件；与 Agentic/Code 等专门团队协同提升综合能力；研究与工程不分家。 | London；远程友好；高算力/工程师比；要求同时写生产代码与支持研究。 | [https://jobs.ashbyhq.com/cohere/554a9380-ab50-4338-88a9-c6b8ab19d92e](https://jobs.ashbyhq.com/cohere/554a9380-ab50-4338-88a9-c6b8ab19d92e) |
| J-PT-15 | Cohere | Member of Technical Staff - Post-Training (Reinforcement Learning & Generalization) | 大规模 RL 后训练实验（RLHF、RLVR）；研究泛化方法：奖励设计、环境/任务多样性、课程与正则化；构建 held-out 评估区分“学会技能”与“拟合训练任务”；把有效方法转成生产配方。 | Europe；与后训练数据基础设施、评估和预训练团队协作。 | [https://jobs.ashbyhq.com/cohere/8a73f59d-41b7-42ed-8cc8-99afa0a2ba5f](https://jobs.ashbyhq.com/cohere/8a73f59d-41b7-42ed-8cc8-99afa0a2ba5f) |
| J-PT-16 | Cohere | Member of Technical Staff - RL Environments | 构建逼真的工作环境：困难任务、可信输入数据、清晰奖励；让 Agent 在其中运行/训练/评估；根据客户反馈改进 Agent 与环境。 | London；Post-Training team；面向企业 Agentic 能力。 | [https://jobs.ashbyhq.com/cohere/dc523c5b-9477-46c4-a122-4f3b2b8f4b67](https://jobs.ashbyhq.com/cohere/dc523c5b-9477-46c4-a122-4f3b2b8f4b67) |
| J-PT-17 | Cohere | Member of Technical Staff - Post-training (Data Infrastructure) | 构建/拥有 SFT、偏好与 RL 数据管线（含合成与人工标注）；负责数据集质量、版本与可复现；把研究配方转为生产组件；扩展模型推理以生成数据与模型评分；设计稳定高效的数据格式/schema。 | US；与研究员、标注团队协作；数据—研究迭代速度是关键。 | [https://jobs.ashbyhq.com/cohere/eef82766-7e31-430f-a102-bc33a5022597](https://jobs.ashbyhq.com/cohere/eef82766-7e31-430f-a102-bc33a5022597) |
| J-PT-18 | Thinking Machines | Research Software Engineer, Post Training | 嵌入研究团队建设后训练研究所需系统：RL 训练系统、沙箱、数据管线与 Agent scaffolding；设计、构建并运维，端到端负责；调试间歇性/大规模系统故障。 | SF；小研究团队、高自主性；Python 与系统工程基础；要求清晰书面沟通。 | [https://jobs.ashbyhq.com/ThinkingMachines/4d51cb65-5e5b-42d2-8c28-7073b8574e4b](https://jobs.ashbyhq.com/ThinkingMachines/4d51cb65-5e5b-42d2-8c28-7073b8574e4b) |
| J-PT-19 | Thinking Machines | Research, Post-Training Evals | 构建面向后训练研究的可靠评估：能力/行为/可用性评估；grader 可靠性、模糊真值、评估者分歧、假阳性/假阴性；benchmark 审计；Agentic 评估环境与用户模拟器；把评估洞察转为数据与训练信号。 | SF；跨研究/后训练团队；覆盖评估创建、可用性、审计与效率。 | [https://jobs.ashbyhq.com/ThinkingMachines/602f2a99-34eb-4fde-9eec-b4945ee4aab6](https://jobs.ashbyhq.com/ThinkingMachines/602f2a99-34eb-4fde-9eec-b4945ee4aab6) |
| J-PT-20 | Thinking Machines | Research, RL Scaling | 扩展前沿模型 RL：异步 RL 的算法—系统协同设计；高训练算力、长时程 RL；定量推理 rollout 吞吐与成本（batching、KV cache、MoE 服务、投机解码）、低精度数值；从算法到并行计划与 run 健康的全栈负责。 | SF；推荐推理系统、低精度数值与量化知识；核心关注异步 RL。 | [https://jobs.ashbyhq.com/ThinkingMachines/0871bc29-7ca0-4906-a674-7b32527617ab](https://jobs.ashbyhq.com/ThinkingMachines/0871bc29-7ca0-4906-a674-7b32527617ab) |
| J-PT-21 | Thinking Machines | Research, Finetuning Science | 推进微调与前沿后训练科学：LoRA/PEFT 与定制质量/效率/可靠性；理解其与 RL/后训练交互；把方法固化为 Tinker 默认配方与 Cookbook；提升大规模微调/RL 稳定性；开放科学。 | SF；Tinker 平台；方法研究→产品默认值→开源配方。 | [https://jobs.ashbyhq.com/ThinkingMachines/0a71cb88-068b-4ac6-9912-e498c49b1343](https://jobs.ashbyhq.com/ThinkingMachines/0a71cb88-068b-4ac6-9912-e498c49b1343) |
| J-PT-22 | Thinking Machines | Research, Mid Training | 负责预训练与后训练之间的 mid-training：推理/代码/数学/知识数据策略、合成数据、数据混合、质量提升、上下文扩展；过滤/去重/验证/改写管线；研究知识在 post-training 中何时保留或丢失。 | SF；跨预训练—后训练边界；研究+工程混合。 | [https://jobs.ashbyhq.com/ThinkingMachines/f9c03f58-c968-492c-b40c-fbc46a38ce05](https://jobs.ashbyhq.com/ThinkingMachines/f9c03f58-c968-492c-b40c-fbc46a38ce05) |
| J-PT-23 | Perplexity | Member of Technical Staff (Model Behavior) | 塑造 AI 产品行为：回答风格、工具/技能/记忆使用；设计并测试 prompt/context 策略；通过实验定位失败模式；参与新模型实验与发布；构建自我改进循环；跟踪对齐与上下文技术。 | SF；强软件工程与实验驱动；2–10+ 年经验；要求对 LLM/Agent 系统有技术理解。 | [https://jobs.ashbyhq.com/Perplexity/2c6ae16b-d03e-4e33-9d32-362c5388e956](https://jobs.ashbyhq.com/Perplexity/2c6ae16b-d03e-4e33-9d32-362c5388e956) |
| J-PT-24 | Scale AI | Machine Learning Research Scientist, Post-Training | 研究与开发 SFT、RLHF、奖励建模等后训练技术；偏好优化新方法；优化数据 curation 与 eval；分析模型行为、识别弱点、偏见缓解与鲁棒性；与前沿实验室合作并发表研究。 | SF/Seattle/NY；PhD 或硕士；偏好顶会发表；覆盖文本与多模态。 | [https://job-boards.greenhouse.io/scaleai/jobs/4528009005](https://job-boards.greenhouse.io/scaleai/jobs/4528009005) |
| J-PT-25 | Scale AI | Staff Software Engineer, RL Environments | RL 环境是后训练新重心：沙箱执行、环境打包/版本、rollout 编排、轨迹捕获、验证器框架与创作工具；构建数千环境、百万级 rollout；grader 必须抗 Agent 对抗性优化。 | SF/NY；8+ 年分布式系统与系统设计；Python 与第二技术栈；手写最难部分。 | [https://job-boards.greenhouse.io/scaleai/jobs/4729820005](https://job-boards.greenhouse.io/scaleai/jobs/4729820005) |
| J-PT-26 | Mercor | Research Engineer - Environments, Data and Post-Training | 在工程与应用 AI 研究交叉处工作：后训练与 RLVR、合成数据生成、大规模评估；把人类专家能力转成训练/评估信号；APEX 基准与企业后训练。 | SF；要求在办公室 5 天；工程+研究混合；关注真实职业工作场景。 | [https://jobs.ashbyhq.com/mercor/97b8c17e-e438-4b61-bab1-9ae18e2c3f34](https://jobs.ashbyhq.com/mercor/97b8c17e-e438-4b61-bab1-9ae18e2c3f34) |
| J-PT-27 | Mercor | Research Scientist - Environments, Data and Post-Training | 前沿后训练研究：开发新的训练与评估方法，用严格实验验证；环境、数据与人类专业知识结合；将发现落到企业真实工作流。 | SF；研究科学家轨道；强调实验严谨性与真实世界工作评估。 | [https://jobs.ashbyhq.com/mercor/1dcab154-b92d-4a5f-aed5-b1b8c049cdbc](https://jobs.ashbyhq.com/mercor/1dcab154-b92d-4a5f-aed5-b1b8c049cdbc) |

## 2. 行业通用能力 vs 公司/岗位特定条件

**行业通用（跨样本重复出现，可进入能力模型）**：目标行为与验收契约；基座诊断与配方/阶段预算；SFT/偏好/过程/轨迹/安全数据构造与质量门槛；奖励模型/过程奖励/rubric/验证器/裁判的训练与校准；RLHF/PPO/DPO/GRPO/GSPO/RLVR 与训练稳定性；验证器/RL 环境/沙箱与防作弊；安全对齐、越狱鲁棒、过度拒答、谄媚/人格/记忆与行为评估；评估矩阵、统计/消融/回归/污染与裁判可靠性；异步/解耦 RL、rollout、训练-推理协同与成本；数据 schema/版本/可复现与发布门禁。

**公司/岗位特定（影响投递匹配，不写成通用门槛）**：具体语言/框架栈（Python、PyTorch/JAX、Ray/vLLM/SGLang、verl/AReaL/OpenRLHF、Megatron/FSDP、内部平台）；团队细分（Code RL、Computer Use、Consumer Agents、Proactivity、Memory、Model Behavior、Mid Training、RL Environments、Evaluations、Data Infrastructure、Alignment）；职级/年限（3+/5+/8+ 年、博士、管理经验）、地点/混合办公/on-call、签证与安全审查、薪酬与股权；特定领域经历（数学、代码、搜索、多模态、语音、安全、开源模型复现）。

## 3. 趋势证据（2024–2026）

1. **后训练从“三阶段流水线”变成可组合的配方科学** — SFT、mid-training、偏好优化、RLVR、Agentic RL 与安全对齐不再是固定串行阶段，而是按能力目标组合、顺序可调、逐段消融的配方；开源报告（Tulu 3、Qwen3、Kimi K2）与旗舰模型技术报告把数据配比、阶段衔接与评估协议公开化。（证据信号：Tulu 3（2024）逐阶段消融与数据卡；Qwen3（2025）把 thinking/non-thinking 后训练与 RL 写成统一配方；2025–2026 出现多篇后训练/RL 综述。）
2. **RLVR 成为推理、代码与工具能力的主引擎，并向 Agentic RL 扩展** — 可验证奖励从数学/代码题扩展到工具调用、搜索、软件工程与计算机操作；算法从 PPO/GRPO 演化出 GSPO、DAPO、Dr. GRPO、Flat-RLVR 等变体，研究焦点转向验证器可靠性、长度/多样性动力学、域外泛化与长时程信用分配。（证据信号：DeepSeek-R1（2025）大规模 RLVR；DAPO/GSPO/Dr. GRPO（2025）与 Flat-RLVR（2026）；Agentic RL 综述（2025）；Anthropic Code RL、OpenAI Agent Post-Training 与 Cohere RL Environments 岗位。）
3. **RL 环境、验证器与评估成为一等资产** — 生产团队把环境质量、任务难度分层、沙箱/状态、验证器抗作弊与 held-out 评估视为核心资产；“会训练”不再稀缺，“能构造可验证、可复现、难作弊的环境与信号”成为区分度。（证据信号：Cohere MTS RL Environments、Scale AI Staff SWE RL Environments、OpenAI Consumer Agents 的异质仿真环境、Thinking Machines Post-Training Evals、Anthropic Post-Training Model Evaluations 岗位。）
4. **生产后训练工程化与异步/解耦 RL 规模化** — 前沿 RL run 的瓶颈转向 rollout 吞吐、权重同步、策略滞后（staleness）、训练/推理数值一致性与故障恢复；异步 RL 从系统优化变成算法—系统协同设计问题。（证据信号：Anthropic RL Engineering / RL Velocity / RL Scaling Science；Thinking Machines RL Scaling（异步 RL 核心）；verl/OpenRLHF/AReaL（2025）；异步 RL 稳定性与滞后控制论文（2026）。）
5. **评估科学从静态 benchmark 转向生产训练观测与裁判校准** — 生产后训练需要实时、可信、可归因的 eval fleet：测量什么、何时失真、裁判与人评一致性、离线指标与线上体验的差距，都成为后训练团队的正式职责。（证据信号：Anthropic Post-Training Model Evaluations（eval mix、live eval fleet、metric validity）；Thinking Machines Post-Training Evals（grader reliability、benchmark auditing、用户模拟器）；2026 年裁判可靠性审计与方差研究。）
6. **模型行为工程：人格、记忆、个性化与主动性进入后训练** — “模型体验”成为后训练对象：默认人格/语气、跨会话记忆、主动建议与个性化都需要数据、奖励与评估；同时带来谄媚、角色泄漏、隐私与长期行为一致性风险。（证据信号：OpenAI Model Experience / Proactivity / Memory / Consumer Agents 岗位；Perplexity Model Behavior；Thinking Machines Model Behavior；2026 年 SuperSycophantic 与人格鲁棒性研究。）
7. **安全对齐转向推理式规范、鲁棒性与可扩展监督** — 安全训练从表面拒答示范扩展到推理式规范遵循（Deliberative Alignment）、对抗/红队数据、安全 mid-training、分类器与监控、AI Control 与失配压力测试；过度拒答与有用性代价被正式计量。（证据信号：Anthropic Alignment（可扩展监督、AI Control、misalignment organisms）、Scale AI AI Safety 岗位；Deliberative Alignment（2024）；Safety Mid-Training（2026）；AI Control 与弱到强监督研究。）
8. **人类反馈、合成数据与后训练数据平台成为瓶颈** — SFT/偏好/RL 轨迹/评分数据需要版本化、可回放、可审计的数据管线；合成数据与模型裁判扩大规模，但噪声、偏差、许可与“模型评估自己”的风险需要通过人类抽检与验证器治理。（证据信号：Cohere Post-training Data Infrastructure；Anthropic RL Data Platform；Mercor Environments/Data/Post-Training；2026 年真实偏好数据回收与 judge 审计研究。）

## 4. 新增来源（26 条，均被主题/单元引用；另复用既有 AReaL 等来源）

| 来源 ID | 年份 | 标题 | 类型 | arXiv |
| --- | --- | --- | --- | --- |
| `agentcore-rl-toolkit-2026` | 2026 | AgentCore RL Toolkit: Scalable and Portable Reinforcement Learning for Long-Horizon LLM Agents | paper | [arXiv](https://arxiv.org/abs/2612.31645) |
| `focal-credit-2026` | 2026 | Focal Credit Assignment for Ultra Long-Horizon Agentic Reinforcement Learning | paper | [arXiv](https://arxiv.org/abs/2612.37570) |
| `monitor-reward-hacking-2026` | 2026 | Monitoring Reward Hacking in Preference Training and Coding RL | paper | [arXiv](https://arxiv.org/abs/2612.35224) |
| `judge-audit-2026` | 2026 | From Claims to Evidence: Auditing the Reliability of LLM-as-a-Judge Evaluation | paper | [arXiv](https://arxiv.org/abs/2612.34021) |
| `async-posttrain-2026` | 2026 | Asynchronous LLM Post-Training: Group-Mass Capping and Convergence Analysis | paper | [arXiv](https://arxiv.org/abs/2610.01896) |
| `safety-midtraining-2026` | 2026 | Safety Mid-Training: Internalizing LLM Safety as a Foundational Capability | paper | [arXiv](https://arxiv.org/abs/2610.26809) |
| `homogenization-2026` | 2026 | Homogenization Without Repetition in Verifiable LLM Post-Training | paper | [arXiv](https://arxiv.org/abs/2612.34832) |
| `coles-2026` | 2026 | CoLES: A Continual Learning Evaluation Suite for Forgetting and Plasticity in LLM Post-Training | paper | [arXiv](https://arxiv.org/abs/2612.40958) |
| `supersycophantic-2026` | 2026 | SuperSycophantic: Stress-Testing Frontier Models from Single- to Multi-Turn Sycophancy | paper | [arXiv](https://arxiv.org/abs/2612.40612) |
| `cifr-persona-2026` | 2026 | CIFR: Reinforcing Persona Robustness and Fidelity | paper | [arXiv](https://arxiv.org/abs/2612.23695) |
| `diversity-rlvr-2026` | 2026 | Diversity-Preserving RLVR via Information Projection | paper | [arXiv](https://arxiv.org/abs/2612.38168) |
| `confidence-inflation-2026` | 2026 | Confidence Inflation from RL Post-Training in Video Language Models | paper | [arXiv](https://arxiv.org/abs/2612.40101) |
| `transport-kl-2026` | 2026 | Transport KL: Sampler-Side Regularization for Off-Policy Language Model Reinforcement Learning | paper | [arXiv](https://arxiv.org/abs/2612.08976) |
| `staleness-control-2026` | 2026 | Where Does Staleness Accumulate? Pool Aware Effective Staleness Control for Asynchronous RL in LLM Post-Training | paper | [arXiv](https://arxiv.org/abs/2609.36830) |
| `onpolicy-distill-tokens-2026` | 2026 | Why Do So Few Tokens Suffice for On-Policy Distillation? A Gradient-Based Analysis | paper | [arXiv](https://arxiv.org/abs/2612.40441) |
| `group-advantage-invariance-2026` | 2026 | Group Advantage-Invariance Policy Optimization | paper | [arXiv](https://arxiv.org/abs/2612.40728) |
| `memory-writers-2026` | 2026 | Learning What to Remember: Dedicated Memory Writers for Long-Term AI Agents | paper | [arXiv](https://arxiv.org/abs/2612.37536) |
| `sn-bridge-2026` | 2026 | SN-Bridge: Stabilizing Off-Policy LLM Reinforcement Learning via Joint Self-Normalization | paper | [arXiv](https://arxiv.org/abs/2612.08480) |
| `noisy-preference-recycle-2026` | 2026 | Beyond Selection: Recycling Noisy Real-World Preference Data for Post-Training | paper | [arXiv](https://arxiv.org/abs/2612.31639) |
| `posttrain-survey-2025` | 2025 | A Survey on Post-training of Large Language Models | survey | [arXiv](https://arxiv.org/abs/2503.06072) |
| `rl-reasoning-survey-2025` | 2025 | A Survey of Reinforcement Learning for Large Reasoning Models | survey | [arXiv](https://arxiv.org/abs/2509.08827) |
| `prm-survey-2025` | 2025 | A Survey of Process Reward Models: From Outcome Signals to Process Supervisions for Large Language Models | survey | [arXiv](https://arxiv.org/abs/2510.08049) |
| `unsupervised-posttrain-survey-2026` | 2026 | Unsupervised Post-Training of Foundation Models: A Survey | survey | [arXiv](https://arxiv.org/abs/2608.24982) |
| `agentic-adaptation-survey-2025` | 2025 | Adaptation of Agentic AI: A Survey of Post-Training, Memory, and Skills | survey | [arXiv](https://arxiv.org/abs/2512.16301) |
| `personalized-pref-survey-2025` | 2025 | A Survey on Personalized and Pluralistic Preference Alignment in Large Language Models | survey | [arXiv](https://arxiv.org/abs/2504.07070) |
| `rl-mitigates-forgetting-2025` | 2025 | Reinforcement Fine-Tuning Naturally Mitigates Forgetting in Continual Post-Training | paper | [arXiv](https://arxiv.org/abs/2507.05386) |

## 5. 调研限制与使用原则

- 样本集中于美国头部模型实验室与 AI 公司（Anthropic、OpenAI、Cohere、Thinking Machines、Perplexity、Scale AI、Mercor），缺中国/欧洲/亚太企业、传统行业甲方、独角兽、高校与公共部门岗位；不用于推算薪资、录取率、学历或地域门槛。
- 岗位命名漂移：Post-Training 职责常嵌在 Code RL、Finetuning、RL Scaling、RL Engineering、RL Environments、Post-Training Model Evals、Post-Training Data Infrastructure、Mid Training、Model Behavior、Alignment 等 title；投递时需逐条核对团队边界。
- 2025–2026 预印本与产品文档更新快、未经长期独立复现；指南用条件化表述与“观察信号”标注，需按季度复核；企业模型卡、安全政策与法规以最新官方文本为准。
- 面试答案与单元算例为结构化教学材料，不宣称企业标准答案；数值算例（KL/方差/样本量/纯度/单位成本等）依赖假设，需组织内实测。

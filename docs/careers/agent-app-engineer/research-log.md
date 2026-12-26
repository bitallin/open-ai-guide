# 调研记录：Agent 应用工程师

- 调研与核验日期：2026-12-26
- 方法：直接读取企业官方招聘页面与官方 ATS 接口（A 级）；官方目录/公告（B 级）；中文招聘平台聚合页只作检索线索（C 级），不用于设置年限、学历或薪资门槛；与站内已验收的 2024–2026 知识来源交叉校验。
- 证据纪律：单个公司的年限、地点、语言栈、框架、学历、到岗要求、差旅与薪酬不写成行业硬门槛。岗位能力模型以“可观察交付物、决策对象与失败代价”组织，不按公司 JD 拼接。

## 1. 岗位样本（公开招聘原文）

| ID | 证据 | 岗位与来源 | 可核验职责/条件 | 对能力模型的含义 |
| --- | --- | --- | --- | --- |
| J-AA-01 | A | OpenAI, [Software Engineer, API Agents](https://openai.com/careers/software-engineer-api-agents-san-francisco/) | 建设共享 agent framework 与服务端系统；可复用组件覆盖搜索与连接上下文、computer use、记忆、工具执行、委派、子代理与多 agent 编排；加入安全运行时、访问控制、监控、评估、可靠性与成本/延迟效率；跨研究、Codex、基础设施、产品和外部开发者协作。要求 7+ 年后端/平台经验。 | 应用 Agent 需要把上下文、工具、记忆、委派与安全/评估作为产品级构件组合；7+ 年、旧金山与具体语言属于该公司条件。 |
| J-AA-02 | A | OpenAI, [AI Systems Engineer, Codex Agents](https://openai.com/careers/ai-systems-engineer-codex-agents-san-francisco/) | 构建核心 agent harness 与执行循环（工具使用、代码执行、长程任务）；沙箱/隔离/编排/状态与工作流基础设施；评估、实验与调试系统区分 harness、模型、推理/运行时与产品失败；对 prompt、模型接口、上下文构造、工具策略做消融，改进 solve rate、可靠性、延迟与成本；观测、profiling 与诊断。 | 应用工程师不必自建 harness，但必须能分离“模型问题、工具问题、上下文问题与产品问题”，用轨迹与消融做归因。 |
| J-AA-03 | A | OpenAI, [Forward Deployed Engineer (FDE) - NYC](https://openai.com/careers/forward-deployed-engineer-%28fde%29-nyc-new-york-city/) | 与客户从原型到稳定运营交付全栈系统；澄清需求、拆解范围、快速权衡广度/速度/质量；编写与评审生产级前后端代码；构建或部署 LLM/生成式系统；把现场经验回流研究与产品；客户面经验、5+ 年、最多 50% 差旅。 | 应用交付包含需求澄清、范围管理与跨团队反馈；年限、差旅和地点是岗位特定条件，不设定行业统一门槛。 |
| J-AA-04 | A | Anthropic, [Applied AI Engineer, Commercial](https://job-boards.greenhouse.io/anthropic/jobs/5483945008) | 作为企业客户深度技术顾问，把最难的 agent 构建从想法带到生产，使用 Claude API、Agent SDK、Managed Agents、Claude Code 与企业版；开发定制评估框架、可扩展架构、参考实现与工具；与客户工程团队结对、架构评审、build sprint；把学习沉淀为可复用资产。 | 评估框架设计、参考架构与工具化能力是 Agent 应用工程师的核心；咨询/客户面占比是该岗位的商业团队条件。 |
| J-AA-05 | A | Anthropic, [Applied AI Engineer, Enterprise](https://job-boards.greenhouse.io/anthropic/jobs/5057647008) | 为客户产品与工程团队提供架构设计建议、评估框架与 LLM 前沿实现模式；带队技术工作坊与代码评审；从技术发现到部署；沉淀提示、评估、agentic 与架构模式的内部/公开资产；4+ 年技术岗位经验（FDE/产品/软件）。 | 架构权衡、评估设计与模式沉淀是通用能力；4+ 年与客户场景是该公司职位条件。 |
| J-AA-06 | A | Anthropic, [Forward Deployed Engineer](https://job-boards.greenhouse.io/anthropic/jobs/5302966008) | 嵌入战略客户，构建生产 AI 应用；交付 MCP server、sub-agents 与 agent skills 等生产工件；提供企业部署支持；识别并固化可复用部署模式；保持对 LLM 能力、实现模式与 AI 产品技术栈的更新；4+ 年客户面技术经验、约 25% 差旅。 | 工具协议、子代理/技能与部署模式属于应用侧常见交付；具体差旅与年限不外推。 |
| J-AA-07 | A | Anthropic, [Staff+ Software Engineer, Claude Managed Agents](https://job-boards.greenhouse.io/anthropic/jobs/5395767008) | 建设托管 Agent 平台：长时状态会话跨分钟/小时运行、断线恢复、沙箱编排、持久事件存储、流式、调度与多租户隔离；harness 调用模型、路由工具、管理上下文（缓存、压缩、记忆）并从错误恢复，用评估证明收益。 | 这是相邻平台/基础设施岗位的强证据：应用工程师消费这些原语，仍须理解其语义、边界与成本；Staff+ 与多租户隔离属于平台侧职责。 |
| J-AA-08 | A | Scale AI, [Frontier Agents Engineer (Applied AI)](https://job-boards.greenhouse.io/scaleai/jobs/4720573005) | 设计部署生产 AI agents，组合前沿 LLM、推理、检索、记忆、工具、结构化知识与传统 ML/企业软件；开发多 agent 系统协调推理、规划、工具执行与人工监督；设计离线基准、在线 A/B、golden datasets、回归套件、LLM-as-Judge 与人评；做模型、提示、检索、推理、记忆与架构的受控消融；评估新模型的 quality/latency/reliability/cost。 | 任务级评估、受控消融、检索/记忆/工具组合与成本质量权衡是核心能力；面向客户的咨询交付是该岗位形态。 |
| J-AA-09 | A | Scale AI, [Frontier Agents Engineer (Forward Deployed Engineering)](https://job-boards.greenhouse.io/scaleai/jobs/4694861005) | 在复杂企业环境中架构、集成、部署与运营生产 AI 系统；设计 scalable agent architectures；建设 agent runtime、orchestration、context pipeline、execution service 与 tool integrations；可靠性、可观测、延迟、扩展、重试、回退与优雅降级；human-in-the-loop 工作流；持续交付、评测 harness 与回归检测。 | 生产可靠性、可观测性、回退与 HITL 是应用工程师的必修；大规模企业集成与客户现场是岗位语境。 |
| J-AA-10 | A | Databricks, [AI Engineer – Forward Deployed Engineering (AI FDE)](https://databricks.com/company/careers/open-positions/job?gh_jid=8410762002) | 交付生产级 GenAI/LLM 应用，覆盖 RAG、multi-agent、Text2SQL、fine-tuning 等，使用 LangChain/DSPy/HuggingFace 等工具；生产部署、评估与优化；云平台（AWS/Azure/GCP）；作为客户技术顾问；明确要求有行业经验，不面向校招/实习。 | 说明“RAG + 多 Agent + 微调”常作为应用方案工具箱共同出现，但具体框架与云属于公司条件；校招门槛属于该公司该职位条件。 |
| J-AA-11 | A | Vercel, [Forward-Deployed Engineer](https://job-boards.greenhouse.io/vercel/jobs/5778418004) | 为客户构建生产 AI agents、MCP servers 与 agentic workflows；使用 TypeScript、React、AI SDK 与 eve；包含 sandbox/filesystem agent 模式与 human-in-the-loop 流程；从技术发现到交付；6+ 年工程经验（含 2+ 年客户面）。 | 前端/全栈交付、TypeScript、sandbox/filesystem 模式与 HITL 是某些应用团队的核心栈；6+ 年与客户面年限不外推。 |
| J-AA-12 | B | Moonshot [Kimi 全球招募公告](https://www.kimi.com/news/kimi-global-hiring)，公告 2026-09-09 | 官方公告列出“探索下一代 Agent 产品形态”“构建把模型转化成生产力的运行时，让模型上限成为产品下限”“构建高效、稳定的技术架构，支撑 AI 产品工程能力”等方向；明确不设固定学历/资历门槛。 | 用于佐证“Agent 产品形态、运行时与产品工程”方向仍在扩张；公告未给出逐岗职责正文，不据此推断技能栈或级别。 |

**补充检索线索（C 级，不用于能力门槛）。** 中文招聘平台（智联、BOSS 直聘、猎聘、看准网等）聚合页面反复出现任务规划、工具调用、多轮对话、记忆、RAG、MCP、评测监控、线上部署等关键词；但聚合页与转载文章混有薪资营销与自动生成内容，故只用于确认常见检索词，不引用其年限或薪酬数据。`docs/design/02-jobs.md` 中 2026-12-22 的 A 级样本（OpenAI API Agents、Codex Agents、FDE，及 MiniMax/字节/月之暗面目录）与本次独立抓取相互印证。

**岗位名称的差异。** 中文常见“Agent 应用工程师 / 大模型应用开发工程师 / AI 应用工程师 / Agent 产品工程师”；英文常见“AI Engineer / Applied AI Engineer / Forward Deployed Engineer / Agent Engineer / Product Engineer (AI)”。同名岗位可能偏**应用交付型**（把 Agent 放进业务与产品、评估与体验）、**方案/现场型**（FDE、Applied AI，客户集成与架构咨询）或**平台/Harness 型**（共享框架、运行时、沙箱与多租户）。本指南聚焦应用交付型，同时显式说明与方案型、Harness/Infra、RAG 搜索、模型/后训练和传统后端的边界。

## 2. 行业通用能力 vs 公司/岗位特定条件

### 行业通用（多样本与课程/技术资料交叉）

1. **任务建模与适用性判断**：判断何时用单次调用、确定性 workflow 或自主 Agent，定义终态成功、任务分布与退出条件。
2. **提示与上下文工程**：系统指令、工具定义、检索证据、历史状态与输出预算的分配；压缩、缓存、位置效应与长上下文退化。
3. **工具调用与集成**：工具 schema/描述设计、参数校验、错误分类、幂等与重试、MCP/函数调用、企业 API/数据契约。
4. **规划、记忆与反思**：任务分解、计划修复、终止条件、短期/长期记忆、经验复用与自我修正边界。
5. **检索与证据**：RAG 架构、分块与索引生命周期、混合检索/重排、引用与忠实性、Agentic RAG、权限隔离。
6. **评估与质量工程**：终态成功率与 golden set、LLM-as-Judge 校准与人评、统计不确定性、轨迹评估、离线回归与在线 A/B、成本与延迟口径。
7. **安全与可靠运行**：间接提示注入、最小权限与审批、审计、隐私合规、持久化/恢复/降级、可观测与事故响应。
8. **权衡与交付判断**：模型选型与路由、提示 vs RAG vs 微调 vs Agent、延迟/成本/体验、版本化与灰度回滚、证据化技术判断。

### 公司/岗位特定条件（不应写成行业标准）

- 年限与级别：7+ 年（OpenAI API Agents）、5+ 年（OpenAI FDE）、4+ 年（Anthropic Applied AI/FDE）、6+ 年且 2+ 年客户面（Vercel）；明确不招校招（Databricks AI FDE）。这些是具体职位条件。
- 语言与框架：Python/Go/Rust/TypeScript、LangChain/LangGraph/DSPy、HuggingFace、AI SDK/eve、Claude Agent SDK、Databricks 平台、AWS/Azure/GCP。
- 工作方式：客户现场、差旅比例（约 25%–50%）、on-call、旧金山/纽约/西雅图/新加坡/东京等地点。
- 学历、专业、论文、开源、薪酬与股权不纳入行业能力模型。

## 3. 行业层级差异

- **L1 起步（校招/转岗初期）**：能在明确任务下实现并调试一个带 2–5 个工具、结构化输出、基础评测集的 Agent 功能；能讲清 loop、工具 schema、RAG 与提示/上下文取舍；能按清单定位常见失败。
- **L2 独立（中级应用工程师）**：独立负责一个业务 Agent 模块从需求澄清、任务建模、工具/RAG 集成、评测集、发布门禁到灰度上线；能用量化证据比较方案与定位跨组件问题。
- **L3 高级/技术负责人**：负责跨模块 Agent 产品线或高风险场景；设计评估与安全体系、跨团队架构与成本模型，处理生产事故与复杂集成，推动模式复用与带教。
- **L4 专家/方向负责人**：定义组织级 Agent 应用架构、评估与治理标准；在模型/工具/产品快速变化下判断技术路线、平台自建与采购、风险边界与投入。

层级以责任范围、自主性、交付物与证据判断；不以年限或头衔替代。

## 4. 技术趋势证据（2024–2026）

| 趋势 | 代表证据 | 可确认变化 | 对应用工程师的能力影响 |
| --- | --- | --- | --- |
| 上下文工程成为独立学科 | [Effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents)（2025 工程博客）；[Context Rot](https://research.trychroma.com/context-rot)（2025 技术报告）；Lost in the Middle（2023 同行评议）；上下文压缩/工件/缓存研究 | 长窗口不等于有效利用；上下文预算、压缩、外部工件、交接与缓存布局决定长任务质量与成本 | 必须会计算 token 预算、选择压缩/卸载/缓存策略、验证位置效应与信息损失；不能把全部历史/检索结果堆入上下文 |
| 评估从终态准确率走向可靠性、轨迹与成本 | τ-bench（2024/ICLR 2025）、τ²-bench（2025）、GAIA（2023/ICLR 2024）、WebArena（2023/ICLR 2024）、SWE-bench（2023/ICLR 2024）、OSWorld（2024 NeurIPS）、TheAgentCompany（2024/NeurIPS 2025）、HAL（2025/ICLR 2026）、METR 时域（2025/NeurIPS 2025）、TRAIL（2025）、AgentRewardBench（2025）、SWE-rebench（2025/NeurIPS 2025）、AI Agents That Matter（2024/TMLR 2025） | 单次 pass@1 不足以代表稳定可用；pass^k、最坏任务、轨迹错误定位、每成功成本、预算归一化、去污染持续评测成为主流议题 | 需要定义终态断言与任务分布、报告置信区间与多次尝试、建立 trace/span 与回归门禁；验证新模型时同时测质量、可靠性、延迟与成本 |
| 工具协议与生态标准化 | MCP 规范 2025-11-25；A2A v1.0（2026）；agent interoperability/protocol surveys（2025）；Agent Skills（2025）；MCP 安全综述与 MCP 故障评测（2025–2026） | 工具、资源、提示、代理间任务委派与技能包从私有胶水走向协议；协议层故障、信任与版本兼容成为真实问题 | 需要理解协议边界、能力协商、授权与审计，能把“协议可用”转化为“任务可靠”；不能把协议当免治理插件市场 |
| Computer-Use、Coding 与 Deep Research 应用形态成熟 | Computer use 文档/OpenAI CUA（2024–2025）；OSWorld（2024）、VisualWebArena（2024）、BrowserGym（2024）；SWE-bench Verified（2024）、SWE-Bench Pro（2025）、SWE-agent（2024）、Agentless（2024）；DeepResearch Bench（2025/ICLR 2026）、DeepResearch Bench II（2026）、Deep Research Agents 综述（2025） | 浏览器/桌面操作、代码修改与多步研究成为可交付的 Agent 应用类别，但评测揭示长程、引用、安全与环境复现仍难 | 需要按任务可验证性、环境可控性、动作不可逆性与成本选择模式；设计人工审批、沙箱边界与领域评估，而非套用演示 |
| 多 Agent 从热潮走向条件化采用 | Anthropic multi-agent research system（2025 工程博客）；Cognition《Don't Build Multi-Agents》（2025）；《Why Do Multi-Agent LLM Systems Fail?》（NeurIPS 2025 MAST）；Livelock in the Agent Harness（2026 预印本） | 多 Agent 在可并行、可独立验证的研究/检索任务有收益，但协调成本、上下文割裂、错误传播与活锁会抵消收益 | 需要先证明单 Agent/工作流不足，再按任务可分解性与合并验证设计多 Agent；必须量化通信、错误传播与总成本 |
| Agent 安全从提示词走向系统设计 | Indirect prompt injection（2023/ACL 2024）、InjecAgent（ACL Findings 2024）、AgentDojo（NeurIPS 2024）、CaMeL 设计级防御（IEEE S2TML 2026）、MCP 安全综述（ACM TOSEM 2026）、ToolPriv（EMNLP Findings 2026）、OS-Harm（NeurIPS 2025）、Agent-SafetyBench（2024） | 间接注入可通过网页、邮件、文档、工具结果与协议进入；最小权限、数据流隔离、审批、沙箱与运行时护栏是必要层次；过度权限工具选择与计算机使用安全成为可测问题 | 需要做威胁建模、权限矩阵、审批分级、不可信内容隔离与红队回归；不能依赖“在系统提示里提醒模型” |
| 记忆与 Agentic RAG 走向生产约束 | A-MEM（NeurIPS 2025）、Mem0（ECAI 2025）、Zep（2025）、MemoryAgentBench（2025）、Agentic RAG Survey（2025）、Contextual Retrieval（2024 工程博客）、RAGChecker/RAGTruth（2024） | 记忆从“聊天历史向量化”转向写入、整合、冲突、遗忘与评测；检索从一次性管线转向多步决策与证据账本，强调在线反馈与失败归因 | 需要设计记忆 schema、写入/召回/删除与评估，衡量检索与生成分解指标，建立反馈与去污染闭环；不能把向量库当免维护记忆 |
| 托管运行时与长任务工程 | Claude Agent SDK（2025）、Claude Managed Agents 岗位证据（2026）、Long-running agents harness（2025）、LangGraph Persistence/Interrupts（2024）、OpenTelemetry GenAI 语义约定（2025/2026） | 托管平台提供会话、沙箱、事件存储、状态恢复与审批原语；应用层需要接入、观测与兜底，同时保留退出/迁移能力 | 需要理解持久化、幂等、检查点、流式事件与审批语义；避免把核心业务逻辑与单一框架/平台强绑定 |

## 5. 课程与知识基线

- 站内已发布理论：`agents` 领域 4 方向 / 42 主题 / 193 单元（Agent 基础、Harness、Infra、Multi-Agent）；`apps` 领域 3 方向 / 26 主题 / 110 单元（Prompt/Context、RAG、应用架构与交付）；`eval` 领域 3 方向 / 34 主题 / 140+ 单元（评估、安全、研究方法）；相关 `core.reasoning`、`core.posttrain`、`fnd.eng`、`sys.inf` 单元。
- 公开课程/框架基线：Stanford CS224N（2025）、Anthropic Building Effective Agents/Context Engineering 工程博客（2024–2025）、OpenAI Agents SDK、LangGraph 文档、MCP/A2A 规范、Microsoft AI Agent Design Patterns。
- 缺口审查结论（详见 `gap-audit.md`）：现有理论在 Agent 基础/Harness/评估/RAG 上覆盖完整；面向“应用工程师”的缺口集中在 Agent 应用运行时架构、长任务事件流与交互协议、RAG 线上反馈闭环三处，本次回补到 `apps` 领域的三个知识单元。

## 6. 调研限制

1. **样本代表性**：A 级样本以美资前沿模型公司、应用/咨询团队与 AI 平台为主，缺少中国中小企业、行业甲方与传统软件团队的逐岗正文；不用于统计行业薪资、录取率、学历比例或面试频率。
2. **动态页面与地域**：部分中文招聘平台为动态渲染或有反爬/地域限制，只获得聚合摘要（C 级）或官方目录方向（B 级）；未把搜索摘要当能力证据。
3. **岗位名称漂移**：Applied AI / FDE / Agent Engineer / AI Engineer 之间职责差异大；本指南以“应用交付型”为主模型，相邻角色差异在岗位全景边界中说明。
4. **2026 证据时效**：2026 年预印本、技术报告与部分岗位页仍在演化；指南用“当前证据下”“观察信号”标注，不把单一厂商实践写成行业定论。
5. **能力与时长模型**：L1–L4、周数、路线均为教学建模，不是招聘承诺；实际进度取决于基础、投入与反馈质量。
6. **范围边界**：暂不建设新的工程实战、运行代码与 Demo；面试答案是可复用的结构化教学答案，不是唯一标准答案。

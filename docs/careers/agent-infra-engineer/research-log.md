# 调研记录：Agent Infra 工程师

- 调研与核验日期：2026-12-26
- 方法：直接访问企业官方招聘 ATS 接口/岗位页面（Ashby / Greenhouse）获取 A 级岗位原文，并用官方文档/规范（Anthropic Managed Agents、E2B、Firecracker、gVisor、Kubernetes/Operator/Lease、KEDA、Kueue、MCP 等）与 2024–2026 预印本/论文/技术报告交叉校验；不把搜索摘要、第三方转载或聚合页当能力证据。
- 证据纪律：单个公司的年限、地点、语言栈、框架、职级、行业经验与薪酬不写成行业硬门槛。能力模型以“可观察交付物、决策对象与失败代价”组织，不按公司 JD 拼接；Job title 不作为唯一分类依据。

## 1. 岗位样本（21 条 A 级官方招聘原文）

| ID | 组织 / 岗位 | 来源 | 可核验职责信号 | 对能力模型的含义与特定条件 |
| --- | --- | --- | --- | --- |
| J-AI-01 | OpenAI, Software Engineer, Agent Platform | [原文](https://jobs.ashbyhq.com/openai/783704d7-5afa-45aa-899b-1d6799f73004) | 建设 Agent 执行/编排平台：执行环境、API 与服务、工具集成、可靠性与可观测，支撑 Codex 与 ChatGPT 工具使用。 | Applied AI/Agent Platform 团队；要求大规模后端或基础设施经验，强调与产品/研究/基础设施协作及把原型推到生产。 |
| J-AI-02 | OpenAI, Software Engineer, Cloud Agents | [原文](https://jobs.ashbyhq.com/openai/f6278b60-dd42-4aa8-a3cd-c105f75ae8ae) | 负责长时云 Agent 的编排、沙箱隔离、环境连通、密钥/身份、可观测、可靠性与成本控制。 | Cloud Agents 团队；Python/Rust、分布式系统与云基础设施为加分，服务 ChatGPT/API/Codex 多产品。 |
| J-AI-03 | OpenAI, Software Engineer, Research Sandboxing | [原文](https://jobs.ashbyhq.com/openai/c1316397-25bb-4add-9e9d-0e3ea8ba929a) | 构建研究用大规模沙箱计算平台：跨异构机群高效启动/管理沙箱、数据搬运、强隔离、分布式调度与虚拟化/内核。 | 面向 RL、评估与合成数据；与安全/产品环境团队分工，跨 VM/硬件平台与网络/存储优化。 |
| J-AI-04 | OpenAI, Security Engineer, Agent Security | [原文](https://jobs.ashbyhq.com/openai/e9bea775-7eb6-438a-ab96-27d5f941e69d) | 设计并落地 Agentic AI 的身份、网络与运行时防御（沙箱、策略执行），保护数据并建立可扩展安全控制。 | 安全团队与 Agent Infrastructure 栈集成；强调跨团队策略、隔离、可用性与快速交付。 |
| J-AI-05 | OpenAI, Software Engineer, Agent Identity | [原文](https://jobs.ashbyhq.com/openai/a9a5a979-06a5-49af-95f3-7c537e3105c0) | 构建 Agent 身份基础设施：认证、委托授权、凭证生命周期、撤销与外部平台集成。 | Agent Identity 团队；跨身份、安全、分布式系统，服务 ChatGPT/Codex 等；不把某协议作为唯一能力。 |
| J-AI-06 | OpenAI, Software Engineer, Caching Infrastructure | [原文](https://jobs.ashbyhq.com/openai/a20b7fc6-6f01-4618-ba35-37b40083f93e) | 建设高可用多租户分布式缓存平台，服务推理、身份、配额与产品，关注尾延迟、自动扩缩与成本。 | 要求 Redis/Memcached、网络与 Kubernetes 经验；缓存是跨团队核心基础设施，需定义路线图与成本/性能权衡。 |
| J-AI-07 | Anthropic, Staff Software Engineer, Environments Infrastructure | [原文](https://job-boards.greenhouse.io/anthropic/jobs/5367436008) | 建设 RL 环境框架与运行基础设施、生产 RL 运行监控；设计 API/抽象、类型安全、静默失败防护与可维护环境工具。 | Environments 组织；Python 深度、静态类型/异步、状态分布式系统（工作流/actor/durable execution）经验；轮岗嵌入研究团队。 |
| J-AI-08 | Anthropic, Staff+ Software Engineer, Product Sandboxing | [原文](https://job-boards.greenhouse.io/anthropic/jobs/5394943008) | 拥有 Claude 代码执行/浏览/Computer-Use 背后的安全执行环境：容器化工作负载、隔离与可扩展基础设施，服务百万级产品用户。 | Staff+ 跨组织架构与多月经纬；分布式系统、云、Kubernetes、多云网络与 Python/Go/Rust 经验；8+ 年与地点偏好属该岗位条件。 |
| J-AI-09 | Anthropic, Staff+ Software Engineer, Claude Managed Agents | [原文](https://job-boards.greenhouse.io/anthropic/jobs/5395767008) | 建设托管 Agent 平台：长时有状态会话、持久事件/状态存储、沙箱编排、流式、调度与多租户隔离；与模型代际联合重审 Harness 与评估。 | Agentic Systems/Platform；覆盖 Anthropic 托管沙箱、客户自托管与其他云；稳定 API、时长可达小时/天、恢复与成本效率。 |
| J-AI-10 | Anthropic, Engineering Manager, Agent Runtime Platform | [原文](https://job-boards.greenhouse.io/anthropic/jobs/5316593008) | 负责内部 Agent 运行时平台：安全凭证管理环境、容量规划、可复用原语、沙箱/隔离/凭证策略与平台可靠性。 | 管理岗 10+ 年平台/分布式系统、1+ 年管理；容器/VM 大规模编排、跨云容量与利用率、Harness 与安全敏感基础设施经验。 |
| J-AI-11 | Anthropic, Staff+ Software Engineer, Safeguards Infrastructure | [原文](https://job-boards.greenhouse.io/anthropic/jobs/5074908008) | 建设安全监测/干预系统：数据存储管理、指标与评估系统、人工与 Agent 审查工具、多层实时防御。 | Safeguards 团队；Python、跨栈、面向运营团队的工具；看信任与安全/滥用检测经验，服务安全与客户双重目标。 |
| J-AI-12 | Anthropic, Staff+ Software Engineer, Multi-Agent Systems | [原文](https://job-boards.greenhouse.io/anthropic/jobs/5505465008) | 为基础设施运维构建多 Agent 群体 Harness：编排、记忆/上下文、工具、权限护栏、人工监督、评估与事故根因。 | Infrastructure 组织；要求大规模分布式系统、Agent harness 实操、Linux/Kubernetes/云经验；是 Agent Infra 与 Harness 的交叉方向。 |
| J-AI-13 | E2B, Software Engineer, Infrastructure | [原文](https://jobs.ashbyhq.com/e2b/b183352f-bfbb-42fa-9e8f-a03f42162b74) | 拥有 Agent 云控制面：Go API/gRPC/OpenAPI、边缘代理与路由、跨云 Kubernetes、区域一致性；支撑单客户十万级并发沙箱。 | Series A，Firecracker 沙箱规模跨 GCP/AWS/Azure；控制面 Go/Postgres/Redis/GitOps，与系统工程师分工主机运行时。 |
| J-AI-14 | E2B, Software Engineer, Systems | [原文](https://jobs.ashbyhq.com/e2b/98c4b5ca-05c0-4456-9b86-78fa4922d448) | 建设每主机沙箱服务：创建/暂停/恢复/销毁、Linux 网络/内存/隔离；优化启动到 200ms 内、快照跨主机恢复与高密度。 | 主机运行时 Go/Linux；与 Prague 沙箱团队（Firecracker、guest kernel、存储、live migration）及基础设施团队协作；单主机约 200 沙箱。 |
| J-AI-15 | E2B, Security Engineer | [原文](https://jobs.ashbyhq.com/e2b/c4743f3a-333a-4d6c-8c50-0378f3bb7dac) | 保护 Firecracker microVM 基础设施：纵深防御、实时威胁检测、seccomp/eBPF/namespace、内核级控制与合规。 | Remote EU；8+ 年生产安全基础设施、大规模分布式系统与容器/microVM 加固经验；亚 200ms 性能约束。 |
| J-AI-16 | Cognition, Software Engineer, Infrastructure | [原文](https://jobs.ashbyhq.com/cognition/13fdacf7-b4dc-4b9a-ac43-addc87de79ec) | 为长时程 Devin/Windsurf 构建算力、编排、网络与平台系统，支撑百万级会话、沙箱环境、子代理与工具调用。 | Applied AI lab 的基础设施岗位；强调产品感、工程严谨与跨 compute/orchestration/network/platform 所有权。 |
| J-AI-17 | Cognition, Security Engineer | [原文](https://jobs.ashbyhq.com/cognition/71165bb4-9bc8-49df-9eca-49c4232f72ff) | 加固 Agent 执行面：沙箱/隔离/运行时控制、跨长时任务的工具使用安全、产品与基础设施安全控制。 | 安全团队；面向敏感代码、凭证与基础设施访问；DevOps/SDLC/云安全与应用安全并重，AI-native 开发工具场景。 |
| J-AI-18 | GitLab, Backend Engineer, Trusted Agentic Development | [原文](https://job-boards.greenhouse.io/gitlab/jobs/8935315002) | 建设 Agent 代码审查与验证后端：判断生成代码是否实现意图而非只过测试，提供反馈让 Agent 自纠，并度量采纳/信任质量。 | Remote Poland；Rust/Ruby/Go 语言感知验证，跨工程团队试点；不是 QA/测试自动化岗位，属于 Agent 平台/Harness 邻近职责。 |
| J-AI-19 | GitLab, Staff Software Engineer, AI Engineering: Agent Foundations | [原文](https://job-boards.greenhouse.io/gitlab/jobs/8988161002) | 定义 Agent 平台架构：步骤协调、工具/状态/上下文/模型选择、评估、接口契约、向后兼容、注入防御、工具权限与可观测。 | Staff 跨团队影响；Python/Go/Ruby，gRPC/GraphQL/REST，Flow Registry；用客户/生产使用、成功率、可靠性、延迟、成本驱动改进。 |
| J-AI-20 | Decagon, Staff Software Engineer, Agent Platform | [原文](https://jobs.ashbyhq.com/decagon/7df0a996-5a9f-496f-9f8b-c302983765b2) | 建设生产 Agent 运行时与模型编排层：工作流/工具/护栏路由、执行框架、实验平台、实时语音与长时执行可靠性。 | Agent Platform/Agent Harness 交叉；客服对话场景，要求低延迟与在线实验，团队会随模型演进重审系统设计。 |
| J-AI-21 | Replit, Staff Software Engineer, Agent Platform | [原文](https://jobs.ashbyhq.com/replit/43bd4e63-22c3-4b80-abd2-67eaf2c89790) | 建设 Agent 后端与协作运行时：高吞吐流式聊天、多人/Agent 共享 shell/文件系统/状态、实时无冲突协作、MCP 边界与 Linux 系统。 | Staff 8+ 年后端/系统/平台；OT/CRDT/Git 或事件溯源经验加分，产品工程与 Linux 系统交叉。 |

**证据等级说明**：21 条均为 A 级（企业官方 ATS/招聘页可读到具体职责）。本次未使用 B 级目录线索，也未采用第三方聚合页；未把任何单一职位的年限/地点/栈作为行业门槛。21 条链接在 2026-12-26 逐条访问返回 HTTP 200。

**岗位命名的差异。** “Agent Infra Engineer”作为独立 title 仍在形成，职责常嵌在 Agent Platform、Cloud Agents、Research Sandboxing、Agent Security、Agent Identity、Caching Infrastructure、Environments Infrastructure、Product Sandboxing、Claude Managed Agents、Agent Runtime Platform、Safeguards Infrastructure、Multi-Agent Systems、Infrastructure、Systems、Security Engineer、Agent Foundations、Agentic Development 等 title 中。同名岗位可能偏**平台控制面**、**沙箱/主机运行时**、**身份/安全**、**评估/RL 环境**或**应用 Harness**。本指南聚焦“多租户 Agent 执行平台”，把单任务 Harness、GPU 训练/推理引擎内部、通用 SRE 与业务任务成功标准划为相邻职责边界。

## 2. 行业通用能力 vs 公司/岗位特定条件

### 行业通用（21 个样本与技术资料交叉）

1. **隔离沙箱与执行环境**：容器/gVisor/microVM/VM 的隔离边界与选型、宿主内核与加固、syscall/权限收缩、镜像/模板固定、快照/恢复/fork、预热池与启动尾延迟、密度与 CoW 风险；安全岗位额外强调逃逸/侧信道/CVE 响应与运行时检测。
2. **工作区与制品生命周期**：overlay/卷/对象存储、租户唯一路径、快照/回滚、TTL 与孤儿回收、镜像/依赖 digest 与 SBOM、Coding/Computer-Use 差异环境。
3. **会话、状态与持久恢复**：Environment/Session/Event/Run/Step/Artifact 对象、追加事件日志、检查点与幂等键、未决动作对账、持久执行/确定性重放、暂停/恢复/备份/下载与 schema 版本兼容。
4. **调度、租约与多租户公平**：队列/worker 池/租约/fencing/抢占、层级配额/权重/上限/保留/借还、令牌桶/准入、噪声邻居与隔离等级、缓存/快照隔离、扩缩容/排空/会话亲和。
5. **弹性容量与单位成本**：按分位数/重尾/预热命中规划沙箱/worker/模型配额，拆解排队/启动/工具/存储/网络尾延迟；按租户/会话/工具/沙箱归因每成功任务成本、预算熔断与隔离溢价。
6. **身份、网络与工具网关**：工作负载/Agent/用户身份与委托、短期凭证代理与撤销、confused deputy 防护、租户网络默认拒绝/出网白名单/元数据封禁、工具注册/schema/版本/MCP 网关/审批与输出隔离。
7. **安全、供应链与治理**：镜像/依赖/模型/工具/MCP 供应链来源与签名、SBOM、策略即代码、运行时异常检测/隔离/取证、审计与调试日志分离、PII/留存/隐私影响评估、风险接受边界。
8. **控制面、可观测与可靠性**：声明式期望/观测对账、generation/conditions、幂等 finalizer、退避/队列、租约/fencing、多云端可移植性；OTel GenAI/Agent trace/span、受限指标基数、SLO/错误预算、灰度/schema 迁移/回滚、RPO/RTO/灾备演练、事故指挥与无责复盘。
9. **平台评估与演进决策**：负载/混沌/故障注入/安全评估、可复现基准与样本量、自建/托管/混合 TCO、锁定/退出条件、模型与 Harness 升级后的平台假设复核。

### 公司/岗位特定条件（不写成行业标准）

- **职级与年限**：Staff+/8+ 年/10+ 年（Anthropic Product Sandboxing、Safeguards、Agent Runtime Platform EM、GitLab Staff）、Staff 8+ 年（Replit）、1+ 年管理经验（Anthropic EM）属于岗位条件；本模型以 L1–L4 可观察责任替代年限硬门槛。
- **技术栈偏好**：Go/Python/Rust、Kubernetes、Redis/Memcached、Firecracker、eBPF、gRPC/OpenAPI/GitOps、CRDT/OT/Git 等是团队栈信号，不作为所有岗位的统一前置；指南只把其中机制纳入对应主题的可选工具箱。
- **地域与工作方式**：旧金山/纽约/伦敦/布拉格/Remote EU/Remote Poland、轮岗嵌入研究团队等属于组织安排，不外推为行业要求。
- **产品与领域差异**：RL/评估与合成数据沙箱（OpenAI Research Sandboxing、Anthropic Environments）强调吞吐与可复现；面向百万产品用户的沙箱（Anthropic Product Sandboxing、OpenAI Cloud Agents）强调多租户 SLO 与成本；GitLab/Decagon/Replit 的应用型 Agent 平台岗位与 Harness/应用职责更近；GitLab Trusted Agentic Development 偏代码验证与采纳质量；这些是相邻职责/方向，不把全部能力设为 Infra 必学。
- **测试/安全认证与背景审查**：部分岗位涉及安全审查、合规背景或 domain 经验（安全/支付等），属于组织与岗位条件，不写成行业通用技术能力。

## 3. 行业层级差异

- **L1（起步/转岗初期）**：能在模板与评审下部署加固沙箱会话、写基础配额/超时/回收、接入 trace 与一级 runbook；能解释隔离等级与基本状态语义。
- **L2（独立/模块 Owner）**：独立拥有一个平台模块（沙箱池/事件与状态服务/队列与租约/身份或工具网关/可观测），定义 API 与 SLO，完成崩溃/租约/多租户公平测试与灰度回滚；能对模块容量与成本给出可复算模型。
- **L3（高级/技术负责人）**：跨多模块与跨团队架构：多租户隔离等级、多资源公平与成本、跨区灾备/恢复、供应链与身份网关、运行时检测与事故演练；能用评估/故障注入证明平台变更并权衡自建/托管。
- **L4（专家/方向负责人）**：定义组织级 Agent Infra 标准、稳定 API 与多租户信任架构、多引擎/多云端/自托管布局、平台可靠性与隔离经济学；对长期锁定、风险接受与代际演进负责。

## 4. 技术趋势证据（2024–2026）

1. **托管 Agent 运行时成为一等平台**：2026 年头部厂商把 Agent、Environment、Session、Events、Vault、Memory、预算与自托管 worker 做成稳定 API，而不是让每个应用自行拼沙箱与状态。 信号：Anthropic Managed Agents 文档与 Claude Managed Agents 岗位把长时会话、环境、凭证/内存、自托管沙箱与恢复作为产品原语；E2B/OpenAI 岗位强调托管执行环境与平台可靠交付。。
2. **隔离引擎安全从“容器 vs VM”走向可测量与机密边界**：选型不再只看隔离类别，而是比较攻击面、补丁节奏、CVE 历史、信息泄露、叠加能力与机密计算；多租户平台开始要求持续准入测试。 信号：2026 年 AI Code Sandboxes 引擎级比较、ARM CCA 机密容器研究、Firecracker/gVisor 文档与 OpenAI/Anthropic/E2B 安全岗位共同指向“可验证隔离”。。
3. **长时有状态会话、持久执行与快照迁移**：Agent 会话可以运行数小时至数天，需断线续接、事件流回放、暂停/恢复、备份/恢复与跨节点/跨区迁移；事件日志、检查点与状态外置成为核心原语。 信号：Temporal/Restate/DBOS 等 durable execution、Firecracker/gVisor 快照、Managed Agents 的 session/pause/restore 与 E2B 的 snapshot 能力进入生产。。
4. **身份委托、凭证代理与工具/MCP 网关平台化**：Agent 以用户/组织身份行动需要细粒度委托、短期凭证、撤销、工作负载身份与统一工具网关；工具描述与 MCP 服务器成为新的供应链边界。 信号：OpenAI Agent Identity 岗位、SPIFFE/OAuth Token Exchange、MCP 2025-11-25 规范、MCP 安全综述与 ToolPriv 研究、托管平台 Vault/权限原语同步出现。。
5. **多租户公平、配额与噪声邻居治理**：Agent 扇出、并发工具调用与突发会话使单一租户可瞬间挤满沙箱池、推理配额和网络；平台需层级配额、公平队列、准入、隔离等级与成本归属。 信号：Kueue/KEDA 等队列与弹性原语、Anthropic/OpenAI 容量与多租户岗位、缓存隔离审计与 Agent 多 Agent 高扇出负载共同推动。。
6. **Agent 原生可观测、审计与成本计量**：一次会话的 trace 要串起模型、工具、沙箱命令与子代理；调试信号、合规审计与计费证据分离又可关联，成本需按租户/会话/工具/沙箱归因。 信号：OpenTelemetry GenAI 语义约定、Langfuse/LangSmith、TRAIL/HAL 评估基础设施、托管平台 OTel/用量/预算与 OpenAI 可观测岗位。。
7. **供应链、策略即代码与运行时响应硬化**：镜像、依赖、模型、工具描述与 MCP 服务器都需来源固定、SBOM、签名与变更重审；策略即代码、运行时异常检测与隔离处置成为平台默认能力。 信号：SLSA/Sigstore、OPA、SBOM、MCP 投毒/rug pull 研究、AI Code Sandboxes CVE 测量与 OpenAI Agent Security/E2B Security 岗位。。
8. **自托管/多云端与可移植平台契约**：客户要求数据驻留、自带云或私有集群运行沙箱，同时保持与托管环境一致的 API；控制面与数据面分离、版本偏差、能力矩阵和回滚成为平台设计题。 信号：Managed Agents 自托管 worker（Kubernetes/runc）、Anthropic/OpenAI 多云容量岗位、Kubernetes Operator/Lease、跨境数据与合规需求。。

**证据类型分层**：官方文档/产品规范（Managed Agents、E2B、Firecracker、gVisor、Kubernetes、KEDA、Kueue、MCP、SPIFFE/OAuth、Temporal/Restate/DBOS）提供机制/原语描述，不代表独立性能结论；2025–2026 预印本/研讨会论文（AI Code Sandboxes 2026、CacheProbe 2026、Auditing Prompt Caching 2025、MCP 2025-11-25 规范与安全综述等）用于风险维度、方法与前缘观察，不把单篇论文数值当行业基准；企业岗位 JD 提供职责/边界信号，不作为技术效果证明。各单元在“假设与口径”“局限”中标注来源类型与不确定性。

## 5. 课程与知识基线

- 指南不绑定某门课程或认证：以站内唯一知识主题/单元为正文底座，外部只作为来源与延伸；公开课程/官方教程（Kubernetes、Firecracker/gVisor、Temporal/Restate/DBOS、OpenTelemetry GenAI、SLSA、SPIFFE 等）用于核对术语与机制。
- 学习路线按背景（零基础、后端/分布式、平台/SRE/云、Agent Harness/应用、安全/红队/合规）设置跳过条件与 7 个阶段门禁，避免重复基础；每阶段用可观察产出与失败判据验收，不以“看完课程”作为完成。
- 课程/论文覆盖缺口明确：多租户公平与隔离经济学、Agent 原生状态/恢复语义、跨云可移植性与控制面 fencing 仍缺少统一公开教材；本次通过 3 个深度单元与 10 个前沿专题把这些缺口显式化。

## 6. 调研限制

1. **样本代表性**：21 条样本集中于美国头部模型厂商与 AI 原生/基础设施公司（OpenAI 6、Anthropic 6、E2B 3、Cognition 2、GitLab 2、Decagon 1、Replit 1），缺少中国/欧洲传统行业甲方、外包、中小企业与公共部门逐岗样本；不用于推算薪资、录取率、学历或地域门槛。
2. **岗位命名漂移**：独立 title 仍在形成，相邻岗位（Harness、AI Infra、SRE、安全、RL 环境）职责边界在部分公司重叠；本指南用能力与交付物边界建模，投递/组织设计时需逐条核对团队实际边界。
3. **动态页面与证据获取**：部分企业招聘页为动态渲染或需地域可访问性，本次仅对能直接读取官方 ATS 原文的 21 条记为 A 级；未使用第三方聚合页作为能力证据。2026 年产品文档/预印本未经长期同行评议与独立复现，指南以条件化表述与“观察信号”标注。
4. **未做外部专家盲审**：能力模型、面试答案与 3 个新增单元经过内部一致性与自动质量门禁验收，但未组织外部平台/安全专家双盲复核；残余审阅缺口见 final-report.md。
5. **数字与阈值**：指南中的算例（容量、退避、租约窗口、隔离溢价、哈希碰撞等）是教学示意，参数/假设已在单元内写明，不能直接当作任何厂商生产基准。

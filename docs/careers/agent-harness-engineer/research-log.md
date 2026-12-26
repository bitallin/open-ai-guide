# 调研记录：Agent Harness 工程师

- 调研与核验日期：2026-12-26
- 方法：直接访问企业官方招聘 ATS 接口与岗位页面（Greenhouse / Ashby）获取 A 级岗位原文；官方规范/工程博客、同行评议论文与预印本用于技术趋势交叉校验；不把搜索摘要、第三方转载或聚合页当能力证据。
- 证据纪律：单个公司的年限、地点、语言栈、框架、职级、行业经验与薪酬不写成行业硬门槛。能力模型以“可观察交付物、决策对象与失败代价”组织，不按公司 JD 拼接；Job title 不作为唯一分类依据。

## 1. 岗位样本（19 条 A 级官方招聘原文）

| ID | 组织 / 岗位 | 来源 | 可核验职责信号 | 对能力模型的含义与特定条件 |
| --- | --- | --- | --- | --- |
| J-AH-01 | OpenAI, Software Engineer, Codex Core Agents | [Ashby](https://jobs.ashbyhq.com/openai/7ade7a12-845c-4e3a-af23-c028420bd181) | 建设 Codex 的“kernel”：核心执行循环与模型接口、沙箱化执行、编排、有状态工作流、app-server/SDK 边界、长时状态与记忆、模型 rollout，以及 token/延迟/可靠性/成本/容量包络。 | 执行控制层是独立系统职责；分布式/基础设施背景、容器/沙箱、Rust 加分、旧金山属于平台团队条件。 |
| J-AH-02 | OpenAI, AI Systems Engineer, Codex Agents | [Ashby](https://jobs.ashbyhq.com/openai/de06790a-7243-4e33-a6f1-e7bd34009588) | 拥有“把模型能力变成真实行动的 agent harness”；解释模型输出、安全执行动作；通过评估/实验/调试区分 harness、模型、推理运行时与产品失败；对提示、模型接口、上下文构造、工具策略做消融。 | 失效归因与受控消融是 Harness 核心能力；跨 Rust/Python/API/编排/评估经历属于岗位条件。 |
| J-AH-03 | OpenAI, Software Engineer, API Agents | [Ashby](https://jobs.ashbyhq.com/openai/a6ab3111-7092-4da2-a7a6-71e01351bfda) | 建设共享 agent harness 与后端：搜索/连接上下文、computer use、记忆、工具执行、委派与子代理、多代理协调、安全执行、身份权限、可观测、评估、可靠性与成本延迟。 | 工具、上下文、权限、恢复与评估是共享执行层构件；7+ 年与旧金山是该公司条件。 |
| J-AH-04 | OpenAI, Software Engineer, Agent Platform | [Ashby](https://jobs.ashbyhq.com/openai/783704d7-5afa-45aa-899b-1d6799f73004) | 平台服务让 Agent 执行代码、使用工具、交互外部系统：API/平台抽象、执行编排、状态、资源分配、重试与恢复、可靠性/时延/效率、容量规划与全生命周期运营。 | 相邻平台职责证据：状态、恢复、容量与产品化接口；与单任务 Harness 共享语义但偏平台层。 |
| J-AH-05 | OpenAI, Software Engineer, Cloud Agents | [Ashby](https://jobs.ashbyhq.com/openai/f6278b60-dd42-4aa8-a3cd-c105f75ae8ae) | 为云端长时 Agent 构建编排、沙箱隔离、安全环境连接、密钥与身份、可观测、可靠性与成本控制；把复杂基础设施抽象为产品团队可用的平台。 | 相邻 Infra/平台证据：沙箱、凭证、可观测与长时运行；9+ 年与云平台经验不外推。 |
| J-AH-06 | OpenAI, Software Engineer, Research Sandboxing | [Ashby](https://jobs.ashbyhq.com/openai/c1316397-25bb-4add-9e9d-0e3ea8ba929a) | 为 RL、评估与合成数据构建沙箱计算平台：单机容器/VM 隔离到跨集群调度，强调启动延迟、资源配额、快照与强隔离。 | 相邻 Infra 证据；不把集群规模与虚拟化实现计入 Harness 主模型。 |
| J-AH-07 | Anthropic, Staff+ Software Engineer, Claude Managed Agents | [Greenhouse](https://job-boards.greenhouse.io/anthropic/jobs/5395767008) | 最明确的 harness 定义：调用模型、路由工具、管理上下文（缓存/压缩/记忆）、从错误恢复的循环；假设随时间过时并用 eval 证明；长时 session、持久事件存储、沙箱编排、流式与多租户；稳定 API 原语（agents/environments/sessions/vaults/event streams）与 outcome-driven execution。 | 提供“Harness 假设会过时”“稳定 API 原语”“评估驱动简化”的直接证据；Staff+、8+ 年与纽约/旧金山是团队条件，平台/多租户部分划归 Infra 边界。 |
| J-AH-08 | Anthropic, Staff+ Software Engineer, Product Sandboxing | [Greenhouse](https://job-boards.greenhouse.io/anthropic/jobs/5394943008) | 为 Claude 的代码、网页与计算机使用构建安全执行环境：不可信代码执行要安全、快速、可靠到产品团队无需理解底层。 | 相邻 Sandbox/安全证据；用于权限/沙箱边界与隔离经济学，不要求 Harness 工程师实现全部沙箱引擎。 |
| J-AH-09 | Anthropic, Security Software Engineer, Claude Code | [Greenhouse](https://job-boards.greenhouse.io/anthropic/jobs/5501749008) | 跨 CLI/IDE/桌面/云拥有 Claude Code 安全模型：沙箱与隔离、不可信仓库/输入/提示注入防御、远程会话与凭证隔离、网络加固、企业审计与策略。 | 权限架构、不可信数据流与凭证隔离的证据；安全深度与 8+ 年属于该安全岗位条件。 |
| J-AH-10 | Anthropic, Staff Software Engineer, Claude Code | [Greenhouse](https://job-boards.greenhouse.io/anthropic/jobs/5383610008) | 构建编码 Agent 工具：tool-use、chaining/orchestration 模式、提示工程、工具与评估共享、跨 CLI/IDE/容器化环境的开发者体验；与研究者共同用共享工具与 evals 改进模型能力。 | Coding Harness / ACI 与领域产品的交叉证据；全栈/React/TS 与 6+ 年是该岗位条件。 |
| J-AH-11 | Anthropic, Model Performance Software Engineer, Claude Code | [Greenhouse](https://job-boards.greenhouse.io/anthropic/jobs/5098025008) | 在工程与研究交界设计 eval 框架、研究基础设施与内部工具，测量跨多样编码任务的模型能力、支撑规模化实验并连接产品优先级与模型能力。 | 评估基础设施与归因是独立能力；Staff/Principal、10+ 年是条件。 |
| J-AH-12 | Anthropic, Engineering Manager, Agent Runtime Platform | [Greenhouse](https://job-boards.greenhouse.io/anthropic/jobs/5316593008) | 为内部 Agent 提供安全、凭证托管的计算与运行时，定义安全执行、沙箱/隔离/凭证管理，构建可组合复用原语；加分项明确写“harness engineering”。 | 管理职责不纳入 IC 模型；佐证 harness engineering 已成为独立能力标签。 |
| J-AH-13 | GitLab, Senior Software Engineer, AI Engineering: Agent Foundations | [Greenhouse](https://job-boards.greenhouse.io/gitlab/jobs/8987961002) | 改进运行多步任务的 core harness：让 Agent 在模型或工具失败后恢复；建设可复用的 Flow Registry、工具使用/上下文管理/失败恢复共享组件；用评估、客户反馈与生产数据看成功率/可靠性/延迟/成本；维护 gRPC/GraphQL/REST 契约。 | 恢复、共享组件、评估与 API 契约是通用能力；LangGraph、Ruby/Go/Python、Remote 与 on-call 是公司条件。 |
| J-AH-14 | GitLab, Staff Software Engineer, AI Engineering: Agent Foundations | [Greenhouse](https://job-boards.greenhouse.io/gitlab/jobs/8988161002) | 设定跨团队方向：设计 Agent/flow 如何协调步骤、用工具、管理状态/上下文、选择模型，决定哪些步骤保留人类控制；定义评估标准，建设向后兼容、注入防御、工具权限、可观测与测试标准并处理复杂事故。 | L3–L4 职责直接证据：跨团队架构、人机控制边界、兼容/安全/测试标准与事故处理。 |
| J-AH-15 | Perplexity, Member of Technical Staff (AI Software Engineer, Agent Engine) | [Ashby](https://jobs.ashbyhq.com/Perplexity/a095d600-f2a8-456b-bfc5-a6767be0a90b) | Agent Engine 明确招聘“frontier agent harnesses”：基于复杂多模态状态的动作/决策模型、本地/无头云/自定义执行器的一致抽象、权限架构与 payload 分类器、Agent Skills/插件架构、浏览器/CDP/Playwright 等方向。 | 统一执行器抽象、权限与 Skills/插件架构是通用能力；Python 主、四选一方向经验与旧金山是公司条件。 |
| J-AH-16 | Decagon, Staff Software Engineer, Agent Platform | [Ashby](https://jobs.ashbyhq.com/decagon/7df0a996-5a9f-496f-9f8b-c302983765b2) | 把“agent harness”定义为路由、执行逻辑、工具编排与控制面：会话完整生命周期，多模型编排（router/planner/supervisor）、工具调用、安全约束、实时语音与长时执行；离线评估与在线 A/B、可观测/测试/仿真驱动迭代，并随模型能力重审系统设计。 | 路由/控制面、会话生命周期与评估迭代是通用能力；实时语音是产品条件，不设为所有 Harness 岗位门槛。 |
| J-AH-17 | Harvey, Staff Software Engineer, Agents | [Ashby](https://jobs.ashbyhq.com/harvey/fc038666-be6f-4365-be8d-fb46e520473d) | 为专业服务工作设计 Agent 环境与动作、模型选择、上下文窗口管理、工具与 skill 编写、评估 harness；用缓存、并行工具调用、子代理模式优化延迟；完善可观测与性能剖析。 | 上下文/缓存、并行工具、评估与性能组合具通用性；法律领域、Staff、10+ 年是公司条件。 |
| J-AH-18 | Replit, Staff Software Engineer, Agent Platform | [Ashby](https://jobs.ashbyhq.com/replit/43bd4e63-22c3-4b80-abd2-67eaf2c89790) | 建设 Agent 与产品/用户之间的运行时接口：高吞吐流式服务、“Multiplayer Computer”让人类与 Agent 共享 shell/文件系统/状态且实时无冲突、Agent 与内部/外部系统（含 MCP）的持久接口；偏好事件溯源、CRDT/OT/Git 与 Linux 系统经验。 | 运行时接口、状态共享、流式与 MCP 持久接口是通用问题；CRDT/OT 偏好与 Foster City 属于岗位条件。 |
| J-AH-19 | Ramp, Research Engineer, Agentic Systems | [Ashby](https://jobs.ashbyhq.com/ramp/f90d32c1-7c10-4161-8913-075e1b423697) | 设计高扇出 Agent 系统：任务如何拆、每个 Agent 看到什么、多少 Agent、模型路由；上下文设计、自验证、投票/共识与何时更多 Agent 不再有帮助；抽样与自动验证衡量最终精度/召回，按每有用结果降成本与延迟。 | 条件化多 Agent、高扇出与每有效结果成本是前沿能力；多 Agent 是特定路线而非默认范式。 |

**证据等级说明**：19 条均为 A 级（企业官方 ATS/招聘页可读到具体职责）。本次未使用 B 级目录线索，也未采用第三方聚合页；未把任何单一职位的年限/地点/栈作为行业门槛。

**岗位命名的差异。** “Agent Harness Engineer”作为独立 title 仍在形成，职责常嵌在 Codex Core Agents、Claude Managed Agents、Agent Foundations、Agent Engine、Agent Platform、Claude Code、Model Performance、Product Sandboxing 等 title 中。同名岗位可能偏**单任务 Harness**、**平台/运行时**、**安全/沙箱**或**领域产品**。本指南聚焦“单任务执行控制层”，把平台多租户、沙箱引擎实现与安全合规签字划为相邻职责边界。

## 2. 行业通用能力 vs 公司/岗位特定条件

### 行业通用（19 个样本与技术资料交叉）

1. **执行控制与任务契约**：显式 loop/状态机、转移条件、终止/预算/升级、模式选择（工作流 vs 自主 vs outcome-driven），并记录 Harness 对模型能力的假设。
2. **工具契约与 ACI**：schema/描述、参数校验、错误分类、并行/取消、工具权限与版本；MCP/A2A/Skills/function calling 的协议适配、信任与故障处理。
3. **上下文、记忆与工作区**：token 预算/布局、压缩与工件外置、前缀缓存、跨会话接续、文件/仓库状态与共享工作区。
4. **权限、安全与沙箱**：最小权限、能力授权、分级审批、不可信输入/数据流隔离、凭证最短暴露、沙箱边界、审计与供应链信任。
5. **持久化与恢复**：事件日志、检查点、幂等键、未决动作对账、取消/超时/活锁、故障注入与可验证续跑。
6. **验证与反馈闭环**：终态断言、可执行测试、critic 边界、失败回填、迭代停止条件与验证器误判/成本。
7. **评估、归因与披露**：终态成功率、pass^k、轨迹/trace 语义、每成功成本、受控消融、模型/Harness/工具/编排失效归因、回归门禁与披露。
8. **编排、领域与演进判断**：条件化多 Agent/高扇出、Coding/Computer-Use/研究/实时领域控制层、容量/成本建模、模型升级后的假设重审与 API 兼容。

### 公司/岗位特定条件（不写成行业标准）

- 年限与级别：7+ 年（OpenAI API Agents）、8+ 年（Anthropic Managed Agents/Product Sandboxing/Claude Code Security/Replit）、9+ 年（OpenAI Cloud Agents）、6+ 年（Anthropic Claude Code）、10+ 年（Anthropic Model Performance、Harvey）、Staff+/Senior 头衔与管理经验。
- 语言、框架与平台：Rust/Python/Go/TypeScript/React、Kubernetes/VM、Claude Agent SDK/Managed Agents、LangGraph、Temporal/Restate、内部 Flow Registry、CRDT/OT/Git、CDP/Playwright。
- 领域与工作方式：法律（Harvey）、实时语音（Decagon）、Coding/IDE（Anthropic/GitLab）、高扇出研究（Ramp）、旧金山/纽约/Foster City、混合办公、on-call、签证与安全审查。
- 薪酬、股权、招聘批次与团队规模不进入能力模型。

## 3. 行业层级差异

- **L1 起步（校招/转岗初期）**：在明确设计与评审下实现受约束 Harness 组件：显式循环、2–5 个工具、上下文压缩、检查点与基础轨迹；能解释状态机、错误分类、幂等键与上下文预算，并保留失败证据升级。
- **L2 独立（中级 Harness 工程师）**：独立负责一个 Harness 模块或共享组件，从接口、实现到评估与上线迭代；能定义状态/错误/幂等/恢复语义，从轨迹分离模型/工具/上下文/编排问题，并用受控消融与回归门禁证明改动有效。
- **L3 高级/技术负责人**：对一条 Harness 路径或跨业务共享执行层负责：协议/权限/状态模型、领域 Harness、评估体系、成本与可靠性目标；把模糊目标转成架构与路线，处理跨组件事故并带教。
- **L4 专家/方向负责人**：定义组织级 Harness 与执行层战略：稳定 API 与平台边界、模型—Harness 协同路线、安全与可靠性标准，影响研究与产品方向；在高不确定下设定问题、资源配置与停止条件。

层级以责任范围、自主性、交付物与证据判断，不以年限或头衔替代。

## 4. 技术趋势证据（2024–2026）

| 趋势 | 代表证据 | 可确认变化 | 对 Harness 工程师的能力影响 |
| --- | --- | --- | --- |
| Harness 成为独立岗位与平台原语 | 19 条 2026 官方岗位（尤其 J-AH-01/02/07/13/14/15/16）；Claude Agent SDK（2025）；Claude Managed Agents 招聘原文（2026） | 执行循环、工具/上下文/恢复/评估被描述为可复用原语，而非框架内部细节；API 需要稳定状态/事件/恢复语义 | 必须定义控制语义与稳定契约；不能只“会调框架”；模型升级时要重审假设 |
| 模型—Harness 协同与“过时脚手架” | Anthropic Long-running agents harness（2025）；Model—Harness 协同与披露预印本（2026）；Claude Managed Agents 原文“假设会过时，用 eval 证明” | 模型能力提升会替代部分脚手架子功能；Harness 需显式记录假设并做模型×Harness 对照 | 需要做受控消融、任务×模型交互、简化/移除旧脚手架并保留回归证据 |
| 长时有状态会话与持久恢复 | Claude Managed Agents/Codex Core/Long-running agents（2025）；LangGraph Persistence/Interrupts；Temporal/Restate 文档；Durable execution 实践 | 长任务默认需要事件日志、检查点、幂等、未决动作对账、流式与取消；断线/重启后续跑成为产品要求 | 需要设计 goal/state/工具执行/验收全链路恢复，做故障注入与对账；不能只在对话层重试 |
| 上下文压缩、工件、记忆与缓存协同 | Effective context engineering（2025）；Context Rot（2025）；Lost in the Middle（2023）；ACON（2025）；Claude 压缩/记忆/缓存文档 | 长窗口 ≠ 有效利用；压缩会丢约束/证据；缓存布局与压缩时机相互影响；项目仍需外置工件 | 需要 token 预算、压缩保真（约束/证据/可验证事实）、工件恢复与缓存友好布局；不能把历史无限摘要 |
| 安全-by-design 的权限与不可信数据流 | MCP 规范（2025-11-25）；MCP 安全综述（ACM TOSEM 2026）；AgentDojo（NeurIPS 2024）；CaMeL（SaTML 2026）；ToolPrivBench（EMNLP Findings 2026）；Claude Code Security 岗位 | 注入经网页/邮件/工具结果/协议进入；模型存在过度权限选择倾向；提示提醒不是控制 | 需要威胁建模、权限矩阵、审批分级、数据流隔离、沙箱与凭证代理、红队回归；不能依赖 system prompt |
| 沙箱安全与隔离经济学 | Product Sandboxing/Research Sandboxing 岗位；AI code sandboxes 综述（2026）；Firecracker/gVisor 文档；Terminal-Bench 2.0（2026） | 隔离力度、启动时延、持久化与资源成本形成三角；不可信代码执行与可复现环境成为产品前提 | 需要选择隔离等级、控制预热/快照/配额、验证生命周期回收与逃逸面；不能把“有容器”当安全 |
| 评估转向终态、可靠性、成本、归因与披露 | HAL（2025）；AI Agents That Matter（2024）；TRAIL（2025）；OTel GenAI 语义约定；SWE-rebench（2025）；Terminal-Bench；Harness 披露与榜单审计（2026）；Benchmarks as Software（2026） | 单次 pass@1 不足；轨迹错误定位、pass^k、每成功成本、消融归因、披露与持续基准成为必要 | 需要可复现任务、终态验证、trace/span、统计区间与模型升级门禁；不能只报平均成功率 |
| 工具协议生态与协议故障 | MCP 规范与安全综述；A2A 规范；Agent Skills；MCP Faults（2026）；工具供应链工作 | 协议层错误、信任边界、版本兼容与跨服务器组合成为真实故障源 | 需要区分协议/工具/模型故障，做 schema 校验、超时/取消/重试语义与工具目录治理；不能把协议当免治理插件市场 |
| 条件化多 Agent、高扇出与活性治理 | Anthropic multi-agent research system（2025）；Don't Build Multi-Agents（2025）；Why Do Multi-Agent LLM Systems Fail?（NeurIPS 2025）；Livelock in the Agent Harness（2026）；Ramp 岗位 | 多 Agent 在可并行、可独立验证任务有收益，但协调/上下文割裂/错误传播/活锁抵消收益 | 需先证明单 Agent/工作流不足，再设计验证/合并/预算/活性监控；不能把多 Agent 当默认范式 |
| 可训练 Harness、验证器与 RL 环境 | SWE-RL/SWE-Gym（2025）；Code as Harness（2026）；验证器/测试时计算工作；Codex Agents 岗位 | Harness 轨迹、环境与验证器成为训练/评估信号；模型能力与执行官协同演进 | 需要知道哪些 Harness 组件可学习/应保留为确定性保障，及如何构造可复现环境与奖励信号 |

## 5. 课程与知识基线

- 站内已发布理论：`agents` 领域 4 方向 / 42 主题 / 196 单元（Agent 基础、Harness、Infra、Multi-Agent）；`eval` 领域评估/安全/研究；`apps`、`core`、`sys` 相关主题提供先修。
- 公开课程/规范基线：Stanford CS224N、Berkeley LLM Agents 课程、Anthropic Building Effective Agents / Context Engineering / Multi-agent Research System 工程博客、OpenAI Agents SDK 与 Codex 文档、Claude Agent SDK/Managed Agents 文档、LangGraph Persistence/Interrupts、Temporal/Restate 文档、MCP/A2A/Skills 规范、OpenTelemetry GenAI 语义约定、SWE-bench/SWE-rebench/Terminal-Bench/HAL/TRAIL/OSWorld/WebArena/τ-bench 系列。
- 缺口审查结论（详见 `gap-audit.md`）：现有理论在 loop、工具、上下文、权限、恢复、验证、评估、领域 Harness 上覆盖完整；面向 Harness 工程师的缺口集中在“Harness 假设与模型协同”“Harness 失效归因与受控消融”“Harness 披露/持续基准”三处，本次回补到 `agents` 领域的三个知识单元（`agt.harness.loop.co-design`、`agt.harness.eval.attribution`、`agt.harness.eval.disclosure`）。原有 `agt.harness.loop` 由 5 单元变为 6、`agt.harness.eval` 由 5 单元变为 7，故将主题单元上限从 3–5 调整为 3–8（见设计文档 20）。

## 6. 调研限制

1. **样本代表性**：A 级样本以美国头部模型厂商与 AI 原生/平台公司为主，缺少中国/欧洲传统行业甲方、外包交付与中小企业逐岗正文；不用于统计薪资、录取率、学历比例或面试频率。
2. **动态页面与地域**：企业 ATS 接口可能随时下线或改版；本次抓取记录 URL 与内容摘要，日期 2026-12-26，未保存整页快照。
3. **岗位名称漂移**：“Agent Harness”独立 title 仍在形成，职责常嵌在 Platform/Runtime/Sandbox/Agent Foundations 岗位中；边界随团队成熟度变化，投递时需逐条核对。
4. **2026 证据时效**：2025–2026 预印本、技术报告与产品文档（MCP/A2A/Skills、Managed Agents、榜单审计等）未经长期独立复现；指南以条件化表述与“观察信号”标注。
5. **能力与时长模型**：L1–L4、周数、路线均为教学建模，不是招聘承诺；实际进度取决于基础、投入与反馈质量。
6. **范围边界**：不建设新的工程实战、运行代码与 Demo；集群调度、多租户平台、沙箱引擎实现、基座/后训练算法与推理内核只在边界与选修中提及；面试答案是可复用的结构化教学答案，不是唯一标准答案。

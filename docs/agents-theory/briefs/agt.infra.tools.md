# 写作简报 · 工具注册中心与权限网关

- 主题 ID：`agt.infra.tools`
- 所属方向：`agt.infra` · Agent Infrastructure
- 主题页文件：`src/content/handbook/agents/infra/tools.md`
- 单元目录：`src/content/handbook/agents/infra/tools/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.harness.tools, agt.harness.permissions
- 相关主题：agt.harness.protocols, agt.infra.security
- 方向调研笔记：`docs/agents-theory/research/agt.infra.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

本主题讨论 Agent 如何安全地发现和调用工具：用注册表管理工具清单、参数 schema 与版本，通过 MCP 网关统一接入并中介调用，以凭证代理和短期令牌避免把长期密钥交给沙箱，并用策略引擎对调用做白名单、审批与风险分级。

## 本模块知识单元（按顺序写独立文件）

### 1. 工具注册表与 schema 版本管理（`agt.infra.tools.registry-schema`）
- 文件：`src/content/handbook/agents/infra/tools/registry-schema.md`
- order：1
- 摘要：注册表为每个工具保存稳定 ID、描述、JSON Schema 参数、权限范围、副作用类型与版本号，按租户或角色过滤可见工具；schema 变更需遵循兼容性规则与弃用周期，否则模型生成的调用参数会在升级后批量失效。
- 必须覆盖的要点：
  - 工具清单包含唯一 ID、参数 schema、输出 schema、权限 scope 与版本
  - schema 演进区分兼容新增字段与破坏性变更，并保留弃用迁移窗口
  - 按角色与租户过滤可见工具，减少模型误选与越权暴露
  - 对参数做服务端校验与类型转换，不信任模型输出直接透传
  - MCP 2025-11-25 已有 Registry/Extensions 与工具元数据；注册表以摘要固定 schema 并支持版本/弃用，工具描述本身需审核
- 绑定来源 ID：mcp-spec、mcp-security-survey-2025、daytona-docs

### 2. MCP 网关与协议中介（`agt.infra.tools.mcp-gateway`）
- 文件：`src/content/handbook/agents/infra/tools/mcp-gateway.md`
- order：2
- 摘要：MCP 网关位于 Agent 客户端与工具服务器之间，统一处理会话初始化、能力协商、工具列表聚合、命名空间隔离、认证、限流与审计；只暴露审核过的服务器和工具，避免 Agent 直接连接内部系统，也便于按租户做差异化授权。
- 必须覆盖的要点：
  - 网关聚合多个 MCP server 的工具列表，并以命名空间避免名称冲突
  - 在 initialize 阶段协商协议版本与 capabilities，按客户端能力裁剪功能
  - 统一施加认证、限流、审计与出网策略，不让模型直连内部网络
  - 对工具返回内容做长度截断与不可信标记，降低间接提示注入风险
  - MCP 2025-11-25 新原语 Tasks（长时异步）、Elicitation、Extensions、Registry；网关需版本协商、任务状态与故障降级
- 绑定来源 ID：mcp-spec、mcp-faults-2026、mcp-security-survey-2025、prompt-injection-protocol-2025

### 3. 凭证代理与最小权限令牌（`agt.infra.tools.credential-broker`）
- 文件：`src/content/handbook/agents/infra/tools/credential-broker.md`
- order：3
- 摘要：沙箱不应持有长期密钥；凭证代理在调用发生时向密钥管理服务请求短期、限定受众与权限的令牌，或通过 OAuth 2.0 Token Exchange 把用户委托身份换成下游可接受的范围受限令牌，调用结束即回收。
- 必须覆盖的要点：
  - 沙箱运行时只拿到占位凭证或无凭证，由代理在服务端注入真实密钥
  - 基于 RFC 8693 的令牌交换携带受众、scope 与委托链，避免权限放大
  - Vault 等系统提供动态凭证、TTL 租约与吊销，减少静态密钥暴露面
  - 按工具划分权限并审计每次凭证签发，防止 confused deputy 问题
  - MCP OAuth 资源服务器模型：RFC 9728 受保护资源元数据 + RFC 8707 资源指示器 + RFC 8693 令牌交换；工作负载身份（SPIFFE SVID）与用户委托链分离
- 绑定来源 ID：rfc8693、vault-docs、rfc9728、spiffe-overview

### 4. 调用策略、审批与风险分级（`agt.infra.tools.policy-gate`）
- 文件：`src/content/handbook/agents/infra/tools/policy-gate.md`
- order：4
- 摘要：工具网关用策略即代码定义允许、拒绝与需审批的调用；按副作用把工具分为只读、写入与破坏性操作，高风险调用要求人工确认或二次验证，同时限制速率与参数范围。策略结果应被记录并在版本变更时回归测试。
- 必须覆盖的要点：
  - OPA/Rego 等策略引擎集中评估租户、角色、参数与环境上下文
  - 工具按只读、可逆写入、不可逆/高成本分级，决定自动执行或审批
  - 对参数范围、金额、目标路径等设置硬约束，防止合法工具的越权使用
  - 策略决策日志与版本化测试保证规则变更可审计、可回滚
  - 工具投毒与审批后变更（rug pull）的策略层检测：schema 变更重审、按工具风险分级与异常调用阻断
- 绑定来源 ID：opa-docs、mcp-spec、mcp-security-survey-2025、owasp-llm-top10-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `mcp-spec` · standard · 2025 · Model Context Protocol Specification (2025-11-25) — MCP Contributors；官方规范；JSON-RPC、授权与工具/资源/提示语义 https://modelcontextprotocol.io/specification/2025-11-25
- `rfc8693` · standard · 2020 · RFC 8693: OAuth 2.0 Token Exchange — Jones, Nadalin, Campbell et al.；IETF 标准；委托场景下的受限令牌交换 https://www.rfc-editor.org/rfc/rfc8693
- `opa-docs` · docs · 2026 · Open Policy Agent Documentation — OPA Contributors；官方文档；策略即代码与决策日志 https://www.openpolicyagent.org/docs/latest/
- `mcp-security-survey-2025` · survey · 2025 · Model Context Protocol (MCP): Landscape, Security Threats, and Future Research Directions — Xinyi Hou, Yanjie Zhao, Shenao Wang et al.；综述；MCP 生态与安全威胁 https://arxiv.org/abs/2503.23278v3
- `mcp-faults-2026` · paper · 2026 · Tool-Calling LLM Agents Under Realistic MCP Faults: Scale Does Not Purchase Fault Tolerance — Antonio Ken Iannillo et al.；预印本；MCP 协议层故障注入研究 https://arxiv.org/abs/2610.32555
- `prompt-injection-protocol-2025` · survey · 2025 · From Prompt Injections to Protocol Exploits: Threats in LLM-Powered AI Agents Workflows — Mohamed Amine Ferrag, Norbert Tihanyi, Djallel Hamouda et al.；综述；提示注入到协议利用 https://arxiv.org/abs/2506.23260v2
- `rfc9728` · standard · 2025 · RFC 9728: OAuth 2.0 Protected Resource Metadata — M.B. Jones, P. Hunt, A. Parecki；IETF 标准（2025-04）；资源服务器元数据发现，是 MCP/Agent 工具服务 OAuth 授权发现的基础（配套 RFC 8707 资源指示器，2020） https://www.rfc-editor.org/rfc/rfc9728
- `spiffe-overview` · standard · 2026 · SPIFFE Overview — SPIFFE Project (CNCF)；官方规范概览（2026-12-25 访问）；动态异构工作负载的 SPIFFE ID、SVID 与信任域，是 Agent/沙箱工作负载身份的开放标准 https://spiffe.io/docs/latest/spiffe-about/overview/
- `vault-docs` · docs · 2026 · HashiCorp Vault Documentation — HashiCorp；官方文档；动态凭证、租约与审计设备 https://developer.hashicorp.com/vault/docs
- `owasp-llm-top10-2025` · standard · 2025 · OWASP Top 10 for LLM Applications 2025 — OWASP GenAI Security Project；开放安全风险清单（2025 版）；社区共识文档 https://genai.owasp.org/llm-top-10/

单元绑定来源：
- `daytona-docs` · docs · 2026 · Daytona Documentation — Daytona；官方文档（2026-12-25 访问）；Agent 沙箱平台的隔离、快照、预热池、持久化、MCP Server、Computer Use 与 OpenTelemetry 观测等功能 https://www.daytona.io/docs
- `mcp-faults-2026` · paper · 2026 · Tool-Calling LLM Agents Under Realistic MCP Faults: Scale Does Not Purchase Fault Tolerance — Antonio Ken Iannillo et al.；预印本；MCP 协议层故障注入研究 https://arxiv.org/abs/2610.32555
- `mcp-security-survey-2025` · survey · 2025 · Model Context Protocol (MCP): Landscape, Security Threats, and Future Research Directions — Xinyi Hou, Yanjie Zhao, Shenao Wang et al.；综述；MCP 生态与安全威胁 https://arxiv.org/abs/2503.23278v3
- `mcp-spec` · standard · 2025 · Model Context Protocol Specification (2025-11-25) — MCP Contributors；官方规范；JSON-RPC、授权与工具/资源/提示语义 https://modelcontextprotocol.io/specification/2025-11-25
- `opa-docs` · docs · 2026 · Open Policy Agent Documentation — OPA Contributors；官方文档；策略即代码与决策日志 https://www.openpolicyagent.org/docs/latest/
- `owasp-llm-top10-2025` · standard · 2025 · OWASP Top 10 for LLM Applications 2025 — OWASP GenAI Security Project；开放安全风险清单（2025 版）；社区共识文档 https://genai.owasp.org/llm-top-10/
- `prompt-injection-protocol-2025` · survey · 2025 · From Prompt Injections to Protocol Exploits: Threats in LLM-Powered AI Agents Workflows — Mohamed Amine Ferrag, Norbert Tihanyi, Djallel Hamouda et al.；综述；提示注入到协议利用 https://arxiv.org/abs/2506.23260v2
- `rfc8693` · standard · 2020 · RFC 8693: OAuth 2.0 Token Exchange — Jones, Nadalin, Campbell et al.；IETF 标准；委托场景下的受限令牌交换 https://www.rfc-editor.org/rfc/rfc8693
- `rfc9728` · standard · 2025 · RFC 9728: OAuth 2.0 Protected Resource Metadata — M.B. Jones, P. Hunt, A. Parecki；IETF 标准（2025-04）；资源服务器元数据发现，是 MCP/Agent 工具服务 OAuth 授权发现的基础（配套 RFC 8707 资源指示器，2020） https://www.rfc-editor.org/rfc/rfc9728
- `spiffe-overview` · standard · 2026 · SPIFFE Overview — SPIFFE Project (CNCF)；官方规范概览（2026-12-25 访问）；动态异构工作负载的 SPIFFE ID、SVID 与信任域，是 Agent/沙箱工作负载身份的开放标准 https://spiffe.io/docs/latest/spiffe-about/overview/
- `vault-docs` · docs · 2026 · HashiCorp Vault Documentation — HashiCorp；官方文档；动态凭证、租约与审计设备 https://developer.hashicorp.com/vault/docs

## 技术演进上下文

- 阶段「早期方法」：最初的 Agent 平台以 Docker 容器运行工具、用挂载卷保存工作区，以数据库或简单队列记录任务，日志直接写入文件系统。这一代方案验证了云端执行 Agent 的可行性，开发者和团队可以在受控环境里调试工具调用，但每个环节都是分离且手工配置的。（局限：容器共享宿主内核，工作区长期复用会污染，任务重复执行与磁盘泄漏依靠人工清理。）
- 阶段「当前主流」：当前主流平台通常以 Kubernetes 类调度为底座，叠加专用沙箱运行时、租户配额与限流，通过 MCP 网关统一接入工具并以策略引擎控制权限，用 OpenTelemetry 追踪模型与工具调用并按租户归因 token 成本，同时以 SBOM、默认拒绝网络策略与密钥代理构成安全基线。（局限：组件繁多导致攻击面与运维负担增加，跨组件的身份、配额与策略一致性仍依赖严密集成。）
- 阶段「前沿探索」：前沿探索集中在毫秒级快照恢复与预热池、WebAssembly 与微虚拟机的轻量隔离、面向 Agent 任务的队列感知调度，以及把密钥和出网策略下沉到硬件或代理层；同时研究者尝试为 Agent 运行建立可验证的来源、制品清单与审计证据，以支撑强合规行业。（局限：这些技术多数处于早期，性能、兼容性与标准化不足，跨平台迁移和独立评测仍缺位。）

## 岗位路径出现位置

- Agent Infra 工程师（`agent-infra`）：核心阶段 · 状态、调度、可观测与部署

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

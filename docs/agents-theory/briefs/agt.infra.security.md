# 写作简报 · 供应链、密钥与网络隔离

- 主题 ID：`agt.infra.security`
- 所属方向：`agt.infra` · Agent Infrastructure
- 主题页文件：`src/content/handbook/agents/infra/security.md`
- 单元目录：`src/content/handbook/agents/infra/security/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.eng.networks
- 相关主题：agt.harness.permissions, ev.safe.agent
- 方向调研笔记：`docs/agents-theory/research/agt.infra.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

本主题讨论 Agent 平台自身的安全基线：依赖与镜像的版本固定、SBOM 与 SLSA 构建来源追踪，密钥管理与运行时注入，默认拒绝的网络策略与出网控制，以及针对不可信代码、工具输出和提示注入的运行时威胁模型与攻击面收缩。

## 本模块知识单元（按顺序写独立文件）

### 1. 依赖固定、镜像与 SBOM（`agt.infra.security.supply-chain`）
- 文件：`src/content/handbook/agents/infra/security/supply-chain.md`
- order：1
- 摘要：Agent 沙箱依赖大量基础镜像、Python 包与工具二进制；应以摘要而非标签固定镜像，锁定依赖版本与哈希，生成包含组件、版本、许可与关系的 SBOM，并通过 SLSA 等来源证明验证构建链，持续扫描已知漏洞。
- 必须覆盖的要点：
  - 镜像用 digest 固定、依赖用锁文件与哈希固定，禁止隐式拉取 latest
  - SPDX/CycloneDX SBOM 记录组件清单与依赖关系，支撑漏洞影响面定位
  - SLSA provenance 验证制品来源与构建过程，降低构建环境被篡改风险
  - 最小化基础镜像并定期重建，及时吸收上游安全补丁
  - Sigstore 无密钥签名/透明日志与 SLSA 来源证明组合；镜像/依赖之外把工具包与 MCP 服务器纳入 SBOM
- 绑定来源 ID：spdx、slsa、sigstore-docs、oci-image-spec、ai-code-sandboxes-2026

### 2. 密钥管理与运行时注入（`agt.infra.security.secrets`）
- 文件：`src/content/handbook/agents/infra/security/secrets.md`
- order：2
- 摘要：密钥不应出现在镜像、代码库或环境变量明文里；平台通过外部密钥管理服务集中存储与轮换，用短期动态凭证或令牌交换在调用时注入，按工作负载粒度授予最小权限，并对访问记录审计。
- 必须覆盖的要点：
  - Vault 等系统按工作负载身份签发短期凭证，到期自动失效
  - 运行时由 sidecar 或代理注入凭证，沙箱文件系统与日志不落盘
  - 密钥按环境与租户隔离，轮换流程需支持无停机滚动更新
  - 记录与告警异常读取模式，如非工作时间批量读取密钥
  - 工作负载身份（SPIFFE SVID）替代长期密钥；MCP OAuth 元数据发现与最小 scope
- 绑定来源 ID：vault-docs、rfc8693、spiffe-overview、sigstore-docs

### 3. 网络隔离与出网控制（`agt.infra.security.network`）
- 文件：`src/content/handbook/agents/infra/security/network.md`
- order：3
- 摘要：沙箱默认不应主动访问任意互联网或云元数据地址；Kubernetes NetworkPolicy 可以按标签实施默认拒绝与选择性放行，出网需经代理做域名白名单、TLS 检查与日志审计，内网服务之间用 mTLS 与最小权限暴露。
- 必须覆盖的要点：
  - 命名空间级默认拒绝入站与出站，再按明确规则放行必要依赖
  - 封禁云实例元数据地址段，防止通过 SSRF 获取节点临时凭证
  - 出网走受控代理并记录域名、字节数与响应码，支持事后追溯
  - 内部服务间使用 mTLS 与身份认证，避免仅靠网络位置信任
  - 托管沙箱的网络白名单/出网代理与云元数据地址封禁；MCP 服务器的网络隔离
- 绑定来源 ID：k8s-networkpolicy、nist-container-guide、e2b-docs、daytona-docs

### 4. 运行时威胁模型与攻击面收缩（`agt.infra.security.runtime-threat`）
- 文件：`src/content/handbook/agents/infra/security/runtime-threat.md`
- order：4
- 摘要：Agent 会接触不可信网页、文档与工具输出，提示注入可能诱导其执行越权命令或外传数据；威胁模型需覆盖沙箱逃逸、凭证滥用、横向移动与数据外泄，通过最小权限、只读挂载、seccomp、隔离网络和审计日志分层防御。
- 必须覆盖的要点：
  - 把工具输出与网页内容视为不可信输入，隔离其对控制流与凭证的影响
  - 结合用户态内核或 microVM 降低容器逃逸影响，沙箱外不挂载宿主敏感路径
  - 限制文件写入范围、系统调用集合与可用网络目标，逐层缩小攻击面
  - 对异常外连、批量读取与高权限工具调用做实时检测与阻断
  - 2026 沙箱安全测量显示 CVE 历史与补丁节奏差异；机密容器/远程证明可作为高敏感租户的额外边界；MCP 工具投毒与协议故障
- 绑定来源 ID：linux-seccomp、nist-container-guide、ai-code-sandboxes-2026、shielded-containers-2026、mcp-security-survey-2025、prompt-injection-protocol-2025、owasp-llm-top10-2025

### 5. 工具与 MCP 服务器供应链信任（`agt.infra.security.tool-supply`）
- 文件：`src/content/handbook/agents/infra/security/tool-supply.md`
- order：5
- 摘要：Agent 的能力来自不断变化的工具与 MCP 服务器：工具描述、参数 schema 与服务器代码本身都是供应链输入。平台需要在注册时验证来源与版本、在变更时重新审批（防止审批后换壳/rug pull）、运行期约束 MCP 服务器的身份与权限，并把工具制品纳入 SBOM、签名与来源证明。
- 必须覆盖的要点：
  - 工具描述与 schema 是给模型的指令也是攻击面：工具投毒（把恶意指令写进描述）、同名覆盖与审批后变更（rug pull）必须在注册与网关层检测
  - 注册表以内容摘要/版本固定工具定义与服务器包，变更触发重新审核、灰度与回滚，而不是信任可变的 latest
  - MCP 服务器按 OAuth 资源服务器建模：受保护资源元数据发现、最小 scope 令牌与按租户授权，禁止共享长期凭据
  - 工具/服务器制品接入 SBOM、SLSA 来源与 Sigstore 签名验证，并限制其网络、文件与出网权限，缩小被投毒服务器的影响半径
  - 运行期维护服务器清单与调用审计，发现影子/未登记 MCP 服务器与异常工具调用，并对第三方工具做隔离与速率限制
- 绑定来源 ID：mcp-security-survey-2025、prompt-injection-protocol-2025、mcp-spec、owasp-llm-top10-2025、sigstore-docs、slsa、mcp-faults-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `nist-container-guide` · report · 2017 · Application Container Security Guide (NIST SP 800-190) — Mogull et al.；政府技术报告；容器威胁与加固清单 https://csrc.nist.gov/pubs/sp/800/190/final
- `k8s-networkpolicy` · docs · 2026 · Kubernetes Documentation: Network Policies — Kubernetes Authors；官方文档；默认拒绝与出网策略语义 https://kubernetes.io/docs/concepts/services-networking/network-policies/
- `slsa` · standard · 2025 · SLSA: Supply-chain Levels for Software Artifacts — OpenSSF；供应链安全框架；构建来源与可验证性等级 https://slsa.dev/
- `sigstore-docs` · docs · 2026 · Sigstore Documentation — Sigstore Project (OpenSSF)；官方文档（2026-12-25 访问）；无密钥签名、透明日志、in-toto 证明与制品验证，用于工具/镜像/服务器制品来源信任 https://docs.sigstore.dev/
- `spdx` · standard · 2026 · SPDX: System Package Data Exchange — SPDX Project；开放标准；SBOM 的组件、许可与关系表达 https://spdx.dev/
- `oci-image-spec` · standard · 2025 · Open Container Initiative Image Format Specification v1.1.1 — Open Container Initiative；标准；镜像 manifest、配置、层与内容寻址；v1.1.1（2025-03-03）；仓库主页 200，release 页本次请求超时 https://github.com/opencontainers/image-spec
- `ai-code-sandboxes-2026` · paper · 2026 · AI Code Sandboxes: A Comparative Security Study. Part 1 of 2 -- Engine-Level Properties (Attack Surface, Leakage, Stackability, CVE History, Patch Cadence, Fuzzing) — George Andronchik, Pavel Lokhmakov；预印本（2026-06-07）；五款 AI 代码沙箱的引擎级安全比较与补丁/fuzzing 测量；arXiv 2606.08433 https://arxiv.org/abs/2606.08433
- `spiffe-overview` · standard · 2026 · SPIFFE Overview — SPIFFE Project (CNCF)；官方规范概览（2026-12-25 访问）；动态异构工作负载的 SPIFFE ID、SVID 与信任域，是 Agent/沙箱工作负载身份的开放标准 https://spiffe.io/docs/latest/spiffe-about/overview/
- `vault-docs` · docs · 2026 · HashiCorp Vault Documentation — HashiCorp；官方文档；动态凭证、租约与审计设备 https://developer.hashicorp.com/vault/docs
- `e2b-docs` · docs · 2026 · E2B Documentation — E2B；官方文档（2026-12-25 访问）；云端 Agent 代码沙箱、模板、存储、网络、密钥与身份、SSO 与配额限制 https://e2b.dev/docs
- `daytona-docs` · docs · 2026 · Daytona Documentation — Daytona；官方文档（2026-12-25 访问）；Agent 沙箱平台的隔离、快照、预热池、持久化、MCP Server、Computer Use 与 OpenTelemetry 观测等功能 https://www.daytona.io/docs
- `shielded-containers-2026` · paper · 2026 · Shielded but Lightweight: Building Practical Confidential Containers with ARM CCA — Liantao Song et al.；预印本（2026-05-25）；基于 ARM CCA 的轻量机密容器运行时 Fasco（Container Realm/System Realm）；arXiv 2605.26018 https://arxiv.org/abs/2605.26018
- `mcp-security-survey-2025` · survey · 2025 · Model Context Protocol (MCP): Landscape, Security Threats, and Future Research Directions — Xinyi Hou, Yanjie Zhao, Shenao Wang et al.；综述；MCP 生态与安全威胁 https://arxiv.org/abs/2503.23278v3
- `prompt-injection-protocol-2025` · survey · 2025 · From Prompt Injections to Protocol Exploits: Threats in LLM-Powered AI Agents Workflows — Mohamed Amine Ferrag, Norbert Tihanyi, Djallel Hamouda et al.；综述；提示注入到协议利用 https://arxiv.org/abs/2506.23260v2
- `owasp-llm-top10-2025` · standard · 2025 · OWASP Top 10 for LLM Applications 2025 — OWASP GenAI Security Project；开放安全风险清单（2025 版）；社区共识文档 https://genai.owasp.org/llm-top-10/

单元绑定来源：
- `ai-code-sandboxes-2026` · paper · 2026 · AI Code Sandboxes: A Comparative Security Study. Part 1 of 2 -- Engine-Level Properties (Attack Surface, Leakage, Stackability, CVE History, Patch Cadence, Fuzzing) — George Andronchik, Pavel Lokhmakov；预印本（2026-06-07）；五款 AI 代码沙箱的引擎级安全比较与补丁/fuzzing 测量；arXiv 2606.08433 https://arxiv.org/abs/2606.08433
- `daytona-docs` · docs · 2026 · Daytona Documentation — Daytona；官方文档（2026-12-25 访问）；Agent 沙箱平台的隔离、快照、预热池、持久化、MCP Server、Computer Use 与 OpenTelemetry 观测等功能 https://www.daytona.io/docs
- `e2b-docs` · docs · 2026 · E2B Documentation — E2B；官方文档（2026-12-25 访问）；云端 Agent 代码沙箱、模板、存储、网络、密钥与身份、SSO 与配额限制 https://e2b.dev/docs
- `k8s-networkpolicy` · docs · 2026 · Kubernetes Documentation: Network Policies — Kubernetes Authors；官方文档；默认拒绝与出网策略语义 https://kubernetes.io/docs/concepts/services-networking/network-policies/
- `linux-seccomp` · docs · 2026 · seccomp(2) - Linux manual page — Linux man-pages project；权威手册；seccomp-bpf 系统调用过滤 https://man7.org/linux/man-pages/man2/seccomp.2.html
- `mcp-faults-2026` · paper · 2026 · Tool-Calling LLM Agents Under Realistic MCP Faults: Scale Does Not Purchase Fault Tolerance — Antonio Ken Iannillo et al.；预印本；MCP 协议层故障注入研究 https://arxiv.org/abs/2610.32555
- `mcp-security-survey-2025` · survey · 2025 · Model Context Protocol (MCP): Landscape, Security Threats, and Future Research Directions — Xinyi Hou, Yanjie Zhao, Shenao Wang et al.；综述；MCP 生态与安全威胁 https://arxiv.org/abs/2503.23278v3
- `mcp-spec` · standard · 2025 · Model Context Protocol Specification (2025-11-25) — MCP Contributors；官方规范；JSON-RPC、授权与工具/资源/提示语义 https://modelcontextprotocol.io/specification/2025-11-25
- `nist-container-guide` · report · 2017 · Application Container Security Guide (NIST SP 800-190) — Mogull et al.；政府技术报告；容器威胁与加固清单 https://csrc.nist.gov/pubs/sp/800/190/final
- `oci-image-spec` · standard · 2025 · Open Container Initiative Image Format Specification v1.1.1 — Open Container Initiative；标准；镜像 manifest、配置、层与内容寻址；v1.1.1（2025-03-03）；仓库主页 200，release 页本次请求超时 https://github.com/opencontainers/image-spec
- `owasp-llm-top10-2025` · standard · 2025 · OWASP Top 10 for LLM Applications 2025 — OWASP GenAI Security Project；开放安全风险清单（2025 版）；社区共识文档 https://genai.owasp.org/llm-top-10/
- `prompt-injection-protocol-2025` · survey · 2025 · From Prompt Injections to Protocol Exploits: Threats in LLM-Powered AI Agents Workflows — Mohamed Amine Ferrag, Norbert Tihanyi, Djallel Hamouda et al.；综述；提示注入到协议利用 https://arxiv.org/abs/2506.23260v2
- `rfc8693` · standard · 2020 · RFC 8693: OAuth 2.0 Token Exchange — Jones, Nadalin, Campbell et al.；IETF 标准；委托场景下的受限令牌交换 https://www.rfc-editor.org/rfc/rfc8693
- `shielded-containers-2026` · paper · 2026 · Shielded but Lightweight: Building Practical Confidential Containers with ARM CCA — Liantao Song et al.；预印本（2026-05-25）；基于 ARM CCA 的轻量机密容器运行时 Fasco（Container Realm/System Realm）；arXiv 2605.26018 https://arxiv.org/abs/2605.26018
- `sigstore-docs` · docs · 2026 · Sigstore Documentation — Sigstore Project (OpenSSF)；官方文档（2026-12-25 访问）；无密钥签名、透明日志、in-toto 证明与制品验证，用于工具/镜像/服务器制品来源信任 https://docs.sigstore.dev/
- `slsa` · standard · 2025 · SLSA: Supply-chain Levels for Software Artifacts — OpenSSF；供应链安全框架；构建来源与可验证性等级 https://slsa.dev/
- `spdx` · standard · 2026 · SPDX: System Package Data Exchange — SPDX Project；开放标准；SBOM 的组件、许可与关系表达 https://spdx.dev/
- `spiffe-overview` · standard · 2026 · SPIFFE Overview — SPIFFE Project (CNCF)；官方规范概览（2026-12-25 访问）；动态异构工作负载的 SPIFFE ID、SVID 与信任域，是 Agent/沙箱工作负载身份的开放标准 https://spiffe.io/docs/latest/spiffe-about/overview/
- `vault-docs` · docs · 2026 · HashiCorp Vault Documentation — HashiCorp；官方文档；动态凭证、租约与审计设备 https://developer.hashicorp.com/vault/docs

## 技术演进上下文

- 阶段「核心瓶颈」：当并发租户增多后，共享内核的容器逃逸风险、并发 worker 重复执行任务、工作区残留与凭证泄露成为主要事故来源；请求链路跨越模型、工具与沙箱，没有统一 trace 就难以定位失败和计费。安全边界与运维可见性同时制约规模化。（局限：逐项修补配置无法消除结构性风险，也缺少可度量的 SLO 与配额，成本失控难以察觉。）
- 阶段「当前主流」：当前主流平台通常以 Kubernetes 类调度为底座，叠加专用沙箱运行时、租户配额与限流，通过 MCP 网关统一接入工具并以策略引擎控制权限，用 OpenTelemetry 追踪模型与工具调用并按租户归因 token 成本，同时以 SBOM、默认拒绝网络策略与密钥代理构成安全基线。（局限：组件繁多导致攻击面与运维负担增加，跨组件的身份、配额与策略一致性仍依赖严密集成。）
- 阶段「前沿探索」：前沿探索集中在毫秒级快照恢复与预热池、WebAssembly 与微虚拟机的轻量隔离、面向 Agent 任务的队列感知调度，以及把密钥和出网策略下沉到硬件或代理层；同时研究者尝试为 Agent 运行建立可验证的来源、制品清单与审计证据，以支撑强合规行业。（局限：这些技术多数处于早期，性能、兼容性与标准化不足，跨平台迁移和独立评测仍缺位。）
- 阶段「开放问题」：开放问题包括：如何在不牺牲冷启动和密度的前提下给出可验证的隔离保证；如何为跨会话长期记忆设计租户隔离与遗忘机制；如何在多模型多工具链路中精确归因成本与故障；以及如何把 SLO、审计与灾难恢复要求固化为可自动验证的平台契约。（局限：这些问题牵涉安全、性能与经济性的根本权衡，现有基准和形式化保证都还不充分。）

## 岗位路径出现位置

- Agent Infra 工程师（`agent-infra`）：核心阶段 · 运行时、工作区与安全

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

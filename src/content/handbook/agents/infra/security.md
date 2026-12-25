---
uid: agt.infra.security
kind: topic
title: 供应链、密钥与网络隔离
description: 从 Agent 平台自身被投毒、凭证泄漏与网络横向移动的风险出发，建立镜像/依赖与工具/MCP 供应链、短期凭证注入、默认拒绝网络与运行时威胁收缩的安全基线，并给出可复算的暴露面与审计账本。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

Agent 平台运行的是模型生成的不可信代码，接触的是不可信网页、文档与工具输出，持有的是能访问模型 API、数据库、代码仓库与云资源的凭证，并且通常以多租户方式共享集群。于是平台自身成为高价值目标：镜像或依赖被投毒，可以让攻击者在每个新沙箱里执行代码；密钥被写进环境变量或日志，可以让一次提示注入变成跨租户数据泄漏；网络默认允许，可以让一个被攻破的沙箱扫描内网、读取云元数据地址上的节点临时凭证、把数据发往外部；工具与 MCP 服务器审批后换壳，可以在模型不知情时改变工具行为。这些问题不是“模型能力问题”，而是**平台安全基线问题**：模型再强，也不能替代隔离、最小权限、可验证来源与审计。

本主题回答四个层层递进的问题：**平台依赖什么、这些依赖是否可信**（镜像摘要、锁文件哈希、SBOM、SLSA 来源证明、Sigstore 签名，以及工具/MCP 服务器制品）；**平台凭什么身份访问资源、凭证如何不落盘**（SPIFFE 工作负载身份、Vault 动态凭证、sidecar/代理注入、无停机轮换、异常访问审计）；**平台允许哪些网络路径、如何限制外传**（命名空间默认拒绝、云元数据封禁、出网代理白名单与日志、mTLS）；**当攻击者已经进入沙箱或工具链时，如何缩小影响**（不可信输入隔离、microVM/用户态内核、seccomp、只读挂载、运行时检测与阻断、机密容器与远程证明）。五个知识单元分别回答这些问题，合起来构成 Agent 平台的**安全基线**：不是某一个开关，而是“来源可验证、身份可证明、网络可收敛、行为可观测”的组合。

学完本主题，你应能：

1. 为 Agent 沙箱设计可验证的供应链：镜像 digest 固定、依赖锁文件与哈希、SPDX/CycloneDX SBOM、SLSA provenance、Sigstore 签名，并把工具包与 MCP 服务器纳入清单。
2. 设计密钥管理与运行时注入：用工作负载身份与短期动态凭证替代长期密钥，通过 sidecar/代理注入、无停机轮换与异常访问审计降低泄漏窗口。
3. 设计网络隔离：命名空间级默认拒绝、云元数据地址封禁、出网代理白名单与日志、内部服务 mTLS，以及托管沙箱与 MCP 服务器的网络边界。
4. 建立运行时威胁模型与分层防御：把工具输出与网页内容视为不可信输入，限制文件、系统调用与网络目标，对异常外连、批量读取与高权限工具调用做实时检测与阻断。
5. 治理工具与 MCP 服务器供应链：注册时验证来源与版本、变更时重审（防投毒与 rug pull）、OAuth 资源服务器与最小 scope、运行期清单与调用审计、影子服务器发现。

## 知识树：五个单元的分工

| 顺序 | 知识单元 | 回答的问题 | 边界与不覆盖 |
| --- | --- | --- | --- |
| 1 | [依赖固定、镜像与 SBOM](unit:agt.infra.security.supply-chain) | 镜像与依赖如何固定、组件清单如何生成、构建来源如何验证？ | 不展开密钥、网络与运行时检测；工具/MCP 的审批与 OAuth 在第 5 单元 |
| 2 | [密钥管理与运行时注入](unit:agt.infra.security.secrets) | 凭证如何不落盘、按工作负载签发、轮换与审计？ | 不重复镜像/依赖供应链；不展开工具描述投毒与 MCP 注册 |
| 3 | [网络隔离与出网控制](unit:agt.infra.security.network) | 哪些网络路径必须关、必要出网如何受控、内网如何认证？ | 不展开沙箱逃逸与系统调用过滤；不重复密钥签发机制 |
| 4 | [运行时威胁模型与攻击面收缩](unit:agt.infra.security.runtime-threat) | 不可信输入如何影响控制流、沙箱逃逸如何降影响、如何检测阻断？ | 不展开镜像供应链与工具注册；不重复网络策略配置细节 |
| 5 | [工具与 MCP 服务器供应链信任](unit:agt.infra.security.tool-supply) | 工具描述/schema 与 MCP 服务器如何注册、变更重审、授权与审计？ | 不重复镜像/依赖 SBOM 的通用机制；不展开 MCP 协议消息格式 |

<figure class="theory-figure">
<svg viewBox="0 0 760 300" role="img" aria-labelledby="sec-map-title sec-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="sec-map-title">Agent 平台安全基线的五个单元</title>
<desc id="sec-map-desc">从左到右是制品与供应链、身份与凭证、网络边界、运行时执行与工具/MCP 供应链；五者共同构成从构建到运行、从平台到工具的防御层。</desc>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="8" y="26" width="138" height="70" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="18" y="50" font-weight="700">1 制品与供应链</text>
<text x="18" y="68" font-size="9" fill="#586779">digest · 锁文件 · SBOM</text>
<text x="18" y="83" font-size="9" fill="#586779">SLSA · Sigstore</text>
<rect x="158" y="26" width="138" height="70" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="168" y="50" font-weight="700">2 身份与凭证</text>
<text x="168" y="68" font-size="9" fill="#586779">SPIFFE SVID · Vault</text>
<text x="168" y="83" font-size="9" fill="#586779">sidecar · 轮换 · 审计</text>
<rect x="308" y="26" width="138" height="70" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="318" y="50" font-weight="700">3 网络边界</text>
<text x="318" y="68" font-size="9" fill="#586779">默认拒绝 · 元数据封禁</text>
<text x="318" y="83" font-size="9" fill="#586779">出网代理 · mTLS</text>
<rect x="458" y="26" width="138" height="70" rx="8" fill="#fdf0f0" stroke="#b23b3b" stroke-width="1.5"/>
<text x="468" y="50" font-weight="700">4 运行时防御</text>
<text x="468" y="68" font-size="9" fill="#586779">不可信输入 · seccomp</text>
<text x="468" y="83" font-size="9" fill="#586779">microVM · 检测阻断</text>
<rect x="608" y="26" width="144" height="70" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="618" y="50" font-weight="700">5 工具与 MCP 供应链</text>
<text x="618" y="68" font-size="9" fill="#586779">描述投毒 · 变更重审</text>
<text x="618" y="83" font-size="9" fill="#586779">OAuth scope · 清单审计</text>
<rect x="8" y="128" width="744" height="40" rx="8" fill="#f6f8fb" stroke="#c5d0da"/>
<text x="22" y="153" font-size="10" fill="#586779">共同约束：来源可验证 · 身份可证明 · 网络可收敛 · 权限最小化 · 行为可观测 · 变更可回滚</text>
<rect x="8" y="196" width="230" height="64" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.3"/>
<text x="20" y="220" font-weight="700">构建时</text>
<text x="20" y="238" font-size="9" fill="#586779">镜像、依赖、工具包、MCP 服务器</text>
<text x="20" y="252" font-size="9" fill="#586779">SBOM / provenance / 签名 / 扫描</text>
<rect x="264" y="196" width="230" height="64" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.3"/>
<text x="276" y="220" font-weight="700">运行时</text>
<text x="276" y="238" font-size="9" fill="#586779">工作负载身份、短期凭证、注入</text>
<text x="276" y="252" font-size="9" fill="#586779">默认拒绝网络、出网代理、mTLS</text>
<rect x="520" y="196" width="232" height="64" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.3"/>
<text x="532" y="220" font-weight="700">检测与响应</text>
<text x="532" y="238" font-size="9" fill="#586779">异常外连、批量读取、高权限调用</text>
<text x="532" y="252" font-size="9" fill="#586779">阻断、撤销、取证、轮换与复盘</text>
<path d="M244 228 H258" stroke="#586779" stroke-width="1.4"/>
<path d="M500 228 H514" stroke="#586779" stroke-width="1.4"/>
</g>
</svg>
<figcaption>图 1：五个单元覆盖制品、身份、网络、运行时与工具/MCP 供应链，并沿构建时、运行时、检测与响应三个阶段落地。</figcaption>
</figure>

单元 1 与单元 5 是“来源可信”的两端：前者管镜像、依赖与工具二进制，后者管工具描述、schema 与 MCP 服务器；二者共享 SBOM、SLSA 与 Sigstore 的方法，但审查对象不同。单元 2 是“身份与凭证”的底座，所有运行时访问都依赖它；单元 3 是“网络边界”，把身份与权限落到连接层；单元 4 是“运行时防御”，处理不可信输入与沙箱逃逸，并把检测与阻断串起来。建议按 1→2→3→4→5 阅读；如果只关心运行时攻防，可先读 4，再回看 2、3 的机制。

## 在技术演进主线中的位置

在 [Agent Infrastructure 演进主线](story:agt.infra) 中，安全基线出现在“核心瓶颈”阶段：并发租户增多后，共享内核逃逸、凭证泄露与工作区残留成为主要事故来源，逐项修补配置无法消除结构性风险。当前主流以 SBOM、默认拒绝网络、密钥代理与短期凭证为基线，并通过 MCP 网关与策略引擎接入工具；前沿探索把密钥与出网策略下沉到代理或硬件层、用机密容器/远程证明服务高敏感租户、为 Agent 运行建立可验证来源与审计证据，并把工具/MCP 服务器纳入供应链信任。这条演进的核心是**信任边界从网络位置转向身份与内容**：从“内网即可信”、环境变量存密钥、可变 tag 拉镜像，转向工作负载身份、短期凭证、digest 固定、默认拒绝网络与工具注册审批，再走向硬件信任根与可验证工具供应链。开放问题包括冷启动/密度/可验证隔离的平衡、跨会话记忆与工具调用的租户隔离，以及把审计、密钥与网络策略固化为可自动验证的平台契约。

## 先修、关联与岗位路线

硬先修是 [计算机网络基础](topic:fnd.eng.networks)：理解 IP、端口、DNS、TLS、代理与防火墙，才能理解网络策略、出网代理与 mTLS。关联主题分工如下：任务级的权限、审批与提示注入归 [权限、审批与安全边界](topic:agt.harness.permissions)，其中 [最小权限与工具授权](unit:agt.harness.permissions.least-privilege)、[不可信输入与提示注入](unit:agt.harness.permissions.untrusted)、[沙箱与安全边界](unit:agt.harness.permissions.sandbox-boundary) 与本主题互补；安全攻防、隐私与治理理论归 [AI 安全、对齐与可解释性](branch:ev.safe) 与 [Agent 安全](topic:ev.safe.agent)；沙箱隔离原语归 [沙箱、容器与执行环境](topic:agt.infra.runtime)；工具注册表、网关与策略引擎实现归 [工具注册中心与权限网关](topic:agt.infra.tools)；MCP 协议与信任边界归 [工具协议与互操作](topic:agt.harness.protocols) 与 [MCP 的安全与信任边界](unit:agt.harness.protocols.mcp-trust)；审计留存与成本归 [追踪、审计与成本](topic:agt.infra.observability)。

岗位上是 **Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)）核心阶段“运行时、工作区与安全”的关键能力（网络出口策略、凭证注入、最小权限服务账号、供应链攻击面），也是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）设计产品安全与交付时的基础。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4→5 阅读：先把镜像、依赖与工具制品固定并生成 SBOM/来源/签名；再学工作负载身份、动态凭证与注入；然后配置默认拒绝网络、元数据封禁、出网代理与 mTLS；接着建立运行时威胁模型与检测阻断；最后治理工具描述/schema 与 MCP 服务器。**路线 B（事故排查）**：沙箱异常外连 → 查网络策略与出网日志（单元 3）；凭证疑似泄漏 → 查 TTL、注入点、日志与异常读取（单元 2）；镜像/依赖异常 → 查 digest、SBOM、签名与重建（单元 1）；提示注入/工具越权 → 查不可信输入隔离、seccomp、工具权限与 MCP 注册（单元 4、5）。**路线 C（合规与选型）**：核对镜像/依赖/工具/MCP 的来源证明与签名（单元 1、5）→ 核对凭证是否短期、按租户、可撤销（单元 2）→ 核对网络是否默认拒绝、元数据不可达、出网可审计（单元 3）→ 核对沙箱隔离强度、补丁节奏与检测响应（单元 4）。

可观察成果：① 能给出一个 Agent 沙箱镜像的 digest 固定、锁文件、SBOM、SLSA/Sigstore 验证与重建节奏方案；② 能设计 SPIFFE + 动态凭证 + sidecar 注入 + 无停机轮换，并计算暴露窗口；③ 能配置命名空间默认拒绝、元数据封禁、出网代理白名单与 mTLS，并手算出网/日志账本；④ 能画出运行时威胁模型，按不可信输入、隔离、seccomp、网络与检测分层设计；⑤ 能设计工具/MCP 服务器的注册、变更重审、OAuth 最小 scope、运行期清单与审计。

## 研究前沿与开放问题

本主题的前沿证据以**预印本、同行评议期刊综述、同行评议会议论文、官方文档、开放标准与技术报告**为主，需按年份与版本引用：

- **沙箱安全测量与机密计算边界**：[AI Code Sandboxes](source:ai-code-sandboxes-2026)（预印本，arXiv 2606.08433，2026-06-07）从攻击面、信息泄露、防御可叠加性、CVE 历史、补丁节奏与 fuzzing 六维度比较五款 AI 代码沙箱；[Shielded but Lightweight](source:shielded-containers-2026)（预印本，arXiv 2605.26018，2026-05-25）提出基于 ARM CCA 的轻量机密容器运行时 Fasco。隔离标签不能单独代表安全强度，机密容器把信任根移到硬件但性能、远程证明与密钥释放的运维复杂度仍高。
- **工具与 MCP 服务器供应链威胁**：[MCP 安全综述](source:mcp-security-survey-2025)（同行评议期刊综述，ACM TOSEM 2026）、[From Prompt Injections to Protocol Exploits](source:prompt-injection-protocol-2025)（同行评议期刊综述，ICT Express 2026）与 [OWASP LLM Top 10](source:owasp-llm-top10-2025)（社区共识文档，2025）把工具投毒、审批后换壳、提示注入到协议利用列为主要威胁；[MCP 故障注入研究](source:mcp-faults-2026)（同行评议会议论文，NeurIPS 2026 poster；arXiv 2610.32555）报告规模不能购买容错。跨注册表信任模型、审批后 schema 重校验与运行期清单尚无统一标准。
- **来源与制品信任**：[SLSA](source:slsa)（开放标准，2025）、[Sigstore 文档](source:sigstore-docs)（官方文档，2026）与 [SPDX](source:spdx)（开放标准，2026）提供 provenance、无密钥签名/透明日志与 SBOM；[OCI 镜像规范](source:oci-image-spec)（开放标准，v1.1.1，2025-03-03）提供内容寻址基础。它们降低篡改风险，但不替代代码审查、最小权限与运行期监控。
- **网络与运行时控制**：[Kubernetes NetworkPolicy 文档](source:k8s-networkpolicy)（官方文档，2026）说明默认允许、选中即隔离与策略并集；[NIST SP 800-190](source:nist-container-guide)（技术报告，2017）提供容器威胁与加固检查表；[seccomp(2) 手册](source:linux-seccomp)（官方手册，2026）是系统调用过滤的权威参考；[E2B 文档](source:e2b-docs) 与 [Daytona 文档](source:daytona-docs)（官方文档，2026）描述托管沙箱的网络、密钥/身份与配额能力，默认值需按版本核对。

开放问题：如何在相同任务集与预算下给出容器、用户态内核、microVM、机密容器的隔离强度、P95 启动延迟与单任务成本的可复现权衡曲线；如何让 SBOM 覆盖运行时安装、工具包与 MCP 服务器并验证与镜像一致；如何为跨注册表、跨组织的工具建立信任根与撤销机制；如何发现并治理影子 MCP 服务器；如何在高基率误报下做运行时检测与自动阻断；如何把审计、密钥与网络策略固化为可自动验证的平台契约。

## 单元阅读顺序与检查方式

1. [依赖固定、镜像与 SBOM](unit:agt.infra.security.supply-chain)：写出 OCI digest 绑定与锁文件哈希，手算 100 个沙箱的层共享传输量、200 个镜像的 SBOM 影响面与重建节奏暴露，解释 SLSA/Sigstore 组合验证。
2. [密钥管理与运行时注入](unit:agt.infra.security.secrets)：推导暴露窗口 $d(1-e^{-T/d})$，手算静态与动态凭证的窗口、续期速率、夜间批量读取阈值与滚动轮换重叠窗口。
3. [网络隔离与出网控制](unit:agt.infra.security.network)：手算 200 个 Pod 默认允许/默认拒绝的可达对、出网字节与日志量、DNS 隧道外传量与元数据凭证窗口，解释 mTLS 身份授权。
4. [运行时威胁模型与攻击面收缩](unit:agt.infra.security.runtime-threat)：写出威胁链与分层防御，手算逃逸/外传风险、检测 PPV 基率、seccomp 屏蔽比例与补丁延迟暴露，说明机密容器与 MCP 故障的边界。
5. [工具与 MCP 服务器供应链信任](unit:agt.infra.security.tool-supply)：手算工具描述 token 预算、OAuth scope 爆炸半径、变更审批容量与影子服务器/审计抽样，解释注册、网关校验与运行期清单。

检查方式：给定镜像/依赖/工具/MCP 服务器、并发数/TTL/检测均值、Pod 数与出网日志、注入/逃逸/外传概率与 TPR/FPR、工具描述/scope/审批工时，能否在十分钟内算出 digest/SBOM/签名方案、暴露窗口与重叠窗口、可达面与日志量、日风险与告警精度、token 预算与审批容量？完成标准是能独立复算五个单元的手算示例，并指出失效条件与相邻单元边界。

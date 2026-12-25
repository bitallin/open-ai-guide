---
uid: agt.infra.tools
kind: topic
title: 工具注册中心与权限网关
description: 从工具注册表、MCP 网关、凭证代理到策略门，建立 Agent 工具发现、调用中介与最小权限授权的平台侧知识体系，能计算 schema 迁移、网关故障与令牌租约成本。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

一个 Agent 能调用哪些工具、以什么参数、代表谁、由谁负责，单机演示靠一份 JSON 配置和环境变量密钥即可，多租户平台却不够：工具会改版、描述可能被投毒、MCP server 可能超时或返回夹带指令的内容、用户令牌可能被放大、高风险调用需要审批但不能让队列排到几天后。平台因此需要一组**工具控制面**：注册表管“有什么、什么版本、谁可见”，网关管“如何中介、协商、限流与降级”，凭证代理管“调用时拿什么短期凭据、注入给谁”，策略门管“允许、拒绝还是审批”。

核心问题是：**如何让 Agent 发现并调用工具，同时把工具定义、协议连接、凭据与副作用关进可版本化、可过滤、可审计、可降级的平台边界？** 模型如何调用工具归 [工具定义与函数调用](topic:agt.harness.tools)，审批交互归 [权限、审批与安全边界](topic:agt.harness.permissions)；本主题只关注平台侧机制、成本与失效条件。

学完本主题，你应能：

1. 设计注册表条目，判定 schema 兼容性，手算迁移窗口与过滤账本。
2. 设计网关的命名空间、协商、限流、截断与降级，手算碰撞、令牌桶与重试成功率。
3. 设计凭证代理的 scope 交集、TTL 与吊销窗口，解释 MCP 核心授权（RFC 8707/9728）、可选 RFC 8693 交换、Vault 与 SPIFFE 的分工。
4. 设计策略门的风险分级、参数硬约束、审批绑定与日志，手算风险分、审批容量与日志量。

## 知识树：四个单元的分工

四个单元按“契约 → 中介 → 凭据 → 决策”排列：前两者解决“工具如何被看见与调用”，后两者解决“调用凭什么被允许、用什么身份执行”；共享同一份注册表元数据与摘要。

| 顺序 | 知识单元 | 回答的问题 | 边界与不覆盖 |
| --- | --- | --- | --- |
| 1 | [工具注册表与 schema 版本管理](unit:agt.infra.tools.registry-schema) | 工具如何登记 ID、schema、scope、版本与摘要？schema 如何演进？谁可见？参数如何服务端校验？ | 定义、版本、可见性与校验；协商/聚合归 2，密钥归 3，策略归 4 |
| 2 | [MCP 网关与协议中介](unit:agt.infra.tools.mcp-gateway) | 多 server 如何聚合与命名空间？initialize 如何按方向协商？认证、限流、截断与故障如何降级？ | 协议中介与运行控制；schema 归 1，令牌归 3，策略归 4 |
| 3 | [凭证代理与最小权限令牌](unit:agt.infra.tools.credential-broker) | 沙箱如何不持长期密钥？scope 如何求交集？核心授权（RFC 8707/9728）与可选 RFC 8693 交换如何配合？ | 凭证签发/注入/回收；审批归 4，沙箱归 runtime，密钥归 infra security |
| 4 | [调用策略、审批与风险分级](unit:agt.infra.tools.policy-gate) | 策略即代码如何评估租户/角色/参数？工具如何分级？金额/路径如何硬约束？审批如何绑定？rug pull 如何检测？ | 调用前决策与日志；审批交互归 harness permissions，审计留存归 observability |

<figure class="theory-figure">
<svg viewBox="0 0 760 150" role="img" aria-labelledby="tools-map-title tools-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="tools-map-title">工具控制面四单元结构</title>
<desc id="tools-map-desc">Agent 客户端经 MCP 网关访问上游工具；注册表提供定义与摘要，网关做中介，策略门做决策，凭证代理注入短期令牌。</desc>
<g font-family="sans-serif" font-size="11" fill="#152234">
<text x="8" y="20">客户端 → 2 MCP 网关 → 上游工具</text>
<rect x="8" y="40" width="170" height="44" rx="8" fill="#eef2fb" stroke="#4a63a8"/>
<text x="20" y="67">1 工具注册表</text>
<rect x="200" y="40" width="170" height="44" rx="8" fill="#eef6f4" stroke="#057465"/>
<text x="212" y="67">2 MCP 网关</text>
<rect x="392" y="40" width="170" height="44" rx="8" fill="#fff7ea" stroke="#b57b22"/>
<text x="404" y="67">4 策略门</text>
<rect x="584" y="40" width="168" height="44" rx="8" fill="#f3f0fa" stroke="#5b4b9a"/>
<text x="596" y="67">3 凭证代理</text>
<path d="M178 62 H196" stroke="#586779"/>
<path d="M370 62 H388" stroke="#586779"/>
<path d="M562 62 H580" stroke="#586779"/>
<text x="8" y="112" font-size="10" fill="#586779">注册表固定契约与摘要；网关聚合/协商/限流并调用策略门；允许后由凭证代理注入短期令牌。</text>
</g>
</svg>
<figcaption>图 1：四个单元构成工具控制面：注册表固定契约与摘要，网关中介协议与流量，策略门决定允许或审批，凭证代理注入短期令牌。</figcaption>
</figure>

单元 1 是入口：没有稳定 ID、schema 与摘要，网关无法聚合、策略门无法绑定版本、凭证代理无法按工具算 scope。按 1→2→3→4 阅读；按症状跳读：schema/参数错→1、重名/协议错配/超时→2、密钥泄露/越权令牌→3、审批过载/rug pull→4。

## 在技术演进主线中的位置

在 [Agent Infrastructure 演进主线](story:agt.infra) 中，本主题位于“早期方法”到“当前主流”的过渡带：早期手工配置工具清单与环境变量密钥；当前主流以 Kubernetes 类调度为底座，叠加沙箱、MCP 网关、策略引擎、追踪与密钥代理，工具成为动态发现、按租户授权、按版本管理的资源。

2025-11-25 版 MCP 规范正文（[MCP Specification](source:mcp-spec)，官方规范，2025）新增 experimental Tasks、增强 Elicitation、补齐 OAuth 发现（[RFC 9728](source:rfc9728) 对齐与 RFC 8707 资源指示器）与工具元数据；Registry（preview）与 Extensions（可选扩展）是文档站独立栏目。MCP 故障注入研究（[MCP 故障注入](source:mcp-faults-2026)，预印本，2026）指出规模不能购买容错；安全综述（[MCP 安全综述](source:mcp-security-survey-2025)，综述/预印本，2025）与 OWASP LLM Top 10 2025（[OWASP LLM Top 10 2025](source:owasp-llm-top10-2025)，开放安全风险清单，2025）把工具投毒、审批后变更与过度代理列为现实风险。演进方向不是“工具越多越强”，而是**在能力、上下文、协议兼容、凭据暴露与副作用之间建立可计算的控制面**。

四组张力：**能力与可控性**、**集中与延迟**、**短期凭据与任务连续性**、**严格策略与审批容量**。

## 先修、关联与岗位路线

硬先修是 [工具定义与函数调用](topic:agt.harness.tools) 与 [权限、审批与安全边界](topic:agt.harness.permissions)；具体前置包括 [工具定义与 JSON Schema](unit:agt.harness.tools.schema) 与 [最小权限与工具授权](unit:agt.harness.permissions.least-privilege)。

关联分工：MCP/A2A 线格式与协议信任归 [工具协议与互操作](topic:agt.harness.protocols)；工具/MCP 服务器的来源、签名与供应链信任归 [供应链、密钥与网络隔离](topic:agt.infra.security)；沙箱隔离归 [沙箱、容器与执行环境](topic:agt.infra.runtime)；审计、追踪与成本归 [追踪、审计与成本](topic:agt.infra.observability)。

本主题是 **Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)）核心阶段的关键能力，也是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）与 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）的进阶知识。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4 阅读：注册表条目、摘要与 schema 兼容性 → 网关聚合、协商、限流、截断与降级 → 凭证代理注入、scope 交集、TTL 与吊销 → 策略门风险分级、参数约束、审批绑定与日志。**路线 B（按线上症状切入）**：批量参数校验失败→1；工具重名、协议错配、超时、返回内容被注入→2；沙箱出现长期密钥、用户令牌被放大、confused deputy→3；高风险调用未拦截、审批排队、审批后工具被换→4。**路线 C（评审与研究）**：追问证据类型、版本日期、部署配置与失败条件，避免把厂商文档或单篇预印本当成普适规律。

可观察成果：① 写出可审核的注册表条目，判定 schema 兼容性并手算迁移与过滤账本；② 设计网关的命名空间、按方向的协商、限流、截断与降级，手算碰撞、令牌桶与重试成功率；③ 设计凭证代理的 scope 交集、受众绑定、TTL 与审计，解释核心授权、可选交换、Vault 与 SPIFFE 的分工；④ 设计策略门的风险分级、参数硬约束、审批绑定与日志，并把事故定位到具体控制层。

## 研究前沿与开放问题

- **MCP 2025-11-25 规范演进与网关**（[MCP Specification](source:mcp-spec)，官方规范，2025；[MCP 安全综述](source:mcp-security-survey-2025)，综述/预印本，2025）：规范正文新增 experimental Tasks、增强 Elicitation、补齐 OAuth 发现（RFC 9728/8707）与工具元数据；Registry（preview）与 Extensions（可选扩展）是文档站独立栏目。网关需处理版本协商、任务状态、能力裁剪与故障降级；争议是工具投毒与审批后变更缺少强制信任根。
- **OAuth 资源服务器发现与工作负载身份**（[RFC 9728](source:rfc9728)，IETF 标准，2025-04；[RFC 8693](source:rfc8693)，IETF 标准，2020；[SPIFFE](source:spiffe-overview)，官方规范概览，2026；[Vault 文档](source:vault-docs)，官方文档，2026）：MCP 2025-11-25 核心授权要求 RFC 8707 并对齐 RFC 9728；RFC 8693 令牌交换是凭证代理的可选标准（MCP 企业托管授权扩展也用它做 ID-JAG 交换）；二者与 SPIFFE SVID 支撑“用户委托—工作负载身份—工具受众”的分离。
- **工具投毒、故障与评测**（[MCP 安全综述](source:mcp-security-survey-2025)，综述/预印本，2025；[OWASP LLM Top 10 2025](source:owasp-llm-top10-2025)，开放安全风险清单，2025；[MCP 故障注入](source:mcp-faults-2026)，预印本，2026；[提示注入到协议利用](source:prompt-injection-protocol-2025)，综述/预印本，2025）：策略门可用摘要比对、风险分级与异常调用阻断降低风险，但读不懂描述语义；描述审核、来源验证与供应链控制必须与策略层组合。故障注入研究指出规模不能购买容错，MCP 协议层故障与多工具协议攻击仍缺少统一基准。

开放问题：跨注册表的工具信任、签名与撤销如何统一；委托链与令牌交换如何保持可验证、可撤销且不无限增长；网关如何在低延迟下做污点跟踪与任务状态持久化；以及策略语言如何表达资源归属、数据流与能力约束。

## 单元阅读顺序与检查方式

1. [工具注册表与 schema 版本管理](unit:agt.infra.tools.registry-schema)：写注册表条目与摘要，判定 schema 兼容性，手算迁移窗口与过滤节省。
2. [MCP 网关与协议中介](unit:agt.infra.tools.mcp-gateway)：算碰撞概率、令牌桶等待与端到端成功率；说明截断不是安全边界。
3. [凭证代理与最小权限令牌](unit:agt.infra.tools.credential-broker)：算活跃租约、审计量与吊销窗口，比较 scope 交集与并集。
4. [调用策略、审批与风险分级](unit:agt.infra.tools.policy-gate)：算风险分与升级项、审批容量、日志量与 rug pull 检测窗口。

检查方式：给定多租户场景（如 10 个租户、120 个工具、每天 10,000 次调用、部分写操作与用户委托），能否在十分钟内画出注册表—网关—凭证代理—策略门调用链，写出每层允许/拒绝/降级策略，并手算迁移窗口、碰撞概率、令牌桶、活跃租约、风险分、审批容量与日志量？给定“升级后批量失败、工具重名、沙箱出现长期密钥、审批排队、工具审批后被换”五类症状，能否定位到单元并给出可验证修复？

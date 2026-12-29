# Agent Infra 指南 · 写作进度

- 更新：2026-12-29
- 目标：10 篇 / 23 章 / 80 页
- 状态：**全部完成**（80/80 页；`guide-report --strict` 通过；构建、全量测试、浏览器验收与 87 端口部署通过）

## 完成情况

| 篇 | 页数 | 状态 |
| --- | ---: | --- |
| 1 入门 · 岗位认知 | 5/5 | 完成：what-is-agent-infra、a-day-in-agent-infra、agent-infra-history、agent-infra-principles、how-to-read-this-book |
| 2 基础 · 必要的平台语言 | 7/7 | 完成：os-isolation-basics、container-vm-basics、storage-workspace-basics、state-consistency-basics、queue-lease-basics、network-identity-basics、reliability-measurement-basics |
| 3 核心理论 · 平台契约与不变量 | 7/7 | 完成：platform-architecture、session-lifecycle-api、harness-runtime-contract、state-event-log、recovery-idempotency、durable-execution、isolation-tenancy-model |
| 4 关键技术 · 执行平台的子系统 | 26/26 | 完成：沙箱与工作区 5、状态与恢复 3、调度与多租户 6、弹性容量与成本 3、身份/网络/工具网关 5、安全与供应链 4 |
| 5 工程实现 · 从零搭建 Beacon 平台 | 7/7 | 完成：build-sandbox-pool、build-session-store、build-lease-scheduler、build-tool-gateway、build-observability-cost、build-fault-lab、build-platform-blueprint |
| 6 生产实践 · 可靠性与安全运营 | 7/7 | 完成：slo-error-budget、production-observability、release-rollout、disaster-recovery、incident-response、cost-operations、platform-evaluation |
| 7 高级进阶 · 复杂形态与平台演进 | 5/5 | 完成：long-running-sessions、hybrid-self-hosted、multi-region-control-plane、domain-platforms、isolation-economics |
| 8 专家专题 · 深水区 | 5/5 | 完成：cve-response、cache-isolation-audit、replay-migration、fairness-deep、build-vs-buy-tco |
| 9 研究前沿 · 正在变化的问题 | 5/5 | 完成：frontier-map、frontier-isolation-runtime、frontier-durable-identity、frontier-tenancy-observability、frontier-economics-portability |
| 10 面试与综合挑战 | 6/6 | 完成：interview-map、interview-system-design、interview-derivations、interview-incidents、capstone-challenges、career-growth |

## 一致性备忘（最终）

- 贯穿案例：Beacon 平台；租户 CodeForge（编码）、Insight Lab（深度研究）、SupportOne（客服，PII，早高峰 10 倍突发）。
- 数字均为“教学示意”；每页必须有 Insight、Warning 或 Compare、Reflection、Exercise、FurtherReading，正文 ≥ 1100 汉字。
- 隔离等级：L1 加固容器、L2 用户态内核/microVM、L3 microVM/机密容器。
- 核心术语：Environment、Session、Run、Step、Artifact、Event、Lease、Quota、fencing token、未决动作、对账、持久执行、确定性重放、隔离溢价、噪声邻居、凭证代理、MCP 网关、SLI/SLO、错误预算。
- 与 Agent Harness 指南分工：Harness 讲单任务循环/上下文/验证/工具 ACI；本书讲平台承载、隔离、状态、调度、身份与运营；互相链接不重复正文。
- 所有站内指南链接使用绝对路径 `/guides/agent-infra-engineer/<slug>/`；知识引用使用 `topic:` / `unit:`；外部事实链接来源库规范 URL 或官方文档。

## 验收状态

- `node scripts/guide-report.mjs --role agent-infra-engineer --strict --write`：通过（40/40 能力、42/42 主题、36/36 面试题、10/10 前沿；0 issue、0 warning）。
- `npm run guide:check`：9/9 通过（三本书 manifest、原语、构建页、catalog、重定向）。
- `npm run check`：0 errors / 0 warnings（48 hints）。
- `npm run build`：1,844 页构建成功。
- `npm test`：159/159 通过。
- `npm run test:browser`：通过（含三本书目录/进度、术语浮层、Mermaid、KaTeX、无障碍）。
- 87 端口部署：备份 `output/lan/previous-1798526074`；`/guides/agent-infra-engineer/` 200 且含“10 篇 · 23 章 · 80 页”；全 80 页返回 200；`catalog.json` 含书 1 条 + 页面 80 条。

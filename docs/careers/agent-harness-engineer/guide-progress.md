# 执行进度 · Agent Harness 工程师岗位指南（Guide）

- 更新时间：2026-12-28（最终）
- 当前阶段：**全部 73 页正文、集成、审校与自动验收完成**
- 状态图例：`done` 已完成初稿 / `review` 已审校 / `todo` 未开始

## 页面清单（73 页）

| # | slug | 篇 | 状态 | 备注 |
| ---: | --- | --- | --- | --- |
| 1 | what-is-agent-harness | 1 | review | 已有样板，保留并补交叉链接 |
| 2 | a-day-in-harness | 1 | review | 已有样板 |
| 3 | harness-history | 1 | review | 新写并审校 |
| 4 | harness-principles | 1 | review | 新写并审校 |
| 5 | how-to-read-this-book | 1 | review | 新写并审校 |
| 6 | llm-action-basics | 2 | review | 新写并审校 |
| 7 | model-harness-assumptions | 2 | review | 新写并审校 |
| 8 | state-and-events | 2 | review | 新写并审校 |
| 9 | idempotency-and-delivery | 2 | review | 新写并审校 |
| 10 | timeouts-and-retries | 2 | review | 新写并审校 |
| 11 | trust-boundaries | 2 | review | 新写并审校 |
| 12 | measures-and-uncertainty | 2 | review | 新写并审校 |
| 13 | task-contract | 3 | review | 新写并审校 |
| 14 | agentic-loop | 3 | review | 已有样板，补交叉链接 |
| 15 | orchestration-patterns | 3 | review | 新写并审校 |
| 16 | verification-and-feedback | 3 | review | 新写并审校 |
| 17 | co-design-and-scaffolding | 3 | review | 新写并审校 |
| 18 | failure-taxonomy | 3 | review | 新写并审校 |
| 19 | tool-system | 4 | review | 已有样板 |
| 20 | tool-execution | 4 | review | |
| 21 | aci-and-code-action | 4 | review | |
| 22 | tool-protocols | 4 | review | |
| 23 | context-and-memory | 4 | review | 已有样板，已改为本章总览并链接 24–26 |
| 24 | context-fidelity | 4 | review | |
| 25 | memory-and-workspace | 4 | review | |
| 26 | context-caching | 4 | review | |
| 27 | sandbox-and-guardrails | 4 | review | 已有样板，已改为安全总览并链接 28–30 |
| 28 | untrusted-input | 4 | review | |
| 29 | sandbox-engineering | 4 | review | |
| 30 | credentials-and-audit | 4 | review | |
| 31 | durable-execution | 4 | review | |
| 32 | idempotency-and-reconciliation | 4 | review | |
| 33 | cancellation-and-livelock | 4 | review | |
| 34 | fault-injection | 4 | review | |
| 35 | evaluation-and-attribution | 4 | review | 已有样板，已改为评估总览并链接 36/37/57 |
| 36 | traces-and-telemetry | 4 | review | |
| 37 | benchmark-validity | 4 | review | |
| 38 | build-tool-gateway | 5 | review | |
| 39 | build-context-assembler | 5 | review | |
| 40 | build-durable-executor | 5 | review | |
| 41 | build-verifier | 5 | review | |
| 42 | build-trace-eval | 5 | review | |
| 43 | lab-fault-injection | 5 | review | |
| 44 | build-a-resumable-harness | 5 | review | 已有样板 |
| 45 | production-observability | 6 | review | |
| 46 | incident-response | 6 | review | |
| 47 | cost-and-capacity | 6 | review | |
| 48 | versioning-and-rollout | 6 | review | |
| 49 | security-operations | 6 | review | |
| 50 | subagents-and-orchestration | 7 | review | |
| 51 | long-horizon-agents | 7 | review | |
| 52 | coding-harness | 7 | review | |
| 53 | computer-use-harness | 7 | review | |
| 54 | deep-research-harness | 7 | review | |
| 55 | realtime-voice-harness | 7 | review | |
| 56 | platform-selection | 7 | review | |
| 57 | advanced-attribution | 8 | review | |
| 58 | durable-execution-deep | 8 | review | |
| 59 | adversarial-security | 8 | review | |
| 60 | protocol-supply-chain | 8 | review | |
| 61 | stable-api-contracts | 8 | review | |
| 62 | verifiability-limits | 8 | review | |
| 63 | frontier-map | 9 | review | |
| 64 | frontier-co-design | 9 | review | |
| 65 | frontier-long-horizon | 9 | review | |
| 66 | frontier-security | 9 | review | |
| 67 | frontier-evaluation | 9 | review | |
| 68 | frontier-open-problems | 9 | review | |
| 69 | interview-map | 10 | review | |
| 70 | interview-system-design | 10 | review | |
| 71 | interview-deep-dives | 10 | review | |
| 72 | capstone-challenges | 10 | review | |
| 73 | career-growth | 10 | review | |

## 阶段

- [x] P0 本地与外部调研、课程逆向设计、guide-plan.md
- [x] P1 第 1–3 篇初稿（18 页）
- [x] P2 第 4 篇（19 页）
- [x] P3 第 5–10 篇（36 页）
- [x] P4 books.json 完整清单（10 篇 / 27 章 / 73 页）
- [x] P5 测试更新（guides.test.mjs、browser.mjs）
- [x] P6 全书审校与修复（见 guide-coverage.md 与 guide-final-report.md）
- [x] P7 构建 / 测试 / 浏览器验收 / 87 端口发布
- [x] P8 文档与最终报告

## 自动验收快照

- `node scripts/guide-report.mjs --strict --write`：73 页、141,435 汉字、40/40 能力、63/63 主题、36/36 面试题、10/10 前沿；结构问题 0、提示 0。
- `npm run guide:check`：5/5 通过（manifest、原子、73 页结构、构建页面、目录、catalog）。
- `npm run check`：0 errors。
- `npm run build`：1,695 页构建成功。
- `npm test`：通过（含全书后的全站链接与锚点检查）。
- `npm run test:browser`：通过（含 73 页目录、进度 73、Mermaid、KaTeX、axe 0 violations）。
- 87 端口：`/guides/agent-harness-engineer/` 与 73 篇抽查 HTTP 200，`/catalog.json` 含 73 篇岗位指南条目。

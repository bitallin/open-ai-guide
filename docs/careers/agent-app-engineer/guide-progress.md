# 执行进度 · Agent 应用工程师岗位指南（Guide）

- 更新时间：2026-12-29（最终）
- 当前阶段：**全部 69 页正文、集成、审校与自动/浏览器验收完成**
- 状态图例：`done` 已完成初稿 / `review` 已审校 / `todo` 未开始

## 阶段

- [x] P0 调研回看、逆向课程设计、`guide-plan.md`
- [x] P1 `books.json` 69 页清单（10 篇 / 30 章）
- [x] P2 第 1–3 篇（17 页）
- [x] P3 第 4 篇（12 页）
- [x] P4 第 5–6 篇（15 页）
- [x] P5 第 7–8 篇（14 页）
- [x] P6 第 9–10 篇（11 页）
- [x] P7 `guide-report.mjs --role` 多本书支持、`guide:check` 与测试更新
- [x] P8 全书审校、四视角报告、构建/测试/浏览器验收与 87 端口发布

## 页面清单（69 页）

| # | slug | 篇 | 页 | 汉字 | 状态 |
| ---: | --- | --- | --- | ---: | --- |
| 1 | what-is-agent-app | 入门 · 岗位与全景 | 什么是 Agent 应用工程师 | 2479 | review |
| 2 | a-day-in-agent-app | 入门 · 岗位与全景 | 一个 Agent 应用工程师的一天 | 2244 | review |
| 3 | agent-app-history | 入门 · 岗位与全景 | 从提示链到 Agent 产品：技术演进主线 | 2363 | review |
| 4 | agent-app-principles | 入门 · 岗位与全景 | 第一性原理、岗位边界与阅读地图 | 2443 | review |
| 5 | llm-behavior-for-apps | 基础 · 必要的模型与工程语言 | 模型如何生成，又为何不可靠 | 2041 | review |
| 6 | prompt-as-interface | 基础 · 必要的模型与工程语言 | 提示是一种程序接口 | 1919 | review |
| 7 | tokens-and-context | 基础 · 必要的模型与工程语言 | Token、上下文窗口与成本直觉 | 1507 | review |
| 8 | tool-calling-basics | 基础 · 必要的模型与工程语言 | 从函数调用到可执行动作 | 1742 | review |
| 9 | retrieval-basics | 基础 · 必要的模型与工程语言 | 检索、向量与相关性 | 1702 | review |
| 10 | app-reliability-basics | 基础 · 必要的模型与工程语言 | 应用系统可靠性基础 | 1519 | review |
| 11 | app-measurement-basics | 基础 · 必要的模型与工程语言 | 度量、实验与不确定性 | 1821 | review |
| 12 | task-model-and-mode | 核心理论 · 从任务到可控系统 | 任务建模与模式选择：先问要不要 Agent | 1942 | review |
| 13 | task-contract-app | 核心理论 · 从任务到可控系统 | 任务契约：把“好用”写成可验证条件 | 1874 | review |
| 14 | agent-loop-and-planning | 核心理论 · 从任务到可控系统 | Agent 循环、规划与终止 | 1840 | review |
| 15 | context-as-working-memory | 核心理论 · 从任务到可控系统 | 上下文是工作记忆 | 1898 | review |
| 16 | rag-principles | 核心理论 · 从任务到可控系统 | RAG 的第一性原理 | 1811 | review |
| 17 | human-in-the-loop | 核心理论 · 从任务到可控系统 | 人机协作与信任边界 | 1720 | review |
| 18 | prompt-system-design | 关键技术 · 构建 Agent 应用 | 提示系统设计 | 1693 | review |
| 19 | structured-output | 关键技术 · 构建 Agent 应用 | 结构化输出与可靠接口 | 1366 | review |
| 20 | context-assembly | 关键技术 · 构建 Agent 应用 | 上下文组装、压缩与缓存 | 1481 | review |
| 21 | memory-design | 关键技术 · 构建 Agent 应用 | 记忆系统设计 | 1732 | review |
| 22 | rag-architecture | 关键技术 · 构建 Agent 应用 | RAG 架构：从朴素管线到模块化系统 | 1671 | review |
| 23 | chunk-and-index | 关键技术 · 构建 Agent 应用 | 文档解析、分块与索引治理 | 1540 | review |
| 24 | hybrid-retrieval | 关键技术 · 构建 Agent 应用 | 查询理解、混合检索与重排 | 1465 | review |
| 25 | grounded-answers | 关键技术 · 构建 Agent 应用 | 有据可查：引用、冲突与拒答 | 1582 | review |
| 26 | agentic-rag | 关键技术 · 构建 Agent 应用 | Agentic RAG 与证据账本 | 1534 | review |
| 27 | tool-design | 关键技术 · 构建 Agent 应用 | 工具设计：为模型设计的好接口 | 1609 | review |
| 28 | tool-execution-and-protocols | 关键技术 · 构建 Agent 应用 | 工具执行、协议与安全边界 | 1833 | review |
| 29 | orchestration-patterns | 关键技术 · 构建 Agent 应用 | 编排模式：把控制流放回代码 | 1515 | review |
| 30 | eval-first-development | 工程实现 · 从原型到可运行系统 | 评估优先的开发 | 1307 | review |
| 31 | build-rag-pipeline | 工程实现 · 从原型到可运行系统 | 从零搭一条可评估的 RAG 管线 | 1230 | review |
| 32 | build-tool-layer | 工程实现 · 从原型到可运行系统 | 构建工具层与权限网关 | 1229 | review |
| 33 | build-agent-runtime | 工程实现 · 从原型到可运行系统 | 构建应用运行时 | 1276 | review |
| 34 | build-memory | 工程实现 · 从原型到可运行系统 | 构建可治理的记忆 | 1164 | review |
| 35 | build-observability | 工程实现 · 从原型到可运行系统 | 构建追踪、回放与诊断 | 1356 | review |
| 36 | build-release-pipeline | 工程实现 · 从原型到可运行系统 | 构建发布门禁与灰度 | 1385 | review |
| 37 | eval-dataset | 生产实践 · 评估、运行与治理 | 评测集设计：覆盖真实任务分布 | 1534 | review |
| 38 | eval-judge | 生产实践 · 评估、运行与治理 | LLM 裁判与人评校准 | 1492 | review |
| 39 | eval-statistics | 生产实践 · 评估、运行与治理 | 读懂结果：pass^k、置信区间与每成功成本 | 1168 | review |
| 40 | online-experiments | 生产实践 · 评估、运行与治理 | 在线实验、影子流量与反馈闭环 | 1553 | review |
| 41 | production-monitoring | 生产实践 · 评估、运行与治理 | 生产可观测性与告警 | 1414 | review |
| 42 | incident-response | 生产实践 · 评估、运行与治理 | 事故响应与无责复盘 | 1593 | review |
| 43 | cost-and-latency | 生产实践 · 评估、运行与治理 | 成本、延迟与用户体验 | 1580 | review |
| 44 | production-safety-governance | 生产实践 · 评估、运行与治理 | 生产安全、隐私、权限与治理 | 1779 | review |
| 45 | long-horizon-app | 高级进阶 · 复杂形态与产品选择 | 长任务应用：小时级到天级 | 1475 | review |
| 46 | research-agent-app | 高级进阶 · 复杂形态与产品选择 | 深度研究应用 | 1738 | review |
| 47 | coding-agent-app | 高级进阶 · 复杂形态与产品选择 | Coding Agent 应用 | 1778 | review |
| 48 | computer-use-app | 高级进阶 · 复杂形态与产品选择 | Computer-Use 应用 | 1620 | review |
| 49 | realtime-voice-app | 高级进阶 · 复杂形态与产品选择 | 实时语音 Agent 应用 | 1504 | review |
| 50 | multi-agent-app | 高级进阶 · 复杂形态与产品选择 | 多 Agent 应用的收益边界 | 1638 | review |
| 51 | platform-selection | 高级进阶 · 复杂形态与产品选择 | 自建、框架与托管平台选型 | 1399 | review |
| 52 | retrieval-diagnosis | 专家专题 · 深水区 | 检索与生成失败的诊断 | 1282 | review |
| 53 | context-fidelity | 专家专题 · 深水区 | 上下文保真：压缩、位置与失效 | 1224 | review |
| 54 | prompt-optimization | 专家专题 · 深水区 | 提示优化与程序化提示 | 1436 | review |
| 55 | model-strategy-and-routing | 专家专题 · 深水区 | 模型策略：提示、RAG、微调与路由 | 1322 | review |
| 56 | adversarial-safety | 专家专题 · 深水区 | 对抗性安全与系统化防御 | 1629 | review |
| 57 | cost-capacity-deep | 专家专题 · 深水区 | 容量、排队与单位经济学 | 1582 | review |
| 58 | trust-and-ux | 专家专题 · 深水区 | 可信的人机产品体验 | 1580 | review |
| 59 | frontier-map | 研究前沿 · 正在变化的问题 | 前沿地图：如何判断新变化 | 1452 | review |
| 60 | frontier-context-memory | 研究前沿 · 正在变化的问题 | 前沿一：上下文、记忆与长时任务 | 1312 | review |
| 61 | frontier-eval-interop | 研究前沿 · 正在变化的问题 | 前沿二：评估科学、工具协议与互操作 | 1282 | review |
| 62 | frontier-agent-forms | 研究前沿 · 正在变化的问题 | 前沿三：研究、编码与计算机使用 | 1196 | review |
| 63 | frontier-safety-and-platform | 研究前沿 · 正在变化的问题 | 前沿四：安全、多 Agent 与托管运行时 | 1452 | review |
| 64 | interview-map | 面试与综合挑战 | 面试地图与基本面 | 1428 | review |
| 65 | interview-system-design | 面试与综合挑战 | 系统设计面试 | 1641 | review |
| 66 | interview-derivations | 面试与综合挑战 | 推导与估算题 | 1657 | review |
| 67 | interview-debugging | 面试与综合挑战 | 事故与追问题 | 1598 | review |
| 68 | capstone-challenges | 面试与综合挑战 | 六个综合挑战 | 1607 | review |
| 69 | career-growth | 面试与综合挑战 | 成长路线与作品集 | 1626 | review |

## 自动验收快照

- `node scripts/guide-report.mjs --role agent-app-engineer --strict --write`：69 页、110,404 汉字、36/36 能力、87/87 主题、36/36 面试题、10/10 前沿；结构问题 0、提示 0。
- `npm run guide:check`：7/7 通过（manifest、原子、Harness 73 页、Agent App 69 页、构建页面与 catalog）。
- `npm run check`：0 errors。
- `npm run build`：1,764 页构建成功。
- `npm test`：157/157 通过（含全站内部链接与锚点、搜索、渲染与职业指南回归）。
- `CHROMIUM_PATH=... npm run test:browser`：通过（桌面与 320px 窄屏；两本书的目录/进度、术语浮层、Mermaid、KaTeX、代码复制、axe 0 violations）。
- 87 端口：备份 `output/lan/previous-1798514794` 后同步 `dist/`；Agent App 69/69 与 Harness 73/73 页面 HTTP 200，未知路径 404，catalog 含 Agent App 书 1 条 + 页面 69 条。

## 一致性备注

- 贯穿案例：Northstar 售后支持 Agent（v0–v5）；所有业务数字为教学示意。
- 每页结构：Insight + 4–7 个二级小节 + 至少一个例子/代码/公式/图表 + Warning/Compare + Reflection + Exercise + FurtherReading。
- 与 Harness 书的分工：本书讲应用层如何定义任务、选择模式、组合知识/工具/流程、评测与交付；Harness 执行层内部机制仅按接口与语义引用，不复制。
- 全部 60 个外部链接均已对齐 `src/data/knowledge/sources.json` 的规范 URL；2025–2026 预印本/工程材料在正文标注证据等级。
- 本轮修复：非法原子 `app.product.evaluation`、货币符号与 MDX/KaTeX 冲突、D4 路由成本与 nDCG 计算、malformed `< Term>` 标签、重复引用与英文残词。

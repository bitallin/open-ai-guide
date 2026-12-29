# Agent 应用工程师职业指南 · 最终报告

> 说明：2026-12-29 已新增面向学习的完整在线技术书 `/guides/agent-app-engineer/`（10 篇 / 30 章 / 69 页），见 [guide-final-report.md](guide-final-report.md) 与 [guide-plan.md](guide-plan.md)。本文件继续记录参考手册阶段的能力模型、知识树、面试与调研验收。


- 日期：2026-12-26
- 范围：Agent 应用工程师岗位（文本与通用工具型 Agent 应用方向；应用交付型为主，兼顾 FDE/方案型与平台/Harness 型边界）
- 结论：**岗位学习体系已完整建成并通过自动验收，且已部署到 87 端口**；真实剩余缺口与维护建议见第 6、7 节。

## 1. 交付摘要

| 维度 | 交付 |
| --- | --- |
| 岗位全景 | 岗位定义、6 类职责、负责/协作/不负责范围、6 个相邻角色边界、8 步工作流、6 类交付物、6 组指标、7 个趋势、6 个职业发展方向、12 条招聘证据 |
| 能力模型 | 7 个能力领域 → 21 个模块 → 36 项能力 → 四级资历（L1–L4）；每项能力有知识映射、学习目标、检验、常见失败与面试题 |
| 知识树 | 87 个知识主题 / 401 个知识单元，全部复用全站唯一正文；必学 23、重点 11、进阶 1、选修 1 |
| 技术演进 | 6 个阶段主线、4 条并行路线（工作流 vs 自主 Agent、RAG vs 长上下文 vs 记忆、框架/协议 vs 自研/托管运行时、评估与安全）与阅读方法 |
| 先修图 | 74 条能力直接依赖（硬 33 / 软 41）、领域级 SVG 依赖图、跨领域依赖表、6 个典型闭包、6 类先修断层与补救 |
| 学习路线 | 11 题起点诊断；5 条路线（零基础、后端、LLM 应用/RAG、算法/模型、产品/方案/FDE/测试）；7 个阶段、五类成果与门禁、6 个综合剧本 |
| 能力矩阵 | 36 项能力 × L1–L4 要求强度；关联主题数、知识单元数、检验任务、典型面试题；自评方法 |
| 学习成果 | 7 个阶段各自可解释/推导/分析/比较/判断的内容、可观察门禁与本机进度勾选 |
| 面试体系 | 6 类 × 6 题 = 36 题；参考答案共 22,923 字（平均 637 字）、72 个追问、146 个关键点、118 个陷阱、6 个公式与评分表/常见失误 |
| 研究前沿 | 10 个专题（主流 4 / 规模试点 5 / 观察 1）；每个含变化、证据、岗位含义、开放问题、观察信号、练习；含持续学习回路与信息源节奏 |
| 调研证据 | A/B 级岗位原文、行业通用 vs 公司特定要求、趋势证据、覆盖统计与真实局限 |
| 站点集成 | 新增 `/careers/agent-app-engineer/` 11 页；`/careers/` 升级为双指南入口；`/paths/agent-app/` 互链；`catalog.json`、搜索推荐、收藏与学习进度 |
| 知识回补 | 新增 3 个 `apps` 知识单元：Agent 运行时架构、任务事件流/取消/异步恢复、RAG 线上反馈闭环；全站 1,005 单元 |
| 部署 | 87 端口已更新并验证关键页与新增单元返回 200 |

## 2. 能力模型与覆盖

**领域结构**：任务与产品建模（5）→ 推理、规划、记忆与上下文（5）→ 工具、协议与系统集成（6）→ 知识、检索与证据（5）→ 评估与质量工程（5）→ 安全、权限与可靠运行（5）→ 权衡、交付与技术判断（5）。

- 36/36 项能力映射 ≥2 个已发布主题，且全部有目标、检验、阶段与 ≥1 道面试题。
- 87/87 个主题被 `agent-app` 岗位路径（含先修闭包）覆盖；路径升级为 6 个核心阶段 + 进阶/前沿分组 + 16 面试重点。
- 74 条依赖全部通过“无环 + 不违反学习阶段顺序”校验；每个阶段两类以上五类成果与至少两条门禁。
- 完整逐能力/逐主题清单见 [coverage.md](coverage.md)。

## 3. 调研依据与时效

- 一手岗位证据（11 个 A 级）：OpenAI（API Agents / Codex Agents / FDE）、Anthropic（Applied AI Commercial / Enterprise、FDE、Staff+ Claude Managed Agents）、Scale AI（Frontier Agents Engineer / FDE）、Databricks AI FDE、Vercel FDE；另有 Moonshot Kimi 全球招聘目录（B 级线索）。
- 岗位通用核心：任务建模与验收、上下文/记忆/规划、工具契约与系统集成、检索证据链、评估与质量门禁、安全/权限/可靠运行、交付取舍与成本；具体公司的 SDK/协议、行业现场、出差、职级年限与安全审查属于特定条件。
- 技术趋势：2024–2026 来源覆盖上下文工程、轨迹评估与统计审计、MCP/A2A/Skills、Computer-Use、Coding Agent、Deep Research/Agentic RAG、长期记忆、注入防护与权限、多 Agent 收益边界、托管运行时与单位成功成本。
- 方法与限制详见 [research-log.md](research-log.md)；局限包括样本偏向头部模型厂商与 AI 应用公司、岗位命名漂移、2026 协议/产品证据迭代快。

## 4. 知识复用与补齐

- 岗位页不复制知识正文：所有主题跳转唯一 `topic` 页；岗位页只回答“为什么学、学到什么程度、如何验收、如何组合”。
- 6 个综合问题解决剧本覆盖：新 Agent 上线评估、企业知识库证据与权限、长任务恢复、工具调用事故、模型/成本变化回归、多 Agent/新协议试点。
- 缺口审计见 [gap-audit.md](gap-audit.md)。补齐 3 个单元：
  1. `app.product.architecture.agent-runtime`：运行时对象、状态机、检查点与幂等、工具网关/审批/审计、成本模型；
  2. `app.product.api.agent-events`：task/run/event、事件类型、游标恢复、SSE/WebSocket/Webhook/轮询、取消与背压；
  3. `app.rag.production.feedback`：失败归因、抽样偏差、Wilson 区间、优先级、回归闭环、隐私与投毒。
- 同步更新 `domains/apps.json`、主题页（`architecture.md`、`api.md`、`production.md`）、`docs/apps-theory/coverage.md` 与全站知识统计（228 主题 / 1,005 单元 / 1,522 来源）。

## 5. 验收证据

| 命令 | 结果 |
| --- | --- |
| `node scripts/career-agent-report.mjs --strict --write` | errors 0 / warnings 0；36 能力、87 主题、401 单元、36 题、5 路线、10 前沿、87/87 路径覆盖 |
| `node scripts/career-report.mjs --strict` | errors 0 / warnings 0（预训练指南回归） |
| `node scripts/theory-report.mjs --domain apps --strict` | 113/113 单元完整，issues 0 |
| `node scripts/apps-audit.mjs` | issues 0 / warnings 0 |
| `node scripts/career-agent-coverage.mjs` | 生成 166 行覆盖清单 |
| `npm run check` | 104 files，0 errors |
| `npm run build` | 成功，1,374 HTML 页；Pagefind 与 sitemap 正常 |
| `npm test` | 38/38 通过（新增 8 个 Agent 职业指南测试；全局内部链接/锚点检查通过） |
| `npm run test:browser` | passed：桌面、320px 窄屏、搜索/目录、公式、收藏/进度、axe-core 0 violations |
| 87 端口部署抽查 | `/careers/`、`/careers/agent-app-engineer/` 及 10 章节、`/paths/agent-app/`、3 个新增单元、预训练指南均 HTTP 200；404 正常 |

详细记录、页面检查与残余缺口见 [qa-log.md](qa-log.md)。

## 6. 真实剩余缺口

1. 未组织外部独立专家盲审；面试参考答案是结构化教学答案，不等于企业标准答案。
2. 岗位样本偏向中美头部模型厂商、云平台与 AI 应用公司的应用/方案岗位；未覆盖传统行业甲方、外包交付与中小企业，且 FDE/Applied AI/Agent Engineer 命名与实际职责差异大。
3. 2024–2026 协议、产品与预印本证据（MCP、A2A、托管运行时、多 Agent 等）缺少长期独立复现；已在 sources 页与 frontier 标注状态与观察信号，需季度复核。
4. 范围聚焦文本与通用工具型 Agent 应用；实时语音、具身/机器人、深度模型后训练与底层 Harness/推理基础设施只作边界与选修迁移。
5. 未新增工程实战、运行代码或 Demo（符合目标范围）；组织协作、上线签字、客户现场沟通只能由场景/门禁间接检验。
6. 学习周数与路线是规划建议，未做对照学习科学试验。
7. 自动校验对“论证质量、事实正确性、是否过度简化”只能做结构与引用检查；仍需领域专家按 [coverage.md](coverage.md) 抽检。

## 7. 后续维护

1. 每季度按 `agent-frontier.json` 的观察信号复盘 RF1–RF10；更新来源 `verified` 日期、状态标签与 `gap-audit.md`。
2. 新增或修改能力时，同步更新 `agent-model.json`、阶段/路线、`agent-learning.json`、`paths.json` 与面试题，运行 `npm run career:agent:check` 与 `recompute-path-prereqs.mjs`。
3. 招聘样本每年重采样，保留 A/B/C 证据等级；不要把单个公司的 SDK、年限或行业经验写成行业门槛。
4. 建设其他岗位指南时继续复用 `src/lib/career-core.ts` 与 `Career*` 组件，并在 `/careers/` 入口维护双指南卡片与 `tests/career*.test.mjs`。
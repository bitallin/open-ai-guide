# Agent Harness 工程师职业指南 · 最终报告

- 日期：2026-12-26
- 范围：Agent Harness 工程师岗位（模型之外、任务之内的单任务执行控制层；兼顾与平台/Infra、Agent 应用、模型后训练、安全与领域产品边界）
- 结论：**岗位学习体系已完整建成并通过自动验收**；真实剩余缺口与维护建议见第 6、7 节。

## 1. 交付摘要

| 维度 | 交付 |
| --- | --- |
| 岗位全景 | 岗位定义、7 类职责、负责/协作/不负责范围、6 个相邻角色边界、8 步工作流、7 类交付物、7 组指标、8 个趋势、6 个职业发展方向、19 条 A 级招聘证据 |
| 能力模型 | 8 个能力领域 → 23 个模块 → 40 项能力（AH-C01…AH-C40）→ 四级资历（L1–L4，均含范围/自主性/交付/证据/边界）；每项能力有知识映射、学习目标、检验、常见失败与面试题 |
| 知识树 | 63 个知识主题 / 289 个知识单元，全部复用全站唯一正文；必学 24、重点 13、进阶 2、选修 1 |
| 技术演进 | 6 个阶段主线（E1–E6）、4 条并行路线与 4 条阅读方法 |
| 先修图 | 92 条能力直接依赖（硬 57 / 软 35）、8 领域 SVG 依赖图、跨领域依赖表、6 个典型闭包、6 类先修断层与补救 |
| 学习路线 | 15 题起点诊断（A/B/C 各 5）；5 条路线（零基础 32–44 周、后端 18–26 周、Agent 应用 14–22 周、Infra/平台 16–24 周、模型/研究 16–24 周）；6 个阶段、五类成果与门禁、6 个综合剧本 |
| 能力矩阵 | 40 项能力 × L1–L4 要求强度；关联主题数、知识单元数、检验任务、典型面试题；自评方法 |
| 学习成果 | 6 个阶段各自可解释/推导/分析/比较/判断的内容、可观察门禁与本机进度勾选 |
| 面试体系 | 6 类 × 6 题 = 36 题；参考答案共 23,348 字（平均 649 字）、72 个追问、147 个关键点、151 个陷阱、6 个公式与评分表/常见失误 |
| 研究前沿 | 10 个专题（主流 2 / 规模试点 7 / 早期观察 1）；每个含变化、证据、岗位含义、开放问题、观察信号、练习；含持续学习回路与信息源节奏 |
| 调研证据 | 19 条 A 级岗位原文、行业通用 vs 公司特定要求、趋势证据、覆盖统计与真实局限 |
| 站点集成 | 新增 `/careers/agent-harness-engineer/` 11 页；`/careers/` 升级为三指南入口；`/paths/agent-harness/` 互链；`catalog.json`、搜索推荐、收藏与学习进度 |
| 知识回补 | 新增 3 个 `agents` 知识单元：Harness 假设与模型协同、模型—Harness 失效归因与受控消融、Harness 披露/榜单审计/持续基准；全站 228 主题 / 1,008 单元 |
| 部署 | 未执行外部部署；全部验收在本地静态构建上完成 |

## 2. 能力模型与覆盖

**领域结构**：架构与任务契约（5）→ 工具执行与协议（5）→ 上下文、记忆与工作区（4）→ 安全、权限与沙箱（5）→ 持久化、恢复与验证（6）→ 评估、归因与可观测（5）→ 编排与领域 Harness（5）→ 性能、演进与技术判断（5）。

- 40/40 项能力映射 ≥2 个已发布主题，且全部有目标、检验、阶段与 ≥1 道面试题。
- 63/63 个职业主题被 `agent-harness` 岗位路径（含先修闭包）覆盖；路径升级为 6 个核心阶段（61 主题）+ 3 个进阶组（9 主题）+ 2 个前沿组（8 主题）+ 16 面试重点，另含 60 个路径外先修主题。
- 92 条依赖全部通过“无环 + 不违反学习阶段顺序”校验；57 硬 / 35 软；每个阶段五类成果与至少 3 条门禁。
- 完整逐能力/逐主题清单见 [coverage.md](coverage.md)。

## 3. 调研依据与时效

- 一手岗位证据（19 条 A 级）：OpenAI（Codex Core Agents、Codex Agents、API Agents、Agent Platform、Cloud Agents、Research Sandboxing）、Anthropic（Claude Managed Agents、Product Sandboxing、Claude Code Security、Claude Code、Model Performance、Agent Runtime Platform）、GitLab（Agent Foundations Senior/Staff）、Perplexity（Agent Engine）、Decagon（Agent Platform）、Harvey（Agents）、Replit（Agent Platform）、Ramp（Agentic Systems）。
- 岗位通用核心：执行控制/任务契约、工具契约与 ACI/协议、上下文/记忆/缓存/工件、权限/审批/注入/沙箱、检查点/幂等/恢复/验证、终态与可靠性/成本评估、轨迹归因与受控消融、条件化编排与领域 Harness；具体公司的语言/框架、职级年限、行业领域、地点、出差与安全审查属于特定条件。
- 技术趋势：2024–2026 来源覆盖模型—Harness 协同与过时脚手架、长时有状态会话/持久恢复、上下文压缩/工件/缓存、权限架构与不可信数据流、沙箱安全与隔离经济学、评估披露/榜单审计/持续基准、工具协议与协议故障、条件化多 Agent/高扇出/活锁、可训练 Harness/验证器/RL 环境。
- 方法与限制详见 [research-log.md](research-log.md)；局限包括样本偏向美国头部模型厂商与 AI 原生/平台公司、独立 title 仍在形成、2026 预印本/产品证据迭代快、未做外部专家盲审。

## 4. 知识复用与补齐

- 岗位页不复制知识正文：所有主题跳转唯一 `topic` 页；岗位页只回答“为什么学、学到什么程度、如何验收、如何组合”。
- 6 个综合问题剧本覆盖：新模型升级的 Harness 消融与简化、长任务崩溃/重复调用恢复、工具协议/外部结果故障、不可信输入与权限提升、成本/容量与上下文压缩、多 Agent/高扇出或领域 Harness 试点。
- 缺口审计见 [gap-audit.md](gap-audit.md)。补齐 3 个单元：
  1. `agt.harness.loop.co-design`（《Harness 假设与模型协同》）：假设账本、模型×Harness 对照、受控消融与交互效应、脚手架简化/删除退出条件、升级门禁与成本重算；
  2. `agt.harness.eval.attribution`（《模型—Harness 失效归因与受控消融》）：分层失效分类、任务×模型设计、控制变量与交互、配对/分层区间、trace/span 证据链、归因陷阱与消融优先级；
  3. `agt.harness.eval.disclosure`（《Harness 披露、榜单审计与持续基准》）：最低披露字段、Harness 优势的 model-specific 审计、预算归一化、污染/版本化、持续基准与回归、公众沟通边界。
- 同步更新 `domains/agents.json`、主题页 `loop.md`/`eval.md`、`docs/agents-theory/coverage.md` 与全站知识统计（228 主题 / 1,008 单元 / 1,522 来源）。
- 单元上限调整：原主题 3–5 单元上限放宽为 3–8（常规仍 3–5），理由与影响见设计文档 20 与 gap-audit；`agents` 领域仍 42 主题 / 196 单元，理论/内容审计 0 issues。

## 5. 验收证据

| 命令 | 结果 |
| --- | --- |
| `node scripts/career-harness-report.mjs --strict --write` | errors 0 / warnings 0；40 能力、63 主题、289 单元、36 题、5 路线、10 前沿、92 依赖、63/63 路径覆盖；写出 `output/career-harness-report.json` |
| `node scripts/career-agent-report.mjs --strict` | errors 0 / warnings 0（Agent 应用指南回归；其共享主题单元数更新为 396） |
| `node scripts/career-report.mjs --strict` | errors 0 / warnings 0（预训练指南回归） |
| `node scripts/theory-report.mjs --domain agents --strict` | 243/243 项、196/196 单元完整，issues 0 |
| `node scripts/agents-audit.mjs` | issues 0 / warnings 0；总字符 3,313,152 |
| `validateKnowledge` | errors 0 / warnings 0；6 领域 / 25 方向 / 228 主题 / 1,008 单元 |
| `node scripts/career-harness-coverage.mjs` | 生成 146 行覆盖清单（40 能力 × 63 主题） |
| `npm run docs:sync -- --check` | 通过；`docs/design/10-knowledge-system.md` 快照一致 |
| `npm run check` | 120 files，0 errors |
| `npm run build` | 成功，1,388 HTML 页；Pagefind 与 sitemap 正常 |
| `npm test` | 46/46 通过（新增 8 个 Harness 职业指南测试；全局内部链接/锚点/搜索检查通过） |
| `npm run test:browser` | passed：桌面、320px 窄屏、搜索/目录、公式、收藏/进度、axe-core 0 violations |

详细记录、页面检查与残余缺口见 [qa-log.md](qa-log.md)。

## 6. 真实剩余缺口

1. 未组织外部独立专家盲审；面试参考答案是结构化教学答案，不等于企业标准答案；3 个新增单元为单作者撰写，仍建议独立复核。
2. 岗位样本全部来自 8 家美国头部模型厂商与 AI 原生/平台公司的 19 条 A 级岗位，缺少中国/欧洲传统行业甲方、外包交付、中小企业逐岗样本与 B/C 级补充线索；不用于推算薪资、录取率、学历或地域门槛。
3. “Agent Harness”独立 title 仍在形成，职责嵌在 Platform/Runtime/Sandbox/Foundations/Claude Code 等岗位中，边界会随团队成熟度漂移；投递时仍需逐条核对。
4. 2025–2026 预印本、协议与产品文档（MCP/A2A/Skills、Managed Agents、榜单审计等）缺少长期独立复现；已在 sources 页与 frontier 标注状态与观察信号，需季度复核。
5. 范围聚焦单任务执行控制层；集群调度、多租户平台、云沙箱引擎实现、基座/后训练算法与推理引擎内核只作边界与选修；实时语音、Computer-Use、深度研究作为方向/选修，不设全员统一深度。
6. 未新增工程实战、运行代码或 Demo（符合目标范围）；组织协作、跨团队协议评审、安全签字与事故沟通只能由场景/门禁间接检验。
7. 学习周数与路线是规划建议，未做对照学习科学试验；自动校验对“论证质量、事实正确性、是否过度简化”只能做结构与引用检查，仍需领域专家按 [coverage.md](coverage.md) 抽检。
8. 未做外部部署与跨浏览器（Firefox/Safari）实机测试；浏览器验收仅 Chromium 桌面与 320px 视口。

## 7. 后续维护

1. 每季度按 `harness-frontier.json` 的观察信号复盘 RF1–RF10；更新来源 `verified` 日期、状态标签与 `gap-audit.md`。
2. 新增或修改能力时，同步更新 `harness-model.json`、阶段/路线、`harness-learning.json`、`paths.json` 与面试题，运行 `npm run career:harness:check` 与 `node scripts/recompute-path-prereqs.mjs`。
3. 招聘样本每年重采样，优先官方 ATS API 与岗位页；不要把单个公司的语言栈、年限、行业或地点写成行业门槛。
4. 知识单元保持常规 3–5、上限 8；若继续增补导致超限，应优先评估拆主题或转选修，并同步知识规范、测试与审计。
5. 建设其他岗位指南时继续复用 `src/lib/career-core.ts` 与 `Career*` 组件，并在 `/careers/` 入口维护指南卡片与 `tests/career*.test.mjs`。

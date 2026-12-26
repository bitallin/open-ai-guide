# Agent Infra 工程师职业指南 · 最终报告

- 日期：2026-12-26
- 范围：Agent Infra 工程师岗位（多租户 Agent 执行平台；明确区分 Agent Harness 单任务控制层、AI Infra/推理引擎、通用 SRE、业务应用与安全合规边界）
- 结论：**岗位学习体系已完整建成并通过自动验收，且已部署到 87 端口**；真实剩余缺口与维护建议见第 6、7 节。

## 1. 交付摘要

| 维度 | 交付 |
| --- | --- |
| 岗位全景 | 岗位定义、7 类职责、负责/协作/不负责范围、7 个相邻角色边界（`infraOwns`）、8 步工作流、7 类交付物、7 组指标、8 个趋势、6 个职业发展方向、21 条 A 级招聘证据 |
| 能力模型 | 8 个能力领域 → 19 个模块 → 40 项能力（AI-C01…AI-C40）→ 四级资历（L1–L4，均含范围/自主性/交付/证据/边界）；每项能力有知识映射、学习目标、检验、常见失败与面试题 |
| 知识树 | 42 个知识主题 / 203 个知识单元，全部复用全站唯一正文；必学 25、重点 12、进阶 2、选修 1 |
| 技术演进 | 6 个阶段主线（E1–E6）、4 条并行路线与 4 类阅读方法 |
| 先修图 | 144 条能力直接依赖（硬 85 / 软 59）、8 领域 SVG 依赖图、跨领域依赖表、6 个典型闭包、6 类先修断层与补救 |
| 学习路线 | 15 题起点诊断（A/B/C 各 5）；5 条路线（从零 40–52 周、后端 22–30 周、平台/SRE 18–26 周、Harness/应用 20–28 周、安全/红队 22–32 周）；7 个阶段、五类成果与门禁、6 个综合剧本 |
| 能力矩阵 | 40 项能力 × L1–L4 要求强度；关联主题数、知识单元数、检验任务、典型面试题；自评方法 |
| 学习成果 | 7 个阶段各自可解释/推导/分析/比较/判断的内容、可观察门禁与本机进度勾选 |
| 面试体系 | 6 类 × 6 题 = 36 题；参考答案 29,928 非空白字符（平均 831）、72 个追问、144 个关键点、190 个陷阱、6 个推导公式与评分表/常见失误 |
| 研究前沿 | 10 个专题（pilot 6 / mainstream 3 / watch 1）；每个含变化、证据、岗位含义、开放问题、观察信号、练习；含持续学习回路与信息源节奏 |
| 调研证据 | 21 条 A 级岗位原文、行业通用 vs 公司特定要求、趋势证据、覆盖统计与真实局限 |
| 站点集成 | 新增 `/careers/agent-infra-engineer/` 11 页；`/careers/` 升级为四指南入口；`/paths/agent-infra/` 互链；`catalog.json`、搜索推荐、收藏与学习进度 |
| 知识回补 | 新增 3 个 `agents` 知识单元：托管执行环境、公平调度/隔离等级/噪声邻居、控制面/声明式对账/多云端可移植性；全站 228 主题 / 1,011 单元 / 1,525 来源 |
| 部署 | 87 端口已更新并验证关键页与新增单元返回 200；旧站备份 `output/lan/previous-1798279413` |

## 2. 能力模型与覆盖

**领域结构**：平台架构与生命周期契约（C01–C03）→ 沙箱隔离与工作区（C04–C09）→ 状态、持久化与恢复（C10–C14）→ 调度、租约与多租户（C15–C20）→ 弹性容量与成本（C21–C24）→ 身份、网络与工具网关（C25–C29）→ 安全、供应链与治理（C30–C33）→ 可靠性、可观测与演进（C34–C40）。

- 40/40 项能力映射 ≥2 个已发布主题，且全部有目标、检验、阶段与 ≥1 道面试题。
- 42/42 个职业主题被 `agent-infra` 岗位路径（含先修闭包）覆盖；路径为 6 个核心阶段（40 主题）+ 3 个进阶组（11 主题）+ 2 个前沿组（6 主题）+ 16 个面试重点（21 主题），另含 53 个路径内先修闭包主题。
- 144 条依赖全部通过“无环 + 不违反学习阶段顺序”校验；硬 85 / 软 59；每个阶段五类成果与至少 3 条门禁。
- 完整逐能力/逐主题清单见 [coverage.md](coverage.md)。

## 3. 调研依据与时效

- 一手岗位证据（21 条 A 级）：OpenAI 6（Agent Platform、Cloud Agents、Research Sandboxing、Agent Security、Agent Identity、Caching Infrastructure）、Anthropic 6（Environments Infrastructure、Product Sandboxing、Claude Managed Agents、Agent Runtime Platform EM、Safeguards Infrastructure、Multi-Agent Systems）、E2B 3（Infrastructure、Systems、Security）、Cognition 2（Infrastructure、Security）、GitLab 2（Trusted Agentic Development、Agent Foundations）、Decagon 1（Agent Platform）、Replit 1（Agent Platform）。
- 岗位通用核心：隔离沙箱/运行时与工作区、会话/事件/状态与持久恢复、队列/租约/fencing/配额/公平与多租户隔离、弹性容量/尾延迟/单位成本、身份委托/凭证代理/网络与工具/MCP 网关、威胁模型/供应链/隐私审计、控制面/对账/可移植性、Agent 原生 trace/SLO/发布/灾备/评估；具体公司的语言栈、年限、职级、地点、行业领域属于特定条件。
- 技术趋势：2024–2026 来源覆盖托管 Agent 运行时与自托管数据面、隔离引擎安全测量与机密容器、长时有状态会话/持久执行/快照迁移、身份委托与工具/MCP 供应链、多租户公平/缓存隔离/噪声邻居、Agent 可观测/审计/成本、任务级 SLO/错误预算、启动/预热/密度经济、平台评估/混沌/安全基准，以及自建/托管/多云端决策。
- 方法与限制详见 [research-log.md](research-log.md)；局限包括样本偏向美国头部模型厂商与 AI 原生/基础设施公司、独立 title 仍在形成、2026 预印本/产品文档迭代快且未经长期同行评议、未做外部专家盲审。

## 4. 知识复用与补齐

- 岗位页不复制知识正文：所有主题跳转唯一 `topic` 页；岗位页只回答“为什么学、学到什么程度、如何验收、如何组合”。
- 6 个综合问题剧本覆盖：新租户上平台与隔离等级、长会话崩溃/恢复与重复副作用、共享池噪声邻居/公平故障、身份委托/凭证泄露/出网越权、容量/成本与预热池/模型配额、平台升级/多云端/自建托管决策。
- 3 个新增单元（均在 `agents` 领域唯一归属主题下）：
  1. `agt.infra.runtime.managed-environments` — 托管执行环境：Agent/Environment/Session/Events 对象契约、控制面/数据面可用性、断连降级与缓冲、自托管集群容量、事件保留/重放与检查点、暂停恢复/备份/版本兼容；
  2. `agt.infra.scaling.fair-isolation` — 公平调度、隔离等级与噪声邻居：加权份额/上限/保留/借还、令牌桶/准入、slowdown、哈希碰撞、CoW/缓存泄露、隔离等级矩阵与隔离溢价；
  3. `agt.infra.deployment.control-plane` — 声明式对账、generation/conditions、幂等 finalizer、退避/队列积压、租约接管与 fencing、控制面/数据面边界、多云端三层可移植性与升级兼容。
- 3 个单元均达到理论内容标准（非空白字符 ≥9,356，均含 ≥5 公式环境、≥2 表格、≥1 代码块、≥2 内部链接、≥2 来源链接），通过 `agents` 199/199 单元审计与 0 issue 内容审计。

## 5. 验收证据

| 门禁 | 结果 |
| --- | --- |
| `npm run career:infra:check` / `node scripts/career-infra-report.mjs --strict --write` | errors 0 / warnings 0；40 能力、42 主题、203 单元、36 题、5 路线、10 前沿、144 依赖、路径覆盖 42/42 |
| `npm run career:check` | 四指南全部 0 errors / 0 warnings |
| `node scripts/theory-report.mjs --domain agents --strict --write-coverage` | 42/42 主题，199/199 单元，issues 0，总非空白字符 3,348,555 |
| `node scripts/agents-audit.mjs` | issues 0 / warnings 0；duplicates 0 |
| `validateKnowledge` | errors 0 / warnings 0；228 主题 / 1,011 单元 / 1,525 来源 |
| `node scripts/sync-design.mjs --check` | 通过 |
| `npm run check` | 135 files；0 errors；0 warnings；25 hints |
| `npm run build` | 成功；1,402 HTML 页；Pagefind 1,402 文件 |
| `npm test` | 54/54 通过 |
| `CHROMIUM_PATH=... npm run test:browser` | `browser checks passed`；桌面/320px、公式、收藏/进度、搜索、axe 0 violations |
| 机器报告 | `output/career-infra-report.json`；覆盖清单 `docs/careers/agent-infra-engineer/coverage.md` |
| 87 端口部署抽查 | `/careers/`、`/careers/agent-infra-engineer/` 及 10 章节、`/paths/agent-infra/`、3 个新增单元、`/catalog.json` 均 HTTP 200；`catalog.json` 含 11 个 `career.agent-infra*` 条目；不存在路径返回 404 |

逐项命令输出见 [qa-log.md](qa-log.md)。

## 6. 真实剩余缺口

1. **外部专家审阅缺失**：自动门禁验证结构、引用、理论内容标准与页面行为，不等价于外部平台/安全专家对能力权重、面试答案与新增单元论证的盲审；建议上线前组织 2–3 名资深 Infra/安全工程师逐题复核。
2. **样本与地域偏差**：21 条 A 级证据集中于美国头部模型厂商与 AI 原生/基础设施公司；缺中国/欧洲、传统行业甲方、中小企业与公共部门岗位，不能推算行业平均门槛、薪资或录取率。
3. **岗位命名与边界漂移**：“Agent Infra”独立 title 仍在形成，部分职责与 Agent Harness、AI Infra、SRE、安全、RL 环境重叠；指南以能力/交付物边界建模，实际投递需逐岗核对。
4. **2026 证据时效与可复现性**：部分 2025–2026 预印本/产品文档更新快、未经长期同行评议；隔离引擎安全比较、缓存审计、成本/溢价等数字为条件化教学算例，需组织内实测。
5. **课程/实验不在本次范围**：按任务要求未建设可运行实验、代码 demo 或可执行平台；读者的动手能力验证依赖现有站内实践/外部平台，指南只提供理论、分析、判断与验收标准。
6. **路径与学习阶段是两套结构**：职业指南为 7 个学习阶段（S0–S6），`agent-infra` 路径为 6 个核心阶段以符合路径校验（2–6）；两者主题集合一致（42/42），但阶段边界不同，页面不相互替代；维护者调整一侧时需同步映射说明。
7. **未做跨浏览器、公网托管与真实平台压测**：浏览器验收仅 Chromium 桌面与 320px 视口；已部署到容器 87 端口供内网访问，但未做公网托管、真实推理/沙箱集群压测或长时故障演练。

## 7. 后续维护

1. 每季度按 `infra-frontier.json` 的观察信号复核 RF1–RF10，并重新采样 5–10 条官方 ATS 岗位；新增/降级证据需同步 `research-log.md` 与 `sources` 页。
2. 每年复核 `infra-profile.json` 的趋势与 `infra-model.json` 的重要程度配比（当前必学 25 / 重点 12 / 进阶 2 / 选修 1），避免把厂商特定工具写成必学。
3. 修改 3 个新增单元或主题页时，保持 `agents` 理论报告 199/199、内容审计 0 issue、`validateKnowledge` 0/0 与页面测试同步；如新增单元需同步 `runtime.md`/`scaling.md`/`deployment.md` 的单元表、SVG 与阅读路线。
4. 修改 `agent-infra` 路径后运行 `node scripts/recompute-path-prereqs.mjs`，确保核心阶段 2–6、先修顺序、无重复、frontier 与 core 不冲突；再运行 `npm run career:infra:check` 与完整 `npm test`。
5. 新增/修改能力或面试题时，保持每题有结构化答案、要点、追问、陷阱与来源；D 类推导题须有公式、手算过程与边界条件。
6. 站点发布前重跑 `npm run check && npm run build && npm test` 与浏览器验收，记录到 `qa-log.md`；季度复核可优先补充真实平台数据与外部专家意见以关闭残余缺口 1、2、4。

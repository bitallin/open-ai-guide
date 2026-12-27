# 数学与 AI 基础理论研究员职业指南 · 最终报告

- 日期：2026-12-27
- 交付：`/careers/math-ai-foundations/` 11 章节页面、`/paths/foundations/` 路径升级、48 项能力模型、8 阶段学习体系、36 题面试体系、10 前沿专题、32 条 A 级证据、3 个新知识主题/12 个新单元/31 条新来源。
- 结论：**完整达标**，全部数据/理论/知识校验、构建、Node 测试与浏览器检查通过；无阻断性剩余缺口。

## 1. 覆盖清单

| 维度 | 结果 |
| --- | --- |
| 能力领域 | 8 个（数学语言与证明、统计学习理论、优化与学习动力学、深度学习理论/架构/尺度、概率建模与生成、因果/统计/科学方法、安全/对齐/形式化、研究工艺） |
| 能力模块 | 16 个 |
| 具体能力 | 48 项（`MAI-C01`–`MAI-C48`）：必学 26 / 重点 19 / 进阶 3 / 选修 0 |
| 知识主题 | 47 个去重主题（路径或先修闭包 47/47 覆盖；全部已发布） |
| 知识单元 | 220 个关联单元（全站 234 主题 / 1,076 单元） |
| 依赖图 | 97 条直接依赖（57 硬 / 40 软），无环、阶段前向 |
| 学习阶段 | 8 个（S0–S7），每阶段 5 类成果、≥2 门禁、常见失败 |
| 学习路线 | 5 条（数学/统计、CS/ML、工程/系统、对齐/安全/评估、跨学科转行），每条覆盖全部 8 阶段 |
| 起点诊断 | 15 题（A/B/C 各 5）+ 4 条路由规则 |
| 综合剧本 | 6 个（loss spike、双下降/grokking、ID→OOD、生成评估冲突、多智能体/RLHF 激励、形式化/AI4Math 审计），各含 decision 与反模式 |
| 面试体系 | 6 类 × 6 题 = 36 题；14 题含显式公式；6 道 D 类推导全部含公式与手算；每题含意图/答案/要点/追问/陷阱/主题/来源 |
| 技术演进 | 6 个阶段（E1–E6）、4 条并行主线、7 条阅读方法 |
| 研究前沿 | 10 个专题（6 mainstream / 4 pilot），每项含证据/影响/开放问题/信号/练习/能力/主题；6 步学习回路、5 条信息源 |
| 调研证据 | 32 条 A 级官方岗位原文（OpenAI 4、Anthropic 4、Google DeepMind 4、NVIDIA 4、Cohere 2、Thinking Machines 2、Salesforce 1、Amazon 2、上海人工智能实验室 5、ByteDance（字节跳动） 1、ByteDance Seed 3） |
| 岗位路径 | `foundations`：6 核心阶段 49 主题 + 2 进阶组 7 主题 + 3 前沿组 3 主题 + 16 面试重点；覆盖职业主题 47/47 |
| 知识补齐 | 新增 `fnd.math.game`（4 单元）、`fnd.math.proof`（4 单元）、`fnd.dl.dynamics`（4 单元），共 3 主题/12 单元/31 来源（1,704→1,735） |

## 2. 验收证据

| 验收项 | 证据 |
| --- | --- |
| 能力模型完整、可检查 | `mathai-model.json`：48 能力全部满足 ≥2 主题、目标、检验、失败、阶段、题号；评级单调且满足 must/focus/advanced 规则；`career:mathai:check` 0 errors/0 warnings |
| 不同背景有清晰入口与进阶 | `mathai-learning.json`：5 条路线、15 题诊断、4 条路由、8 阶段门禁；每条路线完整覆盖 S0–S7；浏览器验证阶段进度持久化 |
| 每项核心能力有知识/目标/检验 | `coverage.md`：48/48 有主题/目标/检验/题号/阶段；`validateCareer` 报告 `withTopics/withObjective/withCheck/withQuestion/withStage = 48` |
| 先修关系健全 | 97 边无环且不违反阶段顺序；`prerequisites` 页面展示领域图、闭包、跨领域边、能力依赖表与 6 类断层补救 |
| 与全站知识真实集成 | 47 主题全部来自全站唯一主题/单元页；`knowledge-report` 0 errors/0 warnings；`theory-report --domain foundations --strict` issues 0（37 主题/167 单元）；`/paths/foundations/`、`/storylines/foundations/{math,ml,dl}/`、catalog、搜索默认推荐、hub 16 卡互链 |
| 面试体系深度 | 6 类 36 题，14 题 display 公式、6 道手算推导；答案/追问/陷阱/来源结构化；36 题全部被能力引用；页面 `.katex-error` 0、`.katex-display` 14 |
| 最新行业/前沿 | 32 条 2026-12 官方岗位快照（OpenAI/Anthropic/DeepMind/NVIDIA/Cohere/Thinking Machines/Salesforce/Amazon/上海 AI Lab/字节）；10 个 2025–2026 前沿专题绑定 ≥2 来源/开放问题/信号；31 条新增来源覆盖 2024–2026 工作 |
| 全站构建与测试 | `npm run check` 0 errors/0 warnings；`npm run build` 1,605 页；`npm test` 150/150 pass；浏览器测试 `browser checks passed`（桌面+320px、axe、搜索、收藏、进度、公式、无溢出）；所有内部链接/fragment 通过 |
| 明确范围排除 | 未建设工程实战、运行代码或 Demo；练习以推导/证明/反例/审计/判别实验/决策备忘录为主 |
| 记录与维护 | `PLAN.md`、`tasks.json`（T01–T12 done）、`research-log.md`、`gap-audit.md`、`coverage.md`、`qa-log.md`、本报告、`README.md`、设计文档 33、design 18/10、README 文档表均已同步 |

## 3. 剩余缺口与限制

1. **招聘样本偏差**：32 条证据为 2026-12 官方岗位快照，偏美国/中国领先实验室与大模型团队；未覆盖高校教职、监管/政策机构、非英语岗位、薪酬/录用率统计；部分岗位偏算法/对齐/评估/工程而不是纯理论。指南已在 `research-log.md` 明确边界，季度需复核 URL/岗位状态与团队条件。
2. **课程覆盖**：未把各高校课程大纲逐门落成独立知识单元；`frontier.json` 的 sourceTracks 列出权威课程方向，主知识体系以经典/同行评议论文、教材与官方文档为主；后续可补充具体 syllabus 与讲次。
3. **前沿快速变化**：有限宽度特征学习严格理论、多智能体 LLM 机制设计/对齐、AI4Math 自动形式化忠实性/评审制度、评估心理测量等 2025–2026 工作仍演变；当前以 10 个前沿专题与已有主题页“前沿”小节跟踪，未全部升级为稳定主题/单元。
4. **未执行 87 端口部署抽查**：任务未明确要求部署；已完成本地生产构建与 `astro preview` 浏览器验收，上线需沿用现有发布流程。
5. **无工程实现/Demo**：按任务范围排除，因此不提供可运行训练器、证明器桥接或评估平台代码；所有能力验收以理论推导、审计、实验/评估设计与决策文档为主。

## 4. 维护规则

- 修改 `mathai-*` 数据后运行 `npm run career:mathai:report`（重写 coverage）与 `npm run career:mathai:check`；确认 `tests/career-mathai.test.mjs` 通过。
- 修改知识主题/单元后运行 `node scripts/theory-report.mjs --domain foundations --strict --write-coverage`、`node scripts/knowledge-report.mjs`、`npm run docs:sync`，并同步更新 `docs/careers/math-ai-foundations/{gap-audit,qa-log,final-report}.md` 中计数。
- 面试题新增 `formula` 时需重建并确认 `.katex-error=0`、`.katex-display` 数与测试一致；避免在普通 Python 字符串中直接写 LaTeX 转义（使用 raw string）。
- 每季度复核 32 条招聘证据、10 个前沿专题与 31 条新增来源（尤其预印本），区分定理/同行评议/预印本/技术报告/招聘快照，不把公司特定条件写成行业门槛。

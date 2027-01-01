# Open AI Guide · LLM 与 Agent 知识手册

面向大学生、研究生、算法工程师与 Agent 工程师的系统性 LLM & Agent 理论知识手册。项目用统一的知识 ID 组织**知识地图、技术演进、先修依赖与岗位学习路径**，并保留可离线复跑的工程实践样板。独立社区项目，与模型厂商无隶属关系。

**当前阶段：岗位指南（Guide）系统建设。** 已完成统一的在线技术书阅读系统，以及 Agent Harness 工程师（10 篇 / 27 章 / 73 页）、Agent 应用工程师（10 篇 / 30 章 / 69 页）、Agent Infra 工程师（10 篇 / 23 章 / 80 页）、大模型预训练工程师（10 篇 / 22 章 / 86 页）、大模型数据工程师（10 篇 / 23 章 / 89 页）、大模型后训练工程师（10 篇 / 22 章 / 80 页）、强化学习工程师（10 篇 / 24 章 / 92 页）、大模型算法研究员（10 篇 / 21 章 / 92 页）、多模态算法工程师（10 篇 / 25 章 / 98 页）、AI Infra 工程师（10 篇 / 26 章 / 101 页）、推理优化工程师（10 篇 / 26 章 / 83 页）、RAG 与搜索算法工程师（10 篇 / 28 章 / 94 页）、AI 评估与安全工程师（10 篇 / 24 章 / 100 页）、对齐与可解释性研究员（10 篇 / 28 章 / 100 页）与具身智能算法工程师（10 篇 / 30 章 / 100 页）十五本从入门到专家的完整技术书，均含综合挑战与练习；其余岗位先提供统一落地页与既有参考手册，正文按同一规范逐步建设。知识地图、原子知识、技术演进、面试题库与研究资料保留为独立资产。

| 入口 | 内容 |
| --- | --- |
| [岗位指南](src/pages/guides/index.astro) | 全站核心入口：16 个岗位的统一在线技术书，支持岗位 → 篇 → 章 → 页、左侧目录、页内目录、阅读进度、继续学习、收藏与原子知识关联；Agent Harness 工程师（10 篇 / 27 章 / 73 页）、Agent 应用工程师（10 篇 / 30 章 / 69 页）、Agent Infra 工程师（10 篇 / 23 章 / 80 页）、大模型预训练工程师（10 篇 / 22 章 / 86 页）、大模型数据工程师（10 篇 / 23 章 / 89 页）、大模型后训练工程师（10 篇 / 22 章 / 80 页）、强化学习工程师（10 篇 / 24 章 / 92 页）、大模型算法研究员（10 篇 / 21 章 / 92 页）、多模态算法工程师（10 篇 / 25 章 / 98 页）、AI Infra 工程师（10 篇 / 26 章 / 101 页）、推理优化工程师（10 篇 / 26 章 / 83 页）、RAG 与搜索算法工程师（10 篇 / 28 章 / 94 页）、AI 评估与安全工程师（10 篇 / 24 章 / 100 页）、对齐与可解释性研究员（10 篇 / 28 章 / 100 页）与具身智能算法工程师（10 篇 / 30 章 / 100 页）完整技术书已上线，其余岗位提供参考版落地页 |
| [知识地图](src/pages/learn/index.astro) | 六个领域 → 25 个方向 → 234 个知识主题 → 1,076 个知识单元，含先修、关联、来源与建设状态 |
| [技术演进](src/data/knowledge/storylines.json) | 每个方向一条九阶段演进主线：背景、理论、早期方法、瓶颈、突破、分化、主流、前沿与开放问题，保留并行路线 |
| [岗位路径参考](src/data/knowledge/paths.json) | 17 条岗位学习路径：先修闭包、阶段必学与掌握标准、进阶、前沿、面试重点与分级标准，作为岗位指南的参考附录保留 |
| [岗位参考手册](src/pages/careers/) | 原职业指南页面保留为能力模型、知识树、演进、先修图、多条路线、能力矩阵、36 道面试题、研究前沿与调研证据；`/careers/` 已重定向到 `/guides/` |
| [研究资料](src/data/knowledge/sources.json) | 1,735 条可追溯的课程、原始论文、综述、教材、技术报告、官方文档、法条与治理标准 |
| [工程实践](src/content/docs/practice/) | 从零训练小型 GPT、构建可恢复 Agent 两套 CPU 离线实验 |

站点构建后从 `/guides/`、`/learn/`、`/storylines/`、`/paths/`、`/resources/`、`/practice/`、`/coverage/` 进入。覆盖与缺口报告见 [coverage](src/pages/coverage.astro) 页面与 [docs/engineering/phase-4.md](docs/engineering/phase-4.md)。

## 本地预览

使用 Node.js 24、npm 与 Python 3。站点打包只用 Python 标准库，无需安装训练环境。

```bash
npm ci
npm run build
npm run preview
```

日常编辑使用 `npm run dev`。按 `Ctrl K`、`⌘ K` 或 `/` 搜索；开发模式仅提供目录与别名检索。收藏和阶段进度保存在本机，支持 JSON 迁移。

- [站点维护指南与内容契约](CONTRIBUTING.md)
- [知识体系数据模型与架构](docs/design/10-knowledge-system.md)
- [知识覆盖与验收报告](docs/engineering/phase-4.md)
- [工程实践实验说明](labs/README.md)

## 设计与工程文档

| 文档 | 要回答的问题 |
| --- | --- |
| [01 产品与调研](docs/design/01-research.md) | 现有课程已经解决了什么？本站优先填补哪一段空白？ |
| [02 招聘证据](docs/design/02-jobs.md) | 哪些是招聘原名？哪些是从职责中拆出的能力？ |
| [03 知识地图与目录（历史）](docs/design/03-map.md) | 旧版五领域目录；已被 10 号文档替代 |
| [04 能力矩阵与路线（历史）](docs/design/04-routes.md) | 旧版四条路线；已被 17 条岗位路径替代 |
| [05 项目与样板](docs/design/05-labs.md) | 小模型训练和可恢复 Agent 如何验收？ |
| [06 面试与求职](docs/design/06-career.md) | 怎样从实验记录走到面试追问与真实简历？ |
| [07 内容模型与编辑标准](docs/design/07-content.md) | 如何维护依赖、证据、版本和跨栏目引用？ |
| [08 站点与技术决策](docs/design/08-platform.md) | 为什么选择 Starlight？中文搜索不达标怎么办？ |
| [09 执行计划与状态](docs/design/09-delivery.md) | 怎样验收、扩展、更新和交接？ |
| [10 知识体系重构](docs/design/10-knowledge-system.md) | 统一知识树、演进主线、先修图、岗位路径与站点集成 |
| [11 理论正文建设标准](docs/design/11-theory-content-standard.md) | 未来主题正文必须覆盖的 12 个部分、证据分级与审校流程 |
| [18 岗位职业指南](docs/design/18-career-guide.md) | 预训练职业指南的数据模型、页面结构、能力模型与验收方式 |
| [19 Agent 应用职业指南](docs/design/19-agent-app-career-guide.md) | Agent 应用工程师指南的数据模型、页面结构、能力模型与验收方式 |
| [20 Agent Harness 职业指南](docs/design/20-agent-harness-career-guide.md) | Agent Harness 工程师指南的数据模型、页面结构、能力模型与验收方式 |
| [21 Agent Infra 职业指南](docs/design/21-agent-infra-career-guide.md) | Agent Infra 工程师指南的数据模型、页面结构、能力模型与验收方式 |
| [22 大模型数据工程师职业指南](docs/design/22-data-engineer-career-guide.md) | 大模型数据工程师指南的数据模型、页面结构、能力模型、知识缺口补齐与验收方式 |
| [23 大模型后训练工程师职业指南](docs/design/23-posttrain-career-guide.md) | 大模型后训练工程师指南的数据模型、页面结构、能力模型、知识缺口补齐与验收方式 |
| [24 强化学习工程师职业指南](docs/design/24-rl-career-guide.md) | 强化学习工程师指南的数据模型、页面结构、能力模型、知识缺口补齐与验收方式 |
| [25 大模型算法研究员职业指南](docs/design/25-researcher-career-guide.md) | 大模型算法研究员指南的数据模型、页面结构、能力模型、知识缺口补齐与验收方式 |
| [26 多模态算法工程师职业指南](docs/design/26-multimodal-career-guide.md) | 多模态算法工程师指南的数据模型、页面结构、能力模型、知识缺口补齐与验收方式 |
| [27 AI Infra 工程师职业指南](docs/design/27-ai-infra-career-guide.md) | AI Infra 工程师指南的数据模型、页面结构、能力模型、知识缺口补齐与验收方式 |
| [28 推理优化工程师职业指南](docs/design/28-inference-career-guide.md) | 推理优化工程师指南的数据模型、页面结构、能力模型、知识缺口补齐与验收方式 |
| [29 RAG 与搜索算法工程师职业指南](docs/design/29-rag-search-career-guide.md) | RAG 与搜索算法工程师指南的数据模型、页面结构、能力模型、知识缺口补齐与验收方式 |
| [30 AI 评估与安全工程师职业指南](docs/design/30-eval-safety-career-guide.md) | AI 评估与安全工程师指南的数据模型、页面结构、能力模型、知识缺口补齐与验收方式 |
| [31 对齐与可解释性研究员职业指南](docs/design/31-alignment-researcher-career-guide.md) | 对齐与可解释性研究员指南的数据模型、页面结构、能力模型、知识缺口补齐与验收方式 |
| [32 具身智能算法工程师职业指南](docs/design/32-embodied-ai-engineer-career-guide.md) | 具身智能算法工程师指南的数据模型、页面结构、能力模型、知识缺口补齐与验收方式 |
| [33 数学与 AI 基础理论研究员职业指南](docs/design/33-math-ai-foundations-career-guide.md) | 数学与 AI 基础理论研究员指南的数据模型、页面结构、能力模型、知识缺口补齐与验收方式 |
| [大模型算法研究员职业指南验收报告](docs/careers/researcher/final-report.md) | 覆盖清单、验收证据、真实缺口、后续维护与维护规则 |
| [多模态算法工程师职业指南验收报告](docs/careers/multimodal-engineer/final-report.md) | 覆盖清单、验收证据、真实缺口、后续维护与维护规则 |
| [AI Infra 工程师职业指南验收报告](docs/careers/ai-infra-engineer/final-report.md) | 覆盖清单、验收证据、真实缺口、后续维护与维护规则 |
| [推理优化工程师职业指南验收报告](docs/careers/inference-engineer/final-report.md) | 覆盖清单、验收证据、真实缺口、后续维护与维护规则 |
| [RAG 与搜索算法工程师职业指南验收报告](docs/careers/rag-search-engineer/final-report.md) | 覆盖清单、验收证据、真实缺口、后续维护与维护规则 |
| [AI 评估与安全工程师职业指南验收报告](docs/careers/eval-safety-engineer/final-report.md) | 覆盖清单、验收证据、真实缺口、后续维护与维护规则 |
| [对齐与可解释性研究员职业指南验收报告](docs/careers/alignment-researcher/final-report.md) | 覆盖清单、验收证据、真实缺口、后续维护与维护规则 |
| [对齐与可解释性研究员岗位指南课程设计与执行计划](docs/careers/alignment-researcher/guide-plan.md) | 逆向教学设计、10 篇 28 章 100 页课程地图、逐页清单与验收约定 |
| [对齐与可解释性研究员岗位指南创作简报](docs/careers/alignment-researcher/guide-brief.md) | Kestrel/Project Lantern 贯穿案例、统一数字、术语与来源约定 |
| [对齐与可解释性研究员岗位指南验收报告](docs/careers/alignment-researcher/guide-final-report.md) | 全书规模、覆盖与质量证据、四视角审校、残余缺口与维护规则 |
| [对齐与可解释性研究员岗位指南覆盖报告](docs/careers/alignment-researcher/guide-coverage.md) | 100 页逐页统计、57 能力 / 45 主题 / 36 面试题 / 10 前沿覆盖 |
| [具身智能算法工程师职业指南验收报告](docs/careers/embodied-ai-engineer/final-report.md) | 覆盖清单、验收证据、真实缺口、后续维护与维护规则 |
| [具身智能算法工程师岗位指南课程设计与执行计划](docs/careers/embodied-ai-engineer/guide-plan.md) | 逆向教学设计、10 篇 30 章 100 页课程地图、逐页清单与验收约定 |
| [具身智能算法工程师岗位指南创作简报](docs/careers/embodied-ai-engineer/guide-brief.md) | Tern-1/Project Harbor 贯穿案例、统一数字、术语与来源约定 |
| [具身智能算法工程师岗位指南验收报告](docs/careers/embodied-ai-engineer/guide-final-report.md) | 全书规模、覆盖与质量证据、四视角审校、残余缺口与维护规则 |
| [具身智能算法工程师岗位指南覆盖报告](docs/careers/embodied-ai-engineer/guide-coverage.md) | 100 页逐页统计、53 能力 / 47 主题 / 36 面试题 / 10 前沿覆盖 |
| [数学与 AI 基础理论研究员职业指南验收报告](docs/careers/math-ai-foundations/final-report.md) | 覆盖清单、验收证据、真实缺口、后续维护与维护规则 |
| [强化学习工程师职业指南验收报告](docs/careers/rl-engineer/final-report.md) | 覆盖清单、验收证据、真实缺口、后续维护与维护规则 |
| [大模型后训练工程师职业指南验收报告](docs/careers/posttrain-engineer/final-report.md) | 覆盖清单、验收证据、真实缺口、后续维护与 87 端口部署 |
| [大模型数据工程师职业指南验收报告](docs/careers/data-engineer/final-report.md) | 覆盖清单、验收证据、真实缺口、后续维护与 87 端口部署 |
| [Agent Infra 职业指南验收报告](docs/careers/agent-infra-engineer/final-report.md) | 覆盖清单、验收证据、真实缺口与后续维护 |
| [Agent Harness 职业指南验收报告](docs/careers/agent-harness-engineer/final-report.md) | 覆盖清单、验收证据、真实缺口与后续维护 |
| [Agent Harness 岗位指南课程设计与执行计划](docs/careers/agent-harness-engineer/guide-plan.md) | 逆向教学设计、10 篇 73 页课程地图、逐页要点与验收约定 |
| [Agent Harness 岗位指南验收报告](docs/careers/agent-harness-engineer/guide-final-report.md) | 全书规模、覆盖与质量证据、四个视角审校结果、残余缺口与维护规则 |
| [Agent 应用岗位指南课程设计与执行计划](docs/careers/agent-app-engineer/guide-plan.md) | 逆向教学设计、10 篇 30 章 69 页课程地图、贯穿案例与验收约定 |
| [Agent 应用岗位指南验收报告](docs/careers/agent-app-engineer/guide-final-report.md) | 全书规模、覆盖与质量证据、四个视角审校结果、残余缺口与维护规则 |
| [Agent Infra 岗位指南课程设计与执行计划](docs/careers/agent-infra-engineer/guide-plan.md) | 逆向教学设计、10 篇 23 章 80 页课程地图、贯穿案例与验收约定 |
| [Agent Infra 岗位指南验收报告](docs/careers/agent-infra-engineer/guide-final-report.md) | 全书规模、覆盖与质量证据、四个视角审校结果、残余缺口与维护规则 |
| [Agent 应用职业指南验收报告](docs/careers/agent-app-engineer/final-report.md) | 覆盖清单、验收证据、真实缺口、后续维护与 87 端口部署 |
| [预训练岗位指南验收报告](docs/careers/pretraining-engineer/final-report.md) | 覆盖清单、验收证据、真实缺口与后续维护 |
| [大模型预训练岗位指南课程设计与执行计划](docs/careers/pretraining-engineer/guide-plan.md) | 逆向教学设计、10 篇 22 章 86 页课程地图、贯穿案例与验收约定 |
| [大模型预训练岗位指南验收报告](docs/careers/pretraining-engineer/guide-final-report.md) | 全书规模、覆盖与质量证据、四个视角审校结果、残余缺口与维护规则 |
| [大模型数据岗位指南课程设计与执行计划](docs/careers/data-engineer/guide-plan.md) | 逆向教学设计、10 篇 23 章 89 页课程地图、贯穿案例与验收约定 |
| [大模型数据岗位指南验收报告](docs/careers/data-engineer/guide-final-report.md) | 全书规模、覆盖与质量证据、四个视角审校结果、残余缺口与维护规则 |
| [大模型数据岗位指南覆盖报告](docs/careers/data-engineer/guide-coverage.md) | 89 页逐页统计、41 项能力 / 46 主题 / 36 面试题 / 10 前沿覆盖（脚本生成） |
| [大模型后训练岗位指南课程设计与执行计划](docs/careers/posttrain-engineer/guide-plan.md) | 逆向教学设计、10 篇 22 章 80 页课程地图、贯穿案例与验收约定 |
| [大模型后训练岗位指南验收报告](docs/careers/posttrain-engineer/guide-final-report.md) | 全书规模、覆盖与质量证据、四个视角审校结果、残余缺口与维护规则 |
| [大模型后训练岗位指南覆盖报告](docs/careers/posttrain-engineer/guide-coverage.md) | 80 页逐页统计、49 项能力 / 82 主题 / 36 面试题 / 10 前沿覆盖（脚本生成） |
| [强化学习岗位指南课程设计与执行计划](docs/careers/rl-engineer/guide-plan.md) | 逆向教学设计、10 篇 24 章 92 页课程地图、贯穿案例与验收约定 |
| [强化学习岗位指南验收报告](docs/careers/rl-engineer/guide-final-report.md) | 全书规模、覆盖与质量证据、四个视角审校结果、残余缺口与维护规则 |
| [强化学习岗位指南覆盖报告](docs/careers/rl-engineer/guide-coverage.md) | 92 页逐页统计、54 项能力 / 89 主题 / 36 面试题 / 10 前沿覆盖（脚本生成） |
| [大模型算法研究员岗位指南课程设计与执行计划](docs/careers/researcher/guide-plan.md) | 逆向教学设计、10 篇 21 章 92 页课程地图、贯穿案例与验收约定 |
| [大模型算法研究员岗位指南验收报告](docs/careers/researcher/guide-final-report.md) | 全书规模、覆盖与质量证据、四个视角审校结果、残余缺口与维护规则 |
| [大模型算法研究员岗位指南覆盖报告](docs/careers/researcher/guide-coverage.md) | 92 页逐页统计、57 项能力 / 110 主题 / 36 面试题 / 10 前沿覆盖（脚本生成） |
| [多模态算法工程师岗位指南课程设计与执行计划](docs/careers/multimodal-engineer/guide-plan.md) | 逆向教学设计、10 篇 25 章 98 页课程地图、贯穿案例与验收约定 |
| [多模态算法工程师岗位指南验收报告](docs/careers/multimodal-engineer/guide-final-report.md) | 全书规模、覆盖与质量证据、四个视角审校结果、残余缺口与维护规则 |
| [多模态算法工程师岗位指南覆盖报告](docs/careers/multimodal-engineer/guide-coverage.md) | 98 页逐页统计、57 项能力 / 100 主题 / 36 面试题 / 10 前沿覆盖（脚本生成） |
| [AI Infra 工程师岗位指南课程设计与执行计划](docs/careers/ai-infra-engineer/guide-plan.md) | 逆向教学设计、10 篇 26 章 101 页课程地图、贯穿案例与验收约定 |
| [AI Infra 工程师岗位指南验收报告](docs/careers/ai-infra-engineer/guide-final-report.md) | 全书规模、覆盖与质量证据、四个视角审校结果、残余缺口与维护规则 |
| [AI Infra 工程师岗位指南覆盖报告](docs/careers/ai-infra-engineer/guide-coverage.md) | 101 页逐页统计、55 项能力 / 52 主题 / 36 面试题 / 10 前沿覆盖（脚本生成） |
| [推理优化工程师岗位指南课程设计与执行计划](docs/careers/inference-engineer/guide-plan.md) | 逆向教学设计、10 篇 26 章 83 页课程地图、贯穿案例与验收约定 |
| [推理优化工程师岗位指南验收报告](docs/careers/inference-engineer/guide-final-report.md) | 全书规模、覆盖与质量证据、四个视角审校结果、残余缺口与维护规则 |
| [推理优化工程师岗位指南覆盖报告](docs/careers/inference-engineer/guide-coverage.md) | 83 页逐页统计、55 项能力 / 43 主题 / 36 面试题 / 10 前沿覆盖（脚本生成） |
| [RAG 与搜索算法工程师岗位指南课程设计与执行计划](docs/careers/rag-search-engineer/guide-plan.md) | 逆向教学设计、10 篇 28 章 94 页课程地图、Cairn 贯穿案例与验收约定 |
| [RAG 与搜索算法工程师岗位指南创作简报](docs/careers/rag-search-engineer/guide-brief.md) | 统一表达约定、贯穿案例与一致数字、来源与术语表 |
| [RAG 与搜索算法工程师岗位指南验收报告](docs/careers/rag-search-engineer/guide-final-report.md) | 全书规模、覆盖与质量证据、四个视角审校结果、残余缺口与维护规则 |
| [RAG 与搜索算法工程师岗位指南覆盖报告](docs/careers/rag-search-engineer/guide-coverage.md) | 94 页逐页统计、55 项能力 / 61 主题 / 36 面试题 / 10 前沿覆盖（脚本生成） |
| [AI 评估与安全工程师岗位指南课程设计与执行计划](docs/careers/eval-safety-engineer/guide-plan.md) | 逆向教学设计、10 篇 24 章 100 页课程地图、Halcyon AI / Aegis 贯穿案例与验收约定 |
| [AI 评估与安全工程师岗位指南创作简报](docs/careers/eval-safety-engineer/guide-brief.md) | 统一表达约定、贯穿案例与一致数字、来源与术语表 |
| [AI 评估与安全工程师岗位指南验收报告](docs/careers/eval-safety-engineer/guide-final-report.md) | 全书规模、覆盖与质量证据、四个视角审校结果、残余缺口与维护规则 |
| [AI 评估与安全工程师岗位指南覆盖报告](docs/careers/eval-safety-engineer/guide-coverage.md) | 100 页逐页统计、55 项能力 / 64 主题 / 36 面试题 / 10 前沿覆盖（脚本生成） |
| [第四阶段验收报告](docs/engineering/phase-4.md) | 知识覆盖统计、资料核验、站点验证、缺口与下一步建议 |

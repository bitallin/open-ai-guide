# Agent Infra 工程师职业指南 · 执行入口

状态：**参考手册与岗位指南均已完成**（参考手册 2026-12-26；岗位指南 10 篇 / 23 章 / 80 页，2026-12-29）· 范围：岗位能力建模、学习路径、面试体系、研究前沿、知识缺口补齐、站点集成与完整在线技术书。

## 目标

把站内「Agent Infra 工程师」从一条只覆盖少量主题的岗位路径升级为完整职业指南：岗位全景、能力模型、知识树、技术演进、先修图、多基础学习路线、能力矩阵、学习成果、36 题面试体系与研究前沿；所有知识复用全站唯一主题，缺失深度回补到所属知识单元。

## 文档地图

| 文件 | 用途 |
| --- | --- |
| [PLAN.md](PLAN.md) | 执行计划、范围、完成清单与验收门禁 |
| [tasks.json](tasks.json) | 持久化任务清单与验收状态 |
| [research-log.md](research-log.md) | 21 条 A 级岗位证据、行业通用 vs 特定条件、技术趋势、课程基线与调研限制 |
| [gap-audit.md](gap-audit.md) | 40 项能力 × 42 个知识主题覆盖审计；3 个新增知识单元与路径升级记录 |
| [coverage.md](coverage.md) | 自动生成的逐能力、逐主题覆盖清单 |
| [qa-log.md](qa-log.md) | 数据、理论审计、构建、链接、渲染、无障碍与浏览器验收记录 |
| [final-report.md](final-report.md) | 最终提交：成果、验收证据、残余缺口与维护建议 |
| [guide-plan.md](guide-plan.md) | 岗位指南课程设计：逆向教学设计、10 篇 23 章 80 页课程地图、贯穿案例与验收约定 |
| [guide-progress.md](guide-progress.md) | 岗位指南写作进度、术语一致性与跨阶段约定 |
| [guide-coverage.md](guide-coverage.md) | 岗位指南自动生成的逐页质量与覆盖报告 |
| [guide-final-report.md](guide-final-report.md) | 岗位指南最终报告：规模、覆盖与质量证据、四视角审校、残余缺口与维护规则 |
| [设计文档 21](../../design/21-agent-infra-career-guide.md) | 数据模型、页面结构、校验与设计取舍 |
| [机器报告 ../../output/career-infra-report.json](../../../output/career-infra-report.json) | 校验脚本生成的覆盖与统计 JSON |

## 站点入口

- `/careers/`：岗位参考手册入口（含预训练、Agent 应用、Agent Harness 与 Agent Infra 等参考指南）
- `/guides/agent-infra-engineer/`：Agent Infra 工程师岗位指南（完整技术书，10 篇 / 23 章 / 80 页）
- `/careers/agent-infra-engineer/`：岗位全景
- `/careers/agent-infra-engineer/{competency,knowledge-tree,evolution,prerequisites,roadmap,matrix,outcomes,interview,frontier,sources}/`：十个专题章节
- `/paths/agent-infra/`：升级后的岗位路径卡（6 个核心阶段 / 16 道面试重点 / 进阶与前沿主题，覆盖职业指南全部 42 个主题）
- `/learn/`、`/storylines/`：唯一知识正文与演进主线
- `/learn/agents/infra/runtime/managed-environments/`、`/learn/agents/infra/scaling/fair-isolation/`、`/learn/agents/infra/deployment/control-plane/`：本次补齐的 3 个知识单元

## 验证命令

```bash
npm run career:infra:check            # Agent Infra 职业指南结构、引用与路径覆盖严格校验
node scripts/career-infra-report.mjs --strict --write
node scripts/career-infra-coverage.mjs
node scripts/theory-report.mjs --domain agents --strict --write-coverage
node scripts/agents-audit.mjs
npm run docs:sync -- --check
npm run check
npm run build
npm test
CHROMIUM_PATH=/path/to/chromium npm run test:browser
```

## 维护规则

1. 新增/修改能力必须同步主题映射、目标、检验、阶段与面试题；`npm run career:infra:check` 通过后才可提交。
2. 知识正文只改唯一归属主题/单元页，指南与 `paths.json` 只做引用；新增前沿需补 2024+ 来源、开放问题与观察信号。
3. 面试题答案须含机制/数量级/边界，不以单点结论替代推理；引用来源必须存在于 `sources.json`。
4. `agent-infra` 路径当前为 6 个核心阶段（校验允许 2–6），并含 3 个进阶组、2 个前沿组与 16 道面试重点；改动需重跑 `node scripts/recompute-path-prereqs.mjs` 与 `validateKnowledge`。
5. 新单元均满足理论内容标准（≥6,000 非空白字符、≥1,200 汉字、≥5 公式环境、≥2 表格、≥1 代码块、≥2 内部知识链接、≥2 来源链接）；`agents` 领域当前 42 主题 / 199 单元。
6. 每季度按 `infra-frontier.json` 的观察信号复核 RF1–RF10，并重新采样招聘证据（当前样本 21 条，2026-12-26 核验）。

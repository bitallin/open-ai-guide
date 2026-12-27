# AI 评估与安全工程师职业指南 · 执行入口

状态：**已完成并通过全部自动验收**（2026-12-27，证据见 [qa-log.md](qa-log.md) 与 [final-report.md](final-report.md)）· 范围：岗位能力建模、学习路径、面试体系、研究前沿、知识缺口补齐与站点集成。

## 目标

把站内「AI 评估与安全工程师」从一条 4 阶段 / 26 核心主题的岗位路径升级为完整职业指南：岗位全景、能力模型、知识树、技术演进、先修图、不同基础学习路线、能力矩阵、学习成果、36 题面试体系与研究前沿；所有知识复用全站唯一主题，缺失深度回补到所属知识单元。

## 文档地图

| 文件 | 用途 |
| --- | --- |
| [PLAN.md](PLAN.md) | 执行计划、范围、完成清单与验收门禁 |
| [tasks.json](tasks.json) | 持久化任务清单与验收状态（T01–T12） |
| [research-log.md](research-log.md) | 30 条 A 级岗位证据、行业通用 vs 特定条件、趋势与来源/调研限制 |
| [gap-audit.md](gap-audit.md) | 55 项能力 × 64 个知识主题覆盖审计、6 个新增知识单元与路径升级记录 |
| [coverage.md](coverage.md) | 自动生成的逐能力、逐主题覆盖清单 |
| [qa-log.md](qa-log.md) | 数据、理论审计、构建、链接、渲染、无障碍与浏览器验收记录 |
| [final-report.md](final-report.md) | 最终提交：成果、验收证据、残余缺口与维护建议 |
| [设计文档 30](../../design/30-eval-safety-career-guide.md) | 数据模型、页面结构、校验与设计取舍 |
| [机器报告 ../../../output/career-evalsafety-report.json](../../../output/career-evalsafety-report.json) | 校验脚本生成的覆盖与统计 JSON（本地生成产物） |
| [调研原始岗位数据 ../../../output/research/eval-safety-jobs-selected.json](../../../output/research/eval-safety-jobs-selected.json) | 30 条官方岗位抓取元数据（本地生成产物，`output/` 不入库） |

## 站点入口

- `/careers/`：岗位职业指南入口（十三份指南：预训练、Agent 应用、Agent Harness、Agent Infra、大模型数据工程、大模型后训练工程、强化学习工程、大模型算法研究、多模态算法工程、AI Infra、推理优化、RAG 与搜索算法、AI 评估与安全）
- `/careers/eval-safety-engineer/`：岗位全景
- `/careers/eval-safety-engineer/{competency,knowledge-tree,evolution,prerequisites,roadmap,matrix,outcomes,interview,frontier,sources}/`：十个专题章节
- `/paths/eval-safety/`：升级后的岗位路径卡（6 个核心阶段 / 2 个进阶组 / 1 个前沿组 / 16 道面试重点，覆盖职业指南全部 64 个主题）
- `/learn/`、`/storylines/`：唯一知识正文与演进主线
- `/learn/eval/eval/theory/psychometrics/`、`.../judge/aggregation/`、`.../dynamic/continuous/`、`.../safety/agentic/`、`/learn/eval/safe/defense/case/`、`.../safe/agent/cua/`：本次补齐的 6 个知识单元

## 验证命令

```bash
npm run career:evalsafety:check
node scripts/career-evalsafety-report.mjs --strict --write
node scripts/career-evalsafety-coverage.mjs
node scripts/theory-report.mjs --domain eval --strict --write-coverage
node scripts/eval-audit.mjs --write
npm run docs:sync -- --check
npm run check
npm run build
npm test
CHROMIUM_PATH=/path/to/chromium npm run test:browser
```

## 维护规则

1. 新增/修改能力必须同步主题映射、目标、检验、阶段与面试题；`npm run career:evalsafety:check` 通过后才可提交。
2. 主题正文只在唯一归属的知识主题/单元维护；岗位页只改“为什么学、顺序、深度、如何验收、如何组合”。
3. 修改 `eval-safety` 路径后重跑 `node scripts/recompute-path-prereqs.mjs`，并确认 6 个核心阶段、无重复主题、先修顺序与进阶/前沿分组约束。
4. 新增单元需同步主题页单元表/阅读路线/清单、`domains/eval.json`、来源引用与 `docs/eval-theory/coverage.md`，并重跑 eval theory/audit。
5. 更新证据或趋势时同步 `research-log.md`、`sources` 页面与 `eval-safety-profile.json`/`eval-safety-frontier.json`，并复核 12 道公式题、6 道推导手算与行内公式渲染。
6. 共享主题新增单元会改变其他指南的单元总数断言；同步 `npm test` 中受影响指南的 `r.stats.units` 期望值（当前 agent 414、aiinfra 244、data 215、harness 297、infra 207、multimodal 457、posttrain 379、rag 284、researcher 501、rl 420），并保持 `/careers/` hub 角色卡数量与 `tests/browser.mjs` 一致（当前 13）。

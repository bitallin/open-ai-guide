# 推理优化工程师职业指南 · 执行入口

状态：**已完成并通过全部自动验收**（2026-12-26，证据见 [qa-log.md](qa-log.md) 与 [final-report.md](final-report.md)）· 范围：岗位能力建模、学习路径、面试体系、研究前沿、知识缺口补齐与站点集成。

> 岗位指南（完整在线技术书）：`/guides/inference-engineer/`，10 篇 / 26 章 / 83 页。课程设计与执行见 [guide-plan.md](guide-plan.md)，写作简报见 [guide-brief.md](guide-brief.md)，进度见 [guide-progress.md](guide-progress.md)，覆盖报告见 [guide-coverage.md](guide-coverage.md)，验收见 [guide-final-report.md](guide-final-report.md)。

## 目标

把站内「推理优化工程师」（Inference Optimization Engineer）从一条 4 阶段 / 23 核心主题的岗位路径升级为完整职业指南：岗位全景、能力模型、知识树、技术演进、先修图、不同基础学习路线、能力矩阵、学习成果、36 题面试体系与研究前沿；所有知识复用全站唯一主题，缺失深度回补到所属知识单元。

## 文档地图

| 文件 | 用途 |
| --- | --- |
| [PLAN.md](PLAN.md) | 执行计划、范围、完成清单与验收门禁 |
| [tasks.json](tasks.json) | 持久化任务清单与验收状态（T01–T12） |
| [research-log.md](research-log.md) | 30 条 A 级岗位证据、行业通用 vs 特定条件、趋势与来源/调研限制 |
| [gap-audit.md](gap-audit.md) | 55 项能力 × 43 个知识主题覆盖审计、2 个新增知识单元与路径升级记录 |
| [coverage.md](coverage.md) | 自动生成的逐能力、逐主题覆盖清单 |
| [qa-log.md](qa-log.md) | 数据、理论审计、构建、链接、渲染、无障碍与浏览器验收记录 |
| [final-report.md](final-report.md) | 最终提交：成果、验收证据、残余缺口与维护建议 |
| [guide-plan.md](guide-plan.md) | 岗位指南逆向教学设计、10 篇 26 章 83 页课程地图与验收约定 |
| [guide-brief.md](guide-brief.md) | 岗位指南写作简报：硬约束、贯穿案例、数字约定与核验来源 |
| [guide-progress.md](guide-progress.md) | 岗位指南建设进度与一致性约定 |
| [guide-coverage.md](guide-coverage.md) | 岗位指南 83 页逐页统计与 55 能力 / 43 主题 / 36 面试题 / 10 前沿覆盖（脚本生成） |
| [guide-final-report.md](guide-final-report.md) | 岗位指南最终报告：规模、四视角审校、验收证据与维护规则 |
| [guide-spec.json](guide-spec.json) | 83 页机器可读规格（part/chapter/title/summary/atoms/outcomes/brief） |
| [设计文档 28](../../design/28-inference-career-guide.md) | 数据模型、页面结构、校验与设计取舍 |
| [机器报告 ../../../output/career-inference-report.json](../../../output/career-inference-report.json) | 校验脚本生成的覆盖与统计 JSON（本地生成产物） |
| [调研原始岗位数据 ../../../output/research/inference-jobs.json](../../../output/research/inference-jobs.json) | 30 条官方岗位抓取元数据（本地生成产物，`output/` 不入库） |

## 站点入口

- `/careers/`：岗位职业指南入口（十一份指南：预训练、Agent 应用、Agent Harness、Agent Infra、大模型数据工程、大模型后训练工程、强化学习工程、大模型算法研究、多模态算法工程、AI Infra、推理优化）
- `/guides/inference-engineer/`：岗位指南在线技术书（10 篇 / 26 章 / 83 页）
- `/careers/inference-engineer/`：岗位全景
- `/careers/inference-engineer/{competency,knowledge-tree,evolution,prerequisites,roadmap,matrix,outcomes,interview,frontier,sources}/`：十个专题章节
- `/paths/inference/`：升级后的岗位路径卡（6 个核心阶段 / 4 个进阶组 / 2 个前沿组 / 14 道面试重点，覆盖职业指南全部 43 个主题）
- `/learn/`、`/storylines/`：唯一知识正文与演进主线
- `/learn/systems/inf/serving/attribution/`、`/learn/systems/inf/spec/serving/`：本次补齐的 2 个知识单元

## 验证命令

```bash
npm run career:inference:check
node scripts/career-inference-report.mjs --strict --write
node scripts/career-inference-coverage.mjs
node scripts/theory-report.mjs --domain systems --strict --write-coverage
node scripts/systems-audit.mjs --write
npm run docs:sync -- --check
npm run check
npm run build
npm test
CHROMIUM_PATH=/path/to/chromium npm run test:browser
```

## 维护规则

1. 新增/修改能力必须同步主题映射、目标、检验、阶段与面试题；`npm run career:inference:check` 通过后才可提交。
2. 主题正文只在唯一归属的知识主题/单元维护；岗位页只改“为什么学、顺序、深度、如何验收、如何组合”。
3. 修改 `inference` 路径后重跑 `node scripts/recompute-path-prereqs.mjs`，并确认 6 个核心阶段、无重复主题、先修顺序与进阶/前沿分组约束。
4. 新增单元需同步主题页单元表/阅读路线/清单、`domains/systems.json`、来源引用与 `docs/systems-theory/coverage.md`，并重跑 systems theory/audit。
5. 更新证据或趋势时同步 `research-log.md`、`sources` 页面与 `inference-profile.json`/`inference-frontier.json`，并复核 12 道公式题、6 道推导手算与行内公式渲染。
6. 共享主题新增单元会改变其他指南的单元总数断言；同步 `npm test` 中受影响指南的 `r.stats.units` 期望值，并保持 `/careers/` hub 角色卡数量与 `tests/browser.mjs` 一致。

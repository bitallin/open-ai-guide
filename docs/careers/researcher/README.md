# 大模型算法研究员职业指南 · 执行入口

状态：**参考手册与岗位指南均已完成**（职业指南 2026-12-26；岗位指南 10 篇 / 21 章 / 92 页，2026-12-30）· 范围：岗位能力建模、学习路径、面试体系、研究前沿、知识缺口补齐、站点集成与 Guide 正文建设。

## 目标

把站内「大模型算法研究员」从一条岗位路径升级为完整职业指南与在线技术书：岗位全景、57 项能力、知识树、技术演进、先修图、多基础学习路线、能力矩阵、学习成果、36 题面试体系与研究前沿；所有知识复用全站唯一主题，Guide 主线不复制原子正文。

## 文档地图

| 文件 | 用途 |
| --- | --- |
| [guide-plan.md](guide-plan.md) | 逆向教学设计、10 篇 21 章 92 页课程地图与验收约定 |
| [guide-progress.md](guide-progress.md) | 完成记录、术语约定、质量门禁与维护规则 |
| [guide-coverage.md](guide-coverage.md) | 逐页统计与 57 能力 / 110 主题 / 36 面试题 / 10 前沿覆盖（脚本生成） |
| [guide-final-report.md](guide-final-report.md) | 岗位指南最终报告：规模、四视角审校、验收证据、残余缺口与维护规则 |
| [guide-spec.json](guide-spec.json) | 92 页机器可读规格（slug、标题、摘要、atoms、outcomes） |
| [guide-brief.md](guide-brief.md) | 分篇写作简报：硬约束、风格、引用与一致性约定 |
| [PLAN.md](PLAN.md) | 执行计划、范围、完成清单与验收门禁 |
| [tasks.json](tasks.json) | 持久化任务清单与验收状态（T01–T13） |
| [research-log.md](research-log.md) | 30 条 A 级岗位证据、行业通用 vs 特定条件、趋势、来源与调研限制 |
| [gap-audit.md](gap-audit.md) | 57 项能力 × 110 个知识主题覆盖审计、5 个新增知识单元与路径升级记录 |
| [coverage.md](coverage.md) | 自动生成的逐能力、逐主题覆盖清单 |
| [qa-log.md](qa-log.md) | 数据、理论审计、构建、链接、渲染、无障碍与浏览器验收记录 |
| [final-report.md](final-report.md) | 最终提交：成果、验收证据、残余缺口与维护建议 |
| [设计文档 25](../../design/25-researcher-career-guide.md) | 职业指南数据模型、页面结构、校验与设计取舍 |
| [设计文档 34](../../design/34-guide-system.md) | 岗位指南（Guide）系统、内容模型与完整书验收 |
| `../../../output/guide-report-researcher.json` | 机器可读逐页报告与覆盖映射 |
| [机器报告 ../../../output/career-researcher-report.json](../../../output/career-researcher-report.json) | 校验脚本生成的覆盖与统计 JSON |

## 站点入口

- `/guides/researcher/`：完整在线技术书（10 篇 / 21 章 / 92 页，2026-12-30 上线）
- `/guides/`：岗位指南库（8 本已发布技术书 + 参考版落地页）
- `/careers/`：岗位职业指南入口（含预训练、Agent 应用、Agent Harness、Agent Infra、大模型数据工程、大模型后训练工程、强化学习工程与大模型算法研究八份指南）
- `/careers/researcher/`：岗位全景
- `/careers/researcher/{competency,knowledge-tree,evolution,prerequisites,roadmap,matrix,outcomes,interview,frontier,sources}/`：十个专题章节
- `/paths/researcher/`：升级后的岗位路径卡（5 个核心阶段 / 5 个进阶组 / 2 个前沿组 / 16 道面试重点，覆盖职业指南全部 110 个主题）
- `/learn/`、`/storylines/`：唯一知识正文与演进主线
- `/learn/eval/res/method/agenda/`、`/learn/core/pretrain/mixture/attribution/`、`/learn/core/reasoning/tts/scaling/`、`/learn/core/rl/theory/generalization/`、`/learn/core/posttrain/peft/merging/`：本次补齐的 5 个知识单元

## 验证命令

```bash
npm run career:researcher:check
npm run guide:report:researcher
npm run guide:lint:researcher
node scripts/career-researcher-report.mjs --strict --write
node scripts/career-researcher-coverage.mjs
node scripts/theory-report.mjs --domain core --strict --write-coverage
node scripts/theory-report.mjs --domain eval --strict --write-coverage
node scripts/core-audit.mjs
node scripts/eval-audit.mjs
node scripts/systems-audit.mjs
npm run docs:sync -- --check
npm run check
npm run build
npm test
CHROMIUM_PATH=/path/to/chromium npm run test:browser
```

## 维护规则

1. 新增/修改能力必须同步主题映射、目标、检验、阶段与面试题；`npm run career:researcher:check` 通过后才可提交。
2. 主题正文只在唯一归属的知识主题/单元维护；岗位页只改“为什么学、顺序、深度、如何验收、如何组合”。
3. 修改 `researcher` 路径后重跑 `node scripts/recompute-path-prereqs.mjs`，并确认核心阶段 2–6、无重复主题、先修顺序与前沿/进阶分组约束。
4. 新增单元需同步主题页单元表/阅读路线/清单、`domains/*.json`、来源引用与 `docs/core-theory/coverage.md`、`docs/eval-theory/coverage.md`。
5. 更新证据或趋势时同步 `research-log.md`、`sources` 页面与 `researcher-profile.json`/`researcher-frontier.json`，并复核 6 道 D 类面试公式与手算。
6. 修改指南页面后运行 `npm run guide:lint:researcher`、`node scripts/guide-report.mjs --role researcher --strict` 与 `npm run guide:check`；新增/删除页同步 `books.json`、`tests/guides.test.mjs` 与浏览器读数。

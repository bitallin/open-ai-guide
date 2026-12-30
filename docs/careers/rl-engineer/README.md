# 强化学习工程师职业指南 · 执行入口

状态：**参考手册与岗位指南均已完成**（职业指南 2026-12-26；岗位指南 10 篇 / 24 章 / 92 页，2026-12-30）· 范围：岗位能力建模、学习路径、面试体系、研究前沿、知识缺口补齐、站点集成与 Guide 正文建设。

## 目标

把站内「强化学习工程师」从一条岗位路径升级为完整职业指南与在线技术书：岗位全景、54 项能力、知识树、技术演进、先修图、多基础学习路线、能力矩阵、学习成果、36 题面试体系与 10 个研究前沿；所有知识复用全站唯一主题，Guide 主线不复制原子正文。

## 文档地图

| 文件 | 用途 |
| --- | --- |
| [guide-plan.md](guide-plan.md) | 逆向教学设计、10 篇 24 章 92 页课程地图与验收约定 |
| [guide-progress.md](guide-progress.md) | 完成记录、术语约定、质量门禁与维护规则 |
| [guide-coverage.md](guide-coverage.md) | 逐页统计与 54 能力 / 89 主题 / 36 面试题 / 10 前沿覆盖（脚本生成） |
| [guide-final-report.md](guide-final-report.md) | 岗位指南最终报告：规模、四视角审校、验收证据、残余缺口与维护规则 |
| [guide-spec.json](guide-spec.json) | 92 页机器可读规格（slug、标题、摘要、atoms、outcomes） |
| [guide-brief.md](guide-brief.md) | 分篇写作简报：硬约束、风格、引用与一致性约定 |
| [PLAN.md](PLAN.md) | 职业指南执行计划、范围、完成清单与验收门禁 |
| [tasks.json](tasks.json) | 职业指南持久化任务清单与验收状态（T01–T13） |
| [research-log.md](research-log.md) | 30 条 A 级岗位证据、行业通用 vs 特定条件、趋势、来源与调研限制 |
| [gap-audit.md](gap-audit.md) | 54 项能力 × 89 个知识主题覆盖审计、5 个新增知识单元与路径升级记录 |
| [coverage.md](coverage.md) | 自动生成的逐能力、逐主题覆盖清单 |
| [qa-log.md](qa-log.md) | 数据、理论审计、构建、链接、渲染、无障碍与浏览器验收记录 |
| [final-report.md](final-report.md) | 职业指南最终提交：成果、验收证据、残余缺口与维护建议 |
| [设计文档 24](../../design/24-rl-career-guide.md) | 职业指南数据模型、页面结构、校验与设计取舍 |
| [设计文档 34](../../design/34-guide-system.md) | 岗位指南（Guide）系统、内容模型与完整书验收 |
| `../../../output/guide-report-rl.json` | 机器可读逐页报告与覆盖映射 |
| `../../../output/career-rl-report.json` | 职业指南数据校验报告 |

## 站点入口

- `/guides/rl-engineer/`：完整在线技术书（10 篇 / 24 章 / 92 页，2026-12-30 上线）
- `/guides/`：岗位指南库（7 本已发布技术书 + 参考版落地页）
- `/careers/`：重定向到 `/guides/` 岗位指南库
- `/careers/rl-engineer/`：参考手册（岗位全景、能力模型、知识树、演进、先修、路线、矩阵、成果、面试、前沿、证据）
- `/paths/rl/`：6 个核心阶段、3 个进阶组、2 个前沿组与 16 道面试重点
- `/learn/`、`/storylines/`：唯一知识正文与演进主线
- `/learn/core/rl/theory/cmdp/`、`/learn/core/rl/theory/scaling/`、`/learn/core/rl/agentic/scaling/`、`/learn/core/rl/offline/ope/`、`/learn/core/mm/generation/rlft/`：职业指南阶段补齐的 5 个知识单元

## 验证命令

```bash
npm run career:rl:check
node scripts/career-rl-report.mjs --strict --write
node scripts/career-rl-coverage.mjs
npm run guide:report:rl
npm run guide:lint:rl
npm run docs:sync -- --check
npm run check
npm run build
npm test
CHROMIUM_PATH=/path/to/chromium npm run test:browser
```

## 维护规则

1. 新增/修改能力必须同步主题映射、目标、检验、阶段与面试题；`npm run career:rl:check` 通过后才可提交。
2. 主题正文只在唯一归属的知识主题/单元维护；岗位页与指南页只解释“为什么学、顺序、深度、如何验收、如何组合”。
3. 修改 `rl` 路径后重跑 `node scripts/recompute-path-prereqs.mjs`，并确认核心阶段 2–6、无重复主题、先修顺序与前沿/进阶分组约束。
4. 新增单元需同步主题页单元表/阅读路线/清单、`domains/*.json`、来源引用与 `docs/core-theory/coverage.md`。
5. 改指南页面后运行 `npm run guide:lint:rl`、`node scripts/guide-report.mjs --role rl-engineer --strict` 与 `npm run guide:check`；新增/删除页同步 `books.json`、`tests/guides.test.mjs` 与浏览器读数。
6. 更新证据或趋势时同步 `research-log.md`、`sources` 页面与 `rl-profile.json`/`rl-frontier.json`，并复核 6 道 D 类面试公式与手算。

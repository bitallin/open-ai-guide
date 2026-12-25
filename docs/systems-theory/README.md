# 「大模型系统与基础设施」领域理论体系建设 · 执行入口

状态：**已完成并通过验收**（2026-12-25）· 范围：`systems` 领域 3 个方向、31 个主题、138 个知识单元（建设前 23 主题 / 93 单元，调研后新增 8 主题 / 45 单元），173 个页面。验收结论与真实剩余缺口见 [qa-log.md](qa-log.md) 与 [final-report.md](final-report.md)。

## 目标

把 `systems`（大模型系统与基础设施）从知识架构推进为完整、可独立学习的理论体系：重构知识树、补齐重要分支、建设方向/模块/单元三级页面，并同步落实六个知识维度。建设标准见 [设计文档 14](../design/14-systems-theory.md)、[设计文档 11](../design/11-theory-content-standard.md) 与 [content-brief.md](content-brief.md)。

## 文档地图

| 文件 | 用途 |
| --- | --- |
| [research-log.md](research-log.md) | 调研记录：课程/教材/论文来源、缺口分析、新增主题理由、调研日期 |
| [research/](research/) | 三个方向的调研笔记（`sys.hw.md`、`sys.train.md`、`sys.inf.md`） |
| [content-brief.md](content-brief.md) | 单元/主题/方向正文写作规范与常见错误清单 |
| [briefs/](briefs/) | 由知识数据自动生成的逐主题写作简报 |
| [coverage.md](coverage.md) | 自动生成的知识覆盖矩阵：方向→主题→单元的内容状态、字数、检查项 |
| [qa-log.md](qa-log.md) | 单元/模块/方向/领域四级验收记录、问题与修复证据、真实剩余缺口 |
| [tasks.json](tasks.json) | 持久化任务清单、依赖关系与验收状态（可断点续建） |
| [reviews/](reviews/) | 方向级独立复核报告：`sys.hw-review.md`、`sys.train-review.md`、`sys.inf-review.md` |
| [final-report.md](final-report.md) | 最终提交报告：建设成果、覆盖统计、新增研究、质量证据与剩余缺口 |
| [../../output/systems-theory-report.json](../../output/systems-theory-report.json) | 机器可读的覆盖与质量报告（`node scripts/theory-report.mjs --domain systems` 生成） |
| [../../output/systems-audit.json](../../output/systems-audit.json) | 内容质量审计输出（`node scripts/systems-audit.mjs --write` 生成） |

## 最终验证命令

```bash
node scripts/theory-report.mjs --domain systems --strict
node scripts/systems-audit.mjs --write
node scripts/scan-systems-render.mjs
npm run check
npm run build
npm test
CHROMIUM_PATH=/path/to/chromium npm run test:browser
```

## 最终验收结果（2026-12-25）

- 内容：173/173 页（1 领域 + 3 方向 + 31 主题 + 138 单元），非空白正文约 215.6 万字符；16,924 个公式环境、3,403 行表格、143 个伪代码块、170 处手算示例。
- 门禁：`theory-report --strict` 0 issues；`systems-audit` 0 issues / 0 warnings；`check-systems-topic` 31/31 个 0 problems；`scan-systems-render` 173 页 0 bad。
- 构建与测试：`npm run check` 0 errors；`npm run build` 成功（882 页）；`npm test` 21/21；`npm run test:browser` 通过。
- 复核：硬件 17 项、推理 12 项发现全部修复（推理二次复核 12/12 通过）；训练方向由主 Agent 定向复核并修复 2 处数值错误（原复核子 Agent 因 API 限额中断，详见 `reviews/sys.train-review.md`）。

## 断点续建约定

- 单元是否完成以 `src/content/handbook/systems/...` 中存在合格 Markdown 并通过 `theory-report` 与 `systems-audit` 为准，不用口头状态。
- 每次修改数据或正文后运行 `node scripts/theory-report.mjs --domain systems`、`node scripts/systems-audit.mjs --write` 与 `node scripts/sync-theory-tasks.mjs --domain systems` 更新报告/任务；`npm run docs:sync` 更新设计文档中的知识系统快照。
- 所有新主题必须先通过 `validateKnowledge()` 的结构检查（ID、引用、先修无环、主线阶段、路径覆盖）。
- `reviewed` 日期标记为实际复核日期；新增内容须补齐 2024+ 相关来源、九类主题与交叉链接，并在 `qa-log.md` 记录验证证据与真实缺口。

# 「大语言模型核心」领域理论体系建设 · 执行入口

状态：**内容与验证已完成**（2026-12-24） · 范围：`core` 领域全部 7 个方向、61 个主题、251 个知识单元、7 个方向页、61 个主题页与领域导论（320 个内容条目）

## 目标

把 `core`（大语言模型核心）从知识架构推进为完整、可独立学习的理论体系：重构知识树、补齐重要分支、建设方向/模块/单元三级页面，并同步落实六个知识维度。建设标准见 [设计文档 13](../design/13-core-theory.md) 与 [设计文档 11](../design/11-theory-content-standard.md)。

## 文档地图

| 文件 | 用途 |
| --- | --- |
| [research-log.md](research-log.md) | 调研记录：课程/教材/论文来源、缺口分析、新增主题理由、调研日期 |
| [research/](research/) | 七个方向的调研笔记（`core.arch.md` 等） |
| [coverage.md](coverage.md) | 自动生成的知识覆盖矩阵：方向→主题→单元的内容状态、字数、检查项 |
| [qa-log.md](qa-log.md) | 单元/模块/方向/领域四级验收记录、问题与修复证据、真实剩余缺口 |
| [tasks.json](tasks.json) | 持久化任务清单、依赖关系与验收状态（可断点续建） |
| [final-report.md](final-report.md) | 最终提交报告：建设成果、覆盖统计、新增研究、质量证据与剩余缺口 |
| [../../output/core-theory-report.json](../../output/core-theory-report.json) | 机器可读的覆盖与质量报告（`node scripts/theory-report.mjs --domain core` 生成） |
| [../../output/core-audit.json](../../output/core-audit.json) | 内容质量审计输出（`node scripts/core-audit.mjs --write` 生成） |

## 最终验证命令

```bash
node scripts/theory-report.mjs --domain core --strict
node scripts/core-audit.mjs --write
npm run check
npm run build
npm test
CHROMIUM_PATH=/path/to/chromium npm run test:browser
```

当前结果：320/320 条目完成、report problems 0、audit issues 0、check 0 errors、build 736 页成功、test 21/21 通过、browser checks passed。

## 断点续建约定

- 单元是否完成以 `src/content/handbook/core/...` 中存在合格 Markdown 并通过 `theory-report` 与 `core-audit` 为准，不用口头状态。
- 每次修改数据或正文后运行 `node scripts/theory-report.mjs --domain core`、`node scripts/core-audit.mjs --write` 与 `node scripts/sync-theory-tasks.mjs --domain core` 更新报告/任务；`npm run docs:sync` 更新设计文档中的知识系统快照。
- 所有新主题必须先通过 `validateKnowledge()` 的结构检查（ID、引用、先修无环、主线阶段、路径覆盖）。
- `reviewed` 日期标记为实际复核日期；新增内容须补齐 2024+ 相关来源、九类主题与交叉链接，并在 `qa-log.md` 记录验证证据与真实缺口。

# 「Agent 智能体」领域理论体系建设 · 执行入口

状态：**已完成四级验收**（2026-12-25）· 范围：`agents` 领域 4 个方向、42 个主题、193 个知识单元（240 个内容页）。

> 2026-12-26 更新：Agent Harness 工程师职业指南回补 3 个深度单元（`agt.harness.loop.co-design`、`agt.harness.eval.attribution`、`agt.harness.eval.disclosure`）；随后 Agent Infra 工程师职业指南再回补 3 个深度单元（`agt.infra.runtime.managed-environments`、`agt.infra.scaling.fair-isolation`、`agt.infra.deployment.control-plane`）。当前为 4 个方向 / 42 个主题 / 199 个知识单元（246 个内容页）；新增单元均已通过 `theory-report --domain agents --strict` 与 `agents-audit`（199/199、issues 0），覆盖统计见 [coverage.md](coverage.md)。原 193 单元四级验收记录保留。

## 目标

把 `agents`（Agent 智能体）从知识架构推进为完整、可独立学习的理论体系：重构知识树、补齐重要分支、建设方向/模块/单元三级页面，并同步落实六个知识维度。建设标准见 [设计文档 16](../design/16-agents-theory.md)、[设计文档 11](../design/11-theory-content-standard.md) 与 [content-brief.md](content-brief.md)。

## 文档地图

| 文件 | 用途 |
| --- | --- |
| [PLAN.md](PLAN.md) | 执行计划、断点记录与关键约定 |
| [research-log.md](research-log.md) | 调研记录：课程/教材/论文来源、缺口分析、新增单元理由、调研日期 |
| [research/](research/) | 四个方向的调研笔记（`agt.found.md`、`agt.harness.md`、`agt.infra.md`、`agt.multi.md`） |
| [content-brief.md](content-brief.md) | 单元/主题/方向正文写作规范与常见错误清单 |
| [authoring-guide.md](authoring-guide.md) | 子 Agent 主题写作操作清单与硬性验收表 |
| [briefs/](briefs/) | 由知识数据自动生成的逐主题写作简报 |
| [coverage.md](coverage.md) | 自动生成的知识覆盖矩阵：方向→主题→单元的内容状态、字数、检查项 |
| [qa-log.md](qa-log.md) | 单元/模块/方向/领域四级验收记录、问题与修复证据、真实剩余缺口 |
| [tasks.json](tasks.json) | 持久化任务清单、依赖关系与验收状态（可断点续建） |
| [reviews/](reviews/) | 方向级独立复核报告 |
| [final-report.md](final-report.md) | 最终提交报告：建设成果、覆盖统计、新增研究、质量证据与剩余缺口 |
| [../../output/agents-theory-report.json](../../output/agents-theory-report.json) | 机器可读的覆盖与质量报告（`node scripts/theory-report.mjs --domain agents` 生成） |
| [../../output/agents-audit.json](../../output/agents-audit.json) | 内容质量审计输出（`node scripts/agents-audit.mjs --write` 生成） |

## 最终验证命令

```bash
node scripts/theory-report.mjs --domain agents --strict
node scripts/agents-audit.mjs --write
node scripts/scan-agents-render.mjs
npm run check
npm run build
npm test
CHROMIUM_PATH=/path/to/chromium npm run test:browser
```

## 断点续建约定

- 单元是否完成以 `src/content/handbook/agents/...` 中存在合格 Markdown 并通过 `theory-report` 与 `agents-audit` 为准，不用口头状态。
- 每次修改数据或正文后运行 `node scripts/theory-report.mjs --domain agents`、`node scripts/agents-audit.mjs --write` 与 `node scripts/sync-theory-tasks.mjs --domain agents` 更新报告/任务；`npm run docs:sync` 更新设计文档中的知识系统快照。
- 所有新主题必须先通过 `validateKnowledge()` 的结构检查（ID、引用、先修无环、主线阶段、路径覆盖）。
- `reviewed` 日期标记为实际复核日期；新增内容须补齐 2024+ 相关来源、九类主题与交叉链接，并在 `qa-log.md` 记录验证证据与真实缺口。

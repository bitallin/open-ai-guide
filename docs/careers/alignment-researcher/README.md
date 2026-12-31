# 对齐与可解释性研究员职业指南

本目录保存指南的执行计划、调研与验收记录。指南入口（构建后）：`/careers/alignment-researcher/`；岗位路径：`/paths/alignment-research/`。

- 设计文档：[docs/design/31-alignment-researcher-career-guide.md](../../design/31-alignment-researcher-career-guide.md)
- 调研证据：[research-log.md](research-log.md)
- 知识缺口审计：[gap-audit.md](gap-audit.md)
- 覆盖清单：[coverage.md](coverage.md)
- QA 日志：[qa-log.md](qa-log.md)
- 最终报告：[final-report.md](final-report.md)
- 任务清单：[tasks.json](tasks.json)
- 执行计划：[PLAN.md](PLAN.md)

## 数据与代码

- `src/data/careers/alignment-profile.json`：岗位定义、边界、工作流、交付物、指标、趋势、30 条 A 级岗位证据与职业方向。
- `src/data/careers/alignment-model.json`：四级资历标准、8 领域 / 16 模块 / 57 项能力 / 45 主题 / 214 单元 / 118 条依赖边。
- `src/data/careers/alignment-learning.json`：8 阶段、5 条路线、15 题诊断、6 个综合剧本。
- `src/data/careers/alignment-evolution.json`、`alignment-frontier.json`：6 个演进阶段 / 4 条路线、10 个前沿专题。
- `src/data/careers/alignment-interview/`：36 道题与评分元数据。
- `src/lib/careers-alignment.ts`、`src/components/CareerAlignmentDomainGraph.astro`、`src/pages/careers/alignment-researcher/`：指南配置、领域图与 11 个章节页面。
- `scripts/career-alignment-report.mjs`、`scripts/career-alignment-coverage.mjs`、`tests/career-alignment.test.mjs`：校验、覆盖清单与自动测试。

## 复跑命令

```bash
npm run career:alignment:check
npm run career:alignment:report
node scripts/knowledge-report.mjs
node scripts/theory-report.mjs --domain eval --strict --write-coverage
node scripts/eval-audit.mjs --write
npm run check && npm run build && npm test
CHROMIUM_PATH=/root/.cache/ms-playwright/chromium-1148/chrome-linux/chrome npm run test:browser
```

## 岗位指南（Guide）

- 正文：`src/content/guides/alignment-researcher/*.mdx`（10 篇 / 28 章 / 100 页）
- 课程设计：[guide-plan.md](guide-plan.md)
- 创作简报：[guide-brief.md](guide-brief.md)
- 建设进度：[guide-progress.md](guide-progress.md)
- 覆盖与质量报告：[guide-coverage.md](guide-coverage.md)
- 验收报告：[guide-final-report.md](guide-final-report.md)
- 本地验收：`npm run guide:report:alignment`、`npm run guide:lint:alignment`、`node --test tests/guides.test.mjs`

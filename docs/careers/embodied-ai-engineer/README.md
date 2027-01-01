# 具身智能算法工程师职业指南与岗位指南

本目录保存指南的执行计划、调研与验收记录。在线技术书入口（构建后）：`/guides/embodied-ai-engineer/`；参考手册：`/careers/embodied-ai-engineer/`；岗位路径：`/paths/embodied/`。

## 岗位指南（Guide，2026-12-31）

- 课程设计与执行计划：[guide-plan.md](guide-plan.md)
- 统一创作简报：[guide-brief.md](guide-brief.md)
- 二次调研记录：[guide-research.md](guide-research.md)
- 建设进度：[guide-progress.md](guide-progress.md)
- 覆盖报告：[guide-coverage.md](guide-coverage.md)
- 验收报告：[guide-final-report.md](guide-final-report.md)

## 参考手册与调研

- 设计文档：[docs/design/32-embodied-ai-engineer-career-guide.md](../../design/32-embodied-ai-engineer-career-guide.md)
- 调研证据：[research-log.md](research-log.md)
- 知识缺口审计：[gap-audit.md](gap-audit.md)
- 覆盖清单：[coverage.md](coverage.md)
- QA 日志：[qa-log.md](qa-log.md)
- 最终报告：[final-report.md](final-report.md)
- 任务清单：[tasks.json](tasks.json)
- 执行计划：[PLAN.md](PLAN.md)

## 数据与代码

- `src/data/careers/embodied-profile.json`：岗位定义、边界、工作流、交付物、指标、趋势、30 条 A 级岗位证据与职业方向。
- `src/data/careers/embodied-model.json`：四级资历标准、8 领域 / 16 模块 / 53 项能力 / 47 主题 / 225 单元 / 136 条依赖边。
- `src/data/careers/embodied-learning.json`：8 阶段、5 条路线、15 题诊断、6 个综合剧本。
- `src/data/careers/embodied-evolution.json`、`embodied-frontier.json`：6 个演进阶段 / 4 条路线、10 个前沿专题。
- `src/data/careers/embodied-interview/`：36 道题与评分元数据。
- `src/lib/careers-embodied-ai.ts`、`src/components/CareerEmbodiedAiDomainGraph.astro`、`src/pages/careers/embodied-ai-engineer/`：指南配置、领域图与 11 个章节页面。
- `scripts/career-embodied-ai-report.mjs`、`scripts/career-embodied-ai-coverage.mjs`、`tests/career-embodied-ai.test.mjs`：校验、覆盖清单与自动测试。

## 复跑命令

```bash
npm run career:embodied:check
npm run career:embodied:report
node scripts/knowledge-report.mjs
node scripts/theory-report.mjs --domain core --strict --write-coverage
node scripts/theory-report.mjs --domain eval --strict --write-coverage
node scripts/core-audit.mjs
node scripts/eval-audit.mjs
npm run check && npm run build && npm test
CHROMIUM_PATH=/root/.cache/ms-playwright/chromium-1148/chrome-linux/chrome npm run test:browser
```

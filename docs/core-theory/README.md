# 「大语言模型核心」领域理论体系建设 · 执行入口

状态：**进行中**（2026-12-24 启动） · 范围：`core` 领域全部 7 个方向

## 目标

把 `core`（大语言模型核心）从知识架构推进为完整、可独立学习的理论体系：重构知识树、补齐重要分支、建设方向/模块/单元三级页面，并同步落实六个知识维度。建设标准见 [设计文档 13](../design/13-core-theory.md) 与 [设计文档 11](../design/11-theory-content-standard.md)。

## 文档地图

| 文件 | 用途 |
| --- | --- |
| [research-log.md](research-log.md) | 调研记录：课程/教材/论文来源、缺口分析、新增主题理由、调研日期 |
| [coverage.md](coverage.md) | 自动生成的知识覆盖矩阵：方向→主题→单元的内容状态、字数、检查项 |
| [qa-log.md](qa-log.md) | 单元/模块/方向/领域四级验收记录、问题与修复证据 |
| [tasks.json](tasks.json) | 持久化任务清单与依赖关系（可断点续建） |
| [final-report.md](final-report.md) | 最终提交报告：建设成果、覆盖统计、新增研究、质量证据与剩余缺口 |
| [../../output/core-theory-report.json](../../output/core-theory-report.json) | 机器可读的覆盖与质量报告（`node scripts/theory-report.mjs --domain core` 生成） |

## 断点续建约定

- 单元是否完成以 `src/content/handbook/core/...` 中是否存在合格 Markdown 为准，不用口头状态。
- 每次收工前运行 `node scripts/theory-report.mjs --domain core` 更新报告；`tasks.json` 用 `node scripts/sync-theory-tasks.mjs --domain core` 同步。
- 所有新主题必须先通过 `validateKnowledge()` 的结构检查（ID、引用、先修无环、主线阶段、路径覆盖）。
- `reviewed` 日期只在正文通过审读后填写；未通过审读的内容不标记为完成。

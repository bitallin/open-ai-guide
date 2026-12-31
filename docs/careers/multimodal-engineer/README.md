# 多模态算法工程师职业指南 · 执行入口

状态：**页面、自动验收与文档交付完成**（2026-12-26）· 范围：岗位能力建模、学习路径、面试体系、研究前沿、知识缺口补齐与站点集成。

> 岗位指南（完整在线技术书）：`/guides/multimodal-engineer/`，10 篇 / 25 章 / 98 页。课程设计与执行见 [guide-plan.md](guide-plan.md)，写作简报见 [guide-brief.md](guide-brief.md)，进度见 [guide-progress.md](guide-progress.md)，覆盖报告见 [guide-coverage.md](guide-coverage.md)，验收见 [guide-final-report.md](guide-final-report.md)。

## 目标

把站内「多模态算法工程师」从一条岗位路径升级为完整职业指南：岗位全景、能力模型、知识树、技术演进、先修图、多基础学习路线、能力矩阵、学习成果、36 题面试体系与研究前沿；所有知识复用全站唯一主题，缺失深度回补到所属知识单元。

## 文档地图

| 文件 | 用途 |
| --- | --- |
| [PLAN.md](PLAN.md) | 执行计划、范围、完成清单与验收门禁 |
| [tasks.json](tasks.json) | 持久化任务清单与验收状态（T01–T13） |
| [research-log.md](research-log.md) | 30 条 A 级岗位证据、行业通用 vs 特定条件、趋势、来源与调研限制 |
| [gap-audit.md](gap-audit.md) | 57 项能力 × 100 个知识主题覆盖审计、5 个新增知识单元与路径升级记录 |
| [coverage.md](coverage.md) | 自动生成的逐能力、逐主题覆盖清单 |
| [qa-log.md](qa-log.md) | 数据、理论审计、构建、链接、渲染、无障碍与浏览器验收记录 |
| [final-report.md](final-report.md) | 最终提交：成果、验收证据、残余缺口与维护建议 |
| [设计文档 26](../../design/26-multimodal-career-guide.md) | 数据模型、页面结构、校验与设计取舍 |
| [机器报告 ../../../output/career-multimodal-report.json](../../../output/career-multimodal-report.json) | 校验脚本生成的覆盖与统计 JSON |

## 站点入口

- `/careers/`：岗位职业指南入口（含预训练、Agent 应用、Agent Harness、Agent Infra、大模型数据工程、大模型后训练工程、强化学习工程、大模型算法研究与多模态算法工程九份指南）
- `/careers/multimodal-engineer/`：岗位全景
- `/careers/multimodal-engineer/{competency,knowledge-tree,evolution,prerequisites,roadmap,matrix,outcomes,interview,frontier,sources}/`：十个专题章节
- `/paths/multimodal/`：升级后的岗位路径卡（5 个核心阶段 / 5 个进阶组 / 2 个前沿组 / 16 道面试重点，覆盖职业指南全部 100 个主题）
- `/learn/`、`/storylines/`：唯一知识正文与演进主线
- `/learn/core/mm/vision/compress/`、`/learn/core/mm/vlm/data/`、`/learn/core/mm/video/world/`、`/learn/core/mm/unified/rl/`、`/learn/eval/safe/multimodal/injection/`：本次补齐的 5 个知识单元

## 验证命令

```bash
npm run career:multimodal:check
node scripts/career-multimodal-report.mjs --strict --write
node scripts/career-multimodal-coverage.mjs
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

1. 新增/修改能力必须同步主题映射、目标、检验、阶段与面试题；`npm run career:multimodal:check` 通过后才可提交。
2. 主题正文只在唯一归属的知识主题/单元维护；岗位页只改“为什么学、顺序、深度、如何验收、如何组合”。
3. 修改 `multimodal` 路径后重跑 `node scripts/recompute-path-prereqs.mjs`，并确认核心阶段 2–6、无重复主题、先修顺序与前沿/进阶分组约束。
4. 新增单元需同步主题页单元表/阅读路线/清单、`domains/*.json`、来源引用与 `docs/core-theory/coverage.md`、`docs/eval-theory/coverage.md`。
5. 更新证据或趋势时同步 `research-log.md`、`sources` 页面与 `multimodal-profile.json`/`multimodal-frontier.json`，并复核 6 道 D 类面试公式与手算。

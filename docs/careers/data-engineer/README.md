# 大模型数据工程师职业指南 · 执行入口

状态：**参考手册与岗位指南均已完成**（职业指南 2026-12-26；岗位指南 10 篇 / 23 章 / 89 页，2026-12-30）· 范围：岗位能力建模、学习路径、面试体系、研究前沿、知识缺口补齐、站点集成与 Guide 正文建设。

## 目标

把站内「大模型数据工程师」从一条只覆盖少量主题的岗位路径升级为完整职业指南：岗位全景、能力模型、知识树、技术演进、先修图、多基础学习路线、能力矩阵、学习成果、36 题面试体系与研究前沿；所有知识复用全站唯一主题，缺失深度回补到所属知识单元。

## 文档地图

| 文件 | 用途 |
| --- | --- |
| [PLAN.md](PLAN.md) | 执行计划、范围、完成清单与验收门禁 |
| [tasks.json](tasks.json) | 持久化任务清单与验收状态（T01–T13） |
| [research-log.md](research-log.md) | 27 条 A 级岗位证据、行业通用 vs 特定条件、10 条趋势、课程/研究方向与调研限制 |
| [gap-audit.md](gap-audit.md) | 41 项能力 × 46 个知识主题覆盖审计；3 个新增知识单元与路径升级记录 |
| [coverage.md](coverage.md) | 自动生成的逐能力、逐主题覆盖清单（130 行） |
| [qa-log.md](qa-log.md) | 数据、理论审计、构建、链接、渲染、无障碍、浏览器与部署验收记录 |
| [final-report.md](final-report.md) | 最终提交：成果、验收证据、残余缺口与维护建议 |
| [guide-plan.md](guide-plan.md) | 岗位指南（10 篇 / 23 章 / 89 页）的逆向教学设计、逐页课程地图与验收约定 |
| [guide-progress.md](guide-progress.md) | 89 页逐页进度、自动验收快照与一致性修复记录 |
| [guide-coverage.md](guide-coverage.md) | 89 页逐页统计、41 项能力 / 46 主题 / 36 面试题 / 10 前沿覆盖报告（脚本生成） |
| [guide-final-report.md](guide-final-report.md) | 岗位指南最终报告：规模、覆盖与质量证据、四视角审校、残余缺口与维护规则 |
| [设计文档 22](../../design/22-data-engineer-career-guide.md) | 数据模型、页面结构、校验与设计取舍 |
| [机器报告 ../../output/career-data-report.json](../../../output/career-data-report.json) | 校验脚本生成的覆盖与统计 JSON |

## 站点入口

- `/guides/data-engineer/`：完整在线技术书（10 篇 / 23 章 / 89 页，2026-12-30 上线）

- `/careers/`：岗位职业指南入口（含预训练、Agent 应用、Agent Harness、Agent Infra 与大模型数据工程五份指南）
- `/careers/data-engineer/`：岗位全景
- `/careers/data-engineer/{competency,knowledge-tree,evolution,prerequisites,roadmap,matrix,outcomes,interview,frontier,sources}/`：十个专题章节
- `/paths/data/`：升级后的岗位路径卡（6 个核心阶段 / 16 道面试重点 / 3 个进阶组 / 1 个前沿组，覆盖职业指南全部 46 个主题含先修闭包）
- `/learn/`、`/storylines/`：唯一知识正文与演进主线
- `/learn/core/pretrain/sources/provenance/`、`/learn/core/posttrain/sft/annotation/`、`/learn/systems/train/data/corpus-infra/`：本次补齐的 3 个知识单元

## 验证命令

```bash
npm run career:data:check            # 大模型数据工程师职业指南结构、引用与路径覆盖严格校验
node scripts/career-data-report.mjs --strict --write
node scripts/career-data-coverage.mjs
node scripts/theory-report.mjs --domain core --strict --write-coverage
node scripts/theory-report.mjs --domain systems --strict --write-coverage
node scripts/core-audit.mjs
node scripts/systems-audit.mjs
npm run docs:sync -- --check
npm run check
npm run build
npm test
CHROMIUM_PATH=/path/to/chromium npm run test:browser
```

## 维护规则

1. 新增/修改能力必须同步主题映射、目标、检验、阶段与面试题；`npm run career:data:check` 通过后才可提交。
2. 知识正文只改唯一归属主题/单元页，指南与 `paths.json` 只做引用；新增前沿需补 2024+ 来源、开放问题与观察信号。
3. 面试题答案须含机制/数量级/边界，不以单点结论替代推理；引用来源必须存在于 `sources.json`。
4. `data` 路径当前为 6 个核心阶段（校验允许 2–6），并含 3 个进阶组、1 个前沿组与 16 道面试重点；改动需重跑 `node scripts/recompute-path-prereqs.mjs` 与 `validateKnowledge`。
5. 新单元均满足理论内容标准（≥6,000 非空白字符、≥1,200 汉字、≥5 公式环境、≥2 表格、≥1 代码块、≥2 内部知识链接、≥2 来源链接）；`core` 61 主题 / 253 单元、`systems` 31 主题 / 139 单元。
6. 每季度按 `data-frontier.json` 的观察信号复核 RF1–RF10，并重新采样招聘证据（当前样本 27 条，2026-12-26 核验）；法规与模板（EU AI Act 第 53 条、加州 AB 2013 等）需核对最新官方状态。

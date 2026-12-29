# 大模型预训练工程师职业指南 · 执行入口

状态：**页面与验收完成**（2026-12-25）· 范围：岗位能力建模、学习路径、面试体系、研究前沿、知识缺口补齐与站点集成。

## 目标

把站内「大模型预训练工程师」从一条岗位路径升级为完整职业指南：岗位全景、能力模型、知识树、技术演进、先修图、多基础学习路线、能力矩阵、学习成果、36 题面试体系与研究前沿；所有知识复用全站唯一主题，缺失深度回补到所属知识单元。

## 文档地图

| 文件 | 用途 |
| --- | --- |
| [PLAN.md](PLAN.md) | 执行计划、范围与验收门禁 |
| [tasks.json](tasks.json) | 持久化任务清单与验收状态 |
| [research-log.md](research-log.md) | 岗位样本、趋势证据、课程基线与调研限制 |
| [gap-audit.md](gap-audit.md) | 35 项能力 × 78 个知识主题覆盖审计；Muon/QK-clip 深度补齐记录 |
| [coverage.md](coverage.md) | 自动生成的逐能力、逐主题覆盖清单 |
| [qa-log.md](qa-log.md) | 数据、构建、链接、渲染、无障碍与浏览器验收记录 |
| [final-report.md](final-report.md) | 职业指南参考手册的最终提交：成果、验收证据、残余缺口与维护建议 |
| [guide-plan.md](guide-plan.md) | 岗位指南（在线技术书）逆向教学设计、10 篇 22 章 86 页课程地图与验收约定 |
| [guide-coverage.md](guide-coverage.md) | 岗位指南自动生成的逐页、逐能力、逐主题、逐面试题与前沿覆盖清单 |
| [guide-progress.md](guide-progress.md) | 岗位指南 86 页建设进度、自动验收快照与一致性备注 |
| [guide-final-report.md](guide-final-report.md) | 岗位指南最终报告：规模、覆盖、四视角审校、验收证据、残余缺口与维护规则 |
| [设计文档 18](../../design/18-career-guide.md) | 数据模型、页面结构、校验与设计取舍 |
| [机器报告 ../../output/career-report.json](../../../output/career-report.json) | 校验脚本生成的覆盖与统计 JSON |

## 站点入口

- `/careers/`：岗位职业指南入口
- `/careers/pretraining-engineer/`：岗位全景
- `/careers/pretraining-engineer/{competency,knowledge-tree,evolution,prerequisites,roadmap,matrix,outcomes,interview,frontier,sources}/`：十个专题章节
- `/guides/pretraining-engineer/`：岗位指南（完整在线技术书，10 篇 / 22 章 / 86 页）
- `/paths/pretraining/`：升级后的岗位路径卡（6 阶段 / 16 道面试重点 / 86 个主题，覆盖职业指南全部 78 个主题）
- `/learn/`、`/storylines/`：唯一知识正文与演进主线

## 验证命令

```bash
npm run career:check                 # 职业指南结构与引用严格校验
node scripts/career-report.mjs --strict --write
node scripts/theory-report.mjs --domain core --strict
node scripts/core-audit.mjs --write
npm run check
npm run build
npm test
CHROMIUM_PATH=/path/to/chromium npm run test:browser
```

## 维护规则

1. 新增/修改能力必须同步主题映射、目标、检验、阶段与面试题；`npm run career:check` 通过后才可提交。
2. 知识正文只改唯一归属主题/单元页，指南与 `paths.json` 只做引用；新增前沿需补 2024+ 来源、开放问题与观察信号。
3. 面试题答案须含机制/数量级/边界，不以单点结论替代推理；引用来源必须存在于 `sources.json`。
4. 每次调整 `paths.json` 后运行 `recompute-path-prereqs.mjs`，确保先修闭包与路径主题一致。
5. 季度复核 `pretraining-frontier.json` 的状态、`evidence` 与 `gap-audit.md` 的残余风险。

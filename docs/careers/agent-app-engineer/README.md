# Agent 应用工程师职业指南 · 执行入口

状态：**页面与验收完成**（2026-12-26）· 范围：岗位能力建模、学习路径、面试体系、研究前沿、知识缺口补齐与站点集成。

## 目标

把站内「Agent 应用工程师」从一条岗位路径升级为完整职业指南：岗位全景、能力模型、知识树、技术演进、先修图、多基础学习路线、能力矩阵、学习成果、36 题面试体系与研究前沿；所有知识复用全站唯一主题，缺失深度回补到所属知识单元。

## 文档地图

| 文件 | 用途 |
| --- | --- |
| [PLAN.md](PLAN.md) | 执行计划、范围、完成清单与验收门禁 |
| [tasks.json](tasks.json) | 持久化任务清单与验收状态 |
| [research-log.md](research-log.md) | 岗位样本、趋势证据、课程基线与调研限制 |
| [gap-audit.md](gap-audit.md) | 36 项能力 × 87 个知识主题覆盖审计；3 个新增知识单元记录 |
| [coverage.md](coverage.md) | 自动生成的逐能力、逐主题覆盖清单 |
| [qa-log.md](qa-log.md) | 数据、构建、链接、渲染、无障碍与浏览器验收记录 |
| [final-report.md](final-report.md) | 参考手册阶段最终提交：成果、验收证据、残余缺口与维护建议 |
| [guide-plan.md](guide-plan.md) | 岗位指南逆向教学设计、10 篇 30 章 69 页课程地图、贯穿案例与验收约定 |
| [guide-progress.md](guide-progress.md) | 逐页建设进度与阶段验收快照 |
| [guide-coverage.md](guide-coverage.md) | 自动生成的 Guide 覆盖与质量报告（69 页、36 能力、87 主题、36 题、10 前沿） |
| [guide-final-report.md](guide-final-report.md) | 岗位指南最终报告：四视角审校、验收证据、残余缺口与维护规则 |
| [设计文档 19](../../design/19-agent-app-career-guide.md) | 数据模型、页面结构、校验与设计取舍 |
| [机器报告 ../../output/career-agent-report.json](../../../output/career-agent-report.json) | 校验脚本生成的覆盖与统计 JSON |

## 站点入口

- `/careers/`：岗位职业指南入口（含预训练、Agent 应用与 Agent Harness 三份指南）
- `/guides/agent-app-engineer/`：从入门到专家的完整在线技术书（10 篇 / 30 章 / 69 页）
- `/careers/agent-app-engineer/`：岗位全景（参考手册）
- `/careers/agent-app-engineer/{competency,knowledge-tree,evolution,prerequisites,roadmap,matrix,outcomes,interview,frontier,sources}/`：十个专题章节
- `/paths/agent-app/`：升级后的岗位路径卡（6 个核心阶段 / 16 道面试重点 / 进阶与前沿主题，覆盖职业指南全部 87 个主题）
- `/learn/`、`/storylines/`：唯一知识正文与演进主线
- `/learn/apps/product/architecture/agent-runtime/`、`/learn/apps/product/api/agent-events/`、`/learn/apps/rag/production/feedback/`：本次补齐的 3 个知识单元

## 验证命令

```bash
npm run career:agent:check          # Agent 职业指南结构、引用与路径覆盖严格校验
node scripts/career-agent-report.mjs --strict --write
node scripts/career-agent-coverage.mjs
node scripts/theory-report.mjs --domain apps --strict
node scripts/apps-audit.mjs
npm run check
npm run build
npm test
CHROMIUM_PATH=/path/to/chromium npm run test:browser
```

## 维护规则

1. 新增/修改能力必须同步主题映射、目标、检验、阶段与面试题；`npm run career:agent:check` 通过后才可提交。
2. 知识正文只改唯一归属主题/单元页，指南与 `paths.json` 只做引用；新增前沿需补 2024+ 来源、开放问题与观察信号。
3. 面试题答案须含机制/数量级/边界，不以单点结论替代推理；引用来源必须存在于 `sources.json`。
4. 每次调整 `paths.json` 后运行 `node scripts/recompute-path-prereqs.mjs`，确保先修闭包与路径主题一致。
5. 季度复核 `agent-frontier.json` 的状态、`evidence` 与 `gap-audit.md` 的残余风险。

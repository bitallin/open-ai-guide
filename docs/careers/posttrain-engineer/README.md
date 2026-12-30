# 大模型后训练工程师职业指南 · 执行入口

状态：**参考手册与岗位指南均已完成**（职业指南 2026-12-26；岗位指南 10 篇 / 22 章 / 80 页，2026-12-30）· 范围：岗位能力建模、学习路径、面试体系、研究前沿、知识缺口补齐、站点集成与 Guide 正文建设。

## 目标

把站内「大模型后训练工程师」从一条岗位路径升级为完整职业指南与在线技术书：岗位全景、49 项能力、知识树、技术演进、先修图、多基础学习路线、能力矩阵、学习成果、36 题面试体系与 10 个研究前沿；所有知识复用全站唯一主题，Guide 主线不复制原子正文。

## 文档地图

| 文件 | 用途 |
| --- | --- |
| [guide-plan.md](guide-plan.md) | 逆向教学设计、10 篇 22 章 80 页课程地图与验收约定 |
| [guide-progress.md](guide-progress.md) | 完成记录、术语约定、质量门禁与维护规则 |
| [guide-coverage.md](guide-coverage.md) | 逐页统计与 49 能力 / 82 主题 / 36 面试题 / 10 前沿覆盖（脚本生成） |
| [guide-final-report.md](guide-final-report.md) | 岗位指南最终报告：规模、四视角审校、验收证据、残余缺口与维护规则 |
| [guide-spec.json](guide-spec.json) | 80 页机器可读规格（slug、标题、摘要、atoms、outcomes） |
| [guide-brief.md](guide-brief.md) | 分篇写作简报：硬约束、风格、引用与一致性约定 |
| [final-report.md](final-report.md) | 职业指南数据、页面与能力的验收报告 |
| [coverage.md](coverage.md) | 49 项能力 × 82 个主题、8 阶段、36 面试题与 10 前沿覆盖清单 |
| [设计文档 23](../../design/23-posttrain-career-guide.md) | 职业指南数据模型、页面结构、校验、缺口补齐与设计取舍 |
| `../../../output/guide-report-posttrain.json` | 机器可读逐页报告与覆盖映射 |
| `../../../output/career-posttrain-report.json` | 职业指南数据校验报告 |

## 站点入口

- `/guides/posttrain-engineer/`：完整在线技术书（10 篇 / 22 章 / 80 页，2026-12-30 上线）
- `/careers/`：重定向到 `/guides/` 岗位指南库
- `/careers/posttrain-engineer/`：参考手册（岗位全景、能力模型、知识树、演进、先修、路线、矩阵、成果、面试、前沿、证据）
- `/paths/posttraining/`：6 个核心阶段、进阶与前沿组、16 道面试重点
- `/learn/`、`/storylines/`：唯一知识正文与演进主线
- `/practice/`：小型 GPT 与可恢复 Agent 离线实验，作为后训练 Guide 的先修实践入口

## 验证命令

```bash
npm run career:posttrain:check
npm run guide:report:posttrain
npm run guide:lint:posttrain
npm run guide:check
npm run check
npm run build
npm test
CHROMIUM_PATH=/path/to/chromium npm run test:browser
```

## 维护规则

1. 修改 Guide 页面后运行 `npm run guide:lint:posttrain`、`node scripts/guide-report.mjs --role posttrain-engineer --strict`、`npm run guide:check`，并同步 `books.json`、页数断言与浏览器读数。
2. 能力或主题变化时同步 `src/data/careers/posttrain-*.json`、`paths.json` 与 `/learn/` 唯一原子正文；新增前沿必须补 2024+ 来源、开放问题与观察信号。
3. 页面 slug 发布后不改名；确需改名时同步 manifest、测试与重定向并检查旧链接。
4. 每季度按 `posttrain-frontier.json` 复核第 8–9 篇；新增外链优先对齐 `sources.json`，不编造论文、数字或案例。
5. 面试题与综合挑战答案会随行业实践变化；更新时保持 49 项能力、82 个主题、36 道题、10 个前沿的覆盖门禁。

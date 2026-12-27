# 数学与 AI 基础理论研究员职业指南

这是全站第十六份完整职业指南，面向「数学与 AI 基础理论研究员」（AI Foundations Researcher · Mathematical Foundations of AI）。它把全站唯一知识主题组织成能力模型、8 阶段学习路线、36 题面试体系、10 个前沿专题与 32 条官方岗位证据，并与 `foundations` 岗位路径及六个领域知识地图互链。

## 快速入口

- 站点目录：`/careers/math-ai-foundations/`（11 个章节）
- 岗位路径：`/paths/foundations/`
- 数据：`src/data/careers/mathai-{profile,model,learning,evolution,frontier}.json` 与 `mathai-interview/*.json`
- 校验/配置：`src/lib/careers-mathai.ts`、`src/lib/career-core.ts`（新增 `mathaiOwns` 边界键）
- 校验脚本：`node scripts/career-mathai-report.mjs --strict`、`node scripts/career-mathai-coverage.mjs`
- 测试：`tests/career-mathai.test.mjs`、`tests/browser.mjs`（新增 mathai 块与 320px 检查）
- 设计文档：[`docs/design/33-math-ai-foundations-career-guide.md`](../../design/33-math-ai-foundations-career-guide.md)

## 规模与结构

- 能力模型：8 个能力领域 / 16 个模块 / 48 项能力（`MAI-C01`–`MAI-C48`）
- 重要度：必学 26 / 重点 19 / 进阶 3 / 选修 0
- 知识：47 个去重职业主题 / 220 个关联单元（来自全站 234 主题 / 1,076 单元知识库）
- 依赖图：97 条能力依赖（57 硬 / 40 软），无环且不违反 8 阶段顺序
- 学习体系：S0–S7 八个阶段、5 条背景路线、15 题起点诊断、4 条路由、6 个综合剧本
- 面试：6 类 × 6 题 = 36 题；14 题含显式公式（display KaTeX），6 道 D 类推导全部含手算/推导；36 题全部被能力引用
- 演进：6 个阶段（E1–E6）、4 条并行主线、7 条阅读方法
- 前沿：10 个专题（6 mainstream / 4 pilot），每项含证据、开放问题、信号、练习、能力/主题映射；6 步学习回路与 5 条信息源
- 证据：32 条 A 级官方岗位原文（OpenAI 4、Anthropic 4、Google DeepMind 4、NVIDIA 4、Cohere 2、Thinking Machines 2、Salesforce 1、Amazon 2、上海人工智能实验室 5、ByteDance（字节跳动） 1、ByteDance Seed 3）

## 文档

- [PLAN.md](PLAN.md)：执行计划与验收门禁
- [tasks.json](tasks.json)：细粒度任务与持久化进度
- [research-log.md](research-log.md)：调研方法、32 条岗位证据、从证据到模型归纳、31 条新增来源与研究限制
- [gap-audit.md](gap-audit.md)：知识缺口审计、3 新主题/12 新单元与补齐后状态
- [coverage.md](coverage.md)：自动生成的能力/主题/阶段/路线/题号覆盖清单
- [qa-log.md](qa-log.md)：理论检查、知识校验、测试、构建、浏览器与部署抽查证据
- [final-report.md](final-report.md)：覆盖结论、验收证据、剩余缺口与维护规则

## 维护规则

1. 修改能力/主题/题号/路线后运行 `npm run career:mathai:report` 与 `npm run career:mathai:check`，并检查 `coverage.md` diff。
2. 新增知识页后运行 `theory-report --domain foundations --strict --write-coverage`、`knowledge-report`、`docs:sync`，确保主题/单元/来源/路径计数同步。
3. 前沿/招聘证据按季度复核 URL、岗位状态与日期；预印本与同行评议/官方报告分开标注，不把公司特定条件写成行业硬门槛。
4. 面试题若改 formula 字段，运行构建后执行 `node --experimental-strip-types --test tests/career-mathai.test.mjs`，确认 `.katex-error` 为 0 且 display 公式数=14。

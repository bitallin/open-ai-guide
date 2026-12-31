# 推理优化工程师岗位指南 · 建设进度

- 更新：2026-12-31
- 状态：**已完成**（10 篇 / 26 章 / 83 页；55/55 能力、43/43 主题、36/36 面试题、10/10 前沿；自动验收通过）
- 目标：在既有职业模型（`src/data/careers/inference-*.json`）之上，交付一本从入门到专家的完整在线技术书。

## 阶段记录

| 阶段 | 状态 | 说明 |
| --- | --- | --- |
| 调研与职业模型 | 已完成（2026-12-26 资产） | 30 条 A 级岗位证据、55 能力、43 主题、36 面试题、10 前沿、研究日志 |
| 课程设计与 spec | 已完成 | `guide-plan.md`、`guide-brief.md`、`guide-spec.json`（83 页） |
| 清单与公共配置 | 已完成 | `books.json` 第 11 本书；`guide-report.mjs`、package scripts |
| 第 1 篇（5 页） | 已完成 | 岗位定义、一天、演进主线、三本账、阅读地图 |
| 第 2 篇（9 页） | 已完成 | 负载、SLO、排队、prefill/decode、显存、Roofline、基准、trace、剖析 |
| 第 3 篇（8 页） | 已完成 | GPU 微架构、异构、数值、Attention/GEMM/MoE 内核、Decode KV 布局、CUDA Graph、自动调优 |
| 第 4 篇（6 页） | 已完成 | KV 布局、分页、前缀复用、压缩、分层、生命周期 |
| 第 5 篇（8 页） | 已完成 | 连续批处理、chunked prefill、抢占、引擎生命周期、显存预算、结构化输出、选型、调优 |
| 第 6 篇（8 页） | 已完成 | 映射/校准、GPTQ/AWQ、W8A8/FP8/KV、FP4、稀疏/蒸馏、收益、质量门禁、确定性 |
| 第 7 篇（8 页） | 已完成 | 投机理论、草稿家族、生产经济、高效注意力、长上下文、推理模型、多模态、Agentic |
| 第 8 篇（9 页） | 已完成 | TP/PP/EP、PD 配比、MoE、KV 传输、路由、弹性、多模型/LoRA、故障域、Kimi K2 案例 |
| 第 9 篇（8 页） | 已完成 | 过载、容量、TCO/能源、冷启动、故障、可观测、隔离/机密、硬件选型 |
| 第 10 篇（14 页） | 已完成 | 前沿地图与 5 组前沿页、4 页面试、2 个综合挑战、成长与写作 |
| 集成与测试 | 已完成 | 报告脚本、npm scripts、SVG 地图、catalog、Guide 测试与浏览器检查 |
| 全书审校与验收 | 已完成 | 四视角审校、数值复算与修正、构建/测试、最终报告 |

## 一致性与审校记录

- 贯穿案例：Aurora 平台 / Atlas 模型族（8B/70B/MoE/Reasoner/VL）；硬件锚点 H100 SXM。
- 统一数字：Atlas-8B KV 128 KiB/token；Atlas-70B KV 320 KiB/token；H100 BF16 989 TFLOP/s、3.35 TB/s、拐点约 295 FLOP/B。
- 审校中修正的典型问题：SLO goodput 比例/速率口径与分母；容量规划 100K KV 与 1.44 TiB 换算；过载案例的准入利用率；TP 每层 all-reduce 免费次数与通信字节；Prefill 因果注意力公式；PD 4K token 计数；多模态“9 倍”表述；Agent 增量 prefill 漏算权重项；200K KV 容量；前端显示 4-bit 权重；D06 PD 输入翻倍后副本数；前沿页 prefill 下界。
- 外部链接：102 个唯一 URL，全部可在 `src/data/knowledge/sources.json` 找到；不编造来源。
- 每页：1 个 Insight、≥3 个 H2、Warning/Compare、Reflection、Exercise、FurtherReading；正文 1400–2300 汉字；至少 2 tables/figures/formulas/code 之一。

## 最终验收记录（2026-12-31）

- 页面 lint：`GUIDE_ROLE=inference-engineer node scripts/guide-page-lint.mjs --all`，83/83 通过。
- 结构与覆盖报告：`node scripts/guide-report.mjs --role inference-engineer --strict --write`，10 篇 / 26 章 / 83 页、153,734 汉字、平均 1,852、约 685 分钟；55/55 能力、43/43 主题、36/36 面试题、10/10 前沿；问题 0、提示 0。
- 构建：`npm run build` 成功，2,565 个 HTML，Pagefind 索引完成。
- 测试：`npm run guide:check` 25/25；`npm run check` 0 errors / 0 warnings；`npm test` 175/175；`npm run test:browser` 通过。
- 额外检查：构建后推理页面 KaTeX error 0；站内链接 0 断链；102 个外部 URL 中 101 个 HTTP 200、1 个 ACM DOI 返回 403（自动请求受限）。
- 最终报告：[guide-final-report.md](guide-final-report.md)。

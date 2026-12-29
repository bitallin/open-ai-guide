# 执行进度 · 大模型预训练工程师岗位指南（Guide）

- 更新时间：2026-12-29（最终）
- 当前阶段：**全部 86 页正文、集成、四视角审校、自动与浏览器验收及 87 端口发布完成**
- 状态图例：`done` 已完成初稿 / `review` 已审校 / `todo` 未开始

## 阶段

- [x] P0 调研回看、逆向课程设计、`guide-plan.md`
- [x] P1 `books.json` 86 页清单（10 篇 / 22 章）
- [x] P2 第 1–3 篇（21 页）
- [x] P3 第 4 篇（27 页）
- [x] P4 第 5–6 篇（14 页）
- [x] P5 第 7–8 篇（12 页）
- [x] P6 第 9–10 篇（12 页）
- [x] P7 `guide-report.mjs --role pretraining-engineer`、`guide:check` 与测试更新
- [x] P8 全书审校、四视角报告、构建/测试/浏览器验收与 87 端口发布

## 页面清单（86 页）

| # | slug | 篇 | 页 | 汉字 | 状态 |
| ---: | --- | --- | --- | ---: | --- |
| 1 | what-is-pretraining-engineer | 入门 · 岗位认知 | 什么是大模型预训练工程师 | 2523 | review |
| 2 | a-day-in-pretraining | 入门 · 岗位认知 | 预训练工程师的一天 | 2443 | review |
| 3 | pretraining-history | 入门 · 岗位认知 | 从 Transformer 到多目标缩放：技术演进主线 | 2009 | review |
| 4 | pretraining-principles | 入门 · 岗位认知 | 第一性原理：把训练变成可证伪的工程 | 2251 | review |
| 5 | how-to-read-this-book | 入门 · 岗位认知 | 阅读地图、贯穿案例与学习路线 | 1884 | review |
| 6 | language-modeling-objective | 基础 · 必要的训练科学语言 | 语言建模目标：交叉熵、困惑度与 bits-per-byte | 1631 | review |
| 7 | probability-and-uncertainty | 基础 · 必要的训练科学语言 | 概率、估计与不确定性 | 1913 | review |
| 8 | backprop-and-optimization-basics | 基础 · 必要的训练科学语言 | 反向传播、梯度与优化器 | 1420 | review |
| 9 | experiment-design-basics | 基础 · 必要的训练科学语言 | 实验设计、因果与统计推断 | 1934 | review |
| 10 | transformer-anatomy-basics | 基础 · 必要的训练科学语言 | Transformer 解剖：注意力、残差与归一化 | 1452 | review |
| 11 | gpu-performance-basics | 基础 · 必要的训练科学语言 | GPU、显存层次与 Roofline | 1446 | review |
| 12 | distributed-training-basics | 基础 · 必要的训练科学语言 | 数据、张量、流水线与通信原语 | 1545 | review |
| 13 | data-pipeline-basics | 基础 · 必要的训练科学语言 | 从原始文本到训练批次 | 1914 | review |
| 14 | scaling-laws-theory | 核心理论 · 训练配方的科学 | Scaling Laws：从 Kaplan 到多目标缩放 | 1977 | review |
| 15 | attention-and-block-theory | 核心理论 · 训练配方的科学 | 注意力变体、块结构与稳定性设计 | 1565 | review |
| 16 | position-and-long-context-theory | 核心理论 · 训练配方的科学 | 位置编码、长度外推与长上下文 | 1699 | review |
| 17 | moe-theory | 核心理论 · 训练配方的科学 | MoE：稀疏路由、负载均衡与缩放 | 1762 | review |
| 18 | data-mixture-theory | 核心理论 · 训练配方的科学 | 数据质量、去重与配比理论 | 2459 | review |
| 19 | optimization-dynamics-theory | 核心理论 · 训练配方的科学 | 优化动态、临界批大小与稳定性 | 1956 | review |
| 20 | training-system-physics | 核心理论 · 训练配方的科学 | 训练系统物理：显存、通信、气泡与 MFU | 1371 | review |
| 21 | evaluation-science | 核心理论 · 训练配方的科学 | 预训练评估科学：损失、能力与不确定性 | 2116 | review |
| 22 | attention-kv-engineering | 关键技术 · 训练配方的子系统 | 注意力实现、KV 结构与长上下文效率 | 1537 | review |
| 23 | transformer-block-recipes | 关键技术 · 训练配方的子系统 | 块结构配方：归一化、FFN、初始化与稳定性 | 1407 | review |
| 24 | long-context-engineering | 关键技术 · 训练配方的子系统 | 长上下文工程：RoPE 扩展、数据课程与并行 | 1822 | review |
| 25 | moe-training-recipes | 关键技术 · 训练配方的子系统 | MoE 训练配方：路由、均衡与专家并行 | 1787 | review |
| 26 | efficient-and-alternative-architectures | 关键技术 · 训练配方的子系统 | 线性/混合、稀疏与扩散语言模型 | 2076 | review |
| 27 | tokenizer-design-and-evaluation | 关键技术 · 训练配方的子系统 | 分词器设计、词表与评估 | 1797 | review |
| 28 | data-sourcing-and-governance | 关键技术 · 训练配方的子系统 | 语料来源、许可、隐私与治理 | 2150 | review |
| 29 | quality-filtering-and-dedup | 关键技术 · 训练配方的子系统 | 清洗、质量过滤与去重 | 1879 | review |
| 30 | decontamination-and-benchmarks | 关键技术 · 训练配方的子系统 | 基准污染：检测、审计与防护 | 1830 | review |
| 31 | data-mixture-and-curriculum | 关键技术 · 训练配方的子系统 | 数据配比、课程与退火 | 1750 | review |
| 32 | synthetic-data | 关键技术 · 训练配方的子系统 | 合成数据：生成、验证与崩溃风险 | 2033 | review |
| 33 | packed-data-pipeline | 关键技术 · 训练配方的子系统 | 打包、文档边界与可重放数据流 | 1821 | review |
| 34 | optimizer-recipes | 关键技术 · 训练配方的子系统 | 优化器配方：AdamW、Adafactor 与 Muon | 1565 | review |
| 35 | lr-schedules-and-batching | 关键技术 · 训练配方的子系统 | 学习率日程、批大小与梯度累积 | 1707 | review |
| 36 | low-precision-training | 关键技术 · 训练配方的子系统 | 低精度训练：BF16、FP8 与 FP4 | 1682 | review |
| 37 | numerical-verification | 关键技术 · 训练配方的子系统 | 数值验证：溢出、累加精度与长尾能力 | 1618 | review |
| 38 | stability-monitoring-and-spikes | 关键技术 · 训练配方的子系统 | 稳定性监控、loss spike 与回滚 | 1723 | review |
| 39 | parallelism-strategies | 关键技术 · 训练配方的子系统 | 并行策略组合：DP/FSDP、TP、PP、CP 与 EP | 1308 | review |
| 40 | memory-and-recomputation | 关键技术 · 训练配方的子系统 | 显存分解、激活重计算与卸载 | 1428 | review |
| 41 | communication-and-topology | 关键技术 · 训练配方的子系统 | 集合通信、拓扑与重叠 | 1340 | review |
| 42 | performance-and-mfu | 关键技术 · 训练配方的子系统 | 性能归因、MFU、goodput 与成本 | 1529 | review |
| 43 | training-frameworks-and-reliability | 关键技术 · 训练配方的子系统 | 训练框架、检查点与集群容错 | 1742 | review |
| 44 | validation-design | 关键技术 · 训练配方的子系统 | 验证集设计、监控与曲线诊断 | 1609 | review |
| 45 | downstream-evaluation | 关键技术 · 训练配方的子系统 | 下游评测：基准、提示与方差 | 1522 | review |
| 46 | contamination-audit | 关键技术 · 训练配方的子系统 | 污染审计与评测有效性 | 1709 | review |
| 47 | training-report-and-reproducibility | 关键技术 · 训练配方的子系统 | 训练报告、复现与检查点移交 | 1632 | review |
| 48 | technical-evidence-and-decisions | 关键技术 · 训练配方的子系统 | 证据评估、技术选型与决策备忘录 | 1655 | review |
| 49 | build-tokenizer-and-data | 工程实现 · 从零搭建 Atlas 训练栈 | 实现分词器训练与可重放数据管线 | 1359 | review |
| 50 | build-minimal-transformer | 工程实现 · 从零搭建 Atlas 训练栈 | 实现最小 decoder-only Transformer | 1294 | review |
| 51 | build-training-loop | 工程实现 · 从零搭建 Atlas 训练栈 | 实现训练循环：优化、混合精度与监控 | 1242 | review |
| 52 | build-checkpoint-resume | 工程实现 · 从零搭建 Atlas 训练栈 | 实现分片检查点与确定性恢复 | 1306 | review |
| 53 | build-scaling-lab | 工程实现 · 从零搭建 Atlas 训练栈 | 实现多尺度消融与缩放拟合工具 | 1419 | review |
| 54 | build-eval-harness | 工程实现 · 从零搭建 Atlas 训练栈 | 实现评估、去污染与报告流水线 | 1177 | review |
| 55 | build-pretraining-blueprint | 工程实现 · 从零搭建 Atlas 训练栈 | 集成蓝图：组装 Atlas v1 训练栈 | 1530 | review |
| 56 | production-observability | 生产实践 · 大规模训练运行与交付 | 训练可观测性：指标、看板与告警 | 1517 | review |
| 57 | incident-response | 生产实践 · 大规模训练运行与交付 | 训练事故响应与无责复盘 | 1634 | review |
| 58 | checkpoint-recovery-dr | 生产实践 · 大规模训练运行与交付 | 检查点、故障恢复与灾备演练 | 1547 | review |
| 59 | cost-and-capacity | 生产实践 · 大规模训练运行与交付 | 算力预算、成本归因与容量规划 | 1151 | review |
| 60 | data-governance-compliance | 生产实践 · 大规模训练运行与交付 | 数据合规、隐私与审计留存 | 2002 | review |
| 61 | release-and-handoff | 生产实践 · 大规模训练运行与交付 | 基座发布、Go/No-Go 与检查点移交 | 1399 | review |
| 62 | cross-team-collaboration | 生产实践 · 大规模训练运行与交付 | 跨团队协作、接口与决策记录 | 1772 | review |
| 63 | scaling-experiments-at-scale | 高级进阶 · 规模与阶段的设计 | 多尺度实验、拟合与外推 | 1648 | review |
| 64 | long-context-at-scale | 高级进阶 · 规模与阶段的设计 | 长上下文扩展：8K 到 256K 的系统配方 | 1467 | review |
| 65 | moe-at-scale | 高级进阶 · 规模与阶段的设计 | 大规模 MoE：专家并行、通信与均衡 | 1460 | review |
| 66 | midtraining-and-annealing | 高级进阶 · 规模与阶段的设计 | Mid-training 与退火：基座能力的第二阶段 | 1729 | review |
| 67 | pretraining-to-posttraining | 高级进阶 · 规模与阶段的设计 | 预训练—后训练接口与检查点契约 | 1708 | review |
| 68 | multimodal-pretraining-transfer | 高级进阶 · 规模与阶段的设计 | 领域与多模态预训练迁移 | 1588 | review |
| 69 | loss-spike-forensics | 专家专题 · 深水区 | loss spike 取证：从信号到根因 | 1682 | review |
| 70 | fp8-fp4-production | 专家专题 · 深水区 | FP8 生产化与 FP4 早期验证 | 1384 | review |
| 71 | muon-and-new-optimizers | 专家专题 · 深水区 | Muon 类优化器：机制、收益与风险 | 1397 | review |
| 72 | data-wall-economics | 专家专题 · 深水区 | 数据墙：重复、合成与边际收益 | 1748 | review |
| 73 | evaluation-validity-deep | 专家专题 · 深水区 | 评测有效性、污染与统计争议 | 1816 | review |
| 74 | cluster-failures-at-scale | 专家专题 · 深水区 | 万卡集群的故障、慢卡与值班 | 1392 | review |
| 75 | frontier-map | 研究前沿 · 正在变化的问题 | 2026 前沿地图：如何判断一项新进展 | 1848 | review |
| 76 | frontier-data-and-scaling | 研究前沿 · 正在变化的问题 | 前沿一：数据墙、多目标缩放与训练—后训练协同 | 1671 | review |
| 77 | frontier-optimization-and-precision | 研究前沿 · 正在变化的问题 | 前沿二：低精度与优化器稳定性 | 1336 | review |
| 78 | frontier-architecture-and-context | 研究前沿 · 正在变化的问题 | 前沿三：MoE 协同、长上下文与架构多元 | 1617 | review |
| 79 | frontier-reliability-and-evaluation | 研究前沿 · 正在变化的问题 | 前沿四：可靠性、自动化内核与评估科学 | 1568 | review |
| 80 | interview-map | 面试与综合挑战 | 面试地图：六类题、评分维度与答题结构 | 1511 | review |
| 81 | interview-foundations | 面试与综合挑战 | 基础与原理题：F01–F06、P01–P06 | 2046 | review |
| 82 | interview-derivations | 面试与综合挑战 | 推导与估算题：D01–D06 | 1321 | review |
| 83 | interview-scenarios | 面试与综合挑战 | 场景与追问题：S01–S06、FU01–FU06 | 2339 | review |
| 84 | interview-system-design | 面试与综合挑战 | 系统设计题：SD01–SD06 | 1695 | review |
| 85 | capstone-challenges | 面试与综合挑战 | 六个综合挑战 | 1664 | review |
| 86 | career-growth | 面试与综合挑战 | 成长路线、作品集与技术判断 | 1927 | review |

## 自动验收快照

- `node scripts/guide-report.mjs --role pretraining-engineer --strict --write`：86 页、144,839 汉字（平均 1,684 字/页，约 551 分钟）、35/35 能力、78/78 职业主题、36/36 面试题、10/10 前沿；结构问题 0、提示 0。
- `npm run guide:check`：11/11 通过（manifest、原子、四本书 73/69/80/86 页、必需组件、构建页结构与 catalog）。
- `npm run check`：0 errors、0 warnings（345 files，48 hints）。
- `npm run build`：1,930 页构建成功（Pagefind 与 sitemap 正常）。
- `npm test`：161/161 通过（含全站内部链接与锚点、搜索、渲染、职业指南与知识图谱回归）。
- `CHROMIUM_PATH=/root/.cache/ms-playwright/chromium-1148/chrome-linux/chrome npm run test:browser`：通过（桌面与 320px 窄屏；四本书目录/进度、术语浮层、Mermaid、KaTeX、代码复制、阅读位置、axe 0 violations）。
- 87 端口：备份 `output/lan/previous-1798534648` 后同步 `dist/`；`/guides/pretraining-engineer/` 200 且含“10 篇 · 22 章 · 86 页”，86/86 页面 HTTP 200；其余三本指南仍 200；`catalog.json` 含书 1 条 + 页面 86 条（`pages: 86`）；未知路径 404。

## 一致性备注

- 贯穿案例：Meridian Lab 的 Atlas 基座计划（v0 120M 教学模型 → v1 7B → v2 数据重建 → v3 128K → v4 MoE+FP8 → v5 发布交接 → v6 路线图）；所有业务数字标注“教学示意”。
- 每页结构：Insight + 3–7 个二级小节 + 至少一个例子/代码/公式/图表 + Warning 或 Compare + Reflection + Exercise + FurtherReading；正文 1,151–2,523 汉字。
- 外部链接：60 个唯一 URL 全部对齐 `src/data/knowledge/sources.json` 的规范 URL；预印本与工程材料标注证据等级或“教学示意”。
- 内部衔接：知识正文唯一归属在 `/learn/` 原子页；本书用 `topic:` 与 `<AtomRef>` 链接不复制；与后训练/对齐指南在 `pretraining-to-posttraining` 明确检查点契约边界。
- 审校修复：`eval_every` 未定义参数、3 页低于字数下限、2 页 TOC 少于 3 节、正文裸 `<` 导致的 MDX 解析失败、8 处数学模式中文导致的 KaTeX 告警、7 个未对齐来源库的外部链接、`fnd.dl.diffusion` 主题漏覆盖。

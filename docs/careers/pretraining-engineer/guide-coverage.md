# 大模型预训练工程师指南 · 覆盖与质量报告

- 生成时间：2026-12-29
- 规模：10 篇 / 22 章 / 86 页；正文 144,839 个汉字（约 551 分钟）
- 平均每页：1684 个汉字
- 能力覆盖：35/35（按页面 atoms 与能力主题映射）
- 职业主题覆盖：78/78（78 个能力主题）
- 面试题覆盖：36/36（按题目主题映射到页面 atoms）
- 前沿覆盖：10/10
- 结构问题：0；提示：0

## 逐页清单

| # | 篇 | 章 | 页 | slug | 汉字 | atoms | 图 | 代码 | 表 | 公式 |
| ---: | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 入门 · 岗位认知 | 认识这个岗位 | 什么是大模型预训练工程师 | `what-is-pretraining-engineer` | 2523 | 5 | 0 | 0 | 2 | 2 |
| 2 | 入门 · 岗位认知 | 认识这个岗位 | 预训练工程师的一天 | `a-day-in-pretraining` | 2443 | 5 | 0 | 0 | 2 | 0 |
| 3 | 入门 · 岗位认知 | 演进与阅读地图 | 从 Transformer 到多目标缩放：技术演进主线 | `pretraining-history` | 2009 | 6 | 1 | 1 | 1 | 0 |
| 4 | 入门 · 岗位认知 | 演进与阅读地图 | 第一性原理：把训练变成可证伪的工程 | `pretraining-principles` | 2251 | 5 | 1 | 1 | 1 | 0 |
| 5 | 入门 · 岗位认知 | 演进与阅读地图 | 阅读地图、贯穿案例与学习路线 | `how-to-read-this-book` | 1884 | 4 | 1 | 1 | 3 | 0 |
| 6 | 基础 · 必要的训练科学语言 | 数学、优化与实验 | 语言建模目标：交叉熵、困惑度与 bits-per-byte | `language-modeling-objective` | 1631 | 5 | 0 | 0 | 1 | 5 |
| 7 | 基础 · 必要的训练科学语言 | 数学、优化与实验 | 概率、估计与不确定性 | `probability-and-uncertainty` | 1913 | 4 | 0 | 0 | 1 | 2 |
| 8 | 基础 · 必要的训练科学语言 | 数学、优化与实验 | 反向传播、梯度与优化器 | `backprop-and-optimization-basics` | 1420 | 5 | 0 | 2 | 0 | 5 |
| 9 | 基础 · 必要的训练科学语言 | 数学、优化与实验 | 实验设计、因果与统计推断 | `experiment-design-basics` | 1934 | 5 | 0 | 0 | 1 | 1 |
| 10 | 基础 · 必要的训练科学语言 | 模型与系统 | Transformer 解剖：注意力、残差与归一化 | `transformer-anatomy-basics` | 1452 | 4 | 0 | 0 | 2 | 7 |
| 11 | 基础 · 必要的训练科学语言 | 模型与系统 | GPU、显存层次与 Roofline | `gpu-performance-basics` | 1446 | 5 | 0 | 0 | 1 | 2 |
| 12 | 基础 · 必要的训练科学语言 | 模型与系统 | 数据、张量、流水线与通信原语 | `distributed-training-basics` | 1545 | 5 | 0 | 0 | 1 | 1 |
| 13 | 基础 · 必要的训练科学语言 | 数据供应 | 从原始文本到训练批次 | `data-pipeline-basics` | 1914 | 4 | 1 | 3 | 0 | 0 |
| 14 | 核心理论 · 训练配方的科学 | 规模、结构与数据 | Scaling Laws：从 Kaplan 到多目标缩放 | `scaling-laws-theory` | 1977 | 6 | 0 | 0 | 1 | 4 |
| 15 | 核心理论 · 训练配方的科学 | 规模、结构与数据 | 注意力变体、块结构与稳定性设计 | `attention-and-block-theory` | 1565 | 4 | 0 | 0 | 1 | 4 |
| 16 | 核心理论 · 训练配方的科学 | 规模、结构与数据 | 位置编码、长度外推与长上下文 | `position-and-long-context-theory` | 1699 | 4 | 0 | 0 | 0 | 3 |
| 17 | 核心理论 · 训练配方的科学 | 规模、结构与数据 | MoE：稀疏路由、负载均衡与缩放 | `moe-theory` | 1762 | 4 | 0 | 0 | 0 | 2 |
| 18 | 核心理论 · 训练配方的科学 | 规模、结构与数据 | 数据质量、去重与配比理论 | `data-mixture-theory` | 2459 | 5 | 0 | 0 | 3 | 0 |
| 19 | 核心理论 · 训练配方的科学 | 优化、系统与评估 | 优化动态、临界批大小与稳定性 | `optimization-dynamics-theory` | 1956 | 5 | 0 | 0 | 2 | 1 |
| 20 | 核心理论 · 训练配方的科学 | 优化、系统与评估 | 训练系统物理：显存、通信、气泡与 MFU | `training-system-physics` | 1371 | 5 | 0 | 0 | 1 | 5 |
| 21 | 核心理论 · 训练配方的科学 | 优化、系统与评估 | 预训练评估科学：损失、能力与不确定性 | `evaluation-science` | 2116 | 5 | 0 | 0 | 2 | 0 |
| 22 | 关键技术 · 训练配方的子系统 | 架构与分词 | 注意力实现、KV 结构与长上下文效率 | `attention-kv-engineering` | 1537 | 4 | 0 | 2 | 1 | 2 |
| 23 | 关键技术 · 训练配方的子系统 | 架构与分词 | 块结构配方：归一化、FFN、初始化与稳定性 | `transformer-block-recipes` | 1407 | 4 | 0 | 2 | 1 | 2 |
| 24 | 关键技术 · 训练配方的子系统 | 架构与分词 | 长上下文工程：RoPE 扩展、数据课程与并行 | `long-context-engineering` | 1822 | 4 | 0 | 0 | 2 | 0 |
| 25 | 关键技术 · 训练配方的子系统 | 架构与分词 | MoE 训练配方：路由、均衡与专家并行 | `moe-training-recipes` | 1787 | 4 | 0 | 2 | 1 | 2 |
| 26 | 关键技术 · 训练配方的子系统 | 架构与分词 | 线性/混合、稀疏与扩散语言模型 | `efficient-and-alternative-architectures` | 2076 | 6 | 0 | 0 | 0 | 2 |
| 27 | 关键技术 · 训练配方的子系统 | 架构与分词 | 分词器设计、词表与评估 | `tokenizer-design-and-evaluation` | 1797 | 5 | 0 | 2 | 2 | 0 |
| 28 | 关键技术 · 训练配方的子系统 | 数据配方 | 语料来源、许可、隐私与治理 | `data-sourcing-and-governance` | 2150 | 4 | 0 | 0 | 2 | 0 |
| 29 | 关键技术 · 训练配方的子系统 | 数据配方 | 清洗、质量过滤与去重 | `quality-filtering-and-dedup` | 1879 | 4 | 0 | 0 | 0 | 0 |
| 30 | 关键技术 · 训练配方的子系统 | 数据配方 | 基准污染：检测、审计与防护 | `decontamination-and-benchmarks` | 1830 | 4 | 0 | 0 | 1 | 0 |
| 31 | 关键技术 · 训练配方的子系统 | 数据配方 | 数据配比、课程与退火 | `data-mixture-and-curriculum` | 1750 | 4 | 0 | 0 | 1 | 1 |
| 32 | 关键技术 · 训练配方的子系统 | 数据配方 | 合成数据：生成、验证与崩溃风险 | `synthetic-data` | 2033 | 5 | 1 | 1 | 1 | 0 |
| 33 | 关键技术 · 训练配方的子系统 | 数据配方 | 打包、文档边界与可重放数据流 | `packed-data-pipeline` | 1821 | 5 | 0 | 2 | 0 | 0 |
| 34 | 关键技术 · 训练配方的子系统 | 优化、数值与稳定性 | 优化器配方：AdamW、Adafactor 与 Muon | `optimizer-recipes` | 1565 | 4 | 0 | 2 | 2 | 2 |
| 35 | 关键技术 · 训练配方的子系统 | 优化、数值与稳定性 | 学习率日程、批大小与梯度累积 | `lr-schedules-and-batching` | 1707 | 4 | 0 | 0 | 0 | 3 |
| 36 | 关键技术 · 训练配方的子系统 | 优化、数值与稳定性 | 低精度训练：BF16、FP8 与 FP4 | `low-precision-training` | 1682 | 4 | 0 | 0 | 1 | 0 |
| 37 | 关键技术 · 训练配方的子系统 | 优化、数值与稳定性 | 数值验证：溢出、累加精度与长尾能力 | `numerical-verification` | 1618 | 4 | 0 | 0 | 2 | 0 |
| 38 | 关键技术 · 训练配方的子系统 | 优化、数值与稳定性 | 稳定性监控、loss spike 与回滚 | `stability-monitoring-and-spikes` | 1723 | 5 | 0 | 2 | 3 | 0 |
| 39 | 关键技术 · 训练配方的子系统 | 分布式与性能 | 并行策略组合：DP/FSDP、TP、PP、CP 与 EP | `parallelism-strategies` | 1308 | 4 | 0 | 2 | 1 | 0 |
| 40 | 关键技术 · 训练配方的子系统 | 分布式与性能 | 显存分解、激活重计算与卸载 | `memory-and-recomputation` | 1428 | 3 | 0 | 2 | 1 | 2 |
| 41 | 关键技术 · 训练配方的子系统 | 分布式与性能 | 集合通信、拓扑与重叠 | `communication-and-topology` | 1340 | 4 | 0 | 0 | 0 | 1 |
| 42 | 关键技术 · 训练配方的子系统 | 分布式与性能 | 性能归因、MFU、goodput 与成本 | `performance-and-mfu` | 1529 | 5 | 0 | 0 | 1 | 1 |
| 43 | 关键技术 · 训练配方的子系统 | 分布式与性能 | 训练框架、检查点与集群容错 | `training-frameworks-and-reliability` | 1742 | 4 | 0 | 0 | 1 | 0 |
| 44 | 关键技术 · 训练配方的子系统 | 评估与交付 | 验证集设计、监控与曲线诊断 | `validation-design` | 1609 | 4 | 0 | 0 | 1 | 0 |
| 45 | 关键技术 · 训练配方的子系统 | 评估与交付 | 下游评测：基准、提示与方差 | `downstream-evaluation` | 1522 | 4 | 0 | 0 | 2 | 1 |
| 46 | 关键技术 · 训练配方的子系统 | 评估与交付 | 污染审计与评测有效性 | `contamination-audit` | 1709 | 4 | 0 | 0 | 2 | 0 |
| 47 | 关键技术 · 训练配方的子系统 | 评估与交付 | 训练报告、复现与检查点移交 | `training-report-and-reproducibility` | 1632 | 4 | 0 | 2 | 1 | 0 |
| 48 | 关键技术 · 训练配方的子系统 | 评估与交付 | 证据评估、技术选型与决策备忘录 | `technical-evidence-and-decisions` | 1655 | 5 | 0 | 0 | 1 | 0 |
| 49 | 工程实现 · 从零搭建 Atlas 训练栈 | 从零实现核心部件 | 实现分词器训练与可重放数据管线 | `build-tokenizer-and-data` | 1359 | 5 | 0 | 8 | 1 | 0 |
| 50 | 工程实现 · 从零搭建 Atlas 训练栈 | 从零实现核心部件 | 实现最小 decoder-only Transformer | `build-minimal-transformer` | 1294 | 5 | 0 | 4 | 0 | 0 |
| 51 | 工程实现 · 从零搭建 Atlas 训练栈 | 从零实现核心部件 | 实现训练循环：优化、混合精度与监控 | `build-training-loop` | 1242 | 5 | 0 | 4 | 1 | 0 |
| 52 | 工程实现 · 从零搭建 Atlas 训练栈 | 从零实现核心部件 | 实现分片检查点与确定性恢复 | `build-checkpoint-resume` | 1306 | 5 | 0 | 6 | 1 | 0 |
| 53 | 工程实现 · 从零搭建 Atlas 训练栈 | 从零实现核心部件 | 实现多尺度消融与缩放拟合工具 | `build-scaling-lab` | 1419 | 5 | 0 | 4 | 1 | 1 |
| 54 | 工程实现 · 从零搭建 Atlas 训练栈 | 从零实现核心部件 | 实现评估、去污染与报告流水线 | `build-eval-harness` | 1177 | 5 | 0 | 8 | 0 | 0 |
| 55 | 工程实现 · 从零搭建 Atlas 训练栈 | 组装与验收 | 集成蓝图：组装 Atlas v1 训练栈 | `build-pretraining-blueprint` | 1530 | 5 | 1 | 3 | 1 | 0 |
| 56 | 生产实践 · 大规模训练运行与交付 | 运行与可靠性 | 训练可观测性：指标、看板与告警 | `production-observability` | 1517 | 5 | 0 | 2 | 1 | 0 |
| 57 | 生产实践 · 大规模训练运行与交付 | 运行与可靠性 | 训练事故响应与无责复盘 | `incident-response` | 1634 | 5 | 0 | 0 | 3 | 0 |
| 58 | 生产实践 · 大规模训练运行与交付 | 运行与可靠性 | 检查点、故障恢复与灾备演练 | `checkpoint-recovery-dr` | 1547 | 5 | 0 | 0 | 1 | 0 |
| 59 | 生产实践 · 大规模训练运行与交付 | 运行与可靠性 | 算力预算、成本归因与容量规划 | `cost-and-capacity` | 1151 | 5 | 0 | 0 | 1 | 1 |
| 60 | 生产实践 · 大规模训练运行与交付 | 交付与治理 | 数据合规、隐私与审计留存 | `data-governance-compliance` | 2002 | 5 | 1 | 1 | 1 | 0 |
| 61 | 生产实践 · 大规模训练运行与交付 | 交付与治理 | 基座发布、Go/No-Go 与检查点移交 | `release-and-handoff` | 1399 | 5 | 0 | 0 | 2 | 0 |
| 62 | 生产实践 · 大规模训练运行与交付 | 交付与治理 | 跨团队协作、接口与决策记录 | `cross-team-collaboration` | 1772 | 5 | 0 | 0 | 1 | 0 |
| 63 | 高级进阶 · 规模与阶段的设计 | 规模化设计 | 多尺度实验、拟合与外推 | `scaling-experiments-at-scale` | 1648 | 5 | 0 | 0 | 1 | 0 |
| 64 | 高级进阶 · 规模与阶段的设计 | 规模化设计 | 长上下文扩展：8K 到 256K 的系统配方 | `long-context-at-scale` | 1467 | 5 | 0 | 0 | 0 | 0 |
| 65 | 高级进阶 · 规模与阶段的设计 | 规模化设计 | 大规模 MoE：专家并行、通信与均衡 | `moe-at-scale` | 1460 | 5 | 0 | 0 | 1 | 0 |
| 66 | 高级进阶 · 规模与阶段的设计 | 训练生命周期 | Mid-training 与退火：基座能力的第二阶段 | `midtraining-and-annealing` | 1729 | 5 | 0 | 0 | 1 | 0 |
| 67 | 高级进阶 · 规模与阶段的设计 | 训练生命周期 | 预训练—后训练接口与检查点契约 | `pretraining-to-posttraining` | 1708 | 5 | 0 | 0 | 2 | 0 |
| 68 | 高级进阶 · 规模与阶段的设计 | 训练生命周期 | 领域与多模态预训练迁移 | `multimodal-pretraining-transfer` | 1588 | 5 | 0 | 0 | 0 | 0 |
| 69 | 专家专题 · 深水区 | 深水区专题 | loss spike 取证：从信号到根因 | `loss-spike-forensics` | 1682 | 4 | 1 | 1 | 1 | 0 |
| 70 | 专家专题 · 深水区 | 深水区专题 | FP8 生产化与 FP4 早期验证 | `fp8-fp4-production` | 1384 | 5 | 0 | 2 | 1 | 0 |
| 71 | 专家专题 · 深水区 | 深水区专题 | Muon 类优化器：机制、收益与风险 | `muon-and-new-optimizers` | 1397 | 4 | 0 | 0 | 1 | 2 |
| 72 | 专家专题 · 深水区 | 深水区专题 | 数据墙：重复、合成与边际收益 | `data-wall-economics` | 1748 | 5 | 0 | 0 | 1 | 0 |
| 73 | 专家专题 · 深水区 | 深水区专题 | 评测有效性、污染与统计争议 | `evaluation-validity-deep` | 1816 | 5 | 0 | 0 | 0 | 0 |
| 74 | 专家专题 · 深水区 | 深水区专题 | 万卡集群的故障、慢卡与值班 | `cluster-failures-at-scale` | 1392 | 5 | 0 | 0 | 0 | 2 |
| 75 | 研究前沿 · 正在变化的问题 | 前沿专题 | 2026 前沿地图：如何判断一项新进展 | `frontier-map` | 1848 | 4 | 0 | 0 | 2 | 0 |
| 76 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿一：数据墙、多目标缩放与训练—后训练协同 | `frontier-data-and-scaling` | 1671 | 6 | 0 | 0 | 2 | 0 |
| 77 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿二：低精度与优化器稳定性 | `frontier-optimization-and-precision` | 1336 | 5 | 0 | 0 | 1 | 0 |
| 78 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿三：MoE 协同、长上下文与架构多元 | `frontier-architecture-and-context` | 1617 | 6 | 0 | 0 | 1 | 0 |
| 79 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿四：可靠性、自动化内核与评估科学 | `frontier-reliability-and-evaluation` | 1568 | 6 | 0 | 0 | 0 | 0 |
| 80 | 面试与综合挑战 | 面试 | 面试地图：六类题、评分维度与答题结构 | `interview-map` | 1511 | 4 | 0 | 0 | 1 | 0 |
| 81 | 面试与综合挑战 | 面试 | 基础与原理题：F01–F06、P01–P06 | `interview-foundations` | 2046 | 6 | 0 | 0 | 0 | 0 |
| 82 | 面试与综合挑战 | 面试 | 推导与估算题：D01–D06 | `interview-derivations` | 1321 | 6 | 0 | 0 | 0 | 5 |
| 83 | 面试与综合挑战 | 面试 | 场景与追问题：S01–S06、FU01–FU06 | `interview-scenarios` | 2339 | 6 | 0 | 0 | 1 | 0 |
| 84 | 面试与综合挑战 | 面试 | 系统设计题：SD01–SD06 | `interview-system-design` | 1695 | 6 | 0 | 0 | 1 | 0 |
| 85 | 面试与综合挑战 | 综合挑战与成长 | 六个综合挑战 | `capstone-challenges` | 1664 | 5 | 0 | 0 | 1 | 0 |
| 86 | 面试与综合挑战 | 综合挑战与成长 | 成长路线、作品集与技术判断 | `career-growth` | 1927 | 4 | 0 | 0 | 2 | 0 |

## 35 项能力覆盖

| 能力 | 标题 | 领域 | 覆盖页面数 | 代表页面 |
| --- | --- | --- | ---: | --- |
| PT-C01 | 语言建模目标与信息论 | 数学、优化与训练科学 | 29 | `what-is-pretraining-engineer` `a-day-in-pretraining` `pretraining-history` |
| PT-C02 | 概率统计与不确定性 | 数学、优化与训练科学 | 3 | `probability-and-uncertainty` `experiment-design-basics` `validation-design` |
| PT-C03 | 反向传播、优化器与优化动态 | 数学、优化与训练科学 | 6 | `backprop-and-optimization-basics` `optimization-dynamics-theory` `optimizer-recipes` |
| PT-C04 | 实验设计、因果与统计推断 | 数学、优化与训练科学 | 10 | `pretraining-principles` `probability-and-uncertainty` `experiment-design-basics` |
| PT-C05 | 注意力机制、KV 结构与复杂度 | 模型架构、分词与规模设计 | 12 | `transformer-anatomy-basics` `attention-and-block-theory` `position-and-long-context-theory` |
| PT-C06 | Transformer 块、归一化与稳定性设计 | 模型架构、分词与规模设计 | 7 | `pretraining-history` `transformer-anatomy-basics` `attention-and-block-theory` |
| PT-C07 | 位置编码、长度外推与长上下文 | 模型架构、分词与规模设计 | 16 | `attention-and-block-theory` `position-and-long-context-theory` `attention-kv-engineering` |
| PT-C08 | MoE 路由、负载均衡与缩放 | 模型架构、分词与规模设计 | 14 | `pretraining-history` `transformer-anatomy-basics` `attention-and-block-theory` |
| PT-C09 | 高效序列建模与替代架构判断 | 模型架构、分词与规模设计 | 8 | `attention-and-block-theory` `position-and-long-context-theory` `attention-kv-engineering` |
| PT-C10 | 分词器设计、词表与评估 | 模型架构、分词与规模设计 | 5 | `scaling-laws-theory` `tokenizer-design-and-evaluation` `build-tokenizer-and-data` |
| PT-C11 | Scaling Laws 与算力/数据分配 | 模型架构、分词与规模设计 | 30 | `what-is-pretraining-engineer` `pretraining-history` `pretraining-principles` |
| PT-C12 | 语料来源、许可、隐私与治理 | 数据、配比与治理 | 22 | `what-is-pretraining-engineer` `a-day-in-pretraining` `pretraining-history` |
| PT-C13 | 清洗、去重、质量过滤与去污染 | 数据、配比与治理 | 34 | `what-is-pretraining-engineer` `a-day-in-pretraining` `pretraining-principles` |
| PT-C14 | 数据配比、课程与退火 | 数据、配比与治理 | 39 | `what-is-pretraining-engineer` `a-day-in-pretraining` `pretraining-principles` |
| PT-C15 | 合成数据、验证与模型崩溃风险 | 数据、配比与治理 | 21 | `pretraining-history` `how-to-read-this-book` `data-mixture-theory` |
| PT-C16 | 数据管线、打包与训练数据系统 | 数据、配比与治理 | 9 | `gpu-performance-basics` `distributed-training-basics` `data-pipeline-basics` |
| PT-C17 | 优化器、学习率调度与批大小 | 优化配方、数值与稳定性 | 19 | `a-day-in-pretraining` `backprop-and-optimization-basics` `optimization-dynamics-theory` |
| PT-C18 | 批次组织、序列打包与数据顺序 | 优化配方、数值与稳定性 | 20 | `a-day-in-pretraining` `distributed-training-basics` `data-pipeline-basics` |
| PT-C19 | 低精度训练与数值验证 | 优化配方、数值与稳定性 | 38 | `what-is-pretraining-engineer` `a-day-in-pretraining` `pretraining-history` |
| PT-C20 | 稳定性诊断、回滚与事故复盘 | 优化配方、数值与稳定性 | 44 | `what-is-pretraining-engineer` `a-day-in-pretraining` `pretraining-history` |
| PT-C21 | 分布式并行策略组合 | 分布式训练、硬件与性能 | 25 | `what-is-pretraining-engineer` `transformer-anatomy-basics` `distributed-training-basics` |
| PT-C22 | 显存管理、重计算与卸载 | 分布式训练、硬件与性能 | 17 | `distributed-training-basics` `position-and-long-context-theory` `training-system-physics` |
| PT-C23 | 集合通信、重叠与拓扑 | 分布式训练、硬件与性能 | 16 | `gpu-performance-basics` `distributed-training-basics` `moe-theory` |
| PT-C24 | GPU 性能模型、MFU 与成本 | 分布式训练、硬件与性能 | 13 | `gpu-performance-basics` `training-system-physics` `numerical-verification` |
| PT-C25 | 训练框架、集群容错与可观测性 | 分布式训练、硬件与性能 | 22 | `what-is-pretraining-engineer` `a-day-in-pretraining` `distributed-training-basics` |
| PT-C26 | 验证损失、缩放评估与曲线诊断 | 评估、交付与技术判断 | 42 | `what-is-pretraining-engineer` `a-day-in-pretraining` `pretraining-history` |
| PT-C27 | 下游评测、污染审计与不确定性 | 评估、交付与技术判断 | 29 | `what-is-pretraining-engineer` `a-day-in-pretraining` `pretraining-principles` |
| PT-C28 | 训练报告、复现与检查点移交 | 评估、交付与技术判断 | 28 | `what-is-pretraining-engineer` `a-day-in-pretraining` `pretraining-history` |
| PT-C29 | 研究证据评估与前沿采用判断 | 评估、交付与技术判断 | 19 | `pretraining-history` `how-to-read-this-book` `experiment-design-basics` |
| PT-C30 | 跨团队协作、风险与发布判断 | 评估、交付与技术判断 | 18 | `what-is-pretraining-engineer` `a-day-in-pretraining` `pretraining-history` |
| PT-C31 | 扩散、线性/混合与字节级架构判断 | 前沿与方向选择 | 11 | `attention-and-block-theory` `position-and-long-context-theory` `attention-kv-engineering` |
| PT-C32 | 新优化器、低精度与系统协同 | 前沿与方向选择 | 26 | `pretraining-principles` `distributed-training-basics` `scaling-laws-theory` |
| PT-C33 | 数据受限下的扩展策略 | 前沿与方向选择 | 36 | `what-is-pretraining-engineer` `pretraining-history` `pretraining-principles` |
| PT-C34 | 研究议程、复现与开放科学 | 前沿与方向选择 | 13 | `experiment-design-basics` `training-report-and-reproducibility` `technical-evidence-and-decisions` |
| PT-C35 | 领域与多模态预训练迁移 | 前沿与方向选择 | 1 | `multimodal-pretraining-transfer` |

## 10 个研究前沿覆盖

| 编号 | 专题 | 状态 | 覆盖页面数 | 代表页面 |
| --- | --- | --- | ---: | --- |
| RF1 | 数据墙与可持续数据扩展 | pilot | 36 | `what-is-pretraining-engineer` `pretraining-history` `pretraining-principles` |
| RF2 | 多目标 Scaling：训练、推理、时长与精度 | mainstream | 25 | `what-is-pretraining-engineer` `pretraining-history` `pretraining-principles` |
| RF3 | MoE 与系统协同设计 | mainstream | 17 | `pretraining-history` `attention-and-block-theory` `position-and-long-context-theory` |
| RF4 | 低精度训练：FP8 生产化与 FP4 早期验证 | pilot | 34 | `what-is-pretraining-engineer` `a-day-in-pretraining` `pretraining-history` |
| RF5 | 优化器与稳定性：Muon、QK-clip 与 MoE loss spike | pilot | 30 | `a-day-in-pretraining` `pretraining-history` `how-to-read-this-book` |
| RF6 | 长上下文训练系统与数据课程 | mainstream | 14 | `position-and-long-context-theory` `attention-kv-engineering` `long-context-engineering` |
| RF7 | 架构多元：线性/混合、稀疏注意力、字节模型与扩散 LM | watch | 11 | `attention-and-block-theory` `position-and-long-context-theory` `attention-kv-engineering` |
| RF8 | 预训练—后训练协同与 Mid-training | mainstream | 13 | `a-day-in-pretraining` `position-and-long-context-theory` `data-mixture-theory` |
| RF9 | 评估科学、污染审计与可复现 | mainstream | 31 | `what-is-pretraining-engineer` `a-day-in-pretraining` `pretraining-principles` |
| RF10 | 可靠性、自动化内核与训练运维 | pilot | 15 | `a-day-in-pretraining` `training-system-physics` `stability-monitoring-and-spikes` |

## 结构问题与提示

- 无结构问题

> 本报告由 `node scripts/guide-report.mjs --role pretraining-engineer --write` 生成；逐页明细、组件计数与能力映射见 `output/guide-report-pretraining.json`。

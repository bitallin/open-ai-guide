# 预训练工程师职业指南 · 覆盖清单

- 生成日期：2026-12-25
- 规模：7 能力领域 / 21 模块 / 35 项能力 / 78 个知识主题
- 说明：本文件由职业指南数据生成，用于逐项核对“能力 → 知识 → 阶段 → 检验 → 面试题”的覆盖。

## 1. 能力覆盖矩阵

| 能力 | 领域 | 分类 | 等级要求 L1–L4 | 阶段 | 知识主题数 | 检验任务 | 面试题 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| PT-C01 语言建模目标与信息论 | 数学、优化与训练科学 | must | 2/3/3/4 | S0 | 4 | 不查资料写出 NLL→PPL→bits-per-byte 的换算，解释为何不同词表的 PPL 不可直接比较，并给出一个公平比较方案。 | F01, D01, D02 |
| PT-C02 概率统计与不确定性 | 数学、优化与训练科学 | must | 1/2/3/3 | S0 | 3 | 给定两组各种子实验结果，说明为什么要看配对差与区间、何时需要多重比较校正，并给出可执行的报告格式。 | F06, S04 |
| PT-C03 反向传播、优化器与优化动态 | 数学、优化与训练科学 | must | 2/3/3/4 | S0 | 4 | 手推交叉熵对 logits 的梯度与 AdamW 偏差修正；用一次小规模实验说明 warmup 与 weight decay 对曲线的影响。 | F02, D01 |
| PT-C04 实验设计、因果与统计推断 | 数学、优化与训练科学 | must | 1/2/3/4 | S0 | 4 | 给出一个“新数据配方让小模型涨点”的三组以上对照方案，指出混杂、样本量与停止规则，并说明什么结果会推翻结论。 | F06, S04, FU03 |
| PT-C05 注意力机制、KV 结构与复杂度 | 模型架构、分词与规模设计 | must | 2/3/4/4 | S1 | 3 | 手算 7B 模型在 4K/32K 上下文下的 KV 缓存，并说明 GQA→MLA 各省了什么、可能损失什么。 | P01, D04, D06 |
| PT-C06 Transformer 块、归一化与稳定性设计 | 模型架构、分词与规模设计 | must | 2/3/4/4 | S1 | 3 | 对比 Pre-RMSNorm + SwiGLU 与原始 Post-LN 的梯度路径，说明为什么前者更易扩展；给出一个判断结构改动是否值得的消融方案。 | F03, P05 |
| PT-C07 位置编码、长度外推与长上下文 | 模型架构、分词与规模设计 | must | 1/2/3/4 | S1 | 3 | 解释 RoPE 频率在长度外推时为何失配；给定 8K→128K 目标，列出位置、数据、系统和评估四个维度的动作与失败信号。 | F04, S06, SD04 |
| PT-C08 MoE 路由、负载均衡与缩放 | 模型架构、分词与规模设计 | focus | 1/2/3/4 | S1 | 3 | 比较 top-1/top-2 与细粒度共享专家；说明辅助损失为何可能伤害模型质量，并能提出至少两种替代方案。 | P05, SD02, FU05 |
| PT-C09 高效序列建模与替代架构判断 | 模型架构、分词与规模设计 | advanced | 0/1/2/3 | S6 | 4 | 写一页架构评估备忘录：比较 Transformer 与混合 SSM、扩散 LM 在长上下文、复制/检索、训练吞吐与生态成熟度上的取舍。 | FU06, P01 |
| PT-C10 分词器设计、词表与评估 | 模型架构、分词与规模设计 | must | 2/3/3/4 | S1 | 4 | 用 bits-per-byte、fertility、序列长度和嵌入参数说明 32K/128K 词表的取舍；给出中文/代码场景的评估集与决策规则。 | F05, D02 |
| PT-C11 Scaling Laws 与算力/数据分配 | 模型架构、分词与规模设计 | must | 1/2/3/4 | S1 | 5 | 用 6ND 估算 7B 模型训练 1T token 的 FLOPs 与 H100 天数；讨论在推理量很大或数据只有 3T 时如何改动方案并说明假设。 | P02, D03, SD01, FU01, FU02 |
| PT-C12 语料来源、许可、隐私与治理 | 数据、配比与治理 | must | 1/2/3/4 | S2 | 4 | 为一个含网页、代码与书籍的 5T token 数据池画出数据血统与许可矩阵，说明 PII、版权、抓取合规和删除请求的处理边界。 | SD03, S03 |
| PT-C13 清洗、去重、质量过滤与去污染 | 数据、配比与治理 | must | 1/2/3/4 | S2 | 4 | 比较 MinHash/SimHash/后缀数组/语义去重的适用规模与风险；设计一个验证“去污染是否误删有用内容”的抽样协议。 | P04, SD03, FU04 |
| PT-C14 数据配比、课程与退火 | 数据、配比与治理 | must | 1/2/3/4 | S2 | 4 | 设计一个三阶段（主预训练/退火/mid-training）数据配方，并说明每阶段目标、数据比例、可比较基线以及如何防止数据顺序与学习率混淆。 | P03, S04, SD01 |
| PT-C15 合成数据、验证与模型崩溃风险 | 数据、配比与治理 | focus | 0/1/2/3 | S2 | 4 | 设计一个代码/数学合成数据配方，说明生成—验证—过滤—混合流程和至少三个能提前发现坍缩或污染的监控指标。 | S03, SD03 |
| PT-C16 数据管线、打包与训练数据系统 | 数据、配比与治理 | must | 1/2/3/3 | S2 | 4 | 说明 packing 时跨文档注意力为何会泄漏；给出 global batch 在 DP/TP/PP 与恢复场景下的分片/索引方案。 | SD03 |
| PT-C17 优化器、学习率调度与批大小 | 优化配方、数值与稳定性 | must | 2/3/4/4 | S3 | 3 | 比较 AdamW 与 Muon 的更新差异与超参迁移风险；解释为何增大全局批大小通常要调整学习率以及何时收益递减。 | F02, P02, D03 |
| PT-C18 批次组织、序列打包与数据顺序 | 优化配方、数值与稳定性 | must | 1/2/3/3 | S3 | 4 | 比较 packing 与 padding 的吞吐/显存差异，说明如何避免跨文档注意力和损失污染；设计一个文档顺序实验。 | P06, S04 |
| PT-C19 低精度训练与数值验证 | 优化配方、数值与稳定性 | focus | 0/1/2/4 | S3 | 4 | 列出 FP8 训练的关键缩放选择，并设计一个同时检查平均 loss、稀有事实、长尾语言与梯度的验证套件。 | SD05, FU06 |
| PT-C20 稳定性诊断、回滚与事故复盘 | 优化配方、数值与稳定性 | must | 1/2/3/4 | S3 | 4 | 给定一次 60% 进度处的不可恢复 spike，列出前 30 分钟的证据收集、分流实验和最小损失恢复方案。 | S01, FU03, FU05 |
| PT-C21 分布式并行策略组合 | 分布式训练、硬件与性能 | must | 1/2/3/4 | S4 | 4 | 为 13B dense 与 100B+ MoE 各选一套并行组合，画出 rank 网格，说明 TP/PP/EP 的放置理由和主要瓶颈。 | P06, D05, SD02 |
| PT-C22 显存管理、重计算与卸载 | 分布式训练、硬件与性能 | must | 1/2/3/4 | S4 | 3 | 估算 7B 模型 BF16 混合精度 + AdamW 的静态显存，加上 8K 序列激活的粗略上限；说明激活重计算省在哪。 | S05, SD02, D04 |
| PT-C23 集合通信、重叠与拓扑 | 分布式训练、硬件与性能 | must | 1/2/3/3 | S4 | 4 | 估算 TP=8 时每层 AllReduce 的流量，与 DP 梯度 AllReduce 对比；说明 AllToAll 在 MoE 中为何更难隐藏。 | D05, SD02, S05 |
| PT-C24 GPU 性能模型、MFU 与成本 | 分布式训练、硬件与性能 | must | 1/2/3/4 | S4 | 5 | 给定 1000 GPU 每步 10s、理论 6ND 与实测 tokens/s，计算 MFU 并列出至少五种损失来源与验证方法。 | S05, D03, SD02 |
| PT-C25 训练框架、集群容错与可观测性 | 分布式训练、硬件与性能 | focus | 0/1/2/3 | S4 | 4 | 为一次 30 天训练写运行手册：监控哪些指标、何时告警、如何判断坏卡、检查点/恢复点如何验证。 | S01, SD05 |
| PT-C26 验证损失、缩放评估与曲线诊断 | 评估、交付与技术判断 | must | 2/3/4/4 | S5 | 4 | 为一个 3T token 训练设计验证集与监控频率，说明如何避免验证集泄漏、如何判断曲线异常。 | S02, SD01, SD06 |
| PT-C27 下游评测、污染审计与不确定性 | 评估、交付与技术判断 | must | 1/2/3/4 | S5 | 5 | 解释 n-gram 去污染、语义污染与动态评测各自能/不能发现什么；给出一个评估结果的区间与配对检验方案。 | S02, S06, SD06, FU04 |
| PT-C28 训练报告、复现与检查点移交 | 评估、交付与技术判断 | must | 2/3/4/4 | S5 | 5 | 列出训练报告与检查点包的必需字段；说明哪些因素会导致曲线不可复现，以及哪些可以接受。 | SD01, SD06, FU02 |
| PT-C29 研究证据评估与前沿采用判断 | 评估、交付与技术判断 | focus | 0/1/2/4 | S6 | 5 | 对“是否采用 FP4 / Muon / 扩散语言模型”任一主题写出两页决策备忘录，列出证据缺口与可证伪试点。 | FU06, FU02, FU01 |
| PT-C30 跨团队协作、风险与发布判断 | 评估、交付与技术判断 | must | 1/2/2/3 | S6 | 5 | 为一次基座发布准备跨团队评审提纲：谁决定什么、数据与安全风险谁签字、交接验收如何验证。 | SD06, SD03 |
| PT-C31 扩散、线性/混合与字节级架构判断 | 前沿与方向选择 | advanced | 0/0/1/3 | S6 | 5 | 说明扩散语言模型为何可并行去噪但仍有质量/训练/评估难点；给出与自回归基线的公平比较协议。 | FU06 |
| PT-C32 新优化器、低精度与系统协同 | 前沿与方向选择 | advanced | 0/1/1/3 | S6 | 5 | 为把 FP8 升级到 FP4 或把 AdamW 换为 Muon 写出试点计划：范围、基线、数值/能力监控、故障回退。 | FU06, SD05 |
| PT-C33 数据受限下的扩展策略 | 前沿与方向选择 | advanced | 0/1/2/3 | S6 | 4 | 给定 3T 高质量 token 和 10T token 训练目标，比较重复两轮、合成 2T、扩私域与缩小模型的成本/风险，并设计实验。 | S03, FU02 |
| PT-C34 研究议程、复现与开放科学 | 前沿与方向选择 | elective | 0/0/1/2 | S6 | 5 | 从数据墙、长上下文、低精度或新架构中选一个开放问题，写出证据综述、可证伪假设与 2–4 周最小实验计划。 | FU01, FU06 |
| PT-C35 领域与多模态预训练迁移 | 前沿与方向选择 | elective | 0/0/1/3 | S6 | 5 | 比较纯文本与图文/音视频预训练在数据单位、损失、打包、评估和显存上的差异。 | FU06 |

## 2. 知识主题覆盖矩阵

| 主题 | 主题标题 | 最高重要度 | 关联能力 | 状态 |
| --- | --- | --- | --- | --- |
| ev.res.automation | AI 驱动的科研自动化与自动发现 | elective | PT-C34 | published |
| sys.hw.gpu | GPU 架构与性能模型 | must | PT-C24 | published |
| sys.hw.kernels | GPU 编程与算子 | must | PT-C24, PT-C32 | published |
| fnd.dl.pytorch | PyTorch 与自动微分 | must | PT-C03 | published |
| fnd.eng.python | Python、软件工程与实验工具 | must | PT-C28 | published |
| core.pretrain.scaling | Scaling Laws | must | PT-C11, PT-C19, PT-C26, PT-C33 | published |
| core.arch.block | Transformer 块与归一化 | must | PT-C05, PT-C06 | published |
| core.arch.theory | Transformer 理论与分析 | focus | PT-C09, PT-C29, PT-C31 | published |
| sys.hw.accelerators | 专用加速器与互联 | must | PT-C23 | published |
| fnd.ml.optimization | 优化理论 | must | PT-C03, PT-C17 | published |
| core.arch.position | 位置编码与外推 | must | PT-C07 | published |
| sys.hw.precision | 低精度数值格式与训练数值 | must | PT-C11, PT-C19, PT-C32 | published |
| fnd.math.information | 信息论与熵 | must | PT-C01 | published |
| ev.res.integrity | 元科学、泄漏与科研诚信 | elective | PT-C34 | published |
| core.token.eval | 分词器训练与评估 | must | PT-C10 | published |
| core.token.algorithms | 分词算法 | must | PT-C10, PT-C18, PT-C31 | published |
| core.pretrain.frontier | 前沿研究与开放问题 | must | PT-C15, PT-C20, PT-C28, PT-C29, PT-C33 | published |
| ev.eval.dynamic | 动态、自适应与抗污染评估 | must | PT-C15, PT-C27 | published |
| core.pretrain.dedup | 去重、污染与隐私 | must | PT-C12, PT-C13 | published |
| ev.res.repro | 可复现性与实验管理 | must | PT-C28, PT-C34 | published |
| core.pretrain.synthetic | 合成数据 | focus | PT-C15, PT-C33 | published |
| sys.train.efficiency | 吞吐、MFU 与成本 | must | PT-C24, PT-C25 | published |
| sys.hw.storage | 存储层次与数据供给 | must | PT-C16 | published |
| fnd.ml.learning | 学习理论与泛化 | must | PT-C03 | published |
| core.mm.alignment | 对比学习与跨模态对齐 | elective | PT-C35 | published |
| ev.res.experiment | 对照实验、消融与混杂 | must | PT-C04 | published |
| ev.res.scaling | 小规模实验与规模化外推 | must | PT-C11, PT-C29 | published |
| core.token.embedding | 嵌入、输出头与权重绑定 | must | PT-C10 | published |
| sys.train.parallel | 并行策略 | must | PT-C21, PT-C22, PT-C23, PT-C32 | published |
| sys.hw.measure | 性能剖析、基准与能耗 | must | PT-C24 | published |
| fnd.dl.diffusion | 扩散模型与流匹配 | advanced | PT-C31 | published |
| core.arch.diffusion | 扩散语言模型与并行解码 | advanced | PT-C09, PT-C31 | published |
| core.pretrain.midtrain | 持续预训练与 Mid-training | must | PT-C07, PT-C14 | published |
| fnd.eng.os | 操作系统、内存与并发 | must | PT-C16 | published |
| fnd.eng.hpc | 数值计算与性能基础 | must | PT-C16 | published |
| core.pretrain.sources | 数据来源与分布 | must | PT-C12, PT-C13, PT-C30, PT-C33 | published |
| core.pretrain.quality | 数据清洗与质量控制 | must | PT-C13, PT-C15 | published |
| core.pretrain.mixture | 数据选择、配比与课程 | must | PT-C14, PT-C18 | published |
| sys.train.data | 数据预处理与加载系统 | must | PT-C14, PT-C16, PT-C18, PT-C25 | published |
| ev.res.literature | 文献阅读、综述与证据分级 | focus | PT-C29, PT-C34 | published |
| sys.train.memory | 显存管理与重计算 | must | PT-C19, PT-C22 | published |
| fnd.math.probability | 概率论与统计推断 | must | PT-C02 | published |
| core.arch.families | 模型家族与结构设计 | must | PT-C06, PT-C08, PT-C11 | published |
| fnd.ml.statistics | 模型评估与统计推断 | must | PT-C02, PT-C04, PT-C26 | published |
| ev.safe.governance | 治理、法规与标准 | must | PT-C30 | published |
| core.arch.attention | 注意力机制 | must | PT-C05, PT-C21 | published |
| fnd.dl.architecture | 深度网络架构与归一化 | must | PT-C06 | published |
| core.arch.moe | 混合专家模型（MoE） | focus | PT-C08 | published |
| sys.train.moe | 混合专家（MoE）训练系统 | must | PT-C08, PT-C23 | published |
| fnd.dl.generative | 生成模型基础 | advanced | PT-C09 | published |
| ev.res.ethics | 研究伦理、许可与审稿 | must | PT-C30 | published |
| ev.res.method | 研究问题、假设与可证伪性 | must | PT-C04, PT-C29, PT-C34 | published |
| fnd.dl.neural | 神经网络与反向传播 | must | PT-C03 | published |
| core.pretrain.reports | 经典模型与技术报告 | must | PT-C12, PT-C28, PT-C30 | published |
| core.mm.unified | 统一多模态与任意到任意 | elective | PT-C35 | published |
| ev.res.stats | 统计推断与效应量 | must | PT-C04, PT-C27 | published |
| ev.eval.stats | 统计显著性与不确定性 | must | PT-C27 | published |
| fnd.nlp.lm | 统计语言模型与序列标注 | must | PT-C01 | published |
| sys.hw.autokernel | 自动化内核生成与优化 | advanced | PT-C32 | published |
| core.mm.vision | 视觉表征与编码 | elective | PT-C35 | published |
| core.mm.vlm | 视觉语言模型 | elective | PT-C35 | published |
| sys.hw.compilers | 计算图与编译器 | must | PT-C24 | published |
| core.pretrain.optim | 训练优化与稳定性 | must | PT-C17, PT-C19, PT-C20 | published |
| core.pretrain.batch | 训练样本组织 | must | PT-C17, PT-C18 | published |
| sys.train.frameworks | 训练框架 | must | PT-C21, PT-C25 | published |
| ev.res.artifact | 论文、模型卡、数据卡与开源 | must | PT-C28 | published |
| ev.eval.theory | 评估理论、指标与基准设计 | must | PT-C26 | published |
| core.token.vocab | 词表、压缩率与多语言 | must | PT-C10, PT-C11 | published |
| core.mm.audio | 语音与音频模型 | elective | PT-C35 | published |
| sys.train.longctx | 长上下文训练系统 | must | PT-C21, PT-C22, PT-C32 | published |
| ev.safe.privacy | 隐私、记忆与数据保护 | must | PT-C12, PT-C30 | published |
| sys.train.communication | 集合通信与重叠 | must | PT-C23 | published |
| sys.train.cluster | 集群调度、容错与检查点 | must | PT-C20, PT-C25 | published |
| ev.eval.benchmarks | 静态基准与能力测量 | must | PT-C27 | published |
| core.pretrain.objective | 预训练理论基础与目标 | must | PT-C01 | published |
| core.pretrain.eval | 预训练评估与科学方法 | must | PT-C01, PT-C13, PT-C14, PT-C20, PT-C26, PT-C27 | published |
| core.arch.efficient | 高效序列建模与长上下文架构 | must | PT-C05, PT-C07, PT-C09, PT-C31 | published |
| fnd.math.highdim | 高维概率与随机矩阵 | must | PT-C02 | published |

## 3. 重要度统计

- 必学（must）：24 项
- 重点（focus）：5 项
- 进阶（advanced）：4 项
- 选修（elective）：2 项

## 4. 阶段覆盖

- S0 数学、语言建模与训练闭环：4 项能力，3 条门禁，五类成果各 2–3 条
- S1 Transformer、分词与规模设计：6 项能力，3 条门禁，五类成果各 2–4 条
- S2 数据、配比、课程与数据系统：5 项能力，3 条门禁，五类成果各 2–4 条
- S3 优化配方、低精度与稳定性：4 项能力，3 条门禁，五类成果各 2–4 条
- S4 分布式训练、硬件与性能：5 项能力，3 条门禁，五类成果各 2–5 条
- S5 评估、Mid-training 与交付：3 项能力，3 条门禁，五类成果各 2–4 条
- S6 前沿判断、研究议程与方向选择：8 项能力，3 条门禁，五类成果各 2–3 条

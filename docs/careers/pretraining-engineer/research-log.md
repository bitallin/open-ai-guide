# 调研记录：大模型预训练工程师

- 调研与核验日期：2026-12-25
- 方法：官方招聘页面直读 + 站内已验收的 2024–2026 论文/报告来源 + 岗位路径与知识内容缺口审查。
- 证据纪律：招聘官网可读正文记为 A，官方目录/公告只给方向记为 B，第三方转载记为 C。A/B 用于能力建模，C 只用于检索线索。单个岗位的年限、地点、工具栈、在办要求不写成行业硬门槛。

## 1. 岗位样本（公开招聘原文）

| ID | 证据 | 岗位与来源 | 可核验职责/条件 | 对能力模型的含义 |
| --- | --- | --- | --- | --- |
| J-PT-01 | A | Anthropic, [Research Engineer, Pretraining Scaling](https://job-boards.greenhouse.io/anthropic/jobs/4938432008) | 负责生产预训练的 model operations、性能优化、可观测性与可靠性；跨硬件错误、网络、训练动态、评估基础设施调试；减少 step time、提高 uptime、改善模型表现；处理发布期 on-call；支持长上下文与新架构；与 Tokens/Architectures/Systems 团队协作。要求有 LLM 训练实作或 JAX/TPU/PyTorch/大规模分布式系统深度，约 50/50 研究与工程。 | 预训练不是单点“跑脚本”，而是训练结果、系统效率与生产可靠性的共同责任；需要跨层调试、文档化和值班能力。JAX/TPU、on-call、5 天到岗是该公司特定条件。 |
| J-PT-02 | A | ByteDance Seed, [Research Engineer – Pretraining Infrastructure](https://joinbytedance.com/search/7699908150601992453) | 构建基础模型、多模态 LLM 与视频生成模型的高效预训练基础设施；优化并行方案、计算通信与吞吐；分析 exascale 训练系统瓶颈并做数据驱动优化；把研究转为可扩展生产基础设施。要求 2+ 年大规模训练/分布式系统/GPU 内核经验，理解算法—系统协同设计；加分项 Megatron-LM、DeepSpeed、FSDP、NCCL、CUDA/Triton。 | 系统与算法协同、性能剖析、并行/通信/内核是预训练工程的核心专业能力；具体框架、内核语言与 2 年年限属于岗位/公司特定要求。 |
| J-PT-03 | A | Anthropic, [Data Infra Engineer, Pretraining](https://job-boards.greenhouse.io/anthropic/jobs/4973067008) | Staff 级；构建可复现、可追溯的大规模数据基础设施；tokenization、dedup、chunking 等核心原语；大规模质量保障与验证系统；端到端将网页级语料转为可训练数据集；与研究员合作数据架构。要求高吞吐容错分布式系统、Spark、Python/Rust 等。 | 数据配方不是离线表格，而是可追溯、可复现、可验证的基础设施；Staff 的 7+ 年、Spark/Rust 是该公司特定要求，不套用于所有级别。 |
| J-PT-04 | A | OpenAI, [Research Engineer/Research Scientist – Post Training](https://openai.com/careers/research-engineerresearch-scientist-post-training-san-francisco/) | 研究并交付后训练方法：RL、数据混合、合成数据、奖励信号、评分器与训练管线；构建暴露失败的评估与环境；改进研究栈可靠性、效率、可观测性与复现；与产品、基础设施、安全团队协作。 | 相邻岗位边界证据：预训练交付的基座质量、分词器/模板兼容性、上下文窗口与数据形态会约束后训练；合成数据与评估是接口能力，不应把整套 RL 算法算作预训练必学。 |
| J-PT-05 | A | MiniMax, [大模型训练框架工程师·日常实习](https://vrfi1sk8a0.jobs.feishu.cn/379481/position/7683006429335570697/detail)（站内 `docs/design/02-jobs.md` J01） | 并行、通信、显存、检查点、数值与恢复；从若干系统领域展现深度，大集群经验为加分项。 | 校招/实习入口看的是可验证的深度与学习潜力，不是“必须先有千卡经验”；可用小规模等价实验证明能力。 |
| J-PT-06 | B | [DeepSeek 招聘目录](https://talent.deepseek.com/)（站内 J21；动态页未能稳定直读正文） | 官方目录可见预训练数据、前后训练研究、算子/通信/编译器、弹性计算等团队方向。 | 仅证明团队分工与检索词，不据此推断统一职级、年限或框架要求。 |
| J-PT-07 | A | OpenAI, [Research Engineer/Research Scientist – Post Training](https://openai.com/careers/research-engineerresearch-scientist-post-training-san-francisco/) 的职责划分 | 同 J-PT-04。用于与预训练对比：后训练更靠近能力行为、奖励、产品反馈；预训练更靠近基座统计规律、训练配方、规模效率与检查点。 | 能力边界条目：预训练工程师必须理解后训练接口，但不以 SFT/RLHF 算法为第一专业。 |

**岗位名称的差异。** 中文常见名称为“大模型预训练工程师/预训练研究员/预训练算法工程师/训练框架工程师/预训练数据工程师”；英文常见为 Research Engineer (Pretraining Scaling)、Research Engineer (Pretraining Infrastructure)、Data Infra Engineer (Pretraining)。同名岗位可能偏研究、偏工程或偏数据，不能只看标题。能力模型以交付物与决策对象组织，不按公司名拼接。

**企业特定 vs 行业通用。**

- **行业通用（多样本与课程/技术报告交叉）**：语言建模与 Transformer 基础；数据清洗/去重/配比；Scaling 规划；分布式训练与性能剖析；训练稳定性诊断；验证损失与下游评估；可复现实验与交付；跨团队协作。
- **岗位分化（同一角色内部）**：研究型更重实验设计、缩放规律与新架构；系统型更重并行、通信、内核与集群；数据型更重管线、质量验证、许可与可追溯。
- **企业/地点特定，不应当作普遍门槛**：具体框架（Megatron/DeepSpeed/FSDP/JAX）、芯片（GPU/TPU）、语言（Python/Rust/CUDA/Triton）、年限、学历、到岗天数、是否值班。

## 2. 技术趋势证据（2024–2026）

| 主题 | 代表证据 | 可确认的变化 | 对预训练工程师的能力影响 |
| --- | --- | --- | --- |
| 计算最优不是单一常数 | Chinchilla（2022）；[Beyond Chinchilla-Optimal](https://arxiv.org/abs/2401.00448)；[Beyond Fixed Training Durations](https://arxiv.org/abs/2405.18392)；[Scaling Data-Constrained LMs](https://arxiv.org/abs/2305.16264) | 数据/参数配比依赖算力预算、训练时长、重复数据与推理成本；过训练小模型在服务成本主导时合理。 | 需要把 Scaling Laws 当“带假设的决策工具”，能写清目标函数、约束与外推风险；不能背 20 tokens/param 当教条。 |
| MoE 与稀疏扩展 | DeepSeek-V2/V3、[DeepSeekMoE](https://arxiv.org/abs/2401.06066)、[Fine-Grained MoE Scaling](https://arxiv.org/abs/2402.07871)、[Upcycling Scaling](https://arxiv.org/abs/2502.03009) | 细粒度专家、共享专家、无辅助损失负载均衡、MLA、multi-token prediction 与 EP 系统共同设计；MoE 缩放规律不同于稠密模型。 | 需要理解路由—负载—通信—显存—精度的耦合，能计算激活参数/总参数、通信与容量；不能只按“参数大”判断成本。 |
| 低精度训练 | [Scaling Laws for Precision](https://arxiv.org/abs/2411.04330)；DeepSeek-V3 FP8；2025–2026 FP4/MXFP4/NVFP4 研究 | 精度会改变“有效参数量”和最优规模；FP8 已进入大规模训练报告，FP4 仍处研究与早期工程阶段；低精度可能损害长尾事实。 | 需要把数值格式、缩放、累加精度、loss 曲线与长尾评估一起验证；不能只看 tokens/s 与平均 loss。 |
| 优化器与新稳定化手段 | [Muon is Scalable for LLM Training](https://arxiv.org/abs/2502.16982)；[Kimi K2](https://arxiv.org/abs/2507.20534) | Muon 经权重衰减与更新尺度调整后可扩展到 3B/16B MoE、5.7T tokens；Kimi K2 报告 MuonClip/QK-clip 支撑 15.5T tokens 零 loss spike（作者报告）。 | 需要理解 AdamW 之外的矩阵正交化思路、超参迁移与稳定性风险；不能把单个报告当通用最优。 |
| 长上下文与训练系统 | Llama 3 128K；Qwen3；[Long Context Survey](https://arxiv.org/abs/2503.17407v2)；USP/Ring Attention；2026 上下文并行研究 | 长上下文是位置编码、长文档数据、课程、CP/TP/PP 与评估共同问题；并非改个 RoPE 参数。 | 需要能做长度外推、长上下文 mid-training、CP 通信/显存和“短任务不退化”评估的联合设计。 |
| 架构多路线 | [Jamba](https://arxiv.org/abs/2403.19887)、[Native Sparse Attention](https://arxiv.org/abs/2502.11089)、[Byte Latent Transformer](https://arxiv.org/abs/2412.09871)、[LLaDA](https://arxiv.org/abs/2502.09992)、[Block Diffusion](https://arxiv.org/abs/2503.09573) | 混合 SSM/注意力、可训练稀疏注意力、无分词器字节分块、扩散语言模型均在探索；decoder-only 自回归仍是主流，不应把探索路线写成已取代。 | 前沿能力是“判断新架构在什么负载、什么证据下值得切换”，而非追每个名词。 |
| 数据墙、合成与治理 | [FineWeb](https://arxiv.org/abs/2406.17557)、[DCLM](https://arxiv.org/abs/2406.11794)、[Dolma](https://arxiv.org/abs/2402.00159)、[Data Mixing Laws](https://arxiv.org/abs/2403.16952)、[RegMix](https://arxiv.org/abs/2407.01492)、数据受限缩放与许可/PII 治理 | 开放数据、质量过滤、去重、可复现比较与合规来源成为基座训练基础设施；合成数据有价值也有坍缩/偏差/污染风险。 | 需要数据配方卡、受控消融、多尺度验证、数据血统与污染审计；不能把“多清洗一遍”当质量证明。 |
| 训练可靠性与可观测性 | J-PT-01/02/03；MegaScale；TorchTitan；分布式检查点；goodput 研究 | 万卡训练中故障、慢卡、通信抖动与排队是常态；有效吞吐由 MFU、故障恢复、数据供给共同决定。 | 需要故障注入、恢复演练、损失/梯度/吞吐/路由联合看板、事故复盘与检查点验收。 |
| 评估科学与可复现 | OLMo 2 开放权重/数据/日志/中间检查点；观测缩放；污染与动态评测研究 | 仅有平均 loss 与几个基准分数不足以证明能力；需要不确定性、污染控制、多指标、可复现工件。 | 需要能设计预注册式消融、报告置信区间、区分“真实能力”“基准伪影”“数据污染”。 |

## 3. 课程与知识基线

- Stanford CS336: Language Modeling from Scratch（2025）覆盖 tokenizer、Transformer、训练、缩放、数据、评估与系统，是本岗位最接近的公开课程骨架。
- 站内已验收理论：`core.pretrain`（13 主题 / 58 单元）、`core.arch`（8 / 33）、`core.token`（5 / 21）、`core.pretrain` 关联的 `sys.train`、`sys.hw`、`fnd.*`、`ev.*` 内容。岗位指南不复制这些正文，而以其为知识单元底座。

## 4. 调研限制

1. 搜索工具在本次会话中对部分查询返回不稳定或不完整结果，因此没有把搜索摘要当作证据；以可直接打开的官方 JD 与论文页面为准。
2. 中国公司官方招聘页多为动态渲染，部分只能读到目录与团队名（B 级），未取得逐岗稳定正文；已有 `docs/design/02-jobs.md` 中 2026-12-22 的 A 级样本可补足部分证据。
3. 岗位样本不用于统计行业薪资、录取率或学历门槛；薪酬/地点/年限只在证据文档中注明为该公司条件。
4. 2026 年预印本与工业报告仍需同行评议和独立复现；指南中将结论表述为“当前证据下”，并标注不确定性。
5. 能力等级、学习时长与路线是教学建模，不是招聘承诺；真实招聘以岗位与候选人证据为准。

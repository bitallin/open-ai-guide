# 多模态算法工程师职业指南 · 知识缺口审计

- 审计日期：2026-12-26
- 审计范围：57 项能力、100 个职业关联主题、832 个能力—主题映射单元（全站 228 主题 / 1032 单元 / 1,658 来源）
- 结论：所有能力满足 ≥2 已发布主题、目标、检验任务、阶段与至少 1 道面试题；100/100 职业主题被 `multimodal` 路径（含先修闭包）覆盖；补齐 5 个知识单元与 60+ 条来源；core/eval 理论严格检查与内容审计 0 issues。

## 1. 新增知识单元（5 个）

| 单元 uid | 所属主题 | 填补缺口 | 来源与审计 |
| --- | --- | --- | --- |
| core.mm.vision.compress | core.mm.vision | 视觉 token 压缩与多模态推理效率：PruMerge/VisionZip/Matryoshka、动态分辨率与切块、KV/注意力/FFN 成本模型、压缩与幻觉/校准的失效边界 | 新增 llava-prumerge-2024、visionzip-2024、matryoshka-mm-2024、qwen25vl-2025、internvl3-2025、token-pruning-hallucination-2026；core theory 严格检查 + core-audit 0 issues |
| core.mm.vlm.data | core.mm.vlm | 多模态数据配方与训练阶段：图文对/交错语料/合成 caption、过滤/去重/配比/课程、数据归因与许可、预算匹配消融 | 新增 data-foundations-mm-2026、cambrian-2024、llava-onevision-2024、molmo-2024、adaptive-mm-data-2026；core theory 严格检查 + core-audit 0 issues |
| core.mm.video.world | core.mm.video | 长视频生成、可控性与世界模型：时空一致性、记忆/状态更新、流式生成、物理合理性与交互式模拟 | 新增 wan-2025、hunyuanvideo-2024、seedance-2025、seedance15-2025、seedance2-2026、evermem-2026、best-streaming-video-2026；core theory 严格检查 + core-audit 0 issues |
| core.mm.unified.rl | core.mm.unified | 统一多模态模型的强化学习：理解 RLVR、生成偏好优化/在线 RL、统一奖励与防 hack | 新增 vision-r1-2025、mm-eureka-2025、visual-rft-2025、flow-grpo-2025、dance-grpo-2025、deepeyes-2025、blind-rl-2026、module-specific-rl-2026；core theory 严格检查 + core-audit 0 issues |
| ev.safe.multimodal.injection | ev.safe.multimodal | 视觉提示注入、跨模态越狱与防御：攻击面、红队、指令层级、最小权限与安全后训练 | 新增 image-hijacks-2023、repeat-after-me-2026、web-agent-visual-injection-2026、render-before-reading-2026、adversarial-web-agent-2026；eval theory 严格检查 + eval-audit 0 issues |

## 2. 能力 × 知识覆盖审计

| 能力 | 领域 | 重要度 | 主题数 | 单元数 | 阶段 | 面试题 | 检验任务 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| MME-C01 线性代数、几何与高维表示 | 数学、信号与优化基础 | must | 3 | 14 | S0 | F02, D02 | 给定一个注意力矩阵或视觉特征矩阵，写出其谱/秩性质，构造一个高维几何反例说明低维直觉为何失效，并给出可测指标。 |
| MME-C02 概率统计、不确定性与评估推断 | 数学、信号与优化基础 | must | 3 | 14 | S0 | F06, D06 | 给定同一批评测题目的多次采样，正确识别独立单位，计算 95% 置信区间并解释为什么把重复采样当独立样本会低估方差。 |
| MME-C03 信息论、对比目标与生成目标 | 数学、信号与优化基础 | must | 3 | 14 | S0 | F03, D01 | 写出 InfoNCE 与 KL 正则目标，说明温度与 batch 如何改变梯度；解释为什么生成模型的 ELBO 与感知质量不等价。 |
| MME-C04 优化、训练动力学与数值稳定 | 数学、信号与优化基础 | must | 3 | 14 | S0 | F04, S04 | 给定一次多模态训练 loss spike，列出数据/学习率/数值/架构/模态失衡五类假设，给出区分指标、最小干预与回滚方案。 |
| MME-C05 泛化、分布偏移与鲁棒性 | 数学、信号与优化基础 | focus | 3 | 14 | S0 | S05, P06 | 给定一个“新方法在分布内更好”的实验，画出因果图，指出至少三个混杂或偏移来源，并设计可区分它们的实验。 |
| MME-C06 图像、视频与音频信号基础 | 数学、信号与优化基础 | must | 3 | 14 | S0 | F02, D02 | 给定一段 60 秒 1080p 视频与一段 16kHz 音频，估算原始数据量、抽帧/重采样后的 token 数与带宽，并说明会丢失哪些信息。 |
| MME-C07 视觉主干、归纳偏置与自监督表征 | 模态表征与编码器 | must | 3 | 13 | S1 | F01, P03 | 给定一个视觉任务（小目标检测/文档 OCR/通用 VQA），选择主干与预训练方式，写出参数量、token 数与特征质量评估方案。 |
| MME-C08 分辨率、位置编码与视觉 token 预算 | 模态表征与编码器 | must | 3 | 14 | S1 | F02, D02, P03 | 为一张 1344×1344 文档图与一段 60 秒视频分别写出 token 预算、位置编码与压缩方案，并手算 KV 显存与注意力 FLOPs。 |
| MME-C09 视觉 token 压缩与多模态推理效率 | 模态表征与编码器 | focus | 3 | 11 | S1 | P03, SD03 | 给定一个 OCR 与通用 VQA 混合的服务，设计视觉 token 压缩方案并说明如何在延迟、显存与质量/幻觉之间取舍。 |
| MME-C10 语音/音频表征与神经编解码 | 模态表征与编码器 | must | 3 | 13 | S1 | F01, P02 | 给定一个实时语音助手需求（延迟 < 500ms、可打断），选择音频表示、帧率、编码器与流式方案，并说明延迟/准确率取舍。 |
| MME-C11 视频时空表征与时序建模 | 模态表征与编码器 | must | 3 | 14 | S1 | F02, P03 | 给定一段 10 分钟课程视频的问答任务，设计抽帧、时空位置编码、token 压缩与长上下文方案，并说明会丢失哪些事件。 |
| MME-C12 连接器与多模态融合架构 | 模态表征与编码器 | must | 3 | 13 | S1 | F01, P02, SD04, D05 | 为给定 VLM 任务选择连接器与冻结策略，画出数据流并计算 token 数、参数量与训练阶段。 |
| MME-C13 模态鸿沟、表示对齐与共享/解耦编码 | 模态表征与编码器 | focus | 3 | 13 | S1 | P01, FU01 | 给定一个统一模型“理解好但生成差”的现象，设计表示诊断与共享/解耦编码消融，区分表示冲突与数据/损失问题。 |
| MME-C14 对比学习与 CLIP/SigLIP 目标 | 跨模态对齐与多模态预训练 | must | 3 | 13 | S2 | F03, D01 | 手推 2×2 图文相似度矩阵的 InfoNCE 梯度，解释温度 τ 与 batch 大小如何改变正负样本权重，并比较 SigLIP 的差异。 |
| MME-C15 生成式/描述式对齐与 captioning | 跨模态对齐与多模态预训练 | focus | 3 | 13 | S2 | P01, F03 | 给定一个“CLIP 检索好但计数/否定差”的现象，设计生成式对齐或 caption 训练实验，并说明评估与成本。 |
| MME-C16 对齐数据的噪声、规模与组合性局限 | 跨模态对齐与多模态预训练 | focus | 3 | 12 | S2 | P01, P06 | 给定一个“数据翻倍但组合性不涨”的结果，列出噪声、词袋偏差、数据分布与目标四类假设并设计区分实验。 |
| MME-C17 多模态数据采集、过滤与去重 | 跨模态对齐与多模态预训练 | must | 4 | 18 | S2 | P06, SD01 | 为一个 VLM 预训练语料设计过滤/去重/污染检查流程，列出至少五个过滤器、各自指标与可能误伤的数据。 |
| MME-C18 合成描述、交错语料与数据配比 | 跨模态对齐与多模态预训练 | must | 3 | 15 | S2 | P06, SD01, FU02 | 设计一个“合成 caption 比例从 30% 提到 50%”的预算匹配消融，说明评估分层、统计口径与决策规则。 |
| MME-C19 数据质量评估、数据归因与许可 | 跨模态对齐与多模态预训练 | focus | 4 | 18 | S2 | P06, FU06 | 给定一个“新数据源提升 2 个点”的宣称，设计数据卡、污染检查、归因实验与许可审计，判断收益是否可信。 |
| MME-C20 多模态预训练目标与训练阶段 | 跨模态对齐与多模态预训练 | must | 3 | 14 | S2 | F01, SD04 | 为一个 VLM 设计四阶段训练配方（对齐/预训练/mid-training/SFT），写明每阶段数据、目标、冻结模块、评估与停止规则。 |
| MME-C21 多模态 Scaling、训练稳定性与模态失衡 | 跨模态对齐与多模态预训练 | focus | 4 | 19 | S2 | S04, SD04 | 给定“放大模型后 OCR 提升但通用 VQA 下降”的现象，列出数据配比、分辨率、模态失衡、学习率与评估五类假设并设计实验。 |
| MME-C22 VLM 架构、连接器与冻结策略 | 视觉语言模型与多模态理解 | must | 3 | 15 | S3 | F01, P02, SD04 | 给定一个 7B LLM 与 300M 视觉塔，设计连接器、冻结策略与训练阶段，并计算可训练参数量与显存。 |
| MME-C23 视觉指令微调与多阶段训练 | 视觉语言模型与多模态理解 | must | 3 | 15 | S3 | F01, SD04, S04 | 为一个文档+图表+通用 VQA 的 VLM 设计指令数据配比与 SFT 方案，并说明如何检测语言能力回退与幻觉。 |
| MME-C24 高分辨率、OCR、文档与图表理解 | 视觉语言模型与多模态理解 | must | 3 | 14 | S3 | S01, F05 | 给定一个“文档问答准确率低”的模型，列出分辨率、切块、token 压缩、OCR 数据、位置编码与评估六类假设并设计诊断实验。 |
| MME-C25 视频理解与长视频时序推理 | 视觉语言模型与多模态理解 | focus | 3 | 14 | S3 | P03, S01 | 为一段 30 分钟会议视频的问答设计抽帧/压缩/记忆方案，并说明如何评估事件召回、时序顺序与长程推理。 |
| MME-C26 空间、3D 与具身场景理解 | 视觉语言模型与多模态理解 | elective | 3 | 13 | S3 | P03, FU04 | 给定一个“模型能描述图像但空间关系/计数差”的现象，设计空间/3D 数据与评估方案，并说明与 2D VQA 的差异。 |
| MME-C27 多模态思维链、视觉搜索与工具增强 | 视觉语言模型与多模态理解 | focus | 4 | 17 | S3 | P04, FU05 | 给定一个图表多步推理任务，设计 CoT/图像裁剪/工具调用方案，并说明如何检测推理不忠实与工具泄漏答案。 |
| MME-C28 VLM 的 RL 后训练与视觉 grounding | 视觉语言模型与多模态理解 | must | 4 | 17 | S3 | P04, D04, S02, SD06 | 设计一个视觉推理 RLVR 实验：奖励、组采样、难度分层、Blind/遮挡评估与停止规则；并解释如何判断收益来自视觉 grounding。 |
| MME-C29 扩散、流匹配与 DiT 目标 | 生成模型与统一多模态 | must | 3 | 14 | S4 | F04, D03 | 手推 DDPM 简化损失与 CFG 公式，计算潜空间压缩前后 token/显存，并比较扩散与流匹配的采样步数与误差。 |
| MME-C30 条件控制、编辑与个性化 | 生成模型与统一多模态 | focus | 3 | 15 | S4 | P05, SD05 | 为一个“保持人物身份并改变背景”的编辑需求设计条件注入与训练方案，并说明如何评估 ID 一致性、编辑遵循与画质。 |
| MME-C31 自回归、离散 token 与混合生成 | 生成模型与统一多模态 | elective | 3 | 14 | S4 | FU01, P05 | 比较 Chameleon/Emu3/Janus/Transfusion 的 tokenizer、目标与成本，并设计一个控制参数量/数据的消融。 |
| MME-C32 视频生成、长时程一致性与可控性 | 生成模型与统一多模态 | must | 3 | 13 | S4 | F04, SD05 | 为 60 秒 720p 视频生成设计时空压缩、记忆/检索、可控条件与评估方案，并手算 token 与显存预算。 |
| MME-C33 语音与音频生成、全双工交互 | 生成模型与统一多模态 | focus | 3 | 13 | S4 | P02, SD05 | 为一个实时语音客服设计 ASR/TTS/全双工方案，说明帧率、延迟、打断与评估指标。 |
| MME-C34 世界模型、交互式生成与 3D 模拟 | 生成模型与统一多模态 | advanced | 3 | 13 | S4 | FU04, SD05 | 一个团队宣称“视频模型是世界模拟器”，列出需要哪些证据（动作条件、因果、持久、物理、下游规划）并设计验证实验。 |
| MME-C35 统一任意到任意模型 | 生成模型与统一多模态 | focus | 3 | 15 | S4 | FU01, SD04 | 为一个“理解+生成+语音”的统一模型选择路线，写出参数共享、损失、数据配比、训练阶段与联合评估。 |
| MME-C36 生成模型的 RL/偏好微调 | 生成模型与统一多模态 | focus | 4 | 18 | S4 | P05, S03, SD06 | 设计一个文生图/视频 RL 微调实验：奖励组合、KL/早停、信用分配、多样性/安全评估与防 hack 方案。 |
| MME-C37 多模态能力基准与构念效度 | 多模态评估与安全 | must | 3 | 14 | S5 | F06, S05, SD02 | 给定一个“多模态推理基准”，写出构念定义、至少三个捷径/污染威胁，并设计区分真实推理与模式匹配的对照题。 |
| MME-C38 幻觉、定位与视觉忠实性评估 | 多模态评估与安全 | must | 3 | 13 | S5 | F05, S05 | 设计一个能区分“看图回答”与“语言先验猜测”的对照集，并说明如何统计幻觉率与置信区间。 |
| MME-C39 生成质量、人类偏好与裁判校准 | 多模态评估与安全 | focus | 4 | 18 | S5 | F06, P05 | 给定一个“生成模型胜率 60%”的裁判结论，设计去偏（交换 A/B、控长度、盲化）、多裁判与人工抽检方案。 |
| MME-C40 多模态安全、越狱与视觉提示注入 | 多模态评估与安全 | must | 3 | 13 | S5 | S06, FU03, SD02 | 为一个浏览器 Agent 设计视觉注入防御与评估：威胁模型、自适应红队、ASR/FRR/任务成功率、纵深防御与人工审批。 |
| MME-C41 偏差、公平、隐私与内容溯源 | 多模态评估与安全 | focus | 3 | 14 | S5 | FU06, S06 | 给定一个人脸/人物属性模型，设计偏差评估（分层错误率、交叉群体）、隐私与溯源方案，并指出必须上报的风险。 |
| MME-C42 评估统计、污染与可复现评测 | 多模态评估与安全 | must | 3 | 14 | S5 | F06, D06, SD02 | 给定两个各 500 题的基准结果，计算 95% CI 与配对 McNemar，并说明“+0.8%”在统计与实务上是否重要。 |
| MME-C43 多模态数据管线与质量过滤 | 多模态数据与训练系统 | must | 3 | 15 | S6 | SD01, P06 | 为一个 1 亿图文对 + 100 万视频片段的数据管线设计阶段、吞吐估算、质量过滤与版本化方案。 |
| MME-C44 合成数据与数据飞轮 | 多模态数据与训练系统 | focus | 3 | 15 | S6 | P06, FU02 | 为一个 OCR/文档 VLM 设计失败驱动的数据飞轮：badcase 挖掘、合成/标注、过滤、配比与回归评估。 |
| MME-C45 多模态分布式训练与显存 | 多模态数据与训练系统 | focus | 4 | 18 | S6 | SD03, SD04 | 给定 8 卡训练一个 7B VLM（高分辨率+视频）的配置，估算显存与吞吐瓶颈，并给出并行/重计算/打包方案。 |
| MME-C46 视觉 token 压缩与推理加速 | 多模态数据与训练系统 | focus | 4 | 18 | S6 | P03, SD03 | 为一个多模态 API 设计推理加速方案：token 压缩、量化、缓存与批处理，并给出质量/延迟/显存评估。 |
| MME-C47 多模态服务、EPD 与端侧部署 | 多模态数据与训练系统 | focus | 4 | 16 | S6 | SD03, P02 | 为一个“图像问答 + 视频理解”服务设计 EPD/缓存/批处理/端侧分流方案，并估算 TTFT、吞吐与成本。 |
| MME-C48 VLA 与机器人多模态 | 具身、交互与领域扩展 | advanced | 3 | 14 | S7 | FU04, SD05 | 为一个桌面操作任务设计 VLA 方案：视觉骨干、动作表示、数据采集、评估与 sim-to-real 验证。 |
| MME-C49 实时语音与全双工交互 | 具身、交互与领域扩展 | focus | 3 | 13 | S7 | P02, SD05 | 为一个实时语音助手设计全双工方案：编码器帧率、轮次/打断、延迟预算、评估指标与安全边界。 |
| MME-C50 多模态 Agent 与计算机使用 | 具身、交互与领域扩展 | focus | 4 | 20 | S7 | FU05, S06 | 为一个浏览器 Agent 设计 GUI grounding、工具/权限、长时程评估与视觉注入防御方案。 |
| MME-C51 多模态检索、文档与 RAG | 具身、交互与领域扩展 | focus | 4 | 17 | S7 | SD02, FU05 | 为一个合同/财报问答系统设计解析、索引、检索、重排与引用核验方案，并说明如何评估召回与幻觉。 |
| MME-C52 3D、空间智能与多视角 | 具身、交互与领域扩展 | advanced | 3 | 13 | S7 | P03, FU04 | 为一个多视角空间问答任务选择 3D 表示与评估，并说明与 2D VLM 的差异。 |
| MME-C53 垂直领域多模态与内容安全 | 具身、交互与领域扩展 | elective | 3 | 14 | S7 | S06, FU06 | 为一个内容安全多模态模型设计数据、评测、红队与发布门禁，并说明与通用多模态评估的差异。 |
| MME-C54 多模态实验设计、消融与归因 | 工程判断、协作与前沿 | must | 3 | 15 | S6 | S05, SD01, FU02 | 给定一篇“新方法提升 3 个点”的论文/报告，找出至少五个混杂并重设一个预算匹配的消融矩阵。 |
| MME-C55 可复现性、版本与模型/数据卡 | 工程判断、协作与前沿 | must | 3 | 13 | S6 | SD01, FU06 | 给定一个无法复现的多模态训练结果，列出配置、种子、数据哈希、环境/精度、评估器等十项检查并按可能性排序。 |
| MME-C56 技术判断、路线选择与成本权衡 | 工程判断、协作与前沿 | focus | 3 | 14 | S6 | FU01, FU02, SD03 | 为一个多模态产品写技术选型备忘录：比较 2–3 条路线（如开源 VLM vs 自研、扩散 vs 自回归、云端 vs 端侧），给出证据、成本、风险与停止条件。 |
| MME-C57 跨团队边界协作与安全治理 | 工程判断、协作与前沿 | focus | 3 | 14 | S6 | FU03, FU06, SD02 | 给定一个涉及用户图像、可能被用于深度伪造的多模态发布计划，列出许可/隐私/安全/溯源风险、缓解措施与必须上报的决策。 |

## 3. 主题覆盖与路径对齐

| 主题 | 主题标题 | 最高重要度 | 关联能力 | 知识单元 | 路径覆盖 |
| --- | --- | --- | --- | --- | --- |
| core.arch.attention | 注意力机制 | 必学 | MME-C11, MME-C12 | 4 | 是 |
| core.arch.block | Transformer 块与归一化 | 必学 | MME-C07, MME-C12 | 4 | 是 |
| core.arch.diffusion | 扩散语言模型与并行解码 | 必学 | MME-C29, MME-C31 | 4 | 是 |
| core.arch.efficient | 高效序列建模与长上下文架构 | 必学 | MME-C08, MME-C11 | 5 | 是 |
| core.arch.position | 位置编码与外推 | 必学 | MME-C08 | 4 | 是 |
| core.mm.alignment | 对比学习与跨模态对齐 | 必学 | MME-C03, MME-C13, MME-C14, MME-C15, MME-C16 | 4 | 是 |
| core.mm.audio | 语音与音频模型 | 必学 | MME-C10, MME-C33, MME-C49 | 4 | 是 |
| core.mm.eval | 多模态评估、偏差与安全 | 必学 | MME-C16, MME-C24, MME-C37, MME-C38, MME-C40, MME-C41, MME-C53 | 4 | 是 |
| core.mm.generation | 扩散、流匹配与生成模型 | 必学 | MME-C29, MME-C30, MME-C32, MME-C35, MME-C36 | 5 | 是 |
| core.mm.unified | 统一多模态与任意到任意 | 必学 | MME-C13, MME-C28, MME-C31, MME-C33, MME-C35, MME-C36 | 5 | 是 |
| core.mm.video | 视频理解与生成 | 必学 | MME-C11, MME-C25, MME-C32, MME-C34, MME-C39 | 5 | 是 |
| core.mm.vision | 视觉表征与编码 | 必学 | MME-C07, MME-C08, MME-C09, MME-C24, MME-C46 | 5 | 是 |
| core.mm.vlm | 视觉语言模型 | 必学 | MME-C12, MME-C15, MME-C17, MME-C18, MME-C19, MME-C20, MME-C21, MME-C22, MME-C23, MME-C24, MME-C25, MME-C26, MME-C27, MME-C30, MME-C35, MME-C38, MME-C43, MME-C44, MME-C48, MME-C50, MME-C52 | 5 | 是 |
| core.posttrain.eval | 后训练评估与能力回退 | 必学 | MME-C23 | 5 | 是 |
| core.posttrain.peft | 参数高效微调与蒸馏 | 必学 | MME-C22, MME-C30 | 5 | 是 |
| core.posttrain.sft | 监督微调与指令数据 | 必学 | MME-C22, MME-C23 | 5 | 是 |
| core.pretrain.dedup | 去重、污染与隐私 | 必学 | MME-C17 | 4 | 是 |
| core.pretrain.midtrain | 持续预训练与 Mid-training | 必学 | MME-C20 | 5 | 是 |
| core.pretrain.mixture | 数据选择、配比与课程 | 必学 | MME-C18, MME-C44 | 5 | 是 |
| core.pretrain.objective | 预训练理论基础与目标 | 必学 | MME-C15, MME-C20 | 4 | 是 |
| core.pretrain.optim | 训练优化与稳定性 | 必学 | MME-C04, MME-C21 | 5 | 是 |
| core.pretrain.quality | 数据清洗与质量控制 | 必学 | MME-C16, MME-C17, MME-C43 | 4 | 是 |
| core.pretrain.sources | 数据来源与分布 | 必学 | MME-C17 | 5 | 是 |
| core.pretrain.synthetic | 合成数据 | 必学 | MME-C18, MME-C44 | 5 | 是 |
| core.reasoning.rl | 推理强化学习 | 必学 | MME-C28 | 4 | 是 |
| core.rl.policy-opt | 策略优化算法家族 | 必学 | MME-C28, MME-C36 | 4 | 是 |
| core.rl.rlvr | 可验证奖励强化学习 | 必学 | MME-C28 | 4 | 是 |
| core.token.algorithms | 分词算法 | 必学 | MME-C10, MME-C31 | 5 | 是 |
| ev.eval.benchmarks | 静态基准与能力测量 | 必学 | MME-C37 | 5 | 是 |
| ev.eval.dynamic | 动态、自适应与抗污染评估 | 必学 | MME-C42 | 4 | 是 |
| ev.eval.generation | 生成质量评估 | 必学 | MME-C38, MME-C39 | 4 | 是 |
| ev.eval.stats | 统计显著性与不确定性 | 必学 | MME-C02, MME-C42 | 5 | 是 |
| ev.eval.theory | 评估理论、指标与基准设计 | 必学 | MME-C37 | 5 | 是 |
| ev.res.artifact | 论文、模型卡、数据卡与开源 | 必学 | MME-C19, MME-C55 | 4 | 是 |
| ev.res.experiment | 对照实验、消融与混杂 | 必学 | MME-C54 | 5 | 是 |
| ev.res.integrity | 元科学、泄漏与科研诚信 | 必学 | MME-C55 | 4 | 是 |
| ev.res.method | 研究问题、假设与可证伪性 | 必学 | MME-C54 | 5 | 是 |
| ev.res.repro | 可复现性与实验管理 | 必学 | MME-C42, MME-C55 | 5 | 是 |
| ev.res.stats | 统计推断与效应量 | 必学 | MME-C54 | 5 | 是 |
| ev.safe.attack | 越狱、注入与对抗攻击 | 必学 | MME-C40 | 4 | 是 |
| ev.safe.multimodal | 多模态安全：视觉、音频与跨模态攻击 | 必学 | MME-C40, MME-C53 | 5 | 是 |
| fnd.dl.architecture | 深度网络架构与归一化 | 必学 | MME-C06 | 5 | 是 |
| fnd.dl.diffusion | 扩散模型与流匹配 | 必学 | MME-C06, MME-C29 | 5 | 是 |
| fnd.dl.generative | 生成模型基础 | 必学 | MME-C03 | 5 | 是 |
| fnd.dl.training | 深度学习训练实践 | 必学 | MME-C04 | 4 | 是 |
| fnd.eng.hpc | 数值计算与性能基础 | 必学 | MME-C06 | 4 | 是 |
| fnd.math.calculus | 微积分与最优化基础 | 必学 | MME-C01 | 4 | 是 |
| fnd.math.highdim | 高维概率与随机矩阵 | 必学 | MME-C01 | 5 | 是 |
| fnd.math.information | 信息论与熵 | 必学 | MME-C03, MME-C14 | 5 | 是 |
| fnd.math.linear | 线性代数与矩阵分析 | 必学 | MME-C01 | 5 | 是 |
| fnd.math.probability | 概率论与统计推断 | 必学 | MME-C02 | 5 | 是 |
| fnd.ml.optimization | 优化理论 | 必学 | MME-C04 | 5 | 是 |
| fnd.ml.representation | 表示学习与自监督 | 必学 | MME-C07, MME-C14 | 4 | 是 |
| fnd.ml.statistics | 模型评估与统计推断 | 必学 | MME-C02 | 4 | 是 |
| fnd.nlp.seq2seq | 循环网络与 Seq2Seq | 必学 | MME-C10 | 4 | 是 |
| sys.inf.multimodal | 多模态与扩散推理服务 | 必学 | MME-C09, MME-C32, MME-C46, MME-C47 | 3 | 是 |
| sys.train.data | 数据预处理与加载系统 | 必学 | MME-C43 | 6 | 是 |
| agt.found.planning | 任务分解与规划 | 重点 | MME-C50 | 5 | 是 |
| agt.harness.computer | Computer-Use 与浏览器 Agent | 重点 | MME-C50 | 5 | 是 |
| agt.harness.realtime | 实时语音与全双工 Agent | 重点 | MME-C33, MME-C49 | 4 | 是 |
| agt.harness.tools | 工具定义与函数调用 | 重点 | MME-C50 | 5 | 是 |
| app.rag.dense | 稠密检索与表示 | 重点 | MME-C51 | 5 | 是 |
| app.rag.grounded | 证据核验、引用与幻觉 | 重点 | MME-C51 | 4 | 是 |
| app.rag.index | 文档解析、分块与索引 | 重点 | MME-C51 | 4 | 是 |
| app.rag.multimodal | 多模态与长文档 RAG | 重点 | MME-C51 | 4 | 是 |
| core.posttrain.dpo | 直接偏好优化 | 重点 | MME-C36 | 4 | 是 |
| core.pretrain.batch | 训练样本组织 | 重点 | MME-C21 | 4 | 是 |
| core.pretrain.eval | 预训练评估与科学方法 | 重点 | MME-C19 | 4 | 是 |
| core.pretrain.scaling | Scaling Laws | 重点 | MME-C21 | 5 | 是 |
| core.reasoning.cot | 思维链与提示式推理 | 重点 | MME-C27 | 4 | 是 |
| core.reasoning.search | 采样、搜索与自洽 | 重点 | MME-C27 | 4 | 是 |
| core.reasoning.tools | 程序执行与工具增强推理 | 重点 | MME-C27 | 4 | 是 |
| core.token.repr | 表示学习与线性表示 | 重点 | MME-C13 | 4 | 是 |
| ev.eval.context | 长上下文评估 | 重点 | MME-C25 | 4 | 是 |
| ev.eval.human | 人评、标注一致性与盲评 | 重点 | MME-C39 | 4 | 是 |
| ev.eval.judge | LLM-as-a-Judge 与裁判校准 | 重点 | MME-C39 | 5 | 是 |
| ev.res.ethics | 研究伦理、许可与审稿 | 重点 | MME-C57 | 4 | 是 |
| ev.res.literature | 文献阅读、综述与证据分级 | 重点 | MME-C56 | 4 | 是 |
| ev.res.scaling | 小规模实验与规模化外推 | 重点 | MME-C56 | 5 | 是 |
| ev.safe.defense | 防御、红队与系统卡 | 重点 | MME-C57 | 5 | 是 |
| ev.safe.governance | 治理、法规与标准 | 重点 | MME-C41, MME-C57 | 5 | 是 |
| ev.safe.privacy | 隐私、记忆与数据保护 | 重点 | MME-C19, MME-C41 | 5 | 是 |
| fnd.ml.causal | 因果推断与因果机器学习 | 重点 | MME-C05 | 4 | 是 |
| fnd.ml.learning | 学习理论与泛化 | 重点 | MME-C05 | 5 | 是 |
| fnd.ml.shift | 分布偏移、鲁棒性与 OOD 泛化 | 重点 | MME-C05 | 5 | 是 |
| sys.inf.edge | 端侧与边缘推理 | 重点 | MME-C47 | 4 | 是 |
| sys.inf.kv | KV Cache 与自回归解码 | 重点 | MME-C47 | 4 | 是 |
| sys.inf.kvcache | KV Cache 压缩、分层与生命周期 | 重点 | MME-C09 | 3 | 是 |
| sys.inf.quant | 量化与压缩 | 重点 | MME-C46 | 5 | 是 |
| sys.inf.serving | 服务指标、调度与容量 | 重点 | MME-C47, MME-C49 | 5 | 是 |
| sys.inf.spec | 投机解码与并行解码 | 重点 | MME-C46 | 5 | 是 |
| sys.train.efficiency | 吞吐、MFU 与成本 | 重点 | MME-C45, MME-C56 | 5 | 是 |
| sys.train.longctx | 长上下文训练系统 | 重点 | MME-C45 | 4 | 是 |
| sys.train.memory | 显存管理与重计算 | 重点 | MME-C45 | 4 | 是 |
| sys.train.parallel | 并行策略 | 重点 | MME-C45 | 5 | 是 |
| agt.found.world | 世界模型与环境交互 | 进阶 | MME-C34 | 4 | 是 |
| core.mm.embodied | 具身智能与端侧模型 | 进阶 | MME-C26, MME-C34, MME-C48, MME-C52 | 4 | 是 |
| core.rl.offline | 离线 RL 与模仿学习 | 进阶 | MME-C48 | 5 | 是 |
| fnd.dl.gnn | 图神经网络与几何深度学习 | 进阶 | MME-C26, MME-C52 | 4 | 是 |
| ev.safe.harm | 风险分类与危害 | 选修 | MME-C53 | 5 | 是 |

## 4. 路径升级记录

- 原路径：3 个核心阶段、23 个主题，缺少视觉 token 压缩、多模态数据配方、长视频/世界模型、统一多模态 RL 与视觉注入等深度。
- 升级后：5 个核心阶段（114 主题）+ 5 个进阶组（64 主题）+ 2 个前沿组（16 主题）+ 16 道面试重点；路径覆盖 194 主题，先修闭包 0。
- 校验：validateKnowledge errors 0 / warnings 0；validateCareer errors 0 / warnings 0；100/100 职业主题对齐。

## 5. 残余缺口

- 未新增工程实战/可运行代码/Demo（按目标约束）；岗位页只做理论、分析与专业判断。
- 世界模型、全双工语音、具身 VLA 与 3D 空间智能仍处早期，前沿专题标注为“试点/观察”，后续需持续跟踪新证据。
- 岗位样本未覆盖全部中国模型实验室、欧洲/日韩、传统行业与公共部门；后续可补充样本与跨文化/多语言评估证据。
- 多模态 Agent 的长时程评估、视觉注入防御与内容溯源仍缺统一标准，指南给出的是当前最佳实践与门禁建议。

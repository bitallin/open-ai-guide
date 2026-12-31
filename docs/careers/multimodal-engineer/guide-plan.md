# 多模态算法工程师岗位指南 · 课程设计与执行计划

- 开始日期：2026-12-30
- 状态：**已完成（10 篇 / 25 章 / 98 页；自动与浏览器验收通过）**
- 依据：`docs/design/34-guide-system.md`、`docs/design/26-multimodal-career-guide.md`、`src/data/careers/multimodal-*.json` 与 `src/data/knowledge/`。
- 参考体验：单页一个概念、连续阅读、少即是多；并用逆向教学设计从专家能力反推课程。

## 1. 逆向教学设计

终局能力：在给定数据、算力、显存、延迟与安全约束下，把图像、视频、语音与文本变成**可复现、可评估、可部署**的多模态能力。专家不是“会调某个模型”，而是能把模糊需求写成 token 预算、数据配方、训练阶段、评估口径与发布门禁，并用证据而不是演示做取舍。

由此反推七层能力：

1. **问题定义与约束**：能力目标、分辨率/token 预算、延迟/成本、数据与安全边界；
2. **表征与编码**：视觉/音频/视频主干、动态分辨率、位置编码、连接器与 token 压缩；
3. **对齐与预训练**：对比/生成式对齐、多模态数据配方、阶段划分与模态平衡；
4. **理解与推理**：VLM 架构、视觉指令微调、OCR/文档/视频/空间理解、幻觉与视觉推理 RL；
5. **生成与统一**：扩散/流匹配/DiT、可控生成、视频/音频/世界模型、统一任意到任意与生成 RL；
6. **评估与安全**：分层指标、统计与配对检验、污染审计、裁判校准、视觉注入与治理；
7. **系统与扩展**：数据管线、分布式训练、EPD 服务、端侧、具身 VLA、多模态 Agent 与成本建模。

七层能力对应全书十篇：岗位认知 → 必要语言 → 核心理论 → VLM 理解 → 生成与统一 → 评估与安全 → 系统工程 → 高级扩展 → 研究前沿 → 面试与综合挑战。

## 2. 全书结构

| 篇 | 章 | 页数 | 能力阶段 |
| --- | --- | ---: | --- |
| start 入门 · 岗位认知 | 认识这个岗位；演进、原理与阅读地图 | 5 | 定位与边界 |
| foundations 基础 · 必要的多模态语言 | 数学、统计与信息论；优化、泛化与分布偏移；信号、架构与算力 | 9 | S0 |
| theory 核心理论 · 模态表征、对齐与预训练 | 模态表征与编码器；跨模态对齐与多模态预训练 | 15 | S1–S2 |
| techniques 关键技术 · 视觉语言模型与多模态理解 | VLM 架构与训练配方；高分辨率、文档、视频与空间理解；多模态推理与后训练 | 10 | S3 |
| generation 关键技术 · 生成模型与统一多模态 | 图像生成基础；视频、音频与世界模型；统一模型与生成对齐 | 11 | S4 |
| evaluation 评估与安全 · 多模态评估、幻觉与安全治理 | 能力与生成评估；安全、偏差与治理；治理与内容安全 | 10 | S5 |
| systems 系统工程 · 数据、训练、服务与成本 | 数据与训练系统；推理与服务；可靠性与成本 | 11 | S6 |
| advanced 高级进阶 · 具身、交互、Agent 与领域扩展 | 具身与实时交互；多模态 Agent 与检索；3D、空间与垂直领域 | 10 | S7 |
| frontier 研究前沿 · 正在变化的问题 | 前沿专题 | 10 | F1–F10 |
| interview 面试与综合挑战 | 面试体系；综合挑战与成长 | 7 | 全能力 |

全书 10 篇 / 25 章 / 98 页；每页 1 个核心问题，正文 1,100–2,600 汉字（目标 1,500–2,100），至少 3 个二级标题，含 Insight、Warning/Compare、Reflection、Exercise、FurtherReading。

## 3. 逐页规格

每页的 `atoms` 同时承担“原子知识关联”和“能力/职业主题/面试题/前沿覆盖”的映射；完整机器可读规格见 `guide-spec.json`。

### 入门 · 岗位认知

先看清多模态算法工程师交付什么、一天如何工作、技术主线如何演进，再拿到整本书的阅读地图。

**认识这个岗位**

- `what-is-multimodal-engineer` · 什么是多模态算法工程师 — 多模态算法工程师在 token 预算、数据配方、对齐目标与安全边界之间做证据化取舍，把图像、视频、语音与文本变成可训练、可评估、可部署的能力。
- `a-day-in-multimodal` · 多模态算法工程师的一天 — 沿着 Vela Lab 的 Prism 数据平台、Aperture 评估系统与 Vela-M 一次文档 OCR 回归排查，看多模态工程师如何在假设、实验、评估与协作之间做决定。

**演进、原理与阅读地图**

- `multimodal-history` · 从手工特征到原生全模态：技术演进主线 — 多模态模型经历视觉主干、对比对齐、VLM 指令微调、视觉推理 RL、扩散与统一生成、原生全模态六次重心迁移，每次都由上一代方法的瓶颈推动。
- `multimodal-first-principles` · 第一性原理：把多模态问题写成可计算的对象 — 多模态的核心难点是：不同模态的信号先被压缩成 token，再在有限预算下共享表示、对齐语义、验证证据；把任何问题写成 token 预算、目标函数与评估口径，才能比较方案。
- `how-to-read-this-book` · 如何阅读这本书：课程地图与实践路径 — 全书十篇按“认知 → 基础 → 表征与预训练 → 理解 → 生成 → 评估与安全 → 系统 → 扩展 → 前沿 → 面试”递进；每页一个核心问题，顺着目录读即可建立完整能力。

### 基础 · 必要的多模态语言

补齐线性代数、概率统计、信息论、优化与泛化、信号与架构、算力与测量九类最小语言，为后续每一条多模态结论提供可计算的语言。

**数学、统计与信息论**

- `linear-algebra-and-representation-geometry` · 线性代数、几何与高维表示 — 视觉与语言表示都活在高维空间里：内积与范数定义相似度，SVD 与低秩解释压缩，高维几何解释为什么“最近邻”会失效、为什么共享嵌入空间难以同时容纳理解与生成。
- `probability-statistics-and-evaluation-inference` · 概率统计、不确定性与评估推断 — 多模态评估的每个分数都是估计量：样本量、配对结构与分层决定置信区间；不理解概率统计，就无法判断“涨了 2 个点”是能力还是噪声。
- `information-theory-contrastive-and-generative` · 信息论：对比目标与生成目标 — InfoNCE 是互信息的变分下界，扩散与自回归目标本质上是负对数似然的不同参数化；用信息论语言看，对比对齐与生成式对齐是在用不同方式传递“视觉—语言”之间的互信息。

**优化、泛化与分布偏移**

- `optimization-training-dynamics-and-stability` · 优化、训练动力学与数值稳定 — 多模态训练同时优化多个损失、处理变分辨率与变长度批次，梯度尺度、学习率与精度问题会被放大；理解优化动力学，才能解释 loss spike 与模态失衡。
- `generalization-shift-and-robustness` · 泛化、分布偏移与鲁棒性 — 多模态模型最容易在分布偏移上“看起来会”：换分辨率、换拍摄设备、换语言、换图表样式，性能就可能坍塌；泛化与因果视角帮你区分真能力与捷径。
- `measurement-statistics-and-experiment-basics` · 测量、统计与实验基础 — 一次可信的多模态实验要先冻结口径，再决定对照、样本量与停止规则；测量误差、配对结构与归因方法决定你能从实验里得到多少信息。

**信号、架构与算力**

- `image-video-audio-signal-foundations` · 图像、视频与音频信号基础 — 像素、帧率、采样率与压缩格式决定了模型能看到的原始信息上限；不理解信号采样与编码，就无法判断“看不清、听不清”是数据丢失还是模型能力。
- `diffusion-and-flow-foundations` · 扩散与流匹配基础 — 扩散模型学习去噪，流匹配学习速度场，自回归模型学习离散 token 分布；三种生成范式共享“用条件分布逼近数据分布”的核心，但采样路径、步数与可控性不同。
- `compute-memory-and-parallelism-foundations` · 算力、显存与并行基础 — 多模态训练的显存账单由参数、梯度、优化器状态、激活与变长视觉 token 共同决定；不先算清这张账单，任何架构与数据方案都只是空谈。

### 核心理论 · 模态表征、对齐与预训练

从视觉/音频/视频编码器、分辨率与 token 预算、连接器与融合，到对比/生成式对齐、多模态数据配方与预训练扩展；理解多模态模型的能力从哪里来、上限由什么决定。

**模态表征与编码器**

- `vision-backbones-and-self-supervised-representation` · 视觉主干、归纳偏置与自监督表征 — ViT 用切块与自注意力替代卷积的局部先验，换来可扩展的表征学习；自监督（对比、掩码、蒸馏）让视觉主干在海量无标注图像上获得通用表示。
- `resolution-position-encoding-and-token-budget` · 分辨率、位置编码与视觉 token 预算 — 视觉 token 数随分辨率平方增长，位置编码决定模型能否理解 2D 布局与任意纵横比；动态分辨率与切块策略是在细节、token 预算与位置一致性之间的取舍。
- `visual-token-compression-and-efficiency` · 视觉 token 压缩与多模态推理效率 — 视觉 token 占据大量上下文与 KV 显存，压缩（重采样、合并、嵌套、编码器解耦）能显著降本，但会丢细节；能否“压缩 4 倍不掉点”必须用分层评估与对照回答。
- `speech-audio-representation-and-neural-codecs` · 语音与音频表征、神经编解码 — 语音既可以用频谱特征输入，也可以离散化为神经音频 codec token；ASR、音频理解与语音生成共享同一套“波形—表征—token”的接口设计。
- `video-spatiotemporal-representation` · 视频时空表征与时序建模 — 视频是带时间维的图像序列：帧采样、时空 patch、3D 卷积与时间注意力决定模型看到什么；长视频理解则要在 token 预算、时序记忆与检索之间取得平衡。
- `connectors-and-multimodal-fusion-architectures` · 连接器与多模态融合架构 — 连接器决定视觉特征以多少 token、什么方式进入语言模型：MLP 投影、Q-Former 重采样、交叉注意力与早期融合各有信息瓶颈与成本；冻结/解冻策略决定训练哪些部分。
- `modality-gap-shared-and-disentangled-representations` · 模态鸿沟、表示对齐与共享/解耦编码 — 图像与语言在统计结构、采样率与语义密度上差异巨大；共享嵌入空间利于检索与对齐，解耦表示利于生成与可控编辑，二者之间的张力是统一模型的核心难题。

**跨模态对齐与多模态预训练**

- `contrastive-alignment-clip-siglip-and-infonce` · 对比学习：CLIP、SigLIP 与 InfoNCE — CLIP 用对称 InfoNCE 把匹配的图文拉近、不匹配的推远；温度控制分布锐度，batch 提供负样本，SigLIP 用成对 sigmoid 去掉批内归一化，改变了大 batch 的依赖。
- `generative-alignment-captioning-and-description` · 生成式对齐：描述、captioning 与知识迁移 — 对比学习擅长检索却难以处理组合、否定与计数；生成式对齐用 caption 条件似然把视觉编码器与语言模型联合训练，让模型学会“描述”而不只是“匹配”。
- `alignment-data-noise-scale-and-compositionality` · 对齐数据的噪声、规模与组合性局限 — 图文对规模巨大但噪声也巨大：alt-text 短路、模板化描述与长尾缺失会塑造模型的偏差；对比对齐在组合性、否定与计数上存在结构性盲区。
- `multimodal-data-collection-filtering-and-dedup` · 多模态数据采集、过滤与去重 — 多模态数据管线要同时处理图像质量、文本质量、图文一致性与许可：分辨率/长宽比过滤、OCR 合成、CLIP 分数过滤、哈希与 embedding 去重各有误杀与漏放。
- `synthetic-captions-interleaved-data-and-mixture` · 合成描述、交错语料与数据配比 — 合成 caption 提升描述密度与细节覆盖，交错图文网页提供真实上下文，纯对话与 OCR 数据补齐能力短板；配比决定模型把有限 token 预算花在哪种能力上。
- `data-quality-attribution-and-licensing` · 数据质量评估、数据归因与许可 — 数据是模型能力与风险的共同来源：质量评估要分层到感知/推理/OCR，数据归因要回答“哪条数据导致了哪项能力或错误”，许可与隐私审计决定能否发布。
- `multimodal-pretraining-objectives-and-stages` · 多模态预训练目标与训练阶段 — 主流 VLM 的训练分为对齐、预训练、mid-training 与 SFT 等阶段，每阶段的目标、数据、冻结策略与 token 预算不同；阶段划分错误是“能力没接上”的常见原因。
- `multimodal-scaling-stability-and-modality-imbalance` · 多模态 Scaling、训练稳定性与模态失衡 — 多模态没有一条简单的 Scaling Law：视觉 token、文本 token、分辨率与数据配比共同决定计算最优；不同模态的损失尺度与梯度冲突会导致模态失衡与语言能力回退。

### 关键技术 · 视觉语言模型与多模态理解

从 VLM 架构与视觉指令微调，到高分辨率文档、长视频、空间理解与视觉幻觉，再到多模态思维链与视觉推理 RL；掌握多模态理解的核心配方与诊断方法。

**VLM 架构与训练配方**

- `vlm-architecture-connectors-and-freezing` · VLM 架构、连接器与冻结策略 — VLM 的架构选择（连接器类型、token 数、视觉/语言模块谁冻结）决定训练成本与能力上限；从冻结编码器到全参数联合训练，每一步都要用消融回答“为什么解冻”。
- `visual-instruction-tuning-and-training-stages` · 视觉指令微调与多阶段训练 — 视觉指令微调（VIT）把预训练好的 VLM 变成能对话、能遵循任务格式的助手；多阶段训练中数据配比、解冻时机与学习率决定能力是否能稳健迁移。

**高分辨率、文档、视频与空间理解**

- `high-resolution-ocr-documents-and-charts` · 高分辨率、OCR、文档与图表理解 — 文档与小字 OCR 的难点是信息密度：分辨率、切块顺序、位置编码与 OCR 数据共同决定上限；局部裁剪与全局缩略图的组合是常见解法，但会增加 token 预算。
- `video-understanding-and-long-video-reasoning` · 视频理解与长视频时序推理 — 长视频理解受限于 token 预算与时间跨度：帧采样、时序汇聚、记忆与检索必须协同设计；只堆帧数会让成本平方增长，只做题干摘要又会丢事件细节。
- `spatial-3d-and-embodied-scene-understanding` · 空间、3D 与具身场景理解 — 空间理解要求模型不只是识别物体，还要回答“在哪里、多大、如何移动”；深度、相机位姿、3D 表示与具身数据把 2D 像素提升到三维场景。
- `vlm-hallucination-and-visual-faithfulness` · 幻觉、定位与视觉忠实性 — VLM 的幻觉有三种来源：语言先验盖过视觉证据、训练数据偏置、评估解码不稳定；抑制幻觉需要同时改数据、训练目标与解码，并用视觉必要性与反事实测试验证。

**多模态推理与后训练**

- `multimodal-chain-of-thought-visual-search-and-tools` · 多模态思维链、视觉搜索与工具增强 — 多模态推理把“看图”和“思考”交织起来：视觉搜索、区域裁剪、计算器与外部工具让模型按需取回证据，思维链则提供可检查的中间步骤。
- `visual-reasoning-rlvr-rewards-and-blind-diagnostics` · 视觉推理 RL：奖励、GRPO 与 Blind 诊断 — 视觉推理 RLVR 用可验证答案奖励强化推理；但准确率上涨可能来自语言先验或答案分布而不是“看图”，必须用 Blind、遮挡与反事实对照计算视觉依赖度。
- `vlm-rl-and-visual-grounding` · VLM 的 RL 后训练与视觉 grounding — VLM 的 RL 后训练需要同时处理两类奖励：可验证的答案奖励与基于定位的视觉奖励；视觉 grounding 要求模型把答案与图像区域、证据片段明确对应起来。
- `multimodal-posttraining-evaluation-and-regression` · 多模态后训练的评估与能力回退 — 多模态后训练很容易“修好一项、坏掉两项”：OCR、定位、幻觉、视频与纯文本能力都可能回退，必须建立分层评估与回退门禁。

### 关键技术 · 生成模型与统一多模态

从扩散、流匹配与 DiT，到条件控制、视频/音频生成、世界模型与统一任意到任意模型；理解生成质量、可控性、奖励 hack 与评估方法。

**图像生成基础**

- `diffusion-flow-matching-and-dit-objectives` · 扩散、流匹配与 DiT 目标 — 扩散模型学习从噪声到数据的去噪过程，流匹配学习从噪声到数据的速度场，DiT 用 Transformer 替代 U-Net 把扩散模型推向规模化；三者共享条件生成的核心框架。
- `conditional-control-editing-and-personalization` · 条件控制、编辑与个性化 — 可控生成要回答“用什么条件控制什么属性”：文本、边缘、深度、参考图与 LoRA 各控制不同层级；编辑与个性化则在保真、可控与一致性之间做取舍。
- `autoregressive-discrete-token-and-hybrid-generation` · 自回归、离散 token 与混合生成 — 自回归生成把图像/视频离散化为 token，复用语言模型的训练范式；混合生成（扩散头、多模态 token、并行解码）试图兼得质量与速度。

**视频、音频与世界模型**

- `video-generation-long-horizon-and-controllability` · 视频生成、长时程一致性与可控性 — 视频生成在图像生成之上增加了时间一致性与物理合理性：时空 VAE、3D 注意力、条件帧与轨迹控制共同决定长时程质量，而 token 数与显存成本随帧数快速膨胀。
- `speech-and-audio-generation-full-duplex` · 语音与音频生成、全双工交互 — 语音生成把文本或语义 token 转为波形，TTS、语音克隆与端到端语音对话共享 codec 与声学建模；全双工要求模型同时听与说，带来打断、延迟与状态管理难题。
- `world-models-interactive-generation-and-3d-simulation` · 世界模型、交互式生成与 3D 模拟 — 世界模型学习“如果我这样做，世界会怎样变化”：视频预测、可交互生成与 3D 仿真共享对状态、动作与时间一致性的建模，但评估与安全挑战更大。
- `audiovisual-generation-synchronization-and-evaluation` · 音视频联合生成、同步与评估 — 音视频联合生成（对白、音效、口型）要求跨模态时间对齐：声音与画面的时序偏差、音色一致性与语义匹配是核心指标，也容易被单模态指标掩盖。

**统一模型与生成对齐**

- `unified-any-to-any-models` · 统一任意到任意模型 — 统一模型用一套 Transformer 处理文本、图像、音频与视频的输入与输出；离散 token 早期融合、解耦编码加混合目标、模块化拼接是三条路线，各自面临表示冲突与训练取舍。
- `generation-model-rl-preference-and-reward-hacking` · 生成模型的 RL/偏好微调与奖励 hack — 生成模型的 RL 微调（DDPO、DPOK、Flow-GRPO、DanceGRPO 等）把采样轨迹当作动作序列；奖励模型或 CLIP 分数容易被 hack，导致奖励上涨而人评、多样性与指令遵循下降。
- `generation-quality-human-preference-and-judge-calibration` · 生成质量、人类偏好与裁判校准 — 生成质量不是单一分数：美学、指令遵循、忠实性、多样性与安全各有指标；人类偏好与自动裁判各有偏差，必须校准与组合使用。
- `generation-diversity-controllability-and-safety` · 生成多样性、可控性与安全 — 生成模型的能力上限由质量、可控性与多样性共同定义；安全风险包括深伪、版权、偏见与有害内容，需要训练期约束、推理期过滤与溯源机制共同治理。

### 评估与安全 · 多模态评估、幻觉与安全治理

从基准与统计、污染与裁判，到视觉越狱、提示注入、偏差与隐私、安全对齐与治理；把“看起来会”变成“可验证地会”。

**能力与生成评估**

- `multimodal-benchmarks-construct-validity-and-statistics` · 能力基准、构念效度与评估统计 — 多模态基准测的是构念还是题型技巧？构念效度、分层指标、样本量与配对检验决定一个分数能否代表能力；平均分最擅长掩盖关键短板。
- `multimodal-eval-contamination-leakage-and-reproducibility` · 评估污染、泄漏与可复现评测 — 多模态污染比文本更难查：图像哈希、截图变体、答案记忆与跨模态泄漏都可能让分数虚高；可复现评测要求冻结数据、提示、解码与判分器版本。
- `multimodal-judges-human-eval-and-agreement` · 人评、LLM 裁判与一致性 — 多模态裁判既要看文本又要看图像，容易受语言流畅度、位置与长度偏差影响；人评是金标准也会不一致，需要一致性系数、盲评与校准协议。

**安全、偏差与治理**

- `multimodal-safety-jailbreak-and-visual-prompt-injection` · 多模态安全、越狱与视觉提示注入 — 图像里的文字、音频里的指令、截图里的假界面都能成为攻击载体；视觉提示注入把不可信内容变成指令，威胁模型、权限边界与防御分层必须一起设计。
- `multimodal-red-teaming-and-threat-modeling` · 多模态红队、威胁模型与自适应攻击 — 红队不是“找几个坏例子”，而是按威胁模型系统搜索攻击：自适应攻击、迁移攻击与多轮组合攻击的强度不同，必须报告 ASR、误拒率与任务成功率。
- `bias-fairness-privacy-and-provenance` · 偏差、公平、隐私与内容溯源 — 多模态偏差体现在数据覆盖、表征与生成结果；隐私风险包括人脸/OCR/位置信息与训练记忆；内容溯源（水印、C2PA）是对抗深伪与版权争议的基础设施。
- `multimodal-safety-alignment-and-guardrails` · 安全对齐、护栏与纵深防御 — 安全对齐训练让模型学会拒绝有害请求，但对于图像/音频输入与 Agent 动作还远远不够；护栏要分布在输入、模型、输出与系统权限四层，并平衡安全与误拒。

**治理与内容安全**

- `multimodal-governance-model-cards-and-release` · 治理、模型卡/数据卡与发布门禁 — 发布不是“把权重放上去”：模型卡、数据卡、许可、风险披露与回滚预案构成发布门禁；治理要明确责任边界与上报条件，而不是事后补一份文档。
- `vertical-domain-multimodal-and-content-safety` · 垂直领域多模态与内容安全 — 医疗影像、自动驾驶、教育、工业质检与内容平台对多模态模型的要求各不相同：领域数据稀缺、错误代价高、合规约束强，必须单独定义指标与门禁。
- `content-provenance-watermarking-and-detection` · 内容溯源、水印与生成检测 — 生成内容检测与溯源是内容安全的两面：水印在生成时嵌入可验证信号，检测器事后判断来源；二者都可能被裁剪、压缩或对抗攻击削弱，需要与平台治理结合。

### 系统工程 · 数据、训练、服务与成本

把多模态能力做成可运行、可扩展、可负担的系统：数据管线、分布式训练、视觉 token 压缩、EPD 服务、端侧部署与成本建模。

**数据与训练系统**

- `multimodal-data-pipeline-engineering` · 多模态数据管线与质量过滤 — 多模态数据管线要处理图像解码、分辨率归一化、OCR、caption、嵌入去重与格式打包；吞吐瓶颈常在 CPU 侧的解码与预处理，而不是 GPU。
- `synthetic-data-flywheel-and-data-selection` · 合成数据与数据飞轮 — 合成数据与数据飞轮让模型“自我改进”：用模型生成 caption、问答与偏好数据，再过滤与选择；但自消费会引入偏差、崩溃与评估污染。
- `multimodal-distributed-training-and-memory` · 多模态分布式训练与显存 — 多模态训练的变长图像/视频序列与视觉 token 让显存与负载极不均衡；并行策略、重计算、序列打包与负载均衡必须一起设计。
- `multimodal-long-context-and-variable-resolution-training` · 长上下文与变分辨率训练系统 — 高分辨率图像与长视频会把单样本上下文推到数十万 token；变长序列带来打包、注意力掩码与位置编码一致性难题，需要专门的训练系统设计。

**推理与服务**

- `visual-token-budget-and-inference-efficiency` · 视觉 token 压缩与推理加速 — 推理成本由视觉 token 数、分辨率、输出长度与批处理共同决定；压缩、缓存、量化和投机解码每项都有适用条件与精度代价，要用分层评估验证。
- `multimodal-serving-epd-caching-and-quantization` · 多模态服务：EPD、缓存、量化与 SLO — 多模态推理的瓶颈在编码器（E）、预填充（P）与解码（D）之间不断移动；EPD 解耦、编码器缓存与连续批处理是核心架构，量化则要在显存与精度之间取舍。
- `speculative-and-parallel-decoding-for-multimodal` · 投机解码、并行解码与扩散加速 — 视觉 token 多、输出长、扩散步数多，是多模态延迟的三大来源；投机解码、并行解码、缓存复用与扩散蒸馏分别针对不同瓶颈。
- `edge-and-on-device-multimodal` · 多模态端侧与边缘部署 — 手机与端侧设备的多模态推理受限于内存、功耗与散热：模型压缩、量化、视觉编码器轻量化与云端协同是主线，隐私与离线能力是额外收益。

**可靠性与成本**

- `multimodal-serving-slos-and-capacity-planning` · 服务 SLO、容量与成本 — 多模态服务的 SLO（首 token 延迟、吞吐、可用性）与输入分辨率、图像数量强相关；容量规划要用分位数而不是平均值，并考虑突发与降级。
- `multimodal-observability-and-failure-analysis` · 可观测性、故障分析与回滚 — 多模态系统的故障常跨数据、预处理、模型、服务与评估五层：分辨率被静默降采样、图像解码失败、token 数异常、缓存脏数据都可能伪装成“模型变差”。
- `multimodal-compute-budget-and-cost-modeling` · 多模态算力预算与成本建模 — 多模态实验比文本贵：视觉 token 多、数据解码贵、评估需要裁判与人工；会算账才能决定做什么实验、何时扩规模、如何取舍分辨率。

### 高级进阶 · 具身、交互、Agent 与领域扩展

把多模态能力接入真实世界：VLA 与机器人、生成式动作策略、实时语音与全双工、Computer-Use Agent、多模态 RAG、3D 空间智能与垂直领域。

**具身与实时交互**

- `vla-and-robotic-multimodal` · VLA 与机器人多模态 — 视觉-语言-动作（VLA）模型把图像、指令与本体状态映射为动作；它继承了 VLM 的感知与推理，却要面对连续动作、实时控制与分布偏移的新约束。
- `generative-action-policies-diffusion-and-flow` · 生成式动作策略：扩散、ACT 与流匹配 — 动作策略可以是确定性的回归，也可以是生成式的：扩散策略、ACT 与流匹配能表达多模态动作分布，适合灵巧操作与长时程任务。
- `sim2real-and-embodied-data` · Sim-to-Real、系统辨识与具身数据 — 仿真便宜但会与真实世界有差距：域随机化、系统辨识与数字孪生缩小 sim-to-real gap；机器人数据的跨形态迁移与数据配比同样关键。
- `realtime-voice-and-full-duplex-agents` · 实时语音与全双工交互 — 实时语音助手要在几百毫秒内完成识别、理解与回应，还要支持打断、停顿与情绪；级联流水线与端到端语音模型各有延迟与表现取舍。

**多模态 Agent 与检索**

- `multimodal-agents-and-computer-use` · 多模态 Agent 与计算机使用 — Computer-Use Agent 通过截图理解界面并执行点击、输入与滚动；它把 VLM 的视觉定位、工具调用与长时程规划绑在一起，也放大了视觉注入与误操作的风险。
- `multimodal-retrieval-document-and-rag` · 多模态检索、文档与 RAG — 多模态 RAG 要检索图像、图表、页面与文本片段：嵌入模型、文档解析、分块与重排决定证据质量，引用与归因决定答案可信度。
- `multimodal-tool-use-and-planning` · 多模态工具使用、规划与长时程 — 多模态 Agent 需要调用裁剪、OCR、计算器、搜索与代码执行等工具；何时调用、如何把视觉证据带回上下文、如何在长时程中保持状态，是规划的核心问题。

**3D、空间与垂直领域**

- `3d-spatial-intelligence-and-multiview` · 3D、空间智能与多视角 — 3D 视觉从多视角图像恢复几何、相机与场景表示：多视图几何、NeRF/3DGS 与占用地图支撑机器人、自动驾驶与 AR 的空间理解。
- `multimodal-vertical-domains-medical-automotive-and-education` · 垂直领域多模态：医疗、自动驾驶与教育 — 垂直领域的多模态系统要在稀缺数据、高错误代价与强合规下工作：医疗影像、自动驾驶感知与教育评估各自有指标体系与验证路径。
- `multimodal-embodied-evaluation-and-safety` · 具身与交互系统的评估与安全 — 具身系统的评估不能只看成功率：还要看分布偏移、长时程稳定性、安全违规率与人机协作；安全涉及物理约束、权限与紧急停止。

### 研究前沿 · 正在变化的问题

十个前沿专题覆盖原生全模态、视觉推理 RL 与生成 RL、长视频与世界模型、多模态 Agent、数据配方、视觉 token 压缩与 EPD、多模态安全、实时语音、具身 VLA 与评估元科学。

**前沿专题**

- `frontier-map` · 前沿地图：十个正在变化的问题 — 十个前沿专题按主流、试点与观察标注成熟度；它们共同指向一个方向：多模态正在从“看图说话”走向原生统一、可验证推理与可交互的系统。
- `frontier-native-omni-unified` · 前沿一：原生全模态与统一理解/生成 — 统一模型试图用一个网络完成理解与生成，但理解偏好语义不变特征、生成偏好细节可重建特征；训练目标、数据与表示冲突是核心开放问题。
- `frontier-visual-reasoning-rl` · 前沿二：视觉推理 RL 与生成 RL — 视觉推理 RL 用可验证奖励强化“看图—推理”，生成 RL 把扩散采样写成策略优化；两者的共同难题是奖励设计、信用分配与视觉必要性验证。
- `frontier-long-video-and-world-models` · 前沿三：长视频、音视频联合与世界模型 — 长视频生成、音视频联合建模与交互式世界模型把时间一致性与物理合理性推到前台；评估（记忆、物理、可控性）与方法同样不成熟。
- `frontier-multimodal-agents-computer-use` · 前沿四：多模态 Agent 与计算机使用 — Computer-Use Agent 把视觉理解转成可执行动作；长时程、屏幕定位、工具协议与安全审批是落地瓶颈，基准与评估也在快速演化。
- `frontier-data-recipe-synthetic` · 前沿五：多模态数据配方、合成数据与自适应选择 — 高质量图文数据接近瓶颈，合成 caption、交错语料与自适应数据选择成为主线；但合成数据的偏差、模型崩溃与评估污染需要系统审计。
- `frontier-visual-token-compression-epd` · 前沿六：视觉 token 压缩与 EPD 服务 — 视觉 token 成本推动压缩（重采样、合并、嵌套、稀疏注意力）与 EPD 解耦服务；压缩的精度代价与服务的延迟—吞吐权衡仍在快速变化。
- `frontier-multimodal-safety-injection` · 前沿七：多模态安全、视觉提示注入与自适应红队 — 视觉提示注入把不可信图像变成指令，自适应红队则持续寻找新载体；防御需要渲染隔离、OCR 门控、权限最小化与审计的组合。
- `frontier-realtime-voice` · 前沿八：实时语音与全双工交互 — 实时语音从级联 ASR→LLM→TTS 走向端到端 speech-to-speech；全双工要求同时听说的状态管理、打断与低延迟，评估也转向交互质量。
- `frontier-embodied-vla-and-eval-metascience` · 前沿九与十：具身 VLA、空间智能与评估元科学 — VLA 与空间智能把多模态推进物理世界，评估元科学则追问“我们的分数还可信吗”：构念效度、污染、裁判与长时程评估共同定义下一代的评测标准。

### 面试与综合挑战

用基础、原理、推导、场景、系统设计与追问六类题检验能力，再用六个综合挑战与作品集把全书收束为可展示的专业能力。

**面试体系**

- `interview-map` · 多模态算法工程师面试地图与评分逻辑 — 面试考察六层能力：基础、原理、推导、场景分析、系统设计与深入追问；每一层都要求把假设、证据、成本与边界说清楚，而不是背结论。
- `interview-foundations-and-derivations` · 基础与推导题：InfoNCE、token/KV、DDPM/CFG 与 GRPO — 推导题考察能否从定义走到结论并说明假设：InfoNCE 梯度与温度、视觉 token 与 KV 显存、DDPM 与 CFG、GRPO 优势估计是最常见的四类手算。
- `interview-principles-and-scenarios` · 原理与场景题：从 OCR 失败到污染审计 — 原理题问机制，场景题问诊断：文档 OCR 差、视觉推理 RL 涨点但不看图、生成奖励 hack、训练 loss spike 与评测污染，都需要按症状走到检查顺序。
- `interview-system-design-and-followups` · 系统设计与追问：训练、服务、评测与安全治理 — 系统设计题考察把需求变成系统：数据配方与训练流水线、多模态服务与 EPD、评测体系与发布门禁、多模态 RL 流程；追问则考察统一模型、数据 Scaling、安全治理与发布伦理。

**综合挑战与成长**

- `capstone-challenges` · 六个综合挑战：从文档诊断到视觉注入防御 — 六个综合挑战把全书能力串起来：文档 OCR 诊断、视觉推理 RL 的 Blind 对照、生成 RL 奖励 hack、训练失稳取证、评测污染审计与视觉提示注入防御。
- `career-growth` · 能力阶梯、作品集与职业成长 — 从 L1 到 L4，成长体现在能定义多模态问题、做出可解释的取舍、建立可复用的配方与评估体系并培养他人；作品集应展示判断与证据，而不只是模型演示。
- `multimodal-writing-and-communication` · 技术写作、模型卡与跨团队沟通 — 多模态结论的说服力取决于能否把能力、数据、评估、成本与风险写清楚；技术报告、模型卡、评审回复与跨团队沟通共享同一套结构化表达。

## 4. 贯穿案例与一致性约定

- **Vela Lab（维拉实验室）**：多模态数据平台 **Prism**，评估系统 **Aperture**，推理服务 **Relay**；模型线 **Vela-M1 → Vela-M2 → Vela-M-Omni**，生成模型 **Mosaic**，实时语音 **Echo**，具身线 **Vela-VLA**。案例数字均为教学示意。
- 符号：视觉 token 数 $N_v$、视觉依赖度 $\Delta_{vis}$、温度 $\tau$、批大小 $B$、KL 系数 $\beta$、组大小 $G$、裁剪 $\epsilon$、引导系数 $s$、时间步 $t$、$\bar\alpha_t$、显存 $M$。
- 证据分层：经典理论 / 行业主流 / 前沿试点 / 观察项；2025–2026 预印本明确标注，不写成定论。
- 交付闭环六步 MV1–MV6：定义能力与约束 → 审计数据与配方 → 选择编码器/连接器/生成路线 → 训练与后训练 → 分层评估与安全审计 → 服务化、发布与监控。
- 六类面试题 F/P/D/S/SD/FU 与六维评分；六个综合挑战 C1–C6 对应职业指南剧本 PB1–PB6。

## 5. 验收约定

- 结构：10 篇 / 25 章 / 98 页；每页 `atoms` ≥ 2、`outcomes` 2–4、`summary` ≥ 20 字符；每页恰 1 个 Insight、至少 1 个 Warning/Compare、1 个 Reflection、1 个 Exercise、1 个 FurtherReading；每页 ≥ 3 个二级标题。
- 覆盖：57/57 能力、100/100 职业主题、36/36 面试题、10/10 研究前沿，均由页面 atoms 映射。
- 质量：`guide-report --role multimodal-engineer --strict` 0 issues / 0 warnings；`guide:check`、`npm run check`、`npm run build`、`npm test`、`npm run test:browser` 全部通过。
- 审校：初学者、资深工程师、领域专家、技术编辑四个视角逐页审阅并在最终报告记录修复。

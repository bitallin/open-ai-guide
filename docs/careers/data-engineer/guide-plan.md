# 大模型数据工程师岗位指南（Guide）· 课程设计与执行计划

- 开始日期：2026-12-29
- 状态：**已完成（10 篇 / 23 章 / 89 页；自动与浏览器验收通过）**
- 目标：把 `/guides/data-engineer/` 从参考版落地页重构为从入门到专家的完整在线技术书，与 Agent Harness（73 页）、Agent 应用（69 页）、Agent Infra（80 页）、大模型预训练（86 页）并列。
- 依据：`docs/design/34-guide-system.md`（内容模型与阅读系统）、`docs/design/22-data-engineer-career-guide.md`、`src/data/careers/data-*.json`（8 领域 / 41 项能力 / 7 个学习阶段 / 36 道面试题 / 10 个研究前沿 / 6 个演进阶段）与 `src/data/knowledge/`（46 个相关主题、209 个知识单元与唯一归属原子正文）。
- 参考体验：<https://harness-guide.com/zh/guide/what-is-harness/>（单页一概念、连续阅读、少即是多）；课程与教材（Stanford CS336: Language Modeling from Scratch、Datasheets for Datasets、The Turing Way、Designing Machine Learning Systems）；官方规范与文档（EU AI Act 第 53 条、加州 AB 2013、Datatrove、Data-Juicer、Ray Data、Apache Spark、Apache Arrow、Apache Parquet、Apache Iceberg、Hugging Face Datasets）；技术报告与开放语料（FineWeb、DCLM、Dolma、FineWeb2、Nemotron-CC、RedPajama 系列、The Stack、DataComp/DataComp-LM/DataComp-VLM、FineVision、BeyondWeb、Data Provenance Initiative、OriginBlame）；经典与 2021–2026 论文（Deduplicating Training Data Makes Language Models Better、SemDeDup、DoReMi、Data Mixing Laws、RegMix、DSIR、Data Selection Survey、Self-Instruct、Is Model Collapse Inevitable、Scaling Laws of Synthetic Data、LiveBench、Benchmarking Benchmark Leakage）与代表性招聘原文（27 条 A 级官方 ATS 记录）。

## 1. 深度调研摘要

### 1.1 岗位与边界

- **岗位一句话**：大模型数据工程师是把研究对能力的需求翻译为数据规格与数据契约，并把原始网页、授权语料、人工数据与合成数据加工成**可训练、可追溯、可复现、合规且能证明有效**的数据资产的人。
- **职责八件事**：① 数据需求与契约；② 来源发现、获取与授权；③ 接入、解析与规范化（含多语言与多模态）；④ 去重、质量过滤、安全与去污染；⑤ 配比、选择、课程、合成与数据消融；⑥ 分词、打包、schema、版本与发布；⑦ 分布式管线、幂等回填、存储、血统、成本与可观测；⑧ 标注运营、数据评估、治理合规与前沿判断。
- **与相邻角色的边界**：
  - **大模型预训练工程师**：决定训练用什么分布、配比、课程与退火，并对模型结构与训练系统负责；数据工程师交付带版本、处理标签、质量统计、去重指纹与污染审计的数据集，并共同验证数据选择对损失与能力的影响。
  - **大模型后训练工程师**：负责 SFT、偏好优化、RLHF/RLVR 与行为控制；数据工程师提供 SFT/偏好/rubric/RL 轨迹/环境的 schema、生产、过滤、版本与质量门禁。
  - **AI Infra / 通用数据平台**：提供计算、存储、调度、隔离与 SRE；数据工程师定义数据作业的读写模式、幂等语义、血统、吞吐与单位成本需求，并操作语料处理管线。
  - **大模型算法研究员**：提出数据选择、混合与合成的方法假设；数据工程师把方法变成可规模化的算子、实验、监控与证据。
  - **标注运营 / 领域专家**：管理标注员、供应商与专业内容；数据工程师设计任务 schema、指南与质检的量化模型、平台与质量门禁，二者共同对标注质量与成本负责。
  - **法务 / 隐私 / 安全**：决定法律结论、风险接受与安全政策；数据工程师负责让许可、同意、PII、删除与披露事实可追溯、可审计、可执行。
  - **评估 / 安全工程师**：设计基准与评测；数据工程师负责污染检测、去污染、动态基准接入与训练—评测隔离证据。
- **能力模型**：8 个能力领域（数据战略/来源许可 5 项 → 采集解析规范化 5 项 → 去重质量污染 7 项 → 配比合成课程 6 项 → 分词打包形态 4 项 → 数据管线基础设施 6 项 → 人工数据标注运营 4 项 → 数据评估治理前沿 4 项）→ 18 个模块 → 41 项能力（DT-C01…DT-C41）→ 46 个知识主题 / 209 个知识单元；L1–L4 四级资历。

### 1.2 技术演进主线（E1–E6）

1. **E1 2017–2020 启发式规则与开放语料**：Common Crawl + 规则清洗（C4/Gopher 式过滤、语言识别、段落抽取）与 BERT/GPT 范式；数据被视为“抓来洗完即可”的原料，缺少版本与许可审计。
2. **E2 2020–2022 去重、质量证据与规模治理**：精确/近似去重（后缀数组、MinHash-LSH）、困惑度过滤、数据质量与配比开始被当作研究对象；训练—测试重叠与重复带来的记忆效应成为证据。
3. **E3 2022–2023 开放数据堆、数据卡与审计**：Dolma、RefinedWeb、The Stack、DataComp 等开放语料与数据卡/数据声明实践；数据溯源与许可审计（Data Provenance Initiative）揭示供应链缺口；标注与指令数据开始规模化。
4. **E4 2024 受控数据配方、混合律与数据受限**：FineWeb/DCLM/FineWeb-Edu、DCLM-Baseline 把过滤与评估变成可比基准；Data Mixing Laws、DoReMi、RegMix、DSIR 让配比成为可优化对象；Chinchilla 约束下重复 epoch 与数据墙进入议程。
5. **E5 2025 数据理解、合成规模化与多语言/多模态**：FineWeb2 每语言管线、Nemotron-CC 合成改写与长视野数据、BeyondWeb 万亿级合成经验、FineVision/DataComp-VLM 多模态开放数据；人类数据与 RL 数据平台化。
6. **E6 2025–2026 数据平台化、RL/人类数据与监管证据**：数据策展平台（增量计算、血缘、资产复用）、数据处理原语基础设施、RL 环境与轨迹数据、模型化筛选/数据代理；EU AI Act 第 53 条与加州 AB 2013 等披露义务；评测污染与动态评测完整性压力上升。

**四条并行路线（T1–T4）**：来源与权利（从开放抓取到可审计的数据供应链）；质量与选择（从规则到模型化打分与自动配比）；合成与人类数据（从临时补量到可验证的数据生产）；数据基础设施（从离线脚本到可运营的数据平台）。四条路线并存而非替代：不同预算、语言、模态与合规约束下各有最优组合。

### 1.3 教学基线、证据分级与调研限制

- **证据分层**：经典机制（MinHash/LSH、Jaccard、BPE、交叉熵、κ 与置信区间）来自教材与长期实践；行业主流（Gopher/C4/FineWeb/DCLM/Dolma 管线、Parquet/Arrow/Spark/Ray、标注质控与数据卡）来自官方文档与技术报告；前沿研究（2024–2026 预印本、BeyondWeb、数据代理、自动配比）明确标注预印本/作者报告与证据等级。
- **教学原则**：一页一个核心问题，先 Insight 后机制，再给最小例子/公式/代码/图表与边界；示例公司、数字与配置均为虚构且标注“教学示意”；不把单篇论文数值当行业基准。
- **调研限制**：27 条 A 级岗位原文集中于美国头部模型厂商与 AI 数据公司；岗位命名漂移（Data Infra / Data Understanding / Data Platform / Human Data / Data Quality 等）；2025–2026 预印本与法规时效快，本指南不构成法律意见。

## 2. 逆向设计：终局能力

读完并完成练习后，读者能够独立设计、执行、诊断并交付一条大模型数据生产线：

1. **岗位判断与数据契约**：区分与预训练、后训练、数据平台、标注运营、法务的边界，把模糊需求写成可验收的数据规格、schema、质量门槛、责任人与停止条件。
2. **来源与权利**：构建来源地图与许可矩阵，处理版权、ToS、同意、隐私与删除义务，产出可审计的溯源与合规证据。
3. **解析与规范化**：把网页、PDF/Office、代码、学术与多模态数据稳定抽取为保留结构的文本，处理编码、Unicode、语言识别与多语言分层。
4. **去重、质量与安全**：设计精确/近邻/语义去重、规则/分类器/LLM 质量过滤、PII 与毒性过滤、污染检测与去污染，并度量误删与残余风险。
5. **配比、合成与实验**：用代理实验、混合律与消融证明配比、选择、课程、退火与合成数据改动的真实收益、成本与适用边界。
6. **数据形态**：训练/评估分词器、固定 token 统计口径、打包与文档边界、预训练/后训练/RL 数据 schema 与加载契约。
7. **平台与成本**：设计分布式、幂等、增量、可回填、带血统的数据管线；建立可观测、SLO、事故响应与单位 token 成本模型。
8. **人工数据与治理**：设计标注规范、校准、质检与供应商运营；建设数据卡、审计留存、删除传播、发布门禁与跨团队接口。
9. **前沿判断**：把论文与产品主张拆成假设、证据、成本与边界，为数据墙、自动配比、模型化筛选、验证式合成、多模态/RL 数据给出试点与退出条件。

**可观测验收**：每页 2–4 条可检验 `outcomes`；每页 Insight + Reflection + Exercise + FurtherReading + 至少一处 Warning/Compare；每页至少一个例子/代码/公式/图/表；2–5 个 atoms。**六个综合挑战（DC1–DC6）**：① 10T 原始网页 → 1T 高质量训练集；② 基准分数异常上涨的污染取证；③ 领域上采样 5 倍后通用能力下降；④ 合成数据上线前的质量与风险门禁；⑤ 20 万条 SFT/偏好标注质量事故；⑥ 管线吞吐/成本回归与幂等回填。

**面试主线**：36 题六类（F 基础 / P 原理 / D 推导 / S 场景 / SD 系统设计 / FU 追问）与第 10 篇五页面试正文一一对应；第 8 篇深水区提供推导与取证底座。

## 3. 贯穿案例：Meridian Lab 的 Atlas 数据计划

- **业务**：Meridian Lab 的 Atlas 系列数据生产线，为基座预训练、后训练与多模态训练提供数据资产。所有机构名、数字与配置均为教学示意，不映射任何真实机构。
- **失败代价**：10T 原始语料只交付 0.2T 可用 token（误杀/重复/解析失败）；基准分数虚高来自训练集污染；领域上采样导致通用能力回退；合成数据让分布坍缩；一次解析器回归让 30% 数据静默损坏；未清理的 PII 与许可缺失阻断发布；一次规则修正因无法增量回填造成两周停机。
- **D0（口径小实验）**：公共网页快照 200M 原始文档 → 120M token，单机，跑通“抽取 → 规范化 → 规则过滤 → 精确去重 → 打包”，建立口径账本与抽样报告。
- **D1（Atlas 2T v1 语料）**：网页/代码/数学/书籍 4 大域，2T token；MinHash 近邻去重、质量分类器、13-gram 去污染、manifest、Atlas v1 7B 的预训练数据。
- **D2（6T v2 与数据配方）**：扩域与多语言，DoReMi/RegMix 式代理实验确定配比，课程与退火数据，数据卡与污染审计。
- **D3（10T → 1T 平台）**：分布式处理、幂等回填、分区原子替换、血统查询、单位 token 成本、50+ 语言每语言管线。
- **D4（多模态 + 后训练/RL 数据）**：图文/音视频管线与合成监督；SFT/偏好/RL 轨迹/环境数据平台；标注运营与质检。
- **D5（发布与治理）**：许可矩阵、PII/删除传播、合规证据包、数据集发布门禁、跨团队契约与 Postmortem。
- **D6（2027 路线）**：模型化质量筛选、数据代理、自动配比、验证式合成、词元/记录级溯源与动态评测完整性。

**术语基线**：数据契约、数据规格、数据卡、数据声明、manifest、血统（lineage）、溯源（provenance）、内容寻址、幂等、增量回填、分区原子替换、保留率、有效 token、去重率、Jaccard、MinHash/LSH、shingles、语义去重、质量分类器、LLM-as-a-Judge、污染/去污染、PII、许可矩阵、robots/ToS、同意、删除传播、配比、课程、退火、mid-training、数据混合律、DoReMi、RegMix、DSIR、代理实验、消融、合成数据、模型崩溃、验证式合成、分词器、fertility、打包、文档边界掩码、位置重置、SFT、偏好、rubric、RLVR、rollout、轨迹、黄金集、κ/Krippendorff α、抽样审计、单位 token 成本、SLI/SLO、RPO/RTO。

## 4. 全书结构（10 篇 / 23 章 / 89 页）

> 页 slug 发布后不改名。目标每页 1,400–1,900 汉字（下限 1,100，上限 2,600）；每页以 `Insight` 开头（恰好一个），至少一个例子/代码/公式/图/表，一处 `Warning` 或 `Compare`，文末 `Reflection` + `Exercise` + `FurtherReading`，2–4 条 outcomes、2–5 个 atoms（以下清单为下限，可增补已存在的原子）。

### 第 1 篇 入门 · 岗位认知（5 页 / 2 章）

先看清数据工程师交付什么、一天如何工作、技术主线如何演进，再拿到整本书的阅读地图。

#### 第 what-is-data-engineer–a-day-in-data-engineer 页 · 认识这个岗位

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 1 | `what-is-data-engineer` | 什么是大模型数据工程师 | 这个岗位交付什么，与预训练、后训练、平台、标注与法务如何分工？ | 数据契约卡的八个字段；来源—处理—证据三角；六类职责；五个相邻角色边界；Atlas D0 | `core.pretrain.sources`, `ev.res.artifact`, `ev.res.repro`, `core.pretrain.quality`, `sys.train.data` |
| 2 | `a-day-in-data-engineer` | 数据工程师的一天 | 真实工作日如何从需求评审走到管线排障、质量抽检、发布与事故复盘？ | WF1–WF8 工作流；评审与值班；八类交付物；证据文化；Atlas D1 | `sys.train.data`, `core.pretrain.quality`, `core.pretrain.sources`, `ev.res.artifact`, `ev.res.repro` |

#### 第 data-engineer-history–how-to-read-this-book 页 · 演进与阅读地图

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 3 | `data-engineer-history` | 从启发式清洗到数据平台：技术演进主线 | 每一代数据工程为何出现、解决什么、又把瓶颈推到哪里？ | E1–E6 六个阶段；四条并行路线 T1–T4；2026 现状 | `core.pretrain.sources`, `core.pretrain.quality`, `core.pretrain.dedup`, `core.pretrain.mixture`, `core.pretrain.synthetic`, `core.pretrain.frontier` |
| 4 | `data-engineer-principles` | 第一性原理：把数据生产线变成可证伪的工程 | 哪些约束不随模型换代而改变？如何用契约、溯源、幂等与实验替代直觉？ | 四个约束、五条不变量；契约—溯源—版本—抽样—实验；证据等级与停止条件 | `core.pretrain.sources`, `ev.res.repro`, `ev.res.experiment`, `core.pretrain.eval`, `sys.train.data` |
| 5 | `how-to-read-this-book` | 阅读地图、贯穿案例与学习路线 | 如何读这本书，按背景该从哪里开始？ | 十篇依赖图；三条路线；Atlas Data D0–D6；术语与大纲约定 | `sys.train.data`, `core.pretrain.sources`, `core.pretrain.mixture`, `ev.res.repro` |

### 第 2 篇 基础 · 必要的数据科学语言（9 页 / 3 章）

补齐概率与抽样、信息与 token 计量、编码与语言学、存储与格式、分布式、模型学习、实验设计与标注的最小知识语言。

#### 第 probability-sampling-and-uncertainty–text-encoding-and-linguistics-basics 页 · 概率、信息与文本

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 6 | `probability-sampling-and-uncertainty` | 概率、抽样与不确定性 | 如何判断一个去重率、保留率或质量分是真的还是噪声？ | 期望、方差、标准误与 CLT；置信区间与 Wilson 区间；bootstrap；分层抽样与捕获—再捕获直觉 | `fnd.math.probability`, `fnd.ml.statistics`, `ev.eval.stats` |
| 7 | `information-and-token-metrics` | 信息论与 token 计量：bpb、压缩率与保留率 | 字节、字符、token、bpb 与保留率如何换算，为什么口径决定结论？ | 熵与 nats/bits；bpb；tokens/char 与 fertility；压缩率；漏斗保留率的分母；口径账本手算 | `fnd.math.information`, `core.token.vocab`, `core.token.eval`, `core.pretrain.eval` |
| 8 | `text-encoding-and-linguistics-basics` | 编码、Unicode、语言与规范化 | 同一段文本为何在不同管线里变成不同 token？ | UTF-8/UTF-16；码点、字素簇与规范化 NFC/NFKC；乱码与零宽字符；语言/文字系统；BPE 与 tokenization 直觉 | `fnd.nlp.linguistics`, `core.token.algorithms`, `fnd.nlp.lm` |

#### 第 storage-io-and-file-formats–distributed-computing-and-orchestration-basics 页 · 存储、格式与分布式

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 9 | `storage-io-and-file-formats` | 存储层次、对象存储与列式格式 | 数据管线的速度与成本由哪些存储和格式性质决定？ | HBM/SSD/对象存储；顺序与随机 I/O；Parquet/Arrow/JSONL/WebDataset；行式与列式；压缩；小文件问题；吞吐手算 | `sys.hw.storage`, `fnd.eng.os`, `sys.train.data` |
| 10 | `data-formats-and-schemas` | 训练数据 schema、序列化与加载契约 | 一份“可训练”的数据需要固定哪些字段与不变量？ | JSONL/Parquet/Arrow/token 分片；schema 演进；记录与文档边界；manifest；内容哈希；加载器接口 | `sys.train.data`, `core.pretrain.batch`, `ev.res.repro` |
| 11 | `distributed-computing-and-orchestration-basics` | 分布式执行、作业编排与数据流 | 单机管线怎样扩展成可重试、可观测的分布式作业？ | 分区、map/shuffle、数据倾斜；Spark/Ray/Data-Juicer/Datatrove；DAG 编排；幂等重试；资源与成本 | `fnd.eng.networks`, `fnd.eng.os`, `sys.train.data`, `sys.train.efficiency` |

#### 第 how-llms-learn-from-data–human-evaluation-and-annotation-basics 页 · 模型、实验与标注

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 12 | `how-llms-learn-from-data` | 模型如何从数据中学习 | 数据改动如何变成 loss、能力与泛化变化？ | next-token 目标与交叉熵；训练/验证损失；缩放律；重复与污染；数据归因直觉 | `core.pretrain.objective`, `core.pretrain.scaling`, `fnd.ml.learning`, `core.pretrain.eval` |
| 13 | `experiment-design-and-ablation` | 数据实验设计、对照与显著性 | 如何设计一个能区分数据、模型与噪声原因的数据消融？ | 假设与变量；等算力/等数据对照；配对与随机化；种子与统计功效；多重比较；预注册 | `ev.res.experiment`, `ev.res.stats`, `fnd.ml.statistics`, `ev.res.method` |
| 14 | `human-evaluation-and-annotation-basics` | 人工评估、量表与标注一致性基础 | 质量分与标注为什么需要构念、量表和一致性度量？ | 构念效度；量表与评分指南；κ/α 直觉；黄金集与校准；抽样与盲评 | `ev.eval.human`, `ev.eval.stats`, `core.posttrain.sft` |

### 第 3 篇 核心理论 · 数据的价值与风险（8 页 / 2 章）

把价值、质量、去重、污染、配比、合成、权利、分词与供给连成一组可推导、可证伪的模型。

#### 第 what-makes-data-valuable–mixture-and-curriculum-theory 页 · 价值、质量与去重

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 15 | `what-makes-data-valuable` | 数据价值：覆盖、质量、多样性与边际收益 | 为什么“更多 token”不等于“更多价值”？ | 覆盖/质量/多样性/冗余四维；长尾；边际收益递减；数据受限缩放；单位 token 价值 | `core.pretrain.scaling`, `core.pretrain.sources`, `core.pretrain.frontier`, `ev.res.scaling` |
| 16 | `quality-and-filter-theory` | 质量过滤的收益、偏差与 Goodhart | 过滤器提高了什么，又悄悄删掉了什么？ | 规则/分类器/LLM 三类过滤器；选择偏差；分布偏移；自强化循环；质量—多样性权衡；代理指标失效 | `core.pretrain.quality`, `fnd.ml.shift`, `ev.eval.judge` |
| 17 | `dedup-and-contamination-theory` | 去重与去污染的理论边界 | 为什么去重与去污染既能提升能力又可能伤害模型？ | 重复的记忆/泛化效应；精确/近邻/语义去重谱系；Jaccard 与碰撞直觉；污染类型；漏检与误删；时间切分 | `core.pretrain.dedup`, `core.pretrain.eval`, `ev.res.integrity`, `ev.eval.dynamic` |
| 18 | `mixture-and-curriculum-theory` | 数据混合律、选择与课程理论 | 各域该占多少、按什么顺序进入训练？ | DoReMi、Data Mixing Laws、RegMix、DSIR；小代理实验外推；课程与退火；配比过拟合 | `core.pretrain.mixture`, `core.pretrain.midtrain`, `ev.res.experiment`, `core.pretrain.scaling` |

#### 第 synthetic-data-theory–data-economics-and-supply-theory 页 · 合成、权利与供给

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 19 | `synthetic-data-theory` | 合成数据的收益、分布坍缩与验证理论 | 合成数据是免费午餐还是回声室？ | 改写/蒸馏/程序化三类合成；验证式合成；模型崩溃与累积；多样性/尾部；污染与许可 | `core.pretrain.synthetic`, `fnd.ml.shift`, `ev.res.integrity`, `core.pretrain.frontier` |
| 20 | `data-rights-and-privacy-theory` | 数据权利、隐私与合规的理论框架 | 哪些数据能用、如何证明、删除意味着什么？ | 版权/许可/数据库权利；robots/ToS/合同；PII、记忆与成员推断；同意与退出；删除传播与重训成本 | `ev.safe.privacy`, `ev.safe.governance`, `core.pretrain.sources`, `ev.res.ethics` |
| 21 | `tokenizer-and-multilingual-theory` | 分词、词表与多语言公平 | 为什么分词器是数据配方的一部分而非预处理细节？ | BPE/Unigram/byte-level；词表与压缩率；fertility 与 token 税；多语言分层与 per-language 阈值；评估指标 | `core.token.vocab`, `core.token.eval`, `fnd.nlp.linguistics`, `core.token.algorithms` |
| 22 | `data-economics-and-supply-theory` | 数据供给经济学：库存、重复与数据墙 | 当高质量数据变少时，投入应如何分配？ | 库存/流量；边际成本与单位 token 成本；重复 epoch 收益衰减；合成/授权/私域/人工组合；数据受限缩放 | `core.pretrain.frontier`, `core.pretrain.scaling`, `core.pretrain.sources`, `sys.train.efficiency` |

### 第 4 篇 关键技术 · 数据生产线（27 页 / 6 章）

逐个拆解来源与权利、解析与规范化、去重质量与安全、配比合成与实验、分词打包与形态、数据平台与运行形态六大子系统。

#### 第 data-sourcing-and-acquisition–provenance-and-data-lineage 页 · 来源、权利与接入

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 23 | `data-sourcing-and-acquisition` | 来源发现、获取与协议 | 目标分布需要哪些来源，如何以合规、可持续的方式拿到它们？ | 来源地图（网页/书/代码/论文/社区/私有）；爬取礼仪与 robots/ToS；API 与合作；新鲜度与快照；来源元数据 | `core.pretrain.sources`, `fnd.eng.networks`, `ev.safe.governance` |
| 24 | `licensing-and-rights-compliance` | 许可矩阵、版权与使用义务 | 一条数据能不能用、怎么用、要留什么证据？ | 开源许可（MIT/Apache/GPL/CC）差异；署名/相同方式/商用；版权与合理使用边界；ToS 与合同；许可矩阵模板 | `ev.safe.governance`, `core.pretrain.sources`, `ev.res.artifact`, `ev.res.integrity` |
| 25 | `privacy-pii-and-data-protection` | PII 识别、脱敏与隐私风险 | 哪些字段敏感，检测后删还是留，残余风险怎么证明？ | PII 分类；regex+NER+语境规则；误报与漏报；脱敏/假名化；成员推断与记忆；数据最小化与保留策略 | `ev.safe.privacy`, `ev.safe.governance`, `core.pretrain.dedup` |
| 26 | `provenance-and-data-lineage` | 溯源、血统与供应链记录 | 如何回答“这条训练数据从哪来、经过什么处理”？ | 记录级与 token 级溯源；manifest 与内容指纹；处理链与参数版本；来源/许可/同意记录；可复现查询 | `core.pretrain.sources`, `ev.res.repro`, `ev.res.artifact` |

#### 第 web-crawling-and-extraction–multimodal-data-pipelines 页 · 解析、规范化与多模态接入

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 27 | `web-crawling-and-extraction` | 网页抓取与正文抽取 | 从 HTML 到干净正文，保真与吞吐如何兼得？ | WARC 与 DOM；正文抽取（trafilatura/resiliparse/readability）；模板/导航/广告；抽取质量抽检；保留率 | `core.pretrain.quality`, `core.pretrain.sources`, `fnd.nlp.linguistics` |
| 28 | `document-parsing-and-format-fidelity` | PDF/Office/扫描件解析与保真 | 版式、表格、公式、代码在解析中如何不丢失？ | PDF 文本层 vs OCR；版面分析；表格/公式/代码块；Markdown 转换；保真度度量；失败抽检 | `core.pretrain.quality`, `core.pretrain.sources`, `fnd.eng.python` |
| 29 | `encoding-unicode-and-normalization` | 编码、Unicode 与文本规范化 | 同一段文本为什么在不同管线里变成不同 token？ | UTF-8 校验；NFC/NFKC 风险；零宽与控制符；CJK/阿拉伯/印度语系；规范化对去重与分词的影响；策略版本化 | `fnd.nlp.linguistics`, `core.token.algorithms`, `core.pretrain.quality` |
| 30 | `language-id-and-multilingual-data` | 语言识别、多语言分层与采样 | 50+ 语言如何避免“英文一套规则通吃”？ | LID 工具与置信度；代码混杂；文字系统；按语言阈值与管线（FineWeb2）；低资源语言；采样权重 | `fnd.nlp.linguistics`, `core.token.vocab`, `core.pretrain.sources`, `core.token.eval` |
| 31 | `multimodal-data-pipelines` | 图文、音视频数据管线 | 图像、视频与语音数据如何被过滤、描述、去重与计量？ | 图文对与 CLIP score；分辨率/宽高比/去重；视频镜头分割、ASR/字幕；音频时长与说话人；DataComp/FineVision；计量单位 | `core.mm.vision`, `core.mm.alignment`, `core.mm.audio`, `core.mm.video`, `core.mm.eval` |

#### 第 exact-and-near-dedup–data-quality-measurement-and-audit 页 · 去重、质量与安全

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 32 | `exact-and-near-dedup` | 精确去重、MinHash/LSH 与参数 | 万亿 token 如何去重，阈值与成本怎么选？ | 哈希精确去重；n-gram shingles；Jaccard；MinHash 与 LSH 分带；碰撞/误报公式；参数选择；后缀数组与成本 | `core.pretrain.dedup`, `fnd.math.probability`, `fnd.eng.algorithms` |
| 33 | `semantic-dedup-and-dedup-policy` | 语义去重、阈值与去重策略 | 语义重复该删多少，跨 split 重复怎么处理？ | embedding 去重（SemDeDup）；阈值校准；语义相似不等于冗余；跨 split 与测试集重复；去重策略权衡 | `core.pretrain.dedup`, `core.pretrain.quality`, `core.mm.alignment` |
| 34 | `quality-filtering-in-practice` | 规则、分类器与 LLM 过滤的工程配方 | 从 Gopher 规则到模型打分，过滤器如何组合与验收？ | 启发式规则；FastText/质量分类器；LLM 裁判；FineWeb-Edu/DCLM；校准与阈值；集成与抽检；误删审计 | `core.pretrain.quality`, `ev.eval.judge`, `fnd.ml.learning` |
| 35 | `safety-toxicity-and-pii-filtering` | 毒性、安全与隐私过滤的权衡 | 安全过滤器如何避免误伤方言、少数群体与合法内容？ | 毒性分类与 blocklist；阈值与误杀；方言/群体偏差；PII 与安全过滤联合；审计与申诉 | `ev.eval.safety`, `ev.safe.privacy`, `core.pretrain.dedup`, `ev.safe.harm` |
| 36 | `contamination-detection-and-decontamination` | 基准污染检测与去污染工程 | 训练集里混入测试集后，如何检测、量化与清理？ | n-gram/子串/规范化/语义/时间检测；误删与漏检；13-gram 参考；动态基准（LiveBench）；去污染报告 | `core.pretrain.dedup`, `core.pretrain.eval`, `ev.eval.dynamic`, `ev.res.integrity` |
| 37 | `data-quality-measurement-and-audit` | 数据质量度量、抽检与数据卡 | 质量如何被度量、比较与证明，而非“感觉不错”？ | 质量指标体系；分层抽样与审计；自动评分与人工一致；数据卡字段；质量回归 | `core.pretrain.quality`, `ev.res.repro`, `ev.eval.stats`, `ev.res.artifact`, `ev.eval.theory` |

#### 第 mixture-and-selection-in-practice–data-ablation-and-gain-evaluation 页 · 配比、合成与数据实验

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 38 | `mixture-and-selection-in-practice` | 配比与选择配方：DoReMi、RegMix、DSIR 落地 | 各域权重与样本选择如何用小实验决定？ | 代理实验设计；DoReMi/RegMix/DSIR；Data Mixing Laws 拟合；领域权重与选择；配比消融 | `core.pretrain.mixture`, `ev.res.experiment`, `core.pretrain.scaling` |
| 39 | `curriculum-and-annealing-data` | 课程、退火与 mid-training 数据配比 | 训练后期应喂什么数据，为什么高质量上采样有效？ | 阶段与课程；WSD/退火；高质量数据上采样；长上下文数据；灾难性遗忘与回归 | `core.pretrain.midtrain`, `core.pretrain.mixture`, `core.pretrain.scaling` |
| 40 | `synthetic-data-pipeline` | 合成数据生产：生成、验证与过滤 | 合成数据如何规模化生产且不污染分布？ | 模板/程序化/蒸馏/改写；生成—验证—过滤—混合；验证器与执行反馈；教科书式合成；收益评估 | `core.pretrain.synthetic`, `core.pretrain.quality`, `ev.eval.judge`, `core.posttrain.sft` |
| 41 | `data-ablation-and-gain-evaluation` | 数据消融、代理模型与收益评估 | 如何证明一次数据改动值得放大？ | 消融设计；代理规模；剂量—响应；等算力基线；置信区间；Go/No-Go | `ev.res.experiment`, `ev.eval.stats`, `core.pretrain.eval`, `ev.res.scaling` |

#### 第 tokenizer-training-and-data-stats–posttrain-and-rl-data-production 页 · 分词、打包与数据形态

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 42 | `tokenizer-training-and-data-stats` | 分词器与数据统计口径 | 分词器如何训练、评估，并影响数据统计与预算？ | 训练语料与词表；BPE/Unigram；fertility/压缩率；per-language token；分词器版本与重分词成本；统计口径 | `core.token.algorithms`, `core.token.vocab`, `core.token.eval` |
| 43 | `packing-and-document-boundaries` | 打包、文档边界与长度策略 | 长文档、短文档与混合长度如何打包才不破坏正确性？ | packing 效率；文档边界掩码；位置重置；截断与分块；序列长度课程；损失掩码 | `core.pretrain.batch`, `core.pretrain.objective`, `sys.train.data` |
| 44 | `training-data-schema-and-formats` | 预训练、后训练数据 schema 与加载契约 | 不同阶段的数据需要哪些字段、格式与校验？ | 预训练 token 分片；SFT 多轮/工具调用 schema；偏好对；RL 轨迹；chat template；校验与版本 | `sys.train.data`, `core.posttrain.sft`, `core.posttrain.reward`, `ev.res.repro` |
| 45 | `posttrain-and-rl-data-production` | SFT、偏好与 RL 数据生产 | 从示范到轨迹与环境，后训练数据如何被生产与验收？ | SFT 数据来源与质量；偏好与 rubric；可验证任务；环境与 rollout；轨迹过滤与奖励黑客；数据飞轮 | `core.posttrain.sft`, `core.posttrain.reward`, `core.rl.rlvr`, `core.rl.agentic`, `ev.eval.agent` |

#### 第 distributed-data-processing–data-serving-and-training-coordination 页 · 数据平台与运行形态

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 46 | `distributed-data-processing` | 分布式数据处理与作业编排 | 十亿文档的管线如何切分、调度、容错与增效？ | 分区与 shuffle；倾斜；Spark/Ray；Data-Juicer/Datatrove；DAG 编排；重试与尾延迟 | `sys.train.data`, `sys.train.efficiency`, `fnd.eng.os`, `fnd.eng.networks` |
| 47 | `idempotent-incremental-backfill` | 幂等、增量与回填 | 规则变了、源更新了，如何只重算受影响部分且结果一致？ | 不可变原始区；内容寻址；分区原子替换/upsert；受影响闭包；确定性；回填成本 | `sys.train.data`, `ev.res.repro`, `sys.hw.storage` |
| 48 | `storage-versioning-and-lineage` | 存储格式、版本与血统 | 万亿 token 如何存储、分片、版本化并回答血统查询？ | Parquet/Arrow/分片与索引；对象存储；manifest 与快照；数据卡；血统图与查询；保留与删除 | `sys.hw.storage`, `ev.res.artifact`, `ev.res.repro`, `core.pretrain.sources` |
| 49 | `data-serving-and-training-coordination` | 数据服务、加载与训练协作 | 数据版本如何被训练安全、确定地消费？ | 数据交付契约；加载器与采样；预取；断点游标；版本 pin；训练侧反馈与回归 | `sys.train.data`, `core.pretrain.batch`, `sys.train.efficiency` |

### 第 5 篇 工程实现 · 从零搭建 Atlas 数据管线（7 页 / 2 章）

把每个子系统写成最小可运行实现：抽取规范化、去重与质量、分词打包、配比消融、污染审计、manifest 血统与集成蓝图。

#### 第 build-extraction-and-normalization–build-lineage-and-manifest 页 · 从零实现核心数据原语

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 50 | `build-extraction-and-normalization` | 实现文本抽取与规范化 | 最小可复现的 HTML→正文→规范化管线需要哪些接口与测试？ | trafilatura 抽取；Unicode 规范化；LID；确定性输出；单测（乱码/空/模板）；统计 JSON | `fnd.eng.python`, `fnd.nlp.linguistics`, `core.pretrain.quality` |
| 51 | `build-dedup-and-quality` | 实现 MinHash 去重与质量过滤 | 怎样用小语料验证 MinHash-LSH 与分类器阈值？ | shingles；MinHash 签名；LSH 分带；阈值与召回测试；规则/分类器质量分；误删抽检；指标输出 | `core.pretrain.dedup`, `core.pretrain.quality`, `fnd.math.probability`, `fnd.eng.python` |
| 52 | `build-tokenizer-and-packing` | 实现分词、分片与打包 | 如何把文档变成带边界与位置的可训练序列？ | 训练 BPE；tokenize 分片；document id；packing + mask；索引；bpb 校验 | `core.token.algorithms`, `core.token.eval`, `core.pretrain.batch`, `sys.train.data` |
| 53 | `build-mixture-and-ablation-lab` | 实现配比与数据消融实验台 | 如何用固定预算比较不同数据配比并输出置信区间？ | 配置矩阵；代理训练；种子与配对；loss 对比；bootstrap CI；结果表与停止规则 | `ev.res.experiment`, `ev.res.stats`, `core.pretrain.mixture`, `ev.res.scaling` |
| 54 | `build-contamination-audit` | 实现污染检测与审计流水线 | 如何用 n-gram 索引对基准做重叠审计并输出可复核报告？ | 13-gram 索引；规范化；重叠率；误报抽检；时间切分；报告 JSON | `core.pretrain.dedup`, `core.pretrain.eval`, `ev.eval.dynamic`, `fnd.eng.python` |
| 55 | `build-lineage-and-manifest` | 实现 manifest、版本与血统 | 如何让一次数据构建可追溯、可复现、可审计？ | 内容哈希；输入输出 manifest；确定性运行；血统图；数据卡生成；重跑一致性测试 | `ev.res.repro`, `ev.res.artifact`, `sys.hw.storage`, `sys.train.data` |

#### 第 build-data-pipeline-blueprint–build-data-pipeline-blueprint 页 · 组装与验收

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 56 | `build-data-pipeline-blueprint` | 集成蓝图：组装 Atlas D1 数据管线 | 六个组件如何拼成可复现的 2T token 数据管线？ | 架构图；配置 schema；阶段契约；SLAs；端到端验收；反模式清单 | `sys.train.data`, `core.pretrain.sources`, `core.pretrain.quality`, `ev.res.repro`, `sys.train.efficiency` |

### 第 6 篇 生产实践 · 大规模数据运营与交付（8 页 / 2 章）

上线之后：可观测与 SLO、事故响应、回填与灾备、成本容量、标注运营、合规审计、数据发布与跨团队协作。

#### 第 pipeline-observability-and-slas–cost-and-capacity 页 · 运行与可靠性

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 57 | `pipeline-observability-and-slas` | 数据管线可观测性与 SLO | 哪些指标能在事故前发出信号，如何避免告警疲劳？ | 吞吐/延迟/保留率/错误/倾斜；数据新鲜度；血统；看板与告警分级；SLI/SLO | `sys.train.data`, `sys.train.efficiency`, `sys.hw.storage`, `ev.eval.stats` |
| 58 | `data-incident-response` | 数据事故响应与无责复盘 | 坏数据进入训练集或管线停摆时，前 30 分钟做什么？ | 事故分级；止血与保留现场；影响闭包；回滚/隔离；沟通；无责复盘 | `sys.train.data`, `ev.res.repro`, `core.pretrain.quality`, `core.pretrain.dedup` |
| 59 | `backfill-and-recovery` | 回填、重跑与灾备 | 一次规则修正要回填多少数据、花多久、如何安全切换？ | 受影响闭包；影子跑；原子切换；成本与排期；恢复演练；RPO/RTO | `sys.train.data`, `sys.hw.storage`, `fnd.eng.os`, `sys.train.efficiency` |
| 60 | `cost-and-capacity` | 数据成本、容量与单位经济 | 每个有效 token 的成本由哪些项构成，如何优化？ | 单位成本分解；计算/存储/带宽/模型裁判/人工；容量规划；自建与采购；优化顺序 | `sys.train.efficiency`, `sys.hw.storage`, `fnd.eng.os`, `core.pretrain.scaling` |

#### 第 annotation-operations-and-vendors–cross-team-collaboration-and-decisions 页 · 交付与治理

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 61 | `annotation-operations-and-vendors` | 标注运营、供应商与质检 | 如何让标注项目在规模上稳定达到质量与成本目标？ | 规范与量表；校准与黄金集；抽检与返工；供应商 SLA；单位合格成本；伦理与劳动边界 | `ev.eval.human`, `core.posttrain.sft`, `ev.res.repro`, `ev.eval.stats` |
| 62 | `data-governance-and-audit` | 数据治理、合规与审计留存 | 许可、PII、删除请求如何落到流程与证据？ | 许可/同意记录；数据卡；EU AI Act 第 53 条与加州 AB 2013 字段；PII 审计；删除传播；证据包与留存 | `ev.safe.governance`, `ev.safe.privacy`, `ev.res.artifact`, `core.pretrain.sources` |
| 63 | `dataset-release-and-handoff` | 数据集发布、数据卡与交接 | 什么证据足以发布一个数据版本，交接包应包含什么？ | 发布门禁；数据卡；manifest；已知局限；下游验收；弃用与变更通知 | `ev.res.artifact`, `ev.res.repro`, `core.pretrain.sources`, `sys.train.data` |
| 64 | `cross-team-collaboration-and-decisions` | 跨团队协作、接口与决策记录 | 研究、预训练、后训练、平台、法务如何在同一契约上协作？ | 数据契约；RACI；评审会；ADR；升级路径；优先级与取舍 | `core.pretrain.sources`, `ev.safe.governance`, `ev.res.repro`, `core.pretrain.mixture` |

### 第 7 篇 高级进阶 · 领域与规模的数据设计（7 页 / 2 章）

从 50+ 语言、代码与领域、多模态、后训练/RL 数据，到人工数据平台、数据墙与 mid-training 数据。

#### 第 multilingual-data-at-scale–posttrain-and-rl-data-at-scale 页 · 领域与模态

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 65 | `multilingual-data-at-scale` | 50+ 语言数据设计与公平 | 多语言管线怎样避免资源偏差与 token 税？ | 按语言/文字系统管线；阈值与配比；低资源语言；token premium；评估与公平 | `fnd.nlp.linguistics`, `core.token.vocab`, `core.pretrain.sources`, `core.token.eval` |
| 66 | `code-and-domain-data` | 代码、数学、法律与医疗数据 | 不同领域数据的来源、许可、去重与质量评价有何不同？ | 代码仓库级去重/许可证/测试；数学与可验证；法律/医疗专业性与隐私；领域专家 | `core.pretrain.sources`, `core.pretrain.dedup`, `core.pretrain.quality`, `ev.safe.governance` |
| 67 | `multimodal-data-at-scale` | 多模态数据配方与合成监督 | 图文、视频与语音的数据配方如何设计与验证？ | 图像/视频/音频配方；合成描述与重描述；过滤；去重；DataComp/FineVision；多模态评估 | `core.mm.vision`, `core.mm.alignment`, `core.mm.video`, `core.mm.audio`, `core.mm.eval` |
| 68 | `posttrain-and-rl-data-at-scale` | 后训练与 RL 数据平台 | 如何规模化生产 SFT、偏好、rubric 与可验证轨迹？ | 数据来源；环境和 rollout 存储；可验证奖励；奖励黑客；数据飞轮；质量门禁 | `core.posttrain.sft`, `core.posttrain.reward`, `core.rl.agentic`, `core.rl.rlvr`, `ev.eval.agent` |

#### 第 human-data-platform–midtraining-and-curriculum-at-scale 页 · 人力、受限与阶段

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 69 | `human-data-platform` | 人工数据平台化与运营科学 | 人工数据如何从项目制变成可复用的平台能力？ | 任务路由；界面与预标注；人类+模型；黄金集；质量/成本曲线；同意与隐私 | `ev.eval.human`, `ev.eval.judge`, `core.posttrain.sft`, `ev.safe.governance` |
| 70 | `data-limited-scaling` | 数据墙、重复训练与合成比例 | 高质量 token 用尽时，如何组合重复、合成与新增来源？ | 重复 epoch 衰减；数据受限缩放；合成上限；授权/私域/多模态；边际决策表 | `core.pretrain.frontier`, `core.pretrain.scaling`, `core.pretrain.synthetic`, `core.pretrain.mixture` |
| 71 | `midtraining-and-curriculum-at-scale` | mid-training、退火与长上下文数据 | 训练中后期的数据配方如何系统化设计与门禁？ | 阶段数据；高质量上采样；长上下文语料；学习率切换；遗忘与回归；阶段验收 | `core.pretrain.midtrain`, `core.pretrain.mixture`, `core.pretrain.scaling`, `core.pretrain.eval` |

### 第 8 篇 专家专题 · 深水区（6 页 / 1 章）

MinHash/LSH 取证、质量分类器 Goodhart、污染取证、合成坍缩、删除与溯源、标注质量统计。

#### 第 minhash-lsh-forensics–annotation-quality-statistics-deep 页 · 深水区专题

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 72 | `minhash-lsh-forensics` | MinHash/LSH 参数、阈值与去重取证 | 同样的阈值为什么在不同语料上给出不同的去重率？ | Jaccard 与 shingle；MinHash 碰撞；band/row 曲线；误报/漏报；流式与内存；审计 | `core.pretrain.dedup`, `fnd.math.probability`, `fnd.eng.algorithms`, `core.pretrain.quality` |
| 73 | `quality-classifier-goodhart` | 质量分类器的偏差、自强化与 Goodhart | 质量分越来越高为什么模型没有变好？ | 代理指标；分布偏移；自训练循环；奖励黑客；校准；评估协议 | `core.pretrain.quality`, `fnd.ml.shift`, `ev.eval.judge`, `ev.res.integrity` |
| 74 | `contamination-forensics` | 污染取证：从分数异常到证据链 | 基准分数异常上涨时，如何证明或排除污染？ | 异常检测；n-gram/子串/语义/时间；误报；合成污染；证据链与修复 | `core.pretrain.dedup`, `core.pretrain.eval`, `ev.eval.dynamic`, `ev.res.integrity`, `ev.eval.theory` |
| 75 | `synthetic-collapse-deep` | 合成数据坍缩、同质与长尾丢失 | 模型生成的训练数据何时会吃掉自己？ | 崩溃机制；多样性/覆盖度量；真实+合成混合；验证式合成；证据边界 | `core.pretrain.synthetic`, `fnd.ml.shift`, `core.pretrain.frontier`, `ev.res.integrity` |
| 76 | `deletion-and-provenance-deep` | 删除、溯源与“模型里删得掉吗” | 删除请求如何追溯、重训与证明完成？ | 记录级/token 级溯源；删除传播；重训/unlearning 边界；审计证据；监管要求 | `ev.safe.privacy`, `ev.safe.governance`, `core.pretrain.sources`, `ev.res.artifact` |
| 77 | `annotation-quality-statistics-deep` | 标注质量统计：κ、抽样、功效与返工 | 一致性、抽样与返工如何用量化模型决策？ | Cohen/Fleiss κ；Krippendorff α；抽样与功效；多数投票误差；验证器精确率；成本—质量前沿 | `ev.eval.human`, `ev.eval.stats`, `fnd.ml.statistics`, `core.posttrain.reward` |

### 第 9 篇 研究前沿 · 正在变化的问题（5 页 / 1 章）

用证据等级与可证伪试点判断 2026 年数据墙、自动配比、模型化筛选、合成、多语言多模态、人类数据、RL 环境、溯源监管与评测完整性的变化。

#### 第 frontier-map–frontier-rl-provenance-integrity 页 · 前沿专题

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 78 | `frontier-map` | 2026 前沿地图：证据等级与试点设计 | 哪些变化真的改变了数据工程约束，证据到什么级别？ | RF1–RF10 地图；主流/试点；证据分级；试点与退出条件；信息节奏 | `core.pretrain.frontier`, `ev.res.repro`, `ev.res.literature`, `core.pretrain.sources` |
| 79 | `frontier-data-wall-and-mixture` | 前沿一：数据墙、混合律与自动配比 | 数据受限与自动配比如何重塑数据战略？ | RF1/RF2；重复收益；数据受限缩放；混合律；数据代理与自动配比；开放问题 | `core.pretrain.frontier`, `core.pretrain.scaling`, `core.pretrain.mixture`, `core.pretrain.synthetic` |
| 80 | `frontier-model-based-curation` | 前沿二：模型化质量筛选与合成规模化 | 模型打分、数据代理与验证式合成将走向哪里？ | RF3/RF4；LLM 裁判；数据代理；合成缩放；验证器；风险 | `core.pretrain.quality`, `ev.eval.judge`, `core.pretrain.synthetic`, `fnd.ml.shift` |
| 81 | `frontier-multilingual-multimodal-and-human` | 前沿三：多语言、多模态与人类数据平台 | 语言公平、多模态配方与标注运营科学的新进展是什么？ | RF5/RF6/RF8；FineWeb2；FineVision/DataComp；多模态合成监督；人类数据平台 | `core.pretrain.sources`, `core.token.eval`, `core.mm.alignment`, `core.mm.eval`, `ev.eval.human` |
| 82 | `frontier-rl-provenance-integrity` | 前沿四：RL 环境、溯源监管与评测完整性 | 可验证环境、监管证据链与动态评测如何改变数据工程？ | RF7/RF9/RF10；RL 环境；溯源与监管；污染与动态评测；开放问题 | `core.rl.agentic`, `core.rl.rlvr`, `ev.safe.governance`, `ev.safe.privacy`, `ev.eval.dynamic`, `ev.res.integrity` |

### 第 10 篇 面试与综合挑战（7 页 / 2 章）

把全书知识变成面试表达、推导估算、场景排障、系统设计、六个综合挑战与成长路线。

#### 第 interview-map–interview-system-design 页 · 面试

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 83 | `interview-map` | 面试地图：六类题、评分维度与答题结构 | 数据工程师面试考什么，如何组织有机制、数字与边界的回答？ | 六类题 F/P/D/S/SD/FU；评分维度；答题结构；常见陷阱；与 36 题对照 | `core.pretrain.sources`, `core.pretrain.dedup`, `ev.res.experiment`, `ev.eval.human`, `sys.train.data` |
| 84 | `interview-foundations` | 基础与原理题：F01–F06、P01–P06 | 如何用数据契约、去重、质量与分词的第一性原理作答？ | F01–F06、P01–P06 的机制、数量级、边界与追问 | `core.pretrain.sources`, `core.pretrain.dedup`, `core.pretrain.quality`, `ev.res.artifact`, `core.token.vocab`, `sys.train.data` |
| 85 | `interview-derivations` | 推导与估算题：D01–D06 | 如何在白板上推导 MinHash、预算、吞吐、合成漏斗、功效与 κ？ | 六类公式与手算；假设与敏感性；边界条件 | `core.pretrain.dedup`, `fnd.math.probability`, `core.pretrain.mixture`, `sys.train.efficiency`, `core.pretrain.synthetic`, `ev.res.experiment`, `ev.eval.human`, `ev.eval.stats` |
| 86 | `interview-scenarios` | 场景与追问题：S01–S06、FU01–FU06 | 面对质量事故、污染、领域上采样与合规变化如何诊断？ | S01–S06、FU01–FU06 的诊断顺序、证据与修复 | `core.pretrain.quality`, `core.pretrain.dedup`, `core.pretrain.mixture`, `core.pretrain.synthetic`, `sys.train.data`, `ev.eval.human` |
| 87 | `interview-system-design` | 系统设计题：SD01–SD06 | 如何设计万亿级数据管线、多语言平台、溯源系统与标注平台？ | 六个系统设计框架；容量估算；组件与取舍 | `sys.train.data`, `sys.hw.storage`, `core.pretrain.sources`, `core.token.vocab`, `ev.safe.governance`, `core.posttrain.sft`, `core.mm.vision` |

#### 第 capstone-challenges–career-growth 页 · 综合挑战与成长

| # | slug | 标题 | 核心问题 | 关键内容 | atoms |
| ---: | --- | --- | --- | --- | --- |
| 88 | `capstone-challenges` | 六个综合挑战 | 如何用一次端到端项目证明数据工程能力？ | DC1–DC6；情境、交付物、验收、反模式；作品集评分 | `core.pretrain.sources`, `core.pretrain.dedup`, `core.pretrain.mixture`, `sys.train.data`, `ev.res.repro` |
| 89 | `career-growth` | 成长路线、作品集与技术判断 | 从 L1 到 L4，如何积累可验证的能力与影响力？ | L1–L4；作品集；技术判断；沟通；持续学习 | `core.pretrain.frontier`, `ev.res.artifact`, `ev.res.repro`, `ev.safe.governance`, `sys.train.data` |

## 5. 覆盖矩阵

### 5.1 41 项能力 → 代表页面

| 能力 | 标题 | 领域 | 覆盖页数 | 代表页面 |
| --- | --- | --- | ---: | --- |
| DT-C01 | 岗位边界与数据契约 | 数据战略、来源与许可 | 36 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-history` |
| DT-C02 | 数据源组合与采集战略 | 数据战略、来源与许可 | 43 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-history` |
| DT-C03 | 数据获取、合作与授权 | 数据战略、来源与许可 | 34 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-history` |
| DT-C04 | 许可、版权与合规证据 | 数据战略、来源与许可 | 40 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-history` |
| DT-C05 | 隐私、PII 与数据保护 | 数据战略、来源与许可 | 28 | `data-engineer-history` `dedup-and-contamination-theory` `data-rights-and-privacy-theory` |
| DT-C06 | 网页抓取与正文抽取 | 采集、解析与规范化 | 45 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-history` |
| DT-C07 | 文档解析与格式保真 | 采集、解析与规范化 | 44 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-history` |
| DT-C08 | 编码、Unicode 与规范化 | 采集、解析与规范化 | 27 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-history` |
| DT-C09 | 语言识别与多语言分层 | 采集、解析与规范化 | 35 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-history` |
| DT-C10 | 多模态数据采集与清洗 | 采集、解析与规范化 | 5 | `multimodal-data-pipelines` `semantic-dedup-and-dedup-policy` `multimodal-data-at-scale` |
| DT-C11 | 精确与近重复去重 | 去重、质量与污染 | 49 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-history` |
| DT-C12 | 语义去重与去重阈值 | 去重、质量与污染 | 34 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-history` |
| DT-C13 | 启发式与质量分类器 | 去重、质量与污染 | 43 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-history` |
| DT-C14 | 质量—多样性—安全权衡 | 去重、质量与污染 | 35 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-history` |
| DT-C15 | 基准污染检测与去污染 | 去重、质量与污染 | 28 | `data-engineer-history` `data-engineer-principles` `information-and-token-metrics` |
| DT-C16 | PII、毒性与有害内容过滤 | 去重、质量与污染 | 28 | `data-engineer-history` `dedup-and-contamination-theory` `data-rights-and-privacy-theory` |
| DT-C17 | 数据质量度量与审计 | 去重、质量与污染 | 51 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-history` |
| DT-C18 | 领域配比与数据混合 | 配比、合成与课程 | 41 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-history` |
| DT-C19 | 数据选择、剪枝与重采样 | 配比、合成与课程 | 38 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-history` |
| DT-C20 | 课程、退火与 mid-training 数据 | 配比、合成与课程 | 17 | `data-engineer-history` `how-to-read-this-book` `how-llms-learn-from-data` |
| DT-C21 | 合成数据生产流水线 | 配比、合成与课程 | 33 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-history` |
| DT-C22 | 合成数据风险与分布治理 | 配比、合成与课程 | 20 | `data-engineer-history` `what-makes-data-valuable` `quality-and-filter-theory` |
| DT-C23 | 数据消融与收益评估 | 配比、合成与课程 | 43 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-principles` |
| DT-C24 | 分词器训练、评估与数据统计 | 分词、打包与数据形态 | 13 | `information-and-token-metrics` `text-encoding-and-linguistics-basics` `tokenizer-and-multilingual-theory` |
| DT-C25 | 序列打包、文档边界与长文本策略 | 分词、打包与数据形态 | 12 | `text-encoding-and-linguistics-basics` `data-formats-and-schemas` `how-llms-learn-from-data` |
| DT-C26 | 训练数据 schema、格式与加载契约 | 分词、打包与数据形态 | 36 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-principles` |
| DT-C27 | 后训练/RL 数据与轨迹生产 | 分词、打包与数据形态 | 10 | `human-evaluation-and-annotation-basics` `synthetic-data-pipeline` `training-data-schema-and-formats` |
| DT-C28 | 分布式数据处理与作业编排 | 数据管线与基础设施 | 30 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-principles` |
| DT-C29 | 幂等、增量与回填管线 | 数据管线与基础设施 | 33 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-principles` |
| DT-C30 | 存储格式、分片与 I/O 性能 | 数据管线与基础设施 | 29 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-principles` |
| DT-C31 | 数据版本、血统与可复现 | 数据管线与基础设施 | 45 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-history` |
| DT-C32 | 管线吞吐、成本与可观测 | 数据管线与基础设施 | 35 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-principles` |
| DT-C33 | 数据服务与训练加载协作 | 数据管线与基础设施 | 29 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-principles` |
| DT-C34 | 标注规范、任务设计与校准 | 人工数据与标注运营 | 17 | `probability-sampling-and-uncertainty` `human-evaluation-and-annotation-basics` `data-quality-measurement-and-audit` |
| DT-C35 | 标注运营、供应商与成本管理 | 人工数据与标注运营 | 33 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-principles` |
| DT-C36 | 专家数据、RL 环境与反馈数据 | 人工数据与标注运营 | 5 | `training-data-schema-and-formats` `posttrain-and-rl-data-production` `posttrain-and-rl-data-at-scale` |
| DT-C37 | 标注隐私、同意与伦理 | 人工数据与标注运营 | 26 | `human-evaluation-and-annotation-basics` `dedup-and-contamination-theory` `synthetic-data-theory` |
| DT-C38 | 数据集评估、数据卡与审计 | 数据评估、治理与前沿判断 | 44 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-history` |
| DT-C39 | 数据治理、法规与风险沟通 | 数据评估、治理与前沿判断 | 27 | `what-is-data-engineer` `a-day-in-data-engineer` `dedup-and-contamination-theory` |
| DT-C40 | 数据战略、投入与路线判断 | 数据评估、治理与前沿判断 | 35 | `data-engineer-history` `data-engineer-principles` `how-to-read-this-book` |
| DT-C41 | 前沿数据技术判断与跨团队协作 | 数据评估、治理与前沿判断 | 23 | `data-engineer-history` `what-makes-data-valuable` `dedup-and-contamination-theory` |

能力覆盖：41/41。职业主题 46/46。面试题 36/36（按题目主题映射到页面 atoms）。研究前沿 RF1–RF10 10/10。

### 5.2 48 个必要主题 → 页面数

| 主题 | 页面数 | 代表页面 |
| --- | ---: | --- |
| `core.mm.alignment` | 4 | `multimodal-data-pipelines` `semantic-dedup-and-dedup-policy` `multimodal-data-at-scale` |
| `core.mm.audio` | 2 | `multimodal-data-pipelines` `multimodal-data-at-scale` |
| `core.mm.eval` | 3 | `multimodal-data-pipelines` `multimodal-data-at-scale` `frontier-multilingual-multimodal-and-human` |
| `core.mm.video` | 2 | `multimodal-data-pipelines` `multimodal-data-at-scale` |
| `core.mm.vision` | 3 | `multimodal-data-pipelines` `multimodal-data-at-scale` `interview-system-design` |
| `core.posttrain.reward` | 4 | `training-data-schema-and-formats` `posttrain-and-rl-data-production` `posttrain-and-rl-data-at-scale` |
| `core.posttrain.sft` | 8 | `human-evaluation-and-annotation-basics` `synthetic-data-pipeline` `training-data-schema-and-formats` |
| `core.pretrain.batch` | 4 | `data-formats-and-schemas` `packing-and-document-boundaries` `data-serving-and-training-coordination` |
| `core.pretrain.dedup` | 18 | `data-engineer-history` `dedup-and-contamination-theory` `privacy-pii-and-data-protection` |
| `core.pretrain.eval` | 9 | `data-engineer-principles` `information-and-token-metrics` `how-llms-learn-from-data` |
| `core.pretrain.frontier` | 9 | `data-engineer-history` `what-makes-data-valuable` `synthetic-data-theory` |
| `core.pretrain.midtrain` | 3 | `mixture-and-curriculum-theory` `curriculum-and-annealing-data` `midtraining-and-curriculum-at-scale` |
| `core.pretrain.mixture` | 13 | `data-engineer-history` `how-to-read-this-book` `mixture-and-curriculum-theory` |
| `core.pretrain.objective` | 2 | `how-llms-learn-from-data` `packing-and-document-boundaries` |
| `core.pretrain.quality` | 21 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-history` |
| `core.pretrain.scaling` | 10 | `how-llms-learn-from-data` `what-makes-data-valuable` `mixture-and-curriculum-theory` |
| `core.pretrain.sources` | 28 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-history` |
| `core.pretrain.synthetic` | 9 | `data-engineer-history` `synthetic-data-theory` `synthetic-data-pipeline` |
| `core.rl.agentic` | 3 | `posttrain-and-rl-data-production` `posttrain-and-rl-data-at-scale` `frontier-rl-provenance-integrity` |
| `core.rl.rlvr` | 3 | `posttrain-and-rl-data-production` `posttrain-and-rl-data-at-scale` `frontier-rl-provenance-integrity` |
| `core.token.algorithms` | 5 | `text-encoding-and-linguistics-basics` `tokenizer-and-multilingual-theory` `encoding-unicode-and-normalization` |
| `core.token.eval` | 7 | `information-and-token-metrics` `tokenizer-and-multilingual-theory` `language-id-and-multilingual-data` |
| `core.token.vocab` | 7 | `information-and-token-metrics` `tokenizer-and-multilingual-theory` `language-id-and-multilingual-data` |
| `ev.eval.agent` | 2 | `posttrain-and-rl-data-production` `posttrain-and-rl-data-at-scale` |
| `ev.eval.dynamic` | 5 | `dedup-and-contamination-theory` `contamination-detection-and-decontamination` `build-contamination-audit` |
| `ev.eval.human` | 8 | `human-evaluation-and-annotation-basics` `annotation-operations-and-vendors` `human-data-platform` |
| `ev.eval.judge` | 6 | `quality-and-filter-theory` `quality-filtering-in-practice` `synthetic-data-pipeline` |
| `ev.eval.safety` | 1 | `safety-toxicity-and-pii-filtering` |
| `ev.eval.stats` | 8 | `probability-sampling-and-uncertainty` `human-evaluation-and-annotation-basics` `data-quality-measurement-and-audit` |
| `ev.eval.theory` | 2 | `data-quality-measurement-and-audit` `contamination-forensics` |
| `ev.res.artifact` | 12 | `what-is-data-engineer` `a-day-in-data-engineer` `licensing-and-rights-compliance` |
| `ev.res.experiment` | 8 | `data-engineer-principles` `experiment-design-and-ablation` `mixture-and-curriculum-theory` |
| `ev.res.integrity` | 8 | `dedup-and-contamination-theory` `synthetic-data-theory` `licensing-and-rights-compliance` |
| `ev.res.repro` | 19 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-principles` |
| `ev.safe.governance` | 12 | `data-rights-and-privacy-theory` `data-sourcing-and-acquisition` `licensing-and-rights-compliance` |
| `ev.safe.privacy` | 6 | `data-rights-and-privacy-theory` `privacy-pii-and-data-protection` `safety-toxicity-and-pii-filtering` |
| `fnd.eng.networks` | 3 | `distributed-computing-and-orchestration-basics` `data-sourcing-and-acquisition` `distributed-data-processing` |
| `fnd.eng.os` | 5 | `storage-io-and-file-formats` `distributed-computing-and-orchestration-basics` `distributed-data-processing` |
| `fnd.eng.python` | 4 | `document-parsing-and-format-fidelity` `build-extraction-and-normalization` `build-dedup-and-quality` |
| `fnd.math.probability` | 5 | `probability-sampling-and-uncertainty` `exact-and-near-dedup` `build-dedup-and-quality` |
| `fnd.ml.learning` | 2 | `how-llms-learn-from-data` `quality-filtering-in-practice` |
| `fnd.ml.shift` | 5 | `quality-and-filter-theory` `synthetic-data-theory` `quality-classifier-goodhart` |
| `fnd.ml.statistics` | 3 | `probability-sampling-and-uncertainty` `experiment-design-and-ablation` `annotation-quality-statistics-deep` |
| `fnd.nlp.linguistics` | 7 | `text-encoding-and-linguistics-basics` `tokenizer-and-multilingual-theory` `web-crawling-and-extraction` |
| `fnd.nlp.lm` | 1 | `text-encoding-and-linguistics-basics` |
| `sys.hw.storage` | 8 | `storage-io-and-file-formats` `idempotent-incremental-backfill` `storage-versioning-and-lineage` |
| `sys.train.data` | 25 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-principles` |
| `sys.train.efficiency` | 9 | `distributed-computing-and-orchestration-basics` `data-economics-and-supply-theory` `distributed-data-processing` |

### 5.3 面试题与前沿映射

- 面试题 36 题：F01–F06 基础、P01–P06 原理、D01–D06 推导、S01–S06 场景、SD01–SD06 系统设计、FU01–FU06 追问；第 10 篇 `interview-foundations`、`interview-derivations`、`interview-scenarios`、`interview-system-design` 四页逐类覆盖，`interview-map` 给出结构与评分。
- 研究前沿：RF1 数据墙/重复价值/数据受限（`frontier-data-wall-and-mixture`、`data-limited-scaling`、`data-economics-and-supply-theory`）；RF2 混合律/自动配比（`frontier-data-wall-and-mixture`、`mixture-and-selection-in-practice`）；RF3 模型化筛选/数据代理（`frontier-model-based-curation`、`quality-filtering-in-practice`）；RF4 合成规模化/验证式合成（`frontier-model-based-curation`、`synthetic-data-pipeline`、`synthetic-collapse-deep`）；RF5 多语言管线/公平（`frontier-multilingual-multimodal-and-human`、`multilingual-data-at-scale`）；RF6 多模态数据配方（`frontier-multilingual-multimodal-and-human`、`multimodal-data-at-scale`）；RF7 RL/Agent 数据与可验证环境（`frontier-rl-provenance-integrity`、`posttrain-and-rl-data-at-scale`）；RF8 人类数据平台/标注运营（`frontier-multilingual-multimodal-and-human`、`human-data-platform`）；RF9 溯源/许可/监管证据链（`frontier-rl-provenance-integrity`、`data-governance-and-audit`、`deletion-and-provenance-deep`）；RF10 污染/数据暴露/动态评测（`frontier-rl-provenance-integrity`、`contamination-forensics`、`contamination-detection-and-decontamination`）。

## 6. 写作与一致性约定

- **贯穿案例**：Meridian Lab 的 Atlas 数据计划 D0–D6；所有数字标注“教学示意”并写明假设；示例公司、团队、数据与配置文件均为虚构。
- **术语统一**：数据契约、数据规格、manifest、血统、溯源、保留率、有效 token、去重率、MinHash/LSH、Jaccard、语义去重、质量分类器、LLM-as-a-Judge、污染/去污染、PII、许可矩阵、同意、删除传播、配比、课程、退火、mid-training、数据混合律、代理实验、消融、合成数据、模型崩溃、验证式合成、分词器、fertility、打包/文档边界掩码、SFT/偏好/rubric/RLVR/rollout、黄金集、κ、抽样审计、单位 token 成本、SLI/SLO。首次出现给中英文与一句定义，优先使用 `<Term>`。
- **与相邻指南去重**：预训练指南讲模型训练配方（架构、优化、系统、评估、交付）；本书讲**数据资产如何被生产、验证与治理**。涉及配比/去污染/分词/打包时从数据工程师视角重新讲解并链接到相邻页，不复制整段正文；与后训练/对齐指南在 SFT/偏好/RL 数据接口处明确边界。
- **引用与来源**：外部事实链接到原始论文/官方文档/技术报告（优先 `sources.json` 中的 URL）；2024–2026 预印本与作者报告标注“预印本/作者报告/教学示意”；不编造数字、案例或引文；法规引用注明“截至 2026-12，不构成法律意见”。
- **风格**：一页一问题；先 Insight 后机制；拒绝空话、套话与重复；图/表/公式/代码只在降低认知成本时使用；每页至少一个可手算或可复现的例子；标题层级 `##` 为主、`###` 为辅，至少 3 个二级小节。
- **MDX 安全**：正文不使用裸 `<`（改用“小于/低于/以下”或反引号）；数学模式内不写中文；组件标签成对闭合；站内页链接只指向已存在 slug；`Term`/`AtomRef`/frontmatter `atoms` 只用已存在的原子 ID。

## 7. 验收门禁

1. `node scripts/guide-report.mjs --role data-engineer --strict --write`：89 页结构完整；41/41 能力、46/46 职业主题、36/36 面试题、10/10 前沿覆盖；每页长度与必需组件通过；0 issue / 0 warning。
2. `npm run guide:check`：manifest 与全部页面构建（Harness 73、App 69、Infra 80、Pretraining 86、Data 89 同时通过）。
3. `npm run check`、`npm run build`、`npm test`、`npm run test:browser`：链接、渲染、目录、进度、窄屏与可访问性通过。
4. 四视角审校（初学者 / 资深工程师 / 领域专家 / 技术编辑）记录在 `guide-final-report.md`，发现的问题修复并复跑。

## 8. 进度持久化

每完成一批页面更新 `docs/careers/data-engineer/guide-progress.md`；完成后生成 `guide-coverage.md`（自动）与 `guide-final-report.md`，并同步根 README、`docs/design/34-guide-system.md`、`docs/design/22-data-engineer-career-guide.md`、`src/content/guides/README.md`、`tests/guides.test.mjs`、`tests/browser.mjs` 与 `package.json`。

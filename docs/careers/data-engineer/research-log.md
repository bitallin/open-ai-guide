# 调研记录：大模型数据工程师

- 调研与核验日期：2026-12-26
- 方法：通过企业官方 ATS 公开接口（Greenhouse Job Board API、Ashby Posting API）直接读取岗位原文并逐条核验；以官方文档/规范（EU AI Act、欧盟委员会 GPAI 文本、Datasheets for Datasets、Datatrove、Data-Juicer、Ray/Spark/Arrow/Parquet 文档）与 2024–2026 论文/技术报告交叉校验；不使用第三方转载、搜索摘要或招聘聚合页作为能力证据。
- 证据纪律：单个公司的年限、地点、语言栈、框架、职级、薪酬与行业经验不写成行业硬门槛。能力模型以“可观察交付物、决策对象与失败代价”组织，不按公司 JD 拼接；Job title 不作为唯一分类依据。

## 1. 岗位样本（27 条 A 级官方招聘原文）

| ID | 组织 / 岗位 | 来源 | 可核验职责信号 | 对能力模型的含义与特定条件 |
| --- | --- | --- | --- | --- |
| J-DE-01 | Anthropic, Data Infra Engineer, Pretraining | [原文](https://job-boards.greenhouse.io/anthropic/jobs/4973067008) | 设计实现 LLM 训练数据处理基础设施（高性能、可复现、可追溯）；tokenization、deduplication、chunking 等核心原语；大规模数据质量保证与验证系统；端到端把网页级语料变成训练就绪数据集；与研究团队协作实现新数据处理架构。 | 核心样本：数据工程师 = 处理原语 + 质量验证 + 可追溯管线三者合一；Staff 级 7+ 年、Spark、Python/Rust、高级学位属于该岗位条件。 |
| J-DE-02 | Anthropic, Engineering Manager, Research Data Platform | [原文](https://job-boards.greenhouse.io/anthropic/jobs/5297059008) | 建设让研究数据可生产、可查找、可查询、可信的平台组件与核心数据集；负责 schema/数据模型、端到端数据集、RL transcript 核心数据模型；Spark/BigQuery/ClickHouse/DuckDB/Parquet；数据目录、血缘与实验追踪。 | 数据平台面向“探索型研究者”这个特殊用户；数据模型/schema、目录与血缘、稳定接口、度量与采用率是高级能力。 |
| J-DE-03 | Anthropic, Data Operations Manager, Human Data | [原文](https://job-boards.greenhouse.io/anthropic/jobs/5238460008) | 为 RLHF、安全、工具使用与 agentic workflow 制定数据战略；供应商合作与数据采集框架；把研究需求转成质量数据管线；建立评估框架与质量标准；跟踪风险、瓶颈与效率。 | 人工数据/标注运营是独立专业面：战略、供应商、采集框架、质量标准与项目运营；3+ 年运营/咨询/产品背景属于该岗位条件。 |
| J-DE-04 | Anthropic, Staff+ Research Engineer, RL Data Platform | [原文](https://job-boards.greenhouse.io/anthropic/jobs/5404725008) | 构建人类反馈采集界面、路由模型样本给标注者并返回结构化反馈的后端与管线；可靠性/延迟/可用性；与 RL 研究者把模糊需求变成采集活动与工具；看板与质量/吞吐可观测；减少“想要数据”到“进入训练混合”的瓶颈。 | RL 数据平台是数据工程与全栈工程交叉：采集工具、后端服务、管线、质量监控、实验与运营节奏。 |
| J-DE-05 | Anthropic, Staff+ Software Engineer, Safeguards Data | [原文](https://job-boards.greenhouse.io/anthropic/jobs/5379140008) | 为 Safeguards 的检测/评估/调查/复核系统建设存储、管线、schema 与 API；在不让下游直接接触原始敏感记录的前提下提供隐私安全接口与内置血缘；跨 AWS/GCP/Azure 的可靠性与成本；与法务/隐私/安全协作；on-call 与事故复盘。 | 敏感数据治理、用途绑定访问、留存与血缘、跨环境移植是数据工程的硬约束；偏 ML 数据基础设施经验是加分项。 |
| J-DE-06 | Anthropic, Technical Solutions Specialist, Data Operations | [原文](https://job-boards.greenhouse.io/anthropic/jobs/5504612008) | 合作伙伴数据从 intake 到合同结束的治理与合规；访问控制、敏感/受监管数据隔离环境、使用/留存义务打标并自动执行；入库自动检查；传输/格式排障；用 Claude 自动化人工步骤并保留人工签核。 | 数据接入、合规执行与跨部门协作；5+ 年生产软件/基础设施经验，Python/SQL；是“数据运营”角色的技术侧样本。 |
| J-DE-07 | Anthropic, Research Engineer / Scientist, Pretraining | [原文](https://job-boards.greenhouse.io/anthropic/jobs/5468947008) | 在模型架构、算法、data processing 与优化器方向研究与实现；独立领导小型研究项目；设计运行分析科学实验；把大规模 ETL 经验列为加分；准备大规模训练数据。 | 相邻样本：数据工程师不必做架构研究，但必须能与研究者协作、把数据假设变成受控实验。 |
| J-DE-08 | OpenAI, Software Engineer, Data Infrastructure | [原文](https://jobs.ashbyhq.com/openai/f763c6b3-5167-4a67-b691-4c3fa2c44156) | Data Platform 负责支撑产品、研究与分析的数据栈；运行大规模 Spark 集群；在 Iceberg/Delta 上建数据湖与元数据系统；Kafka/Flink 流式、Airflow 编排；为 ML 与分析提供安全受治理的数据访问；全生命周期所有权与 on-call。 | 通用数据平台能力（计算、存储、流、编排、治理、可靠性）是 LLM 数据工程的底座；4+ 年数据/基础设施经验属于该岗位条件。 |
| J-DE-09 | OpenAI, RE/RS, Data Understanding - Foundations | [原文](https://jobs.ashbyhq.com/openai/5d1a6c05-e18b-43a2-8808-6498929ac253) | 创建高质量数据集及其量化表示；合成数据、VQ 表示、处理、过滤、去重、质量控制与 tokenization；把数据质量与 curation 当作核心研究问题；设计严格实验理解数据选择/干预如何影响模型学习与下游行为；把成功研究转成可扩展数据处理管线。 | “数据理解/数据配方”是研究型数据工程：选择、组合、变换、实验与规模化并重；对隐私、溯源、质量的审慎是加分项。 |
| J-DE-10 | OpenAI, RE/RS, Data Understanding (MM) | [原文](https://jobs.ashbyhq.com/openai/d5331989-2a73-446c-be86-ca5379f27563) | 准备、策展、合成并理解多模态数据；合成图像/音频/视频及其监督信号；改进噪声数据管线与质量过滤器；用模型自动化数据准备；度量数据集变化是否提升模型表现。 | 多模态数据工程是独立分支：合成监督、质量过滤、模型辅助清洗与数据效应测量。 |
| J-DE-11 | OpenAI, Research Program Manager, Data Acquisition | [原文](https://jobs.ashbyhq.com/openai/71004494-9a55-4ed5-b458-2ff475f0d881) | 与研究者界定数据需求、成功标准与执行计划；识别评估高价值数据机会；SQL/Python 看板与轻系统跟踪质量与阻塞；与工程师推进数据平台、访问管理；管理供应商与内部团队标准。 | 数据获取是“研究路线 × 外部数据供给”的接口；需求转译、可行性评估与 responsible execution 是核心。 |
| J-DE-12 | OpenAI, Software Engineer, Research - Human Data | [原文](https://jobs.ashbyhq.com/openai/4d6a5951-9838-434c-830a-22cb938ea228) | 构建反馈采集、数据标注与评估管线的全栈系统；把对齐研究想法变成可扩展生产基础设施；设计与迭代用户工具和后端服务；高安全标准；支持从内部研究工具到生产反馈循环。 | 人类反馈系统是研究基础设施：工具、后端、管线、安全与快速迭代并重。 |
| J-DE-13 | OpenAI, Data Program Manager, Human Data | [原文](https://jobs.ashbyhq.com/openai/932c9cc1-c542-4f67-8d0d-443de87b8213) | 与研究者、运营、工程执行复杂数据项目；对接外部供应商与 AI 训练师；收集评审交付高质量数据；写说明、定成功标准、校准训练师；用内部工具评估标注质量并反馈；优化质量/吞吐/训练师体验。 | 数据运营角色：质量、吞吐、体验三角与流程改进；1–2 年经验即可入门。 |
| J-DE-14 | OpenAI, Research Program Manager, Human Data Campaigns | [原文](https://jobs.ashbyhq.com/openai/5edd5a13-2fc9-427c-ad88-2b67c97a0afe) | 与研究者界定采集需求、成功指标与质量测量框架；设计执行数据采集 campaign；用 SQL/Python 建看板；与工程推进数据平台与访问管理；把模糊需求拆成部分成功并迭代。 | 采集活动设计、质量测量框架、仪表盘与跨团队推进。 |
| J-DE-15 | Cohere, Software Engineer, Data Infrastructure | [原文](https://jobs.ashbyhq.com/cohere/6aa3cb2b-ee8b-4c92-b505-3a7509f80d7f) | 负责模型训练与评估背后的存储与数据移动层；在 Kubernetes 上以 PB 级运行；与研究员和训练基础设施团队确定作业读写模式，转成吞吐/延迟/持久性需求；跨区域/后端搬运数据与 checkpoint，以 GPU 空闲时间与 time-to-insight 为成功指标；S3 与 POSIX、复制/一致性/缓存/生命周期。 | “数据基础设施”的另一支：训练数据供给与存储性能；存储基础、Kubernetes 有状态系统与训练 I/O 模式是核心。 |
| J-DE-16 | Cohere, Member of Technical Staff - Post-training (Data Infrastructure) | [原文](https://jobs.ashbyhq.com/cohere/eef82766-7e31-430f-a102-bc33a5022597) | 建设并拥有 SFT、偏好与 RL 后训练数据管线，包括合成与人工标注数据；负责数据质量、版本与可复现；把研究数据配方变成生产可复用组件；扩展模型推理用于数据生成与模型打分；设计保持训练一致高效的 schema；理解 SFT/RLHF/DPO 与数据如何塑造行为。 | 后训练数据工程：配方产品化、版本可复现、推理规模化生成与打分、schema 与行为理解。 |
| J-DE-17 | Cohere, Staff Software Engineer, Data Infrastructure | [原文](https://jobs.ashbyhq.com/cohere/c4192057-43fa-45c9-a40e-6f29131bf11d) | 架构并领导设计 PB 级训练数据与 checkpoint 的统一存储层；跨多个 Kubernetes 集群；把作业读写模式转成平台 roadmap；跨区域/后端数据移动的 I/O 与一致性；以 GPU 空闲时间与 time-to-insight 为关键指标。 | 高级数据基础设施方向的架构责任；复制、一致性、缓存与数据生命周期管理。 |
| J-DE-18 | DatologyAI, Software Engineer, Data Infrastructure & Distributed Systems | [原文](https://jobs.ashbyhq.com/DatologyAI/7a64144a-c612-4af8-bdf8-cdfff03240cc) | 构建 curation 平台的分布式执行引擎与数据系统；异构数据集的接入与注册；长跑管线的容错、重试、checkpoint 与重启；可复用算子、增量计算与中间资产复用；元数据、血缘、版本、可复现与生命周期；分布式 CPU/GPU 吞吐与成本；稳定 API。 | 数据策展平台的工程本质：增量计算、资产复用、可靠性、血缘/版本与成本；“data curation as infrastructure”。 |
| J-DE-19 | Scale AI, Data Quality & Operations Lead, Gen AI | [原文](https://job-boards.greenhouse.io/scaleai/jobs/4750929005) | 为最高影响 GenAI 项目设定质量门槛；管理质量体系（产能规划、质量报告、效率与 QC 政策）；把模糊客户需求转成可度量的质量信号；控制 QC 预算在覆盖/成本/风险间权衡；根因分析缺陷模式；用 agentic 能力改进 QC。 | 数据质量运营：质量度量、根因、成本/风险权衡与规模化 QC；不是纯工程岗。 |
| J-DE-20 | Scale AI, Data Acquisition Lead, Frontier Environments | [原文](https://job-boards.greenhouse.io/scaleai/jobs/4725509005) | 为 RL 环境寻找并取得真实工作场景的 operating data；设计交易结构、与法务合作、与技术团队讨论“什么让数据集可训练”；把手工流程变成可重复管线；熟悉 post-training、RL、evals、合成数据、数据许可/IP/受监管数据。 | 数据获取与授权谈判是数据供给的上游；理解“可训练性”与法律边界；5+ 年 BD/商业经验属于该岗位条件。 |
| J-DE-21 | Scale AI, Staff Software Engineer, Data Platform | [原文](https://job-boards.greenhouse.io/scaleai/jobs/4649903005) | 领导核心数据存储、流、缓存与索引平台的架构、实现与可靠性；MongoDB/Postgres、Kinesis/Flink/Spark、ElasticSearch/Redis、Trino/Presto/Snowflake；跨团队定义数据生命周期与 GDPR 工具；性能与成本优化。 | 通用数据平台深水区；8+ 年经验与具体数据库栈属于该岗位条件。 |
| J-DE-22 | Snorkel AI, Senior/Staff FDE - Synthetic Data Generation | [原文](https://job-boards.greenhouse.io/snorkelai/jobs/6167063004) | 设计构建可扩展合成数据生成、变换、过滤与评估管线；把模型目标、失败模式与数据缺口转成合成策略与实验；LLM/ML 辅助工作流；自动评估器与质量检查（正确性、相关性、多样性、覆盖度）；做实验衡量合成数据对下游模型表现的因果影响；把成功模式产品化。 | 合成数据工程：生成—过滤—评估—实验闭环；质量维度与下游效应；5+ 年 ML/数据/应用经验属于该岗位条件。 |
| J-DE-23 | Surge AI, Software Engineer, Coding Evaluation & Training Data | [原文](https://jobs.ashbyhq.com/surge-ai/9aaea669-395f-43dc-9108-3ba22ba7b806) | 端到端负责编码数据项目：任务设计、RL 环境、评估方案；设计 agentic 训练工作流与任务结构（重构、调试、代码评审、大仓导航、工具使用）；定义迭代 rubric、黄金集与奖励信号；设计编码工作者资格考试；搭建容器/仓库/测试框架/沙箱等环境。 | 代码/Agent 数据：任务与评分器设计、环境搭建、黄金集与质量判断；SWE 品味的领域专家数据。 |
| J-DE-24 | Surge AI, Human Data Architect | [原文](https://jobs.ashbyhq.com/surge-ai/9c80ec29-43fd-4b11-9755-54ce037a0ed8) | 设计人类数据如何被采集、结构化并交付给前沿模型；端到端数据工作流（任务设计→质量保证→交付）；按 SFT/RL/评估用途设计数据结构；建立质量框架在下游前拦截问题；理解数据质量决策如何映射到模型结果；与工程/产品改进管线吞吐。 | “人类数据架构师”：任务设计、数据结构与质量框架；介于 ML 后训练与标注方法学之间。 |
| J-DE-25 | Mercor, Software Engineer - Data Infrastructure | [原文](https://jobs.ashbyhq.com/mercor/415d2ee3-44b9-40e5-ab4b-04340faa3872) | 拥有 Snowflake、Fivetran、Airflow、Hex 数据基础设施；数据组织、访问与成本；RBAC、行级策略与 PII 掩码；CDC/流式摄取；供应商工具健康与 on-call；跨团队迁移/重构生产数据系统。 | 数据基础设施的治理与成本面（RBAC/RLS/PII/CDC）；与人类数据平台相邻。 |
| J-DE-26 | Cognition, Data Engineer | [原文](https://jobs.ashbyhq.com/cognition/9ef920ff-de3d-4b5d-8733-f3bf92763b0f) | 拥有全数据栈：数据库架构与数据模型、ETL/ELT 与编排、内外部系统集成、业务报表与自助分析；数据质量、可观测、治理与文档；SQL/Python、dbt/Airflow/Dagster、统计与实验。 | 通用数据工程岗嵌入 AI 应用公司；说明“数据工程师”title 可能不直接生产预训练语料，需按职责区分。 |
| J-DE-27 | Decagon, Senior Software Engineer, Data Infrastructure | [原文](https://jobs.ashbyhq.com/decagon/97f14fcf-d8ff-41b2-9108-d35ddd9f595e) | 高吞吐数据管线与流式系统（Kafka/Flink/Airflow、ClickHouse/BigQuery）；SLO、runbook、遥测与 on-call；查询延迟与成本；Terraform/GitOps；CDC（Debezium）与编排。 | 实时/分析数据平台的 SRE 化数据工程；与 LLM 训练数据工程共享底座，但成功标准是产品分析延迟。 |

**证据等级说明**：27 条均为 A 级（企业官方 ATS 公开接口可读到具体职责与条件），于 2026-12-26 从官方接口读取。未使用 B/C 级证据设置能力门槛；未把任何单一职位的年限、地点、栈作为行业标准。

**岗位命名差异。** 中文常见“大模型数据工程师 / 预训练数据工程师 / 数据基础设施工程师 / 数据平台工程师 / 标注运营 / 人类数据”；英文常见 Data Infra Engineer (Pretraining)、AI Data Engineer、Data Engineer (Pretraining)、Data Understanding、Research Data Platform、Data Infrastructure、Post-training Data Infrastructure、Data Operations / Human Data、Data Quality & Operations、Human Data Architect、Synthetic Data Engineer。同名岗位可能偏**语料生产/质量**、**数据平台/存储**、**数据获取/许可**、**人类数据/标注**、**RL 数据平台**或**通用数仓/BI**；本指南聚焦“大模型训练数据生产线”，把数仓 BI、GPU 训练引擎、模型算法与标注执行劳动划为相邻职责边界。

## 2. 行业通用能力 vs 公司/岗位特定条件

### 行业通用（27 条样本与技术资料交叉）

1. **来源与获取**：网页爬取/开放语料、书籍/学术/代码/领域数据、授权/合作/采购数据；评估来源价值、可行性、许可与风险；与法务/供应商/研究团队协作；把模糊研究需求转成数据规格。
2. **解析与规范化**：HTML/PDF/Office/OCR 正文抽取、模板与广告去除、代码/公式/表格保真、编码与 Unicode 规范化、语言识别、多语言分层。
3. **去重与污染**：精确/近重复/语义去重、文档与段落粒度、MinHash/LSH/后缀数组/语义聚类、基准污染检测与去污染、跨 split 泄漏控制。
4. **质量与安全**：启发式规则、分类器打分、教育价值/领域质量、LLM 评判、质量—多样性权衡、PII/毒性/有害内容过滤、审计与抽检、质量度量与回归。
5. **配比、课程与合成**：领域权重与数据混合、数据选择/重采样、课程/退火/mid-training、合成数据生成/过滤/验证、模型崩溃与分布坍缩防护、数据消融与收益归因。
6. **数据形态**：分词器训练/评估/压缩率、token 计数、序列打包与文档边界、FIM/长上下文、SFT/偏好/RL/轨迹数据 schema、训练—评测隔离。
7. **数据管线与平台**：分布式处理（Spark/Ray/Beam/Flink）、作业编排、幂等/增量/回填、分片与列式格式（Parquet/Arrow/JSONL/tar/MDS）、对象存储与 HPC 文件系统、吞吐/成本/延迟、可观测、数据版本/血缘/目录、可复现。
8. **人类数据**：标注规范/量表、校准/黄金集/一致性、供应商与标注员管理、吞吐/成本/质量三角、专家数据与领域资质、RLHF/偏好/RL 环境/轨迹数据、隐私/同意/公平。
9. **治理与合规**：数据卡、许可兼容、版权/robots/服务条款、PII/删除/留存、EU AI Act GPAI 训练内容摘要、加州 AB 2013 披露、访问控制/隔离/审计证据。
10. **科学判断**：小规模消融、统计不确定性与配对比较、数据效应归因、成本收益/停止条件、前沿证据评估。

### 公司/岗位特定条件（不写成行业标准）

- **职级与年限**：Staff+/7+ 年（Anthropic Data Infra）、10+ 年与 3+ 年 lead（Anthropic Data Infrastructure）、8+ 年（Scale Data Platform）、5+ 年（Cohere/Scale Quality）、2–6 年（Surge）、1–2 年（OpenAI Data Program Manager）属于岗位条件；本模型以 L1–L4 可观察责任替代年限硬门槛。
- **技术栈偏好**：Spark、Python/Rust、Ray、Iceberg/Delta、Kafka/Flink、Airflow/Temporal、Snowflake/BigQuery/ClickHouse/DuckDB、Parquet/Arrow、Kubernetes/S3/POSIX、Terraform、TypeScript/React 等是团队信号，不设为所有岗位前置。
- **地点与工作方式**：旧金山/纽约/伦敦/多伦多/远程、每周 3–5 天到岗、轮岗嵌入研究团队、on-call 等属于组织安排。
- **细分方向**：预训练语料 vs 后训练/RL 数据 vs 多模态数据 vs 人类数据运营 vs 通用数据平台；不同方向能力权重不同。
- **产品/领域与合规背景**：敏感数据（Safeguards）、受监管数据/许可、编码数据、多语言、金融/客服等属于岗位特定领域。
- **薪酬、股权、签证与安全审查**不作行业通用要求。

## 3. 行业层级差异

- **L1（起步/转岗初期）**：能在模板与评审下实现/运行单步数据算子（语言识别、规则过滤、MinHash、PII 正则）、写出可复现统计与抽样报告；能解释 token 口径、去重率与质量指标；按清单执行数据检查。
- **L2（独立/模块 Owner）**：独立拥有一个数据集或一个模块（某个来源的完整清洗管线、去重/质量模块、标注任务规范与 QA、打包/版本发布）；能定义口径与数据卡、做受控消融、定位常见质量事故；能交付带 manifest 的版本化数据集。
- **L3（高级/技术负责人）**：设计跨来源的语料配方与质量体系、数据平台架构（分布式/增量/血缘/成本）、合规证据链与标注运营体系；能用实验与成本模型影响预训练/后训练决策；处理跨团队争议与重大质量事故。
- **L4（专家/方向负责人）**：定义组织级数据标准、数据战略与投入组合（授权/采购/合成/人工）、前沿数据方法（模型化筛选、可验证合成、多模态/Agent 数据）、监管与风险接受边界；对长期数据供给与质量经济学负责。

## 4. 技术趋势证据（2024–2026）

1. **数据成为一等研究对象（data-centric AI）**：OpenAI 2026 年 Data Understanding 岗位把选择、组合、变换、合成、过滤、去重、质量与 tokenization 作为核心研究问题并要求实验度量数据干预效应；DatologyAI 以合成数据规模化（BeyondWeb, 2025）与数据策展平台为产品。信号：研究型数据岗位、数据消融与数据配方论文增多。
2. **开放语料与可复现数据管线持续迭代**：Dolma（2024）、FineWeb（2024）、DCLM（2024）之后，FineWeb2（2025）把“每语言定制过滤 + 规模扩展”做成通用流水线；Nemotron-CC（2024）展示合成改写与长期 horizon 数据；Data Provenance Initiative（2023）审计许可与归属。信号：数据许可证、版本哈希、数据卡与“数据即实验变量”成为常态。
3. **数据混合与课程从经验走向可预测**：Data Mixing Laws（2024）、BiMix（2024）、RegMix（2024）、Data Mixing Agent（2025）与 2026 年数据混合综述把配比优化建模成预测/搜索问题；mid-training 综述（2025）系统化退火与继续预训练的数据策略。信号：小规模代理实验 → 预测最优配比 → 在更大训练验证。
4. **合成数据规模化与验证式合成**：BeyondWeb（2025）给出万亿级预训练下合成数据扩展的经验与边界；合成数据缩放律（2025）与“累积真实+合成”的模型崩溃研究（2024）并存；代码/数学等可验证域采用程序生成、执行反馈、蒸馏与验证器。信号：合成数据开始按“可验证性/覆盖度/去重后有效量”管理，而非按生成总量。
5. **多模态数据配方崛起**：FineVision（2025）以开放数据与合成 caption 挑战闭源多模态数据；DataComp 系列与 2026 年 DataComp-VLM 把数据过滤/选择做成基准；OpenAI Data Understanding (MM) 岗位把合成监督、质量过滤、模型辅助清洗与效应测量列为核心。信号：图文/音视频/合成 caption/去重/质量过滤成为数据工程师新战场。
6. **RL、Agent 与人类数据平台化**：Anthropic RL Data Platform（2026）建设采集界面、样本路由、结构化反馈与质量看板；OpenAI Human Data 团队覆盖反馈采集、标注、评估与训练管线；Scale/Surge/Scale 的 RL 环境与编码数据岗位强调任务设计、黄金集、奖励信号、容器/仓库/测试环境与可验证轨迹。信号：“人类数据工程师/数据架构师/RL 数据平台”独立成岗。
7. **数据基础设施与训练供给性能**：Cohere 的 Data Infrastructure 团队以 PB 级统一存储、Kubernetes、S3/POSIX 与 HPC 文件系统支撑数千 GPU，以 GPU 空闲时间与 time-to-insight 为指标；OpenAI Data Platform 运行大规模 Spark/Iceberg/Kafka/Flink；DatologyAI 建设容错、增量、资产复用与血缘版本化。信号：数据工程师必须理解训练读取模式、存储吞吐、checkpoint 搬运与单位成本。
8. **合规与溯源制度化**：EU AI Act 第 53 条（2025-08-02 适用）要求 GPAI 提供者公开训练内容摘要、版权政策与文档；加州 AB 2013 要求生成式 AI 开发者披露训练数据来源、是否含个人/版权/合成数据及处理方式（2026-01-01 生效，需关注 AB 853 等后续修订）；Data Provenance 系列审计揭示许可与归属缺口。信号：数据卡/许可证矩阵/血统/删除传播从“最佳实践”变成可审计义务。
9. **评测完整性与污染压力上升**：Benchleaking（2026）报告基准污染加速；数据污染综述（2025）、动态/私有评测与去污染脚本成为标准动作；数据工程师需提供可复验的污染审计与数据隔离证据。
10. **模型辅助数据生产与数据代理**：LLM-as-judge 用于质量打分/合成过滤/数据选择，编码与 Agent 数据岗位已在用 agentic 能力做 QC 自动化；同时带来裁判偏差、自我强化与分布坍缩的新风险（同源模型筛选、裁判噪声）。信号：模型参与数据生产后，需要更强的抽样、留出、独立评估与人机混合治理。

**证据类型分层**：官方文档/规范（EU AI Act、Datasheets for Datasets、Datatrove、Data-Juicer、Ray/Spark/Arrow/Parquet 文档、各公司 ATS 原文）提供机制、义务与职责描述，不代表独立性能结论；2023–2026 论文/预印本（FineWeb/DCLM/Dolma/FineWeb2/BeyondWeb/Data Mixing Laws/RegMix/BiMix/Data Provenance/SemDeDup 等）用于方法、风险维度与趋势方向，不把单篇论文数值当行业基准；企业岗位原文用于职责/边界/交付信号，不作为技术效果证明。

## 5. 课程与知识基线

- 公开课程与教材：Stanford CS336 Language Modeling from Scratch（tokenizer/训练/数据/评测）、Datasheets for Datasets（数据文档）、The Turing Way（可复现数据科学）、各开源管线文档（Datatrove、Data-Juicer、DCLM/FineWeb 工具链、Ray/Spark/Arrow/Parquet）。
- 站内已验收理论：`core.pretrain`（sources/quality/dedup/mixture/synthetic/midtrain/batch/scaling/eval/frontier 等，58 单元）、`core.token`（5 主题 / 21 单元）、`sys.train.data`（4 单元）、`sys.hw.storage`（5 单元）、`ev.safe.privacy`/`ev.safe.governance`/`ev.res.artifact`、`ev.eval.human`、`core.posttrain.sft`/`reward`、`core.rl.rlvr`/`agentic`、`core.mm.*` 等构成岗位底座。
- 学习路线按背景（零基础、传统数据工程/数仓、ML 研究、预训练/后训练算法、标注运营/领域专家）设置跳过条件与 7 阶段门禁；以数据卡、污染报告、数据消融、管线设计、标注质量体系等可观察产出验收，不以“看完课程”作为完成。
- 课程/论文覆盖缺口：大规模语料数据平台的幂等/增量/血统/成本、数据溯源与监管证据链、人类数据与标注运营/RL 数据平台仍缺少统一公开教材；本次通过知识单元补齐与前沿专题显式化。

## 6. 调研限制

1. **样本代表性**：27 条样本集中于美国头部模型厂商与 AI 数据/基础设施公司，缺中国/欧洲传统行业甲方、外包、中小企业与公共部门逐岗样本；不用于推算薪资、录取率、学历或地域门槛。
2. **岗位命名漂移**：“大模型数据工程师”与通用数据工程师、数据基础设施、数据运营、标注运营高度重叠；本指南用能力与交付物边界建模，投递/组织设计时需逐条核对团队实际职责。
3. **动态页面与证据获取**：各公司 ATS 岗位随时关闭或修改；本次为 2026-12-26 读取的官方接口快照。2025–2026 部分预印本未经长期同行评议与独立复现，指南以条件化表述与“观察信号”标注。
4. **未做外部专家盲审**：能力模型、面试答案与新增单元经过内部一致性与自动质量门禁验收，但未组织外部数据/合规专家双盲复核；残余审阅缺口见 final-report.md。
5. **数字与阈值**：指南中的算例（去重召回、token 预算、管线吞吐、消融样本量、标注成本等）是教学示意，参数/假设在各题与单元中写明，不能直接当作任何厂商生产基准。

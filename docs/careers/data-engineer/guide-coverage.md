# 大模型数据工程师指南 · 覆盖与质量报告

- 生成时间：2026-12-30
- 规模：10 篇 / 23 章 / 89 页；正文 189,547 个汉字（约 706 分钟）
- 平均每页：2130 个汉字
- 能力覆盖：41/41（按页面 atoms 与能力主题映射）
- 职业主题覆盖：46/46（46 个能力主题）
- 面试题覆盖：36/36（按题目主题映射到页面 atoms）
- 前沿覆盖：10/10
- 结构问题：0；提示：0

## 逐页清单

| # | 篇 | 章 | 页 | slug | 汉字 | atoms | 图 | 代码 | 表 | 公式 |
| ---: | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 入门 · 岗位认知 | 认识这个岗位 | 什么是大模型数据工程师 | `what-is-data-engineer` | 2592 | 5 | 0 | 0 | 2 | 2 |
| 2 | 入门 · 岗位认知 | 认识这个岗位 | 数据工程师的一天 | `a-day-in-data-engineer` | 2243 | 5 | 0 | 0 | 2 | 0 |
| 3 | 入门 · 岗位认知 | 演进与阅读地图 | 从启发式清洗到数据平台：技术演进主线 | `data-engineer-history` | 2204 | 6 | 1 | 1 | 1 | 0 |
| 4 | 入门 · 岗位认知 | 演进与阅读地图 | 第一性原理：把数据生产线变成可证伪的工程 | `data-engineer-principles` | 2110 | 5 | 1 | 1 | 2 | 0 |
| 5 | 入门 · 岗位认知 | 演进与阅读地图 | 阅读地图、贯穿案例与学习路线 | `how-to-read-this-book` | 1885 | 4 | 1 | 1 | 2 | 0 |
| 6 | 基础 · 必要的数据科学语言 | 概率、信息与文本 | 概率、抽样与不确定性 | `probability-sampling-and-uncertainty` | 1852 | 3 | 0 | 0 | 0 | 4 |
| 7 | 基础 · 必要的数据科学语言 | 概率、信息与文本 | 信息论与 token 计量：bpb、压缩率与保留率 | `information-and-token-metrics` | 1726 | 4 | 0 | 0 | 2 | 3 |
| 8 | 基础 · 必要的数据科学语言 | 概率、信息与文本 | 编码、Unicode、语言与规范化 | `text-encoding-and-linguistics-basics` | 1950 | 3 | 0 | 2 | 1 | 0 |
| 9 | 基础 · 必要的数据科学语言 | 存储、格式与分布式 | 存储层次、对象存储与列式格式 | `storage-io-and-file-formats` | 2071 | 3 | 0 | 0 | 2 | 1 |
| 10 | 基础 · 必要的数据科学语言 | 存储、格式与分布式 | 训练数据 schema、序列化与加载契约 | `data-formats-and-schemas` | 1689 | 3 | 0 | 6 | 1 | 0 |
| 11 | 基础 · 必要的数据科学语言 | 存储、格式与分布式 | 分布式执行、作业编排与数据流 | `distributed-computing-and-orchestration-basics` | 1709 | 4 | 0 | 2 | 1 | 0 |
| 12 | 基础 · 必要的数据科学语言 | 模型、实验与标注 | 模型如何从数据中学习 | `how-llms-learn-from-data` | 1981 | 4 | 0 | 0 | 2 | 3 |
| 13 | 基础 · 必要的数据科学语言 | 模型、实验与标注 | 数据实验设计、对照与显著性 | `experiment-design-and-ablation` | 2050 | 4 | 0 | 0 | 0 | 2 |
| 14 | 基础 · 必要的数据科学语言 | 模型、实验与标注 | 人工评估、量表与标注一致性基础 | `human-evaluation-and-annotation-basics` | 2088 | 3 | 0 | 0 | 1 | 1 |
| 15 | 核心理论 · 数据的价值与风险 | 价值、质量与去重 | 数据价值：覆盖、质量、多样性与边际收益 | `what-makes-data-valuable` | 2265 | 4 | 0 | 0 | 2 | 4 |
| 16 | 核心理论 · 数据的价值与风险 | 价值、质量与去重 | 质量过滤的收益、偏差与 Goodhart | `quality-and-filter-theory` | 2280 | 3 | 0 | 0 | 2 | 3 |
| 17 | 核心理论 · 数据的价值与风险 | 价值、质量与去重 | 去重与去污染的理论边界 | `dedup-and-contamination-theory` | 2324 | 4 | 0 | 0 | 2 | 2 |
| 18 | 核心理论 · 数据的价值与风险 | 价值、质量与去重 | 数据混合律、选择与课程理论 | `mixture-and-curriculum-theory` | 2275 | 4 | 0 | 0 | 3 | 1 |
| 19 | 核心理论 · 数据的价值与风险 | 合成、权利与供给 | 合成数据的收益、分布坍缩与验证理论 | `synthetic-data-theory` | 2246 | 4 | 1 | 1 | 2 | 1 |
| 20 | 核心理论 · 数据的价值与风险 | 合成、权利与供给 | 数据权利、隐私与合规的理论框架 | `data-rights-and-privacy-theory` | 2597 | 4 | 0 | 0 | 1 | 0 |
| 21 | 核心理论 · 数据的价值与风险 | 合成、权利与供给 | 分词、词表与多语言公平 | `tokenizer-and-multilingual-theory` | 2206 | 4 | 0 | 0 | 3 | 2 |
| 22 | 核心理论 · 数据的价值与风险 | 合成、权利与供给 | 数据供给经济学：库存、重复与数据墙 | `data-economics-and-supply-theory` | 2242 | 4 | 0 | 0 | 1 | 4 |
| 23 | 关键技术 · 数据生产线 | 来源、权利与接入 | 来源发现、获取与协议 | `data-sourcing-and-acquisition` | 2183 | 3 | 0 | 4 | 1 | 1 |
| 24 | 关键技术 · 数据生产线 | 来源、权利与接入 | 许可矩阵、版权与使用义务 | `licensing-and-rights-compliance` | 2196 | 4 | 0 | 2 | 2 | 0 |
| 25 | 关键技术 · 数据生产线 | 来源、权利与接入 | PII 识别、脱敏与隐私风险 | `privacy-pii-and-data-protection` | 2168 | 3 | 0 | 2 | 1 | 0 |
| 26 | 关键技术 · 数据生产线 | 来源、权利与接入 | 溯源、血统与供应链记录 | `provenance-and-data-lineage` | 1990 | 3 | 1 | 3 | 1 | 0 |
| 27 | 关键技术 · 数据生产线 | 解析、规范化与多模态接入 | 网页抓取与正文抽取 | `web-crawling-and-extraction` | 2149 | 3 | 0 | 2 | 1 | 0 |
| 28 | 关键技术 · 数据生产线 | 解析、规范化与多模态接入 | PDF/Office/扫描件解析与保真 | `document-parsing-and-format-fidelity` | 2197 | 3 | 0 | 0 | 2 | 0 |
| 29 | 关键技术 · 数据生产线 | 解析、规范化与多模态接入 | 编码、Unicode 与文本规范化 | `encoding-unicode-and-normalization` | 2171 | 3 | 0 | 2 | 1 | 0 |
| 30 | 关键技术 · 数据生产线 | 解析、规范化与多模态接入 | 语言识别、多语言分层与采样 | `language-id-and-multilingual-data` | 2166 | 4 | 0 | 2 | 0 | 0 |
| 31 | 关键技术 · 数据生产线 | 解析、规范化与多模态接入 | 图文、音视频数据管线 | `multimodal-data-pipelines` | 2204 | 5 | 0 | 0 | 1 | 1 |
| 32 | 关键技术 · 数据生产线 | 去重、质量与安全 | 精确去重、MinHash/LSH 与参数 | `exact-and-near-dedup` | 2273 | 3 | 0 | 0 | 2 | 3 |
| 33 | 关键技术 · 数据生产线 | 去重、质量与安全 | 语义去重、阈值与去重策略 | `semantic-dedup-and-dedup-policy` | 2220 | 3 | 0 | 0 | 1 | 0 |
| 34 | 关键技术 · 数据生产线 | 去重、质量与安全 | 规则、分类器与 LLM 过滤的工程配方 | `quality-filtering-in-practice` | 2136 | 3 | 0 | 0 | 3 | 0 |
| 35 | 关键技术 · 数据生产线 | 去重、质量与安全 | 毒性、安全与隐私过滤的权衡 | `safety-toxicity-and-pii-filtering` | 2231 | 4 | 1 | 1 | 1 | 1 |
| 36 | 关键技术 · 数据生产线 | 去重、质量与安全 | 基准污染检测与去污染工程 | `contamination-detection-and-decontamination` | 2186 | 4 | 1 | 1 | 1 | 0 |
| 37 | 关键技术 · 数据生产线 | 去重、质量与安全 | 数据质量度量、抽检与数据卡 | `data-quality-measurement-and-audit` | 2226 | 5 | 0 | 2 | 2 | 1 |
| 38 | 关键技术 · 数据生产线 | 配比、合成与数据实验 | 配比与选择配方：DoReMi、RegMix、DSIR 落地 | `mixture-and-selection-in-practice` | 2276 | 3 | 0 | 0 | 1 | 0 |
| 39 | 关键技术 · 数据生产线 | 配比、合成与数据实验 | 课程、退火与 mid-training 数据配比 | `curriculum-and-annealing-data` | 2016 | 3 | 0 | 0 | 2 | 0 |
| 40 | 关键技术 · 数据生产线 | 配比、合成与数据实验 | 合成数据生产：生成、验证与过滤 | `synthetic-data-pipeline` | 2115 | 4 | 1 | 1 | 3 | 0 |
| 41 | 关键技术 · 数据生产线 | 配比、合成与数据实验 | 数据消融、代理模型与收益评估 | `data-ablation-and-gain-evaluation` | 2262 | 4 | 0 | 0 | 3 | 1 |
| 42 | 关键技术 · 数据生产线 | 分词、打包与数据形态 | 分词器与数据统计口径 | `tokenizer-training-and-data-stats` | 2186 | 3 | 0 | 2 | 1 | 1 |
| 43 | 关键技术 · 数据生产线 | 分词、打包与数据形态 | 打包、文档边界与长度策略 | `packing-and-document-boundaries` | 1819 | 3 | 0 | 2 | 0 | 1 |
| 44 | 关键技术 · 数据生产线 | 分词、打包与数据形态 | 预训练、后训练数据 schema 与加载契约 | `training-data-schema-and-formats` | 1906 | 4 | 0 | 8 | 1 | 0 |
| 45 | 关键技术 · 数据生产线 | 分词、打包与数据形态 | SFT、偏好与 RL 数据生产 | `posttrain-and-rl-data-production` | 2487 | 5 | 1 | 1 | 2 | 0 |
| 46 | 关键技术 · 数据生产线 | 数据平台与运行形态 | 分布式数据处理与作业编排 | `distributed-data-processing` | 2183 | 4 | 1 | 3 | 1 | 2 |
| 47 | 关键技术 · 数据生产线 | 数据平台与运行形态 | 幂等、增量与回填 | `idempotent-incremental-backfill` | 2131 | 3 | 0 | 2 | 1 | 0 |
| 48 | 关键技术 · 数据生产线 | 数据平台与运行形态 | 存储格式、版本与血统 | `storage-versioning-and-lineage` | 2230 | 4 | 0 | 2 | 2 | 0 |
| 49 | 关键技术 · 数据生产线 | 数据平台与运行形态 | 数据服务、加载与训练协作 | `data-serving-and-training-coordination` | 2161 | 3 | 1 | 1 | 1 | 0 |
| 50 | 工程实现 · 从零搭建 Atlas 数据管线 | 从零实现核心数据原语 | 实现文本抽取与规范化 | `build-extraction-and-normalization` | 1337 | 3 | 0 | 10 | 1 | 0 |
| 51 | 工程实现 · 从零搭建 Atlas 数据管线 | 从零实现核心数据原语 | 实现 MinHash 去重与质量过滤 | `build-dedup-and-quality` | 1375 | 4 | 0 | 8 | 1 | 1 |
| 52 | 工程实现 · 从零搭建 Atlas 数据管线 | 从零实现核心数据原语 | 实现分词、分片与打包 | `build-tokenizer-and-packing` | 1232 | 4 | 0 | 10 | 1 | 0 |
| 53 | 工程实现 · 从零搭建 Atlas 数据管线 | 从零实现核心数据原语 | 实现配比与数据消融实验台 | `build-mixture-and-ablation-lab` | 1333 | 4 | 0 | 6 | 1 | 0 |
| 54 | 工程实现 · 从零搭建 Atlas 数据管线 | 从零实现核心数据原语 | 实现污染检测与审计流水线 | `build-contamination-audit` | 1476 | 4 | 0 | 8 | 2 | 0 |
| 55 | 工程实现 · 从零搭建 Atlas 数据管线 | 从零实现核心数据原语 | 实现 manifest、版本与血统 | `build-lineage-and-manifest` | 1274 | 4 | 0 | 12 | 2 | 0 |
| 56 | 工程实现 · 从零搭建 Atlas 数据管线 | 组装与验收 | 集成蓝图：组装 Atlas D1 数据管线 | `build-data-pipeline-blueprint` | 1723 | 5 | 1 | 5 | 2 | 0 |
| 57 | 生产实践 · 大规模数据运营与交付 | 运行与可靠性 | 数据管线可观测性与 SLO | `pipeline-observability-and-slas` | 2112 | 4 | 0 | 2 | 2 | 0 |
| 58 | 生产实践 · 大规模数据运营与交付 | 运行与可靠性 | 数据事故响应与无责复盘 | `data-incident-response` | 2328 | 4 | 0 | 2 | 2 | 0 |
| 59 | 生产实践 · 大规模数据运营与交付 | 运行与可靠性 | 回填、重跑与灾备 | `backfill-and-recovery` | 2155 | 4 | 0 | 2 | 1 | 0 |
| 60 | 生产实践 · 大规模数据运营与交付 | 运行与可靠性 | 数据成本、容量与单位经济 | `cost-and-capacity` | 1949 | 4 | 0 | 0 | 2 | 3 |
| 61 | 生产实践 · 大规模数据运营与交付 | 交付与治理 | 标注运营、供应商与质检 | `annotation-operations-and-vendors` | 2089 | 4 | 0 | 0 | 1 | 3 |
| 62 | 生产实践 · 大规模数据运营与交付 | 交付与治理 | 数据治理、合规与审计留存 | `data-governance-and-audit` | 2533 | 4 | 0 | 0 | 3 | 0 |
| 63 | 生产实践 · 大规模数据运营与交付 | 交付与治理 | 数据集发布、数据卡与交接 | `dataset-release-and-handoff` | 2054 | 4 | 0 | 2 | 1 | 0 |
| 64 | 生产实践 · 大规模数据运营与交付 | 交付与治理 | 跨团队协作、接口与决策记录 | `cross-team-collaboration-and-decisions` | 2089 | 4 | 0 | 0 | 2 | 0 |
| 65 | 高级进阶 · 领域与规模的数据设计 | 领域与模态 | 50+ 语言数据设计与公平 | `multilingual-data-at-scale` | 2306 | 4 | 0 | 0 | 2 | 1 |
| 66 | 高级进阶 · 领域与规模的数据设计 | 领域与模态 | 代码、数学、法律与医疗数据 | `code-and-domain-data` | 2378 | 4 | 0 | 0 | 1 | 0 |
| 67 | 高级进阶 · 领域与规模的数据设计 | 领域与模态 | 多模态数据配方与合成监督 | `multimodal-data-at-scale` | 2192 | 5 | 1 | 1 | 1 | 0 |
| 68 | 高级进阶 · 领域与规模的数据设计 | 领域与模态 | 后训练与 RL 数据平台 | `posttrain-and-rl-data-at-scale` | 2389 | 5 | 0 | 2 | 1 | 0 |
| 69 | 高级进阶 · 领域与规模的数据设计 | 人力、受限与阶段 | 人工数据平台化与运营科学 | `human-data-platform` | 2182 | 4 | 1 | 1 | 1 | 0 |
| 70 | 高级进阶 · 领域与规模的数据设计 | 人力、受限与阶段 | 数据墙、重复训练与合成比例 | `data-limited-scaling` | 2357 | 4 | 0 | 0 | 4 | 3 |
| 71 | 高级进阶 · 领域与规模的数据设计 | 人力、受限与阶段 | mid-training、退火与长上下文数据 | `midtraining-and-curriculum-at-scale` | 2375 | 4 | 0 | 0 | 1 | 1 |
| 72 | 专家专题 · 深水区 | 深水区专题 | MinHash/LSH 参数、阈值与去重取证 | `minhash-lsh-forensics` | 1934 | 4 | 0 | 0 | 1 | 3 |
| 73 | 专家专题 · 深水区 | 深水区专题 | 质量分类器的偏差、自强化与 Goodhart | `quality-classifier-goodhart` | 2262 | 4 | 0 | 0 | 1 | 0 |
| 74 | 专家专题 · 深水区 | 深水区专题 | 污染取证：从分数异常到证据链 | `contamination-forensics` | 2203 | 5 | 0 | 0 | 2 | 0 |
| 75 | 专家专题 · 深水区 | 深水区专题 | 合成数据坍缩、同质与长尾丢失 | `synthetic-collapse-deep` | 2057 | 4 | 0 | 0 | 1 | 1 |
| 76 | 专家专题 · 深水区 | 深水区专题 | 删除、溯源与“模型里删得掉吗” | `deletion-and-provenance-deep` | 2406 | 4 | 1 | 1 | 2 | 0 |
| 77 | 专家专题 · 深水区 | 深水区专题 | 标注质量统计：κ、抽样、功效与返工 | `annotation-quality-statistics-deep` | 1984 | 4 | 0 | 0 | 1 | 4 |
| 78 | 研究前沿 · 正在变化的问题 | 前沿专题 | 2026 前沿地图：证据等级与试点设计 | `frontier-map` | 2199 | 4 | 0 | 0 | 2 | 0 |
| 79 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿一：数据墙、混合律与自动配比 | `frontier-data-wall-and-mixture` | 2209 | 4 | 0 | 0 | 1 | 1 |
| 80 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿二：模型化质量筛选与合成规模化 | `frontier-model-based-curation` | 2203 | 4 | 0 | 0 | 1 | 0 |
| 81 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿三：多语言、多模态与人类数据平台 | `frontier-multilingual-multimodal-and-human` | 2227 | 5 | 0 | 0 | 1 | 0 |
| 82 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿四：RL 环境、溯源监管与评测完整性 | `frontier-rl-provenance-integrity` | 2386 | 6 | 0 | 0 | 2 | 0 |
| 83 | 面试与综合挑战 | 面试 | 面试地图：六类题、评分维度与答题结构 | `interview-map` | 2401 | 5 | 0 | 0 | 3 | 0 |
| 84 | 面试与综合挑战 | 面试 | 基础与原理题：F01–F06、P01–P06 | `interview-foundations` | 2598 | 6 | 0 | 0 | 0 | 0 |
| 85 | 面试与综合挑战 | 面试 | 推导与估算题：D01–D06 | `interview-derivations` | 2199 | 8 | 0 | 0 | 1 | 10 |
| 86 | 面试与综合挑战 | 面试 | 场景与追问题：S01–S06、FU01–FU06 | `interview-scenarios` | 2596 | 6 | 0 | 0 | 0 | 0 |
| 87 | 面试与综合挑战 | 面试 | 系统设计题：SD01–SD06 | `interview-system-design` | 2485 | 7 | 0 | 0 | 1 | 0 |
| 88 | 面试与综合挑战 | 综合挑战与成长 | 六个综合挑战 | `capstone-challenges` | 2492 | 5 | 0 | 0 | 2 | 0 |
| 89 | 面试与综合挑战 | 综合挑战与成长 | 成长路线、作品集与技术判断 | `career-growth` | 2415 | 5 | 0 | 0 | 2 | 0 |

## 41 项能力覆盖

| 能力 | 标题 | 领域 | 覆盖页面数 | 代表页面 |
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

## 10 个研究前沿覆盖

| 编号 | 专题 | 状态 | 覆盖页面数 | 代表页面 |
| --- | --- | --- | ---: | --- |
| RF1 | 数据墙、重复价值与数据受限扩展 | mainstream | 43 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-history` |
| RF2 | 数据混合律、选择与自动配比 | pilot | 21 | `data-engineer-history` `data-engineer-principles` `how-to-read-this-book` |
| RF3 | 模型化质量筛选与数据代理 | pilot | 34 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-history` |
| RF4 | 合成数据规模化与验证式生成 | pilot | 20 | `data-engineer-history` `what-makes-data-valuable` `quality-and-filter-theory` |
| RF5 | 多语言数据管线与语言公平 | mainstream | 35 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-history` |
| RF6 | 多模态数据配方与合成监督 | pilot | 5 | `multimodal-data-pipelines` `semantic-dedup-and-dedup-policy` `multimodal-data-at-scale` |
| RF7 | RL/Agent 数据与可验证环境 | pilot | 5 | `training-data-schema-and-formats` `posttrain-and-rl-data-production` `posttrain-and-rl-data-at-scale` |
| RF8 | 人类数据平台与标注运营科学 | mainstream | 17 | `human-evaluation-and-annotation-basics` `quality-and-filter-theory` `quality-filtering-in-practice` |
| RF9 | 数据溯源、许可与监管证据链 | pilot | 41 | `what-is-data-engineer` `a-day-in-data-engineer` `data-engineer-history` |
| RF10 | 评测污染、数据暴露与动态评测完整性 | pilot | 28 | `data-engineer-history` `data-engineer-principles` `information-and-token-metrics` |

## 结构问题与提示

- 无结构问题

> 本报告由 `node scripts/guide-report.mjs --role data-engineer --write` 生成；逐页明细、组件计数与能力映射见 `output/guide-report-data.json`。

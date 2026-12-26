# 岗位能力—知识覆盖与缺口审计

- 日期：2026-12-26
- 对象：41 项能力（DT-C01…DT-C41）映射到 46 个知识主题、206 个知识单元。
- 结论：41/41 项能力具备 ≥2 个已发布主题支撑；46/46 主题状态为 `published`，均有学习目标与检验任务。发现 3 处“能力有要求、主题存在但单元级支撑不足”的深度缺口，已在 `core` 与 `systems` 领域补齐 3 个知识单元；其余边界项记录理由。`data` 路径升级为 6 个核心阶段 + 3 个进阶组 + 1 个前沿组 + 16 面试重点，覆盖全部 46 个职业主题（含先修闭包）。

## 1. 自动覆盖结果

| 检查 | 结果 |
| --- | --- |
| 能力映射到 ≥2 个主题 | 41 / 41 |
| 能力有可观察学习目标 | 41 / 41 |
| 能力有检验任务 | 41 / 41 |
| 能力映射到 ≥1 道面试题 | 41 / 41 |
| 能力归入唯一学习阶段 | 41 / 41 |
| 关联主题已发布 | 46 / 46 |
| 路径（含先修闭包）覆盖职业主题 | 46 / 46 |
| 能力依赖/阶段顺序错误 | 0（129 边：59 硬 / 70 软） |
| 悬空主题/来源/题号/阶段引用 | 0 |
| 职业指南规则校验 | errors 0 / warnings 0 |

完整的 41 项能力 → 知识主题 → 阶段 → 检验 → 面试题映射见 [coverage.md](coverage.md)；知识数据全局校验（`validateKnowledge`）为 errors 0 / warnings 0（6 领域 / 25 方向 / 228 主题 / 1,014 单元 / 1,554 来源）。

## 2. 发现并补齐的缺口

### 缺口 A：数据溯源、许可兼容与监管证据链缺少独立单元

- **发现**：能力 DT-C04（许可、版权与合规证据）、DT-C05（隐私、PII 与数据保护）与 DT-C39（数据治理、法规与风险沟通）要求工程师把来源、许可、同意、处理历史与训练使用登记组织成可审计证据，回应 EU AI Act 第 53 条与加州 AB 2013 等披露/版权政策要求；`core.pretrain.sources` 原 4 个单元覆盖网页/多源/统计审计/许可治理概览，`ev.safe.governance` 覆盖治理原则，但缺少把 provenance/lineage 模型、许可义务组合、抽样审计区间、内容指纹碰撞、删除传播与重训成本、监管字段映射串起来的单元。
- **处理**：新增单元 `core.pretrain.sources.provenance`（《数据溯源、许可兼容与监管证据链》，order 5）。正文覆盖：provenance/lineage/许可矩阵/同意与退出/删除传播/证据链定义；原始区不可变、处理可重放、派生关系可枚举、使用可登记；许可义务集合与用途组合、Wilson 区间与分层审计样本量；内容指纹碰撞概率；删除传播命中与受影响 token 估算、重训成本与“未来移除/重训/近似遗忘”三种承诺；监管字段到工程 manifest 映射；记录级/token 级溯源边界。同步更新 `domains/core.json`、主题页 `core/pretrain/sources.md`（五单元表）与来源。
- **边界**：不提供法律意见、不展开具体许可证全文；删除传播/抽样公式为近似教学口径；法规时间表与模板以官方最新文本为准。

### 缺口 B：人工数据运营、标注规范与 RL 轨迹缺少独立单元

- **发现**：能力 DT-C34（标注规范、任务设计与校准）、DT-C35（标注运营、供应商与成本管理）、DT-C36（专家数据、RL 环境与反馈数据）与 DT-C37（标注隐私、同意与伦理）要求把人类示范、偏好、rubric、过程标注、可验证结果与 Agent 轨迹当作可度量的生产过程；`core.posttrain.sft` 原 4 个单元聚焦 SFT 目标、指令数据构造、规模/质量与训练配方，偏好/奖励/RL 由 `core.posttrain.reward`、`core.posttrain.rlhf`、`core.rl.*` 覆盖，但缺少一致性与投票误差、单位合格成本、验证器噪声、复合成功率与标注伦理/运营的系统单元。
- **处理**：新增单元 `core.posttrain.sft.annotation`（《人工数据运营：标注规范、质控统计与 RL 轨迹》，order 5）。正文覆盖：数据类型对比（示范/偏好/rubric/过程/可验证/轨迹/安全）；κ 与类别不平衡、多数投票误差与 $m_{\text{eff}}$ 相关性校正；标注噪声进入 SFT/偏好/过程/验证器的机制与精确率算例；单位合格成本、产出率与预算；规范迭代、校准题、裁决、抽检与黄金集；偏好/rubric/过程/安全数据设计；轨迹可复现、过程奖励、复合成功率、pass@k 与奖励过优化；人类+模型辅助（LLM-as-judge/RLAIF）的分工与偏差；隐私/同意/劳动边界。同步更新 `domains/core.json`、主题页 `core/posttrain/sft.md`（五单元表）与来源。
- **边界**：不重复 DPO/PPO/RLVR 算法推导；不规定供应商合同或标注员劳动关系；参考答案为教学口径。

### 缺口 C：语料处理平台、分布式执行与幂等回填/血统缺少独立单元

- **发现**：能力 DT-C28（分布式数据处理与作业编排）、DT-C29（幂等、增量与回填管线）、DT-C30（存储格式、分片与 I/O 性能）、DT-C31（数据版本、血统与可复现）与 DT-C32（管线吞吐、成本与可观测）要求把清洗/去重/过滤从一次性脚本变成可重放的数据工厂；`sys.train.data` 原 4 个单元分别讲清洗过滤管线、配比课程、打包与流式加载，`sys.train.cluster`/`sys.hw.storage` 讲集群与存储，但缺少把 DAG 重试/尾延迟、幂等写入、物化/流式权衡、增量回填范围、列式/表格式、manifest/血统与单位 token 成本组织起来的单元。
- **处理**：新增单元 `sys.train.data.corpus-infra`（《语料处理平台：分布式执行、幂等回填与数据血统》，order 5）。正文覆盖：平台六层架构与设计原则；重试放大与全阶段成功概率、尾延迟/投机执行/数据倾斜；追加/分区原子替换/主键 upsert 与确定性；物化 vs 流式、受影响闭包与回填成本、撤回/删除；JSONL/Parquet/Arrow/表格式、列裁剪 IO 与小文件；manifest 内容哈希与三类血统查询、可观测指标、单位合格 token 成本与预算；Spark/Ray Data/Data-Juicer/Datatrove 对比与权衡、误区与边界。同步更新 `domains/systems.json`、主题页 `systems/train/data.md`（五单元表）与来源。
- **边界**：不重复过滤器/去重算法（归 `sys.train.data.pipeline` 与 core 质量主题）、不重复训练加载器采样/吞吐（归 `loading`）；不提供厂商基础设施定价。

### 知识缺口之外主动补齐的岗位路径

- 原 `data` 路径为 4 个阶段、8 个面试重点，只覆盖部分职业主题。升级为 6 个核心阶段：`foundations`（10 主题）、`sources-quality`（6）、`mixture-synthetic`（6）、`evaluation-audit`（9）、`token-format`（9）、`pipeline-storage`（3），共 43 个核心主题；另设 3 个进阶组（多模态与领域数据 5、数据平台与系统深水区 5、后训练/RL 与对齐数据 4）、1 个前沿组（数据墙、合成数据与评测完整性 3）与 16 个面试重点。
- `node scripts/recompute-path-prereqs.mjs` 重算 17 条路径先修闭包，`data` 路径先修 32 个主题、覆盖 46/46 职业主题；`validateKnowledge` errors 0 / warnings 0。

## 3. 未新增主题的边界项与理由

| 能力/主题 | 为何不新增主题或单元 | 现有承载 |
| --- | --- | --- |
| DT-C01/C02 数据契约、来源组合与采集 | `core.pretrain.sources` 与 `core.pretrain.frontier` 已有来源、规模、许可、数据墙与受限扩展内容；岗位指南页负责“为何学/如何验收/如何组合” | `core.pretrain.sources.*`、`core.pretrain.frontier.*`、`ev.eval.stats.*` |
| DT-C06–C10 解析、编码、语言分层、多模态接入 | 解析/抽取/规范化已有清洗管线单元，多模态接入由 `core.mm.*` 与 `core.pretrain.sources` 承载；缺口不在算法而在平台与证据链 | `sys.train.data.pipeline`、`core.pretrain.quality.extraction`、`core.mm.*` |
| DT-C11–C17 去重、质量、污染、隐私过滤 | `core.pretrain.dedup` 与 `quality` 已有精确/近似去重、语义去重、污染、PII、质量过滤与权衡；新增 2024–2026 来源已挂接相关主题 | `core.pretrain.dedup.*`、`core.pretrain.quality.*` |
| DT-C18–C23 配比、选择、课程、合成、消融 | `core.pretrain.mixture`、`synthetic`、`midtrain` 与 `core.posttrain.sft` 已有配比律、合成、退火与数据消融内容；新增来源挂接到主题 | `core.pretrain.mixture.*`、`core.pretrain.synthetic.*`、`core.pretrain.midtrain.*` |
| DT-C24–C27 分词、打包、数据形态、RL 轨迹 | 分词算法、打包/掩码、SFT/RL 数据格式已有多主题与单元；新增 `annotation` 补人工/轨迹数据质量与运营 | `core.token.*`、`core.pretrain.batch.*`、`core.posttrain.sft.*`、`core.rl.*` |
| DT-C28–C33 管线平台、存储、服务与训练协作 | 新增 `corpus-infra` 补平台视角；底层集群/存储/加载由既有主题承载 | `sys.train.data.corpus-infra`、`sys.train.cluster`、`sys.hw.storage`、`sys.train.data.loading` |
| DT-C38–C41 评估、治理、战略与前沿判断 | 评估/安全/治理已有 `ev.*` 主题，前沿判断由 10 个 RF 专题与数据战略内容承载 | `ev.res.*`、`ev.eval.*`、`ev.safe.governance`、`core.pretrain.frontier` |
| 多模态/领域数据、平台深水区、后训练/RL 数据 | 作为进阶组与方向路线，不作为所有数据工程师统一深度；相关主题已在路径进阶组引用 | `data` 路径进阶组、`core.mm.*`、`sys.train.*`、`core.posttrain.*` |

## 4. 来源补齐

本次新增 29 条来源（均记录 `verified: 2026-12-26`，经官方页面/arXiv/API 核验；法条页面以官方文本为准，部分站点可能对自动抓取返回 403），涵盖：语料与管线（FineWeb2、Nemotron-CC、Datatrove、Data-Juicer、Organized Web）、去重与污染（SemDeDup、data contamination 2026）、质量与选择（Data Filtering Networks、Generative Curation、data-centric efficient 2025）、配比（BiMix、mixing surveys 2024/2026、selection survey 2024、mixing agent 2025）、合成（BeyondWeb、synthetic scaling 2025）、mid-training、多模态（FineVision、DataComp-VLM）、溯源与监管（Data Provenance 2023、OriginBlame 2026、EU AI Act 第 53 条、加州 AB 2013）、平台与格式官方文档（Spark、Iceberg、Arrow、Parquet、HF Datasets、Ray Data）。所有来源均已挂接到主题/单元 JSON `sources`，`validateKnowledge` 无 “source never referenced” 警告。

## 5. 复核方式

- 每次改动能力/主题映射后执行：`npm run career:data:check`、`node scripts/career-data-coverage.mjs`、`node scripts/theory-report.mjs --domain core --strict --write-coverage`、`node scripts/theory-report.mjs --domain systems --strict --write-coverage`、`node scripts/core-audit.mjs`、`node scripts/systems-audit.mjs` 与 `validateKnowledge`（经 `npm run build` 或 Node 导入）。
- 新增单元需同时更新主题页单元表/阅读路线/清单、`domains/core.json` 或 `systems.json`、来源引用与 `docs/*-theory/coverage.md`；本次 3 个单元均达到理论内容标准并通过内容审计 0 issue。
- 新增/调整路径阶段需重跑 `node scripts/recompute-path-prereqs.mjs` 并满足 2–6 核心阶段、先修顺序、去重、frontier/advanced 不重复约束。

## 6. 残余风险

- 3 个新增单元引用 2025–2026 预印本/官方文档与教学算例；Wilson 区间、碰撞概率、回填成本、复合成功率、验证器精确率等数值依赖假设与负载，不能直接作为跨组织基准，需要组织内实测复核。
- 法规/模板（EU AI Act 第 53 条实施细节、加州 AB 2013 及后续修订）可能变化，本指南不构成法律意见。
- 能力模型主要基于美国头部模型厂商、AI 数据服务与标注/产品公司岗位样本，中国/欧洲传统行业、中小企业与高校岗位差异未覆盖；后续应按组织样本重审“必学/重点/选修”配比。
- 本审计验证的是“能力—主题—单元—检验—题号”覆盖与理论门禁，不替代外部专家对面试答案与单元论证质量的人工审阅。

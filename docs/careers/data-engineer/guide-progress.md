# 执行进度 · 大模型数据工程师岗位指南（Guide）

- 更新时间：2026-12-30（最终）
- 当前阶段：**全部 89 页正文、站点集成、四视角审校、自动与浏览器验收及 87 端口发布完成**
- 状态图例：`done` 已完成初稿 / `review` 已审校 / `todo` 未开始

## 阶段

- [x] P0 调研回看、逆向课程设计、`guide-plan.md`
- [x] P1 `books.json` 89 页清单（10 篇 / 23 章）
- [x] P2 第 1 篇（5 页）
- [x] P3 第 2–3 篇（17 页）
- [x] P4 第 4 篇（27 页）
- [x] P5 第 5–6 篇（15 页）
- [x] P6 第 7–8 篇（13 页）
- [x] P7 第 9–10 篇（12 页）
- [x] P8 `guide-report.mjs --role data-engineer`、`guide:check`、测试与浏览器更新
- [x] P9 全书审校、四视角报告、构建/测试浏览器验收与 87 端口发布

## 页面清单（89 页）

| # | slug | 篇 | 页 | 汉字 | 状态 |
| ---: | --- | --- | --- | ---: | --- |
| 1 | what-is-data-engineer | 入门 · 岗位认知 | 什么是大模型数据工程师 | 2592 | review |
| 2 | a-day-in-data-engineer | 入门 · 岗位认知 | 数据工程师的一天 | 2243 | review |
| 3 | data-engineer-history | 入门 · 岗位认知 | 从启发式清洗到数据平台：技术演进主线 | 2204 | review |
| 4 | data-engineer-principles | 入门 · 岗位认知 | 第一性原理：把数据生产线变成可证伪的工程 | 2110 | review |
| 5 | how-to-read-this-book | 入门 · 岗位认知 | 阅读地图、贯穿案例与学习路线 | 1885 | review |
| 6 | probability-sampling-and-uncertainty | 基础 · 必要的数据科学语言 | 概率、抽样与不确定性 | 1852 | review |
| 7 | information-and-token-metrics | 基础 · 必要的数据科学语言 | 信息论与 token 计量：bpb、压缩率与保留率 | 1726 | review |
| 8 | text-encoding-and-linguistics-basics | 基础 · 必要的数据科学语言 | 编码、Unicode、语言与规范化 | 1950 | review |
| 9 | storage-io-and-file-formats | 基础 · 必要的数据科学语言 | 存储层次、对象存储与列式格式 | 2071 | review |
| 10 | data-formats-and-schemas | 基础 · 必要的数据科学语言 | 训练数据 schema、序列化与加载契约 | 1689 | review |
| 11 | distributed-computing-and-orchestration-basics | 基础 · 必要的数据科学语言 | 分布式执行、作业编排与数据流 | 1709 | review |
| 12 | how-llms-learn-from-data | 基础 · 必要的数据科学语言 | 模型如何从数据中学习 | 1981 | review |
| 13 | experiment-design-and-ablation | 基础 · 必要的数据科学语言 | 数据实验设计、对照与显著性 | 2050 | review |
| 14 | human-evaluation-and-annotation-basics | 基础 · 必要的数据科学语言 | 人工评估、量表与标注一致性基础 | 2088 | review |
| 15 | what-makes-data-valuable | 核心理论 · 数据的价值与风险 | 数据价值：覆盖、质量、多样性与边际收益 | 2265 | review |
| 16 | quality-and-filter-theory | 核心理论 · 数据的价值与风险 | 质量过滤的收益、偏差与 Goodhart | 2280 | review |
| 17 | dedup-and-contamination-theory | 核心理论 · 数据的价值与风险 | 去重与去污染的理论边界 | 2324 | review |
| 18 | mixture-and-curriculum-theory | 核心理论 · 数据的价值与风险 | 数据混合律、选择与课程理论 | 2275 | review |
| 19 | synthetic-data-theory | 核心理论 · 数据的价值与风险 | 合成数据的收益、分布坍缩与验证理论 | 2246 | review |
| 20 | data-rights-and-privacy-theory | 核心理论 · 数据的价值与风险 | 数据权利、隐私与合规的理论框架 | 2597 | review |
| 21 | tokenizer-and-multilingual-theory | 核心理论 · 数据的价值与风险 | 分词、词表与多语言公平 | 2206 | review |
| 22 | data-economics-and-supply-theory | 核心理论 · 数据的价值与风险 | 数据供给经济学：库存、重复与数据墙 | 2242 | review |
| 23 | data-sourcing-and-acquisition | 关键技术 · 数据生产线 | 来源发现、获取与协议 | 2183 | review |
| 24 | licensing-and-rights-compliance | 关键技术 · 数据生产线 | 许可矩阵、版权与使用义务 | 2196 | review |
| 25 | privacy-pii-and-data-protection | 关键技术 · 数据生产线 | PII 识别、脱敏与隐私风险 | 2168 | review |
| 26 | provenance-and-data-lineage | 关键技术 · 数据生产线 | 溯源、血统与供应链记录 | 1990 | review |
| 27 | web-crawling-and-extraction | 关键技术 · 数据生产线 | 网页抓取与正文抽取 | 2149 | review |
| 28 | document-parsing-and-format-fidelity | 关键技术 · 数据生产线 | PDF/Office/扫描件解析与保真 | 2197 | review |
| 29 | encoding-unicode-and-normalization | 关键技术 · 数据生产线 | 编码、Unicode 与文本规范化 | 2171 | review |
| 30 | language-id-and-multilingual-data | 关键技术 · 数据生产线 | 语言识别、多语言分层与采样 | 2166 | review |
| 31 | multimodal-data-pipelines | 关键技术 · 数据生产线 | 图文、音视频数据管线 | 2204 | review |
| 32 | exact-and-near-dedup | 关键技术 · 数据生产线 | 精确去重、MinHash/LSH 与参数 | 2273 | review |
| 33 | semantic-dedup-and-dedup-policy | 关键技术 · 数据生产线 | 语义去重、阈值与去重策略 | 2220 | review |
| 34 | quality-filtering-in-practice | 关键技术 · 数据生产线 | 规则、分类器与 LLM 过滤的工程配方 | 2136 | review |
| 35 | safety-toxicity-and-pii-filtering | 关键技术 · 数据生产线 | 毒性、安全与隐私过滤的权衡 | 2231 | review |
| 36 | contamination-detection-and-decontamination | 关键技术 · 数据生产线 | 基准污染检测与去污染工程 | 2186 | review |
| 37 | data-quality-measurement-and-audit | 关键技术 · 数据生产线 | 数据质量度量、抽检与数据卡 | 2226 | review |
| 38 | mixture-and-selection-in-practice | 关键技术 · 数据生产线 | 配比与选择配方：DoReMi、RegMix、DSIR 落地 | 2276 | review |
| 39 | curriculum-and-annealing-data | 关键技术 · 数据生产线 | 课程、退火与 mid-training 数据配比 | 2016 | review |
| 40 | synthetic-data-pipeline | 关键技术 · 数据生产线 | 合成数据生产：生成、验证与过滤 | 2115 | review |
| 41 | data-ablation-and-gain-evaluation | 关键技术 · 数据生产线 | 数据消融、代理模型与收益评估 | 2262 | review |
| 42 | tokenizer-training-and-data-stats | 关键技术 · 数据生产线 | 分词器与数据统计口径 | 2186 | review |
| 43 | packing-and-document-boundaries | 关键技术 · 数据生产线 | 打包、文档边界与长度策略 | 1819 | review |
| 44 | training-data-schema-and-formats | 关键技术 · 数据生产线 | 预训练、后训练数据 schema 与加载契约 | 1906 | review |
| 45 | posttrain-and-rl-data-production | 关键技术 · 数据生产线 | SFT、偏好与 RL 数据生产 | 2487 | review |
| 46 | distributed-data-processing | 关键技术 · 数据生产线 | 分布式数据处理与作业编排 | 2183 | review |
| 47 | idempotent-incremental-backfill | 关键技术 · 数据生产线 | 幂等、增量与回填 | 2131 | review |
| 48 | storage-versioning-and-lineage | 关键技术 · 数据生产线 | 存储格式、版本与血统 | 2230 | review |
| 49 | data-serving-and-training-coordination | 关键技术 · 数据生产线 | 数据服务、加载与训练协作 | 2161 | review |
| 50 | build-extraction-and-normalization | 工程实现 · 从零搭建 Atlas 数据管线 | 实现文本抽取与规范化 | 1337 | review |
| 51 | build-dedup-and-quality | 工程实现 · 从零搭建 Atlas 数据管线 | 实现 MinHash 去重与质量过滤 | 1375 | review |
| 52 | build-tokenizer-and-packing | 工程实现 · 从零搭建 Atlas 数据管线 | 实现分词、分片与打包 | 1232 | review |
| 53 | build-mixture-and-ablation-lab | 工程实现 · 从零搭建 Atlas 数据管线 | 实现配比与数据消融实验台 | 1333 | review |
| 54 | build-contamination-audit | 工程实现 · 从零搭建 Atlas 数据管线 | 实现污染检测与审计流水线 | 1476 | review |
| 55 | build-lineage-and-manifest | 工程实现 · 从零搭建 Atlas 数据管线 | 实现 manifest、版本与血统 | 1274 | review |
| 56 | build-data-pipeline-blueprint | 工程实现 · 从零搭建 Atlas 数据管线 | 集成蓝图：组装 Atlas D1 数据管线 | 1723 | review |
| 57 | pipeline-observability-and-slas | 生产实践 · 大规模数据运营与交付 | 数据管线可观测性与 SLO | 2112 | review |
| 58 | data-incident-response | 生产实践 · 大规模数据运营与交付 | 数据事故响应与无责复盘 | 2328 | review |
| 59 | backfill-and-recovery | 生产实践 · 大规模数据运营与交付 | 回填、重跑与灾备 | 2155 | review |
| 60 | cost-and-capacity | 生产实践 · 大规模数据运营与交付 | 数据成本、容量与单位经济 | 1949 | review |
| 61 | annotation-operations-and-vendors | 生产实践 · 大规模数据运营与交付 | 标注运营、供应商与质检 | 2089 | review |
| 62 | data-governance-and-audit | 生产实践 · 大规模数据运营与交付 | 数据治理、合规与审计留存 | 2533 | review |
| 63 | dataset-release-and-handoff | 生产实践 · 大规模数据运营与交付 | 数据集发布、数据卡与交接 | 2054 | review |
| 64 | cross-team-collaboration-and-decisions | 生产实践 · 大规模数据运营与交付 | 跨团队协作、接口与决策记录 | 2089 | review |
| 65 | multilingual-data-at-scale | 高级进阶 · 领域与规模的数据设计 | 50+ 语言数据设计与公平 | 2306 | review |
| 66 | code-and-domain-data | 高级进阶 · 领域与规模的数据设计 | 代码、数学、法律与医疗数据 | 2378 | review |
| 67 | multimodal-data-at-scale | 高级进阶 · 领域与规模的数据设计 | 多模态数据配方与合成监督 | 2192 | review |
| 68 | posttrain-and-rl-data-at-scale | 高级进阶 · 领域与规模的数据设计 | 后训练与 RL 数据平台 | 2389 | review |
| 69 | human-data-platform | 高级进阶 · 领域与规模的数据设计 | 人工数据平台化与运营科学 | 2182 | review |
| 70 | data-limited-scaling | 高级进阶 · 领域与规模的数据设计 | 数据墙、重复训练与合成比例 | 2357 | review |
| 71 | midtraining-and-curriculum-at-scale | 高级进阶 · 领域与规模的数据设计 | mid-training、退火与长上下文数据 | 2375 | review |
| 72 | minhash-lsh-forensics | 专家专题 · 深水区 | MinHash/LSH 参数、阈值与去重取证 | 1934 | review |
| 73 | quality-classifier-goodhart | 专家专题 · 深水区 | 质量分类器的偏差、自强化与 Goodhart | 2262 | review |
| 74 | contamination-forensics | 专家专题 · 深水区 | 污染取证：从分数异常到证据链 | 2203 | review |
| 75 | synthetic-collapse-deep | 专家专题 · 深水区 | 合成数据坍缩、同质与长尾丢失 | 2057 | review |
| 76 | deletion-and-provenance-deep | 专家专题 · 深水区 | 删除、溯源与“模型里删得掉吗” | 2406 | review |
| 77 | annotation-quality-statistics-deep | 专家专题 · 深水区 | 标注质量统计：κ、抽样、功效与返工 | 1984 | review |
| 78 | frontier-map | 研究前沿 · 正在变化的问题 | 2026 前沿地图：证据等级与试点设计 | 2199 | review |
| 79 | frontier-data-wall-and-mixture | 研究前沿 · 正在变化的问题 | 前沿一：数据墙、混合律与自动配比 | 2209 | review |
| 80 | frontier-model-based-curation | 研究前沿 · 正在变化的问题 | 前沿二：模型化质量筛选与合成规模化 | 2203 | review |
| 81 | frontier-multilingual-multimodal-and-human | 研究前沿 · 正在变化的问题 | 前沿三：多语言、多模态与人类数据平台 | 2227 | review |
| 82 | frontier-rl-provenance-integrity | 研究前沿 · 正在变化的问题 | 前沿四：RL 环境、溯源监管与评测完整性 | 2386 | review |
| 83 | interview-map | 面试与综合挑战 | 面试地图：六类题、评分维度与答题结构 | 2401 | review |
| 84 | interview-foundations | 面试与综合挑战 | 基础与原理题：F01–F06、P01–P06 | 2598 | review |
| 85 | interview-derivations | 面试与综合挑战 | 推导与估算题：D01–D06 | 2199 | review |
| 86 | interview-scenarios | 面试与综合挑战 | 场景与追问题：S01–S06、FU01–FU06 | 2596 | review |
| 87 | interview-system-design | 面试与综合挑战 | 系统设计题：SD01–SD06 | 2485 | review |
| 88 | capstone-challenges | 面试与综合挑战 | 六个综合挑战 | 2492 | review |
| 89 | career-growth | 面试与综合挑战 | 成长路线、作品集与技术判断 | 2415 | review |

## 自动验收快照

- `node scripts/guide-report.mjs --role data-engineer --strict --write`：89 页、189,547 汉字（平均 2,130 字/页，约 706 分钟）、41/41 能力、46/46 职业主题、36/36 面试题、10/10 前沿；结构问题 0、提示 0。
- `npm run guide:check`：13/13 通过（manifest、原子、五本书 73/69/80/86/89 页、必需组件、构建页结构与 catalog）。
- `npm run check`：0 errors、0 warnings（346 files，49 hints）。
- `npm run build`：2,019 页构建成功（Pagefind 与 sitemap 正常）。
- `npm test`：163/163 通过（含全站内部链接与锚点、搜索、渲染、职业指南与知识图谱回归）。
- `CHROMIUM_PATH=/root/.cache/ms-playwright/chromium-1148/chrome-linux/chrome npm run test:browser`：`browser checks passed`（桌面与 320px 窄屏、五本书目录/进度、术语浮层、Mermaid、KaTeX、代码复制、阅读位置、axe 0 violations）。
- 87 端口：备份旧 `output/lan/public` 后同步 `dist/`；`/guides/data-engineer/` 200 且含“10 篇 · 23 章 · 89 页”，89/89 页面 HTTP 200；其余四本指南仍 200；`catalog.json` 含书 1 条 + 页面 89 条（`pages: 89`）；未知路径 404。

## 一致性备注

- 贯穿案例：Meridian Lab 的 Atlas 数据计划 D0（200M 网页 → 120M token 小实验）→ D1（10T → 2T v1）→ D2（6T v2 配比与课程）→ D3（50+ 语言平台）→ D4（多模态 + 后训练/RL 数据）→ D5（发布与治理）→ D6（2027 路线）；所有业务数字标注“教学示意”。
- 每页结构：1 个 Insight + 3–6 个二级小节 + 至少一个例子/代码/公式/图/表 + Warning 或 Compare + Reflection + Exercise + FurtherReading；正文 1,232–2,597 汉字（平均 2,130）。
- 外部链接：112 个唯一来源 URL 全部对齐 `src/data/knowledge/sources.json`（另有 2 个 `example-news.org` 仅出现在代码示例块内）；预印本与工程材料标注证据等级或“教学示意”。
- 审校修复：`human-data-platform` 组件未与正文分段导致的 MDX 构建失败；`frontier-model-based-curation` 数学模式内 `\$` 导致 KaTeX 解析错误；`how-to-read-this-book` 缺少真实 `AtomRef`；D05 配对样本量公式误用非配对因子 2（9 对 → 5 对）；D04 补充“收支平衡点”口径；`build-dedup-and-quality` 签名内存 10.2 GB → 102.4 GB；`distributed-data-processing` 倾斜倍数 300 → 30 与对应时长；`data-limited-scaling` 合成占比表两行有效数据更正；`exact-and-near-dedup` 移除对 C4 的错误归因；9 个重复 Warning 标题按页主题改写；补充 D5/D6 案例引用。

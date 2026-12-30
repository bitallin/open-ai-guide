# 大模型数据工程师岗位指南（Guide）· 最终报告

- 日期：2026-12-30
- 范围：`/guides/data-engineer/`（从入门到专家的完整在线技术书；岗位指南学习层，不替代 `/careers/data-engineer/` 参考手册与 `/learn/` 原子库）
- 结论：**已交付 10 篇 / 23 章 / 89 页完整课程正文，完成站点集成、四视角审校、自动与浏览器验收，并更新到 87 端口。**

## 1. 交付摘要

| 维度 | 交付 |
| --- | --- |
| 全书规模 | 10 篇 / 23 章 / 89 页；正文 189,547 个汉字（平均 2,130 字/页；预计阅读 706 分钟） |
| 课程设计 | 逆向教学设计：从“把能力目标转化为可验收、可追溯、可复现、合规且可证明有效的数据资产”的终局能力反推课程、逐页核心问题、先修顺序、贯穿案例与验收（[guide-plan.md](guide-plan.md)） |
| 入门到专家 | 岗位认知 → 必要基础 → 核心理论 → 关键技术 → 工程实现 → 生产实践 → 高级进阶 → 专家专题 → 研究前沿 → 面试与综合挑战 |
| 能力与资产覆盖 | 41/41 能力（按页面 `atoms` 映射）；46/46 职业主题；36/36 面试题；10/10 研究前沿（RF1–RF10） |
| 技术演进主线 | E1 启发式规则与开放语料 → E2 去重、质量与规模治理 → E3 开放数据堆与数据卡 → E4 受控配方、混合律与数据墙 → E5 数据理解、合成与多语言/多模态 → E6 平台化、人类/RL 数据与监管证据；四条并行路线 T1–T4 |
| 贯穿案例 | Meridian Lab 的 Atlas 数据计划：D0 200M 网页 → 120M token 小实验 → D1 10T → 2T v1 → D2 6T v2 与配比课程 → D3 50+ 语言平台 → D4 多模态 + 后训练/RL 数据 → D5 发布与治理 → D6 2027 路线 |
| 写作原语 | Insight 89、Warning 89、Example 101、Compare 64（128 个 CompareSide）、Disclosure 34、Reflection 89、Exercise 89、FurtherReading 89、Quote 11、Callout 9、Tip 9、Term 90、AtomRef 1、Figure 1、Mermaid 15、代码块 57、表格 132、展示公式 76 |
| 工程实现 | 抽取规范化、MinHash 与质量过滤、分词分片与打包、配比与消融实验台、污染审计、manifest 与血统、Atlas D1 集成蓝图 7 页；含接口、测试与反模式清单 |
| 站点集成 | `books.json` 完整清单；`scripts/guide-report.mjs --role data-engineer`；`npm run guide:report:data` 与 `guide:lint:data`；`public/guides/data-pipeline-atlas.svg`；`tests/guides.test.mjs` 与 `tests/browser.mjs` 覆盖；`catalog.json` 含 `guide.data-engineer`（`pages: 89`）与 89 条页面条目；五本书共用页面、组件与路由，无岗位专属硬编码 |
| 质量与覆盖报告 | [guide-coverage.md](guide-coverage.md)（自动生成）、`output/guide-report-data.json`、`node scripts/guide-report.mjs --role data-engineer --strict` |
| 文档 | 根 README、`docs/design/34-guide-system.md`、`docs/design/18-career-guide.md`、`docs/design/22-data-engineer-career-guide.md`、`docs/careers/data-engineer/README.md`、`src/content/guides/README.md`、`guide-plan.md`、`guide-progress.md` 已同步 |

## 2. 逆向设计：从终局能力到课程

**终局能力**：读者能独立把研究对能力的需求翻译成数据契约，组织来源、许可与溯源；把网页、文档、代码、多语言与多模态数据解析、规范化、去重、过滤、去污染；用代理实验确定配比、课程、退火与合成；固定分词、打包与训练/后训练/RL 数据 schema；建设幂等、可回填、带血统、可观测、可算单位成本的分布式数据平台；建立标注运营、数据卡、合规证据与发布门禁；并在面试与事故中给出带假设、数字与边界的判断。

**篇章 → 能力映射**：

| 篇 | 核心问题 | 页数 | 主要能力阶段 |
| --- | --- | ---: | --- |
| 1 入门 · 岗位认知 | 交付什么、一天怎么工作、如何演进、用什么原则判断、全书怎么读 | 5 | 定位与边界 |
| 2 基础 · 必要的数据科学语言 | 概率与抽样、信息与 token 计量、编码与语言学、存储格式、分布式、模型学习、实验设计、标注基础 | 9 | 先修 |
| 3 核心理论 · 数据的价值与风险 | 价值、质量偏差、去重与污染、配比课程、合成、权利隐私、分词多语言、供给经济学 | 8 | S0–S2 |
| 4 关键技术 · 数据生产线 | 来源权利、解析规范化与多模态、去重质量安全、配比合成实验、分词打包与形态、数据平台六章 27 页 | 27 | S0–S5 |
| 5 工程实现 · 从零搭建 Atlas 数据管线 | 六个可测试数据原语 + Atlas D1 集成蓝图 | 7 | S2–S4 |
| 6 生产实践 · 大规模数据运营与交付 | 可观测与 SLO、事故响应、回填与灾备、成本容量、标注运营、治理审计、发布交接、跨团队协作 | 8 | S4–S6 |
| 7 高级进阶 · 领域与规模的数据设计 | 多语言、代码与领域、多模态、后训练与 RL、人工数据平台、数据墙、mid-training | 7 | S5–S6 |
| 8 专家专题 · 深水区 | MinHash/LSH 取证、质量分类器 Goodhart、污染取证、合成坍缩、删除与溯源、标注质量统计 | 6 | S5–S6 |
| 9 研究前沿 · 正在变化的问题 | 前沿地图与四组前沿、证据等级、开放问题与观察信号 | 5 | RF1–RF10 |
| 10 面试与综合挑战 | 六类 36 题表达、推导估算、场景排障、系统设计、六个综合挑战与成长路线 | 7 | 全能力 |

**学习证据**：每页 2–4 条 `outcomes`；每页 Reflection + Exercise + FurtherReading + Warning 或 Compare；六个综合挑战（DC1–DC6）给出情境、交付物、验收标准、反模式与作品集评分表；面试页与 `/careers/data-engineer/interview/` 的 36 题一一对应。

## 3. 全书内容概览

- **第 1 篇 入门（5 页）**：岗位交付与数据契约八字段；八步工作流与证据文化；E1–E6 演进与 T1–T4 并行路线；四个约束、五条不变量与可证伪假设；阅读地图、四条路线与 Atlas D0–D6。
- **第 2 篇 基础（9 页）**：标准误、Wilson 区间、bootstrap、分层抽样与捕获—再捕获；熵、交叉熵、bpb 与口径账本；Unicode/NFKC 与 BPE 直觉；存储层次、Parquet/Arrow/JSONL 与吞吐手算；schema 与 manifest；分布式执行与 DAG；模型如何从数据学习；数据实验与统计功效；人工评估与标注一致性基础。
- **第 3 篇 核心理论（8 页）**：数据价值的边际收益；质量过滤选择偏差与 Goodhart；去重与污染的理论边界；混合律、选择与课程；合成坍缩与验证式合成；版权、许可、PII 与删除；分词器与多语言公平；数据供给经济学与数据墙。
- **第 4 篇 关键技术（27 页）**：来源地图与获取协议；许可矩阵与版权；PII 检测与脱敏；溯源与血统；网页抽取、PDF 保真、Unicode 规范化、语言识别、多模态管线；精确/近邻/语义去重；规则/分类器/LLM 质量过滤；毒性、安全与 PII 过滤；污染检测与去污染；质量度量与数据卡；DoReMi/RegMix/DSIR 落地；课程与退火数据；合成数据管线；数据消融与收益评估；分词器与统计口径；打包与文档边界；预训练/后训练数据 schema；SFT/偏好/RL 数据生产；分布式处理、幂等回填、存储版本血统、数据服务与训练协作。
- **第 5 篇 工程实现（7 页）**：抽取规范化、MinHash 去重与质量过滤、分词分片打包、配比消融实验台、污染审计、manifest 与血统、Atlas D1 集成蓝图。
- **第 6 篇 生产实践（8 页）**：可观测与 SLI/SLO；坏数据事故响应；回填与灾备演练；单位 token 成本与容量；标注运营与供应商；治理合规与审计留存；数据集发布与交接；跨团队协作与决策记录。
- **第 7 篇 高级进阶（7 页）**：50+ 语言数据与公平；代码/数学/法律/医疗数据；多模态配方与合成监督；后训练与 RL 数据平台；人工数据平台；数据墙与重复训练；mid-training、退火与长上下文数据。
- **第 8 篇 专家专题（6 页）**：MinHash/LSH 参数推导与取证；质量分类器偏差与自强化；污染取证时间线；合成数据坍缩的方差递推；删除传播与溯源；κ、抽样功效与多数投票误差。
- **第 9 篇 研究前沿（5 页）**：2026 前沿地图与 L1–L5 证据分级；数据墙/混合律/自动配比；模型化筛选与验证式合成；多语言、多模态与人类数据平台；RL 环境、溯源监管与评测完整性。
- **第 10 篇 面试与综合挑战（7 页）**：面试地图与评分维度；F01–F06 与 P01–P06；D01–D06 公式手算；S01–S06 与 FU01–FU06；SD01–SD06；DC1–DC6 六个综合挑战；L1–L4 成长与作品集。

## 4. 内容质量与一致性

- **证据可追溯**：全书外部链接的 112 个唯一来源 URL 全部对齐 `src/data/knowledge/sources.json` 的规范 URL（另有 2 个 `example-news.org` 仅出现在代码示例块内）；2024–2026 预印本、技术报告与工程材料均在正文或延伸阅读标注“预印本/作者报告”，法规陈述注明截至 2026-12 且不构成法律意见。
- **渐进式披露**：主线页面自足；细粒度的定义、推导与机制通过 `Term`（90 处）、`Disclosure`（34 处）、`AtomRef` 与 `topic:`/`unit:` 链接到唯一归属原子页；共 1 张自制流程图（`data-pipeline-atlas.svg`）与 15 个 Mermaid 图。
- **术语一致**：数据契约、数据卡、manifest、血统、溯源、保留率、有效 token、MinHash/LSH、Jaccard、语义去重、质量分类器、LLM-as-a-Judge、污染/去污染、PII、许可矩阵、同意、删除传播、配比、课程、退火、mid-training、数据混合律、代理实验、消融、合成数据、模型崩溃、验证式合成、分词器、fertility、打包/文档边界掩码、SFT/偏好/rubric/RLVR/rollout、黄金集、κ、抽样审计、单位 token 成本、SLI/SLO 等术语全书统一。
- **与相邻指南的分工**：本书讲数据资产如何被生产、验证与治理；预训练指南讲训练配方与运行。配比、去污染、分词、打包等共享主题从数据工程师视角重新讲解并链接到预训练指南/原子库，不复制其训练配方正文。
- **排版克制**：每页 1,232–2,598 汉字（平均 2,130），以 Insight 开头，3–7 个二级小节，至少一个例子/代码/公式/图/表，一处 Warning 或 Compare；无重复段落、无占位文本。

## 5. 四视角审校记录与修复

| 视角 | 检查重点 | 发现与修复 |
| --- | --- | --- |
| 初学者 | 先修、术语、路线、可读性 | 第 1 篇先建立“数据契约卡—漏斗恒等式—角色边界”再进入数学；`how-to-read-this-book` 给出 10 篇依赖图、四条背景路线与 Atlas D0–D6 对照；第 2 篇补齐 Wilson 区间、bpb、Unicode、schema 等先修；每页练习可独立完成；补齐 D5/D6 在发布、删除与前沿页的案例引用，使贯穿案例闭环。 |
| 资深工程师 | 公式、代码、数字、边界 | 修复 D05 配对设计误用非配对因子 2（9 对 → 5 对，并改写不配对的 9 对/臂）；D04 明确 `G*` 为收支平衡点而非最优点；`build-dedup-and-quality` 签名内存 10.2 GB → 102.4 GB（约 95 GiB）；`distributed-data-processing` 倾斜倍率 300 → 30 与对应 400 分钟；`data-limited-scaling` 合成占比表有效数据 1.5T/2.0T → 1.6T/2.8T；`exact-and-near-dedup` 移除对 C4 的错误归因；`frontier-model-based-curation` 数学模式内 `\$` 导致的 KaTeX 解析错误改为纯文本成本口径；修正 `how-to-read-this-book` 的 `<AtomRef>` 仅为反引号文本、没有真实组件的问题。 |
| 领域专家 | 事实、来源、前沿、岗位边界 | 核对 112 个外部 URL 全部落入 `sources.json`；许可、隐私与治理页明确“工程视角、非法律意见”，EU AI Act 第 53 条与 2026 修订（Regulation (EU) 2026/1744）、加州 AB 2013 均引用来源库条目；污染检测（13-gram）、MinHash/LSH、合成坍缩方差递推、κ/功效/合成比例等公式复算通过；标注合成、多模态与 RL 数据页区分经典方法、行业主流与预印本证据。 |
| 技术编辑 | 结构、重复、表达、完整性 | 89 页全部通过长度、组件与字词检查；修复 `human-data-platform` 中 `<Example>` 与正文同行导致的 MDX 构建失败；将 9 个雷同的“四个常见错误”Warning 标题按页主题改写；补上阅读地图的 Figure、`how-to-read-this-book` 的真实 AtomRef/Term；统一 `updated` 日期与书籍日期为 2026-12-30；确认无残留占位、无 `$`/TeX 原文、无断链、无重复段落。 |

## 6. 验收证据（最终）

| 命令 / 检查 | 结果 |
| --- | --- |
| `node scripts/guide-report.mjs --role data-engineer --strict --write` | 通过：10 篇 / 23 章 / 89 页；189,547 汉字（平均 2,130；约 706 分钟）；41/41 能力；46/46 主题；36/36 面试题；10/10 前沿；结构问题 0、提示 0 |
| `npm run guide:check`（`node --test tests/guides.test.mjs`） | 13/13 通过：五本书 manifest/原子与章节结构、Data Engineer 89 页与必需组件、组件原语、构建页结构、`catalog.json` 索引、`/careers/` 重定向 |
| `npm run check` | 0 errors、0 warnings（346 files，49 hints） |
| `npm run build` | 成功：2,019 个 HTML 页面；Pagefind 索引 2,019 个文件；sitemap 正常 |
| `npm test` | 163/163 通过（含全站内部链接/锚点、搜索、渲染、职业指南与知识图谱回归） |
| `CHROMIUM_PATH=/root/.cache/ms-playwright/chromium-1148/chrome-linux/chrome npm run test:browser` | `browser checks passed`：桌面与 320px 窄屏；数据指南 89 页目录/进度、Insight、术语浮层、Figure、Mermaid、KaTeX、代码复制、阅读位置、收藏/继续阅读与 axe 0 violations |
| 87 端口部署 | 备份 `output/lan/previous-1798613816` 后同步 `dist/` 至 `output/lan/public/`；`/guides/data-engineer/` 200 且含“10 篇 · 23 章 · 89 页”；89/89 页面 HTTP 200；其余四本指南首页均 200；`catalog.json` 含 `guide.data-engineer`（`pages: 89`）与 89 条页面条目；未知路径 404 |
| 机器报告 | `output/guide-report-data.json`；覆盖清单 `docs/careers/data-engineer/guide-coverage.md`；进度 `docs/careers/data-engineer/guide-progress.md` |

## 7. 真实剩余缺口与边界

1. **外部独立专家盲审缺失**：四视角审校为内部审校加自动检查，不等价于数据平台/预训练/法务专家对能力权重、面试答案与合规表述的逐条盲审；建议上线前邀请 2–3 名资深数据工程师与隐私/合规专家复核。
2. **岗位样本与地域偏差**：能力模型来自 27 条美国头部模型厂商与 AI 数据公司的 A 级岗位原文，未覆盖中国/欧洲传统行业、中小企业、外包与公共部门；不用于推算行业平均门槛或薪酬。
3. **前沿证据时效**：2025–2026 的合成数据、自动配比、模型化筛选、RL 环境与溯源研究多为预印本或作者报告，书中已标证据等级与观察信号；建议按季度复核 `src/data/careers/data-frontier.json`。
4. **工程实现为教学骨架**：第 5 篇源码是带接口与测试的最小实现，不依赖付费 API，也不是完整可下载仓库；真实规模运行仍需读者按 DC1–DC6 自行搭建集群与存储环境。
5. **法规与合规表述**：EU AI Act 第 53 条、2026 修订与加州 AB 2013 的说明为截至 2026-12 的工程整理，不构成法律意见；法条与模板可能继续修订。
6. **浏览器验收范围**：仅 Chromium 桌面与 320px 视口；未做 Firefox/Safari 实机与真实屏幕阅读器测试。
7. **其余 11 个岗位**仍为「本书正在编写」参考版落地页，可复用同一 Guide 内容模型与 `guide-report --role` 门禁继续建设。

## 8. 维护规则

1. 修改任何页面后运行 `npm run guide:lint:data`、`node scripts/guide-report.mjs --role data-engineer --strict` 与 `npm run guide:check`；新增/删除页面同步 `books.json`、`tests/guides.test.mjs`（89 页断言）与 `tests/browser.mjs`（目录/进度/文章检查），并重跑全量测试与浏览器验收。
2. 每季度按 `src/data/careers/data-frontier.json` 的观察信号复核第 9 篇与第 8 篇相关页面；新增外部引用必须来自 `src/data/knowledge/sources.json`（或先补来源并校验），不把预印本写成定论，不编造数字与案例；所有教学数字标注“教学示意”。
3. 保持“一页一问题、先结论后机制、必有边界与练习”的写作约束；新增内容优先放在唯一归属页，其他页面链接而不复制；与预训练/后训练/对齐指南共享概念时明确边界。
4. 页面 `slug` 发布后不改名；确需改名时同步 manifest、测试与重定向，并检查旧链接。
5. 法规类内容更新时同步核对官方文本与来源库条目（包括 2026 修订），继续保留“不构成法律意见”的声明；面试验证题与综合挑战的参考答案不宣称为企业标准答案。

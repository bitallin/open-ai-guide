# 「LLM 应用与知识增强」领域理论体系建设 · 最终报告

- 提交日期：2026-12-25
- 范围：`apps` 领域（3 方向 / 26 主题 / 110 知识单元 / 140 内容页面）
- 状态：**已完成四级验收、独立复核消项与全站构建测试**

## 1. 建设成果概览

| 层级 | 数量 | 说明 |
| --- | ---: | --- |
| 领域页 | 1 | `src/content/handbook/apps.md`；六维与领域导航 |
| 方向页 | 3 | `app.prompt`、`app.rag`、`app.product`；九阶段主线、先修、路径、前沿 |
| 主题页 | 26 | 覆盖全部方向；含知识树、路线、成果、前沿、阅读顺序与 SVG 图 |
| 知识单元页 | 110 | 调研新增 5 单元（多模态提示、GEPA、磁盘 ANN、检索增强微调、可观测性） |
| 合计内容页 | 140 | 非空白字符 1,666,503；汉字约 791,928 |
| 知识要点 | 531 | 每个单元 4–5 条，全部在正文实质覆盖 |
| 来源条目 | 1,287（全站） | 新增/修正 2024–2026 论文、官方文档与标准；每单元至少 1 条 2024+ 来源并标注证据类型 |
| 六维字段 | 3 主线 / 52+ outcomes / 26 主题前沿 + 方向前沿 | `storylines.json`、`paths.json`、`apps.json` 完整同步 |

页面与字数只是底线证据；本轮的核心投入在**可复算模型、严格的来源证据等级、跨单元唯一归属与边界、独立复核后的逐项修正**。

## 2. 覆盖统计

- 方向覆盖：Prompt 7 主题 / 30 单元；RAG 13 主题 / 55 单元；Product 6 主题 / 25 单元。
- 结构：140/140 页面、26/26 主题、110/110 单元，0 缺失；`theory-report --domain apps --strict` issues 0、`statusMismatch 0`；26 个主题均 `status: published`。
- 内容门禁：单元非空白字符最短 8,922、中位 11,832、最长 24,285；每单元 ≥5 公式环境、≥2 表格行、1 个 `text` 伪代码、≥2 内部链接、≥2 `source:` 链接；无占位语、H1、标题公式、表格裸竖线、未知来源或未解析内部链接。
- 审计：`apps-audit` issues 0、warnings 0、duplicates 0；`knowledge-report` 0 errors / 0 warnings、covered 220/220。

完整矩阵见 [coverage.md](coverage.md)，自动报告见 `output/apps-theory-report.json` 与 `output/apps-audit.json`。

## 3. 新增研究与知识树变化（2024–2026）

1. **新增 5 个知识单元**（105→110，不新增主题以保持每主题 3–5 单元）：
   - `app.prompt.basics.multimodal`：多模态输入提示与 token/分辨率约束；
   - `app.prompt.optimization.gepa`：反思式提示进化、Pareto 候选与 ICLR 2026 结果边界；
   - `app.rag.ann.disk`：DiskANN/SPANN 磁盘索引与内存层级；
   - `app.rag.arch.finetune`：REPLUG/RAFT 检索增强微调与参数/索引分工；
   - `app.product.delivery.observability`：trace、成本归因、事故响应与量产监控。
2. **2024–2026 前沿纳入主线**：推理模型与提示 CoT、结构化输出/约束解码、注入防御、嵌入与重排进展、Agentic RAG 与搜索策略 RL、图/多模态 RAG、混合检索争议（BM25 at Scale、Fusion Tax）、评测统计与裁判校准（Error Bars、LLM-as-a-Judge Survey、心理测量）、路由/缓存隔离审计、长期记忆（Mem0/A-MEM/AWM/LongMemEval/LoCoMo）、合规与可观测性标准。
3. **来源核验与纠错**：通过 arXiv API/HTML、OpenReview、Crossref 与会议官网核对并修正了成批会议/证据类型标注（RGB、MultiHop-RAG、BRIGHT、Fair Evaluators、Search-R1/Search-o1/DeepResearcher、RAGCache/CacheBlend/vCache/MeanCache、Auditing Prompt Caching、Prompt Cache、GraphRAG under Fire、Riddle Me This!、Memory Survey、Mem0/A-MEM/AWM、Prometheus 2、LLM-as-a-Judge Survey、Model Routing Survey、CacheProbe 等）；新增 `ragbench-2024` 与 `locomo-2024` 来源。详情见 [research-log.md](research-log.md)。
4. **内容修正**：独立复核发现的数值/公式/统计口径错误（多跳重试、p95 表、语义缓存验证器条件与容量假设、TTL 建议、非劣效边界、在线实验周期、删除耗时、保险/安全判别概率、权限示例量纲、生命周期阈值、GraphRAG under Fire 归因等）均已按复算结果改正；over-claim 与“预印本”统括表述已按证据类型收紧。

## 4. 质量证据

- **独立复核**：14 份复核报告（`docs/apps-theory/reviews/`）覆盖全部方向与主题组；复核方法为通读全文 + 手算复算 + arXiv/OpenReview/Crossref/官方文档核验 + 门禁脚本。所有报告列出的 blocker/major 均已逐项修复并在 `qa-log.md` §4 记录；典型修复包括多跳重试数值、p95 正态近似、语义缓存验证条件、TTL 建议、非劣效检验方向、删除耗时、GraphRAG under Fire 机制归因与来源会议/年份批量修正；安全-交付组修正了分层复核成本（0.788→2.03 美元/单，月省 59,700）、错误预算耗尽时间（3→7.2 小时）、恢复时间模型、严格覆盖率区间推理、WildGuard/Guardrails/Riddle Me This!/Scalable Extraction 的来源等级与命名。
- **自动化门禁（最终轮）**：
  - `node scripts/theory-report.mjs --domain apps --strict`：140/140、issues 0；
  - `node scripts/apps-audit.mjs --write`：issues 0、warnings 0、duplicates 0；
  - 26 个主题 `check-apps-topic`：全部 0 problems；
  - `node scripts/knowledge-report.mjs`：0 errors / 0 warnings；
  - `npm run check`：0 errors；`npm run build`：992 页成功；`npm test`：21/21 通过；`npm run test:browser`：browser checks passed；
  - `node scripts/scan-apps-render.mjs`：140 页，`bad=0 / h1Bad=0 / katexBad=0 / rawDollarBad=0 / rawTexBad=0`。
- **产物与可审计性**：`qa-log.md` 记录四级验收、修复证据与残余缺口；`coverage.md` 记录逐单元覆盖矩阵；`tasks.json` 记录六维/验收里程碑；`research-log.md` 与 `research/*.md` 记录调研来源与限制。

## 5. 真实剩余缺口

1. **检索工具限制**：WebSearch 不可用、通用搜索页反爬；依赖 arXiv/OpenReview/Crossref/会议官网/少量官方文档直连，无法进行开放式网页检索与全面灰色文献覆盖。
2. **全文访问限制**：无付费数据库访问；部分 2026 预印本/研讨会论文只核对了摘要、Comments 与元数据，未逐篇复现实验；正式出版后的页码/版本需再核。
3. **来源状态时效**：部分研讨会/预印本（CacheProbe、RAGBench、GraphRAG under Fire、R1-Searcher 等）的最终发表状态与补充实验可能更新，需定期复核 `sources.json`。
4. **文档与价格快照**：Anthropic/OpenAI API 行为、价格、缓存倍率与 TTL 按 2025–2026 文档快照（2026 年新模型倍率已有变化）；OpenAI 文档来源曾遇 403，未独立 curl 核验字段；上线前须按当年官方文档复核。
5. **理论归属待 ev 落地**：`app.product.eval` 与 `app.rag.eval` 中保留了与 `ev.eval.*` 同口径的最小推导/应用算例并标了边界；待 `ev` 领域正文落地后可进一步把理论推导集中到 ev、本领域只留应用算例。
6. **未逐项处理的 minor/nit**：少数主题页超过 6,000 字符建议值；Reflexion 成本示例显式假设每次 2,000 token 含反思生成/注入；部分说明性参数为教学假设；少量跨单元“与 ev 同口径”的理论重叠。这些不阻断验收，但已记录为后续打磨项。
7. **验收边界**：本轮未接入真实企业流量、线上回放或领域专家访谈；合规、权限与交付流程结论需结合企业法务/安全团队复核。

## 6. 产物索引

- 设计文档：[../design/15-apps-theory.md](../design/15-apps-theory.md)、[../design/10-knowledge-system.md](../design/10-knowledge-system.md)
- 执行与验收：[README.md](README.md)、[PLAN.md](PLAN.md)、[qa-log.md](qa-log.md)、[coverage.md](coverage.md)、[tasks.json](tasks.json)
- 调研：[research-log.md](research-log.md)、[research/](research/)、[briefs/](briefs/)
- 复核：[reviews/](reviews/)、[review-guide.md](review-guide.md)
- 机器报告：[../../output/apps-theory-report.json](../../output/apps-theory-report.json)、[../../output/apps-audit.json](../../output/apps-audit.json)

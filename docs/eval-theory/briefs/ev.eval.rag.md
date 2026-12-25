# 写作简报 · 检索与 RAG 评估

- 主题 ID：`ev.eval.rag`
- 所属方向：`ev.eval` · 模型与 Agent 评估
- 主题页文件：`src/content/handbook/eval/eval/rag.md`
- 单元目录：`src/content/handbook/eval/eval/rag/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：ev.eval.generation
- 相关主题：app.rag.eval, app.rag.hybrid, app.rag.grounded, ev.eval.judge
- 方向调研笔记：`docs/eval-theory/research/ev.eval.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

RAG 评估需把检索质量与生成质量拆开，再观察端到端效果。检索使用 recall@k、MRR、nDCG 等排序指标并由 BEIR、MTEB 比较泛化；生成侧关注上下文相关性与忠实性，代表框架有 RAGAS、RAGChecker、ARES，同时必须处理领域噪声、多跳与引用正确性。

## 本模块知识单元（按顺序写独立文件）

### 1. 检索指标：recall@k、MRR、nDCG 与基准（`ev.eval.rag.retrieval`）
- 文件：`src/content/handbook/eval/eval/rag/retrieval.md`
- order：1
- 摘要：检索评估关注能否找回相关文档以及排序是否靠前。常用指标包括 Recall@k、Precision@k、MRR、nDCG@k 与 MAP；BEIR 用 18 个异构数据集测零样本泛化，MTEB 汇总多类嵌入任务，提醒不要只在同分布语料上调参。
- 必须覆盖的要点：
  - 检索指标：Recall@k、Precision@k、MRR、nDCG@k 与 MAP，分别刻画召回与排序质量
  - BEIR 聚合异构零样本检索数据集，检验排序模型跨域泛化而非单集刷分
  - MTEB 覆盖检索、聚类、分类、STS 与重排，用于比较文本嵌入模型
  - 报告须注明语料规模、切块策略、负样本构造以及加 reranker 后的端到端收益
  - 推理密集型检索（BRIGHT）、端到端检索质量（eRAG）与重排综述扩展了 BEIR/MTEB 之外的泛化评估
- 绑定来源 ID：beir-2021、mteb-2022、bright-2024、erag-2024、rerank-survey-2025

### 2. 忠实性与上下文相关：RAGAS 系列指标（`ev.eval.rag.faithfulness`）
- 文件：`src/content/handbook/eval/eval/rag/faithfulness.md`
- order：2
- 摘要：RAGAS 提出免人工参考的评估维度，包括 faithfulness、answer relevancy、context precision/recall 等。忠实性关注答案陈述是否由检索上下文支持，适合用 LLM 裁判近似，但受上下文截断、裁判偏差与指标定义含糊影响。
- 必须覆盖的要点：
  - RAGAS 定义 faithfulness、answer relevancy、context precision 与 context recall 等维度
  - 忠实性拆解为“答案陈述是否由检索上下文支持”，可由细粒度蕴含式裁判近似
  - 上下文相关与利用率比单纯引用数量更重要，空引用或堆砌引用会误导
  - 无参考评估省去金标准标注，但受裁判模型偏差、上下文长度与截断影响
  - RAGTruth 提供人工标注的上下文忠实性幻觉语料，RAGBench 提供可解释 RAG 基准，支持 claim 级支持度检查
- 绑定来源 ID：ragas-2023、ragchecker-2024、ragtruth-2024、ragbench-2024

### 3. 端到端效果与组件归因：ARES、RAGChecker（`ev.eval.rag.endtoend`）
- 文件：`src/content/handbook/eval/eval/rag/endtoend.md`
- order：3
- 摘要：端到端答案正确率会混合检索遗漏与生成错误，难以指导改进。ARES 用合成查询和轻量裁判降低标注成本，RAGChecker 则把答案拆成 claim 级检查并分别度量检索器与生成器，支持定位是“没检到”还是“检到没用对”。
- 必须覆盖的要点：
  - 端到端指标（答案正确率、评审胜率）混合检索与生成误差，必须分解诊断
  - ARES 用合成查询与轻量裁判对 RAG 系统做可扩展自动评估，降低人工标注成本
  - RAGChecker 提供 claim 级蕴含、上下文利用与幻觉检查，分离检索器/生成器贡献
  - 组件归因需控制相同检索上下文或相同生成器，做受控对照而非只看总分
  - RAGBench、TREC RAG、MultiHop-RAG 与 CRUD-RAG 覆盖真实查询、多跳与中文场景，端到端评估需报告查询分布与标注来源
- 绑定来源 ID：ares-2023、ragchecker-2024、ragbench-2024、trec-rag、multihop-rag-2024、crud-rag-2024

### 4. 领域、多跳、噪声与生产监控（`ev.eval.rag.domain`）
- 文件：`src/content/handbook/eval/eval/rag/domain.md`
- order：4
- 摘要：真实 RAG 面临动态事实、领域术语、多跳比较和无答案场景。CRAG 覆盖金融、体育、音乐等域并加入动态事实与答案不可得题；生产环境还需监控弃答、引用打开率、索引更新、延迟与投毒风险，评估需超越静态问答。
- 必须覆盖的要点：
  - CRAG 覆盖多个领域与动态事实，包含多跳、比较以及答案不可得的题目
  - 需测「上下文不足时能否承认不知道」，防止编造或强行回答（AbstentionBench、RAGTruth）
  - 噪声与恶意文档（过期页面、错答案、提示注入）检验鲁棒性与引用可信度
  - 真实查询与多跳/中文场景（TREC RAG、RAGBench、MultiHop-RAG、CRUD-RAG）区别于静态问答；生产监控指标归 app.rag.eval/app.rag.production
- 绑定来源 ID：crag-benchmark-2024、trec-rag、ragbench-2024、ragtruth-2024、multihop-rag-2024、crud-rag-2024、abstentionbench-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `beir-2021` · paper · 2021 · BEIR: A Heterogenous Benchmark for Zero-shot Evaluation of Information Retrieval Models — Thakur et al.；同行评议；零样本检索基准 https://arxiv.org/abs/2104.08663
- `mteb-2022` · paper · 2022 · MTEB: Massive Text Embedding Benchmark — Muennighoff et al.；同行评议；大规模文本嵌入多任务基准 https://arxiv.org/abs/2210.07316
- `ragas-2023` · paper · 2023 · Ragas: Automated Evaluation of Retrieval Augmented Generation — Es et al.；同行评议；RAGAS 无参考评估指标 https://arxiv.org/abs/2309.15217
- `bright-2024` · paper · 2025 · BRIGHT: A Realistic and Challenging Benchmark for Reasoning-Intensive Retrieval — Hongjin Su, Howard Yen, Mengzhou Xia et al.；同行评议（ICLR 2025 Spotlight；arXiv 2024）；推理密集型检索基准 https://arxiv.org/abs/2407.12883v4
- `erag-2024` · paper · 2024 · Evaluating Retrieval Quality in Retrieval-Augmented Generation — Salemi, Zamani；同行评议；端到端检索质量评估 eRAG https://arxiv.org/abs/2404.13781
- `ragtruth-2024` · paper · 2024 · RAGTruth: A Hallucination Corpus for Developing Trustworthy Retrieval-Augmented Language Models — Niu et al.；同行评议；RAG 词级幻觉标注语料 https://arxiv.org/abs/2401.00396
- `ragbench-2024` · paper · 2024 · RAGBench: Explainable Benchmark for Retrieval-Augmented Generation Systems — Friel et al.；预印本；10 万条工业领域样本与 TRACe 可解释标签（Utilization/Relevance/Adherence/Completeness） https://arxiv.org/abs/2407.11005
- `multihop-rag-2024` · paper · 2024 · MultiHop-RAG: Benchmarking Retrieval-Augmented Generation for Multi-Hop Queries — Tang, Yang；同行评议（COLM 2024）；多跳 RAG 基准 https://arxiv.org/abs/2401.15391
- `trec-rag` · project · 2024 · TREC 2024 Retrieval-Augmented Generation (RAG) Track — NIST / TREC RAG organizers；评测项目；RAG 共享任务与评估口径 https://trec-rag.github.io/
- `crud-rag-2024` · paper · 2024 · CRUD-RAG: A Comprehensive Chinese Benchmark for Retrieval-Augmented Generation of Large Language Models — Lyu et al.；同行评议；中文 RAG 基准 https://arxiv.org/abs/2401.17043
- `rerank-survey-2025` · survey · 2025 · The Evolution of Reranking Models in Information Retrieval: From Heuristic Methods to Large Language Models — Tejul Pandit, Sakshi Mahendru, Meet Raval et al.；综述；重排模型演进 https://arxiv.org/abs/2512.16236v1
- `ragchecker-2024` · paper · 2024 · RAGChecker: A Fine-grained Framework for Diagnosing Retrieval-Augmented Generation — Ru et al.；同行评议；声明级检索与生成诊断 https://arxiv.org/abs/2408.08067
- `ares-2023` · paper · 2023 · ARES: An Automated Evaluation Framework for Retrieval-Augmented Generation Systems — Saad-Falcon et al.；同行评议；带置信区间的 RAG 自动评估 https://arxiv.org/abs/2311.09476
- `crag-benchmark-2024` · paper · 2024 · CRAG -- Comprehensive RAG Benchmark — Xiao Yang et al.；同行评议；CRAG 综合 RAG 基准 https://arxiv.org/abs/2406.04744
- `abstentionbench-2025` · paper · 2025 · AbstentionBench: Reasoning LLMs Fail on Unanswerable Questions — Polina Kirichenko, Mark Ibrahim, Kamalika Chaudhuri et al.；同行评议（NeurIPS 2025）；不可回答问题上的弃答能力评测，推理模型表现弱 https://arxiv.org/abs/2506.09038v1

单元绑定来源：
- `abstentionbench-2025` · paper · 2025 · AbstentionBench: Reasoning LLMs Fail on Unanswerable Questions — Polina Kirichenko, Mark Ibrahim, Kamalika Chaudhuri et al.；同行评议（NeurIPS 2025）；不可回答问题上的弃答能力评测，推理模型表现弱 https://arxiv.org/abs/2506.09038v1
- `ares-2023` · paper · 2023 · ARES: An Automated Evaluation Framework for Retrieval-Augmented Generation Systems — Saad-Falcon et al.；同行评议；带置信区间的 RAG 自动评估 https://arxiv.org/abs/2311.09476
- `beir-2021` · paper · 2021 · BEIR: A Heterogenous Benchmark for Zero-shot Evaluation of Information Retrieval Models — Thakur et al.；同行评议；零样本检索基准 https://arxiv.org/abs/2104.08663
- `bright-2024` · paper · 2025 · BRIGHT: A Realistic and Challenging Benchmark for Reasoning-Intensive Retrieval — Hongjin Su, Howard Yen, Mengzhou Xia et al.；同行评议（ICLR 2025 Spotlight；arXiv 2024）；推理密集型检索基准 https://arxiv.org/abs/2407.12883v4
- `crag-benchmark-2024` · paper · 2024 · CRAG -- Comprehensive RAG Benchmark — Xiao Yang et al.；同行评议；CRAG 综合 RAG 基准 https://arxiv.org/abs/2406.04744
- `crud-rag-2024` · paper · 2024 · CRUD-RAG: A Comprehensive Chinese Benchmark for Retrieval-Augmented Generation of Large Language Models — Lyu et al.；同行评议；中文 RAG 基准 https://arxiv.org/abs/2401.17043
- `erag-2024` · paper · 2024 · Evaluating Retrieval Quality in Retrieval-Augmented Generation — Salemi, Zamani；同行评议；端到端检索质量评估 eRAG https://arxiv.org/abs/2404.13781
- `mteb-2022` · paper · 2022 · MTEB: Massive Text Embedding Benchmark — Muennighoff et al.；同行评议；大规模文本嵌入多任务基准 https://arxiv.org/abs/2210.07316
- `multihop-rag-2024` · paper · 2024 · MultiHop-RAG: Benchmarking Retrieval-Augmented Generation for Multi-Hop Queries — Tang, Yang；同行评议（COLM 2024）；多跳 RAG 基准 https://arxiv.org/abs/2401.15391
- `ragas-2023` · paper · 2023 · Ragas: Automated Evaluation of Retrieval Augmented Generation — Es et al.；同行评议；RAGAS 无参考评估指标 https://arxiv.org/abs/2309.15217
- `ragbench-2024` · paper · 2024 · RAGBench: Explainable Benchmark for Retrieval-Augmented Generation Systems — Friel et al.；预印本；10 万条工业领域样本与 TRACe 可解释标签（Utilization/Relevance/Adherence/Completeness） https://arxiv.org/abs/2407.11005
- `ragchecker-2024` · paper · 2024 · RAGChecker: A Fine-grained Framework for Diagnosing Retrieval-Augmented Generation — Ru et al.；同行评议；声明级检索与生成诊断 https://arxiv.org/abs/2408.08067
- `ragtruth-2024` · paper · 2024 · RAGTruth: A Hallucination Corpus for Developing Trustworthy Retrieval-Augmented Language Models — Niu et al.；同行评议；RAG 词级幻觉标注语料 https://arxiv.org/abs/2401.00396
- `rerank-survey-2025` · survey · 2025 · The Evolution of Reranking Models in Information Retrieval: From Heuristic Methods to Large Language Models — Tejul Pandit, Sakshi Mahendru, Meet Raval et al.；综述；重排模型演进 https://arxiv.org/abs/2512.16236v1
- `trec-rag` · project · 2024 · TREC 2024 Retrieval-Augmented Generation (RAG) Track — NIST / TREC RAG organizers；评测项目；RAG 共享任务与评估口径 https://trec-rag.github.io/

## 技术演进上下文

- 阶段「当前主流」：主流实践是组合式评估：静态核心基准 + 定期动态/私有测试 + 人工抽检与 LLM 裁判 + 统计置信区间，并按任务场景补充代码、RAG、Agent 与安全红队评估。报告强调版本、提示、解码、评测集与误差棒；模型发布同时附带系统卡和失败案例分析。（局限：组合评估成本高、协议不统一，裁判校准与环境版本管理仍是工程难题。）

## 岗位路径出现位置

- RAG 与搜索算法工程师（`rag-search`）：进阶 · 搜索评估科学
- AI 评估与安全工程师（`eval-safety`）：核心阶段 · 专项与领域评估

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

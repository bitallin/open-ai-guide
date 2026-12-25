# 写作简报 · 检索与 RAG 评估

- 主题 ID：`app.rag.eval`
- 所属方向：`app.rag` · 信息检索与 RAG
- 主题页文件：`src/content/handbook/apps/rag/eval.md`
- 单元目录：`src/content/handbook/apps/rag/eval/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：app.rag.arch
- 相关主题：ev.eval.rag, ev.eval.judge, app.product.eval, ev.eval.stats
- 方向调研笔记：`docs/apps-theory/research/app.rag.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

RAG 评估需同时度量检索（命中率、召回、排序）与生成（忠实度、相关性、完整性），并区分组件诊断与端到端用户价值；RAGAS、ARES 与基准集提供不同粒度的工具。

## 本模块知识单元（按顺序写独立文件）

### 1. 检索指标：hit@k、recall 与 nDCG（`app.rag.eval.retrieval`）
- 文件：`src/content/handbook/apps/rag/eval/retrieval.md`
- order：1
- 摘要：检索评估在标注相关性或答案跨度上计算命中、召回与排序质量，用于判断是检索缺失还是生成失败。
- 必须覆盖的要点：
  - hit@k 与 recall@k 衡量相关文档是否出现在前 k，MRR 关注首个命中位置
  - nDCG 考虑分级相关与位置折损，适合多相关文档排序
  - 检索标签可来自人工、答案跨度或 LLM 标注，需说明口径与噪声
  - eRAG 用下游生成收益评估检索质量，接近端到端，但计算成本更高
  - 检索评估覆盖 recall/hit/nDCG/MRR，但高召回不等于高生成收益；BRIGHT 展示推理密集型检索的失败
- 绑定来源 ID：beir-2021、erag-2024、bright-2024

### 2. 忠实度、答案相关与上下文利用（`app.rag.eval.generation`）
- 文件：`src/content/handbook/apps/rag/eval/generation.md`
- order：2
- 摘要：生成评估关注回答是否被检索证据支持、是否切题与完整；RAGAS、ARES 与 LLM 裁判把人工标准转为可计算指标。
- 必须覆盖的要点：
  - faithfulness 衡量回答陈述被上下文蕴含的比例，answer relevance 看是否回应问题
  - context precision 与 recall 评估检索内容中有用信息占比与覆盖度
  - ARES 用轻量裁判模型加少量标注与置信区间评估各维度
  - LLM 裁判有位置、长度与风格偏置，需校准并抽样人工复核
  - 生成评估分开测忠实性、答案相关性与上下文利用；RAGChecker 与 RAGTruth 支持细粒度诊断
- 绑定来源 ID：ragas-2023、ares-2023、ragchecker-2024、ragtruth-2024

### 3. 端到端评估与基准集（`app.rag.eval.e2e`）
- 文件：`src/content/handbook/apps/rag/eval/e2e.md`
- order：3
- 摘要：端到端评估在完整管线上度量答案正确性、鲁棒性与效率，基准需覆盖多跳、拒答、反事实与噪声上下文。
- 必须覆盖的要点：
  - RGB 测试噪声鲁棒、负例拒答、信息整合与反事实鲁棒
  - CRUD-RAG、MultiHop-RAG 与 RAGBench 覆盖中文、多跳与可解释标签
  - RAGChecker 用细粒度声明级指标定位检索与生成瓶颈
  - 端到端分数需与组件指标关联分析，否则难以指导改进
  - 端到端基准覆盖噪声、多跳、拒答与时效，需报告数据分布与评测器
- 绑定来源 ID：rgb-2023、crud-rag-2024、crag-benchmark-2024、multihop-rag-2024、ragbench-2024

### 4. 评测集构建与在线度量（`app.rag.eval.rubric`）
- 文件：`src/content/handbook/apps/rag/eval/rubric.md`
- order：4
- 摘要：离线评测集应来自真实查询分布与失败案例，配合在线指标、回归门禁与人工抽检形成闭环。
- 必须覆盖的要点：
  - 从日志采样真实问题，按意图、难度与语言分层，保留长尾与对抗样本
  - 标注需给证据、答案与拒答标准，计算标注者一致性
  - 在线指标包括任务成功率、引用点击、追问率与投诉，而非只看满意度
  - 把评测集版本化并接入 CI，防止提示或索引更新悄悄回退
  - 企业 RAG 失败常来自数据质量、权限与流程而非模型；离线 rubric 与在线指标需相互校准
- 绑定来源 ID：ragas-docs、trec-rag、rag-enterprises-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `ragas-2023` · paper · 2023 · Ragas: Automated Evaluation of Retrieval Augmented Generation — Es et al.；同行评议；RAGAS 无参考评估指标 https://arxiv.org/abs/2309.15217
- `ares-2023` · paper · 2023 · ARES: An Automated Evaluation Framework for Retrieval-Augmented Generation Systems — Saad-Falcon et al.；同行评议；带置信区间的 RAG 自动评估 https://arxiv.org/abs/2311.09476
- `ragchecker-2024` · paper · 2024 · RAGChecker: A Fine-grained Framework for Diagnosing Retrieval-Augmented Generation — Ru et al.；同行评议；声明级检索与生成诊断 https://arxiv.org/abs/2408.08067
- `ragtruth-2024` · paper · 2024 · RAGTruth: A Hallucination Corpus for Developing Trustworthy Retrieval-Augmented Language Models — Niu et al.；同行评议；RAG 词级幻觉标注语料 https://arxiv.org/abs/2401.00396
- `crag-benchmark-2024` · paper · 2024 · CRAG -- Comprehensive RAG Benchmark — Xiao Yang et al.；同行评议；CRAG 综合 RAG 基准 https://arxiv.org/abs/2406.04744
- `rag-enterprises-2024` · paper · 2024 · RAG Does Not Work for Enterprises — Tilmann Bruckhaus；预印本；企业 RAG 失败与流程分析 https://arxiv.org/abs/2406.04369v1

单元绑定来源：
- `ares-2023` · paper · 2023 · ARES: An Automated Evaluation Framework for Retrieval-Augmented Generation Systems — Saad-Falcon et al.；同行评议；带置信区间的 RAG 自动评估 https://arxiv.org/abs/2311.09476
- `beir-2021` · paper · 2021 · BEIR: A Heterogenous Benchmark for Zero-shot Evaluation of Information Retrieval Models — Thakur et al.；同行评议；零样本检索基准 https://arxiv.org/abs/2104.08663
- `bright-2024` · paper · 2025 · BRIGHT: A Realistic and Challenging Benchmark for Reasoning-Intensive Retrieval — Hongjin Su, Howard Yen, Mengzhou Xia et al.；同行评议（ICLR 2025 Spotlight；arXiv 2024）；推理密集型检索基准 https://arxiv.org/abs/2407.12883v4
- `crag-benchmark-2024` · paper · 2024 · CRAG -- Comprehensive RAG Benchmark — Xiao Yang et al.；同行评议；CRAG 综合 RAG 基准 https://arxiv.org/abs/2406.04744
- `crud-rag-2024` · paper · 2024 · CRUD-RAG: A Comprehensive Chinese Benchmark for Retrieval-Augmented Generation of Large Language Models — Lyu et al.；同行评议；中文 RAG 基准 https://arxiv.org/abs/2401.17043
- `erag-2024` · paper · 2024 · Evaluating Retrieval Quality in Retrieval-Augmented Generation — Salemi, Zamani；同行评议；端到端检索质量评估 eRAG https://arxiv.org/abs/2404.13781
- `multihop-rag-2024` · paper · 2024 · MultiHop-RAG: Benchmarking Retrieval-Augmented Generation for Multi-Hop Queries — Tang, Yang；同行评议（COLM 2024）；多跳 RAG 基准 https://arxiv.org/abs/2401.15391
- `rag-enterprises-2024` · paper · 2024 · RAG Does Not Work for Enterprises — Tilmann Bruckhaus；预印本；企业 RAG 失败与流程分析 https://arxiv.org/abs/2406.04369v1
- `ragas-2023` · paper · 2023 · Ragas: Automated Evaluation of Retrieval Augmented Generation — Es et al.；同行评议；RAGAS 无参考评估指标 https://arxiv.org/abs/2309.15217
- `ragas-docs` · docs · 2025 · Ragas documentation — Ragas contributors；官方文档；RAG 评估指标与测试集生成 https://docs.ragas.io/
- `ragbench-2024` · paper · 2024 · RAGBench: Explainable Benchmark for Retrieval-Augmented Generation Systems — Friel et al.；预印本；10 万条工业领域样本与 TRACe 可解释标签（Utilization/Relevance/Adherence/Completeness） https://arxiv.org/abs/2407.11005
- `ragchecker-2024` · paper · 2024 · RAGChecker: A Fine-grained Framework for Diagnosing Retrieval-Augmented Generation — Ru et al.；同行评议；声明级检索与生成诊断 https://arxiv.org/abs/2408.08067
- `ragtruth-2024` · paper · 2024 · RAGTruth: A Hallucination Corpus for Developing Trustworthy Retrieval-Augmented Language Models — Niu et al.；同行评议；RAG 词级幻觉标注语料 https://arxiv.org/abs/2401.00396
- `rgb-2023` · paper · 2024 · Benchmarking Large Language Models in Retrieval-Augmented Generation — Chen et al.；同行评议（AAAI 2024；arXiv 2023）；RGB 鲁棒性基准 https://arxiv.org/abs/2309.01431
- `trec-rag` · project · 2024 · TREC 2024 Retrieval-Augmented Generation (RAG) Track — NIST / TREC RAG organizers；评测项目；RAG 共享任务与评估口径 https://trec-rag.github.io/

## 技术演进上下文

- 阶段「当前主流」：当前主流是“版面感知解析与分块 + 混合召回 + 交叉编码器重排 + 带引用生成 + RAGAS 与端到端评测”的管线，并配套权限过滤、增量索引、缓存和审计日志。（局限：长尾查询、跨模态与多跳任务仍不稳定；权限传播、删除一致性与投毒防御成本高。）

## 岗位路径出现位置

- RAG 与搜索算法工程师（`rag-search`）：核心阶段 · 结构化、多模态与生产治理
- LLM 应用工程师（`llm-app`）：核心阶段 · RAG 与工具增强
- Agent 应用工程师（`agent-app`）：先修知识

## 写作要求

严格遵循 `docs/apps-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain apps` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

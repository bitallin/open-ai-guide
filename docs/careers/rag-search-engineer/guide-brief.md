# RAG 与搜索算法工程师岗位指南 · 统一创作简报

- 更新：2026-12-31
- 适用：`src/content/guides/rag-search-engineer/*.mdx` 全书 94 页
- 依据：`docs/careers/rag-search-engineer/guide-spec.json`、`src/data/careers/rag-*.json`、`docs/design/29-rag-search-career-guide.md`

## 1. 这本书要解决的问题

读者读完不是“知道有哪些向量库和 RAG 框架”，而是能在给定语料、查询分布、权限、质量与延迟/成本约束下：

1. 把模糊的信息需求写成可计算的相关性规范、指标与评估口径；
2. 设计从解析、分块、索引、召回、查询理解、排序/重排到证据组装与核验的完整链路；
3. 用离线评测、声明级诊断与在线实验证明检索更准、答案更有据、成本更可控；
4. 在权限、新鲜度、安全、多租户与峰值压力下把系统稳定运营；
5. 判断何时该用检索、长上下文、微调、结构化查询或 Agentic 检索，并写清收益与失效条件。

写作对象是从入门到专家的工程师。默认读者会 Python、基础线性代数与概率统计，不需要预先懂 Lucene、Faiss 或某个 RAG 框架。

## 2. 统一表达约定

- 一页只回答一个核心问题。标题是问题或判断，不是名词堆。
- 开头 `<Insight>` 给出可直接复述的结论；随后用具体场景或数字展开，再给原理、例子、边界与练习。
- 使用“问题 → 直觉 → 原理 → 例子 → 边界 → 下一步”的节奏，但不要机械套小标题。
- 简洁但不浅薄：每页 1300–2200 个汉字（硬门槛 1100，超过 2600 会警告）。每个观点尽量配数字、公式、表、图或代码。
- 拒绝空话、套话、重复、流水账和明显的 AI 写作痕迹。不要写“在当今快速发展的时代”“总而言之”“综上所述”“值得注意的是”“不仅仅是……更是……”等填充句。
- 重要术语首次出现给中文与英文原名，并用一句话解释；不要连续抛出未经解释的缩写。
- 不编造论文结论、数字或引文。引用具体事实时给出来源（原始论文、官方文档、公开技术报告）。不确定的地方写清“取决于实现/负载，需要实测”。
- 区分经典理论（如 BM25、nDCG、倒排索引）、行业主流（如混合检索、cross-encoder 重排、HNSW、引用生成）、试点/前沿（如视觉页面检索、搜索 Agent RL、生成式检索）与未解决问题。

## 3. 页面结构与组件

每页必须满足：

- frontmatter 的 `title`、`summary`、`atoms`、`outcomes` 与 `guide-spec.json` 一致；`updated: 2026-12-31`。
- 正文恰有 1 个 `<Insight>`；至少 3 个 `##` 小节；至少 1 个 `<Warning>` 或 `<Compare>`（推荐两者至少其一，多数页最好都有）。
- 末尾有 `<Reflection>`（2–3 个思考题）与 `<Exercise title="..." level="入门|中级|高级" time="...">`（可操作、可检验）。
- 末尾有 `<FurtherReading>`，列 2–4 条：优先 `topic:` / `unit:` 原子链接，加 1–2 条真实外部来源。
- 至少包含下列之一：`<Example>`、Markdown 表格、公式（`$...$`/`$$...$$`）、代码块、Mermaid 图。多数页面应同时有表格/公式与具体算例。
- 可以使用 `<Compare caption="..."><CompareSide title="...">…</CompareSide>…</Compare>`、`<Disclosure>`、`<Note>`、`<Tip>`、`<Term>`、`<AtomRef>`、`<Quote>`、`<Callout>`。
- 禁止：TODO/TBD/待补正文、Lorem ipsum、未闭合标签、正文中裸 `<`（写成 `$p<0.05$` 或 `&lt;`）、公式内中文自然语言、`/guides/rag-search-engineer/` 之外的虚构页面链接。
- 公式与代码中的符号要定义；单位（GB/GiB、ms、µs、tok/s）保持一致。

推荐骨架（可按内容调整）：

```mdx
---
title: ...
summary: ...
updated: 2026-12-31
atoms:
  - ...
outcomes:
  - ...
---

<Insight>
一句话结论。
</Insight>

## 具体场景

## 原理与公式

## 例子：算一笔账

<Warning title="常见误区">
...
</Warning>

## 边界与演进

<Reflection>
1. ...
</Reflection>

<Exercise title="..." level="中级" time="30 分钟">
...
</Exercise>

<FurtherReading>
- [原子标题](topic:...)
- [论文/文档](https://...)
</FurtherReading>
```

## 4. 贯穿案例与统一数字

**Cairn** 是虚构的企业知识与搜索平台公司，产品为 **Cairn Search**（企业搜索）与 **Cairn Answer**（带引用的 RAG 问答）。所有公司、产品、模型、租户均为教学虚构，数字用于演算，不映射真实厂商。三个典型租户：**Acme 制造**（8 万员工，型号/工单查询多，权限复杂）、**Meridian 大学**（多语言：中/英/德）、**Skyline 律所**（长合同，合规敏感）。

### 4.1 语料与查询（全书一致）

| 项 | 数值 | 说明 |
| --- | --- | --- |
| 文档数 | 1,200 万篇 | PDF / Word / HTML / Confluence / 工单 / 表格 / 扫描件 |
| 分块数 | 1.8 亿块 | 平均 320 token/块（约 58B token 文本） |
| 复杂版面/扫描件 | 8% | 需要版面和视觉检索的切片 |
| 结构化资产 | 4 万张表；200 万实体、800 万关系 | 知识图谱为试点 |
| 查询量 | 日均 500 万，峰值 180 QPS | Search + Answer 合计 |
| 查询切片 | 导航 35% / 事实 30% / 比较多跳 15% / 探索 10% / 无答案 10% | 用于分层评测与路由 |

### 4.2 SLO 与成本（全书一致）

- Cairn Search：P95 ≤ 300 ms；可用性 99.9%；零结果率 ≤ 3%（有答案查询）。
- Cairn Answer：端到端 P95 ≤ 2.5 s；其中 query 理解 ≤ 30 ms、embedding ≤ 20 ms、召回（BM25 与 HNSW 并行）≤ 80 ms、融合 ≤ 5 ms、重排（Osprey，top-50）≤ 120 ms、组装 ≤ 20 ms；检索链 P95 总预算 ≤ 600 ms；首 token P95 ≤ 800 ms。
- 权限撤销到检索侧不可见 ≤ 60 s。
- 单位成功答案成本目标 ≤ $0.012；单位查询检索+重排成本目标 ≤ $0.0015。
- 成本示例：单次 Answer 生成约 $0.004（含 2 次 LLM 调用），检索 $0.0008，重排 $0.0005，其余 $0.0003，合计约 $0.0056；成功率 0.72 时单位成功答案成本约 $0.0078。教学数字，按公开 API 量级自设。

### 4.3 模型与索引（教学设定）

| 组件 | 设定 |
| --- | --- |
| Kestrel-Embed-B | 110M 参数双塔 bi-encoder，768 维（Matryoshka 可截到 256 维），INT8 存储 |
| Kestrel-Embed-L | 335M 参数，1024 维，用于离线/高价值查询 |
| Osprey-Rerank | 110M 参数 cross-encoder，query+passage ≤ 512 token，输出相关性分数 |
| Thistle | SPLADE 风格学习型稀疏，30,510 词表，每个文档约 120 个非零项 |
| Finch | ColBERT 风格后期交互，每 token 128 维，压缩到约 32 维存储 |
| Ibis-8B | 生成模型，32K 上下文，带引用生成；Ibis-70B 用于离线复核 |
| 倒排索引 | Lucene/OpenSearch，64 分片 × 2 副本 |
| 向量索引 | HNSW 内存层（M=32, efConstruction=200, efSearch=64）+ IVF-PQ 磁盘层 |

关键存储算例（务必一致）：
- 180M 块 × 768 维 × FP32(4 B) = 552.96 GB；INT8 = 138.24 GB。
- 两副本 INT8 向量 = 276.5 GB；HNSW 图边按每点 M 个 4 B 邻接 ID 的简化口径约 $180\text{M} \times M \times 4\text{ B} = 23.0$ GB（每副本；若按 2M 存边则约 46 GB），加 ID 等约 165 GB/副本。
- PQ（768/96 子空间 × 8 bit = 96 B/向量 + 8 B ID）≈ 18.7 GB。
- 单块 320 token，top-8 证据约 2,560 token；Ibis-8B 输入预算常取 6K–8K token。

### 4.4 评测与演进锚点（全书一致）

- **Cairn-Eval**：C1 黄金集 1,200 查询、4 级相关性（3 完全 / 2 部分 / 1 相关 / 0 不相关）；C2 切片集 12 片（查询类型 × 语言 × 租户类型），每片 ≥ 100 条；C3 在线影子 5% 与 A/B 10%。**AnswerEval**：800 条声明级标注，每条答案约 6 个声明。
- 演进锚点（教学设定，跨页引用时保持方向一致）：
  - v0：BM25 + 固定 512 token 分块 + 拼接 top-4；黄金集 nDCG@10 = 0.41，Recall@50 = 0.62，忠实性 78%，检索 P95 = 180 ms。
  - v1：混合检索（BM25 + Kestrel-Embed-B）+ Osprey 重排 top-50；nDCG@10 = 0.52，Recall@100 = 0.83，检索 P95 = 420 ms。
  - v2：查询理解 + 多路改写 + RRF + planner 路由；nDCG@10 = 0.56，无答案拒答 F1 从 0.68 升到 0.79，检索 P95 = 560 ms（进入预算红线）。
  - v3：上下文增强分块 + 权限字段过滤 + 声明级评估；忠实性 86%，引用精确率 0.82，引用覆盖率 0.71。
  - v4：视觉检索（扫描件/图表）+ 表格路由；扫描件切片 Recall@50 从 0.48 到 0.74。
  - v5（试点）：Agentic 多跳；多跳切片正确率 +9 个百分点，单位成本 ×2.4，只对高价值查询开放。

### 4.5 核心公式（全书务必一致）

- BM25：$\mathrm{BM25}(q,d)=\sum_{t\in q}\mathrm{IDF}(t)\cdot\frac{f(t,d)(k_1+1)}{f(t,d)+k_1(1-b+b\cdot|d|/\mathrm{avgdl})}$，$\mathrm{IDF}(t)=\log\left(1+\frac{N-df(t)+0.5}{df(t)+0.5}\right)$，$k_1=1.2$，$b=0.75$ 为常用起点。
- RRF：$\mathrm{RRF}(d)=\sum_{r}\frac{1}{k+r_r(d)}$，$k=60$。
- nDCG@k：$\mathrm{DCG@k}=\sum_{i=1}^{k}\frac{2^{rel_i}-1}{\log_2(i+1)}$，nDCG 为 DCG/IDCG。
- Recall@k = 命中相关文档数 / 全部相关文档数；MRR = 平均首个相关结果排名的倒数。
- InfoNCE：$\mathcal{L}=-\log\frac{e^{s(q,d^+)/\tau}}{\sum_{j}e^{s(q,d_j)/\tau}}$，批内负例随批大小增长，存在假阴性。
- 级联成本：$C_{\text{total}}=N_1 c_1 + N_2 c_2 + N_3 c_3$，延迟为各段 P95 之和加排队。
- 上下文预算：$B_{\text{ctx}}=B_{\text{sys}}+B_{\text{query}}+B_{\text{evidence}}+B_{\text{output}}$。
- 成功答案概率分解：$P(\text{correct})\le P(\text{relevant retrieved})\times P(\text{used}\mid\text{retrieved})\times P(\text{grounded}\mid\text{used})$。
- 点击模型 PBM：$P(c=1\mid d,i)=\theta_i\,\gamma_{r(d)}$，$\theta_i$ 为位置倾向，$\gamma$ 为相关性。

## 5. 事实与真实来源（FurtherReading 可用）

以下 URL 均来自 `src/data/knowledge/sources.json`，可放心引用；优先引用原始论文与官方文档。

- BM25：Robertson & Zaragoza, *The Probabilistic Relevance Framework: BM25 and Beyond* — https://www.staff.city.ac.uk/~sbrp622/papers/foundations_bm25_review.pdf
- IR 教材：Manning, Raghavan & Schütze, *Introduction to Information Retrieval* — https://nlp.stanford.edu/IR-book/
- TREC：https://trec.nist.gov/ ；TREC RAG Track：https://trec-rag.github.io/
- BEIR：https://arxiv.org/abs/2104.08663 ；MTEB：https://arxiv.org/abs/2210.07316
- DPR：https://arxiv.org/abs/2004.04906 ；ColBERT：https://arxiv.org/abs/2004.12832 ；ColBERTv2：https://arxiv.org/abs/2112.01488
- SPLADE：https://arxiv.org/abs/2107.05720 ；Contriever：https://arxiv.org/abs/2112.09118 ；E5：https://arxiv.org/abs/2212.03533
- RAG：https://arxiv.org/abs/2005.11401 ；REALM：https://arxiv.org/abs/2002.08909 ；FiD：https://arxiv.org/abs/2007.01282
- HNSW：https://arxiv.org/abs/1603.09320 ；DiskANN：https://www.microsoft.com/en-us/research/publication/diskann-fast-accurate-billion-point-nearest-neighbor-search-on-a-single-node/
- FAISS 指南：https://github.com/facebookresearch/faiss/wiki ；ANN-Benchmarks：https://arxiv.org/abs/1807.05614
- RRF：https://plg.uwaterloo.ca/~gvcormac/cormacksigir09-rrf.pdf
- HyDE：https://arxiv.org/abs/2212.10496 ；Query rewriting：https://arxiv.org/abs/2305.14283
- RAGAS：https://arxiv.org/abs/2309.15217 ；ARES：https://arxiv.org/abs/2311.09476 ；RAGChecker：https://arxiv.org/abs/2408.08067 ；RAGTruth：https://arxiv.org/abs/2401.00396
- Self-RAG：https://arxiv.org/abs/2310.11511 ；CRAG：https://arxiv.org/abs/2401.15884 ；Adaptive-RAG：https://arxiv.org/abs/2403.14403
- Lost in the Middle：https://arxiv.org/abs/2307.03172 ；RAG vs Long-Context：https://arxiv.org/abs/2407.16833 ；In Defense of RAG：https://arxiv.org/abs/2409.01666 ；Context Rot：https://research.trychroma.com/context-rot
- RAPTOR：https://arxiv.org/abs/2401.18059 ；GraphRAG：https://arxiv.org/abs/2404.16130 ；LightRAG：https://arxiv.org/abs/2410.05779 ；HippoRAG：https://arxiv.org/abs/2405.14831
- ColPali：https://arxiv.org/abs/2407.01449 ；VisRAG：https://arxiv.org/abs/2410.10594 ；Late Chunking：https://arxiv.org/abs/2409.04701 ；Contextual Retrieval：https://www.anthropic.com/news/contextual-retrieval
- Dense X Retrieval：https://arxiv.org/abs/2312.06648 ；Docling：https://arxiv.org/abs/2408.09869
- Search-R1：https://arxiv.org/abs/2503.09516 ；Search-o1：https://arxiv.org/abs/2501.05366 ；IRCoT：https://arxiv.org/abs/2212.10509
- Agentic RAG survey：https://arxiv.org/abs/2501.09136 ；Rank-R1：https://arxiv.org/abs/2503.06034 ；Qwen3 Embedding：https://arxiv.org/abs/2506.05176 ；M3-Embedding：https://arxiv.org/abs/2402.03216
- ALCE（引用）：https://arxiv.org/abs/2305.14627 ；Unbiased LTR：https://arxiv.org/abs/1804.05938
- Prompt injection：https://arxiv.org/abs/2302.12173 ；PoisonedRAG：https://arxiv.org/abs/2402.07867 ；AgentPoison：https://arxiv.org/abs/2407.12784
- 2026 预印本（谨慎标注为预印本）：BM25 at Scale — https://arxiv.org/abs/2607.26497 ；The Fusion Tax — https://arxiv.org/abs/2610.30612

## 6. 术语一致表

- 检索（retrieval）、召回（recall stage）、重排（rerank）、排序（ranking/LTR）、相关性（relevance）、证据（evidence）、声明（claim）、忠实性（faithfulness）、归因（attribution）、拒答（abstention）、分块（chunking）、倒排索引（inverted index）、近似最近邻（ANN）、双塔（bi-encoder）、交叉编码器（cross-encoder）、后期交互（late interaction）、学习型稀疏（learned sparse）、混合检索（hybrid retrieval）、查询理解（query understanding）、假设文档嵌入（HyDE）、级联（cascade）、位置偏差（position bias）、倾向加权（IPS）、评测集（evaluation set）、切片（slice）、门禁（gate）、多租户（multi-tenancy）、新鲜度（freshness）、投毒（poisoning）、间接提示注入（indirect prompt injection）、声明级（claim-level）、生成式检索（generative retrieval）。

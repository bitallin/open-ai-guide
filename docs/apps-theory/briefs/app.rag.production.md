# 写作简报 · 生产化与治理

- 主题 ID：`app.rag.production`
- 所属方向：`app.rag` · 信息检索与 RAG
- 主题页文件：`src/content/handbook/apps/rag/production.md`
- 单元目录：`src/content/handbook/apps/rag/production/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：app.rag.arch, app.rag.index
- 相关主题：app.product.architecture, app.product.safety, ev.safe.attack
- 方向调研笔记：`docs/apps-theory/research/app.rag.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

生产 RAG 需要解决权限隔离、增量更新与删除传播、缓存与成本延迟、监控与审计等工程问题；治理失败可能导致数据泄露、过期答案与不可接受的尾部延迟。

## 本模块知识单元（按顺序写独立文件）

### 1. 权限、多租户与访问控制（`app.rag.production.permission`）
- 文件：`src/content/handbook/apps/rag/production/permission.md`
- order：1
- 摘要：检索必须服从用户与租户权限；权限过滤需在检索阶段生效，避免模型看到无权内容或通过回答泄露。
- 必须覆盖的要点：
  - 在块与向量层附加 ACL 与租户标签，并在查询时做强制过滤
  - 权限变更需实时传播，缓存与预生成结果同样要校验
  - 多租户可用物理隔离或命名空间隔离，按合规要求选择
  - 审计检索与引用日志，检测越权访问异常
  - 权限过滤需贯穿检索、重排、缓存与生成上下文，避免检索后截断与跨租户缓存泄露
- 绑定来源 ID：pinecone-index-docs、rag-best-practices-2024

### 2. 增量索引、更新与删除传播（`app.rag.production.lifecycle`）
- 文件：`src/content/handbook/apps/rag/production/lifecycle.md`
- order：2
- 摘要：语料持续变化，需要基于内容哈希与版本的增量解析、重嵌入与索引更新，并把删除、撤回与过期内容级联清理。
- 必须覆盖的要点：
  - 以内容哈希识别变更块，仅重算受影响解析与嵌入，降低重建成本
  - 删除文档需同步清理向量、倒排、缓存、摘要与引用元数据
  - 更新采用版本化与原子切换，避免新旧块混检索造成矛盾
  - 定期重建索引修复墓碑堆积与图、量化结构漂移
  - 增量索引、删除与回滚需传播到向量、摘要、图与缓存，并支持重载与版本化
- 绑定来源 ID：pinecone-delete-docs、llamaindex-production

### 3. 缓存、成本与延迟优化（`app.rag.production.cost`）
- 文件：`src/content/handbook/apps/rag/production/cost.md`
- order：3
- 摘要：RAG 成本由解析、嵌入、检索、重排与生成共同决定；缓存、压缩、批量与分层模型可在质量约束下压低成本与延迟。
- 必须覆盖的要点：
  - 对查询、检索结果与回答分层缓存，需设失效与权限校验
  - RAGCache 缓存检索知识的 KV 状态以复用前缀、降低重复计算
  - 按查询难度路由不同模型与检索深度，控制 p95 延迟
  - 监控 token、调用次数与索引存储的单位成本，建立预算告警
  - 缓存检索结果、KV 前缀与答案可降本，但需处理陈旧、权限、失效与提示缓存侧信道
- 绑定来源 ID：ragcache-2024、anthropic-prompt-caching、cacheblend-2024、vcache-2025

### 4. 投毒、隐私与安全治理（`app.rag.production.security`）
- 文件：`src/content/handbook/apps/rag/production/security.md`
- order：4
- 摘要：RAG 引入新的攻击面：语料投毒、检索污染、成员推断与注入内容；治理需覆盖数据供应链、访问审计与输出过滤。
- 必须覆盖的要点：
  - PoisonedRAG 展示少量恶意文档即可操纵特定问题的检索与回答
  - 语料入库需来源认证、去重、隔离与异常检测，防止投毒
  - 检索日志与回答可能泄露成员信息，需访问控制与最小化留存
  - 把 RAG 纳入 OWASP LLM Top 10 风险清单与红队流程
  - 知识库投毒、成员推断、图投毒与缓存审计构成 RAG 特有攻击面；需来源认证、去重审查与最小权限
- 绑定来源 ID：poisonedrag-2024、mia-rag-2025、graphrag-under-fire-2025、cacheprobe-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `poisonedrag-2024` · paper · 2024 · PoisonedRAG: Knowledge Corruption Attacks to Retrieval-Augmented Generation of Large Language Models — Zou et al.；同行评议；RAG 语料投毒攻击 https://arxiv.org/abs/2402.07867
- `rag-best-practices-2024` · paper · 2024 · Searching for Best Practices in Retrieval-Augmented Generation — Wang et al.；同行评议；RAG 组件消融与最佳实践 https://arxiv.org/abs/2407.01219
- `ragcache-2024` · paper · 2025 · RAGCache: Efficient Knowledge Caching for Retrieval-Augmented Generation — Jin et al.；同行评议（ACM TOCS 2025；arXiv 2024）；检索知识 KV 缓存与复用 https://arxiv.org/abs/2404.12457
- `cacheblend-2024` · paper · 2025 · CacheBlend: Fast Large Language Model Serving for RAG with Cached Knowledge Fusion — Jiayi Yao, Hanchen Li, Yuhan Liu et al.；同行评议（EuroSys 2025；arXiv 2024）；RAG 非前缀 KV 融合复用 https://arxiv.org/abs/2405.16444
- `vcache-2025` · paper · 2026 · vCache: Verified Semantic Prompt Caching — Schroeder et al.；同行评议（ICLR 2026；arXiv 2025）；带错误界与验证的语义缓存 https://arxiv.org/abs/2502.03771
- `graphrag-under-fire-2025` · paper · 2026 · GraphRAG under Fire — Jiacheng Liang, Yuhui Wang, Changjiang Li et al.；同行评议（IEEE S&P 2026；arXiv 2025）；GraphRAG 局部推理投毒与共享关系放大 https://arxiv.org/abs/2501.14050v4
- `cacheprobe-2026` · paper · 2026 · CacheProbe: Auditing Prompt Cache Isolation in Gateway APIs — Ryan Fahey；研讨会论文（SAGAI '26，与 IEEE S&P 2026 同址；arXiv 2026）；网关提示缓存隔离审计 https://arxiv.org/abs/2605.30613v1

单元绑定来源：
- `anthropic-prompt-caching` · docs · 2025 · Prompt caching — Anthropic；官方文档；前缀缓存与计费倍率 https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching
- `cacheblend-2024` · paper · 2025 · CacheBlend: Fast Large Language Model Serving for RAG with Cached Knowledge Fusion — Jiayi Yao, Hanchen Li, Yuhan Liu et al.；同行评议（EuroSys 2025；arXiv 2024）；RAG 非前缀 KV 融合复用 https://arxiv.org/abs/2405.16444
- `cacheprobe-2026` · paper · 2026 · CacheProbe: Auditing Prompt Cache Isolation in Gateway APIs — Ryan Fahey；研讨会论文（SAGAI '26，与 IEEE S&P 2026 同址；arXiv 2026）；网关提示缓存隔离审计 https://arxiv.org/abs/2605.30613v1
- `graphrag-under-fire-2025` · paper · 2026 · GraphRAG under Fire — Jiacheng Liang, Yuhui Wang, Changjiang Li et al.；同行评议（IEEE S&P 2026；arXiv 2025）；GraphRAG 局部推理投毒与共享关系放大 https://arxiv.org/abs/2501.14050v4
- `llamaindex-production` · docs · 2025 · Production RAG guide — LlamaIndex；官方文档；生产 RAG 与增量索引实践 https://docs.llamaindex.ai/en/stable/optimizing/production_rag/
- `mia-rag-2025` · paper · 2025 · Riddle Me This! Stealthy Membership Inference for Retrieval-Augmented Generation — Naseh et al.；同行评议（CCS 2025；arXiv 2025）；RAG 成员推断攻击（Interrogation Attack） https://arxiv.org/abs/2502.00306
- `pinecone-delete-docs` · docs · 2025 · Delete data from an index — Pinecone；官方文档；向量删除与按元数据过滤删除 https://docs.pinecone.io/guides/data/delete-data
- `pinecone-index-docs` · docs · 2025 · Vector indexes and indexing overview — Pinecone；官方文档；向量索引、过滤与 namespace https://docs.pinecone.io/guides/index-data/indexing-overview
- `poisonedrag-2024` · paper · 2024 · PoisonedRAG: Knowledge Corruption Attacks to Retrieval-Augmented Generation of Large Language Models — Zou et al.；同行评议；RAG 语料投毒攻击 https://arxiv.org/abs/2402.07867
- `rag-best-practices-2024` · paper · 2024 · Searching for Best Practices in Retrieval-Augmented Generation — Wang et al.；同行评议；RAG 组件消融与最佳实践 https://arxiv.org/abs/2407.01219
- `ragcache-2024` · paper · 2025 · RAGCache: Efficient Knowledge Caching for Retrieval-Augmented Generation — Jin et al.；同行评议（ACM TOCS 2025；arXiv 2024）；检索知识 KV 缓存与复用 https://arxiv.org/abs/2404.12457
- `vcache-2025` · paper · 2026 · vCache: Verified Semantic Prompt Caching — Schroeder et al.；同行评议（ICLR 2026；arXiv 2025）；带错误界与验证的语义缓存 https://arxiv.org/abs/2502.03771

## 技术演进上下文

- 阶段「当前主流」：当前主流是“版面感知解析与分块 + 混合召回 + 交叉编码器重排 + 带引用生成 + RAGAS 与端到端评测”的管线，并配套权限过滤、增量索引、缓存和审计日志。（局限：长尾查询、跨模态与多跳任务仍不稳定；权限传播、删除一致性与投毒防御成本高。）
- 阶段「前沿探索」：前沿包括 Agentic RAG 与强化学习搜索、图/多模态/长文档统一索引、声明级核验与知识冲突裁决、以及权限感知与抗投毒的生产治理；评估走向细粒度诊断和在线闭环。 2024–2026 年的 GraphRAG/LightRAG/HippoRAG 2、ColPali/VisRAG、Agentic RAG 与 RL 搜索、RAGChecker/RAGTruth 评估把检索增强推进到多模态、多跳与可验证引用；Fusion Tax 与 BM25 at Scale 同时提醒混合与稀疏基线必须条件化讨论。（局限：多步检索的错误累积与成本难控，引用忠实性和自动裁判偏置仍缺可信校准。）
- 阶段「开放问题」：该领域仍待回答：固定延迟与成本预算下混合召回与重排的收益边界；模块化 RAG 与 Agentic RAG 在多跳任务上的成功率、步数与成本差异；无人工标注时引用级忠实度评估的一致性；以及权限与删除在多索引和缓存中的传播延迟。 仍需回答：模块化与自主检索的成本-成功率边界、图/多模态索引的维护成本、提示/知识库投毒与缓存隔离的防御下限，以及删除与权限在多层索引中的传播一致性。（局限：这些问题依赖可复现基准与真实的权限、成本数据，现有评测常与线上条件脱节。）

## 岗位路径出现位置

- RAG 与搜索算法工程师（`rag-search`）：核心阶段 · 结构化、多模态与生产治理
- LLM 应用工程师（`llm-app`）：进阶 · 记忆与知识组织

## 写作要求

严格遵循 `docs/apps-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain apps` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

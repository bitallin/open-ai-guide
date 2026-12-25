# 写作简报 · 重排与学习排序

- 主题 ID：`app.rag.rerank`
- 所属方向：`app.rag` · 信息检索与 RAG
- 主题页文件：`src/content/handbook/apps/rag/rerank.md`
- 单元目录：`src/content/handbook/apps/rag/rerank/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：app.rag.hybrid
- 相关主题：app.rag.arch, ev.eval.rag
- 方向调研笔记：`docs/apps-theory/research/app.rag.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

重排器对首轮候选做精细相关性判断，交叉编码器与学习排序把查询-文档联合建模；它是弥补召回精度不足、控制生成上下文噪声的关键阶段。

## 本模块知识单元（按顺序写独立文件）

### 1. 交叉编码器与精细打分（`app.rag.rerank.cross`）
- 文件：`src/content/handbook/apps/rag/rerank/cross.md`
- order：1
- 摘要：交叉编码器把查询与文档拼接后联合编码，逐对输出相关性分数，效果强于双塔但无法离线预计算。
- 必须覆盖的要点：
  - 交叉编码器捕获词级交互与上下文依赖，适合对小候选集重排
  - 推理代价与候选数线性相关，常见做法是召回 top100 再重排 top10
  - Passage Re-ranking with BERT 与 MonoT5 展示预训练模型的重排能力
  - 重排模型需在目标领域校准，跨域分布差异会导致分数失真
  - 交叉编码器逐候选打分精度高但成本随候选数线性增长；现代重排模型支持多语言与指令，宜放在召回之后
- 绑定来源 ID：passage-bert-2019、monot5-2020、qwen3-embedding-2025、rerank-survey-2025

### 2. 学习排序：点式、配对与列表目标（`app.rag.rerank.ltr`）
- 文件：`src/content/handbook/apps/rag/rerank/ltr.md`
- order：2
- 摘要：学习排序以监督方式优化排序函数，点式、配对式与列表式目标分别建模单文档分数、成对偏好与整体列表质量。
- 必须覆盖的要点：
  - RankNet 用成对比较与概率损失学习排序，LambdaRank 引入位置折损梯度
  - LambdaMART 将梯度提升树与排序梯度结合，长期是工业基线
  - 标注成本高时可用点击、行为信号或 LLM 生成的偏好作弱监督
  - 特征工程、位置偏差校正与冷启动是学习排序落地的关键问题
  - 学习排序从特征工程/LambdaMART 演进到预训练模型与生成式重排，训练目标从点式走向列表式与生成式
- 绑定来源 ID：lambdamart-2010、passage-bert-2019、rerank-survey-2025

### 3. LLM 重排与列表式提示（`app.rag.rerank.llm`）
- 文件：`src/content/handbook/apps/rag/rerank/llm.md`
- order：3
- 摘要：LLM 重排用生成模型对候选列表做滑动窗口排序或逐对比较，利用其世界知识与指令理解，但成本与稳定性受限。
- 必须覆盖的要点：
  - RankGPT 用滑动窗口让 LLM 按相关性重排候选并逐步前移
  - 列表式比较受位置偏置与候选长度影响，需随机化与多轮聚合
  - LLM 重排延迟与费用高，适合高价值查询或小候选集
  - 需把重排理由与不确定性记录，便于调试和置信度阈值
  - LLM 重排与推理式重排（Rank-R1）提升复杂相关性判断，但延迟、成本与输出解析是瓶颈
- 绑定来源 ID：rankgpt-2023、rank-r1-2025、rerank-survey-2025

### 4. 多阶段检索与重排管线（`app.rag.rerank.pipeline`）
- 文件：`src/content/handbook/apps/rag/rerank/pipeline.md`
- order：4
- 摘要：工业检索常采用召回、粗排、精排与重排级联，逐阶段缩小候选并提高判断精度，同时控制延迟与算力。
- 必须覆盖的要点：
  - 召回追求高上限，重排追求高精度，阶段间以候选数预算衔接
  - 重排分数与生成证据选择需阈值化，低分候选不应强行送入上下文
  - 延迟预算需分解到每阶段，可用并行、蒸馏与缓存控制
  - 监控每阶段召回率与端到端命中率，定位瓶颈在召回还是排序
  - 多阶段管线需按预算分配候选数与模型，端到端召回上限由首阶段决定
- 绑定来源 ID：rag-best-practices-2024、cohere-rerank-docs、rerank-survey-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `passage-bert-2019` · paper · 2019 · Passage Re-ranking with BERT — Nogueira, Cho；预印本；BERT 交叉编码器重排 https://arxiv.org/abs/1901.04085
- `monot5-2020` · paper · 2020 · Document Ranking with a Pretrained Sequence-to-Sequence Model — Nogueira et al.；同行评议；MonoT5 序列到序列重排 https://arxiv.org/abs/2003.06713
- `lambdamart-2010` · report · 2010 · From RankNet to LambdaRank to LambdaMART: An Overview — Burges；技术报告；排序学习目标与梯度（站点对自动抓取返回 403，未做 curl 核验） https://www.microsoft.com/en-us/research/publication/from-ranknet-to-lambdarank-to-lambdamart-an-overview/
- `rerank-survey-2025` · survey · 2025 · The Evolution of Reranking Models in Information Retrieval: From Heuristic Methods to Large Language Models — Tejul Pandit, Sakshi Mahendru, Meet Raval et al.；综述；重排模型演进 https://arxiv.org/abs/2512.16236v1
- `rank-r1-2025` · paper · 2025 · Rank-R1: Enhancing Reasoning in LLM-based Document Rerankers via Reinforcement Learning — Shengyao Zhuang, Xueguang Ma, Bevan Koopman et al.；预印本；推理式重排器 https://arxiv.org/abs/2503.06034v1
- `qwen3-embedding-2025` · paper · 2025 · Qwen3 Embedding: Advancing Text Embedding and Reranking Through Foundation Models — Yanzhao Zhang, Mingxin Li, Dingkun Long et al.；预印本/技术报告；嵌入与重排模型 https://arxiv.org/abs/2506.05176v3

单元绑定来源：
- `cohere-rerank-docs` · docs · 2025 · Rerank overview — Cohere；官方文档；交叉编码器重排服务 https://docs.cohere.com/docs/rerank-overview
- `lambdamart-2010` · report · 2010 · From RankNet to LambdaRank to LambdaMART: An Overview — Burges；技术报告；排序学习目标与梯度（站点对自动抓取返回 403，未做 curl 核验） https://www.microsoft.com/en-us/research/publication/from-ranknet-to-lambdarank-to-lambdamart-an-overview/
- `monot5-2020` · paper · 2020 · Document Ranking with a Pretrained Sequence-to-Sequence Model — Nogueira et al.；同行评议；MonoT5 序列到序列重排 https://arxiv.org/abs/2003.06713
- `passage-bert-2019` · paper · 2019 · Passage Re-ranking with BERT — Nogueira, Cho；预印本；BERT 交叉编码器重排 https://arxiv.org/abs/1901.04085
- `qwen3-embedding-2025` · paper · 2025 · Qwen3 Embedding: Advancing Text Embedding and Reranking Through Foundation Models — Yanzhao Zhang, Mingxin Li, Dingkun Long et al.；预印本/技术报告；嵌入与重排模型 https://arxiv.org/abs/2506.05176v3
- `rag-best-practices-2024` · paper · 2024 · Searching for Best Practices in Retrieval-Augmented Generation — Wang et al.；同行评议；RAG 组件消融与最佳实践 https://arxiv.org/abs/2407.01219
- `rank-r1-2025` · paper · 2025 · Rank-R1: Enhancing Reasoning in LLM-based Document Rerankers via Reinforcement Learning — Shengyao Zhuang, Xueguang Ma, Bevan Koopman et al.；预印本；推理式重排器 https://arxiv.org/abs/2503.06034v1
- `rankgpt-2023` · paper · 2023 · Is ChatGPT Good at Search? Investigating Large Language Models as Re-Ranking Agents — Sun et al.；同行评议；LLM 列表式重排 https://arxiv.org/abs/2304.09542
- `rerank-survey-2025` · survey · 2025 · The Evolution of Reranking Models in Information Retrieval: From Heuristic Methods to Large Language Models — Tejul Pandit, Sakshi Mahendru, Meet Raval et al.；综述；重排模型演进 https://arxiv.org/abs/2512.16236v1

## 技术演进上下文

- 阶段「核心瓶颈」：规模化暴露检索质量和工程瓶颈：ANN 索引在召回与延迟间权衡，固定分块丢失上下文，词项与语义单路各有盲区，重排算力昂贵，多证据拼接又受位置偏置与噪声干扰。（局限：多路召回与重排叠加推高延迟和成本，检索错误向下游传播且组件级评估不足。）
- 阶段「技术突破」：混合检索与查询理解（HyDE、查询改写、RRF）提升召回；交叉编码器重排与上下文压缩筛选证据；图、树与视觉检索扩展知识形态；RAGAS、ARES 与端到端基准把评估体系化。（局限：系统复杂度与索引成本剧增，图与视觉索引维护困难，生成仍可能忽略证据或错误引用。）

## 岗位路径出现位置

- RAG 与搜索算法工程师（`rag-search`）：核心阶段 · 重排、生成与证据核验

## 写作要求

严格遵循 `docs/apps-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain apps` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

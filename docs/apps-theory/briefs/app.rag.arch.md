# 写作简报 · RAG 架构演进

- 主题 ID：`app.rag.arch`
- 所属方向：`app.rag` · 信息检索与 RAG
- 主题页文件：`src/content/handbook/apps/rag/arch.md`
- 单元目录：`src/content/handbook/apps/rag/arch/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：app.rag.dense, app.rag.index
- 相关主题：app.prompt.context, app.rag.agentic, app.rag.grounded, core.posttrain.sft
- 方向调研笔记：`docs/apps-theory/research/app.rag.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

RAG 从朴素检索-拼接-生成起步，发展为含查询改写、多路召回、重排、核验与迭代的 Advanced 与 Modular RAG，并延伸到检索增强微调与 Agentic RAG；核心问题是如何编排检索与生成的时序、粒度与反馈。

## 本模块知识单元（按顺序写独立文件）

### 1. Naive RAG：索引、检索与生成（`app.rag.arch.naive`）
- 文件：`src/content/handbook/apps/rag/arch/naive.md`
- order：1
- 摘要：朴素 RAG 由离线索引（切分、嵌入、入库）和在线检索-拼接-生成两段组成，是把外部知识注入生成模型的最简形态。
- 必须覆盖的要点：
  - RAG 原论文将预训练检索器与生成器联合微调，用于知识密集任务
  - 在线流程为查询编码、top-k 检索、拼接上下文与条件生成
  - 主要缺陷包括检索噪声、上下文冗余以及查询与语料表达失配
  - FiD 等把逐文档编码再融合，缓解长上下文拼接压力
  - Naive RAG 的分块、检索、生成三段误差会传播；单次检索无法处理多跳与需澄清查询
- 绑定来源 ID：rag-2020、fid-2020、rag-survey-2024

### 2. Advanced RAG：检索前后增强（`app.rag.arch.advanced`）
- 文件：`src/content/handbook/apps/rag/arch/advanced.md`
- order：2
- 摘要：Advanced RAG 在检索前做查询改写、路由与扩展，在检索后做重排、压缩与上下文组装，以提高证据质量。
- 必须覆盖的要点：
  - 前置阶段处理查询理解、改写、多查询与元数据过滤
  - 后置阶段使用重排、去重、压缩与顺序优化，控制噪声与位置偏置
  - 迭代检索可按证据缺口追加查询，形成多轮检索-验证循环
  - 各组件需联合评估，单点优化不一定带来端到端增益
  - 检索前改写与检索后重排/压缩提升精度，但增加延迟与组件耦合，需端到端评估
- 绑定来源 ID：rag-best-practices-2024、rag-survey-2023、rag-survey-2024

### 3. Modular RAG 与可编排模块（`app.rag.arch.modular`）
- 文件：`src/content/handbook/apps/rag/arch/modular.md`
- order：3
- 摘要：模块化 RAG 把检索、生成、路由、记忆、融合与验证拆成可复用模块，通过流程编排适应不同任务与数据形态。
- 必须覆盖的要点：
  - Gao et al. 用 Naive、Advanced、Modular 三阶段梳理 RAG 技术谱系
  - 模块包括查询变换、检索选择、融合、记忆与后处理，可组合成有向流程
  - 不同任务需选择不同模式：单跳、多跳、条件路由或迭代检索
  - 模块化带来配置与运维复杂度，需要标准化接口与评测
  - 模块化 RAG 将检索、路由、融合、记忆与生成解耦，编排灵活但引入接口与一致性成本
- 绑定来源 ID：rag-survey-2023、modular-rag-2024、rag-survey-2024

### 4. 自适应与按需检索（`app.rag.arch.adaptive`）
- 文件：`src/content/handbook/apps/rag/arch/adaptive.md`
- order：4
- 摘要：并非所有问题都需要检索；自适应 RAG 根据查询难度、置信度或模型内部状态决定是否检索、检索多少次以及检索哪个来源。
- 必须覆盖的要点：
  - Adaptive-RAG 用查询复杂度分类器选择无检索、单步或多步策略
  - Self-RAG 训练模型生成是否检索与自我批评的反思标记
  - 按需检索可节省成本并避免无关证据干扰，但增加决策错误面
  - 路由阈值与回退策略需用端到端指标联合调优
  - 自适应检索先判断是否需要检索、检索轮数与来源；路由错误会导致遗漏或多余调用
- 绑定来源 ID：adaptive-rag-2024、self-rag-2023、agentic-rag-survey-2025

### 5. 检索增强微调（REPLUG 与 RAFT）（`app.rag.arch.finetune`）
- 文件：`src/content/handbook/apps/rag/arch/finetune.md`
- order：5
- 摘要：检索增强不必只在推理时拼接上下文：REPLUG 冻结黑盒语言模型并训练检索器，RAFT 训练模型在含干扰文档的域内问答中忽略噪声并引用证据；需与纯 RAG、纯微调的收益与更新成本一起权衡。
- 必须覆盖的要点：
  - REPLUG 把语言模型视为冻结黑盒，用目标答案的似然监督训练可调检索器，并可在黑盒场景集成多检索器与多模型
  - RAFT 构造「问题 + 检索文档 + 思维链证据 + 答案」训练数据，让模型学会区分有用文档与干扰项
  - 检索增强微调改善领域格式、抗噪与引用行为，但行为/格式写入参数或检索器，事实仍依赖外部索引，更新与删除需索引治理、重训或混合 RAG
  - 与纯 RAG、纯微调对比时需控制训练数据、检索召回与推理成本，避免把检索收益误归因于微调
- 绑定来源 ID：replug-2023、raft-2024、rag-vs-finetune-2024、rag-survey-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `rag-2020` · paper · 2020 · Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks — Lewis et al.；同行评议；RAG 原始论文 https://arxiv.org/abs/2005.11401
- `rag-survey-2023` · survey · 2023 · Retrieval-Augmented Generation for Large Language Models: A Survey — Gao et al.；综述；Naive/Advanced/Modular RAG 分类 https://arxiv.org/abs/2312.10997
- `modular-rag-2024` · paper · 2024 · Modular RAG: Transforming RAG Systems into LEGO-like Reconfigurable Frameworks — Gao et al.；预印本；模块化 RAG 框架 https://arxiv.org/abs/2407.21059
- `raft-2024` · paper · 2024 · RAFT: Adapting Language Model to Domain Specific RAG — Tianjun Zhang, Shishir G. Patil, Naman Jain et al.；预印本；领域 RAG 指令微调 https://arxiv.org/abs/2403.10131v2
- `replug-2023` · paper · 2023 · REPLUG: Retrieval-Augmented Black-Box Language Models — Weijia Shi, Sewon Min, Michihiro Yasunaga et al.；预印本；黑盒检索增强微调 https://arxiv.org/abs/2301.12652v4
- `rag-vs-finetune-2024` · paper · 2024 · RAG vs Fine-tuning: Pipelines, Tradeoffs, and a Case Study on Agriculture — Angels Balaguer, Vinamra Benara, Renato Luiz de Freitas Cunha et al.；预印本；RAG 与微调取舍 https://arxiv.org/abs/2401.08406v3
- `rag-survey-2024` · survey · 2024 · A Survey on Retrieval-Augmented Text Generation for Large Language Models — Yizheng Huang, Jimmy Huang；综述；检索增强文本生成 https://arxiv.org/abs/2404.10981v2

单元绑定来源：
- `adaptive-rag-2024` · paper · 2024 · Adaptive-RAG: Learning to Adapt Retrieval-Augmented Large Language Models through Question Complexity — Jeong et al.；同行评议；按问题复杂度路由检索策略 https://arxiv.org/abs/2403.14403
- `agentic-rag-survey-2025` · survey · 2025 · Agentic Retrieval-Augmented Generation: A Survey on Agentic RAG — Singh et al.；综述；Agentic RAG 分类与设计 https://arxiv.org/abs/2501.09136
- `fid-2020` · paper · 2020 · Leveraging Passage Retrieval with Generative Models for Open Domain Question Answering — Izacard, Grave；同行评议；FiD 逐文档编码融合 https://arxiv.org/abs/2007.01282
- `modular-rag-2024` · paper · 2024 · Modular RAG: Transforming RAG Systems into LEGO-like Reconfigurable Frameworks — Gao et al.；预印本；模块化 RAG 框架 https://arxiv.org/abs/2407.21059
- `raft-2024` · paper · 2024 · RAFT: Adapting Language Model to Domain Specific RAG — Tianjun Zhang, Shishir G. Patil, Naman Jain et al.；预印本；领域 RAG 指令微调 https://arxiv.org/abs/2403.10131v2
- `rag-2020` · paper · 2020 · Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks — Lewis et al.；同行评议；RAG 原始论文 https://arxiv.org/abs/2005.11401
- `rag-best-practices-2024` · paper · 2024 · Searching for Best Practices in Retrieval-Augmented Generation — Wang et al.；同行评议；RAG 组件消融与最佳实践 https://arxiv.org/abs/2407.01219
- `rag-survey-2023` · survey · 2023 · Retrieval-Augmented Generation for Large Language Models: A Survey — Gao et al.；综述；Naive/Advanced/Modular RAG 分类 https://arxiv.org/abs/2312.10997
- `rag-survey-2024` · survey · 2024 · A Survey on Retrieval-Augmented Text Generation for Large Language Models — Yizheng Huang, Jimmy Huang；综述；检索增强文本生成 https://arxiv.org/abs/2404.10981v2
- `rag-vs-finetune-2024` · paper · 2024 · RAG vs Fine-tuning: Pipelines, Tradeoffs, and a Case Study on Agriculture — Angels Balaguer, Vinamra Benara, Renato Luiz de Freitas Cunha et al.；预印本；RAG 与微调取舍 https://arxiv.org/abs/2401.08406v3
- `replug-2023` · paper · 2023 · REPLUG: Retrieval-Augmented Black-Box Language Models — Weijia Shi, Sewon Min, Michihiro Yasunaga et al.；预印本；黑盒检索增强微调 https://arxiv.org/abs/2301.12652v4
- `self-rag-2023` · paper · 2023 · Self-RAG: Learning to Retrieve, Generate, and Critique through Self-Reflection — Asai et al.；同行评议；反思标记与自适应检索 https://arxiv.org/abs/2310.11511

## 技术演进上下文

- 阶段「早期方法」：早期 RAG 采用切分-嵌入-向量召回-拼接生成的朴素管线，辅以 BM25 与简单重排；FiD 让生成器逐文档编码，REPLUG 适配黑盒模型，证明检索能改善知识密集任务。（局限：单次检索的噪声直接进入上下文，固定分块破坏语境，无法处理多跳与需要澄清的问题。）
- 阶段「方法分化」：架构分化为模块化可编排 RAG、Agentic RAG（迭代检索、多跳规划、RL 搜索）与 GraphRAG 等结构化路线；生成侧分化出引用、核验与拒答策略，业界也争论长上下文是否会替代 RAG。（局限：自主检索增加不可控步数与成本，图结构维护复杂，长上下文在成本与位置利用上仍受限。）
- 阶段「当前主流」：当前主流是“版面感知解析与分块 + 混合召回 + 交叉编码器重排 + 带引用生成 + RAGAS 与端到端评测”的管线，并配套权限过滤、增量索引、缓存和审计日志。（局限：长尾查询、跨模态与多跳任务仍不稳定；权限传播、删除一致性与投毒防御成本高。）

## 岗位路径出现位置

- 多模态算法工程师（`multimodal`）：进阶 · 多模态检索与长文档
- RAG 与搜索算法工程师（`rag-search`）：核心阶段 · 重排、生成与证据核验
- LLM 应用工程师（`llm-app`）：核心阶段 · RAG 与工具增强
- Agent 应用工程师（`agent-app`）：先修知识

## 写作要求

严格遵循 `docs/apps-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain apps` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

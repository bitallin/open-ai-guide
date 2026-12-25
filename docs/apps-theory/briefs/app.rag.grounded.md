# 写作简报 · 证据核验、引用与幻觉

- 主题 ID：`app.rag.grounded`
- 所属方向：`app.rag` · 信息检索与 RAG
- 主题页文件：`src/content/handbook/apps/rag/grounded.md`
- 单元目录：`src/content/handbook/apps/rag/grounded/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：app.rag.arch
- 相关主题：core.posttrain.behavior, ev.eval.generation, app.rag.eval
- 方向调研笔记：`docs/apps-theory/research/app.rag.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

有检索不等于有依据：grounded generation 关注生成内容是否被证据支持、能否给出可追溯引用、在证据冲突或不足时是否拒答，并用声明分解核验降低幻觉。

## 本模块知识单元（按顺序写独立文件）

### 1. 引用生成与句级归因（`app.rag.grounded.citation`）
- 文件：`src/content/handbook/apps/rag/grounded/citation.md`
- order：1
- 摘要：引用机制把回答中的陈述绑定到检索到的文档或片段，既提升可验证性，也约束模型不得凭空添加来源。
- 必须覆盖的要点：
  - 生成时要求为每个事实句标注文档 ID 与引文片段，输出后做对齐校验
  - WebGPT 与 ALCE 展示了带引用问答的训练与自动评估范式
  - 引用可能指向不支持该陈述的片段，需检查引用与陈述的蕴含关系
  - 长文档中定位精确支撑句比给出文档标题更可核验
  - 引用评估区分引用存在、引用正确与引用支持结论；CiteGuard 等后验校验提升句级归因可信度
- 绑定来源 ID：webgpt-2021、alce-2023、citeguard-2025

### 2. 事实验证与一致性检查（`app.rag.grounded.verify`）
- 文件：`src/content/handbook/apps/rag/grounded/verify.md`
- order：2
- 摘要：验证阶段把回答拆成可核查陈述，与证据比对或重新检索，检出与来源不符、无来源或自相矛盾的内容。
- 必须覆盖的要点：
  - CoVe 先生成校验问题并独立作答，再据结果修正原始回答
  - RARR 通过检索与修订使模型输出更可归因
  - CRAG 先评估检索质量，低质时回退到网络搜索或改写查询
  - 验证可用 NLI、LLM 裁判或人工抽检，需控制校验器自身误差
  - 验证与纠错在检索错误或答案冲突时提升可靠性，但增加调用成本与误拒风险，需设定停止条件
- 绑定来源 ID：crag-2024、cove-2023、citeguard-2025、ragchecker-2024、rarr-2023

### 3. 冲突、时效与拒答（`app.rag.grounded.conflict`）
- 文件：`src/content/handbook/apps/rag/grounded/conflict.md`
- order：3
- 摘要：当检索证据彼此冲突、与模型参数知识矛盾或不足以回答时，系统需显式处理冲突并学会拒答或请求澄清。
- 必须覆盖的要点：
  - 区分知识冲突来源：文档间矛盾、文档与参数记忆矛盾、时效版本差异
  - 可按来源可信度、时间与多数一致性裁决，并向用户展示分歧
  - 证据不足时输出无法确定并说明缺少什么，避免强行补全
  - 拒答与澄清策略需权衡覆盖率与错误回答成本
  - 知识冲突需按时间、来源权威、证据一致性与用户上下文裁决；系统应记录元数据并支持拒答或并列证据
- 绑定来源 ID：knowledge-conflicts-2024、self-rag-2023、rag-survey-2024

### 4. 幻觉分解与原子事实评估（`app.rag.grounded.halluc`）
- 文件：`src/content/handbook/apps/rag/grounded/halluc.md`
- order：4
- 摘要：幻觉评估从整体打分走向分解：把长回答拆成原子事实或声明，逐条判定是否有证据支持，区分内在与外在幻觉。
- 必须覆盖的要点：
  - FActScore 把长文本拆成原子事实并计算被知识源支持的精度
  - RAGTruth 提供带词级幻觉标注的语料，区分无依据与矛盾
  - 内在幻觉指与上下文矛盾，外在幻觉指无法由输入验证
  - 分解粒度与裁判模型会影响结论，需报告一致性并抽样复核
  - RAG 幻觉可发生在检索缺失、证据误读与生成无依据三段，RAGTruth 等细粒度标注语料用于诊断
- 绑定来源 ID：factscore-2023、ragtruth-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `webgpt-2021` · paper · 2021 · WebGPT: Browser-assisted question-answering with human feedback — Nakano et al.；预印本；带引用的浏览增强问答 https://arxiv.org/abs/2112.09332
- `cove-2023` · paper · 2023 · Chain-of-Verification Reduces Hallucination in Large Language Models — Dhuliawala et al.；同行评议；规划验证问题并修正 https://arxiv.org/abs/2309.11495
- `factscore-2023` · paper · 2023 · FActScore: Fine-grained Atomic Evaluation of Factual Precision in Long Form Text Generation — Min et al.；同行评议；原子事实精度评估 https://arxiv.org/abs/2305.14251
- `citeguard-2025` · paper · 2025 · CiteGuard: Faithful Citation Attribution for LLMs via Retrieval-Augmented Validation — Yee Man Choi, Xuehang Guo, Yi R. Fung et al.；预印本；引用后验校验 https://arxiv.org/abs/2510.17853v4
- `rarr-2023` · paper · 2022 · RARR: Researching and Revising What Language Models Say, Using Language Models — Luyu Gao, Zhuyun Dai, Panupong Pasupat et al.；同行评议（ACL 2023）；逐声明检索证据与最小修订以改善归因 https://arxiv.org/abs/2210.08726v3

单元绑定来源：
- `alce-2023` · paper · 2023 · Enabling Large Language Models to Generate Text with Citations — Gao, Yen, Yu, Chen；同行评议；ALCE 引用生成与评估 https://arxiv.org/abs/2305.14627
- `citeguard-2025` · paper · 2025 · CiteGuard: Faithful Citation Attribution for LLMs via Retrieval-Augmented Validation — Yee Man Choi, Xuehang Guo, Yi R. Fung et al.；预印本；引用后验校验 https://arxiv.org/abs/2510.17853v4
- `cove-2023` · paper · 2023 · Chain-of-Verification Reduces Hallucination in Large Language Models — Dhuliawala et al.；同行评议；规划验证问题并修正 https://arxiv.org/abs/2309.11495
- `crag-2024` · paper · 2024 · Corrective Retrieval Augmented Generation — Yan et al.；预印本；检索质量评估与纠正式 RAG https://arxiv.org/abs/2401.15884
- `factscore-2023` · paper · 2023 · FActScore: Fine-grained Atomic Evaluation of Factual Precision in Long Form Text Generation — Min et al.；同行评议；原子事实精度评估 https://arxiv.org/abs/2305.14251
- `knowledge-conflicts-2024` · survey · 2024 · Knowledge Conflicts for LLMs: A Survey — Xu et al.；综述；上下文-记忆知识冲突 https://arxiv.org/abs/2403.08319
- `rag-survey-2024` · survey · 2024 · A Survey on Retrieval-Augmented Text Generation for Large Language Models — Yizheng Huang, Jimmy Huang；综述；检索增强文本生成 https://arxiv.org/abs/2404.10981v2
- `ragchecker-2024` · paper · 2024 · RAGChecker: A Fine-grained Framework for Diagnosing Retrieval-Augmented Generation — Ru et al.；同行评议；声明级检索与生成诊断 https://arxiv.org/abs/2408.08067
- `ragtruth-2024` · paper · 2024 · RAGTruth: A Hallucination Corpus for Developing Trustworthy Retrieval-Augmented Language Models — Niu et al.；同行评议；RAG 词级幻觉标注语料 https://arxiv.org/abs/2401.00396
- `rarr-2023` · paper · 2022 · RARR: Researching and Revising What Language Models Say, Using Language Models — Luyu Gao, Zhuyun Dai, Panupong Pasupat et al.；同行评议（ACL 2023）；逐声明检索证据与最小修订以改善归因 https://arxiv.org/abs/2210.08726v3
- `self-rag-2023` · paper · 2023 · Self-RAG: Learning to Retrieve, Generate, and Critique through Self-Reflection — Asai et al.；同行评议；反思标记与自适应检索 https://arxiv.org/abs/2310.11511
- `webgpt-2021` · paper · 2021 · WebGPT: Browser-assisted question-answering with human feedback — Nakano et al.；预印本；带引用的浏览增强问答 https://arxiv.org/abs/2112.09332

## 技术演进上下文

- 阶段「方法分化」：架构分化为模块化可编排 RAG、Agentic RAG（迭代检索、多跳规划、RL 搜索）与 GraphRAG 等结构化路线；生成侧分化出引用、核验与拒答策略，业界也争论长上下文是否会替代 RAG。（局限：自主检索增加不可控步数与成本，图结构维护复杂，长上下文在成本与位置利用上仍受限。）
- 阶段「当前主流」：当前主流是“版面感知解析与分块 + 混合召回 + 交叉编码器重排 + 带引用生成 + RAGAS 与端到端评测”的管线，并配套权限过滤、增量索引、缓存和审计日志。（局限：长尾查询、跨模态与多跳任务仍不稳定；权限传播、删除一致性与投毒防御成本高。）
- 阶段「开放问题」：该领域仍待回答：固定延迟与成本预算下混合召回与重排的收益边界；模块化 RAG 与 Agentic RAG 在多跳任务上的成功率、步数与成本差异；无人工标注时引用级忠实度评估的一致性；以及权限与删除在多索引和缓存中的传播延迟。 仍需回答：模块化与自主检索的成本-成功率边界、图/多模态索引的维护成本、提示/知识库投毒与缓存隔离的防御下限，以及删除与权限在多层索引中的传播一致性。（局限：这些问题依赖可复现基准与真实的权限、成本数据，现有评测常与线上条件脱节。）

## 岗位路径出现位置

- RAG 与搜索算法工程师（`rag-search`）：核心阶段 · 重排、生成与证据核验
- LLM 应用工程师（`llm-app`）：核心阶段 · RAG 与工具增强

## 写作要求

严格遵循 `docs/apps-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain apps` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

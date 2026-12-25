# 写作简报 · 多模态与长文档 RAG

- 主题 ID：`app.rag.multimodal`
- 所属方向：`app.rag` · 信息检索与 RAG
- 主题页文件：`src/content/handbook/apps/rag/multimodal.md`
- 单元目录：`src/content/handbook/apps/rag/multimodal/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：app.rag.index, core.mm.vlm
- 相关主题：app.rag.structured, app.rag.arch
- 方向调研笔记：`docs/apps-theory/research/app.rag.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

真实知识大量存在于 PDF、幻灯片、扫描件、图表与图像中；多模态 RAG 需要版面感知解析、视觉检索与长文档聚合，而不仅是纯文本分块。

## 本模块知识单元（按顺序写独立文件）

### 1. 版面、表格与图像解析（`app.rag.multimodal.parsing`）
- 文件：`src/content/handbook/apps/rag/multimodal/parsing.md`
- order：1
- 摘要：复杂文档的标题、表格、公式与图表承载关键信息，解析需保留版面与阅读顺序，或直接将页面作为图像处理。
- 必须覆盖的要点：
  - 表格需保留行列结构与表头，公式需转为可读文本或 LaTeX
  - 版面分析识别标题层级、分栏、图注与页眉页脚，避免噪声混入
  - Docling、Nougat 等工具把文档转为结构化 Markdown 或 JSON
  - 纯文本抽取会遗漏图表与空间关系，视觉文档需保留页面图像
  - 版面、表格与公式解析质量决定多模态 RAG 上限；OCR 错误会贯穿检索与生成
- 绑定来源 ID：docling-2024、nougat-2023、mmrag-survey-2025

### 2. 视觉检索与页面嵌入（`app.rag.multimodal.visual`）
- 文件：`src/content/handbook/apps/rag/multimodal/visual.md`
- order：2
- 摘要：视觉文档检索直接对页面或区域图像编码，避免 OCR 误差；ColPali、VisRAG 用视觉语言模型把版面与文本联合表示。
- 必须覆盖的要点：
  - ColPali 用 VLM 生成多向量页面表示并做后期交互检索
  - VisRAG 以页面图像为检索单元，减少 OCR 文本损失
  - 视觉嵌入需处理分辨率、页数与延迟，索引体积显著大于文本
  - 检索结果可直接作为多模态模型上下文或再转文本供生成
  - 页面图像直接嵌入（ColPali）保留版面与图表信息，避免解析损失，但存储与检索延迟更高
- 绑定来源 ID：colpali-2024、visrag-2024、mmrag-survey-2025

### 3. 长文档检索与分层聚合（`app.rag.multimodal.longdoc`）
- 文件：`src/content/handbook/apps/rag/multimodal/longdoc.md`
- order：3
- 摘要：长文档问答需在完整性与窗口限制间取舍，长上下文检索、分层摘要与多步聚合可覆盖跨章节问题。
- 必须覆盖的要点：
  - LongRAG 用较长检索单元与长上下文生成器减少检索次数
  - 分层摘要树把章节级与文档级信息组织为可检索结构
  - 跨章节问题需要多证据召回与聚合，单块相似度不够
  - 需报告长上下文下的位置偏置与证据遗漏率
  - 长文档需分层摘要、检索或两者结合；全局摘要易丢细节，局部检索难回答跨章问题
- 绑定来源 ID：longrag-2024、raptor-2024、mmrag-survey-2025

### 4. 多模态融合与生成（`app.rag.multimodal.ragpipe`）
- 文件：`src/content/handbook/apps/rag/multimodal/ragpipe.md`
- order：4
- 摘要：多模态 RAG 把文本、图像、表格证据统一组织后交给生成模型，需处理模态对齐、引用与幻觉核查。
- 必须覆盖的要点：
  - 检索证据需保留模态类型、页码与区域坐标，便于引用和展示
  - 图像内容可先转描述再融合，或直接以视觉 token 送入模型
  - 跨模态证据一致性需校验，如图表数字与文本叙述冲突
  - 生成回答应标注图像或表格来源，并支持缩略图与定位链接
  - 多模态 RAG 管线需决定何时文本化、视觉检索或混合融合，按任务类型与成本预算选择
- 绑定来源 ID：visrag-2024、colpali-2024、mmrag-survey-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `colpali-2024` · paper · 2024 · ColPali: Efficient Document Retrieval with Vision Language Models — Faysse et al.；同行评议；页面图像多向量检索 https://arxiv.org/abs/2407.01449
- `visrag-2024` · paper · 2024 · VisRAG: Vision-based Retrieval-augmented Generation on Multi-modality Documents — Yu et al.；同行评议；以页面视觉表示做检索增强 https://arxiv.org/abs/2410.10594
- `longrag-2024` · paper · 2024 · LongRAG: Enhancing Retrieval-Augmented Generation with Long-context LLMs — Jiang et al.；预印本；长检索单元与长上下文 RAG https://arxiv.org/abs/2406.15319
- `mmrag-survey-2025` · survey · 2025 · A Survey of Multimodal Retrieval-Augmented Generation — Lang Mei, Siyu Mo, Zhihan Yang et al.；综述；多模态检索增强生成 https://arxiv.org/abs/2504.08748v1

单元绑定来源：
- `colpali-2024` · paper · 2024 · ColPali: Efficient Document Retrieval with Vision Language Models — Faysse et al.；同行评议；页面图像多向量检索 https://arxiv.org/abs/2407.01449
- `docling-2024` · paper · 2024 · Docling Technical Report — Auer et al.；技术报告；文档版面解析工具 https://arxiv.org/abs/2408.09869
- `longrag-2024` · paper · 2024 · LongRAG: Enhancing Retrieval-Augmented Generation with Long-context LLMs — Jiang et al.；预印本；长检索单元与长上下文 RAG https://arxiv.org/abs/2406.15319
- `mmrag-survey-2025` · survey · 2025 · A Survey of Multimodal Retrieval-Augmented Generation — Lang Mei, Siyu Mo, Zhihan Yang et al.；综述；多模态检索增强生成 https://arxiv.org/abs/2504.08748v1
- `nougat-2023` · paper · 2023 · Nougat: Neural Optical Understanding for Academic Documents — Blecher et al.；同行评议；学术 PDF 转 Markdown https://arxiv.org/abs/2308.13418
- `raptor-2024` · paper · 2024 · RAPTOR: Recursive Abstractive Processing for Tree-Organized Retrieval — Sarthi et al.；同行评议；递归聚类摘要树检索 https://arxiv.org/abs/2401.18059
- `visrag-2024` · paper · 2024 · VisRAG: Vision-based Retrieval-augmented Generation on Multi-modality Documents — Yu et al.；同行评议；以页面视觉表示做检索增强 https://arxiv.org/abs/2410.10594

## 技术演进上下文

- 阶段「技术突破」：混合检索与查询理解（HyDE、查询改写、RRF）提升召回；交叉编码器重排与上下文压缩筛选证据；图、树与视觉检索扩展知识形态；RAGAS、ARES 与端到端基准把评估体系化。（局限：系统复杂度与索引成本剧增，图与视觉索引维护困难，生成仍可能忽略证据或错误引用。）
- 阶段「前沿探索」：前沿包括 Agentic RAG 与强化学习搜索、图/多模态/长文档统一索引、声明级核验与知识冲突裁决、以及权限感知与抗投毒的生产治理；评估走向细粒度诊断和在线闭环。 2024–2026 年的 GraphRAG/LightRAG/HippoRAG 2、ColPali/VisRAG、Agentic RAG 与 RL 搜索、RAGChecker/RAGTruth 评估把检索增强推进到多模态、多跳与可验证引用；Fusion Tax 与 BM25 at Scale 同时提醒混合与稀疏基线必须条件化讨论。（局限：多步检索的错误累积与成本难控，引用忠实性和自动裁判偏置仍缺可信校准。）

## 岗位路径出现位置

- 多模态算法工程师（`multimodal`）：进阶 · 多模态检索与长文档
- RAG 与搜索算法工程师（`rag-search`）：核心阶段 · 结构化、多模态与生产治理
- LLM 应用工程师（`llm-app`）：前沿 · 长上下文、检索与记忆的边界

## 写作要求

严格遵循 `docs/apps-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain apps` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

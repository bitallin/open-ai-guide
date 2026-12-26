---
uid: app.rag.dense
kind: topic
title: 稠密检索与表示
description: 从双塔预计算与对比学习出发，建立稠密检索的表示、训练、演进与成本视角，能比较 DPR、REALM、ColBERT 与现代嵌入模型并定位失效边界。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

信息检索长期依靠倒排索引与 BM25 做词项匹配，对同义改写、跨语言与语义查询不敏感。稠密检索用神经编码器把查询与文档映射到低维向量空间，以相似度打分：DPR 把它用于开放域问答召回，REALM 将其嵌入预训练，ColBERT 引入 token 级后期交互，2024–2025 年的 BGE-M3、Qwen3-Embedding 扩展到多语言、多粒度与指令感知。但“把文本变成向量”不是系统答案：文档向量何时可预计算、成本在编码还是扫描？批次负例为何便宜却不够、困难负例何时变成假负例？多向量与页面检索的索引和延迟代价多大？推理密集型查询为何让高 MTEB 模型骤降？本主题沿“表示 → 检索器训练 → 端到端预训练 → 后期交互 → 训练与评测”组织六个单元，把质量放回成本、延迟、更新与可评测性约束中，并由新增单元扩展到学习型稀疏/多向量的生产取舍。学完应能：

1. 推导双塔相似度、温度、离线/在线 FLOPs 与存储，判断瓶颈在编码、扫描带宽还是索引。
2. 说明 DPR 的批内/BM25 负例与 ANCE 机制，按 hit@k/top-k 段落准确率（单相关段落时与 Recall@k 同）与 EM/F1 诊断问答误差链。
3. 解释 REALM 的潜变量边缘似然、后验梯度与索引刷新成本，并比较 REALM、RAG 与推理期 RAG。
4. 推导 MaxSim、ColBERTv2 残差压缩与 ColPali 页面检索的存储/延迟权衡。
5. 推导 InfoNCE 梯度，解释负例、温度、批大小与 2024–2025 训练主线，并用 MTEB/BEIR/BRIGHT 与领域评测选型。
6. 比较 BM25、学习型稀疏（SPLADE）、多向量后期交互与单向量的索引体积/查询代价，设计逐路消融与生产选型。

## 知识树：六个单元的分工

| 顺序 | 知识单元 | 回答的问题 | 边界与不覆盖 |
| --- | --- | --- | --- |
| 1 | [双塔编码器与向量相似度](unit:app.rag.dense.biencoder) | 双塔如何预计算？相似度/温度如何影响表示？ | 存储与扫描账本、模型选型 |
| 2 | [DPR 与开放域问答检索](unit:app.rag.dense.dpr) | 如何用问答对、批内与 BM25 负例训练召回器？ | 损失、ANCE、Recall/EM 解耦、BRIGHT 缺口 |
| 3 | [REALM 与端到端检索增强预训练](unit:app.rag.dense.realm) | 检索作为潜变量如何训练？索引刷新为何昂贵？ | 边缘似然、后验梯度、RAG 对比 |
| 4 | [ColBERT 与后期交互](unit:app.rag.dense.colbert) | 多向量 MaxSim 如何折中精度与延迟？ | MaxSim、ColBERTv2、ColPali、晚分块 |
| 5 | [对比学习、负例与嵌入模型](unit:app.rag.dense.training) | InfoNCE、困难负例与嵌入训练主线如何决定泛化？ | 梯度、假负例、M3/Qwen3、MTEB/BEIR/BRIGHT |
| 6 | [学习型稀疏与多向量表示：SPLADE、ColBERT 与生产取舍](unit:app.rag.dense.sparse) | 词项扩展/后期交互如何补足精度与可解释性？生产代价多大？ | 稀疏正则与倒排、MaxSim/压缩、容量估算、选型与融合边界；不重推双塔/BM25 |

单元 1 是入口，2 依赖双塔与相似度，3 依赖 DPR 的检索器与 QA 设定，4 在 1、2 后理解为何保留 token 向量；5 的训练信号与评测横跨并校验前四者；6 在 4、5 之后把后期交互/学习型稀疏放进索引体积、查询延迟与融合税的生产账本。

<figure class="theory-figure">
<svg viewBox="0 0 720 110" role="img" aria-labelledby="dense-map-title dense-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="dense-map-title">稠密检索与表示：五个核心单元与生产扩展单元</title>
<desc id="dense-map-desc">从左到右是双塔、DPR、REALM、ColBERT 与对比学习；第五单元横跨并为前四者提供训练与评测条件，第六单元进一步比较学习型稀疏与多向量生产方案。</desc>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="4" y="24" width="132" height="60" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/><text x="14" y="48">1 双塔编码器</text><text x="14" y="66" font-size="9" fill="#586779">相似度 · 温度 · 存储</text>
<rect x="148" y="24" width="132" height="60" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/><text x="158" y="48">2 DPR</text><text x="158" y="66" font-size="9" fill="#586779">批内/BM25 负例</text>
<rect x="292" y="24" width="132" height="60" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/><text x="302" y="48">3 REALM</text><text x="302" y="66" font-size="9" fill="#586779">边缘似然 · 索引刷新</text>
<rect x="436" y="24" width="132" height="60" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/><text x="446" y="48">4 ColBERT</text><text x="446" y="66" font-size="9" fill="#586779">MaxSim · 压缩 · 页面</text>
<rect x="580" y="24" width="136" height="60" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/><text x="590" y="48">5 对比学习</text><text x="590" y="66" font-size="9" fill="#586779">InfoNCE · MTEB/BRIGHT</text>
</g>
</svg>
<figcaption>图 1：前五个核心单元从双塔与 DPR 到 REALM、ColBERT 与对比训练；第六单元把学习型稀疏/多向量放进生产索引与成本账本。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [信息检索与 RAG 演进主线](story:app.rag) 中，本主题承接 [信息检索基础](topic:app.rag.ir) 的倒排、BM25 与评估传统，回应词项匹配的语义盲区。第一波（2019–2022）：DPR（[DPR](source:dpr-2020)，同行评议，EMNLP 2020）用问答对与批内/BM25 负例训练双塔；REALM（[REALM](source:realm-2020)，同行评议，ICML 2020）把检索器嵌入预训练；ColBERT（[ColBERT](source:colbert-2020)，同行评议，SIGIR 2020）与 ColBERTv2（[ColBERTv2](source:colbertv2-2021)，同行评议，NAACL 2022）以 token 级 MaxSim 与残差压缩折中精度和体积。第二波（2020–2024）：RAG（[RAG](source:rag-2020)，同行评议，NeurIPS 2020）用预训练 DPR 检索器加条件生成器并固定文档索引；Contriever 展示无监督对比；MTEB/BEIR 显示无单一嵌入方法全面占优、BM25 仍稳健。第三波（2024–2025）：M3-Embedding（[M3-Embedding](source:m3-embedding-2024)，同行评议，ACL Findings 2024；arXiv 2024）统一稠密/稀疏/多向量与 8K 上下文；Qwen3-Embedding（[Qwen3-Embedding](source:qwen3-embedding-2025)，预印本/技术报告，arXiv 2025）以合成数据、MRL 与指令感知提供多档模型；ColPali（[ColPali](source:colpali-2024)，同行评议，ICLR 2025）把后期交互用于页面图像；BRIGHT（[BRIGHT](source:bright-2024)，预印本，2024）暴露推理检索落差。演进不是“稠密替代稀疏”，而是多表示、多训练信号与强评测并行。

## 先修、关联与岗位路线

硬先修是 [表示学习与自监督](topic:fnd.ml.representation)、[注意力机制](topic:core.arch.attention) 与 [信息检索基础](topic:app.rag.ir)。关联分工：索引/分块归 [向量索引与近似最近邻](topic:app.rag.ann)、[文档解析、分块与索引](topic:app.rag.index) 与 [上下文增强、父子块与晚分块](unit:app.rag.index.contextual)；排序/架构归 [重排与学习排序](topic:app.rag.rerank) 与 [检索增强微调（REPLUG 与 RAFT）](unit:app.rag.arch.finetune)；多模态/评测归 [多模态与长文档 RAG](topic:app.rag.multimodal) 与 [检索与 RAG 评估](topic:app.rag.eval)；查询侧关联 [混合检索与查询理解](topic:app.rag.hybrid)。

岗位上是 **RAG 与搜索算法工程师**（[RAG 与搜索算法工程师](path:rag-search)）的核心阶段（嵌入选型、召回/排序、索引与成本），**LLM 应用工程师**（[LLM 应用工程师](path:llm-app)）的核心阶段（RAG 检索与证据），**多模态算法工程师**（[多模态算法工程师](path:multimodal)）的进阶与 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）的先修。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4→5 阅读：双塔账本 → DPR 负例与误差链 → REALM 潜变量训练及让位 → ColBERT/ColBERTv2/ColPali 多向量权衡 → 对比学习、负例与 MTEB/BEIR/BRIGHT 评测闭环。**路线 B（线上诊断）**：召回不到答案 → 查存储/扫描与 ANN（[向量索引与近似最近邻](topic:app.rag.ann)）、嵌入模型领域匹配与分块（[文档解析、分块与索引](topic:app.rag.index)）、负例与查询理解（[混合检索与查询理解](topic:app.rag.hybrid)）；召回够但答错 → 查重排与生成（[重排与学习排序](topic:app.rag.rerank)、[上下文工程](topic:app.prompt.context)）；延迟高 → 分解编码、向量读取、MaxSim/重排与模型规模；知识更新后下降 → 查索引刷新与预训练成本；推理/多跳失败 → 查 BRIGHT 式缺口与 Agentic 检索（[Agentic RAG](topic:app.rag.agentic)）。**路线 C（研究复现）**：追问语料、嵌入模型/维度、负例、top-k、chunk、教师、生成器/裁判与成本口径。

可观察成果：① 能推导并手算双塔/对比损失、存储与扫描成本；② 能在 DPR/ANCE、ColBERT 与 M3/Qwen3-Embedding 之间给出有条件的表示与索引选型；③ 能对开放域 QA、域外与推理检索给出可检验诊断；④ 能把检索指标与答案/引用质量对齐，设计含多语言、长文档、困难负例与推理切片的验证集。

## 研究前沿与开放问题

前沿是四组带条件的竞争：**统一表示**——M3-Embedding（ACL Findings 2024；arXiv 2024）用自知识蒸馏统一多语言、8K 与稠密/稀疏/多向量，Qwen3-Embedding（2025，预印本/技术报告）以合成数据、MRL 与指令感知提供多档模型，其强结果依赖模型规模、数据与评测版本；**推理密集型检索**——BRIGHT（2024，预印本）的 1,384 条查询显示 MTEB 强模型显著下降，“把推理写进嵌入”还是交给重排/Agent 仍有争议（见 [重排与学习排序](topic:app.rag.rerank) 与 [Agentic RAG](topic:app.rag.agentic)）；**多向量与页面检索**——ColBERTv2 压缩与 ColPali 页面 patch 的索引体积、页面/表格粒度与压缩误差仍是工程难题；**评测与数据可信度**——MTEB 平均、BEIR 零样本、BRIGHT 推理切片与 RAG 端到端评测各有口径，合成数据、教师偏差、基准污染与数据许可尚无定论。开放问题：无需频繁重建索引的端到端检索训练；假负例识别与多正例建模；指令前缀标准化；召回提升如何转化为生成正确率与引用忠实度（见 [检索与 RAG 评估](topic:app.rag.eval)）。

## 单元阅读顺序与检查方式

1. [双塔编码器与向量相似度](unit:app.rag.dense.biencoder)：写相似度/温度公式，手算 100 万×768 存储与扫描成本，解释换文档编码器为何必须重建索引。
2. [DPR 与开放域问答检索](unit:app.rag.dense.dpr)：写批内负例损失/梯度，手算 21M 段落扫描与 top-20 阅读器成本，用 hit@k（top-k 段落准确率）/EM 诊断误差链。
3. [REALM 与端到端检索增强预训练](unit:app.rag.dense.realm)：推导边缘似然对检索器 logits 的梯度，手算含空文档示例与刷新成本，比较 REALM、RAG 与推理期 RAG。
4. [ColBERT 与后期交互](unit:app.rag.dense.colbert)：手算 MaxSim、180 token×128 维索引与压缩比，解释残差压缩、去噪监督、ColPali 与晚分块边界。
5. [对比学习、负例与嵌入模型](unit:app.rag.dense.training)：手算 InfoNCE 损失与梯度，解释温度/批大小/假负例，用 MTEB/BEIR/BRIGHT 与领域评测选型。
6. [学习型稀疏与多向量表示](unit:app.rag.dense.sparse)：手算 SPLADE 稀疏内积、ColBERT 1000 万文档存储与压缩比，设计 BM25/学习型稀疏/单向量/多向量/交叉编码器的逐路消融。

检查方式：给定语料规模、文档长度、模型参数量、维度与带宽，能否在十分钟内写出存储、编码/扫描 FLOPs、top-k 成本与数值损失？给定“离线涨、线上不涨”或“召回高、答案错”，能否按表示/负例/索引/重排/生成/评测顺序排查？完成标准是能独立复算六个单元的手算示例。

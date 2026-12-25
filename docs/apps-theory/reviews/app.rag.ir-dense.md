# app.rag.ir 与 app.rag.dense 独立复核报告

- 复核日期：2026-12-25
- 复核范围：`app.rag.ir`（主题页 + 4 个单元：`foundations`、`tfidf`、`bm25`、`eval`）与 `app.rag.dense`（主题页 + 5 个单元：`biencoder`、`dpr`、`realm`、`colbert`、`training`），共 11 个文件。以下文件路径均相对仓库根 `/data/nlp/ligen/open-ai-guide`。
- 复核方法：完整 Read 全部 11 个文件；读取 `src/data/knowledge/domains/apps.json` 中两主题的 keypoints/sources/frontier 与 `src/data/knowledge/sources.json` 全部被引来源元数据；运行 `node scripts/check-apps-topic.mjs app.rag.ir` 与 `node scripts/check-apps-topic.mjs app.rag.dense`；用 node/python 独立复算全部 BM25、TF-IDF、nDCG、MRR、MAP、Recall 手算示例、逻辑回归点积、温度 softmax、InfoNCE、REALM 边缘似然 FLOPs/内存、ColBERT 存储与 MaxSim、DPR 扫描与阅读器成本；并利用 arXiv HTML/API 与 Crossref/官方站点核对了 DPR Table 2/3、REALM 4.3、ColBERTv2 压缩、SBERT、ANCE、eRAG、BM25 at Scale、MTEB/BEIR/BRIGHT、M3-Embedding 发表信息等关键来源事实。
- 统计（`check-apps-topic` / `theory-report` 口径，去 frontmatter）：单元页 9 个，非空白字符约 96,328，汉字约 43,881；连同 2 个主题页共 11 个文件，非空白字符约 107,069，汉字约 47,646。

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| app.rag.ir | 主题页 | Pass with fixes | 主题页未提 BRIGHT/推理密集型前沿；主题 sources 中 `cmu-anlp-2025` 未引用；与 `ev.eval.rag` 同名链接标签易混淆（均 minor） |
| app.rag.ir | `app.rag.ir.foundations` | Pass | 未发现需修复问题；倒排表、短语/邻近查询、存储估算与自身算例一致 |
| app.rag.ir | `app.rag.ir.tfidf` | Pass with fixes | 对 log-TF 向量缩放括号中的“每个词频都乘 λ”表述不成立（minor）；其余手算全部正确 |
| app.rag.ir | `app.rag.ir.bm25` | Fail（含 blocker） | 二元独立模型后验几率式把出现项与缺失项因子同时相乘，公式不成立（blocker）；「上例 N=5,df=4」在本单元无对应算例（minor） |
| app.rag.ir | `app.rag.ir.eval` | Fail（含 blocker） | 示例一结尾称“二值 Recall@3 对三者可能都给 1”，但 S2 的 Recall@3=2/3（blocker）；「系统 DCG 相同」等措辞有歧义（nit） |
| app.rag.dense | 主题页 | Pass with fixes | M3-Embedding 仍标“预印本”而未同步 ACL 2024 Findings；`related` 中的 `core.mm.alignment` 未建立边界引用；缺独立参考资料区（minor）；DPR 阅读路线重复 `Recall@k` 口径 |
| app.rag.dense | `app.rag.dense.biencoder` | Pass with fixes | 正文称 M3“后有 ACL 2024 Findings 版本”，参考文献仍写“预印本”（minor，与来源元数据问题同源）；其余算例全部正确 |
| app.rag.dense | `app.rag.dense.dpr` | Fail（含 blocker） | 将 top-k 段落准确率（hit@k）等同于 Recall@k（blocker）；Table 2 的 `BM25 + DPR` 78.0 行误读为“加 BM25 负例、并非混合召回”，实为分数线性融合混合排序（major）；误区编号重复（nit）；RAG Survey 引号措辞无原文支撑（minor） |
| app.rag.dense | `app.rag.dense.realm` | Pass with fixes | RAG Survey 被说成“指出推理期 RAG 与轻量适配成为主流形态”，原文无此结论（major）；论文 8 个候选含空文档与伪代码 `k` 再并 `∅` 存在 +1 歧义（minor） |
| app.rag.dense | `app.rag.dense.colbert` | Pass | 未发现需修复问题；MaxSim、压缩比、20/36 B、ColBERTv2 64 候选/22M 教师、ColPali/晚分块边界均核验一致 |
| app.rag.dense | `app.rag.dense.training` | Fail（含 blocker） | 温度章节称 τ 越小越放大原始分数梯度，但本单元 τ=0.05/0.10/0.20 的梯度为 −0.4139/−1.6905/−2.1037，方向相反且净效应非单调（blocker）；E5/OpenAI CPT 位于 keypoint 却无来源支持（major）；复杂度 `(B+|N|)^2 d` 与伪代码不符（minor） |

## 2. 逐单元发现

### `app.rag.ir.foundations` 检索任务、倒排索引与查询模型

未发现需修复问题。实质评价：4 文档合成语料的倒排记录、词频、位置与 `df` 全部正确（D1–D4 长度 6+3+3+4=16，`N_tok=16`、`M=Σdf=16`；`quick`/`dog` 各 3 篇，`brown`/`fox`/`lazy`/`run` 各 2 篇，`jump`/`sleep` 各 1 篇）；`quick AND fox` 得 {D1,D2}、短语 `"quick fox"` 得 {D2}、`k=2` 邻近命中 D1/D2 均与位置表一致；存储估算 500,000×6 B=3.0 MB、1,000,000×4 B=4.0 MB、40,000×40 B=1.6 MB、合计 4.6/8.6 MB、比值 1.87 与扩 10 倍 86 MB 均正确。跳表指针、归并复杂度、查询处理器流程与边界划清均具体，没有空泛管理话术。

### `app.rag.ir.tfidf` 向量空间模型、TF-IDF 与相似度

- [minor] `src/content/handbook/apps/rag/ir/tfidf.md:92` — 原文在“把文档向量整体放大 $\lambda>0$（例如每个词频都乘 $\lambda$）”中把整体向量缩放举成“每个词频乘 $\lambda$”。这在基础线性 TF-IDF 下成立，但本单元主公式和手算使用对数词频 $w=(1+\log_2\mathrm{tf})\cdot\mathrm{idf}$：若把 D5 中 `quick` 的词频 3 乘 $\lambda=2$ 变成 6，权重从 $0.8322$ 变为 $(1+\log_2 6)\times0.3219\approx1.1550$，并不是 $2\times0.8322=1.6644$，整个文档向量也不会按比例放大，余弦会变化。→ 建议改成“在线性 TF-IDF 中每个词频都乘 $\lambda$”，或删除该括号、仅保留抽象向量缩放。

其余手算全部正确：5 篇文档 IDF `quick=0.3219`、`fox/brown/dog=0.7370`、`lazy/run=1.3219`、`jump/sleep=2.3219`；D5 余弦 0.7561 > D2 0.5197 > D1 0.2700 > D4 0.0752 > D3 0；D5 中 `quick` 权重 $(1+\log_2 3)\times0.3219=0.8322$、线性 TF 权重 0.9658、`df=1` 与 `df=4` 的 IDF 比 7.21 倍均复算一致；自测 2 的 $w=2.5850$、范数平方 7.6822、范数 2.7717、余弦 0.9326 正确。TF-IDF 单调性、余弦尺度不变性、词项独立反例与字段/邻近扩展机制完整，且明确说明余弦不消除长度偏差。

### `app.rag.ir.bm25` BM25 概率相关性框架

- [blocker] `src/content/handbook/apps/rag/ir/bm25.md:74-80` — 后验几率式把每个 $t\in q$ 的两个因子同时相乘：
  $$
  \prod_{t\in q}
  \frac{P(t\in d\mid R=1)}{P(t\in d\mid R=0)}
  \frac{P(t\notin d\mid R=1)}{P(t\notin d\mid R=0)} .
  $$
  这对所有词项无条件乘入“出现”和“缺失”两个比值，不等于 $\frac{P(R=1\mid d,q)}{P(R=0\mid d,q)}$；正确式应按文档中的出现指示 $x_t$ 选择因子（或对出现项与缺失项分别连乘）：
  $$
  \frac{P(R=1\mid d,q)}{P(R=0\mid d,q)}
  =\frac{P(R=1\mid q)}{P(R=0\mid q)}
  \prod_{t\in q}\left(\frac{P(t\in d\mid R=1)}{P(t\in d\mid R=0)}\right)^{x_t}
  \left(\frac{P(t\notin d\mid R=1)}{P(t\notin d\mid R=0)}\right)^{1-x_t}.
  $$
  且下一行（84-86 行）的 RSJ 权重是“出现项相对缺失项的比值取对数”后的形式，不能从当前错误连乘式直接推出。→ 请改为按 $x_t$ 的条件乘积式，并说明 \(x_t=\mathbf 1[t\in d]\) 与 RSJ 权重的关系；后面的 RSJ IDF 推导（89-95 行）与最终 BM25 公式本身正确。
- [minor] `src/content/handbook/apps/rag/ir/bm25.md:230` — “上例 $N=5,\mathrm{df}=4$ 得 $-1.0986$”在本单元没有 $N=5$ 的算例（本单元 10 文档例子的 $N=10$；$N=5$ 的 `quick(df=4)` 是第 2 单元 TF-IDF 的语料），读者会误以为遗漏了示例。→ 改为“例如取 $N=5,\mathrm{df}=4$（或第 2 单元 5 文档语料中 `quick` 的 $\mathrm{df}=4$），$\ln((5-4+0.5)/(4+0.5))=-1.0986$”；数值本身正确。

其余复算正确：10 篇文档总长 35、$\mathrm{avgdl}=3.5$、$\mathrm{idf}_{quick}=0.3677$、$\mathrm{idf}_{fox}=0.7621$；D1–D5 的 $B_d$、$K_d$、饱和系数与总分（D2=1.2000 > D5=1.1777 > D1=0.8744 > D4=0.3474）全部一致；$k_1=0.2/1.2/2.0$ 在 $\mathrm{tf}=3$ 下为 1.125/1.5714/1.800，$b=0\to1$ 的 D1/D2 饱和系数 1.0000→0.7196/1.0845，自测 2 的 0.8726 均正确。BM25F、邻近度扩展、$k_1$ 饱和有界与 IDF 负值的处理说明充分；零样本证据用 BEIR 2021、前沿用 2026 预印本且明确条件，符合证据等级要求。

### `app.rag.ir.eval` 相关性评估、TREC 与指标

- [blocker] `src/content/handbook/apps/rag/ir/eval.md:149` — 原文称“而二值 Recall@3 对三者可能都给 1（若 A、B、C 都判相关）”。按示例一 qrels A=3、B=2、C=1、D=0、E=0 二值化（A/B/C 相关）复算三个排序：S1 `[A,C,B,D,E]` 前 3 位含 A,C,B，Recall@3=3/3=1；S2 `[B,A,D,C,E]` 前 3 位为 B,A,D（D 不相关），Recall@3=2/3≈0.6667；S3 `[C,B,A,D,E]` Recall@3=1。因此 S2 不是 1，当前断言与表/条件矛盾。→ 改为“二值 Recall@3 下 S1、S3 为 1，而 S2 只有 2/3；说明仅看 nDCG 会掩盖这一差异”，或删除该句。
- [nit] `src/content/handbook/apps/rag/ir/eval.md:172` — 补充判断 X=3 后，系统排序 `[X,A,B]` 的 DCG 由测得值 5.91651 变为 $7+7\times0.63093+3\times0.5=12.91651$，等于同值的 IDCG。“系统 DCG 相同”容易被读成“DCG 不变”；建议改为“系统 DCG 也等于 12.91651（与 IDCG 相同），故 nDCG=1.0000”。
- [nit] `src/content/handbook/apps/rag/ir/eval.md:99` — “折损随位置递增，第 1 位权重 1、第 2 位约 0.631、第 3 位 0.5”把“折损量”和“位置权重”混在同一句：下列权重随位置递减。建议写成“位置折扣（1−权重）随位置增大，或位置权重随位置递减”。

其余复算正确：示例一 IDCG@5=9.39279、三系统 DCG/nDCG（9.13093→0.9721、7.84719→0.8355、6.39279→0.6806）全部一致；示例二 P@3/Recall@3/AP/MRR（S1 0.6667/0.6667/0.7556/1，S2 0.3333/0.3333/0.4778/0.3333）正确；示例三未判断 X 的 nDCG=0.6653、补判后 1.0000 与 Recall 15→20 分母例 0.80→0.60 正确；配对区间 $n=50$、$s_D=0.05/0.15$ 的 [0.0061,0.0339]/[-0.0216,0.0616] 正确；自测 2 的 nDCG@2=0.7967、自测 3 的 11,250 条/506,250 秒≈140.6 小时正确。TREC 池化流程、池偏差与 eRAG 下游效用边界清楚；eRAG 摘要所报告的 Kendall’s τ 提升与“好于传统 IR 指标”的表述相符。

### `app.rag.dense.biencoder` 双塔编码器与向量相似度

- [minor] `src/content/handbook/apps/rag/dense/biencoder.md:203` — 正文 179 行写“预印本，arXiv 2024；后有 ACL 2024 Findings 版本”，但参考资料仍写“预印本（arXiv 2024）”，与 `sources.json` 的 M3 元数据同样滞后（详见第 3、6 节 M3 来源项）。→ 与 `sources.json` 同步改为“ACM/ACL 2024 Findings（arXiv 2402.03216）”或“预印本；后发表于 ACL 2024 Findings”。

其余复算正确：SBERT 的 10,000 句找最相似句对约 49,995,000 次前向/约 65 小时与 5 秒来自 EMNLP 2019 论文（原文明确写 50 million inference computations、65 hours、约 5 秒），不是杜撰；100 万×768 FP32 为 3.072 GB（2.861 GiB）、FP16 为 1.536 GB（1.430 GiB）、1024/4096 维 FP16 为 2.048/8.192 GB、比例 1.33/5.33 正确；2PL 的 22 GFLOP/4.4 GFLOP、1.536×10^9 FLOP 扫描、0.015/0.77/1.54 ms 与 10 万查询×100 万段落的过程量正确；三维 softmax 例（τ=0.1 概率 0.9723/0.0266/0.0011、τ=0.5 为 0.5736/0.2792/0.1472）与自测 2/3 正确。M3-Embedding 100 多种语言/8,192 token/自知识蒸馏、Qwen3-Embedding 0.6B/4B/8B、1024/2560/4096 维、32K、MRL 与 MTEB 8 任务/58 数据集/112 语言、BEIR 18 数据集、BRIGHT 1,384 查询及 59.0→18.3/最多 12.2 点均与论文摘要/表格一致；边界与交叉编码器、ANN、重排的分工明确。

### `app.rag.dense.dpr` DPR 与开放域问答检索

- [blocker] `src/content/handbook/apps/rag/dense/dpr.md:48,181,219`（并影响 `src/content/handbook/apps/rag/dense.md:13,70`）— 原文定义：“top-$k$ 段落准确率或 Recall@k 是‘top-$k$ 集合中至少有一个段落包含答案’的问题占比”，把 hit@k/top-k 段落准确率与 Recall@k 等同。DPR 论文 Table 2 的表注明确写的是 top-20/top-100 passage retrieval accuracy（top-k 中包含答案的问题比例）；当一题有多个相关段落时，Recall@k 的分母应是全部相关段落数，而该指标只问是否存在至少一个命中，等于 hit@k；两者仅在每题恰有一个相关段落时数值相同。`app.rag.ir.eval`（35-45 行）与 `app.rag.eval.retrieval` 也将 hit@k 与 Recall@k 分开定义。→ 请把 DPR 处改称“top-k 段落准确率（hit@k/answer-in-top-k，属于 top-k 准确率）”，仅在单相关段落假设下说明其与 Recall@k 相等；同时统一 181、219 行及 dense 主题页 13、70 行的“Recall@20/Recall@k”措辞。
- [major] `src/content/handbook/apps/rag/dense/dpr.md:167-173` — 表 2 最后一行写“**多数据集 DPR 加 BM25 负例** 78.0 | 论文 Table 2 的 BM25 + DPR（多数据集行）；训练配方变化，并非混合召回”。这是对 DPR 论文 Table 2 的误读：论文 Section 5 明确说明 `BM25 + DPR` 是先分别取 BM25 与 DPR 的 top-2000 段落，再用 $BM25(q,p)+\lambda\,sim(q,p)$（$\lambda=1.1$）对并集重排的**混合排序**；而 DPR 主实验（包括 Table 2 的 Single/Multi DPR）本来就使用“in-batch negatives + one additional BM25 negative passage per question”的训练配置。→ 正确写法：把 78.0 标为“BM25 + 多数据集 DPR 混合分数排序”，并最好补上 Table 2 的“BM25 + 单数据集 DPR 混合排序 76.6”；删除“并非混合召回”的说法，以免与 topic/BM25 单元“稀疏与稠密常混合”的立场冲突。
- [nit] `src/content/handbook/apps/rag/dense/dpr.md:182-183` — 两条连续误区都编号为 `5.`（应分别为 5、6），影响阅读与引用定位。
- [minor] `src/content/handbook/apps/rag/dense/dpr.md:190` — “综述强调‘检索质量是生成质量的上限’”用引号呈现，但在 `rag-survey-2024` 全文检索不到该句/upper bound/ceiling 的对应表述；原文只说 retrieval quality is fundamental、directly influences relevance and accuracy（第 9.1 节）。→ 去掉引号改为准确转述，或引用原文 “quality of retrieval is fundamental to any effective RAG system” 并标明是转述。

其余复算正确：21,015,324 段落、top-20 9%–19% 绝对提升与摘要一致；NQ Table 2 的 BM25 59.1、Single DPR 78.4、Multi DPR 79.4 正确（BM25+DPR 76.6/78.0 的含义见上）；DPR 损失例 $e^{0.85}=2.3396$ 等、$Z=8.4990$、$p^+=0.2753$、损失 1.290、正例梯度 −0.7247、去掉 BM25 负例后 $Z=6.6769$、损失 1.049、梯度 −0.6496 均正确；批大小 64/4096 格、21M×768×FP16=32.28 GB、2 TB/s 读取 16.1 ms、计算 0.32 ms、阅读器 20×26.4=528 GFLOP、100 对 2.64 TFLOP 均正确；ANCE 约 100 倍加速、ICLR 2021，DPR 阅读器 top-100 中 1 正例+约 23 负例（论文 $\tilde m=24$）与正文一致。

### `app.rag.dense.realm` REALM 与端到端检索增强预训练

- [major] `src/content/handbook/apps/rag/dense/realm.md:185` — 原文说 `[RAG Survey](source:rag-survey-2024)` “把后续工作组织为检索、生成、增强与评估等模块，并指出推理期 RAG 与轻量适配成为主流形态”。实际核对 2404.10981v2：摘要与第 2.2 节把 RAG 组织为 **pre-retrieval、retrieval、post-retrieval、generation** 四阶段（另有评估章节），全文没有 “主流/mainstream” 或 “推理期 RAG 与轻量适配成为主流” 的陈述；这是本单元作者的演进判断，不应归因给该综述。→ 将前半句按四阶段准确改写，后半句改为“本单元据后续工作判断推理期 RAG 与轻量适配在生产中更常见（趋势判断，非综述结论）”，或补充直接支持“轻量适配/推理期 RAG”的 2024+ 来源（如 `app.rag.arch.finetune` 所引来源）后再引用。
- [minor] `src/content/handbook/apps/rag/dense/realm.md:53,68,111-113` — 表格定义 $k$ 为“训练时边缘化的候选数；论文取 8”，正文说“预训练用 8 个候选”，但伪代码第 3 行 `Index.Search(p_η, x, k)` 后又第 5 行 `for z in candidates ∪ {∅}`；若 $k=8$ 则实际边缘化 9 个候选。REALM 论文 4.3 节写“retrieve and marginalize over 8 candidate documents, including the null document ∅”，即 8 含空文档。→ 明确口径：要么表格/正文改为“检索 7 篇 + 空文档共 8 个候选”，要么伪代码改为 `Index.Search(..., k-1)` / 说明 `k` 为非空检索数；否则候选计数与算力估算存在 1 个候选的歧义。

其余复算正确：13M 片段、每段最多 288 wordpieces、2018-12-20 快照、20 万步/批 512/64 TPU、预训练 4%–16% 绝对提升与 ICML 2020 均与论文一致；边缘似然 $S=0.219$、$\mathcal L=1.519$、后验 $(0.8219,0.1598,0.0183)$、logits 梯度 $(+0.3719,-0.1902,-0.1817)$ 与三者之和为 0 正确；top-1 对照损失 $-\ln0.40=0.916$ 正确；19.97 GB（18.6 GiB）、$8.24\times10^{17}$ FLOP=823.7 PFLOP、8237 秒≈2.29 小时、400 次刷新≈916 小时均复算一致（注：这些是单设备等价量级，受平均 token、模型与硬件影响，正文已注明假设）；RAG 的 $k\in\{5,10\}$、固定文档编码器/索引、只微调查询编码器与 BART 也已用 RAG 论文核验。REALM 与 RAG 的对比表、空文档/平凡解/索引刷新的边界讨论充分。

### `app.rag.dense.colbert` ColBERT 与后期交互

未发现需修复问题。实质评价：MaxSim 公式与三维算例完全正确：$q_1$ 行最大 1.00、$q_2$ 行最大 1.00、$q_3$ 行最大 0.96，总分 2.96，文档/查询 token 置换不变性论证正确；100 万×180×128×FP16=46.08 GB、20 B/向量→3.60 GB、36 B/向量→6.48 GB，相对压缩 12.8×/7.1× 与单向量 1.536 GB 的 30×/2.3–4.2× 关系正确；每对 MaxSim $1.47$ MFLOP、全库 $1.47$ TFLOP、读 46.08 GB 约 23 ms、候选降到 1,000 时 1.47 GFLOP/46 MB、查询编码 7.04 GFLOP 约 0.07 ms 均正确。ColBERT 两数量级速度/四数量级 FLOPs、ColBERTv2 的 4 字节质心 ID+1/2 bit 残差=20/36 B、64 候选/22M MiniLM 教师/KL 蒸馏、索引体积降低 6–10×、ColPali 页面 patch 与晚分块“先长上下文编码再均值池化”的机制/边界均经论文与 HTML 核验；引用年份、会议与正文一致。

### `app.rag.dense.training` 对比学习、负例与嵌入模型

- [blocker] `src/content/handbook/apps/rag/dense/training.md:84,142,180` — 正文 84 行称“$\tau$ 越小……这会放大原始分数上的梯度（$1/\tau$）……$\tau$ 过大则梯度被缩小”，自测 180 行又重复“$\tau$ 小……梯度在原始分数上被放大”。这与本单元自己的公式和 142 行数值矛盾：对固定分数，$\partial\mathcal L/\partial s^+=(p^+-1)/\tau$，当 $\tau\to0$ 时 $p^+\to1$ 指数快于 $1/\tau$ 增长，梯度反而趋于 0；本单元给出的同一分数 $(0.80,0.60,0.50,0.40)$ 在 $\tau=0.05/0.10/0.20$ 时正例梯度为 $-0.4139/-1.6905/-2.1037$，即 $\tau$ 从 0.10 降到 0.05 梯度变小，而非“放大”，且整体非单调。→ 请把温度说明改为：对 **logits** 的梯度 $p^+-1,p_j^-$ 与 $\tau$ 无关；对原始相似度的梯度为 $(p_i-\delta_{i,+})/\tau$，但概率项随 $\tau$ 饱和，净效应非单调；$\tau$ 过小会使 softmax 过早饱和、正例/困难负例梯度消失（如本例 τ=0.05），$\tau$ 过大则分布过平、区分度弱；并同步改 84、142、180 行的结论，保留已正确的数值表。
- [major] `src/content/handbook/apps/rag/dense/training.md:104,152,199`（以及 15/21 行）— 本单元 keypoint 要求覆盖“Contriever、E5、OpenAI CPT 用大规模对比预训练提升零样本检索”，正文只在 104 行以无链接的“**E5 与 OpenAI CPT**”一句带过并声称其“报告零样本检索提升”，152 行表格再次列出 `E5、CPT`；但 `sources.json` 没有 E5 或 OpenAI CPT 条目，正文/参考资料也没有任何 `source:` 链接，无法回溯（Contriever 则有 `contriever-2021` 且 11/15 数字已核验）。→ 建议补充已存在/可核验来源并链接：E5（Wang et al., 2022, arXiv:2212.03533, *Text Embeddings by Weakly-Supervised Contrastive Pre-training*）与 OpenAI CPT（Neelakantan et al., 2022, arXiv:2201.10005, *Text and Code Embeddings by Contrastive Pre-Training*），或删去无法核验的“报告零样本检索提升”表述；不要仅留名称。
- [minor] `src/content/handbook/apps/rag/dense/training.md:128` — 复杂度写“编码 $O(B C_q+(B+|N|)C_d)$，相似度 $O((B+|N|)^2d)$”，但伪代码中只有 $B$ 个查询对 $B+|N|$ 个文档（|N| 若为批内总困难负例数）或 $B(1+K)$ 个文档（|N| 若为每查询负例数），相似度应为 $O(B(B+|N|)d)$（或按定义 $O(B^2d+B K d)$），不是平方 $(B+|N|)^2d$；编码项也应说明 |N| 的粒度。→ 补充 |N| 定义并把复杂度改为与伪代码对应的量级（这是高估而非低估，不改变主结论）。
- [minor] `src/content/handbook/apps/rag/dense/training.md:170,193` — 与 `biencoder.md:179,203` 同源：正文称 M3-Embedding “后有 ACL 2024 Findings 版本”，参考资料仍写“预印本（arXiv 2024）”，需与 `sources.json` 一起统一（见第 6 节 M3 项）。

其余复算正确：InfoNCE 标准例 τ=0.1 的 $Z=3587.40$、$p^+=0.83095$、损失 0.1852、正例梯度 −1.6905、负例梯度 1.1246/0.4137/0.1522 均正确；硬负例 0.60→0.75 的 $Z=4992.01$、$p^+=0.59715$、损失 0.5156、正例梯度 −4.0285、硬负例梯度 3.6219 正确；τ=0.05/0.10/0.20 的损失 0.0209/0.1852/0.5460 正确（但梯度方向如 blocker 所述）；Contriever 11/15、MTEB 8/58/112、BRIGHT 59.0→18.3/12.2、Qwen3-Embedding 0.6B/4B/8B、1024/2560/4096 维、32K、MRL、slerp、M3 RetroMAE/XLM-RoBERTa/8,192、负例分类、假负例处理与自测 2/3 数值均正确。Self-test 3 的 1024/4096 维 2.048/8.192 GB、64×64=4096 格、64 vs 4032 次编码（约 63×）正确。

## 3. 主题页发现

### `app.rag.ir` 主题页（`src/content/handbook/apps/rag/ir.md`）

- **结构完整**：模块问题与 5 条学习目标、知识树/单元分工表、技术演进主线、先修与岗位路线、学习路线 A/B/C、可观察成果、研究前沿与开放问题、单元阅读顺序与检查方式、参考资料齐全；SVG XML 合法（4 个节点、箭头顺序与正文一致，`role="img"`、`aria-labelledby` 指向 title/desc，figcaption 为纯文本），全部 4 个单元均被链接。
- [minor] `src/content/handbook/apps/rag/ir.md:78` — `apps.json` 的 `app.rag.ir.frontier` 明确包含“推理密集型检索（BRIGHT 强调推理密集型查询对检索的挑战）”与来源 `bright-2024`，但主题页“研究前沿与开放问题”只写 BM25 at Scale、BEIR、eRAG、TREC、CS276，未出现 BRIGHT/推理密集型检索；`bright-2024` 在整个 IR 主题页与 4 个单元里都没有出现（只在 dense 主题出现）。→ 建议在主题页前沿加一句“BRIGHT（2024，预印本）显示推理密集型查询对词项检索的挑战”，或确认这是 dense 主题专属并同步 `apps.json` frontier 的归属。
- [minor] `src/data/knowledge/domains/apps.json:994` — `app.rag.ir` 的 `sources` 含 `cmu-anlp-2025`，但 IR 主题页与 4 个单元均未引用（全站检索也无其他使用）；主题页反而引用了不在该主题 `sources` 中的 `ir-book`、`erag-2024`、`trec-rag`。→ 清理/补齐主题 `sources` 元数据，或将 `cmu-anlp-2025` 真正用于课程教学口径。
- [minor] `src/content/handbook/apps/rag/ir.md:62` 与 `src/content/handbook/apps/rag/ir/eval.md:185,231` — `app.rag.eval` 与 `ev.eval.rag` 在 `apps.json`/`eval.json` 中标题都为“检索与 RAG 评估”，而 `ir.md:62` 同一句里先后用同一标签链接到这两个不同主题，`ir/eval.md:185` 又用“评测理论与协议”链接 `ev.eval.rag`、231 行用“检索与 RAG 评估”链接同一目标；标签不一致且同名易误点。→ 建议用“应用域：检索与 RAG 评估”与“评测域：检索与 RAG 评估（理论/协议）”之类可区分标签，并统一 `ir/eval` 两处写法。

### `app.rag.dense` 主题页（`src/content/handbook/apps/rag/dense.md`）

- **结构完整**：模块问题/目标、五单元知识树与分工、SWOT 式技术演进、先修/岗位路线、学习路线 A/B/C、可观察成果、研究前沿与开放问题、五单元阅读顺序与检查方式齐全；SVG XML 合法、5 个节点从双塔到对比学习，figcaption 纯文本；全部 5 个单元均被链接。
- [major，与第 6 节 M3 项同源] `src/content/handbook/apps/rag/dense.md:49,65` — 主题页把 `M3-Embedding`/BGE-M3 标为“预印本，arXiv 2024”/“2024，预印本”，但论文已发表于 **Findings of the Association for Computational Linguistics: ACL 2024**（Crossref DOI `10.18653/v1/2024.findings-acl.137`；arXiv 2402.03216 的 2024 Findings 版本）；`sources.json:14353-14360` 仍标 `venue: arXiv 2024`/`note: 预印本`。→ 更新来源元数据与主题页/单元引用为“ACL 2024 Findings（arXiv 2402.03216）”，或在题目/正文中明确“预印本 arXiv 2024；后发表于 ACL 2024 Findings”。（正文 `biencoder.md:179`、`training.md:170` 已提到 ACL 版本，但同页参考资料 203/193 行仍写预印本，需同步。）
- [minor] `src/content/handbook/apps/rag/dense.md:53` — `apps.json` 的 `related` 含 `core.mm.alignment`（对比学习与跨模态对齐），但 dense 主题页与五个单元从未链接或界定该主题：主题页只在“多模态/评测”处链接 `app.rag.multimodal`，单元 colbert 将 ColPali 交给 `app.rag.multimodal.visual`。虽然正文没有越界讲 CLIP/ALIGN/SigLIP，但职责边界引用缺失。→ 在“先修、关联”或 colbert 边界补一句：“跨模态对比对齐（CLIP/ALIGN/SigLIP）的预训练目标归 `core.mm.alignment`；本单元只讲多向量/后期交互检索表示（含 ColPali 页面 patch 检索）”，并加上链接。
- [minor] `src/content/handbook/apps/rag/dense.md`（文件末尾 67-75 行）— 与 IR 主题页不同，缺少独立 `## 参考资料` 区块；9 个 `source:` 链接全部内嵌在演进/前沿中，读者无法快速集中核对。另 `apps.json:1235` 的 `app.rag.dense.frontier.sources` 含 `rank-r1-2025`，主题页 65 行只泛称“重排/Agent”，未提 Rank-R1；`rag-survey-2024` 也不在主题页引用。→ 建议补 4–5 条参考资料（含 rank-r1/rag-survey 或说明已在前沿引用），并在前沿句点名 Rank-R1（推理式重排）及与重排主题的分工。
- [minor] `src/content/handbook/apps/rag/dense.md:49` — “第一波（2019–2021）”句内列入 ColBERTv2（正文标“NAACL 2022”），时间窗与标注不一致（尽管 arXiv 首发为 2021-12）；建议把时间窗写成“2019–2022”或把 ColBERTv2 移到第二波/单独说明 arXiv 2021、NAACL 2022。
- [minor] `src/content/handbook/apps/rag/dense.md:13,70` — 同 DPR 指标 blocker：主题页学习目标与阅读路线使用“按 Recall@k 与 EM/F1 诊断问答误差链”，应改为“hit@k/top-k 段落准确率与 EM/F1”，或至少注明 Recall@k 在单相关段落等价口径。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| `app.rag.ir.foundations` | 无（补充要点“检索指标区分分批/在线、相关性等级与下游生成收益”已明确转交 `app.rag.ir.eval`，见覆盖段） | 无；动机/定义/推导/伪代码/4 文档手算/对比表/6 条误区/前沿/5 自测/来源与边界齐备 | 无；与 `app.rag.index`、`app.rag.hybrid`、生产治理边界清楚 |
| `app.rag.ir.tfidf` | 无 | 无；单调性推导、5 文档手算、对比表、6 条误区、前沿/自测齐备 | 无；与 foundations/bm25/eval/dense 分工明确；仅 line 92 log-TF 缩放例子需修正（minor） |
| `app.rag.ir.bm25` | 无 | 无；二元独立模型→RSJ→饱和/长度导数、10 文档手算、BM25F/邻近、5 条误区、前沿/自测齐备 | 无；与 TF-IDF/稠密/混合/重排边界清楚；后验公式 blocker 属正确性而非覆盖 |
| `app.rag.ir.eval` | 无 | 无；TREC 池化/伪代码、nDCG/MRR/MAP/AP 手算、置信区间、eRAG；5 条误区与 5 自测齐备 | `app.rag.eval` 与 `ev.eval.rag` 同名导致链接标签混淆（minor）；指标定义与 `app.rag.eval.retrieval` 总体一致，但 line 149 自身算例有 blocker |
| `app.rag.dense.biencoder` | 无 | 无；双塔存储/FLOPs/Softmax 手算、归一化/温度、架构对比、4 条误区、3 自测齐备 | M3 来源元数据/参考资料与正文 ACL 版本不一致（minor/master 同源）；与 core.mm 边界未在该单元展开（可接受） |
| `app.rag.dense.dpr` | 第 5 点“双塔依赖三元组与困难负例”中的“三元组/triplet”只在覆盖检查第 219 行出现，正文以正负例/损失/困难负例为主，未定义 triplet loss（部分覆盖，minor） | 无；损失/梯度、批内负例、读者误差链、2 个手算、对比表、5 条误区、前沿/自测齐备 | **Recall@k 与 hit@k 定义冲突**（blocker，见 48/181/219 与 dense 13/70）；Table 2 BM25+DPR 行误读为“并非混合召回”（major）；RAG Survey 引语 minor |
| `app.rag.dense.realm` | 无 | 无；潜变量边缘似然/后验梯度/伪代码、空文档手算、刷新成本、REALM/RAG/推理期对比、4 条误区、前沿/自测齐备 | k=8 含空文档 vs 伪代码 k+∅（minor）；RAG Survey 归因 major；与 `arch.finetune`、`rag.arch`、`app.rag.ann` 边界清楚 |
| `app.rag.dense.colbert` | 无 | 无；MaxSim 推导/手算、压缩/存储/带宽、ColBERTv2 残差与去噪、ColPali/晚分块、5 条误区、3 自测齐备 | `core.mm.alignment` 未链接（minor，主题级）；与 `multimodal.visual`、`rerank.pipeline`、`index.contextual`、`ann.ivf` 边界明确 |
| `app.rag.dense.training` | 第 3 点 E5/OpenAI CPT 只有名称与概括句，无 `source:` 支持（内容覆盖、证据缺失，major） | 无；InfoNCE 梯度/温度、负例谱系、假负例、M3/Qwen3、MTEB/BEIR/BRIGHT、存算手算、3 自测齐备 | 温度梯度与自身算例矛盾（blocker）；复杂度 minor；M3 来源元数据 minor/跨主题 major；与 dpr/colbert/ann/rerank 边界清楚 |

## 5. 门禁输出

运行命令与结果原样核心字段：

```text
$ node scripts/check-apps-topic.mjs app.rag.ir
{
  "topic": "app.rag.ir",
  "files": [
    { "uid": "app.rag.ir.bm25",        "chars": 10499, "cjk": 3731, "formulas": 165, "tables": 31, "codeBlocks": 1, "sourceLinks": 8,  "internalLinks": 18, "problems": [] },
    { "uid": "app.rag.ir.eval",        "chars": 10445, "cjk": 4298, "formulas": 119, "tables": 17, "codeBlocks": 1, "sourceLinks": 11, "internalLinks": 19, "problems": [] },
    { "uid": "app.rag.ir.foundations", "chars": 10201, "cjk": 4937, "formulas": 103, "tables": 46, "codeBlocks": 1, "sourceLinks": 10, "internalLinks": 18, "problems": [] },
    { "uid": "app.rag.ir.tfidf",       "chars": 10496, "cjk": 4160, "formulas": 93,  "tables": 37, "codeBlocks": 1, "sourceLinks": 8,  "internalLinks": 22, "problems": [] },
    { "uid": "app.rag.ir",             "chars": 4786,  "cjk": 1667, "formulas": 7,   "tables": 6,  "codeBlocks": 0, "sourceLinks": 14, "internalLinks": 20, "problems": [] }
  ],
  "problems": [],
  "count": 0
}
```

```text
$ node scripts/check-apps-topic.mjs app.rag.dense
{
  "topic": "app.rag.dense",
  "files": [
    { "uid": "app.rag.dense.biencoder", "chars": 11015, "cjk": 5292, "formulas": 108, "tables": 26, "codeBlocks": 1, "sourceLinks": 15, "internalLinks": 20, "problems": [] },
    { "uid": "app.rag.dense.colbert",   "chars": 10915, "cjk": 5109, "formulas": 96,  "tables": 31, "codeBlocks": 1, "sourceLinks": 9,  "internalLinks": 21, "problems": [] },
    { "uid": "app.rag.dense.dpr",       "chars": 10984, "cjk": 5604, "formulas": 101, "tables": 24, "codeBlocks": 1, "sourceLinks": 10, "internalLinks": 20, "problems": [] },
    { "uid": "app.rag.dense.realm",     "chars": 10744, "cjk": 5212, "formulas": 124, "tables": 22, "codeBlocks": 1, "sourceLinks": 7,  "internalLinks": 20, "problems": [] },
    { "uid": "app.rag.dense.training",  "chars": 11029, "cjk": 5538, "formulas": 105, "tables": 19, "codeBlocks": 1, "sourceLinks": 11, "internalLinks": 17, "problems": [] },
    { "uid": "app.rag.dense",           "chars": 5955,  "cjk": 2098, "formulas": 0,   "tables": 7,  "codeBlocks": 0, "sourceLinks": 9,  "internalLinks": 36, "problems": [] }
  ],
  "problems": [],
  "count": 0
}
```

补充自动检查：两主题及 9 个单元 frontmatter 的 `uid/kind/title/order/reviewed` 与 `apps.json` 数据一致，`reviewed` 均为 `2026-12-25`、`status` 均为 `published`（`apps.json` 中两主题 `status` 仍为 `pending`，属数据侧状态字段，未按正文错误处理）；正文无 H1、标题无公式、无占位语、表格公式无裸 `|`、figcaption 无 markdown/公式；两主题页 SVG 均可被 XML 解析，`aria-labelledby` 指向存在的 title/desc；所有 `topic:`/`unit:`/`story:`/`path:`/`source:` 链接目标存在。`node scripts/apps-audit.mjs` 对本范围未报问题/警告（其全局 3 个 issue 均属 `app.product.delivery` 未完成部分，与本范围无关）。以上 gate 只覆盖结构/链接/格式，不覆盖本报告的公式、手算、来源归因与指标口径发现。

## 6. 必须由主代理修复的清单

按严重程度排序：

1. **[blocker] `src/content/handbook/apps/rag/ir/bm25.md:74-80`** — 二元独立模型后验几率式对所有查询词同时乘“出现比值 × 缺失比值”，公式不成立且与紧随其后的 RSJ 权重推导衔接错误。→ 改为按 $x_t=\mathbf 1[t\in d]$ 的条件乘积（或分别对 $d$ 中出现/未出现项连乘），明确 $x_t$ 定义。
2. **[blocker] `src/content/handbook/apps/rag/ir/eval.md:149`** — “二值 Recall@3 对三者可能都给 1”与示例表及 qrels 矛盾：S1/S3 为 1，S2 `[B,A,D,C,E]` 为 2/3。→ 改为“S1、S3 为 1，S2 为 2/3”，并核对是否想让读者看到二值 Recall 与 nDCG 的差异。
3. **[blocker] `src/content/handbook/apps/rag/dense/training.md:84,142,180`** — “τ 越小越放大原始分数梯度 / τ 过大梯度被缩小”与自身公式及 τ=0.05/0.10/0.20 数值（梯度 −0.4139/−1.6905/−2.1037）相反；温度对原始分数梯度净效应非单调，τ→0 会饱和、梯度消失。→ 改 84/142/180 三处叙述（保留正确数值），区分 logits 梯度与原始相似度梯度，并说明饱和/非单调。
4. **[blocker] `src/content/handbook/apps/rag/dense/dpr.md:48,181,219`（并及 `src/content/handbook/apps/rag/dense.md:13,70`）** — 将 top-k 段落准确率（hit@k/answer-in-top-k）等同于 Recall@k，与 DPR Table 2 表注及 `app.rag.ir.eval`、`app.rag.eval.retrieval` 的 Recall@k 定义冲突。→ 改写为 hit@k/top-k 准确率，并注明仅单相关段落时与 Recall@k 数值相等；同步 181/219 与 dense 13/70。
5. **[major] `src/content/handbook/apps/rag/dense/dpr.md:167-173`** — Table 2 的 `BM25 + DPR` 78.0 行被写成“多数据集 DPR 加 BM25 负例/并非混合召回”；DPR 论文 Section 5 明确它是 BM25 与 DPR 分数线性融合（top-2000 并集，λ=1.1）的混合排序，且主 DPR 训练本来就用 1 个 BM25 负例。→ 更正行名/说明，最好补 76.6（BM25+Single DPR）并删除“并非混合召回”。
6. **[major] `src/content/handbook/apps/rag/dense/training.md:104,152,199`（及 15/21 行）** — E5、OpenAI CPT 是单元 keypoint 明确点名的方法，却无 `source:` 链接/来源记录（`sources.json` 无条目），无法支撑“大规模弱监督对比预训练提升零样本检索”的断言。→ 补录并链接可核验来源（E5 arXiv:2212.03533；OpenAI CPT arXiv:2201.10005）或删去无来源断言与表格行。
7. **[major] `src/data/knowledge/sources.json:14353-14360` + `src/content/handbook/apps/rag/dense.md:49,65` + `src/content/handbook/apps/rag/dense/biencoder.md:179,203` + `src/content/handbook/apps/rag/dense/training.md:170,193`** — M3-Embedding/BGE-M3 论文已发表于 Findings of ACL 2024（Crossref DOI 10.18653/v1/2024.findings-acl.137；arXiv 2402.03216），但来源元数据 venue/note 仍写 `arXiv 2024`/`预印本`，主题页与两处参考资料仍称预印本，只有两处正文注了“后有 ACL 2024 Findings 版本”，内部不一致且低估同行评议状态。→ 更新 `sources.json` 的 venue/note 及各页表述为 ACL 2024 Findings（可保留 arXiv 2024 说明）。
8. **[major] `src/content/handbook/apps/rag/dense/realm.md:185`** — 把“推理期 RAG 与轻量适配成为主流形态”归因给 `rag-survey-2024`，并把综述的模块描述成“检索、生成、增强与评估”；实际综述组织为 pre-retrieval/retrieval/post-retrieval/generation（另有评估章节），未使用“主流/mainstream”或该结论。→ 按原文四阶段改写，把趋势判断改成本单元判断或补直接支持来源（可链接 `arch.finetune` 相关 2024+ 来源），避免来源超归属。
9. **[minor] `src/content/handbook/apps/rag/ir/tfidf.md:92`** — 把 log-TF 向量缩放举成“每个词频都乘 λ”不成立；→ 仅在线性 TF-IDF 下示例，或删除括号。
10. **[minor] `src/content/handbook/apps/rag/ir/bm25.md:230`** — “上例 $N=5,df=4$”在本单元无对应算例；→ 改为明确假设例或引用第 2 单元语料。
11. **[minor] `src/content/handbook/apps/rag/dense/training.md:128`** — 复杂度 `(B+|N|)^2 d` 与伪代码 B 查询×(B+|N|) 文档不符；→ 明确 |N| 粒度并改为 $O(B(B+|N|)d)$（编码相应调整）。
12. **[minor] `src/content/handbook/apps/rag/dense/realm.md:53,68,111-113`** — `k=8` 含空文档与伪代码搜 `k` 再 ∪`∅` 的 +1 歧义；→ 统一定义（检索 7+∅ 或伪代码 `k-1`）。
13. **[minor] `src/content/handbook/apps/rag/dense/dpr.md:182-183,190`** — 误区编号两个 `5.` 需改 5/6；RAG Survey 引号句“检索质量是生成质量的上限”无原文对应，改转述/准确引用。
14. **[minor/nit] 主题页与来源清理** — `src/content/handbook/apps/rag/ir.md:78` 前沿未提 BRIGHT/推理密集型；`apps.json:994` `cmu-anlp-2025` 未被引用；`dense.md:53` 未链接/界定 `core.mm.alignment`、无独立参考资料区；`dense.md` frontier 未提 `rank-r1-2025`、未链接 `rag-survey-2024`；`ir.md:62`/`ir/eval.md:185,231` 两个同名 `检索与 RAG 评估` 主题需区分标签；`apps.json:1230` 的 frontier 文案也应与正文口径同步。→ 统一清理 minor 项。
15. **[nit] `src/content/handbook/apps/rag/ir/eval.md:99,172`** — “折损随位置递增”与位置权重递减混写；172 行“系统 DCG 相同”改为“系统 DCG 也等于 12.91651（=IDCG）”。可选修正。
16. **[nit] `src/content/handbook/apps/rag/dense.md:49`** — 第一波时间窗“2019–2021”内含标注 NAACL 2022 的 ColBERTv2；可把时间窗改 2019–2022 或分开表述。

## 7. 亮点与总体判断

**可保留的优质内容**：

- `ir/foundations` 的 4 文档位置倒排表、短语/邻近判定与存储账本（3.0/4.0/1.6 MB → 4.6/8.6 MB，1.87×）清晰且完全可复算；跳表指针与查询处理器复杂度说明具体。
- `ir/tfidf` 的 5 文档 TF-IDF 手算（D5 0.7561 > D2 0.5197 > D1 0.2700 > D4 0.0752 > D3 0）与单调性/归一化推导、误区均扎实；`ir/bm25` 的饱和函数二阶导、半饱和点 $k_1B_d$、10 文档算例（D2 1.2000 > D5 1.1777 > D1 0.8744 > D4 0.3474）和参数敏感度都是高质量教学算例；`ir/eval` 的 TREC 池化、nDCG/MRR/AP 与判断池偏差算例、置信区间均达到可复算标准，eRAG 边界清楚。
- `dense/biencoder` 的 100 万文档存储/编码/扫描 FLOPs 与带宽账本（3.072/1.536 GB、22 GFLOP、1.536 GFLOP 扫描、0.77/1.54 ms）和温度 softmax 数值准确；`dpr` 的批内负例/梯度、21M 扫描与阅读器成本准确；`realm` 的边缘似然/后验梯度推导与含空文档算例、19.97 GB/823.7 PFLOP 刷新成本完整；`colbert` 的 MaxSim、46.08 GB 多向量存储、20/36 B 残差压缩与 6–10× 依据均经论文核验；`training` 的 InfoNCE 数值、Contriever 11/15、MTEB/BEIR/BRIGHT 与 M3/Qwen3 细节均有来源支撑。
- 两主题页的导航、单元分工、学习路线与 2024+ 前沿整体质量高；单元间长段落重叠审计为 0（`apps-audit` 无警告），不是模板化拼接。

**总体判断**：**当前不建议直接验收**。虽然结构门禁全部为 `count: 0`，且绝大多数手算/来源正确，但存在 4 个 blocker（BM25 后验公式、eval 的 Recall@3 断言、training 温度梯度自相矛盾、dpr 的 Recall@k 口径冲突），会直接误导学习者；另有 4 个 major（DPR Table 2 混合排序误读、E5/CPT 无来源、M3-Embedding 会议/同行评议状态误标、REALM 的 RAG Survey 归因过度）以及若干 minor/nit。修复 blocker 与 major 后，本范围可以按高质量教学内容验收；残余风险主要是主题页的来源/边界同步与 M3 来源元数据的全站一致性，建议主代理在改动 `sources.json` 后复查所有引用 M3-Embedding 的单元与主题页。

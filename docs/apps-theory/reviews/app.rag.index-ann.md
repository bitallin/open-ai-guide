# app.rag.index / app.rag.ann 独立复核报告

- 复核日期：2026-12-25
- 复核范围：`app.rag.index`（1 个主题页 + 4 个单元页）与 `app.rag.ann`（1 个主题页 + 5 个单元页），共 11 个 Markdown 页面；另核对 `src/data/knowledge/domains/apps.json` 中两主题的 keypoints/sources，以及正文引用的 21 个 `sources.json` 条目。
- 复核方法：完整通读 11 个页面；运行 `node scripts/check-apps-topic.mjs app.rag.index` 与 `node scripts/check-apps-topic.mjs app.rag.ann`；用 node/python 独立复算全部主要手算示例与公式；用 `curl` 核对 arXiv 摘要、NeurIPS/ICML/ACL 会议记录、Anthropic 工程博客、Faiss wiki、Pinecone 官方文档与 eRAG 摘要。审校快照以 2026-12-25 09:15 UTC 工作区为准；`index` 四个单元在审校期间有更新，本报告按更新后的最新内容与行号复核。
- 统计：单元页 9 个，非空白字符 138,327，汉字 63,490；主题页 2 个，非空白字符 14,025，汉字 5,765。

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| app.rag.index | app.rag.index.parsing | Fail | 0.5% 字符错误率一行按 0.05% 计算，多处手算数字错误（blocker）；小样本置信区间误用正态近似（major）；Nougat 会议年未标（minor） |
| app.rag.index | app.rag.index.chunking | Pass with fixes | $O\le L$ 允许 $S=0$ 且块数约定在高重叠时与字面定义不一致（minor）；Minor 来源会议年未标、错字 |
| app.rag.index | app.rag.index.contextual | Pass with fixes | $C=256$ 的 22.9 倍未注明 $N=6{,}000$，按最近前文 $N=8{,}192$ 应为 32 倍（minor）；“粗排/重排”与来源仅重排不符（minor） |
| app.rag.index | app.rag.index.metadata | Pass | 未发现需修复问题；公式与算例复算一致 |
| app.rag.index | app.rag.index（主题页） | Pass with fixes | 仅 Nougat/Dense X 的会议年标签需补全；其余结构、图示与导航合格 |
| app.rag.ann | app.rag.ann.graph | Pass with fixes | 自测第 5 题内存合计中 9.9 GB 已含 10% 余量再加 15.36 GB 与 26.8 GB 口径不一致（minor） |
| app.rag.ann | app.rag.ann.ivf | Pass with fixes | 压缩比公式未注明仅限 $K^\ast=256$（minor）；ADC 制表运算量措辞不准确（minor）；玩具例子中 $x'$ 与 $x$ 同码字并列而非严格翻转（minor）；SPANN 预印本标签错误（见共享 major） |
| app.rag.ann | app.rag.ann.tradeoff | Pass | 未发现需修复问题；统计、排队、内存与候选覆盖率推导复算一致 |
| app.rag.ann | app.rag.ann.filter | Pass with fixes | 示例一重复段落且出现“48.6 万级?”后自行更正为 4.86 万（major）；两处错字（minor） |
| app.rag.ann | app.rag.ann.disk | Pass with fixes | SPANN 被标为 arXiv 预印本（实际 NeurIPS 2021，多处，major）；SPANN 数据集维度/类型与 32 GB 内存条件被泛化（major）；两处四舍五入不一致（minor） |
| app.rag.ann | app.rag.ann（主题页） | Pass with fixes | SPANN 预印本标签与条件同上；正文引用“表 1”但表格无编号；主题页长度 9,128 非空白字符，超出规范目标 3,000–5,000（minor） |

## 2. 逐单元发现

### app.rag.index.parsing 文档解析与版面结构

- **[blocker]** `src/content/handbook/apps/rag/index/parsing.md:15,83,129,132` — 原文 line 15：“字符错误率 $p_c=0.5\%$、块长 $n=800$ 字符时…… $1-(1-0.005)^{800}=33.0\%$”；line 83：“对 $p_c=0.5\%$，$n=200,800,2000$ 时 $q$ 约为 $9.5\%,33.0\%,63.2\%$”；line 129 表格行 `0.5% | 9.5% | 33.0% | 63.2%`；line 132：“$p_c=0.5\%$ 时 $1-(0.9995)^8\approx0.4\%$”。 → 这些数值实际按 $p_c=0.05\%$（每字符错误率 0.0005）计算，正文的标签、公式与 0.9995 混用 0.5% 和 0.05% 两种口径。独立复算：
  - $p_c=0.5\%$：$n=200/800/2000$ 时 $q=63.3\%/98.2\%/\approx100\%$；8 字符型号被破坏概率 $1-0.995^8=3.93\%$；line 15 的 $1-(1-0.005)^{800}=1-0.995^{800}$ 实为 $98.2\%$，不是 $33.0\%$。
  - $p_c=0.05\%$：$q=9.52\%/32.97\%/63.22\%$，8 字符型号 $1-0.9995^8=0.40\%$，与正文数字吻合。
  → 建议二选一统一口径：若保留 $0.5\%$ 标签，改为 $63.3\%/98.2\%/\approx100\%$、$98.2\%$、$3.9\%$；若保留 $9.5\%/33.0\%/63.2\%$ 与 $0.4\%$，则将全部标签改为 $p_c=0.05\%$，并同步把 line 83 “字符准确率 99.5%”改为“99.95%”、line 15 公式中的 $0.005$ 改为 $0.0005$。该错误不影响“长块错误累积”和“字段错误不能由 CER 直接推出”的定性结论，但数字必须修正后才能验收。
- **[major]** `src/content/handbook/apps/rag/index/parsing.md:146-150,169` — 抽检 40 页、2 页严重错误，$\hat p=5\%$ 时正文用正态近似给出 $0.05\pm1.96\sqrt{0.05\cdot0.95/40}=[-1.75\%,11.75\%]$ 并截断为 $[0\%,11.8\%]$。算术本身与公式一致，但 $np=2<5$ 时正态近似不可靠，区间宽度被低估：Wilson 95% 区间约 $[1.4\%,16.5\%]$，Clopper–Pearson 精确区间约 $[0.6\%,16.9\%]$。 → “不足以支持错误率低于 2%”的结论仍成立，甚至更强；建议将示例改为 Wilson 或二项精确区间，并同步 line 169 的 $[0\%,11.8\%]$ 与自测第 5 题中“置信区间”的表述。line 150 的 $n\approx457$ 页与设计效应 $1+19\times0.1=2.9$、$457\times2.9\approx1325$ 复算一致。
- **[minor]** `src/content/handbook/apps/rag/index/parsing.md:69,176,202` — Nougat 标注“同行评议，2023（arXiv:2308.13418）”，而 `sources.json` 的 `nougat-2023` 为 `venue: ICLR 2024`。建议写“ICLR 2024（arXiv 2023）”，避免把 arXiv 年份当作会议发表年；若项目统一以 `year` 字段为 arXiv 年，也应在首次出现处补出会议并保持全站一致。同类问题见 `chunking.md:180,207`、`index.md:52-53`。

其余部分无发现：CER 定义、$q(n;p_c)$、字段级 $q_{\mathrm{field}}$、$A_{\mathrm{ord}}$、表格 token 成本、解析伪代码与“误区”均成立；Docling/Nougat/MM-RAG 的路线对比、抽检分层、伪代码与边界清晰。

### app.rag.index.chunking 分块策略与粒度

- **[minor]** `src/content/handbook/apps/rag/index/chunking.md:60,68` — 符号表写 $0\le O\le L$，但正文 $S=L-O$ 并要求除以 $S$；$O=L$ 时 $S=0$、块数与膨胀公式均失效，应改为 $0\le O<L$（实现上 $S\ge1$）。line 68 的说明“若实现把末块起点回退到 $N-L$，块数可能少 1”也与“起点每次前进 $S$、末块截断”的字面约定只覆盖一种实现有关：例如 $N=1000,L=512,O=384,S=128$ 时公式 $K=\lceil(1000-512)/128\rceil+1=5$，而 `range(0,N,S)` 式切分会产出 8 个截断窗口；把末块回退到 $N-L=488$ 仍是 5 块。建议明确采用“完整窗口 + 一个尾部截断块”的约定，并说明实现若对每个起点都截断会多出 $\lceil N/S\rceil-K$ 块（或改为只统计完整窗口），避免读者按其他实现套公式。
- **[nit]** `src/content/handbook/apps/rag/index/chunking.md:134` — “表中断断率”重复“断”字，应为“表中切断率”。
- **[minor]** `src/content/handbook/apps/rag/index/chunking.md:180,207` — Dense X Retrieval 标为“同行评议（2023）”，`sources.json` 的 `dense-x-2023` 为 `venue: EMNLP 2024`；建议补“EMNLP 2024（arXiv 2023）”。其余公式、算例（B 配置 14 块、286.72 MB、25.9% 切断率；例二 15 块、307.2 MB、25%；例三 SNR 3.54/1.77/7.07/1.25）、递归切分伪代码与信噪比条件均复算一致；小块/大块的双向反例写得扎实。

### app.rag.index.contextual 上下文增强、父子块与晚分块

- **[minor]** `src/content/handbook/apps/rag/index/contextual.md:154` — “$N=8{,}192,C=512$ 约 16 倍；$C=256$ 约 22.9 倍”存在指代歧义：若 $C=256$ 仍指 $N=8{,}192$，则 $K=32$、倍率应为 32 倍；22.9 对应的是 $N=6{,}000,C=256$（$K=24$）。建议写成“$N=6{,}000,C=256$ 约 22.9 倍（若 $N=8{,}192$ 则为 32 倍）”。
- **[minor]** `src/content/handbook/apps/rag/index/contextual.md:138` — 表格行“再加粗排/重排”与用户结论相关：Anthropic 博客的 1.9% 配置是“Reranked Contextual Embedding and Contextual BM25”，仅加入重排，不含“粗排”阶段；建议改为“再加重排”。
- 其余全部关键算例复算一致：无缓存 $10\times(50+8000+800)=88{,}500$（11.06×）、缓存输入当量 $16{,}050$（2.01×）/含输出 $17{,}050$（2.13×）、嵌入索引 $9{,}000$（+12.5%）、$C=200$ 的 $330{,}000$（41.25×）/ $40{,}200$（5.03×）/ $12{,}000$（+50%）；父子块 $614.4$ MB、$76.8$ MB、8k 预算与 $\mathbb E[u]$ 公式；晚分块 $K=12$ 的 11.44 倍与 $N=8{,}192,C=512$ 的 16 倍均正确。Anthropic 的 5.7%→3.7%→2.9%→1.9% 与 1.02 美元/百万文档 token 已对照博客核实，且正文已正确标注厂商内部评测。

### app.rag.index.metadata 元数据、多字段索引与增量更新

未发现需修复问题。选择性 $s$、后过滤 $k'=k/s$（$s=0.01,k=10\Rightarrow1{,}000$）、精确扫描 $2\lvert\mathcal A\rvert d$（10,000 块 $2.048\times10^7$ FLOPs）与 $s=0.001$ 的 $2.05\times10^6$ 复算一致；增量 $W_{\mathrm{full}}/W_{\mathrm{doc}}/W_{\mathrm{inc}}$（$1{,}000{,}000/20{,}000/6{,}000$ 块，0.6%，12.288 MB）正确；删除暴露窗口 $100/24\approx4.17$ 篇、$0.0417\%$（1/2,400）、元数据 42 MB 占 286.72 MB 的 14.6% 均正确。过滤下推、强制权限前置、版本/蓝绿、删除级联与坑点均有机制说明，且边界清楚。唯一可选优化是覆盖检查段较长，但不构成错误。

### app.rag.ann.graph 图索引与 HNSW

- **[minor]** `src/content/handbook/apps/rag/ann/graph.md:254` — 自测第 5 题：“INT8 图索引（约 9.9 GB）加 FP16 向量重排（15.36 GB，总含余量约 26.8 GB）”。9.9 GB 是 $7.68+1.323=9.003$ GB 再乘 1.1 后的含余量值；若直接相加再加余量会得到 $(9.003+15.36)\times1.1=26.80$ GB，但按字面 $9.9+15.36=25.26$ GB（再留余量约 27.8 GB）。建议改为“INT8 向量 7.68 GB + 邻接 1.323 GB + FP16 重排 15.36 GB，含 10% 余量约 26.8 GB”，与 `tradeoff.md:179` 的表内拆分一致，避免读者把两个含余量/不含余量数混加。
- 其余主要推导与算例复算一致：层级概率 $M^{-\ell}$、期望层数 $M/(M-1)$、最高层号 $\log_M 10^6\approx4.98$；内存 $d=768,M=16$ 的 $3{,}200$ B/向量与 $3.204/32.043/64.085$ GB 含 10% 余量 $3.525/35.25/70.49$ GB；构建 $2ef_CM$ 距离与 50 GFLOP/s 下界 126 s/1,260 s；查询 $ef_S=32\to256$ 的 1,024→8,192 次距离与 3.15→25.17 MB 读取；$s=0.001$ 时匹配度 $0.032$、后过滤 $R\approx10{,}000$、距离 320,000 对比精确扫描 1,000 均正确。Faiss wiki 的 $(4d+2M\cdot4)$ B 估算、$M$ 范围与 HNSW 不支持移除向量等已核对；HNSW/ANN-Benchmarks/DiskANN 的证据等级标注正确。

### app.rag.ann.ivf 倒排文件与乘积量化

- **[minor]** `src/content/handbook/apps/rag/ann/ivf.md:101` — 显示公式 $\rho=4d/m$ 只在 $K^\ast=256$（每段 1 字节）时成立；定义处 line 37 已给出一般码长 $b_{\mathrm{code}}=m\lceil\log_2K^\ast\rceil/8$，建议将压缩比写成 $\rho=4d/b_{\mathrm{code}}$，并注明 $K^\ast=256$ 时退化为 $4d/m$，否则读者会把 $K^\ast=16$（半字节）也算成 $4d/m$。
- **[minor]** `src/content/handbook/apps/rag/ann/ivf.md:106` — “建表需要 $m\cdot K^\ast\cdot(d/m)=K^\ast d$ 次子空间距离运算”中 $K^\ast d$ 是标量坐标运算量；实际是 $mK^\ast$ 次子空间距离（每次 $d/m$ 维），建议改为“$K^\ast d$ 维（标量）运算（即 $mK^\ast$ 个长度为 $d/m$ 的子空间距离）”，以免与“距离次数”混淆。
- **[minor]** `src/content/handbook/apps/rag/ann/ivf.md:225` — 玩具例中 $x'=(0,0,0,2.5)$ 与 $x$ 的第一段均落码字 0、第二段均落码字 1，二者 ADC 距离都为 0，只是并列（平局）；用“可能在 ADC 下排在 $x$ 后”只能依赖并列打破规则，未展示真正的排序翻转。建议换一个落入不同码字或 ADC 距离严格更大的 $x'$，使“真距离更小但近似距离更大”的翻转无歧义。
- **[major，同共享 SPANN 来源问题]** `src/content/handbook/apps/rag/ann/ivf.md:283` — 参考资料把 SPANN 写成“预印本（arXiv:2111.08566，2021）”，实际 SPANN 已被 NeurIPS 2021 接收（arXiv 页面 Comments：Accepted to NeurIPS 2021；NeurIPS 2021 会议论文集有收录），应改为“同行评议（NeurIPS 2021；arXiv 2021）”。
- 其余复算一致：$S_{\mathrm{IVF}}=32\times1{,}525.9=48{,}828$；$65{,}536\times768=50.33$M；48,828 候选、residual 制表 $32\times196{,}608=6.29$M、重排 $400\times768=0.307$M，总计 57.7M、相对暴力 $76.8$G 少 1,330 倍、粗扫占 87%；存储 1.402/2.202/5.402 GB 与 219/140/57 倍压缩；$n_{\mathrm{list}}^\ast=\sqrt{Nn_{\mathrm{probe}}m/d}\approx8{,}165$；候选覆盖率 $r_{\mathrm{cand}}(R,k)\le\min(1,(R/k)\mathrm{Recall@}R)$ 证明正确；自测 2 的 1.202 GB、约 128 倍与 12,207 候选均正确。

### app.rag.ann.tradeoff 召回、延迟、内存与基准

未发现需修复问题。所有主要数值与推导复算一致：$Q=400,\hat r=0.92$ 的 SE $0.0136$ 与 95% 区间 $[0.893,0.947]$；$Q=200,\hat r=0.95$ 的 $\pm0.030$；配对检验 $\bar d=0.03$、$s_d\approx0.0458$、SE $0.00229$、95% 区间约 $\pm0.0045$，以及独立比较 SE $0.0212$ 的对照；M/M/1 的 $\rho=0.5/0.8/0.9$ 下 $W=8/20/40$ ms 与 Little 定律 $L=1/4$；32 GiB 下 FP32 HNSW 35.25 GB、INT8+FP16 26.80 GB、IVF-PQ 0.402 GB、Flat 33.79 GB；$R=100,k=10$ 候选覆盖率 0.97 与上界推导；p99 样本量解释均正确。ANN-Benchmarks 的单线程/固定资源、距离阈值 recall 口径与 eRAG 的 $\tau$ 提升 0.168–0.494、GPU 显存最多省 50 倍均已核对来源。与 `ivf` 的候选覆盖率推导略有概念重叠，见第 4 节边界说明。

### app.rag.ann.filter 过滤检索、更新与删除

- **[major]** `src/content/handbook/apps/rag/ann/filter.md:198` — 示例一整段出现明显的重复与残留文本：“……后过滤距离约 $48.6$ 万级? 注意：$1{,}518\times32\approx48{,}576$（约 4.86 万）……”；同一句“若按 95% 概率至少得到 $k$ 个匹配的候选数……”在段内完整重复一次。第一处“48.6 万级?”是 10 倍错误（正确为 $48{,}576\approx4.86$ 万），虽紧接着自行更正，但会给读者造成冲突。 → 删除重复句与“48.6 万级? 注意：”残留，保留一次“$1{,}518\times32\approx48{,}576$（约 4.86 万）”；自测 line 253 的“48,600 次”可保留或统一为 48,576。其余成本交叉点 $s^\ast\approx\sqrt{320/10^7}=0.00566$（0.57%）、95% 余量下交点约 0.7%、$s=10\%/1\%/0.1\%/0.01\%$ 表值、墓碑 20% 的 12.5 候选/25.6 度/7.05 GB/3.6 ms 摊销、租户 10,000 与 10 情形成本、400 条抽样 ±2.94pp 与 3,458 条 ±1pp 均复算一致。
- **[nit]** `src/content/handbook/apps/rag/ann/filter.md:31,92` — “先篩选再排序”使用繁体“篩”，应为“筛选”；“剪枝 behaviory 为中心”应为“剪枝行为（behavior）为中心”。

### app.rag.ann.disk 磁盘索引与内存层级（DiskANN 与 SPANN）

- **[major，共享于 ann 主题页与 ivf 单元]** `src/content/handbook/apps/rag/ann/disk.md:13,39,136,232,252,275`；`src/content/handbook/apps/rag/ann.md:68,97`；`src/content/handbook/apps/rag/ann/ivf.md:283`；`src/data/knowledge/sources.json` 的 `spann-2021`（`venue: arXiv 2021`、`note: 预印本`）。 → SPANN 不是预印本：arXiv:2111.08566 页面 Comments 明确“Accepted to NeurIPS 2021”，NeurIPS 2021 会议论文集已收录（“SPANN: Highly-efficient Billion-scale Approximate Nearest Neighborhood Search”）。当前正文与数据把同行评议论文系统性降级为“预印本/arXiv”，违反来源证据等级要求。 → 将 `sources.json` 更新为 `venue: NeurIPS 2021`、`note: 同行评议；内存—磁盘混合倒排 ANN`，正文所有“预印本（arXiv 2021）”改为“同行评议（NeurIPS 2021；arXiv 2021）”，并把“这些是特定预印本的实验设置”“某个预印本的最佳数字”相应改为“论文/实验结果”。
- **[major]** `src/content/handbook/apps/rag/ann/disk.md:80,89,136,145,232,246,252,263-264,270,275` — 对 SPANN 与 DiskANN 的原始数据条件作了不准确的合并/泛化。经核对 SPANN 论文（arXiv:2111.08566 / NeurIPS 2021）：三个十亿级数据集分别是 **SIFT1B：128 维 uint8（128 B/向量，12 KB 表长上限）**、**DEEP1B：96 维 float（384 B/向量，48 KB 上限）**、**SPACEV1B：100 维 uint8（100 B/向量，12 KB 上限）**；等内存对比的约 32 GB 只适用于 SIFT1B 与 SPACEV1B，DEEP1B 约为 60 GB。正文反复写“三个十亿级数据集……内存约 32 GB”“96–128 维量级、32 GB”，并把 `B_list=48 KB,d=128 (512 B/条)` 当作“论文实验”，实际 SIFT1B 是 128 维字节向量（其 12 KB/128 B 也恰为 96 条/表），并非 128 维 FP32。DiskANN 在 SIFT1B 上的 64 GB RAM + SSD 10 亿点结果同样使用 128 维 uint8 数据，正文 line 80 “若 d=128（如 SIFT1B 类数据）……512 GB 原始向量……768 GB 磁盘”按 FP32 计算会高估 SIFT1B 实际数据量（uint8 约 128 GB + 256 GB 邻接 ≈ 384 GB）。 → 建议在“假设与口径”处明确：所有手算默认 FP32，示例中的 5.33 GB/768 GB 是 FP32 模型而非 SIFT1B 实测；对 SPANN 用一张按数据集表分别列出维度/类型/表长上限/内存（32 GB、32 GB、60 GB），避免把 DEEP1B 60 GB 写成 32 GB；将 line 270 的 512 维混合也按同一 FP32/FP16 口径重算（FP32 保留时 2.048 TB + 0.256 TB ≈ 2.30 TB，而非 2.0 TB + 0.256 TB ≈ 2.26 TB）。SPANN 论文的 48 KB/12 KB、8 份闭包、$\epsilon_1=10.0$、$\epsilon_2=0.6/7.0$、1 ms 约 90% recall、32 GB 量级等配置本身已核对无误，问题在于把特定数据条件泛化到“三个数据集/96–128 维”。
- **[minor]** `src/content/handbook/apps/rag/ann/disk.md:217` — “约为 128 维配置的 5.6 倍”，与 line 145 的 5.7 倍及实际 $2.75\text{MB}/480\text{KB}=5.73$ 不一致；统一为约 5.7 倍。
- **[minor]** `src/content/handbook/apps/rag/ann/disk.md:270` — 512 维 FP16 自测中“FP32 用于重排则 2 TB + 256 GB 约 2.26 TB”应为约 2.30 TB（$512\times4\times10^9=2.048$ TB + 0.256 TB）；后文“记录 1.28–2.26 KB”应改为“1.28–2.30 KB”。
- 其余容量、页缓存、Little 定律、分片尾概率、写放大与自测复算一致：3.072 TB、256 GB、3.328 TB、16/32 GB PQ、$N(4d)^2/B_{\mathrm{list}}$ 的 5.33 GB/192 GB/275 KB 阈值、4 KB 页与 768 B 余量、3.328 TB 记录与 1024 维跨页 2 次读、$h=0/0.8/0.95$ 的 12.5/2.58/0.72 µs、吞吐 5,000/25,000 QPS、$p_{\mathrm{req}}$ 3.94%/7.73%/14.85%、更新 33.3 GB/天→约 100 GB/天→约 36.4 TB/年、Faiss wiki 1.5T 向量案例均正确。DiskANN 的 SIFT1B >5,000 QPS、<3 ms 均值、95%+ 1-recall@1、16 核、64 GB RAM+SSD、比 HNSW/NSG 多 5–10 倍高召回点数均已对照 NeurIPS 2019 摘要核实。

## 3. 主题页发现

- `src/content/handbook/apps/rag/index.md`：结构完整（模块问题、知识树/四单元分工、演进位置、先修与岗位路线、学习路线/成果、前沿与开放问题、阅读顺序与检查方式），四个单元全部链接，导航与边界清晰。图示 SVG 结构合法、`aria-labelledby` 的 `idx-map-t/idx-map-d` 与 `<title>/<desc>` 对应，图注纯文本；无 H1、无公式标题、无占位语。发现：line 52-53 对 Nougat/Dense X 仍仅写“同行评议，2023”，建议补 ICLR 2024/EMNLP 2024；line 78-79 同上。其余未发现阻断问题。
- `src/content/handbook/apps/rag/ann.md`：结构完整、五单元全部链接、学习路线与诊断路径清晰；SVG 可解析，五个单元与箭头、`ann-map-arrow` 引用对应，图注纯文本；无 H1 与占位语。发现：
  - line 68、97 的 SPANN“预印本，arXiv 2021/2021”错误，按共享 major 改为 NeurIPS 2021；line 68 的“96–128 维十亿级数据”应补/改为 128-D byte / 96-D float / 100-D byte 的条件，并与 32 GB/60 GB 内存条件一致。
  - line 23 写“表 1 与图 1 给出分工和依赖”，但页面只有未编号的 Markdown 表格与“图 1”，没有表 1 题注；建议改为“下表与图 1”或补表题注。
  - 主题页 9,128 非空白字符，超过写作规范目标 3,000–5,000；内容有较多单元检查数字的复述，建议压缩“检查方式/学习路线”中的重复算例数字，保留导航与边界即可（minor）。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| app.rag.index.parsing | 无：4 条要点均实质覆盖（文本层/表格/脚注/图表、OCR 与版面、Docling/Nougat、误差传播与抽检） | 无：动机、定义、推导、伪代码、手算、对比、误区、前沿、自测、来源齐全 | 页面图像路线明确让渡给 `app.rag.multimodal`；词项与嵌入边界清楚。数值 blocker 见第 2 节 |
| app.rag.index.chunking | 无：固定窗口/重叠、递归结构、大小块权衡、命题级均覆盖 | 无 | 命题级、多跳、页面图像、指标口径均给出边界；$O\le L$ 需改 $O<L$ |
| app.rag.index.contextual | 无：前缀、父子块、晚分块、成本收益均覆盖 | 无 | 与 chunking/metadata/production 边界清楚；22.9 倍需注明 $N$ |
| app.rag.index.metadata | 无：字段契约、过滤下推、增量哈希、删除/撤权级联均覆盖 | 无 | 过滤算法让渡 `ann.filter`，发布/回滚让渡 `production.lifecycle`，权限策略让渡 `production.permission`，边界明确 |
| app.rag.ann.graph | 无：多层图、$M$/$ef_C$/$ef_S$、内存与更新、$ef_S$ 权衡、过滤导航均覆盖 | 无 | 与 `ivf`/`tradeoff`/`filter`/`disk` 分工清楚；候选覆盖率问题不越界 |
| app.rag.ann.ivf | 无：$n_{\mathrm{list}}$/$n_{\mathrm{probe}}$、PQ、误差与残差/OPQ/重排、Faiss/GPU、联合调参均覆盖 | 无 | 召回正式口径/统计/基准让渡 `tradeoff`，磁盘让渡 `disk`；与 `tradeoff` 均推导覆盖上界，见下 |
| app.rag.ann.tradeoff | 无：recall@k/CI、p50/p99/QPS、规模内存、ANN-Benchmarks、组合召回上界、无普适最优、基准协议均覆盖 | 无 | 与 `eval` 的 RAG 效用和统计分工明确；与 `ivf` 共享一个候选覆盖率推导，建议由 `tradeoff` 作为唯一正式位置 |
| app.rag.ann.filter | 无：选择性/后过滤/过滤遍历、墓碑重建、多租户、漂移监控、权限前置均覆盖 | 无 | 过滤算法与图/IVF 机制归前两单元；权限/缓存/生命周期归 `production`，边界明确；line 198 编辑错误 |
| app.rag.ann.disk | 无：容量分层、Vamana/PQ、SPANN 质心-倒排/剪枝、页缓存/并发/Little/分片尾延迟/更新合并/过滤 I/O 均覆盖 | 无 | 与 `sys.hw.storage`、`sys.inf.serving`、`production`、`filter` 边界清楚；SPANN 条件需按数据集细分 |

跨单元重复/边界：`ivf.md`（127-143 行）、`tradeoff.md`（124-142 行）与 `disk.md`（41-48 行）都给出同一候选覆盖率定义与 $r_{\mathrm{cand}}\le (R/k)\mathrm{Recall@}R$ 上界；虽然公式推导正确，但建议在 `tradeoff` 保留唯一完整推导，`ivf`/`disk` 只引用并给出本单元所需的召回后果，避免三处重复。`metadata.md` 与 `filter.md` 都讨论过滤选择性与权限前置，但前者是索引数据模型/更新视角、后者是过滤检索算法与生命周期视角，边界可接受；`parsing.md`/`chunking.md` 与 `contextual.md` 之间没有大面积复制。

## 5. 门禁输出

- `node scripts/check-apps-topic.mjs app.rag.index`：`count: 0`，`problems: []`。文件与字符数：`index.md` 4,897（汉字 2,042）；`parsing.md` 10,726（5,934）；`chunking.md` 10,838（5,603）；`contextual.md` 10,929（5,044）；`metadata.md` 10,809（5,381）。所有 `source:` / `unit:` / `topic:` 链接可解析；无未解析链接、无 H1、无占位语、无公式标题、无表格裸竖线公式、无 figcaption 违规；两个 SVG 均通过 XML 解析且引用 ID 完整。
- `node scripts/check-apps-topic.mjs app.rag.ann`：`count: 0`，`problems: []`。文件与字符数：`ann.md` 9,128（汉字 3,723）；`graph.md` 14,616（6,141）；`ivf.md` 18,499（6,351）；`tradeoff.md` 17,705（7,371）；`filter.md` 20,589（11,002）；`disk.md` 23,616（10,663）。全部门禁通过；无未解析链接/来源、无 H1、无占位语、无公式标题、无表格裸竖线公式。
- 说明：门禁只检查结构与链接，不检查上述数值/来源等级问题。`app.rag.ann.disk`、`filter` 与 `app.rag.ann` 主题页的非空白字符明显高于写作规范目标（7,000–11,000/单元、3,000–5,000/主题），但内容以推导和算例为主，不作为阻断项。

## 6. 必须由主代理修复的清单

1. **[blocker]** `src/content/handbook/apps/rag/index/parsing.md:15,83,129,132` — 0.5% 字符错误率行实际按 0.05% 计算（9.5%/33.0%/63.2% 与 8 字符 0.4% 对应 0.05%；0.5% 应为 63.3%/98.2%/≈100% 与 3.9%），且 line 15 的 $1-(1-0.005)^{800}=33.0\%$ 与算术不符（实为 98.2%）。 → 统一 $p_c$ 标签与公式：保留 0.5% 则重算全部数值，或统一改为 0.05% 并改 line 15 的 0.005 与 line 83 的“99.5%”为“99.95%”。
2. **[major]** `src/content/handbook/apps/rag/ann/disk.md:13,39,136,232,252,275`、`src/content/handbook/apps/rag/ann.md:68,97`、`src/content/handbook/apps/rag/ann/ivf.md:283`、`src/data/knowledge/sources.json` 的 `spann-2021` — 将 NeurIPS 2021 同行评议论文 SPANN 写成“预印本/arXiv 2021”，证据等级错误且贯穿多个页面与数据文件。 → 修正 `sources.json` 的 `venue/note`，并将正文统一改为“同行评议（NeurIPS 2021；arXiv 2021）”。
3. **[major]** `src/content/handbook/apps/rag/ann/disk.md:80,89,136,145,232,246,252,263-264,270,275` — SPANN 三数据集的维度/数据类型/内存条件被合并为“96–128 维、32 GB”：实际 SIFT1B（128-D uint8，12 KB 上限）与 SPACEV1B（100-D uint8，12 KB）约 32 GB，DEEP1B（96-D float，48 KB）约 60 GB；把 $d=128$ FP32/48 KB 称为“论文实验”与 SIFT1B 不符；line 80 的 d=128 FP32 算例也不能标作 SIFT1B 实测。 → 按数据集分列条件，并标明 5.33 GB/768 GB 等为 FP32 手算模型，不是 SIFT1B 原始数据量。
4. **[major]** `src/content/handbook/apps/rag/ann/filter.md:198` — 示例一整段重复且残留“48.6 万级? 注意：”，与正确值 4.86 万冲突。 → 删除重复句与残留文本，只保留一次 $1{,}518\times32=48{,}576$（约 4.86 万）的计算。
5. **[major]** `src/content/handbook/apps/rag/index/parsing.md:146-150,169` — 2/40 的小样本用正态近似给出 $[0\%,11.8\%]$，低估上界；Wilson 约 $[1.4\%,16.5\%]$，Clopper–Pearson 约 $[0.6\%,16.9\%]$。 → 改用 Wilson/二项精确区间，并同步误区段与自测口径。
6. **[minor，建议一并修复]** `contextual.md:154` 明确 22.9 倍对应 $N=6{,}000,C=256$（$N=8{,}192$ 时为 32 倍）；`contextual.md:138` “粗排/重排”改为“重排”；`graph.md:254` 统一 9.9 GB 与 26.8 GB 的余量口径；`chunking.md:60,68` 改为 $0\le O<L$ 并说明高重叠下的块数约定；`ivf.md:101,106,225` 补 $K^\ast=256$ 条件、修正 ADC 运算量措辞与玩具例并列问题；`disk.md:217,270` 统一 5.6→约 5.7 倍、2.26→约 2.30 TB；`filter.md:31,92` 与 `chunking.md:134` 修正错字；`parsing.md:69,176,202`/`chunking.md:180,207`/`index.md:52-53` 补 Nougat ICLR 2024、Dense X EMNLP 2024；`ann.md:23` 补“表 1”题注或改“下表”；`ann.md` 主题页压缩重复的检查数字以贴近长度目标。

## 7. 亮点与总体判断

- 可保留的优质内容：`graph` 的 HNSW 随机层采样推导、内存/构建/查询三套手算与过滤匹配率 $sM_{\max0}$ 的断连解释；`ivf` 的 IVF-PQ 存储账本、ADC 误差恒等式与候选覆盖率上界（把 recall@R 与 top-$k$ 覆盖率分开）；`filter` 的过滤成本交叉点、墓碑摊销、多租户分区对比与 400 条抽样审计；`metadata` 的哈希增量、边界漂移与删除暴露窗口；`disk` 的 SPANN 质心内存二次依赖、页缓存/Little 定律与尾延迟、更新写放大；`parsing` 的分层解析度量与 CER/A_ord/字段级传播；`chunking` 的 $P_{\mathrm{cut}}$、重叠膨胀与 SNR 双向反例。大多数来源证据等级、2024–2026 前沿覆盖与跨域边界也处理得较成熟。
- 总体判断：两个主题的框架、覆盖与绝大多数推导达到可验收水平，但当前快照不能直接验收：`parsing` 存在 1 个必须修复的数值 blocker，SPANN 来源等级与实验条件、filter 重复段落、小样本统计口径共 4 个 major 需主代理统一修复。修复上述阻断项并抽查 minor 后，建议通过验收。
- 残余风险：`CacheProbe`（2026）、`Fusion Tax`/`BM25 Wins at Scale`（2026）等极新预印本依赖检索时点，正文已按预印本/单一厂商评测条件化，后续仍应按来源更新；SPANN 的 32 GB/60 GB 与维度条件、Anthropic 的 1.02 美元/百万文档 token 等均属特定配置/厂商自报，建议在修复时保留条件注记；本报告未在目标 GPU/SSD 硬件上运行 ANN 基准，所有性能数字均为对正文算例与来源条件的复算核验，不是独立基准实测。

---
uid: app.rag.ann
kind: topic
title: 向量索引与近似最近邻
description: 从精确扫描代价出发，建立 HNSW、IVF-PQ、过滤与更新、基准评估及磁盘分层索引的知识地图，能按规模、内存、SLO 与隔离要求选择并验证 ANN 方案。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

精确最近邻每查询一次要计算 $O(Nd)$ 次距离，并把全部向量从内存扫一遍。以 768 维 FP32 为例，1,000 万条需扫 30.72 GB，1 亿条需 307.2 GB，10 亿条需 3.072 TB——规模一上来，问题从“算得慢”变成“装不下、读不完”。**近似最近邻（Approximate Nearest Neighbor, ANN）** 用可控的召回损失换取亚线性查询，构成向量检索的核心：多层图索引 HNSW、倒排文件 IVF、乘积量化 PQ 及其残差/OPQ 组合、带过滤与删除的索引，以及面向十亿级的 DiskANN/SPANN 磁盘分层结构。但 ANN 远不是“选个库就行”：同样叫 recall@k 口径可能不同，p50 好看可能 p99 崩，过滤条件与向量分布相关时后过滤会漏召回，墓碑与多租户会改变内存与安全边界，SSD 随机读与页缓存会把复杂度公式彻底改写。

本主题用五个单元回答一条主线问题：给定语料规模、维度、内存/磁盘预算、查询延迟 SLO、过滤选择性与更新率，如何选择并验证索引结构与参数？学完你应能：

1. 解释 HNSW、IVF-PQ/OPQ、DiskANN/SPANN 的数据结构、构建与查询机制、复杂度与内存/磁盘开销，并手算关键参数与成本。
2. 设计过滤检索、删除/更新与多租户隔离方案，说明权限过滤为何必须早于生成，并能为参数漂移建立抽样监控。
3. 在目标硬件与真实查询上设计等召回、留出集、含过滤/更新切片的基准，报告 recall@k、p50/p99、QPS、内存、构建/更新成本并画出帕累托曲线。
4. 区分预印本、同行评议、综述与官方文档的证据强度，说明各结论的数据、维度、召回口径、硬件与版本条件，不把单篇最佳结果当作普适规律。

## 知识树：五个单元的分工

五个单元按“内存结构 → 压缩与倒排 → 评估与基准 → 过滤与生命周期 → 磁盘分层”组织：前两单元建立两类内存索引的机制与参数；第三单元是横向评估框架，用于比较前两单元及任意组合；第四单元把过滤、删除、多租户与漂移接入；第五单元把索引扩展到 RAM 装不下的十亿级场景。下表与图 1 给出分工和依赖。

| 顺序 | 知识单元 | 核心问题 | 主要产出与不覆盖 |
| --- | --- | --- | --- |
| 1 | [图索引与 HNSW](unit:app.rag.ann.graph) | 多层图如何导航？$M$/$ef$ 如何取舍？内存与更新代价多大？ | 层采样、查询/插入伪代码、内存与构建手算、墓碑与过滤对导航的影响；不展开 IVF/PQ 与基准协议 |
| 2 | [倒排文件与乘积量化](unit:app.rag.ann.ivf) | IVF 如何用 $n_{\mathrm{list}}$/$n_{\mathrm{probe}}$ 减少扫描？PQ 如何压缩并做 ADC？ | 粗簇与扫描量、PQ 码本/码长/误差界、残差/OPQ/重排、Faiss 定位；不展开图与 SSD I/O |
| 3 | [召回、延迟、内存与基准](unit:app.rag.ann.tradeoff) | 怎样公平比较索引？recall@k、p99、QPS、内存与组合索引如何算？ | 指标与置信区间、配对比较、排队/p99、规模账本、组合召回上界、基准协议与帕累托；不重复结构推导 |
| 4 | [过滤检索、更新与删除](unit:app.rag.ann.filter) | 选择性如何改变过滤策略？墓碑、多租户、权限与监控如何做？ | 预/后过滤/过滤遍历/分区、成本交叉点、墓碑摊销、租户隔离、权限前置与抽样审计；不重复图/IVF 机制 |
| 5 | [磁盘索引与内存层级（DiskANN 与 SPANN）](unit:app.rag.ann.disk) | RAM 装不下时如何利用 SSD 与压缩导航？I/O 与尾延迟如何控制？ | Vamana 图 + PQ 导航、SPANN 质心—倒排、页缓存/Little 定律、分片副本与更新合并；不重复内存索引推导 |

阅读依赖：单元 1 与 2 可先读单元 1 再读 2；单元 3 需要 1、2 的参数与代价作输入，建议在 1、2 后立即读，可横跨 4、5 作为评估方法；单元 4 依赖 1、2 的图/簇与过滤知识；单元 5 依赖 1、2 的图导航、PQ 与内存公式，并用到单元 3 的基准与尾延迟概念。

<figure class="theory-figure">
<svg viewBox="0 0 812 240" role="img" aria-labelledby="ann-map-title ann-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="ann-map-title">向量索引与近似最近邻主题的五个单元</title>
<desc id="ann-map-desc">从左到右依次是图索引与 HNSW、倒排文件与乘积量化、召回延迟内存与基准、过滤检索更新与删除、磁盘索引与内存层级 DiskANN 与 SPANN；下方横条说明召回、延迟、内存、更新、过滤选择性、SSD 页读与尾延迟贯穿全部单元。</desc>
<defs><marker id="ann-map-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="8" y="40" width="144" height="86" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="20" y="64" font-weight="700">1 图索引 HNSW</text><text x="20" y="84" font-size="10" fill="#586779">多层图 · M/ef</text><text x="20" y="102" font-size="10" fill="#586779">内存 · 构建 · 过滤</text>
<rect x="170" y="40" width="144" height="86" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="182" y="64" font-weight="700">2 IVF 与 PQ</text><text x="182" y="84" font-size="10" fill="#586779">nlist/nprobe · m</text><text x="182" y="102" font-size="10" fill="#586779">残差 · OPQ · Faiss</text>
<rect x="332" y="40" width="144" height="86" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="344" y="64" font-weight="700">3 权衡与基准</text><text x="344" y="84" font-size="10" fill="#586779">recall@k · p99</text><text x="344" y="102" font-size="10" fill="#586779">规模 · 帕累托</text>
<rect x="494" y="40" width="144" height="86" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="506" y="64" font-weight="700">4 过滤与更新</text><text x="506" y="84" font-size="10" fill="#586779">选择性 · 墓碑</text><text x="506" y="102" font-size="10" fill="#586779">多租户 · 抽样</text>
<rect x="656" y="40" width="144" height="86" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="668" y="64" font-weight="700">5 磁盘层级</text><text x="668" y="84" font-size="10" fill="#586779">DiskANN · SPANN</text><text x="668" y="102" font-size="10" fill="#586779">页缓存 · 分片 · 合并</text>
<rect x="40" y="166" width="732" height="56" rx="8" fill="#f3f5f7" stroke="#586779" stroke-width="1.5" stroke-dasharray="6 4"/>
<text x="56" y="190" font-size="11">贯穿约束：召回—延迟—内存—构建/更新成本 · 过滤选择性 0.1%→50% · SSD 页读与尾延迟 · 权限与租户隔离</text>
<text x="56" y="210" font-size="10" fill="#586779">单元 3 的等召回基准与帕累托方法横跨 1、2、4、5；高维、过滤与更新会把内存方案推向压缩或磁盘分层</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none" marker-end="url(#ann-map-arrow)">
<path d="M152 83 H168"/><path d="M314 83 H330"/><path d="M476 83 H492"/><path d="M638 83 H654"/>
<path d="M80 126 V164"/><path d="M728 126 V164"/>
</g>
</svg>
<figcaption>图 1：前两单元给出内存图与倒排量化结构，第三单元提供跨索引基准，第四、五单元扩展到过滤生命周期与 SSD 分层。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [信息检索与 RAG 演进主线](story:app.rag) 的“核心瓶颈”阶段，ANN 是规模化的核心问题：小规模可以精确扫描；百万到千万级先用内存图与压缩倒排；亿级到十亿级走向过滤感知、压缩编码与 SSD 分层。演进不是简单的替代链：

- **内存索引成熟期（2016–2018）。** HNSW（[HNSW](source:hnsw-2016)，同行评议，IEEE TPAMI 2020）用随机层采样构建多层可导航小世界图，提供 $M$/$ef_{\mathrm{Construction}}$/$ef_{\mathrm{Search}}$ 调参框架；Faiss（[FAISS](source:faiss-2017)，同行评议，IEEE Transactions on Big Data 2021）把 IVF、PQ 与 GPU 实现工程化，推动十亿级离线搜索；ANN-Benchmarks（[ANN-Benchmarks](source:annbench-2018)，同行评议，Information Systems 2020）用标准化数据集与 recall–QPS 曲线比较算法，提醒不同方法可达可比的精度—性能权衡。
- **十亿级磁盘分层（2019–2021）。** DiskANN（[DiskANN](source:diskann-2019)，同行评议，NeurIPS 2019）用 Vamana 图、SSD 全精度向量/邻接与内存 PQ 导航，在 64 GB RAM + SSD 单机上索引 10 亿点；SPANN（[SPANN](source:spann-2021)，同行评议，NeurIPS 2021）用内存质心 + 磁盘倒排、层级均衡聚类与相对质心剪枝，在 SIFT1B（128-D uint8）、DEEP1B（96-D float）、SPACEV1B（100-D uint8）三个十亿级数据集上报告约 1 ms 达到 90% 召回（内存约 32/60 GB，非统一 32 GB）。二者把关注点从距离计算复杂度扩展到随机 I/O、页缓存与合并。
- **过滤、生命周期与评估（2023–2026）。** 2025 年过滤 ANN 综述（[Filtered ANN Survey](source:filtered-ann-survey-2025)，综述/预印本）系统梳理向量—标量混合查询的定义、指标冲突、剪枝分类与查询难度；Faiss wiki（[Faiss wiki](source:faiss-wiki)，官方文档，2025 快照）持续更新索引选型、HNSW 内存估算、训练样本与大规模磁盘 IVF 案例。生产问题——选择性、墓碑/重建、多租户隔离、权限前置、参数漂移与基准过拟合——成为与算法同等重要的主线，详见 [过滤检索、更新与删除](unit:app.rag.ann.filter) 与 [召回、延迟、内存与基准](unit:app.rag.ann.tradeoff)。

## 先修、关联与岗位路线

硬先修是 [算法、数据结构与复杂度](topic:fnd.eng.algorithms)（图、优先队列、$k$-means、复杂度）与 [稠密检索与表示](topic:app.rag.dense)（向量表示、内积/余弦/L2 与嵌入模型）；没有距离与向量基础，就无法理解 $M$/$ef$ 或 PQ 码本的取舍。关联主题按职责分工：

- **检索与排序**：[信息检索基础](topic:app.rag.ir) 提供 BM25 与评估传统；[重排与学习排序](topic:app.rag.rerank) 衔接候选重排与多阶段管线；[检索与 RAG 评估](topic:app.rag.eval) 讲端到端效用与指标，本主题只负责索引层评估与基准方法。
- **生产与系统**：[生产化与治理](topic:app.rag.production) 讲索引生命周期、权限传播、缓存、删除与安全；[存储层次与数据供给](topic:sys.hw.storage) 讲页缓存、SSD 与文件系统；[服务指标、调度与容量](topic:sys.inf.serving) 讲排队、并发与 SLO。本主题只把它们与 ANN 参数/成本/过滤/I/O 连接，不重复系统实现。
- **边界声明**：向量数据库系统概念（集合/命名空间管理、事务、一致性、备份、多租户产品原语）归 [生产化与治理](topic:app.rag.production)；嵌入模型选型与训练归 [稠密检索与表示](topic:app.rag.dense)；图算法、$k$-means 与复杂度基础归 [算法、数据结构与复杂度](topic:fnd.eng.algorithms)；OS 页缓存与存储设备细节归 [存储层次与数据供给](topic:sys.hw.storage)；GPU 内核与显存体系归 [GPU 架构与性能模型](topic:sys.hw.gpu) 与推理服务相关主题。本主题聚焦索引结构与参数、过滤/更新策略、基准方法及磁盘分层。

岗位路径上，[RAG 与搜索算法工程师](path:rag-search) 把 ANN 选型、召回/过滤与基准作为核心阶段；[推理优化工程师](path:inference) 在应用侧性能预算中需要理解 ANN 延迟、内存/IO 与并发影响；[LLM 应用工程师](path:llm-app) 需要据此做成本与效果权衡、不把索引指标当作答案质量。搜索岗更重算法、过滤与离线基准，推理优化岗更重延迟/吞吐/容量与硬件，LLM 应用岗更重端到端预算与治理。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1 → 2 → 3 → 4 → 5 阅读。先用 HNSW 掌握图导航、$M$/$ef$ 与内存公式；再用 IVF-PQ 掌握压缩、ADC、残差/OPQ 与重排召回上界；接着用基准单元掌握 recall@k 的统计口径、p99/QPS、规模账本与帕累托选型；然后读过滤/更新/多租户与权限前置；最后进入 DiskANN/SPANN 的 SSD 分层与 I/O 模型。

**路线 B（线上问题诊断）**：召回不够 → 先分清是否过滤/墓碑/量化/参数/嵌入模型变化（[过滤检索、更新与删除](unit:app.rag.ann.filter)、[倒排文件与乘积量化](unit:app.rag.ann.ivf)、[稠密检索与表示](topic:app.rag.dense)）；延迟高或 p99 差 → 查内存/带宽、候选扫描、排队/并发、页读与过滤切片（[召回、延迟、内存与基准](unit:app.rag.ann.tradeoff)、[磁盘索引与内存层级](unit:app.rag.ann.disk)）；内存不够 → 估算原始向量、邻接/码字、重排与副本，决定压缩/分片/磁盘；出现越权或残留 → 查租户隔离、权限过滤是否早于生成、缓存与日志是否清理（[生产化与治理](topic:app.rag.production)、第 4 单元）。

**路线 C（研究复现 / 选型评审）**：对每个数字追问数据集、维度、嵌入模型、召回定义/目标、$k$、内存、硬件/线程/批量、参数网格、库版本与是否重排；区分同行评议、预印本、综述与官方文档，把论文最佳结果当待验证假设。

可观察成果：① 能对任意规模/维度写出向量与索引的内存、磁盘、I/O 与距离计算账本；② 能为给定 SLO、过滤与更新要求选择 HNSW/IVF-PQ/过滤策略/磁盘方案，并给出参数起点与失效条件；③ 能设计留出集、等召回、带置信区间与过滤切片的基准，识别过拟合与条件缺失；④ 能把检索指标与端到端 RAG 效用分开评测，明确边界与交接主题。

## 研究前沿与开放问题

当前前沿集中在四组带条件的问题：

- **过滤混合查询的统一评估。** 2025 年综述（[Filtered ANN Survey](source:filtered-ann-survey-2025)，综述/预印本，arXiv:2505.06501）指出过滤 ANN 此前缺乏统一定义，selectivity 等指标在不同论文中口径甚至相反，算法分类与查询难度分析不足；该文形式化混合数据集/查询与指标，提出以剪枝为中心的分类，并分析数据—查询分布对难度的影响。开放问题包括：过滤与向量分布相关时的基准设计、低匹配率下的过滤感知索引、过滤与删除/租户/权限的联合设计；尚无公认的标准基准。
- **过滤、更新与权限场景下的索引寿命。** 生产系统需要持续插入、删除、权限撤销与多租户隔离，但主流评估多基于静态、无过滤数据；墓碑/合并、图修复、跨租户隔离、清空权限缓存与抽样召回监控仍缺少统一方法。2025 综述把评估一致性、基准与查询难度列为核心缺口；[Faiss wiki](source:faiss-wiki)（官方文档，2025 快照）也显示 HNSW 等实现本身不支持移除向量，删除需工程化解决。
- **磁盘与硬件层级。** DiskANN（同行评议，NeurIPS 2019）与 SPANN（同行评议，NeurIPS 2021）证明了 SSD 分层的可行性，但今天的高维向量（768/1024/4096 维）、更低比特量化、GPU/异构内存、SSD 队列与页大小、后台合并与尾延迟下的最优布局仍无统一答案；SPANN 的质心内存对维度的二次依赖与 DiskANN 记录是否跨页都是实际约束，需要按目标环境重算与压测 [DiskANN](source:diskann-2019)；[SPANN](source:spann-2021)。
- **从召回指标到端到端效用与自动化。** recall@k 与业务答案质量并不总高相关，检索评估需与重排、上下文、生成与引用质量一起看（见 [检索与 RAG 评估](topic:app.rag.eval) 与 [重排与学习排序](topic:app.rag.rerank)）；在给定召回目标、SLO、过滤分布与更新率下自动选索引/参数/分片，以及基准过拟合、数据分布漂移与统计置信度，都是开放问题。对单篇论文或单基准的最佳点，应保留条件并复测，不能当长期普适事实。

## 单元阅读顺序与检查方式

1. [图索引与 HNSW](unit:app.rag.ann.graph)：复算 1,000 万条 768 维 FP32 的内存（35.25 GB 超出 32 GiB）、$ef_S$ 32→256 的距离计算与访存、$ef_C$ 对构建的影响，解释 $sM_{\max0}$ 为何让低匹配率图断连，以及墓碑/重建与过滤导航的失效。
2. [倒排文件与乘积量化](unit:app.rag.ann.ivf)：手算 1 亿条的 $m$=8/16/48 内存与压缩比、Flat 粗扫占比（约 87%）、ADC 玩具例子与误差界、重排的候选覆盖率上界（$r_{\mathrm{cand}}(R,k)$，区别于 recall@R）和 Faiss 分档。
3. [召回、延迟、内存与基准](unit:app.rag.ann.tradeoff)：复算 recall 置信区间与配对检验、32 GiB 下不同方案内存、M/M/1 与 Little 定律、分片/规模账本、组合召回上界，写出防过拟合的基准协议。
4. [过滤检索、更新与删除](unit:app.rag.ann.filter)：手算后过滤/预过滤交叉点约 0.57%、墓碑候选膨胀与 20% 墓碑的重建摊销（约 3.6 ms/条）、10,000 租户与 10 租户的共享/分区比较、每切片 400 条审计的置信宽度，说明权限过滤必须早于生成。
5. [磁盘索引与内存层级（DiskANN 与 SPANN）](unit:app.rag.ann.disk)：手算 10 亿条 768 维的 SSD 容量（约 3.328 TB）与一页记录边界、页缓存/并行/吞吐上界、SPANN 128 维与 768 维的质心内存和页读、8/16 分片的尾延迟放大与更新合并写放大。

检查方式：给定语料规模、维度、内存与 SSD、召回目标、p99/QPS SLO、过滤匹配率与更新率，能否在十分钟内写出容量、页读/候选扫描、过滤成本、重建摊销与风险点，并选择满足约束的起点参数与验证计划？对“加了过滤后召回下降”“扩到 1,000 万条后内存不足或 p99 升高”“删除后仍搜到旧文档”等现象，能否按图/倒排/过滤/墓碑/缓存/磁盘顺序定位并给出可观测指标？完成标准是能独立复算五个单元的全部手算示例，说明每个数字的数据、维度、硬件、召回口径与版本前提，并清楚交接给生产治理、嵌入表示、评估与存储层次等边界主题。

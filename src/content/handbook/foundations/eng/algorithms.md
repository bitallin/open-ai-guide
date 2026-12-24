---
uid: fnd.eng.algorithms
kind: topic
title: 算法、数据结构与复杂度
description: 建立复杂度分析、数据结构、排序与动态规划、图算法与概率数据结构的统一语言，并导航四个知识单元的学习路线、边界与前沿。
order: 2
reviewed: "2026-12-23"
status: published
---

## 模块问题与学习目标

同一段代码在小规模演示中几乎瞬间完成，规模扩大一百倍后可能慢到不可用：一个 $10^8$ 参数的优化器步骤涉及数十亿次浮点运算，向量库对千万条记录的检索需要亚线性检索结构，训练数据管道要对 TB 级文件排序与去重，依赖调度器必须判断任务图是否存在环。**“代码能跑”不等于“规模扩大后仍然可解释”**。本模块提供一种可迁移的语言，用来回答三个问题：资源消耗如何随输入规模增长；选择哪种数据结构与算法能在时间、空间和 I/O 上匹配问题结构；当精确最优不可行时，如何用期望保证、近似比或概率保证换取可接受的代价。

本模块不教 Python 语法、操作系统机制或某个数据库产品，而是训练**复杂度建模与结构选择**能力。学完本模块，你应能

- 用 $O$、$\Omega$、$\Theta$、摊还与期望复杂度的严格定义分析一段代码，并说明结论依赖的计算模型与输入条件；
- 根据访问模式、有序性、动态性与内存布局，在数组、哈希表、平衡树、B+ 树与堆之间做出有理由的选择；
- 独立推导排序下界、主定理、动态规划状态转移、哈希期望代价、最短路/最小生成树/最大流的不变量与近似比；
- 识别概率数据结构与近似算法的误报、错误界与失效模式，判断何时不能用它们替代精确结果；
- 把算法分析连接到存储层次、系统资源与模型系统中的真实瓶颈，而不是停留在渐近记号。

## 知识树与单元分工

四个单元按“分析语言 → 基础容器 → 算法范式 → 图与概率结构”递进。单元 1 提供统一的代价语言；单元 2 给出后续所有算法依赖的容器；单元 3 把分治与动态规划变成设计范式；单元 4 将复杂度视角扩展到图网络、外部存储与随机化数据结构。

<figure class="theory-figure">
<svg viewBox="0 0 760 210" role="img" aria-labelledby="algo-tree-title algo-tree-desc" xmlns="http://www.w3.org/2000/svg">
<title id="algo-tree-title">算法主题四个单元的知识依赖</title>
<desc id="algo-tree-desc">从左到右四个方框依次为渐近分析与复杂度类别、数组哈希树与堆、排序分治与动态规划、图算法与概率数据结构，箭头表示前者为后者提供分析工具或容器。</desc>
<defs><marker id="algo-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="14" fill="#152234">
<rect x="16" y="55" width="164" height="98" rx="10" fill="#eef5f3" stroke="#057465" stroke-width="1.5"/>
<text x="98" y="88" text-anchor="middle" font-weight="600">1 渐近分析</text>
<text x="98" y="110" text-anchor="middle">O/Ω/Θ · 主定理</text>
<text x="98" y="130" text-anchor="middle">摊还 · P/NP</text>
<rect x="208" y="55" width="164" height="98" rx="10" fill="#f2f5f8" stroke="#5b7086" stroke-width="1.5"/>
<text x="290" y="88" text-anchor="middle" font-weight="600">2 数据结构</text>
<text x="290" y="110" text-anchor="middle">数组 · 哈希 · 树 · 堆</text>
<text x="290" y="130" text-anchor="middle">扩容 · 冲突 · 布局</text>
<rect x="400" y="55" width="164" height="98" rx="10" fill="#f2f5f8" stroke="#5b7086" stroke-width="1.5"/>
<text x="482" y="88" text-anchor="middle" font-weight="600">3 排序与 DP</text>
<text x="482" y="110" text-anchor="middle">下界 · 分治 · 状态设计</text>
<text x="482" y="130" text-anchor="middle">Timsort · 外部排序</text>
<rect x="592" y="55" width="152" height="98" rx="10" fill="#eef5f3" stroke="#057465" stroke-width="1.5"/>
<text x="668" y="88" text-anchor="middle" font-weight="600">4 图与概率结构</text>
<text x="668" y="110" text-anchor="middle">最短路 · 流 · CSR</text>
<text x="668" y="130" text-anchor="middle">Bloom · LSH · 近似</text>
</g>
<g stroke="#586779" stroke-width="2" marker-end="url(#algo-arrow)">
<line x1="182" y1="104" x2="204" y2="104"/>
<line x1="374" y1="104" x2="396" y2="104"/>
<line x1="566" y1="104" x2="588" y2="104"/>
</g>
<path d="M290 158 C 290 190, 668 190, 668 158" fill="none" stroke="#8aa0b3" stroke-width="1.5" stroke-dasharray="5 4"/>
<text x="480" y="198" text-anchor="middle" fill="#586779" font-size="12" font-family="sans-serif">堆/并查集/邻接表贯穿图算法；概率分析贯穿哈希与草图</text>
</svg>
<figcaption>

图 1：四个单元的知识依赖。箭头是主要阅读顺序，虚线表示底层容器与概率工具在后续单元中被反复复用。

</figcaption>
</figure>

| 顺序 | 知识单元 | 核心问题 | 主要产出 |
| --- | --- | --- | --- |
| 1 | [渐近分析、递归式与复杂度类别](unit:fnd.eng.algorithms.asymptotics) | 如何比较算法在规模增长时的增长率？ | 最好/最坏/平均/摊还/期望的区分、主定理条件、RAM 与位复杂度、P/NP/NP-complete/NP-hard 与归约 |
| 2 | [数组、哈希表、树与堆](unit:fnd.eng.algorithms.data-structures) | 同一操作在不同容器上为何有不同常数与最坏情况？ | 动态数组摊还、哈希冲突与对抗输入、BST/平衡树、B 树与 B+ 树、二叉堆建堆、缓存与内存布局 |
| 3 | [排序、分治与动态规划](unit:fnd.eng.algorithms.sorting-dp) | 如何证明比较排序下界、在分治与 DP 间设计状态？ | 决策树下界、快速/归并/堆排序、计数与基数排序、Timsort、外部多路归并、最优子结构、记忆化与空间压缩、伪多项式边界 |
| 4 | [图算法、图存储与概率数据结构](unit:fnd.eng.algorithms.graph-approximation) | 图上遍历、最短路、生成树、流如何实现？概率结构换来了什么？ | BFS/DFS/拓扑序/SCC、Dijkstra/Bellman–Ford/A*、MST 与并查集、Ford–Fulkerson/Dinic、邻接表/CSR、Bloom/LSH/Count-Min/HyperLogLog、近似比与 PTAS |

为何不把“图论基础”放在本模块：图、连通性、割、树与匹配的数学定义和基本定理归 [离散数学、图论与组合](topic:fnd.math.discrete)，其 [图表示、遍历与连通性](unit:fnd.math.discrete.graphs) 与 [最短路径、匹配与组合优化](unit:fnd.math.discrete.graph-algos) 给出严格对象与证明；本模块的单元 4 重点回答**怎么实现、用什么存储、复杂度常数与随机化保证如何影响工程选择**。同理，操作系统对队列、页表、文件系统索引的系统级应用归 [操作系统、内存与并发](topic:fnd.eng.os)，不在这里重复。

## 在技术演进主线中的位置

本模块对应 [编程与计算基础演进主线](story:fnd.eng) 的“问题背景—理论基础—早期方法—技术突破”四段：

- **问题背景**：早期数值计算直接用 Fortran/C 面对内存与指令，算法复杂度（如矩阵乘、排序、图遍历）决定实验是否可行。人们发现：在规模变大时，选错算法比优化常数更致命，于是需要独立于具体机器的增长阶语言。
- **理论基础**：RAM 模型、主定理、摊还分析、NP 完全性与归约，以及 Dijkstra、Bellman–Ford、Kruskal/Prim、Ford–Fulkerson 等算法在 20 世纪 50—70 年代成形，形成“问题归约—复杂度分类—算法设计”的教材体系（[Algorithms](source:algs4)、[MIT 6.006](source:mit6006)）。这些理论依赖抽象机器模型，真实硬件的缓存、磁盘与并行性会使常数和 I/O 行为偏离模型。
- **早期方法**：脚本语言与标准库把哈希表、平衡树、堆封装成容器：Python 的 `list`、`dict`、`set` 与 `heapq` 让原型开发变快，但也使许多人对“$O(1)$ 平均查找”与“列表任意位置插入”产生误解（[Python TimeComplexity](source:python-timecomplexity)）。工程实践中，基准测试开始取代纯渐近比较。
- **技术突破**：数据规模超过内存与单机后，缓存友好布局、外部排序、CSR 存储、布隆过滤器与局部敏感哈希成为向量检索与数据处理的工程基础；GPU 上的 IO 感知算法进一步把“内存层次中的搬运次数”纳入复杂度分析，而不只是数算术操作（[FlashAttention on a Napkin](source:flash-attention-napkin-2024)）。

## 先修与跨领域关联

本模块的硬先修是 [离散数学、图论与组合](topic:fnd.math.discrete)：计数与概率方法用于哈希冲突、Bloom/LSH 误报率和排序下界；集合、关系、图与归纳用于并查集、遍历和正确性证明。若对对数、求和与渐近极限不熟，可回看 [排列组合与概率计数](unit:fnd.math.discrete.counting)。

| 关联主题/路径 | 关系 | 本模块提供的内容与边界 |
| --- | --- | --- |
| [离散数学、图论与组合](topic:fnd.math.discrete) | 硬先修 | 提供图、割、匹配、流与 NP 完全性的数学定义和证明；本模块侧重实现、存储、常数与概率结构，不重复基础定理证明 |
| [操作系统、内存与并发](topic:fnd.eng.os) | 软关联 | 进程调度队列、页表/文件系统索引、I/O 调度使用本模块的容器与复杂度语言；虚拟内存、TLB、缺页与 `fsync` 机制归 OS |
| [数值计算与性能基础](topic:fnd.eng.hpc) | 软关联 | 缓存层次、浮点误差、BLAS 分块与 Roofline 延伸本模块的“复杂度之外的常数与带宽”；本模块只到数据布局与访问模式的基本直觉 |
| [Python、软件工程与实验工具](topic:fnd.eng.python) | 软关联 | 本模块使用 Python 容器复杂度作为例子；对象模型、GIL、类型与测试工程归 Python 主题 |
| [向量索引与近似最近邻](topic:app.rag.ann) | 应用方向 | 本模块提供 LSH、概率论与图存储基础；HNSW/IVF/PQ 等索引工程、召回评测与过滤检索归该主题 |
| [数据预处理与加载系统](topic:sys.train.data) | 应用方向 | 外部排序、去重、哈希分片与流式草图是数据管道的算法底座；系统框架、I/O 并发与数据配比归系统主题 |
| [数学与 AI 基础理论路径](path:foundations) | 岗位路径 | 作为数学、预训练、数据与推理等方向的先修或核心阶段 |

## 学习路线与学习成果

**路线 A（零基础，建立完整语言）**：按顺序 1 → 2 → 3 → 4 学习。每单元先读“为什么”与定义，独立推导一条主结论并复算手算示例，再完成自测。配合 [Algorithms](source:algs4) 的章节练习与 [MIT 6.006](source:mit6006) 的课程讲解。

**路线 B（已有编程经验，面向模型系统）**：先读单元 1 的摊还/期望/主定理与单元 2 的哈希、堆、缓存布局，随后直接进入单元 3 的排序稳定性与 DP 状态设计、单元 4 的 CSR、最短路与 LSH。遇到图论定义与证明，回查 [图表示、遍历与连通性](unit:fnd.math.discrete.graphs) 与 [最短路径、匹配与组合优化](unit:fnd.math.discrete.graph-algos)。

**路线 C（研究入门，关注边界）**：重点掌握单元 1 的位复杂度与随机算法、单元 3 的伪多项式与 NP-hard 边界、单元 4 的近似比/PTAS、概率结构的错误界与外部存储模型；再把它们与 [图神经网络](unit:fnd.dl.gnn.message-passing) 或 [结构化 RAG](topic:app.rag.structured) 中的图与检索结构对照。

可观察的学习成果：

1. **推导**：能从定义证明主定理三类情形、动态数组摊还、哈希链期望查找代价、Dijkstra/Bellman–Ford 不变量、DP 最优子结构、Bloom 误报率与顶点覆盖 2-近似。
2. **计算**：能给定小规模图、数组、哈希表、DP 表格手算运行过程与中间量，并说明每一步依据。
3. **选择**：能根据稀疏度、有序操作、更新频率、内存层次与错误容忍度，在邻接表/CSR/矩阵、哈希/平衡树/B+ 树、精确/近似/概率算法之间做可验证的取舍。
4. **诊断**：能识别“平均 $O(1)$ 被当成最坏 $O(1)$”“摊还等同于平均”“DP 总是多项式”“近似比等于实际误差”“Bloom 没有误报”等错误，并构造反例。

检查方式：完成每单元的自测与手算；用 `node scripts/theory-report.mjs` 检查本主题正文的结构指标与来源链接；对实现的算法使用小规模随机数据对拍，并记录输入规模与耗时而非只看渐近记号。

## 研究前沿与开放问题

算法与复杂度的经典理论高度成熟，但“真实机器上的算法”在 2024 年后仍是活跃研究方向。以下工作均来自已核验的来源条目，并区分证据性质：

- **IO 感知的算法分析**：2024 年 arXiv 预印本 [FlashAttention on a Napkin](source:flash-attention-napkin-2024) 用图示方式分析深度学习中 attention 的 IO 感知执行，把内存层次间的数据搬运纳入代价核算。这提示传统 RAM 模型只数算术操作可能严重误判；如何为 GPU/加速器建立统一、可验证且不依赖具体核函数的复杂度模型仍是开放问题（见 [数值计算与性能基础](topic:fnd.eng.hpc)）。
- **长上下文推理的内存墙**：2026 年 arXiv 预印本 SoK [The KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026) 将长上下文 LLM 推理重新表述为受内存带宽约束的问题，并归纳量化、驱逐、分页与分层等方法。它连接了数据结构中的分页/缓存替换与算法复杂度中的访存代价；跨硬件与负载的预测、质量—带宽统一评测仍无定论。
- **LLM 推理与问题复杂度的经验边界**：2025 年 arXiv 预印本 [The Illusion of Thinking](source:illusion-thinking-2025)（Apple）报告推理模型在多类组合问题复杂度上升时性能退化，引发“是否真正执行算法”的讨论；该工作的任务设计与可迁移性存在方法论争议，不能当作关于模型能力的定论。一个开放问题是：模型在何种任务上真正实现了类似 DP/搜索的算法，何时只是模式回忆？这反过来为算法教学提供测试案例（见 [排序、分治与动态规划](unit:fnd.eng.algorithms.sorting-dp)）。
- **概率数据结构与学习型索引**：布隆过滤器、Count-Min Sketch、HyperLogLog 与 LSH 的经典误差界仍是工程基础，但面对自适应/对抗输入、可合并流式统计、以及基于学习的索引结构，如何在最坏情况与分布假设下给出可验证保证，仍有大量开放问题。

## 单元阅读顺序与检查方式

1. [渐近分析、递归式与复杂度类别](unit:fnd.eng.algorithms.asymptotics)（order 1）——建立语言。检查：能写出 $O/\Omega/\Theta$ 的量词定义；手算 $T(n)=2T(n/2)+n$ 的递归树与二进制计数器摊还；解释 P、NP、NP-complete、NP-hard 的区别。
2. [数组、哈希表、树与堆](unit:fnd.eng.algorithms.data-structures)（order 2）——容器选择。检查：推导动态数组摊还与哈希链期望代价；手算建堆过程；说明 B+ 树为何适合范围查询、指针追逐为何慢。
3. [排序、分治与动态规划](unit:fnd.eng.algorithms.sorting-dp)（order 3）——算法范式。检查：证明比较排序下界；手算快排分区与 0/1 背包表；解释 Timsort 自适应、外部多路归并与伪多项式边界。
4. [图算法、图存储与概率数据结构](unit:fnd.eng.algorithms.graph-approximation)（order 4）——网络与概率工具。检查：手算 Dijkstra/Bellman–Ford 反例、最大流与 Bloom 误报率；比较邻接表/CSR/矩阵；推导顶点覆盖近似比与 LSH banding 概率。

**回看与跳读。** 单元 2 的哈希期望与堆、单元 1 的摊还/主定理会在单元 3—4 反复出现；若卡在“为什么这个复杂度成立”，先回对应定义和反例，而不是背结论。读完四单元后，用 [离散数学、图论与组合](topic:fnd.math.discrete) 的证明补理论严谨性，用 [Python、软件工程与实验工具](topic:fnd.eng.python) 的基准与测试把结论落到可复现实验。

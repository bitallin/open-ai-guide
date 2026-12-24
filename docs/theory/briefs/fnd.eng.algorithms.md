# 写作简报 · 算法、数据结构与复杂度

- 主题 ID：`fnd.eng.algorithms`
- 所属方向：`fnd.eng` · 编程与计算基础
- 主题页文件：`src/content/handbook/foundations/eng/algorithms.md`
- 单元目录：`src/content/handbook/foundations/eng/algorithms/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.math.discrete
- 相关主题：app.rag.ann, fnd.eng.os, sys.train.data
- 方向调研笔记：`docs/theory/research/fnd.eng.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

算法与数据结构决定程序在时间、内存与 I/O 上的扩展性，也是理解优化器、索引与调度器的基础。本主题覆盖渐近复杂度、数组/哈希/树/堆、排序与分治、图算法与概率数据结构、动态规划，以及摊还分析与缓存友好的数据布局。

## 本模块知识单元（按顺序写独立文件）

### 1. 渐近分析、递归式与复杂度类别（`fnd.eng.algorithms.asymptotics`）
- 文件：`src/content/handbook/foundations/eng/algorithms/asymptotics.md`
- order：1
- 摘要：渐近记号忽略常数与低阶项，描述输入规模增长时的资源增长率。递归式可用主定理求解，摊还分析解释单次操作的最坏与序列平均差异，复杂性类别界定可解性边界。
- 必须覆盖的要点：
  - O、Ω、Θ 的定义与最好/最坏/平均情况分析
  - 递归式与主定理的适用条件
  - 摊还分析（势能法）作为分析技术而非输入分布
  - P、NP、NP-complete、NP-hard 与归约边界；P vs NP 开放
  - RAM/字模型、位复杂度与随机算法的期望复杂度
- 绑定来源 ID：mit6006、algs4

### 2. 数组、哈希表、树与堆（`fnd.eng.algorithms.data-structures`）
- 文件：`src/content/handbook/foundations/eng/algorithms/data-structures.md`
- order：2
- 摘要：数组提供随机访问与缓存友好遍历，哈希表提供期望 O(1) 查找，平衡树支持有序操作，堆实现优先队列。不同结构的扩容、冲突处理与内存布局决定实际性能。
- 必须覆盖的要点：
  - 动态数组扩容、摊还 O(1) 追加与连续布局
  - 哈希冲突、开放定址聚集、对抗性哈希与最坏情况
  - 二叉搜索树、平衡树、B 树与 B+ 树
  - 二叉堆、建堆 O(n) 与优先队列
  - 指针追逐、缓存行与内存布局对常数的影响
- 绑定来源 ID：algs4、python-timecomplexity

### 3. 排序、分治与动态规划（`fnd.eng.algorithms.sorting-dp`）
- 文件：`src/content/handbook/foundations/eng/algorithms/sorting-dp.md`
- order：3
- 摘要：比较排序存在 Ω(n log n) 下界，快速排序、归并排序与堆排序在常数与稳定性上取舍。动态规划通过最优子结构与重叠子问题避免指数枚举，状态设计是核心难点。
- 必须覆盖的要点：
  - 比较排序下界、计数/基数排序前提与 Timsort（自适应、稳定）
  - 快速排序、归并排序、堆排序的复杂度与稳定性
  - 分治策略、主定理与外部排序的多路归并
  - 最优子结构、状态定义、记忆化 vs 表格与空间压缩
  - 状态数×转移代价分析、伪多项式与 NP-hard 边界
- 绑定来源 ID：mit6006、algs4

### 4. 图算法、图存储与概率数据结构（`fnd.eng.algorithms.graph-approximation`）
- 文件：`src/content/handbook/foundations/eng/algorithms/graph-approximation.md`
- order：4
- 摘要：图遍历支撑拓扑排序与连通性，Dijkstra/Bellman-Ford 与最小生成树解决加权网络问题；邻接表/CSR/邻接矩阵的表示影响实际代价。布隆过滤器与局部敏感哈希用概率换空间与速度，是向量检索与去重的工程基础；近似算法比与 PTAS 属于算法设计拓展。
- 必须覆盖的要点：
  - BFS/DFS、拓扑排序、强连通分量与连通分量
  - Dijkstra、Bellman–Ford、负权/负环与 A*
  - 最小生成树、并查集、最大流（Ford–Fulkerson/Dinic）
  - 邻接表/邻接矩阵/CSR 与缓存友好性
  - 布隆过滤器、LSH、HyperLogLog/Count-Min Sketch 与误报率
- 绑定来源 ID：algs4、mit6006

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `algs4` · book · 2011 · Algorithms (4th ed.) — Robert Sedgewick, Kevin Wayne；教材；数据结构、排序、图算法与配套实现 https://algs4.cs.princeton.edu/home/
- `mit6006` · course · 2020 · MIT 6.006: Introduction to Algorithms — MIT OpenCourseWare；课程；复杂度、数据结构、图算法与动态规划 https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/
- `python-timecomplexity` · docs · 2025 · TimeComplexity — Python Wiki；官方 Wiki；list/dict/set 操作的摊还复杂度 https://wiki.python.org/moin/TimeComplexity

单元绑定来源：
- `algs4` · book · 2011 · Algorithms (4th ed.) — Robert Sedgewick, Kevin Wayne；教材；数据结构、排序、图算法与配套实现 https://algs4.cs.princeton.edu/home/
- `mit6006` · course · 2020 · MIT 6.006: Introduction to Algorithms — MIT OpenCourseWare；课程；复杂度、数据结构、图算法与动态规划 https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/
- `python-timecomplexity` · docs · 2025 · TimeComplexity — Python Wiki；官方 Wiki；list/dict/set 操作的摊还复杂度 https://wiki.python.org/moin/TimeComplexity

## 技术演进上下文

- 阶段「问题背景」：早期科学计算以 Fortran/C 与数值线性代数为主，算法复杂度与内存布局决定可行性。操作系统提供进程、虚拟内存与文件抽象，研究者开始编写可复用数值库。（局限：编程抽象与数值计算分离，实验难以复现与共享。）
- 阶段「理论基础」：复杂度分析、虚拟内存、并发同步与分布式一致性为系统设计提供理论工具。CAP、复制与共识刻画多副本系统的取舍，事务与隔离级别定义数据库的正确性边界。（局限：这些理论常依赖抽象模型，真实硬件、网络与故障模式使其假设失效。）
- 阶段「早期方法」：Python/NumPy 与脚本化实验降低了原型成本，Git 与测试工具开始用于科研协作。数据以文件与关系数据库组织，模型训练多为单机 CPU 与手工特征。（局限：解释执行与 Python 循环性能差，大规模计算与实验管理迅速成为瓶颈。）
- 阶段「技术突破」：NumPy 向量化、自动微分框架（如 PyTorch）与 GPU 加速让张量计算和反向传播自动完成；混合精度与数据并行进一步扩展吞吐，Jupyter/实验管理工具改变研究流程。（局限：框架抽象隐藏了性能细节，显存、数值稳定性与调试难度成为新成本。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：先修知识
- 大模型数据工程师（`data`）：先修知识
- 强化学习工程师（`rl`）：先修知识
- 多模态算法工程师（`multimodal`）：先修知识
- AI Infra 工程师（`ai-infra`）：核心阶段 · 硬件、内存与网络基础
- 推理优化工程师（`inference`）：进阶 · 编译、量化与显存
- RAG 与搜索算法工程师（`rag-search`）：先修知识
- Agent 应用工程师（`agent-app`）：先修知识
- Agent Infra 工程师（`agent-infra`）：进阶 · 分布式存储与调度
- 具身智能算法工程师（`embodied`）：先修知识
- 数学与 AI 基础理论（`foundations`）：核心阶段 · 数学语言与计算基础

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。

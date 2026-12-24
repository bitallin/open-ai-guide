# 写作简报 · 离散数学、图论与组合

- 主题 ID：`fnd.math.discrete`
- 所属方向：`fnd.math` · 数学基础
- 主题页文件：`src/content/handbook/foundations/math/discrete.md`
- 单元目录：`src/content/handbook/foundations/math/discrete/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：无
- 相关主题：fnd.eng.algorithms, app.rag.structured, agt.found.search
- 方向调研笔记：`docs/theory/research/fnd.math.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

离散数学提供计数、逻辑、关系与图结构的语言，是算法分析、概率图模型、注意力掩码、知识图谱与组合搜索的基础。本主题覆盖集合与逻辑、组合计数、图的表示与遍历、最短路/生成树/匹配及计算复杂性边界。

## 本模块知识单元（按顺序写独立文件）

### 1. 集合、关系与逻辑（`fnd.math.discrete.logic-relations`）
- 文件：`src/content/handbook/foundations/math/discrete/logic-relations.md`
- order：1
- 摘要：集合与关系描述对象的组织方式，命题逻辑与量词提供精确推理语言。归纳法与结构递归是证明算法正确性、递推式与语言性质的基本手段。
- 必须覆盖的要点：
  - 集合运算、幂集、笛卡尔积与函数映射
  - 等价关系、偏序与拓扑排序的数学基础
  - 命题逻辑联结词、量词与德摩根定律
  - 数学归纳法与结构归纳证明
- 绑定来源 ID：mit6006

### 2. 排列组合与概率计数（`fnd.math.discrete.counting`）
- 文件：`src/content/handbook/foundations/math/discrete/counting.md`
- order：2
- 摘要：组合计数回答“有多少种可能”，是算法复杂度下界、概率模型与随机化分析的前提。排列、组合、容斥与鸽巢原理常与概率计数配合使用。
- 必须覆盖的要点：
  - 加法/乘法原理与排列、组合公式
  - 容斥原理与补集计数及重复计数处理
  - 鸽巢原理及其在哈希冲突中的应用
  - 递推关系与生成函数的计数方法
- 绑定来源 ID：mit6006

### 3. 图表示、遍历与连通性（`fnd.math.discrete.graphs`）
- 文件：`src/content/handbook/foundations/math/discrete/graphs.md`
- order：3
- 摘要：图由顶点与边组成，可表示依赖、词序列、计算图与知识结构。邻接表/矩阵的存储选择影响复杂度，BFS/DFS 揭示可达性、环与拓扑序。
- 必须覆盖的要点：
  - 有向/无向图、加权图与邻接表/矩阵权衡
  - BFS/DFS 的遍历顺序与连通分量
  - DAG、拓扑排序与环检测
  - 树、森林、生成树与割的概念
- 绑定来源 ID：algs4、mit6006

### 4. 最短路径、匹配与组合优化（`fnd.math.discrete.graph-algos`）
- 文件：`src/content/handbook/foundations/math/discrete/graph-algos.md`
- order：4
- 摘要：图上最短路、最小生成树与最大流是组合优化的核心问题，许多机器学习与系统问题可化为图算法。理解贪心与动态规划在此类问题中的适用条件与局限很重要。
- 必须覆盖的要点：
  - Dijkstra、Bellman-Ford 与负权环
  - Kruskal/Prim 最小生成树与并查集
  - 最大流、最小割与二部图匹配
  - 图着色、旅行商与 NP 完全性边界
- 绑定来源 ID：algs4、mit6006

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `algs4` · book · 2011 · Algorithms (4th ed.) — Robert Sedgewick, Kevin Wayne；教材；数据结构、排序、图算法与配套实现 https://algs4.cs.princeton.edu/home/
- `mit6006` · course · 2020 · MIT 6.006: Introduction to Algorithms — MIT OpenCourseWare；课程；复杂度、数据结构、图算法与动态规划 https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/

单元绑定来源：
- `algs4` · book · 2011 · Algorithms (4th ed.) — Robert Sedgewick, Kevin Wayne；教材；数据结构、排序、图算法与配套实现 https://algs4.cs.princeton.edu/home/
- `mit6006` · course · 2020 · MIT 6.006: Introduction to Algorithms — MIT OpenCourseWare；课程；复杂度、数据结构、图算法与动态规划 https://ocw.mit.edu/courses/6-006-introduction-to-algorithms-spring-2020/

## 技术演进上下文

- 阶段「早期方法」：统计机器学习与早期 NLP 用最小二乘回归、逻辑回归、n-gram 语言模型等手工特征模型落地，计算依赖矩阵分解、迭代优化与动态规划。概率图模型把条件依赖写成图结构，信息熵用于评估语言模型。（局限：模型容量受特征工程与数据稀疏限制，难以端到端学习表示。）
- 阶段「方法分化」：研究分化为频率派优化路线、贝叶斯不确定性与生成路线，以及以图论和组合为核心的离散搜索/结构化路线。概率视角强调后验与不确定性，优化视角强调规模与预测，离散视角强调约束与推理。（局限：各路线目标与度量不同，跨范式比较容易失真，也造成解释与方法的割裂。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：先修知识
- 大模型数据工程师（`data`）：先修知识
- 强化学习工程师（`rl`）：先修知识
- 大模型算法研究员（`researcher`）：核心阶段 · 数学语言与基础
- 多模态算法工程师（`multimodal`）：先修知识
- AI Infra 工程师（`ai-infra`）：先修知识
- 推理优化工程师（`inference`）：先修知识
- RAG 与搜索算法工程师（`rag-search`）：先修知识
- Agent 应用工程师（`agent-app`）：先修知识
- Agent Harness 工程师（`agent-harness`）：先修知识
- Agent Infra 工程师（`agent-infra`）：先修知识
- 对齐与可解释性研究员（`alignment-research`）：核心阶段 · 对齐问题与理论基础
- 具身智能算法工程师（`embodied`）：先修知识
- 数学与 AI 基础理论（`foundations`）：核心阶段 · 数学语言与计算基础

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。

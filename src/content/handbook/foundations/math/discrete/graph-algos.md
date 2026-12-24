---
uid: fnd.math.discrete.graph-algos
kind: unit
title: 最短路径、匹配与组合优化
description: 推导 Dijkstra/Bellman–Ford、Kruskal/Prim、最大流最小割与二部图匹配的条件与不变量，手算负权环、最小生成树与流网络，并划清图着色、旅行商与 NP 完全性边界。
order: 4
reviewed: "2026-12-23"
status: published
---

## 为什么需要图上的组合优化

路由系统要选总延迟最小的路径，网络设计要最小化布线成本，资源分配常被写成最大流/最小割，寄存器分配与频谱调度对应图着色，物流配送对应旅行商问题。知识图谱检索用个性化 PageRank 在图上传播权重，Agent 树搜索在组合爆炸的状态空间中寻找路径。

本单元回答：哪些问题有多项式算法，正确性依赖什么结构性质（非负权、割性质、整性、对偶性）；贪心与动态规划何时最优、何时只能近似；哪些问题 NP 完全；近似比能提供什么保证。学完你应能

- 陈述并证明 Dijkstra 在非负权下的正确性，构造负权反例；用 Bellman–Ford 处理负权并检测负权环；
- 推导最小生成树的割性质，说明 Kruskal/Prim 与并查集的作用及复杂度；
- 证明最大流最小割的弱/强对偶与流整性，把二部图匹配化为单位容量流并陈述 Hall、König 定理；
- 区分多项式可解（最短路、生成树、最大流、二部匹配、2-着色）与 NP 完全（3-着色、TSP 判定、团、顶点覆盖），解释度量 TSP 的 2-近似、一般 TSP 无常数近似及贪心着色失效。

先修：[图表示、遍历与连通性](unit:fnd.math.discrete.graphs) 中的图、树、生成树、割、BFS/DFS 与拓扑序；[集合、关系与逻辑](unit:fnd.math.discrete.logic-relations) 的等价关系（并查集）与归纳。算法实现与工程常数属于 [算法、数据结构与复杂度](topic:fnd.eng.algorithms) 及 [图算法单元](unit:fnd.eng.algorithms.graph-approximation)；本单元聚焦数学对象、正确性条件与复杂度边界。

## 先修与直觉：代价、可行性与全局目标

四类问题的直觉图景不同：**最短路**像按累计代价扩散的水波，Dijkstra 每次取出当前最近的未确定顶点“定案”，因此要求非负权；否则后发现的负权边可能让已定案顶点更近。**最小生成树**用最便宜的边把顶点连成无环网络，割性质保证“跨割最便宜边安全”，Kruskal 排序加边并用并查集跳过成环边，Prim 不断吸收离当前树最近的新顶点。**最大流**把容量看作管道粗细：残量图里若有增广路就继续加流；没有增广路时，从源可达的顶点构成割，其容量恰等于当前流量，这就是最大流最小割对偶。**匹配与着色**中，匹配要求边不共享端点，二部匹配等价于单位容量流；2-着色就是二部性判定，而 3-着色已是 NP 完全；TSP 要求访问所有顶点一次的哈密顿环，判定版本也是 NP 完全。

直觉边界：贪心非天然正确；Dijkstra 依赖非负权，Kruskal 依赖割性质，Ford–Fulkerson 的终止依赖容量类型，贪心着色在二部图也可能多用颜色；近似算法只在满足度量等条件时给比例保证。

## 定义、符号与假设

**最短路.** 有限加权图 $G=(V,E,w)$，$w:E\to\mathbb R$，$n=|V|,m=|E|$。最短距离 $\delta(s,t)=\min_P\sum_{e\in P}w(e)$；若存在从源 $s$ 可达的负权环，最短距离无下界。**约定：** Dijkstra 要求所有 $w(e)\ge0$；Bellman–Ford 允许负权但要求无从 $s$ 可达的负环；无向图含负权边时默认每条边为双向弧（负边形成负权 2-环，故通常只讨论非负无向最短路）。

**最小生成树与并查集.** 连通无向加权图的生成树 $T\subseteq E$ 连通、无环且含 $n$ 个顶点；MST 使 $w(T)=\sum_{e\in T}w(e)$ 最小。割 $(S,V\setminus S)$ 的边集为 $\delta(S)$。并查集（DSU）维护顶点集的划分：$\operatorname{find}(u)$ 返回代表元，$\operatorname{union}(u,v)$ 合并集合；它是等价关系的算法实现（见 [集合、关系与逻辑](unit:fnd.math.discrete.logic-relations)），配合按秩合并与路径压缩，$m$ 次操作摊还 $\mathcal O(m\alpha(n))$（$\alpha$ 为反 Ackermann 函数）。

**容量网络与流.** $N=(V,E,c,s,t)$ 中 $c(e)\ge0$。流 $f:E\to\mathbb R_{\ge0}$ 满足 $0\le f(e)\le c(e)$ 与守恒 $\sum_{e\in\delta^-(v)}f(e)=\sum_{e\in\delta^+(v)}f(e)$（对 $v\notin\{s,t\}$）。流值 $|f|=\sum_{e\in\delta^+(s)}f(e)-\sum_{e\in\delta^-(s)}f(e)$。$s$-$t$ 割 $(S,T)$ 容量 $c(S,T)=\sum_{e\text{ 从 }S\text{ 到 }T}c(e)$。残量图 $G_f$ 对原边设前向残量 $c(u,v)-f(u,v)$ 与反向残量 $f(u,v)$；残量图中 $s\to t$ 路径称为增广路。

**匹配、着色与 TSP.** 二部图 $G=(L\cup R,E)$ 的匹配 $M\subseteq E$ 不共享端点；饱和 $L$ 指每个 $L$ 顶点关联一条匹配边；$N(S)\subseteq R$ 为邻居集。正常 $k$-着色是 $\chi:V\to\{1,\dots,k\}$ 使每条边 $uv$ 有 $\chi(u)\ne\chi(v)$；最小颜色数为色数 $\chi(G)$。TSP 是 $K_n$ 与边权 $w$ 上的访问所有顶点一次的哈密顿环；满足三角不等式 $w(u,v)\le w(u,w)+w(w,v)$ 时称度量 TSP。

**复杂度边界.** P 是多项式时间可判定类；NP 是候选解可在多项式时间验证的类；所有 NP 问题可多项式归约到 $L$ 称 $L$ 为 NP 难，既在 NP 中又 NP 难称 NP 完全。3-SAT 可归约得哈密顿环、TSP 判定、3-着色、团、顶点覆盖等。NP 完全意味着除非 P=NP 一般实例无多项式精确算法，但实际实例仍可能可解。

## 推导与证明机制

### 1. Dijkstra 的正确性与负权反例

Dijkstra 维护已确定集合 $S$ 与距离估计 $d(v)$（$d(s)=0$，其余 $\infty$），每步取 $V\setminus S$ 中 $d(u)$ 最小者加入 $S$，并用 $d(v)\leftarrow\min(d(v),d(u)+w(u,v))$ 松弛出边。

**正确性证明.** 归纳证明每次加入 $S$ 的 $u$ 满足 $d(u)=\delta(s,u)$。显然 $d(u)\ge\delta(s,u)$。反设 $d(u)>\delta(s,u)$，取最短路径 $P$ 从 $s$ 到 $u$，设 $(x,y)$ 是 $P$ 上第一条离开 $S$ 的边（$x\in S,y\notin S$）。因 $x$ 已正确确定，$d(x)=\delta(s,x)$，松弛后有 $d(y)\le\delta(s,x)+w(x,y)$。因 $P$ 非负权，前缀最短且累计代价单调不减，故 $\delta(s,x)+w(x,y)=\delta(s,y)\le\delta(s,u)$。又 $u$ 被选中时 $d(u)\le d(y)$，于是

$$
d(u)\le d(y)\le\delta(s,y)\le\delta(s,u),
$$

与 $d(u)>\delta(s,u)$ 矛盾。故 $d(u)=\delta(s,u)$。**非负性关键：** 反例 $s\to a:1,s\to b:2,b\to a:-2,a\to c:0$ 无负环，但 Dijkstra 先定案 $a$ 得 $d(c)=1$，之后 $b\to a$ 虽把 $a$ 降为 0，已定案的 $a$ 出边不会重松弛，真实 $d(c)=0$。

### 2. Bellman–Ford 与负权环检测

Bellman–Ford 对 $n-1$ 轮逐边松弛 $d[v]\leftarrow\min(d[v],d[u]+w(u,v))$。归纳可得：第 $i$ 轮后 $d[v]$ 不超过任意从 $s$ 到 $v$、边数至多 $i$ 的路径权重。若无从 $s$ 可达的负环，最短路可取至多 $n-1$ 边的简单路径，故 $n-1$ 轮后 $d[v]=\delta(s,v)$。

若第 $n$ 轮仍有更新，沿前驱回溯 $n$ 步必重复顶点得到环；环上总权为负，否则绕环不会使估计下降。反之若存在可达负环而第 $n$ 轮无松弛，则环上每条边满足 $d[v_{j+1}]\le d[v_j]+w(v_j,v_{j+1})$，循环求和得 $0\le\sum w<0$，矛盾。该检测只覆盖从 $s$ 可达的负环；检测全图负环需加一个到所有顶点权 0 的超级源点，或把所有 $d$ 初始化为 0。

### 3. 最小生成树：割性质、Kruskal 与 Prim

**割性质.** 对任意非空真割 $(S,V\setminus S)$，设 $e$ 是最轻跨割边，则存在 MST 包含 $e$；若 $e$ 严格最轻，则每棵 MST 都包含 $e$。

**证明（交换论证）.** 取 MST $T$。若 $e\notin T$，$T$ 中 $u$ 到 $v$ 的唯一路径必含跨割边 $f$；令 $T'=T-f+e$，它仍是生成树且 $w(T')\le w(T)$，故 $T'$ 是含 $e$ 的 MST。若 $e$ 严格最轻而 $T$ 不含 $e$，则 $w(T')<w(T)$，矛盾。

Kruskal 按权非降序排序，若边 $(u,v)$ 两端在并查集中属于不同分量则加入并合并，否则跳过；选满 $n-1$ 条边即得 MST。每一步以当前分量为割，选中的边是安全的最轻跨割边，归纳得正确性。Prim 维护树顶点集 $S$，每步选连接 $S$ 与 $V\setminus S$ 的最轻边，同样由割性质保证正确。图不连通时两者得到最小生成森林，需检查边数是否为 $n-1$。

### 4. 最大流、最小割与二部图匹配

**弱对偶.** 对任意可行流 $f$ 与 $s$-$t$ 割 $(S,T)$，由守恒有 $|f|=f(S,T)-f(T,S)\le c(S,T)$，故最大流 $\le$ 最小割。

**强对偶（最大流最小割定理）.** 设 $f$ 最大，在残量图 $G_f$ 中从 $s$ 做可达性搜索，令 $S$ 为可达集、$T=V\setminus S$。若 $t\in S$ 则存在增广路，矛盾，故 $t\in T$。对 $S\to T$ 的边，若 $f(e)<c(e)$ 则前向残量使 $v$ 可达，矛盾，故 $f(e)=c(e)$；对 $T\to S$ 的边，反向残量 $f(e)$ 必为 0。于是 $|f|=f(S,T)=c(S,T)$，最大流等于最小割。**整性：** 容量为整数且每次只推整数瓶颈 $\Delta\ge1$ 时，Ford–Fulkerson 每轮至少增 1，终止于整数最大流。

**二部匹配与流.** 构造网络：源 $s$ 连每个 $u\in L$ 容量 1，每个 $v\in R$ 连汇 $t$ 容量 1，原边 $u\to v$ 容量 1。匹配对应整数流；整数流按路径分解对应匹配，容量限制保证端点不重复，故最大匹配 = 最大流。**Hall 定理：** 存在饱和 $L$ 的匹配当且仅当 $\forall S\subseteq L,\ |N(S)|\ge|S|$；必要性显然，充分性可由最小割分析导出。**König 定理：** 二部图最大匹配数等于最小顶点覆盖数，由最小割构造得到。一般图最大匹配仍多项式可解，但 3 维匹配 NP 完全。

### 5. 着色、旅行商与 NP 完全性边界

**贪心着色不最优.** 按任意顺序分配最小可用颜色，至多用 $\Delta+1$ 色，但不保证最优。反例：路径 $a-c-d-e$ 按 $e,d,a,c$ 着色得 $e=1,d=2,a=1,c=3$，用 3 色，而该图二部、$\chi=2$。$2$-着色（二部性判定）有 $\mathcal O(V+E)$ 算法，而 $3$-着色是 NP 完全的（由 3-SAT 归约）；$\omega(G)\le\chi(G)$，且存在无三角形但色数任意高的 Mycielski 图。

**TSP.** 判定是否存在长度 $\le B$ 的哈密顿环是 NP 完全的；Held–Karp 动态规划用 $dp[S][v]$ 表示访问集合 $S$ 并停在 $v$ 的最短代价，时间 $\mathcal O(n^2 2^n)$、空间 $\mathcal O(n2^n)$。度量 TSP 有 2-近似：求 MST $T$，在 $T$ 上 DFS 得每条边走两次的闭合游走（长 $2w(T)$），用三角不等式跳过重复顶点得哈密顿环 $H$；任意最优环去掉一边是生成树，故 $w(T)\le\mathrm{OPT}$，从而

$$
w(H)\le 2w(T)\le 2\,\mathrm{OPT}.
$$

Christofides 用奇度顶点的最小权匹配改进到 $3/2$-近似。一般 TSP 在 P$\ne$NP 下无常数因子近似：若存在 $c$-近似，给原边权 1、非边权 $M>cn$；有哈密顿环时最优 $n$、算法返回 $\le cn<M$，无环时任何环至少含一条权 $M$ 的非边、总权 $\ge M$，故比较近似解与 $M$ 即可判定哈密顿环，推出 P=NP，矛盾。

**NP 完全性总览.** 多项式可解：最短路、MST、最大流、二部匹配/最小顶点覆盖（König）、2-着色、线性规划。NP 完全：3-SAT、3-着色、哈密顿环、TSP 判定、团、顶点覆盖、独立集；优化版本为 NP 难。近似：度量 TSP 2-近似（Christofides 1.5）；一般图顶点覆盖用极大匹配给 2-近似（匹配端点构成覆盖，大小 $2|M|$，最优覆盖至少含每条匹配边的一个端点）；最大割随机赋值给 1/2 下界。

## 算法/机制与复杂度

以下伪代码假设邻接表存储、$n=|V|,m=|E|$。

```text
DIJKSTRA(G=(V,E,w), s):        // 所有 w(e) >= 0
1. d[v] ← ∞; d[s] ← 0; Q ← 最小堆{(0,s)}; done ← ∅
2. while Q 非空:
3.   (du,u) ← Q.pop_min()
4.   if u ∈ done: continue
5.   done.add(u)
6.   for (v,w) in adj[u]:
7.     if d[u]+w < d[v]: d[v] ← d[u]+w; Q.push((d[v], v))
8. return d                     // O((n+m) log n), 空间 O(n+m)
```

```text
BELLMAN_FORD(G=(V,E,w), s):
1. d[v] ← ∞; d[s] ← 0
2. for i ← 1 to n-1:
3.   changed ← false
4.   for (u,v,w) in E:
5.     if d[u] ≠ ∞ and d[u]+w < d[v]: d[v] ← d[u]+w; changed ← true
6.   if not changed: break
7. for (u,v,w) in E:
8.   if d[u]+w < d[v]: return NEGATIVE_CYCLE
9. return d                     // O(nm), 空间 O(n) 加存图
```

```text
KRUSKAL(G=(V,E,w)):
1. 按 w 非降序排序 E; DSU 中每个顶点独立成集合; T ← []
2. for (u,v) in 排序后的 E:
3.   if find(u) ≠ find(v): T.append((u,v)); union(u,v)
4.   if |T| = n-1: break
5. return T                     // O(m log m + m α(n)), 空间 O(n+m)
```

最大流用 Ford–Fulkerson 框架：残量图存在 $s\to t$ 路径 $P$ 时，取瓶颈 $\Delta=\min_{e\in P}\text{残量}(e)$，沿 $P$ 增广 $\Delta$。整数容量下轮数为 $\mathcal O(m|f^*|)$（$|f^*|$ 为最大流值，伪多项式）；用 BFS 选最短增广路即 Edmonds–Karp，时间 $\mathcal O(nm^2)$；Dinic 分层阻塞流为 $\mathcal O(n^2m)$。容量为无理数时简单增广可能不终止。二部匹配可用单位容量流或 Hopcroft–Karp 在 $\mathcal O(m\sqrt n)$ 求解。DAG 上按拓扑序一次松弛即得 $\mathcal O(n+m)$ 最短路，是 [图表示、遍历与连通性](unit:fnd.math.discrete.graphs) 的应用；实现细节归 [算法主题](unit:fnd.eng.algorithms.graph-approximation)。

## 手算示例

**例 1（Dijkstra）.** 边权 $s\to a:1,s\to b:4,a\to b:2,a\to c:5,b\to c:1,b\to t:7,c\to t:3$。初始 $s:0$ 其余 $\infty$。取 $s$：$d(a)=1,d(b)=4$；取 $a(1)$：$d(b)=3,d(c)=6$；取 $b(3)$：$d(c)=4,d(t)=10$；取 $c(4)$：$d(t)=7$；取 $t(7)$。最终距离 $(0,1,3,4,7)$，最短路 $s\to a\to b\to c\to t$ 代价 7。

**例 2（负权反例）.** 图 $s\to a:1,s\to b:2,b\to a:-2,a\to c:0$。Dijkstra 先取 $a(1)$ 给 $d(c)=1$，再取 $b(2)$ 时 $b\to a$ 虽使 $a$ 降为 0，但 $a$ 已定案不重松弛，输出 $d(c)=1$；真实 $s\to b\to a\to c$ 代价为 0。无负环仍失败，说明非负性必要。

**例 3（Bellman–Ford 负环）.** $\{s,a,b\}$，边按序 $s\to a:1,a\to b:-2,b\to a:1$，环总权 $-1$。第 1 轮：$d(a)=1,d(b)=-1$，随后 $b\to a$ 给 $d(a)=\min(1,0)=0$，结束 $(0,0,-1)$。第 2 轮：$a\to b$ 给 $d(b)=-2$，$b\to a$ 给 $d(a)=-1$，结束 $(0,-1,-2)$。$n=3$，第 3 轮检查：$a\to b$ 给 $d(b)=-3<-2$，仍更新，报告负权环。

**例 4（MST）.** 边权 $AB=1,BC=2,CD=3,DA=4,AC=5,BD=6$。Kruskal 取 $AB,BC,CD$，选满 3 条边停止，总权 6。Prim 从 $A$：取 $AB(1)$、$BC(2)$、$CD(3)$，总权 6。三条最小边恰好连通，故最优；边权互异，MST 唯一。

**例 5（最大流与最小割）.** 网络 $s\to a:3,s\to b:2,a\to b:1,a\to t:2,b\to t:3$。增广：$s\to a\to t$ 推 2；$s\to a\to b\to t$ 推 1（$s\to a=3,a\to b=1,b\to t=1$）；$s\to b\to t$ 推 2（$s\to b=2,b\to t=3$）。总流值 5。割 $S=\{s,a\}$ 容量 $s\to b(2)+a\to b(1)+a\to t(2)=5$，等于最大流；守恒：$a$ 入 3 出 3，$b$ 入 3 出 3。

**例 6（匹配与 Hall/König）.** $L=\{a,b,c\},R=\{1,2,3\}$，边 $a-1,a-2,b-1,c-2,c-3$。匹配 $\{a-2,b-1,c-3\}$ 大小 3，饱和 $L$。Hall 检查：$N(\{a,b\})=\{1,2\}$，$N(\{a,c\})=\{1,2,3\}$，$N(L)=\{1,2,3\}$；由 König 最小顶点覆盖大小也为 3（如 $\{a,b,c\}$）。删去 $c-3$ 则 $N(L)=\{1,2\}$ 大小 2，最大匹配至多 2。

**例 7（贪心着色）.** 路径 $a-c-d-e$ 按 $e,d,a,c$ 贪心：$e=1,d=2,a=1,c=3$，用 3 色；而 $\chi=2$。

## 变体、比较与权衡

表 1 汇总核心算法的条件、代价与失效边界。

| 问题/算法 | 成立条件 | 时间 | 空间 | 失效或注意点 |
| --- | --- | --- | --- | --- |
| Dijkstra | $w\ge0$ | 二叉堆 $\mathcal O((n+m)\log n)$ | $\mathcal O(n+m)$ | 负边失效（即使无负环） |
| Bellman–Ford | 允许负权、无源可达负环 | $\mathcal O(nm)$ | $\mathcal O(n)$ 加图 | 有可达负环最短路无定义，需检测 |
| Kruskal | 无向连通加权图 | $\mathcal O(m\log m+m\alpha(n))$ | $\mathcal O(n+m)$ | 不连通只得生成森林 |
| Prim | 无向连通加权图 | 堆 $\mathcal O((n+m)\log n)$ 或数组 $\mathcal O(n^2)$ | $\mathcal O(n+m)$ | 与 Kruskal 同目标 |
| 最大流（EK/Dinic） | 容量非负 | $\mathcal O(nm^2)$ / $\mathcal O(n^2m)$ | $\mathcal O(n+m)$ 加残量 | 整数容量保证整性；FF 依赖 $\lvert f^*\rvert$ |
| 二部匹配 | 二部图 | $\mathcal O(m\sqrt n)$（HK） | $\mathcal O(n+m)$ | 一般图需花算法；3 维匹配 NP 完全 |
| 贪心着色 | 任意图 | $\mathcal O(n+m)$ | $\mathcal O(n)$ | 至多 $\Delta+1$ 但不最优；$P_4$ 反例 |

表 2 汇总复杂度边界与近似保证。

| 问题 | 判定复杂度 | 多项式算法/近似 | 关键条件 |
| --- | --- | --- | --- |
| 最短路（无负环） | P | Dijkstra（非负）、Bellman–Ford | 负环使距离无下界 |
| 最大流/最小割 | P | Edmonds–Karp、Dinic | 整性依赖整数容量 |
| 二部匹配/顶点覆盖 | P | 单位容量流、HK、König | 一般图匹配仍 P；3 维匹配 NP 完全 |
| 2-着色（二部性） | P | BFS/DFS 染色 | 无奇环判据 |
| 3-着色 | NP 完全 | 贪心给 $\Delta+1$ 上界 | 由 3-SAT 归约 |
| TSP | 判定 NP 完全 | 度量 TSP 2-近似（Christofides 3/2）；Held–Karp $\mathcal O(n^2 2^n)$ | 一般 TSP 无常数近似除非 P=NP |
| 团/独立集/一般顶点覆盖 | NP 完全 | 顶点覆盖 2-近似；最大割 1/2 | 一般实例难精确 |

## 成立条件、反例与误区

1. **“Dijkstra 处理负权只要没有负环就行。”** 反例例 2：无负环但负边仍使已定案顶点的出边无法更新。负权应改用 Bellman–Ford，或在无负环时用 Johnson 势函数重标定后再用 Dijkstra。
2. **“Bellman–Ford 检测任意负环。”** 默认只检测源点可达的负环；不可达分量中的负环不会被发现。全图检测需加超级源点或把 $d$ 全初始化为 0。
3. **“MST 就是最短路径树。”** 反例：$AB=1,BC=2,AC=2.5$，MST 为 $AB+BC=3$；从 $A$ 的最短路径树为 $AB+AC=3.5$（直达 $C$ 的 2.5 优于经 $B$ 的 3）。前者最小化总边权和，后者最小化各点到根距离。
4. **“权重相同则 MST 一定不唯一。”** 错。三角形边权 $1,1,2$ 的 MST 唯一（两条权 1 边）；所有边权互异是唯一的充分非必要条件。
5. **“Ford–Fulkerson 一定多项式时间终止。”** 整数容量下终止且得整数最大流，但轮数可正比于 $|f^*|$（伪多项式）；无理容量下简单增广可能不终止；强多项式需 Edmonds–Karp/Dinic。
6. **“贪心着色是常数近似，二部图上会给 2 色。”** 反例例 7：$P_4$ 按坏顺序用 3 色而 $\chi=2$；一般图贪心着色与 $\chi$ 的比值没有常数上界（存在按坏序需 $\Theta(\log n)$ 色的二部图），$\Delta+1$ 只是绝对上界。
7. **“一般 TSP 也能用 MST 双游走 2-近似。”** 证明依赖三角不等式跳过重复顶点；非度量权重下捷径可能更贵，且一般 TSP 无常数近似（除非 P=NP）。
8. **“NP 完全意味着实际不可解。”** NP 完全是最坏情况渐近类；实际实例可由 SAT/ILP 求解器、分支定界、近似或启发式处理，P 与 NP 关系未知。
9. **“一般图匹配也是 NP 难的。”** 二部匹配与一般图最大基数匹配都多项式可解；3 维（超图）匹配才是 NP 完全。

## 前沿与开放问题

图组合优化本身是成熟经典领域，2024–2026 年的前沿主要在于它与大模型检索、Agent 推理及学习式启发式的交汇：

- **图检索把图算法作为系统原语**：[HippoRAG](source:hipporag-2024)（NeurIPS 2024，同行评议）用知识图谱上的个性化 PageRank 支持长时记忆检索；[Graph Retrieval-Augmented Generation: A Survey](source:graph-rag-survey-2024)（2024 综述）总结图 RAG 架构与挑战。开放问题包括图构建质量、动态更新与延迟/成本权衡。
- **LLM 组合推理的复杂度边界**：[The Illusion of Thinking](source:illusion-thinking-2025)（2025 预印本，方法论存在争议）报告推理模型随组合复杂度上升在汉诺塔、过河等问题上性能退化。结论对任务设计与评测敏感，不能等同于“模型不会做组合优化”；与 Agent 树搜索的结合见 [Agent 搜索](topic:agt.found.search)。
- **学习式启发式与结构算法**：用神经网络/强化学习为 TSP、最大割等提供候选解或启发式，如何保证大规模泛化、可行性与近似比仍是开放问题；本单元的多项式算法（2-近似、流、匹配）提供基线。高阶结构表达力见 [高阶图 Transformer 的表达力](source:higher-order-graph-transformer-2024)（AISTATS 2024，同行评议）；动态图上的近似更新与遍历深度理论也是开放方向。

## 自测与面试追问

1. **概念题**：为什么 Dijkstra 需要非负权？无负环是否足够？  
   *提示*：非负性保证已定案顶点不会被后续路径改进；无负环不足，例 2 的 $s\to a:1,s\to b:2,b\to a:-2,a\to c:0$ 使 $d(c)$ 错为 1（真实 0）。
2. **推导题**：证明 Bellman–Ford 第 $n$ 轮有更新当且仅当存在从源可达的负环。  
   *提示*：无负环时最短路可取至多 $n-1$ 边的简单路径；有可达负环时沿前驱回溯 $n$ 步得环，或对环边三角不等式求和导出矛盾。
3. **计算题**：例 5 中若把 $a\to t$ 容量改为 1，最大流与最小割是多少？  
   *提示*：路径 $s\to b\to t$（2）、$s\to a\to t$（1）、$s\to a\to b\to t$（1）共 4；割 $S=\{s,a\}$ 容量 $s\to b(2)+a\to b(1)+a\to t(1)=4$，故均为 4。
4. **应用题**：为什么二部最大匹配可化为最大流？Hall 与 König 定理各说明什么？  
   *提示*：源连 $L$ 容量 1、$L$ 连 $R$ 容量 1、$R$ 连汇容量 1；整数流分解为匹配；Hall 给饱和 $L$ 的充要条件，König 说明最大匹配 = 最小顶点覆盖并由最小割构造。
5. **设计题**：负收益边调度与访问所有点的配送，分别选什么算法？  
   *提示*：负权无负环用 Bellman–Ford（或势函数后用 Dijkstra）；检测到负环说明存在可无限获利循环，应修改约束或标记无界；配送若满足度量用 MST 双游走 2-近似或 Christofides 3/2，一般 TSP 用 Held–Karp（小规模）、整数规划或启发式并明确无常数近似保证。实现见 [算法主题](unit:fnd.eng.algorithms.graph-approximation)。

## 参考资料与覆盖检查

- Robert Sedgewick & Kevin Wayne，*Algorithms*（4th ed., 2011）：最短路、MST、最大流与匹配（[algs4](source:algs4)）。
- MIT OpenCourseWare，*MIT 6.006: Introduction to Algorithms*（2020）：图算法与动态规划（[mit6006](source:mit6006)）。
- Gutiérrez et al.，*HippoRAG*（NeurIPS 2024，同行评议）：知识图谱与个性化 PageRank（[hipporag-2024](source:hipporag-2024)）。
- Peng et al.，*Graph Retrieval-Augmented Generation: A Survey*（2024 综述）：图 RAG 架构（[graph-rag-survey-2024](source:graph-rag-survey-2024)）。
- Shojaee et al.，*The Illusion of Thinking*（2025 预印本，方法论有争议）：组合复杂度与推理边界（[illusion-thinking-2025](source:illusion-thinking-2025)）。

**覆盖检查。** 本单元覆盖：① Dijkstra、Bellman–Ford 与负权环——见“推导 1、2”、例 1–3、伪代码、误区 1、2；② Kruskal/Prim 与并查集——见“推导 3”、例 4、伪代码、误区 3、4；③ 最大流、最小割与二部匹配——见“推导 4”、例 5、6、误区 5、9；④ 着色、TSP 与 NP 完全性边界——见“推导 5”、例 7、表 2、误区 6–8。与 [图表示、遍历与连通性](unit:fnd.math.discrete.graphs) 分工：前一单元建立图对象、遍历、连通性、树与割；本单元研究加权最短路、生成树权值、流、匹配与复杂度边界。实现细节属于 [算法主题](topic:fnd.eng.algorithms) 的 [图算法单元](unit:fnd.eng.algorithms.graph-approximation)；Agent 搜索应用见 [Agent 搜索](topic:agt.found.search)。

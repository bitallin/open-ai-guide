---
uid: app.rag.ann.ivf
kind: unit
title: 倒排文件与乘积量化
description: 从亿级向量装不进内存的约束出发，推导 IVF 的粗簇与 nprobe 扫描、PQ 的子空间码本与非对称距离、残差编码与 OPQ，并手算存储、扫描量与召回上界。
order: 2
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

上一单元的 HNSW 延迟低，但 1 亿条 768 维 FP32 向量仅原始数据就有 $10^8\times768\times4=307.2$ GB，加上邻接、元数据后 64 GiB 甚至 128 GiB 内存都放不下。**倒排文件（Inverted File, IVF）** 与**乘积量化（Product Quantization, PQ）** 从两个方向解决问题：IVF 先用 $k$-means 把向量空间划成若干粗簇，查询只探测少数近邻簇，减少要扫描的条目；PQ 把向量切成子空间、用码本中的码字 ID 近似存储，把每条完整向量压成若干字节。二者组合成 IVF-PQ（尤其对粗簇残差编码的 IVFADC）后，亿级向量可放进数 GB 内存，再配合码字解码与全精度重排逼近高召回。

代价是训练、编码、量化误差与参数耦合：$n_{\mathrm{list}}$、$n_{\mathrm{probe}}$、子空间数 $m$、码本大小 $K^\ast$ 与重排候选数 $R$ 共同决定召回、内存与延迟；簇不均衡、粗量化器瓶颈、分布漂移又会让默认参数失效。本单元用推导与算例回答：这些参数各自控制什么、如何联调、何时该用残差/OPQ/重排，以及何时该转向磁盘索引。

学完本单元，你应能：

1. 推导 IVF 的训练与查询流程，说明 $n_{\mathrm{list}}$/$n_{\mathrm{probe}}$ 如何决定期望扫描量 $S_{\mathrm{IVF}}$ 与粗召回上界，识别簇不均衡与粗扫瓶颈。
2. 推导 PQ 的子空间码本、码长、压缩比与 ADC 查表公式，分析量化误差对排序的影响。
3. 说明残差编码、OPQ、更高码率、全精度重排各自缓解什么、不能缓解什么，并推导重排的召回上界。
4. 手算亿级向量 IVF-PQ 的存储、粗量化/ADC/扫描/重排代价，解释 $n_{\mathrm{list}}$、$n_{\mathrm{probe}}$、$m$ 的联合调参。
5. 说明 Faiss 的 IVF、PQ、OPQ、HNSW 与 GPU 实现定位，识别常见误区及与图索引、磁盘索引的边界。

## 先修与直觉

先修是 [双塔编码器与向量相似度](unit:app.rag.dense.biencoder) 中的向量表示与距离，以及 [算法、数据结构与复杂度](topic:fnd.eng.algorithms) 中的 $k$-means、数组扫描与复杂度分析。上一单元 [图索引与 HNSW](unit:app.rag.ann.graph) 给出了“近似索引为何要调参”的基线；本单元不重复图结构。

直觉上，IVF 像**按主题分馆的图书馆**：读者先在总目录判断哪几个分馆最可能藏有目标书（$n_{\mathrm{probe}}$ 个近邻簇），只在那些分馆找；若书放错馆或查询跨主题，会漏书。PQ 像**给每本书做摘要卡**：把内容分为若干章，每章只记“最接近的标准段落编号”；比较查询与书时，先把查询各章到标准段的距离列成查表，再对书把对应编号的查表值相加。摘要卡省空间但丢细节，两本书越接近越容易排错。

边界：第一，最近邻所在粗簇可能排名靠后（簇边界向量尤甚），$n_{\mathrm{probe}}$ 必须按实测簇召回曲线设定，不能按均匀分布猜；第二，“PQ 加重排就能无损”不对，真近邻未进入第一阶段候选集时重排救不回来；第三，$k$-means 的簇不保证等大，期望扫描量 $Nn_{\mathrm{probe}}/n_{\mathrm{list}}$ 只是均匀假设，尾延迟要看大簇；第四，本单元讲内存版本，把倒排表与质心放到 SSD 的 SPANN 属于 [磁盘索引与内存层级](unit:app.rag.ann.disk)。

## 定义、符号与假设

**定义（IVF）**：对 $N$ 个向量 $x_i\in\mathbb{R}^d$，$k$-means 训练 $n_{\mathrm{list}}$ 个质心 $c_1,\dots,c_{n_{\mathrm{list}}}$，把每个 $x_i$ 分到最近的簇 $L(x_i)=\arg\min_j\lVert x_i-c_j\rVert$。倒排表 $\mathcal{L}_j$ 保存第 $j$ 簇的向量 ID（可选码字或原始向量）。查询先算 $q$ 到全部质心的距离，取最近 $n_{\mathrm{probe}}$ 个簇扫描，汇总候选返回 top-$k$。$n_{\mathrm{probe}}=n_{\mathrm{list}}$ 时，表中存原始向量为精确扫描，存量化码字仍为近似。

**定义（乘积量化 PQ）**：把 $d$ 维向量切成 $m$ 段（每段 $d/m$ 维，需整除或填充），第 $j$ 段记 $x^{(j)}$。对每段独立训练 $K^\ast$ 个码本向量 $\{c_{j,1},\dots,c_{j,K^\ast}\}$；编码为 $m$ 个索引 $c(x)=(c_1(x),\dots,c_m(x))$，其中 $c_j(x)=\arg\min_r\lVert x^{(j)}-c_{j,r}\rVert^2$；重建为 $\hat x=(\hat x^{(1)},\dots,\hat x^{(m)})$，$\hat x^{(j)}=c_{j,c_j(x)}$。$K^\ast=256$ 时每段 1 字节，码长 $b_{\mathrm{code}}=m$ B；一般 $b_{\mathrm{code}}=m\lceil\log_2K^\ast\rceil/8$ B。

**定义（非对称距离计算 ADC）**：查询保持全精度，数据库向量用码字。先对每个子空间建表

$$
T_q[j,r]=\left\lVert q^{(j)}-c_{j,r}\right\rVert^2,\quad j=1,\dots,m,\ r=1,\dots,K^\ast,
$$

再对候选 $x$ 计算

$$
\tilde d(q,x)^2=\sum_{j=1}^{m}T_q\bigl[j,c_j(x)\bigr].
$$

“非对称”指查询不量化、只量化数据库，因此比对称距离（查询也量化）更准，代价是每次查询要建 $m\times K^\ast$ 的表。

**定义（残差与 IVFADC）**：将粗量化残差 $r(x)=x-c_{L(x)}$ 送入 PQ 编码，重建为 $\hat x=c_{L(x)}+\hat r(x)$。查询到第 $j$ 簇内候选的距离近似为 $\lVert q-c_j-\hat r(x)\rVert$ 的平方，用 $q-c_j$ 作为查询在子空间查表；残差把编码范围收缩到簇内局部，通常降低量化误差，但每个探测簇都要建表。

**定义（重排 / rerank）**：第一阶段用压缩表示取回 $R$ 个候选（$R\ge k$），第二阶段用全精度或更高精度表示重算距离并取 top-$k$。它把“候选是否包含真近邻”（阶段一召回）与“候选内排序是否准确”（阶段二）分开处理。

| 符号 | 含义 | 单位/约定 |
| --- | --- | --- |
| $N$ | 向量总数 | 条 |
| $d$ | 向量维度 | 维 |
| $n_{\mathrm{list}}$ | 粗簇/倒排表数 | 个 |
| $n_{\mathrm{probe}}$ | 查询探测簇数 | 个 |
| $m$ | PQ 子空间数 | 个 |
| $K^\ast$ | 每子空间码本大小 | 个码字；常取 256 |
| $b_{\mathrm{code}}$ | 每条向量码字字节 | B；$K^\ast=256$ 时为 $m$ |
| $L=N/n_{\mathrm{list}}$ | 均匀假设下平均倒排表长 | 条/表 |
| $R$ | 重排候选数 | 个 |
| $k$ | 返回近邻数 | 个 |
| $S_{\mathrm{IVF}}$ | 一次查询期望扫描向量数 | 条 |

**假设与口径**：手算默认 L2 距离、FP32 向量（4 B/维）、ID 4 B、$K^\ast=256$、$m$ 整除 $d$、码本与质心用 FP32 计且全存内存；簇大小在“期望扫描量”中按均匀估算，实际可能长尾；数据分布、训练样本与工具版本不同会改变量化误差与召回。本单元不把某篇论文或某个库的数字当通用常数；Faiss 的行为以所用版本和官方文档为准 [Faiss wiki](source:faiss-wiki)。

## 推导、机制与流程

### IVF：训练、倒排表、扫描量与粗召回上界

训练分两步：在样本上跑 $k$-means 得 $n_{\mathrm{list}}$ 个质心，再把向量分到最近质心建立倒排表。查询分两段：先算 $q$ 到全部质心的粗距离（$n_{\mathrm{list}}d$ 次乘加），再取最近 $n_{\mathrm{probe}}$ 个簇，扫描表中条目打分并维护 top-$k$（或 top-$R$）。均匀假设下期望扫描

$$
S_{\mathrm{IVF}}=\frac{n_{\mathrm{probe}}}{n_{\mathrm{list}}}N=n_{\mathrm{probe}}\cdot\frac{N}{n_{\mathrm{list}}} .
$$

例如 $N=10^8$、$n_{\mathrm{list}}=65{,}536$、$n_{\mathrm{probe}}=32$ 时 $S_{\mathrm{IVF}}=32\times1{,}525.9\approx48{,}828$ 条，占 0.049%。但 $k$-means 最小化簇内平方误差，天然产生大小不一的簇；长尾、重复或热点数据会形成大表，若被探测到，实际扫描、延迟与 p99 会显著偏离上式。工程上需配足训练样本（Faiss wiki 对 $K$ 个簇给出 $30K$ 到 $256K$ 的训练样本量级；$K=1{,}048{,}576$ 时约需 3,100 万到 2.68 亿条）、监控表长分布，必要时做均衡聚类；SPANN 正是用层级均衡聚类控制磁盘倒排表长度 [SPANN](source:spann-2021)。

**粗召回上界**：设真近邻 $x$ 所在簇在按查询到质心距离排序的簇列表中排第 $r(x)$ 位，则只有当 $n_{\mathrm{probe}}\ge r(x)$ 时 $x$ 才会被扫描；无论码字多准、重排多强都无法召回。若把簇排名近似看作在 $1,\dots,n_{\mathrm{list}}$ 中均匀随机（仅作反例），命中概率为 $n_{\mathrm{probe}}/n_{\mathrm{list}}$；$n_{\mathrm{probe}}=32$、$n_{\mathrm{list}}=65{,}536$ 时仅 0.049%，远低于实际系统，说明有效 IVF 依赖簇与距离结构的对齐，不能按随机簇排名外推。若某数据 85% 查询的真近邻落在粗排前 16 个簇、95% 落在前 64、99% 落在前 256（假设分布，仅作演示），则即使 PQ 无限精确，$n_{\mathrm{probe}}$ 为 16/64/256 时 recall@1 也不超过 0.85/0.95/0.99。调参时可先只变 $n_{\mathrm{probe}}$、暂用精确簇内距离，看粗召回卡在哪里，再决定是否改簇数或粗量化器。

**粗量化器固定成本**：$n_{\mathrm{list}}=65{,}536$、$d=768$ 时，仅查询与所有质心比较就要 $n_{\mathrm{list}}d=50.33\times10^6$ 次乘加，与 $n_{\mathrm{probe}}$ 无关。实际系统常把粗量化器换成 HNSW 或多级粗量化；Faiss wiki 在 1M–10M、10M–100M、100M–1B 档位给出的索引工厂分别是 `IVF65536_HNSW32`、`IVF262144_HNSW32`、`IVF1048576_HNSW32`，其中 `HNSW32` 即用 HNSW（$M=32$）做粗量化，避免线性扫全部质心 [Faiss wiki](source:faiss-wiki)。

### 乘积量化：码本、码长、压缩比与 ADC 误差

PQ 把每段单独聚类，量化误差为

$$
\lVert x-\hat x\rVert^2=\sum_{j=1}^{m}\lVert x^{(j)}-c_{j,c_j(x)}\rVert^2,
$$

即各子空间误差之和。码长和相对 FP32 原始向量的压缩比为

$$
b_{\mathrm{code}}=\frac{m\log_2K^\ast}{8}\ \text{B}\quad(K^\ast=256\text{ 时 }b_{\mathrm{code}}=m),\qquad
\rho=\frac{4d}{m}.
$$

例如 $d=768$ 时，$m=8$ 压缩 $4\times768/8=384$ 倍（纯码字），$m=16$ 为 192 倍，$m=48$ 为 64 倍。实际总内存还需加 ID（4 B/条）、质心表（$4n_{\mathrm{list}}d$ B）、码本（$4K^\ast d$ B，因为 $mK^\ast\cdot d/m=K^\ast d$）与元数据。$K^\ast$ 不必是 256；4 位码字（$K^\ast=16$）每段半字节，压缩翻倍但误差更大。Faiss wiki 指出 PQ 的 $m$ 通常不超过 64，更大码长时标量量化可能更准也更快，应以实测为准 [Faiss wiki](source:faiss-wiki)。

**ADC 成本**：建表需要 $m\cdot K^\ast\cdot(d/m)=K^\ast d$ 次子空间距离运算；之后每条候选只需 $m$ 次查表加法。$K^\ast=256$、$d=768$ 时单张表约 $196{,}608$ 次运算；直接全精度距离每条候选要 $d=768$ 维运算，因此 ADC 把候选打分从 $O(d)$ 降到 $O(m)$，但把 $O(K^\ast d)$ 的制表成本摊到每次查询（残差版本是每个探测簇建一张表）。

**量化误差对排序的影响**：令 $e=x-\hat x$，则

$$
\lVert q-x\rVert^2=\lVert q-\hat x\rVert^2-2\langle q-\hat x,e\rangle+\lVert e\rVert^2,
$$

从而

$$
\left\lvert\lVert q-x\rVert^2-\lVert q-\hat x\rVert^2\right\rvert
\le 2\lVert q-\hat x\rVert\,\lVert e\rVert+\lVert e\rVert^2 .
$$

真实距离接近时，误差项足以翻转排序：ADC 可能让真实更近但重建误差大的向量排后，或让重建错误方向恰好靠近查询的向量排前。$m$ 或 $K^\ast$ 增大通常降低 $\lVert e\rVert$，但内存、制表与训练成本上升；误差也不均匀，离分布远的查询、簇边界与低密度区域更易排错。这是“只能提高码率不能保证召回”的原因，需要残差、OPQ 与重排配合并在真实数据评测。

### 残差、OPQ、重排与 Faiss 实践

1. **残差（IVFADC）**：编码 $r=x-c_{L(x)}$ 而非 $x$，重建 $\hat x=c_{L(x)}+\hat r$。$r$ 位于簇中心附近，各维方差通常更小，同等码率下 $\lVert e\rVert$ 更小；代价是每个被探测簇 $j$ 要用 $q-c_j$ 建一张 ADC 表（约 $n_{\mathrm{probe}}K^\ast d$ 次运算），且需知道候选所属簇。簇不纯或质心质量差时残差收益可能缩小。
2. **OPQ（Optimized Product Quantization）**：若各子空间方差/相关性很不均衡（有的维度波动大、有的几乎恒定），均匀切分后某些子空间“装不下”变化、另一些浪费码本。OPQ 学习一个正交旋转（可配合降维到 $D<d$）后再做 PQ，使子空间方差与信息更均衡，从而同码长下降低误差。Faiss wiki 的索引工厂支持 OPQ，要求降维后 $D$ 为 $m$ 的倍数、$D\le d$，常取 $D=4m$（每子空间约 4 维）作为起点 [Faiss wiki](source:faiss-wiki)。旋转不改变内积/欧氏几何，可折入查询变换；它解决“切分不合适”，不能消除所有误差。
3. **重排（rerank）**：第一阶段取回 $R$ 个候选，再用全精度或更高精度向量重算距离。若阶段一候选集为 $C_R(q)$、真实 top-$k$ 为 $T_k(q)$，任何重排器只能在这 $R$ 个候选中排序，故最终召回不超过**候选覆盖率**（候选集中包含多少真 top-$k$）：

$$
\mathrm{Recall@}k_{\text{final}}
\le r_{\mathrm{cand}}(R,k)
=\frac{1}{Q}\sum_{q=1}^{Q}\frac{\lvert C_R(q)\cap T_k(q)\rvert}{k}.
$$

若阶段一取回的是 $R$ 个候选并记其 recall@R 为 $\mathrm{Recall@}R_{\text{stage1}}=\frac{1}{Q}\sum_q\frac{|C_R(q)\cap T_R(q)|}{R}$，因为 $T_k(q)\subseteq T_R(q)$ 且 $k\le R$，有

$$
r_{\mathrm{cand}}(R,k)
=\frac{1}{kQ}\sum_q\lvert C_R(q)\cap T_k(q)\rvert
\le \frac{1}{kQ}\sum_q\lvert C_R(q)\cap T_R(q)\rvert
=\frac{R}{k}\,\mathrm{Recall@}R_{\text{stage1}},
$$

故 $r_{\mathrm{cand}}(R,k)\le\min\!\bigl(1,\frac{R}{k}\mathrm{Recall@}R_{\text{stage1}}\bigr)$。这个界通常很松：$R=100$、$k=10$ 时，即使阶段一 recall@100=0.94，候选集仍可能包含全部真 top-10（候选覆盖率 1.0）；反之 recall@100 很高也可能漏掉 top-1。决定最终重排召回的是对**真 top-$k$ 的覆盖率**，必须直接测量，不能用 recall@R 代替（当 $R<k$ 时连返回 $k$ 个真近邻都不可能）。重排的代价是读取 $R$ 条全精度向量（内存/SSD 带宽或 IO）、$R$ 次全维距离与额外存储；$R$ 常取 $k$ 的数倍到数十倍，需在候选覆盖率、算力与延迟间取舍。Faiss 的 `...x4fs,RFlat` 等组合体现“先压缩召回、再 refine 全精度”的路线，具体参数须按数据实测 [Faiss wiki](source:faiss-wiki)。
4. **Faiss 与 GPU**：Faiss 提供 Flat、IVF、PQ/OPQ、HNSW 等索引族与 GPU 实现 [faiss-2017](source:faiss-2017)。原始论文（Johnson、Douze、Jégou，2017；同行评议，IEEE Transactions on Big Data 2021）介绍 GPU $k$-选择与压缩域检索，报告在 4 张 Maxwell Titan X 上 35 分钟构建 Yfcc100M 的 9,500 万图像近邻图、12 小时内连接 10 亿向量；这些数字依赖 2017 年硬件、数据集与实现，不能直接当今天任意硬件的承诺 [faiss-2017](source:faiss-2017)。索引工厂字符串把索引族、簇数、粗量化器与量化参数串起来便于系统化压测，可用组合随版本变化 [Faiss wiki](source:faiss-wiki)。

### IVF-PQ 查询流程与参数联合分析

```text
IVFPQ-SEARCH(q, k, nprobe, R):
  # 输入：查询 q、返回 k、探测簇数 nprobe、重排候选 R>=k
  # 假定已训练：质心 C[1..nlist]、PQ 码本 codebook[1..m][1..K*]
  if coarse quantizer == flat:
    coarse = [dist(q, C[j]) for j in 1..nlist]   # O(nlist*d)
  else:
    coarse = hnsw_coarse_search(q, nlist)         # 如 M=32 的图，代价另计
  probe = indices of nprobe smallest entries of coarse
  heap = top-R candidates by ADC distance
  for j in probe:
    if residual:
      q_res = q - C[j]
      build T[j][s][t] = dist(q_res^(s), codebook[s][t])  # O(K* d) 每簇
    else:
      build T[s][t] once for q                          # O(K* d) 总
    for (id, code) in posting_list[j]:
      d_hat = sum_{s=1..m} T[j][s][code[s]]             # O(m) 每候选
      if heap not full or d_hat < max(heap): push(heap,(d_hat,id))
  if rerank:
    fetch full vectors of heap ids (RAM/SSD)
    rescore with exact dist(q, x)                        # O(R*d) + I/O
    return top k by exact distance
  return top k by ADC distance
```

Flat 粗量化器且无重排时，主要代价为

$$
C_{\mathrm{query}}\approx n_{\mathrm{list}}d
+\underbrace{n_{\mathrm{probe}}\frac{N}{n_{\mathrm{list}}}\cdot c_{\mathrm{list}}}_{\text{候选扫描}}
+\underbrace{n_{\mathrm{probe}}K^\ast d}_{\text{残差制表，若直接 PQ 则一次 }K^\ast d}
+\underbrace{Rd}_{\text{重排，若有}},
$$

其中 $c_{\mathrm{list}}=m$ 次查表加法（PQ）或 $2d$（Flat）。由此可识别三类瓶颈：粗质心扫描 $n_{\mathrm{list}}d$；候选扫描（$n_{\mathrm{probe}}$ 大或簇不均）；重排（$R$ 大时的全精度读取与 $Rd$）。残差 ADC 的制表随 $n_{\mathrm{probe}}$ 增加，直接 PQ 则只建一次表。

用“质心距离成本 ∝ $d$、码字查表成本 ∝ $m$”的简化模型最小化 $n_{\mathrm{list}}d+(Nn_{\mathrm{probe}}/n_{\mathrm{list}})m$，得

$$
n_{\mathrm{list}}^\ast=\sqrt{\frac{N\,n_{\mathrm{probe}}\,m}{d}} .
$$

代入 $N=10^8$、$n_{\mathrm{probe}}=32$、$m=16$、$d=768$，得 $n_{\mathrm{list}}^\ast=\sqrt{10^8\times32\times16/768}\approx8{,}165$。该模型说明在 Flat 粗量化下 $n_{\mathrm{list}}$ 并非越大越好；真实系统还要满足簇纯度与召回，且硬件成本不同，不能直接用公式替代压测。若把粗量化器换成 HNSW，第一项不再线性于 $n_{\mathrm{list}}$，同一召回下可允许更大的 $n_{\mathrm{list}}$ 与更细的簇。

**联合调参逻辑**：整体召回受“真近邻落在所探测簇内”（粗召回，由 $n_{\mathrm{list}}$、$n_{\mathrm{probe}}$、粗量化器与簇质量决定）和“簇内 PQ 近似能把真近邻排进靠前候选”（由 $m$、$K^\ast$、残差/OPQ 与重排 $R$ 决定）两个串联关卡约束。只增大 $n_{\mathrm{probe}}$ 而不提高簇纯度/改粗量化器，收益有限；只增大 $m$ 而不探测足够簇，真近邻可能根本不在候选里；若真近邻已在候选中，增大 $m$ 或加重排才主要改善排序。建议顺序：在内存预算下先定 $m$ 与 $n_{\mathrm{list}}$（决定每向量码长与簇数），再调 $n_{\mathrm{probe}}$ 与重排 $R$ 达目标召回，最后测延迟/QPS；所有候选配置在等召回目标下比较。

## 手算示例：1 亿向量的 IVF-PQ 存储、扫描与召回

**示例一：存储与压缩比。** 取 $N=10^8$、$d=768$、FP32、$n_{\mathrm{list}}=65{,}536$、$K^\ast=256$、ID 4 B。原始向量 $307.2$ GB；质心表 $65{,}536\times768\times4\approx201.3$ MB；码本 $K^\ast d\times4=256\times768\times4=786{,}432$ B≈0.79 MB。三种 $m$：

| $m$ | 码字/向量 | 码字总量 | ID 总量 | 总内存（含质心、码本） | 相对 FP32 向量压缩比 |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 8 | 8 B | 800 MB | 400 MB | 约 1.402 GB | 约 219 倍 |
| 16 | 16 B | 1.6 GB | 400 MB | 约 2.202 GB | 约 140 倍 |
| 48 | 48 B | 4.8 GB | 400 MB | 约 5.402 GB | 约 57 倍 |

注意总压缩比低于“纯码字压缩比”384/192/64 倍；且若需全精度重排，原始向量 307.2 GB 需另存（通常 SSD/分片），不能由 2 GB 压缩索引替代。

**示例二：一次查询的候选与运算量。** 仍取 $N=10^8$、$n_{\mathrm{list}}=65{,}536$、$n_{\mathrm{probe}}=32$、$m=16$、$K^\ast=256$、$R=400$、均匀簇、Flat 粗量化：

- 平均表长 $L=10^8/65{,}536\approx1{,}526$，扫描 $32\times1{,}526\approx48{,}828$ 条。
- 粗质心扫描 $65{,}536\times768\approx50.33\times10^6$ 次乘加。
- 直接 PQ 建表一次约 $256\times768=196{,}608$ 次；残差 ADC 每探测簇一张，$32\times196{,}608\approx6.29\times10^6$ 次。
- 候选查表 $48{,}828\times16\approx0.781\times10^6$ 次加法。
- 重排 $400\times768=0.307\times10^6$ 次乘加，另读 $400\times3{,}072\approx1.23$ MB 全精度向量。
- 精确暴力扫描 $10^8\times768=76.8\times10^9$ 次乘加。

合并约 $50.33+6.29+0.78+0.31\approx57.7$ 百万次运算，相对暴力少约 1,330 倍；但**粗质心扫描独占约 87%**。所以只调小 $n_{\mathrm{probe}}$ 或减 $m$ 不会让查询“快一个数量级”，必须解决 $n_{\mathrm{list}}d$ 的粗扫（换 HNSW 粗量化器、减少 $n_{\mathrm{list}}$ 或两级索引）。若 $n_{\mathrm{probe}}$ 从 32 增到 64，候选与制表大致翻倍，延迟也随之上升。

**示例三：玩具 PQ 与 ADC。** 取 $d=4$、$m=2$、$K^\ast=2$（实际常用 256，这里仅核算流程）。码本 $C_1=\{(0,0),(2,0)\}$、$C_2=\{(0,0),(0,2)\}$，数据库向量 $x=(0.2,0.1,1.9,2.1)$。

- 第 1 段 $(0.2,0.1)$ 到 $(0,0)$ 平方距离 $0.05$，到 $(2,0)$ 为 $3.25$，故 $c_1(x)=0$；
- 第 2 段 $(1.9,2.1)$ 到 $(0,0)$ 为 $8.02$，到 $(0,2)$ 为 $3.62$，故 $c_2(x)=1$；
- 码字 $(0,1)$，重建 $\hat x=(0,0,0,2)$，重建平方误差 $\lVert x-\hat x\rVert^2=0.04+0.01+3.61+0.01=3.67$。

查询 $q=(0,0,0,2)$：真实 $\lVert q-x\rVert^2=3.67$。ADC 表为第 1 段 $T[1,0]=0,T[1,1]=4$，第 2 段 $T[2,0]=4,T[2,1]=0$，码字 $(0,1)$ 给出 $\tilde d^2=0+0=0$。若另有 $x'=(0,0,0,2.5)$，真实距离 $0.25$，它可能在 ADC 下排在 $x$ 后。$K^\ast=256$、$m=16$ 时误差远小于此，但排序翻转机制不变，需要合理码率、残差/OPQ 或重排。

**示例四：重排与候选覆盖率。** 设第一阶段返回 $R=100$ 个候选，实测这些候选平均包含真 top-10 的 9.7 条（候选覆盖率 $r_{\mathrm{cand}}(100,10)=0.97$），则任何重排的最终 recall@10 不超过 0.97；要把最终召回推到 0.99，必须把候选覆盖率提高到至少 0.99（通过增大 $R$、改善阶段一或减少量化误差），并直接测覆盖率。若某实验只报告阶段一 recall@100=0.97，不能断定 top-10 覆盖率也是 0.97：它可能漏掉的是排名 11–100 的 3 条而保留全部 top-10（覆盖率 1.0），也可能漏掉 top-1；必须实测 $C_R\cap T_k$。若真近邻所在簇未被探测（如前述假设有 15% 查询的真近邻簇排名在 16 之外），这些真近邻对任何 $R$ 与重排都不可见，recall@1 上限相应约为 0.85。

## 对比与权衡：参数与方案选择

| 参数/设计 | 主要控制 | 增大或启用的收益 | 代价与失效条件 |
| --- | --- | --- | --- |
| $n_{\mathrm{list}}$ | 簇数、平均表长 $N/n_{\mathrm{list}}$ | 簇更纯、固定 $n_{\mathrm{probe}}$ 时扫描更少 | 质心内存 $4n_{\mathrm{list}}d$ 与训练量上升；Flat 粗扫 $n_{\mathrm{list}}d$ 增长 |
| $n_{\mathrm{probe}}$ | 探测簇数 | 粗召回上升、减少漏簇 | 候选扫描与残差制表近似线性增长；簇不均衡时 p99 差；收益递减 |
| $m$（$K^\ast=256$） | 码长与子空间维数 $d/m$ | 码长增加、通常降低量化误差 | 内存与 ADC 查表线性增长；过大后可能不如标量量化；需重训码本 |
| $K^\ast$ | 每子空间码本大小与比特/码字 | 降低量化误差 | 码长、码本内存 $4K^\ast d$ 与查表尺寸增长 |
| 残差 IVFADC | 对 $x-c_j$ 量化 | 簇内方差小，同码率下误差更低 | 每探测簇建表、需簇归属；簇不纯时收益缩小 |
| OPQ | 学习正交旋转/降维 | 均衡子空间方差，降低 PQ 误差 | 多一次训练/变换；与码本耦合，更新需重训 |
| 重排 $R$ | 全精度候选数 | 纠正码字排序错误 | 最终召回 ≤ 候选覆盖率 $r_{\mathrm{cand}}(R,k)$；recall@R 仅给出松上界 $(R/k)\mathrm{Recall@}R$；增加原始向量存储、I/O 与 $Rd$ 计算 |
| 粗量化器 HNSW | 质心搜索方式 | 消除 $n_{\mathrm{list}}d$ 粗扫，允许更大簇数 | 图构建/内存与过滤下有效性；实现更复杂 |

**方案选择**：内存受限的千万到亿级数据，IVF-PQ（或残差/OPQ + 重排）是常见路线；百万级且内存充足、p99 敏感时优先内存图索引（见 [图索引与 HNSW](unit:app.rag.ann.graph)）；粗扫或簇不均成为瓶颈时换 HNSW 粗量化器或按表长均衡；原始向量存 SSD 的十亿级方案见 [磁盘索引与内存层级](unit:app.rag.ann.disk)。召回正式定义、统计误差与基准见 [召回、延迟、内存与基准](unit:app.rag.ann.tradeoff)；过滤下参数需按过滤切片重测，见 [过滤检索、更新与删除](unit:app.rag.ann.filter)。

## 误区、反例与失效条件

1. **误区：$n_{\mathrm{probe}}$ 越大越好，设成 $n_{\mathrm{list}}$ 最稳。** 扫描量随 $n_{\mathrm{probe}}$ 线性增长；即使扫遍所有表，PQ 码仍带量化误差，并非精确。应以目标召回下最小 $n_{\mathrm{probe}}$ 为准。
2. **误区：PQ 只是省内存，调大 $m$ 能无限降误差。** 码长受内存预算限制；$m$ 增大使码字、ADC 查表、码本训练成本都上升，单位比特数有限时误差不会消失；分布漂移、簇边界与离群点会放大误差。残差、OPQ、重排可缓解，但重排受候选覆盖率 $r_{\mathrm{cand}}(R,k)$ 限制（recall@R 不能直接当作该覆盖率）。
3. **误区：IVF 簇大致等大，按平均值估延迟即可。** $k$-means 产生长尾簇；查询命中大簇时扫描、p99 与缓存行为显著恶化。需监控倒排表长度、查簇大小分布并必要时均衡聚类/重建。
4. **误区：$n_{\mathrm{probe}}$ 调小就能大幅提速。** Flat 粗量化器下粗扫 $n_{\mathrm{list}}d$ 与 $n_{\mathrm{probe}}$ 无关；本单元示例中 $n_{\mathrm{probe}}=32$ 时粗扫占总运算约 87%。不换粗量化器或不降 $n_{\mathrm{list}}$，调小 $n_{\mathrm{probe}}$ 省不了主要成本。
5. **误区：码本和质心训练一次可永久使用。** 新领域、embedding 模型升级（向量空间改变）、切块策略改变或多语言数据混入都会让旧质心/码本失配；维度不同甚至无法编码。必须重训码本、重建索引并重调参数。
6. **误区：压缩比与 benchmark 数字可直接横比。** “压缩 192 倍”可能不含 ID/质心/码本/副本；“1 ms 查询”依赖 $N$、$d$、$n_{\mathrm{probe}}$、召回目标、硬件与是否重排。比较必须对齐数据、维度、目标召回、参数、线程、版本与指标定义。
7. **误区：用了残差就一定优于直接 PQ。** 残差依赖簇质量与簇纯度；若簇划分很差或表中混入远离质心的点，残差方差未必更小，而每探测簇建表是实实在在的开销。组合效果需在真实数据上验证。

## 前沿与开放问题（2024–2026）

- **过滤查询改变 IVF/PQ 的调参逻辑。** [Survey of Filtered Approximate Nearest Neighbor Search over the Vector-Scalar Hybrid Data](source:filtered-ann-survey-2025)（综述、预印本，arXiv:2505.06501，2025）指出过滤 ANN 此前定义、指标（如 selectivity 口径）与分类不统一，提出以剪枝为中心的分类并强调查询难度取决于数据—查询分布关系。对 IVF-PQ 的含义是：过滤会改变哪些簇/码字值得探测，无过滤的 $n_{\mathrm{probe}}$、$m$ 与召回曲线不能直接套用，需按匹配率与过滤器类型切片压测。
- **Faiss 索引工厂与工程演进。** [Faiss wiki](source:faiss-wiki)（官方文档，2025 快照）按规模给出 `IVF65536_HNSW32`/`IVF262144_HNSW32`/`IVF1048576_HNSW32` 等选型，说明训练样本量、OPQ 维数选择、PQ 码长与重排组合，还列出 RaBitQ 等更低位宽编码选项。文档随版本变化，复现应记录版本与参数。
- **GPU 与十亿级系统。** [Billion-scale similarity search with GPUs](source:faiss-2017)（Johnson 等，同行评议，IEEE Transactions on Big Data 2021；arXiv 2017）展示 GPU $k$-选择与压缩域检索在 10 亿向量上的图构建；硬件与实现已变化，其数字需按新硬件重测 [faiss-2017](source:faiss-2017)。
- **开放问题与争议。** 给定召回目标、过滤切片与内存预算自动选择 $n_{\mathrm{list}}$、$n_{\mathrm{probe}}$、$m$、码本与粗量化器；在线适应分布漂移与模型升级；更低比特量化（包括 1 bit 级）与残差/OPQ/重排的最优组合；GPU/HBM 与 CPU/SSD 分层的查询布局；以及过滤混合查询的统一基准与统计显著性，均无公认答案。过滤 ANN 综述将评估一致性与基准设计列为核心挑战 [Filtered ANN Survey](source:filtered-ann-survey-2025)。

## 自测与面试追问

**1. 概念：$n_{\mathrm{list}}$、$n_{\mathrm{probe}}$、$m$、$K^\ast$ 各控制什么？为什么存在粗召回上界？**
要点：$n_{\mathrm{list}}$ 是粗簇/倒排表数，$n_{\mathrm{probe}}$ 是查询探测的簇数；$m$ 是 PQ 子空间数，$K^\ast$ 是每子空间码本大小。真近邻只有所在簇被探测才会进入候选扫描，若其簇排名超过 $n_{\mathrm{probe}}$，码字与重排再强也无法召回。

**2. 计算：$N=5{,}000$ 万、$d=768$、FP32、$n_{\mathrm{list}}=65{,}536$、$n_{\mathrm{probe}}=16$、$m=16$、$K^\ast=256$、ID 4 B，求原始向量、索引总内存、压缩比与均匀假设下平均扫描候选数。**
要点：原始向量 $5\times10^7\times768\times4=153.6$ GB；码字 800 MB，ID 200 MB，质心约 201.3 MB，码本约 0.79 MB，总计约 1.202 GB，压缩约 $153.6/1.202\approx128$ 倍；平均表长 $5\times10^7/65{,}536\approx763$，扫描候选约 $16\times763\approx12{,}207$ 条。

**3. 推导：写出 ADC 表与距离误差界，说明残差与 OPQ 各改善什么、不能改善什么。**
要点：$T_q[j,r]=\lVert q^{(j)}-c_{j,r}\rVert^2$，$\tilde d^2=\sum_jT_q[j,c_j(x)]$。令 $e=x-\hat x$，$\lVert q-x\rVert^2=\lVert q-\hat x\rVert^2-2\langle q-\hat x,e\rangle+\lVert e\rVert^2$，误差界 $2\lVert q-\hat x\rVert\lVert e\rVert+\lVert e\rVert^2$。残差对 $x-c_j$ 编码以减小簇内方差、降低 $\lVert e\rVert$；OPQ 旋转以均衡子空间方差、降低切分不当的误差；二者都不能突破粗召回上界，也不能保证近似距离不翻转排序，需重排/更高码率验证。

**4. 诊断：同样参数在 100 万条数据上 recall@10=0.95、延迟 2 ms，扩到 5,000 万条并更换新 embedding 后变为 0.65、p99 80 ms。排查顺序？**
要点：先测未过滤与过滤切片的暴力真值，区分粗召回、簇内 PQ 误差与数据/码本失配。固定 $n_{\mathrm{probe}}$ 只调 $n_{\mathrm{list}}$/簇看粗召回上界；测候选覆盖率 $r_{\mathrm{cand}}(R,k)$、阶段一 recall@R 与重排前/后召回；查倒排表长度分布与查询命中簇大小；检查新 embedding 下质心/码本是否按新分布重训、$n_{\mathrm{list}}$ 是否匹配新规模。修复：重训质心与码本并重建；必要时增大 $n_{\mathrm{list}}$、换 HNSW 粗量化器、均衡聚类、调 $n_{\mathrm{probe}}$/$m$，加入残差/OPQ 与重排；p99 关注大簇与原始向量重排 I/O。

**5. 设计：5,000 万条 768 维 chunk，内存 16 GB，200 QPS、p99 30 ms，允许一次全精度重排；给参数起点、估算与验证计划。**
要点：原始 FP32 向量 153.6 GB 无法入 16 GB，全精度重排须外置 SSD 或分片/降参考目标；内存可轻松容纳 $m=16$ 的 IVFADC（约 1.2 GB）。参数起点：$n_{\mathrm{list}}$ 在 65,536/262,144 间扫（wiki 1M–10M 档为 65,536，5,000 万应实测更大档），$m=16$，$n_{\mathrm{probe}}$ 扫 16–128，$R$ 扫 $10k\sim100$；Flat 粗扫 $65{,}536\times768\approx50.3$M 乘加若造成 p99 超限，换 HNSW 粗量化器或降 $n_{\mathrm{list}}$。重排 $R=100$ 每次需读约 307 KB，200 QPS 约 61 MB/s 加 IOPS，需 SSD 实测。验证：真实查询与过滤切片、暴力真值、粗召回上界、候选覆盖率与最终 recall@k、p50/p99、内存、构建/重训时间；对上述参数与是否残差/OPQ/粗量化器做帕累托扫描，并在验证集上留出测试集。

## 参考资料

- [Billion-scale similarity search with GPUs](source:faiss-2017)：Johnson、Douze、Jégou，同行评议（IEEE Transactions on Big Data 2021；arXiv 2017）；GPU $k$-选择、IVF/PQ 压缩域检索与十亿级构建，结果依赖 2017 年硬件和配置。
- [Faiss wiki: guidelines and index selection](source:faiss-wiki)：Faiss 贡献者，官方文档（GitHub Wiki，2025 快照）；IVF 簇数与训练样本规模建议、大规模 `IVF..._HNSW32` 分档、PQ/OPQ 码长与维数选择、重排组合及实现限制。
- [Survey of Filtered Approximate Nearest Neighbor Search over the Vector-Scalar Hybrid Data](source:filtered-ann-survey-2025)：综述、预印本（arXiv:2505.06501，2025）；混合数据集/查询与指标定义、剪枝分类与查询难度分析，说明过滤下参数与评估需按分布切片。
- [SPANN: Highly-efficient Billion-scale Approximate Nearest Neighbor Search](source:spann-2021)：同行评议（NeurIPS 2021；arXiv:2111.08566，2021）；层级均衡聚类与倒排表磁盘化思路，为理解簇不均衡与磁盘化 IVF 提供背景（磁盘机制见下一单元）。

## 覆盖检查与边界

本单元覆盖简报 `app.rag.ann.ivf` 的全部 5 个要点：① $n_{\mathrm{list}}$/$n_{\mathrm{probe}}$ 决定粗簇与探测数，推导 $S_{\mathrm{IVF}}=n_{\mathrm{probe}}N/n_{\mathrm{list}}$、粗召回上界、$n_{\mathrm{probe}}$ 上升但边际递减、簇不均衡与训练样本需求；② PQ 将向量切为 $m$ 段、每段聚成 $K^\ast$ 个码字，推导码长 $b_{\mathrm{code}}=m\lceil\log_2K^\ast\rceil/8$、压缩比 $4d/m$（$K^\ast=256$）、ADC 查表公式与制表成本；③ 给出误差恒等式与上界，说明残差编码（IVFADC）、OPQ 旋转、更高码率与全精度重排，推导重排受候选覆盖率 $r_{\mathrm{cand}}(R,k)$ 的限制（$r_{\mathrm{cand}}(R,k)\le(R/k)\mathrm{Recall@}R$，recall@R 不能直接当作 top-$k$ 覆盖率）；④ 说明 Faiss 的 Flat/IVF/PQ/OPQ/HNSW 索引族与 GPU 实现，引用 2017 论文的十亿级构建条件与 2025 wiki 的索引工厂分档、训练样本建议；⑤ 说明 $n_{\mathrm{list}}$、$n_{\mathrm{probe}}$、$m$、$K^\ast$、粗量化器与重排如何共同决定召回、内存与延迟，给出 Flat 粗扫占比约 87% 的算例、$n_{\mathrm{list}}^\ast$ 平衡式与联合调参顺序。补充覆盖 OPQ、残差、ADC 误差界与 Faiss 索引工厂。

边界：HNSW 的多层图、$M$/$ef$、图更新与过滤导航归 [图索引与 HNSW](unit:app.rag.ann.graph)；召回指标正式口径、统计误差、p50/p99、基准协议与帕累托选型归 [召回、延迟、内存与基准](unit:app.rag.ann.tradeoff)；过滤策略阈值、墓碑删除、租户隔离与权限时机归 [过滤检索、更新与删除](unit:app.rag.ann.filter)；SSD 上 SPANN 的层级均衡聚类、页缓存与磁盘 I/O 模型归 [磁盘索引与内存层级](unit:app.rag.ann.disk)。嵌入表示与训练归 [稠密检索与表示](topic:app.rag.dense)；算法与复杂度基础归 [算法、数据结构与复杂度](topic:fnd.eng.algorithms)；GPU 内核与显存体系归 [GPU 架构与性能模型](topic:sys.hw.gpu)；向量库生产生命周期、增量与权限传播归 [生产化与治理](topic:app.rag.production)。本单元不重复这些主题的推导与工程实现。

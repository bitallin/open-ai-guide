# 写作简报 · 向量索引与近似最近邻

- 主题 ID：`app.rag.ann`
- 所属方向：`app.rag` · 信息检索与 RAG
- 主题页文件：`src/content/handbook/apps/rag/ann.md`
- 单元目录：`src/content/handbook/apps/rag/ann/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.eng.algorithms, app.rag.dense
- 相关主题：app.rag.ir, app.rag.production, sys.inf.serving, sys.hw.storage
- 方向调研笔记：`docs/apps-theory/research/app.rag.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

精确最近邻在大规模向量上代价过高，ANN 索引以少量召回损失换取亚线性查询；HNSW、IVF、PQ 及其组合、过滤器与磁盘索引（DiskANN/SPANN）构成向量库的核心数据结构。

## 本模块知识单元（按顺序写独立文件）

### 1. 图索引与 HNSW（`app.rag.ann.graph`）
- 文件：`src/content/handbook/apps/rag/ann/graph.md`
- order：1
- 摘要：HNSW 构建多层可导航小世界图，查询从上层粗粒度入口逐层贪心下降，在效率与召回之间提供可调参数。
- 必须覆盖的要点：
  - 多层结构让上层负责长程跳跃、底层负责精细邻域搜索
  - 参数 M 与 efConstruction/efSearch 分别控制连通性、构建与查询精度
  - 图索引内存占用高且更新需处理邻居重连，删除常用墓碑标记
  - 召回率随 efSearch 提升而上升，延迟近似线性增长，需压测选点
  - HNSW 的 $M$、$efConstruction$、$efSearch$ 权衡图构建与查询；过滤条件会改变图导航的有效性
- 绑定来源 ID：hnsw-2016、annbench-2018、filtered-ann-survey-2025、faiss-wiki

### 2. 倒排文件与乘积量化（`app.rag.ann.ivf`）
- 文件：`src/content/handbook/apps/rag/ann/ivf.md`
- order：2
- 摘要：IVF 先用 k-means 把向量聚成粗簇，查询只搜索最近若干簇；PQ 将向量分段量化，以码本压缩存储并做非对称距离计算。
- 必须覆盖的要点：
  - IVF 的 nlist 与 nprobe 控制候选簇数量，nprobe 越大召回越高
  - 乘积量化把向量切为子空间分别聚类，用码字 ID 近似存储
  - PQ 大幅降低内存但引入量化误差，可结合残差编码与重排修正
  - Faiss 提供 IVF、PQ、HNSW 与 GPU 实现，是常用索引工具
  - IVF 的 $nlist$/$nprobe$ 与 PQ 子空间数共同决定召回、内存与延迟，需按数据分布调参
- 绑定来源 ID：faiss-2017、faiss-wiki、filtered-ann-survey-2025

### 3. 召回、延迟、内存与基准（`app.rag.ann.tradeoff`）
- 文件：`src/content/handbook/apps/rag/ann/tradeoff.md`
- order：3
- 摘要：ANN 没有免费午餐：索引结构在召回率、查询延迟、构建时间与内存/磁盘之间取舍，需要用基准与业务指标共同选型。
- 必须覆盖的要点：
  - 以 recall@k 对照暴力检索，并同时记录 p50/p99 延迟与内存占用
  - 百万级与十亿级场景的参数与结构选择差异巨大，需按规模压测
  - ANN-Benchmarks 提供标准化数据集与算法比较，但需警惕过拟合基准
  - 量化、降维与 HNSW+IVF/PQ 组合可在成本约束下逼近目标召回
  - 没有普适最优索引；召回-延迟-内存-更新成本需在真实查询与硬件上画帕累托曲线
- 绑定来源 ID：annbench-2018、vectordb-2023、faiss-wiki、filtered-ann-survey-2025

### 4. 过滤检索、更新与删除（`app.rag.ann.filter`）
- 文件：`src/content/handbook/apps/rag/ann/filter.md`
- order：4
- 摘要：生产向量库需支持元数据过滤、实时增删改与多租户隔离；朴素的先过滤或后过滤都会导致召回不足或效率低下。
- 必须覆盖的要点：
  - 范围过滤与后过滤可能在目标子集中召回不足，需要过滤感知的索引遍历
  - 删除与更新通过墓碑、压缩与周期重建平衡一致性与查询性能
  - 多租户常用分区、命名空间或标量过滤隔离，避免跨租户召回
  - 索引参数需随数据分布与规模漂移重调，并监控召回抽样
  - 过滤选择性从低到高会改变预过滤/后过滤/过滤图策略的最优选择，权限过滤必须早于生成
- 绑定来源 ID：faiss-wiki、hnsw-2016、filtered-ann-survey-2025

### 5. 磁盘索引与内存层级（DiskANN 与 SPANN）（`app.rag.ann.disk`）
- 文件：`src/content/handbook/apps/rag/ann/disk.md`
- order：5
- 摘要：十亿级向量超出内存时，索引须利用 SSD 与压缩编码做磁盘感知搜索；DiskANN 的 Vamana 图与 SPANN 的质心-倒排混合结构代表两条路线，核心是减少随机读并控制延迟。
- 必须覆盖的要点：
  - 内存索引容量受 RAM 约束；磁盘索引把完整向量与邻接放在 SSD，内存只保留压缩导航信息
  - DiskANN/Vamana 用内存中的压缩编码导航、按需从 SSD 读邻居，以少量随机读换取高召回
  - SPANN 在内存保留质心与剪枝信息、磁盘保存倒排列表，按质心邻近与边界剪枝减少访问
  - 页面缓存、分区与副本、更新合并及查询过滤都会改变延迟与召回，必须基准化而非只看复杂度
- 绑定来源 ID：diskann-2019、spann-2021、filtered-ann-survey-2025、faiss-wiki

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `hnsw-2016` · paper · 2016 · Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs — Malkov, Yashunin；同行评议；HNSW 图索引 https://arxiv.org/abs/1603.09320
- `faiss-2017` · paper · 2017 · Billion-scale similarity search with GPUs — Johnson, Douze, Jégou；同行评议；Faiss 向量检索库与 GPU 实现 https://arxiv.org/abs/1702.08734
- `annbench-2018` · paper · 2018 · ANN-Benchmarks: A Benchmarking Tool for Approximate Nearest Neighbor Algorithms — Aumüller, Bernhardsson, Faithfull；同行评议；ANN 算法基准与实验方法 https://arxiv.org/abs/1807.05614
- `diskann-2019` · paper · 2019 · DiskANN: Fast Accurate Billion-point Nearest Neighbor Search on a Single Node — Subramanya et al.；同行评议；SSD 图索引 https://www.microsoft.com/en-us/research/publication/diskann-fast-accurate-billion-point-nearest-neighbor-search-on-a-single-node/
- `spann-2021` · paper · 2021 · SPANN: Highly-efficient Billion-scale Approximate Nearest Neighbor Search — Qi Chen, Bing Zhao, Haidong Wang et al.；同行评议（NeurIPS 2021）；内存—磁盘混合倒排 ANN https://arxiv.org/abs/2111.08566v1
- `filtered-ann-survey-2025` · survey · 2025 · Survey of Filtered Approximate Nearest Neighbor Search over the Vector-Scalar Hybrid Data — Yanjun Lin, Kai Zhang, Zhenying He et al.；综述；过滤近似最近邻 https://arxiv.org/abs/2505.06501v1
- `faiss-wiki` · docs · 2025 · Faiss wiki: guidelines and index selection — Faiss contributors；官方文档 Wiki；索引选型与实现说明 https://github.com/facebookresearch/faiss/wiki

单元绑定来源：
- `annbench-2018` · paper · 2018 · ANN-Benchmarks: A Benchmarking Tool for Approximate Nearest Neighbor Algorithms — Aumüller, Bernhardsson, Faithfull；同行评议；ANN 算法基准与实验方法 https://arxiv.org/abs/1807.05614
- `diskann-2019` · paper · 2019 · DiskANN: Fast Accurate Billion-point Nearest Neighbor Search on a Single Node — Subramanya et al.；同行评议；SSD 图索引 https://www.microsoft.com/en-us/research/publication/diskann-fast-accurate-billion-point-nearest-neighbor-search-on-a-single-node/
- `faiss-2017` · paper · 2017 · Billion-scale similarity search with GPUs — Johnson, Douze, Jégou；同行评议；Faiss 向量检索库与 GPU 实现 https://arxiv.org/abs/1702.08734
- `faiss-wiki` · docs · 2025 · Faiss wiki: guidelines and index selection — Faiss contributors；官方文档 Wiki；索引选型与实现说明 https://github.com/facebookresearch/faiss/wiki
- `filtered-ann-survey-2025` · survey · 2025 · Survey of Filtered Approximate Nearest Neighbor Search over the Vector-Scalar Hybrid Data — Yanjun Lin, Kai Zhang, Zhenying He et al.；综述；过滤近似最近邻 https://arxiv.org/abs/2505.06501v1
- `hnsw-2016` · paper · 2016 · Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs — Malkov, Yashunin；同行评议；HNSW 图索引 https://arxiv.org/abs/1603.09320
- `spann-2021` · paper · 2021 · SPANN: Highly-efficient Billion-scale Approximate Nearest Neighbor Search — Qi Chen, Bing Zhao, Haidong Wang et al.；同行评议（NeurIPS 2021）；内存—磁盘混合倒排 ANN https://arxiv.org/abs/2111.08566v1
- `vectordb-2023` · survey · 2023 · Vector database management systems: Fundamental concepts, use-cases, and current challenges — Pan, Wang, Li；综述；向量数据库概念、过滤与挑战 https://arxiv.org/abs/2309.11322

## 技术演进上下文

- 阶段「核心瓶颈」：规模化暴露检索质量和工程瓶颈：ANN 索引在召回与延迟间权衡，固定分块丢失上下文，词项与语义单路各有盲区，重排算力昂贵，多证据拼接又受位置偏置与噪声干扰。（局限：多路召回与重排叠加推高延迟和成本，检索错误向下游传播且组件级评估不足。）

## 岗位路径出现位置

- 推理优化工程师（`inference`）：进阶 · 应用侧性能预算
- RAG 与搜索算法工程师（`rag-search`）：核心阶段 · 稠密检索、索引与混合检索

## 写作要求

严格遵循 `docs/apps-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain apps` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

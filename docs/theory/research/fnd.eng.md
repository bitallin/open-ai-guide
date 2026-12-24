# 编程与计算基础（fnd.eng）方向调研报告

日期：2026-12-23 · 范围：`fnd.eng`（python、algorithms、os、networks）与拟新增 `fnd.eng.hpc`、`fnd.eng.os.containers`、`fnd.eng.networks.rpc-messaging` · 调研人：子 Agent（供主 Agent 定稿）

核验说明：arXiv 条目用 `python3 scripts/arxiv.py ids <id>` 与 arXiv abs 页双重核对；网页/书/标准用 `curl -L` 检查状态码（403 或超时均在下文及 JSON 的 `note` 标注）；会议状态用 OpenReview 核验。日期均为 2026-12-23。

## 结论摘要

1. 现有 4 主题 17 单元结构合理，但存在 3 类必须修正：Python GIL/线程安全口径停留在自由线程时代之前；数据库隔离级别、缓存与复制边界概念混杂；网络与 I/O 单元未覆盖 HTTP/2、HTTP/3/QUIC、TLS 1.3 及现代持久化语义。
2. `fnd.eng.hpc` 的 4 单元方向正确，但第 4 单元与 `sys.hw.gpu` 重叠，应改为以 Roofline、算术强度、并行扩展与通信下界为核心的性能模型单元；低精度格式、数值可复现性应写入要点。
3. `containers` 与 `rpc-messaging` 均有必要，但前者与 `agt.infra.runtime` 高度重叠，必须按“OS 机制基础 vs Agent 沙箱安全工程”切分；后者包含 RPC、消息队列、对象存储三块，建议以一个单元聚焦接口契约与失败语义，若篇幅超限再拆为两单元。
4. 已为 hpc 4 单元各整理 2–4 条经典来源，为 containers、rpc-messaging 各整理 2–3 条核心来源，并附 25 条以内 `sources.json` 建议条目。

## 1 现有目录审查

### 1.1 fnd.eng.python（5 单元）

| 单元 | 判断 | 具体问题与建议 |
| --- | --- | --- |
| `python-core` | **过时/易误导** | 只写“理解 GIL 与 C 扩展边界”，未覆盖 Python 3.13（2024-10-07，实验性 free-threaded）和 3.14（2025-10-07，PEP 779 将 free-threaded 列为官方支持构建，但仍非默认）。必须写明：GIL 是默认构建下解释器的执行互斥，不是用户数据的锁；`x += 1`、检查后修改等复合操作并不原子；C 扩展需通过 `Py_mod_gil` 等机制声明 GIL 依赖。建议补 free-threaded 下的引用计数/循环 GC、线程安全语义和性能取舍，保留容器摊还复杂度、迭代器/生成器、NumPy 向量化要点。 |
| `env-deps` | **偏窄** | 虚拟环境与版本锁定正确，但缺 `pyproject.toml`/PEP 517、518、621，锁文件与 hash pinning（uv、pip-tools、conda-lock），以及 ML 项目特有的 CUDA/cuDNN/驱动、系统库和构建依赖。配置/密钥要点应明确“不提交密钥、环境变量与密钥服务的边界”。现有 `missing-semester`、`software-carpentry` 过于通用，建议补 PyPA Packaging User Guide 与 uv 文档。 |
| `testing` | **缺 ML 语境** | pytest fixture、参数化、属性测试/收缩写得准确；缺浮点容差断言（绝对/相对误差、ULP）、形状/dtype/置换不变性等属性、随机种子与 flaky test 管理、GPU 标记与慢测试分层、对外部 API/文件系统/时钟的 mock。建议把“数值回归测试”列为明确要点。 |
| `quality-types` | **基本合理但偏窄** | mypy/Ruff 要点正确；建议补 NumPy/PyTorch 类型 stub、`Protocol`/泛型方差、strict 模式、pyright 与运行时 schema/数据校验的分工。需强调静态检查不能替代数值测试与集成测试。 |
| `experiment-repro` | **表述含糊、工具单点** | “Git 提交原子性”不准确：Git 的核心是快照与不可变对象模型，原子性主要体现在提交/引用更新，不应与事务原子性混同。缺数据版本（DVC/LakeFS/Git LFS）、容器镜像 digest、硬件/驱动指纹、GPU 非确定性来源（原子加、归约顺序、cuDNN benchmark、non-deterministic kernels）以及 seed/config/checkpoint 的关联。MLflow 只应作为工具示例，实验追踪应抽象为 code/data/config/env/metrics/artifacts 的绑定。与 `ev.res.repro` 的边界要写明：本单元讲工程机制，后者讲研究设计与统计复现。 |

### 1.2 fnd.eng.algorithms（4 单元）

- 主题 summary 写有“缓存友好的数据布局”，但 4 个单元均未覆盖这一要点；若保留在 summary，应补进 `data-structures`，否则建议移入 `fnd.eng.hpc.memory` 并改写 summary。
- `asymptotics`：要点 1 与要点 3 都提摊还分析，属于重复；需要区分最好/最坏/平均情况与摊还分析（后者是分析技术而非输入分布）。缺 RAM/字模型与位复杂度、输入编码、随机算法的期望复杂度；`P、NP、NP-hard 与判定问题边界` 漏了 NP-complete 与归约，且应说明 P vs NP 是开放问题、可计算性边界另有停机问题。
- `data-structures`：数组/哈希/平衡树/堆覆盖良好。建议补“数组连续布局 vs 指针追逐、缓存行与内存布局”，并明确 B 树与 B+ 树的区别（数据库索引用 B+ 树，见 networks 单元）；哈希表应补最坏情况（对抗性哈希、开放定址聚集）而不只期望 O(1)。
- `sorting-dp`：比较排序下界、计数/基数排序前提正确；建议补 Python `sorted` 的 Timsort（自适应、稳定）、外部排序（数据大于内存时的多路归并）、原地与稳定性权衡。DP 部分应明确状态数×转移代价的复杂度分析、记忆化 vs 表格、伪多项式与 NP-hard 边界，避免“所有 DP 都是多项式”的误解。
- `graph-approximation`：**标题与内容不符**。题目含“近似”，但要点只有 Bloom filter/LSH 等概率数据结构，没有 approximation ratio、PTAS 等近似算法。建议改名为“图算法与概率数据结构”（如 `graph-probabilistic`），或补近似算法；并补图存储（邻接表/邻接矩阵/CSR）、A*、强连通分量、负权/负环、最大流算法名（Ford-Fulkerson/Dinic）。LSH 应与 `app.rag.ann` 的向量检索明确边界；如需流式场景，可加 HyperLogLog/Count-Min Sketch 作为拓展。

### 1.3 fnd.eng.os（4 单元）

- `processes-threads`：调度要点“策略、时间片与优先级”已过时/过泛：Linux 自 6.6（2023）用 EEVDF 取代 CFS，仅讲时间片不准确。建议补 CFS→EEVDF、cgroup CPU 带宽/配额、CPU 亲和性与 NUMA 放置、fork/exec 与写时复制、信号、NPTL 1:1 线程模型，以及“模式切换 vs 上下文切换”。与 Python 的数据加载/服务并发建立联系。
- `virtual-memory`：关键表述“TLB 与多级页表加速翻译”不严谨——TLB 缓存翻译、加速访问；多级页表是节省页表空间的层级结构，代价是 page walk。`缺页触发换入` 过于笼统，应区分文件页读入、匿名页 swap、写时复制、零页。建议补大页、overcommit/OOM、`madvise`、memory cgroup、页缓存关系。该单元的“多级缓存/缓存行/伪共享/预取/NUMA”与 `fnd.eng.hpc.memory` 重叠：建议 OS 保留地址翻译、页表、TLB、缺页、NUMA，把缓存层次与数据布局移给 hpc.memory。
- `concurrency-sync`：**定义不准确**：“Python 的 GIL 只提供粗粒度互斥”会误导读者以为 GIL 保护用户数据；实际它序列化字节码执行，不保证复合操作原子性，free-threaded 构建下更不存在。建议区分并发模型（线程、进程、事件循环/协程、Actor）、同步原语（锁/条件变量/信号量/原子 CAS）、C/C++/CUDA 内存模型（acquire/release/relaxed、happens-before）、死锁/活锁/饥饿/优先级反转和反压；补 `asyncio`/事件循环与 Python 线程模型边界。
- `io-fs-perf`：**持久性与 mmap 语义过简**。`fsync` 的持久性依赖设备缓存/FUA/flush，创建/重命名后还需目录 fsync，`fdatasync` 与 `fsync` 语义不同；`write-back` 是脏页异步回写，不等于持久。`mmap` 可能减少一次数据拷贝，但会引入缺页、TLB shootdown，流式大文件未必更快，需注明反例。建议补 buffered vs `O_DIRECT`、`io_uring`/`epoll`、原子 rename、文件锁与 fd 语义。来源仅 `xv6`、`man-mmap` 过窄，建议补 OSTEP 持久化章节、Linux 性能文档与 `perf`/eBPF 说明；`strace` 开销大、火焰图是采样可视化，也应标注局限。

### 1.4 fnd.eng.networks（4 单元）

- `networking-http`：**过时/过窄**。当前要点实际停留在 HTTP/1.1 语义：缺 HTTP/2（多路复用、HPACK、流控）、HTTP/3（QUIC、UDP 上的流、0-RTT 重放风险）、TLS 1.3（1-RTT 握手、前向保密），以及现代 TCP 拥塞控制（CUBIC/BBR）、DNS/NAT、连接池、超时/重试、SSE/WebSocket/gRPC streaming。来源只有 RFC 9110，建议补 RFC 9113/9114/8446 与 Kurose-Ross；这一项对 LLM API、流式推理和 RPC 都是直接先修。
- `db-index-tx`：**隔离级别不精确**。ANSI SQL 有四档（含 Read Uncommitted）；PostgreSQL 的 Repeatable Read 实际是快照隔离（snapshot isolation），会出现写偏斜与读偏斜，Serializable 通过 SSI 实现；MySQL InnoDB 的实现又不同。应补 lost update、write skew、read skew、phantom 与“隔离级别≠具体实现”。查询部分建议补 join 算法（nested loop/hash/sort-merge）、代价优化器、统计信息与 `EXPLAIN`；B+ 树/覆盖索引要点可保留。
- `storage-wal-cache`：**范围混杂、重复**。一个单元同时塞入行存/列存、WAL、缓存一致性与主从复制，且“缓存一致性”与 CPU cache coherence 同名异义；“主从复制、读己之写与延迟”与 `replication-consensus` 重复。建议：本单元聚焦存储布局（行/列存、字典/RLE/bitpacking、向量化执行、谓词下推）、LSM-tree/SSTable/compaction 与 B+ 树对比、WAL（redo/undo、ARIES、检查组、fsync、写放大）以及应用缓存（cache-aside/write-through/write-behind、TTL、失效、缓存击穿/雪崩）。来源仅 SQLite 文档过窄，建议补 DDIA、PostgreSQL WAL 文档、RocksDB 文档、Parquet/Arrow 文档。
- `replication-consensus`：**关键细节缺失**。多数派日志复制不等于自动获得线性一致读：需要 leader lease、ReadIndex/ReadOnly 等线性一致读协议，并区分 linearizability（并发历史）与 serializability（事务）；CAP 只在网络分区期间要求取舍，PACELC 补延迟维度。建议补 FLP 不可能性、Byzantine 共识、状态机复制、quorum、2PC/分布式事务、一致性模型谱（线性/顺序/因果/最终），以及重试幂等与“恰好一次”的实现前提。不要同时在本单元重复 storage 单元的复制基础要点。

### 1.5 必须修正项（不超过 3 项）

| # | 涉及单元 | 必须修正的问题 | 处理要求 |
| --- | --- | --- | --- |
| 1 | `python.python-core`、`os.concurrency-sync` | GIL 与线程安全表述过时且会误导（“GIL 提供粗粒度互斥”不成立） | 改写为“默认 GIL 构建 + 可选 free-threaded 构建”；说明 GIL 不保护用户不变量、复合操作非原子、C 扩展 GIL 声明；把 Python 3.13/3.14、PEP 703/779 写入要点与来源。 |
| 2 | `networks.db-index-tx`、`storage-wal-cache`、`replication-consensus` | 事务隔离、缓存一致性、复制三组概念混淆并重复；storage 单元来源过窄 | 明确 PostgreSQL Repeatable Read=快照隔离、SSI 与写偏斜；缓存改述为应用缓存；删除 storage 中重复的主从复制要点；共识单元补线性一致读、线性一致 vs 串行化、FLP；补 DDIA/WAL/存储引擎来源。 |
| 3 | `networks.networking-http`、`os.io-fs-perf` | 现代协议栈与持久化/I/O 语义覆盖不足，来源单薄 | 补 HTTP/2、HTTP/3/QUIC、TLS 1.3、CUBIC/BBR、流式 API（RFC 9113/9114/8446）；补 fsync/fdatasync/目录 fsync/设备缓存、mmap 反例、O_DIRECT、io_uring；替换/补充过窄来源。 |

## 2 新主题验证

### 2.1 `fnd.eng.hpc`（数值计算与高性能计算基础）

**判断：4 个单元基本合理，建议保留 4 单元；但主题名与第 4 单元必须收边界。** “HPC”在中文语境容易指向集群/MPI/超级计算，本主题实际是单机数值基础 + 性能模型 + GPU 入门，建议标题改为“数值计算与性能基础（单机与加速器导论）”或至少加副标题；ID 可保留 `fnd.eng.hpc` 以维持稳定。先修 `fnd.eng.os`、`fnd.eng.algorithms`、`fnd.math.linear` 合理，建议把 `fnd.eng.python`、`fnd.dl.pytorch` 列为 related，`sys.hw.gpu`、`sys.hw.kernels`、`sys.train.efficiency` 建立跨域关联。

| 单元 | 建议范围与必含要点 | 与相邻主题的边界/去重 |
| --- | --- | --- |
| `floating` | IEEE 754-2019 binary32/binary64 格式、舍入模式、次正规数、NaN/Inf、ulp 与相对误差；前向/后向误差、条件数与算法稳定性；求和/点积/GEMM 的舍入与灾难性抵消；扩展低精度格式（FP16、BF16、TF32、FP8 E4M3/E5M2、OCP MX）与随机舍入、饱和语义；数值可复现性/归约顺序。 | 条件数、特征值/SVD 的数学定义归 `fnd.math.linear.eigen-svd`；本单元只讲“有限精度下误差如何放大”。混合精度的 AMP/loss scaling 配方归 `fnd.dl.training.numeric-stability`、`fnd.dl.pytorch.amp-data-compile`，这里只讲格式与误差理论。 |
| `memory` | 行/列主序、stride、padding、AoS/SoA；缓存行、缓存容量与带宽/延迟；循环分块、数据复用、预取；算术强度与内存墙的初步定义；以 CPU cache/DRAM 为主。 | 虚拟内存、页表、TLB、缺页、NUMA 机制归 `fnd.eng.os.virtual-memory`；本单元拥有 CPU cache/DRAM 与数据布局（建议把 OS 单元的缓存行/伪共享要点迁到此处）。GPU HBM/共享内存归 `sys.hw.gpu.memory`；NVMe/对象存储/数据加载归 `sys.hw.storage`；测量工具/基准归 `sys.hw.measure`。 |
| `blas` | BLAS Level 1/2/3 语义与访存模式；SIMD/向量化；GEMM 分块、打包、微内核与 Goto/BLIS 方法；LAPACK 的 LU/QR/Cholesky/SVD 求解、复杂度与稳定性；线程级与块级并行分解。 | 矩阵分解的数学性质与最小二乘归 `fnd.math.linear`；CUDA/Triton 内核、FlashAttention 归 `sys.hw.kernels`；分布式集合通信与集群并行归 `sys.train`/`sys.hw.accelerators`。本单元讲 BLAS/LAPACK 契约与单机数值实现，不重复写 CUDA 内核。 |
| `gpu-roofline` → 建议 `perf-model` | 从 Roofline 公式与算术强度、ridge point 出发；多级 Roofline（cache/DRAM/HBM/网络）与通信 Roofline；Amdahl/Gustafson、强/弱扩展与加速比；以 GPU 的最小必要执行模型（SIMT、内存层次）作为案例；用 GEMM/attention/decode 说明 compute/memory/communication bound。 | 与 `sys.hw.gpu`、`sys.hw.gpu.roofline` 直接重叠。建议把本单元重命名为 `perf-model`（或保留 id 但缩题为“Roofline、算术强度与性能建模”），明确**不教** SM/warp/occupancy/Tensor Core/CUDA/Triton；这些归 `sys.hw.gpu`、`sys.hw.kernels`。工具与 MFU/MLPerf 归 `sys.hw.measure`。 |

**边界结论**：`fnd.math.linear` 拥有线性代数的数学对象与条件数定义；`fnd.eng.hpc` 拥有浮点算术、误差分析、单机数据布局、BLAS/LAPACK 与性能模型；`sys.hw` 拥有 GPU/加速器硬件、CUDA/Triton 内核、存储层次与性能工具；`fnd.dl.training`/`pytorch` 拥有混合精度训练配方。按此分工可消除绝大多数重叠。若要强调数值可复现性，建议在 `floating` 增加“非结合性、归约顺序、确定性原子加”要点，并链接 `samepath-2026`。

### 2.2 `fnd.eng.os.containers`（虚拟化、容器与隔离）

**判断：必须新增，但必须与 `agt.infra.runtime` 切分。** 现状是 `agt.infra.runtime` 已包含 4 个单元：isolation-primitives（namespace/cgroup/seccomp）、container-vs-vm（Firecracker/Kata）、userspace-kernel（gVisor）、hardening（NIST/权限收缩）；`fnd.eng.os.containers` 若照搬会严重重复。建议定位为**OS 机制与生命周期基础**，Agent 沙箱安全选择留给 `agt`。

建议 5 个要点：

1. 虚拟化谱系：硬件虚拟机（hypervisor、guest 内核、EPT/特权级）→ microVM → OS 级容器 → 用户态内核/库 OS 的隔离边界、启动/密度/兼容性取舍。
2. Linux 隔离原语：8 类 namespace（mnt、pid、net、user、uts、ipc、cgroup、time）、`pivot_root`/rootfs、capabilities、seccomp-bpf、LSM；明确“namespace 不是完整安全边界”。
3. 资源控制：cgroup v2 的 cpu/memory/pids/io 控制器、配额与节流、OOM、CPU 亲和性/NUMA；与调度、内存单元衔接。
4. 镜像与运行时：OCI image 分层、内容寻址 digest/manifest/config、overlayfs 与 whiteout；OCI runtime spec、runc/containerd 生命周期；镜像 digest 对可复现性的意义。
5. 隔离取舍与边界：共享内核攻击面、特权容器/宿主 socket、capability 收缩、microVM/用户态内核的对比；NIST SP 800-190 的威胁清单只作对照，不展开 Agent 加固流程。

**与 agt 的切分建议**：`agt.infra.runtime.isolation-primitives` 改为直接引用 `fnd.eng.os.containers`，只保留 Agent 场景的隔离影响；`container-vs-vm` 聚焦沙箱选型指标（启动延迟、密度、syscall 兼容、逃逸风险），不要重复 Firecracker 论文细节；gVisor 与 hardening 仍归 `agt`。Kubernetes 调度/编排、SBOM/供应链/密钥归 `agt.infra.security` 与 `sys`，不放本单元。一个单元容量可接受；若正文超过单页，可再拆 `virtualization` 与 `containers`，但当前知识树先保持一个单元。

### 2.3 `fnd.eng.networks.rpc-messaging`（RPC、消息队列与对象存储）

**判断：必须新增，但主题名下的三块内容分量偏重。** 建议作为一个“服务接口与数据交换”单元，用统一主线组织：**接口契约/序列化 → 同步 RPC → 异步消息/日志 → 对象存储 → 失败语义与选型**。若正文无法控制在一页，可拆为 `rpc` 与 `messaging-object-storage` 两单元。

建议要点：

1. **RPC 与 IDL**：请求/响应、stub、序列化与 schema 演进（Protobuf/proto3 的前向/后向兼容）、gRPC 的 HTTP/2 流式调用、deadline/timeout、重试与幂等、部分失败与“网络结果未知”；RPC 透明性幻觉。
2. **消息队列与日志**：queue/pub-sub/log 三种模型的差异；Kafka 分区日志、消费者组、offset、保留/回放、顺序与并发；at-most-once/at-least-once/exactly-once 语义、ack/重投、死信与背压。
3. **对象存储**：bucket/key 扁平命名空间、S3 API、强 read-after-write 一致性（S3 自 2020 起）、多段上传、校验和、预签名 URL、版本/生命周期/分层；大对象与消息队列的分工；检查点/数据湖场景链接 `sys.hw.storage`。
4. **共同失败语义**：端到端幂等键、去重窗口、重试退避、超时预算、可观测性；认证与传输安全（TLS/mTLS）；at-least-once + 幂等消费为何是常见工程选择。
5. **选型对比**：同步 RPC、异步消息、对象存储在耦合度、延迟、吞吐、顺序、持久性、背压与运维复杂度上的对照表。

**边界与去重**：`networking-http` 拥有 HTTP/2/3、TLS、TCP 传输语义；本单元只讲 RPC 的 IDL、stub、deadline 与失败语义，不重讲 HTTP 协议细节。`storage-wal-cache` 拥有本地数据库/日志/WAL；对象存储是远端 blob 服务，只讲 API 与一致性语义。`replication-consensus` 拥有 Raft/Paxos/复制协议；本单元讲应用层消息投递与幂等，不重推共识算法。`agt.infra.persistence` 的 Agent 事件溯源、事务性发件箱属于 Agent 实现模式，本单元只提供通用消息/存储语义并反向引用。`sys.inf.serving`、`sys.inf.distributed`、`sys.inf.reliability` 的推理排队、批处理、多租户调度不在本单元；`sys.hw.storage` 的数据供给也不在这里。

## 3 经典来源

以下条目均已核验；**复用现有 sources.json** 的来源用 `existing` 标出，新增条目给出建议 id。状态码检查为 2026-12-23。

### 3.1 fnd.eng.hpc

| 单元 | 来源 | 类型/年份 | 核验 |
| --- | --- | --- | --- |
| `floating` | IEEE 754-2019, *IEEE Standard for Floating-Point Arithmetic*（`ieee754-2019`） | 标准/2019 | IEEE 页面 curl 403；DOI 10.1109/IEEESTD.2019.8766229 可解析，按标准记录核验 |
| `floating` | David Goldberg, *What Every Computer Scientist Should Know About Floating-Point Arithmetic*（`goldberg-fp-1991`） | 论文/1991 | Oracle 转载页 200；ACM DOI 页面 403 |
| `floating` | Nicholas J. Higham, *Accuracy and Stability of Numerical Algorithms*（2nd ed., `higham-asna-2002`） | 教材/2002 | 作者主页 200；SIAM 页面 403 |
| `floating` | Trefethen & Bau, *Numerical Linear Algebra*（`trefethen-bau`, existing） | 教材/1997 | 现有来源 |
| `memory` | Ulrich Drepper, *What Every Programmer Should Know About Memory*（`drepper-cpumem`, existing） | 技术报告/2007 | 现有来源 |
| `memory` | Bryant & O'Hallaron, *Computer Systems: A Programmer's Perspective*（3rd ed., `csapp`, existing） | 教材/2015 | 现有来源 |
| `memory` | MIT 6.172 *Performance Engineering of Software Systems*（`mit6172`） | 课程/2018 | MIT OCW 200 |
| `memory` | Hennessy & Patterson, *Computer Architecture: A Quantitative Approach*（6th ed., `hennessy-patterson-2017`） | 教材/2017 | Elsevier 200；第 6 版出版日期 2017-11-23 |
| `blas` | Goto & van de Geijn, *Anatomy of High-Performance Matrix Multiplication*（`goto-vandegeijn-2008`） | 论文/2008 | 作者 PDF 200；ACM TOMS 34(3) 元数据经 Crossref 核验，ACM 页面 403 |
| `blas` | Blackford et al., *An Updated Set of Basic Linear Algebra Subprograms (BLAS)*（`blas-standard-2002`） | 标准/2002 | Netlib BLAS Technical Forum 200；ACM TOMS 28(2) 经 Crossref 核验 |
| `blas` | Anderson et al., *LAPACK Users' Guide*（3rd ed., `lapack-users-guide-1999`） | 教材/手册/1999 | Netlib 200 |
| `gpu-roofline` | Williams, Waterman & Patterson, *Roofline: An Insightful Visual Performance Model for Multicore Architectures*（`roofline-2009`, existing） | 论文/2009 | 现有来源；ACM 页面 403（已有 note） |
| `gpu-roofline` | NVIDIA, *CUDA C++ Programming Guide*（`cuda-guide`, existing） | 官方文档/2025 | 现有来源（一手） |
| `gpu-roofline` | Gholami et al., *AI and Memory Wall*（`ai-memory-wall`, existing） | 综述/2024 | 现有来源；IEEE Micro，arXiv 2403.14123 |
| `gpu-roofline` | Kirk & Hwu, *Programming Massively Parallel Processors*（4th ed., `pmpp-4e`） | 教材/2022 | Elsevier 200；第 4 版 2022-05-28 |

### 3.2 fnd.eng.os.containers

核心保留：`linux-namespaces`（namespaces(7)）、`linux-cgroups`（cgroups(7)）、`firecracker-nsdi20`、`nist-container-guide`（existing）。新增 2 条 OCI 规范（均 200）：`oci-runtime-spec`（v1.3.0，2025-11-04）与 `oci-image-spec`（v1.1.1，2025-03-03）。可选补充：`seccomp(2)` 手册页（200）、`gvisor-docs`/`docker-security`（existing）按需引用。

### 3.3 fnd.eng.networks.rpc-messaging

新增 3 条核心来源：`grpc-docs`（gRPC 官方文档，200）、`kafka-paper-2011`（Kreps/Narkhede/Rao，NetDB 2011，PDF 200）、`aws-s3-userguide`（AWS S3 User Guide，200，含强 read-after-write 一致性说明）。若需要强调 IDL/schema 演进，可再补 Protocol Buffers proto3 文档；若强调共识，可复用 existing `raft`、`paxos-simple`。

### 3.4 现有主题修正所需补充

`networking-http`：新增 `rfc9113-http2`、`rfc9114-http3`、`rfc8446-tls13`（均 200），与 existing `rfc9110`、`kurose-ross` 配合。`python`/`os`：新增 `pep779-2025`、`python-free-threading-docs`（均 200）。`storage-wal-cache`/`replication-consensus`：建议主 Agent 在 25 条预算外追加 Kleppmann *Designing Data-Intensive Applications*（2017）、PostgreSQL WAL 文档、RocksDB/Parquet 文档；本次因 25 条上限未列入 JSON。

## 4 研究前沿（2024–2026，核验日期 2026-12-23）

### 4.1 fnd.eng.hpc

1. **Scaling Laws for Precision**（Tanishq Kumar et al., arXiv:2411.04330, 2024-11-07；**ICLR 2025 Oral，正式发表**，OpenReview 核验）。贡献：提出精度感知 scaling law，认为低精度训练降低“有效参数量”，可预测低精度训练与后训练量化带来的损失折损，并比较训练/推理精度与模型规模、数据量的权衡。开放问题：向 FP4/FP8 块格式（MX）、不同架构/深度、优化器状态与激活异常值的外推；机制解释与跨硬件验证。
2. **FlashAttention-3**（Jay Shah et al., arXiv:2407.08608, 2024-07-11；**NeurIPS 2024 Spotlight，正式发表**）。贡献：面向 Hopper 的异步 Tensor Core/TMA、warp specialization、分块 matmul-softmax 交织与 FP8 block quantization；报告 FP16 740 TFLOPs/s（约 75% 利用率）、FP8 近 1.2 PFLOPs/s，并称 FP8 数值误差较 baseline 低 2.6 倍。开放问题：跨 NVIDIA/AMD 可移植性、低精度误差与校准、自动调优/编译器支持、与确定性推理的冲突。
3. **The KV Cache Is the New Memory Wall**（Tejinder Singh, arXiv:2609.30854, 2026-09-25；**arXiv 预印本，SoK**，未附 journal_ref）。贡献：把长上下文 LLM 推理重新表述为内存带宽受限问题，推导算术强度随上下文长度衰减的闭式模型，区分权重流量与 KV 流量交叉点，并在 H100/B200/MI300X 上给出一致性比较框架；分类量化、token eviction、KV paging、prefix caching、异构分层五类方法，提出三阶段规律。开放问题：跨硬件/工作负载复核、质量-带宽统一基准、paging 与带宽的区分、agentic 长上下文与多租户场景。

### 4.2 fnd.eng.os

1. **AI Code Sandboxes: A Comparative Security Study. Part 1 of 2 — Engine-Level Properties**（George Andronchik, Pavel Lokhmakov, arXiv:2606.08433, 2026-06-07；**arXiv 预印本**）。贡献：对五款 AI 代码沙箱产品做六轴引擎级比较（宿主攻击面、信息泄漏、纵深防御可叠加性、CVE 历史、补丁节奏、上游 fuzzing），发现引擎类别（microVM/用户态内核/OCI 容器）在架构轴上分层清晰但同类产品差异大，产品 pin 策略与补丁延迟是主要运维变量。开放问题：统一安全基准与动态逃逸测试、产品侧 CVE/无 fuzzer/无学术研究的测量盲区、第二部分的运行时与组合研究。
2. **Shielded but Lightweight: Building Practical Confidential Containers with ARM CCA**（Liantao Song et al., arXiv:2605.26018, 2026-05-25；**arXiv 预印本**）。贡献：提出基于 ARM CCA 的轻量机密容器运行时 Fasco，把每个容器实例化为独立 Container Realm，用硬件强制隔离保护机密性与完整性，并设置 System Realm 与异常转发/共享缓冲区以兼顾服务与隔离。开放问题：设备 I/O 与加速器直通、短生命周期容器的启动/密度、跨架构机密计算可移植性与多租户编排。

### 4.3 fnd.eng.python

1. **Python 3.14 free-threaded 支持 / PEP 779**（Thomas Wouters，PEP 779 创建 2025-03-13、Accepted；Python 3.14 于 2025-10-07 发布；官方文档 `Python support for free threading` 于 2026-12-23 核验）。贡献：PEP 779 为 free-threaded（无 GIL）构建建立官方支持标准，Python 3.14 正式将该构建列为支持但仍非默认；配套 C API/ABI、`Py_mod_gil` 声明与自由线程语义成为生态迁移依据。开放问题：C 扩展与 wheels 兼容性、无 GIL 下性能/内存开销、线程安全的第三方库生态、何时或是否默认关闭 GIL。
2. **SamePath: Full-Stack Deterministic LLM Inference Across GPU Generations and Vendors**（Yifei Wang et al., arXiv:2612.11575, 2026-12-07；**arXiv 预印本**）。贡献：提出全栈确定性推理系统，对 BF16 checkpoint 在 NVIDIA 与 AMD GPU 上实现逐位一致的 token 与 log-probability；核心不变量是“每个输出值使用相同算术运算、相同顺序”，覆盖批处理、调度、并行与硬件差异，报告保留默认吞吐的 60–81%（同代）和最高 55%（跨厂商）。开放问题：FP8/量化与更多算子覆盖、性能损失与调度开销、跨编译器的可验证性、与 online RL/评测管线的集成。

**前沿开放问题综合**：低精度新格式（P3109、MX、NVFP4）的语义/验证与缩放律外推；GPU 性能建模从单 kernel 走向通信/KV/agentic 工作负载；数值确定性与吞吐的权衡；容器/沙箱隔离的可测性、补丁供应链与机密计算设备 I/O；free-threaded Python 的 C 扩展生态。

## 5 建议加入 `sources.json` 的条目（共 25 条）

引用映射（同一来源可被多个单元复用；每个条目字段与 `sources.json` 一致）：

| 来源 id | 主要引用主题/单元 |
| --- | --- |
| `ieee754-2019`, `goldberg-fp-1991`, `higham-asna-2002`, `scaling-laws-precision-2024` | `fnd.eng.hpc.floating` |
| `mit6172`, `hennessy-patterson-2017`, `kv-cache-memory-wall-2026` | `fnd.eng.hpc.memory` |
| `goto-vandegeijn-2008`, `blas-standard-2002`, `lapack-users-guide-1999` | `fnd.eng.hpc.blas` |
| `pmpp-4e`, `flashattention-3-2024`, `kv-cache-memory-wall-2026` | `fnd.eng.hpc.gpu-roofline`（建议改名 `perf-model`） |
| `oci-runtime-spec`, `oci-image-spec`, `ai-code-sandboxes-2026`, `shielded-containers-2026` | `fnd.eng.os.containers`；后两者关联 `agt.infra.runtime` |
| `grpc-docs`, `kafka-paper-2011`, `aws-s3-userguide` | `fnd.eng.networks.rpc-messaging` |
| `rfc9113-http2`, `rfc9114-http3`, `rfc8446-tls13` | `fnd.eng.networks.networking-http` |
| `pep779-2025`, `python-free-threading-docs` | `fnd.eng.python.python-core`、`fnd.eng.os.concurrency-sync` |
| `samepath-2026` | `fnd.eng.python.experiment-repro`、`fnd.eng.hpc.floating` |

```json
[
  {
    "id": "ieee754-2019",
    "title": "IEEE Standard for Floating-Point Arithmetic (IEEE 754-2019)",
    "authors": "IEEE Computer Society",
    "org": "IEEE",
    "year": 2019,
    "type": "standard",
    "venue": "IEEE",
    "url": "https://standards.ieee.org/ieee/754/6210/",
    "note": "标准；binary32/binary64、舍入、次正规数、NaN/Inf 与异常；IEEE 页面 curl 403，DOI 10.1109/IEEESTD.2019.8766229 可解析",
    "verified": "2026-12-23"
  },
  {
    "id": "goldberg-fp-1991",
    "title": "What Every Computer Scientist Should Know About Floating-Point Arithmetic",
    "authors": "David Goldberg",
    "org": "ACM",
    "year": 1991,
    "type": "paper",
    "venue": "ACM Computing Surveys 23(1)",
    "url": "https://docs.oracle.com/cd/E19957-01/806-3568/ncg_goldberg.html",
    "note": "经典综述；IEEE 754 误差、舍入与例外；ACM DOI 页面 403，使用 Oracle 转载页（200）",
    "verified": "2026-12-23"
  },
  {
    "id": "higham-asna-2002",
    "title": "Accuracy and Stability of Numerical Algorithms (2nd ed.)",
    "authors": "Nicholas J. Higham",
    "org": "SIAM",
    "year": 2002,
    "type": "book",
    "venue": "SIAM",
    "url": "https://www.maths.manchester.ac.uk/~higham/asna/",
    "note": "教材；误差分析、向后稳定性与算法条件数；SIAM 页面 403，作者主页 200",
    "verified": "2026-12-23"
  },
  {
    "id": "mit6172",
    "title": "MIT 6.172: Performance Engineering of Software Systems",
    "authors": "MIT 6.172 Staff",
    "org": "MIT",
    "year": 2018,
    "type": "course",
    "venue": "MIT OpenCourseWare",
    "url": "https://ocw.mit.edu/courses/6-172-performance-engineering-of-software-systems-fall-2018/",
    "note": "课程；缓存、数据布局、SIMD 与性能工程（200）",
    "verified": "2026-12-23"
  },
  {
    "id": "hennessy-patterson-2017",
    "title": "Computer Architecture: A Quantitative Approach (6th ed.)",
    "authors": "John L. Hennessy, David A. Patterson",
    "org": "Morgan Kaufmann",
    "year": 2017,
    "type": "book",
    "venue": "Morgan Kaufmann",
    "url": "https://shop.elsevier.com/books/computer-architecture/hennessy/978-0-12-811905-1",
    "note": "教材；存储层次、数据级并行与性能模型；第 6 版 2017-11-23（200）",
    "verified": "2026-12-23"
  },
  {
    "id": "goto-vandegeijn-2008",
    "title": "Anatomy of High-Performance Matrix Multiplication",
    "authors": "Kazushige Goto, Robert A. van de Geijn",
    "org": "ACM",
    "year": 2008,
    "type": "paper",
    "venue": "ACM Transactions on Mathematical Software 34(3)",
    "url": "https://www.cs.utexas.edu/~flame/pubs/GotoTOMS_revision.pdf",
    "note": "原始论文；GEMM 分块、打包与微内核；ACM DOI 页面 403，作者 PDF 200",
    "verified": "2026-12-23"
  },
  {
    "id": "blas-standard-2002",
    "title": "An Updated Set of Basic Linear Algebra Subprograms (BLAS)",
    "authors": "L. Susan Blackford et al.",
    "org": "ACM / Netlib",
    "year": 2002,
    "type": "standard",
    "venue": "ACM Transactions on Mathematical Software 28(2) / BLAS Technical Forum",
    "url": "https://www.netlib.org/blas/blast-forum/",
    "note": "BLAS 标准与接口规范；Level 1-3 语义与扩展精度；Netlib 200",
    "verified": "2026-12-23"
  },
  {
    "id": "lapack-users-guide-1999",
    "title": "LAPACK Users' Guide (3rd ed.)",
    "authors": "E. Anderson et al.",
    "org": "SIAM",
    "year": 1999,
    "type": "book",
    "venue": "SIAM",
    "url": "https://www.netlib.org/lapack/lug/",
    "note": "教材/手册；LAPACK 分解、求解、错误处理与性能约定；Netlib 200",
    "verified": "2026-12-23"
  },
  {
    "id": "pmpp-4e",
    "title": "Programming Massively Parallel Processors: A Hands-on Approach (4th ed.)",
    "authors": "David B. Kirk, Wen-mei W. Hwu",
    "org": "Morgan Kaufmann",
    "year": 2022,
    "type": "book",
    "venue": "Morgan Kaufmann",
    "url": "https://shop.elsevier.com/books/programming-massively-parallel-processors/hwu/978-0-323-91231-0",
    "note": "教材；GPU 执行模型、内存层次、并行模式与性能优化；第 4 版 2022-05-28（200）",
    "verified": "2026-12-23"
  },
  {
    "id": "oci-runtime-spec",
    "title": "Open Container Initiative Runtime Specification v1.3.0",
    "authors": "Open Container Initiative",
    "org": "Linux Foundation",
    "year": 2025,
    "type": "standard",
    "venue": "OCI",
    "url": "https://github.com/opencontainers/runtime-spec/releases/tag/v1.3.0",
    "note": "标准；容器配置、生命周期与 namespace/cgroup/rootfs 契约；v1.3.0（2025-11-04，200）",
    "verified": "2026-12-23"
  },
  {
    "id": "oci-image-spec",
    "title": "Open Container Initiative Image Format Specification v1.1.1",
    "authors": "Open Container Initiative",
    "org": "Linux Foundation",
    "year": 2025,
    "type": "standard",
    "venue": "OCI",
    "url": "https://github.com/opencontainers/image-spec",
    "note": "标准；镜像 manifest、配置、层与内容寻址；v1.1.1（2025-03-03）；仓库主页 200，release 页本次请求超时",
    "verified": "2026-12-23"
  },
  {
    "id": "grpc-docs",
    "title": "Introduction to gRPC",
    "authors": "gRPC Authors",
    "org": "gRPC",
    "year": 2026,
    "type": "docs",
    "venue": "gRPC 官方文档",
    "url": "https://grpc.io/docs/what-is-grpc/introduction/",
    "note": "官方文档；RPC、Protocol Buffers、流式调用与 deadline（200）",
    "verified": "2026-12-23"
  },
  {
    "id": "kafka-paper-2011",
    "title": "Kafka: a Distributed Messaging System for Log Processing",
    "authors": "Jay Kreps, Neha Narkhede, Jun Rao",
    "org": "LinkedIn",
    "year": 2011,
    "type": "paper",
    "venue": "NetDB 2011",
    "url": "https://notes.stephenholiday.com/Kafka.pdf",
    "note": "原始论文；分区日志、消费组与消息持久化；PDF 200",
    "verified": "2026-12-23"
  },
  {
    "id": "aws-s3-userguide",
    "title": "Amazon S3 User Guide: What is Amazon S3?",
    "authors": "Amazon Web Services",
    "org": "AWS",
    "year": 2026,
    "type": "docs",
    "venue": "AWS Documentation",
    "url": "https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html",
    "note": "官方文档；对象/桶模型、S3 API、强 read-after-write 一致性与生命周期（200）",
    "verified": "2026-12-23"
  },
  {
    "id": "rfc9113-http2",
    "title": "RFC 9113: HTTP/2",
    "authors": "Martin Thomson, Cory Benfield",
    "org": "IETF",
    "year": 2022,
    "type": "standard",
    "venue": "IETF RFC",
    "url": "https://www.rfc-editor.org/rfc/rfc9113.html",
    "note": "标准；HTTP/2 多路复用、头部压缩与流控制（200）",
    "verified": "2026-12-23"
  },
  {
    "id": "rfc9114-http3",
    "title": "RFC 9114: HTTP/3",
    "authors": "Mike Bishop",
    "org": "IETF",
    "year": 2022,
    "type": "standard",
    "venue": "IETF RFC",
    "url": "https://www.rfc-editor.org/rfc/rfc9114.html",
    "note": "标准；基于 QUIC 的 HTTP/3、流多路复用与低延迟连接建立（200）",
    "verified": "2026-12-23"
  },
  {
    "id": "rfc8446-tls13",
    "title": "RFC 8446: The Transport Layer Security (TLS) Protocol Version 1.3",
    "authors": "Eric Rescorla",
    "org": "IETF",
    "year": 2018,
    "type": "standard",
    "venue": "IETF RFC",
    "url": "https://www.rfc-editor.org/rfc/rfc8446.html",
    "note": "标准；TLS 1.3 握手、前向保密与 0-RTT 重放风险（200）",
    "verified": "2026-12-23"
  },
  {
    "id": "flashattention-3-2024",
    "title": "FlashAttention-3: Fast and Accurate Attention with Asynchrony and Low-precision",
    "authors": "Jay Shah, Ganesh Bikshandi, Ying Zhang, Vijay Thakkar, Pradeep Ramani, Tri Dao",
    "org": "Together AI 等",
    "year": 2024,
    "type": "paper",
    "venue": "NeurIPS 2024 (Spotlight)",
    "url": "https://arxiv.org/abs/2407.08608",
    "note": "同行评议（NeurIPS 2024 Spotlight，OpenReview 核验）；Hopper 异步/TMA、warp specialization 与 FP8 block quantization；arXiv 2407.08608",
    "verified": "2026-12-23"
  },
  {
    "id": "scaling-laws-precision-2024",
    "title": "Scaling Laws for Precision",
    "authors": "Tanishq Kumar et al.",
    "org": "arXiv",
    "year": 2024,
    "type": "paper",
    "venue": "ICLR 2025 (Oral)",
    "url": "https://arxiv.org/abs/2411.04330",
    "note": "同行评议（ICLR 2025 Oral，OpenReview 核验）；低精度训练/推理的精度感知 scaling law；arXiv 2411.04330",
    "verified": "2026-12-23"
  },
  {
    "id": "kv-cache-memory-wall-2026",
    "title": "The KV Cache Is the New Memory Wall",
    "authors": "Tejinder Singh",
    "org": "arXiv",
    "year": 2026,
    "type": "paper",
    "venue": "arXiv",
    "url": "https://arxiv.org/abs/2609.30854",
    "note": "预印本（SoK，2026-09-25）；长上下文 KV cache 的算术强度、Roofline 与五类压缩/分页/分层方法；arXiv 2609.30854",
    "verified": "2026-12-23"
  },
  {
    "id": "samepath-2026",
    "title": "SamePath: Full-Stack Deterministic LLM Inference Across GPU Generations and Vendors",
    "authors": "Yifei Wang et al.",
    "org": "arXiv",
    "year": 2026,
    "type": "paper",
    "venue": "arXiv",
    "url": "https://arxiv.org/abs/2612.11575",
    "note": "预印本（2026-12-07）；BF16 跨 NVIDIA/AMD GPU 的逐位确定性推理与全栈固定算子顺序；arXiv 2612.11575",
    "verified": "2026-12-23"
  },
  {
    "id": "ai-code-sandboxes-2026",
    "title": "AI Code Sandboxes: A Comparative Security Study. Part 1 of 2 -- Engine-Level Properties (Attack Surface, Leakage, Stackability, CVE History, Patch Cadence, Fuzzing)",
    "authors": "George Andronchik, Pavel Lokhmakov",
    "org": "arXiv",
    "year": 2026,
    "type": "paper",
    "venue": "arXiv",
    "url": "https://arxiv.org/abs/2606.08433",
    "note": "预印本（2026-06-07）；五款 AI 代码沙箱的引擎级安全比较与补丁/fuzzing 测量；arXiv 2606.08433",
    "verified": "2026-12-23"
  },
  {
    "id": "shielded-containers-2026",
    "title": "Shielded but Lightweight: Building Practical Confidential Containers with ARM CCA",
    "authors": "Liantao Song et al.",
    "org": "arXiv",
    "year": 2026,
    "type": "paper",
    "venue": "arXiv",
    "url": "https://arxiv.org/abs/2605.26018",
    "note": "预印本（2026-05-25）；基于 ARM CCA 的轻量机密容器运行时 Fasco（Container Realm/System Realm）；arXiv 2605.26018",
    "verified": "2026-12-23"
  },
  {
    "id": "pep779-2025",
    "title": "PEP 779 – Criteria for supported status for free-threaded Python",
    "authors": "Thomas Wouters",
    "org": "Python Software Foundation",
    "year": 2025,
    "type": "standard",
    "venue": "Python Enhancement Proposal",
    "url": "https://peps.python.org/pep-0779/",
    "note": "Accepted（创建 2025-03-13）；Python 3.14 free-threaded 官方支持标准，仍非默认构建（200）",
    "verified": "2026-12-23"
  },
  {
    "id": "python-free-threading-docs",
    "title": "Python support for free threading",
    "authors": "Python Software Foundation",
    "org": "Python Software Foundation",
    "year": 2026,
    "type": "docs",
    "venue": "Python 官方文档",
    "url": "https://docs.python.org/3/howto/free-threading-python.html",
    "note": "官方指南；free-threaded 构建、C 扩展声明与 GIL 状态（200）",
    "verified": "2026-12-23"
  }
]
```

## 6 对 `taxonomy-draft.md` 的修改建议

1. **保留 `fnd.eng.hpc` 4 单元，但收窄命名与第 4 单元**：标题改为“数值计算与性能基础（单机与加速器导论）”；第 4 单元建议由 `gpu-roofline` 改为 `perf-model`（或保留 id、改标题），要点改为 Roofline/算术强度/ridge point/多级与通信 Roofline/Amdahl-Gustafson/强 weak scaling，GPU 只作案例；明确非目标（SM/warp/occupancy/Tensor Core/CUDA/Triton 归 `sys.hw.gpu`、`sys.hw.kernels`）。`floating` 补低精度格式（FP16/BF16/FP8/MX）与数值确定性；`memory` 拥有 CPU 缓存/数据布局；`blas` 明确只讲 BLAS/LAPACK 契约与单机数值实现。先修保持 `fnd.eng.os`、`fnd.eng.algorithms`、`fnd.math.linear`，建议 related 加 `fnd.eng.python`、`fnd.dl.pytorch`、`sys.hw.measure`。
2. **新增 `fnd.eng.os.containers`**：作为 `fnd.eng.os` 第 5 单元，先修建议 `fnd.eng.os.processes-threads`、`fnd.eng.os.virtual-memory`；要点按本文 2.2 的五点。与 `agt.infra.runtime` 的分工写入两边 summary：fnd 讲 OS 机制/OCI/资源隔离，agt 讲 Agent 沙箱选型、逃逸风险与加固；建议把 `agt.infra.runtime.isolation-primitives` 缩为引用或迁移基础内容，`container-vs-vm` 只保留沙箱选型视角。
3. **新增 `fnd.eng.networks.rpc-messaging`**：作为 `fnd.eng.networks` 第 5 单元，先修 `fnd.eng.networks.networking-http`；要点按本文 2.3 的五点，至少覆盖 RPC/IDL、消息日志语义、对象存储一致性、幂等/失败语义与选型表。若正文超出一页，优先拆为 `rpc` 与 `messaging-object-storage`，避免把三块内容写成百科式罗列。
4. **修订现有单元**：`fnd.eng.algorithms.graph-approximation` 改名为 `graph-probabilistic`（或补近似算法）；`fnd.eng.os.virtual-memory` 的缓存行/伪共享/预取要点迁至 `fnd.eng.hpc.memory`，保留地址翻译/页表/TLB/缺页/NUMA；`fnd.eng.networks.storage-wal-cache` 删除主从复制重复要点，补 LSM/列存编码与 WAL 恢复，改为应用缓存语义；`fnd.eng.networks.replication-consensus` 补线性一致读与 linearizability/serializability 区分；`fnd.eng.os.io-fs-perf` 补 fsync/fdatasync/目录 fsync、mmap 反例与 io_uring/O_DIRECT。
5. **来源与先修同步**：`fnd.eng.os.sources` 增加 `oci-runtime-spec`、`oci-image-spec`；`fnd.eng.networks.sources` 增加 `grpc-docs`、`kafka-paper-2011`、`aws-s3-userguide`；`fnd.eng.hpc.sources` 按第 3 节配置；`fnd.eng.python` / `fnd.eng.os` 增加 `pep779-2025`、`python-free-threading-docs`；`fnd.eng.networks.networking-http` 增加 `rfc9113-http2`、`rfc9114-http3`、`rfc8446-tls13`。`fnd.eng.os` 的 `requires` 仍为 `fnd.eng.algorithms`；`fnd.eng.hpc.requires` 保留三先修但需确保 `fnd.math.linear` 与 `fnd.eng.hpc` 无先修环。方向级 Research Frontier 建议把第 4 节的 2024–2026 条目与开放问题纳入 `foundations` 方向 JSON，并按预印本/正式发表标注。

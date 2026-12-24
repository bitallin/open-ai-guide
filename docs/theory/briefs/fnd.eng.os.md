# 写作简报 · 操作系统、内存与并发

- 主题 ID：`fnd.eng.os`
- 所属方向：`fnd.eng` · 编程与计算基础
- 主题页文件：`src/content/handbook/foundations/eng/os.md`
- 单元目录：`src/content/handbook/foundations/eng/os/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.eng.algorithms
- 相关主题：sys.hw.storage, sys.train.memory, fnd.eng.python
- 方向调研笔记：`docs/theory/research/fnd.eng.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

操作系统管理 CPU、内存、文件与调度，其抽象决定训练与推理程序的性能与正确性。本主题覆盖进程/线程、虚拟内存与页缓存、并发与同步、I/O 与系统调用、内存层次与性能分析，以及虚拟化、容器与隔离，帮助解释 Python 与 GPU 程序的瓶颈。

## 本模块知识单元（按顺序写独立文件）

### 1. 进程、线程与调度（`fnd.eng.os.processes-threads`）
- 文件：`src/content/handbook/foundations/eng/os/processes-threads.md`
- order：1
- 摘要：进程是资源隔离单位，线程共享地址空间但各自拥有栈与寄存器。系统调用完成内核态切换，调度器分配 CPU 时间片；上下文切换与隔离成本影响高并发服务与训练数据加载。
- 必须覆盖的要点：
  - 虚拟地址空间、进程隔离、fork/exec 与写时复制
  - 用户态/内核态、系统调用与中断；模式切换 vs 上下文切换
  - 线程共享内存、NPTL 1:1 模型与上下文切换成本
  - 调度策略：CFS 到 EEVDF、cgroup CPU 配额与亲和性/NUMA
  - 信号、并发模型与数据加载/服务并发的联系
- 绑定来源 ID：mit61810、cs162

### 2. 虚拟内存、页表与缓存层次（`fnd.eng.os.virtual-memory`）
- 文件：`src/content/handbook/foundations/eng/os/virtual-memory.md`
- order：2
- 摘要：虚拟内存通过页表把虚拟地址翻译为物理帧，TLB 缓存翻译、多级页表节省空间但带来页表遍历；缺页处理按文件页、匿名页、写时复制等类型区分。地址翻译、大页、OOM 与 NUMA 共同决定内存访问代价，缓存层次与数据布局在数值计算与高性能计算基础中展开。
- 必须覆盖的要点：
  - 分页、多级页表与页表遍历（page walk）
  - TLB 缓存地址翻译、TLB shootdown 与大页
  - 缺页类型：文件页、匿名页 swap、写时复制与零页
  - overcommit/OOM、madvise 与 memory cgroup
  - 局部性、NUMA 与地址翻译对性能的影响（缓存层次见 fnd.eng.hpc.memory）
- 绑定来源 ID：csapp、drepper-cpumem

### 3. 锁、原子操作与内存模型（`fnd.eng.os.concurrency-sync`）
- 文件：`src/content/handbook/foundations/eng/os/concurrency-sync.md`
- order：3
- 摘要：并发共享状态需要同步：互斥锁保护临界区，条件变量等待事件，原子操作实现无锁计数。数据竞争、死锁与内存重排是正确性隐患；Python 的默认 GIL 只序列化字节码执行，不保证复合操作原子性或用户不变量，free-threaded 构建与事件循环提供不同并发模型。
- 必须覆盖的要点：
  - 竞态条件、临界区与互斥锁
  - 条件变量、信号量、生产者-消费者与反压
  - 原子操作、CAS、内存序与 C++/CUDA 内存模型
  - 死锁四条件、活锁/饥饿、优先级反转与避免策略
  - Python 默认 GIL 不保护用户不变量；复合操作非原子；free-threaded 与 asyncio 边界
- 绑定来源 ID：ostep、python-threading

### 4. 文件系统、I/O、mmap 与性能剖析（`fnd.eng.os.io-fs-perf`）
- 文件：`src/content/handbook/foundations/eng/os/io-fs-perf.md`
- order：4
- 摘要：文件系统通过页缓存异步缓冲读写，write-back 不等于持久，fsync 的语义依赖设备缓存与 flush，创建/重命名后还需目录 fsync；mmap 把文件映射到地址空间减少拷贝但引入缺页与 TLB 代价。系统调用开销、页错误与缓存未命中需要采样剖析来定位。
- 必须覆盖的要点：
  - 页缓存、write-back、fsync/fdatasync 与设备缓存 flush
  - inode、目录项、文件描述符与原子 rename/目录 fsync
  - mmap 共享映射、缺页装入与 TLB shootdown 的反例
  - O_DIRECT、epoll/io_uring 与异步 I/O
  - strace/perf 采样、eBPF 与火焰图的定位及局限
- 绑定来源 ID：xv6、man-mmap、ostep

### 5. 虚拟化、容器与隔离（`fnd.eng.os.containers`）
- 文件：`src/content/handbook/foundations/eng/os/containers.md`
- order：5
- 摘要：虚拟化通过 Hypervisor 提供完整虚拟机，容器则利用命名空间、cgroups、seccomp 与文件系统隔离在共享内核上提供轻量执行环境；理解隔离边界、资源限制与逃逸面，是构建可靠 Agent 沙箱与多租户推理平台的基础。
- 必须覆盖的要点：
  - 虚拟机、Hypervisor、半虚拟化与硬件辅助虚拟化
  - Linux namespaces、cgroups 与文件系统视图
  - seccomp、能力集与最小权限
  - 容器镜像、联合文件系统与可复现环境
  - 隔离边界、安全逃逸与 Agent 沙箱
- 绑定来源 ID：linux-namespaces、linux-cgroups、linux-seccomp、oci-runtime-spec、oci-image-spec、ai-code-sandboxes-2026、shielded-containers-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `ostep` · book · 2018 · Operating Systems: Three Easy Pieces — Remzi H. Arpaci-Dusseau, Andrea C. Arpaci-Dusseau；教材；虚拟化、并发与持久化三部分 https://pages.cs.wisc.edu/~remzi/OSTEP/
- `csapp` · book · 2015 · Computer Systems: A Programmer's Perspective (3rd ed.) — Randal E. Bryant, David R. O'Hallaron；教材；程序表示、缓存层次、链接与并发 https://csapp.cs.cmu.edu/
- `drepper-cpumem` · report · 2007 · What Every Programmer Should Know About Memory — Ulrich Drepper；技术报告；缓存行、预取、NUMA 与内存带宽 https://people.freebsd.org/~lstewart/articles/cpumemory.pdf

单元绑定来源：
- `ai-code-sandboxes-2026` · paper · 2026 · AI Code Sandboxes: A Comparative Security Study. Part 1 of 2 -- Engine-Level Properties (Attack Surface, Leakage, Stackability, CVE History, Patch Cadence, Fuzzing) — George Andronchik, Pavel Lokhmakov；预印本（2026-06-07）；五款 AI 代码沙箱的引擎级安全比较与补丁/fuzzing 测量；arXiv 2606.08433 https://arxiv.org/abs/2606.08433
- `cs162` · course · 2024 · CS162: Operating Systems and Systems Programming — UC Berkeley；课程；进程、内存、文件系统与并发编程 https://cs162.org/
- `csapp` · book · 2015 · Computer Systems: A Programmer's Perspective (3rd ed.) — Randal E. Bryant, David R. O'Hallaron；教材；程序表示、缓存层次、链接与并发 https://csapp.cs.cmu.edu/
- `drepper-cpumem` · report · 2007 · What Every Programmer Should Know About Memory — Ulrich Drepper；技术报告；缓存行、预取、NUMA 与内存带宽 https://people.freebsd.org/~lstewart/articles/cpumemory.pdf
- `linux-cgroups` · docs · 2026 · cgroups(7) - Linux manual page — Michael Kerrisk；权威手册；资源控制与 cgroup v2 层级 https://man7.org/linux/man-pages/man7/cgroups.7.html
- `linux-namespaces` · docs · 2026 · namespaces(7) - Linux manual page — Michael Kerrisk；权威手册；八类 namespace 的隔离范围 https://man7.org/linux/man-pages/man7/namespaces.7.html
- `linux-seccomp` · docs · 2026 · seccomp(2) - Linux manual page — Linux man-pages project；权威手册；seccomp-bpf 系统调用过滤 https://man7.org/linux/man-pages/man2/seccomp.2.html
- `man-mmap` · docs · 2024 · mmap(2) — Linux manual page — Linux man-pages project；手册；内存映射文件与共享映射语义 https://man7.org/linux/man-pages/man2/mmap.2.html
- `mit61810` · course · 2024 · MIT 6.1810: Operating System Engineering — MIT PDOS；课程；xv6 内核实验与系统调用实现 https://pdos.csail.mit.edu/6.1810/2024/
- `oci-image-spec` · standard · 2025 · Open Container Initiative Image Format Specification v1.1.1 — Open Container Initiative；标准；镜像 manifest、配置、层与内容寻址；v1.1.1（2025-03-03）；仓库主页 200，release 页本次请求超时 https://github.com/opencontainers/image-spec
- `oci-runtime-spec` · docs · 2025 · Open Container Initiative Runtime Specification — Open Container Initiative；容器运行时规范；namespaces/cgroups 与隔离边界 https://github.com/opencontainers/runtime-spec
- `ostep` · book · 2018 · Operating Systems: Three Easy Pieces — Remzi H. Arpaci-Dusseau, Andrea C. Arpaci-Dusseau；教材；虚拟化、并发与持久化三部分 https://pages.cs.wisc.edu/~remzi/OSTEP/
- `python-threading` · docs · 2025 · threading — Thread-based parallelism — Python Software Foundation；官方文档；线程、锁、GIL 与同步原语 https://docs.python.org/3/library/threading.html
- `shielded-containers-2026` · paper · 2026 · Shielded but Lightweight: Building Practical Confidential Containers with ARM CCA — Liantao Song et al.；预印本（2026-05-25）；基于 ARM CCA 的轻量机密容器运行时 Fasco（Container Realm/System Realm）；arXiv 2605.26018 https://arxiv.org/abs/2605.26018
- `xv6` · book · 2023 · xv6: a simple, Unix-like teaching operating system (RISC-V) — Russ Cox, Frans Kaashoek, Robert Morris；教材 PDF；页表、进程、锁与文件系统实现 https://pdos.csail.mit.edu/6.828/2023/xv6/book-riscv-rev3.pdf

## 技术演进上下文

- 阶段「问题背景」：早期科学计算以 Fortran/C 与数值线性代数为主，算法复杂度与内存布局决定可行性。操作系统提供进程、虚拟内存与文件抽象，研究者开始编写可复用数值库。（局限：编程抽象与数值计算分离，实验难以复现与共享。）
- 阶段「理论基础」：复杂度分析、虚拟内存、并发同步与分布式一致性为系统设计提供理论工具。CAP、复制与共识刻画多副本系统的取舍，事务与隔离级别定义数据库的正确性边界。（局限：这些理论常依赖抽象模型，真实硬件、网络与故障模式使其假设失效。）
- 阶段「核心瓶颈」：Python 循环与 GIL 拖慢计算，浮点舍入、内存带宽与显存容量限制模型规模；实验脚本随手改写、随机种子与数据版本缺失导致结果不可复现，调试成本随系统复杂性飙升。（局限：性能瓶颈从算法扩展到内存、I/O 与工程流程，复现性受到威胁。）
- 阶段「前沿探索」：编译化（torch.compile/MLIR）、低精度/量化、GPU 通信与分布式一致性的融合成为前沿；IO 感知算法、Roofline 性能建模与容器隔离/Agent 沙箱进入模型栈。（局限：编译与低精度优化可能牺牲数值正确性，隔离与性能之间的张力仍未解决。）
- 阶段「开放问题」：开放问题包括：如何实现跨硬件可移植的高性能编译？如何在长周期实验中保证端到端可复现与审计？如何在共享基础设施上兼顾隔离、性能与成本？（局限：现有基准多聚焦单点性能，缺少覆盖正确性、复现性与运维成本的综合度量。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：先修知识
- 大模型数据工程师（`data`）：核心阶段 · 数据管线系统与效果验证
- 强化学习工程师（`rl`）：先修知识
- 多模态算法工程师（`multimodal`）：先修知识
- AI Infra 工程师（`ai-infra`）：核心阶段 · 硬件、内存与网络基础
- 推理优化工程师（`inference`）：进阶 · 模型架构与长上下文优化
- Agent Infra 工程师（`agent-infra`）：核心阶段 · 运行时、工作区与安全
- 具身智能算法工程师（`embodied`）：先修知识
- 数学与 AI 基础理论（`foundations`）：核心阶段 · 数学语言与计算基础

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。

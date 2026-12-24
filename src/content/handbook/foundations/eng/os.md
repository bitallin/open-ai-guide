---
uid: fnd.eng.os
kind: topic
title: 操作系统、内存与并发
description: 围绕进程调度、虚拟内存、并发同步、文件系统持久化与容器隔离五个单元，建立解释训练与推理程序性能、正确性与安全边界的操作系统机制模型。
order: 3
reviewed: "2026-12-23"
status: published
---

## 模块问题与学习目标

现代机器学习系统并不直接运行在数学公式上，而是运行在操作系统提供的抽象之上：训练进程被调度器分配到 CPU 核，数据在页缓存、用户缓冲区与 GPU 之间搬运，DataLoader 的多个 worker 通过进程与共享内存协作，检查点通过文件系统与 `fsync` 落盘，推理服务在容器与 cgroup 配额内处理并发请求，Agent 生成的代码被放进沙箱执行。操作系统一方面让这些程序可以共享硬件、隔离故障、持久化数据，另一方面也把大量代价与失败模式藏在抽象之后：

- **虚拟地址空间看起来无限，物理内存却有限。** 页表、TLB 与缺页让“按需分配”成为可能，也带来页表遍历、大页碎片与 OOM 风险。
- **线程看起来只是轻量并发，却共享地址空间。** 上下文切换、缓存污染、GIL、锁与内存序决定并发程序是否正确、是否可扩展。
- **`write` 看起来完成了写入，却可能只到了页缓存。** `fsync`、目录 fsync、`mmap` 与设备缓存决定崩溃后能看到什么。
- **容器看起来像小虚拟机，其实多数共享宿主内核。** namespace、cgroup、seccomp、能力集与镜像层各自负责不同维度，任何一层配置错误都可能让隔离失效。

本模块的目标不是背 API，而是建立**资源—机制—代价—边界**的模型：能解释一个程序为什么快或慢、为什么偶尔损坏数据、为什么在容器里表现不同，并知道应该用什么工具与实验去验证。学完本模块，你应能：

1. 解释进程/线程、系统调用、上下文切换与调度策略（CFS/EEVDF、cgroup、NUMA）对数据加载与服务并发的影响；
2. 推导多级页表、TLB、缺页类型、overcommit/OOM、`madvise` 与 memory cgroup 的行为，估算地址翻译与内存放置成本；
3. 正确使用互斥锁、条件变量、信号量与原子内存序，分析死锁/活锁/优先级反转，并准确说明 Python GIL、free-threaded 构建与 `asyncio` 的并发边界；
4. 解释页缓存、write-back、`fsync`/`fdatasync`、目录 fsync、`mmap`、`O_DIRECT`、`epoll`/`io_uring` 的语义，并用 `strace`/`perf`/eBPF/火焰图定位问题及其局限；
5. 说明 Hypervisor、namespace、cgroup、seccomp、能力集、OCI 镜像/运行时与 overlayfs 如何构成隔离，评估共享内核逃逸面并设计最小权限的 Agent 沙箱。

先修是 [算法、数据结构与复杂度](topic:fnd.eng.algorithms)：复杂度分析、摊还分析与图/状态不变量贯穿调度开销、页表空间、锁竞争、队列稳定性与资源配额的计算。本主题是 [编程与计算基础](branch:fnd.eng) 的第三站，建议在完成 [Python、软件工程与实验工具](topic:fnd.eng.python) 与算法基础后学习；它又为 [网络、数据库与分布式基础](topic:fnd.eng.networks) 与 [数值计算与性能基础](topic:fnd.eng.hpc) 提供系统底座。

## 知识树与单元分工

五个知识单元按“执行与调度 → 地址空间 → 共享状态同步 → 持久化与 I/O → 隔离与虚拟化”组织，前两者建立资源模型，中间两者处理并发正确性与数据路径，最后一者把前四者的机制组合成多租户与安全边界。每个单元都有独立的问题、推导与自测，主题页只做导航与综合。

| 顺序 | 知识单元 | 核心问题 | 主要产出 | 关键边界 |
| --- | --- | --- | --- | --- |
| 1 | [进程、线程与调度](unit:fnd.eng.os.processes-threads) | 隔离与共享的边界在哪里？CPU时间如何分配？ | 地址空间与进程隔离、`fork`/`exec`+COW、模式切换 vs 上下文切换、NPTL 1:1、CFS→EEVDF、cgroup CPU 配额、亲和性/NUMA、信号与并发模型 | 页表/TLB 细节归单元 2；锁与 GIL 语义归单元 3 |
| 2 | [虚拟内存、页表与缓存层次](unit:fnd.eng.os.virtual-memory) | 虚拟地址如何翻译？缺页时发生什么？ | 分页与多级页表空间推导、page walk、TLB/大页/shootdown、minor/major/invalid 缺页、overcommit/OOM、`madvise`、memory cgroup、NUMA | 缓存行/数据布局归 [内存层次与数据布局](unit:fnd.eng.hpc.memory)；文件页缓存与 `mmap` 持久化归单元 4 |
| 3 | [锁、原子操作与内存模型](unit:fnd.eng.os.concurrency-sync) | 共享状态如何保持不变量？ | 竞态与临界区、mutex/CAS、条件变量与信号量、有界队列与反压、happens-before 与内存序、死锁/活锁/优先级反转、GIL/free-threaded/`asyncio` 边界 | 调度与线程创建归单元 1；异步 I/O 接口归单元 4 |
| 4 | [文件系统、I/O、mmap 与性能剖析](unit:fnd.eng.os.io-fs-perf) | `write` 成功意味着什么？数据何时持久？ | 页缓存与 write-back、`fsync`/`fdatasync`/设备 flush、inode/dentry/fd、原子 rename + 目录 fsync、`mmap` 缺页与 shootdown 反例、`O_DIRECT`、`epoll`/`io_uring`、`strace`/`perf`/eBPF/火焰图 | 页表/TLB 归单元 2；overlayfs 的容器组装归单元 5；数据库 WAL 与事务归 `fnd.eng.networks` |
| 5 | [虚拟化、容器与隔离](unit:fnd.eng.os.containers) | 隔离边界由谁提供？如何限制与逃逸？ | Hypervisor/硬件辅助虚拟化/microVM、8 类 namespace、cgroup v2 控制器、seccomp/capabilities/LSM、OCI 镜像/运行时与 overlayfs、共享内核逃逸面、Agent 沙箱与机密容器 | Agent 沙箱产品选型/加固流程归 `agt.infra.runtime`；硬件隔离细节归 `sys.hw` |

```text
fnd.eng.os
├─ 1 进程、线程与调度 ── 谁在运行、共享什么、切换与调度代价
├─ 2 虚拟内存、页表与缓存层次 ── 地址翻译、缺页与内存压力
├─ 3 锁、原子操作与内存模型 ── 共享状态的正确性与内存序
├─ 4 文件系统、I/O、mmap 与性能剖析 ── 数据持久化、零拷贝与可观测性
└─ 5 虚拟化、容器与隔离 ── 把上述机制组合成多租户安全边界
```

**为什么是这个顺序。** 不理解进程与地址空间，就无法理解页表与缺页；不理解页缓存与缺页，就无法判断 `mmap`/`fsync` 的成本与语义；不理解锁与内存序，就无法在多线程/多进程服务里保证数据正确；不理解 namespace/cgroup/seccomp，就无法判断容器里为什么“CPU 够却变慢”“内存没满却 OOM”“代码能跑却不安全”。单元 5 反向依赖前四个单元：container 的 CPU/内存限制就是 cgroup 对单元 1、2 机制的复用，seccomp/capabilities 是单元 1 特权级模型的细化，overlayfs 与持久化则建立在单元 4 的文件系统语义上。

**阅读方式不是只有一条线性路径。** 如果目标是训练数据管线，可先读单元 1（进程/线程/调度）、单元 4（I/O 与剖析）、单元 2（页缓存/缺页）再回头；如果目标是推理服务或 Agent 沙箱，先读单元 1、2、5，并在需要时查单元 3；如果目标是系统性能调优，四、二、一、三都不可跳过，因为瓶颈可能在任一层次。每个单元末尾的“自测与面试追问”可用于检查薄弱点，不必从第一页硬啃到最后一页。

## 在技术演进主线中的位置

操作系统是“不断抬升抽象、把复杂性转移到底层”的典型。参考 [编程与计算基础演进主线](story:fnd.eng) 与本方向导论，可以把这个模块放在四个阶段中理解：

- **问题背景：从裸机到多任务。** 早期程序直接管理内存与设备，批处理系统依次运行作业；分时系统引入中断、时间片与进程抽象，让多个交互任务共享一台机器。进程隔离、虚拟地址与文件系统让“程序之间互不信任”成为可管理的工程问题，但调度延迟、页表、上下文切换与 I/O 等待也随之出现。
- **理论基础与核心瓶颈：从单核公平到多核内存墙。** CFS 用虚拟运行时间表达权重公平，EEVDF（Linux 6.6，2023）进一步把资格与虚拟截止时间引入公平调度类；多核处理器让缓存一致性、TLB shootdown、NUMA 远端访问与锁竞争成为显性瓶颈；Python 的 GIL 让“线程共享地址空间”在 CPU 密集型负载上受限，推动多进程、向量化与后来的 free-threaded 构建（3.13 实验、3.14 按 PEP 779 列为支持但非默认）。与此同时，文件系统的页缓存、write-back 与 `fsync` 让“持久化”变成一个需要显式协议（文件 fsync + rename + 目录 fsync）的问题，而不是 `write` 返回即完成。
- **当前主流：云原生隔离与可观测性。** 容器把 namespace、cgroup、seccomp、capabilities 与镜像分层组合成轻量部署单元；microVM（如 Firecracker）与用户态内核（gVisor）在不同强度上提供更强隔离；eBPF、perf 与分布式追踪把内核/用户态观测变为基础设施能力。工程瓶颈从“单机能否算”转向“多租户下隔离、性能与成本如何兼得”，容器镜像 digest、补丁节奏与运行时默认配置成为运维变量。
- **前沿探索与开放问题：Agent 沙箱、机密容器与 AI 数据路径。** 大模型生成的代码需要可重置、最小权限、可审计的执行沙箱；2026 年预印本对 AI 代码沙箱的引擎级比较显示，microVM、用户态内核与 OCI 容器在架构上分层清晰，但同类产品的 CVE、补丁与 fuzzing 差异很大；基于 ARM CCA 的机密容器尝试在保持容器轻量的同时用硬件保护内存机密性与完整性，但设备 I/O 与加速器直通仍未解决。另一方面，LLM 推理的 KV cache 与长上下文把“分页、内存带宽、分层存储”的 OS 问题重新带到加速器上（PagedAttention、KV Cache 内存墙）；低精度、确定性推理与跨 GPU 可移植性又对同步顺序和数值结果提出新约束。

这个演进线索提醒我们：本模块的经典机制（页表、锁、页缓存、namespace）不会因为模型变大而过时，反而会以“GPU 显存分页”“推理批处理队列”“Agent 容器沙箱”的形式重现。学习时应把**机制模型**迁移到新场景，而不是把某个 API 当成永远正确的经验。

## 先修与跨领域关联

**硬先修**是 [算法、数据结构与复杂度](topic:fnd.eng.algorithms)：分析上下文切换开销需要复杂度/比例思维，推导多级页表空间需要指数与对数运算，分析有界队列稳定性需要到达率/服务率与不变量，判断 cgroup 配额与图像层共享需要算术与比较。**软关联**如下：

| 关联主题/路径 | 关系 | 本模块提供的概念 | 对方主题拥有的内容 |
| --- | --- | --- | --- |
| [Python、软件工程与实验工具](topic:fnd.eng.python) | 强关联/互补 | 线程、进程、GIL 的内核与调度背景；页缓存/`fsync` 对实验复现的影响 | Python 对象模型、容器/迭代器、GIL/free-threaded 语法与生态细节、依赖/测试/实验追踪 |
| [数值计算与性能基础](topic:fnd.eng.hpc) | 后续/互补 | 虚拟内存、TLB、NUMA、页缓存与 I/O 层次 | CPU cache line、数据布局、浮点误差、BLAS/LAPACK、Roofline 与性能模型（缓存层次与数据布局归其 `memory` 单元） |
| [网络、数据库与分布式基础](topic:fnd.eng.networks) | 后续 | 系统调用、阻塞/非阻塞 I/O、epoll/io_uring、文件系统与持久化 | TCP/HTTP/TLS、B+ 树/事务隔离、WAL 与数据库缓存、复制与共识、RPC/消息/对象存储 |
| `sys.hw.storage` | 跨领域软关联 | 页缓存、write-back、`fsync` 队列与文件系统层语义 | SSD/NVMe/HDD 介质特性、RAID、分布式存储与数据供给 |
| `sys.train.memory` | 跨领域软关联 | 虚拟内存/页表/缺页与内存压力模型；主机内存与显存搬运的系统视角 | 训练显存管理、激活/优化器状态、梯度检查点与并行内存划分 |
| [Agent Infra 运行时](topic:agt.infra.runtime) | 应用出口 | namespace/cgroup/seccomp/镜像/overlayfs 等 OS 机制基础与隔离边界 | Agent 沙箱产品选型、逃逸风险、运行时加固与多租户运维流程 |
| [数学与 AI 基础理论路径](path:foundations)、[AI Infra 路径](path:ai-infra)、[Agent Infra 路径](path:agent-infra) | 岗位路径 | 先修/核心阶段的系统基础 | 各岗位把系统模型应用于预训练数据管线、推理服务与 Agent 运行时 |

**边界声明。** 本主题讲操作系统机制及其对 ML/Agent 系统的含义，不教具体框架用法（PyTorch 训练循环归 `fnd.dl.pytorch`/`sys.train`）；缓存行的容量/替换/伪共享与矩阵数据布局归 [内存层次与数据布局](unit:fnd.eng.hpc.memory)，本主题只在地址翻译与页缓存语境提到缓存/TLB；GPU 硬件与 CUDA 内核归 `sys.hw`；数据库事务/WAL 归 `fnd.eng.networks`，本主题只讲文件系统层持久化原语；Agent 沙箱产品选型与加固流程归 `agt`，本主题只讲 OS 隔离原语与边界。

## 学习路线与学习成果

**路线 A：系统零基础。** 按单元 1→2→3→4→5 顺序学习。每单元先读“为什么”和定义，推导一条核心结论（如多级页表空间、条件变量循环、fsync 协议、cgroup 配额），手算文中的数字，再做自测；配合 OSTEP、CS:APP/xv6 的实验或阅读巩固。学完能独立解释一次训练/推理任务的 CPU、内存、I/O 与隔离行为。

**路线 B：已有 Python/服务开发经验，面向 AI Infra。** 可从单元 1 的调度/cgroup 与单元 4 的 I/O/剖析入手，再补单元 2 的页表/TLB/缺页与单元 3 的锁/内存模型，最后进入单元 5 的容器与隔离；跳过已熟悉的系统调用基础，但不要跳过“`write` 不等于持久”“GIL 不是用户锁”“namespace 不是完整安全边界”这几个边界。用真实数据管线/推理服务做一次 profiling 与一次容器资源限制实验。

**路线 C：研究或 Agent 安全方向。** 完整掌握单元 2、3、5，重点做单元 5 的威胁建模与隔离谱系比较、单元 3 的内存序与 free-threaded 语义、单元 4 的 eBPF/火焰图局限；再延伸到 `agt.infra.runtime` 的沙箱选型与加固、`sys.hw` 的虚拟化硬件支持、以及安全/系统方向的开放问题。阅读预印本时注意区分同行评议论文、官方文档与预印本。

**可观察学习成果：**

1. **解释与估算**：给定进程/线程数、页大小、地址位宽、切换开销、cgroup 配额或镜像层大小，能列出公式、代入数值并判断瓶颈与失败模式；
2. **正确性判断**：能识别竞态、死锁四条件、丢失唤醒、数据竞争/内存序错误、错误的 `fsync`/rename 协议，并给出修复方案；
3. **诊断与工具**：能设计一次受控实验，用计数器/采样/tracing 区分 CPU、内存、页错误、I/O、锁竞争与容器节流，并说明工具偏差；
4. **安全边界**：能针对“运行模型生成的不可信代码”画出隔离层次（文件系统、网络、权限、资源、内核边界），说明每层防什么、何时需要 microVM/gVisor/机密容器；
5. **复现意识**：能指出镜像 digest 不能保证哪些运行时/硬件/数据条件，并列出复现所需的额外记录。

**检查方式。** 每单元完成后运行 `node scripts/theory-report.mjs` 确认结构无问题；独立复算手算示例；用最小实验验证关键结论（例如比较 `write` 与 `fsync` 的延迟、用 `perf stat` 看缺页/上下文切换、用 cgroup 配额观察节流、用 `strace` 看原子替换的系统调用序列），并记录观测偏差。

## 研究前沿与开放问题

截至 2026 年底，本主题的经典机制稳定，但以下方向仍在快速变化；以下来源均来自本模块绑定的 `sources.json`，并标明证据性质：

- **自由线程 Python 与用户态并发。** Python 3.13（2024）引入实验性 free-threaded 构建（PEP 703），PEP 779（2025 年接受）建立该构建的官方支持标准，Python 3.14（2025）将其列为受支持但仍非默认的构建；官方文档说明 C 扩展的 `Py_mod_gil` 声明、GIL 兼容回退与迁移约束（[PEP 779, 2025](source:pep779-2025)，标准/PEP；[Python support for free threading, 2026](source:python-free-threading-docs)，官方文档）。它直接影响线程调度、数据加载与共享状态同步的设计，但用户不变量仍需显式锁；C 扩展生态、单线程性能、内存开销与何时/是否默认关闭 GIL 仍是开放问题（详见单元 3）。
- **Agent 代码沙箱与容器隔离安全。** 2026 年 arXiv 预印本 *AI Code Sandboxes: A Comparative Security Study. Part 1 of 2*（2026-06-07，**预印本**）从宿主攻击面、信息泄漏、纵深防御叠加、CVE 历史、补丁节奏与 fuzzing 六个引擎级维度比较五款产品，报告引擎类别（microVM/用户态内核/OCI 容器）在架构上分层清晰但同类产品差异大，版本固定策略与补丁延迟是主要运维变量（[ai-code-sandboxes-2026](source:ai-code-sandboxes-2026)）。开放问题包括统一安全基准、动态逃逸测试、运行时组合与产品侧测量盲区；该文是 Part 1 的引擎级比较，不能当作所有沙箱的绝对安全性结论。
- **机密容器与硬件强制隔离。** 2026 年 arXiv 预印本 *Shielded but Lightweight: Building Practical Confidential Containers with ARM CCA*（2026-05-25，**预印本**）提出基于 ARM CCA 的轻量机密容器运行时 Fasco，把容器实例化为独立 Container Realm，并用 System Realm 处理服务，以硬件机制保护机密性与完整性（[shielded-containers-2026](source:shielded-containers-2026)）。设备 I/O 与加速器直通、短生命周期容器的启动/密度、跨架构可移植性与多租户编排仍是开放问题。
- **加速器内存层次上的“OS 问题”。** PagedAttention（SOSP 2023，同行评议）把 KV cache 按块表分页管理，减少显存碎片并支持共享/写时复制（[vllm](source:vllm)）；2026 年 SoK 预印本 *The KV Cache Is the New Memory Wall*（2026-09-25，**预印本**）把长上下文推理解释为内存带宽受限问题，分类 KV 分页、量化、驱逐与分层存储（[kv-cache-memory-wall-2026](source:kv-cache-memory-wall-2026)）。这些工作说明虚拟内存/分页/带宽模型正在 GPU/推理系统中重现，也带来跨硬件验证与质量—带宽统一基准的开放问题。IO 感知算法方面，2024 年预印本 [FlashAttention on a Napkin](source:flash-attention-napkin-2024) 以图示方式把内存层次与 I/O 代价纳入算法分析，与 [数值计算与性能基础](topic:fnd.eng.hpc) 的性能模型互补（**预印本**）。
- **调度器与内核系统软件的持续演进。** Linux 6.6（2023）用 EEVDF 取代 CFS 作为公平调度类，这是近三年最重要的通用调度机制变化之一；它属于内核实现事实，本模块绑定来源中没有单独的 EEVDF 论文，因此这里不引用未经核验的性能数字。多核 TLB shootdown 可扩展性、大页策略、分层内存（如 CXL 类内存扩展）下的页放置、eBPF/io_uring 的安全与可移植性、以及容器运行时默认隔离与补丁供应链，都是持续打开的工程/研究方向；本模块来源包未收录 2024 年以后这些主题的专门同行评议论文，故只列为开放问题，不编造具体结果。

**阅读前沿时的提醒。** 预印本（尤其 2026 年的沙箱比较、机密容器与 KV 内存墙）提供有价值的框架与初步测量，但结论依赖产品版本、威胁模型、硬件与工作负载；把它们当作“待复现的证据”而不是定论。教材级结论（页表、锁、fsync、namespace/cgroup/seccomp 语义）以经典教材、手册与规范为准。

## 单元阅读顺序与检查方式

推荐按 order 顺序阅读五个单元，每个单元约 1–2 次学习完成，配合一次动手验证：

1. [进程、线程与调度](unit:fnd.eng.os.processes-threads)（order 1）——先看“为什么需要进程、线程与调度”，动手算切换开销与 nice 份额；检查：能区分模式切换与上下文切换、解释 COW 页表复制、cgroup `cpu.max` 与 `cpu.weight` 的差异。
2. [虚拟内存、页表与缓存层次](unit:fnd.eng.os.virtual-memory)（order 2）——手算 48 位地址拆分、页表空间与 TLB 覆盖范围；检查：能区分 minor/major/invalid 缺页、解释 TLB shootdown 与大页代价、说明 overcommit 与 memory.max 下 OOM 的触发条件。
3. [锁、原子操作与内存模型](unit:fnd.eng.os.concurrency-sync)（order 3）——手算丢失更新、有界队列信号量计数与优先级反转时间线；检查：能写正确的条件变量循环、解释 release/acquire 与数据竞争、准确描述 GIL/free-threaded/`asyncio` 边界。
4. [文件系统、I/O、mmap 与性能剖析](unit:fnd.eng.os.io-fs-perf)（order 4）——写出并解释“写临时文件—fsync—rename—目录 fsync”协议；检查：能说明 `write`/`fsync`/`fdatasync`/`msync` 的差异、`mmap` 不一定更快的原因、epoll 与 io_uring 的区别，以及 strace/perf/火焰图的局限。
5. [虚拟化、容器与隔离](unit:fnd.eng.os.containers)（order 5）——手算 UID 映射、cgroup 配额与镜像层共享；检查：能对比容器/microVM/gVisor/机密容器、解释共享内核逃逸面与最小权限组合，并设计一个 Agent 代码沙箱方案。

**回看与跳读。** 遇到“页缓存占用高”“容器 OOM”“线程变多反而慢”等问题，按“资源—机制—观测”回查：先确定是哪类资源（CPU、内存、I/O、锁、内核/容器限制），再看对应单元，最后用工具验证。把五条常见误区当作复习清单：GIL 不是用户互斥锁；虚拟内存不等于都在物理内存；`write`/`rename` 不等于持久化；namespace 不是完整安全边界；镜像 digest 不等于端到端可复现。

## 参考来源与模块边界

- Remzi H. Arpaci-Dusseau & Andrea C. Arpaci-Dusseau, *Operating Systems: Three Easy Pieces*（2018）：虚拟化、并发与持久化三部分的标准教材（[ostep](source:ostep)）。
- Bryant & O'Hallaron, *Computer Systems: A Programmer's Perspective*（3rd ed., 2015）：异常控制流、进程、虚拟内存、I/O 与并发（[csapp](source:csapp)）。
- MIT 6.1810 *Operating System Engineering*（2024）与 UC Berkeley *CS162*（2024）：xv6 内核实验与操作系统系统编程课程（[mit61810](source:mit61810)、[cs162](source:cs162)）。
- Linux 手册页与 OCI 规范：[namespaces(7)](source:linux-namespaces)、[cgroups(7)](source:linux-cgroups)、[seccomp(2)](source:linux-seccomp)、[OCI Runtime Specification](source:oci-runtime-spec)、[OCI Image Format Specification](source:oci-image-spec)。
- 前沿与规范来源：[PEP 779](source:pep779-2025)、[Python support for free threading](source:python-free-threading-docs)、[AI Code Sandboxes 2026](source:ai-code-sandboxes-2026)、[Shielded Containers 2026](source:shielded-containers-2026)、[KV Cache Memory Wall 2026](source:kv-cache-memory-wall-2026)。

**模块边界。** 本主题关注操作系统提供的机制与边界，不涉及具体机器学习框架实现；缓存行/数据布局与浮点误差分别归 [内存层次与数据布局](unit:fnd.eng.hpc.memory) 与 [浮点表示与数值误差](unit:fnd.eng.hpc.floating)；GPU 硬件与内核编程归 `sys.hw`；数据库事务、WAL、复制与共识归 [网络、数据库与分布式基础](topic:fnd.eng.networks)；Python 语义与工程工具归 [Python、软件工程与实验工具](topic:fnd.eng.python)；Agent 沙箱产品/加固流程归 `agt.infra.runtime`。把这些主题与本模块组合，才能完整解释训练与推理系统的性能、可靠性与安全。

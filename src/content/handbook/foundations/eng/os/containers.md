---
uid: fnd.eng.os.containers
kind: unit
title: 虚拟化、容器与隔离
description: 从 Hypervisor 与硬件辅助虚拟化讲到 Linux namespaces、cgroup v2、seccomp、能力集与 OCI 镜像/运行时，推导隔离边界、逃逸面与资源配额，并解释 Agent 代码沙箱、microVM、gVisor 与机密容器的取舍。
order: 5
reviewed: "2026-12-23"
status: published
---

## 为什么需要虚拟化、容器与隔离

一个多租户推理平台同时运行几十个用户的模型服务；一个 Agent 系统把大模型生成的代码放进沙箱执行；一个研究团队希望把“训练环境”连同依赖、数据预处理脚本与工具链打包，在另一台机器上得到相同行为。三者都在问同一组问题：

- **边界在哪里？** 容器里的进程与宿主上的其他进程共享什么、隔离什么？容器里的 root 与宿主机 root 是不是一回事？
- **资源如何限制？** 给容器设置 2 核 CPU、4 GiB 内存、最多 128 个进程，究竟限制的是峰值还是平均值？超限时是变慢、拒绝还是被杀？
- **如何防止逃逸？** 运行不可信代码时，namespace、cgroup、seccomp、能力集与镜像分层各能挡住哪类攻击？共享内核意味着什么风险？什么时候需要 microVM、用户态内核或机密容器？
- **如何复现环境？** 镜像 digest、OCI 配置、联合文件系统与运行时参数，哪些决定可复现性，哪些仍依赖宿主机与外部状态？

“容器是一个轻量虚拟机”“有了 namespace 就安全了”“镜像 digest 一致就完全可复现”都是常见但危险的简化。本单元建立虚拟化与隔离的机制模型，并给出边界判断：

- 解释 Hypervisor、影子页表/EPT、半虚拟化、硬件辅助虚拟化与 microVM 的基本机制与代价；
- 说明 Linux 8 类 namespace、cgroup v2 资源控制器、文件系统视图与 overlayfs 如何组合成容器；
- 解释 seccomp-bpf、能力集（capabilities）、`no_new_privs` 与 LSM 的最小权限模型及其局限；
- 解释 OCI 镜像/运行时规范、内容寻址 digest、分层共享与可复现环境的边界；
- 分析共享内核的逃逸面，比较容器、microVM、gVisor/Kata 与机密容器的隔离强度，并据此设计 Agent 代码沙箱。

先修：[进程、线程与调度](unit:fnd.eng.os.processes-threads)（进程隔离、PID、调度、信号与 cgroup CPU 配额）、[虚拟内存、页表与缓存层次](unit:fnd.eng.os.virtual-memory)（地址空间、TLB 与内存回收）、[文件系统、I/O、mmap 与性能剖析](unit:fnd.eng.os.io-fs-perf)（页缓存、持久化与 overlayfs）。与 [锁、原子操作与内存模型](unit:fnd.eng.os.concurrency-sync) 的区别是：本单元讲**资源与权限的隔离边界**，而不是共享内存上的同步。

本单元聚焦 OS 机制与生命周期基础。Agent 场景下的沙箱选型、逃逸风险与加固流程由 `agt` 域的运行时与安全单元继续展开（如 [Agent Infra 运行时隔离](unit:agt.infra.runtime.isolation-primitives)）；Kubernetes 调度、镜像供应链与密钥管理不在此展开。

## 先修与直觉

**直觉图像：虚拟机是“另一栋带独立水电总管的房子”，容器是“同一栋楼里按门牌、预算和家规分隔的房间”。** 虚拟机通过 Hypervisor 模拟 CPU/内存/设备，让客户机运行自己的内核，隔离边界在硬件虚拟化层；容器则直接使用宿主内核，通过 namespace 改变进程看到的“门牌与视野”（PID、网络端口、挂载点、主机名、用户 ID），通过 cgroup 设定“水电预算”（CPU、内存、进程数、I/O），通过 capabilities/seccomp/LSM 限制“能做什么动作”（特权、系统调用、文件/网络访问），通过镜像与联合文件系统提供“家具布局”（rootfs）。microVM 介于二者之间：把虚拟机做小做轻，启动很快、每个实例仍有独立客户机内核；gVisor 则在用户态实现一个“内核”，拦截应用的系统调用，减少直接暴露给宿主内核的接口面。

这个直觉的边界：

- **容器的“房间”共享整栋楼的管道（内核）。** namespace 改变视图、cgroup 限制用量、seccomp/caps 削减权限，但应用的系统调用最终仍由宿主内核执行；宿主内核漏洞、错误权限、挂载的宿主 socket/设备都可能打破隔离。容器不是硬件虚拟化边界，不能用“轻量虚拟机”来理解其安全属性。
- **资源限制不是资源预留。** cgroup 的 `memory.max`、`cpu.max` 是上限/配额，不是独占或预留；多个容器竞争同样的物理核、缓存、内存带宽与页缓存时，仍会相互影响。
- **capability 不是“权限位名的集合”这么简单。** 能力集有 permitted/effective/inheritable/bounding/ambient 五个集合，并与 user namespace、文件 capability、`no_new_privs` 相互作用；丢掉几个能力不等于最小权限，`CAP_SYS_ADMIN` 尤其接近“新 root”。
- **镜像可复现不等于运行时可复现。** 镜像 digest 固定了文件系统层与配置，但宿主内核、CPU 特性、GPU 驱动、挂载卷、环境变量、网络、cgroup/seccomp 配置、时间与随机数源仍可能改变行为。安全隔离也不能只靠“用一个官方基础镜像”。

## 严格定义、符号与假设

**定义（虚拟机与 Hypervisor）。** 虚拟机（VM）是由软件模拟/虚拟化出的硬件环境，客户机（guest）在其中运行自己的操作系统内核。Hypervisor（VMM）负责 CPU 调度、内存虚拟化、设备模拟与 VM 间隔离。**Type 1** Hypervisor 直接运行在硬件上（如 Xen、ESXi、Hyper-V 的部分形态），**Type 2** 运行在宿主操作系统之上（如 VirtualBox、QEMU 用户态 VMM，KVM 则利用内核模块与硬件虚拟化，形态介于两者之间、常称内核虚拟化）。为虚拟化内存，传统方法需影子页表或陷入模拟，现代 CPU 提供第二层地址翻译（Intel EPT、AMD NPT/ARM Stage-2），让客户机物理地址到宿主物理地址由硬件翻译；CPU 提供特权级/VM 扩展（Intel VT-x、AMD-V、ARM EL2），通过 **VM exit** 把敏感操作陷入 Hypervisor。**半虚拟化（paravirtualization）**让客户机显式配合 Hypervisor（hypercall、virtio 设备接口），减少模拟开销；**硬件辅助虚拟化**则借助 CPU 特性降低陷入与翻译成本。

**定义（microVM）。** microVM 是面向轻量、快速启动与高密度部署的虚拟机形态：裁剪设备模型、精简启动路径、配合安全运行时（如 Firecracker 的 jailer 与 seccomp），每个 microVM 仍有独立客户机内核与硬件虚拟化隔离。它保留 VM 的强隔离属性，同时把启动时间与内存开销压到接近容器的量级。

**定义（容器与 OCI）。** 容器是受隔离与资源约束的进程（组）及其文件系统视图，通常由镜像创建、由运行时启动。OCI（Open Container Initiative）把生态解耦为两层：**镜像规范**定义镜像 manifest、config、层与内容寻址 digest；**运行时规范**定义如何把镜像与配置（namespaces、cgroups、capabilities、seccomp、rootfs、hooks 等）落成一个运行中的容器及生命周期。符合 OCI 的镜像可以由不同运行时（runc、crun、Kata、gVisor 的 runsc 等）启动，隔离强度由运行时与宿主机制决定，而不是由“容器”这个词本身决定。

**定义（namespace）。** namespace 把全局内核资源包装成每个进程组各自可见的实例：mount、PID、network、IPC、UTS、user、cgroup、time 八类（[namespaces(7)](source:linux-namespaces)）。namespace **隔离的是视图/标识空间**，不是资源用量，也不是完整的安全边界；安全还依赖 capabilities、seccomp、LSM、user namespace 映射与补丁更新。创建 namespace 通常通过 `clone`/`unshare` 的 `CLONE_NEW*` 标志；进程可通过 `setns` 加入已有 namespace。

**定义（cgroup）。** cgroup（control group）是内核的层级化资源控制与记账机制。cgroup v2 使用单一层级，通过控制器（cpu、cpuset、memory、io、pids、hugetlb、rdma、misc 等）对进程组施加权重/配额/限制并统计用量（[cgroups(7)](source:linux-cgroups)）。cgroup 不是 namespace：它控制“能用多少资源”，不改变进程看到的资源标识；cgroup namespace 只虚拟化 `/proc/self/cgroup` 的视图。

**定义（capabilities、seccomp、LSM）。** 能力集把传统 root 特权拆成细粒度单元；每个进程线程有 permitted、effective、inheritable、bounding、ambient 集合，文件可带 capability，`no_new_privs` 阻止 `execve` 通过 setuid/文件能力提升权限。seccomp（secure computing mode）允许进程安装 BPF 过滤器，按系统调用号、架构与参数值决定允许、拒绝、杀进程、陷入等动作（[seccomp(2)](source:linux-seccomp)）。LSM（SELinux、AppArmor、Landlock 等）在 DAC/能力之外提供强制访问控制或路径/对象限制；三者互补而非替代。

**定义（镜像、层与 digest）。** OCI 镜像由 manifest（引用 config 与 layer 的 descriptor）、config（架构、OS、环境变量/启动命令、rootfs.diff_ids、history 等）与若干只读层（tar 归档，可压缩为 gzip/zstd）组成；descriptor 通过算法（如 SHA-256）与 digest 内容寻址。镜像层描述**文件系统变更集**，白色文件（whiteout）表示删除下层文件；运行时把层按顺序叠成 rootfs，并在可写层上承接容器修改。

| 符号 | 含义 | 示例 |
| --- | --- | --- |
| $Q,\ P$ | cgroup CPU 配额与周期（微秒） | `cpu.max = 400000 100000` |
| $M$ | memory.max 硬上限 | 2 GiB |
| $N_{\text{pid}}$ | pids.max 任务（进程/线程）上限 | 256 |
| $U_{\text{base}}, L_U$ | user namespace 映射起始宿主 UID 与长度 | 100000, 65536 |
| $S_{\text{base}}, S_i$ | 共享基础层大小、镜像 $i$ 独有层大小 | 2 GiB, 100 MiB |
| $n$ | 镜像数或容器数 | 20 |
| $\text{digest}(x)$ | 内容哈希（如 SHA-256） | `sha256:...` |

**假设与威胁模型。** 默认环境为 Linux 宿主、cgroup v2、OCI 运行时（如 runc）；容器默认共享宿主内核，除非明确说明 microVM/gVisor/Kata。威胁模型区分：① 容器内应用有 bug 或恶意代码；② 容器被配置为特权/挂载宿主路径/宿主 socket；③ 宿主内核或运行时存在漏洞；④ 多租户侧信道与噪声邻居；⑤ 供应链镜像被篡改。示例中的大小、启动时间与配额参数为示意，引用 Firecracker 论文的数字时会标注来源。

## 虚拟化谱系：Hypervisor、硬件辅助与 microVM

### 从陷入模拟到硬件辅助

在无硬件虚拟化支持的年代，Hypervisor 用“陷入并模拟”（trap-and-emulate）运行客户机：客户机内核执行特权指令时陷入 Hypervisor，由软件模拟；某些敏感但非特权的指令无法直接陷入，需要二进制翻译/半虚拟化改写。内存虚拟化需要影子页表（shadow page table）或软件管理客户机页表，开销较高。硬件辅助虚拟化引入新的执行模式与第二层地址翻译：

- CPU 在 root/non-root 或 EL2 等模式间切换，VM exit 处理 I/O、中断与敏感指令；VM entry 返回客户机；
- 客户机虚拟地址先经客户机页表翻译成客户机物理地址，再经 EPT/NPT 翻译成宿主物理地址（两维翻译），由硬件完成；
- 设备可完全模拟、半虚拟化（virtio 共享环形队列）或直通（IOMMU 约束下的设备分配）；直通性能高但扩大设备/DMA 攻击面，且影响热迁移与快照。

这些机制让虚拟机获得比容器更强的隔离边界：客户机内核崩溃/被攻破默认困在 VM 内，宿主内核不直接执行客户机的系统调用；但 Hypervisor 与设备模型本身成为新的攻击面，VM exit 路径、模拟设备、共享内存与主机内核漏洞仍可能被利用。虚拟机的启动、内存与设备开销通常高于容器；通过精简设备模型、直接内核启动、快照恢复与微架构优化，microVM 把开销降到更适合 serverless/Agent 沙箱的水平。

### Firecracker、Kata 与 gVisor

- **Firecracker（microVM）**：基于 KVM 的轻量 VMM，提供极简设备模型（virtio-net、virtio-block、vsock、串口等）与安全运行时（jailer、seccomp 等），支持快照/恢复以加速弹性扩缩。原论文报告 microVM 启动约 125 ms、单实例内存开销低于 5 MiB（[Firecracker, NSDI 2020](source:firecracker-nsdi20)，同行评议论文；数字来自论文报告的特定配置，实际依主机/负载/配置而变）；官方文档继续描述其设备模型、快照与恢复能力（[Firecracker Documentation, 2026](source:firecracker-docs)，官方文档）。它没有完整 PC 设备模型，也不支持复杂的 GPU 直通，适合无状态/短生命周期工作负载；设备模型与 Hypervisor 仍是攻击面。
- **Kata Containers**：提供 OCI 兼容的容器接口，但每个容器（或 Pod）运行在轻量虚拟机中，获得硬件虚拟化隔离（[Kata Containers Documentation, 2026](source:kata-containers)，项目文档）。代价是比 runc 更高的启动/内存开销与设备直通复杂度；适合对隔离要求高于普通容器、又希望复用容器生态的场景。
- **gVisor**：在用户态实现内核（Sentry）并通过拦截/转发系统调用为应用提供系统调用接口，文件访问由 Gofer 等组件代理（[gVisor Documentation, 2026](source:gvisor-docs)，官方文档）。应用系统调用尽量不直接进入宿主内核，从而缩小宿主内核攻击面；代价是兼容性（部分系统调用/ioctl/文件系统特性不完整）与性能开销（系统调用密集负载尤其明显）。它既不是普通共享内核容器，也不是完整硬件 VM，隔离强度与边界依配置与平台（ptrace/KVM 等）而定。

下图对比共享内核容器与 microVM 的隔离边界。

<figure class="theory-figure">
<svg viewBox="0 0 780 290" role="img" aria-labelledby="iso-title iso-desc" xmlns="http://www.w3.org/2000/svg">
<title id="iso-title">共享内核容器与 microVM 的隔离边界</title>
<desc id="iso-desc">左侧展示容器直接共享宿主内核：每个容器进程组有独立 namespace、cgroup、seccomp 与 rootfs，但系统调用进入同一个宿主内核。右侧展示 microVM：每个实例有独立客户机内核，经 KVM/Hypervisor 与宿主硬件隔离，设备模型和 Hypervisor 是额外边界。</desc>
<g font-family="sans-serif" font-size="12" fill="#152234">
<text x="20" y="24" font-weight="bold">共享内核容器（OCI/runc）</text>
<rect x="20" y="40" width="340" height="90" rx="5" fill="#d8f3ee" stroke="#057465"/>
<text x="34" y="62">容器 A：进程 + rootfs + namespace + cgroup + seccomp/caps</text>
<rect x="20" y="80" width="150" height="34" rx="4" fill="#f5f2e8" stroke="#b09b62"/>
<text x="32" y="101">应用进程 A</text>
<rect x="190" y="80" width="150" height="34" rx="4" fill="#f5f2e8" stroke="#b09b62"/>
<text x="202" y="101">应用进程 B</text>
<text x="34" y="75" fill="#586779">只读镜像层（lowerdir） + 可写层（upperdir）</text>
<rect x="20" y="150" width="340" height="44" rx="4" fill="#e8eef5" stroke="#8aa0b3"/>
<text x="34" y="170">宿主内核（共享）：系统调用、页缓存、调度器</text>
<text x="34" y="186">namespace 改视图，cgroup 限用量，seccomp/caps 减权限</text>
<rect x="20" y="214" width="340" height="36" rx="4" fill="#fde8d8" stroke="#a85a17"/>
<text x="34" y="237">风险：宿主内核漏洞、特权容器、宿主挂载/socket</text>
<rect x="420" y="40" width="340" height="90" rx="5" fill="#e8eef5" stroke="#8aa0b3"/>
<text x="434" y="62">microVM 实例：独立客户机内核 + 独立内存</text>
<rect x="434" y="80" width="150" height="34" rx="4" fill="#f5f2e8" stroke="#b09b62"/>
<text x="446" y="101">客户机内核</text>
<rect x="600" y="80" width="146" height="34" rx="4" fill="#f5f2e8" stroke="#b09b62"/>
<text x="612" y="101">应用/容器进程</text>
<rect x="420" y="150" width="340" height="44" rx="4" fill="#e8eef5" stroke="#8aa0b3"/>
<text x="434" y="170">Hypervisor / KVM + 极简设备模型（virtio）</text>
<text x="434" y="186">EPT/NPT 硬件辅助内存隔离；VM exit 处理设备/敏感操作</text>
<rect x="420" y="214" width="340" height="36" rx="4" fill="#fde8d8" stroke="#a85a17"/>
<text x="434" y="237">风险：Hypervisor/设备模型漏洞、直通设备攻击面</text>
</g>
</svg>
<figcaption>

图 1：容器共享宿主内核，靠 namespace/cgroup/seccomp/LSM 划分视图、用量与权限；microVM 让每个实例拥有独立客户机内核，以 Hypervisor 和设备模型为边界。两者都需要最小权限、补丁与配置审计。

</figcaption>
</figure>

## Linux namespaces、cgroups 与文件系统视图

### 八类 namespace

| namespace | 隔离内容 | 关键细节与边界 |
| --- | --- | --- |
| mount（mnt） | 挂载点视图与挂载传播 | 可构建独立 rootfs（配合 `pivot_root`）；挂载/卸载需要相应权限；新建 netns 不会自动带出接口 |
| PID | 进程 ID 空间与 `/proc` 视图 | 新 PID namespace 中第一个进程是 PID 1；PID 1 退出会导致该 namespace 内进程被终止；容器内需正确回收僵尸子进程 |
| network（net） | 网络设备、地址、端口、路由、防火墙规则 | 新 netns 默认只有 down 的 loopback；需 veth/bridge 等配置；端口隔离不等于网络访问控制（仍需策略/防火墙） |
| IPC | System V IPC 对象、POSIX 消息队列 | 不隔离网络 socket（归 net）；共享内存/信号量等需按实际对象检查 |
| UTS | 主机名与域名 | `sethostname` 仅影响本 namespace；对安全隔离贡献有限 |
| user | UID/GID 映射与能力的作用域 | 非特权用户可创建 userns；容器内 root 映射到宿主普通 UID；能力仅对 userns 拥有的资源生效；需小心权限提升历史漏洞与映射配置 |
| cgroup | `/proc/self/cgroup` 与 cgroup 路径视图 | 只改变可见路径，不限制资源；资源限制靠 cgroup 控制器 |
| time | `CLOCK_MONOTONIC`、`CLOCK_BOOTTIME` 的偏移 | 不虚拟化 `CLOCK_REALTIME`；主要用于检查点/恢复与时间线隔离 |

要点：namespace 是**视图隔离**，不是资源限额；要限制用量需 cgroup，要限制能执行的特权操作需 capabilities、seccomp 与 LSM，要阻止访问宿主文件需 mount namespace 与文件系统权限/挂载配置共同保证。namespace 自身也有内核攻击面（历史 CVE），且配置错误（如 `--privileged`、共享宿主 PID/net、挂载宿主目录）会直接破坏隔离。

### cgroup v2：资源控制与记账

cgroup v1 允许多个独立层级（每个控制器一个挂载点），造成进程归属、优先级与统计分散；cgroup v2 使用**单一统一层级**，控制器按需启用，并遵循 **no-internal-process** 约束：非根 cgroup 若要把资源控制器下发给子 cgroup，通常必须先把自身进程移到叶子 cgroup（根 cgroup 例外）。控制器通过 `cgroup.controllers` 与 `cgroup.subtree_control` 启用/委派；`cgroup.procs` 放入进程（线程）、`cgroup.freeze` 冻结、`*.pressure` 提供 PSI 压力指标。常见资源控制器：

| 控制器 | 关键接口（cgroup v2） | 语义与常见误区 |
| --- | --- | --- |
| CPU | `cpu.max`、`cpu.weight`、`cpu.max.burst`、`cpu.stat` | `cpu.max=Q P` 是每周期配额上限（平均核数 $Q/P$），会节流；`cpu.weight` 是竞争时的相对份额，不是上限；`cpu.stat` 的 `nr_throttled`/`throttled_usec` 暴露节流 |
| cpuset | `cpuset.cpus`、`cpuset.mems` | 限定可运行 CPU 与内存节点（NUMA 放置）；与调度器亲和性配合 |
| memory | `memory.max`、`memory.high`、`memory.low`、`memory.min`、`memory.swap.max`、`memory.oom.group`、`memory.current`、`memory.stat`、`memory.events` | `max` 是硬上限（回收失败则 memcg OOM）；`high` 是节流/回收软阈值；页缓存计入用量但多为可回收；`oom.group=1` 让整个 cgroup 被杀 |
| pids | `pids.max`、`pids.current`、`pids.events` | 限制任务数（进程与线程都算）；防 fork bomb；达到上限创建线程/进程失败 |
| io | `io.max`（rbps/wbps/riops/wiops）、`io.weight` | 按设备限带宽/IOPS 或相对权重；不控制页缓存命中路径的 CPU/内存带宽，也不隔离网络 |
| hugetlb / rdma / misc | `hugetlb.*`、`rdma.*`、`misc.*` | 大页预留、RDMA 资源与杂项（如某些设备内存）控制；依内核配置 |

配额与份额的实际行为需要区分：`cpu.max` 的配额在周期内可突发消耗（例如 4 个线程先并行用满 200 ms 配额再被节流），平均达上限但尾延迟呈锯齿；`cpu.weight` 仅在竞争时生效；`memory.max` 是上限不是预留，多个容器仍共享物理内存带宽与缓存；`pids.max` 限制的是任务数，泄漏线程会耗尽配额；`io.max` 只覆盖块设备路径，不限制宿主机页缓存与文件系统元数据开销。宿主机没有在 cgroup 中正确设置父子层级或把进程留在内部 cgroup，可能导致限制不生效或违反 no-internal-process 约束。

### 文件系统视图：rootfs、mount namespace 与 overlayfs

容器需要一个看起来像独立系统的根文件系统。典型做法：

1. 从镜像层得到只读 rootfs 内容（多个 lowerdir）；
2. 在 mount namespace 中组装 rootfs（overlayfs 合并层 + 可写 upperdir，或者直接解压到目录）；
3. 将 `/proc`、`/sys`、`/dev` 等伪文件系统按需挂载，并遮蔽敏感路径（只读挂载、`maskedPaths`/`readonlyPaths`）；
4. 用 `pivot_root`（或容器运行时等价机制）把根目录切到容器 rootfs，卸载旧根，防止进程通过旧挂载逃出；
5. 按需挂载数据卷（volume/bind mount），注意卷绕过镜像层并可能引入宿主数据与权限风险。

**overlayfs** 是容器分层文件系统的核心实现：`lowerdir`（只读，可多个，对应镜像层）、`upperdir`（可写，对应容器层）、`workdir`（内部工作目录）合并成 `merged` 视图（[Overlay Filesystem, 2026](source:overlayfs-docs)，内核文档）。语义要点：

- **copy-up**：写下层文件/修改元数据时，内核把文件复制到 upperdir（默认复制整个文件数据；启用 metacopy 等特性可先只复制元数据、延迟数据复制，但需权衡语义与性能）。修改 1 GiB 的下层文件会触发约 1 GiB 的 upperdir 增长，这是容器写大文件/模型权重时常见的 I/O 与磁盘放大来源。
- **whiteout 与 opaque**：删除下层文件通过在 upperdir 创建 whiteout（特殊文件）遮蔽；目录不透明标记遮蔽下层目录内容。镜像层用 `.wh.` 约定表示删除/不透明，运行时在应用层时转换为相应 overlayfs 对象。
- **重命名/硬链接限制**：跨层 `rename` 可能触发 copy-up 或返回 `EXDEV`，硬链接语义也受层与配置影响（`redirect_dir`、`index`、`metacopy` 等挂载选项会改变行为）；依赖重命名的构建流程在不支持这些特性的存储上可能失败。
- **volume 与 tmpfs**：挂载卷通常绕过 overlay 层，直接绑定宿主路径或卷驱动，因此写入卷不会进入镜像层，镜像也不能保证卷内容；`tmpfs` 挂载（如 `/dev/shm`、临时目录）占用内存而非磁盘，可被 cgroup memory 记账限制。
- **镜像不是安全边界**：基础镜像中的漏洞、误配的 setuid 文件、默认凭据/密钥、被篡改的层都会随镜像带入；层的内容寻址提供完整性校验（前提是正确验证 digest），但不自动等于来源可信或安全（供应链签名、扫描、SBOM 属于额外流程）。

## seccomp、能力集与最小权限

### 能力集：拆解 root

传统 Unix 把特权都给了 root；Linux capabilities 把特权拆成单元（如 `CAP_NET_BIND_SERVICE` 绑定低端口、`CAP_SYS_ADMIN` 系统管理、`CAP_SYS_PTRACE` 调试其他进程、`CAP_NET_ADMIN` 网络配置、`CAP_SETUID` 改 UID 等）。每个线程有：

- **permitted**：允许拥有的能力集合；
- **effective**：当前实际生效的能力；
- **inheritable**：跨 `execve` 可继承的能力（需与文件 capability 配合）；
- **bounding**：能力上限；exec 不能获得 bounding 之外的能力；
- **ambient**：非特权 exec 时可保留的能力（Linux 4.3+），受 permitted 与 inheritable 约束。

容器运行时应先 `drop` 不需要的能力、缩小 bounding set，并以非 root 用户运行；`CAP_SYS_ADMIN` 涵盖大量系统管理操作（挂载、命名空间调整、部分设备/内核接口），应避免授予。注意：**容器默认的 root（UID 0）并不自动等于宿主 root**——普通容器在宿主仍映射到某个 UID（若使用 user namespace，通常是宿主普通 UID 范围；不使用 userns 时容器内 uid 0 在宿主也是 uid 0，但能力集被裁剪，且不能访问未授权文件）。然而一旦同时拥有特权能力、宿主挂载、宿主设备或控制宿主的 socket，隔离就可能被绕过。

`PR_SET_NO_NEW_PRIVS`（以及 exec 继承的 `no_new_privs`）阻止通过 setuid 程序或文件 capability 在执行新程序时获得额外权限；它是非特权用户安装 seccomp 过滤器的前提（除非拥有 `CAP_SYS_ADMIN`），也是防止容器内 setuid 提权路径的重要设置。但 `no_new_privs` 不降低当前已有权限，也不阻止利用已有特权。

### seccomp-bpf

seccomp 允许进程安装过滤器，在系统调用入口按系统调用号、架构与最多 6 个参数值决定动作。模式包括严格模式（仅允许极少数调用）与过滤模式（`SECCOMP_SET_MODE_FILTER`，BPF 程序）；动作包括 `SECCOMP_RET_ALLOW`、`ERRNO`、`TRAP`、`KILL_THREAD`、`KILL_PROCESS`、`LOG`、`TRACE`、`USER_NOTIF`（内核 5.0+，可把调用交给用户态 supervisor 决策/模拟）等（[seccomp(2)](source:linux-seccomp)）。过滤器在 `fork`/`exec` 后继承，不能被移除；多个过滤器叠加时更严格的动作优先（按内核规则执行）；多线程安装可用 `SECCOMP_FILTER_FLAG_TSYNC` 同步到同线程组。

准确理解其能力与边界：

- **参数过滤很有限**：BPF 只能看到寄存器中的标量参数值，不能解引用用户指针；无法检查路径字符串、ioctl 结构、socket 地址内容等，因此“允许 `openat`”并不能限制打开哪个路径（路径限制靠 mount/权限/LSM/Landlock 等）。
- **白名单比黑名单更难但更安全**：默认 Docker seccomp profile 是面向通用容器的黑名单式裁剪（拦截部分危险调用），并非针对单个应用的最小允许集；对不可信代码应结合运行时实际所需构造白名单，或使用更强隔离（gVisor/microVM）。
- **允许的调用仍可能危险**：若允许 `ptrace`、`bpf`、`perf_event_open`、`mount`、`io_uring_setup`、内核模块/设备 ioctl 等，攻击面仍大；seccomp 不能修复内核漏洞，也不能阻止应用层逻辑漏洞、文件路径遍历（在权限允许范围内）或侧信道。
- **`USER_NOTIF` 与 TOCTOU**：`SECCOMP_RET_USER_NOTIF` 把调用交给 supervisor，方便实现文件/网络策略或用户态模拟，但 supervisor 需要检查用户内存/竞态，处理不当会引入 TOCTOU 或权限绕过；它是安全敏感组件。
- **错误语义**：返回 `ENOSYS` 与 `EPERM` 对应用行为不同（应用可能尝试替代调用或提前失败）；选择动作时要考虑兼容性与信息泄漏。
- **与 capabilities/no_new_privs 配合**：非特权用户须先设置 `no_new_privs` 才能安装过滤；容器运行时通常在启动早期（exec 用户程序前）安装过滤器并丢弃能力。

### LSM 与强制访问控制

Linux Security Modules 提供内核钩子，常见实现有 SELinux（类型/角色/多级安全）、AppArmor（路径/配置文件）、Smack、Landlock（非特权进程自限制文件系统访问，5.13+）等。它们与 DAC（uid/gid/权限位）、capabilities、seccomp 互补：seccomp 管“能调用哪些系统调用”，capabilities 管“粗粒度特权”，LSM 管“以什么标签/配置能访问哪些对象”。默认允许（permissive）模式不等于防护；需要 enforcing 策略与正确配置。LSM 也不能修复内核代码漏洞或应用逻辑错误，策略过宽（如给容器 `unconfined`）会削弱隔离。

### 容器启动流程（简化伪代码）

```text
输入: OCI bundle（config.json + rootfs/镜像层）
1. 解析 config：namespaces、uid/gid mappings、mounts、capabilities、
   seccomp、cgroup resources、readonly rootfs、hooks
2. clone/unshare 创建所需 namespace：
   CLONE_NEWNS | NEWPID | NEWNET | NEWIPC | NEWUTS | NEWUSER | NEWCGROUP
3. 组装 rootfs（overlay lowerdir(s)+upperdir 或解压目录），
   mount /proc /sys /dev（按配置只读/遮蔽），pivot_root 切根
4. 创建 cgroup 路径并写入 cpu.max、memory.max、pids.max 等；
   将容器进程放入 cgroup.procs
5. 设置 uid/gid 映射、丢弃 capabilities、设置 bounding set、
   no_new_privs；安装 seccomp-bpf 过滤器（及 LSM 配置）
6. exec 用户进程（entrypoint/cmd）；运行时等待退出、收集状态、清理
复杂度: 主要是配置解析、文件系统层准备与内核对象创建；
        大镜像/大文件 copy-up 与安全配置检查是常见耗时来源
```

真实运行时由多层组件协作（containerd/CRI-O 管理镜像与生命周期，runc/crun 执行 OCI 运行时操作，内核负责 namespace/cgroup/seccomp/LSM），还要处理终端、信号转发、僵尸回收、日志、设备与卷。示意流程强调顺序：**先建立隔离视图与资源限制，再丢弃权限/安装过滤器，最后 exec 用户代码**；若顺序颠倒（例如先运行用户代码再限制），可能留下提权窗口。

## 容器镜像、联合文件系统与可复现环境

### OCI 镜像与运行时规范

OCI 镜像规范（v1.1.1，2025-03-03；[OCI Image Format Specification](source:oci-image-spec)）把镜像拆成内容寻址对象：

- **layer**：文件系统变更集（tar，媒体类型可为未压缩 tar、tar+gzip、tar+zstd 等），包含新增/修改文件与 whiteout 删除标记；
- **config**：JSON，记录 `architecture`、`os`、运行时配置（`Env`、`Entrypoint`、`Cmd`、`WorkingDir`、`User`、`Labels` 等）、`rootfs.diff_ids`（各层**未压缩**内容的 digest）与 `history`；
- **manifest**：JSON，引用 config descriptor 与按顺序排列的 layers descriptor；可带 annotations；
- **index**：多平台/多架构镜像的索引，引用多个 manifest（含平台信息）；
- **descriptor**：包含 mediaType、digest、size 等，用于内容寻址与完整性校验。

**digest 与 tag 的区别**：tag（如 `latest`）只是可变的指针，仓库可随时把它指向新 manifest；digest（如 `sha256:...`）由内容决定，不可变。部署应固定 digest 或受控的不可变 tag + 签名校验；否则“今天拉到的镜像”和“昨天拉到的镜像”可能不同。**镜像 digest 对可复现性的作用**是锁定文件系统层与 config 内容：同一 manifest digest 对应相同的层与配置字节；但镜像构建本身若包含时间戳、随机种子、未固定的基础镜像 tag、下载内容变化或构建环境差异，不同次构建仍会得到不同 digest。构建可复现性需要固定基础镜像 digest、包版本/锁文件、工具链、构建参数与时间戳等；OCI 规范只保证“内容寻址与打包格式”，不保证构建过程确定。

OCI 运行时规范（[OCI Runtime Specification](source:oci-runtime-spec)，2025）定义运行时的配置与生命周期：`config.json` 包含 `process`（args/env/cwd/user/capabilities/seccomp/noNewPrivileges 等）、`root`（rootfs 路径与只读）、`mounts`、`linux`（namespaces、uid/gid mappings、resources/cgroup、seccomp、masked/readonly paths、devices 等）、`hooks` 等；运行时命令通常包括 `create`（按配置创建容器、准备 namespaces/rootfs/cgroups、创建后暂停等待 start）、`start`（执行用户进程与 start hooks）、`kill`（向容器进程发信号）、`delete`（清理）与状态查询。规范把“镜像格式”与“运行时行为”解耦：同一镜像可由 runc（共享内核）、Kata（轻量 VM）、gVisor（用户态内核）等不同运行时以不同隔离强度启动；选型要问“隔离由谁提供”，而不是只看镜像格式。

### 分层共享、copy-up 与可复现性边界

镜像层的最大工程价值是**共享与缓存**：多个镜像若共享相同基础层，节点只需存储/拉取一份（内容寻址去重），容器启动时通过 overlayfs 把这些只读层叠加。设基础层总大小 $S_{\text{base}}$，$n$ 个镜像各有独有层大小 $S_i$：

$$
S_{\text{shared-store}}=S_{\text{base}}+\sum_{i=1}^{n} S_i
\quad\text{vs.}\quad
S_{\text{naive}}=n\cdot S_{\text{base}}+\sum_{i=1}^{n} S_i,
$$

节省比例约为 $(n-1)S_{\text{base}}/S_{\text{naive}}$。但存储节省不代表运行时可复现：容器运行后写入 upperdir（copy-up 或新文件）是**每个容器实例私有且可变的**，镜像层保持只读；容器删除后 upperdir 可丢弃（除非提交新镜像）。启动顺序、挂载卷内容、环境变量、cgroup 限制、seccomp/capabilities、网络命名空间配置与宿主内核都影响运行行为。

**镜像可复现清单（机制层）：**

| 维度 | 镜像/规范能否固定 | 仍需外部控制 |
| --- | --- | --- |
| rootfs 文件内容 | 能（层 digest / manifest digest） | 构建过程、依赖源、时间戳、随机性 |
| 启动命令/环境变量 | 能（config） | 运行时覆盖、注入的 secrets、`docker run -e` 等 |
| 内核/CPU/设备驱动 | 否 | 宿主机内核版本、CPU 特性、GPU 驱动、固件 |
| 资源限制与隔离策略 | 部分（config/annotations） | 运行时 cgroup、seccomp/LSM profile、capabilities、挂载 |
| 数据与卷 | 否 | 卷内容、数据库状态、缓存、网络与对象存储 |
| 时间/随机数/网络 | 否 | 时区、时钟、熵源、DNS、服务端版本 |

因此，“镜像 digest 相同”是**文件系统与配置内容可复现**的必要条件之一，不是端到端实验/服务可复现的充分条件。研究复现还需要记录代码/数据版本、容器 digest、硬件/驱动指纹、随机种子与外部服务状态（参见 [Python、软件工程与实验工具](topic:fnd.eng.python) 与实验复现单元）。

## 隔离边界、安全逃逸与 Agent 沙箱

### 共享内核的威胁模型

普通容器（namespace + cgroup + seccomp + caps + overlayfs）共享宿主内核，意味着：

- **内核漏洞即逃逸面**：容器内进程能发起的系统调用、ioctl、文件系统操作与内核解析器（网络协议、文件系统镜像、设备驱动）都可能触发宿主内核漏洞；namespace 本身也是内核代码的一部分，历史上出现过 namespace/userns/overlayfs 等提权漏洞。及时给宿主内核打补丁比对单个容器加固更基础。
- **特权/错误配置等于放弃隔离**：`--privileged` 给几乎全部能力与设备访问；挂载宿主 `/`、`/proc`、`/sys`、`/dev` 或宿主块设备可读写宿主文件系统；共享宿主 PID/network/IPC namespace 会暴露宿主进程/端口/通信；挂载 Docker/containerd socket（如 `/var/run/docker.sock`）可让容器通过 API 创建新特权容器，等效宿主 root；`hostPath` 卷与可写宿主目录同样危险。这些比“内核 0day”更常见地造成实际失守。
- **侧信道与噪声邻居**：共享 CPU 缓存、内存带宽、页缓存、分支预测器与调度延迟，可造成性能干扰与微架构侧信道信息泄漏；cgroup 的资源隔离不能完全消除缓存/带宽共享效应，机密计算/硬件隔离才解决内存机密性。
- **运行时与供应链**：容器运行时、CRI、镜像仓库、镜像构建与依赖（基础镜像、包、模型文件）的漏洞或篡改都会影响容器；NIST SP 800-190 给出容器技术威胁与加固清单（[NIST SP 800-190](source:nist-container-guide)，2017 技术报告），Docker 官方文档描述 daemon/container 的安全威胁模型（[Docker Engine Security](source:docker-security)，2026 官方文档），但具体版本与默认配置会变化，应以当前配置审计为准。

### 何时需要更强隔离

| 方案 | 隔离边界 | 内核 | 典型启动/密度 | 兼容性 | 主要风险 |
| --- | --- | --- | --- | --- | --- |
| 普通容器（runc/crun） | namespace/cgroup/seccomp/caps/LSM，共享宿主内核 | 宿主内核 | 快、密度高 | 高（直接 syscall） | 内核漏洞、特权配置、侧信道 |
| gVisor（runsc） | 用户态内核拦截系统调用，缩小宿主内核暴露面 | 用户态 Sentry + 宿主 | 启动/开销依平台与负载 | 部分系统调用/ioctl/文件系统兼容性有限 | 用户态内核/平台本身漏洞；性能开销 |
| microVM（Firecracker） | 硬件虚拟化（KVM/EPT），每 VM 独立客户机内核 | 客户机内核 | 启动约百毫秒级、内存开销低（论文配置） | 需适配 guest 内核/设备；容器接口可叠加 | Hypervisor/设备模型、直通设备 |
| Kata Containers | OCI 接口 + 轻量 VM 硬件隔离 | 客户机内核 | 比普通容器重、比完整 VM 轻 | 容器生态兼容，设备直通需配置 | VM/设备边界与运维复杂度 |
| 机密容器（如 ARM CCA Realm） | 硬件强制机密性/完整性（内存加密/Realm 隔离），宿主也不可信 | 客户机/Realm 内核 | 研究原型；启动/密度与设备支持待优化 | 受硬件与架构支持限制 | 设备 I/O/加速器直通、生态与可移植性 |

选型不是“越强越好”，而是按威胁模型、性能预算与兼容性做权衡：可信内部服务用普通容器 + 最小权限/补丁即可；运行不可信用户代码或 Agent 生成的任意代码时，应考虑 microVM/用户态内核/机密容器与网络/文件/资源多重限制；需要 GPU 时，普通容器目前最容易共享设备，但设备直通与多租户隔离需要额外方案（设备隔离、MIG/虚拟化、机密 VM 设备 I/O 等，具体平台能力不同）。Agent 工作负载常需要状态化工作区（代码、文件、包安装、长时间运行），沙箱设计要限制网络出口、文件系统写入范围与持久化，提供超时/配额/可重置，并把模型输出视为不可信输入。

### Agent 代码沙箱的工程清单

- **默认不信任**：假设模型生成的代码可能恶意/错误；不要在宿主或高权限容器中直接执行；每次任务用隔离实例/可回收快照。
- **最小文件系统**：只读 rootfs，仅开放有配额的临时可写目录/工作区；不挂载宿主目录与 docker/containerd socket；敏感文件/凭据不进入沙箱。
- **最小权限**：非 root 用户、丢弃 capabilities（尤其是 `CAP_SYS_ADMIN`、`CAP_SYS_PTRACE`、`CAP_NET_ADMIN`）、`no_new_privs`、seccomp 白名单、LSM/AppArmor/SELinux；避免 `--privileged`。
- **资源限制**：cgroup v2 `cpu.max`、`memory.max`/`memory.swap.max`、`pids.max`、`io.max`；磁盘/工作区配额；任务超时与总时长限制；防止 fork bomb、内存炸弹与磁盘写满。
- **网络策略**：默认拒绝出网，只允许必要的代理/包镜像域名；检查 DNS、IPv6、UDP、元数据服务（云实例 `169.254.169.254`）访问；出网走受控代理与日志。
- **可观测与恢复**：记录执行日志、资源事件（`memory.events`、`cpu.stat` 节流）、沙箱生命周期与镜像 digest；可重置/重建；对输出与文件做隔离提取；限制持久化状态。
- **供应链与补丁**：固定镜像 digest、最小基础镜像、扫描漏洞、及时更新宿主内核/运行时/沙箱引擎；关注引擎的 CVE 历史与补丁节奏。

这些措施并不构成绝对安全：内核漏洞、Hypervisor/设备模型漏洞、配置错误、模型诱导的越权操作与侧信道都可能突破单层；但纵深防御能显著降低逃逸概率与影响范围。

## 手算示例

**例 1：user namespace 的 UID 映射。** 将容器内 UID 0–65535 映射到宿主 UID 100000–165535，写入 `/proc/<pid>/uid_map` 的一行是 `0 100000 65536`。对范围内 UID，$uid_{\text{host}} = uid_{\text{inside}} + 100000$：容器内 `uid=0` 对应宿主 `uid=100000`，容器内 `uid=1000` 对应宿主 `uid=101000`。若宿主上某文件属于 UID 1000，而映射范围从 100000 开始，则容器内没有任何 UID 对应宿主 1000，无法通过该映射以宿主 1000 身份访问（除非额外映射或其他权限路径）；容器内“root”在宿主上只是普通用户 100000，且其能力只作用于该 user namespace 拥有的资源。相反，若**不启用** user namespace，容器内 UID 0 在宿主仍是 0（由 capabilities 裁剪与挂载限制约束），因此“容器内 root 是否等于宿主 root”取决于是否使用与如何配置 userns/caps/mounts。

**例 2：cgroup CPU 配额与节流。** 16 核宿主，容器 A 设置 `cpu.max = 400000 100000`（每 100 ms 可用 400 ms CPU，平均 4 核），容器 B 设置 `800000 100000`（8 核）。两者合计配额 12 核，不超过 16 核，正常可各自达到上限；若 A 内有 16 个 CPU 密集线程，它们可在周期开始约 25 ms 内以 16 核并行耗尽 400 ms 配额，剩余约 75 ms 被节流，周期平均 4 核，但短任务延迟出现周期性尖峰。若 A、B 同时竞争且未设 `cpu.max`，权重 `300` 与 `100` 在竞争时按约 75%:25% 分配；权重不是硬上限。`cpu.stat` 的 `nr_throttled` 与 `throttled_usec` 可验证是否发生节流；若只跑 1 个线程，A 最多用 1 核，远低于 4 核配额，说明配额是上限而非保证。

**例 3：memory 与 pids 限制。** 容器设置 `memory.max=2 GiB`、`pids.max=256`：
- 4 个 worker 各分配 600 MiB 匿名内存，合计 $4\times600=2400$ MiB $>2048$ MiB；在回收完可回收文件页后仍超出约 352 MiB，内核触发 memcg OOM，杀掉该 cgroup 内某个任务（若 `memory.oom.group=1` 则整组终止）。若其中 1 GiB 是读取文件的页缓存，这部分通常可回收，不必然导致 OOM，但会触发回收与 I/O 抖动；看 `memory.stat` 的 anon/file 与 `memory.events` 的 `oom_kill` 才能判断。
- 32 个进程每个 10 个线程，任务数 $32\times10=320>256$，创建第 257 个任务（线程也算）时失败（通常返回 `EAGAIN`/线程创建错误）；`pids.current` 与 `pids.events` 记录上限事件。只在进程维度计数会低估线程泄漏风险。

**例 4：镜像层共享与 copy-up。** 20 个镜像共享一个 2 GiB 的基础层，每个镜像有 100 MiB 独有应用层。不去重时总层大小约 $20\times(2\,\text{GiB}+100\,\text{MiB})=42\,\text{GiB}$；共享基础层后为 $2\,\text{GiB}+20\times100\,\text{MiB}=2\,\text{GiB}+2\,\text{GiB}=4\,\text{GiB}$，节省约 $38/42\approx90.5\%$ 的层存储（实际压缩、重复层与文件去重会改变数字，且节点拉取/解压仍有成本）。运行容器时若修改下层中一个 1 GiB 模型文件，默认 overlayfs copy-up 会把整个文件复制到 upperdir，容器可写层增加约 1 GiB；若只是追加日志写小文件，增长接近实际写入量。把大模型/数据放在只读卷或单独挂载，而不是写入镜像下层可写层，可以避免无谓 copy-up 与镜像膨胀。

**例 5：digest 与 tag。** 把镜像的 `ENV` 从 `A=1` 改为 `A=2`：层（rootfs）不变，但 image config 字节变化，因此 config 的 digest 改变；manifest 引用 config digest，所以 manifest digest 也改变。若仓库 tag `latest` 从旧 manifest 改为新 manifest，`docker pull image:latest` 会拿到新内容；而 `image@sha256:<旧 manifest digest>` 始终拉取旧内容。校验 digest 能确认“内容与摘要一致”，但不能证明“发布者可信”（需要签名/验证策略），也不能保证运行时环境一致（见上表）。

## 比较与权衡

### namespace 能力与边界

| namespace | 改变的是 | 不改变/仍需 | 典型误用 |
| --- | --- | --- | --- |
| mnt | 挂载视图/rootfs | 文件系统权限、宿主块设备访问 | 把宿主目录 bind 进容器、忘记卸载旧根 |
| pid | 进程 ID 与 `/proc` | CPU/内存限制、进程可见性之外的宿主资源 | 容器 PID 1 不回收僵尸；共享 host PID |
| net | 网络栈、端口、路由 | 网络策略/带宽/隔离质量 | 默认 loopback down；误以为端口隔离等于安全 |
| ipc | System V IPC/POSIX 消息队列 | 共享文件/网络 | 依赖 IPC 共享宿主资源 |
| uts | 主机名/域名 | 资源与安全隔离 | 误以为改主机名有安全作用 |
| user | UID/GID 映射与能力作用域 | 宿主 UID 0 宏权限（若配置错误） | 容器内 root 当成宿主 root 或过度信任 |
| cgroup | cgroup 路径视图 | 资源限制本身 | 以为 cgroup namespace 会限资源 |
| time | 单调/启动时钟偏移 | 实时时钟、时间安全 | 依赖 `CLOCK_REALTIME` 被隔离 |

### 隔离原语的职责

| 机制 | 管什么 | 不能替代什么 |
| --- | --- | --- |
| namespace | 视图/标识隔离（挂载、PID、网络、用户等） | 资源上限、系统调用过滤、宿主内核漏洞防护 |
| cgroup | CPU/内存/I/O/任务数限额与记账 | 权限限制、系统调用过滤、内核补丁 |
| seccomp | 限制可调用的系统调用（及部分参数） | 路径/对象访问控制、内核漏洞修复、应用逻辑漏洞 |
| capabilities | 细粒度拆分特权；丢弃不必要能力 | LSM/DAC 配置、挂载与设备隔离、setuid/文件能力风险需 `no_new_privs` 配合 |
| LSM（SELinux/AppArmor/Landlock） | 基于标签/路径/规则的对象访问控制 | 系统调用全面隔离、内核漏洞防护 |
| overlayfs/镜像层 | 文件系统分层、共享与可写层 | 安全边界、宿主内核/卷/运行时漏洞防护 |
| 用户命名空间 | UID/GID 映射，支持 rootless | 绝对隔离；映射/内核漏洞与宿主网络/文件配置仍需谨慎 |
| microVM/gVisor/Kata | 更强隔离边界（硬件虚拟化/用户态内核） | 绝对安全（Hypervisor/设备模型/用户态内核仍有攻击面） |

### 沙箱引擎选型（安全 vs 性能 vs 兼容）

| 需求优先级 | 倾向方案 | 理由 | 需要验证/接受 |
| --- | --- | --- | --- |
| 高密度、可信内部服务 | 普通容器（runc/crun）+ 最小权限 | 启动快、兼容好、生态成熟 | 内核补丁、seccomp/caps/userns、避免特权与宿主挂载 |
| 运行不可信代码但需系统调用兼容 | microVM（Firecracker/Kata）或 gVisor | microVM 硬件隔离强；gVisor 兼容性较好且缩小宿主内核暴露面 | 启动/资源开销、设备/GPU 支持、兼容性与性能测试 |
| 需要容器格式与轻量 VM 结合 | Kata / microVM + OCI 接口 | 复用容器生态同时获得 VM 隔离 | 启动延迟、内存开销、卷/设备直通 |
| 对宿主也不信任（机密数据/多租户） | 机密容器/机密 VM（ARM CCA/TDX/SEV 等） | 硬件强制内存机密性与完整性 | 原型/成熟度、设备 I/O 与加速器直通、性能与运维 |
| 需要 GPU | 按平台评估容器设备插件/MIG/直通/机密 VM | GPU 共享与直通方案差异大 | 多租户隔离、显存/设备攻击面、驱动与内核依赖 |

## 成立条件、反例与误区

1. **“容器就是轻量虚拟机，有自己的内核。”** 错。普通 OCI 容器共享宿主内核，容器里 `uname` 与宿主相同，也不能加载内核模块；namespace 改变视图但不提供客户机内核。只有 microVM/Kata 等方案运行独立客户机内核；它们用容器接口包装 VM，而不是普通容器。
2. **“namespace 是安全边界，用了 namespace 就安全了。”** namespace 提供视图隔离，本身不是完整的资源/特权/系统调用边界；需要 capabilities、seccomp、LSM、user namespace、文件系统/挂载与宿主补丁配合。共享宿主 PID/net、挂载宿主目录、特权模式或宿主 socket 会让 namespace 形同虚设。
3. **“容器里的 root 就是宿主 root。”** 取决于配置：启用 user namespace 并映射时，容器内 UID 0 在宿主只是普通 UID（如 100000），能力也局限于该 user namespace；不启用 user namespace 时容器 UID 0 在宿主也是 UID 0，但通常能力被裁剪、无法访问未授权宿主文件。不过一旦有 `CAP_SYS_ADMIN`、宿主挂载、设备或 docker.sock，就可能在事实上获得宿主 root；不要把“默认非特权”当作绝对保证。
4. **“cgroup 限制就是预留/独占资源。”** `memory.max`、`cpu.max` 是上限/配额，不是预留或硬隔离；CPU 配额是周期平均，允许突发后节流；`cpu.weight` 只在竞争时按比例；`memory.max` 下页缓存计入但可回收，OOM 只在无法回收时发生；`pids.max` 统计线程；`io.max` 不限制页缓存 CPU/网络。噪声邻居、共享缓存与带宽仍存在。
5. **“seccomp 默认配置已经足够安全。”** 默认 profile 通常是通用黑名单裁剪，不是针对应用的最小白名单；参数过滤无法解引用路径/结构体指针；允许的 `openat`、`ioctl`、`bpf`、`ptrace`、`io_uring` 等仍有较大攻击面；seccomp 不能修复宿主内核漏洞或应用漏洞。对不可信代码应做白名单、能力丢弃、LSM/挂载限制，必要时换用 microVM/gVisor。
6. **“丢掉 CAP_SYS_ADMIN、用非 root 就最小权限了。”** 还需检查 setuid/文件 capabilities（`no_new_privs`）、ambient/inheritable/bounding sets、组权限、DAC/ACL、可写宿主挂载、设备节点、socket、环境变量中的密钥与 LSM profile；某些能力（如 `CAP_SYS_PTRACE`、`CAP_NET_ADMIN`、`CAP_SYS_MODULE` 等）单独就足以破坏隔离。
7. **“镜像 digest 相同，环境就完全可复现。”** digest 固定层与 config 内容，但宿主内核/CPU/GPU 驱动、卷内容、网络、环境变量覆盖、cgroup/seccomp/caps、时间/随机数、外部服务均可能不同；构建本身也可因时间戳/网络/基础镜像 tag 产生不同 digest。需要端到端复现时，还要记录运行时配置、硬件/驱动指纹、数据版本与种子。
8. **“overlayfs 只是透明叠加，写文件很便宜。”** 写下层文件默认触发整个文件的 copy-up 到 upperdir，大文件（如模型权重）会造成显著磁盘/I/O 放大；rename/硬链接跨层可能返回 `EXDEV` 或受限；volume/tmpfs 绕过层且行为不同。镜像层可共享但 upperdir 是每容器私有的可写状态。
9. **“用 microVM/gVisor 就绝对逃不出去。”** 它们改变隔离边界、缩小攻击面，但仍可能有 Hypervisor、设备模型、用户态内核、配置与直通设备漏洞；安全需要补丁、最小配置、网络/文件限制与多层防御。gVisor 还有系统调用兼容性与性能代价；microVM 启动与内存开销虽低但仍高于普通容器，且设备/GPU 支持有限。
10. **“Agent 沙箱 = 跑一个 Docker 容器。”** 默认 Docker 配置可能包含可写宿主挂载、宿主 socket、宽 capabilities/seccomp profile、默认出网；对模型生成的不可信代码，这不足以防止数据外泄或宿主滥用。需要专用沙箱设计：只读 root、非 root、丢弃能力、cgroup 限额、网络默认拒绝、超时/重置、日志审计与镜像/引擎补丁。
11. **“cgroup v1 与 v2 只是文件名不同。”** v1 多层级、按控制器独立挂载，v2 单一层级、no-internal-process、控制器委派与 PSI 等接口不同；混用/迁移、资源归属与统计口径会变化，容器平台配置需按 v2 语义验证。

## 前沿与开放问题

- **Agent 代码沙箱的引擎级安全比较。** 2026 年 arXiv 预印本 *AI Code Sandboxes: A Comparative Security Study. Part 1 of 2 — Engine-Level Properties*（2026-06-07，**预印本，未经同行评议**）对五款 AI 代码沙箱产品做六轴引擎级比较：宿主攻击面、信息泄漏、纵深防御可叠加性、CVE 历史、补丁节奏与上游 fuzzing；报告认为引擎类别（microVM / 用户态内核 / OCI 容器）在架构轴上分层清晰，但同类产品之间差异大，产品版本固定策略与补丁延迟是重要运维变量（[ai-code-sandboxes-2026](source:ai-code-sandboxes-2026)）。该工作属于 Part 1 的引擎级测量，不等同于动态逃逸测试或统一安全基准；其开放问题包括统一可复现的安全基准、完整运行时/组合分析、产品侧 CVE/补丁与 fuzzing 覆盖的测量盲区，以及“安全 vs 性能/兼容性”的量化取舍。
- **机密容器与硬件隔离。** 2026 年 arXiv 预印本 *Shielded but Lightweight: Building Practical Confidential Containers with ARM CCA*（2026-05-25，**预印本**）提出基于 ARM CCA 的轻量机密容器运行时 Fasco，把每个容器实例化为独立 Container Realm，并设置 System Realm 与异常转发/共享缓冲区以兼顾服务，目标是由硬件强制保证机密性与完整性、同时保持容器级轻量（[shielded-containers-2026](source:shielded-containers-2026)）。开放问题包括设备 I/O 与加速器直通、短生命周期容器的启动/密度、跨架构机密计算可移植性与多租户编排；这类硬件特性依赖特定 CPU 与固件，尚不能当作通用容器默认能力。
- **OCI 标准与运行时生态。** OCI 运行时规范与镜像规范持续演进（本模块来源：2025 年的 [OCI Runtime Specification](source:oci-runtime-spec) 与 [Image Format Specification v1.1.1](source:oci-image-spec)），为不同隔离强度的运行时提供统一接口；当前 Linux 手册页（2026）持续更新 namespaces/cgroups/seccomp 语义（[namespaces(7)](source:linux-namespaces)、[cgroups(7)](source:linux-cgroups)、[seccomp(2)](source:linux-seccomp)）。开放方向包括：镜像签名/来源证明与 SBOM 进入默认部署流程、运行时对 GPU/加速器与机密设备的标准化暴露、以及如何在不牺牲容器启动/密度优势的前提下提升默认隔离。
- **证据边界。** 本单元来源包对 2024 年以后普通容器/namespace/cgroup 内核机制没有专门的同行评议性能论文，相关工程实践主要来自手册、运行时规范与预印本；引用预印本时不将其结论外推为所有产品/所有威胁模型下的普遍规律。内核补丁节奏、CVE 历史与云厂商配置变化快，生产决策应基于当前版本审计与自己的红队/逃逸测试（在授权环境内）。

## 自测与面试追问

1. **概念题**：容器与虚拟机的隔离边界有什么本质区别？为什么“容器内 root 可能不是宿主 root，但也可能事实上成为宿主 root”？  
   *要点*：普通容器共享宿主内核，隔离来自 namespace/cgroup/seccomp/caps/LSM/mount；VM 通过 Hypervisor 运行独立客户机内核，硬件虚拟化隔离。启用 user namespace + 非 root + 丢弃能力 + 无宿主挂载时，容器内 uid 0 映射到宿主普通 UID，能力范围受 userns 限制；但特权容器、`CAP_SYS_ADMIN`、宿主挂载/设备、docker.sock 可绕过边界，等效宿主 root。

2. **资源计算题**：宿主 16 核，容器 A `cpu.max=400000 100000`、`memory.max=2GiB`、`pids.max=256`。A 内 16 个 CPU 密集线程、4 个进程各 600 MiB 匿名内存、每个进程 10 个线程。请分析 CPU 平均/峰值、内存与任务数限制会发生什么。  
   *要点*：CPU 配额平均 4 核；16 线程可在周期开始约 25 ms 用满 400 ms 配额，然后被节流约 75 ms，周期平均 4 核但有周期性尖峰。匿名内存 2.4 GiB > 2 GiB，回收可回收页后仍超限 → memcg OOM（`oom.group` 决定单任务或整组）。任务数 = 4 个进程 × 10 线程 = 40 < 256，不会触发 pids 上限；若每个进程继续派生大量线程或进程，则可能在 256 处失败。评估需看 `memory.stat`、`memory.events`、`cpu.stat` 的 `nr_throttled`。

3. **镜像/文件系统题**：为什么把 1 GiB 模型权重放在镜像层里、容器运行时修改它会导致磁盘使用上升？如何避免？镜像 digest 相同能保证实验复现吗？  
   *要点*：overlayfs 下层只读，写下层文件默认触发 copy-up 把整个 1 GiB 复制到 upperdir（除非 metacopy 等延迟数据复制），导致上层增长；应把可变大数据放在卷/独立挂载或只读挂载，模型文件不写入镜像层。digest 只固定层与 config，宿主内核/GPU 驱动、卷、环境变量、cgroup/seccomp、网络、时间等未确定；复现需记录并固定这些运行时与硬件因素，并保证构建可复现。

4. **安全设计题**：为一个执行大模型生成代码的 Agent 设计沙箱，威胁模型是“代码可能恶意且能读取宿主敏感信息/发起网络访问”。请给出多层隔离方案与每层目的，并说明何时应选择 microVM 或 gVisor 而不是普通容器。  
   *要点*：假定不可信：每次任务独立、可重置实例；只读 rootfs + 配额工作区/卷；非 root、user namespace、丢弃所有非必要 capabilities（尤其 `CAP_SYS_ADMIN`/`SYS_PTRACE`/`NET_ADMIN`）、`no_new_privs`；seccomp 白名单 + LSM；cgroup CPU/memory/pids/io 与超时；网络默认拒绝、仅受控出站代理/包镜像、阻断云元数据地址；不挂载宿主 socket/目录；凭据隔离与短时令牌；审计日志与资源事件、镜像 digest 固定与漏洞扫描/补丁。普通容器共享内核，若运行任意二进制/不可信系统调用面大或内核攻击面敏感，优先 microVM（Kata/Firecracker）或 gVisor（权衡兼容性与性能）；高机密数据可考虑机密容器，但需评估设备/GPU 支持与成熟度。

5. **诊断题**：一个容器在 Kubernetes 中频繁被 OOMKilled，但应用进程日志显示堆内存只有 1 GiB，而 `memory.max=2GiB`；同时 `memory.current` 接近 2 GiB、`memory.stat` 中 file 很大、`memory.events` 有 `oom_kill`。你如何分析并改进？  
   *要点*：`memory.current` 包含匿名页 + 文件页缓存 + 内核内存；`memory.stat` 的 file 页多为可回收，但若进程同时有 1 GiB 匿名 + 其他不可回收内核/驱动/共享内存，或并发分配/回收跟不上、脏页写回阻塞，仍可能触顶 OOM；需看 `total_anon`、`file`、`slab`、`dirty`/`writeback`、`memory.events`（high/max/oom/oom_kill）、PSI、cgroup 内其他进程（sidecar/子进程）与 tmpfs (`/dev/shm`) 使用（tmpfs 计入内存且不可回收）。改进：区分可回收缓存与匿名内存、减少文件页缓存压力/批量 I/O、检查 tmpfs/共享内存/驱动/日志缓冲、设置 `memory.high` 缓冲与 swap 策略、拆分或增加 limit、限制并发与回收临时文件；注意 OOM 是 cgroup 范围内选择进程，宿主机级 OOM 另有逻辑。

## 参考资料与覆盖检查

- Linux man-pages, *namespaces(7)*（2026）：mount/PID/network/IPC/UTS/user/cgroup/time 八类 namespace 的隔离范围与限制（[linux-namespaces](source:linux-namespaces)）。
- Linux man-pages, *cgroups(7)*（2026）：cgroup v1/v2、控制器、层级与委派（[linux-cgroups](source:linux-cgroups)）。
- Linux man-pages, *seccomp(2)*（2026）：seccomp 模式、BPF 过滤器、动作与权限要求（[linux-seccomp](source:linux-seccomp)）。
- Open Container Initiative, *Runtime Specification*（2025）：容器配置、namespaces/cgroups/rootfs、生命周期与 hooks（[oci-runtime-spec](source:oci-runtime-spec)）。
- Open Container Initiative, *Image Format Specification v1.1.1*（2025-03-03）：manifest、config、层、descriptor 与内容寻址（[oci-image-spec](source:oci-image-spec)）。
- Andronchik & Lokhmakov, *AI Code Sandboxes: A Comparative Security Study. Part 1 of 2 — Engine-Level Properties*（arXiv:2606.08433，2026-06-07，**预印本**）：五款 AI 代码沙箱的引擎级安全比较（[ai-code-sandboxes-2026](source:ai-code-sandboxes-2026)）。
- Song et al., *Shielded but Lightweight: Building Practical Confidential Containers with ARM CCA*（arXiv:2605.26018，2026-05-25，**预印本**）：基于 ARM CCA 的机密容器运行时 Fasco（[shielded-containers-2026](source:shielded-containers-2026)）。
- Agache et al., *Firecracker: Lightweight Virtualization for Serverless Applications*（NSDI 2020，同行评议论文）：microVM 启动/内存开销与极简设备模型（[firecracker-nsdi20](source:firecracker-nsdi20)）。
- Linux Kernel Documentation, *Overlay Filesystem*（2026）：lower/upper/merged、copy-up 与 whiteout 语义（[overlayfs-docs](source:overlayfs-docs)）。
- Google gVisor Team, *gVisor Documentation and Architecture Guide*（2026）：用户态内核与应用兼容性边界（[gvisor-docs](source:gvisor-docs)）。

**覆盖检查。** 本单元对应知识要点：① 虚拟机、Hypervisor、半虚拟化与硬件辅助虚拟化——见“虚拟化谱系”与比较表；② Linux namespaces、cgroups 与文件系统视图——见“Linux namespaces、cgroups 与文件系统视图”及例 1–3；③ seccomp、能力集与最小权限——见“seccomp、能力集与最小权限”；④ 容器镜像、联合文件系统与可复现环境——见“容器镜像、联合文件系统与可复现环境”及例 4、5；⑤ 隔离边界、安全逃逸与 Agent 沙箱——见“隔离边界、安全逃逸与 Agent 沙箱”与前沿。

**边界。** 进程/线程、调度与系统调用归 [进程、线程与调度](unit:fnd.eng.os.processes-threads)；地址空间、页表/TLB、缺页与内存回收归 [虚拟内存、页表与缓存层次](unit:fnd.eng.os.virtual-memory)；页缓存、fsync、overlayfs 的 I/O 性能与剖析工具归 [文件系统、I/O、mmap 与性能剖析](unit:fnd.eng.os.io-fs-perf)；锁、原子与 Python 并发语义归 [锁、原子操作与内存模型](unit:fnd.eng.os.concurrency-sync)；Agent 沙箱的产品选型、逃逸风险与安全加固流程见 `agt` 域 [Agent Infra 运行时](topic:agt.infra.runtime)（含 [隔离原语](unit:agt.infra.runtime.isolation-primitives)）；机器学习实验的端到端可复现（代码/数据/种子/硬件指纹）见 [Python、软件工程与实验工具](topic:fnd.eng.python) 与 [数学与人工智能基础](branch:fnd.math) 相关单元；GPU 硬件与驱动细节归 `sys.hw`。

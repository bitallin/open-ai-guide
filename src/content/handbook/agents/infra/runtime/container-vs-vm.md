---
uid: agt.infra.runtime.container-vs-vm
kind: unit
title: 容器与 microVM：安全边界与启动开销
description: 比较共享内核的 Docker/OCI 容器与基于 KVM 的 microVM、Kata，推导启动开销、内存密度与吞吐权衡，并用 2026 年引擎级安全测量说明单一隔离标签为何不足以选型。
order: 2
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

Agent 平台常面对一组互相拉扯的需求：任务要在几百毫秒内启动、单机要跑几十到上千个沙箱、代码来自不可信租户、任务可能只持续几秒。普通 Docker/OCI 容器启动快、密度高，但所有容器共享宿主内核；一旦内核或运行时出现漏洞，边界就可能被击穿。虚拟机提供独立 guest 内核，隔离更强，但传统虚拟机的启动与内存开销又难以支撑短生命周期、高并发的 Agent 任务。Firecracker 的 NSDI 2020 论文报告了约 125 ms 启动与单实例低于 5 MiB 的 VMM 内存开销，让"VM 级隔离 + 容器级启动"成为可能（[Firecracker](source:firecracker-nsdi20)，2020，同行评议，NSDI 2020）；Kata Containers 则把轻量虚拟机包装成 OCI 运行时，让容器镜像与工具链可以直接运行在 VM 边界内（[Kata Containers](source:kata-containers)，2026，项目文档）。

但选型不能停在"容器 vs 虚拟机"的口号上。2026 年的预印本 [AI Code Sandboxes](source:ai-code-sandboxes-2026)（arXiv 2026-06-07）从宿主攻击面、信息泄露、防御可堆叠性、CVE 历史、补丁节奏与 fuzzing 六个维度比较五款 AI 代码沙箱，说明**单一隔离标签不足以判断实际风险**：同属 microVM 或同属用户态内核的两款引擎，可能因设备模型、默认配置、历史漏洞与补丁速度不同而表现迥异。此外，Firecracker 的 125 ms 与 5 MiB 是 2020 年论文的特定配置，不是所有版本、所有负载的通用常数；guest 内核、rootfs、vCPU 数、初始化脚本与硬件都会改变启动时间与内存占用。

本单元回答：Docker/OCI 容器的隔离边界具体在哪？Firecracker 如何用极简设备模型降低启动与攻击面？microVM 的独立内核换来什么、又付出什么？Kata 如何在容器接口下运行轻量 VM？以及如何用启动开销、内存密度与引擎级安全属性做有条件的选型。学完本单元，你应能：

1. 解释 OCI 容器由镜像、运行时、daemon、namespace/cgroup 与 rootfs 组成的隔离组合，指出其共享内核与 daemon 攻击面。
2. 解释 Firecracker 基于 KVM 的极简设备模型、jailer 与每 microVM 一个 VMM 进程的结构，以及 125 ms/<5 MiB 数字的来源与条件。
3. 推导启动开销占比、盈亏平衡任务时长、单槽吞吐、启动 CPU 成本与内存密度，解释 microVM 的成本来自哪里。
4. 说明 Kata Containers 如何把轻量 VM 包装成 OCI 运行时，并比较容器、microVM、Kata 与用户态内核的兼容性/隔离/开销。
5. 用 2026 年引擎级安全测量的六个维度说明为什么选型要看攻击面、泄漏、可叠加性、CVE 历史、补丁节奏与 fuzzing，而不是只看"是不是 microVM"。

## 先修与直觉

先修是 [隔离原语](unit:agt.infra.runtime.isolation-primitives)：namespace、cgroup、seccomp 与 capability 如何限制视图、资源与系统调用；以及 [沙箱与安全边界](unit:agt.harness.permissions.sandbox-boundary)，它从 harness 角度说明策略与隔离的分工。还需要 [操作系统、内存与并发](topic:fnd.eng.os) 中虚拟内存、页表与上下文切换的基础。后续的 [用户态内核](unit:agt.infra.runtime.userspace-kernel) 会在本单元的比较框架中加入 gVisor 这条折中路线。

直觉上，**容器像同一栋公寓楼里的独立房间**：每户有自己的门牌（namespace）、水电表（cgroup）与门禁（seccomp），装修快、租金低、密度高；但楼的地基、承重墙与主水管（宿主内核）是共享的，承重墙出问题整栋楼都受影响，物业（daemon）也是高价值目标。**microVM 像每户一栋小房子**：各自有地基与管线（guest 内核），彼此更独立，但建房要时间与土地（启动、页表、内存、设备虚拟化）。**Kata 是"看起来像公寓、实际是小房子"**：对外仍是容器镜像与 OCI 接口，内部每户跑在轻量 VM 里。**gVisor** 则是"在房间里装一套转接管道"：应用的水龙头接到用户态翻译器，再由翻译器用少量宿主接口取水（详见 [用户态内核](unit:agt.infra.runtime.userspace-kernel)）。

这个直觉有四条边界。第一，隔离不是二元的：容器在正确配置下仍提供有价值的进程级边界，microVM 的 hypervisor、VMM 与设备模型也仍有攻击面。第二，启动数字高度依赖配置：镜像层、guest 内核、init、vCPU 数、存储带宽与是否使用快照都会改变 125 ms 这个数字；"低于 5 MiB"只是 VMM 自身内存开销，不含 guest 内核、页表、rootfs 缓存与任务内存。第三，安全不仅取决于架构，还取决于维护：CVE 历史、补丁节奏与 fuzzing 覆盖是引擎级属性。第四，managed sandbox 平台（如 [E2B](source:e2b-docs) 与 [Daytona](source:daytona-docs) 的 2026 年文档）把隔离、模板、快照与配额封装成服务，选型时要区分"引擎能力"与"平台默认配置与运维"。

## 定义、符号与假设

**定义（OCI 容器）**：按 OCI 镜像规范打包的文件系统层与配置，由兼容 OCI Runtime 规范的运行时（如 runc）创建进程；容器通常由镜像层（只读）、可写层、rootfs、namespace、cgroup、capability/seccomp 配置与挂载组成。容器进程与宿主其他进程共享同一个内核，隔离是进程级的。

**定义（microVM）**：为单个任务或少量进程启动的轻量虚拟机，拥有独立 guest 内核与虚拟硬件；由宿主机上的 VMM（virtual machine monitor）通过 KVM 等虚拟化接口创建。Firecracker 是面向无服务器与多租户场景的 microVM VMM，论文强调极简设备模型、快速启动与低内存开销。

**定义（VMM 与设备模型）**：VMM 负责 vCPU 调度、内存映射与设备模拟。设备模型越丰富，能支持的外设与 guest 能力越多，但暴露给 guest 的代码面与配置复杂度也越大；Firecracker 只实现启动与基本 I/O 所需的一小组 virtio 设备（如网卡、块设备、vsock 与串口），把设备面压到较小集合。

**定义（Kata Containers）**：把轻量虚拟机包装成 OCI 运行时的项目。它通过 shim 与 guest agent 让容器镜像、卷与网络在 VM 内工作，使平台可以使用容器接口获得 VM 级隔离；代价是 guest 内核、VMM 与 shim 的额外组件与启动开销。

| 符号 | 含义 | 单位/约定 |
| --- | --- | --- |
| $t_b$ | 沙箱启动到可执行任务的时间 | s |
| $t_t$ | 任务执行时间 | s |
| $f$ | 启动开销占比 | 无量纲 |
| $\varepsilon$ | 可接受的启动开销占比阈值 | 无量纲 |
| $v$ | 启动占用的 vCPU 数 | 个 |
| $M_h$ | 宿主内存 | MiB |
| $r$ | 宿主预留比例 | 无量纲 |
| $m_g$ | 每沙箱 guest 内存 | MiB |
| $m_o$ | 每沙箱 VMM/运行时开销 | MiB |
| $N$ | 可同时容纳的沙箱数 | 个 |
| $\lambda_v$ | 某引擎每年发现的漏洞数（示意） | 个/年 |
| $w$ | 漏洞从发现到修复的窗口 | 天 |
| $E$ | 期望"未修复漏洞暴露时间" | CVE·天/年 |

**假设与口径**：Firecracker 的 125 ms 启动与低于 5 MiB VMM 内存开销来自 NSDI 2020 论文的配置（[Firecracker](source:firecracker-nsdi20)，同行评议）；本单元手算中容器 50 ms、快照恢复 10 ms、任务时长与 CVE 速率均为**示意值**，用于展示公式与量级，不是任何产品的性能承诺。2026 年的引擎级测量是预印本（[AI Code Sandboxes](source:ai-code-sandboxes-2026)，2026），只引用其比较维度与结论方向，不引用未核实的引擎名称或分数；测量随版本与日期变化。托管沙箱文档（[E2B](source:e2b-docs)、[Daytona](source:daytona-docs)，2026-12-25 访问）描述的是产品能力，不是独立基准。

## 推导、原理与机制

### 容器：镜像、运行时与共享内核

OCI 容器把"可复现的文件系统"与"受限的进程"组合起来。镜像由多个只读层叠加，容器启动时在最上层加一个可写层；配置（config.json）描述入口命令、环境变量、挂载、用户、capability 与 seccomp 配置；运行时（runc）按配置创建 namespace、设置 cgroup、挂载 rootfs 并 `exec` 应用；daemon（dockerd、containerd 等）负责镜像管理、生命周期与 API。隔离效果来自几部分的叠加：mount namespace 提供独立 rootfs，pid/net/ipc/uts 提供独立视图，cgroup 限制资源，capability 丢弃与 seccomp/LSM 收缩权限与系统调用面。

这个结构有两个关键后果。第一，**共享内核**：容器内任何系统调用都由宿主内核处理，内核漏洞、错误配置（特权容器、宿主挂载、宿主 socket）或运行时漏洞都可能突破边界。第二，**daemon 是集中控制面**：daemon 通常以高权限运行，能创建和修改所有容器；它被攻破的影响远大于单个容器。工程上因此出现 rootless 容器、daemonless 运行时（如直接调用 runc/CRI-O）与把运行时权限拆分的做法，但共享内核这一根本属性不变。

容器的启动开销主要来自镜像层准备、rootfs 挂载、namespace/cgroup 创建与进程启动；它不需要启动 guest 内核，因此通常比完整虚拟机快。但镜像层多、存储慢、daemon 繁忙或 cgroup 配置复杂时，启动延迟也会显著上升；"容器一定快"同样需要按配置实测。

### microVM：Firecracker 的极简设备模型

Firecracker 是一个基于 KVM 的 VMM，通常每个 microVM 对应一个 Firecracker 进程；进程内创建 vCPU 线程、映射 guest 内存、模拟一小组设备，并通过 KVM 运行 guest 内核。论文的设计取舍是**极简**：只实现启动与基本 I/O 所需设备（virtio 网卡、块设备、vsock、串口等），用 Rust 编写以降低内存安全问题，并提供可选的 jailer 把 VMM 进一步限制在 chroot、namespace、cgroup 与 seccomp 中。因为设备面小、启动路径短，论文报告了约 125 ms 启动与低于 5 MiB 的 VMM 内存开销（具体依赖 guest 内核、rootfs、vCPU 数与硬件，见 NSDI 2020 配置）。

microVM 的隔离收益来自**独立 guest 内核**：应用的系统调用进入 guest 内核，而不是直接进入宿主内核；攻击者要逃逸，需要先突破 guest 内核，再利用 hypervisor/VMM/设备模型或 CPU 虚拟化漏洞。信任面从"整个宿主内核 + 所有设备驱动"缩小到"guest 内核 + VMM + 少量虚拟设备 + KVM"，但仍不是零：VMM、设备模型、KVM 与固件/引导链都可能有漏洞；如果关闭 jailer、暴露额外设备或配置不当，收益会下降。

### microVM 的成本来自哪里

microVM 的启动不是"启动一个进程"，而是"启动一个操作系统"。成本至少包括：

1. **guest 内核引导**：内核解压、初始化子系统、挂载 rootfs、启动 init 与任务入口；内核镜像大小、驱动、init 脚本都会影响时间。
2. **内存与页表**：guest 需要内核镜像、页表、init 与任务内存；VMM 需要元数据与设备队列。页表本身随 guest 内存增长：若 guest 有 256 MiB、使用 4 KiB 页，仅叶子页表项就有 $256\ \text{MiB} / 4\ \text{KiB} = 65{,}536$ 项，每项 8 B，共 $65{,}536 \times 8 = 524{,}288\ \text{B} = 512\ \text{KiB}$（这只是叶子层，未计上级页表与内核结构）；若改用 2 MiB 大页，叶子项降为 $256/2 = 128$ 项、约 1 KiB，但会带来内部碎片与按大页分配的约束。
3. **设备虚拟化**：virtio 队列、中断路由、vsock 连接等需要初始化；设备越多、配置越复杂，启动与攻击面越大。
4. **启动 CPU**：引导与初始化消耗 vCPU 时间；若每个实例启动占用 $v$ 个 vCPU、耗时 $t_b$，单次启动消耗 $v \cdot t_b$ 个 vCPU·秒，高并发启动会与任务争抢 CPU。

**启动开销占比与盈亏平衡。** 若任务执行时间为 $t_t$，启动时间为 $t_b$，忽略其他开销，启动占比为

$$
f = \frac{t_b}{t_b + t_t}.
$$

若要求 $f \le \varepsilon$，则

$$
t_b \le \varepsilon (t_b + t_t) \implies t_t \ge t_b\left(\frac{1}{\varepsilon} - 1\right).
$$

例如 $\varepsilon = 5\%$ 时，任务至少需要 $19\,t_b$ 才能把启动开销压到 5% 以内：对 $t_b = 0.125\ \text{s}$ 的 microVM，任务至少 2.375 s；对 $t_b = 0.05\ \text{s}$ 的容器，至少 0.95 s；对 $t_b = 0.01\ \text{s}$ 的快照恢复，至少 0.19 s。这说明 microVM 并非不适合短任务，而是**没有快照/预热池时，短任务的启动占比会迅速上升**；快照恢复与预热池（机制见 [执行状态快照](unit:agt.infra.runtime.snapshot-restore)）把 $t_b$ 压低，才能让短任务也享受 VM 级隔离。

**单槽吞吐。** 一个执行槽（串行处理任务）的吞吐为

$$
\text{throughput} = \frac{1}{t_b + t_t}\ \text{任务/s}.
$$

若平台有 $N$ 个并发槽，总吞吐约为 $N/(t_b+t_t)$，前提是 CPU、内存与外部依赖不成瓶颈。启动时间对吞吐的影响随 $t_t$ 缩短而放大：$t_t = 1\ \text{s}$ 时，125 ms 启动让单槽吞吐从理想 1 任务/s 降到约 0.889 任务/s（约 11% 损失）；$t_t = 5\ \text{s}$ 时只损失约 2.4%。

**启动 CPU 成本。** 每天启动 $B$ 次，每次占用 $v$ 个 vCPU、耗时 $t_b$，则每天启动消耗

$$
C_{\text{boot}} = B \cdot v \cdot t_b\ \text{vCPU·s}.
$$

若 $B = 100{,}000$、$v = 1$、$t_b = 0.125\ \text{s}$，则 $C_{\text{boot}} = 12{,}500\ \text{vCPU·s} = 3.47\ \text{vCPU·h}$，折合平均 0.145 个 vCPU；按示意单价 0.05 USD/vCPU·h 计约 0.174 USD/天。若启动占用 4 个 vCPU，则启动消耗变为 $50{,}000\ \text{vCPU·s} = 13.89\ \text{vCPU·h}$，成本约 0.69 USD/天。与任务计算相比：100,000 个 5 s、1 vCPU 的任务消耗 $500{,}000\ \text{vCPU·s} = 138.9\ \text{vCPU·h}$（约 6.94 USD/天）。按 1 vCPU 启动计，启动为任务计算的 2.5%（占总消耗 $512{,}500$ vCPU·s 的 2.44%）；按 4 vCPU 启动计，启动为任务计算的 10%（占总消耗 $550{,}000$ vCPU·s 的 9.1%）。若任务只有 0.2 s，任务计算为 $20{,}000\ \text{vCPU·s}$：1 vCPU 启动为任务计算的 62.5%（占总消耗的 38.5%），4 vCPU 启动则为任务计算的 250%，已经超过任务本身。这个账本说明：短任务场景要把启动开销与 vCPU 配额一起算，而不是只看内存。

**内存密度。** 若宿主内存 $M_h$、预留比例 $r$、每沙箱 guest 内存 $m_g$、VMM/运行时开销 $m_o$，按硬上限不超卖：

$$
N_{\max} = \left\lfloor \frac{M_h(1-r)}{m_g + m_o} \right\rfloor.
$$

Firecracker 的 $m_o$ 在论文配置下低于 5 MiB，但 $m_g$ 才是大头：当 $m_g = 256\ \text{MiB}$ 时，5 MiB 只占 1.9%，microVM 与容器的密度差异很小；当任务只需 32 MiB 时，5 MiB 与容器 1 MiB 的运行时开销差异会被放大，密度差距更明显。因此"microVM 内存开销大"要区分 VMM 开销与 guest 内存，不能把两者混为一谈。

**漏洞暴露窗口（示意模型）。** 若某引擎平均每年发现 $\lambda_v$ 个漏洞、每个漏洞平均 $w$ 天修复，则每年"未修复漏洞暴露时间"约为

$$
E = \lambda_v \cdot w\ \text{CVE·天/年}.
$$

按示意值 $\lambda_v = 0.5$ 个/年、$w = 30$ 天，$E = 15$ CVE·天/年；若补丁窗口缩短到 7 天，$E = 3.5$ CVE·天/年。随机时刻存在未修复漏洞的近似概率为 $\lambda_v \cdot (w/365)$：30 天窗口约 4.1%，7 天窗口约 1.0%。这个模型说明：**即使两个引擎的隔离架构相近，补丁节奏不同也会带来显著不同的暴露**；反之，架构稍弱但补丁及时的引擎，实际风险未必更高。该模型是示意，真实风险还取决于漏洞可利用性、配置、暴露面与攻击者能力。

### Kata Containers：容器接口下的轻量 VM

Kata Containers 的目标是"用容器接口获得 VM 隔离"。它实现 OCI Runtime 规范，平台仍使用镜像、卷、Pod 等容器概念；运行时在后台启动轻量 VM（通过 shim 与 guest agent 通信），容器进程运行在 guest 内。与普通容器相比，Kata 提供独立 guest 内核与 VM 边界；与直接使用 microVM 相比，它保留了容器镜像、网络、存储与编排生态的兼容性。

代价是组件更多：VMM、guest 内核与 rootfs、shim、guest agent 都要维护；启动路径比普通容器长，内存开销也高于纯容器。Kata 支持不同的 VMM 后端，具体选择会影响启动、设备与安全属性；平台应把 VMM 版本、guest 内核、默认设备与配置纳入基线，而不是把"Kata"当作一个固定安全等级。适用场景是需要容器生态兼容、又需要 VM 级隔离的多租户或合规环境；对极短任务，仍需快照/预热池来摊薄启动成本。

### 安全边界不是单一标签：2026 年引擎级测量

[AI Code Sandboxes](source:ai-code-sandboxes-2026)（2026，预印本）把 AI 代码沙箱的安全比较拆成引擎级属性：

- **攻击面**：宿主内核、VMM、设备模型、运行时与默认配置暴露了哪些接口；
- **信息泄露**：跨沙箱或跨租户的数据、侧信道与残留；
- **可叠加性（stackability）**：容器、用户态内核、microVM、网络代理等防御能否叠加，叠加后是否互相削弱；
- **CVE 历史**：引擎过去出现过的漏洞类型与数量；
- **补丁节奏**：漏洞从披露到修复的时间；
- **fuzzing**：对引擎入口的模糊测试覆盖与发现能力。

这个框架的工程含义是：**"我们用了 microVM"不是安全论证**。一个 microVM 引擎如果设备模型复杂、CVE 历史多、补丁慢，其残余风险可能高于一个架构较简单、补丁及时的容器 + 用户态内核组合；反之，容器若配合最小权限、只读根、seccomp 与网络隔离，在可信度较高的任务上也可能足够。论文是预印本，只覆盖五款产品与特定测量时间，不能把其排序当作长期结论；但六个维度本身是选型时应追问的清单。

另外，机密容器（[Shielded but Lightweight](source:shielded-containers-2026)，2026，预印本）把信任根进一步移到硬件（ARM CCA 的 Realm），试图在宿主操作系统不可信时仍保护租户内存与数据。它代表了"隔离边界继续外移"的方向，但性能、证明与密钥释放的运维复杂度仍是开放问题；对高敏感租户可以作为额外一层，而非默认替代。

### 伪代码：沙箱创建与选型流程

```text
输入: 任务 t (风险级别 risk, 预估时长 t_t, 内存 m_g, 是否需要完整 syscall/设备),
      候选引擎 E, 宿主容量 (M_h, r), 阈值 epsilon
输出: 实例或拒绝/排队原因
1 按 risk 选最小隔离: low -> 容器; high -> microVM/Kata; 能接受 syscall/设备兼容性限制 -> 评估 gVisor; 需完整 syscall/设备 -> microVM/Kata 或加固容器
2 估算启动占比 f = t_b/(t_b+t_t); 若 f > epsilon 且无预热池 -> 尝试快照恢复/预热池
3 检查容量: 若剩余内存 < m_g + m_o + reserve -> 排队或扩容
4 创建: 容器 -> runtime create + namespace/cgroup + rootfs;
        microVM -> VMM 配置 + jailer + guest kernel/rootfs;
        Kata -> OCI runtime + shim + 轻量 VM
5 挂载只读根 + 读写工作区; 设置 cgroup/seccomp/capability; 注入租户标识
6 运行; 超时/超限 -> 杀进程组或销毁 VM; 回收卷与临时层
7 记录: 引擎与版本, 镜像摘要, 配置哈希, 启动/执行时间, 失败原因
```

**复杂度**：容器创建主要与镜像层/挂载和 namespace 设置相关；microVM 创建与 guest 内核引导、内存分配、设备初始化相关，记为 $O(\text{guest boot} + m_g)$；快照恢复与快照体积/页数相关（见 [执行状态快照](unit:agt.infra.runtime.snapshot-restore)）。终止条件：任务完成、墙钟超时、资源超限、VMM/guest 崩溃与宿主驱逐。创建失败要区分"容量不足""镜像/签名校验失败""启动超时""guest 内核/设备不兼容"，否则无法定位是平台问题还是任务问题。

## 手算示例：启动开销、密度与启动 CPU 成本

以下 $t_b$ 取容器 0.05 s、microVM 0.125 s（NSDI'20 论文配置）、快照恢复 0.01 s（示意）；任务时长与单价均为示意。

### 示例一：启动开销占比与盈亏平衡

按 $f = t_b/(t_b+t_t)$：

| 任务时长 $t_t$ | 容器 50 ms | microVM 125 ms | 快照 10 ms |
| ---: | ---: | ---: | ---: |
| 5 s | 0.99% | 2.44% | 0.20% |
| 1 s | 4.76% | 11.11% | 0.99% |
| 0.2 s | 20.00% | 38.46% | 4.76% |
| 300 s | 0.017% | 0.042% | 0.003% |

若要求启动开销不超过 5%，由 $t_t \ge 19 t_b$ 得：microVM 至少 2.375 s，容器至少 0.95 s，快照至少 0.19 s。可以看到：对 5 分钟的长任务，三者差异可以忽略；对 0.2 秒的短任务，未优化的 microVM 有 38.5% 的时间花在启动上，必须依靠快照/预热池才能把占比压到可接受范围。单槽吞吐同样反映这一点：$t_t = 1\ \text{s}$ 时，容器 0.952 任务/s、microVM 0.889 任务/s、快照 0.990 任务/s；$t_t = 5\ \text{s}$ 时分别为 0.198、0.195、0.200 任务/s，差距缩小到 1.5% 左右。

### 示例二：启动 CPU 成本

每天 100,000 次启动，microVM 每次 1 vCPU、0.125 s：$100{,}000 \times 1 \times 0.125 = 12{,}500\ \text{vCPU·s} = 12{,}500/3600 \approx 3.47\ \text{vCPU·h}$，平均占用 $12{,}500/86{,}400 \approx 0.145$ 个 vCPU。按 0.05 USD/vCPU·h 计，约 $3.47 \times 0.05 = 0.174\ \text{USD/天}$。

若启动配置为 4 vCPU，则每次 $4 \times 0.125 = 0.5\ \text{vCPU·s}$，每天 $50{,}000\ \text{vCPU·s} = 13.89\ \text{vCPU·h}$，成本约 0.69 USD/天。对照任务计算：100,000 个 5 s、1 vCPU 的任务消耗 $100{,}000 \times 5 = 500{,}000\ \text{vCPU·s} = 138.9\ \text{vCPU·h}$，按同单价约 6.94 USD/天；4 vCPU 启动相当于任务计算的 10%（占总消耗 $550{,}000\ \text{vCPU·s}$ 的 9.1%），而 1 vCPU 启动相当于任务计算的 2.5%（占总消耗的 2.44%）。若任务平均只有 0.2 s，任务计算只有 $20{,}000\ \text{vCPU·s} = 5.56\ \text{vCPU·h}$：1 vCPU 启动为任务计算的 62.5%（占总消耗的 38.5%），4 vCPU 启动则达到任务计算的 250%，超过任务本身；此时要么减少启动 CPU、要么用快照/预热池摊薄，要么接受更轻的隔离。注意这里只算了 vCPU 时间，未算内存占用、镜像拉取与存储 IO。

### 示例三：内存密度与页表

宿主 64 GiB，预留 8 GiB，可用 $57{,}344\ \text{MiB}$。

- 任务需要 256 MiB guest 内存：microVM 每实例 $256 + 5 = 261\ \text{MiB}$，$N = \lfloor 57{,}344/261 \rfloor = 219$；容器每实例 $256 + 1 = 257\ \text{MiB}$，$N = \lfloor 57{,}344/257 \rfloor = 223$。相差 4 个实例（约 1.8%），因为 guest 内存是大头。
- 任务只需 32 MiB：microVM 每实例 $32 + 5 = 37\ \text{MiB}$，$N = \lfloor 57{,}344/37 \rfloor = 1{,}549$；容器 $32 + 1 = 33\ \text{MiB}$，$N = \lfloor 57{,}344/33 \rfloor = 1{,}737$。容器多容纳 188 个（约 12.1%），此时 VMM 的 5 MiB 开销被放大。

页表：256 MiB guest 使用 4 KiB 页时，叶子页表项 $256\ \text{MiB}/4\ \text{KiB} = 65{,}536$ 项，每项 8 B，共 512 KiB；使用 2 MiB 大页时，$256/2 = 128$ 项、约 1 KiB。这只是叶子层，实际还有上级页表、内核结构与 VMM 元数据；但它说明页大小会改变内存元数据与缺页行为，也与后续快照的 UFFD 懒加载（页数决定缺页次数）相关。

### 示例四：CVE 暴露窗口（示意模型）

按 $E = \lambda_v \cdot w$：若引擎平均每年发现 0.5 个可影响隔离的漏洞，平均 30 天修复，则每年暴露约 $0.5 \times 30 = 15$ CVE·天；随机时刻存在未修复漏洞的概率近似 $\lambda_v \cdot w/365 = 15/365 \approx 4.1\%$。若补丁窗口缩短到 7 天，$E = 0.5 \times 7 = 3.5$ CVE·天，概率约 1.0%。这个模型不是对某引擎的实测，而是说明为什么 2026 年研究把 CVE 历史与补丁节奏列为与隔离标签并列的维度：**同样的架构，补丁慢 4 倍，暴露窗口也大约放大 4 倍**；而如果某引擎漏洞更多（$\lambda_v$ 更大），即使补丁快，暴露也可能更高。

## 对比、变体与权衡

表 1 比较四类执行环境的隔离边界、开销与适用条件；启动/内存数字依赖配置，表中为定性对照。

| 形态 | 内核与隔离边界 | 启动/密度 | 兼容性 | 主要攻击面 | 适用条件 |
| --- | --- | --- | --- | --- | --- |
| Docker/OCI 容器 | 共享宿主内核；namespace+cgroup+seccomp+cap | 快、密度高 | 高（直接跑 Linux 进程） | 宿主内核、daemon、错误挂载/特权配置 | 可信度较高、需快速启动与生态兼容 |
| Firecracker microVM | 独立 guest 内核；KVM + 极简 VMM | 论文配置约 125 ms 启动、VMM <5 MiB；密度中高 | 需 guest 内核/rootfs；设备受限 | VMM/设备模型、KVM、guest 内核、jailer 配置 | 多租户、短生命周期、需强隔离 |
| Kata Containers | 独立 guest 内核；OCI 接口 + 轻量 VM | 比容器慢、比传统 VM 轻；密度中 | 容器镜像/工具链兼容性好；组件更多 | VMM、guest 内核、shim/agent、配置 | 需容器生态 + VM 隔离的合规/多租户 |
| 用户态内核（gVisor） | 共享宿主内核；应用 syscall 经 Sentry 用户态实现 | 启动轻于完整 VM、重于容器；内存有 Sentry 开销 | 受 syscall/设备兼容性限制 | Sentry/Gofer/平台层、宿主内核调用 | 需额外隔离层、可接受兼容性测试 |

表 2 给出按任务特征的选型判据。

| 任务特征 | 优先选择 | 理由 | 主要代价/检查项 |
| --- | --- | --- | --- |
| 极短任务（<1 s）、低风险 | 容器或快照恢复的 microVM | 启动占比低、密度高 | 若用 microVM 必须配快照/预热池；检查镜像与配置 |
| 短任务、高风险多租户 | microVM + 快照/预热池，或 Kata | 独立内核 + 快速恢复 | 快照克隆唯一性、内存放大、CVE/补丁节奏 |
| 长任务（分钟到小时） | microVM/Kata 或加固容器 | 启动开销可摊薄，按风险选边界 | 超时/配额、快照/检查点、网络与凭据 |
| 需要完整 syscall/设备（如嵌套虚拟化、特殊驱动） | microVM/Kata；慎用 gVisor | 真实 guest 内核兼容性更好 | 设备模型攻击面、VMM 配置、guest 内核维护 |
| 需要容器生态与 VM 隔离并存 | Kata | OCI 兼容 + VM 边界 | 组件运维、启动开销、VMM 版本 |
| 托管沙箱服务 | 评估平台引擎、默认配置与配额 | 省运维、快速接入 | 文档日期/版本、数据驻留、出网、快照与密钥管理 |

表 3 把 2026 年引擎级测量的六个维度转成可追问的检查项。

| 维度 | 要问的问题 | 证据来源/口径 | 常见误用 |
| --- | --- | --- | --- |
| 攻击面 | 宿主内核、VMM、设备、运行时暴露哪些接口？默认配置是否收紧？ | 引擎文档、架构白皮书、配置审计 | 只看"是否 microVM" |
| 信息泄露 | 跨沙箱/租户是否有数据、侧信道或残留？ | 论文测量、隔离测试、快照/缓存审计 | 把"隔离"等同于"无泄漏" |
| 可叠加性 | 容器 + 用户态内核 + 网络代理能否叠加？叠加后是否互相削弱？ | 论文实验、自建对抗测试 | 以为层数越多越安全 |
| CVE 历史 | 过去漏洞的类型、严重度与影响面？ | 公开 CVE、厂商公告、论文统计 | 只看当前版本、忽略历史模式 |
| 补丁节奏 | 从披露到修复/发布的时间？旧版本支持多久？ | 厂商公告、版本发布记录 | 把"有补丁"当"补丁及时" |
| fuzzing | 引擎入口是否有持续模糊测试？发现过什么？ | 项目公开报告、论文 | 把 fuzzing 当安全证明 |

## 误区、反例与失效条件

1. **误区：容器一定比 microVM 快、便宜。** 反例：microVM 配快照/预热池时恢复可到毫秒级；长任务中 125 ms 启动占比低于 0.1%；而容器在 daemon 繁忙、镜像层多或存储慢时启动可能远超预期。反过来，microVM 在短任务、无预热池时启动占比可达 38%，成本明显更高。结论取决于任务时长、镜像/快照与平台实现，不能一概而论。
2. **误区：microVM 一定更安全。** 反例：microVM 仍有 VMM、设备模型、KVM 与 guest 内核攻击面；关闭 jailer、暴露额外设备、使用未补丁的 guest 内核都会削弱边界。2026 年预印本显示同标签引擎在 CVE 历史、补丁节奏与 fuzzing 上差异明显。安全是"架构 + 配置 + 维护"的乘积，不是单一标签。
3. **误区：Firecracker 的 125 ms 与 <5 MiB 是通用常数。** 反例：这两个数字来自 NSDI 2020 论文的特定 guest 内核、rootfs、vCPU 与硬件配置；换内核、加驱动、增加 vCPU、启用更多设备或冷启动大镜像都会改变结果。且 <5 MiB 是 VMM 自身开销，不含 guest 内核、页表、rootfs 与任务内存；把 5 MiB 当作"每个 microVM 只占 5 MiB"会严重低估内存需求。引用时应写明来源、年份与配置。
4. **误区：Kata 只是"更慢的容器"，没有价值。** 反例：Kata 提供独立 guest 内核，同时保留 OCI 镜像、卷与编排生态；对需要容器接口又要求 VM 隔离的多租户/合规场景，它减少了改造成本。代价是 VMM、guest 内核、shim 与 agent 的额外运维；如果平台不需要 VM 边界，Kata 的复杂度可能不划算。
5. **误区：只看隔离标签就能选型。** 反例：两款 microVM 引擎的补丁窗口分别为 7 天与 30 天，按示意模型暴露窗口相差约 4 倍；两款容器的默认配置可能一个开启特权、一个收紧 capability。应结合攻击面、泄漏、可叠加性、CVE 历史、补丁节奏与 fuzzing，并在自己的任务集上测启动 P95、内存密度与兼容性。
6. **误区：容器共享内核就等于没有隔离。** 反例：正确配置的容器仍通过 namespace、cgroup、seccomp、capability 丢弃与 LSM 限制进程可见性、资源与系统调用；对可信度较高的任务，这可能是成本有效的边界。问题在于不能把它当作 VM 级边界，也不能在配置错误（特权、宿主挂载、宿主 socket）时仍假设安全。
7. **误区：microVM 启动慢，所以不适合 Agent 短任务。** 反例：快照恢复与预热池可以把启动压到毫秒级；真正的约束是快照安全（内存密钥、随机数、网络标识）、CoW 内存放大与跨节点兼容性（见 [执行状态快照](unit:agt.infra.runtime.snapshot-restore)）。没有这些机制时，短任务确实不适合裸启动 microVM。
8. **误区：managed sandbox 平台等于"开箱即安全"。** 反例：托管平台简化了运维，但默认网络策略、模板来源、快照复用、密钥注入与配额仍由平台配置决定；文档（[E2B](source:e2b-docs)、[Daytona](source:daytona-docs)）描述的是能力与选项，不是对每个租户的保证。接入前应核对隔离引擎、版本、数据驻留、出网与审计能力。
9. **误区：设备模型越丰富越好。** 反例：更多设备意味着更大 VMM 代码面与配置空间；Firecracker 的收益正来自只实现必要设备。若任务不需要 GPU、USB 或特殊外设，启用它们只会增加启动时间与逃逸面；需要时应评估是否改用带设备直通/隔离的专用方案。

## 研究前沿与开放问题

**引擎级安全测量（预印本）。** [AI Code Sandboxes](source:ai-code-sandboxes-2026)（arXiv 2026-06-07，预印本）比较五款 AI 代码沙箱的引擎级属性：攻击面、信息泄露、可堆叠性、CVE 历史、补丁节奏与 fuzzing。它把"隔离架构"与"维护实践"放在同一张表里，是当前选型最有用的框架之一；局限是预印本、产品与版本有限、测量时间敏感。开放问题：如何把 CVE 历史与补丁节奏变成可比较、可复现的指标？如何测量可叠加性的真实增益（例如容器 + 用户态内核 + 网络代理是否真的比单层更强）？如何为短生命周期沙箱建立统一的逃逸与横向移动基准？

**机密容器与硬件信任根（预印本）。** [Shielded but Lightweight](source:shielded-containers-2026)（arXiv 2026-05-25，预印本）在 ARM CCA 上构建轻量机密容器运行时 Fasco，区分 Container Realm 与 System Realm，把信任根移到硬件。它回应的是"宿主操作系统也不可信"的场景；代价是性能、远程证明、密钥释放与镜像/工具链改造。开放问题：机密容器的启动/运行开销能否被 Agent 短任务接受？证明与密钥管理如何与现有编排、快照、调试流程整合？GPU/加速器的机密计算如何与沙箱组合？

**快照与预热池的生产化（官方文档）。** Firecracker 的快照/恢复文档（[Firecracker Snapshotting](source:firecracker-snapshot-docs)，2026-12-25 访问）与托管平台的快照/预热池能力（[Daytona](source:daytona-docs)，2026-12-25 访问）表明"microVM + 快照"正在成为短任务强隔离的主流组合；但快照克隆的隔离、CoW 内存放大与失效清理缺少标准测试，机制与安全边界见 [执行状态快照](unit:agt.infra.runtime.snapshot-restore)。开放问题：如何度量快照恢复的 P95/P99 延迟与跨租户泄露风险？如何为快照建立兼容性元数据（CPU 特性、内核、VMM 版本）并在异构集群调度？

**总体开放问题。** 在同一任务集与预算下，容器、microVM、Kata 与用户态内核的隔离强度、P95 启动延迟与单任务成本如何可复现比较？Firecracker 的 125 ms/<5 MiB 是 2020 年论文配置，2026 年的引擎与硬件已变化，但公开的、带配置的独立测量仍然有限。另一个开放问题是"按风险动态选型"：平台能否根据任务内容、数据敏感度与历史行为自动选择隔离等级，并在运行时升级/降级？这需要把隔离等级、镜像来源、网络策略与成本模型统一到一个可审计的决策框架中。

## 自测与面试追问

以下 5 题用于自测，不是企业真题。

**1. 概念：Docker/OCI 容器与 microVM 的隔离边界分别在哪里？Kata 如何组合两者？**
要点：容器共享宿主内核，通过 namespace/cgroup/seccomp/capability/rootfs 提供进程级隔离；microVM 通过 KVM 启动独立 guest 内核，VMM 与极简设备模型提供 VM 级边界。Kata 实现 OCI Runtime，在轻量 VM 内运行容器进程，对外保留容器镜像/卷/编排接口，对内获得 guest 内核边界；代价是 VMM、guest 内核、shim 与 agent 的额外组件。

**2. 计算：microVM 启动 125 ms、任务 5 s，启动开销占比是多少？若要求启动开销不超过 5%，任务至少多长？100,000 次启动、每次 1 vCPU，按 0.05 USD/vCPU·h 的启动 CPU 成本是多少？**
要点：$f = 0.125/(0.125+5) = 2.44\%$；$t_t \ge 19 \times 0.125 = 2.375\ \text{s}$；启动 CPU $= 100{,}000 \times 0.125 = 12{,}500\ \text{vCPU·s} = 3.47\ \text{vCPU·h}$，成本约 0.174 USD。

**3. 计算：宿主 64 GiB、预留 8 GiB，每 microVM 256 MiB guest + 5 MiB VMM，最多几个？若任务只需 32 MiB，与容器（1 MiB 运行时）相比密度差多少？**
要点：可用 57,344 MiB；256 MiB 时 microVM 每实例 261 MiB，$N=219$；容器 257 MiB，$N=223$，差 4 个（1.8%）。32 MiB 时 microVM 37 MiB，$N=1{,}549$；容器 33 MiB，$N=1{,}737$，容器多 188 个（约 12.1%）。说明 VMM 固定开销在 guest 内存小时占比更高。

**4. 诊断：有人说"我们用了 microVM，所以安全"。你会追问哪些问题？**
要点：哪款 VMM/版本、是否启用 jailer、设备模型暴露了什么、guest 内核与 rootfs 来源与补丁、默认配置（网络、挂载、特权）、历史 CVE 与补丁窗口、是否有 fuzzing、是否支持快照及快照如何隔离、是否做了对抗测试。引用 2026 年引擎级测量的六个维度，并指出单一标签不足以判断风险。

**5. 设计：一个平台同时有 0.5 s 的代码片段任务和 10 分钟的数据处理任务，如何选容器/microVM/Kata/gVisor？**
要点：0.5 s 任务若低风险可用容器；若高风险需 microVM + 快照/预热池，否则 125 ms 启动占比 20% 且密度受限；10 分钟任务启动占比可忽略，可按风险选 microVM/Kata 或加固容器，需完整 syscall/设备的选 microVM/Kata，能接受兼容性限制的考虑 gVisor；统一记录引擎版本、配置、启动 P95、内存与成本，并按任务风险做准入控制。

## 参考资料

- [Firecracker](source:firecracker-nsdi20)：同行评议（NSDI 2020）；microVM 隔离、极简设备模型、约 125 ms 启动与低于 5 MiB VMM 内存开销的一手数据（特定配置）。
- [AI Code Sandboxes](source:ai-code-sandboxes-2026)：预印本（arXiv 2026-06-07）；五款 AI 代码沙箱的引擎级安全比较：攻击面、泄漏、可叠加性、CVE 历史、补丁节奏、fuzzing。
- [Kata Containers](source:kata-containers)：项目文档（2026 年访问）；容器接口 + 轻量虚拟机的组合方案与组件。
- [Firecracker Documentation](source:firecracker-docs)：官方文档（2026 年访问）；VMM、设备模型与快照/恢复能力。
- [E2B Documentation](source:e2b-docs)：官方文档（2026-12-25 访问）；云端 Agent 代码沙箱、模板、存储、网络、密钥与配额。
- [Daytona Documentation](source:daytona-docs)：官方文档（2026-12-25 访问）；沙箱隔离、快照、预热池与持久化能力。
- [Shielded but Lightweight](source:shielded-containers-2026)：预印本（arXiv 2026-05-25）；基于 ARM CCA 的轻量机密容器运行时。

## 覆盖检查与边界

本单元覆盖简报的全部要点：① Docker/OCI 容器复用宿主内核，通过镜像、运行时、daemon 与 namespace 组合提供进程级隔离，并指出共享内核与 daemon 攻击面；② Firecracker 基于 KVM 的极简设备模型、每 microVM 一个 VMM 与 jailer，服务短生命周期多租户，125 ms/<5 MiB 标注为 NSDI'20 论文配置；③ microVM 提供独立内核与更小信任面，但 guest 内核启动、页表、设备虚拟化与内存带来成本，并给出启动占比、吞吐、启动 CPU 与内存密度推导；④ Kata Containers 在 OCI 接口下运行轻量 VM，兼顾兼容性与隔离强度，同时说明其组件与运维代价；⑤ 2026 年五款 AI 代码沙箱的引擎级安全测量（攻击面、信息泄露、可叠加性、CVE 历史、补丁节奏、fuzzing）表明单一隔离指标不足以选型，并补充机密容器与托管沙箱的边界。另含启动/密度/CVE 暴露的手算、四张对照表、创建与选型伪代码与误区清单。

边界：namespace、cgroup、seccomp 与 capability 的语义归 [隔离原语](unit:agt.infra.runtime.isolation-primitives)；gVisor 的 Sentry、systrap/KVM 平台（ptrace 已不再支持）与兼容性归 [用户态内核](unit:agt.infra.runtime.userspace-kernel)；非 root、只读根、禁止宿主 socket 与超时强杀归 [运行时加固](unit:agt.infra.runtime.hardening)；执行状态快照、恢复、UFFD 与 fork 归 [执行状态快照](unit:agt.infra.runtime.snapshot-restore)。预热池与弹性伸缩策略归 [弹性扩缩容与冷启动控制](unit:agt.infra.scaling.autoscaling)；镜像、依赖与 SBOM/SLSA 供应链归 [供应链、密钥与网络隔离](topic:agt.infra.security)；harness 侧策略与审批归 [沙箱与安全边界](unit:agt.harness.permissions.sandbox-boundary)。本单元不重复这些主题的实现与指标推导。

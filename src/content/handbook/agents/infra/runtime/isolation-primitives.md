---
uid: agt.infra.runtime.isolation-primitives
kind: unit
title: 隔离原语：namespace、cgroup 与 seccomp
description: 从共享宿主机执行不可信 Agent 代码的风险出发，拆解八类 Linux namespace、cgroup v2 资源账本与 seccomp-bpf 过滤，推导内存 OOM 判据并说明 namespace 为何不是安全边界。
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

设想一台 64 GiB 内存的构建机同时运行 100 个租户的代码解释器。任务 A 执行 `cat /etc/shadow`，任务 B 在循环里 `fork()`，任务 C 一次申请 32 GiB 匿名内存，任务 D 监听 8080 端口并与另一个租户的服务撞车。如果这些任务都跑在同一个普通进程树里，A 能读到宿主文件，B 能把进程表塞满，C 会让整机 OOM，D 会占用共享网络端口；更糟的是，一个任务的崩溃或阻塞会连带影响其他租户。Agent 平台要执行模型生成的、不可信的代码，必须回答：**每个任务能看到什么、能用多少资源、能发起哪些系统调用？** 这正是 Linux 隔离原语的职责。

namespace 限制可见性，cgroup 限制资源，seccomp-bpf 限制系统调用，三者叠加构成 Docker/OCI 容器以及大多数 Agent 沙箱的底层；microVM、用户态内核等后续方案，也都是在这套原语之上或之外重新划定信任边界。因此，评估任何沙箱的逃逸面，都要从这三类原语开始。NIST SP 800-190（[NIST 容器安全指南](source:nist-container-guide)，2017，技术报告）把容器威胁按镜像、编排、运行时与宿主列出，提醒我们"容器"本身不是安全证明；2026 年的引擎级测量（[AI Code Sandboxes](source:ai-code-sandboxes-2026)，2026，预印本）进一步说明，原语的组合方式与运行时维护节奏共同决定实际风险。

学完本单元，你应能：

1. 说出 mount、pid、net、user、uts、ipc、cgroup、time 八类 namespace 各自隔离的资源视图，并解释容器为何还需要重新挂载 `/proc`、为什么 PID 1 有特殊信号语义。
2. 解释 cgroup v2 统一层级与 `cpu.max`、`memory.max`、`memory.high`、`pids.max`、`io.max` 的语义，推导"不可回收工作集超过上限才会 OOM"的判据。
3. 解释 seccomp-bpf 能检查系统调用号与标量参数、不能解引用指针的限制，说明默认拒绝白名单的收益与维护成本。
4. 说明 namespace 为什么不是安全边界，并列出 capability 丢弃、`no_new_privs`、只读根文件系统、LSM 等叠加控制各自防什么。
5. 独立复算 cgroup CPU 配额、内存 OOM 条件、宿主可容纳沙箱数、UID 映射范围与系统调用过滤覆盖率。

## 先修与直觉

先修是 [操作系统、内存与并发](topic:fnd.eng.os)：进程与地址空间、系统调用入口、虚拟内存与页缓存、用户/权限模型；以及 [沙箱与安全边界](unit:agt.harness.permissions.sandbox-boundary)，它区分"harness 策略允许做什么"与"infra 沙箱即使越权能碰到什么"。本单元属于 [Agent Infra](branch:agt.infra) 方向，也是 [容器与 microVM](unit:agt.infra.runtime.container-vs-vm)、[用户态内核](unit:agt.infra.runtime.userspace-kernel)、[运行时加固](unit:agt.infra.runtime.hardening) 与 [执行状态快照](unit:agt.infra.runtime.snapshot-restore) 的共同底座。

直觉上，把一台机器想成一栋公寓楼。**namespace 是给每个任务发一套门牌与房间号**：它看到自己的房间（mount）、自己的楼层编号（pid）、自己的信箱与管道（net、ipc）、自己的住户名（uts）；**cgroup 是水电表与闸门**：限定能用多少电（CPU）、多少水（内存）、能同时开多少水龙头（进程数）、写盘多快（IO）；**seccomp 是门禁清单**：只允许按清单上的按钮（系统调用），其余直接拒绝或终止；**capability 丢弃、`no_new_privs` 与只读根文件系统**则是收回备用钥匙。三类控制回答三个不同问题，不能互相替代。

这个直觉有三条边界。第一，namespace 只改变"看见什么"，系统调用仍进入同一个宿主内核；内核漏洞或错误配置会让视图隔离失效。第二，cgroup 限制的是资源用量，不限制权限：一个进程即使只有 0.1 核 CPU，也能读取它有权读取的任何文件。第三，seccomp 只看系统调用号与标量参数，不能检查路径字符串或指针指向的数据；"允许 `openat`"不等于"只允许打开工作区文件"，路径级限制需要 LSM、Landlock 或文件系统层控制。正因如此，隔离原语必须与后续单元的镜像来源、运行时配置、网络策略与权限模型组合使用。

## 定义、符号与假设

**定义（namespace）**：Linux 内核把若干全局资源抽象为命名空间实例，进程通过 `clone(2)`、`unshare(2)` 或 `setns(2)` 加入。`namespaces(7)` 列出八类：mount、pid、net、user、uts、ipc、cgroup 与 time。namespace 隔离的是"资源视图"，不是内核本身。

**定义（cgroup v2）**：控制组（control group）把进程组织成层级树，并通过控制器对资源进行限制、统计与隔离。v2 只有一个统一层级；控制器在 `cgroup.controllers` 中列出，在父组 `cgroup.subtree_control` 中启用后下放到子组。常用接口包括 `cpu.max`、`cpu.weight`、`memory.max`、`memory.high`、`memory.current`、`memory.events`、`pids.max`、`io.max` 与 `cpuset.cpus`。

**定义（seccomp-bpf）**：进程通过 `seccomp(2)` 安装一段经典 BPF（cBPF）程序。内核在系统调用入口执行它，读取 `seccomp_data`（架构、系统调用号、指令指针、六个参数）并返回动作：允许（`ALLOW`）、返回错误（`ERRNO`）、终止进程（`KILL_PROCESS`）、终止线程（`KILL_THREAD`）、陷入（`TRAP`）、记录（`LOG`）、用户态通知（`USER_NOTIF`）或跟踪（`TRACE`）。过滤器随 `fork`/`exec` 继承，可用 `SECCOMP_FILTER_FLAG_TSYNC` 同步到整个线程组。

**定义（capability 与 no_new_privs）**：capability 把传统 root 特权拆成细粒度能力，例如 `CAP_NET_BIND_SERVICE` 允许绑定低端口，`CAP_SYS_ADMIN` 覆盖挂载、命名空间管理等大量操作。进程的 effective/permitted/inheritable/ambient 与 bounding 集合共同决定可行使的特权。`no_new_privs`（`PR_SET_NO_NEW_PRIVS`）禁止 `execve` 通过 setuid 程序或文件 capability 获得新权限；未授权的普通进程要安装 seccomp 过滤器，通常必须先设置它。

| 符号 | 含义 | 单位/约定 |
| --- | --- | --- |
| $q$ | `cpu.max` 的配额 | µs/周期 |
| $P$ | `cpu.max` 的周期 | µs，默认 100000 |
| $n$ | 同一 cgroup 内可运行线程数 | 个 |
| $M$ | `memory.max` 上限 | MiB |
| $W$ | 不可回收工作集（匿名页 + 内核内存） | MiB |
| $F$ | 可回收页缓存 | MiB |
| $M_h$ | 宿主物理内存 | MiB |
| $r$ | 宿主预留比例 | 无量纲 |
| $m_s$ | 每沙箱 `memory.max` | MiB |
| $m_o$ | 每沙箱运行时开销 | MiB |
| $N$ | 系统调用号总数 | 个 |
| $A$ | 白名单允许的系统调用号数 | 个 |
| $R$ | 按调用号计的过滤覆盖率 | 比例 |

**假设与口径**：机制以 cgroup v2 与 Linux 5.x/6.x 为主线；time namespace 需要较新内核，seccomp 各动作与可用标志随内核版本变化，部署前应核对 `uname` 与 man-pages。手算中的 64 GiB、512 MiB、64 MiB、350 个系统调用号与 60 个白名单都是**示意配置**，不是某内核的精确统计或某云厂商报价。OOM 模型假设匿名页与内核内存不可回收、页缓存可回收、无碎片与内核预留，真实内核还会考虑 swap、内存水位、NUMA 与 memcg 开销；结论用于理解方向与量级，不能替代实测。man-pages 引用的是 2026 年访问的官方文档；2026 年沙箱安全研究是预印本，具体引擎与版本会随时间变化。

## 推导、原理与机制

### 八类 namespace 如何切分视图

八类 namespace 的隔离对象不同，容器运行时通常按需组合其中的 mount、pid、net、ipc、uts、user 与 cgroup；time 主要服务于时钟与快照恢复。

| namespace | 隔离的资源视图 | 进入后的典型变化 | 常见注意点 |
| --- | --- | --- | --- |
| mount | 挂载点与文件系统树 | 看到自己的根文件系统与挂载表 | 需重新挂载 `/proc`、`/sys`；共享挂载传播可把挂载泄漏回宿主，应使用私有传播 |
| pid | PID 编号空间与进程树 | 容器内第一个进程为 PID 1，看不到宿主进程 | `/proc` 若仍挂宿主视图会泄漏宿主进程信息；PID 1 未装信号处理器时忽略 `SIGTERM` |
| net | 网络接口、路由、防火墙、端口 | 新 namespace 只有 down 的 `lo`，需 veth/bridge 接入 | 使用宿主网络模式会共享 net namespace，隔离消失 |
| user | uid/gid 映射与 capability 作用域 | 容器内 uid 0 可映射为宿主普通 uid | 映射范围、`setgroups` 与 capability 集合需谨慎；用户命名空间本身扩大内核攻击面 |
| uts | hostname 与 domainname | `sethostname` 只影响本命名空间 | 对安全影响小，主要影响标识与日志 |
| ipc | System V IPC 与 POSIX 消息队列 | 独立的共享内存、信号量、消息队列 | 避免跨容器 IPC 干扰与信息残留 |
| cgroup | `/proc/self/cgroup` 与 cgroup 根视图 | 看到自己的 cgroup 路径 | 只改变视图，不改变资源归属；限制仍由控制器负责 |
| time | `CLOCK_MONOTONIC`、`CLOCK_BOOTTIME` 的偏移 | 每个沙箱可拥有自己的单调时钟起点 | `CLOCK_REALTIME` 不被隔离；为检查点/恢复提供时钟语义，需评估兼容性 |

容器"像一台小机器"的错觉来自组合：独立 rootfs（mount）、独立进程树（pid）、独立网络（net）、独立主机名（uts）与独立 IPC。但所有系统调用仍由同一个宿主内核处理，`/proc`、`/sys`、设备节点与内核子系统并未因此变成独立内核。另一点是权限：创建 namespace 需要相应 capability；user namespace 允许普通用户在内部获得 capability，从而再创建其他 namespace，这既是 rootless 容器的基础，也扩大了可被攻击的内核接口面。mount namespace 的共享传播（shared propagation）是常见配置错误：若宿主把挂载标记为 shared，容器内的挂载可能传播回宿主；运行时必须把容器挂载设为 private 或 slave。

### cgroup v2 的统一层级与资源账本

cgroup v2 只有一个层级树。根组的 `cgroup.controllers` 列出内核可用控制器（如 `cpu`、`memory`、`pids`、`io`、`cpuset`）；父组把控制器写入 `cgroup.subtree_control` 后，子组才拥有对应接口。一个非根 cgroup 若自身有进程，就不能再把控制器下放给子组（"no internal processes" 规则），这条规则迫使平台把资源边界建在明确的层级节点上，也简化了记账与委托。

控制器语义如下：

- **cpu**：`cpu.max` 的格式是"配额 周期"（单位为 µs），默认 `max 100000`；配额为 `max` 表示不限。组在每个周期内最多消耗 $q$ µs CPU 时间，折合 $q/P$ 个核。`cpu.weight` 是竞争时的相对份额，不是硬上限；`cpu.stat` 记录 `nr_periods`、`nr_throttled`、`throttled_usec` 等节流统计。
- **memory**：`memory.max` 是硬上限，`memory.high` 是节流阈值；`memory.current` 计入匿名页、文件页缓存与内核内存；`memory.events` 记录 `high`、`max`、`oom`、`oom_kill` 次数；`memory.oom.group` 可让 OOM 杀死整个 cgroup。页缓存可被回收，匿名页与部分内核内存不可回收，这决定了 OOM 的触发条件。
- **pids**：`pids.max` 限制 cgroup 内任务（进程与线程）数量；触顶后 `fork`/`clone` 返回 `EAGAIN`，用于阻止 fork 炸弹。
- **io**：`io.max` 按块设备设置带宽与 IOPS 上限（`rbps`、`wbps`、`riops`、`wiops`）；`io.stat` 提供统计。
- **cpuset**：`cpuset.cpus` 与 `cpuset.mems` 限定可用 CPU 与 NUMA 节点，适合隔离延迟敏感或大内存任务。

**内存 OOM 判据的推导。** 设 `memory.max` 为 $M$，当前匿名页与不可回收内核内存为 $W$，可回收页缓存为 $F$，则当前记账 $C = W + F$。当 $C > M$ 时，内核需要回收至少 $E = C - M$；可回收量至多为 $F$，实际回收量 $R = \min(F, E)$，回收后的记账为 $C' = W + F - R$。分情况：

$$
C' = \begin{cases}
W + F, & W + F \le M, \\
M, & W \le M < W + F, \\
W, & W > M.
\end{cases}
$$

第一种情况无需回收；第二种情况 $E \le F$，页缓存足以补足缺口，回收后恰好降到 $M$，不会 OOM；第三种情况 $E > F$，页缓存全回收后仍有 $C' = W > M$，内核只能触发 OOM 终止进程（或在配置允许时回收其他 cgroup 的内存）。因此有

$$
\text{OOM} \iff W > M.
$$

这个判据有两个重要推论。其一，文件读写会让页缓存增长，但只要 $W \le M$，增长到上限时会先回收页缓存，不必然 OOM；若把大量数据读入匿名内存（例如加载大数组、缓存或 JIT 代码），$W$ 上升，才会触发 OOM。其二，`memory.high` 只是让内核更早节流与回收，不能保证 $W$ 不超过 `memory.max`；只设 `memory.high` 而不设 `memory.max` 时，匿名内存仍可无限增长。工程上还应留出内核内存、页表与运行时自身的余量，否则 $W$ 逼近 $M$ 时任何突发都会 OOM。

**CPU 配额与线程份额。** 若组配额 $q$、周期 $P$，组内长期总 CPU 带宽为 $q/P$ 核；当有 $n$ 个持续可运行线程时，在完全公平调度下每个线程长期获得

$$
c_{\text{thread}} = \frac{q}{P \cdot n}\ \text{核}.
$$

配额在每个周期补充；若组在一个周期内提前用完 $q$，所有可运行线程被节流到下一个周期，可能造成尾延迟尖峰。因此对延迟敏感的 Agent 工具，除了看平均 CPU 配额，还要看 `cpu.stat` 的 `throttled_usec`；提高配额或拆分组可以减少节流。

**宿主可容纳多少沙箱。** 若宿主内存 $M_h$，预留比例 $r$，每个沙箱的硬上限为 $m_s$，运行时与页表等固定开销为 $m_o$，则按"硬上限不超卖"的口径：

$$
N_{\max} = \left\lfloor \frac{M_h (1 - r)}{m_s + m_o} \right\rfloor.
$$

但 `memory.max` 是上限而非预留，实际使用通常低于上限，所以平台常按平均使用率超卖，同时用硬上限保护宿主。超卖的风险是多个沙箱同时逼近上限时，宿主出现回收风暴或宿主级 OOM；因此要监控 `memory.events` 的 `oom_kill`、宿主可用内存与回收延迟，并在准入控制中把"硬上限之和"与"预期使用之和"分开管理。这个区分在后续 [运行时加固](unit:agt.infra.runtime.hardening) 的配额与回收账本中会再次出现。

### seccomp-bpf 的过滤模型

seccomp 过滤器是一段在系统调用入口运行的 cBPF 程序，输入是 `seccomp_data`，输出是动作。典型策略是"默认拒绝 + 白名单"：默认返回 `KILL_PROCESS` 或 `ERRNO`，对白名单中的系统调用号返回 `ALLOW`，必要时再检查参数（例如只允许 `socket` 的特定地址族、只允许 `ioctl` 的特定请求号）。过滤器可以叠加，只有全部过滤器都允许时系统调用才放行；子进程继承父进程的过滤器；多线程程序需要用 `TSYNC` 把过滤器同步到所有线程，否则未同步的线程仍可按旧策略执行。

seccomp 的能力边界很明确：

- **能检查**：系统调用号、架构、六个参数的标量值（如 flags、fd、常量），以及指令指针（用于限制调用来源，较少用）。
- **不能检查**：指针指向的内存内容、路径字符串、文件描述符指向的对象、进程状态或时间；BPF 程序不能睡眠、不能循环、指令数有上限。因此 seccomp 无法实现"只允许打开 `/workspace` 下的文件"这类路径策略，也无法检查 `openat` 的路径参数是否包含 `..`；路径控制需要 LSM（AppArmor/SELinux）、Landlock 或文件系统挂载策略。
- **覆盖不等于安全**：允许的系统调用中仍可能有易受攻击的接口，例如 `io_uring`、`bpf`、`userfaultfd`、`keyctl` 与各种 `ioctl`；seccomp 只是缩小可到达的内核代码面，不保证剩余接口没有漏洞。

若总系统调用号数为 $N$、白名单允许 $A$ 个，按调用号计的过滤覆盖率为

$$
R = \frac{N - A}{N}.
$$

这个比值只说明"被拒绝的调用号比例"，不等于"攻击面降低 $R$"：攻击者只需要一个允许的、可达漏洞的系统调用即可，且不同系统调用的内核代码量与风险差异很大。白名单的维护成本也来自这里：glibc、语言运行时与工具链升级会引入新系统调用；过严的白名单会导致应用崩溃或功能缺失（默认 `KILL` 时更严重），默认 `ERRNO` 则可能让应用进入难以诊断的降级路径。因此生产上通常从运行时提供的默认配置出发，结合应用兼容性测试逐步收紧，并用审计日志观察被拒绝的调用。

### 为什么 namespace 不是安全边界

"进了容器就安全"是最常见的误解。namespace 是内核对象，不是新的内核：容器内进程的系统调用仍然进入宿主内核，只是参数中的资源引用被解释为某个 namespace 实例。只要内核子系统（文件系统、网络栈、io_uring、eBPF、设备驱动、keyring 等）存在漏洞，且攻击者能通过允许的系统调用到达该路径，就可能突破视图隔离。容器运行时自身（runc、containerd、CRI-O）与内核的历史漏洞都说明，共享内核的边界需要持续补丁与配置审计。

配置错误比漏洞更常见：没有创建 PID namespace、把宿主 `/proc` 挂进容器、共享挂载传播、使用宿主网络、以 `--privileged` 运行、保留 `CAP_SYS_ADMIN`、挂载 `/var/run/docker.sock`、把宿主根目录或 `/etc` 以读写方式挂载、暴露设备节点。任意一项都可能让"隔离"名存实亡。特别是 `CAP_SYS_ADMIN`：它覆盖挂载、`pivot_root`、部分命名空间操作与大量管理接口，保留它往往等价于保留逃逸能力。

因此需要叠加控制，而不是只依赖 namespace：

- **capability 丢弃**：默认丢弃全部 capability，再按需添加最小集合（如仅 `CAP_NET_BIND_SERVICE`）；绝不保留 `CAP_SYS_ADMIN`、`CAP_SYS_MODULE`、`CAP_SYS_PTRACE`、`CAP_NET_ADMIN` 等宽泛能力。
- **`no_new_privs`**：阻止 `execve` 通过 setuid 二进制或文件 capability 提权，也是普通进程安装 seccomp 的前提。
- **只读根文件系统**：根文件系统只读，`/tmp` 用限额 tmpfs，仅工作区读写；减少植入持久化文件、篡改二进制与配置的机会。
- **seccomp 与 LSM**：seccomp 缩小系统调用面；AppArmor/SELinux 提供路径、网络与能力级的强制访问控制。
- **资源限额**：cgroup 的 `memory.max`、`pids.max`、`cpu.max` 防止资源耗尽演变为宿主级故障。
- **最小挂载与设备**：不挂载宿主敏感目录与运行时 socket，不暴露设备节点；必要时使用用户命名空间映射，但要评估其攻击面。
- **更强的边界**：microVM 提供独立 guest 内核，gVisor 把系统调用接口移到用户态；它们与 namespace 的关系见 [容器与 microVM](unit:agt.infra.runtime.container-vs-vm) 与 [用户态内核](unit:agt.infra.runtime.userspace-kernel)。

### 伪代码：沙箱初始化与资源限额流程

```text
输入: 只读根镜像 rootfs, 可写工作区 ws, 限额 L=(q,P,M,Pids,IO),
      syscall 白名单 A, uid/gid 映射 (u_in,u_out,len), 任务入口 cmd
输出: 隔离进程 pid 或失败原因
1 创建 namespace: clone/unshare(MOUNT|PID|NET|IPC|UTS|USER|CGROUP|TIME)
2 写 uid_map/gid_map: 0 -> u_out len; 禁用 setgroups; 丢弃不必要 capability
3 挂载: rootfs 只读; ws 读写; 重新挂载私有传播; 按需挂载新的 /proc 与只读 /sys
   不挂载宿主 /、/proc、/sys、/dev 敏感节点与 docker.sock
4 写 cgroup v2: cpu.max=q P; memory.max=M; memory.high<=M; pids.max=Pids; io.max=...
   将任务进程写入 cgroup.procs
5 设置 no_new_privs=1; 安装 seccomp 过滤器 (默认 KILL 或 ERRNO, 白名单 A)
6 以非 root uid 执行 cmd; 父进程监控墙钟超时、memory.events、seccomp 审计
7 正常退出/超时/超限/OOM/seccomp 终止: 杀进程组, 回收 ws 与临时层, 记录原因
```

**复杂度与终止条件**：初始化时间为 $O(A + \#\text{mounts})$（与过滤器长度、挂载数线性相关），每次系统调用额外执行 $L$ 条 BPF 指令、$O(L)$；内存记账按页计、每页 $O(1)$。终止条件包括任务正常退出、墙钟超时、CPU/内存/pids 触顶、seccomp 终止与宿主驱逐。实现上要确保父进程与子进程处在同一 cgroup 与 namespace 约束内，且子进程不能通过 `setsid`、双重 fork 或修改 cgroup 逃到宽松层级；回收时必须杀整个进程组而不只是主进程，并清理 tmpfs 与工作区残留。

## 手算示例：cgroup 账本、UID 映射与过滤覆盖

以下数字用于展示计算过程与量纲，均为示意配置。

### 示例一：cpu.max 与线程份额

设某沙箱 `cpu.max` 写为 `150000 100000`，即每个 100 ms 周期最多使用 150 ms CPU 时间，折合

$$
\frac{q}{P} = \frac{150000\ \mu\text{s}}{100000\ \mu\text{s}} = 1.5\ \text{核}.
$$

若沙箱内有 6 个持续繁忙的线程，完全公平调度下每个线程长期获得

$$
\frac{1.5}{6} = 0.25\ \text{核},
$$

10 秒墙钟内组总 CPU 时间为 $1.5 \times 10 = 15\ \text{CPU·s}$，平均每线程 $2.5\ \text{CPU·s}$。若线程只忙 1 秒就结束，组在该秒最多消耗 1.5 CPU·s，不会用满 10 秒的总额；配额按周期补充，不累积成"存款"。若 6 个线程在 100 ms 周期内很快用完 150 ms 配额，剩余时间会被节流，表现为尾延迟；此时应看 `cpu.stat` 的 `nr_throttled` 与 `throttled_usec`，而不是只看平均值。反过来，如果 `cpu.max` 设为 `max 100000`，组可使用空闲 CPU，但会与同机其他组竞争，适合非关键或批处理任务。

### 示例二：memory.max 与 OOM 判据

设 `memory.max` 为 $M = 512\ \text{MiB}$。

- 情况 A：不可回收工作集 $W = 470\ \text{MiB}$，可回收页缓存 $F = 210\ \text{MiB}$，当前 $C = 680\ \text{MiB}$。超出 $E = 680 - 512 = 168\ \text{MiB}$；页缓存足够回收，实际回收 $R = 168\ \text{MiB}$，剩余页缓存 $42\ \text{MiB}$，最终记账 $C' = 512\ \text{MiB}$。因为 $W = 470 \le 512$，**不 OOM**，剩余安全余量 $512 - 470 = 42\ \text{MiB}$。
- 情况 B：$W = 520\ \text{MiB}$，$F = 100\ \text{MiB}$，当前 $C = 620\ \text{MiB}$。超出 $E = 108\ \text{MiB}$，但页缓存最多回收 100 MiB；回收后 $C' = 520\ \text{MiB} > 512\ \text{MiB}$，仍然超限，**触发 OOM**。即使把页缓存全部丢掉，匿名内存仍超出 8 MiB；内核必须杀死进程或回收其他可回收资源。

这说明 `memory.max` 应至少覆盖"峰值匿名工作集 + 内核/页表开销"，而不能只按文件缓存或平均 RSS 估算；同时 `memory.high` 提前节流能减少突然 OOM 的概率，但不改变 $W > M$ 时必然 OOM 的结论。

### 示例三：宿主可容纳多少沙箱

设宿主 $M_h = 64\ \text{GiB} = 65{,}536\ \text{MiB}$，预留 12.5%（$r = 0.125$）给宿主内核、系统服务与页缓存，则可用于沙箱的硬上限之和为

$$
M_h(1-r) = 65{,}536 \times 0.875 = 57{,}344\ \text{MiB}.
$$

若每个沙箱 `memory.max` $m_s = 512\ \text{MiB}$，运行时与页表开销 $m_o = 64\ \text{MiB}$，则

$$
N_{\max} = \left\lfloor \frac{57{,}344}{512 + 64} \right\rfloor = \left\lfloor \frac{57{,}344}{576} \right\rfloor = 99.
$$

99 个沙箱的硬上限之和为 $99 \times 512 = 50{,}688\ \text{MiB} = 49.5\ \text{GiB}$，加上运行时开销 $99 \times 64 = 6{,}336\ \text{MiB}$，共 55.7 GiB，剩余约 320 MiB 余量。注意这是"不超卖"口径：如果实际平均每个沙箱只用 300 MiB，平台可以运行更多沙箱，但一旦多个沙箱同时逼近 512 MiB，宿主仍可能承压；因此准入控制通常按预期使用量超卖，同时保留一部分不可超卖的硬上限预算，并监控宿主 OOM 与回收压力。

### 示例四：user namespace 的 UID 映射

设写入 `uid_map` 的内容为 `0 100000 65536`，表示把容器内 0 到 65535 映射到宿主 100000 到 165535。则：

- 容器内 uid 0 对应宿主 uid 100000；
- 容器内 uid 1000 对应宿主 $100000 + 1000 = 101000$；
- 容器内 uid 65535 对应宿主 $100000 + 65535 = 165535$；
- 宿主 uid 0 不在映射范围内，容器内看不到它；容器内进程访问宿主 uid 0 拥有的文件时，会因映射缺失而被拒绝或显示为溢出 uid（通常 65534）。

因此"容器内是 root"只意味着在 user namespace 内拥有该命名空间授予的 capability，不意味着在宿主上是 root。风险在于映射配置错误（例如把宿主敏感 uid 映射进容器）、文件 capability 或 setuid 程序被错误保留、以及内核用户命名空间自身的漏洞；这些都需要与 capability 丢弃、`no_new_privs` 和只读根文件系统一起处理。

### 示例五：seccomp 过滤覆盖率

设目标内核提供 $N = 350$ 个系统调用号（示意），白名单允许 $A = 60$ 个，则按调用号计的覆盖率为

$$
R = \frac{350 - 60}{350} = \frac{290}{350} \approx 82.9\%.
$$

这表示 290 个系统调用号会被拒绝。但它不是"风险降低 82.9%"：如果白名单里包含 `io_uring_setup`、`bpf` 或 `keyctl` 等复杂接口，攻击面仍然存在；如果白名单漏掉了应用实际使用的 3 个调用，而应用共使用 45 个调用，则调用级兼容性只有 $42/45 = 93.3\%$，若默认动作是 `KILL`，这 3 个调用会直接导致任务崩溃。工程上应按"应用实际使用的调用集合"评估兼容性，按"允许调用中可到达的内核路径"评估风险，两者不能混为一个比例。

## 对比、变体与权衡

表 1 对照三类原语回答的问题与失效方式；它们不是替代关系，而是正交叠加。

| 原语 | 回答的问题 | 作用对象 | 典型失效 | 与其他原语的关系 |
| --- | --- | --- | --- | --- |
| namespace | 进程能看到哪些资源视图 | 挂载、PID、网络、用户、IPC、主机名、cgroup 视图、时钟 | 共享内核漏洞、错误挂载、共享传播、缺少重新挂载 `/proc` | 提供视图隔离；不限制资源、不限制系统调用 |
| cgroup | 进程最多能用多少资源 | CPU、内存、进程数、IO、CPU 集 | 限额过松导致宿主压力，过紧导致 OOM/节流；只限资源不限权限 | 与 namespace 独立；限制失控循环与 fork 炸弹 |
| seccomp-bpf | 进程能发起哪些系统调用 | 系统调用号与标量参数 | 白名单过严破坏兼容性；无法检查指针/路径；允许的接口仍有漏洞 | 依赖 `no_new_privs`；与 LSM 互补 |
| capability 与 LSM | 进程能行使哪些特权、访问哪些对象 | 内核特权、文件/网络/进程访问 | 保留 `CAP_SYS_ADMIN`、配置错误、profile 过宽 | 在 namespace 内进一步收缩权限与访问路径 |

表 2 对比 cgroup v1 与 v2 的差异，帮助识别迁移与配置陷阱。

| 维度 | cgroup v1 | cgroup v2 |
| --- | --- | --- |
| 层级 | 多个独立层级，每个控制器可单独挂载 | 单一统一层级，控制器在子树启用 |
| 内存与 IO 记账 | 控制器分离，记账口径不完全一致 | 统一记账；`memory.current` 含页缓存与内核内存 |
| 进程归属 | 一个进程可属于不同控制器的不同组 | 一个进程在同一层级中只有一个位置（线程模式下线程可分组） |
| 委托 | 较难安全委托给非特权用户 | 通过 `cgroup.subtree_control` 与 no-internal-process 规则支持受控委托 |
| 常见迁移问题 | 依赖 v1 路径的监控/运行时脚本 | 需把 `cpu.shares`、`memory.limit_in_bytes` 等映射到 v2 接口；部分控制器行为不同 |

表 3 给出控制项组合的"防什么/不防什么"，用于检查配置是否把某一层当成万能。

| 控制项 | 主要防什么 | 不防什么 | 备注 |
| --- | --- | --- | --- |
| namespace 组合 | 任务互相看见进程、文件、网络与 IPC | 内核漏洞、错误配置、资源耗尽 | 必须重新挂载 `/proc` 并设私有挂载传播 |
| cgroup 限额 | CPU/内存/进程数/IO 耗尽拖垮宿主 | 越权读取、内核漏洞、网络外泄 | 关注 `memory.events`、节流统计与 OOM |
| seccomp 白名单 | 减少可到达的系统调用接口 | 路径穿越、允许接口的漏洞、参数指向的数据 | 不能解引用指针；与 LSM 互补 |
| capability 丢弃 + `no_new_privs` | 提权、挂载、加载模块、调试其他进程 | 进程以当前权限能做的合法操作 | 只保留最小能力并测试 |
| 只读根文件系统 | 植入持久化文件、篡改二进制与配置 | 工作区内写恶意文件、内存攻击 | `/tmp` 用限额 tmpfs，工作区单独管理 |
| LSM 配置 | 路径、网络与能力级的强制访问控制 | 配置过宽、内核 LSM 漏洞 | 需要按应用生成并测试 profile |

## 误区、反例与失效条件

1. **误区：进了容器或 namespace 就安全。** 反例：容器共享宿主内核；缺少 PID namespace 或把宿主 `/proc` 挂进容器时，容器内 `ps` 能看到宿主进程；使用宿主网络或 `--privileged` 时隔离大幅削弱。成立条件被破坏（内核漏洞、错误挂载、宽泛 capability）时，视图隔离不能阻止逃逸。正确做法是叠加 capability 丢弃、只读根、seccomp、LSM 与资源限额，并按风险选择 microVM 或用户态内核。
2. **误区：用户命名空间里的 root 就是宿主 root。** 反例：`uid_map` 把容器内 0 映射到宿主 100000，宿主 root 不在映射内；容器内 capability 只在用户命名空间内有效。但若映射范围配置错误、保留了文件 capability 或 setuid 程序，仍可能提权；用户命名空间本身也增加内核攻击面。应最小化映射范围并禁用 `setgroups`。
3. **误区：seccomp 白名单越短越安全。** 反例：过短的白名单会让应用在启动或运行中因 `ENOSYS`/`SIGSYS` 失败；只按系统调用号过滤无法限制路径与指针参数，允许 `openat` 仍可打开任意可访问路径；白名单里若保留 `io_uring`、`bpf` 等复杂接口，攻击面仍在。安全与兼容性要按应用实际调用集与允许接口的内核路径分别评估。
4. **误区：cgroup 限额只是性能优化。** 反例：没有 `pids.max` 时 fork 炸弹可耗尽宿主 PID 表；没有 `memory.max` 时匿名内存增长会触发宿主 OOM；没有 `cpu.max` 时忙循环挤占其他租户。限额是安全边界的一部分，把失控执行变成"有界失败"。
5. **误区：设了 `memory.max` 就不会 OOM。** 反例：$W = 520\ \text{MiB}$、$M = 512\ \text{MiB}$ 时页缓存全部回收也无法降到上限以下，必然 OOM；`memory.high` 只节流不保证不超限。应按峰值匿名工作集设置上限，并监控 `memory.events`。
6. **误区：namespace 越多越好。** 反例：不必要的 time/cgroup namespace 可能影响旧工具与监控；用户命名空间扩大内核攻击面；网络 namespace 若配置不当会让任务失去必要连通性。应按任务需求启用最小集合，并测试兼容性。
7. **反例：只创建 PID namespace 却没有重新挂载 `/proc`。** 容器内进程树看起来是独立的，但 `/proc` 仍指向宿主视图，`ps` 能看到宿主进程与命令行，甚至通过 `/proc/<pid>/root` 访问宿主文件。修复方式是挂载新的 procfs，并把挂载传播设为 private。
8. **误区：cgroup 限制能阻止进程读取宿主文件。** 反例：一个 CPU 配额只有 0.1 核的进程仍能读取它有权读取的任何文件；资源限额与访问控制是正交的。文件可见性由 mount namespace、只读挂载、LSM 与权限位决定，不由 cgroup 决定。

## 研究前沿与开放问题

**规范与内核演进（官方文档）。** `namespaces(7)` 与 `cgroups(7)`（[namespaces(7)](source:linux-namespaces)、[cgroups(7)](source:linux-cgroups)，均为 2026 年访问的官方文档）是原语的权威定义；但接口随内核演进：time namespace 较新，seccomp 的用户态通知与各种标志仍在扩展，cgroup v2 的控制器与委托规则也有版本差异。工程上应把内核版本与配置纳入沙箱基线，而不是把某篇博客的 syscall 列表当作长期不变的规范。

**引擎级安全测量（预印本）。** 2026 年的预印本 [AI Code Sandboxes](source:ai-code-sandboxes-2026)（arXiv 2026-06-07）从宿主攻击面、信息泄露、防御可堆叠性、CVE 历史、补丁节奏与 fuzzing 六个维度比较五款 AI 代码沙箱。它把讨论从"用了什么隔离标签"推进到"运行时实现与维护记录如何"；对于本单元，其含义是：同样的 namespace/cgroup/seccomp 组合，在不同运行时、不同版本与不同默认配置下，残余风险可能显著不同。该工作是预印本，测量口径、产品版本与日期敏感，不能把其中的排序当作长期选型结论。

**机密容器与硬件信任根（预印本）。** [Shielded but Lightweight](source:shielded-containers-2026)（arXiv 2026-05-25）提出基于 ARM CCA 的轻量机密容器运行时 Fasco，把信任根从宿主操作系统移到硬件 Realm。它提示了一条不同于"更强 namespace/系统调用拦截"的路线：即使宿主内核不可信，租户仍希望保护内存与数据。其代价是性能、证明与密钥释放的运维复杂度，目前仍是早期工作，具体收益需按配置核对。

**开放问题。** 其一，Agent 沙箱的最小系统调用集如何定义与维护？不同语言运行时、工具链与内核版本会不断引入新调用，白名单与兼容性测试如何自动化？其二，seccomp 用户态通知、io_uring、eBPF、userfaultfd 等新接口既被运行时用于实现隔离与快照，也扩大攻击面，如何在功能与安全间取舍？其三，非特权用户命名空间在 rootless 容器与内核安全之间如何平衡，发行版策略差异如何影响可移植性？其四，如何为"原语组合 + 运行时 + 配置"建立可复现的逃逸与横向移动基准，并把 CVE 历史、补丁节奏纳入持续评估？这些问题的证据仍以官方文档、预印本与工程实践为主，尚无统一标准。

## 自测与面试追问

以下 5 题用于自测，不是企业真题。

**1. 概念：八类 namespace 各隔离什么？为什么创建 PID namespace 后还要重新挂载 `/proc`？**
要点：mount（挂载点/文件系统树）、pid（PID 编号与进程树）、net（网络接口/路由/端口）、user（uid/gid 映射与 capability 作用域）、uts（hostname/domainname）、ipc（System V IPC 与 POSIX 消息队列）、cgroup（cgroup 视图）、time（单调时钟偏移）。`/proc` 是 procfs 挂载实例，若沿用宿主挂载，即使 PID namespace 已创建，`/proc` 仍显示宿主进程视图；必须在新 mount namespace 中重新挂载 procfs，并设置私有挂载传播。

**2. 计算：`cpu.max` 为 `150000 100000`，6 个忙线程运行 10 秒，组总 CPU 时间与每线程长期份额是多少？若 `memory.max=512 MiB`、$W=470$、$F=210$ 是否 OOM？若 $W=520$、$F=100$ 呢？**
要点：$q/P = 1.5$ 核；10 秒总 CPU 时间 15 CPU·s，每线程 0.25 核、约 2.5 CPU·s。内存：$C=680$，超出 168 MiB，页缓存足够回收，$W=470 \le 512$，不 OOM，余量 42 MiB；第二组 $C=620$，超出 108 MiB，但页缓存仅 100 MiB，回收后仍 520 MiB > 512 MiB，OOM。

**3. 计算：宿主 64 GiB、预留 12.5%，每沙箱 `memory.max` 512 MiB、运行时开销 64 MiB，最多容纳几个？`uid_map` 写 `0 100000 65536` 时，容器内 uid 1000 在宿主是多少？**
要点：可用 57,344 MiB；每沙箱 576 MiB；$\lfloor 57344/576 \rfloor = 99$。UID：$100000+1000=101000$；宿主 uid 0 不在映射范围，容器内不可见。

**4. 诊断：容器内 `ps aux` 能看到宿主所有进程，可能哪里配置错了？给出至少两种排查方向。**
要点：没有创建 PID namespace，或创建了但 `/proc` 仍挂载宿主视图；也可能容器使用了宿主 PID namespace（如 `--pid=host`）。排查：检查 `ls -l /proc/self/ns/pid` 与宿主是否同一 inode；检查 `/proc` 挂载来源与 mount namespace；检查容器运行时参数与挂载传播。

**5. 设计：为什么说 namespace 不是安全边界？如果只能再加三项控制，你选什么，各自防什么？**
要点：namespace 只改视图，系统调用仍进入共享内核，内核漏洞与错误配置可逃逸。三项可选：capability 丢弃（防挂载/调试/模块加载等提权面）、只读根文件系统 + 最小挂载（防持久化写入与宿主文件暴露）、seccomp 白名单（缩小系统调用攻击面）；也可选 LSM、cgroup 限额、用户命名空间映射。需说明各项不防什么（如 cgroup 不限权限、seccomp 不查路径）。

## 参考资料

- [namespaces(7)](source:linux-namespaces)：官方文档（man-pages，2026 年访问）；八类 namespace 的隔离范围与创建语义。
- [cgroups(7)](source:linux-cgroups)：官方文档（man-pages，2026 年访问）；cgroup v2 统一层级、控制器与资源控制接口。
- [AI Code Sandboxes](source:ai-code-sandboxes-2026)：预印本（arXiv 2026-06-07）；五款 AI 代码沙箱的引擎级安全比较，说明原语组合之外运行时维护的重要性。
- [Docker Engine Security](source:docker-security)：官方文档（2026 年访问）；daemon 与容器隔离的威胁模型，可用于核对默认配置风险。
- [NIST SP 800-190](source:nist-container-guide)：技术报告（2017）；容器威胁分类与加固检查表，作为历史基线而非完整清单。
- [Shielded but Lightweight](source:shielded-containers-2026)：预印本（arXiv 2026-05-25）；基于 ARM CCA 的轻量机密容器，代表硬件信任根路线。

## 覆盖检查与边界

本单元覆盖简报的全部要点：① 八类 namespace 的资源视图与组合方式（含 mount 传播、`/proc` 重挂载、PID 1 信号语义、time namespace 与快照的衔接）；② cgroup v2 统一层级与 `cpu.max`、`memory.max`、`memory.high`、`pids.max`、`io.max` 的语义，并完整推导 OOM 判据 $W > M$；③ seccomp-bpf 的过滤模型、动作、参数限制、白名单维护与"不能解引用指针/路径"的边界；④ namespace 不是安全边界的论证，以及 capability 丢弃、`no_new_privs`、只读根文件系统、LSM 与最小挂载的叠加控制；⑤ 五组手算（CPU 配额、OOM、宿主容量、UID 映射、过滤覆盖率）、四张对照表、初始化伪代码与误区清单。

边界：容器与 microVM 的安全边界、Firecracker 与 Kata 的启动/密度权衡归 [容器与 microVM](unit:agt.infra.runtime.container-vs-vm)；gVisor 的 Sentry、平台层与兼容性归 [用户态内核](unit:agt.infra.runtime.userspace-kernel)；非 root、只读根、禁止宿主 socket、超时强杀与基线扫描归 [运行时加固](unit:agt.infra.runtime.hardening)；执行状态快照、恢复与 fork 归 [执行状态快照](unit:agt.infra.runtime.snapshot-restore)。工作区 overlay 与回滚归 [文件系统、工作区与版本](topic:agt.infra.workspace)；harness 的策略判定与审批语义归 [沙箱与安全边界](unit:agt.harness.permissions.sandbox-boundary) 与 [权限、审批与安全边界](topic:agt.harness.permissions)；密钥、网络策略与供应链归 [供应链、密钥与网络隔离](topic:agt.infra.security)。本单元不重复这些主题的实现与指标推导。

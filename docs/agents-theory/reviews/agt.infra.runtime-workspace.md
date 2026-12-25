# Agent 执行环境与工作区（agt.infra.runtime / agt.infra.workspace）独立复核报告

- 复核日期：2026-12-25
- 复核范围：`agt.infra.runtime` 与 `agt.infra.workspace` 两个主题页及全部 9 个单元页（runtime 5 + workspace 4），共 11 个文件
- 复核方法：完整通读 + 自动门禁（`node scripts/check-agents-topic.mjs`）+ 数值复算（node/python3）+ 来源元数据核对（`sources.json`，并联网抽查 gVisor Platform Guide、gVisor Checkpoint/Restore、Firecracker Snapshotting 与 USENIX NSDI'20 页面）
- 统计：单元页 9 个；非空白字符约 169,328（单元页 151,617 + 主题页 17,711）；汉字约 79,631（单元页 72,930 + 主题页 6,701）

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| agt.infra.runtime | 主题页 | Pass with fixes | 学习目标、SVG、单元表与阅读顺序仍按 ptrace/KVM 两平台表述（minor，随单元 3 同步修正）；篇幅明显超目标（nit） |
| agt.infra.runtime | agt.infra.runtime.isolation-primitives | Pass | 未发现正文需修复问题；OOM 判据、CPU/UID/过滤算例与三张对照表扎实；unit sources 列表与正文引用不同步（数据 minor） |
| agt.infra.runtime | agt.infra.runtime.container-vs-vm | Pass with fixes | 4 vCPU 启动成本与 1 vCPU 场景混用，2.4% 与“0.2 s 启动成本超过任务本身”不能同时成立（blocker）；伪代码第 1 行 syscall 兼容选型与表 2 矛盾（minor） |
| agt.infra.runtime | agt.infra.runtime.userspace-kernel | Pass with fixes | 阈值公式分母符号条件写反（blocker）；未提 systrap 默认平台与 ptrace 弃用（major）；KVM 平台表述与同单元“gVisor 不是虚拟机”有张力、未体现 Sentry 兼任 guest OS/VMM 与 guest ring 3（minor）；42.5% 舍入（minor） |
| agt.infra.runtime | agt.infra.runtime.hardening | Pass with fixes | 每日扫描漂移概率表 0.4% 应为约 0.22%（blocker）；其余算例正确 |
| agt.infra.runtime | agt.infra.runtime.snapshot-restore | Pass with fixes | 压缩盈亏平衡 1.02/2.55 与示例一 1.024/2.56 不一致（minor）；diff 快照 base/developer preview 表述可精确（minor） |
| agt.infra.workspace | 主题页 | Pass | 未发现需修复问题；SVG、四单元导航、演进/路线/前沿完整；篇幅略超目标（nit） |
| agt.infra.workspace | agt.infra.workspace.overlay-layout | Pass with fixes | 伪代码仅在 cancel/timeout/failure 上传工件，成功路径会跳过并删除产物（major）；M(x) 分段定义把 whiteout 归入 U(x) 分支（minor）；unit sources 不同步（minor） |
| agt.infra.workspace | agt.infra.workspace.snapshot-rollback | Pass | 未发现需修复问题；三层状态、状态分裂、快照链/碰撞算例与密钥排除都很扎实 |
| agt.infra.workspace | agt.infra.workspace.git-isolation | Pass | 未发现需修复问题；共享/隔离边界、磁盘/时间推导、LFS/子模块与清理流程完整 |
| agt.infra.workspace | agt.infra.workspace.lifecycle | Pass with fixes | 200 万 inode × 4 KiB 写成 8 GiB，应为 7.63 GiB（blocker，3 处）；cgroup 存储限制表述不精确（minor）；伪代码 reason 枚举缺 ttl（minor） |

## 2. 逐单元发现

### agt.infra.runtime.isolation-primitives 隔离原语：namespace、cgroup 与 seccomp

- 未发现正文需修复问题。
- 实质评价：OOM 判据 $W>M$ 的推导按 $W+F\le M$、$W\le M<W+F$、$W>M$ 三种情况展开，页缓存回收量 $R=\min(F,E)$ 与回收后记账 $C'$ 结果正确；CPU 配额 1.5 核、6 线程每线程 0.25 核、10 s 共 15 CPU·s，512 MiB 下 $470+210$ 与 $520+100$ 两组 OOM 算例，64 GiB 预留 12.5% 得 99 个沙箱，`uid_map` 的 101000/165535，seccomp 覆盖率 290/350≈82.9% 与 42/45=93.3% 全部复算正确。八类 namespace 表、cgroup v1/v2 对比表与“防什么/不防什么”表边界清楚；8 条误区均能指出假设破坏后的现象。唯一非正文问题：`agents.json` 中该单元 `sources` 仅列 `linux-namespaces`/`linux-cgroups`，正文还引用 `ai-code-sandboxes-2026`、`shielded-containers-2026`、`nist-container-guide`、`docker-security`（见 §4/§6 数据同步项）。

### agt.infra.runtime.container-vs-vm 容器与 microVM：安全边界与启动开销

- [blocker] `src/content/handbook/agents/infra/runtime/container-vs-vm.md:114,193` — 原文 :114：“若启动占用 4 个 vCPU，则启动消耗变为 50,000 vCPU·s = 13.89 vCPU·h，成本约 0.69 USD/天。与任务计算相比：100,000 个 5 s、1 vCPU 的任务消耗 500,000 vCPU·s = 138.9 vCPU·h（约 6.94 USD/天），启动成本约占 2.4%；但若任务只有 0.2 s，启动成本就会超过任务本身。”复算：4 vCPU 启动 50,000 vCPU·s 对 5 s 任务 500,000 vCPU·s 的占比为 10.0%（占总消耗 9.1%），不是 2.4%；2.4% 只对应 1 vCPU 启动 12,500 vCPU·s 占总消耗 512,500 的 2.44%（占任务计算 2.5%）。0.2 s 任务计算为 20,000 vCPU·s：1 vCPU 启动 12,500 为其 62.5%（未超过），4 vCPU 启动 50,000 才超过（250%）。同段混用两个启动配置，导致“2.4%”与“超过任务本身”不能同时成立。:193 在 4 vCPU 段落后仍写“启动约占 2.4%”，随后又写“启动（1 vCPU）反而占 62.5%”，同样混用口径（62.5% 是占任务计算，占总消耗为 38.5%）。→ 建议拆成两个明确场景：1 vCPU 启动 12,500 vCPU·s（占 5 s 任务计算 2.5%、占总消耗 2.44%）；4 vCPU 启动 50,000 vCPU·s（占任务计算 10%、占总消耗 9.1%）；0.2 s 任务下 1 vCPU 启动占任务计算 62.5%（总消耗 38.5%），4 vCPU 启动为任务计算的 250%。统一“占任务计算”与“占总消耗”两种分母。
- [minor] `src/content/handbook/agents/infra/runtime/container-vs-vm.md:159` — 原文伪代码第 1 行：“需 syscall 兼容 -> 评估 gVisor”。这与表 2 :226“需要完整 syscall/设备（如嵌套虚拟化、特殊驱动）→ microVM/Kata；慎用 gVisor”矛盾；gVisor 的限制正是系统调用/设备兼容性。→ 改为“能接受 syscall/设备兼容性限制 -> 评估 gVisor；需要完整 syscall/设备 -> microVM/Kata 或加固容器”。
- 其余未发现需修复问题。亮点：Firecracker 125 ms/<5 MiB 均标注 NSDI'20 特定配置；启动占比与盈亏平衡、单槽吞吐、启动 CPU 成本、内存密度与 CVE 暴露窗口的推导与 4 组算例复算正确（除上述口径混用）；2026 五款沙箱六维度框架、Kata 组件与托管平台边界清楚；9 条误区具体。数据 minor：unit sources 未列正文引用的 `firecracker-docs`、`firecracker-snapshot-docs`。

### agt.infra.runtime.userspace-kernel 用户态内核：gVisor 的拦截模型

- [minor] `src/content/handbook/agents/infra/runtime/userspace-kernel.md:39,68,98,239-243` — 原文：“KVM（Sentry 运行在轻量 VM 中，应用在 guest 内，syscall 触发 VM 退出并交给 Sentry）”“Sentry 在 guest 内处理”。核验 gVisor 2026 Platform Guide 与 Architecture Guide（2026-12-25 抓取）：Sentry 是运行在用户态的 application kernel；KVM 平台“uses the kernel's KVM functionality to allow the Sentry to act as both guest OS and VMM”，并“uses virtualization as a means to provide address space isolation and interception of page faults. Sandboxed workload code runs in guest ring 3.”官方同时强调与 VM 的区别是 Sentry 直接基于宿主 System API 实现、没有 guest OS/guest kernel。单元 :31 也写“gVisor 不是虚拟机：Sentry 仍运行在宿主内核之上”，与 :39/:68 的“Sentry 运行在轻量 VM 中 / Sentry 在 guest 内处理”存在张力，且未体现 Sentry 兼任 guest OS 与 VMM、无虚拟化硬件层、保留进程模型。→ 建议把 KVM 平台改写为“Sentry 作为 userspace application kernel，兼任 guest OS 与 VMM；工作负载在 guest ring 3；KVM 用于地址空间隔离与缺页/syscall 拦截”，并把 $\Delta_{\text{KVM}}$ 的“VM 退出/进入”明确为 world switch/地址空间切换的简化模型；同步调整表 2 :239-243 与误区 3 :261 的措辞。
- [blocker] `src/content/handbook/agents/infra/runtime/userspace-kernel.md:112` — 原文：“分母必须为正，即 $\Delta > \frac{\varepsilon}{1-\varepsilon} c_0$；否则即使系统调用率为零也无法满足（实际上 $f$ 随 $r$ 单调上升，极限为 $\Delta/(c_0+\Delta)$）。”复算：由 $f=r\Delta/(1+r(c_0+\Delta))$ 得 $r[(1-\varepsilon)\Delta-\varepsilon c_0]\le\varepsilon$。记 $D=(1-\varepsilon)\Delta-\varepsilon c_0$：$D>0$ 时 $r\le\varepsilon/D$；$D\le0$ 时对任意 $r\ge0$ 左边 $\le0\le\varepsilon$ 恒成立，且 $\lim_{r\to\infty}f=\Delta/(c_0+\Delta)\le\varepsilon$。因此“否则即使系统调用率为零也无法满足”正好写反：$D\le0$ 时约束为空（任何 syscall 率都在预算内），不是无法满足。→ 改为“只有当 $D>0$ 时才存在有限上限 $r\le\varepsilon/D$；若 $D\le0$（即 $\Delta\le\frac{\varepsilon}{1-\varepsilon}c_0$），则 $f$ 的极限 $\Delta/(c_0+\Delta)\le\varepsilon$，任何 $r$ 都满足预算。”示例中的 $\Delta=2.8/1.2\ \mu\text{s}$ 均满足 $D>0$，阈值 40,160/95,238 次/s 不变。
- [major] `src/content/handbook/agents/infra/runtime/userspace-kernel.md:13,20,39,68,169,225-244,261,311`（以及 `src/content/handbook/agents/infra/runtime.md:18,41,68,121`、`src/content/handbook/agents/infra/runtime/container-vs-vm.md:296`） — 原文只列 ptrace 与 KVM 两种平台，伪代码 `P={ptrace, KVM}`，并把 ptrace 当作当前可选方案。核验：同一 gVisor 2026 Platform Guide 列出 KVM、systrap、ptrace 三种实现；`systrap` 基于 seccomp `SECCOMP_RET_TRAP`，自 2023 年中起替代 ptrace 成为默认平台；官方明确“ptrace continues to exist in the codebase, it is no longer supported and is expected to eventually be removed entirely.”→ 建议补充 systrap（默认、SECCOMP_RET_TRAP、无需虚拟化硬件、适合 VM 内/无 KVM 环境），将 ptrace 标注为已不再支持/计划移除；表 2 改为三平台或 KVM vs systrap（ptrace 作历史对照）；同步修正伪代码、自测 1/5、误区 3、覆盖检查以及主题页/相邻单元的平台措辞。数据层：`agents.json` 的 `userspace-kernel` keypoint 2（“平台层可选择 ptrace 或 KVM…”）与 summary 也需主代理更新，否则数据与正文仍不一致；`gvisor-docs` 的 note 建议补充 Platform Guide 的默认/弃用状态。
- [minor] `src/content/handbook/agents/infra/runtime/userspace-kernel.md:219` — 原文：“每个步骤受网络恢复问题影响的概率为 2/30 ≈ 6.7%，则至少一个步骤受影响的概率为 1-(1-0.067)^8 ≈ 42.5%”。复算：按精确 $2/30$，$1-(28/30)^8=42.417\%\approx42.4\%$；按 $0.067$ 为 $42.56\%\approx42.6\%$，均非 42.5%。→ 建议写“按精确 2/30 计约 42.4%”。
- 其余未发现需修复问题。亮点：Sentry/Gofer/runsc 分工、ptrace 开销模型与任务级开销 36.2 s/33.0 s（+18.3%/+7.8%）、syscall 率阈值 40,160/95,238、兼容性 141/150=94.0% 与 5/20 工具失败概率 26.6%/71.0%、置信度 58.4→59 全部复算正确；Checkpoint/Restore 的压缩/零页/Direct I/O/后台恢复/Docker 网络与时钟限制与官方文档一致；8 条误区与 6 道自测（题量略超 3–5 建议）质量高。

### agt.infra.runtime.hardening 运行时加固与权限收缩

- [blocker] `src/content/handbook/agents/infra/runtime/hardening.md:242` — 表 3“每天”行：“随机时刻漂移概率 约 0.4%”。复算：按正文公式 $1-(1-p_d)^{k/2}$，每天扫描对应 $k=1/7$ 周，$1-0.97^{1/14}=0.2173\%\approx0.2\%$；0.4% 对应的是 $1-0.97^{1/7}=0.434\%$（即“当天至少漂移一次”而非“随机时刻漂移”），与表头/正文公式不一致。→ 把该行改为“约 0.2%”（或改列名与口径，但会与周/4 周/8 周行的 1.5%/5.9%/11.5% 不一致，建议直接改为 0.2%）。
- 其余未发现需修复问题。亮点：超时/配额最坏成本 0.01667 USD/会话、6 小时 0.60 USD（36 倍）、10,000 会话 167 USD/天、并发 69.4 个/138.9 核、孤儿稳态 0.26/3.13/75/525 个、漂移 21.6%/1.5%/5.9%/11.5%、暴露面 4 个/0.4 次每周等全部复算正确；docker.sock 等价宿主 root 的路径、基线扫描、Sigstore/SLSA 与租户唯一性、10 条误区与 6 道自测扎实。unit sources 未列正文引用的 `firecracker-docs`（数据 minor）。

### agt.infra.runtime.snapshot-restore 执行状态快照、恢复与 fork

- [minor] `src/content/handbook/agents/infra/runtime/snapshot-restore.md:90` — 原文：“压缩 512 MiB 需约 1.02 s……盈亏平衡 $R > 1.02/(0.5-0.1) = 2.55$”；同单元示例一 :204 写“压缩耗时约 $512/500\approx1.024$ s……$R > 1.024/(0.5-0.1)\approx2.56$”。两处舍入不一致；结论“至少恢复 3 次”不变。→ 统一为 1.024 s 与 2.56（或统一用 1.02/2.55 并说明近似）。
- [minor] `src/content/handbook/agents/infra/runtime/snapshot-restore.md:37` — 原文：“diff 快照只保存相对基线（上一次快照）发生变化的脏页”。核验 Firecracker Snapshotting 文档（2026-12-25 抓取）：base 指首次 `/snapshot/create` 产生的内存文件，后续为 layer；diff 记录自上次快照创建（或启动）以来被写过的页；文档还把 diff snapshots 标注为 developer preview，且一般不能直接 resume，需与 base 合并为 full（booted VM 的 diff 例外）。→ 建议把“基线（上一次快照）”改为“基线（首个内存文件）/上一次快照”，并补一句“diff 一般需合并到 base 才能恢复，文档标注为 developer preview；具体以版本为准”。
- 其余未发现需修复问题。亮点：full/diff 体积 1,082 vs 10,240 MiB（89.4%）、1.06 s/0.62 s、压缩 102.4 MiB、UFFD 32,768 次缺页/0.262 s、2 MiB 页 64 次/0.000512 s、CoW 1,536/10,752 MiB、预热池 37/20.5/70 ms、M/M/1 0.083/0.182/0.98 s、碰撞 1.47e-33 全部复算正确；快照组成、克隆唯一性、VMGenID/vsock、跨节点兼容性、CoW 内存放大、预热池成本与泄露边界覆盖充分；6 组算例、4 张表、伪代码与 10 条误区质量高（自测 6 题略超建议）。unit sources 未列正文引用的 `shielded-containers-2026`（数据 minor）。

### agt.infra.workspace.overlay-layout 每会话工作区与 overlay 分层

- [major] `src/content/handbook/agents/infra/workspace/overlay-layout.md:166` — 原文伪代码 `on stop(reason)`：“12 若 reason ∈ {cancel, timeout, failure} 且存在需保留工件: 13 先执行工件上传与哈希校验；失败则保留 upper 并转 ORPHAN”。该条件排除了 `success`：成功路径若存在需保留工件，会直接进入 umount/删除 upper（:168-169），丢失产物；这与本单元 :108“upper 中存在需要保留的工件：直接丢弃会丢失用户产物，必须先上传或归档”以及 lifecycle 单元“若策略要求保留工件”（不区分 reason）矛盾。→ 改为“若存在需保留工件（无论 reason；成功路径同样先上传校验）”，或明确成功路径由任务在 stop 前完成归档并写进前置条件。
- [minor] `src/content/handbook/agents/infra/workspace/overlay-layout.md:43-48` — 原文分段定义 $M(x)$ 第一分支：“$U(x)$, 若 $x$ 在 $U$ 中存在或存在 whiteout”。whiteout 的语义是隐藏下层（合并视图应显示“不存在”），不是返回 $U(x)$；正文紧接一句也说“存在 whiteout 表示……视为已删除”。→ 建议把 whiteout 单列分支：“不存在，若 $x$ 在 $U$ 中为 whiteout；$U(x)$，若 $x$ 在 $U$ 中存在且非 whiteout；$R_i(x)$……；否则不存在”。
- 其余未发现需修复问题。亮点：copy-up 整文件复制 $T_{\mathrm{cu}}=|f|/B_r+|f|/B_w$ 与写放大 524,288 倍、200 会话 1,660 vs 68 GiB（95.9%）、启动 3 文件 14.336 s/16.3 s 全部复算正确；lower/upper/work/merged 职责、whiteout/opaque、丢弃 upper 的成立条件与失效情形、overlay 与卷/对象存储/执行状态快照的边界表都很清楚；6 条误区与 4 道自测具体。unit sources 未列正文引用的 `gvisor-checkpoint-restore`/`k8s-concepts`（数据 minor）。

### agt.infra.workspace.snapshot-rollback 检查点、快照与回滚

- 未发现需修复问题。
- 实质评价：状态分解 $S(t)=(F,E,X,M)$ 与状态分裂 $S'=(F(t_0),E(t_1),X(t_1),M(t_1))$ 的定义、回滚三条件（停止写入/同一逻辑时刻/处理不可回滚分量）写得很清楚；三层快照边界、20 GiB 工作区全量/增量算例（400 GiB vs 48.5 GiB、62.08 s；每 5 步全量 104 GiB、33.28 s）、SHA-256 碰撞 4.32e-66/4.32e-60、4 GiB/2.2:1 内存快照 1,861.8 MiB/3.72 s 全部复算正确；凭证排除五条策略（引用/短期令牌/加密/恢复轮换/最小化范围）可执行；6 条误区与 4 道自测扎实。与 runtime.snapshot-restore 的三层快照概念有交叉，但边界段明确“执行状态快照机制归 runtime”，无长段复制。

### agt.infra.workspace.git-isolation Git worktree 与分支隔离

- 未发现需修复问题。
- 实质评价：worktree 共享/隔离边界（对象库、分支引用、配置/hooks vs HEAD、索引、工作文件、per-worktree refs）准确；磁盘 $D_{\mathrm{clone}}=n(O+W)$ vs $D_{\mathrm{wt}}=O+nW$、节省比例、12 任务 18 vs 4.8 GiB（73.3%）、创建 3.84 s vs 0.768 s、LFS 10 任务 153.6 s vs 预取 15.36 s 全部复算正确；分支独占、索引锁、共享对象库 GC 并发、子模块/LFS/未跟踪文件、归档-清理顺序、`rm -rf` 与 `git worktree remove` 区别、与沙箱快照/发布流水线衔接都讲透；7 条误区与 4 道自测具体。unit sources 未列正文引用的 `overlayfs-docs`/`firecracker-snapshot-docs`（数据 minor）。

### agt.infra.workspace.lifecycle 临时目录、配额回收与泄漏防护

- [blocker] `src/content/handbook/agents/infra/workspace/lifecycle.md:199,262,289` — 原文 :199：“$2{,}000{,}000\times4\ \text{KiB}=8{,}000{,}000\ \text{KiB}=8\ \text{GiB}$，20 GiB 配额还有 12 GiB 没用上”。复算：$8{,}000{,}000\ \text{KiB}/1{,}048{,}576=7.6294\ \text{GiB}$（约 7.63 GiB），剩余 $20-7.63=12.37\ \text{GiB}$，不是 8 GiB/12 GiB；同一段 :200 的 $16{,}000{,}000\ \text{KiB}=15.26\ \text{GiB}$ 换算正确，说明此处是 KiB/GiB 混用。:262 与 :289 重复了“8 GiB”。→ 三处统一改为约 7.63 GiB（剩余约 12.4 GiB）；自测 3 的要点同步修正。
- [minor] `src/content/handbook/agents/infra/workspace/lifecycle.md:106` — 原文：“容器运行时/cgroup 的存储限制”。cgroup v2 的 `io.max` 只限制带宽/IOPS，不限制磁盘容量；容量配额来自文件系统项目配额、卷大小、tmpfs 大小、容器运行时存储驱动配额（如 overlay2 size）或 Kubernetes ephemeral-storage。→ 建议把“cgroup 的存储限制”改为“容器运行时的存储驱动配额（如 overlay2 的 size 选项）”，并注明 cgroup 只限 IO 带宽/IOPS。
- [minor] `src/content/handbook/agents/infra/workspace/lifecycle.md:148,168` — 伪代码输入 `reason ∈ {success, failure, cancel, timeout}`，但 reconcile 第 16 行调用 `release(reason=ttl)`；`ttl` 不在枚举内。→ 把 `ttl` 加入 reason 枚举，或在输入中单列 `ttl_expired` 触发原因。
- 其余未发现需修复问题。亮点：TTL/续期/幂等清理状态机、Little 定律 180 活跃/70.3 GiB、TTL 2 h 240/93.75 GiB、20% 余量 112.5 GiB、峰值 1.5 倍 168.75 GiB、控制器周期 105.5 GiB、inode 约束（除 8 GiB 换算）、孤儿 7 天 403.2 个/157.5 GiB、稳态 $O^*=a\Delta(1-s)/s$ 0.0632/1.2 与平均 265/720 MiB、上传 12.8 s/51.2 s、删除 100 s/500 s 全部复算正确；7 条误区、指标表与对账伪代码扎实。unit sources 未列正文引用的 `overlayfs-docs`（数据 minor）。

## 3. 主题页发现

### agt.infra.runtime 主题页（`src/content/handbook/agents/infra/runtime.md`）

- 图示：内联 SVG（760×250）解析合法，5 个编号方框与 5 个单元一一对应，箭头连接与下方“共享内核/独立内核”“贯穿约束”“依赖关系”三条说明一致；含 `role="img"`、`<title>`、`<desc>` 与 `aria-labelledby`，`<figcaption>` 为纯文本，无 Markdown/公式。未发现 SVG 结构或图文矛盾。
- 导航与结构：含模块问题与学习目标（5 条）、知识树与 5 个单元的分工表（每行有“回答的问题/边界与不覆盖”）、技术演进位置、先修/关联/岗位路线、学习路线 A/B/C、四类可观察成果、研究前沿 4 组（含 2026 预印本与官方文档，标注证据类型与开放问题）、单元阅读顺序与检查方式、边界提示。链接了全部 5 个单元，另有 `topic:`/`branch:`/`unit:`/`path:`/`story:` 与 19 处 `source:` 链接，全部可解析。不是单元摘要拼接，综合与导航职责明确。
- 问题：[minor] :18、:41、:68、:121 仍按“ptrace/KVM 平台”表述 gVisor 平台层；待 `userspace-kernel` 按 gVisor 2026 官方文档修正后，应同步改为“平台层（KVM/systrap/ptrace）”并补充 systrap 默认/ptrace 弃用说明（与 §2 单元 3 的 major 同源）。[nit] 非空白字符 11,540，超过主题页 3,000–6,000 的目标约一倍；内容质量高，但可精简演进/前沿段以降低阅读负担。数据 minor：`agents.json` 中本主题 `sources` 未列页面引用的 `docker-security`、`kata-containers`。

### agt.infra.workspace 主题页（`src/content/handbook/agents/infra/workspace.md`）

- 图示：内联 SVG（720×150）解析合法，4 个编号方框与 4 个单元对应，连线与正文“空间结构→时间版本→并发隔离→生命周期”一致；含 `role="img"`、`<title>`、`<desc>`、`aria-labelledby`，`<figcaption>` 纯文本。连线无箭头（与 runtime 主题页带 marker 的箭头风格略不一致，属 nit）。
- 导航与结构：含模块问题与学习目标（4 条）、四单元分工表、演进位置、先修/关联/岗位路线、学习路线 A/B/C、四项可观察成果、研究前沿 3 组（工作区快照分层、worktree 边界、配额与回收可观测性）、单元阅读顺序与检查方式。链接全部 4 个单元，另有 `topic:`/`branch:`/`path:`/`story:` 与 12 处 `source:` 链接，全部可解析。不是单元摘要拼接。
- 问题：未发现正文需修复问题。[nit] 非空白字符 6,171，略超 6,000 目标。数据 minor：`agents.json` 中本主题 `sources` 未列页面引用的 `k8s-concepts`；`agents.json` 两个主题的 `status` 仍为 `pending`，而页面 frontmatter 为 `published`，若验收后需同步数据状态请主代理确认。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| agt.infra.runtime.isolation-primitives | 无 | 无 | unit `sources` 未含正文引用的 2026 预印本/指南（数据 minor）；与 hardening 的控制项为概述/详述分工，边界清楚 |
| agt.infra.runtime.container-vs-vm | 无 | 无 | 与 userspace-kernel 的 gVisor 对比有轻度重叠但边界说明清楚；unit `sources` 未列 `firecracker-docs`/`firecracker-snapshot-docs`（数据 minor） |
| agt.infra.runtime.userspace-kernel | 无（按 keypoints 字面） | 无 | keypoint/summary 只提 ptrace/KVM，与 2026 gVisor 官方文档的 systrap 默认/ptrace 弃用不符（major，数据+正文）；unit `sources` 未列正文引用的 `ai-code-sandboxes-2026` 等（数据 minor） |
| agt.infra.runtime.hardening | 无 | 无 | 与 lifecycle 的孤儿/回收为沙箱 vs 工作区分工，无矛盾；unit `sources` 未列 `firecracker-docs`（数据 minor） |
| agt.infra.runtime.snapshot-restore | 无 | 无 | 与 workspace.snapshot-rollback 三层快照概念交叉但边界明确；unit `sources` 未列 `shielded-containers-2026`（数据 minor） |
| agt.infra.workspace.overlay-layout | 无 | 无 | 与 runtime.snapshot-restore 的 overlay/执行状态边界明确；$M(x)$ whiteout 分支 minor；unit `sources` 未列 `gvisor-checkpoint-restore`/`k8s-concepts`（数据 minor） |
| agt.infra.workspace.snapshot-rollback | 无 | 无 | 与 runtime.snapshot-restore 交叉但边界明确；无 |
| agt.infra.workspace.git-isolation | 无 | 无 | 与 runtime 沙箱边界明确；unit `sources` 未列 `overlayfs-docs`/`firecracker-snapshot-docs`（数据 minor） |
| agt.infra.workspace.lifecycle | 无 | 无 | 与 hardening 的孤儿模型假设不同但无矛盾；unit `sources` 未列 `overlayfs-docs`（数据 minor） |

补充核对结果：9 个单元均实质具备九类认知要素（问题动机、定义/假设/符号、推导/机制、手算示例、对比权衡、边界反例、前沿、自测、来源），每单元至少 6 条误区、4–6 道带答案要点的自测、至少 1 个 2026 年来源；所有 `source:`/`unit:`/`topic:`/`branch:`/`path:`/`story:` 链接均可解析；证据类型标注（预印本/同行评议/技术报告/官方文档/项目文档）与 `sources.json` 的 `year`/`venue`/`note` 一致，未发现误标；`ai-code-sandboxes-2026`、`shielded-containers-2026` 等 2024+ 来源确实支撑前沿讨论（并非只挂链接）。数据层建议主代理同步：`agents.json` 中两个主题及其单元的 `sources` 列表补上正文实际引用的来源（至少 runtime 主题补 `docker-security`/`kata-containers`，workspace 主题补 `k8s-concepts`，并逐单元补齐 §2 指出的来源）；`userspace-kernel` 的 keypoint 2/summary 更新为 KVM/systrap/ptrace 并注明 ptrace 弃用；若验收后需要，更新两个主题的 `status`。

## 5. 门禁输出

```text
$ node scripts/check-agents-topic.mjs agt.infra.runtime
count: 0
files: 6 (topic + 5 units), all problems: []
stats: chars 11,373–21,371; cjk 4,180–10,492; formulas 90–180; tables 39–46;
       codeBlocks 1 each; sourceLinks 12–24; internalLinks 16–45

$ node scripts/check-agents-topic.mjs agt.infra.workspace
count: 0
files: 5 (topic + 4 units), all problems: []
stats: chars 5,991–14,198; cjk 2,411–7,340; formulas 76–130; tables 24–41;
       codeBlocks 1 each; sourceLinks 6–15; internalLinks 9–19
```

两个主题门禁均为 `count: 0`，无未解析链接、无 H1/标题公式/占位语/figcaption Markdown/表格裸竖线/证据类型缺失问题。门禁不检查数值复算、来源语义与 frontmatter/数据一致性，上述问题来自人工复核与联网抽查。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/agents/infra/runtime/userspace-kernel.md:112` — 阈值公式分母符号条件写反：$D=(1-\varepsilon)\Delta-\varepsilon c_0\le0$ 时任何 $r$ 都满足预算，不是“无法满足” — 改为“仅 $D>0$ 时有有限上限 $r\le\varepsilon/D$；$D\le0$ 时约束为空”。
2. [blocker] `src/content/handbook/agents/infra/runtime/hardening.md:242` — 表 3 每日扫描“随机时刻漂移概率 约 0.4%”，按正文公式应为 $1-0.97^{1/14}\approx0.22\%$ — 改为“约 0.2%”。
3. [blocker] `src/content/handbook/agents/infra/workspace/lifecycle.md:199,262,289` — $2{,}000{,}000\times4\ \text{KiB}=8{,}000{,}000\ \text{KiB}$ 应为 7.63 GiB（不是 8 GiB），剩余约 12.4 GiB（不是 12 GiB） — 三处统一修正并同步自测 3 要点。
4. [blocker] `src/content/handbook/agents/infra/runtime/container-vs-vm.md:114,193` — 4 vCPU 启动成本 50,000 vCPU·s 占 5 s 任务 10%（非 2.4%）；2.4% 只对应 1 vCPU 启动占总消耗；0.2 s 任务下 1 vCPU 启动为任务计算 62.5%（非“超过”），4 vCPU 才超过 — 拆开 1 vCPU/4 vCPU 场景并写明分母。
5. [major] `src/content/handbook/agents/infra/runtime/userspace-kernel.md:13,20,39,68,169,225-244,261,311`（并同步 `src/content/handbook/agents/infra/runtime.md:18,41,68,121`、`src/content/handbook/agents/infra/runtime/container-vs-vm.md:296`、`agents.json` keypoint/summary、`sources.json` 的 `gvisor-docs` note） — 未提 systrap（2023 年中起默认、SECCOMP_RET_TRAP），仍把已不再支持/计划移除的 ptrace 当作当前选项 — 补 systrap、标注 ptrace 弃用，更新表 2/伪代码/自测/主题页与数据。
6. [major] `src/content/handbook/agents/infra/workspace/overlay-layout.md:166` — 伪代码工件上传条件 `reason ∈ {cancel, timeout, failure}` 排除了 `success`，成功路径会跳过上传并删除 upper，丢失产物 — 改为“若存在需保留工件（无论 reason）”或明确成功路径前置归档。
7. [minor] `src/content/handbook/agents/infra/runtime/userspace-kernel.md:39,68,98,239-243,261` — KVM 平台表述“Sentry 运行在轻量 VM 中 / Sentry 在 guest 内处理”与同单元 :31“gVisor 不是虚拟机”有张力，未体现官方文档的“Sentry 兼任 guest OS 与 VMM、无虚拟化硬件层、保留进程模型、工作负载在 guest ring 3、KVM 用于地址空间隔离与缺页/syscall 拦截” — 按官方措辞改写 KVM 定义/表 2/误区 3，并把“VM 退出/进入”明确为 world switch/地址空间切换的简化模型。
8. [minor] `src/content/handbook/agents/infra/runtime/userspace-kernel.md:219` — 42.5% 应为 42.4%（精确 $2/30$） — 修正数字或写清舍入。
9. [minor] `src/content/handbook/agents/infra/runtime/snapshot-restore.md:90`（对照 :204） — 1.02 s/2.55 与 1.024 s/2.56 不一致 — 统一为 1.024/2.56；:37 把“基线（上一次快照）”改为“基线（首个内存文件）/上一次快照”，并补充 diff 一般需合并、文档标注 developer preview。
10. [minor] `src/content/handbook/agents/infra/workspace/overlay-layout.md:43-48` — $M(x)$ 第一分支把 whiteout 归入 $U(x)$；whiteout 应返回“不存在” — 单列 whiteout 分支。
11. [minor] `src/content/handbook/agents/infra/workspace/lifecycle.md:106,148,168` — “cgroup 的存储限制”不精确（cgroup v2 `io.max` 只限带宽/IOPS） — 改为容器运行时存储驱动配额；伪代码 `reason` 枚举补 `ttl`。
12. [minor] `src/content/handbook/agents/infra/runtime/container-vs-vm.md:159` — 伪代码“需 syscall 兼容 -> 评估 gVisor”与表 2 矛盾 — 改为“能接受兼容性限制 -> 评估 gVisor；需完整 syscall/设备 -> microVM/Kata”。
13. [minor] `src/data/knowledge/domains/agents.json`（主题/单元 `sources`、两个主题 `status`） — 主题/单元 `sources` 列表与正文引用不同步，主题 `status` 为 `pending` 而页面为 `published` — 验收后同步数据，保证知识图谱与页面引用一致。
14. [nit] 篇幅与题量 — 9 个单元非空白字符 13.5k–21.6k（目标 7k–11k）、runtime 主题页 11.5k（目标 3k–6k）；userspace-kernel/hardening/snapshot-restore 自测 6 题（建议 3–5）；workspace 主题页 SVG 连线无箭头 — 后续压缩与统一风格，不影响本次验收。

## 7. 亮点与总体判断

可保留的优质解释/算例：

- `isolation-primitives`：OOM 判据 $W>M$ 的三情况推导与页缓存回收量，CPU 配额/线程份额、UID 映射、seccomp 过滤覆盖率与 5 组手算全部正确；三张对照表把 namespace/cgroup/seccomp/capability/LSM 的“防什么/不防什么”讲透。
- `container-vs-vm`：Firecracker 125 ms/<5 MiB 始终标注 NSDI'20 特定配置；启动占比/盈亏平衡、单槽吞吐、启动 CPU 成本、内存密度与 CVE 暴露窗口模型可复算；2026 六维度框架、Kata 组件与机密容器边界清楚（除 §2 的启动成本口径混用）。
- `hardening`：超时/配额成本上界、孤儿稳态、漂移暴露窗口与扫描频率账本完整；docker.sock 等价宿主 root 的路径、非 root/capability/只读根/LSM/网络默认拒绝/来源验证的基线可执行；误区覆盖全面。
- `snapshot-restore`：full/diff、压缩/零页排除、UFFD 缺页、CoW 内存放大、预热池命中率与 M/M/1 队列、克隆碰撞与 PRNG 复制、VMGenID/vsock/外部副作用边界都讲透；与 workspace.snapshot-rollback 的分工明确。
- `overlay-layout`：copy-up 整文件复制公式与 2 GiB 文件/4 KiB 修改的 524,288 倍写放大、200 会话磁盘账本、whiteout/opaque 与“丢弃 upper 即回滚”的成立条件都扎实；与卷/对象存储/执行状态快照的边界表很有教学价值。
- `snapshot-rollback`：状态分解 $S(t)=(F,E,X,M)$、状态分裂、回滚三条件、三层快照、快照链存储/恢复时间、SHA-256 碰撞与密钥排除策略构成完整框架；算例全部复算正确。
- `git-isolation`：共享/隔离边界、clone vs worktree 磁盘与时间公式、分支独占/索引锁/GC 并发、子模块/LFS/未跟踪文件、归档-清理-发布衔接清楚；`rm -rf` 与 `git worktree remove` 的区别等误区具体。
- `lifecycle`：TTL/续期/幂等状态机、Little 定律容量、inode 与字节双配额、孤儿稳态 $O^*=a\Delta(1-s)/s$、上传校验与删除成本、控制面对账与指标表完整；除 8 GiB 单位错误外算例均正确。
- 两个主题页：SVG 结构合法、图文一致、链接全部单元与相邻主题/路径/主线，学习路线/成果/前沿/边界完整，承担了综合与导航职责，不是单元摘要拼接。

来源与证据：所有 `source:` 链接均可解析；`firecracker-nsdi20`（NSDI 2020，同行评议）、`nist-container-guide`（2017，技术报告）、`ai-code-sandboxes-2026`/`shielded-containers-2026`（2026，预印本）、各 2026 官方文档的标注与 `sources.json` 一致，未发现把同行评议论文写成预印本或相反的情况；2024+ 来源（尤其 2026 预印本与官方文档）确实支撑前沿讨论；未发现无来源的具体厂商性能数字或把预印本排序写成长期结论。

总体判断：**两个主题建议“Pass with fixes”**。内容深度、结构完整性与教学价值均高，门禁全部 `count: 0`；但验收前必须修复 4 个 blocker（`userspace-kernel` 的阈值符号条件、`hardening` 每日漂移概率、`lifecycle` 的 KiB/GiB 换算、`container-vs-vm` 的 1 vCPU/4 vCPU 成本口径混用）与 2 个 major（systrap/ptrace 平台现状、`overlay-layout` 成功路径工件上传逻辑）。其中 gVisor 平台内容是最大的残余风险：不仅正文，`agents.json` 的 keypoint/summary 与主题页/SVG/阅读顺序也需同步，否则修复后仍会留下“ptrace/KVM 两平台”的旧框架；KVM 平台措辞也应按官方文档统一为“Sentry 兼任 guest OS 与 VMM、无虚拟化硬件层、工作负载在 guest ring 3、KVM 做地址空间隔离/缺页拦截”。修复后重新运行 `node scripts/check-agents-topic.mjs agt.infra.runtime` 与 `agt.infra.workspace`，并复核 `userspace-kernel`、`container-vs-vm`、`hardening`、`lifecycle`、`overlay-layout` 的相关算例即可验收。其余残余风险主要是数据同步（`agents.json` sources/status）与篇幅超目标，属非阻断项。

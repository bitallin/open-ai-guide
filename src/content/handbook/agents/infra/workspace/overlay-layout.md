---
uid: agt.infra.workspace.overlay-layout
kind: unit
title: 每会话工作区与 overlay 分层
description: 从多会话共享只读镜像的磁盘与隔离矛盾出发，解释 overlayfs 的 lowerdir、upperdir、mergeddir、copy-up 与 whiteout 语义，并手算每会话差分层的磁盘与启动延迟账本。
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

假设一个 Agent 平台要在同一节点上同时跑 200 个会话，每个会话都需要一套 8 GiB 的根文件系统（Python 工具链、系统库、预置语料）。如果给每个会话完整复制一份，节点要准备 $200\times 8=1600$ GiB；如果让所有会话直接共享同一个可写目录，一个会话删掉 `/usr/bin` 或改坏依赖，其他会话会一起失效，失败后也无法只回滚某一个会话。更棘手的是，Agent 会在运行中写入日志、下载模型、改配置，这些写入往往只占镜像的很小一部分，却决定了会话结束时要清理多少数据、失败时能恢复到哪里。

容器镜像天然是分层的：基础系统、运行时、依赖、应用代码各占一层，层内容只读且可复用。overlayfs 把这种“只读层堆叠 + 每会话可写差分层”的思路落到文件系统：多个会话共享同一组只读 lowerdir，各自挂载一个独立的 upperdir 记录写入，mergeddir 提供合并后的统一视图。会话结束时丢弃 upperdir，共享镜像不受影响；会话失败时丢弃 upperdir 再挂载一次，就回到初始状态。本单元回答：这三个目录各自负责什么？第一次写文件时发生的 copy-up 为什么会影响大文件与启动延迟？删除下层文件为什么不是真的删除？只读依赖层如何叠加而避免复制？overlay 与卷、对象存储快照、VM 快照是什么关系？

学完本单元，你应能：

1. 说明 lowerdir、upperdir、workdir、mergeddir 的职责、挂载约束与查找顺序。
2. 推导 copy-up 的整文件复制成本，解释为什么写 4 KiB 也可能复制 2 GiB，并估算启动延迟。
3. 解释 whiteout 与 opaque 目录如何隐藏下层文件，以及“丢弃 upperdir 即回滚”的成立条件。
4. 计算共享只读层与每会话差分层相对完整复制的磁盘占用与节省比例。
5. 说明 overlay 与挂载卷、对象存储版本、Firecracker/gVisor 执行状态快照的边界，并列出需要实测的指标。

## 先修与直觉

先修是 [操作系统、内存与并发](topic:fnd.eng.os) 中的文件系统、挂载命名空间与 inode 概念，以及 [沙箱、容器与执行环境](topic:agt.infra.runtime) 中“容器共享宿主内核”的隔离边界。若对挂载点、路径解析与文件描述符还不熟悉，先读 [文件系统、I/O、mmap 与性能剖析](unit:fnd.eng.os.io-fs-perf)。

直觉上，把 overlay 想成“一本印刷好的书 + 一叠透明便签”：

- **lowerdir** 是印刷好的书页：所有会话看到同一份内容，任何人都不应该在上面写字。多个只读层可以按优先级叠起来，像正文、附录、勘误表。
- **upperdir** 是每个会话自己的一叠便签：第一次要在某页上写字时，先把那一页整页复印到便签上，再在复印件上改；之后都改复印件。
- **mergeddir** 是把书页与便签按优先级叠在一起后“看起来像一本书”的视图：有便签的页用便签，没有便签的页用原书。
- **whiteout** 是在便签上贴一张“此页作废”的标记：合并视图里看不到原书那一页，但原书并没有被撕掉。
- **workdir** 是 overlayfs 自己用来做原子替换等内部操作的暂存区，必须与 upperdir 在同一文件系统且为空。

这个直觉有三条边界。第一，overlayfs 只是**合并视图**，不提供安全隔离：它不阻止进程访问宿主、不限制系统调用、不做权限收缩；真正的隔离依赖命名空间、capabilities、seccomp 与只读挂载（见 [隔离原语](unit:agt.infra.runtime.isolation-primitives)）。第二，copy-up 是**文件粒度**而不是块粒度：改一个字节通常也要复制整个文件，和 qcow2/reflink 的块级写时复制不同。第三，丢弃 upperdir 只能回滚**文件系统视图**，不能回滚进程内存、已打开的文件描述符、数据库事务或外部 API 副作用；这些边界在本主题第 2 单元展开。

## 定义、符号与假设

**定义（overlay 挂载）**：给定只读层集合 $R_1,\dots,R_L$（按优先级从高到低）、可写目录 $U$、空暂存目录 $W$ 与挂载点 $M$，overlayfs 在 $M$ 提供合并视图：
$$
M(x)=\begin{cases}
\text{不存在}, & \text{若 } x \text{ 在 } U \text{ 中为 whiteout},\\
U(x), & \text{若 } x \text{ 在 } U \text{ 中存在且非 whiteout},\\
R_i(x), & \text{否则取优先级最高的、包含 } x \text{ 的 } R_i,\\
\text{不存在}, & \text{否则}.
\end{cases}
$$
这里 whiteout 是 $U$ 中的特殊标记，使合并视图把下层同名项视为已删除。实际内核实现还会处理 opaque 目录、重命名与 xattr 等细节，但“上层优先、删除用标记、读取不复制”是核心语义。

**定义（copy-up）**：当对下层文件 $f$ 执行写打开、修改元数据（如 `chmod`、`chown`）或某些需要写入的操作时，overlayfs 把 $f$ 的内容复制到 upperdir 的对应路径，之后的读写都落到 upperdir。若只是只读打开，不发生 copy-up。

**定义（whiteout 与 opaque 目录）**：删除下层文件 $f$ 时，upperdir 中写入一个 whiteout 标记，合并视图因此不再显示 $f$；删除下层目录时，用 whiteout 与/或 opaque 标记阻止下层目录内容透出。whiteout 不是普通空文件，它通常是主次设备号均为 0 的字符设备节点，复制 upperdir 时必须保留其类型。

| 符号 | 含义 | 单位/约定 |
| --- | --- | --- |
| $L$ | 只读 lower 层数量 | 层 |
| $S_{\mathrm{img}}$ | 共享只读镜像/依赖层总大小 | GiB |
| $N$ | 并发会话数 | 个 |
| $W$ | 每个会话写入并驻留 upperdir 的数据量 | GiB/会话 |
| $D(S)$ | 会话 $S$ 中发生 copy-up 的文件集合 | 集合 |
| $\lvert f\rvert$ | 文件 $f$ 的大小 | MiB |
| $B_r,B_w$ | 存储读、写有效吞吐 | MiB/s |
| $\Delta$ | 对文件实际修改的字节数 | KiB |
| $U(S)$ | 会话 $S$ 的 upperdir 占用 | MiB |

**假设与口径**：共享 lower 层在会话期间保持只读且不被外部修改；每会话只有一个 upperdir；copy-up 按整个文件复制（不启用只把元数据搬到上层的 metacopy 优化，或虽启用但数据写入时仍触发整文件复制）；吞吐数字是示意值，实际以节点存储与文件系统实测为准。不同内核版本、文件系统（ext4、XFS、网络文件系统）对 copy-up、whiteout 与并发挂载的支持存在差异，生产平台需要验证。

## 推导、原理与机制

### 三个目录的职责与挂载约束

lowerdir 可以是一个目录，也可以是冒号分隔的多个目录；多个只读层按优先级叠加，查找时从高优先级层向低优先级层进行。upperdir 必须可写，且与 workdir 位于同一文件系统；workdir 必须是空目录，供 overlayfs 在 rename、copy-up 等操作中做原子替换。mergeddir 是挂载点，进程看到的是它，而不是任何单个层。这个分工带来三个直接后果：

1. **共享层的写入不会落到共享存储**：任何修改都先复制到 upperdir，lowerdir 只被读取。因此镜像层可以放在只读卷、只读挂载甚至共享的镜像缓存上。
2. **每会话的可写状态集中在 upperdir**：备份、配额、清理、审计都只需针对 upperdir（以及挂载进来的卷），不需要扫描整个根文件系统。
3. **路径解析多了一层查找**：每次访问要先看 upperdir，再按优先级查 lower 层，元数据查找成本随层数 $L$ 增长；层数过多会增加目录遍历与 `stat` 开销，通常把依赖按“基础系统 / 运行时 / 应用”控制在少数几层。

挂载失败、upperdir 与 workdir 不在同一文件系统、workdir 非空、lower 层缺失，都会导致会话无法启动。平台应把“创建目录、校验、挂载”做成幂等步骤：同一个 session_id 重复调用时返回已有挂载或明确的已释放状态，而不是重复挂载。

### copy-up：首次写入的整文件复制与成本推导

设文件 $f$ 大小为 $\lvert f\rvert$，节点读吞吐为 $B_r$、写吞吐为 $B_w$。忽略元数据与调度开销，首次写入触发的 copy-up 需要把整个文件从 lower 读出、写入 upper，耗时为
$$
T_{\mathrm{cu}}(f)=\frac{\lvert f\rvert}{B_r}+\frac{\lvert f\rvert}{B_w}.
$$
若读写吞吐近似相同为 $B$，则 $T_{\mathrm{cu}}(f)\approx 2\lvert f\rvert/B$。若一次只修改 $\Delta$ 字节，写放大倍数为
$$
A(f,\Delta)=\frac{\lvert f\rvert}{\Delta}.
$$
这两个式子说明：copy-up 的成本由**文件大小**决定，而不是由修改量决定。写 4 KiB 到 2 GiB 的日志文件，仍然要复制 2 GiB；写放大可达 $2\,\text{GiB}/4\,\text{KiB}=524{,}288$ 倍。只有把整个文件复制到 upper 后，后续写入才是“只写修改部分”。因此大文件（模型权重、数据库文件、日志归档、虚拟磁盘镜像）应尽量放在挂载卷或对象存储上，而不是 overlay 的 lower 层；如果必须放在 lower 层，应避免在会话中对它做追加写，或者改用块级写时复制的卷。

copy-up 不仅影响写入延迟，也影响**启动延迟**：如果 Agent 启动脚本会 `chmod`、`touch`、追加日志或重写配置文件，而这些文件位于只读镜像的大文件中，启动阶段就会串行触发多次整文件复制。设启动时会触发 copy-up 的文件集合为 $D$，基线启动时间为 $T_{\mathrm{base}}$，则
$$
T_{\mathrm{start}}=T_{\mathrm{base}}+\sum_{f\in D}T_{\mathrm{cu}}(f)+T_{\mathrm{meta}},
$$
其中 $T_{\mathrm{meta}}$ 是挂载、目录创建、文件系统日志与 fsync 等开销。这个模型是**下界**：实际还要加上并发 I/O 争用、元数据锁、首次页缓存缺失与存储抖动，所以 copy-up 对启动延迟的影响必须用真实镜像与真实存储实测 P50/P95，而不是只按吞吐估算。

### whiteout、opaque 目录与完整回滚

删除下层文件 $f$ 时，overlayfs 不会修改 lower 层，而是在 upperdir 写入 whiteout。合并视图看到 whiteout 后把 $f$ 当作不存在；之后若在会话中重新创建同名文件，新文件位于 upper，优先级高于 whiteout 与下层，视图显示新内容。删除下层目录时，内核用 whiteout 与 opaque 标记组合隐藏整个目录，防止下层内容继续透出。

由此得到“**丢弃 upperdir 即完整回滚**”的准确表述：如果会话的所有文件系统修改都只发生在 upperdir，且没有外部进程继续持有指向 upper 中已删除 inode 的文件描述符、没有未刷盘的 mmap、没有挂载卷或数据库参与，那么卸载 mergeddir、删除 upperdir、用同一组 lowerdir 重新挂载，就能得到与初始 lower 层完全一致的视图。成立条件被破坏时会发生：

- 进程仍打开 upper 中的文件：删除目录后文件描述符仍指向旧 inode，进程继续写已 unlink 的文件，磁盘空间要等进程退出才释放；
- 有 bind mount 或卷挂载：卷上的写入不在 upperdir 中，丢弃 upper 不会回滚卷；
- 有外部副作用：发送的邮件、写入的数据库、调用的支付 API 不会被文件系统回滚；
- upper 中存在需要保留的工件：直接丢弃会丢失用户产物，必须先上传或归档（见 [临时目录、配额回收与泄漏防护](unit:agt.infra.workspace.lifecycle)）。

因此“回滚”流程必须先停止相关进程、关闭连接，再处理 upper 与卷，最后重建进程；只替换磁盘文件而不重启进程，往往导致进程继续使用旧文件描述符或旧内存状态。这个跨层一致性问题在 [检查点、快照与回滚](unit:agt.infra.workspace.snapshot-rollback) 中系统展开。

### 只读依赖层叠加与磁盘账本

把工具链、语料、模型权重等做成额外的只读 lower 层，可以避免把它们复制进每个会话。设共享只读层总大小为 $S_{\mathrm{img}}$，每个会话写入并驻留 upperdir 的数据量为 $W$，会话数为 $N$。完整复制方案需要
$$
C_{\mathrm{copy}}=N\left(S_{\mathrm{img}}+W\right),
$$
而共享 lower + 独立 upper 方案需要
$$
C_{\mathrm{overlay}}=S_{\mathrm{img}}+NW,
$$
节省比例为
$$
\eta=1-\frac{S_{\mathrm{img}}+NW}{N\left(S_{\mathrm{img}}+W\right)}.
$$
当 $S_{\mathrm{img}}\gg W$ 且 $N>1$ 时，$\eta$ 接近 $1-1/N$，共享层越大、会话越多，收益越明显。但这里有两个容易被忽略的成本：

1. **每会话仍要复制被修改的整个文件**：$W$ 不是“实际修改字节数”，而是“被修改文件的大小之和”。如果每个会话都 `chmod` 一个 500 MiB 的依赖目录，$W$ 会迅速接近 $S_{\mathrm{img}}$。
2. **共享层本身的存储与缓存**：lower 层虽然不复制，但仍占用节点上的只读镜像缓存；多个节点需要拉取镜像，镜像分发与 GC 是另一套成本。层数越多，挂载与路径查找越复杂，镜像构建也越难复用。

依赖层应按“变更频率”排序：变化最慢的放底层（基础系统），变化最快的放高层（任务专属依赖）；更新某个层时，新增一个只读层或重建镜像，而不是修改已有层，以免正在运行的会话看到半更新的内容。

### 与卷、对象存储快照及执行状态快照的关系

overlay 的 upperdir 只是**目录级差异**，不是完整快照，也不覆盖所有状态：

| 状态载体 | 是否在 upperdir 中 | 回滚方式 | 与 overlay 的关系 |
| --- | --- | --- | --- |
| 根文件系统写入 | 是 | 丢弃 upperdir | 本单元核心 |
| 挂载卷（bind mount/volume） | 否，绕过 overlay | 卷快照或备份 | 必须单独快照，不能靠丢弃 upper |
| 对象存储 | 否 | 版本管理/生命周期 | 与文件系统无自动一致性 |
| 进程内存与寄存器 | 否 | VM/进程检查点 | 需 Firecracker/gVisor 等执行状态快照 |
| 数据库事务 | 否 | 事务回滚/备份 | 文件快照不等于事务一致 |

[Firecracker Snapshotting](source:firecracker-snapshot-docs)（官方文档，2026-12-25 访问）保存的是 microVM 的 CPU/设备状态与内存镜像，支持 full 与 diff 快照、UFFD 与 SharedMemfd 内存后端，恢复时需处理 VMGenID 与 vsock 连接；它不会替你保存或回滚 overlay upperdir 的目录语义。反过来，丢弃 upperdir 也不会恢复进程内存。平台级快照（例如 [Daytona 文档](source:daytona-docs)，官方文档，2026-12-25 访问，所述快照与预热池能力）通常把文件系统快照与沙箱镜像/执行状态组合起来，但组合时仍要明确“哪些目录在 upper、哪些在卷、哪些在内存”，否则会出现文件回到过去而进程仍在未来的状态分裂。

### 伪代码：会话挂载、写入与回收

```text
输入: session_id, lower[0..L-1] (只读), node_root, quota_bytes
输出: merged 挂载点与状态; 回收结果
状态: CREATED → MOUNTED → RELEASED / ORPHAN / FAILED
幂等键: session_id（同一会话只允许一个活动 upperdir）
1  若 state[session_id] == MOUNTED: 返回已有 merged（幂等）
2  若 state[session_id] == RELEASED: 返回 ALREADY_RELEASED（幂等）
3  upper = node_root/sessions/<session_id>/upper
4  work  = node_root/sessions/<session_id>/work
5  merged= node_root/sessions/<session_id>/merged
6  创建 upper/work/merged；校验 upper 与 work 同文件系统且 work 为空
7  校验 lower 层均为只读挂载；否则 FAILED（防止共享层被改写）
8  mount -t overlay overlay \
     -o lowerdir=lower[0]:...:lower[L-1],upperdir=upper,workdir=work merged
9  若 mount 失败: 记录 errno，保留现场，状态 FAILED（可重试，不删除现场）
10 状态 = MOUNTED；记录 quota 事件；运行 Agent 工具
11 on stop(reason):
12   若存在需保留工件（无论 reason；成功路径同样先上传校验）:
13       先执行工件上传与哈希校验；失败则保留 upper 并转 ORPHAN（见第 4 单元）
14   umount merged；若 EBUSY: 终止占用进程，重试最多 3 次；仍失败 → ORPHAN
15   删除 upper、work、merged（已删除则跳过；删除失败 → ORPHAN）
16   状态 = RELEASED；释放配额；返回 OK
复杂度: 查找 O(L)；copy-up O(|f|)；回收 O(|upper| + |work|)；空间 O(|upper|)
异常: lower 被误写、work 非空、umount 忙、删除失败、重复 stop 调用均须有明确状态与重试/扫描路径
```

## 手算示例：磁盘、copy-up 与启动延迟

以下数字均为示意算例，吞吐与文件大小是为了展示数量级，不来自具体产品实测。

### 示例一：200 会话共享 8 GiB 镜像

设 $S_{\mathrm{img}}=8$ GiB，$N=200$，每个会话写入并驻留 upperdir 的数据量 $W=0.3$ GiB。完整复制方案：
$$
C_{\mathrm{copy}}=200\times(8+0.3)=1660\ \text{GiB}.
$$
共享 lower + 独立 upper 方案：
$$
C_{\mathrm{overlay}}=8+200\times 0.3=68\ \text{GiB}.
$$
节省 $1660-68=1592$ GiB，节省比例 $1592/1660\approx 95.9\%$，总占用约为完整复制的 $1660/68\approx 24.4$ 分之一。注意这里的 $W=0.3$ GiB 是“被写入文件的总大小”，如果某个会话只是 `touch` 了 100 个 1 MiB 的依赖文件，upperdir 也会增加约 100 MiB，而不是几百字节。

### 示例二：写 4 KiB 到 2 GiB 文件

设文件大小 $\lvert f\rvert=2048$ MiB，实际修改 $\Delta=4$ KiB，存储读写吞吐均为 $B=500$ MiB/s。copy-up 需要读 2048 MiB、写 2048 MiB，共 4096 MiB：
$$
T_{\mathrm{cu}}(f)=\frac{2048}{500}+\frac{2048}{500}=4.096+4.096=8.192\ \text{s}.
$$
写放大为 $2048\ \text{MiB}/4\ \text{KiB}=2{,}097{,}152\ \text{KiB}/4\ \text{KiB}=524{,}288$ 倍。若存储吞吐为 2000 MiB/s，时间降为 $4096/2000=2.048$ s，仍然远大于写 4 KiB 本身的毫秒级开销。若这个 2 GiB 文件放在卷上，则写入只修改 4 KiB 对应的块（取决于卷/文件系统），不会触发整文件复制——这就是“大文件不要放 lower 层做写”的定量理由。

### 示例三：启动阶段多次 copy-up

设启动脚本会修改三个位于 lower 层的大文件：2 GiB、1 GiB 与 512 MiB，总大小 $2048+1024+512=3584$ MiB。按读写各一次、吞吐 500 MiB/s：
$$
T_{\mathrm{cu,total}}=\frac{2\times 3584}{500}=\frac{7168}{500}=14.336\ \text{s}.
$$
如果基线启动（挂载、进程拉起、健康检查）为 2 s，则启动时间至少约 16.3 s；若三个文件并发 copy-up 且存储能跑满，墙钟时间受总带宽约束仍约为 14.3 s，但会与镜像读取、日志写入争用带宽。实际 P95 可能更高，因为首次访问还要触发元数据查找、页缓存缺失与文件系统日志提交。平台应把“启动阶段会写的大文件”移出 lower 层、改为卷挂载，或预先在镜像构建阶段生成小文件/符号链接，并通过实测对比“冷启动/热启动”“本地 NVMe/网络存储”的 P50/P95 延迟。

## 对比、变体与权衡

表 1 比较每会话工作区的几种实现方式。选择哪一种，取决于写入量、文件大小、隔离需求与回滚粒度。

| 方案 | 磁盘占用 | 首次写入延迟 | 回滚粒度 | 适用条件与主要代价 |
| --- | --- | --- | --- | --- |
| 每会话完整复制镜像 | $N(S_{\mathrm{img}}+W)$ | 低（本地文件） | 整份副本 | 会话少、镜像小；复制与镜像分发成本高 |
| overlay lower + 每会话 upper | $S_{\mathrm{img}}+NW$ | 大文件 copy-up 高 | 丢弃 upperdir | 多会话共享镜像；受文件粒度 copy-up 与 lower 只读约束 |
| 只读 lower + 挂载卷存放大文件 | 共享层 + 卷配额 | 低（卷内写时复制） | 卷快照/丢弃卷 | 数据库、模型权重、日志；需单独管理卷生命周期 |
| 块设备写时复制快照（如 qcow2/reflink） | 共享基镜像 + 块级差异 | 块级，通常低于整文件复制 | 丢弃差异盘 | 需要块设备/存储支持；与容器文件系统集成复杂 |
| VM/进程执行状态快照 | 内存 + 设备状态 | 恢复可毫秒级，但需加载内存 | 内存+文件需组合 | 预热池/fork；快照携带密钥、网络与时钟状态 |

表 2 给出 overlay 方案的主要失效模式与检查点。

| 失效模式 | 触发条件 | 现象 | 检查/缓解 |
| --- | --- | --- | --- |
| 大文件 copy-up 拖慢启动 | 启动脚本修改 lower 中的大文件 | 首次写入延迟数秒到数十秒 | 大文件放卷；监控首次写延迟；镜像预生成小文件 |
| 共享层被污染 | lower 目录实际可写或被外部修改 | 多会话同时看到错误内容 | lower 只读挂载/只读卷；镜像摘要校验 |
| upper 无限增长 | Agent 下载缓存、递归生成文件 | 节点磁盘或 inode 耗尽 | 配额、TTL、缓存重定向到卷（见第 4 单元） |
| 回滚不完整 | 有卷、进程、数据库或外部副作用 | 文件回滚但服务状态不一致 | 三层快照与进程重建（见第 2 单元） |
| 删除未释放空间 | 进程仍持有已删除文件描述符 | `df` 不降、`lsof` 显示 deleted | 停止进程后再卸载/删除；孤儿扫描 |

## 误区、反例与失效条件

1. **误区：用了 overlay 就有了隔离。** overlayfs 只是把多个目录合成一个视图，进程仍共享宿主内核，能看到的设备、网络、其他挂载与权限取决于命名空间、capabilities、seccomp 与挂载配置。没有这些边界，Agent 仍可读写宿主路径或攻击内核；overlay 只解决“写到哪里、如何回滚”，不解决“能不能做”。反例：把宿主根目录作为 lower 挂载进容器，容器内 `rm` 被 whiteout 隐藏，但容器仍可通过挂载的设备或未限制的路径访问宿主。
2. **误区：写 1 字节只占 1 字节。** 默认 copy-up 是整文件复制；只有元数据修改可能使用 metacopy 优化，数据写入仍要复制数据。反例：在 10 GiB 的 SQLite 数据库文件上执行一次 `chmod` 或写一行，upperdir 立刻增加约 10 GiB，节点磁盘告警。
3. **误区：删除下层文件会释放 lower 层空间。** lower 层只读，删除只是在 upper 写 whiteout；lower 空间仍被镜像占用。反例：Agent 删除镜像中的大语料后以为磁盘下降，实际 `du` 显示 upper 只增加了几 KB whiteout，而镜像层仍占原空间。
4. **误区：upperdir 就是一份完整快照。** upperdir 只记录差异，离开同一组 lower 层就无法还原；如果 lower 层被更新或删除，旧 upper 可能失效或产生不可预测的合并结果。反例：平台升级镜像后把旧会话的 upper 挂到新 lower 上，被修改文件仍用旧 upper，未修改文件却变成新版本，测试通过但运行语义已经漂移。
5. **误区：copy-up 是异步的，所以不影响启动延迟。** 首次写打开会同步触发复制，后续 `write` 才落到 upper；复制期间进程阻塞在 `open` 或写入路径上。反例：启动脚本 `chmod` 一个 2 GiB 文件，健康检查在 5 s 超时，服务被误判为启动失败。
6. **误区：共享 lower 层可以随便改，反正有 upper。** 若 lower 目录本身可写，任何绕过 overlay 的进程（或同一节点上的其他容器）都能修改它，所有会话的“初始状态”都会变化。平台必须把 lower 放在只读挂载或只读卷上，并用内容摘要固定版本。

## 研究前沿与开放问题

本单元的来源均为**官方文档**（2026-12-25 访问），不是同行评议论文或预印本，因此下面的机制描述是文档语义，性能数字需要实测。前沿集中在三处：

- **overlay 语义的工程边界**：[Overlay Filesystem](source:overlayfs-docs) 给出 lower/upper/merged、copy-up、whiteout 与 workdir 的语义；文档同时说明多个 lower 层可叠加、upper 与 workdir 必须同文件系统等约束。争议与缺口不在“能不能用”，而在**大规模会话下 copy-up 的尾延迟**：大文件首次写、并发 copy-up 与存储带宽争用缺少公开的统一基准，平台需要按自己的镜像与存储测 P95。
- **文件系统快照与执行状态快照的组合**：[Firecracker Snapshotting](source:firecracker-snapshot-docs) 提供 full/diff 快照、UFFD/SharedMemfd 内存后端、VMGenID 与 vsock 重置，[gVisor Checkpoint/Restore](source:gvisor-checkpoint-restore) 提供沙箱检查点、压缩与零页排除、后台恢复及 Docker 网络/时钟兼容性限制；[Daytona 文档](source:daytona-docs) 把快照与预热池做成平台能力。争议在于 **overlay upperdir、卷、对象存储与内存快照之间没有统一一致性协议**：文件回到过去而内存/连接仍在未来，或卷回滚而 upper 不回滚，都会产生状态分裂。
- **只读依赖层与镜像分发**：把工具链与语料做成只读层能降低每会话磁盘，但镜像层数、分发带宽、节点缓存与 GC 策略会影响启动与成本；层数增加还会拉长路径查找。开放问题：如何在“层复用/镜像体积/查找深度”之间做自动分层；如何在不复制大文件的前提下支持追加写；如何验证共享 lower 层在运行期未被篡改。

开放问题还包括：copy-up 延迟与文件大小、并发度、存储介质的定量关系；whiteout/opaque 标记在跨节点复制 upper 时的可移植性；快照克隆场景下 lower 层与 upper 层的租户隔离；以及用真实 Agent 轨迹统计“被修改文件大小分布”来预测 upperdir 占用。

## 自测与面试追问

以下 4 题用于自测，不是企业真题。

**1. 概念：lowerdir、upperdir、workdir、mergeddir 各做什么？为什么 workdir 必须与 upperdir 在同一文件系统且为空？**
要点：lower 是只读镜像/依赖层，upper 是每会话可写差异层，merged 是合并视图，workdir 是 overlayfs 内部原子替换的暂存区。workdir 必须与 upper 同文件系统，因为 rename/原子替换不能跨文件系统；必须为空，否则会与内部文件冲突。lower 在挂载期间必须保持只读。

**2. 计算：200 个会话共享 8 GiB 镜像，每个会话写入 0.3 GiB，完整复制与 overlay 各占多少磁盘？节省比例多少？**
要点：完整复制 $200\times(8+0.3)=1660$ GiB；overlay $8+200\times0.3=68$ GiB；节省 1592 GiB，约 95.9%，总占用约为完整复制的 1/24.4。前提是每个会话的写入都落在 upperdir、lower 层保持只读且没有卷。

**3. 计算：修改一个 2 GiB 文件中的 4 KiB，存储吞吐 500 MiB/s，copy-up 需要多久？写放大多少？若该文件在卷上呢？**
要点：copy-up 读 2048 MiB、写 2048 MiB，共 4096 MiB，约 8.192 s；写放大 $2048\ \text{MiB}/4\ \text{KiB}=524{,}288$ 倍。文件在卷上时，写入只落到卷对应的块/文件，不经过 overlay copy-up，延迟与放大取决于卷的文件系统与快照机制。

**4. 诊断：平台回滚了一个会话的 upperdir 后，Agent 仍能读到旧文件内容并继续写日志，为什么？**
要点：进程仍持有指向已删除/旧 upper 文件的文件描述符或 mmap，删除目录不会终止进程，也不会让已打开 inode 立即释放；需要先停止进程、关闭连接，再丢弃/重建 upper 并重启进程。若文件在卷或外部存储上，丢弃 upper 也不会回滚它；还需检查卷、数据库与外部副作用。

## 参考资料

- [Overlay Filesystem](source:overlayfs-docs)：官方文档（Linux Kernel Documentation，2026-12-25 访问）；lower/upper/merged、copy-up、whiteout 与 workdir 语义；本单元核心来源。
- [Firecracker Snapshotting](source:firecracker-snapshot-docs)：官方文档（2026-12-25 访问）；microVM 快照/恢复、full/diff、UFFD 与 SharedMemfd、VMGenID 与 vsock 重置；用于说明执行状态快照与文件系统快照的边界。
- [Daytona Documentation](source:daytona-docs)：官方文档（2026-12-25 访问）；沙箱快照、预热池与持久化能力；用于说明平台如何组合工作区与执行状态。
- [gVisor Checkpoint/Restore](source:gvisor-checkpoint-restore)：官方文档（2026-12-25 访问）；沙箱检查点/恢复、压缩、零页排除与兼容性限制；用于说明进程级快照的边界。
- [Kubernetes Documentation: Concepts](source:k8s-concepts)：官方文档（2026-12-25 访问）；资源配额与命名空间；用于理解工作区配额与控制面背景。

## 覆盖检查与边界

本单元覆盖简报的全部要点：① lowerdir 只读镜像层、upperdir 可写差分层、mergeddir 合并视图的职责与 workdir 约束；② copy-up 在首次修改时整文件复制到 upper，影响大文件写入与启动延迟，并给出成本公式与手算；③ whiteout 标记删除、opaque 目录与“回收上层即回滚”的成立条件；④ 可叠加只读依赖层（工具链、语料）而不复制到每个会话，并给出磁盘账本；⑤ overlay 层与卷/对象存储快照、Firecracker/gVisor 执行状态快照的关系，以及 copy-up 对启动延迟影响需实测的结论。另含 200 会话磁盘算例、2 GiB 文件 copy-up 算例、启动多文件算例、两张对比表、伪代码、六条误区与四道自测题。

边界：本单元不展开命名空间、cgroup、seccomp 与 microVM 的隔离原理，这些归 [沙箱、容器与执行环境](topic:agt.infra.runtime) 与 [隔离原语](unit:agt.infra.runtime.isolation-primitives)；不讨论快照一致性、内容哈希与回滚流程，归 [检查点、快照与回滚](unit:agt.infra.workspace.snapshot-rollback)；不讨论 git 工作树与分支隔离，归 [Git worktree 与分支隔离](unit:agt.infra.workspace.git-isolation)；不讨论 TTL、磁盘/inode 配额、工件上传的完整流程与孤儿扫描，归 [临时目录、配额回收与泄漏防护](unit:agt.infra.workspace.lifecycle)。卷与对象存储的块级快照实现、镜像构建流水线与分布式存储细节不在本单元范围；它们只作为 overlay 的外部状态被引用。

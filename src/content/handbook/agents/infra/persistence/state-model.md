---
uid: agt.infra.persistence.state-model
kind: unit
title: 状态存储与核心数据模型
description: 从长任务崩溃后进度丢失出发，设计 run/task/step/artifact 关系模型、状态机与乐观并发，并比较 SQLite WAL 与 PostgreSQL 的一致性边界。
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

一个编码 Agent 连续工作 47 分钟，执行了 120 多个步骤：读仓库、改文件、跑测试、请求人工确认。调度系统在它调用第 73 个工具时驱逐了进程。重启后如果系统只记得用户最初的请求，Agent 只能从头再来：重复读文件、重复改代码，甚至重复发出已经成功的通知；如果系统把所有内容都塞进一个 JSON 文件，两个 worker 同时写就会互相覆盖；如果只记录“任务完成了没有”，又无法回答“卡在哪一步、重试了几次、哪个工件对应哪次输出”。

本单元回答三个问题：**Agent 运行应该被抽象成哪些持久实体？这些实体如何用状态机与版本号安全迁移？在单机 SQLite 与多写者 PostgreSQL 之间如何取舍，工件又该如何存放？** 这是整个「状态存储与事件日志」主题的入口：先把“状态长什么样”定义清楚，后续单元才谈得上事件溯源、检查点、一致性边界与持久执行。

学完本单元，你应能：

1. 设计 `run`、`task`、`step`、`artifact` 关系模型，显式记录输入、输出、状态与重试次数，并写出不变量。
2. 用条件更新与版本号实现乐观并发，解释“读—改—写”为何会丢失更新、条件更新为何能防止并发覆盖。
3. 推导 SQLite WAL 的单写者吞吐与自动检查点周期，解释多读一写、崩溃恢复与 `SQLITE_BUSY` 的边界。
4. 说明敏感工件为什么不直接入库，并估算内联大对象与“对象存储引用 + 校验哈希”的存储与 WAL 放大差异。
5. 把 LangGraph 的 thread/checkpoint 状态模型映射到 run/task/step 关系表，并指出命名冲突与职责边界。

## 先修与直觉

先修是 [网络、数据库与分布式基础](topic:fnd.eng.networks)（事务、隔离级别、复制与对象存储的基本概念）与 [持久化、幂等与故障恢复](topic:agt.harness.recovery)（为什么长任务需要状态持久化、恢复时外部副作用为何危险）。队列与租约的调度语义见 [队列、租约、并发与配额](topic:agt.infra.scheduling)；文件系统与工作区快照见 [文件系统、工作区与版本](topic:agt.infra.workspace)。本单元只定义存储模型与数据库写入原语，不展开重试策略、幂等键设计或事件流。

直觉上，状态库像一间实验室的**记录本加样品柜**：记录本按“课题（run）—子任务（task）—实验步骤（step）”记录每一步的输入、输出、状态与失败次数；样品柜存放体积大的原始数据与产物，记录本只写样品编号、哈希和位置。乐观并发则像记录本每页印着版本号：只有拿着当前版本号的人才能改这一页，别人改过之后旧版本号就失效，必须重新读取再决定。

这个直觉有三条边界。第一，**记录本不是执行器**：它记录“应该做什么、已经做了什么”，不负责决定哪个 worker 现在可以执行；认领与租约属于调度与一致性边界（见 [队列、租约、并发与配额](topic:agt.infra.scheduling) 与 [并发控制、一致性边界与恢复](unit:agt.infra.persistence.consistency-recovery)）。第二，**记录本不是流水账**：本单元存的是“当前状态 + 版本号”，每次变化覆盖旧值；不可变的事件流与重放是下一单元 [事件日志与事件溯源](unit:agt.infra.persistence.event-log) 的主题。第三，**记录本不保存外部世界**：文件系统改动、支付是否到账、消息是否送达都不在数据库事务里；这些副作用需要幂等键、检查点与对账，见 [检查点与幂等键](unit:agt.infra.persistence.checkpoint-idempotency)。

## 定义、符号与假设

**定义（四类实体）**：

- `run`：一次顶层任务的执行实例，承载租户、预算、总状态与审计边界。关键字段包括 `id`、`tenant_id`、`status`、`input_ref`、`budget_tokens`、`created_at`、`version`。
- `task`：可独立调度与重试的工作单元，可形成父子树（`parent_task_id`）。关键字段包括 `id`、`run_id`、`status`、`attempt`、`max_attempts`、`input_ref`、`output_ref`、`lease_owner`、`lease_expires_at`、`version`。
- `step`：`task` 内一次原子动作（模型调用、工具调用、等待人工、等待定时器）。关键字段包括 `id`、`task_id`、`seq`、`kind`、`status`、`attempt`、`idempotency_key`、`input_ref`、`output_ref`、`error_code`、`started_at`、`finished_at`、`version`。
- `artifact`：输入、输出或中间产物，内容不可变。关键字段包括 `id`、`run_id`、`uri`、`sha256`、`size_bytes`、`media_type`、`sensitivity`、`created_at`。

**定义（状态机）**：每个实体有状态集合 $\mathcal{S}$ 与合法迁移关系 $\delta\subseteq \mathcal{S}\times \mathcal{A}\times \mathcal{S}$，其中 $\mathcal{A}$ 是动作集合。以 `task` 为例，$\mathcal{S}=\{\text{queued},\text{running},\text{paused},\text{succeeded},\text{failed},\text{cancelled}\}$；合法迁移包括 `queued→running`（认领）、`running→queued`（租约过期或可重试失败）、`running→paused`（等待人工）、`paused→running`（收到信号）、`running→succeeded/failed`、任意非终态→`cancelled`。终态集合为 $\{\text{succeeded},\text{failed},\text{cancelled}\}$，终态不再迁出。

**不变量**：`attempt ≤ max_attempts`；同一 `task` 内 `step.seq` 唯一；`artifact` 内容一经写入不可修改；`status` 迁移必须落在 $\delta$ 内；`version` 每次更新严格加一；`output_ref` 非空当且仅当步骤进入成功终态。这些不变量应由数据库约束（`UNIQUE`、`CHECK`、外键）与条件更新共同保证，而不是只靠应用代码自觉。

| 符号 | 含义 | 单位/约定 |
| --- | --- | --- |
| $t_{\text{tx}}$ | 单次写事务在数据库内的执行时间（不含同步落盘） | ms |
| $t_{\text{sync}}$ | 单次提交的同步落盘时间（fsync/WAL sync） | ms |
| $\lambda_w$ | 写入速率 | 行/秒或事务/秒 |
| $s_e$ | 单行/单条写入的平均字节数 | B |
| $B_{\text{page}}$ | 数据库页大小；SQLite 默认 4096 | B |
| $P_{\text{auto}}$ | SQLite WAL 自动检查点阈值；默认 1000 页 | 页 |
| $T_{\text{reader}}$ | 最长读事务持有快照的时间 | s |
| $s_a$ | 单个工件的平均字节数 | B |
| $s_{\text{ref}}$ | 工件引用行的平均字节数 | B |

**假设与口径**：SQLite 讨论限于 WAL 模式、单机文件系统、默认页大小与默认自动检查点阈值（[SQLite WAL 文档](source:sqlite-wal)，2025）；PostgreSQL 讨论限于单主、默认 `READ COMMITTED` 与标准 MVCC 行为（[PostgreSQL 事务隔离文档](source:postgres-isolation)，2026）。手算数字是示意值，不是产品实测；工件存储假设对象存储支持按内容寻址与原子 PUT。时间戳统一用 UTC，版本号用单调递增整数。

## 推导、原理与机制

### 为什么是四层实体，而不是一张表

如果只有 `run` 一行，那么一次失败只能重跑整个任务：既无法知道哪一步已经成功，也无法只重试某个工具。如果只有 `step`，则缺少任务级的预算、租户归属与父子依赖，并行子任务无法聚合状态。`task` 把“可独立调度与重试的单元”显式化，`step` 把“一次可能产生副作用的动作”显式化，`artifact` 把“大对象内容”从状态行里分离出来。四层分别对应四种恢复粒度与四种审计需求：

- `run` 回答“这次任务花了多少、属于谁、最终成没成”；
- `task` 回答“哪块工作被谁认领、失败了几次、还能不能重试”；
- `step` 回答“这一步的输入输出是什么、幂等键是什么、是否已经执行过”；
- `artifact` 回答“产物是什么内容、是否被篡改、存在哪里”。

显式字段同样关键。没有 `output_ref`，恢复时只能重跑步骤才知道结果；没有 `attempt`/`max_attempts`，失败会在重启后无限重试；没有 `status`，系统分不清“尚未开始”与“发出后结果未知”；没有 `version`，并发写会互相覆盖。**状态模型的价值不在于字段多，而在于每个字段都对应一个恢复或审计决策。**

### 状态迁移：条件更新与乐观并发

先看反例。设 `task` 的当前版本为 $v$，状态为 `queued`。两个 worker 都执行了：

```text
1  row ← SELECT * FROM tasks WHERE id = 'T1'       # 读到 version=7, status='queued'
2  if row.status == 'queued':
3      UPDATE tasks SET status='running', worker_id=?, version=version+1 WHERE id='T1'
```

两个 worker 都认为自己是唯一认领者，先后提交后，后者的 `worker_id` 覆盖前者，但前者已经开始执行；数据库里只有一个 `running`，现实中却有两个 worker 在跑同一任务。更隐蔽的是计数更新：`count` 初始为 100，两个事务都读到 100，都写 101，最终少加一次。

把写操作改成**条件更新**（compare-and-swap，CAS）：

$$
\text{rows} = \left\lvert\{ r \in \text{tasks} : r.id = i \land r.version = v \land r.status = \text{queued} \}\right\rvert .
$$

应用执行 `UPDATE tasks SET status='running', worker_id=?, version=version+1 WHERE id=? AND version=? AND status='queued'`，检查受影响行数：`rows=1` 表示赢得认领，`rows=0` 表示版本或状态已变，必须重新读取再决策。正确性来自数据库对单行更新的原子性：第一个事务把版本从 $v$ 改为 $v+1$ 并提交后，第二个事务的谓词 `version=v` 不再成立，更新匹配 0 行。**不需要显式加锁，也能保证只有一个写者成功。** 这就是乐观并发的核心：先假设冲突少，提交时用版本条件检测冲突；冲突时由应用重试，而不是提前阻塞。

把上面的条件更新写成可复用的认领流程：

```text
输入: task_id, worker_id, expected_version v
输出: CLAIMED 或 CONFLICT / EXHAUSTED
1  rows ← UPDATE tasks
2           SET status='running', worker_id=:worker_id,
3               attempt=attempt+1, version=version+1,
4               lease_expires_at=now()+T_lease
5           WHERE id=:task_id AND status='queued'
6             AND version=:v AND attempt < max_attempts
7  if rows = 1: return CLAIMED
8  cur ← SELECT status, version, attempt FROM tasks WHERE id=:task_id
9  if cur.status = 'running': return CONFLICT
10 if cur.attempt ≥ cur.max_attempts: return EXHAUSTED
11 return CONFLICT        # 调用方重新读取版本后重试
```

复杂度：一次条件 UPDATE 加至多一次 SELECT，均为 $O(1)$ 行操作；重试次数与退避由调用方控制，失败不会放大为全表扫描（前提是 `id` 有主键索引）。

需要区分两种并发写。第一类是**同一行的字段覆盖**：用版本号或条件更新解决。第二类是**跨行的业务不变量**（例如“运行中的任务总数不超过 5”）：版本号只能保护单行，两个事务可能各自更新不同的行而同时破坏全局约束；这需要行锁、可串行化隔离或数据库约束，详见 [并发控制、一致性边界与恢复](unit:agt.infra.persistence.consistency-recovery)。另外，`updated_at` 不适合充当并发令牌：时间戳精度有限、时钟可能回拨，同一毫秒内的两次更新无法区分；应使用整数 `version` 或单调序列。

### SQLite WAL：多读一写、单写者与检查点

SQLite 的 WAL（write-ahead logging）模式把修改先追加到 `-wal` 文件，再在检查点（checkpoint）时把页面写回主数据库文件。官方文档说明：读者与写者可以并发，读不阻塞写、写不阻塞读；但**同一时刻只能有一个写者**，写事务由单写者串行化。理解这一点，才能判断 SQLite 适合什么场景。

**写入吞吐上界。** 单写者串行执行写事务，设每个事务的数据库内执行时间为 $t_{\text{tx}}$，提交时的同步落盘时间为 $t_{\text{sync}}$，则稳定状态下每秒最多提交

$$
X_{\text{write}} = \frac{1}{t_{\text{tx}} + t_{\text{sync}}} .
$$

若 $t_{\text{tx}}=1.2$ ms、$t_{\text{sync}}=3.0$ ms（`synchronous=FULL`），则 $X_{\text{write}} = 1/0.0042 \approx 238$ 次提交/秒。WAL 模式下常用 `synchronous=NORMAL`：同步主要发生在检查点，单次提交不再每次 fsync，按 $t_{\text{sync}}\approx0.5$ ms 估算可得约 $1/0.0017\approx588$ 次/秒；代价是断电时可能丢失最近若干已提交事务（应用崩溃通常不丢），具体保证以 SQLite 文档为准。这里的关键不是记住 238 或 588，而是**写吞吐由单写者的同步成本决定，加 worker 不会线性提升写吞吐**；并发写者只会争抢写锁，超时后得到 `SQLITE_BUSY`。

**WAL 增长与检查点周期。** 默认情况下，SQLite 在 WAL 达到约 $P_{\text{auto}}=1000$ 页时触发自动检查点；页大小 $B_{\text{page}}=4096$ B，即约 $1000\times4096=4{,}096{,}000$ B $\approx4.1$ MB。设写入速率为 $\lambda_w$ 行/秒、每行 $s_e$ 字节，则两次自动检查点的间隔约为

$$
T_{\text{ckpt}} = \frac{P_{\text{auto}} \cdot B_{\text{page}}}{\lambda_w \cdot s_e}.
$$

例如每秒写 500 行、每行 300 B，写入速率为 150 KB/s，检查点间隔约 $4.096\times10^6 / 1.5\times10^5 \approx27.3$ s。检查点是 PASSIVE 的：它必须停在最老读者仍需要的 WAL 位置。若一个长读事务持有快照 $T_{\text{reader}}=600$ s，期间 WAL 无法被检查点越过，WAL 至少增长

$$
L_{\text{WAL}} \ge \lambda_w s_e T_{\text{reader}} = 150{,}000 \times 600 \approx 90\ \text{MB}.
$$

这解释了生产中的两个现象：长报表/长事务查询会拖大 WAL、拖慢检查点并放大恢复时间；多个进程直接写同一个 SQLite 文件时，`SQLITE_BUSY` 会在写锁竞争下集中出现。工程上应把写操作集中到单进程或串行队列，给 `busy_timeout` 一个有限值，避免长读事务，并在维护窗口监控 WAL 大小。

**崩溃恢复。** 已提交的 WAL 帧在下次打开数据库时重放，未提交的帧被忽略，因此 SQLite 能从不完整事务中恢复。但“崩溃恢复”不等于“业务恢复”：数据库恢复到最后一个已提交事务，而外部工具调用可能已经发生、结果尚未写入，这部分窗口由检查点与幂等键处理（见 [检查点与幂等键](unit:agt.infra.persistence.checkpoint-idempotency)）。

### PostgreSQL：多写者与事务边界

当需要多个应用实例并发写、跨节点访问、细粒度行锁、流复制与时间点恢复时，通常选择 PostgreSQL。它用 MVCC 让读写并发，用行锁与隔离级别处理并发写，并提供 `SELECT ... FOR UPDATE SKIP LOCKED` 这类认领原语。代价是运维复杂度更高：连接池、VACUUM、备份与复制、慢查询与锁等待都需要治理。选择判据不是“哪个更先进”，而是**写并发与一致性要求**：

- 单机、边缘、嵌入式、写并发低（每秒几十到几百次提交）、希望零运维：SQLite WAL 很合适；
- 多实例、多租户、需要行锁/`SKIP LOCKED`、需要复制与 PITR：PostgreSQL 更合适；
- 无论哪种，**不要把数据库事务跨在 LLM 或工具调用上**：一次模型调用可能数秒到数分钟，事务期间持有行锁与快照会让 WAL 增长、锁等待堆积、VACUUM 受阻。正确做法是“短事务认领 → 事务外执行 → 短事务写结果”，用版本条件保证完成时状态没有被别人改过。

### 工件：对象存储引用与校验哈希

大对象（PDF、图片、代码仓库快照、工具返回的二进制）不应直接塞进关系表。原因有三：第一，**存储与写放大**：内联更新会重写整行，WAL 与备份跟着放大；第二，**访问控制**：工件可能需要独立的加密、签名 URL、生命周期与租户隔离，对象存储比数据库行更适合；第三，**敏感数据**：把原始个人数据或密钥放进数据库，会扩散到备份、只读副本、慢查询日志与审计快照。

推荐模型是：内容写入对象存储，数据库只存引用行

$$
(\text{artifact\_id},\ \text{uri},\ \text{sha256},\ \text{size},\ \text{media\_type},\ \text{sensitivity}),
$$

其中 `uri` 可用内容寻址路径（如 `s3://bucket/sha256/ab/...`），`sha256` 用于读取时校验完整性与检测篡改，`sensitivity` 驱动访问策略与脱敏。存储比约为

$$
R = \frac{s_a}{s_{\text{ref}}}.
$$

取 $s_a=1.5$ MB、$s_{\text{ref}}=240$ B，则 $R=6{,}250$：10 万个工件的内联存储约 150 GB，而引用表仅约 24 MB。若每次更新都重写 2 MB 的内联对象，1 万次更新产生约 20 GB WAL 流量；改为引用后，1 万次元数据更新按每行 4 KiB 页计约 41 MB（40.96 MB），相差约 500 倍。**这里说的“不直接入库”不是绝对禁令**：小于几十 KB、需要与状态行同事务读写的小对象可以内联；判据是对象大小、更新频率、是否敏感、是否需要独立访问控制。

写入顺序也要设计：先上传对象（或写临时对象），校验大小与哈希，再在数据库事务中插入引用行；若对象已上传但事务失败，留下孤儿对象由定期 GC 清理。删除时先在数据库标记墓碑，再由 GC 删除对象；不要先删对象再删行，否则恢复时会读到悬空引用。读取时先查权限，再按引用取对象并校验 `sha256`，校验失败按数据损坏处理而不是静默使用。

### LangGraph 的 thread/checkpoint 映射

LangGraph 的持久化层提供两类系统：checkpointer 持久化线程（thread）内的图状态检查点，用于对话连续性、人工介入、时间旅行与容错；store 持久化跨线程的应用数据。按 [LangGraph Persistence 文档](source:langgraph-persistence)（2024）与 [LangGraph 文档](source:langgraph-docs)（2026）的口径，可以把它们映射到本单元的实体：

| LangGraph 概念 | 对应本单元实体 | 说明 |
| --- | --- | --- |
| `thread_id` | `run.id` | 一个线程对应一次会话/运行的持久化边界 |
| 一次 super-step 的 checkpoint | `step` 检查点行 | 每个超步后写入图状态、通道值与待处理写入 |
| `checkpoint_id` | 检查点版本号 | 用于读取历史状态与时间旅行，不等于业务 `version` |
| `checkpoint_ns` | `task` 路径/子图路径 | 标识子图或嵌套命名空间 |
| `pending_writes` | `step` 的尝试记录 | 记录待提交的节点写入，恢复时重放 |
| checkpointer 后端表 | `step`/状态快照表 | SQLite/Postgres 等后端，按 thread 组织 |

有两个容易踩的坑。第一，**命名冲突**：LangGraph 里的 `task` 通常指检查点内待执行的节点任务，而不是本单元的业务 `task`（一个可独立调度与重试的工作单元）；不要做机械的一对一映射。第二，**职责差异**：checkpointer 保存的是图状态与检查点，不提供多租户预算账本、工件 ACL、队列认领或外部副作用去重；它也不自动解决检查点无限增长——LangGraph 文档把 “Checkpoints growing unboundedly” 列为常见问题，需要设置保留策略或清理旧检查点。因此，生产平台通常以 LangGraph checkpointer 作为图内状态层，另建 run/task/step 表承载租户、预算、审计与跨服务编排。

## 手算示例：认领冲突、WAL 周期与工件存储

以下数字均为示意，用于演示如何复算，不来自任何产品基准。

### 示例一：8 个 worker 争抢 1 个任务

设任务 `T1` 当前 `version=7`、`status='queued'`，8 个 worker 同时执行带 `WHERE version=7 AND status='queued'` 的条件更新。数据库保证只有一个事务把行改为 `running`、`version=8`，其余 7 个事务受影响行数为 0。

- 总尝试次数：8；成功 1，冲突 7，冲突率 $7/8=87.5\%$。
- 若每次条件更新耗时 2 ms，7 次失败共浪费 14 ms 的数据库时间；若失败者立即重试同一行，只会继续失败，必须改为“重新选取下一个候选任务”或“带抖动退避后再查”。
- 若某 worker 固定重试同一行直到成功，其成功概率每轮为 $1/8$、期望尝试轮数为 $1/(1/8)=8$、期望失败 7 次——但这是一个**每轮把行重置回 `queued`、8 个 worker 重新竞争的假想场景**。在真实认领中，成功者把行改为 `running`、`version=8` 后，其余 7 个 worker 的 `WHERE version=7 AND status='queued'` 永远不再匹配，继续重试同一行只会一直失败，必须重新选取下一个候选任务或带抖动退避。

对比没有版本条件的写法：两个 worker 都读到 `version=7`，都执行 `UPDATE ... SET status='running', worker_id=? WHERE id='T1'`，两个都报告“更新 1 行”。最终数据库里只有一个 `worker_id`，另一个 worker 却已经开始执行，**重复执行与覆盖同时发生**。条件更新把“谁赢”变成数据库原子决定，应用只需检查受影响行数。

### 示例二：SQLite WAL 的吞吐与检查点

取 $t_{\text{tx}}=1.2$ ms、$t_{\text{sync}}=3.0$ ms：

$$
X_{\text{write}}=\frac{1}{0.0012+0.0030}=\frac{1}{0.0042}\approx238\ \text{次提交/秒}.
$$

若改为 WAL + `synchronous=NORMAL`，按 $t_{\text{sync}}\approx0.5$ ms 估算：

$$
X_{\text{write}}\approx\frac{1}{0.0012+0.0005}=\frac{1}{0.0017}\approx588\ \text{次提交/秒}.
$$

取写入速率 $\lambda_w=500$ 行/秒、每行 $s_e=300$ B，则写入字节速率 $500\times300=150{,}000$ B/s；自动检查点阈值 $1000\times4096=4{,}096{,}000$ B，检查点间隔

$$
T_{\text{ckpt}}=\frac{4{,}096{,}000}{150{,}000}\approx27.3\ \text{s}.
$$

若一个分析查询以读事务持有快照 600 s，则 WAL 至少增长 $150{,}000\times600=90{,}000{,}000$ B $=90$ MB，且检查点无法越过该读者的结束标记；若磁盘顺序写带宽为 500 MB/s，仅把这 90 MB 写回主库就需约 $90/500=0.18$ s，但更严重的是恢复时间与磁盘占用随 WAL 线性增长。这说明 **WAL 的“多读一写”不等于“读事务可以无限长”**。

### 示例三：10 万个工件的内联与引用

设 10 万个工件，平均每个 1.5 MB：

- 内联存储：$100{,}000\times1.5\ \text{MB}=150{,}000\ \text{MB}=150$ GB；
- 引用存储：$100{,}000\times240\ \text{B}=24{,}000{,}000\ \text{B}=24$ MB；
- 比值：$150\ \text{GB}/24\ \text{MB}=6{,}250$。

若每次修改都重写 2 MB 内联对象，1 万次修改产生 $10{,}000\times2\ \text{MB}=20$ GB 的 WAL 写入；改为引用后，1 万次元数据更新按每行 4 KiB 页计为 $10{,}000\times4\ \text{KiB}=40{,}960{,}000\ \text{B}\approx41$ MB，相差约 500 倍。注意这是数量级对比：实际 WAL 写入还受页分裂、索引更新与检查点影响，但结论方向不变——**大对象应放对象存储，数据库只留引用与哈希**。

## 对比、变体与权衡

表 1 汇总四类实体的职责与关键不变量。

| 实体 | 回答的问题 | 关键字段 | 不变量 |
| --- | --- | --- | --- |
| run | 这次任务属于谁、预算多少、最终状态 | tenant_id、status、budget、input_ref、version | 终态不再迁出；预算不可为负 |
| task | 哪块工作可独立调度与重试 | run_id、parent_task_id、status、attempt、max_attempts、version | attempt 不超上限；同一父任务下序号唯一 |
| step | 这一步的输入输出、幂等键与尝试次数 | task_id、seq、kind、status、idempotency_key、version | (task_id, seq) 唯一；幂等键稳定 |
| artifact | 产物内容、完整性、敏感级别 | uri、sha256、size、media_type、sensitivity | 内容不可变；读取校验哈希 |

表 2 比较三种状态落盘方案。注意表中的“并发写”指多个进程/实例同时写。

| 方案 | 并发写 | 事务与恢复 | 运维与扩展 | 适用场景 |
| --- | --- | --- | --- | --- |
| SQLite + WAL | 单写者，多读者；写锁竞争会 `SQLITE_BUSY` | 单机 ACID；WAL 重放恢复；备份为文件拷贝/在线备份 API | 零运维、嵌入式；跨机共享困难 | 单机 Agent、边缘设备、低写并发 |
| PostgreSQL | 多写者；行锁、`SKIP LOCKED`、MVCC | 完整 ACID；流复制、PITR、逻辑复制 | 需连接池、VACUUM、备份与监控 | 多租户平台、多 worker、需要 PITR |
| 单文件 JSON 快照 | 依赖文件锁或单进程；覆盖风险高 | 无事务；崩溃可能写坏文件；需临时文件+重命名 | 实现简单；无查询与索引 | 原型、单步短任务、可丢弃状态 |

表 3 比较工件的三种存放方式。

| 方式 | 存储代价 | 一致性与事务 | 访问控制 | 适用场景 |
| --- | --- | --- | --- | --- |
| 内联 BLOB | 随行写入，WAL/备份放大 | 与状态行同事务，最简单 | 跟随数据库权限 | 小对象（几十 KB 内）、需同事务 |
| 对象存储 + 引用 | 数据库仅存元数据 | 先写对象后提交引用；需 GC 孤儿 | 独立加密、签名 URL、生命周期 | 大文件、敏感数据、跨服务共享 |
| 外部卷/共享文件系统 | 与节点绑定，迁移难 | 依赖文件系统语义 | 依赖挂载权限与网络隔离 | 沙箱工作区、临时文件、可丢弃环境 |

权衡的核心是三个量：**写并发与延迟**（单写者还是多写者）、**恢复与一致性要求**（是否需要 PITR、跨行事务）、**工件的大小与敏感度**（是否独立存储与加密）。先把这三个量写成可测指标，再选 SQLite、PostgreSQL 或对象存储，而不是先选框架。

## 误区、反例与失效条件

1. **误区：WAL 模式让 SQLite 支持多写者。** 反例：两个进程同时向同一 SQLite 文件写入，都进入写事务，其中一个在 `busy_timeout` 后收到 `SQLITE_BUSY`；若 `busy_timeout` 设为 0，失败立刻发生。WAL 的并发收益是“读不阻塞写、写不阻塞读”，**写与写仍然串行**。成立条件被破坏时（多个写进程、长写事务、长读事务），吞吐下降、WAL 膨胀、错误率上升；应把写操作集中到单进程或迁移到 PostgreSQL。
2. **误区：默认隔离级别下“先查再改”是安全的。** 反例：两个 worker 都 `SELECT` 到 `status='queued'`，再各自 `UPDATE ... WHERE id=?`；在没有版本条件时，后提交者覆盖先提交者的 `worker_id`，两个 worker 都执行任务。即使 `UPDATE ... SET count=count+1` 是原子的，应用层的“读出来算好再写回”仍会丢失更新。修复是条件更新、版本号或原子表达式，而不是提高日志级别。
3. **误区：把大对象放进数据库更简单、更一致。** 反例：1.5 MB 的 PDF 内联到 `steps` 表，一次状态更新触发整行重写与 WAL 放大；10 万工件使数据库从几十 MB 涨到 150 GB，备份、恢复、VACUUM 与只读副本全部变慢；含个人数据的工件还随备份扩散。成立条件被破坏时（大对象、高频更新、敏感数据），应改为对象存储引用；但对小于几十 KB、需要与状态同事务的小对象，内联仍是合理选择。
4. **误区：重试次数只放在内存里就够了。** 反例：worker 在第 3 次尝试时崩溃，重启后内存中的 `attempt` 归零，任务再次被无限重试，直到下游服务被打满；如果数据库只记录“失败”而不记录已尝试次数，就无法区分“还没试过”与“已经试过 3 次”。必须把 `attempt` 与 `max_attempts` 持久化，并在认领/重试时用条件更新原子递增。
5. **误区：状态机只要应用代码检查就行。** 反例：一次紧急修复的脚本直接执行 `UPDATE tasks SET status='succeeded' WHERE id=?`，把一个 `paused` 的任务改成成功；之后恢复流程按终态跳过，人工审批永远等不到。状态迁移应由数据库 `CHECK` 约束、迁移表或条件更新共同约束，并对人工操作留审计记录；仅靠代码会在脚本、迁移、回滚与并发路径上漏掉。
6. **误区：LangGraph 的 checkpoint 就是完整的 run/task 账本。** 反例：团队把租户预算、工件 ACL 与多任务依赖都塞进图状态，结果换一个图/换一个 checkpointer 后端就要重写全部逻辑；同时 checkpointer 按超步写入，检查点会无限增长，LangGraph 文档专门列出 “Checkpoints growing unboundedly” 的排障项。checkpoint 适合图内状态与人工中断，租户、预算、跨服务任务与工件权限应放在独立的关系模型或 store 中。
7. **误区：`updated_at` 可以当并发版本号。** 反例：两个更新发生在同一毫秒，时间戳相同，条件更新无法区分先后；或者 NTP 回拨使新值小于旧值。时间戳适合审计，不适合做并发令牌；用整数 `version` 或单调序列。

## 研究前沿与开放问题

本主题的证据以**官方文档**为主，不是同行评议论文或预印本，也没有厂商中立的跨系统受控基准。可核对的材料包括：

- **SQLite WAL 文档**（[SQLite WAL](source:sqlite-wal)，官方文档，2025）：明确“同一时刻只有一个写者”、读与写可并发、默认 1000 页自动检查点、PASSIVE 检查点会被最老读者阻塞。这些是接口与实现语义，不是性能承诺；实际吞吐取决于磁盘、同步模式与事务大小。
- **PostgreSQL 事务隔离文档**（[PostgreSQL 隔离级别](source:postgres-isolation)，官方文档，2026）：定义读已提交、可重复读与可串行化的异常集合，并说明可串行化需要应用重试。它支撑“版本号保护单行、跨行不变量需要更强隔离”的边界。
- **LangGraph 持久化文档**（[LangGraph Persistence](source:langgraph-persistence)，官方文档，2024；[LangGraph 文档](source:langgraph-docs)，官方文档，2026）：区分 checkpointer 与 store，给出线程级检查点、人工中断与检查点增长的排障说明；它是库级语义，不等于跨服务持久执行引擎（见 [持久执行引擎与确定性重放](unit:agt.infra.persistence.durable-exec)）。

开放问题集中在四组。**统一状态模型**：不同框架对 thread、checkpoint、task、run 的命名与语义不一致，跨引擎迁移与互操作缺少标准；如何把图状态、业务任务与工件引用统一到可移植的 schema？**Schema 演进**：长任务跨越代码发布，旧检查点/旧行缺少新字段，如何在不停机的情况下迁移并保证恢复正确？**多租户与分区**：状态表按租户分区、加密与保留策略如何与数据库运维（VACUUM、备份、PITR）协同？**工件一致性**：对象存储与数据库之间没有跨系统事务，孤儿对象、悬空引用与删除竞态如何用 GC、版本化与校验和收敛？此外，SQLite 在边缘/设备 Agent 上的并发写模型、检查点保留策略、以及状态迁移的可观测性（谁在何时把哪个实体从什么状态改成什么状态）仍是工程难点。

## 自测与面试追问

以下 3 题用于自测，不是企业真题。

**1. 概念：为什么 Agent 状态模型需要 run、task、step、artifact 四层？如果只保留 run 和 step 会丢失什么？**
要点：run 承载租户、预算与顶层状态；task 是可独立调度与重试的单元，支持父子任务与并行；step 是一次原子动作，承载幂等键与输入输出；artifact 分离大对象内容与元数据。只保留 run 和 step 会缺少任务级重试次数、租约归属、父子依赖与任务状态聚合，恢复粒度要么过粗（重跑整个 run）要么过细（无法表达任务级重试与预算）。

**2. 计算：8 个 worker 同时用 `WHERE version=7 AND status='queued'` 认领同一任务，结果如何？若没有版本条件会怎样？若 SQLite 单写者每次提交 4.2 ms、写入 500 行/秒、每行 300 B、默认 1000 页检查点，检查点间隔是多少？**
要点：条件更新只有 1 个成功、7 个受影响 0 行，冲突率 87.5%；没有版本条件则多个 worker 都报告成功，后写覆盖先写，导致重复执行。SQLite 写吞吐约 $1/0.0042\approx238$ 次/秒；检查点间隔 $1000\times4096/(500\times300)\approx27.3$ s。注意若存在 600 s 长读事务，WAL 至少增长 90 MB，检查点会被阻塞。

**3. 设计：一个多租户 Agent 平台要存 1.5 MB 的 PDF 工件与敏感字段，你会怎么设计表与写入顺序？**
要点：数据库只存 `artifact` 引用行（id、uri、sha256、size、media_type、sensitivity、加密密钥 ID），内容写对象存储；先上传并校验哈希，再在短事务中插入引用行，失败留孤儿由 GC 清理；读取时先鉴权再取对象并校验 sha256；敏感对象独立桶/前缀、KMS 加密、短期签名 URL 与访问审计；删除先标记墓碑再 GC。不要把原始 PDF 或敏感字段内联进 `steps` 行，避免 WAL、备份与只读副本扩散。

## 参考资料

- [SQLite WAL](source:sqlite-wal)：官方文档（2025）；单写者、多读一写、自动检查点与检查点阻塞语义。
- [PostgreSQL Transaction Isolation](source:postgres-isolation)：官方文档（2026）；MVCC、隔离级别与并发异常。
- [LangGraph Persistence](source:langgraph-persistence)：官方文档（2024）；checkpointer/store 分工、线程级检查点与人工中断。
- [LangGraph Documentation](source:langgraph-docs)：官方文档（2026）；有状态图编排、检查点与人工介入。

## 覆盖检查与边界

本单元覆盖简报的全部要点：① 给出 run/task/step/artifact 四类实体及关键字段，显式记录输入、输出、状态、重试次数与版本号，并列出不变量；② 用条件更新与版本号实现乐观并发，解释读—改—写丢失更新与 CAS 的正确性，并手算 8 worker 争抢 1 个任务；③ 解释 SQLite WAL 多读一写、单写者串行化与崩溃恢复，推导写吞吐上界与自动检查点周期，手算 WAL 增长；④ 说明敏感工件不直接入库，保存对象存储引用与 sha256 校验，估算内联与引用存储/WAL 放大；⑤ 给出 LangGraph thread/checkpoint 到 run/task/step 的映射、命名冲突与职责边界。另含 SQLite/PostgreSQL/JSON 快照与三种工件存放方式的对比表、七条误区与三道自测题。

边界：事件流的不可变追加、状态折叠、快照压缩与幂等消费者归 [事件日志与事件溯源](unit:agt.infra.persistence.event-log)；副作用前的意图记录、幂等键生成、数据库去重与检查点粒度归 [检查点与幂等键](unit:agt.infra.persistence.checkpoint-idempotency)；跨行不变量、隔离级别异常、任务认领锁、事务发件箱与备份恢复归 [并发控制、一致性边界与恢复](unit:agt.infra.persistence.consistency-recovery)；工作流历史、确定性重放与引擎版本化归 [持久执行引擎与确定性重放](unit:agt.infra.persistence.durable-exec)。控制层的恢复语义与故障注入归 [持久化、幂等与故障恢复](topic:agt.harness.recovery)；文件系统/工作区快照归 [快照与回滚](unit:agt.infra.workspace.snapshot-rollback)；追踪、审计与成本归 [追踪、审计与成本](topic:agt.infra.observability)。本单元不重复这些主题的公式与实现。

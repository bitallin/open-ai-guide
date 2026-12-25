---
uid: agt.infra.persistence.consistency-recovery
kind: unit
title: 并发控制、一致性边界与恢复
description: 从多个 worker 认领同一任务与状态写入丢失出发，推导隔离级别异常、CAS 与行锁、事务发件箱和 RPO/RTO，并给出对账与恢复演练方法。
order: 4
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

一个 Agent 平台有 8 个 worker 从同一个任务表里认领任务。上线第一天就出现了两类事故：第一，两个 worker 同时看到任务 `T1` 处于 `queued`，各自把它改成 `running` 并开始执行，外部通知因此发了两遍；第二，任务计数在并发更新后少了几次，账单对不上。修完认领问题后，团队又发现另一个更难的现象：数据库里任务状态已经改成 `succeeded`，但发给消息队列的“任务完成”事件偶尔丢失；反过来，也有事件发出去了、数据库事务却回滚的情况。最后，一次误删后准备从备份恢复，才发现备份文件能拷贝但从未演练过恢复，WAL 归档中间断了一段，实际 RPO 远大于文档里写的“每天备份”。

这些问题分别对应一致性边界的三层：**单行并发**（条件更新、行锁、隔离级别）、**跨系统一致性**（数据库提交与消息发布、外部副作用的边界）、**灾难恢复**（备份、时间点恢复与 RPO/RTO）。本单元回答：读已提交、可重复读与可序列化在认领和计数更新中分别会出现什么异常？CAS 与行锁如何防止两个 worker 同时执行同一任务？事务发件箱如何把状态写入与事件发布放进同一原子边界？备份、时间点恢复演练与保留策略如何决定 RPO/RTO？事务发件箱与工作流历史/活动提交的边界在哪里，K8s 控制器对账与 Lease 在恢复中扮演什么角色？

学完本单元，你应能：

1. 用 PostgreSQL 隔离级别说明并发认领、计数更新与“最多 N 个运行中任务”约束下的异常差异。
2. 用条件更新或 `SELECT ... FOR UPDATE SKIP LOCKED` 实现任务认领，解释租约过期后的重叠窗口与 fencing 条件写。
3. 推导事务发件箱的原子性、中继吞吐与积压增长，说明为何发布仍是至少一次、消费者必须幂等。
4. 计算 RPO/RTO、备份存储与恢复演练的检测概率，并设计保留与演练策略。
5. 区分事务发件箱、工作流历史/活动提交与 K8s 控制器对账/Lease 的职责边界。

## 先修与直觉

先修是 [状态存储与核心数据模型](unit:agt.infra.persistence.state-model)（版本号、条件更新与状态机）与 [检查点与幂等键](unit:agt.infra.persistence.checkpoint-idempotency)（副作用窗口、幂等键与去重）。队列、租约与 fencing 的调度理论见 [队列、租约、并发与配额](topic:agt.infra.scheduling) 与 [fencing token 与脑裂](unit:agt.infra.scheduling.fencing)；控制层的重试、租约与对账见 [重试、租约与对账](unit:agt.harness.recovery.retry-lease)；灾备流程见 [RPO/RTO 与演练](unit:agt.infra.deployment.disaster-recovery)。

直觉上，一致性边界像**会议室预订加门禁**：多个部门同时抢同一间会议室，前台必须用“带条件的登记”（只有当前状态是空闲且版本号匹配才写入）或“先锁门再登记”（行锁）；如果预订系统与门禁系统是两个系统，就要把“登记”和“发门禁卡”放进同一个待办抽屉（事务发件箱），由专人按顺序处理，避免一边成功一边失败。备份与恢复像**消防演练**：有灭火器不等于能灭火，必须定期真的点一次火、记录用时，才知道 RTO 和 RPO 是否达标。

这个直觉有三条边界。第一，**数据库隔离级别只解决数据库内的事务**，不覆盖消息队列、对象存储与外部 API；跨系统一致性要靠 outbox、幂等、对账与补偿。第二，**CAS 与行锁解决单行/单任务竞争**，不解决“最多 N 个运行中任务”这类跨行不变量；后者需要可串行化隔离、数据库约束或显式配额表。第三，**Kubernetes Lease 不是存储层的 fencing token**：它依赖 `resourceVersion` 做乐观并发，用于节点心跳与 leader election，但不会阻止旧 leader 继续向被保护的存储写入；被保护资源需要自己的 epoch/条件写（见 [fencing token 与脑裂](unit:agt.infra.scheduling.fencing)）。

## 定义、符号与假设

**定义（隔离级别与异常）**：按 [PostgreSQL 事务隔离文档](source:postgres-isolation)（2026）的定义，SQL 标准四个隔离级别要排除的异常包括：脏读（读到未提交数据）、不可重复读（同一事务两次读同一行结果不同）、幻读（同一查询两次返回不同行集）、序列化异常（并发事务的结果无法对应任何串行顺序）。PostgreSQL 的实际行为是：读已提交（`READ COMMITTED`）允许不可重复读与幻读；可重复读（`REPEATABLE READ`）在 PostgreSQL 中不允许幻读，但仍可能发生序列化异常（如写偏斜）；可序列化（`SERIALIZABLE`）通过 SSI 检测并中止冲突事务，应用必须重试。写偏斜（write skew）指两个事务读取同一组行、各自更新不同行，合并后破坏跨行约束，但两个事务单独看都合法。

**定义（任务认领原语）**：

- **CAS 条件更新**：`UPDATE tasks SET status='running', worker_id=?, lease_epoch=lease_epoch+1, version=version+1 WHERE id=? AND status='queued' AND version=?`，以受影响行数判断是否认领成功。
- **行锁认领**：`SELECT id FROM tasks WHERE status='queued' ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED`，在事务内锁定一行并改成 `running`，提交后释放锁。`SKIP LOCKED` 让其他 worker 跳过已被锁定的行，避免排队等同一行。
- **租约（lease）**：认领时写入 `lease_owner`、`lease_expires_at`、`lease_epoch`；worker 定期续租；过期后其他 worker 可重新认领；旧 worker 恢复后必须带 `lease_epoch` 条件写，否则被存储拒绝。

**定义（事务发件箱）**：在同一个数据库事务中，既更新业务状态，又向 `outbox` 表插入一条待发布事件；事务提交后，独立中继（relay）读取 `outbox`、发布到消息队列/下游、标记已发送。业务状态与待发事件要么同时提交，要么同时回滚。

**定义（RPO/RTO/PITR）**：RPO（recovery point objective）是可接受的最大数据丢失时间窗口；RTO（recovery time objective）是可接受的最大恢复时长；PITR（point-in-time recovery）是用基础备份加 WAL 归档恢复到任意时间点。

| 符号 | 含义 | 单位/约定 |
| --- | --- | --- |
| $M$ | 允许的最大并发运行任务数 | 个 |
| $C$ | 当前运行中任务数 | 个 |
| $T_{\text{lease}}$ | 租约时长 | s |
| $h$ | 心跳间隔 | s |
| $T_{\text{pause}}$ | worker 暂停（GC/调度/网络）时长 | s |
| $r_w$ | 旧持有者的工具调用速率 | 次/s |
| $\Delta_{\text{claim}}$ | 租约到期到新 worker 认领的延迟 | s |
| $r$ | 事件产生速率 | 条/秒 |
| $b$ | 中继每批处理条数 | 条 |
| $t_{\text{batch}}$ | 中继每批耗时（读、发布、标记） | ms |
| $V$ | 数据库备份体积 | GB |
| $D_{\text{restore}}$ | 恢复带宽 | MB/s |
| $W$ | 需重放的 WAL 体积 | GB |
| $D_{\text{replay}}$ | WAL 重放带宽 | MB/s |
| $T_{\text{validate}}$ | 恢复后校验时间 | s |

**假设与口径**：PostgreSQL 讨论基于单主、默认 `READ COMMITTED`、标准 SSI 行为（文档 2026）；SQLite 的多写者问题见 [状态存储与核心数据模型](unit:agt.infra.persistence.state-model)。租约与 fencing 的调度算法、队列可见性超时与重试策略归调度与 harness 单元，本单元只讨论它们在一致性边界与恢复中的角色。手算数字为示意值，不是产品实测；备份与 RTO 数字依赖具体硬件与工具。

## 推导、原理与机制

### 隔离级别：并发认领、计数与跨行约束

先看三种典型并发操作在 PostgreSQL 下的表现：

**（1）条件更新认领。** 两个事务都执行 `UPDATE tasks SET status='running' WHERE id='T1' AND status='queued'`。在 `READ COMMITTED` 下，第一个事务锁定并更新该行；第二个事务等待第一个提交，然后**对更新后的行版本重新检查 `WHERE` 条件**（PostgreSQL 的 EvalPlanQual 行为），发现 `status` 已不是 `queued`，于是更新 0 行。因此，**带完整条件的单条 UPDATE 在 `READ COMMITTED` 下也能安全认领**。但“先 `SELECT` 判断，再 `UPDATE`”不行：两个事务都在对方提交前读到 `queued`，随后都执行不带状态条件的 `UPDATE`，就会双重认领。这个区分很重要：安全的是“原子条件更新”，不是“读已提交本身”。

**（2）计数更新。** `UPDATE counters SET value = value + 1 WHERE id=?` 是原子表达式，两个并发事务会依次加一，结果是加二；`SELECT value` 后应用计算 `value+1` 再 `UPDATE SET value=:new` 会丢失更新：两个事务都读到 100，都写 101，最终只加了一次。前者是数据库内原子读改写，后者是应用层读改写；后者必须用版本号 CAS 或原子表达式。

**（3）跨行约束与写偏斜。** 设业务约束是“运行中的任务数不超过 $M=5$”。当前 $C=4$，两个 worker 各自执行“查当前运行数（都是 4）→ 认领一个新任务”，分别更新两个不同的任务行。单行条件更新都成功，因为两个任务行互不冲突；但合并后 $C=6>5$，约束被破坏。在 `READ COMMITTED` 与 `REPEATABLE READ` 下，两个事务都可能提交；`SERIALIZABLE` 会检测到读写依赖环并中止其中一个，应用重试后重新检查计数，最终只有 5 个。形式化地，约束要求

$$
C + \Delta_{\text{new}} \le M,
$$

而两个事务各自基于快照 $C=4$ 判断 $4+1\le5$ 成立，却都忽略了对方的 $\Delta_{\text{new}}=1$。**这是“单行 CAS 不够用”的典型场景**：需要可序列化隔离、数据库 `CHECK`/触发器、或把配额做成单行计数器（`UPDATE quota SET used=used+1 WHERE used < limit` 原子条件更新）。配额与公平共享的实现见 [配额与公平共享](unit:agt.infra.scheduling.quota-rate)。

| 隔离级别 | 脏读 | 不可重复读 | 幻读 | 序列化异常（如写偏斜） | 并发认领/计数的含义 |
| --- | --- | --- | --- | --- | --- |
| 读已提交 | 否 | 可能 | 可能 | 可能 | 条件 UPDATE 安全；SELECT 后 UPDATE 可能双重认领；跨行约束可能被破坏 |
| 可重复读 | 否 | 否 | PostgreSQL 不允许 | 可能 | 同一行并发更新可能报序列化失败；写偏斜仍可能 |
| 可序列化 | 否 | 否 | 否 | 否 | 冲突事务被中止，应用必须重试；跨行约束安全 |

可序列化不是免费的：它需要跟踪读写依赖，冲突时返回 `serialization_failure`，应用要按退避策略重试整个事务；高竞争下重试率上升、吞吐下降。选择时要问：**这个不变量能否用单行条件更新/唯一约束表达？** 能，就用更简单的原语；不能（如跨行配额、复杂依赖），才上可序列化或显式锁。

### 任务认领：CAS、行锁、租约与 fencing

**CAS 条件更新**适合“按已知任务 ID 认领”：`rows=1` 即成功。**`FOR UPDATE SKIP LOCKED`** 适合“从队列里取下一个可用任务”：它在事务内锁定一行，其他 worker 跳过被锁行，天然支持多消费者并行；关键是**认领事务要短**——只在事务内改状态并提交，不要把模型/工具调用放进同一个事务。否则行锁持有数秒到数分钟，其他 worker 全部跳过该行，锁等待与 WAL 增长都会上升。

**租约与重叠窗口**。worker 认领后写入 `lease_expires_at = t_last_heartbeat + T_lease`，并每 $h$ 秒续租。若 worker 因 GC 暂停、网络分区或调度饥饿，暂停/失联时间 $T_{\text{pause}}$ 超过租约，另一 worker 会在 $t_{\text{last\_hb}}+T_{\text{lease}}+\Delta_{\text{claim}}$ 重新认领。两个持有者的重叠区间为

$$
T_{\text{overlap}} = t_{\text{resume}} - \bigl(t_{\text{last\_hb}} + T_{\text{lease}} + \Delta_{\text{claim}}\bigr).
$$

但旧持有者在这段时间内**实际能发起多少工具调用取决于失败模式**：

- **冻结暂停**（GC、热迁移、调度饥饿、SIGSTOP）：暂停期间进程不能执行，工具调用为 0；恢复后到下一次租约/epoch 检查的写窗口 $W_{\text{dup}}^{\text{frozen}}\le h$（最坏 $h$，恢复后立即检查则为 0），因此最多 $r_w h$ 次调用。
- **网络分区**（进程仍在运行）：旧 worker 在整个重叠区间 $T_{\text{overlap}}$ 内都可发起调用，最多 $r_w T_{\text{overlap}}$ 次（若重连后要等下一次心跳才检查，再加 ≤h）。

例如 $T_{\text{lease}}=60$ s、$h=20$ s、$t_{\text{last\_hb}}=0$、$T_{\text{pause}}=90$ s、$\Delta_{\text{claim}}=5$ s、$r_w=2$ 次/s：租约在 60 s 到期，新 worker 在 65 s 认领，旧 worker 在 90 s 恢复，持有者重叠 $90-65=25$ s。冻结暂停时旧 worker 在 65–90 s 调用 0 次，恢复后至下一次检查最多 $2\times20=40$ 次；网络分区时 25 s 内最多 $2\times25=50$ 次。**仅靠租约不能消除重叠**；必须让写操作带 `lease_epoch` 条件：新认领时 `lease_epoch=lease_epoch+1`，旧 worker 的更新 `WHERE id=? AND lease_epoch=?` 会因 epoch 不匹配而失败，从而拒绝旧持有者的写入。fencing token 的理论与单调性要求见 [fencing token 与脑裂](unit:agt.infra.scheduling.fencing)；这里强调：**租约解决“谁应该拥有”，fencing 条件写解决“旧持有者还能不能写”**。

| 认领方式 | 原理 | 优点 | 局限 | 适用场景 |
| --- | --- | --- | --- | --- |
| CAS 条件更新 | `UPDATE ... WHERE status='queued' AND version=?` | 简单、无需长事务、跨语言 | 需要知道任务 ID；不解决跨行配额 | 单任务重试、状态迁移 |
| `FOR UPDATE SKIP LOCKED` | 行锁 + 跳过已锁行 | 多 worker 并行取队列；无需预先知道 ID | 锁在事务内；长事务会阻塞；需短事务 | 任务队列认领 |
| 租约 + 心跳 | 过期可重新认领 | 容忍 worker 失联；支持长任务 | 有重叠窗口；需 fencing 条件写 | 长时任务、跨节点执行 |
| 可序列化事务 | SSI 检测冲突 | 保护跨行不变量 | 中止与重试成本；高竞争下降吞吐 | 配额、复杂业务约束 |

### 事务发件箱：把状态写入与事件发布放进同一原子边界

**双写问题**。若应用先提交数据库事务，再发布消息：

1. 提交成功后、发布前崩溃 → 状态已变，事件丢失，下游永远不知道；
2. 先发布再提交，提交失败 → 下游收到了“任务完成”，数据库里任务却还是 `running`。

两个独立系统之间没有共享事务，无论先做哪个，都存在崩溃窗口。**事务发件箱**把“写状态”和“写待发事件”放进同一个本地事务：

```text
BEGIN
  UPDATE tasks SET status='succeeded', version=version+1 WHERE id=? AND version=?
  INSERT INTO outbox(id, aggregate_id, event_type, payload, created_at)
    VALUES (?, ?, 'task_succeeded', ?, now())
COMMIT
```

事务提交意味着状态与待发事件同时持久化；回滚则两者都不存在。之后独立的中继进程执行：

```text
输入: outbox 表, 消息队列, 批大小 b
输出: 已发布并标记的事件数
1  loop:
2      rows ← SELECT * FROM outbox
3               WHERE published_at IS NULL
4               ORDER BY id LIMIT b
5               FOR UPDATE SKIP LOCKED
6      if rows is empty: sleep(50 ms); continue
7      for row in rows:
8          publish(queue, row.event)          # 至少一次；可能重复
9      UPDATE outbox SET published_at=now() WHERE id IN (...)
10     COMMIT
```

复杂度：每批读取并发布 $O(b)$ 条事件、做 1 次批量标记；稳定吞吐 $b/t_{\text{batch}}$；未发布积压的空间为 $O(rT_{\text{down}})$ 行。

**正确性与代价**：发件箱保证“本地事务原子”，但不保证“恰好一次发布”：中继在第 8 步发布后、第 9 步标记前崩溃，重启后会再次发布同一事件。因此发布是**至少一次**，消费者必须按事件 ID 幂等（见 [事件日志与事件溯源](unit:agt.infra.persistence.event-log)）。中继按聚合 ID 分区或单分区顺序处理可保持同一聚合的事件顺序；跨聚合不保证全序。中继吞吐为

$$
X_{\text{relay}} = \frac{b}{t_{\text{batch}}},
$$

其中 $t_{\text{batch}}$ 包含读、发布与标记。若 $b=500$、$t_{\text{batch}}=25$ ms，则 $X_{\text{relay}}=500/0.025=20{,}000$ 条/秒。若事件产生速率 $r$ 超过中继能力，积压按 $(r-X_{\text{relay}})t$ 增长；若中继停止 $T_{\text{down}}$ 秒，积压约 $rT_{\text{down}}$ 条，占用存储约 $rT_{\text{down}}s_{\text{out}}$。例如 $r=1{,}000$ 条/秒、每条 300 B，中继正常时延迟 10 s 对应 $1{,}000\times10=10{,}000$ 条、约 3 MB；中继停止 10 分钟（600 s）则积压 $600{,}000$ 条、约 180 MB。**中继必须有监控（积压条数、最老未发布年龄）与告警**，否则 outbox 会悄悄变成新的瓶颈。

**与工作流历史/活动提交的边界**。持久执行引擎（如 DBOS、Temporal）会把活动结果与工作流状态提交到自己的存储：DBOS 把步骤结果与工作流状态写入你的数据库；Temporal 把活动结果写入工作流历史。它们保证的是“引擎状态内的原子提交与恢复”，**不等于外部消息已发布**。如果业务需要在状态提交后通知外部系统，仍然需要 outbox 或幂等发布；反过来，如果工作流引擎本身是唯一消费者（例如下一步活动由引擎调度），则不需要 outbox。判断标准是：**两个需要原子性的写入是否在同一个事务性存储里？** 在，就用本地事务；不在，就用 outbox + 幂等消费，或 saga/补偿。DBOS 的队列与工作流恢复见 [DBOS 文档](source:dbos-docs)（官方文档，2026）。

### K8s 控制器对账与 Lease 在恢复中的角色

Kubernetes 的 Operator/控制器模式用“期望状态（CRD 对象）—实际状态（集群）—对账循环（reconcile）”来管理资源：控制器读取期望状态，观察实际状态，执行创建/更新/删除，失败则重新入队重试。它是**水平触发、幂等**的：同一个期望状态被处理多次结果相同；控制器崩溃后新实例会重新对账。对 Agent 平台而言，这适合管理租户、任务 CRD、工作流运行、配额与回收；控制器不是“执行一次就忘”，而是持续把实际状态拉向期望状态。参考 [Kubernetes Operator 文档](source:k8s-operator)（2026）。

Lease 对象用于节点心跳与组件级 leader election：持有者定期续约，其他候选者观察 `holderIdentity` 与 `renewTime`；Kubernetes 用 `resourceVersion` 做乐观并发更新 Lease。它的作用是**协调与选主**：旧 leader 失联后，新 leader 可以在租约过期后接管；但 Lease 本身不会向被保护的存储传递单调 fencing token，旧 leader 若恢复并继续写，存储层仍可能接受它的写入。因此，Agent 平台若用 Lease 选主来运行调度器/控制器，必须在被保护资源上使用 epoch/条件写或让旧 leader 在写入前校验租约有效性；更一般地，参考 [Kubernetes Leases 文档](source:k8s-leases)（2026）的说明：Lease 依赖资源版本乐观并发，不是存储层 fencing token。恢复流程中，控制器的对账负责“把缺失资源补回来”，Lease 负责“避免多个控制器同时当主”，而存储层的条件写负责“拒绝旧主写入”；三者职责不同，不能互相替代。

### 备份、时间点恢复与 RPO/RTO

**PITR 的组成**：一次基础备份（base backup）+ 连续归档的 WAL（或等价日志）+ 恢复目标时间点。恢复时先还原基础备份，再重放 WAL 到目标时间点（或最新可恢复点）。RPO 取决于归档间隔与日志段大小：若 WAL 每 $\Delta_{\text{archive}}$ 秒归档一次、段大小为 $S_{\text{seg}}$、日志产生速率为 $r_{\text{WAL}}$，则最坏情况下丢失

$$
T_{\text{RPO}} \le \Delta_{\text{archive}} + \frac{S_{\text{seg}}}{r_{\text{WAL}}}.
$$

若每 60 s 归档、段 16 MB、日志速率 1 MB/s，则 $T_{\text{RPO}}\le60+16=76$ s。若归档间隔 5 分钟，则 RPO 约 5 分钟以上。注意：RPO 是“最坏数据丢失窗口”，不是“备份频率”；只有连续归档 WAL 才能做到分钟级 RPO，仅靠每日全量备份的 RPO 是 24 小时。

**RTO 的组成**：恢复基础备份、重放 WAL、恢复后校验（行数、关键表、应用冒烟）。设备份体积 $V$、恢复带宽 $D_{\text{restore}}$、需重放 WAL 体积 $W$、重放带宽 $D_{\text{replay}}$、校验时间 $T_{\text{validate}}$，则

$$
T_{\text{RTO}} \approx \frac{V}{D_{\text{restore}}} + \frac{W}{D_{\text{replay}}} + T_{\text{validate}}.
$$

例如 $V=200$ GB、$D_{\text{restore}}=500$ MB/s，则还原约 $200{,}000/500=400$ s；$W=4$ GB、$D_{\text{replay}}=100$ MB/s，重放约 $4{,}096/100\approx41$ s；校验 300 s；合计约 $400+41+300=741$ s $\approx12.35$ 分钟。若 RTO 目标是 10 分钟，这个方案不达标；可以提升恢复带宽、使用增量备份/快照、并行重放、或把校验自动化缩短时间。

**备份存储与保留**：假设每日全量 200 GB、保留 7 天，每周全量 200 GB、保留 4 周，WAL 每天 4 GB、保留 7 天，则约

$$
7\times200 + 4\times200 + 7\times4 = 1{,}400+800+28 = 2{,}228\ \text{GB} \approx 2.23\ \text{TB}.
$$

实际可用增量/差异备份、压缩、对象存储生命周期与去重降低；但保留策略必须同时满足合规要求与恢复演练需要。**备份存在不等于可恢复**：必须定期做恢复演练，验证备份可读、WAL 连续、恢复时间达标、应用能启动、关键查询正确。若每次独立演练的恢复成功率为 $1-p$，做 $m$ 次独立演练至少发现一次失败的概率为

$$
P_{\text{detect}} = 1-(1-p)^m.
$$

若单次失败概率 $p=10\%$，做 3 次演练，$P_{\text{detect}}=1-0.9^3=1-0.729=0.271$，即约 27.1% 的概率至少发现一次问题；这还没算“演练通过但真实灾难场景不同”的风险。演练频率与保留策略应写成可检查的 SLO/流程，并与 [RPO/RTO 与演练](unit:agt.infra.deployment.disaster-recovery) 的灾备计划衔接。

## 手算示例：写偏斜、租约重叠、发件箱积压与 RTO

### 示例一：最多 5 个运行中任务的写偏斜

当前运行中任务数 $C=4$，上限 $M=5$。两个 worker 各自读取 $C=4$，判断 $4+1\le5$ 成立，然后分别认领任务 `T1`、`T2`（不同的行）。在 `READ COMMITTED` 或 `REPEATABLE READ` 下，两个单行更新都成功并提交，最终 $C=4+2=6>5$，超出 1 个。`SERIALIZABLE` 下，两个事务的读写依赖被检测到，其中一个以序列化失败中止，重试后看到 $C=5$，不再认领。修复方式还有：把配额做成单行 `UPDATE quotas SET used=used+1 WHERE used < limit` 的原子条件更新，或在任务表上加数据库约束/触发器；前者适合单行热点，后者适合复杂约束。

### 示例二：租约过期后的 25 秒重叠

取 $T_{\text{lease}}=60$ s、$h=20$ s、最后一次心跳 $t_{\text{last\_hb}}=0$、worker 冻结暂停到 $t_{\text{resume}}=90$ s、调度器每 5 s 检查一次，即 $\Delta_{\text{claim}}=5$ s：

- 租约到期：$0+60=60$ s；
- 新 worker 认领：$60+5=65$ s；
- 旧 worker 恢复：90 s；
- 持有者重叠：$90-65=25$ s。

冻结暂停下旧 worker 在 65–90 s 不能执行，工具调用为 0；恢复后到下一次租约/epoch 检查（$\le h=20$ s）最多有 $2\times20=40$ 次调用可能与新 worker 重复（若恢复即检查则为 0）。若是网络分区但进程继续运行，则整个 25 s 重叠期内每秒 2 次，最多 $2\times25=50$ 次调用可能与新 worker 重复。若每次调用 100 ms，网络分区下 25 s 串行执行的理论上限约 250 次，因此“每秒 2 次”的限速先于耗时成为约束；冻结暂停下恢复后的 20 s 串行上限约 200 次，同样以每秒 2 次为约束（40 次）。关键是**在旧 worker 第一次写入前，存储必须用 `lease_epoch` 条件拒绝它**，否则重叠期就是重复副作用窗口。若没有 fencing，只能缩短租约/心跳或让工具幂等来降低影响。

### 示例三：发件箱中继容量与积压

事件产生速率 $r=1{,}000$ 条/秒，每条 300 B。中继批大小 $b=500$、每批耗时 $t_{\text{batch}}=25$ ms，则 $X_{\text{relay}}=500/0.025=20{,}000$ 条/秒，容量是输入的 20 倍。正常延迟 10 s 时，未发布积压约 $1{,}000\times10=10{,}000$ 条，占用 $10{,}000\times300=3{,}000{,}000$ B $=3$ MB。若中继停止 10 分钟（600 s），积压 $1{,}000\times600=600{,}000$ 条，占用 $600{,}000\times300=180{,}000{,}000$ B $=180$ MB；恢复后以 $20{,}000-1{,}000=19{,}000$ 条/秒的净速度消化，约 $600{,}000/19{,}000\approx31.6$ s 清空。若没有监控，积压会持续增长并拖慢数据库；若中继崩溃前已发布未标记，重启后会重复发布，消费者必须按事件 ID 幂等。

### 示例四：RPO、RTO 与演练

取 $V=200$ GB、$D_{\text{restore}}=500$ MB/s、$W=4$ GB、$D_{\text{replay}}=100$ MB/s、$T_{\text{validate}}=300$ s：

$$
T_{\text{RTO}}=\frac{200{,}000}{500}+\frac{4{,}096}{100}+300
=400+40.96+300=740.96\ \text{s}\approx12.35\ \text{min}.
$$

WAL 每 60 s 归档、段 16 MB、日志速率 1 MB/s，则 $T_{\text{RPO}}\le60+16=76$ s。若 RTO 目标 10 分钟，需把恢复带宽提升到约 600 MB/s、或使用快照/增量、并行重放、把校验缩短到 2 分钟内；仅靠“文档写着每天备份”不能证明达标。演练：单次恢复失败率 10%，3 次独立演练至少发现一次的概率 $1-0.9^3=0.271$；若要求 95% 的检出概率，至少需要 $m$ 满足 $1-0.9^m\ge0.95$，即 $0.9^m\le0.05$，$m\ge\ln0.05/\ln0.9\approx28.4$，即约 29 次——这说明“低失败率下靠演练检出”需要很多次，反过来也说明备份校验、校验和与自动恢复测试比人工演练更可扩展。

## 对比、变体与权衡

上文已比较任务认领方案。表 1 比较三种跨系统一致性方案。

| 方案 | 原子性边界 | 发布语义 | 复杂度 | 适用场景 |
| --- | --- | --- | --- | --- |
| 双写（先 DB 后 MQ） | 无；两个系统各自提交 | 可能丢或幽灵事件 | 低 | 可接受最终不一致的原型 |
| 事务发件箱 | 本地 DB 事务内状态+outbox | 至少一次；消费者幂等 | 中；需中继与监控 | 大多数业务事件发布 |
| 两阶段提交（2PC） | 跨资源管理器 | 原子提交，但协调者故障会阻塞 | 高；性能与可用性差 | 强一致、低吞吐、同构系统 |
| Saga/补偿 | 本地事务 + 补偿动作 | 最终一致；补偿也需幂等 | 中高；需设计补偿与对账 | 跨服务长流程、不可回滚的外部副作用 |

表 2 比较备份与恢复策略。

| 策略 | RPO | RTO | 存储代价 | 适用场景 |
| --- | --- | --- | --- | --- |
| 每日全量备份 | 约 24 小时 | 还原全量 + 校验 | 较低（按保留份数） | 可接受丢一天数据、RTO 宽松 |
| 全量 + WAL 归档（PITR） | 归档间隔 + 段填充 | 还原全量 + 重放 WAL + 校验 | 中（WAL 持续增长） | 生产数据库、分钟级 RPO |
| 主从复制 | 秒级（异步）/0（同步） | 切换时间 | 需副本与监控 | 高可用，不替代备份（误删会同步） |
| 快照 + 增量 | 取决于快照频率 | 快照恢复 + 增量 | 较低（去重/压缩） | 大库、云存储、快速回滚 |

表 3 比较“事务发件箱”“工作流历史/活动提交”“K8s 控制器对账/Lease”的职责。

| 机制 | 保证什么 | 不保证什么 | 恢复角色 |
| --- | --- | --- | --- |
| 事务发件箱 | 本地状态与待发事件原子提交 | 不保证恰好一次发布；不保证外部消费者处理 | 中继崩溃后重发；消费者幂等 |
| 工作流历史/活动提交 | 引擎状态内步骤结果与工作流状态原子记录 | 不保证外部 API/消息已执行或已发布 | 从历史重放，不重跑已记录步骤 |
| K8s 控制器对账 | 实际状态向期望状态收敛；水平触发、幂等 | 不保证业务事务原子；不保证外部副作用 | 控制器重启后重新对账 |
| K8s Lease | 选主/心跳协调；基于 resourceVersion 乐观并发 | 不是存储层 fencing token；不阻止旧主写入 | 租约过期后新主接管；存储需 epoch 校验 |

## 误区、反例与失效条件

1. **误区：`READ COMMITTED` 下一定会双重认领，所以必须用可序列化。** 反例：使用 `UPDATE ... WHERE id=? AND status='queued'` 的条件更新，在 PostgreSQL `READ COMMITTED` 下第二个事务等待后重新检查条件，更新 0 行，不会双重认领。真正危险的是“先 `SELECT` 再无条件 `UPDATE`”以及跨行不变量（写偏斜）；前者用条件更新解决，后者才需要可序列化或单行配额。把所有认领都升级到 `SERIALIZABLE` 会带来不必要的中止与重试成本。
2. **误区：`REPEATABLE READ` 就等于可序列化。** 反例：两个事务在 `REPEATABLE READ` 下各自读取 $C=4$、更新不同任务行，两个都能提交，最终 $C=6>5$；这是写偏斜，PostgreSQL 文档明确可重复读仍可能发生序列化异常。需要可序列化（SSI）或显式锁/约束。
3. **误区：事务发件箱保证事件恰好发布一次。** 反例：中继发布成功后、标记 `published_at` 前崩溃；重启后重新读取未标记事件并再次发布。Outbox 保证“本地状态与事件同时存在”，发布仍是至少一次；消费者必须按事件 ID 幂等，或中继与消费端共同实现去重。
4. **误区：Kubernetes Lease 可以作为存储层的 fencing token。** 反例：旧 leader 因 GC 暂停，Lease 过期后新 leader 接管；旧 leader 恢复后仍向数据库写入，数据库没有校验 epoch，接受了旧 leader 的更新。Lease 只是协调对象，依赖 `resourceVersion` 的乐观并发；被保护资源需要自己的单调 epoch/条件写（`WHERE lease_epoch=?`）或让写入经过带 fencing 的存储/代理。见 [Kubernetes Leases 文档](source:k8s-leases)（2026）。
5. **误区：有备份就有 RPO/RTO。** 反例：每日全量备份被误删数据后，RPO 实际是 24 小时；WAL 归档中间断了一段，PITR 只能恢复到断点之前；备份文件损坏或从未演练，RTO 无法估计。RPO/RTO 必须由“备份频率 + WAL 归档连续性 + 恢复演练实测”共同证明，并写进监控与告警。
6. **误区：把数据库事务跨在工具调用上可以保证一致性。** 反例：一个事务里调用外部支付 API，网络超时 30 s，事务持有行锁与快照 30 s；期间其他 worker 的更新被阻塞、WAL 增长、VACUUM 无法回收旧版本；如果支付成功但事务提交失败，外部已扣款而本地回滚。正确做法是短事务写意图/状态，事务外调用，再用幂等键与 outbox/对账收敛。
7. **误区：主从复制可以替代备份。** 反例：`DELETE` 误操作被同步到所有副本，复制无法回滚到误操作前；副本只能提供高可用与故障切换，不能替代可恢复到时间点的备份。PITR 需要基础备份 + WAL 归档，并应独立于主库存储。

## 研究前沿与开放问题

本单元的证据以**官方文档**为主，不是同行评议论文或预印本：PostgreSQL 的 [Transaction Isolation](source:postgres-isolation)（官方文档，2026）给出隔离级别与异常集合、SSI 与重试要求；Kubernetes 的 [Operator pattern](source:k8s-operator)（官方文档，2026）与 [Leases](source:k8s-leases)（官方文档，2026）给出控制器对账、租约与乐观并发的语义；[DBOS 文档](source:dbos-docs)（官方文档，2026）给出数据库检查点、工作流提交与恢复。这些是接口与系统语义说明，不是跨系统一致性或灾备能力的受控评测；具体行为以所用版本为准。

开放问题集中在四组。**跨系统恰好一次**：outbox + 幂等消费在工程上可行，但跨多个异构服务、长时人工审批与第三方 API 时，缺少统一的幂等协议与对账标准；如何在“至少一次 + 去重 + 补偿”之间给出可验证的重复副作用上界？**事务与工作流的边界**：工作流引擎的历史、数据库事务与外部消息三者的提交边界如何组合？是否会出现“工作流引擎 + outbox + 外部事务”三层嵌套的复杂度爆炸？**灾备验证**：如何自动化备份完整性校验、PITR 演练与 RTO 测量，并把它们做成可审计的 SLO？在 Agent 平台中，事件日志、工件对象存储与工作流历史都需要恢复，恢复顺序与一致性如何编排？**Kubernetes 与控制面恢复**：控制器对账、Lease 选主与存储 fencing 如何组合，才能避免旧 leader 写入与重复副作用？多集群/多区域下的状态复制与冲突解决仍无统一答案。

## 自测与面试追问

以下 3 题用于自测，不是企业真题。

**1. 概念：读已提交、可重复读与可序列化在任务认领和“最多 5 个运行中任务”上分别有什么表现？**
要点：读已提交下，带完整 `WHERE status='queued'` 的条件 UPDATE 是安全的（等待后重查条件）；但 SELECT 后无条件 UPDATE 会双重认领，且跨行写偏斜可能发生。可重复读在 PostgreSQL 不允许幻读，但写偏斜仍可能；同一行并发更新可能报序列化失败。可序列化用 SSI 检测并中止冲突事务，能保护跨行约束，但应用必须重试、吞吐受影响。

**2. 计算：租约 60 s、心跳 20 s、最后心跳 0、暂停 90 s、新认领延迟 5 s，重叠窗口多少？中继 500 条/批、25 ms/批、事件 1,000 条/秒、每条 300 B，中继容量与停止 10 分钟的积压是多少？**
要点：租约 60 s 到期，新认领 65 s，旧 worker 90 s 恢复，持有者重叠 25 s。冻结暂停时 65–90 s 调用为 0，恢复后至下一次检查最多 $2\times20=40$ 次；网络分区且进程继续运行时 25 s 内最多 $2\times25=50$ 次；若有 fencing epoch，旧 worker 写入被拒。中继容量 $500/0.025=20{,}000$ 条/秒；停止 600 s 积压 $1{,}000\times600=600{,}000$ 条 ×300 B = 180 MB；正常延迟 10 s 约 10,000 条 = 3 MB。

**3. 设计：数据库 200 GB、恢复带宽 500 MB/s、WAL 4 GB、重放 100 MB/s、校验 300 s，RTO 是多少？若要求 10 分钟，怎么改？RPO 如何做到 1 分钟以内？**
要点：RTO = 200,000/500 + 4,096/100 + 300 = 400 + 41 + 300 ≈741 s ≈12.35 min。改进：提高恢复带宽/并行恢复、用快照或增量、缩短校验（自动化冒烟）、预热副本；RPO 需要连续 WAL 归档，归档间隔 + 段填充 ≤60 s（如 30 s 归档 + 16 MB 段在 1 MB/s 下约 16 s，合计 ≤46 s）。还要定期演练，验证备份可读、WAL 连续与恢复时间达标。

## 参考资料

- [PostgreSQL Transaction Isolation](source:postgres-isolation)：官方文档（2026）；隔离级别、异常、SSI 与重试。
- [Kubernetes Operator pattern](source:k8s-operator)：官方文档（2026）；CRD + 控制器对账与恢复。
- [Kubernetes Leases](source:k8s-leases)：官方文档（2026）；节点心跳、leader election、`resourceVersion` 乐观并发与 fencing 边界。
- [DBOS Documentation](source:dbos-docs)：官方文档（2026）；数据库检查点、工作流/活动提交与恢复。
- [SQLite WAL](source:sqlite-wal)：官方文档（2025）；单写者、检查点与崩溃恢复（与并发边界相关的基础设施）。

## 覆盖检查与边界

本单元覆盖简报的全部要点：① 比较读已提交、可重复读与可序列化在并发认领、计数更新与跨行配额上的异常差异，并解释条件更新与写偏斜；② 说明 CAS 与行锁（`FOR UPDATE SKIP LOCKED`）用于任务认领，推导租约过期后的重叠窗口（区分冻结暂停恢复后 $\le h$ 与网络分区 $T_{\text{overlap}}$）与 fencing 条件写；③ 说明事务发件箱把状态写入与事件发布放进同一原子边界，推导中继吞吐、积压与至少一次发布语义；④ 推导 RPO/RTO、备份存储与恢复演练检测概率，说明保留策略与 PITR 演练；⑤ 区分事务发件箱、工作流历史/活动提交与 K8s 控制器对账/Lease 的边界与恢复角色。另含隔离级别、认领方案、跨系统一致性、备份策略与职责边界五张对比表、七条误区与三道自测题。

边界：run/task/step 实体、状态机与单行乐观并发归 [状态存储与核心数据模型](unit:agt.infra.persistence.state-model)；事件流排序、折叠、快照压缩与消费者幂等归 [事件日志与事件溯源](unit:agt.infra.persistence.event-log)；幂等键生成、数据库去重与检查点粒度归 [检查点与幂等键](unit:agt.infra.persistence.checkpoint-idempotency)；工作流历史的确定性重放、版本化与引擎谱系归 [持久执行引擎与确定性重放](unit:agt.infra.persistence.durable-exec)。队列/租约/fencing 的调度算法归 [队列、租约、并发与配额](topic:agt.infra.scheduling)；控制层的重试、租约与对账归 [重试、租约与对账](unit:agt.harness.recovery.retry-lease)；灾备流程与演练归 [RPO/RTO 与演练](unit:agt.infra.deployment.disaster-recovery)。本单元不重复这些主题的公式与实现。

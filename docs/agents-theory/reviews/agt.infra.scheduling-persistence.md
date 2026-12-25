# 队列、租约、并发与配额 / 状态存储与事件日志（agt.infra.scheduling / agt.infra.persistence）独立复核报告

- 复核日期：2026-12-25
- 复核范围：`agt.infra.scheduling`（主题页 + 4 单元：queue-leases、fencing、worker-pool、quota-rate）与 `agt.infra.persistence`（主题页 + 5 单元：state-model、event-log、checkpoint-idempotency、consistency-recovery、durable-exec），共 11 个文件
- 复核方法：完整通读 + 自动门禁（`node scripts/check-agents-topic.mjs`）+ 数值复算（node/python3）+ 来源元数据核对（`sources.json`，并用 curl 抽查 Temporal、Stripe、LangGraph、DBOS、Restate、Kubernetes、SQLite 官方页面）
- 统计：单元页 9 个；非空白字符约 168,883（单元页 152,110 + 主题页 16,773）；汉字约 85,031（单元页 77,759 + 主题页 7,272）

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| agt.infra.scheduling | 主题页 | Pass with fixes | SVG desc 称“配额位于下方横跨并发控制”，实际底栏是“共享约束”且只覆盖单元 2–3（minor）；篇幅略超目标（nit） |
| agt.infra.scheduling | agt.infra.scheduling.queue-leases | Pass with fixes | 重复重叠窗口公式 $W_{\text{dup}}\approx\min(g-T,h)$ 与冻结暂停模型不符（major）；$N=5$ 的退避和 $B=31$ s 多算一次退避，$t_{\max}$ 应为 1815 s（minor） |
| agt.infra.scheduling | agt.infra.scheduling.fencing | Pass with fixes | 把 $P-T$ 持有者重叠窗口当作写窗口，30 次过期写与算例一（4 s、200 次）矛盾（major）；Lease 推导 120 次 vs 算例三 40 次（minor）；Redlock 250 次同样按暂停期计写（minor）；心跳 89 s 与 10 s 周期不符（minor）；4,295/4,296 天取整不一致（nit） |
| agt.infra.scheduling | agt.infra.scheduling.worker-pool | Pass with fixes | 18 worker 实际 1.8 条/s、排空 61.25 s > 60 s，需 19 个（minor）；伪代码在 worker 循环内拒绝新任务、`T` 未入参（minor）；突发示例“5 s 完成 2 条”为稳态近似（nit） |
| agt.infra.scheduling | agt.infra.scheduling.quota-rate | Pass with fixes | 伪代码把配额耗尽与令牌桶耗尽合并为同一 `Retry-After`，配额耗尽且桶有令牌时会算出非正等待（minor） |
| agt.infra.persistence | 主题页 | Pass with fixes | SVG desc 称“第五个单元位于下方”，实际第五框在右上、底栏才是覆盖说明（minor）；篇幅略超目标（nit） |
| agt.infra.persistence | agt.infra.persistence.state-model | Pass with fixes | 8 worker 示例第三条“每轮成功概率 1/8、期望 8 轮”与 CAS 语义及前一条“立即重试只会继续失败”矛盾（minor）；40 MB vs 41 MB（nit） |
| agt.infra.persistence | agt.infra.persistence.event-log | Pass with fixes | 去重表按 $M\cdot D$ 计算（5,000 行/天、0.64 MB/天、4.48 MB/7 天），但按本单元定义与伪代码每个事件首次处理都写一行，应为 $M$ 行/天（1,000,000 行、128 MB/天、896 MB/7 天），差 200 倍（blocker） |
| agt.infra.persistence | agt.infra.persistence.checkpoint-idempotency | Pass with fixes | “UUIDv5 等价于 HMAC”与“不可猜测”性质冲突（minor）；“重试/恢复会生成新的 run_id/checkpoint_id/task_id”超出 LangGraph 文档原文（minor，需复核） |
| agt.infra.persistence | agt.infra.persistence.consistency-recovery | Pass with fixes | 25 s 重叠期按“worker 暂停到 90 s”却计 50 次工具调用，与暂停前提矛盾（major） |
| agt.infra.persistence | agt.infra.persistence.durable-exec | Pass with fixes | 80 步重放只计 80 条事件，与例二 $m=5$ 条/步口径不一致（minor）；“LangGraph 不提供工作流版本化/信号/查询”表述过绝对（minor） |

## 2. 逐单元发现

### agt.infra.scheduling.queue-leases 任务队列与租约语义

- [major] `src/content/handbook/agents/infra/scheduling/queue-leases.md:85-89` — 原文：“若旧 worker 暂停 $g>T$ 后恢复，新 worker 已经接管，旧 worker 若继续执行，就出现重叠。旧 worker 在下一次心跳时才会发现租约已失效……因此重叠窗口约为 $W_{\text{dup}}\approx\min(g-T,h)$。”核验：若暂停是 GC/调度饥饿等“进程冻结”，旧 worker 在 $t_a+g$ 恢复之前不能写外部系统；恢复后能写多久取决于它何时检查租约（下一次心跳，上界 $h$），与 $g-T$ 无关。$\min(g-T,h)$ 在 $g-T<h$ 时会低估：例如 $g=35$、$T=30$、$h=10$ 时公式给 5 s，但恢复后最坏仍有 10 s 的写窗口（若心跳恰在恢复后 10 s 才检查）。若把“重叠”定义为“B 在 $t_a+T$ 接管到旧 worker 发现失效”，则应为 $(g-T)+\text{检测延迟}$（$\le h$），也不是 min。若暂停是网络分区而进程仍在运行，旧 worker 可在整个 $g-T$ 窗口内写。→ 建议：明确失败模式；冻结暂停写“恢复后至下一次租约检查，$W_{\text{dup}}\le h$”；网络分区写“整个 $g-T$ 窗口可持续写”；同步核对第 185 行算例（5–10 s、20 次）与公式。
- [minor] `src/content/handbook/agents/infra/scheduling/queue-leases.md:103-107,214,220` — 原文：“$N=5$、$T=300$ s、$L=120$ s、退避 $1+2+4+8+16=31$ s，则 $t_{\max}=4\times420+120+31=1831$ s。”核验：（1）$N=5$ 次尝试之间只有 4 次退避（第 5 次失败后直接进死信，不再等待），$B=1+2+4+8=15$ s，故 $t_{\max}=4\times420+120+15=1815$ s；$D=1800$ s 短 15 s 而非 31 s，结论（1800 太短、应取 3600）不变。→ 建议把 $B$ 改为 15 s 并重算 1815/1785（或明确说明这里保守地把第 5 次失败后的退避也算入）。（2）该式“每次等待租约到期 T 并执行 L”隐含“执行结束后再等 T”（心跳续租到失败附近）的前提；若无心跳且 T 从领取时计，按第 71-75 行的模型重投间隔是 T，$t_{\max}\approx(N-1)T+L+B=4\times300+120+15=1335$ s，此时 $D=1800$ s 反而足够。→ 建议在式前写明“有心跳、最后一次续租在失败附近”的前提，否则“$D=1800$ 太短”对无心跳场景不成立。
- 其余未发现需修复问题。亮点：无心跳重复次数 $\lceil L/T\rceil$、有心跳暂停条件 $g>T$、恢复延迟 $T-h/2$、重试期望 $\mathbb{E}[A]=(1-f^N)/(1-f)$ 与死信概率 $f^N$ 的推导完整；$s=0.8,N=3$（1.24/0.8%）、$f=0.3,N=5$（1.4251/14,251 次/340.08 美元/24.3 条）均复算正确；优先级队列 600/60/120 s 等待与队列 vs 持久执行引擎的租约/所有权边界写得很清楚。

### agt.infra.scheduling.fencing 分布式锁、fencing token 与脑裂

- [major] `src/content/handbook/agents/infra/scheduling/fencing.md:70-74` — 原文：“$W_{\text{overlap}}=\max(0,t_a+P-(t_a+T))=P-T$……若 A 在恢复后仍按原计划写 $r_w$ 次/秒，且不检查令牌，则可能产生 $r_w(P-T)$ 次过期写。例：$T=30$ s、$P=45$ s、$r_w=2$ 次/s，重叠 15 s，可能 30 次过期写。”核验：$P-T$ 是“B 在 $t_a+T$ 接管到 A 在 $t_a+P$ 恢复”的持有者重叠窗口；若 A 是 GC 停顿/进程冻结，暂停期间不能写，恢复后写多久取决于它何时检查租约/令牌，并非 $P-T$。同一单元算例一（第 160-163 行，$T=30$、$P=45$、恢复 85 s）明确用“写 4 s 到 89 s、50 次/s → 200 次”，按同比例 2 次/s 只有 8 次，而不是 30 次；两处对同一场景给出不同模型。→ 建议：区分（a）冻结暂停：恢复后至下一次租约检查（$\le h$）的写窗口，如 $h=10$ s、$r_w=2$ → 最多 20 次；（b）网络分区/租约服务不可达但进程继续运行：A 可在整个 $P-T$ 窗口内写，$2\times15=30$ 次成立，但必须写明“分区”而非“暂停”。同时把第 128、160-163、178、182 行按同一口径统一。
- [minor] `src/content/handbook/agents/infra/scheduling/fencing.md:128`（与 `:182` 不一致） — 原文：“A 在 $t=40$ s 恢复……重叠窗口约 $42-36=6$ s……按每秒 20 次写，重叠期间最多约 120 次过期写”；而算例三（第 182 行）写“A 从 40 s 到 42 s 仍可能写，重叠约 2 s……按每秒 20 次写，最多 40 次过期写”。核验：A 在 36–40 s 处于暂停，不能写；120 次把暂停期也算进了写窗口。→ 建议推导处直接写“持有者重叠 6 s，但实际写窗口 40–42 s → 40 次”，与算例三一致。
- [minor] `src/content/handbook/agents/infra/scheduling/fencing.md:178,261` — 原文：“若客户端获得锁后暂停 $P=12$ s……重叠窗口约 $12-9.5=2.5$ s；按每秒 100 次写，最多约 250 次双写。”核验：客户端暂停期间不能写；若 12 s 后恢复并继续写，250 次需要它恢复后再写 2.5 s 才停止/检查，或需要“网络分区但进程继续运行”的假设。→ 建议按上一条的两种失败模式分别给数，或改为“若分区期间客户端继续写，2.5 s 内最多 250 次；若冻结暂停，恢复后至检查前最多 $r_w h$ 次”。
- [minor] `src/content/handbook/agents/infra/scheduling/fencing.md:160-163` — 原文：“A 每秒写 50 次、持续 4 s 直到下一次心跳检查（$t=89$ s）”。核验：本单元设定 A 每 10 s 续租（第 13 行），$t=40$ s 后暂停、$t=85$ s 恢复，按 10 s 周期下一次心跳应在 $t=90$ s（5 s），不是 89 s；按 50 次/s 应为 250 次而非 200 次（若按 4 s 则 200）。→ 建议把检查时刻改为 90 s（5 s、250 次），或说明心跳计时器在恢复后 4 s 触发的原因。
- [nit] `src/content/handbook/agents/infra/scheduling/fencing.md:98`（与 `:192`） — 第 98 行“32 位只够约 4,295 天”，第 192 行“≈4,296 天”。精确值 $2^{32}/(10^6/86400)/86400=4,294.97$ 天（取 4,295），用 $11.57$ 近似则 4,296.48 天。两处取整不一致。→ 建议统一为“约 4,295 天（约 11.8 年）”，或都注明近似口径。
- 其余未发现需修复问题。亮点：fencing token 拒绝证明（$t_2>t_1$、$L_{\max}\ge t_2>t_1$）与五个前提（单调、唯一发放者、资源端原子校验、每次写携带、不可伪造/回滚）写得完整；四条证明边界（读路径、旧写先到、跨资源、外部 SaaS 无条件写）尤其有价值；Kubernetes Lease 与 `resourceVersion` 的辨析、Redlock 的时钟/暂停批评与多数派相交分析均与来源一致。

### agt.infra.scheduling.worker-pool Worker pool、并发上限与抢占取消

- [minor] `src/content/handbook/agents/infra/scheduling/worker-pool.md:234` — 原文：“需要 $\mu_{\text{tot}}-\lambda_{\text{after}}\ge98/60\approx1.63$ 条/s，即把服务率提高到约 $1.83$ 条/s（约 18 个 worker，按每条 10 s 计）”。核验：18 个 worker × 0.1 条/s = 1.8 条/s，排空 $98/(1.8-0.2)=61.25$ s，仍大于 60 s；19 个 worker（1.9 条/s）排空 $98/1.7\approx57.6$ s。→ 建议改为“约 19 个 worker”（或“18–19 个”）。
- [minor] `src/content/handbook/agents/infra/scheduling/worker-pool.md:163-171` — 伪代码第 3–4 行在 worker 循环内 `if Q.depth > K: 拒绝新任务并返回 429 + Retry-After`。核验：worker 不是生产者入口，无法向新任务返回 429；准入/拒绝应在入队侧或网关实施。另 `Q.depth > K` 在容量为 $K$ 时应为 `>=`；第 171 行 `Q.reserve(visibility=T)` 使用的 $T$ 未列入第 164-165 行输入。→ 建议把准入检查移到 enqueue/网关，补 $T$ 输入，并明确 $K$ 的边界条件。
- [nit] `src/content/handbook/agents/infra/scheduling/worker-pool.md:103-107` — 原文：“5 s 内到达 100 条，服务完成约 2 条，积压约 $(20-0.4)\times5=98$ 条”。核验：若 4 个 worker、每任务 10 s 且从 $t=0$ 才开始，前 5 s 完成 0 条（积压约 100 条）；2 条是稳态服务率的流体近似。→ 建议注明“按稳态服务率近似”，或写“前 5 s 约完成 0–2 条，积压约 98–100 条”。
- 其余未发现需修复问题。亮点：Little 定律与 Erlang C 公式、$C(4,3)=0.5094$/$W_q=5.094$ s/$L=4.528$ 与 $C(5,3)=0.2362$/$W_q=1.181$ s/$L=3.354$、$N=6$ 的 0.33 s 全部复算正确；突发 98 条/排空 490 s、取消延迟 1,000 vCPU·s/25,000 token、检查点 $I^*=\sqrt{2C_c/r}=77.5$ s/12.9%、心跳 $H-h/2=25$ s 均正确；取消传播、信号量死锁与“心跳线程必须独立”讲得具体。

### agt.infra.scheduling.quota-rate 配额、公平共享与限流

- [minor] `src/content/handbook/agents/infra/scheduling/quota-rate.md:164-186`（关键在 `:172-173`） — 伪代码：“if node.remaining < cost or node.bucket.tokens < cost: rollback 已预占; return 拒绝(429, retry_after=ceil((cost-tokens)/rate))”。核验：两种拒绝原因被合并。若 `node.remaining < cost`（配额耗尽）而桶仍有令牌（`tokens ≥ cost`），`(cost-tokens)/rate ≤ 0`，会返回非正等待；配额耗尽的重试时间应由配额窗口/重置时间决定（可能是下月），不是令牌桶补充时间。另 `tokens`、`rate` 未在输入或局部变量中显式定义（应为 `node.bucket.tokens` / `node.bucket.rate`）。→ 建议拆分两种拒绝：配额耗尽返回 429/403 + 配额重置时间（或明确 `Retry-After` 口径）；令牌桶不足返回 429 + `ceil((cost-tokens)/rate)`；补全变量定义。
- 其余未发现需修复问题。亮点：令牌桶 $b/c=15$ 步、$c/r=8$ s、30 步 120 s、持续 2 步/s 时 8 s 耗尽；漏桶 20 请求 1.9 s；层级配额 $\min(60,40)=40$、拒绝率 33.3%、token 预算 10M/4M/50k/8k 最多 6 步；准入 $Q_{\text{high}}=40$、100 条 25 s、6 vs 4 的 30 s 增长；重试放大 1.248/1.875；WFQ 1:2:3 与借用、最大最小公平、noisy neighbor 46.7% 全部复算正确。

### agt.infra.persistence.state-model 状态存储与核心数据模型

- [minor] `src/content/handbook/agents/infra/persistence/state-model.md:194-196` — 原文：“若某 worker 固定重试同一行直到成功，其成功概率每轮为 $1/8$，期望尝试轮数为 $1/(1/8)=8$，期望失败 7 次”。核验：第 195 行已指出“失败者立即重试同一行，只会继续失败”；一旦一个 worker 把行改为 `running`/`version=8`，其余 7 个的 `WHERE version=7 AND status='queued'` 永远不匹配，成功概率为 0，不是每轮 1/8。$1/8$ 的几何模型只适用于“每轮行都被重置为 queued、8 个 worker 重新竞争”的假想场景。→ 建议删除该条，或改写为“若 8 个 worker 反复竞争一个每轮重置的队列位置，某 worker 每轮胜率 1/8、期望 8 轮”，并明确与真实任务认领（成功后行不再 queued）的区别。
- [nit] `src/content/handbook/agents/infra/persistence/state-model.md:167`（与 `:230`） — 第 167 行“1 万次元数据更新按每行 4 KiB 页计约 40 MB”，第 230 行“$10{,}000\times4\ \text{KiB}=40{,}960{,}000$ B≈41 MB”。→ 统一为“约 41 MB（40.96 MB）”或都写 40.96 MB。
- 其余未发现需修复问题。亮点：条件更新/乐观并发与“读—改—写”丢失更新的反例清晰；SQLite WAL 单写者吞吐 238/588 次/秒、检查点 27.3 s、长读事务 WAL 90 MB、内联 150 GB vs 引用 24 MB（6,250 倍）、WAL 20 GB vs 40.96 MB（约 500 倍）均复算正确；LangGraph thread/checkpoint 到 run/task/step 的映射与命名冲突提醒很实用。

### agt.infra.persistence.event-log 事件日志与事件溯源

- [blocker] `src/content/handbook/agents/infra/persistence/event-log.md:127-131,177,236` — 原文：“若每天处理 $M$ 条事件、重复投递比例 $D$，则每天写入的去重行数约为 $M\cdot D$……$S_{\text{dedup}}\approx M\cdot D\cdot s_d\cdot T_{\text{ret}}$。”例二：“每天重复事件 $1{,}000{,}000\times0.005=5{,}000$ 条……每天新增 $5{,}000\times128=640{,}000$ B $=0.64$ MB；保留 7 天约 4.48 MB”，并称“去重表的大小由重复量与保留期决定，而不是由事件总量决定”。核验：按本单元第 57 行定义（“消费者处理事件 e 后，把 $(consumer\_id,event\_id)$ 写入去重表”）与第 122-124、139-148 行伪代码，消费者对**每个事件**（包括首次投递）都执行 `INSERT INTO processed(consumer_id, event_id) ... ON CONFLICT DO NOTHING`，首次处理即插入一行，重复投递只冲突不新增行。因此每天新增行数 = $M=1{,}000{,}000$，不是 $M\cdot D=5{,}000$；去重表存储 = $1{,}000{,}000\times128$ B = 128 MB/天，7 天 = 896 MB，不是 0.64 MB/天、4.48 MB，相差 200 倍。第 177 行末句“若每条事件都写去重行且保留 90 天，则 $1{,}000{,}000\times128\times90=11.52$ GB”反而算对了全量口径，却把它当作另一种可选方案；第 236 行自测 Q3 答案重复了 4.48 MB 的错误口径。同主题 `checkpoint-idempotency.md:220` 对副作用去重表按“每个副作用步骤写一行”（$20\times10{,}000=200{,}000$ 行/天）计算，口径正确，可作对照。只有“偏移表（每流 1 行）+ 有界乱序窗口去重表（约窗口大小行）”的两层设计才可能让去重表行数不随 $M$ 线性增长，但本单元未给出该模型。→ 建议：（a）把公式改为 $S_{\text{dedup}}\approx M\cdot s_d\cdot T_{\text{ret}}$，并重算例二：128 MB/天、7 天 896 MB、90 天 11.52 GB；把“由重复量与保留期决定”改为“由事件总量 $M$ 与保留期 $T_{\text{ret}}$ 决定，重复比例 $D$ 只决定重复投递次数，不增加去重表行数”；同步修正第 236 行自测答案。（b）若确实想讲偏移表 + 窗口去重表，需明确写出窗口 $W$ 与行数 $\approx W$（或乱序事件数），不要用 $M\cdot D$。
- 其余未发现需修复问题。亮点：折叠公式与归纳正确性、快照截断等价关系、schema 演进“只增不改/upcaster”、消费者去重伪代码与 $O(|E|)$ 复杂度都清楚；日志增长 900 KB/运行、45 GB/天、1.35 TB/30 天、快照 450 KB/运行、450 ms/37.5% 全部复算正确；工作流历史=事件日志与确定性重放的边界清晰（除上述去重表口径）。

### agt.infra.persistence.checkpoint-idempotency 检查点与幂等键

- [minor] `src/content/handbook/agents/infra/persistence/checkpoint-idempotency.md:43` — 原文：“$K=\operatorname{HMAC}_{k_s}(...)$，或等价地由稳定字段派生的 UUIDv5。性质包括：……**不可猜测**（用密钥做 HMAC，防止他人伪造键读取响应）。”核验：UUIDv5 是无密钥的 SHA-1 命名空间派生，确定性与唯一性等价，但不具备“不可猜测”性质；知道 `tenant/run_id/step_id/tool/args` 的任何人都能算出同一个键，若键暴露给下游或作为查询凭证，可被伪造读取响应。→ 建议改为“若键只在内部使用且不需要防猜测，可用 UUIDv5；若键会暴露给下游或作为能力凭证，应使用带密钥的 HMAC-SHA256（或对 UUIDv5 再做 HMAC）”，并把“等价”限定为“确定性/唯一性等价”。
- [minor] `src/content/handbook/agents/infra/persistence/checkpoint-idempotency.md:205` — 原文：“LangGraph 的故障容忍文档给出的关键建议是：幂等键必须从已经持久化的状态派生，或先在独立步骤中持久化，因为重试/恢复会生成新的 `run_id`/`checkpoint_id`/`task_id`”。核验：LangGraph 故障容忍文档（2026-12-25 抓取）原文只说明“重试会从节点开头重跑；幂等键必须在副作用前已持久化，不要在同一节点内临时生成并依赖返回值”，并给出 `execution_info` 字段说明（`run_id` 为 “Run ID for the current execution”），未明确写“重试/恢复会生成新的 run_id/checkpoint_id/task_id”。→ 建议改为文档原文口径（“重试会重新进入节点，节点内临时生成的键不会进入已提交状态；键必须从已持久化状态派生或先在独立步骤持久化”），或注明该 ID 变化结论需按 LangGraph 版本复核。
- 其余未发现需修复问题。亮点：副作用崩溃窗口表（写意图前/后、调用期间、写结果前/后、检查点后）、$k^*=\sqrt{2C_{cp}/(p\,c_{redo})}=9.13$ 与 $C(9)=31.1$ ms/步、$C(20)=41.7$ ms、64 位/128 位碰撞 $1.08\times10^{-9}$/$5.9\times10^{-29}$ 均复算正确；Stripe API v1 的 24 小时过期/响应缓存/参数比较与 API v2 语义已核对官方文档，DBOS `@DBOS.workflow()`/`@DBOS.step()`/`SetWorkflowID` 与 LangGraph 检查点增长问题也已核对。

### agt.infra.persistence.consistency-recovery 并发控制、一致性边界与恢复

- [major] `src/content/handbook/agents/infra/persistence/consistency-recovery.md:96-102,203-210` — 原文：“worker 暂停到 $t_{\text{resume}}=90$ s……旧 worker 在 90 s 恢复，重叠 $90-65=25$ s。若旧 worker 每秒发起 2 次工具调用，重叠期内最多有 $2\times25=50$ 次调用可能与新 worker 重复。”第 210 行又写“若每次调用 100 ms，25 s 内串行执行的理论上限约 250 次……最多 50 次调用”。核验：$T_{\text{pause}}=90$ s 表示 worker 在 65–90 s 期间被暂停（GC/调度饥饿），这段时间不能发起工具调用；50 次只有在“网络分区但进程继续运行”或“恢复后继续运行 25 s 才检查 epoch/租约”的假设下成立。若按冻结暂停，恢复后到下一次租约/epoch 检查（$\le h=20$ s）最多 $2\times20=40$ 次（若恢复即检查则为 0）；25 s 的 250 次上限同样假设了暂停期可执行。→ 建议明确失败模式：冻结暂停时 65–90 s 写次数为 0，恢复后到检查前最多 $2h$ 次；网络分区时 25 s 内 50 次成立。把“暂停”与“分区”分开写并给出对应数字。
- 其余未发现需修复问题。亮点：PostgreSQL 隔离级别异常表（READ COMMITTED/REPEATABLE READ/SERIALIZABLE）、条件 UPDATE 在 READ COMMITTED 下依赖 EvalPlanQual 的安全结论、“先 SELECT 再 UPDATE”与写偏斜的区分都很准确；CAS/`FOR UPDATE SKIP LOCKED`/租约+fencing 对比表清晰；事务发件箱原子性、至少一次发布、$X_{\text{relay}}=20{,}000$ 条/s、积压 180 MB/31.6 s 清空、RPO 76 s、RTO 740.96 s/12.35 min、备份 2,228 GB、演练 $1-0.9^3=27.1\%$ 与 29 次达 95% 全部复算正确。

### agt.infra.persistence.durable-exec 持久执行引擎与确定性重放

- [minor] `src/content/handbook/agents/infra/persistence/durable-exec.md:118,176` — 原文：“若 80 步产生 80 条已记录活动结果，重放 $80\times0.5$ ms $=40$ ms，加加载 100 ms，共约 140 ms，约为重做的 $160{,}000/140\approx1{,}143$ 分之一。”核验：按本单元定义（历史含活动调度/开始/完成等事件）与例二（$m=5$ 条事件/步），80 步应约 400 条事件，重放约 $400\times0.5=200$ ms，加加载 100 ms≈300 ms，比值约 533；若坚持 80 条，应说明“简化假设每步只计 1 条活动完成事件”。→ 建议统一事件口径（用 $N\cdot m$ 或明确简化假设）并同步第 176 行。
- [minor] `src/content/handbook/agents/infra/persistence/durable-exec.md:240`（及 `:157`） — 原文：“LangGraph checkpointer……不提供跨服务活动历史、工作流版本化、信号/查询、定时器等引擎语义”。核验：LangGraph 文档提供 `interrupt()`（人工中断）与 graph migrations（增删节点/边不破坏已有线程的 resume），并有 “Re-execution and idempotency” 说明；“不提供信号/查询、定时器”对 Temporal 式原语大致成立，但“工作流版本化”表述过绝对。→ 建议改为“不提供 Temporal 式的跨服务活动历史、工作流历史版本化、外部信号/查询与持久定时器；图迁移与 interrupt 不等价于这些引擎原语”。
- 其余未发现需修复问题。亮点：确定性重放伪代码（匹配历史/执行未完成/非确定性错误）、重放收益与历史体积、Temporal 51,200 事件/50 MB 与 10,240 事件/10 MB 告警（已核对官方文档）、2,000 步 11.72 MiB、50 MB 约 8,533 步（体积先到）、continue-as-new 1,500 步 8.79 MiB、部署重叠 25%/500 个工作流、活动重试 0.992、重复调用 20 次/天全部复算正确；五种引擎的状态归属/部署取舍与“引擎内恰好一次≠外部恰好一次”边界清晰。

## 3. 主题页发现

### agt.infra.scheduling 主题页（`src/content/handbook/agents/infra/scheduling.md`）

- [minor] `src/content/handbook/agents/infra/scheduling.md:38`（与 `:48-49` 不一致） — SVG `<desc>` 写“配额位于下方横跨并发控制”，但图中底栏（x=196、宽 356）是“共享约束：时间预算 · 幂等键 · 租约令牌 · 拒绝与重试语义”，横跨单元 2–3，并不在单元 4（配额，x=580）下方。→ 建议把 desc 改为“共享约束横跨锁与并发控制”，或把底栏移到单元 4 下方并改成配额相关说明。
- [nit] 非空白字符 7,770（目标 3,000–6,000，`content-brief.md:61`），高于目标区间；内容为知识树、演进、路线、前沿的综合，不是单元摘要拼接，可保留。
- 其余良好：SVG XML 合法（`role="img"`、`<title>`/`<desc>`、`aria-labelledby` 有效、ID 唯一），`<figcaption>` 纯文本；链接本主题全部 4 个单元及 runtime/workspace/persistence/scaling/observability/deployment/sys.inf.serving/harness.recovery 等 topic/unit/branch/path/story；学习路线 A/B/C、可观察成果、三条前沿（持久执行所有权、Lease/fencing 辨析、流控与配额进调度层，均标“官方文档”）与开放问题齐全；与单元分工表边界明确。

### agt.infra.persistence 主题页（`src/content/handbook/agents/infra/persistence.md`）

- [minor] `src/content/handbook/agents/infra/persistence.md:39`（与 `:46,48-50` 不一致） — SVG `<desc>` 写“第五个单元位于下方并横向覆盖前四个单元”，但图中单元 5 的方框在右上（x=608、y=18），下方虚线框（y=106）才是“单元 5 横向覆盖：把前四个单元……组合成可重放的工作流引擎”的说明。→ 建议把 desc 改为“第五个单元在右侧，下方虚线框说明其横向覆盖前四个单元”。
- [nit] 非空白字符 9,003（目标 3,000–6,000），高于目标区间；内容为状态模型→事件日志→检查点幂等→一致性恢复→持久执行的知识树、演进、路线与前沿综合，不是单元摘要拼接，可保留。
- 其余良好：SVG XML 合法、`role="img"`/`<title>`/`<desc>`/`aria-labelledby` 有效、`<figcaption>` 纯文本；链接全部 5 个单元及 harness.recovery/scheduling/workspace/runtime/observability/deployment/sys.inf 等跨主题链接；学习路线 A/B/C、五条可观察成果、四组前沿（持久执行、检查点状态模型、Stripe 幂等契约、事件日志保留，均标证据类型）与开放问题齐全；与单元分工、与 harness.recovery 的边界（控制层 vs 存储/引擎层）写得清楚。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| agt.infra.scheduling.queue-leases | 无（5/5 覆盖） | 无（问题动机、先修直觉、定义假设、推导、伪代码与复杂度、手算、对比表、误区、前沿、自测、参考与覆盖边界齐全） | 与 fencing/worker-pool/quota-rate、harness.recovery、persistence.durable-exec 边界明确；暂停/分区写窗口口径需与 fencing/consistency-recovery 统一（见 §2） |
| agt.infra.scheduling.fencing | 无（5/5 覆盖） | 无 | 与 queue-leases/worker-pool/quota-rate、harness.recovery、persistence、deployment 边界明确；Lease 辨析已覆盖研究缺口；暂停/分区写窗口口径需统一 |
| agt.infra.scheduling.worker-pool | 无（5/5 覆盖） | 无 | 与 queue-leases/fencing/quota-rate、harness.loop/recovery、runtime/scaling 边界明确 |
| agt.infra.scheduling.quota-rate | 无（5/5 覆盖） | 无 | 与 queue-leases/fencing/worker-pool、scaling/sys.inf/observability/deployment/harness 边界明确 |
| agt.infra.persistence.state-model | 无（5/5 覆盖） | 无 | 与 event-log/checkpoint-idempotency/consistency-recovery/durable-exec、harness/workspace/observability 边界明确 |
| agt.infra.persistence.event-log | 无（5/5 覆盖；keypoint 4 的去重表存储模型算例有 blocker） | 无 | 与 state-model/checkpoint-idempotency/consistency-recovery/durable-exec 边界明确；与 checkpoint-idempotency 的去重表行数口径不一致（见 §2） |
| agt.infra.persistence.checkpoint-idempotency | 无（5/5 覆盖） | 无 | 与 state-model/event-log/consistency-recovery/durable-exec、harness/scheduling 边界明确 |
| agt.infra.persistence.consistency-recovery | 无（5/5 覆盖） | 无 | 与 state-model/event-log/checkpoint-idempotency/durable-exec、scheduling/harness/deployment 边界明确；暂停/分区写窗口口径需统一（见 §2） |
| agt.infra.persistence.durable-exec | 无（5/5 覆盖） | 无 | 与 state-model/event-log/checkpoint-idempotency/consistency-recovery、harness/scheduling 边界明确 |

补充：9 个单元均包含问题动机、定义/假设/符号、推导/机制、手算示例、对比权衡、≥6 条误区/反例、前沿与开放问题（均标注证据类型且含 2024+ 来源）、3–4 道自测题及答案要点、参考资料与覆盖检查；所有 `agents.json` keypoints 均实质覆盖。来源元数据核对：`temporal-docs` 2025、`inngest-docs`/`restate-docs`/`dbos-docs`/`k8s-leases`/`k8s-operator`/`k8s-concepts`/`postgres-isolation`/`langgraph-docs` 2026、`sqlite-wal` 2025、`langgraph-persistence` 2024、`stripe-idempotent` 2024、`kleppmann-locking` 2016、`fowler-eventsourcing` 2005 与 `sources.json` 一致；正文均标为官方文档/工程博客/经典工程文章，未误标为预印本/同行评议；2024+ 来源（Temporal 2025、Inngest/Restate/DBOS/Kubernetes 2026、Stripe/LangGraph 2024）实际支撑前沿讨论。

## 5. 门禁输出

- `node scripts/check-agents-topic.mjs agt.infra.scheduling` → `count: 0`，`problems: []`；文件：queue-leases 18,260 chars / fencing 18,355 / worker-pool 19,729 / quota-rate 20,108 / topic 7,770；各单元 formulas 153–232、tables 30–42、codeBlocks 1、sourceLinks 6–14、internalLinks 11–20；格式项全部通过。
- `node scripts/check-agents-topic.mjs agt.infra.persistence` → `count: 0`，`problems: []`；文件：state-model 16,587 / event-log 11,616 / checkpoint-idempotency 14,633 / consistency-recovery 16,975 / durable-exec 15,847 / topic 9,003；各单元 formulas 66–115、tables 28–52、codeBlocks 1–2、sourceLinks 8–17、internalLinks 13–19；格式项全部通过。
- 说明：自动门禁只检查结构/链接/格式/占位语/证据类型关键词，不检查上文数值、推导与来源语义；本报告的 blocker/major 均未被门禁捕获。另已用脚本核对全部 `topic:`/`unit:`/`branch:`/`path:`/`story:` 链接（0 个不可解析）、frontmatter 与 `agents.json` 的 uid/title/order/kind（全部一致）、H1/标题公式/表格裸竖线/显示公式行内混排（均未发现），以及审计口径的 28 字 shingle 跨单元重叠（≥8 的 pair 为 0）。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/agents/infra/persistence/event-log.md:127-131,177,236` — 去重表按 $M\cdot D$ 计算（5,000 行/天、0.64 MB/天、4.48 MB/7 天），与“每个事件首次处理都写一行”的定义/伪代码矛盾，实际应为 $M$ 行/天（1,000,000 行、128 MB/天、896 MB/7 天），差 200 倍 — 改为 $S_{\text{dedup}}\approx M\cdot s_d\cdot T_{\text{ret}}$ 并重算例二与自测 Q3；或明确写“偏移表+有界乱序窗口去重表”的两层模型与窗口行数，不再用 $M\cdot D$。
2. [major] `src/content/handbook/agents/infra/scheduling/fencing.md:70-74`（并见 `:128,160-163,178,182`） — 把 $P-T$ 持有者重叠窗口当作写窗口，$r_w(P-T)=30$ 次过期写与算例一 4 s/200 次矛盾 — 区分冻结暂停（恢复后至租约检查，$\le h$）与网络分区（可持续写整个 $P-T$），重算 20 次/30 次并统一全单元口径。
3. [major] `src/content/handbook/agents/infra/scheduling/queue-leases.md:85-89` — $W_{\text{dup}}\approx\min(g-T,h)$ 不是冻结暂停或网络分区任一模型的正确上界（$g-T<h$ 时低估；恢复后写窗口应 $\le h$，或为 $(g-T)+$检测延迟） — 按失败模式重写公式与示例。
4. [major] `src/content/handbook/agents/infra/persistence/consistency-recovery.md:96-102,203-210` — 明确写“worker 暂停到 $t_{\text{resume}}=90$ s”，却计 65–90 s 内 50 次工具调用（250 次上限），暂停期间无法调用 — 冻结暂停改为恢复后至检查前 $\le 2h$ 次（如 40 次），或把 50 次限定为“网络分区但进程继续运行”。
5. [minor] `src/content/handbook/agents/infra/scheduling/queue-leases.md:103-107,214,220` — $N=5$ 只有 4 次退避，$B=15$ s、$t_{\max}=1815$ s（不是 31 s/1831 s）；且该式隐含“执行结束后再等 T”（心跳续租到失败附近），无心跳口径下 $t_{\max}\approx1335$ s、$D=1800$ 足够 — 修正 $B$ 并写明前提。
6. [minor] `src/content/handbook/agents/infra/scheduling/fencing.md:128`（与 `:182`） — 同一 Lease 场景推导写 120 次、算例三写 40 次 — 统一为“持有者重叠 6 s，但 A 在 36–40 s 暂停，实际写 40–42 s → 40 次”。
7. [minor] `src/content/handbook/agents/infra/scheduling/fencing.md:178,261` — Redlock“暂停 12 s → 250 次双写”假设暂停期间可写 — 按冻结/分区两种假设分别给数或改写。
8. [minor] `src/content/handbook/agents/infra/scheduling/fencing.md:160-163` — 心跳 10 s 周期下 $t=85$ s 恢复，下次检查应为 90 s（5 s、250 次），不是 89 s（4 s、200 次） — 统一时间线。
9. [minor] `src/content/handbook/agents/infra/scheduling/worker-pool.md:234` — 18 worker = 1.8 条/s，排空 61.25 s > 60 s；需 19 个 — 改为“约 19 个 worker”或“18–19 个”。
10. [minor] `src/content/handbook/agents/infra/scheduling/worker-pool.md:163-171` — 伪代码在 worker 循环内“拒绝新任务”、`Q.depth > K` 应为 `>=`、`T` 未入参 — 把准入移到 enqueue/网关，补 `T`，明确容量边界。
11. [minor] `src/content/handbook/agents/infra/scheduling/quota-rate.md:164-186`（`:172-173`） — 配额耗尽与令牌桶耗尽共用 `ceil((cost-tokens)/rate)`，配额耗尽且桶有令牌时会得到非正等待；`tokens`/`rate` 未定义 — 拆分两种拒绝语义与重置时间，补变量定义。
12. [minor] `src/content/handbook/agents/infra/persistence/state-model.md:194-196` — “固定重试同一行每轮成功概率 1/8、期望 8 轮”与 CAS 语义及前一条“只会继续失败”矛盾 — 删除或改写为“每轮重置的竞争场景”。
13. [minor] `src/content/handbook/agents/infra/persistence/checkpoint-idempotency.md:43` — “UUIDv5 等价于 HMAC”与“不可猜测”冲突 — 限定 UUIDv5 仅用于确定性/唯一性，暴露给下游时用带密钥 HMAC。
14. [minor] `src/content/handbook/agents/infra/persistence/checkpoint-idempotency.md:205` — “重试/恢复会生成新的 run_id/checkpoint_id/task_id”超出 LangGraph 文档原文 — 改为文档原文口径或注明需按版本复核。
15. [minor] `src/content/handbook/agents/infra/persistence/durable-exec.md:118,176` — 80 步只计 80 条事件，与 $m=5$ 条/步不一致（应为约 400 条、约 300 ms、比值约 533） — 统一事件口径或明确简化假设。
16. [minor] `src/content/handbook/agents/infra/persistence/durable-exec.md:240`（及 `:157`） — “LangGraph 不提供工作流版本化/信号/查询/定时器”过绝对（有 interrupt/graph migrations） — 限定为“Temporal 式”原语并区分 interrupt/图迁移。
17. [minor] `src/content/handbook/agents/infra/scheduling.md:38` — SVG desc“配额位于下方横跨并发控制”与底栏“共享约束”/单元 4 位置不符 — 改 desc 或移动底栏。
18. [minor] `src/content/handbook/agents/infra/persistence.md:39` — SVG desc“第五个单元位于下方”与第五框在右上、底栏为覆盖说明不符 — 改 desc。
19. [nit] `src/content/handbook/agents/infra/scheduling/fencing.md:98` vs `:192`（4,295/4,296 天）、`state-model.md:167` vs `:230`（40/41 MB）、`worker-pool.md:103-107`（“5 s 完成 2 条”为稳态近似） — 统一取整/注明近似。
20. [nit] 两个主题页非空白字符 7,770/9,003，高于 3,000–6,000 目标区间；内容为综合与导航，可保留。

## 7. 亮点与总体判断

- **总体判断**：两个主题的正文质量高、结构完整、机制与算例密集，9 个单元全部实质覆盖 `agents.json` 的 keypoints，九类认知要素齐全，误区均能指出假设被破坏后的具体现象，自测题附可核对答案要点；来源元数据与证据类型标注准确，2024+ 官方文档实际支撑前沿讨论。**建议在修复 §6 的 1 项 blocker、3 项 major 及 minors 后验收通过（Pass with fixes）**。自动门禁两主题均 `count: 0`，但门禁不覆盖本报告发现的数值/模型问题。
- **可保留的优质解释/算例**：
  - `scheduling/queue-leases`：可见性超时/心跳/恢复延迟与重试期望 $\mathbb{E}[A]=(1-f^N)/(1-f)$ 的完整推导，以及“队列租约 vs 工作流所有权”的边界；幂等键构造与去重窗口 $D>t_{\max}$ 的算例实用。
  - `scheduling/fencing`：fencing token 拒绝证明、五个前提、四条证明边界，以及 Kubernetes Lease/`resourceVersion` 不是存储层 fencing token 的辨析——直接补齐了调研笔记指出的高频误区与研究缺口。
  - `scheduling/worker-pool`：Erlang C 推导与 $N=4/5$ 对照、检查点最优间隔 $I^*=\sqrt{2C_c/r}$、取消传播与独立心跳线程；把“worker 数≠总并发数”“取消≠回滚”“心跳≠可靠死亡判定”讲透。
  - `scheduling/quota-rate`：令牌桶/漏桶、层级配额路径最小值、WFQ/最大最小公平与重试放大；7 个算例覆盖突发、准入、公平与 noisy neighbor，全部可复算（除伪代码拒绝语义小问题）。
  - `persistence/state-model`：SQLite WAL 单写者吞吐/检查点/WAL 增长、工件内联 vs 对象存储引用、LangGraph thread/checkpoint 映射与命名冲突提醒。
  - `persistence/event-log`：折叠/快照等价、schema 演进、幂等消费者伪代码与“工作流历史就是事件日志”的边界（除去重表存储模型 blocker）。
  - `persistence/checkpoint-idempotency`：副作用崩溃窗口表、$k^*$ 推导与 64/128 位碰撞概率；Stripe/DBOS/LangGraph 语义已核对官方文档。
  - `persistence/consistency-recovery`：PostgreSQL 隔离级别异常表、EvalPlanQual、写偏斜、事务发件箱、RPO/RTO 与演练检出概率；把“Lease 不是 fencing token”与“主从复制不能替代备份”讲清。
  - `persistence/durable-exec`：确定性重放伪代码、Temporal 历史上限（已核对 51,200 事件/50 MB、10,240 事件/10 MB）、版本化策略、五种引擎谱系与“引擎内恰好一次≠外部副作用恰好一次”边界。
  - 两个主题页均承担了综合、演进、边界与导航职责，不是单元摘要拼接；SVG 结构合法、figcaption 纯文本。
- **残余风险**：
  1. 本主题证据以官方文档/工程博客为主（Temporal 2025、Inngest/Restate/DBOS/Kubernetes 2026、Stripe/LangGraph 2024），无同行评议或受控基准；Temporal 历史上限、Inngest flow control、LangGraph 故障容忍语义会随版本文档变化，建议主代理在发布前按 `sources.json` 的访问日期再核对一次。
  2. `checkpoint-idempotency.md:205` 关于 LangGraph 重试生成新 `run_id/checkpoint_id/task_id` 的说法未在本次抓取的官方页面找到原文，标记“需主代理复核”。
  3. `fencing`/`queue-leases`/`consistency-recovery` 三处对“暂停期间是否可写”的模型不统一，修复时需三处同步，避免只改一处造成新的跨单元矛盾。
  4. 主题页篇幅高于目标区间（7,770/9,003 vs 3,000–6,000），内容质量高；若全站有统一长度门禁，需主代理确认是否接受。

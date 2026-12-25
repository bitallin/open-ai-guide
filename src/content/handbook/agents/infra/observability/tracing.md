---
uid: agt.infra.observability.tracing
kind: unit
title: 分布式追踪与 Agent span 建模
description: 从一次 Agent 运行跨模型、工具、沙箱与子代理的断链问题出发，说明 trace/span 建模、W3C traceparent 传播、并发子代理的父子与链接表达，以及尾部采样的存储账本与失效条件。
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

一个客服 Agent 在第 14 步超时。平台日志里有 6 条模型调用记录、4 条工具日志和 2 条沙箱 stdout，但每条日志只带自己的时间戳和一段请求 ID：模型日志用的是供应商请求 ID，工具日志用的是网关请求 ID，沙箱日志只有容器名。运维想知道“第 14 步的超时是不是因为第 9 步沙箱命令卡住、导致子代理一直等结果”，却无法把三段日志拼成一条因果链。另一类问题同样常见：同一任务里两个子代理并发运行，某个子代理调用模型时读到了另一个子代理的上下文，于是 trace 里所有子 span 都挂到最后一个子代理下面，延迟归因全错。

这类问题的根源不是“日志不够多”，而是缺少统一的**追踪模型**：一次 Agent 运行应当形成一个端到端 trace；每个模型请求、工具调用、沙箱命令、子代理与审批各占一个 span；span 通过 trace ID、span ID 与父 span ID 组成调用树；跨 HTTP、消息队列与异步任务的边界时，用 W3C Trace Context 把上下文显式传过去。与此同时，追踪数据会迅速膨胀：若平台每天运行 200 万次 Agent 任务、每次平均 35 个 span、每个 span 约 2 KB，原始 span 就达到 140 GB/天；全量保留 30 天需要 4.2 TB。于是还必须理解**采样**：哪些 trace 值得留下，尾部采样为什么能保住错误与长尾延迟，代价又是什么。

本单元回答四个问题：trace 与 span 如何建模才能表达 Agent 的嵌套与并发？W3C `traceparent`/`tracestate` 传了什么、在异步任务中为什么容易断链或错接？并发子代理的 fan-out/fan-in 该用父子关系还是 span links？如何按错误率与长尾延迟做尾部采样并估算存储与缓冲？

学完本单元，你应能：

1. 说明 trace 表示端到端任务、span 表示模型调用/工具执行/沙箱命令/子代理，并给出 span 的核心字段与时钟假设。
2. 解析 W3C `traceparent` 的 55 字符格式，说明 `trace-id`、`parent-id`、`trace-flags` 的语义与非法值处理，以及 `tracestate` 的作用。
3. 解释同步调用、线程池、消息队列与异步协程中的上下文传播，诊断断链与错接。
4. 用父子关系或 span links 表达并发子代理的 fan-out/fan-in，并计算并行墙钟时间与错误率放大。
5. 推导头部采样下稀有错误的观测方差、尾部采样的保留比例与缓冲内存，解释 GenAI 语义约定迁库对平台接入的影响。

## 先修、直觉与定义符号

先修是 [Agent Loop 与状态机](topic:agt.harness.loop) 中的 observe-think-act 循环、[observe-think-act 循环](unit:agt.harness.loop.cycle) 的步骤边界，以及 [权限、审批与安全边界](topic:agt.harness.permissions) 中的审批动作；这些概念决定 span 的切分点。本单元只讲“如何采集与组织运行链路”，trace 拿到之后如何做错误定位归 [轨迹评估与错误定位](unit:agt.harness.eval.trajectory)；属性字段与指标口径归 [GenAI 语义约定与指标](unit:agt.infra.observability.genai-telemetry)；审计与成本分别归 [审计日志、脱敏与合规留存](unit:agt.infra.observability.audit) 与 [Token 计费、成本归因与预算控制](unit:agt.infra.observability.cost)。

直觉上，trace 是一棵**飞行记录仪式的调用树**：根节点是“用户任务”，子节点是“规划模型调用”“检索工具”“沙箱命令”“子代理 A”；每个节点记录开始/结束时间、状态、关键属性和子节点。跨服务时，调用方把一张**行李牌**（trace context）放进 HTTP 头或消息属性，接收方取出后继续在同一棵树上挂子节点；如果行李牌丢了，接收方会新建一棵树，于是断链；如果两个并发任务共用一张可变的行李牌，就会错接。采样则像**机场安检抽检**：头部采样在入口就决定“这班飞机留不留记录”，成本低但可能漏掉事故；尾部采样等飞机落地、看到是否延误或出事后才决定，能保住异常，但需要把整段记录暂存在缓冲区。

直觉有三条边界。第一，**父子树不是因果图的全部**：批量消费、fan-in 汇合、一个事件触发多个下游时，严格的树会丢失“多对多”关系，需要 span links。第二，**时间戳不是完全可信的**：不同主机时钟可能有偏移，跨机 span 的起止时间可能倒挂，分析时应结合父子关系、每机单调时钟与持续时间，而不是只看绝对时间排序。第三，**追踪不是审计**：trace 可以采样、可以滚动删除、属性可以脱敏，它服务调试；审计要求完整与不可否认，不能用采样后的 trace 代替。

**定义（trace 与 span）**：一次端到端任务对应一个 trace，由唯一的 `trace_id` 标识。trace 内的每个操作是一个 span，包含：`trace_id`、`span_id`、`parent_span_id`（根 span 为空）、名称（如 `invoke_agent`、`chat`、`execute_tool`、`sandbox.exec`）、开始与结束时间、状态（OK/ERROR/UNSET）、属性（模型名、工具名、token 数等）以及事件。span 之间通过 `parent_span_id` 组成树；不能用父子表达的关系用 `links` 指向其他 span 上下文。

**定义（span context 与传播头）**：span context 至少包含 `trace_id`、`span_id` 与 `trace_flags`。W3C Trace Context Level 1 用 `traceparent` 头在服务间传递它，格式为：

$$
\text{traceparent} = \texttt{00-}\langle\text{trace-id}_{32\text{hex}}\rangle\texttt{-}\langle\text{parent-id}_{16\text{hex}}\rangle\texttt{-}\langle\text{flags}_{2\text{hex}}\rangle
$$

其中版本 `00` 为当前版本，`trace-id` 是 16 字节（32 个十六进制字符），`parent-id` 是 8 字节（16 个十六进制字符），`flags` 是 1 字节，最低位 `01` 表示“已采样”。`tracestate` 是键值对列表，用于携带供应商特定的追踪状态；规范限制列表成员数量与总长度，接收方应转发自己不认识但合法的条目。

| 符号 | 含义 | 单位/约定 |
| --- | --- | --- |
| $N$ | 每天 Agent 运行次数（trace 数） | 次/天 |
| $S$ | 每次运行平均 span 数 | 个 |
| $s$ | 单个 span 平均存储大小 | KB |
| $\lambda$ | trace 到达率，$\lambda=N/86400$ | 次/秒 |
| $W$ | 尾部采样等待窗口 | 秒 |
| $e$ | 运行级错误率 | 无量纲 |
| $l$ | 长尾延迟运行占比（如超过 p99） | 无量纲 |
| $r$ | 对普通运行额外随机保留比例 | 无量纲 |
| $p$ | 头部采样比例 | 无量纲 |
| $T_i$ | 第 $i$ 个子任务持续时间 | 秒 |

**假设与口径**：W3C Trace Context Level 1 的字段格式与非法值规则以规范为准；OpenTelemetry 的 SDK 与收集器实现上下文注入/提取与采样；span 大小按压缩前的典型属性与事件估算，真实值取决于是否采集提示与响应内容。日运行量、span 数与错误率在算例中为示意值，不代表任何厂商实测。跨主机时钟不同步时，span 的绝对起止时间可能有偏差，父子关系与持续时间仍可用；需要精确全局排序时应先做时钟校正或在同一节点内使用单调时钟。

## 推导、原理与机制

### trace/span 建模：从一次运行到调用树

建模的第一步是确定**一个 trace 的边界**。对普通请求型 Agent，一个用户任务对应一个 trace；对长时运行、跨天等待审批或 durable execution 工作流，整条任务可能持续数天、产生数万 span，此时应把一次“运行段”作为一个 trace，段与段之间用 links 连接，或按工作流/会话定义 trace 层级，避免单棵 trace 无限增长。根 span 通常是编排器的 `invoke_agent`，其子 span 包括：

- 模型调用：`chat`（或流式 chat），属性包含请求模型、供应商、输入/输出 token、结束原因；
- 工具调用：`execute_tool`，属性包含工具名、调用 ID、参数摘要（敏感参数脱敏）、结果状态；
- 沙箱命令：`sandbox.exec` 或平台自定义 span，属性包含命令摘要、退出码、CPU/内存/出网用量；
- 子代理：`invoke_agent`，作为父 span 的子节点，内部再挂它自己的模型与工具 span；
- 审批：`approval` span 或事件，记录审批人、决策与等待时间。

一个最小 span 记录可以写成：

$$
\text{span}_i = \bigl(\text{trace\_id},\ \text{span\_id}_i,\ \text{parent}_i,\ \text{name}_i,\ t^{\text{start}}_i,\ t^{\text{end}}_i,\ \text{status}_i,\ \text{attrs}_i,\ \text{links}_i\bigr).
$$

其中 `status` 取 OK/ERROR/UNSET；错误 span 应同时记录错误类型与是否可重试，否则后续只能看到“红了”，无法区分工具 4xx、模型限流与沙箱超时。span 的父子关系必须由运行时显式传递，而不是靠“时间上相邻”推断；时间相邻在并发场景会把兄弟 span 误判为父子。

### W3C traceparent 的解析与校验

`traceparent` 的固定部分长 $2+1+32+1+16+1+2=55$ 个字符。设 `trace-id` 有 128 位随机空间，若平台每天产生 $N$ 个 trace，两个 trace 碰撞的概率可用生日界估算：

$$
P_{\text{collision}} \approx 1-\exp\!\left(-\frac{N^2}{2\cdot 2^{128}}\right) \approx \frac{N^2}{2^{129}}.
$$

取 $N=2\times10^{6}$，$N^2=4\times10^{12}$，$2^{129}\approx6.8\times10^{38}$，碰撞概率约 $5.9\times10^{-27}$，可以忽略。若把 trace-id 截短到 64 位，同一 $N$ 下碰撞概率约 $N^2/(2\cdot2^{64})\approx1.08\times10^{-7}$，单日仍小，但在长期累计与多租户合并时风险上升，因此规范使用 128 位。

校验规则来自 W3C 规范：版本 `ff` 非法；`trace-id` 与 `parent-id` 全零非法；版本 `00` 的 `flags` 只有最低位有定义，其余位保留。接收方解析失败时不应崩溃，而应把该请求当作新 trace 的根（或按平台策略拒绝），并记录一条“上下文提取失败”事件。`tracestate` 是逗号分隔的 `key=value` 列表，键名小写、不能重复，规范限制最多 32 个成员、总长度不超过 512 字符；它不承载业务数据，只承载供应商追踪状态，不能把租户 ID、用户 ID 等敏感字段塞进去。

### 上下文传播：同步、异步与队列

同步 HTTP 调用最直接：调用方在发请求前把当前 span context 注入 `traceparent`（以及可选的 `tracestate`、`baggage`），接收方从请求头提取，创建子 span。问题出在**边界**：

1. **线程池/协程切换**：上下文通常存在线程局部变量或 `contextvars` 中；把任务提交给线程池、`asyncio.create_task` 或定时器时，如果不显式复制上下文并在执行前 attach，子任务会看不到父 context，创建新的 root trace，表现为断链。
2. **消息队列与异步任务**：生产者在消息头中写入 `traceparent`，消费者从消息头提取；若只把上下文放在内存全局变量，进程重启或跨节点消费后必然丢失。消费者处理批量消息时，若把整批消息都挂到“最后一条消息”的 context，就会错接；正确做法是为每条消息建立 span 并用 links 指向触发它的上游 span。
3. **并发共享可变上下文**：多个协程共用一个全局 context 变量，后启动的任务覆盖先启动的任务，导致 span 的父 ID 指向错误对象。表现是 trace 树里出现“不可能”的父子关系，例如沙箱子 span 挂在模型 span 下、两个子代理的子 span 交叉。
4. **采样标记**：`flags=01` 表示上游已决定采样；接收方通常尊重该标记，但在多租户平台中，来自不可信客户端或第三方 SDK 的 `sampled=1` 可能被用来强制写入大量数据，收集器应有自己的采样策略并记录覆盖原因。

### 并发子代理：父子关系与 span links

设编排器并行启动 $n$ 个子代理，第 $i$ 个子代理持续 $T_i$ 秒，编排器的派发与汇总开销为 $T_{\text{oh}}$。若串行执行，总时间约为 $\sum_i T_i$；并行执行时，墙钟时间由最慢的子代理决定：

$$
T_{\text{parallel}} = \max_{i=1,\dots,n} T_i + T_{\text{oh}},
\qquad
\text{加速比} = \frac{\sum_{i=1}^{n} T_i}{\max_i T_i + T_{\text{oh}}}.
$$

若 $n=8$、每个子代理 2.0 秒、汇总开销 0.1 秒，则串行 16.0 秒、并行 2.1 秒，加速比约 7.62 倍。注意 trace 中“父 span 的持续时间”不等于“子 span 持续时间之和”：父 span 覆盖整个 fan-out/fan-in 窗口，约为 2.1 秒，而 8 个子 span 的持续时间之和是 16.0 秒；看板若把父子持续时间直接相加会重复计时。

表达 fan-out/fan-in 有两种方式：

- **父子关系**：编排器 span 保持打开，每个子代理作为它的子 span；所有子 span 结束后，编排器再关闭。适合“一对多、且父操作确实覆盖整个并行窗口”的场景，树结构清晰。
- **span links**：当关系是多对多（例如批量消费 100 条消息产生 1 个汇总 span，或 3 个上游任务汇入 1 个 join span），或父 span 在派发后已经结束、无法保持打开时，用 links 指向所有触发 span。links 不改变父子树，但保留因果关系，适合 fan-in 与异步事件。

错误率也会被并发放大。设每个子代理独立失败概率为 $q$，fan-in 要求全部成功，则运行级成功率为 $(1-q)^n$。当 $q=0.1$、$n=8$ 时，单 span 错误率 10%，但运行级失败率为 $1-0.9^8=1-0.430=57.0\%$。这说明**span 错误率与任务错误率是两个分母**：前者按 span 计，后者按运行计；做 SLO 或告警时必须写清口径，不能把 10% 的 span 错误率当成 10% 的任务失败率。

### 尾部采样：保留什么、代价是什么

采样分两类。**头部采样**在 trace 开始时按概率 $p$ 决定是否记录，实现简单、存储可预测，但会随机丢掉错误与长尾；**尾部采样**等 trace 的所有 span 到达（或等待窗口 $W$ 超时）后，根据错误、延迟、属性决定保留，能保住异常，但收集器必须缓存尚未决策的 trace。

先看头部采样对稀有错误的观测能力。设每天 $N$ 次运行，运行级错误率 $e$，头部采样比例 $p$，则被观测到的错误数 $X\sim\text{Binomial}(N, ep)$，期望与变异系数为：

$$
\mathbb{E}[X]=Nep,
\qquad
\mathrm{CV}(X)=\frac{\sqrt{Nep(1-ep)}}{Nep}\approx\frac{1}{\sqrt{Nep}}.
$$

取 $N=100{,}000$、$e=0.5\%$、$p=1\%$，则 $\mathbb{E}[X]=100{,}000\times0.005\times0.01=5$，$\mathrm{CV}\approx1/\sqrt{5}=44.7\%$。也就是说，每天平均只能看到 5 个错误样本，错误率估计的相对波动接近一半；若要求 $\mathrm{CV}\le10\%$，需要 $Nep\ge100$，即 $p\ge100/(100{,}000\times0.005)=20\%$。这就是“1% 头部采样足够调试”这一说法在低错误率下失效的原因。

尾部采样把决策推迟到 trace 结束。设错误运行占比 $e$、长尾运行占比 $l$、两者独立（重叠 $el$），对既非错误也非长尾的运行再随机保留比例 $r$，则保留比例为：

$$
f_{\text{keep}} = e + l - el + r\bigl(1-(e+l-el)\bigr).
$$

取 $e=3\%$、$l=1\%$、$r=5\%$，则 $e+l-el=0.0397$，$f_{\text{keep}}=0.0397+0.05\times0.9603=0.0877$，即保留 8.77% 的 trace。按每天 200 万次运行、每次 35 个 span、每个 span 2 KB 计算，单次 trace 约 70 KB，全量存储 $2\times10^6\times70\text{ KB}=140\text{ GB/天}$；尾部采样后约 $140\times0.0877=12.28\text{ GB/天}$，下降 91.2%。30 天保留量从 4.2 TB 降到约 368 GB。

代价是收集器内存。若 trace 在最后一个 span 到达后才决策，收集器需缓存等待窗口 $W$ 内到达的 trace：

$$
M_{\text{buffer}} \approx \lambda \cdot W \cdot s_{\text{trace}},
\qquad
\lambda=\frac{N}{86400}.
$$

代入 $N=2\times10^6$、$W=30$ 秒、$s_{\text{trace}}=70\text{ KB}$：$\lambda=23.15$ 次/秒，$M\approx23.15\times30\times70\text{ KB}\approx48.6\text{ MB}$。这是平均值；若错误率突增或某类 trace 特别大，峰值会更高。此外，尾部采样还要处理**迟到 span**：分布式系统中某个子 span 可能在决策之后才到达，常见策略是等待窗口 + 最大 trace 时长上限，超过上限的 trace 先按已有信息决策，迟到 span 记录到“不完整 trace”指标。若业务要求“所有错误必留”，错误标记必须在 trace 结束前可靠传播到收集器，否则尾部采样也看不到。

### 伪代码：上下文传播、span 创建与尾部采样

```text
输入: 请求 headers/payload, 当前上下文 ctx, 采样策略 policy,
      下游 HTTP 客户端, 异步队列 Q
输出: span 记录流, trace 级 keep/drop 决策
1  function handle_request(headers, payload):
2      ctx ← extract_traceparent(headers)      # 失败: 新建 trace_id, ctx 为 root
3      span ← start_span(name="invoke_agent", parent=ctx, attrs=...)
4      try:
5          child ← start_span("chat", parent=span)
6          resp ← call_model(payload, headers=inject(child.ctx))
7          child.set_attrs(tokens, finish_reason); child.end(OK)
8          for each subagent task i in parallel:
9              snap_i ← copy_context(span.ctx)   # 每个任务独立快照
10             submit(worker, args=(snap_i, task_i))
11         join ← start_span("fan_in", links=[c.ctx for c in children])
12         join.end(OK)
13     except err:
14         span.end(ERROR, err_type=classify(err))
15     finally:
16         span.end()
17 # 异步 worker
18 function worker(snap, task):
19     attach(snap)                              # 执行前恢复上下文
20     child ← start_span("invoke_agent", parent=snap)
21     ...
22 # 尾部采样器
23 on_trace_complete(trace):
24     if trace.has_error or trace.p99_latency or rand() < policy.r:
25         keep(trace)
26     else: drop(trace)
27 on_timeout(trace, W): decide_with_partial(trace); mark_incomplete(trace)

复杂度: 单 span 注入/提取 O(1); 组装一棵含 S 个 span 的 trace O(S);
        尾部缓冲 O(λ·W·s_trace); 树内存 O(S); 每条 trace 决策 O(1)。
```

## 手算示例

### 示例一：解析 traceparent 并判断断链

收到的请求头为：

```text
traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01
```

按 55 字符格式拆分：版本 `00`（合法）；`trace-id` 为 `4bf92f3577b34da6a3ce929d0e0e4736`，32 个十六进制字符即 128 位，不是全零；`parent-id` 为 `00f067aa0ba902b7`，16 个十六进制字符即 64 位，不是全零；`flags` 为 `01`，最低位为 1，表示上游已采样。接收方应创建 `trace_id` 相同的子 span，其 `parent_span_id` 设为 `00f067aa0ba902b7`。

若收到的 `flags` 是 `00`，ID 仍合法，但表示上游未采样；接收方可以按本地策略决定是否采样（例如错误路径强制采样），但必须在属性里记录“采样决定被本地策略覆盖”。若 `trace-id` 为 32 个 `0` 或 `parent-id` 为 16 个 `0`，或版本为 `ff`，则该头非法：接收方应丢弃并新建 root span，同时记录一条 `trace_context_invalid` 事件。断链诊断时先查这个事件：若大量请求都出现“新建 root”，说明上游没有注入、代理剥掉了头，或跨队列时没有把上下文写入消息属性。

### 示例二：fan-out 的关键路径与运行级失败率

一次运行中，编排器先调用规划模型 1.8 秒，然后并行执行三件事：检索工具 0.8 秒、沙箱命令 2.1 秒、两个子代理分别 1.2 秒与 1.6 秒；最后调用汇总模型 1.1 秒，编排开销合计 0.2 秒。串行总工作量为：

$$
1.8+0.8+2.1+1.2+1.6+1.1=8.6\text{ 秒}.
$$

并行段的墙钟时间取最大值 $\max(0.8,2.1,1.2,1.6)=2.1$ 秒，因此关键路径为：

$$
T_{\text{critical}} = 1.8 + 2.1 + 1.1 + 0.2 = 5.2\text{ 秒}.
$$

相对于串行 8.6 秒，加速比约 $8.6/5.2=1.65$ 倍（若只算并行段则为 $2.1+0.2$ 秒对 5.7 秒）。这说明 trace 看板上的“根 span 5.2 秒”与“子 span 时长求和 8.6 秒”并不矛盾：前者是关键路径，后者是资源占用总量。若两个子代理各有 10% 的独立失败概率，且汇总要求全部成功，则运行级成功率为 $0.9^2=0.81$；若并行段包含 8 个这样的子代理，成功率降到 $0.9^8\approx0.430$，运行级失败率 57.0%，远高于单 span 的 10%。

### 示例三：尾部采样的存储与缓冲

按前文设定：$N=2\times10^6$ 次/天、$S=35$、$s=2$ KB、$e=3\%$、$l=1\%$、$r=5\%$、$W=30$ 秒。单 trace 大小 $S\cdot s=35\times2=70$ KB。

全量：$2\times10^6\times70\text{ KB}=1.4\times10^8\text{ KB}=140\text{ GB/天}$。

保留比例：$f=0.03+0.01-0.0003+0.05\times(1-0.0397)=0.0877$，保留约 $175{,}430$ 条/天，存储 $140\times0.0877=12.28\text{ GB/天}$，30 天约 368 GB。

缓冲：$\lambda=2\times10^6/86{,}400=23.15$ 条/秒，$M=\lambda W s_{\text{trace}}=23.15\times30\times70\text{ KB}\approx48{,}611\text{ KB}\approx48.6\text{ MB}$。

若把错误率降到 0.2%，同样策略下 $f\approx0.002+0.01-0.00002+0.05\times0.988=0.0614$，存储约 8.6 GB/天；但错误样本变少，若要保证每天至少 100 个错误样本，需要错误运行数 $N e\ge100$，即 $e\ge0.005\%$ 或提高采样窗口/保留策略。采样策略必须同时看“存储预算”和“最少可分析样本量”。

### 示例四：头部采样的观测误差

取 $N=100{,}000$、$e=0.5\%$、$p=1\%$，每天期望观测错误 $Nep=5$ 个，$\mathrm{CV}\approx1/\sqrt{5}=44.7\%$。若希望相对误差不超过 10%，需 $Nep\ge100$：在 $N=100{,}000$、$e=0.5\%$ 下，$p\ge100/500=20\%$，采样后的存储量是 1% 方案的 20 倍。这个算例说明：低错误率场景下，头部采样要么贵，要么看不清；尾部采样用“先缓存、后决策”换取了对稀有异常的选择性保留，代价是缓冲与决策延迟。

## 对比、变体与权衡

表 1 比较四类可观测数据。它们可以共享 `trace_id`，但存储、保留与用途不同。

| 数据类型 | 粒度 | 主要用途 | 典型保留 | 能否采样 |
| --- | --- | --- | --- | --- |
| trace/span | 一次运行及每个操作 | 定位失败步骤、长尾延迟、调用链 | 短（天级） | 可以，尾部采样 |
| metrics | 聚合计数/直方图 | 告警、SLO、容量规划 | 中长（月级） | 聚合，不需逐条保留 |
| log | 单条事件/文本 | 详细排错、异常堆栈 | 短到中 | 可以，但注意错误日志 |
| audit event | 合规动作 | 取证、责任认定 | 长（按法规/政策） | 不可随意采样 |

表 2 比较并发结构的表达方式。

| 场景 | 推荐结构 | 原因 | 失效风险 |
| --- | --- | --- | --- |
| 编排器启动 $n$ 个子代理并等待全部完成 | 父子关系 | 父 span 覆盖整个并行窗口，树清晰 | 父 span 过早结束会导致子 span 无父；看板误把时长相加 |
| 批量消费消息并汇总 | span links | 多对多关系，树无法表达 | 只挂最后一个上游会错接 |
| 异步任务在父请求结束后才执行 | links 到触发 span | 父 span 已结束，不能保持打开 | 不传上下文会新建 root trace |
| 长时工作流跨天等待审批 | 分段 trace + links | 避免单 trace 无限增长 | 段间不链接会丢因果 |

表 3 比较采样策略。

| 策略 | 决策时机 | 优点 | 代价/风险 | 适用 |
| --- | --- | --- | --- | --- |
| 头部采样 | trace 开始 | 实现简单、存储可预测 | 稀有错误被随机丢弃；低错误率下误差大 | 高流量、调试要求低 |
| 尾部错误采样 | trace 结束 | 错误全保留 | 需缓存；错误标记须可靠传播 | 故障排查、SLO |
| 尾部延迟采样 | trace 结束 | 保留长尾，定位慢请求 | 延迟阈值需按分位数设定；慢 trace 体积大 | 性能分析 |
| 组合/自适应 | 结束或动态 | 按预算调节比例 | 策略复杂、需监控采样率与偏差 | 多租户平台 |

## 误区、反例与失效条件

1. **误区：日志里带了 trace ID 就等于有分布式追踪。** 只有 ID、没有 `span_id`、`parent_span_id`、起止时间与状态，就无法还原调用树，也无法区分“第 9 步沙箱卡住”与“第 14 步模型本身慢”。可分析的 trace 必须能重建父子关系与时间线。
2. **误区：异步任务会自动继承上下文。** 线程池、`asyncio` 任务、消息队列、定时器都可能丢失线程局部/上下文变量；必须显式快照并在执行前恢复。反例：生产者把 `traceparent` 放在内存字典里，消费者换了一个进程，trace 全变成新 root，监控上表现为“调用链数量翻倍、每个 trace 只有一个 span”。
3. **误区：所有因果都能用父子树表达。** 批量消费 100 条消息产生 1 个汇总 span，或 3 个上游任务汇入 1 个 join span，严格的树只能选一个父节点；必须用 links 指向全部上游。否则根因分析会漏掉其他上游。
4. **误区：头部采样 1% 足够发现错误。** 在 $N=100{,}000$、$e=0.5\%$ 时，1% 采样每天只看到 5 个错误，变异系数 44.7%；错误率估计可能差一倍。低错误率场景应使用尾部采样或提高采样率，并报告采样后的置信区间。
5. **误区：尾部采样没有额外成本。** 尾部采样要缓存等待窗口内的完整 trace；按示例三，30 秒窗口、每天 200 万次运行需要约 48.6 MB 平均缓冲，若 trace 更大、窗口更长或流量高峰，内存会成倍上升；还要处理迟到 span、决策超时与不完整 trace。
6. **误区：OpenTelemetry GenAI 语义约定已经稳定。** 截至 2026 年，GenAI 语义约定已从主 semconv 仓库迁至独立仓库，schema 为 `semconv-genai-dev`，仍属开发态，字段与覆盖范围可能变动；接入 Langfuse/LangSmith 等平台时，平台私有字段与 OTel 标准字段的映射需要固定版本并做回归。
7. **误区：上游传来的 `sampled=1` 一定可信。** 外部客户端或第三方 SDK 可以伪造采样标记，让平台强制存储大量数据，形成存储放大；收集器应执行本地采样策略并记录覆盖原因。
8. **反例：一个 trace 覆盖整条长时工作流。** 若任务持续 3 天、每秒产生事件，单 trace 的 span 数可能达到数十万，查询、存储与可视化都会退化；应分段、用 links 连接，或把 trace 边界定义在“一次运行段”而不是“整个工作流”。

## 研究前沿与开放问题

2024–2026 年的变化主要集中在**语义约定迁移**与**平台接入**，证据以官方仓库、开放标准与官方文档为主（非同行评议论文），需要按访问日期与 schema 版本引用：

- **GenAI 语义约定迁库与开发态**：OpenTelemetry GenAI 语义约定已迁至独立仓库（[OpenTelemetry GenAI 语义约定仓库](source:otel-genai-repo)，2026，官方仓库），覆盖 GenAI client 的 span/metrics/events、MCP 与各 provider 约定，schema URL 为 `semconv-genai-dev`；主文档页也已标记迁移（[Semantic Conventions for GenAI](source:otel-genai)，2025，开放标准）。对追踪的影响是：agent span 与 MCP 工具调用有了统一命名的方向，但属性名、事件结构与指标单位仍在演进，平台不能假设字段永久不变。
- **平台接入与版本锁定**：Langfuse（[Langfuse 文档](source:langfuse-docs)，2025，官方文档）与 LangSmith（[LangSmith Observability](source:langsmith-observability)，2024，官方文档）都以 trace/span 树组织模型调用、工具与评估，并提供私有属性与反馈挂载。接入时应明确“哪些字段是 OTel 标准、哪些是平台扩展”，并在升级 SDK 时做字段映射回归；否则标准迁移会变成数据迁移。
- **上下文传播基础**：W3C Trace Context Level 1（[W3C Trace Context](source:w3c-trace-context)，2021，W3C 标准）定义了 `traceparent`/`tracestate` 的格式与转发规则；OpenTelemetry 文档（[OpenTelemetry 文档](source:otel-docs)，2026，官方文档）给出 traces/metrics/logs 与上下文传播的实现约定。这些是成熟基础，但跨消息队列、跨 MCP/A2A 工具协议、跨 durable execution 重放的上下文传递仍缺少统一语义。

开放问题包括：如何为长时/可重放工作流定义 trace 边界与跨段链接；如何在尾部采样中既保留所有错误又控制缓冲与迟到 span；如何让 MCP 工具调用、子代理与模型调用在同一 trace 中有一致命名；如何在不泄露租户数据的前提下跨组织传播 trace context；以及当平台私有字段与 OTel 标准冲突时，如何做可逆映射与迁移。

## 自测与面试追问

以下题目用于自测，不是企业真题。

**1. 概念：trace 与 span 的区别是什么？一次包含两个并发子代理的 Agent 运行，trace 树应该长什么样？**
要点：trace 表示端到端任务，span 表示一次操作（模型调用、工具执行、沙箱命令、子代理、审批）。根 span 是编排器；两个子代理各是一个子 span，内部再挂它们自己的模型与工具 span；若需要表达汇合或批量关系，用 links 指向多个上游，而不是只挂一个父节点。

**2. 计算：`traceparent: 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01` 的版本、trace ID 长度、父 span ID 长度与采样标记分别是什么？若 flags 为 `00` 呢？**
要点：版本 00；trace-id 32 个十六进制字符=128 位；parent-id 16 个十六进制字符=64 位；flags=01 表示已采样。flags=00 表示未采样，但 ID 仍合法，接收方可按本地策略决定是否采样并记录覆盖原因。

**3. 计算：8 个子代理各 2 秒、并行开销 0.1 秒，串行与并行墙钟各多少？若每个子代理失败率 10% 且要求全部成功，运行级失败率多少？**
要点：串行 16.0 秒；并行 2.1 秒；加速比约 7.62 倍。运行级成功率 $0.9^8\approx0.430$，失败率约 57.0%，不能用单 span 的 10% 代替。

**4. 计算：每天 200 万次运行、每次 35 个 span、每 span 2 KB，全量存储多少 GB/天？若错误率 3%、长尾 1%、其余随机保留 5%，保留比例与存储是多少？30 秒等待窗口的缓冲内存约多少？**
要点：单 trace 70 KB；全量 140 GB/天；保留比例 $0.03+0.01-0.0003+0.05\times0.9603\approx8.77\%$，约 12.28 GB/天；30 天约 368 GB；缓冲 $\lambda W s\approx23.15\times30\times70\text{ KB}\approx48.6\text{ MB}$。

**5. 诊断：监控显示每个 trace 只有一个 span，且调用链数量是请求数的 3 倍，最可能是什么问题？**
要点：上下文没有跨异步边界传播，子任务各自新建 root trace；常见原因是线程池/协程未复制上下文、消息队列未写 `traceparent`、或代理剥掉了头。检查 `trace_context_invalid` 事件、消息属性与 SDK 注入/提取配置；修复后应看到父子关系恢复、trace 数量回落到请求数量级。

**6. 设计：平台要求“所有错误 trace 必留，普通 trace 只留 5%，存储不超过每天 20 GB”，你会如何设置采样策略并监控？**
要点：尾部采样保留全部错误与长尾；按每日 trace 量计算保留比例，使 $N\cdot f\cdot s_{\text{trace}}\le20\text{ GB}$；监控实际采样率、缓冲内存、迟到 span 比例与不完整 trace 比例；对伪造 `sampled=1` 的客户端执行本地策略覆盖；定期用原始计数校验采样偏差。

## 参考资料

- [W3C Trace Context](source:w3c-trace-context)：W3C 标准（2021）；`traceparent`/`tracestate` 格式、校验与转发规则。
- [OpenTelemetry 文档](source:otel-docs)：官方文档（2026）；traces/metrics/logs、上下文传播与采样实现。
- [OpenTelemetry GenAI 语义约定仓库](source:otel-genai-repo)：官方仓库（2026，访问日期 2026-12-25）；GenAI client span/metrics/events、MCP 与 provider 约定，schema 为 `semconv-genai-dev`。
- [Semantic Conventions for GenAI](source:otel-genai)：开放标准（2025）；模型/工具调用的 trace 与指标语义约定（页面已标记迁移）。
- [Langfuse 文档](source:langfuse-docs)：官方文档（2025）；LLM 追踪、提示管理与评估平台。
- [LangSmith Observability](source:langsmith-observability)：官方文档（2024）；trace、评估与监控。

## 覆盖检查与边界

本单元覆盖知识数据的全部要点：① trace 表示端到端任务，span 表示模型调用、工具执行、沙箱命令与子代理，给出字段与建模规则；② W3C `traceparent`/`tracestate` 传递 trace ID、父 span ID 与采样标记，给出 55 字符解析、校验与 128 位碰撞界；③ 并发子代理通过父子关系或 span links 表达 fan-out/fan-in，给出并行墙钟、加速比与运行级失败率推导；④ 按错误率与长尾延迟做尾部采样，给出头部采样观测方差、保留比例与缓冲内存手算；⑤ 说明 OTel GenAI 约定已迁至独立仓库、含 agent span 与 MCP 约定，并给出接入 Langfuse/LangSmith 时的版本风险。另含伪代码、三张对比表、四个手算示例、八条误区/反例与六道自测题。

边界：属性字段、指标定义、TTFT 与 token 分布归 [GenAI 语义约定与指标](unit:agt.infra.observability.genai-telemetry)；审计事件、脱敏、不可变存储与合规留存归 [审计日志、脱敏与合规留存](unit:agt.infra.observability.audit)；token 计价、成本归因与预算熔断归 [Token 计费、成本归因与预算控制](unit:agt.infra.observability.cost)；拿到 trace 后如何做错误定位与训练数据构造归 [轨迹评估与错误定位](unit:agt.harness.eval.trajectory)；Agent 循环与终止条件归 [Agent Loop 与状态机](topic:agt.harness.loop)；平台 SLO 与告警归 [平台部署与运维](topic:agt.infra.deployment)。本单元不展开这些主题的实现与指标推导。

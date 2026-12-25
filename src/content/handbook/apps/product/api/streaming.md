---
uid: "app.product.api.streaming"
kind: unit
title: "流式输出与增量协议"
description: "从 SSE 事件流与增量块出发，推导 TTFT、TPOT 与取消收益，设计内容重组、半截 JSON 处理、断线与错误恢复，并说明流式体验的指标与边界。"
order: 2
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

一次性返回的接口让用户盯着空白页等完整回答：若首 token 需 0.8 秒、之后每 token 25 毫秒、输出 600 token，用户要等约 15.8 秒才看到第一个字。改成流式后，0.8 秒就能显示首段文字，但工程复杂度随之上升：响应不再是一个 JSON，而是一串事件；文本是增量片段，工具参数甚至以半截 JSON 到达；用量与停止原因常出现在流尾；连接中断时已显示的内容收不回来，重试还可能重复扣费或重复执行工具。

本单元回答：SSE 流如何分帧与重组？事件类型如何映射成块与停止原因？半截 JSON、取消、断线与错误重建的语义是什么？TTFT、TPOT、TBT 如何计算与区分？界面上“生成中/停止”如何与协议状态一致？

学完本单元，你应能：

1. 按事件类型重组文本、工具参数、停止原因与用量，并处理跨包分帧与 UTF-8 增量解码。
2. 推导 TTFT、TPOT、总延迟与感知等待缩减，区分事件间隔与 token 间隔。
3. 设计取消、断线、错误事件与重试的状态机，说明哪些情况不能透明重试。
4. 计算取消带来的输出 token 节省与断线重算浪费，并给出可观测指标。
5. 识别“流式降低总成本”“每个 delta 都能直接解析”“重连可续传”等误区。

## 先修与直觉

先修是 [消息、工具与多模态请求协议](unit:app.product.api.protocol)（消息块、工具调用 ID、停止原因与用量）与 [Token 计费、批处理与缓存](unit:app.product.api.cost)（输出 token、缓存前缀与取消计费）；首 token 慢、队列与 prefill 对 TTFT 的影响见 [服务指标、调度与容量](topic:sys.inf.serving)。

直觉：非流式像**等整本译稿送印后再取**，流式像**同声传译的逐句字幕**。字幕按行滚动，但网络只负责搬字节，不保证“一包一条字幕”；一条字幕可能跨两个网络包，也可能几行挤在一个包里。工具参数像口述一份表格，先说到 `{"city":"上`，再说 `海","days":3}`，听众必须按表头索引把碎片拼起来，整句结束才能填表；中途挂断时，只能把未填完的表标为不完整。直觉边界：流式改善的是**可见时间**，不减少生成 token 数，也不保证服务端在客户端断开后立刻停止；它把“一次解析”变成“状态机 + 增量解析 + 恢复语义”。

## 定义、符号与假设

**定义（SSE 事件）**：服务器发送事件（Server-Sent Events，SSE）以文本行承载；`event:` 指定事件名，`data:` 携带数据，空行表示一个事件结束；流中可有注释或心跳。事件在传输层按字节流到达，客户端必须做行缓冲与增量 UTF-8 解码，不能把单个 TCP/HTTP 分块当完整事件。

**定义（流式响应）**：一次生成对应有序事件序列 $e_1,\dots,e_m$，客户端维护状态机：请求已发 → 已收到 `message_start` → 若干内容块（文本或工具调用）增长 → 停止原因与用量 → 流结束。工具调用按块索引 $j$ 组装；文本增量与参数增量分别累加，只有块结束后才把参数当完整 JSON 校验。

**定义（体验指标）**：TTFT 为首 token 可见时间；TPOT 为后续每输出 token 的平均间隔；TBT（time between tokens）或 ITL（inter-token latency）常指相邻 token 的间隔分布，用于观察抖动。端到端时间从请求发出到流结束；若输出 $N$ 个 token、生成间隔近似恒定，则 $T_{\mathrm{total}}\approx\mathrm{TTFT}+(N-1)\cdot\mathrm{TPOT}$。注意服务端可能把多个 token 合并进一个事件，事件间隔不等于 TPOT。

| 符号 | 含义 | 单位/约定 |
| --- | --- | --- |
| $T_q$ | 排队与准入等待 | 秒 |
| $T_p$ | prefill 或首次模型处理时间 | 秒 |
| $T_1$ | 首 token 采样与传输时间 | 秒 |
| $T_{\mathrm{net}}$ | 网络往返与首包传输 | 秒 |
| $N$ | 输出 token 数 | token |
| $r$ | 生成速率 | token/秒 |
| $K$ | 取消前已收到的输出 token 数 | token |
| $C$ | 取消生效后服务端可能继续生成的 token 数 | token |
| $q$ | 中断概率或取消率 | 无量纲 |
| $p_{\mathrm{out}}$ | 输出 token 单价（教学假设） | 美元/百万 token |

**假设**：事件名、分块方式与用量字段以 2025 年官方文档快照为基线（[Anthropic Streaming messages](source:anthropic-streaming-docs) 与 [OpenAI Streaming responses guide](source:openai-streaming-docs)；页面随版本演进，检索复核 2026-12-25）。假设同一流内事件有序、token 数由服务端最终计量、取消传播存在延迟、SSE 连接可能被代理缓冲或断开；不假设流可透明续传，也不假设客户端断开即停止计费。

## 机制推导与流程

### SSE 分帧与事件类型

SSE 解析遵循“按行累积、空行派发”。设字节流被任意切分，客户端累计缓冲区 $B$，把 $B$ 按换行切成行；只有遇到空行时，才把已累积的 `event` 与多行 `data` 组装为一个事件。跨包的半行、多字节汉字被切断、注释行与心跳都要在解析层处理；收到非法 UTF-8 或事件字段缺失时，应记协议错误而不是继续拼接成正确文本。

两家的流式形态不同但职责相似。下表为 2025 文档口径的对照：

| 阶段 | Anthropic 事件（示意） | OpenAI 形态（示意） | 客户端动作 |
| --- | --- | --- | --- |
| 开始 | `message_start` 携带消息 ID、模型与初始 usage | 首个 `data:` 分块含 `id`、`model` 与 `choices[0].delta` | 记录请求 ID、模型版本 |
| 文本增量 | `content_block_delta` 中 `text_delta` | `choices[0].delta.content` | 按块索引追加文本 |
| 工具参数增量 | `content_block_delta` 中 `input_json_delta` 的 `partial_json` | `delta.tool_calls[index].function.arguments` 片段 | 按 index 与 ID 缓冲，不立即解析 |
| 块结束 | `content_block_stop` 携带索引 | 某块完成或 `finish_reason` 出现 | 标记块完整，可校验工具 JSON |
| 停止与用量 | `message_delta` 含 `stop_reason` 与 output usage；`message_stop` 结束 | `finish_reason` 与流尾 usage（Chat Completions 常在 `stream_options.include_usage` 时给出）；末尾 `[DONE]` | 合并停止原因与 token 用量 |
| 错误与心跳 | `error` 事件或 `ping` 心跳 | 流中断、错误载荷或 HTTP 层错误 | 记录是否已输出内容，决定展示与重试 |

OpenAI 的 Responses API 使用具名事件（如输出文本增量事件），与 Chat Completions 的 `choices[0].delta` 分块不是同一套解析器；适配层需按端点分别实现，不能共用“最后一行是 `[DONE]`”的假设。Anthropic 的 `error` 事件可能在流中途到达，应携带错误类型；有些用量字段只在流尾出现，因此“客户端已收到文本”不等于“已拿到完整用量”。

### 内容重组与半截 JSON 的处理

文本重组是简单的按块索引拼接：设第 $j$ 个块的第 $i$ 个文本增量为 $d_{j,i}$，则已生成文本为

$$
S_j(k)=\sum_{i=1}^{k} d_{j,i}.
$$

工具参数则必须按**块索引 + 完整 ID** 缓冲。设块 $j$ 的参数片段为 $u_{j,1},\dots,u_{j,k}$，未收到块结束时的已累积字符串 $A_j(k)=\sum_{i=1}^{k}u_{j,i}$ 通常不是合法 JSON；在 `content_block_stop` 或 `finish_reason` 指示工具调用完整后，才计算

$$
A_j=\sum_{i=1}^{m_j}u_{j,i},
$$

并对 $A_j$ 做 JSON 解析与 Schema 校验。中途可做“前缀可达性”检查（例如括号是否可能闭合、字符串是否闭合）用于提前发现错误，但不能把未闭合文本当对象执行。若流在块结束前中断，该工具调用应标为不完整并丢弃或转人工，不得执行副作用；若前面的块已完整且已执行，重试时需按调用 ID 与幂等键避免重复执行。

### 取消、断线、错误与重试

**取消**是用户意图，不是网络故障。客户端收到停止操作后应中断连接、将状态置为“已停止”，保留已显示文本并标注不完整，不自动重试，也不把剩余工具调用标为完成。服务端可能已生成额外 $C$ 个 token 才感知断开；这些 token 以及此前输出是否计费取决于供应商与网关，需按 request ID 记录并与账单核对。

**断线或超时**是不可知的：客户端可能没收到尾包，但服务端已经生成甚至已经执行工具。此时不能假设“没收到=没发生”。只读文本请求可在预算内重试并丢弃旧的部分文本；有副作用的工具调用必须先查询/幂等对账。透明续传不是通用 SSE 能力：SSE 的 `Last-Event-ID` 机制需要服务端保存并可重放事件，而生成中的 LLM 流通常不保证可重放；没有供应商明确支持时，重试应视为“从头开始”。

**错误事件**需分三类处理：请求前错误（未进入生成，可修正参数后重试）、生成中错误（可能已有部分文本，重试会重复计费与输出）、协议/网络错误（状态未知，按副作用分类处理）。流式错误还可能是 `max_tokens` 截断（合法结束而非传输错误）或工具参数非法；状态机和 UI 必须区分，不能统一显示“网络错误”。

**界面状态与协议状态映射**：把“生成中”等产品状态显式映射到协议/内部状态，避免把“停止中”“已中断”显示成“已完成”。

| 协议/内部状态 | 界面文案 | 可执行操作 | 说明 |
| --- | --- | --- | --- |
| connecting（请求已发、首事件未到） | 连接中 | 取消 | 可超时/重试，尚未产生可见文本 |
| streaming（已收到增量且未结束） | 生成中 | 停止 | 支持增量渲染与缓冲安全过滤；可收到 `max_tokens` 截断 |
| stopping（用户已点停止、等待尾包/断开确认） | 停止中 | 无 | 不再追加展示；服务端可能仍生成若干 token |
| stopped（客户端主动取消完成） | 已停止 | 重试（从头） | 保留部分文本并标注不完整，不自动重试 |
| interrupted（断线/超时未正常结束） | 已中断 | 重试（按副作用判断） | 只读可从头重试，写工具先对账；不声称续传 |
| error（明确错误事件或请求失败） | 出错 | 重试/修改参数 | 区分可重试/不可重试与是否已有部分输出 |
| completed（收到正常结束/停止原因） | 已完成 | 复制/反馈 | 截断仍属 completed，但需提示不完整 |

下面的伪代码给出客户端状态的骨架（以 Anthropic Messages 流为例；OpenAI Chat Completions 的 `choices[0].delta`/`finish_reason`/`[DONE]` 与 Responses 具名事件由 provider adapter 映射成同一组统一事件后复用该状态机）：

```text
输入: SSE 字节流（Anthropic Messages 事件，或经 Adapter 映射的统一事件）, 截止时间 D, 取消信号
输出: 文本块、完整工具调用、stop_reason、usage、最终状态
1 buf ← ""; blocks ← {}; finished ← false; last_event_id ← null
2 while 未取消 且 未超 D 且 连接未关闭:
3     chunk ← ReadBytes()
4     buf ← buf + DecodeUTF8Incremental(chunk)
5     while buf 中有换行:
6         line ← PopLine(buf)
7         if line == "": Dispatch(pending_event); pending_event ← 空
8         elif line 以 event: 开头: pending_event.name ← 值
9         elif line 以 data: 开头: pending_event.data ← pending_event.data + 值
10        elif 注释或空字段: 忽略或更新心跳
11    Dispatch(e):   # 统一事件；OpenAI/Responses 由 Adapter 映射
12      if e.name == "message_start": 记录 request_id、model、usage
13      if e.name == "content_block_start": blocks[e.index] ← 新块
14      if e.name == "content_block_delta":
15          if text_delta: blocks[e.index].text += 文本
16          if input_json_delta: blocks[e.index].json += partial_json
17      if e.name == "content_block_stop": blocks[e.index].complete ← true
18      if e.name == "message_delta": 更新 stop_reason 与 usage
19      if e.name == "error": 记录错误类型与已输出长度
20      if e.name == "message_stop": finished ← true
21 if 取消: 状态 ← cancelled; 保留部分文本
22 elif 未收到结束: 状态 ← interrupted
23 elif finished: 状态 ← completed
24 for 完整且类型为工具的块: JSON.parse 并 ValidateSchema；不完整块不得执行
25 return 上述结果与耗时、token 计数（若缺失则标记 unknown）
```

解析复杂度为 $O(B+A)$（$B$ 为字节数，$A$ 为事件数），增量缓冲占用与单事件最大长度成正比；工具参数的总内存为各块参数长度之和。

### TTFT、TPOT 与感知延迟

服务端与网络共同决定首 token：

$$
\mathrm{TTFT}=T_q+T_p+T_1+T_{\mathrm{net}}.
$$

若生成速率稳定为 $r$ token/秒，则 $\mathrm{TPOT}\approx 1/r$，总时间与感知等待缩减分别为

$$
T_{\mathrm{total}}=\mathrm{TTFT}+(N-1)\cdot\mathrm{TPOT},\qquad
\mathrm{save}_{\mathrm{perc}}=1-\frac{\mathrm{TTFT}}{T_{\mathrm{total}}}.
$$

非流式下用户首字可见时间接近 $T_{\mathrm{total}}$；流式下只要首包到达即可开始阅读，剩余 $N-1$ 个 token 在阅读过程中陆续到达。注意：总计算量与 token 数没有减少，若用户不取消，流式与非流式的服务端总生成时间接近；缓存前缀会降低 $T_p$（见计费单元），排队会抬高 $T_q$，代理缓冲会抬高 $T_{\mathrm{net}}$ 甚至阻塞增量交付。**首 token 的“可见”还包含客户端渲染与首帧提交**，服务端 TTFT 日志与用户感知之间可能有数十到数百毫秒差，应分别埋点。

## 手算示例

以下为教学设定；价格、倍率与性能须按实际模型、网关与账单重算。

### 算例一：TTFT、TPOT 与总延迟

设输出 $N=600$ token，TTFT 为 0.80 秒，TPOT 为 25 毫秒（即 $r=40$ token/秒）。则

$$
T_{\mathrm{total}}=0.80+(600-1)\times0.025=0.80+14.975=15.775\ \text{秒}.
$$

非流式用户要等约 15.78 秒看到首段；流式下 0.80 秒开始阅读，感知等待缩减为 $1-0.80/15.775\approx94.9\%$。若服务端 TTFT 升至 1.5 秒、TPOT 为 40 毫秒，则总时间 $1.5+599\times0.04=25.46$ 秒，缩减为 $1-1.5/25.46\approx94.1\%$；TTFT 翻倍但缩减比例仍高，说明“缩减比例”放大了小分母，应该同时看绝对秒数。

| 场景 | N | TTFT (s) | TPOT (ms) | 总时间 (s) | 感知等待缩减 |
| --- | ---: | ---: | ---: | ---: | ---: |
| 交互默认 | 600 | 0.80 | 25 | 15.775 | 94.9% |
| 高负载/长排队 | 600 | 1.50 | 40 | 25.460 | 94.1% |
| 短回答 | 80 | 0.60 | 25 | 2.575 | 76.7% |
| 更短回答 | 20 | 0.60 | 25 | 1.075 | 44.2% |

可见回答越短，首 token 等待占比越高，流式的“感知收益”越有限；此时应优化 TTFT（降低排队、前缀缓存、减少工具声明）而非只看吞吐。

### 算例二：取消能省多少输出 token

设 $N=600$，用户在已收到 $K=200$ 个 token 时点击停止，服务端在感知取消前又生成 $C=20$ 个 token。若随后立即停止，则被截掉的输出约为

$$
N_{\mathrm{stop}}=(N-K-C)_+=600-200-20=380\ \text{token}.
$$

按输出单价 $p_{\mathrm{out}}=15$ 美元/百万 token 作教学假设，单次节省 $380\times15/10^6=0.0057$ 美元。若 20% 的请求被取消且都按此分布，则每请求期望节省 $0.2\times380=76$ 个输出 token，相当于输出量的 $76/600\approx12.7\%$；输入 token 与已生成的前 $K+C$ 个输出 token 仍可能计费，因此整体账单降幅小于 12.7%。取消收益完全取决于取消生效延迟 $C$ 与取消率；没有取消行为的场景，流式不节省 token。

### 算例三：断线重算的浪费

若中断概率 $q=5\%$、中断点均匀分布，单次从头重试平均丢弃 $N/2=300$ token，即每请求多 $qN/2=15$ 个输出 token（2.5%），并重复输入 $0.05\times4{,}229\approx211$ token；$q=20\%$ 时额外输出 60 token（10%）。中断率高且无续传时应先降低中断率，并在重试预算中计入重复成本。

## 对比与权衡

### 交付模式的比较

| 模式 | 首字可见时间 | 总延迟 | 客户端复杂度 | 典型适用 |
| --- | --- | --- | --- | --- |
| 流式（SSE） | 约 TTFT | 约 TTFT + 生成时间 | 状态机、增量缓冲、取消、错误重建 | 交互问答、长文本生成、工具参数流 |
| 非流式一次性响应 | 约总时间 | 相同量级 | 一次解析、易超时与网关限长 | 短输出、批处理、严格 JSON 抽取 |
| 异步批处理 | 分钟到小时 | 长 | 提交/轮询/结果下载 | 离线评测、批量标注（折扣见计费单元） |

若只需要最终结构化对象，非流式更简单；若用户需边读边决定是否继续，流式把“等待”变成“可中断的消费”。但流式使“半截输出”成为常态，下游必须能识别 `incomplete`。

恢复策略：首包前的 429/5xx 可按 [限流、重试与错误处理](unit:app.product.api.resilience) 退避重试；首包前超时视副作用，只读可重试、写工具先对账；流中途断线（未执行工具）不能续传，只能重来并受重试预算约束；已执行工具不得盲目重放，按调用 ID 幂等查询或补偿；用户取消不自动重试，UI 标“已停止”；截断停止原因可续写或调大上限，须区分 `max_tokens`/`length` 与传输错误。

工具参数处理有两种变体：**缓冲后解析**（按块累积，结束后解析并校验；简单且不会执行半截 JSON，默认选择，尤其写操作）与**增量前缀解析**（边收边做括号/前缀检查，可更早发现错误，但解析器复杂、半截值不可靠，仅用于只读或预校验，执行仍等完整）。

## 误区、反例与失效条件

1. **误区：一个 SSE `data` 事件就是一个网络包、一个完整 JSON。** 反例：TCP/HTTP 分块可把一条事件切成两包，也可把多条事件合进一包；多字节汉字可能被切断。必须按行缓冲、按空行派发、增量 UTF-8 解码；直接把每个 chunk 当 JSON 解析会在负载下随机失败。
2. **误区：流式降低总耗时与成本。** 流式只改变首字可见时间，不减少 $N$ 或服务端计算；用户不取消时总 token 与总成本基本不变，事件与连接管理还增加开销。只有提前取消才节省后续输出，输入与前段输出通常照常计费。
3. **误区：每个工具参数 delta 都能直接 `JSON.parse`。** 反例：`{"city":"上`、`海","days":3}` 两个片段各自都不是合法 JSON，拼接后才完整。应按块 index/ID 累积，块结束后再解析与 Schema 校验；中断留下的半截调用不得执行。
4. **误区：断线后可以靠 SSE `Last-Event-ID` 从断点续传。** SSE 协议定义了重连字段，但要服务端保存并支持事件重放；通用 LLM 生成流不保证可重放。没有供应商明确能力时，重连=从头生成；已执行的工具调用必须通过幂等键或查询状态去重。
5. **误区：点了停止，服务端就立刻停止且不计费。** 反例：取消信号与生成本身存在竞态，服务端可能已多生成若干 token，账单按实际消耗结算；客户端也没收到尾包。应记录停止时刻、已收 token 与 request ID，UI 标“已停止”而不是“已完成”。
6. **误区：先流式展示，安全/合规检查放到最后即可。** 已被用户看到的输出无法撤回；事后拦截只能终止后续 token。对高风险内容应在增量通道上做过滤，或先暂存可撤回窗口；最终护栏不能替代流式策略（见 [应用安全、隐私与合规](topic:app.product.safety)）。
7. **误区：TTFT 高就是模型推理慢，或事件间隔等于 TPOT。** 反例：排队 $T_q$、前缀缓存未命中、代理缓冲、TLS/首包延迟、客户端首帧渲染都加到可见首字上；TPOT 正常只说明后续解码节奏没变。服务端还可能把多个 token 合进一个事件，事件间隔不是 TPOT，必须按最终 token 用量与时间计算。

## 前沿与开放问题

- **官方事件模型（2025 文档快照）。** [Anthropic Streaming messages](source:anthropic-streaming-docs)（官方文档，2025）定义消息开始、块开始/增量/结束、消息增量与结束，支持 `text_delta`、`input_json_delta` 与流中错误；[OpenAI Streaming responses guide](source:openai-streaming-docs)（官方文档，2025；来源记录注明 403，未做 curl 核验）给出 `delta` 分块、`finish_reason`、用量、结束标记与具名事件 Responses 流。共同方向是把工具参数与用量纳入事件模型，但字段名与恢复语义不统一。
- **前缀缓存与审计。** [Prompt Cache](source:prompt-cache-2023)（同行评议，MLSys 2024；arXiv 2023）表明复用稳定前缀的注意力状态可降低首 token 延迟；商业 API 把提示缓存做成协议字段并计费（[Anthropic Prompt caching](source:anthropic-prompt-caching)，官方文档，2025），命中率与 TTL 进入 TTFT 与成本（见 [Token 计费、批处理与缓存](unit:app.product.api.cost)）。缓存时延差也可被用作侧信道，[审计研究](source:auditing-prompt-caching-2025)（同行评议，ICML 2025）提示隔离租户缓存并限制时序暴露。
- **开放问题。** 断流后的“恰好一次”工具执行无通用协议解；后台/可恢复响应缺少跨供应商语义；半截 JSON 安全校验、流中错误用量核对、代理尾延迟、流式护栏可撤回窗口与取消计费透明性仍待规范。

## 自测与面试追问

以下为自测与追问，不是企业真题；回答应写明假设与公式。

**1. 计算：输出 600 token，TTFT 0.8 秒，TPOT 25 毫秒，流式总时间与感知等待缩减是多少？**
要点：$T_{\mathrm{total}}=0.8+599\times0.025=15.775$ 秒；缩减 $1-0.8/15.775\approx94.9\%$。流式不减少 token；若用户取消，才可能节省后续输出。

**2. 协议：若一条 SSE 事件被拆成两个 TCP 包，客户端如何正确解析？工具参数片段能否边收边 `JSON.parse`？**
要点：按行缓冲、跨包累积，遇空行才派发事件；多行 `data` 拼接，增量 UTF-8 解码。工具参数按块索引与调用 ID 累积，块结束或 `finish_reason` 后再 `JSON.parse` 与 Schema 校验；中断的半截调用不得执行。

**3. 诊断：线上 TPOT 正常但 TTFT 从 0.8 秒升到 3 秒，可能原因与排查顺序？**
要点：先看排队与准入、并发与限流；再看前缀缓存命中率与 prefill 长度、工具声明是否变长；再看代理缓冲、网络 RTT、TLS 与客户端渲染。TPOT 正常说明 decode 节奏未明显变慢，不应先归因于“模型变慢”。

## 参考资料

- [Streaming messages](source:anthropic-streaming-docs)：官方文档（2025）；SSE 事件类型、字段、工具参数增量与消息结束。
- [Streaming responses guide](source:openai-streaming-docs)：官方文档（2025）；分块 `delta`、`finish_reason`、用量与流结束（来源记录注明站点抓取 403，未做 curl 核验）。
- [Prompt Cache: Modular Attention Reuse for Low-Latency Inference](source:prompt-cache-2023)：同行评议（MLSys 2024；arXiv 2023）；前缀复用与 TTFT 降低。
- [Auditing Prompt Caching in Language Model APIs](source:auditing-prompt-caching-2025)：同行评议（ICML 2025）；提示缓存时延侧信道与共享缓存风险。
- [Prompt caching](source:anthropic-prompt-caching)：官方文档（2025）；缓存前缀、TTL 与计费口径（用于链接与核对）。

## 覆盖检查与边界

本单元覆盖简报全部要点：① SSE 事件承载文本增量、工具参数片段、结束原因与用量，并对照两家事件形态；② 按事件类型重组内容，处理跨包行缓冲、增量 UTF-8 与半截 JSON，并给出状态机伪代码；③ 流式不可事后撤回，界面需生成中提示与停止，停止后保留部分内容并标不完整；④ 缓存前缀、排队与首 token 延迟决定体验，给出 TTFT/TPOT/TBT 分解与手算；⑤ 取消、断线、错误与重试需配合服务端状态，半截工具参数只能缓冲或安全前缀解析，并给出取消节省与重算浪费。

边界：推理引擎的 prefill/decode、调度与 KV 归 [服务指标、调度与容量](topic:sys.inf.serving) 与 [KV Cache 与自回归解码](topic:sys.inf.kv)；前缀 KV 底层复用归 [前缀缓存与 KV 复用](unit:sys.inf.kv.prefix)，本单元只看 TTFT 影响。协议字段与多模态预算归 [消息、工具与多模态请求协议](unit:app.product.api.protocol)；错误分类、退避幂等归 [限流、重试与错误处理](unit:app.product.api.resilience)；计费与取消口径归 [Token 计费、批处理与缓存](unit:app.product.api.cost)；Agent 工具协议与沙箱归 [工具协议与互操作](topic:agt.harness.protocols)；语义缓存与路由归 [应用架构与路由](topic:app.product.architecture)；流式安全过滤与人工接管归 [应用安全、隐私与合规](topic:app.product.safety)。

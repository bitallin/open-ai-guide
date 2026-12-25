---
uid: agt.infra.observability.genai-telemetry
kind: unit
title: GenAI 语义约定与指标
description: 从不同模型供应商字段不一、指标无法横比的问题出发，说明 OTel GenAI 语义约定的属性与指标、TTFT/错误率/token 分布的计算口径、内容采集与脱敏开关，以及开发态约定的迁移风险。
order: 2
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

同一个 Agent 平台通常同时接入多家模型供应商。假设一家返回 `prompt_tokens` 与 `completion_tokens`，另一家返回 `input_tokens` 与 `output_tokens`，第三家还把缓存命中的输入 token 单独列出；结束原因有的叫 `stop_reason`，有的叫 `finish_reason`，取值里既有正常停止，也有长度截断、工具调用与内容过滤。平台如果按供应商分别建表、分别写看板，就会遇到三个直接问题：第一，切换模型或做 A/B 对比时，延迟、错误率与 token 的口径对不上；第二，无法回答“每个成功任务平均花多少 token、哪类操作最贵”；第三，每接一家新供应商就要改一遍采集代码，观测逻辑被单一 SDK 绑定。

OpenTelemetry 的 GenAI 语义约定试图解决这个问题：它为一类模型调用定义统一的属性名与指标，例如请求模型、操作类型、输入/输出 token 数、响应结束原因、工具名与 Agent 名，使不同供应商的调用可以落到同一组 trace 属性与指标上。但统一约定不是“装上就完事”：属性与指标仍在演进，GenAI 约定已从主 semconv 仓库迁至独立仓库，schema URL 为 `semconv-genai-dev`，属于开发态；提示与响应内容默认敏感，采集开关与脱敏处理器必须显式设计；不同供应商的 tokenizer、缓存 token 与结束原因语义也不完全一致。

本单元回答：`gen_ai.*` 属性标准化了哪些字段、为什么这些字段足够支撑跨供应商比较？请求延迟、首 token 时间（TTFT）、错误率与每请求 token 分布如何定义、如何计算、分母是什么？提示与响应内容为什么默认不采集，采集开关与脱敏应放在哪一层？语义约定处于开发态对平台接入意味着什么？

学完本单元，你应能：

1. 列出 `gen_ai.*` 中模型名、操作类型、token 用量、结束原因、工具与 Agent 相关属性，并说明字段标准化如何支撑跨供应商比较。
2. 推导 TTFT、总延迟、解码吞吐与 token 分布的关系，并用直方图估算分位数。
3. 区分尝试级与请求级错误率，推导带重试的成功率与期望尝试次数。
4. 设计提示/响应内容的采集开关、脱敏与截断策略，说明默认敏感的理由。
5. 解释 `semconv-genai-dev` 开发态与迁库对字段映射、版本固定和平台接入的影响。

## 定义、符号与假设

先修是 [分布式追踪与 Agent span 建模](unit:agt.infra.observability.tracing) 中的 trace/span 与上下文传播，以及 [Agent Loop 与状态机](topic:agt.harness.loop) 中的模型调用步骤。直觉上，GenAI 语义约定像一套**统一计量插座**：不同供应商的响应原本各有各的插头（字段名、单位、结束原因枚举），约定把它们转成同一种插口，后端的看板、告警与成本核算只需接一次；但插座只统一接口，不保证不同电器的功率（tokenizer、缓存与延迟口径）相同，比较时仍要看铭牌。

**定义（GenAI 语义约定）**：OpenTelemetry 为生成式 AI 客户端调用定义的一组属性、事件与指标命名规则，统一描述“谁调用了哪个模型、做了什么操作、用了多少 token、为什么结束、耗时多少”。约定中的操作类型由 `gen_ai.operation.name` 表示，常见取值包括聊天补全（`chat`）、文本补全（`text_completion`）、嵌入（`embeddings`）、工具执行（`execute_tool`）与 Agent 调用（`invoke_agent`）等；模型由 `gen_ai.request.model`（请求模型）与 `gen_ai.response.model`（实际响应模型）表示；供应商标识在较新约定中使用 `gen_ai.provider.name`，部分旧版本使用 `gen_ai.system`；token 用量由 `gen_ai.usage.input_tokens` 与 `gen_ai.usage.output_tokens` 表示（缓存读/写分别为 `gen_ai.usage.cache_read.input_tokens` 与 `gen_ai.usage.cache_write.input_tokens`）；结束原因由 `gen_ai.response.finish_reasons` 表示；工具与 Agent 相关字段包括 `gen_ai.tool.name`、`gen_ai.tool.call.id`、`gen_ai.agent.name` 等。具体字段名与枚举值以固定 schema 版本为准，因为约定仍处开发态。

**定义（TTFT 与解码吞吐）**：对一次流式请求，记请求发出时刻为 $t_0$，首个输出 token 到达时刻为 $t_1$，最后一个 token 到达时刻为 $t_{\text{end}}$，输出 token 数为 $n_{\text{out}}$。首 token 时间与解码吞吐定义为：

$$
\mathrm{TTFT}=t_1-t_0,
\qquad
R_{\text{decode}}=\frac{n_{\text{out}}}{t_{\text{end}}-t_1}\quad(\text{token/s}).
$$

若相邻 token 间隔近似恒定，记平均 token 间隔为 $\mathrm{ITL}=(t_{\text{end}}-t_1)/(n_{\text{out}}-1)$（$n_{\text{out}}>1$），则总延迟可分解为：

$$
L_{\text{total}} = \mathrm{TTFT} + (n_{\text{out}}-1)\cdot \mathrm{ITL}.
$$

**定义（错误率）**：设一段时间内有 $N_{\text{req}}$ 个逻辑请求，其中 $F_{\text{req}}$ 个在允许的重试后仍失败，则**请求级错误率**为 $F_{\text{req}}/N_{\text{req}}$。若把每次实际发出的调用（含重试）记作一次尝试，共 $N_{\text{att}}$ 次，失败 $F_{\text{att}}$ 次，则**尝试级错误率**为 $F_{\text{att}}/N_{\text{att}}$。两者分母不同，不能混用。

| 符号 | 含义 | 单位/约定 |
| --- | --- | --- |
| $n_{\text{out}}$ | 输出 token 数 | token |
| $\mathrm{TTFT}$ | 首 token 时间 | 秒 |
| $R_{\text{decode}}$ | 解码吞吐 | token/秒 |
| $L_{\text{total}}$ | 端到端请求延迟 | 秒 |
| $s$ | 单次尝试成功概率 | 无量纲 |
| $k$ | 最多总尝试次数（首次 + $k-1$ 次重试） | 次 |
| $T_{\text{in}}, T_{\text{out}}$ | 输入/输出 token 总数 | token |
| $N_{\text{req}}, N_{\text{att}}$ | 逻辑请求数、实际尝试数 | 次 |
| $F_{\text{req}}, F_{\text{att}}$ | 最终失败请求数、失败尝试数 | 次 |

**假设与口径**：token 数优先取供应商返回的 usage 字段，而不是本地 tokenizer 估算；若供应商把缓存读/写 token 或推理 token 单独计费，应在属性中保留拆分字段（见 [Token 计费、成本归因与预算控制](unit:agt.infra.observability.cost)）。延迟默认在客户端测量，包含网络与排队；服务端指标（如服务端 TTFT、每输出 token 时间）口径不同，不能直接与客户端值混比。错误包括超时、限流、鉴权失败、内容过滤与解析失败，但“模型返回了空内容”是否算错误取决于业务契约；统计时应显式列出错误分类。语义约定仍在开发态，本文属性名是 2026 年可观察到的约定示例，落地时应固定 schema 版本并记录到 trace 中。

## 推导、原理与机制

### 属性标准化：从供应商字段到统一语义

不同供应商的响应结构差异主要集中在四类字段：

| 语义 | 常见原始字段（示例） | 约定属性（示例） | 说明 |
| --- | --- | --- | --- |
| 操作类型 | 接口路径、SDK 方法名 | `gen_ai.operation.name` | 区分 chat、embeddings、execute_tool、invoke_agent 等 |
| 供应商与模型 | 请求 URL、model 参数、响应 model | `gen_ai.provider.name`、`gen_ai.request.model`、`gen_ai.response.model` | 请求模型与实际响应模型可能不同（路由/别名） |
| token 用量 | `prompt_tokens`、`completion_tokens`、`input_tokens`、`output_tokens` | `gen_ai.usage.input_tokens`、`gen_ai.usage.output_tokens`、`gen_ai.usage.cache_read.input_tokens`、`gen_ai.usage.cache_write.input_tokens` | 缓存读/写与推理 token 需单独字段，不能混入 |
| 结束原因 | `stop_reason`、`finish_reason`、`done_reason` | `gen_ai.response.finish_reasons` | 常见值：正常停止、长度截断、工具调用、内容过滤 |
| 工具与 Agent | 工具名、调用 ID、Agent 名 | `gen_ai.tool.name`、`gen_ai.tool.call.id`、`gen_ai.agent.name` | 支撑工具级延迟与错误归因 |

标准化的价值在于**同一维度可聚合**：把所有 `chat` 操作按 `gen_ai.provider.name` 与 `gen_ai.request.model` 分组，就能比较 p95 延迟、错误率与 token 分布；把所有 `execute_tool` 按 `gen_ai.tool.name` 分组，就能看到哪个工具最慢、最常失败。没有统一属性时，这些比较要么需要为每家供应商写一套查询，要么只能比较“总请求数”这种无意义指标。需要注意的是，标准化只统一了**字段名与语义**，不统一供应商之间的 tokenizer、缓存策略与模型版本；因此跨供应商对比必须同时记录 prompt 版本、模型版本、是否流式、是否启用缓存与 token 统计口径，否则数字不可比。

### 指标：延迟、TTFT、错误率与 token 分布

**（1）延迟与 TTFT。** 对非流式请求，客户端通常只能观察总延迟 $L_{\text{total}}$；对流式请求，首个 chunk 到达时间给出 TTFT，后续 chunk 给出解码过程。由 $L_{\text{total}}=\mathrm{TTFT}+(n_{\text{out}}-1)\mathrm{ITL}$ 可见，TTFT 在短输出中占比更高：

$$
\frac{\mathrm{TTFT}}{L_{\text{total}}}=\frac{\mathrm{TTFT}}{\mathrm{TTFT}+(n_{\text{out}}-1)\mathrm{ITL}}.
$$

当 $n_{\text{out}}$ 很小（例如 20 个 token）时，TTFT 可能占总延迟的 60%；当 $n_{\text{out}}=300$、解码 50 token/s 时，解码占 6 秒，TTFT 0.6 秒只占 9%。因此“TTFT 降低 0.3 秒”对短回答的体验改善远大于长回答；看板应同时报告 TTFT 与总延迟，而不是只报一个平均值。若流式 chunk 可能包含多个 token，ITL 应按 chunk 间时间与 chunk 内 token 数校正；上式为近似。

**（2）错误率与重试。** 设单次尝试成功概率为 $s$，最多尝试 $k$ 次（首次失败后最多重试 $k-1$ 次），各次独立，则最终成功概率与期望尝试次数为：

$$
P_{\text{success}}=1-(1-s)^k,
\qquad
\mathbb{E}[\text{尝试次数}]=\sum_{j=0}^{k-1}(1-s)^j=\frac{1-(1-s)^k}{s}.
$$

推导第二式：第 $j+1$ 次尝试被执行的充要条件是前 $j$ 次都失败，概率 $(1-s)^j$；对 $j=0,\dots,k-1$ 求和即得。取 $s=0.9$、$k=3$，则 $P_{\text{success}}=1-0.1^3=0.999$，$\mathbb{E}[\text{尝试}]=0.999/0.9=1.11$。注意：重试提高了请求级成功率，却增加了尝试级失败次数与成本；若看板把每次重试都当成一个新请求，请求量会被放大，错误率也会因分母膨胀而“变好看”。正确做法是同时记录 `request_id`（逻辑请求）与 `span_id`/`attempt`（尝试），分别计算请求级与尝试级指标。

**（3）每请求 token 分布。** token 用量通常高度右偏：少数长上下文请求贡献大部分 token 与成本。只报平均值会掩盖长尾。设 $N$ 个请求的输出 token 为 $x_1,\dots,x_N$，均值为 $\bar{x}=\frac{1}{N}\sum_i x_i$，第 $p$ 分位数为 $q_p$，则成本（单价为 $c$）为 $C=c\sum_i x_i$，而前 $5\%$ 请求的成本占比为：

$$
\text{top-}5\%\text{ 成本占比}=\frac{\sum_{i\in\text{top }5\%}x_i}{\sum_{i=1}^{N}x_i}.
$$

若用直方图近似分布，分位数只能给出区间：设桶边界为 $b_0<b_1<\dots<b_m$，第 $j$ 桶计数为 $c_j$，累计到 $b_{j-1}$ 的计数为 $C_{j-1}$，目标分位排名 $r=\lceil pN\rceil$，则 $q_p$ 落在满足 $C_{j-1}<r\le C_j$ 的桶内，按桶内均匀假设可插值为：

$$
\hat{q}_p \approx b_{j-1} + \frac{r-C_{j-1}}{c_j}(b_j-b_{j-1}).
$$

这个估计的误差上界是桶宽 $b_j-b_{j-1}$；若需要精确分位数，应保留原始观测或使用可合并的 sketch（如 t-digest、DDSketch），而不是依赖粗桶。

### 内容采集与脱敏：默认敏感

GenAI 调用里的提示与响应往往包含用户隐私、业务数据、工具返回值甚至密钥。语义约定把**内容**与**元数据**分开：默认只采集模型名、token 数、结束原因、延迟等元数据；提示与响应内容属于敏感字段，需要显式开启采集。常见做法有三种模式：

1. **元数据模式（默认）**：只记录 `gen_ai.*` 数值/枚举属性与错误类型，不记录消息正文；适合大多数生产环境。
2. **脱敏采集模式**：开启内容采集，但在 SDK 或收集器侧执行脱敏处理器：按字段白名单保留结构化字段，对邮箱、电话、证件号、密钥模式做掩码或哈希，超长内容截断，并禁止采集认证头与工具凭证。哈希若需要跨事件关联，应使用带密钥的 HMAC 而不是无盐哈希。
3. **全量采集模式**：仅用于受控调试或离线评测环境，访问需审批、保留期短、存储加密；即便如此，也应在入库前做密钥扫描。

内容采集会显著放大存储：一段 4,000 token 的提示约 16 KB 文本，若每次调用都记录输入输出，单次运行可能增加数百 KB，远高于 span 元数据。更重要的是，内容一旦进入 span 属性或日志，就会被复制到多个后端、索引与备份中，删除困难；因此采集开关、脱敏与保留期必须一起设计，不能“先全量采、以后再脱敏”。这也是 [审计日志、脱敏与合规留存](unit:agt.infra.observability.audit) 与本单元的分界：本单元讲遥测侧的采集开关与属性级脱敏，审计侧讲不可变证据与合规留存。

### 跨供应商比较：统一约定能做什么、不能做什么

统一约定的直接收益是**不绑定单一 SDK**：采集层把各供应商响应归一化为 `gen_ai.*` 属性与统一指标，查询层就可以按操作、模型、供应商、工具聚合。它可以回答：同一类 `chat` 操作，不同模型的 p95 延迟、TTFT、错误率与 token 分布；同一模型在不同 prompt 版本下的 token 增长；`execute_tool` 的错误率是否高于 `chat`。

但它不能自动保证“可比”：不同供应商的 tokenizer 对同一文本给出不同 token 数；缓存命中可能把输入 token 拆成“缓存读/写”，若只看 `input_tokens` 会高估或低估；推理模型可能把思考 token 计入输出或单独计费；服务端排队与网络延迟是否计入客户端延迟也取决于部署。因此跨供应商比较的正确姿势是：**固定任务集与 prompt、记录模型版本与参数、明确 token 口径（是否含缓存/推理 token）、同时报告分布而非单点均值、把成本与成功率一起看**。这也解释了为什么本单元只定义“怎么度量”，而“怎么计价、怎么归因”留给成本单元。

### 伪代码：从供应商响应到统一属性与指标

```text
输入: provider_response 或 stream_chunks, 请求开始时间 t0,
      采集模式 mode (metadata/redacted/full), schema_version
输出: span 属性 attrs, 指标观测 observations (duration, ttft, tokens, error)
1  attrs ← {}
2  attrs["gen_ai.operation.name"] ← map_operation(provider_response.op)
3  attrs["gen_ai.provider.name"] ← provider_id
4  attrs["gen_ai.request.model"] ← request.model
5  attrs["gen_ai.response.model"] ← response.model or request.model
6  attrs["gen_ai.usage.input_tokens"] ← usage.input
7  attrs["gen_ai.usage.output_tokens"] ← usage.output
8  if usage.cached_read or usage.cached_write:
9      attrs["gen_ai.usage.cache_read.input_tokens"] ← usage.cached_read
10     attrs["gen_ai.usage.cache_write.input_tokens"] ← usage.cached_write
11 attrs["gen_ai.response.finish_reasons"] ← normalize_finish(response.finish)
12 if response.finish == "length": mark truncated; classify as non-error but retryable
13 if response.finish == "content_filter": mark policy_blocked
14 if stream:
15     ttft ← first_chunk_time - t0
16     n_out ← count_output_tokens(chunks)
17     decode_time ← last_chunk_time - first_chunk_time
18     record_metric("gen_ai.client.operation.duration", last_chunk_time - t0, "s")
19     record_metric("gen_ai.client.inference.time_to_first_chunk", ttft, "s")
20     record_metric("gen_ai.client.inference.usage.output_tokens", n_out, "token")
21 if mode != "metadata":
22     content ← redact_or_truncate(extract_messages(response), mode)
23     attrs["gen_ai.input.messages"/"gen_ai.output.messages"] ← content
24 if error: attrs["error.type"] ← classify_error(error)
25 return attrs, observations

复杂度: 非流式 O(1) 提取; 流式 O(C) (C 为 chunk 数, 逐块累计 token 与时间);
        内容脱敏 O(L) (L 为文本长度); 指标聚合由后端按桶/直方图摊销。
```

## 手算示例

### 示例一：五个请求的延迟与 token 分布

某模型 5 次 `chat` 调用的客户端延迟为 0.9、1.2、1.1、2.5、8.0 秒；输入 token 为 1200、800、1500、2000、4000；输出 token 为 200、150、300、500、1200。

平均延迟为 $(0.9+1.2+1.1+2.5+8.0)/5=2.74$ 秒；去掉 8.0 秒后平均为 $1.425$ 秒，说明单个长尾请求把均值抬高了约 $92.3\%$。按最近秩定义，$p95$ 排名 $\lceil0.95\times5\rceil=5$，取排序后第 5 个值 8.0 秒。可见均值 2.74 秒与 $p95$ 8.0 秒描述的是完全不同的风险：均值适合容量估算，$p95$ 适合体验与超时设置。

token 合计：输入 $1200+800+1500+2000+4000=9{,}500$，均值 1,900；输出 $200+150+300+500+1200=2{,}350$，均值 470。以示意单价（金额单位为美元）输入 3 美元/百万 token、输出 15 美元/百万 token 计算：输入成本 $9{,}500\times3/10^6=0.0285$，输出成本 $2{,}350\times15/10^6=0.03525$，合计 0.06375，单请求均值 0.01275；最贵请求（4000 输入、1200 输出）成本 $4000\times3/10^6+1200\times15/10^6=0.012+0.018=0.030$，是均值的 2.35 倍，其输入占全部输入的 $4000/9500=42.1\%$，输出占 $1200/2350=51.1\%$。这个例子说明：少数长请求同时支配 token 分布与成本，按请求数平均会低估尾部压力。

### 示例二：TTFT 与解码吞吐

一次流式请求：TTFT 0.6 秒，输出 300 token，总延迟 6.6 秒。解码时间 $6.6-0.6=6.0$ 秒，解码吞吐 $300/6.0=50$ token/秒，平均 token 间隔约 $6.0/(300-1)=20.1$ 毫秒。若把 TTFT 优化到 0.3 秒、解码速率不变，总延迟变为 $0.3+6.0=6.3$ 秒，仅下降 $0.3/6.6=4.5\%$。

同一个模型输出 20 token 时，解码时间 $20/50=0.4$ 秒：TTFT 0.6 秒时总延迟 1.0 秒，TTFT 0.3 秒时总延迟 0.7 秒，下降 30%，TTFT 占比从 60% 降到 43%。因此：短输出看 TTFT，长输出看解码吞吐；只优化其中一项，对另一类请求几乎无感。

### 示例三：请求级与尝试级错误率

某小时有 1,000 个逻辑请求。首次尝试中 50 个失败（失败率 5%）；这 50 个全部重试一次，其中 30 个成功、20 个仍失败。则：

- 请求级失败率：$20/1000=2.0\%$；
- 尝试级失败率：失败尝试共 $50+20=70$ 次，总尝试 $1000+50=1050$ 次，$70/1050=6.67\%$；
- 重试成功率：$30/50=60\%$，重试把请求级失败率从 5% 降到 2%。

若假设单次尝试独立且 $s=0.9$、最多 $k=3$ 次尝试，则最终成功率 $1-0.1^3=0.999$，期望尝试次数 $0.999/0.9=1.11$，即平均每个请求多花 0.11 次调用。两个例子说明：报告错误率时必须写清“按请求还是按尝试、是否含重试、最多几次”；否则 2%、5%、6.67% 会被混为一谈。

### 示例四：直方图估算均值与 p95

延迟桶边界为 0.5、1、2、4、8、16 秒，对应计数 10、30、40、14、5、1（共 100 个观测）。用桶中点 0.25、0.75、1.5、3、6、12 估算均值：

$$
\bar{L}\approx\frac{10(0.25)+30(0.75)+40(1.5)+14(3)+5(6)+1(12)}{100}
=\frac{169}{100}=1.69\text{ 秒}.
$$

累计计数：到 0.5 为 10，到 1 为 40，到 2 为 80，到 4 为 94，到 8 为 99，到 16 为 100。$p95$ 的排名 $r=\lceil0.95\times100\rceil=95$，落在 $(8,16]$ 桶（$C_{j-1}=94$，$c_j=5$）。按桶内均匀插值：

$$
\hat{q}_{95}\approx 8+\frac{95-94}{5}(16-8)=8+1.6=9.6\text{ 秒}.
$$

真实 $p95$ 在 $(8,16]$ 内，若桶内分布不均匀，误差可达数秒；这说明直方图适合告警与趋势，不适合精确 SLO 举证。若 SLO 要求“p95 ≤ 10 秒”，9.6 秒的估计只是插值结果，必须用原始延迟或更细的桶验证。

## 对比、变体与权衡

表 1 比较四类核心指标能回答什么、容易误读什么。

| 指标 | 定义 | 能回答的问题 | 常见误读 |
| --- | --- | --- | --- |
| 请求延迟 | 从发出到结束的时间 | 端到端体验、超时设置 | 只看均值；把排队/重试算入或不算入不一致 |
| TTFT | 首 token 到达时间 | 交互式体验、首屏等待 | 把 TTFT 当总延迟；忽略输出长度 |
| 错误率 | 失败请求或尝试占比 | 稳定性、重试策略效果 | 请求级/尝试级混用；吞掉错误 |
| token 分布 | 每请求输入/输出/缓存 token 的分布 | 成本、上下文压力、长尾 | 只看均值；忽略缓存与推理 token |
| 结束原因 | stop/length/tool/content_filter 等 | 截断、策略拦截、工具调用 | 把 length 或 content_filter 当正常 stop |

表 2 比较内容采集模式。

| 模式 | 采集内容 | 存储/隐私风险 | 适用场景 |
| --- | --- | --- | --- |
| 元数据 | 模型、token、延迟、结束原因、错误类型 | 低 | 生产默认 |
| 脱敏采集 | 结构化字段 + 掩码/哈希/截断 | 中；需审计脱敏规则 | 受控调试、质量抽检 |
| 全量采集 | 完整提示与响应 | 高；含 PII/密钥/业务数据 | 离线评测、短期排障，严格审批 |
| 仅错误采集 | 仅失败请求的脱敏内容 | 中；错误路径可能含敏感输入 | 故障定位 |

表 3 比较客户端与服务端指标的差异。

| 维度 | 客户端指标 | 服务端指标 |
| --- | --- | --- |
| 测量点 | SDK/网关发出到收到响应 | 推理服务内部处理 |
| 包含网络与排队 | 通常包含 | 通常不包含 |
| TTFT | 首 chunk 到达客户端 | 首 token 生成/返回服务端 |
| 适用 | 用户体验、端到端 SLO | 模型服务容量、推理优化 |
| 风险 | 受客户端时钟与网络影响 | 不能直接代表用户感受 |

## 误区、反例与失效条件

1. **误区：`finish_reason` 是 `stop` 就说明调用成功。** `stop` 只表示模型正常停止生成；若输出被截断，结束原因是 `length`；若模型请求调用工具，结束原因是工具调用类值；若触发内容策略，结束原因是内容过滤。把 `length` 当成功会导致答案被截断却无人发现；把 `tool_calls` 当错误会让工具调用成功率虚低。必须按结束原因分类，并把“截断”计入可重试或告警。
2. **误区：本地 tokenizer 估算的 token 数等于账单 token 数。** 供应商可能使用不同 tokenizer、把缓存读/写 token 单独计价、把推理 token 计入输出或单独计费，账单还可能按最小单位取整。用本地估算做容量规划可以，但成本对账必须用供应商返回的 usage 与账单口径；否则监控与账单会出现系统性偏差。
3. **误区：TTFT 降低就等于端到端更快。** 如示例二，300 token 输出时 TTFT 减半只让总延迟降 4.5%；反过来，输出很长的请求即使 TTFT 很低，也可能因解码慢而超时。必须同时看 TTFT、输出长度与解码吞吐。
4. **误区：平均延迟和平均 token 足以做容量与成本决策。** 示例一中 8.0 秒的单个请求把均值抬高 92.3%；token 分布右偏时，前 5% 请求可能贡献大部分成本。只报均值会同时低估超时风险与成本尾部。
5. **误区：重试会降低错误率，所以错误率越低越好。** 重试把请求级失败率从 5% 降到 2%，但尝试级失败率是 6.67%，且总调用量增加 5%。如果只看请求级错误率，可能掩盖供应商不稳定与重试成本；应同时报告请求级、尝试级、重试率与重试成功率。
6. **误区：提示与响应内容默认可以采集，反正存储便宜。** 内容可能包含 PII、密钥、业务机密；一旦进入 span 属性、日志索引与备份，删除和访问控制都很困难。默认应关闭内容采集，开启时必须有脱敏、截断、访问审批与保留期。
7. **误区：GenAI 语义约定已经稳定，可以硬编码字段名。** 截至 2026 年，约定已迁至独立仓库，schema 为 `semconv-genai-dev`，仍属开发态；不同版本间可能出现字段改名、枚举扩展、单位调整（例如 `gen_ai.system` 与 `gen_ai.provider.name` 的演进）。硬编码字段会导致升级后看板空白或聚合错误；应固定 schema 版本、在 trace 中记录版本，并做映射回归。
8. **反例：跨供应商直接比较原始延迟。** 供应商 A 的 1.2 秒可能包含排队与网络，供应商 B 的 1.2 秒是服务端内部时间；若模型版本、流式设置、prompt 长度与缓存状态不同，比较没有意义。跨供应商对比必须固定任务集、prompt、模型版本与统计口径，并同时报告分布与成功率。

## 研究前沿与开放问题

2024–2026 年的进展以**开放标准与官方文档**为主（非同行评议论文），核心是语义约定的迁移与开发态治理：

- **GenAI 语义约定迁库与开发态**：OpenTelemetry 已把 GenAI 语义约定从主 semconv 仓库迁至独立仓库（[OpenTelemetry GenAI 语义约定仓库](source:otel-genai-repo)，2026，官方仓库），覆盖 GenAI client 的 span/metrics/events、MCP 与各 provider 约定，schema URL 为 `semconv-genai-dev`；主文档页面也已标记迁移（[Semantic Conventions for GenAI](source:otel-genai)，2025，开放标准）。这意味着属性名、事件结构、指标单位与 agent/MCP 遥测覆盖仍可能变化，平台接入应固定 schema 版本并保留版本字段。
- **统一属性与指标**：OpenTelemetry 文档（[OpenTelemetry 文档](source:otel-docs)，2026，官方文档）给出 traces/metrics/logs 与上下文传播的基础设施；GenAI 约定在其上定义模型调用的属性与指标。对平台而言，价值是把“跨供应商比较”从每家一套 SDK 变成同一套聚合维度；争议在于 token 口径（缓存读/写、推理 token）与延迟口径（客户端/服务端）尚未完全统一。
- **平台接入**：Langfuse（[Langfuse 文档](source:langfuse-docs)，2025，官方文档）等 LLM 观测平台提供 trace、提示管理与评估，但平台私有字段与 OTel 标准字段的映射需要维护。若平台先于标准演化，可能出现“标准字段改名、平台字段不变”的迁移成本。

开放问题包括：如何标准化缓存读/写与推理 token 的属性，使成本可以跨供应商对账；如何统一客户端与服务端 TTFT、排队时间与解码吞吐的口径；如何在不泄露内容的前提下提供质量信号（例如用元数据与评测分数而非原始提示）；如何在 `semconv-genai-dev` 快速演进时提供兼容层与弃用策略；以及 agent span 与 MCP 工具调用的属性如何与普通模型调用保持一致的粒度。

## 自测与面试追问

以下题目用于自测，不是企业真题。

**1. 概念：`gen_ai.*` 属性中，模型名、操作类型、token 用量、结束原因分别由哪些字段表达？为什么需要统一这些字段？**
要点：请求/响应模型用 `gen_ai.request.model`/`gen_ai.response.model`；操作类型用 `gen_ai.operation.name`；token 用量用 `gen_ai.usage.input_tokens`/`output_tokens`（缓存读/写需额外字段）；结束原因用 `gen_ai.response.finish_reasons`。统一后可以按供应商、模型、操作、工具聚合，支持跨供应商比较与不绑定单一 SDK；但 tokenizer、缓存与延迟口径仍需记录。

**2. 计算：TTFT 0.6 秒、输出 300 token、总延迟 6.6 秒，解码吞吐是多少？若 TTFT 降到 0.3 秒，总延迟下降多少？输出 20 token 时呢？**
要点：解码时间 6.0 秒，吞吐 50 token/秒；300 token 时总延迟 6.3 秒，下降 4.5%；20 token 时解码 0.4 秒，总延迟从 1.0 秒降到 0.7 秒，下降 30%。短输出由 TTFT 主导，长输出由解码吞吐主导。

**3. 计算：1,000 个请求，首次 50 个失败，50 个重试中 30 个成功、20 个失败。请求级与尝试级错误率各是多少？**
要点：请求级失败率 $20/1000=2.0\%$；尝试级失败率 $(50+20)/(1000+50)=70/1050=6.67\%$；重试成功率 60%。报告时必须说明分母与是否含重试。

**4. 计算：延迟桶边界 0.5、1、2、4、8、16 秒，计数 10、30、40、14、5、1，均值与 p95 的桶内插值是多少？误差来自哪里？**
要点：均值按桶中点约 1.69 秒；累计到 8 秒为 99，p95 排名 95 落在 (8,16]，插值 $8+(1/5)\times8=9.6$ 秒。误差来自桶内分布假设与桶宽，精确 SLO 需原始观测或更细桶/sketch。

**5. 设计：生产环境要采集提示内容做质量分析，但包含用户 PII 与工具密钥，你会如何设计？**
要点：默认元数据模式；内容采集用显式开关并按环境/租户白名单开启；在 SDK/收集器侧做字段级脱敏、掩码/HMAC、截断与密钥扫描；禁止采集认证头与工具凭证；限制访问权限与保留期；错误路径单独采样；审计脱敏规则与访问记录；评估存储放大并做容量预算。

**6. 诊断：某平台切换到新供应商后，看板错误率下降但用户投诉超时增多，可能是什么原因？**
要点：可能把新供应商的 `length`、`content_filter` 或工具调用结束原因误当成功；错误率分母把重试当新请求；TTFT/总延迟口径变化（客户端 vs 服务端）；超时被归类为成功重试或未记录；token 统计口径变化。应检查结束原因分类、请求级/尝试级错误率、TTFT 与总延迟分布，以及重试与超时日志。

## 参考资料

- [Semantic Conventions for GenAI](source:otel-genai)：开放标准（2025）；模型/工具调用的 trace 与指标语义约定，页面已标记迁移。
- [OpenTelemetry GenAI 语义约定仓库](source:otel-genai-repo)：官方仓库（2026，访问日期 2026-12-25）；GenAI client span/metrics/events、MCP 与 provider 约定，schema 为 `semconv-genai-dev`。
- [OpenTelemetry 文档](source:otel-docs)：官方文档（2026）；traces/metrics/logs 与上下文传播。
- [Langfuse 文档](source:langfuse-docs)：官方文档（2025）；LLM 追踪、提示管理与评估平台，说明平台字段与标准字段映射的必要性。

## 覆盖检查与边界

本单元覆盖知识数据的全部要点：① `gen_ai.*` 属性标准化模型名、操作类型、token 用量与响应结束原因，给出字段映射与结束原因分类；② 指标覆盖请求延迟、TTFT、错误率与每请求 token 分布，给出 TTFT/解码吞吐推导、重试错误率公式、直方图分位数插值与手算；③ 提示与响应内容默认敏感，给出元数据/脱敏/全量三种采集模式与脱敏处理器要求；④ 统一约定支持跨供应商比较成本与性能、避免单一 SDK 绑定，同时说明 tokenizer、缓存与延迟口径的可比性边界；⑤ 明确 GenAI 语义约定处于开发态（`semconv-genai-dev`）、已迁至独立仓库并含 agent/MCP 遥测。另含伪代码、三张对比表、四个手算示例、八条误区/反例与六道自测题。

边界：trace/span 建模、`traceparent` 传播、并发子代理与尾部采样归 [分布式追踪与 Agent span 建模](unit:agt.infra.observability.tracing)；提示与输出的不可变审计、PII 合规留存与防篡改归 [审计日志、脱敏与合规留存](unit:agt.infra.observability.audit)；token 计价、缓存读写计费、成本归因与预算熔断归 [Token 计费、成本归因与预算控制](unit:agt.infra.observability.cost)；任务成功率、轨迹评估与离线评测归 [Harness 评估与可观测性](topic:agt.harness.eval) 与 [轨迹评估与错误定位](unit:agt.harness.eval.trajectory)；Agent 循环与步骤定义归 [Agent Loop 与状态机](topic:agt.harness.loop)。本单元不展开这些主题的实现与指标推导。

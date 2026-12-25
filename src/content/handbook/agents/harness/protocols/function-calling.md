---
uid: agt.harness.protocols.function-calling
kind: unit
title: Function Calling 与结构化输出约定
description: 梳理主流 API 的工具定义、tool_choice 与并行调用约定，解释严格 schema 结构化输出如何用受限解码减少解析失败，推导重试期望与并行时延，并明确 harness 的执行与权限职责。
order: 5
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

在原生函数调用出现之前，让模型使用工具通常靠提示工程：在系统提示里写“可用函数及其参数”，要求模型输出 JSON，再用正则或 `json.loads` 解析。这条链路有三类反复出现的故障：模型输出不是合法 JSON（多一个逗号、少一个引号、夹带解释文字）；JSON 合法但字段不符合 schema（缺必填字段、类型错误、编造枚举值）；模型调用了不存在的工具或把参数放错层级。每次失败都要靠重试或人工修补，任务越长、调用越多，累积失败概率越高。

现代 API 把“声明工具”和“请求调用”做成了协议的一部分：开发者用 JSON Schema 声明工具名称、描述与参数，模型输出结构化的调用请求（工具名与参数）而不是直接执行；harness 负责校验、权限检查、真正执行并把结果按调用 ID 回填。进一步，**结构化输出（structured outputs）** 用 JSON Schema 约束模型的最终响应格式，通过受限解码在生成时只允许符合 schema 的 token，从而把“格式正确”从概率事件变成接近确定的事件。OpenAI 在 2024 年 8 月 6 日发布 Structured Outputs，官方博客报告其新模型在复杂 JSON schema 遵循评测上达到 100%，而旧模型低于 40%；Anthropic 也在 tool use 之外提供以 JSON Schema 约束响应的 structured outputs 文档。2025 年的文档继续补充严格 schema、`tool_choice`、并行调用与流式参数等约定。

本单元回答：工具定义在 OpenAI 与 Anthropic 的 API 里长什么样？`tool_choice` 与并行调用如何改变控制流？严格 schema 的结构化输出靠什么机制保证格式，又为什么不保证语义正确？harness 在调用链中承担哪些不可省略的职责？学完本单元，你应能：

1. 写出工具定义、调用请求、工具结果回填的最小结构，说明 `tool_choice` 与并行调用的语义与风险。
2. 解释严格结构化输出的受限解码机制、schema 子集与失效条件（拒绝、截断、并行调用等）。
3. 推导带重试上限的期望调用次数、任务级失败概率与并行/串行时延和 token 差，并手算。
4. 说明 harness 的参数校验、权限检查、幂等与错误回填职责，以及跨厂商适配层与 MCP 的解耦作用。
5. 识别“模型输出调用=已执行”“schema 对=答案对”“并行总是更快”等误区及其失效条件。

## 先修与直觉

先修是 [工具定义与 JSON Schema](unit:agt.harness.tools.schema)（如何设计工具名、描述与参数 schema）、[函数调用解析与参数校验](unit:agt.harness.tools.call-parse)（解析模型输出并校验参数）以及 [错误处理与重试语义](unit:agt.harness.tools.errors)（哪些错误可重试、如何把错误回填给模型）。本单元聚焦 API 层的接口约定与结构化输出机制；工具 schema 的设计原则、参数解析实现与重试策略细节分别由上述单元展开。

直觉上，函数调用像在餐厅点菜：菜单是工具定义（菜名、说明、可选做法），模型是顾客，它说“我要这个、少辣”（工具名与参数），但顾客不能自己进厨房；服务员（harness）核对菜单上有没有这道菜、做法是否合规、顾客有没有权限点这道菜，然后把订单交给厨房（工具执行），再把做好的菜（结果）端回来。结构化输出则像把点菜单改成固定表格：顾客只能在格子里填，不能另写一段话；表格能保证“格式可读”，但不能保证“点的菜好吃”。

这个直觉的边界在于：模型并不“知道”自己的调用会被执行，它只是生成一个结构化请求；真正的副作用发生在 harness 执行工具时。另一个边界是：严格 schema 约束的是语法与结构，不是语义与事实；模型仍可能在合法字段里填错值、算错数或选错工具。最后，并行调用只适用于彼此独立、无顺序依赖的调用；把有依赖的调用并行化会改变语义。

## 定义、符号与接口假设

**定义（工具定义）**：工具定义通常包含名称、自然语言描述与参数 schema（JSON Schema）。OpenAI Chat Completions 的 `tools` 数组元素形如 `{"type":"function","function":{"name","description","parameters","strict"}}`，其中 `strict: true` 开启结构化输出式约束；Anthropic Messages 的 `tools` 元素包含 `name`、`description` 与 `input_schema`。名称需在工具集合内唯一且稳定；描述说明“何时用、做什么、边界”，直接影响模型选择；schema 声明参数类型、必填项与约束。

**定义（tool_choice 与并行调用）**：`tool_choice` 控制模型是否必须调用工具以及调用哪个。常见取值包括 `none`（不调用工具）、`auto`（模型自行决定）、`required` 或 `any`（必须调用某个工具）以及指定某个工具（如 `{"type":"function","function":{"name":"..."}}` 或 `{"type":"tool","name":"..."}`）。并行调用允许模型在一轮响应中返回多个工具调用请求，由 harness 批量执行后再一起回填；OpenAI 文档用 `parallel_tool_calls` 开关控制，Anthropic 的 `tool_choice` 可用 `disable_parallel_tool_use` 关闭并行。

**定义（调用请求与工具结果）**：模型响应中的调用请求通常包含唯一 `id`、工具名与参数。OpenAI 的 `tool_calls` 元素为 `{id, type, function: {name, arguments}}`，其中 `arguments` 是 JSON 字符串；Anthropic 返回 `tool_use` 内容块，包含 `id`、`name`、`input`（已解析对象），`stop_reason` 为 `tool_use`。harness 执行后，要把结果按调用 `id` 回填：OpenAI 用 `role: "tool"` 的消息带 `tool_call_id` 与 `content`；Anthropic 用 `tool_result` 内容块带 `tool_use_id`、`content` 与可选的 `is_error`。若模型一轮发出多个调用，harness 必须为每个调用各回填一条结果，顺序与 ID 对应，不能只回填最后一个。

**定义（结构化输出与严格模式）**：结构化输出要求模型响应符合给定 JSON Schema。OpenAI 通过 `response_format` 的 `json_schema` 类型（带 `name`、`strict` 与 `schema`）约束最终响应，也允许在工具定义里设 `strict: true` 约束参数；其机制是受限解码：把 schema 编译成上下文无关文法，在生成每个 token 时只保留符合文法的 token。Anthropic 文档同样提供以 JSON Schema 约束响应的 structured outputs，并可与 tool use 配合；具体启用方式、beta 头与支持模型以文档版本为准。严格模式通常只支持 JSON Schema 的一个子集，并要求对象关闭额外属性、所有字段列在 `required` 中（可选字段常用联合类型表达），具体限制随 API 版本变化。

| 符号 | 含义 | 单位/约定 |
| --- | --- | --- |
| $p$ | 单次调用出现解析或 schema 违规的概率 | 无量纲 |
| $q$ | 单次调用成功的概率，$q=1-p$ | 无量纲 |
| $K$ | 单次调用允许的最大重试次数 | 次 |
| $n$ | 一次任务中需要完成的工具调用数 | 次 |
| $T_{\text{llm}}$ | 一轮模型调用时延 | s |
| $T_{\text{tool},i}$ | 第 $i$ 个工具执行时延 | s |
| $C_{\text{ctx}}$ | 一轮请求的上下文 token 数 | token |
| $C_{\text{res}}$ | 单次工具结果回填的 token 数 | token |

**假设与口径**：$p$ 是模型、schema 复杂度、提示与解码模式共同决定的经验量，不同模型差异很大；手算用示意值。严格模式下的“格式保证”有三个例外：模型拒绝（OpenAI 响应带 `refusal` 字段）、生成被 `max_tokens` 或其他停止条件截断、以及部分 API 版本下并行调用与严格模式不兼容（2024 年公告明确说 Structured Outputs 与并行函数调用不兼容，建议设置 `parallel_tool_calls: false`；后续版本是否支持应以最新文档为准）。API 字段名与默认值随版本变化，本文以 2024–2025 年官方文档为参照。

## 推导、原理与调用机制

### 重试期望与任务级失败率推导

设单次调用成功概率为 $q=1-p$，允许最多 $K$ 次重试（即最多尝试 $K+1$ 次），各次独立。单次调用最终成功的概率为

$$
P_{\text{succ}} = 1 - p^{K+1},
$$

失败概率为 $p^{K+1}$。尝试次数的期望为几何级数：

$$
\mathbb{E}[\text{attempts}] = \sum_{i=0}^{K} p^{i} = \frac{1-p^{K+1}}{1-p}.
$$

推导：第 $i+1$ 次尝试被执行的充要条件是前 $i$ 次都失败，概率为 $p^i$，对 $i=0,\dots,K$ 求和即得。当 $K\to\infty$ 时 $\mathbb{E}\to 1/(1-p)$，额外尝试的期望为 $p/(1-p)$。对一次包含 $n$ 个独立调用的任务，若每个调用最多重试 $K$ 次，则任务失败概率为

$$
P_{\text{task fail}} = 1 - \bigl(1-p^{K+1}\bigr)^{n},
$$

期望总调用次数为 $n\cdot\frac{1-p^{K+1}}{1-p}$。这组式子说明：严格 schema 的价值不是“消灭重试”，而是把 $p$ 压低一个数量级，使 $p^{K+1}$ 变得可以忽略；同时，任务越长（$n$ 越大），单次失败的累积越明显，因此低 $p$ 在大任务上收益更大。

### 并行调用：时延与 token 的推导

设一轮模型调用时延为 $T_{\text{llm}}$，$n$ 个工具相互独立，执行时延分别为 $T_{\text{tool},i}$，每个工具结果回填 $C_{\text{res}}$ token。若串行执行（每次只调用一个工具，等待结果后再请求下一轮），忽略网络开销，总时延与总输入 token 近似为

$$
T_{\text{seq}} = (n+1)T_{\text{llm}} + \sum_{i=1}^{n}T_{\text{tool},i},
\qquad
C_{\text{seq}} \approx \sum_{j=0}^{n}\bigl(C_{\text{ctx}} + j C_{\text{res}}\bigr)
= (n+1)C_{\text{ctx}} + \frac{n(n+1)}{2}C_{\text{res}}.
$$

若模型在一轮中发出全部 $n$ 个调用，harness 并行执行，再把结果一起回填并让模型生成最终答案，则

$$
T_{\text{par}} = 2T_{\text{llm}} + \max_{i} T_{\text{tool},i},
\qquad
C_{\text{par}} \approx C_{\text{ctx}} + \bigl(C_{\text{ctx}} + n C_{\text{res}}\bigr)
= 2C_{\text{ctx}} + n C_{\text{res}}.
$$

两者之差为

$$
\Delta T = (n-1)T_{\text{llm}} + \sum_i T_{\text{tool},i} - \max_i T_{\text{tool},i},
\qquad
\Delta C \approx (n-1)C_{\text{ctx}} + \frac{n(n-1)}{2}C_{\text{res}}.
$$

更直观地看，并行把“每个工具都要重新发送一遍上下文”的 $n$ 轮请求压缩成一轮工具调用加一轮最终回答，因此既省时延也省输入 token。但并行有三个前提：调用之间没有数据依赖（否则结果会错）、工具支持幂等或重复执行安全（否则重试或重复调用会产生副作用）、harness 能正确配对多个调用 ID 与结果（否则模型会张冠李戴）。若调用有依赖，正确做法是让模型按依赖分批，或在 harness 中显式编排。

### 受限解码与结构化输出机制

严格结构化输出的核心是受限解码。普通采样时，模型在每个位置都可以从整个词表选 token，因此可能生成非法 JSON（例如在字符串外出现花括号或尾随逗号）。开启严格模式后，系统把 JSON Schema 转换为上下文无关文法（CFG），在生成每个 token 时只允许“按当前前缀继续仍能落入该文法”的 token。因为合法 token 集合随已生成前缀动态变化，需要逐步判定，而不是只在开头过滤一次。这样得到的保证是：**只要 schema 在支持子集内、生成正常结束且模型没有拒绝，输出就与 schema 匹配**。

这个机制有三个重要边界。第一，它只保证结构，不保证值：模型可以在 `"year"` 字段里填错年份，可以在 `"amount"` 里算错金额；官方博客也明确提醒 Structured Outputs 不阻止所有模型错误。第二，schema 有支持子集：并非所有 JSON Schema 关键字都被支持，复杂 schema 可能被拒绝或需要改写；OpenAI 公告还指出首次使用某个新 schema 需要预处理并缓存，典型 schema 首次耗时在 10 秒内，复杂 schema 可能长达 1 分钟，后续复用则很快。第三，存在例外路径：模型拒绝（`refusal`）、达到 `max_tokens` 被截断、以及 2024 年版本下并行函数调用与严格模式不兼容。理解这三条，才能正确使用“格式保证”而不把它误当成“正确性保证”。

### harness 的职责与调用循环

模型只输出调用请求，不执行任何动作。harness 必须完成以下职责：**解析与校验**——解析参数 JSON（OpenAI 的 `arguments` 是字符串，需解析；Anthropic 的 `input` 已是对象），按 schema 校验类型、必填项、枚举与范围；**权限与策略**——检查该工具是否允许、参数是否越界（如文件路径是否在 roots 内）、是否需要用户确认；**执行与并发**——对独立调用并行执行，对依赖或非幂等调用串行或加锁，为每个调用设置超时与资源上限；**幂等与去重**——对写操作使用幂等键，防止模型重复发出同一调用或重试导致重复副作用；**结果回填**——把每个结果按调用 ID 回填，错误用工具结果通道返回并标记错误，而不是抛协议异常；**循环控制**——设置最大轮数、token 与成本预算，检测重复调用与无进展循环；**可观测**——记录工具名、参数摘要、耗时、结果状态与确认记录。

错误处理有一个关键区分：**工具执行错误**（参数不合法、业务失败、权限不足）应作为工具结果回填给模型，让模型有机会修正参数或换工具；**协议错误**（请求结构错误、未知方法、服务端内部异常）通常不应直接让模型“猜”，而应由 harness 记录并决定重试或终止。MCP 规范也采用类似区分，并明确输入校验错误应作为工具执行错误返回，以便模型自我修正；这一设计同样适用于各家 function calling API 的 harness 实现。

**流式参数约定**是 2025 年各 API 文档的另一条主线。流式响应中，工具名与参数往往以增量片段到达（例如 OpenAI 流式 `tool_calls` 的 `function.arguments` 分片，Anthropic 的 `input_json_delta` 分片；具体字段名随 API 版本变化）。harness 必须按调用索引缓冲并拼接完整 JSON，确认生成结束或调用块完整后再解析、校验与执行；不能在参数尚未完整时提前执行，也不能假设第一个片段包含全部参数。若模型在流式中途被截断或拒绝，应把该调用视为未完成并走错误路径，而不是用不完整的参数调用工具。流式还意味着多个调用的分片可能交错到达，缓冲结构必须以调用 `id` 或索引为键，避免把两个调用的参数拼在一起。

### 伪代码：带校验、权限与并行的调用循环

```text
输入: 对话 messages, 工具集 T (name, schema, scopes), 预算 (max_turns, max_tokens)
输出: 最终回答或终止原因; 工具调用日志
复杂度: 每轮 O(|T|·schema_tokens) 输入 + 模型调用; 工具执行 O(Σ T_tool)
1  for turn in 1..max_turns:
2      resp <- model.call(messages, tools=schemas(T), tool_choice=policy.choice)
3      if resp has final_text and no tool_calls: return final_text
4      calls <- parse_tool_calls(resp)        # 解析 arguments / input, 检查 id 唯一
5      for call in calls:
6          tool <- T.find(call.name)
7          if tool is None: mark_error(call, "unknown tool"); continue
8          args <- validate(call.args, tool.schema)   # 类型/必填/枚举/范围
9          if invalid: mark_error(call, "schema violation: ..."); continue
10         if not authz.allow(tool, args, user): mark_error(call, "permission denied"); continue
11         if tool.requires_confirmation and not user.confirm(...): mark_error(call, "declined"); continue
12     batches <- partition_independent(calls)  # 依赖/非幂等调用单独串行
13     for batch in batches:
14         results <- parallel_execute(batch, timeout, idempotency_key)
15         for r in results: messages.append(tool_result(r.call_id, r.content, r.is_error))
16     若检测到重复调用/无进展: break
17 return abort("budget or loop limit")
```

复杂度上，每轮输入包含工具 schema（若全量注入，约 $|T|\cdot\tau_{\text{tool}}$ token）；模型调用成本由上下文长度决定；工具执行可并行，墙钟时间取决于最慢的批；校验与权限检查相对模型调用通常可忽略，但策略数量与参数大小会影响最坏情况。

## 手算示例：重试期望、失败率与并行时延

以下数字为示意，参数不代表任何模型或产品的实测。

### 示例一：自由格式与严格 schema 的重试账本

设一次任务需要 $n=20$ 次工具调用。自由格式输出下，单次调用解析或 schema 违规概率 $p_1=0.08$；严格结构化输出下 $p_2=0.002$。

单次调用首次即成功的概率下，任务中至少一次失败的概率为

$$
1-(1-p)^{20}.
$$

自由格式：$1-0.92^{20}\approx1-0.1887=0.8113$，即 81.1%；严格模式：$1-0.998^{20}\approx1-0.9608=0.0392$，即 3.92%。若每次失败都重试且不设上限，单次调用的期望尝试次数为 $1/(1-p)$，额外尝试为 $p/(1-p)$：自由格式约 $0.08/0.92=0.0870$ 次/调用，20 次任务约 1.739 次额外调用；严格模式约 $0.002/0.998=0.0020$ 次/调用，20 次任务约 0.040 次额外调用。

若每次调用最多重试 $K=2$ 次，单次调用失败概率降为 $p^3$：自由格式 $0.08^3=5.12\times10^{-4}$，严格模式 $0.002^3=8\times10^{-9}$。任务级失败概率为 $1-(1-p^3)^{20}$：自由格式约 $1-(0.999488)^{20}\approx1.02\%$；严格模式约 $1.6\times10^{-7}$。单次调用期望尝试次数为 $(1-p^3)/(1-p)$：自由格式约 1.0864 次，严格模式约 1.0020 次。可见在 $n=20$ 的任务上，把 $p$ 从 8% 降到 0.2%，任务级失败率从约 1% 降到几乎为零，额外调用从约 1.7 次降到 0.04 次；这还没有计入失败导致的用户等待与重跑成本。

### 示例二：三个独立工具的串行与并行

设 $T_{\text{llm}}=1.2$ s，三个工具执行时间分别为 0.5 s、0.8 s、0.3 s，上下文每轮 8,000 token，每个工具结果 200 token。串行执行需要 4 轮模型调用（3 次工具请求加 1 次最终回答）与 3 次工具执行：

$$
T_{\text{seq}} = 4\times1.2 + (0.5+0.8+0.3) = 4.8 + 1.6 = 6.4\ \text{s}.
$$

串行输入 token 依次为 8,000、8,200、8,400、8,600，合计 $33{,}200$ token。并行执行时，模型在一轮中发出 3 个调用，harness 并行执行后回填 600 token 结果，模型再生成最终回答：

$$
T_{\text{par}} = 2\times1.2 + \max(0.5,0.8,0.3) = 2.4 + 0.8 = 3.2\ \text{s}.
$$

并行输入 token 为 $8{,}000 + (8{,}000+600)=16{,}600$ token。时延从 6.4 s 降到 3.2 s（2.0 倍加速），输入 token 从 33,200 降到 16,600（省 50%）。但若这三个工具存在依赖（例如第二个调用需要第一个返回的 ID），并行就会得到错误参数；此时应串行或按依赖图分批，不能为了省时延牺牲语义。

### 示例三：首次 schema 编译的摊销

OpenAI 公告指出，首次使用一个新 schema 需要预处理，典型 schema 在 10 秒内，复杂 schema 可能长达 1 分钟，后续复用有缓存。假设每天 1,000 次请求都使用同一个 schema，则首次 10 秒摊销到 1,000 次请求，平均每次仅 0.01 秒；若每次请求都动态生成全新 schema，则每天额外耗时 $1{,}000\times10=10{,}000$ 秒，约 2.78 小时。这个算例说明：结构化输出的 schema 应尽量稳定、复用与缓存，避免在请求路径上临时拼接无限多的 schema；对动态 schema 场景，需要评估编译延迟与缓存命中率。

## 对比、变体与权衡

表 1 对比两家主流 API 的工具调用约定。字段名与行为以各自文档版本为准，表中只列常见形态。

| 维度 | OpenAI Chat Completions | Anthropic Messages |
| --- | --- | --- |
| 工具声明 | `tools` 中 `type: "function"`，含 `name`、`description`、`parameters`、`strict` | `tools` 含 `name`、`description`、`input_schema` |
| 调用请求 | `message.tool_calls`，`arguments` 为 JSON 字符串 | `tool_use` 内容块，`input` 为对象 |
| 结果回填 | `role: "tool"` 消息带 `tool_call_id` 与 `content` | `tool_result` 内容块带 `tool_use_id`、`content`、`is_error` |
| 选择控制 | `tool_choice`: `none`/`auto`/`required`/指定函数 | `tool_choice`: `auto`/`any`/`tool`/`none`，可禁用并行 |
| 并行调用 | `parallel_tool_calls` 开关 | `disable_parallel_tool_use` 选项 |
| 结构化输出 | `response_format` 的 `json_schema`（`strict`）与工具 `strict` | structured outputs 文档以 JSON Schema 约束响应（启用方式以文档为准） |
| 错误回填 | 工具结果文本或结构化错误内容 | `is_error: true` 的 `tool_result` |

表 2 比较三种输出约束方式的保证与代价。

| 方式 | 格式保证 | 主要失效 | 代价/限制 | 适用场景 |
| --- | --- | --- | --- | --- |
| 自由文本 + 提示要求 JSON | 无，依赖模型遵循 | 非法 JSON、缺字段、幻觉字段 | 需解析与重试，失败率高 | 原型、无 schema 约束的探索 |
| JSON mode（仅保证合法 JSON） | 合法 JSON，不保证符合 schema | 字段缺失、类型错、多字段 | 仍需校验与重试 | 简单对象、schema 宽松 |
| 严格结构化输出（受限解码） | 符合 schema（除拒绝/截断等例外） | 值错误、拒绝、截断、schema 不支持 | 仅支持子集、首次编译延迟、部分功能不兼容 | 抽取、分类、工具参数、格式化输出 |
| 工具调用 + harness 校验 | 调用结构由 API 约定，参数由 schema 校验 | 选错工具、参数越权、语义错误 | 需要执行、权限与回填逻辑 | 有副作用或多步任务 |

表 3 列出 `tool_choice` 的常见模式与风险。

| tool_choice | 语义 | 优点 | 风险 | 适用条件 |
| --- | --- | --- | --- | --- |
| `auto` | 模型自行决定是否调用与调用哪个 | 灵活、可自然对话 | 可能不调用或选错 | 通用助手、工具可选 |
| `none` | 禁止调用工具 | 强制最终回答 | 需要工具时无法完成 | 纯问答、收尾阶段 |
| `required`/`any` | 必须调用至少一个工具 | 防止模型跳过工具 | 无工具必要时会强行调用，可能产生错误调用 | 明确需要工具检索/抽取的步骤 |
| 指定工具 | 强制调用某个工具 | 流程确定、便于解析 | 剥夺模型选择权，参数可能不合适 | 单步确定性工作流 |

权衡集中在四组。**严格 vs 灵活**：严格 schema 把解析失败降到很低，但限制 schema 表达力，并可能在模型拒绝或截断时失效；需要保留错误回填与重试。**并行 vs 安全**：并行减少轮次与时延，但要求调用独立、幂等且 ID 配对正确；写操作与有依赖的调用应串行或加锁。**强制调用 vs 自主**：`required` 或指定工具能保证流程执行，却可能在不需要工具时制造错误调用；应只在流程明确需要时使用。**厂商原生 vs 适配层**：直接用各家 API 能获得最新特性，但跨厂商差异（字段名、错误语义、并行与严格模式支持）需要适配层；MCP 等协议可降低工具接入的耦合，但不能替代模型 API 的调用约定。

## 误区、反例与失效条件

1. **误区：模型返回了工具调用，就代表工具已经执行。** 模型只生成结构化请求，执行发生在 harness；没有 harness 的校验、权限与执行，调用只是一个 JSON 对象。反例：模型输出 `delete_file` 调用，但 harness 未实现该工具或直接回填“成功”，模型会基于虚假结果继续推理；必须由 harness 真正执行并按调用 ID 回填。
2. **误区：严格 schema 保证答案正确。** 严格模式保证结构与 schema 一致，不保证字段值、计算或事实正确；官方公告明确说模型仍可能在 JSON 值里犯错。反例：schema 要求 `{"total": number}`，模型算出错误总额仍完全符合 schema；需要业务校验、测试或第二个验证器。
3. **误区：严格结构化输出与并行函数调用总能一起用。** 2024 年 OpenAI 公告明确说 Structured Outputs 与并行函数调用不兼容，并建议设置 `parallel_tool_calls: false`；后续版本可能变化，但必须按当前文档核对。反例：在严格模式下开启并行调用，模型一次生成多个调用时可能不匹配各自 schema，导致校验失败或解析异常。
4. **误区：并行工具调用总是更快、更省。** 并行只在调用相互独立时成立；有依赖的调用并行会拿到旧参数或缺失参数，非幂等写操作并行可能导致重复扣款或重复发信。反例：模型同时调用“创建订单”和“支付订单”，支付可能在订单 ID 返回前发出；harness 必须按依赖与幂等性分批，而不是盲目并发。
5. **误区：`tool_choice=required` 能提高可靠性。** 强制调用会在模型认为不需要工具时也强行选一个工具，可能选错或编造参数；它适合“这一步必须用工具”的确定流程，不适合作为通用默认。反例：用户问“解释一下这个概念”，`required` 迫使模型调用搜索工具并可能返回不相关结果；应使用 `auto` 或在流程层判断。
6. **误区：不同厂商的工具 schema 可以原样互换。** 字段名（`parameters` vs `input_schema`）、调用结构（`arguments` 字符串 vs `input` 对象）、错误回填方式、并行与严格模式支持、schema 子集都不同；直接互换会解析失败或丢失语义。反例：把 OpenAI 的 `tools` 数组原样发给 Anthropic，会因缺少 `input_schema` 被拒；需要适配层做双向转换与校验。MCP 可以统一工具接入，但模型 API 的调用约定仍需适配。

失效条件还包括：参数被截断或 JSON 字符串不完整（流式输出未缓冲完整就解析）；工具结果未按调用 ID 配对导致模型误读；未知工具名或参数类型错误没有被标记为错误，模型把错误文本当成功；`max_tokens` 截断使结构化输出中途停止；模型拒绝（`refusal`）时没有走拒绝分支；schema 使用了不支持的关键字导致 API 报错或退化；跨厂商适配层没有做枚举/日期/数值类型的规范化。这些都需要在 harness 中显式处理并记录。

## 研究前沿与开放问题

2024–2025 年的一手资料主要来自厂商官方博客与文档。证据类型上，它们属于**官方博客与官方文档**，不是同行评议论文，也不是 arXiv 预印本；其中的评测数字来自厂商自建基准，应标注模型版本与日期，不能当作跨模型的普适结论。OpenAI 在 [Structured Outputs 公告](source:openai-structured-outputs-announcement)（官方博客，2024-08-06）中给出的关键事实包括：通过“训练模型理解 schema + 受限解码”两部分实现；其复杂 JSON schema 遵循评测中 `gpt-4o-2024-08-06` 达到 100%，而 `gpt-4-0613` 低于 40%；首次新 schema 需要编译，典型 10 秒内、复杂可达 1 分钟，之后缓存；支持 JSON Schema 子集；模型拒绝或截断时可能不匹配；当时与并行函数调用不兼容；schema 不适用于零数据保留。2025 年的 [Function calling 指南](source:openai-function-calling) 与 [Structured Outputs 指南](source:openai-structured-outputs) 继续描述工具定义、`tool_choice`、并行调用与严格模式；Anthropic 的 [Tool use 文档](source:claude-tool-use-docs)（2024）与 [Structured outputs 文档](source:anthropic-structured-outputs)（2025）给出 `input_schema`、`tool_use`/`tool_result`、错误标记与 JSON Schema 约束响应。

开放问题集中在六处。第一，**跨厂商 schema 方言**：JSON Schema 子集、可选字段、联合类型、递归与 `$ref` 的支持不一致，是否需要统一的工具描述标准（MCP 只解决传输与发现，不解决模型 API 的严格模式差异）？第二，**语义正确性**：格式保证之后，如何验证字段值、计算与事实正确，是否需要验证器、测试或第二个模型？第三，**并行与严格的组合**：严格模式下如何处理多调用、如何配对结果与校验依赖？第四，**流式参数**：流式返回的 JSON 片段何时可以安全解析、如何在不完整时回填与重试？第五，**工具描述安全**：工具描述可能来自不可信 server，描述本身是否应被视为不可信输入（与 [MCP 的安全与信任边界](unit:agt.harness.protocols.mcp-trust) 相连）？第六，**评测口径**：如何统一报告不同模型、不同 schema、不同提示下的解析失败率、重试率、时延与语义错误率，避免只报“格式成功率”？这些问题在 2026 年仍在快速变化，工程上应以“schema 校验 + 权限检查 + 错误回填 + 幂等执行 + 可观测”为默认闭环。

## 自测与面试追问

以下 4 题用于自测，不是企业真题。

**1. 概念：模型输出 tool call 后，harness 至少要做哪些事？工具执行错误与协议错误为什么要分开？**
要点：解析参数（`arguments` 字符串或 `input` 对象）、按 schema 校验、权限与确认检查、执行（必要时并行/串行）、按调用 ID 回填结果、循环与预算控制、日志审计。工具执行错误（参数不合法、业务失败、权限不足）应作为工具结果回填并标记错误，让模型有机会修正；协议错误（请求结构、未知方法、服务端异常）通常不应让模型猜，应由 harness 记录并决定重试或终止。

**2. 计算：$p=0.08$ 与 $p=0.002$、$n=20$，至少一次失败概率各是多少？允许 $K=2$ 次重试后任务失败概率各是多少？**
要点：至少一次失败 $1-(1-p)^{20}$：自由格式约 81.1%，严格模式约 3.92%。$K=2$ 后单次失败 $p^3$：自由格式 $5.12\times10^{-4}$，任务级约 1.02%；严格模式 $8\times10^{-9}$，任务级约 $1.6\times10^{-7}$。期望尝试次数 $(1-p^3)/(1-p)$ 分别约 1.0864 与 1.0020。

**3. 推导：三个独立工具、每轮模型 1.2 s、工具 0.5/0.8/0.3 s、上下文 8,000 token、每结果 200 token，串行与并行的时延和输入 token 各是多少？**
要点：串行 4 轮模型 + 3 次工具 = $4.8+1.6=6.4$ s，输入 8,000+8,200+8,400+8,600=33,200 token；并行 2 轮模型 + 最慢工具 = $2.4+0.8=3.2$ s，输入 8,000+8,600=16,600 token。并行前提是调用独立且幂等；有依赖时不能并行。

**4. 设计：严格结构化输出为什么仍可能出错？如何为跨厂商工具调用设计适配层？**
要点：严格模式只保证结构与 schema 一致（且在 schema 子集内、无拒绝/截断时），不保证字段值与事实正确；模型仍可能算错或选错工具。适配层应统一工具定义（名称、描述、参数 schema、严格模式支持）、把各家调用请求规范化为内部结构、按 ID 回填结果、统一错误语义（工具错误 vs 协议错误）、处理并行与依赖分批、做 schema 子集转换与类型规范化，并在执行前做权限与幂等检查。

## 参考资料

- [Introducing Structured Outputs in the API](source:openai-structured-outputs-announcement)：官方博客（2024-08-06）；受限解码、CFG、100% vs <40% 的厂商评测、首次 schema 编译延迟、拒绝/截断/并行不兼容等限制。
- [Function calling guide](source:openai-function-calling)：官方文档（2025）；工具定义、`tool_choice`、并行调用与工具结果回填（站点对自动抓取返回 403，未做 curl 核验）。
- [Structured Outputs guide](source:openai-structured-outputs)：官方文档（2025）；`json_schema` 响应格式与严格模式（站点对自动抓取返回 403，未做 curl 核验）。
- [Tool use with Claude](source:claude-tool-use-docs)：官方文档（2024）；`input_schema`、`tool_use`/`tool_result`、错误处理与并行控制。
- [Structured outputs](source:anthropic-structured-outputs)：官方文档（2025）；以 JSON Schema 约束响应的结构化输出与 schema 说明。

## 覆盖检查与边界

本单元覆盖知识数据的全部要点：① OpenAI 等 API 的工具定义、`tool_choice` 与并行调用约定；② 严格 schema 的结构化输出减少解析失败与幻觉字段，并说明其受限解码机制与例外；③ harness 负责实际执行、权限检查与结果回填；④ 跨厂商差异需要适配层，MCP 等协议可降低工具接入耦合但不能替代模型 API 约定；⑤ 2025 年严格结构化输出、`tool_choice`、并行调用与流式参数的约定与边界。另含重试期望推导、三个手算示例、三张对照表、六条误区与四道自测题。

边界：工具 schema 的设计原则与参数校验实现见 [工具定义与 JSON Schema](unit:agt.harness.tools.schema) 与 [函数调用解析与参数校验](unit:agt.harness.tools.call-parse)；错误分类与重试策略见 [错误处理与重试语义](unit:agt.harness.tools.errors)；MCP 的协议架构、能力原语与传输见 [MCP 架构与能力原语](unit:agt.harness.protocols.mcp)；工具描述与返回内容的信任边界见 [MCP 的安全与信任边界](unit:agt.harness.protocols.mcp-trust)；技能文件夹与渐进式披露见 [Agent Skills 与渐进式披露](unit:agt.harness.protocols.skills)；智能体间委派见 [A2A：智能体间互操作](unit:agt.harness.protocols.a2a)；控制循环与预算见 [observe-think-act 循环](unit:agt.harness.loop.cycle) 与 [预算、步数与终止控制](unit:agt.harness.loop.budget-control)。

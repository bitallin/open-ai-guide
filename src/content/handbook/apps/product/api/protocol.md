---
uid: "app.product.api.protocol"
kind: unit
title: "消息、工具与多模态请求协议"
description: "从消息角色、系统指令、工具定义与多模态内容块出发，推导采样参数、token 预算与停止原因的影响，设计跨供应商适配层并记录版本与用量。"
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

同一个业务请求发给两家模型 API，可能一边正常返回、一边停在 4xx：把系统指令塞进普通用户消息后，遵循率与可缓存前缀都变了；工具结果没带 `tool_use_id`，被判为结构错误；同一张 1024×768 截图，两家官方文档的 token 估算约为 1,049 与 765；输出被最大长度截断，却被下游当作完整 JSON 解析。问题多半不在模型能力，而在**请求协议**——应用与模型之间的结构化输入输出契约，以及把供应商字段翻译成内部模型、再翻译回去的适配层。

本单元回答“一次请求由什么组成”：角色消息、系统指令、工具定义与调用、多模态内容块、采样与输出参数、响应中的停止原因与用量。目标是让调用层可校验、可复现、可计费。学完你应能：

1. 定义内部请求/响应模型，说明系统、用户、助手与工具结果的角色和配对规则。
2. 推导温度、top-p、最大输出、停止序列与工具选择对输出分布与终止条件的影响。
3. 按供应商文档估算图像、工具与历史的 token 预算，并手算一个多模态请求的占用。
4. 实现带 Schema 校验与轮次上限的工具循环，记录请求 ID、模型版本与分类型用量。
5. 识别“字段一一对应”“温度为零即可复现”“系统提示等于安全边界”等误区。

## 先修与直觉

先修是 [提示设计基础](topic:app.prompt.basics) 与 [指令结构与验收标准](unit:app.prompt.basics.instruction)、[结构化输出与约束](topic:app.prompt.structured)（JSON Schema 与解析），以及 [注意力机制](topic:core.arch.attention) 与 [Token 化](branch:core.token)：模型看到的是模板渲染后的 token 序列，不是字段名。计费与缓存前缀见 [Token 计费、批处理与缓存](unit:app.product.api.cost)；本单元只谈协议结构与参数语义。

直觉上，一次请求像**带附件的办事申请**：系统指令是固定规程，用户消息是申请事项，助手消息是此前记录，工具结果是盖章回执（必须写明对应哪张申请表，即调用 ID），多模态块是照片或扫描件，采样参数是审批尺度。各家表单格式不同，但模型读到的最终材料都是：规程 → 对话 → 工具声明 → 附件 → 输出要求；网关负责翻译表单并对齐回执 ID。边界：角色标签只是概率条件，不是权限控制；工具 Schema 是提示与校验契约，不是强制约束；系统提示不是安全边界，不可信文档与工具返回的隔离归 [提示注入与不可信输入](topic:app.prompt.injection)。

## 定义、符号与假设

**定义（消息与对话）**：消息 $m_i=(r_i,c_i)$，角色 $r_i\in\{\mathrm{system},\mathrm{user},\mathrm{assistant},\mathrm{tool}\}$，内容 $c_i$ 为文本或内容块列表；历史 $H=[m_1,\dots,m_k]$ 按时间序列化。工具结果在 Anthropic 形态中是 `user` 消息里的 `tool_result` 块，在 OpenAI Chat Completions 中是 `role: "tool"` 消息，均通过调用 ID 与助手发出的 `tool_use`/`tool_calls` 绑定。

**定义（请求与响应）**：请求 $R=(M,S,H,T,\theta,\Omega)$：$M$ 为模型或别名，$S$ 为系统指令，$T=\{t_1,\dots,t_n\}$ 为工具定义，$\theta$ 为采样与长度参数，$\Omega$ 为输出契约。响应 $Y=(id,M',B,\rho,U)$：$id$ 为请求/响应标识，$M'$ 为实际返回模型版本，$B$ 为内容块，$\rho$ 为停止原因，$U$ 为用量（输入、输出与缓存读写 token）。

**定义（工具调用）**：模型生成调用 $c_j=(id_j,name_j,args_j)$，$name_j\in T$，$args_j$ 应满足该工具的 JSON Schema；应用执行后返回 $r_j=(id_j,result_j)$。没有有效配对、校验失败或重复 ID 时，写操作不得执行。

| 符号 | 含义 | 单位/约定 |
| --- | --- | --- |
| $N_S,N_U,N_A$ | 系统、用户、助手消息 token 数 | token |
| $N_{\mathrm{tools}}$ | 全部工具定义序列化 token 数 | token |
| $N_{\mathrm{img}}$ | 单张图像或多模态块折算 token 数 | token |
| $N_{\max},N_{\mathrm{out}}$ | 上下文窗口与最大输出预留 | token |
| $z_i,T$ | 第 $i$ 个候选 logit 与温度 | 无量纲 |
| $p,k$ | top-p 阈值、工具轮数 | 无量纲、轮 |

**假设**：行为以 2025 年官方文档快照为基线（Anthropic Tool use、OpenAI Function calling、两家 Vision 文档；页面会更新，检索复核 2026-12-25）。假设系统与工具定义被完整序列化并计入输入 token；不同模型可能忽略部分约束；工具 Schema 仅支持 JSON Schema 子集；多模态 token 公式与缩放规则是文档口径，不是跨供应商常数；输出上限是上界而非承诺。

## 机制推导与流程

### 消息序列化与角色配对

供应商字段不同，但序列化骨架相近：系统指令与工具声明位于对话之前（也是前缀缓存受益的前提），随后是用户/助手交替消息。系统指令可放在 Anthropic 顶层 `system` 字段，或作为 OpenAI `system` 角色位于消息开头；改写成普通用户消息会改变训练分布与注意力权重，也会改变缓存前缀边界。

工具调用有严格的配对状态机。设第 $t$ 轮助手消息产生调用集合 $C_t$，下一轮必须为每个 $c\in C_t$ 提供结果 $r$，且 `tool_use_id`/`tool_call_id` 等于对应调用的 `id`；同一轮多个调用可并行，但结果须全部回传：

$$
\forall c\in C_t:\ \exists!\,r\in R_{t+1},\ \mathrm{id}(r)=\mathrm{id}(c).
$$

不满足时常见响应是 400 参数错误。把助手工具调用当纯文本拼进历史，模型会把它当“助手说过的话”，丢失 ID 配对与结构化语义，容易出现重复调用或编造结果。

### 采样参数与终止条件

温度作用于 logits。设候选 logit 为 $z_i$、温度为 $T>0$：

$$
p_i(T)=\frac{\exp(z_i/T)}{\sum_{j}\exp(z_j/T)} ,
$$

$T\to0$ 时趋于 argmax，$T$ 增大时分布更平。top-p 核采样先把候选按概率降序排列，保留累计概率首次达到 $p$ 的最小前缀集合 $V_p$ 并重归一化：

$$
V_p=\min\left\{V:\sum_{i\in V}p_i(T)\ge p\right\},\qquad
p_i^{\mathrm{nuc}}=\frac{p_i(T)}{\sum_{j\in V_p}p_j(T)} .
$$

`max_tokens` 是输出上界而非承诺，命中后返回截断类停止原因（Anthropic 为 `max_tokens`，OpenAI 为 `length`）。停止序列在生成到指定字符串时提前终止，可能截断 JSON 或工具调用。`tool_choice` 决定是否允许或要求工具调用：Anthropic 常见 `auto`、`any`、`tool`、`none`，OpenAI 为 `auto`、`none`、`required` 或指定函数；约束越强模型越可能调用工具，但不会替代服务端的参数校验与权限检查。

### 上下文预算与工具循环增长

一次请求的 token 预算满足

$$
N_{\mathrm{ctx}}=N_S+N_{\mathrm{tools}}+\sum_{i=1}^{k}N_{m_i}
+\sum_{b\in\mathcal{B}_{\mathrm{mm}}}N_{\mathrm{img}}(b)+N_{\mathrm{out}}
\le N_{\max}.
$$

服务端模板还会加角色分隔符与工具调用框架，实际计入略高，应以 tokenizer 或计数接口为准。工具循环会放大输入：设初始输入 $N_0$，每轮助手工具调用与工具结果合计增加 $\Delta$，则第 $t$ 轮输入 $N_{\mathrm{in}}^{(t)}=N_0+(t-1)\Delta$，执行 $k$ 轮的累计输入为

$$
\sum_{t=1}^{k}N_{\mathrm{in}}^{(t)}=kN_0+\frac{k(k-1)}{2}\Delta .
$$

累计含 $k^2$ 项；长循环应限制轮次、压缩工具结果，并利用稳定前缀缓存（见 [Token 计费、批处理与缓存](unit:app.product.api.cost)）。

### 多模态内容块与 token 折算

以 2025 文档口径为例，Anthropic 对图像 token 的估算约为

$$
N_{\mathrm{img}}^{\mathrm{A}}\approx\frac{W\times H}{750},
$$

超大图会先缩放。OpenAI 高细节（high detail）先把图像缩放至长边不超过 2048、短边缩至 768，再按 512×512 分块：

$$
N_{\mathrm{img}}^{\mathrm{O,high}}=85+170\cdot
\left\lceil\frac{W'}{512}\right\rceil
\left\lceil\frac{H'}{512}\right\rceil,
$$

低细节（low detail）固定为 85 个 token。以上为 2025 文档快照；实际缩放、单图大小、媒体类型与 PDF 处理规则随模型和端点变化，使用前查当前文档。两种口径不可混用；同图在不同缩放与分块下结果不同。多模态证据的定位与 OCR 校验见 [多模态输入的提示与约束](unit:app.prompt.basics.multimodal)。

### 工具循环、校验与请求记录

```text
输入: 系统指令 S, 用户请求 U, 工具集 T, 最大轮数 K_max, 窗口 N_max
输出: 最终文本或结构化失败原因
1 history ← [system(S), user(U)]
2 for t = 1..K_max:
3     if CountTokens(history, T) + N_out > N_max: return "context_budget_exceeded"
4     req ← BuildCanonicalRequest(model, history, tools=T, params)
5     raw ← ProviderAdapter.Send(req)          # 发送前分配 request_id
6     resp ← NormalizeResponse(raw)            # 统一 stop_reason、usage、blocks
7     LogUsage(resp.request_id, resp.model_version, resp.usage,
8              resp.stop_reason, latency, retry_count)
9     if resp.stop_reason == "tool_use":
10        # 先校验整轮全部调用；任一非法则整轮不执行，避免留下不完整配对
11        if any(call.name ∉ T or not ValidateJSON(call.args, T[call.name].schema)
12               for call in resp.tool_calls):
13            return "invalid_tool_call"
14        history.append(assistant_tool_call(resp.tool_calls))   # 一条 assistant 消息含全部调用
15        results ← []
16        for call in resp.tool_calls:
17            result ← ExecuteTool(call, idempotency_key=call.id)
18            results.append(tool_result(call.id, result))
19        history.append(tool_results_message(results))          # Anthropic: 单条 user 消息内多个 tool_result
20        continue                                               # OpenAI: 逐条 role=tool（Adapter 决定分组）
17    if resp.stop_reason in {"max_tokens", "length"}:
18        return truncated(resp.text)            # 不当完整 JSON 解析
19    return resp.text
20 return "max_tool_rounds_exceeded"
```

每轮一次远程调用，序列化与校验为 $O(|T|+|H|)$，共 $O(K)$ 轮。`request_id`、实际返回模型 `model'`、`usage` 与停止原因必须进入可检索日志，才能支撑计费核对、版本回归与复现；原始敏感提示不应默认写入公共日志（见 [隐私、数据最小化与合规](unit:app.product.safety.privacy)）。

## 手算示例

以下为教学设定与 2025 文档口径的换算，不代表当前模型的价格或性能；公式、缩放与单价须以最新文档与 tokenizer 复核。

### 算例一：温度分布与多模态预算

取候选 logits $[2,1,0]$，按 $p_i(T)=\exp(z_i/T)/\sum_j\exp(z_j/T)$ 计算：

| 温度 $T$ | 分母 | 候选 1 | 候选 2 | 候选 3 |
| ---: | ---: | ---: | ---: | ---: |
| 1.0 | 11.107 | 0.665 | 0.245 | 0.090 |
| 0.5 | 62.987 | 0.867 | 0.117 | 0.016 |
| 2.0 | 5.367 | 0.506 | 0.307 | 0.186 |

$T=0.5$ 时指数为 $e^4=54.598$、$e^2=7.389$、$e^0=1$，和 62.987，首类概率 $54.598/62.987\approx0.867$。降温让首类概率从 0.665 升到 0.867，但不等于“答案正确”；$T=0$ 在多数实现上等价贪心，仍受批处理、浮点归约与模型版本影响。

设系统 1,200、3 个工具合计 420、8 轮历史合计 1,440、用户文字 120 token，一张 1024×768 图像，预留输出 1,024。Anthropic 口径：图像 $1024\times768/750=1{,}048.6\approx1{,}049$；OpenAI high：分块 $\lceil1024/512\rceil\times\lceil768/512\rceil=4$，token 为 $85+4\times170=765$。

| 组成部分 | Anthropic 口径 | OpenAI high 口径 |
| --- | ---: | ---: |
| 系统+工具+历史+用户 | 3,180 | 3,180 |
| 图像 | 1,049 | 765 |
| 输入合计 | 4,229 | 3,945 |
| 加输出 1,024 后预算 | 5,253 | 4,969 |

Anthropic 口径下图像占输入 $1{,}049/4{,}229\approx24.8\%$；窗口 8,000 时尚余 $8{,}000-5{,}253=2{,}747$ token。若改用 OpenAI low detail（85 token），总输入为 $3{,}945-765+85=3{,}265$，省 680 token，但细节减少，须按任务抽样比较。

### 算例二：工具循环累计输入

沿用 Anthropic 口径 $N_0=4{,}229$。设每轮助手工具调用 60、工具结果 400 token，$\Delta=460$。$k=3$ 轮时

$$
\sum_{t=1}^{3}N_{\mathrm{in}}^{(t)}=3\times4{,}229+\frac{3\times2}{2}\times460
=12{,}687+1{,}380=14{,}067 .
$$

各轮输入为 4,229、4,689、5,149。若工具结果压到 150 token（$\Delta=210$），累计为 $12{,}687+630=13{,}317$，少 750 token；轮数增至 5、$\Delta=460$ 时累计 $5\times4{,}229+10\times460=25{,}745$，约为单轮的 6.1 倍。计费还需计入每轮输出与缓存写读（见 [Token 计费、批处理与缓存](unit:app.product.api.cost)）。

## 对比与权衡

### 两家协议的最小差异对照（2025 文档快照）

| 关注点 | Anthropic Messages | OpenAI 接口 | 适配动作 |
| --- | --- | --- | --- |
| 系统指令 | 顶层 `system` 字段 | 消息列表的 `system` 角色 | 统一为稳定前缀，记录放置方式 |
| 工具声明 | `name`、`description`、`input_schema` | `type: "function"` 与 `function.parameters`（Responses 用对应字段） | 规范化为内部 JSON Schema，限制关键字 |
| 助手调用 | `tool_use` 块，含 `id`、`name`、`input` 对象 | `tool_calls` 数组，`function.arguments` 为字符串 | 解析字符串、校验对象、保留原 ID |
| 工具结果 | `user` 消息中的 `tool_result` 块，带 `tool_use_id` | `role: "tool"` 消息，带 `tool_call_id` | 校验配对与顺序，缺失即拒绝 |
| 停止原因 | `end_turn`、`max_tokens`、`stop_sequence`、`tool_use` | `stop`、`length`、`tool_calls`、`content_filter` | 归一化枚举，截断与工具调用分开 |
| 用量字段 | 输入、输出与缓存创建/读取分列 | `prompt_tokens`、`completion_tokens` 与缓存明细 | 分词类落库，不只取总 token |

### 参数与风险的比较

参数取舍：`temperature` 改变分布尖锐度，误以为零即确定或与 top-p 同调；`top_p` 截断长尾，通常只调一个；`max_tokens` 过小会截断 JSON、过大占窗口；`stop` 序列应只用结构边界标记；`tool_choice` 强制调用前须准备 Schema、白名单、超时与幂等；多模态细节档位决定 token 与细节，默认高细节会让长文档 token 暴涨。选择建议：先固定规范化请求、严格校验、截断处理与分类型日志，再讨论模型；多模态先低细节跑通链路再抽样升档；工具宁可少给、给清 Schema、限制轮次。

## 误区、反例与失效条件

1. **误区：字段一一对应，网关只需转发。** 把 Anthropic 的 `tool_result` 当普通用户文本发送，或把 `function.arguments` 字符串直接当对象写入，服务端要么 400，要么模型重复调用工具。系统指令、工具声明、图像块与停止原因都有结构差异，适配层必须规范化并校验配对。
2. **误区：温度设为零即可复现。** 服务端批处理、注意力实现、浮点归约顺序、模型别名更新与安全过滤都会带来差异，长输出尤甚。可复现依赖固定模型版本、参数、模板与记录 `request_id`；这只保证同分布，不能承诺逐字相同。
3. **误区：工具 JSON Schema 写全就能保证参数正确。** Schema 是采样约束与校验依据；模型仍可能输出不存在的枚举、缺失必填字段，或被工具返回中的指令注入诱导。执行前必须校验，写操作还要权限检查与幂等键，见 [限流、重试与错误处理](unit:app.product.api.resilience) 与 [提示注入与不可信输入](topic:app.prompt.injection)。
4. **误区：图像 token 只由字符数决定或各家一样。** 同一张 1024×768 图约为 1,049 与 765 token（高细节），低细节只有 85；缩放、单图大小与媒体类型限制还会影响可用性。按文本字符数外推会严重低估窗口占用。
5. **误区：`max_tokens` 截断是错误，应自动重试同一请求。** 截断是合法停止原因，重试同一提示通常再次截断并重复计费；应检测停止原因，缩短输入、提高上限、续写或返回 `truncated`，不能把半截 JSON 当完整对象。
6. **误区：系统提示与角色标签能当安全边界；用量只记输入和输出总数。** 角色只是模型条件；检索文档、工具结果与图片文字都可能携带指令，权限与密钥必须由外部策略控制。用量方面，缓存创建/读取、工具轮次与返回模型都会改变账单，日志至少分列请求 ID、返回模型、停止原因与分类型 token。

## 前沿与开放问题

- **官方协议形态稳定化。** Anthropic Tool use 与 Vision 文档、OpenAI Function calling 与 Images/Vision 文档（官方文档，2025；OpenAI 文档来源记录注明抓取 403，未做 curl 核验）都把工具调用、图像内容块、停止原因与用量作为一等字段，但字段名、限制与 token 口径仍因供应商与版本而异，不能把 2025 快照当永久标准。
- **前缀复用进入协议。** [Prompt Cache](source:prompt-cache-2023)（同行评议，MLSys 2024；arXiv 2023）提出显式 prompt module 与注意力状态复用；商业 API 把可缓存前缀做成 `cache_control` 等协议字段（[Anthropic Prompt caching](source:anthropic-prompt-caching)，官方文档，2025）。协议层需记录缓存断点与稳定前缀边界；计费与审计展开见 [Token 计费、批处理与缓存](unit:app.product.api.cost)。
- **多模态与缓存审计。** [Auditing Prompt Caching in Language Model APIs](source:auditing-prompt-caching-2025)（同行评议，ICML 2025）用统计审计检测到跨用户缓存共享与计时侧信道，提示网关记录缓存分区与租户边界；本单元只提示风险，详细结论在计费单元与 [缓存、语义缓存与复用](unit:app.product.architecture.cache)。
- **开放问题。** 跨供应商消息/工具 Schema 如何表达不对称能力；工具结果压缩截断归协议层还是编排层；同一语义图像的 token 与准确率如何校准；PDF/OCR、页码与引用如何统一；模型别名漂移如何以返回版本触发回归；日志脱敏与审计留存如何兼顾。

## 自测与面试追问

以下为自测与追问，不是企业真题；回答应写出假设、公式与边界。

**1. 概念：为什么要校验 `tool_use_id`？工具结果放在哪个角色？**
要点：调用与结果通过 ID 一一配对，让模型知道哪个结果对应哪次调用；Anthropic 放在下一条 user 消息的 `tool_result` 块并带 `tool_use_id`，OpenAI Chat Completions 用 `role: "tool"` 与 `tool_call_id`。缺失或重复 ID 会造成 400 或错误关联，写操作尤其不能执行。

**2. 计算：logits 为 $[2,1,0]$，温度从 1 降到 0.5，首类概率如何变？**
要点：$p_1(1)=7.389/11.107\approx0.665$；$p_1(0.5)=54.598/62.987\approx0.867$。降温使分布更尖锐，但不保证事实正确或跨请求复现。

**3. 计算：一张 1024×768 图、系统 1,200、工具 420、历史 1,440、用户 120、预留输出 1,024，按 Anthropic 口径总预算多少？**
要点：图像约 $1024\times768/750=1{,}048.6\approx1{,}049$；输入 $1{,}200+420+1{,}440+120+1{,}049=4{,}229$，加输出 1,024 得 5,253；窗口 8,000 余 2,747。OpenAI high 图像为 765，总预算 4,969，口径不能混用。

**4. 设计：要为两家供应商做请求适配层，至少规范化哪些字段、记录哪些日志？**
要点：规范化消息与角色、系统指令位置、内容块（文本、图像、工具调用与结果）、工具 Schema、采样与停止参数、停止原因枚举、用量与返回模型版本；日志记录 `request_id`、租户、功能、请求与返回模型、提示版本、分类型 token、停止原因、延迟、重试与缓存边界，脱敏后才可检索。

## 参考资料

- [Tool use with Claude](source:anthropic-tool-use)：官方文档（2025）；工具定义、`tool_use`/`tool_result`、ID 配对与停止原因。
- [Function calling guide](source:openai-function-calling)：官方文档（2025）；工具声明、调用参数与结果回传（来源记录注明 403，未做 curl 核验）。
- [Vision: Image and PDF Inputs with Claude](source:anthropic-vision-docs)：官方文档（2025）；图像/PDF 内容块、分辨率、缩放与 token 估算。
- [Images and Vision Guide](source:openai-vision-docs)：官方文档（2025）；图像内容 part、`detail` 档位与高/低细节 token 口径。
- [Prompt Cache: Modular Attention Reuse for Low-Latency Inference](source:prompt-cache-2023)：同行评议（MLSys 2024；arXiv 2023）；前缀复用与首 token 延迟。

## 覆盖检查与边界

本单元覆盖全部要点：① 系统、用户、助手消息构成历史，工具结果以 `tool_use_id`/`tool_call_id` 与调用绑定；② 温度、top-p、`max_tokens`、停止序列与 `tool_choice` 的作用、公式与截断后果；③ 系统字段、工具 Schema、内容块与停止原因的供应商差异及适配层；④ 记录请求 ID、返回模型版本与分类型用量；⑤ 多模态块、工具与系统提示的预算、算例与适配。另含伪代码、两家对照、6 条误区与 4 道自测。

边界：prefill/decode、KV 与调度归 [服务指标、调度与容量](topic:sys.inf.serving) 与 [KV Cache 与自回归解码](topic:sys.inf.kv)；tokenizer 归 [Token 化](branch:core.token)；Agent 工具协议、沙箱与权限归 [工具协议与互操作](topic:agt.harness.protocols)。流式重组与半截 JSON 归 [流式输出与增量协议](unit:app.product.api.streaming)；错误分类、退避与幂等归 [限流、重试与错误处理](unit:app.product.api.resilience)；缓存计费与用量归因归 [Token 计费、批处理与缓存](unit:app.product.api.cost)；产品路由、语义缓存与回退归 [应用架构与路由](topic:app.product.architecture)。本单元只定义请求/响应协议与参数语义。

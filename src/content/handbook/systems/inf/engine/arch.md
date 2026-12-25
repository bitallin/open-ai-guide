---
uid: sys.inf.engine.arch
kind: unit
title: 引擎分层与请求生命周期
description: "从 OpenAI 兼容 API 与 SSE 流式输出出发，逐层拆解 tokenizer、调度器、KV 管理器、模型执行器、采样器与后处理，并手算各段延迟与容量指标。"
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

一个聊天请求在引擎内要经过多个组件：HTTP 服务解析请求，tokenizer 套用聊天模板得到 token 序列，调度器决定这一步和哪些请求一起组批，KV 管理器分配缓存块，模型执行器调用注意力与矩阵内核，采样器选出下一个 token，反分词器处理多字节字符与停止条件，最后通过 SSE 推回客户端。任何环节阻塞，都会以不同方式出现在 TTFT（time to first token，首 token 延迟）或 TPOT（time per output token，每输出 token 延迟）上。

真实矛盾在于**职责边界决定优化上限**：调度器若把 prefill 与 decode 分开排队，长提示会阻塞短请求；反分词若在关键路径上，每步多等一次 CPU；KV 管理器若按最大长度预留，碎片让并发上不去；引擎若只暴露吞吐而不暴露队列、缓存命中与抢占，容量规划只能靠猜。本单元回答：引擎如何分层、请求经历哪些状态、组件通过什么接口交接、哪些指标必须被观测。

学完本单元，你应能：

1. 画出 OpenAI 兼容 API 到流式 SSE 的引擎分层，说明每层的输入、输出与状态归属。
2. 追踪请求从准入、排队、chunked prefill、decode 到停止与 KV 释放的生命周期。
3. 写出温度、top-k、top-p、重复惩罚与结构化约束对 logits 的处理顺序及边界。
4. 手算 TTFT/TPOT 组成、前缀缓存收益与并发容量，判断瓶颈在排队、prefill 还是 decode。
5. 列出队列、吞吐、缓存命中、抢占与尾延迟指标，并说明其用于告警与容量规划的方式。

## 先修与直觉

先读 [KV Cache 与自回归解码](topic:sys.inf.kv) 理解 prefill/decode 与 KV 读取；再读 [连续批处理与内存管理](topic:sys.inf.batching) 理解迭代级换入换出。注意力结构回看 [注意力机制](topic:core.arch.attention)，算力口径回看 [GPU 架构与性能模型](topic:sys.hw.gpu)。本单元只讲机制装配，不重推 KV 公式与批处理算法。

直觉图像是“餐厅前台与后厨”。API 前端是前台：接单、套用菜单模板、先上开胃小食（SSE 首包）；tokenizer 把菜单翻译成厨房工单；调度器是传菜调度员，每一步决定哪些工单进锅（batch）、哪些先切配（chunked prefill）、哪些因灶台不够退回等待（preempt）；KV 管理器是冰箱，按固定格子（block）存半成品，多个订单可共享同一份汤底（prefix cache）；模型执行器是灶台；采样器负责调味装盘；反分词与 SSE 是送餐。

直觉有三个边界。第一，LLM 流式上菜：首 token 在 prefill 后即可送出，decode 与传输并发。第二，调度员不是 FIFO：它按 token 预算混排短请求、缓存命中高的请求与 decode 请求，“排队”是 waiting/running/preempted 等状态集合。第三，灶台火力由批形状决定：batch 从 1 增到 32 提高总吞吐，但每步时间也上升，单请求 TPOT 可能变差。

## 定义、符号与假设

**定义（引擎）**：负责模型加载、请求生命周期管理、批调度、KV 缓存管理、模型执行、采样与流式输出的服务运行时。本文以 vLLM V1 分层为主要参照，并对照 SGLang 与 TensorRT-LLM；不同版本的进程划分与命名可能不同，职责集合相近。

**定义（请求生命周期）**：请求经历 `arrived`、`tokenized`、`waiting`、`running_prefill`、`running_decode`、`finished` 与 `released`；被抢占的请求从 `running` 回到 `waiting`，恢复时可能重算或换入 KV。

**定义（调度步）**：引擎主循环的一次迭代：调度器按 token 预算、KV 块余量、优先级与缓存命中选出批次，执行器做一次前向，采样器产生下一个 token。一个调度步可同时包含 prefill 分块与 decode token。

| 符号 | 含义 | 算例约定 |
| --- | --- | --- |
| $N_p, N_o$ | 提示 token 数、输出 token 数 | $N_p=2000$，$N_o=300$ |
| $B$ | 一个调度步中的有效序列/查询数 | 随步变化 |
| $P$ | 模型参数量 | $8\times10^9$（8B 类模型） |
| $F_{\mathrm{peak}}$ | GPU 有效算力 | 400 TFLOPS（BF16 稠密，按约 40% MFU 折算） |
| $T_{\mathrm{step}}$ | decode 单步墙钟时间 | 含调度、前向、采样与图重放 |
| $h$ | 前缀缓存按 token 计的命中率 | $h=N_{\mathrm{hit}}/N_p$ |
| $C$ | 引擎可并发的有效序列槽位 | 由 KV 容量与调度配置决定 |
| $\lambda$ | 请求到达率 | req/s |

**假设与口径**：手算默认单 GPU、BF16 权重、8B 级模型（约 16 GB）、模型与 KV 放得进显存；$F_{\mathrm{peak}}$ 用有效算力而非标称峰值。prefill 用 $2P$ FLOPs/token 的稠密近似，忽略注意力随长度增长的项；数值是说明数量级的自洽算例，不是具体版本基准。

## 机制推导：分层组件与请求状态流转

### 从 OpenAI 兼容 API 到可调度任务

前端通常暴露 `/v1/completions`、`/v1/chat/completions` 等端点。兼容 OpenAI 协议的价值是**迁移成本低**：已有 SDK 只需改 `base_url` 与模型名，流式解析器、重试逻辑与工具调用封装可以复用。但兼容只是传输与字段层面：tokenizer 与 chat template 版本、默认采样参数、停止串边界与工具调用语法都可能不同，同一请求在不同引擎上的文本与 logprobs 不能直接按位比较。

请求进入后，前端先做准入：鉴权、模型名校验、`max_tokens` 与超长提示检查、租户配额与限流。随后 tokenizer 套用 chat template 得到 token ids；**tokenizer 结果必须与训练时一致**，否则即使 API 字段相同，生成质量也会漂移。多字节字符（中文、emoji）在 token 边界可能被切断，流式输出时反分词器要保留未完成字节直到凑成合法 UTF-8。

流式输出使用 Server-Sent Events（SSE）：响应头 `text/event-stream`，事件形如 `data: {...}\n\n`，最后以 `data: [DONE]` 结束。SSE 把“首 token 何时可见”与“总生成时长”解耦：prefill 完成并采样出首 token 后即可发出首包，之后每个 decode 步追加一个 delta。它降低用户感知的等待与客户端早停能力，不减少总计算量；若反分词、停止串匹配或 JSON 解析在发送前同步执行，反而会拉长每步间隔。

### 调度器、KV 管理器与模型执行器的协作

调度器是决策层。它维护 `waiting`、`running` 与已完成请求的集合，每个调度步输出批次描述：哪些请求做 prefill（切出多少 token）、哪些做 decode、每个请求要访问的逻辑 KV 块与 token 位置。依据含 token 预算、KV 块余量、等待时间/优先级与缓存命中。典型策略按 token 预算组批：decode 每序列 1 个 token，长提示切块与 decode 混批，避免独占整步。预算与抢占细节归 [连续批处理与内存管理](topic:sys.inf.batching)。

KV 管理器是存储层。它把显存切成固定大小的块（page/block，常见页大小为 16 个 token 或按后端对齐），为每个请求维护块表（逻辑块号到物理块号的映射）与引用计数。prefill 按需分配块；decode 每追加一个 token，可能为最后一个未满块续写或分配新块；请求完成或取消时释放块。共享前缀时块表指向同一物理块并用引用计数，改写时写时复制。KV 管理器向调度器报告可用块数，调度器据此决定准入与抢占。分页、共享与回收原理在 [KV Cache 与自回归解码](topic:sys.inf.kv)，本单元关注它与调度器的接口。

模型执行器是计算层。它把批次元数据转成张量：`input_ids`、`positions`、`seq_lens`、`block_tables`、`slot_mapping`（新 token 写入 KV 的物理槽位）与采样参数。随后按层执行嵌入、注意力、MLP 与归一化；注意力后端按模型与硬件选择（详见 [执行后端与内核优化](unit:sys.inf.engine.runtime)）。执行器只对采样位置投影 logits，并处理并行切分（TP/PP）、LoRA 映射与图捕获的静态输入缓冲。对调度器而言它是黑箱：输入批次描述，输出 logits/采样结果与更新后的 KV 状态。

vLLM V1 中 EngineCore 进程负责调度器与 KV 管理器，worker 进程执行模型，二者通过共享内存/消息传递交换批次元数据；反分词与输出处理移出关键路径，避免 CPU 工作阻塞调度（[Inside vLLM](source:vllm-anatomy-blog)，2025 工程博客；[vLLM V1 博客](source:vllm-v1-blog)，2025 技术博客）。

```text
输入: waiting 队列 W, running 集合 R, KV 管理器 M, 本步 token 预算 K
每个调度步:
1  从 W 取候选请求，查前缀缓存可复用的块，分配或命中 KV 块
2  组装批次: prefill 请求按 K 切块，decode 请求各取 1 个 token
3  若 KV 块不足: 选择牺牲请求，释放其块(重算或换出)，移回 W
4  调用模型执行器: input_ids, positions, seq_lens, block_tables, slot_mapping
5  各层前向与注意力内核 → logits; 采样器应用温度/top-k/top-p/约束
6  追加 token 并更新 KV 块与状态; 检查 stop/max_tokens/取消
7  完成请求释放块，反分词后经 SSE 推送; 更新队列/吞吐/缓存指标
```

### 采样与结构化约束

模型输出 logits $z\in\mathbb{R}^{V}$，采样器把它变成下一个 token。常用处理链为温度缩放、top-k、top-p、重复惩罚，再按概率采样或取贪心：

$$
p_i=\frac{\exp(z_i/T)}{\sum_{j=1}^{V}\exp(z_j/T)}.
$$

$T\to 0$ 趋近 $\arg\max$，$T=1$ 保留原始分布，$T>1$ 使分布更平坦。top-k 只保留最大的 $k$ 个 logits 并重新归一化；top-p 按概率降序累加，取最小集合 $S$ 使 $\sum_{i\in S}p_i\ge p$，把集合外概率置零并重新归一化。重复惩罚对已出现 token 调整 logit：若 $z_i>0$ 则除以 $\alpha$，否则乘以 $\alpha$（$\alpha>1$ 抑制重复）。算子顺序不同会得到不同候选集，引擎必须写清顺序。

结构化约束解码把外部语法变成每步合法 token 集合：对 JSON Schema、正则或 CFG，先编译成有限状态机或语法状态，再按当前状态生成词表大小的掩码（或位掩码），把非法 token 的 logit 置为 $-\infty$；只有合法 token 推进状态。收益是减少无效生成与后处理重试，代价是每步掩码计算、语法编译与状态更新开销，以及复杂语法对批大小的限制。与前端程序、RadixAttention 的结合见 [SGLang 与结构化程序执行](unit:sys.inf.engine.sglang)。

### 停止、后处理与资源回收

停止条件有四类：生成 EOS 或停止 token、命中用户停止串、达到 `max_tokens` 或上下文上限、客户端断开或显式取消。停止 token 可在采样时判断；停止串需要反分词后匹配，并处理“被 token 边界切开”的情况；取消信号需要能中断排队请求并释放已分配的 KV 块。请求结束后，引擎反分词、组装 `finish_reason` 与 token 用量、释放 KV 块并更新指标。工具调用与推理内容还需解析参数、切分推理段与最终回答。

后处理放错位置的代价可直接算出：每 token 反分词与停止串匹配若耗时 0.5 ms，输出 300 token 就多 150 ms 串行开销；V1 把它移出 EngineCore、异步化，正是为了不让 CPU 工作阻塞 GPU 调度步。

## 手算示例：请求生命周期延迟占比与缓存收益

**场景设定**：单 GPU、8B 级模型（16 GB BF16 权重）、有效算力 400 TFLOPS；请求 $N_p=2000$、$N_o=300$；同批平均 8 个活跃请求；前端解析与网络 4 ms，tokenize 1.5 ms，排队等待 60 ms；prefill 按 $2PN_p$ 估算；decode 单步 9 ms（含调度与采样，已由批量摊薄权重读取）；每 token 反分词与停止串匹配 0.2 ms，先按同步执行计入步时间。

**1. prefill 计算时间。**

$$
F_{\mathrm{prefill}}\approx 2PN_p=2\times8\times10^{9}\times2000=3.2\times10^{13}\ \text{FLOP}.
$$

按 400 TFLOPS 有效算力，$T_{\mathrm{prefill}}\approx3.2\times10^{13}/(4\times10^{14})=80$ ms。未计注意力 $O(N_p^2)$ 与内核启动；该长度下权重矩阵乘仍主导。

**2. TTFT 组成。**

$$
T_{\mathrm{TTFT}}=T_{\mathrm{net}}+T_{\mathrm{tok}}+T_{\mathrm{queue}}+T_{\mathrm{prefill}}+T_{\mathrm{sample}}
=4+1.5+60+80+2=147.5\ \text{ms}.
$$

排队占 40.7%，prefill 占 54.2%，其余约 5.1%；TTFT 高常源于排队与准入而非算力。

**3. decode 与总时长。** 首 token 后还剩 $N_o-1=299$ 步，每步 9 ms，另加 0.2 ms 反分词：

$$
T_{\mathrm{decode}}=299\times(9+0.2)=2750.8\ \text{ms},\qquad
T_{\mathrm{total}}\approx147.5+2750.8\approx2898\ \text{ms}.
$$

生命周期占比：网络与解析 0.14%、tokenize 0.05%、排队 2.07%、prefill 2.76%、采样 0.07%、decode 与后处理 94.9%。**端到端延迟主要由 decode 主导，TTFT 主要由排队与 prefill 主导**；两者优化手段不同，不能用“平均吞吐提高”同时解决。

**4. 前缀缓存收益。** 设 2,000 token 提示中有 1,600 token 命中缓存，只需对剩余 400 token 做 prefill，时间降为 $80\times400/2000=16$ ms：

$$
T_{\mathrm{TTFT}}'=4+1.5+60+16+2=83.5\ \text{ms},
$$

TTFT 下降 64 ms（43.4%）；按 token 命中率 $h=80\%$，但 TTFT 未降 80%，因为排队、tokenize、采样与未命中尾部不缩小；端到端只降约 2.2%，decode 更长时收益更小。

**5. 容量与排队。** 设平均请求总时长 $W=2.9$ s（含排队），到达率 $\lambda=4$ req/s。由 Little 定律：

$$
L=\lambda W=4\times2.9=11.6.
$$

若并发槽位 $C=16$，占用率 $\rho=L/C\approx0.73$；粗略模型下最大吞吐 $\lambda_{\max}=C/W\approx16/2.9\approx5.5$ req/s。当 $\lambda$ 接近 5 req/s，利用率先逼近上限，排队会因到达突发、长输出与抢占急剧上升；容量规划还要看 p95/p99 的 $W$、输出长度分布与队列指标。

## 对比、变体与权衡

**表 1：典型引擎组件与失效模式**

| 组件 | 输入 → 输出 | 关键状态 | 典型失效 |
| --- | --- | --- | --- |
| API 前端 | HTTP 请求 → 请求对象与 SSE 连接 | 租户、配额、取消信号 | 同步鉴权/日志阻塞；兼容字段语义不一致 |
| Tokenizer | 消息/文本 → token ids 与位置 | 词表、chat template、多模态处理器 | 模板版本不一致；超长截断；多字节切分 |
| 调度器 | 请求集合与预算 → 本步批次描述 | waiting/running、token 预算、抢占 | 队头阻塞；预算过大导致 TPOT 抖动；饥饿 |
| KV 管理器 | 块申请/释放 → 块表与可用块数 | 块表、引用计数、前缀哈希 | 碎片、过早驱逐、共享块写冲突 |
| 模型执行器 | 批次张量与元数据 → logits | 权重、静态图缓冲、并行切分 | 形状不匹配触发重捕获；内核回退 |
| 采样与约束 | logits → 下一 token | 随机数、语法状态、重复计数 | 算子顺序不一致；掩码漏算导致非法输出 |

**表 2：采样与约束算子的作用与代价**

| 算子 | 规则 | 作用 | 注意 |
| --- | --- | --- | --- |
| 温度 $T$ | $p_i\propto\exp(z_i/T)$ | 调节分布尖锐度 | $T=0$ 需特判为贪心；与 top-k/top-p 顺序有关 |
| top-k | 保留最大 $k$ 个 logit 后归一化 | 截掉长尾、限制候选 | $k$ 太大近似无效；小 $k$ 降低多样性 |
| top-p | 取累计概率 $\ge p$ 的最小集合 | 随分布自适应截断 | 与排序/浮点误差相关；极小 $p$ 可能只剩 1 个 |
| 重复惩罚 | 正 logit 除以 $\alpha$，负 logit 乘 $\alpha$ | 抑制复读 | 对提示中必要重复也惩罚；$\alpha$ 过大损质量 |
| 结构化约束 | 非法 token 置为 $-\infty$ | 保证语法/格式合法 | 每步掩码与语法状态有开销；过约束降低多样性 |

设计上，V1 式分层以统一 token 预算、块级前缀缓存、piecewise CUDA Graph 与异步输出降低 CPU 阻塞；SGLang 类分层让调度与 GPU 执行重叠。短提示长输出看调度器与 decode 后端，长共享前缀看前缀复用，高并发 Agent 程序看并行分支、约束解码与程序级调度；没有一种分层对所有负载都最优。

## 常见误区、反例与失效条件

1. **误区：OpenAI 兼容 API 等于行为一致。** 兼容只覆盖字段与传输格式。词表、chat template、特殊 token、默认采样参数、停止串切分、工具调用语法与 logprobs 归一化方式都可能不同。反例：同一段中文提示在两个引擎上 token 数不同，导致 `max_tokens` 截断位置不同；或某引擎 `temperature=0` 并非严格贪心。A/B 比较必须固定 tokenizer 版本、模板、采样参数与停止条件。

2. **误区：流式 SSE 能降低总生成时间。** SSE 只把首 token 提前暴露，并把总时间拆成多个增量；decode 步数与 GPU 工作量不变。若反分词、停止串匹配或 JSON 校验同步放在发送前，反而让 TPOT 变大。反例：输出 300 token、单步 9 ms，把 0.5 ms 反分词放到关键路径后每步多 5.6%，总时长增加约 150 ms。

3. **误区：吞吐翻倍意味着每个请求更快。** 增大并发让权重读取与 GEMM 更饱满，吞吐（tokens/s）上升；但每步处理的 token/序列更多，$T_{\mathrm{step}}$ 也上升，单请求 TPOT 可能变差。用 $B/T_{\mathrm{step}}$ 衡量吞吐、用 $T_{\mathrm{step}}$ 衡量逐 token 延迟，二者目标不同；SLO 通常同时约束 TTFT、TPOT 与 goodput。

**失效条件补充**：到达突增或输出长度重尾时，Little 定律的平均值会低估排队与 p99；KV 块不足时调度器抢占 running 请求，正在 decode 的请求可能被反复抢占与重算，表现为 ITL（inter-token latency）尖峰；停止串跨 token 或输出含不完整 UTF-8 字节时，增量处理不缓冲会出现乱码或漏停；请求取消但 KV 引用计数未释放，会出现“显存泄漏式”的容量下降。

## 2024 年后的前沿与开放问题

2024 年以后，引擎分层本身成为研究对象。vLLM V1（[V1 博客](source:vllm-v1-blog)，2025 技术博客，工程报告性质）重构核心：统一调度器按 token 预算混排 prefill 与 decode，前缀缓存做到零额外开销的块级命中，piecewise CUDA Graph 覆盖 prefill 的静态部分，反分词与输出处理移出关键路径。SGLang v0.4（[v0.4 博客](source:sglang-v04-blog)，2024 技术博客）提出 zero-overhead batch scheduler，把 CPU 调度与 GPU 执行重叠，并用缓存感知负载均衡把请求送到更可能命中前缀的副本。SGLang 论文（[SGLang](source:sglang)，NeurIPS 2024 同行评议）把程序级执行引入引擎：前端表达分支、并行与循环，后端按程序调度。

另一方向是程序/会话级调度。Autellix（[Autellix](source:autellix-2025)，2025 预印本）把 Agent 工作流建模为通用程序，研究跨调用调度的收益；这需要引擎暴露会话、前缀与依赖。工程侧，[Inside vLLM](source:vllm-anatomy-blog) 与 [vLLM Metrics](source:vllm-metrics-doc)（2025 一手文档）把队列、运行数、KV 使用率、缓存命中、TTFT/TPOT/ITL 与抢占做成可观测面；Dynamo（[Dynamo 文档](source:dynamo-docs)，2025 一手文档）把多个引擎实例组织成可路由、可分离部署的服务。

开放问题：① 统一调度器如何在长提示、长输出、投机解码与多模态请求混合时平衡 TPOT 与吞吐；② 多租户前缀缓存的隔离、安全与公平如何兼得；③ 图捕获、动态形状与连续批组成如何稳定共存；④ 指标口径与引擎、路由、编排三层的容量责任如何划分。这些争议与配置强相关，尚无跨负载的普适答案。

## 自测与面试追问

以下 5 题按概念、计算、缓存、容量与诊断递进，用于自测，并非企业真题。

**1. 概念：列出引擎从 API 到 SSE 的主要分层，哪层决定 batch 组成、哪层追踪 KV 块？** 分层为 API 前端与流式输出、tokenizer、调度器、KV 管理器、模型执行器、采样与约束、反分词与后处理。调度器决定本步批次，KV 管理器追踪块表、引用计数与可用块；执行器执行批次并返回 logits/采样结果。

**2. 计算：提示 1,500 token、输出 200 token；tokenize 1 ms、排队 40 ms、prefill 60 ms（含首 token 采样）、每 decode 步 12 ms、每 token 反分词 0.5 ms。求 TTFT 与总时长。** TTFT $=1+40+60=101$ ms（首 token 采样已含在 prefill 内）。首 token 后有 199 步 decode、200 次反分词：

$$
T_{\mathrm{total}}=101+199\times12+200\times0.5=101+2388+100=2589\ \text{ms}.
$$

平均 TPOT（含后处理）$\approx(2589-101)/199\approx12.5$ ms。

**4. 计算与设计：平均服务时间 3 s，到达率 4 req/s，并发槽位 16。平均并发数、占用率与粗略最大吞吐是多少？何时会失效？** $L=\lambda W=12$，$\rho=12/16=0.75$，$\lambda_{\max}\approx16/3\approx5.33$ req/s。当到达率接近 5.33 或输出长度方差大时，排队会非线性上升；抢占、长尾输出与请求突发都会让实际吞吐低于该估算。

**5. 诊断：线上 TTFT 高但 TPOT 正常，应该看哪些路径？若 TPOT 高而 TTFT 正常呢？** TTFT 高：看队列等待（`num_requests_waiting`）、提示长度与分块、前缀缓存命中与驱逐、tokenizer/网络、是否被长提示阻塞。TPOT 高：看 decode 批大小与 KV 长度、执行后端是否落在 eager 或触发重捕获、反分词是否在关键路径、是否频繁抢占、GPU 是否被其他任务干扰。

## 参考资料

- [Inside vLLM: Anatomy of a High-Throughput LLM Inference System](source:vllm-anatomy-blog)：2025 工程博客，vLLM 团队；引擎组件、调度、KV 管理与指标长文。
- [vLLM documentation](source:vllm-docs)：2025 官方文档（一手）；API、引擎参数、前缀缓存与指标配置。
- [vLLM V1: A Major Upgrade to vLLM's Core Architecture](source:vllm-v1-blog)：2025 技术博客；统一调度、零开销前缀缓存、piecewise CUDA Graph 与输出处理异步化。
- [Metrics - vLLM](source:vllm-metrics-doc)：2025 官方文档（一手）；TTFT、TPOT、ITL、队列与缓存指标的命名与口径示例。

## 覆盖检查与边界

本单元覆盖简报四个要点：OpenAI 兼容 API 与 SSE 流式的迁移价值与语义差异；调度器决定 batch 组成、执行器调用模型与内核、KV 管理器追踪块；温度、top-k、top-p、重复惩罚与结构化约束；队列、吞吐、缓存指标与容量用法。手算覆盖延迟占比、前缀缓存收益与并发容量。

边界：连续批处理与 chunked prefill 调度归 [连续批处理与内存管理](topic:sys.inf.batching)；KV 分页与前缀缓存原理归 [KV Cache 与自回归解码](topic:sys.inf.kv)；执行后端与注意力内核机制归 [执行后端与内核优化](unit:sys.inf.engine.runtime) 与 [注意力内核、图捕获与编译](unit:sys.inf.engine.kernels)；SGLang 程序执行归 [SGLang 与结构化程序执行](unit:sys.inf.engine.sglang)；LoRA、插件化硬件与路由编排归 [模块化与硬件适配](unit:sys.inf.engine.ecosystem)；量化算法与误差归 [量化与压缩](topic:sys.inf.quant)；SLO、排队论与容量模型归 [服务指标、调度与容量](topic:sys.inf.serving)；PD 分离归 [分布式推理与分离部署](topic:sys.inf.distributed)。

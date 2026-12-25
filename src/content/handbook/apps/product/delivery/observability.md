---
uid: app.product.delivery.observability
kind: unit
title: "可观测性、追踪与事故响应"
description: "用 OpenTelemetry GenAI 语义约定记录 span、模型、token 用量、工具与检索来源，设计脱敏与采样、延迟/成本/质量仪表盘、漂移回放、告警回滚与无责复盘。"
order: 5
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

线上用户投诉“答案越来越慢、偶尔答非所问”，值班同学打开监控：大盘 p95 正常、错误率 0.1%，于是回复“系统正常”。真实情况是：请求经过检索、两次 LLM 调用与一次工具调用，TTFT 没变，但工具偶发重试把尾延迟拉到 4 秒；某租户检索命中率从 80% 掉到 40%，答案开始“编”；同时日志完整保存了含手机号和订单号的提示与响应，被复制到事故群。团队既没有能追到单次请求的 trace，也没有可在质量漂移时回放的历史轨迹，更说不清模型、提示、索引哪个版本出的问题。

**LLM 应用的可观测性不是“多打日志”，而是用统一语义把每次调用拆成可关联的 trace/span 与指标：谁、在什么版本下、经过哪些步骤、花了多少延迟与 token、结果质量如何。** OTel GenAI 语义约定给出跨供应商字段方向，Langfuse 等工具把 trace、prompt、数据集与评估串联，SRE 的错误预算与无责复盘提供告警与事故流程，NIST SP 800-61r3 把事件响应纳入持续风险管理。本单元把这些拼成从埋点到复盘的闭环。

学完本单元，你应能：

1. 设计 trace/span 结构，按 GenAI 语义约定记录模型、操作、token 用量、工具与检索来源，区分元数据、摘要与内容捕获。
2. 计算采样留存成本、错误捕获率与脱敏残余风险，选择头部/尾部采样与内容捕获策略。
3. 定义 TTFT、TPOT、p95/p99、错误率、检索命中、成本与任务成功率的仪表盘口径，并按功能/租户归因。
4. 把反馈、低评分与失败轨迹回流为回归用例，用在线评测与影子回放监控质量漂移。
5. 设计告警、降级、回滚、审计日志与无责复盘，识别“全量记录=可观测”“采样=丢证据”“复盘=追责”等误区。

## 先修与直觉

先修是 [运营、成本与持续改进](unit:app.product.delivery.ops)（SLO、成本、反馈与漂移）、[原型、实验与上线节奏](unit:app.product.delivery.iteration)（版本与回滚）、[交互设计与期望管理](unit:app.product.delivery.ux)（反馈信号）与 [流式输出与增量协议](unit:app.product.api.streaming)（TTFT/TPOT 口径）。检索评估见 [检索与 RAG 评估](topic:app.rag.eval)。

直觉上，可观测性是**飞机的黑匣子与航迹图**：trace 是航迹（一次请求从入口到回答的每一步），span 是每段飞行（检索、模型、工具、后处理），metrics 是机队仪表（延迟分位、错误、成本、成功率），logs 是细节事件，审计日志是护栏记录。黑匣子不是“把所有对话都录下来”——既贵又侵犯隐私；它记录足够飞行参数，异常时保留完整轨迹（尾部采样），并把敏感字段脱敏。边界：本单元只做应用层 trace/指标/日志/告警/事故流程；Agent 运行时 span、沙箱与审计留存归 [追踪、审计与成本](topic:agt.infra.observability)；评测指标与统计检验归 [应用评估与质量门禁](topic:app.product.eval) 与 [统计显著性与不确定性](topic:ev.eval.stats)；护栏、隐私合规与权限归 [应用安全、隐私与合规](topic:app.product.safety)；API 协议与计费归 [模型 API、流式与成本](topic:app.product.api)；RAG 算法与评估归 [信息检索与 RAG](branch:app.rag)。

## 定义、假设与符号

**trace / span**：trace 表示端到端请求；span 是有起止时间的操作，带 `trace_id`、`span_id`、`parent_id`、服务/操作名与属性，父子关系把检索、LLM、工具、后处理串成树。**GenAI 语义字段**按 [Semantic Conventions for Generative AI Systems (GenAI)](source:otel-genai)（开放标准，2025）方向记录请求/响应模型、操作类型、token 用量、工具调用与检索来源；内容捕获应显式开启并脱敏，而非默认全量。

**采样**：头部采样在入口按 $p$ 决定是否记录，简单但漏稀有错误；尾部采样等请求结束后保留全部错误、慢请求、高成本或负反馈轨迹，正常按 $p$ 抽样。**脱敏**按字段白名单、遮蔽、哈希或删除，设保留期、访问控制与租户隔离。**回放**对分层抽样历史轨迹用当前版本重跑/重评（shadow replay）。**无责复盘**以时间线、影响面、根因、缓解与改进项为输入，聚焦系统改进而非追责。

**假设与口径**：延迟、采样与成本数字是**教学假设**；Otel 语义约定部分仍在演进，字段名与稳定性以采用版本为准；成本按教学单价 3/15 美元每百万 token。来源：[Semantic Conventions for Generative AI Systems (GenAI)](source:otel-genai) 是开放标准（2025）；[Langfuse Documentation](source:langfuse-docs) 与 [Create strong empirical evaluations](source:anthropic-develop-tests) 是官方文档（2025）；[Site Reliability Engineering](source:sre-book) 是教材（2016）；[Incident Response Recommendations and Considerations for Cybersecurity Risk Management (SP 800-61r3)](source:nist-sp-800-61r3) 是官方报告（2025）；文档会更新，以使用版本为准。

## 采集、采样与事故机制

### Trace 模型与指标基数

```text
trace (request_id, tenant, feature, model_version, prompt_hash, index_version)
├─ span: gateway.router (route, auth, quota)
├─ span: retrieval.search (query, top_k, index_version, hits, latency)
├─ span: retrieval.rerank (candidates, scores)
├─ span: llm.chat (model, input_tokens, output_tokens, ttft, cache_hit)
├─ span: tool.call (tool_name, args_hash, status, duration, retry_count)
├─ span: llm.chat (followup, model, input_tokens, output_tokens)
└─ span: postprocess.guard / ui.stream (stream_end, stop_reason)
```

每个 span 带少量低基数维度（功能、租户、模型、路由、状态）与可关联 ID；**高基数维度（用户 ID、会话、请求 ID）放 span 属性/日志里检索，不做指标标签。** 指标序列数按维度笛卡尔积增长：

$$
K_{\mathrm{series}}=\prod_{i=1}^{d}K_i .
$$

20 租户 × 5 功能 × 3 模型 × 4 状态 = 1,200 条，可承受；加入 100,000 用户 ID 变成 $1.2\times10^8$ 条，监控后端会爆。做法：指标只留低基数维度，靠 trace/日志与 exemplar 下钻到请求；按租户归因用受控标签或专用预聚合成本表。

### 采样、留存与错误发现

设 $N=200{,}000$ 请求/月、$K_s=8$ span/请求、$D=12$ KB/全内容 trace，则全量约 $1.6\times10^6$ span/月、存储 $200{,}000\times12\ \mathrm{KB}=2.4$ GB/月（未计索引与副本）。正常请求按 $p=10\%$ 头部采样、错误比例 $e=2\%$ 且错误全留（尾部策略）时

$$
R_{\mathrm{keep}}=p(1-e)+e=0.1\times0.98+0.02=0.118,
$$

存储降到约 283 MB/月，且错误轨迹覆盖率 100%；可把尾部延迟（>3 s）、负反馈轨迹也设为必留。纯头部采样只有约 10% 错误可见：按 $e=2\%\times200{,}000=4{,}000$ 个错误/月，会变成约 400 个可见，仍会漏掉大量上下文与长尾模式。

**发现稀有错误需要足够样本。** 错误率 $q$、要以 $1-\alpha$ 把握至少看到一个，需要

$$
n\ge\frac{\ln(1-\alpha)}{\ln(1-q)}\approx\frac{-\ln(1-\alpha)}{q}.
$$

$q=0.5\%$、置信度 $c=0.95$ 时 $n\ge\ln(0.05)/\ln(0.995)\approx598$ 条保留样本；若采样 10%，需约 5,980 条总请求才能期望看到这么多，采样只让发现更慢、置信区间更大。尾部采样在同样存储下把错误全留，能用更少体积更快看到稀有故障；代价是需缓冲等 trace 结束，跨服务一致性更复杂。

### 延迟分位、成本归因与检索/工具

对一次流式请求

$$
T_{\mathrm{e2e}}\approx\mathrm{TTFT}+(m-1)\mathrm{TPOT},\qquad
\mathrm{TPOT}=\frac{T_{\mathrm{e2e}}-\mathrm{TTFT}}{m-1}.
$$

例：200 条 trace 中 180 条 800 ms、15 条 1,500 ms、5 条 4,000 ms：均值 $(180\times800+15\times1500+5\times4000)/200=932.5$ ms，p95=1,500 ms（第 190 条），p99=4,000 ms（第 198 条）；均值不到 1 秒，p99 是均值的 4.3 倍。分位必须固定口径（客户端/服务端、是否含排队、流式是否等结束）并按功能/租户拆分。

从 span 的 token 用量直接聚合成本：一次任务 3 次 LLM 调用输入/输出为 $(1{,}200,300)$、$(2{,}000,500)$、$(800,200)$，按教学单价 3/15 美元每百万 token：输入 $4{,}000\times3/10^6=0.012$ 美元、输出 $1{,}000\times15/10^6=0.015$ 美元，合计 $0.027$ 美元/任务；200,000 任务/月约 5,400 美元。把 `feature`、`tenant`、`model`、`cache_hit` 放 span 属性，能追到哪个租户、哪个步骤、哪次工具重试推高成本；明细在 trace 下钻，指标只做低基数聚合。

检索质量进 trace：`retrieval.search` 记录命中文档 ID、分数、top-k、索引版本；`llm.chat` 记录引用文档 ID，从而区分“没检索到”“检索到没引用”“引用但模型没用”。工具调用记录 `tool_name`、参数哈希、状态、耗时与 `retry_count`；工具失败与重试是常见尾延迟和成本放大器。完整工具参数或检索原文不默认写入 span，按脱敏策略处理。

### 脱敏、内容捕获与残余风险

内容捕获分三级：**元数据**（模型、token、延迟、状态、文档/工具 ID、哈希）、**摘要**（脱敏后的意图/字段、引用 ID、评分）、**全文**（提示与响应原文，需明确授权与加密）。设捕获比例 $p_c$、敏感信息比例 $\epsilon$、脱敏召回率 $r_{\mathrm{red}}$，残余敏感记录期望

$$
N_{\mathrm{PII}}\approx N\,p_c\,\epsilon\,(1-r_{\mathrm{red}}).
$$

$N=200{,}000$、$p_c=10\%$、$\epsilon=1\%$、$r_{\mathrm{red}}=98\%$ 时仍有 $200{,}000\times0.1\times0.01\times0.02=4$ 条/月。只靠正则脱敏不够，需字段白名单、按需开启全文、加密、租户隔离、短保留期（如 7–30 天）与访问审计；手机号、证件、银行卡、地址等强敏感字段优先在入口前哈希/令牌化。合规边界与删除传播见 [隐私、数据最小化与合规](unit:app.product.safety.privacy)。

### 告警、回滚与事故时间线

告警绑定 SLO/错误预算与症状（用户可感知的错误率、延迟、任务成功率），原因指标进仪表盘/工单。事故消耗预算

$$
B_{\mathrm{used}}=f\cdot q\cdot N\quad(\text{请求数})\quad\text{或}\quad Q\cdot t\cdot q\quad(\text{分钟}),
$$

口径须与 [运营、成本与持续改进](unit:app.product.delivery.ops) 一致。例：月 1.5M 请求、SLO 99.9% 预算 1,500 条；1% 流量、20% 错误持续 24 小时失败约 $1.5\mathrm{M}\times0.01\times0.20/30=100$ 条/天，占预算 6.7%；全量 20% 错误 3.6 小时即耗尽，必须自动回滚。回滚要同时回退模型、提示、索引与记忆格式并保留现场（见 [原型、实验与上线节奏](unit:app.product.delivery.iteration)）。

事故时间线 $T_{\mathrm{MTTR}}=T_{\mathrm{detect}}+T_{\mathrm{triage}}+T_{\mathrm{mit}}$。每月 6 次事故、平均发现 10 分钟 + 分诊 15 分钟 + 缓解 30 分钟 = 55 分钟/次，共 330 分钟，是 99.9% 月预算 43.2 分钟的 7.6 倍；靠自动回滚与提前告警压到 2+5=7 分钟，共 42 分钟≈预算。降级策略（小模型、关闭工具/检索、返回缓存或稍后再试）需预设条件与用户提示，执行见 [回退、降级与成本护栏](unit:app.product.architecture.fallback)。

### 反馈回流、影子回放与流程

负反馈、低评分、转人工、重复提问与超时 trace 作为疑似失败轨迹进入队列；与 [运营、成本与持续改进](unit:app.product.delivery.ops) 一样去重、去标识、分层抽样、人工/裁判复核后转为回归用例。在线评测/影子回放从历史 trace 分层抽 $n$ 条，对新旧提示/模型/索引重跑并比较成功率或失败类型；样本量按待检测差异与不一致率计算（见 [统计显著性与不确定性](topic:ev.eval.stats)），结果与版本标签一起存。回放需固定或模拟工具结果/检索快照以保证可复现，含 PII 的 trace 不能直接送外部裁判服务。

```text
输入: 请求/响应、span 起止、tenant/feature/version、反馈事件
输出: trace/metrics/logs/audit 记录与告警
1  根 span 注入 trace_id、tenant、feature、model、prompt_hash、index_version
2  子 span 记录 retrieval/llm/tool 起止、token 用量、文档/工具 ID、状态
3  内容按策略：默认元数据+摘要；全文需授权与脱敏（白名单/遮蔽/哈希）
4  尾部采样：错误、慢、高成本、负反馈全留；正常按 p 保留
5  聚合低基数指标（p95/p99、TTFT、错误率、成本、任务成功率）
6  告警基于 SLO 燃烧/症状；触发降级与自动回滚；记录审计事件
7  事故结束：保存时间线、版本、回滚与影响面；进入无责复盘
8  低评分/失败轨迹回流回归集；定期影子回放与漂移评审
```

## 手算示例：一次 4 秒尾延迟的追踪与复盘

某 RAG 问答月 200,000 请求。大盘 p95 800 ms、p99 1,500 ms，但某租户 200 条 trace 中 5 条为 4,000 ms：均值 932.5 ms、p99 4,000 ms。打开慢 trace：`retrieval.search` 300 ms、`llm.chat` 首 token 600 ms、`tool.call` 2,800 ms（重试 2 次）、输出 300 token；工具调用占端到端 70%，符合“TTFT 正常但尾延迟高”。修正：工具超时 800 ms、退避与熔断、重试计入成本告警；该租户 p99 降到 1,900 ms。该 trace 成本 $0.012+0.015=0.027$ 美元，200,000 任务约 5,400 美元/月；若每次重试再调一次 LLM，2 次重试新增约 0.03 美元/任务，故 `tool_name`、`status`、`retry_count` 必须进 span 与成本聚合。采样方面，正常 10% + 错误 2% 全留时 $R_{\mathrm{keep}}=0.118$、约 283 MB/月、错误覆盖 100%；错误率 0.5% 时 95% 置信度看到一次需约 598 条错误样本，纯 10% 头部采样需约 5,980 条总请求。脱敏后残余约 4 条/月；事故 6×55=330 分钟/月是 43.2 分钟预算的 7.6 倍，压到 6×7=42 分钟回到预算内。

## 对比与权衡：采集层级与采样策略

| 内容捕获层级 | 记录内容 | 排障能力 | 隐私/存储风险 | 适用场景 |
| --- | --- | --- | --- | --- |
| 元数据 | 模型、token、延迟、状态、文档/工具 ID、哈希 | 定位慢/贵/错在哪一步 | 低（仍需控 ID） | 默认全量采集 |
| 结构化摘要 | 意图/字段、引用 ID、评分、裁决 | 质量与失败类型分析 | 中（可能含敏感） | 评估与运营聚合 |
| 全文（授权） | 提示、响应、检索片段、工具参数 | 深度复现与回放 | 高（PII、越权、留存） | 短期排障/批准回放 |
| 审计事件 | 配置/发布/权限/回滚变更 | 追责与合规证据 | 低—中（防篡改） | 独立审计库、长期保留 |

采样策略的取舍是：不采样保留 100% 但存储与隐私风险高；头部采样只保留 $p$、稀有错误被漏；尾部采样保留 $p(1-e)+e$ 且错误/慢/负反馈全留，是生产默认推荐（代价是缓冲延迟与跨服务一致性）；只留错误适合事故急救但无法估基线分布。

## 误区、反例与失效条件

1. **可观测性=把提示和响应全量写日志。** 全文带来 PII 暴露（示例残余 4 条/月仍有风险）、存储与访问面；默认应是元数据+摘要、字段白名单、尾部采样与授权全文，设保留期与访问审计。
2. **采样会丢掉错误证据。** 头部采样确实漏稀有错误，但尾部采样可全留错误/慢/负反馈而把正常降到 10%（保留 11.8%、错误覆盖 100%）；错误在于只用 10% 头部又期望看到全部故障。
3. **指标标签越多越好；p95 正常就代表体验正常。** 高基数标签会把 1,200 条序列变成 1.2 亿条，应把高基数留 span/日志并用 exemplar 下钻；200 条里 5 条 4 秒让 p99=4,000 ms、均值 932.5 ms，应同时看 TTFT、TPOT、p95/p99、分层与任务成功率。
4. **告警越多越安全；复盘是为了追责；可观测性只等于日志。** 告警按症状与错误预算分页，原因指标进仪表盘/工单；追责会让信息被隐藏、时间线与根因失真，无责复盘聚焦系统与流程；日志、指标、trace 各司其职，缺父子 span 与版本属性无法归因。

## 前沿与开放问题

- **GenAI 语义约定在标准化但仍在演进。** [Semantic Conventions for Generative AI Systems (GenAI)](source:otel-genai)（开放标准，2025，OpenTelemetry）定义模型、token、工具/检索等 span 与指标语义；内容捕获需显式开启并处理敏感信息。采用应固定版本、验证字段覆盖。
- **工具生态连接 trace 与评估。** [Langfuse Documentation](source:langfuse-docs)（官方文档，2025）提供追踪、提示管理、数据集与评估；[Create strong empirical evaluations](source:anthropic-develop-tests)（官方文档，2025）给出任务化评测与自动评分；它们降低“反馈→用例→回放”成本，但需配合抽样与隐私控制。
- **事故响应纳入持续风险管理。** [Incident Response Recommendations and Considerations for Cybersecurity Risk Management (SP 800-61r3)](source:nist-sp-800-61r3)（技术报告/官方报告，2025，NIST）把事件响应的准备、检测、响应、恢复与改进纳入持续风险管理；它非 LLM 专用，需结合 [Site Reliability Engineering](source:sre-book)（教材，2016）的 SLI/SLO 与无责复盘落到模型、提示与索引变更。
- **开放问题**：语义约定在多供应商、多模态内容上的统一；长时 Agent 轨迹的采样与存储成本；脱敏召回与调试价值的平衡；从 trace 自动归因失败步骤；延迟回传的业务结果如何驱动漂移告警；审计日志防篡改与隐私删除的冲突；自动回滚与人工决策的边界。

## 自测与面试追问

以下 5 题按概念、计算、诊断到设计递进，用于自测，不是企业真题。

**1. 概念：trace、span、metrics、logs、审计日志各回答什么问题？**
要点：trace 串起一次请求全链路，span 是单个操作及起止、token、状态；metrics 是聚合趋势（p95/p99、错误、成本、成功率）；logs 是细节事件/错误；审计日志独立、防篡改地记录配置、发布、权限与回滚变更。缺一项都有排障或合规缺口。

**2. 计算：月 200,000 请求、8 span/请求、单 trace 12 KB，全量存储多少？正常 10% + 错误 2% 全留时保留比例与存储？错误率 0.5% 时 95% 把握看到一次需多少错误样本？**
要点：span 1.6M/月、存储 2.4 GB/月；$R_{\mathrm{keep}}=0.1\times0.98+0.02=0.118$，约 283 MB/月、错误覆盖 100%；$n\approx-\ln(0.05)/0.005\approx598$ 条错误轨迹。

**3. 计算：200 条 trace 中 180 条 800 ms、15 条 1,500 ms、5 条 4,000 ms，均值、p95、p99？**
要点：均值 $(180\times800+15\times1500+5\times4000)/200=932.5$ ms；p95=1,500 ms（第 190 条），p99=4,000 ms（第 198 条）；p99 是均值 4.3 倍，均值掩盖尾部。

**4. 诊断：p95 正常但投诉变慢、工具重试导致 p99 升高。如何用 trace 定位并防再发？**
要点：按功能/租户下钻，打开慢 trace 看 span 时间占比（工具 2.8 秒占 70%）、重试次数与子调用成本；给工具设超时、退避/熔断、重试上限，把重试计入成本告警与 p99 看板；尾部采样保留慢轨迹并修正工具指标。

**5. 设计：某租户检索命中率从 80% 掉到 40%，如何确认是模型、提示还是索引问题？复盘要做什么？**
要点：先核对版本属性（模型、prompt_hash、index_version、工具），再按租户/语言/查询类型看 `retrieval.search` 的 top-k 命中、引用 ID 与 `llm.chat` 引用；用固定回放集对旧/新索引或提示做影子回放，排除流量构成变化；确认后回滚/修复，保存时间线与审计日志，做无责复盘并补回归用例与告警阈值。

## 参考资料

- [Semantic Conventions for Generative AI Systems (GenAI)](source:otel-genai)：开放标准（2025，OpenTelemetry）；模型、token、工具与检索的 trace/指标语义。
- [Langfuse Documentation](source:langfuse-docs)：官方文档（2025，Langfuse）；追踪、提示管理、数据集与评估。
- [Create strong empirical evaluations](source:anthropic-develop-tests)：官方文档（2025，Anthropic）；任务化评测、自动评分与迭代。
- [Site Reliability Engineering](source:sre-book)：教材（2016，Beyer et al./Google）；SLI/SLO、错误预算、无责复盘与发布工程。
- [Incident Response Recommendations and Considerations for Cybersecurity Risk Management (SP 800-61r3)](source:nist-sp-800-61r3)：技术报告/官方报告（2025，NIST）；事件响应与持续风险管理。

## 覆盖检查与边界

本单元覆盖简报全部要点：① 按 OTel GenAI 语义约定记录 span、模型、token 用量、工具调用与检索来源，并设计内容捕获分级、脱敏与头部/尾部采样；② 仪表盘覆盖 p95/p99、TTFT、错误率、token 成本、检索命中与任务成功率，按功能与租户归因，并给出基数控制方法；③ 把反馈、低评分与失败轨迹回流为回归用例，用在线评测与影子回放监控质量漂移；④ 建立告警、降级、回滚、事故时间线与无责复盘流程，变更前后保留提示、模型与索引版本及审计日志。

边界：本单元负责应用层 trace/指标/日志、采样与脱敏、仪表盘口径、告警降级回滚执行、审计与事故复盘。SLO 经济、单位成本与运营节奏归 [运营、成本与持续改进](unit:app.product.delivery.ops)；版本、影子与放量归 [原型、实验与上线节奏](unit:app.product.delivery.iteration)；交互期望与纠正信号归 [交互设计与期望管理](unit:app.product.delivery.ux)；安全护栏、隐私合规与删除传播归 [应用安全、隐私与合规](topic:app.product.safety)；评测指标与统计检验归 [应用评估与质量门禁](topic:app.product.eval) 与 [统计显著性与不确定性](topic:ev.eval.stats)；流式协议与 TTFT 口径归 [流式输出与增量协议](unit:app.product.api.streaming)；Agent 运行时 span、沙箱、上下文压缩与审计留存归 [追踪、审计与成本](topic:agt.infra.observability)；检索算法与 RAG 评估归 [信息检索与 RAG](branch:app.rag)。

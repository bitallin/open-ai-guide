# app.product 调研笔记（LLM 应用架构与产品工程）

## 调研方法与日期

- 调研日期：2026-12-25。
- 读取范围：`apps.json` 的 `app.product` 分支（6 个主题、24 个知识单元）；`sources.json` 中相关来源与全量候选；`storylines.json` 的 `story.app.product`；`paths.json` 中 `llm-app`、`agent-app`、`inference`、`ai-infra`、`rag-search` 等路径；`docs/design/11-theory-content-standard.md`。
- 检索工具：`python3 scripts/arxiv.py search/ids` 做论文检索与编号核验；`curl`/WebFetch 直接访问 Anthropic、OpenAI、OpenTelemetry、Langfuse、Google SRE、PAIR、Microsoft HAX、NIST 等官方页面。本机 Google/Bing 搜索结果不稳定，论文证据以 arXiv API 为准，产品与标准证据以官方文档/标准页面为准。
- 证据标记：**已核对** = arXiv API/官方页面返回一致；**检索命中** = 仅搜索结果出现；**待核验** = 二手线索。

---

## 现有覆盖评估

### 总体判断

`app.product` 按「API 与成本 → 架构与路由 → 记忆 → 评估 → 安全合规 → 交付与体验」组织，已覆盖 LLM 应用工程的核心骨架：消息/流式/重试/缓存计费、分层架构与路由缓存降级、短期/长期/情节记忆、评测集/裁判/门禁/在线实验、政策/护栏/隐私/治理、需求/UX/迭代/运营。来源多为 2024–2025 官方文档与论文，结构合理、边界清楚。

主要缺口与问题：

1. **可观测性没有独立知识单元**：`delivery.ops` 的 keypoints 提到仪表盘、成本与反馈，但缺少 trace/span 建模、GenAI 语义约定、提示/响应脱敏与采样、SLO/告警、质量漂移、事故响应与复盘的系统讲解；`agt.infra.observability` 面向 Agent 运行时，`ev.eval.*` 面向评测理论，应用层仍缺一块。
2. **24 个单元中有 3 个缺少 2024+ 来源（实际是 `memory.episodic`、`safety.guardrails`、`safety.privacy` 三个单元仅有 2023 及更早来源）**，另有若干单元虽满足年份门禁但未绑定关键 2024–2025 文献（如 LLM-as-a-Judge Survey、Prometheus 2、self-preference、WildGuard、HarmBench、error bars、Inspect、OTel GenAI、模型路由综述、CacheProbe）。
3. **评测部分需补统计与裁判偏差**：`eval.judges` 目前只有 MT-Bench 与 Anthropic 文档；2024–2026 的裁判偏差研究（自我偏好、位置/冗长、心理测量、软件工程裁判）、开源裁判模型（Prometheus 2）与误差条/统计显著性（`ev.eval.stats` 拥有理论，应用侧需引用）未出现。
4. **缓存/提示缓存的安全与隐私风险不足**：`architecture.cache` 应补提示缓存期间计时侧信道与网关缓存隔离审计（2025–2026），与「语义缓存误命中」并列。
5. **路由的 2024–2026 方法演进**：`architecture.routing` 已有 RouteLLM/RouterBench，但缺 2026 综述（动态路由与级联）以及误判/漂移/成本护栏的系统化。
6. **记忆部分的 2024–2025 前沿缺失**：Mem0、LongMemEval 已绑定，但 A-MEM（2025）、Memory Survey（2024）、Agent Workflow Memory（2024）未进入 `longterm` / `episodic`；短期记忆与 Agent 上下文管理（`agt.harness.context`）边界需写清。
7. **安全与合规**：`guardrails` 仅 Llama Guard/NeMo Guardrails（2023）；2024–2025 的 WildGuard、HarmBench、护栏构建论文、OWASP 2025 更新、RAG 成员推断（2025）与 NIST SP 800-61r3（2025）未绑定；过度代理/工具权限归 `agt.harness.permissions` 与 `ev.safe.agent`，应用层只讲治理与上线控制。
8. **UX/交付**：只有 Apple HIG（2025）与 Anthropic 文章；可补 People + AI Guidebook、Microsoft HAX 等经典人机交互指南，并把「期望管理、不确定性与可纠正性」写成可操作清单。

### 各主题覆盖度

| 主题 | 覆盖度 | 已有强项 | 主要缺口 / 问题 |
|---|---|---|---|
| `app.product.api` | 高 | 协议、流式、限流重试、缓存/批处理计费 | 提示缓存审计/隔离侧信道未提；多模态输入与工具返回的协议差异可补；幂等细节可加强 |
| `app.product.architecture` | 中高 | 分层架构、RouteLLM/RouterBench、语义缓存、降级 | 缺 2026 路由/级联综述、CacheProbe/提示缓存审计；缓存键与权限/版本治理可加强 |
| `app.product.memory` | 中高 | 短期/长期/情节/评估，Mem0/LongMemEval | `episodic` 无 2024+ 来源；缺 A-MEM/AWM/Memory Survey；删除传播与隐私讨论偏少 |
| `app.product.eval` | 中高 | 数据集、LLM 裁判、CI 门禁、在线实验 | `judges` 缺裁判偏差与开源裁判；`gates` 缺误差条与抽样方差；缺 Inspect/promptfoo 之外的统计意识 |
| `app.product.safety` | 中 | 风险政策、护栏、隐私、治理 | `guardrails`、`privacy` 缺 2024+ 来源；缺 WildGuard/HarmBench/护栏综述、RAG 隐私攻击、NIST 事件响应；过度代理边界需标注 |
| `app.product.delivery` | 中高 | 需求、UX、迭代、运营 | 缺独立可观测性单元；缺 PAIR/HAX 设计指南；模型/提示版本与回滚运营可加强 |

---

## 缺口与新增/更新建议

### 总览

| 建议 | 优先级 | 类型 | 理由 |
|---|---|---|---|
| 新增单元 `app.product.delivery.observability`（可观测性、追踪与事故响应） | P0 | 新单元 | 生产 LLM 应用需要一个整合 trace、指标、质量漂移与事故响应的知识单元；OTel GenAI 语义约定（2025）已提供标准基础 |
| `app.product.eval` 补裁判偏差、开源裁判与统计门禁 | P0 | 现有主题增补 | LLM-as-judge Survey、Prometheus 2、self-preference、psychometric、SE-Judge、error bars |
| `app.product.memory` 补 2024–2025 记忆前沿 | P0 | 现有主题增补 | A-MEM、Memory Survey、AWM、LongMemEval；区分应用记忆与 Agent 上下文 |
| `app.product.safety` 补护栏/隐私/治理 2024–2025 证据 | P0 | 现有主题增补 | WildGuard、HarmBench、Guardrails 综述、MIA-RAG、NIST SP 800-61r3、OWASP 2025 |
| `app.product.architecture` 补路由与缓存安全 | P1 | 现有主题增补 | 模型路由综述 2026、CacheProbe、提示缓存审计 |
| `app.product.api` 补缓存隐私与协议细节 | P1 | 现有主题增补 | Prompt Cache 论文、Anthropic 计费文档、审计研究 |
| `app.product.delivery` 补 PAIR/HAX 与运营 | P1 | 现有主题增补 | 经典 UX 与人机交互指南；可观测性、SLO 与版本回滚 |
| 更新 `app.product` 主线与 frontier | P1 | 六维 | 把模型路由、评测校准、隐私攻击、合规与可观测性纳入演进 |

### 新增单元：`app.product.delivery.observability`（可观测性、追踪与事故响应）

- 建议标题：可观测性、追踪与事故响应
- 建议 summary：上线后的 LLM 应用需要以 trace、指标与日志刻画每次调用、检索与工具的质量、延迟和成本；可观测性把离线评测与线上反馈连接起来，并为模型/提示/索引变更的事故响应提供证据链。
- 建议 keypoints：
  1. 按 OpenTelemetry GenAI 语义约定记录 span、模型、token 用量、工具调用与检索来源，敏感内容需脱敏与采样；
  2. 仪表盘覆盖 p95/p99 延迟、TTFT、错误率、token 成本、检索命中与任务成功率，并按功能/租户归因；
  3. 把用户反馈、低评分与失败轨迹回流为回归用例，用在线评测与影子回放监控质量漂移；
  4. 建立告警、降级、回滚与无责复盘流程，变更前后保留 prompt、模型与索引版本及审计日志。
- 建议 sources：`otel-genai`、`langfuse-docs`、`sre-book`、`anthropic-develop-tests`、`nist-sp-800-61r3`。
- 归属边界：Agent 运行时的 span 模型/审计留存/成本归因在 `agt.infra.observability`；评测指标与统计在 `ev.eval`；本单元只讲应用产品层的可观测性与运营闭环。

### 既有单元增补要点（摘要/要点/来源）

- `app.product.api.protocol`：来源补 `openai-vision-docs`、`anthropic-vision-docs`；要点补「多模态内容块、工具定义与系统提示格式因供应商而异，网关需适配并记录用量」。
- `app.product.api.streaming`：来源补 `openai-streaming-docs`、`anthropic-streaming-docs`；要点补「取消、断线与幂等重试需配合服务端状态；半截 JSON/工具参数需缓冲或增量解析」。
- `app.product.api.resilience`：来源补 `anthropic-rate-limits`、`openai-rate-limits`；要点补「超时、重试与幂等键需区分只读与有副作用调用；退避抖动与预算上限防止重试放大拥塞」。
- `app.product.api.cost`：来源补 `prompt-cache-2023`、`auditing-prompt-caching-2025`；要点补「提示缓存命中计费、TTL 与批处理折扣共同决定单位任务成本；缓存还带来计时侧信道与隐私风险（审计研究）」。
- `app.product.architecture.layers`：来源补 `otel-genai`、`langfuse-docs`；要点补「可观测层通过统一 trace/指标贯通网关、编排、检索与模型调用」。
- `app.product.architecture.routing`：来源补 `model-routing-survey-2026`、`route-llm-2024`、`routerbench-2024`；要点补「2024–2026 从偏好学习路由器扩展到多模型通用路由与级联；误判需兜底并记录决策以便回放」。
- `app.product.architecture.cache`：来源补 `auditing-prompt-caching-2025`、`cacheprobe-2026`；要点补「语义缓存存在误命中、陈旧与跨用户风险；提示缓存侧信道与网关隔离审计要求缓存键包含权限/租户/版本」。
- `app.product.architecture.fallback`：来源补 `frugalgpt-2023`、`anthropic-rate-limits`；要点补「降级链需有健康检查、熔断与质量校验，避免故障切换风暴与静默质量下降」。
- `app.product.memory.short`：来源补 `memory-survey-2024`、`anthropic-context`；要点补「短期记忆是上下文预算与状态机问题；分层（工作记忆/会话状态/外部工件）比全量堆叠更可控」。
- `app.product.memory.longterm`：来源补 `a-mem-2025`、`memory-survey-2024`；要点补「长期记忆写入需抽取、冲突消解、来源与置信度；Mem0/A-MEM 探索图化与自组织记忆，但评估与隐私仍不成熟」。
- `app.product.memory.episodic`：来源补 `awm-2024`、`a-mem-2025`；要点补「情节记忆与经验复用（Generative Agents、Reflexion、AWM）支持跨任务迁移，但错误经验会固化，需要隔离、淘汰与验证」。
- `app.product.memory.eval`：来源补 `longmemeval-2024`、`memory-survey-2024`；要点补「记忆评估覆盖抽取、多会话推理、知识更新与时间推理（LongMemEval）；删除与更正需传播到摘要、索引与缓存」。
- `app.product.eval.dataset`：来源补 `errorbars-2024`、`arena-2024`；要点补「分层采样需考虑样本量与统计功效；评测集版本化与污染审计」。
- `app.product.eval.judges`：来源补 `llm-judge-survey-2024`、`prometheus-2-2024`、`self-preference-2024`、`psychometric-judge-2026`、`se-judge-2025`；要点补「LLM 裁判存在位置、冗长、自我偏好与自家输出识别偏差；可用开源裁判模型（Prometheus 2）、多裁判与人工抽检校准」。
- `app.product.eval.gates`：来源补 `errorbars-2024`、`inspect-docs`；要点补「门禁阈值需考虑抽样方差与置信区间，避免把噪声当回归；可用 Inspect/promptfoo 组织评测与回放」。
- `app.product.eval.online`：来源补 `arena-2024`、`anthropic-develop-tests`；要点补「在线实验（金丝雀/A-B）与用户反馈应回流离线集；质量、成本与延迟需联合约束，防指标博弈」。
- `app.product.safety.policy`：来源补 `owasp-llm-top10`、`nist-prompt-injection-taxonomy-2026`；要点补「风险矩阵需覆盖提示注入、过度代理、供应链与隐私；政策要落到入口、工具与输出三个拦截点」。
- `app.product.safety.guardrails`：来源补 `guardrails-2024`、`wildguard-2024`、`harmbench-2024`；要点补「安全分类器与可编程护栏需应对越狱、RAG 上下文脆化与误杀；用 HarmBench 等对抗基准校准」。
- `app.product.safety.privacy`：来源补 `mia-rag-2025`、`eu-ai-act-2024`、`nist-genai-600-1-2024`；要点补「RAG/记忆/日志增加泄露面；成员推断与抽取攻击要求数据最小化、权限隔离、保留期与删除传播」。
- `app.product.safety.governance`：来源补 `nist-sp-800-61r3`、`eu-ai-act-2024`；要点补「供应链（模型/数据/工具）审查与版本锁定、事件响应与审计证据链；高风险场景上线前红队与评估」。
- `app.product.delivery.problem`：来源补 `pair-guidebook`；要点补「问题定义需明确用户能力边界、失败代价与人工接管点，参照 People + AI Guidebook 的能力/置信度框架」。
- `app.product.delivery.ux`：来源补 `pair-guidebook`、`microsoft-hax`；要点补「参照 People + AI Guidebook 与 HAX 人机交互准则，明确能力、置信度与人工接管入口」。
- `app.product.delivery.iteration`：来源补 `pair-guidebook`、`promptfoo-docs`；要点补「先影子模式/小流量验证，再灰度；每次变更保留版本与回滚点」。
- `app.product.delivery.ops`：来源补 `otel-genai`、`sre-book`、`langfuse-docs`；要点补「线上以 SLO 管理延迟/可用性，追踪 token 成本与质量漂移；模型更新需回归与回滚」。
- `app.product.delivery.observability`：新增单元（见上）。

---

## 2024–2026 前沿与争议

1. **模型路由与级联**：RouteLLM（2024）、RouterBench（2024）→ 2026 综述把路由/级联系统化。开放问题：分布漂移下的路由可靠性、误判成本、与提示缓存/批处理的交互、质量-成本帕累托的可复现评测。
2. **LLM-as-a-Judge 的校准**：MT-Bench（2023）→ LLM-as-a-Judge Survey（2024）、Prometheus 2（2024）、self-preference（2024）、psychometric（2026）、SE-Judge（2025）。争议：裁判分数与人类偏好相关性不稳定，受任务、提示、模型家族与位置影响；不能把单一自动分当发布依据。误差条（2024）提醒抽样方差。
3. **提示缓存与缓存安全**：Prompt Cache（2023/MLSys 2024）、Anthropic Prompt Caching（2025）→ 提示缓存审计（2025）与 CacheProbe（2026）揭示跨用户缓存计时侧信道与网关隔离风险。开放问题：缓存键、权限隔离、TTL/失效与成本收益的统一设计。
4. **记忆系统**：MemGPT（2023）→ Mem0（2025）、A-MEM（2025）、LongMemEval（2024）、Memory Survey（2024）。争议：记忆抽取/图化是否优于简单检索；长期记忆评估的污染与裁判偏差；删除权与多端一致性。
5. **护栏与安全**：Llama Guard/NeMo Guardrails（2023）→ Guardrails 综述（2024）、WildGuard/HarmBench（2024）、OWASP LLM Top 10 2025、NIST GenAI Profile 2024、EU AI Act 2024、NIST SP 800-61r3（2025）。争议：分类器/模型护栏对自适应越狱与间接注入的鲁棒性、误杀率与延迟成本、合规解释的不确定性。
6. **可观测性标准化**：OpenTelemetry GenAI 语义约定（2025）与 Langfuse 等工具推动 trace/prompt/评估打通；开放问题：敏感提示与响应的隐私、采样成本、跨供应商语义一致性、质量漂移的统计检测。
7. **人机交互与交付**：Apple HIG（2025）、People + AI Guidebook、Microsoft HAX 强调可纠正、可解释、渐进披露与人工接管；开放问题：生成式 UI 的可信度校准、概率性输出的用户心智模型、隐私与便利权衡。
8. **RAG/记忆隐私攻击**：MIA-RAG（2025）、提示缓存审计（2025/2026）、抽取攻击（2020）表明检索与记忆是新的隐私边界；需要与 `ev.safe.privacy` 联动。

## 来源核验记录

- 已核对（arXiv API）：`llm-judge-survey-2024`（2411.15594）、`prometheus-2-2024`（2405.01535）、`wildguard-2024`（2406.18495）、`guardrails-2024`（2402.01822）、`cacheprobe-2026`（2605.30613）、`auditing-prompt-caching-2025`（2502.07776）、`model-routing-survey-2026`（2603.04445）、`nist-prompt-injection-taxonomy-2026`（2601.22240）；既有来源 `self-preference-2024`、`psychometric-judge-2026`、`se-judge-2025`、`errorbars-2024`、`agent-as-judge`、`a-mem-2025`、`memory-survey-2024`、`awm-2024`、`longmemeval-2024`、`mem0-2025`、`mia-rag-2025`、`harmbench-2024`、`arena-2024`、`inspect-docs`、`prompt-cache-2023`、`otel-genai`、`langgraph-interrupts`、`langgraph-persistence`、`cacheblend-2024`、`cacheprobe-2026` 等已在 sources.json 并核对标题/年份。
- 已访问官方页面（200）：OpenTelemetry GenAI SemConv、Langfuse Docs、Google SRE Book、People + AI Guidebook、Microsoft HAX Toolkit、NIST SP 800-61r3、Anthropic Engineering、OpenAI/Anthropic API 文档（既有）、OWASP/NIST/EU AI Act（既有）。
- 说明：`prompt-cache-2023` 为 MLSys 2024 论文，sources 中 year=2023；它不作为唯一 2024+ 来源，相关单元同时绑定 `anthropic-prompt-caching`/`auditing-prompt-caching-2025`。

## 边界与取舍

- **不新建「Observability」主题**：在 `app.product.delivery` 下新增 1 单元，避免与 `agt.infra.observability`（Agent 运行时）及 `ev.eval.rag`（生产监控指标）重复；跨域引用即可。
- **不新建「MCP/工具协议」主题**：`agt.harness.protocols` 拥有 MCP 架构、安全与 A2A；产品架构仅在分层/集成处交叉引用。
- **不新建「Eval Stats」单元**：`ev.eval.stats` 拥有统计显著性与不确定性；`app.product.eval.gates` 只应用误差条思想。
- **安全边界**：越狱/注入攻击与防御理论在 `app.prompt.injection` 与 `ev.safe.*`；应用安全主题聚焦政策、护栏落地、隐私合规、治理与事故响应。
- **新增 1 个单元后**：`app.product` 为 6 主题 / 25 单元（24 + 1），`delivery` 达到 5 单元上限。

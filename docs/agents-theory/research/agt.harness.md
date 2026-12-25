# agt.harness 调研笔记（Agent Harness）

## 调研方法与日期

- 调研日期：2026-12-25。
- 读取范围：`src/data/knowledge/domains/agents.json` 的 `agt.harness` 分支（12 个主题、56 个知识单元，含 summary/aliases/requires/related/keypoints/sources）；`src/data/knowledge/sources.json` 中绑定到 `agt.harness` 的 66 条来源，并对全量 1,287 条来源检查了 id/URL 重复与未绑定情况；`storylines.json` 的 `story.agt.harness`；`paths.json` 中 `agent-harness`、`agent-app`、`llm-app`、`agent-infra`、`embodied` 路径；`docs/design/11-theory-content-standard.md`；`docs/apps-theory/research/app.prompt.md` 格式样例。
- 检索与核验工具：`python3 scripts/arxiv.py search/ids`（arXiv API）；因四路研究 Agent 并发触发 arXiv API HTTP 429，改用 `curl` 抓取 `https://arxiv.org/abs/<id>` 的 citation meta（标题、作者、首版日期、comments）逐条核验，并用 arXiv HTML 搜索页发现候选；WebSearch 不稳定（出现自述式摘要），WebFetch 对 arxiv.org 域名被网络策略拦截。
- 核验口径：**已核验** = arXiv abs 页标题/作者/日期与 comments 一致；**检索命中** = 仅 arXiv 搜索页出现标题/日期；**待核验** = 仅二手线索，不写入来源 spec。本次未能核验非 arXiv 官方文档（OpenAI Realtime API、Gemini Live、OSWorld-Verified、Terminal-Bench 原站、Agent Skills 独立评测），文中均标「待核验」。
- 证据标记：arXiv 论文除 comments 明确给出会议外，一律按 `arXiv preprint` 记录，不推定接收。

---

## 现有覆盖评估

### 总体判断

现有 `agt.harness` 以「循环 → 工具 → 协议 → 上下文 → 权限 → 恢复 → 验证 → Coding/Computer-Use → 子代理 → 编排模式 → 评估」组织，主干完整、边界清晰（单任务控制层 vs Infra/多 Agent），2025–2026 来源已覆盖长任务 harness、MCP 故障/安全、权限过度授予、TRAIL 轨迹定位、METR 时域等方向。主要问题不在结构，而在证据基线与分支缺口：

1. **6 个单元只引用 2024 年以前来源**：`tools.retrieval`、`tools.learning`、`verification.tests`、`verification.feedback-loop`、`coding.repomap`、`computer.webarena`；另有 14 个单元最高来源年份停在 2024，Coding/Computer-Use 两主题几乎没有 2025–2026 证据。
2. **缺少深度研究 Agent（Deep Research）分支**：开放网络的计划-搜索-浏览-证据-引用-报告循环是 2025–2026 最主流的 harness 形态之一，现有 12 主题无承载；`deepresearcher-2025`、`search-o1-2025` 已存在于 `sources.json` 却未绑定到 `agt.harness`。
3. **缺少实时语音/全双工 Agent 分支**：流式音频、轮次检测、barge-in、语音工具调用与延迟预算属于 harness 控制层，现有主题完全不覆盖，仅有 `moshi-2024` 在 `sources.json` 中未绑定。
4. **Coding Agent 证据停在 SWE-bench/SWE-agent/OpenHands/Agentless（2023–2024）**：缺 SWE-bench Pro、SWE-Lancer、SWE-Gym、SWE-rebench、SWE-RL、Terminal-Bench 与 harness 排行榜审计（2025–2026）。
5. **Computer-Use 证据停在 WebArena/OSWorld/VisualWebArena（2023–2024）**：缺 AndroidWorld、Windows Agent Arena、UI-TARS 等移动端/Windows/原生 GUI 模型工作；OSWorld-Verified 待核验。
6. **已有 2024+ 来源未挂载**：`mcp-security-survey-2025`、`prompt-injection-protocol-2025`、`nist-prompt-injection-taxonomy-2026`、`guardrails-2024`、`nemo-guardrails-2023`、`struq-2024`、`agentic-rl-survey-2025`、`re-tool-2025`、`acon-2025`、`chroma-context-rot`、`ruler-2024`、`nolima-2025`、`manus-context-2025`、`auditing-prompt-caching-2025`、`agents-matter-2024`、`theagentcompany-paper`、`citeguard-2025`、`search-r1-2025`、`r1-searcher-2025` 均已在 `sources.json` 中，可直接绑定。
7. **CodeAct（代码即行动）缺席**：`loop.side-effects` 引用了 2026 预印本 `code-as-harness-2026`，但 `Executable Code Actions`（ICML 2024）既未绑定也未在循环主题中形成单元。

### 各主题覆盖度

| 主题 | 覆盖度 | 已有强项 | 主要缺口 / 问题 |
|---|---|---|---|
| `agt.harness.loop` | 中高 | observe-think-act、状态机、副作用边界、预算终止 | 无代码即行动/CodeAct；无流式与实时循环；`state-machine` 仅 LangGraph 单来源；`side-effects`/`budget-control` 的 2026 来源为预印本但未标注 |
| `agt.harness.tools` | 中高 | schema 设计、调用解析、错误重试、工具检索、工具学习 | `retrieval` 与 `learning` 仅 2023 来源（Gorilla/ToolLLM/Toolformer）；缺工具使用 RL、MCP 大目录检索、权限标注 |
| `agt.harness.protocols` | 高 | MCP 架构/信任、A2A、Skills、function calling | `mcp-trust` 未绑定 MCP 安全综述与协议注入文献；传输描述应写 Streamable HTTP；`function-calling` 停在 2024 |
| `agt.harness.context` | 中高 | 预算、压缩、工件、交接、缓存 | 以 Anthropic 博客为主；缺 Context Rot/RULER/NoLiMa/ACON/Manus；`compaction` 与 `cache` 为单来源，缺缓存隔离风险 |
| `agt.harness.permissions` | 中 | 最小权限、审批、不可信输入、沙箱边界 | 无运行时护栏/输出校验单元；`least-privilege` 仅 ToolPrivBench；`sandbox-boundary` 仅 2023 论文 + SDK 文档；`untrusted` 未挂 AgentDojo 与协议注入 |
| `agt.harness.recovery` | 中高 | 检查点、幂等、重试租约、未决动作、故障注入 | 以 Temporal/LangGraph/Stripe/K8s 文档为主，仅 `mcp-faults-2026` 一篇研究；`idempotency` 仅 Stripe 文档 |
| `agt.harness.verification` | 中 | 测试、终态检查、critic、反馈闭环 | `tests` 仅 2023 SWE-bench；`feedback-loop` 仅 Self-Refine/Reflexion；缺 2024+ verifier/过程奖励证据与 SWE 新基准 |
| `agt.harness.coding` | 中高 | SWE-bench、SWE-agent ACI、repository map、补丁测试、平台 | 证据全在 2023–2024；缺 SWE-bench Pro/SWE-Lancer/SWE-Gym/SWE-rebench/SWE-RL；`repomap` 仅 2023 博客；无终端任务与 harness 排名审计 |
| `agt.harness.computer` | 中 | WebArena、OSWorld、视觉定位、多模态基准、CUA | 停在 2024；缺 AndroidWorld、Windows Agent Arena、UI-TARS；OSWorld-Verified 待核验；`benchmarks` 仅 2024 |
| `agt.harness.subagent` | 中高 | 上下文隔离、并行委派、失败传播、何时不拆 | 主要来自 2024–2025 博客与 MAST；缺深度研究 orchestrator-workers 与委派活锁的交叉 |
| `agt.harness.patterns` | 高 | workflow vs agent、chaining/routing、并行、evaluator-optimizer | 4 个单元仅 Anthropic 2024 单来源；缺少 2025–2026 的成本/可靠性实证（`agents-matter-2024`） |
| `agt.harness.eval` | 中高 | 终态成功、可靠性、轨迹、成本观测、离线回归 | 缺 τ²-bench、HAL、TheAgentCompany、harness 排行榜审计；`cost-observability` 仅两份文档 |

### 具体错误、过时项与证据问题

1. **MCP 传输描述过时且过宽**：`protocols.mcp` 的 keypoint「支持 stdio 与 HTTP 传输」应明确为 stdio 与 Streamable HTTP（`mcp-spec` 标注 2025-11-25 规范），并区分 2024 年的 HTTP+SSE 旧传输。
2. **MCP 信任边界未吸收 2025 安全研究**：`protocols.mcp-trust` 仅引 `mcp-spec` 与 `agentdojo-2024`；未覆盖工具投毒、跨 server 工具阴影、OAuth token 与供应链（`mcp-security-survey-2025`、`prompt-injection-protocol-2025`、`nist-prompt-injection-taxonomy-2026`）。
3. **单元来源过旧（只有 <2024）**：`tools.retrieval`（Gorilla/ToolLLM 2023）、`tools.learning`（Toolformer 2023）、`verification.tests`（SWE-bench 2023）、`verification.feedback-loop`（Self-Refine/Reflexion 2023）、`coding.repomap`（Aider 2023 博客）、`computer.webarena`（WebArena/Mind2Web 2023）。这些单元需要 2024+ 证据，否则会给人「领域停在 2023」的印象。
4. **Coding 单元与 2025 基准脱节**：`coding.swebench` 仍将 SWE-bench Verified（2024 OpenAI 报告）作为最新进展；SWE-bench Pro、SWE-Lancer、SWE-Gym、SWE-rebench 已分别覆盖长程企业任务、真实报酬、可执行训练环境与去污染评估（2025）。
5. **评测关键论断缺引用**：`eval.reliability` 写「同模型换 harness 差异显著」，但未绑定支撑来源；应补 `harness-leaderboard-audit-2026`（审计 Terminal-Bench/SWE-bench 的 harness 优势是否 model-specific）与 `hal-2025`、`agents-matter-2024`。
6. **单一来源的上下文单元**：`context.compaction` 与 `context.cache` 仅引 `anthropic-context`（2025 工程博客）；压缩研究（`acon-2025`）、上下文退化（`chroma-context-rot`、`ruler-2024`、`nolima-2025`）与缓存隔离审计（`auditing-prompt-caching-2025`）未绑定。
7. **预印本未标注**：`loop.side-effects` 的 `code-as-harness-2026` 与 `loop.budget-control` 的 `livelock-2026` 都是 2026 arXiv 预印本，单元/摘要中应按标准标注「预印本」，不得写成定论。
8. **Recovery 的证据以工程文档为主**：`recovery.idempotency` 仅 `stripe-idempotent`、`retry-lease` 以 Temporal/K8s 文档为主，应明确这是工程实践共识而非实验结论，并与 `mcp-faults-2026` 的故障注入证据并列。

---

## 缺口分析与新增/更新建议

### 总览

| 建议 | 优先级 | 类型 | 理由 |
|---|---|---|---|
| 新增主题 `agt.harness.research`（深度研究 Agent） | P0 | 新主题 | 2025–2026 独立 harness 形态；计划-搜索-浏览-证据-引用-报告闭环与专用评测/RL 训练均有独立学习价值 |
| 新增主题 `agt.harness.realtime`（实时语音与全双工 Agent） | P0 | 新主题 | 流式音频控制、轮次/打断、延迟预算与语音工具调用完全缺席；与 `core.mm.audio` 分工清晰 |
| `agt.harness.coding` 补 2025–2026 基准与训练证据 | P0 | 主题增补 | 现有 5 单元全部停在 2023–2024；缺 SWE-bench Pro/SWE-Lancer/SWE-Gym/SWE-rebench/SWE-RL 与排行榜审计 |
| `agt.harness.computer` 补移动端/Windows/原生 GUI 模型 | P0 | 主题增补 | 缺 AndroidWorld、Windows Agent Arena、UI-TARS；OSWorld-Verified 待核验但仍应更新 OSWorld 单元 |
| 新增单元 `agt.harness.loop.code-action` | P1 | 新单元 | CodeAct 是 action representation 的基础路线，`loop` 现有 4 单元可扩至 5 |
| 新增单元 `agt.harness.permissions.guardrails` | P1 | 新单元 | 运行时护栏与输出校验是权限之外的独立防御层；`permissions` 现有 4 单元可扩至 5 |
| `agt.harness.tools` 补 2024+ 工具学习/检索 | P1 | 主题增补 | `retrieval`/`learning` 仅 2023 来源；补 Search-R1/ReTool/agentic RL、MCP 工具目录与权限标注 |
| `agt.harness.context` 补长上下文/压缩/缓存证据 | P1 | 主题增补 | 绑定 `acon-2025`、`chroma-context-rot`、`ruler-2024`、`nolima-2025`、`manus-context-2025`、`auditing-prompt-caching-2025` |
| `agt.harness.eval` 补 τ²-bench、HAL、TheAgentCompany 与 harness 审计 | P1 | 主题增补 | 长程可靠性与「harness vs 模型」评测的 2025–2026 证据缺口 |
| `agt.harness.protocols` 补 MCP 安全与协议注入 | P1 | 主题增补 | 已有 `mcp-security-survey-2025` 等来源未绑定；MCP 传输表述需修正 |
| 绑定 `sources.json` 中未挂载的 24 条相关来源 | P1 | 引用修复 | 多数无需新增来源即可显著提升证据密度 |
| 更新 `storylines.json` 与 `paths.json` | P1 | 六维 | 让主线/路径覆盖深度研究、实时语音、长程编码与评测 |
| `agt.harness.verification` 补 2024+ 来源 | P2 | 主题增补 | 该主题 4 单元可扩 1 单元，但更优先的是给 `tests`/`feedback-loop` 补 2025 基准与验证器证据 |

### 约束检查：可新增单元的主题

每主题最多 5 个单元。当前已有 5 个单元的主题（**已满，不再加单元**）：`protocols`、`context`、`coding`、`computer`、`patterns`、`eval`、`tools`、`recovery`。当前为 4 个单元（**可加 1 个**）：`loop`、`permissions`、`verification`、`subagent`。本笔记只在 `loop` 与 `permissions` 各提议 1 个新单元，其余通过新主题或既有单元增补解决；`verification`、`subagent` 保留余量。

### 新主题评估 (a)：`agt.harness.research`（Deep Research / 深度研究 Agent）

**是否值得新建：是。** 深度研究 Agent 是 2025–2026 最活跃的 Agent harness 形态之一：它把开放问题转成多轮搜索/浏览/阅读/综合，产出长篇带引用报告，需要自己的循环停止条件、证据表、引用绑定、事实核验与评测。现有 `app.rag.agentic` 讲检索策略本身、`agt.harness.eval` 讲通用 harness 评估，都不能替代「开放网络 + 长报告 + 引用可信度」这组独立知识。建议 id `agt.harness.research`。

- 主题标题：深度研究 Agent（Deep Research）
- 主题问题：如何让 Agent 在开放网络上持续检索、阅读与综合，并产出可核验的长报告？
- 主题 summary：深度研究 Agent 把开放式问题拆解为计划、搜索、浏览、证据整理与报告合成，跨多轮工具调用与长上下文完成小时级信息任务；本主题覆盖计划-搜索-阅读循环、开放网络证据收集、引用绑定与报告合成、以及深度研究专用评测与 RL 训练，区别于一次性 RAG 与通用单任务 harness。
- aliases：["Deep Research", "深度研究", "agentic search", "open-web research", "报告合成"]
- requires：`["agt.harness.loop", "agt.harness.tools", "agt.harness.context"]`
- related：`["app.rag.agentic", "app.rag.eval", "agt.harness.eval", "agt.found.planning"]`
- 主题 sources：`["deep-research-agents-roadmap-2025", "browsecomp-2025", "deepresearch-bench-2025", "tongyi-deepresearch-2025"]`

#### `agt.harness.research.loop`（计划-搜索-阅读-综合循环）

- summary：深度研究 harness 先把开放问题转为研究计划，再迭代生成查询、调用搜索与网页阅读工具、抽取并归档证据，依据缺口决定继续或停止，最后综合为带引用的长报告。
- keypoints：
  1. 循环阶段：澄清与规划 → 查询生成 → 搜索/抓取/阅读 → 证据抽取 → 缺口判断 → 分节综合；
  2. 查询改写与多跳扩展；依据预算、边际信息增益与覆盖缺口决定何时停止；
  3. 搜索 API、网页阅读、代码/表格工具与并行探索的组合；
  4. 证据表外置（来源、日期、片段、去重），压缩后仍可回溯；
  5. 搜索预算、延迟与 token 成本统一记账，避免无限探索。
- sources：`["deep-research-agents-roadmap-2025", "search-o1-2025", "deepresearcher-2025", "webthinker-2025", "webresearcher-2025"]`
- 归属边界：循环控制与预算在本单元；检索/排序/索引在 `app.rag.*`；网页动作与视觉定位在 `agt.harness.computer`。

#### `agt.harness.research.browse`（开放网络检索与证据收集）

- summary：搜索 API 负责候选发现，浏览器负责动态页面、登录与多步交互；query 构造、来源甄别、正文抽取与证据归档共同决定研究证据的质量与可核验性。
- keypoints：
  1. 搜索 API 与浏览器渲染/抓取互补；JS 页面、登录与反爬需真实浏览；
  2. 查询分解与改写、多跳追踪；避免只读 snippet 导致证据缺失；
  3. 来源质量、时效与冲突标注；保存 URL、抓取时间与引用原文；
  4. 并行搜索/抓取、去重与页面缓存；失败与限流需可恢复；
  5. 难找事实型任务（BrowseComp 式）考验持久搜索与创造性查询。
- sources：`["browsecomp-2025", "websailor-2025", "webdancer-2025", "search-r1-2025"]`

#### `agt.harness.research.synthesis`（报告合成、引用与忠实性）

- summary：将分散证据组织为结构化长报告，并为关键论断绑定可追溯引用；需要主张分解、引用绑定、事实一致性校验与冲突/不确定性表达。
- keypoints：
  1. 先大纲/证据表再写作，维护段落-证据-来源映射；
  2. 引用绑定到具体主张与来源片段，区分直接支持、间接支持与推断；
  3. 引用后验校验（CiteGuard 式）与事实一致性检查，剔除不支持引用；
  4. 冲突证据与时间敏感性显式披露；不确定性与覆盖边界写入报告；
  5. 长报告分节起草、迭代修订与评审，控制单次上下文占用。
- sources：`["deepresearch-bench-2025", "deepresearch-bench-ii-2026", "citeguard-2025", "tongyi-deepresearch-2025"]`

#### `agt.harness.research.eval`（深度研究评测与训练）

- summary：深度研究缺少唯一标准答案，评测需同时衡量事实正确性、覆盖度、引用可信度与报告质量；训练侧以检索环境中的 RL 学习查询与综合策略，并警惕数据污染。
- keypoints：
  1. 基准分工：BrowseComp 考难找事实与持久浏览；DeepResearch Bench/II 考报告质量、引用与 rubric 诊断；
  2. 指标：答案正确、主张支持率、引用 precision/recall、覆盖与深度；
  3. LLM-as-judge 需任务 rubric、人工抽检与偏差校准；
  4. RL/agentic training：结果奖励与过程奖励、真实搜索环境、工具调用成本；
  5. 网络动态、数据污染与模型记忆影响可比性，需去污染与动态任务。
- sources：`["browsecomp-2025", "deepresearch-bench-2025", "deepresearch-bench-ii-2026", "tongyi-deepresearch-2025", "deepresearcher-2025"]`

### 新主题评估 (b)：`agt.harness.realtime`（实时语音与全双工 Agent）

**是否值得新建：是。** 语音 Agent 的控制难点不是声学建模，而是流式音频下的低延迟闭环、轮次检测、打断取消、边说话边调用工具与状态一致性——这是 harness 问题；现有主题没有承载，且 2024–2025 已有 Moshi、Full-Duplex-Bench 等可引证据。语音模型架构与训练留在 `core.mm.audio`，本主题只讲实时控制层与评测。建议 id `agt.harness.realtime`。

- 主题标题：实时语音与全双工 Agent
- 主题问题：如何在流式音频下低延迟地听、说、打断并调用工具？
- 主题 summary：实时语音 Agent 把音频采集、语音识别或端到端语音模型、对话决策、工具调用与流式合成组成低延迟闭环，并需处理轮次检测、用户打断、重叠语音与说话中的状态同步；本主题关注 harness 的实时控制与评测，不涉及声学模型训练。
- aliases：["realtime voice agent", "full-duplex", "语音 Agent", "barge-in", "speech-to-speech"]
- requires：`["agt.harness.loop", "agt.harness.tools", "agt.harness.context"]`
- related：`["core.mm.audio", "agt.harness.eval", "app.prompt.context", "sys.inf.serving"]`
- 主题 sources：`["full-duplex-bench-2025", "moshi-2024", "slp3"]`

#### `agt.harness.realtime.arch`（流式语音循环与延迟预算）

- summary：实时语音 harness 把麦克风音频流、VAD/ASR（或端到端语音模型）、对话与工具决策、TTS 播放串成闭环；端到端延迟、并发与打断响应是核心设计约束。
- keypoints：
  1. 两条路线：级联 VAD/ASR→LLM→TTS 与端到端 speech-to-speech（Moshi 等）；
  2. 延迟预算分解：VAD 判定、ASR 稳定、首 token、TTS 首包与网络；
  3. 流式部分结果、预生成与播放缓冲；用 filler/思考声覆盖等待；
  4. 音频 token、采样率与编解码；会话状态、断线重连与恢复；
  5. 全双工模式下模型可同时听与说，不能假设请求-响应轮次。
- sources：`["moshi-2024", "full-duplex-bench-2025", "slp3"]`

#### `agt.harness.realtime.duplex`（全双工、轮次与打断）

- summary：全双工语音允许用户与 Agent 同时说话、随时插话并即时响应；harness 需处理轮次检测、barge-in、重叠语音与打断后的状态恢复。
- keypoints：
  1. 轮次检测结合 VAD、声学与语义信号；阈值权衡误切与响应延迟；
  2. Barge-in：检测打断→停止 TTS/取消生成→回听→决定丢弃或续接；
  3. 重叠语音、背景噪声、回声与双讲；未说完话语的恢复；
  4. 取消语义：工具调用是否继续、已发出动作是否补偿或回滚；
  5. 评测维度：turn-taking、barge-in、backchannel 等（Full-Duplex-Bench）。
- sources：`["full-duplex-bench-2025", "moshi-2024", "slp3"]`

#### `agt.harness.realtime.tools`（语音场景的工具调用与状态同步）

- summary：语音交互中工具调用必须适配说话节奏与延迟：可在间隙异步执行、播报进度、被打断时取消或补偿，并维持对话状态与外部结果一致。
- keypoints：
  1. 调用时机：先口头确认后执行、后台执行并播报完成、或并行执行；
  2. 打断下的取消/补偿与幂等；语音确认的歧义与二次确认；
  3. 长任务进度查询与主动播报；超时、失败与降级话术；
  4. 对话状态、用户身份与权限在语音通道中的绑定与确认；
  5. 端到端语音模型的工具调用协议尚未标准化，需 harness 适配。
- sources：`["full-duplex-bench-2025", "moshi-2024", "slp3"]`

#### `agt.harness.realtime.eval`（实时语音评测、体验与安全）

- summary：实时语音 Agent 的评估不止文本正确率：还包括轮次自然度、打断响应、延迟分布、语音质量、噪声鲁棒性与语音通道特有安全风险。
- keypoints：
  1. 指标：turn-taking 准确率、barge-in 响应延迟、打断后恢复、首音延迟 P50/P95；
  2. ASR 错词、口音/噪声/网络抖动下的鲁棒性与任务完成率；
  3. 脚本化或模拟用户对话与可回放音频，保证可复现；
  4. 语音注入、深度伪造与身份冒充；敏感动作确认与权限；
  5. 成本与容量：音频 token、并发连接与端到端延迟预算。
- sources：`["full-duplex-bench-2025", "moshi-2024"]`

> 实时语音的官方 API 文档（OpenAI Realtime API、Gemini Live）本轮未核验，标为「待核验」，后续补入后再扩写延迟指标与工具调用协议细节。

### 新增单元（4→5 主题，只选 2 个）

#### 新单元 1：`agt.harness.loop.code-action`（代码作为行动 / CodeAct）

- 标题：代码作为行动（CodeAct）
- summary：让模型用可执行代码（通常是 Python 代码块）而不是 JSON 工具调用表达动作；harness 在沙箱中执行并把 stdout/异常回填。代码可组合多个工具、循环与数据变换，但要求更严格的执行隔离与错误处理。
- keypoints：
  1. 动作即代码：单个代码块可组合多个工具调用、循环与变量状态；
  2. harness 负责解析代码块、在沙箱中执行并回填 stdout/异常；
  3. 与 JSON function calling 可混合：读写工具仍走受控接口；
  4. 沙箱、超时、依赖与资源配额是前提；副作用需幂等与审计；
  5. CodeAct 在交互式决策任务上优于 JSON/文本动作（ICML 2024）。
- sources：`["codeact-2024", "code-as-harness-2026", "anthropic-agent-sdk"]`
- 归属边界：动作表示与循环执行在本单元；沙箱实现归 `permissions.sandbox-boundary` 与 `agt.infra.runtime`；工具 schema 与解析归 `tools`。不新建主题。

#### 新单元 2：`agt.harness.permissions.guardrails`（运行时护栏与输出校验）

- 标题：运行时护栏与输出校验
- summary：权限规则约束 Agent 能调用什么，护栏则在输入、工具调用与输出路径上执行策略检查与内容校验；两者叠加构成纵深防御，但需控制误报、延迟与自适应绕过风险。
- keypoints：
  1. 三层护栏：输入（注入/越狱/敏感信息）、工具调用（参数与权限）、输出（格式/PII/有害内容）；
  2. 声明式策略与可编程 rail（如 NeMo Guardrails）；动作可拒绝、改写、脱敏或升级人工；
  3. 输出校验：JSON Schema、引用与事实校验、敏感数据过滤；
  4. 误报与过度拒绝会损害可用性；护栏不能替代沙箱与最小权限；
  5. 护栏自身需评测召回率、误报率、延迟与对抗绕过。
- sources：`["guardrails-2024", "nemo-guardrails-2023", "openai-agents-sdk", "mcp-security-survey-2025"]`
- 归属边界：运行时策略执行与输出校验在本单元；模型级安全训练/红队在 `ev.safe`；结构化解码在 `app.prompt.structured`；审批与最小权限是 `permissions` 的另外两个单元。

### 不新建主题的取舍

- **Terminal/终端 Agent**：先作为 `coding` 的基准与平台增补（`harness-leaderboard-audit-2026` 已同时审计 Terminal-Bench 与 SWE-bench），不单独立主题；Terminal-Bench 原站/原论文待核验。
- **CodeAct**：作为 `loop` 的 `code-action` 单元，避免把「动作表示」拆成孤立主题。
- **Guardrails/输出校验**：作为 `permissions.guardrails` 单元；不新建主题，避免与 `ev.safe`、`app.prompt.structured` 边界重叠。
- **Agent Skills / MCP 安全 / A2A**：已在 `protocols` 有单元，只补来源与 keypoints，不再建主题。
- **Computer-Use 的 OSWorld-Verified / OS-Atlas / WindowsAgentArena**：本轮只核验了 AndroidWorld、Windows Agent Arena、UI-TARS；`OSWorld-Verified` 与 `OS-Atlas` 待核验，先补 `computer` 现有单元，不建新主题。

### 既有单元增补要点

- `agt.harness.loop.cycle`：补「流式/并行工具调用与实时音频循环的边界」，来源补 `anthropic-agent-sdk`、`full-duplex-bench-2025`。
- `agt.harness.loop.state-machine`：补「检查点、事件流与恢复」，来源补 `langgraph-persistence`、`temporal-docs`。
- `agt.harness.loop.side-effects`：把 `code-as-harness-2026` 标注为预印本；补代码执行沙箱与副作用边界，来源补 `codeact-2024`、`ai-code-sandboxes-2026`。
- `agt.harness.loop.budget-control`：把 `livelock-2026` 标注为预印本；补搜索/研究场景的搜索预算与停止条件，来源补 `deepresearcher-2025`、`livelock-2026`。
- `agt.harness.tools.retrieval`：补「2024+ 工具目录膨胀、MCP 工具发现、权限标注与按需暴露；语义检索之外需分组路由」，来源补 `anthropic-tools`、`openai-function-calling`、`toolpriv-2026`。
- `agt.harness.tools.learning`：补「2025 工具使用 RL（Search-R1/ReTool）与 Agentic RL；工具集变化需持续评测」，来源补 `search-r1-2025`、`re-tool-2025`、`agentic-rl-survey-2025`、`r1-searcher-2025`。
- `agt.harness.tools.errors`：保持 `mcp-faults-2026`，补「永久/瞬态/间歇故障分类与重试边界」。
- `agt.harness.protocols.mcp`：将「HTTP 传输」改为「stdio 与 Streamable HTTP」，补 OAuth 资源服务器与版本协商，来源 `mcp-spec`、`mcp-arch`。
- `agt.harness.protocols.mcp-trust`：补工具投毒、跨 server 工具阴影、协议层提示注入与供应链，来源补 `mcp-security-survey-2025`、`prompt-injection-protocol-2025`、`nist-prompt-injection-taxonomy-2026`。
- `agt.harness.protocols.function-calling`：补 2025 严格结构化输出、`tool_choice`、并行调用与流式参数，来源补 `openai-function-calling`、`openai-structured-outputs`、`anthropic-structured-outputs`。
- `agt.harness.protocols.skills`：补「技能包可携带注入载荷，需来源审查与权限最小化」，来源补 `mcp-security-survey-2025`、`prompt-injection-protocol-2025`。
- `agt.harness.context.budget`：补「有效上下文≠窗口长度；RULER/NoLiMa/Context Rot 显示随长度与干扰下降」，来源补 `ruler-2024`、`nolima-2025`、`chroma-context-rot`、`manus-context-2025`。
- `agt.harness.context.compaction`：补「压缩是有损优化；ACON 以反馈优化压缩策略，需任务校准与信息保全验证」，来源补 `acon-2025`、`chroma-context-rot`、`manus-context-2025`。
- `agt.harness.context.artifacts`：补「文件/笔记作为外部内存，工具结果落盘按需回读与版本审计」，来源补 `manus-context-2025`、`anthropic-claude-code`。
- `agt.harness.context.memory-handoff`：补「交接摘要与持久检查点支持跨窗口续跑；长任务需显式进度与未决动作」，来源补 `manus-context-2025`、`anthropic-long-harness`、`theagentcompany-paper`。
- `agt.harness.context.cache`：补「前缀缓存的隔离与泄漏风险；缓存布局需兼顾权限与新鲜度」，来源补 `auditing-prompt-caching-2025`、`manus-context-2025`。
- `agt.harness.permissions.least-privilege`：补「模型倾向选择权限过高工具（ToolPrivBench）；权限等级标注与运行时策略」，来源补 `toolpriv-2026`、`mcp-security-survey-2025`。
- `agt.harness.permissions.untrusted`：补「间接注入基准 AgentDojo/InjecAgent 与协议层注入；CaMeL 设计级隔离」，来源补 `agentdojo-2024`、`injecagent-2024`、`prompt-injection-protocol-2025`、`camel-2025`。
- `agt.harness.permissions.sandbox-boundary`：补「引擎级沙箱比较、网络/文件边界与可丢弃执行环境」，来源补 `ai-code-sandboxes-2026`、`toolemu-2023`。
- `agt.harness.recovery.idempotency`：补「幂等键/对账来自 API 与工作流工程实践；Agent 写工具须显式声明幂等」，来源 `stripe-idempotent`、`temporal-docs`（标注工程文档，非研究证据）。
- `agt.harness.recovery.durable-failure`：补「MCP 永久/瞬态/间歇故障注入与恢复指标」，来源 `mcp-faults-2026`。
- `agt.harness.verification.tests`：补「2025–2026 SWE-bench Pro/SWE-rebench 去污染、SWE-Lancer 真实报酬、SWE-Gym 可执行训练环境；测试作弊检测」，来源补 `swe-bench-pro-2025`、`swe-rebench-2025`、`swe-lancer-2025`、`swe-gym-2025`。
- `agt.harness.verification.critic`：补「LLM critic、过程奖励与 Agent-as-a-Judge 的 2024+ 证据；评审偏差与可操纵性」，来源补 `criticgpt-2024`、`agent-as-judge`。
- `agt.harness.verification.feedback-loop`：补「无外部反馈时自纠可能无效；反馈须锚定测试/检索/验证器」，来源补 `agents-matter-2024`、`swe-gym-2025`、`search-r1-2025`。
- `agt.harness.verification.terminal`：补「结果导向验收与长任务终态断言；深度研究报告的引用/主张核验见 research 主题」，来源补 `swe-bench-pro-2025`、`deepresearch-bench-2025`。
- `agt.harness.coding.swebench`：补「SWE-bench 局限性（污染、测试环境、长程任务不足）与后续基准」，来源补 `swe-bench-pro-2025`、`swe-rebench-2025`、`swe-lancer-2025`。
- `agt.harness.coding.aci`：补「ACI 之外的动作接口：CodeAct 可执行代码动作」，来源补 `codeact-2024`、`code-as-harness-2026`。
- `agt.harness.coding.repomap`：补「代码检索从符号地图/树状图走向 agentic search 与语义/图检索；仓库地图需增量更新」，来源补 `swe-bench-pro-2025`、`code-as-harness-2026`。
- `agt.harness.coding.patch-test`：补「防污染/防作弊评估、SWE-Lancer 真实经济价值任务、长程多文件修改」，来源补 `swe-lancer-2025`、`swe-bench-pro-2025`、`swe-rebench-2025`。
- `agt.harness.coding.platforms`：补「同一模型在不同 harness/平台上排名会变化；RL 训练与可执行环境（SWE-Gym/SWE-RL）」，来源补 `harness-leaderboard-audit-2026`、`swe-gym-2025`、`swe-rl-2025`。
- `agt.harness.computer.webarena`：补「环境扩展到 Android（AndroidWorld）、Windows（Windows Agent Arena）与原生 GUI 模型（UI-TARS）」，来源补 `androidworld-2024`、`windowsagentarena-2024`、`ui-tars-2025`。
- `agt.harness.computer.osworld`：补「移动/Windows 对照与 OSWorld-Verified 更新（待核验）；长程 GUI 任务需状态检查」，来源补 `androidworld-2024`、`windowsagentarena-2024`、`ui-tars-2025`。
- `agt.harness.computer.visual-grounding`：补「端到端 GUI 模型直接截图→坐标/动作（UI-TARS），减少对 DOM/无障碍树依赖」，来源补 `ui-tars-2025`。
- `agt.harness.computer.benchmarks`：补「AndroidWorld/Windows Agent Arena 与 OSWorld 系列统一对比；长程可靠性仍是短板」，来源补 `androidworld-2024`、`windowsagentarena-2024`。
- `agt.harness.computer.cua`：补「原生 GUI Agent（UI-TARS）与商业 CUA 并行；屏幕内容不可信→确认与沙箱」，来源补 `ui-tars-2025`、`openai-cua`。
- `agt.harness.subagent.failure-propagation`：补「委派诱导的活锁与多 Agent 失败分类；深度研究 orchestrator-workers 成本」，来源补 `livelock-2026`、`why-multi-fail`、`anthropic-multiagent`。
- `agt.harness.eval.terminal-success`：补「2025–2026 基准：τ²-bench 双控制、HAL 统一评测、TheAgentCompany、METR 时域、SWE-bench Pro/SWE-Lancer」，来源补 `tau2-bench-2025`、`hal-2025`、`theagentcompany-paper`、`metr-horizon-2025`。
- `agt.harness.eval.reliability`：补「同模型换 harness 排名变化与预算/成本归一化；pass^k 与置信区间」，来源补 `harness-leaderboard-audit-2026`、`hal-2025`、`agents-matter-2024`。
- `agt.harness.eval.cost-observability`：补「成本与成功率并列报告；HAL 的预算报告；Langfuse 等 trace 工具」，来源补 `hal-2025`、`langfuse-docs`、`agents-matter-2024`。
- `agt.harness.eval.regression`：补「用 SWE-rebench 等持续更新基准做去污染回归；定期重跑防数据泄漏导致虚高」，来源补 `swe-rebench-2025`、`hal-2025`。
- `agt.harness.patterns.workflow-vs-agent`：补「固定 workflow 到自主 Agent 的成本/可靠性权衡」，来源补 `agents-matter-2024`、`anthropic-agents-2024`。

### 路径与主线接入建议

- `agt.harness.research`：加入 `agent-harness` 路径 `domain-delegation` 阶段（与 coding/computer/subagent 并列），`agent-app` 的 `multi-step` 阶段，`llm-app` 的 advanced「Agent 化改造」，`rag-search` 的 advanced「Agentic 检索」；在 `story.agt.harness` 的 `frontier` 与 `mainstream` 阶段加入节点，并新增并行路线「RAG 检索 vs 深度研究 Agent」。
- `agt.harness.realtime`：加入 `agent-harness` 的 `domain-delegation` 阶段、`agent-app` 的 advanced「Coding 与 Computer Use 应用」相邻阶段、`embodied` 的 advanced；在 `story.agt.harness` 的 `frontier` 阶段加入「流式/全双工语音 harness」，并新增并行路线「回合制文本 Agent vs 实时语音 Agent」。
- `agt.harness.loop.code-action` 与 `agt.harness.permissions.guardrails` 随所属主题进入 `agent-harness` 的 `loop-tools` 与 `context-permission` 阶段，无需新增路径阶段；`paths.json` 只引用主题 ID，单元自动覆盖。

---

## 2024–2026 前沿与争议

1. **深度研究 Agent 成为独立 harness 形态（预印本/技术报告为主）**：2025 年出现 BrowseComp（2504.12516）、DeepResearch Bench（2506.11763）、Tongyi DeepResearch（2510.24701）与 WebThinker（NeurIPS 2025）等一批工作；2026 年 DeepResearch Bench II（2601.08536）进一步用专家报告 rubric 诊断。争议：开放网络评测不可复现、数据污染与 LLM-judge 偏差；「deep research」与 agentic RAG 的边界模糊；引用「多」不等于「支持」。
2. **编程 Agent 走向长程、企业级与去污染评测（预印本 + 同行评议）**：SWE-bench Pro（2509.16941）、SWE-Lancer（2502.12115）、SWE-Gym（ICML 2025，2412.21139）、SWE-rebench（NeurIPS 2025，2505.20411）、SWE-RL（NeurIPS 2025，2502.18449）把评测推进到多文件/长程/真实报酬与 RL 训练。争议：测试 harness 与 scaffold 差异、benchmark contamination、商业模型训练数据泄漏；SWE-bench 分数不能直接代表真实工程能力。
3. **「harness 优势是否 model-specific」被系统审计（预印本/研讨会）**：`harness-leaderboard-audit-2026`（2612.00693，Agent Evaluation Science Symposium 2026）审计 Terminal-Bench 与 SWE-bench，指出排行榜比较模型时常混入 harness 差异；HAL（2510.11977）与 `agents-matter-2024` 呼吁报告成本、可靠性与预算归一化。争议：同一模型换 harness 可改变排名，现有榜单能否归因到模型本身存疑。
4. **Computer-Use 从桌面扩展到移动端、Windows 与原生 GUI 模型（预印本）**：AndroidWorld（2405.14573）、Windows Agent Arena（2409.08264）、UI-TARS（2501.12326）补齐 WebArena/OSWorld（2023–2024）之外的平台与端到端 GUI Agent；OSWorld-Verified 与 OS-Atlas 本轮待核验。争议：截图分辨率、动作空间（像素 vs 元素 ID）、真实 OS 与沙箱的取舍；长程 GUI 成功率仍低。
5. **实时语音与全双工控制层起步（预印本 + 同行评议）**：Moshi（2410.00037）展示 speech-to-speech 全双工；Full-Duplex-Bench（ASRU 2025，2503.04721）把 turn-taking/barge-in/backchannel 变成可测指标。争议：级联流水线 vs 端到端语音模型、打断阈值与误切、端到端模型的工具调用协议未标准化；OpenAI Realtime API/Gemini Live 的官方细节待核验。
6. **代码即行动与代码作为 harness（同行评议 + 预印本）**：CodeAct（ICML 2024，2402.01030）证明可执行代码动作在多类交互任务上优于 JSON/文本动作；2026 年 `code-as-harness-2026`（2605.18747）进一步把代码视作推理、行动与验证的统一载体。争议：动作自由度与安全边界（任意代码执行需沙箱/配额）、可复现性与依赖管理；与受控 ACI 的取舍。
7. **MCP/协议安全与运行时护栏（预印本 + 同行评议）**：`mcp-security-survey-2025`（2503.23278）、`prompt-injection-protocol-2025`（2506.23260）、`nist-prompt-injection-taxonomy-2026`（2601.22240）把威胁从提示注入扩展到 MCP 工具投毒、跨 server 阴影与供应链；`guardrails-2024`（ICML 2024）与 NeMo Guardrails（EMNLP 2023）讨论运行时护栏。争议：没有完备防御；能力/数据流隔离（CaMeL）牺牲可用性与延迟，分类器护栏易被自适应绕过，护栏不能替代沙箱与最小权限。
8. **长任务可靠性与任务时域（预印本 + 同行评议）**：METR 时域（2503.14499）、τ²-bench（2506.07982）、HAL（2510.11977）与 TheAgentCompany（2412.14161）把评估从单轮任务拉到数小时软件任务与双控制对话。争议：任务时域外推、成本归一化与跨基准可比性仍无共识；「更长上下文」不等于「更长可靠执行」。

---

## 来源核验

以下 22 条为本轮新增来源；全部以 arXiv abs 页 citation meta 核验标题/作者/首版日期，会议 venue 仅在 comments 明确时写入，否则按 `arXiv preprint`。`year` 只在 arXiv 年份与会议年份不同时单列。

| id | arXiv / URL | 已核验标题（年，venue） | 证据类型 | 支撑单元/主题 |
|---|---|---|---|---|
| `browsecomp-2025` | 2504.12516 | BrowseComp: A Simple Yet Challenging Benchmark for Browsing Agents（2025，arXiv preprint） | 预印本/基准 | research.loop/browse/eval |
| `deepresearch-bench-2025` | 2506.11763 | DeepResearch Bench: A Comprehensive Benchmark for Deep Research Agents（2025，arXiv preprint） | 预印本/基准 | research.synthesis/eval |
| `deepresearch-bench-ii-2026` | 2601.08536 | DeepResearch Bench II: Diagnosing Deep Research Agents via Rubrics from Expert Reports（2026，arXiv preprint） | 预印本/基准 | research.synthesis/eval |
| `tongyi-deepresearch-2025` | 2510.24701 | Tongyi DeepResearch Technical Report（2025，arXiv preprint） | 技术报告 | research 主题/synthesis/eval |
| `webthinker-2025` | 2504.21776 | WebThinker: Empowering Large Reasoning Models with Deep Research Capability（2025，NeurIPS 2025） | 同行评议 | research.loop |
| `deep-research-agents-roadmap-2025` | 2506.18096 | Deep Research Agents: A Systematic Examination And Roadmap（2025，arXiv preprint） | 综述/预印本 | research 主题/loop |
| `websailor-2025` | 2507.02592 | WebSailor: Navigating Super-human Reasoning for Web Agent（2025，arXiv preprint） | 预印本 | research.browse |
| `webdancer-2025` | 2505.22648 | WebDancer: Towards Autonomous Information Seeking Agency（2025，arXiv preprint） | 预印本 | research.browse |
| `webresearcher-2025` | 2509.13309 | WebResearcher: Unleashing unbounded reasoning capability in Long-Horizon Agents（2025，arXiv preprint） | 预印本 | research.loop |
| `full-duplex-bench-2025` | 2503.04721 | Full-Duplex-Bench: A Benchmark to Evaluate Full-duplex Spoken Dialogue Models on Turn-taking Capabilities（2025，ASRU 2025） | 同行评议/基准 | realtime 主题/duplex/eval |
| `tau2-bench-2025` | 2506.07982 | τ²-Bench: Evaluating Conversational Agents in a Dual-Control Environment（2025，arXiv preprint） | 预印本/基准 | eval.terminal-success |
| `hal-2025` | 2510.11977 | Holistic Agent Leaderboard: The Missing Infrastructure for AI Agent Evaluation（2025，arXiv preprint） | 预印本/评测基础设施 | eval.terminal-success/reliability/cost/regression |
| `swe-bench-pro-2025` | 2509.16941 | SWE-Bench Pro: Can AI Agents Solve Long-Horizon Software Engineering Tasks?（2025，arXiv preprint） | 预印本/基准 | coding.swebench/patch-test/platforms；verification.tests |
| `swe-lancer-2025` | 2502.12115 | SWE-Lancer: Can Frontier LLMs Earn $1 Million from Real-World Freelance Software Engineering?（2025，arXiv preprint） | 预印本/基准 | coding.swebench/patch-test；verification.tests |
| `swe-gym-2025` | 2412.21139 | Training Software Engineering Agents and Verifiers with SWE-Gym（2025，ICML 2025；arXiv 2024） | 同行评议 | coding.platforms；verification.tests/feedback-loop |
| `swe-rebench-2025` | 2505.20411 | SWE-rebench: An Automated Pipeline for Task Collection and Decontaminated Evaluation of Software Engineering Agents（2025，NeurIPS 2025） | 同行评议/基准 | coding.swebench/patch-test；eval.regression |
| `swe-rl-2025` | 2502.18449 | SWE-RL: Advancing LLM Reasoning via Reinforcement Learning on Open Software Evolution（2025，NeurIPS 2025） | 同行评议 | coding.platforms |
| `codeact-2024` | 2402.01030 | Executable Code Actions Elicit Better LLM Agents（2024，ICML 2024） | 同行评议 | loop.code-action；coding.aci |
| `androidworld-2024` | 2405.14573 | AndroidWorld: A Dynamic Benchmarking Environment for Autonomous Agents（2024，arXiv preprint） | 预印本/基准 | computer.webarena/osworld/benchmarks |
| `windowsagentarena-2024` | 2409.08264 | Windows Agent Arena: Evaluating Multi-Modal OS Agents at Scale（2024，arXiv preprint） | 预印本/基准 | computer.webarena/osworld/benchmarks |
| `ui-tars-2025` | 2501.12326 | UI-TARS: Pioneering Automated GUI Interaction with Native Agents（2025，arXiv preprint） | 预印本/技术报告 | computer.osworld/visual-grounding/benchmarks/cua |
| `harness-leaderboard-audit-2026` | 2612.00693 | Can Coding-Agent Leaderboards Tell Whether a Harness Advantage Is Model-Specific? An Audit of Terminal-Bench and SWE-bench（2026，Agent Evaluation Science Symposium 2026） | 预印本/审计 | coding.platforms；eval.reliability |

- 复用但未在 `sources.json` 中挂载到 `agt.harness` 的既有来源（无需新增，可直接绑定）：`deepresearcher-2025`、`search-o1-2025`、`search-r1-2025`、`r1-searcher-2025`、`citeguard-2025`、`mcp-security-survey-2025`、`prompt-injection-protocol-2025`、`nist-prompt-injection-taxonomy-2026`、`guardrails-2024`、`nemo-guardrails-2023`、`struq-2024`、`moshi-2024`、`agents-matter-2024`、`theagentcompany-paper`、`acon-2025`、`chroma-context-rot`、`ruler-2024`、`nolima-2025`、`manus-context-2025`、`auditing-prompt-caching-2025`、`re-tool-2025`、`agentic-rl-survey-2025`、`openai-function-calling`、`openai-structured-outputs`、`anthropic-structured-outputs`、`langfuse-docs`、`ai-code-sandboxes-2026`、`slp3`。
- 待核验（未写入 spec）：OpenAI BrowseComp 博客/Deep Research 发布页、OpenAI Realtime API 文档、Gemini Live 文档、OSWorld-Verified、OS-Atlas、Terminal-Bench 原论文/原站、Agent Skills 独立基准、`GDPval`、`Remote Labor Index`、`OSWorld-MCP`、`UI-TARS-2`。这些需后续用官方页面/arXiv 逐条核验后再绑定。
- 本轮未修改 `agents.json`、`sources.json`、脚本或路径；新增来源仅写入 `output/authoring/agents-sources-harness.json`，由维护者合并。

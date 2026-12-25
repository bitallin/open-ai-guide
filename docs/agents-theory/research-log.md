# agents 领域研究调研日志

> 调研日期：2026-12-25。工具状态：本会话 WebSearch 工具可用（返回搜索结果，但需与一手来源交叉核对）；arXiv API（`scripts/arxiv.py search/ids`）在并发调用时会出现 HTTP 429 限流，已改用 WebFetch 直连 `arxiv.org/abs/<id>` 与间隔更长的 API 调用逐条核对标题、作者与年份；官方文档、标准与会议页面用 WebFetch / curl 直连核对。该限制写入各方向调研笔记与最终报告。

## 1. 调研目标

对 `agents` 领域四个方向——`agt.found`（Agent 基础、推理、规划与决策）、`agt.harness`（Agent Harness）、`agt.infra`（Agent Infrastructure）、`agt.multi`（Multi-Agent 与自主学习）——覆盖：

- 理论起源与经典研究（AIMA 理性 Agent、BDI、PDDL/HTN、MDP/POMDP、Contract Net、MARL、STaR）；
- 2017–2023 方法主线与教材/课程（ReAct、CoALA、Reflexion、ToT、LATS、MemGPT、Generative Agents、SWE-bench、WebArena、AutoGen、MetaGPT、Voyager）；
- 2024–2026 当前主流与前沿成果（agentic RL、Deep Research、real-time/voice agents、MCP/A2A/Agent Skills、context engineering、computer use、terminal/coding benchmarks、durable execution、sandbox 隔离、multi-agent failure/评估/自我进化）；
- 现有知识树的遗漏、过时、边界重叠与来源缺口（尤其是仅引用 2023 前来源的 44 个单元）。

## 2. 参考来源结构（按类型）

| 类型 | 代表 | 用途 |
| --- | --- | --- |
| 教材/书 | Russell & Norvig《Artificial Intelligence: A Modern Approach》；Sutton & Barto《Reinforcement Learning》；Kleppmann《Designing Data-Intensive Applications》 | 理性 Agent、MDP/POMDP、强化学习、分布式一致性基础 |
| 课程 | Stanford CS224N/CS329A、CMU 11-664/15-780、LLM Agents MOOC (Berkeley) | 体系化教学脉络（方向调研笔记中记录对应主题） |
| 综述 | LLM Autonomous Agents Survey (2023)、CoALA (TMLR 2024)、Memory Survey (TOIS 2025)、MCP Security Survey (2025)、Agentic RL Survey (2025)、Multi-Agent Survey (2024)、Agent Protocols Survey (2025) | 分类与技术地图 |
| 原始论文 | ReAct、Reflexion、ToT、LATS、MemGPT、Generative Agents、SWE-bench、SWE-agent、OSWorld、WebArena、AgentDojo、CA-MCP/A2A 相关、MAST、DGM、STaR、Voyager、MAPPO 等 | 机制、推导、实验与争议 |
| 官方文档/规范 | MCP Specification、A2A Specification、OpenTelemetry GenAI Semantic Conventions、Temporal/LangGraph persistence、Firecracker/gVisor/K8s 文档、OpenAI/Anthropic tool/agent 文档、JSON Schema、OAuth RFC 8693、SLSA | 工程语义、合规与可追溯定义 |
| 厂商/机构技术博客 | Anthropic（effective harnesses、context engineering、Agent Skills、multi-agent research system）、OpenAI（agents SDK、Deep Research）、Cognition（do not build multi-agent systems） | 一手工程经验（标注为博客，不当同行评议） |

## 3. 关键调研发现

1. **知识树骨架成立，缺口集中在单元与来源时效**：四方向共 40 主题 / 174 单元；调研发现 44 个单元只绑定 2023 及更早来源，集中在 `agt.found` 的 planning/search/decision/reasoning（各 4–5 个单元全为旧来源）、`agt.harness` 的 tools/verification/coding/computer 少数单元、`agt.infra` 的 fencing、`agt.multi` 的 6 个单元。四份调研笔记提出了逐单元的 2024+ 来源与要点增补。
2. **两个 2025–2026 的独立 Harness 形态缺席**：深度研究 Agent（计划—搜索—阅读—综合—引用核验）与实时语音/全双工 Agent（流式音频、轮次检测、barge-in、延迟预算、语音工具调用）不在现有 40 主题内。新增 `agt.harness.research` 与 `agt.harness.realtime` 两个主题（各 4 单元），分别对应 BrowseComp、DeepResearch Bench、Tongyi DeepResearch、WebThinker 与 Moshi、Full-Duplex-Bench 等来源。
3. **11 个高价值新单元**（只加入当前 4 单元的主题，保持每主题 ≤5 单元）：
   - `agt.found`：`planning.replan`（执行监控、重规划与计划修复）、`decision.calibration`（置信度校准、弃答与选择性行动）、`search.learned-search`（学习型价值模型与自演化搜索）；
   - `agt.harness`：`loop.code-action`（代码作为行动 / CodeAct）、`permissions.guardrails`（运行时护栏与输出校验）；
   - `agt.infra`：`runtime.snapshot-restore`（执行状态快照、恢复与 fork）、`persistence.durable-exec`（持久执行引擎与确定性重放）、`security.tool-supply`（工具与 MCP 服务器供应链信任）；
   - `agt.multi`：`protocols.ecosystem`（协议生态：AG-UI、ACP 与 ANP）、`topology.group`（群聊、交接与蜂群式协作）、`learning.agentic-rl`（Agentic RL 与多 Agent 训练）。
4. **需要修正的具体错误/错配**（已写入数据要点并在正文要求中说明）：`decision.risk-llm` 以 goal-misgen/toolemu 支撑"自报置信度过度自信"属来源错配；`limits.theory-eval` 把有争议的 Illusion of Thinking 结论写成定论；`reasoning.act-interleave` 把 Toolformer 当作推理—行动交错；`infra.workspace.snapshot-rollback` 仅以 `git-worktree` 支撑快照回滚；`infra.scaling.capacity` 以 `k8s-concepts` 支撑利特尔法则；`infra.scheduling.fencing` 未辨析 Kubernetes Lease 不传递单调 fencing token；`harness.protocols.mcp` 的传输表述应为 stdio + Streamable HTTP，且 MCP 2025-11-25 已新增 Registry/Extensions/Tasks/Elicitation/Authorization；OTel GenAI 语义约定已迁至独立仓库且为开发态。
5. **关键争议必须条件化呈现**：多 Agent 是否默认更优（Anthropic 多 Agent 研究系统 vs Cognition "Don't Build Multi-Agents"）、辩论/投票收益与同源错误相关性、自我进化与评估过拟合（DGM/SICA/SEAL/AlphaEvolve）、推理模型 CoT 忠实性与 Illusion of Thinking 争议、长上下文有效利用率（RULER/NoLiMa/Context Rot）、MCP 工具投毒与协议层注入、深度研究评测的网络动态与数据污染。
6. **归属边界**：Agentic RL 训练环境/rollout/算法归 `core.rl.agentic`；推理模型与 TTS 归 `core.reasoning`；模型推理服务与 KV/前缀缓存归 `sys.inf`；提示工程与 RAG 归 `app.*`；评测统计与安全攻防理论归 `ev.*`。本领域正文以 `requires`/`related` 与交叉引用连接，不重复其他领域推导。
7. **来源核验**：四方向新增 81 条 2024–2026 来源（18 arXiv found + 22 arXiv harness + 14 官方文档/标准 infra + 28 multi 中 22 arXiv/6 官方文档；`hal-2025` 重复跳过），全部经 arXiv abs 页面或官方页面核对标题/作者/年份；`scripts/add-sources.py` 等价流程用批量 arXiv API 写入 `sources.json`（verified=2026-12-25）。
8. **调研限制（诚实记录）**：arXiv API 并发 429 限流，逐条核验改用 arXiv abs 页面；没有付费数据库；部分 2026 预印本仅核对标题/作者/摘要元数据，未逐篇复现；OpenAI Realtime API、Gemini Live 文档，OSWorld-Verified、OS-Atlas、Terminal-Bench 原论文等标注「待核验」，正文不得引用未入库来源。

## 4. 数据落地记录

- 知识树：40 主题 / 174 单元 → **42 主题 / 193 单元**（+2 主题，+19 单元）。新增主题见 `agents.json` 的 `agt.harness.research`、`agt.harness.realtime`。
- 来源：81 条新增（`output/authoring/agents-sources-{found,harness,infra,multi}.json` → `merge-agents-sources.py` → `output/authoring/agents-sources-add.log`）；全站 sources 1,287 → 1,368。
- 数据更新：`output/authoring/build-agents-expansion.py` 生成 `agents-expansion.json`，由 `scripts/apply-agents-expansion.py` 应用（155 个单元要点/来源增补、40 个主题来源增补、4 条主线与 3 条路径更新）；`scripts/recompute-path-prereqs.mjs` 重算 17 条路径先修闭包；`output/authoring/agents-sixdim-draft.json` 由 `scripts/apply-agents-sixdim.py` 写入 46 个条目（4 方向 + 42 主题）的 outcomes/frontier（142 条 outcomes、95 条 frontier）。
- 验证：`node scripts/knowledge-report.mjs` → 0 errors / 0 warnings；topics 222、units 966、sources 1,368、covered 222/222。

## 5. 后续复核清单

- 每个单元：至少 1 条 2024+ 来源且标注证据类型；所有引用的数字/论文/年份与 sources.json 对齐；不出现未核实的价格/吞吐/基准排名。
- 每个方向：主线九阶段节点与主题/新增来源一致；路径覆盖全部主题；六维字段齐全。
- 全领域：构建、单测、浏览器无障碍、渲染扫描通过；`qa-log.md` 记录方向复核发现与修复；`final-report.md` 列出真实剩余缺口。

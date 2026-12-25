# 「Agent 智能体」领域理论体系建设 · 最终报告

- 提交日期：2026-12-25
- 范围：`agents` 领域（4 方向 / 42 主题 / 193 知识单元 / 240 内容页面）
- 状态：**已完成四级验收、独立复核消项与全站构建测试**

## 1. 建设成果概览

| 层级 | 数量 | 说明 |
| --- | ---: | --- |
| 领域页 | 1 | `src/content/handbook/agents.md`；六维与领域导航 |
| 方向页 | 4 | `agt.found`、`agt.harness`、`agt.infra`、`agt.multi`；九阶段主线、先修、路径、前沿 |
| 主题页 | 42 | 覆盖全部方向；含知识树、路线、成果、前沿、阅读顺序与内联 SVG 图 |
| 知识单元页 | 193 | 调研新增 2 主题（深度研究 Agent、实时语音与全双工 Agent）与 11 单元 |
| 合计内容页 | 240 | 非空白字符 3,281,084；汉字约 1,632,137 |
| 知识要点 | 约 900+ | 每个单元 4–5 条，全部在正文实质覆盖 |
| 来源条目 | 1,369（全站） | 本轮新增 82 条 2024–2026 论文、官方文档与标准；每单元至少 1 条 2024+ 来源并标注证据类型 |
| 六维字段 | 4 主线 / 142 outcomes / 95 frontier | `storylines.json`、`paths.json`、`agents.json` 完整同步 |

页面与字数只是底线证据；本轮的核心投入在**可复算模型、严格的来源证据等级、跨单元唯一归属与边界、独立复核后的逐项修正**。

## 2. 覆盖统计

- 方向覆盖：`agt.found` 10 主题 / 49 单元；`agt.harness` 14 主题 / 66 单元；`agt.infra` 9 主题 / 39 单元；`agt.multi` 9 主题 / 39 单元。
- 结构：240/240 页面、42/42 主题、193/193 单元，0 缺失；`theory-report --domain agents --strict` issues 0、`statusMismatch 0`；42 个主题均 `status: published`。
- 内容门禁：单元非空白字符最短 10,984、中位 14,464、最长 21,632；每单元 ≥5 公式环境、≥2 表格行、1 个 `text` 伪代码、≥2 内部链接、≥2 `source:` 链接；无占位语、H1、标题公式、表格裸竖线、未知来源或未解析内部链接。
- 审计：`agents-audit` issues 0、warnings 0、duplicates 0；`knowledge-report` 0 errors / 0 warnings、covered 222/222。
- 独立复核：21 份主题组复核报告 + 4 份复验报告（`docs/agents-theory/reviews/`），覆盖全部 42 个主题；36 个 blocker、约 100 项 major 全部修复并复验。

完整矩阵见 [coverage.md](coverage.md)，自动报告见 `output/agents-theory-report.json` 与 `output/agents-audit.json`。

## 3. 新增研究与知识树变化（2024–2026）

1. **新增 2 个主题**（40→42）：
   - `agt.harness.research` 深度研究 Agent（4 单元：研究循环、浏览与检索、综合与引用、评测）；
   - `agt.harness.realtime` 实时语音与全双工 Agent（4 单元：流式架构、全双工与打断、语音工具调用、评测与安全）。
2. **新增 11 个知识单元**（174→193）：
   - `agt.found.planning.replan`（执行监控、重规划与计划修复）、`agt.found.decision.calibration`（校准、弃答与风险）、`agt.found.search.learned-search`（学习型搜索与搜索 RL）；
   - `agt.harness.loop.code-action`（代码作为动作）、`agt.harness.permissions.guardrails`（运行时护栏与输出校验）；
   - `agt.infra.runtime.snapshot-restore`（快照与恢复）、`agt.infra.persistence.durable-exec`（持久执行）、`agt.infra.security.tool-supply`（工具与 MCP 供应链安全）；
   - `agt.multi.protocols.ecosystem`（协议生态与互操作）、`agt.multi.topology.group`（群体拓扑与群聊）、`agt.multi.learning.agentic-rl`（多智能体 Agentic RL）。
3. **2024–2026 前沿纳入主线**：推理模型与测试时计算、MCP/A2A/AG-UI 协议生态、深度研究与 BrowseComp/DeepResearch Bench、全双工语音（Moshi、Full-Duplex-Bench）、计算机使用与 GUI Agent（OSWorld、WebArena、CUA）、代码 Agent（SWE-bench Verified/Pro、SWE-Gym、SWE-RL）、沙箱与隔离（gVisor systrap、Firecracker、机密容器）、持久执行与恢复（Temporal、LangGraph、MCP 故障注入）、多智能体失败与演化（MAST、DGM、SEAL、Gödel Agent、Agentic RL Survey）等。
4. **来源核验与纠错**：通过 arXiv API/HTML、OpenReview、Crossref、ACL Anthology 与会议官网核对并修正了成批会议/证据类型标注（LLM-Modulo、Plan-and-Act、Illusion of Thinking、DeepSeek-R1、CaMeL、ToolPrivBench、MCP Security Survey、mcp-faults-2026、CiteGuard、WebDancer、τ-bench、DeepResearch Bench、Agents That Matter、METR、ReTool、Agentic RL Survey、AbstentionBench、Voyager、MAPPO、ADAS、DGM、SEAL、Absolute Zero、Secret Collusion、AgentGym-RL、MAGRPO、why-multi-fail、MultiAgentBench、HAL、Agent-as-a-Judge、AgentPrune、TheAgentCompany、AgentSociety、Prompt Infection、Social Conventions、Guo Survey、A2A v1.0.0、VALL-E、Uncertainty UQ 等），并新增 `godel-agent-2024`。详情见 [research-log.md](research-log.md)。
5. **内容修正**：独立复核发现的数值/公式/统计口径错误（搜索树求和、ReAct 延迟、ECE 失败数、DFS 复杂度、记忆逐轮成本、memory-handoff 容量、budget ceil、cache 成本公式、0-1 背包、patch-test 返工成本、chaining-routing 门控成本、cache 回本点、checkpoint 期望、state-machine 不变量、side-effects 重复概率、tenancy M/M/c 与成本分摊、autoscaling F/Q、cost-stat $p_{10}/p_{01}$ 与成本比、DeGroot 恒等式、Bonferroni z、open-ended 重试、self-modifying 置信度、shared-memory 符号与稳态、a2a-mcp 组件数、bus-blackboard 分区概率、disaster-recovery 单位、rollout 功效、event-log 去重规模、fencing/queue-leases 冻结暂停与分区窗口等）均已按复算结果改正；FactConsolidation 归属、MAST 分类、MemoryAgentBench 四能力、MetaGPT 会议、Anthropic 适用条件等学术归因已按原始来源修正。

## 4. 质量证据

- **独立复核**：21 份复核报告（`docs/agents-theory/reviews/`）覆盖全部方向与主题组；复核方法为通读全文 + 手算复算 + arXiv/OpenReview/Crossref/官方文档核验 + 门禁脚本。所有报告列出的 blocker/major 均已逐项修复并在 `qa-log.md` §4 记录；7 个曾被判 Fail 的主题（found.search、found.memory、harness.coding、harness.context、infra.scaling、multi.eval、multi.emergence）由 4 份复验报告（`recheck-*.md`）确认修复为 Pass。
- **自动化门禁（最终轮）**：
  - `node scripts/theory-report.mjs --domain agents --strict`：240/240、issues 0；
  - `node scripts/agents-audit.mjs --write`：issues 0、warnings 0、duplicates 0；
  - 42 个主题 `check-agents-topic`：全部 0 problems；
  - `node scripts/knowledge-report.mjs`：0 errors / 0 warnings；
  - `npm run check`：0 errors；`npm run build`：1,187 页成功；`npm test`：21/21 通过；`npm run test:browser`：browser checks passed；
  - `node scripts/scan-agents-render.mjs`：240 页，`bad=0 / h1Bad=0 / katexBad=0 / rawDollarBad=0 / rawTexBad=0`。
- **产物与可审计性**：`qa-log.md` 记录四级验收、修复证据与残余缺口；`coverage.md` 记录逐单元覆盖矩阵；`tasks.json` 记录六维/验收里程碑；`research-log.md` 与 `research/*.md` 记录调研来源与限制；`reviews/` 保留原始复核与复验报告。

## 5. 真实剩余缺口

1. **检索工具限制**：WebSearch 不可用、通用搜索页反爬；依赖 arXiv/OpenReview/Crossref/ACL Anthology/会议官网/少量官方文档直连，无法进行开放式网页检索与全面灰色文献覆盖。
2. **全文访问限制**：无付费数据库访问；部分 2026 预印本/研讨会论文只核对了摘要、Comments 与元数据，未逐篇复现实验；正式出版后的页码/版本需再核。
3. **来源状态时效**：2026 年新接收论文（NeurIPS 2026 poster、ICLR 2026、ACL 2026、AAAI 2026 等）的最终出版状态与补充实验可能更新，需定期复核 `sources.json`；`uncertainty-uq-2026` 期刊版在线状态、`livelock-2026` 的 IEEE TPS 2026 最终信息仍待出版商页面确认。
4. **文档与价格快照**：Anthropic/OpenAI/Google 等官方文档按 2025–2026 快照；部分页面曾遇 403/区域限制（如 `claude-subagents-docs`、`openai-function-calling` 等），相关字段以 `sources.json` 记录为准，上线前须按当年官方文档复核。
5. **篇幅与压缩**：部分主题页（8k–11k 非空白字符）与单元页（最高 21.6k）高于建议区间，内容为实质综合、推导与算例；若需严格压缩，应另做一轮不删覆盖的压缩审校。
6. **理论归属与调研笔记同步**：Agent 评测统计、Agentic RL 训练等与 `ev`/`core` 的跨域边界保留“最小推导 + 链接”；`research/agt.*.md` 调研笔记中个别段落未随最终数据同步更新（如 patterns 单元数、workspace 来源说明），仅影响笔记阅读，不影响正文与数据。
7. **未逐项处理的 minor/nit**：少量 cosmetic nit（主题页长度、个别措辞与链接文本简称、伪代码注释）未逐项修改；`openai-function-calling`/`openai-structured-outputs` 来源缺少 `verified` 字段（正文按 403 未核验标注）。
8. **验收边界**：本轮未接入真实企业流量、线上回放或领域专家访谈；基础设施与安全结论需结合企业法务与安全团队复核。

## 6. 产物索引

- 设计文档：[../design/16-agents-theory.md](../design/16-agents-theory.md)、[../design/10-knowledge-system.md](../design/10-knowledge-system.md)、[../design/11-theory-content-standard.md](../design/11-theory-content-standard.md)
- 执行与验收：[README.md](README.md)、[PLAN.md](PLAN.md)、[qa-log.md](qa-log.md)、[coverage.md](coverage.md)、[tasks.json](tasks.json)
- 调研：[research-log.md](research-log.md)、[research/](research/)、[briefs/](briefs/)
- 复核：[reviews/](reviews/)、[review-guide.md](review-guide.md)
- 机器报告：[../../output/agents-theory-report.json](../../output/agents-theory-report.json)、[../../output/agents-audit.json](../../output/agents-audit.json)

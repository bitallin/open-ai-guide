# `agents` 领域四级验收与质量记录

- 验收日期：2026-12-25
- 验收范围：`src/content/handbook/agents.md`、`agents/{found,harness,infra,multi}.md`、42 个主题页、193 个单元页；对应 `src/data/knowledge/domains/agents.json`、`storylines.json`、`paths.json`、`sources.json`
- 验收方法：自动化门禁 + 逐主题写作自检 + 21 组方向级独立复核 + 4 组 Fail 主题复验 + 主 Agent 定向复算与数据同步 + 全站构建/测试/渲染扫描/浏览器测试
- 原则：页面数量、目录数量、字数、自动检查通过或构建成功只作为**必要证据**，不替代对学术准确性、推导、教学深度、边界与覆盖的人工判断。

## 1. 验收结论

**通过（Pass with recorded residual gaps）**。

`agents` 领域 4 个方向 / 42 个主题 / 193 个知识单元共 240 个页面已全部落盘，知识树、技术演进、先修图、学习路线、学习成果、研究前沿六个维度与 42 个主题的 `status: published` 同步完成。四级验收中：
- 单元级：193/193 通过结构/深度门禁；21 份独立复核报告覆盖全部 42 个主题，共指出并修复 36 个 blocker、约 100 项 major（含跨文件重复标签）与大量 minor/nit；曾被判 Fail 的 7 个主题（found.search、found.memory、harness.coding、harness.context、infra.scaling、multi.eval、multi.emergence）由 4 份复验报告逐项核对后确认 Pass。
- 模块/主题级：42/42 主题页覆盖模块问题、学习目标、单元分工表、主线位置、先修/关联/岗位、学习路线与成果、研究前沿、阅读顺序与导航，且 `check-agents-topic` 0 problems。
- 方向级：4/4 方向页与 `storylines.json`/`paths.json` 六维数据齐全，方向导论与 42 个主题、193 个单元互链无误；独立复核覆盖 4 个方向全部主题（found 5 组、harness 7 组、infra 5 组、multi 4 组）。
- 领域级：领域页 `agents.md` 与 `agents.json` 全站导航、来源与知识校验通过；`theory-report --domain agents --strict`、`agents-audit`、`knowledge-report` 与构建/测试/浏览器/渲染扫描全部通过。

验收结论不意味着所有学术争议已有定论：§7 记录了检索环境限制、部分 2026 来源仅核对摘要/元数据、官方文档快照时效、主题页长度与跨域理论归属等真实限制。

## 2. 四级验收记录

### 2.1 单元级（193/193）

- **内容规模**：全领域 240 个内容页非空白字符合计 3,281,084（含领域/方向/主题页），汉字约 1,632,137；单元页非空白字符最短 10,984、中位 14,464、最长 21,632，均显著高于“≥6,000 非空白 / ≥1,200 汉字”门槛。
- **认知要素**：每个单元均含问题动机/历史、先修与直觉、定义/符号/假设、推导与机制（含伪代码或流程）、至少 1 组手算示例、复杂度/对比表、适用边界/反例/误区（每单元 5–8 条）、2024–2026 前沿、自测/面试题与参考资料；`theory-report` 的 9 主题标题检查全部通过。
- **格式与链接**：公式环境每单元数十至 200+（最低门槛 5）、表格 18+ 行、`text` 伪代码 1 个、内部链接与 `source:` 链接均达到门槛且可解析；无 H1、标题公式、占位文本、表格裸竖线、figcaption Markdown/公式问题。
- **独立复核**：21 份复核报告覆盖所有方向/主题组（见 `docs/agents-theory/reviews/`），另有 4 份复验报告（`recheck-*.md`）。报告逐项列出了 blocker/major/minor；主 Agent 按清单修复后重新运行对应主题门禁与全局审计，关键修复见 §4。

### 2.2 模块/主题级（42/42）

- 42 个主题页均在 `agents.json` 中为 `published`，正文 frontmatter `status: published`、`reviewed: "2026-12-25"`。
- 每个主题页含模块问题、学习目标、知识树/单元分工表、在技术演进主线中的位置、先修/关联/岗位路线、学习路线与可观察成果、研究前沿与开放问题、单元阅读顺序与检查方式；并含合法的内联 SVG 图（`role="img"`、`title`、`desc`，图注纯文本）。
- 主题页长度均 ≥2,500 非空白 / ≥800 汉字；部分主题页（如 `found.reasoning`、`harness.loop`、`multi.learning`）高于 6,000 字符建议值，作为综合与导航内容保留。
- 42 个主题 `check-agents-topic.mjs` 全部 `count: 0 / problems: []`；`agents-audit` 无未解析内部链接、缺 2024+ 来源、缺证据类型标记、跨单元重复 shingle（duplicates=0）。

### 2.3 方向级（4/4）

- `docs/design/16-agents-theory.md` 的六维数据：`storylines.json` 4 条九阶段主线纳入新增单元与 2024–2026 来源；`paths.json` 岗位路线覆盖全部主题且先修闭包正确（`embodied` 路径补入 `agt.found.reasoning`，`agent-app`/`agent-harness`/`llm-app` 补入深度研究与实时交互 Agent）；`agents.json` 方向/主题 `outcomes`（142 条）与 `frontier`（95 条）已同步；`requires` 无环、`related` 与跨域依赖由 `knowledge-report` 校验。
- 4 个方向页（`src/content/handbook/agents/{found,harness,infra,multi}.md`）与领域页 `agents.md` 互链全部解析；方向页 long-form 综合与导航、前沿、学习路线、检查方式齐全；复核指出的 2026 来源/会议与“预印本”统括表述已同步修正。
- 复核报告覆盖四方向全部主题：`agt.found`（5 组）、`agt.harness`（7 组）、`agt.infra`（5 组）、`agt.multi`（4 组）。

### 2.4 领域级（1/1）

- `src/content/handbook/agents.md` 与 `agents.json` 的领域/方向/主题/单元层级完整；`theory-report --domain agents --strict` 报告 `expected 240 / present 240 / issues 0`，`statusMismatch 0`。
- `knowledge-report.mjs`：0 errors / 0 warnings；全站 222 topics / 966 units / 1369 sources，`covered 222`，`reachable 206`；本轮新增 82 条来源（含后续补充的 `godel-agent-2024`）均被引用且通过类型/HTTPS/可追溯校验。
- 站点构建后 `scan-agents-render.mjs` 检查 240 个渲染页：`bad=0 / h1Bad=0 / katexBad=0 / rawDollarBad=0 / rawTexBad=0`；浏览器检查通过。

## 3. 自动化门禁记录（最终轮）

以下命令均在最终内容状态下执行（2026-12-25）：

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 领域覆盖/结构 | `node scripts/theory-report.mjs --domain agents --strict` | 240/240 页面、42/42 主题、193/193 单元、issues 0、statusMismatch 0 |
| 覆盖矩阵 | `node scripts/theory-report.mjs --domain agents --strict --write-coverage` | 写入 `docs/agents-theory/coverage.md`，3,281,084 非空白字符，0 问题 |
| 内容审计 | `node scripts/agents-audit.mjs --write` | issues 0、warnings 0、duplicates 0；length min 10,984 / median 14,464 / max 21,632 |
| 逐主题门禁 | `node scripts/check-agents-topic.mjs <topic>`（全部 42 个） | 42/42 `count: 0, problems: []` |
| 知识数据校验 | `node scripts/knowledge-report.mjs` | 0 errors、0 warnings；sources 1,369；covered 222/222 |
| 类型/内容检查 | `npm run check` | 0 errors、0 warnings（15 hints） |
| 生产构建 | `npm run build` | 1,187 页构建成功，Pagefind 索引完成 |
| 单元/知识测试 | `npm test` | 21/21 通过（含设计文档同步、知识数据、链接/资源/片段解析） |
| 浏览器检查 | `CHROMIUM_PATH=/root/.cache/ms-playwright/chromium-1148/chrome-linux/chrome npm run test:browser` | browser checks passed |
| 渲染扫描 | `node scripts/scan-agents-render.mjs` | pages 240、bad 0、katexBad 0、rawDollarBad 0、rawTexBad 0 |
| 设计文档同步 | `npm run docs:sync` | `docs/design/16-agents-theory.md` 与知识系统快照已更新并通过 `npm test` 的 `--check` |
| 任务清单 | `node scripts/sync-theory-tasks.mjs --domain agents` | topics 42、units 193、doneUnits 193；M4 已置 done |

补充：`python3 scripts/theory-briefs.py agents` 重新生成 42 份 `docs/agents-theory/briefs/*.md`，与最终 `keypoints`/`sources` 一致。

## 4. 本轮发现并修复的典型问题

独立复核采用“通读正文 + 复算手算 + arXiv/OpenReview/Crossref/官方文档核验 + 结构门禁”的方式，发现了结构门禁无法覆盖的实质问题。以下按类别记录修复（每份报告中的 blocker/major 逐项消项）：

1. **数值与统计口径重算**
   - 搜索树节点数由 $4^{12}$ 改为求和 $\sum_{k=0}^{12}4^k=22{,}369{,}621$（加速比 $5.78\times10^4$）；ReAct 10 轮串行延迟由 23 s 改为 33.5 s；ECE 示例失败数由 22 改为 18；DFS 最坏调用数改为 $O(k^L(1+m))$。
   - 记忆单元逐轮写入成本改为 30 token（总成本 890,000、节省 53.93%）；memory-handoff 窗口容量 147,000 改为 141,000（净增 99,000）；budget 触发步数 floor→ceil（16/21 步、+31.25%）；cache 成本公式删除多余的 $-D$。
   - 0-1 背包算例重算（预算 100 → A+B+D，收益 1.9；预算 90 → A+C+D，收益 1.7）；patch-test 返工成本改用“每正确接受补丁”口径（431,333 vs 490,000，阈值 >416,667 token）；chaining-routing 门控成本补入残余返工项（0.03035）；cache 回本改为 2 次使用（4.05 vs 6.00、$N\ge1.278$）；checkpoint 期望值改为精确递推（k=4: 110.21，无检查点 327.02）；state-machine DONE 表与不变量统一。
   - side-effects 重复副作用概率补全 post-failure-then-pre-failure 路径（P(1)=0.947625、522.5 次、$20,900）；tenancy 共享池由 M/M/1 改为精确 M/M/c（Erlang-C，Wq≈0.000765 s/0.2495 s），并统一 $\lambda_A$、$T_{\text{month}}$ 与成本分摊；autoscaling F/Q 去重（示例 5 而非 8）。
   - 多智能体评测 cost-stat 的 $p_{10}/p_{01}$ 定义互换与成本比公式修正（比值 10）；collective DeGroot 中间恒等式修正；safety-control Bonferroni $z=3.89$、阈值 ≈163/h；open-ended 重试次数与成本方向修正；self-modifying 单侧/双侧置信度统一（z=1.645、n≥271；Bonferroni z=3.29、n≥1083）；shared-memory 符号冲突、单调性与稳态坏比例重算。
   - 其他：a2a-mcp 组件数算例（672 vs 112、节省 83.3%）；bus-blackboard 轮询分区概率（轮询 0、随机 0.20% 区分）；disaster-recovery 单位 $60B\le RPO$；rollout 250 样本功效 32.6%（80% 功效需约 860/组）；event-log 去重表规模按每事件一行重算（1,000,000 行/天、128 MB/天、896 MB/7d）；fencing/queue-leases/consistency-recovery 区分冻结暂停与网络分区窗口；guardrails block 分支不再执行工具；idempotency 处理 failed/unknown 缓存；retry-lease 统一停止心跳；pending-actions 补偿仅针对已确认前驱。

2. **来源证据等级、会议与年份修正**
   - 依据 arXiv 注释/journal_ref、OpenReview、Crossref、ACL Anthology 与会议官网，批量更新 `sources.json` 与正文：LLM-Modulo（ICML 2024）、Plan-and-Act（ICML 2025）、Illusion of Thinking（NeurIPS 2025）、DeepSeek-R1（Nature 2025 版）、CaMeL（SaTML 2026）、ToolPrivBench（Findings of EMNLP 2026）、MCP Security Survey（ACM TOSEM 2026）、Protocol Exploits（ICT Express 2026）、mcp-faults-2026（NeurIPS 2026 poster）、CiteGuard（ACL 2026 Main）、WebDancer（NeurIPS 2025）、τ-bench（ICLR 2025）、DeepResearch Bench（ICLR 2026 Poster）、Agents That Matter（TMLR 2025）、METR Horizon（NeurIPS 2025）、ReTool（ICLR 2026）、Agentic RL Survey（TMLR 2026）、AbstentionBench（NeurIPS 2025）、Voyager（TMLR 2024）、MAPPO（NeurIPS 2022 D&B）、ADAS（ICLR 2025）、DGM（ICLR 2026）、SEAL（NeurIPS 2025）、Absolute Zero（NeurIPS 2025 spotlight）、Secret Collusion（NeurIPS 2024）、AgentGym-RL（ICLR 2026 Oral）、MAGRPO（AAAI 2026）、Gödel Agent（ACL 2025 main，新增来源）、why-multi-fail（NeurIPS 2025）、MultiAgentBench（ACL 2025）、HAL（ICLR 2026）、Agent-as-a-Judge（ICML 2025）、AgentPrune（ICLR 2025）、TheAgentCompany（NeurIPS 2025）、AgentSociety（iFuture 2026）、Prompt Infection（ESORICS 2025 Workshops）、Social Conventions（Science Advances 2025）、Guo Survey（IJCAI 2024）、A2A 规范（v1.0.0，2026-03-12）、VALL-E（IEEE TASLP 2025 期刊版）、Uncertainty UQ（Neural Networks 2026 期刊版）等。
   - 删除“上述工作均为预印本”“尚未经同行评议”等过时统括句，保留“特定配置/任务集/模型下结果”的限定；同步 `agents.json` 的 frontier `kind`/`summary` 与主题/单元 sources 绑定。

3. **学术归因与边界**
   - 修正 FactConsolidation 归属：该任务属于 MemoryAgentBench 的“选择性遗忘（selective forgetting）”维度（并非准确检索维度），统一更新 memory 主题 5 个文件与 `agents.json` keypoint。
   - 修正 Anthropic orchestrator-workers 适用条件（无法预先预测子任务的复杂任务，而非“任务可清晰拆解”）；MetaGPT 会议由 ICML 2024 改为 ICLR 2024；A2A 规范年份/版本统一为 2026 v1.0.0。
   - 修正 BrowseComp 判分（LLM 裁判按语义等价 + 校准误差，非精确匹配）；GAIA 划分改为 166 验证 + 300 测试；Windows Agent Arena 改为 6 领域（11 程序/应用）、154 任务；AgentHarm 改为 110 任务（440 增强）、104 工具（每行为 2–8 个）。
   - 修正 ReWOO 全称（Reasoning WithOut Observation）、rStar 推理时不微调（rStar-Math/Agent Q 才更新参数）、ToolMaze 基准命名、Blocksworld `stack` 前提/效果、A* 重开节点伪代码、MCP Registry/Extensions 与规范正文归属、能力协商方向性、RFC 8693 非核心授权要求、gVisor systrap 默认与 ptrace 弃用、MemoryAgentBench 四能力表述、Park et al. 反思引用标注等。
   - 补充 learning-agent 可解释性缺口与审计、checkpoint 阶段边界检查点、Gödel Agent 机制与对比、self-modifying 单侧检验口径、tenancy 成本分摊等覆盖补强。

4. **结构与链接修复**
   - 修复 `](source/...)`、`](source=...)` 等错误链接写法（`mcp-gateway.md` 3 处、`recovery.md` 1 处、`tool-supply.md` 1 处），使其按 `source:` scheme 正确解析为来源 URL；渲染扫描与 catalog 测试随后通过。
   - 修复 `found/reasoning.md` SVG 箭头（1→4 改为 3→4 并保留 3→5）、`permissions.md` 悬空/重复箭头、`reflection.md` 虚线连接、`workspace.md` 箭头样式；`multi/protocols` 与 `infra/deployment` 主题页 SVG desc 同步。
   - 消除跨单元 28 字符 shingle 重叠警告（runtime、permissions、realtime、multi.eval/learning 等 8 处），最终 `agents-audit` warnings 0。

## 5. 数据与知识结构一致性

- 42 个主题 `status` 全部为 `published`，与正文 frontmatter 一致；`statusMismatch: []`。
- 领域 4 方向 / 42 主题 / 193 单元与 `src/content/handbook/agents` 页面一一对应（present 240 / expected 240）；新增 2 主题（`agt.harness.research`、`agt.harness.realtime`）与 11 单元（replan、calibration、learned-search、code-action、guardrails、snapshot-restore、durable-exec、tool-supply、ecosystem、group、agentic-rl）与调研记录一致。
- 六维：`storylines.json` 四方向主线、`paths.json` 岗位覆盖、`agents.json` outcomes/frontier/keypoints 与 `sources.json` 引用全部通过 `knowledge-report` 校验，无悬空来源/未知 ID/先修环。
- 2024+ 来源与证据类型标记每单元 ≥1；`agents-audit` 未报告缺失证据、未解析链接或跨单元长 shingle 重复。

## 6. 中断与恢复记录

- 写作阶段按主题分批启动子 Agent（并发上限 20），每个主题完成即运行 `check-agents-topic` 与 `agents-audit`，发现门禁/重复/公式问题即由主 Agent 修复；240 个页面文件最终全部落盘。
- 独立复核阶段共启动 21 个主题组复核 Agent（覆盖 42 个主题）；其中 7 个曾被判 Fail 的主题在修复后启动 4 个复验 Agent（`recheck-*.md`）确认全部 blocker/major 修复。
- 修复阶段按复核报告并行派发 19 个修复 Agent（每个负责 2–3 个主题组），主 Agent 统一处理 `sources.json`/`agents.json`/`paths.json` 数据同步、跨单元重叠、错误链接与 FactConsolidation 归属修正。
- 构建验证阶段修复了错误 source 链接、货币 `$` 字面量导致的渲染扫描告警与 catalog 断链，随后完整重跑 `npm run check/build/test/test:browser`、渲染扫描与全量门禁。

## 7. 真实剩余缺口（不粉饰）

1. **检索环境限制**：WebSearch 工具在本会话不可用，Google/DuckDuckGo 搜索页被反爬拦截；知识更新依赖 arXiv API/HTML、OpenReview、Crossref、ACL Anthology、会议官网与少量官方文档直连，无法做开放式网页搜索与全面灰色文献核查。
2. **全文与付费数据库限制**：无 ACM/IEEE/Springer/Elsevier 付费全文访问；部分 2026 预印本/研讨会论文仅核对摘要、Comments 与会议元数据，未逐篇复现实验；少数学术结论的页码/最终版式需按正式出版版本复核（例如 `uncertainty-uq-2026` 期刊版在线状态、`livelock-2026` 的 IEEE TPS 2026 最终信息）。
3. **来源状态持续演进**：2026 年新接收论文（NeurIPS 2026 poster、ICLR 2026、ACL 2026、AAAI 2026 等）的最终出版状态、页码与补充实验可能更新，正文与 `sources.json` 需在后续定期复核。
4. **文档与价格快照**：Anthropic/OpenAI/Google 等官方文档按 2025–2026 快照；部分页面曾遇 403/区域限制（如 `claude-subagents-docs`、`openai-function-calling` 等），相关字段以 `sources.json` 记录为准，上线前须按当年官方文档复核。
5. **主题页与单元篇幅**：部分主题页（8k–11k 非空白字符）与单元页（最高 21.6k）高于内容简报的 3k–6k/8k–11k 建议区间，内容为实质综合、推导与算例，非注水；若需严格压缩，应另做一轮不删覆盖的压缩审校。
6. **理论归属与跨域重叠**：`ev` 领域与 `core` 领域正文已存在，但 Agent 评测统计、Agentic RL 训练等仍有少量“最小推导 + 跨域链接”的边界说明；`docs/agents-theory/research/agt.*.md` 调研笔记中个别段落未随最终数据同步更新（如 `agt.harness.md` 的 patterns 单元数、`agt.infra.md` 的 workspace 来源说明），仅影响笔记阅读，不影响正文与数据。
7. **未逐项修复的 minor/nit**：复核报告中少量 cosmetic nit（如主题页长度、个别措辞与链接文本简称、伪代码注释）未逐项修改；`agents.json` 中 `openai-function-calling`/`openai-structured-outputs` 来源缺少 `verified` 字段（正文按 403 未核验标注）；这些不阻断验收，但已记录为后续打磨项。
8. **人工审读边界**：四级验收依赖自动化门禁 + 多组独立复核 + 主 Agent 复算，不包含真实企业流量、线上回放或领域专家访谈；基础设施与安全相关结论应按企业法务与安全团队复核后使用。

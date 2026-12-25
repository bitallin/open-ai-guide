# Agent Loop 与状态机 / 工具定义与函数调用 独立复核报告

- 复核日期：2026-12-25
- 复核范围：`agt.harness.loop`、`agt.harness.tools` 两个主题页及 10 个单元页，共 12 个文件：`src/content/handbook/agents/harness/loop.md`、`src/content/handbook/agents/harness/loop/{cycle,state-machine,side-effects,budget-control,code-action}.md`、`src/content/handbook/agents/harness/tools.md`、`src/content/handbook/agents/harness/tools/{schema,call-parse,errors,retrieval,learning}.md`。
- 复核方法：用 Read 完整通读 12 个文件；运行 `node scripts/check-agents-topic.mjs agt.harness.loop` 与 `node scripts/check-agents-topic.mjs agt.harness.tools`；用 Python 复算全部手算示例、公式与伪代码边界；对照 `src/data/knowledge/domains/agents.json` 与 `src/data/knowledge/sources.json`；用 `curl` 抽查 arXiv abs/HTML（CodeAct 2402.01030、DeepResearcher 2504.03160、Livelock 2612.09306、MCP Faults 2610.32555、AI Code Sandboxes 2606.08433、ToolPrivBench 2606.20023、Code as Agent Harness 2605.18747、Full-Duplex-Bench 2503.04721、Search-R1 2503.09516、ReTool 2504.11536、R1-Searcher 2503.05592、Agentic RL Survey 2509.02547、MCP Security Survey 2503.23278）与 Anthropic 工程博客原文。
- 统计：单元页 10 个；单元页非空白字符约 139,066，汉字约 69,675；含 2 个主题页共 153,121 非空白字符、75,378 汉字。单元页长度 11,808–15,730 非空白字符（目标 7,000–11,000），主题页 `loop.md` 6,669 / `tools.md` 7,386（目标 3,000–6,000），均超目标但结构完整。
- 重要时间说明：复核期间 `src/data/knowledge/sources.json` 于 2026-12-25 14:07 UTC 更新（14:32、14:43 UTC 再次更新），本范围引用的 5 条来源被从“预印本/综述预印本”改为同行评议（见第 2、6 节）；14:43 UTC 又将 `livelock-2026` 的 venue 改为 IEEE TPS 2026（note 仍为“预印本（arXiv 页面注明已被 IEEE TPS 2026 接收）”）。12 个正文文件 mtime 为 12:47–13:00 UTC，尚未同步。本报告按截至 2026-12-25 14:46 UTC 的 `sources.json` 核对（本范围引用来源的元数据自 14:43 UTC 起未再变化）。

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| `agt.harness.loop` | 5 个：`cycle`、`state-machine`、`side-effects`、`budget-control`、`code-action` | Pass with fixes | 1 个 blocker：`side-effects` 的 `P(1)` 公式漏项，导致 `P(1)=0.947375`、`P≥2=0.0525`、525 次、21,000 美元全错（应为 0.947625、0.05225、522.5 次、20,900 美元）；4 个 major：`state-machine` 表 1 的 `human_accepted` 与不变式/证明冲突、检查点成本一阶近似未标注（不检查点精确值约 327 而非 201）、`budget-control` 伪代码在 `execute` 前比较 `obs_hash` 且计数器未更新、`side-effects` 例 2 的 2% 分母不一致；另有若干 minor/nit。 |
| `agt.harness.tools` | 5 个：`schema`、`call-parse`、`errors`、`retrieval`、`learning` | Pass with fixes | 0 个 blocker；5 个 major：5 条来源的 evidence 标注与当前 `sources.json` 不一致（MCP Faults→NeurIPS 2026、ReTool→ICLR 2026、Agentic RL Survey→TMLR 2026、ToolPrivBench→Findings of EMNLP 2026、MCP Security Survey→ACM TOSEM 2026），涉及 5 个单元 20+ 行约 30 处及主题页；minor：`retrieval` 的 `S_k` 符号冲突、`call-parse` 修复轮假设与“25% 的非法调用”措辞、`errors` “第 K+1 次重试” off-by-one、`tools.md` 前沿中 R1-Searcher/Agentic RL 未挂来源链接。 |

## 2. 逐单元发现

### `agt.harness.loop.cycle` observe-think-act 循环

- [minor] `src/content/handbook/agents/harness/loop/cycle.md:45,53,65` — 符号 `$a_t$` 同时表示动作（`ToolCall(a_t)`，45/47 行）与模型输出 token 数（53/57/65/66/104 行）。建议动作改用 `$\alpha_t$`（与 `budget-control` 的动作签名一致）或输出 token 改用 `$A_t$`，并同步 57、66、104、252 行。
- [nit] `src/content/handbook/agents/harness/loop/cycle.md:130-154` — 伪代码第 143 行使用 `parse_retries`、153 行重置，但初始化段（133–134 行）只写了 `s ← init(...)`、`t ← 0`；建议补 `parse_retries ← 0`。
- 数值复算：`L1=800+1,200+300+1,500+200=4,000`、`d=250+1,200=1,450`、`L2=5,450`；`C1=4,000×3e-6+250×15e-6=0.01575`；`I(20)=80,000+275,500=355,500`、`C(20)=1.0665+0.075=1.1415`；`I(40)=160,000+1,131,000=1,291,000`、`C(40)=3.873+0.15=4.023`；`4.023/1.1415=3.52`；压缩 40 步 `40×6,000=240,000`、`0.72+0.15=0.87`；`q=0.05`：`q^2=0.0025`、`E[N]=1.05`；`q^3=0.000125`、`E[N]=1.0525`；`1-(1-0.0025)^100=0.2214`。全部一致。
- 来源核对：Anthropic Agent SDK 博客（2025）的 “gather context → take action → verify work → repeat” 与 “give Claude a computer” 经抓取核对一致；Full-Duplex-Bench（ASRU 2025）摘要中的 pause handling、backchanneling、turn-taking、interruption management 一致；ReAct（ICLR 2023）、Streaming messages（2025 官方文档）标注一致。
- 亮点：上下文长度二次增长的归纳推导、20/40 步账本、解析重试概率模型与 100 步放大、流式/并行/全双工边界表、6 条误区；手算全部可复算，是本主题最干净的单元之一。

### `agt.harness.loop.state-machine` 状态机与显式状态

- [major] `src/content/handbook/agents/harness/loop/state-machine.md:197` 与 `:43,78,86,231` — 表 1 的 `DONE` 行“允许进入的事件”含 `human_accepted`，但不变式 (b)（78 行）、归纳证明第 3 种情形（86 行）与自测（231 行）都写“`DONE` 只能由 `VERIFY` 状态在 `verify_passed` 事件下进入”；表与证明/自测直接冲突。建议二选一：删除 `human_accepted`，或把不变式改为“`DONE` 只能由 `VERIFY` 在 `verify_passed` 或 `human_accepted` 下进入”，并同步 86、231 行与 197 行表。
- [major] `src/content/handbook/agents/harness/loop/state-machine.md:118,166-168,233-234` — 检查点成本模型把一阶近似写成精确期望。`q` 在符号表（55 行）是“单步失败概率”，按独立失败、失败后从最近检查点重启复算（`T=100, q=0.02, c_c=0.2`）：精确总成本 `k=1: 122.04`、`k=4: 110.21`、`k=5: 110.29`、`k=20: 125.47`、不检查点 `327.02`（浪费 227.02 步），而表中为 120/108/108/120/201。`k*≈4.47` 与“取 4 或 5 最优”的结论仍成立，但“不检查点期望成本约 201、接近两倍”不成立（约 3.0 倍）。建议在假设中明确“至多一次失败/一阶近似（`qT≪1`）”，或改用精确递推/仿真值并更新 118、166–168、233–234 行。
- [minor] `src/content/handbook/agents/harness/loop/state-machine.md:96` — “若去掉计数器，根据鸽巢原理……必然重复某个状态 `$(s,c)$`”中不应再有 `$c$`；去掉计数器后应为状态 `$s$`，建议改为“重复某个状态 `$s$`（或 `$(s,h)$`）”。
- [nit] `src/content/handbook/agents/harness/loop/state-machine.md:43,78` — 不变式定义写作 `$I(s)$`，证明使用 `$I$`（含历史）；建议统一为 `$I(s,h)$` 或在定义处说明含历史谓词。
- 数值复算（除上述近似）：`C(k)=99+k+20/k` 表值 120/111/108.67/108/108/108.33/111/120 全部一致；`k*=√20≈4.47`；重放 20×0.01=0.2 s、20×2=40 s、相差 200 倍；7×31=217、3×30=90；均一致。
- 来源核对：LangGraph Documentation（2026）、LangGraph Persistence/Interrupts（2024）、Temporal Documentation（2025）、Anthropic 长任务 harness（2025）与 `sources.json` 年份/类型一致；有状态图、检查点、确定性重放/活动的机制描述与官方文档口径一致。
- 亮点：守卫状态机定义、审批不变式的归纳证明、有限状态+计数器的终止上界、事件流/重放与“重放不重新采样模型”、检查点间隔求导与手算、6 条误区；机制与证明设计是本主题最强部分之一。

### `agt.harness.loop.side-effects` 副作用与工具执行边界

- [blocker] `src/content/handbook/agents/harness/loop/side-effects.md:85-93,159-169,171,256` — `P(1)` 公式漏掉“某次执行后响应失败（post）之后、剩余尝试全部执行前失败（pre）”的路径：85–87 行只统计“前 m−1 次 pre、最后一次 post”，漏了 post 发生在第 k<m 次、之后全部 pre 的 m−1 种情形。正确形式为
  `P(1) = s(1-p_pre^m)/(1-p_pre) + m·p_post·p_pre^{m-1}`。
  代入 `m=3, p_pre=p_post=0.05, s=0.90`：正确 `P(1)=0.947625`（原文 0.947375）、`P≥2=0.05225`（原文 0.0525）；10,000 次操作重复 `522.5` 次（原文 525），损失 `20,900` 美元（原文 21,000）。171 行“重复率是 5.25%”应为 5.225%；256 行自测答案同步修正。另 93 行“若 `p_pre=0`……重复概率随 `m` 上升”不成立：`p_pre=0` 时 `P≥2=p_post`（`m≥2` 与 m 无关，`m=1` 为 0）。
- [major] `src/content/handbook/agents/harness/loop/side-effects.md:175-179` — 例 2 分母不一致：句首说“2% 的重试发生在窗口过期之后”，算式 `10,000×0.02×0.5=100` 却把 2% 当成“2% 的操作”。按例 1 的 525（修正后 522.5）次重试计算，2% 过期、其中一半首次已成功，残留约 `5.2` 次（成本约 209 美元），不是 100 次/4,000 美元。建议二选一：改写为“2% 的操作其重试发生在窗口过期之后”并保留 100 次/4,000 美元；或按重试口径改为约 5.2 次/约 209 美元，并把“从 21,000 降到 4,000”同步改为 20,900→209（或 100×40）。
- [minor] `src/content/handbook/agents/harness/loop/side-effects.md:119-146` — 伪代码只检查 `rec.status == "succeeded"`（124 行），没有检查 `rec.status == "unknown"`；同一 `op_id` 再次进入时会落到 12–14 行直接重试，与 19 行注释 `reconcile_before_retry` 及正文“不能直接当作失败/不直接重试”不一致。建议在 3 行后加 `if rec is not None and rec.status == "unknown": return unknown(op_id, "reconcile_before_retry")`，或把对账前置。
- [minor] `src/content/handbook/agents/harness/loop/side-effects.md:122` 与 `:45` — `op_id = stable_id(task_id, step_id, tool, canonical_hash(args))` 含 `step_id`，而 45 行说“`op_id` 在一次逻辑操作的所有重试中保持不变”；若重规划后在新 step 重试同一逻辑操作，`step_id` 变化会生成新 `op_id`。建议明确 `step_id` 是跨重试稳定的逻辑步骤 ID，或从 `op_id` 中去掉 `step_id`、仅作审计字段。
- [minor] `src/content/handbook/agents/harness/loop/side-effects.md:101` 与 `src/content/handbook/agents/harness/loop/code-action.md:94` — 两段 AI Code Sandboxes 测量总结近乎逐字重复（最长公共子串 139 字符）；建议 `code-action` 只保留一句结论并链接 `side-effects` 的详细测量，避免跨单元复制。
- 数值复算（除上述）：`P(0)=0.05^3=0.000125`；修正后 `P≥2=0.05225`；幂等键按操作口径 `10,000×0.02×0.5=100`（算术成立，问题在分母）；审批 vs 补偿 `0.1×5=0.5>0.2`、`0.01×5=0.05<0.2`；日志 `60×3 KB=180 KB`、`5,000×180 KB=900 MB`、30 天 `27 GB`；均一致（除 `P(1)` 与例 2 分母）。
- 来源核对：CodeAct（ICML 2024）17 个 LLM、API-Bank+新基准、最高 20%、7k CodeActInstruct、CodeActAgent（Llama2/Mistral）与 arXiv 摘要一致；AI Code Sandboxes（arXiv 2606.08433）六轴/五产品/~0 天/0–471+ 天/不排名/microVM×持续公开 fuzzing 未占用与摘要一致；Anthropic 长任务 harness 的 feature list、`passes` 字段、git 提交/进度文件与博客一致；Stripe 幂等文档（2024）标注一致。
- 亮点：副作用四元组分类、超时歧义重复写模型（除漏项）、幂等键残留与审批/补偿判据、受控网关/沙箱/日志/工件持久化、7 条误区；AI Code Sandboxes 与长任务 harness 证据使用克制、标注清楚。

### `agt.harness.loop.budget-control` 预算、步数与终止控制

- [major] `src/content/handbook/agents/harness/loop/budget-control.md:132-141` — 伪代码无进展检测顺序与状态更新有误：132 行在 139 行 `execute(a)` 之前就使用 `obs_hash(a)`（此时还没有观测），`last_m_signatures` 与 `consecutive_failures` 从未更新；141 行才把 `(a,o,state_hash())` 追加历史。建议改为先执行得到 `o`，再计算观测哈希、与历史/窗口比较并更新 `last_m_signatures` 与 `consecutive_failures`；`terminal(o)` 之外也应处理模型 Final/Terminate（或注明本伪代码只覆盖工具动作）。
- [minor] `src/content/handbook/agents/harness/loop/budget-control.md:231,236` — Livelock 的“提前中止仍有 5.0%–20.0% 残留”来自论文 URL 通道、控制器强制配置；231 行在“控制器强制执行验收阈值”后未加通道限定，236 行在通用数字后直接写“提前中止残留 5.0%–20.0%”，建议补“URL 通道/强制配置下”。
- [nit] `src/content/handbook/agents/harness/loop/budget-control.md:127` — “任一维度 `U ≥ B` or 步数 `≥ B.step`”中 `U` 已含步数分量（37 行），后半冗余；可简化为“任一维度 `U ≥ B`”。
- [minor] `src/content/handbook/agents/harness/loop/budget-control.md:231,236,255` 与 `src/content/handbook/agents/harness/loop.md:76` — `sources.json` 已将 `livelock-2026` 的 venue 更新为 IEEE TPS 2026，note 为“预印本（arXiv 页面注明已被 IEEE TPS 2026 接收）”；正文仍只写“预印本，2026”。建议改为“预印本（已被 IEEE TPS 2026 接收）”或“IEEE TPS 2026（预印本）”，保留“预印本”定性。
- 数值复算：`p=0.2` 的 `E[N]` 表（N=1/3/5/10/20/30：1、2.44、3.3616、4.4631、4.9424、4.9938）与放弃概率 `0.8^N`（0.8、0.512、0.3277、0.1074、0.0115、0.0012）全部一致；30 步 `30×12,500=375,000`、费用 `1.08+0.225=1.305`、剩 `125,000/12,500=10` 步、墙钟 `1,200 s=20 min`；压缩后 `255,000`/`0.945`；子代理 `(200,000-40,000)×0.9=144,000`、`36,000`/`28,000`；搜索 `0.15×0.5=0.075<0.1`、`0.3×0.5=0.15>0.1`；全部一致。
- 来源核对：Livelock（arXiv 2612.09306）摘要/HTML 核对 5 个开源 LLM、URL 与 RAG 两通道、4 种运行配置、4.60%→41.79%、AILD>70%、URL 通道强制配置 0.0%、RAG 77.4% vs 61.6% 一致；DeepResearcher（arXiv 2504.03160）摘要 “up to 28.9 / up to 7.2” 一致；Anthropic 长任务/上下文博客与 Stripe 2024 标注一致。
- 亮点：四类预算分工与“为什么不能只设 max_steps”、重试期望与边际收益比 `Vp/c` 与 N 无关的推导、无进展检测多信号、预算分配与收尾、搜索边际判据、活锁证据条件化；手算丰富且大多可复算。

### `agt.harness.loop.code-action` 代码作为行动（CodeAct）

- [minor] `src/content/handbook/agents/harness/loop/code-action.md:125,140` — 伪代码只在循环外做一次 `policy_allows(code)`（125 行），140 行 `revise(code, o)` 生成的新代码未再检查策略；修订可能加入不允许的 import/网络/写操作。建议把 `policy_allows(code)` 放进每次尝试循环（或修订后立即重检）。
- [minor] `src/content/handbook/agents/harness/loop/code-action.md:127-141` — 失败后在同一沙箱会话重试，未说明是否回滚失败尝试的会话状态（文件/变量/外部副作用）；正文 91/114 行强调复用会累积状态，建议在伪代码加“失败后按策略重建/快照回滚会话”或注明由配额/幂等键处理。
- [nit] `src/content/handbook/agents/harness/loop/code-action.md:94` 与 `side-effects.md:101` 的 AI Code Sandboxes 总结重复（见 `side-effects` 项）。
- 数值复算：`c_rt=6,000×3e-6+200×15e-6=0.021`；10 次 `0.21`、`40 s`；`C_code=0.018+0.012=0.030`、`4.5 s`；比值约 1/7、1/9；含增长 `136,500 token`、`0.4095+0.03=0.4395`、14.65 倍；冷启动 `20×1.6=32 s`、复用 `1.5+2=3.5 s`、省 28.5 s；`P_fail=0.15×0.05^2=0.000375`、`E[N]=1+0.15+0.0075=1.1575`；`60×12+80=800`、`10×200=2,000`；全部一致。
- 来源核对：CodeAct（ICML 2024）17 个 LLM、API-Bank+新基准、最高 20%、7k CodeActInstruct、Llama2/Mistral CodeActAgent 与 arXiv 摘要一致；Code as Agent Harness（arXiv 2605.18747）三层与开放挑战与摘要一致；AI Code Sandboxes 与摘要一致；Anthropic Agent SDK 2025 博客一致。
- 亮点：动作即代码/混合模式/回合成本模型推导、JSON vs CodeAct 成本与延迟账本、沙箱控制项表、错误回填与验证、7 条误区；算例完整、边界清楚。

### `agt.harness.tools.schema` 工具定义与 JSON Schema

- [major] `src/content/handbook/agents/harness/tools/schema.md:187` — 当前 `sources.json` 已把 `toolpriv-2026` 标为“同行评议（Findings of EMNLP 2026）”、`mcp-security-survey-2025` 标为“同行评议期刊综述（ACM TOSEM 2026）”，正文仍写“ToolPrivBench（预印本，2026）”“MCP 安全综述（综述/预印本，2025）”，且末尾“上述预印本与综述”随之失准。建议改为“ToolPrivBench（同行评议，Findings of EMNLP 2026；arXiv 2026）”“MCP 安全综述（同行评议期刊综述，ACM TOSEM 2026；arXiv 2025）”，末句改“上述论文与综述”。
- [nit] `src/content/handbook/agents/harness/tools/schema.md:70` — “对 N 求差”建议改为“对 N 差分/求导”。
- 数值复算：40 工具 `(32,000-2,000-500-8,400)/1,200=17.58→17`；80 工具 `12,700/1,200=10.58→10`；少 7 轮（41%）；占比 `8,400/20,900=40.2%`、`16,800/29,300=57.3%`；128k 下 `150×220=33,000`（25.8%）、`500×220=110,000`；`E0=1,524`、`E1=1,332`、省 192（12.6%）、10,000 次 1.92M、临界 `0.1467`、p1=0.15 时 `-6 token`；全部一致。
- 来源核对：JSON Schema 2020 标准；Anthropic 工具博客（2025）的合并/命名空间/返回信噪比/评测与博客一致；Claude/OpenAI/Anthropic 文档（2024/2025）标注一致；MCP spec 2025 的 `tools/list`/`tools/call` 一致；MCP 安全综述的工具投毒/跨 server 阴影与 arXiv HTML 一致（仅 evidence 类型需更新）。
- 亮点：工具定义四元组、上下文预算公式与可用轮数手算、校验前移期望成本与临界非法率、扁平/必填/枚举/额外字段权衡、目录膨胀与选择准确率、7 条误区；推导与账本清晰。

### `agt.harness.tools.call-parse` 函数调用解析与参数校验

- [major] `src/content/handbook/agents/harness/tools/call-parse.md:229` — `mcp-security-survey-2025` 当前为 ACM TOSEM 2026 同行评议期刊综述，正文仍写“综述/预印本，2025”；改为“同行评议期刊综述（ACM TOSEM 2026；arXiv 2025）”。
- [minor] `src/content/handbook/agents/harness/tools/call-parse.md:92-98` — 修复轮模型未说明“一轮修复一个失败调用还是全部失败调用”：`m(1-p)/q` 只在“每轮只修一个非法调用”时成立；若一轮同时修多个，期望轮数不同（独立成功率 q 时约为 `q^{-m(1-p)}`）。建议明确“每轮修复一个失败调用”的假设，或改写公式。
- [minor] `src/content/handbook/agents/harness/tools/call-parse.md:178` — “设 25% 的非法调用会在执行期失败”字面是“非法调用中的 25% 失败”（则期望失败成本 `0.25×0.25×3,000=187.5`，不是 750）；按后文 `0.25×3,000` 应改为“设 25% 的调用非法且都会在执行期失败”。
- 数值复算：`0.9^6=0.531441`、`1/0.5314=1.8817`、`2000/0.5314=3763`；`0.6/0.95=0.6316`、`2000+757.9=2758`、省 1005（26.7%）；`1+0.25/0.8=1.3125`、`2000+468.75=2468.75`；`0.25×3000=750`、`40+468.75=508.75`、差 241.25；`q=0.4` 时 `2937.5`；`0.03×2500=75`；全部一致（除 178 行措辞）。
- 来源核对：Claude 文档 2024 的 `tool_use`/`tool_result`/`is_error`、OpenAI Agents SDK 2025、OpenAI 函数调用 2025、JSON Schema 2020、结构化输出 2025、MCP spec 2025 标注一致；MCP 安全综述仅 evidence 类型需更新。
- 亮点：解析/绑定/五层校验流水线、保守类型转换 roundtrip 判据、并行全成功/修复期望模型、依赖与写冲突、结构化错误字段、8 条误区、4 道自测；工程判据具体可执行。

### `agt.harness.tools.errors` 错误处理与重试语义

- [major] `src/content/handbook/agents/harness/tools/errors.md:118,222,231,253,261` — 当前 `sources.json` 将 `mcp-faults-2026` 标为“同行评议（NeurIPS 2026 poster）”，正文多处写“预印本”，且 231 行“本单元的证据由预印本与官方文档构成”、261 行“标注为预印本”随之失准。建议统一改为“同行评议（NeurIPS 2026；arXiv 2026）”，231 行改“同行评议与官方文档”，261 行同步；可保留“具体故障类型/指标以原文为准”但删“该文是预印本”。
- [minor] `src/content/handbook/agents/harness/tools/errors.md:82` — “第 `$K+1$` 次重试带来的边际成功率增量” off-by-one：`K` 是最大重试次数，`S_K-S_{K-1}=p(1-p)^K` 是“第 K 次重试（第 K+1 次尝试）”的增量；改为“第 K 次重试（第 K+1 次尝试）”。
- [nit] `src/content/handbook/agents/harness/tools/errors.md:122-142` — 伪代码未在成功时累计 `total_cost`（只在失败时加 `e.cost`），预算检查仅在失败后；若以总预算约束，建议每次尝试后都计入成本并检查（或注明 `total_cost` 仅计失败重试成本）。
- 数值复算：`0.35^5=0.005252`、`S4=0.99475`、`E[N]=1.5304`、`E[D]=0.4433`；`K=2`：`S2=0.9571`、`E[N]=1.4725`、`E[D]=0.2975`、差 0.0376/0.1458；`q=0.08` 的 `0.086912/8,691.2`、`q=0.30` 的 `0.417`；`10,000×0.05=500`、`×20=10,000`；`60×0.417=25.0`、`60×0.3^4=0.486`；全部一致。
- 来源核对：MCP Faults（arXiv 2610.32555）摘要 “scale does not purchase fault tolerance” 一致（仅 evidence 类型需更新）；Temporal 2025、Stripe 2024、Claude 2024、MCP spec 2025 标注一致。
- 亮点：四类错误定义与可重试判定、几何截断推导与边际递减、退避期望等待、重试放大正反馈、幂等键稳定/覆盖/有效期、错误对象三类读者、分诊账本；7 条误区与 4 道自测完整。

### `agt.harness.tools.retrieval` 工具检索与选择

- [major] `src/content/handbook/agents/harness/tools/retrieval.md:117,246,252,277` — `toolpriv-2026` 当前为“同行评议（Findings of EMNLP 2026）”，正文 4 处写“预印本，2026”；建议统一改为“同行评议（Findings of EMNLP 2026；arXiv 2026）”。
- [major] `src/content/handbook/agents/harness/tools/retrieval.md:127,243,252` — `mcp-security-survey-2025` 当前为“同行评议期刊综述（ACM TOSEM 2026）”，正文 3 处写“综述/预印本，2025”；且 252 行“本单元的证据横跨同行评议论文、预印本、标准与官方文档”在更新后已无预印本来源，改为“同行评议论文、标准与官方文档”（或保留“综述”）。
- [minor] `src/content/handbook/agents/harness/tools/retrieval.md:41,45,69,99,138` — 符号 `$S_k$` 同时表示“候选集”（41/45/138 行）与“召回后选择正确率”（69/99/101/168 行）；建议候选集改 `$C_k$`（同步 45、138–146 行伪代码），概率保留 `$S_k$`；另 99 行的 `$E$` 未列入符号表（101 行才文字定义），建议补表。
- [nit] `src/content/handbook/agents/harness/tools/retrieval.md:87` — “超过 545 个工具”边界精确：`545×220=119,900≤120,000`，`546×220=120,120>120,000`；可写“≥546 个工具”。
- 数值复算：`150×220=33,000`；`6×220+60+120=1,500`；22 倍；20 轮 660,000/30,000；545.45；`0.96×0.88×0.92=0.777216`；`0.72×0.9=0.648`；`0.648/0.8096=0.8004`；0.75 时 0.607；`0.9^9=0.3874`、`0.9^49=0.0057`、`0.9^5=0.5905`；`0.95×0.96×0.81=0.7387`、0.729、0.85 时 0.661；`0.96×0.88×0.70=0.591`；全部一致。
- 来源核对：Gorilla（NeurIPS 2024；arXiv 2023）、ToolLLM（ICLR 2024；arXiv 2023）标注一致；MCP spec 2025/架构 2025、Anthropic 博客 2025、OpenAI 文档 2025、CodeAct ICML 2024 一致；MCP 安全综述工具投毒/跨 server 阴影与 arXiv HTML 一致（仅 evidence 类型需更新）。
- 亮点：两段式定义与 Recall@k 上界、候选规模 top-1 指数模型、端到端成功率分解与 break-even 召回、路由收益/错误、权限过滤、Gorilla/ToolLLM 机制与边界、代码模式、9 条误区、4 道自测；推导与算例扎实。

### `agt.harness.tools.learning` 工具学习与自我调用

- [major] `src/content/handbook/agents/harness/tools/learning.md:119,131,256,280` — `re-tool-2025` 当前为“同行评议（ICLR 2026）”，正文写“预印本，2025”；改为“同行评议（ICLR 2026；arXiv 2025）”。
- [major] `src/content/handbook/agents/harness/tools/learning.md:119,131,249,256,282` — `agentic-rl-survey-2025` 当前为“同行评议期刊综述（TMLR 2026）”，正文 5 处写“综述/预印本，2025”；改为“同行评议期刊综述（TMLR 2026；arXiv 2025）”。
- [nit] `src/content/handbook/agents/harness/tools/learning.md:131` — 更新后本句应写“Search-R1（COLM 2025 同行评议）、ReTool（ICLR 2026 同行评议）、Agentic RL 综述（TMLR 2026 同行评议期刊综述）为同行评议，R1-Searcher 为 2025 预印本”。
- 数值复算：`50,000×8×4=1,600,000`；`×0.12=192,000`；`×80=15.36×10^6`；`×0.001=1,600`；5%/20% → 80,000/320,000；阈值 0.85；`p_tool=0.75 → 0.70`；n=683/246/1,537；100 题半宽 0.0784；`0.75-0.06=0.69`、`0.65-0.06=0.59`、breakeven 0.66、`λ=0.05→0.75`；`0.9^6=0.531`；全部一致。
- 来源核对：Toolformer（NeurIPS 2023）自监督/损失筛选与摘要一致；Search-R1（COLM 2025）、ReTool（arXiv 2504.11536）、R1-Searcher（arXiv 2503.05592）、Agentic RL Survey（arXiv 2509.02547）机制与摘要一致（仅 ReTool/Survey 的 evidence 类型需更新）。
- 亮点：Toolformer 损失下降准则与标注成本账本、SFT 损失屏蔽与错误恢复样本、调用/直接回答期望效用阈值与校准、2025 RL 路线与奖励账本、工具集漂移与样本量公式、9 条误区、4 道自测；机制与算例完整。

## 3. 主题页发现

- `src/content/handbook/agents/harness/loop.md`：结构块齐全（模块问题与学习目标、知识树/单元分工、演进主线、先修/关联/岗位、学习路线与成果、前沿与开放问题、阅读顺序与检查方式）；链接全部 5 个单元，8 个 `source:` 链接、30 个站内链接；SVG 合法（720×92、5 个 rect、`role="img"`、`aria-labelledby`、`title`/`desc`、figcaption 纯文本），图示与五单元一致；不是单元摘要拼接，而是“循环→状态机→副作用→预算→CodeAct”的切面图与三条学习路线（首次系统学习/线上诊断/设计评审），含可观察成果与检查标准。
  - [minor] `loop.md:76` — Livelock “提前中止仍有 5.0%–20.0% 残留”未注明 URL 通道/控制器强制配置，建议补限定（与 `budget-control.md:231,236` 同）；同处“预印本，2026”建议补“已被 IEEE TPS 2026 接收”（见 `sources.json` 14:43 UTC 更新）。
  - [minor] 长度 6,669 非空白字符/2,973 汉字（gate 6,497/2,919），超主题页目标 3,000–6,000；结构完整，若验收按上限执行可压缩学习路线/边界说明。
  - 来源标注：ReAct（ICLR 2023）、Toolformer（NeurIPS 2023）、CodeAct（ICML 2024）、Code as Agent Harness（预印本 2026）、Livelock（预印本 2026）、DeepResearcher（EMNLP 2025）、LangGraph（官方文档 2026）、Temporal（官方文档 2025）均与当前 `sources.json` 一致；本主题页及关联单元的前沿数字已与 arXiv 摘要/HTML 核对（CodeAct 20%/17 LLM；Livelock 4.60%→41.79%、提前中止 5.0%–20.0%、AILD>70%、URL 0.0%、RAG 77.4% vs 61.6%；DeepResearcher up to 28.9/7.2）。
- `src/content/handbook/agents/harness/tools.md`：结构块齐全；链接全部 5 个单元，12 个 `source:` 链接、27 个站内链接；SVG 合法（760×126、5 个 rect + 底部贯穿横条 + 4 条带 marker 的 path、`role="img"`、`title`/`desc`、figcaption 纯文本），图示与五单元一致；不是摘要拼接，含“定义→调用→失败→选择→学习”分工表、三条学习路线、成果与检查方式。
  - [major] `tools.md:62` — “ReTool（[ReTool](source:re-tool-2025)，预印本，2025）”与“ToolPrivBench（[ToolPrivBench](source:toolpriv-2026)，预印本，2026）”与当前 `sources.json`（ICLR 2026 同行评议；Findings of EMNLP 2026 同行评议）不一致。
  - [major] `tools.md:80` — “ReTool（2025，预印本）”“Agentic RL 综述（2025，综述/预印本）”“ToolPrivBench（2026，预印本）”“MCP 故障注入（[MCP Faults](source:mcp-faults-2026)，预印本，2026）”均与当前 `sources.json` 不一致（分别应为 ICLR 2026、TMLR 2026、Findings of EMNLP 2026、NeurIPS 2026 同行评议）。
  - [minor] `tools.md:80` — 前沿段提到 R1-Searcher 与 Agentic RL 综述但未挂 `source:` 链接（全页也无 `source:r1-searcher-2025`、`source:agentic-rl-survey-2025`）；建议补链接，使每项前沿工作可溯源。
  - [minor] 长度 7,386 非空白字符/2,730 汉字（gate 7,227/2,674），超主题页目标 3,000–6,000。
  - [minor/data] `agents.json` 的 `agt.harness.tools.frontier[1].kind` 仍为“综述/预印本”，而 `mcp-security-survey-2025` 与 `toolpriv-2026` 当前均已标为同行评议；主代理应同步数据（`frontier[0]` 仍为混合证据，因 R1-Searcher 仍为预印本，可保留）。
- 两个主题页均链接全部单元、≥2 个其他 topic/unit/branch 链接与 ≥2 个 source 链接，含学习路线/成果/前沿/检查方式，结构验收通过。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| `agt.harness.loop.cycle` | 无（5/5） | 无 | `$a_t$` 符号同时表示动作与输出 token；与 state-machine/side-effects/budget-control/code-action 边界清晰 |
| `agt.harness.loop.state-machine` | 无（6/6） | 无 | 表 1 `DONE` 行 `human_accepted` 与不变式/证明/自测冲突；检查点模型一阶近似未标注；与 recovery/context 边界清晰 |
| `agt.harness.loop.side-effects` | 无（5/5） | 无 | `P(1)` 漏项（blocker）；例 2 2% 分母不一致；与 code-action 重复 AI Code Sandboxes 段落；与 permissions/recovery/infra 边界清晰 |
| `agt.harness.loop.budget-control` | 无（5/5） | 无 | 伪代码 `obs_hash` 在 execute 前、计数器未更新；Livelock 5–20% 残留缺 URL 通道限定；与 context/subagent/eval/realtime 边界清晰 |
| `agt.harness.loop.code-action` | 无（5/5） | 无 | 伪代码修订后未重检 `policy_allows`；与 side-effects 重复段落；与 tools/permissions/infra/coding 边界清晰 |
| `agt.harness.tools.schema` | 无（4/4） | 无 | ToolPrivBench/MCP Security Survey 证据类型与当前 sources.json 不一致；与 call-parse/retrieval/learning/protocols 边界清晰 |
| `agt.harness.tools.call-parse` | 无（4/4） | 无 | MCP Security Survey 证据类型需更新；修复轮模型与“25% 的非法调用”措辞需澄清；与 schema/errors/protocols 边界清晰 |
| `agt.harness.tools.errors` | 无（5/5） | 无 | MCP Faults 证据类型需更新（含 231/261 行总结）；“第 K+1 次重试” off-by-one；`agents.json` keypoints 4/5 重复“MCP 故障注入/规模不能替代容错”；与 recovery/permissions/protocols 边界清晰 |
| `agt.harness.tools.retrieval` | 无（5/5） | 无 | ToolPrivBench/MCP Security Survey 证据类型需更新；`S_k` 同时表示候选集与选择概率、`E` 未列符号表；与 schema/call-parse/learning/rag 边界清晰 |
| `agt.harness.tools.learning` | 无（5/5） | 无 | ReTool/Agentic RL Survey 证据类型需更新；与 retrieval/sft/react 边界清晰 |

九类认知要素（问题动机、定义/假设/符号、推导/机制、伪代码/复杂度、手算示例、对比/权衡、误区/反例、前沿/开放问题、自测/答案、来源/覆盖边界）10 个单元均实质具备；每单元 6–9 条具体误区/反例、3–4 道带答案要点的自测题、1 个伪代码块与 2–3 张对照表。`agents.json` 的 keypoints 全部实质覆盖（loop 26/26，tools 23/23），未发现仅出现关键词的空覆盖。

## 5. 门禁输出

- `node scripts/check-agents-topic.mjs agt.harness.loop`：`count: 0`，`problems: []`。文件：`agt.harness.loop`（6,497 chars，2,919 CJK，0 formulas，7 tables，8 sourceLinks，30 internalLinks）、`cycle`（14,650/7,146，109/22/1/13/25）、`state-machine`（13,337/7,066，111/36/1/14/18）、`side-effects`（14,004/7,481，82/29/1/14/14）、`budget-control`（14,280/7,780，122/38/1/12/18）、`code-action`（15,521/7,598，85/33/1/12/19）；均 `problems: []`。
- `node scripts/check-agents-topic.mjs agt.harness.tools`：`count: 0`，`problems: []`。文件：`agt.harness.tools`（7,227 chars，2,674 CJK，0 formulas，7 tables，12 sourceLinks，27 internalLinks）、`schema`（11,621/5,438，80/26/1/16/19）、`call-parse`（13,099/6,356，89/30/1/16/14）、`errors`（12,114/5,768，98/32/1/15/14）、`retrieval`（14,530/7,024，133/34/1/24/21）、`learning`（13,975/7,331，147/33/1/16/14）；均 `problems: []`。
- 按 `agents-audit.mjs` 的 28 字符 shingle（步长 14）规则在内存复算：本范围无 ≥8 个共享 shingle 的单元对告警；最长近重复为 `side-effects.md:101` 与 `code-action.md:94` 的 139 字符 AI Code Sandboxes 段落（低于审计阈值，但已在第 2 节列为 minor）。
- 说明：门禁只查结构、链接、格式与基础证据标记；上述数值、来源标注、符号与覆盖问题为人工复核发现，门禁不会报出（尤其不会核对正文 evidence 标注与 `sources.json` 的 venue/note 一致性，也不会复算手算示例）。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/agents/harness/loop/side-effects.md:85-93,159-169,171,256` — `P(1)` 漏掉“post 后接 pre”的路径；正确 `P(1)=s(1-p_pre^m)/(1-p_pre)+m·p_post·p_pre^{m-1}`，示例应为 `0.947625`、`P≥2=0.05225`、522.5 次、20,900 美元；171/256 行同步；93 行 `p_pre=0` 时重复概率为 `p_post`（m≥2 不变）。
2. [major] `src/content/handbook/agents/harness/loop/side-effects.md:175-179` — “2% 的重试”与 `10,000×0.02×0.5` 分母不一致；按重试口径约 5.2 次/约 209 美元，或改写为“2% 的操作”并保留 100 次/4,000 美元（同时与修正后的 20,900 对齐）。
3. [major] `src/content/handbook/agents/harness/loop/state-machine.md:197` 与 `:43,78,86,231` — 表 1 `DONE` 行的 `human_accepted` 与不变式/归纳证明/自测冲突；删去该事件或扩展不变式 (b) 并同步证明与自测。
4. [major] `src/content/handbook/agents/harness/loop/state-machine.md:118,166-168,233-234` — 检查点成本模型是一阶近似但未声明；按独立单步失败复算精确值：不检查点约 327 步（浪费 227），k=4 约 110.2；补“至多一次失败/一阶近似”假设或更新为精确/仿真值。
5. [major] `src/content/handbook/agents/harness/loop/budget-control.md:132-141` — 伪代码在 `execute(a)` 前使用 `obs_hash(a)`，`last_m_signatures`/`consecutive_failures` 从未更新；改为执行后比较并更新状态；补充 Final/Terminate 处理。
6. [major] `src/content/handbook/agents/harness/tools/errors.md:118,222,231,253,261` 与 `src/content/handbook/agents/harness/tools.md:80` — `mcp-faults-2026` 现为 NeurIPS 2026 同行评议，正文仍写预印本；统一改为“同行评议（NeurIPS 2026；arXiv 2026）”，231 行改“同行评议与官方文档”，261 行同步。
7. [major] `src/content/handbook/agents/harness/tools/learning.md:119,131,256,280` 与 `src/content/handbook/agents/harness/tools.md:62,80` — `re-tool-2025` 现为 ICLR 2026 同行评议；统一改为“同行评议（ICLR 2026；arXiv 2025）”。
8. [major] `src/content/handbook/agents/harness/tools/learning.md:119,131,249,256,282` 与 `src/content/handbook/agents/harness/tools.md:80` — `agentic-rl-survey-2025` 现为 TMLR 2026 同行评议期刊综述；统一改为“同行评议期刊综述（TMLR 2026；arXiv 2025）”。
9. [major] `src/content/handbook/agents/harness/tools/retrieval.md:117,246,252,277` 与 `src/content/handbook/agents/harness/tools/schema.md:187`、`tools.md:62,80` — `toolpriv-2026` 现为 Findings of EMNLP 2026 同行评议；统一改为“同行评议（Findings of EMNLP 2026；arXiv 2026）”，并改 `schema.md:187` “上述预印本与综述”。
10. [major] `src/content/handbook/agents/harness/tools/retrieval.md:127,243,252`、`src/content/handbook/agents/harness/tools/schema.md:187`、`src/content/handbook/agents/harness/tools/call-parse.md:229` — `mcp-security-survey-2025` 现为 ACM TOSEM 2026 同行评议期刊综述；统一改为“同行评议期刊综述（ACM TOSEM 2026；arXiv 2025）”；`retrieval.md:252` 的“证据横跨……预印本”改为“同行评议论文、标准与官方文档”（或保留“综述”）。
11. [major/data] `src/data/knowledge/domains/agents.json` 的 `agt.harness.tools.frontier[1].kind` — 仍为“综述/预印本”，但其两条来源当前均为同行评议；改为“同行评议（期刊综述+会议）”。另 `agt.harness.tools.errors` keypoints 4/5 重复“MCP 故障注入/规模不能替代容错”，建议去重。
12. [minor] `src/content/handbook/agents/harness/loop/cycle.md:45,53,65` — `$a_t$` 符号重载；动作改 `$\alpha_t$` 或输出 token 改 `$A_t$`；`:130-154` 伪代码补 `parse_retries ← 0`。
13. [minor] `src/content/handbook/agents/harness/loop/state-machine.md:96` — 去掉计数器后重复状态应为 `$s$` 而非 `$(s,c)$`；`:43,78` 统一 `$I(s,h)$`。
14. [minor] `src/content/handbook/agents/harness/loop/side-effects.md:93,119-146,122` — 93 行 `p_pre=0` 结论修正；伪代码补 `unknown` 检查；`op_id` 与 `step_id` 稳定性说明；`:101` 与 `code-action.md:94` 近重复段落改为交叉引用。
15. [minor] `src/content/handbook/agents/harness/loop/budget-control.md:231,236` — Livelock 5.0%–20.0% 残留补“URL 通道/强制配置下”；`:127` 去掉冗余步数检查。
16. [minor] `src/content/handbook/agents/harness/loop/code-action.md:125,140` — 修订后的代码重新执行 `policy_allows`；失败重试时说明会话回滚/重建策略。
17. [minor] `src/content/handbook/agents/harness/tools/errors.md:82` — “第 K+1 次重试”改为“第 K 次重试（第 K+1 次尝试）”；`:122-142` 伪代码预算累计口径说明。
18. [minor] `src/content/handbook/agents/harness/tools/call-parse.md:92-98,178` — 明确修复轮“每轮修复一个失败调用”的假设；`178` 行改为“25% 的调用非法且都会在执行期失败”。
19. [minor] `src/content/handbook/agents/harness/tools/retrieval.md:41,45,69,99,138` — `S_k` 候选集与选择概率冲突，候选集改 `C_k`；`E` 补入符号表；`:87` 边界改“≥546 个工具”。
20. [minor] `src/content/handbook/agents/harness/loop.md:76`、`loop/budget-control.md:231,236,255` — `livelock-2026` 的 `sources.json` venue 已更新为 IEEE TPS 2026（note 仍为预印本/已被接收）；正文补“预印本（已被 IEEE TPS 2026 接收）”或“IEEE TPS 2026（预印本）”。
21. [minor] `src/content/handbook/agents/harness/tools.md:80` — 前沿段补 `source:r1-searcher-2025`、`source:agentic-rl-survey-2025` 链接；两主题页长度（6,669/7,386 非空白字符）超目标 3,000–6,000，可按需压缩；官方文档引用仅标年份，建议在断言协议行为处补版本（如 MCP spec 2025-11-25）；`openai-function-calling`/`openai-structured-outputs` 在 `sources.json` 中无 `verified`（note 声明 403 未核验），需主代理复核或标注。
22. [nit] `loop.md:76` Livelock 5–20% 残留补限定；`schema.md:70` “求差”改“差分/求导”；`tools/errors.md:231` “缺少公开的标准化故障注入基准”为观点，可保留但建议标“作者判断”。

## 7. 亮点与总体判断

- 总体质量：两主题的正文深度、边界意识与来源纪律都较好；10 个单元均覆盖 `agents.json` 全部 keypoints，九类认知要素齐全，手算示例绝大多数自洽且可复算。`agt.harness.loop.cycle` 与 `agt.harness.tools.learning` 的推导与算例最干净；`state-machine` 的审批不变式归纳证明与检查点间隔推导、`side-effects` 的重复写/幂等/补偿判据、`budget-control` 的 `Vp/c` 边际推导与预算账本、`code-action` 的回合成本模型、`schema` 的校验前移临界非法率、`call-parse` 的并行/修复模型、`errors` 的退避/重试放大、`retrieval` 的 break-even 召回、`learning` 的 Toolformer/效用阈值/RL 奖励账本都值得保留。
- 已核对的关键证据：CodeAct（ICML 2024）17 LLM/最高 20%/7k/CodeActAgent；AI Code Sandboxes 六轴/五产品/~0 天/0–471+ 天/不排名；Livelock 4.60%→41.79%、AILD>70%、URL 0.0%、RAG 77.4% vs 61.6%；DeepResearcher up to 28.9/7.2；MCP Faults “scale does not purchase fault tolerance”；ToolPrivBench 过度权限选择；MCP 安全综述工具投毒/跨 server 阴影；Full-Duplex-Bench 四类交互行为；Anthropic Agent SDK “gather context → take action → verify work → repeat”、工具设计博客与长任务 harness feature list/`passes`/git/进度文件。均与摘要/原文一致。
- 建议：`agt.harness.loop` 按 Pass with fixes 处理，先修 1 个 blocker（`side-effects` 的 `P(1)` 与相关数字）和 4 个 major（`state-machine` 表/不变式、检查点近似、`budget-control` 伪代码、`side-effects` 例 2 分母）；`agt.harness.tools` 按 Pass with fixes 处理，先同步 5 条来源的 evidence 标注（涉及 `tools.md`、`schema.md`、`call-parse.md`、`errors.md`、`retrieval.md`、`learning.md` 20+ 行约 30 处）与 `agents.json` frontier kind，再修 minor。修复后重跑 `node scripts/check-agents-topic.mjs` 两个主题并人工复核上述行号。
- 残余风险：`sources.json` 在复核期间（14:07/14:32/14:43/14:46 UTC）仍在更新，正文 mtime 停在 12:47–13:00，主代理需在最终验收前再核对一次全部 evidence 标注（尤其 `livelock-2026` 的 IEEE TPS 2026 接收信息）；`openai-function-calling`/`openai-structured-outputs` 的 `verified` 缺失（403 未核验）；`state-machine` 的检查点成本模型与 `budget-control` 的无进展伪代码是概念性近似/伪代码，若项目要求严格可复算，建议按本报告改为精确递推或明确假设；两主题页长度超目标但内容充实，非空话堆砌。

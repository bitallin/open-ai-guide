# 工具协议与互操作 / 上下文管理、压缩与工件 独立复核报告

- 复核日期：2026-12-25
- 复核范围：`agt.harness.protocols`、`agt.harness.context` 两个主题页及 10 个单元页，共 12 个文件：`src/content/handbook/agents/harness/protocols.md`、`src/content/handbook/agents/harness/protocols/{mcp,mcp-trust,a2a,skills,function-calling}.md`、`src/content/handbook/agents/harness/context.md`、`src/content/handbook/agents/harness/context/{budget,compaction,artifacts,memory-handoff,cache}.md`。
- 复核方法：用 Read 完整通读 12 个文件；运行 `node scripts/check-agents-topic.mjs agt.harness.protocols` 与 `node scripts/check-agents-topic.mjs agt.harness.context`；用 Python 复算全部手算示例、公式与伪代码边界；对照 `src/data/knowledge/domains/agents.json` 与 `src/data/knowledge/sources.json`；用 `curl` 抽查 arXiv abs、MCP 2025-11-25 官方 changelog/规范文档、A2A v1.0.0 规范与 CHANGELOG、Anthropic/Manus/OpenAI/Claude Code 文档（受网络限制未核验项见第 7 节）。
- 统计：单元页 10 个；单元页非空白字符约 149,473，汉字约 74,664；含 2 个主题页共 167,598 非空白字符、82,011 汉字。单元页长度 12,822–16,798 非空白字符（目标 7,000–11,000），主题页 8,746–9,379（目标 3,000–6,000），均超目标但结构完整。

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| `agt.harness.protocols` | 5 个：`mcp`、`mcp-trust`、`a2a`、`skills`、`function-calling` | Pass with fixes | `a2a` 把 v1.0.0（2026-03-12）规范写成“2025 年/最新规范（2025）”；`mcp` 的 Registry/Extensions 章节表述不准确；`mcp-trust` 最坏界下界缺少条件；`skills` 引用的两篇综述早于 Agent Skills；若干 nit。主要手算示例复算一致；仅 `a2a` 的 10 s/4 KB 计数口径需澄清。 |
| `agt.harness.context` | 5 个：`budget`、`compaction`、`artifacts`、`memory-handoff`、`cache` | Fail | `budget` 步数阈值 off-by-one（15/20 应为 16/21，+33.3% 应为 +31.25%）且伪代码重复扣 `B_out`；`cache` 的 `ΔC_total` 公式多减 `D`；`memory-handoff` 的 147,000 与正文 141,000/实际净增 99,000 不一致；`compaction` 的 ρ=0.85 敏感性说明压缩次数/输入有误；Anthropic 稳定前缀归因不成立。 |

## 2. 逐单元发现

### `agt.harness.protocols.mcp` MCP 架构与能力原语

- [minor] `src/content/handbook/agents/harness/protocols/mcp.md:23`、`:257` — “2025-11-25 规范修订中 Registry、Extensions、Tasks、Elicitation 与 Authorization 的定位/章节定位” → 官方 2025-11-25 changelog 列出的新增/修订是 OIDC Discovery、增量 scope 同意、URL 模式 elicitation、Tasks（实验性）、stderr 日志、Origin 403、输入校验错误、RFC 9728 对齐、JSON Schema 2020-12 等；Registry 是独立预览（官方 `docs/registry/about.mdx` 标注 preview），Extensions 是独立文档/SEP，不是该修订的规范章节；Elicitation 的 form 模式与 Authorization 在 2025-06-18 已存在。建议改为“Tasks/URL elicitation/授权更新属于 2025-11-25 修订；Registry 与 Extensions 为配套文档/预览”，并同步修正 `agents.json` 的 keypoint 5（该 keypoint 本身也写成“新增……章节”）。
- [nit] `.../mcp.md:93` — “如果客户端不支持 server 返回的版本，应断开连接” → 规范原文为 SHOULD disconnect；建议写“应（SHOULD）断开”。
- [nit] `.../mcp.md:109` — “server 的日志必须写到标准错误（stderr）” → 规范是 server MAY write to stderr，MUST NOT write anything to stdout that is not a valid MCP message；建议改为“日志只能写 stderr（不得写 stdout）”。
- [minor] `.../mcp.md:167` — “只要单个 MCP 端点的实现维护成本低于约 92 人日，协议方案就比直接适配便宜” → 该阈值是 `Δ = MNc_a - (M+N)c_p - C_ops` 中 `C_ops=0` 时的结果；计入 `C_ops` 后阈值更低。建议加“在不计 C_ops 的模型下”。
- 数值复算：12×40=480、480×10=4,800、52×12=624、节省 4,176（87.0%）、`c_p^max=4,800/52≈92.3`；41×120=4,920（2.46%）、30×4,920=147,600、20×120=2,400、省 2,520/轮、1,000 轮 2.52×10^6；HTTP 2×40+20×(40+150)=3,880 ms，stdio 300+20×150=3,300 ms；200×120/200,000=12%。全部复算一致。
- 来源核对：2025-11-25 规范/stdio/Streamable HTTP、Origin 403、`MCP-Protocol-Version`、`Mcp-Session-Id`、OAuth 2.1、RFC 9728、URL elicitation、Tasks、JSON Schema 2020-12 均与官方 changelog/文档一致；MCP 安全综述 4 阶段/16 活动/4 类攻击者/16 威胁场景与 arXiv 摘要一致。
- 亮点：N×M→M+N 推导与盈亏平衡、工具目录 token 账本、stdio/Streamable HTTP 对照表、2025-11-25 规范细节准确，且明确纠正“HTTP 传输即 HTTP+SSE”的过时说法。

### `agt.harness.protocols.mcp-trust` MCP 的安全与信任边界

- [minor] `src/content/handbook/agents/harness/protocols/mcp-trust.md:87` — 双重不等式 `Π(1-b_i) ≤ P_bypass ≤ min_i(1-b_i)` 的下界不是普遍成立：只有在各层独立或非负相关时才有 product ≤ P_bypass；若防御互补（负相关），实际绕过概率可低于乘积。建议写“独立/正相关时 product ≤ P_bypass；一般只有 `P_bypass ≤ min_i(1-b_i)`（下界 0）”，保留“最坏界为最弱层失败率”的结论。
- [minor] `.../mcp-trust.md:94` — “收到 401 与 `WWW-Authenticate` 挑战” → 2025-11-25 规范允许 `WWW-Authenticate` 或 well-known URI 两种发现机制；建议写成“401 + `WWW-Authenticate` 或 `.well-known` 回退”。
- 数值复算：1-0.98^30=0.4545；×0.15=0.0682；×0.1=0.00682；200×0.00682=1.36/天；0.4×0.5×0.6=0.12（阻断 88%），最弱失败 0.4（阻断 60%），差 28 个百分点；12×4=48 vs 3×4=12（4 倍）；p=1%、n=40 → 1-0.99^40=33.1%。全部一致。
- 来源核对：AgentDojo 97 tasks/629 security test cases、NeurIPS 2024；MCP 安全综述 4 阶段/16 活动/4 类攻击者/16 威胁；prompt-injection-protocol 30+ 技术、Prompt-to-SQL、Toxic Agent Flow；NIST 86 项研究。全部与 arXiv 摘要/元数据一致。
- 亮点：威胁—控制表、纵深防御“独立估计 + 最坏界”的工程判据、OAuth 受众/透传/困惑代理人解释、roots/确认/供应链审计；把“只读注解不是保证”和“跨 server 读 A 写 B”讲清楚。

### `agt.harness.protocols.a2a` A2A：智能体间互操作

- [major] `src/content/handbook/agents/harness/protocols/a2a.md:55`、`:240`、`:262`（并 `src/data/knowledge/sources.json` 的 `a2a-spec` year=2025、`protocols.md:68`）— 单元描述的是 A2A v1.0.0 字段（`supportedInterfaces`、`TASK_STATE_*` 枚举、ListTasks、`extendedAgentCard`、Agent Card 签名、gRPC/HTTP+JSON/REST 绑定），但写“2025 年 A2A 规范”“最新规范（2025）”。A2A 官方 CHANGELOG 显示 v1.0.0 发布于 2026-03-12（v0.3.0 才是 2025）。建议：正文改标“A2A v1.0.0（2026-03）”，`sources.json` 的 year 改为 2026（或注明 2025/2026），`protocols.md:68` 若指最新规范同步更新；若坚持 2025 版，需改用 v0.3 字段并核对差异。
- [minor] `.../a2a.md:160` — “若任务只有 10 s 且事件很少，轮询两次只需 4 KB” → 按文中公式 `B_poll=(ceil(T/Δ)+1)s`，T=10、Δ=5 得 3 次查询 6 KB；若按两次总查询（含最终结果）则 4 KB。建议明确计数口径（“两次查询（含最终结果）4 KB”或“3 次 6 KB”）。
- [nit] `.../a2a.md:63` — “阻塞模式下，服务端可等到任务进入终态或需要输入时再返回” → 规范为 MUST wait until terminal or interrupted state；建议写“必须等到”。
- 数值复算：120/5=24 +1=25 次，25×2=50 KB；Δ/2=2.5 s；120+2.5=122.5 s；3×2=6 KB；0.2 s；120.2 s；省 44 KB、2.3 s；44×1,000=44,000 KB=42.97 MiB；0.99×0.95^3=0.8488；3×0.95^2×0.05+0.95^3=0.99275；×0.99=0.9828；90/33=2.73；1,000×0.02=20 个重复、20×30=600 s。主算例全部一致（10 s/4 KB 的计数口径见上）。
- 来源核对：Agent Card 字段、任务状态、幂等（messageId/Cancel）、mismatch contextId/taskId 拒绝、终态拒绝新消息、三种更新机制、gRPC/REST 绑定、签名/扩展卡均与 v1.0.0 规范一致；唯一问题是年份/版本标注。
- 亮点：轮询/推送/流式延迟与带宽推导、2-of-3 法定人数、幂等 `messageId` 与重复任务账本、A2A vs MCP 分工表；边界明确不越界到多智能体拓扑。

### `agt.harness.protocols.skills` Agent Skills 与渐进式披露

- [minor] `src/content/handbook/agents/harness/protocols/skills.md:115`、`:230`（及 `protocols.md:96`）— “MCP 安全综述与协议威胁综述都把技能、插件与工具包视为供应链与间接提示注入的入口” → 两篇综述分别发表于 2025-03 与 2025-06，早于 Anthropic Agent Skills（2025-10）；它们覆盖 MCP/插件/工具包的供应链风险，不能作为 Agent Skills 的直接实证。建议改为“两篇综述覆盖插件/工具包/MCP 供应链，可作为技能包的类比证据；技能包专项评测仍稀少”，并保留后文“覆盖重点是 MCP 与协议利用”的限定。
- 数值复算：60×1,400=84,000；60×45+2×(1,400+600)=2,700+4,000=6,700；省 77,300（92.0%）；84,000/200,000=42.0%，6,700/200,000=3.35%；77,300×10,000=7.73×10^8；floor(4,000/45)=88，floor(4,000/90)=44；1-0.98^50=0.6358；50×0.02=1.0；50×0.02×0.1=0.1（约 9.5% 任务碰到恶意正文，文称约 10%）；×20%≈1.9%（文称约 2%）。全部一致（近似值合理）。
- 来源核对：Anthropic 博客 required `name`/`description`、三级 progressive disclosure、PDF `reference.md`/`forms.md`；Claude Code 文档 all fields optional、description recommended、`when_to_use`、`allowed-tools`、`disable-model-invocation`、1,536 字符合并截断、MCP 技能、`~/.claude/skills/<name>/SKILL.md`。均与抓取页面一致。
- 亮点：三级披露 token 账本、元数据预算、恶意技能概率与触发期望、脚本沙箱/来源审查/最小权限、Skills vs 系统提示/函数调用/MCP/子代理对照；明确不改变模型权重。

### `agt.harness.protocols.function-calling` Function Calling 与结构化输出约定

- 未发现需修复问题。
- 数值复算：1-0.92^20=81.1%，1-0.998^20=3.92%；0.08^3=5.12×10^-4，0.002^3=8×10^-9；1-(1-5.12e-4)^20=1.02%，1-(1-8e-9)^20≈1.6e-7；期望尝试 `(1-p^3)/(1-p)`=1.0864/1.0020；额外尝试 0.0870/0.0020 次/调用、20 次 1.739/0.040；串行 4×1.2+1.6=6.4 s、token 8,000+8,200+8,400+8,600=33,200；并行 2.4+0.8=3.2 s、token 16,600；省 50%；10 s/1,000=0.01 s，1,000×10=10,000 s=2.78 h。全部一致。
- 来源核对：OpenAI 公告 2024-08-06 的 100% vs <40%、首次 schema 10 s/1 min、拒绝/截断/并行不兼容、ZDR 不适用均与博客原文一致；Anthropic `input_schema`/`tool_use`/`tool_result`/`is_error`/`disable_parallel_tool_use` 与官方文档口径一致（Claude 文档受地区限制未能 curl 复核，需主代理复核）。
- 亮点：重试期望与任务级失败率推导、并行/串行时延与 token 推导、受限解码边界（拒绝/截断/并行）、harness 职责闭环、流式参数分片与配对；是本次复核中最干净、推导最完整的单元之一。

### `agt.harness.context.budget` 上下文预算与内容选择

- [blocker] `src/content/handbook/agents/harness/context/budget.md:93`、`:218`、`:221`、`:234`、`:237`、`:318` — `t_compact = floor((ρW-F-H0)/Δ)` 与“可完整运行步数”口径不一致。按 `H_t=H0+tΔ, t=0,1,...`，触发条件 `F+H_t ≥ ρW` 的首个 t 是 `ceil((24,000-7,200-1,000)/1,000)=16`，即第 17 步（1-based）开始前触发，可运行 16 步（不是 15）；按需 6 工具：`ceil((21,900-1,000)/1,000)=21` 步（不是 20）。步数增加仍是 5，但百分比应为 `5/16=31.25%`（不是 33.3%）。这也与 `compaction` 单元 `m=ceil((Hmax-Hstart)/Δ)` 的口径不一致。建议把公式改为 ceil，示例改为 16/21、第 17/22 步前触发、+31.25%，并同步自测答案。
- [major] `.../budget.md:171`（并 `:84`–`:88`）— 伪代码 `budget ← rho*W - F - B_out` 与推导/算例冲突：按 24,000-7,200-2,000=14,800，`floor((14,800-1,000)/1,000)=13`，既不是 15 也不是 16。推导的触发条件 `F+H_t ≥ ρW` 只把 ρW 作为输入阈值，`B_out` 应另以 `ρW + B_out + B_margin ≤ W` 约束；建议伪代码改为 `budget ← rho*W - F`，并在假设中写明输出预留约束。
- [nit] `.../budget.md:108` — “对标准自注意力……L(L+1)/2 个 query-key 对”是因果掩码下的数量；标准双向自注意力是 L^2。建议注明“因果注意力”或改为 L^2。
- 其余数值复算：F=7,200、ρW=24,000、Hmax=16,800、22.5%/30%；F'=2,100、H'max=21,900、6.6%/8.75%；θ=0.85 门槛 0.68、插值 16K+0.4×16K=22.4K；位置模型积分 0.75、提升 0.15（相对 20%）、半识别 0.825（+0.075）。均一致（除上述步数）。
- 亮点：预算账本与四类长上下文证据表（Lost in the Middle/RULER/NoLiMa/Context Rot 的测量对象与不能推出什么）、位置偏置简化模型的积分、固定块+近期窗口+工具结果+证据+schema 的选择流程；来源类型标注准确。

### `agt.harness.context.compaction` 压缩、摘要与裁剪

- [major] `src/content/handbook/agents/harness/context/compaction.md:276` — ρ=0.85 敏感性说明的“22+19+19=60 仍是 3 次压缩”不准确：Hmax=22,200，第一周期 22 步后历史到 23,000 并压缩（第 22 步后），第二周期 19 步后到第 41 步再压缩；剩余 19 步到第 60 步结束，任务已结束，无需第 3 次压缩（只有继续执行才会触发）。此外“每次压缩的输入更大（22,000+1,000=23,000）”用的是第 22 步开始时的历史 22,000，触发时旧历史已是 23,000，完整压缩输入约 23,000+1,000+1,200=25,200。建议改为“2 次压缩（第 22、41 步后），若继续则第 3 次；首次压缩输入约 25,200”。
- 其余数值复算：m1=18、C1=261,000；m2=15、C2=240,000；18+15+15+12=60、C4=174,000；总 978,600；不压缩 2,130,000；省 1,151,400（54.1%）；平均 35,500→16,310；压缩调用 63,600（2.99%）；压缩比 4.75（78.9%）/15.8（93.7%）；0.97^12=0.694、0.99^12=0.886、0.95^12=0.540；0.36×800=288；字段预算合计 1,200。全部一致。
- 来源核对：ACON 26%–54%、AppWorld/OfficeBench/Multi-objective QA、失败分析/自然语言空间/蒸馏与摘要一致；ICML 2026 与 sources.json 一致。
- 亮点：60 步压缩账本、q^k 保留概率与定向回读经济性、结构化摘要字段/校验清单、ACON 概念化目标与前提/局限、滚动摘要漂移。

### `agt.harness.context.artifacts` 外部工件与文件系统卸载

- 未发现需修复问题。
- 数值复算：40×12,000=480,000；40×80+6×1,200+200=10,600；省 97.8%；`K*=[40×(12,000-80)-200]/1,200=397.2`；平均 12,000→265；缓存对照 40×0.1×12,000=48,000 vs K=40 卸载 51,400、K=6 10,600；12,000 token×4 chars=48,000 chars→48 KB/144 KB，1,000 个→48 MB/144 MB，5 版→240/720 MB；6×2 s=12 s vs 2 批 4 s、token 7,200→8,000。全部一致。
- 来源核对：MemGPT 预印本（2023）、Anthropic 上下文工程/Claude Code、Manus 工程博客（文件系统记忆、错误保留、稳定前缀）均与来源元数据/原文一致。
- 亮点：工件/指针/摘要/版本/哈希定义、内联 vs 卸载盈亏平衡与缓存对照、realpath/前缀检查/TOCTOU 伪代码、版本/哈希链/审计与路径沙箱、7 条误区。

### `agt.harness.context.memory-handoff` 记忆交接与会话接续

- [blocker] `src/content/handbook/agents/harness/context/memory-handoff.md:23` — “多花约 147,000 token 的窗口容量”错误：h=2,000 时每窗口工作容量 147,000，7 窗口总容量 1,029,000；h=8,000 时每窗口 141,000，8 窗口总容量 1,128,000。多开一个窗口是 141,000 容量，净增容量 99,000，不是 147,000。第 144 行“相当于多消耗约 141,000 token 的工作容量”也应改为“多开一个 141,000 容量的窗口（净增约 99,000）”。第 239 行“多开一个窗口的 141,000 token 容量”可保留为“额外窗口容量”。
- 其余数值复算：N=ceil(1,000,000/147,000)=7、ceil(1,000,000/141,000)=8；m*=sqrt(2×0.5/0.01)=10；f(5)=0.12、f(10)=0.095、f(20)=0.12；p=0.04 时 m*=5、f(5)=0.18、f(10)=0.23；0.98^15=0.739、0.995^15=0.928；147,000/2,000=73.5（98.6%）；42×5%=2.1+2=4.1（省 37.9）；42×30%=12.6+2=14.6；2×600=1,200。全部一致（除 147,000 说明）。
- 来源核对：Anthropic 长任务 harness（2025-11-26 发布）、Manus（todo.md/文件系统/错误保留）、LangGraph Persistence（2024 文档）、TheAgentCompany（2024 预印本，30% 完成率、长程任务仍困难）均一致。
- 亮点：m*=sqrt(2c/p) 完整推导与二阶条件、窗口数公式与 β 近似、交接字段缺失后果表、未决动作对账与幂等键、多子代理显式摘要/校验。

### `agt.harness.context.cache` 上下文布局与缓存效率

- [blocker] `src/content/handbook/agents/harness/context/cache.md:139` — 节省公式多减了 D：由 `C_cache = c_in(S+D)+(N-1)c_in(D+αS)` 与无缓存 `N c_in(S+D)` 相减，D 项抵消，正确为 `ΔC_total = c_in[(N-1)S(1-α)]`。原式多 `-D`，示例 S=6,000、D=2,000、N=40、α=0.1 会得 208,600，而实际 210,600（320,000-109,400），与正文 109,400/65.8% 冲突。建议删去 `- D`，并把“注意……D 仍按全价计”改为“D 在两种方案中都按全价计，故相减时抵消”。
- [minor] `.../cache.md:174`、`:345` 与 `src/content/handbook/agents/harness/context.md:75` — 把“稳定前缀/KV 缓存复用”归给 Anthropic 的 Effective context engineering 文章；抓取该文（2025）全文无 prefix/cache/stable/KV 相关表述，它强调最小高信号 token、JIT 检索、compaction、note-taking、文件系统；稳定前缀/append-only/遮蔽工具是 Manus 文章的内容。建议把稳定前缀/KV 归给 Manus，Anthropic 只保留“精简工具与示例/高信号内容/JIT”。
- [minor] `.../cache.md:13` — “其中约 234,000 token 是每一步都相同的稳定前缀”应为“稳定前缀共 40×6,000=240,000 token，其中 39×6,000=234,000 在后续 39 步被复用”；同句“系统提示 2,000 + 工具 4,000 + 同一份固定文档”与第 15 行 S=6,000/D=2,000 不一致（若固定文档稳定应计入 S；否则应写“动态内容 2,000”）。
- 其余数值复算：8,000+39×(2,000+600)=109,400；省 210,600（65.8%）；39/40=97.5%；234,000/320,000=73.1%；4 次未命中 40×2,000+4×6,000=104,000，36×6,000×0.1=21,600，总 125,600（60.75%，90%）；H*=0.25/0.9=0.278，0.5/0.8=0.625；2×80×8×128×2=327,680 B=320 KiB；8K→2.44 GiB、200K→61.04 GiB；MHA 2.5 MiB/token→19.53/488.28 GiB（8×）；E[AB]=1,500/E[BA]=0、E[AB]=4,050/E[BA]=3,400（差 650）。上述示例数值与正确公式一致（第 139 行公式错误见上）。
- 来源核对：Auditing Prompt Caching 7 家 API（含 OpenAI）跨用户全局缓存共享与 timing side-channel 与 arXiv 摘要一致；Manus 的 KV-cache 命中率/稳定前缀/遮蔽工具/文件系统记忆与原文一致。
- 亮点：块顺序期望缓存推导与条件、前缀 vs 响应缓存区分、KV 内存公式与 GQA/MHA 8× 账本、租户/权限 epoch/TTL 隔离策略、4 次未命中的成本敏感性。

## 3. 主题页发现

- `src/content/handbook/agents/harness/protocols.md`：7 个结构块齐全（模块问题与学习目标、知识树、演进位置、先修/关联/岗位、学习路线与成果、前沿与开放问题、阅读顺序与检查方式）；链接全部 5 个单元，31 个站内链接、15 个来源链接；SVG 合法（720×250，5 个 rect、4 条 path，`role="img"`、`title`/`desc`、figcaption 纯文本）；不是单元摘要拼接，而是“协议架构→信任→互操作→技能→API 约定”的分层图与线上诊断路线。问题：[minor] 长度 9,379 非空白字符/3,649 汉字，超出主题页目标 3,000–6,000；[minor] 第 68 行“2025 年 A2A 规范”与 `a2a-spec` 元数据年份需随 v1.0.0（2026-03）一起修正；[minor] 第 96 行“安全综述把技能包视为注入与供应链入口”同 `skills` 单元的时间线问题；[nit] SVG 把“MCP 的安全与信任边界”画成底部横条，而正文/desc 说“贯穿各层”，可改为竖条或侧栏以视觉一致。
- `src/content/handbook/agents/harness/context.md`：7 个结构块齐全；链接全部 5 个单元，30 个站内链接、13 个来源链接；SVG 合法（760×270，5 个 rect、7 条 path，`role="img"`、`title`/`desc`、figcaption 纯文本）；不是单元摘要拼接，而是“预算→压缩/工件→交接→缓存”的依赖链与故障诊断路线。问题：[minor] 长度 8,746 非空白字符/3,698 汉字，超出主题页目标；[minor] 第 75 行把“稳定前缀”归给 Anthropic 上下文工程文章（同 `cache` 单元问题）；[nit] SVG 图注只提“压缩与工件支撑交接”，未提图中“压缩→工件”的箭头，可补一句或删箭头。
- 两个主题页均链接全部单元、至少 2 个其他 topic/unit/branch 链接与 2 个 source 链接，含学习路线/成果/前沿/检查方式，结构验收通过。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| `mcp` | 无（5/5） | 无 | keypoint 5 的 Registry/Extensions “章节”表述与官方 2025-11-25 changelog 不符（数据 keypoint 也需修正）；与 `mcp-trust`/`tools` 边界清晰 |
| `mcp-trust` | 无（5/5） | 无 | 最坏界下界需限定独立/正相关；与 `permissions.untrusted/approval/least-privilege` 边界清晰 |
| `a2a` | 无（4/4） | 无 | 年份/版本：v1.0.0（2026-03）被标为 2025；与 MCP/多智能体边界清晰 |
| `skills` | 无（5/5） | 无 | 两篇综述早于 Agent Skills，作为类比证据需说明；与上下文/工具边界清晰 |
| `function-calling` | 无（5/5） | 无 | 无；与 `tools`/MCP 边界清晰 |
| `budget` | 无（5/5） | 无 | 与 `compaction` 的阈值口径不一致（floor vs ceil）；与 `loop.budget-control`/`context.cache` 边界清晰 |
| `compaction` | 无（5/5） | 无 | ρ=0.85 敏感性说明数值需修正；与 `artifacts`/`memory-handoff` 边界清晰 |
| `artifacts` | 无（5/5） | 无 | 无；与 `permissions.sandbox-boundary`/`recovery.idempotency` 边界清晰 |
| `memory-handoff` | 无（5/5） | 无 | 147k/141k/99k 数值不一致；与 `recovery`/`subagent` 边界清晰 |
| `cache` | 无（5/5） | 无 | Anthropic 稳定前缀归因；与 `sys.inf.kv`/`serving` 边界清晰 |

九类认知要素（问题动机、定义/假设/符号、推导/机制、伪代码/复杂度、手算示例、对比/权衡、误区/反例、前沿/开放问题、自测/答案、来源/覆盖边界）10 个单元均实质具备；每单元均有至少 3 条（实际 6–8 条）具体误区/反例、4 道带答案要点的自测题、至少 1 个伪代码块与 3 张左右对照表。keypoints 全部实质覆盖。

## 5. 门禁输出

- `node scripts/check-agents-topic.mjs agt.harness.protocols`：`count: 0`，`problems: []`。文件：`agt.harness.protocols`（9,379 chars，3,649 CJK，4 formulas，7 tables，15 sourceLinks，31 internalLinks）、`mcp`（14,761/6,802，74/29/1/5/14）、`mcp-trust`（13,318/7,454，52/26/1/9/11）、`a2a`（13,740/6,596，72/35/1/2/12）、`skills`（12,822/7,013，74/30/1/6/13）、`function-calling`（15,912/7,196，81/31/1/10/13）；均 `problems: []`。
- `node scripts/check-agents-topic.mjs agt.harness.context`：`count: 0`，`problems: []`。文件：`agt.harness.context`（8,746/3,698，2/7/13/30）、`budget`（15,765/7,990，147/32/1/24/19）、`compaction`（16,419/8,066，193/51/1/13/15）、`artifacts`（14,407/7,594，113/36/2/12/21）、`memory-handoff`（15,531/8,156，155/48/1/15/26）、`cache`（16,798/7,797，206/41/1/16/17）；均 `problems: []`。
- `node scripts/agents-audit.mjs`：这 12 个文件无 issue、无重复段落/28 字符 shingle 告警（唯一的 overlap 告警在 `agt.harness.realtime.eval|tools`，不在本范围）。
- 说明：门禁只查结构、链接、格式与基础证据标记；上述数值/来源/覆盖问题为人工复核发现，门禁不会报出。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/agents/harness/context/budget.md:93,218,221,234,237,318` — 步数阈值 off-by-one：`floor` 应为 `ceil`，15/20 应为 16/21，第 16/21 步前触发应为第 17/22 步，+33.3% 应为 +31.25%；与 `compaction` 的 `ceil` 口径对齐。
2. [blocker] `src/content/handbook/agents/harness/context/cache.md:139` — `ΔC_total` 公式多减 `D`；正确为 `c_in[(N-1)S(1-α)]`（示例 210,600）。
3. [blocker] `src/content/handbook/agents/harness/context/memory-handoff.md:23,144` — 147,000 应为额外窗口 141,000 / 净增 99,000；第 144 行“多消耗 141,000”改为“多开一个 141,000 容量的窗口（净增 99,000）”。
4. [major] `src/content/handbook/agents/harness/context/budget.md:171`（及 `:84-88`）— 伪代码重复扣 `B_out`（会得 13 步）；改为 `budget ← rho*W - F`，并写明 `ρW + B_out + B_margin ≤ W`。
5. [major] `src/content/handbook/agents/harness/protocols/a2a.md:55,240,262`、`sources.json` 的 `a2a-spec`、`protocols.md:68` — v1.0.0 发布于 2026-03-12，却标为 2025；更新正文版本/年份与来源 year，或改用 2025 v0.3 字段。
6. [major] `src/content/handbook/agents/harness/context/compaction.md:276` — ρ=0.85 时任务结束前只有 2 次压缩（第 22、41 步后），不是 3 次；首次压缩输入约 25,200（23,000+1,000+1,200）。
7. [minor] `src/content/handbook/agents/harness/protocols/mcp.md:23,257` — Registry/Extensions 是独立文档/预览，不是 2025-11-25 规范章节；同步修正 `agents.json` keypoint 5。
8. [minor] `src/content/handbook/agents/harness/protocols/mcp-trust.md:87` — `Π(1-b_i) ≤ P_bypass` 只在独立/非负相关时成立；一般下界为 0，上界为 `min_i(1-b_i)`。
9. [minor] `src/content/handbook/agents/harness/context/cache.md:174,345` 与 `context.md:75` — Anthropic 上下文工程文章不含稳定前缀/KV 缓存论述；稳定前缀归 Manus，Anthropic 只保留精简工具/示例/高信号/JIT。
10. [minor] `src/content/handbook/agents/harness/context/cache.md:13` — 稳定前缀总 token 为 240,000（复用 234,000）；“固定文档”与 S=6,000/D=2,000 冲突。
11. [minor] `src/content/handbook/agents/harness/protocols/a2a.md:160` — 10 s 任务“轮询两次 4 KB”与公式 3 次 6 KB 不一致；明确计数口径。
12. [minor] `src/content/handbook/agents/harness/protocols/skills.md:115,230` 与 `protocols.md:96` — 两篇综述早于 Agent Skills；改述为插件/工具包/MCP 供应链的类比证据。
13. [minor] `src/content/handbook/agents/harness/protocols/mcp.md:167` — 92.3 人日阈值不含 `C_ops`；加限定语。
14. [minor] 主题页长度 `protocols.md` 9,379 / `context.md` 8,746 非空白字符，超目标 3,000–6,000；若验收按上限执行，压缩学习路线/检查方式与重复边界说明。
15. [nit] `mcp.md:93` “应断开”应为 SHOULD disconnect；`mcp.md:109` 日志应写“只能写 stderr”；`a2a.md:63` “可等到”应为 MUST wait；`budget.md:108` L(L+1)/2 应注明因果注意力；SVG 的“贯穿”横条与图注箭头可微调。

## 7. 亮点与总体判断

- 总体质量：两主题的正文深度、边界意识与来源纪律都较好；10 个单元均覆盖 `agents.json` 全部 keypoints，九类认知要素齐全，手算示例大多自洽且可复算。`function-calling` 与 `artifacts` 未发现需修复问题，是本次复核最干净的单元；`mcp`、`mcp-trust`、`skills`、`compaction`、`cache` 的推导与对照表质量高；`a2a` 的轮询/推送推导与法定人数算例、`memory-handoff` 的 m*=sqrt(2c/p) 推导、`budget` 的位置偏置积分与四类证据表都值得保留。
- 建议：`agt.harness.protocols` 按 Pass with fixes 处理（无 blocker，优先修 `a2a` 年份/版本与 minor）；`agt.harness.context` 按 Fail 处理，需先修 3 个 blocker（`budget` 步数、`cache` 公式、`memory-handoff` 147,000）与 3 个 major（`budget` 伪代码、`compaction` 敏感性、`a2a` 年份属 protocols）后再复验。
- 残余风险：官方文档受网络/地区限制，OpenAI platform 文档返回 403（`openai-function-calling`/`openai-structured-outputs` 的 note 已声明）、Claude Docs 在当前环境不可用、MCP 站点直连超时（已通过官方 GitHub 仓库 2025-11-25 changelog/规范文档复核）；`a2a-spec` 来源 year=2025 与实际 v1.0.0（2026-03-12）不符；`claude-skills-docs` 标注 2025，但当前抓取页面含 Claude Code v2.1.228 与 2026 页脚，年份需主代理复核。单元页与主题页均超目标长度，但属于内容充实而非空话堆砌，若项目对上限有硬性要求可再压缩。

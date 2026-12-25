# 协作拓扑与协调机制（agt.multi.topology / agt.multi.coordination）独立复核报告

- 复核日期：2026-12-25
- 复核范围：`agt.multi.topology`（主题页 + 5 个单元）与 `agt.multi.coordination`（主题页 + 4 个单元），共 11 个文件
- 复核方法：完整通读 + 自动门禁（`node scripts/check-agents-topic.mjs`）+ 数值复算（node/python3）+ 来源元数据核对（`sources.json`，并用 arXiv API/官方文档页抽查 Anthropic、Magentic-One、OpenAI Agents SDK、AutoGen、LangGraph、Cognition、AgentScope 等来源）
- 统计：单元页 9 个；非空白字符约 142,402（单元页 124,529 + 主题页 17,873）；汉字约 72,191（单元页 65,779 + 主题页 6,412）

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| agt.multi.topology | 主题页 | Pass with fixes | MetaGPT 会议误标 ICML（major，实为 ICLR 2024）；篇幅超目标（nit） |
| agt.multi.topology | agt.multi.topology.centralized | Pass with fixes | Anthropic《Building effective agents》适用条件转述相反（major）；检查点期望步数近似推导误用 q_ok（major）；Cognition 子代理适用条件未核验（minor）；n 兼作 worker 数与轮数（nit） |
| agt.multi.topology | agt.multi.topology.hierarchical | Pass with fixes | MetaGPT 会议误标 ICML（major，5 处） |
| agt.multi.topology | agt.multi.topology.decentralized | Pass with fixes | ChatDev 阶段多写“文档”（minor） |
| agt.multi.topology | agt.multi.topology.debate-panel | Pass with fixes | ρ 的定义（共同模式错误）与公式/假设（共同模式结果，正确概率 1-p）矛盾（major）；“收益随轮数递减”被写成 Du 等报告结论（minor） |
| agt.multi.topology | agt.multi.topology.group | Pass with fixes | “长度不超过 H 的交接序列 b^H 种”应为长度恰好 H（minor）；官方文档仅标年份（nit） |
| agt.multi.coordination | 主题页 | Pass with fixes | 对两篇综述的转述略宽泛（minor）；“收益随轮数递减”归为 Du 等报告结论（minor）；篇幅超目标（nit） |
| agt.multi.coordination | agt.multi.coordination.task-allocation | Pass | 仅 A/C 符号记号 nit；算例与推导全部复算一致 |
| agt.multi.coordination | agt.multi.coordination.negotiation | Pass with fixes | 优先级分配 1.25 h 依赖“配额不回收”未声明（minor）；综述“终止/预算约束”归属过度（minor）；“反向可达”方向表述（nit） |
| agt.multi.coordination | agt.multi.coordination.conflict-resolution | Pass with fixes | MAST 三类简称不完整（minor）；“失败者期望尝试次数”措辞（nit） |
| agt.multi.coordination | agt.multi.coordination.consensus | Pass with fixes | 混合模型“等价”与边际/条件正确率口径（minor）；伪代码循环 r 与成本模型 r 不一致（minor）；综述归属（minor）；MAST 简称（minor）；c 未入符号表（nit） |

## 2. 逐单元发现

### agt.multi.topology.centralized 中心化编排：Orchestrator 与 Worker

- [major] `src/content/handbook/agents/multi/topology/centralized.md:250` — 原文：“Anthropic 的 [Building effective agents](source:anthropic-agents-2024)（2024，工程博客）把 orchestrator-workers 归为 workflow 模式，强调只在任务可清晰拆解时使用”。核验：该博客 “Workflow: Orchestrator-workers” 的 “When to use this workflow” 写的是 “well-suited for complex tasks where you can't predict the subtasks needed”；“easily and cleanly decomposed into fixed subtasks” 是同一页 prompt chaining 的适用条件。→ 建议改为“把 orchestrator-workers 归为 workflow 模式，适用于无法预先预测子任务的复杂任务（由中心 LLM 动态拆解、委派并汇总）；可清晰拆解为固定子任务的场景对应 prompt chaining”，并把“共享上下文/强依赖不适合多 Agent”保留给 2025 的 multi-agent research system 博客（该文确有 “some domains that require all agents to share the same context or involve many dependencies ... are not a good fit”）。
- [major] `centralized.md:123-127`（及 `:200-206`） — 原文：“若每 $k$ 步写一次检查点，失败后从最近检查点恢复，则每次失败平均损失约 $(k-1)/2$ 步……失败次数直到成功的期望为 $(1-q_{\text{ok}})/q_{\text{ok}}$，于是总期望步数近似为 $W_{\text{cp}}\approx N+\frac{k-1}{2}\cdot\frac{1-q_{\text{ok}}}{q_{\text{ok}}}$”。核验：$q_{\text{ok}}=(1-p)^N$ 是“整段 N 步不失败”的概率，不是检查点恢复下的失败次数。按题设，每 $k$ 步为一段，段成功概率 $q_k=(1-p)^k$；$N/k$ 段的期望失败次数为 $(N/k)(1-q_k)/q_k$。取 $p=0.005,N=30,k=5$：$q_k=0.97525$，$(1-q_k)/q_k=0.02538$，6 段期望失败 0.1523 次（原文用 0.1622）；若“步数”计入失败尝试，每次失败平均损失 $(k+1)/2=3$ 步，精确期望总步数约 30.46（浪费约 0.46），不是 30.32（浪费 0.32）；若只计需重做的成功步，约 30.30。→ 建议把公式改为基于 $q_k$ 的分段形式，明确“步数”是否计入失败尝试，并同步修正 `:200-206` 的数字；结论“检查点显著降低浪费”仍成立。
- [minor] `centralized.md:250` — 原文：“Cognition 的 [Don't Build Multi-Agents]（2025，工程博客）……主张优先单 Agent 与完整上下文，只在可并行、可隔离的子任务上使用子代理”。核验：调研笔记与 `src/content/handbook/agents/multi/frameworks/comparison.md:224` 只支持“上下文共享与隐式决策一致性、主张优先单线程/共享完整上下文的 Agent”；Cognition 站点本次抓取超时，“只在可并行、可隔离的子任务上使用子代理”未核实。→ 建议主代理按原文核对；若原文无此句，改为“主张优先单线程、共享完整上下文的 Agent，对多 Agent 保持谨慎”。
- [nit] `centralized.md:88-99`（符号表 `:39`） — $n$ 在符号表定义为 worker 数，但上下文公式写“前 $n$ 轮”的累计输入；示例二直接令轮数 $=n=8$，而示例一 8 个 worker 在 $c=4$ 下只有 2 批。→ 建议引入轮数符号 $R$，或在公式前声明“按每轮回收一个结果计，轮数 $=n$”。
- 亮点：星型/全互联消息边数比（36/8/4.5）、上下文二次增长与台账线性化（7600/8400/38400/25600）、Amdahl 上限（3.57/1.6）、单点故障与检查点（0.8604/34.87/4.87）、8 worker 账本（93/333/3.58）等推导与算例均复算一致；Magentic-One 的 task ledger/progress ledger/五问/stall≤2 与 Anthropic 的 90.2%、15×/4×、80%/95% 均与来源一致；误区 1 对“90.2% 是普遍增益”的条件化反驳写得好。

### agt.multi.topology.hierarchical 层级式组织与角色专精

- [major] `src/content/handbook/agents/multi/topology/hierarchical.md:13,107,213,223,249` — 原文：“（[MetaGPT](source:metagpt-paper)，ICML 2024，同行评议；arXiv 2023）”“……ICML 2024，同行评议”等。核验：`sources.json` 的 `metagpt-paper` 为 `year: 2023, venue: "ICLR 2024", note: "同行评议"`；MetaGPT 发表于 ICLR 2024，不是 ICML。→ 建议把 5 处 “ICML 2024” 全部改为 “ICLR 2024”；同类错误见主题页 `src/content/handbook/agents/multi/topology.md:80`（见 §3）。
- 其余未发现需修复问题。亮点：树规模/关键路径/提示 token/交接文档、约束保真 $r^{dK}$、阶段门返工 $1/(1-a)$ 的推导与 13 节点/40 节点、30/60/90 s、0.774/0.599/0.463、0.904/0.860、1500/1333 token 等算例全部复算一致；角色契约五元组与角色契约表把“人设 vs 契约”的边界讲透；误区 6 同时承认层级的真实价值（分工+验收），避免一边倒。MetaGPT 摘要引述（SOP、装配线、中间结果验证、减少级联错误、更连贯解决方案）与 arXiv 摘要一致。

### agt.multi.topology.decentralized 去中心化、点对点与角色扮演社会

- [minor] `src/content/handbook/agents/multi/topology/decentralized.md:130` — 原文：“ChatDev……按设计、编码、测试、文档等阶段推进”。核验：ChatDev（arXiv:2307.07924v5，ACL 2024）摘要与正文只列 design、coding、testing 三个核心阶段（Implementation Details 称 3 phases、5 subtasks），没有 “documentation” 阶段。→ 建议改为“按设计、编码、测试等阶段推进”，或注明“论文的 3 阶段 5 子任务”。
- 其余未发现需修复问题。亮点：$M_{\text{all}}/M_{\text{star}}$ 推导、gossip 轮数、冲突对 $\binom{n}{2}u^2$、几何终止与预算上限 $R_B$ 的推导与 30/12、9000/3600、1→2→4→8、0.7176/7.176、0.4095/59.0% 等算例全部复算一致；对“角色扮演社会 ≠ 去中心化”的界定（控制权/全局调度/终止/状态四判据）与 CAMEL/ChatDev 机制表很清晰；CAMEL/ChatDev 的 NeurIPS 2023/ACL 2024 标注与 `sources.json` 一致。

### agt.multi.topology.debate-panel 辩论、专家小组与并行冗余

- [major] `src/content/handbook/agents/multi/topology/debate-panel.md:35,43` 与 `:49,71-75` — 原文定义：“本文用 $\rho$ 表示‘所有 Agent 共享同一个共同模式错误’的概率，用 $1-\rho$ 表示各 Agent 独立出错的部分”；符号表：“$\rho$ | 共同模式错误发生的概率（相关性参数）”。但假设与推导写的是“以概率 $\rho$ 所有 Agent 同时取同一个‘共同模式’结果（该结果以概率 $1-p$ 正确、以概率 $p$ 错误）”，公式为 $P_{\text{maj}}(\rho)=\rho(1-p)+(1-\rho)P_{\text{maj}}^{\text{ind}}$，$\rho=1$ 时回到 0.7。两者矛盾：若 $\rho$ 是“共同模式错误”概率，$\rho=1$ 应全错（$P=0$），公式应为 $(1-\rho)P_{\text{ind}}$（类似 consensus 的 $c$）。→ 建议把定义/符号表改为“$\rho$ 表示所有 Agent 共享同一个共同模式结果的概率（该结果以概率 $1-p$ 正确、以概率 $p$ 错误）”，或若坚持“共同模式错误概率”，需改用 $c=\rho p$ 的模型并重算全部示例；同时 `:83` “当错误完全相关时……把一个错误答案重复三遍”应限定为“当共享结果错误时（概率 $p$）”。与 `consensus.md:112-118` 的 $c$ 口径（共同模式错误概率）不同，建议在边界处说明换算关系，避免读者把 $\rho$ 与 $c$ 混用。
- [minor] `debate-panel.md:87` — 原文：“辩论的收益通常随轮数递减”后接几何衰减示意模型；论文本身（Du 等，arXiv:2305.14325）报告“further gains with both more agents and rounds of debate (Figure 10)”，并未给出递减规律。单元已标注“这个模型是示意”，但建议把“通常”改为“为分析边际收益，本文假设……”，避免被读成论文结论；主题页 `coordination.md:99` 的“报告……但收益随轮数递减”也应按此修正（见 §3）。
- 亮点：独立/相关多数投票推导（$P_3=0.784$、$P_{\text{maj}}=0.784-0.084\rho$、0.742/0.7084/0.7）、几何衰减与每百分点 token（0.68/0.72/0.74、450/900/1800）、阅读成本（4800/3600/8400/6000）全部复算一致；专家小组与辩论的对比表、等预算采样基线写得很扎实；Du 等的“黑盒模型、各任务相同流程与提示”与 arXiv 摘要一致。

### agt.multi.topology.group 群聊、交接与蜂群式协作

- [minor] `src/content/handbook/agents/multi/topology/group.md:110` — 原文：“若每个 Agent 有 $b$ 个可交接目标，长度不超过 $H$ 的交接序列最多有 $b^H$ 种；取 $b=4$、$H=3$，共有 $4^3=64$ 种序列”。核验：$b^H=64$ 是“长度恰好为 $H$”的序列数；长度不超过 $H$（1..H）的序列数为 $\sum_{l=1}^{H}b^l=4+16+64=84$（再加长度 0 为 85）。→ 建议改为“长度恰好为 $H$ 的交接序列有 $b^H$ 种（长度不超过 $H$ 则有 $\sum_{l=1}^{H}b^l$ 种）”，或只保留 64 并改措辞。
- [nit] `group.md:15,208` — 官方文档只标年份（2025/2026），未标抓取日期/版本；`sources.json` 的 `verified` 为 2026-12-23。→ 建议首次引用处补“访问于 2026-12-23”或版本号（content-brief 要求官方文档标注文档日期或版本）。
- 其余未发现需修复问题。亮点：群聊上下文二次增长与过滤收益（33000/106000/219000、5500/9500/13500、3.21 倍、42000/39.6%、123000/56.2%）、选择器成本（21600/14400/+50%、18000/+25%）、交接深度概率与期望次数（0.1296/1.176、0.0467/1.383、248 token）全部复算一致；OpenAI handoff 默认工具名/完整历史/`input_filter`/`input_type`/`RunContextWrapper`、AutoGen SelectorGroupChat 默认不连续发言/`selector_func`/`candidate_func`、Swarm 共享上下文/HandoffMessage/并行工具调用警告、LangGraph handoffs 的 `current_step`/`active_agent` 与“术语由 OpenAI 提出”均已用官方文档核对；等预算基线与四维拓扑比较表很实用。

### agt.multi.coordination.task-allocation 任务分配：Contract Net 与能力匹配

- [nit] `src/content/handbook/agents/multi/coordination/task-allocation.md:111` — 原文：“若有 $A$ 个候选者……共 $A+3$ 条消息；若逐个单播公告，则为 $2A+2$ 条”。符号表与伪代码用 $C$ 表示候选集合、$|C|$ 表示候选数，$A$ 未定义。→ 建议统一用 $|C|$ 或把 $A$ 加入符号表。
- 未发现 blocker/major；其余未发现需修复问题。亮点：能力匹配 $M_i$、期望收益 $U_i/S_i$ 的推导与 A1/A2/A3（0.9167/0.8111/0.6667、111.5/87.4/80.0、A1 降到 0.70 后 81.25 被 A2 反超）复算一致；任务粒度 $C(s)$ 求导与 $s^*=\sqrt{2400}\approx49$、成本 24.50/30.25/31/62.5、失败率 0.5 时 $s^*\approx34.6$ 复算一致；超时期望 $E[T]=t_s+T_{\max}(1-p)/p$ 与 70 s/560 s/0.4305/0.5695/0.889 复算一致；伪代码含幂等键、合同号、超时、排除/降权与升级清单；把 handoff 解释为“只有一个预先选定候选者的退化招标”很有教学价值；前沿明确承认“未找到 LLM 场景显式拍卖/招投标对照实证”，不夸大。

### agt.multi.coordination.negotiation 协商、承诺与共享计划

- [minor] `src/content/handbook/agents/multi/coordination/negotiation.md:183,236` — 原文：“若按优先级让 A 先拿 600、B 拿 400，则 A 用 1 小时完成，B 用 $500/400=1.25$ 小时完成，总完工时间变长但 A 更早。”核验：按同节“高优先级任务先拿满需求，剩余配额再给低优先级”的动态语义，A 在 $t=1$ h 完成后，B 可用满 1000 次/h 完成剩余 100 次，$t=1.1$ h 完成，总工期与按比例相同（1.1 h），只是 A 从 1.1 h 提前到 1 h。1.25 h 只有在“B 的 400/h 配额在整个窗口固定、不回收 A 的份额”时才成立。→ 建议明确假设；若采用动态回收，改为“B 在 1.1 h 完成，总工期不变、A 提前 0.1 h”；自测 Q3 同步修正。
- [minor] `negotiation.md:125,220,243`（及 `coordination.md:96`、`consensus.md:254`） — 原文：“该综述强调对话协商需要终止与预算约束”。核验：arXiv:2501.06322v1（`sources.json` 指向 v1）摘要与 ar5iv 全文检索无 “termination”/“budget” 字样；正文提到 “infinite conversation loop” 作为可靠性挑战，并在 DyLAN 处提到 “early-stopping mechanism”，但没有把“终止与预算约束”作为对话协商的一般强调。→ 建议改为“综述把协作策略/协调协议放在统一框架中，并指出无限对话循环与失败处理是可靠性挑战；本单元据此补上终止与预算约束的剩余—轮数模型”，或为“终止”补引 MAST 的 “unaware of stopping conditions” 失败模式（`why-multi-fail`）。同类转述见 `coordination.md:96`、`consensus.md:254`。
- [nit] `negotiation.md:129,145` — 原文：“沿依赖边反向可达（即所有以 $v$ 为祖先的任务）”“# 反向 BFS/DFS 求受影响任务”。按定义 $u\to v$ 表示 $v$ 依赖 $u$，从 $v$ 出发沿边正向到达的是依赖 $v$ 的后代任务；“反向可达”措辞易误解（反向到达的是祖先）。公式 $A(v)$ 与括号解释是对的。→ 建议改为“沿依赖边正向可达（后代）/从 $v$ 出发做 BFS/DFS”。
- 其余未发现需修复问题。亮点：DAG 关键路径下界证明完整，ES/EF/LS/LF/松弛手算（A 0/2、B 2/3、C 3/6、D 3/5、E 6/8、F 2/3、G 8/9、$T^*=9$、slack(D)=1、slack(F)=5、关键路径 A→B→C→E→G）全部正确；按比例配额 545.45/454.55、1.10 h、时间窗错峰 1.1 h 下界正确；剩余—轮数模型 $30-6K$（$K=4$ 正、$K=5$ 零）与 $c=5$ 时 $K=2$ 正确；局部重协商 $A(C)=\{C,E,G\}$ 3 个任务 6 min vs 14 min 正确；承诺记录字段、版本、A2A 任务生命周期与边界写得清楚。

### agt.multi.coordination.conflict-resolution 冲突检测与解决机制

- [minor] `src/content/handbook/agents/multi/coordination/conflict-resolution.md:123,205,229`（及 `consensus.md:253,276`） — 原文：“MAST 失败分类法把多 Agent 失败归为规格、协作失调与验证三类”。核验：MAST v1 摘要为 “specification and system design failures, inter-agent misalignment, task verification and termination”；v3 摘要为 “system design issues, inter-agent misalignment, task verification”。本主题另一单元 `src/content/handbook/agents/multi/frameworks/comparison.md:224` 已用“规格与系统设计、Agent 间失调、任务验证与终止”的更完整表述。→ 建议统一改为“规格与系统设计、协作失调、任务验证与终止三类”。
- [nit] `conflict-resolution.md:157` — 原文：“失败者的期望尝试次数为 $1/(1-1/20)=1.0526$ 次”。该数是每次写入（含首次成功）的期望尝试次数，不是“失败者”的条件期望。→ 建议改为“每个写入者的期望尝试次数为 $1/(1-1/20)=1.0526$ 次”。
- 其余未发现需修复问题。亮点：CAS 冲突概率 $P_{\text{collide}}=1-(1-1/W)^{n-1}$、期望占用槽位与期望失败数、近似 $\binom{n}{2}/W$ 的推导与 $W=20/W=5$ 的 0.1426/3.7099/0.2901、0.488/2.952/1.048 全部复算一致；租约指数暂停 $e^{-6}=0.002479$ 与 24.8/10000、35 秒暂停时间线、fencing 资源侧校验与 token 持久化讲得清楚；仲裁阈值 $q_a^*=q_h+C/L=0.005$ 与 100 vs 25、15 vs 25 的对照正确；共享状态 reducer、检查点分叉、handoff 在途操作的冲突面分析具体；MAST 的“规格/协作/验证”虽简称不全，但对“加锁只能解决一部分问题”的论证成立。

### agt.multi.coordination.consensus 投票、辩论裁决与共识边界

- [minor] `consensus.md:112-118,209` — 原文：“另一种等价视角是混合模型……以概率 $c$ 发生‘共同模式错误’，以概率 $1-c$ 各 Agent 独立地以正确率 $p$ 作答”；`:209` “即使每个 Agent 单独看有 80% 正确率，10% 的共同错误也足以把 5 票共识拉低到接近单个强 Agent 的水平”。核验：在该混合模型中，$p$ 是条件正确率，单 Agent 的边际正确率是 $(1-c)p=0.9\times0.8=0.72$，不是 0.8；$0.9\times P_5(0.8)=0.84787$ 对应的是条件 $p=0.8$。若希望 $p$ 为边际正确率 0.8，则条件正确率应为 $0.8/0.9=0.8889$，$P=0.9\times P_5(0.8889)=0.8896$，不是 0.84787。此外，混合模型与方差/有效样本量模型不是“等价”关系（共同模式错误概率 $c$ 与两两相关 $\rho$ 的关系为 $\rho=c(1-p_e)/(c+(1-c)p_e)$）。→ 建议把“等价视角”改为“另一种示意视角”，明确 $p$ 是条件正确率、边际为 $(1-c)p$，并把 `:209` 改为“条件正确率 80%、边际 72%”；或若坚持边际 80%，重算为约 0.890。
- [minor] `consensus.md:190-191,201` — 原文：伪代码第 4 行先“收集初始答案：对每个 Agent 独立调用”（$m$ 次），第 5 行再 `for round in 1..r` 更新（$r$ 轮），而复杂度/成本模型 $m\cdot r\cdot L\cdot[1+m(r-1)/2]$ 把独立首轮计入 $r$ 轮。按伪代码实际是 $m(r+1)$ 次调用。→ 建议改为 `for round in 2..r`（或把初始收集标为 round 1、循环改为 `2..r`），与成本模型对齐。
- [minor] `consensus.md:254` — 原文：“调研笔记指出，该综述强调对话协商需要终止与预算约束，且多 Agent 评估需要更统一的口径”。与 negotiation 同源：arXiv:2501.06322v1 全文无 termination/budget；建议按 §2 negotiation 的修正统一处理。
- [minor] `consensus.md:253,276` — 原文：“把失败归为规格、协作失调与验证三类”。同 §2 conflict-resolution 的 MAST 简称问题；建议统一为完整三类。
- [nit] `consensus.md:60-75` — 符号表未列 $c$（共同模式错误概率），但 `:112-118,209` 使用；建议补入符号表。
- 其余未发现需修复问题。亮点：Condorcet/二项多数投票推导（$P_3=0.784$、$P_5=0.83692$、$P_9=0.90119$、$P_{15}=0.94999$）与 $p=0.55/0.4$ 的 0.593/0.317 全部复算一致；方差与有效样本量推导（$n=5,\rho=0.5\to1.667$；$\rho=0.8\to1.190$；$n=9,\rho=0.5\to1.8$）正确；Borda 算例（A=2,B=4,C=3，B 为 Condorcet 赢家）正确；辩论成本 $T_{\text{debate}}=mLr[1+m(r-1)/2]$ 与 2.5/4/6 比值、$P_6=0.74431$、$P_{15}=0.94999$ 正确；贝叶斯少数意见（0.2963、0.2083、0.1231、0.0339）与验证器阈值（38.46、12 vs 20、10.4 vs 8、$C_v=2$ 支配）全部正确；把“可验证问题优先验证器”与“少数意见保留”讲成可计算判据，是很好的教学处理。

## 3. 主题页发现

### agt.multi.topology 主题页

- [major] `src/content/handbook/agents/multi/topology.md:80` — 原文：“MetaGPT（[MetaGPT](source:metagpt-paper)，ICML 2024，同行评议）把 SOP 与角色分工带进软件工程”。核验同 §2 hierarchical：`sources.json` 的 `metagpt-paper` 为 ICLR 2024。→ 改为 “ICLR 2024，同行评议”。
- [nit] `topology.md:98` — 原文：“CAMEL（同行评议，NeurIPS 2023）与 ChatDev（同行评议，ACL 2024）证明角色对话可行”。→ “证明”偏强，建议改为“表明/展示”。
- [nit] `topology.md` 篇幅 9,564 非空白字符，目标 3,000–5,000（content-brief）；内容为综合、边界与导航，不是单元摘要拼接，但约为目标上限的 1.9 倍。建议主代理决定是否压缩。
- [nit] `topology.md:96` 对 AutoGen/OpenAI/LangGraph 官方文档只标年份，建议补访问日期 2026-12-23 或版本号（同 §2 group）。
- 图示与导航：SVG 为合法 XML，`role="img"`，`aria-labelledby` 指向 `<title>`/`<desc>`，`viewBox 0 0 760 280`，五个框与五个单元一一对应；`<figcaption>` 纯文本；主题页用 `unit:` 链接全部 5 个单元（每个 2 次），并有 `topic:`/`branch:`/`story:`/`path:` 与 12 个 `source:` 链接；知识树、演进位置、先修/岗位、学习路线/成果、前沿/开放问题、阅读顺序/检查方式齐全，不是单元摘要拼接。

### agt.multi.coordination 主题页

- [minor] `src/content/handbook/agents/multi/coordination.md:96` — 原文：“[Multi-Agent Collaboration Mechanisms: A Survey of LLMs](source:multiagent-collab-survey-2025)（预印本综述，2025）……并指出对话协商需要终止与预算约束”；同段“guo-survey……把角色分配、协作与评估列为开放挑战”。核验：2501.06322v1 全文无 termination/budget（见 §2 negotiation）；2402.01680v2 的挑战章节标题为多模态、幻觉、集体智能、规模化、评估与基准（6.1–6.5），“角色分配/任务分配”在 6.4 编排与规模化中讨论，不是标题级挑战。→ 建议把前者改为“指出无限对话循环与失败处理是可靠性挑战”，后者改为“把编排/任务分配、协作与评估等列为挑战”；或保留原意但补引更直接讨论终止条件的 MAST。
- [minor] `coordination.md:99` — 原文：“多智能体辩论（[Multiagent Debate](source:multiagent-debate)，同行评议，ICML 2024）报告事实性与推理提升，但收益随轮数递减”。核验：Du 等论文报告 “further gains with both more agents and rounds of debate (Figure 10)”，并未给出递减规律；递减是本主题 `debate-panel` 单元的几何衰减示意模型。→ 建议改为“报告事实性与推理提升；本主题用几何衰减示意模型讨论边际收益递减”，与单元口径一致。
- [nit] `coordination.md` 篇幅 8,309 非空白字符，目标 3,000–5,000；内容为综合与导航，非拼接，但约为目标上限的 1.7 倍。建议主代理决定是否压缩。
- 图示与导航：SVG 为合法 XML，`role="img"`，`aria-labelledby` 指向 `<title>`/`<desc>`，`viewBox 0 0 760 190`，四个框与四个单元对应，下方回边表示失败/变化触发再招标与局部重协商；`<figcaption>` 纯文本；主题页用 `unit:` 链接全部 4 个单元（每个 3 次），并有 `topic:`/`branch:`/`story:`/`path:` 与 10 个 `source:` 链接；知识树、演进位置、先修/岗位、学习路线/成果、前沿/开放问题、阅读顺序/检查方式齐全，不是单元摘要拼接。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| agt.multi.topology.centralized | 无 | 无 | 边界清楚（层级/群聊均指向对应单元）；n 兼作 worker/轮数、Anthropic 2024 转述、Cognition 子代理条件需修正/核验 |
| agt.multi.topology.hierarchical | 无 | 无 | 边界清楚；MetaGPT 会议误标需修正 |
| agt.multi.topology.decentralized | 无 | 无 | 边界清楚（明确不重复 MetaGPT SOP）；ChatDev 阶段多“文档” |
| agt.multi.topology.debate-panel | 无 | 无 | 与 consensus 在多数投票推导上有必要复述，但无长段复制（审计无 overlap 警告）；ρ 定义与 consensus 的 ρ/c 符号口径需统一 |
| agt.multi.topology.group | 无 | 无 | 边界清楚；b^H 计数措辞、官方文档日期需补 |
| agt.multi.coordination.task-allocation | 无 | 无 | 边界清楚；仅 A/C 记号 nit |
| agt.multi.coordination.negotiation | 无 | 无 | 边界清楚；优先级分配假设、综述归属、“反向可达”措辞需修正 |
| agt.multi.coordination.conflict-resolution | 无 | 无 | 边界清楚；MAST 简称需统一 |
| agt.multi.coordination.consensus | 无 | 无 | 与 debate-panel 有必要的多数投票复述，无长段复制；混合模型口径、伪代码 r、综述归属、MAST 简称、c 符号需修正/补全 |

## 5. 门禁输出

- `node scripts/check-agents-topic.mjs agt.multi.topology` → `count: 0`，`problems: []`。6 个文件（5 单元 + 主题页）均 `problems: []`；单元公式 102–127、表格 26–30、伪代码 1、`source:` 链接 9–20、站内链接 18–23。
- `node scripts/check-agents-topic.mjs agt.multi.coordination` → `count: 0`，`problems: []`。5 个文件（4 单元 + 主题页）均 `problems: []`；单元公式 114–228、表格 26–35、伪代码 1、`source:` 链接 7–12、站内链接 15–18。
- 补充：`node scripts/agents-audit.mjs`（只读运行）对这两个主题的 9 个单元未报告 overlap 警告；输出中的唯一 overlap 警告是 `agt.harness.realtime.eval|agt.harness.realtime.tools`（不在本次范围），5 个缺失文件属于 `agt.multi.learning`（不在本次范围）。

## 6. 必须由主代理修复的清单

1. [major] `src/content/handbook/agents/multi/topology/hierarchical.md:13,107,213,223,249` 及 `src/content/handbook/agents/multi/topology.md:80` — MetaGPT 会议误标为 ICML 2024（`sources.json` 为 ICLR 2024） — 全部改为 “ICLR 2024，同行评议”。
2. [major] `src/content/handbook/agents/multi/topology/centralized.md:250` — 把 Building effective agents 的 orchestrator-workers 适用条件写反 — 改为“适用于无法预先预测子任务的复杂任务（中心 LLM 动态拆解）”；“可清晰拆解为固定子任务”属于 prompt chaining。
3. [major] `src/content/handbook/agents/multi/topology/centralized.md:123-127,200-206` — 检查点期望步数近似把无检查点的 $q_{\text{ok}}$ 当作检查点下的失败次数 — 改为基于 $q_k=(1-p)^k$ 的分段公式，明确步数是否计入失败尝试，数字改为约 30.46（或 30.30，注明口径）。
4. [major] `src/content/handbook/agents/multi/topology/debate-panel.md:35,43`（对照 `:49,71-75,83`） — $\rho$ 定义为“共同模式错误”与公式/假设“共同模式结果（1-p 正确）”矛盾 — 统一为共同模式结果概率，或改用 $c=\rho p$ 并重算；并说明与 consensus 的 $c$ 的换算关系。
5. [minor] `src/content/handbook/agents/multi/coordination/negotiation.md:183,236` — 优先级分配 1.25 h 依赖“配额不回收”未声明 — 明确假设；动态回收时改为 B 在 1.1 h 完成、总工期不变、A 提前 0.1 h。
6. [minor] `negotiation.md:125,220,243`、`coordination.md:96`、`consensus.md:254` — 2501.06322v1 未强调“终止与预算约束” — 改为“无限对话循环/失败处理是可靠性挑战”，终止部分可引 MAST 的 “unaware of stopping conditions”。
7. [minor] `conflict-resolution.md:123,205,229`、`consensus.md:253,276` — MAST 三类简称漏“系统设计/终止” — 统一为“规格与系统设计、协作失调、任务验证与终止”。
8. [minor] `decentralized.md:130` — ChatDev 论文无“文档”阶段 — 删除“文档”或注明“论文的 3 阶段 5 子任务”。
9. [minor] `consensus.md:112-118,209` — 混合模型“等价”与边际/条件正确率口径 — 改为“另一种示意视角”，明确 $p$ 为条件正确率、边际 $(1-c)p$；或边际 0.8 时重算为约 0.890。
10. [minor] `consensus.md:190-191,201` — 伪代码 `for round in 1..r` 与成本模型 $r$ 轮不一致 — 改为 `for round in 2..r` 或把初始收集计入 round 1。
11. [minor] `group.md:110` — “长度不超过 H 的交接序列最多有 $b^H$ 种”不成立 — 改为“长度恰好为 H 有 $b^H$ 种”，或改为 $\sum_{l=1}^{H}b^l=84$。
12. [minor] `debate-panel.md:87` 与 `coordination.md:99` — “收益随轮数递减”写成 Du 等报告结论 — 论文报告更多轮次仍有增益（Figure 10）；改为“本主题用几何衰减示意模型讨论边际收益递减”。
13. [minor] `centralized.md:250` — Cognition “只在可并行、可隔离的子任务上使用子代理”未核实 — 按原文核对或改为“主张优先单线程、共享完整上下文的 Agent”。
14. [nit] `centralized.md:88-99` n 兼作 worker 数与轮数；`negotiation.md:129,145` “反向可达”；`conflict-resolution.md:157` “失败者期望尝试次数”；`consensus.md:60-75` 缺 $c$ 符号；`task-allocation.md:111` A/C 记号；`group.md:15,208` 与主题页官方文档仅标年份；两个主题页篇幅超目标；`topology.md:98` “证明”偏强 — 可在修 major/minor 时一并处理。

## 7. 亮点与总体判断

- 无 blocker。两个主题的自动门禁均为 `count: 0`；9 个单元全部覆盖 `agents.json` 的 keypoints，九类认知要素齐全，误区均 7–8 条且能指出假设破坏后的现象，自测题均附可核对答案要点，前沿均引用 2024+ 来源并标注证据类型，跨单元无长段复制（审计无 overlap 警告），站内/来源链接全部可解析，SVG 结构合法且与正文一致，主题页承担了综合、边界与导航而非单元摘要拼接。
- 可保留的优质解释/算例：`centralized` 的星型/全互联边数与上下文二次增长账本、Amdahl 上限、单点故障与检查点（除近似推导外）、Magentic-One 台账机制；`hierarchical` 的树规模/关键路径/约束保真 $r^{dK}$/阶段门返工；`decentralized` 的消息风暴、gossip、几何终止与预算上限、并发写冲突对；`debate-panel` 的独立/相关多数投票与几何衰减、每百分点 token、阅读成本；`group` 的上下文二次增长/过滤、选择器成本、交接深度；`task-allocation` 的匹配度/期望收益、粒度优化、超时期望与“handoff 是退化招标”；`negotiation` 的关键路径下界证明、配额分配、剩余—轮数模型、局部重协商；`conflict-resolution` 的 CAS 冲突概率、租约暂停与 fencing 时间线、仲裁阈值；`consensus` 的 Condorcet/有效样本量、Borda、辩论成本、贝叶斯少数意见与验证器阈值。Anthropic 的 90.2%/15×/4×/80%/95%、Magentic-One 的 stall≤2、OpenAI handoff 默认工具名/历史/input_filter、AutoGen SelectorGroupChat/Swarm、LangGraph handoffs 的 current_step/active_agent 与“术语由 OpenAI 提出”、AgentScope 1.0 的异步/沙箱/评估等均已用来源核对。
- 总体判断：`agt.multi.coordination` 无 major，修正 minor/nit 后可通过；`agt.multi.topology` 需先修复 4 个 major（MetaGPT 会议、Anthropic 2024 适用条件、检查点近似推导、$\rho$ 定义矛盾）再验收。残余风险：官方文档为 2025/2026 快照，具体 API 行为应以抓取日期/版本为准；Cognition 博客本次未能抓取，其“只在可并行、可隔离的子任务上使用子代理”的表述需主代理按原文复核；两篇综述（2501.06322、2402.01680）的转述略宽泛，建议按 §6 第 6、7 条统一；主题页篇幅超出 content-brief 目标，建议主代理决定是否压缩。

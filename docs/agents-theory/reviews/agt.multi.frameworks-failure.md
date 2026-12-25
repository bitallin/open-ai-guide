# 多 Agent 框架与通信开销/错误传播（agt.multi.frameworks / agt.multi.failure）独立复核报告

- 复核日期：2026-12-25
- 复核范围：`agt.multi.frameworks` 与 `agt.multi.failure` 两个主题页及全部 8 个单元页（各 4 单元），共 10 个文件；对应 `agents.json` 两个主题条目与正文引用来源
- 复核方法：完整通读 + 自动门禁（`node scripts/check-agents-topic.mjs`）+ 数值复算（node/python3）+ 来源元数据核对（`sources.json`，并联网抽查 MAST、Prompt Infection、AgentPrune、Anthropic、OpenAI Agents SDK、AutoGen、LangGraph、ChatDev、CAMEL、Microsoft Agent Framework、Google ADK、AgentScope 1.0 等页面；Cognition 页面本次抓取超时，按 `sources.json` 与调研记录核对）
- 统计：单元页 8 个；非空白字符约 150,859（单元页 132,685 + 主题页 18,174）；汉字约 74,408（单元页 66,948 + 主题页 7,460）

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| agt.multi.frameworks | 主题页 | Pass | 图示/导航/路线/前沿完整；数据 `sources` 缺 6 条正文引用来源（minor，数据同步）；篇幅超目标（nit） |
| agt.multi.frameworks | agt.multi.frameworks.conversational | Pass with fixes | 伪代码初始 `usage` 重复计数且预算未预留下一轮（minor）；算例全部复算正确 |
| agt.multi.frameworks | agt.multi.frameworks.graph-sop | Pass with fixes | 伪代码 `usage` 未初始化、`cost(step)` 口径（minor）；unit `sources` 缺持久化/中断两条文档（minor） |
| agt.multi.frameworks | agt.multi.frameworks.role-platforms | Pass with fixes | 伪代码重试循环在第 r 次成功时误判失败并阻断下游（major）；unit `sources` 缺 `chatdev-paper`（minor） |
| agt.multi.frameworks | agt.multi.frameworks.comparison | Pass with fixes | 样本量 443 与 444 表述不一致（minor）；伪代码 SE 的 `n` 与多种子运行次数口径不清（minor） |
| agt.multi.failure | 主题页 | Pass with fixes | 正文提到 HAL 但未给 `source:hal-2025` 链接（minor）；数据 `sources` 缺 `multiagent-debate`（minor）；篇幅超目标（nit） |
| agt.multi.failure | agt.multi.failure.token-cost | Pass with fixes | 误区 6 第 9 轮输入数字与 4 Agent 模型不一致（minor）；unit `sources` 缺 `hal-2025`（minor）；8 步账本全部复算正确 |
| agt.multi.failure | agt.multi.failure.error-propagation | Pass with fixes | 把“角色越界”归入 MAST FC2，与论文 FC1/FM-1.2 及本单元表 1 矛盾（major）；表 1 百分比分母需注明 210 条标注子集（minor）；unit `sources` 缺 2 条（minor） |
| agt.multi.failure | agt.multi.failure.loops | Pass with fixes | 把 MAST 百分比写成“在 1600+ 条标注轨迹中报告”，实际 Figure 4 基于 210 条（major）；表 4 代码 span 内裸 `\|` 破坏表格（minor）；伪代码若干未定义变量（minor） |
| agt.multi.failure | agt.multi.failure.reliability | Pass with fixes | 伪代码回退验证失败后回到主路径而非阶梯下一级、缺少重试上限（major）；unit `sources` 缺 2 条（minor） |

## 2. 逐单元发现

### agt.multi.frameworks.conversational 对话式协调：AutoGen 与 CAMEL

- [minor] `src/content/handbook/agents/multi/frameworks/conversational.md:144,146,154` — 原文伪代码：`1 h ← [u]; usage ← tokens(u)`、`3 if usage ≥ B: reason ← "budget"; break`、`11 usage ← usage + tokens(prompt) + tokens(m)`。问题：第 1 行已把初始任务 `tokens(u)` 计入 `usage`，而第 1 轮 `prompt = assemble(a_i, h)` 又包含 `u`，任务描述 token 被重复计入；第 3 行预算检查只比较已用 `usage` 与 `B`，未在调用前估算下一轮输入与输出预留，单轮仍可能超支（与误区 2 “最大轮数不限制每轮 token”相呼应，但伪代码本身未落实）。→ 建议 `usage ← 0`（或只累计每次调用的 prompt+输出），并在调用前检查 `usage + est_tokens(assemble(a_i, h)) + L_out_max > B`，输入补 `L_out_max`。
- [nit] `src/content/handbook/agents/multi/frameworks/conversational.md:107` — 原文：“对 $K$ 求导可得边际成本 $s+(K-1)t$”。严格说 $C_{\text{in}}(K)=Ks+tK(K-1)/2$ 对连续 $K$ 的导数是 $s+(K-\tfrac12)t$；$s+(K-1)t$ 是相邻两轮的离散差分（即第 $K$ 轮输入 $L_K$）。→ 建议改为“相邻两轮之差（第 $K$ 轮边际输入）为 $s+(K-1)t$”，数值与结论不变。
- 未发现算例或数值错误。亮点：由读取历史推导 $C_{\text{in}}(K)=Ks+tK(K-1)/2$ 与截断几何期望 $\mathbb{E}[\min(T,K_{\max})]=(1-(1-q)^{K_{\max}})/q$ 完整，12 轮 23,700、24 轮 83,400、预算 20,000 最大 10 轮、q=0.2/0.05 的 6,419/16,760 token 全部复算正确；CAMEL 四类失效（role flipping、repeating instructions、flake replies、infinite loop）与选择器权衡、handoff 与群聊控制权差异讲得清楚。

### agt.multi.frameworks.graph-sop 图与 SOP：LangGraph 与 MetaGPT

- [minor] `src/content/handbook/agents/multi/frameworks/graph-sop.md:133,146` — 原文伪代码：`3 while 存在就绪节点 and usage < B:`、`16 step ← step + 1; usage += cost(step)`。问题：`usage` 从未初始化；`cost(step)` 在 `step` 自增后调用且未累加各节点实际 token；预算只在进入循环时检查，未预留下一超步输入/输出。→ 建议初始化 `usage ← 0`，每超步后累加 `Σ_v tokens(out_v)`（或 `cost(A)`），并在执行前检查 `usage + est_cost(A) > B`。
- [nit] `src/content/handbook/agents/multi/frameworks/graph-sop.md:37` — “LangGraph 官方文档将运行时描述为受 Pregel 启发的超步循环”。核验当前 LangGraph runtime 文档：Pregel 按 Pregel Algorithm / BSP model 组织为多个 **steps**，未直接使用 “super-step”；含义无误，若求措辞精确可写“Pregel/BSP 启发的步进循环”。
- [nit] `src/content/handbook/agents/multi/frameworks/graph-sop.md:104-106` — 由“一次尝试期望节点数”×“期望尝试次数”直接相乘得到 $E_{\text{no}}$。该式成立依据是 Wald 恒等式（尝试次数 $N$ 是关于 i.i.d. 单次尝试节点数 $X_i$ 的停止时间），不是 $N$ 与 $X_i$ 独立；建议补一句说明，避免读者误以为需要两者独立。
- 未发现算例或数值错误。亮点：无/有检查点期望节点数 $E_{\text{no}}=(1-p^n)/((1-p)p^n)$、$E_{\text{ckpt}}=n/p$ 推导完整（“每次尝试期望节点数 × 期望尝试次数”实为 Wald 恒等式，结论成立），18,680 对 11,111、p=0.8 的 41,570/12,500/3.33、检查点 19.2 GB/4.48 GB 全部复算正确；中断恢复时节点从开头重跑与副作用幂等约束、reducer/超步/ supervisor-swarm 机制准确。

### agt.multi.frameworks.role-platforms 角色团队与平台：CrewAI、ChatDev 与 AgentScope

- [major] `src/content/handbook/agents/multi/frameworks/role-platforms.md:129-134` — 原文伪代码：`5 for attempt = 1..r:`、`9 if validate(y, t.expected_output): break`、`10 if attempt == r: F.add(t.id); block_downstream(t)`（第 10 行在 `for attempt` 外、`for t in batch` 内）、`11 for t in batch: mark_done(t); ready += 解锁任务`。问题：若任务恰在第 r 次尝试才通过校验，`break` 后 `attempt == r` 仍为真，任务会被错误加入失败集合并阻断下游；`r=1` 时任何成功都会被标失败。第 11 行也未区分失败任务，可能对失败任务 `mark_done` 并解锁其下游。→ 建议引入 `ok ← false`，校验通过时 `ok ← true; break`，循环后 `if not ok: F.add(t.id); block_downstream(t)`；`mark_done`/解锁只对 `ok` 的任务执行。
- 未发现推导或算例错误。亮点：并行加速上界 $T_{\text{par}}\ge\max(L_{\text{crit}},\lceil n/m\rceil d)$ 与有上限重试 $\mathbb{E}[A]=(1-f^r)/(1-f)$ 推导完整；6 任务 48→32 秒、加速比 1.5、利用率 50%、$\mathbb{E}[A]=1.1725$、14,070 token、2.0% 耗尽、0.95^5/0.9975^5 全部复算正确；CrewAI/ChatDev/AgentScope/ADK 的抽象对比与“高层平台必须检查日志、错误处理、调试入口”的判据具体。
- 数据 minor：`agents.json` 该单元 `sources` 未列正文引用的 `chatdev-paper`。

### agt.multi.frameworks.comparison 框架抽象比较与选型边界

- [minor] `src/content/handbook/agents/multi/frameworks/comparison.md:190` — 原文：公式得 $N_{\text{req}}\approx443$，下一句写“即每组约需 444 个样本”。复算：按精确分位数 $z_{0.975}=1.95996$、$z_{0.80}=0.84162$ 得 443.46（向上取整 444）；按 1.96/0.84 得 442.96（约 443）。→ 建议统一为“约 443.5，向上取整 444”或直接写“约 444（精确值 443.46 取整）”；后续 444×10,000=4.44M 与 444 一致。
- [minor] `src/content/handbook/agents/multi/frameworks/comparison.md:133,137,147` — 伪代码输入 `T={t_1..t_n}`（n 为任务数），但第 2 行对每个任务遍历 `seeds`，第 8 行 `p_hat ← mean(score)` 是 $|T|\cdot|\text{seeds}|$ 次运行的均值，第 12 行 SE 却用 `n` 作样本量。若 seeds>1，运行次数与 SE 分母不一致；正文已提示配对检验/聚类 bootstrap，但伪代码未体现。→ 建议显式写 `n_runs ← |T|·|seeds|`，并注明独立性假设；多种子时改用按任务聚类或配对方法。
- 未发现其他推导或算例错误。亮点：每次成功成本 $C/p$、等预算期望成功数、两比例 z 检验与样本量公式完整；12,500 对 8,333、4.8 对 7.2、SE≈0.0601、z≈1.330、双侧 p≈0.183、95% CI≈(-0.038,0.198)、单组 CI (0.722,0.878)/(0.632,0.808) 全部复算正确；四类抽象、选型矩阵与跨框架基准不可比的六类因素讲得清楚。

### agt.multi.failure.token-cost 通信开销与上下文膨胀

- [minor] `src/content/handbook/agents/multi/failure/token-cost.md:285` — 误区 6 反例：“第 9 轮开始前只剩 6,400 token，但系统仍构造了 6,300 token 输入并预留 500 token 输出，恰好卡在边缘”。按本单元设定（N=4，每轮 4 个 Agent 各调用一次，L=500，C_pre=1,500，L_0=300）：第 9 轮单 Agent 输入为 $1{,}800+8\times500=5{,}800$（6,300 是第 10 轮单 Agent 输入）；4 个 Agent 第 9 轮输入合计 23,200，加输出预留 500 共 23,700，远超剩余 6,400。即使按单 Agent 计，$5{,}800+500=6{,}300$ 才是“接近 6,400”。→ 建议改为“第 9 轮 4 个 Agent 需 23,200 输入 + 500 输出预留，远超剩余 6,400”，或明确只讨论单 Agent 调用并把 6,300 改为 5,800。另 :245 “连一次最小输入都付不起”建议明确“该轮 4 个 Agent 的最小输入 23,200（单 Agent 5,800）”，避免与单次调用混淆。
- 未发现其他推导或算例错误。亮点：由读取重数推导 $C_{\text{in}}(N,T)=NT(C_{\text{pre}}+L_0)+NLT(T-1)/2$ 完整；4 Agent 10 轮 162,000/5,000/167,000 token、0.561 美元成本、结构占比 55.6%/37.0%/7.4%、T=5/20 的 58,500/534,000、压缩 116,600、盈亏平衡 $p_{\text{loss}}^*=25.2\%$、120,000 预算最大 8 轮、AgentPrune 换算 45,522–117,936 与 87.2% 全部复算正确；AgentPrune 与 Anthropic 证据均按来源条件限定。
- 数据 minor：`agents.json` 该单元 `sources` 未列正文引用的 `hal-2025`。

### agt.multi.failure.error-propagation 错误传播与级联失败

- [major] `src/content/handbook/agents/multi/failure/error-propagation.md:41,291,356` — 原文 :41：“**定义（Agent 间协作失调）**：...包括：...角色越界（做了不属于自己职责且绕过验证的动作）。这些失败在 MAST 中归为第二类。”；:291 表 3 也把“角色越界”列在协作失调行；:356 覆盖检查写“Agent 间信息隐瞒、冲突或角色越界属于协作失调类失败，结合 MAST FC2 的模式...”。核验 MAST 论文（arXiv:2503.13657v3）：FM-1.2 “Disobey role specification” 属于 **FC1（System Design Issues）**；FC2 的六个模式为 FM-2.1 Conversation reset、FM-2.2 Fail to ask for clarification、FM-2.3 Task derailment、FM-2.4 Information withholding、FM-2.5 Ignored other agent's input、FM-2.6 Reasoning-action mismatch，不含角色越界。本单元表 1 :77 也把“不遵守角色规格 FM-1.2”列在 FC1，故 :41/:291/:356 与来源及本表矛盾。→ 建议把“角色越界”拆开：违反角色规格归 FC1/FM-1.2；若表现为任务偏离则归 FC2/FM-2.3；可写“角色越界在 MAST 中通常记为 FC1 的不遵守角色规格（FM-1.2），协作失调对应任务偏离（FM-2.3）等”。数据层：`agents.json` 该单元 keypoint 2 也有“角色越界属于协作失调类失败”的表述，需主代理同步澄清。
- [minor] `src/content/handbook/agents/multi/failure/error-propagation.md:73` — 表 1 前写“百分比是论文在 MAST-Data 上报告的出现率”。核验：论文 Figure 4 的失败分布图明确基于 **210 条带 MAST 标注的轨迹**（7 个系统各前 30 条），并声明 “intended to illustrate system-specific failure profiles rather than to serve as a performance comparison”；1600+ 是 MAST-Data 总量，不等于这组百分比的分母。→ 建议改为“百分比来自论文 Figure 4 的 210 条人工标注子集（7 个系统各 30 条），用于说明系统特有失败画像，不应作为性能比较或外推到 1600+ 条”。（与 loops :15 的 major 同源。）
- [nit] `src/content/handbook/agents/multi/failure/error-propagation.md:214-234` — 伪代码 `retry` 数组未初始化，`owner` 在 `build_handoff_context(..., owner)` 中使用但未定义/更新；`depth` 按阶段递增（每阶段视为一次交接），与“最大交接深度”语义可再明确。
- 其余未发现需修复问题。亮点：误差递推 $e_i=(1-e_{i-1})p+e_{i-1}(1-q)$、闭式解 $1-(1-p)^i$、稳态 $p/(p+q)$ 推导完整；p=0.05、5 阶段的 0.4633/0.6720/0.7467、交接遗漏 25.2%/7.8%、扇出 40 节点与 $q^*=10.3\%$、分支近似 5.368/2.176 全部复算正确；MAST 其余 14 模式百分比、9.4%/15.6%、MetaGPT vs ChatDev 60–68%/1.56x、GPT-4o 39%、Wordle/chess 案例均与论文核对一致；Prompt Infection 的自我复制、不公开共享全部通信、GPT-4o 反直觉结果与 LLM Tagging 组合防御均与论文一致。
- 数据 minor：`agents.json` 该单元 `sources` 未列正文引用的 `trail-2025`、`guo-survey`。

### agt.multi.failure.loops 循环、死锁与活锁

- [major] `src/content/handbook/agents/multi/failure/loops.md:15` — 原文：“MAST 在 1600+ 条标注轨迹中报告：步骤重复（FM-1.3）出现率 15.7%，未意识到终止条件（FM-1.5）12.4%，过早终止（FM-3.1）6.20%，对话重置（FM-2.1）2.20%”。核验：这些百分比数值与 MAST 论文一致，但论文正文未把这组比例归到 1600+ 条；论文的失败分布图 Figure 4 明确标注 “Distribution of failure in MAST-Data with MAST labels on total 210 traces... first 30 traces for each system”，并强调只用于说明系统特有失败画像、不是性能比较。→ 建议改为“MAST 在 210 条人工标注轨迹（7 个系统各 30 条，Figure 4）上报告：...”，并保留“不可跨数据集/跨框架直接比较”的限定；同源表述见 `error-propagation.md:73` 与 `reliability.md:15`，建议一并注明 210 条子集。
- [minor] `src/content/handbook/agents/multi/failure/loops.md:257` — 表 4 行 `| 组合逻辑 | 由调用方控制 | `&` 与 `|` 组合多个条件 |` 中，行内代码里的裸 `|` 会被 GFM 当作列分隔符，该行变成 5 列（表头 3 列），表格渲染错位；`check-agents-topic.mjs` 只检查 `$...$` 公式中的裸 `|`，未覆盖代码 span。→ 建议改为 `` `&` 与 `\|` 组合多个条件 ``（转义后在代码 span 中显示 `|`），或改写成不含裸 `|` 的表述。
- [minor] `src/content/handbook/agents/multi/failure/loops.md:174,180,189,193` — 伪代码使用未定义变量：`Φ(prev)` 的 `prev`（:189，未赋值）、`L_out_max`（:180，未列入输入）、`root_agent`（:174）与 `parent_owner`（:193）。→ 建议把 `prev` 改为 `last_phi`（初始化为 `Φ(initial_state)`）并比较 `Φ(state) > last_phi` 或 `Φ(state) != last_phi`；输入补 `L_out_max`；定义 `root_agent` 与 `parent_owner`（或由 `owner`/`final_owner` 派生）。
- 其余未发现需修复问题。亮点：看门狗误杀 $0.95^W$ 与截断几何期望表（0.5987/0.2146/0.1285/0.0461，8.03/15.71/17.43/19.08）、委派树 13/40/121 与 26k/80k/242k、期望链长 1.96/2.176/4.686、截断概率 0.531/0.216、死锁 0.30 全部复算正确；死锁/活锁/循环委派/责任真空区分、四层终止条件、owner/final_owner 规则，以及 OpenAI `max_turns`（默认 10、`MaxTurnsExceeded`、可设 `None`）与 AutoGen 8 种终止条件均与官方文档核对一致。

### agt.multi.failure.reliability 可靠性模式：验证、仲裁与降级

- [major] `src/content/handbook/agents/multi/failure/reliability.md:192-213` — 伪代码降级逻辑：第 2 行 `loop:` 后第 3 行总是 `run_multi_agent`；第 13–18 行触发熔断时 `path ← next_path(fallback_ladder, path)`、`result ← run_fallback(path, task)`，但第 18 行 `if verify(result): return ...` 失败后，第 19 行只 `trace.append(...)`，随后回到第 3 行重新运行完整多 Agent，而不是继续 `fallback_ladder` 的下一级；这与正文“第 14–18 行按阶梯降级”不符。另：若第 5 行校验失败但第 13 行熔断条件不成立，循环会无限重跑主路径，缺少重试上限/回到契约修复的路径。→ 建议把控制器改为有界循环（如 `for path in fallback_ladder`，或主路径设置最大重试后再进入下一级；回退验证失败时 `path ← next_path(...)` 并继续回退，而不是回到 `run_multi_agent`），并补 `B_min`、`threshold`、`loop_detected`、`evidence`、`verify` 的定义（:202-208 使用了这些未在输入中定义的符号）。
- 未发现推导或算例错误。亮点：PPV/NPV 推导（0.64/0.886、0.977/0.967）、期望成本（690k/818k/390k/368k）、共享错误分量多数投票（0.104/0.1309/0.1904，成功率 0.896/0.8691/0.8096）、熔断阈值（6.67%/4.44%/13.33%，L_f=500k/5k 的 0.667%/66.7%）全部复算正确；验证器“门/节点”双重角色、错误相关性、等预算表与任务适配性判据扎实，MAST/Multiagent Debate/Cognition/Anthropic 的证据边界标注清楚。
- 数据 minor：`agents.json` 该单元 `sources` 未列正文引用的 `anthropic-multiagent`、`hal-2025`。

## 3. 主题页发现

### agt.multi.frameworks 主题页（`src/content/handbook/agents/multi/frameworks.md`）

- 图示：内联 SVG（viewBox 760×226）XML 解析合法；4 个编号方框与 4 个单元一一对应，箭头 1→2→3→4 与正文阅读顺序一致；底部列出控制流、状态持久化、可观测性、沙箱、人工介入、成本对齐等共同判据及相邻主题。含 `role="img"`、`<title>`、`<desc>`、`aria-labelledby`，marker 引用可解析；`<figcaption>` 为纯文本。未发现 SVG 结构或图文矛盾。
- 导航与结构：含模块问题与学习目标（5 条）、知识树与四单元分工表（每行有“回答的问题/边界与不覆盖”）、技术演进位置、先修/关联/岗位路线、学习路线 A/B/C、四类可观察成果、研究前沿 4 组（含 2025–2026 官方文档与工程博客，标注证据类型与开放问题）、单元阅读顺序与检查方式。链接全部 4 个单元，另有 `topic:`/`unit:`/`branch:`/`path:`/`story:` 与 13 处 `source:` 链接，全部可解析。不是单元摘要拼接，综合与导航职责明确。
- 问题：[nit] 非空白字符 8,602（汉字 3,315），超过主题页 3,000–6,000 非空白字符的目标；内容密度高、无明显注水，但“2025–2026 整合”在目标/演进/前沿/阅读顺序中重复出现，可适当精简。[minor，数据] `agents.json` 本主题 `sources` 缺正文引用的 `camel-paper`、`metagpt-paper`、`chatdev-paper`、`why-multi-fail`、`agentscope-paper`、`anthropic-agents-2024`；同时列出未在主题页引用的 `agentbench`、`autogen-docs`。建议主代理同步数据 `sources`。

### agt.multi.failure 主题页（`src/content/handbook/agents/multi/failure.md`）

- 图示：内联 SVG（viewBox 720×150）XML 解析合法；4 个编号方框对应通信开销、错误传播、循环终止、可靠性模式，箭头与底部共同判据和正文一致；含 `role="img"`、`<title>`、`<desc>`、`aria-labelledby`，`<figcaption>` 纯文本。未发现 SVG 结构或图文矛盾。
- 导航与结构：含模块问题与学习目标（4 条）、四单元分工表、技术演进位置（成本与冗余/失败分类与传播/可靠性与冗余边界）、先修/关联/岗位路线、学习路线 A/B/C、四类可观察能力、研究前沿 4 组（含预印本、同行评议、工程博客，标注争议与开放问题）、单元阅读顺序与检查方式。链接全部 4 个单元，另有 `topic:`/`unit:`/`branch:`/`path:`/`story:` 与 8 处 `source:` 链接，全部可解析。不是单元摘要拼接。
- 问题：[minor] `failure.md:81` 提到 “HAL（预印本，2025）” 但未给 `source:hal-2025` 链接（HAL 在 `sources.json` 存在，且 `token-cost`/`reliability` 单元有引用）；建议补链接。数据 minor：`agents.json` 本主题 `sources` 缺正文引用的 `multiagent-debate`，也未列 HAL（若补链接应同步）；同时列出未在主题页引用的 `guo-survey`、`openai-agents-sdk`、`autogen-docs`。[nit] 非空白字符 9,572（汉字 4,145），超目标；Anthropic 4 倍/15 倍/80% 数字在模块问题、演进、前沿出现三次，可精简。

### 数据状态说明

- `agents.json` 中两个主题 `status` 仍为 `pending`，页面 frontmatter 为 `published`；若验收后需同步数据状态，请主代理确认。
- 全局 [nit]：预印本均以 `source:` 链接落到 `sources.json` 的 arXiv 记录，但正文未写 arXiv 编号（content-brief 建议预印本标注 arXiv 与年份/编号）；可在前沿处补编号（如 2503.13657、2410.02506、2410.07283），非阻断项。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| agt.multi.frameworks.conversational | 无 | 无 | 与 `failure.token-cost` 都含群聊 token 增长推导（本单元 K 轮单发言者；token-cost 为 N×T 全调用），参数化不同且边界段已声明；建议 token-cost 补回链。unit `sources` 缺 `camel-paper`（数据 minor） |
| agt.multi.frameworks.graph-sop | 无 | 无 | 与 `topology.group` 的控制权转移、`harness.recovery` 的幂等边界清楚；unit `sources` 缺 `langgraph-persistence`、`langgraph-interrupts`（数据 minor） |
| agt.multi.frameworks.role-platforms | 无 | 无 | 与 graph-sop 的 LangGraph 检查点/MetaGPT SOP、与 comparison 的跨框架矩阵边界清楚；伪代码重试边界 bug（major）；unit `sources` 缺 `chatdev-paper`（数据 minor） |
| agt.multi.frameworks.comparison | 无 | 无 | 与 `agt.multi.eval` 的评测指标/裁判/统计边界清楚；无数据缺口 |
| agt.multi.failure.token-cost | 无 | 无 | 与 `harness.context` 的单 Agent 压缩/缓存、与 conversational 的群聊公式有概念重叠但边界声明；unit `sources` 缺 `hal-2025`（数据 minor）；误区 6 数字 minor |
| agt.multi.failure.error-propagation | keypoint 2 字面覆盖，但“角色越界属 FC2”与 MAST FC1/FM-1.2 不符（major，含数据 keypoint 2） | 无 | 与 `agt.found.limits.error-compound` 的单 Agent 误差、`harness.verification` 的验证器边界清楚；unit `sources` 缺 `trail-2025`、`guo-survey`（数据 minor）；MAST 百分比分母 minor |
| agt.multi.failure.loops | 无 | 无 | 与 `found.limits.loops-drift`、`harness.loop.budget-control` 的单 Agent 循环/预算边界清楚；MAST 百分比归到 1600+（major）；表格裸 `\|`（minor）；伪代码未定义变量（minor）；数据无缺口 |
| agt.multi.failure.reliability | 无 | 无 | 与 `agt.multi.coordination.consensus` 的投票/共识、`agt.multi.eval` 的统计显著性边界清楚；伪代码降级循环（major）；unit `sources` 缺 `anthropic-multiagent`、`hal-2025`（数据 minor） |

补充核对结果：

- 8 个单元均实质具备九类认知要素（问题动机、定义/假设/符号、推导/机制、手算示例、对比权衡、边界反例、前沿、自测、来源），H2 结构均为 11 节；每单元 6 条误区（均说明假设被破坏后的现象）、4 道带答案要点的自测、5 条左右参考资料与“覆盖检查与边界”。
- 所有手算示例已用 node/python3 复算：除 `token-cost.md:285` 误区示例、`comparison.md:190` 的 443/444 取整外，其余数字与正文一致（详见 §2 各单元亮点）。
- 证据类型标注与 `sources.json` 的 `year`/`venue`/`note` 一致：AutoGen/CAMEL/MetaGPT/ChatDev/MAST/Prompt Infection/AgentPrune/AgentScope/AgentScope 1.0/Multiagent Debate/ICML/ACL/ICLR/NeurIPS 标注均未发现误标；官方文档标注 2025/2026 快照，与数据 `year` 一致；每个单元至少有 1 条 2024+ 来源且确实支撑前沿讨论（MAST 2025、Prompt Infection 2024、AgentPrune 2024、Anthropic 2025、Cognition 2025、OpenAI Agents SDK 2025、AgentScope 1.0 2025、ADK/MS Agent Framework 2025 等）。
- 跨单元/跨主题未发现长段复制；去掉链接后最长公共子串为约 97 字符（多为引用同一来源的事实句，如 Anthropic 15 倍/80% 方差），无段落级复制；除 `error-propagation` 的 FC2 归类与自身表 1 矛盾外，未发现单元间互相矛盾。
- 数据层建议主代理同步：`agents.json` 两个主题及其单元的 `sources` 列表补上正文实际引用的来源（frameworks 主题补 `camel-paper`/`metagpt-paper`/`chatdev-paper`/`why-multi-fail`/`agentscope-paper`/`anthropic-agents-2024`；conversational 补 `camel-paper`；graph-sop 补 `langgraph-persistence`/`langgraph-interrupts`；role-platforms 补 `chatdev-paper`；failure 主题补 `multiagent-debate` 与 HAL（若补链接）；token-cost 补 `hal-2025`；error-propagation 补 `trail-2025`/`guo-survey`；reliability 补 `anthropic-multiagent`/`hal-2025`）；`error-propagation` keypoint 2 的“角色越界属 FC2”需澄清；若验收后需要，更新两个主题的 `status`。

## 5. 门禁输出

```text
$ node scripts/check-agents-topic.mjs agt.multi.frameworks
count: 0
files: 5 (topic + 4 units), all problems: []
stats: topic chars 8,602 / cjk 3,315 / formulas 1 / tables 6 / sourceLinks 13 / internalLinks 21;
       units chars 13,168–15,287; cjk 7,202–7,605; formulas 73–80; tables 24–34;
       codeBlocks 1 each; sourceLinks 8–16; internalLinks 13–17

$ node scripts/check-agents-topic.mjs agt.multi.failure
count: 0
files: 5 (topic + 4 units), all problems: []
stats: topic chars 9,572 / cjk 4,145 / formulas 3 / tables 6 / sourceLinks 8 / internalLinks 41;
       units chars 18,118–19,712; cjk 8,667–9,746; formulas 145–201; tables 29–53;
       codeBlocks 1 each; sourceLinks 11–16; internalLinks 14–24
```

补充：两个主题的 frontmatter 均满足 `uid`/`kind`/`title`/`order`（单元 1–4）/`reviewed: "2026-12-25"`/`status: published`，与 `agents.json` 标题、顺序一致；SVG 合法；无 H1、标题公式、占位语、figcaption Markdown/公式、表格公式裸 `|`；站内链接与 `source:` 链接全部可解析。门禁未覆盖的 `loops.md:257` 代码 span 裸 `|` 已在本报告 §2 单独指出。

## 6. 必须由主代理修复的清单

无 blocker。以下按严重程度排列：

1. [major] `src/content/handbook/agents/multi/frameworks/role-platforms.md:129-134` — 重试伪代码在第 r 次尝试才成功时仍满足 `attempt == r`，会把成功任务标为失败并阻断下游；`mark_done`/解锁也未区分失败任务 — 用 `ok` 标志或 `for...else`，仅在所有尝试都失败时记失败并阻断下游。
2. [major] `src/content/handbook/agents/multi/failure/error-propagation.md:41,291,356` — 把“角色越界”归为 MAST FC2，与论文 FC1/FM-1.2 及本单元表 1 :77 矛盾（`agents.json` keypoint 2 同源） — 区分为 FC1/FM-1.2（不遵守角色规格）与 FC2/FM-2.3（任务偏离），并同步澄清数据 keypoint。
3. [major] `src/content/handbook/agents/multi/failure/loops.md:15`（同源 `error-propagation.md:73`、`reliability.md:15`） — 把 MAST 的 15.7%/12.4%/6.20%/2.20% 等写成“在 1600+ 条标注轨迹中报告”；论文 Figure 4 实际基于 210 条带标注轨迹（7 系统各 30 条）并声明仅作系统画像、非性能比较 — 统一改为“210 条人工标注子集（Figure 4）”，保留不可横比限定。
4. [major] `src/content/handbook/agents/multi/failure/reliability.md:192-213` — 回退验证失败后回到 `run_multi_agent` 而非 `fallback_ladder` 下一级；熔断条件不成立时主路径无重试上限；`B_min`/`threshold`/`loop_detected`/`evidence`/`verify` 未定义 — 改为有界阶梯循环（失败则推进下一级/终止），补全符号定义。
5. [minor] `src/content/handbook/agents/multi/failure.md:81` — 提到 HAL 但无 `source:hal-2025` 链接 — 补链接，并同步主题数据 `sources`。
6. [minor] `src/content/handbook/agents/multi/failure/token-cost.md:285,245` — 误区 6 第 9 轮“6,300 输入 + 500 输出”与本单元 4 Agent 模型不符（应为单 Agent 5,800、4 Agent 合计 23,200）；:245 “连一次最小输入都付不起”口径不清 — 按 §2 建议改为 23,200 或明确单 Agent 5,800。
7. [minor] `src/content/handbook/agents/multi/failure/loops.md:257` — 表 4 代码 span 内裸 `|` 会被 GFM 当列分隔符 — 转义为 `` `&` 与 `\|` 组合多个条件 ``。
8. [minor] `src/content/handbook/agents/multi/frameworks/conversational.md:144,146,154` — 伪代码 `usage` 重复计初始任务 token，预算未预留下一轮 — `usage ← 0` 并在调用前检查 `usage + est_tokens(prompt) + L_out_max > B`。
9. [minor] `src/content/handbook/agents/multi/frameworks/graph-sop.md:133,146` — 伪代码 `usage` 未初始化、`cost(step)` 在自增后调用且未累加实际节点 token — 初始化并累加各节点 token，调用前检查预算。
10. [minor] `src/content/handbook/agents/multi/frameworks/comparison.md:190,147` — 443 与 444 样本量表述不一致；伪代码 SE 的 `n` 与 `|T|·|seeds|` 运行次数口径不清 — 统一为 443.46 取整 444，补 `n_runs` 与独立性说明。
11. [minor] `src/content/handbook/agents/multi/failure/loops.md:174,180,189,193` — 伪代码 `prev`/`L_out_max`/`root_agent`/`parent_owner` 未定义 — 定义 `last_phi`、补输入与根/父负责人。
12. [minor，数据] `src/data/knowledge/domains/agents.json` — 两个主题及 6 个单元 `sources` 与正文引用不同步（缺项见 §3/§4） — 按 §4 列表补齐；`error-propagation` keypoint 2 澄清角色越界归类；确认是否更新 `status`。
13. [nit] `src/content/handbook/agents/multi/frameworks.md` / `failure.md` — 主题页 8,602/9,572 非空白字符超 3,000–6,000 目标；部分数字/整合表述重复 — 可精简（不影响验收）。
14. [nit] 各预印本引用未写 arXiv 编号；`error-propagation.md:214-234` 伪代码 `retry`/`owner` 未初始化/定义；`graph-sop.md:37` “超步”可改为“步进”以贴合当前 LangGraph 文档措辞。

## 7. 亮点与总体判断

可保留的优质解释/算例：

- **对话式与检查点**：`conversational` 的群聊二次增长与截断几何期望推导完整，12/24 轮与 q=0.2/0.05 的账本全部可复算；`graph-sop` 的无/有检查点期望成本（18,680 对 11,111 token）、Wald 恒等式用法、中断恢复重跑与副作用幂等边界讲得透，19.2 GB 检查点存储算例准确。
- **并行与重试**：`role-platforms` 的关键路径/工作量下界、6 任务 48→32 秒、14,070 token 与 2.0% 耗尽概率正确；CrewAI/ChatDev/AgentScope/ADK 的抽象对比与“高层平台检查日志/错误/调试”的判据具体。
- **等预算与统计**：`comparison` 的每次成功成本、等预算成功数、两比例 z 检验、95% CI 与样本量推导完整，12,500 对 8,333、4.8 对 7.2、z≈1.330 全部正确；选型矩阵与跨框架不可比因素讲得清楚。
- **失败与成本**：`token-cost` 的读取重数→平方增长、共享工件/摘要压缩盈亏平衡、120,000 预算 8 轮、AgentPrune 换算全部正确；`error-propagation` 的误差递推/闭式解/稳态、交接遗漏、扇出与上游验证盈亏平衡、Prompt Infection 分支近似扎实；`loops` 的死锁/活锁/循环委派/责任真空区分、看门狗与委派树算例、OpenAI/AutoGen 终止接口核对准确；`reliability` 的 PPV/NPV、期望成本、共享错误分量投票、熔断阈值与等预算表推导完整。
- **来源与证据**：MAST 的 1600+ 轨迹/7 框架/150 轨迹/κ=0.88/14 模式 3 类/9.4%/15.6%/60–68%/1.56x/39% 等关键数字均与论文核对一致；AgentPrune 的 2–11.8x、28.1–72.8%、\$5.6 对 \$43.7、3.5–10.8% 与摘要一致；Prompt Infection、Anthropic 4x/15x/80%/95%、OpenAI Agents SDK、AutoGen 终止条件、LangGraph 中断语义、Microsoft Agent Framework、Google ADK、AgentScope 1.0 等均核对准确；Cognition 按 `sources.json` 与调研记录核对（页面本次抓取超时）；厂商博客/预印本/官方文档的证据边界标注克制。

总体判断：**两个主题整体（含单元）均建议“Pass with fixes”验收通过**；其中 `agt.multi.frameworks` 主题页本身为 Pass（仅数据 `sources` 同步 minor 与篇幅 nit），`agt.multi.failure` 主题页为 Pass with fixes（补 HAL 链接）。8 个单元的公式、推导与手算示例经复算，除 `token-cost.md:285` 误区示例与 `comparison.md:190` 的 443/444 取整外未发现数值错误；无 keypoint 未覆盖、无缺失认知要素、无 blocker。主要风险集中在 4 个 major：`role-platforms` 重试伪代码边界 bug、`error-propagation` 的 FC2 角色越界归类、`loops` 把 MAST 百分比归到 1600+ 条的口径问题、`reliability` 降级伪代码回退循环；加上若干 minor（伪代码变量/预算、表格裸 `|`、HAL 链接、数据 `sources` 同步）。建议主代理先修 4 个 major 与第 5–12 项 minor，再复跑门禁并抽查修订处；修订后内容质量高，可作为多 Agent 框架与失败机制方向的示范单元。残余风险：MAST 百分比分母与 FC2 归类涉及 `agents.json` 数据，需主代理同步；伪代码修订后需确认复杂度结论不变。

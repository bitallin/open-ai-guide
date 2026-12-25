# Agent 推理与任务分解规划（agt.found.reasoning / agt.found.planning）独立复核报告

- 复核日期：2026-12-25
- 复核范围：`agt.found.reasoning` 与 `agt.found.planning` 两个主题页及全部 10 个单元页（reasoning 5 + planning 5），共 12 个文件
- 复核方法：完整通读 + 自动门禁（`node scripts/check-agents-topic.mjs`）+ 数值复算（node/python3）+ 来源元数据核对（`sources.json`，并用 arXiv API 对全部 28 条引用来源核对标题、年份、comment 与 journal_ref）
- 统计：单元页 10 个；非空白字符约 158,377（单元页 142,933 + 主题页 15,444）；汉字约 83,338（单元页 76,583 + 主题页 6,755）

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| agt.found.reasoning | 主题页 | Pass with fixes | Illusion of Thinking 证据等级误标（major）；DeepSeek-R1 标注不完整（minor）；SVG 箭头 1→4 与正文“单元 4 复用单元 3 的轨迹”不一致（minor）；篇幅略超目标（nit） |
| agt.found.reasoning | agt.found.reasoning.cot | Pass with fixes | DeepSeek-R1 标为“技术报告/预印本”，正式版已发表于 Nature 2025（minor，根因在 sources.json） |
| agt.found.reasoning | agt.found.reasoning.self-ask | Pass with fixes | $G_{\mid S}=1-0.55/0.72$ 隐含 $C\subseteq S$ 未声明（minor）；“论文使用 Bing”无依据（minor） |
| agt.found.reasoning | agt.found.reasoning.act-interleave | Pass with fixes | 10 轮串行延迟算式结果为 33.5 s，正文写 ≈23 s（blocker） |
| agt.found.reasoning | agt.found.reasoning.reflexion-head | Pass | 未发现需修复问题（算例、推导、边界均扎实） |
| agt.found.reasoning | agt.found.reasoning.limits-reasoner | Pass with fixes | Illusion of Thinking 实为 NeurIPS 2025，却多处标“预印本”并称“尚未经同行评议定论”（major） |
| agt.found.planning | 主题页 | Pass with fixes | LLM-Modulo（ICML 2024）/ Plan-and-Act（ICML 2025）证据等级误标（major）；篇幅略超目标（nit） |
| agt.found.planning | agt.found.planning.classical | Pass with fixes | LLM-Modulo 证据等级误标（major）；`stack(?x,?y)` 前提/效果与标准 Blocksworld PDDL 不符（minor）；A* 伪代码 CLOSED 处理与“允许重新打开”说明矛盾（minor） |
| agt.found.planning | agt.found.planning.llm-decompose | Pass with fixes | Plan-and-Act 实为 ICML 2025，却标“预印本”并称“仍是预印本”（major） |
| agt.found.planning | agt.found.planning.plan-execute | Pass with fixes | Plan-and-Act 证据等级误标（major）；ReWOO 全称展开写成 “Reasoning With Outlines”（minor） |
| agt.found.planning | agt.found.planning.llm-p-formal | Pass with fixes | LLM-Modulo 实为 ICML 2024，却标“预印本”（major） |
| agt.found.planning | agt.found.planning.replan | Pass with fixes | LLM-Modulo / Plan-and-Act 证据等级误标（major）；“ReplanBench 类基准”命名错误，实为 ToolMaze（minor） |

## 2. 逐单元发现

### agt.found.reasoning.cot 思维链与提示式推理

- [minor] `src/content/handbook/agents/found/reasoning/cot.md:123,242,271`（以及 `src/content/handbook/agents/found/reasoning.md:77,95`） — 原文：“（[DeepSeek-R1](source:deepseek-r1-2025)，技术报告/预印本，2025）”。核验：arXiv:2501.12948v2 的 journal_ref 为 “Nature volume 645, pages 633-638 (2025)”，该工作已有 Nature 同行评议正式版本；“技术报告/预印本”会低估其证据等级。→ 建议主代理把 `sources.json` 的 `deepseek-r1-2025` 更新为“技术报告/预印本；同行评议版本 Nature 2025”，正文改为“技术报告/预印本；Nature 2025 同行评议版本”或“同行评议（Nature 2025）”。
- 其余未发现需修复问题。亮点：串行成功率 $q^m>p_d$ 的盈亏平衡深度推导完整，4K 窗口 token 账本与输出上限瓶颈的区分、RL 内化后边际收益的三组对比数值均复算正确；误区 6 对“RL 后提示完全无用”做了条件化反驳，避免了非黑即白。

### agt.found.reasoning.self-ask 与分解式提问

- [minor] `src/content/handbook/agents/found/reasoning/self-ask.md:159-162` — 原文：“设某两跳数据集中，子问题全对的比例 $P(S)=0.72$，整题答对比例 $P(C)=0.55$。则：……$G_{\mid S} = 1 - 0.55/0.72 = 1 - 0.7639 = 0.2361$”。核验：$P(\neg C\mid S)=1-P(S\cap C)/P(S)$，仅凭两个边际概率 $P(S)$、$P(C)$ 不能推出 $P(S\cap C)$；该计算隐含 $C\subseteq S$（整题答对则子问题全对），而文中未声明。同理 $G=P(S)-P(C)$ 只有在 $C\subseteq S$ 时才等于 $P(S\cap\neg C)$。→ 建议补一句“假设整题答对必然意味着子问题全对（$C\subseteq S$）”，或把 $G$ 定义为 $P(S\cap\neg C)$ 并说明需要联合分布/条件数据。
- [minor] `src/content/handbook/agents/found/reasoning/self-ask.md:72` — 原文：“指定检索后端（论文使用 Bing）”。核验：arXiv:2210.03350 全文只写通过 SerpAPI 调用 “a popular internet search engine”，脚注给出 https://serpapi.com，未指明 Bing（全文检索无 Bing 字样）。→ 建议改为“通过 SerpAPI 调用搜索引擎”，或删除具体引擎名。
- 其余未发现需修复问题。亮点：$d\,q^m r>p_d$ 的分解质量阈值与 $R_s^m>R_1$ 的检索噪声连乘条件推导完整，3 跳/4 跳阈值表与调用 token/延迟账本复算全部正确；与 CoT、Agentic RAG 的边界清楚。

### agt.found.reasoning.act-interleave ReAct 与工具增强推理

- [blocker] `src/content/handbook/agents/found/reasoning/act-interleave.md:184` — 原文：“若单轮工具调用还要等待 0.5 s、模型生成 110 token 按 15 ms/token 计，10 轮的串行延迟约为 $10\times(1.2+0.015\times110+0.5)\approx23$ s”。复算：$1.2+0.015\times110+0.5=1.2+1.65+0.5=3.35$ s，$\times10=33.5$ s，不是 23 s。→ 建议改为“$\approx33.5$ s（约 34 s）”；若要保留 23 s，需同步调整单轮固定延迟/生成 token 数并保持前后一致。
- 其余未发现需修复问题。亮点：观测纠错递推 $p_{t+1}=p_t(1-d)+(1-p_t)\eta$ 与稳态 $p^*=\eta/(d+\eta)$ 推导、三组 $d,\eta$ 对照、token 二次增长表（2160/7110/18050）与合法率重试算例均复算正确；Toolformer 与 ReAct 的目标/轨迹/信用分配对比是本领域较清晰的边界说明，34/10 个百分点也与 ReAct 摘要一致。

### agt.found.reasoning.reflexion-head Reflexion 与语言化反馈

- 未发现需修复问题。
- 实质评价：尝试级 pass@1 与期望尝试次数递推（0.784/1.96 与 0.919/1.87）、评估器混淆矩阵精度（0.826 与 0.95）、错误反馈阈值 $\gamma<\Delta/(\Delta+\delta)$（0.429）及 $\gamma=0.5$ 时 $p_2=0.375<0.40$ 的算例全部复算正确。对 CriticGPT 的“训练依赖人类插入 bug 与人类反馈、仍会幻觉缺陷”的描述与论文正文一致（非摘要臆测）；与 `reflection` 主题的边界（只讲轨迹级语言化反馈，不重复 Self-Refine/跨任务经验）写得很清楚，七条误区均能指出假设破坏后的现象。

### agt.found.reasoning.limits-reasoner LLM-as-Reasoner 的局限

- [major] `src/content/handbook/agents/found/reasoning/limits-reasoner.md:15,78,116,189,218,230,261`（以及 `src/content/handbook/agents/found/reasoning.md:97`） — 原文：“一项 2025 年预印本……”“该工作为预印本”“该文是预印本”“双方均为预印本，结论尚未经同行评议定论”“Illusion of Thinking …… 预印本（2025）”。核验：arXiv:2506.06941v3 的 comment 明确写 “NeurIPS 2025. camera-ready version + additional discussion in the appendix”，即主文已被 NeurIPS 2025 接收；只有评论 2506.09250v2 仍是预印本。→ 建议主代理更新 `sources.json` 的 `illusion-thinking-2025`（venue: NeurIPS 2025，note: 同行评议（NeurIPS 2025）；方法论有争议），正文改为“同行评议（NeurIPS 2025）”，并保留“有预印本评论质疑、争议未定、需独立复现”的表述（争议本身仍成立，但不能说“尚未经同行评议”）。
- 其余未发现需修复问题。亮点：组合深度 $A(m)=(1-\epsilon)^m$ 与 $\epsilon\le1-(A^\star)^{1/m}$ 的深度—精度表（10.56%/5.43%/2.75%/2.21%/1.10%）、GSM-Symbolic 的“最高 65%”降幅、无关子句相对下降 19.4%、验证覆盖放行错误率 0.06/0.30 均复算正确；对 Illusion of Thinking 与评论的争议采取了条件化表述而非定论，证据类型表（“证明了什么/不能推出什么”）很有教学价值。

### agt.found.planning.classical 经典规划、PDDL 与 HTN

- [major] `src/content/handbook/agents/found/planning/classical.md:201,225` — 原文：“[LLM-Modulo 框架](source:llm-modulo-2024)（预印本，2024）”“[LLMs Can't Plan, But Can Help Planning in LLM-Modulo Frameworks](source:llm-modulo-2024)：预印本（2024）”。核验：arXiv:2402.01817v3 的 journal_ref 为 “Proceedings of the 41st International Conference on Machine Learning, Vienna, Austria. PMLR 235, 2024”，即 ICML 2024 同行评议论文（position paper）。→ 建议主代理更新 `sources.json` 的 `llm-modulo-2024`（venue: ICML 2024；note: 同行评议（ICML 2024）），正文统一改为“同行评议（ICML 2024）”；同类误标还见 `planning.md:86`、`llm-p-formal.md:52,198,221`、`replan.md:118,239,262`（见 §6 第 2 条）。
- [minor] `src/content/handbook/agents/found/planning/classical.md:41` — 原文：“例如 Blocksworld 中动作模式 `stack(?x,?y)` 的语义是：……前置条件为‘$x$ 在手里、$y$ 桌面上且顶上是空的’，效果为‘$x$ 叠在 $y$ 上、手变空’”。核验：标准 Blocksworld PDDL（PlanBench 采用）的 `stack(?x,?y)` 前提为 `holding(x)` 与 `clear(y)`，$y$ 不必在桌面上；效果还包括 `clear(x)`、`¬clear(y)`、`¬holding(x)`。→ 建议改为“$x$ 在手里、$y$ 顶上是空的（$y$ 不要求在桌面上）”，并补全效果。
- [minor] `src/content/handbook/agents/found/planning/classical.md:99`（与 `:108` 说明不一致） — 伪代码第 6 行 `if n.state ∈ CLOSED: continue` 会在节点弹出时直接跳过；即使第 10 行把更优路径的 $s'$ 重新放入 OPEN，弹出时仍被第 6 行丢弃，使正文第 108 行“需要允许重新打开节点”的重开机制在伪代码中失效。→ 建议弹出时比较 $g$ 值（若新路径更优则允许重新打开），或在伪代码中注明这是“不重开”版本并单独给出重开分支。
- 其余未发现需修复问题。亮点：Lah 数状态计数明确写了“不把手持状态单列”的口径，$S(4)=73$、$S(10)=58{,}941{,}091$、$G(10)=200$ 全部复算正确；A* 可采纳性证明、5 节点图上 A*（4 节点）vs Dijkstra（5 节点）的扩展顺序、$h_{\text{add}}=2>1=h^*$ 反例都很扎实；PDDL/HTN 原始文献未绑定来源时明确声明“不伪造出处”，符合规范。

### agt.found.planning.llm-decompose LLM 任务分解

- [major] `src/content/handbook/agents/found/planning/llm-decompose.md:193,218` — 原文：“[Plan-and-Act](source:plan-and-act-2025) 是 2025 年预印本……但仍是预印本”“……：预印本（2025）”。核验：arXiv:2503.09572v3 的 journal_ref 为 “ICML 2025”，该文已被 ICML 2025 接收。→ 建议更新 `sources.json` 的 `plan-and-act-2025`（venue: ICML 2025；note: 同行评议（ICML 2025）），正文改为“同行评议（ICML 2025）”，保留“收益依赖环境与训练数据”的边界；同类误标见 `planning.md:86`、`plan-execute.md:110,201,224`、`replan.md:60,120,239,261`。
- 其余未发现需修复问题。亮点：分解粒度概率—成本模型（$u_s=1-(1-p^s)^2$、$U_s$、$E_s$、$C_s$）的 4 组粒度表全部复算正确（如 $s=6$：0.8858/0.9870/0.9741/13.37/14.37；$s=1$：0.9996/0.9952/12.24/18.24），并正确指出“没有重试/验证时分组不改变成功率”；2024 综述五分类、Plan-and-Solve 的证据边界、PlanBench 严格口径均覆盖到位。

### agt.found.planning.plan-execute Plan-and-Execute 与 ReWOO 类方法

- [major] `src/content/handbook/agents/found/planning/plan-execute.md:110,201,224` — 原文：“[Plan-and-Act](source:plan-and-act-2025)（预印本，2025）”“本单元的三条主要线索均以预印本形式出现”“……：预印本（2025）”。核验同上：Plan-and-Act 为 ICML 2025 同行评议论文（arXiv:2503.09572v3 journal_ref）。→ 建议按 §6 第 2 条统一修正 `sources.json` 与正文。
- [minor] `src/content/handbook/agents/found/planning/plan-execute.md:15` — 原文：“Plan-and-Execute 与 ReWOO（Reasoning With Outlines，或按论文标题的表述‘将推理与观测解耦’）”。核验：arXiv:2305.18323 摘要明确 “ReWOO (Reasoning WithOut Observation)”，并非 “Reasoning With Outlines”。→ 建议改为 “ReWOO（Reasoning WithOut Observation，将推理与观测解耦）”。
- 其余未发现需修复问题。亮点：ReAct 输入 token 求和公式 $T_{\text{in}}^{\text{ReAct}}=(L+1)B+\frac{L(L+1)}{2}(r+o)$ 与 ReWOO 账本推导正确，$L=4$ 手算 3850/700/4550 与 2760、1.65 倍、39.3%、$\rho=0.1$ 时 1932/2.36 全部复算正确；明确澄清“ReWOO 并非让观测不再进入上下文”，并诚实指出 worker 同价时调用次数反而为 6 次，避免了框架宣传式结论。

### agt.found.planning.llm-p-formal LLM+P 与神经符号规划

- [major] `src/content/handbook/agents/found/planning/llm-p-formal.md:52,198,221` — 原文：“[LLM+P](source:llm-p-2023) 与 [LLM-Modulo](source:llm-modulo-2024) 均为预印本”“本单元的三条核心来源均为预印本……[LLM-Modulo](source:llm-modulo-2024)（预印本，2024）”“……：预印本（2024）”。核验：LLM-Modulo 为 ICML 2024（arXiv:2402.01817v3 journal_ref “PMLR 235, 2024”）；LLM+P 与 2024 规划综述确为预印本。→ 建议改为“LLM-Modulo 为同行评议（ICML 2024），LLM+P 与 2024 综述为预印本”。
- 其余未发现需修复问题。亮点：验证器误差下的接受率/精度推导 $P_{\text{valid}}(k)=\frac{p(1-\alpha)}{a}[1-(1-a)^k]$ 与条件精度不随轮数变化的结论清晰；$p=0.55,\alpha=0.05,\beta=0.10,k=3$ 的 0.5675/0.9207/0.9191/0.8462/0.0729 及 $\beta=0.30$ 的 0.6575/0.7947/0.9598/0.7627/0.1971 全部复算正确；开环上界 $p\cdot s$ 与“最优性相对于 $\hat{\Pi}$ 且依赖规划器配置”的限定很严谨。

### agt.found.planning.replan 执行监控、重规划与计划修复

- [major] `src/content/handbook/agents/found/planning/replan.md:60,118,120,239,261,262` — 原文：“二者均为预印本”“[LLM-Modulo](source:llm-modulo-2024)（预印本，2024）”“[Plan-and-Act](source:plan-and-act-2025)（预印本，2025）”“本单元绑定的 2024–2026 年来源均为预印本”。核验：LLM-Modulo 为 ICML 2024、Plan-and-Act 为 ICML 2025（见上）；其余 replan-benchmark-2026、plan-commitment-2026、planning-survey-2024 确为预印本。→ 建议按 §6 第 2 条统一修正。
- [minor] `src/content/handbook/agents/found/planning/replan.md:15` — 原文：“[ReplanBench 类基准](source:replan-benchmark-2026) 把工具失败与异常恢复作为独立评测对象”。核验：所链接论文 arXiv:2606.05806 的标题为 “When Tools Fail: Benchmarking Dynamic Replanning and Anomaly Recovery in LLM Agents”，摘要提出的基准名为 ToolMaze；arXiv 检索无 ReplanBench 条目。→ 建议改为“ToolMaze 等工具失败重规划基准”，避免把来源基准名写错。
- 其余未发现需修复问题。亮点：期望成本阈值 $c_A^*=(c_P-c_R)/(p_P-p_R)=12$ 的推导与 $c_A=10/20$ 的对照、$E_{R\to P}=4.6$、贝叶斯后验 0.4706/0.9697、重试预算 $1-(1-p)^R$ 与期望尝试次数、上下文容量 $f_{\max}=5$ 全部复算正确；明确说明自建期望成本模型不引用 plan-commitment-2026 的具体定理/数值，边界诚实。

## 3. 主题页发现

### agt.found.reasoning 主题页（`src/content/handbook/agents/found/reasoning.md`）

- [major] `src/content/handbook/agents/found/reasoning.md:97` — Illusion of Thinking 标为“预印本，2025”，实际为 NeurIPS 2025（arXiv:2506.06941v3 comment）。→ 按 §6 第 2 条统一修正。
- [minor] `src/content/handbook/agents/found/reasoning.md:77,95` — DeepSeek-R1 标为“技术报告/预印本，2025”，实际正式版发表于 Nature 645:633–638 (2025)（arXiv:2501.12948v2 journal_ref）。→ 按 §6 第 3 条修正。
- [minor] `src/content/handbook/agents/found/reasoning.md:60`（与 `:67` 不一致） — SVG 中从单元 1 底部向下连到单元 4 的箭头为 `<path d="M120 86 V120"/>`，单元 3 向下的箭头只连到单元 5（`M620 86 V124`）；而正文第 67 行写“单元 4 复用单元 3 的轨迹”。图示没有表达 3→4 的复用关系，导航含义与正文不完全一致。→ 建议把该箭头改为从单元 3 指向单元 4，或调整第 67 行/图注表述。
- [nit] 非空白字符 7,845（目标 3,000–6,000），高于目标区间，但内容为综合、演进、路线与前沿，不是单元摘要拼接；可保留。
- 其余良好：SVG XML 合法（`role="img"`、`<title>`/`<desc>`、`aria-labelledby` 引用均有效），`<figcaption>` 纯文本；链接全部 5 个单元及多个 topic/unit/branch/path/story；学习路线（A/B/C）、可观察成果、四组前沿（含证据类型与争议）齐全，与单元分工清晰。

### agt.found.planning 主题页（`src/content/handbook/agents/found/planning.md`）

- [major] `src/content/handbook/agents/found/planning.md:86` — 原文：“[LLM-Modulo](source:llm-modulo-2024)（预印本，2024）”“[Plan-and-Act](source:plan-and-act-2025)（预印本，2025）”。核验：LLM-Modulo 为 ICML 2024、Plan-and-Act 为 ICML 2025（arXiv journal_ref）。→ 按 §6 第 2 条统一修正。
- [nit] 非空白字符 7,599（目标 3,000–6,000），略高于目标区间；内容为知识树、演进、路线与前沿的综合，不是单元摘要拼接；可保留。
- 其余良好：SVG 结构合法、图示与五单元/重规划回路一致，figcaption 纯文本；链接全部 5 个单元及多个跨主题/路径链接；学习路线、成果、前沿四组（神经符号、长程规划、规划—执行效率、执行期恢复）与检查方式齐全。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| agt.found.reasoning.cot | 无（5/5 覆盖） | 无（问题动机、先修直觉、定义假设、推导、伪代码与复杂度、手算、对比表、误区、前沿、自测、参考与覆盖边界齐全） | 无；与 core.reasoning.cot、Self-Ask、ReAct、Reflexion、limits-reasoner 边界明确 |
| agt.found.reasoning.self-ask | 无（5/5 覆盖） | 无 | 无；与 CoT、ReAct、Agentic RAG 多跳检索、limits-reasoner 边界明确 |
| agt.found.reasoning.act-interleave | 无（5/5 覆盖） | 无 | 无；工具 schema/权限/执行实现归 Harness，RL 算法与 rollout 归 core.rl，未越界 |
| agt.found.reasoning.reflexion-head | 无（5/5 覆盖） | 无 | 无；明确只讲推理—行动轨迹上的语言化反馈，跨任务经验/元认知/Self-Refine 归 reflection 主题（需 reflection 侧复核不重复） |
| agt.found.reasoning.limits-reasoner | 无（5/5 覆盖） | 无 | 无；组合深度/忠实性基础归 core.reasoning.limits，长程失败模式归 agt.found.limits，验证器实现归 Harness |
| agt.found.planning.classical | 无（5/5 覆盖；第 5 条“原始文献待正文核验”已明确标注未核验、未伪造出处） | 无 | 无；随机性/部分可观测/效用归 decision，世界模型归 world，运行时恢复归 harness.recovery |
| agt.found.planning.llm-decompose | 无（5/5 覆盖） | 无 | 无；与 classical（形式化搜索）、plan-execute（执行接口）、llm-p-formal（翻译与 critic）边界清晰 |
| agt.found.planning.plan-execute | 无（5/5 覆盖） | 无 | 无；与 llm-decompose、replan、harness.recovery/context 边界清晰 |
| agt.found.planning.llm-p-formal | 无（5/5 覆盖） | 无 | 无；与 classical、llm-decompose、replan、harness.verification/permissions 边界清晰 |
| agt.found.planning.replan | 无（5/5 覆盖） | 无 | 无；运行时检查点/幂等/恢复归 harness.recovery，单步反思归 reflection，决策归 decision |

补充数据一致性说明（非正文作者错误，需主代理复核）：`reasoning.md:83` 称本主题是具身智能算法工程师（`path:embodied`）的先修知识，与 `docs/agents-theory/briefs/agt.found.reasoning.md` 一致；但 `src/data/knowledge/paths.json` 的 `embodied` 路径（含 advanced）未列 `agt.found.reasoning`。请主代理确认是补路径数据还是调整简报/文案。

## 5. 门禁输出

- `node scripts/check-agents-topic.mjs agt.found.reasoning` → `count: 0`，`problems: []`；6 个文件（主题页 + 5 单元），`chars`: cot 13,771 / self-ask 12,726 / act-interleave 14,770 / reflexion-head 13,890 / limits-reasoner 15,420 / topic 7,845；每单元均 ≥1 个 ```text 代码块、2+ 表格、2+ source 链接与站内链接。
- `node scripts/check-agents-topic.mjs agt.found.planning` → `count: 0`，`problems: []`；6 个文件（主题页 + 5 单元），`chars`: classical 14,405 / llm-decompose 13,117 / plan-execute 14,663 / llm-p-formal 13,757 / replan 16,414 / topic 7,599；格式项全部通过。
- 另运行 `node scripts/theory-report.mjs --domain agents`：全领域 `problems` 为 0，两个主题无 `statusMismatch`/`unknownEntries`。
- 说明：自动门禁只检查结构/链接/格式，不检查上文数值与证据等级问题（blocker 与 major 均未被门禁捕获）。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/agents/found/reasoning/act-interleave.md:184` — 10 轮串行延迟算式 $10\times(1.2+0.015\times110+0.5)$ 实为 33.5 s，正文写 ≈23 s — 改为 ≈33.5 s（约 34 s），或同步调整参数。
2. [major] 来源元数据与证据等级（先改 `src/data/knowledge/sources.json`，再统一改正文）：`llm-modulo-2024` 实为 ICML 2024（arXiv:2402.01817 journal_ref PMLR 235, 2024）；`plan-and-act-2025` 实为 ICML 2025（arXiv:2503.09572 journal_ref ICML 2025）；`illusion-thinking-2025` 实为 NeurIPS 2025（arXiv:2506.06941v3 comment）；正文多处标“预印本”。涉及 `planning.md:86`、`classical.md:201,225`、`llm-decompose.md:193,218`、`plan-execute.md:110,201,224`、`llm-p-formal.md:52,198,221`、`replan.md:60,118,120,239,261,262`、`reasoning.md:97`、`limits-reasoner.md:15,78,116,189,218,230,261` — 改为“同行评议（ICML 2024/ICML 2025/NeurIPS 2025）”，并删除“均为预印本/仍是预印本/尚未经同行评议定论”等表述；Illusion 的“有预印本评论质疑、争议未定”可保留。
3. [minor] `src/content/handbook/agents/found/reasoning/cot.md:123,242,271`（及 `reasoning.md:77,95`） — DeepSeek-R1 标为“技术报告/预印本”，arXiv:2501.12948v2 journal_ref 显示 Nature 645:633–638 (2025) — 建议更新 `sources.json` 并注明“同行评议版本 Nature 2025”。
4. [minor] `src/content/handbook/agents/found/reasoning/self-ask.md:159-162` — $G_{\mid S}=1-0.55/0.72$ 隐含 $C\subseteq S$，仅凭 $P(S),P(C)$ 不能推出 $P(\neg C\mid S)$ — 补写假设或改定义。
5. [minor] `src/content/handbook/agents/found/reasoning/self-ask.md:72` — “论文使用 Bing”无依据（论文只写 SerpAPI 调用搜索引擎） — 改为“通过 SerpAPI 调用搜索引擎”。
6. [minor] `src/content/handbook/agents/found/planning/plan-execute.md:15` — ReWOO 全称写成 “Reasoning With Outlines” — 改为 “Reasoning WithOut Observation”。
7. [minor] `src/content/handbook/agents/found/planning/classical.md:41` — `stack(?x,?y)` 前提多出“$y$ 桌面上”、效果漏 `clear(x)`/`¬clear(y)` — 按标准 Blocksworld PDDL 修正。
8. [minor] `src/content/handbook/agents/found/planning/classical.md:99` — 伪代码弹出 CLOSED 节点直接跳过，使“允许重新打开”在代码中失效 — 弹出时比较 $g$ 值或注明不重开版本。
9. [minor] `src/content/handbook/agents/found/planning/replan.md:15` — “ReplanBench 类基准”所指论文实际提出 ToolMaze — 改为“ToolMaze 等重规划基准”。
10. [minor] `src/content/handbook/agents/found/reasoning.md:60`（与 `:67`） — SVG 箭头 1→4 与“单元 4 复用单元 3 的轨迹”不一致 — 改为 3→4 或调整文字。
11. [minor/data] `src/data/knowledge/paths.json` 的 `embodied` 路径未列 `agt.found.reasoning`，但 brief 与 `reasoning.md:83` 称其为具身智能先修 — 请主代理复核补路径或改文案（非正文作者错误）。

## 7. 亮点与总体判断

- **总体判断**：两个主题的正文质量高、结构完整、机制与算例密集，**建议在修复上述 blocker 与证据等级 major 后验收通过**（Pass with fixes）。10 个单元均实质覆盖 `agents.json` 的全部 keypoints，九类认知要素齐全，反例/误区均能指出假设被破坏后的具体现象，自测题均附可核对要点；未发现跨单元长段落复制或互相矛盾。
- **可保留的优质解释/算例**：
  - `reasoning/act-interleave`：观测纠错递推与稳态 $p^*=\eta/(d+\eta)$、token 二次增长公式与合法率重试算例，把“多查一次不一定更好”“多给几轮成本平方增长”量化得很清楚（除 184 行延迟数字外全部正确）。
  - `reasoning/reflexion-head`：评估器混淆矩阵精度与错误反馈阈值 $\gamma<\Delta/(\Delta+\delta)$，将“反思可能有害”做成可计算判据；与 reflection 主题的边界处理是范本。
  - `reasoning/limits-reasoner`：串行误差累积、验证覆盖残余错误率、证据类型“证明了什么/不能推出什么”表，对 Illusion of Thinking 争议的表述克制（仅证据标签需更正）。
  - `planning/classical`：Lah 数状态计数（明确口径）、A* 最优性证明与扩展顺序对照、$h_{\text{add}}$ 反例，学术严谨度突出。
  - `planning/llm-decompose`：分解粒度概率—成本模型及 4 组粒度表全部可复算，并正确指出“分解必须配合局部验证/重试才有收益”。
  - `planning/plan-execute`：ReAct/ReWOO token 账本推导、价格敏感性 $\rho$ 与“观测仍进入 solver”的诚实澄清。
  - `planning/llm-p-formal`：验证器误差下“多轮提高覆盖率但不改变条件精度”的推导与算例。
  - `planning/replan`：期望成本阈值 $c_A^*$、贝叶斯异常后验、重试预算与上下文容量 $f_{\max}$ 构成完整的执行期决策账本。
  - 两个主题页均承担了综合、演进、边界与导航职责，不是单元摘要拼接；SVG 结构合法、figcaption 纯文本。
- **残余风险**：
  1. `replan-benchmark-2026`（ToolMaze）与 `plan-commitment-2026` 是 2026 年新预印本，本次只核对了标题/摘要/元数据，未做全文复现；正文已按预印本克制引用，读者仍需注意结论时效。
  2. `sources.json` 中多条来源元数据过时（本报告发现的 4 条），这些来源可能被其他主题复用，建议主代理做一次全库 venue/note 复核。
  3. `reasoning.reflexion-head` 与 `reflection.reflexion` 的边界在本单元写得清楚，但仍需 reflection 方向的复核确认对方没有重复同一机制段落。
  4. `search-r1-2025` 的 COLM 2025 标注依赖 `sources.json`（arXiv API 未给出 venue），本次未能独立二次核验，标记“需主代理复核”。

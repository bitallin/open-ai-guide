# Agent 定义、类型与历史 / LLM Agent 架构范式 独立复核报告

- 复核日期：2026-12-25
- 复核范围：`agt.found.concepts`（主题页 + 5 个单元）与 `agt.found.llm`（主题页 + 5 个单元），共 12 个文件；另核对 25 个被引来源的 `sources.json` 元数据与外部记录
- 复核方法：完整通读全部 12 个文件 + 自动门禁（`check-agents-topic`）+ 全部手算示例用 Python 复算 + 来源元数据核对（arXiv 摘要页/API、OpenReview、Crossref、官方页面抽查）+ 跨单元 28 字符 shingle/80 字重复段检查 + 内链目标标题比对
- 统计：单元页 10 个、主题页 2 个；非空白字符约 138,349（单元 124,201 + 主题 14,148）；汉字约 69,894（单元 64,586 + 主题 5,308）

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| agt.found.concepts | `rational-agent` 理性 Agent 与环境耦合 | Pass | 未发现需修复问题 |
| agt.found.concepts | `taxonomy` 反应式、审议式与混合架构 | Pass with fixes | 1 major（伪代码安全分支被无条件赋值覆盖）；2 minor（阈值结论边界、与 llm 谱系重叠） |
| agt.found.concepts | `bdi` BDI 与意图导向 Agent | Pass with fixes | 1 minor（缺 BDI 原始/权威来源）；1 nit（重审成本近似重复计数） |
| agt.found.concepts | `learning-agent` 强化学习与学习型 Agent | Pass with fixes | 1 major（keypoint 的“可解释性更弱”未实质覆盖）；2 minor（样本步数取整、回报下标）；2 nit |
| agt.found.concepts | `history` 从符号 Agent 到 LLM Agent 的历史线索 | Pass with fixes | 1 blocker（搜索树算例 4^12 与自述求和公式矛盾）；3 minor（POMDP 复杂度口径、Context Rot 表述、缓存空间）；1 nit |
| agt.found.llm | `four-modules` Profile、Memory、Planning、Action 四模块 | Pass | 1 nit（检索复杂度表述） |
| agt.found.llm | `perceive-think-act` 感知-规划-行动-反思循环 | Pass | 1 nit（伪代码 `last_obs` 未定义） |
| agt.found.llm | `architecture-spectrum` 从 prompt chain 到自治循环的架构谱系 | Pass with fixes | 2 minor（阈值结论边界、Anthropic 文章归属）；1 nit（官方文章更新日期） |
| agt.found.llm | `react-paradigm` 推理-行动交错范式 | Pass | 1 nit（伪代码重试/验证回写） |
| agt.found.llm | `cognitive-arch` CoALA：语言 Agent 的认知架构视角 | Pass with fixes | 1 minor（“元认知”仅提及）；1 nit（伪代码内部行动 `o_t`） |
| 共性 | 来源元数据（两主题） | Pass with fixes | 1 major（5 条来源的 venue/证据类型已过时，正文与 sources.json 一致但两者都需更新） |
| 主题页 | `agt.found.concepts` 主题页 | Pass | 未发现需修复问题（图示、导航、路线、前沿均合格） |
| 主题页 | `agt.found.llm` 主题页 | Pass with fixes | 1 minor（长度 9,158 字符，超目标 3,000–6,000/3,000–5,000）；1 minor（链接显示文本与目标标题不一致） |

总体结论：**两个主题均建议“修订后验收通过”（Pass with fixes）**。`concepts` 有 1 个阻断项（`history` 搜索树算例与自身公式矛盾）与 2 个主题内重大问题；`llm` 的 5 个单元没有阻断/重大问题，主要问题是共性来源元数据与若干次要修订。

## 2. 逐单元发现

### agt.found.concepts.rational-agent 理性 Agent 与环境耦合

未发现需修复问题。复算核对：$\mathbb{E}[M_A]=1.70$、$\mathbb{E}[M_B]=2.40$，差额分解 $0.15-0.69-0.26+0.10=-0.70$ 与 $2.40-1.70=0.70$ 一致；盈亏平衡 $c_A=0.05$；$0.95^5=0.7738$、$0.90^5=0.5905$、差 $0.1833$；$1/0.95=1.0526$、$1/0.90=1.1111$、$0.75/0.95=0.7895$、$0.06/0.90=0.0667$、比值 $11.8$ 均正确。亮点：几何重试的尾和推导、把 $V,c,T,\lambda,C_f$ 统一量纲的期望净性能判据、PEAS 三任务对照表与 5 条“假设被破坏时”的误区都写得很扎实；伪代码给出幂等键、预算检查与外部 $M$ 评估，复杂度 $O(T(C_{\text{prog}}+C_{\text{tool}}))$ 成立。

### agt.found.concepts.taxonomy 反应式、审议式与混合架构

- [major] `src/content/handbook/agents/found/concepts/taxonomy.md:148-154` — 伪代码第 4–5 行 `若 安全事件(o) 或 规划器超时/不可用: 模式 ← 反应; a ← R(b, o); 记录降级原因` 之后，第 9 行 `a ← 若 π 非空则取 π 下一步 否则 R(b, o)` 是无条件执行，会用旧计划步骤覆盖安全反射动作（π 非空时）。这使“安全层可否决审议层”的正文主张（第 122–123 行）在伪代码里失效。建议把第 9 行改为受模式保护的分支：`若 模式=审议 且 π 非空: a ← π 下一步；否则: a ← R(b, o)`，并在 `请求人工或终止` 后显式 `continue/return`。
- [minor] `src/content/handbook/agents/found/concepts/taxonomy.md:101` — “若 $P_A\le P_W$，自治循环既更贵又不更可靠，不应选择”只在 $\mathbb{E}[T]\ge N$ 时成立；若 $\mathbb{E}[T]\le N$ 且 $P_A\le P_W$，自治循环更便宜但不可靠，并非“更贵”。建议拆成“若 $P_A\le P_W$ 且 $\mathbb{E}[T]\ge N$，不更可靠也不更便宜，不应选择；若 $\mathbb{E}[T]\le N$，则直接比较成功率（或比较成本与可靠性）”。
- [minor] `src/content/handbook/agents/found/concepts/taxonomy.md:129-138` — “LLM 时代的连续谱”与 `agt.found.llm.architecture-spectrum` 的四个形态（prompt chain/工作流/自治循环/事件驱动）概念重叠；本单元边界段（第 269 行）只列了 `llm` 主题内的四模块/ReAct/CoALA，没有点明“连续谱的详细选型、阈值与长时交接见 `unit:agt.found.llm.architecture-spectrum`”。建议在边界段或该小节末补一句互链，明确本单元只做“映射回传统反应式—审议式谱系”，详细形态选型归另一单元。实际正文未发现长段复制。

其余正确：信念更新公式与 $O(\lvert\mathcal{S}\rvert^2)$ 复杂度成立；阈值推导 $V^*=\frac{\lambda(T_P-T_R)+c_P}{p_P-p_R}$ 与算例（$4.495$、$4.70$、差 $0.205$、$V^*=2.4375$；$V=2$ 时 $1.795$ vs $1.76$）复算一致；混合路由算例（$0.906/0.968/0.951$，平均延迟 $0.685$ s，净效用 $4.525/4.640/4.72075$，差 $0.08075$）全部正确。

### agt.found.concepts.bdi BDI 与意图导向 Agent

- [minor] `src/content/handbook/agents/found/concepts/bdi.md:35-49, 259-262` — 信念/愿望/意图、实践推理、盲目/单一心智/开放心智承诺等经典 BDI 定义没有落到 `source:` 链接：参考资料只有 AIMA（仅作“经典背景”）与三篇 2024–2026 预印本。调研笔记明确记录 BDI 原始文献（Rao & Georgeff, 1995）为“待核验”，正文正确回避了编造引用，但学习者无法从本单元回溯定义来源。建议主代理核验并补充一条 BDI 原始/权威来源（或至少核实 AIMA 对 BDI 的覆盖并在参考条目中说明），同时保持“经典定义”与“2026 预印本阈值理论”的证据区分。
- [nit] `src/content/handbook/agents/found/concepts/bdi.md:79-84` — 检查点开销 $\lceil H/m\rceil C_d$ 与触发事件期望开销 $qHC_d$ 直接相加，会在“触发事件恰好落在检查点”时重复计数；作为上界/近似可以，但正文只说“假设独立”。建议注明“该式把检查点与触发事件按独立事件相加，是保守近似；若触发与检查点可能重合，应减去重合期望”。
- 亮点：意图过滤/持久性、切换成本与滞回、修复/重规划/放弃两版阈值模型推导完整；手算 $4.0/5.0/3.0/3.5$、阈值 $0.60/0.90/1.00$、带兜底 $5.75/6.05/3.70$ 与 $p_r^*=4.25/6.5\approx0.6538$ 全部复算正确，且“兜底越好越不值得为高成功率付高成本”的结论与公式一致。伪代码的承诺/重新考虑流程清晰。

### agt.found.concepts.learning-agent 强化学习与学习型 Agent

- [major] `src/content/handbook/agents/found/concepts/learning-agent.md:5, 23, 259`（正文第 15、92、129、226 行）— keypoint 4“知识从交互与奖励中习得，泛化强但**可解释性**与安全约束更弱”在 description、学习目标 5 与覆盖检查中都被声称已覆盖，但正文没有实质讨论可解释性：全文“可解释”只出现在 description/目标/覆盖声明中，机制、对比表与误区均未解释学习型策略/值函数/奖励模型为何难以审计、信用分配跨步为何难归因、与 BDI/PEAS 显式状态形成何种对照。安全约束（误区 5、开放问题）与泛化（第 92、129 行）有实质内容，唯独可解释性缺位。建议在“对比、变体与权衡”表 1 或误区部分补一段：函数逼近/策略网络/奖励模型的不可解释性、跨步信用分配、审计困难；缓解手段（轨迹日志、探针、外部验证器、约束动作集、可验证终态）；并同步修正覆盖检查的表述。
- [minor] `src/content/handbook/agents/found/concepts/learning-agent.md:188-189` — 表格“每回合 5 步的总步数”按取整后的回合数相乘：$339\times5=1695$、$259\times5=1295$；按期望回合数应为 $338.70\times5=1693.5$（约 1,694）与 $258.47\times5=1292.4$（约 1,292）。$0.70$ 行 $1189.98\times5=5949.9\approx5950$ 正确。建议改为精确乘积（约 1,694 / 约 1,292）或在表头注明“按取整回合数 ×5”。
- [minor] `src/content/handbook/agents/found/concepts/learning-agent.md:52-54` — 目标写作 $J(\theta)=\mathbb{E}[\sum_{t=0}^{T-1}\gamma^t r_t]$，但轨迹定义为 $\tau=(s_0,a_0,o_1,r_1,\dots,a_{T-1},o_T,r_T)$，奖励下标从 $r_1$ 开始；应改为 $\sum_{t=1}^{T}\gamma^{t-1}r_t$ 或在轨迹中定义 $r_0$。同时第 39 行使用 Sutton–Barto 的 $R_{t+k+1}$ 约定，建议两处统一。
- [nit] `src/content/handbook/agents/found/concepts/learning-agent.md:230` — “AlphaZero……证明自对弈、搜索与策略/价值网络可相互增强”中“证明”过强，实验性结果建议改为“展示/表明”。
- [nit] `src/content/handbook/agents/found/concepts/learning-agent.md:153-154` — 伪代码第 8 行“否则把轨迹标记为 invalid 并截断”之后第 9 行仍执行 `E.step(a_t)`；应在截断分支加 `break`（或跳过 step/回报计算）。
- 亮点：Q-learning TD 更新算例（目标 $4.6$、$\delta=2.6$、$Q_{\text{new}}=3.3$；$\gamma=0.5$ 时 $3.0/1.0/2.5$）、REINFORCE 对数导数推导、$\epsilon$-greedy 算例 $0.59$、稀疏奖励 $K/p^T$ 账本均正确；Agentic RL 与单轮 RLHF 的四点差异（多轮部分可观测、副作用、奖励来源、环境工程）写得清楚，DeepSeek-R1 与 Agentic RL 综述的引用与元数据一致。

### agt.found.concepts.history 从符号 Agent 到 LLM Agent 的历史线索

- [blocker] `src/content/handbook/agents/found/concepts/history.md:132-144` — 算例写“朴素搜索的节点数上界为 $N_{\text{nodes}}\approx4^{12}=16{,}777{,}216$”，并按 $16{,}777{,}216\times1\,\mu\text{s}=16.78$ s 计算；但本单元第 66–69 行自己给出 $N_{\text{nodes}}\le\sum_{k=0}^{d}b^k=\frac{b^{d+1}-1}{b-1}$。对 $b=4,d=12$，$\sum_{k=0}^{12}4^k=(4^{13}-1)/3=22{,}369{,}621$（约 22.37 s），$4^{12}$ 只是深度 12 的叶节点数/路径数，且不是总节点数的“上界”（总节点数更大）。同理 $b_{\text{eff}}=1.5$ 时 $\sum_{k=0}^{12}1.5^k=387.239$（约 0.387 ms），加速比 $22{,}369{,}621/387.239\approx57{,}767$（约 $5.78\times10^4$），而非正文的 $129.75$、$0.130$ ms、$129{,}308$（$1.29\times10^5$）。两种修法任选其一并全文一致：① 按求和公式改用 $22{,}369{,}621$、$22.37$ s、$387.24$、$0.387$ ms、$5.78\times10^4$ 倍；② 明确改为“深度 $d$ 的叶节点数/路径数 $b^d$”，删去“节点数上界”的说法，保留 $16.78$ s、$129.75$、$0.130$ ms、$1.29\times10^5$ 倍，并说明未计入浅层节点。
- [minor] `src/content/handbook/agents/found/concepts/history.md:82-85, 152-158` — 把 $C_{\text{update}}=O(\lvert\mathcal{S}\rvert^2\lvert\mathcal{A}\rvert\lvert\mathcal{O}\rvert)$ 称为“一次精确信念更新”，并与 `taxonomy.md:99` 的“一次信念更新 $O(\lvert\mathcal{S}\rvert^2)$”口径不一致。给定动作 $a_{t-1}$ 与观测 $o_t$ 的单次信念更新是 $O(\lvert\mathcal{S}\rvert^2)$；乘上 $\lvert\mathcal{A}\rvert\lvert\mathcal{O}\rvert$ 是对所有动作—观测对做一次完整信念备份（POMDP backup）的代价。算例 $256^2\times6\times4=1{,}572{,}864$ 本身正确，建议改写为“对所有 $(a,o)$ 做一次完整备份的乘加次数”，并说明单次 $(a,o)$ 更新为 $O(\lvert\mathcal{S}\rvert^2)$，与 `taxonomy` 对齐。
- [minor] `src/content/handbook/agents/found/concepts/history.md:104` — “Context Rot……记录输入变长时性能的**非单调**退化”与报告原文不符：Chroma 报告写的是性能随输入变长而下降，“often in surprising and **non-uniform** ways”（不同任务/模型上不均），并未主张“非单调”。建议改为“性能随输入变长而下降，且在不同任务与模型上表现不均（non-uniform）”。
- [minor] `src/content/handbook/agents/found/concepts/history.md:123` — 伪代码带无界缓存 `缓存[k] ← 候选`，但复杂度写“$O(1)$ 额外空间”；应为 $O(1)$ 判断加 $O(\text{缓存条目数})$ 空间（或声明缓存有上限/过期策略）。另第 110–124 行的缓存键无版本/失效条件，任务特征语义变化时可能返回陈旧候选，建议补一句失效策略。
- [nit] `src/content/handbook/agents/found/concepts/history.md:17, 39, 70, 167-168` — STRIPS、专家系统、Brooks 包容架构作为历史坐标被直接使用，未落到 `source:` 链接（单元已声明“不引用未经核验的原始论文编号”，但库内有 AIMA 可支撑教材级表述）。建议补 AIMA 引用或明确“经典概念按教材概述、不逐条引原始文献”。
- 亮点：问题—瓶颈—回应的历史组织、两张对照表、范式选择伪代码都合格；POMDP 信念维度 $2^8-1=255$、float32 $1020$ B、$1{,}572{,}864$ 次乘加与 $1.57$ ms 的计算正确（仅“一次更新”的命名需按上条修正）。

### agt.found.llm.four-modules Profile、Memory、Planning、Action 四模块

- [nit] `src/content/handbook/agents/found/llm/four-modules.md:124, 138` — “检索平均 $O(\log\lvert M\rvert+k)$（依赖索引结构）”只在特定树/ANN 索引下近似成立；精确向量检索为 $O(\lvert M\rvert)$，ANN 为近似次线性且不保证 $\log$。正文已有“依赖索引结构”的限定，建议再明确“精确检索 $O(\lvert M\rvert)$，ANN 近似检索按索引类型与召回率权衡”，避免被读成通用结论。
- 其余未发现需修复问题。复算：$B-P_0-R=29{,}568$；$45\times650=29{,}250$、$46\times650=29{,}900$，$T_{\max}=45$；边界占用 $32{,}450$ vs 超窗 $33{,}100$；历史占比 $89.3\%$、profile $3.7\%$、预留 $6.1\%$；检索 $f=0.2$ 时每步 $770$、$T_{\max}=38$（$38\times770=29{,}260$、$39\times770=30{,}030$），减少 7 步约 $15.6\%$；$f=1$ 时 $1{,}250$、$T_{\max}=23$；工具 $m=5/12/20$ 对应 $P_0=1{,}500/2{,}760/4{,}200$、可用 $29{,}268/28{,}008/26{,}568$、$T_{\max}=45/43/40$，每工具 $180/650\approx0.28$ 步；累计 $45\times1{,}200+\frac{45\times46}{2}\times650=726{,}750$ token。全部正确。亮点：预算不等式推导完整，把“工具 schema 挤占上下文”与“累计输入随步数平方增长”量化，表 2 对 Wang 四模块/CoALA/Agentic RL 三种视角的分工界定清楚，边界失效（profile-action 契约、memory 污染 planning 等）具体可查。

### agt.found.llm.perceive-think-act 感知-规划-行动-反思循环

- [nit] `src/content/handbook/agents/found/llm/perceive-think-act.md:135, 140, 153` — 伪代码第 1 行初始化了 `h/spent/seen/repeat`，但第 6 行使用 `V(h, last_obs)` 时 `last_obs` 未定义/未更新；第 19 行又写成 `V(h, o_t)`。建议在初始化中加 `last_obs ← 初始观测`，每步更新 `last_obs ← o_t`，并统一验证器调用参数。
- 其余未发现需修复问题。复算：$0.95^{10}=0.5987$、$0.95^{20}=0.3585$、$0.95^{30}=0.2146$、$0.99^{10}=0.9044$、$0.99^{20}=0.8179$、$0.99^{30}=0.7397$；$p_{\text{eff}}=1-0.05\times0.2=0.99$；$0.95^{16}=0.4401$、$0.99^{16}=0.8515$，成本 $4{,}800\to6{,}720$（+40%），成功率提高约 41.1 个百分点；$\mathbb{E}[T]=(1-0.95^{30})/0.05=15.71$、成本 $18{,}848$、上限触发 $21.46\%$；$N=60$ 时 $19.08$、$22{,}895$、$4.61\%$，期望成本增加约 21.5%；反思阈值 $(24{,}000+800)/(480{,}000+800)\approx0.05158$；表内 $s'=0.05/0.06/0.08/0.10$ 的 $495{,}200/412{,}533/309{,}200/247{,}200$ 与 $-14.1\%/-35.6\%/-48.5\%$，以及 $s'=0.045$ 的 $550{,}311$ 均正确。亮点：$p^T$、验证器有效成功率、带上限几何期望、反思盈亏平衡四组推导都完整；四类反馈的可靠性差异与“终止条件设计对照表”把 harness 职责讲透；7 条误区均有“假设被破坏时”的现象。与 `harness.loop`、`reflection`、`core.rl.agentic` 的边界清晰。

### agt.found.llm.architecture-spectrum 从 prompt chain 到自治循环的架构谱系

- [minor] `src/content/handbook/agents/found/llm/architecture-spectrum.md:101` — 与 `taxonomy.md:101` 相同的边界问题：“若 $P_A\le P_W$，自治循环既更贵又不更可靠”忽略了 $\mathbb{E}[T]\le N$ 的情形。建议改为“若 $P_A\le P_W$ 且 $\mathbb{E}[T]\ge N$，自治循环不更可靠也不更便宜；若 $\mathbb{E}[T]\le N$，则直接比较成功率（并计入可靠性）”。
- [minor] `src/content/handbook/agents/found/llm/architecture-spectrum.md:79` — “Anthropic 文章列举了这些 workflow 模式，并强调分支应可枚举、有兜底路径”把本单元自己的设计建议（低置信度兜底、每分支预算）归给了文章。核对该文原文，其强调的是“distinct categories”“classification can be handled accurately”，未提“fallback/兜底路径”。建议改为“文章强调分支应可清晰分类、分类准确；本单元进一步建议为低置信度输入设置兜底路径与人工接管”。
- [nit] `src/content/handbook/agents/found/llm/architecture-spectrum.md:233-235` — Anthropic 文章标注为 2024，但 2026-12-25 抓取的页面已更新（含 Claude Haiku 4.5 等 2025 年模型示例）；建议标注“2024 发布、页面后续更新，抓取日期 2026-12-25”，或按 sources.json 的 verified 日期注明版本。
- 其余未发现需修复问题。复算：$R^*=7/0.25=28$；$R=20/30/50$ 时 $U_W=9/16/30$、$U_A=7/16.5/35.5$；窗口 $T_w=\lfloor108{,}000/2{,}500\rfloor=43$，边界 $127{,}500$ vs 第 44 步 $130{,}000$；100 步需 3 个窗口、2 次交接，总输入 $100\times2{,}500+4{,}000+2\times6{,}000=266{,}000$；轮询 $24\times60/5=288$ 次、$288\times500=144{,}000$ token，事件唤醒 $1{,}000$，差 $143{,}000$，全部正确。亮点：收益—成本阈值推导、窗口交接与轮询成本账本、四形态对照与 Anthropic workflow 模式表都具体；对厂商文档“非同行评议、非普适规律”的限定到位。

### agt.found.llm.react-paradigm 推理-行动交错范式

- [nit] `src/content/handbook/agents/found/llm/react-paradigm.md:129-130, 141` — 伪代码注释说“解析失败：追加格式错误提示并重试一次”，但未写出重试计数/循环；第 16 行验证失败时“把 $v$ 作为新观测”也未显式 `h ← append(...)`。建议补上解析重试分支与验证观测回写，保证伪代码与文字一致。
- 其余未发现需修复问题。复算：先验 $p=0.6$、$\alpha=0.8$、$\beta=0.9$ 时联合概率 $0.48/0.04/0.12/0.36$，$P(z=A)=0.52$、$P(z=B)=0.48$，按信号决策正确率 $0.84$、提升 $0.24$，净收益 $0.14$（$c=0.1$）与 $-0.06$（$c=0.3$），临界成本 $0.24$；$0.97^5=0.8587$、$0.97^{10}=0.7374$、$0.97^{20}=0.5438$；$p_{\text{eff}}=0.988$，$0.988^5=0.9414$、$0.988^{10}=0.8863$、$0.988^{20}=0.7855$；$r=0.2$ 时 $0.976^{20}\approx0.615$；成本 $2{,}500\to3{,}300$（+32%），成功率提高约 14.9 个百分点；token 账本 $240+70+540+40=890$、单次提示 $600+3\times180=1{,}140$，全部正确。亮点：价值信息推导把“行动提供证据”量化得很清楚；ReAct 论文的 34%/10% 数字与 arXiv 摘要完全一致且加了条件限定；对 Search-R1（COLM 2025，已核 OpenReview）、ReTool、Agentic Reasoning 的证据类型区分正确。

### agt.found.llm.cognitive-arch CoALA：语言 Agent 的认知架构视角

- [minor] `src/content/handbook/agents/found/llm/cognitive-arch.md:15, 244` — keypoint 4“该框架为记忆增强、工具学习与**元认知**研究提供概念基础”中，“元认知”只在开篇一句与覆盖检查出现；正文把“反思”作为决策过程之一讲清楚了（第 87–94 行），但没有显式把它与元认知（监控、评估、调整）连接，也没有把程序性记忆与工具学习的关系点透。建议在“行动空间与决策过程”小节补一两句：反思对应元认知监控/评估，程序性记忆与技能库对应工具学习与技能迁移；并同步覆盖检查表述。
- [nit] `src/content/handbook/agents/found/llm/cognitive-arch.md:146` — 伪代码第 18 行 `S ← S + (a_t, o_t)` 对内部行动（Retrieval/Reasoning/Learning）也引用 `o_t`，但这些分支未定义 `o_t`；建议为内部行动定义返回（检索文本、推理结果、写入确认）或只在外部行动分支追加观测。
- 其余未发现需修复问题。复算：工作记忆 $\lfloor(6{,}000-800-1{,}000)/500\rfloor=8$，8 步占用 $5{,}800$、第 9 步 $6{,}300$；合并 $L_e=480,L_s=60,C_w=540$，$f^*=540/420\approx1.29$，复用 2 次净省 $300$、1 次 $-120$；$\varepsilon=0.1,C_{\text{err}}=1{,}500$ 时每次错误成本 $150$、净省 $270$、$f^*=2.0$（2 次打平、3 次为正）；$\varepsilon=0.2$ 时净省 $120$、$f^*=4.5$（需 5 次）；条件 $\varepsilon<420/1{,}500=0.28$；技能算例净省 $600-150=450$、$f^*=2{,}000/450\approx4.44$（需 5 次）、10 次净省 $2{,}500$、2 次 $-1{,}100$，全部正确。亮点：四类记忆、内部/外部行动、规划—执行—反思的组合映射清晰；记忆合并盈亏平衡把压缩率与抽取错误成本放在同一式子里，是很好的设计判据。

### 跨单元共性问题

- [major] **来源证据类型/venue 元数据过时（正文与 `sources.json` 一致，但两者均需更新）** — 经 arXiv 页面/API、OpenReview、Crossref 核对：
  - `agents-matter-2024`：正文多处标“预印本，2024/arXiv 2024”（如 `concepts.md:63`、`rational-agent.md:203,228`、`history.md:104,196`、`taxonomy.md:238,263`、`architecture-spectrum.md:235,259`、`llm.md:99`）；OpenReview（forum `Zy4uFzMviZ`）显示 **Accepted by TMLR**（pdate 2025-06-13）。建议改标“同行评议（TMLR 2025；arXiv 2024）”。
  - `metr-horizon-2025`：正文标“预印本，2025/arXiv 2025”（`concepts.md:63`、`rational-agent.md:205,229`、`history.md:104,196`）；OpenReview（forum `CGNJL6CeV0`）显示 **NeurIPS 2025 poster**，Crossref DOI `10.52202/085713-3086`（Advances in NeurIPS 38, 2025）。建议改标“会议（NeurIPS 2025；arXiv 2025）”。
  - `re-tool-2025`：正文标“预印本，2025”（`react-paradigm.md:112,213,240`）；OpenReview（forum `tRk1nofSmz`）显示 **ICLR 2026 Poster**（pdate 2026-01-26）。建议改标“会议（ICLR 2026；arXiv 2025）”。
  - `agentic-rl-survey-2025`：正文标“综述/预印本，2025”（`concepts.md:63`、`taxonomy.md:138,238`、`learning-agent.md:140,230`、`history.md:102,196`、`llm.md:79,99`、`four-modules.md:217,241`、`perceive-think-act.md:127` 等）；OpenReview（forum `RY19y2RI1O`）显示 **Accepted by TMLR**（pdate 2026-01-14）。建议改标“同行评议综述（TMLR 2026；arXiv 2025）”或至少注明“已录 TMLR”。
  - `deepseek-r1-2025`：正文标“技术报告/预印本，2025”（`concepts.md:63`、`learning-agent.md:140,230,255`、`history.md:102,196`）；arXiv 2501.12948 页面 Journal reference 为 **Nature 645, 633–638 (2025)**。建议补“期刊版 Nature 2025”。
  其中 `rational-agent.md:205` 的总结句“上述证据均为预印本或综述”在上述修正后不再成立，需同步改写。修复前请主代理按 sources.json 的 `verified` 流程复核并更新来源记录（本报告不修改数据文件）。
- [minor] **站内链接显示文本与当前目标标题不一致**（链接目标均可解析，但读者看到的名称与目标页标题不同）：`llm.md:81,87` 与 `four-modules.md:217,249`、`perceive-think-act.md:127,240,271`、`react-paradigm.md:247` 的“[强化学习与大模型强化学习](topic:core.rl.agentic)”实际标题为“Agentic RL 与环境”；`llm.md:93`、`architecture-spectrum.md:265` 的“[权限与沙箱](topic:agt.harness.permissions)”实际标题为“权限、审批与安全边界”；`llm.md:85,93`、`four-modules.md:27,103` 的“[上下文提示](topic:app.prompt.context)”实际为“上下文工程”；`llm.md:85`、`four-modules.md:27` 的“[监督微调](topic:core.posttrain.sft)”实际为“监督微调与指令数据”；`rational-agent.md:90`、`taxonomy.md:240`、`four-modules.md:249`、`perceive-think-act.md:271` 的“[Agent Loop 与状态机](unit:agt.harness.loop.cycle)”目标单元标题为“observe-think-act 循环”；`architecture-spectrum.md:265`、`perceive-think-act.md:271` 的“[恢复机制](topic:agt.harness.recovery)”实际为“持久化、幂等与故障恢复”。建议统一改为当前标题，或确认是刻意使用的短标签。

## 3. 主题页发现

### agt.found.concepts 主题页（`src/content/handbook/agents/found/concepts.md`）

未发现需修复问题。长度 4,990 非空白字符 / 1,935 汉字，在 3,000–6,000（content-brief）与 3,000–5,000（authoring-guide）目标内。包含模块问题与学习目标、五单元分工表与边界、内联 SVG（`viewBox="0 0 760 48"`，5 个盒子与正文单元顺序一致，`role="img"`、`aria-labelledby` 的 title/desc id 均存在且匹配，XML 合法，figcaption 为纯文本）、演进主线位置（`story:agt.found` 的问题背景/理论基础阶段与实际 stages 一致）、先修/关联/岗位路线、路线 A/B、四类可观察成果、前沿（引 `agents-matter-2024`、`agentic-rl-survey-2025`、`deepseek-r1-2025`、`plan-commitment-2026`、`planning-survey-2024`、`longmemeval-2024`、`locomo-2024`，均标注证据类型）、阅读顺序与检查方式。链接全部 5 个 `unit:`，另有 14 个其他 topic/branch/path/story 链接，9 个 source 链接；不是单元摘要拼接，承担了综合、边界与导航。唯一可留意的是第 63 行在“规划与记忆评测”处引入 LongMemEval/LoCoMo，略超出本主题核心但服务于“记忆评测成为独立对象”的前沿论证，可保留。

### agt.found.llm 主题页（`src/content/handbook/agents/found/llm.md`）

- [minor] `src/content/handbook/agents/found/llm.md:1-111` — 全文 9,158 非空白字符 / 3,373 汉字，明显超过主题页目标 3,000–6,000（content-brief）与 3,000–5,000（authoring-guide）；硬下限（2,500/800）满足，但“研究前沿”与“学习路线”部分与单元正文/前沿重复较多（如规划综述、记忆综述、MemOS、agentic reasoning、Anthropic 两文的描述在单元中均有展开）。建议压缩为“综合 + 导航 + 边界”，把重复的论文摘要级描述留给单元，控制在 5,000 字符左右。
- [minor] `src/content/handbook/agents/found/llm.md:81,85,87,93` — 链接显示文本与目标标题不一致（详见“跨单元共性问题”），尤其“强化学习与大模型强化学习”指向“Agentic RL 与环境”、“权限与沙箱”指向“权限、审批与安全边界”。
- [minor] `src/content/handbook/agents/found/llm.md:99` — “AI Agents That Matter（预印本，2024）”等证据标签随共性来源元数据更新。
- 其余合格：内联 SVG（`viewBox="0 0 760 250"`，上排四单元、下排 CoALA 坐标系与正文一致，`role="img"`、`aria-labelledby` id 匹配，XML 合法，figcaption 纯文本）；链接全部 5 个 `unit:`，另有 20 个其他 topic/branch/path/story 链接、16 个 source 链接（11 个不同来源）；包含模块问题/目标、五单元分工表与边界、主线位置（技术突破/当前主流与 `story.agt.found` stages 一致）、先修/关联/岗位、路线 A/B/C、四类成果、前沿与开放问题、阅读顺序与检查方式；不是单元摘要拼接。SVG 中“5 CoALA 认知架构（比较坐标系）”与正文“单元 5 回头为前四者提供比较语言”一致。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| `agt.found.concepts.rational-agent` | 无（5 条全部实质覆盖） | 无 | 无；`harness.loop.cycle` 显示文本与目标标题不一致（minor，见共性） |
| `agt.found.concepts.taxonomy` | 无（5 条全部覆盖） | 无 | LLM 连续谱与 `agt.found.llm.architecture-spectrum` 概念重叠，单元内缺显式互链（minor）；伪代码安全分支逻辑错误（major） |
| `agt.found.concepts.bdi` | 无（5 条全部覆盖） | 无 | 缺 BDI 原始/权威来源（minor）；与 `planning.replan`、`decision.mdp-pomdp`、`limits.loops-drift` 边界清晰 |
| `agt.found.concepts.learning-agent` | keypoint 4 的“可解释性更弱”未实质覆盖（major）；泛化/安全有覆盖 | 无 | 与 `core.rl.agentic`（算法/rollout）、`search.mcts`、`decision.mdp-pomdp` 边界清晰 |
| `agt.found.concepts.history` | 无（5 条全部覆盖） | 无 | POMDP 复杂度口径与 `taxonomy.md:99` 不一致（minor）；Context Rot 表述与报告不符（minor） |
| `agt.found.llm.four-modules` | 无（5 条全部覆盖） | 无 | 与 `memory`、`planning`、`harness.tools` 边界清晰 |
| `agt.found.llm.perceive-think-act` | 无（5 条全部覆盖） | 无 | 与 `harness.loop`、`reflection`、`core.rl.agentic` 边界清晰；伪代码 `last_obs` 未定义（nit） |
| `agt.found.llm.architecture-spectrum` | 无（4 条全部覆盖） | 无 | 与 `taxonomy` 的 LLM 谱系重叠（跨主题，见共性）；Anthropic 文章归属过强（minor） |
| `agt.found.llm.react-paradigm` | 无（5 条全部覆盖） | 无 | 与 `reasoning.cot`、`reasoning.act-interleave`、`harness.tools` 边界清晰 |
| `agt.found.llm.cognitive-arch` | keypoint 4 的“元认知”仅提及、未与反思显式连接（minor）；其余覆盖 | 无 | 与 `memory`、`reflection` 边界清晰 |

九类认知要素逐单元核对：10 个单元均具备“问题动机/学习目标、先修与直觉、定义/假设/符号、推导/机制、手算示例、对比/权衡、误区/反例/失效条件（5–8 条，均说明假设被破坏时的现象）、前沿/开放问题、自测/面试追问（4–5 题，均有答案要点并声明非企业真题）、参考资料、覆盖检查与边界”；无占位语、无空泛模板堆砌。`concepts` 5 个单元与 `llm` 5 个单元均至少引用 1 条 2024+ 来源并在前沿中实质讨论。

## 5. 门禁输出

- `node scripts/check-agents-topic.mjs agt.found.concepts` → `count: 0`，`problems: []`。文件：`bdi` 10,996 字符/5,780 汉字/124 公式/40 表格行/1 代码块/10 source/13 internal；`history` 10,992/5,607/47/24/1/27/20；`learning-agent` 11,000/4,833/121/32/1/10/20；`rational-agent` 10,985/5,953/118/36/1/7/19；`taxonomy` 10,997/5,947/89/30/1/8/18；主题页 4,990/1,935/0/7/0/9/27。
- `node scripts/check-agents-topic.mjs agt.found.llm` → `count: 0`，`problems: []`。文件：`architecture-spectrum` 13,019 字符/7,271 汉字/112 公式/33 表格行/2 代码块/10 source/14 internal；`cognitive-arch` 13,731/7,605/81/29/1/9/20；`four-modules` 14,783/7,464/138/33/1/10/19；`perceive-think-act` 13,737/7,164/141/37/1/9/19；`react-paradigm` 13,961/6,962/119/33/1/11/17；主题页 9,158/3,373/1/7/0/16/37。
- 门禁未覆盖、由人工补充的检查：来源元数据与证据类型（发现 5 条过时，见上）、keypoint 语义覆盖（发现 `learning-agent` 可解释性缺口）、伪代码逻辑（发现 `taxonomy` 安全分支覆盖、`learning-agent` 截断后仍 step 等）、跨单元 28 字符 shingle 重复（按 `agents-audit.mjs` 逻辑复算，≥8 个共享 shingle 的单元对为 0；80 字完全相同段落为 0）、内链显示文本与目标标题（发现 6 类不一致）、SVG XML 合法性与 `aria-labelledby`（两主题页均通过）、frontmatter 与 agents.json 的 uid/kind/title/order 比对（12 文件全部一致）。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/agents/found/concepts/history.md:132-144` — 搜索树算例用 $4^{12}=16{,}777{,}216$（16.78 s、$1.5^{12}=129.75$、0.130 ms、$129{,}308$ 倍）与第 66–69 行自述求和公式 $N_{\text{nodes}}\le\sum_{k=0}^{d}b^k=(b^{d+1}-1)/(b-1)$ 矛盾；按求和应为 $22{,}369{,}621$ 节点（22.37 s）、$b_{\text{eff}}=1.5$ 时 $387.24$ 节点（0.387 ms）、加速比 $57{,}767\approx5.78\times10^4$；或改称 $b^d$ 为“深度 $d$ 叶节点/路径数”并删去“节点数上界”。
2. [major] `src/content/handbook/agents/found/concepts/taxonomy.md:148-154` — 伪代码第 9 行无条件用计划步骤覆盖第 5 行安全反射动作；改为按模式分支（安全/降级分支不再进入计划取值），并显式处理空计划与终止。
3. [major] `src/content/handbook/agents/found/concepts/learning-agent.md:5,23,259`（及正文第 15、92、129、226 行）— keypoint 4 的“可解释性更弱”只在声明中出现，正文未实质展开；补一段/表行说明学习型策略、值函数、奖励模型的不可解释性与信用分配审计困难、与 BDI/PEAS 的对照及缓解手段（轨迹日志、探针、外部验证器、约束动作集）。
4. [major] 来源元数据（`src/data/knowledge/sources.json` 与下列正文标签）— 经 OpenReview/Crossref/arXiv 核对：`agents-matter-2024` 为 TMLR 2025（forum `Zy4uFzMviZ`）；`metr-horizon-2025` 为 NeurIPS 2025（forum `CGNJL6CeV0`，Crossref DOI `10.52202/085713-3086`）；`re-tool-2025` 为 ICLR 2026 Poster（forum `tRk1nofSmz`）；`agentic-rl-survey-2025` 为 TMLR 2026（forum `RY19y2RI1O`）；`deepseek-r1-2025` 有 Nature 645:633–638 (2025) 期刊版（arXiv 2501.12948 journal reference）。需先更新 sources.json，再同步 `concepts.md:63`、`rational-agent.md:203,205,228-230`、`history.md:102,104,196`、`taxonomy.md:238,263`、`architecture-spectrum.md:235,259`、`llm.md:99`、`learning-agent.md:140,230,255`、`four-modules.md:217,241`、`perceive-think-act.md:127`、`react-paradigm.md:112,213,240` 等处的证据标签；`rational-agent.md:205` 的“上述证据均为预印本或综述”需改写。
5. [minor] `taxonomy.md:101` 与 `architecture-spectrum.md:101` — “$P_A\le P_W$ 时自治循环既更贵又不更可靠”只在 $\mathbb{E}[T]\ge N$ 成立；拆成“$P_A\le P_W$ 且 $\mathbb{E}[T]\ge N$”与“$\mathbb{E}[T]\le N$”两种情形。
6. [minor] `taxonomy.md:129-138` — 补一句与 `unit:agt.found.llm.architecture-spectrum` 的边界/互链，避免“LLM 连续谱”在两单元间边界模糊。
7. [minor] `bdi.md:35-49,259-262` — 补核验过的 BDI 原始/权威来源（或说明经典定义来源与 AIMA 覆盖范围）。
8. [minor] `learning-agent.md:188-189` — 总步数按取整回合数相乘；改为约 1,694 / 约 1,292（或注明按取整回合数 ×5）。
9. [minor] `learning-agent.md:52-54` — 目标函数回报下标与轨迹定义 $r_1\dots r_T$ 对齐（$\sum_{t=1}^{T}\gamma^{t-1}r_t$ 或定义 $r_0$）。
10. [minor] `history.md:82-85,152-158` — 把 $O(\lvert\mathcal{S}\rvert^2\lvert\mathcal{A}\rvert\lvert\mathcal{O}\rvert)$ 说明为“对所有 $(a,o)$ 的完整信念备份”，单次 $(a,o)$ 更新为 $O(\lvert\mathcal{S}\rvert^2)$，与 `taxonomy.md:99` 对齐。
11. [minor] `history.md:104` — “Context Rot……非单调退化”改为“随输入变长性能下降，且在不同任务/模型上不均（non-uniform）”。
12. [minor] `history.md:123` — 带缓存伪代码的“$O(1)$ 额外空间”改为 $O(\text{缓存条目数})$ 或声明缓存上限；补缓存失效策略。
13. [minor] `architecture-spectrum.md:79` — 把“分支应可枚举、有兜底路径”标明为本单元建议，不归于 Anthropic 文章（原文强调 distinct categories 与准确分类）。
14. [minor] `cognitive-arch.md:15,244` — 补反思与元认知、程序性记忆与工具学习的显式连接。
15. [minor] 内链显示文本（见“跨单元共性问题”列表）— 统一为当前目标标题（`core.rl.agentic`、`agt.harness.permissions`、`app.prompt.context`、`core.posttrain.sft`、`agt.harness.loop.cycle`、`agt.harness.recovery`）。
16. [minor] `llm.md:1-111` — 主题页 9,158 字符超出目标 3,000–6,000/3,000–5,000；压缩与单元重复的前沿/路线描述。
17. [nit] `bdi.md:79-84`（检查点与触发重复计数）、`learning-agent.md:230`（“证明”）、`learning-agent.md:153-154`（截断后仍 step）、`history.md:17,39,70,167-168`（STRIPS/专家系统/Brooks 未引 AIMA）、`four-modules.md:124,138`（检索复杂度需注明精确/ANN 差异）、`perceive-think-act.md:135,140,153`（`last_obs` 未定义）、`react-paradigm.md:129-130,141`（解析重试/验证回写未写入伪代码）、`cognitive-arch.md:146`（内部行动 `o_t`）、`architecture-spectrum.md:233-235`（Anthropic 文章更新日期/版本标注）。

## 7. 亮点与总体判断

**可保留的优质解释与算例**：`rational-agent` 的几何重试尾和推导与四口径期望净性能账本（含成本—延迟—兜底分解）；`taxonomy` 的反射/规划阈值推导与混合路由账本；`bdi` 的两版（含兜底）阈值模型及 $p_r^*=0.6538$ 手算；`learning-agent` 的 Q-learning 更新、REINFORCE 对数导数推导与稀疏奖励 $K/p^T$ 账本；`history` 的问题—瓶颈—回应史观与 POMDP 信念维度/更新量算例（数值正确，仅 4^12 算例需按求和修正）；`four-modules` 的 $T_{\max}$ 推导、累计输入平方增长与工具 schema 挤占账本；`perceive-think-act` 的 $p^T$、$p_{\text{eff}}$、带上限几何期望、反思盈亏平衡四连推导及 5 题自测；`architecture-spectrum` 的收益—成本阈值、窗口交接（43 步/3 窗口/266,000 token）与轮询/事件成本（144,000 vs 1,000 token）；`react-paradigm` 的价值信息推导（$0.84$、$\Delta0.24$、临界成本 0.24）与错误传播/验证器账本；`cognitive-arch` 的四类记忆/行动/决策坐标系与记忆合并盈亏平衡（$f^*=1.29/2.0/4.5$）。这些算例全部经 Python 复算，除上列已指出的取整/求和问题外均一致。

**总体判断**：两个主题的正文深度、结构完整性与可学习性均达到验收水平，手算示例与伪代码整体扎实，前沿引用与证据类型总体克制（对预印本、厂商博客、综述均有条件化限定）。建议**修订后验收通过**：`agt.found.concepts` 必须先修 1 个 blocker（`history` 4^12/求和）与 2 个 major（`taxonomy` 伪代码安全分支、`learning-agent` 可解释性要点）；`agt.found.llm` 的 5 个单元无阻断/重大问题，按第 6 节 minor/nit 清单修订即可；两主题共有的来源元数据过时问题需在 `sources.json` 层面统一处理。

**残余风险**：(1) 5 条来源的 venue 变更（TMLR/NeurIPS 2025/ICLR 2026/Nature 2025）需主代理复核后统一更新，避免各单元标签继续漂移；(2) 若干内链显示文本沿用旧标题，虽可解析但会误导读者；(3) `agt.found.llm` 五个单元长度 13,019–14,783 字符，超出 7,000–11,000 目标，内容扎实但后续若继续增补需注意信息密度与重复；(4) 主题页 `llm.md` 偏长；(5) `history` 与 `bdi` 的经典原始文献（STRIPS/BDI/PDDL）仍缺库内权威来源，当前以教材/预印本替代并显式说明，建议后续补核。

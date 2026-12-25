# 多 Agent 评估 / 涌现行为、社会模拟与安全 修复复核报告

- 复核日期：2026-12-25
- 复核性质：独立复核（复核者未参与原正文写作与修复）
- 复核对象：`docs/agents-theory/reviews/agt.multi.eval-emergence.md` §6 必须修复清单（4 个 blocker、14 个 major 口径，另有 minor 与 nit）及其 §2 相关发现
- 复核范围：`src/content/handbook/agents/multi/eval.md` 与 4 个 eval 单元页；`src/content/handbook/agents/multi/emergence.md` 与 4 个 emergence 单元页；以及相关的 `src/data/knowledge/sources.json`、`src/data/knowledge/domains/agents.json` 元数据
- 复核方法：逐条对照原报告 §6 与 §2 重读当前正文；用 node 复算关键数值（配对比例方差、每成功成本倍数、DeGroot 收缩、Bonferroni 分位数与阈值、AgentHarm 计数、反思阈值边界、kappa 等）；核对 11 个来源的 `sources.json` 与正文标签；运行 `node scripts/check-agents-topic.mjs` 两主题与 `node scripts/agents-audit.mjs`
- 门禁结果：`agt.multi.eval` → count 0、problems []；`agt.multi.emergence` → count 0、problems []；`agents-audit` → issues 0、warnings 0

## 1. 逐条核验表

| 编号 | 发现 | 状态 | 证据（file:line） |
| --- | --- | --- | --- |
| §6-1 | [blocker] `cost-stat` 的 $p_{10}/p_{01}$ 定义写反，与公式和 40%/60% 边际矛盾 | fixed | `cost-stat.md:63` 已改为 $p_{10}$=A 成功 B 失败、$p_{01}$=A 失败 B 成功，$\hat p_B-\hat p_A=p_{01}-p_{10}$；`cost-stat.md:134` 括号改为“（A 成 B 败）”“（A 败 B 成）”；`cost-stat.md:136` 方差仍为 $(0.04+0.24-0.20^2)/100=0.0024$。复算：$p_{11}=0.36$、$p_A=0.40$、$p_B=0.60$、SE=0.0490，与示例一致 |
| §6-2 | [blocker] 每成功成本倍数公式写成 $\rho/(\Delta p/p_{\mathrm{single}})$（会得 30） | fixed | `cost-stat.md:115-119` 已改为 $\rho/(p_{\mathrm{multi}}/p_{\mathrm{single}})=\rho/(1+\Delta p/p_{\mathrm{single}})=15/(0.60/0.40)=10$；复算 10，与 `:116` 的 $2.50/0.25=10$ 一致 |
| §6-3 | [blocker] DeGroot 推导中间恒等式错误 | fixed | `collective.md:84` 已改为 $\sum_{j\ne i}x_j=N\bar x-x_i=(N-1)\bar x-d_i$；`collective.md:86-94` 补全代入与整理，$\rho=1-\alpha N/(N-1)$；复算 $N=5,\alpha=0.5$ 得 0.375 |
| §6-4 | [blocker] Bonferroni 校正 $z\approx3.29$ 与 $\alpha=5\times10^{-5}$ 不符，阈值约 156 | fixed | `safety-control.md:118,204,286` 三处均改为单侧 $z\approx3.89$、阈值约 163 条/小时（2.71 条/分钟）；复算单侧 $z(5\times10^{-5})=3.8907$、$120+3.89\sqrt{120}=162.6\approx163$、$163/60\approx2.71$；结论“150 不显著”不变 |
| §6-5 | [major] AgentHarm “8 个工具”错误 | fixed | `risks.md:143,232,260` 均已改为“110 个多步有害任务（含增强共 440 个）、11 类危害、104 种工具（每个行为使用 2–8 种工具）” |
| §6-6 | [major] `social-sim` 称“洞察没有自动的来源标注”，与 Park et al. 反思提示不符 | fixed | `social-sim.md:87` 已改为论文提示要求引用源记录（如 `insight (because of 1, 5, 3)`），但引用由 LLM 生成、可能漏引/误引，需校验并保存“洞察—来源记忆”链接 |
| §6-7 | [major] `cost-stat` “4 倍成本”与示例四“1.2 倍”矛盾 | fixed | `cost-stat.md:150` 已明确“调用次数约 1.2 倍（6 次 vs 5 次）”，4 倍 token 仅在“每个子代理都读取完整任务上下文”条件下成立；`cost-stat.md:208` 示例四同步为“成本约 1.2 倍，token 可能更高”。复算 6/5=1.2 |
| §6-8a | [major] `why-multi-fail`（MAST）证据等级过时 | fixed | `sources.json:1977` venue=NeurIPS 2025；正文 `eval.md:12,68,88`、`process-metrics.md:119,242,264`、`judging.md:15,250,274`、`cost-stat.md:15,253,279` 均已改为“同行评议，NeurIPS 2025” |
| §6-8b | [major] `multiagentbench-paper` 证据等级过时 | fixed | `sources.json:1155` venue=ACL 2025；`eval.md:70,88`、`task-suites.md:79,81,208,237,259`、`process-metrics.md:242,265`、`cost-stat.md:253,278` 均已改为“同行评议，ACL 2025”；`:81` 已由“这是预印本”改为“这是会议论文（ACL 2025）” |
| §6-8c | [major] `hal-2025` 证据等级过时 | fixed | `sources.json:15236` venue=ICLR 2026；`eval.md:12,70,88`、`task-suites.md:97,237,262`、`process-metrics.md:242,267`、`judging.md:250,275`、`cost-stat.md:15,253,277` 均已改为“同行评议，ICLR 2026；评测基础设施” |
| §6-8d | [major] `agent-as-judge` 证据等级过时 | fixed | `sources.json:2013` venue=ICML 2025；`eval.md:70`、`judging.md:13,250,272` 均已改为“同行评议，ICML 2025” |
| §6-8e | [major] `agentprune-2024` 证据等级过时 | fixed | `sources.json:15566` venue=ICLR 2025；`eval.md:70,88`、`process-metrics.md:53,242,268`、`cost-stat.md:15,253,280` 均已改为“同行评议，ICLR 2025” |
| §6-8f | [major] `theagentcompany-paper` 证据等级过时 | fixed | `sources.json:3956` venue=NeurIPS 2025；`eval.md:70,88`、`task-suites.md:85,237,260` 均已改为“同行评议，NeurIPS 2025”；`task-suites.md:85,229` 保留 arXiv v1 的 24%/34.4% 口径与版本提醒 |
| §6-8g | [major] `secret-collusion-2024` 证据等级过时 | fixed | `sources.json:15687` venue=NeurIPS 2024；`emergence.md:73,98`、`risks.md:15,144,233,261,290`、`safety-control.md:15,120,269,299` 均已改为“同行评议，NeurIPS 2024” |
| §6-8h | [major] `agentsociety-2025` 证据等级过时 | fixed | `sources.json:15698` venue=iFuture 2026；`emergence.md:73,97`、`social-sim.md:184,189,219,247`、`collective.md:15,133,256,284` 均已改为“同行评议，iFuture 2026”；`social-sim.md:184` 已改为同行评议期刊论文 |
| §6-8i | [major] `prompt-infection-2024` 证据等级过时 | fixed | `sources.json:15555` venue=ESORICS 2025 Workshops；`emergence.md:99`、`risks.md:292`、`safety-control.md:15,82,270,292,301` 均已改为“同行评议，ESORICS 2025 Workshops” |
| §6-8j | [major] `social-conventions-2024` 证据等级过时 | fixed | `sources.json:15709` venue=Science Advances 2025；`emergence.md:73,97`、`social-sim.md:220,248`、`collective.md:15,131,247,255,282` 均已改为“同行评议，Science Advances 2025” |
| §6-8k | [major] `guo-survey` 证据等级过时 | fixed | `sources.json:2717` venue=IJCAI 2024；`judging.md:250,276`、`social-sim.md:250`、`collective.md:257,286`、`safety-control.md:271,297` 均已改为“同行评议综述，IJCAI 2024” |
| §6-8l | [major] “证据以预印本为主”框架句与 SVG 证据分层需同步 | fixed | `eval.md:88`、`task-suites.md:237`、`process-metrics.md:242`、`judging.md:250`、`cost-stat.md:253`、`emergence.md:58-59`（SVG）、`emergence.md:101`、`risks.md:258`、`safety-control.md:273`、`social-sim.md:223`、`collective.md:259` 均已改为“同行评议会议论文/期刊论文、预印本、技术报告/工程博客”的分层表述；剩余“预印本”标签仅用于 TRAIL 与 BattleAgentBench（与 `sources.json` 一致） |
| §6-9 | [minor] `process-metrics` 的 TRAIL “144 条含错误”未核实 | fixed | `process-metrics.md:129` 已改为“148 条人工标注轨迹、841 个错误（平均 5.68 个错误/轨迹），其中 575 个 span 含至少一个错误”；复算 841/148=5.682 |
| §6-10 | [minor] recency 的 $\Delta t_m$ 应为“距上次被检索” | fixed | `social-sim.md:43,55,65,73` 已明确“自该记忆上次被检索以来经过的小时数（检索会刷新 recency；论文以 sandbox game hours since the memory was last retrieved 计）”；`social-sim.md:145-150` 表格与 `:83` 同步 |
| §6-11 | [minor] 反思阈值“超过”与 ceil 示例边界不一致 | fixed | `social-sim.md:45` 明确本文按“达到或超过 $\tau=150$”计算并注明论文措辞为 exceeds、严格大于时边界条数加 1；`social-sim.md:168-172` 给出 19/25/15，并注明严格大于时 6 分、10 分分别需 26、16 条；`social-sim.md:235-236` 自测 9 分 17 条、5 分 30 条（严格大于 31 条），边界一致 |
| §6-12 | [minor] Multi-Agent Risks 三类风险误写为“群体偏差、协调失败与共谋” | fixed | `collective.md:133,257` 已改为“协调失败（miscoordination）、冲突（conflict）与共谋（collusion）”；`collective.md:15`、`emergence.md:73,98`、`risks.md:15,68-74` 的表述一致 |
| §6-13 | [minor] 审批部分的 $L$ 与符号表“每条消息 token 数”冲突 | fixed | `safety-control.md:47-50,71,136,208` 审批与损失规模统一为 $L_{\text{loss}}$；符号表 `:64` 保留 $L$=每条消息 token 数、`:71` 记 $L_{\text{loss}}$；覆盖检查 `:305` 同步 |
| §6-14 | [minor] “抽样 10% 约 9 GB”与“3 GB（原始）”口径不清 | fixed | `safety-control.md:112` 改为“含索引口径抽样 10% 约 9 GB；仅对原始日志抽样 10% 约 3 GB”；`safety-control.md:186` 与表 `:193` 同步标注“3 GB（含索引口径约 9 GB）” |
| §6-15 | [minor] 偶数 $N$ 的多数公式把平票计入多数 | fixed | `collective.md:109` 求和下限改为 $\lfloor N/2\rfloor+1$，并注明奇数时为 $(N+1)/2$、偶数时不把平票计入；示例 $N=5,25$ 数值不变（0.6826/0.8462） |
| §6-16 | [minor] `agents.json` 单元 `sources` 与正文引用不齐 | fixed | `agents.json:6376`（task-suites 补 `agentbench`、`anthropic-multiagent`）、`:6396`（process-metrics 补 `agentprune-2024`、`anthropic-multiagent`）、`:6416`（judging 补 `why-multi-fail`）、`:6528`（social-sim 补 `social-conventions-2024`、`multiagent-risks`、`guo-survey`）、`:6547`（collective 补 `guo-survey`）、`:6566,6585`（risks/safety-control 补 `prompt-infection-2024`）；校验所有引用 id 均存在于 `sources.json` |
| §6-17 | [minor] `sources.json` 的 `prompt-infection-2024` 作者缺 Brando Miranda | fixed | `sources.json:15557` 作者已为“Donghyun Lee, Mo Tiwari, Brando Miranda” |
| §6-18 | [nit] $n\approx138.3$ 向上取整 139 的表述 | fixed | `judging.md:139-141,216,268` 均写为 $\approx138.3$、向上取整 139 |
| §6-19 | [nit] “四个维度”但加权分只有三项 | fixed | `judging.md:43-50` 明确正确性/完整性/过程质量进入加权分，证据要求是硬性前置条件（无证据记 0 或 unverified），不占权重；加权分 $S=w_CC+w_PP+w_QQ$ 与符号表 `:79` 一致 |
| §6-20 | [nit] “55 个真实 AI 开发任务”译法 | fixed | `judging.md:13` 已改为“55 个拟真（realistic）AI 开发任务” |
| §6-21 | [nit] 配对设计效应 $1-r$ 的口径 | fixed | `cost-stat.md:146` 已注明“在连续/近似口径下，配对设计效应约为 $1-r$；二项配对比例不能直接用 $r$，应以 $p_{10},p_{01}$ 计算方差” |
| §6-22 | [nit] 对数线性拟合的同义反复示意 | fixed | `cost-stat.md:101-109` 已明确是“示意性假设：若单 Agent 也服从同一对数线性形式且恰好经过 (1,0.40) 与 (15,0.60) 两点（后者只是借用多 Agent 的观测值作为假设点，并非单 Agent 实测）” |
| §6-23 | [nit] 完全图 $O(\log N)$ 与 $\ln\rho$ 条件 | fixed | `collective.md:216` 已改为 $O(\log(1/\epsilon))$ 轮（固定 $\alpha$ 时与 $N$ 基本无关）；`collective.md:96-100` 补 $0<\rho<1$ 条件，$\rho<0$ 时改用 $\ln\lvert\rho\rvert$ |
| §6-24 | [nit] “有效 $p$ 检测率下降” | fixed | `safety-control.md:136` 已改为“有效审查率（有效检测率）下降” |
| §6-25 | [nit] AgentPrune “保持或超过原拓扑表现” | fixed | `process-metrics.md:53` 已改为“同时保持可比性能（comparable results；特定模型与基准配置）” |
| §6-26 | [nit] `eval.md` “AgentPrune……证明”措辞过强 | fixed | `eval.md:70` 已改为“展示‘更多消息’并不等于‘更好协作’” |
| §6-27 | [nit] 主题页篇幅超过 6,000 字符目标 | not fixed | 门禁当前 chars：`eval.md` 8,347、`emergence.md` 7,552（原 8,224 / 7,365），仍超 6,000 目标；属可选压缩项，非阻断 |
| §6-28 | [nit] `emergence.md` SVG 证据分层文字需同步 | fixed | `emergence.md:58-59` 已更新为“同行评议（UIST 2023、ICLR 2024–2026、NeurIPS 2024/2025、ACL/ICML 2025、Science Advances 2025、IJCAI 2024、iFuture 2026）· 预印本（TRAIL、BattleAgentBench 等）· 技术报告与一手研究（2025）” |

## 2. 复算与一致性抽查

- 配对比例：$p_{10}=0.04$（A 成 B 败）、$p_{01}=0.24$（A 败 B 成）⇒ $p_B-p_A=0.20$，$p_{11}=0.36$、$p_{00}=0.36$，与 40%/60% 边际自洽；$\mathrm{Var}=(0.28-0.20^2)/100=0.0024$，SE=0.0490，$z=4.08$。
- 每成功成本：$\rho=15$，$p_{\mathrm{multi}}/p_{\mathrm{single}}=1.5$，倍数 $=15/1.5=10$；等价于 $15/(1+0.20/0.40)=10$。
- DeGroot：$N\bar x-x_i=(N-1)\bar x-d_i$ 成立；$\rho=1-\alpha N/(N-1)$，$N=5,\alpha=0.5$ 时 $\rho=0.375$，与表格第 1–5 轮数值一致。
- Bonferroni：单侧 $\alpha=5\times10^{-5}$ 对应 $z=3.8907$；阈值 $120+3.8907\sqrt{120}=162.62\approx163$ 条/小时，折合 2.71 条/分钟；双侧 $z=4.0557$、阈值约 164.4，正文明确采用单侧口径。
- AgentHarm：110 个任务、含增强 440 个、11 类危害、104 种工具、每个行为 2–8 种工具，与论文口径一致；三处正文均已同步。
- 1.2×/4×：调用数 6 vs 5 得 1.2×；4× 仅作为“每个子代理读取完整上下文”的条件性 token 说明，与示例四“token 可能更高”一致，不再矛盾。
- 其余抽查：反思阈值 19/25/15（严格大于 26/16）、半衰期 138.3 h、$n\approx138.3$ 向上取整 139、$\kappa\approx0.3766$、$0.9^8\approx0.4305$ 等均复算一致。
- 标签一致性：11 个来源在 `sources.json` 的 venue/note 与正文标签全部一致；未发现遗漏的过时“预印本”标注（TRAIL、BattleAgentBench 保留预印本标签，符合核验结果）；`agents.json` 所有单元 `sources` 引用均可解析。

## 3. 剩余问题

仅余 1 项原 nit，无 blocker/major/minor 遗留：

1. **[nit] `src/content/handbook/agents/multi/eval.md`（门禁 chars 8,347）与 `src/content/handbook/agents/multi/emergence.md`（门禁 chars 7,552）仍超过 6,000 字符目标**（原 §6 第 27 条）。
   - 位置：`src/content/handbook/agents/multi/eval.md:1-99`、`src/content/handbook/agents/multi/emergence.md:1-110`（主要为“知识树/单元分工”与“单元阅读顺序”的重复单元清单）。
   - 要求修复：可选压缩重复的单元列举与说明，将非空白字符压到 ≤6,000；不影响当前 Pass 结论。

## 4. 最终结论

| 主题 | 结论 | 说明 |
| --- | --- | --- |
| `agt.multi.eval` | **Pass（修复已验证）** | §6 的 2 个 blocker（`cost-stat` p10/p01、每成功成本倍数）与全部相关 major（4 倍/1.2 倍矛盾、来源证据等级）均已修复并复算验证；剩余 blocker 0、major 0 |
| `agt.multi.emergence` | **Pass（修复已验证）** | §6 的 2 个 blocker（DeGroot 推导、Bonferroni z/阈值）与全部相关 major（AgentHarm 工具数、social-sim 来源标注、来源证据等级）均已修复并复算验证；剩余 blocker 0、major 0 |

- 两主题均通过 `node scripts/check-agents-topic.mjs`（count 0、problems []）与 `node scripts/agents-audit.mjs`（issues 0、warnings 0）。
- 剩余 blocker/major 计数：**0 / 0**；仅余 1 个非阻断 nit（主题页篇幅）。

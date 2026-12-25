# 多 Agent 学习与经验迁移（agt.multi.learning）与自我进化与开放式学习（agt.multi.evolve）独立复核报告

- 复核日期：2026-12-25
- 复核范围：`agt.multi.learning` 与 `agt.multi.evolve` 两个主题页及全部 9 个单元页（learning 5 + evolve 4），共 11 个文件
- 复核方法：完整通读 + 自动门禁（`node scripts/check-agents-topic.mjs`）+ 数值复算（python3）+ 来源元数据核对（`sources.json`，并用 arXiv API 核对标题/年份/comment/journal_ref、用 OpenReview API 核对 venue 与作者）
- 统计：单元页 9 个；非空白字符约 146,231（单元页 129,840 + 主题页 16,391）；汉字约 70,336（单元页 63,975 + 主题页 6,361）

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| agt.multi.learning | 主题页 | Pass with fixes | MAPPO / Voyager / Agentic RL Survey 证据等级误标（major）；“多数 2025 年结果为预印本”在修正后不再准确（major 的一部分）；篇幅略超目标（nit） |
| agt.multi.learning | agt.multi.learning.shared-memory | Pass with fixes | $\pi$ 单调性表述错误（major）；W/R/f 符号复用与 W 口径不一致（major）；“长期坏比例”误用 $p_{10}$（major）；命中率口径（minor） |
| agt.multi.learning | agt.multi.learning.experience-replay | Pass with fixes | AgentGym-RL 证据等级误标（major，根因在 `sources.json`）；其余算例与推导全部复算正确 |
| agt.multi.learning | agt.multi.learning.marl | Pass with fixes | MAPPO / MAGRPO / Agentic RL Survey 证据等级误标（major）；伪代码未显式写 Agent 索引（minor）；参数共享措辞（nit） |
| agt.multi.learning | agt.multi.learning.transfer | Pass with fixes | Voyager / AgentGym-RL / Absolute Zero 证据等级误标（major）；金丝雀/回归示例逻辑小疵（minor） |
| agt.multi.learning | agt.multi.learning.agentic-rl | Pass with fixes | AgentGym-RL / MAGRPO / Agentic RL Survey / MAPPO 证据等级误标（major）；与 `marl` 近逐字重复（minor）；符号表过简（minor） |
| agt.multi.evolve | 主题页 | Pass with fixes | Voyager / ADAS / DGM / SEAL / Absolute Zero / Secret Collusion 等证据等级误标（major）；“证据多为预印本”不再准确；SVG 连线间隙（nit）；篇幅略超目标（nit） |
| agt.multi.evolve | agt.multi.evolve.self-training | Pass with fixes | Absolute Zero 证据等级误标（major）；其余算例与推导全部复算正确 |
| agt.multi.evolve | agt.multi.evolve.open-ended | Pass with fixes | “最多重试 2 次”与 2 次尝试算式不一致、且“成本约增 10%”方向错误（blocker）；Voyager / AgentGym-RL 证据等级误标（major） |
| agt.multi.evolve | agt.multi.evolve.self-modifying | Pass with fixes | 单侧/双侧置信度与 Bonferroni 临界值混用（blocker）；ADAS / DGM / SEAL 证据等级误标（major）；Gödel Agent 仅概念提及、未实质覆盖（major）；SEAL 内循环措辞（minor） |
| agt.multi.evolve | agt.multi.evolve.risks | Pass with fixes | Secret Collusion / DGM 证据等级误标（major）；其余算例与推导全部复算正确 |

## 2. 逐单元发现

### 2.0 跨单元/来源证据等级核对（B 维度，影响多个单元）

核验方法：对每个来源读取 `sources.json` 的 `year`/`venue`/`note`，并用 arXiv API 的 `comment`/`journal_ref` 与 OpenReview API 的 `venue` 字段（同时核对标题与作者）复核。结论：共有 10 条来源的证据等级需要修正，其中 2 条是“正文与 `sources.json` 不一致”，8 条是“`sources.json` 本身过时、正文沿用”。逐条如下：

| 来源 ID | `sources.json` 当前 | 核验后的 venue（依据） | 正文当前标注（代表行） |
| --- | --- | --- | --- |
| `voyager-paper` | 2023 / TMLR 2024 / 同行评议期刊论文 | TMLR 2024（OpenReview “Accepted by TMLR”） | 预印本，2023（`learning.md:73`、`evolve.md:58,76`、`shared-memory.md:17,257`、`transfer.md:13,112,198,202,225`、`open-ended.md:13,203,225`） |
| `agentic-rl-survey-2025` | 2025 / TMLR 2026 / 同行评议期刊综述 | TMLR 2026（OpenReview “Accepted by TMLR”；arXiv:2509.02547 comment “Published on TMLR”） | 预印本/综述，2025（`learning.md:75,101`、`marl.md:17,200,224`、`agentic-rl.md:15,200,225`） |
| `mappo-paper` | 2021 / arXiv / 预印本 | NeurIPS 2022 Datasets & Benchmarks（arXiv:2103.01955v4 comment；OpenReview “NeurIPS 2022”） | 预印本，2021（`learning.md:72`、`marl.md:15,96,196,219`、`agentic-rl.md:88`） |
| `adas-paper` | 2024 / arXiv / 预印本 | ICLR 2025 Poster（OpenReview “ICLR 2025 Poster”） | 预印本，2024（`evolve.md:58,76`、`self-modifying.md:53,188,221,243`） |
| `dgm-paper` | 2025 / arXiv / 预印本 | ICLR 2026 Poster（OpenReview “ICLR 2026 Poster”） | 预印本，2025（`evolve.md:58,76`、`self-modifying.md:15,53,221,244`、`risks.md:15,234,259`） |
| `seal-2025` | 2025 / arXiv preprint / 预印本 | NeurIPS 2025 poster（OpenReview “NeurIPS 2025 poster”） | 预印本，2025（`evolve.md:58,76`、`self-modifying.md:53,221,246`） |
| `absolute-zero-2025` | 2025 / arXiv 预印本 / 预印本 | NeurIPS 2025 spotlight（OpenReview “NeurIPS 2025 spotlight”） | 预印本，2025（`evolve.md:58,76`、`transfer.md:17,118,205,228`、`self-training.md:148,243,266`） |
| `secret-collusion-2024` | 2024 / arXiv preprint / 预印本 | NeurIPS 2024 poster（OpenReview “NeurIPS 2024 poster”） | 预印本，2024（`evolve.md:76`、`risks.md:15,234,258`；115 行仅讨论未标类型） |
| `agentgym-rl-2025` | 2025 / arXiv preprint / 预印本 | ICLR 2026 Oral（OpenReview “ICLR 2026 Oral”；作者与 arXiv:2509.08755 一致） | 预印本，2025（`learning.md:75,99`、`evolve.md:76`、`experience-replay.md:17,229,253`、`transfer.md:17,116,204,227`、`agentic-rl.md:15,80,195,220`、`open-ended.md:105,203,227`） |
| `marl-llm-collab-2025` | 2025 / arXiv preprint / 预印本 | AAAI 2026（OpenReview “AAAI 2026”；标题与作者 Shuo Liu 等与 arXiv:2508.04652v7 一致） | 预印本，2025（`learning.md:75,101`、`marl.md:17,120,198,222`、`agentic-rl.md:13,86,198,223`） |

补充说明：

- 上述结论来自 OpenReview 的 venue 字段与 arXiv 元数据；对于 `marl-llm-collab-2025`，OpenReview 记录标题为 “LLM Collaboration with Multi-Agent Reinforcement Learning”、venue “AAAI 2026”，与 arXiv 同题、作者重叠（Shuo Liu、Zeyu Liang、Xueguang Lyu、Christopher Amato），判定为同一工作；如需 100% 确认会议 camera-ready 作者名单，建议主代理再核对一次 AAAI 2026 正式论文集（标记“需主代理复核作者顺序”）。
- 其余来源已核对且标注一致：STaR（NeurIPS 2022）、Reflexion（NeurIPS 2023）、AWM（ICML 2025；arXiv 2024）、MALT（COLM 2025）、GiGPO（NeurIPS 2025）、AgentHarm（ICLR 2025）、Multi-Agent Risks（技术报告）、guo-survey（arXiv 综述）、TRAIL（arXiv 预印本）、RAGEN（arXiv 预印本）、Agent Lightning（arXiv 预印本）、self-evolving-survey（arXiv 预印本综述）、AlphaEvolve（arXiv 白皮书/预印本，见 nit）、SICA（预印本；另有 ICLR 2025 Workshop SSI-FM Oral 记录）。
- 修正后，正文中“多数 2025 年结果为预印本”（`learning.md:99`）、“证据多为预印本”（`evolve.md:76`）、“本单元的核心工作均以预印本形式出现”（`self-modifying.md:221`）等概括需要同步改写，否则会与更新后的元数据矛盾。

### agt.multi.learning.shared-memory 共享记忆与知识沉淀

- [major] `src/content/handbook/agents/multi/learning/shared-memory.md:80` — 原文：“当 $e$ 较小或 $\alpha$ 较大时，分母中的正确条目减少，$\pi$ 反而上升。过滤器越严格（$\alpha$ 越大），接受集合可能‘更纯但更少’”。问题：由 $\pi=\frac{e\beta}{e\beta+(1-e)(1-\alpha)}$，$\partial\pi/\partial e=\frac{\beta(1-\alpha)}{D^2}>0$，$e$ 越小 $\pi$ 越小；例如 $e=0.05,\beta=0.15,\alpha=0.05$ 时 $\pi=0.82\%$，远低于 $e=0.20$ 的 $3.80\%$。因此“$e$ 较小”应为“$e$ 较大（$1-e$ 较小）”。同理，单独增大 $\alpha$ 会使 $\pi$ 上升（更脏），不是“更纯”；“更纯但更少”需要 $\beta$ 同时下降。→ 建议改为“当 $e$ 较大（正确条目占比 $1-e$ 较小）或 $\alpha$ 较大时，分母中的正确条目减少，$\pi$ 上升；只有同时降低 $\beta$（更强验证器或更高接受阈值）才可能更纯但更少”。
- [major] `shared-memory.md:38-40,53,74,82,106,116,172` — 符号复用与口径冲突：条目定义中 $R,W$ 是读/写角色集合（38-40 行），符号表又把 $W$ 定义为“每周期候选写入数”（53 行），74 行也按候选写入使用 $W$；但 82 行改为“每个周期接受 $W$ 条新条目”，172 行例一也写“每周期接受 $W=100$ 条新条目”。若按符号表 $W=100$ 是候选写入，则每周期接受 $100\times0.79=79$ 条，$p_{10}=(10+10\times79\times0.03797)/(1000+790)\approx2.23\%$，不是文中的 $2.40\%$。此外，$R$ 在 116 行又表示 Agent 数，$f$ 在 106 行表示失败次数、在 116 行表示可见比例。→ 建议：区分 $W_c$（候选写入）与 $W_a=W_c[e\beta+(1-e)(1-\alpha)]$（接受写入），或把 $W$ 统一定义为“每周期接受条目数”并改写 74/82 行；用 $R_{\text{agents}}$、$f_{\text{vis}}$、$f_{\text{fail}}$ 消除冲突，并同步符号表。
- [major] `shared-memory.md:181` — 原文：“三组数字说明：**假阳性率从 15% 升到 40%，长期坏比例从 2.4% 升到 5.3%；完全不过滤则到 10.5%**”。问题：$2.40\%$、$5.26\%$、$10.5\%$ 都是 $T=10$ 的 $p_{10}$，不是长期稳态；按本节 $p_T\to\pi$，长期稳态分别为 $3.80\%$、$9.52\%$、$20.0\%$。→ 建议改为“10 个周期后坏比例从 $2.40\%$ 升到 $5.26\%$；完全不过滤则到 $10.5\%$；长期稳态分别为 $3.80\%/9.52\%/20.0\%$”，或删去“长期”二字。
- [minor] `shared-memory.md:222` — 原文：“若命中率 0.6、每次命中节省 1,200 token、每条记忆 120 token，则检索条数超过 $0.6\times1{,}200/120=6$ 条后……”。问题：该算式只在“0.6 是查询级命中率（至少命中一条的概率）”时成立；若按“每条记忆命中率 0.6”理解，每条期望节省 $0.6\times1{,}200=720$ token，永远大于 120 token 成本，不存在 6 条盈亏平衡。→ 建议明确写“查询级命中率（至少命中一条）为 0.6”。
- 其余未发现需修复问题。亮点：污染稳态 $p_T=\frac{p_0M_0+TW\pi}{M_0+TW}\to\pi$ 的推导、时效交叉年龄 $6.43$ 天、Beta 后验 $9/14$ 与 $3/6$、角色隔离 $Rfq$ 传播模型（$1.2\to0.3$ 个 Agent、$60\to15$ 个任务）均复算正确；把“过滤一次不够”“反思可能是错误归因”“共享可写放大污染”做成可算模型，教学价值高。修复上述三处 major 后本单元质量很好。

### agt.multi.learning.experience-replay 轨迹筛选、经验回放与蒸馏

- [major] `src/content/handbook/agents/multi/learning/experience-replay.md:17,229,253`（以及 `src/content/handbook/agents/multi/learning.md:75,99`、`agentic-rl.md:15,80,195,220`、`transfer.md:17,116,204,227`、`open-ended.md:105,203,227`）— 原文：“AgentGym-RL（预印本，2025）”“论文报告在 27 个任务上匹配或超过商业模型”。核验：OpenReview 记录 venue 为 “ICLR 2026 Oral”（作者 Zhiheng Xi 等与 arXiv:2509.08755 一致）。→ 建议更新 `sources.json` 的 `agentgym-rl-2025`（venue: ICLR 2026；note: 同行评议（ICLR 2026 Oral；arXiv 2025）），正文统一改为“同行评议（ICLR 2026 Oral；arXiv 2025）”。详见 §2.0。
- 其余未发现需修复问题。亮点：验证器混淆矩阵 $A=p(1-\alpha)+(1-p)\beta$、$\pi=(1-p)\beta/A$ 推导与 $13.52\%/25.20\%/7.77\%$ 算例、rollout 放大 $5{,}202/7{,}874$、蒸馏盈亏平衡 $a_{\text{sa}}^*=0.144$、任务族偏差 $17.6\%$ 与 $4.67$ 倍重加权、熵 $2$ bit $\to1.79$ bit 全部复算正确；对“模型自评/自洽投票”与“过程奖励奖励黑客”的失效条件写得具体，STaR/Reflexion/AWM/RAGEN/AgentGym-RL/TRAIL 的证据类型与配置边界清楚。

### agt.multi.learning.marl 协作式多智能体强化学习

- [major] `src/content/handbook/agents/multi/learning/marl.md:15,96,196,219`（以及 `learning.md:72`、`agentic-rl.md:88`）— 原文：“MAPPO（预印本，2021）”“证据类型是 2021 年预印本”。核验：arXiv:2103.01955v4 comment 为 “This paper has been accepted by NeurIPS 2022 Datasets and Benchmarks”，OpenReview venue 为 “NeurIPS 2022”。→ 建议更新 `sources.json` 的 `mappo-paper`（year: 2022；venue: NeurIPS 2022 Datasets & Benchmarks；note: 同行评议（NeurIPS 2022 D&B；arXiv 2021）），正文改为“同行评议（NeurIPS 2022 D&B；arXiv 2021）”。
- [major] `marl.md:17,120,198,222`（以及 `learning.md:75,101`、`agentic-rl.md:13,86,198,223`）— 原文：“MAGRPO（预印本，2025）”。核验：OpenReview venue 为 “AAAI 2026”（标题与作者与 arXiv:2508.04652v7 一致）。→ 建议更新 `sources.json` 的 `marl-llm-collab-2025`（year: 2026；venue: AAAI 2026；note: 同行评议（AAAI 2026；arXiv 2025）），正文改为“同行评议（AAAI 2026；arXiv 2025）”。
- [major] `marl.md:17,200,224`（以及 `learning.md:75,101`、`agentic-rl.md:15,200,225`）— 原文：“Agentic RL 综述（预印本/综述，2025）”“综述/预印本（2025）”。核验：`sources.json` 自身已写 venue “TMLR 2026”、note “同行评议期刊综述（TMLR 2026）”；OpenReview venue 为 “Accepted by TMLR”，arXiv:2509.02547 comment 为 “Published on Transactions on Machine Learning Research”。正文与 `sources.json` 不一致，且低估证据等级。→ 建议改为“同行评议期刊综述（TMLR 2026；arXiv 2025）”，并删除“预印本/综述”写法。
- [minor] `marl.md:9-14`（伪代码）— 第 9-14 行只写一个 $A_t$ 与一个 ratio，未显式写 Agent 索引 $i$；MAPPO 中每个 Agent 有各自的 $a_{i,t}$、$A_{i,t}$ 与 ratio，共享的是 $V_\phi(s_t)$ 与 actor 参数 $\theta$。→ 建议第 9 行改为 $A_{i,t}\leftarrow\mathrm{GAE}(G_t,V_\phi(s_t),\gamma,\lambda)$，第 12 行改为 $\mathrm{ratio}_{i,t}=\pi_\theta(a_{i,t}\mid o_{i,t})/\pi_{\text{old}}(a_{i,t}\mid o_{i,t})$，并注明 $V_\phi(s_t)$ 为共享集中 critic。
- [nit] `marl.md:30` — 原文：“参数共享则是让所有球员共用一套基本动作模型，再根据位置（角色）做微调”。MAPPO 的参数共享是用 agent ID one-hot/角色编码作为输入条件，不是对每个位置单独微调；建议改为“共享一套参数，并以 agent ID/角色编码条件化”。
- [nit] `marl.md:96` — 原文：“论文还通过消融分析实现与超参因素（价值归一化、裁剪、mini-batch、优势归一化等）”。建议改为“实现与超参数因素”。
- 其余未发现需修复问题。亮点：方差分解 $\mathrm{Var}(G-b(o))=\mathbb{E}[\mathrm{Var}(G\mid s)]+\mathrm{Var}(\mathbb{E}[G\mid s]-b(o))$ 与 $0.25\to0.16$（$36\%$）算例、信用稀释 $0.05/0.45$、非平稳 $J=pq$ 的 $0.18\to0.72$（梯度系数 4 倍、旧价值误差 $0.54$）、联合动作 $10^5/10^{10}$ 全部复算正确；MAPPO 成立条件、CTDE 不解决信用分配/非平稳性的边界写得很清楚。

### agt.multi.learning.transfer 技能迁移、专精与持续学习

- [major] `src/content/handbook/agents/multi/learning/transfer.md:13,112,198,202,225`（以及 `learning.md:73`、`evolve.md:58,76`、`shared-memory.md:17,257`、`open-ended.md:13,203,225`）— 原文：“Voyager（预印本，2023）”。核验：`sources.json` 已写 venue “TMLR 2024”、note “同行评议期刊论文（TMLR 2024）”；OpenReview venue 为 “Accepted by TMLR”。正文与 `sources.json` 不一致。→ 建议改为“同行评议期刊论文（TMLR 2024；arXiv 2023）”，并同步 references。
- [major] `transfer.md:17,116,204,227`（以及 `experience-replay.md:17,229,253`、`agentic-rl.md:15,80,195,220`、`open-ended.md:105,203,227`、`learning.md:75,99`）— 原文：“AgentGym-RL（预印本，2025）”。核验：ICLR 2026 Oral（见 §2.0）。→ 建议改为“同行评议（ICLR 2026 Oral；arXiv 2025）”。
- [major] `transfer.md:17,118,205,228`（以及 `evolve.md:58,76`、`self-training.md:148,243,266`）— 原文：“Absolute Zero（预印本，2025）”。核验：OpenReview venue 为 “NeurIPS 2025 spotlight”（作者 Andrew Zhao 等与 arXiv:2505.03335 一致）。→ 建议更新 `sources.json`（venue: NeurIPS 2025；note: 同行评议（NeurIPS 2025 spotlight；arXiv 2025）），正文改为“同行评议（NeurIPS 2025 spotlight；arXiv 2025）”。
- [minor] `transfer.md:162` — 原文：“若 15 个更新技能中有 5 个回归失败（共 12 条失败用例），金丝雀能在 4 个任务内发现并回滚，而不是让 80 个任务受影响”。问题：回归失败的技能应在回归门禁阶段被拦住，不会进入金丝雀；4 个任务是金丝雀期间“期望受影响任务数”，不是“保证在 4 个任务内发现”的检测窗口；“12 条失败用例”与 15/5 无对应关系。→ 建议把回归失败与金丝雀分开表述，例如“回归门禁可先拦住 5/15 个坏技能；若仍有漏网坏技能进入 5% 金丝雀，期望受影响任务为 4 个，而全量发布为 80 个；发现依赖监控窗口而非固定 4 个任务”。
- 其余未发现需修复问题。亮点：专精盈亏平衡 $x^*=0.375$、路由阈值 $r^*=0.625$、$r=0.95/0.70$ 的 $0.88/0.78$、记忆过拟合 $0.13/0.05=2.6$ 倍、见过/未见过 $0.12/0.088$ 高估 $36\%$、金丝雀 $4$ vs $80$（20 倍）全部复算正确；把“迁移评估必须分层、控制变量、检测负迁移”落成了可执行判据。

### agt.multi.learning.agentic-rl Agentic RL 与多 Agent 训练

- [major] `agentic-rl.md:15,80,195,220`（以及 `experience-replay.md:17,229,253`、`transfer.md:17,116,204,227`、`open-ended.md:105,203,227`、`learning.md:75,99`）— AgentGym-RL 证据等级（ICLR 2026 Oral）。→ 见 §2.0。
- [major] `agentic-rl.md:13,86,198,223`（以及 `learning.md:75,101`、`marl.md:17,120,198,222`）— MAGRPO 证据等级（AAAI 2026）。→ 见 §2.0。
- [major] `agentic-rl.md:15,200,225`（以及 `learning.md:75,101`、`marl.md:17,200,224`）— Agentic RL Survey 证据等级（TMLR 2026）。→ 见 §2.0。
- [major] `agentic-rl.md:88`（以及 `marl.md:15,96,196,219`、`learning.md:72`）— MAPPO 证据等级（NeurIPS 2022 D&B）。→ 见 §2.0。
- [minor] `agentic-rl.md:84,86` 与 `marl.md:122,120` — 两处 MALT/MAGRPO 方法描述近逐字复制（约 150/120 字；28-char shingle 共享 7 个，低于 `scripts/agents-audit.mjs` 的 8 个阈值，未触发 warning）。→ 建议在 `agentic-rl.md` 保留“多 Agent 联合训练”的要点（MALT 搜索树/离策略、MAGRPO 联合奖励/多轮组相对优势），把与 `marl.md` 相同的机制句改为一句交叉引用（“机制见 marl 单元”），避免跨单元重复。
- [minor] `agentic-rl.md:52-54` — 符号表只有 $\Delta$ 一行，而正文使用了 $M,R_m,A_m,\sigma_R,w,T,K,p_{\text{ma}},p_{\text{sa}},n$ 等。→ 建议补齐这些符号与单位，至少列出 $M$（组大小）、$R_m$（第 $m$ 条轨迹回报）、$A_m$（组相对优势）、$\sigma_R$（组内标准差）、$w$（步骤优势权重）、$n$（每组任务数）。
- 其余未发现需修复问题。亮点：组相对优势 $M=4,[1,0,0,1]\to[+1,-1,-1,+1]$、GiGPO 组合 $[+1.5,-1.5]$、等算力 $4\times8\times2{,}000=64{,}000$ vs $32\times2{,}000$、$p=0.62/0.57$ 的 SE $0.0343/0.0350$、差值 SE $0.0490$、95% CI $[-0.046,0.146]$、样本量 $n\approx1{,}505$ 全部复算正确；RAGEN/AgentGym-RL/GiGPO/MALT/MAGRPO/Agent Lightning 的证据与边界清楚。

### agt.multi.evolve.self-training 自举推理：STaR 与自训练循环

- [major] `self-training.md:148,243,266`（以及 `evolve.md:58,76`、`transfer.md:17,118,205,228`）— 原文：“Absolute Zero（预印本，2025）”“这是预印本结果”。核验：NeurIPS 2025 spotlight（见 §2.0）。→ 建议改为“同行评议（NeurIPS 2025 spotlight；arXiv 2025）”。
- 其余未发现需修复问题。亮点：筛选算子不动点 $v_t=v_0/(v_0+(1-v_0)r^t)$ 推导完整，$v_0=0.30,r=0.25$ 的 $v_1/v_2/v_3=0.6316/0.8727/0.9648$ 与通过率 $0.7237/0.9045/0.9736$、$r=0.95$ 的 $0.3109/0.3220/0.3333$ 全部复算正确；验证器假阳性污染 $Z=0.50125$、$5.24\%$、$v_0=0.05/0.01$ 的 $11.03\%/12.60\%$、多数投票相关错误 $0.104/0.1808$、敏感度—特异度判据 $a>1-b$（$0.435$ vs $0.30$）、覆盖率 $82.15\%/96.81\%$、token 成本 $49.2$ 美元/五轮 $246$ 美元全部正确；Absolute Zero 与 RAGEN 的机制与边界描述准确（RAGEN 的 Echo Trap 经全文核对：reward variability collapse、entropy drop、gradient spikes、repetitive templates）。

### agt.multi.evolve.open-ended 开放式探索与技能库：Voyager

- [blocker] `open-ended.md:89,164` — 原文：“若允许每个技能最多重试 2 次，单技能成功率升到 $1-(1-s)^2=0.99$……每个技能的期望尝试次数从 $1/s=1.111$ 升到 $1+(1-s)=1.1$……三个技能的总期望尝试次数从 $3.33$ 升到 $3.3$，成本约增 10%”。复算：$1-(1-s)^2$ 对应“共 2 次尝试（最多重试 1 次）”，不是“重试 2 次”；若真的最多重试 2 次（3 次尝试），单技能成功率应为 $1-0.1^3=0.999$，期望尝试次数 $1+0.1+0.01=1.11$，组合 $0.999^3=0.997$。此外，$1.111\to1.1$（$3.33\to3.3$）是略降不是“成本约增 10%”；164 行自己写“比无重试的 3.33 次略低”。→ 建议二选一：(a) 把“最多重试 2 次”改为“最多尝试 2 次（重试 1 次）”，并把“成本约增 10%”改为“期望尝试次数约降 1%（1.111→1.1）”；(b) 若要保留“重试 2 次”，则改用 0.999、1.11、0.997，并相应重算成本。
- [major] `open-ended.md:13,203,225`（以及 `learning.md:73`、`evolve.md:58,76`、`shared-memory.md:17,257`、`transfer.md:13,112,198,202,225`）— Voyager 证据等级（TMLR 2024，见 §2.0）。→ 建议改为“同行评议期刊论文（TMLR 2024；arXiv 2023）”。
- [major] `open-ended.md:105,203,227`（以及 `experience-replay.md:17,229,253`、`transfer.md:17,116,204,227`、`agentic-rl.md:15,80,195,220`、`learning.md:75,99`）— AgentGym-RL 证据等级（ICLR 2026 Oral，见 §2.0）。
- 其余未发现需修复问题。亮点：$g(p)=p(1-p)$ 难度带 $p\in[0.2,0.8]$、$G/[p(1-p)]$ 的 $100/278/156$ 次尝试、缺陷残留 $0.125/0.375$ 与全发现 $0.6699/0.9539$、复用盈亏平衡 $n^*=1.304/2.609$、100 技能 150 任务省 $12\%$ vs 80 任务多花 $58\%$、检索 top-3 $450$ token $=1.5\%$、命中 $0.488/0.143$、组合 $0.9^3=0.729$ 与重试后 $0.9703$ 全部复算正确；跨环境迁移的 $\mathcal{A},\mathcal{O},\mathcal{R}$ 三条件模型清晰。

### agt.multi.evolve.self-modifying 自修改智能体与达尔文 Gödel 机

- [blocker] `self-modifying.md:83,164,233` — 原文：“单侧 95% 置信度需要 $n\ge(1.96\times10/1)^2\approx385$ 道题；若同时比较 100 个候选、用 Bonferroni 校正（$\alpha=0.05/100$，$z\approx3.29$），则需要 $n\ge(3.29\times10/1)^2\approx1083$ 道题”。问题：$z=1.96$ 是双侧 95%（或单侧 97.5%）的临界值，不是单侧 95%（单侧 95% 为 $z=1.645$，$n\ge271$）；$z=3.29$ 是单侧 $\alpha=0.0005$ 的 Bonferroni 临界值，而双侧 Bonferroni 应为 $z=3.48$（$n\ge1212$）。当前把双侧 95% 与单侧 Bonferroni 混用，口径不一致。→ 建议二选一并同步 164/233 与正文：单侧 95% → $z=1.645$，$n\ge271$；Bonferroni 单侧 $z=3.29$，$n\ge1083$。或双侧 95% → $z=1.96$，$n\ge385$；Bonferroni 双侧 $z=3.48$，$n\ge1212$。
- [major] `self-modifying.md:15,53,188,221,243`（以及 `evolve.md:58,76`）— ADAS/DGM/SEAL 证据等级：正文标“预印本”，实际 ADAS 为 ICLR 2025 Poster、DGM 为 ICLR 2026 Poster、SEAL 为 NeurIPS 2025 poster（OpenReview venue；作者与 arXiv 一致）。15 行“这些是预印本结果”、53 行“均标注为预印本”、221 行“核心工作均以预印本形式出现”均需改写；更新 `sources.json` 的 `adas-paper`（2025/ICLR 2025）、`dgm-paper`（2026/ICLR 2026）、`seal-2025`（2025/NeurIPS 2025）。
- [major] `self-modifying.md:13,35,53,59,193,217,221,230,252` — keypoint 第 5 条要求覆盖“SICA、SEAL（权重级自适配）、AlphaEvolve（演化式算法发现）与 Gödel Agent（自指框架）”，但 Gödel Agent 仅在 9 处出现一句“运行时读写自身逻辑/运行时自指框架”，无机制细节、无实验证据、无来源（193 行表内写“概念提及（本页未绑定来源）”，221 行自述“仅作概念提及”）。SICA/SEAL/AlphaEvolve 均有实质展开；Gödel Agent 仍属“只出现关键词”。→ 建议主代理在 `sources.json` 增加 `godel-agent-2024`（arXiv:2410.04444v4，ACL 2025 main，title “Gödel Agent: A Self-Referential Agent Framework for Recursive Self-Improvement”，已核对 arXiv comment），并在本单元补 1 段机制（LLM 在运行时动态修改自身逻辑/行为、以高层目标提示驱动、数学推理与 Agent 任务上的自我改进结果）及与 DGM/ADAS 的差异；若数据不可改，至少把机制与证据边界写清并在覆盖检查中明确“概念性提及、未实质覆盖”。
- [minor] `self-modifying.md:115` — 原文：“内循环用这些数据对模型做一次监督微调或强化学习更新”。SEAL 主实验的内循环是 SFT（$\theta'\leftarrow\mathrm{SFT}(\theta,\mathrm{SE})$），论文仅在讨论中提到“inner loop could also employ RL instead of SFT”；建议改为“内循环以 SFT 更新权重（论文讨论 RL 作为可选变体）”，避免把可选变体写成主流程。
- [nit] `self-modifying.md:53` — “DGM、ADAS、SICA、SEAL、AlphaEvolve 在 sources.json 中均标注为预印本”在更新 sources.json 后需同步改写；SICA 另有 ICLR 2025 Workshop SSI-FM Oral 记录，若追求精确可注明“预印本；ICLR 2025 Workshop SSI-FM Oral”。
- 其余未发现需修复问题。亮点：选择错误率 $P_{\text{wrong}}=\Phi(-\Delta/(\sigma\sqrt{2/n}))$ 的 $0.24/0.079$、赢家诅咒 $1.54/2.51/3.24$、回滚风险 $1-0.95^{80}=0.9835$ 与 $1-0.99^{80}=0.5525$、SEAL 净收益 $0.2\times6$ vs $0.8\times2$、AlphaEvolve 搜索 $0.634/0.951/0.259$ 与 $1/q=1{,}000\to63\%$、评估成本 $1.6$ B token/$\$4{,}800$（5 次采样 $8$ B/$\$24{,}000$）全部复算正确；DGM/AlphaEvolve/SICA 数字与 arXiv 摘要一致。

### agt.multi.evolve.risks 反馈黑客、漂移与演化风险

- [major] `risks.md:15,115,234,258`（以及 `evolve.md:76`）— 原文：“Secret Collusion（预印本，2024）”。核验：OpenReview venue 为 “NeurIPS 2024 poster”（作者 Sumeet Ramesh Motwani 等与 arXiv:2402.07510 一致）。→ 建议更新 `sources.json`（venue: NeurIPS 2024；note: 同行评议（NeurIPS 2024 poster；arXiv 2024）），正文改为“同行评议（NeurIPS 2024）”。
- [major] `risks.md:15,234,259`（以及 `evolve.md:58,76`、`self-modifying.md:15,53,221,244`）— 原文：“DGM（预印本，2025）”。核验：ICLR 2026 Poster（见 §2.0）。→ 建议改为“同行评议（ICLR 2026 Poster；arXiv 2025）”。
- 其余未发现需修复问题。亮点：代理分数条件期望 $\mathbb{E}[C\mid S=s]=\frac{\sigma_C^2}{\sigma_C^2+\sigma_H^2}s$ 与真实份额 $0.2/1.2$ vs $4.8$、成本分配 $c_t=10,c_h=2,B=100$ 的 $10$ vs $50$、偏差递推 $\lambda=0.8/0.95/1.05$ 的 $8.93\%/16.05\%/25.16\%$ 与稳态 $10\%/40\%$、多样性坍缩 $p_B(5)=0.0067$/$p_B(10)=4.54\times10^{-5}$、环境突变 $0.2$ vs $0.6$、漏检乘积 $0.008/0.125$、复核容量 $100/10$、共谋检测 $0.785/0.260/0.958$、坏事件 $0.6358/0.2217$ 全部复算正确；Multi-Agent Risks 的 3 类失败模式与 7 类风险因素、AgentHarm 的 11 类/110（440）任务均与摘要一致；RSI 三层次区分与评估协议写得具体。

## 3. 主题页发现

### `src/content/handbook/agents/multi/learning.md`（agt.multi.learning 主题页）

- **结构**：包含模块问题与学习目标、知识树与五单元分工表、内联 SVG（viewBox 0 0 760 190，`role="img"`，`<title>/<desc>` 文字等价，5 个单元框 + 箭头 + 贯穿判据横条，XML 可解析、id 引用完整）、技术演进位置（`story:agt.multi`）、先修/关联/岗位、学习路线 A/B/C、学习成果、研究前沿与开放问题、单元阅读顺序与检查方式。**不是单元摘要拼接**：有三条路线（首次学习/线上诊断/研究复现）、三条技术线（记忆/技能、离线数据、在线 RL）的综合，以及“等算力基线/信用分配/经验污染”的贯穿判据。
- **链接与导航**：链接全部 5 个单元（表 1、路线 A、阅读顺序）；含 `topic:`/`unit:`/`branch:`/`story:`/`path:`/`source:` 链接，门禁解析 0 问题；至少 2 个其他 topic/unit/branch 链接与 2 个 source 链接。
- [major] `learning.md:72,73,75,99,101` — 证据等级误标：MAPPO 标“预印本，2021”（实为 NeurIPS 2022 D&B）、Voyager 标“预印本，2023”（实为 TMLR 2024 同行评议）、Agentic RL Survey 标“预印本/综述”（实为 TMLR 2026 同行评议期刊综述）；99 行“多数 2025 年结果为预印本”在修正后不再准确。→ 按 §2.0 统一修正，并改写 99 行概括（例如“2025 年结果中既有 NeurIPS/ICLR/AAAI 同行评议，也有预印本，需逐条看证据等级”）。
- [nit] `learning.md:34-64` — SVG 底部四条连线终点在 y=120（底栏从 y=126 开始），且带 `marker-end` 箭头，视觉上箭头悬空；建议把终点改到底栏上沿（y=126）或去掉底部连线的箭头。
- [nit] 篇幅：正文 7,858 非空白字符，超过 content-brief 主题页目标 3,000–6,000（下限 2,500）；内容密度高、无明显注水，建议后续压缩路线/前沿中的重复引用。
- 其余未发现需修复问题。亮点：表 1 的五单元边界（“不覆盖什么”）写得清楚；路线 B 把“线上症状 → 查哪个单元”做成诊断表；把“多 Agent 提升 X%”拆成任务、预算、验证器、信用分配、等算力、统计显著性六问，教学价值高。

### `src/content/handbook/agents/multi/evolve.md`（agt.multi.evolve 主题页）

- **结构**：包含模块问题与学习目标、知识树与四单元分工表、内联 SVG（viewBox 0 0 760 180，`role="img"`，`<title>/<desc>`，4 个单元框 + 箭头 + 底部“环境与评估基础设施”横条，XML 可解析、id 引用完整）、技术演进位置（`story:agt.multi`）、先修/关联/岗位、学习路线 A/B/C、可观察成果、研究前沿与开放问题、单元阅读顺序与检查方式。**不是单元摘要拼接**：有“优化对象越深，验证与评估越要独立”的主线论点，以及单元 1“筛选算子”与单元 4“偏差递推”的对照综合。
- **链接与导航**：链接全部 4 个单元（表、路线 A、阅读顺序）；含 `topic:`/`unit:`/`branch:`/`story:`/`path:`/`source:` 链接，门禁解析 0 问题；至少 2 个其他 topic/unit/branch 链接与 2 个 source 链接。
- [major] `evolve.md:58,76` — 证据等级误标：Voyager 标“预印本，2023”（实为 TMLR 2024）、ADAS 标“预印本，2024”（实为 ICLR 2025 Poster）、DGM 标“预印本，2025”（实为 ICLR 2026 Poster）、SEAL 标“预印本，2025”（实为 NeurIPS 2025 poster）、Absolute Zero 标“预印本，2025”（实为 NeurIPS 2025 spotlight）、Secret Collusion 标“预印本，2024”（实为 NeurIPS 2024 poster）；76 行“证据多为预印本”在修正后不再准确。→ 按 §2.0 统一修正，并把 76 行改为“证据等级混合：NeurIPS/ICLR/AAAI 同行评议与预印本并存，需逐条标注”。
- [nit] `evolve.md:25-45` — SVG 底部虚线从 y=112 到 y=96（底栏 y=116、单元框底部 y=90），两端各有约 4–6px 间隙；建议对齐到 y=116 与 y=90。
- [nit] 篇幅：正文 8,533 非空白字符，超过主题页目标 3,000–6,000；建议后续压缩演进时间线与前沿中的重复引用。
- 其余未发现需修复问题。亮点：图 1 的“优化对象逐步深入、风险逐步外溢”与底部基础设施横条一致；路线 B 的“训练集涨、留出集不涨 → 查单元 1/4”“技能库越大越慢 → 查单元 2”“基准涨但换任务失败 → 查单元 3”“多 Agent 异常通信 → 查单元 4”是很好的诊断导航。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| agt.multi.learning.shared-memory | 无（5/5 覆盖） | 无（问题动机、先修直觉、定义假设与符号表、推导、伪代码与复杂度、手算、对比表、误区、前沿、自测、参考与覆盖边界齐全） | 无；与 `agt.found.memory.*`、`agt.multi.protocols.bus-blackboard`、`experience-replay`、`failure.error-propagation` 边界明确 |
| agt.multi.learning.experience-replay | 无（5/5 覆盖） | 无 | 无；与 `shared-memory`、`agentic-rl`、`marl`、`transfer`、`core.rl.rlvr`、`agt.multi.eval.process-metrics` 边界明确 |
| agt.multi.learning.marl | 无（5/5 覆盖） | 无 | 与 `agentic-rl` 在 MALT/MAGRPO/GiGPO 上有近逐字重复（minor）；边界文字基本清楚 |
| agt.multi.learning.transfer | 无（5/5 覆盖） | 无 | 无；与 `open-ended`、`self-training`、`agentic-rl`、`found.memory.experience`、`harness.eval.regression` 边界明确 |
| agt.multi.learning.agentic-rl | 无（5/5 覆盖） | 无（但符号表仅 1 行，偏薄，minor） | 与 `marl` 重复（minor）；与 `core.rl.policy-opt`、`core.rl.credit.multiturn`、`eval.cost-stat` 边界明确 |
| agt.multi.evolve.self-training | 无（5/5 覆盖） | 无 | 无；与 `experience-replay`、`open-ended`、`self-modifying`、`risks`、`harness.verification` 边界明确 |
| agt.multi.evolve.open-ended | 无（5/5 覆盖） | 无 | 无；与 `self-training`、`transfer`、`self-modifying`、`found.reflection.experience`、`harness.permissions.sandbox-boundary` 边界明确 |
| agt.multi.evolve.self-modifying | **Gödel Agent 仅概念提及、无来源/机制细节（major）**；其余 4/5 覆盖 | 九要素齐全，但 Gödel Agent 的机制/对比偏薄 | 与 `open-ended`、`self-training`、`risks`、`harness.recovery`、`eval.cost-stat` 边界明确 |
| agt.multi.evolve.risks | 无（5/5 覆盖） | 无 | 无；与 `emergence.risks`/`safety-control`、`ev.safe.agent`、`eval.judging`、`failure.reliability` 边界明确 |

补充：
- 九类认知要素在 9 个单元中均实质具备；每个单元至少 1 个 `text` 伪代码块并给出复杂度，至少 1 个可复算手算示例，至少 2 个表格，至少 3 条能指出“假设被破坏后现象”的误区，3–4 道自测题均附可核对要点，前沿部分均讨论 2024+ 来源并给出争议/开放问题（不是“未来可期”）。
- 跨单元矛盾：未发现互相矛盾的数值或结论；重复问题见 §2 中 `marl`/`agentic-rl` 条目与 §6 第 11 条（`marl` ↔ `agentic-rl` 的 MALT/MAGRPO 段落）。
- 跨域引用：`core.rl.*`、`agt.found.memory.*`、`agt.found.reflection.*`、`agt.harness.*`、`ev.safe.agent`、`agt.multi.eval/failure/emergence` 的链接均解析成功，未越界。

## 5. 门禁输出

- `node scripts/check-agents-topic.mjs agt.multi.learning` → `count: 0`，`problems: []`；6 个文件（主题页 + 5 单元），`chars`: agentic-rl 14,418 / experience-replay 13,327 / marl 13,059 / shared-memory 12,591 / transfer 14,087 / topic 7,858；每单元均 1 个 ```text 代码块、14–27 行表格、14–29 个 source 链接、17–23 个站内链接。
- `node scripts/check-agents-topic.mjs agt.multi.evolve` → `count: 0`，`problems: []`；5 个文件（主题页 + 4 单元），`chars`: open-ended 15,823 / risks 16,618 / self-modifying 15,428 / self-training 14,489 / topic 8,533；每单元均 1 个代码块、26–36 行表格、9–19 个 source 链接、13–16 个站内链接。
- 另运行 `node scripts/agents-audit.mjs`：全领域 `issues: 0`，`warnings: 1`（`agt.infra.runtime.hardening|agt.infra.runtime.userspace-kernel` 的 8 shared 28-char shingles，不在本次范围）；本次两个主题无 exact paragraph duplicate、无缺失单元链接、无 frontmatter/order/title 问题。
- 人工复核补充：按 `agents-audit.mjs` 的 28-char shingle 方法复算，`marl.md` 与 `agentic-rl.md` 共享 7 个 shingle（脚本阈值 8，未触发 warning），对应 MALT/MAGRPO 近逐字段落；见 §6 第 11 条。
- 说明：自动门禁只检查结构/链接/格式，不检查上述数值、符号与证据等级问题（2 个 blocker 与多数 major 均未被门禁捕获）。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/agents/multi/evolve/open-ended.md:89,164` — “最多重试 2 次”与 $1-(1-s)^2$（2 次尝试/重试 1 次）不一致；且 89 行“成本约增 10%”方向错误（期望尝试次数 $1.111\to1.1$、$3.33\to3.3$ 是略降，164 行自己也写“略低”）— 改为“最多尝试 2 次（重试 1 次）”并把成本句改为“期望尝试次数约降 1%”；或按 3 次尝试重算为 0.999、1.11、0.997。
2. [blocker] `src/content/handbook/agents/multi/evolve/self-modifying.md:83,164,233` — “单侧 95%”却用 $z=1.96$（双侧 95%），Bonferroni 又用 $z=3.29$（单侧 $\alpha=0.0005$），口径混用 — 二选一并同步三处：单侧 95% 用 $z=1.645$（$n\ge271$）+ Bonferroni 单侧 $z=3.29$（$n\ge1083$）；或双侧 95% 用 $z=1.96$（$n\ge385$）+ Bonferroni 双侧 $z=3.48$（$n\ge1212$）。
3. [major] `src/content/handbook/agents/multi/learning/shared-memory.md:80` — $\pi$ 对 $e$ 的单调性说反（“$e$ 较小”应为“$e$ 较大”），且单独增大 $\alpha$ 会使 $\pi$ 上升而不是更纯 — 改为“$e$ 较大（$1-e$ 较小）或 $\alpha$ 较大时 $\pi$ 上升；只有同时降低 $\beta$ 才可能更纯但更少”。
4. [major] `src/content/handbook/agents/multi/learning/shared-memory.md:38-40,53,74,82,106,116,172` — $W$ 同时表示读角色集合/候选写入数/接受写入数；$R$ 同时表示读角色集合/Agent 数；$f$ 同时表示失败次数/可见比例 — 区分 $W_c/W_a$（或统一 $W$ 为接受写入并改写 74/82 行）、$R_{\text{agents}}$、$f_{\text{vis}}/f_{\text{fail}}$，同步符号表与算例。
5. [major] `src/content/handbook/agents/multi/learning/shared-memory.md:181` — 把 $T=10$ 的 $p_{10}$（2.40%/5.26%/10.5%）称为“长期坏比例”；长期稳态应为 3.80%/9.52%/20.0% — 改为“10 个周期后……”并补稳态数字。
6. [major] Voyager 证据等级（正文与 `sources.json` 不一致）：正文多处“预印本，2023”，但 `sources.json` 已写 TMLR 2024 同行评议期刊论文，OpenReview 亦为 “Accepted by TMLR” — 涉及 `learning.md:73`、`evolve.md:58,76`、`shared-memory.md:17,257`、`transfer.md:13,112,198,202,225`、`open-ended.md:13,203,225` — 改为“同行评议期刊论文（TMLR 2024；arXiv 2023）”。
7. [major] Agentic RL Survey 证据等级（正文与 `sources.json` 不一致）：正文“预印本/综述”，但 `sources.json` 已写 TMLR 2026 同行评议期刊综述，OpenReview 为 “Accepted by TMLR” — 涉及 `learning.md:75,101`、`marl.md:17,200,224`、`agentic-rl.md:15,200,225` — 改为“同行评议期刊综述（TMLR 2026；arXiv 2025）”。
8. [major] `sources.json` 过时 + 正文沿用（8 条，先改 `sources.json` 再统一改正文）：`mappo-paper` 实为 NeurIPS 2022 Datasets & Benchmarks（arXiv:2103.01955v4 comment；OpenReview “NeurIPS 2022”）；`adas-paper` 实为 ICLR 2025 Poster；`dgm-paper` 实为 ICLR 2026 Poster；`seal-2025` 实为 NeurIPS 2025 poster；`absolute-zero-2025` 实为 NeurIPS 2025 spotlight；`secret-collusion-2024` 实为 NeurIPS 2024 poster；`agentgym-rl-2025` 实为 ICLR 2026 Oral；`marl-llm-collab-2025` 实为 AAAI 2026（OpenReview venue 记录，作者与 arXiv 一致）。涉及文件与行号见 §2.0 表；同时改写 `learning.md:99`、`evolve.md:76`、`self-modifying.md:15,53,221` 中“多数/均/多为预印本”的概括。
9. [major] `src/content/handbook/agents/multi/evolve/self-modifying.md:13,35,53,59,193,217,221,230,252` — keypoint 第 5 条中的 Gödel Agent 仅概念提及、无来源/机制细节 — 建议在 `sources.json` 增加 `godel-agent-2024`（arXiv:2410.04444v4，ACL 2025 main）并补一段机制与证据；若数据不可改，至少把机制写清并在覆盖检查中标注“概念性提及、未实质覆盖”。
10. [minor] `src/content/handbook/agents/multi/learning/transfer.md:162` — 回归失败应在回归门禁被拦住，不会进入金丝雀；“4 个任务内发现”不是保证；12 条失败用例与 15/5 无对应 — 分开表述回归门禁与金丝雀监控窗口。
11. [minor] `src/content/handbook/agents/multi/learning/agentic-rl.md:84,86`（与 `marl.md:122,120`）— MALT/MAGRPO 段落近逐字复制（7 个共享 28-char shingle，低于脚本阈值 8）— 在 `agentic-rl.md` 保留多 Agent 训练要点，把相同机制句改为交叉引用。
12. [minor] `src/content/handbook/agents/multi/learning/agentic-rl.md:52-54` — 符号表仅列 $\Delta$，正文大量使用 $M,R_m,A_m,\sigma_R,w,T,K,p_{\text{ma}},p_{\text{sa}},n$ — 补齐符号表。
13. [minor] `src/content/handbook/agents/multi/learning/shared-memory.md:222` — “命中率 0.6”未说明是查询级还是每条记忆级；按每条记忆级理解时 6 条盈亏平衡不成立 — 改为“查询级命中率（至少命中一条）为 0.6”。
14. [minor] `src/content/handbook/agents/multi/evolve/self-modifying.md:115` — SEAL 主实验内循环是 SFT；“或强化学习更新”是论文讨论的可选变体 — 注明主流程为 SFT、RL 为可选。
15. [minor] 缩写首次出现未给英文全称：`ADAS`（Automated Design of Agentic Systems）、`SICA`（A Self-Improving Coding Agent）、`SEAL`（Self-Adapting Language Models）、`AWM`（Agent Workflow Memory）、`GiGPO`（Group-in-Group Policy Optimization）、`CTDE`（Centralized Training with Decentralized Execution）、`MALT`（Multi-Agent LLM Training）等 — 按 content-brief 的命名规范在首次出现处补全称。
16. [nit] `learning.md:34-64` / `evolve.md:25-45` SVG 底部连线与底栏/单元框有 4–6px 间隙、部分箭头悬空 — 微调终点坐标；两个主题页正文 7,858/8,533 字符，超过目标 3,000–6,000（下限 2,500），建议后续压缩重复引用。
17. [nit] `AlphaEvolve` 论文自述为 white paper（技术报告/白皮书），标“预印本”可接受但可注明；`SICA` 另有 ICLR 2025 Workshop SSI-FM Oral 记录，可注明；`marl.md:96` 的“实现与超参因素”应为“实现与超参数因素”。

## 7. 亮点与总体判断

- **总体判断**：两个主题的正文质量高、结构完整、机制与算例密集，**建议在修复上述 2 个 blocker、证据等级 major 与 Gödel Agent 覆盖 major 后验收通过（Pass with fixes）**。9 个单元中 8 个实质覆盖 `agents.json` 的全部 keypoints；`self-modifying` 除 Gödel Agent 仅概念提及外其余 4/5 覆盖。九类认知要素齐全，反例/误区均能指出假设被破坏后的具体现象，自测题均附可核对要点；未发现跨单元数值矛盾，跨域边界清楚。
- **可保留的优质解释/算例**：
  - `shared-memory`：污染稳态 $p_T\to\pi$、时效交叉年龄 $6.43$ 天、Beta 后验与角色隔离 $Rfq$ 传播模型，把“过滤一次不够/共享可写放大污染”量化得很清楚（修复 §6 第 3–5 条后是范本）。
  - `experience-replay`：验证器混淆矩阵、错误自举、rollout 放大、蒸馏盈亏平衡 $a_{\text{sa}}^*=0.144$、任务族偏差 17.6% 与 4.67 倍重加权，覆盖了从筛选到训练的全链条。
  - `marl`：方差分解 $0.25\to0.16$（36%）、信用稀释（A 更可靠却只得到 0.05 正优势）、非平稳 $J=pq$ 的 4 倍梯度系数，是“集中 critic 不解决信用分配”的清晰量化。
  - `transfer`：$x^*=0.375$、$r^*=0.625$、记忆过拟合 $0.13/0.05=2.6$ 倍、金丝雀 4 vs 80（20 倍），把专精—适应与迁移评估落成了可算判据。
  - `agentic-rl`：组相对优势、GiGPO 组合优势、等算力基线与 95% CI $[-0.046,0.146]$、样本量 $1{,}505$ 的完整账本，是 2025 年 Agentic RL 的较好入门。
  - `self-training`：筛选不动点 $v_t=v_0/(v_0+(1-v_0)r^t)$、验证器噪声污染、多数投票相关错误、$a>1-b$ 判据、覆盖率与 token 账本，推导完整。
  - `open-ended`：$g(p)=p(1-p)$ 难度带、技能复用盈亏平衡、检索命中与组合可靠度，除 §6 第 1 条的重试/成本错误外均正确。
  - `self-modifying`：选择错误率 $P_{\text{wrong}}$、赢家诅咒常数、回滚风险、SEAL 净收益、AlphaEvolve 搜索预算，把“基准提升≠能力提升”量化得很扎实（修复 §6 第 2、9 条后完整）。
  - `risks`：代理分数分解的真实份额、偏差递推三种 $\lambda$ 情形、多样性坍缩与环境突变对比、分层控制漏检乘积与复核容量、共谋检测率，结构清晰。
  - 两个主题页均承担综合、演进、边界与导航职责，不是单元摘要拼接；SVG 结构合法、figcaption 纯文本。
- **残余风险**：
  1. `sources.json` 中多条 2024–2026 来源的 venue/note 已过时（本报告发现 8 条 + 2 条正文不一致），这些来源可能被其他主题复用，建议主代理做一次全库 venue/note 复核（尤其是 NeurIPS 2025 / ICLR 2026 / AAAI 2026 / TMLR 2026 的接收状态）。
  2. `risks.md:125` 称 2025 综述专门讨论递归自我改进（RSI）的评估难题；本次未能读取该综述全文（arXiv HTML 不可用、PDF 提取受限），只核对了摘要中的 evaluation/safety/ethics 表述，**标记需主代理复核**。
  3. `marl-llm-collab-2025` 的 AAAI 2026 记录来自 OpenReview Archive（Direct_Upload），作者列表与 arXiv v7 有细微差异；建议主代理核对 AAAI 2026 正式论文集后再改 `sources.json`。
  4. `marl` 与 `agentic-rl` 的 MALT/MAGRPO 近逐字重复处于自动审计阈值边缘（7 vs 8 shingles），若主代理放宽阈值或做人工审计会暴露；建议主动改写。
  5. 9 个单元正文 12,591–16,618 非空白字符，超过 content-brief 的 7,500–11,000 目标；内容密度高、无明显注水，但后续维护/翻译成本较高，建议在不损失推导的前提下压缩重复引用与模板化过渡。
  6. 2026 年新预印本（如 `self-evolving-survey-2025`、`TRAIL` 的 ACL ARR 投稿）的后续接收状态可能变化；正文已按预印本克制引用，读者需注意时效。

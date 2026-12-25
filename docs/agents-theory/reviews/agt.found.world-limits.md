# Agent 世界模型与环境交互 / 失败模式、可靠性与理论边界（agt.found.world / agt.found.limits）独立复核报告

- 复核日期：2026-12-25
- 复核范围：`agt.found.world` 与 `agt.found.limits` 两个主题页及全部 9 个单元页（world 4 + limits 5），共 11 个文件
- 复核方法：完整通读 + 自动门禁（`node scripts/check-agents-topic.mjs`）+ 数值复算（node/python3）+ 来源元数据核对（`src/data/knowledge/sources.json`，并用 arXiv 摘要页/HTML 抽查 `illusion-thinking-2025`、`plan-and-act-2025`、`metr-horizon-2025`、`toolpriv-2026`、`memoryagentbench-2025` 等来源的 venue/comments/journal_ref）
- 统计：单元页 9 个；非空白字符约 176,156（单元页 156,941 + 主题页 19,215）；汉字约 88,604（单元页 80,366 + 主题页 8,238）

> 说明：复核时 `sources.json` 已将 `plan-and-act-2025` 更新为 ICML 2025 同行评议、`illusion-thinking-2025` 更新为 NeurIPS 2025 同行评议、`toolpriv-2026` 更新为 Findings of EMNLP 2026 同行评议；正文多处仍写“预印本”，属于正文与当前来源元数据不同步（见 §6）。`metr-horizon-2025` 的 arXiv 页面 journal reference 为 NeurIPS 2025，但 `sources.json` 仍写预印本，需主代理一并复核。

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| agt.found.world | 主题页 | Pass | 图示、导航、学习路线/成果/前沿与四单元边界完整；篇幅高于规范目标（nit） |
| agt.found.world | agt.found.world.model-rollout | Pass with fixes | 伪代码 `s_hat_1` 未定义（minor） |
| agt.found.world | agt.found.world.latent-generative | Pass with fixes | “三步”实列四步（minor） |
| agt.found.world | agt.found.world.env-interface | Pass with fixes | 置信区间“越宽”表述不准确（minor）；`pass@1`/`pass^1` 记号混用与“单次最好表现”（minor） |
| agt.found.world | agt.found.world.model-based-llm | Pass with fixes | 伪代码幂等命中 `return` 结束整条循环、`idem_key`/`retry` 未初始化（minor） |
| agt.found.limits | 主题页 | Pass with fixes | METR/Illusion/ToolPriv 证据标签未同步当前 `sources.json`（major）；Context Rot“非单调”措辞（minor）；篇幅略超（nit） |
| agt.found.limits | agt.found.limits.error-compound | Pass with fixes | Plan-and-Act/METR 证据标签（major）；与 theory-eval 重复 T50 推导与算例（major）；ToolMaze 描述过细、伪代码回滚/进展变量（minor） |
| agt.found.limits | agt.found.limits.loops-drift | Pass with fixes | 伪代码 `retry`/检查次数未初始化（minor） |
| agt.found.limits | agt.found.limits.tool-misuse | Pass with fixes | ToolPrivBench 已为 Findings of EMNLP 2026，正文仍写预印本（major） |
| agt.found.limits | agt.found.limits.context-rot | Pass with fixes | MemoryAgentBench 四类能力名称与 v4/`sources.json` 不符（major）；Context Rot“非单调”措辞（minor） |
| agt.found.limits | agt.found.limits.theory-eval | Pass with fixes | 1,028 应为 1,024（blocker）；Illusion/METR 证据标签（major）；推理努力描述（minor） |

## 2. 逐单元发现

### agt.found.world.model-rollout 基于模型的规划与想象 rollout

- [minor] `src/content/handbook/agents/found/world/model-rollout.md:185` — 原文：“17 pred_err <- ||s_hat_1 - s_next||”。伪代码只在候选循环中维护 `s_hat`（最终状态），从未保存 `s_hat_1`，第 17 行引用了未定义变量。→ 建议在选中 `a0` 后记录其第一步预测状态 `s_hat_1 <- T_hat(s0, a0)`（或在候选评估时保存首步预测），再与真实 `s_next` 比较。
- 其余未发现需修复问题。亮点：Lipschitz 复合误差上界 $e_{k+1}\le\epsilon+Le_k$ 与 $e_H\le\epsilon\sum_{k=0}^{H-1}L^k$ 的推导完整，短视野偏差—误差权衡 $\mathcal J(H)$ 与 $H^*$ 推导正确；$\epsilon=0.02,L=1.25$ 的 $e_5/e_{10}$、$\gamma=0.9$ 的 $J(8/10/11/12)$、规划预算与集成方差/惩罚值全部复算一致；DreamerV3 与 Dreamer 4 的证据边界（预印本、Minecraft 离线设定）写得克制。

### agt.found.world.latent-generative 潜空间与生成式世界模型

- [minor] `src/content/handbook/agents/found/world/latent-generative.md:120-125` — 原文：“论文的做法可以概括为三步：”随后列出 1 收集数据、2 训练 V、3 训练 M、4 进化 C 共四项。→ 建议改为“四步（或三个组件 V、M、C 加数据收集）”，与编号项一致。
- 其余未发现需修复问题。亮点：VAE 的 ELBO 从 Jensen 不等式逐步推导，KL/重建项手算（0.1681、−2.0058、−2.1739 nats）与 MDN 混合似然（0.4863、NLL 0.7210）全部复算正确；压缩比 384:1、token 压缩 682.7、$0.99^{1024}\approx3.4\times10^{-5}$ 与生成成本算例正确；World Models、DreamerV3、Genie、Cosmos 的表示/动作/数据对比和“在梦中训练 ≠ RSSM”的误区区分清楚。

### agt.found.world.env-interface 环境接口与交互式基准

- [minor] `src/content/handbook/agents/found/world/env-interface.md:47` — 原文：“$N$ 越小、$\hat p$ 越接近 0 或 1，区间越宽或越不对称”。按 Wald 区间 $\hat p\pm1.96\sqrt{\hat p(1-\hat p)/N}$，区间宽度在 $\hat p=0.5$ 最大，越接近 0/1 反而越窄；接近边界时的问题是正态近似不可靠、区间可能越界且不对称（Wilson/精确区间更明显）。→ 建议改为“$N$ 越小，区间越宽；$\hat p$ 越接近 0 或 1，正态近似越不可靠、区间越不对称（Wald 区间反而变窄且可能越界），此时应改用 Wilson 区间或 bootstrap”。
- [minor] `src/content/handbook/agents/found/world/env-interface.md:55,144,273` — 原文混用 `pass@1` 与 `pass^1`（“$k=1$ 时退化为 pass@1”“计算 pass@1、pass^k”“pass@1 高就说明 Agent 可靠。pass^1 只测单次最好表现”）。τ-bench 的指标是 $\mathrm{pass}^k$，$k=1$ 应写 `pass^1`；且 `pass^1` 是单次试验的平均成功率，不是“单次最好表现”。→ 建议统一为 `pass^1`，并将“单次最好表现”改为“单次试验成功率”。
- 其余未发现需修复问题。亮点：pass^k 定义、同质/异质任务 Jensen 推导、异质算例（pass^1=0.450、pass^8=0.250 vs 同质 0.0017）、OSWorld 置信区间（SE 0.01706，[8.9%,15.6%]）、截图 token（1,196/图、23,920/任务、8.83M）与 VM 成本（10.25 h、16 路并行 0.64 h、重复 4 次 41 VM·h）全部复算正确；五个基准的观测/动作/评测对比与重置、防作弊、成本账本扎实。

### agt.found.world.model-based-llm LLM Agent 的环境建模

- [minor] `src/content/handbook/agents/found/world/model-based-llm.md:186-187,194` — 伪代码第 10 行在幂等键命中时 `return 已有结果`，会直接结束整条 Agent 循环，而不是跳过重复执行并继续当前步的比对/更新；第 11 行无条件使用 `idem_key`，但该变量只在“a 有副作用”分支内赋值；第 18 行使用 `retry`，但循环前未初始化。→ 建议：循环前 `idem_key <- 空; retry <- 0`；命中时 `o <- 已有结果` 并跳到 `COMPARE`/`UPDATE_BELIEF`，不要把“返回工具结果”写成返回整个任务。
- 其余未发现需修复问题。亮点：隐式环境模型的参数/上下文/交互三来源与失效条件、predict-then-act 五步流程、贝叶斯后验（0.3→0.8852）与对数几率核对、错误检测 $e_{\text{eff}}=e(1-qr)$ 的 10 步成功率（0.197→0.651）、预测开销盈亏平衡（$q_{\text{catch}}>0.10$）与 ECE 小例全部复算正确；V-JEPA 2/Cosmos/Dreamer 4/MineDojo 的数字与证据类型核对无误，与 LLM 隐式模型的互补边界清楚。

### agt.found.limits.error-compound 错误累积与级联失败

- [major] `src/content/handbook/agents/found/limits/error-compound.md:150,278,283,308` — 正文将 [Plan-and-Act](source:plan-and-act-2025) 标为“预印本，2025”，第 278 行并称“本单元绑定的四项来源均为**预印本**”。核验：当前 `sources.json` 中 `plan-and-act-2025` 已为 `venue: ICML 2025`、`note: 同行评议（ICML 2025）`（arXiv:2503.09572v3 journal reference 为 ICML 2025）。→ 建议第 150/283/308 行改为“同行评议（ICML 2025）”，第 278 行改为“本单元四项来源中 Plan-and-Act 为 ICML 2025 同行评议论文，其余为预印本（METR 见下）”。
- [major] `src/content/handbook/agents/found/limits/error-compound.md:60,91,281,306`（以及 `theory-eval.md:54,96,187,228,253`、`limits.md:68,90`） — 正文将 [METR 的任务时域研究](source:metr-horizon-2025) 标为“预印本，2025”。核验：`sources.json` 目前仍写 `venue: arXiv`、`note: 预印本`，但 arXiv:2503.14499 的 journal reference 明确为 **NeurIPS 2025**（页面显示 “Journal reference: NeurIPS 2025”）。→ 建议主代理复核并更新 `sources.json` 的 `metr-horizon-2025` 为“同行评议（NeurIPS 2025）”，同步修改上述正文标签；保留“时域指标依赖 harness、成本预算、任务分布与拟合方法，不能单点外推”的限定。
- [major] `src/content/handbook/agents/found/limits/error-compound.md:87-91,236` 与 `src/content/handbook/agents/found/limits/theory-eval.md:96-104,175` — 两单元重复了同一套 $T_{50}=\Delta t\ln 2/(-\ln p)$ 推导与同一组数值算例（$p=0.99$ 得 68.97 分钟、8 小时任务 0.80%；$p=0.995$ 得 138.28 分钟、9.02%）。`error-compound` 的边界声明（“不展开……理论边界与评估困难的可计算性、基准污染与评估统计”）与 `theory-eval` 的边界声明（“不重复错误累积与级联失败的乘积衰减……”）都未覆盖这一重复。→ 建议把完整 T50 推导与算例保留在 `theory-eval`（其关键点 4 与学习目标 4 需要），在 `error-compound` 删除 87-91 与算例六，改为一句话指针（“时域与单步可靠性的关系见 [理论边界与评估困难](unit:agt.found.limits.theory-eval)”），并同步删除/标注符号表中的 $T_{50}$ 与第 281 行“本单元的 $T_{50}$ 推导”。
- [minor] `src/content/handbook/agents/found/limits/error-compound.md:148` — 原文称 [When Tools Fail](source:replan-benchmark-2026) “把恢复过程拆成‘检测异常—判断影响—修复/重规划—验证结果’，并关注恢复后的任务成功率、恢复步数与副作用”。核验：arXiv:2606.05806 摘要介绍的是 ToolMaze 基准、DAG 拓扑复杂度与 $2\times2$ 工具扰动分类、Perturbation Recovery Rate (PRR)、复杂拓扑导致无效试错循环、agentic fault-tolerance 随模型规模改善比基础执行慢 3.66 倍；摘要未给出上述四阶段拆分与“恢复步数/副作用”指标。→ 建议按摘要改写为“ToolMaze 用 DAG 拓扑复杂度与工具扰动分类评测动态重规划，报告 PRR 在隐式语义失败下显著下降、复杂拓扑使 Agent 陷入无效试错”，或明确标注为作者概括而非论文原话。
- [minor] `src/content/handbook/agents/found/limits/error-compound.md:173,179` — 伪代码第 11 行 `rollback(ckpt)` 只写了调用，未恢复 `step`/`ctx`/`retries`（`ckpt` 仅 `snapshot(state, ctx)`）；第 17 行“连续 W 步无进展”使用了未定义的 `W` 与无进展计数器。→ 建议写成 `state, ctx, step <- rollback(ckpt)`，并在循环前初始化 `no_progress <- 0`、给出更新与重置规则。
- 其余未发现需修复问题。亮点：乘积衰减、检测/恢复 $p_{\text{eff}}=p+(1-p)dr$、污染模型 $q_{\text{poison}}=(1-p)(1-d)a$、检查点工作量 $W(L)=N/p^L+(N/L)c$ 的推导与六组算例全部复算正确（$L=3$ 最优 133.30 步当量、验证器接受正确率 0.9945/0.9741 等）；MAST 三类 14 模式与单 Agent 映射、恢复率定义和评测要素清楚。

### agt.found.limits.loops-drift 循环、目标漂移与投机

- [minor] `src/content/handbook/agents/found/limits/loops-drift.md:172,177` — 伪代码第 12 行使用 `retry < R_max`、第 17 行使用“检查次数 ≥ K”，但循环前只初始化了 `seen/no_progress/step`，没有初始化/递增 `retry` 与外部检查计数。→ 建议补充 `retry <- 0; checks <- 0`，在重试与外部检查分支递增，并在成功推进后按设计重置。
- 其余未发现需修复问题。亮点：状态—动作哈希与无进展窗口误报（0.7^8=5.76%、0.7^5=16.81%）、生日悖论估算（125/1,253 步）、约束违反累积（63.6%/22.2%）、上下文份额（2.4%/1.0%）、活锁 $P_{\text{succ}}(K)$ 与期望检查次数（7.21/11.03）、放弃后验阈值（$q_4=0.2$、期望尝试 2.3、成功率 0.75）与投机阈值 $s^*=0.62$ 全部复算正确；把“合法轮询”和“无进展循环”分开、对 livelock-2026/plan-commitment-2026 只作失败类型引用而不引用具体定理，边界诚实。

### agt.found.limits.tool-misuse 工具误用与过度权限

- [major] `src/content/handbook/agents/found/limits/tool-misuse.md:50,88,207,210,233`（以及 `limits.md:68,90`） — 正文将 [ToolPrivBench](source:toolpriv-2026) 标为“预印本，2026”，第 207 行并称“本单元绑定的两项来源证据类型不同”，第 210 行称“作为较新的预印本”。核验：当前 `sources.json` 中 `toolpriv-2026` 已为 `venue: Findings of EMNLP 2026`、`note: 同行评议（Findings of EMNLP 2026）`。→ 建议第 50/88/210/233 行改为“同行评议（Findings of EMNLP 2026）”，第 207 行改为“两项来源均为同行评议（ICLR 2024 / Findings of EMNLP 2026），但方法性质不同，需要分别标注”，第 210 行“作为较新的预印本”改为“作为较新的同行评议工作（Findings）”。
- 其余未发现需修复问题。亮点：schema 不匹配 $1-q^k$ 与期望尝试（$k=5,q=0.98$ 得 0.0961/1.106；$q=0.95$ 得 0.2262/1.292；$k=3$ 得 0.1426/1.166）、过度权限阈值 $\pi_H<(p_H-p_L)/h$、注入 $\alpha\beta\gamma$ 期望损失（1,200→50→0）、审批成本（100 分钟 vs 33.3 小时）与 6 对读—发组合（5.9%）全部复算正确；最小权限、参数校验、沙箱、审批四层作用与残余风险写得清楚。

### agt.found.limits.context-rot 上下文退化与长上下文失效

- [major] `src/content/handbook/agents/found/limits/context-rot.md:100,208`（以及 `:23,:238` 的“四类能力”表述） — 原文称 [MemoryAgentBench](source:memoryagentbench-2025) 区分“准确检索（accurate retrieval）、测试时学习（test-time learning）、长程理解（long-range understanding）、**冲突消解（conflict resolution）**”，并称“冲突消解也具挑战性”。核验：当前 `sources.json` 的 `memoryagentbench-2025` 说明为“准确检索、测试时学习、长程理解与**选择性遗忘**四类能力”；arXiv:2507.05257v4 摘要写的是 “accurate retrieval, test-time learning, long-range understanding, and selective forgetting”（v1 曾用 conflict resolution，v3/v4 改为 selective forgetting；v4 的 SF 数据集为 FactConsolidation 事实冲突更新任务）。→ 建议正文改为“选择性遗忘（selective forgetting，以 FactConsolidation 评测事实冲突更新）”，或明确注明 v1/v3-v4 术语变化；“测试时学习与长程理解表现较弱”的结论可保留。
- [minor] `src/content/handbook/agents/found/limits/context-rot.md:5,17,20,72,83,170,207,218,238`（以及 `limits.md:90`） — 正文多处将 Context Rot 概括为“非单调退化”。核验：Chroma Research 报告原文措辞是 “model performance degrades as input length increases, often in surprising and **non-uniform** ways”，并强调干扰项/任务结构导致非均匀影响；报告 HTML 中未出现 “monotonic/non-monotonic” 字样。若报告图表确有非单调曲线，可保留；否则建议改为“非均匀退化（部分任务/模型呈非单调）”，并注明是 keypoint 概括。**需主代理复核报告图表。**
- 其余未发现需修复问题。亮点：位置权重 $w(p)=e^{-\lambda p}+e^{-\lambda(1-p)}$ 与 $\cosh(\lambda/2)$ 推导、注意力稀释 $1/(1+Ke^{s_d-s_r})$（9.09%/0.99%/42.49%/6.88%）、污染累积（33.2%→92.2%，15 步 26.1%→85.3%）、压缩盈亏平衡 $\rho^*=p_{\text{long}}/p_{\text{short}}=0.667$、记忆复合成功率 $R(k)(1-\eta)$（0.68/0.644/0.765）全部复算正确；Lost in the Middle（同行评议 TACL 2024）、Context Rot（技术报告）、MemoryAgentBench（预印本）、记忆综述（ACM TOIS 2025）的证据类型区分清楚。

### agt.found.limits.theory-eval 理论边界与评估困难

- [blocker] `src/content/handbook/agents/found/limits/theory-eval.md:167,242` — 原文：“规模从 40 增到 50，时间从 18.3 分钟增到 13.0 天（约 1,028 倍）”“规模增加 10，时间增约 1,028 倍”。复算：$2^{50}/2^{40}=2^{10}=1{,}024$；按正文自身数字 13.0 天/18.3 分钟 $=18{,}720/18.3\approx1{,}023$，312.8 h/0.305 h≈1,026；正确值为 **1,024 倍**。→ 两处均改为“约 1,024 倍（$2^{10}$）”。
- [major] `src/content/handbook/agents/found/limits/theory-eval.md:54,108,110,181,188,211,225,229,239,254`（以及 `limits.md:90`） — 正文将 [The Illusion of Thinking](source:illusion-thinking-2025) 标为“预印本，2025”，第 108 行标题为“一个有争议的预印本结论”，第 181 行称“有争议的预印本经验主张”，第 188 行表为“预印本（2025），有争议”，第 211 行称“该文是预印本”，第 225 行称“四项来源均为**预印本**（其中一篇是预印本评论）”，第 239 行称“Illusion of Thinking 是预印本的经验研究”。核验：当前 `sources.json` 已为 `venue: NeurIPS 2025`、`note: 同行评议（NeurIPS 2025）`；arXiv:2506.06941 的 comments 明确写 “NeurIPS 2025. camera-ready version + additional discussion in the appendix”。评论 2506.09250v2 仍是预印本。→ 建议将上述标签改为“同行评议（NeurIPS 2025）”，保留“结论有争议、评论质疑、不能写成定论”的表述；第 225 行改为“本单元四项来源中，Illusion of Thinking 为 NeurIPS 2025 同行评议论文（有预印本评论质疑），AI Agents That Matter 与评论为预印本；METR 见下”。
- [major] `src/content/handbook/agents/found/limits/theory-eval.md:54,96,187,228,253`（以及 `error-compound.md:60,91,281,306`、`limits.md:68,90`） — 正文将 [METR 的任务时域研究](source:metr-horizon-2025) 标为“预印本，2025”。核验：`sources.json` 仍写 `venue: arXiv`、`note: 预印本`，但 arXiv:2503.14499 的 journal reference 为 **NeurIPS 2025**。→ 建议主代理复核并更新 `sources.json`，同步修改正文为“同行评议（NeurIPS 2025）”；保留“时域指标依赖 harness、成本、任务分布与拟合方法”的限定。
- [minor] `src/content/handbook/agents/found/limits/theory-eval.md:110` — 原文称“还观察到模型的推理努力（例如生成长度）随复杂度增加而下降”。核验：Illusion of Thinking 摘要的表述是 “their reasoning effort increases with problem complexity up to a point, then declines despite having remaining token budget”，即**先随复杂度上升、到拐点后下降**。→ 建议改为“推理努力先随复杂度上升，超过拐点后即使仍有 token 预算也下降”。
- 其余未发现需修复问题。亮点：可计算性/复杂度/有限状态三层边界的区分、$2^{40}/2^{50}$ 时间账本（除 1,028 外均正确）、$C_{\text{success}}=C_{\text{run}}/p$ 与重试期望成本、可靠性 $p^k$、污染模型 $\hat p_{\text{obs}}=c+(1-c)p_{\text{true}}$、$T_{50}$ 推导与 8 小时任务 0.80%/9.02%、样本量 385/97/392 与置信区间半宽 0.098 全部复算正确；“理论边界/经验现象/因果解释”三分与 Illusion 评论并列的做法很有教学价值。

## 3. 主题页发现

### agt.found.world 主题页（`src/content/handbook/agents/found/world.md`）

- 图示：内联 SVG 结构合法（XML 解析通过），`role="img"`、`aria-labelledby`、`<title>`/`<desc>` 齐全；四个单元框与正文单元标题一致，箭头表达 1→2、1→3、2→4、3→4 的依赖关系；`<figcaption>` 为纯文本，无 Markdown/公式。
- 导航与结构：含模块问题与学习目标、知识树（表 + 图）、技术演进主线、先修/关联/岗位、学习路线 A/B/C、四类学习成果、研究前沿与开放问题、单元阅读顺序与检查方式；链接本主题全部 4 个 `unit:`，并链接 `topic:`/`branch:`/`path:`/`story:` 与来源；不是单元摘要拼接。
- 证据与来源：正文中的证据类型（World Models/DreamerV3/Genie/Dreamer 4/Cosmos/V-JEPA 2/ALFWorld/WebShop/WebArena/OSWorld/τ-bench）与当前 `sources.json` 一致；15 个 `source:` 链接均可解析。
- [nit] 篇幅 10,514 非空白字符，高于 content-brief 对主题页 3,000–6,000 的目标（硬下限 2,500 已满足）；与同域其他主题页普遍偏长的现状一致，建议主代理统一决定是否压缩，而非单方面删减综合内容。

### agt.found.limits 主题页（`src/content/handbook/agents/found/limits.md`）

- [major] `src/content/handbook/agents/found/limits.md:68,90` — 主题页仍把 [METR](source:metr-horizon-2025)、[Illusion of Thinking](source:illusion-thinking-2025)、[ToolPrivBench](source:toolpriv-2026) 标为“预印本”（第 68 行含 METR、ToolPriv；第 90 行含 METR、ToolPriv、Illusion）。按当前 `sources.json`：`illusion-thinking-2025` 与 `toolpriv-2026` 已为同行评议（NeurIPS 2025 / Findings of EMNLP 2026）；METR 的 arXiv journal reference 为 NeurIPS 2025（`sources.json` 待更新）。→ 建议与单元页同步修正，保留“Illusion 结论有争议、METR 指标依赖 harness/成本/任务分布”的限定。
- [minor] `src/content/handbook/agents/found/limits.md:90` — “Context Rot（技术报告，2025）报告非单调退化”与报告原文 “surprising and non-uniform ways” 不完全一致，建议改为“非均匀退化（部分任务非单调）”或注明是 keypoint 概括（需复核报告图表）。
- 图示：内联 SVG 合法，五个单元框与箭头 1→2→3→4→5、底部“长程可靠性 = 单步可靠性 × 错误恢复 × 过程控制 × 上下文利用 × 评估口径”横条与正文一致；`role="img"`、`title`/`desc`、纯文本 figcaption 齐全。
- 导航与结构：含模块问题、五单元知识树（表 + 图）、技术演进主线、先修/关联/岗位、路线 A/B/C、五类可观察成果、研究前沿与开放问题、阅读顺序与检查方式；链接全部 5 个单元及 `topic:`/`branch:`/`path:`/`story:` 与来源；不是单元摘要拼接。
- [nit] 篇幅 8,701 非空白字符，高于主题页 3,000–6,000 的目标（硬下限满足）；与同域现状一致。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| agt.found.world.model-rollout | 无 | 无 | 边界清楚（表示/生成→latent-generative，LLM 隐式模型→model-based-llm，RL 训练→core.rl.agentic）；仅伪代码 `s_hat_1` 未定义（minor） |
| agt.found.world.latent-generative | 无 | 无 | 边界清楚（规划/误差→model-rollout，视频生成/扩散→core.mm.video/core.arch.diffusion）；“三步”实列四步（minor） |
| agt.found.world.env-interface | 无 | 无 | 边界清楚（视觉 grounding/浏览器自动化→agt.harness.computer，评测方法→ev.eval）；置信区间表述与 `pass@1` 记号（minor） |
| agt.found.world.model-based-llm | 无 | 无 | 边界清楚（POMDP→decision.mdp-pomdp，校准→decision.calibration，重规划→planning.replan，权限/验证→agt.harness.*）；伪代码控制流（minor） |
| agt.found.limits.error-compound | 无 | 无 | 与 theory-eval 重复 T50 推导与算例（major）；与 context-rot 的“错误写入上下文/污染”模型缺少交叉引用（minor）；Plan-and-Act/METR 证据标签（major） |
| agt.found.limits.loops-drift | 无 | 无 | 边界清楚（重规划期望成本→planning.replan，运行时预算/状态机→agt.harness.loop，恢复→agt.harness.recovery）；伪代码变量初始化（minor） |
| agt.found.limits.tool-misuse | 无 | 无 | 边界清楚（schema/调用解析→agt.harness.tools，权限/审批/注入防御→agt.harness.permissions，沙箱→agt.infra）；ToolPrivBench 证据标签（major） |
| agt.found.limits.context-rot | 无 | 无 | 边界清楚（上下文预算/压缩/工件→agt.harness.context，记忆写入/冲突→agt.found.memory）；MemoryAgentBench 四类名称（major）；Context Rot“非单调”措辞（minor）；与 error-compound 污染模型缺少交叉引用（minor） |
| agt.found.limits.theory-eval | 无 | 无 | 与 error-compound 重复 T50（major）；Illusion/METR 证据标签（major）；1,028→1,024（blocker）；推理努力描述（minor） |

补充说明：
- 9 个单元对 `agents.json` 中各自 4–5 条 keypoints 均做了实质覆盖（不是关键词点缀）：每条 keypoint 都能对应到定义/推导/算例/伪代码/误区或边界段落。九类认知要素（问题动机、定义假设、推导机制、手算示例、对比权衡、边界反例、前沿、自测、来源）全部实质具备；误区 6–8 条、自测 4–5 题且均有可核对答案要点。
- 主题页均链接本主题全部单元；`world` 4 个单元与 `limits` 5 个单元的顺序、标题、frontmatter `order` 与 `agents.json` 一致；所有 `source:`/`unit:`/`topic:`/`branch:`/`path:`/`story:` 链接可解析。
- 数据绑定提示（nit）：`agents.json` 的 `env-interface` 单元 `sources` 未列 `webarena-2023`（正文与 summary 使用）、`model-based-llm` 未列 `react-2022`、`latent-generative` 未列 `dreamerv3-2023`；这些来源均存在于 `sources.json`，不影响正文链接，但若要求“正文来源 ⊆ 单元绑定来源”，建议主代理补列。

## 5. 门禁输出

- `node scripts/check-agents-topic.mjs agt.found.world`：**count = 0**，`problems = []`；5 个文件（4 单元 + 主题），全部 `problems=0`：
  - `agt.found.world.env-interface`：chars=18,364，cjk=9,224，formulas=123，tables=40，codeBlocks=1，sourceLinks=25，internalLinks=17
  - `agt.found.world.latent-generative`：chars=19,228，cjk=9,652，formulas=163，tables=22，codeBlocks=1，sourceLinks=18，internalLinks=15
  - `agt.found.world.model-based-llm`：chars=19,539，cjk=10,174，formulas=151，tables=35，codeBlocks=1，sourceLinks=17，internalLinks=35
  - `agt.found.world.model-rollout`：chars=16,372，cjk=8,111，formulas=181，tables=39，codeBlocks=1，sourceLinks=9，internalLinks=15
  - `agt.found.world`（主题）：chars=10,514，cjk=4,383，formulas=4，tables=6，codeBlocks=0，sourceLinks=15，internalLinks=46
- `node scripts/check-agents-topic.mjs agt.found.limits`：**count = 0**，`problems = []`；6 个文件（5 单元 + 主题），全部 `problems=0`：
  - `agt.found.limits.context-rot`：chars=16,343，cjk=8,159，formulas=166，tables=26，codeBlocks=1，sourceLinks=17，internalLinks=22
  - `agt.found.limits.error-compound`：chars=16,977，cjk=8,783，formulas=246，tables=32，codeBlocks=1，sourceLinks=15，internalLinks=23
  - `agt.found.limits.loops-drift`：chars=16,985，cjk=8,662，formulas=235，tables=29，codeBlocks=1，sourceLinks=10，internalLinks=22
  - `agt.found.limits.theory-eval`：chars=17,418，cjk=9,050，formulas=219，tables=32，codeBlocks=1，sourceLinks=18，internalLinks=19
  - `agt.found.limits.tool-misuse`：chars=15,715，cjk=8,551，formulas=154，tables=27，codeBlocks=1，sourceLinks=9，internalLinks=21
  - `agt.found.limits`（主题）：chars=8,701，cjk=3,855，formulas=8，tables=7，codeBlocks=0，sourceLinks=24，internalLinks=40
- `node scripts/agents-audit.mjs` 的交叉重复检查：本批 9 个单元未出现在 exact-paragraph duplicate 或 top overlap pairs 中；仅存在“以下数值均为教学示意……”等模板句的短重叠。注意：`error-compound` 与 `theory-eval` 的 T50 重复主要由公式与短句构成，未被 28-char prose shingle 检查捕获，仍需按 §2/§6 人工处理。
- 门禁脚本不检查“证据类型标签与 `sources.json` 的一致性”，因此 §2 的 evidence-label majors 均通过了 `count=0` 门禁，需要人工修复。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/agents/found/limits/theory-eval.md:167,242` — “1,028 倍”应为“1,024 倍”（$2^{10}$；按正文 13.0 天/18.3 分钟≈1,023）— 两处改为“约 1,024 倍（$2^{10}$）”。
2. [major] `src/content/handbook/agents/found/limits/theory-eval.md:54,108,110,181,188,211,225,229,239,254` 与 `src/content/handbook/agents/found/limits.md:90` — Illusion of Thinking 现为 NeurIPS 2025 同行评议（`sources.json` 已更新，arXiv comment 确认），正文仍写“预印本”，且第 225 行“四项来源均为预印本”不成立 — 改为“同行评议（NeurIPS 2025）”，保留“有争议/评论质疑（评论为预印本）”。
3. [major] `src/content/handbook/agents/found/limits/error-compound.md:150,278,283,308` — Plan-and-Act 现为 ICML 2025 同行评议（`sources.json` 已更新，arXiv journal ref 确认），正文仍写“预印本”，第 278 行集体判断不成立 — 改为“同行评议（ICML 2025）”，并重写第 278 行。
4. [major] `src/content/handbook/agents/found/limits/tool-misuse.md:50,88,207,210,233` 与 `src/content/handbook/agents/found/limits.md:68,90` — ToolPrivBench 现为 Findings of EMNLP 2026 同行评议（`sources.json` 已更新），正文仍写“预印本”，第 207 行“两项来源证据类型不同”不成立 — 改为“同行评议（Findings of EMNLP 2026）”，调整第 207/210 行。
5. [major] `src/content/handbook/agents/found/limits/error-compound.md:60,91,281,306`、`theory-eval.md:54,96,187,228,253`、`limits.md:68,90` — METR 的 arXiv 页面 journal reference 为 NeurIPS 2025，但 `sources.json` 仍写预印本，正文随 `sources.json` 写“预印本” — 需主代理复核并更新 `sources.json` 与上述正文为“同行评议（NeurIPS 2025）”，保留 harness/成本/任务分布限定。
6. [major] `error-compound.md:87-91,236` 与 `theory-eval.md:96-104,175` — T50 推导与同一组数值算例（68.97/138.28 分钟、0.80%/9.02%）在两单元重复，违反边界声明 — 完整推导与算例保留在 `theory-eval`；`error-compound` 删除重复段与算例六，改为指向 `theory-eval` 的一句话，并同步符号表与第 281 行。
7. [major] `src/content/handbook/agents/found/limits/context-rot.md:100,208`（及 `:23,:238`） — MemoryAgentBench v4/当前 `sources.json` 第四类能力为“选择性遗忘（selective forgetting）”，正文写 v1 旧称“冲突消解（conflict resolution）” — 改为“选择性遗忘（selective forgetting，以 FactConsolidation 评测事实冲突更新）”，或明确注明 v1/v3-v4 术语变化。
8. [minor] `src/content/handbook/agents/found/world/model-rollout.md:185` — 伪代码 `s_hat_1` 未定义 — 在选中 `a0` 后记录 `s_hat_1 <- T_hat(s0, a0)`，或在候选评估时保存首步预测。
9. [minor] `src/content/handbook/agents/found/world/model-based-llm.md:186-187,194` — 幂等命中 `return 已有结果` 会结束整条 Agent 循环；`idem_key`/`retry` 未初始化 — 循环前 `idem_key <- 空; retry <- 0`；命中时 `o <- 已有结果` 并继续比对/更新。
10. [minor] `src/content/handbook/agents/found/world/latent-generative.md:120-125` — “三步”实列四项（收集数据、V、M、C） — 改为“四步（或三个组件 V/M/C 加数据收集）”。
11. [minor] `src/content/handbook/agents/found/world/env-interface.md:47,55,144,273` — 置信区间“越宽”表述不准确；`pass@1`/`pass^1` 混用；“pass^1 只测单次最好表现”不准确 — 按 §2 修改。
12. [minor] `src/content/handbook/agents/found/limits/error-compound.md:148,173,179` — ToolMaze 四阶段描述超出摘要；伪代码回滚未恢复 `step`/`ctx`/`retries`、无进展计数未定义 — 按摘要改写；补全回滚与计数。
13. [minor] `src/content/handbook/agents/found/limits/loops-drift.md:172,177` — `retry` 与外部检查次数未初始化/递增 — 补 `retry <- 0; checks <- 0` 及更新逻辑。
14. [minor] `src/content/handbook/agents/found/limits/theory-eval.md:110` — “推理努力随复杂度增加而下降”应为“先升、到拐点后下降” — 按摘要修正。
15. [minor] `src/content/handbook/agents/found/limits/context-rot.md:5,17,20,72,83,170,207,218,238` 与 `limits.md:90` — Context Rot 原文为 “surprising and non-uniform”，正文多处写“非单调” — 改为“非均匀退化（部分任务非单调）”或注明是 keypoint 概括；需主代理复核报告图表。
16. [minor] `error-compound.md:95-103` 与 `context-rot.md:85-96` — 两单元都建模“错误写入上下文/污染”但未互相引用 — 在任一处加一句交叉引用，避免读者误以为是同一模型或漏掉联系。
17. [nit] 主题页（10,514/8,701 非空白字符）与单元页（15,715–19,539）均高于 content-brief 的目标上限（主题 3,000–6,000；单元 7,000–11,000），但硬下限满足且与同域其他主题一致 — 建议主代理统一评估是否压缩。
18. [nit] `agents.json` 中 `env-interface` 单元 `sources` 未列 `webarena-2023`、`model-based-llm` 未列 `react-2022`、`latent-generative` 未列 `dreamerv3-2023` — 这些来源均存在于 `sources.json`；若要求正文来源严格绑定到单元 `sources`，建议补列。

## 7. 亮点与总体判断

- **推导与算例质量高**：world 四单元的 Lipschitz 复合误差上界、短视野 $H^*$ 权衡、ELBO/MDN 似然、pass^k/Jensen、置信区间与 token/VM 成本、贝叶斯信念更新与错误检测/预测开销账本；limits 五单元的乘积衰减、检测恢复 $p_{\text{eff}}$、检查点 $W(L)$、验证器接受正确率、无进展窗口、活锁期望检查次数、放弃后验阈值、投机阈值、位置权重/注意力稀释、污染累积、压缩盈亏平衡、样本量/功效、污染模型与 $T_{50}$ 全部经 node/python3 复算，除 §6 第 1 条 1,028 外均与正文一致。
- **边界与证据意识好**：各单元明确“本单元不重复 X，见 Y”，把 POMDP、重规划、权限/恢复、RL 训练、记忆写入、上下文工程等跨域内容划归相邻主题；对预印本/技术报告/同行评议的限定（如 Context Rot 非同行评议、Illusion 争议、Dreamer 4 离线设定、V-JEPA 2 实验室抓放、ToolEmu 模拟器偏差）写得克制，没有把厂商或单篇预印本最佳结果写成普适定律。
- **主题页综合到位**：两个主题页都有知识树（表 + SVG）、演进主线、先修/关联/岗位、学习路线 A/B/C、可观察成果、前沿开放问题与检查方式，链接全部单元与跨域主题；不是单元摘要拼接。SVG 结构合法、figcaption 纯文本、无 H1/占位语/公式标题。
- **总体判断**：两个主题均建议 **Pass with fixes**（无 Fail）。主要残余风险集中在“来源元数据更新后正文标签未同步”（Illusion/Plan-and-Act/ToolPriv/METR）与 `error-compound`/`theory-eval` 的 T50 重复；这些均为局部可修复项，不影响整体知识体系与推导的正确性。修复 §6 第 1–7 条（blocker + majors）后即可验收；其余 minors/nits 建议随主代理统一清理。
- **复核限制**：`memoryagentbench-2025` 的 v1/v3-v4 差异通过 arXiv 摘要页确认（v1 用 conflict resolution，v3/v4 用 selective forgetting）；`metr-horizon-2025` 的 venue 来自 arXiv 页面 journal reference；`toolpriv-2026` 的 Findings of EMNLP 2026 来自当前 `sources.json`（arXiv 摘要页未显示该 venue，**需主代理复核**）。`Context Rot` 的“非单调”措辞未逐图核对报告图表，标注为**需主代理复核**。

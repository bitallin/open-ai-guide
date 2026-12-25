# 决策理论、不确定性与风险 / 反思、自我修正与元认知（agt.found.decision / agt.found.reflection）独立复核报告

- 复核日期：2026-12-25
- 复核范围：`agt.found.decision` 与 `agt.found.reflection` 两个主题页及全部 10 个单元页（decision 5 + reflection 5），共 12 个文件
- 复核方法：完整通读 + 自动门禁（`node scripts/check-agents-topic.mjs` 两主题）+ 数值复算（node/python3，全部手算示例逐条复算）+ 来源元数据核对（`sources.json`，并用 arXiv API、Crossref、TMLR/ICML/ICLR/NeurIPS 官方列表核对标题、年份、venue、comment/journal_ref；2026-12-25）
- 统计：单元页 10 个；非空白字符约 157,236（单元页 142,514 + 主题页 14,722）；汉字约 75,875（单元页 70,345 + 主题页 5,530）

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| agt.found.decision | 主题页 | Pass with fixes | 5 个来源证据等级误标（major）：Agentic RL survey（TMLR 2026）、AbstentionBench（NeurIPS 2025）、AI Agents That Matter（TMLR 2025）、ToolPrivBench（Findings of EMNLP 2026）、Uncertainty UQ（Neural Networks 2027）；`uncertainty-2019` 期刊年份 2019 应为 2021（major）；单元 2 阅读顺序误写“干跑场景”（minor）；“上下文作为状态还是显式信念作为状态没有统一答案”与被引综述形式化不一致（minor）；篇幅超目标（nit） |
| agt.found.decision | agt.found.decision.mdp-pomdp | Pass with fixes | Agentic RL survey / AI Agents That Matter 证据等级误标（major）；粒子滤波“估计方差 1/√N”量级错误（minor）；$R(s,a)$ 与 $R(s,a,s')$ 混用（minor）；Agentic RL 写法“不统一”缺来源（minor）；PSPACE-hard 归属需复核（nit）；伪代码 $V_{h-1}$ 未定义 $h$（nit） |
| agt.found.decision | agt.found.decision.utility-bayes | Pass with fixes | EVSI/EVPI 不等式链中间项不成式、第二步解释与等号条件写反（major）；AbstentionBench / AI Agents That Matter 证据等级误标（major）；开篇把 A 的整体准确率与 B 的已答准确率直接比较（minor） |
| agt.found.decision | agt.found.decision.uncertainty | Pass with fixes | AbstentionBench（NeurIPS 2025）、Uncertainty UQ（Neural Networks 2027）证据等级误标（major）；uncertainty-2019 期刊年份 2021 误写为 2019（major）；语义熵定义未链接 Farquhar Nature 2024 原始来源（minor） |
| agt.found.decision | agt.found.decision.risk-llm | Pass with fixes | AbstentionBench（NeurIPS 2025）、ToolPrivBench（Findings of EMNLP 2026）证据等级误标（major）；Goal Misgeneralization 被窄化为“强化学习环境”（minor） |
| agt.found.decision | agt.found.decision.calibration | Pass with fixes | AbstentionBench / AI Agents That Matter / ToolPrivBench / Uncertainty UQ 证据等级误标（major）；伪代码异常路径 coverage=0 时“提高 τ”方向写反（minor）；语义熵定义未链接 Farquhar Nature 2024（minor） |
| agt.found.reflection | 主题页 | Pass with fixes | AbstentionBench（NeurIPS 2025）、Voyager（TMLR 2024）证据等级误标（major）；2024 年时间线混入 2023 预印本/2025 会议（nit）；SVG 虚线连接位置（nit）；篇幅超目标（nit） |
| agt.found.reflection | agt.found.reflection.self-refine | Pass with fixes | 自测答案二次项系数少乘 2（minor）；成本表“每任务成本”与“每 1000 任务新增正确数”口径混用（minor）；伪代码验证器失败/超时未更新 best 且未标记未验证（minor）；CriticGPT 动机表述过强（nit） |
| agt.found.reflection | agt.found.reflection.reflexion | Pass with fixes | 伪代码反思为空/重复时 `continue` 跳过预算检查（minor）；其余干净 |
| agt.found.reflection | agt.found.reflection.meta-cognition | Pass with fixes | AbstentionBench（NeurIPS 2025）证据等级误标（major）；其余干净 |
| agt.found.reflection | agt.found.reflection.experience | Pass with fixes | Voyager（TMLR 2024）证据等级误标（major）；其余干净 |
| agt.found.reflection | agt.found.reflection.limits | Pass with fixes | “自然语言模型错误”系 naturally occurring LLM errors 误译（minor）；The Illusion of Thinking 原文未链接 `source:illusion-thinking-2025`（minor）；其余干净 |

## 2. 逐单元发现

### agt.found.decision.mdp-pomdp MDP、POMDP 与信念状态

- [major] `src/content/handbook/agents/found/decision/mdp-pomdp.md:186,288,312`（以及 `src/content/handbook/agents/found/decision.md:64,80`） — 原文：“（预印本综述，arXiv 2025）”“：预印本综述（arXiv，2025）”。核验：arXiv:2509.02547 的 comment 明确写 “Published on Transactions on Machine Learning Research: https://openreview.net/forum?id=RY19y2RI1O”，TMLR 官方论文列表也列出该综述（January 2026）；它是同行评议期刊综述，不是预印本。→ 建议主代理更新 `sources.json` 的 `agentic-rl-survey-2025`（venue: TMLR 2026；note: 同行评议期刊综述（TMLR 2026；arXiv 2025）），正文统一改为“同行评议期刊综述（TMLR 2026；arXiv 2025）”；全部出现位置见 §6 第 2 条。
- [major] `src/content/handbook/agents/found/decision/mdp-pomdp.md:288,313`（以及 `utility-bayes.md:148,276,300`、`calibration.md:137,260,285`、`decision.md:64,80`） — 原文：“（预印本，2024）”“：预印本（arXiv，2024）”。核验：TMLR 官方论文列表列出 “AI Agents That Matter”（June 2025），是同行评议期刊论文。→ 建议更新 `sources.json` 的 `agents-matter-2024`（venue: TMLR 2025；note: 同行评议期刊（TMLR 2025；arXiv 2024））与全部正文标签；见 §6 第 4 条。
- [minor] `src/content/handbook/agents/found/decision/mdp-pomdp.md:178` — 原文：“每步复杂度 $O(N)$，估计方差通常随 $N$ 以 $1/\sqrt{N}$ 量级下降”。核验：Monte Carlo 估计的标准差/误差以 $1/\sqrt{N}$ 下降，估计方差以 $1/N$ 下降；“估计方差……以 $1/\sqrt{N}$”把标准差与方差混用。→ 建议改为“估计误差（标准差）通常随 $N$ 以 $1/\sqrt{N}$ 量级下降，估计方差以 $1/N$ 下降”。
- [minor] `src/content/handbook/agents/found/decision/mdp-pomdp.md:186`（以及 `src/content/handbook/agents/found/decision.md:80`） — 原文：“不同工作对‘把上下文当 MDP 状态’还是‘把隐藏环境当 POMDP 状态’的写法并不统一”。核验：所引综述摘要明确把 LLM-RL 的单步 MDP 与 Agentic RL 的时序扩展 POMDP 对比（“contrasting the degenerate single-step Markov Decision Processes (MDPs) of LLM-RL with the temporally extended, partially observable Markov decision processes (POMDPs) that define Agentic RL”），并未呈现“写法不统一”；该句没有来源支撑。→ 建议改为“该综述把 Agentic RL 形式化为 POMDP（隐藏环境为状态、上下文/历史为观测）；部分实现把上下文直接当状态，具体表述需回到原文”，并把主题页第 80 行“没有统一答案”一并收紧。
- [minor] `src/content/handbook/agents/found/decision/mdp-pomdp.md:31,69` — 原文：定义写 $R(s,a)$ 为即时奖励（第 31 行），Bellman 方程却用 $R(s,a,s')$（第 69 行），第 131/150 行又回到 $R(s,a)$。核验：两种约定都常见，但同一单元混用会让读者误以为有两个奖励函数。→ 建议统一为 $R(s,a)$，或在定义处注明“若奖励依赖下一状态则写 $R(s,a,s')$，本文默认 $R(s,a)$”。
- [nit] `src/content/handbook/agents/found/decision/mdp-pomdp.md:159` — 原文：“一般有限视野 POMDP 的精确规划是 PSPACE-hard 的经典结果（Kaelbling 等 1998 的论文将其作为背景引用）”。核验：结论本身是标准结果（Papadimitriou & Tsitsiklis 1987），但我未取得 Elsevier 全文核对 Kaelbling 1998 是否原句引用，**需主代理复核**；建议直接引 Papadimitriou & Tsitsiklis (1987) 或删去括号内的归属。
- [nit] `src/content/handbook/agents/found/decision/mdp-pomdp.md:201` — 伪代码第 4 行使用 $V_{h-1}$，但输入只定义视野 $H$，未定义 $h$。→ 建议改为 $V_{H-1}$ 或在输入/注释中说明当前深度 $h$。
- 其余未发现需修复问题。亮点：Bellman 压缩映射误差界、信念更新与 alpha 向量备份上界推导完整；两状态值迭代表（1.0000/0.4500/…，精确解 1.8462/0.3077）与 alpha 向量增长（2→8→128→32,768→2,147,483,648）全部复算正确；Q-MDP 反例（0.51−49=−48.49）与“上下文只是近似信念”的边界清楚。

### agt.found.decision.utility-bayes 效用、风险与贝叶斯决策

- [major] `src/content/handbook/agents/found/decision/utility-bayes.md:126,129` — 原文第 126 行：“$V_{\text{sig}}=\sum_y p(y)\max_a\sum_\theta p(\theta\mid y)u(a,\theta)\ge\sum_y p(y)\max_a\text{（同一个 }a\text{ 的期望）}\ge V_0$”；第 129 行：“第二步是因为 $V_0$ 是某个固定动作的期望，而取期望后再取最大不小于先取最大再取期望。……等号成立当且仅当信息能改变最优动作；若信号无论结果如何都不改变最优动作，$\mathrm{EVSI}=0$。”核验：正确链为 $V_{\text{sig}}=\sum_y p(y)\max_a E[u(a,\theta)\mid y]\ge\max_a\sum_y p(y)E[u(a,\theta)\mid y]=V_0$；第 126 行中间项“$\sum_y p(y)\max_a$（同一个 $a$ 的期望）”不是合法表达式。第 129 行把 $\max_a E[u]\le E[\max_a u]$ 说成“取期望后再取最大不小于先取最大再取期望”，方向写反（应为 $V_0\le V_{\text{sig}}$）。等号条件也写反：$\mathrm{EVSI}=0$ 当且仅当信号无论结果如何都不改变最优动作，$\mathrm{EVSI}>0$ 当且仅当存在 $y$ 使最优动作改变；该句与紧随其后的正确句子自相矛盾。→ 建议整段改写为：“$V_{\text{sig}}=\sum_y p(y)\max_a E[u\mid y]\ge\max_a\sum_y p(y)E[u\mid y]=V_0$，因为对每个 $y$ 分别取最大不小于所有 $y$ 共用同一个动作（等价地 $\max_a E[u]\le E[\max_a u]$）。$\mathrm{EVSI}=0$ 当且仅当信号不改变最优动作；$\mathrm{EVSI}>0$ 当且仅当存在 $y$ 使最优动作改变。”
- [major] `src/content/handbook/agents/found/decision/utility-bayes.md:276,299` — 原文：“（预印本，2025）”“：预印本（arXiv，2025）”（AbstentionBench）。核验：Crossref DOI 10.52202/085713-5729，容器 “Advances in Neural Information Processing Systems 38”（2025），页码 190800–190850，作者 Kirichenko、Ibrahim、Chaudhuri、Bell，为 NeurIPS 2025 同行评议论文。→ 建议更新 `sources.json` 与全部正文标签；全部出现位置见 §6 第 3 条。
- [major] `src/content/handbook/agents/found/decision/utility-bayes.md:148,276,300` — 原文：“（预印本，2024）”“：预印本（arXiv，2024）”（AI Agents That Matter）。核验同上：TMLR June 2025 同行评议期刊论文。→ 按 §6 第 4 条统一修正。
- [minor] `src/content/handbook/agents/found/decision/utility-bayes.md:13` — 原文：“配置 A 回答所有请求，准确率 70%；配置 B 只在有把握时回答，已答样本准确率 90%，但弃答率 40%。只看‘准确率’会选 B”。核验：B 若答 60%、已答准确率 90%，其整体准确率为 $0.60\times0.90=0.54$；把 A 的整体准确率 70% 与 B 的已答准确率 90% 直接比较是口径不一致。→ 建议明确两者都按“已答准确率（选择性准确率）”比较，并补一句“B 的整体准确率约 54%，覆盖率 60%”，避免读者用整体准确率反驳。
- 其余未发现需修复问题。亮点：Jensen 不等式、CARA 风险溢价（0.2 万元=2,000 元）、CVaR 最小化形式（t=10 与 t=100 均得 100）、EVSI/EVPI（6.86/2.86/4.8）与弃答阈值（0.70/0.85）推导完整，四个手算示例全部复算正确；效用公式把成本、延迟、尾部风险与可逆性显式写出，边界与单元 4/5 清楚。

### agt.found.decision.uncertainty 偶然不确定性与认知不确定性

- [major] `src/content/handbook/agents/found/decision/uncertainty.md:254,278` — 原文：“（预印本，2025）”“：预印本（arXiv，2025）”，且第 254 行称“属于预印本证据”。核验：AbstentionBench 为 NeurIPS 2025（Crossref DOI 10.52202/085713-5729，“Advances in Neural Information Processing Systems 38”）。→ 改为“同行评议（NeurIPS 2025）”，并把“属于预印本证据”改为“属于同行评议证据”；见 §6 第 3 条。
- [major] `src/content/handbook/agents/found/decision/uncertainty.md:254,279` — 原文：“（预印本，2026）”“：预印本（2026）”（Uncertainty quantification for trustworthy deep learning）。核验：Crossref DOI 10.1016/j.neunet.2026.109699，期刊 “Neural Networks” 第 206 卷、文章号 109699、2027-02 期；Crossref 创建日期 2026-10-03，作者 Gillis & Trappenberg 与 sources.json 一致。期刊版已接收/in press。→ 建议主代理复核在线发表状态后更新 `sources.json` 与正文：至少注明“预印本（arXiv 2026）；同行评议期刊（Neural Networks，2027，in press，DOI 10.1016/j.neunet.2026.109699）”，避免低估证据等级；见 §6 第 6 条。
- [major] `src/content/handbook/agents/found/decision/uncertainty.md:252,276`（以及 `decision.md:64`） — 原文：“Hüllermeier 与 Waegeman，Machine Learning 期刊，2019，同行评议期刊论文”“同行评议期刊论文（Machine Learning，2019）”。核验：Crossref DOI 10.1007/s10994-021-05946-3，期刊版为 Machine Learning 第 110 卷、457–506 页，2021-03 出版；2019 是 arXiv 预印本年份。→ 建议更新 `sources.json` 的 `uncertainty-2019`（year: 2021 或 note “arXiv 2019；Machine Learning 110:457–506, 2021”）与正文为“Machine Learning 期刊，2021（arXiv 2019），同行评议期刊论文”；见 §6 第 8 条。
- [minor] `src/content/handbook/agents/found/decision/uncertainty.md:51-57`（以及 `calibration.md:55-61`、`decision.md:80`） — 语义熵定义只给了公式，没有链接原始 Nature 2024 来源；`sources.json` 已有 `farquhar-2024-semantic-entropy`（year 2024，venue Nature，note 同行评议），`agents.json` 的 `agt.found.decision.frontier` 也列出了它，但正文只引了 `semantic-entropy-probes-2024`（探针论文）。→ 建议在语义熵定义处补 `[Farquhar et al., Nature 2024](source:farquhar-2024-semantic-entropy)`，并明确区分“语义熵（Nature 2024）”与“语义熵探针（arXiv 2024）”；注意不要把 `semantic-entropy-probes-2024` 当成 Farquhar 论文引用。
- 其余未发现需修复问题。亮点：方差/熵分解、异方差 NLL 最优解（$v^*=r^2$，NLL 表 −0.1905/0.3058/0.9389）、集成方差分解（0.10/0.1333/0.25/0.35/0.3833）、语义熵（0.5623/1.3863）与查询预算（1/0.5/0.2/0.1）全部复算正确；“共享盲点”与“探针非通用、需隐藏状态与校准”的边界清楚。

### agt.found.decision.risk-llm LLM Agent 的风险决策

- [major] `src/content/handbook/agents/found/decision/risk-llm.md:235,251,276` — 原文：“AbstentionBench（预印本，2025）”“（预印本，2025）”“：预印本（arXiv，2025）”。核验：NeurIPS 2025（Crossref DOI 10.52202/085713-5729）。→ 改为“同行评议（NeurIPS 2025）”；见 §6 第 3 条。
- [major] `src/content/handbook/agents/found/decision/risk-llm.md:132,251,275` — 原文：“（预印本，2026）”“：预印本（arXiv，2026）”（When Lower Privileges Suffice / ToolPrivBench）。核验：Crossref DOI 10.18653/2026.findings-emnlp.2059，容器 “Findings of the Association for Computational Linguistics: EMNLP 2026”（2026），作者 Yang Kaiyue、Bu Yuyan、Yi Jingwei、Wang Yuchi、Zhou Biyu、Dai Juntao、Hu Songlin、Yang Yaodong，与 sources.json 的 “Kaiyue Yang et al.” 一致。Findings of EMNLP 是同行评议论文。→ 建议更新 `sources.json`（venue: Findings of EMNLP 2026；note: 同行评议（Findings of EMNLP 2026））与正文；见 §6 第 5 条。
- [minor] `src/content/handbook/agents/found/decision/risk-llm.md:42,251` — 原文：“`Goal Misgeneralization`……在强化学习环境中系统展示”“来自 RL 环境而非 LLM Agent”。核验：arXiv:2210.01790 摘要称 “several examples in deep learning systems across a variety of domains”；论文正文包含强化学习环境（CoinRun、Maze、Keys and Chests）与图像分类例子，并强调定义适用于任意学习系统。→ 建议改为“在多种深度学习系统（含强化学习环境与图像分类）中展示”，或“以强化学习环境为主、并包含图像分类例子”。
- 其余未发现需修复问题。亮点：Cantelli 界推导与 87.18/187.18 安全裕度、自报置信度翻转（6.5 vs −4）、干跑账本（96,000→166,000，阈值 90 元/次）、轨迹风险（39.5%/0.1025%）、期望收益反例（9,800 元但 1% 百万损失）全部复算正确；可逆性分级、最小权限与风险门控伪代码具体，未把沙箱/审批写成万能。

### agt.found.decision.calibration 置信度校准、弃答与选择性行动

- [major] `src/content/handbook/agents/found/decision/calibration.md:135,260,283` — 原文：“（预印本，2025）”“：预印本（arXiv，2025）”（AbstentionBench）。核验：NeurIPS 2025。→ 改为“同行评议（NeurIPS 2025）”；见 §6 第 3 条。
- [major] `src/content/handbook/agents/found/decision/calibration.md:137,260,285` — 原文：“（预印本，2024）”“：预印本（arXiv，2024）”（AI Agents That Matter）。核验：TMLR June 2025。→ 按 §6 第 4 条修正。
- [major] `src/content/handbook/agents/found/decision/calibration.md:137,260,286` — 原文：“（预印本，2026）”“：预印本（arXiv，2026）”（ToolPrivBench）。核验：Findings of EMNLP 2026。→ 按 §6 第 5 条修正。
- [major] `src/content/handbook/agents/found/decision/calibration.md:260,284` — 原文：“（预印本，2026）”“：预印本（2026）”（Uncertainty UQ）。核验：Neural Networks 2027（in press，DOI 10.1016/j.neunet.2026.109699）。→ 按 §6 第 6 条修正。
- [minor] `src/content/handbook/agents/found/decision/calibration.md:148` — 原文：“阈值导致 coverage=0 -> 提高 τ 或人工接管”。核验：coverage=0 表示当前阈值过高、没有样本达到 $\tau$；继续提高 $\tau$ 不会增加覆盖，只会维持 0。→ 建议改为“降低 τ、调整阈值或人工接管”。
- [minor] `src/content/handbook/agents/found/decision/calibration.md:55-61` — 语义熵定义未链接 `source:farquhar-2024-semantic-entropy`（Nature 2024）；见 §2 uncertainty 条与 §6 第 9 条。
- 其余未发现需修复问题。亮点：ECE 表（0.0730+0.0530+0.0450=0.171）、覆盖—风险表（τ=0.85 风险 0.286 高于 τ=0.80 的 0.250 的反例）、温度缩放 NLL（3.269/4.133/3.251/7.269/6.133/6.109）与 Wald 区间 [0.0814,0.1186] 全部复算正确；“风险不随阈值单调下降”与“整体 ECE 掩盖子群”两点很有教学价值。

### agt.found.reflection.self-refine Self-Refine 与迭代式自我反馈

- [minor] `src/content/handbook/agents/found/reflection/self-refine.md:276` — 原文：“每轮上下文增加 $L_f+L_r=720$ token，反馈与修订两次调用都要读取这段历史，累计输入中出现 $\frac{K(K-1)}{2}(L_f+L_r)$ 项”。核验：主公式第 125 行是 $(L_f+L_r)K(K-1)$；每轮两次调用各读 $(k-1)(L_f+L_r)$，对 $k=1..K$ 求和为 $2\cdot\frac{K(K-1)}{2}(L_f+L_r)=K(K-1)(L_f+L_r)$。自测答案少乘 2（$K=3$ 时为 2,160 而非 4,320），与第 125 行和第 192 行 16,320 的总输入矛盾。→ 建议改为“累计输入中出现 $K(K-1)(L_f+L_r)$ 项（反馈与修订两次调用各读 $\frac{K(K-1)}{2}(L_f+L_r)$）”。
- [minor] `src/content/handbook/agents/found/reflection/self-refine.md:215-220` — 表格列：“本轮成本（成本单位/任务） 0.00648”“每 1000 任务新增正确数 50.0”“每新增正确任务成本 0.1296”。核验：$0.00648/50=0.0001296$，不是 0.1296；正确算法是 $0.00648/(50/1000)=0.1296$，或每 1000 任务成本 $6.48/50=0.1296$。→ 建议把“每 1000 任务新增正确数”改为“每任务新增正确数 0.05/0.0375/0.028125”，或把成本列改为“每 1000 任务成本 6.48/7.92/9.36”，使除法口径显式。
- [minor] `src/content/handbook/agents/found/reflection/self-refine.md:148-163,168` — 伪代码：第 4 行 `best ← y`；第 13–17 行只在“无验证器”分支更新 `best`，若验证器存在但始终未通过或超时，`best` 保持初稿 $y_0$ 且不记录“未验证”标记；第 168 行正文却要求“验证器超时不应被当作通过，而应降级为无验证输出并标记”。→ 建议增加 `verified` 标志与超时分支：验证器超时/不可用时更新 `best ← y_new` 并标记“未验证”，或明确说明返回最后一个已验证输出并标记无已验证结果。
- [nit] `src/content/handbook/agents/found/reflection/self-refine.md:250` — 原文：“CriticGPT……之所以需要单独训练批评者，正是因为‘同一模型自评’存在这种局限”。核验：CriticGPT 摘要的动机是 “RLHF is fundamentally limited by the capacity of humans to correctly evaluate model output”，并非以“同一模型自评”为对照实验。→ 建议改为“CriticGPT 代表了独立训练批评者的路线，可缓解同源盲区；其论文动机主要是人类评估能力瓶颈”，避免把动机写成论文原话。
- 其余未发现需修复问题。亮点：递推闭式解、不动点（0.80）、单轮改善判据、上下文二次增长与成本账本（0.65/0.6875/0.715625；16,320/2,660/18,980；0.0032/0.00648/0.00792/0.00936；0.1296/0.2112/0.3328）全部复算正确；反例（$\alpha=0.15,\beta=0.10$ 第一轮 0.60→0.55）与 Self-Refine/Reflexion/外部验证器的边界清楚。

### agt.found.reflection.reflexion Reflexion 的尝试级学习

- [minor] `src/content/handbook/agents/found/reflection/reflexion.md:161-164` — 伪代码第 15 行 `if m_t 为空 或 重复已有教训: continue` 会跳过第 18 行 `if cost >= B: break`；若反思为空/重复且预算已耗尽，循环仍会进入下一次尝试，可能超出预算。→ 建议在循环开头检查 `if cost >= B: break`，或把预算检查移到 `continue` 之前。
- 其余未发现需修复问题。亮点：固定成功率重试的 $c/p$ 恒等式推导严谨；有记忆/无记忆每成功 token（9,878.7 vs 11,375，降幅 13.2%）与评估器噪声（$\hat p=0.47$、PPV=0.8085、假阳性 19.1%、假阴性 2%）全部复算正确；与 `reasoning.reflexion-head` 的分工明确（共享 28 字 shingle 仅 5 个，低于审计阈值 8），HumanEval 91%/80% 与 SemProbes 5–10 倍等数字与摘要一致。

### agt.found.reflection.meta-cognition 元认知与策略选择

- [major] `src/content/handbook/agents/found/reflection/meta-cognition.md:15,246,272` — 原文：“（预印本，2025）”“：预印本（2025）”（AbstentionBench）。核验：NeurIPS 2025（Crossref DOI 10.52202/085713-5729）。→ 改为“同行评议（NeurIPS 2025）”；见 §6 第 3 条。
- 其余未发现需修复问题。亮点：弃答阈值 $(C-A)/(R+C)=0.70$、策略效用（−5.3/−2.0/2.4；−5.5/−2.8/−0.8；−2.4）、监控窗口（$0.8^{13}\approx0.0550$、$0.8^{14}\approx0.0440$、$w=14$、2.8 倍）与校准偏差（$b(R+C)=4.8$）全部复算正确；Self-Discover 的 32%/>20%/10–40 倍与 AbstentionBench 的 20 数据集/20 模型/24% 均与来源摘要一致；CoALA 作为架构坐标系而非校准算法的定位克制。

### agt.found.reflection.experience 跨任务经验提炼

- [major] `src/content/handbook/agents/found/reflection/experience.md:13,225,253`（以及 `src/content/handbook/agents/found/reflection.md:78`） — 原文：“（预印本，2023）”“：预印本（2023）”（Voyager）。核验：TMLR 官方论文列表列出 “Voyager: An Open-Ended Embodied Agent with Large Language Models”（March 2024），是同行评议期刊论文；sources.json 仍标 “预印本”。→ 建议更新 `sources.json`（venue: TMLR 2024；note: 同行评议期刊（TMLR 2024；arXiv 2023））与正文；见 §6 第 7 条。
- 其余未发现需修复问题。亮点：精度—覆盖模型 $G(c,\pi)$、$\pi^*=0.60$、未验证池 0 vs 验证池 +87.5/1000、过期阈值 $s^*=0.40$、$s_5=0.40951$（净 −0.29 个百分点）、工作流成本（750/37.5%、1,020/15%、950/20.8%）全部复算正确；AWM 24.6%/51.1% 与 Voyager 3.3 倍物品数均与来源一致；与 `memory.experience` 的边界清楚（28 字 shingle 重叠 0），MemoryAgentBench 四项能力映射具体。

### agt.found.reflection.limits 自我修正的局限与外评

- [minor] `src/content/handbook/agents/found/reflection/limits.md:97` — 原文：“论文报告：对包含自然语言模型错误的代码，模型写的批评在 63% 的案例中比人类批评更受偏好”。核验：arXiv:2407.00215 摘要原文是 “On code containing naturally occurring LLM errors”；“naturally occurring LLM errors” 指“自然出现的 LLM 错误”，不是“自然语言模型错误”。→ 建议改为“对包含自然出现的 LLM 错误的代码”。
- [minor] `src/content/handbook/agents/found/reflection/limits.md:224,244` — 原文：“The Illusion of Thinking（预印本，2025）”“The Illusion of Thinking 及评论（2025）”。核验：`sources.json` 已有 `illusion-thinking-2025`（year 2025，venue arXiv，note 预印本；推理模型复杂度边界（方法论存在争议）），但正文只链接了 `illusion-comment-2025`。→ 建议在首次提到原文时补 `[The Illusion of Thinking](source:illusion-thinking-2025)`，与评论链接并列。
- 其余未发现需修复问题。亮点：检测—修正模型（0.724/0.528）、所需检测率（0.1125/0.46875）、等算力基线（0.84/0.936）、同源集成（0.75 vs 0.50）、归因噪声（0.63/0.51）与 PRM 成本（30,000 token、15 倍）全部复算正确；CriticGPT 63%、Let's Verify 78%/PRM800K 80 万、Illusion 评论的三个问题与“改为生成函数”细节均与来源摘要一致；等算力、oracle、污染三类评测口径具体。

## 3. 主题页发现

### agt.found.decision 决策理论、不确定性与风险（主题页）

- [major] `src/content/handbook/agents/found/decision.md:64,80` — 5 个来源证据等级误标：`agentic-rl-survey-2025` 标“预印本综述，2025”（实为 TMLR 2026）；`abstentionbench-2025` 标“预印本，2025”（实为 NeurIPS 2025）；`agents-matter-2024` 标“预印本，2024”（实为 TMLR 2025）；`toolpriv-2026` 标“预印本，2026”（实为 Findings of EMNLP 2026）；`uncertainty-uq-2026` 标“预印本，2026”（期刊版 Neural Networks 2027 in press）。核验与修法见 §6 第 2–6 条。另第 64 行 `uncertainty-2019` 标“同行评议期刊论文，Machine Learning，2019”，期刊版实为 2021（见 §6 第 8 条）。
- [minor] `src/content/handbook/agents/found/decision.md:87` — 原文：“2. 效用、风险与贝叶斯决策：推导风险溢价、CVaR、EVSI/EVPI 与弃答阈值；手算 50/110 赌局、信息价值与干跑场景。”核验：`utility-bayes.md` 的四个手算示例是 50/110 赌局、CARA 风险溢价与 CVaR、信息价值、弃答阈值；“干跑”示例在 `risk-llm.md`（单元 4），不在单元 2。→ 建议改为“手算 50/110 赌局、CARA 风险溢价与 CVaR、信息价值与弃答阈值”。
- [minor] `src/content/handbook/agents/found/decision.md:80` — 原文：“但上下文作为状态还是显式信念作为状态没有统一答案”。核验：所引 Agentic RL 综述明确把 Agentic RL 形式化为 POMDP；该说法与来源形式化不一致。→ 建议改为“该综述把 Agentic RL 形式化为 POMDP；工程实现中上下文常被当作状态，二者关系仍需明确”，与 §2 mdp-pomdp 条一致。
- [nit] 主题页非空白字符 7,001，高于写作规范 3,000–6,000 的目标上限（authoring-guide 为 3,000–5,000）；内容充实、非单元摘要拼接，未触发门禁。若需控制篇幅，可压缩“知识树”表与岗位路线，不影响验收。
- 其余检查：SVG（viewBox 0 0 760 112）结构合法，含 `role="img"`、`<title>`、`<desc>`、5 个单元框与箭头，与正文“单元 5 反哺单元 2 与单元 4”一致；`<figcaption>` 纯文本；链接全部 5 个单元、9 个其他 topic、`branch:agt.found`、`story:agt.found` 与 6 条 path；16 条 source 链接；有模块问题/学习目标、知识树、演进位置、先修/关联/岗位、学习路线 A/B/C、可观察成果、前沿四组竞争与开放问题、单元阅读顺序与检查方式，不是单元摘要拼接。

### agt.found.reflection 反思、自我修正与元认知（主题页）

- [major] `src/content/handbook/agents/found/reflection.md:60,78` — `abstentionbench-2025` 标“预印本”（第 60 行 `[预印本](source:abstentionbench-2025)`；第 78 行 “AbstentionBench（2025，预印本）”），实为 NeurIPS 2025；`voyager-paper` 标“预印本”（第 78 行 “Voyager（2023，预印本）”），实为 TMLR 2024。核验与修法见 §6 第 3、7 条。
- [nit] `src/content/handbook/agents/found/reflection.md:60` — 原文：“2024 年，Kamoi 等综述……同时 CriticGPT……Let's Verify……Self-Discover……ExpeL……与 AWM……”。核验：Let's Verify 与 ExpeL 是 2023 预印本（2024 会议），AWM 是 ICML 2025，同句后段 AbstentionBench 是 NeurIPS 2025；把它们都放在“2024 年”一句里是时间线简化（括号内年份标注正确；Voyager 在第 78 行另标 2023 预印本，实为 TMLR 2024）。→ 建议改为“2023–2025 年”或按年份分开，避免时间线误读。
- [nit] `src/content/handbook/agents/found/reflection.md:42` — SVG 中 `<line x1="378" y1="112" x2="378" y2="96" .../>` 位于单元 2（x 196–364）与单元 3（x 388–556）的间隙，且上端 y=96 未接触上方框（框底 y=86）；“下方横条对前四个单元提供条件检查”的关系主要靠文字/desc 表达。→ 建议把虚线延长到上方框或从横条向四个单元各画一条箭头，视觉与 desc 一致。
- [nit] 主题页非空白字符 7,721，高于 3,000–6,000 目标上限；内容充实、非拼接，未触发门禁。
- 其余检查：SVG（viewBox 0 0 760 170）结构合法，含 `role="img"`、`<title>`、`<desc>`、4 个单元框 + 下方横条，与正文五单元分工一致；`<figcaption>` 纯文本；链接全部 5 个单元、8 个其他 topic、`branch:agt.harness`、`story:agt.found` 与 4 条 path；13 条 source 链接；有模块问题/学习目标、知识树与分工、演进位置、先修/关联/岗位、学习路线 A/B、可观察成果、前沿四组竞争与开放问题、单元阅读顺序与检查方式，不是单元摘要拼接。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| agt.found.decision.mdp-pomdp | 无 | 无 | 与 utility-bayes / uncertainty / risk-llm / calibration 边界清楚；与 `search.mcts`、`core.rl.foundations`、`agt.harness.recovery` 分工明确；仅“Agentic RL 写法不统一”需收紧（见 §2） |
| agt.found.decision.utility-bayes | 无 | 无 | 与 mdp-pomdp、uncertainty、risk-llm、calibration 边界清楚；EVSI 等号条件需修正（见 §2） |
| agt.found.decision.uncertainty | 无 | 无 | 与 calibration、risk-llm、mdp-pomdp 边界清楚；语义熵原始来源可补（见 §2） |
| agt.found.decision.risk-llm | 无 | 无 | 与 harness.permissions / harness.recovery / infra.runtime / limits 边界清楚；Goal Misgeneralization 表述可放宽（见 §2） |
| agt.found.decision.calibration | 无 | 无 | 与 risk-llm、utility-bayes、limits.error-compound 边界清楚；语义熵原始来源可补（见 §2） |
| agt.found.reflection.self-refine | 无 | 无 | 与 reflexion、limits、harness.verification 边界清楚；自测系数与成本表口径需修正（见 §2） |
| agt.found.reflection.reflexion | 无 | 无 | 与 self-refine、reasoning.reflexion-head、meta-cognition、limits 边界清楚；伪代码预算检查需补（见 §2） |
| agt.found.reflection.meta-cognition | 无 | 无 | 与 calibration、search.tot / llm-as-value、limits 边界清楚；仅 AbstentionBench 证据等级误标（见 §2） |
| agt.found.reflection.experience | 无 | 无 | 与 memory.experience（28 字 shingle 重叠 0）、reflexion、meta-cognition、multi.learning 边界清楚；仅 Voyager 证据等级误标（见 §2） |
| agt.found.reflection.limits | 无 | 无 | 与 self-refine / reflexion / meta-cognition / experience、harness.verification、core.reasoning.verifier 边界清楚；The Illusion of Thinking 原文链接可补（见 §2） |

补充：九类认知要素（问题动机、定义假设、推导机制、手算示例、对比权衡、边界反例、前沿、自测、来源）在 10 个单元中均实质具备；每个单元 4 道自测题均有可核对答案要点；误区 6–8 条，均能指出假设破坏后的现象；每单元 ≥1 个可复算手算示例、≥2 张对照表、1 个 ```text 伪代码块、≥5 个公式环境、≥2 个站内链接与 ≥2 个 source 链接（含 2024+ 来源）。跨单元段落重复检查：10 个单元之间 60 字以上完全相同段落 0 个；`agents-audit.mjs` 未报告本两主题的 overlap。

## 5. 门禁输出

- `node scripts/check-agents-topic.mjs agt.found.decision` → `count: 0`，`problems: []`；6 个文件（主题页 + 5 单元）全部通过。字符/汉字：calibration 14,848/6,872；mdp-pomdp 13,909/5,420；risk-llm 14,045/6,949；uncertainty 13,784/6,769；utility-bayes 15,019/6,279；主题页 7,001/2,613。
- `node scripts/check-agents-topic.mjs agt.found.reflection` → `count: 0`，`problems: []`；6 个文件（主题页 + 5 单元）全部通过。字符/汉字：experience 14,682/8,242；limits 15,256/8,685；meta-cognition 14,116/7,559；reflexion 13,611/7,125；self-refine 13,244/6,445；主题页 7,721/2,917。
- 补充：`node scripts/agents-audit.mjs` 的 20 个 issues 均为 `agt.multi.*` 缺文件，与本两主题无关；唯一 overlap warning 为 `agt.harness.realtime.duplex|agt.harness.realtime.tools`（9 个 28 字 shingle），本两主题无 overlap 警告；`reflection.reflexion` 与 `reasoning.reflexion-head` 共享 5 个 28 字 shingle（低于阈值 8）；`calibration`/`meta-cognition` 与 `risk-llm`/`limits` 之间共享 3–4 个（低于阈值）。

## 6. 必须由主代理修复的清单

1. [major] `src/content/handbook/agents/found/decision/utility-bayes.md:126,129` — EVSI/EVPI 不等式链中间项不成式、第二步解释与“等号成立当且仅当信息能改变最优动作”写反（与紧随其后的正确句子矛盾） — 按 §2 改写为 $V_{\text{sig}}=\sum_y p(y)\max_a E[u\mid y]\ge\max_a\sum_y p(y)E[u\mid y]=V_0$，并改为“EVSI=0 当且仅当信号不改变最优动作；EVSI>0 当且仅当存在 $y$ 使最优动作改变”。
2. [major] `src/content/handbook/agents/found/decision/mdp-pomdp.md:186,288,312`、`src/content/handbook/agents/found/decision.md:64,80` — `agentic-rl-survey-2025` 被标为“预印本综述”，实为 TMLR 2026 同行评议期刊综述（arXiv:2509.02547 comment “Published on Transactions on Machine Learning Research”；TMLR 列表 January 2026） — 更新 `sources.json`（venue: TMLR 2026；note: 同行评议期刊综述（TMLR 2026；arXiv 2025）），正文统一改为“同行评议期刊综述（TMLR 2026；arXiv 2025）”。
3. [major] `src/content/handbook/agents/found/decision.md:64,80`、`reflection.md:60,78`、`utility-bayes.md:276,299`、`uncertainty.md:254,278`、`risk-llm.md:235,251,276`、`calibration.md:135,260,283`、`meta-cognition.md:15,246,272` — `abstentionbench-2025` 被标为“预印本”，实为 NeurIPS 2025（Crossref DOI 10.52202/085713-5729，“Advances in Neural Information Processing Systems 38”，2025，pp. 190800–190850） — 更新 `sources.json`（venue: NeurIPS 2025；note: 同行评议（NeurIPS 2025）），正文全部改为“同行评议（NeurIPS 2025）”；`uncertainty.md:254`、`calibration.md:260` 的“属于预印本证据”改为“属于同行评议证据”。
4. [major] `src/content/handbook/agents/found/decision.md:64,80`、`mdp-pomdp.md:288,313`、`utility-bayes.md:148,276,300`、`calibration.md:137,260,285` — `agents-matter-2024` 被标为“预印本”，实为 TMLR June 2025 同行评议期刊论文（TMLR 官方列表） — 更新 `sources.json`（venue: TMLR 2025；note: 同行评议期刊（TMLR 2025；arXiv 2024）），正文改为“同行评议（TMLR 2025；arXiv 2024）”。
5. [major] `src/content/handbook/agents/found/decision.md:80`、`risk-llm.md:132,251,275`、`calibration.md:137,260,286` — `toolpriv-2026` 被标为“预印本”，实为 Findings of EMNLP 2026（Crossref DOI 10.18653/2026.findings-emnlp.2059，2026，作者 Yang Kaiyue 等） — 更新 `sources.json`（venue: Findings of EMNLP 2026；note: 同行评议（Findings of EMNLP 2026）），正文改为“同行评议（Findings of EMNLP 2026）”。
6. [major] `src/content/handbook/agents/found/decision.md:64,80`、`uncertainty.md:254,279`、`calibration.md:260,284` — `uncertainty-uq-2026` 被标为“预印本，2026”，Crossref 已登记期刊版 Neural Networks 第 206 卷、文章号 109699、2027-02 期（DOI 10.1016/j.neunet.2026.109699，创建 2026-10-03） — 需主代理复核在线发表状态；至少更新 `sources.json` 记录期刊版，正文改为“预印本（arXiv 2026）；同行评议期刊（Neural Networks，2027，in press）”或“同行评议期刊（Neural Networks，2027，in press）”。
7. [major] `src/content/handbook/agents/found/reflection.md:78`、`experience.md:13,225,253` — `voyager-paper` 被标为“预印本，2023”，实为 TMLR March 2024 同行评议期刊论文（TMLR 官方列表） — 更新 `sources.json`（venue: TMLR 2024；note: 同行评议期刊（TMLR 2024；arXiv 2023）），正文改为“同行评议（TMLR 2024）”。
8. [major] `src/content/handbook/agents/found/decision.md:64`、`uncertainty.md:252,276` — `uncertainty-2019` 标“Machine Learning 期刊，2019，同行评议期刊论文”，实为 Machine Learning 第 110 卷、457–506 页、2021-03 出版（Crossref DOI 10.1007/s10994-021-05946-3）；2019 是 arXiv 年份 — 更新 `sources.json`（year: 2021 或 note “arXiv 2019；Machine Learning 110:457–506, 2021”），正文改为“Machine Learning 期刊，2021（arXiv 2019），同行评议期刊论文”。
9. [minor] `src/content/handbook/agents/found/reflection/self-refine.md:276` — 自测答案“累计输入中出现 $\frac{K(K-1)}{2}(L_f+L_r)$ 项”少乘 2（主公式第 125 行为 $(L_f+L_r)K(K-1)$，16,320 总输入也按后者） — 改为“$K(K-1)(L_f+L_r)$ 项（反馈与修订两次调用各读 $\frac{K(K-1)}{2}(L_f+L_r)$）”。
10. [minor] `src/content/handbook/agents/found/reflection/self-refine.md:215-220` — 成本表“每任务成本 0.00648”与“每 1000 任务新增正确数 50.0”口径混用，0.1296 需按 50/1000=0.05 计算 — 增加“每任务新增正确数 0.05/0.0375/0.028125”列，或把成本列改为每 1000 任务 6.48/7.92/9.36。
11. [minor] `src/content/handbook/agents/found/decision/calibration.md:148` — 伪代码异常路径“阈值导致 coverage=0 -> 提高 τ 或人工接管”方向写反；coverage=0 时阈值过高，提高 τ 只会维持 0 — 改为“降低 τ、调整阈值或人工接管”。
12. [minor] `src/content/handbook/agents/found/reflection/self-refine.md:148-163,168` — 验证器存在但未通过/超时时，伪代码不更新 `best`（保持初稿 $y_0$）也不标记未验证，与第 168 行“降级为无验证输出并标记”不一致 — 增加 `verified` 标志与超时分支，更新 `best` 或标记未验证。
13. [minor] `src/content/handbook/agents/found/reflection/reflexion.md:161-164` — 反思为空/重复时 `continue` 跳过第 18 行预算检查，可能超预算 — 在循环开头检查 `if cost >= B: break` 或把预算检查移到 `continue` 前。
14. [minor] `src/content/handbook/agents/found/decision/mdp-pomdp.md:178` — “估计方差通常随 $N$ 以 $1/\sqrt{N}$ 量级下降”混淆标准差与方差 — 改为“估计误差（标准差）以 $1/\sqrt{N}$ 下降，估计方差以 $1/N$ 下降”。
15. [minor] `src/content/handbook/agents/found/decision/mdp-pomdp.md:186`（及 `decision.md:80`） — “不同工作对……写法并不统一”无来源支撑，且与被引综述明确 POMDP 形式化不一致 — 改为“该综述把 Agentic RL 形式化为 POMDP；部分实现把上下文直接当状态，需回到原文”。
16. [minor] `src/content/handbook/agents/found/decision/risk-llm.md:42,251` — Goal Misgeneralization 被窄化为“在强化学习环境中系统展示”/“来自 RL 环境” — 改为“在多种深度学习系统（含强化学习环境与图像分类）中展示”。
17. [minor] `src/content/handbook/agents/found/decision.md:87` — 单元 2 阅读顺序误写“干跑场景”（干跑在单元 4） — 改为“手算 50/110 赌局、CARA 风险溢价与 CVaR、信息价值与弃答阈值”。
18. [minor] `src/content/handbook/agents/found/decision/uncertainty.md:51-57`、`calibration.md:55-61`（及 `decision.md:80`） — 语义熵定义未链接 `farquhar-2024-semantic-entropy`（Nature 2024，sources.json 已有，agents.json frontier 列出） — 补链接并明确区分“语义熵（Nature 2024）”与“语义熵探针（arXiv 2024）”。
19. [minor] `src/content/handbook/agents/found/decision/utility-bayes.md:13` — A 的整体准确率 70% 与 B 的已答准确率 90% 直接比较，口径不一致（B 整体准确率约 54%） — 明确按“已答准确率（选择性准确率）”比较，并给出 B 的整体准确率/覆盖率。
20. [minor] `src/content/handbook/agents/found/decision/mdp-pomdp.md:31,69` — $R(s,a)$ 与 $R(s,a,s')$ 混用 — 统一符号或在定义处说明两种写法的关系。
21. [minor] `src/content/handbook/agents/found/reflection/limits.md:97` — “对包含自然语言模型错误的代码”系 “code containing naturally occurring LLM errors” 误译 — 改为“对包含自然出现的 LLM 错误的代码”。
22. [minor] `src/content/handbook/agents/found/reflection/limits.md:224,244` — The Illusion of Thinking 原文未链接 `source:illusion-thinking-2025`（sources.json 已有） — 首次提及时补链接，与 `illusion-comment-2025` 并列。
23. [nit] `src/content/handbook/agents/found/decision/mdp-pomdp.md:159` — PSPACE-hard 归属 Kaelbling 1998 需主代理复核（我未取得 Elsevier 全文；结论本身标准，可改引 Papadimitriou & Tsitsiklis 1987）。
24. [nit] `src/content/handbook/agents/found/decision/mdp-pomdp.md:201` — 伪代码用 $V_{h-1}$ 但输入只定义 $H$ — 改为 $V_{H-1}$ 或说明当前深度 $h$。
25. [nit] `src/content/handbook/agents/found/decision/risk-llm.md:156` — 伪代码用 `detect` 而正文符号是 $d$ — 统一为 `d`。
26. [nit] `src/content/handbook/agents/found/reflection/self-refine.md:250` — “CriticGPT 之所以需要单独训练批评者，正是因为‘同一模型自评’存在这种局限”过强；论文动机主要是人类评估能力瓶颈 — 改为“CriticGPT 代表独立训练批评者路线，可缓解同源盲区；其论文动机主要是人类评估能力瓶颈”。
27. [nit] `src/content/handbook/agents/found/reflection.md:60` — “2024 年”一句混入 2023 预印本/2024 会议（Let's Verify、ExpeL）、ICML 2025（AWM）与 NeurIPS 2025（AbstentionBench） — 改为“2023–2025 年”或按年份分开；Voyager 在第 78 行另标“2023，预印本”（实为 TMLR 2024），一并修正。
28. [nit] `src/content/handbook/agents/found/reflection.md:42` — SVG 虚线位于单元 2/3 间隙且未接触上方框 — 延长到上方框或加四条箭头。
29. [nit] 主题页/单元篇幅：decision 主题页 7,001、reflection 主题页 7,721 非空白字符，高于 3,000–6,000 目标；单元 13,244–15,256 高于 7,000–11,000 目标；未触发门禁，可后续压缩（不阻断验收）。

## 7. 亮点与总体判断

**总体判断：两个主题均建议“Pass with fixes”验收，无 blocker。** 10 个单元的推导、手算示例、边界与自测质量整体很高：全部 40 余个手算数值（信念更新、两状态值迭代、alpha 向量、期望效用/CARA/CVaR/EVSI、异方差 NLL、集成方差、语义熵、ECE/温度缩放/Wald 区间、Self-Refine 递推与成本、Reflexion 重试/评估器噪声、元认知阈值/监控窗口、经验精度—覆盖/过期、检测—修正/等算力）均用 node/python3 逐条复算，结果与正文一致（唯一例外是 `self-refine.md:276` 的自测系数少乘 2，属局部解释错误，不是主算例）。九类认知要素齐全，反例/误区均能指出假设被破坏后的现象，自测题有可核对答案要点；跨单元边界清晰，10 个单元间无 60 字以上重复段落，与 `memory.experience`、`reasoning.reflexion-head` 的 shingle 重叠均低于审计阈值。

**主要残余风险是来源证据等级，而非正文机制。** 本轮用 arXiv comment/journal_ref、Crossref 与 TMLR/ICML/ICLR/NeurIPS 官方列表核对发现：`agentic-rl-survey-2025`（TMLR 2026）、`abstentionbench-2025`（NeurIPS 2025）、`agents-matter-2024`（TMLR 2025）、`toolpriv-2026`（Findings of EMNLP 2026）、`uncertainty-uq-2026`（Neural Networks 2027 in press）、`voyager-paper`（TMLR 2024）六条在 `sources.json` 中仍标“预印本”，正文多处沿用；`uncertainty-2019` 的期刊版年份应为 2021（2019 为 arXiv 年份）。这些误标会把同行评议证据降级为预印本，影响“证据等级”教学与前沿论述的可信度，需主代理统一更新 `sources.json` 与正文标签（建议同时检查 `agents.json` 的 frontier/note 是否需要同步）。另外，`uncertainty-uq-2026` 的期刊版出版日期为 2027-02，是否已在 2026-12-25 前在线发表需主代理确认；若未在线发表，应保留“预印本”但补充“期刊版 in press”信息。

**可保留的优质解释/算例：** `mdp-pomdp` 的 Bellman 压缩映射误差界与 alpha 向量增长表；`utility-bayes` 的 50/110 赌局、CARA/CVaR 与信息价值三个算例；`uncertainty` 的集成方差口径（1/M vs 1/(M−1)）与语义熵/查询预算；`risk-llm` 的 Cantelli 界、干跑账本与轨迹风险预算；`calibration` 的 ECE/覆盖—风险表、温度缩放最优温度与“风险非单调”反例；`self-refine` 的不动点/收益判据与 token 二次增长账本；`reflexion` 的 $c/p$ 恒等式与评估器 PPV；`meta-cognition` 的弃答阈值/策略效用/监控窗口；`experience` 的精度—覆盖与过期阈值；`limits` 的检测—修正模型与等算力基线。这些内容可直接作为本领域教学范本保留。

**残余风险与建议：**（1）先修证据等级（§6 第 2–8 条）并同步 `sources.json`，再跑一次 `node scripts/check-agents-topic.mjs` 确认正文标签与门禁一致；（2）`utility-bayes.md:126,129` 的 EVSI 推导是唯一 major 级逻辑错误，建议优先改写，因为它位于信息价值核心推导；（3）`self-refine.md` 的自测系数与成本表口径虽为 minor，但会直接影响学习者复算，建议一并修正；（4）主题页与单元普遍长于目标篇幅（单元 13k–15k、主题页 7k–7.7k 非空白字符），属全领域一致风格，未触发门禁；若后续统一压缩，优先压缩重复的边界说明与岗位路线，不要删推导与算例。

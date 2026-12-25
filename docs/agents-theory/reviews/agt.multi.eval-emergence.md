# 多 Agent 评估 / 涌现行为、社会模拟与安全（agt.multi.eval / agt.multi.emergence）独立复核报告

- 复核日期：2026-12-25
- 复核范围：`agt.multi.eval`、`agt.multi.emergence` 两个主题页及全部 8 个单元页（eval 4 + emergence 4），共 10 个文件
- 复核方法：完整通读 + 自动门禁（`node scripts/check-agents-topic.mjs` 两主题，均 count 0）+ 数值复算（node 逐条复算全部手算示例与关键公式）+ 来源元数据核对（`sources.json`、arXiv API、Crossref DOI、OpenAlex、官方 proceedings/期刊页；2026-12-25）
- 统计：单元页 8 个；非空白字符约 111,407（含 2 个主题页约 126,996）；汉字约 60,754（含主题页约 67,291）

## 1. 结论总表

主题整体：`agt.multi.eval` = **Fail（修复后复核）**（`cost-stat` 有 2 个 blocker）；`agt.multi.emergence` = **Fail（修复后复核）**（`collective`、`safety-control` 各有 1 个 blocker）。

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| agt.multi.eval | 主题页 | Pass with fixes | 导航、SVG、学习路线完整；`eval.md:12,68,70,88` 多个来源标为“预印本”且称“证据以预印本为主”，实际多数已发表于 NeurIPS/ACL/ICML/ICLR；`eval.md:70` “证明”措辞过强（nit）；篇幅 8,224 字超 6,000 目标（nit） |
| agt.multi.eval | agt.multi.eval.task-suites | Pass with fixes | MultiAgentBench（ACL 2025）、TheAgentCompany（NeurIPS 2025）、HAL（ICLR 2026）证据等级过时（major）；全部数值/算例复算一致 |
| agt.multi.eval | agt.multi.eval.process-metrics | Pass with fixes | MAST（NeurIPS 2025）、MultiAgentBench（ACL 2025）、HAL（ICLR 2026）、AgentPrune（ICLR 2025）证据等级过时（major）；TRAIL “144 条含错误”未在论文中核实（minor）；“保持或超过”措辞（nit） |
| agt.multi.eval | agt.multi.eval.judging | Pass with fixes | Agent-as-a-Judge（ICML 2025）、MAST（NeurIPS 2025）、HAL（ICLR 2026）、Guo 综述（IJCAI 2024）证据等级过时（major）；n≈139 取整、四维/三项权重、realistic 译法 3 个 nit |
| agt.multi.eval | agt.multi.eval.cost-stat | Fail | blocker：`cost-stat.md:63,133` p10/p01 定义与公式/边际矛盾；`cost-stat.md:117` 每成功成本倍数公式 `ρ/(Δp/p_single)` 应为 `ρ/(p_multi/p_single)`；major：`cost-stat.md:149` “4 倍成本”与 `:207` “1.2 倍”矛盾；来源证据等级过时 |
| agt.multi.emergence | 主题页 | Pass with fixes | 导航、SVG、学习路线完整；`emergence.md:72,96,97,98` Ashery（Science Advances 2025）、AgentSociety（iFuture 2026）、Secret Collusion（NeurIPS 2024）、Prompt Infection（ESORICS 2025 Workshops）标为预印本；SVG 证据分层文字需同步；篇幅 7,365 字超目标（nit） |
| agt.multi.emergence | agt.multi.emergence.social-sim | Pass with fixes | major：`social-sim.md:87` “洞察没有自动的来源标注”与 Park et al. 的反思提示（要求引用源记录）不符；minor：recency Δt 应为“距上次被检索”、反思阈值“超过”与 ceil 边界；AgentSociety/Ashery/Guo 证据等级过时 |
| agt.multi.emergence | agt.multi.emergence.collective | Fail | blocker：`collective.md:84` DeGroot 推导中间恒等式错误（最终 ρ 正确）；major：Ashery/AgentSociety/Guo 证据等级过时；minor：Multi-Agent Risks 三类风险误写为“群体偏差、协调失败与共谋”、偶数 N 多数公式；O(log N) 与 lnρ 条件 nit |
| agt.multi.emergence | agt.multi.emergence.risks | Pass with fixes | major：`risks.md:143,232,260` AgentHarm “8 个工具”应为 104 种工具（每行为 2–8 种）；Secret Collusion（NeurIPS 2024）/Prompt Infection（ESORICS 2025 Workshops）证据等级过时；其余算例一致 |
| agt.multi.emergence | agt.multi.emergence.safety-control | Fail | blocker：`safety-control.md:118,204,286` Bonferroni 校正 z≈3.29 应为 ≈3.89（单侧 5×10⁻⁵），阈值约 163 条/小时；major：Secret Collusion/Prompt Infection/Guo 证据等级过时；minor：L 符号混用、9 GB/3 GB 口径；其余算例一致 |

## 2. 逐单元发现

### 2.0 来源证据等级集中核验（跨单元）

正文标注与 `sources.json` 一致，但 `sources.json` 的 venue/type/note 已过时：下列 11 个来源实际已发表于同行评议会议/期刊（核验日期 2026-12-25：Crossref DOI、OpenAlex、官方 proceedings/期刊页）。这会影响两个主题的证据等级表述、前沿段与主题页“证据以预印本为主”的框架句。

| source id | 正文/sources.json 标注 | 核验结果（2026-12-25） | 出现位置（file:line） |
| --- | --- | --- | --- |
| why-multi-fail | 预印本（2025，arXiv） | **NeurIPS 2025**（Advances in Neural Information Processing Systems 38；Crossref DOI 10.52202/085713-4082） | eval.md:12,68,88；process-metrics.md:119,242,264；judging.md:15,248,272；cost-stat.md:15,252,278 |
| multiagentbench-paper | 预印本（2025，arXiv） | **ACL 2025**（Proceedings of the 63rd ACL, Long Papers；DOI 10.18653/v1/2025.acl-long.421） | eval.md:70,88；task-suites.md:79,81,208,237,259；process-metrics.md:242,265；cost-stat.md:252,277 |
| hal-2025 | 预印本/评测基础设施（2025，arXiv） | **ICLR 2026**（proceedings.iclr.cc/paper_files/paper/2026/hash/a0928f924a344aaebbb7f6cd8d56e34c-Abstract-Conference.html；OpenAlex conference-paper 2026） | eval.md:12,70,88；task-suites.md:97,237,262；process-metrics.md:242,267；judging.md:248,273；cost-stat.md:15,252,276 |
| agent-as-judge | 预印本（2024，arXiv） | **ICML 2025**（PMLR v267, zhuge25a；https://proceedings.mlr.press/v267/zhuge25a.html） | eval.md:70；judging.md:13,248,270 |
| agentprune-2024 | 预印本（2024，arXiv） | **ICLR 2025**（proceedings.iclr.cc/paper_files/paper/2025/hash/bbc461518c59a2a8d64e70e2c38c4a0e-Abstract-Conference.html） | eval.md:70,88；process-metrics.md:53,242,268；cost-stat.md:15,252,279 |
| theagentcompany-paper | 预印本（2024，arXiv） | **NeurIPS 2025**（Advances in NeurIPS 38；Crossref DOI 10.52202/085713-0315） | eval.md:70,88；task-suites.md:85,237,260 |
| secret-collusion-2024 | 预印本（2024，arXiv） | **NeurIPS 2024**（Advances in NeurIPS 37；Crossref DOI 10.52202/079017-2336） | emergence.md:72,97；risks.md:15,144,233,261,290；safety-control.md:15,120,269,299 |
| agentsociety-2025 | 预印本（2025，arXiv） | **iFuture 2026** 期刊论文（DOI 10.26599/if.2026.9710004，2026-07-27 在线，清华大学出版社/SciOpen） | emergence.md:72,96；social-sim.md:184,189,219,247；collective.md:15,125,248,276 |
| prompt-infection-2024 | 预印本（2024，arXiv） | **ESORICS 2025 International Workshops**，LNCS 2026（DOI 10.1007/978-3-032-16092-8_28；作者 Donghyun Lee, Mo Tiwari, Brando Miranda） | emergence.md:98；risks.md:292；safety-control.md:15,82,270,292,301 |
| social-conventions-2024 | 预印本（2024，arXiv） | **Science Advances 11(20), eadu9368 (2025)**（DOI 10.1126/sciadv.adu9368） | emergence.md:72,96；social-sim.md:220,248；collective.md:15,123,239,247,274 |
| guo-survey | 综述（arXiv 2024） | **IJCAI 2024**（Proceedings of IJCAI-24；Crossref DOI 10.24963/ijcai.2024/890） | judging.md:248,274；social-sim.md:250；collective.md:249,278；safety-control.md:271,297 |

未发现证据等级问题、可保留原标注的来源：TRAIL（arXiv 2025，预印本；OpenAlex 未见正式出版）、BattleAgentBench（arXiv 2024，预印本）、Multi-Agent Risks（技术报告 2025）、Anthropic/Cognition 工程博客（2025，一手）、Generative Agents（UIST 2023，同行评议）、AgentBench（ICLR 2024，同行评议）、AgentHarm（ICLR 2025，同行评议）。

建议：主代理先更新 `sources.json` 的 `venue`/`type`/`note`（必要时 `year`/`authors`），再批量替换正文标签；同时把各单元“证据以预印本为主”的框架句改为“以同行评议会议/期刊论文与预印本为主”。注意 `task-suites.md:85` 的 24%/34.4%/29.2 步明确来自 arXiv v1 表格，更新标签后仍需保留“arXiv v1”口径（或核对 NeurIPS 版本数字是否一致）。

### agt.multi.eval.task-suites 协作任务基准与终态评估

- [major] `task-suites.md:79,81,208,237,259`（以及 `eval.md:70,88`） — 原文：“MultiAgentBench（2025，预印本）”“第一，这是预印本”。核验：ACL 2025 Long Papers（DOI 10.18653/v1/2025.acl-long.421）。→ 改为“同行评议（ACL 2025；arXiv 2025）”，`task-suites.md:81` 的“这是预印本”改为“这是会议论文（ACL 2025）”或保留配置依赖的限定。
- [major] `task-suites.md:85,237,260`（以及 `eval.md:70,88`） — 原文：“TheAgentCompany（2024，预印本）”。核验：NeurIPS 2025（DOI 10.52202/085713-0315）。→ 改为“同行评议（NeurIPS 2025；arXiv 2024）”；正文引用的 30% 与 v1 的 24%/34.4% 仍标注 arXiv 版本。
- [major] `task-suites.md:97,237,262`（以及 `eval.md:12,70,88`） — 原文：“HAL（…，2025，预印本/评测基础设施）”。核验：ICLR 2026 proceedings（OpenAlex conference-paper 2026）。→ 改为“同行评议（ICLR 2026；arXiv 2025）/评测基础设施”。
- [nit] `task-suites.md:237` — “本单元的证据以**预印本**为主，辅以同行评议的单 Agent 基准与一手工程实践”：更新后应改为“以同行评议会议论文（ACL 2025、NeurIPS 2025、ICLR 2026、ICLR 2024）与预印本（BattleAgentBench）为主”。
- 其余未发现需修复问题。数值复算：排名翻转（0.6167/0.5033/0.55/0.73/0.5455/0.5909）、0.9^8=0.4305、0.9^4×0.95=0.6233、0.9^8×0.95=0.4090、每美元成功率 2.69/6.23/2.27、Wilson 区间 [0.2396,0.3746]、重置 7,000 s/116.7 min/7.3 min、HAL 串行 1,086.5 h/200 台 5.4 h 全部一致。亮点：基准五元组、invalid run 处理、TheAgentCompany v1 表格（24.0%/34.4%/29.2 步）与 MultiAgentBench Table 1（如 Meta-Llama-3.1-70B Minecraft TS 0.21/CS 75.00）均已核对；终态—里程碑权重翻转与顺序/并行乘积模型推导完整，是很好的教学算例。

### agt.multi.eval.process-metrics 过程指标与协作质量诊断

- [major] `process-metrics.md:119,242,264` — MAST 标“2025，预印本”。核验：NeurIPS 2025。→ “同行评议（NeurIPS 2025；arXiv 2025）”。
- [major] `process-metrics.md:242,265` — MultiAgentBench 标“预印本”。核验：ACL 2025。→ “同行评议（ACL 2025；arXiv 2025）”。
- [major] `process-metrics.md:242,267` — HAL 标“预印本/评测基础设施”。核验：ICLR 2026。→ “同行评议（ICLR 2026；arXiv 2025）/评测基础设施”。
- [major] `process-metrics.md:53,242,268` — AgentPrune 标“2024，预印本”。核验：ICLR 2025。→ “同行评议（ICLR 2025；arXiv 2024）”。
- [minor] `process-metrics.md:129` — 原文：“它包含 148 条人工标注轨迹，其中 144 条含错误”。核验：TRAIL 论文（arXiv:2505.08638v3 / ar5iv 全文）只报告 148 条轨迹、841 个错误、575 个 span 含至少一个错误、平均 5.68 个错误/轨迹；论文正文未出现“144 条含错误”。**需主代理复核** TRAIL 数据集卡是否给出 144/148；若无法核实，建议改为“148 条轨迹、841 个错误（平均 5.68 个/轨迹），575 个 span 含至少一个错误”。
- [nit] `process-metrics.md:53` — 原文：“同时保持或超过原拓扑表现”。核验：AgentPrune 摘要为“comparable results as state-of-the-art topologies at merely USD 5.6 cost compared to their USD 43.7”，未说“超过”。→ 建议改为“保持可比性能（comparable results）”。
- 其余未发现需修复问题。数值复算：里程碑 0.90、每里程碑 3,750 token、冗余 25%、角色熵 0.981、4×6×200+4×500×21=46,800、单 Agent 11,700、压缩后 28,800、节省 18,000（38.5%）、标签份额 39.3%/34.3%/26.4%、kappa 0.60、TRAIL 标注成本 2,960 min/49.3 h/USD 2,467、LLM 标注 USD 74（约 33 倍）、1,000 轨迹标注 USD 60 全部一致。亮点：$P_{\mathrm{terminal}}\le\min_\ell p_\ell\le\mathbb{E}[M]$ 不等式、共享历史 token 二次增长推导、MAST 多标签口径与 kappa 陷阱都讲得扎实。

### agt.multi.eval.judging Agent-as-a-Judge 与自动评审

- [major] `judging.md:13,248,270`（以及 `eval.md:70`） — Agent-as-a-Judge 标“2024，预印本”。核验：ICML 2025（PMLR v267, zhuge25a）。→ “同行评议（ICML 2025；arXiv 2024）”。
- [major] `judging.md:15,248,272` — MAST 标“2025，预印本”。核验：NeurIPS 2025。→ “同行评议（NeurIPS 2025；arXiv 2025）”。
- [major] `judging.md:248,273` — HAL 标“预印本/评测基础设施”。核验：ICLR 2026。→ “同行评议（ICLR 2026；arXiv 2025）/评测基础设施”。
- [major] `judging.md:248,274` — 原文：“综述 [LLM 多 Agent 综述](source:guo-survey)（2024，综述）”“综述（arXiv 2024）”。核验：IJCAI 2024（DOI 10.24963/ijcai.2024/890）。→ “同行评议会议综述（IJCAI 2024）”。
- [nit] `judging.md:137,214,266` — 原文：“$n\approx\frac{1.96^2\times0.1\times0.9}{0.05^2}\approx139$”。核验：精确值 138.2976；若要求样本量至少达到该值，向上取整为 139。→ 建议写“≈138.3，向上取整 139”，避免读者按四舍五入得到 138。
- [nit] `judging.md:43-56` — 原文：“定义（评分细则的四个维度）”，但加权分只有 $C,P,Q$ 三项（$S=w_C C+w_P P+w_Q Q$），证据要求是门控而非权重。→ 建议在定义处明确“证据要求不进入加权分，而是硬性前置条件：无证据的判断记 0 或 unverified，不能给满分”，避免读者以为漏了一个权重。
- [nit] `judging.md:13` — 原文：“DevAI 基准的 55 个真实 AI 开发任务”。核验：论文摘要为“55 realistic automated AI development tasks”，“realistic”是拟真/贴近真实，不等于真实生产任务。→ 建议改为“55 个拟真 AI 开发任务”或“贴近真实的 AI 开发任务”。
- 其余未发现需修复问题。数值复算：假通过 0.875→0.271、S_A=0.67/S_B=0.865、改权重 0.73/0.815、位置偏差 (0.65+0.40)/2=0.525、成本 600/1,312/2.62、kappa 0.3766、DevAI 365/55≈6.64、365×3=1,095 次/2,190 s/36.5 min、抽样 50 条标准误 0.0424/±8.3 个百分点、分层 960/1,160 美元全部一致。亮点：工具访问降低假通过概率的推导、顺序交换去偏、一致率 vs kappa 的混淆矩阵、评审安全失效面都具体可操作。

### agt.multi.eval.cost-stat 成本对齐、对照与统计显著性

- [blocker] `cost-stat.md:63`（以及 `cost-stat.md:133`） — 原文：“设 $p_{10}$ 为‘A 失败、B 成功’的比例，$p_{01}$ 为‘A 成功、B 失败’的比例，则差值 $\hat{p}_B-\hat{p}_A=p_{01}-p_{10}$”；`:133`：“$p_{10}=0.04$（A 败 B 成）、$p_{01}=0.24$（A 成 B 败）”。核验：按正文定义，$\hat p_B-\hat p_A=p_{10}-p_{01}=-0.20$，且与 40%/60% 边际矛盾（$p_{11}=0.16$ 时 $p_B=0.20$）；数值与公式实际使用的是标准约定 $p_{10}=P(A=1,B=0)=0.04$（A 成 B 败）、$p_{01}=P(A=0,B=1)=0.24$（A 败 B 成），此时 $p_{11}=0.36$、$p_B=0.60$、$p_B-p_A=0.20$、方差 $(0.04+0.24-0.20^2)/100=0.0024$。→ 建议把第 63 行改为“$p_{10}$ 为 A 成功、B 失败的比例，$p_{01}$ 为 A 失败、B 成功的比例”，第 133 行括号改为“（A 成 B 败）”“（A 败 B 成）”。
- [blocker] `cost-stat.md:117` — 原文：“$\frac{C_{\mathrm{succ,multi}}}{C_{\mathrm{succ,single}}}=\frac{2.50}{0.25}=10=\frac{\rho}{\Delta p/p_{\mathrm{single}}}=\frac{15}{0.60/0.40}=10$”。核验：$C_{\mathrm{succ,multi}}/C_{\mathrm{succ,single}}=\rho\cdot p_{\mathrm{single}}/p_{\mathrm{multi}}=\rho/(p_{\mathrm{multi}}/p_{\mathrm{single}})$；若按 $\Delta p/p_{\mathrm{single}}=0.20/0.40=0.5$，$15/0.5=30$，不是 10。数字 $15/(0.60/0.40)$ 对应的分母是 $p_{\mathrm{multi}}/p_{\mathrm{single}}$。→ 建议改为 $\frac{\rho}{p_{\mathrm{multi}}/p_{\mathrm{single}}}=\frac{\rho}{1+\Delta p/p_{\mathrm{single}}}$。
- [major] `cost-stat.md:149` vs `cost-stat.md:207` — 原文第 149 行：“墙钟缩短为 $13/5=2.6$ 倍，但 token 与调用成本约为 4 倍（子代理并行 + 编排/聚合开销）”；第 207 行：“并行版本的调用数为 4 个子代理 + 编排 + 聚合 = 6 次，而顺序版本为 4 次子任务 + 1 次汇总 = 5 次；成本约 1.2 倍，token 可能更高”。核验：按同一调用模型，调用次数是 $6/5=1.2$ 倍，不是 4 倍；4 倍只可能在“每个子代理都读取完整任务上下文”的 token 口径下成立，且需明确说明。→ 建议第 149 行改为“调用次数约 1.2 倍（6 次 vs 5 次）；若每个子代理都读取完整上下文，token 成本可接近 4 倍”，与示例四对齐。
- [major] `cost-stat.md:15,252,278`（MAST → NeurIPS 2025）、`cost-stat.md:252,277`（MultiAgentBench → ACL 2025）、`cost-stat.md:15,252,276`（HAL → ICLR 2026）、`cost-stat.md:15,252,279`（AgentPrune → ICLR 2025）。见 §2.0。`cost-stat.md:252` 的“本单元的证据包括**预印本**与**一手工程博客/技术报告**”应改为“会议论文、预印本与一手工程博客/技术报告”。
- [nit] `cost-stat.md:145` — 原文：“配对设计且相关系数 $\rho=0.5$ 时，所需样本量约减半（约 784 条/组）”。核验：$1-\rho$ 是连续结果配对设计的设计效应；二项配对比例的设计效应取决于不一致对 $p_{10},p_{01}$，不是 Pearson $\rho$。→ 建议注明“在连续/近似假设下，配对设计效应约 $1-\rho$；二项配对应以 $p_{10},p_{01}$ 计算”。
- [nit] `cost-stat.md:101-109` — 对数线性拟合用 $p_{\mathrm{multi}}(15)=0.60$ 反推单 Agent 斜率 $b=(0.60-0.40)/\ln15$，再“预测” $p_{\mathrm{single}}(15)=0.60$，这是同义反复的示意。→ 建议明确“若假设单 Agent 也服从对数线性且经过 (1,0.40) 与 (15,0.60)，则……”，避免读者误以为单 Agent 在 15 倍预算处实测为 0.60。
- 其余未发现需修复问题。数值复算：0.25/2.50、成本倍数 15、每成功成本倍数 10、边际成本 7（28 倍）、SE 0.0693/$z=2.89$、配对 SE 0.0490/$z=4.08$/降 29%、样本量 1,568/784、Wilson [0.309,0.498]/[0.502,0.691]、墙钟 13/5/2.6 与 13/7≈1.86、污染 56.8%（降 3.2 个百分点）、提示均值 0.5367/极差 0.13、5×100×5×3=7,500 次全部一致。亮点：等预算对照、每成功/边际成本、配对/非配对方差、污染与提示敏感性的结构很完整。

### agt.multi.emergence.social-sim 生成式智能体与社会模拟

- [major] `social-sim.md:87` — 原文：“风险在于：反思由 LLM 生成，可能把偶然事件过度概括、遗漏反例，或把推测写成事实；**洞察没有自动的来源标注**，后续检索可能把‘我猜’当成‘我记得’。……因此可复现的模拟应保留‘洞察—来源记忆’的链接”。核验：Park et al. 的反思提示明确要求模型“cite the particular records that served as evidence for the insights”，示例格式为 “insight (because of 1, 5, 3)”。→ 建议改为“论文的反思提示要求模型为洞察引用支持它的源记录（如 insight (because of 1, 5, 3)），但引用由 LLM 生成，可能漏引/误引；可复现实现应校验并保存‘洞察—来源记忆’链接，并在评估时区分观察与推断”。
- [minor] `social-sim.md:41,43,56,73-83` — 原文：“其中 $\Delta t_m$ 是当前时间与 $t_m$ 之差（小时）”，表格“$\Delta t_m$ 记忆距当前的时间差”。核验：论文的 recency 是 “exponential decay function over the number of sandbox game hours since the memory was last retrieved”（decay factor 0.995），即距上次被检索的时间，检索会刷新 recency。→ 建议把 $\Delta t_m$ 定义为“距该记忆上次被检索的小时数”，并说明检索刷新；若保留“距事件发生时间”的简化口径，需显式标注为简化版。
- [minor] `social-sim.md:45,168-172,236` — 原文：第 45 行“累计重要性超过阈值 $\tau=150$”，但第 87 行写“达到 $\tau=150$”，示例用 $\lceil150/6\rceil=25$、$\lceil150/10\rceil=15$、自测 $\lceil150/5\rceil=30$。核验：论文措辞为 “exceeds a threshold (150)”（严格大于）；若实现是 `> 150`，则 $25\times6=150$、$15\times10=150$、$30\times5=150$ 不触发，应分别为 26/16/31；若实现是 `>= 150`，则第 45 行“超过”应改为“达到或超过”。**需主代理复核** Park et al. 代码实现（`> 150` vs `>= 150`）并统一文字与示例。
- [major] `social-sim.md:184,189,219,247`（AgentSociety → iFuture 2026）、`social-sim.md:220,248`（Ashery/social-conventions → Science Advances 2025）、`social-sim.md:250`（Guo 综述 → IJCAI 2024），以及 `emergence.md:72,96`。见 §2.0。第 184 行“AgentSociety 是预印本平台论文”需改为“同行评议期刊论文（iFuture 2026；arXiv 2025）”。
- 其余未发现需修复问题。数值复算：半衰期 138.3 h/5.76 d、0.887/0.697/0.431、γ=0.99 时 69.0 h/2.9 d、γ=0.98 时 34.3 h、检索总分 2.351/1.998/1.595（未归一化 10.098/9.551/4.295）、反思阈值 19/25/15、分支过程 15/4/2.952、自测 2.087/1.495、17/30 全部一致（阈值严格大于的边界除外）。亮点：记忆流—反思—检索—计划链路、归一化前后排序、种子目标 vs 传播涌现的区分、外部效度边界都讲得清楚。

### agt.multi.emergence.collective 集体行为、规范与群体偏差

- [blocker] `collective.md:84` — 原文：“利用 $\sum_{j\ne i}x_j(t)=(N-1)\bar x(t)-x_i(t)=(N-1)\bar x(t)-(d_i(t)+\bar x(t))$，整理得 $d_i(t+1)=\left(1-\alpha-\frac{\alpha}{N-1}\right)d_i(t)$”。核验：正确恒等式为 $\sum_{j\ne i}x_j=N\bar x-x_i=(N-1)\bar x-d_i$；原文中间式错误（把 $(N-1)\bar x$ 再减 $x_i$ 会多出 $-\bar x$ 项），虽最终 $\rho=1-\alpha N/(N-1)$ 正确，但推导链不成立。→ 建议改为“$\sum_{j\ne i}x_j(t)=N\bar x(t)-x_i(t)=(N-1)\bar x(t)-d_i(t)$”，代入得 $x_i(t+1)=(1-\alpha)(\bar x+d_i)+\frac{\alpha}{N-1}((N-1)\bar x-d_i)=\bar x+\left(1-\alpha-\frac{\alpha}{N-1}\right)d_i$，故 $d_i(t+1)=\rho d_i(t)$。
- [minor] `collective.md:101` — 原文：“$P(\text{majority A})=\sum_{k=\lceil N/2\rceil}^{N}\binom{N}{k}p_0^k(1-p_0)^{N-k}$”。核验：对偶数 $N$，$\lceil N/2\rceil=N/2$ 会把平票计入“多数”；严格多数应为 $k=\lfloor N/2\rfloor+1$。本文示例 $N=5,25$ 为奇数，数值不受影响。→ 建议注明“$N$ 为奇数；偶数时取 $\lfloor N/2\rfloor+1$”。
- [minor] `collective.md:125,249` — 原文：“Multi-Agent Risks（2025，技术报告）则把群体偏差、协调失败与共谋列为需要群体层面评估的风险”“把群体偏差、协调失败与共谋列为多智能体风险”。核验：报告的三类 failure modes 是 miscoordination、conflict、collusion（协调失败、冲突、共谋），不含“群体偏差”。→ 建议改为“把协调失败（miscoordination）、冲突（conflict）与共谋（collusion）列为三类风险”；如需讨论群体偏差，另起句并引用具体实验（Ashery 等）。
- [major] `collective.md:15,123,239,247,274`（Ashery/social-conventions → Science Advances 2025）、`collective.md:15,125,248,276`（AgentSociety → iFuture 2026）、`collective.md:249,278`（Guo 综述 → IJCAI 2024）。见 §2.0。
- [nit] `collective.md:208` — 表格“完全图 | 快，$O(\log N)$ 量级轮数”。核验：固定 $\alpha$ 时完全图 $\rho=1-\alpha N/(N-1)\approx1-\alpha$，达到容差所需轮数为 $O(\log(1/\epsilon))$，与 $N$ 基本无关（在 $0<\rho<1$ 下）。→ 建议改为“$O(\log(1/\epsilon))$ 轮（固定 $\alpha$ 时与 $N$ 基本无关）”或说明是宽松上界。
- [nit] `collective.md:89-92` — 原文：“只要 $\lvert\rho\rvert<1$，偏差按几何级数收缩……$t\ge\frac{\ln(\epsilon/d_{\max}(0))}{\ln\rho}$”。核验：$\ln\rho$ 要求 $0<\rho<1$；当 $\alpha>(N-1)/N$ 时 $\rho<0$（如 $N=3,\alpha=1$ 时 $\rho=-0.5$），应使用 $\ln|\rho|$ 或加条件 $\alpha<\frac{N-1}{N}$。→ 建议补条件或改写为 $\ln|\rho|$。
- 其余未发现需修复问题。数值复算：$\rho=0.375$、$t\ge4.47$（第 5 轮）、$N=25$ 时 $\rho\approx0.479$、DeGroot 表（0.8000/0.3000/0.1125/0.0422/0.0158/0.0059 等）、$\alpha=0.25$ 时 0.123、多数概率 0.6826/0.8462、级联 0.70/0.845/0.5、SE 0.0696、区间 $[-5.6,21.6]$ 个百分点、$n=300$ 时 ±7.9 个百分点、$n\approx613$ 全部一致（DeGroot 中间推导除外）。亮点：从独立多数放大出发的反例很有说服力，消融对照表与级联贝叶斯推导都扎实。

### agt.multi.emergence.risks 多智能体风险：共谋、欺骗与协调

- [major] `risks.md:143`（以及 `risks.md:232`、`risks.md:260`） — 原文：“论文报告基准包含 110 个多步有害任务、11 类危害与 8 个工具”“110 个任务、11 类危害、8 个工具”。核验：AgentHarm 论文（arXiv:2410.09024v3）写 “110 unique and 330 augmented agentic behaviors across 11 harm categories using 104 distinct tools”，且 “Each behavior requires the coherent use of between 2 and 8 distinct tools”。→ 建议改为“110 个任务（含增强共 440 个）、11 类危害、104 种工具（每个行为使用 2–8 种工具）”。
- [major] `risks.md:15,144,233,261,290`（Secret Collusion → NeurIPS 2024）、`risks.md:292`（Prompt Infection → ESORICS 2025 Workshops, LNCS 2026）。见 §2.0。`risks.md:258` “仍以预印本、技术报告和模拟为主”应改为“以同行评议会议论文、预印本、技术报告和模拟为主”。
- [minor] `sources.json` 的 `prompt-infection-2024` 作者只写 “Donghyun Lee, Mo Tiwari”，Crossref 会议版为 “Donghyun Lee, Mo Tiwari, Brando Miranda”。→ 建议补全作者（不涉及正文）。
- 其余未发现需修复问题。数值复算：$\delta\ge(30+pF)/80$ 得 0.50/0.625/0.75/1.0；委托-代理 $b\ge c/\Delta p=20$，$b=10$ 时 4 vs 6、$b=21$ 时 12.8 vs 12.6；群体危害 9.61%/18.29%/33.24%、轨迹 18.21%；$\lceil\log_2 100\rceil=7$ bit、700/7,000 token、500 token 承载 5/0.5 bit、$1-0.9^{10}=0.651$ 全部一致。亮点：重复博弈与贴现阈值、委托-代理奖金门槛、群体危害率与隐写容量四组算例都很清晰；对模拟证据与基准证据的条件化解读也到位。

### agt.multi.emergence.safety-control 安全边界、监控与治理

- [blocker] `safety-control.md:118`（以及 `safety-control.md:204`、`safety-control.md:286`） — 原文：“按 Bonferroni 校正 $\alpha=0.05/1000=5\times10^{-5}$，需要 $z\approx3.29$，对应阈值 $120+3.29\sqrt{120}\approx156$ 条/小时（2.60 条/分钟）”。核验：$z=3.2905$ 对应单侧 $5\times10^{-4}$，不是 $5\times10^{-5}$；单侧 $5\times10^{-5}$ 需 $z\approx3.8906$，阈值 $120+3.8906\sqrt{120}\approx162.6$ 条/小时（约 2.71 条/分钟）；若按双侧 $5\times10^{-5}$ 则 $z\approx4.0566$，阈值约 164.4 条/小时（约 2.74 条/分钟）。结论“150 条/小时不显著”不变。→ 建议把三处的 $z\approx3.29$ 改为 $z\approx3.89$、阈值改为约 163 条/小时（2.71 条/分钟），并在正文说明采用单侧检验。
- [minor] `safety-control.md:47-50,136,208` — 符号冲突：审批定义/示例用 $L$ 表示损失规模（$pL>C$、$L=10^6$），但符号表第 64 行 $L$ 是“每条消息 token 数”，第 71 行损失规模记为 $L_{\text{loss}}$。→ 建议审批部分统一用 $L_{\text{loss}}$（或把消息长度改用 $\ell$）。
- [minor] `safety-control.md:112` vs `safety-control.md:193` — 第 112 行“若只抽样 10%，约 9 GB”（按含索引 90 GB × 10%），表第 193 行“10% 抽样 | 30 GB × 0.1 | 3 GB（原始）”。两个数在不同分母下都正确，但并列时易被误读为矛盾。→ 建议改为“含索引口径抽样 10% 约 9 GB；仅原始日志抽样约 3 GB”。
- [major] `safety-control.md:15,120,269,299`（Secret Collusion → NeurIPS 2024）、`safety-control.md:15,82,270,292,301`（Prompt Infection → ESORICS 2025 Workshops, LNCS 2026）、`safety-control.md:271,297`（Guo 综述 → IJCAI 2024）。见 §2.0。`safety-control.md:273` “当前证据以预印本、技术报告和模拟为主”应同步更新。
- [nit] `safety-control.md:136` — “有效 $p$ 检测率下降”：$p$ 是动作造成损失的概率，不是检测率。→ 建议改为“有效审查率/有效检测率下降”。
- 其余未发现需修复问题。数值复算：残余风险 0.06（降 94%）/相关 0.30、误报 14.26%、日志 1 GB/天、30 GB、90 GB、9 GB/3 GB、$z=2.74$/$p=0.0031$、$z=1.12$/$p=0.132$、三倍法则 60、Wilson 1.7%–13.7%、期望损失 10,000/1,000/100 全部一致（z=3.29 除外）。亮点：分层控制、影响半径、日志体量、泊松检测与多重比较、审批门槛与红队样本量都把“治理”落成了可计算判据。

## 3. 主题页发现

### `agt.multi.eval` 主题页（`src/content/handbook/agents/multi/eval.md`）

- 结构完整：模块问题与学习目标、知识树（四单元分工表）、技术演进位置、先修/关联/岗位、学习路线与成果、研究前沿、阅读顺序与检查方式；链接全部 4 个单元（各 2 次），另有 22 个站内链接与 3 个 `source:` 链接。
- SVG：`viewBox="0 0 760 170"`、`role="img"`、`aria-labelledby` 指向 `multi-eval-map-title`/`multi-eval-map-desc`（id 存在）、marker `multi-eval-map-arr` 已定义并被引用、四个框 + 三条顺序箭头 + 一条回流虚线；图示与“第四单元回流第一单元”的正文一致；XML 合法；`<figcaption>` 为纯文本。
- 不是单元摘要拼接：开篇用“算力/过程/统计”三个混淆源统领，知识树给出评估流水线与边界，路线 B 给出线上诊断路径，具备综合与导航价值。
- [major] `eval.md:12,68,70,88` — 证据标签与“证据以**预印本**为主”框架句：MAST（NeurIPS 2025）、MultiAgentBench（ACL 2025）、TheAgentCompany（NeurIPS 2025）、HAL（ICLR 2026）、Agent-as-a-Judge（ICML 2025）、AgentPrune（ICLR 2025）均已发表；应按 §2.0 更新，并把第 88 行改为“以同行评议会议论文（NeurIPS 2025、ACL 2025、ICML 2025、ICLR 2025/2026）与预印本（TRAIL、BattleAgentBench）为主”。
- [nit] `eval.md:70` — “AgentPrune（2024，预印本）则从通信冗余角度**证明**‘更多消息’并不等于‘更好协作’”：对一篇实证论文用“证明”过强，建议改为“展示/报告”。
- [nit] 篇幅：8,224 非空白字符（约 3,598 汉字），超过 content-brief 的 6,000 字符目标；内容密度高、无明显注水，但可考虑压缩重复的单元列表。

### `agt.multi.emergence` 主题页（`src/content/handbook/agents/multi/emergence.md`）

- 结构完整：七个 H2 区块齐全；链接全部 4 个单元（各 2 次），另有 24 个站内链接与 15 个 `source:` 链接。
- SVG：`viewBox="0 0 760 190"`、`role="img"`、`aria-labelledby` 指向 `emg-map-title`/`emg-map-desc`（id 存在）、marker `emg-arr` 已定义并被引用、四个框 + 底部“贯穿判据/证据分层”条 + 箭头；图示与正文“从叙事可信走向因果可识别”一致；XML 合法；`<figcaption>` 为纯文本。
- 不是单元摘要拼接：用“现象机制→群体识别→风险与证据→控制与治理”递进，并给出两组张力（规模与效度、能力与控制）与路线 B 诊断路径，综合度高。
- [major] `emergence.md:72,96,97,98` — Ashery 等（Science Advances 2025）、AgentSociety（iFuture 2026）、Secret Collusion（NeurIPS 2024）、Prompt Infection（ESORICS 2025 Workshops, LNCS 2026）均标“预印本”；按 §2.0 更新。
- [minor] `emergence.md:58` — SVG 证据分层文字“同行评议（UIST 2023、ICLR 2025）· 预印本（2024–2025）· 技术报告与一手研究（2025）”：来源更新后应补入 NeurIPS 2024/2025、ACL/ICML/ICLR 2025/2026、Science Advances 2025、IJCAI 2024、iFuture 2026，并把预印本范围收窄（TRAIL 等）。
- [nit] 篇幅：7,365 非空白字符（约 2,939 汉字），超过 6,000 字符目标；内容密度高、无明显注水。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| agt.multi.eval.task-suites | 无 | 无 | 边界清晰（过程/评审/统计分别指向 2/3/4 单元）；数据 minor：`agents.json` 该单元 `sources` 缺正文引用的 `agentbench`、`anthropic-multiagent` |
| agt.multi.eval.process-metrics | 无 | 无 | 边界清晰；数据 minor：`agents.json` 该单元 `sources` 缺 `agentprune-2024`、`anthropic-multiagent` |
| agt.multi.eval.judging | 无 | 无 | 边界清晰（LLM-as-a-Judge 一般偏差归 `ev.eval.judge`）；数据 minor：`agents.json` 该单元 `sources` 缺 `why-multi-fail` |
| agt.multi.eval.cost-stat | 无 | 无 | 边界清晰（单 Agent 成本分解归 `harness.eval.cost-observability`）；数据 sources 完整；存在 blocker 公式/标签问题 |
| agt.multi.emergence.social-sim | 无 | 无 | 边界清晰（群体因果识别归 collective，风险归 risks，治理归 safety-control）；数据 minor：`agents.json` 该单元 `sources` 缺 `social-conventions-2024`、`multiagent-risks`、`guo-survey` |
| agt.multi.emergence.collective | 无 | 无 | 边界清晰（投票/共识设计归 `coordination.consensus`）；数据 minor：`agents.json` 该单元 `sources` 缺 `guo-survey` |
| agt.multi.emergence.risks | 无 | 无 | 边界清晰（监控/审批实现归 safety-control）；数据 minor：`agents.json` 该单元 `sources` 缺 `prompt-infection-2024` |
| agt.multi.emergence.safety-control | 无 | 无 | 边界清晰（沙箱/网关实现归 `agt.infra`，自修改风险归 `evolve.risks`）；数据 minor：`agents.json` 该单元 `sources` 缺 `prompt-infection-2024` |

- keypoints：8 个单元全部实质覆盖（逐条核对 `agents.json` 的 keypoints 1–5；没有只出现关键词的情况）。
- 九类认知要素：8 个单元均实质具备（问题动机、先修直觉、定义假设、推导机制、伪代码/复杂度、手算示例、对比权衡、误区/反例、前沿/开放问题、自测、参考与覆盖边界），未见模板化堆砌或空泛段落。
- 误区：每单元 6–8 条，均说明假设被破坏后的现象；自测：每单元 3–5 题，均有可核对要点。
- 跨单元重复：最长公共子串主要为引用条目/SVG 样板/边界声明（最大 80 字含引用），未发现长段复制；`agents-audit` 未对这两个主题报 overlap。

## 5. 门禁输出

- `node scripts/check-agents-topic.mjs agt.multi.eval` → **count: 0**，`problems: []`。
  - task-suites：chars 14738，cjk 7828，formulas 118，tables 29，codeBlocks 1，sourceLinks 11，internalLinks 17
  - process-metrics：15313 / 7629 / 141 / 30 / 1 / 14 / 15
  - judging：14022 / 7525 / 171 / 29 / 1 / 13 / 12
  - cost-stat：15974 / 7741 / 119 / 33 / 1 / 17 / 13
  - eval 主题页：8224 / 3598 / 0 / 6 / 0 / 3 / 22
- `node scripts/check-agents-topic.mjs agt.multi.emergence` → **count: 0**，`problems: []`。
  - social-sim：11915 / 6953 / 104 / 40 / 1 / 5 / 10
  - collective：12822 / 6925 / 147 / 47 / 1 / 5 / 11
  - risks：12505 / 7579 / 107 / 50 / 1 / 5 / 11
  - safety-control：14118 / 8574 / 118 / 57 / 1 / 6 / 14
  - emergence 主题页：7365 / 2939 / 0 / 6 / 0 / 15 / 24
- `node scripts/agents-audit.mjs`：issues 0，warnings 1（`agt.infra.runtime.hardening|agt.infra.runtime.userspace-kernel` 的 overlap，与本报告范围无关）。
- 人工核对：无 H1、无标题公式、无占位语、表格公式无裸 `|`、站内/来源链接全部可解析、SVG XML 合法、figcaption 纯文本、frontmatter 的 uid/kind/title/order/reviewed/status 与数据一致。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/agents/multi/eval/cost-stat.md:63,133` — p10/p01 定义写反，与公式和 40%/60% 边际矛盾；建议按标准约定改为 $p_{10}$=A 成功 B 失败=0.04、$p_{01}$=A 失败 B 成功=0.24，并同步第 133 行括号。
2. [blocker] `src/content/handbook/agents/multi/eval/cost-stat.md:117` — 每成功成本倍数公式 `ρ/(Δp/p_single)` 错误（会得 30）；应为 `ρ/(p_multi/p_single)`（= `ρ/(1+Δp/p_single)`，得 10）。
3. [blocker] `src/content/handbook/agents/multi/emergence/collective.md:84` — DeGroot 推导中间恒等式错误：`Σ_{j≠i}x_j = N x̄ − x_i = (N−1)x̄ − d_i`，不是 `(N−1)x̄ − x_i`；最终 $\rho=1-\alpha N/(N-1)$ 正确，需补完整正确推导。
4. [blocker] `src/content/handbook/agents/multi/emergence/safety-control.md:118,204,286` — Bonferroni 校正 z≈3.29 对应单侧 5×10⁻⁴；α=5×10⁻⁵ 单侧应为 z≈3.89、阈值约 163 条/小时（2.71 条/分钟）（双侧 z≈4.06、阈值约 164）；结论“150 不显著”不变，三处同步修改。
5. [major] `src/content/handbook/agents/multi/emergence/risks.md:143,232,260` — AgentHarm “8 个工具”错误；论文为 110 个任务（含增强 440 个）、11 类危害、104 种工具（每个行为 2–8 种工具）。
6. [major] `src/content/handbook/agents/multi/emergence/social-sim.md:87` — “洞察没有自动的来源标注”与 Park et al. 反思提示（要求引用源记录，如 `insight (because of 1, 5, 3)`）不符；改为“引用由 LLM 生成，可能漏引/误引，需校验并保存洞察—来源链接”。
7. [major] `src/content/handbook/agents/multi/eval/cost-stat.md:149` vs `:207` — “token 与调用成本约为 4 倍”与示例“调用数 6 vs 5，成本约 1.2 倍”矛盾；按调用次数改为 1.2 倍，并说明 token 4 倍仅在每个子代理读完整上下文时成立。
8. [major] 11 个来源的证据等级/venue 元数据过时（正文与 `sources.json` 均需更新；按 §2.0 表批量替换，并同步“证据以预印本为主”的框架句与 SVG 证据分层）：
   - `why-multi-fail` → NeurIPS 2025（10.52202/085713-4082）：eval.md:12,68,88；process-metrics.md:119,242,264；judging.md:15,248,272；cost-stat.md:15,252,278
   - `multiagentbench-paper` → ACL 2025（10.18653/v1/2025.acl-long.421）：eval.md:70,88；task-suites.md:79,81,208,237,259；process-metrics.md:242,265；cost-stat.md:252,277
   - `hal-2025` → ICLR 2026（proceedings.iclr.cc 2026）：eval.md:12,70,88；task-suites.md:97,237,262；process-metrics.md:242,267；judging.md:248,273；cost-stat.md:15,252,276
   - `agent-as-judge` → ICML 2025（PMLR v267）：eval.md:70；judging.md:13,248,270
   - `agentprune-2024` → ICLR 2025（proceedings.iclr.cc 2025）：eval.md:70,88；process-metrics.md:53,242,268；cost-stat.md:15,252,279
   - `theagentcompany-paper` → NeurIPS 2025（10.52202/085713-0315）：eval.md:70,88；task-suites.md:85,237,260（保留 arXiv v1 的 24%/34.4% 口径）
   - `secret-collusion-2024` → NeurIPS 2024（10.52202/079017-2336）：emergence.md:72,97；risks.md:15,144,233,261,290；safety-control.md:15,120,269,299
   - `agentsociety-2025` → iFuture 2026（10.26599/if.2026.9710004）：emergence.md:72,96；social-sim.md:184,189,219,247；collective.md:15,125,248,276
   - `prompt-infection-2024` → ESORICS 2025 Workshops, LNCS 2026（10.1007/978-3-032-16092-8_28；补作者 Brando Miranda）：emergence.md:98；risks.md:292；safety-control.md:15,82,270,292,301
   - `social-conventions-2024` → Science Advances 11(20), eadu9368 (2025)（10.1126/sciadv.adu9368）：emergence.md:72,96；social-sim.md:220,248；collective.md:15,123,239,247,274
   - `guo-survey` → IJCAI 2024（10.24963/ijcai.2024/890）：judging.md:248,274；social-sim.md:250；collective.md:249,278；safety-control.md:271,297
9. [minor] `src/content/handbook/agents/multi/eval/process-metrics.md:129` — “144 条含错误”未在 TRAIL 论文中核实；论文报告 148 条轨迹、841 个错误、575 个 span 含至少一个错误、平均 5.68 个错误/轨迹；需复核数据集卡或改用论文口径。
10. [minor] `src/content/handbook/agents/multi/emergence/social-sim.md:41,43,56,73-83` — recency 的 Δt 应为“距上次被检索的小时数”（检索刷新 recency），不是距事件发生时间；按论文实现修正定义/表格/示例口径。
11. [minor] `src/content/handbook/agents/multi/emergence/social-sim.md:45,168-172,236` — 反思阈值“超过”与 ceil 示例在恰好 150 时边界不一致（6×25、10×15、5×30）；需复核实现是 `>150` 还是 `>=150`，若严格大于则改为 26/16/31，否则把“超过”改为“达到或超过”。
12. [minor] `src/content/handbook/agents/multi/emergence/collective.md:125,249` — Multi-Agent Risks 三类 failure modes 是 miscoordination、conflict、collusion；不要写成“群体偏差、协调失败与共谋”。
13. [minor] `src/content/handbook/agents/multi/emergence/safety-control.md:47-50,136,208` — 审批部分的 $L$ 与符号表的 $L$（每条消息 token 数）冲突；统一用 $L_{\text{loss}}$。
14. [minor] `src/content/handbook/agents/multi/emergence/safety-control.md:112` vs `:193` — “抽样 10% 约 9 GB”（含索引）与“3 GB（原始）”口径不同，需写清分母。
15. [minor] `src/content/handbook/agents/multi/emergence/collective.md:101` — 偶数 N 的多数公式应取 $\lfloor N/2\rfloor+1$（当前 $\lceil N/2\rceil$ 含平票）；示例为奇数不受影响。
16. [minor] 数据 `agents.json` 单元 `sources` 与正文引用不齐：task-suites 缺 `agentbench`、`anthropic-multiagent`；process-metrics 缺 `agentprune-2024`、`anthropic-multiagent`；judging 缺 `why-multi-fail`；social-sim 缺 `social-conventions-2024`、`multiagent-risks`、`guo-survey`；collective 缺 `guo-survey`；risks/safety-control 缺 `prompt-infection-2024`。若 `sources` 只列核心来源可不改，但建议与正文对齐。
17. [minor] `sources.json` `prompt-infection-2024` 作者缺 Brando Miranda（Crossref 会议版三位作者）。
18. [nit] `judging.md:137,214,266` — $n\approx138.3$，向上取整 139；建议写明“≈138.3，向上取整 139”。
19. [nit] `judging.md:43-56` — “四个维度”但加权分只有三项；明确证据要求是硬门控/记 0，不占权重。
20. [nit] `judging.md:13` — “55 个真实 AI 开发任务”宜改为“55 个拟真/贴近真实的 AI 开发任务”（realistic）。
21. [nit] `cost-stat.md:145` — 配对设计效应 $\rho=0.5$ 是连续/近似口径；二项配对需用 $p_{10},p_{01}$ 计算。
22. [nit] `cost-stat.md:101-109` — 对数线性拟合用多 Agent 点反推单 Agent 斜率，需说明是“若单 Agent 也经过 (1,0.40) 与 (15,0.60)”的示意。
23. [nit] `collective.md:208` 完全图“$O(\log N)$ 量级轮数”宜改为 $O(\log(1/\epsilon))$（固定 $\alpha$ 时与 N 基本无关）；`collective.md:89-92` 补 $0<\rho<1$ 条件或使用 $\ln|\rho|$。
24. [nit] `safety-control.md:136` — “有效 $p$ 检测率下降”改为“有效审查率/有效检测率下降”（$p$ 是损失概率）。
25. [nit] `process-metrics.md:53` — “保持或超过原拓扑表现”改为“保持可比性能”（摘要为 comparable results）。
26. [nit] `eval.md:70` — “AgentPrune……证明”改为“展示/报告”。
27. [nit] 主题页篇幅：`eval.md` 8,224 非空白字符、`emergence.md` 7,365，均超过 6,000 字符目标；可压缩重复的单元清单。
28. [nit] `emergence.md:58` — SVG 证据分层文字需随来源更新（补 NeurIPS/ACL/ICML/ICLR/Science Advances/IJCAI/iFuture，收窄预印本范围）。

## 7. 亮点与总体判断

**总体判断：两个主题均建议“Fail（修复后复核）”。** 内容骨架、九类认知要素、边界声明与教学价值都很高；阻断项集中在 4 处局部公式/推导/数值，修复成本低。修复 4 个 blocker 后，`agt.multi.eval` 与 `agt.multi.emergence` 均可达到 Pass with fixes；11 个来源的证据等级更新是跨两个主题的系统性 major，建议先改 `sources.json` 再批量替换正文标签。

**可保留的优质解释/算例：**
- `eval/task-suites`：基准五元组与 invalid run、加权终态—里程碑分数与排名翻转、顺序/并行乘积模型、Wilson 区间与重置成本账本；所有数字复算一致，TheAgentCompany v1 的 24%/34.4%/29.2 步与 MultiAgentBench Table 1 均核对过。
- `eval/process-metrics`：$P_{\mathrm{terminal}}\le\min_\ell p_\ell\le\mathbb{E}[M]$、共享历史 token 二次增长、MAST 多标签口径与 kappa 陷阱、TRAIL 标注成本—自动化边界；数字全部一致。
- `eval/judging`：工具访问降低假通过概率、顺序交换去偏、一致率 vs kappa、分层抽样成本；推导与数字扎实（n≈139 只是取整表述）。
- `eval/cost-stat`：每成功/边际成本、等预算对照、配对/非配对方差、污染与提示敏感性；除 p10/p01 标签与每成功成本倍数符号外，其余公式与算例均正确。
- `emergence/social-sim`：记忆流—反思—检索—计划链路、半衰期与归一化排序、种子目标 vs 传播涌现、外部效度边界；除“来源标注”一句与 recency/阈值边界外，机制与算例扎实。
- `emergence/collective`：独立多数放大的反例、DeGroot 收缩、贝叶斯级联阈值、消融样本量；除 DeGroot 中间恒等式外，最终结果与数值正确。
- `emergence/risks`：重复博弈共谋阈值、委托-代理奖金、群体危害率与隐写容量；AgentHarm 工具数需修正，其余证据解读条件化得当。
- `emergence/safety-control`：分层控制、影响半径、日志体量、泊松检测与多重比较、审批门槛、红队样本量；除 z=3.29 外，数值与设计判据都很具体。

**残余风险：**
- 来源更新后需复核“出版版本 vs arXiv 版本”的数字口径：尤其 TheAgentCompany（v1 表格 24%/34.4%/29.2 步）、MultiAgentBench（3% 里程碑提升、gpt-4o-mini 最高任务分）、HAL（21,730 次/USD 40k/2.5B token）在 NeurIPS/ACL/ICLR 版本中是否与 arXiv 一致；若不逐一核对，建议在正文保留“arXiv 版本”标注并另注会议版。
- `sources.json` 更新后应重跑 `check-agents-topic` 与渲染扫描；`guo-survey`、`social-conventions-2024` 等来源的 `year`/`venue`/`type` 变更可能影响 `agents.json` 的展示与筛选。
- 两个主题的 `agents.json` 单元 `sources` 列表与正文引用不完全对齐（§6 第 16 条），建议一并整理。

---
uid: ev.eval.agent
kind: topic
title: Agent 与多轮任务评估
description: 从环境型基准、pass^k 可靠性、轨迹过程质量到预算与成本，建立多轮工具型 Agent 任务评估的测量口径、手算方法、证据标准与边界。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

评测对象从单题回答转为系统内完成任务后，分数含义改变：Agent 要读政策、调用工具、多轮对话、修改状态，并在有限步数与预算内交付可检验终态。同一模型可能某次改对、另一天因措辞或改版失败，或终态正确却绕过权限、在 4k 预算下溃败而在无限预算下刷高分。不写清环境版本、模拟用户、重复次数、过程判据与预算，“成功率”就无法预测部署。

本主题回答：环境如何构造、终态如何判定；多次运行是否稳定、终态正确是否等于过程安全；轨迹首错在哪、错误如何放大；固定预算下成功率如何随截断、重试与部分完成变化。学完应能：

1. 说明终态判定、模拟用户与版本条件如何影响可比性，并复算微/宏平均与判定器误差。
2. 推导 pass@k 与 pass^k 的无偏估计，计算异质性、相关性与过程安全差额。
3. 定义步骤正确性、首错定位与错误传播，识别事后倒推与裁判偏差，设计前缀因果协议。
4. 构建成本账本、预算—成功率曲线、重试模型与部分完成分，报告 Pareto 前沿与区间。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 回答的问题 | 核心口径 |
| --- | --- | --- | --- |
| 1 | [环境型基准：τ-bench、WebArena、OSWorld 与 GAIA](unit:ev.eval.agent.environments) | 环境如何构造？终态测什么？ | 终态谓词、合规成功、判定器误差、微/宏平均、漂移 |
| 2 | [可靠性：pass^k、多轮一致性与终态 vs 过程](unit:ev.eval.agent.reliability) | 多次运行是否稳定？终态是否安全？ | pass@k/pass^k 估计、异质性、相关性、失败模式 |
| 3 | [轨迹评估与过程质量](unit:ev.eval.agent.trajectory) | 首错在哪？如何传播？ | 首错定位、MAE 基线、乘性传播、前缀因果裁判 |
| 4 | [成本、预算与部分完成](unit:ev.eval.agent.cost) | 固定预算成功率多少？ | 成本账本、每成功成本、S(B) 曲线、重试、Pareto |

<figure class="theory-figure">
<svg viewBox="0 0 720 64" role="img" aria-labelledby="agent-map-title agent-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="agent-map-title">Agent 评估四单元</title>
<desc id="agent-map-desc">环境基准、可靠性、轨迹质量、成本预算依次相连，虚线表示预算反馈约束环境复测。</desc>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="4" y="8" width="150" height="32" rx="6" fill="#eef6f4" stroke="#057465"/>
<text x="16" y="29">1 环境基准</text>
<rect x="190" y="8" width="150" height="32" rx="6" fill="#f6f8fb" stroke="#4a63a8"/>
<text x="202" y="29">2 可靠性</text>
<rect x="376" y="8" width="150" height="32" rx="6" fill="#fff7ea" stroke="#b57b22"/>
<text x="388" y="29">3 轨迹质量</text>
<rect x="562" y="8" width="150" height="32" rx="6" fill="#f3f0fa" stroke="#5b4b9a"/>
<text x="574" y="29">4 成本预算</text>
<text x="158" y="30">→</text><text x="344" y="30">→</text><text x="530" y="30">→</text>
<path d="M 640 46 C 500 60, 200 60, 70 46" fill="none" stroke="#8aa0b3" stroke-width="1.2" stroke-dasharray="4 4"/>
</g>
</svg>
<figcaption>图 1：四个单元从环境、可靠性、轨迹到成本排列，虚线表示预算反馈约束复测。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [模型与 Agent 评估演进主线](story:ev.eval) 中，本主题沿“技术突破”“方法分化”与“前沿探索”阶段展开（2023–2026）。AgentBench（[AgentBench](source:agentbench)，同行评议，ICLR 2024）、[WebArena](source:webarena-2023)、[τ-bench](source:taubench-2024)、[OSWorld](source:osworld-2024) 与 [GAIA](source:gaia-2023) 把评测推进到多环境、网站、工具-用户对话、桌面与检索任务，均以终态正确为主读数，也暴露模拟用户与环境版本问题。

2025–2026 年沿三条线推进：**动态异步与长程**——[GAIA2](source:gaia2-2026)（会议，ICLR 2026 Oral）、[τ²-bench](source:tau2-bench-2025)（预印本）与 [Terminal-Bench](source:terminal-bench-2026)（预印本）引入时间约束、双控制与容器终端；**过程与可靠性**——[ProcessBench](source:processbench-2024)（同行评议，ACL 2025）、[AgentRewardBench](source:agentrewardbench-2025)（预印本）与 TRAIL（预印本）转向步骤与首错；**成本与基础设施**——[HAL](source:hal-2025)、[TheAgentCompany](source:theagentcompany-paper)与 [MLE-bench](source:mle-bench-2024)（预印本）强调检查点、日志与成本；综合见 [Agent 评估综述](source:eval-agent-survey-2025)（会议，ACL Findings 2025）。2026 年审计发现某些 harness 优势并非对所有模型一致（[Harness 排行榜审计](source:harness-leaderboard-audit-2026)，预印本），故环境版本、模拟用户、重复次数与预算是测量条件。

## 先修、关联与岗位路线

硬先修是 [评估理论、指标与基准设计](topic:ev.eval.theory)；统计推导见 [统计显著性与不确定性](topic:ev.eval.stats)。边界：[Harness 评估与可观测性](topic:agt.harness.eval) 管重试、日志与回归门禁；[多 Agent 评估](topic:agt.multi.eval) 管通信与协调失败；[Agent 安全与权限滥用](topic:ev.safe.agent) 与 [安全与红队评估](topic:ev.eval.safety) 管攻击面与 ASR/误拒；[长上下文评估](topic:ev.eval.context) 展开动态异步与多会话；[应用评估与质量门禁](topic:app.product.eval) 管回放与 SLO。岗位上是 [Agent 应用工程师](path:agent-app)、[Agent Harness 工程师](path:agent-harness) 与 [AI 评估与安全工程师](path:eval-safety) 的核心阶段，并为 [LLM 应用工程师](path:llm-app) 与 [对齐与可解释性研究员](path:alignment-research) 打基础。

## 学习路线与学习成果

**路线 A（系统学习）**：环境 → 可靠性 → 轨迹 → 成本；后一单元复用前一单元的终态判据、任务级抽样与失败样本。**路线 B（问题切入）**：单次成功但上线不稳 → [可靠性](unit:ev.eval.agent.reliability) 的 pass^k 与相关性；终态对但过程越权 → [轨迹评估与过程质量](unit:ev.eval.agent.trajectory)；环境改版掉分 → [环境型基准](unit:ev.eval.agent.environments) 的漂移与构成；预算内失败 → [成本、预算与部分完成](unit:ev.eval.agent.cost)。**路线 C（复现）**：追问 $N$、运行次数、镜像、模拟用户、判定脚本与预算，复算区间、pass^k、首错 MAE 或预算曲线。

可观察成果：① 写出终态/合规判定、预算与重复协议并算带区间成功率；② 区分 pass@k 与 pass^k，手算无偏估计、相关性修正与安全成功差额；③ 设计前缀因果过程评估与人工抽检；④ 画预算—成功率曲线、算每成功成本与部分完成分并给 Pareto 前沿。

## 研究前沿与开放问题

2024–2026 年的前沿是“测量条件标准化”：GAIA2（会议）、τ²-bench（预印本）与 Terminal-Bench（预印本）要求记录事件调度、用户策略、镜像与预算；ProcessBench（同行评议，ACL 2025）显示首错定位难于判断答案对错，AgentRewardBench（预印本）显示自动轨迹裁判不可靠，Agent-as-a-Judge（[Agent-as-a-Judge](source:agent-as-judge)，同行评议，ICML 2025）用工具化评审器检查中间产物；HAL（同行评议，ICLR 2026）与 TheAgentCompany（同行评议，NeurIPS 2025）推动日志、检查点与成本记录，[AI Agents That Matter](source:agents-matter-2024)（期刊，TMLR 2025）批评只报最高成功率。

争议：① 环境分数的部署预测效度与任务构成外推；② 动态异步环境中的运行独立性与 pass^k 解释；③ 过程裁判看到多少未来信息；④ 成本、并发与部分完成如何跨模型/harness 归一化、里程碑权重如何防操纵；⑤ 私有集与 harness 差异的选择偏差如何审计。更可靠的报告是随环境版本、重复次数、过程口径与预算阈值变化的测量及区间。

## 单元阅读顺序与检查方式

建议按 1→2→3→4 阅读并完成自测：

1. [环境型基准](unit:ev.eval.agent.environments)：说明终态与合规成功差别，比较四基准环境、判据与风险，手算构成变化导致的微/宏平均反转。
2. [可靠性](unit:ev.eval.agent.reliability)：从 $n$ 次运行、$c$ 次成功算 pass@k 与 pass^k；解释 Jensen 差、相关运行修正与不安全成功占比。
3. [轨迹评估与过程质量](unit:ev.eval.agent.trajectory)：算首错定位精确率、MAE 与随机基线；用 $e,a,b$ 算事后倒推与同终态条件准确率；说明可恢复错误为何使二分查找失效。
4. [成本、预算与部分完成](unit:ev.eval.agent.cost)：写成本账本，手算重试的 $S_m$ 与 $c/p$；区分筛选与截断，算部分完成配对差与标准误，画预算—成功率与 Pareto。

检查标准是“给定配置能否复算”：给定环境版本、任务数、重复次数、模拟用户、判定器误判率与预算，应写出配置、公式、数值、区间与失效条件；只背基准名则尚未掌握。跨主题问题转交 [统计显著性与不确定性](topic:ev.eval.stats)、[Harness 评估与可观测性](topic:agt.harness.eval)、[多 Agent 评估](topic:agt.multi.eval) 与 [安全与红队评估](topic:ev.eval.safety)。

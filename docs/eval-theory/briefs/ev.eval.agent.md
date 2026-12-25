# 写作简报 · Agent 与多轮任务评估

- 主题 ID：`ev.eval.agent`
- 所属方向：`ev.eval` · 模型与 Agent 评估
- 主题页文件：`src/content/handbook/eval/eval/agent.md`
- 单元目录：`src/content/handbook/eval/eval/agent/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：ev.eval.theory
- 相关主题：agt.harness.eval, agt.multi.eval, ev.eval.stats, ev.safe.agent
- 方向调研笔记：`docs/eval-theory/research/ev.eval.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

Agent 评估从单轮回答转向多步交互、工具调用与终态验证。τ-bench、WebArena、OSWorld、GAIA 和 AgentBench 覆盖工具-用户交互、网页、操作系统与通用助手；关键是终态与过程指标、pass^k 可靠性、轨迹错误传播以及 token/工具成本。

## 本模块知识单元（按顺序写独立文件）

### 1. 环境型基准：τ-bench、WebArena、OSWorld 与 GAIA（`ev.eval.agent.environments`）
- 文件：`src/content/handbook/eval/eval/agent/environments.md`
- order：1
- 摘要：环境型基准把模型放入模拟或真实系统，以可执行终态检验任务完成。τ-bench 模拟工具调用与用户对话，WebArena 使用真实网站环境，OSWorld 操作真实桌面与应用，GAIA 测需要搜索和工具的通用助手；环境版本与可复现性直接影响可比性。
- 必须覆盖的要点：
  - τ-bench 模拟工具调用与政策约束下的用户对话，检查数据库终态与行为合规
  - WebArena 在自托管网站环境执行真实任务，用程序化状态校验成功率
  - OSWorld 在真实操作系统桌面测多应用、跨步骤的 computer-use 任务
  - GAIA 用需检索、工具和多步推理的真实问题评估通用助手，答案短且可验证
  - GAIA2 引入动态异步环境与时间约束，τ²-bench 测双控制对话，Terminal-Bench 覆盖终端长程任务；环境版本与模拟用户影响可比性
- 绑定来源 ID：taubench-2024、webarena-2023、gaia2-2026、tau2-bench-2025、terminal-bench-2026

### 2. 可靠性：pass^k、多轮一致性与终态 vs 过程（`ev.eval.agent.reliability`）
- 文件：`src/content/handbook/eval/eval/agent/reliability.md`
- order：2
- 摘要：Agent 的单次成功不代表稳定可用。pass@k 衡量至少一次成功，pass^k 衡量连续 k 次都成功，后者更能暴露脆弱性；终态校验客观但忽略过程中越权、冗余和高风险操作，需要结合过程指标与成本一起报告。
- 必须覆盖的要点：
  - pass@k 看「至少成功一次」，pass^k 看「连续 k 次都成功」，后者揭示部署可靠性
  - τ-bench 用 pass^k 显示同一任务多次运行的稳定性远低于单次上限；τ²-bench 与 GAIA2 增加双控制与动态异步条件
  - 终态验证客观，但忽略过程安全、越权、冗余步骤与中间错误，需行为指标补充
  - 报告应包含轨迹长度、工具错误率、失败模式分布与成本，而非单次最高分
- 绑定来源 ID：taubench-2024、tau2-bench-2025、gaia2-2026

### 3. 轨迹评估与过程质量（`ev.eval.agent.trajectory`）
- 文件：`src/content/handbook/eval/eval/agent/trajectory.md`
- order：3
- 摘要：轨迹包含思考、工具调用、观察与中间状态，是诊断 Agent 能力的核心数据。过程评估可检查步骤正确性、冗余、恢复与错误传播；AgentBench 以多环境提供横向对比，但需防止“看终态倒推过程”的评估偏差。
- 必须覆盖的要点：
  - 轨迹评估检查每步动作、工具参数、观察结果以及是否遵循安全与任务约束
  - 过程评分可用规则或 LLM-as-a-Judge，但需防止事后倒推与裁判偏见（Agent-as-a-Judge、AgentRewardBench、ProcessBench）
  - 错误传播：早期检索或解析错误会在后续步骤放大，应定位首个错误点
  - 多 Agent 评估（通信成本、角色分工、协调失败）归 agt.multi.eval，本单元仅作交叉引用
- 绑定来源 ID：agentbench、taubench-2024、agentrewardbench-2025、processbench-2024、agent-as-judge、trail-2025

### 4. 成本、预算与部分完成（`ev.eval.agent.cost`）
- 文件：`src/content/handbook/eval/eval/agent/cost.md`
- order：4
- 摘要：Agent 任务通常受预算与时间限制，报告成功率时必须同时给出 token、工具调用费、墙钟时间与并发需求。部分完成可以给里程碑分提高区分度，但评分细则需固定；预算截断、超时与重试策略应被视为实验条件的一部分。
- 必须覆盖的要点：
  - 成功率与 token、工具费用、运行时间、并发需求通常单调相关但边际递减，不能用线性「成正比」假设，必须同时报告预算—成功率曲线
  - 部分完成可按里程碑给分，提高小样本区分度，但评分细则与决策点需固定
  - 长程任务中预算截断、超时、重试与上下文压缩策略会改变成功率
  - 部署评估应报告预算—成功率曲线，而非只给无限预算下的最佳结果
  - 成本—成功率 Pareto 与长程预算截断是评估条件的一部分（HAL、TheAgentCompany、Terminal-Bench），应报告预算—成功率曲线
- 绑定来源 ID：gaia-2023、osworld-2024、hal-2025、theagentcompany-paper、terminal-bench-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `taubench-2024` · paper · 2024 · τ-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains — Shunyu Yao et al.；同行评议（ICLR 2025）；τ-bench 工具-用户交互基准 https://arxiv.org/abs/2406.12045
- `webarena-2023` · paper · 2023 · WebArena: A Realistic Web Environment for Building Autonomous Agents — Shuyan Zhou et al.；同行评议（ICLR 2024）；自托管真实网页环境 https://arxiv.org/abs/2307.13854
- `gaia2-2026` · paper · 2026 · Gaia2: Benchmarking LLM Agents on Dynamic and Asynchronous Environments — Romain Froger, Pierre Andrews, Matteo Bettini et al.；ICLR 2026 Oral；GAIA2 动态异步环境中的 Agent 评测，引入时间约束与模糊性 https://arxiv.org/abs/2602.11964v1
- `tau2-bench-2025` · paper · 2025 · $τ^2$-Bench: Evaluating Conversational Agents in a Dual-Control Environment — Victor Barres, Honghua Dong, Soham Ray et al.；预印本/基准；双控制环境下的对话 Agent 评测 https://arxiv.org/abs/2506.07982v2
- `terminal-bench-2026` · paper · 2026 · Terminal-Bench: Benchmarking Agents on Hard, Realistic Tasks in Command Line Interfaces — Mike A. Merrill, Alexander G. Shaw, Nicholas Carlini et al.；预印本（2026）；Terminal-Bench 终端环境长程任务基准，以执行测试判定终态成功 https://arxiv.org/abs/2601.11868v1
- `agentrewardbench-2025` · paper · 2025 · AgentRewardBench: Evaluating Automatic Evaluations of Web Agent Trajectories — Xing Han Lù, Amirhossein Kazemnejad, Nicholas Meade et al.；预印本（2025）；AgentRewardBench 专家标注 Web Agent 轨迹，评估自动轨迹裁判 https://arxiv.org/abs/2504.08942v2
- `processbench-2024` · paper · 2024 · ProcessBench: Identifying Process Errors in Mathematical Reasoning — Chujie Zheng, Zhenru Zhang, Beichen Zhang et al.；ACL 2025；ProcessBench 定位数学推理过程首个错误步骤，检验过程评估与裁判 https://arxiv.org/abs/2412.06559v4
- `mle-bench-2024` · paper · 2024 · MLE-bench: Evaluating Machine Learning Agents on Machine Learning Engineering — Jun Shern Chan, Neil Chowdhury, Oliver Jaffe et al.；同行评议（ICLR 2025 Oral）；MLE-bench 用 Kaggle 机器学习工程任务评估 Agent 端到端实验能力 https://arxiv.org/abs/2410.07095v6
- `eval-agent-survey-2025` · survey · 2025 · Survey on Evaluation of LLM-based Agents — Asaf Yehudai, Lilach Eden, Alan Li et al.；ACL Findings（2025）；LLM Agent 评估综述，整理能力、基准、指标与开放挑战 https://arxiv.org/abs/2503.16416v2
- `agentbench` · paper · 2023 · AgentBench: Evaluating LLMs as Agents — Xiao Liu, Hao Yu, Hanchen Zhang, et al.；同行评议；多环境 Agent 评测 https://arxiv.org/abs/2308.03688
- `agent-as-judge` · paper · 2024 · Agent-as-a-Judge: Evaluate Agents with Agents — Mingchen Zhuge, Changsheng Zhao, Dylan Ashley et al.；同行评议（ICML 2025）；用智能体检查中间步骤与最终产物 https://arxiv.org/abs/2410.10934
- `trail-2025` · paper · 2025 · TRAIL: Trace Reasoning and Agentic Issue Localization — Darshan Deshpande et al.；预印本；Agent 轨迹错误分类与定位基准 https://arxiv.org/abs/2505.08638
- `gaia-2023` · paper · 2023 · GAIA: a benchmark for General AI Assistants — Grégoire Mialon et al.；同行评议（ICLR 2024）；真实世界多步问答基准 https://arxiv.org/abs/2311.12983
- `osworld-2024` · paper · 2024 · OSWorld: Benchmarking Multimodal Agents for Open-Ended Tasks in Real Computer Environments — Tianbao Xie et al.；同行评议（NeurIPS 2024）；真实操作系统任务基准 https://arxiv.org/abs/2404.07972
- `hal-2025` · paper · 2025 · Holistic Agent Leaderboard: The Missing Infrastructure for AI Agent Evaluation — Sayash Kapoor, Benedikt Stroebl, Peter Kirgis et al.；同行评议（ICLR 2026）；Agent 评测的统一排行榜与缺失基础设施 https://arxiv.org/abs/2510.11977v1
- `theagentcompany-paper` · paper · 2024 · TheAgentCompany: Benchmarking LLM Agents on Consequential Real World Tasks — Frank F. Xu, Yufan Song, Boxuan Li et al.；同行评议（NeurIPS 2025）；模拟真实职场软件任务的基准 https://arxiv.org/abs/2412.14161

单元绑定来源：
- `agent-as-judge` · paper · 2024 · Agent-as-a-Judge: Evaluate Agents with Agents — Mingchen Zhuge, Changsheng Zhao, Dylan Ashley et al.；同行评议（ICML 2025）；用智能体检查中间步骤与最终产物 https://arxiv.org/abs/2410.10934
- `agentbench` · paper · 2023 · AgentBench: Evaluating LLMs as Agents — Xiao Liu, Hao Yu, Hanchen Zhang, et al.；同行评议；多环境 Agent 评测 https://arxiv.org/abs/2308.03688
- `agentrewardbench-2025` · paper · 2025 · AgentRewardBench: Evaluating Automatic Evaluations of Web Agent Trajectories — Xing Han Lù, Amirhossein Kazemnejad, Nicholas Meade et al.；预印本（2025）；AgentRewardBench 专家标注 Web Agent 轨迹，评估自动轨迹裁判 https://arxiv.org/abs/2504.08942v2
- `gaia-2023` · paper · 2023 · GAIA: a benchmark for General AI Assistants — Grégoire Mialon et al.；同行评议（ICLR 2024）；真实世界多步问答基准 https://arxiv.org/abs/2311.12983
- `gaia2-2026` · paper · 2026 · Gaia2: Benchmarking LLM Agents on Dynamic and Asynchronous Environments — Romain Froger, Pierre Andrews, Matteo Bettini et al.；ICLR 2026 Oral；GAIA2 动态异步环境中的 Agent 评测，引入时间约束与模糊性 https://arxiv.org/abs/2602.11964v1
- `hal-2025` · paper · 2025 · Holistic Agent Leaderboard: The Missing Infrastructure for AI Agent Evaluation — Sayash Kapoor, Benedikt Stroebl, Peter Kirgis et al.；同行评议（ICLR 2026）；Agent 评测的统一排行榜与缺失基础设施 https://arxiv.org/abs/2510.11977v1
- `osworld-2024` · paper · 2024 · OSWorld: Benchmarking Multimodal Agents for Open-Ended Tasks in Real Computer Environments — Tianbao Xie et al.；同行评议（NeurIPS 2024）；真实操作系统任务基准 https://arxiv.org/abs/2404.07972
- `processbench-2024` · paper · 2024 · ProcessBench: Identifying Process Errors in Mathematical Reasoning — Chujie Zheng, Zhenru Zhang, Beichen Zhang et al.；ACL 2025；ProcessBench 定位数学推理过程首个错误步骤，检验过程评估与裁判 https://arxiv.org/abs/2412.06559v4
- `tau2-bench-2025` · paper · 2025 · $τ^2$-Bench: Evaluating Conversational Agents in a Dual-Control Environment — Victor Barres, Honghua Dong, Soham Ray et al.；预印本/基准；双控制环境下的对话 Agent 评测 https://arxiv.org/abs/2506.07982v2
- `taubench-2024` · paper · 2024 · τ-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains — Shunyu Yao et al.；同行评议（ICLR 2025）；τ-bench 工具-用户交互基准 https://arxiv.org/abs/2406.12045
- `terminal-bench-2026` · paper · 2026 · Terminal-Bench: Benchmarking Agents on Hard, Realistic Tasks in Command Line Interfaces — Mike A. Merrill, Alexander G. Shaw, Nicholas Carlini et al.；预印本（2026）；Terminal-Bench 终端环境长程任务基准，以执行测试判定终态成功 https://arxiv.org/abs/2601.11868v1
- `theagentcompany-paper` · paper · 2024 · TheAgentCompany: Benchmarking LLM Agents on Consequential Real World Tasks — Frank F. Xu, Yufan Song, Boxuan Li et al.；同行评议（NeurIPS 2025）；模拟真实职场软件任务的基准 https://arxiv.org/abs/2412.14161
- `trail-2025` · paper · 2025 · TRAIL: Trace Reasoning and Agentic Issue Localization — Darshan Deshpande et al.；预印本；Agent 轨迹错误分类与定位基准 https://arxiv.org/abs/2505.08638
- `webarena-2023` · paper · 2023 · WebArena: A Realistic Web Environment for Building Autonomous Agents — Shuyan Zhou et al.；同行评议（ICLR 2024）；自托管真实网页环境 https://arxiv.org/abs/2307.13854

## 技术演进上下文

- 阶段「技术突破」：多线突破出现：LiveBench 与私有 ARC-AGI 以定期换题、时间切分和私有留出对抗污染；MT-Bench、Chatbot Arena、G-Eval 把人类偏好与 LLM 裁判规模化；SWE-bench、WebArena、τ-bench 将评估从问答推进到真实仓库、网站与多轮工具任务；评估误差棒与 bootstrap 让分数带置信区间。（局限：LLM 裁判有位置、冗长和自我偏好；Agent 评估昂贵、环境脆弱且轨迹难复现；动态基准跨时间不可直接比较。）
- 阶段「当前主流」：主流实践是组合式评估：静态核心基准 + 定期动态/私有测试 + 人工抽检与 LLM 裁判 + 统计置信区间，并按任务场景补充代码、RAG、Agent 与安全红队评估。报告强调版本、提示、解码、评测集与误差棒；模型发布同时附带系统卡和失败案例分析。（局限：组合评估成本高、协议不统一，裁判校准与环境版本管理仍是工程难题。）
- 阶段「前沿探索」：2025–2026 研究聚焦评估—安全共同失效：LLM 裁判的心理测量与难例结构、长文与多轮可靠性、Agent 轨迹与动态环境、抗污染实时基准、私有集审计与“误差棒+配对检验”的标准化。EvalSafetyGap 等综述指出基准分数、奖励与安全指标提升并不必然对应真实能力的改善。（局限：新基准与裁判更新快、可比性弱，许多 2026 结果尚为预印本，需独立复现与外部效度证据。）
- 阶段「开放问题」：开放问题包括：基准分数对真实部署成功率的预测效度有多大；LLM 裁判在长文、多轮、跨语言与安全边界上如何达到可复现人类水平；动态评估如何兼顾抗污染与跨时间可比；Agent 评估如何同时刻画终态、过程安全与成本；以及排行榜选择偏差下的统计报告规范。（局限：这些问题缺少跨领域长期验证数据与统一标准，短期难以形成稳定结论。）

## 岗位路径出现位置

- LLM 应用工程师（`llm-app`）：进阶 · 评估与质量门禁
- Agent 应用工程师（`agent-app`）：核心阶段 · 评估、交付与产品化
- Agent Harness 工程师（`agent-harness`）：核心阶段 · 评估、可观测与失效分析
- AI 评估与安全工程师（`eval-safety`）：核心阶段 · 评估方法与人类校准
- 对齐与可解释性研究员（`alignment-research`）：进阶 · Agent 对齐与多智能体

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

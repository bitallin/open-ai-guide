# 写作简报 · 决策理论、不确定性与风险

- 主题 ID：`agt.found.decision`
- 所属方向：`agt.found` · Agent 基础、推理、规划与决策
- 主题页文件：`src/content/handbook/agents/found/decision.md`
- 单元目录：`src/content/handbook/agents/found/decision/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.math.probability, fnd.ml.learning
- 相关主题：core.rl.foundations, agt.found.world
- 方向调研笔记：`docs/agents-theory/research/agt.found.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

Agent 在不确定、部分可观测与有风险的环境中做序列决策；本主题覆盖 MDP/POMDP、效用与贝叶斯决策、偶然与认知不确定性、风险偏好与安全约束。

## 本模块知识单元（按顺序写独立文件）

### 1. MDP、POMDP 与信念状态（`agt.found.decision.mdp-pomdp`）
- 文件：`src/content/handbook/agents/found/decision/mdp-pomdp.md`
- order：1
- 摘要：MDP 假设全可观测状态，POMDP 引入观测函数与信念分布；Agent 只能基于观测历史维护信念，并在信念空间上优化期望回报，部分可观测使规划更困难。
- 必须覆盖的要点：
  - MDP 由状态、动作、转移、奖励与折扣组成，POMDP 增加观测
  - 信念更新按贝叶斯规则把先验、动作与观测结合
  - POMDP 最优策略依赖历史/信念而非当前观测，求解复杂度高
  - 近似方法包括粒子滤波、Q-MDP 与在线树搜索
  - LLM Agent 把工具返回与页面状态视为观测，信念由上下文与记忆近似；Agentic RL 把该过程形式化为带工具动作的 POMDP/MDP
- 绑定来源 ID：kaelbling-1998、agentic-rl-survey-2025

### 2. 效用、风险与贝叶斯决策（`agt.found.decision.utility-bayes`）
- 文件：`src/content/handbook/agents/found/decision/utility-bayes.md`
- order：2
- 摘要：理性决策在概率模型下最大化期望效用；效用函数刻画结果偏好，风险态度由此导出，贝叶斯方法用后验更新不确定信念并指导信息价值评估。
- 必须覆盖的要点：
  - 期望效用是各结果概率与效用乘积之和，区别于期望值最大化
  - 风险厌恶或偏好由效用曲率体现，可用 CVaR 等风险度量
  - 信息价值比较行动前后的期望效用差，决定是否先探测
  - 贝叶斯更新把先验与观测结合，为在线决策提供可校准不确定性
  - LLM Agent 的效用应包含成本、延迟、风险与可逆性；是否回答/行动/弃答可视为选择性决策
- 绑定来源 ID：aima-book、abstentionbench-2025、agents-matter-2024

### 3. 偶然不确定性与认知不确定性（`agt.found.decision.uncertainty`）
- 文件：`src/content/handbook/agents/found/decision/uncertainty.md`
- order：3
- 摘要：机器学习中的不确定性分为数据固有的偶然不确定性和模型知识不足导致的认知不确定性；两者需要不同的估计与缓解方法。
- 必须覆盖的要点：
  - 偶然不确定性来自观测噪声与随机性，更多数据无法消除
  - 认知不确定性来自模型或数据不足，可用更多数据或集成降低
  - 估计方法包括异方差输出、贝叶斯神经网络、深度集成与 MC Dropout
  - Agent 中认知不确定性高时应主动探索、查询或求助人类
  - LLM 不确定性可从 token 概率、语义熵、采样一致性估计；校准差会导致过度自信与拒答失败
- 绑定来源 ID：uncertainty-2019、semantic-entropy-probes-2024、abstentionbench-2025、uncertainty-uq-2026

### 4. LLM Agent 的风险决策（`agt.found.decision.risk-llm`）
- 文件：`src/content/handbook/agents/found/decision/risk-llm.md`
- order：4
- 摘要：LLM Agent 的决策还受置信度校准差、目标误解与工具误用的影响；需要在决策层引入风险约束、人类确认与可逆性优先原则。
- 必须覆盖的要点：
  - 模型自报置信度常过度自信，需要外部校准或集成
  - 风险敏感目标约束违规概率或最坏损失，而非只看期望收益
  - 高风险不可逆动作前要求审批、干跑或沙箱验证
  - 目标误泛化会让 Agent 在未指定的目标上持续优化
  - 自报置信度需外部校准，弃答与升级给人是风险控制手段；过度自信是跨模型经验观察而非单一来源结论
- 绑定来源 ID：goal-misgen-2022、toolemu-2023、abstentionbench-2025、semantic-entropy-probes-2024、toolpriv-2026

### 5. 置信度校准、弃答与选择性行动（`agt.found.decision.calibration`）
- 文件：`src/content/handbook/agents/found/decision/calibration.md`
- order：5
- 摘要：Agent 不仅要在给定信念下选动作，还要判断是否该回答、行动或求助；置信度校准、语义熵等不确定性信号与弃答/选择性预测机制共同决定何时行动、何时升级给人。
- 必须覆盖的要点：
  - 校准要求预测置信度与经验正确率一致；LLM 自报置信度常过度自信，需温度缩放、集成、语义熵/一致性等外部信号
  - 语义熵探针在隐藏状态上预测语义不确定性，提供比多次采样更便宜的幻觉检测信号
  - 弃答是独立能力：AbstentionBench 显示推理模型在不可回答问题与未知条件下仍倾向强行作答
  - 选择性行动以覆盖-风险权衡评价：在目标置信阈值下最大化已行动样本的准确率，同时控制弃答率
  - 高风险/不可逆动作应结合外部验证、审批或人类接管，不能仅依赖模型自评置信度
- 绑定来源 ID：semantic-entropy-probes-2024、abstentionbench-2025、uncertainty-uq-2026、agents-matter-2024、toolpriv-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `kaelbling-1998` · paper · 1998 · Planning and acting in partially observable stochastic domains — Leslie Pack Kaelbling, Michael L. Littman, Anthony R. Cassandra；同行评议；POMDP 信念状态与动态规划奠基论文 https://doi.org/10.1016/S0004-3702(98)00023-X
- `aima-book` · book · 2020 · Artificial Intelligence: A Modern Approach (4th Edition) — Stuart Russell, Peter Norvig；经典教材；理性 Agent、搜索、MDP/POMDP 与效用理论的主要参考 https://aima.cs.berkeley.edu/
- `uncertainty-2019` · paper · 2019 · Aleatoric and Epistemic Uncertainty in Machine Learning: An Introduction to Concepts and Methods — Eyke Hüllermeier, Willem Waegeman；同行评议期刊论文；偶然/认知不确定性综述 https://arxiv.org/abs/1910.09457
- `semantic-entropy-probes-2024` · paper · 2024 · Semantic Entropy Probes: Robust and Cheap Hallucination Detection in LLMs — Jannik Kossen, Jiatong Han, Muhammed Razzak et al.；预印本；语义熵探针用于低成本幻觉检测与不确定性估计 https://arxiv.org/abs/2406.15927v1
- `abstentionbench-2025` · paper · 2025 · AbstentionBench: Reasoning LLMs Fail on Unanswerable Questions — Polina Kirichenko, Mark Ibrahim, Kamalika Chaudhuri et al.；预印本；不可回答问题上的弃答能力评测，推理模型表现弱 https://arxiv.org/abs/2506.09038v1
- `uncertainty-uq-2026` · paper · 2026 · Uncertainty quantification for trustworthy deep learning: Methods and measures — H. Martin Gillis, Thomas Trappenberg；2026 预印本；可信深度学习的不确定性量化方法与度量 https://arxiv.org/abs/2607.28248v1

单元绑定来源：
- `abstentionbench-2025` · paper · 2025 · AbstentionBench: Reasoning LLMs Fail on Unanswerable Questions — Polina Kirichenko, Mark Ibrahim, Kamalika Chaudhuri et al.；预印本；不可回答问题上的弃答能力评测，推理模型表现弱 https://arxiv.org/abs/2506.09038v1
- `agentic-rl-survey-2025` · survey · 2025 · The Landscape of Agentic Reinforcement Learning for LLMs: A Survey — Guibin Zhang et al.；综述/预印本；LLM Agentic RL 的综述 https://arxiv.org/abs/2509.02547
- `agents-matter-2024` · paper · 2024 · AI Agents That Matter — Sayash Kapoor et al.；预印本；Agent 评估的成本、可复现性与可靠性 https://arxiv.org/abs/2407.01502
- `aima-book` · book · 2020 · Artificial Intelligence: A Modern Approach (4th Edition) — Stuart Russell, Peter Norvig；经典教材；理性 Agent、搜索、MDP/POMDP 与效用理论的主要参考 https://aima.cs.berkeley.edu/
- `goal-misgen-2022` · paper · 2022 · Goal Misgeneralization: Why Correct Specifications Aren't Enough For Correct Goals — Rohin Shah et al.；预印本；目标误泛化 https://arxiv.org/abs/2210.01790
- `kaelbling-1998` · paper · 1998 · Planning and acting in partially observable stochastic domains — Leslie Pack Kaelbling, Michael L. Littman, Anthony R. Cassandra；同行评议；POMDP 信念状态与动态规划奠基论文 https://doi.org/10.1016/S0004-3702(98)00023-X
- `semantic-entropy-probes-2024` · paper · 2024 · Semantic Entropy Probes: Robust and Cheap Hallucination Detection in LLMs — Jannik Kossen, Jiatong Han, Muhammed Razzak et al.；预印本；语义熵探针用于低成本幻觉检测与不确定性估计 https://arxiv.org/abs/2406.15927v1
- `toolemu-2023` · paper · 2023 · Identifying the Risks of LM Agents with an LM-Emulated Sandbox — Yangjun Ruan et al.；同行评议（ICLR 2024）；工具 Agent 风险仿真 https://arxiv.org/abs/2309.15817
- `toolpriv-2026` · paper · 2026 · When Lower Privileges Suffice: Investigating Over-Privileged Tool Selection in LLM Agents — Kaiyue Yang et al.；预印本；过度权限工具选择基准 ToolPrivBench https://arxiv.org/abs/2606.20023
- `uncertainty-2019` · paper · 2019 · Aleatoric and Epistemic Uncertainty in Machine Learning: An Introduction to Concepts and Methods — Eyke Hüllermeier, Willem Waegeman；同行评议期刊论文；偶然/认知不确定性综述 https://arxiv.org/abs/1910.09457
- `uncertainty-uq-2026` · paper · 2026 · Uncertainty quantification for trustworthy deep learning: Methods and measures — H. Martin Gillis, Thomas Trappenberg；2026 预印本；可信深度学习的不确定性量化方法与度量 https://arxiv.org/abs/2607.28248v1

## 技术演进上下文

- 阶段「问题背景」：AI 早期就试图把智能体写成在环境中感知、决策并行动的理性实体；核心目标是让系统在不确定与部分可观测条件下选择实现目标的行动，而不是只做静态分类。（局限：纯符号建模面临知识获取瓶颈与真实环境建模困难。）
- 阶段「理论基础」：AIMA 的理性 Agent 框架、MDP/POMDP 决策理论与 BDI 实践推理奠定基础：用状态、动作、观测、效用与意图刻画目标导向行为，并分析部分可观测与不确定性下的最优策略。（局限：多数理论假设模型已知或可手写，计算复杂度随状态空间爆炸。）
- 阶段「核心瓶颈」：传统 Agent 的瓶颈在于知识表示与规划搜索的规模，以及强化学习对样本与奖励的依赖；环境开放、目标模糊、多步策略难以手工定义，导致系统在真实任务中难以泛化。（局限：RL Agent 样本效率低，奖励设计与可解释性同样困难。）
- 阶段「前沿探索」：前沿研究转向搜索增强推理（ToT、LATS 与 MCTS 结合环境反馈）、经验与技能记忆（ExpeL、AWM、Voyager）、学习型世界模型（Dreamer、Genie、V-JEPA 2）以及元认知与自我修正的机制化。（局限：计算成本高、评估困难，自评与反思在缺少外部信号时可靠性存疑。）
- 阶段「开放问题」：开放问题集中在 LLM 推理的理论边界与忠实性、长程任务的错误累积与目标漂移、记忆的可靠写入与遗忘和隐私，以及如何用可验证反馈替代自评来校准 Agent。（局限：现有基准难以覆盖开放环境与长期自主性，评测与方法论均未成熟。）

## 岗位路径出现位置

- 强化学习工程师（`rl`）：进阶 · 样例效率、搜索与决策
- 多模态算法工程师（`multimodal`）：进阶 · 具身与世界模型基础
- Agent 应用工程师（`agent-app`）：核心阶段 · 多步任务、RAG 与决策
- Agent Harness 工程师（`agent-harness`）：核心阶段 · 评估、可观测与失效分析
- 对齐与可解释性研究员（`alignment-research`）：进阶 · Agent 对齐与多智能体
- 具身智能算法工程师（`embodied`）：核心阶段 · 决策、规划与策略学习

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

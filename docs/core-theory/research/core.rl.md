# core.rl · 强化学习与大模型强化学习 · 调研记录

调研日期：2026-12-24 · 范围：`core.rl`（10 个主题、40 个知识单元） · 方法：审查 `domains/core.json` 的主题/单元/先修与 `sources.json`；对照 `output/source-verification.json` 的 arXiv/会议/项目元数据；重点核对 2024–2026 的 GRPO/DAPO/Dr.GRPO/GSPO/Flat-RLVR、RLVR、Agentic RL 与训练稳定性研究。理论与经典 RL 来源按教材/原始论文级别标注，2025–2026 新算法多为预印本，正文须写清实验规模与对照条件。

## 1. 知识树审计

本方向覆盖从经典 RL 数学到 LLM 特有算法与系统的十站：

1. `foundations`：MDP、回报/折扣、Bellman 方程、值/策略迭代、MC/TD。
2. `policy-gradient`：策略梯度定理、REINFORCE、基线/优势、Actor-Critic、GAE、重要性采样。
3. `algorithms`：DQN、TRPO、PPO、SAC 等经典深度 RL 与稳定性机制。
4. `offline`：分布偏移、BCQ/CQL/AWAC/IQL、BC/DAgger/GAIL、Decision Transformer。
5. `llm-rl`：自回归生成作为 MDP、序列级奖励、KL 正则、价值/优势估计、奖励塑形、rollout 成本。
6. `rlvr`：程序化 verifier、答案匹配/单元测试/编译器、ORM/PRM、reward hacking、长度/熵坍缩、能力边界。
7. `policy-opt`：PPO/GRPO/DAPO/Dr.GRPO/GSPO/Flat-RLVR 等 token 级与序列级目标、裁剪、归一化、KL。
8. `credit`：稀疏回报的信用分配、过程奖励、轮次级优势、探索、多轮折扣。
9. `agentic`：多轮工具调用/检索/代码执行/计算机操作的 RL、环境/沙箱/奖励服务、跨轮信用。
10. `theory`：偏差—方差、收敛/近似保证、KL/裁剪的分布漂移、熵/长度动力学、稳定性诊断。

边界清楚但需防止重复：`algorithms` 讲经典算法机制，`policy-opt` 讲 LLM 序列决策下的现代变体；`rlvr` 讲奖励来源与可验证性问题，`reasoning.rl`（推理方向）讲长 CoT 训练与测试时扩展，二者交叉引用；`llm-rl` 与后训练方向的 RLHF/DPO 主题共享目标函数，但本方向侧重策略梯度/优势/方差，不重复偏好数据采集与对齐规范。

## 2. 核心公式与易错点

- **策略梯度**：$\nabla_\theta J=\mathbb E_{\tau\sim\pi_\theta}[\sum_t \nabla_\theta\log\pi_\theta(a_t|s_t) A_t]$（因果性下可乘未来回报/优势）。基线不引入偏差；折扣与状态分布项在非折扣/平均奖励设定下需条件；PPO 的 ratio clip 是对代理目标的启发式约束，不是严格信任域保证。
- **GAE**：$A_t=\sum_{l\ge0}(\gamma\lambda)^l\delta_{t+l}$，$\delta_t=r_t+\gamma V(s_{t+1})-V(s_t)$；$\lambda=0$ 为 TD 误差，$\lambda=1$ 为 Monte Carlo 优势减去基线。LLM 中终端奖励与 KL 项如何逐 token 加入、value head 是否共享、mask/长度会影响偏差。
- **RLHF KL 目标**：$\max_\pi \mathbb E[r_\phi(x,y)]-\beta\mathrm{KL}(\pi(\cdot|x)\|\pi_{\rm ref}(\cdot|x))$；KL 可在序列级或 token 级估计（k1/k2/k3 估计器偏差不同），不能混称无偏。DPO 闭式解须由该目标推导，属于后训练/离线偏好视角。
- **GRPO**：去掉 critic，用同一 prompt 的组内奖励归一化作为优势，再套 PPO 裁剪；组标准化在组方差趋零时放大噪声，长度偏差/裁剪/采样温度会影响结果。DAPO 的 clip-higher、动态采样、token 级 loss、overlong reward shaping 等是具体配方；GSPO 使用序列级比值，需说明与 token 级比值的数学差异。
- **RLVR**：可验证奖励降低 RM hacking，但 verifier 可被过拟合/误判、答案抽取规则会泄漏；pass@k 与 maj@k 衡量覆盖/选择不同；“RL 是否真正提升基座能力而非重采样”的质疑（`rl-capacity-2025`、`one-shot-rlvr-2025`）需与具体任务/规模一起呈现。
- **熵坍缩/长度膨胀**：GRPO/RLVR 常伴随熵下降、响应变长，不是普适收敛定理；裁剪、KL、优势归一化、温度、数据难度与格式奖励均会贡献，正文须给诊断指标（熵、长度分布、clip fraction、KL、reward 方差）而非口号。
- **Agentic RL**：多轮环境的 POMDP/部分可观测、动作是工具调用/查询/代码、奖励延迟、跨轮信用；环境真实性（模拟器 vs 真实网页/代码）与可复现沙箱是有效性关键；不能把单轮 bandit 结论直接搬到长程 agent。

## 3. 2024–2026 前沿与来源

- 策略优化：`deepseekmath-2024`（GRPO 原始报告）、`deepseek-r1-2025`（R1-Zero/R1 的 RLVR 技术报告）、`dapo-2025`、`dr-grpo-2025`、`gspo-2025`、`flat-rlvr-2026`、`group-dro-rl-2026`。
- 奖励/覆盖/边界：`one-shot-rlvr-2025`、`rl-capacity-2025`、`absolute-zero-2025`（无外部数据自博弈）、`sws-2025`（按弱点合成题）。
- 工具与 Agentic RL：`search-r1-2025`、`re-tool-2025`、`agentic-rl-survey-2025`、`verl-2024`（框架）。
- 经典与教材：`sutton-barto`（RL 教材）、`cs234-2024`（课程）、`rlhf-book-2024`；PPO/TRPO/DQN/SAC 等原始论文。
- 证据状态：GRPO/DAPO/Dr.GRPO/GSPO/Flat-RLVR 的“改进”结论多基于数学/代码/推理基准和特定模型规模、奖励规则与采样预算，属于预印本/技术报告；`group-dro-rl-2026` 等 2026 工作尚未经过长期复现。正文应把它们写成“在特定设置下报告”，并列出公平比较所必需的基线（同数据、同采样预算、同最大长度、同 verifier、同评估解码）。

## 4. 写作与审读提示

- 每个单元至少 1 个可复算推导/数值例：Bellman 回溯、策略梯度期望、GAE 两/三步、KL 估计、GRPO 组内优势与裁剪、DAPO 序列/掩码、bandit 探索等；并配比较表与至少 3 条误区。
- 公式注意：区分 $\mathbb E$ 的采样分布、状态/动作符号、序列级与 token 级 KL/比值、mask 后归一化；不要把“期望回报”写成“总回报”。
- 对 LLM RL 的开放/工程细节注明上下文：PPO critic 初始化/共享、reward 归一化、reference model、长度控制、采样温度、rollout engine 与数值精度；系统实现归 `sys.train`/`sys.inf`，不重复展开工程栈。
- 岗位路径：RL/后训练研究员与工程师、推理/Agent 团队需要本方向；模型评估与安全岗位关注 reward hacking、可验证性与 Agent 环境风险；基础数学方向提供概率/优化先修。

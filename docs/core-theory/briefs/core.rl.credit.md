# 写作简报 · 信用分配、探索与多轮 RL

- 主题 ID：`core.rl.credit`
- 所属方向：`core.rl` · 强化学习与大模型强化学习
- 主题页文件：`src/content/handbook/core/rl/credit.md`
- 单元目录：`src/content/handbook/core/rl/credit/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.rl.policy-gradient, core.rl.llm-rl
- 相关主题：core.reasoning.supervision, core.rl.rlvr, core.rl.theory, agt.found.planning
- 方向调研笔记：`docs/core-theory/research/core.rl.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

信用分配决定把序列级结果归因到哪些 token 或轮次；探索决定策略能否发现高价值轨迹。LLM 场景中终端稀疏奖励、长思维链与多轮工具调用放大了这两个问题。方法包括 GAE 与过程奖励、轮次级优势、熵/新颖性探索与 hindsight 重标注；多轮 RL 还需处理会话级奖励、折扣与跨轮状态推进。

## 本模块知识单元（按顺序写独立文件）

### 1. 稀疏奖励下的信用分配（`core.rl.credit.assignment`）
- 文件：`src/content/handbook/core/rl/credit/assignment.md`
- order：1
- 摘要：当奖励只在轨迹末端出现时，需要推断哪些中间动作促成成功。GAE 用折扣与 λ 在时间上分摊优势；蒙特卡洛分配把整段回报归给所有 token，噪声大；过程奖励与 hindsight 重标注（把失败轨迹按实际达成目标重新标记）提供更稠密的训练信号。信用分配本质上是在偏差与方差、标注成本之间权衡。
- 必须覆盖的要点：
  - 终端回报分配到 token 常用 GAE 或按 token 累加 KL/奖励，λ 控制信用向后传播的有效时域
  - 过程奖励提供步骤级监督，但引入奖励模型偏差与标注成本，且需防止步骤投机
  - Hindsight Experience Replay 把未达成目标的轨迹按实际结果重标为目标达成，增加有效正样本
  - 优势归因的公平性影响长回答与短回答的梯度权重，需显式设计长度与 token 归一化
- 绑定来源 ID：gae-2015、lets-verify-2023

### 2. 探索策略：从 ε-greedy 到新颖性驱动（`core.rl.credit.exploration`）
- 文件：`src/content/handbook/core/rl/credit/exploration.md`
- order：2
- 摘要：探索需要在利用当前高回报行为与发现新行为间平衡。基础方法有 ε-greedy、乐观初始化、UCB 与 Thompson 采样；复杂环境使用基于计数、预测误差、随机网络蒸馏或熵奖励的内在动机。LLM 中温度采样、top-p、多样性提示、pass@k 采样与熵正则共同控制探索，过度探索会破坏输出质量与稳定性。
- 必须覆盖的要点：
  - Bandit 中 UCB 用置信上界、Thompson 采样用后验采样实现有原则的探索-利用权衡
  - 内在奖励（RND、预测误差、计数）在稀疏奖励环境鼓励访问新颖状态，但易被随机性噪声吸引
  - LLM 的温度、top-p 与采样数量调节探索；组采样（如 GRPO）本质上靠多轨迹提升覆盖
  - 熵正则可维持多样性，但过强会阻止收敛；需监控熵与 pass@k 而非仅看平均奖励
- 绑定来源 ID：rnd-2018、sutton-barto-2018

### 3. 多轮对话与工具调用的信用分配（`core.rl.credit.multiturn`）
- 文件：`src/content/handbook/core/rl/credit/multiturn.md`
- order：3
- 摘要：多轮 RL 把每轮的用户输入、助手回复、工具返回组成交错序列；奖励可能在会话结束给出一或每轮给出。信用分配要决定哪些轮次与 token 对结果负责：可按会话级回报做序列级优势，也可用轮次级奖励、判别器或中间过程奖励。长短不一的会话使折扣、终止 bootstrap 与长度归一化尤其敏感。
- 必须覆盖的要点：
  - 会话级奖励可广播到所有轮次，但会让无关轮次获得相同信用；轮次级奖励更细但更贵更噪
  - 工具返回与环境状态改变应作为观测而非动作，奖励与优势需正确归因到模型动作
  - 跨轮状态不可简化为固定长度序列；需处理截断、失败重试与提前终止的 bootstrap
  - 多轮对话中轮数膨胀与重复调用工具是常见奖励 hack，需在奖励与惩罚中显式约束
- 绑定来源 ID：agentic-rl-survey-2025、rlhf-book-2024

### 4. 长程任务、过程奖励与稳定训练（`core.rl.credit.longhorizon`）
- 文件：`src/content/handbook/core/rl/credit/longhorizon.md`
- order：4
- 摘要：长思维链与长程工具任务中，终端奖励稀疏、轨迹极长且方差大。常用手段包括过程奖励、分阶段课程、奖励塑形、优势裁剪与分布式/异步训练。PRM 与分段折扣能缓解信用弥散，但会引入新的偏差；长程 RL 还常出现长度爆炸、熵坍缩与 value 拟合滞后，需要专门的诊断与稳定化。
- 必须覆盖的要点：
  - 分阶段课程与难度递进提升正样本率，避免全失败轨迹导致零梯度
  - 分段折扣、turn-level 分段与过程奖励缩短有效信用时域，但需防止短线优化与局部最优
  - 长轨迹的 value 拟合滞后导致 GAE 偏差，需提高 critic 能力或使用无 critic 的组相对方法
  - 需监控长度、截断率、熵、成功率与 token 级梯度范数，防止长度爆炸与训练崩溃
- 绑定来源 ID：agentic-rl-survey-2025、kimi-k15-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `gae-2015` · paper · 2015 · High-Dimensional Continuous Control Using Generalized Advantage Estimation — John Schulman et al.；同行评议；GAE 原论文 https://arxiv.org/abs/1506.02438
- `lets-verify-2023` · paper · 2023 · Let's Verify Step by Step — Hunter Lightman et al.；同行评议（ICLR 2024）；过程监督与过程奖励模型 https://arxiv.org/abs/2305.20050
- `her-2017` · paper · 2017 · Hindsight Experience Replay — Marcin Andrychowicz et al.；同行评议；事后经验重放 https://arxiv.org/abs/1707.01495

单元绑定来源：
- `agentic-rl-survey-2025` · survey · 2025 · The Landscape of Agentic Reinforcement Learning for LLMs: A Survey — Guibin Zhang et al.；综述/预印本；LLM Agentic RL 的综述 https://arxiv.org/abs/2509.02547
- `gae-2015` · paper · 2015 · High-Dimensional Continuous Control Using Generalized Advantage Estimation — John Schulman et al.；同行评议；GAE 原论文 https://arxiv.org/abs/1506.02438
- `kimi-k15-2025` · paper · 2025 · Kimi k1.5: Scaling Reinforcement Learning with LLMs — Kimi Team；技术报告/预印本；无 critic 的简化 RL 与长上下文推理扩展 https://arxiv.org/abs/2501.12599
- `lets-verify-2023` · paper · 2023 · Let's Verify Step by Step — Hunter Lightman et al.；同行评议（ICLR 2024）；过程监督与过程奖励模型 https://arxiv.org/abs/2305.20050
- `rlhf-book-2024` · book · 2024 · The RLHF Book — Nathan Lambert；开源教材（Web 版持续更新）；系统整理 RLHF 与后训练实践 https://rlhfbook.com/
- `rnd-2018` · paper · 2018 · Exploration by Random Network Distillation — Yuri Burda et al.；同行评议；随机网络蒸馏内在奖励 https://arxiv.org/abs/1810.12894
- `sutton-barto-2018` · book · 2018 · Reinforcement Learning: An Introduction (2nd Edition) — Richard S. Sutton, Andrew G. Barto；经典教材；RL 基础、动态规划与策略梯度的权威表述 https://web.stanford.edu/class/psych209/Readings/SuttonBartoIPRLBook2ndEd.pdf

## 技术演进上下文

- 阶段「核心瓶颈」：深度 RL 面临高方差梯度、自举偏差、离策略分布偏移和长程信用分配；离线 RL 无法探索且受数据外动作外推误差困扰，函数逼近与自举、离策略结合还会出现 deadly triad。把经典方法直接用于 LLM 时，巨大动作空间、长轨迹和稀疏终端奖励进一步放大这些问题。（局限：方差与不稳定性导致训练崩溃、策略坍缩和评估失真，薄弱调参难以根治。）
- 阶段「前沿探索」：前沿聚焦长程与多轮信用分配、过程奖励与推理链一致性、按难度分组的鲁棒采样与锐度感知优化、Agent 环境与沙箱规模化，以及 RL 是否扩展能力边界与如何维持探索多样性等理论与经验问题。（局限：方法碎片化且缺少统一理论；环境真实性与奖励可验证性限制了向开放任务的扩展。）
- 阶段「开放问题」：开放问题包括：RLVR 的提升究竟来自新能力还是基座分布的概率重加权？组相对优势与序列级比值的偏差—方差是否有闭式刻画？长程多轮任务中如何避免信用弥散与探索坍缩？如何设计可扩展且抗 reward hacking 的奖励机制并在不同规模间外推训练预算？（局限：现有诊断多为经验曲线，缺少可证伪的预测和跨规模验证。）

## 岗位路径出现位置

- 强化学习工程师（`rl`）：核心阶段 · LLM 强化学习与推理
- 具身智能算法工程师（`embodied`）：进阶 · 强化学习算法与 Agentic RL

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

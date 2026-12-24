# 写作简报 · RLHF 的强化学习视角

- 主题 ID：`core.rl.llm-rl`
- 所属方向：`core.rl` · 强化学习与大模型强化学习
- 主题页文件：`src/content/handbook/core/rl/llm-rl.md`
- 单元目录：`src/content/handbook/core/rl/llm-rl/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.posttrain.rlhf, core.rl.policy-gradient, core.rl.foundations
- 相关主题：core.posttrain.dpo, core.rl.rlvr, core.rl.policy-opt, core.rl.theory
- 方向调研笔记：`docs/core-theory/research/core.rl.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

LLM 的强化学习视角把自回归生成建模为 MDP：状态是 token 前缀，动作是下一个 token，奖励多为序列末的标量。KL 正则化目标使优化在奖励与偏离参考策略之间权衡；该主题聚焦 RLHF 的形式化、值函数与优势估计、奖励塑形以及 LLM 特有的长序列、稀疏奖励与 rollout 成本问题。

## 本模块知识单元（按顺序写独立文件）

### 1. 把生成过程写成 MDP/bandit（`core.rl.llm-rl.mdp`）
- 文件：`src/content/handbook/core/rl/llm-rl/mdp.md`
- order：1
- 摘要：将提示 x 固定，状态 s_t 为已生成前缀 (x, y_<t)，动作 a_t 为下一个 token，策略即语言模型 π_θ(a_t|s_t)。奖励仅在序列结束由 RM 或 verifier 给出，形成带终止奖励的序列决策；也可近似为上下文 bandit，把整段回答视为一个动作，从而忽略 token 间时序结构。
- 必须覆盖的要点：
  - 状态是前缀、动作是词表上的 token，转移是确定性拼接；动作空间巨大且状态不可穷举
  - 终端奖励 r(x,y) 在 EOS 释放；KL 惩罚可按 token 逐步累加以提供稠密信号
  - bandit 近似（整段回答作为一个动作）适用于 DPO 式成对比较，但丢失 token 级信用分配
  - 对话、工具调用等场景扩展为多轮 MDP：状态含历史轮次与环境观测
- 绑定来源 ID：rlhf-book-2024、instructgpt-2022

### 2. KL 正则目标与奖励塑形（`core.rl.llm-rl.objective`）
- 文件：`src/content/handbook/core/rl/llm-rl/objective.md`
- order：2
- 摘要：RLHF 最大化 E_{y~π}[r_φ(x,y) − β·KL(π(·|x)‖π_ref(·|x))]。KL 可按 token 展开为 Σ log(π(y_t|·)/π_ref(y_t|·))，并作为逐 token 惩罚加入回报；该目标有闭式最优策略，也是 DPO 推导的起点。β 控制对参考策略的信任强度，等价于限制策略可获得的奖励改进。
- 必须覆盖的要点：
  - KL 可写成逐 token 对数比之和，以 β 乘后作为 reward shaping，实现稠密惩罚
  - KL 估计有 k1/k2/k3 等采样形式，正性与方差不同；需避免负 KL 被奖励 hacking
  - 最优策略 π* ∝ π_ref exp(r/β)，将 KL 正则 RL 与 DPO 的隐式奖励联系
  - 奖励塑形还会加入长度归一化、格式奖励与多 RM 加权，这些都会改变有效目标
- 绑定来源 ID：rlhf-survey-2023、instructgpt-2022

### 3. 策略梯度实现：PPO、critic 与优势（`core.rl.llm-rl.pg`）
- 文件：`src/content/handbook/core/rl/llm-rl/pg.md`
- order：3
- 摘要：LLM RLHF 用 PPO 类算法最大化上述目标：采样回答、由 RM 打分、按 token 加 KL 惩罚、用 GAE 估计优势并做裁剪更新。critic 通常与策略共享主干，初始化自 RM 或零；优势归一化、reward whitening 与裁剪范围决定稳定性。因为生成动作空间是词表，策略梯度表现为对所选 token 对数概率的加权调整。
- 必须覆盖的要点：
  - actor 损失为 token 级 PPO 裁剪目标，比值依 token 计算，常在序列维求和后按 token 数归一化
  - critic 预测每 token 的回报；对长序列，value 拟合误差与 GAE 的 λ 直接影响信用分配
  - RM 分数是序列级终值，需通过 reward-to-go 或 GAE 传播到每个 token 的更新权重
  - rollout 使用旧策略（可能带 temperature），训练与采样引擎不同步会引入 off-policy 偏差
- 绑定来源 ID：instructgpt-2022、ppo-2017

### 4. LLM RL 的特有困难（`core.rl.llm-rl.challenges`）
- 文件：`src/content/handbook/core/rl/llm-rl/challenges.md`
- order：4
- 摘要：与经典控制相比，LLM RL 面临动作空间巨大、轨迹极长、奖励模型不完美、在线采样成本高与推理引擎耦合等挑战。此外，置信区间窄的提示与稀疏终端奖励会造成高方差；策略倾向利用长度、格式与重复。工程上需处理 rollout 吞吐、长尾延迟、异步更新与内存管理。
- 必须覆盖的要点：
  - 稀疏终端奖励加长序列导致信用分配困难；token 级 KL 只是部分缓解
  - RM 是学习的近似，策略会找到其盲区；需要 KL、RM 集成、刷新数据与长度控制
  - rollout 占主要算力，采样延迟与长尾长度导致梯度 staleness 与吞吐瓶颈
  - 与 SFT 不同，RL 目标不保证能力单调提升；还可能压制罕见正确轨迹而收窄探索
- 绑定来源 ID：rlhf-survey-2023、verl-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `instructgpt-2022` · paper · 2022 · Training language models to follow instructions with human feedback — Ouyang et al.；同行评议；InstructGPT 论文，指令微调与 RLHF 奠定指令跟随行为 https://arxiv.org/abs/2203.02155
- `rlhf-survey-2023` · survey · 2023 · A Survey of Reinforcement Learning from Human Feedback — Timo Kaufmann et al.；综述/预印本；RLHF 组件与方法的系统梳理 https://arxiv.org/abs/2312.14925
- `rlhf-book-2024` · book · 2024 · The RLHF Book — Nathan Lambert；开源教材（Web 版持续更新）；系统整理 RLHF 与后训练实践 https://rlhfbook.com/

单元绑定来源：
- `instructgpt-2022` · paper · 2022 · Training language models to follow instructions with human feedback — Ouyang et al.；同行评议；InstructGPT 论文，指令微调与 RLHF 奠定指令跟随行为 https://arxiv.org/abs/2203.02155
- `ppo-2017` · paper · 2017 · Proximal Policy Optimization Algorithms — John Schulman et al.；预印本；PPO 原始论文 https://arxiv.org/abs/1707.06347
- `rlhf-book-2024` · book · 2024 · The RLHF Book — Nathan Lambert；开源教材（Web 版持续更新）；系统整理 RLHF 与后训练实践 https://rlhfbook.com/
- `rlhf-survey-2023` · survey · 2023 · A Survey of Reinforcement Learning from Human Feedback — Timo Kaufmann et al.；综述/预印本；RLHF 组件与方法的系统梳理 https://arxiv.org/abs/2312.14925
- `verl-2024` · paper · 2024 · HybridFlow: A Flexible and Efficient RLHF Framework — Guangming Sheng et al.；预印本；开源 RLHF 框架 verl/HybridFlow https://arxiv.org/abs/2409.19256

## 技术演进上下文

- 阶段「问题背景」：序列决策要求在环境模型未知时通过交互与奖励学习策略。监督学习假设样本独立同分布，难以处理延迟奖励、探索与长程后果；把语言生成、多轮对话和工具调用视为决策过程，使强化学习成为优化模型行为的自然框架，并引出奖励设计与采样成本问题。（局限：奖励稀疏或不可微、环境交互昂贵，监督目标与决策目标之间存在结构差异。）
- 阶段「技术突破」：PPO 的裁剪目标与 GAE 成为深度 RL 与 RLHF 的通用基线；Christiano 与 InstructGPT 将偏好奖励模型接入 PPO，把大模型对齐变成大规模 RL 工程；GRPO 进一步以组内相对优势去掉 critic，使可验证奖励的推理强化学习在算力与显存上变得可扩展。（局限：PPO/GRPO 的稳定性仍依赖实现细节与奖励设计，奖励 hacking 与长度偏置持续存在。）

## 岗位路径出现位置

- 大模型后训练工程师（`posttraining`）：先修知识
- 强化学习工程师（`rl`）：核心阶段 · LLM 强化学习与推理
- 对齐与可解释性研究员（`alignment-research`）：核心阶段 · 偏好学习与行为控制
- 具身智能算法工程师（`embodied`）：进阶 · 强化学习算法与 Agentic RL

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

# 写作简报 · 策略优化算法家族

- 主题 ID：`core.rl.policy-opt`
- 所属方向：`core.rl` · 强化学习与大模型强化学习
- 主题页文件：`src/content/handbook/core/rl/policy-opt.md`
- 单元目录：`src/content/handbook/core/rl/policy-opt/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.rl.llm-rl, core.rl.policy-gradient
- 相关主题：core.rl.rlvr, core.rl.algorithms, core.rl.credit, core.rl.theory
- 方向调研笔记：`docs/core-theory/research/core.rl.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

策略优化算法家族面向 LLM 的确定性 token 策略，围绕组内相对优势、重要性比裁剪、KL 正则与损失归一化展开。PPO 使用学习 critic 与裁剪；GRPO 去掉 critic、用组内归一化奖励；DAPO、Dr.GRPO、GSPO、Flat-RLVR 等改进采样、token 级损失、序列级比值与探索。核心争议包括长度偏差、熵坍缩与组大小的方差—成本权衡。

## 本模块知识单元（按顺序写独立文件）

### 1. GRPO：组内相对优势与无 critic 目标（`core.rl.policy-opt.grpo`）
- 文件：`src/content/handbook/core/rl/policy-opt/grpo.md`
- order：1
- 摘要：GRPO 对同一提示采样一组回答，用组内奖励标准化得到优势 (r_i − mean)/std，从而省去价值网络；目标沿用 PPO 式比值裁剪并加 KL 项。DeepSeekMath 提出该方法以降低 RLHF 的显存与计算开销，DeepSeek-R1 将其用于大规模推理 RL。组大小、奖励方差与组内基线质量决定其有效性。
- 必须覆盖的要点：
  - 优势 A_i = (r_i − mean(r))/std(r)（组内归一化），无需训练 critic，节省价值网络显存与前向
  - 目标为 E[ min(ρ_i A_i, clip(ρ_i,1−ε,1+ε) A_i) − β·KL(π‖π_ref) ]，其中 ρ 为序列或 token 级概率比
  - 组内全对或全错时优势为零，样本不产生梯度；固定组大小的计算开销随组线性增长
  - 无 critic 降低偏差但增加方差；组归一化会让奖励尺度信息丢失，需注意长度与难度差异
- 绑定来源 ID：deepseekmath-2024、deepseek-r1-2025

### 2. 裁剪、KL 与损失归一化的设计空间（`core.rl.policy-opt.clip`）
- 文件：`src/content/handbook/core/rl/policy-opt/clip.md`
- order：2
- 摘要：LLM 策略优化的细节决定稳定性：比值按 token 还是序列计算、裁剪区间是否对称、KL 用 k1/k2/k3 哪种估计、是否用无 KL 变体、损失在 token 或样本级如何归一化。DAPO 的 clip-higher 放宽上界以鼓励探索；Dr. GRPO 指出长度归一化与组内标准差会给长回答与低方差组引入偏置。
- 必须覆盖的要点：
  - Clip-higher 提高上裁剪阈值 ε_high，缓解熵坍缩并允许低概率但正确的 token 提升
  - Dr. GRPO 移除长度归一化与 std 归一化，指出二者会在正确长度差异与低方差题上系统性偏差
  - KL 估计需避免负值或过度惩罚；部分配方直接省略 KL，改用参考模型/裁剪与早停控制漂移
  - token-level loss 与 sequence-level loss 的归一化改变不同长度样本的权重，是长度偏置的来源之一
- 绑定来源 ID：dapo-2025、dr-grpo-2025

### 3. 序列级比值：GSPO 与 off-policy 稳定性（`core.rl.policy-opt.gspo`）
- 文件：`src/content/handbook/core/rl/policy-opt/gspo.md`
- order：3
- 摘要：GSPO 用整条序列的联合概率比（长度归一化后的几何平均）替代 token 级比值，并按序列级重要性权重裁剪与优化，以缓解 MoE 等模型在 token 级比值下方差过大导致训练崩溃的问题。它把重要性采样单元从 token 提升到序列，与 GRPO 的主要差异在于比值定义与裁剪粒度。
- 必须覆盖的要点：
  - 序列级比值 s_i = (π_θ(y_i|x)/π_old(y_i|x))^{1/|y_i|}，再对序列级权重做裁剪
  - token 级比值在长序列上连乘方差大，MoE 路由切换会放大不稳定；序列级更鲁棒
  - GSPO 与 GRPO 的差异集中在比值粒度与梯度加权，不是新的奖励设计
  - 更粗的粒度可能削弱对单个关键 token 的信用分配，需结合任务长度与模型类型选择
- 绑定来源 ID：gspo-2025

### 4. DAPO、Dr. GRPO、Flat-RLVR 等改进路线（`core.rl.policy-opt.variants`）
- 文件：`src/content/handbook/core/rl/policy-opt/variants.md`
- order：4
- 摘要：DAPO 提出解耦裁剪、动态采样、token 级策略损失与超长奖励整形四项改进，面向大规模开源 RLVR。Flat-RLVR 用 sharpness-aware 优化缓解分布锐化与多样性下降；Group DRO 式方法按题目难度动态分配采样预算。这些工作共同把注意力从算法骨架转向采样、归一化与优化几何。
- 必须覆盖的要点：
  - DAPO 的动态采样过滤全对/全错组以保持有效梯度，超长回答用惩罚而非截断处理
  - Flat-RLVR 通过锐度感知优化降低策略分布尖峰，保留罕见正确轨迹与 pass@k 多样性
  - 按题目正确率分组的鲁棒优化与自适应 rollout 分配，缓解固定组大小的计算浪费
  - 变体繁多但评测设置不一致；比较时需对齐数据、组大小、生成长度与计算预算
- 绑定来源 ID：dapo-2025、group-dro-rl-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `deepseekmath-2024` · report · 2024 · DeepSeekMath: Pushing the Limits of Mathematical Reasoning in Open Language Models — Zhihong Shao et al.；技术报告/预印本；GRPO 原始论文 https://arxiv.org/abs/2402.03300
- `dapo-2025` · report · 2025 · DAPO: An Open-Source LLM Reinforcement Learning System at Scale — Qiying Yu et al.；技术报告/预印本；DAPO 四项改进 https://arxiv.org/abs/2503.14476
- `gspo-2025` · report · 2025 · Group Sequence Policy Optimization — Chujie Zheng et al.；技术报告/预印本；序列级比值与裁剪 https://arxiv.org/abs/2507.18071

单元绑定来源：
- `dapo-2025` · report · 2025 · DAPO: An Open-Source LLM Reinforcement Learning System at Scale — Qiying Yu et al.；技术报告/预印本；DAPO 四项改进 https://arxiv.org/abs/2503.14476
- `deepseek-r1-2025` · paper · 2025 · DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning — DeepSeek-AI；技术报告/预印本；大规模 RLVR 推理训练 https://arxiv.org/abs/2501.12948
- `deepseekmath-2024` · report · 2024 · DeepSeekMath: Pushing the Limits of Mathematical Reasoning in Open Language Models — Zhihong Shao et al.；技术报告/预印本；GRPO 原始论文 https://arxiv.org/abs/2402.03300
- `dr-grpo-2025` · paper · 2025 · Understanding R1-Zero-Like Training: A Critical Perspective — Zichen Liu et al.；预印本；Dr. GRPO 与长度/归一化偏置分析 https://arxiv.org/abs/2503.20783
- `group-dro-rl-2026` · paper · 2026 · Group Distributionally Robust Optimization-Driven Reinforcement Learning for LLM Reasoning — Kishan Panaganti et al.；预印本/前沿；分组鲁棒优化应对异质题目分布 https://arxiv.org/abs/2601.19280
- `gspo-2025` · report · 2025 · Group Sequence Policy Optimization — Chujie Zheng et al.；技术报告/预印本；序列级比值与裁剪 https://arxiv.org/abs/2507.18071

## 技术演进上下文

- 阶段「技术突破」：PPO 的裁剪目标与 GAE 成为深度 RL 与 RLHF 的通用基线；Christiano 与 InstructGPT 将偏好奖励模型接入 PPO，把大模型对齐变成大规模 RL 工程；GRPO 进一步以组内相对优势去掉 critic，使可验证奖励的推理强化学习在算力与显存上变得可扩展。（局限：PPO/GRPO 的稳定性仍依赖实现细节与奖励设计，奖励 hacking 与长度偏置持续存在。）
- 阶段「方法分化」：方法分成并行路线：学习型奖励模型与可验证 verifier 奖励；结果奖励 ORM 与过程奖励 PRM；在线 PPO/GRPO 与离线 DPO/模仿学习；有 critic 的 PPO 与无 critic 的 GRPO；token 级重要性比与序列级比值（GSPO）。它们在奖励来源、方差控制与工程成本上作出不同假设。（局限：路线间常因数据、预算和评测不一致而难以定论，缺乏统一的统计比较协议。）
- 阶段「当前主流」：2025 年起 RLVR 与 GRPO 家族成为推理模型训练的主流配方，DAPO 等在采样过滤、clip-higher、token 级损失与超长奖励整形上系统化改进；多轮 Agentic RL 与工具环境训练兴起，verl、OpenRLHF 等系统把 rollout、训练与奖励服务解耦，支撑异步大规模训练。（局限：熵坍缩、长度膨胀、探索不足与真实环境成本成为规模化瓶颈，稳定性依赖大量调参经验。）
- 阶段「开放问题」：开放问题包括：RLVR 的提升究竟来自新能力还是基座分布的概率重加权？组相对优势与序列级比值的偏差—方差是否有闭式刻画？长程多轮任务中如何避免信用弥散与探索坍缩？如何设计可扩展且抗 reward hacking 的奖励机制并在不同规模间外推训练预算？（局限：现有诊断多为经验曲线，缺少可证伪的预测和跨规模验证。）

## 岗位路径出现位置

- 大模型后训练工程师（`posttraining`）：先修知识
- 强化学习工程师（`rl`）：核心阶段 · LLM 强化学习与推理
- 对齐与可解释性研究员（`alignment-research`）：前沿 · 对齐理论与优化前沿

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

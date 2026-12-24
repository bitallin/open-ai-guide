# 写作简报 · RLHF 与 RLAIF

- 主题 ID：`core.posttrain.rlhf`
- 所属方向：`core.posttrain` · 后训练与对齐
- 主题页文件：`src/content/handbook/core/posttrain/rlhf.md`
- 单元目录：`src/content/handbook/core/posttrain/rlhf/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.posttrain.reward, core.posttrain.sft
- 相关主题：core.rl.llm-rl, core.rl.policy-opt, core.posttrain.dpo, core.posttrain.behavior
- 方向调研笔记：`docs/core-theory/research/core.posttrain.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

RLHF 用奖励模型驱动策略优化，把偏好信号转化为逐 token 决策的改进；经典流程是 SFT、训练奖励模型、再用 PPO 配合 KL 约束优化策略。RLAIF 与宪法式 AI 用模型反馈替代或补充人类标注，降低标注成本并引入书面规范；核心张力在于有用性、无害性与奖励 hacking、训练稳定性之间的平衡。

## 本模块知识单元（按顺序写独立文件）

### 1. 三阶段流水线与 KL 约束目标（`core.posttrain.rlhf.pipeline`）
- 文件：`src/content/handbook/core/posttrain/rlhf/pipeline.md`
- order：1
- 摘要：InstructGPT 确立 SFT → 奖励模型 → PPO 微调的三段流水线：先以示范做监督微调，再用成对偏好训练奖励模型，最后以“奖励模型打分减去 KL 惩罚”为回报做策略优化。KL 项限制新策略偏离参考策略，防止策略在奖励模型盲区中崩坏。
- 必须覆盖的要点：
  - 目标为 max E[r_φ(x,y) − β·KL(π_θ ‖ π_ref)]，π_ref 通常是 SFT 模型或其变体
  - InstructGPT 中 1.3B 模型 RLHF 后的输出在人类偏好上超过 175B GPT-3 的输出，说明对齐可与参数规模部分解耦
  - 奖励模型只覆盖参考策略附近的回答，因此需要 KL 约束与在线采样把探索限制在可信区域
  - 各阶段数据需独立验证与去污染；SFT 数据与偏好数据同源时仍要划分留出集
- 绑定来源 ID：instructgpt-2022

### 2. 在语言模型上实现 PPO 的细节（`core.posttrain.rlhf.ppo`）
- 文件：`src/content/handbook/core/posttrain/rlhf/ppo.md`
- order：2
- 摘要：把自回归生成视为 token 级 MDP，以奖励模型作为终止奖励、KL 作为逐 token 惩罚，用 PPO 优化策略。工程实现涉及 value head 初始化、GAE、奖励与优势归一化、rollout 批量、裁剪范围与多 epoch 更新；这些细节往往决定训练是否稳定。
- 必须覆盖的要点：
  - 通常共享主干并附加 value head，critic 可由奖励模型初始化以为早期优势估计提供合理基线
  - KL 可逐 token 计入奖励或作为独立惩罚项，系数 β 控制优化收益与策略漂移的权衡
  - 优势归一化、reward whitening、梯度裁剪与学习率预热是常见稳定化手段，rollout 与训练策略需保持同步
  - PPO 的裁剪限制单步更新幅度，但长序列上仍会出现熵下降、长度漂移与价值估计失准
- 绑定来源 ID：instructgpt-2022、ppo-2017

### 3. RLAIF 与宪法式 AI 反馈（`core.posttrain.rlhf.rlaif`）
- 文件：`src/content/handbook/core/posttrain/rlhf/rlaif.md`
- order：3
- 摘要：RLAIF 用强模型代替人类标注者生成偏好或评分；宪法式 AI 先让模型依据书面原则批评并改写回答，再由模型判断哪个更好来训练奖励模型。二者把标注瓶颈转为提示与规范设计问题，但会继承裁判模型的偏差，并依赖原则文本对边缘案例的覆盖。
- 必须覆盖的要点：
  - Constitutional AI 包含监督阶段的批评—改写，以及偏好阶段依据原则进行 AI 比较两个步骤
  - RLAIF 在摘要等任务上可取得与 RLHF 相近甚至更好的结果，且模型反馈一致性更高、成本更低
  - AI 裁判的位置偏差、自我偏好、长度偏差与可被操纵性需要随机换序、参考校准与规则审计
  - 规范文本能显式表达安全政策，但难以穷尽边缘情况，且规范解释本身可能前后不一致
- 绑定来源 ID：rlaif-2023、constitutional-ai-2022

### 4. 工程实践、稳定性与开源配方（`core.posttrain.rlhf.practice`）
- 文件：`src/content/handbook/core/posttrain/rlhf/practice.md`
- order：4
- 摘要：开源配方（Tulu 3、Llama 3）把 RLHF 拆成可组合阶段，区分偏好优化、推理强化学习与安全微调，并公开数据配比、KL 调度与超参。实践中需监控奖励、KL、回答长度与胜率曲线，处理价值模型缺失、奖励服务延迟与多奖励加权等系统问题。
- 必须覆盖的要点：
  - Llama 3 将后训练组织为多轮 SFT、拒绝采样、DPO 与 PPO 循环，并报告各阶段在能力与安全上的增益与代价
  - Tulu 3 将偏好微调、可验证奖励 RL 与 RLHF 作为正交组件比较，强调数据与评测透明
  - 多奖励模型需线性加权或约束化组合，避免安全维度被有用性或长度奖励挤压
  - 监控应包含 KL 分位数、序列长度、奖励分解、离线胜率与在线评估的一致性
- 绑定来源 ID：tulu3-2024、llama3-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `instructgpt-2022` · paper · 2022 · Training language models to follow instructions with human feedback — Ouyang et al.；同行评议；InstructGPT 论文，指令微调与 RLHF 奠定指令跟随行为 https://arxiv.org/abs/2203.02155
- `helpful-harmless-2022` · paper · 2022 · Training a Helpful and Harmless Assistant with Reinforcement Learning from Human Feedback — Yuntao Bai et al.；预印本/技术报告；HHH 与有用-无害分离的 RLHF 实践 https://arxiv.org/abs/2204.05862
- `rlaif-2023` · paper · 2023 · RLAIF vs. RLHF: Scaling Reinforcement Learning from Human Feedback with AI Feedback — Harrison Lee et al.；同行评议；AI 反馈替代人类偏好的系统比较 https://arxiv.org/abs/2309.00267

单元绑定来源：
- `constitutional-ai-2022` · paper · 2022 · Constitutional AI: Harmlessness from AI Feedback — Yuntao Bai et al.；预印本；Constitutional AI 与 RLAIF https://arxiv.org/abs/2212.08073
- `instructgpt-2022` · paper · 2022 · Training language models to follow instructions with human feedback — Ouyang et al.；同行评议；InstructGPT 论文，指令微调与 RLHF 奠定指令跟随行为 https://arxiv.org/abs/2203.02155
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783
- `ppo-2017` · paper · 2017 · Proximal Policy Optimization Algorithms — John Schulman et al.；预印本；PPO 原始论文 https://arxiv.org/abs/1707.06347
- `rlaif-2023` · paper · 2023 · RLAIF vs. RLHF: Scaling Reinforcement Learning from Human Feedback with AI Feedback — Harrison Lee et al.；同行评议；AI 反馈替代人类偏好的系统比较 https://arxiv.org/abs/2309.00267
- `tulu3-2024` · report · 2024 · Tulu 3: Pushing Frontiers in Open Language Model Post-Training — Nathan Lambert et al.；技术报告/预印本；开源后训练配方、数据与消融 https://arxiv.org/abs/2411.15124

## 技术演进上下文

- 阶段「早期方法」：2017–2022 年间，Christiano 用成对比较学习奖励函数，Ziegler 与 Stiennon 把强化学习用于语言生成与摘要，InstructGPT 确立 SFT→奖励模型→PPO 的三阶段流水线；另一路径上 FLAN 以多任务模板、Self-Instruct 以模型自举生成指令，探索低成本扩展指令微调覆盖面的方式。（局限：三阶段流水线依赖昂贵人工标注与难以稳定的 PPO，奖励模型的覆盖和容量也限制了扩展。）
- 阶段「核心瓶颈」：当策略被过度优化于奖励模型时，真实偏好会先升后降；PPO 需要价值网络与在线 rollout，显存与工程复杂度高；偏好标注难以快速扩展到新领域，有用性与无害性目标互相挤压，安全训练还可能引入过度拒答与能力回退。这些瓶颈共同推动更便宜的离线和自动化替代方案。（局限：奖励 hacking、长度偏置与 KL 超参敏感使训练难以复现，安全—有用性的权衡缺乏统一度量。）
- 阶段「技术突破」：2022–2023 年出现两条突破：DPO 利用 KL 正则最优策略的闭式关系，把偏好优化化成仅依赖策略与参考模型对数概率的监督式损失，省去显式 RM 与在线 RL；Constitutional AI 与 RLAIF 用模型反馈及书面宪法替代大部分人工标注，显著降低成本并提供显式的规范控制入口。（局限：离线 DPO 缺少探索、易受分布偏移与长度偏置影响；AI 反馈继承裁判模型偏差并可能被规范漏洞绕过。）

## 岗位路径出现位置

- 大模型数据工程师（`data`）：先修知识
- 大模型后训练工程师（`posttraining`）：核心阶段 · 偏好数据、奖励建模与偏好优化
- 强化学习工程师（`rl`）：先修知识
- 大模型算法研究员（`researcher`）：先修知识
- AI 评估与安全工程师（`eval-safety`）：先修知识
- 对齐与可解释性研究员（`alignment-research`）：核心阶段 · 偏好学习与行为控制

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

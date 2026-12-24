# 写作简报 · 直接偏好优化

- 主题 ID：`core.posttrain.dpo`
- 所属方向：`core.posttrain` · 后训练与对齐
- 主题页文件：`src/content/handbook/core/posttrain/dpo.md`
- 单元目录：`src/content/handbook/core/posttrain/dpo/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.posttrain.rlhf, fnd.math.probability
- 相关主题：core.rl.llm-rl, core.rl.offline, core.posttrain.reward, core.rl.policy-opt
- 方向调研笔记：`docs/core-theory/research/core.posttrain.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

直接偏好优化跳过显式奖励模型与在线 RL，利用 KL 正则目标下最优策略与奖励的闭式关系，把偏好损失直接写成策略与参考策略对数概率的比值。由此派生出 IPO、KTO、ORPO、SimPO 等变体以及在线和迭代 DPO；争议在于离线假设、长度与似然位移偏置，以及与在线 RLHF 在不同任务上的相对强弱。

## 本模块知识单元（按顺序写独立文件）

### 1. 从 KL 正则 RLHF 到 DPO 的闭式推导（`core.posttrain.dpo.derivation`）
- 文件：`src/content/handbook/core/posttrain/dpo/derivation.md`
- order：1
- 摘要：KL 正则化目标的最优策略满足 π*(y|x) ∝ π_ref(y|x)·exp(r(x,y)/β)。将奖励解出为 β·log(π*/π_ref) 加仅依赖 x 的对数配分函数，代入 Bradley–Terry 损失即可消去配分函数，得到只依赖策略与参考模型对数概率的 DPO 损失。
- 必须覆盖的要点：
  - 最优性条件给出隐式奖励 r(x,y) = β log(π(y|x)/π_ref(y|x)) + 常数，配分函数只依赖提示 x 因而可在偏好差中约去
  - DPO 损失 L = −log σ(β[log π(y_w)/π_ref(y_w) − log π(y_l)/π_ref(y_l)])，梯度直接重加权偏好对
  - 推导假设离线偏好数据来自由该 KL 正则目标定义的偏好分布，否则闭式关系不保证成立
  - 无需显式 RM 与在线采样，训练成本低且易工程化，但失去在线探索与利用可扩展 RM 的能力
- 绑定来源 ID：dpo-2023

### 2. 损失变体：IPO、KTO、ORPO 与 SimPO（`core.posttrain.dpo.family`）
- 文件：`src/content/handbook/core/posttrain/dpo/family.md`
- order：2
- 摘要：不同变体针对 DPO 的缺陷：IPO 用恒等映射做偏好回归并加正则，缓解确定性偏好下的过拟合；KTO 基于前景理论只使用好/坏二元标签、不要求成对；ORPO 把 SFT 与 odds-ratio 偏好项合并且去掉 reference 模型；SimPO 使用长度归一化的隐式奖励与目标边际。
- 必须覆盖的要点：
  - IPO 将偏好建模为对奖赏差的 Φ 变换回归，在偏好确定性较高时抑制过度自信与梯度爆炸
  - KTO 以效用函数分别加权盈利与损失，适用于非成对、正负样本不平衡的反馈数据
  - ORPO 在监督负对数似然上乘以 odds-ratio 惩罚负样本，实现单阶段训练且不需要参考模型
  - SimPO 用平均对数似然作为隐式奖励并引入 margin γ，减少对 reference 与长度的依赖
- 绑定来源 ID：kto-2024、orpo-2024

### 3. 在线、迭代与自博弈变体（`core.posttrain.dpo.variants`）
- 文件：`src/content/handbook/core/posttrain/dpo/variants.md`
- order：3
- 摘要：离线 DPO 的分布偏移可用在线采样缓解：OAIF 周期性从当前策略采样并由 AI 反馈标注；Self-Rewarding 让模型自我评价并生成新偏好数据；SPO 把对齐视为偏好博弈，用自博弈逼近对称均衡。它们介于纯离线 DPO 与完整 RLHF 之间。
- 必须覆盖的要点：
  - OAIF 用当前策略生成回答并即时获得 AI 或人类反馈，减少离线数据与当前策略之间的分布漂移
  - Self-Rewarding 让模型自身作裁判生成偏好对并迭代训练，可能放大自我偏好与评估偏差
  - SPO 将偏好学习表述为两人零和博弈并用自博弈求解，理论上避免对 Bradley–Terry 常数假设的依赖
  - 迭代 DPO 反复用新策略刷新偏好数据再训练，本质上是离线的策略改进循环，成本介于 DPO 与 RLHF
- 绑定来源 ID：online-ai-feedback-2024、self-rewarding-2024

### 4. 训练细节、偏置与取舍（`core.posttrain.dpo.practice`）
- 文件：`src/content/handbook/core/posttrain/dpo/practice.md`
- order：4
- 摘要：DPO 实践中的敏感因素包括 β、学习率、参考模型更新策略、隐式奖励的似然位移（被选与未被选回答的绝对概率可能同时下降）、长度收缩或膨胀，以及偏好数据质量。与 PPO 相比 DPO 更简单稳定，但缺少显式探索，可能在分布外和复杂多轮任务上落后。
- 必须覆盖的要点：
  - β 越大越贴近参考策略，过小会过拟合偏好数据并导致输出多样性下降，常需按模型规模与数据量重新调参
  - 似然位移现象：偏好损失可能同时降低 chosen 的绝对对数似然，需同时监控似然、长度与 win-rate
  - 在线或迭代采样与定期更新 reference 能纠正分布偏移，但提高成本并引入新的反馈偏差
  - 选择 DPO 家族还是 PPO/RLVR 取决于任务是否有可验证奖励、是否需要在线探索和可扩展奖励建模
- 绑定来源 ID：simpo-2024、dpo-2023

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `dpo-2023` · paper · 2023 · Direct Preference Optimization: Your Language Model is Secretly a Reward Model — Rafael Rafailov et al.；同行评议；DPO 原始论文与隐式奖励推导 https://arxiv.org/abs/2305.18290
- `ipo-2023` · paper · 2023 · A General Theoretical Paradigm to Understand Learning from Human Preferences — Mohammad Gheshlaghi Azar et al.；同行评议；IPO 与偏好回归的一般框架 https://arxiv.org/abs/2310.12036
- `spo-2024` · paper · 2024 · Self-Play Preference Optimization for Language Model Alignment — Yue Wu et al.；同行评议；将偏好对齐建模为自博弈 https://arxiv.org/abs/2405.00675

单元绑定来源：
- `dpo-2023` · paper · 2023 · Direct Preference Optimization: Your Language Model is Secretly a Reward Model — Rafael Rafailov et al.；同行评议；DPO 原始论文与隐式奖励推导 https://arxiv.org/abs/2305.18290
- `kto-2024` · paper · 2024 · KTO: Model Alignment as Prospect Theoretic Optimization — Kawin Ethayarajh et al.；同行评议；基于前景理论的非成对偏好优化 https://arxiv.org/abs/2402.01306
- `online-ai-feedback-2024` · paper · 2024 · Direct Language Model Alignment from Online AI Feedback — Shangmin Guo et al.；预印本；在线 AI 反馈对齐 https://arxiv.org/abs/2402.04792
- `orpo-2024` · paper · 2024 · ORPO: Monolithic Preference Optimization without Reference Model — Jiwoo Hong et al.；同行评议；单阶段 odds-ratio 偏好优化 https://arxiv.org/abs/2403.07691
- `self-rewarding-2024` · paper · 2024 · Self-Rewarding Language Models — Weizhe Yuan et al.；预印本；模型自评分与自我迭代 https://arxiv.org/abs/2401.10020
- `simpo-2024` · paper · 2024 · SimPO: Simple Preference Optimization with a Reference-Free Reward — Yu Meng et al.；同行评议；长度归一化的无参考偏好优化 https://arxiv.org/abs/2405.14734

## 技术演进上下文

- 阶段「核心瓶颈」：当策略被过度优化于奖励模型时，真实偏好会先升后降；PPO 需要价值网络与在线 rollout，显存与工程复杂度高；偏好标注难以快速扩展到新领域，有用性与无害性目标互相挤压，安全训练还可能引入过度拒答与能力回退。这些瓶颈共同推动更便宜的离线和自动化替代方案。（局限：奖励 hacking、长度偏置与 KL 超参敏感使训练难以复现，安全—有用性的权衡缺乏统一度量。）
- 阶段「技术突破」：2022–2023 年出现两条突破：DPO 利用 KL 正则最优策略的闭式关系，把偏好优化化成仅依赖策略与参考模型对数概率的监督式损失，省去显式 RM 与在线 RL；Constitutional AI 与 RLAIF 用模型反馈及书面宪法替代大部分人工标注，显著降低成本并提供显式的规范控制入口。（局限：离线 DPO 缺少探索、易受分布偏移与长度偏置影响；AI 反馈继承裁判模型偏差并可能被规范漏洞绕过。）
- 阶段「方法分化」：此后方法分化为多条并行路线：在线 PPO/RLVR 与离线 DPO、IPO、KTO、ORPO、SimPO；人类反馈与 AI 反馈及宪法式规范；全参微调与 LoRA、QLoRA、蒸馏；通用偏好奖励与可验证奖励。安全后训练也逐步从通用能力训练中分阶段抽出，以显式红队与规范推理处理拒答行为。（局限：路线间的数据、计算预算与评测协议不一致，跨论文比较常把预算差异误读为方法优势。）
- 阶段「当前主流」：2024–2025 年的开源与工业配方趋于多阶段流水线：持续预训练与 SFT 之后，组合偏好优化、可验证奖励强化学习与安全微调；Tulu 3、Llama 3 等报告公开数据配比、KL 调度与逐阶段消融，评估也从单一胜率扩展到能力回退、安全红队与校准，并强调训练数据的透明度。（局限：阶段叠加造成归因困难，能力税、过度拒答与奖励过优化随规模和优化强度放大。）

## 岗位路径出现位置

- 大模型后训练工程师（`posttraining`）：核心阶段 · 偏好数据、奖励建模与偏好优化
- AI 评估与安全工程师（`eval-safety`）：先修知识
- 对齐与可解释性研究员（`alignment-research`）：核心阶段 · 偏好学习与行为控制

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

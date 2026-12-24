# 写作简报 · 奖励建模与偏好数据

- 主题 ID：`core.posttrain.reward`
- 所属方向：`core.posttrain` · 后训练与对齐
- 主题页文件：`src/content/handbook/core/posttrain/reward.md`
- 单元目录：`src/content/handbook/core/posttrain/reward/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.posttrain.sft, fnd.math.probability
- 相关主题：core.posttrain.rlhf, core.posttrain.dpo, core.rl.llm-rl, core.rl.theory
- 方向调研笔记：`docs/core-theory/research/core.posttrain.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

奖励建模把人类对回答的偏好压缩为可优化的标量信号，是 RLHF 与各类偏好优化的信号来源。核心问题包括如何设计并采集一致的成对偏好数据、用 Bradley–Terry 类模型训练奖励模型，以及控制奖励模型在策略过度优化下被利用（reward hacking 与奖励过优化）的风险。

## 本模块知识单元（按顺序写独立文件）

### 1. 偏好数据的采集与标注（`core.posttrain.reward.pref`）
- 文件：`src/content/handbook/core/posttrain/reward/pref.md`
- order：1
- 摘要：偏好数据通常由同一提示下多个候选回答的成对比较构成，由标注者判断哪个更好。数据质量取决于候选分布、标注指南、标注者一致性以及位置和长度偏差控制；候选可来自 SFT 策略、多个模型或在线采样，分布不匹配会让奖励模型对策略实际产出的回答产生系统性误判。
- 必须覆盖的要点：
  - Christiano 与 Stiennon 等工作确立用成对比较替代直接数值评分，再由比较推断潜在奖励的范式
  - 候选来源应接近当前策略分布，否则策略最优回答会落在奖励模型训练覆盖不到的不确定区域
  - 标注者间一致性、平局澄清与细粒度评分标准决定奖励噪声上界；需随机交换左右位置以消除位置偏差
  - 主动学习式采样优先标注模型分歧大或奖励不确定的样本，可在固定预算下提升 RM 有效性
- 绑定来源 ID：christiano-2017、summarize-rlhf-2020

### 2. Bradley–Terry 与偏好损失（`core.posttrain.reward.bt`）
- 文件：`src/content/handbook/core/posttrain/reward/bt.md`
- order：2
- 摘要：Bradley–Terry 模型假设回答 i 优于 j 的概率为 σ(r_i − r_j)。奖励模型通过最大化成对比较的对数似然训练，只确定相对差值与整体平移自由度；该假设可推广到 Plackett–Luce 多选排序、带平局或软标签的变体，其成立性本身也是对齐理论的讨论对象。
- 必须覆盖的要点：
  - 成对损失 L = −log σ(r(x, y_w) − r(x, y_l))，奖励只被约束到相对差值，存在常数平移不变性
  - 可加入每个标注者或对比的常数偏移吸收偏好差异，多候选比较可推广到 Plackett–Luce 模型
  - 对标注噪声可用软标签、概率化偏好或噪声鲁棒损失缓解；训练目标隐含着偏好可传递且可由标量表示的假设
  - 奖励模型的泛化要求它在未见提示与分布外回答上仍保持正确排序，而不仅是拟合训练对比
- 绑定来源 ID：christiano-2017

### 3. 奖励模型结构与训练细节（`core.posttrain.reward.model`）
- 文件：`src/content/handbook/core/posttrain/reward/model.md`
- order：3
- 摘要：语言模型奖励模型通常在 SFT 模型上接标量头，取末尾 token 的隐藏状态输出分数。实践中会使用多奖励模型集成、按数据量缩放参数量、分拆有益性与无害性奖励，并谨慎决定是否冻结底座；评估需覆盖分布内与分布外的排序准确率及对长度、格式的偏置。
- 必须覆盖的要点：
  - 标量头可接在 EOS token 表示上或做序列池化；训练可用成对损失或列表损失，常与 SFT 共享底座
  - 多奖励模型集成并对分数做归一化能降低单模型噪声，但会增加推理与采样成本
  - 有用性与无害性分别建模可避免目标冲突，也可用多头共享底座或带约束的多目标奖励
  - 需报告验证集排序准确率、校准性与长度、格式、谄媚等偏置诊断
- 绑定来源 ID：helpful-harmless-2022、summarize-rlhf-2020

### 4. 奖励过优化、代理失配与 Goodhart（`core.posttrain.reward.overopt`）
- 文件：`src/content/handbook/core/posttrain/reward/overopt.md`
- order：4
- 摘要：当策略被过度优化于学习到的奖励模型时，真实人类偏好常常先升后降。Gao 等人给出奖励过优化的缩放规律，把过优化误差建模为与参考策略 KL 距离的函数；机制包括利用奖励模型误差、长度偏置与格式投机，缓解手段包括 KL 约束、RM 集成、早停、数据刷新与直接偏好方法。
- 必须覆盖的要点：
  - 过优化曲线：代理奖励随优化强度单调上升，真实偏好先升后降，因此存在最优 KL 预算而非越大越好
  - Skalse 等人形式化 reward hacking：代理奖励在策略集合上与真实奖励高度相关，仍可能被策略利用而产生错位
  - 长度偏置是典型例子：若训练数据中长度与获胜相关，策略会通过膨胀输出来刷分
  - 缓解需组合 KL 正则与早停、RM 集成、对抗样本、在线刷新偏好数据和显式长度归一化
- 绑定来源 ID：rm-overopt-2022、reward-hacking-2022

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `christiano-2017` · paper · 2017 · Deep reinforcement learning from human preferences — Paul Christiano et al.；同行评议；由成对偏好学习奖励模型的开创性工作 https://arxiv.org/abs/1706.03741
- `summarize-rlhf-2020` · paper · 2020 · Learning to summarize from human feedback — Nisan Stiennon et al.；同行评议；将 RLHF 用于摘要与人类偏好评估的早期代表 https://arxiv.org/abs/2009.01325
- `rm-overopt-2022` · paper · 2022 · Scaling Laws for Reward Model Overoptimization — Leo Gao et al.；同行评议；奖励过优化与 KL 距离的经验缩放律 https://arxiv.org/abs/2210.10760

单元绑定来源：
- `christiano-2017` · paper · 2017 · Deep reinforcement learning from human preferences — Paul Christiano et al.；同行评议；由成对偏好学习奖励模型的开创性工作 https://arxiv.org/abs/1706.03741
- `helpful-harmless-2022` · paper · 2022 · Training a Helpful and Harmless Assistant with Reinforcement Learning from Human Feedback — Yuntao Bai et al.；预印本/技术报告；HHH 与有用-无害分离的 RLHF 实践 https://arxiv.org/abs/2204.05862
- `reward-hacking-2022` · paper · 2022 · Defining and Characterizing Reward Hacking — Joar Skalse et al.；同行评议；奖励黑客定义与度量 https://arxiv.org/abs/2209.13085
- `rm-overopt-2022` · paper · 2022 · Scaling Laws for Reward Model Overoptimization — Leo Gao et al.；同行评议；奖励过优化与 KL 距离的经验缩放律 https://arxiv.org/abs/2210.10760
- `summarize-rlhf-2020` · paper · 2020 · Learning to summarize from human feedback — Nisan Stiennon et al.；同行评议；将 RLHF 用于摘要与人类偏好评估的早期代表 https://arxiv.org/abs/2009.01325

## 技术演进上下文

- 阶段「理论基础」：监督微调把指令遵循表述为条件分布拟合；偏好学习进一步假设成对判断来自潜在标量奖励（Bradley–Terry），RLHF 在 KL 正则下求解最优策略，形成“奖励模型 + 策略优化”的框架，也为 DPO 的隐式奖励闭式推导与对齐理论中的可辨识性讨论提供出发点。（局限：偏好可传递、标量效用可表示与离线分布一致等假设在真实数据中常被违反。）
- 阶段「早期方法」：2017–2022 年间，Christiano 用成对比较学习奖励函数，Ziegler 与 Stiennon 把强化学习用于语言生成与摘要，InstructGPT 确立 SFT→奖励模型→PPO 的三阶段流水线；另一路径上 FLAN 以多任务模板、Self-Instruct 以模型自举生成指令，探索低成本扩展指令微调覆盖面的方式。（局限：三阶段流水线依赖昂贵人工标注与难以稳定的 PPO，奖励模型的覆盖和容量也限制了扩展。）
- 阶段「核心瓶颈」：当策略被过度优化于奖励模型时，真实偏好会先升后降；PPO 需要价值网络与在线 rollout，显存与工程复杂度高；偏好标注难以快速扩展到新领域，有用性与无害性目标互相挤压，安全训练还可能引入过度拒答与能力回退。这些瓶颈共同推动更便宜的离线和自动化替代方案。（局限：奖励 hacking、长度偏置与 KL 超参敏感使训练难以复现，安全—有用性的权衡缺乏统一度量。）

## 岗位路径出现位置

- 大模型数据工程师（`data`）：先修知识
- 大模型后训练工程师（`posttraining`）：核心阶段 · 偏好数据、奖励建模与偏好优化
- 强化学习工程师（`rl`）：先修知识
- 大模型算法研究员（`researcher`）：先修知识
- AI 评估与安全工程师（`eval-safety`）：先修知识
- 对齐与可解释性研究员（`alignment-research`）：先修知识

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

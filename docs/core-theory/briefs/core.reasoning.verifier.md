# 写作简报 · 验证器与自我修正

- 主题 ID：`core.reasoning.verifier`
- 所属方向：`core.reasoning` · 推理能力与 Test-Time Scaling
- 主题页文件：`src/content/handbook/core/reasoning/verifier.md`
- 单元目录：`src/content/handbook/core/reasoning/verifier/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.reasoning.supervision, core.posttrain.reward
- 相关主题：core.reasoning.tts, core.reasoning.rl, agt.harness.verification, core.reasoning.limits
- 方向调研笔记：`docs/core-theory/research/core.reasoning.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

验证器为候选答案或步骤打分，用于选择、早停与纠正；自我修正则让模型基于反馈修改输出。关键争议是：没有外部反馈时，模型能否真正识别并修复自身错误？Critic 模型与过程验证器尝试引入独立监督，但仍受奖励黑客与分布偏移限制。

## 本模块知识单元（按顺序写独立文件）

### 1. 验证器作为选择与早停信号（`core.reasoning.verifier.reward`）
- 文件：`src/content/handbook/core/reasoning/verifier/reward.md`
- order：1
- 摘要：验证器把“找到解”变成“识别好解”：ORM/PRM 为候选打分，用于 Best-of-N、束搜索与早停；理想验证器应在低置信步骤停下并触发重搜。
- 必须覆盖的要点：
  - 验证器与生成器应尽量异源或异分布，减少共享盲区
  - 步级验证可提前截断错误链，节省后续 token 与调用次数
  - 验证器分数需校准，否则阈值早停会把正确答案误杀
  - 推理型验证器（先验证再判分）可提升复杂证明的判别力
- 绑定来源 ID：lets-verify-2023、rewarding-progress-2024

### 2. 内在自我修正与 Self-Refine/Reflexion（`core.reasoning.verifier.intrinsic`）
- 文件：`src/content/handbook/core/reasoning/verifier/intrinsic.md`
- order：2
- 摘要：Self-Refine 让模型生成初稿、自我反馈并迭代修改；Reflexion 把失败经验写成语言反思存入记忆。二者在多轮任务有效，但依赖外部信号或可验证反馈。
- 必须覆盖的要点：
  - Self-Refine 的循环是生成、自我反馈、再生成，无需额外训练但成本翻倍
  - Reflexion 将行动结果转为 verbal feedback，帮助 agent 在后续尝试中避免重复错误
  - 在推理题上，若无外部答案或工具，反馈常只是重复原有错误
  - 停止条件、反馈信噪比与迭代次数决定收益，过度迭代可能引入新错误
- 绑定来源 ID：self-refine-2023、reflexion-2023

### 3. 内在自我修正的边界（`core.reasoning.verifier.limit`）
- 文件：`src/content/handbook/core/reasoning/verifier/limit.md`
- order：3
- 摘要：Huang 等人发现，仅靠模型自身、没有外部反馈时，自我修正往往无法提升甚至降低推理准确率：模型难以识别错误，且会为了“修正”而改动原本正确的答案。
- 必须覆盖的要点：
  - 自我修正的收益高度依赖提示是否泄露“答案有错”这一信息
  - 模型自评存在确认偏差，容易把错误推理判为正确
  - 真正有效的外部反馈包括执行结果、检索证据、测试用例与人工标注
  - 评测自我修正应同时报告初始答案准确率与修正后准确率、改动率
- 绑定来源 ID：self-correct-limits-2023

### 4. Critic 模型与可扩展监督（`core.reasoning.verifier.critic`）
- 文件：`src/content/handbook/core/reasoning/verifier/critic.md`
- order：4
- 摘要：独立训练的 critic 可审查输出，相当于验证器的 LLM 化。CriticGPT 能帮助人类评审发现更多代码缺陷，但也可能生成看似合理却错误的批评。
- 必须覆盖的要点：
  - Critic 训练需要高质量批评数据与偏好标注，常以人类评审为监督
  - critic 可插入 RLHF、代码评审与推理验证，承担“可扩展监督”角色
  - critic 与生成器同源时存在共同的盲区与偏好，需多样性或工具校验
  - 评估 critic 要看净收益（发现的真实错误减误报），而非单独准确率
- 绑定来源 ID：criticgpt-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `self-refine-2023` · paper · 2023 · Self-Refine: Iterative Refinement with Self-Feedback — Madaan et al.；同行评议；生成-批评-修改循环 https://arxiv.org/abs/2303.17651
- `self-correct-limits-2023` · paper · 2023 · Large Language Models Cannot Self-Correct Reasoning Yet — Huang et al.；同行评议；无外部反馈时内在自我修正难以提升推理 https://arxiv.org/abs/2310.01798
- `criticgpt-2024` · paper · 2024 · LLM Critics Help Catch LLM Bugs — Nat McAleese et al.；预印本；LLM Critic 发现代码缺陷 https://arxiv.org/abs/2407.00215

单元绑定来源：
- `criticgpt-2024` · paper · 2024 · LLM Critics Help Catch LLM Bugs — Nat McAleese et al.；预印本；LLM Critic 发现代码缺陷 https://arxiv.org/abs/2407.00215
- `lets-verify-2023` · paper · 2023 · Let's Verify Step by Step — Hunter Lightman et al.；同行评议（ICLR 2024）；过程监督与过程奖励模型 https://arxiv.org/abs/2305.20050
- `reflexion-2023` · paper · 2023 · Reflexion: Language Agents with Verbal Reinforcement Learning — Shinn et al.；同行评议；语言化反思记忆 https://arxiv.org/abs/2303.11366
- `rewarding-progress-2024` · paper · 2024 · Rewarding Progress: Scaling Automated Process Verifiers for LLM Reasoning — Setlur et al.；同行评议；将过程验证 informativeness 与“过程优势”联系 https://arxiv.org/abs/2410.08146
- `self-correct-limits-2023` · paper · 2023 · Large Language Models Cannot Self-Correct Reasoning Yet — Huang et al.；同行评议；无外部反馈时内在自我修正难以提升推理 https://arxiv.org/abs/2310.01798
- `self-refine-2023` · paper · 2023 · Self-Refine: Iterative Refinement with Self-Feedback — Madaan et al.；同行评议；生成-批评-修改循环 https://arxiv.org/abs/2303.17651

## 技术演进上下文

- 阶段「核心瓶颈」：单条 CoT 的中间错误无法定位，结果监督只在最终答案上给稀疏奖励；自我修正缺少外部反馈而难以奏效；并行采样的 pass@k 覆盖提升无法自动转化为 maj@k 准确率，人类步骤标注又昂贵又难扩展。（局限：验证器可靠性、过程标注成本与选择瓶颈限制了测试时计算的收益，模型还会用表面格式投机奖励。）
- 阶段「当前主流」：主流推理系统采用混合配方：基座先做长 CoT 冷启动与 SFT，再用 RLVR 强化，推理时按预算使用长思维链、验证器、Best-of-N 与工具调用；s1/budget forcing 与 Qwen3 等探索思考/非思考模式切换，效率方法开始进入产品。（局限：系统复杂、成本高且难复现，各阶段贡献难以归因；验证器与奖励模型可能过拟合评测分布，长度控制仍是人工调参。）
- 阶段「开放问题」：关键未决问题包括：固定 token/FLOP 预算下顺序长 CoT 与并行采样如何最优切换；如何训练能随采样规模扩展的验证器；RLVR 能否从数学代码迁移到开放域而不损害通用能力；以及 CoT 在何种条件下可作为可信的监控接口。（局限：现有证据多来自小规模或单一基准，缺乏统一计算口径与忠实性度量，答案仍将随模型与任务而变化。）

## 岗位路径出现位置

- 大模型后训练工程师（`posttraining`）：前沿 · 推理后训练前沿
- 强化学习工程师（`rl`）：核心阶段 · Agentic RL 与训练系统
- 大模型算法研究员（`researcher`）：前沿 · 推理、搜索与泛化
- 推理优化工程师（`inference`）：前沿 · 推理时计算的调度
- Agent 应用工程师（`agent-app`）：前沿 · 长程任务的验证与环境反馈
- Agent Harness 工程师（`agent-harness`）：前沿 · 长时 Agent 的可验证与学习

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

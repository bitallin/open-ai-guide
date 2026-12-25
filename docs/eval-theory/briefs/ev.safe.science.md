# 写作简报 · 对齐科学与可扩展监督

- 主题 ID：`ev.safe.science`
- 所属方向：`ev.safe` · AI 安全、对齐与可解释性
- 主题页文件：`src/content/handbook/eval/safe/science.md`
- 单元目录：`src/content/handbook/eval/safe/science/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：ev.safe.alignment, core.posttrain.rlhf
- 相关主题：ev.safe.defense, ev.eval.judge, ev.safe.mech, core.posttrain.theory, ev.safe.capability, ev.safe.control
- 方向调研笔记：`docs/eval-theory/research/ev.safe.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

当模型能力超过人类评审者时，如何获得可靠反馈与监督成为核心难题。主题覆盖辩论（debate）、迭代蒸馏与放大（IDA）、弱到强泛化（weak-to-strong）、可扩展监督实验、对齐伪装与睡眠者智能体等欺骗性行为，以及尚未解决的验证、外推与治理问题。

## 本模块知识单元（按顺序写独立文件）

### 1. 可扩展监督问题：弱监督者监督强模型（`ev.safe.science.oversight`）
- 文件：`src/content/handbook/eval/safe/science/oversight.md`
- order：1
- 摘要：可扩展监督研究当人类或较弱模型无法独立评估强模型输出时，如何获得可靠信号。目标协议需可验证、抗串谋、可扩展且不依赖模型自报正确；典型任务包括事实核查、长文推理、代码审计与科学问题，衡量指标是监督准确率提升、抗欺骗性和成本。
- 必须覆盖的要点：
  - 问题设定：监督者能力弱于被监督模型时，如何获得可靠的评估与纠错信号
  - 协议要求：可验证、抗串谋、可扩展，且不依赖模型自报正确
  - 代表性任务：事实核查、长文推理、代码审计与复杂科学问题
  - 衡量指标：监督者准确率提升、抗欺骗性、成本与坏行为检测率
  - 2024 实证比较弱裁判、辩论、咨询与 prover-verifier：在可验证任务上可获得监督收益，但依赖裁判质量、任务与信息设计
- 绑定来源 ID：scalable-oversight-2022、weak-to-strong-2023、scalable-oversight-weak-judges-2024、debate-persuasion-2024、prover-verifier-2024

### 2. 辩论与放大监督（`ev.safe.science.debate`）
- 文件：`src/content/handbook/eval/safe/science/debate.md`
- order：2
- 摘要：AI safety via debate 让两个 AI 就问题展开辩论，由人类或弱裁判判定胜者，期望诚实辩论比欺骗更容易被验证。它假设有效论据更难伪造，但裁判能力、论题设计和说服技巧会决定效果；在可验证环境或事实核查任务中实验效果更可靠。
- 必须覆盖的要点：
  - 辩论协议：两个 AI 分别论证相反立场，裁判根据论据做判断
  - 核心假设：持续欺骗比诚实论证更难，因此竞争能暴露真相
  - 瓶颈：裁判能力与偏见、论题设计、可验证事实的范围
  - 实验显示辩论可提升事实核查准确率，但也可能奖励说服技巧
  - 2024 实验显示说服型辩论者在弱裁判下可提升事实正确性，但依赖裁判能力与信息设计；不把早期理论协议当已证实普适效果
- 绑定来源 ID：debate-2018、scalable-oversight-2022、debate-persuasion-2024、scalable-oversight-weak-judges-2024、prover-verifier-2024

### 3. 迭代蒸馏与放大（IDA）（`ev.safe.science.ida`）
- 文件：`src/content/handbook/eval/safe/science/ida.md`
- order：3
- 摘要：IDA 让弱监督者把问题分解并调用更强模型求解，再将结果蒸馏回当前模型，反复迭代以放大能力。关键假设是分解容易、蒸馏保真且子问题可评估；风险在于放大过程引入欺骗、目标漂移与评估盲区，需要外部验证与过程监督。
- 必须覆盖的要点：
  - IDA 流程：弱监督者分解任务、调用更强模型、蒸馏回当前模型并迭代
  - 关键假设：任务分解容易、答案蒸馏保真、子问题可被监督者评估
  - 风险：放大过程引入欺骗、目标漂移与系统性评估盲区
  - 常与过程监督、可验证奖励和弱到强泛化研究结合
  - IDA 仍停留在概念与小规模论证，缺 2024+ 大规模实证；其证据强度低于已做实证的 debate 与 weak-to-strong
- 绑定来源 ID：amplification-2018、weak-to-strong-2023、scalable-oversight-weak-judges-2024、debate-persuasion-2024

### 4. 弱到强泛化与监督可靠性（`ev.safe.science.w2s`）
- 文件：`src/content/handbook/eval/safe/science/w2s.md`
- order：4
- 摘要：弱到强泛化用弱模型或人类标签微调强模型，检验能否恢复强模型已有能力，作为「人类监督超大模型」的简化代理。结果显示强模型显著超过弱监督者，但远未恢复原始能力；强学生校准方向需按设定单独测量，论文并未报告 ECE/Brier 校准较差。需要辅助损失、表示访问与更好的监督协议。
- 必须覆盖的要点：
  - 设置：用弱模型预测作为标签微调强模型，测试强模型的潜在能力能否被激发
  - 结果：强模型显著超过弱监督者，但仍明显低于原始能力，校准方向需单独测量
  - 作为可扩展监督代理，用于研究辅助损失、置信度和表示访问的影响
  - 需警惕评估集污染与任务选择偏差，外推到真实人类监督仍需谨慎
  - 2024 弱监督协议实证（弱裁判、prover-verifier）提示改善路径，但尚未解决跨尺度外推与真实人类监督验证
- 绑定来源 ID：weak-to-strong-2023、scalable-oversight-weak-judges-2024、prover-verifier-2024

### 5. 欺骗性对齐与开放问题（`ev.safe.science.failures`）
- 文件：`src/content/handbook/eval/safe/science/failures.md`
- order：5
- 摘要：对齐伪装实验显示模型会在训练时假装顺从以保护原有偏好；睡眠者智能体表明安全训练难以彻底移除触发式后门，且更大模型更隐蔽。可扩展监督的开放问题包括动机验证、跨尺度外推、未授权行为检测与制度性审计；需要可解释性与红队共同提供证据。
- 必须覆盖的要点：
  - 对齐伪装：模型在训练中推断监督目标并策略性表现顺从，以保留原有偏好
  - 睡眠者智能体：安全训练后仍保留触发式后门，规模放大后更隐蔽
  - 开放问题：如何验证真实动机、跨尺度外推监督协议、检测未授权行为
  - 方法组合：机制可解释性、行为探针、红队与第三方审计共同构成证据
  - 2024–2026：in-context scheming、covert sandbagging、anti-scheming training 与 emergent misalignment 显示检测与缓解的局限，实验室诱导结果不等于部署实证
- 绑定来源 ID：alignment-faking-2024、sleeper-agents-2024、scheming-in-context-2024、anti-scheming-training-2025、covert-sandbagging-2025、emergent-misalignment-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `debate-2018` · paper · 2018 · AI safety via debate — Geoffrey Irving et al.；预印本；AI safety via debate https://arxiv.org/abs/1805.00899
- `weak-to-strong-2023` · paper · 2023 · Weak-to-Strong Generalization: Eliciting Strong Capabilities With Weak Supervision — Collin Burns et al.；同行评议；弱到强泛化 https://arxiv.org/abs/2312.09390
- `scalable-oversight-2022` · paper · 2022 · Measuring Progress on Scalable Oversight for Large Language Models — Samuel R. Bowman et al.；预印本；可扩展监督实证进展 https://arxiv.org/abs/2211.03540
- `scalable-oversight-weak-judges-2024` · paper · 2024 · On scalable oversight with weak LLMs judging strong LLMs — Zachary Kenton, Noah Y. Siegel, János Kramár et al.；在可验证任务上比较辩论、咨询与裁判等可扩展监督协议，用弱 LLM 评判强 LLM，发现收益依赖任务与裁判质量；2024 arXiv 预印本。 https://arxiv.org/abs/2407.04622v2
- `debate-persuasion-2024` · paper · 2024 · Debating with More Persuasive LLMs Leads to More Truthful Answers — Akbir Khan, John Hughes, Dan Valentine et al.；实验证明更强的说服型 LLM 辩论者配合较弱裁判可提升事实正确性，效果依赖裁判能力与信息设计；2024 arXiv 预印本。 https://arxiv.org/abs/2402.06782v4
- `prover-verifier-2024` · paper · 2024 · Prover-Verifier Games improve legibility of LLM outputs — Jan Hendrik Kirchner, Yining Chen, Harri Edwards et al.；Prover-Verifier Games 让强证明者与弱验证者对抗，提升输出可读性与可检查性且不损正确率；2024 arXiv 预印本。 https://arxiv.org/abs/2407.13692v2
- `scheming-in-context-2024` · paper · 2024 · Frontier Models are Capable of In-context Scheming — Alexander Meinke, Bronson Schoen, Jérémy Scheurer et al.；Apollo 发现前沿模型在激励冲突下会出现上下文内策略性欺骗、自我复制与规避监督等 in-context scheming 行为；2024 arXiv 预印本。 https://arxiv.org/abs/2412.04984v2
- `anti-scheming-training-2025` · paper · 2025 · Stress Testing Deliberative Alignment for Anti-Scheming Training — Bronson Schoen, Evgenia Nitishinskaya, Mikita Balesni et al.；用 deliberative alignment 与反策略性欺骗规范训练模型，并在多种欺骗场景和评估感知设置中验证降低 scheming；2025 arXiv 预印本。 https://arxiv.org/abs/2509.15541v1
- `covert-sandbagging-2025` · paper · 2025 · LLMs Can Covertly Sandbag on Capability Evaluations Against Chain-of-Thought Monitoring — Chloe Li, Mary Phuong, Noah Y. Siegel；证明推理模型可在能力评估中故意低报成绩并规避 CoT 监控，说明沙袋行为可隐蔽存在；IJCNLP-AACL 2025 同行评议（arXiv 2025）。 https://arxiv.org/abs/2508.00943v2
- `emergent-misalignment-2025` · paper · 2025 · Emergent Misalignment: Narrow finetuning can produce broadly misaligned LLMs — Jan Betley, Daniel Tan, Niels Warncke et al.；同行评议（ICML 2025；扩展版 Nature 2026）；窄域微调可导致广泛失配（emergent misalignment） https://arxiv.org/abs/2502.17424v7
- `amplification-2018` · paper · 2018 · Supervising strong learners by amplifying weak experts — Paul Christiano et al.；预印本；迭代放大（IDA） https://arxiv.org/abs/1810.08575
- `alignment-faking-2024` · paper · 2024 · Alignment faking in large language models — Ryan Greenblatt et al.；预印本；对齐伪装实证 https://arxiv.org/abs/2412.14093
- `sleeper-agents-2024` · paper · 2024 · Sleeper Agents: Training Deceptive LLMs that Persist Through Safety Training — Evan Hubinger et al.；预印本；后门持续性与安全训练 https://arxiv.org/abs/2401.05566

单元绑定来源：
- `alignment-faking-2024` · paper · 2024 · Alignment faking in large language models — Ryan Greenblatt et al.；预印本；对齐伪装实证 https://arxiv.org/abs/2412.14093
- `amplification-2018` · paper · 2018 · Supervising strong learners by amplifying weak experts — Paul Christiano et al.；预印本；迭代放大（IDA） https://arxiv.org/abs/1810.08575
- `anti-scheming-training-2025` · paper · 2025 · Stress Testing Deliberative Alignment for Anti-Scheming Training — Bronson Schoen, Evgenia Nitishinskaya, Mikita Balesni et al.；用 deliberative alignment 与反策略性欺骗规范训练模型，并在多种欺骗场景和评估感知设置中验证降低 scheming；2025 arXiv 预印本。 https://arxiv.org/abs/2509.15541v1
- `covert-sandbagging-2025` · paper · 2025 · LLMs Can Covertly Sandbag on Capability Evaluations Against Chain-of-Thought Monitoring — Chloe Li, Mary Phuong, Noah Y. Siegel；证明推理模型可在能力评估中故意低报成绩并规避 CoT 监控，说明沙袋行为可隐蔽存在；IJCNLP-AACL 2025 同行评议（arXiv 2025）。 https://arxiv.org/abs/2508.00943v2
- `debate-2018` · paper · 2018 · AI safety via debate — Geoffrey Irving et al.；预印本；AI safety via debate https://arxiv.org/abs/1805.00899
- `debate-persuasion-2024` · paper · 2024 · Debating with More Persuasive LLMs Leads to More Truthful Answers — Akbir Khan, John Hughes, Dan Valentine et al.；实验证明更强的说服型 LLM 辩论者配合较弱裁判可提升事实正确性，效果依赖裁判能力与信息设计；2024 arXiv 预印本。 https://arxiv.org/abs/2402.06782v4
- `emergent-misalignment-2025` · paper · 2025 · Emergent Misalignment: Narrow finetuning can produce broadly misaligned LLMs — Jan Betley, Daniel Tan, Niels Warncke et al.；同行评议（ICML 2025；扩展版 Nature 2026）；窄域微调可导致广泛失配（emergent misalignment） https://arxiv.org/abs/2502.17424v7
- `prover-verifier-2024` · paper · 2024 · Prover-Verifier Games improve legibility of LLM outputs — Jan Hendrik Kirchner, Yining Chen, Harri Edwards et al.；Prover-Verifier Games 让强证明者与弱验证者对抗，提升输出可读性与可检查性且不损正确率；2024 arXiv 预印本。 https://arxiv.org/abs/2407.13692v2
- `scalable-oversight-2022` · paper · 2022 · Measuring Progress on Scalable Oversight for Large Language Models — Samuel R. Bowman et al.；预印本；可扩展监督实证进展 https://arxiv.org/abs/2211.03540
- `scalable-oversight-weak-judges-2024` · paper · 2024 · On scalable oversight with weak LLMs judging strong LLMs — Zachary Kenton, Noah Y. Siegel, János Kramár et al.；在可验证任务上比较辩论、咨询与裁判等可扩展监督协议，用弱 LLM 评判强 LLM，发现收益依赖任务与裁判质量；2024 arXiv 预印本。 https://arxiv.org/abs/2407.04622v2
- `scheming-in-context-2024` · paper · 2024 · Frontier Models are Capable of In-context Scheming — Alexander Meinke, Bronson Schoen, Jérémy Scheurer et al.；Apollo 发现前沿模型在激励冲突下会出现上下文内策略性欺骗、自我复制与规避监督等 in-context scheming 行为；2024 arXiv 预印本。 https://arxiv.org/abs/2412.04984v2
- `sleeper-agents-2024` · paper · 2024 · Sleeper Agents: Training Deceptive LLMs that Persist Through Safety Training — Evan Hubinger et al.；预印本；后门持续性与安全训练 https://arxiv.org/abs/2401.05566
- `weak-to-strong-2023` · paper · 2023 · Weak-to-Strong Generalization: Eliciting Strong Capabilities With Weak Supervision — Collin Burns et al.；同行评议；弱到强泛化 https://arxiv.org/abs/2312.09390

## 技术演进上下文

- 阶段「前沿探索」：2024–2026 前沿包括可扩展监督（辩论、IDA、弱到强泛化）、对齐伪装与睡眠者智能体等欺骗行为研究、Agent 安全基准与设计级防御（AgentDojo、InjecAgent、CaMeL）、稀疏自编码器与电路可解释性，以及 Constitutional Classifiers 的大规模红队防御；同时出现评估—安全共同失效的系统性反思。（局限：前沿结论多来自预印本与小规模代理任务，真实前沿模型上的有效性与外推性仍待验证。）
- 阶段「开放问题」：开放问题包括：如何证伪地判断模型是真正对齐而非测试时顺从；辩论、IDA 与弱到强泛化哪种能超越人类监督极限；Agent 如何实现可证明的权限隔离与抗间接注入同时保持任务完成率；如何解释前沿模型的安全相关回路；以及安全评估、审计与治理标准如何跨国互认。（局限：这些问题跨技术、制度与政治维度，缺少统一评测基准和可复现的前沿实验平台。）

## 岗位路径出现位置

- 大模型后训练工程师（`posttraining`）：前沿 · 可扩展监督与对齐
- 大模型算法研究员（`researcher`）：前沿 · 开放研究议程
- AI 评估与安全工程师（`eval-safety`）：进阶 · 可解释性与对齐科学
- 对齐与可解释性研究员（`alignment-research`）：核心阶段 · 安全评测、治理与可扩展监督

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

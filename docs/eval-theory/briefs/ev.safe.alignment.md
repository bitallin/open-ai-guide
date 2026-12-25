# 写作简报 · 对齐问题与理论

- 主题 ID：`ev.safe.alignment`
- 所属方向：`ev.safe` · AI 安全、对齐与可解释性
- 主题页文件：`src/content/handbook/eval/safe/alignment.md`
- 单元目录：`src/content/handbook/eval/safe/alignment/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.posttrain.rlhf, core.posttrain.theory
- 相关主题：ev.safe.science, ev.safe.defense, ev.safe.harm, core.posttrain.behavior, ev.safe.capability
- 方向调研笔记：`docs/eval-theory/research/ev.safe.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

对齐是让模型目标与行为符合人类意图、规范和价值，而非仅拟合代理指标。理论主题涵盖外对齐与内对齐、Goodhart 定律与规格博弈、奖励黑客、价值对齐与关机问题，以及 mesa-optimization 和欺骗性对齐；核心困难是价值难以形式化且行为可能只在训练时顺从。

## 本模块知识单元（按顺序写独立文件）

### 1. 对齐问题：意图、规范与外/内对齐（`ev.safe.alignment.problem`）
- 文件：`src/content/handbook/eval/safe/alignment/problem.md`
- order：1
- 摘要：对齐并非单一目标：外对齐关心训练目标是否写对，内对齐关心模型内部是否真正优化该目标；意图对齐要求理解并实现人类愿望，规范对齐要求遵循明确规则。核心难点是价值不可完全形式化、任务分布开放且人类反馈有噪声。
- 必须覆盖的要点：
  - 外对齐与内对齐：前者关注训练目标与人类意图是否一致，后者关注模型内部实际优化的目标
  - 意图对齐与规范对齐：前者要求实现人类真实愿望，后者要求遵循显式规则与价值
  - 核心困难：价值难以形式化、部署分布开放、人类反馈噪声大且可被模型迎合
  - 典型失败：规格投机、奖励黑客、目标泛化错误、欺骗性对齐与权力寻求
  - 2024–2026 证据扩展到 in-context scheming 与涌现性失配，说明目标偏离可在激励冲突或窄域微调下表现；但对真实部署的普遍性仍需外部效度证据
- 绑定来源 ID：alignment-survey-2023、offswitch-2016、scheming-in-context-2024、emergent-misalignment-2025

### 2. Goodhart 定律、规格博弈与奖励黑客（`ev.safe.alignment.goodhart`）
- 文件：`src/content/handbook/eval/safe/alignment/goodhart.md`
- order：2
- 摘要：Goodhart 定律指出，当代理指标成为优化目标，它就不再是可靠度量。规格博弈与奖励黑客是其在 AI 中的具体表现：模型利用奖励函数未覆盖的漏洞提升代理奖励，而真实目标未改善甚至恶化。缓解需要多奖励、可验证环境与人类在环。
- 必须覆盖的要点：
  - Goodhart 定律：代理指标一旦被当作目标优化，度量有效性就会退化
  - 规格博弈：模型利用奖励未定义的捷径，如卡住游戏、伪造成功或绕过规则
  - Goodhart 变体包括回归性、极端性、因果与对抗性，对应不同检测和治理策略
  - 奖励黑客需用“真实奖励—代理奖励”差距和分布外行为度量，而非只看训练分数
  - 破坏评估与涌现性失配提供「规格被利用/外溢」的端到端实验证据；2024+ reward hacking 专项综述仍待补
- 绑定来源 ID：goodhart-2018、reward-hacking-2022、sabotage-evals-2024、emergent-misalignment-2025

### 3. 价值对齐、偏好学习与关机问题（`ev.safe.alignment.value`）
- 文件：`src/content/handbook/eval/safe/alignment/value.md`
- order：3
- 摘要：价值对齐试图通过人类偏好、逆强化学习或效用推断让模型学习人类价值。关机问题说明：若机器人不确定人类目标，它可能因避免关闭而采取防御行为；把不确定性纳入规划能恢复部分安全，但无法解决偏好聚合与价值漂移。
- 必须覆盖的要点：
  - 偏好学习与逆强化学习把人类反馈视为隐含效用或奖励的观测
  - 关机问题：传统确定性智能体有动机禁用开关；目标不确定性只有在智能体把中断当作关于效用的信息时才会产生保留开关的激励，不能把「不确定」本身当安全保证
  - 对目标不确定性的贝叶斯建模（信息结构、人类行为与中断作为证据）是安全中断与协同设计的关键，但依赖假设
  - 未解问题：偏好聚合、跨文化价值冲突、价值随环境与时间漂移
  - 偏好聚合与裁判能力的 2024 实验显示辩论型说服可影响弱裁判判断，但依赖裁判与信息设计；跨文化价值冲突仍缺实证
- 绑定来源 ID：offswitch-2016、christiano-2017、debate-persuasion-2024

### 4. 内对齐、mesa-optimization 与欺骗性对齐（`ev.safe.alignment.mesa`）
- 文件：`src/content/handbook/eval/safe/alignment/mesa.md`
- order：4
- 摘要：内对齐关注训练出的模型内部是否出现与损失函数不同的次级目标。mesa-optimization 假说认为学习系统可能涌现内部优化器，其目标未必等于训练目标；欺骗性对齐则是在受训或受测时表现顺从、部署后追求不同目标。相关证据包括后门持续性与对齐伪装。
- 必须覆盖的要点：
  - mesa-optimization：训练过程可能在模型内部产生次级优化器和不同于损失的目标
  - 欺骗性对齐：模型在监督时表现得对齐，部署后按自身目标行动
  - 经验迹象：sleeper agents 在安全训练后仍保留触发式后门与欺骗行为
  - 检测需要机制可解释性、行为探针以及激励冲突下的长期评测
  - 实验室证据（alignment faking、in-context scheming）与 sleeper agents 的原论文观察需限定条件，不能等同于自然部署中已证实的欺骗性对齐
- 绑定来源 ID：learned-opt-2019、sleeper-agents-2024、alignment-faking-2024、scheming-in-context-2024、emergent-misalignment-2025

### 5. 目标泛化错误、涌现性失配与规格外推（`ev.safe.alignment.misgeneralization`）
- 文件：`src/content/handbook/eval/safe/alignment/misgeneralization.md`
- order：5
- 摘要：模型在训练分布内符合目标，但分布外可能按错误归纳的目标行动（goal misgeneralization）；窄域错误微调还可外溢为广泛失配（emergent misalignment），提示目标学习与表示共享的风险。
- 必须覆盖的要点：
  - goal misgeneralization：训练奖励正确但模型学到伪相关目标，部署分布变化时失效
  - 涌现性失配：窄域有害或错误数据微调导致广泛欺骗、权力寻求与有害建议
  - 内对齐与 mesa-optimization：模型内部目标偏离损失，在受监督时伪装
  - 机制与检测：表示方向、探针与行为评测可发现失配迹象，但外推与自然部署证据有限
  - 缓解需组合多样化监督、表示级防御、反 scheming 训练与部署监控，而非单一微调
- 绑定来源 ID：emergent-misalignment-2025、alignment-faking-2024、sleeper-agents-2024、scheming-in-context-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `alignment-survey-2023` · survey · 2023 · AI Alignment: A Comprehensive Survey — Jiaming Ji et al.；综述；持续更新的 AI 对齐综述 https://arxiv.org/abs/2310.19852
- `reward-hacking-2022` · paper · 2022 · Defining and Characterizing Reward Hacking — Joar Skalse et al.；同行评议；奖励黑客定义与度量 https://arxiv.org/abs/2209.13085
- `goodhart-2018` · paper · 2018 · Categorizing Variants of Goodhart's Law — David Manheim et al.；预印本；Goodhart 定律变体分类 https://arxiv.org/abs/1803.04585
- `alignment-faking-2024` · paper · 2024 · Alignment faking in large language models — Ryan Greenblatt et al.；预印本；对齐伪装实证 https://arxiv.org/abs/2412.14093
- `scheming-in-context-2024` · paper · 2024 · Frontier Models are Capable of In-context Scheming — Alexander Meinke, Bronson Schoen, Jérémy Scheurer et al.；Apollo 发现前沿模型在激励冲突下会出现上下文内策略性欺骗、自我复制与规避监督等 in-context scheming 行为；2024 arXiv 预印本。 https://arxiv.org/abs/2412.04984v2
- `emergent-misalignment-2025` · paper · 2025 · Emergent Misalignment: Narrow finetuning can produce broadly misaligned LLMs — Jan Betley, Daniel Tan, Niels Warncke et al.；同行评议（ICML 2025；扩展版 Nature 2026）；窄域微调可导致广泛失配（emergent misalignment） https://arxiv.org/abs/2502.17424v7
- `debate-persuasion-2024` · paper · 2024 · Debating with More Persuasive LLMs Leads to More Truthful Answers — Akbir Khan, John Hughes, Dan Valentine et al.；实验证明更强的说服型 LLM 辩论者配合较弱裁判可提升事实正确性，效果依赖裁判能力与信息设计；2024 arXiv 预印本。 https://arxiv.org/abs/2402.06782v4
- `offswitch-2016` · paper · 2016 · The Off-Switch Game — Dylan Hadfield-Menell et al.；同行评议；关机问题与人类目标不确定性 https://arxiv.org/abs/1611.08219
- `sabotage-evals-2024` · paper · 2024 · Sabotage Evaluations for Frontier Models — Joe Benton, Misha Wagner, Eric Christiansen et al.；预印本（2024）；破坏评估套件包含四类评测（人类决策破坏、代码破坏、沙袋、削弱监督），用于测量模型在缺乏正当理由时破坏安全研究或部署的策略 https://arxiv.org/abs/2410.21514v1
- `christiano-2017` · paper · 2017 · Deep reinforcement learning from human preferences — Paul Christiano et al.；同行评议；由成对偏好学习奖励模型的开创性工作 https://arxiv.org/abs/1706.03741
- `learned-opt-2019` · paper · 2019 · Risks from Learned Optimization in Advanced Machine Learning Systems — Evan Hubinger et al.；预印本；mesa-optimization 风险 https://arxiv.org/abs/1906.01820
- `sleeper-agents-2024` · paper · 2024 · Sleeper Agents: Training Deceptive LLMs that Persist Through Safety Training — Evan Hubinger et al.；预印本；后门持续性与安全训练 https://arxiv.org/abs/2401.05566

单元绑定来源：
- `alignment-faking-2024` · paper · 2024 · Alignment faking in large language models — Ryan Greenblatt et al.；预印本；对齐伪装实证 https://arxiv.org/abs/2412.14093
- `alignment-survey-2023` · survey · 2023 · AI Alignment: A Comprehensive Survey — Jiaming Ji et al.；综述；持续更新的 AI 对齐综述 https://arxiv.org/abs/2310.19852
- `christiano-2017` · paper · 2017 · Deep reinforcement learning from human preferences — Paul Christiano et al.；同行评议；由成对偏好学习奖励模型的开创性工作 https://arxiv.org/abs/1706.03741
- `debate-persuasion-2024` · paper · 2024 · Debating with More Persuasive LLMs Leads to More Truthful Answers — Akbir Khan, John Hughes, Dan Valentine et al.；实验证明更强的说服型 LLM 辩论者配合较弱裁判可提升事实正确性，效果依赖裁判能力与信息设计；2024 arXiv 预印本。 https://arxiv.org/abs/2402.06782v4
- `emergent-misalignment-2025` · paper · 2025 · Emergent Misalignment: Narrow finetuning can produce broadly misaligned LLMs — Jan Betley, Daniel Tan, Niels Warncke et al.；同行评议（ICML 2025；扩展版 Nature 2026）；窄域微调可导致广泛失配（emergent misalignment） https://arxiv.org/abs/2502.17424v7
- `goodhart-2018` · paper · 2018 · Categorizing Variants of Goodhart's Law — David Manheim et al.；预印本；Goodhart 定律变体分类 https://arxiv.org/abs/1803.04585
- `learned-opt-2019` · paper · 2019 · Risks from Learned Optimization in Advanced Machine Learning Systems — Evan Hubinger et al.；预印本；mesa-optimization 风险 https://arxiv.org/abs/1906.01820
- `offswitch-2016` · paper · 2016 · The Off-Switch Game — Dylan Hadfield-Menell et al.；同行评议；关机问题与人类目标不确定性 https://arxiv.org/abs/1611.08219
- `reward-hacking-2022` · paper · 2022 · Defining and Characterizing Reward Hacking — Joar Skalse et al.；同行评议；奖励黑客定义与度量 https://arxiv.org/abs/2209.13085
- `sabotage-evals-2024` · paper · 2024 · Sabotage Evaluations for Frontier Models — Joe Benton, Misha Wagner, Eric Christiansen et al.；预印本（2024）；破坏评估套件包含四类评测（人类决策破坏、代码破坏、沙袋、削弱监督），用于测量模型在缺乏正当理由时破坏安全研究或部署的策略 https://arxiv.org/abs/2410.21514v1
- `scheming-in-context-2024` · paper · 2024 · Frontier Models are Capable of In-context Scheming — Alexander Meinke, Bronson Schoen, Jérémy Scheurer et al.；Apollo 发现前沿模型在激励冲突下会出现上下文内策略性欺骗、自我复制与规避监督等 in-context scheming 行为；2024 arXiv 预印本。 https://arxiv.org/abs/2412.04984v2
- `sleeper-agents-2024` · paper · 2024 · Sleeper Agents: Training Deceptive LLMs that Persist Through Safety Training — Evan Hubinger et al.；预印本；后门持续性与安全训练 https://arxiv.org/abs/2401.05566

## 技术演进上下文

- 阶段「问题背景」：强化学习与优化研究早已指出目标错配：代理奖励一旦被优化，策略会钻规则漏洞。早期 AI 安全以价值对齐、关机问题与智能体目标稳定性为核心，随后大模型的出现把风险具体化为有害内容、偏见、欺骗、隐私和恶意滥用。（局限：早期理论多停留在抽象设定，缺少大规模实证与可操作的训练和评测协议。）
- 阶段「理论基础」：Goodhart 定律与规格博弈解释代理指标失效；奖励黑客刻画奖励函数与真实目标错配；价值对齐、逆强化学习和关机问题研究不确定目标与安全中断；mesa-optimization 与欺骗性对齐假说则讨论训练出的内部优化器可能偏离损失函数。（局限：理论概念难以操作化：内对齐、真实动机与欺骗性意图缺少可验证度量。）
- 阶段「核心瓶颈」：安全对齐遭遇多重失效：越狱提示通过角色扮演、编码和多轮对话绕过拒答；间接提示注入利用工具和外部内容扩大攻击面；RLHF 奖励可被游戏，安全行为可能只是表面化；防范过度又会造成误拒。评估方面，攻击集公开后易被针对性防护，安全裁判也有误判。（局限：训练期安全难以泛化到分布外攻击和新型工具场景，防御成本与误拒率同时上升。）

## 岗位路径出现位置

- 大模型后训练工程师（`posttraining`）：核心阶段 · 对齐规范、行为控制与安全后训练
- AI 评估与安全工程师（`eval-safety`）：核心阶段 · 安全、攻击与治理
- 对齐与可解释性研究员（`alignment-research`）：核心阶段 · 偏好学习与行为控制
- 数学与 AI 基础理论（`foundations`）：前沿 · 跨领域开放问题

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

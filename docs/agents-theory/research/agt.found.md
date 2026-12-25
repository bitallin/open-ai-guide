# agt.found 调研笔记（Agent 基础、推理、规划与决策）

## 调研方法与日期

- 调研日期：2026-12-25。
- 读取范围：`src/data/knowledge/domains/agents.json` 的 `agt.found` 分支（10 个主题、46 个知识单元，含 summary/requires/related/单元 keypoints/sources）；`src/data/knowledge/sources.json` 中绑定到 `agt.found` 的 50 条来源及全量 1,287 条来源的标题/年份过滤；`storylines.json` 的 `story.agt.found`；`paths.json` 中 `agent-app`、`agent-harness`、`agent-infra`、`embodied` 等引用 `agt.found.*` 的路径；`docs/design/11-theory-content-standard.md` 与 `docs/agents-theory/` 的作者/内容规范。
- 检索工具：`scripts/arxiv.py search/ids` 在调研期间持续返回 HTTP 429（四个调研 Agent 并发触发限流），因此改用 arXiv 摘要页（`https://arxiv.org/abs/<id>`）逐条核对标题、作者、提交日期、comments 与 journal reference，并用 arXiv 站内检索（title/全字段）发现候选；`output/source-verification.json` 与 `sources.json` 用于排除已存在来源。WebSearch 可用但不稳定，WebFetch 访问 arxiv.org 被网络策略拒绝；未做全文精读，未对会议录用做独立网页核验。
- 证据标记：**已核对** = arXiv 摘要页标题/作者/日期与拟引用信息一致；**已核对（venue）** = arXiv comments 或 journal reference 明确给出会议/期刊；**待核验** = 仅凭记忆或二手线索，未写入新来源。除 `self-correction-survey-2024`（TACL 2024）与 `agentic-reasoning-2025`（ACL 2025）外，其余新来源一律按 `arXiv preprint` 处理，不猜测录用会议。
- 已知误命中（已剔除，不进入来源清单）：`2408.05939` 实为 UniPortrait（非 rStar）；`2406.03859` 实为水产养殖论文（非 ReST-MCTS*）；`2409.04109` 实为“LLM 生成研究想法”论文（非 LLM 不确定性综述）；`2406.15927` 是 Semantic Entropy Probes，而非 Nature 2024 的 Semantic Entropy 论文，引用时不得混用。

---

## 现有覆盖评估

### 总体判断

现有 `agt.found` 以「理性 Agent/BDI/学习型 Agent → LLM Agent 四模块与 ReAct/CoALA → 推理、规划、搜索、记忆、决策、反思、世界模型、可靠性」组织，主干正确，AIMA、Sutton-Barto、Kaelbling POMDP、CoT、ReAct、Reflexion、ToT、LATS、Generative Agents、DreamerV3、Genie 等经典来源齐全，单元摘要与 keypoints 总体准确。主要问题：

1. **知识基线普遍停在 2023–2024 年**：46 个单元中 30 个单元只绑定 pre-2024 来源（按 `sources.json` 的 `year` 字段），集中在 `planning`（4/4）、`search`（4/4）、`decision`（4/4）、`reasoning`（5/5）与 `concepts`（4/5）；这些单元无法满足“每单元至少 1 条 2024+ 来源”的正文验收要求。
2. **规划缺“执行—监控—重规划”主线**：现有 4 个规划单元覆盖经典规划、任务分解、Plan-and-Execute、LLM+P，但没有重规划/计划修复/执行监控/放弃的决策；2024–2026 的 LLM-Modulo、Plan-and-Act、重规划基准与计划承诺理论均缺席。
3. **决策主题缺“校准、弃答、选择性行动”**：`decision` 只讲 MDP/POMDP、期望效用、偶然/认知不确定性与风险，且全部为 pre-2024 来源；没有 LLM 置信度校准、语义熵、弃答基准或共形预测（共形预测来源待核验）。
4. **搜索停在提示式树搜索**：ToT/LATS/LLM-as-value 之后，学习型价值模型与自演化搜索（rStar 互推理、rStar-Math、Agent Q 的 MCTS+DPO）未覆盖；MCTS 单元仅引 AlphaZero，缺 UCT/经典 MCTS 原始来源（待核验）。
5. **记忆缺 2024–2026 评测与系统层视角**：`memory` 未绑定 `longmemeval-2024`、`locomo-2024`、`mem0-2025`、`zep-2025`、`memoryagentbench-2025`、`memos-2025`；`memory.vector-store` 只引 2023 来源；冲突消解、时序有效期、基准成本均未进入 keypoints。这些来源已在 `sources.json` 中存在（部分用于 `app.product.memory`），可直接复用。
6. **反思与推理存在重复与边界不清**：`reasoning.reflexion-head` 与 `reflection.reflexion` 讲同一 Reflexion 机制；`memory.experience` 与 `reflection.experience` 都讲 ExpeL/AWM/Voyager；无明确“本单元不复述 X”的边界，正文阶段容易产生跨单元长段复制。
7. **前沿争议被写成定论**：`limits.theory-eval` 把 Illusion of Thinking 的经验结论写成“不可能对所有问题可靠求解”；`limits.context-rot` 依赖 Chroma 技术报告（非同行评议）；`search.llm-as-value` 谈校准却只引 ToT/LATS 自评。需要标注证据类型与反方证据（`illusion-comment-2025`）。
8. **与世界模型/具身及 Agentic RL 的边界需写清**：`world` 缺 Dreamer 4、Cosmos 与世界模型评估/长程一致性；`core.rl.agentic` 已拥有 Agentic RL 的训练环境、rollout、奖励与训练基础设施，`agt.found` 只应讲“认知/决策/规划/学习范式”，不得复述 RL 算法细节。

### 各主题覆盖度

| 主题 | 覆盖度 | 已有强项 | 主要缺口 / 问题 |
|---|---|---|---|
| `agt.found.concepts` | 中高 | 理性 Agent/PEAS、反应/审议/混合、BDI、RL、历史线索；AIMA 与 Sutton-Barto 权威 | BDI、PDDL、HTN 缺原始文献；`rational-agent`/`taxonomy`/`bdi`/`learning-agent` 仅 pre-2024 来源；缺 2024+ Agent 架构/分类综述；BDI 承诺与 LLM 计划承诺未连接 |
| `agt.found.llm` | 中高 | 四模块综述、ReAct、CoALA、prompt chain→自治循环谱系 | 仅 `architecture-spectrum` 有 2024+ 来源；`four-modules`/`perceive-think-act`/`react-paradigm`/`cognitive-arch` 均停留在 2022–2023；缺 agentic reasoning、agentic RL 对架构的改写；CoALA 的 procedural memory 表述偏弱 |
| `agt.found.reasoning` | 中高 | CoT、Self-Ask、ReAct、Reflexion、Faith and Fate、Turpin 忠实性 | 5/5 单元缺 2024+ 来源；无 2024–2025 忠实性证据与长 CoT/RL 内化推理；无自我修正局限综述；`act-interleave` 把 Toolformer 当“推理-行动交错”不准确；Reflexion 与 reflection 重复 |
| `agt.found.planning` | 中 | 经典规划/PDDL/HTN、Plan-and-Solve、Plan-and-Execute/ReWOO、LLM+P、PlanBench | 4/4 单元缺 2024+ 来源；无重规划/计划修复/执行监控/计划承诺；LLM-Modulo、Plan-and-Act、2024 规划综述、2026 重规划基准均缺席；经典规划仅引基准论文，缺理论原始来源 |
| `agt.found.search` | 中 | MCTS、ToT、LATS、策略/价值双角色、预算意识 | 4/4 单元缺 2024+ 来源；缺学习型价值模型、过程奖励、自对弈 MCTS（rStar、rStar-Math、Agent Q）；MCTS 仅引 AlphaZero，UCT/经典综述待补；缺搜索成本账本 |
| `agt.found.memory` | 中高 | 记忆类型、向量记忆、写入/反思、遗忘/冲突、经验记忆；A-MEM、Memory Survey | 仅 `vector-store` 缺 2024+；未绑定 LongMemEval/LoCoMo/MemoryAgentBench/Mem0/Zep/MemOS；缺记忆评测五维/四能力、时序知识图谱、测试时学习与冲突消解；MemGPT“换页”表述易误解 |
| `agt.found.decision` | 中低 | MDP/POMDP、期望效用/风险、偶然/认知不确定性、LLM 风险决策 | 4/4 单元缺 2024+ 来源（最高 2023）；无置信度校准/语义熵/弃答/共形预测（共形待核验）；`risk-llm` 用 goal-misgen/toolemu 支撑“自报置信度过度自信”，来源与论点不匹配 |
| `agt.found.reflection` | 中 | Self-Refine、Reflexion、元认知、跨任务经验、自我修正局限 | `self-refine`/`reflexion` 缺 2024+；缺 2024 自我修正批判综述（Kamoi et al., TACL）；经验单元与 memory.experience 重复；元认知缺弃答/校准证据 |
| `agt.found.world` | 中 | 世界模型、DreamerV3、Genie、V-JEPA 2、环境接口 | 缺 Dreamer 4、Cosmos、Genie 2/3（后者官方博客未核验）；`model-rollout`/`env-interface` 缺 2024+ 来源；缺世界模型评测、长程一致性与物理合理性讨论；“在赛车环境学习可选策略”表述不清 |
| `agt.found.limits` | 中高 | 错误累积、循环/漂移/活锁、工具误用、上下文退化、理论边界与评估 | 2024+ 来源齐但证据偏少；Illusion of Thinking 争议未并列；Context Rot 为技术报告；缺重规划失败/恢复基准；缺与 `core.rl.agentic` 的边界说明 |

### 具体错误、过时或证据不匹配项

- `agt.found.decision.risk-llm`：keypoint“模型自报置信度常过度自信，需要外部校准或集成”只绑定 `goal-misgen-2022`、`toolemu-2023`，两者都不是置信度校准研究；应改绑 `semantic-entropy-probes-2024`、`abstentionbench-2025`，并注明“过度自信”是跨模型经验观察而非单个来源结论。
- `agt.found.limits.theory-eval`：keypoint“组合与长链推理存在表达和计算边界，不可能对所有问题可靠求解”把可计算性/复杂度的一般命题与 `illusion-thinking-2025` 的具体实验结论混为一谈；该文已被 `illusion-comment-2025`（A. Lawsen）质疑实验设计与复杂度口径。应拆成“理论边界（待引教材/复杂度文献）”与“Illusion of Thinking 的经验主张（预印本，有争议）”两句。
- `agt.found.search.llm-as-value`：keypoint“自评可能偏乐观或受位置、格式偏差影响，需要校准”只绑定 `tot-2023`、`lats-2023`，两文没有系统校准实验；需补不确定性/校准来源，或把“需要校准”改为待验证假设。
- `agt.found.planning.classical`：PDDL/HTN 的定义与“前向/后向搜索与启发式函数”只引 `planbench-2022`（基准论文）；缺 PDDL 原始规范（McDermott et al., 1998）、HTN 经典文献（Erol et al., 1994）与规划教材/综述（待核验）。`planning` 主题 4 个单元均无 2024+ 来源。
- `agt.found.search.mcts`：UCT 是 keypoint 的核心概念，但唯一来源是 `alphazero-2017`；MCTS 的 UCT 原始文献（Kocsis & Szepesvári, 2006）与综述待核验。
- `agt.found.reasoning.act-interleave`：绑定 `toolformer-2023` 作为“工具增强推理”不准确。Toolformer 是自监督学习“何时/调用哪个 API”，不产生 Thought–Action–Observation 交错轨迹；应移到 `llm`/工具学习边界，或明确区分“工具学习”与“推理-行动交错”。
- `agt.found.memory.vector-store`：MemGPT“用函数调用在内外存间换页”是 OS 比喻，原论文是 virtual context management（main context 与 external/recall/archival storage 间的数据移动），不是硬件分页；建议改为“主上下文与外部记忆存储之间的换入换出”。
- `agt.found.world.latent-generative`：keypoint“Ha 与 Schmidhuber 用 VAE+MDN-RNN 在赛车环境学习可选策略”表述有歧义（应为“学习控制策略”），且 World Models 的“在梦中训练”与后续 Dreamer 的 RSSM 应区分。
- `agt.found.reasoning.reflexion-head` 与 `agt.found.reflection.reflexion`：两处都写“Actor/Evaluator/Self-Reflection + 语言化反思写入记忆”，内容高度重叠；`memory.experience` 与 `reflection.experience` 同样重叠。正文阶段必须划界，否则触发跨单元重复审计。
- `agt.found.llm.cognitive-arch`：CoALA 的记忆分类是 working/episodic/semantic **procedural** 四类，keypoint 写“可扩展程序性记忆”弱化了其在论文中的地位；应改为“包含程序性记忆（技能/代码）”。
- `story.agt.found` 与 `paths.json`：主线仍停在 ToT/LATS/ExpeL/Dreamer/Genie，未提 2024–2026 的重规划、记忆评测、校准/弃答、学习型搜索、世界模型新进展；`agent-app` 路径的“规划、记忆与工具调用”可补上述单元。

---

## 缺口分析与新增/更新建议

### 总览

| 建议 | 优先级 | 类型 | 理由 |
|---|---|---|---|
| 新增单元 `agt.found.planning.replan`（执行监控、重规划与计划修复） | P0 | 新单元 | `planning` 仅 4 单元；2024–2026 规划主线从“一次规划”转向“执行中修复/放弃”；现有 4 单元全为 pre-2024 来源 |
| 新增单元 `agt.found.decision.calibration`（置信度校准、弃答与选择性行动） | P0 | 新单元 | `decision` 仅 4 单元且全 pre-2024；校准/弃答是 LLM Agent 风险决策的核心缺口，现有 `risk-llm` 证据不匹配 |
| 给 30 个“仅 pre-2024 来源”单元补 2024+ 来源与要点 | P0 | 既有单元增补 | 正文验收硬性要求每单元至少 1 条 2024+ 来源；`reasoning`/`planning`/`search`/`decision` 最集中 |
| 新增单元 `agt.found.search.learned-search`（学习型价值模型与自演化搜索） | P1 | 新单元 | `search` 仅 4 单元；rStar/rStar-Math/Agent Q 代表“搜索生成训练数据/策略”的新范式，区别于提示式 ToT/LATS |
| `memory` 补评测、时序记忆与系统层（复用现有来源 + 新增 Zep/MemoryAgentBench/MemOS） | P1 | 既有主题增补 | 记忆研究 2024–2026 重心转向评测（LongMemEval/LoCoMo/MemoryAgentBench）与图/时序记忆；现有来源已在库中 |
| `reflection`/`reasoning` 去重并补自我修正批判综述 | P1 | 既有单元增补 | 解决 Reflexion/ExpeL 双写；Kamoi et al. TACL 2024 提供“何时有效”的系统证据 |
| `limits.theory-eval` 补争议与方法论边界 | P1 | 既有单元增补 | Illusion of Thinking 被批评；需并列 `illusion-thinking-2025` 与 `illusion-comment-2025`，避免把预印本写成定论 |
| `world` 补 Dreamer 4、Cosmos 与世界模型评估 | P2 | 既有单元增补 | `model-rollout`/`env-interface` 缺 2024+ 来源；生成式世界模型需讲长程一致性与物理合理性 |
| 补 BDI/PDDL/HTN/UCT 原始文献与 2024+ Agent 架构综述 | P2 | 来源核验 | 经典理论目前只靠教材/基准；需额外核验原始论文与非 arXiv 综述，本次未写入 spec |
| 更新 `story.agt.found` 与相关 paths | P2 | 六维 | 让主线覆盖规划修复、记忆评测、校准/弃答、学习型搜索与世界模型新进展 |

### 新增单元 1：`agt.found.planning.replan`（执行监控、重规划与计划修复）

- 建议 id：`agt.found.planning.replan`
- 建议标题：执行监控、重规划与计划修复
- 建议 summary：计划在真实环境中会因工具失败、观测变化与目标更新而失效；Agent 需在执行中监控进展、判断修复/重规划/放弃，并以验证器或环境反馈约束新计划，避免无限重试与计划漂移。
- 建议 keypoints：
  1. 执行监控把预期结果与实际观测比对，偏差超过阈值或出现工具错误时触发修复/重规划；
  2. 计划修复复用原计划结构并只改失败子目标，重规划从当前状态重新搜索，放弃则需显式停止条件与预算；
  3. LLM-Modulo 用外部 critic/verifier 迭代检验候选计划，Plan-and-Act 通过独立 planner/executor 与合成轨迹训练降低长程规划误差；
  4. 重规划不是免费：频繁重规划会增加成本与上下文污染，需权衡承诺阈值、计划稳定性与失败恢复率；
  5. 需记录假设、证据与失败原因，防止错误观测被写入上下文后反复放大。
- 建议 sources：`plan-and-act-2025`、`llm-modulo-2024`、`replan-benchmark-2026`、`plan-commitment-2026`、`planning-survey-2024`。
- 归属边界：本单元讲任务级计划监控与修复；运行时的检查点/重试/幂等/故障恢复归 `agt.harness.recovery` 与 `agt.harness.loop`；单步自我批评归 `agt.found.reflection`；不重复 `planning.plan-execute` 的 Plan-and-Execute/ReWOO 机制。

### 新增单元 2：`agt.found.decision.calibration`（置信度校准、弃答与选择性行动）

- 建议 id：`agt.found.decision.calibration`
- 建议标题：置信度校准、弃答与选择性行动
- 建议 summary：Agent 不仅要在给定信念下选动作，还要判断“是否该回答/行动/求助”；置信度校准、语义熵等不确定性信号与弃答/选择性预测机制共同决定何时行动、何时升级给人。
- 建议 keypoints：
  1. 校准要求预测置信度与经验正确率一致；LLM 自报置信度常过度自信，需温度缩放、集成、语义熵/一致性等外部信号；
  2. 语义熵探针在隐藏状态上预测语义不确定性，提供比多次采样更便宜的幻觉检测信号；
  3. 弃答（abstention）是独立能力：AbstentionBench 显示推理模型在不可回答问题与未知条件下仍倾向强行作答；
  4. 选择性行动以覆盖-风险权衡评价：在目标置信阈值下最大化已行动样本的准确率，同时控制弃答率；
  5. 高风险/不可逆动作应结合外部验证、审批或人类接管，不能仅依赖模型自评置信度。
- 建议 sources：`semantic-entropy-probes-2024`、`abstentionbench-2025`、`uncertainty-uq-2026`、`agents-matter-2024`、`toolpriv-2026`。
- 归属边界：不确定性类型（偶然/认知）与 POMDP 归 `decision.mdp-pomdp`/`decision.uncertainty`；风险偏好与效用归 `decision.utility-bayes`；审批/权限归 `agt.harness.permissions`；本单元只讲校准、弃答与选择性行动。共形预测与无分布覆盖保证是自然延伸，但本次未核验到可靠 2024+ 来源，标注**待核验**，正文暂不展开。

### 新增单元 3：`agt.found.search.learned-search`（学习型价值模型与自演化搜索）

- 建议 id：`agt.found.search.learned-search`
- 建议标题：学习型价值模型与自演化搜索
- 建议 summary：搜索不只用于推理时的候选选择，也可作为策略学习的数据发生器；rStar、rStar-Math 与 Agent Q 用 MCTS/自对弈/过程奖励产生轨迹，再以偏好优化或过程偏好模型训练更小的策略与价值模型。
- 建议 keypoints：
  1. rStar 用互推理（mutual reasoning）与 MCTS 自对弈生成可验证推理轨迹，小模型可借搜索数据提升推理；
  2. rStar-Math 以代码增强 MCTS 与过程偏好模型（PPM）做自演化数学推理，搜索承担“深思考”与数据生成双重角色；
  3. Agent Q 在 Web 环境中结合 MCTS、自评与步级 DPO，把搜索轨迹转为策略更新，缓解复合误差；
  4. 学习型价值模型比纯 LLM 自评更稳定，但仍受分布偏移、奖励黑客与搜索成本约束；
  5. 与提示式 ToT/LATS 的区别：前者更新参数/价值模型，后者只在推理时扩展候选。
- 建议 sources：`rstar-2024`、`rstar-math-2025`、`agent-q-2024`、`tot-2023`、`lats-2023`。
- 归属边界：MCTS 基础与 ToT/LATS 机制归 `search.mcts`/`search.tot`/`search.lats`；RL 训练循环、环境、奖励服务与训练基础设施归 `core.rl.agentic`；本单元讲“搜索如何产生学习信号与学习型价值模型”，不展开策略梯度/PPO/DPO 推导。

### 关于新主题

本次不建议新建主题。`agt.found` 的候选缺口（可靠性、记忆、反思、规划、搜索）均已有承载主题，且 `core.rl.agentic` 已拥有 Agentic RL 训练；强行新建“Agent 学习与时序决策”等主题会与 `core.rl`、`agt.found.limits`、`agt.multi.evolve` 重叠。若未来出现独立且成体系的方向（如“Agent 不确定性量化与安全决策”），再评估以 4 单元新主题承接。

### 既有单元增补要点

- `agt.found.concepts.rational-agent`：补“理性是受限最优；LLM Agent 的性能度量需同时计入成本、延迟与可靠性，不能只看任务分数”；来源补 `agents-matter-2024`。
- `agt.found.concepts.taxonomy`：补“LLM 时代出现 prompt chain/工作流/自治循环/事件驱动的连续谱，传统反应-审议分层仍适用”；来源补 `agentic-rl-survey-2025`。
- `agt.found.concepts.bdi`：补“BDI 的承诺与重新考虑对应 LLM Agent 的修复/重规划/放弃阈值，计划承诺不是一次性决定”；来源补 `plan-commitment-2026`；BDI 原始文献（Rao & Georgeff, 1995）**待核验**。
- `agt.found.concepts.learning-agent`：补“Agentic RL 把多轮工具/环境反馈纳入 MDP/POMDP 轨迹训练，奖励可来自可验证结果或裁判”；来源补 `agentic-rl-survey-2025`、`deepseek-r1-2025`。
- `agt.found.concepts.history`：补“2024–2025 的复盘：LLM Agent 从提示范式走向 agentic RL、记忆评测与可靠性工程”；来源补 `planning-survey-2024`、`agentic-reasoning-2025`。
- `agt.found.llm.four-modules`：明确“四模块是 Wang et al. 2023 综述的组织法，不是唯一架构定义；CoALA 补充程序性记忆，agentic RL 补充训练闭环”；来源补 `planning-survey-2024`、`agentic-rl-survey-2025`。
- `agt.found.llm.perceive-think-act`：补“循环的终止、预算、验证器与状态机由 harness 承担；agentic reasoning/RL 把循环变成可训练轨迹”；来源补 `agentic-reasoning-2025`、`agentic-rl-survey-2025`。
- `agt.found.llm.react-paradigm`：补“ReAct 轨迹已成为 Search-R1/ReTool 等 agentic RL 的可训练轨迹格式，但错误沿轨迹传播的问题仍在”；来源补 `re-tool-2025`、`search-r1-2025`、`agentic-reasoning-2025`。
- `agt.found.llm.cognitive-arch`：补“CoALA 明确包含程序性记忆，对应技能库/工作流记忆；记忆与行动空间的划分可作为比较 LLM Agent 的坐标系”；来源补 `memory-survey-2024`、`memos-2025`。
- `agt.found.reasoning.cot`：补“RL 内化长 CoT 后显式 CoT 提示的边际收益变化；CoT 长度不等于推理深度”；来源补 `reasoning-faithful-2025`、`longcot-survey-2025`、`deepseek-r1-2025`。
- `agt.found.reasoning.self-ask`：补“子问题分解在 agentic RAG/搜索中变成检索子查询，分解质量与检索噪声共同决定多跳效果”；来源补 `agentic-rag-survey-2025`、`agentic-reasoning-2025`。
- `agt.found.reasoning.act-interleave`：补“区分工具学习（Toolformer）与推理-行动交错（ReAct）；交错轨迹可被 RL 训练”；来源补 `re-tool-2025`、`search-r1-2025`、`agentic-reasoning-2025`；说明 `toolformer-2023` 的边界。
- `agt.found.reasoning.reflexion-head`：补“无外部可验证信号时语言化反思可能无效或有害；Reflexion 与 reflection.reflexion 的边界：本单元只讲推理-行动轨迹中的语言化反馈机制”；来源补 `self-correction-survey-2024`、`criticgpt-2024`。
- `agt.found.reasoning.limits-reasoner`：补“Faith and Fate/Turpin 之后的新证据：推理模型 CoT 不忠实（Anthropic 2025）、GSM-Symbolic 的模板/无关子句敏感性、Illusion of Thinking 及其评论争议”；来源补 `reasoning-faithful-2025`、`gsm-symbolic-2024`、`illusion-thinking-2025`、`illusion-comment-2025`。
- `agt.found.planning.classical`：补“经典规划的封闭世界/确定效果假设与 LLM 规划的真实环境差距；PDDL/HTN 需补原始文献”；来源补 `planning-survey-2024`、`planbench-2022`；原始文献**待核验**。
- `agt.found.planning.llm-decompose`：补“2024 综述把 LLM 规划拆为任务分解、计划选择、外部模块、反思与记忆五类”；来源补 `planning-survey-2024`、`plan-and-act-2025`。
- `agt.found.planning.plan-execute`：补“Plan-and-Act 解耦 planner/executor 并用合成轨迹训练 planner；环境变化需要重规划信号”；来源补 `plan-and-act-2025`、`replan-benchmark-2026`。
- `agt.found.planning.llm-p-formal`：补“LLM-Modulo 用外部 critic/verifier 迭代检验候选计划，比 LLM+P 的开环翻译更稳健；外部验证器质量是瓶颈”；来源补 `llm-modulo-2024`、`planning-survey-2024`。
- `agt.found.search.mcts`：补“MCTS 不仅用于游戏，也被用作 LLM 推理的搜索与训练数据发生器（rStar 互推理、rStar-Math 代码增强 MCTS+PPM）”；来源补 `rstar-2024`、`rstar-math-2025`；UCT 原始文献**待核验**。
- `agt.found.search.tot`：补“树结构可扩展为图（Graph of Thoughts，2023 预印本）以及自对弈/互推理式搜索；自评不可靠时需外部反馈或学习型价值模型”；来源补 `rstar-2024`。
- `agt.found.search.lats`：补“MCTS+LLM 自评可进一步结合 DPO/过程奖励训练策略（Agent Q、rStar 系列）；搜索成本需与任务难度匹配”；来源补 `agent-q-2024`、`rstar-2024`。
- `agt.found.search.llm-as-value`：补“LLM 自评作为价值函数存在偏差，需校准或外部验证；价值模型可由过程偏好模型/搜索自对弈训练”；来源补 `semantic-entropy-probes-2024`、`rstar-math-2025`、`agents-matter-2024`。
- `agt.found.memory.vector-store`：补“向量记忆之外出现图/时序记忆与混合检索；LongMemEval/LoCoMo 显示记忆检索准确不等于长期对话回答准确”；来源补 `mem0-2025`、`longmemeval-2024`、`locomo-2024`、`zep-2025`。
- `agt.found.memory.forgetting`：补“冲突消解是记忆评测的独立能力维度；时序知识图谱用双时间/有效期处理事实过期与更新”；来源补 `mem0-2025`、`memoryagentbench-2025`、`zep-2025`。
- `agt.found.memory.reflect-write`：补“写入需抽取、去重、时间戳与来源追踪；MemOS 把记忆当作可调度系统资源，Zep 用时序知识图谱组织事件与事实”；来源补 `zep-2025`、`memos-2025`、`mem0-2025`。
- `agt.found.memory.experience`：补“MemoryAgentBench 将测试时学习、长程理解与冲突消解列为独立能力，经验复用需在这些维度上评测”；来源补 `memoryagentbench-2025`、`memos-2025`。
- `agt.found.decision.mdp-pomdp`：补“LLM Agent 把工具返回/页面状态视为观测，信念由上下文与记忆近似；Agentic RL 把该过程形式化为带工具动作的 POMDP/MDP”；来源补 `agentic-rl-survey-2025`。
- `agt.found.decision.utility-bayes`：补“LLM Agent 的效用应包含成本、延迟、风险与可逆性；是否回答/行动/弃答可视为选择性决策”；来源补 `abstentionbench-2025`、`agents-matter-2024`。
- `agt.found.decision.uncertainty`：补“LLM 不确定性可从 token 概率、语义熵、采样一致性估计；校准差会导致过度自信与拒答失败”；来源补 `semantic-entropy-probes-2024`、`abstentionbench-2025`、`uncertainty-uq-2026`。
- `agt.found.decision.risk-llm`：删除“自报置信度过度自信”对 goal-misgen/toolemu 的错配引用，改为“自报置信度需外部校准，弃答/升级给人是风险控制手段”；来源补 `abstentionbench-2025`、`semantic-entropy-probes-2024`、`toolpriv-2026`。
- `agt.found.reflection.self-refine`：补“自我修正的适用边界：有可验证外部反馈时才稳定；无外部 oracle 时可能表面修改或改错”；来源补 `self-correction-survey-2024`、`criticgpt-2024`。
- `agt.found.reflection.reflexion`：补“Reflexion 依赖 evaluator 真实性；与 reasoning.reflexion-head 分工：本单元讲跨尝试记忆与策略更新，不重复 Thought-Action-Observation 模板”；来源补 `self-correction-survey-2024`、`semantic-entropy-probes-2024`（仅作不确定性对照）。
- `agt.found.reflection.meta-cognition`：补“元认知的可靠信号包括弃答/求助判断；AbstentionBench 显示推理模型在不可回答问题上的元认知仍弱”；来源补 `abstentionbench-2025`。
- `agt.found.reflection.experience`：补“与 memory.experience 去重：本单元强调跨任务反思的迁移与偏差放大，不重复 ExpeL/AWM/Voyager 机制细节”；来源补 `memos-2025`、`memoryagentbench-2025`。
- `agt.found.reflection.limits`：补“2024 批判综述给出自我修正有效的条件清单：可靠反馈、可验证任务、独立批评者；否则收益有限”；来源补 `self-correction-survey-2024`、`illusion-comment-2025`。
- `agt.found.world.model-rollout`：补“Dreamer 4 在可扩展世界模型内训练 Agent；长 rollout 误差累积需短视野、不确定性惩罚与真实环境校准”；来源补 `dreamer4-2025`、`cosmos-2025`。
- `agt.found.world.latent-generative`：补“从潜空间 RSSM 到生成式视频世界模型（Genie/Cosmos）；长程一致性、动作可控性与物理合理性仍是主要障碍”；来源补 `cosmos-2025`、`dreamer4-2025`。
- `agt.found.world.env-interface`：补“OSWorld 与 τ-bench 把交互环境扩展到真实桌面与用户对话；可复现、防作弊与成本控制是评测设计关键”；来源补 `osworld-2024`、`taubench-2024`。
- `agt.found.world.model-based-llm`：补“LLM Agent 的隐式环境模型可通过显式预测-观测比对校准；与 Cosmos/Dreamer 的预测式世界模型互补”；来源补 `cosmos-2025`、`dreamer4-2025`。
- `agt.found.limits.error-compound`：补“工具失败下的动态重规划与异常恢复基准；错误恢复率本身需要评测”；来源补 `replan-benchmark-2026`、`plan-and-act-2025`。
- `agt.found.limits.loops-drift`：补“计划承诺阈值与放弃条件；重规划失败会表现为重复重试/漂移”；来源补 `plan-commitment-2026`、`replan-benchmark-2026`。
- `agt.found.limits.loops-drift`/`limits.tool-misuse`：保持现有 `livelock-2026`、`toolpriv-2026`；补“与 `agt.harness.recovery` 的边界：本主题讲失败模式与度量，harness 讲恢复机制”。
- `agt.found.limits.context-rot`：补“长历史记忆与上下文退化相关：MemoryAgentBench 测试时学习与长程理解表现弱；Context Rot 为 Chroma 技术报告（非同行评议）”；来源补 `memoryagentbench-2025`、`memory-survey-2024`。
- `agt.found.limits.theory-eval`：把 Illusion of Thinking 拆为“有争议的预印本结论”，来源并列 `illusion-thinking-2025`、`illusion-comment-2025`；补“METR 时域指标依赖 harness、成本与任务分布，不能单点外推”。

---

## 2024–2026 前沿与争议

1. **LLM 规划：从“一次生成计划”到“神经符号验证 + 重规划”**（预印本/会议：`planning-survey-2024`、`llm-modulo-2024`、`plan-and-act-2025`、`replan-benchmark-2026`、`plan-commitment-2026`）。2024 综述把 LLM 规划分为分解、计划选择、外部模块、反思与记忆；LLM-Modulo 强调外部 critic/verifier 迭代；Plan-and-Act 用合成轨迹训练独立 planner；2026 出现工具失败下的重规划基准与“修复/重规划/放弃”阈值理论。争议：端到端训练 planner 还是“LLM+符号验证器”；重规划频率与成本/稳定性如何权衡。相关性：直接支撑 `planning` 的 4 个既有单元与新增 `planning.replan`。
2. **搜索作为学习信号：MCTS 自对弈与过程奖励**（预印本：`rstar-2024`、`rstar-math-2025`、`agent-q-2024`；会议：`tot-2023`、`lats-2023`）。rStar 用互推理 MCTS 生成可验证轨迹；rStar-Math 用代码增强 MCTS 与过程偏好模型做自演化数学推理；Agent Q 把 MCTS 与步级 DPO 用于 Web Agent。争议：搜索增益是否值得我们付出数倍推理成本；学习型价值模型是否真正优于 LLM 自评；训练数据污染与 benchmark 过拟合。相关性：支撑 `search` 补 2024+ 来源与新增 `search.learned-search`。
3. **记忆评测与架构分化：向量记忆 → 图/时序记忆 + 系统化记忆**（同行评议：`longmemeval-2024` ICLR 2025、`locomo-2024` ACL 2024、`mem0-2025` ECAI 2025、`a-mem-2025` NeurIPS 2025；预印本：`zep-2025`、`memoryagentbench-2025`、`memos-2025`）。LongMemEval 与 LoCoMo 把评测重心转向长期对话；MemoryAgentBench 单列准确检索、测试时学习、长程理解、冲突消解；Mem0/Zep/MemOS 分别代表生产级抽取记忆、时序知识图谱与记忆操作系统。争议：不同基准的任务/成本/裁判不可直接横比；图记忆是否优于向量检索；写入与冲突消解仍缺标准。相关性：支撑 `memory` 全部需补 2024+ 的单元。
4. **自我修正的边界：有外部反馈才可靠**（同行评议：`self-correction-survey-2024` TACL 2024、`self-correct-limits-2023` ICLR 2024；预印本：`criticgpt-2024`）。批判综述区分“内在自我修正”与“外部反馈修正”，指出多数正面结果依赖可验证信号/任务；CriticGPT 展示独立 critic 能发现代码缺陷但成本高。争议：反思/自我修正是否只是额外采样；同源 critic 共享盲区。相关性：支撑 `reflection` 去重与 `reasoning.limits-reasoner`。
5. **不确定性、校准与弃答成为 Agent 的独立能力**（预印本：`semantic-entropy-probes-2024`、`abstentionbench-2025`；综述/预印本：`uncertainty-uq-2026`）。语义熵探针用隐藏状态做便宜幻觉检测；AbstentionBench 显示推理模型在不可回答问题与未知条件下仍倾向作答；UQ 综述覆盖偶然/认知不确定性与评估。争议：不确定性估计能否跨任务校准；弃答会牺牲覆盖率；共形预测依赖可交换性假设（本次未核验 2024+ 来源，**待核验**）。相关性：支撑新增 `decision.calibration` 与 `decision` 单元更新。
6. **世界模型从潜空间走向可扩展生成式环境**（预印本：`dreamer4-2025`、`cosmos-2025`、`vjepa2-2025`；会议：`genie-2024` ICML 2024）。Dreamer 4 在可扩展世界模型内部训练 Agent；Cosmos 提供物理 AI 世界基础模型平台；V-JEPA 2 用视频自监督做预测与规划；Genie 系列从无标注视频学习可交互环境。争议：长程 rollout 的复合误差、物理一致性与动作可控性；生成式世界模型能否替代真实环境用于训练。相关性：支撑 `world` 的 2024+ 来源与“世界模型评估”缺口（Genie 2/3 官方博客**待核验**）。
7. **长程可靠性与评测争议：时域、上下文退化与“Illusion of Thinking”**（预印本：`metr-horizon-2025`、`illusion-thinking-2025`、`illusion-comment-2025`；技术报告：`chroma-context-rot`；预印本：`why-multi-fail`、`livelock-2026`、`toolpriv-2026`）。METR 报告任务时域随年份增长但长任务成功率骤降；Context Rot 报告随输入增长性能非单调下降；Illusion of Thinking 用复杂度视角质疑推理模型，但 Lawsen 的评论指出其实验设计与复杂度口径问题。争议：基准饱和/污染、时域指标对 harness 与成本的敏感性、技术报告非同行评议。相关性：支撑 `limits` 全部单元与 `theory-eval` 修正。
8. **Agentic RL 与认知/决策基础的分工**（综述/预印本：`agentic-rl-survey-2025`；代表工作：`search-r1-2025`、`re-tool-2025`）。`core.rl.agentic` 已拥有多轮轨迹采样、环境/奖励服务、训练基础设施；`agt.found` 应讲“为什么这样规划/搜索/记忆/决策”，不重复 PPO/GRPO/rollout 实现。争议：Agentic RL 是否应被视为推理训练的延伸（边界在 `core.rl.agentic` 而非 `agt.found`）；reward hacking 与工具环境可复现性。相关性：明确 `agt.found` 的边界，避免与 `core.rl.agentic` 重复。

---

## 来源核验

所有条目均经 arXiv 摘要页核对标题、作者、提交日期与 comments/journal reference（调研日 2026-12-25；`scripts/arxiv.py` 因 429 未能作为最终通道）。除 TABLE 中标注的 TACL 2024 / ACL 2025 外，均为 `arXiv preprint`，不声称会议录用。`agents-matter-2024`、`uncertainty-uq-2026`、`mem0-2025`、`longmemeval-2024`、`locomo-2024`、`a-mem-2025`、`memory-survey-2024`、`agentic-rl-survey-2025`、`reasoning-faithful-2025`、`longcot-survey-2025`、`deepseek-r1-2025`、`gsm-symbolic-2024`、`illusion-thinking-2025`、`criticgpt-2024`、`self-correct-limits-2023`、`osworld-2024`、`taubench-2024`、`toolpriv-2026`、`livelock-2026`、`metr-horizon-2025`、`chroma-context-rot`、`why-multi-fail`、`lost-middle-2023` 已在 `sources.json`，直接复用。

| 新来源 id | arXiv / URL | 已核对标题（年份/venue） | 证据类型 | 支撑主题/单元 |
|---|---|---|---|---|
| `plan-and-act-2025` | 2503.09572 | Plan-and-Act: Improving Planning of Agents for Long-Horizon Tasks（2025，arXiv preprint） | 预印本 | `planning.replan`、`planning.plan-execute`、`limits.error-compound` |
| `llm-modulo-2024` | 2402.01817 | LLMs Can't Plan, But Can Help Planning in LLM-Modulo Frameworks（2024，arXiv preprint） | 预印本 | `planning.replan`、`planning.llm-p-formal`、`planning.llm-decompose` |
| `planning-survey-2024` | 2402.02716 | Understanding the planning of LLM agents: A survey（2024，arXiv preprint） | 预印本综述 | `planning.*`、`concepts.history`、`llm.four-modules` |
| `replan-benchmark-2026` | 2606.05806 | When Tools Fail: Benchmarking Dynamic Replanning and Anomaly Recovery in LLM Agents（2026，arXiv preprint） | 预印本 | `planning.replan`、`limits.error-compound`、`limits.loops-drift` |
| `plan-commitment-2026` | 2611.19663 | When AI Agents Should Repair, Replan, or Abandon: A Threshold Theory of Plan Commitment（2026，arXiv preprint） | 预印本 | `planning.replan`、`concepts.bdi`、`limits.loops-drift` |
| `zep-2025` | 2501.13956 | Zep: A Temporal Knowledge Graph Architecture for Agent Memory（2025，arXiv preprint） | 预印本 | `memory.vector-store`、`memory.reflect-write`、`memory.forgetting` |
| `memoryagentbench-2025` | 2507.05257 | Evaluating Memory in LLM Agents via Incremental Multi-Turn Interactions（2025，arXiv preprint） | 预印本 | `memory.forgetting`、`memory.experience`、`limits.context-rot` |
| `memos-2025` | 2507.03724 | MemOS: A Memory OS for AI System（2025，arXiv preprint） | 预印本 | `memory.reflect-write`、`llm.cognitive-arch`、`memory.experience` |
| `rstar-2024` | 2408.06195 | Mutual Reasoning Makes Smaller LLMs Stronger Problem-Solvers（2024，arXiv preprint） | 预印本 | `search.learned-search`、`search.mcts`、`search.tot` |
| `rstar-math-2025` | 2501.04519 | rStar-Math: Small LLMs Can Master Math Reasoning with Self-Evolved Deep Thinking（2025，arXiv preprint） | 预印本 | `search.learned-search`、`search.mcts`、`search.llm-as-value` |
| `agent-q-2024` | 2408.07199 | Agent Q: Advanced Reasoning and Learning for Autonomous AI Agents（2024，arXiv preprint） | 预印本 | `search.learned-search`、`search.lats` |
| `self-correction-survey-2024` | 2406.01297 | When Can LLMs Actually Correct Their Own Mistakes? A Critical Survey of Self-Correction of LLMs（2024，TACL 2024） | 同行评议综述 | `reflection.limits`、`reflection.self-refine`、`reasoning.reflexion-head` |
| `semantic-entropy-probes-2024` | 2406.15927 | Semantic Entropy Probes: Robust and Cheap Hallucination Detection in LLMs（2024，arXiv preprint） | 预印本 | `decision.calibration`、`decision.uncertainty`、`search.llm-as-value` |
| `abstentionbench-2025` | 2506.09038 | AbstentionBench: Reasoning LLMs Fail on Unanswerable Questions（2025，arXiv preprint） | 预印本 | `decision.calibration`、`decision.risk-llm`、`reflection.meta-cognition` |
| `dreamer4-2025` | 2509.24527 | Training Agents Inside of Scalable World Models（2025，arXiv preprint） | 预印本 | `world.model-rollout`、`world.latent-generative` |
| `cosmos-2025` | 2501.03575 | Cosmos World Foundation Model Platform for Physical AI（2025，arXiv preprint/技术报告） | 预印本/技术报告 | `world.model-rollout`、`world.latent-generative`、`world.model-based-llm` |
| `illusion-comment-2025` | 2506.09250 | Comment on The Illusion of Thinking: Understanding the Strengths and Limitations of Reasoning Models via the Lens of Problem Complexity（2025，arXiv preprint） | 预印本评论 | `limits.theory-eval`、`reasoning.limits-reasoner` |
| `agentic-reasoning-2025` | 2502.04644 | Agentic Reasoning: A Streamlined Framework for Enhancing LLM Reasoning with Agentic Tools（2025，ACL 2025） | 同行评议（ACL 2025） | `llm.perceive-think-act`、`llm.react-paradigm`、`reasoning.act-interleave` |

核验备注：

- arXiv API（`scripts/arxiv.py`）在本次调研中多次返回 HTTP 429，未能完成 `ids` 批量核验；以上 18 条改由 `https://arxiv.org/abs/<id>` 摘要页逐条核对 citation_title/citation_author/citation_date/comments/journal_ref，均与拟引用标题、年份、作者一致。
- 被剔除的候选：`2408.05939`（UniPortrait）、`2406.03859`（水产养殖论文）、`2409.04109`（LLM 研究想法生成）；`2406.15927` 标题为 Semantic Entropy Probes，不能当作 Farquhar et al. Nature 2024 的 Semantic Entropy 论文引用（后者**待核验**，未写入 spec）。
- 未写入 spec 的待核验项：BDI 原始文献（Rao & Georgeff 1995）、PDDL 规范（McDermott et al. 1998）、HTN 经典文献（Erol et al. 1994）、MCTS/UCT 原始文献（Kocsis & Szepesvári 2006）、共形预测的 2024+ 综述、Genie 2/3 官方博客、2024+ 通用 Agent 架构综述。正文写作前需另行核验，不得凭记忆引用。

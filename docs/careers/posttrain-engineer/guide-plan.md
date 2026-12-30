# 大模型后训练工程师岗位指南 · 课程设计与执行计划

- 开始日期：2026-12-30
- 状态：**已完成（10 篇 / 22 章 / 80 页；自动与浏览器验收通过）**
- 依据：`docs/design/34-guide-system.md`、`docs/design/23-posttrain-career-guide.md`、`src/data/careers/posttrain-*.json` 与 `src/data/knowledge/`。
- 参考体验：单页一个概念、连续阅读、少即是多；并用逆向教学设计从专家能力反推课程。

## 1. 逆向教学设计

终局能力：把基座模型训练成**可评估、可发布、行为可控**的助手与 Agent。由此反推六层能力：
1. 定义问题：把产品/安全/研究目标写成行为规范与后训练契约；
2. 造信号：构造 SFT、偏好、推理、轨迹与安全数据，训练奖励模型、验证器与裁判；
3. 做优化：实施 SFT/PEFT、DPO、RLHF/PPO、GRPO/GSPO、RLVR 与 Agentic RL；
4. 建系统：数据管线、rollout、异步 RL、评估门禁与发布；
5. 诊断风险：奖励过优化、能力回退、多样性坍缩、越狱、失配与持续学习；
6. 做判断：在有限证据与预算下取舍，并把结论写成可复用的模型卡、报告与配方。

## 2. 全书结构

| 篇 | 章 | 页数 | 能力阶段 |
| --- | --- | ---: | --- |
| 入门 · 岗位认知 | 认识这个岗位；演进、原理与阅读地图 | 5 | 定位与边界 |
| 基础 · 必要的后训练语言 | 概率、优化与实验；模型、系统与数据 | 8 | 先修 |
| 核心理论 · 行为、偏好与验证 | 契约与诊断；监督与偏好信号；强化学习与验证 | 8 | S0–S1 |
| 关键技术 · 后训练配方子系统 | 监督微调与适配；偏好数据与奖励建模；RLHF、GRPO 与 RLVR；Agentic RL 与在线反馈；安全对齐与行为 | 19 | S1–S5 |
| 工程实现 · 从零搭建后训练栈 | 从零实现核心部件；组装与验收 | 7 | S2–S4 |
| 生产实践 · 评估、发布与运行 | 评估与统计；运行、发布与成本 | 7 | S5–S6 |
| 高级进阶 · 规模化与持续学习 | 规模化与持续学习；边界扩展 | 7 | S6 |
| 专家专题 · 深水区 | 深水区专题 | 6 | S6–S7 |
| 研究前沿 · 正在变化的问题 | 前沿专题 | 6 | RF1–RF10 |
| 面试与综合挑战 | 面试；综合挑战与成长 | 7 | 全能力 |

## 3. 逐页规格

每页的 `atoms` 同时承担“原子知识关联”和“能力/面试题/前沿覆盖”的三重映射；完整机器可读规格见 `guide-spec.json`。

### 入门 · 岗位认知

**认识这个岗位**

- `what-is-posttraining-engineer` · 什么是大模型后训练工程师 — 后训练工程师把基座模型塑造成可用助手：把模糊的能力与行为目标翻译成数据、奖励、环境和实验，并用证据交付模型。
- `a-day-in-posttraining` · 后训练工程师的一天 — 沿着 Mira-7B 从第 2 轮到第 3 轮的发布前一周，看后训练工程师如何在数据、训练、评估与安全之间做决策。

**演进、原理与阅读地图**

- `posttraining-history` · 从指令微调到可验证 Agent：后训练技术演进 — 后训练经历了指令微调、RLHF、偏好优化、可验证奖励与 Agentic RL 五条相互交织的路线，每一步都在修补上一步的瓶颈。
- `posttraining-principles` · 第一性原理：后训练是一个受限的分布塑形问题 — 模型只能从它实际看到的样本与奖励中学习；后训练的本质，是在算力、数据与风险约束下改变策略分布，并证明改变发生在正确的方向上。
- `how-to-read-this-book` · 阅读地图、贯穿案例与学习路线 — 全书用 Meridian Lab 的 Atlas 基座到 Mira 助手贯穿，十篇按“认知—基础—理论—技术—实现—生产—进阶—专家—前沿—面试”递进；按顺序读即可建立完整能力。

### 基础 · 必要的后训练语言

**概率、优化与实验**

- `probability-and-uncertainty` · 概率、抽样与不确定性 — 语言模型的输出是分布而不是答案；理解条件概率、交叉熵、抽样方差与置信区间，才能读懂损失、偏好和评估。
- `optimization-and-policy-gradient-basics` · 梯度、策略梯度与信任域 — 后训练优化的不是一条固定样本上的损失：策略改变会改变自己采到的数据，这就是策略梯度比监督学习难的原因。
- `experiment-design-and-inference` · 后训练实验设计、对照与因果归因 — 后训练的大多数“收益”来自混杂变量；只有预先定义假设、单变量对照和配对评估，才能把一次涨点变成可复用的知识。
- `evaluation-metrics-and-statistics` · 指标、估计量与统计功效 — 准确率、胜率、pass@k、ELO 和 reward 是不同尺度上的估计量；先定义总体与目标，再选择指标和样本量。

**模型、系统与数据**

- `transformer-and-tokenizer-basics` · 与后训练相关的 Transformer 与分词基础 — 后训练只更新模型的一部分行为，但梯度仍流经完整的 Transformer；掩码位置、模板边界和词表一致性决定了信号是否落在正确 token 上。
- `memory-and-distributed-training-basics` · 显存、并行与后训练的资源账本 — 7B 模型做一次全参 SFT 需要多少显存？后训练的每个算法选择都对应一份显存、通信和吞吐账本。
- `rollout-and-inference-basics` · Rollout、采样与推理引擎 — 强化学习需要模型自己生成轨迹；rollout 的采样参数、批处理、KV 缓存与延迟直接决定训练分布和成本。
- `posttraining-data-and-annotation-basics` · 后训练数据、标注与质量契约 — 后训练数据不是“越多越好”的语料，而是带来源、角色、模板和评价标签的行为样本；数据契约决定了可复现性。

### 核心理论 · 行为、偏好与验证

**契约与诊断**

- `behavior-specification-and-contract` · 行为规范、优先级与后训练契约 — “更聪明、更安全、更懂用户”不是目标；可执行的后训练契约必须写明可观察行为、冲突优先级、评测与停止条件。
- `base-model-diagnosis-and-recipe-planning` · 基座诊断与阶段配方规划 — 在开跑之前先回答：差距是知识、格式、推理、工具还是偏好问题？不同诊断对应完全不同的阶段配方。

**监督与偏好信号**

- `sft-objective-and-masking-theory` · SFT 的条件损失、掩码与模板契约 — SFT 只在助手生成的位置计算交叉熵；掩码错一位、模板多一个空格，都会把正确知识训成错误条件分布。
- `preference-and-bradley-terry-theory` · 偏好、Bradley–Terry 与奖励模型目标 — 偏好数据只给出“哪一个更好”；Bradley–Terry 把这种离散比较变成可学习的标量奖励差，但前提是偏好稳定且可比。
- `dpo-and-kl-regularized-rlhf-theory` · 从 KL 正则 RLHF 到 DPO：同一个最优解 — RLHF 在奖励与参考策略之间做 KL 正则优化；DPO 利用该最优解的闭式表达，把奖励学习消去，直接在偏好上优化策略。

**强化学习与验证**

- `policy-optimization-and-group-advantages` · 策略优化、优势估计与组相对方法 — PPO 用 Critic 估计优势，GRPO 用同一问题的多条回答构造组内基线；去掉 Critic 省了显存，也改变了偏差与方差结构。
- `rlvr-verifier-and-generalization-theory` · RLVR、验证器与可验证奖励的边界 — RLVR 用规则或程序验证答案，把奖励从“像人”变成“可检验”；它提升准确率，却可能只强化已有能力、压缩多样性或奖励验证器漏洞。
- `reward-hacking-and-alignment-tax` · 奖励过优化、对齐税与训练期失真 — 任何代理奖励都会被优化到其盲区；奖励上涨而人评下降，不是训练失败的例外，而是没有监控代理失配的必然结果。

### 关键技术 · 后训练配方子系统

**监督微调与适配**

- `instruction-data-construction-and-synthetic` · 指令数据构造、合成与筛选 — 高质量指令数据的关键不是数量，而是覆盖、多样性与可验证性；合成数据必须经过过滤、去重和真实任务校准。
- `sft-template-mixture-curriculum` · SFT 模板、数据混合与课程 — 把不同来源的数据塞进同一个 batch 会改变梯度方向；模板统一、配比可控、课程有序，才能让有限算力落在最需要的样本上。
- `peft-lora-qlora-and-full-finetuning` · LoRA、QLoRA 与全参微调的选择 — LoRA 用低秩增量近似参数更新，QLoRA 进一步量化基座；它们省显存、易回滚，但不等于全参微调，也不自动避免遗忘。
- `distillation-and-model-merging` · 蒸馏、合成监督与模型合并 — 蒸馏把强模型的分布或采样能力迁移到小模型；模型合并把多个适配器的能力放进一套权重。两者都能省钱，也都可能放大教师偏差。

**偏好数据与奖励建模**

- `preference-collection-and-annotation` · 偏好采集、标注指南与去偏 — 偏好数据是奖励模型和 DPO 的燃料；采集协议决定了数据代表谁、比较什么，以及哪些偏差会被后续算法放大。
- `reward-model-training-and-calibration` · 奖励模型训练、校准与集成 — 奖励模型的输出不是绝对分数，而是偏好概率的 logit；训练后必须看排序质量、校准、分布外行为和对抗样本。
- `generative-reward-rubric-and-prm` · 生成式奖励、Rubric 与过程奖励 — 当偏好难以用一个标量表达，Rubric、生成式裁判和过程奖励模型提供更细的信号；代价是成本、偏见和可被语言解释绕过。
- `dpo-family-and-online-preference` · DPO 家族、离线与在线偏好优化 — DPO 把偏好优化变简单，但离线数据只能覆盖旧策略的回答；Online DPO 与 self-play 用新策略补数据，代价是训练循环更复杂。

**RLHF、GRPO 与 RLVR**

- `rlhf-ppo-and-kl-control` · RLHF、PPO 与 KL 控制 — 经典 RLHF 用奖励模型打分、PPO 更新策略，并用 KL 把它拴在参考模型附近；KL 系数是整场训练最重要的安全阀之一。
- `grpo-gspo-and-rlvr-recipes` · GRPO、GSPO 与 RLVR 训练配方 — 组相对方法省去 Critic，适合可验证奖励；从 GRPO 到 DAPO、Dr. GRPO、GSPO，改进集中在归一化、裁剪、采样和序列级重要性比。
- `reasoning-cold-start-and-rl-data` · 推理冷启动、长 CoT 与 RL 数据 — 从基座直接 RL 往往学不到推理格式；冷启动数据、拒绝采样与难度课程，决定 RL 是“激发”还是“空转”。
- `length-entropy-and-stability-control` · 长度、熵、裁剪与训练稳定性 — RLVR 训练中最常见的异常不是 loss 爆炸，而是长度持续上涨、熵坍缩、全对或全错批次；监控这些动力学比盯总 reward 更重要。

**Agentic RL 与在线反馈**

- `tool-use-and-agentic-sft` · 工具调用与 Agentic SFT — 工具能力首先是一个格式与决策问题：模型要会选工具、填参数、读结果、决定是否继续；监督轨迹必须保留这些因果结构。
- `rl-environments-and-verifiers` · RL 环境、任务与验证器设计 — Agentic RL 的环境就是模型的教科书与考官；任务分布、可重置状态、验证器和防作弊机制共同决定它学到什么。
- `multi-turn-credit-and-long-horizon-rl` · 多轮轨迹、信用分配与长时程 RL — 一条 40 步的 Agent 轨迹只在最后得到成败信号；把最终奖励分给每一步，是 Agentic RL 最核心也最脆弱的环节。
- `online-feedback-and-data-flywheel` · 线上反馈、A/B 实验与数据飞轮 — 线上升级信号不是天然训练数据：用户点击、重试和点赞都带选择偏差，必须经过归因、过滤和离线复现才能回流。

**安全对齐与行为**

- `safety-data-refusal-and-jailbreak-robustness` · 安全数据、拒答边界与越狱鲁棒 — 安全后训练不是“多教模型说不”：它要让模型区分可帮助的敏感请求与真实危害，并对抗改写、角色扮演和多轮诱导。
- `helpfulness-harmlessness-and-overrefusal` · 有用性—无害性权衡与过度拒答 — 过度拒答会让安全对齐失去产品价值；真正的权衡不是降低安全标准，而是提高危害判断的精确率与解释质量。
- `persona-sycophancy-and-behavioral-side-effects` · 人格、谄媚与行为副作用 — 后训练会改变模型的人格、语气与立场；谄媚、过度自信、迎合用户和角色漂移都是优化偏好的副作用，而非独立 bug。

### 工程实现 · 从零搭建后训练栈

**从零实现核心部件**

- `build-sft-and-masking-pipeline` · 从零实现 SFT 数据与掩码管线 — 用一个 300 行的 PyTorch 管线，把原始对话变成带模板、loss mask、长度统计与可复现版本的训练张量。
- `build-preference-and-reward-pipeline` · 从零实现偏好数据与奖励模型 — 把成对偏好变成 Bradley–Terry 训练样本，训练一个小奖励模型，并用 held-out 对、校准与对抗样例验收。
- `build-rlvr-rollout-loop` · 从零实现 RLVR rollout 与 GRPO 循环 — 不依赖大型 RL 框架，用一个小型数学任务实现采样、规则验证、组内优势、裁剪更新与训练监控。
- `build-reward-hacking-sandbox` · 从零实现奖励作弊沙箱 — 故意给一个会漏判的验证器，观察模型如何钻空子；再用隐藏测试、格式约束和多验证器把它堵上。

**组装与验收**

- `build-async-rl-and-weight-sync` · 从零实现异步 RL 与权重同步 — 当 rollout 与训练分离，策略版本会滞后、权重会撕裂；用版本号、样本过期阈值和原子切换保证训练仍然有效。
- `build-eval-and-gate-harness` · 从零实现评估与发布门禁 — 把评估从“跑分脚本”变成可审计系统：固定任务集、去污染、置信区间、分层回归、评分器和 Go/No-Go 决策。
- `build-posttraining-blueprint` · 组装 Mira 后训练栈：架构与验收 — 把 SFT、偏好、RLVR、Agent、安全与评估连成一条可运行的流水线，并定义每个阶段之间的接口、制品和验收门。

### 生产实践 · 评估、发布与运行

**评估与统计**

- `eval-matrix-and-benchmark-selection` · 评估矩阵与基准选择 — 公开 benchmark 只能回答一部分问题；后训练评估矩阵必须覆盖能力、行为、安全、工具、成本与回归，并为每项选择最接近真实分布的测量。
- `llm-judge-calibration-and-human-eval` · LLM-as-a-Judge 校准与人评 — 裁判模型是便宜的测量工具，不是标准答案；位置偏差、长度偏好、自我偏好和提示漂移必须被量化并持续校准。
- `regression-contamination-and-dynamic-eval` · 回归、污染与动态评估 — 后训练最容易制造“分数更好、模型更差”：基准泄漏、能力回退和分布偏移会同时出现，需要独立的回归集与动态任务。
- `statistical-significance-and-power` · 显著性、置信区间与配方外推 — 同一个模型跑两次评测也会有差异；在宣布“提升 0.3 分”之前，先问这个差值能否超过噪声、是否能外推到更大模型和真实流量。

**运行、发布与成本**

- `production-observability-and-incidents` · 生产可观测性与事故响应 — 上线后的模型是持续变化的系统：流量分布、裁判版本、工具环境和策略权重都会漂移；事故响应要先止损、再定位、后修复。
- `checkpoint-selection-and-release-gates` · 检查点选择与发布门禁 — 最后一步不是选最高分的检查点，而是在能力、行为、安全、稳定性与成本之间选最可发布的那个，并用门禁阻止明显风险。
- `cost-capacity-and-data-pipeline-ops` · 成本、容量与数据管线运营 — 后训练成本的大头常在 rollout 与评估，而不是参数更新；单位有效收益才是配方决策的最终货币。

### 高级进阶 · 规模化与持续学习

**规模化与持续学习**

- `agentic-rl-at-scale` · 大规模 Agentic RL：环境、任务与课程 — 把 Agentic RL 从小规模 demo 推到生产，难点从算法转向环境供给、任务难度、验证器覆盖和长轨迹吞吐。
- `online-rl-async-and-offpolicy` · 在线 RL、异步训练与策略滞后 — 当生成速度与训练速度不匹配，off-policy 滞后不可避免；控制滞后、修正梯度与过滤陈旧样本，决定了异步是否值得。
- `memory-personalization-and-proactivity` · 记忆、个性化与主动性后训练 — 个性化不是把用户历史塞进 prompt，而是学会何时记、记什么、何时主动；记忆写入、检索和遗忘都需要评估。
- `continual-posttraining-and-plasticity` · 持续后训练、可塑性与遗忘 — 模型每轮都更新，旧能力却可能悄悄消失；持续后训练要在稳定性、可塑性与版本兼容之间维持平衡。

**边界扩展**

- `midtraining-to-posttraining` · Mid-training 与后训练的边界 — Mid-training 介于预训练与后训练之间：它改变基座的知识与推理倾向，也决定后训练能多容易激发能力。
- `multimodal-and-domain-posttraining` · 多模态、语音与领域后训练迁移 — 视觉、语音和垂直领域的后训练共享方法但分布不同：跨模态对齐、指令数据和评测口径必须分别设计。
- `code-computer-use-and-search-specialization` · 代码、计算机使用与搜索专项后训练 — Coding Agent、Computer-Use 与 Deep Research 的难点各不相同：前者靠可执行验证，中者靠状态与界面，后者靠证据与引用。

### 专家专题 · 深水区

**深水区专题**

- `reward-overoptimization-forensics` · 奖励过优化取证：从涨分到失真 — 当奖励持续上涨而人评下滑，必须像事故调查一样定位：是奖励模型过拟合、验证器漏洞、分布外行为，还是评估器自身被利用？
- `reasoning-generalization-and-diversity` · 推理泛化、多样性与推理预算 — RLVR 之后的“更强推理”有多少是真泛化，有多少是采样集中、数据记忆或验证器边界？需要同时看能力、多样性和预算。
- `alignment-norms-and-scalable-oversight` · 对齐规范、价值冲突与可扩展监督 — 当模型能力超过标注者，直接写答案式监督会失效；规范对齐需要处理价值冲突，可扩展监督需要让弱监督者有效监督强模型。
- `ai-control-and-misalignment-monitoring` · AI Control 与失配监测 — 即使模型没有恶意，也可能因目标错位、奖励作弊或策略性行为带来风险；AI Control 把部署系统当作需要监控的对手来设计。
- `posttraining-reproducibility-and-recipe-transfer` · 可复现性、配方外推与实验管理 — 后训练的可复现不是固定随机种子，而是数据、模型、采样、评估和决策链的可追溯；配方外推必须标明边界。
- `safety-release-and-governance-deep` · 安全发布、治理与模型卡 — 发布不是一次技术检查，而是对一个持续变化系统的风险声明；模型卡、系统卡、红队、监控和事故责任要连成闭环。

### 研究前沿 · 正在变化的问题

**前沿专题**

- `frontier-map` · 后训练前沿地图：十个正在变化的问题 — 2026 年的后训练前沿集中在可验证奖励的泛化、Agentic RL 环境、评估科学、奖励监测、异步系统、行为工程、安全对齐与持续学习。
- `frontier-rlvr-and-reasoning` · 前沿一：RLVR 规模化后的泛化与多样性 — RLVR 已从数学扩展到更广的可验证任务，但“准确率涨了”背后可能是采样集中、长度效应和数据记忆，而非真正的推理泛化。
- `frontier-agentic-and-systems` · 前沿二：Agentic RL 与异步后训练系统 — Agentic RL 的瓶颈正从算法转向环境供给、长时程信用分配和 rollout—trainer 解耦；同时异步训练把策略滞后变成一等公民。
- `frontier-eval-and-reward` · 前沿三：评估科学、裁判可靠性与奖励监测 — 动态评估、裁判校准和训练期奖励监测正在成为后训练基础设施的一部分；静态分数的价值下降，证据质量的价值上升。
- `frontier-behavior-and-safety` · 前沿四：行为工程、安全后训练与可扩展监督 — 人格、谄媚、记忆与个性化正在进入训练目标；安全则从拒答分类走向推理式规范、安全 mid-training、AI Control 与可扩展监督。
- `frontier-continual-and-distillation` · 前沿五：持续后训练、蒸馏与多模态迁移 — 模型需要持续吸收新知识、新工具与新模态；可塑性—稳定性、合成数据循环和多模态迁移仍是未解问题。

### 面试与综合挑战

**面试**

- `interview-map` · 后训练面试地图与答题方法 — 后训练面试考的不是背公式，而是能否在约束下定位问题、写出目标、解释动力学并给出可验证的方案；答案要短、准、有边界。
- `interview-foundations` · 基础面试题：从 SFT 到 RLVR — 十二道基础题覆盖 SFT 掩码、Bradley–Terry、DPO、PPO/GRPO、RLVR 与评估矩阵；每题给出核心结论、推导要点与追问。
- `interview-derivations` · 推导面试题：六个必须会写的公式 — 现场推导 DPO、偏好置信区间、GRPO 优势、pass@k 权衡、长时程信用分配与评估功效；推导过程比结论更能区分水平。
- `interview-scenarios` · 场景面试题：六个故障现场 — 从 SFT 后能力回退、偏好优化变啰嗦、RLVR 不泛化、KL 爆炸、安全对齐变笨到 Agent 仿真与真实差距，训练“先定位再开方”的现场能力。
- `interview-system-design` · 系统设计题：五套生产后训练系统 — 从后训练平台、RL 环境平台、偏好与奖励系统、评估门禁到异步 RL 系统，按需求、组件、数据流、失败模式与权衡作答。

**综合挑战与成长**

- `capstone-challenges` · 六个综合挑战：把知识变成作品 — 六个挑战从单阶段 SFT 到 Agentic RL 与安全发布，每个都有输入、约束、交付物与验收标准，适合作为个人作品集。
- `career-growth` · 从初级到专家：能力、作品与判断力 — 初级能把实验跑对，高级能定义问题，专家能在信息不全时做取舍；成长的关键是积累可复用的证据、判断与影响。

## 4. 验收门禁

- 结构：80 页全部存在，10 篇 22 章，上一篇/下一篇连续；
- 质量：`node scripts/guide-report.mjs --role posttrain-engineer --strict` 零问题；
- 覆盖：49/49 能力、82/82 职业主题、36/36 面试题、10/10 前沿；
- 构建：`npm run check`、`npm run build`、`npm test`、`npm run test:browser`；
- 审校：从初学者、资深工程师、领域专家、技术编辑四个视角完成全书复核。

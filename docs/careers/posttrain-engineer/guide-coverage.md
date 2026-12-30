# 大模型后训练工程师指南 · 覆盖与质量报告

- 生成时间：2026-12-30
- 规模：10 篇 / 22 章 / 80 页；正文 157,692 个汉字（约 584 分钟）
- 平均每页：1971 个汉字
- 能力覆盖：49/49（按页面 atoms 与能力主题映射）
- 职业主题覆盖：82/82（82 个能力主题）
- 面试题覆盖：36/36（按题目主题映射到页面 atoms）
- 前沿覆盖：10/10
- 结构问题：0；提示：0

## 逐页清单

| # | 篇 | 章 | 页 | slug | 汉字 | atoms | 图 | 代码 | 表 | 公式 |
| ---: | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 入门 · 岗位认知 | 认识这个岗位 | 什么是大模型后训练工程师 | `what-is-posttraining-engineer` | 2093 | 3 | 0 | 0 | 2 | 0 |
| 2 | 入门 · 岗位认知 | 认识这个岗位 | 后训练工程师的一天 | `a-day-in-posttraining` | 2093 | 4 | 0 | 0 | 2 | 0 |
| 3 | 入门 · 岗位认知 | 演进、原理与阅读地图 | 从指令微调到可验证 Agent：后训练技术演进 | `posttraining-history` | 2100 | 4 | 0 | 0 | 1 | 0 |
| 4 | 入门 · 岗位认知 | 演进、原理与阅读地图 | 第一性原理：后训练是一个受限的分布塑形问题 | `posttraining-principles` | 2099 | 3 | 0 | 0 | 0 | 1 |
| 5 | 入门 · 岗位认知 | 演进、原理与阅读地图 | 阅读地图、贯穿案例与学习路线 | `how-to-read-this-book` | 2051 | 3 | 1 | 1 | 3 | 0 |
| 6 | 基础 · 必要的后训练语言 | 概率、优化与实验 | 概率、抽样与不确定性 | `probability-and-uncertainty` | 1786 | 3 | 0 | 0 | 1 | 4 |
| 7 | 基础 · 必要的后训练语言 | 概率、优化与实验 | 梯度、策略梯度与信任域 | `optimization-and-policy-gradient-basics` | 1676 | 3 | 0 | 2 | 1 | 6 |
| 8 | 基础 · 必要的后训练语言 | 概率、优化与实验 | 后训练实验设计、对照与因果归因 | `experiment-design-and-inference` | 1772 | 4 | 0 | 2 | 1 | 1 |
| 9 | 基础 · 必要的后训练语言 | 概率、优化与实验 | 指标、估计量与统计功效 | `evaluation-metrics-and-statistics` | 1701 | 4 | 0 | 0 | 1 | 2 |
| 10 | 基础 · 必要的后训练语言 | 模型、系统与数据 | 与后训练相关的 Transformer 与分词基础 | `transformer-and-tokenizer-basics` | 1700 | 3 | 0 | 4 | 2 | 1 |
| 11 | 基础 · 必要的后训练语言 | 模型、系统与数据 | 显存、并行与后训练的资源账本 | `memory-and-distributed-training-basics` | 1597 | 4 | 0 | 2 | 2 | 2 |
| 12 | 基础 · 必要的后训练语言 | 模型、系统与数据 | Rollout、采样与推理引擎 | `rollout-and-inference-basics` | 1822 | 3 | 0 | 0 | 1 | 1 |
| 13 | 基础 · 必要的后训练语言 | 模型、系统与数据 | 后训练数据、标注与质量契约 | `posttraining-data-and-annotation-basics` | 1607 | 3 | 0 | 2 | 1 | 1 |
| 14 | 核心理论 · 行为、偏好与验证 | 契约与诊断 | 行为规范、优先级与后训练契约 | `behavior-specification-and-contract` | 1821 | 3 | 0 | 2 | 1 | 0 |
| 15 | 核心理论 · 行为、偏好与验证 | 契约与诊断 | 基座诊断与阶段配方规划 | `base-model-diagnosis-and-recipe-planning` | 2116 | 4 | 0 | 0 | 3 | 2 |
| 16 | 核心理论 · 行为、偏好与验证 | 监督与偏好信号 | SFT 的条件损失、掩码与模板契约 | `sft-objective-and-masking-theory` | 1866 | 3 | 0 | 2 | 2 | 2 |
| 17 | 核心理论 · 行为、偏好与验证 | 监督与偏好信号 | 偏好、Bradley–Terry 与奖励模型目标 | `preference-and-bradley-terry-theory` | 1912 | 3 | 0 | 0 | 1 | 5 |
| 18 | 核心理论 · 行为、偏好与验证 | 监督与偏好信号 | 从 KL 正则 RLHF 到 DPO：同一个最优解 | `dpo-and-kl-regularized-rlhf-theory` | 1859 | 4 | 0 | 0 | 1 | 6 |
| 19 | 核心理论 · 行为、偏好与验证 | 强化学习与验证 | 策略优化、优势估计与组相对方法 | `policy-optimization-and-group-advantages` | 2200 | 3 | 0 | 0 | 1 | 4 |
| 20 | 核心理论 · 行为、偏好与验证 | 强化学习与验证 | RLVR、验证器与可验证奖励的边界 | `rlvr-verifier-and-generalization-theory` | 1889 | 4 | 0 | 0 | 1 | 1 |
| 21 | 核心理论 · 行为、偏好与验证 | 强化学习与验证 | 奖励过优化、对齐税与训练期失真 | `reward-hacking-and-alignment-tax` | 2163 | 4 | 0 | 0 | 4 | 0 |
| 22 | 关键技术 · 后训练配方子系统 | 监督微调与适配 | 指令数据构造、合成与筛选 | `instruction-data-construction-and-synthetic` | 1924 | 3 | 0 | 0 | 1 | 0 |
| 23 | 关键技术 · 后训练配方子系统 | 监督微调与适配 | SFT 模板、数据混合与课程 | `sft-template-mixture-curriculum` | 1886 | 3 | 0 | 2 | 2 | 0 |
| 24 | 关键技术 · 后训练配方子系统 | 监督微调与适配 | LoRA、QLoRA 与全参微调的选择 | `peft-lora-qlora-and-full-finetuning` | 1579 | 3 | 0 | 0 | 1 | 2 |
| 25 | 关键技术 · 后训练配方子系统 | 监督微调与适配 | 蒸馏、合成监督与模型合并 | `distillation-and-model-merging` | 1850 | 3 | 0 | 0 | 2 | 1 |
| 26 | 关键技术 · 后训练配方子系统 | 偏好数据与奖励建模 | 偏好采集、标注指南与去偏 | `preference-collection-and-annotation` | 1843 | 3 | 0 | 0 | 1 | 0 |
| 27 | 关键技术 · 后训练配方子系统 | 偏好数据与奖励建模 | 奖励模型训练、校准与集成 | `reward-model-training-and-calibration` | 1766 | 3 | 0 | 0 | 1 | 3 |
| 28 | 关键技术 · 后训练配方子系统 | 偏好数据与奖励建模 | 生成式奖励、Rubric 与过程奖励 | `generative-reward-rubric-and-prm` | 1847 | 3 | 0 | 0 | 2 | 0 |
| 29 | 关键技术 · 后训练配方子系统 | 偏好数据与奖励建模 | DPO 家族、离线与在线偏好优化 | `dpo-family-and-online-preference` | 1661 | 3 | 0 | 0 | 1 | 1 |
| 30 | 关键技术 · 后训练配方子系统 | RLHF、GRPO 与 RLVR | RLHF、PPO 与 KL 控制 | `rlhf-ppo-and-kl-control` | 1803 | 3 | 1 | 1 | 2 | 2 |
| 31 | 关键技术 · 后训练配方子系统 | RLHF、GRPO 与 RLVR | GRPO、GSPO 与 RLVR 训练配方 | `grpo-gspo-and-rlvr-recipes` | 1955 | 3 | 0 | 2 | 1 | 2 |
| 32 | 关键技术 · 后训练配方子系统 | RLHF、GRPO 与 RLVR | 推理冷启动、长 CoT 与 RL 数据 | `reasoning-cold-start-and-rl-data` | 2086 | 4 | 0 | 2 | 1 | 1 |
| 33 | 关键技术 · 后训练配方子系统 | RLHF、GRPO 与 RLVR | 长度、熵、裁剪与训练稳定性 | `length-entropy-and-stability-control` | 2060 | 3 | 0 | 0 | 1 | 2 |
| 34 | 关键技术 · 后训练配方子系统 | Agentic RL 与在线反馈 | 工具调用与 Agentic SFT | `tool-use-and-agentic-sft` | 2092 | 3 | 0 | 2 | 2 | 0 |
| 35 | 关键技术 · 后训练配方子系统 | Agentic RL 与在线反馈 | RL 环境、任务与验证器设计 | `rl-environments-and-verifiers` | 2093 | 4 | 0 | 4 | 1 | 0 |
| 36 | 关键技术 · 后训练配方子系统 | Agentic RL 与在线反馈 | 多轮轨迹、信用分配与长时程 RL | `multi-turn-credit-and-long-horizon-rl` | 2100 | 3 | 0 | 0 | 1 | 5 |
| 37 | 关键技术 · 后训练配方子系统 | Agentic RL 与在线反馈 | 线上反馈、A/B 实验与数据飞轮 | `online-feedback-and-data-flywheel` | 2118 | 4 | 0 | 2 | 1 | 1 |
| 38 | 关键技术 · 后训练配方子系统 | 安全对齐与行为 | 安全数据、拒答边界与越狱鲁棒 | `safety-data-refusal-and-jailbreak-robustness` | 2115 | 4 | 0 | 0 | 1 | 1 |
| 39 | 关键技术 · 后训练配方子系统 | 安全对齐与行为 | 有用性—无害性权衡与过度拒答 | `helpfulness-harmlessness-and-overrefusal` | 2098 | 3 | 0 | 0 | 2 | 2 |
| 40 | 关键技术 · 后训练配方子系统 | 安全对齐与行为 | 人格、谄媚与行为副作用 | `persona-sycophancy-and-behavioral-side-effects` | 2102 | 3 | 0 | 0 | 1 | 2 |
| 41 | 工程实现 · 从零搭建后训练栈 | 从零实现核心部件 | 从零实现 SFT 数据与掩码管线 | `build-sft-and-masking-pipeline` | 1797 | 3 | 0 | 4 | 1 | 1 |
| 42 | 工程实现 · 从零搭建后训练栈 | 从零实现核心部件 | 从零实现偏好数据与奖励模型 | `build-preference-and-reward-pipeline` | 1719 | 3 | 0 | 4 | 1 | 3 |
| 43 | 工程实现 · 从零搭建后训练栈 | 从零实现核心部件 | 从零实现 RLVR rollout 与 GRPO 循环 | `build-rlvr-rollout-loop` | 1922 | 3 | 0 | 6 | 1 | 2 |
| 44 | 工程实现 · 从零搭建后训练栈 | 从零实现核心部件 | 从零实现奖励作弊沙箱 | `build-reward-hacking-sandbox` | 1769 | 3 | 0 | 6 | 1 | 0 |
| 45 | 工程实现 · 从零搭建后训练栈 | 组装与验收 | 从零实现异步 RL 与权重同步 | `build-async-rl-and-weight-sync` | 1787 | 3 | 0 | 2 | 1 | 1 |
| 46 | 工程实现 · 从零搭建后训练栈 | 组装与验收 | 从零实现评估与发布门禁 | `build-eval-and-gate-harness` | 1800 | 3 | 0 | 4 | 0 | 1 |
| 47 | 工程实现 · 从零搭建后训练栈 | 组装与验收 | 组装 Mira 后训练栈：架构与验收 | `build-posttraining-blueprint` | 1593 | 4 | 1 | 3 | 1 | 0 |
| 48 | 生产实践 · 评估、发布与运行 | 评估与统计 | 评估矩阵与基准选择 | `eval-matrix-and-benchmark-selection` | 1922 | 3 | 0 | 0 | 1 | 2 |
| 49 | 生产实践 · 评估、发布与运行 | 评估与统计 | LLM-as-a-Judge 校准与人评 | `llm-judge-calibration-and-human-eval` | 1880 | 3 | 0 | 0 | 1 | 2 |
| 50 | 生产实践 · 评估、发布与运行 | 评估与统计 | 回归、污染与动态评估 | `regression-contamination-and-dynamic-eval` | 1925 | 4 | 0 | 0 | 1 | 1 |
| 51 | 生产实践 · 评估、发布与运行 | 评估与统计 | 显著性、置信区间与配方外推 | `statistical-significance-and-power` | 1678 | 3 | 0 | 2 | 0 | 3 |
| 52 | 生产实践 · 评估、发布与运行 | 运行、发布与成本 | 生产可观测性与事故响应 | `production-observability-and-incidents` | 2087 | 3 | 0 | 0 | 1 | 0 |
| 53 | 生产实践 · 评估、发布与运行 | 运行、发布与成本 | 检查点选择与发布门禁 | `checkpoint-selection-and-release-gates` | 2004 | 4 | 0 | 0 | 1 | 1 |
| 54 | 生产实践 · 评估、发布与运行 | 运行、发布与成本 | 成本、容量与数据管线运营 | `cost-capacity-and-data-pipeline-ops` | 1847 | 3 | 0 | 0 | 1 | 2 |
| 55 | 高级进阶 · 规模化与持续学习 | 规模化与持续学习 | 大规模 Agentic RL：环境、任务与课程 | `agentic-rl-at-scale` | 2004 | 5 | 0 | 0 | 0 | 1 |
| 56 | 高级进阶 · 规模化与持续学习 | 规模化与持续学习 | 在线 RL、异步训练与策略滞后 | `online-rl-async-and-offpolicy` | 1772 | 3 | 0 | 0 | 1 | 2 |
| 57 | 高级进阶 · 规模化与持续学习 | 规模化与持续学习 | 记忆、个性化与主动性后训练 | `memory-personalization-and-proactivity` | 2084 | 4 | 0 | 0 | 1 | 2 |
| 58 | 高级进阶 · 规模化与持续学习 | 规模化与持续学习 | 持续后训练、可塑性与遗忘 | `continual-posttraining-and-plasticity` | 1836 | 4 | 0 | 0 | 1 | 2 |
| 59 | 高级进阶 · 规模化与持续学习 | 边界扩展 | Mid-training 与后训练的边界 | `midtraining-to-posttraining` | 1895 | 3 | 0 | 0 | 2 | 2 |
| 60 | 高级进阶 · 规模化与持续学习 | 边界扩展 | 多模态、语音与领域后训练迁移 | `multimodal-and-domain-posttraining` | 1780 | 4 | 0 | 0 | 1 | 1 |
| 61 | 高级进阶 · 规模化与持续学习 | 边界扩展 | 代码、计算机使用与搜索专项后训练 | `code-computer-use-and-search-specialization` | 1849 | 3 | 0 | 0 | 1 | 1 |
| 62 | 专家专题 · 深水区 | 深水区专题 | 奖励过优化取证：从涨分到失真 | `reward-overoptimization-forensics` | 2038 | 3 | 0 | 0 | 1 | 1 |
| 63 | 专家专题 · 深水区 | 深水区专题 | 推理泛化、多样性与推理预算 | `reasoning-generalization-and-diversity` | 1658 | 5 | 0 | 0 | 1 | 2 |
| 64 | 专家专题 · 深水区 | 深水区专题 | 对齐规范、价值冲突与可扩展监督 | `alignment-norms-and-scalable-oversight` | 2097 | 4 | 0 | 0 | 1 | 0 |
| 65 | 专家专题 · 深水区 | 深水区专题 | AI Control 与失配监测 | `ai-control-and-misalignment-monitoring` | 2059 | 3 | 1 | 1 | 1 | 0 |
| 66 | 专家专题 · 深水区 | 深水区专题 | 可复现性、配方外推与实验管理 | `posttraining-reproducibility-and-recipe-transfer` | 2023 | 3 | 0 | 4 | 1 | 0 |
| 67 | 专家专题 · 深水区 | 深水区专题 | 安全发布、治理与模型卡 | `safety-release-and-governance-deep` | 2098 | 4 | 0 | 0 | 1 | 0 |
| 68 | 研究前沿 · 正在变化的问题 | 前沿专题 | 后训练前沿地图：十个正在变化的问题 | `frontier-map` | 2260 | 3 | 1 | 1 | 2 | 0 |
| 69 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿一：RLVR 规模化后的泛化与多样性 | `frontier-rlvr-and-reasoning` | 2047 | 5 | 0 | 0 | 1 | 0 |
| 70 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿二：Agentic RL 与异步后训练系统 | `frontier-agentic-and-systems` | 2258 | 4 | 0 | 0 | 1 | 1 |
| 71 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿三：评估科学、裁判可靠性与奖励监测 | `frontier-eval-and-reward` | 2372 | 4 | 0 | 0 | 2 | 0 |
| 72 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿四：行为工程、安全后训练与可扩展监督 | `frontier-behavior-and-safety` | 2590 | 4 | 0 | 0 | 1 | 0 |
| 73 | 研究前沿 · 正在变化的问题 | 前沿专题 | 前沿五：持续后训练、蒸馏与多模态迁移 | `frontier-continual-and-distillation` | 2599 | 4 | 0 | 0 | 2 | 2 |
| 74 | 面试与综合挑战 | 面试 | 后训练面试地图与答题方法 | `interview-map` | 1895 | 3 | 0 | 0 | 3 | 0 |
| 75 | 面试与综合挑战 | 面试 | 基础面试题：从 SFT 到 RLVR | `interview-foundations` | 2250 | 4 | 0 | 0 | 0 | 0 |
| 76 | 面试与综合挑战 | 面试 | 推导面试题：六个必须会写的公式 | `interview-derivations` | 2089 | 6 | 0 | 0 | 1 | 13 |
| 77 | 面试与综合挑战 | 面试 | 场景面试题：六个故障现场 | `interview-scenarios` | 2597 | 5 | 0 | 0 | 1 | 0 |
| 78 | 面试与综合挑战 | 面试 | 系统设计题：五套生产后训练系统 | `interview-system-design` | 2239 | 8 | 0 | 0 | 0 | 1 |
| 79 | 面试与综合挑战 | 综合挑战与成长 | 六个综合挑战：把知识变成作品 | `capstone-challenges` | 2332 | 5 | 0 | 0 | 7 | 0 |
| 80 | 面试与综合挑战 | 综合挑战与成长 | 从初级到专家：能力、作品与判断力 | `career-growth` | 2340 | 3 | 0 | 0 | 2 | 0 |

## 49 项能力覆盖

| 能力 | 标题 | 领域 | 覆盖页面数 | 代表页面 |
| --- | --- | --- | ---: | --- |
| PTC-C01 | 岗位边界与后训练契约 | 后训练战略、行为规范与实验 | 33 | `what-is-posttraining-engineer` `posttraining-principles` `how-to-read-this-book` |
| PTC-C02 | 模型行为规范、人格与发布目标 | 后训练战略、行为规范与实验 | 7 | `posttraining-history` `behavior-specification-and-contract` `safety-data-refusal-and-jailbreak-robustness` |
| PTC-C03 | 基座能力诊断与差距定位 | 后训练战略、行为规范与实验 | 22 | `what-is-posttraining-engineer` `a-day-in-posttraining` `posttraining-principles` |
| PTC-C04 | 后训练配方、阶段预算与实验设计 | 后训练战略、行为规范与实验 | 29 | `what-is-posttraining-engineer` `a-day-in-posttraining` `posttraining-history` |
| PTC-C05 | SFT 目标、对话模板与损失掩码 | 监督微调与参数高效适配 | 18 | `what-is-posttraining-engineer` `how-to-read-this-book` `transformer-and-tokenizer-basics` |
| PTC-C06 | 指令数据构造、合成与筛选 | 监督微调与参数高效适配 | 19 | `what-is-posttraining-engineer` `how-to-read-this-book` `transformer-and-tokenizer-basics` |
| PTC-C07 | 数据混合、课程与能力回退 | 监督微调与参数高效适配 | 33 | `what-is-posttraining-engineer` `posttraining-principles` `how-to-read-this-book` |
| PTC-C08 | LoRA/QLoRA、全参微调与适配器工程 | 监督微调与参数高效适配 | 7 | `memory-and-distributed-training-basics` `sft-objective-and-masking-theory` `peft-lora-qlora-and-full-finetuning` |
| PTC-C09 | 蒸馏、合成监督与模型合并 | 监督微调与参数高效适配 | 22 | `what-is-posttraining-engineer` `how-to-read-this-book` `transformer-and-tokenizer-basics` |
| PTC-C10 | 偏好数据建模、采集与标注指南 | 偏好数据与奖励建模 | 18 | `what-is-posttraining-engineer` `posttraining-principles` `posttraining-data-and-annotation-basics` |
| PTC-C11 | 标注一致性、位置/长度偏差与噪声处理 | 偏好数据与奖励建模 | 19 | `posttraining-principles` `probability-and-uncertainty` `evaluation-metrics-and-statistics` |
| PTC-C12 | 用户反馈、隐式信号与 RLAIF | 偏好数据与奖励建模 | 21 | `a-day-in-posttraining` `posttraining-history` `how-to-read-this-book` |
| PTC-C13 | Bradley–Terry 奖励模型与训练评估 | 偏好数据与奖励建模 | 16 | `posttraining-principles` `probability-and-uncertainty` `evaluation-metrics-and-statistics` |
| PTC-C14 | 生成式奖励、Rubric 与过程奖励 | 偏好数据与奖励建模 | 13 | `posttraining-principles` `preference-and-bradley-terry-theory` `reward-hacking-and-alignment-tax` |
| PTC-C15 | 奖励过优化、代理失配与 Reward Hacking | 偏好数据与奖励建模 | 24 | `a-day-in-posttraining` `posttraining-history` `posttraining-principles` |
| PTC-C16 | RLHF 三阶段流程与 KL 正则目标 | RLHF 与偏好优化 | 23 | `a-day-in-posttraining` `posttraining-history` `posttraining-principles` |
| PTC-C17 | PPO、GAE 与 Critic 设计 | RLHF 与偏好优化 | 13 | `a-day-in-posttraining` `posttraining-history` `how-to-read-this-book` |
| PTC-C18 | GRPO、GSPO 与组相对策略优化 | RLHF 与偏好优化 | 15 | `posttraining-history` `how-to-read-this-book` `dpo-and-kl-regularized-rlhf-theory` |
| PTC-C19 | 长度、熵、裁剪、KL 与训练稳定性 | RLHF 与偏好优化 | 17 | `a-day-in-posttraining` `posttraining-history` `how-to-read-this-book` |
| PTC-C20 | DPO 推导、隐式奖励与参考策略 | RLHF 与偏好优化 | 17 | `a-day-in-posttraining` `posttraining-history` `how-to-read-this-book` |
| PTC-C21 | 偏好优化变体与在线/迭代方法 | RLHF 与偏好优化 | 14 | `a-day-in-posttraining` `posttraining-history` `how-to-read-this-book` |
| PTC-C22 | 思维链数据、长 CoT 冷启动与蒸馏 | 推理与验证器强化学习 | 20 | `what-is-posttraining-engineer` `how-to-read-this-book` `transformer-and-tokenizer-basics` |
| PTC-C23 | 拒绝采样、自训练与迭代蒸馏 | 推理与验证器强化学习 | 11 | `posttraining-history` `how-to-read-this-book` `rlvr-verifier-and-generalization-theory` |
| PTC-C24 | 结果/过程验证器、ORM/PRM 与自动标注 | 推理与验证器强化学习 | 14 | `posttraining-principles` `preference-and-bradley-terry-theory` `rlvr-verifier-and-generalization-theory` |
| PTC-C25 | RLVR 奖励设计、验证器正确性与防作弊 | 推理与验证器强化学习 | 11 | `posttraining-history` `how-to-read-this-book` `rlvr-verifier-and-generalization-theory` |
| PTC-C26 | 推理泛化、长度塑造、多样性与域外评估 | 推理与验证器强化学习 | 9 | `rlvr-verifier-and-generalization-theory` `reward-hacking-and-alignment-tax` `reasoning-cold-start-and-rl-data` |
| PTC-C27 | 测试时扩展、验证器重排与推理预算 | 推理与验证器强化学习 | 6 | `rollout-and-inference-basics` `reasoning-cold-start-and-rl-data` `reasoning-generalization-and-diversity` |
| PTC-C28 | 工具调用/Agentic SFT 与轨迹数据 | Agent 与在线能力后训练 | 19 | `what-is-posttraining-engineer` `how-to-read-this-book` `transformer-and-tokenizer-basics` |
| PTC-C29 | RL 环境、任务与验证器/沙箱设计 | Agent 与在线能力后训练 | 9 | `a-day-in-posttraining` `rl-environments-and-verifiers` `multi-turn-credit-and-long-horizon-rl` |
| PTC-C30 | 多轮轨迹、信用分配与长时程训练 | Agent 与在线能力后训练 | 10 | `a-day-in-posttraining` `rl-environments-and-verifiers` `multi-turn-credit-and-long-horizon-rl` |
| PTC-C31 | 代码、计算机使用、搜索等专项后训练 | Agent 与在线能力后训练 | 2 | `tool-use-and-agentic-sft` `code-computer-use-and-search-specialization` |
| PTC-C32 | 记忆、个性化、主动性与用户模拟 | Agent 与在线能力后训练 | 2 | `memory-personalization-and-proactivity` `interview-system-design` |
| PTC-C33 | 线上反馈、A/B 实验与数据飞轮 | Agent 与在线能力后训练 | 8 | `experiment-design-and-inference` `reward-hacking-and-alignment-tax` `online-feedback-and-data-flywheel` |
| PTC-C34 | 安全数据、拒答边界与对抗训练 | 安全对齐与模型行为 | 7 | `posttraining-history` `behavior-specification-and-contract` `safety-data-refusal-and-jailbreak-robustness` |
| PTC-C35 | 有用性—无害性权衡与过度拒答 | 安全对齐与模型行为 | 16 | `posttraining-history` `probability-and-uncertainty` `evaluation-metrics-and-statistics` |
| PTC-C36 | 越狱鲁棒性、红队与对抗评估 | 安全对齐与模型行为 | 10 | `posttraining-history` `behavior-specification-and-contract` `safety-data-refusal-and-jailbreak-robustness` |
| PTC-C37 | 谄媚、人格/角色与行为副作用 | 安全对齐与模型行为 | 11 | `posttraining-history` `posttraining-principles` `behavior-specification-and-contract` |
| PTC-C38 | 对齐规范、价值观冲突与治理边界 | 安全对齐与模型行为 | 8 | `posttraining-principles` `behavior-specification-and-contract` `reward-hacking-and-alignment-tax` |
| PTC-C39 | 可扩展监督、AI Control 与失配监测 | 安全对齐与模型行为 | 7 | `posttraining-principles` `behavior-specification-and-contract` `reward-hacking-and-alignment-tax` |
| PTC-C40 | 后训练评估矩阵、指标与基准选择 | 评估、发布与训练系统 | 21 | `what-is-posttraining-engineer` `a-day-in-posttraining` `posttraining-principles` |
| PTC-C41 | LLM-as-a-Judge、人评校准与裁判可靠性 | 评估、发布与训练系统 | 10 | `evaluation-metrics-and-statistics` `posttraining-data-and-annotation-basics` `preference-and-bradley-terry-theory` |
| PTC-C42 | 回归、对齐税、污染与动态评估 | 评估、发布与训练系统 | 21 | `what-is-posttraining-engineer` `posttraining-principles` `base-model-diagnosis-and-recipe-planning` |
| PTC-C43 | 统计显著性、置信区间与配方外推 | 评估、发布与训练系统 | 8 | `probability-and-uncertainty` `experiment-design-and-inference` `evaluation-metrics-and-statistics` |
| PTC-C44 | 发布门禁、模型卡/系统卡与事故响应 | 评估、发布与训练系统 | 9 | `what-is-posttraining-engineer` `preference-collection-and-annotation` `safety-data-refusal-and-jailbreak-robustness` |
| PTC-C45 | 后训练数据 schema、管线、版本与可复现 | 评估、发布与训练系统 | 23 | `what-is-posttraining-engineer` `how-to-read-this-book` `transformer-and-tokenizer-basics` |
| PTC-C46 | Rollout、异步 RL 与训练/推理协同 | 评估、发布与训练系统 | 12 | `a-day-in-posttraining` `rollout-and-inference-basics` `dpo-and-kl-regularized-rlhf-theory` |
| PTC-C47 | 分布式训练、显存、吞吐与成本模型 | 评估、发布与训练系统 | 7 | `memory-and-distributed-training-basics` `base-model-diagnosis-and-recipe-planning` `peft-lora-qlora-and-full-finetuning` |
| PTC-C48 | Mid-training 与持续预训练衔接 | 领域扩展：Mid-training 与多模态 | 20 | `what-is-posttraining-engineer` `how-to-read-this-book` `transformer-and-tokenizer-basics` |
| PTC-C49 | 多模态、语音与领域后训练迁移 | 领域扩展：Mid-training 与多模态 | 2 | `multimodal-and-domain-posttraining` `frontier-continual-and-distillation` |

## 10 个研究前沿覆盖

| 编号 | 专题 | 状态 | 覆盖页面数 | 代表页面 |
| --- | --- | --- | ---: | --- |
| RF1 | RLVR 规模化后的泛化、多样性与奖励边界 | mainstream | 16 | `posttraining-history` `how-to-read-this-book` `rlvr-verifier-and-generalization-theory` |
| RF2 | Agentic RL 环境、长时程信用与工具能力 | pilot | 11 | `a-day-in-posttraining` `rl-environments-and-verifiers` `multi-turn-credit-and-long-horizon-rl` |
| RF3 | 后训练评估科学：训练观测、裁判可靠性与动态评估 | mainstream | 31 | `what-is-posttraining-engineer` `a-day-in-posttraining` `posttraining-principles` |
| RF4 | 奖励破解、过程奖励与训练期监控 | pilot | 23 | `a-day-in-posttraining` `posttraining-history` `posttraining-principles` |
| RF5 | 异步/解耦 RL 与后训练系统规模化 | pilot | 17 | `a-day-in-posttraining` `memory-and-distributed-training-basics` `rollout-and-inference-basics` |
| RF6 | 模型行为工程：人格、谄媚、记忆与个性化 | pilot | 9 | `posttraining-history` `behavior-specification-and-contract` `safety-data-refusal-and-jailbreak-robustness` |
| RF7 | 安全后训练：推理式规范、安全 mid-training 与越狱鲁棒 | mainstream | 13 | `posttraining-history` `behavior-specification-and-contract` `safety-data-refusal-and-jailbreak-robustness` |
| RF8 | 可扩展监督、AI Control 与失配监测 | watch | 7 | `posttraining-principles` `behavior-specification-and-contract` `reward-hacking-and-alignment-tax` |
| RF9 | 持续后训练、可塑性与遗忘 | watch | 24 | `what-is-posttraining-engineer` `posttraining-principles` `base-model-diagnosis-and-recipe-planning` |
| RF10 | 合成数据、蒸馏、自我改进与多模态/领域迁移 | pilot | 9 | `sft-objective-and-masking-theory` `instruction-data-construction-and-synthetic` `peft-lora-qlora-and-full-finetuning` |

## 结构问题与提示

- 无结构问题

> 本报告由 `node scripts/guide-report.mjs --role posttrain-engineer --write` 生成；逐页明细、组件计数与能力映射见 `output/guide-report-posttrain.json`。

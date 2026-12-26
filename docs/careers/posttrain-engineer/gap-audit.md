# 岗位能力—知识覆盖与缺口审计

- 日期：2026-12-26
- 对象：49 项能力（PTC-C01…PTC-C49）映射到 82 个知识主题。
- 结论：49/49 项能力具备 ≥2 个已发布主题支撑；82/82 主题状态为 `published`，均有学习目标与检验任务。发现 3 处“能力有要求、主题存在但单元级支撑不足”的深度缺口，已在 `core` 与 `systems` 领域补齐 3 个知识单元；其余边界项记录理由。`posttraining` 路径升级为 6 个核心阶段 + 3 个进阶组 + 2 个前沿组 + 16 面试重点，覆盖全部 82 个职业主题（含先修闭包）。

## 1. 自动覆盖结果

| 检查 | 结果 |
| --- | --- |
| 能力映射到 ≥2 个主题 | 49 / 49 |
| 能力有可观察学习目标 | 49 / 49 |
| 能力有检验任务 | 49 / 49 |
| 能力映射到 ≥1 道面试题 | 49 / 49 |
| 能力归入唯一学习阶段 | 49 / 49 |
| 关联主题已发布 | 82 / 82 |
| 路径（含先修闭包）覆盖职业主题 | 82 / 82 |
| 能力依赖/阶段顺序错误 | 0（111 边：40 硬 / 71 软） |
| 悬空主题/来源/题号/阶段引用 | 0 |
| 职业指南规则校验 | errors 0 / warnings 0 |

完整 49 项能力 → 知识主题 → 阶段 → 检验 → 面试题映射见 [coverage.md](coverage.md)；知识数据全局校验（`validateKnowledge`）为 errors 0 / warnings 0（6 领域 / 25 方向 / 228 主题 / 1,017 单元 / 1,580 来源）。

## 2. 发现并补齐的缺口

### 缺口 A：角色、谄媚与行为副作用缺少独立单元

- **发现**：能力 PTC-C02（行为规范/人格/发布目标）、PTC-C32（记忆/个性化/主动性）、PTC-C37（谄媚/人格/行为副作用）要求工程师把身份、迎合压力、记忆与产品人格当作可测行为，而 `core.posttrain.behavior` 原有单元聚焦拒答/越狱/过度拒答与安全控制，缺少“角色提示如何泄漏到无关判断、单轮 vs 多轮谄媚、人格/风格评估矩阵、记忆写入副作用”的统计与评估单元。
- **处理**：新增 `core.posttrain.behavior.persona`（《角色、谄媚与行为副作用》，order 5）。正文覆盖：角色/人格/个性化/记忆定义；“风格允许变化、判断不允许变化”的泄漏度量 Δ_leak；谄媚的单轮/多轮累积概率与配对/Wilson 区间；长度/位置/裁判去偏；人格评估矩阵与反事实敏感性；记忆写入的可追溯与污染风险；不忠实自我解释的识别；伪代码评估协议。同步更新 `domains/core.json`、主题页 `core/posttrain/behavior.md` 与新增来源。
- **边界**：不重复安全攻击分类学（归 `core.posttrain.behavior.jailbreak`）与一般安全政策；不提供产品人格规范本身。

### 缺口 B：可塑性—稳定性权衡与持续后训练缺少独立单元

- **发现**：PTC-C07（数据混合/课程与能力回退）、PTC-C42（回归/对齐税/污染）、PTC-C48（Mid-training 衔接）要求区分离线单次后训练与持续多轮后训练；`core.posttrain.eval` 原有单元覆盖评估方面、方法、协议与单次后训练回归，但缺少任务×版本矩阵、BWT/遗忘/可塑性指标、版本门禁、回放/参数隔离/LoRA/EWC 取舍与数据卫生。
- **处理**：新增 `core.posttrain.eval.continual`（《可塑性—稳定性权衡与持续后训练》，order 5）。正文覆盖：稳定性/可塑性/持续后训练定义；R_{i,j} 任务×版本矩阵、ACC、BWT、首次/峰值遗忘、可塑性探针；安全漂移与版本回归门禁；回放比例与旧数据风险；LoRA/适配器、参数隔离、KL/EWC、mid-training 回退取舍；选择偏差/数据卫生；伪代码版本卡与流水线。同步更新 `domains/core.json`、主题页 `core/posttrain/eval.md` 与来源。
- **边界**：不重复单次能力回退归因（`eval.regression`）与优化器/架构原理；回放比例与遗忘数值是条件化教学算例。

### 缺口 C：后训练数据管线（Schema、版本、合成与回放）缺少独立单元

- **发现**：PTC-C06（指令数据合成/筛选）、PTC-C10（偏好数据采集/标注）、PTC-C13（奖励模型数据）、PTC-C24（过程/结果验证器数据）、PTC-C28（Agent 轨迹）、PTC-C45（后训练数据 schema/管线/版本/可复现）要求把 SFT/偏好/过程/轨迹/安全数据统一为可版本化、可回放、可审计的资产，而 `sys.train.data` 原 5 个单元聚焦预训练语料管线，`core.posttrain.sft`/`reward`/`rl` 提供算法与数据理论，缺少类型化 schema/manifest、通过率与接受纯度、单位合格成本、教师/验证器版本、训练—评估隔离、回放混合与删除传播的系统单元。
- **处理**：新增 `sys.train.data.posttrain`（《后训练数据管线：Schema、版本、合成与回放》，order 6）。正文覆盖：后训练数据类型与统一 envelope；schema/模板/tokenizer/教师/验证器版本；合成—评分—验证漏斗与接受纯度；单位合格成本；模型评分偏差/博弈与人工混合；训练—评估隔离/防污染；版本/manifest/血缘；回放比例与持续后训练；删除传播与许可；伪代码构建视图与回放批次审计。同步更新 `domains/systems.json`、主题页 `systems/train/data.md` 与来源。
- **边界**：不重复预训练语料 DAG/回填与存储格式（`corpus-infra`、`pipeline` 等）；不含供应商定价；不替代 `core.posttrain.*` 的算法推导。

### 知识缺口之外主动补齐的岗位路径

- 原 `posttraining` 路径为 4 个阶段、8 个面试重点，只覆盖部分职业主题。升级为 6 个核心阶段：`sft-eval`（11 主题）、`preference-reward`（13）、`rlhf-dpo`（8）、`reasoning-agentic`（10）、`agentic-safety`（13）、`production-systems`（8），共 63 个核心主题；另设 3 个进阶组（Mid-training、合成与数据配方 4；多模态、语音与领域后训练 4；Agent 专项与安全治理 3）、2 个前沿组（可扩展监督、AI Control 与失配监测 3；测试时扩展、推理边界与模型行为 2）与 16 个面试重点。
- `node scripts/recompute-path-prereqs.mjs` 重算 17 条路径先修闭包；`posttraining` 路径先修 48 个主题、覆盖 82/82 职业主题；`validateKnowledge` errors 0 / warnings 0。

## 3. 未新增主题的边界项与理由

| 能力/主题 | 为何不新增主题或单元 | 现有承载 |
| --- | --- | --- |
| PTC-C01–C04 契约、行为规范、基座诊断与实验 | `core.posttrain.sft`/`eval`、`ev.res.*`、`fnd.ml.causal` 已承载实验、统计与评估；岗位页回答如何组合与验收 | `core.posttrain.sft.*`、`core.posttrain.eval.*`、`ev.res.experiment.*` |
| PTC-C05–C09 SFT 目标、数据、混合、PEFT、蒸馏 | `core.posttrain.sft`/`peft` 已有模板/掩码、指令数据、配方、缩放、LoRA/QLoRA/蒸馏；新增 `persona` 与 `continual` 补行为与持续性问题 | `core.posttrain.sft.*`、`core.posttrain.peft.*`、`core.token.*` |
| PTC-C10–C15 偏好数据、一致性、奖励模型、过优化 | `core.posttrain.reward` 与 `ev.eval.human`/`judge` 已覆盖 BT、偏好数据、过优化、人类评估与裁判；新增来源挂接主题 | `core.posttrain.reward.*`、`ev.eval.human.*`、`ev.eval.judge.*` |
| PTC-C16–C21 RLHF/PPO/DPO/GRPO 与稳定性 | `core.posttrain.rlhf`、`dpo`、`core.rl.*` 覆盖目标推导、策略梯度、离线 RL、PPO/GRPO、KL/裁剪/方差 | `core.posttrain.rlhf.*`、`core.posttrain.dpo.*`、`core.rl.policy-opt.*` |
| PTC-C22–C27 推理数据、验证器、RLVR、泛化、测试时扩展 | `core.reasoning.*` 与 `core.rl.rlvr` 覆盖思维链、过程监督、验证器、RLVR、工具、测试时扩展与边界 | `core.reasoning.*`、`core.rl.rlvr.*` |
| PTC-C28–C33 Agentic RL、环境、轨迹、线上反馈 | `core.rl.agentic`、`agt.harness.*`、`ev.eval.agent` 覆盖工具、环境、轨迹、运行时、记忆与 Agent 评估；岗位页处理配方组合 | `core.rl.agentic.*`、`agt.harness.*`、`ev.eval.agent.*` |
| PTC-C34–C39 安全数据、过度拒答、越狱、规范、可扩展监督 | `core.posttrain.behavior`（新增 `persona`）、`ev.safe.*`、`core.posttrain.theory` 覆盖攻击/防御/对齐/监督/治理 | `core.posttrain.behavior.*`、`ev.safe.*`、`core.posttrain.theory.*` |
| PTC-C40–C47 评估、裁判、回归、统计、发布、数据与系统 | `ev.eval.*`、`ev.res.*`、`sys.train.*` 与新增 `sys.train.data.posttrain`、`continual` 覆盖评估统计、发布门禁、数据版本、异步/训练系统 | `ev.eval.*`、`ev.res.*`、`sys.train.*` |
| PTC-C48–C49 Mid-training 与多模态/领域迁移 | `core.pretrain.midtrain`/`synthetic`/`mixture`、`core.mm.*` 已覆盖；作为领域扩展与进阶组，不设为人人必学深度 | `core.pretrain.midtrain.*`、`core.mm.*` |

## 4. 来源补齐

本次新增 26 条来源（均记录 `verified: 2026-12-26`，经 arXiv API 核验元数据），涵盖：Agentic RL 工具与信用分配、reward hacking 监控、judge 可靠性审计、异步 RL 收敛/滞后控制、安全 mid-training、RLVR 多样性/同质化、持续学习遗忘与可塑性（CoLES、RL 缓解遗忘）、谄媚/人格（SuperSycophantic、CIFR）、置信度膨胀、Transport KL、on-policy 蒸馏、噪声偏好回收、后训练/RL 推理/PRM/无监督后训练/Agentic 适应/个性化偏好综述等。所有来源均已挂接到主题/单元 JSON `sources`，`validateKnowledge` 无 “source never referenced” 警告。

## 5. 复核方式

- 每次改动能力/主题映射后执行：`npm run career:posttrain:check`、`node scripts/career-posttrain-coverage.mjs`、`node scripts/theory-report.mjs --domain core --strict --write-coverage`、`node scripts/theory-report.mjs --domain systems --strict --write-coverage`、`node scripts/core-audit.mjs`、`node scripts/systems-audit.mjs` 与 `validateKnowledge`。
- 新增单元需同时更新主题页单元表/阅读路线/清单、`domains/core.json` 或 `systems.json`、来源引用与 `docs/*-theory/coverage.md`。
- 新增/调整路径阶段需重跑 `node scripts/recompute-path-prereqs.mjs` 并满足 2–6 核心阶段、先修顺序、去重、frontier/advanced 不重复约束。

## 6. 残余风险

- 3 个新增单元引用 2025–2026 预印本与教学算例；谄媚率、可塑性探针、回放比例、通过率/纯度/单位成本等数值依赖假设与数据分布，不能直接作为跨组织基准。
- 安全/行为/对齐同时包含价值判断；指南提供评估与证据框架，不替代组织政策、法务与产品决策。
- 能力模型主要基于美国头部模型实验室与 AI 公司岗位样本，中国/欧洲、传统行业与高校岗位差异未覆盖；后续应按组织样本重审“必学/重点/选修”配比。
- 本审计验证的是“能力—主题—单元—检验—题号”覆盖与理论门禁，不替代外部专家对面试答案与单元论证质量的人工审阅。

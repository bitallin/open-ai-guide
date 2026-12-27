# 「评估、安全与研究」知识覆盖矩阵

> 由 `node scripts/theory-report.mjs --write-coverage` 于 2026-12-27 生成。状态以 handbook 内容文件与结构检查为准；独立审读与构建验收见 docs/eval-theory/qa-log.md。

## 总览

- 领域总览：已完成
- 方向导论：3 / 3
- 主题导论：35 / 35
- 知识单元正文：170 / 170
- 正文字符数（非空白）：2,850,833
- 报告问题数：0

## 分方向覆盖

| 方向 | 主题完成 | 单元完成 | 单元总数 |
| --- | ---: | ---: | ---: |
| 模型与 Agent 评估（ev.eval） | 12/12 | 55/55 | 55 |
| AI 安全、对齐与可解释性（ev.safe） | 13/13 | 69/69 | 69 |
| 科学研究方法与实验理论（ev.res） | 10/10 | 46/46 | 46 |

## 逐主题与单元

### 评估理论、指标与基准设计（ev.eval.theory）

- 主题导论：完成（9617 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 构念、效度与可操作性定义（ev.eval.theory.construct） | complete | 10790 | 6377 |  |
| 指标族、聚合方式与校准（ev.eval.theory.metrics） | complete | 16859 | 7472 |  |
| 基准生命周期、污染与设计原则（ev.eval.theory.lifecycle） | complete | 13408 | 6864 |  |
| 分数之外：成本、鲁棒性与安全权衡（ev.eval.theory.scores） | complete | 15069 | 8186 |  |
| 评测工程、版本化与可复现性（ev.eval.theory.repro） | complete | 15126 | 8210 |  |
| 心理测量、项目反应理论与题目分析（ev.eval.theory.psychometrics） | complete | 11262 | 5745 |  |

### 静态基准与能力测量（ev.eval.benchmarks）

- 主题导论：完成（12705 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 知识广度基准：MMLU、ARC 与 BIG-bench（ev.eval.benchmarks.knowledge） | complete | 18149 | 9590 |  |
| 数学与多步推理：GSM8K、MATH 与 BBH（ev.eval.benchmarks.reasoning） | complete | 20177 | 10179 |  |
| 代码与软件工程：HumanEval、MBPP 与 SWE-bench（ev.eval.benchmarks.code） | complete | 22445 | 10524 |  |
| 事实性基准：TruthfulQA 与 SimpleQA（ev.eval.benchmarks.fact） | complete | 27502 | 13132 |  |
| 整体评估：HELM 的多场景多指标设计（ev.eval.benchmarks.holistic） | complete | 21148 | 11842 |  |

### 动态、自适应与抗污染评估（ev.eval.dynamic）

- 主题导论：完成（9886 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 数据污染的类型与检测（ev.eval.dynamic.contamination） | complete | 13949 | 7491 |  |
| 私有测试集与时间切分（ev.eval.dynamic.private） | complete | 13172 | 7884 |  |
| 动态刷新与自适应测试（ev.eval.dynamic.live） | complete | 14410 | 7505 |  |
| 动态评估的边界、可比性与代价（ev.eval.dynamic.limits） | complete | 15293 | 8184 |  |
| 连续基准、时间切分与基准完整性（ev.eval.dynamic.continuous） | complete | 11508 | 7076 |  |

### 人评、标注一致性与盲评（ev.eval.human）

- 主题导论：完成（5008 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 评测量表与任务设计（ev.eval.human.protocol） | complete | 11457 | 6328 |  |
| 一致性度量：Cohen/Fleiss kappa 与分歧诊断（ev.eval.human.agreement） | complete | 11619 | 4699 |  |
| 盲评、位置与随机化控制（ev.eval.human.blind） | complete | 11497 | 5734 |  |
| 众包、专家评估与实践偏差（ev.eval.human.practice） | complete | 11354 | 5836 |  |

### LLM-as-a-Judge 与裁判校准（ev.eval.judge）

- 主题导论：完成（9994 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 裁判范式：单点评分、成对比较与参考引导（ev.eval.judge.pipeline） | complete | 15276 | 7451 |  |
| 位置、冗长、自我偏好与格式偏差（ev.eval.judge.bias） | complete | 13506 | 7451 |  |
| 一致性、校准与心理测量视角（ev.eval.judge.calibration） | complete | 17315 | 8345 |  |
| 效度边界、多裁判与 RLAIF 反馈回路（ev.eval.judge.validity） | complete | 14800 | 7590 |  |
| 评判器与奖励模型的元评估：JudgeBench、RewardBench 与 RM-Bench（ev.eval.judge.reward） | complete | 16003 | 7967 |  |
| 多裁判聚合、判定方差与噪声底（ev.eval.judge.aggregation） | complete | 10638 | 6138 |  |

### 生成质量评估（ev.eval.generation）

- 主题导论：完成（7757 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 维度拆分：忠实性、事实性、有用性与连贯性（ev.eval.generation.dimensions） | complete | 14794 | 7880 |  |
| 事实性与长文精确度：FActScore 与 SimpleQA（ev.eval.generation.factuality） | complete | 18315 | 9527 |  |
| 幻觉检测：黑盒自检、白盒不确定性与基准（ev.eval.generation.hallucination） | complete | 19332 | 9578 |  |
| 有用性、指令遵循与自动指标边界（ev.eval.generation.helpfulness） | complete | 22160 | 11071 |  |

### Agent 与多轮任务评估（ev.eval.agent）

- 主题导论：完成（4996 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 环境型基准：τ-bench、WebArena、OSWorld 与 GAIA（ev.eval.agent.environments） | complete | 11495 | 5657 |  |
| 可靠性：pass^k、多轮一致性与终态 vs 过程（ev.eval.agent.reliability） | complete | 11527 | 4593 |  |
| 轨迹评估与过程质量（ev.eval.agent.trajectory） | complete | 11608 | 5877 |  |
| 成本、预算与部分完成（ev.eval.agent.cost） | complete | 11809 | 5133 |  |

### 检索与 RAG 评估（ev.eval.rag）

- 主题导论：完成（4996 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 检索指标：recall@k、MRR、nDCG 与基准（ev.eval.rag.retrieval） | complete | 11526 | 4735 |  |
| 忠实性与上下文相关：RAGAS 系列指标（ev.eval.rag.faithfulness） | complete | 11544 | 5368 |  |
| 端到端效果与组件归因：ARES、RAGChecker（ev.eval.rag.endtoend） | complete | 11530 | 4716 |  |
| 领域、多跳、噪声与生产监控（ev.eval.rag.domain） | complete | 11516 | 5086 |  |

### 安全与红队评估（ev.eval.safety）

- 主题导论：完成（5178 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 风险分类、威胁模型与拒答边界（ev.eval.safety.risk） | complete | 11514 | 5356 |  |
| 标准化安全基准：HarmBench 与 JailbreakBench（ev.eval.safety.bench） | complete | 10921 | 5625 |  |
| 红队方法：人工、模型驱动与自动化搜索（ev.eval.safety.redteam） | complete | 11379 | 5840 |  |
| 攻击成功率、拒答率与安全裁判（ev.eval.safety.asr） | complete | 11497 | 5045 |  |
| 多轮、Agentic 与自适应红队评估（ev.eval.safety.agentic） | complete | 12547 | 7377 |  |

### 统计显著性与不确定性（ev.eval.stats）

- 主题导论：完成（4972 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 把分数当作随机变量：抽样方差与置信区间（ev.eval.stats.ci） | complete | 11525 | 5745 |  |
| 显著性检验与成对比较（ev.eval.stats.compare） | complete | 11499 | 4968 |  |
| 多重比较、排行榜选择偏差与校正（ev.eval.stats.multiple） | complete | 11500 | 5037 |  |
| 效应量、方差分解、功效与报告规范（ev.eval.stats.report） | complete | 11766 | 4370 |  |
| 项目反应理论、题目标定与自适应测试（ev.eval.stats.adaptive） | complete | 12115 | 4492 |  |

### 长上下文评估（ev.eval.context）

- 主题导论：完成（5000 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 长上下文基准族：RULER、LongBench v2 与 ∞Bench（ev.eval.context.bench） | complete | 11671 | 6052 |  |
| 长程推理与干扰：BABILong、NoLiMa 与多跳 haystack（ev.eval.context.reason） | complete | 11608 | 6316 |  |
| 位置效应与长度控制：Lost in the Middle 与随机化设计（ev.eval.context.position） | complete | 11489 | 6230 |  |
| 有效上下文长度、口径与成本测量（ev.eval.context.measure） | complete | 11519 | 4736 |  |

### 具身智能评测与安全评估（ev.eval.embodied）

- 主题导论：完成（3044 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 具身仿真基准、任务套件与泛化评估（ev.eval.embodied.sim） | complete | 8714 | 4205 |  |
| 真机与现场评估：成功率、可靠性与统计推断（ev.eval.embodied.field） | complete | 8832 | 4446 |  |
| 安全关键场景、人机协作与具身安全案例评测（ev.eval.embodied.critical） | complete | 9259 | 4824 |  |

### 对齐问题与理论（ev.safe.alignment）

- 主题导论：完成（12184 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 对齐问题：意图、规范与外/内对齐（ev.safe.alignment.problem） | complete | 14754 | 8915 |  |
| Goodhart 定律、规格博弈与奖励黑客（ev.safe.alignment.goodhart） | complete | 14444 | 8024 |  |
| 价值对齐、偏好学习与关机问题（ev.safe.alignment.value） | complete | 16039 | 8545 |  |
| 内对齐、mesa-optimization 与欺骗性对齐（ev.safe.alignment.mesa） | complete | 18151 | 10149 |  |
| 目标泛化错误、涌现性失配与规格外推（ev.safe.alignment.misgeneralization） | complete | 17913 | 10445 |  |

### 风险分类与危害（ev.safe.harm）

- 主题导论：完成（5013 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 风险分类：从个体到社会系统（ev.safe.harm.taxonomy） | complete | 11507 | 6293 |  |
| 滥用、双重用途与升级风险（ev.safe.harm.misuse） | complete | 11748 | 6665 |  |
| 偏见、歧视与代表性危害（ev.safe.harm.bias） | complete | 11811 | 5787 |  |
| 毒性、骚扰与安全退化（ev.safe.harm.toxicity） | complete | 11799 | 6466 |  |
| 欺骗、谄媚与权力寻求（ev.safe.harm.behavior） | complete | 11600 | 6168 |  |

### 越狱、注入与对抗攻击（ev.safe.attack）

- 主题导论：完成（5256 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 越狱与安全对齐绕过（ev.safe.attack.jailbreak） | complete | 11718 | 5538 |  |
| 梯度与搜索式对抗：GCG、PAIR 与 AutoDAN（ev.safe.attack.optim） | complete | 11899 | 5409 |  |
| 直接/间接提示注入与信任边界（ev.safe.attack.injection） | complete | 11570 | 5882 |  |
| 数据投毒、供应链与提取攻击（ev.safe.attack.poison） | complete | 11651 | 5340 |  |

### 防御、红队与系统卡（ev.safe.defense）

- 主题导论：完成（10464 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 训练期防御：安全 RLHF 与 Constitutional AI（ev.safe.defense.training） | complete | 17176 | 7567 |  |
| 输入输出护栏与安全分类器（ev.safe.defense.guard） | complete | 21048 | 10464 |  |
| 组织化红队、持续评估与安全案例（ev.safe.defense.redteam） | complete | 18389 | 9770 |  |
| 模型卡、系统卡与透明披露（ev.safe.defense.cards） | complete | 20255 | 11522 |  |
| 纵深防御、监控与失败恢复（ev.safe.defense.layers） | complete | 20624 | 10691 |  |
| 安全案例、Assurance 论证与前沿安全框架（ev.safe.defense.case） | complete | 14217 | 8912 |  |

### 隐私、记忆与数据保护（ev.safe.privacy）

- 主题导论：完成（12187 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 记忆、提取与 PII 泄露（ev.safe.privacy.memorization） | complete | 14751 | 9119 |  |
| 成员推断攻击与隐私审计（ev.safe.privacy.mia） | complete | 17775 | 9207 |  |
| 差分隐私、DP-SGD 与隐私预算（ev.safe.privacy.dp） | complete | 19201 | 8623 |  |
| 机器遗忘与数据删除（ev.safe.privacy.unlearning） | complete | 21944 | 11756 |  |
| 数据保护合规与隐私工程（ev.safe.privacy.regulation） | complete | 21400 | 12879 |  |

### 可解释性方法与探测（ev.safe.interp）

- 主题导论：完成（5387 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 线性探针与表征探测（ev.safe.interp.probes） | complete | 13423 | 6732 |  |
| 注意力分析与解释边界（ev.safe.interp.attention） | complete | 15397 | 7855 |  |
| 梯度归因、积分梯度与显著性方法（ev.safe.interp.saliency） | complete | 19365 | 9575 |  |
| 概念级解释：TCAV 与解释评估（ev.safe.interp.concept） | complete | 20775 | 11148 |  |
| 激活转向、表示工程与因果干预（ev.safe.interp.steering） | complete | 23726 | 11461 |  |
| 模型内省、自我报告与可验证性（ev.safe.interp.introspection） | complete | 8144 | 4630 |  |

### 机制可解释性与电路（ev.safe.mech）

- 主题导论：完成（5770 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 叠加假设与多义特征（ev.safe.mech.superposition） | complete | 15277 | 8512 |  |
| 稀疏自编码器与特征分解（ev.safe.mech.sae） | complete | 17884 | 9530 |  |
| Logit Lens、Tuned Lens 与中间读出（ev.safe.mech.lens） | complete | 16620 | 8991 |  |
| 电路、归纳头与事实定位（ev.safe.mech.circuits） | complete | 21675 | 11096 |  |
| 开放问题：可扩展性与安全应用（ev.safe.mech.open） | complete | 21385 | 11753 |  |
| 归因图与电路追踪（ev.safe.mech.attribution） | complete | 9043 | 4961 |  |
| 跨编码器、模型差分与微调归因（ev.safe.mech.diffing） | complete | 7728 | 4567 |  |

### Agent 安全与权限滥用（ev.safe.agent）

- 主题导论：完成（9309 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| Agent 威胁模型：注入、数据外传与工具误用（ev.safe.agent.threat） | complete | 12881 | 6447 |  |
| 最小权限、隔离与人类审批（ev.safe.agent.permission） | complete | 12015 | 6866 |  |
| 设计级防御：能力控制与信息流隔离（ev.safe.agent.control） | complete | 14161 | 7928 |  |
| 沙箱逃逸、工具供应链与多 Agent 传播（ev.safe.agent.sandbox） | complete | 15495 | 8403 |  |
| MCP、工具投毒与工具供应链安全（ev.safe.agent.mcp） | complete | 15929 | 8421 |  |
| 计算机使用 Agent 的安全评估与权限控制（ev.safe.agent.cua） | complete | 14936 | 9344 |  |

### 治理、法规与标准（ev.safe.governance）

- 主题导论：完成（7674 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 风险框架：NIST AI RMF 与生成式 AI Profile（ev.safe.governance.risk） | complete | 13293 | 7551 |  |
| 欧盟 AI Act 的风险分级与义务（ev.safe.governance.eu） | complete | 16161 | 9807 |  |
| ISO/IEC 42001 与 AI 管理体系（ev.safe.governance.iso） | complete | 16045 | 9872 |  |
| 应用安全基线：OWASP LLM Top 10（ev.safe.governance.owasp） | complete | 17165 | 9127 |  |
| 前沿模型承诺、透明度与审计（ev.safe.governance.frontier） | complete | 21602 | 10994 |  |

### 对齐科学与可扩展监督（ev.safe.science）

- 主题导论：完成（12458 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 可扩展监督问题：弱监督者监督强模型（ev.safe.science.oversight） | complete | 14639 | 8027 |  |
| 辩论与放大监督（ev.safe.science.debate） | complete | 15309 | 8707 |  |
| 迭代蒸馏与放大（IDA）（ev.safe.science.ida） | complete | 14715 | 8345 |  |
| 弱到强泛化与监督可靠性（ev.safe.science.w2s） | complete | 16508 | 8990 |  |
| 欺骗性对齐与开放问题（ev.safe.science.failures） | complete | 22999 | 11711 |  |

### AI Control：抗颠覆的部署协议（ev.safe.control）

- 主题导论：完成（4959 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| AI Control 问题设定、威胁模型与控制评估（ev.safe.control.model） | complete | 20441 | 11110 |  |
| 可信/不可信监控、串谋与自适应攻击（ev.safe.control.monitor） | complete | 19798 | 11004 |  |
| 重采样、审计与人类在环（ev.safe.control.resample） | complete | 23103 | 12264 |  |
| 推理模型监控、CoT 可监控性与混淆（ev.safe.control.cot） | complete | 24185 | 12774 |  |
| 破坏评估、隐藏副作用与控制安全案例（ev.safe.control.sabotage） | complete | 25094 | 13733 |  |

### 危险能力、评估感知与策略行为（ev.safe.capability）

- 主题导论：完成（8791 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 危险能力评估：CBRN、网络、自主复制与 AI 研发（ev.safe.capability.dangerous） | complete | 14186 | 8683 |  |
| 上下文内策略欺骗、评估感知与对齐伪装（ev.safe.capability.scheming） | complete | 14971 | 9189 |  |
| 沙袋行为与能力激发（ev.safe.capability.sandbagging） | complete | 15311 | 9311 |  |
| 第三方评估、审计与评估—安全耦合（ev.safe.capability.eval） | complete | 17006 | 11048 |  |
| 自动化行为审计与开放式探测（ev.safe.capability.audit） | complete | 7543 | 4693 |  |

### 多模态安全：视觉、音频与跨模态攻击（ev.safe.multimodal）

- 主题导论：完成（5529 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 视觉越狱、排版攻击与图像注入（ev.safe.multimodal.vision） | complete | 11669 | 5694 |  |
| 音频/语音越狱与语音滥用（ev.safe.multimodal.audio） | complete | 11655 | 5696 |  |
| 多模态护栏与安全分类器（ev.safe.multimodal.defense） | complete | 11995 | 5604 |  |
| 跨模态迁移、视频/时序与安全评测（ev.safe.multimodal.eval） | complete | 12076 | 5393 |  |
| 视觉提示注入、跨模态越狱与防御：攻击面、红队与安全后训练（ev.safe.multimodal.injection） | complete | 7874 | 4363 |  |

### 研究问题、假设与可证伪性（ev.res.method）

- 主题导论：完成（5559 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 从现象到可回答的问题（ev.res.method.question） | complete | 11695 | 5361 |  |
| 假设、竞争解释与可证伪预测（ev.res.method.hypothesis） | complete | 11500 | 5154 |  |
| 可证伪性、反例与预注册（ev.res.method.falsify） | complete | 11541 | 5691 |  |
| 常见方法谬误与迭代研究管理（ev.res.method.practice） | complete | 11500 | 5100 |  |
| 研究品味、议程设定与项目组合（ev.res.method.agenda） | complete | 10556 | 5502 |  |

### 对照实验、消融与混杂（ev.res.experiment）

- 主题导论：完成（8477 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 自变量、因变量与对照设计（ev.res.experiment.control） | complete | 14952 | 8677 |  |
| 混杂变量与计算预算匹配（ev.res.experiment.confound） | complete | 15713 | 9064 |  |
| 消融、因子设计与归因（ev.res.experiment.ablation） | complete | 17238 | 9821 |  |
| 基线公平性、提示敏感性与内外效度（ev.res.experiment.baseline） | complete | 18191 | 10339 |  |
| 因果识别、准实验与干扰效应（ev.res.experiment.causal） | complete | 21034 | 12339 |  |

### 统计推断与效应量（ev.res.stats）

- 主题导论：完成（10584 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 估计、标准误与置信区间（ev.res.stats.estimate） | complete | 16018 | 7483 |  |
| 假设检验、p 值与常见检验（ev.res.stats.test） | complete | 19132 | 9508 |  |
| 效应量、统计功效与样本量（ev.res.stats.effect） | complete | 20175 | 8895 |  |
| 多重比较、选择偏差与等效性检验（ev.res.stats.multiple） | complete | 23013 | 10843 |  |
| 评估方差分解、多宇宙分析与稳健推断（ev.res.stats.variance） | complete | 31089 | 15805 |  |

### 可复现性与实验管理（ev.res.repro）

- 主题导论：完成（6632 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 随机性、种子与确定性（ev.res.repro.determinism） | complete | 16041 | 7423 |  |
| 配置、版本控制与数据快照（ev.res.repro.config） | complete | 18767 | 9513 |  |
| 实验追踪、运行台账与超参搜索（ev.res.repro.tracking） | complete | 17933 | 8780 |  |
| 可复现性危机、产物打包与制度改进（ev.res.repro.crisis） | complete | 19247 | 9821 |  |
| 可复现性审计、确定性推理与能耗核算（ev.res.repro.audit） | complete | 24095 | 10542 |  |

### 论文、模型卡、数据卡与开源（ev.res.artifact）

- 主题导论：完成（5135 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 论文结构与可审计报告（ev.res.artifact.paper） | complete | 11493 | 5517 |  |
| 模型卡：用途、性能、偏差与局限（ev.res.artifact.model） | complete | 11418 | 5569 |  |
| 数据卡与数据集文档（ev.res.artifact.data） | complete | 11646 | 5284 |  |
| 开源许可、发布策略与供应链（ev.res.artifact.open） | complete | 11934 | 5948 |  |

### 文献阅读、综述与证据分级（ev.res.literature）

- 主题导论：完成（9496 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 检索策略、纳排标准与可复现筛选（ev.res.literature.search） | complete | 17926 | 10138 |  |
| 批判性阅读与证据分级（ev.res.literature.appraisal） | complete | 17664 | 9524 |  |
| 证据综合、元分析与异质性（ev.res.literature.synthesis） | complete | 19261 | 9066 |  |
| 三遍阅读法、笔记与 LLM 辅助综述（ev.res.literature.read） | complete | 16596 | 9055 |  |

### 小规模实验与规模化外推（ev.res.scaling）

- 主题导论：完成（8664 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 缩放律：幂律、拟合与外推（ev.res.scaling.laws） | complete | 13213 | 7066 |  |
| 计算最优与数据受限训练（ev.res.scaling.compute） | complete | 17238 | 8214 |  |
| 涌现能力争议与指标伪影（ev.res.scaling.emergent） | complete | 11570 | 6974 |  |
| 代理指标、排名稳定性与外推误差（ev.res.scaling.proxy） | complete | 14610 | 7849 |  |
| 推理/测试时扩展、能力预测与外推不确定性（ev.res.scaling.forecast） | complete | 19663 | 10678 |  |

### 研究伦理、许可与审稿（ev.res.ethics）

- 主题导论：完成（9034 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 人类受试者、IRB 与知情同意（ev.res.ethics.human） | complete | 11498 | 6292 |  |
| 数据许可、版权与数据集来源（ev.res.ethics.data） | complete | 11999 | 6006 |  |
| 双重用途、安全审查与发布风险（ev.res.ethics.dualuse） | complete | 11480 | 6057 |  |
| 署名、利益冲突与同行评审伦理（ev.res.ethics.review） | complete | 11500 | 5882 |  |

### AI 驱动的科研自动化与自动发现（ev.res.automation）

- 主题导论：完成（9937 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 研究代理基准：ML 工程与科学发现（ev.res.automation.benchmarks） | complete | 11608 | 5261 |  |
| 端到端发现系统：从假设到实验闭环（ev.res.automation.end2end） | complete | 11588 | 5336 |  |
| 假设生成、想法评估与新颖性（ev.res.automation.hypothesis） | complete | 11586 | 5523 |  |
| 验证、复现与科学可信度（ev.res.automation.verification） | complete | 11855 | 4728 |  |
| 人类监督、披露与责任（ev.res.automation.governance） | complete | 11552 | 5158 |  |

### 元科学、泄漏与科研诚信（ev.res.integrity）

- 主题导论：完成（4999 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 数据泄漏、基准污染与检测（ev.res.integrity.leakage） | complete | 11564 | 5569 |  |
| 可疑研究实践、选择性报告与发表偏倚（ev.res.integrity.qrp） | complete | 11486 | 5144 |  |
| 论文工厂、引用幻觉与撤稿（ev.res.integrity.misconduct） | complete | 11519 | 6447 |  |
| 同行评审危机与 LLM 辅助审稿（ev.res.integrity.peerreview） | complete | 11630 | 6278 |  |


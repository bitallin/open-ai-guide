# 数学与 AI 基础理论研究员职业指南 · 调研日志

- 调研/更新日期：2026-12-27
- 范围：岗位全景、能力模型、学习体系、面试体系、知识缺口补齐、`foundations` 路径升级与站点集成。
- 样本：OpenAI / Anthropic / Google DeepMind / NVIDIA / Cohere / Thinking Machines / Salesforce / Amazon / 上海人工智能实验室 / 字节跳动（Seed 等）的官方招聘 API、页面或接口，共 32 条 A 级证据。
- 原始整理（不纳入版本控制）：`output/research/mathai/`（OpenAI、Anthropic、Cohere、Thinking Machines、上海 AI Lab 等接口原始 JSON 与抓取脚本）。

## 1. 调研方法与证据分级

1. 通过官方招聘 ATS/页面 API 拉取原始岗位（Ashby、Greenhouse、Google Careers、Workday CXS、Amazon Jobs、上海 AI Lab `api/getJobList`、字节招聘接口/页面；WebSearch 在本次环境不可用/返回空，因此改用官方接口与页面直取），逐条复核职责、要求与组织；未用第三方招聘聚合页或搜索摘要替代一手证据。
2. 将岗位按“工作对象—可交付证据”拆解：数学定义/证明、泛化/优化/动力学、生成/扩散/推理理论、scaling/RL 后训练、因果/机制设计/社会选择、评估统计/心理测量、对齐/可监控/可解释性、形式化/AI4Math、研究工艺/审计。
3. 与 1944–2026 经典/同行评议论文、预印本、官方技术报告/文档、课程与标准交叉校验；区分行业通用能力与公司/团队特定条件（如地点、PhD/年限、发表偏好、团队方向、招聘窗口）。
4. 证据分级：A 级=官方招聘页/ATS/接口可读到具体职责与条件；B 级=官方目录可见岗位名或方向但未读到稳定逐岗正文（本次未把 B 级纳入 A 级计数）；第三方摘要/薪资传闻不用于行业硬门槛。
5. 限制：样本时间窗口为 2026-12 快照；部分岗位偏算法工程/对齐工程/评估工程/系统而不纯理论，部分为研究科学家/新近博士/资深岗混合；中国岗位（上海 AI Lab、字节）与欧美岗位并存但语言/级别/组织差异大，不能把任一公司的年限/学历/论文标签外推为行业统一标准。

## 2. 32 条 A 级官方岗位证据

| ID | 组织 | 岗位 | 等级 | 官方 URL | 可核验信号 | 特定条件/解释 |
| --- | --- | --- | --- | --- | --- | --- |
| J-MAI-01 | OpenAI | Research Scientist | A | https://jobs.ashbyhq.com/openai/5f0c6579-0bfb-4a06-8a43-1dd371499e10 | 通用研究科学家要求发现简洁、可泛化的新思想，能独立提出并推进长期研究议程，以第一作者论文/项目证明原创性。 | 不是纯理论岗，但把“可泛化的新思想+自主研究议程”作为核心；适合作为理论转化为研究问题/项目的通用基线。 |
| J-MAI-02 | OpenAI | Researcher, Alignment | A | https://jobs.ashbyhq.com/openai/941bad28-7abe-43c7-b20a-2bc7e5b3c6e8 | 对齐研究要求在对齐随能力扩展的假设下设计方法，并在对抗/高风险场景中量化风险、保持人类监督与控制。 | 对齐团队偏研究与工程结合；理论贡献需能形式化风险/监督假设并给出可检验评估，不是纯哲学讨论。 |
| J-MAI-03 | OpenAI | Researcher, Alignment CoT Monitorability | A | https://jobs.ashbyhq.com/openai/82492010-ea96-449d-9949-b726b1a22616 | 研究思维链何时/是否可监控、训练机制如何影响可监控性、如何测量与改进监控，用于大规模 RL/安全监控。 | 需要把“可监控性”操作化为度量/预测，连接模型行为、训练动力学与统计效度；强调实证 ML 与 alignment/interpretability 交叉。 |
| J-MAI-04 | OpenAI | Researcher, Recursive Self-Improvement Safety | A | https://jobs.ashbyhq.com/openai/5a9e68f6-30b5-40c0-aa8c-c822c59140d0 | 针对加速 AI 发展的极端风险做测量、预测与缓解，需在不确定/未来风险下做战略判断与可执行研究。 | 岗位偏 Preparedness 风险测量/缓解，不是纯数学，但要求把模糊风险形式化为可测指标并跨团队协调。 |
| J-MAI-05 | Anthropic | Research Scientist, Interpretability | A | https://job-boards.greenhouse.io/anthropic/jobs/4980427008 | 逆向工程神经网络参数到算法/特征（superposition、circuits、features），设计 toy 到大规模实验并验证可解释性方法。 | 机制可解释性偏实验+理论；要求数学框架/因果干预与大规模实验判断，而非纯哲学或只做可视化。 |
| J-MAI-06 | Anthropic | Research Engineer / Scientist, Alignment | A | https://job-boards.greenhouse.io/anthropic/jobs/4631822008 | 研究可扩展监督、对齐失败的机制与缓解，设计严谨实验理解并引导强模型行为。 | 偏 Alignment Science 实验研究，理论岗位需提供形式化风险模型、评测识别假设与不可行性边界。 |
| J-MAI-07 | Anthropic | Research Engineer / Scientist, Pretraining Alignment | A | https://job-boards.greenhouse.io/anthropic/jobs/5506000008 | 研究预训练数据过滤/数据配比、预训练如何影响对齐泛化、预训练期对齐/安全评估与更安全架构。 | 把对齐理论前移到预训练尺度；需要统计估计、数据/训练动力学与评估方法，而非只做后训练。 |
| J-MAI-08 | Anthropic | Research Engineer, RL Scaling Science | A | https://job-boards.greenhouse.io/anthropic/jobs/5264619008 | 研究 RL 随模型规模、计算与任务跨度扩展的行为，严谨推理数据“支持/不支持什么”，将稳健结论转化为训练配方。 | 边界研究—工程岗；要求实验设计/统计推断与机制假设，避免把单次规模曲线外推。 |
| J-MAI-09 | Google DeepMind | Frontier AI Safety and Alignment Research Scientist | A | https://www.google.com/about/careers/applications/jobs/results/83811612032410310-frontier-ai-safety-and-alignment-research-scientist-deepmind | 从数学表述到前沿架构验证做基础/实证安全研究，在 NeurIPS/ICLR/ICML/AISTATS/COLT/ALT/STOC/FOCS 等发表，识别新失效模式并设计干预。 | 明确要求“mathematical formulation + empirical validation”，理论会议（COLT/STOC/FOCS/ALT）与 ML 会议并重，适合本岗位混合型画像。 |
| J-MAI-10 | Google DeepMind | Research Scientist, Multi-Agent Safety and Alignment | A | https://www.google.com/about/careers/applications/jobs/results/107777197757866694-research-scientist-multiagent-safety-and-alignment-deepmind | 用多智能体实验、社会困境、合作 AI 基准与经验机制设计研究规范/激励/协议如何改变合谋、冲突与协调，并把治理概念转为可检验假设。 | 要求机制设计/经济学与多智能体实验结合；理论岗位需懂均衡/激励/偏好聚合与实验效度，而不是只做多 Agent 工程。 |
| J-MAI-11 | Google DeepMind | Research Scientist, AI Alignment | A | https://www.google.com/about/careers/applications/jobs/results/77598313699779270-research-scientist-ai-alignment-deepmind | 研究人类对齐方法（Constitutional AI、RLHF、SFT）、模型规格/治理与评估，把对齐方法纳入生产模型；与认知科学/法律/政策跨学科合作。 | 偏实证对齐与模型治理；理论能力体现在把“对齐/规范”形式化为可测假设与评估，而不是只调 RLHF 超参。 |
| J-MAI-12 | Google DeepMind | Senior Research Scientist | A | https://www.google.com/about/careers/applications/jobs/results/133253380389642950-senior-research-scientist-deepmind | 要求 STEM 博士/研究经验、独立研究议程、同行评议/预印本，以及大规模 ML/算法研究能力；职责包括新训练方法、长程推理/记忆与训练基础设施。 | 通用 DeepMind RS 样本，说明顶级实验室对“原创研究议程+实证/理论严谨+规模”的综合要求；具体团队方向可变，不当作纯理论硬门槛。 |
| J-MAI-13 | NVIDIA | Senior Research Scientist, Fundamental Generative AI | A | https://nvidia.wd5.myworkdayjobs.com/NVIDIAExternalCareerSite/job/US-CA-Santa-Clara/Senior-Research-Scientist--Fundamental-Generative-AI_JR2013039 | 基础生成式 AI 研究：强数学基础、能分析/开发新模型，通晓生成 AI 理论与实践，发表顶级论文，并把技术转给产品团队。 | 偏生成模型/科学应用（分子、蛋白、RNA），但明确把“strong mathematical foundation + novel model analysis”列为核心。 |
| J-MAI-14 | NVIDIA | Research Scientist, Fundamental Generative AI (New College Grad 2026) | A | https://nvidia.wd5.myworkdayjobs.com/NVIDIAExternalCareerSite/job/US-CA-Santa-Clara/Research-Scientist--Fundamental-Generative-AI---New-College-Grad-2026_JR2012698 | 校招研究科学家同样要求生成 AI 理论/实践知识、数学基础、原型/框架能力与原创研究记录。 | 说明“数学基础+生成理论”不仅限于资深岗；校招门槛侧重博士训练/论文潜力与动手验证，不是要求已有独立经费/团队。 |
| J-MAI-15 | NVIDIA | Senior Deep Learning Researcher, Diffusion | A | https://nvidia.wd5.myworkdayjobs.com/NVIDIAExternalCareerSite/job/Israel-Tel-Aviv/Senior-Deep-Learning-Researcher--Diffusion_JR2013876 | 扩散/多模态生成研究：发明新技术、结合扩散与 LLM、发表 NeurIPS/ICLR/CVPR 级工作，并考虑大规模部署。 | 生成理论在工业研究的应用样本；要求生成机制/采样/多模态理解，不只是分类/预测建模。 |
| J-MAI-16 | NVIDIA | Senior Research Scientist, LLM and Foundation Models | A | https://nvidia.wd5.myworkdayjobs.com/NVIDIAExternalCareerSite/job/US-MA-Westford/Senior-Research-Scientist--LLM-and-Foundation-Models_JR2031869 | LLM/基础模型研究：理论/实践、顶级会议发表、原型与团队协作；2+ 年研究经验。 | 通用 LLM 研究画像；强调 theory+practice 统一及研究产出可验证，不单是理论推导。 |
| J-MAI-17 | Cohere | Senior Research Scientist, Model Evaluation | A | https://jobs.ashbyhq.com/cohere/830c613b-d4bf-4673-ab33-46ccc12cc415 | 设计评测方法/基准、训练 LLM 评委、改进数据合成与评估效率，把模型反馈转为可信、可复现的评估。 | 评估理论/统计能力在产业岗位的直接需求：指标效度、LLM-judge、可复现与证据可信度。 |
| J-MAI-18 | Cohere | Member of Technical Staff - Post-Training (RL & Generalization) | A | https://jobs.ashbyhq.com/cohere/8a73f59d-41b7-42ed-8cc8-99afa0a2ba5f | 研究 RL 后训练（RLHF/RLVR）与 OOD 泛化，设计环境/课程/正则与留出评测，判断模型真正学到技能还是拟合训练任务。 | “泛化/技能 vs 拟合训练任务”正是统计学习/因果识别问题；需要理论驱动的留出/对照设计。 |
| J-MAI-19 | Thinking Machines | Research, Finetuning Science | A | https://jobs.ashbyhq.com/ThinkingMachines/0a71cb88-068b-4ac6-9912-e498c49b1343 | 研究微调/后训练科学（LoRA/PEFT、稳定性、效率与可靠性），全栈理解 RL，把发现转为训练默认值与公开配方。 | 应用研究岗，要求实验/机制严谨与可复现；理论角色可贡献参数化/优化/泛化分析。 |
| J-MAI-20 | Thinking Machines | Research, RL Scaling | A | https://jobs.ashbyhq.com/ThinkingMachines/0871bc29-7ca0-4906-a674-7b32527617ab | 扩展前沿 RL：异步 RL 算法/系统权衡、长时程、rollout 吞吐与成本的数量级推理，设计与基础设施联合优化。 | 要求对 RL 算法/系统做定量判断（不仅是理论证明），理论岗位需理解假设在异步/低精度/大规模下如何变化。 |
| J-MAI-21 | Salesforce | Research Scientist - Salesforce AI Research | A | https://salesforce.wd12.myworkdayjobs.com/External_Career_Site/job/California---Palo-Alto/Research-Scientist---Salesforce-AI-Research_JR365307-1 | 企业级前沿研究（推理/模拟环境/基础模型），把研究从原型推进到生产，要求发表与产品/客户验证；该岗限前实习生。 | 应用型研究科学家样本；说明理论需落到可验证产品/系统，且招聘渠道/组织约束属于公司特定条件，不是行业通用门槛。 |
| J-MAI-22 | Amazon | Applied & Research Scientist - Safe Autonomy Frontiers (SAF) Lab | A | https://www.amazon.jobs/en/jobs/10585615/applied-research-scientist-safe-autonomy-frontiers-saf-lab-safe-autonomy-frontiers-saf-lab | 从形式基础（control barrier function 理论、约束/安全 RL、分层安全过滤）到硬件验证，识别理论与实践差距并推动下一轮研究。 | 控制/安全理论岗位样本；要求“formal foundations→learning/perception integration→hardware validation”，体现形式化与实证闭环。 |
| J-MAI-23 | Amazon | Principal Research Scientist, Amazon Connect | A | https://www.amazon.jobs/en/jobs/10498973/principal-research-scientist-amazon-connect | 运筹/应用数学科学方向：组合优化、排队论、随机建模、预测，从研究议程到生产系统；要求量化博士/资深研究记录。 | 运筹/应用概率邻近样本，说明数学理论在工业界常以决策/优化/随机建模形式出现，不等于纯 AI 理论岗。 |
| J-MAI-24 | 上海人工智能实验室 | 【校招】数学研究级推理青年研究员 | A | https://www.shlab.org.cn/joinus/detail/7714896286219372851?mode=campus | 数学研究级推理智能体的 RL/自进化、奖励/过程监督/结果校验、形式化证明与开放问题；要求数学基础/推理能力，形式化数学/Lean/定理证明优先。 | 国内顶级实验室的直接证据：把数学推理、形式化证明、过程验证与 RL 结合；偏算法研发，但数学/证明能力是核心门槛。 |
| J-MAI-25 | 上海人工智能实验室 | 【高阶岗位】长程推理青年/资深科学家 | A | https://www.shlab.org.cn/joinus/detail/7675650537387952410?mode=social | 长程推理与智能体 RL：稀疏奖励、信用分配、探索效率、训练稳定性、验证器与环境生成；要求数学/统计/CS 博士与系统研究能力。 | 把 RL 理论（信用分配/稀疏奖励/验证器）落到长轨迹系统，体现理论—系统接口与资深研究要求。 |
| J-MAI-26 | 上海人工智能实验室 | AI for Physics 青年研究员 | A | https://www.shlab.org.cn/joinus/detail/7717122434218592538?mode=social | AI 驱动理论发现：数学公式/隐藏机制发现、符号推理、数学建模、形式化验证、AI Scientist 与科学基准；数学/物理/CS 博士，形式化证明/Lean 优先。 | AI for Science 理论岗位样本；强调从数据拟合走向机制/理论发现与形式化验证，与本岗位“可验证结论”高度一致。 |
| J-MAI-27 | 上海人工智能实验室 | 大模型可解释性青年科学家/青年研究员 | A | https://www.shlab.org.cn/joinus/detail/7673413416513718578?mode=social | 模型可解释性、表示学习、机制分析、评估/鲁棒性；要求 Transformer/LLM 原理、实验设计、表示/激活干预/探测等方法。 | 可解释性/表示理论邻近岗位；需要数学建模与实验严谨，但不等于本岗位全部（本岗位更广，含学习理论/因果/博弈/形式化）。 |
| J-MAI-28 | ByteDance（字节跳动） | 应用研究员-因果推断与大模型应用 | A | https://jobs.bytedance.com/experienced/position/7533454254960806152/detail | 因果推断/实验设计方法研究，与 LLM Agent、AB 实验结合支持业务决策，优化统计方法计算/存储并指导实践。 | 因果推断在工业研究中的直接岗位；要求识别假设、实验设计、可扩展统计计算与业务沟通。 |
| J-MAI-29 | ByteDance Seed | 大语言模型预训练算法工程师 - Seed Model | A | https://jobs.bytedance.com/experienced/position/7314654316882528538/detail | 预训练/持续学习、数据科学、scaling 机制与最优化；明确写“解读模型的优化动态，用数学物理和实验科学破解训练不确定性难题”。 | 国内大模型团队把“优化动力学+数学物理+实验科学”列为预训练核心方向，是理论能力直接进入训练研究的强证据。 |
| J-MAI-30 | ByteDance Seed | 大模型评测算法工程师 - Seed Model | A | https://jobs.bytedance.com/experienced/position/7491557157738760455/detail | 研究预训练/后训练内在一致性、跨阶段性能预测、基于模型内在机制的评测标准、Benchmark 与 Red Teaming。 | 评测理论/可解释性交叉；需要统计/机制建模与评测效度，不只是跑榜单。 |
| J-MAI-31 | ByteDance Seed | 大模型安全与对齐研究工程师 - Seed Model | A | https://jobs.bytedance.com/experienced/position/7696043459627272501/detail | 安全/对齐训练、可扩展监督、Agent 安全与可控性、红队/监控、失效机制研究；要求把真实失败转为可复现实验并用对照/消融归因。 | 安全/对齐研究的实验—机制闭环；理论岗位可贡献偏好/激励、可监控性、因果归因与评估假设。 |
| J-MAI-32 | 上海人工智能实验室 | 【高阶岗位】大模型评测青年/资深科学家 | A | https://www.shlab.org.cn/joinus/detail/7698270904602085674?mode=social | 大模型评测技术/框架、学科评测数据集、能力边界分析、自动/专家/模型辅助评测；要求博士+评测研究/顶刊顶会/开源影响力。 | 高阶评测科学家要求方法论与领域知识；说明评估已从“跑分”发展为有独立研究议程的岗位。 |

## 3. 从岗位证据到岗位模型（归纳，不是 JD 拼接）

- **理论必须落到可检验结论与决策**：多家岗位要求“数学表述 + 实证/大规模验证”（DeepMind Frontier Safety、NVIDIA Fundamental Generative AI、Anthropic RL Scaling Science、Thinking Machines RL Scaling、字节预训练/评测/安全）。岗位不是纯数学论文岗，也不是纯调参工，而是把假设/推导/界/反例与实验、评估、训练/安全决策连接。
- **白板能力与手算/证明是面试硬通货**：DeepMind/NVIDIA/Anthropic/OpenAI/上海 AI Lab/字节岗位反复出现“强数学基础、推导、概率/统计/优化/RL/生成/评估/形式化、解释为什么不支持某结论、严谨实验设计”。因此能力模型将“定义/假设/证明/反例/判别实验/证据审计”单列为研究工艺域，而非只列数学科目。
- **生成、推理与 RL 后训练成为交叉核心**：NVIDIA 生成式 AI/扩散/LLM 基础模型、OpenAI CoT Monitorability/RSI Safety、Anthropic Pretraining Alignment/RL Scaling Science、Thinking Machines RL Scaling、上海 AI Lab 数学推理/长程推理、字节预训练/对齐等，把扩散/score/flow、Transformer/ICL/scaling、test-time scaling、RLVR/可监控性推到岗位中心。
- **偏好/机制/社会选择进入对齐与多智能体**：DeepMind Multi-Agent Safety & Alignment 明确要求机制设计/社会困境/经验机制设计；2024–2026 代表性社会选择/LLM 机制设计/AI 对齐社会选择研究支撑新增 `fnd.math.game`；理论岗位需要均衡/激励/不可能性与可检验实验，而非只改奖励。
- **因果、实验与评估科学独立成岗**：Cohere Evaluation、字节因果推断/大模型评测、上海 AI Lab 评测科学家、DeepMind/Amazon 安全评测，要求识别假设、实验设计、统计不确定性、污染/复现/证据分级；仅靠 benchmark/单一分数不够。
- **形式化/AI4Math 是增长中的专门方向**：上海 AI Lab 数学研究级推理/AI for Physics 把形式化证明/Lean 定理证明列为优先；2025–2026 Lean/mathlib、神经证明器、自动形式化与 AI 生成数学危机/无可信检查器使“规格忠实性、信任基、审计”成为理论岗位的新基础能力。
- **公司/团队条件需与通用能力分开**：OpenAI/Google/Anthropic 的通用 RS 样本强调自主议程/发表/跨团队；NVIDIA 新近博士校招、Salesforce 前实习生限制、Amazon 运筹/安全控制、上海 AI Lab 校招/高阶岗、字节 Seed 各方向等具有公司/岗位特定门槛（地点、级别、发表偏好、实习/校招通道），指南只将其作为投递匹配与方向参考，不写成行业硬门槛。

## 4. 知识来源与新增（31 条来源）

本次在 `src/data/knowledge/sources.json` 新增 31 条来源（总数 1,704 → 1,735），覆盖博弈/机制设计/社会选择、Lean/形式化/AI4Math、学习动力学/特征学习/边缘稳定/μP/scaling 与统计物理：

`von-neumann-morgenstern-1944`, `nash-1950-equilibrium`, `myerson-1981-optimal-auction`, `gibbard-1973-manipulation`, `arrow-1951-social-choice`, `roughgarden-2016-agents`, `shapley-1953-value`, `mechanism-design-llm-2023`, `representative-social-choice-2024`, `llm-economist-2025`, `ai-alignment-social-choice-2026`, `strategic-intelligence-llm-2025`, `lean-2021`, `lean-mathlib-2020`, `leandojo-2023`, `leandojo-v2-2026`, `deepseek-prover-v2-2025`, `kimina-prover-2025`, `goedel-prover-2025`, `alphaproof-deepmind-2024`, `ai-for-mathematics-2026`, `crisis-ai-generated-mathematics-2026`, `no-free-checker-2026`, `mei-2018-mean-field`, `yang-hu-2021-feature`, `woodworth-2020-kernel`, `cohen-2021-edge`, `global-convergence-mup-2025`, `origin-edge-stability-2026`, `generalization-edge-stability-2026`, `stat-physics-dnn-2025`。

另有 3 个知识主题/12 个知识单元新增（见 `gap-audit.md`），同步 `foundations.json`、主题页、单元页、`storylines.json`、`paths.json` 与 `docs/theory/coverage.md`。

## 5. 证据边界与未覆盖问题

- 样本为 2026-12 官方招聘快照；岗位会关闭/变更，部分岗位名/职责可能随团队调整；未统计薪酬/录用率/职级比例，不据此设行业硬门槛。
- WebSearch 工具本次未返回可用结果；调研依赖官方接口/页面直取与公开论文/预印本/课程/文档，可能存在未纳入的岗位/方向（如部分高校教职、企业研究院、监管/政策机构、非英语岗位）。
- OpenAI/Anthropic 等美国岗位多为研究科学家/工程师混合、偏发表/项目影响；国内岗位（上海 AI Lab/字节）对形式化/数学推理/长程 RL/预训练动力学的明确要求已纳入，但两边职级/考核/资源差异未做同尺度比较。
- 2025–2026 预印本/技术报告证据等级低于同行评议/反复复现结论；来源条目保留年份与链接，正文/前沿页标注开放问题与证据边界。
- 本次不建设工程实战、运行代码或 Demo；涉及训练/评估/形式化的练习以推导、审计、判别实验设计与决策备忘录为主，不提供可执行工程交付。
- 部分理论方向（如有限宽度特征学习的严格理论、多智能体 LLM 对齐机制、AI4Math 忠实性/评审制度）仍在快速变化，本指南以“条件性判断/开放问题/季度更新”表达，不宣称定论。

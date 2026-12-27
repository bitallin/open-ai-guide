# 具身智能算法工程师职业指南 · 调研日志

- 调研/更新日期：2026-12-27
- 范围：岗位全景、能力模型、学习体系、面试体系、知识缺口补齐与路径升级。
- 样本：6 家具身/人形与机器人基础模型公司的官方 ATS（Ashby/Greenhouse）岗位，共 30 条 A 级证据。
- 原始整理（不纳入版本控制）：`output/research/embodied/selected-jobs.txt` 与 `output/research/embodied/*.json`。

## 1. 调研方法与证据分级

1. 通过官方招聘 ATS API 拉取原始岗位，逐条复核职责、要求与组织，而非使用第三方招聘聚合页/搜索摘要。
2. 将岗位按“工作对象—闭环环节—交付证据”拆解：任务/ODD、感知/三维、数据/采集、策略/模仿/生成式动作、RL/接触/腿足、VLA/基础模型、世界模型/规划、仿真/Sim-to-Real、实时/端侧、评估/物理安全/治理。
3. 与 2017–2026 同行评议论文、预印本、官方技术报告与官方文档交叉校验；区分行业通用能力与公司/团队特定条件。
4. 证据分级：A 级=官方招聘页/ATS 可读到具体职责；B 级=官方目录可见岗位名但未读到稳定正文；第三方摘要/薪资传闻不用于硬门槛。
5. 限制：样本聚焦美国具身/人形与机器人基础模型公司的公开岗位，时间窗口为 2026-12 快照；中国、欧洲、日本、学术界、监管机构与供应链岗位未纳入同规模样本。岗位标题/职责随团队与招聘窗口变化，不能外推为行业统一职级/学历/年限门槛。

## 2. 30 条 A 级官方岗位证据

| ID | 组织 | 岗位 | 等级 | 官方 URL | 可核验信号 | 特定条件/解释 |
| --- | --- | --- | --- | --- | --- | --- |
| J-EAI-01 | Physical Intelligence | Research Scientist | A | https://jobs.ashbyhq.com/physicalintelligence/f83ba447-2261-4832-95db-a2f88454e0ba | 要求机器学习与机器人研究记录、基础与实现能力，兼顾系统构建和概念/算法/理论推进。 | 偏研究科学家轨道，强调系统建设+基础理论，不是只跑工具的实验岗。 |
| J-EAI-02 | Physical Intelligence | Applied Researcher | A | https://jobs.ashbyhq.com/physicalintelligence/1a7a181f-c318-4e0b-9516-c7111b3e3968 | 在物理机器人上部署/调试学习策略，跨感知、策略、控制与硬件诊断失败，整理数据/测试/采集并回传研究。 | Deployments 团队偏现场交付/全栈调试，要求实际机器人部署经验，不是纯理论研究。 |
| J-EAI-03 | Physical Intelligence | Controls Engineer | A | https://jobs.ashbyhq.com/physicalintelligence/c8f9e9aa-8801-4916-9b1f-2c0bd5f072f9 | 设计/实现 PID/LQR/MPC/逆动力学/前馈控制与实时回路，建物理/逆动力学模型并集成学习策略。 | 控制硬件相邻岗，不是纯算法研究；说明具身算法需懂控制/动力学接口。 |
| J-EAI-04 | Physical Intelligence | Robotics Software Engineer | A | https://jobs.ashbyhq.com/physicalintelligence/f6bee7a7-57ae-4ec1-9276-ae3bcbdc7327 | 低延迟传感器/执行器流水线、Linux/实时调度、性能剖析与确定性，支持模型/控制在严格延迟预算下运行。 | Runtime 系统岗，不设计模型；体现实时系统与延迟预算的必要性。 |
| J-EAI-05 | Physical Intelligence | ML Infra Engineer, Modeling | A | https://jobs.ashbyhq.com/physicalintelligence/96bf6ea8-fb8d-4a76-bec7-878a8c224cea | 扩展 JAX 训练/推理基础设施、分布式训练/检查点/调度与性能优化，支持研究快速迭代。 | Infra 相邻岗；具身模型规模需要训练系统，但不等同于策略算法。 |
| J-EAI-06 | 1X | AI Researcher — Robot Learning | A | https://jobs.ashbyhq.com/1x/a5ad1287-e0a0-471d-9a65-cc24c62b6664 | 端到端 RL 流水线（仿真训练—Sim-to-Real—部署），覆盖操作/运动、域随机化/奖励工程/世界模型/IL 与真机现场成功率。 | 偏 RL/运动团队；要求物理机器人 sim-to-real 与部署经验，而非只仿真。 |
| J-EAI-07 | 1X | AI Researcher | A | https://jobs.ashbyhq.com/1x/2d0f6eec-6e64-403f-baf7-330fe81b1473 | 围绕多模态生成世界模型、数据基础设施、ML Infra 与评估四支柱，强调从机器人经验/视频/合成数据预训练并在 NEO 上部署。 | 1X World Model Lab 综合研究岗；模型/数据/系统/评估四方向可选，强调规模化与落地。 |
| J-EAI-08 | 1X | AI Researcher — Perception | A | https://jobs.ashbyhq.com/1x/8065ae1f-697e-4b73-9ae2-cc55a5373991 | 负责机器人在位姿跟踪、三维场景重建、相机标定/同步/融合、位姿估计与感知评估，强调真机落地与几何视觉。 | 感知团队岗，偏几何/标定/多传感器；体现 3D 感知与状态估计是具身核心分支。 |
| J-EAI-09 | 1X | Researcher — Applied AI | A | https://jobs.ashbyhq.com/1x/0ac33259-1b12-447c-95a3-d2d0c6b1a996 | 把前沿模型/世界模型后训练到物理任务，定义数据采集/标注/评估，真机验证并构建可复用配方。 | Applied AI/应用研究岗；要求数据判断、诊断与硬件测试，不是只做新算法。 |
| J-EAI-10 | 1X | Simulation Engineer — Physics Modeling | A | https://jobs.ashbyhq.com/1x/bd7452e9-1f5a-4e49-b468-2ad98c20e2c3 | 提升接触/关节/执行器/传感建模保真度，系统辨识、随机化、测量 sim-to-real gap、优化物理/渲染吞吐与确定性。 | 仿真物理建模岗；体现 Sim-to-Real 需要物理/接触/时序建模，不只是加 DR。 |
| J-EAI-11 | 1X | Open Call — Research Engineer / Scientist | A | https://jobs.ashbyhq.com/1x/c1e085fa-16b5-4f5d-963b-52e20ee339a6 | 寻找在机器人/AI/控制/传感/材料等方向有深度与实证原型经验的人，要求从研究到产品/真实验证的记录。 | 开放人才入口/非固定路线；可作为资深/跨学科入口，不能当通用应届门槛。 |
| J-EAI-12 | Generalist | Research Scientist: Pretraining | A | https://jobs.ashbyhq.com/generalist/9871bd5a-6c1a-40b3-98cb-62d38b61a3fe | 大规模机器人基础模型预训练：Transformer/扩散架构、视觉/动作/状态/语言数据配比、scaling/消融、并行训练与数据策略。 | 偏大规模预训练/系统经验；要求多节点训练与大规模数据配比，不是单机小实验。 |
| J-EAI-13 | Generalist | Research Scientist: Post-Training | A | https://jobs.ashbyhq.com/generalist/f08058fd-3aaf-45e7-8240-28193f65b822 | 把预训练模型后训练为可部署系统：微调/RL/蒸馏/合成数据/课程、真机评估、延迟/稳定性与失败分析。 | 后训练/部署交叉岗；要求闭环与真机反馈，不是只刷离线指标。 |
| J-EAI-14 | Generalist | Software Engineer: Robotics Controls | A | https://jobs.ashbyhq.com/generalist/ebace75d-6896-45f5-a12c-3c0699c9d7a6 | 从底层固件到动作接口实现/测试实时控制系统，与 ML 协作把模型意图转为平滑、安全、响应动作。 | 控制工程岗；体现策略输出必须经过控制/安全接口，具身算法需理解其约束。 |
| J-EAI-15 | Generalist | Software Engineer, Simulation Infrastructure | A | https://jobs.ashbyhq.com/generalist/ada3a2c2-69f6-4e9e-a787-5ec9d9afb233 | 维护仿真基础设施：传感器/机器人时钟对齐、渲染/物理性能、场景生成、GPU 调度与可复现评估。 | 仿真基础设施岗；体现评估 harness/渲染/时间同步/并行调度是具身工程底座。 |
| J-EAI-16 | Generalist | Lead Robotics Engineer, Deployments | A | https://jobs.ashbyhq.com/generalist/eee7278e-29b8-406e-81b3-8bb2bcb76ec1 | 负责客户现场从试运行到稳定运营：定义成功标准、集成 API/工作流、真机调试、失败归因与团队管理。 | 部署负责人/管理岗；偏现场交付与团队，不是纯算法研究。 |
| J-EAI-17 | Generalist | Software Engineer, ML Data Infrastructure | A | https://jobs.ashbyhq.com/generalist/cf400821-47b3-48a5-b128-a3d27f10b614 | 建设 PB 级机器人数据摄取/自动标注/质量检查、时间对齐、视频存储/采样与数据溯源，支持训练与采集决策。 | 数据基础设施岗；体现机器人数据引擎是独立核心能力。 |
| J-EAI-18 | Figure AI | Helix AI Engineer, Video Pretraining | A | https://job-boards.greenhouse.io/figureai/jobs/4671703006 | 互联网视频+机器人数据预训练视频基础模型，学习时序/物体交互表征，支持感知/预测/控制；分布式训练与评估。 | 视频预训练方向；要求大规模视频/多模态训练，不要求机器人硬件部署经验。 |
| J-EAI-19 | Figure AI | Helix AI Engineer, Training Performance | A | https://job-boards.greenhouse.io/figureai/jobs/4705296006 | 优化 100B+ 模型/10 万+ GPU 训练性能、内核（Triton/CUDA）、通信/并行/检查点/数据加载与故障恢复。 | 训练性能/Infra 岗；是具身大模型训练系统分支，不是策略算法岗。 |
| J-EAI-20 | Figure AI | Reinforcement Learning Engineer, Whole Body Control | A | https://job-boards.greenhouse.io/figureai/jobs/4671442006 | 研发/部署/评估人形全身控制 RL：观测/动作/模型选择、Sim-to-Real、奖励/域随机化/课程、控制栈鲁棒性。 | RL 全身控制专向；要求腿足动力学/控制与真机部署，不是通用 RL benchmark。 |
| J-EAI-21 | Figure AI | State Estimation Engineer, Data Collection Systems | A | https://job-boards.greenhouse.io/figureai/jobs/4706280006 | 实时滤波与离线因子图/非线性优化融合多传感器，做人体/机器人运动学、标定与时空同步。 | 数据采集/状态估计工程岗；体现 teleop/数据采集对高精度状态估计与标定的依赖。 |
| J-EAI-22 | Apptronik | Robot Learning Engineer - Manipulation | A | https://boards.greenhouse.io/apptronik/jobs/6236582004?gh_jid=6236582004 | 部署学习式操作策略，做 RL 微调/蒸馏/交互式模仿（DAgger）、数据流水线、仿真—真机评估与低延迟执行。 | 操作策略后训练/部署岗；要求硬件部署与数据/评测，而非仅训练。 |
| J-EAI-23 | Apptronik | Robot Learning Engineer - Dexterous Manipulation | A | https://boards.greenhouse.io/apptronik/jobs/6281228004?gh_jid=6281228004 | 多指灵巧手控制/触觉融合/在手操作，RL/模仿策略、遥操作重定向、IsaacSim/MuJoCo/Drake 仿真与真机调试。 | 灵巧操作专向；要求高自由度手、触觉与硬件部署。 |
| J-EAI-24 | Apptronik | Research Engineer - Dexterous Sim-to-Real | A | https://boards.greenhouse.io/apptronik/jobs/6239438004?gh_jid=6239438004 | 肌腱驱动手的仿真抽象、系统辨识/参数估计、执行器/刚体标定与 Sim-to-Real 管线，支撑 RL 策略零/少样本迁移。 | 资深/Staff 仿真—现实专向；要求系统辨识与硬件实验，不是只调 DR。 |
| J-EAI-25 | Apptronik | Senior Perception Learning Engineer | A | https://boards.greenhouse.io/apptronik/jobs/6225394004?gh_jid=6225394004 | 检测/跟踪/分割/位姿/3D 场景理解、多传感器融合、合成/真实数据、边缘延迟/量化与安全相关感知。 | 感知学习/部署岗；要求边缘优化与安全测试，不只离线精度。 |
| J-EAI-26 | Apptronik | Robotics Engineer - Humanoid Sim-to-Real | A | https://boards.greenhouse.io/apptronik/jobs/6304941004?gh_jid=6304941004 | 刚体动力学/运动学/接触/执行器建模、硬件—仿真配对实验、系统辨识、频域/控制分析与可复现工具。 | 仿真/系统辨识工程岗；对物理建模与实验设计要求高。 |
| J-EAI-27 | Apptronik | Staff Robotics Engineer - Humanoid Controls | A | https://boards.greenhouse.io/apptronik/jobs/6280772004?gh_jid=6280772004 | 全身控制（WBC/OSC/QP/MPC）与学习式手/移动操作/遥操作，从仿真到硬件 bring-up、安全与性能验证。 | 资深控制架构岗；要求 WBC/学习控制经验与硬件落地。 |
| J-EAI-28 | Agility Robotics | Senior AI Software Engineer, Reinforcement Learning | A | https://www.agilityrobotics.com/about/job-post?gh_jid=6127693004 | 训练/部署运动/操作/全身控制 RL，感知在环、仿真环境与评估/训练基础设施，真机部署与失败分析。 | AI Controls 团队；要求真实双足/四足部署经验，不是纯仿真。 |
| J-EAI-29 | Agility Robotics | AI Research Engineer III | A | https://www.agilityrobotics.com/about/job-post?gh_jid=6248674004 | 研发/测试模仿学习与 RL 方法、DiffusionPolicy 工具、机器人数据采集与真机测试，推动方法转生产。 | 偏研究/工程混合；要求机器人数据与硬件测试，不只是论文复现。 |
| J-EAI-30 | Agility Robotics | Senior AI Software Engineer, Perception | A | https://www.agilityrobotics.com/about/job-post?gh_jid=6210999004 | 面向非结构化/动态环境的安全感知：人检测/跟踪、传感器融合、嵌入式优化、验证与 MLOps。 | 安全关键感知岗；要求动态环境与嵌入式性能/验证。 |

## 3. 从岗位证据到岗位模型（归纳，不是 JD 拼接）

- **闭环交付而非单点模型**：多家岗位要求部署/调试学习策略、跨感知/策略/控制/硬件诊断失败，并把真实现场失败回传研究；因此模型将“任务/ODD、数据、策略/控制、Sim-to-Real、评测/安全”放在同一闭环。
- **接触/硬件/实时是共同边界**：VLA/生成式动作与真实执行器、延迟、接触力/滑移、安全层耦合；算法岗需要理解控制/动力学接口、实时流水线与延迟预算。
- **数据与评测是核心资产**：遥操作/示范采集、数据质量/重定向、真机/现场评估、失败回灌与安全案例在多条岗位中反复出现。
- **研究型与部署型分工不同**：Research Scientist 强调基础/算法/系统推进；Applied/Deployment 强调真机落地、集成、现场可靠性与工程调试；Controls/Robotics SWE 提供控制与实时底座。指南将二者纳入同一能力谱系，并以 L1–L4 区分责任，而不是把某一公司岗位当作行业标准。
- **安全与治理不是附加项**：现场部署/人机共享/长程自主要求运行时安全、故障恢复、监测、回滚与残余风险披露。

## 4. 知识来源与新增（32 条）

本次在 `src/data/knowledge/sources.json` 新增 32 条来源（总数 1,672 → 1,704），覆盖机器人学习/操作基准、仿真器文档、生成式动作/VLA、Sim-to-Real/腿足/全身控制、触觉/灵巧、世界模型、具身评测与安全：

`3dgs-2023`, `act-2023`, `bi-touch-2023`, `calvin-2021`, `domain-randomization-2017`, `dust3r-2024`, `embodiment-gap-2026`, `hierarchical-dexterous-2026`, `household-hazards-vla-2026`, `humanoid-loco-manipulation-2025`, `humanoid-self-evolution-2026`, `isaac-gym-2021`, `isaac-lab-docs`, `learning-to-walk-2021`, `lerobot-docs`, `libero-2023`, `maniskill3-2024`, `metaworld-2019`, `mia-vla-bench-2026`, `mujoco-docs`, `octo-2024`, `rlbench-2019`, `robocat-2023`, `robomimic-2021`, `robots-need-more-2026`, `rubiks-cube-2019`, `silent-failures-physical-ai-2026`, `tactile-robot-learning-2026`, `vggt-2025`, `visual-world-roadmap-2025`, `vla-posttraining-survey-2025`, `whole-body-mpc-2023`。

另有 12 个知识单元回补/新增（见 `gap-audit.md`），同步 `core.json`、`eval.json` 与主题/单元页面。

## 5. 证据边界与未覆盖问题

- 无中国/欧洲/日本/学术界/监管岗位同规模样本；无薪酬/职级/签证/招聘通过率统计，不据此设行业硬门槛。
- 2026-12 的 ATS 快照可能变化；部分公司岗位数量有限（3–6 条），不代表公司全部团队。
- 未做真实机器人实验/遥操作/真机对照；工程实践、代码与 Demo 不在本次建设范围内。
- “具身安全/人机协作”目前以公开论文、标准、公司材料与工程推理为主，缺少跨公司统一岗位样本，需持续观察。
- 新增 2026 预印本/报告的证据等级低于同行评议论文，已在来源条目保留年份与链接，使用时应区分预印本与正式发表/反复复现的结论。

## 6. 国内岗位补充核查（B 级，未纳入 A 级计数）

- 2026-12-27 通过 WebFetch 访问宇树科技官方招聘页 `https://www.unitree.com/careers`，可见岗位标题：具身智能算法工程师、具身智能软件工程师、具身数据评估工程师、深度强化学习算法工程师、AI 算法工程师（大模型），以及数据管线/ AI Infra 等相邻岗位；官方职位详情页为动态前端，WebFetch 返回首页导航而非岗位正文，因此只作为 **B 级目录证据**，不写入 30 条 A 级证据，也不据此推断国内统一职级/年限要求。
- 国内其他公司（如智元机器人等）官网招聘入口本次未取得稳定的官方岗位正文（`agibot.com/join` 返回 404）；本环境 WebSearch 工具未返回实时结果，未用第三方转载/搜索摘要替代官方证据。
- 结论：本指南的 30 条 A 级岗位证据仍为美国 6 家具身/人形与机器人基础模型公司样本；国内官方目录与招聘方向作为后续季度补充调查项，已如实列入剩余缺口，而非把 B 级标题伪装成完整 JD。

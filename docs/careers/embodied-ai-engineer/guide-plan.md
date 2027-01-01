# 具身智能算法工程师岗位指南 · 课程设计与执行计划

- 开始日期：2026-12-31
- 状态：**建设中**（目标 10 篇 / 30 章 / 100 页）
- 依据：`docs/design/32-embodied-ai-engineer-career-guide.md`、`docs/design/34-guide-system.md`、`src/data/careers/embodied-*.json` 与 `src/data/knowledge/`。
- 参考体验：单页一个核心问题、连续阅读、少即是多；以虚构的 **Tern Robotics / Project Harbor** 贯穿案例，把任务、感知、数据、策略、控制、部署与安全连成一条闭环。

## 1. 逆向教学设计

**终局能力**：面对一台真实机器人、一个模糊任务与不完整的现场数据，能够定义可检验的任务规格，建立感知—策略—控制—安全的闭环，设计数据采集与训练/仿真方案，把延迟、接触和分布偏移纳入工程预算，并用可复现的统计证据支持发布、回滚或继续研究。

1. **具身建模（S0）**：任务/ODD、POMDP、坐标与时间接口、运动学/动力学/接触、经典控制与 WBC。
2. **空间感知（S0–S1）**：相机模型、标定、深度/位姿/重建、VIO/SLAM、多传感器同步、地图与开放词汇语义。
3. **数据与模仿（S1）**：遥操作、数据引擎、跨形态动作空间、数据飞轮、BC/DAgger、扩散策略、ACT/动作块、流匹配、离线 RL。
4. **RL 与物理控制（S1–S2）**：奖励/课程、PPO/SAC 与并行仿真、腿足平衡、LIPM/ZMP、全身控制、RL/MPC/WBC 混合、抓取、触觉、接触丰富操作与安全探索。
5. **VLA 与基础模型（S2–S3）**：架构与动作专家、动作表示、多模态条件、视频/机器人预训练、SFT/LoRA/蒸馏、遗忘、具身推理、开放世界泛化、形态差距与选型。
6. **世界模型与自主（S3–S4）**：动作条件预测、潜空间/视频世界模型、MPC/MPPI、模型误差、TAMP、导航与长程记忆。
7. **Sim-to-Real 与部署（S4–S5）**：仿真器、系统辨识、域随机化、保真度验证、延迟/抖动、量化/蒸馏、运行时降级、边云架构。
8. **评估、安全与规模化（S5–S7）**：基准与统计功效、真机/现场评估、泛化与安全评测、失败归因、CBF/安全过滤、运行时授权、人机协作、安全案例、机队运营与发布治理。
9. **前沿与表达**：10 个前沿专题（5 页覆盖）、3 页面试、2 个综合挑战与职业成长。

## 2. 全书结构

| 篇 | 章 | 页数 | 能力阶段 |
| --- | --- | ---: | --- |
| 1 入门 · 岗位、闭环与阅读地图 | 认识这个岗位；演进主线与阅读地图 | 5 | 定位与阅读 |
| 2 具身建模基础：几何、运动学、动力学与控制 | 任务、观测与闭环；空间几何与运动学；动力学、执行器与接触；经典控制、MPC 与全身控制 | 11 | S0–S1（C01–C07） |
| 3 三维感知、状态估计与场景理解 | 相机模型与几何视觉；深度、位姿与三维表示；状态估计、SLAM 与语义场景 | 10 | S1（C08–C13） |
| 4 机器人数据、示范学习与生成式策略 | 数据引擎与跨形态；从行为克隆到生成式动作；离线 RL 与动作生成进阶 | 10 | S1–S2（C14–C20） |
| 5 强化学习、运动控制与灵巧操作 | 机器人 RL 与并行仿真；腿足运动与全身控制；灵巧操作与触觉 | 11 | S2（C21–C27） |
| 6 VLA 与具身基础模型 | 架构与动作表示；预训练与后训练；泛化、缩放与选型 | 11 | S3（C28–C34） |
| 7 世界模型、规划与长程自主 | 世界模型；规划与模型预测控制；导航、记忆与长程执行 | 9 | S3–S4（C35–C40） |
| 8 仿真、Sim-to-Real 与实时部署 | 仿真、辨识与迁移；实时推理与端侧运行；工程实践与调试 | 10 | S4–S5（C41–C46） |
| 9 评估、物理安全、人机协作与规模化 | 评估与失败归因；物理安全与人机协作；发布、运营与规模化 | 12 | S5–S7（C47–C53） |
| 10 前沿、面试与综合挑战 | 研究前沿；面试体系；综合挑战与成长 | 11 | F1–F10、综合 |

逐页清单见下方。每页需满足：1 个 Insight、≥3 个 H2、至少 1 个 Warning/Compare、Reflection、Exercise、FurtherReading；正文 1100–2600 汉字；至少 2 个有效 atom。

## 3. 逐页清单

### 第 1 篇 · 入门 · 岗位、闭环与阅读地图（5 页）
先看清岗位对什么负责、物理闭环为何不同，再拿到整本书的阅读路线。

- **认识这个岗位**：`what-is-embodied-ai-engineer`、`a-day-in-embodied-engineering`
  - 什么才是具身智能算法工程师：岗位使命、五类交付物、与机器人控制/硬件/纯 VLM 的边界
  - 一天的工作：从现场失败到下一次训练：八步闭环：现场失败—定位—数据—训练—部署—证据
- **演进主线与阅读地图**：`embodied-ai-evolution`、`first-principles-physical-closed-loop`、`how-to-read-this-book`
  - 具身智能的五十年主线：从示教到基础模型：力控/示教、ROS、深度 RL、模仿学习、VLA 与世界模型：每阶段解决与遗留
  - 第一性原理：物理闭环里什么才叫“会做”：任务与 ODD、状态估计、策略、控制/接触、证据五段；误差为何累积
  - 如何读这本书：十条主线与四种读法：课程地图、先修、贯穿案例与顺序读/主题读/查阅方式

### 第 2 篇 · 具身建模基础：几何、运动学、动力学与控制（11 页）
把任务写成可检验的闭环问题，再把三维空间、运动、接触与控制说清楚。

- **任务、观测与闭环**：`task-odd-capability-spec`、`pomdp-belief-action-space`、`observation-action-time-interface`
  - 任务、ODD 与能力规格：先说什么叫成功：success/failure/takeover/safety、预算、不适用边界
  - POMDP 与动作空间：机器人“看见”什么、能“做”什么：信念状态、历史、动作空间、闭环分布偏移
  - 观测、动作与时间：一个时钟下的机器人：时间戳、坐标系、频率、噪声、延迟与接口契约
- **空间几何与运动学**：`so3-se3-coordinate-frames`、`forward-inverse-kinematics-jacobian`
  - 三维几何与 SE(3)：坐标系错了，后面全错：旋转表示、齐次变换、复合方向、坐标约定
  - 正逆运动学与雅可比：从关节角到末端速度：FK/IK、雅可比、阻尼最小二乘、奇异
- **动力学、执行器与接触**：`rigid-body-dynamics-floating-base`、`actuator-transmission-contact-model`、`friction-cone-grasp-force-closure`
  - 浮动基刚体动力学：为什么走得快不等于控得住：M(q)qdd+C+g+J^T F、惯性/科氏/重力、欠驱动
  - 执行器、传动与接触：模型里最容易“太干净”的部分：电机、减速器、回差、摩擦、延迟与接触模型
  - 摩擦锥与力闭合：抓得住靠的不是“夹得紧”：库仑摩擦锥、抓取矩阵、力闭合与 QP
- **经典控制、MPC 与全身控制**：`pid-impedance-admittance-control`、`lqr-mpc-constrained-qp`、`whole-body-control-task-priority`
  - PID、阻抗与导纳：为什么要“软”，什么时候必须硬：PD/PID、阻抗/导纳、力/位混合、稳定性与延迟
  - LQR、MPC 与约束 QP：预测比反应多走几步：LQR、有限时域、约束、滚动时域与 QP
  - 全身控制与任务优先级：手、脚、底盘如何分主次：WBC/QP、零空间、任务层级、接触与力约束

### 第 3 篇 · 三维感知、状态估计与场景理解（10 页）
机器人必须知道“在哪、看的是什么、能不能碰”，而且要知道自己有多不确定。

- **相机模型与几何视觉**：`camera-model-projectivity`、`epipolar-pnp-triangulation`、`multi-camera-hand-eye-calibration`
  - 相机模型与投影：像素如何对应三维点：针孔、内外参、畸变、投影与分辨率/视场权衡
  - 对极几何、PnP 与三角化：从两张图到 6D 位姿：对极约束、本质/基础矩阵、PnP、三角化与 RANSAC
  - 多相机与手眼标定：机器人怎样知道自己的手在哪：AX=XB、多相机外参、重投影/任务误差与标定漂移
- **深度、位姿与三维表示**：`depth-estimation-rgbd-lidar`、`six-dof-pose-estimation`、`point-cloud-tsdf-mesh-nerf-3dgs`
  - 深度、RGB-D 与 LiDAR：尺度从哪来：单目/双目/RGB-D/LiDAR、尺度、反光/透明/动态与不确定性
  - 6D 位姿估计：遮挡、对称与未见物体：对应、对称、精修、开放词汇与不确定性
  - 点云、TSDF、Mesh、NeRF 与 3DGS：表示决定能干什么：表示对比、内存、渲染与“重建→物理可交互”差距
- **状态估计、SLAM 与语义场景**：`imu-preintegration-vio-factor-graph`、`sensor-sync-fusion-uncertainty`、`occupancy-esdf-semantic-navigation-map`、`open-vocabulary-3d-perception`
  - IMU 预积分、VIO 与因子图：漂移从哪里来：预积分、视觉因子、BA、回环、退化与漂移
  - 多传感器时空同步与融合：35 ms 能毁掉什么：外参、时间偏移、滚动快门、协方差与延迟补偿
  - 占用、ESDF 与语义地图：导航需要什么地图：占用/ESDF/语义/动态地图、前沿与代价
  - 开放词汇三维感知：说“拿红色杯子”时模型在看什么：CLIP/开放词汇特征、三维融合、指代与未知拒绝

### 第 4 篇 · 机器人数据、示范学习与生成式策略（10 页）
策略上限被数据和动作表示共同决定；先建数据引擎，再理解模仿学习为什么会偏。

- **数据引擎与跨形态**：`teleoperation-retargeting-collection`、`robot-data-schema-quality-versioning`、`cross-embodiment-action-space`、`data-flywheel-active-collection`
  - 遥操作、重定向与采集协议：数据的第一公里：遥操作接口、运动学重定向、动作/TCP/频率与操作员偏差
  - 机器人数据的结构、质量与版本：episode schema、对齐、失败标注、标定版本、泄漏与可追溯
  - 跨形态动作空间与数据配方：关节/末端/token/动作块、归一化、形态条件与多源混合
  - 数据飞轮与主动采集：失败值多少钱：失败挖掘、主动学习、定向采集、仿真补充与回灌回归
- **从行为克隆到生成式动作**：`behavior-cloning-distribution-shift`、`dagger-interactive-imitation`、`diffusion-policy-action-generation`、`act-action-chunks-temporal-ensembling`
  - 行为克隆为什么会越走越偏：经验风险、复合误差 O(T²ε)、多峰动作与闭环偏移
  - DAgger 与交互式模仿：让专家修正“自己会犯的错”：数据聚合、no-regret 直觉、专家噪声、查询成本与人工接管
  - 扩散策略：为什么动作要“生成”而不是回归：多峰、条件去噪、DDPM/score、预测时域与推理成本
  - ACT 与动作块：16 步一起预测，是偷懒吗：动作块、ACT、时间集成、块内误差与延迟权衡
- **离线 RL 与动作生成进阶**：`flow-matching-action-head`、`offline-rl-robot-conservatism`
  - 流匹配动作头：更直的路径，更少的步数：条件向量场、流匹配目标、Rectified Flow、少步采样与 π0 风格动作专家
  - 离线 RL：数据之外的动作由谁负责：分布偏移、Q 外推、CQL/IQL/AWAC、支持约束与机器人适用边界

### 第 5 篇 · 强化学习、运动控制与灵巧操作（11 页）
RL 能超过示教，但只在奖励、仿真、接触与安全边界都被认真对待时。

- **机器人 RL 与并行仿真**：`robot-rl-mdp-reward-curriculum`、`ppo-sac-parallel-simulation`、`sim-curriculum-domain-randomization-rl`
  - 机器人 RL 的 MDP：奖励写对了，机器人才会“想”对：状态/动作/奖励、稀疏/稠密、终止、塑形、课程与安全惩罚
  - PPO、SAC 与并行仿真：为什么机器人 RL 要靠吞吐：on/off-policy、GAE/裁剪、熵、并行环境、归一化与随机种子
  - 课程、域随机化与安全探索：从“会”到“稳”：地形/负载课程、DR、终止条件、重启与真实安全
- **腿足运动与全身控制**：`legged-locomotion-gait-balance`、`lipm-zmp-capture-point`、`whole-body-loco-manipulation`、`rl-mpc-wbc-hybrid-control`
  - 腿足运动：平衡不是站住，而是不断修正：步态/相位、足端落点、PD 目标、观测、地形与奖励
  - LIPM、ZMP 与捕获点：为什么走快了会“刹不住”：线性倒立摆、ZMP、捕获点/DCM 与步行 MPC
  - 全身移动操作：脚、手、底盘共享一个平衡约束：质心动力学、接触调度、任务优先级与 loco-manipulation
  - RL + MPC + WBC：谁负责反应，谁负责保证：残差 RL、teacher-student、门控、安全过滤与延迟分工
- **灵巧操作与触觉**：`grasp-planning-dexterous-hand`、`tactile-force-slip-detection`、`contact-rich-manipulation-sim2real`、`constrained-rl-safe-exploration`
  - 抓取规划与灵巧手：接触越多，越不能靠开环：抓取质量、力闭合、多指自由度、协同与在手操作
  - 触觉、力与滑移：看不见的接触怎么感知：视触觉/压阻/电容、标定、时延、滑移检测与触觉表征
  - 接触丰富操作与 Sim-to-Real：把“刚好”变成“可复现”：接触模型、柔顺、随机化、残差学习、真机微调与评测
  - 约束 RL 与安全探索：别让机器人用错误方式成功：CMDP、Lagrangian、安全 critic、shielding 与 IL+RL

### 第 6 篇 · VLA 与具身基础模型（11 页）
从把 VLM 接到动作，到后训练、推理、泛化与跨形态：基础模型时代的能力与账单。

- **架构与动作表示**：`vla-architecture-action-expert`、`action-tokenization-continuous-generative`、`multimodal-conditioning-observation-history`
  - VLA 架构：把视觉—语言模型接到动作上：VLM 骨干、动作专家/头、融合、token 预算、联合/冻结与延迟
  - 动作表示：token、回归还是生成？：离散化、自回归、连续回归、扩散/流匹配、动作块与混合
  - 多视角、历史与本体条件：策略到底需要知道什么：相机/历史/指令/本体/触觉条件、 dropout 与观测充分性
- **预训练与后训练**：`robot-video-pretraining-cross-embodiment`、`vla-posttraining-finetune-distill`、`vla-posttraining-recipe-forgetting`、`embodied-reasoning-task-decomposition`
  - 机器人/视频预训练：没有动作标签能学到什么：视频/机器人/仿真/互联网数据、目标、跨形态与数据混合
  - VLA 后训练：SFT、LoRA、蒸馏怎么排：全参/LoRA、动作专家、SFT、蒸馏、DAgger/RL 与数据平衡
  - 后训练配方与灾难遗忘：新任务会了，旧能力丢了吗：遗忘、回放、正则、能力回退、配方与评测
  - 具身推理与任务分解：思考多久才值得：空间/物理推理、CoT 忠实性与延迟、子任务分解与高低层接口
- **泛化、缩放与选型**：`open-world-generalization`、`embodiment-gap-scaling-laws`、`vla-failure-recovery-long-horizon`、`vla-model-selection-evaluation`
  - 开放世界泛化：新杯子、新厨房、新指令：OOD 轴、覆盖与先验、增强、测试设计与缩放
  - 形态差距与缩放律：同一模型能开不同机器人吗：形态差距、动作归一化、形态条件、缩放律与负迁移
  - VLA 的失败恢复与长程执行：错了以后怎么办：失败检测、反思、重规划、记忆、恢复数据与人工接管
  - VLA 选型与评估：参数、吞吐与成功率怎么取舍：开源/闭源、基准/现场、延迟、适配成本与总拥有成本

### 第 7 篇 · 世界模型、规划与长程自主（9 页）
预测、规划、记忆与失败恢复：让机器人从“会动作”走向“会完成任务”。

- **世界模型**：`action-conditioned-world-model`、`latent-world-model-rssm-elbo`、`video-world-model-control-utility`
  - 动作条件世界模型：想象“如果我推一下”：动作条件、潜空间/像素、动力学、RSSM 与 ELBO
  - 潜空间世界模型：压缩什么，保留什么：随机/确定性状态、重建 vs 奖励、Dreamer 与表征坍缩
  - 视频世界模型：看得真不等于控得准：视频扩散、保真/可控、物理伪影、长时漂移与评估
- **规划与模型预测控制**：`mpc-mppi-imagined-rollout`、`world-model-error-compounding`、`task-motion-planning-skill-composition`
  - MPC 与 MPPI：在模型里试 512 次，再动一次：目标、采样、加权、时域、重规划与算力
  - 世界模型误差与闭环风险：预测越远，越可能自信地错：复合误差、OOD 动作、幻觉、不确定性与悲观规划
  - 任务与运动规划：把“拿杯子”拆成可执行动作：TAMP、PDDL/HTN、技能库、碰撞、前置条件与重规划
- **导航、记忆与长程执行**：`navigation-exploration-semantic-maps`、`long-horizon-memory-replanning`、`world-model-evaluation-closed-loop`
  - 导航、探索与语义地图：不知道地图时怎么走：定位、全局/局部规划、前沿、信息增益与动态地图
  - 长程记忆与重规划：任务忘了、对象变了怎么办：工作/情景/空间记忆、状态追踪、目标漂移与恢复
  - 世界模型怎样验收：重建好、规划好、闭环好：用途分层指标、动作条件精度、规划成功率与 sim-real

### 第 8 篇 · 仿真、Sim-to-Real 与实时部署（10 页）
仿真不是“虚拟世界”，而是一套可辨识、可验证、可实时运行的工程假设。

- **仿真、辨识与迁移**：`physics-simulator-urdf-usd-parallel`、`system-identification-digital-twin`、`domain-randomization-adaptation`、`sim2real-validation-fidelity`
  - 物理仿真器与并行环境：URDF、USD 与 GPU 吞吐：刚体/接触求解、URDF/MJCF/USD、GPU 并行、重置与确定性
  - 系统辨识与数字孪生：让仿真“像这台机器”：阶跃/扫频辨识、最小二乘、摩擦/回差/延迟、参数不确定性与漂移
  - 域随机化与域适应：随机不是乱来：参数分布、相关 DR、课程、覆盖/偏差与真机微调
  - Sim-to-Real 验证：仿真分数什么时候可信：任务相关保真度、配对真机/仿真、差距分解、留出站点与预测效度
- **实时推理与端侧运行**：`latency-budget-async-inference`、`quantization-distillation-edge-runtime`、`runtime-watchdog-fallback-reliability`
  - 延迟预算与异步推理：120 ms 的动作到底“旧”了多少：端到端延迟、观测年龄、动作块刷新、排队、抖动与 p95
  - 量化、蒸馏与端侧运行时：把 VLA 塞进机器人：PTQ/QAT、AWQ/GPTQ/FP8、蒸馏、动作头、GPU/NPU 与算子支持
  - 运行时看门狗与降级：模型挂了，机器人不能挂：心跳、看门狗、降级技能、安全停机、状态机与版本回滚
- **工程实践与调试**：`sim2real-debug-playbook`、`realtime-debugging-latency-jitter`、`deployment-architecture-edge-cloud`
  - Sim-to-Real 调试手册：先查哪三个地方：观测/数据、动作/时序、物理/接触三层定位与配对实验
  - 实时调试：抖动比平均延迟更危险：延迟直方图、trace、时钟同步、优先级、GC、批处理与隔离
  - 部署架构：云、边缘与机器人本体如何分工：边云分工、模型同步、机队配置、遥测、隐私、离线与 OTA

### 第 9 篇 · 评估、物理安全、人机协作与规模化（12 页）
不能只在仿真里证明“会”，还要在统计上、安全上和组织上证明“可以上线”。

- **评估与失败归因**：`simulation-benchmarks-statistical-power`、`real-world-evaluation-field-statistics`、`generalization-robustness-safety-eval`、`failure-attribution-ablation-repro`
  - 仿真基准与统计功效：82% 和 79% 真的不同吗：基准效度、任务套件、样本量、区间、配对种子与过拟合
  - 真机与现场评估：72/100 的成功率说明了什么：Wilson 区间、McNemar、聚类试验、HIL/自主、MTBF 与单位成功成本
  - 泛化、鲁棒性与安全评测：测试集之外还有什么：物体/场景/视角/指令/人群/故障分轴、组合压力与安全指标
  - 失败归因与消融：是模型错，还是世界变了：失败分类、竞争假设、消融、混杂、日志与可复现
- **物理安全与人机协作**：`physical-safety-cbf-filter`、`runtime-authorization-fault-injection`、`human-robot-collaboration-safety-case`、`safety-case-evidence-chain`
  - 物理安全与 CBF：模型可以犯错，系统不能越界：安全集、CBF、QP 过滤、停止距离、延迟/不确定性与无解
  - 运行时授权与故障注入：安全不是一次检查：监控、授权、包络、急停、看门狗、故障注入与失效安全
  - 人机协作与安全案例：人能不能相信这台机器：可预测运动、意图沟通、接管、心理可接受性与标准/法规概念
  - 安全案例证据链：从“测了很多”到“有理由相信”：安全案例、claims-argument-evidence、FMEA/STPA、现场证据与残余风险
- **发布、运营与规模化**：`fleet-deployment-operations`、`release-rollback-recalls`、`incident-response-postmortem`、`technical-judgment-prioritization`
  - 机队部署与运营：一台能跑，一百台呢：机队、配置、版本、标定漂移、维护、遥测与成本
  - 发布、回滚与召回：坏版本什么时候能停下：风险分级门禁、金丝雀、影子模式、回滚、急停与召回
  - 事故响应与复盘：一次夹伤之后做什么：事件指挥、止损、数据取证、无责复盘与纠正措施
  - 技术判断与优先级：研究、商业与安全的三角：取舍、可逆性、分阶段、停止规则与不确定性沟通

### 第 10 篇 · 前沿、面试与综合挑战（11 页）
把前九篇放进十个前沿争议、三类面试追问和两个综合挑战：在不确定中做可辩护的判断。

- **研究前沿**：`frontier-map`、`frontier-vla-generative-action`、`frontier-tactile-locomotion`、`frontier-sim2real-world-models-data`、`frontier-safety-evaluation-edge-deploy`
  - 前沿地图：2026 年哪些进展已经可部署：F1–F10 状态、证据等级、观察信号、部署与炒作边界
  - VLA、生成式动作与跨形态：能力边界在哪里：π0.5/GR00T/Gemini Robotics 证据、动作专家、数据缩放与开放问题
  - 触觉、灵巧手与腿足全身：物理智能的下一道墙：触觉基础模型、分层灵巧、人形 loco-manipulation 与 RL/MPC 混合
  - Sim-to-Real、世界模型与数据引擎：闭环的三大杠杆：可微/神经仿真、世界模型、数据飞轮与跨形态配方
  - 物理安全、评估与端侧部署：规模化前的门槛：运行时保证、安全案例、现场评估、端侧延迟与监管
- **面试体系**：`interview-foundations-derivations`、`interview-perception-control-sim2real`、`interview-vla-data-scenarios-design`
  - 面试：基础推导 6 题：旋转/雅可比/阻抗/动力学/CBF/数据题：手算与假设
  - 面试：感知、控制与 Sim-to-Real 6 题：标定、SLAM 漂移、6D 位姿、控制、Sim-to-Real 与延迟诊断
  - 面试：VLA、数据与场景设计 6 题：动作表示、后训练、遗忘、数据飞轮、故障归因与系统设计
- **综合挑战与成长**：`capstone-deployment-investigation`、`capstone-safety-case-release`、`career-growth-embodied-ai`
  - 综合挑战一：现场成功率掉了 18 个点：跨站点/形态/延迟/数据分布的系统排查与证据链
  - 综合挑战二：发布评审与安全案例：Go/No-Go、证据、残余风险、监控与召回条件
  - 成长为具身智能专家：研究方向、技术写作与跨团队：能力阶梯、作品集、阅读方法、跨团队协作与持续更新

## 4. 教学主线与贯穿案例

- 主线：`任务与物理闭环 → 几何/动力学/控制 → 三维感知 → 数据与模仿 → RL 与接触 → VLA 与基础模型 → 世界模型与规划 → Sim-to-Real 与实时 → 评估/安全/规模化 → 前沿综合`。
- 贯穿案例：**Tern Robotics**（虚构）的 **Project Harbor**；移动操作机器人 **Tern-1**（7-DoF 臂 + 两指夹爪，50 Hz 关节状态，策略 5 Hz，动作块 16 步，动作执行 10 Hz，安全层 500 Hz）与灵巧变体 **Tern-H**（16-DoF 腱驱动手、4 个 8×8 指尖触觉阵列）；数据集 **Harbor-120**（120 小时、14 类任务、3 个站点、6 名操作员）；仿真套件 **Breakwater**（200 个场景）；评估套件 **Beacon**；数据平台 **Logbook**；运行时 **Helm**；安全监控 **Guardline**；世界模型 **Lookout**。
- 所有公司、模型、数字与人物均为教学设定，不对应真实机构；每页算例明确条件，不把教学设定写成实证结论。

## 5. 验收约定

- `GUIDE_ROLE=embodied-ai-engineer node scripts/guide-page-lint.mjs --all`：100/100 通过。
- `node scripts/guide-report.mjs --role embodied-ai-engineer --strict --write`：100 页；53/53 能力、47/47 主题、36/36 面试题、10/10 前沿；问题 0、提示 0。
- `npm run guide:check`、`npm run check`、`npm run build`、`npm test`、`npm run test:browser` 通过。
- 四个视角审校（初学者、资深工程师、领域专家、技术编辑）；事实、公式、数值与链接复核；补齐不唯一的引用。

## 6. 交付物

- 正文：`src/content/guides/embodied-ai-engineer/*.mdx`（100 页）
- 清单与配置：`src/data/guides/books.json`、`scripts/guide-report.mjs`、`package.json`、测试。
- 文档：`guide-plan.md`、`guide-brief.md`、`guide-progress.md`、`guide-coverage.md`、`guide-final-report.md`。

# 具身智能算法工程师指南 · 覆盖与质量报告

- 生成时间：2026-12-31
- 规模：10 篇 / 30 章 / 100 页；正文 168,821 个汉字（约 664 分钟）
- 平均每页：1688 个汉字
- 能力覆盖：53/53（按页面 atoms 与能力主题映射）
- 职业主题覆盖：47/47（47 个能力主题）
- 面试题覆盖：36/36（按题目主题映射到页面 atoms）
- 前沿覆盖：10/10
- 结构问题：0；提示：0

## 逐页清单

| # | 篇 | 章 | 页 | slug | 汉字 | atoms | 图 | 代码 | 表 | 公式 |
| ---: | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 入门 · 岗位、闭环与阅读地图 | 认识这个岗位 | 什么才是具身智能算法工程师 | `what-is-embodied-ai-engineer` | 1680 | 4 | 0 | 0 | 1 | 0 |
| 2 | 入门 · 岗位、闭环与阅读地图 | 认识这个岗位 | 一天的工作：从现场失败到下一次训练 | `a-day-in-embodied-engineering` | 1498 | 4 | 0 | 0 | 0 | 1 |
| 3 | 入门 · 岗位、闭环与阅读地图 | 演进主线与阅读地图 | 具身智能的五十年主线：从示教到基础模型 | `embodied-ai-evolution` | 1610 | 4 | 0 | 0 | 1 | 0 |
| 4 | 入门 · 岗位、闭环与阅读地图 | 演进主线与阅读地图 | 第一性原理：物理闭环里什么才叫“会做” | `first-principles-physical-closed-loop` | 1717 | 4 | 1 | 1 | 1 | 3 |
| 5 | 入门 · 岗位、闭环与阅读地图 | 演进主线与阅读地图 | 如何读这本书：十条主线与四种读法 | `how-to-read-this-book` | 1577 | 5 | 0 | 0 | 2 | 0 |
| 6 | 具身建模基础：几何、运动学、动力学与控制 | 任务、观测与闭环 | 任务、ODD 与能力规格：先说什么叫成功 | `task-odd-capability-spec` | 1470 | 4 | 0 | 0 | 2 | 3 |
| 7 | 具身建模基础：几何、运动学、动力学与控制 | 任务、观测与闭环 | POMDP 与动作空间：机器人“看见”什么、能“做”什么 | `pomdp-belief-action-space` | 1674 | 3 | 0 | 0 | 1 | 2 |
| 8 | 具身建模基础：几何、运动学、动力学与控制 | 任务、观测与闭环 | 观测、动作与时间：一个时钟下的机器人 | `observation-action-time-interface` | 1763 | 3 | 0 | 0 | 1 | 2 |
| 9 | 具身建模基础：几何、运动学、动力学与控制 | 空间几何与运动学 | 三维几何与 SE(3)：坐标系错了，后面全错 | `so3-se3-coordinate-frames` | 1502 | 3 | 0 | 0 | 1 | 6 |
| 10 | 具身建模基础：几何、运动学、动力学与控制 | 空间几何与运动学 | 正逆运动学与雅可比：从关节角到末端速度 | `forward-inverse-kinematics-jacobian` | 1449 | 3 | 0 | 0 | 0 | 8 |
| 11 | 具身建模基础：几何、运动学、动力学与控制 | 动力学、执行器与接触 | 浮动基刚体动力学：为什么走得快不等于控得住 | `rigid-body-dynamics-floating-base` | 1605 | 3 | 0 | 0 | 0 | 5 |
| 12 | 具身建模基础：几何、运动学、动力学与控制 | 动力学、执行器与接触 | 执行器、传动与接触：模型里最容易“太干净”的部分 | `actuator-transmission-contact-model` | 1503 | 3 | 0 | 0 | 0 | 2 |
| 13 | 具身建模基础：几何、运动学、动力学与控制 | 动力学、执行器与接触 | 摩擦锥与力闭合：抓得住靠的不是“夹得紧” | `friction-cone-grasp-force-closure` | 1561 | 3 | 0 | 0 | 0 | 3 |
| 14 | 具身建模基础：几何、运动学、动力学与控制 | 经典控制、MPC 与全身控制 | PID、阻抗与导纳：为什么要“软”，什么时候必须硬 | `pid-impedance-admittance-control` | 1444 | 3 | 0 | 0 | 0 | 5 |
| 15 | 具身建模基础：几何、运动学、动力学与控制 | 经典控制、MPC 与全身控制 | LQR、MPC 与约束 QP：预测比反应多走几步 | `lqr-mpc-constrained-qp` | 1490 | 3 | 0 | 0 | 0 | 7 |
| 16 | 具身建模基础：几何、运动学、动力学与控制 | 经典控制、MPC 与全身控制 | 全身控制与任务优先级：手、脚、底盘如何分主次 | `whole-body-control-task-priority` | 1470 | 3 | 0 | 0 | 0 | 7 |
| 17 | 三维感知、状态估计与场景理解 | 相机模型与几何视觉 | 相机模型与投影：像素如何对应三维点 | `camera-model-projectivity` | 1705 | 3 | 0 | 0 | 2 | 5 |
| 18 | 三维感知、状态估计与场景理解 | 相机模型与几何视觉 | 对极几何、PnP 与三角化：从两张图到 6D 位姿 | `epipolar-pnp-triangulation` | 1797 | 3 | 0 | 0 | 1 | 4 |
| 19 | 三维感知、状态估计与场景理解 | 相机模型与几何视觉 | 多相机与手眼标定：机器人怎样知道自己的手在哪 | `multi-camera-hand-eye-calibration` | 1732 | 3 | 0 | 0 | 1 | 4 |
| 20 | 三维感知、状态估计与场景理解 | 深度、位姿与三维表示 | 深度、RGB-D 与 LiDAR：尺度从哪来 | `depth-estimation-rgbd-lidar` | 1713 | 3 | 0 | 0 | 2 | 2 |
| 21 | 三维感知、状态估计与场景理解 | 深度、位姿与三维表示 | 6D 位姿估计：遮挡、对称与未见物体 | `six-dof-pose-estimation` | 1724 | 3 | 0 | 0 | 2 | 2 |
| 22 | 三维感知、状态估计与场景理解 | 深度、位姿与三维表示 | 点云、TSDF、Mesh、NeRF 与 3DGS：表示决定能干什么 | `point-cloud-tsdf-mesh-nerf-3dgs` | 1754 | 3 | 0 | 0 | 1 | 0 |
| 23 | 三维感知、状态估计与场景理解 | 状态估计、SLAM 与语义场景 | IMU 预积分、VIO 与因子图：漂移从哪里来 | `imu-preintegration-vio-factor-graph` | 1699 | 3 | 0 | 0 | 1 | 4 |
| 24 | 三维感知、状态估计与场景理解 | 状态估计、SLAM 与语义场景 | 多传感器时空同步与融合：35 ms 能毁掉什么 | `sensor-sync-fusion-uncertainty` | 1564 | 3 | 0 | 0 | 1 | 2 |
| 25 | 三维感知、状态估计与场景理解 | 状态估计、SLAM 与语义场景 | 占用、ESDF 与语义地图：导航需要什么地图 | `occupancy-esdf-semantic-navigation-map` | 1664 | 3 | 0 | 0 | 2 | 2 |
| 26 | 三维感知、状态估计与场景理解 | 状态估计、SLAM 与语义场景 | 开放词汇三维感知：说“拿红色杯子”时模型在看什么 | `open-vocabulary-3d-perception` | 1899 | 3 | 0 | 0 | 1 | 1 |
| 27 | 机器人数据、示范学习与生成式策略 | 数据引擎与跨形态 | 遥操作、重定向与采集协议：数据的第一公里 | `teleoperation-retargeting-collection` | 1871 | 3 | 0 | 0 | 0 | 2 |
| 28 | 机器人数据、示范学习与生成式策略 | 数据引擎与跨形态 | 机器人数据的结构、质量与版本 | `robot-data-schema-quality-versioning` | 1615 | 3 | 0 | 0 | 1 | 0 |
| 29 | 机器人数据、示范学习与生成式策略 | 数据引擎与跨形态 | 跨形态动作空间与数据配方 | `cross-embodiment-action-space` | 1590 | 3 | 0 | 0 | 1 | 3 |
| 30 | 机器人数据、示范学习与生成式策略 | 数据引擎与跨形态 | 数据飞轮与主动采集：失败值多少钱 | `data-flywheel-active-collection` | 1515 | 3 | 0 | 0 | 0 | 1 |
| 31 | 机器人数据、示范学习与生成式策略 | 从行为克隆到生成式动作 | 行为克隆为什么会越走越偏 | `behavior-cloning-distribution-shift` | 1512 | 3 | 0 | 0 | 0 | 3 |
| 32 | 机器人数据、示范学习与生成式策略 | 从行为克隆到生成式动作 | DAgger 与交互式模仿：让专家修正“自己会犯的错” | `dagger-interactive-imitation` | 1578 | 3 | 0 | 0 | 0 | 1 |
| 33 | 机器人数据、示范学习与生成式策略 | 从行为克隆到生成式动作 | 扩散策略：为什么动作要“生成”而不是回归 | `diffusion-policy-action-generation` | 1427 | 3 | 0 | 0 | 0 | 3 |
| 34 | 机器人数据、示范学习与生成式策略 | 从行为克隆到生成式动作 | ACT 与动作块：16 步一起预测，是偷懒吗 | `act-action-chunks-temporal-ensembling` | 1531 | 3 | 0 | 0 | 0 | 3 |
| 35 | 机器人数据、示范学习与生成式策略 | 离线 RL 与动作生成进阶 | 流匹配动作头：更直的路径，更少的步数 | `flow-matching-action-head` | 1725 | 3 | 0 | 0 | 1 | 4 |
| 36 | 机器人数据、示范学习与生成式策略 | 离线 RL 与动作生成进阶 | 离线 RL：数据之外的动作由谁负责 | `offline-rl-robot-conservatism` | 1831 | 3 | 0 | 0 | 0 | 4 |
| 37 | 强化学习、运动控制与灵巧操作 | 机器人 RL 与并行仿真 | 机器人 RL 的 MDP：奖励写对了，机器人才会“想”对 | `robot-rl-mdp-reward-curriculum` | 1858 | 3 | 0 | 0 | 1 | 0 |
| 38 | 强化学习、运动控制与灵巧操作 | 机器人 RL 与并行仿真 | PPO、SAC 与并行仿真：为什么机器人 RL 要靠吞吐 | `ppo-sac-parallel-simulation` | 1794 | 3 | 0 | 0 | 1 | 2 |
| 39 | 强化学习、运动控制与灵巧操作 | 机器人 RL 与并行仿真 | 课程、域随机化与安全探索：从“会”到“稳” | `sim-curriculum-domain-randomization-rl` | 1893 | 3 | 0 | 0 | 1 | 0 |
| 40 | 强化学习、运动控制与灵巧操作 | 腿足运动与全身控制 | 腿足运动：平衡不是站住，而是不断修正 | `legged-locomotion-gait-balance` | 1653 | 3 | 0 | 0 | 1 | 2 |
| 41 | 强化学习、运动控制与灵巧操作 | 腿足运动与全身控制 | LIPM、ZMP 与捕获点：为什么走快了会“刹不住” | `lipm-zmp-capture-point` | 1691 | 3 | 0 | 0 | 0 | 4 |
| 42 | 强化学习、运动控制与灵巧操作 | 腿足运动与全身控制 | 全身移动操作：脚、手、底盘共享一个平衡约束 | `whole-body-loco-manipulation` | 1561 | 3 | 0 | 0 | 1 | 1 |
| 43 | 强化学习、运动控制与灵巧操作 | 腿足运动与全身控制 | RL + MPC + WBC：谁负责反应，谁负责保证 | `rl-mpc-wbc-hybrid-control` | 1802 | 3 | 0 | 0 | 1 | 1 |
| 44 | 强化学习、运动控制与灵巧操作 | 灵巧操作与触觉 | 抓取规划与灵巧手：接触越多，越不能靠开环 | `grasp-planning-dexterous-hand` | 1594 | 3 | 0 | 0 | 1 | 1 |
| 45 | 强化学习、运动控制与灵巧操作 | 灵巧操作与触觉 | 触觉、力与滑移：看不见的接触怎么感知 | `tactile-force-slip-detection` | 1510 | 3 | 0 | 0 | 1 | 1 |
| 46 | 强化学习、运动控制与灵巧操作 | 灵巧操作与触觉 | 接触丰富操作与 Sim-to-Real：把“刚好”变成“可复现” | `contact-rich-manipulation-sim2real` | 1563 | 3 | 0 | 0 | 1 | 1 |
| 47 | 强化学习、运动控制与灵巧操作 | 灵巧操作与触觉 | 约束 RL 与安全探索：别让机器人用错误方式成功 | `constrained-rl-safe-exploration` | 1734 | 3 | 0 | 0 | 1 | 1 |
| 48 | VLA 与具身基础模型 | 架构与动作表示 | VLA 架构：把视觉—语言模型接到动作上 | `vla-architecture-action-expert` | 1772 | 3 | 0 | 0 | 1 | 1 |
| 49 | VLA 与具身基础模型 | 架构与动作表示 | 动作表示：token、回归还是生成？ | `action-tokenization-continuous-generative` | 1824 | 3 | 0 | 0 | 1 | 3 |
| 50 | VLA 与具身基础模型 | 架构与动作表示 | 多视角、历史与本体条件：策略到底需要知道什么 | `multimodal-conditioning-observation-history` | 1661 | 3 | 0 | 0 | 1 | 1 |
| 51 | VLA 与具身基础模型 | 预训练与后训练 | 机器人/视频预训练：没有动作标签能学到什么 | `robot-video-pretraining-cross-embodiment` | 1834 | 3 | 0 | 0 | 1 | 1 |
| 52 | VLA 与具身基础模型 | 预训练与后训练 | VLA 后训练：SFT、LoRA、蒸馏怎么排 | `vla-posttraining-finetune-distill` | 1561 | 3 | 0 | 0 | 1 | 2 |
| 53 | VLA 与具身基础模型 | 预训练与后训练 | 后训练配方与灾难遗忘：新任务会了，旧能力丢了吗 | `vla-posttraining-recipe-forgetting` | 1532 | 3 | 0 | 0 | 1 | 3 |
| 54 | VLA 与具身基础模型 | 预训练与后训练 | 具身推理与任务分解：思考多久才值得 | `embodied-reasoning-task-decomposition` | 1645 | 3 | 0 | 0 | 1 | 1 |
| 55 | VLA 与具身基础模型 | 泛化、缩放与选型 | 开放世界泛化：新杯子、新厨房、新指令 | `open-world-generalization` | 1713 | 3 | 0 | 0 | 1 | 1 |
| 56 | VLA 与具身基础模型 | 泛化、缩放与选型 | 形态差距与缩放律：同一模型能开不同机器人吗 | `embodiment-gap-scaling-laws` | 1640 | 3 | 0 | 0 | 1 | 1 |
| 57 | VLA 与具身基础模型 | 泛化、缩放与选型 | VLA 的失败恢复与长程执行：错了以后怎么办 | `vla-failure-recovery-long-horizon` | 1653 | 3 | 0 | 0 | 1 | 1 |
| 58 | VLA 与具身基础模型 | 泛化、缩放与选型 | VLA 选型与评估：参数、吞吐与成功率怎么取舍 | `vla-model-selection-evaluation` | 1478 | 3 | 0 | 0 | 1 | 1 |
| 59 | 世界模型、规划与长程自主 | 世界模型 | 动作条件世界模型：想象“如果我推一下” | `action-conditioned-world-model` | 1786 | 3 | 0 | 0 | 1 | 3 |
| 60 | 世界模型、规划与长程自主 | 世界模型 | 潜空间世界模型：压缩什么，保留什么 | `latent-world-model-rssm-elbo` | 1696 | 3 | 0 | 0 | 1 | 1 |
| 61 | 世界模型、规划与长程自主 | 世界模型 | 视频世界模型：看得真不等于控得准 | `video-world-model-control-utility` | 1898 | 3 | 0 | 0 | 2 | 0 |
| 62 | 世界模型、规划与长程自主 | 规划与模型预测控制 | MPC 与 MPPI：在模型里试 512 次，再动一次 | `mpc-mppi-imagined-rollout` | 1549 | 3 | 0 | 0 | 1 | 3 |
| 63 | 世界模型、规划与长程自主 | 规划与模型预测控制 | 世界模型误差与闭环风险：预测越远，越可能自信地错 | `world-model-error-compounding` | 1898 | 3 | 0 | 0 | 1 | 2 |
| 64 | 世界模型、规划与长程自主 | 规划与模型预测控制 | 任务与运动规划：把“拿杯子”拆成可执行动作 | `task-motion-planning-skill-composition` | 1898 | 3 | 0 | 0 | 0 | 1 |
| 65 | 世界模型、规划与长程自主 | 导航、记忆与长程执行 | 导航、探索与语义地图：不知道地图时怎么走 | `navigation-exploration-semantic-maps` | 1898 | 3 | 0 | 0 | 2 | 3 |
| 66 | 世界模型、规划与长程自主 | 导航、记忆与长程执行 | 长程记忆与重规划：任务忘了、对象变了怎么办 | `long-horizon-memory-replanning` | 1897 | 3 | 0 | 0 | 2 | 2 |
| 67 | 世界模型、规划与长程自主 | 导航、记忆与长程执行 | 世界模型怎样验收：重建好、规划好、闭环好 | `world-model-evaluation-closed-loop` | 2004 | 3 | 1 | 3 | 0 | 0 |
| 68 | 仿真、Sim-to-Real 与实时部署 | 仿真、辨识与迁移 | 物理仿真器与并行环境：URDF、USD 与 GPU 吞吐 | `physics-simulator-urdf-usd-parallel` | 1838 | 3 | 0 | 0 | 1 | 1 |
| 69 | 仿真、Sim-to-Real 与实时部署 | 仿真、辨识与迁移 | 系统辨识与数字孪生：让仿真“像这台机器” | `system-identification-digital-twin` | 1889 | 3 | 0 | 0 | 1 | 3 |
| 70 | 仿真、Sim-to-Real 与实时部署 | 仿真、辨识与迁移 | 域随机化与域适应：随机不是乱来 | `domain-randomization-adaptation` | 1876 | 3 | 0 | 0 | 2 | 2 |
| 71 | 仿真、Sim-to-Real 与实时部署 | 仿真、辨识与迁移 | Sim-to-Real 验证：仿真分数什么时候可信 | `sim2real-validation-fidelity` | 1837 | 3 | 0 | 0 | 1 | 1 |
| 72 | 仿真、Sim-to-Real 与实时部署 | 实时推理与端侧运行 | 延迟预算与异步推理：120 ms 的动作到底“旧”了多少 | `latency-budget-async-inference` | 1741 | 3 | 0 | 2 | 1 | 4 |
| 73 | 仿真、Sim-to-Real 与实时部署 | 实时推理与端侧运行 | 量化、蒸馏与端侧运行时：把 VLA 塞进机器人 | `quantization-distillation-edge-runtime` | 1795 | 3 | 0 | 0 | 2 | 1 |
| 74 | 仿真、Sim-to-Real 与实时部署 | 实时推理与端侧运行 | 运行时看门狗与降级：模型挂了，机器人不能挂 | `runtime-watchdog-fallback-reliability` | 1974 | 3 | 1 | 3 | 1 | 0 |
| 75 | 仿真、Sim-to-Real 与实时部署 | 工程实践与调试 | Sim-to-Real 调试手册：先查哪三个地方 | `sim2real-debug-playbook` | 1897 | 3 | 0 | 0 | 1 | 0 |
| 76 | 仿真、Sim-to-Real 与实时部署 | 工程实践与调试 | 实时调试：抖动比平均延迟更危险 | `realtime-debugging-latency-jitter` | 1710 | 3 | 0 | 0 | 1 | 0 |
| 77 | 仿真、Sim-to-Real 与实时部署 | 工程实践与调试 | 部署架构：云、边缘与机器人本体如何分工 | `deployment-architecture-edge-cloud` | 1865 | 3 | 0 | 0 | 1 | 0 |
| 78 | 评估、物理安全、人机协作与规模化 | 评估与失败归因 | 仿真基准与统计功效：82% 和 79% 真的不同吗 | `simulation-benchmarks-statistical-power` | 1456 | 3 | 0 | 0 | 1 | 3 |
| 79 | 评估、物理安全、人机协作与规模化 | 评估与失败归因 | 真机与现场评估：72/100 的成功率说明了什么 | `real-world-evaluation-field-statistics` | 1514 | 3 | 0 | 2 | 3 | 4 |
| 80 | 评估、物理安全、人机协作与规模化 | 评估与失败归因 | 泛化、鲁棒性与安全评测：测试集之外还有什么 | `generalization-robustness-safety-eval` | 1467 | 3 | 0 | 0 | 2 | 0 |
| 81 | 评估、物理安全、人机协作与规模化 | 评估与失败归因 | 失败归因与消融：是模型错，还是世界变了 | `failure-attribution-ablation-repro` | 1601 | 3 | 0 | 0 | 3 | 1 |
| 82 | 评估、物理安全、人机协作与规模化 | 物理安全与人机协作 | 物理安全与 CBF：模型可以犯错，系统不能越界 | `physical-safety-cbf-filter` | 1460 | 3 | 0 | 0 | 1 | 4 |
| 83 | 评估、物理安全、人机协作与规模化 | 物理安全与人机协作 | 运行时授权与故障注入：安全不是一次检查 | `runtime-authorization-fault-injection` | 1524 | 3 | 0 | 0 | 2 | 0 |
| 84 | 评估、物理安全、人机协作与规模化 | 物理安全与人机协作 | 人机协作与安全案例：人能不能相信这台机器 | `human-robot-collaboration-safety-case` | 1878 | 3 | 0 | 0 | 2 | 0 |
| 85 | 评估、物理安全、人机协作与规模化 | 物理安全与人机协作 | 安全案例证据链：从“测了很多”到“有理由相信” | `safety-case-evidence-chain` | 1890 | 3 | 0 | 0 | 2 | 0 |
| 86 | 评估、物理安全、人机协作与规模化 | 发布、运营与规模化 | 机队部署与运营：一台能跑，一百台呢 | `fleet-deployment-operations` | 1421 | 3 | 0 | 0 | 1 | 0 |
| 87 | 评估、物理安全、人机协作与规模化 | 发布、运营与规模化 | 发布、回滚与召回：坏版本什么时候能停下 | `release-rollback-recalls` | 1405 | 3 | 0 | 0 | 2 | 0 |
| 88 | 评估、物理安全、人机协作与规模化 | 发布、运营与规模化 | 事故响应与复盘：一次夹伤之后做什么 | `incident-response-postmortem` | 1731 | 3 | 0 | 0 | 2 | 0 |
| 89 | 评估、物理安全、人机协作与规模化 | 发布、运营与规模化 | 技术判断与优先级：研究、商业与安全的三角 | `technical-judgment-prioritization` | 1498 | 3 | 0 | 0 | 2 | 0 |
| 90 | 前沿、面试与综合挑战 | 研究前沿 | 前沿地图：2026 年哪些进展已经可部署 | `frontier-map` | 1898 | 4 | 0 | 0 | 2 | 0 |
| 91 | 前沿、面试与综合挑战 | 研究前沿 | VLA、生成式动作与跨形态：能力边界在哪里 | `frontier-vla-generative-action` | 1825 | 3 | 0 | 0 | 1 | 0 |
| 92 | 前沿、面试与综合挑战 | 研究前沿 | 触觉、灵巧手与腿足全身：物理智能的下一道墙 | `frontier-tactile-locomotion` | 1684 | 3 | 0 | 0 | 2 | 0 |
| 93 | 前沿、面试与综合挑战 | 研究前沿 | Sim-to-Real、世界模型与数据引擎：闭环的三大杠杆 | `frontier-sim2real-world-models-data` | 1897 | 3 | 0 | 0 | 2 | 0 |
| 94 | 前沿、面试与综合挑战 | 研究前沿 | 物理安全、评估与端侧部署：规模化前的门槛 | `frontier-safety-evaluation-edge-deploy` | 1728 | 4 | 0 | 0 | 2 | 0 |
| 95 | 前沿、面试与综合挑战 | 面试体系 | 面试：基础推导 6 题 | `interview-foundations-derivations` | 1900 | 4 | 0 | 0 | 1 | 0 |
| 96 | 前沿、面试与综合挑战 | 面试体系 | 面试：感知、控制与 Sim-to-Real 6 题 | `interview-perception-control-sim2real` | 1894 | 4 | 0 | 0 | 0 | 0 |
| 97 | 前沿、面试与综合挑战 | 面试体系 | 面试：VLA、数据与场景设计 6 题 | `interview-vla-data-scenarios-design` | 1896 | 4 | 0 | 0 | 1 | 0 |
| 98 | 前沿、面试与综合挑战 | 综合挑战与成长 | 综合挑战一：现场成功率掉了 18 个点 | `capstone-deployment-investigation` | 1482 | 4 | 0 | 0 | 1 | 0 |
| 99 | 前沿、面试与综合挑战 | 综合挑战与成长 | 综合挑战二：发布评审与安全案例 | `capstone-safety-case-release` | 1718 | 4 | 0 | 0 | 1 | 0 |
| 100 | 前沿、面试与综合挑战 | 综合挑战与成长 | 成长为具身智能专家：研究方向、技术写作与跨团队 | `career-growth-embodied-ai` | 1683 | 4 | 0 | 0 | 2 | 0 |

## 53 项能力覆盖

| 能力 | 标题 | 领域 | 覆盖页面数 | 代表页面 |
| --- | --- | --- | ---: | --- |
| EAI-C01 | 具身任务、能力规格与 ODD 定义 | 具身建模、运动学与闭环基础 | 68 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C02 | POMDP、闭环决策与动作空间建模 | 具身建模、运动学与闭环基础 | 69 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C07 | 观测、动作与时序接口 | 具身建模、运动学与闭环基础 | 71 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C03 | 三维几何、SO(3)/SE(3) 与坐标变换 | 具身建模、运动学与闭环基础 | 76 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C04 | 正逆运动学、雅可比、冗余与奇异 | 具身建模、运动学与闭环基础 | 75 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C05 | 刚体动力学、接触与执行器建模 | 具身建模、运动学与闭环基础 | 73 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C06 | 经典控制、阻抗/力控、MPC 与 QP | 具身建模、运动学与闭环基础 | 73 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C08 | 相机模型、多视图几何与标定 | 三维感知、状态估计与场景理解 | 18 | `how-to-read-this-book` `so3-se3-coordinate-frames` `forward-inverse-kinematics-jacobian` |
| EAI-C09 | 深度/位姿估计与三维重建 | 三维感知、状态估计与场景理解 | 21 | `embodied-ai-evolution` `how-to-read-this-book` `so3-se3-coordinate-frames` |
| EAI-C13 | 场景表示、神经渲染与仿真就绪资产 | 三维感知、状态估计与场景理解 | 76 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C10 | 多传感器时空标定、同步与融合 | 三维感知、状态估计与场景理解 | 77 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C11 | VIO/SLAM、回环与占用地图 | 三维感知、状态估计与场景理解 | 21 | `embodied-ai-evolution` `first-principles-physical-closed-loop` `how-to-read-this-book` |
| EAI-C12 | 开放词汇检测、分割、跟踪与 3D 语义 | 三维感知、状态估计与场景理解 | 22 | `how-to-read-this-book` `so3-se3-coordinate-frames` `camera-model-projectivity` |
| EAI-C14 | 遥操作、动作重定向与采集协议 | 机器人数据、示范学习与生成式策略 | 70 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C15 | 数据清洗、对齐、质量审计与版本 | 机器人数据、示范学习与生成式策略 | 69 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C16 | 跨形态动作空间、标准化与数据配方 | 机器人数据、示范学习与生成式策略 | 70 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C17 | 数据飞轮、主动采集与失败回灌 | 机器人数据、示范学习与生成式策略 | 71 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C18 | 行为克隆、DAgger 与交互式模仿 | 机器人数据、示范学习与生成式策略 | 69 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C19 | 扩散策略、ACT 与流匹配动作头 | 机器人数据、示范学习与生成式策略 | 69 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C20 | 动作块、时间集成、延迟权衡与离线 RL | 机器人数据、示范学习与生成式策略 | 73 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C21 | 机器人 RL 目标、奖励设计与课程学习 | 强化学习、运动控制与灵巧操作 | 25 | `embodied-ai-evolution` `pomdp-belief-action-space` `forward-inverse-kinematics-jacobian` |
| EAI-C22 | 大规模并行仿真 RL 与 PPO/SAC 调优 | 强化学习、运动控制与灵巧操作 | 72 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C23 | 腿足运动、平衡与全身控制 | 强化学习、运动控制与灵巧操作 | 76 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C24 | MPC、WBC 与学习控制融合 | 强化学习、运动控制与灵巧操作 | 73 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C25 | 抓取、灵巧手与接触丰富操作 | 强化学习、运动控制与灵巧操作 | 74 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C26 | 触觉、力控、滑移检测与多模态接触反馈 | 强化学习、运动控制与灵巧操作 | 74 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C27 | 约束 RL、安全探索与 IL+RL 混合 | 强化学习、运动控制与灵巧操作 | 74 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C28 | VLA 架构、骨干与动作专家设计 | VLA 与具身基础模型 | 70 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C29 | 动作 token 化、连续回归与生成式动作头 | VLA 与具身基础模型 | 69 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C30 | 多视角/历史/指令/本体状态条件化 | VLA 与具身基础模型 | 72 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C31 | 机器人/视频预训练与跨形态迁移 | VLA 与具身基础模型 | 72 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C32 | VLA 后训练、微调、蒸馏与灾难遗忘 | VLA 与具身基础模型 | 68 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C33 | 具身推理、语言条件与任务分解 | VLA 与具身基础模型 | 68 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C34 | 开放世界泛化、形态差距与缩放律 | VLA 与具身基础模型 | 73 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C35 | 动作条件世界模型与视频预测 | 世界模型、规划与长程自主 | 33 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C36 | 模型预测控制、MPPI 与想象 rollout | 世界模型、规划与长程自主 | 42 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C37 | 世界模型误差、不确定性与闭环风险 | 世界模型、规划与长程自主 | 33 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C38 | 任务与运动规划、技能组合 | 世界模型、规划与长程自主 | 69 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C39 | 导航、探索、占用/语义地图与定位 | 世界模型、规划与长程自主 | 17 | `how-to-read-this-book` `so3-se3-coordinate-frames` `camera-model-projectivity` |
| EAI-C40 | 长程记忆、重规划与失败恢复 | 世界模型、规划与长程自主 | 69 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C41 | 物理仿真器、并行环境与任务/场景生成 | 仿真、Sim-to-Real 与实时部署 | 86 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C42 | 系统辨识、执行器/接触建模与数字孪生 | 仿真、Sim-to-Real 与实时部署 | 47 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C43 | 域随机化、域适应与 Sim-to-Real 验证 | 仿真、Sim-to-Real 与实时部署 | 36 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C44 | 仿真保真度、时序一致与评测外推 | 仿真、Sim-to-Real 与实时部署 | 41 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C45 | 动作块、异步推理与实时延迟预算 | 仿真、Sim-to-Real 与实时部署 | 71 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C46 | 模型压缩、蒸馏、端侧加速与运行时可靠性 | 仿真、Sim-to-Real 与实时部署 | 69 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C47 | 仿真基准、任务套件与统计功效 | 评估、物理安全、人机协作与规模化 | 78 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C48 | 真机/现场评估、自主/HIL 与统计推断 | 评估、物理安全、人机协作与规模化 | 18 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `how-to-read-this-book` |
| EAI-C49 | 泛化、鲁棒性与安全关键评测 | 评估、物理安全、人机协作与规模化 | 26 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `how-to-read-this-book` |
| EAI-C50 | 失败归因、消融与可复现实验 | 评估、物理安全、人机协作与规模化 | 23 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `how-to-read-this-book` |
| EAI-C51 | 物理安全、CBF/安全过滤与运行时授权 | 评估、物理安全、人机协作与规模化 | 42 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C52 | 人机协作、安全案例与发布治理 | 评估、物理安全、人机协作与规模化 | 39 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| EAI-C53 | 规模化部署、运营与跨团队技术判断 | 评估、物理安全、人机协作与规模化 | 73 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |

## 10 个研究前沿覆盖

| 编号 | 专题 | 状态 | 覆盖页面数 | 代表页面 |
| --- | --- | --- | ---: | --- |
| F1 | VLA 基础模型、跨形态后训练与开放世界泛化 | mainstream | 70 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| F2 | 生成式动作、动作块与少步实时推理 | mainstream | 69 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| F3 | 灵巧操作、触觉/力控与触觉基础模型 | pilot | 91 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| F4 | 人形/腿足全身控制、移动操作与 RL/MPC 混合 | mainstream | 87 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| F5 | Sim-to-Real、系统辨识、数字孪生与可微/神经仿真 | mainstream | 36 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| F6 | 世界模型、视频预训练与模型预测控制/规划 | pilot | 33 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| F7 | 机器人数据引擎、数据飞轮与跨形态数据配方 | mainstream | 70 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| F8 | 物理安全、运行时授权与人机协作 | pilot | 39 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| F9 | 端侧实时推理、模型压缩与可靠性工程 | mainstream | 69 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `embodied-ai-evolution` |
| F10 | 真机/现场评估、长程自主与安全/治理证据 | pilot | 20 | `what-is-embodied-ai-engineer` `a-day-in-embodied-engineering` `how-to-read-this-book` |

## 结构问题与提示

- 无结构问题

> 本报告由 `node scripts/guide-report.mjs --role embodied-ai-engineer --write` 生成；逐页明细、组件计数与能力映射见 `output/guide-report-embodied.json`。

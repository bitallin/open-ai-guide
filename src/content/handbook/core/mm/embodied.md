---
uid: core.mm.embodied
kind: topic
title: 具身智能与端侧模型
description: 从视觉-语言-动作（VLA）范式、机器人数据与跨形态泛化、生成式动作策略（扩散/ACT/流匹配）、灵巧操作与触觉、腿足全身控制，到端侧部署与实时闭环挑战，理解多模态理解如何转化为可靠的物理行动。
reviewed: "2026-12-27"
status: published
---

## 模块问题与学习目标

具身智能把多模态理解从“描述世界”推进到“在世界中行动”：机器人根据图像、语言指令与本体状态输出动作，闭环执行任务，并从成功/失败中学习。它同时受四类约束：**动作与物理**（连续、多峰、接触、欠驱动、不可逆）、**数据**（遥操作昂贵、跨形态差异、分布偏移）、**实时系统**（控制频率、延迟、机载算力）与**安全/评测**（错误代价大、长尾、低基率事件）。VLA（RT-1/RT-2、OpenVLA、Octo、π0 等）利用视觉语言预训练与机器人/视频数据提升泛化，但真实可用性取决于动作表示、策略结构、数据配方、控制/安全层与现场验证的共同设计。

本主题由七个单元组成，回答“能力如何形成”：先建立 VLA/数据/端侧/闭环的整体地图，再深入生成式动作、灵巧接触与腿足全身控制。它不覆盖“预测/迁移/安全机制”：具身世界模型、Sim-to-Real 与物理安全见 [机器人物理控制、世界模型与安全](topic:core.mm.robot)；三维几何/SLAM/场景见 [3D 视觉、几何重建与空间场景](topic:core.mm.3d)；评估方法见 [具身智能评测与安全评估](topic:ev.eval.embodied)；VLM/视觉编码见 [视觉语言模型](topic:core.mm.vlm) 与 [视觉表征与编码](topic:core.mm.vision)；强化学习算法见 [强化学习与大模型强化学习](topic:core.rl.foundations) 与 [离线 RL 与模仿学习](topic:core.rl.offline)。本主题不复制上述主题正文。

## 知识树：七个单元的分工

| 顺序 | 知识单元 | 解决的问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [视觉-语言-动作模型范式](unit:core.mm.embodied.vla) | 动作如何从 VLM 输出？ | RT-1/RT-2、OpenVLA、Octo、π0；动作离散化/流匹配、动作块与延迟 |
| 2 | [机器人数据、跨形态与泛化](unit:core.mm.embodied.data) | 数据从哪来、如何跨机器人？ | 遥操作/仿真/视频数据、动作空间归一化、形态适配、混合与泛化评测 |
| 3 | [端侧与手机端多模态模型](unit:core.mm.embodied.edge) | 如何在低算力部署？ | 小模型/蒸馏/量化、视觉 token 压缩、内存/带宽/延迟预算、端云分工 |
| 4 | [实时控制、安全与评测挑战](unit:core.mm.embodied.challenges) | 如何可靠安全闭环？ | 控制频率/延迟、分布偏移、失败恢复、安全约束、sim-to-real 评测 |
| 5 | [生成式动作策略：扩散、ACT 与流匹配](unit:core.mm.embodied.policy) | 如何处理多峰动作与动作块？ | 扩散/ACT/流匹配、时间集成、观测年龄/延迟权衡、多峰 vs 回归 |
| 6 | [灵巧操作、触觉与接触丰富控制](unit:core.mm.embodied.contact) | 接触/滑移/力如何控制？ | 摩擦锥/力闭合、阻抗/力控、触觉表征、滑移检测、接触 sim-to-real |
| 7 | [腿足运动、全身控制与移动操作](unit:core.mm.embodied.locomotion) | 双足/四足如何动态平衡与操作？ | 浮动基、LIPM/ZMP/捕获点、MPC/WBC、并行 RL、loco-manipulation |

**主线**：单元 1–4 建立“模型—数据—端侧—闭环”的整体地图；单元 5–7 深入生成式动作、接触/触觉与动态运动三类物理能力。推荐首次学习顺序 1→2→4→3→5→6→7；若已有 VLA/视觉背景，可从 5/6/7 的失效问题切入，再回看 1–4；若做 RL 控制，可从 7 入手并回看 2/4/5，同时按需阅读 [机器人物理控制、世界模型与安全](topic:core.mm.robot) 的 Sim-to-Real 与物理安全单元。

## 技术演进与核心张力

2022–2023 年 RT-1/RT-2 与 Open X-Embodiment 把大规模机器人演示、Transformer 与 VLM 动作 token 化连起来；2023–2024 年 ACT、Diffusion Policy、Octo 与 π0 展示动作块、扩散/流匹配动作头与跨形态数据；2025 年 Gemini Robotics/Gemini Robotics 1.5、GR00T N1、π0.5 等推进具身推理、跨形态迁移与开放世界泛化（[预印本](source:gemini-robotics15-2025)、[预印本](source:gr00t-n1-2025)、[预印本](source:pi05-2025)）。触觉/灵巧操作综述（[预印本综述](source:tactile-robot-learning-2026)、[预印本综述](source:hierarchical-dexterous-2026)）与人形运动/操作综述（[预印本综述](source:humanoid-loco-manipulation-2025)）把接触/触觉、分层灵巧操作与全身控制带到前沿。核心张力包括：离散动作 token vs 连续生成式动作头；端到端 VLA vs 分层控制/技能；数据规模 vs 数据质量/跨形态标准化；通用模型 vs 本体专用控制/实时约束；演示/仿真成功 vs 真机/现场可靠。

## 先修、关联与学习成果

先修：VLM/视觉编码（[视觉语言模型](topic:core.mm.vlm)）、强化学习与模仿学习（[离线 RL 与模仿学习](topic:core.rl.offline)、[强化学习基础](topic:core.rl.foundations)）、3D 感知（[3D 视觉](topic:core.mm.3d)）、生成模型（[扩散、流匹配与生成模型](topic:core.mm.generation)）、系统/推理（[端侧与边缘推理](topic:sys.inf.edge)）。关联：[具身评测](topic:ev.eval.embodied)（如何验证）、[机器人物理控制/世界模型/安全](topic:core.mm.robot)（预测/迁移/安全机制）、[Agent 安全](topic:ev.safe.agent)（权限/运行时）、[世界模型](topic:agt.found.world)（规划/想象）、[机器人数据](topic:core.pretrain.sources)（数据治理/许可）。

学习成果：① 能解释 VLA、生成式动作、接触/触觉与腿足运动的核心机制/假设；② 能推导动作离散化/流匹配、摩擦/阻抗、捕获点与延迟/动作块权衡；③ 能分析跨形态数据、闭环延迟、接触失败与运动稳定性；④ 能比较回归/扩散/流匹配/ACT、模型控制/RL/WBC、不同数据混合与端侧部署；⑤ 能独立判断一个“演示/仿真/动作策略”声明是否足以支持部署，并知道下一步应查 [Sim-to-Real](topic:core.mm.robot)、[评测](topic:ev.eval.embodied) 还是 [安全](unit:core.mm.robot.safety)。

## 研究前沿与开放问题

前沿专题包括：VLA 基础模型与跨形态后训练；生成式动作头与少步实时推理；触觉/灵巧操作与接触基础模型；人形全身控制/移动操作；机器人数据配方与数据飞轮；端侧实时部署；长程记忆/规划。开放问题：动作表示与跨形态泛化；接触/触觉/柔顺的仿真与学习；VLA 的闭环稳定性与安全；分层/端到端架构接口；数据/模型/本体/安全的协同设计；从研究 demo 到可审计、可维护、可回滚的部署。阅读时请区分同行评议、预印本、技术报告与公司自报 demo；本主题不复制论文摘要，具体方法与证据由各单元展开，预测/迁移/安全与评测分别见 [机器人物理控制](topic:core.mm.robot) 与 [具身评测](topic:ev.eval.embodied)。

---
uid: sys.train.rl-infra
kind: topic
title: "RL 训练系统与 Rollout"
description: "从 rollout 生成、权重同步、verl 与 OpenRLHF 编排到异步策略滞后和 Agentic 环境，建立 RL 训练系统的资源画像、一致性边界与演进地图。"
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

预训练把算力花在密集矩阵乘上；RL 后训练每一步都要让策略在线生成样本（rollout），经奖励、参考模型与策略更新后，再把新权重送回生成引擎。由此产生新矛盾：rollout 的 decode 受显存带宽与 KV 容量限制，训练受算力限制；训练与推理布局不同，权重必须重排；分离池互相空转，异步重叠又让样本来自旧策略；多轮工具调用把瓶颈转到沙箱并发、轨迹掩码与训练—推理不一致。

本模块回答样本如何生成、权重如何换版、多角色如何编排、异步如何影响样本效率、多轮环境如何接入。学完应能估算 rollout/训练步时间、重排与同步流量、控制面 RPC 代价、策略滞后与方差，并评估 Agentic RL 的轨迹吞吐与一致性风险。

本模块的**唯一归属**是 RL 训练系统编排；RL 目标与算法归 [大语言模型的强化学习](topic:core.rl.llm-rl) 与 [可验证奖励强化学习](topic:core.rl.rlvr)，训练并行归 [并行策略](topic:sys.train.parallel)，引擎调度与内核归 [推理引擎](topic:sys.inf.engine)，服务化治理归 [推理服务系统](topic:sys.inf.serving)。

## 知识树：五个单元的分工

五个单元沿“样本生成—权重回流—数据流编排—时间维度—环境维度”展开，前两个建立单步系统能力，第三个组织多角色，后两个推向异步与多轮。

| 顺序 | 知识单元 | 覆盖内容与边界 |
| --- | --- | --- |
| 1 | [Rollout 生成与推理引擎](unit:sys.train.rl-infra.rollout) | 解码带宽与 KV 公式、长思维链容量、采样对齐、colocate 与分离池的 GPU 秒守恒 |
| 2 | [权重同步与并行重排](unit:sys.train.rl-infra.weightsync) | 训练/推理布局映射、全量 AllGather 与直接重排对比、同步频率、BF16→FP8/AWQ |
| 3 | [编排框架：verl 与 OpenRLHF](unit:sys.train.rl-infra.orchestration) | 单控制器 actor/资源池、Ray 四角色、PPO/GRPO/DPO、RPC 与数据搬运开销 |
| 4 | [异步 rollout 与策略滞后](unit:sys.train.rl-infra.async) | IS 与裁剪、ESS、配比—周期—滞后权衡、staleness、版本化与部分回放 |
| 5 | [Agentic RL 训练系统](unit:sys.train.rl-infra.agentic) | 三平面解耦、沙箱并发、partial rollout 与 mask、训练—推理不一致、轨迹 goodput |

<figure class="theory-figure">
<svg viewBox="0 0 680 112" role="img" aria-labelledby="rl-map-t rl-map-d" xmlns="http://www.w3.org/2000/svg" font-size="12">
<title id="rl-map-t">RL 训练系统五个单元关系</title>
<desc id="rl-map-d">单元 1 生成，2 权重同步，3 编排，4 异步滞后，5 Agentic 环境；回环箭头表示权重与样本版本回流。</desc>
<rect x="6" y="18" width="118" height="46" rx="8" fill="#eef6f4" stroke="#057465"/>
<text x="16" y="46">1 Rollout</text>
<rect x="140" y="18" width="118" height="46" rx="8" fill="#f6f8fb" stroke="#8aa0b3"/>
<text x="150" y="46">2 权重同步</text>
<rect x="274" y="18" width="118" height="46" rx="8" fill="#f6f8fb" stroke="#8aa0b3"/>
<text x="284" y="46">3 编排</text>
<rect x="408" y="18" width="118" height="46" rx="8" fill="#fff7ea" stroke="#b57b22"/>
<text x="418" y="46">4 异步滞后</text>
<rect x="542" y="18" width="118" height="46" rx="8" fill="#eef2fb" stroke="#4a63a8"/>
<text x="552" y="46">5 Agentic</text>
<g stroke="#586779" fill="none">
<path d="M124 41 H138"/><path d="M258 41 H272"/><path d="M392 41 H406"/><path d="M526 41 H540"/>
<path d="M601 64 V96 H65 V66"/>
</g>
</svg>
<figcaption>图 1：五个单元沿 RL 训练闭环分工，回环表示权重与样本版本回流。</figcaption>
</figure>

前三个单元给出单步闭环的物理与工程结构，第四个引入时间与版本，第五个引入环境与多轮轨迹。

## 在技术演进主线中的位置

2024 年主线是把多角色与混合引擎编排起来：HybridFlow 用单控制器 + actor + 资源池表达数据流，并以 3D-HybridEngine 重排权重（[HybridFlow](source:verl-2024)，预印本，2024）；OpenRLHF 用 Ray 调度四角色并接入 vLLM（[OpenRLHF](source:openrlhf)，预印本，2024）；ReaL 把参数重分配做成系统原语。2025 年起，RLVR 把回答推向数万 token（[DeepSeek-R1](source:deepseek-r1-2025)，技术报告/预印本，2025），AReaL 将生成与训练解耦为异步流水线（[AReaL](source:areal-2025)，预印本，2025），PipelineRL 在长序列中途 in-flight 更新权重；Agent Lightning 解耦任意 Agent 执行与训练（[Agent Lightning](source:agent-lightning-2025)，预印本，2025），SkyRL-Agent 做多轮轨迹级调度，IsoExec 直指训练—推理不一致（[IsoExec](source:isoexec-2026)，预印本，2026）。脉络见 [大模型训练系统演进主线](story:sys.train)。

## 先修、关联与岗位路线

硬先修是 [并行策略](topic:sys.train.parallel) 与 [推理引擎](topic:sys.inf.engine)：前者提供 DP/FSDP、TP、PP 与通信原语，后者提供连续批处理、KV 管理与采样参数语言；算法背景读 [大语言模型的强化学习](topic:core.rl.llm-rl) 与 [可验证奖励强化学习](topic:core.rl.rlvr)。

| 关联 | 关系 | 分工 |
| --- | --- | --- |
| [并行策略](topic:sys.train.parallel) / [推理引擎](topic:sys.inf.engine) | 先修 | 训练布局与通信、引擎调度与 KV；本模块讲重排与编排 |
| [大语言模型的强化学习](topic:core.rl.llm-rl) / [可验证奖励强化学习](topic:core.rl.rlvr) | 算法 | 目标、优势与奖励；本模块讲训练信号的组织与校正 |
| [Agent 基础设施运行时](topic:agt.infra.runtime) / [Agent 执行循环](topic:agt.harness.loop) | 跨领域 | 沙箱隔离与状态机；本模块讲 rollout 环境调度与版本 |

岗位路径上，本主题对应**强化学习工程师**（`rl` 的 Agentic RL 与训练系统阶段）与 **AI Infra 工程师**（`ai-infra` 的训练效率与 RL 训练系统阶段），见 [强化学习工程师](path:rl) 与 [AI Infra 工程师](path:ai-infra)。

## 学习路线与学习成果

**路线 A（完整学习）** 按 1→5 阅读，依次手算 rollout/训练占比、权重重排流量、控制面 RPC、ESS 与配比—滞后表、沙箱并发与长轨迹 mask；每遇到“更快”的方案，先写出工作量下界与滞后/一致性代价。

**路线 B（性能诊断）** rollout 占 80% 看单元 1 的 KV 与并发；权重更新后抖动看单元 2；控制进程 CPU 高看单元 3；异步后奖励不稳看单元 4；多轮任务 GPU 空等看单元 5 的沙箱与一致性。

**路线 C（研究入门）** 精读 2024–2026 的单控制器/资源池、参数重分配、异步流水线、in-flight 更新、Agentic 轨迹与一致性工作，核对模型、GPU、精度、序列长度与基线，不把单次加速比当规律。

**可观察成果**：能估算 rollout/训练占比并选择 colocate 或分离池；能画出 FSDP/TP/PP 到推理 TP/EP 的映射并算重排流量；能估算 RPC 与数据搬运代价；能写出 IS/裁剪目标、计算 ESS 与平均 token 滞后；能设计 Agentic 三平面系统、计算沙箱下界并列出不一致来源与度量。

## 研究前沿与开放问题

前沿有三条线。**编排与资源复用**：HybridFlow 与 OpenRLHF 建立可组合数据流，ReaL 把参数重分配做成原语（[HybridFlow](source:verl-2024)；[OpenRLHF](source:openrlhf)）；争议在于单控制器 colocate 与完全解耦异步分布式谁更适合超大规模。**异步与长序列流水线**：AReaL、PipelineRL 从滞后控制与 in-flight 更新切入，DeepSeek-R1 的长思维链让 KV 与生成长度成为主瓶颈（[AReaL](source:areal-2025)；[DeepSeek-R1](source:deepseek-r1-2025)）；开放问题包括 token 级滞后与数值不一致的联合方差、部分轨迹 KV 跨版本复用、同步周期与配比自动选择。**Agentic 与一致性**：Agent Lightning 解耦多轮执行与训练，IsoExec 试图从执行路径消除不一致（[Agent Lightning](source:agent-lightning-2025)；[IsoExec](source:isoexec-2026)）；开放问题包括抗作弊可验证奖励、沙箱弹性与长尾调度、模板/tokenizer/logprob/MoE 路由/精度差异的完整消除、统一轨迹接口与轨迹级 goodput 标准。

## 单元阅读顺序与检查方式

1. [Rollout 生成与推理引擎](unit:sys.train.rl-infra.rollout)（order 1）——复算 7B 示例占比，写出 KV 公式并解释 GPU 秒下界。
2. [权重同步与并行重排](unit:sys.train.rl-infra.weightsync)（order 2）——画出 FSDP-16 到 TP=4 的映射，算重排流量与 FP8 转换代价。
3. [编排框架：verl 与 OpenRLHF](unit:sys.train.rl-infra.orchestration)（order 3）——说明单控制器与 Ray 四角色数据流，手算 RPC 开销，区分 PPO/GRPO/DPO。
4. [异步 rollout 与策略滞后](unit:sys.train.rl-infra.async)（order 4）——推导 IS 方差与 ESS，填出配比—滞后表，设计 staleness 与版本化。
5. [Agentic RL 训练系统](unit:sys.train.rl-infra.agentic)（order 5）——用 Little 定律估算沙箱与轨迹吞吐，指出 mask 分母影响，列出不一致来源与对策。

检查：能否解释 rollout 占 85% 时的优化顺序，并区分奖励停滞是滞后、版本错乱还是数值不一致？

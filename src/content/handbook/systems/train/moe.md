---
uid: sys.train.moe
kind: topic
title: "混合专家（MoE）训练系统"
description: "从路由、全对全通信、负载均衡、专家放置到 grouped GEMM 与 FP8 吞吐，建立把稀疏专家模型放进多机集群并稳定训练的系统地图与单元导航。"
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

MoE 让每个 token 只激活少量专家，把总参数量与每 token 计算量解耦：DeepSeek-V3 有 671B 总参数、每 token 只激活 37B；Qwen3 的 MoE 系列用 128 个专家、每 token 激活 8 个。但“参数大、激活小”不会自动变成“训练便宜”：token 要按路由去专家所在 GPU 再回来（两次 all-to-all），负载不均会变成最慢 rank 的长尾，容量因子、专家放置、grouped GEMM、FP8 与 4D 并行共同决定吞吐与稳定性。本模块回答：**如何把稀疏专家的模型结构，落成一套在集群上跑得快、算得对、失稳可诊断的训练系统？**

学完应能：① 推导 EP all-to-all 的字节/延迟与容量因子影响，理解节点受限路由、DeepEP 与 DualPipe 的收益条件；② 比较辅助损失、无辅助损失偏置、冗余专家与 EPLB 分层重排，针对 NVLink 域/节点/rail 设计专家放置；③ 按激活参数核算 MoE FLOPs/MFU，解释 FP8 专家 GEMM 与低精度通信的风险，设计负载、路由与 loss 稳定性的监控与回滚。

本模块只讲 MoE 的**训练系统**；路由/门控与缩放律在 [混合专家模型（MoE）](topic:core.arch.moe)，推理在 [MoE 推理与专家并行](topic:sys.inf.moe)。

## 知识树：四个单元的分工

四个单元按“怎么搬 → 怎么匀 → 怎么算 → 怎么配平与扩产”排列，见图 1。

| 顺序 | 知识单元 | 核心问题与产出边界 |
| --- | --- | --- |
| 1 | [专家并行与 All-to-All 通信](unit:sys.train.moe.comm) | dispatch/combine 字节与延迟、容量因子放大、两级路由、DeepEP 高低延迟模式、DualPipe 气泡；不展开路由算法与 EPLB |
| 2 | [负载均衡、EPLB 与专家放置](unit:sys.train.moe.balance) | 负载指标/丢弃率、辅助损失 vs 无辅助损失偏置、EPLB 分层重排、拓扑放置与迁移边界 |
| 3 | [MoE 内核、token 置换与路由重放](unit:sys.train.moe.kernels) | 连续布局/对齐 padding、融合 dispatch/combine、共享/细粒度专家内核、路由重放、显存峰值与微基准 |
| 4 | [MoE 训练配方、FP8 与吞吐](unit:sys.train.moe.training) | 4D 与每卡显存、FP8 配方/累加、激活参数 FLOPs/MFU、监控回滚、upcycle/持续预训练 |

<figure class="theory-figure">
<svg viewBox="0 0 720 150" role="img" aria-labelledby="moe-map-title moe-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="moe-map-title">MoE 训练系统四个单元的关系</title>
<desc id="moe-map-desc">四个单元从左到右为：专家并行与全对全通信、负载均衡与专家放置、MoE 内核与路由重放、训练配方与吞吐。通信单元提供字节与拓扑模型，负载均衡单元决定专家负载与位置，内核单元把布局转成 grouped GEMM，训练单元组合四维并行、精度与稳定性。</desc>
<defs><marker id="moe-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="10" y="42" width="150" height="68" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="22" y="68">1 EP 与 all-to-all</text><text x="22" y="88" font-size="11" fill="#586779">字节 · 两级路由 · DualPipe</text>
<rect x="188" y="42" width="160" height="68" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="200" y="68">2 负载均衡与放置</text><text x="200" y="88" font-size="11" fill="#586779">容量 · 偏置 · EPLB · 拓扑</text>
<rect x="376" y="42" width="150" height="68" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="388" y="68">3 内核与路由重放</text><text x="388" y="88" font-size="11" fill="#586779">置换 · grouped GEMM</text>
<rect x="554" y="42" width="156" height="68" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="566" y="68">4 配方、FP8 与吞吐</text><text x="566" y="88" font-size="11" fill="#586779">4D · MFU · 稳定性</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none" marker-end="url(#moe-arrow)">
<path d="M160 76 H186"/><path d="M348 76 H374"/><path d="M526 76 H552"/>
</g>
</svg>
<figcaption>图 1：四个单元从通信与拓扑模型出发，依次处理负载与放置、内核布局与路由重放、4D 组合与精度稳定性。</figcaption>
</figure>

## 在技术演进主线中的位置

GShard（2020）与 Switch Transformers（2021）奠定容量因子、辅助损失与 top-1 路由；DeepSpeed-MoE（2022）把 MoE 并行做成框架能力。2024 年后：DeepSeekMoE（ACL 2024）的细粒度/共享专家让每专家 token 数变少、grouped GEMM 的 padding 与权重带宽问题突出；DeepSeek-V3（2024）把 671B/37B 模型用 16 路 PP、64 路 EP、ZeRO-1 DP 在 2048 张 H800 上训练 14.8T token，提出无辅助损失偏置、节点受限路由、FP8 与 DualPipe，报告无不可恢复 loss spike、无回滚；2025 年 DeepEP、EPLB、DualPipe 开源，Qwen3 给出 128 专家/激活 8 个的开放 MoE 系列；2026 年 Expert Coupling 与 Olmo-core 等预印本继续推进放置、重排与训练栈。系统含义：**MoE 训练的瓶颈从“路由算法”转向“路由 × 通信 × 负载 × 放置 × 内核 × 精度”的联合优化**；更长脉络见 [大模型训练系统演进主线](story:sys.train)。

## 先修、关联与岗位路线

硬先修是 [并行策略](topic:sys.train.parallel)（尤其 [专家并行（EP）](unit:sys.train.parallel.ep)）与 [集合通信与重叠](topic:sys.train.communication)；路由定义见 [混合专家模型（MoE）](topic:core.arch.moe)；内核与低精度需要 [GPU 编程与算子](topic:sys.hw.kernels) 与 [低精度数值格式与训练数值](topic:sys.hw.precision)。

| 相关主题 | 关系 | 分工 |
| --- | --- | --- |
| [混合专家模型（MoE）](topic:core.arch.moe) | 上游架构 | 路由/门控、辅助损失、专化、缩放律；本模块只讲系统 |
| [专家并行（EP）](unit:sys.train.parallel.ep) | 先修基础 | 专家分片与容量因子定义；细节指向本模块 |
| [集合通信与重叠](topic:sys.train.communication) | 先修基础 | 集合原语、NCCL/NVSHMEM、重叠；MoE 字节与 DeepEP 在本模块 |
| [MoE 推理与专家并行](topic:sys.inf.moe) | 下游应用 | 推理 PD 分离、专家分页、冗余调度；本模块只讲训练 |

岗位路径：**大模型预训练工程师**、**AI Infra 工程师**与 **RL 工程师**的核心或进阶知识，见 [预训练岗位路径](path:pretraining)、[AI Infra 岗位路径](path:ai-infra) 与 [强化学习岗位路径](path:rl)。

## 学习路线与学习成果

**路线 A（首次系统学习）。** 按 1→2→3→4 阅读：先手算 dispatch/combine 字节与容量因子，再推导丢弃率与 EPLB 放置，接着把布局落到 grouped GEMM 与路由重放，最后在 4D 组合与 MFU 收口。

**路线 B（从性能问题切入）。** step 时间抖动或 all-to-all 慢，先读单元 1 与单元 2；专家 GEMM 利用率低或显存峰值高，读单元 3；FP8 loss 不稳或 MFU 口径争议，读单元 4。

可观察成果：① 能推导字节、容量因子与丢弃率、EP/DP 互换下的每卡状态；② 能比较辅助损失、无辅助损失偏置、冗余专家与 EPLB，并针对拓扑给出放置方案；③ 能按激活参数计算 MoE FLOPs/MFU，设计监控、回滚与 upcycle 约束清单。

## 研究前沿与开放问题

[DeepSeek-V3 技术报告](source:deepseek-v3-2024)（技术报告，arXiv 预印本，2024）公开 16 路 PP、64 路 EP、DualPipe、节点受限路由、FP8 与无辅助损失均衡；[DeepEP](source:deepep-repo)、[EPLB](source:eplb-repo)、[DualPipe](source:dualpipe-repo)（开源项目，2025，未同行评议）把通信、分层负载均衡/冗余专家、双向流水线重叠工程化；2026 年 [Expert Coupling](source:expert-coupling-2026)、[Olmo-core MoE](source:olmo-core-moe-2026)（预印本）推进放置、重排与开源训练栈。

开放问题：MoE MFU/goodput 统一口径；4D 与专家放置的自动搜索；无辅助损失偏置与 global-batch 辅助损失的长期行为；FP8/MXFP8/FP4 稳定性与长尾检测；训练侧冗余专家的梯度归约；upcycling 缩放律外推；路由重放与训练-推理一致性标准化。

## 单元阅读顺序与检查方式

1. [专家并行与 All-to-All 通信](unit:sys.train.moe.comm)（order 1）——复算单 token 字节与 DualPipe 气泡。
2. [负载均衡、EPLB 与专家放置](unit:sys.train.moe.balance)（order 2）——推导丢弃率，区分辅助损失与无辅助损失偏置。
3. [MoE 内核、token 置换与路由重放](unit:sys.train.moe.kernels)（order 3）——写出置换/grouped GEMM 流程，复算对齐 padding 与显存峰值。
4. [MoE 训练配方、FP8 与吞吐](unit:sys.train.moe.training)（order 4）——完成 4D 每卡状态手算与激活参数 MFU 计算。

检查：all-to-all 时间涨 30% 时先查路由/放置、容量 padding 还是网络拥塞？MFU 超过 100% 最可能是哪几处口径错误？把稠密检查点 upcycle 成 32 专家 MoE，检查点、优化器、EP 布局与路由预热各要改什么？
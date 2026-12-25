---
uid: sys.train.parallel
kind: topic
title: 并行策略
description: 把参数、激活、数据与序列维切分到多卡：系统拆解 DP/FSDP、TP、PP、SP/CP 与 EP 的切分对象、通信原语、显存公式与组合取舍，并给出按拓扑选择维度与诊断瓶颈的方法。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

一张 80 GB GPU 放不下 70B 模型的 1.12 TB 混合精度训练状态；但把模型硬拆到多卡不会自动变快：切错维度，层内 AllReduce 会吃掉大半步时间；微批太碎，气泡小了但 GEMM 效率崩了；序列维不切，128K 上下文激活直接 OOM。本模块回答：**给定模型、序列长度、精度与集群拓扑，沿哪些维度切、切多深、通信原语是什么、每卡放得下多少、代价是什么？** 五个单元分别切数据与模型状态（DP/FSDP）、层内矩阵与头（TP）、模型层（PP）、序列维（SP/CP）与 MoE 专家（EP）。

学完应能：① 写出五维的切分对象、通信原语、每步通信量与显存公式；② 针对给定模型与拓扑组合维度，手算显存、每层通信、气泡与扩展效率；③ 诊断显存不足、层内通信暴露、流水线气泡与专家负载不均并给出替代方案。

## 知识树：五个单元的分工

| 顺序 | 知识单元 | 核心产出 | 边界 |
| --- | --- | --- | --- |
| 1 | [数据并行（DP / FSDP）](unit:sys.train.parallel.dp) | 数据微批；状态分片。DDP AllReduce；ZeRO/FSDP 显存 $4+12/N$、$2+14/N$、$16/N$，每步约 $2M$/$3M$；FSDP1/FSDP2/HSDP、梯度累积 | 不展开层内、流水线与重算 |
| 2 | [张量并行（TP）](unit:sys.train.parallel.tp) | 层内权重、隐藏维、头。列+行并行一次 AllReduce；每层前向 2 次、反向 2 次；GQA/MQA/MLA 头数约束；NVLink 域饱和 | 不展开序列与流水线 |
| 3 | [流水线并行（PP）](unit:sys.train.parallel.pp) | 模型层。GPipe 气泡 $(p-1)/(m+p-1)$；1F1B 激活 $O(p)$；interleaved/Zero Bubble/DualPipe；PipeDream 权重陈旧 | 不重复 TP/DP |
| 4 | [序列并行与上下文并行（SP / CP）](unit:sys.train.parallel.sp-cp) | 序列维激活与 KV。SP 在 norm/dropout 处切序列；Ring/all-gather KV/Ulysses 通信量；因果掩码不均与 CP 度约束 | 长上下文归 longctx |
| 5 | [专家并行（EP）](unit:sys.train.parallel.ep) | MoE 专家与路由。top-$k$、all-to-all 字节、容量因子与丢 token、专家放置与组合 | EPLB/DeepEP 归 MoE 主题 |

<figure class="theory-figure">
<svg viewBox="0 0 700 140" role="img" aria-labelledby="par-t par-d" xmlns="http://www.w3.org/2000/svg">
<title id="par-t">并行策略五个维度</title>
<desc id="par-d">数据并行切数据与状态；张量并行切层内矩阵与头；流水线并行按层切 stage；序列并行与上下文并行切序列激活与 KV；专家并行切 MoE 专家并做 all-to-all。</desc>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="6" y="8" width="688" height="30" rx="6" fill="#eef6f4" stroke="#057465"/><text x="16" y="28">DP / FSDP：数据微批 · 参数 / 梯度 / 状态分片</text>
<rect x="6" y="50" width="130" height="40" rx="6" fill="#f6f8fb" stroke="#8aa0b3"/><text x="16" y="74">TP：层内矩阵</text>
<rect x="146" y="50" width="130" height="40" rx="6" fill="#f6f8fb" stroke="#8aa0b3"/><text x="156" y="74">PP：按层 stage</text>
<rect x="286" y="50" width="140" height="40" rx="6" fill="#f6f8fb" stroke="#8aa0b3"/><text x="296" y="74">SP / CP：序列维</text>
<rect x="436" y="50" width="130" height="40" rx="6" fill="#fff7ea" stroke="#b57b22"/><text x="446" y="74">EP：MoE 专家</text>
</g>
</svg>
<figcaption>图 1：五个维度分别切数据、层内、层间、序列与专家；TP 节点内、PP/DP/CP 跨节点、EP 匹配 NVLink/IB，通常组合使用。</figcaption>
</figure>

## 演进位置：从数据并行到 4D/5D 并行

模型增大后 Megatron-LM 用张量并行切分线性层与注意力头（[Megatron-LM](source:megatron-lm)，2019），GPipe 与 PipeDream 用微批流水线和 1F1B 按层切分（[GPipe](source:gpipe)，同行评议，NeurIPS 2019）。ZeRO/FSDP 逐级分片优化器状态、梯度与参数（[ZeRO](source:zero)，同行评议，SC 2020），Megatron-SC 把 TP+PP+DP 系统化为 3D 并行（[Megatron-SC](source:megatron-scale)，同行评议，SC 2021）。随后 Ring Attention 与 Ulysses 加入序列维（[Ring Attention](source:ring-attention)，同行评议，ICLR 2024），MoE 用专家并行与 all-to-all 扩展总参（[DeepSeek-V3](source:deepseek-v3-2024)，技术报告，2024）。2024–2026 年 FSDP2/DTensor 与 TorchTitan 把 per-parameter 分片与 TP/PP/CP 组合进 PyTorch 原生栈（[TorchTitan](source:torchtitan-2024)，预印本，2024）；万卡拓扑也成为并行策略兑现的关键。完整脉络见 [大模型训练系统演进主线](story:sys.train)。

## 先修、关联与岗位路线

硬先修是 [计算机网络](topic:fnd.eng.networks) 与 [注意力机制](topic:core.arch.attention)（多头、GQA/MLA、$O(S^2)$）。[集合通信与重叠](topic:sys.train.communication) 提供集合通信算法与 NCCL 机制，[显存管理与重计算](topic:sys.train.memory) 讲激活重算与 offload，[训练框架](topic:sys.train.frameworks) 把配置映射到代码，[长上下文训练系统](topic:sys.train.longctx) 与 [混合专家（MoE）训练系统](topic:sys.train.moe) 展开 CP/EP 端到端系统。本主题是 **大模型预训练工程师**、**AI Infra 工程师**与后训练/强化学习岗位的必学内容，见 [大模型训练系统](branch:sys.train)。

## 学习路线与学习成果

**路线 A（首次系统学习）。** 按 1→2→3→4→5 阅读：手算 ZeRO 三级显存与 $2M$/$3M$ 通信；手算一层 TP 的列/行并行与每层 2 次前向 AllReduce；推导 GPipe 气泡并用 1F1B 解释激活峰值；比较 SP/Ring/Ulysses 通信量与因果负载；算 EP 容量因子、丢 token 与 all-to-all 字节。

**路线 B（有训练经验）。** OOM 看 DP/FSDP 与显存主题；固定层变慢看 TP；GPU 空闲看 PP；序列加长爆显存看 SP/CP；MoE 吞吐抖动看 EP；再用训练框架把配置对上机制。

**路线 C（研究与架构）。** 精读 Megatron-SC、ZeRO、FSDP、GPipe/PipeDream、Ring Attention、DeepSeek-V3、MegaScale 与 Llama 3，核对 GPU 代际、精度、并行配置、批大小与序列长度，对“线性扩展”“零气泡”做定量反驳。

**学习成果**：① 能写任一并行方案的切分对象、通信原语、每卡每步字节与显存公式；② 能按模型与拓扑组合五维并手算显存、气泡与通信时间；③ 能诊断 TP 跨机、PP 气泡、FSDP 跨机 AllGather、CP 因果负载不均、EP 热点专家等瓶颈；④ 能区分总参/激活参数、标称/有效带宽、通信字节/暴露时间等口径。

## 研究前沿与开放问题

- **4D/5D 与自动分片**：FSDP2/DTensor 与 TorchTitan 把 per-parameter 分片与 TP/PP/CP 组合进 PyTorch 原生栈（[TorchTitan](source:torchtitan-2024)，预印本，2024）；GSPMD/Alpa 走编译式自动分片；Generalized TP 面向万亿参数（[Generalized TP](source:generalized-tp-2026)，预印本，2026）。开放问题：手工配置与自动搜索如何在可移植性、MFU 与时间到收敛间联合优化。
- **长上下文 CP 与 MoE EP**：Context Parallelism 推进到百万 token（[Context Parallelism](source:context-parallel-2024) 2024 预印本）；DeepSeek-V3 用细粒度专家、无辅助损失均衡与通信重叠训练 671B MoE（[DeepSeek-V3](source:deepseek-v3-2024)，技术报告，2024）；DeepEP/EPLB 提供 all-to-all 与负载均衡（[DeepEP](source:deepep-repo)，开源项目，2025）。开放问题：因果掩码均衡、变长序列并行与专家放置的联合求解。
- **通信重叠与低精度通信**：Zero Bubble 拆分反向压缩气泡（[Zero Bubble](source:zero-bubble-pp)，预印本，2023）；DualPipe 双向重叠通信（[DualPipe](source:dualpipe-repo)，开源项目，2025）；FSDP 布局感知集合与 4-bit TP 误差补偿仍在验证。**争议**：MFU 高是否等于成本低；自动并行能否追上手调；长上下文 CP 何时优于稀疏/线性注意力。

## 单元阅读顺序与检查方式

1. 数据并行（DP / FSDP，order 1）——DDP、ZeRO-2 与 ZeRO-3/FSDP 的切分对象与 $2M$/$3M$ 通信；手算 1.3B/70B；梯度累积与 FSDP1/FSDP2/HSDP。
2. 张量并行（TP，order 2）——列+行并行只通信一次；每层前向 2 次、反向 2 次 AllReduce；GQA 头数整除与 NVLink 域。
3. 流水线并行（PP，order 3）——推导 $(p-1)/(m+p-1)$ 气泡；1F1B 省激活；比较交错 1F1B、Zero Bubble、DualPipe 与 PipeDream 权重陈旧。
4. 序列并行与上下文并行（SP / CP，order 4）——区分 SP 与 CP；比较 Ring、all-gather KV、Ulysses；因果掩码 $2-1/c$ 不均与 ZigZag 均衡。
5. 专家并行（EP，order 5）——容量因子、丢 token 与 all-to-all 字节；专家放置与 TP/DP/PP 组合。

**检查方式**：① 自测题与手算例独立复算；② 给定“70B 模型、128K 序列、64 张 80 GB GPU、8 节点×8 卡、BF16”做并行配置，写出每卡显存、通信、气泡与瓶颈；③ 任选一个并行维，向下解释先修，向上说明所属主题与演进阶段；④ 对“FSDP 显存省了所以一定更快”“TP 越大越好”“SP 等于上下文并行”等说法给出反例与正确推导。

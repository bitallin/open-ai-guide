---
uid: sys.train.frameworks.megatron
kind: unit
title: "Megatron-LM / Megatron-Core"
description: "从张量并行线性层、序列并行与 1F1B/interleaved 流水线出发，推导 Megatron-LM 的显存与通信账本、分布式优化器和 4D 配置，并完成 70B 模型的手算与边界判断。"
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

一个 70B 稠密模型按 BF16 权重、BF16 梯度、FP32 主权重与 Adam 一阶/二阶矩估算，训练状态约需 $16\times 70\text{B}=1.12\text{ TB}$。即使有 512 张 80 GB GPU，单纯的数据并行仍然让每张卡保存整份状态，显存放不下；而把参数简单摊到多卡，又会遇到另一组矛盾：单层矩阵乘被切小后 GEMM 效率下降，层间流水出现填充与排空气泡，层内 AllReduce 可能暴露在关键路径上。Megatron-LM 的工程回答是一套可配置的并行组合：层内张量并行（Tensor Parallelism，TP）、层间流水线并行（Pipeline Parallelism，PP）、数据并行（Data Parallelism，DP）、激活序列并行（Sequence Parallelism，SP）以及可选的分布式优化器和专家并行（Expert Parallelism，EP）。

本单元不重复推导并行维度的通用原理，而是回答框架层的问题：**Megatron 把这些维度怎么落到代码与配置上，哪些通信是每层/每微批/每步发生，分布式优化器到底省了哪几字节，什么条件下它能换来更高的 MFU？** 学完本单元，你应能：

1. 写出列并行与行并行线性层的切分，说明 Megatron 每个 Transformer 层前向 2 次、反向 2 次 AllReduce 的来源，并计算每卡字节数。
2. 解释序列并行如何用 AllGather/ReduceScatter 替换 AllReduce、激活显存与流水线 P2P 为何按 TP 度下降，而总通信字节为何没有按比例减少。
3. 推导 GPipe、1F1B 与 interleaved 1F1B 的气泡公式，并在给定微批数与虚拟 stage 数时比较显存和气泡。
4. 说明 Megatron-Core 的 `TP/PP/DP/CP/EP` 配置、进程组映射与分布式优化器（`overlap_grad_reduce`、`overlap_param_gather`）的显存/通信账本。
5. 诊断小序列 TP 效率低、跨节点 TP 变慢、流水线气泡与 OOM 等典型配置，并判断何时不该选 Megatron。

## 先修与直觉

阅读本单元前，应先掌握 [并行策略](topic:sys.train.parallel) 中 [张量并行](unit:sys.train.parallel.tp)、[流水线并行](unit:sys.train.parallel.pp) 与 [序列并行/上下文并行](unit:sys.train.parallel.sp-cp) 的切分对象与通信原语，理解 [集合通信原语](unit:sys.train.communication.collectives) 中 Ring AllReduce/AllGather/ReduceScatter 的每卡数据量，并知道 [显存与重计算](topic:sys.train.memory) 里 16 字节/参数的来源。若对 AllReduce 的环状系数不熟，先回看通信单元。

直觉上，可以把 Megatron 想成一条按工序组织的工厂流水线：TP 把**同一道工序里的矩阵**按列或按行拆给多张卡，每张卡各算一段，再在工序内部对账（AllReduce）；PP 把**不同工序（层）**分给不同工位，微批像托盘一样沿流水线前进；DP 是同时开多条相同的线，每条线吃不同的数据；SP 则把每张工位上的**序列托盘**再切小，使激活不必整块压在单卡上。Megatron-Core 把这些工位、传送带（进程组）和对账方式做成可配置模块，但工位布局仍需要工程师设计。

这个直觉有三个边界。第一，TP 不减少同一批 token 的总计算量，它只改变每卡的 GEMM 形状和通信义务；TP 度越高，单次 GEMM 越小，NVLink 域之外的通信越慢。第二，PP 的气泡不是纯开销公式，它和微批数、stage 数、调度策略、激活显存互相牵制；气泡小往往意味着微批多、GEMM 小或激活高。第三，Megatron 不是自动并行器：QKV 头数、词表大小、层数、序列长度、batch 是否可整除，都会直接影响配置能否成立；它追求的是在给定模型结构下把硬件压到更高 MFU，而不是把模型结构隐藏起来。

## 定义、符号与假设

设稠密模型参数量为 $N$，层数为 $L$，隐藏维为 $h$，序列长度为 $S$，单卡微批为 $B$，全局批为 $G$（按序列计）。并行配置记为：

$$
t=\text{TP 度},\quad p=\text{PP 度},\quad d=\text{DP 度},\quad c=\text{CP 度},\quad e=\text{EP 度},\quad v=\text{虚拟 stage 数},
$$

世界规模满足 $W=t\,p\,d\,c$；EP 是数据并行组内再切专家，因此常写成 $d=e\cdot d_{\text{exp}}$，具体计数以所用版本为准。每卡的模型参数份额近似为 $N/(t p)$（CP 复制参数，embedding 与 LM head 往往另按词表切分，这里先忽略其特殊处理）。记每卡每步的微批数为

$$
m=\frac{G}{B\,d}.
$$

**混合精度训练状态假设**：BF16 权重 2 字节、BF16 梯度 2 字节、FP32 主权重 4 字节、Adam 一阶矩 4 字节、二阶矩 4 字节，合计

$$
b_{\text{state}}=2+2+4+4+4=16\ \text{字节/参数}.
$$

不计激活、通信缓冲、CUDA 工作区与框架临时张量；不开启分布式优化器时，每卡状态为

$$
M_{\text{base}}=\frac{16N}{t p}\ \text{字节}.
$$

**通信约定**：BF16 下单个激活张量 $[B,S,h]$ 的字节数为 $V_{\text{act}}=2BSh$。环状 AllReduce 的每卡发送量为 $2(d-1)/d$ 倍数据量，ReduceScatter 与 AllGather 各为 $(d-1)/d$ 倍数据量；以下忽略 NCCL 算法切换、树状算法、拓扑异构与延迟项，只做一阶带宽账。MLP 按 SwiGLU 或普通两层线性处理；反向按 2 倍前向估算。

**硬件前提**：手算部分假设每卡 BF16 有效算力 400 TFLOPS、每方向有效带宽 400 GB/s（NVLink 域内）与 50 GB/s（跨节点 IB）；这些是便于复算的假设值，不是某一型号的峰值承诺。真实设备需按厂商规格与实测带宽替换，并注意稠密/稀疏、FP16/BF16/FP8 口径不同。

## 张量并行、序列并行与流水线调度机制

### 层内切分与每层四次 AllReduce

以线性层 $Y=XW$ 为例。列并行把权重按输出维切成 $W_i\in\mathbb{R}^{h\times h'/t}$，每张卡用完整输入 $X$ 计算 $Y_i=XW_i$，输出按最后一维分片；行并行把输入和权重按输入维切分，每张卡计算部分和 $Z_i=X_iW_i$，最后用一次 AllReduce 求和。Megatron 把一个 Transformer 块的注意力与 MLP 都组织成“先列并行、再行并行”：

- 注意力：QKV 投影列并行（按头切），输出投影行并行；前向在输出投影后需要一次 AllReduce。
- MLP：上投影列并行，下投影行并行；前向在下投影后需要一次 AllReduce。
- 反向：行并行的输入梯度与列并行的权重梯度各需要一次 AllReduce，因此每个块前向 2 次、反向 2 次。

每次 AllReduce 的数据是 $[B,S,h]$，所以单层每卡的 TP 通信量为

$$
C_{\text{TP,layer}}
=4\cdot\frac{2(t-1)}{t}\cdot 2BSh
=16\,\frac{t-1}{t}\,BSh\ \text{字节}.
$$

反向的精确次数会因是否融合、是否使用序列并行、是否重算而略有差异；上式是 Megatron 系列文档与论文常用的第一阶模型。TP 度提高时，$(t-1)/t$ 趋近 1，通信量趋近每层 $16BSh$，而每卡 GEMM 的输出/输入维缩小到 $1/t$；当 $B\cdot S$ 较小时，GEMM 的 $M$ 维不足，Tensor Core 利用率下降，这是“TP 越高不一定越快”的计算侧原因。

### 序列并行：用显存和 P2P 换取同量通信

序列并行（SP）的动机是：TP 区域之外（LayerNorm、Dropout、残差等）的激活仍然按 $[B,S,h]$ 完整复制，当 $S$ 和 $L$ 较大时成为显存主项。SP 把这些激活沿序列维切成 $t$ 份，每张卡只保存 $[B,S/t,h]$；进入 TP 区域前用 AllGather 还原完整序列，出 TP 区域后用 ReduceScatter 把输出梯度按序列收回。前向的“列并行 AllGather + 行并行 ReduceScatter”与反向的“行并行 AllGather + 列并行 ReduceScatter”合计 8 次 $(t-1)/t$ 因子的集合通信，数据量仍是

$$
C_{\text{TP+SP,layer}}
=8\cdot\frac{t-1}{t}\cdot 2BSh
=16\,\frac{t-1}{t}\,BSh,
$$

与不开启 SP 的 4 次 AllReduce 相同。**SP 不把 TP 通信字节数乘除 $t$**；它减少的是激活显存（约 $t$ 倍）和流水线 stage 之间的激活 P2P 体积（同样约 $t$ 倍），并把通信拆成更容易与 GEMM 重叠的 AllGather/ReduceScatter。若把“通信量减半”当作 SP 的收益，就会错误估计其加速来源。

SP 下，每层若只保存输入（逐层激活检查点），每微批的激活约为

$$
M_{\text{act,layer}}\approx \frac{S}{t}\cdot B\cdot h\cdot 2\ \text{字节},
$$

而未开启 SP 时为 $2BSh$。注意这里的 $S/t$ 是**资源切分假设**：注意力内部仍需要在完整序列上计算（或由 CP/分块注意力另行处理），不能把 $S/t$ 误当成注意力计算量也降为 $1/t$。

### 流水线调度：GPipe、1F1B 与 interleaved 1F1B

把模型按层切成 $p$ 个 stage，每 stage 的计算时间记为 $t_s$，微批数为 $m$。GPipe 先填满整条流水线再排空，总时间约为 $(m+p-1)t_s$，气泡比例为

$$
\text{bubble}_{\text{GPipe}}
=\frac{(m+p-1)-m}{m+p-1}
=\frac{p-1}{m+p-1}.
$$

GPipe 的问题是同一 stage 要等所有微批完成后才能继续，激活随 $m$ 增长。1F1B（one-forward-one-backward）在稳态下交替做前向和反向，把每 stage 在飞微批数限制在约 $p$ 个，激活从 $O(m)$ 降到 $O(p)$，但填充/排空阶段仍在，气泡比例与 GPipe 同阶：

$$
\text{bubble}_{\text{1F1B}}=\frac{p-1}{m+p-1}.
$$

interleaved 1F1B 把每个物理 stage 再切成 $v$ 个虚拟 stage（模型层按轮转分配，例如 stage $s$ 持有第 $s,s+p,s+2p,\dots$ 层），从而在更细的粒度上交错前向/反向。Megatron-SC 给出的气泡近似为

$$
\text{bubble}_{\text{interleaved}}
=\frac{p-1}{m\,v+p-1},
$$

当 $v=1$ 时退化为非交错 1F1B。例如 $p=8,m=256$ 时，非交错气泡为 $7/263\approx 2.66\%$，$v=4$ 时为 $7/(1024+7)\approx 0.68\%$。代价是每个设备要管理 $v$ 份虚拟 stage 的激活、调度和 P2P 次数；在微批数 $m$ 较小或 $m$ 与调度不整除时，气泡收益会被额外通信、显存与调度开销抵消。Megatron-Core 通过虚拟流水线配置开启该模式，实际使用时必须核对微批数约束与显存峰值。

### 分布式优化器与进程组映射

Megatron 的分布式优化器把 FP32 主权重与 Adam 状态按 DP 组切分：梯度先做 ReduceScatter，每张卡只持有并更新自己那一份优化器状态和参数分片；随后通过 AllGather 把更新后的参数分片同步给 DP 组。其每卡模型状态近似为

$$
M_{\text{dist}}
=\frac{N}{t p}\left(2+\frac{2+12}{d}\right)
=\frac{N}{t p}\left(2+\frac{14}{d}\right)\ \text{字节}.
$$

与不开启分布式优化器的 $16N/(tp)$ 相比，优化器状态从 12 字节/参数降到 $12/d$，梯度从 2 字节降到 $2/d$，但 BF16 权重仍需保持完整。若同时打开 `overlap_param_gather`，参数也会逐层 AllGather、用后释放，常驻状态进一步接近 $16N/(tpd)$，代价是前向/反向出现频繁的参数 AllGather 与临时峰值缓冲。每步数据并行通信（按每卡参数份额 $N_r=N/(tp)$ 计）可由下式估计：

$$
C_{\text{DP,dist}}
\approx \frac{d-1}{d}\left(2N_r+2N_r\right)
=4\frac{d-1}{d}N_r\ \text{字节},
$$

其中一项是梯度 ReduceScatter，一项是参数 AllGather；它与普通 DDP 的梯度 AllReduce 同量级（AllReduce 为 $2(d-1)/d\times 2N_r$）。这说明“分布式优化器用通信换显存”：它通常不显著增加 DP 通信，但把优化器状态分片，并把参数 AllGather 的时机与计算重叠起来。

进程组映射决定了这些通信落在哪些物理链路上。Megatron-Core 用 `order` 控制并行维在全局 rank 上的排布，常见顺序为 `tp-cp-ep-dp-pp`：TP 维变化最快，因而 TP 组通常落在同一节点或同一 NVLink 域内；PP 维变化最慢，跨节点放置；DP 组则跨越副本。若自定义顺序把 PP 放到低位、TP 放到高位，原本应该走 NVLink 的 TP AllReduce 可能跨机，性能会显著下降。框架依赖 NCCL 建立各并行组的通信器，也依赖 rank 与 device 的绑定（`CUDA_VISIBLE_DEVICES`、`LOCAL_RANK`）才能让组内通信走对 NIC/NVLink。

## 配置、伪代码与复杂度

Megatron-Core 的配置通常由命令行/配置对象给出：`tensor_model_parallel_size`、`pipeline_model_parallel_size`、`data_parallel_size`、`context_parallel_size`、`expert_model_parallel_size`、`virtual_pipeline_model_parallel_size`（或按每虚拟 stage 层数间接设置），以及 `sequence_parallel`、`use_distributed_optimizer`、`overlap_grad_reduce`、`overlap_param_gather`、`fp8_format` 等开关。不同版本的字段名可能不同，阅读配置时应以仓库当版本文档为准。精度与内核方面，Megatron-Core 以 BF16/FP16 为主路径，并提供经 Transformer Engine 的 FP8 选项，以及融合 LayerNorm/RMSNorm、SwiGLU、FlashAttention 等算子；这些融合与低精度路径是它追求高 MFU 的一部分，但收益依 GPU 代际、形状与数值稳定性而定。

```text
输入: 模型 (L, h, 头数, 词表), 并行配置 (t, p, d, c, e, v),
      全局批 G, 微批 B, 序列 S, 精度与优化器选项
输出: 每步损失、参数分片与统计

1  assert W = t*p*d*c;  assert EP 整除 DP
2  按 order=tp-cp-ep-dp-pp 建进程组; rank -> (tp, cp, ep, dp, pp)
3  按 PP 把 L 层切成 p 个 stage; 每个 stage 再切成 v 个虚拟块
4  参数初始化: 列/行线性层按 TP 切; 词表嵌入与 LM head 按词表维切
5  m <- G / (B*d);  assert m 与 v 的调度约束
6  for step in 1..T:
7      zero_grad()
8      for i in 1..m:                    # 1F1B 或 interleaved 调度
9          前向: 逐层计算; 每层 2 次 AllReduce
10                (SP 时改为 AllGather + ReduceScatter)
11          若 PP 非末 stage: 把激活 P2P 发给下一 stage
12          反向: 每层 2 次 AllReduce; 梯度写入 reduce-scatter 缓冲
13         若 PP 非首 stage: 把激活梯度 P2P 发回上一 stage
14     分布式优化器: 对梯度分片做归约; 更新本卡优化器状态与参数分片
15     若 overlap_param_gather: 前/反向按层 AllGather 参数, 用后释放
16     记录 loss, tokens/s, MFU; 按间隔保存分布式检查点
```

复杂度上，忽略嵌入层后，单个稠密块的前向 FLOPs 约为 $2\cdot N_{\text{layer}}\cdot BS$（含反向约 $6\cdot N_{\text{layer}}\cdot BS$），其中 $N_{\text{layer}}$ 是该块参数量；每层 TP 通信字节为 $16(t-1)BSh/t$，与 $S$ 成正比；PP 气泡为 $(p-1)/(m+p-1)$（交错时为 $(p-1)/(mv+p-1)$）；每卡状态由 $M_{\text{dist}}$ 给出。一个受气泡与暴露通信影响的粗略下界是

$$
T_{\text{step}}\gtrsim
\frac{6 N G S}{W\,P_{\text{eff}}\,(1-\text{bubble})}
+\frac{C_{\text{TP,exposed}}+C_{\text{DP,exposed}}}{B_{\text{eff}}},
$$

其中 $P_{\text{eff}}$ 是每卡有效算力，$B_{\text{eff}}$ 是对应链路的有效带宽。这个式子只用于排序瓶颈：真实步时间还包含激活重算、数据加载、内核效率、流水线等待与非均匀层耗时。

## 手算示例：70B 模型的 4D 账本

取一个约 70B 的稠密模型：$L=80$、$h=8192$、64 个查询头、8 个 KV 头、FFN 中间维 28672（SwiGLU），BF16 训练，Adam。配置为 $t=8$、$p=8$、$d=8$、$c=1$，共 $W=512$ 张 GPU；$B=1$、$S=8192$、全局批 $G=2048$ 条序列。于是每步 token 数为

$$
G\cdot S=2048\times 8192=16{,}777{,}216,
\qquad
m=\frac{2048}{1\times 8}=256.
$$

**1. 参数与状态。** 每卡参数份额 $N/(tp)=70\text{B}/64=1.09375\text{B}$。不开启分布式优化器时，每卡模型状态为 $16\times 1.09375\text{B}=17.5\text{ GB}$。开启分布式优化器（DP=8）后，每参数字节为 $2+14/8=3.75$，所以

$$
M_{\text{dist}}=3.75\times 1.09375\text{B}=4.10\text{ GB}.
$$

若再打开参数 AllGather/释放，常驻平均值接近 $16/8=2$ 字节/参数，即 $2.19\text{ GB}$，但前向/反向需要为当前层临时凑出完整参数分片。

**2. 激活。** 假设逐层激活检查点只保存每层输入，并开启 SP。单个微批每层保存的激活为

$$
\frac{S}{t}\cdot B\cdot h\cdot 2
=\frac{8192}{8}\times 1\times 8192\times 2
=16\text{ MiB}.
$$

每 stage 有 $L/p=10$ 层；1F1B 稳态下约有 $p=8$ 个微批在飞，所以每卡激活约为 $10\times 8\times 16\text{ MiB}=1{,}280\text{ MiB}=1.25\text{ GiB}$。若不开 SP，则为 $10\times8\times 128\text{ MiB}=10\text{ GiB}$，相差 8 倍。另需注意：每个微批每卡的注意力分数若物化为 $[8\text{ 头},8192,8192]$，需 $8\times8192^2\times2\approx 1\text{ GiB}$；这也是必须使用 FlashAttention 类分块内核、不能简单按“注意力矩阵放得下”估算的原因。

**3. TP 通信。** 单次 AllReduce 的数据为 $V_{\text{act}}=2\times1\times8192\times8192=128\text{ MiB}$；每卡发送 $2\times7/8\times128=224\text{ MiB}$。每层 4 次共 $896\text{ MiB}$。每卡每步的 TP 通信量为

$$
896\text{ MiB}\times 10\times 256
=2{,}293{,}760\text{ MiB}
=2.1875\text{ TiB}\approx 2.41\text{ TB}.
$$

若 NVLink 域有效带宽为 400 GB/s，则大约需要 $2.41\text{ TB}/400\text{ GB/s}=6.0\text{ s}$。

**4. 计算与气泡。** 每步训练 FLOPs 用 $6ND$ 估算：

$$
6\times 70\times10^9\times16{,}777{,}216
\approx 7.05\times10^{18}\ \text{FLOPs}.
$$

分摊到 512 张卡、每卡有效 400 TFLOPS，计算时间下界为

$$
\frac{7.05\times10^{18}}{512\times400\times10^{12}}
\approx 34.4\text{ s}.
$$

因此 TP 通信若完全不能重叠，约占计算时间的 $6.0/34.4\approx17\%$；若能与 GEMM 重叠，则只暴露一部分。$p=8,m=256$ 时，非交错 1F1B 气泡为 $7/263\approx2.66\%$，$v=4$ 交错为 $7/(1024+7)\approx0.68\%$；后者看似更好，但每卡要多管理 4 份虚拟 stage，激活和调度也更复杂。

**5. 显存与规模的直觉。** 这个配置每卡状态约 4.10 GB、激活约 1.34 GB（1.25 GiB），再加上内核工作区、通信缓冲与嵌入层，仍远小于 80 GB。这说明在 512 卡上跑 70B 并不是“为了放得下”，而是为了把 16.78M token 的步计算摊到更多卡上；若缩到 128 卡（例如 $t=8,p=8,d=2$），每卡状态变成 $(2+14/2)\times1.09375\text{B}=9.84\text{ GB}$，步计算时间变为约 4 倍，TP 通信占比大致不变，但单步等待更长。扩展决策必须同时报告“每卡显存、步时间、TP 暴露通信、气泡”，不能只看其中一项。

## 变体、对比与权衡

**表 1：三种流水线调度的气泡与代价（$p$ 个 stage，$m$ 个微批，每 stage 切 $v$ 个虚拟块）**

| 调度 | 气泡近似 | 激活/显存特征 | 适用条件与代价 |
| --- | --- | --- | --- |
| GPipe | $(p-1)/(m+p-1)$ | 保存较多微批激活，随 $m$ 增长 | 实现简单；大 $m$ 时激活压力大，通常不作为大规模默认 |
| 1F1B（非交错） | $(p-1)/(m+p-1)$ | 稳态在飞微批约 $p$，激活 $O(p)$ | 大模型预训练常用；气泡与 $m$ 强相关，需足够大 $m$ |
| interleaved 1F1B | $(p-1)/(mv+p-1)$ | 每设备有 $v$ 个虚拟块，调度/激活压力上升 | 气泡按 $v$ 缩小；代价是更多 P2P 事件、调度约束与显存 |

**表 2：Megatron-Core 并行维度的配置与通信映射**

| 维度 | 切分对象 | 框架配置概念 | 主要通信与约束 |
| --- | --- | --- | --- |
| TP | 层内权重、注意力头、隐藏维 | `tensor_model_parallel_size` | 每层前向 2 次、反向 2 次 AllReduce；头数/词表需可整除；宜留在 NVLink 域 |
| SP | TP 区域的激活序列维 | `sequence_parallel` | AllGather/ReduceScatter；激活与 PP P2P 约降 $t$ 倍，总 TP 通信字节基本不变 |
| PP | 模型层（stage） | `pipeline_model_parallel_size`、虚拟 stage 配置 | 激活/梯度 P2P；气泡由 $p,m,v$ 决定；跨节点放置 |
| CP | 序列维的注意力计算 | `context_parallel_size` | Ring/分块注意力通信；受因果掩码负载与序列长度影响，详见长上下文主题 |
| DP | 数据微批与优化器状态 | `data_parallel_size`、分布式优化器 | 梯度 ReduceScatter/AllGather；状态分片省显存，通信与 DDP 同阶 |
| EP | MoE 专家 | `expert_model_parallel_size` | dispatch/combine all-to-all；属于 MoE 主题，需与 DP/拓扑联合设计 |

Megatron-Core 的定位是**高性能、可组合、与模型代码耦合**。它把 Transformer 块、线性层、流水线调度、分布式优化器、融合算子、FP8 路径（经 Transformer Engine）与数据加载做成可配置组件；代价是模型结构要适配（自定义注意力、MoE、状态空间层等往往需要改模型代码或写并行包装），调试需要同时读框架日志、NCCL 拓扑与配置对象。若团队目标是快速试验或模型结构频繁变化，FSDP2/TorchTitan 的原生栈或 DeepSpeed 的配置化封装通常更省工程；若目标是万卡规模、追求每卡 MFU、且有稳定的模型结构与内核团队，Megatron-Core 仍是常见选择。

## 常见误区、反例与失效条件

1. **误区：3D 并行开了就更快。** 反例：在 $B=1,S=1024,h=4096$、TP=8 的小模型上，单层 GEMM 的 $M$ 维只有 1024，每张卡还要做 4 次 AllReduce；计算时间可能只比 TP=1 少一半，通信和内核启动却翻倍，端到端更慢。正确判断要同时看每卡显存、GEMM 形状、AllReduce 字节与有效带宽，而不是只看并行度。

2. **误区：SP 把 TP 通信量降为 $1/t$。** 如上式，SP 的 AllGather/ReduceScatter 总量与不开启 SP 的 AllReduce 相同；它省的是激活显存和流水线 P2P。反例：把 SP 当作“免费通信压缩”而把 $S$ 拉到 32K，会发现 TP 通信字节仍按 $BSh$ 增长，真正下降的是激活驻留和 P2P；若带宽没有增加，长序列仍可能被 TP 通信卡住。

3. **误区：interleaved 1F1B 气泡小，所以总是更优。** 反例：$p=8,m=16,v=4$ 时，气泡从 $7/23\approx30\%$ 降到 $7/(64+7)\approx9.9\%$，但每卡要保存 4 个虚拟块的激活，且 $m$ 必须与调度整齐对齐；若 $m$ 不能整除或显存已接近上限，额外显存和 P2P 事件会吃掉收益，甚至因 OOM 退回非交错方案。选择前应先用公式核对能用多少 $m$，再核对激活峰值。

4. **误区：分布式优化器只和优化器状态有关。** 关闭 `overlap_param_gather` 时，BF16 权重仍是完整的 $2N/(tp)$；只有开启参数分片/AllGather，常驻权重才接近 $16N/(tpd)$，但前向/反向会额外出现每层 AllGather 与临时缓冲。反例：某配置在打开分布式优化器后仍 OOM，是因为只计入了“省下的 12 字节”，没有计入完整权重和通信缓冲；或者打开了参数 AllGather 却把 `stage3` 式的预取缓冲开得过大。

5. **误区：FP8/融合算子开关打开就必然提速。** Megatron-Core 的 FP8 依赖 Transformer Engine、Hopper 及后续 GPU、合适的 GEMM 形状与缩放策略；小 $B$、小 $m$、非对齐维度或异常值分布可能导致数值问题或效率下降。应逐层/逐配置验证 loss、梯度范数与吞吐，并准备 BF16 回退。类似地，融合算子减少的是内核启动与中间访存，若训练已经计算受限或形状不匹配，收益可能不可见。

6. **误区：进程组顺序只是实现细节。** 把 TP 维排到 rank 高位或把 PP/DP 排到低位，会让本应走 NVLink 的 TP 通信跨 IB，TP 成本可能放大一个数量级；反过来，PP 的 P2P 若在节点内、TP 跨节点，也会出现“通信量小而慢、通信量大而快”的错配。配置并行度前应先确认 `order` 与物理拓扑映射，并用 NCCL 日志或 profiler 验证实际通信路径。

## 2024 年后的前沿与开放问题

Megatron-LM 的学术源头是 [Megatron-LM](source:megatron-lm)（预印本，2019）与 [Megatron-SC](source:megatron-scale)（同行评议，SC 2021），后者系统化了 TP+PP+DP 的 3D 并行、1F1B 与 interleaved 1F1B 以及气泡/MFU 分析。2024 年后的工程形态主要由官方仓库 [NVIDIA Megatron-LM](source:megatron-lm-repo)（开源项目，2025）与工业技术报告推动：仓库持续把张量/流水线/上下文/专家并行、分布式优化器、融合内核与 FP8 路径做成模块化组件；[Llama 3 技术报告](source:llama3-2024)（技术报告，2024）把 TP/PP/DP 组合、检查点与集群可靠性作为大规模预训练的一等工程问题记录下来。两者都不是“万能加速器”：仓库行为随版本变化，技术报告的吞吐与 MFU 也绑定具体 GPU 型号、并行配置、序列长度与精度，不能直接外推。

流水线调度仍有活跃进展。[Zero Bubble Pipeline Parallelism](source:zero-bubble-pp)（预印本，2023）提出把反向拆成输入梯度与权重梯度两部分并重排调度，以进一步压缩气泡；[DeepSeek-V3 技术报告](source:deepseek-v3-2024)（技术报告，2024）则描述了 DualPipe 双向流水线与计算通信重叠的工程实践。这些方法表明“气泡”并非只能靠增大 $m$ 解决，但它们的收益依赖显存、调度实现与通信重叠，不能只按论文中的百分比搬到所有集群。

更远期的方向包括 [Generalized Tensor Parallelism](source:generalized-tp-2026)（预印本，2026）所代表的万亿参数、跨更大域的 TP 组织：它探索在 10+ EFLOP/s 规模上重新设计 TP 的切分与通信；这类结果尚需独立复现，且与具体硬件/网络强相关，阅读时应先核对测试配置与基线。开放问题包括：① 在给定模型、集群拓扑与预算下，TP/PP/DP/CP/EP 的最优组合及气泡、显存、通信的联合优化；② 分布式优化器与参数 AllGather 如何与 TP/PP 的通信重叠，而不互相争抢 NVLink/IB；③ FP8 与 MoE/EP 同时启用时的缩放、路由与数值稳定性；④ 万卡规模下的可复现性、配置版本管理与故障恢复；⑤ 手工 Megatron 配置与编译器自动分片（见 [TorchTitan 与 4D 并行](unit:sys.train.frameworks.torchtitan)）之间的自动化与性能边界。

## 自测与面试追问

以下 5 题按概念、计算、调度、诊断、设计递进，用于自测，不是企业真题。

**1. 概念：为什么 TP 通常放在节点内，而 PP 跨节点？** 要点：TP 每层都通信，字节量随 $BSh$ 增长且无法像 PP 那样只在 stage 边界发生；NVLink 域内带宽通常是跨节点 IB 的数倍到十倍，TP 对延迟和带宽都敏感。PP 只在 stage 边界传激活，且可以靠多微批隐藏；把 PP 放跨节点、TP 放节点内更符合“通信频率×字节量”的匹配原则。还要补充：TP 度受注意力头数/词表整除约束；跨节点 TP 的 GEMM 形状不变但通信路径变慢，通常先退回节点内 TP 再用 PP/DP 扩展。

**2. 计算：$t=4$、$B=1$、$S=8192$、$h=4096$、BF16，单个 Transformer 块前向+反向的 TP 通信每卡多少字节？** 要点：$V_{\text{act}}=2\times8192\times4096=67.1\text{ MB}$；每卡每次 AllReduce 发送 $2(t-1)/t\times V=2\times3/4\times67.1=100.7\text{ MB}$；每块 4 次共 $402.7\text{ MB}$。若 32 层、8 个微批，则每卡每步约 $402.7\text{ MB}\times32\times8=103.1\text{ GB}$（未计重叠与环系数细节）。

**3. 计算：$p=8$、$m=32$，GPipe/1F1B 与 interleaved $v=4$ 的气泡各是多少？如果 $m$ 只有 8，哪个更值得用？** 要点：$m=32$ 时非交错为 $7/(32+7)=17.9\%$，交错为 $7/(128+7)=5.2\%$；$m=8$ 时非交错为 $7/15=46.7\%$，交错为 $7/(32+7)=17.9\%$。$m$ 很小时交错的气泡收益仍明显，但要核对 $v$ 份虚拟 stage 的激活显存、P2P 次数与 $m$ 的整除/调度约束；若显存已满，应减小 $v$ 或增大 $m$（同时注意 GEMM 变小）。

**4. 诊断：把一个模型的 TP 从 8 提到 16（跨两节点）后，显存降了但吞吐下降 25%，可能原因是什么？** 要点：TP=16 使每层 AllReduce 跨 IB，带宽从 NVLink 域降到机间链路；单卡 GEMM 的 $N$ 或 $K$ 再减半，$M=B S$ 不变但小矩阵效率下降；若 KV 头数为 8，TP=16 需要复制 KV 头或改模型，可能报错/额外通信；SP 下 P2P 也跨节点；流水线 stage 与 micro-batch 可能不再匹配。排查：看 NCCL 带宽/时延与暴露时间、每层 GEMM 有效 TFLOPS、TP 组 rank 映射、头数整除、profiler 时间线。改进：退回 TP=8，用 PP/DP/CP 扩展，或改用更大的 $B/S$ 提高 GEMM 效率。

**5. 设计：13B 模型要在 64 张 80 GB 卡上训练，序列 8192，给出一组 TP/PP/DP 配置并说明显存与通信。** 要点：例如 TP=4、PP=2、DP=8，共 64 卡；每卡参数份额 $13\text{B}/(4\times2)=1.625\text{B}$；开启分布式优化器（DP=8）每参数 $2+14/8=3.75$ 字节，状态约 6.09 GB；激活按 SP+逐层检查点估算，注意 $L/p$ 层与在飞微批；TP 每块通信 $16\times3/4\times BSh$ 字节；若每卡显存充足，可把 PP 降到 1 以减小气泡，或把 DP 提高以增加吞吐；若 OOM，再增加 PP 或开启参数 AllGather。回答时必须给出具体数字、假设与验证方法（profiler、NCCL 日志、显存快照）。

## 参考资料与覆盖检查

- [Megatron-LM](source:megatron-lm)：预印本（arXiv，2019），张量并行线性层与 Transformer 切分的原始实现。
- [Megatron-SC](source:megatron-scale)：同行评议（SC 2021），TP+PP+DP 组合、1F1B/interleaved 1F1B、气泡与 MFU 分析。
- [NVIDIA Megatron-LM repository](source:megatron-lm-repo)：开源项目（2025），Megatron-Core 模块、配置与当前实现，使用前需核对版本。
- [Llama 3 Herd of Models](source:llama3-2024)：技术报告（2024），大规模预训练的并行、可靠性与工程记录。
- [Zero Bubble Pipeline Parallelism](source:zero-bubble-pp)：预印本（2023），气泡压缩的后续路线。
- [DeepSeek-V3 Technical Report](source:deepseek-v3-2024)：技术报告（2024），DualPipe 等流水线与通信重叠的工业证据。
- [Generalized Tensor Parallelism](source:generalized-tp-2026)：预印本（2026），万亿参数规模下 TP 组织的前沿探索。

### 覆盖检查与边界

本单元覆盖了简报中的四个要点：Megatron 的张量并行线性层、序列并行与 1F1B/interleaved 流水线；分布式优化器与 ZeRO 式分片、FP8/bf16 与融合算子的配置；TP/PP/DP/EP 的 config 驱动、NCCL 与进程组映射；以及“门槛高、与模型结构耦合、适合追求极限 MFU 的大规模预训练”的工程定位。与 [并行策略](topic:sys.train.parallel) 的边界是：那里推导 TP/PP/SP 的通用切分与通信原理，本单元不重复其完整数学，而聚焦 Megatron 如何把维度组合进配置、进程组与优化器；与 [DeepSpeed 与 ZeRO 体系](unit:sys.train.frameworks.deepspeed) 的边界是：本单元只讲 Megatron 的分布式优化器，不展开 ZeRO stage 与 offload；与 [PyTorch FSDP 与原生分布式](unit:sys.train.frameworks.fsdp) 和 [TorchTitan 与 4D 并行](unit:sys.train.frameworks.torchtitan) 的边界是：本单元不展开 FSDP2/DTensor 的 per-parameter 分片与原生 4D 配置；与 [混合专家训练系统](topic:sys.train.moe) 的边界是：EP 的 all-to-all、负载均衡与专家放置由后者详细展开，本单元只保留配置与拓扑映射层面的关系。

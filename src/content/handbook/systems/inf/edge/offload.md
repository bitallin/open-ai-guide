---
uid: sys.inf.edge.offload
kind: unit
title: "Offload 与内存层级"
description: "从存储层次与带宽比出发，推导 FlexGen 的线性规划配置搜索、层间预取与块调度，比较闪存流式加载、热冷神经元、专家缓存与统一内存的适用边界。"
order: 2
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

把 70B 稠密模型压到 4-bit 也需要约 35 GB 权重，而一台消费级显卡可能只有 8–16 GB 显存；如果坚持“模型必须完整驻留显存”，端侧能跑的规模就被钉死在 7B–14B。但设备里通常还有几十到数百 GB 的 CPU 内存与 TB 级闪存：GPU 显存是离计算最近的工作区，CPU DRAM 容量大一个数量级，NVMe/UFS 闪存容量再大一个数量级，代价是带宽依次下降一到两个数量级。Offload 的核心问题因此是：**把哪些张量放到低层、按什么顺序预取、需要多大的批处理才能把搬运藏在计算后面，以及什么样的交互延迟是可接受的。**

这个问题在 2023 年的 FlexGen 与 2024 年的 PowerInfer-2、MoE-Infinity 之间发生了分化。FlexGen 面向“延迟不敏感的批量吞吐”，把权重与 KV cache 放到 CPU/SSD，用很大的有效批大小摊薄 I/O，在单张 16 GB GPU 上跑 OPT-175B；它换来的是总吞吐，而非单用户低延迟。PowerInfer 利用神经元激活的长尾分布，把热神经元留在 GPU、冷神经元放到 CPU 计算；LLM in a flash 把权重放在闪存里按需取用，通过窗口复用与行/列打包减少搬运；MoE-Infinity 则针对个人设备的单用户 MoE 场景做专家缓存。理解它们的共同条件是本单元的目标。

学完本单元，你应能：

1. 画出 GPU HBM、CPU DRAM、NVMe/UFS 的容量—带宽—延迟层次，并算出权重或 KV 放在下层时的带宽比与搬运时间。
2. 推导层间 offload 的“计算—搬运重叠”条件，得到按批大小 $b$ 的阈值，并解释为什么 FlexGen 选择大 batch 与 token 块。
3. 复述 FlexGen 的线性规划模型：调度方式（block schedule）、张量放置比例与成本模型如何进入约束与目标。
4. 比较闪存流式加载、热冷神经元、专家缓存、层间 offload 与统一内存的机制、收益条件与失效条件。
5. 手算 FlexGen 式配置、闪存读取的命中率敏感性与统一内存的容量口径，并识别常见误区。

## 先修、直觉与适用边界

先修是 [存储层次与带宽/容量权衡](unit:sys.hw.storage.hierarchy)（HBM、DRAM、NVMe 的容量、带宽与延迟差异）、[KV Cache 与自回归解码](topic:sys.inf.kv)（KV 字节数随上下文线性增长）、[量化与压缩](topic:sys.inf.quant)（4-bit 权重与 KV 的表示）以及上一单元 [资源约束与模型压缩](unit:sys.inf.edge.constraints)（内存与带宽账本）。本单元是那条账本在“模型大于显存”时的延伸。

直觉图像：把 GPU 显存想成车间工作台，CPU DRAM 是园区仓库，SSD/闪存是城外冷库。权重是每次生产都要用的原料，KV cache 是随着订单进行不断增长的半成品；ANS（异步拷贝引擎）与 DMA 是卡车，预取是提前发车，双缓冲是站台旁的临时货位。FlexGen 的做法是“攒大订单”：一次把很多订单（大 batch）放在工作台上，减少原料往返次数；PowerInfer 的做法是“只把热销零件放工作台，冷门零件按需在仓库加工”；LLM in a flash 的做法是“把整套货架放在冷库，只按当前订单取需要的几排”；统一内存则像“仓库与工作台在同一层，搬运省了，但通道还是那条”。

直觉有三个边界。第一，**容量与带宽不能同时解决**：下层容量大，不代表供数速度跟得上；大 batch 能摊薄权重读取，但 KV cache 也会随 batch 与上下文线性增长，最终把省下的显存还回去。第二，**预取不是免费**：只有计算时间足够长、搬运顺序可预测时，双缓冲才能隐藏 I/O；prefill 很长时计算多，decode 很短时计算少，同一套 offload 策略在两个阶段的表现完全不同。第三，**统一内存不等于把显存与内存相加**：CPU 与 GPU 共享同一物理内存，容量是总量而不是相加，带宽也由系统内存控制器共享。

本单元只讨论端侧/单设备的权重与 KV 分层、预取和调度；服务器侧分页 KV、KV 驱逐与跨节点 KV 池化归 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)，训练侧优化器状态卸载归 [CPU/NVMe 卸载与层级显存](unit:sys.train.memory.offload)，端侧运行时对 GGUF/后端的使用归 [端侧运行时与硬件适配](unit:sys.inf.edge.runtime)。

## 定义、符号与分层假设

**定义（offload）**：把模型推理所需的张量（权重、激活、KV cache）按容量/带宽特性放在 GPU 之外的层级，并在执行到需要它们时搬回 GPU 或直接在 CPU 上计算。它用“更低的平均带宽 + 更高的容量”换“能跑更大的模型”，并需要额外的预取、缓存与调度来隐藏搬运。

**符号**：$N$ 为参数量，$b_w$ 为每权重比特数，$m_w = N b_w/8$ 为权重字节数；$m_k = 2 L H_{kv} d b_{kv}/8$ 为每 token KV 字节数；$b$ 为批大小（每步处理的序列数），$n$ 为上下文长度，$s$ 为提示长度，$o$ 为输出长度；$M_{\text{kv}}(b,n)=b\,n\,m_k$。张量放置用比例表示：权重在 GPU/CPU/磁盘的比例为 $w_g,w_c,w_d$（和为 1），KV 为 $c_g,c_c,c_d$，激活为 $a_g,a_c,a_d$。设备容量为 $C_g,C_c,C_d$，层间有效带宽为 $B_{g\leftrightarrow c}$、$B_{c\leftrightarrow d}$；有效算力为 $P_{\text{eff}}$。

**成本模型**：一个配置的总延迟可写成

$$
T = T_{\text{pre}}\cdot L + T_{\text{gen}}\cdot(o-1)\cdot L,
\qquad
T_{\text{gen}} = \max\bigl(T_{\text{comp,gpu}},\ T_{\text{comp,cpu}},\ T_{\text{io,up}},\ T_{\text{io,down}}\bigr),
$$

其中 $T_{\text{pre}}$ 是单层 prefill 延迟，$T_{\text{gen}}$ 是单层 decode 延迟，假设各搬运通路与计算可以理想重叠。现实中的重叠效率受拷贝并发数、流同步、页大小与队列深度影响。总吞吐定义为

$$
\text{throughput} = \frac{b\,o}{T},
$$

注意这是整个批处理任务的总吞吐，不是单请求每秒 token 数；单请求的每 token 间隔约为 $T_{\text{gen}}$。

**设备档位假设**：下表是为手算设定的现代消费级/单机档位，不是某款机器的规格。FlexGen 原论文使用单张 16 GB T4（PCIe 3.0）、208 GB CPU DRAM 与 1.5 TB SSD；为便于和现代 PCIe 4.0 设备比较，下文取 PCIe 有效带宽 25 GB/s，并取 GPU 有效算力 $P_{\text{eff}}=30$ TFLOP/s。实际硬件请替换为实测持续带宽。

| 层级 | 容量（手算档位） | 带宽（手算档位） | 相对 GPU | 用途 |
| --- | --- | --- | --- | --- |
| GPU HBM | 16 GB | 约 1 TB/s | 1× | 热权重、当前层激活、部分 KV |
| CPU DRAM（经 PCIe） | 208 GB | 约 25 GB/s（PCIe 4.0 x16 有效） | 约 1/40 | 大块权重、KV、预取缓冲 |
| NVMe / UFS 闪存 | 1.5 TB（NVMe） | 约 3.5 GB/s（NVMe，手算假设） | 约 1/280 | 冷权重、冷 KV、模型文件 |
| 统一内存（如 Apple Silicon） | 16–128 GB 共享 | 由系统内存带宽决定 | 低于 HBM | 共享地址空间，省显式拷贝 |

## 推导：offload 的带宽条件与 FlexGen 的线性规划

### 1. 单层 offload 的重叠条件

假设权重全部放在 GPU，只有 KV cache 在 CPU；或只有权重在 CPU。先看更常见的权重 offload：每个 decode 步若都要从下层读一次权重，计算时间为

$$
T_{\text{comp}} = \frac{2 N b}{P_{\text{eff}}},
$$

搬运时间为

$$
T_{\text{io}} = \frac{(1-w_g)m_w}{B_{\text{link}}}.
$$

要求 $T_{\text{io}}\le T_{\text{comp}}$，即

$$
b \ge \frac{m_w P_{\text{eff}}}{2N B_{\text{link}}}
= \frac{b_w P_{\text{eff}}}{16 B_{\text{link}}}.
$$

取 4-bit 权重（$b_w=4$）、$P_{\text{eff}}=30$ TFLOPS、PCIe 有效带宽 25 GB/s，则 $b\ge 4\times30\times10^{12}/(16\times25\times10^9)=300$ 个 token（序列）每步；若下层是 3.5 GB/s 的闪存，则 $b\ge 2143$。这就是“交互式 batch=1 必然被 I/O 拖住、离线大 batch 才可能隐藏搬运”的定量来源。

如果 KV cache 也被放到下层，搬运量变成

$$
M_{\text{off}} = (1-w_g)m_w + (1-c_g)\,b\,n\,m_k,
$$

它随 $b$ 线性增长；当 $n m_k$ 很大时，即使权重读取被摊薄，KV 搬运仍会把 $T_{\text{io}}$ 重新推到 $T_{\text{comp}}$ 之上。因此“把 KV 放 CPU”只在上下文较小或 KV 分块复用率高时划算；长上下文批量推理会迅速把 CPU 带宽用满。

### 2. 为什么 FlexGen 用线性规划

FlexGen 把“计算调度 + 张量放置 + 计算委派”统一进一个搜索空间：

- **计算调度**：既有系统按“行”遍历计算图（一个 batch 做完所有层再换下一个 batch），KV 可以尽早释放，但相邻计算不共享权重，权重被反复加载。FlexGen 的 **block schedule** 按“层”遍历：在某层上把多个 GPU batch 连续算完，权重只加载一次，再进入下一层；代价是 KV 要跨多个 batch 保留更久。块大小（block size，也称 effective batch）等于 GPU batch size 与 GPU batch 数的乘积。
- **张量放置**：用 $w_g,w_c,w_d$ 描述权重在 GPU/CPU/磁盘的比例，$c_g,c_c,c_d$ 描述 KV，$a_g,a_c,a_d$ 描述激活；粒度可以是模型级、层或张量级。粒度越粗运行时开销越小，粒度越细越能贴合容量。
- **计算委派**：某个算子可以在 GPU 或 CPU 上执行；例如 KV 不在 GPU 时，把注意力分数放到 CPU 计算可以减少激活搬运。

成本模型把每层 prefill 与 decode 的时间写成若干线性项的最大值（GPU/CPU 计算、CPU↔GPU 拷贝、磁盘↔CPU 拷贝）；在一个简化的视角下，搜索问题可写成

$$
\max_{b,\;w_g,\;c_g}\ \frac{b\,o}{T}
\quad\text{s.t.}\quad
w_g m_w + c_g M_{\text{kv}}(b,n) + a_g M_{\text{act}} \le C_g,
$$

$$
w_c m_w + c_c M_{\text{kv}}(b,n) + a_c M_{\text{act}} \le C_c,
\qquad
w_g+w_c+w_d=1,\quad c_g+c_c+c_d=1,
$$

并且 $T$ 不小于每个线性成本项。由于内存约束对比例变量是线性的，而“最大值”可以通过引入辅助变量写成线性不等式，FlexGen 用线性规划在给定硬件与延迟/吞吐约束下选择放置与调度参数，再对整数 batch/块大小做取整或枚举。论文还论证其搜索空间包含 I/O 复杂度在最优 2 倍以内的调度。这个模型的价值不在于预测绝对精确，而在于把“放多少权重在 GPU、KV 放哪里、batch 多大”变成可计算的配置，而不是拍脑袋。

### 3. 现代 offload 的三种降 I/O 思路

FlexGen 通过大 batch 摊薄 I/O。后续工作试图在较小 batch 下减少每次要读的字节：

**（a）按需读取与窗口复用。** LLM in a flash 把权重放在闪存，只把当前需要的神经元搬入 DRAM。它建立了一个考虑闪存特性的推理成本模型，并用两类技术降低搬运：**windowing** 复用此前已激活的神经元，**row-column bundling** 把行/列打包成更大的连续块，以匹配闪存的顺序访问优势。论文报告可运行最大至 DRAM 容量 2 倍的模型，相比朴素加载在 CPU 与 GPU 上分别获得 4–5 倍与 20–25 倍加速（具体模型与设置见原文）。

**（b）计算分工：热神经元在 GPU，冷神经元在 CPU。** PowerInfer 观察到神经元激活呈幂律分布：少数热神经元跨输入持续激活，多数冷神经元随输入变化。它把热神经元预载到 GPU，把冷神经元留在 CPU 计算，从而同时减少 GPU 显存与 CPU-GPU 数据传输；再用自适应预测器与神经元感知的稀疏算子处理激活稀疏。论文报告在单张 RTX 4090 上相对 llama.cpp 最高 11.69 倍加速，OPT-30B 达到 A100 token 生成速率的 82%（特定模型与配置）。

**（c）专家缓存：只读当前被路由到的专家。** MoE 模型每 token 只激活少数专家。MoE-Infinity 针对个人机器单用户、batch=1 的形态，记录专家激活轨迹并用稀疏感知专家缓存指导替换与预取；在 DeepSeek 与 Mixtral 等模型上，相对 vLLM、Ollama、DeepSpeed 与 BrainStorm 报告 3.1–16.7 倍每 token 延迟改善（特定任务与配置）。其收益高度依赖轨迹代表性、缓存容量与路由的局部性。

## 机制与流程：按层预取、块调度与统一内存

### 层间预取与双缓冲

最直接的 offload 以层为单位：GPU 只保留当前层和下一层的权重，其余在 CPU/磁盘。执行第 $i$ 层前，异步拷贝第 $i+1$ 层的权重到 GPU 的空闲缓冲；计算第 $i$ 层时，拷贝与之并行；完成后释放第 $i$ 层。KV cache 也按 token 块或层块管理：上下文的块有热度，最近/高频访问的块留在 GPU，其余放 CPU/SSD。

```text
输入: 层序列 L1..Lm, 每层权重 m_w、活跃 KV 块集合, 容量 C_gpu,
      带宽 B_pcie, 预取深度 d, 批大小 b, 块大小 T
输出: 每 token 输出与运行统计
1 初始化: 按驻留比例把权重/KV/激活放入 GPU、CPU、SSD
2 for 每个 decode 步 t:
3   for 层 i in 1..m:
4      if 下一层权重不在 GPU: 异步预取 i+d 的权重到双缓冲
5      for 本层需要的 KV 块 k:
6          若 k 不在 GPU: 异步预取; 若不在 CPU 则从闪存取到 CPU
7      在 GPU 上执行本层; 若 CPU 更快或张量在 CPU, 委派 CPU 计算
8      释放已消费的旧块或按策略写回/换出
9   采样并流式返回 token
10 每步统计 t_io 与 t_comp; 若 t_io > t_comp 报告带宽受限
```

复杂度：每步的数据搬运量为 $O(M_{\text{off}})$，显存占用为 $O(C_g)$，调度与元数据开销与层数、KV 块数线性相关。失效条件：同步拷贝（没有真正重叠）、块太小使每次 DMA 的固定延迟占主导、块太大放不进双缓冲、PCIe 与内存带宽被多流/多卡争用、闪存随机小读打不满带宽、CPU 计算能力不足、KV 块换出策略抖动（thrashing）。

### FlexGen 的块调度

FlexGen 的 block schedule 在每层内先处理多个 GPU batch，使同一层的权重只从 CPU/磁盘读一次；因为相邻的 GPU batch 共享权重，有效批大小被放大。逐行调度（一个 batch 走完所有层）虽然能尽早释放 KV，但每换一个 batch 都要重新读权重，I/O 成本随 batch 数线性增加。block schedule 用“KV 多保留一会儿”换“权重少读很多次”，这正是线性规划可以在 $w_g,c_g$ 与块大小之间权衡的原因。实际实现用多个 CUDA stream 把权重加载、KV 块搬运、GPU 计算与 CPU 计算重叠，并在块内做流水。

### 端侧运行时的层 offload

[llama.cpp](source:llama-cpp-repo) 提供按层把权重放到 GPU 的开关（如 `-ngl`/`--n-gpu-layers`），未放 GPU 的层在 CPU 上算，同时用 mmap 映射 GGUF 文件，避免一次性把全部权重复制进匿名内存。这条路径的本质是“部分层 GPU + 部分层 CPU”的静态切分，不是 FlexGen 那种在 decode 中以块调度的动态 offload；它实现简单、启动快，但当 GPU 只驻留部分层且每 token 需要 CPU-GPU 激活交换时，瓶颈会落在 PCIe 或 CPU 计算上。端侧更常见的是尽量让全部层放进 GPU/NPU，只有放不下时才退回部分层，且要实测每 token 的交互延迟。

### 统一内存

统一内存（如 Apple Silicon 的 CPU/GPU 共享物理内存）把 CPU 与 GPU 的地址空间合并，省去了显式的 H2D/D2H 拷贝与两份副本，`mmap` 的权重页可被 GPU 直接访问。它的边界是：

- **容量共享**：16 GB 统一内存是 CPU、GPU、系统与后台应用共享的 16 GB，不是“16 GB 显存 + 16 GB 内存”；操作系统与图形占用后，可用量要按保守值估。
- **带宽共享**：GPU 访问的是系统 LPDDR 通道，带宽通常低于独立 GPU 的 HBM；CPU 与 GPU 并发访存会互相争用。
- **页迁移与首次触碰**：统一内存的页表、首次触碰与迁移策略会影响性能；把热权重放 GPU 侧缓存、冷权重留在内存，仍需要页面放置策略。

因此统一内存减少的是“显式拷贝与重复副本”，并没有把低带宽内存变成高带宽显存；对 7B 4-bit 这类能常驻的模型收益最直接，对超过容量的模型仍要回到 offload 的带宽问题。

## 手算示例：FlexGen 式配置与闪存流式加载

### 示例 A：70B 4-bit 的 FlexGen 式配置

设备取 16 GB GPU、208 GB CPU、1.5 TB SSD、PCIe 有效 25 GB/s、$P_{\text{eff}}=30$ TFLOP/s。模型 70B、4-bit 权重 $m_w=35$ GB；$L=80$、$H_{kv}=8$、$d=128$，每 token 的 KV 元素数为 $2\times80\times8\times128=163{,}840$；取 4-bit KV（每元素 0.5 B），每 token KV 为 $81{,}920$ B $=80$ KiB（若用 FP16 则为 $327{,}680$ B $=320$ KiB，是 4-bit 的 4 倍）。下面取 4-bit KV，每 token 80 KiB。

取 $b=64$、$n=2048$：$M_{\text{kv}}=64\times2048\times81{,}920=10.74\times10^9$ B $\approx10.74$ GB。总需求 $35+10.74=45.74$ GB，超过 16 GB GPU，但远小于 208 GB CPU。设 GPU 放 10.5 GB 权重（$w_g=0.30$）、4.3 GB KV（$c_g=0.40$）、0.2 GB 激活，合计 15 GB；未驻留部分为权重 24.5 GB、KV 6.44 GB，共 30.94 GB。

每 decode 步搬运 $30.94$ GB，时间 $T_{\text{io}}=30.94/25=1.238$ s；计算 $T_{\text{comp}}=2\times70\times10^9\times64/30\times10^{12}=8.96\times10^{12}/30\times10^{12}=0.299$ s；理想重叠下 $T_{\text{gen}}\approx1.24$ s，总吞吐 $64/1.24\approx51.7$ tok/s，单流约 $0.81$ tok/s（每 1.24 s 一个 token）。

再看 prefill：提示长 512、批 64，FLOPs 为 $2\times70\times10^9\times64\times512=4.59\times10^{15}$；按 $30$ TFLOPS 需 $153$ s；若权重从 CPU/SSD 读一遍（35 GB / 25 GB/s = 1.4 s，远小于计算），prefill 主要由计算时间决定。输出 32 token 的 decode 约 $31\times1.24=38.4$ s，整个任务约 $191$ s；总生成 $64\times32=2048$ token，总吞吐约 $10.7$ tok/s，单流约 $0.17$ tok/s。**短输出时 prefill 占大头，长输出时 decode 占大头**；两者都说明 FlexGen 的“1 token/s 级总吞吐”是批量离线指标。

对照原论文：FlexGen 在单张 16 GB T4、208 GB CPU、1.5 TB SSD 上，以 4-bit 压缩、有效 batch 144（共 4608 token）、输入 512/输出 32、总延迟约 4000 s 达到约 1 token/s 的总吞吐。换算：$4608/4000=1.15$ tok/s 总吞吐；单序列 32 token / 4000 s $=0.008$ tok/s，即每个 token 约 125 s。所谓“1 token/s 是 144 条序列并行时的总吞吐”，不是单用户交互速度。

### 示例 B：批大小—吞吐—延迟曲线

固定 70B 4-bit、4-bit KV、2K 上下文、GPU 16 GB（先放 10.5 GB 权重 + 5.3 GB KV + 0.2 GB 激活），其余在 CPU：

| 批大小 $b$ | KV 总大小 | GPU 驻留 KV | 每步搬运量 | 每步时间 | 总吞吐 | 单流 token 间隔 |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 1 | 0.168 GB | 0.168 GB | 24.5 GB（仅权重） | 约 0.98 s | 约 1.0 tok/s | 约 0.98 s |
| 64 | 10.74 GB | 4.3 GB | 30.94 GB | 约 1.24 s | 约 51.7 tok/s | 约 1.24 s |
| 256 | 42.96 GB | 4.3 GB | 63.16 GB | 约 2.53 s | 约 101 tok/s | 约 2.53 s |

批从 1 增到 256，总吞吐提高约 100 倍，但单流每 token 间隔从约 1 s 拉长到 2.5 s；同时 CPU 需要容纳 35 GB 权重加 38.7 GB KV（约 74 GB），仍在 208 GB 内。这正是“以吞吐换显存与延迟”的量化图景：如果业务是离线批量摘要或评测，吞吐是目标；如果是交互式对话，用户感知的是单流间隔，FlexGen 式配置不合适。

### 示例 C：闪存流式加载与命中率

取 13B 模型 4-bit 权重约 6.5 GB，设备可用 DRAM 4 GB，因此至少约 2.5 GB 权重留在闪存；闪存顺序读带宽取 2 GB/s。若每次 token 都读这 2.5 GB，$t\ge2.5/2=1.25$ s，仅 0.8 tok/s。若 windowing 让上一次激活的神经元可复用，命中率 $h$ 使需要读的字节变为 $(1-h)M_{\text{off}}$，则

$$
t_{\text{tok}} \ge \frac{(1-h)M_{\text{off}} + M_{\text{act}}}{B_{\text{flash}}}.
$$

$h=0.8$ 时 $(1-h)M_{\text{off}}=0.5$ GB，$t\ge0.25$ s（约 4 tok/s）；$h=0.95$ 时 $0.125$ GB，$t\ge0.0625$ s（约 16 tok/s）。若 row-column bundling 把有效读取效率提高 2 倍，同样 $h=0.8$ 可到约 8 tok/s。这里的关键变量是命中率、读取块大小与闪存有效带宽，而不是“闪存容量大”本身；一旦访问模式随机、块太小或命中率下降，性能会回到 1 tok/s 以下。

### 示例 D：统一内存的容量口径

某设备有 16 GB 统一内存，操作系统与图形占 4 GB，可用 12 GB。若某人按“GPU 16 GB + CPU 16 GB = 32 GB”做容量规划，会把 7B 4-bit 权重、KV 与运行时按 20 GB 配置，实际必然 OOM。统一内存的正确口径是：所有需要同时驻留的张量、KV、激活、运行时与系统占用共享 12 GB；节省的是显式拷贝和双份副本，容量不能相加。若 12 GB 可用、权重 4.2 GB、KV 0.5 GB、运行时 0.5 GB，则剩约 6.8 GB 给应用与缓存，仍不可按 32 GB 计划。

## 变体、比较与权衡

| 方案 | 放置与计算单元 | 降低 I/O 的手段 | 最适合的场景 | 主要限制与失效条件 |
| --- | --- | --- | --- | --- |
| FlexGen | 权重/KV 在 GPU+CPU+SSD，按块调度并委派 CPU | 大 batch、token 块、4-bit 权重与 KV、I/O 与计算重叠、线性规划配置 | 离线、延迟不敏感的批量生成与评测 | 单流延迟高；依赖大 batch；小 batch 下 I/O 主导；需要 CPU 内存与 SSD 容量 |
| LLM in a flash | 权重在闪存，按需取入 DRAM | windowing 复用激活神经元、row-column bundling 大块连续读、成本模型 | DRAM 小于模型、闪存容量充足的手机/PC | 命中率与访问模式敏感；闪存随机读慢；需要预测与缓存管理 |
| PowerInfer | 热神经元在 GPU，冷神经元在 CPU 计算 | 激活长尾分布、热冷划分、自适应预测、稀疏算子 | 消费级 GPU 且 CPU 较强、激活稀疏明显的稠密模型 | 冷神经元 CPU 计算可能成为新瓶颈；依赖激活局部性与预测准确率；不适用于激活稠密模型 |
| MoE-Infinity | 专家缓存于 GPU，其余专家在 CPU/存储 | 单用户 batch=1 的专家激活稀疏、轨迹驱动缓存替换与预取 | 个人设备上的 MoE（DeepSeek、Mixtral 等） | 依赖路由局部性；缓存未命中时延迟高；多用户 batch 改变稀疏模式 |
| llama.cpp 层 offload | 部分层在 GPU，其余层在 CPU | `-ngl` 静态分层、mmap 权重、多种量化 | 快速在 PC/手机上跑单流模型 | 每 token 跨层交换激活；PCIe/CPU 受限；不是动态块调度 |
| 统一内存 | CPU/GPU 共享物理内存 | 省显式拷贝与重复副本、mmap 直接访问 | 模型能整体放入统一内存的设备 | 容量共享、带宽低于 HBM、CPU/GPU 争用、页迁移 |

## 常见误区、反例与失效条件

1. **误区：“FlexGen 达到 1 token/s，说明端侧能交互式跑 175B。”** 论文的 1 token/s 是有效 batch 144、输入 512/输出 32、总延迟约 4000 s 条件下的**总吞吐**；换算单流约 125 s/token，完全不是交互体验。看吞吐必须同时问 batch、输入/输出长度与单流延迟。

2. **误区：“token 块就是一次前向生成多个输出 token。”** FlexGen 的块是调度意义上的块：GPU batch size 与 GPU batch 数的乘积，用来让同一层权重在一次加载后被多个 batch 复用；自回归 decode 仍然每步每个序列只出一个 token。把块误解为“并行生成多个 token”会高估收益，也会忽略 KV 仍需按步增长。

3. **误区：“把权重放 CPU 跑，只比 GPU 慢两三倍。”** 以手算档位，HBM 1 TB/s 对 PCIe 25 GB/s 约 40 倍，对闪存 3.5 GB/s 约 285 倍；若每 token 都要读 35 GB 权重，PCIe 上单步 1.4 s、闪存上 10 s，与 GPU 的 0.035 s 天差地别。把层间带宽当作显存带宽的缩小版，会严重低估等待。

4. **误区：“SSD 顺序读 3.5 GB/s，所以随机权重读取也一样快。”** 闪存随机 4 KiB 读受 IOPS、FTL 与队列深度限制，远低于顺序带宽；LLM in a flash 的 row-column bundling 正是为了把访问变成更大、更连续的块。若权重布局与访问模式不匹配，实际带宽会掉一个数量级。

5. **误区：“统一内存的容量等于显存加内存。”** 16 GB 统一内存是共享的 16 GB，不是 16+16；系统与图形占用后更少。把容量相加会做出必然 OOM 的规划；此外 GPU 仍受系统内存带宽限制，不能拿它和独立 GPU 的 HBM 带宽直接比。

6. **误区：“专家缓存越大越好，命中率只取决于缓存容量。”** MoE 的专家激活随输入、任务与 batch 组成变化；MoE-Infinity 用激活轨迹来指导替换与预取，说明命中率还取决于轨迹代表性、路由局部性与预取时机。多用户并发会改变激活分布，使单用户调好的缓存策略失效。

7. **误区：“offload 只影响速度，不影响模型质量。”** FlexGen 同时使用 4-bit 权重与 KV 压缩，论文报告在其评测配置下精度损失可忽略，但这不是“任何模型、任何任务都无损”；offload 策略本身不改变数值，量化才会改变数值，两者必须分开评估。

**其他失效条件**：CPU 内存带宽或容量不足，无法同时容纳权重、KV 与预取缓冲；CPU 计算冷神经元的速度低于 GPU 读权重；PCIe 与 SSD 队列深度不足；预取深度过大挤占显存或造成缓存污染；多租户/多进程争用同一张卡与同一条 PCIe；闪存写入寿命与热管理限制；操作系统页缓存回收导致 mmap 权重反复换页。

## 2024 年后的前沿与开放问题

**FlexGen 的定位。** [FlexGen](source:flexgen)（ICML 2023，同行评议）把 GPU/CPU/SSD 聚合、线性规划搜索与 4-bit 权重/KV 压缩组合成吞吐导向的单卡 offload 系统，奠定了“以 batch 换显存”的分析框架；它的局限是交互延迟与对离线负载的假设，后续工作正是从这两点突破。

**闪存与稀疏激活。** [LLM in a flash](source:llm-in-a-flash-2023)（ACL 2024，同行评议；arXiv 2023）用 windowing、row-column bundling 与闪存成本模型，把可运行模型推到 DRAM 容量两倍；[PowerInfer](source:powerinfer-2023)（SOSP 2024，同行评议）用热冷神经元与稀疏算子，把一部分计算留在 CPU，减少 GPU 显存与传输。两者都把“读哪些字节”作为核心，而不是只调 batch。

**MoE 专家缓存与手机端。** [MoE-Infinity](source:moe-infinity-2024)（2024 预印本）用稀疏感知专家缓存降低个人设备上 MoE 的每 token 延迟；[PowerInfer-2](source:powerinfer2-2024)（2024 预印本）进一步在手机上以神经元簇、NPU/CPU 分工和分段缓存运行 47B 级 MoE，报告最高 11.68 token/s。它们的评测依赖具体模型、设备与任务，不能直接外推到所有端侧负载。

**开源运行时的层 offload 与统一内存。** [llama.cpp](source:llama-cpp-repo)（开源项目，一手，2025）通过 `-ngl` 类开关与 mmap 支持“部分层 GPU + 其余 CPU”的静态 offload；统一内存（如 Apple Silicon）则让 CPU/GPU 共享地址空间，减少显式拷贝。二者的共同边界是：容量共享、带宽受系统内存限制、访问模式依赖实现。

**开放问题**：① 如何在运行时预测接下来的激活神经元/专家，使预取命中率足够高且不过度占用带宽？② 在手机 NPU、GPU、CPU 与闪存之间，如何统一调度数据放置、计算委派与功耗，而不是各自为政？③ KV cache 的分块 offload 与 prefill/decode 两阶段应该用不同策略吗？④ 统一内存与 CXL 等新互联能否改变“容量—带宽”的交换比？⑤ 如何建立可复现基准，同时报告 batch、输入/输出长度、命中率、总吞吐与单流延迟？⑥ 4-bit offload 与小模型路线在真实任务上的质量—成本边界在哪里？

## 自测与面试追问

下面 5 题从概念与推导走到配置与设计，供自测使用，不是企业真题。

**1. 概念：FlexGen 与 llama.cpp 的层 offload 有什么本质区别？** FlexGen 是吞吐导向的系统：把权重、KV、激活在 GPU/CPU/SSD 间按比例放置，使用 block schedule（同层权重服务多个 GPU batch）与线性规划搜索配置，并做 4-bit 权重/KV 压缩；它追求大有效 batch 下的总吞吐，单流延迟可能很高。llama.cpp 的层 offload 主要是静态地把若干层放 GPU、其余层留 CPU，配合 mmap 与量化在端侧跑单流，不做跨层块的动态 I/O 调度。二者可叠加，但目标不同。

**2. 计算：4-bit 权重、$P_{\text{eff}}=30$ TFLOPS、PCIe 有效 25 GB/s，批大小至少多大才能让权重搬运被计算隐藏？若用 3.5 GB/s 的闪存呢？** 由 $b\ge b_w P_{\text{eff}}/(16 B_{\text{link}})$：PCIe 得 $4\times30\times10^{12}/(16\times25\times10^9)=300$ token/步；闪存得 $4\times30\times10^{12}/(16\times3.5\times10^9)\approx2143$ token/步。这个阈值还没算 KV 搬运，实际需要更大 batch 或更高带宽。

**3. 计算：70B 4-bit 权重 35 GB、KV 4-bit 每 token 80 KiB、b=64、n=2048、GPU 16 GB。若 GPU 放 10.5 GB 权重与 4.3 GB KV，CPU 带宽 25 GB/s，decode 步时间大约多少？** KV 总量 $64\times2048\times81{,}920=10.74$ GB；未驻留权重 24.5 GB、未驻留 KV 6.44 GB，共 30.94 GB；$T_{\text{io}}=30.94/25=1.24$ s。计算时间 $2\times70\times10^9\times64/30\times10^{12}=0.30$ s，重叠后由 I/O 主导，约 1.24 s/步，总吞吐约 52 tok/s，单流约 0.81 tok/s。

**4. 解释：LLM in a flash 的 windowing 为什么有效？命中率下降会发生什么？** 神经元激活有局部性，刚被激活的神经元在后续 token 中有较高概率再次激活；windowing 复用这些已搬入 DRAM 的神经元，避免重复从闪存读。命中率 $h$ 把每 token 读取量降为 $(1-h)M_{\text{off}}$；当 $h$ 从 0.95 降到 0.8 时，在示例 C 中读取量从 0.125 GB 增到 0.5 GB，token 时间约从 62.5 ms 增到 250 ms，速度降到约 1/4。若访问模式随机或缓存抖动，收益会消失。

**5. 设计：16 GB 统一内存设备、可用 12 GB，想跑 70B 4-bit（35 GB）且要求交互式 5 tok/s，方案是否可行？** 不可行：12 GB 可用容量装不下 35 GB 权重，必须把约 23 GB 放到更慢的层级（DRAM/闪存），每 token 读取至少 23 GB；即使按 25 GB/s 也需约 0.92 s/token（约 1.1 tok/s），按闪存更慢。统一内存不能把容量相加，也不能把系统内存带宽变成 HBM 带宽。可行方向是换更小模型（如 7B–14B 4-bit）或接受离线批量吞吐、放弃交互式 5 tok/s。

## 参考资料

- [FlexGen](source:flexgen)：同行评议（ICML 2023）；单卡 GPU/CPU/SSD 分层、线性规划搜索、block schedule 与 4-bit 权重/KV 压缩。
- [LLM in a flash](source:llm-in-a-flash-2023)：同行评议（ACL 2024；arXiv 2023）；闪存权重流式加载、windowing 与 row-column bundling。
- [PowerInfer](source:powerinfer-2023)：同行评议（SOSP 2024）；消费级 GPU 的热冷神经元与 CPU-GPU 混合推理。
- [MoE-Infinity](source:moe-infinity-2024)：预印本（2024）；个人设备上的稀疏感知专家缓存。
- [PowerInfer-2](source:powerinfer2-2024)：预印本（2024）；智能手机 MoE 推理、神经元簇与分段缓存。
- [llama.cpp repository](source:llama-cpp-repo)：开源项目（一手，2025）；GGUF、mmap 与层 offload。

## 覆盖检查与边界

本单元覆盖简报的 4 个要点：① 权重、KV cache 分层存放于 GPU/CPU/SSD 并按层预取（层次表、预取伪代码、带宽条件）；② FlexGen 用线性规划搜索批大小、token 块（block size）与 GPU 驻留比例（LP 模型与成本模型）；③ FlexGen 的取舍适合高吞吐离线任务，现代专家/层 offload 与统一内存（PowerInfer、LLM in a flash、MoE-Infinity）可在消费级设备做交互式推理，取决于命中率与预取（示例 A–D、方案表与误区）；④ 移动端可用统一内存（如 Apple Silicon）减少显式拷贝（统一内存机制与容量口径）。

边界：端侧内存、带宽与功耗账本归 [资源约束与模型压缩](unit:sys.inf.edge.constraints)；KV 驱逐、分层与生命周期（服务侧）归 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)；训练侧优化器状态卸载与层级显存归 [CPU/NVMe 卸载与层级显存](unit:sys.train.memory.offload) 与 [存储层次与带宽/容量权衡](unit:sys.hw.storage.hierarchy)；运行时 GGUF/后端适配归 [端侧运行时与硬件适配](unit:sys.inf.edge.runtime)；端云分工与隐私归 [端云协同与隐私](unit:sys.inf.edge.cloud)。

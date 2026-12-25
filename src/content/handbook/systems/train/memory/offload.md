---
uid: sys.train.memory.offload
kind: unit
title: "CPU/NVMe 卸载与层级显存"
description: "讲清 ZeRO-Offload 与 ZeRO-Infinity 的 CPU/NVMe 分层搬运、PCIe 带宽与计算重叠条件，并用手算示例判断 offload 何时值得。"
order: 3
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

分片与重计算都把“必须留在 GPU 里的东西”变少，但有两条硬边界：单卡显存容量与单步计算预算。[ZeRO-Offload](source:zero-offload)（USENIX ATC 2021）在只有一张 32 GB V100 的机器上训练了 13B 参数模型，报告约 40 TFLOPS 的有效吞吐，模型规模约为纯 PyTorch 的 10 倍；[ZeRO-Infinity](source:zero-infinity)（SC 2021）进一步把 CPU 与 NVMe 纳入层级显存，在 512 张 V100 上报告了 32 万亿参数模型与超过 25 PFLOPS 的吞吐，并声称可在单台 DGX-2 上微调万亿参数模型。这些数字有明确的硬件、batch 与精度配置，不是“任何机器都能训任意模型”的承诺，但它们说明：当 GPU 显存放不下时，CPU DRAM 与 NVMe 是可以被计算换取的容量。

代价同样明确。ZeRO-Infinity 的论文把 DGX-2 环境下的 PCIe 单向可达带宽标为约 10–12 GB/s，而 CPU 内存与 NVMe 的带宽分别只有约 100 GB/s 与 25 GB/s 量级；GPU HBM 又比它们高一个数量级。如果把参数、梯度、优化器状态与激活不加选择地搬到慢速内存，训练会被 PCIe、CPU 算力或 NVMe 延迟拖住。offload 的核心问题因此不是“能不能搬”，而是“搬什么、何时搬、能否与计算重叠、需要多少带宽”。

学完本单元，你应能：

1. 写出混合精度 Adam 的 16 字节/参数状态拆分，并说明 ZeRO-Offload 与 ZeRO-Infinity 各把哪些状态放在 GPU、CPU 与 NVMe。
2. 解释 ZeRO-Offload 的最小通信量为何是每步约 $4N$ 字节，以及 ZeRO-Infinity 的带宽中心分片、无限卸载引擎与内存中心分块各自解决什么问题。
3. 用带宽需求公式与算术强度（AIT）估算给定模型、token 数、有效算力与 PCIe 带宽下 offload 是否能被隐藏。
4. 判断优化器状态、参数、梯度与激活检查点哪类更适合卸载，并给出 profiler 验证步骤。
5. 识别 offload 的失效条件：重叠不足、PCIe 或 CPU 带宽与算力瓶颈、小 batch、NVMe 延迟与容量不足。

本单元不重复状态分片的完整性推导（见 [数据并行与 FSDP](unit:sys.train.parallel.dp)）、激活显存与检查点公式（见 [激活检查点与重计算](unit:sys.train.memory.activation)）与模型状态字节预算（见 [混合精度与优化器状态](unit:sys.train.memory.mixed)）。本单元只处理“跨 GPU/CPU/NVMe 层级搬运”的容量、流量与重叠条件；显存分配器内部碎片见 [内存分配、碎片与峰值控制](unit:sys.train.memory.fragment)，模型检查点的持久化与恢复见 [集群检查点](unit:sys.train.cluster.checkpoint)。

## 先修与直觉

先修是 [数据并行与 FSDP](unit:sys.train.parallel.dp) 中 ZeRO/FSDP 把参数、梯度、优化器状态分到多卡的思想，[GPU 显存层次](unit:sys.hw.gpu.memory) 中 HBM 与带宽的区别，以及 [存储层次与数据供给](unit:sys.hw.storage.hierarchy) 中 DRAM、NVMe、PCIe 的层级关系。若对“每参数 16 字节”的构成还不熟，可回看 [并行策略](topic:sys.train.parallel) 与 [混合精度数值](unit:sys.hw.precision.training)。

直觉图像是一张书桌、一个书架和一间仓库：GPU 的 HBM 是书桌，CPU 的 DRAM 是书架，NVMe 是仓库，PCIe 是书桌到书架/仓库的走廊。**优化器状态**是每步只用一次的账本，放在书架上，用时搬下来更新即可；**参数**是每个 token 的前向与反向都要翻的教科书，放在走廊另一侧意味着每层都要来回搬；**激活检查点**是偶尔翻的笔记，放在书架上通常划算，尤其是 checkpoint 间隔较大、笔记体积很小的时候。**算术强度（AIT）**衡量每搬 1 字节能做多少 FLOPs：账本和笔记的单字节计算多，教科书单字节计算少但访问频繁，于是层级分配自然分化。

这个直觉的边界：书桌到书架的距离（PCIe 带宽）与书架到仓库的距离（NVMe 带宽）不同，且搬运必须与计算同时进行；书架容量（CPU DRAM）也有限，不是无限大；CPU 的算力与 DRAM 带宽本身也会成为瓶颈。不能只因为“某状态可以放 CPU”就认为它不占时间；也不能把 offload 当作不消耗显存的魔法——它只是把占用转移到另一个层级。

## 定义、符号与假设

记模型参数量为 $N$，数据并行/分片度为 $S$，每步处理的 token 数为 $D$（通常 $D=\text{global batch}\times\text{seq}$），GPU 有效算力为 $P_{\text{eff}}$（FLOP/s），跨层有效带宽为 $BW$（B/s）。先回顾状态基线：混合精度 Adam 每参数需要 BF16 参数 2 B、BF16 梯度 2 B、FP32 主权重 4 B、FP32 一阶矩 4 B、FP32 二阶矩 4 B，合计

$$
M_{\text{state}}=(2+2+4+4+4)N=16N\ \text{bytes}.
$$

**ZeRO-Offload 的放置**：它保留 ZeRO Stage-2 的优化器状态与梯度分片，再把分片后的梯度、优化器状态及参数更新计算卸载到 CPU；GPT 参数与前后向计算留在 GPU。单卡时 GPU 常驻约 $2N$ 的 BF16 参数与当前梯度/临时缓冲，CPU 持有约 $12N$ 的 FP32 主权重与 Adam 矩、以及梯度分区（加上梯度最多约 $14N$）。论文给出的每步最小通信量为

$$
V_{\text{opt-offload}} \ge 4N\ \text{bytes},
$$

即梯度以 FP16 从 GPU 到 CPU 约 $2N$ 字节、更新后的参数以 FP16 从 CPU 回 GPU 约 $2N$ 字节；FP32 状态与其更新全程留在 CPU。该最小 $4N$ 不含激活；ZeRO-Offload 用激活检查点把激活留在 GPU，避免激活在 CPU/GPU 间迁移。

**ZeRO-Infinity 的放置**：它进一步把参数也纳入分片，利用 GPU、CPU 与 NVMe 同时存放模型状态，通过“带宽中心分片（bandwidth-centric partitioning）”利用所有设备的聚合带宽，用“无限卸载引擎（infinity offload engine）”做预取与重叠，并用“内存中心分块（memory-centric tiling）”把大到放不进 GPU 的单个算子拆成等价的更小分块顺序执行。其容量目标是 GPU+CPU+NVMe 合计可容纳 $16N$ 字节状态外加激活检查点；论文报告 10 万亿参数模型的激活检查点约 0.76 TB，可放入 DGX-2 的 1.5 TB CPU 内存。

**激活检查点卸载**：设每 $c_i$ 个 Transformer 块设一个检查点，则需保存的激活检查点大小为（论文式 3）

$$
A_{\text{ckpt}}=2\cdot bsz\cdot seq\cdot hd\cdot \frac{n_l}{c_i}\ \text{bytes},
$$

前向保存、反向取回各一次，故每步跨层流量约 $2A_{\text{ckpt}}$；其算术强度为 $24\cdot hd\cdot c_i$ FLOPs/B，$c_i$ 越大、隐藏维越大，卸载越划算。

**重叠模型**：若计算、CPU 更新与拷贝完全并行，步时下界为

$$
T_{\text{step}} \ge \max\{T_{\text{comp}},\,T_{\text{cpu}},\,T_{\text{copy}}\},
$$

若只能部分重叠，则 $T_{\text{step}}\approx T_{\text{comp}}+T_{\text{copy,exposed}}$，其中暴露的拷贝取决于预取深度、缓冲区数量与每层计算窗口。**算术强度与效率**：定义

$$
\text{AIT}=\frac{\text{FLOPs}_{\text{step}}}{V_{\text{step}}},
\qquad
\eta=\frac{\text{AIT}\cdot BW}{\text{AIT}\cdot BW+P_{\text{eff}}},
\qquad
BW_{\text{req}}(\eta)=\frac{\eta}{1-\eta}\frac{P_{\text{eff}}}{\text{AIT}}.
$$

这里 $P_{\text{eff}}$ 是目标有效算力，效率 $\eta$ 是相对“数据搬运与计算完全串行”时的有效利用率；若使用厂商峰值算力，得到的 $\eta$ 还要再乘 MFU。**硬件假设**：除非特别说明，数值例子采用论文 DGX-2 环境的设定——16 张 32 GB V100、2 颗 Intel Xeon Platinum 8168、1.5 TB DDR4、PCIe 双向标注 32 GB/s、单卡可达约 10–12 GB/s，以及 ZeRO-Infinity 给出的 CPU/NVMe 带宽约 100 GB/s 与 25 GB/s 量级。不同 PCIe 代际、NVLink、Grace Hopper、CXL 与 NVMe 型号下这些数会变化，不能直接外推。

## 推导：访问频次与算术强度决定层级

**1. 优化器状态为何最适合先卸载。** 每个训练步中，优化器状态只读一次、写一次（$V_{\text{opt}}=2\times12N=24N$ 字节），而线性层计算约 $2ND$ FLOPs（$D$ 为每步 token 数），前向+反向合计约 $6ND$ FLOPs（若不重算）。于是优化器状态的算术强度约为

$$
\text{AIT}_{\text{opt}}=\frac{6ND}{24N}=\frac{D}{4}\ \text{FLOPs/B}.
$$

优化器更新本身每参数只有约十余次浮点运算，远低于一次前向/反向的 $6D$ 次；把它放在 CPU 上，GPU 不必为它保留 12 字节/参数，而 CPU 更新所需时间通常小于 GPU 一步。ZeRO-Offload 的论文用数据流图证明：任何卸载策略至少要切断两条权值为 $2M$ 的边，故最小通信量为 $4M$ 字节；要同时把 FP32 状态与更新算子放在 CPU，需把它们与梯度/参数边的通信控制在最小 $4M$。这解释了为什么“只卸载优化器状态与更新”是最优起点，而不是把前向/反向也搬走。

**2. 参数/梯度卸载为何更贵。** 参数在前向与反向各被读取一次，重算还要再读一次；梯度至少写回一次。若参数与梯度最终放在同一慢速层，每步数据移动约为 $2\times4N=8N$ 字节（无重算）或更多（有重算），故论文给出参数与梯度的 AIT 约为 $bsz\times seq$。与优化器状态相比，它的分子没有把“只更新一次”的便宜占尽，且必须在每层前向/反向的短窗口内完成预取；GPU 计算一个线性层的时间往往只有数百微秒到数毫秒，PCIe 延迟与拷贝很容易暴露。因此参数卸载通常只在“参数本身放不下 GPU”或配合极高带宽互联/聚合带宽时使用，且预取深度、缓冲区数量与层大小必须匹配。

**3. 激活检查点为何带宽需求低。** 把激活检查点当成本层的“笔记”，其保存/取回流量是 $2A_{\text{ckpt}}$，而整个训练步的计算与 $N\cdot D$ 成正比；由于 $A_{\text{ckpt}}$ 与 $N$ 同阶但只按块间隔 $c_i$ 分频，AIT 随 $hd\cdot c_i$ 增长。论文式（11）给出

$$
\text{AIT}_{\text{ckpt}}=24\cdot hd\cdot c_i.
$$

取 $P_{\text{eff}}=40$ TFLOPS、$hd=4096$、$c_i=8$，则 $\text{AIT}=24\times4096\times8=786{,}432$ FLOPs/B；达到 50% 效率只需 $BW=P_{\text{eff}}/\text{AIT}\approx50.9$ MB/s，达到 90% 也只需约 458 MB/s，远低于 PCIe 的 10–12 GB/s。这也解释了 ZeRO-Infinity 报告的“2 GB/s 可支撑 50% 以上效率、隐藏维大于 8K 后需求降到 1 GB/s 以下”的趋势：检查点越稀疏、隐藏维越大，卸载激活越不痛；反之，$c_i=1$（每层都存）且隐藏维小时，流量会上升。

**4. 用带宽需求判断是否重叠。** 对优化器状态卸载，把 $V=24N$、$\text{FLOPs}=6ND$ 代入 $BW_{\text{req}}$：

$$
BW_{\text{req}}(\eta)=\frac{\eta}{1-\eta}\cdot\frac{P_{\text{eff}}}{D/4}
=\frac{4\eta}{1-\eta}\cdot\frac{P_{\text{eff}}}{D}.
$$

对梯度+参数的最小 $4N$ 卸载（$V=4N$，$\text{FLOPs}=6ND$），$AIT=1.5D$，于是

$$
BW_{\text{req}}(\eta)=\frac{\eta}{1-\eta}\cdot\frac{2P_{\text{eff}}}{3D}.
$$

两式都表明：**每步 token 数 $D$ 越大、有效算力 $P_{\text{eff}}$ 越低，所需带宽越低**；小 batch 或极高算力会让 PCIe 成为瓶颈。这也解释了 ZeRO-Offload 论文为何强调“需要较大 batch 才能保持效率”。若 $BW$ 固定，实际效率为

$$
\eta=\frac{\text{AIT}\cdot BW}{\text{AIT}\cdot BW+P_{\text{eff}}}.
$$

注意这只计算了“计算与拷贝”两项；实际步时还要看 CPU 更新 $T_{\text{cpu}}$、CPU DRAM 带宽、NUMA 与多卡共享 PCIe 的争用，故 $T_{\text{step}}\ge\max(T_{\text{comp}},T_{\text{cpu}},T_{\text{copy}})$ 是下界而非预测。

**5. 层级与容量约束。** ZeRO-Infinity 的“带宽中心分片”把每个参数分片到拥有最高可用带宽的设备上，并把预取与计算重叠；当单个线性层大到连一层都放不下 GPU 时，内存中心分块把该线性层拆成若干 tile 的小线性运算顺序执行，配合 ZeRO-3 的按 tile 取放参数与梯度，把工作集从“整层参数”降到“tile 参数”。这把“容量问题”转成“多次小 kernel + 频繁预取”的问题，代价是 kernel 启动、tile 边界开销与更高的调度复杂度。NVMe 卸载还要考虑随机读延迟、队列深度、文件系统与磨损；CPU 端则可能受 NUMA 远端内存访问与多线程 Adam 实现的限制。

## 算法流程与复杂度

下面用伪代码描述一次带层级卸载的训练步：参数可按层预取，优化器分区在 CPU 更新，激活检查点按需保存与取回；真实实现还会加入 CUDA 流、固定内存、双缓冲与事件同步。

```text
输入: 分片参数/梯度/优化器状态位于 CPU 或 NVMe, 预取深度 d,
      设备: GPU 工作缓冲, pinned CPU 缓冲, NVMe 文件
输出: 本步更新后的 GPU/CPU 参数分片
1  GPU: 加载当前层参数块 P_0, 启动前向
2  for l = 1..L:
3      async_prefetch(P_{l+d}, from CPU/NVMe to GPU buffer)
4      x_l ← forward(P_l, x_{l-1})       # 可选: 保存检查点
5      if checkpoint at l: async_save_ckpt(x_l, to CPU)
6  GPU: 反向
7  for l = L..1:
8      if layer offloaded: wait_prefetch(P_l)
9      x_{l-1} ← load_ckpt(l-1) if needed; recompute if AC
10     g_l ← backward(P_l, ...); async_offload_grad_partition(g_l, to CPU)
11     release(P_l)  # 若参数需再次用于下一微批则保留
12 CPU: 对每个参数分区并行执行
13     read grad partition, m, v, master  # 由 pinned buffer 进入
14     m, v ← Adam(m, v, grad); master ← master - lr*update
15     p16 ← cast(master); async_copy(p16, to GPU)  # 下一步或本步末使用
16 return 更新后的参数分片
```

**复杂度**：显存侧，GPU 只需容纳当前层/tile 参数、当前梯度缓冲、激活与预取缓冲；CPU 侧需容纳分片优化器状态与梯度（约 $14N$ 字节总量，跨 $S$ 卡分摊时单机约 $14N/S$ 量级）；NVMe 侧按参数与状态分片大小线性增长。时间侧，GPU 计算约 $T_{\text{comp}}=\text{FLOPs}_{\text{step}}/P_{\text{eff}}$，拷贝量 $V_{\text{step}}$，CPU 更新量 $O(N)$ 次浮点运算；下界为 $\max$ 三项，若预取/流水不足则退化为串行和。通信复杂度方面，每步至少 $O(N)$ 字节跨 PCIe/NVMe，且随参数/梯度/状态卸载范围线性变化；$N$ 很大时，$O(N)$ 的搬运与 $O(ND)$ 的计算之比决定瓶颈，关键在 $D$ 与前缀的匹配。调度层还需处理 OOM 回退、NVMe 文件缓存、CPU 内存不足与多卡共享带宽，复杂度高于纯 GPU 分片。

## 手算示例：13B 参数在 32 GB V100 上卸载

取 $N=13\times10^9$、单张 32 GB V100、BF16 参数 2 B、FP32 主权重与 Adam 矩 12 B、梯度 2 B/参数；设 GPU 有效算力 $P_{\text{eff}}=40$ TFLOPS（ZeRO-Offload 论文报告的 13B 单卡量级，具体配置见原文），PCIe 有效带宽 $BW=12$ GB/s。

**容量账本**：GPU 常驻参数 $2N=26$ GB，加当前梯度缓冲与激活后仍可放进 32 GB（这正是单卡 13B 可行的前提）；CPU 需保存 FP32 主权重与 $m,v$ 共 $12N=156$ GB，加梯度分区 $2N=26$ GB，约 182 GB，远小于 1.5 TB 内存。若把全部 16N 状态放 GPU，则需要 $16\times13=208$ GB，显然放不下。

**带宽账本**：每步最小搬运 $V=4N=52$ GB（26 GB 梯度下传、26 GB 参数回传）。取每步 token 数 $D=8192$（例如 16 条序列、每条 512 token，这里仅作算例），

$$
\text{FLOPs}_{\text{step}}\approx 6ND=6\times13\times10^9\times8192=6.39\times10^{14},
$$

$$
T_{\text{comp}}\approx\frac{6.39\times10^{14}}{40\times10^{12}}\approx16.0\ \text{s},
\qquad
T_{\text{copy}}\approx\frac{52\ \text{GB}}{12\ \text{GB/s}}\approx4.33\ \text{s}.
$$

若拷贝完全与计算重叠，步时由 16.0 s 主导，效率约 $16.0/(16.0+4.33)\approx78.7\%$；用公式 $\eta=\text{AIT}\cdot BW/(\text{AIT}\cdot BW+P_{\text{eff}})$，其中 $\text{AIT}=1.5D=12{,}288$ FLOPs/B，$\text{AIT}\cdot BW=12{,}288\times12\times10^9=1.475\times10^{14}$，与 $P_{\text{eff}}=4.0\times10^{13}$ 比较同样得到 78.7%。若想达到 80% 效率，所需带宽为

$$
BW_{\text{req}}(0.8)=\frac{0.8}{0.2}\times\frac{2\times40\times10^{12}}{3\times8192}
\approx13.0\ \text{GB/s},
$$

略高于 12 GB/s；若只剩 8 GB/s，则效率为 $8\times10^9\times12{,}288/(8\times10^9\times12{,}288+4\times10^{13})\approx71.1\%$。若 $D$ 降到 1024，$T_{\text{comp}}\approx2.0$ s，$T_{\text{copy}}$ 仍 4.33 s，效率降至约 $31.5\%$，所需 80% 带宽涨到 $104$ GB/s，PCIe 成为绝对瓶颈——这也是 Paper 强调 batch 要大的原因。

**CPU 端也要算**：Adam 更新约十余次浮点运算/参数，13B 参数约 1.5–2×10¹¹ FLOPs，按 CPU 有效 0.5 TFLOPS 仅约 0.3 s；但读写主权重、$m,v$、梯度约 30 B/参数，即约 390 GB，按 CPU DRAM 100 GB/s 约 3.9 s。于是当 $D=1024$、GPU 计算仅 2.0 s 时，CPU DRAM 带宽也会拖住步时；当 $D=8192$、GPU 计算 16 s 时，CPU 端的 3.9 s 与 PCIe 的 4.33 s 都可以被隐藏。这个算例说明 offload 收益不只取决于 PCIe：**token 数越大（计算越密集），可隐藏的慢速内存时间越多；小 batch 下先撞上 PCIe 或 CPU 带宽**。

**激活检查点卸载的对照**：取 $hd=4096$、$c_i=8$、$P_{\text{eff}}=40$ TFLOPS，则 $\text{AIT}=24\times4096\times8=786{,}432$ FLOPs/B，50% 效率只需约 50.9 MB/s，90% 也只需约 458 MB/s；与 12 GB/s 相比几乎可以忽略。真正限制它的是 CPU 内存容量、保存/恢复同步与预取窗口，而不是 PCIe 带宽；这也是 ZeRO-Infinity 能把激活检查点放到 CPU 甚至 NVMe 的原因。

## 方案对比与权衡

| 方案 | GPU 侧常驻 | CPU/NVMe 侧存放 | 每步跨 PCIe/NVMe 流量 | 主要瓶颈 | 适用场景 |
| --- | --- | --- | --- | --- | --- |
| 纯 GPU 分片（无 offload） | 分片状态与激活 | 无 | 仅集合通信 | GPU 容量与互联带宽 | 显存够用、追求最低延迟 |
| ZeRO-Offload（优化器/梯度） | BF16 参数与当前梯度缓冲 | FP32 主权重、Adam 矩、梯度分区 | 约 $4N$ 字节（梯度下传+参数回传） | PCIe、CPU DRAM/算力 | 单卡/小集群、大 batch、省 GPU 容量 |
| 参数卸载（FSDP2/ZeRO-3 CPU offload） | 当前层/tile 参数、激活 | 分片参数与状态 | 参数需按前向/反向多次加载，约 $4N$–$6N$ | PCIe 延迟、预取深度、层粒度 | 参数本身放不下 GPU；有高带宽/聚合带宽 |
| 激活检查点卸载 | 当前激活与工作集 | pinned CPU 内存 | 约 $2A_{\text{ckpt}}$ | CPU 容量、同步/预取、PCIe | 激活峰值高、checkpoint 稀疏、AIT 高 |
| ZeRO-Infinity（GPU+CPU+NVMe） | 当前工作集，内存中心分块 | 参数/梯度/优化器状态分片于 CPU 与 NVMe | 按分片与预取策略变化，聚合带宽关键 | NVMe 带宽/延迟、PCIe、调度 | 极大模型、单节点微调万亿参数、容量优先 |
| 仅 EMA 等辅助状态卸载（DeepSeek-V3） | 主训练状态 | CPU 保存 EMA | 每步异步更新 EMA | CPU 内存、异步同步 | 省 GPU 显存且几乎不影响步时 |

选择顺序通常是：能靠分片与重计算解决就不 offload；确需 offload 时优先优化器状态/更新，其次激活检查点、梯度，最后才是参数（因访问频次与每层预取窗口）；若 CPU 内存仍不够再引入 NVMe，并必须用带宽中心分片与预取重叠。表格中的“约 $4N$–$6N$”取决于是否重算、是否缓存参数；ZeRO-Infinity 的流量还取决于分片布局与预取深度，不能简单按单层参数估算。

## 常见误区、反例与失效条件

1. **误区：offload 总会变慢，或总会比纯分片快。** 两种绝对化都错。ZeRO-Offload 论文在 13B/32 GB V100 上报告约 40 TFLOPS 的单卡有效吞吐，说明在容量不足时 offload 是“从不能训到能训”的质变；但在显存充足、计算高度密集的 H100 集群上，PCIe 12–25 GB/s 可能拖慢本可 100% 利用的计算。反之，若 batch 太小或重叠没做好，offload 也可能比小模型纯分片慢得多。必须按模型、batch、PCIe 代际与 CPU 配置实测。
2. **误区：把优化器状态放 CPU 后 GPU 只剩参数。** GPU 仍需当前梯度缓冲、激活、通信缓冲、临时工作区和预取缓冲；CPU 端还要存梯度分区、主权重、$m,v$ 与 pinned buffer。容量规划要算“GPU+CPU（+NVMe）合计”，而不是只看参数。ZeRO-Offload 论文把激活检查点保留在 GPU 上也说明激活不会因优化器 offload 自动消失。
3. **误区：PCIe 带宽是唯一瓶颈。** 手算示例中 $D=1024$ 时 CPU DRAM 读写约 390 GB、按 100 GB/s 需约 3.9 s，已超过 GPU 的 2.0 s 与 PCIe 的 4.33 s 量级；CPU 算力、NUMA、pinned memory、多卡共享 PCIe 与大页内存都会影响。只测 PCIe 吞吐会错误估计步时。
4. **误区：每步只需搬一次参数大小。** 优化器/梯度卸载的最小流量是 $4N$（梯度下传 $2N$ + 参数回传 $2N$）；参数卸载若前向、反向各加载一次且有重算，可能达到 $6N$ 或更高；激活检查点保存与取回是 $2A_{\text{ckpt}}$。把这些都算上才知道真实带宽需求。
5. **误区：ZeRO-Infinity 报告了 32T 参数，所以任意模型都能在任意集群放得下。** 论文的 32T 结果是在 512 张 V100 的特定配置（极小 batch/序列、特定并行与精度）下取得；其结论是“GPU+CPU+NVMe 合计容量与带宽足以支持特定规模”，不是“无需带宽与调度约束”。若慢速内存聚合带宽不足、NVMe 随机读延迟过高或 CPU 内存不够，配置会退化甚至不可行。
6. **误区：offload 可以替代重计算或分片。** 三者解决不同维度：分片减少每卡副本，重计算用 FLOPs 换激活显存，offload 用 PCIe/NVMe 带宽换容量。ZeRO-Offload 自身还用激活检查点来控制 GPU 激活；ZeRO-Infinity 也配合激活检查点。把激活从 GPU 搬到 CPU 与重算激活是两种可叠加的取舍，应按 AIT、容量与瓶颈选择。
7. **失效条件**：PCIe 被数据加载、检查点写入或 NCCL 通信争用时，理论带宽不可得；CPU 内存不足或 NUMA 远端访问会放大延迟；NVMe 写入放大与寿命、文件系统缓存会改变有效带宽；模型层过大导致预取窗口无法匹配；使用 FP8/FP4 状态会改变字节数与对齐；多卡时每张卡各自 PCIe 通道与共享上行带宽不同，需按拓扑核算。

## 2024 年后的研究前沿与开放问题

早期的 [ZeRO-Offload](source:zero-offload)（ATC 2021 同行评议）与 [ZeRO-Infinity](source:zero-infinity)（SC 2021 同行评议）确立了 CPU/NVMe 层级卸载的基本设计；2024 年后的工作更多把它嵌入更大的系统。[DeepSeek-V3 技术报告](source:deepseek-v3-2024)（技术报告/预印本，2024）在训练基础设施里把 EMA 参数放在 CPU，并在每步后异步更新，报告称不增加 GPU 显存或时间开销；这是一种轻量的“按状态选择性地卸载”，说明 offload 不必是全量优化器状态迁移，而可以只针对低频、体积大的辅助状态。[FSDP2 教程](source:fsdp2-tutorial)（PyTorch 官方文档，2025）提供 `CPUOffloadPolicy`，把参数/梯度/优化器状态的 CPU 卸载与 per-parameter `fully_shard`/DTensor 组合，代表框架层把 offload 变成可组合的并行策略选项；[DeepSpeed 官方文档](source:deepspeed-docs)（2025）也持续维护 `offload_optimizer`/`offload_param` 的 CPU 与 NVMe 配置。

硬件侧，[Grace Hopper 统一 CPU-GPU 系统内存研究](source:grace-hopper-2024)（ICPP 2024 同行评议）展示了一致/统一内存对 HPC 工作负载的早期影响；[CXL 联盟规范](source:cxl-consortium)（2026 标准）与 [GPUDirect Storage 文档](source:gpudirect-storage-docs)（2026 官方文档）分别代表内存扩展/池化与 GPU 直通存储的路径。训练系统是否会从“PCIe 分层截图”走向“统一/可扩展内存池 + 细粒度调度”仍是开放问题：CXL/NVMe 的延迟与带宽是否足以支撑参数级预取、如何在多租户集群隔离慢速内存带宽、NVMe 寿命与成本如何计入训练总拥有成本，都缺少大规模公开证据。

开放问题还包括：如何在编译/调度层自动决定哪些参数、梯度、优化器状态与激活检查点放在哪一层（类似自动 AIT 分析 + 预取优化）；在 4D/5D 并行与 MoE/CP 下，offload 与集合通信、重计算、流水线的联合收益如何建模；以及如何在保持收敛与数值（FP8/FP4 状态）的前提下降低跨层搬运算子开销。现有公开数字多来自特定 V100/DGX-2 配置，跨代 GPU 与新型互联（NVLink-C2C、CXL、GPUDirect）的对照仍有限。

## 自测与面试追问

以下 5 题按概念、计算、设计与诊断递进，用于自测，并非企业真题。

**1. 概念：为什么优先卸载优化器状态而不是参数？** 优化器状态每步只读写一次（约 24N 字节），而参数在前向、反向（及重算）中反复读取；用 AIT 看，优化器状态的 AIT 约为 $D/4$，参数与梯度约 $D$ 量级，且参数必须按层在短窗口内预取。把优化器状态放 CPU 可在最小通信 $4N$（梯度下传+参数回传）下换掉 12N 的 GPU 占用，单位带宽换来的容量最大。

**2. 计算：$N=13$B、$D=4096$、$P_{\text{eff}}=40$ TFLOPS、$BW=12$ GB/s，估算优化器/梯度卸载的效率与达到 80% 效率所需带宽。** 每步 FLOPs $=6ND=6\times13\times10^9\times4096=3.195\times10^{14}$，$T_{\text{comp}}\approx7.99$ s；搬运 $V=4N=52$ GB，$T_{\text{copy}}\approx4.33$ s；效率约 $7.99/(7.99+4.33)\approx64.9\%$（公式法：AIT $=1.5\times4096=6144$，效率 $=6144\times12\times10^9/(6144\times12\times10^9+4\times10^{13})\approx64.8\%$）。要达到 80%：$BW_{\text{req}}=4\times40\times10^{12}/(1.5\times4096)\approx26.0$ GB/s，高于 12 GB/s，说明此时需要更大 batch、更高带宽或更多重叠与分片。

**3. 计算：13B 模型 CPU 端 Adam 更新大约搬多少字节？什么条件下成为瓶颈？** 主权重、$m,v$ 读写与梯度读入合计约 30 B/参数，即 $30\times13\times10^9\approx390$ GB/步；按 CPU DRAM 100 GB/s 约 3.9 s。若 GPU 计算步时 $T_{\text{comp}}$ 小于 3.9 s（如 $D=1024$ 时约 2 s），CPU 内存带宽会先于 PCIe 成为瓶颈；$D=8192$ 时 $T_{\text{comp}}\approx16$ s，CPU 端可被隐藏。

**4. 设计：只有一张 32 GB V100 和 1.5 TB CPU 内存，要训练 13B 模型，选择 ZeRO-Offload 还是 ZeRO-Infinity？如何配置？** 先算容量：GPU 参数 26 GB 可放，CPU 优化器+梯度约 182 GB 可放，因此不必动用 NVMe，选 ZeRO-Offload 足够；配置优化器/梯度卸载、激活检查点、较大 batch（如 $D\ge8192$）与双缓冲/预取，并用 pinned memory。只有当参数本身或 CPU 内存放不下（如 100B+、万亿参数）时才需要 ZeRO-Infinity 的 NVMe 与内存中心分块。

**5. 诊断：开启 offload 后单步从 16 s 变成 22 s，如何定位？** 先用 profiler/Nsight 分解前向、反向、优化器更新、PCIe 拷贝与等待时间：若拷贝时间未与计算重叠，检查预取深度、双缓冲、CUDA stream 与同步点；若 PCIe 已满，检查 $D$ 是否太小、是否多卡争用、是否同时在做数据加载/检查点写入；若 CPU 更新或 CPU DRAM 慢，检查 NUMA、线程数、pinned buffer、优化器实现（如 fused Adam）与 CPU 内存带宽；若前向/反向变慢，检查参数预取是否打断计算、重算是否多读参数，以及 offload 的梯度分区是否触发额外集合通信。最后用固定 batch/序列的 A/B 验证瓶颈。

## 参考资料

- [Ren et al., 2021](source:zero-offload)：同行评议（USENIX ATC 2021）；ZeRO-Offload 的数据流、最小 4M 通信、13B 单卡与 40 TFLOPS 结果。
- [Rajbhandari et al., 2021](source:zero-infinity)：同行评议（SC 2021）；GPU/CPU/NVMe 层级、无限卸载引擎、带宽中心分片、内存中心分块与 32T 结果。
- [DeepSeek-AI, 2024](source:deepseek-v3-2024)：技术报告（预印本）；EMA 参数放 CPU 并异步更新、训练框架内存优化。
- [PyTorch Team, 2025](source:fsdp2-tutorial)：官方文档；FSDP2 的 `fully_shard` 与 `CPUOffloadPolicy`。
- [DeepSpeed Team, 2025](source:deepspeed-docs)：官方文档；ZeRO Offload 的 CPU/NVMe 配置与使用方式。
- [Schieffer et al., 2024](source:grace-hopper-2024)：同行评议（ICPP 2024）；Grace Hopper 统一系统内存的早期研究。
- [CXL Consortium, 2026](source:cxl-consortium)：标准；内存扩展/池化与一致性互联。
- [NVIDIA, 2026](source:gpudirect-storage-docs)：官方文档；GPU 与存储的 DMA 直通路径。

## 覆盖检查与边界

本单元覆盖 CPU/NVMe 卸载与层级显存的全部要点：把 Adam 状态放 CPU 并在 CPU 更新、GPU 保留参数与当前梯度的 ZeRO-Offload 设计；ZeRO-Infinity 把参数、梯度与优化器状态分片到 NVMe 并按需预取、带宽中心分片与内存中心分块的机制；卸载收益依赖计算与 PCIe/NVMe 拷贝重叠、PCIe 带宽与 CPU 算力而非普适结论；以及用 profiler、批大小、通信与并行组合验证的重要性。手算部分给出 13B 单卡 V100 的容量、带宽、CPU DRAM 与激活检查点卸载的对照。与相邻单元的边界：参数/梯度/优化器状态的逐级分片比例与通信量见 [数据并行与 FSDP](unit:sys.train.parallel.dp)；状态字节预算与主权重必要性见 [混合精度与优化器状态](unit:sys.train.memory.mixed)；激活显存、选择性重计算、分段检查点与并行耦合见 [激活检查点与重计算](unit:sys.train.memory.activation)；分配器保留、碎片与 CUDA Graph 见 [内存分配、碎片与峰值控制](unit:sys.train.memory.fragment)；模型权重与数据游标的持久化检查点、故障恢复见 [集群检查点](unit:sys.train.cluster.checkpoint)；存储层次与数据加载的 PCIe 争用见 [存储层次与数据供给](topic:sys.hw.storage)。本单元不展开 PCIe 协议、NVMe 文件系统、CXL 一致性与统一内存的硬件细节。

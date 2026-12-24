---
uid: fnd.dl.pytorch.tensors
kind: unit
title: 张量、广播与设备管理
description: 从存储、形状、步长与偏移出发解释张量视图与拷贝、广播的零步长语义、CPU/GPU 异步拷贝以及原地操作如何触发 autograd 版本计数错误。
order: 1
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

考虑一个典型的形状错误：模型输出 logits 形状为 $(B,T,V)$，标签形状为 $(B,T)$，直接调用交叉熵损失时，框架可能不会立刻报错，而是按默认的类维做一次看似成功的广播，训练 loss 缓慢下降却学不到正确模式；另一个常见场景是 `x.transpose(0,1).view(-1)` 突然抛出“shape is invalid for input of size”错误，而把 `view` 换成 `reshape` 就能运行，但团队没人知道这次替换悄悄复制了一份数十兆字节的数据。再如，某个“优化”把 `x += 1` 写进被反向传播使用的中间结果，前向数值正确，调用 `backward()` 时才出现 “one of the variables needed for gradient computation has been modified by an inplace operation”。

这些现象的共同根源是：**张量不是一个孤立的数值表，而是“存储 + 元数据 + 设备 + 自动微分记录”四层状态的组合。** 框架 API 的大多数静默错误和性能瓶颈都来自其中某一层：步长与偏移决定一次操作共享还是复制存储；广播决定形状如何对齐、梯度如何归约；设备与内存类型决定拷贝同步还是异步；版本计数决定原地修改能否被安全地求导。本单元结束时，你应能

- 由形状、步长、存储偏移和元素大小计算任意元素的地址，并判断两个张量是否共享存储；
- 区分 `view`、`reshape`、`contiguous`、`clone`、`expand` 与 `repeat` 的拷贝语义和适用条件；
- 写出广播的结果形状与“有效步长”，并推导广播维度上梯度的求和归约；
- 解释 CPU/GPU 拷贝、固定内存与异步流的同步关系，用带宽与算术强度估算瓶颈；
- 预测原地操作何时触发 autograd 版本计数错误，并给出安全替代方案。

本单元的定位是“张量作为内存对象的语义”，不是线性代数本身：张量收缩、`einsum` 与高阶分解见 [张量、爱因斯坦求和与线性映射复合](unit:fnd.math.linear.tensor-ops)；求导机制见下一单元 [计算图、梯度记录与反向模式微分](unit:fnd.dl.pytorch.autograd)；算子融合与布局优化见 [混合精度、数据加载与 torch.compile](unit:fnd.dl.pytorch.amp-data-compile)。

## 先修与直觉

先修包括：NumPy `ndarray` 的基本使用（[NumPy 文档](source:numpy-docs)）、[张量与线性映射复合](unit:fnd.math.linear.tensor-ops) 中的轴与形状约定，以及 [特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd) 中“把矩阵看作线性映射”的视角。若你不熟悉行主序与列主序，可以先记住下面这张图：一维连续内存被切成等宽的行，遇到新维度就在外层加一个“步幅”，类似在一排储物格上用不同长度的跨步取数。

<figure class="theory-figure">
<svg viewBox="0 0 720 250" role="img" aria-labelledby="tensor-store-title tensor-store-desc" xmlns="http://www.w3.org/2000/svg">
<title id="tensor-store-title">张量的存储、形状与步长</title>
<desc id="tensor-store-desc">左侧是一段连续的一维存储，包含 6 个 float32 元素；中间是形状 2×3、步长 (3,1)、偏移 0 的张量视图，元素地址为 offset+i*3+j；右侧转置张量形状 3×2、步长 (1,3)，不移动存储，只是改变索引映射。</desc>
<defs><marker id="ts-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="13" fill="#152234">
<text x="24" y="26">一维存储 storage（连续 float32）</text>
<g stroke="#8aa0b3" fill="#eef4f2">
<rect x="24" y="40" width="56" height="42"/><rect x="80" y="40" width="56" height="42"/>
<rect x="136" y="40" width="56" height="42"/><rect x="192" y="40" width="56" height="42"/>
<rect x="248" y="40" width="56" height="42"/><rect x="304" y="40" width="56" height="42"/>
</g>
<g fill="#586779" font-size="11" text-anchor="middle">
<text x="52" y="66">a0</text><text x="108" y="66">a1</text><text x="164" y="66">a2</text>
<text x="220" y="66">a3</text><text x="276" y="66">a4</text><text x="332" y="66">a5</text>
<text x="52" y="98">0</text><text x="108" y="98">1</text><text x="164" y="98">2</text>
<text x="220" y="98">3</text><text x="276" y="98">4</text><text x="332" y="98">5</text>
</g>
<text x="402" y="26">视图 T：shape=(2,3), stride=(3,1), offset=0</text>
<g stroke="#057465" fill="#e8f3ef">
<rect x="402" y="40" width="56" height="38"/><rect x="458" y="40" width="56" height="38"/><rect x="514" y="40" width="56" height="38"/>
<rect x="402" y="78" width="56" height="38"/><rect x="458" y="78" width="56" height="38"/><rect x="514" y="78" width="56" height="38"/>
</g>
<g font-size="11" text-anchor="middle" fill="#152234">
<text x="430" y="64">a0</text><text x="486" y="64">a1</text><text x="542" y="64">a2</text>
<text x="430" y="102">a3</text><text x="486" y="102">a4</text><text x="542" y="102">a5</text>
</g>
<text x="402" y="146">T[i,j] 的地址 = offset + 3i + j</text>
<text x="402" y="172">Tᵀ：shape=(3,2), stride=(1,3), offset=0</text>
<text x="402" y="198">Tᵀ[i,j] 的地址 = 0 + 1·i + 3·j</text>
<g stroke="#586779" stroke-width="1.6" fill="none" marker-end="url(#ts-arrow)">
<path d="M620 60 C 660 60, 660 120, 620 120"/>
<path d="M372 61 H396"/>
</g>
<text x="402" y="228" fill="#586779" font-size="11">转置、切片、expand 只改元数据，共享同一存储</text>
</g>
</svg>
<figcaption>

图 1：形状给出每个维度的大小，步长给出沿该维度前进 1 步需要跨过多少个元素，偏移给出第一个元素在存储中的起点。转置只是交换两个维度的步长，不发生数据搬移。

</figcaption>
</figure>

直觉图像是“索引映射”：存储是一条线性的格子，形状告诉你有多少个维度，步长告诉你每走一步跨多少格，偏移告诉你从哪一格开始。这个直觉的适用边界是**步进式（strided）稠密张量**；稀疏张量、嵌套张量或量化张量使用不同的内部表示，不能直接套用地址公式。另外，视图共享存储不等于“所有操作都零成本”：转置后的张量虽然创建是 $O(1)$，但后续按行读取时访问不连续，缓存局部性可能显著变差。

## 严格定义、符号与假设

**定义（步进式张量）。** 一个步进式张量 $T$ 由以下数据确定：存储缓冲区 $\mathcal{S}$（类型化数组，元素大小为 $s$ 字节）、形状 $\mathbf{d}=(d_0,\dots,d_{n-1})\in\mathbb{Z}_{\ge0}^n$、步长 $\mathbf{s}=(s_0,\dots,s_{n-1})\in\mathbb{Z}^n$、存储偏移 $o\in\mathbb{Z}_{\ge0}$、数据类型 $\tau$、设备 $\delta$ 以及自动微分元数据（`requires_grad`、`grad_fn`、版本计数等）。元素 $T[i_0,\dots,i_{n-1}]$（$0\le i_k<d_k$）位于存储的第

$$
\operatorname{addr}_T(i_0,\dots,i_{n-1}) = o + \sum_{k=0}^{n-1} i_k s_k
$$

个元素位置，其中地址以元素为单位；换算成字节再乘 $s=\operatorname{itemsize}(\tau)$。当 $d_k=0$ 时没有合法元素，地址公式不适用。

**定义（连续、行主序与存储共享）。** 若存在排列使步长满足“最内层步长为 1，外一层步长等于内层维数与步长的乘积”，称张量按该维序连续；标准行主序（C-order）要求 $s_{n-1}=1$ 且 $s_{k}=d_{k+1}s_{k+1}$。若两个张量拥有相同的存储缓冲区与数据类型，且不同索引可能映射到同一元素（或一个张量的元素集合是另一个的子集），称它们**共享存储**。视图（view）是共享存储的新张量对象；拷贝（copy）分配新存储并复制数值。

**定义（广播）。** 对形状 $\mathbf{a}\in\mathbb{Z}_{\ge0}^n$ 与 $\mathbf{b}\in\mathbb{Z}_{\ge0}^m$ 的两个张量，先从右侧对齐，在左边补 1 使维度数都为 $n=\max(n,m)$，得到 $\tilde{\mathbf{a}},\tilde{\mathbf{b}}\in\mathbb{Z}_{\ge0}^n$。广播合法当且仅当对每个轴 $k$ 有

$$
\tilde a_k = \tilde b_k \quad\text{or}\quad \tilde a_k = 1 \quad\text{or}\quad \tilde b_k = 1,
$$

此时结果形状 $c_k=\max(\tilde a_k,\tilde b_k)$。形状为 1 的轴在广播后被“拉伸”到 $c_k$ 步，不分配新数据：其有效步长置零，其他轴保持原步长。

**符号与假设。** 下文默认：① 数值类型为 FP32/FP16/BF16/INT 等规则步进类型；② 张量默认按行主序连续分配，除非明确说明视图；③ 广播只对“某轴大小为 1”的轴扩展，不改变数据；④ 地址公式中的下标都是 0-based；⑤ 设备模型假设 CPU 通用内存与 GPU 显存分离，主机—设备传输需要显式 DMA 或拷贝引擎，流内操作有序、跨流可能需要同步。文中“带宽”“峰值算力”数值仅作量级示意，实际值依赖具体硬件。

## 推导与机制

### 1. 地址公式为什么成立：从线性存储到多维索引

假设存储按行主序组织。考虑二维张量 $T\in\mathbb{R}^{d_0\times d_1}$，第 0 行元素依次存放在偏移 $o,o+1,\dots,o+d_1-1$，第 1 行接着存放。于是第 $i_0$ 行第 0 列的地址为 $o+i_0 d_1$，同一行内列索引 $i_1$ 每增加 1，地址加 1：

$$
\operatorname{addr}(i_0,i_1)=o+i_0 d_1+i_1.
$$

对 $n$ 维张量归纳：固定外层索引 $(i_0,\dots,i_{n-2})$ 后，最内层连续存放 $d_{n-1}$ 个元素，因此 $s_{n-1}=1$；每增加一层外层索引，需要跳过一个完整的“内层块”，其元素数为 $d_{k+1}s_{k+1}$，故 $s_k=d_{k+1}s_{k+1}$。代回即得通用公式。反过来，若两个张量记录相同的 $(\mathbf{d},\mathbf{s},o,\mathcal{S})$，它们索引同一地址，共享存储；如果只改 $\mathbf{s}$ 与 $\mathbf{d}$ 保持地址映射一致，就得到零拷贝视图。转置把 $(\mathbf{d},\mathbf{s})$ 中第 0、1 维同时交换：$T^\top$ 的 $T^\top[j,i]=T[i,j]$，地址为 $o+i s_0+j s_1$，以 $(j,i)$ 为坐标就是 $o+j s_1+i s_0$，所以转置张量的步长是 $(s_1,s_0)$。

### 2. 什么时候能返回视图：步长兼容性

`view` 的目标是在不复制的情况下为同一段元素重新解释形状。设原张量元素地址集合为 $[o,o+\sum (d_k-1)s_k]$ 内的网格点。若新形状 $\mathbf{d}'$ 能表达为“把原张量按**连续块**合并或拆分”，则存在新步长 $\mathbf{s}'$ 使地址公式覆盖相同元素且一一对应。对连续张量，任意把相邻维度分裂或合并都可行：例如 $(2,3,4)$ 连续张量可 view 成 $(2,12)$ 或 $(6,4)$，新步长分别为 $(12,1)$、$(4,1)$。但若原张量**不连续**，例如转置后的 $(3,2)$ 张量步长为 $(1,3)$，想 view 成 $(6,)$ 就需要一个一维步长 1 的顺序遍历；地址 $o+i$ 会访问到不属于该转置视图的元素，因而不可能。此时 `reshape` 会退化为：先按目标逻辑顺序复制一份连续存储，再返回视图。PyTorch 文档把 `view` 的失败归因于“shape 与 stride 不兼容”，并把 `reshape` 定义为“能 view 则 view，否则 copy”（[PyTorch 教程](source:pytorch-tutorial)）。

由此得到判定流程：先检查逻辑连续顺序下的“块边界”是否与原步长一致，只要发现某一维被拆开时该维步长不等于内层块跨度，就必须复制。`contiguous()` 在张量已连续时返回自身（$O(1)$ 无拷贝），否则按行主序分配新存储，$O(N)$ 复制。

### 3. 广播的零步长与 VJP 归约

广播把尺寸为 1 的轴的有效步长设为 0。设 $x$ 形状 $(2,1)$，$y$ 形状 $(1,3)$，二者广播为 $(2,3)$。对齐后：

$$
x^{\text{eff}}:\ \text{shape}=(2,3),\ \text{stride}=(1,0);\qquad
y^{\text{eff}}:\ \text{shape}=(2,3),\ \text{stride}=(0,1).
$$

被拉伸的轴步长为 0，意味着沿该轴走一步仍停在同一地址，所以结果 $z_{ij}=x_{i,0}+y_{0,j}$ 对 $j$ 不依赖 $x_{i,0}$ 的索引，而是重复使用同一个 $x$ 元素。这解释了为什么 `expand` 不需要额外内存。

反向传播时，设上游梯度 $G_{ij}=\partial L/\partial z_{ij}$。由链式法则，每个 $x_{i,0}$ 被用到了所有 $j=0,\dots,2$ 次，因此

$$
\frac{\partial L}{\partial x_{i,0}}=\sum_{j=0}^{2} \frac{\partial L}{\partial z_{ij}}\frac{\partial z_{ij}}{\partial x_{i,0}}
=\sum_{j=0}^{2} G_{ij},
$$

同理 $\partial L/\partial y_{0,j}=\sum_{i=0}^{1}G_{ij}$。即自动微分在广播维度上执行求和（`sum_to_size`），把形状 $(2,3)$ 的梯度归约回 $(2,1)$ 与 $(1,3)$。这一归约是正确性的关键：若误以为广播后各份副本独立，就会漏加或重复加梯度。还要注意，`expand` 得到的视图在扩张轴上有重叠地址，对这样的维度做原地写会同时修改多个逻辑元素，框架通常禁止；需要独立数值时应使用 `repeat` 复制或先 `clone`。

### 4. 设备、固定内存与异步拷贝

CPU 内存与 GPU 显存是物理分离的地址空间。张量从 CPU 移到 GPU 需要一次主机到设备（H2D）拷贝，反向需要 D2H；同一 GPU 内张量到张量的拷贝也有代价。拷贝时间近似为

$$
t_{\text{copy}} \approx \frac{\text{bytes}}{\text{effective bandwidth}},
$$

其中 PCIe 互连双向带宽与 GPU 显存带宽往往相差一到两个数量级。例如一次元素级运算要读两个数组、写一个数组，若每个数组为 $4N$ 字节，则数据量为 $12N$ 字节，算术强度（FLOP/byte）在低算力 elementwise 运算中通常小于 1，执行时间由带宽而非峰值 FLOP 决定。

普通可分页（pageable）主机内存的异步拷贝需要驱动先把数据暂存到固定的内部缓冲区，`tensor.to(device, non_blocking=True)` 不一定真正异步。固定内存（pinned memory，由 `Tensor.pin_memory()` 或 `DataLoader(pin_memory=True)` 分配）通过页锁定避免换页与额外暂存，使 DMA 引擎能在拷贝期间让 CPU 继续准备下一批数据。典型流水线是：

```text
输入: host batch H（可分页）, stream s_h2d（与计算流不同）
1. H_pin ← H.pin_memory()            # 或由 DataLoader 直接在固定内存中分配
2. on stream s_h2d: H_dev ← H_pin.to(device, non_blocking=True)
3. on compute stream: 记录事件 e ← wait_stream(s_h2d)
4. compute(H_dev, ...)               # 与下一批 H 的 CPU 预处理重叠
5. 反向传播前确保梯度/优化器状态在正确设备且计算完成
```

异步正确地工作依赖三点：源内存必须是固定内存；拷贝与消费它的计算必须在同一流或通过事件建立依赖；跨流共享的张量需要 `record_stream`/事件同步，否则可能读到未完成的数据。固定内存也不是越多越好——它占用不可换出的物理页，过量使用会挤压系统内存。`copy_` 与 `to(device, copy=True)` 总是执行拷贝；若目标设备相同且不要求拷贝，`to` 可能返回当前张量本身。

### 5. 原地操作、累加器与版本计数

自动微分在反向传播时需要前向保存的某些张量（例如乘法保存的两个因子、幂运算的底数、激活输出等）。如果在前向与反向之间原地修改了这些张量，反向读到的值与求导公式对应的值不一致。数学上，若 $y=ax$ 且保存 $a$，在计算 $\partial L/\partial x=a\cdot \bar y$ 前把 $a$ 原地改成 $a'$，得到的是错误梯度 $a'\bar y$。

PyTorch 的防护是**版本计数（version counter）**：每个张量有记录原地修改次数的版本号，视图共享计数器；反向节点在保存张量时记录版本，反向使用前若发现版本已变则抛错。原地修改叶子张量（`requires_grad=True` 且无 `grad_fn`）在多数情况下会被直接拒绝，因为优化器或用户可能正持有其原始值；对中间结果虽可能允许，但一旦该结果已被保存供反向使用，后续 `backward()` 就会失败。示例：

```text
a = tensor([1., 2.], requires_grad=True)
b = a ** 2                 # b 需要保存 a 以计算 2a
c = b ** 3                 # c 的反向需要保存 b
loss = c.sum()
b.add_(1.0)                # 修改被 c 保存的 b，版本计数 +1
loss.backward()            # RuntimeError：b 已被原地修改
```

正确做法包括：用非原地版本（`y = y + 1` 或 `y = y.clone()`）；在知道不需要反向的地方用 `detach()`/`no_grad()`；对必须原地累积的张量（如梯度外积累加）在计算图外进行；或者使用 `torch.autograd.graph.saved_tensors_hooks` 控制保存内容（见单元 2）。`in-place` 与 view 的交互还有一个细节：对视图的原地修改会递增底层存储共享的版本，从而影响所有共享该存储且被保存的视图。

## 算法流程与复杂度

广播形状推断与有效步长计算可以写成一个确定的前向过程。设输入形状列表 $[\mathbf{a}^{(1)},\dots,\mathbf{a}^{(p)}]$：

```text
输入: 形状列表 shapes；各张量的 stride、offset
1. n ← max_k len(shape_k)
2. 对每个 shape：左侧补 1 到长度 n
3. 对轴 j = 0..n-1:
     非 1 尺寸集合 S = {a_k[j] | a_k[j] != 1}
     若 |S| > 1: 报错 “shapes cannot be broadcast”
     out[j] ← 1（若 S 空）否则 S 中唯一值
     对每个张量 k:
        若补维或 dim_k[j] == 1 且 out[j] > 1: eff_stride_k[j] ← 0
        否则 eff_stride_k[j] ← stride_k[j]
4. 返回 out 与各 eff_stride
```

复杂度：广播形状推断只与维数 $n$ 和各输入个数 $p$ 有关，为 $O(pn)$，与元素总数无关；输出张量的逻辑元素数为 $\prod_j \text{out}[j]$，逐元素运算需要 $O(N)$ 时间。普通二维矩阵乘的复杂度为 $O(mnk)$，与广播的线性阶段不同，矩阵乘会花掉主要算力。

| 操作类别 | 典型时间 | 典型额外空间 | 限制条件 |
| --- | --- | --- | --- |
| `view` / `transpose` / `permute` / `expand` / 切片 | $O(1)$ 元数据 | 无（共享存储） | 形状与步长兼容；expand 要求原维为 1 或已为 1 |
| `reshape` | 若可 view 则 $O(1)$，否则 $O(N)$ 拷贝 | 不可 view 时 $O(N\cdot s)$ | 非连续布局可能复制 |
| `contiguous` | 已连续 $O(1)$，否则 $O(N)$ | 否则 $O(N\cdot s)$ | 指定维序；会改变元素顺序/布局 |
| `clone` / `repeat` / `copy_` | $O(N)$ 拷贝 | $O(N\cdot s)$ | 分配新存储或写入已有存储 |
| 逐元素二元运算（含广播） | $O(N_{\text{out}})$ | $O(N_{\text{out}}\cdot s)$ 输出 | 广播合法性；大输出可能超显存 |
| 设备拷贝 | $O(N)$ 字节传输 | 目标设备 $O(N\cdot s)$ | 带宽限制；固定内存决定异步能力 |

## 手算示例

**例 1（形状、步长、偏移与视图）。** 取连续张量 $T\in\mathbb{R}^{2\times3}$，形状 $(2,3)$、步长 $(3,1)$、偏移 0，存储对应元素

$$
\text{storage} = [a_0,a_1,a_2,a_3,a_4,a_5].
$$

于是 $T_{0,1}=a_1$（地址 $0+0\cdot3+1\cdot1=1$），$T_{1,2}=a_5$（地址 $0+1\cdot3+2=5$）。令 $U=T^{\top}$，则 $U$ 的形状 $(3,2)$、步长 $(1,3)$、偏移 0，$U_{2,1}=T_{1,2}=a_5$，地址 $0+2\cdot1+1\cdot3=5$。再看 $V=U[1,:]$：由于第 0 个索引固定为 1，$V$ 的形状 $(2,)$，步长为 $U$ 的第 1 轴步长 3，偏移为 $1\cdot1=1$，元素地址为 $1$ 与 $4$，即 $[a_1,a_4]$。$V$ 的一维步长为 3，不是 1，因此不连续；对 $U$ 调用 `reshape(6)` 会复制存储，生成的连续序列按 $U$ 的行主序是 $[a_0,a_3,a_1,a_4,a_2,a_5]$。对 $T$ 调用 `reshape(3,2)` 则因为连续，可以零拷贝 view 成步长 $(2,1)$。若直接 `T.t().view(6)` 则失败，因为步长 $(1,3)$ 无法用一维步长 1 表达同一顺序。

**例 2（广播与梯度归约）。** 令

$$
x=\begin{pmatrix}1\\2\end{pmatrix}\in\mathbb{R}^{2\times1},\qquad
y=\begin{pmatrix}10&20&30\end{pmatrix}\in\mathbb{R}^{1\times3}.
$$

广播后 $x$ 的有效步长为 $(1,0)$，$y$ 的有效步长为 $(0,1)$，结果

$$
z=x+y=\begin{pmatrix}11&21&31\\12&22&32\end{pmatrix}.
$$

设上游梯度 $G=\begin{pmatrix}1&2&3\\4&5&6\end{pmatrix}$。则

$$
\bar x_{0,0}=1+2+3=6,\quad \bar x_{1,0}=4+5+6=15,
\qquad
\bar y_{0,0}=1+4=5,\ \bar y_{0,1}=2+5=7,\ \bar y_{0,2}=3+6=9.
$$

即 $\bar x=(6,15)^\top$ 形状回到 $(2,1)$，$\bar y=(5,7,9)$ 形状回到 $(1,3)$。若错误地把 $\bar x$ 保持为 $(2,3)$ 或直接取第一列，就会得到 $(1,4)$ 而非 $(6,15)$。

**例 3（内存与带宽估算）。** 一个 $4096\times4096$ 的 FP32 矩阵含 $N=4096^2=16{,}777{,}216$ 个元素，占 $4N=67{,}108{,}864$ 字节，即约 64 MiB。若做一次输出为同尺寸的逐元素加法 $C=A+B$，需读 $A,B$ 共 128 MiB、写 $C$ 64 MiB，合计 192 MiB；若有效带宽为 1 TB/s，下界时间约 $192\times2^{20}/(10^{12})\approx 0.20$ ms。若同一尺寸做矩阵乘 $C=AB$，浮点运算量为 $2N\cdot4096=2\cdot4096^3\approx1.374\times10^{11}$ FLOP；在 20 TFLOP/s 有效算力下约 6.9 ms，算术强度约 $1.374\times10^{11}/(192\times2^{20})\approx682$ FLOP/byte，远高于该机器的带宽—算力平衡点（$20\times10^{12}/10^{12}=20$ FLOP/byte），因此矩阵乘是算力受限，而逐元素操作是带宽受限。这解释了为什么融合逐元素链、避免中间结果落盘能带来成倍收益（相关 IO 视角见 [FlashAttention on a Napkin](source:flash-attention-napkin-2024) 与 [AI and Memory Wall](source:ai-memory-wall)）。

**例 4（版本计数）。** 接上文，设 $a=1$，$b=a^2=1$，$c=b^3=1$，上游梯度 $\bar c=1$。正确梯度为 $\partial c/\partial a=3b^2\cdot 2a=6a^5=6$。若在反向前置 $b\leftarrow b+1=2$，反向将读到 $b=2$ 并计算 $3\cdot 2^2\cdot 2\cdot 1=24$，错误。版本计数会在反向读取前发现 $b$ 的版本从 0 变为 1，抛出异常而不是给出 24。若确实想用修改后的值参与求导，应重新建立表达式 $b'=b+1$（新张量，版本不同）并重新计算后续图。

## 变体与对比

| 操作 | 是否共享存储 | 代价 | 何时使用 | 典型陷阱 |
| --- | --- | --- | --- | --- |
| `view(shape)` | 是 | $O(1)$ | 确认连续/兼容步长，性能敏感路径 | 非连续时抛错 |
| `reshape(shape)` | 优先共享，否则拷贝 | $O(1)$ 或 $O(N)$ | 不确定布局时的安全写法 | 可能静默拷贝；逻辑顺序可能改变视图方向 |
| `contiguous()` | 连续时返回自身；否则新存储 | $O(1)$ 或 $O(N)$ | 传给要求连续布局的内核/库 | 过早调用浪费带宽；转置后立刻 contiguous 很常见但常可避免 |
| `clone()` | 否 | $O(N)$ | 需要独立修改、打破别名、保存快照 | 以为 clone 会脱离 autograd（`clone` 仍可导） |
| `detach()` | 是 | $O(1)$ | 截断梯度、缓存目标值 | 与原张量共享存储；原地修改会破坏原图 |
| `expand(*sizes)` | 是 | $O(1)$ | 广播视图、给广播轴补维 | 扩张轴步长 0；不能对扩张轴原地写 |
| `repeat(*sizes)` | 否 | $O(N)$ 按重复后大小 | 需要真实复制多份数据 | 大倍率复制导致显存暴涨 |
| `.to(device)` / 固定内存 | 跨设备通常拷贝 | 带宽受限 | 输入搬移与重叠 | 非固定内存 `non_blocking` 不保证异步；跨流未同步 |

**内存布局变体。** 连续张量默认按 C-order；`channels_last` 对卷积特征图把通道维放到最内层，使 NHWC 访问更连续，适合某些卷积与归一化内核，但元素顺序变化意味着在标准操作中可能触发隐式重排。对于批量矩阵乘与注意力，`transpose`+`matmul` 通常由 BLAS/内核直接处理转置步长，不必先 `contiguous`；但若后续接自定义内核要求特定步长，则需显式重排。布局选择是性能调优而非数学语义，任何布局下张量的逻辑值不变，但别名、原地操作与版本计数的行为一致。

**设备变体。** 设备迁移有同步与异步两种模式：默认同步拷贝便于调试，固定内存 + 非阻塞拷贝用于把 H2D 隐藏在计算后面；`cudaMallocAsync` 等显存分配器缓存内存块以减少分配开销，但会保留显存峰值。CPU 侧的内存带宽与缓存层次同样影响小算子性能，[AI and Memory Wall](source:ai-memory-wall) 指出现代负载常在显存/内存带宽处受限，而非峰值 FLOP。

## 误区、反例与边界

1. **“`reshape` 总是零拷贝，或者 `view` 与 `reshape` 完全等价。”** 反例：对转置后的 $(3,2)$ 张量 `reshape(6)` 必须复制；`view(6)` 直接报错。二者语义相同但约束不同，性能敏感的代码应确认布局或使用 `contiguous` 后 `view`，并验证没有隐式复制。
2. **“广播会为每个元素复制数据。”** 错。广播通过步长 0 的视图完成，`expand` 后存储不变；但这意味着多个逻辑位置共享同一内存，不能对广播轴原地赋值（如 `z[0] += 1` 或对 expand 结果写入），否则重叠写与分割错误同时发生。
3. **“非阻塞拷贝总是异步的。”** 反例：源张量位于可分页内存时，`to(device, non_blocking=True)` 可能先同步拷贝到内部固定缓冲区，实际并未与计算重叠。异步需要固定内存、非阻塞拷贝以及正确的流/事件依赖；在消费前不建立依赖会读到旧数据。
4. **“`tensor.to(device)` 一定分配新张量。”** 若设备、dtype 与 memory format 都相同，`to` 可能返回原张量本身。修改返回值可能影响原张量；需要独立副本时显式 `clone()`。反之 `copy=True` 才强制拷贝。
5. **“`detach()` 只是复制了一份数值。”** `detach()` 共享存储并去掉梯度历史；对 detached 张量原地修改会影响原张量，进而触发原图版本计数错误或产生错误值。要保留数值快照应 `clone().detach()` 或 `detach().clone()`。
6. **“任何原地操作都一定会让 autograd 报错。”** 只有当被原地修改的张量参与了图、且其值被保存供反向使用（或其为需要梯度的叶子）时才会报错；在 `no_grad()`/`inference_mode()` 下、或对从未被保存的临时缓冲区原地更新（如缓冲区累加）通常安全。判断依据是“反向是否需要旧值”，不是“是否原地”。
7. **“把 `requires_grad` 设在非浮点张量上也能求导。”** 整数/布尔张量不能保存梯度，`requires_grad=True` 会被拒绝或后续操作无梯度；需要可导的索引或掩码应先转浮点。Embedding 的索引本身是整数，但查表结果是浮点并可导。
8. **“视图一定比拷贝快、内存一定更省。”** 转置/切片视图创建是 $O(1)$，但后续访问跳步导致缓存命中率低，某些内核为读取便宜反而会先 `contiguous()`；视图也让存储生命周期被延长（只要视图存活，原存储不能释放），显存诊断时要检查 `untyped_storage().nbytes()` 而非单个张量 `numel()`。

## 前沿与开放问题

张量布局与数据搬移在 2024 年后重新成为性能核心，因为算力增长快于内存带宽：

- **IO 感知内核与异步低精度。** [FlashAttention-3](source:flashattention-3)（Shah 等，2024，预印本）面向 Hopper 架构利用异步指令（如 TMA/WGMMA）与低精度（FP8）在 HBM 与片上存储之间流水线搬运数据，展示了“减少全局内存读写”与“重叠搬运/计算”如何决定注意力有效速度；[FlashAttention on a Napkin](source:flash-attention-napkin-2024)（2024）用图示方法把 IO 复杂度、算术强度与 tiling 讲清楚。开放问题包括：异步流水线在可移植性与正确性上的复杂度、FP8 数值范围与缩放策略、以及编译器能否自动发现这些布局/融合机会。
- **内存墙与低精度缩放律。** [AI and Memory Wall](source:ai-memory-wall)（Gholami 等，2024，IEEE Micro 综述）系统给出内存带宽相对于算力增长落后的趋势及对模型架构与硬件设计的影响；[Scaling Laws for Precision](source:precision-scaling-2024)（Kumar 等，2024，预印本）研究低精度训练与模型/数据规模的耦合，指出精度误差会随训练 token 数累积，过度训练会放大低精度损失。这些结论仍依赖具体模型、硬件与训练配方，不能直接当作跨规模定律。
- **编译器布局与动态形状。** [torch.compile 文档](source:pytorch-compile)（PyTorch 团队，2025）描述编译器后续端会进行算子融合、布局选择与内存规划；动态形状、无连续输入的视图与别名关系使优化器必须同时维护正确性与性能。当前框架对“何时自动融合/何时保留拷贝”的诊断仍不透明，开发者需要结合 profiler 与 layout 检查判断瓶颈。

## 自测与面试追问

以下为自测题，不是企业真题；答案要点用于核对概念，不要求背原句。

1. **概念题**：一个张量形状 $(2,3,4)$、步长 $(12,4,1)$、偏移 $0$，元素 $T[1,2,3]$ 的地址是多少？若对其做 `transpose(0,2)`，新形状、步长、偏移与 $T'[3,2,1]$ 的地址各是什么？  
   *要点*：地址 $0+1\cdot12+2\cdot4+3\cdot1=23$。转置后形状 $(4,3,2)$、步长 $(1,4,12)$、偏移不变；$T'[3,2,1]$ 对应原 $T[1,2,3]$，地址 $3\cdot1+2\cdot4+1\cdot12=23$。
2. **推导题**：设 $x$ 形状 $(B,1,D)$、$y$ 形状 $(B,T,1)$，写出 $x+y$ 的结果形状、两者有效步长，以及反向传播时 $\partial L/\partial(x+y)$ 到 $\partial L/\partial x$、$\partial L/\partial y$ 的归约公式。  
   *要点*：结果 $(B,T,D)$；$x$ 在 $T$ 轴步长 0、$y$ 在 $D$ 轴步长 0；$\bar x_{b,0,d}=\sum_t \bar z_{b,t,d}$，$\bar y_{b,t,0}=\sum_d \bar z_{b,t,d}$。这说明广播不是“复制后各份独立”。
3. **诊断题**：`x = torch.randn(4,3, requires_grad=True); y = x.transpose(0,1); z = y.view(-1).sum(); z.backward()` 会发生什么？给出两种修复并说明代价。  
   *要点*：`y` 不连续，`view(-1)` 报错；可改 `y.reshape(-1)`（可能一次 $O(N)$ 拷贝）或先 `y.contiguous().view(-1)`。若逻辑顺序无关，可在转置前 reshape（不拷贝）或用合适的 `permute`/保持原布局。
4. **性能题**：一批数据为 $64\times3\times224\times224$ 的 FP32 图像，从 CPU 拷到 GPU 后做一次逐元素归一化。若裸数据约 36.7 MiB，PCIe 有效带宽 20 GB/s、GPU 显存带宽 1 TB/s，粗估拷贝与归一化哪个更久？如何隐藏？  
   *要点*：拷贝约 $36.7\text{ MiB}/20\text{ GB/s}\approx1.9$ ms；归一化读写若 3 倍数据量，$110\text{ MiB}/1\text{ TB/s}\approx0.11$ ms，拷贝主导。用 `DataLoader(pin_memory=True)` 与 `to(non_blocking=True)` 配合双缓冲/独立拷贝流，让下一批 H2D 与当前批计算重叠。
5. **设计题**：为什么 `expand` 后的张量不能做 `add_`？如果确实需要每个位置独立加 1，应该怎么做？如何在保持梯度的前提下避免拷贝？  
   *要点*：expand 在扩张轴上步长为 0，多个逻辑元素指向同一内存，原地写会重叠/冲突；需 `repeat` 或 `clone` 得独立存储后加。若只是前向数值相加且不修改原值，用非原地 `+` 产生新张量即可；若想避免新拷贝，只能在消费端用支持广播的内核（不物化 expand 结果）。

## 参考资料与覆盖检查

- PyTorch 官方教程，*Learn the Basics*：张量、视图、自动微分与训练流程的基础 API（[pytorch-tutorial](source:pytorch-tutorial)）。
- NumPy 官方文档：`ndarray` 的形状、步长、广播规则与内存布局（[numpy-docs](source:numpy-docs)）。
- Paszke et al., *PyTorch: An Imperative Style, High-Performance Deep Learning Library*（NeurIPS 2019）：动态图实现与张量存储设计（[paszke-2019-pytorch](source:paszke-2019-pytorch)）。
- Gholami et al., *AI and Memory Wall*（IEEE Micro 2024）：内存带宽瓶颈与算术强度（[ai-memory-wall](source:ai-memory-wall)）。
- Shah et al., *FlashAttention-3*（2024，预印本）：异步低精度 IO 感知内核（[flashattention-3](source:flashattention-3)）。
- *FlashAttention on a Napkin*（2024）：IO 复杂度的图示推导（[flash-attention-napkin-2024](source:flash-attention-napkin-2024)）。
- PyTorch 团队，*torch.compile Documentation*：布局、融合与编译器边界（[pytorch-compile](source:pytorch-compile)）。

**覆盖检查。** 本单元对应知识要点：① 形状、步长、存储偏移与视图/拷贝——见“严格定义”“推导 1–2”“手算例 1”与对比表；② 广播规则与维度对齐错误——见“推导 3”“手算例 2”与误区 2；③ CPU/GPU/固定内存异步拷贝——见“推导 4”“算法流程”与误区 3–4；④ 原地操作对 autograd 版本计数的影响——见“推导 5”“手算例 4”与误区 5–6。与下一单元 [计算图、梯度记录与反向模式微分](unit:fnd.dl.pytorch.autograd) 的边界是：本单元讲“张量对象与内存语义”，下一单元讲“运算如何组成可微图以及梯度如何调度”，不重复链式法则与 VJP 推导。布局与带宽的系统层扩展见 [GPU 架构与性能模型](topic:sys.hw.gpu) 与 [GPU 编程与算子](topic:sys.hw.kernels)。

---
uid: sys.inf.quant.ptq
kind: unit
title: 后训练量化与 GPTQ
description: 从逐层输出误差与近似 Hessian 出发，推导 GPTQ 的误差补偿、列分块与惰性批更新，手算量化误差与 4/3/2-bit 显存压缩，并说明校准集、评估与失效边界。
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

70 亿参数模型用 FP16 保存约需 $7\times10^9\times2=14$ GB 权重，175B 模型约需 350 GB，放不进单张 80 GB GPU。**单请求解码每生成一个 token 都要把全部权重从 HBM 读一遍**，每个 token 的矩阵乘计算量约为 $2N$ FLOPs，算术强度只有约 1 FLOP/Byte，远低于 Roofline 拐点；权重存储与读取因此是小 batch、长上下文时的主要瓶颈。把权重压到 4 bit 或 3 bit，可直接减少权重体积与每步带宽。

量化感知训练（Quantization-Aware Training, QAT）要在训练中模拟量化并反向传播，但 LLM 全量训练成本极高，且很多模型只有权重、没有原始训练管线与数据。工业界因此使用**后训练量化（Post-Training Quantization, PTQ）**：用一小批校准数据估计激活统计，直接修改已训练权重，不做反向传播。GPTQ 把逐层量化写成带二阶信息的重建问题，用近似 Hessian 把已量化列的误差补偿到尚未量化的列；原论文报告在单张 A100 80GB 上约 4 GPU 小时完成 175B 模型的 3–4 bit 量化（[Frantar et al., 2022](source:gptq)，同行评议，ICLR 2023）。

学完本单元，你应能：① 写出均匀仿射量化与反量化映射、scale 与 zero-point，区分对称/非对称与 per-tensor/per-channel/per-group，计算有效位宽与压缩率；② 写出逐层输出误差目标，把 $\lVert WX-\hat W X\rVert_F^2$ 化为 $\operatorname{tr}((W-\hat W)H(W-\hat W)^\top)$，说明 $H=2XX^\top$ 与阻尼作用；③ 推导单坐标补偿公式，解释列分块、惰性批更新与 Cholesky；④ 手算 $2\times2$ 补偿与 7B 显存压缩；⑤ 说明显存压缩与端到端加速的区别、校准集与长上下文评估的必要性，并识别至少五类误区。

## 先修与直觉

默认你已了解 [神经网络与反向传播](topic:fnd.dl.neural) 的线性层与最小二乘、[KV Cache 与自回归解码](topic:sys.inf.kv) 中 decode 的访存特征（可先看 [Prefill、Decode 与 KV cache 生成](unit:sys.inf.kv.decode)），以及 [Roofline 与算术强度](unit:sys.hw.gpu.roofline)。数值格式与舍入属于 [低精度数值格式与训练数值](topic:sys.hw.precision)。

量化是把连续实数舍入到有限刻度的尺子上：起点是 zero-point，刻度间隔是 scale。per-tensor 用一把尺子量整个张量，元数据最少，但一个离群值会迫使所有数用粗刻度；per-channel 给每个输出行一把尺子；per-group 把一行再切段，每段一把尺子，精度更高但元数据更多。校准集决定尺子怎么放。

GPTQ 的直觉像“预算补偿”：把第一个权重从 1.0 舍入到 0.5 产生 0.5 误差；若后续权重仍有调整空间，就按输入协方差 $H$ 的方向把剩余权重略微挪动，使整体输出误差最小。这里的 Hessian 不是损失对权重的二阶导，而是输入特征的二阶统计 $H=2XX^\top$。边界是：它假设层输出误差为二次型、逐层独立，训练后激活会偏移、层间误差会累积，且本单元的激活仍保持 FP16；GPTQ 的“最优”是校准分布上的局部二次近似。

## 定义、符号与假设

设某线性层权重 $W\in\mathbb{R}^{d_{\text{out}}\times d_{\text{in}}}$，校准输入 $X\in\mathbb{R}^{d_{\text{in}}\times n}$（$n$ 为校准 token 数），输出 $Y=W X$；每个输出行 $w\in\mathbb{R}^{d_{\text{in}}}$ 独立量化。

**定义（均匀仿射量化）**：给定位宽 $b$ 与组范围 $[x_{\min},x_{\max}]$，

$$
s=\frac{x_{\max}-x_{\min}}{2^{b}-1},\qquad
z=\operatorname{round}\!\left(-\frac{x_{\min}}{s}\right),\qquad
q=\operatorname{clip}\!\left(\operatorname{round}\!\left(\frac{x}{s}\right)+z,\ 0,\ 2^{b}-1\right),
$$

反量化为 $\hat x=s(q-z)$。$s$ 是刻度间隔，$z$ 是 zero-point 的整数编码。工程上也用**对称量化**（$q\in[-(2^{b-1}-1),2^{b-1}-1]$、$z=0$、$s=\max\lvert x\rvert/(2^{b-1}-1)$），只存 scale，代价是不对称分布利用率略低。

**逐层重建目标与 Hessian**：整行量化误差用层输出误差衡量：

$$
\mathcal{L}(\hat W)=\lVert WX-\hat W X\rVert_F^2
=\sum_{i=1}^{d_{\text{out}}}\lVert (w_i-\hat w_i)X\rVert_2^2
=\operatorname{tr}\!\left((W-\hat W)\,H\,(W-\hat W)^\top\right),
$$

其中 $H=2XX^\top\in\mathbb{R}^{d_{\text{in}}\times d_{\text{in}}}$（因子 2 与 GPTQ 原文一致，不影响补偿比值）。$H$ 对称半正定；当 $n<d_{\text{in}}$ 或特征高度相关时可能奇异，GPTQ 在对角线加阻尼 $H\leftarrow H+\lambda I$，$\lambda=0.01\times\operatorname{mean}(\operatorname{diag}(H))$，以稳定求逆。

**粒度与元数据**：per-tensor 整层共享 $(s,z)$；per-channel 每个输出行共享；per-group 在每个输出行内按连续输入通道切成大小 $g$ 的组。若 scale 与 zero-point 各用 $b_s,b_z$ bit，则

$$
b_{\text{eff}}=b+\frac{b_s+b_z}{g}.
$$

例如 $b=4,g=128$、$s,z$ 各 FP16 时 $b_{\text{eff}}=4.25$ bit；$b=3$ 为 3.25 bit；$b=2$ 为 2.25 bit（若 zero-point 用 2-bit，约 2.14 bit，对应 GPTQ 原文表 7 的约 2.2 bit）。

本单元假设只量化权重、激活保持 FP16/BF16（W4A16/W3A16），层内误差用二次型近似，校准输入与部署分布相近；激活量化见 [SmoothQuant 与 W8A8](unit:sys.inf.quant.smooth) 与 [FP8、KV Cache 量化与混合精度](unit:sys.inf.quant.fp8kv)。

## 推导与机制：逐层误差、Hessian 补偿与列分块

### 逐层目标为什么是二次型

对单行 $w$，令 $\Delta=w-\hat w$，则

$$
\lVert \Delta X\rVert_2^2
=\Delta X X^\top \Delta^\top
=\frac{1}{2}\Delta (2XX^\top)\Delta^\top
=\frac{1}{2}\Delta H\Delta^\top.
$$

逐行最小化输出误差等价于最小化二次型 $\frac12\Delta H\Delta^\top$。同层所有行共享 $H$，只需估计一次并求一次逆/分解，这是 GPTQ 能批处理 $d_{\text{out}}$ 行的关键。

### 单坐标量化与最优补偿

假设一些列已量化，未量化列可自由调整；现在第 $i$ 列被量化为 $\hat w_i$，记误差 $e_i=w_i-\hat w_i$。固定第 $i$ 列，选择剩余列 $R$ 的误差 $e_R$，最小化

$$
E(e)=\frac{1}{2}\begin{pmatrix}e_i & e_R\end{pmatrix}
\begin{pmatrix}H_{ii} & H_{iR}\\ H_{Ri} & H_{RR}\end{pmatrix}
\begin{pmatrix}e_i\\ e_R\end{pmatrix}.
$$

对 $e_R$ 求一阶条件得 $H_{Ri}e_i+H_{RR}e_R=0$，即 $e_R=-e_iH_{RR}^{-1}H_{Ri}$。利用分块求逆恒等式 $[H^{-1}]_{R,i}=-[H^{-1}]_{i,i}\,H_{RR}^{-1}H_{Ri}$，得 $e_R=e_i[H^{-1}]_{R,i}/[H^{-1}]_{i,i}$。由 $e_R=w_R-\hat w_R$，得到 GPTQ 的单坐标更新：

$$
\boxed{\;w_j\leftarrow w_j-e_i\,\frac{[H^{-1}]_{j,i}}{[H^{-1}]_{i,i}},
\qquad j\in R\;}
$$

**第 $i$ 列的误差按 $H^{-1}$ 的列按比例分摊到后续未量化列**；更新后剩余自由列仍满足一阶最优条件，可逐列归纳递推。几何上，固定 $e_i$ 并消去 $e_R$ 等价于对 $H$ 做 Schur 补

$$
H^{\text{new}}_{RR}=H_{RR}-H_{Ri}H_{ii}^{-1}H_{iR},
$$

这正是 OBQ（Optimal Brain Quantization）的逐列做法。OBQ 每步动态选“量化误差最小”的列并更新大矩阵的逆，难以高效利用 GPU；GPTQ 固定列顺序（从左到右，或按 Hessian 对角重排的 act-order），把问题变成可按列块批处理的算法。

### 列分块、惰性批更新与 Cholesky

若逐列更新剩余所有列，每量化一个权重只做很少 FLOPs，却要读写整块矩阵，GPU 会被访存拖住。GPTQ 的处理是：每次处理 $B=128$ 列的一个块，块内量化与补偿只需该块对应的 $B\times B$ 子矩阵 $[H^{-1}]$；块内按列顺序量化并累积误差，整块结束后用一次批量矩阵乘（GEMM）把累积误差更新到块后所有列；用 Cholesky 分解重构 $H^{-1}$ 与行消除，减少显式求逆并提高数值稳定性。

原论文报告 175B 在单张 A100 80GB 上约 4 GPU 小时完成 3–4 bit 量化；7B–13B 通常为分钟到数十分钟，取决于实现与 GPU。分组量化在 GPTQ 论文中已有实验：OPT-175B 的 WikiText2 困惑度在 3-bit 时 FP16 为 8.34、g128 为 9.58、g32 为 8.68；2-bit、g128（FP16 scale + 2-bit zero-point，约 2.2 bit）困惑度升幅 <1.5 点，g32（约 2.6 bit）升幅约 0.6–0.7 点。GPTQ 的产物是“量化权重 + 每组 scale/zero（+ 可选列顺序）”；vLLM 等引擎文档（[vLLM documentation](source:vllm-docs)，官方文档，2025）列出了 GPTQ/AWQ 等格式与内核支持，具体范围依赖版本与 GPU。

## 算法流程、复杂度与伪代码

```text
输入: 权重 W[d_out × d_in], 校准输入 X[d_in × n],
      位宽 b, 组大小 g, 块大小 B=128
输出: 量化权重 q, 每组 scale s 与 zero z
1  H ← 2 X X^T
2  λ ← 0.01 × mean(diag(H)); H ← H + λ I
3  H_inv ← inv(H) 或对 H 做 Cholesky 分解
4  for 每个输出行 w in W (批量并行):
5      for block in 0..d_in step B:
6          对 block 内每一列 i:
7              q_i ← round_clip(w_i / s_group) + z_group
8              e_i ← w_i - dequant(q_i)
9              对 block 内 j > i:
10                 w_j ← w_j - e_i × H_inv[j,i] / H_inv[i,i]
11         用块内累积更新量, 对 block 之后所有列做一次 GEMM 批量更新
12 返回 q, s, z (以及可选的反量化排列)
```

| 阶段 | 时间复杂度（单层） | 空间复杂度 | 说明 |
| --- | ---: | ---: | --- |
| 校准输入与 $H=2XX^\top$ | $O(n d_{\text{in}}^2)$ | $O(d_{\text{in}}^2)$ | 一次前向收集激活；$n$ 为校准 token 数 |
| 阻尼与 Cholesky/求逆 | $O(d_{\text{in}}^3)$ | $O(d_{\text{in}}^2)$ | 数值稳定关键；大 $d_{\text{in}}$ 占比较高 |
| 逐列量化与块内补偿 | $O(d_{\text{out}} d_{\text{in}} B)$ | $O(d_{\text{out}} B)$ | 块内 $B\times B$ 子矩阵操作 |
| 块间批量更新 | $O(d_{\text{out}} d_{\text{in}}^2)$ | $O(d_{\text{out}} d_{\text{in}})$ | 以 GEMM 映射到 GPU，常是主要时间 |

## 手算示例：Hessian 补偿与显存压缩

### 示例 A：2×2 行向量的误差补偿

取 $d_{\text{in}}=2,n=2$，校准输入（特征为行、token 为列）为

$$
X=\begin{pmatrix}1 & 1\\ 1 & 0\end{pmatrix},
\qquad
H=2XX^\top
=\begin{pmatrix}4 & 2\\ 2 & 2\end{pmatrix},
\qquad
H^{-1}=\begin{pmatrix}0.5 & -0.5\\ -0.5 & 1.0\end{pmatrix}.
$$

核对：$XX^\top=\begin{pmatrix}2&1\\1&1\end{pmatrix}$，行列式 $4\times2-2\times2=4$，逆为 $\frac14\begin{pmatrix}2&-2\\-2&4\end{pmatrix}$。设权重行 $w=(1.0,1.0)$，输出 $y=wX=(2,1)$。把第一个权重从 1.0 量化到 0.5，误差 $e_1=1.0-0.5=0.5$。

**不补偿：** $\hat w=(0.5,1.0)$，$\hat y=(1.5,0.5)$，误差 $(-0.5,-0.5)$，平方误差 $0.25+0.25=0.5$。二次型核对：$\Delta=(0.5,0)$，$\frac12\Delta H\Delta^\top=\frac12\times4\times0.25=0.5$。

**GPTQ 补偿：** 由公式

$$
w_2\leftarrow 1.0-0.5\times\frac{-0.5}{0.5}=1.0+0.5=1.5.
$$

把第二列量化到 1.5（假设该网格点可用），$\hat w=(0.5,1.5)$，$\hat y=(2.0,0.5)$，误差 $(0,-0.5)$，平方误差 $0.25$，**降低 50%**。二次型核对：$\Delta=(0.5,-0.5)$，$\frac12(4\cdot0.25+2\cdot2\cdot0.5\cdot(-0.5)+2\cdot0.25)=\frac12(1-1+0.5)=0.25$。补偿把误差移到对输出影响更小的方向；若第二列也被量化到粗网格，仍需再舍入。

### 示例 B：7B 权重的 4/3/2-bit 显存账

以 $7\times10^9$ 权重、FP16 存储为例：$7\times10^9\times2=14.0$ GB。下表假设每组 FP16 scale 与 FP16 zero-point：

| 表示 | 有效位宽（bit/权重） | 7B 权重体积 | 相对 FP16 压缩 |
| --- | ---: | ---: | ---: |
| FP16 基线 | 16 | 14.00 GB | 1.00× |
| 4-bit，裸位宽 | 4 | 3.50 GB | 4.00× |
| 4-bit，$g=128$ | 4.25 | 3.72 GB | 3.76× |
| 3-bit，裸位宽 | 3 | 2.63 GB | 5.33× |
| 3-bit，$g=128$ | 3.25 | 2.84 GB | 4.92× |
| 2-bit，裸位宽 | 2 | 1.75 GB | 8.00× |
| 2-bit，$g=128$ | 2.25 | 1.97 GB | 7.11× |

核对：$b_{\text{eff}}=4+32/128=4.25$，体积 $7\times10^9\times4.25/8=3.71875$ GB，$14/3.72=3.76$；3-bit 裸位宽压缩 $16/3=5.33$；2-bit 裸位宽 $16/2=8.00$。这是**只算主干权重**的理想值：嵌入层、LM head、LayerNorm 若保持 FP16，整模型体积会略高；KV 与激活不在其中。若假定有效 HBM 带宽 2.0 TB/s，FP16 每 token 读权重下界 $14.0/2.0=7.0$ ms，W4 为 $3.72/2.0=1.86$ ms；实际还要加 KV 读取、反量化与内核启动，长上下文与 prefill 会稀释收益。

## 变体、比较与权衡

| 方法 | 校准/二阶信息 | 计算成本 | 典型精度与适用 | 主要局限 |
| --- | --- | --- | --- | --- |
| RTN（就近舍入） | 只需范围 | 极低，$O(N)$ | 4-bit 尚可，3-bit 以下退化快 | 无误差补偿，对离群通道敏感 |
| OBQ | 每层 Hessian 逆，动态选列 | 高 | 小模型精度好 | GPU 利用率低、扩展性差 |
| GPTQ | 每层一次 Hessian，固定列序 + 块更新 | 中高，GEMM/Cholesky | 4-bit 接近 FP16；175B 约 4 GPU 小时（A100 80GB） | 校准分布依赖、局部二次近似、2-bit 仍退化 |
| GPTQ + act-order | 按 Hessian 对角重排列 | 校准略增；推理需列重排 | 小模型/3-bit 更好 | 内核布局复杂，运行时可能变慢 |
| GPTQ + 分组 | 每组独立 scale/zero | 元数据增加 | 4-bit g128 常用；3-bit 需更小 g | 有效位宽高于名义值，反量化开销增 |

工业界常用“GPTQ + 分组 + W4A16”而非直接追 2-bit：4-bit 的误差通常可由分组与校准压到可接受范围，而 2-bit 即使 group size 32 也只在超大模型上显示可用迹象（OPT-175B 2-bit 困惑度仍比 FP16 高约 0.6–1.5 点，小模型更差）。W4A16 适合权重带宽受限的 decode；W8A8/FP8 还能利用 INT8/FP8 Tensor Core 加速计算受限的 prefill，见 [SmoothQuant 与 W8A8](unit:sys.inf.quant.smooth) 与 [FP8、KV Cache 量化与混合精度](unit:sys.inf.quant.fp8kv)；云服务大 batch 需 W4A8KV4 协同，见 [FP4、NVFP4 与 W4A8 系统协同](unit:sys.inf.quant.lowbit)。

## 常见误区、反例与失效条件

1. **误区：4-bit 一定带来 4 倍显存节省。** 上表显示 g128 时压缩仅 3.76×；3-bit g128 为 4.92×，2-bit 裸位宽才是 8×。加上嵌入层、LM head、LayerNorm、未量化 KV 与激活，整模型下降更低；g32 的 4-bit 仅 3.2×。
2. **误区：GPTQ 是精确二阶最优，与校准集无关。** GPTQ 最小化校准输入上的逐层平方误差，$H=2XX^\top$ 只是该分布的协方差；它假设二次型、忽略量化后激活偏移，并用阻尼与逐列贪心近似。原论文校准集是 C4 的 128 条 2048-token 随机片段；换到代码、数学、多语言或长上下文，3-bit/2-bit 可能退化。校准既非越少越好，也非越多越好，应覆盖部署分布。
3. **误区：PPL 变化小就等于所有能力保留。** 困惑度对少量长尾事实、推理链、格式约束、长上下文检索不敏感。4-bit 175B 的 WikiText2 困惑度只升 0.03，但 3-bit、小模型或领域偏移下部分任务退化更大；要在目标任务、少样本、长上下文与生成质量上评测。
4. **误区：GPTQ 量化后所有推理都会更快。** W4A16 推理时仍要把权重反量化成 FP16 再送入 Tensor Core：decode 瓶颈是读权重，能省带宽；prefill 计算受限，反量化增加指令与临时访存，吞吐可能不升反降。原论文的端到端加速（如 A100 约 3.25×、A6000 约 4.5×）是特定基线与内核下的数字。
5. **误区：逐层独立量化，层间误差不会累积。** 校准后续层时默认前面层输出仍是 FP16 激活，实际推理时前层已引入误差，后续输入分布会偏移；深层或低比特会放大。可用顺序校准、保留敏感层高精度或缩小分组缓解。
## 2024 年后的前沿与开放问题

后续沿三条线推进。第一是**更低比特与离群值**：分组、act-order、2-bit/三值量化，以及与稀疏离群值存储结合（如 SqueezeLLM 的稠密-稀疏分解，[SqueezeLLM](source:squeezellm-2023)，同行评议，ICML 2024）。第二是**从权重-only 走向系统协同**：QServe（[QServe](source:qserve-2024)，预印本，arXiv:2405.04532，2024）指出既有 INT4 方案在权重/部分和反量化上有 20–90% 运行时开销，且主要加速低 batch 端侧，提出 W4A8KV4 与融合内核。第三是**低比特 KV 与格式演进**：KVQuant（[KVQuant](source:kvquant-2024)，同行评议，NeurIPS 2024）用 per-channel key、pre-RoPE 量化、非均匀格式与稠密-稀疏离群值处理，报告 3-bit KV 在 WikiText-2/C4 上困惑度退化 <0.1，并可在单张 A100-80GB 上支持 1M 上下文；2025–2026 年 Blackwell 原生 FP4/NVFP4 与微缩放（[Blackwell 架构页](source:blackwell-blog)，官方架构页，2026）开始改变权重打包与反量化方式。

开放问题：给定比特预算，如何自动分配权重/激活/KV 的 bit 与分组？校准分布偏移、长上下文、推理模型/Agent 场景下，逐层 Hessian 近似是否仍成立？GPTQ 类方法与 FP8/FP4 微缩放、KV 量化、投机解码和 MoE 结合时，误差与吞吐如何相互影响？如何建立既敏感又有统计功效的评估协议，避免“PPL 正常但特定能力退化”？这些结论依赖具体模型与 GPU，2025–2026 年的新格式与系统论文应视为条件化证据。

## 自测与面试追问

以下 3 题按概念、推导、计算递进，用于自测。

**1. 概念：写出非对称均匀量化公式，说明 per-group 为什么降低误差。** $s=(x_{\max}-x_{\min})/(2^b-1)$，$z=\operatorname{round}(-x_{\min}/s)$，$q=\operatorname{clip}(\operatorname{round}(x/s)+z,0,2^b-1)$，$\hat x=s(q-z)$。整行共享时离群值增大 $s$，小值被粗网格舍入；per-group 把行切段，离群值只影响所在组，代价是每组多存 scale/zero，$b_{\text{eff}}=b+(b_s+b_z)/g$。

**2. 推导：从 $\lVert WX-\hat W X\rVert_F^2$ 导出单坐标补偿。** 按行分解并令 $H=2XX^\top$，误差为 $\frac12\operatorname{tr}((W-\hat W)H(W-\hat W)^\top)$。固定 $e_i=w_i-\hat w_i$，对 $e_R$ 求一阶条件得 $e_R=e_i[H^{-1}]_{R,i}/[H^{-1}]_{ii}$，故 $w_R\leftarrow w_R-e_i[H^{-1}]_{R,i}/[H^{-1}]_{ii}$；$[H^{-1}]_{ii}$ 接近 0 时需阻尼。

**3. 计算：7B 模型 4-bit、g128、scale/zero 各 FP16 的权重体积与压缩比？改用 3-bit、g128 呢？** 4-bit：$b_{\text{eff}}=4.25$，体积 3.72 GB，压缩 $14/3.72\approx3.76\times$；3-bit：$b_{\text{eff}}=3.25$，体积 2.84 GB，压缩 4.92×。两者都低于名义 4×/5.33×，因每组 32 bit 元数据；整模型还需计入未量化层与 KV。

## 参考资料

- [GPTQ: Accurate Post-Training Quantization for Generative Pre-trained Transformers](source:gptq)：同行评议（ICLR 2023；arXiv:2210.17323）；逐层二阶近似、列分块与惰性批更新、175B 约 4 GPU 小时、C4 128×2048 校准、2/3/4-bit 与分组实验。
- [QServe: W4A8KV4 Quantization and System Co-design for Efficient LLM Serving](source:qserve-2024)：预印本（arXiv:2405.04532，2024）；反量化开销、W4A8KV4、融合内核与系统协同。
- [LLM.int8(): 8-bit Matrix Multiplication for Transformers at Scale](source:llm-int8)：同行评议（NeurIPS 2022）；系统性离群特征与 8-bit 混合精度分解。
- [vLLM documentation](source:vllm-docs)：官方文档（2025）；量化格式与推理部署的一手说明（支持范围随版本与 GPU 变化）。

## 覆盖检查与边界

本单元覆盖简报四个要点：① 逐层最小化输出误差、用近似 Hessian 逆更新未量化权重；② 按列分块量化并以惰性批更新降低大模型 PTQ 的计算与显存开销；③ 权重量化相对 FP16 的显存压缩，明确 4-bit 约 4×（含元数据约 3.76×）、3-bit 约 5.3×、2-bit 约 8×，并说明分组/元数据；④ 校准集分布影响泛化，需评估特定任务与长上下文。

边界：数值格式位分配、偏置、舍入、E4M3/E5M2/E2M1 与 MX/NVFP4 块缩放属于 [低精度数值格式与训练数值](topic:sys.hw.precision)，本单元不重复推导；KV cache 的驱逐、稀疏、分层与生命周期属于 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)，KV 量化见 [FP8、KV Cache 量化与混合精度](unit:sys.inf.quant.fp8kv)；推理引擎集成、调度量化内核与图捕获属于 [推理引擎架构](topic:sys.inf.engine) 与 [GPU 编程与算子](topic:sys.hw.kernels)；AWQ、SmoothQuant 与 FP4/W4A8 在后续单元展开。

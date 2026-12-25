---
uid: sys.inf.quant.smooth
kind: unit
title: SmoothQuant 与 W8A8
description: 从激活离群值与权重可量化性出发，推导 SmoothQuant 的等价通道平滑变换、W8A8 校准与 INT8 计算路径，手算离群通道误差、显存与 prefill 加速收益，并说明硬件代际与层敏感度边界。
order: 3
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

W4A16 只压缩权重，激活仍是 FP16。它在 decode 阶段省权重带宽，但 prefill 是计算受限：权重反量化回 FP16 后仍用 FP16 Tensor Core，计算吞吐不变；而且激活本身的内存与带宽没有减少。若把权重和激活都量化为 8-bit（**W8A8**），可以用 INT8 Tensor Core 把 GEMM 的计算吞吐提高到 FP16 的约两倍，并把权重与激活的字节减半；SmoothQuant 原论文报告在 FasterTransformer 上最高 1.56× 加速、约 2× 显存节省，并能在单个 8-GPU 节点上服务 530B 模型（[Xiao et al., 2022](source:smoothquant)，同行评议，ICML 2023）。

难点在激活：LLM 激活存在**通道级离群值**，少数通道幅度可达其他通道的 10–100 倍；per-tensor INT8 缩放会被一个离群通道撑大，其他通道被粗网格舍入。LLM.int8() 把离群特征维度单独用 16-bit、其余 99.9% 以上值用 8-bit（[Dettmers et al., 2022](source:llm-int8)，同行评议，NeurIPS 2022），但混合精度分支增加内核复杂度与运行开销。

SmoothQuant 的问题是：**能否不训练、只用数学等价的通道缩放，把激活侧量化难度迁移一部分给权重，使权重和激活都容易量化到 INT8？** 答案是引入 per-channel 平滑因子 $s_j$：输入激活通道除以 $s_j$、对应权重列乘以 $s_j$，输出严格不变；离群激活被压小，权重列被放大但每输出通道的 scale 能吸收差异，再配合 W8A8 校准与 INT8 Tensor Core 获得收益。

学完本单元，你应能：① 写出按通道的等价变换 $y=(x/s)(sW)$ 并推导输出不变性与 $\alpha=0.5$ 的均衡条件；② 手算离群通道平滑前后的动态范围、步长与误差下降；③ 说明 W8A8 的粒度、校准、INT8 GEMM（INT32 累加与 epilogue）及硬件代际差异；④ 处理层间精度敏感度与部分层高精度，区分 SmoothQuant 与 GPTQ/AWQ/KV 量化并识别常见误区。

## 先修与直觉

需要先读 [后训练量化与 GPTQ](unit:sys.inf.quant.ptq) 的量化映射与粒度、[激活感知权重量化（AWQ）](unit:sys.inf.quant.awq) 的缩放直觉，以及 [Prefill、Decode 与 KV cache 生成](unit:sys.inf.kv.decode) 中 prefill 计算受限、decode 访存受限的区别。数值格式属于 [低精度数值格式与训练数值](topic:sys.hw.precision)，FP8 与 KV 量化属于 [FP8、KV Cache 量化与混合精度](unit:sys.inf.quant.fp8kv)。

直觉上，权重同一输出通道分布较平滑，per-channel scale 足以应对；激活每层共享一把尺子（per-tensor），一个通道常出现 100 就会把尺子量程撑到 100，其他通道的 0.5 只能用粗格子。解决思路是给激活更细粒度缩放，或**把离群值搬到权重侧**——权重本来按通道存 scale，放大某些列不会让所有列共用粗尺子。SmoothQuant 选第二条，并用超参数控制搬多少。

边界：激活离群随输入变化，静态校准只覆盖校准分布；$\alpha$ 太大把过多范围压给权重，太小则激活仍难量化，实际需校准与逐层敏感度分析。

## 定义、符号与假设

设线性层输入 $X\in\mathbb{R}^{T\times C_{\text{in}}}$（$T$ 为 token 数），权重 $W\in\mathbb{R}^{C_{\text{out}}\times C_{\text{in}}}$，输出

$$
Y=XW^\top\in\mathbb{R}^{T\times C_{\text{out}}}.
$$

输入通道 $j$ 对应 $X$ 的第 $j$ 列、$W$ 的第 $j$ 列。记第 $j$ 输入通道的激活最大幅度 $A_j=\max_t\lvert X_{t,j}\rvert$，权重列最大幅度 $B_j=\max_i\lvert W_{i,j}\rvert$。

**定义（SmoothQuant 等价变换）**：取 per-channel 平滑因子 $s_j>0$，定义

$$
\tilde X = X\operatorname{diag}(s)^{-1},\qquad
\tilde W = \operatorname{diag}(s)W,\qquad
\tilde Y=\tilde X\tilde W^\top=XW^\top=Y.
$$

也就是说，每个输入通道的激活乘以 $1/s_j$，对应权重列乘以 $s_j$，在浮点下输出严格不变。量化时先对 $\tilde W$ 量化（通常 per-channel），再对 $\tilde X$ 量化（per-tensor 或 per-token）；推理时直接用缩放后的权重与激活计算，不需还原。

**定义（平滑因子与迁移强度）**：SmoothQuant 取

$$
s_j=\frac{\max\lvert X_j\rvert^{\alpha}}{\max\lvert W_j\rvert^{1-\alpha}}
=\frac{A_j^{\alpha}}{B_j^{1-\alpha}},\qquad \alpha\in[0,1].
$$

$\alpha$ 是迁移强度：$\alpha=0$ 时 $s_j=1/B_j$，权重列被归一化到最大 1，动态范围留在激活侧；$\alpha=1$ 时 $s_j=A_j$，激活归一化到最大 1，动态范围转移到权重侧。原论文对 OPT/BLOOM 等模型取 $\alpha=0.5$ 作为平衡点，对 LLaMA 等模型在 per-token 激活量化下可用 $\alpha=0.8$；$\alpha$ 通过在 Pile 验证集子集上小规模网格搜索选择，激活统计用 512 句随机样本校准。

**W8A8 量化映射与粒度**：对有符号 INT8，

$$
q=\operatorname{clip}\!\left(\operatorname{round}\!\left(\frac{x}{s_q}\right),-128,127\right),\qquad
\hat x=s_q\,q.
$$

权重常用 per-output-channel scale，激活常用 per-tensor 静态 scale 或 per-token 动态 scale（也可用非对称 zero-point）。静态量化用校准样本定 $s_q=\max\lvert X\rvert/127$；动态量化按当前 token 实时算 scale。

**假设与前提**：输入离群是通道级且可从校准集估计；权重 per-output-channel scale 能吸收 $B_j s_j$ 的放大；W8A8 使用 INT8 或 FP8 Tensor Core，accumulator 为 INT32/FP32；平滑与量化 scale 可离线融合进前一层或内核 epilogue；softmax、LayerNorm/RMSNorm 等非线性仍以 FP16/BF16 运行。

## 推导与机制：为什么平滑有效，W8A8 如何落地

### 1. 等价变换与动态范围均衡

由形状定义，

$$
\tilde X_{t,j}=\frac{X_{t,j}}{s_j},\qquad
\tilde W_{i,j}=W_{i,j}s_j,
\qquad
\sum_j \tilde X_{t,j}\tilde W_{i,j}
=\sum_j \frac{X_{t,j}}{s_j}W_{i,j}s_j
=\sum_j X_{t,j}W_{i,j}.
$$

输出不变。缩放后第 $j$ 通道的激活与权重最大幅度分别为

$$
\tilde A_j=\frac{A_j}{s_j}=A_j^{1-\alpha}B_j^{1-\alpha}=(A_jB_j)^{1-\alpha},\qquad
\tilde B_j=B_js_j=A_j^{\alpha}B_j^{\alpha}=(A_jB_j)^{\alpha}.
$$

$\alpha=0.5$ 时 $\tilde A_j=\tilde B_j=\sqrt{A_jB_j}$，每通道把激活与权重最大幅度均衡到几何平均。离群通道 $A_j$ 大、$B_j$ 小，$\tilde A_j$ 被显著压小；$\tilde B_j$ 变大，但权重 per-output-channel scale 能吸收。$\alpha$ 越大，$\tilde A_j$ 越小、$\tilde B_j$ 越大（当 $A_jB_j>1$），需在激活与权重量化误差间取平衡。

per-tensor 激活量化步长 $\Delta_x=\max_j\lvert X_{t,j}\rvert/127$；未平滑时 $A_1=100$ 使 $\Delta_x\approx0.787$，其他通道小值被粗舍入；平滑后全局最大降为 $\max_j\tilde A_j$，步长按比例缩小。误差一阶近似为

$$
\hat Y-Y \approx (\hat X-X)W^\top + \hat X(\hat W-W)^\top,
$$

平滑让激活误差项随步长下降；权重误差项虽因 $\tilde B_j$ 增大而变大，但权重分布更平滑、per-channel scale 更细。

### 2. W8A8 的计算路径与校准

典型 W8A8 线性层流程：① **离线校准**：统计每层 $A_j$，对候选 $\alpha$ 计算 $s_j$、量化 $\tilde W$ 并评估层输出误差，选最佳 α 与激活/权重 scale。② **融合变换**：把 $s_j$ 折叠进前一层，否则前向后做逐通道乘法。③ **INT8 GEMM**：INT8 输入 Tensor Core、INT32 累加，epilogue 乘回激活/权重 scale 与零点修正，输出 FP16/BF16；INT32 避免 8-bit 乘加溢出。④ **层敏感度**：逐层扫描输出误差/困惑度，对敏感层保留 FP16/BF16，形成 W8A8 + 少数高精度层。

### 3. 硬件代际与分支

W8A8 的收益取决于硬件是否有高效 INT8 Tensor Core 与内核支持。较早的数据中心 GPU（Turing/Ampere 等）提供 INT8 矩阵指令，使 W8A8 能把 prefill/GEMM 的标称吞吐提高到 FP16 的约 2 倍；但不同 GPU 代际、SKU 与内核库的支持并不一致：部分低端/消费 SKU 对 INT8 的吞吐或指令支持弱于 FP16，部分内核库只对特定 shape/布局优化。Hopper 起原生支持 FP8（E4M3/E5M2），Blackwell 进一步支持 FP4/MXFP4（[Hopper 架构一文](source:hopper-blog)，工程博客，2022；[Blackwell 架构页](source:blackwell-blog)，官方架构页，2026；[FP8 Formats for Deep Learning](source:fp8-formats)，技术报告/预印本，2022）。FP8 的动态范围更接近浮点、缩放更容易处理离群值，因此在 Hopper/Blackwell 时代，新部署更常选择 FP8 W8A8（或 FP8 权重+激活）作为低精度计算路径；INT8 仍在许多 GPU 与端侧/边缘场景中可用。部署前需确认 GPU 型号、CUDA/内核版本与引擎支持。

## 算法流程、复杂度与伪代码

```text
输入: 权重 W[C_out × C_in], 校准激活 X[C_in × n], α 网格
输出: 平滑因子 s[C_in], 量化权重 q_w + scale_w,
      激活量化策略 (静态 scale 或 per-token 动态), 折叠后的前一层的缩放
1 for 每层:
2     统计 A_j ← max|X_j|, B_j ← max|W_j| (校准集)
3     for α in 网格 (如 0, 0.05, ..., 1):
4         s_j ← A_j^α / B_j^(1-α)
5         W' ← diag(s) W; X' ← X diag(s)^-1
6         量化 W' per-output-channel → q_w, scale_w
7         量化 X' (per-tensor 静态 或 per-token 动态) → q_x, scale_x
8         估计输出误差 || q_dequant(X') q_dequant(W') - X W^T ||_F^2
9     选最佳 α 与 scale; 对敏感层可选择保留 FP16
10 折叠 diag(s)^-1 到前一层权重/归一化; 导出 q_w, scale_w, 激活策略
```

复杂度：校准一次前向 $O(T C_{\text{in}} C_{\text{out}})$ 与若干 α 的逐层量化/误差评估（每个 α 主要是 $O(C_{\text{in}}C_{\text{out}})$ 与一次层输出计算）；原论文用 512 句校准与少量 α 网格，成本远小于 GPTQ 的 Hessian 求逆。推理时 W8A8 GEMM 的字节与算子由内核决定：权重与激活各 1 Byte/元素，相比 FP16 读取字节减半；INT8 乘法与 INT32 累加在 Tensor Core 上完成；若用 FP8，则字节同为 1 Byte，但指令、缩放与累加路径不同（见下一单元）。

## 手算示例：离群通道平滑与 W8A8 收益

### 示例 A：两通道激活离群值的平滑

设某层有两个输入通道，校准统计为：

| 通道 $j$ | 激活最大 $A_j$ | 权重列最大 $B_j$ | 未平滑 $A_jB_j$ |
| --- | ---: | ---: | ---: |
| 1（离群） | 100 | 0.08 | 8.0 |
| 2（普通） | 1.0 | 0.12 | 0.12 |

取 $\alpha=0.5$：$s_1=\sqrt{100/0.08}=\sqrt{1250}\approx35.36$，$s_2=\sqrt{1.0/0.12}=\sqrt{8.333}\approx2.887$。平滑后

$$
\tilde A_1=100/35.36\approx2.828,\quad \tilde A_2=1.0/2.887\approx0.346,\quad
\tilde B_1=0.08\times35.36\approx2.828,\quad \tilde B_2=0.12\times2.887\approx0.346.
$$

**未平滑：** 全局最大 100，步长 $\Delta_x=100/127\approx0.7874$；通道 2 的 0.5 舍入到 $q=1$，反量化 0.7874，误差 0.2874，乘权重 0.12 后输出误差约 0.0345。**平滑后：** 全局最大 2.828，步长 $\Delta_x'=2.828/127\approx0.02227$；通道 2 的 0.5 除以 2.887 得 0.1732，$0.1732/0.02227\approx7.78$ 舍入到 $q=8$，反量化 0.1782，缩放空间误差 0.0050，乘平滑权重 0.346 后输出误差约 0.0017，约为未平滑的 $1/20$。通道 1 的激活从 100 变为 2.828，权重从 0.08 放大到 2.828，但 per-channel 权重 scale 单独处理，不会伤害通道 2；逐通道乘积 $\tilde A_1\tilde B_1=8.0=A_1B_1$、$\tilde A_2\tilde B_2=0.12=A_2B_2$ 保持一致。平滑不是让离群值消失，而是把一个通道撑大全局步长的问题拆成 per-channel 权重 scale 与更小的激活步长。

### 示例 B：W8A8 的显存与 prefill 计算账

以 $7\times10^9$ 权重、FP16 基线 14.0 GB 为例：INT8 权重约 7.0 GB（per-channel scale 可忽略），相对 FP16 约 2× 显存节省；激活在 prefill 时以 1 Byte 保存/读取，相比 FP16 的 2 Byte 减半。2048 token、batch=1 的 prefill 矩阵乘 FLOPs 约为

$$
2\times7\times10^9\times2048\approx2.87\times10^{13}\ \text{FLOP}=28.7\ \text{TFLOP}.
$$

假设某 GPU 的 FP16 稠密吞吐 312 TFLOPS、INT8 624 TOPS（仅作算术示例）：纯 GEMM 理想时间 FP16 约 $28.7/312\approx92$ ms，INT8 约 46 ms，约 2×。实际端到端低于 2×：softmax、LayerNorm、残差、量化 epilogue 与内存访问占时间；原论文报告最高 1.56× 加速与约 2× 显存节省。KV cache 仍是 FP16，长上下文与高并发下 KV/注意力占比上升，W8A8 收益被稀释。

## 变体、比较与权衡

| 方案 | 权重精度 | 激活精度 | 计算路径 | 主要收益 | 主要代价/边界 |
| --- | --- | --- | --- | --- | --- |
| W4A16（GPTQ/AWQ） | 4-bit | FP16 | FP16 Tensor Core（先反量化） | decode 权重带宽 | prefill 计算不加速；激活/KV 未压缩 |
| LLM.int8() | INT8（离群通道 FP16） | INT8（离群通道 FP16） | 向量级 INT8 + FP16 分解 | 8-bit 内存减半 | 混合精度分解与内核开销；需处理离群维度 |
| SmoothQuant W8A8 | INT8 | INT8 | INT8 Tensor Core，INT32 累加 | prefill 计算、激活/权重字节 | 离群/校准依赖；INT8 硬件与内核支持不一 |
| FP8 W8A8 | FP8 E4M3 | FP8 E4M3 | FP8 Tensor Core | Hopper/Blackwell 原生，动态范围较好 | 格式范围/缩放与内核支持；见单元 4 |
| W8A8 + 少数层高精度 | INT8/FP16 混合 | INT8/FP16 | INT8 GEMM + FP16 层 | 精度敏感层可控 | 配置复杂，层敏感度需校准 |

W8A8 权重字节是 FP16 的一半（比 4-bit 多一倍），能用 INT8/FP8 Tensor Core，适合 prefill 或大 batch 计算受限；低 batch decode 时 W4A16 字节更少，应按负载选择。与 LLM.int8() 比，SmoothQuant 用离线缩放避免混合精度分解，所有 GEMM 都是纯 INT8/FP8；代价是缩放改变数值分布。与 FP8 比，INT8 是定点均匀网格、能用较早的 INT8 Tensor Core；FP8 有浮点指数，离群值处理更自然，Hopper/Blackwell 新内核多优先支持 FP8。

## 常见误区、反例与失效条件

1. **误区：W8A8 一定比 W4A16 快。** W8A8 的权重字节是 4-bit 的两倍；在低 batch decode、权重带宽受限时，W4A16 的字节更少，可能更快。W8A8 的优势在激活也参与大 GEMM、计算受限的 prefill/大 batch，并且需要高效 INT8/FP8 内核；两者应按负载测量。
2. **误区：激活离群值可以靠 per-tensor 缩放解决。** 一个通道的 100 会把整张量步长撑到 0.787，其他通道的 0.5 只剩 1 个量化级；per-token 缩放能缓解 token 内的通道差异，但若某个 token 的离群通道仍占主导，仍需通道平滑或更细粒度。SmoothQuant 的 per-channel 缩放正是把通道间差异迁移到权重。
3. **误区：SmoothQuant 改变了模型或需要重新训练。** 变换 $X\operatorname{diag}(s)^{-1}$、$\operatorname{diag}(s)W$ 在浮点下严格等价，不训练、不改模型；但量化后的输出与 FP16 不同，α 与校准影响精度。它是“训练-free”而非“无损”。
4. **误区：W8A8 在所有 GPU 上都用 INT8 Tensor Core，且吞吐都是 FP16 的 2 倍。** 支持与吞吐随 GPU 代际、SKU、内核库和 shape 变化；部分设备 INT8 吞吐弱，部分新设备优先 FP8。Hopper/Blackwell 上 FP8 逐渐成为更主流的低精度路径；部署前要核对实际 GPU、CUDA/内核版本与引擎配置。
5. **误区：所有层都可以同样量化。** 不同层的离群严重度、误差敏感度与残差位置不同；保留少数敏感层 FP16/BF16、其余层 W8A8 通常更稳。校准集分布变化会改变 $A_j$ 与 α，长上下文/特定任务下应重估。
**失效条件**：离群通道随输入动态变化使静态 $s_j$ 失效；权重也高度离群；校准句太短或领域偏差大；层对权重误差极敏感；硬件不支持 INT8 或内核回退；缩放无法折叠；LayerNorm、softmax、残差相加等必须保留高精度。

## 2024 年后的前沿与开放问题

SmoothQuant 发表于 2022 年、载于 ICML 2023，彼时主力硬件是 INT8 Tensor Core；2023–2026 年的变化主要来自硬件格式与系统协同。Hopper 原生支持 FP8，Blackwell 增加 FP4/MXFP4/NVFP4 与微缩放（[Hopper 架构一文](source:hopper-blog)，工程博客，2022；[Blackwell 架构页](source:blackwell-blog)，官方架构页，2026；[FP8 Formats for Deep Learning](source:fp8-formats)，技术报告/预印本，2022），因此新部署更多讨论 FP8 W8A8、FP8 权重与激活以及 FP8 KV，而不是纯 INT8；但 SmoothQuant 的“把激活离群迁移到权重”思想仍被 FP8 缩放、block scaling 与后续方法借鉴。系统侧，QServe（[QServe](source:qserve-2024)，预印本，arXiv:2405.04532，2024）指出云服务大 batch 需要 W4A8KV4 与融合反量化，W8A8 只是路线之一；vLLM 等引擎在文档（[vLLM documentation](source:vllm-docs)，官方文档，2025）中同时支持多种 INT8/FP8 量化配置，具体取决于模型、GPU 与内核。

开放问题：在 FP8/FP4 动态范围更宽的格式下，SmoothQuant 式通道平滑是否仍然必要，或只需 per-tensor/per-block 缩放？如何自动选择 α、逐层精度与量化格式？静态校准如何适应长上下文、推理链与多轮 Agent 的激活漂移？W8A8 与 KV 量化、投机解码、MoE 的交互如何影响延迟与精度？INT8 与 FP8 在哪些 GPU/SKU 上更划算？这些都需要在目标硬件与模型上测量。

## 自测与面试追问

以下 3 题按概念、计算、硬件与设计递进，用于自测。

**1. 概念：写出 SmoothQuant 的变换与 $s_j$ 公式，说明 $\alpha=0.5$ 为什么使两侧最大幅度均衡。** 变换为 $\tilde X=X\operatorname{diag}(s)^{-1}$、$\tilde W=\operatorname{diag}(s)W$，输出不变；$s_j=A_j^\alpha/B_j^{1-\alpha}$。于是 $\tilde A_j=A_j/s_j=(A_jB_j)^{1-\alpha}$、$\tilde B_j=B_js_j=(A_jB_j)^\alpha$；α=0.5 时两者都等于 $\sqrt{A_jB_j}$，逐通道相等。α 越大，权重侧幅度越大、激活侧越小（当 $A_jB_j>1$），需在激活与权重量化误差间取舍。

**2. 计算：$A_1=100,B_1=0.08$，$A_2=1,B_2=0.12$，α=0.5，求 $s_1,s_2$、平滑后激活全局最大与 INT8 步长；未平滑时通道 2 的值 0.5 的量化误差？** $s_1=\sqrt{1250}\approx35.36$，$s_2=\sqrt{8.333}\approx2.887$；$\tilde A_1\approx2.828$，$\tilde A_2\approx0.346$，全局最大 2.828，步长 $0.02227$。未平滑全局最大 100，步长 $0.7874$，0.5 舍入到 1 级得 0.7874，误差 0.2874；平滑后 0.5/2.887=0.1732，量化到 8 级得 0.1782，缩放空间误差 0.0050，折回原始尺度约 0.0017，约降为 1/20。

**3. 硬件与设计：何时选 SmoothQuant W8A8，而不是 W4A16 或 FP8？** prefill 占比高、batch 大、GEMM 计算受限，且目标 GPU 有高效 INT8 Tensor Core 与成熟内核时，W8A8 同时降激活/权重字节并提计算吞吐；低 batch decode、权重带宽受限时 W4A16 的字节更少；Hopper/Blackwell 上引擎优先支持 FP8 时，FP8 W8A8 或 FP8 权重+激活更自然。还需逐层敏感度扫描、对敏感层保留 FP16，并评估长上下文与 KV 开销。

## 参考资料

- [SmoothQuant: Accurate and Efficient Post-Training Quantization for Large Language Models](source:smoothquant)：同行评议（ICML 2023；arXiv:2211.10438，2022）；W8A8 平滑变换、α 迁移强度、512 句 Pile 校准、最高 1.56× 加速与约 2× 显存节省、530B 单节点。
- [LLM.int8(): 8-bit Matrix Multiplication for Transformers at Scale](source:llm-int8)：同行评议（NeurIPS 2022）；离群特征与 INT8/FP16 混合精度分解，作为平滑动机与对照。
- [vLLM documentation](source:vllm-docs)：官方文档（2025）；INT8/FP8 等量化配置与推理部署的一手说明（支持范围随版本与 GPU 变化）。

## 覆盖检查与边界

本单元覆盖简报四个要点：① per-channel 平滑因子 $s_j$ 将激活离群幅度部分转移给权重；② 等价变换 $y=(x/s)(sW)$ 保持输出不变并均衡动态范围；③ W8A8 可调用 INT8 Tensor Core，但支持随 GPU 代际/SKU 与内核库变化，Hopper/Blackwell 时代 FP8 更主流；④ 校准激活统计、处理层间敏感度并让部分层保留高精度。手算覆盖平滑误差与 W8A8 显存/prefill 估算。

边界：量化映射与 Hessian 补偿归 [后训练量化与 GPTQ](unit:sys.inf.quant.ptq)；权重侧 W4A16 归 [激活感知权重量化（AWQ）](unit:sys.inf.quant.awq)；FP8 与 KV 量化归 [FP8、KV Cache 量化与混合精度](unit:sys.inf.quant.fp8kv)；FP4/W4A8 归 [FP4、NVFP4 与 W4A8 系统协同](unit:sys.inf.quant.lowbit)。数值格式与训练数值归 [低精度数值格式与训练数值](topic:sys.hw.precision)；KV 驱逐与分层归 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)；引擎集成归 [推理引擎架构](topic:sys.inf.engine)；内核实现归 [GPU 编程与算子](topic:sys.hw.kernels)。

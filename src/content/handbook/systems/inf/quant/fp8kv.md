---
uid: sys.inf.quant.fp8kv
kind: unit
title: FP8、KV Cache 量化与混合精度
description: 从 E4M3/E5M2 的范围—精度取舍出发，推导 KV cache 字节与 K/V 不同量化轴，比较 KIVI 2-bit、FP8 与 NVFP4 KV，给出混合精度策略、手算显存带宽账与失效边界。
order: 4
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

FP8 是 Hopper 等 GPU 原生支持的低精度浮点格式，权重与激活从 16-bit 降到 8-bit 可把字节减半，并在支持 FP8 的 Tensor Core 上把 GEMM 标称吞吐提高到 FP16 的约两倍。与此同时，长上下文与并发让 **KV cache** 成为独立瓶颈：7B MHA 的 FP16 KV 每 token 为 512 KiB，32k 上下文单请求占 16 GiB；乘并发数后容量与 decode 读取带宽都会被 KV 吃满。把 KV 量化到 FP8、INT4 甚至 2-bit 可减少每请求字节、提高并发 token 数并降低 decode 带宽。

但 FP8 与 KV 量化不是“位宽除以二”：E4M3 与 E5M2 的范围—精度取舍不同；K 与 V 的分布和敏感度不同——K 的通道离群值直接扰动 $QK^\top$ 的 logits，V 经 softmax 加权求和误差被平均；低比特 KV 还要分组、缩放、残差与融合反量化。本单元回答：**权重、激活与 KV 分别用什么低精度表示，才能在给定模型、上下文与硬件上守住质量、容量与吞吐？**

学完本单元，你应能：① 比较 E4M3/E5M2 的指数尾数、最大有限值、舍入误差与用途；② 推导 KV 字节公式与 K/V 敏感度；③ 解释 KIVI 2-bit 的通道/token 轴、分组与残差，手算误差与显存收益；④ 解释 LLM.int8() 的混合精度分解与 FP8/INT8/INT4/NVFP4 KV 的取舍；⑤ 设计权重—激活—KV—敏感层的混合精度方案并识别至少五类误区。

## 先修与直觉

先读 [低精度数值格式与训练数值](topic:sys.hw.precision) 或 [数值格式、舍入与硬件支持](unit:sys.hw.precision.formats) 的格式位分配、偏置与舍入，再看 [KV Cache 容量与压缩](unit:sys.inf.kv.capacity) 与 [Prefill、Decode 与 KV cache 生成](unit:sys.inf.kv.decode) 的 KV 字节模型；量化映射可参考 [后训练量化与 GPTQ](unit:sys.inf.quant.ptq)，激活离群值可参考 [SmoothQuant 与 W8A8](unit:sys.inf.quant.smooth)，反量化注意力内核见 [Decode 注意力、KV 布局与生成内核](unit:sys.hw.kernels.decode)。

直觉上，FP8 是“用更少位写科学计数法”：指数位决定能表示多大/多小的数，尾数位决定同一数量级内的刻度密度。E4M3 用 4 位指数 + 3 位尾数，量程较小但刻度更细；E5M2 用 5 位指数 + 2 位尾数，量程更大但刻度更粗。KV cache 则是一个按层、头、token、通道排列的数组；量化它像给每个小组一把尺子，K 的某些通道在不同 token 间持续偏大，适合按通道（对 token 分组）统计，V 没有明显通道离群，但每个 token 的向量内部差异大，适合按 token（对通道分组）统计。尺度边界：FP8 的位级推导在格式单元已讲过，本单元只引用结论；KV 的驱逐与分层属于 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)，不属于本单元。

## 定义、符号与假设

**FP8 格式与用途**：格式有 1 位符号、$E$ 位指数、$M$ 位尾数、偏置 $b=2^{E-1}-1$：

| 格式 | E | M | 偏置 | 最大有限值 | 最小非正规值 | 单位舍入 $u$ | 典型用途 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| E4M3 | 4 | 3 | 7 | 448 | $2^{-9}\approx1.95\times10^{-3}$ | $2^{-4}=0.0625$ | 前向权重、激活、KV（精度优先） |
| E5M2 | 5 | 2 | 15 | 57344 | $2^{-16}\approx1.53\times10^{-5}$ | $2^{-3}=0.125$ | 梯度、动态范围优先的张量 |

核对：E4M3 取 $e=15,m=6$，$x_{\max}=2^{15-7}(1+6/8)=448$；E5M2 取 $e=30,m=3$，$x_{\max}=2^{30-15}(1+3/4)=57344$；$u=2^{-(M+1)}$ 为 1/16 与 1/8。位布局见 [数值格式、舍入与硬件支持](unit:sys.hw.precision.formats)。

**FP8 缩放**：

$$
\hat x = s\cdot\operatorname{FP8}\!\left(\frac{x}{s}\right),\qquad
s=\frac{\max\lvert x\rvert}{x_{\max}},
$$

$x_{\max}=448$（E4M3）或 $57344$（E5M2）；也可用 2 的幂作 scale 以免额外舍入。粒度可为 per-tensor、per-channel 或 per-block；矩阵乘通常 FP32 累加。

**定义（KV cache 字节）**：$L$ 层、$n$ token、$H_{kv}$ 个 KV 头、头维 $d_h$、每元素 $b$ bit：

$$
M_{KV}=2\cdot L\cdot n\cdot H_{kv}\cdot d_h\cdot\frac{b}{8}\ \text{bytes}.
$$

因子 2 对应 K/V 两份；GQA/MQA/MLA 的 $H_{kv}$ 或潜维度需替换为对应项。LLaMA-2 7B（$L=32,H_{kv}=32,d_h=128$）的 FP16 KV 为每 token $2\times32\times32\times128\times2=512$ KiB，32k 为 16 GiB。

**定义（KV 量化映射）**：对每通道或每 token 的组：

$$
s=\frac{\max X-\min X}{2^b-1},\quad z=\min X,\quad
q=\operatorname{clip}\!\left(\operatorname{round}\!\left(\frac{X-z}{s}\right),0,2^b-1\right),\quad
\hat X=sq+z.
$$

KIVI 对 K 用 per-channel（固定通道、对一组 token 统计 $s,z$）、对 V 用 per-token（固定 token、对一组通道统计 $s,z$），组大小 32，尾部 token 保留 FP16（残差），2-bit 非对称。FP8 KV 常用 per-tensor/per-head/per-token 缩放。

**LLM.int8() 的离群值事实**：模型超过约 6.7B 后出现系统性离群特征；LLM.int8() 把离群特征维度单独用 16-bit、其余 99.9% 以上值用 8-bit，175B 上显存减半且报告无明显性能下降（[Dettmers et al., 2022](source:llm-int8)，同行评议，NeurIPS 2022）。

## 推导与机制：FP8 范围、KV 字节与 K/V 敏感度

### 1. 为什么 E4M3 给前向、E5M2 给梯度

同一 8-bit 预算下，指数位多 1 位则数量级范围翻倍，尾数位多 1 位则相对精度翻倍。E4M3 比 E5M2 多 1 位尾数，$u$ 从 1/8 降到 1/16，适合量级集中、需细刻度的前向权重/激活；E5M2 动态范围更宽（57344 对 448），适合梯度等可能很小或很大的张量，代价是分辨率更粗。训练常用 E4M3 前向、E5M2 反向，推理前向多选 E4M3。缩放粒度（per-tensor/per-channel/per-block）与累加精度（通常 FP32）也决定实际误差。FP8 相比 INT8 的优势是浮点指数带来的动态范围；但 E4M3 顶端仅 3 位尾数（1/16 相对误差），仍不如单独保留离群通道或 per-block 缩放。Hopper 原生支持 FP8，Blackwell 进一步支持 FP4/MXFP4/NVFP4（[Blackwell 架构页](source:blackwell-blog)，官方架构页，2026）。

### 2. KV cache 为什么成为独立瓶颈

7B MHA 权重 FP16 约 14 GB；32k 上下文的 FP16 KV 为 16 GiB（17.18 GB），单请求已超过权重；并发 $B$ 时 KV 为 $B\times16$ GiB，$B=4$ 需 64 GiB，单张 80 GB GPU 放不下。降低 KV 位宽直接改变容量与并发上限：$M_{\text{可用}}/(2LnH_{kv}d_h b/8)$；decode 每步读取整个 KV，读取字节与 $b$ 成正比；当 KV 大于权重时，KV 成为 decode 主要带宽项。FP16→FP8 是 2×，INT4/2-bit 约 4–5×，但 KV 量化必须在注意力内核内反量化或融合，否则额外读写会抵消收益。

### 3. K/V 不同敏感度与 KIVI 的轴选择

K 直接进入 $QK^\top$，误差改变 logits 并经 softmax 指数放大；K cache 存在通道级离群值（少数 head_dim 通道在大量 token 上持续偏大）。按 token 量化 K 会让离群通道迫使整个 token 用粗网格；按 channel 量化 K（每通道对一组 token 统计 $s,z$）则离群通道单独用大 scale，其他通道保留细刻度。V 的加权求和 $o_i=\sum_j a_{ij}v_j$ 没有明显通道离群，误差在加权平均中部分抵消，因此按 token 量化 V（每个 token 对一组通道统计）更自然。KIVI 表 1 的 Llama-2-13B CoQA 反例：16-bit 66.37；2-bit K-C/V-T 63.53；4-bit 同轴 66.48；2-bit K-C/V-C 2.88；K-T/V-C 2.80，轴选错会灾难性退化。KIVI 还用分组（组 32）与残差（尾部与新生成 token 保留 FP16）；论文报告峰值显存（含权重）减 2.6×、支持 4× batch、吞吐 2.35–3.47×（[Liu et al., 2024](source:kivi)，同行评议，ICML 2024）。

### 4. FP8 KV、NVFP4 KV 与融合内核

FP8 KV 把 K/V 量化为 E4M3/E5M2，用 per-tensor/per-head/per-token scale；SGLang 文档（[量化 KV 文档](source:sglang-quantized-kv-doc)，官方文档，2025）指出当前 FP8 缩放支持 per-tensor（标量），可从预量化 checkpoint 或 JSON 加载，未提供时默认 1.0 可能导致精度问题。FP8 KV 需要注意力内核融合反量化，否则单独反量化成 FP16 再算会吐回带宽收益。NVFP4 KV 每 16 个 E2M1 值共享 E4M3 块缩放，再加每张量 FP32 全局缩放：8 B 数据 + 1 B 块缩放 = 9 B/16 值，对比 FP8 的 16 B 为 0.5625（约 56%），对应相对 BF16 约 3.56×、相对 FP8 约 1.78× token 容量。SGLang 2026 博客（[NVFP4 KV 博客](source:sglang-nvfp4-kv-blog)，官方博客，2026）实现 paged KV 的三条注意力路径，decode 在内核内反量化，并在 Qwen3.5-397B-A17B、Qwen3.8-27B 上报告任务相关精度差异，强调两个模型不足以推出“模型越大越不敏感”的一般规律。QServe 的 W4A8KV4 用 SmoothAttention 缓解 4-bit KV 退化，前提是融合内核与特定 GPU，见 [FP4、NVFP4 与 W4A8 系统协同](unit:sys.inf.quant.lowbit) 与 [QServe](source:qserve-2024)（预印本，2024）。

### 5. 混合精度策略

典型策略：权重可选 W4A16 或 FP8，嵌入/LM head/首尾敏感层保留 FP16/BF16；激活在线性层用 FP8/INT8，softmax/归一化/残差保持高精度；KV 按上下文与质量预算选 FP8/INT4/2-bit/NVFP4，K 可比 V 用更高精度，残差 token 保 FP16。混合精度增加配置组合与内核路径，某些组合（如 FP8 权重+INT4 KV+投机解码）可能不被引擎支持；评估要覆盖 PPL、下游任务、长上下文检索与生成质量。

## 算法流程、复杂度与伪代码

```text
输入: K,V (L 层 × H_kv 头 × n token × d_head), 位宽 b_K/b_V, 组大小 G, 残差 token 数 r
输出: 量化 KV cache 与反量化注意力
1 for 每层、每头:
2     K 按 channel 量化: 对每个通道 c, 每 G 个 token:
3         s ← (max-min)/(2^b_K-1); z ← min; q ← round((K-z)/s)
4     V 按 token 量化: 对每个 token t, 每 G 个通道:
5         s ← (max-min)/(2^b_V-1); z ← min; q ← round((V-z)/s)
6     最后 r 个 token 的 K/V 保留 FP16
7 写回 paged KV cache; 记录每组的 scale/zero
8 decode 时: 读取量化 K/V tile → 在内核内反量化 → 计算 QK^T、softmax、PV
```

复杂度与字节：量化每层每头约 $O(n d_h)$ 的 min/max 与乘加；每 2-bit 元素增加每组 scale/zero 元数据（group size $G$ 且 scale/zero 各 FP16 时为 $32/G$ bit/元素，$G=32$ 即 1 bit，使 2-bit 有效位宽为 3 bit）。decode 若**融合**反量化，读取字节按量化位宽下降；若先单独反量化再读，则多一次“读量化 + 写 FP16 + 读 FP16”的往返，带宽可能更差。因此 KV 量化的收益依赖注意力后端/内核是否原生支持量化 KV；SGLang 文档明确提醒“反量化若不与注意力融合，性能可能极慢”。

## 手算示例：KV 显存、分组误差与吞吐权衡

### 示例 A：7B MHA 在 32k 上下文下的 KV 账

取 $L=32,H_{kv}=32,d_h=128$，32k token：

| 表示 | 每元素位宽（含元数据） | KV 总字节 | 显存（GiB） | 相对 FP16 |
| --- | ---: | ---: | ---: | ---: |
| FP16 | 16 | $2\times32\times32768\times32\times128\times2$ B | 16.0 GiB | 1.00× |
| FP8 E4M3 | 8 | 8.59 GB | 8.0 GiB | 2.00× |
| INT8 | 8 | 8.59 GB | 8.0 GiB | 2.00× |
| KIVI 2-bit，$G=32$，scale/zero FP16 | $2+32/32=3$ | 3.22 GB | 3.0 GiB | 5.33× |
| NVFP4，块 16 含 8-bit 块缩放 | $4+8/16=4.5$ | 4.83 GB | 4.5 GiB | 3.56× |

计算：FP16 每 token 512 KiB，$32768\times512$ KiB $=16$ GiB $=17.18$ GB；FP8/INT8 减半为 8 GiB（8.59 GB）；KIVI 3 bit/元素为 FP16 的 $3/16$，得 3 GiB（3.22 GB）；NVFP4 4.5 bit/元素得 4.5 GiB（4.83 GB），加全局 FP32 scale 与对齐略高。权重（FP16 14 GB 或 W4 3.72 GB）与激活另计。

### 示例 B：KIVI 2-bit 分组与残差误差

取 K 通道的 4 个 token 值 $[1.0,1.1,1.2,2.4]$，2-bit 非对称（4 级）。

**整组一起量化：** $\min=1.0,\max=2.4$，$s=(2.4-1.0)/3=0.4667$，$z=1.0$；$q=\operatorname{round}((x-1)/0.4667)=[0,0,0,3]$，反量化 $[1.0,1.0,1.0,2.4]$，误差 $[0,-0.1,-0.2,0]$，最大 0.2。

**前 3 个一组、最后 1 个残差 FP16：** 组范围 $[1.0,1.2]$，$s=0.2/3=0.06667$，$z=1.0$；$q$ 为 0、$\operatorname{round}(1.5)=2$、3，反量化 $[1.0,1.1333,1.2]$，误差 $[0,+0.0333,0]$，最大 0.0333（缩小约 6 倍）；2.4 精确。实际 KIVI 组大小 32、只量化完整组、尾部与近期 token 保留高精度；这个玩具说明分组防离群、残差保近期。若把轴换错（K 按 token），2.4 会与 1.0–1.2 共享一组，类似整组量化把正常值拖坏。

### 示例 C：decode 带宽与 KV 量化的收益

batch=1、32k、7B MHA、假设 HBM 带宽 2.0 TB/s：FP16 权重 14 GB + KV 17.18 GB = 31.18 GB，下界 15.6 ms；FP8 KV 共 22.59 GB，11.3 ms（1.38×）；KIVI 3 bit 共 17.22 GB，8.6 ms（1.81×）；叠加 W4 权重后 6.94 GB，3.5 ms。这些是忽略反量化与内核开销的上界，实际收益依赖融合内核；容量上 32k 的 KV 从 16 GiB 降到 3 GiB。

## 变体、比较与权衡

| 方案 | 字节/元素（含元数据） | 精度/范围 | 缩放粒度 | 主要风险 |
| --- | --- | --- | --- | --- |
| FP16/BF16 KV | 2 B | 充足 | 无 | 长上下文显存与带宽高 |
| FP8 E4M3 / E5M2 KV | 1 B | E4M3 精度高、±448；E5M2 范围大、2 位尾数 | per-tensor/per-head/per-token | 需缩放与融合内核；离群可能饱和 |
| KIVI 2-bit KV | 约 0.375 B（G=32+FP16 scale/zero） | 分组非对称，K 通道/V token，残差 FP16 | 每组 | 依赖模型/任务；需专用内核 |
| NVFP4 KV | 约 0.5625 B（块 16+E4M3 scale） | 4-bit 浮点块缩放 | 块 16+全局 | Blackwell 相关、实验性/任务相关精度 |

混合精度策略：权重用 W4A16/FP8、嵌入/LM head/首尾层保留 FP16；激活在线性层用 FP8/INT8，softmax/归一化/残差保持高精度；KV 按上下文与质量预算选 FP8/INT4/2-bit/NVFP4，K 可比 V 更高精度。选型：质量优先选 FP8 KV 并确认后端融合；显存极紧考虑 KIVI 2-bit/INT4 或 NVFP4 KV，按模型与任务评测并确认内核；还要降权重/激活计算则走 W4A8KV4（下一单元）。

## 常见误区、反例与失效条件

1. **误区：FP8 就是“另一种 INT8”。** FP8 是浮点，指数决定动态范围、尾数决定相对精度；E4M3 与 E5M2 范围/精度不同，缩放位置与累加精度也影响结果；E4M3 在量程顶端仅 3 位尾数（约 1/16 相对误差），并非“8-bit 无损”。
2. **误区：KV cache 用 per-tensor 缩放就够了。** K 的通道离群会让 per-tensor/per-token K 量化严重退化；KIVI 的 Llama-2-13B 反例显示轴选错时 2-bit 的 CoQA 可从 63.53 跌到 2.80–2.88。K 应按通道（token 分组）、V 按 token（通道分组），或用更细粒度/块缩放。
3. **误区：2-bit/4-bit KV 无损，长上下文也不退化。** KIVI 2-bit 的 CoQA 仍有约 2.8 分下降；KVQuant 用 per-channel、pre-RoPE、非均匀与稠密-稀疏等处理才把 3-bit 困惑度退化压到 <0.1；2026 年 Hopper 4-bit KV 预印本报告 120K token 时 4-bit 相对 BF16 可掉约 15 分（该文实验条件，与 vLLM 默认 FP8 路径相当）（[Hopper 4-bit KV](source:fp4-kv-hopper-2026)，预印本，2026）。低比特 KV 必须按长上下文任务评估。
4. **误区：FP8 KV 一定更快。** 若注意力后端不支持融合反量化，或需先把 KV 读成 FP16 workspace，额外显存往返与指令会拖慢；SGLang 文档明确警告未融合时可能“极慢”。容量收益（更多 token）与速度收益（少读字节）要分开测。
5. **误区：K/V 可用相同格式、相同量化轴。** K 进入 logits、对误差更敏感且有通道离群；V 经加权平均，分布不同。可用不同精度/格式（如 K FP8、V 4-bit）或不同量化轴；不评估就统一处理容易踩坑。
**失效条件**：校准 scale 与部署分布不匹配；KV 量化后无融合内核；K/V 离群通道随序列变化；长上下文误差累积；残差 token 被过度量化；FP8 缩放过粗；混合精度组合超出引擎/硬件支持。

## 2024 年后的前沿与开放问题

FP8 格式来自 2022 年技术报告/预印本（[FP8 Formats for Deep Learning](source:fp8-formats)，2022），Hopper 引入原生 FP8（[Hopper 架构一文](source:hopper-blog)，工程博客，2022），Blackwell 进一步支持 FP4/MXFP4/NVFP4 与微缩放（[Blackwell 架构页](source:blackwell-blog)，官方架构页，2026）。KV 量化在 2024 年成为热点：KIVI（[KIVI](source:kivi)，同行评议，ICML 2024）给出 K 按通道/V 按 token 的 2-bit 方案；KVQuant（[KVQuant](source:kvquant-2024)，同行评议，NeurIPS 2024）用 per-channel key、pre-RoPE、非均匀格式与稠密-稀疏离群值处理，报告 3-bit KV 困惑度退化 <0.1，并支撑单卡 A100-80GB 1M 上下文。2025–2026 年工程侧把 FP8/FP4 KV 做成引擎选项：SGLang 文档（[量化 KV 文档](source:sglang-quantized-kv-doc)，官方文档，2025）支持 FP8 E4M3/E5M2、实验性 NVFP4/fp4_mx_block16 与 Ascend NPU 的 INT8；SGLang 2026 博客（[NVFP4 KV 博客](source:sglang-nvfp4-kv-blog)，官方博客，2026）给出 NVFP4 KV 的 9 Byte/16 值封装与任务相关精度结果；QServe（[QServe](source:qserve-2024)，预印本，2024）把 4-bit KV 与 W4A8 权重、融合内核联合设计；2026 年 Hopper 4-bit KV 预印本（[Hopper 4-bit KV](source:fp4-kv-hopper-2026)，预印本，2026）研究无 FP4 Tensor Core 的 4-bit KV decode。

开放问题：给定模型与上下文，K/V 的最优位宽/格式/量化轴/块大小是什么？如何把 KV 量化与驱逐、分层、前缀共享联合评估？长上下文、推理链与 Agent 会话的退化如何统一测量？FP8/FP4 KV 与权重/激活量化、投机解码、并行策略组合时的精度与内核边界？这些问题需按具体 GPU、引擎版本与模型测量。

## 自测与面试追问

以下 3 题按格式、计算、设计递进，用于自测。

**1. 概念：E4M3 与 E5M2 的最大有限值、单位舍入误差与用途有何不同？** E4M3：4 位指数、3 位尾数、偏置 7，最大有限值 $2^{15-7}(1+6/8)=448$，$u=2^{-4}=1/16$；E5M2：5 位指数、2 位尾数、偏置 15，最大有限值 $2^{30-15}(1+3/4)=57344$，$u=2^{-3}=1/8$。E4M3 精度更高、范围较小，适合前向权重/激活/KV；E5M2 动态范围大、精度较粗，适合梯度或范围极端的张量。

**2. 计算：7B MHA（32 层、32 KV 头、head_dim=128）在 32k 上下文的 FP16、FP8、KIVI 2-bit（G=32，含元数据）KV 各占多少？** FP16：每 token $2\times32\times32\times128\times2=512$ KiB，$32768\times512$ KiB=16 GiB（17.18 GB）。FP8：8 bit/元素，减半为 8 GiB（8.59 GB）。KIVI：$2+32/32=3$ bit/元素，占 FP16 的 $3/16$，为 3 GiB（3.22 GB）；三者相对 FP16 为 1×、2×、5.33×。

**3. 设计：长上下文 RAG 服务（7B、32k、并发）在质量优先与显存紧张两种目标下，怎样组合权重/激活/KV 精度？** 质量优先：权重 W4A16（敏感层 FP16），KV 用 FP8 E4M3 并确认注意力后端融合反量化，softmax/LayerNorm 与首尾层保留 FP16。显存紧张：KV 改用 KIVI 2-bit/INT4（K 按通道、V 按 token、分组与残差）或 NVFP4 KV（确认 GPU/引擎支持），权重 W4A16/FP8，用长上下文检索、困惑度与下游任务评估；若反量化不融合或后端不支持，先修内核/换后端。必要时叠加 KV 驱逐/分层并联合评估。

## 参考资料

- [FP8 Formats for Deep Learning](source:fp8-formats)：技术报告/预印本（arXiv:2209.05433，2022）；E4M3/E5M2 格式、偏置与缩放。
- [KIVI: A Tuning-Free Asymmetric 2bit Quantization for KV Cache](source:kivi)：同行评议（ICML 2024；arXiv:2402.02750）；K 按通道、V 按 token、分组与残差、2-bit KV 实验。
- [Quantized KV Cache - SGLang](source:sglang-quantized-kv-doc)：官方文档（2025）；FP8/FP4/INT8 KV 格式、缩放因子、后端支持与融合要求。
- [SGLang NVFP4 KV Cache 博客](source:sglang-nvfp4-kv-blog)：官方博客（LMSYS/SGLang，2026）；NVFP4 KV 的 9 Byte/16 值封装、实现与精度/性能结果。

## 覆盖检查与边界

本单元覆盖简报五个要点：① E4M3 适合前向、E5M2 范围大适合梯度；② KV 量化到 FP8/INT4 的 per-token/per-channel 缩放与 K/V 敏感度；③ KIVI 2-bit 非对称量化，按通道与 token 分组并保留残差；④ LLM.int8() 混合精度分解处理离群通道；⑤ NVFP4/MXFP4 与 QServe W4A8KV4 把低比特扩展到权重+激活+KV，需融合内核与硬件代际判断。手算覆盖 KV 字节、KIVI 分组误差与 decode 带宽。

边界：FP8/E4M3/E5M2/E2M1 位分配与舍入归 [低精度数值格式与训练数值](topic:sys.hw.precision)；KV 驱逐、稀疏、分层与生命周期归 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)；KV 分页与容量归 [KV Cache 与自回归解码](topic:sys.inf.kv)；引擎集成与图捕获归 [推理引擎架构](topic:sys.inf.engine)；W4A8KV4、NVFP4、TensorBridge 与 Hopper 4-bit KV 细节归 [FP4、NVFP4 与 W4A8 系统协同](unit:sys.inf.quant.lowbit)。

---
uid: sys.hw.precision.formats
kind: unit
title: 数值格式、舍入与硬件支持
description: 从位分配、动态范围与舍入出发，比较 FP32/FP16/BF16/TF32/FP8/FP6/FP4 与 MX/NVFP4 块缩放，并给出按 GPU 代际与 PTX 指令判断原生支持的清单。
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

“用 FP8 训练”落地时要回答：用 E4M3 还是 E5M2？缩放是每张量、每 128 个元素，还是硬件按 32/16 个元素共享？累加在什么精度？这张卡有没有对应指令？同为 8-bit，E4M3 最大 448、保留 3 位尾数，E5M2 最大 57344、只保留 2 位尾数；只谈“位宽”会让溢出与精度损失的讨论失去意义。

Blackwell 架构页把微张量缩放作为第二代 Transformer Engine 的核心能力以支撑 FP4 与 NVFP4 预训练（[NVIDIA Blackwell Architecture](source:blackwell-blog)，厂商官方架构页，2026），PTX ISA 则给出 `mxf8f6f4`、`mxf4`、`mxf4nvf4` 等块缩放指令（[NVIDIA PTX ISA](source:ptx-isa)，官方指令文档，2026）。格式是否可用已不只取决于元素位宽，还取决于块大小、缩放类型、布局与累加器。

学完本单元，你应能：

1. 写出 FP32/FP16/BF16/TF32/FP8（E4M3、E5M2）/FP6（E2M3、E3M2）/FP4（E2M1）的位分配、偏置、最大有限值、最小正规/非正规值与单位舍入误差，并比较动态范围与分辨率。
2. 推导 448、57344 与 E2M1 网格等关键数值，解释同一位宽为何要拆成范围型与精度型编码。
3. 解释 OCP MX 的 E8M0 共享指数与块大小 32、NVFP4 的 E4M3 块缩放、块大小 16 与每张量二级缩放，算出含缩放的每元素存储位数。
4. 说明各代 Tensor Core 的原生格式、FP32 累加与稠密/稀疏口径，并按 GPU 代际与 PTX 指令判断原生、模拟还是不支持。
5. 区分 RN、RZ 与随机舍入，说明溢出/下溢与异常值对梯度与权重的影响，并识别至少四类常见误解。

## 先修与直觉

本单元依赖 [Tensor Core 与矩阵单元](unit:sys.hw.gpu.tensorcore) 对矩阵乘指令与吞吐口径的讨论，以及 [GPU 架构与性能模型](topic:sys.hw.gpu) 的存储层次语言。

浮点数是用固定信息位写科学计数法：指数位决定量程，尾数位决定刻度密度，符号位决定正负。8 位预算可以在量程与密度间分配：E5M2 用 5 位指数换宽范围，E4M3 用 4 位指数加 3 位尾数换细刻度。块缩放像“每 32 个（或 16 个）数共用一把尺子的档位”，把更多位留给尾数。

但有两个边界：浮点还有偏置、非正规数、饱和与特殊值（E4M3 不表示无穷大，只有一个 NaN 编码），把最大值当成对称区间会算错溢出；缩放因子不是免费的元数据，它占显存与带宽、受指令布局约束，且只能整体平移一块的量程，不能消除块内相对差异。

## 定义、符号与假设

记格式有 $E$ 位指数、$M$ 位尾数、1 位符号，偏置 $b=2^{E-1}-1$。正规数（$1\le e\le 2^E-2$，无无穷大的格式可放宽）与非正规数（$e=0$）分别表示为

$$
x=(-1)^s 2^{e-b}\left(1+\frac{m}{2^M}\right),\qquad
x_{\mathrm{sub}}=(-1)^s 2^{1-b}\frac{m}{2^M}.
$$

同一数量级内网格间隔为 $\Delta=2^{e-b-M}$，最近偶数舍入的相对误差上界即单位舍入误差

$$
u=2^{-(M+1)}.
$$

本页采用业界常用口径：E4M3 指无无穷大、仅 $0x7F/0xFF$ 为 NaN 的编码，E5M2 遵循 IEEE 风格含 Inf/NaN；非正规数计入动态范围；TF32 以 32-bit 容器存储但只保留 1+8+10 位信息。硬件举例以 Hopper H100 SXM5（`sm_90`）与 Blackwell B200（`sm_100`）为主；偏置可由 $b=2^{E-1}-1$ 复算。

| 格式 | 总位宽 | E | M | 最大有限值 | 最小非正规值 | 单位舍入 u | 动态范围（约） |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| FP32 | 32 | 8 | 23 | 3.40e38 | 1.40e-45 | 2^-24，5.96e-8 | 2^277 |
| TF32 | 19 位信息 | 8 | 10 | 3.40e38 | 1.15e-41 | 2^-11，4.88e-4 | 2^264 |
| FP16 | 16 | 5 | 10 | 65504 | 5.96e-8 | 2^-11，4.88e-4 | 2^40 |
| BF16 | 16 | 8 | 7 | 3.39e38 | 9.18e-41 | 2^-8，3.91e-3 | 2^261 |
| E4M3 | 8 | 4 | 3 | 448 | 1.95e-3 | 2^-4，6.25e-2 | 2^17.8 |
| E5M2 | 8 | 5 | 2 | 57344 | 1.53e-5 | 2^-3，1.25e-1 | 2^31.8 |
| E2M3 | 6 | 2 | 3 | 7.5 | 0.125 | 2^-4，6.25e-2 | 2^5.9 |
| E3M2 | 6 | 3 | 2 | 28 | 0.0625 | 2^-3，1.25e-1 | 2^8.8 |
| E2M1 | 4 | 2 | 1 | 6 | 0.5 | 2^-2，2.5e-1 | 2^3.6 |

关键边界值得现场推导。E4M3 的最高指数编码 $e=15$，但 $m=7$ 留给 NaN，所以最大有限值取 $m=6$；E5M2 的 $e=31$ 留给 Inf/NaN，最大有限值取 $e=30$、$m=3$：

$$
x_{\max}^{\mathrm{E4M3}}=2^{15-7}\left(1+\frac{6}{8}\right)=448,\qquad
x_{\max}^{\mathrm{E5M2}}=2^{30-15}\left(1+\frac{3}{4}\right)=57344.
$$

E2M1 的偏置为 1，可表示值只有 $\mathcal{Q}_{\mathrm{E2M1}}=\{0,\pm0.5,\pm1,\pm1.5,\pm2,\pm3,\pm4,\pm6\}$。动态范围定义为 $\log_2(x_{\max}/x_{\min,\mathrm{sub}})$：FP16 约 40 位，E4M3 约 17.8 位，E2M1 只有约 3.6 位。

## 动态范围与分辨率的推导

总位宽固定为 $1+E+M$：多一位指数使可覆盖数量级翻倍，多一位尾数使网格加密、$u$ 减半。因此范围与分辨率是同一预算的分配：E5M2 比 E4M3 多约 14 位动态范围、少一位尾数（分辨率差一倍）；FP16 的分辨率是 BF16 的 8 倍，但动态范围只有 $2^{40}$ 对 $2^{261}$。这解释了训练为何默认 BF16：指数范围同 FP32、免损失缩放；代价是 7 位尾数，小于约 $2^{-7}\lvert\theta\rvert$ 的更新会被舍掉，所以优化器仍需 FP32 主权重。

另一面是绝对网格与相对网格。正规区内相对误差上界是 $u$；落入非正规区后网格变成固定 $\Delta_{\min}$，相对误差迅速变差，小于 $\Delta_{\min}/2$ 就归零。E4M3 的最小非正规值是 $2^{-9}$，因此绝对值小于 $2^{-10}\approx9.77\times10^{-4}$ 的数会被归零；缩放必须把要保留的最小信号托到该阈值之上。

## 块缩放与微缩放的机制

块缩放把张量沿 GEMM 的某一维切成大小为 $K_b$ 的块 $\mathcal{B}_b$，每块共享缩放因子 $s_b$：

$$
\hat{x}_i=s_b\,q_i,\qquad q_i=\operatorname{round}\!\left(\frac{x_i}{s_b}\right)\in\mathcal{Q}_P,\qquad i\in\mathcal{B}_b.
$$

**OCP MX。** MXFP8、MXFP6 与 MXFP4 共用规则：块大小 $K_b=32$，缩放为 8 位 E8M0（仅指数，偏置 127，表示 $2^{e_b-127}$，$e_b=255$ 为 NaN）。缩放是 2 的整数次幂、不引入额外舍入，只需把块内最大绝对值映射到元素格式的最大有限值附近：

$$
e_b=127+\left\lceil\log_2\frac{\max_{i\in\mathcal{B}_b}\lvert x_i\rvert}{x_{\max}(P)}\right\rceil.
$$

**NVFP4。** 元素仍是 E2M1，但块大小 $K_b=16$，块缩放为 8 位无符号 E4M3（PTX `.ue4m3`），另有每张量 FP32 二级缩放：

$$
s_{\mathrm{eff},b}=S_{\mathrm{tensor}}\times s_b,\qquad s_b\in \mathrm{E4M3},
$$

其中 $S_{\mathrm{tensor}}$ 负责整体指数范围，$s_b$ 负责块内相对尺度。E4M3 可表示非 2 的幂，使块最大值贴近 6，减少最多约 2 倍的量程浪费。

**缩放元数据不是免费的。** 缩放位摊到每个元素得表 2。MXFP4 每 32 元素多付 8 位，即 $4+8/32=4.25$ bit；NVFP4 每 16 元素多付 8 位，即 $4+8/16=4.5$ bit；张量级 FP32 缩放在大张量上可忽略。

| 格式 | 元素格式 | 块大小 | 块缩放 | 二级缩放 | 每元素位数 | 相对裸位宽开销 |
| --- | --- | ---: | --- | --- | ---: | ---: |
| MXFP8 | E4M3 或 E5M2 | 32 | E8M0，8 bit | 无 | 8.25 | +3.1% |
| MXFP6 | E2M3 或 E3M2 | 32 | E8M0，8 bit | 无 | 6.25 | +4.2% |
| MXFP4 | E2M1 | 32 | E8M0，8 bit | 无 | 4.25 | +6.25% |
| NVFP4 | E2M1 | 16 | E4M3，8 bit | 每张量 FP32 | 4.5 + 32/N | +12.5% 起 |

**指令级证据。** PTX ISA 的块缩放矩阵乘指令给出组合：`.kind::mxf8f6f4` 支持 E4M3/E5M2/E2M3/E3M2/E2M1 与 `.ue8m0` 缩放（`.scale_vec::1X`）；`.kind::mxf4` 支持 E2M1 与 `.ue8m0`（`::2X`）；`.kind::mxf4nvf4` 支持 E2M1 配 `.ue8m0` 或 `.ue4m3`（`::2X` 或 `::4X`）。这些块缩放 MMA 的累加器类型为 `.f32`（[PTX ISA](source:ptx-isa)，官方文档，2026）。`.scale_vec` 的 X 数与指令的 K 维共同决定每多少元素一个缩放，具体布局与对齐须查指令表。

## 算法、伪代码与复杂度

判断原生支持要按代际、指令族、元素类型、缩放类型与布局逐项检查，而不是只看“支持 FP8”的宣传；下面的 $O(1)$ 查表可用于硬件选型或代码评审。

```text
输入: arch(sm_80/90/100), elem, block_size, scale_type, layout
输出: NATIVE / EMULATED / UNSUPPORTED
1 按 arch 选指令族: sm_80 mma.sync(f16/bf16/tf32);
  sm_90 wgmma(+e4m3/e5m2); sm_100 tcgen05(+mxf8f6f4/mxf4/mxf4nvf4)
2 elem 不在该族元素表 -> UNSUPPORTED
3 查 (block_size, scale_type) -> (.kind, .scale_vec):
  MXFP8/MXFP6(32,ue8m0)->mxf8f6f4; MXFP4(32,ue8m0)->mxf4;
  NVFP4(16,ue4m3)->mxf4nvf4; 不匹配 -> EMULATED 并估转换开销
4 检查 layout(转置/K 对齐/缩放排列) 与 accum_type(f32)
5 可经 cvt 转 f16/bf16/fp8 再乘 -> EMULATED + 精度/带宽代价
6 通过 -> NATIVE + PTX 版本与限定符
```

峰值口径必须分代、分 dense/sparse。Hopper 博客的 H100 SXM5 表把 FP16/BF16 写作 1000 | 2000 TFLOPS、FP8 为 2000 | 4000 TFLOPS（dense | sparse，preliminary，[Hopper 架构博客](source:hopper-blog)，工程博客，2022）；这是“最高可达”而非持续吞吐。Blackwell 页强调第二代 Transformer Engine 的微张量缩放用于 FP4/NVFP4（[Blackwell 架构页](source:blackwell-blog)，2026）；以 NVIDIA DGX B200 系统页为准，单 B200 的 FP4 峰值为约 18 PFLOPS（稀疏）/约 9 PFLOPS（稠密）（[DGX B200](source:dgx-b200-page)，官方规格页，2026）；Quartet 等在对比中引用 FP4 峰值时必须说明 dense/sparse 口径（[Quartet](source:quartet-fp4-2025)，预印本，2025）。

| GPU 代际（指令族） | 典型产品 | 原生浮点格式 | 块缩放 | 累加 | 备注 |
| --- | --- | --- | --- | --- | --- |
| Ampere（`sm_80`，`mma.sync`） | A100 | FP16、BF16、TF32、INT8 | 无 | FP16/BF16/TF32 用 FP32 累加 | 2:4 结构化稀疏；无 FP8/FP4 |
| Hopper（`sm_90`，`wgmma`） | H100、H800 | 增加 FP8 E4M3/E5M2 | 无硬件块缩放 | FP32 累加；有效精度依赖指令与内核 | FP8 峰值约 2× FP16；H800 上 FP8 GEMM 累加有效精度约 14 bit（DeepSeek-V3 报告） |
| Blackwell（`sm_100`，`tcgen05`） | B200、GB200 | 增加 FP6、FP4（E2M1） | MXFP8/MXFP6/MXFP4、NVFP4 | 块缩放 MMA 累加器为 f32 | 厂商称 FP4 峰值约为 FP8 的 2 倍 |

## 手算示例：显存、块缩放与溢出

**例 1：7B 参数的权重显存。** 设 $N=7\times10^9$，只算权重本体、忽略对齐。BF16 每参数 2 字节，$M_{\mathrm{BF16}}=7\times10^9\times2=14$ GB。FP8 为 7 GB。MXFP4 每 32 个元素占 $32\times4+8=136$ bit，即 4.25 bit/元素：

$$
M_{\mathrm{MXFP4}}=7\times10^9\times\frac{4.25}{8}=3.71875\times10^9\ \mathrm{B}\approx3.72\ \mathrm{GB}.
$$

NVFP4 为 4.5 bit/元素（每张量 FP32 缩放可忽略），$M_{\mathrm{NVFP4}}=7\times10^9\times4.5/8\approx3.94$ GB。相对 BF16，FP8 省 50%，MXFP4 省约 73.4%，NVFP4 省约 71.9%。可见“4-bit 等于四分之一显存”只对裸元素成立；加缩放后 MXFP4 是 BF16 字节数的 26.6% 而不是 25%。若用 GiB 需除以 $2^{30}$，两种口径不能混用。

**例 2：一个离群值如何毁掉整块。** 取 128 元素的 E4M3 块，多数值在 $[0.01,1]$，含离群值 $1000$。按块最大值缩放，$s=1000/448\approx2.232$，归零阈值 $s\cdot2^{-10}\approx0.00218$，小于该值的激活被置零，$0.001$ 也归零。若该块不含离群值、最大值 4，则 $s=4/448\approx0.00893$，归零阈值降到 $8.7\times10^{-6}$，$0.001$ 映射到 0.112，在 E4M3 的 $[0.0625,0.125)$ 内为正规数，相对误差不超过 6.25%。这正是 DeepSeek-V3 用 1×128 与 128×128 分块（[DeepSeek-V3 技术报告](source:deepseek-v3-2024)，技术报告，2024）的原因：块越小越能隔离离群值，但元数据越贵。

## 舍入模式、溢出与下溢

**RN** 是默认模式：舍入到最近网格点，距离相等取尾数为偶数的点；对正规数有 $\lvert Q_{\mathrm{RN}}(x)-x\rvert\le\Delta(x)/2$ 与相对上界 $u$，确定性且最小化均方误差。**RZ** 截断尾数，误差总朝零方向，会产生系统偏差。**随机舍入（RS）** 在 $x\in[q_{\mathrm{down}},q_{\mathrm{up}}]$ 时以概率 $p=(x-q_{\mathrm{down}})/(q_{\mathrm{up}}-q_{\mathrm{down}})$ 取 $q_{\mathrm{up}}$，否则取 $q_{\mathrm{down}}$，于是

$$
\mathbb{E}[Q_{\mathrm{RS}}(x)]=x,\qquad
\operatorname{Var}(Q_{\mathrm{RS}}(x))=p(1-p)(q_{\mathrm{up}}-q_{\mathrm{down}})^2\le\frac{(q_{\mathrm{up}}-q_{\mathrm{down}})^2}{4}.
$$

即无偏但引入方差。PTX ISA 从 8.7 起提供 `.rs` 修饰符，由随机位 `rbits` 决定向上或向下，可用于 `e2m1x4`、`e4m3x4`、`e5m2x4` 等转换（[PTX ISA](source:ptx-isa)，2026）；否则需在内核中手动实现。随机舍入对反向梯度估计价值最大，但带来 RNG 状态与可复现性问题，前向 MSE 可能大于 RN；详见 [块缩放数值稳定性与验证](unit:sys.hw.precision.numerics)。

**溢出与下溢。** 超过最大有限值的数在饱和语义（PTX `cvt.satfinite`）下被夹到 $x_{\max}$；不饱和时有 Inf 的格式变成 $\pm\infty$，E4M3 可能进入唯一的 NaN 编码；低于最小非正规值一半的数归零。E2M1 从块最大值到“半最小非零值”只有 $6/(0.5/2)=24$ 倍，即 $\log_2 24\approx4.58$ bit；E4M3 为 $\log_2(448/(2^{-9}/2))\approx18.8$ bit。不到 5 位对接近 19 位的差距，解释了 FP4 为何必须叠加更小块、Hadamard、残差或随机舍入。

## 对比与变体：格式选择的依据

选择格式要看角色而非只看精度。主权重、优化器状态、损失与归约保留 FP32（24 位有效精度，避免小更新被吞，每参数 4 B）；前向/反向 GEMM 基线是 BF16 或 FP16，BF16 范围同 FP32、免损失缩放，FP16 精度更高但需损失缩放；TF32 适合“加速 FP32 矩阵乘、少改数值行为”，精度同 FP16、范围同 FP32，但不省显存；Hopper 起的 FP8 需缩放以控制 E4M3 的 448 上限，换来约 2 倍于 FP16 的稠密峰值；Blackwell 的 MXFP4/NVFP4 进一步压缩到 4-bit 元素与块缩放，但块内动态范围窄，必须搭配离群值处理、舍入与回退。FP16 与 BF16 的选择不是“谁精度高”，而是是否愿意为动态范围付出损失缩放与溢出处理的复杂度；大模型训练以 BF16 为主。

## 常见误区、反例与失效条件

1. **误区：E4M3 尾数更多，所以任何场景都比 E5M2 好。** E4M3 上限 448，E5M2 上限 57344；不缩放时超过 448 的梯度会饱和或变成 NaN。早期配方在反向用 E5M2 正是为了范围；DeepSeek-V3 用 E4M3 是因为分块缩放，而不是 E4M3 天生更稳。
2. **误区：位宽相同，硬件行为就相同。** 同为 8 位，E4M3FN 与带 Inf 的 E4M3 溢出行为不同；同为“FP4”，MXFP4 是 32 元素配 E8M0，NVFP4 是 16 元素配 E4M3 加 FP32 二级缩放；Hopper 无原生 FP4，Blackwell 才有 `mxf4`/`mxf4nvf4`。
3. **误区：块缩放几乎零成本。** 表 2 显示 MXFP4 为 4.25 bit/元素、NVFP4 为 4.5 bit/元素，且需要最大值归约、缩放写入、布局对齐与指令约束；对带宽受限内核，“4 bit”与“4.25/4.5 bit”在容量规划中必须区分。
4. **误区：有了块缩放，FP4 就与 FP8 一样稳。** 块缩放只能平移整块量程，不能改变块内相对差距。E2M1 从块最大值到归零阈值只有约 4.58 bit，E4M3 约 18.8 bit；同一块有一个大离群值，其余小值仍会集体下溢，所以 FP4 训练普遍叠加 Hadamard、残差或激活感知舍入（见 [块缩放数值稳定性与验证](unit:sys.hw.precision.numerics)）。
5. **误区：FP32 累加表示每个乘加都精确，或标称 TFLOPS 可直接跨格式比较。** FP32 累加每次加法后仍以 $u=2^{-24}$ 舍入；Hopper 上 FP8 GEMM 的累加有效精度甚至可能被降到约 14 bit（DeepSeek-V3 在 H800 上观察到，并用每 128 个元素提升到 CUDA Core 做 FP32 累加）。跨格式/代际比较必须注明型号、dense/sparse、精度与测试条件。此外，缩放因子本身会在极端范围下饱和，块大小不整除内积维会产生填充，TF32 在 softmax/归约上并不自动生效，FP4 的最小正值会让小梯度系统性归零。

## 2024 年后的前沿与开放问题

- **Blackwell 的 FP4 与微张量缩放（2026，厂商官方架构页）。** [Blackwell 架构页](source:blackwell-blog)称第二代 Transformer Engine 用微张量缩放支撑 FP4，并把 NVFP4 面向预训练；这是能力声明而非独立基准，实际收益取决于内核与模型配置。
- **PTX ISA 9.5 的块缩放与随机舍入（2026，官方指令文档）。** [PTX ISA](source:ptx-isa)列出 `mxf8f6f4`、`mxf4`、`mxf4nvf4`、`tcgen05` 与 `.rs`；它定义指令存在与约束，不保证软件栈覆盖所有布局与反向组合。
- **原生 FP4 训练（2025，预印本）。** [Quartet](source:quartet-fp4-2025)在 Blackwell 上实现端到端 MXFP4 训练，报告当时 MXFP4 是唯一覆盖前向与反向全部布局的微缩放格式，并称其精度可与 FP16/FP8 训练竞争；结论依赖模型与内核，尚需独立复现。
- **Hopper 上的 MXFP4 MoE（2026，预印本）。** [Practical FP4 Training for Large-Scale MoE Models on Hopper GPUs](source:fp4-moe-hopper-2026)在无原生 FP4 Tensor Core 的 Hopper 上把 FP8 计算与 MXFP4 激活/专家并行通信组合，报告 671B 规模下峰值激活显存下降 14.8%（11.8 GB）、吞吐提升 12.5%；提示 FP4 收益可来自存储与通信而非算力。

开放问题：MXFP4、NVFP4 与自定义 4-bit 格式是否收敛到统一标准；块大小、缩放类型与二级缩放在精度—开销—内核可用性上的最优组合；软件模拟与原生硬件的性能边界；随机舍入的硬件支持与可复现性契约。

## 自测与面试追问

以下 4 题按概念、计算、诊断与设计递进，用于自测，并非企业真题。

**1. 概念：E4M3 与 E5M2 都是 8 位，差别是什么？** E4M3 为 4 位指数、3 位尾数，最大 448，$u=6.25\%$，动态范围约 $2^{17.8}$；E5M2 为 5 位指数、2 位尾数，最大 57344，$u=12.5\%$，范围约 $2^{31.8}$。前者分辨率高一倍，后者范围宽约 14 位。

**2. 计算：7B 参数，BF16、FP8、MXFP4、NVFP4 各占多少权重显存（按 $10^9$ B = 1 GB）？** BF16 为 14 GB；FP8 为 7 GB；MXFP4 为 $7\times10^9\times4.25/8=3.72$ GB；NVFP4 为 $7\times10^9\times4.5/8=3.94$ GB（FP32 缩放可忽略）。

**3. 计算：一个 E2M1 块最大值 3.9，缩放取 $s=3.9/6=0.65$；元素 0.22 与 0.11 量化后是多少？** $0.22/0.65=0.338$ 更靠近 0.5，量化为 0.5，反量化 0.325，误差约 +47.7%；$0.11/0.65=0.169$ 更靠近 0，量化为 0，误差 -100%。

**4. 诊断：给定 H100 与 PTX 指令 `mma.sync.aligned.m16n8k64.row.col.kind::mxf4nvf4`，能原生执行吗？如何验证？** 不能。Hopper（`sm_90`）的原生 FP8 是 `wgmma` 的 E4M3/E5M2，没有 FP4 与 `mxf4nvf4` 块缩放；该指令属于 Blackwell（`sm_100`）的 5 代 Tensor Core。验证需查 PTX ISA 的 `.target`/`sm_XX` 与版本要求，以及 CUTLASS/Transformer Engine 支持；Hopper 上的“FP4”通常是模拟，收益主要来自存储与通信。

## 参考资料

- [Micikevicius et al., 2022 — FP8 Formats for Deep Learning](source:fp8-formats)：技术报告/预印本（arXiv:2209.05433）；E4M3/E5M2 位分配、特殊值与缩放。
- [NVIDIA, 2022 — Hopper Architecture In-Depth](source:hopper-blog)：工程博客（一手）；第四代 Tensor Core 的 FP8 与 H100 峰值表（preliminary，dense/sparse 分列）。
- [NVIDIA, 2025 — CUDA C++ Programming Guide](source:cuda-guide)：官方文档；设备端类型与转换的编程接口约定。
- [NVIDIA, 2026 — PTX ISA](source:ptx-isa)：官方文档（PTX ISA 9.5）；`tcgen05`、`mxf8f6f4`/`mxf4`/`mxf4nvf4`、`.scale_vec` 与 `.rs` 舍入。
- [NVIDIA, 2026 — Blackwell Architecture](source:blackwell-blog)：厂商官方架构页；微张量缩放、FP4 与 NVFP4。

## 覆盖检查与边界

本单元覆盖全部要点：① 各格式位宽、指数/尾数、数值边界与动态范围—分辨率取舍；② OCP MX 与 NVFP4 的块缩放、二级缩放与每元素开销；③ Tensor Core 各代支持、FP32 累加与 dense/sparse 口径；④ RN/RZ/RS 舍入、溢出/下溢与离群值影响；⑤ PTX 原生支持判断流程（表 1–3、公式与伪代码）。边界：格式与硬件支持之外，训练配方见 [FP8/FP4 训练配方与工程实现](unit:sys.hw.precision.training)，误差与验证见 [块缩放数值稳定性与验证](unit:sys.hw.precision.numerics)，成本与缩放律见 [精度感知缩放律与成本权衡](unit:sys.hw.precision.scaling)；GPTQ/AWQ、SmoothQuant、KV 量化属于 [量化与压缩](topic:sys.inf.quant)，本单元不重复。

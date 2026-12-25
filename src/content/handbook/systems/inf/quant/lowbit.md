---
uid: sys.inf.quant.lowbit
kind: unit
title: FP4、NVFP4 与 W4A8 系统协同
description: 从 E2M1 块缩放与 W4A8KV4 出发，推导微缩放位宽、融合反量化与指令预算，比较 QServe、TensorBridge、Hopper 4-bit KV 与 Blackwell NVFP4，并给出跨代回退与评估方法。
order: 5
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

4-bit 权重在低 batch decode 能省带宽，但大 batch 云服务常计算受限：W4A16 仍把权重反量化到 FP16 送 Tensor Core，激活与 KV 也未压缩。QServe 指出既有 INT4 量化主要加速低 batch 端侧，且朴素反量化在 CUDA core 上可占 20–90% 运行时（[QServe](source:qserve-2024)，预印本，arXiv:2405.04532，2024）。于是出现 **W4A8KV4**：权重 4-bit、激活 8-bit、KV 4-bit，既降字节，又让 GEMM 走 INT8 Tensor Core，并用融合内核压低反量化开销。

硬件格式方面，Blackwell 原生支持 FP4 与微缩放 MXFP4/NVFP4（[Blackwell 架构页](source:blackwell-blog)，官方架构页，2026），Hopper 没有 FP4 Tensor Core（[Hopper 架构一文](source:hopper-blog)，工程博客，2022）。TensorBridge 在 Hopper 上把 NVFP4 权重桥接到 FP8 Tensor Core（[TensorBridge](source:tensorbridge-2026)，会议论文，ATC 2026）；另一篇预印本说明 Hopper 4-bit KV 未必比 FP8 快，瓶颈是反量化指令数（[Hopper 4-bit KV](source:fp4-kv-hopper-2026)，预印本，2026）。

学完本单元，你应能：

1. 写出 E2M1、MXFP4/NVFP4 块缩放与有效位宽，手算 7B 权重/KV 体积、压缩率、算术强度与指令预算。
2. 解释 W4A8KV4 比特分配、QServe 渐进分组量化与 SmoothAttention，推导融合反量化与指令预算。
3. 解释 Blackwell 原生 FP4 与 Hopper 无 FP4 Tensor Core 的差异，以及 TensorBridge 与 Hopper 4-bit KV 内核的条件化收益。
4. 比较 W4A16、W8A8、W4A8KV4、NVFP4 与 FP8，设计跨硬件回退，并说明低比特 KV 与驱逐的联合评估，识别五类以上误区。

## 先修与直觉

先读 [数值格式、舍入与硬件支持](unit:sys.hw.precision.formats) 的 E2M1、MX/NVFP4 块缩放，再看 [FP8、KV Cache 量化与混合精度](unit:sys.inf.quant.fp8kv) 的 FP8/KIVI 与 KV 字节模型；硬件代际与内核见 [Hopper/Blackwell 代际与异步执行](unit:sys.hw.gpu.generations) 与 [Decode 注意力、KV 布局与生成内核](unit:sys.hw.kernels.decode)。

直觉上，4-bit 存储便宜，但算术单元按 8/16-bit 工作：**权重从 HBM 搬进来后，还要在片上解包、乘 scale、拼成 Tensor Core 操作数**。若反量化写回 HBM，4-bit 带宽收益消失；若解包占太多 CUDA core 指令，decode 会先被指令发射卡住。块缩放像“每 16/32 个数共用一把尺子的档位”：块越小越准，但元数据与解包指令越多；硬件代际决定是否有原生 FP4 乘法器，Hopper 没有，只能桥接 FP8/FP16 或用指令数受控的 4-bit KV 内核。

## 定义、符号与假设

**E2M1 与块缩放**：$\mathcal{Q}_{\mathrm{E2M1}}=\{0,\pm0.5,\pm1,\pm1.5,\pm2,\pm3,\pm4,\pm6\}$，最大有限值 6、最小非正规值 0.5，动态范围仅约 $\log_2(6/0.5)\approx3.6$ 位，因此必须分块缩放：

$$
\hat x_i = S_{\text{tensor}}\cdot s_b\cdot q_i,\quad b=\lfloor i/K_b\rfloor,\qquad
b_{\text{eff}} = 4+\frac{b_s}{K_b}+\frac{b_t}{N},
$$

其中 $S_{\text{tensor}}$ 为可选每张量二级缩放，$b_s$ 为块缩放位宽，$N$ 为张量元素数。

| 格式 | 元素 | 块大小 $K_b$ | 块缩放 | 二级缩放 | 有效位宽 | 典型硬件 |
| --- | --- | ---: | --- | --- | ---: | --- |
| MXFP4 | E2M1 | 32 | E8M0（8 bit） | 无 | 4.25 | Blackwell 等支持 MX 的硬件 |
| NVFP4 | E2M1 | 16 | E4M3（8 bit） | 每张量 FP32 | 4.5 | Blackwell 原生 |

**W4A8KV4**：W4 为 4-bit 权重（group 128，含 scale/zero），A8 为 INT8 激活，KV4 为 4-bit KV。QServe 含渐进分组量化（先以 per-channel FP16 scale 量化到 8-bit，保护范围 $[-119,119]$，再量化到 4-bit，使 GEMM 走 INT8 Tensor Core）、SmoothAttention（把激活量化难点从 K 转向不被量化的 query）、计算感知权重重排与寄存器级并行；KV4 注意力用融合内核把字节收益变成吞吐。

**硬件代际**：Ampere 以 FP16/BF16/TF32/INT8 为主；Hopper 原生 FP8（E4M3/E5M2），无 FP4 Tensor Core；Blackwell 原生 FP4/MXFP4/NVFP4 与微缩放，PTX ISA 提供 `mxf8f6f4`、`mxf4`、`mxf4nvf4` 块缩放 MMA、FP32 累加（[PTX ISA](source:ptx-isa)，官方文档，2026）。**TensorBridge** 是 Hopper 上的 NVFP4A8 路径：在寄存器级用 FPMA 把 E2M1×E4M3 缩放转为整数移位加，构造 FP8 WGMMA 操作数，不离线转 FP8 也不物化权重。

**假设与边界**：本单元讨论推理期 4-bit 权重/激活/KV 的系统协同；数值格式见 [低精度数值格式与训练数值](topic:sys.hw.precision)，KV 驱逐/分层见 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)，引擎集成见 [推理引擎架构](topic:sys.inf.engine)。2026 年预印本/会议结果均按具体 GPU、模型与形状理解。

## 推导与机制：块缩放、W4A8KV4 与反量化预算

### 1. 块缩放的必要性与块大小取舍

E2M1 只有 3.6 位动态范围，整张量一个 scale 会把小权重压成 0 或浪费档位。块缩放按 $K_b=16$ 或 32 分块、每块独立 scale，块内最大幅度映射到 6 附近。块越小误差越小，但每元素元数据为 $8/K_b$（块 16 加 0.5 bit，块 32 加 0.25 bit），且受指令布局与对齐约束。KV 上，NVFP4 每 16 值占 8 B 数据 + 1 B 块缩放 = 9 B，为 FP8 的 0.5625、BF16 的 0.28125，约 3.56× token 容量。

### 2. W4A8 的融合反量化与 Roofline

朴素 W4A8 GEMM 若把解包后的 8-bit 权重写回 HBM，流量从 4-bit 变回 8-bit；因此必须**内核融合**：在寄存器/共享内存完成解包与缩放，直接喂 MMA。QServe 的保护范围 $[-119,119]$ 使 8-bit 中间值到 4-bit 的转换与反量化可寄存器级并行。decode 每步算术强度约为

$$
AI=\frac{2N B}{M_W+ B\cdot M_{KV}}\ \text{FLOP/Byte},
$$

$N$ 为激活参数量、$B$ 为 batch、$M_W$ 为权重字节、$M_{KV}$ 为每请求 KV 字节。decode 通常低于 Roofline 拐点，是访存受限：降低 $M_W$、$M_{KV}$ 直接提速，但反量化指令不能成为瓶颈。prefill 大 batch 时 $AI$ 上升为计算受限，W4A8 用 INT8 Tensor Core（标称吞吐约 FP16 的 2 倍），W4A16 仍用 FP16 Tensor Core；QServe 分析 W4A4 因精度与反量化开销不划算，约 $m>78$ 才显理论 GEMM 优势（[QServe](source:qserve-2024)，预印本，2024）。

### 3. 指令预算：Hopper 上 4-bit KV 为何未必更快

Hopper 4-bit KV 预印本给出模型：满带宽下 H200 每字节约发射 7 条线程指令（[Hopper 4-bit KV](source:fp4-kv-hopper-2026)，预印本，2026）；4-bit 元素 0.5 B，即每元素预算约 3.5 条。若内核执行量达预算 2–6 倍（论文称 vLLM 4-bit KV 内核如此），就指令受限，慢于每字节 1 B、解码更简单的 FP8 内核。论文把指令压到预算附近并重叠后，4-bit KV 内核在 11 个形状上比最快 FP8 内核快 1.10–1.48×；因 E2M1 值均精确是 E4M3 值，可直接用 FP8 Tensor Core，把块缩放重排为每 32 维一个 scale 后优势达 1.22–1.76×。论文排除相对 BF16 损失超 3.5 点的配置（五模型），并报告 120K token 时损失约 15 点，与 vLLM 默认 FP8 相当（条件化结果）。

### 4. TensorBridge：无 FP4 Tensor Core 时的桥接

NVFP4 权重是 E2M1 + E4M3 块缩放 + 每张量 FP32 scale，Hopper 无原生 NVFP4 Tensor Core。反量化到 FP16/BF16 会失去 FP8 Tensor Core；离线转 FP8 令权重流量翻倍、转整数 W4A8 放弃 NVFP4 精度；TensorBridge 的 NVFP4A8 则保持 4-bit 读取，寄存器级把 E2M1×E4M3 缩放转为 FP8 兼容操作数（FPMA 实现整数移位加，避开 Hopper CUDA core 缺 FP8 乘法器），再交 FP8 WGMMA。论文报告平均零样本 71.98%，比 BF16 低 0.28 点、比 W4A8 高 0.59 点；相对 vLLM CUTLASS W4A8 几何平均 1.15×、相对 NVFP4A16 Marlin 2.62×（[TensorBridge](source:tensorbridge-2026)，会议论文，ATC 2026；依赖 benchmark 与内核）。

### 5. 低比特 KV 的离群值与联合评估

低比特 KV 误差来源与权重不同：K 有通道离群与 RoPE 影响，V 有 token 级分布。KIVI 对 K 按通道、V 按 token、分组加残差（[KIVI](source:kivi)，同行评议，ICML 2024）；KVQuant 用 per-channel key、pre-RoPE、非均匀格式与稠密-稀疏离群值，报告 3-bit 困惑度退化 <0.1（[KVQuant](source:kvquant-2024)，同行评议，NeurIPS 2024）；SqueezeLLM 用敏感度非均匀量化与稠密-稀疏分解保留离群/敏感权重（[SqueezeLLM](source:squeezellm-2023)，同行评议，ICML 2024）。低比特 KV 常与驱逐/稀疏/分层组合：驱逐改参与 token 集合、量化改数值，误差可能叠加，须联合评估。

## 算法流程、复杂度与伪代码

```text
输入: 打包 4-bit 权重 Wq[group g], scale/zero, INT8 激活 X (per-token scale)
输出: 近似 FP16 输出
1 每个 tile: 加载打包 4-bit 权重到寄存器
2 寄存器内解包为 INT8, 乘 group scale/zero (QServe: 8-bit 中间值再 4-bit)
3 加载 INT8 激活与 per-token scale
4 INT8 MMA, INT32 累加
5 epilogue 合并激活/权重 scale, 输出 FP16/BF16
6 KV4 注意力: 读 KV4 tile -> 内核内反量化 -> QK^T -> softmax -> PV
```

复杂度：W4A8 GEMM 计算量仍为普通 GEMM，权重读取为 4-bit + 元数据；每输出 tile 增加 $O(\text{group})$ 次解包/缩放指令，需与 MMA 流水重叠。每步字节上界为权重字节 + $B\times$ 每请求 KV 字节 + 工作区；若 KV4 反量化独立成 kernel，会多一次读+写+读，总量可能超过 FP8，故 QServe/SGLang 用融合注意力。Roofline 判断：访存受限看带宽与指令预算，计算受限看 Tensor Core 吞吐与反量化开销。

## 手算示例：NVFP4 位宽、W4A8KV4 账与指令预算

### 示例 A：块缩放位宽与 7B 权重/ KV

| 表示 | 有效位宽 | 7B 权重 | 相对 FP16 | 32k MHA KV（16 GiB 基线） | 相对 FP16 |
| --- | ---: | ---: | ---: | ---: | ---: |
| FP16 | 16 | 14.00 GB | 1.00× | 16.0 GiB | 1.00× |
| FP8 | 8 | 7.00 GB | 2.00× | 8.0 GiB | 2.00× |
| MXFP4 | 4.25 | 3.72 GB | 3.76× | 4.25 GiB | 3.76× |
| NVFP4 | 4.50 | 3.94 GB | 3.56× | 4.50 GiB | 3.56× |
| 4-bit KV，组 32 + FP16 scale/zero | 5.00 | — | — | 5.0 GiB | 3.20× |
| KIVI 2-bit，组 32 | 3.00 | — | — | 3.0 GiB | 5.33× |

计算：MXFP4 体积 $7\times10^9\times4.25/8=3.72$ GB，$14/3.72=3.76$；NVFP4 $7\times10^9\times4.5/8=3.94$ GB，$14/3.94=3.56$。KV 同比例：FP16 32k MHA 为 16 GiB，MXFP4 为 4.25 GiB，NVFP4 为 4.5 GiB；4-bit KV 按组 32 存 FP16 scale/zero 得 5 GiB；KIVI 2-bit 加 1 bit 元数据得 3 GiB。未计嵌入层、激活、对齐与工作区。

### 示例 B：W4A8KV4 的 7B 字节、算术强度与 prefill

7B、32k、batch=1：W4-g128 权重 3.72 GB，KV4（5 bit/元素）5 GiB=5.37 GB，总 9.09 GB；FP16 权重+KV 为 14+17.18=31.18 GB，字节减少 3.43×。按 HBM 2.0 TB/s，decode 下界从 15.6 ms 降到 4.55 ms，实际还需加反量化与注意力。prefill 2048 token 的 FLOPs $2\times7\times10^9\times2048=28.7$ TFLOP；若 FP16 稠密 312 TFLOPS、INT8 624 TOPS，理想 GEMM 时间 92 ms vs 46 ms（约 2×），反量化与 KV4 注意力会吃掉一部分，因此 QServe 报告的最大吞吐提升低于 2×且依赖模型与硬件。batch 与上下文共同决定降字节与降计算的优先级。

### 示例 C：反量化指令预算

满带宽 H200 每字节约 7 条线程指令；4-bit 元素 0.5 B，每元素预算约 $7\times0.5=3.5$ 条。若内核每元素需 14 条（约 4 倍预算），指令发射先饱和，4-bit 可能慢于 FP8（每元素 1 B，预算约 7 条）。Hopper 4-bit KV 预印本称 vLLM 内核约为预算 2–6 倍，优化到预算附近并重叠后可做到 1.10–1.48× 于最快 FP8 内核（11 个形状，条件化结果）。

## 变体、比较与权衡

| 方案 | 权重/激活/KV | 计算路径 | 硬件前提 | 主要收益与局限 |
| --- | --- | --- | --- | --- |
| W4A16（AWQ/GPTQ） | 4-bit / FP16 / FP16 | 反量化后 FP16 Tensor Core | 支持 4-bit 反量化的 GPU | decode 权重带宽；prefill 不加速，KV 未压缩 |
| W8A8（INT8/FP8） | 8-bit / 8-bit / 可选 FP8 KV | INT8 或 FP8 Tensor Core | 对应内核 | prefill 计算与字节；KV 需另处理 |
| QServe W4A8KV4 | 4-bit / 8-bit / 4-bit | INT4→INT8 融合反量化 + INT8 MMA + KV4 融合注意力 | 支持融合内核的 GPU | 全栈字节与计算；反量化开销、精度与复杂度高 |
| NVFP4/MXFP4 原生（Blackwell） | 4-bit / 8-bit 或 FP16 / 4-bit | 原生块缩放 FP4/FP8 Tensor Core | Blackwell 与微缩放指令 | 存储/算力；Hopper 不可用，精度待验证 |
| TensorBridge（NVFP4→FP8） | NVFP4 权重 / FP8 激活 / 可选 FP8 KV | 寄存器级构造 FP8 操作数 + FP8 WGMMA | Hopper（无 FP4 Tensor Core） | 保留 4-bit 存储与 FP8 计算；转换开销与复杂度 |
| Hopper 4-bit KV 内核 | 权重按原格式 / KV 4-bit | 定制低指令数 KV 内核 + FP8/FP16 计算 | Hopper + 定制内核 | KV 容量与 decode；指令预算敏感 |

| 硬件代际 | 原生低精度计算 | FP4 Tensor Core | 推荐 4-bit 路径 |
| --- | --- | --- | --- |
| Ampere | FP16/BF16/TF32/INT8 | 无 | W4A16 反量化到 FP16 或 INT8 内核；无原生 FP8 |
| Hopper | FP16/BF16/FP8 E4M3/E5M2/INT8 | 无 | FP8/W8A8、W4A16、TensorBridge（NVFP4→FP8）或定制 4-bit KV 内核 |
| Blackwell | FP16/BF16/FP8/FP4、MXFP4/NVFP4 | 有 | 原生 NVFP4/MXFP4 或 W4A8KV4 内核；仍需评估精度与引擎支持 |

选型：先看代际与引擎支持，再看负载（decode/prefill、KV 是否主导），最后看精度预算：W4A16 适合低 batch decode；W8A8/FP8 适合 prefill 与大 batch；W4A8KV4 更激进但需专用内核、校准与验证；Blackwell 优先原生块缩放格式，Hopper 准备 FP8/W4A16 回退、桥接或定制 KV 内核。

## 常见误区、反例与失效条件

1. **4-bit 权重可直接调用 INT4 Tensor Core。** 多数 GPU 上权重仅 4-bit 存储，GEMM 在 INT8/FP16/FP8 Tensor Core 执行，需片上反量化；QServe 指出朴素反量化可占 20–90% 运行时，故需渐进量化与寄存器级并行。
2. **Hopper 也能用 FP4 Tensor Core。** Hopper 支持 FP8 但无 FP4 Tensor Core（[Hopper 架构一文](source:hopper-blog)，工程博客，2022）；Blackwell 才原生支持 FP4/MXFP4/NVFP4（[Blackwell 架构页](source:blackwell-blog)，官方架构页，2026）。Hopper 需 W4A16/FP8、TensorBridge 或定制 4-bit KV 内核。
3. **块越小越好，元数据不重要。** 块 32→16 使每元素从 4.25 升到 4.5 bit（7B 权重多约 0.22 GB），还增加 scale 与解包指令，且受布局约束；需在目标内核测精度与吞吐。
4. **4-bit KV 一定比 FP8 快。** 若指令超每字节预算（约 7 条/Byte，4-bit 约 3.5 条/元素），4-bit KV 会慢于 FP8；仅优化到预算附近才有 1.10–1.48× 的条件化优势，且 120K token 相对 BF16 可损失约 15 点。
5. **W4A8KV4 无损，且可随意叠加驱逐、跨代通吃。** 它同时量化激活，需 SmoothAttention、渐进量化与校准；与 KV 驱逐/稀疏叠加时误差可能累积（相关调度属 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)）；格式、内核与引擎支持随代际/版本变化，需回退并按模型/任务测损失。

**失效条件**：格式/内核不支持或反量化不融合；指令预算耗尽；布局不匹配；KV 离群值/长上下文精度崩溃；激活与权重误差叠加；缺少 4-bit KV 后端；校准集不代表部署分布。

## 2024 年后的前沿与开放问题

2024 年 QServe（[QServe](source:qserve-2024)，预印本，arXiv:2405.04532，2024）提出 W4A8KV4 的算法—内核—系统协同，并报告相对 TensorRT-LLM 的吞吐提升（Llama-3-8B 在 A100/L40S 上 1.2×/1.4×，Qwen1.5-72B 为 2.4×/3.5×），数字依赖模型、GPU 与配置。KIVI（[KIVI](source:kivi)，同行评议，ICML 2024）、KVQuant（[KVQuant](source:kvquant-2024)，同行评议，NeurIPS 2024）与 SqueezeLLM（[SqueezeLLM](source:squeezellm-2023)，同行评议，ICML 2024）分别从 K/V 轴、per-channel/pre-RoPE、稠密-稀疏与敏感度非均匀量化处理离群值。

2026 年进展围绕代际与内核：Blackwell 原生 FP4/MXFP4/NVFP4 与块缩放 MMA（[Blackwell 架构页](source:blackwell-blog)，官方架构页，2026；[PTX ISA](source:ptx-isa)，官方文档，2026）；SGLang 将 FP8、实验性 NVFP4/fp4_mx_block16 与 Ascend NPU INT8 KV 做成引擎选项（[量化 KV 文档](source:sglang-quantized-kv-doc)，官方文档，2025），并发布 NVFP4 KV 的 9 Byte/16 值封装与任务相关精度评测（[NVFP4 KV 博客](source:sglang-nvfp4-kv-blog)，官方博客，2026）；TensorBridge 在 Hopper 上桥接 NVFP4→FP8；Hopper 4-bit KV 预印本分析指令预算并给出条件化结果。

开放问题：最优比特分配/块大小/缩放格式；Hopper 桥接与 Blackwell 原生 FP4 的取舍；百万 token/Agent 长会话的统一评估；量化与驱逐/分层、投机解码、MoE 的联合设计；跨硬件能力检测与回退。

## 自测与面试追问

**1. E2M1 有哪些可表示值？MXFP4、NVFP4 有效位宽与 7B 权重体积/压缩比？** E2M1 为 $\{0,\pm0.5,\pm1,\pm1.5,\pm2,\pm3,\pm4,\pm6\}$，动态范围约 3.6 位。MXFP4 块 32 + E8M0：$4+8/32=4.25$ bit，3.72 GB，3.76×；NVFP4 块 16 + E4M3 + FP32 张量 scale：$4+8/16=4.5$ bit，3.94 GB，3.56×；均低于裸 4-bit 的 4×。

**2. 为什么 W4A8KV4 强调融合反量化？Hopper 上 4-bit KV 为什么可能比 FP8 慢？** 解包后写回 HBM 会把流量从 4-bit 变回 8-bit，故须在寄存器/共享内存解包、乘 scale 后直接送 MMA，并减少 CUDA core 指令；KV 反量化须融进注意力内核。Hopper 无 FP4 Tensor Core，4-bit KV 若每字节指令超发射预算（约 7 条/Byte，4-bit 约 3.5 条/元素）就指令受限，反而不如 FP8；只有降到预算附近并重叠加载才有条件化优势。

**3. 集群同时有 Hopper 与 Blackwell，如何部署 NVFP4/W4A8 并回退？** 以高精度/FP8 checkpoint 为基线：Blackwell 优先原生 NVFP4/MXFP4 或 W4A8KV4 内核；Hopper 用 W4A16/FP8、TensorBridge 或定制 4-bit KV 内核；运行时检测架构/内核支持并准备对应 checkpoint。按模型/任务测 PPL、下游基准、长上下文检索与生成质量并记录损失；低比特 KV 与驱逐/分层联合评估，设回退 FP8/W8A8/W4A16 阈值。

## 参考资料

- [QServe: W4A8KV4 Quantization and System Co-design for Efficient LLM Serving](source:qserve-2024)：预印本，arXiv:2405.04532，2024。
- [TensorBridge: Bridging Microscaled FP4 Weights to FP8 Tensor Cores for LLM Serving](source:tensorbridge-2026)：会议论文，ATC 2026，arXiv:2612.39491。
- [Faster than FP8 Without FP4 Hardware: 4-bit KV-Cache Decoding on Hopper GPUs](source:fp4-kv-hopper-2026)：预印本，arXiv:2611.30027，2026。
- [Accelerating Long-Context and Agentic Inference with NVFP4 KV Cache](source:sglang-nvfp4-kv-blog)：官方博客，LMSYS/SGLang，2026。
- [KIVI: A Tuning-Free Asymmetric 2bit Quantization for KV Cache](source:kivi)：同行评议，ICML 2024。

## 覆盖检查与边界

本单元覆盖简报五点：① W4A8KV4 需融合反量化，权重/激活/KV 比特分配共同决定精度（渐进分组量化、SmoothAttention、寄存器级反量化与字节/指令账）；② NVFP4/MXFP4 为 Blackwell 原生，Hopper 无 FP4 Tensor Core（硬件矩阵、TensorBridge 与回退）；③ 微缩放组大小/缩放因子决定精度/开销，TensorBridge 把 FP4 权重桥接到 FP8 Tensor Core；④ 低比特 KV 需处理离群值与精度退化，并与 KV 量化/驱逐联合评估；⑤ 跨代际需回退并按模型/任务测精度损失。

边界：E2M1、E4M3/E5M2、块缩放、舍入与训练数值归 [低精度数值格式与训练数值](topic:sys.hw.precision)，本单元只引用其结论；KV 驱逐、稀疏、分层与生命周期归 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)，本单元只讨论低比特 KV 的精度与内核；引擎集成与融合 attention 后端归 [推理引擎架构](topic:sys.inf.engine)；W4A16、W8A8、FP8/KV 基础见 [后训练量化与 GPTQ](unit:sys.inf.quant.ptq)、[激活感知权重量化（AWQ）](unit:sys.inf.quant.awq)、[SmoothQuant 与 W8A8](unit:sys.inf.quant.smooth) 与 [FP8、KV Cache 量化与混合精度](unit:sys.inf.quant.fp8kv)，不重复推导。


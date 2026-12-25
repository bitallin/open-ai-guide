---
uid: sys.hw.accelerators.tpu
kind: unit
title: TPU 与脉动阵列
description: 从 TPUv1 的 256×256 脉动阵列与软件管理片上缓冲出发，推导脉动数据流、bfloat16 与 SparseCore 的取舍，并比较 TPU v4–v7 与 Trainium、LPU、wafer-scale 等专用加速器路线。
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

2015 年 Google 把一款名为 TPU 的专用 ASIC 投入数据中心做推理。2017 年的 ISCA 论文报告：在覆盖当时数据中心 95% 推理需求的 MLP、CNN 与 LSTM 负载上，它平均比同期 Haswell CPU 与 K80 GPU 快 15–30 倍，TOPS/W 高 30–80 倍；而这颗芯片没有 GPU 的硬件缓存、乱序执行与多线程，只有 256×256 的 8 位矩阵乘单元、28 MiB 软件管理的片上存储和 8 GiB DDR3（[Jouppi et al., 2017](source:tpu-original)）。一个自然的问题是：**去掉通用性为什么反而更快？**

答案不在“MAC 更多”这一句里。矩阵乘与卷积的访问模式在编译期就确定：哪个权重在第几拍进入哪个乘加器可以提前排好。TPU 用规则的脉动数据流和编译器显式管理的片上缓冲，替代缓存命中率与线程调度这些运行期不确定性；代价是它只擅长形状规则、访存可预测的稠密运算。本单元回答：脉动阵列如何降低访存；TPUv1 为什么用软件管理缓冲；bfloat16 为何影响训练；TPUv4 的 OCS 与 SparseCore 各自解决什么；TPU v5e/v5p、Trillium、Ironwood 与 Trainium、LPU、wafer-scale、SN40L 如何分化。

学完本单元，你应能：

1. 用“阵列尺寸 × 2 × 频率”复算 TPUv1 的 92 TOPS 峰值，并说明其精度与稠密口径。
2. 画出 weight-stationary 脉动阵列的激活、权重与部分和流向，说明每个从片上缓冲读出的元素被复用多少次。
3. 写出 bfloat16 的符号、指数与尾数位，推导相对精度上界与动态范围，并解释为什么训练需要 FP32 累加。
4. 解释 3D 环面的对角带宽如何随芯片数缩放，以及 OCS 在故障绕行和拓扑重配中的作用与边界。
5. 对稠密矩阵乘、嵌入查表、动态 shape 等负载判断 TPU、GPU 与新型加速器谁更合适，并指出规格口径陷阱。

## 先修与直觉

读本单元前应掌握 [GPU 架构与性能模型](topic:sys.hw.gpu) 中的 SIMT 执行、[寄存器、共享内存与 HBM 层次](unit:sys.hw.gpu.memory) 与 [Roofline 与算术强度](unit:sys.hw.gpu.roofline)，并了解 [计算机网络](topic:fnd.eng.networks) 的拓扑与带宽概念。TPU 的软件栈由 XLA 编译驱动，编译器细节见 [XLA 与静态编译](unit:sys.hw.compilers.xla)，本单元只从硬件数据流角度说明为什么必须静态编译。

直觉上把脉动阵列想成一条**装配线**：每个处理单元（processing element, PE）是一个固定工位，权重是挂在工位上的模具，激活是传送带上的工件；工件每经过一个工位就被乘加一次，部分和沿另一方向流向下一站。28 MiB 的统一缓冲（Unified Buffer, UB）是车间料架，编译器是排产员，提前把上料与换模排成时间表，因此不需要硬件缓存这位“现场调度员”。脉动（systolic）一词强调数据按固定节拍逐级推进，而不是广播到所有乘加器。

直觉有三个边界。第一，脉动阵列擅长规则稠密矩阵乘与卷积；稀疏嵌入查表和逐元素控制流需 SparseCore 或其他机制。第二，片上缓冲装不下整张嵌入表：28 MiB 相对现代嵌入表小两个数量级，“片上”只意味着块级驻留。第三，无缓存的确定性只在形状静态、整图可编译时成立；动态形状或数据相关控制流会迫使重编译或降低利用率。

## 严格定义、符号与假设

**定义（脉动阵列）**：$p\times q$ 的 PE 网格，每个 PE 每拍执行一次乘加，数据在相邻 PE 间按固定方向与节拍传递。本单元以 $p=q=256$ 的 8 位整数阵列为例，共 65,536 个乘加器。

**定义（weight-stationary 数据流）**：计算 $C=AB$ 时，先把权重块 $B$ 预装进 PE 并与其绑定，让激活块 $A$ 沿行方向流入；部分和在 PE 本地累加后从另一方向流出。权重在整块计算期间不离开 PE，故称“权重驻留”；另有 output-stationary 与 row-stationary 等数据流。

**定义（统一缓冲与确定性执行）**：统一缓冲是软件显式管理的片上 SRAM，没有硬件缓存标签、替换策略与一致性协议；编译器负责按块搬入搬出并安排双缓冲。确定性执行指给定相同指令与输入，执行周期可预测，没有缓存缺失或乱序执行导致的抖动。

| 项目 | TPUv1 规格 | 口径与说明 |
| --- | --- | --- |
| 矩阵乘单元 | 256×256 个 8 位 MAC，共 65,536 个 | 8 位整数，不支持浮点训练 |
| 峰值算力 | 92 TOPS（int8） | $2\times65{,}536\times0.7\ \text{GHz}$ 的推导值；稠密、整数口径 |
| 主频 | 约 0.7 GHz | 论文给出的设计频率 |
| 片上存储 | 28 MiB，软件管理 | 统一缓冲与累加器的合计；不是硬件缓存 |
| 片外存储 | 8 GiB DDR3 | 权重与激活按块经片上缓冲进入阵列 |
| 部署与收益 | 2015 年起；平均快 15–30 倍、TOPS/W 高 30–80 倍 | 对比同期 Haswell CPU 与 K80 GPU 的特定推理负载，不含训练 |

**假设与适用条件**：92 TOPS 是峰值上界，假设阵列满载、数据供给无停顿、无流水填充与排空损失；不能与 GPU 的 FP16/BF16 TFLOPS 直接比较。TPUv4 论文的系统级数字也有明确对象：4,096 芯片超算相对 TPUv3 每芯片快 2.1 倍、每瓦性能高 2.7 倍；相对同规模 A100 系统快 1.2–1.7 倍、功耗低 1.3–1.9 倍；OCS 占成本低于 5%、功耗低于 3%；SparseCore 以约 5% 面积与功耗带来嵌入负载 5–7 倍加速（[Jouppi et al., 2023](source:tpu-v4)）。这些是特定配置下的测量，不是对厂商硬件的普遍排序。

## 数据通路、脉动阵列与片上缓冲机制

### 峰值、复用与流水填充

设阵列规模 $p\times q$、频率 $f$，每个 PE 每拍完成一次乘加（乘法加加法记 2 次运算），则峰值吞吐为

$$
P_{\text{peak}} = 2\,p\,q\,f .
$$

代入 $p=q=256$、$f=0.7\ \text{GHz}$ 得 $P_{\text{peak}}=2\times256\times256\times0.7\times10^9\approx9.18\times10^{13}$ ops/s，即论文摘要中的 92 TOPS。

对 $C=AB$、$A\in\mathbb{R}^{M\times K}$、$B\in\mathbb{R}^{K\times N}$，完整计算需 $MKN$ 次乘加。按 $p\times q$ 分块后，一个权重元素在阵列内被 $p$ 个激活行复用，一个激活元素被 $q$ 个权重复用。于是从片上缓冲读入一个 8 位元素所能支撑的乘加从 1 次提升到约 $\min(p,q)$ 次，分块把访存/计算比从 $O(1)$ 压到 $O(1/\min(p,q))$。也因此，**分块大小与 K 维度是否足够大**决定阵列利用率。

阵列并非“一装就满”。流水先填充再排空：第一组结果在约 $p+q$ 拍后出现，之后稳态每拍输出一个块内结果。$K$ 太小时填充与排空占主导；编译时常把多个小矩阵拼成更大的 K，或把多层/多头批处理进同一个 GEMM，这与 [XLA 与静态编译](unit:sys.hw.compilers.xla) 的整图融合互为因果。

### 为什么用软件管理的统一缓冲

TPUv1 论文把确定性执行与 99 分位响应时间联系起来：CPU/GPU 的缓存、乱序执行与多线程提升平均吞吐，却让单次请求延迟随缓存未命中而抖动，而服务更在意长尾。矩阵乘的访问模式在编译期已知，编译器可精确安排每块的加载、计算与写回，并用双缓冲把“下一块加载”与“当前块计算”重叠；没有缓存标签与替换逻辑，片上 SRAM 更简单省电，每周期有效带宽也更高。

代价是**编译器承担全部正确性与性能责任**。XLA 需要静态形状、布局与分块；运行时形状变化、数据相关控制流与不规则稀疏，会让编译器为每个形状重编译，或退回通用实现与 host 端。GPU 的 CUDA/Triton 把线程映射与共享内存交给程序员和运行时，对动态负载更宽容；TPU 则把“模型能否静态化”变成性能前提。两条路线在 [GPU 编程与算子](topic:sys.hw.kernels) 与 [计算图与编译器](topic:sys.hw.compilers) 展开。

```text
输入: C[M×N], A[M×K], B[K×N], 阵列 p×q, 片上缓冲 UB 容量 U
输出: C 的数值结果；峰值利用率估算
1  for i in 0..M/p−1:                      # 输出行块
2      for j in 0..N/q−1:                  # 输出列块
3          初始化 C_tile[p×q] 的累加器为 0
4          for k_blk in 0..K/k_tile−1:     # K 分块，k_tile 受 U 限制
5              if 首次进入 k_blk: 预装 B 块到各 PE（weight-stationary）
6              双缓冲: 预取下一块 A/B 到 UB 的另一半
7              阵列接收 A 块并沿行推进；部分和沿列推进 p+q−1 拍
8              累加结果写回 C_tile
9          写回 C[i*p.., j*q..]
复杂度: 乘加 O(MNK/pq) 拍；片上搬运 O(MKN/pq × 1/min(p,q))；
        填充开销 O((M/p)(N/q)(p+q)) 拍，要求 K 足够大以摊销
```

### bfloat16 的位格式与动态范围

TPUv2 起引入 bfloat16 用于训练。它的结构是 **1 位符号 + 8 位指数 + 7 位尾数**；对照 FP16（1+5+10）与 FP32（1+8+23），bfloat16 保留 FP32 的指数位宽，只截短尾数。对规格化数 $x=1.m\times2^{e}$，相邻可表示数间隔为

$$
\operatorname{ulp}(x)=2^{\,e-m},\qquad
\frac{\lvert \Delta x\rvert}{\lvert x\rvert}\le 2^{-(m+1)},
$$

$m$ 为尾数位数。代入 $m=7$、$10$、$23$，相对舍入误差上界分别为 $2^{-8}\approx0.39\%$、$2^{-11}\approx0.049\%$、$2^{-24}\approx6.0\times10^{-8}$。bfloat16 精度约为 FP16 的 $1/8$，但动态范围与 FP32 几乎相同（最大约 $3.4\times10^{38}$，最小正规格化数约 $1.2\times10^{-38}$）；FP16 最大 65,504，最小正规格化数约 $6.1\times10^{-5}$。所以 FP16 需要 loss scaling 防止梯度下溢/激活上溢，bfloat16 通常不需要；但 bfloat16 单次乘加误差大，矩阵乘应用 FP32 累加，优化器与主权重保留 FP32 副本。数值量级剧烈变化时 bfloat16 更稳，数值集中、要求高分辨率时 FP16/FP8 更细。

### TPUv4 的 3D 环面、OCS 与 SparseCore

TPUv4 的片间互联（ICI）采用 3D 环面：芯片按 $n_x\times n_y\times n_z$ 排列，每个维度首尾相接，每颗芯片最多 6 个 ICI 邻居。4,096 颗芯片正好是 $16^3$。沿某一维度把立方环面切成两半，穿过切面的链路有 $2n_yn_z$ 条；对 $n^3$ 个芯片即 $2n^{2/3}$ 条，记单链路单向带宽 $b$，则

$$
B_{\text{bisect}} \approx 2\,n^{2/3}\,b .
$$

对 $n=4096$，$n^{2/3}=256$，切面约有 512 条链路。环面的对角带宽随芯片数增长慢于同端口数的胖树，因此适合流量以局部邻居通信为主、通信模式可预测的负载；跨半机群的 AllReduce 更依赖长跳与路由。

光电路交换机（optical circuit switch, OCS）接在部分 ICI 光链路两端，通过重配光路改变芯片间连接。TPUv4 论文报告 OCS 可动态重配拓扑以改善规模、可用性、利用率与性能，用户也可选扭曲 3D 环面；OCS 及光器件占系统成本不到 5%、功耗不到 3%。三个边界要记清：**它是电路交换而非分组交换**，不逐包路由，重配粗粒度且需与调度配合；**它不替代全部互联**，只接入需重配的部分 ICI 链路（每芯片经 OCS 的链路数与重配时延以论文和规格为准）；**它主要解决可用性与拓扑匹配**，坏芯片/链路可重配绕行，不同作业可拼成独立环面。做一致性检查：TPUv4 单芯片相对 TPUv3 快 2.1 倍，超算规模 4 倍（1,024→4,096），乘积约 8.4 倍；论文报告超算整体约快 10 倍，其余来自更大系统下的互联与并行效率。

嵌入查表则是另一类访问模式：词表极大、每次只取少数几行，访问不规则且内存受限。把这种 gather/scatter 交给脉动阵列会让绝大多数 MAC 空转并打乱静态流水。TPUv4 每颗芯片加入 SparseCore（论文称 dataflow processor），专门处理嵌入的索引、收集、归约与写回，与稠密矩阵单元解耦；论文报告它用约 5% 的芯片面积与功耗换来嵌入类模型 5–7 倍加速。规律是**按访问模式分工**；代价是通用稀疏注意力、动态路由或不规则图计算仍需别的机制或回退。

## 手算示例：峰值、矩阵分块与 bfloat16

**算例 1：峰值与一个 GEMM 的理想时间。** 取 $p=q=256$、$f=0.7\ \text{GHz}$，$P_{\text{peak}}\approx9.175\times10^{13}$ ops/s。对 $1024^3$ 的 int8 GEMM，乘加 $1024^3=1.074\times10^9$ 次，运算量 $2.147\times10^9$ ops。按 256×256 输出分块，$M$、$N$ 各 4 块；K 也按 256 分 4 段，共 $4\times4\times4=64$ 个 $256^3$ 块。每块需 $256^3/65{,}536=256$ 个阵列周期，忽略填充总周期 $64\times256=16{,}384$，在 0.7 GHz 下

$$
t=\frac{16{,}384}{0.7\times10^9\ \text{s}^{-1}}\approx2.34\times10^{-5}\ \text{s}=23.4\ \mu\text{s},
$$

与按峰值计算 $2.147\times10^9/9.175\times10^{13}\approx23.4\ \mu\text{s}$ 一致。计入约 $p+q$ 拍的填充/排空（一次约 510 拍）与片上搬运后，实际会长于这个下界；差距正是“峰值利用率”问题。

**算例 2：bfloat16 在 1 附近的间隔。** 对 $[1,2)$，bfloat16 的 ulp 为 $2^{-7}=0.0078125$，FP16 为 $2^{-10}=0.0009765625$，FP32 为 $2^{-23}\approx1.192\times10^{-7}$。要表示 $1.001$，bfloat16 相对误差约 $0.1\%$（舍入到 $1.0$）或 $0.68\%$（舍入到 $1.0078125$）；FP16 相对误差约 $0.0023\%$。另一方面，梯度为 $10^{-6}$ 时 FP16 已低于最小正规格化数 $6.1\times10^{-5}$，会进入非规格化区甚至下溢；bfloat16 直到约 $10^{-38}$ 仍规格化。训练怕范围不足，尾数损失可由 FP32 累加与主权重缓解。

**算例 3：为什么嵌入表不能靠片上缓冲。** 词表 128,000、隐藏维 4,096、bfloat16 的单表为 $128{,}000\times4{,}096\times2=1{,}048{,}576{,}000$ 字节（约 0.977 GiB）；统一缓冲 28 MiB $=29{,}360{,}128$ 字节，前者约为后者的

$$
\frac{1{,}048{,}576{,}000}{29{,}360{,}128}\approx35.7\ \text{倍}.
$$

每个 token 取一行 8,192 字节；256 token 的 batch 每层取 2 MiB，32 层各取一次约 64 MiB。这些读取随机分散在 1 GiB 表里，硬件缓存命中率低，正是 SparseCore 与 HBM 带宽面对的工作负载。

## 变体、代际与谱系对比

### TPU 代际与关键规格

| 代际（时间） | 数据通路与特性 | 可核规格与口径 | 来源与状态 |
| --- | --- | --- | --- |
| TPUv1（2015 部署，2017 论文） | 256×256 8 位脉动阵列；28 MiB 软件管理片上存储；确定性执行；仅推理 | 92 TOPS int8 峰值；论文报告快 15–30 倍、TOPS/W 高 30–80 倍 | [Jouppi et al., 2017](source:tpu-original)（ISCA 2017，同行评议） |
| TPUv2 / TPUv3（2017–2018） | 引入 bfloat16 支持训练；增加 HBM；TPUv3 液冷 | 不列未核实的具体芯片数字 | [AI 硬件加速器综述](source:ai-hw-survey-2026)（综述） |
| TPUv4（2020 部署，2023 论文） | 3D 环面 ICI + OCS 重配；每芯片含 SparseCore；bfloat16 | 4,096 芯片超算；相对 TPUv3 每芯片 2.1 倍、每瓦 2.7 倍；OCS 成本 <5%、功耗 <3%；SparseCore 嵌入加速 5–7 倍、占约 5% 面积与功耗 | [Jouppi et al., 2023](source:tpu-v4)（ISCA 2023，同行评议） |
| TPUv5e / TPUv5p（2023） | 效率型（e）与性能型（p）分档，延续 ICI 环面与静态编译 | 具体峰值、HBM 与 ICI 带宽待核验 | 公开资料；不引用未核实数字 |
| Trillium（TPU v6e，2024） | 效率型 TPU，面向训练与推理，延续 ICI | 由 Ironwood 博客倍数反推：HBM 约 32 GB、HBM 带宽约 1.64 TB/s、ICI 约 0.8 TB/s；反推值待核验 | [Ironwood 官方博客](source:ironwood-blog) 的相对倍数 |
| Ironwood（TPU v7，2025） | 面向推理时代；9,216 颗液冷芯片的 pod；增强 SparseCore；低延迟 ICI | 每芯片 192 GB HBM、7.37 TB/s、1.2 TB/s 双向 ICI；峰值 4,614 TFLOPs（精度/稀疏口径待核验）；pod 约 42.5 Exaflops、近 10 MW | [Ironwood 官方博客](source:ironwood-blog)（2025） |

Ironwood 的“4,614 TFLOPs/芯片”与“9,216 芯片约 42.5 Exaflops”自洽（$9{,}216\times4{,}614\times10^{12}\approx4.25\times10^{19}$ FLOPS），但博客未写明该峰值的数值精度与是否含稀疏，不能直接与 GPU 的 FP8/FP16 稠密峰值比较。Trillium 数字是由官方倍数反推的衍生值，Trillium 官方博客本次未取得，故标注待核验。路线延续性上，TPUv5e/v5p、Trillium（v6e）与 Ironwood（v7）的官方定位延续 ICI 环面与（在 pod 规模上）OCS 可重配的思路；不过本次可核的 Ironwood 官方博客只明确 ICI 带宽与 pod 规模，未提 OCS，Trillium 官方资料未取得，因此各代 OCS 的具体配置标注待核验，不当作已核规格使用。

### 与 GPU、Trainium 及新型加速器谱系对照

| 路线 | 代表 | 数据通路与存储 | 编程模型 | 优势与取舍 |
| --- | --- | --- | --- | --- |
| 通用 GPU | NVIDIA Hopper/Blackwell | SIMT + Tensor Core；HBM + L2 + 共享内存 + 寄存器；硬件缓存与异步流水 | CUDA、Triton、编译器；支持动态形状与自定义算子 | 生态成熟、负载覆盖广；单卡功耗与面积大，峰值受限于访存与调度 |
| TPU | TPUv4/v5e/v5p/v6e/v7 | 脉动矩阵单元 + 向量单元 + SparseCore；软件管理缓冲 + HBM；ICI 环面 +（部分代际）OCS | XLA 静态编译、SPMD；确定性数据流；Pallas 等块级自定义内核入口（版本与范围以官方文档为准） | 稠密吞吐与能效高、延迟可预测；动态形状、稀疏不规则与自定义算子成本高，依赖编译器 |
| Trainium / Inferentia | AWS Trainium2/3/4、Inferentia | 多计算引擎与专用矩阵单元；HBM/HBM3e；Neuron 软件栈与 NKI 指令级接口 | PyTorch、vLLM、SGLang、Hugging Face、Ray 等前端 + Neuron + NKI | 云上成本与供给可选；Trainium2 官方页列 667 FP16 TFLOPS、96 GB HBM、2.9 TB/s；Trainium3 列 144 GB HBM3e、4.9 TB/s 与 MXFP8（页面“2.52 MXFP8 TFLOPs”疑为 PFLOPS 口径，待核验）；Trainium4 预告相对 Trainium3 10 倍 MXFP4、5 倍 MXFP8、9 倍 BF16、2 倍容量、5 倍带宽 |
| 确定性数据流 | Groq LPU | 编译器主导的确定性数据流；片上 SRAM 替代 HBM | 专用编译器；无 CUDA 式线程 | 延迟低、可预测；片上容量小，模型需分片/流式（具体规格待核验） |
| 晶圆级 | Cerebras wafer-scale | 整片晶圆集成为单加速器，海量核心与片上 SRAM/互联 | 专用编译器映射到晶圆 | 片上容量与带宽极高；良率修复、功耗、散热与编程模型是门槛（具体规格待核验） |
| 可重构数据流 | SambaNova SN40L（RDU） | 可重构数据流单元；三层存储：片上分布式 SRAM、封装内 HBM、封装外 DDR；组合专家（CoE） | 数据流编译 | 论文报告 8-socket 节点在 CoE 场景相对未融合基线 2–13 倍，相对 DGX H100 3.7 倍、相对 DGX A100 6.6 倍，专家切换快 15–31 倍；为论文自测，不外推 |

分歧可归结为三个取舍。**存储层级**：GPU 用硬件缓存 + 显式共享内存 + 高带宽 HBM；TPU 用软件管理缓冲 + HBM；LPU 用 SRAM 换掉 HBM；SN40L 用 SRAM/HBM/DDR 三层。**数据流控制权**：GPU/Triton 把线程与共享内存交给程序员与运行时；TPU/XLA、SN40L 与 LPU 把调度交给编译器——确定性越高、极限能效越好，对动态性的容忍度越低。**拓扑与规模**：TPU 用 ICI 环面与 OCS 把数万芯片组织成 pod；GPU 用 NVLink/NVSwitch 组成 8→72 GPU 的 scale-up 域，再用 InfiniBand/RoCE 横向扩展，详见 [NVLink 与 NVSwitch](unit:sys.hw.accelerators.nvlink) 与 [InfiniBand、RoCE 与 RDMA](unit:sys.hw.accelerators.rdma)。

## 常见误区、反例与失效条件

1. **误区：92 TOPS 是 TPU 在所有算子上的速度。** 它只是 8 位密集矩阵乘峰值；卷积、softmax、LayerNorm 与逐元素操作受向量单元和片上缓冲带宽限制。TPUv1 论文也报告部分应用受内存访问限制、利用率不高；K 小、层浅或形状不齐时，流水填充与排空还会进一步拖累。

2. **误区：没有硬件缓存，所以不依赖存储带宽。** 28 MiB 缓冲只能容纳分块；权重、激活与嵌入表仍在 HBM/DDR。算例 3 的 1 GiB 嵌入表放不进片上缓冲，这正是 SparseCore 存在的理由。把“软件管理”当成“免费”会严重低估带宽需求。

3. **误区：bfloat16 精度低，所以一定不如 FP16。** bfloat16 尾数只有 7 位，单次舍入误差约为 FP16 的 8 倍；但它保留 8 位指数，动态范围大，通常不需要 loss scaling，也更难溢出。训练效果取决于 FP32 累加、主权重与缩放策略；数值集中、要求高分辨率时 FP16 或 FP8 可能更合适。

4. **误区：OCS 能像分组交换机一样逐流重配，可以替代 InfiniBand。** OCS 是光路级电路交换，只接入部分 ICI 链路，重配粒度粗且与调度耦合；它解决环面拓扑的弹性与可用性，不提供逐包路由、拥塞控制与跨数据中心扩展。把它当通用交换机，会在多租户与动态流量下失效。

5. **误区：TPU 只适合推理，或专用加速器一定比 GPU 划算。** TPUv2 起已支持 bfloat16 训练。是否划算取决于负载能否静态编译、硬件利用率、模型覆盖速度、软件生态与采购成本。SN40L 的 3.7 倍是 CoE 推理自测；Trainium 官方页峰值未注明稠密/稀疏与精度口径。跨厂商、跨代际的数字不能直接排序。

6. **其他失效条件：** 动态 shape 触发重编译会抹掉静态编译优势；稀疏注意力与 MoE 路由若不能映射到 SparseCore/矩阵单元，会退化为访存受限；OCS 重配若与在线业务 SLO 冲突，收益有限；框架算子覆盖缺口会迫使模型改写或回退到 GPU。

## 2024 年后的前沿与开放问题

**SambaNova SN40L（MICRO 2024，同行评议）** 指出单块大模型在算存比失衡时面临内存墙，提出组合专家（Composition of Experts, CoE）：150 个专家、合计约 1 万亿参数，配合流式数据流与三层存储（片上分布式 SRAM、封装内 HBM、封装外 DDR），在 8-socket RDU 节点上报告相对未融合基线 2–13 倍加速，CoE 推理相对 DGX H100 3.7 倍、相对 DGX A100 6.6 倍（[Prabhakar et al., 2024](source:sambanova-sn40l-2024)）。论文明确这是 CoE 推理与切换负载的结果，不能外推为任意稠密模型训练的加速比。

**Ironwood（TPU v7，2025，官方博客）** 把 TPU 进一步推向推理：每芯片 192 GB HBM、7.37 TB/s、1.2 TB/s 双向 ICI，pod 可达 9,216 颗液冷芯片、约 42.5 Exaflops；官方称每瓦性能为 Trillium 的 2 倍并增强 SparseCore（[Google, 2025](source:ironwood-blog)）。4,614 TFLOPs 的精度与稀疏条件未在同一段说明，需等完整规格书。

**AWS Trainium3/4（2026，官方页）** 显示低精度军备竞赛：Trainium3 给出 144 GB HBM3e、4.9 TB/s 与 MXFP8；Trainium4 以“即将推出”列出相对 Trainium3 的 10 倍 MXFP4、5 倍 MXFP8、9 倍 BF16、2 倍容量与 5 倍带宽（[AWS, 2026](source:trainium-page)）。这是对未发货产品的相对声明，不是实测结果。

**AI 硬件加速器综述（2026，arXiv 预印本）** 把 GPU、TPU、Trainium、LPU、wafer-scale 与可重构数据流放在“内存墙”视角下比较，认为竞争点正从峰值算力转向存储层级、互联带宽与编程模型（[Patel & Singh, 2026](source:ai-hw-survey-2026)）。

开放问题：① 稠密、稀疏、动态形状混合的真实负载中，静态数据流架构与通用 GPU 的能效/TCO 边界在哪里？② Ironwood 的 4,614 TFLOPs 与 Trainium3/4 的 MXFP8/MXFP4 如何统一口径，谁来验证不同精度的有效吞吐与数值稳定性？③ OCS 在万卡 pod 上的重配频率、故障绕行收益与调度如何协同？④ SRAM/HBM/DDR 多层组合（SN40L、LPU、wafer-scale）能否在 KV 缓存与长上下文推理中形成可复现优势？答案依赖独立基准与公开配置，而非厂商单次演示。

## 自测与面试追问

以下 5 题按“概念 → 计算 → 设计/诊断”递进，用于自测，并非企业真题。

**1. 概念：什么是 weight-stationary 脉动阵列？为什么能降低访存？** 权重在计算一个块时驻留在 PE 中不移动，激活沿阵列流动、部分和沿另一方向流动；一个权重被 $p$ 个激活复用、一个激活被 $q$ 个权重复用，每个从片上缓冲读出的元素支撑约 $\min(p,q)$ 次 MAC，外部访存/计算比下降约一个数量级。

**2. 计算：256×256 8 位阵列、0.7 GHz，峰值是多少？1024³ int8 GEMM 的理想时间？** $2\times65{,}536\times0.7\ \text{GHz}=91.75$ TOPS；$2.147\times10^9$ ops 除以峰值约 $23.4\ \mu\text{s}$（64 个 $256^3$ 块、每块 256 周期、共 16,384 周期，结果相同）。实际还要加流水填充、搬运与排空。

**3. 计算：bfloat16 与 FP16 哪个精度高、哪个范围大？为什么训练常用 bfloat16 + FP32 累加？** FP16 尾数 10 位，相对误差上界约 $2^{-11}$，精度更高；bfloat16 指数 8 位，动态范围接近 FP32，通常不需要 loss scaling。bfloat16 尾数只有 7 位，单步误差大，需要 FP32 累加与主权重控制误差累积。

**4. 计算与设计：词表 128,000、隐藏维 4,096 的 bfloat16 嵌入表多大？为什么放不进 28 MiB 片上缓冲？** 约 $1.05\times10^9$ 字节（0.977 GiB），约为 28 MiB 的 35.7 倍；每 token 只取 8 KiB 一行，访问随机、无空间局部性，放进脉动阵列会让 MAC 空转，因此需要 SparseCore 与高带宽 HBM。

**5. 诊断与设计：模型从 GPU 迁移到 TPU 后吞吐骤降、编译时间变长，可能是什么原因？** 先看动态 shape、数据相关控制流或大量自定义算子是否导致重编译/回退；再看稀疏嵌入或 MoE 路由是否被直接映射到矩阵单元；检查 batch 与序列长度是否使 K 太小、流水填充占比过高；确认 XLA 分片与布局是否对齐硬件；必要时让嵌入走 SparseCore、把不规则算子改写为静态形状，或保留 GPU 处理无法静态化的部分。

## 参考资料

- [Jouppi et al., 2017](source:tpu-original)：同行评议（ISCA 2017）；TPUv1 的 65,536 个 8 位 MAC、92 TOPS、28 MiB 软件管理片上存储、确定性执行与推理部署分析。
- [Jouppi et al., 2023](source:tpu-v4)：同行评议（ISCA 2023）；TPUv4 的 OCS 可重构 3D 环面、SparseCore、4,096 芯片超算与相对 TPUv3/A100 的系统级比较。
- [Google, 2025](source:ironwood-blog)：官方博客（一手）；Ironwood（TPU v7）的 192 GB HBM、7.37 TB/s、1.2 TB/s 双向 ICI、9,216 芯片 pod 与 4,614 TFLOPs 峰值声明（精度口径待核验）。
- [AWS, 2026](source:trainium-page)：官方产品页（一手）；Trainium2/3 的 HBM 容量与带宽、MXFP8 支持及 Trainium4 预告。
- [Prabhakar et al., 2024](source:sambanova-sn40l-2024)：同行评议（MICRO 2024）；SN40L 可重构数据流单元、SRAM/HBM/DDR 三层存储与组合专家加速结果。
- [Patel & Singh, 2026](source:ai-hw-survey-2026)：综述（arXiv 预印本，2026）；把 GPU、TPU、Trainium、LPU、wafer-scale 与可重构数据流放在内存墙视角下比较。

## 覆盖检查与边界

本单元覆盖简报的全部要点：① TPUv1 的 256×256 8 位脉动阵列、92 TOPS 推导与权重驻留片上；② TPUv4 的 OCS 可重构 3D 环面、故障绕行与拓扑重配，并说明 OCS 只作用于部分 ICI 光链路、不是逐包交换；③ TPUv2 起的 bfloat16 位格式、范围/精度推导，以及 TPUv4 SparseCore 对嵌入查表的作用与 5–7 倍/5% 面积功耗的论文口径；④ TPU 依赖 XLA 静态编译与确定性数据流、编程灵活度受限的原因与失效条件；⑤ TPUv5e/v5p、Trillium（v6e）、Ironwood（v7）延续 ICI 环面与 OCS 路线（OCS 配置按可核来源标注待核验），以及 Trainium/Inferentia、Groq LPU、Cerebras wafer-scale、SambaNova SN40L 的数据流与容量取舍。规格均标注来源、口径或待核验状态。

边界说明：GPU 的 SM、Tensor Core、HBM 层次与 Roofline 归 [GPU 架构与性能模型](topic:sys.hw.gpu) 及其单元；GPU 间互联（NVLink/NVSwitch/NVL72）归 [NVLink 与 NVSwitch](unit:sys.hw.accelerators.nvlink)；机间网络协议（InfiniBand/RoCE/RDMA/UEC/CXL）归 [InfiniBand、RoCE 与 RDMA](unit:sys.hw.accelerators.rdma)；集群拓扑与并行放置归 [集群拓扑与通信域](unit:sys.hw.accelerators.topology)；XLA 的 IR、融合与 GSPMD 细节归 [XLA 与静态编译](unit:sys.hw.compilers.xla)；低精度格式体系与训练配方归 [低精度数值格式与训练数值](topic:sys.hw.precision)；TPU pod 上的分布式框架（Pathways/JAX）归 [JAX/Pathways 与编译式训练](unit:sys.train.frameworks.jax)。本单元不重复这些内容，只保留与加速器数据通路直接相关的部分。

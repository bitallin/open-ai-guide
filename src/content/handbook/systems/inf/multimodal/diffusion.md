---
uid: sys.inf.multimodal.diffusion
kind: unit
title: "扩散/视频生成推理的并行与缓存"
description: "从去噪循环的串行依赖出发，推导扩散与视频生成的每步计算、显存和实时性指标，比较并行采样、DistriFusion、DeepCache/TeaCache 缓存与步蒸馏的收益、通信与质量代价。"
order: 2
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

扩散模型的服务形态与自回归 LLM 不同：它不逐 token 生成并维护 KV cache，而是从噪声开始，串行执行 $T$ 次完整网络前向（每次含一次 DiT 或 U-Net 前向与一次调度器更新），最后经 VAE 解码得到图像，或把多帧隐变量解码成视频。生成一张 1024×1024 图像通常要几十步，生成一段 480p、81 帧视频要在这几十步上再乘上数万 token 的序列长度，因此延迟与显存都远超单次 LLM 前向。vLLM-Omni 团队在 H200 上测得 Qwen-Image（1024×1024）基线 20.0 s、Qwen-Image-Edit 基线 51.5 s，并报告 TeaCache 与 Cache-DiT 可把图像生成加速到 1.5–2 倍以上（[vLLM-Omni Diffusion Cache](source:vllm-omni-diffusion-cache-blog)，2025，官方工程博客，非同行评议）。SGLang Diffusion 则报告相对 Hugging Face Diffusers 在 H100/H200 上 1.2–5.9 倍的端到端加速（[SGLang Diffusion](source:sglang-diffusion-blog)，2025，官方工程博客，非同行评议）。

系统上的核心矛盾有三对：**串行依赖 vs 并行硬件**——第 $t-1$ 步依赖第 $t$ 步的输出，单请求难以填满多卡；**计算冗余 vs 输出质量**——相邻去噪步的中间特征高度相似，可以复用或跳过，但会改变输出分布；**固定步数 vs 服务 SLO**——扩散请求在完成全部步数前没有可用输出，GPU 被整段去噪循环长期占用，调度与容量规划不同于 token 级连续批处理。围绕这三对矛盾，本单元讨论并行采样、分布式扩散、跨步缓存与步蒸馏，并给出图像与视频的手算模型。

学完本单元，你应能：

1. 推导去噪循环的串行时间、每步 FLOPs 与显存占用，说明为什么长视频是注意力受限而图像更受限于模型算力。
2. 解释并行采样（ParaDiGMS）与分布式扩散（DistriFusion）的机制、通信量与质量/计算代价，判断并行效率上限。
3. 说明 DeepCache、TeaCache、Cache-DiT 与步蒸馏的加速原理、适用结构与质量风险，用 Amdahl 定律估算端到端收益。
4. 计算视频生成的 token 数、显存、生成时间与实时因子（RTF），并定义首帧/单张/每秒帧等指标。
5. 对比扩散推理服务与 LLM decode 服务的本质差异，指出常见误区与失效条件。

## 先修、直觉与适用边界

先修：[扩散、流匹配与生成模型](topic:core.mm.generation)（DDPM/DDIM、score 与流匹配、采样器）、[Diffusion Transformer](unit:core.mm.generation.dit)（DiT block 与 patchify）、[视频理解与生成](topic:core.mm.video)（视频 VAE、时空隐变量）、[GPU 架构与性能模型](topic:sys.hw.gpu)（算力、带宽与显存）。文本 LLM 的服务指标与调度归 [服务指标、调度与容量](topic:sys.inf.serving) 与 [KV Cache 与自回归解码](topic:sys.inf.kv)；本单元只做“迭代步 vs 自回归 token”的服务层对照，不复述 prefill/decode 调度。

直觉上，扩散像一位雕塑家反复修整同一尊雕像 $T$ 遍：每一遍都要通读整份设计稿（prompt 嵌入）并检查整尊雕像（当前隐变量），不能像写字那样写下一个字后只改局部；但相邻两遍的整体形态变化很小，因此可以把上一遍的某些“半成品”留到下一遍（缓存），可以同时猜着雕刻后面几步再回头校正（并行采样），也可以把整尊雕像分给多位雕塑家、各自负责一块并用上一遍的邻块参考来保持衔接（DistriFusion）。类比的边界：扩散的“步”不是可任意插入新请求的离散 token；不同请求的步号、采样器、分辨率和条件可能不同，只有同步到同一步号/形状时才能合并成一次前向。另外，缓存与并行都是近似或额外计算，不能默认“免费”。

## 定义、符号与假设

| 符号 | 含义 | 单位与口径 |
| --- | --- | --- |
| $T$ | 去噪步数（采样调度器步数） | 步 |
| $x_t$ | 第 $t$ 步的噪声隐变量 | 张量 |
| $\Phi_\theta(x_t,t,c)$ | 去噪网络（DiT/U-Net）前向 | 输出同形状噪声/速度 |
| $N$ | 每步参与注意力的 token 数 | 个 |
| $L,d$ | 去噪网络层数、隐藏维 | 无量纲 |
| $P$ | 模型参数量（近似） | 个 |
| $F_{\text{step}}$ | 单步前向 FLOPs | FLOP |
| $t_s$ | 单步墙钟时间 | s |
| $T_{\text{img}}$ | 单张/单段端到端生成时间 | s |
| $p$ | 被跳过的去噪步比例（缓存） | 无量纲 |
| $G,S_G$ | 并行 GPU 数与实测加速比 | 张、倍 |
| $F$ | 视频帧数、$f_t$ 为时间压缩倍数 | 帧 |
| $\mathrm{RTF}$ | 实时因子（生成视频秒数/墙钟秒数） | 无量纲 |
| $\mathrm{MFU}$ | 模型算力利用率 | 无量纲 |

**假设**：除注明外，图像算例取 1024×1024、VAE 空间下采样 8（隐变量 128×128）、patch 2（$N=64\times64=4096$），模型 $P=2.6\times10^9$，A100 80GB（FP16 稠密 312 TFLOPS）；视频算例取 480p（480×832）、81 帧、3D VAE 空间下采样 8、时间下采样 4（隐变量 21 帧、60×104）、patch 1×2×2（$N=21\times30\times52=32{,}760$），$L=30,d=1536$，H100 SXM（FP16 稠密 989 TFLOPS；均为厂商标称，口径见 [GPU 架构与性能模型](topic:sys.hw.gpu)）。效率参数与跳过比例是说明性假设，不是基准实测。

**中心指标**：首张延迟 $T_{\text{first}}$（从请求到第一张完整图像或首帧可播放）；单张/单段延迟 $T_{\text{img}}$；生成帧率 $R_{\text{fps}}$（每秒生成的视频帧数）；实时因子 $\mathrm{RTF}=$ 生成视频时长 $/$ 墙钟时间；以及满足 SLO 的 goodput（每秒完成的请求数）。对视频，“首帧延迟”和“整段完成时间”常被分开考核；对交互式图像编辑，还需关注每步延迟与中间预览。

**去噪递推**：以 DDIM 类确定式采样为例，

$$
x_{t-1} = a_t x_t + b_t \Phi_\theta(x_t,t,c),
$$

其中 $a_t,b_t$ 由噪声调度决定，$c$ 是文本/图像条件。$x_{t-1}$ 依赖 $x_t$，因此 $T$ 次前向形成长度为 $T$ 的依赖链；端到端时间为

$$
T_{\text{img}} = T\,t_s + t_{\text{enc}} + t_{\text{vae}},
$$

$t_{\text{enc}}$ 为文本/图像编码，$t_{\text{vae}}$ 为 VAE 解码（视频还可能包含分块解码与封装）。

## 去噪循环的串行依赖与每步计算特征

**每步 FLOPs。** DiT 每层包含 4 个 $d\times d$ 注意力投影、两次 $N\times N$ 注意力矩阵乘与 $4d$ 宽 MLP，单层乘加量近似 $24Nd^2+4N^2d$，故

$$
F_{\text{step}} \approx L\left(24Nd^2 + 4N^2d\right) \approx 2PN,
$$

第二式是常用的稠密前向近似（把权重与激活乘加按每参数每 token 2 FLOP 计，注意力的大序列项可能使其低估）。$N$ 由分辨率、帧数与 patch 大小决定：图像边长翻倍，$N$ 变 4 倍，注意力项 $N^2$ 变 16 倍；视频比图像多出时间维，$N$ 常达数万，$4N^2d$ 往往超过线性项数倍。这意味着**图像 DiT 更多受参数规模与算力限制，长视频 DiT 则强烈受注意力二次项与序列并行效率限制**。这也是 SGLang Diffusion 对核心 transformer 使用 USP（Ulysses-SP 加 Ring-Attention）并支持 CFG 并行与张量并行的原因（[SGLang Diffusion](source:sglang-diffusion-blog)，2025，官方工程博客）。

**显存。** 扩散没有逐 token 增长的 KV 缓存，状态是固定形状的隐变量（图像 $16\times128\times128$，视频 $16\times21\times60\times104$）；显存主要来自权重、激活与注意力工作区。若把 $N\times N$ 分数矩阵物化，规模为 $N^2\times\text{头数}\times2$ Byte：视频 $N=32{,}760$、12 头时单层分数就约 25.8 GB，因此必须使用 FlashAttention/分块注意力或序列并行；激活若全部保留则是 $O(LNd)$ 量级，需要重计算或分块。批大小 $B$ 线性放大激活与隐变量内存，通常先撞显存上限而不是算力上限。

**批处理与多请求调度。** 把 $B$ 个同形状、同步数、同采样器的请求并成一批，每步的注意力与 GEMM 在批维上并行：计算量线性增长 $B$ 倍，权重读取被分摊，$\mathrm{MFU}$ 上升，直到计算饱和；因此批处理的收益是**效率**而非“计算量减少”。与 LLM 连续批处理不同，新请求不能在任意 decode 步插入已有批次：不同请求若步号 $t$ 不同，时间步嵌入、当前噪声水平与采样器系数都不同，无法共享同一次前向；不同分辨率/帧数/步数还要 padding 或分桶。调度器通常按“步号 + 形状 + 采样器配置”分组，或让新请求等待并按波次启动（SGLang Diffusion 路线图中也把 batching 支持列为后续工作）。扩散请求一次占用 GPU 整个 $T$ 步，属于**长时不可抢占作业**，因此准入控制、队列公平与按分辨率/步数估算成本比 token 级调度更关键。

**串行依赖的量化。** 依赖链长度 $T$ 直接乘在每步时间上；在 $t_s$ 不变时，把 $T$ 从 50 降到 4 会把去噪时间降 12.5 倍。但端到端还受 $t_{\text{enc}}+t_{\text{vae}}$ 的固定开销约束，这决定了缓存与少步蒸馏的收益上限（见手算示例与 Amdahl 讨论）。

## 并行机制：步并行与分布式扩散

### 并行采样：用计算换延迟

[Parallel Sampling of Diffusion Models](source:parallel-sampling-diffusion-2023)（ParaDiGMS，NeurIPS 2023，同行评议）指出，去噪步虽有串行依赖，却可以把采样看作求不动点：先猜测未来若干步的解，再用 Picard 迭代并行地校正。设一次并行推进 $M$ 步、需要 $K$ 轮迭代收敛，则处理 $T$ 步的墙钟时间近似

$$
T_{\text{wall}} \approx \frac{T}{M}\cdot K \cdot t_s^{\text{par}},
$$

若一轮并行 $M$ 步的耗时与单步同量级，加速比约 $S \approx M/K$，而总计算量约为顺序采样的 $K$ 倍。例如 $M=8,K=3$ 给出约 $2.7$ 倍加速、3 倍计算；$M=8,K=2$ 给出约 4 倍、2 倍计算。论文报告在机器人扩散策略与图像生成上取得 2–4 倍加速（100 步 DiffusionPolicy 约 0.2 s，1000 步 Stable Diffusion v2 约 14.6 s），且与 DDIM、DPMSolver 等快采样器兼容，任务奖励/FID/CLIP 无明显退化。它**牺牲算力换延迟**，适合算力富余或需要低延迟的单样本场景；若 $K$ 接近或超过 $M$、或迭代不收敛，则加速消失且输出偏差增大。并行采样不是把同一个请求拆到多卡，而是把多步的计算同时铺开；实现上可用更大 batch（多份“猜测状态”）或额外 GPU。

### 分布式扩散：切 patch 与通信权衡

[DistriFusion](source:distrifusion-2024)（CVPR 2024 Highlight，同行评议）面向高分辨率图像：把输入切成 $G$ 个 patch，每个 GPU 负责一块。朴素 patch 并行会在每层打断 patch 间的注意力交互，导致图像结构断裂；若每步都同步全部交互，又会引入巨大通信。DistriFusion 观察到相邻扩散步的输入高度相似，提出**位移 patch 并行**（displaced patch parallelism）：当前步用上一时间步其他 GPU 已算好的特征图作为上下文，通信可异步并与计算重叠。作者报告在 8×A100 上对 Stable Diffusion XL 相比单卡最高 6.1 倍加速且（在其评测下）无质量退化。

并行效率可用开销模型表示：设每卡每步的额外开销（通信未完全隐藏、同步、冗余计算）占单卡步时间的比例为 $\gamma$，则

$$
S_G \le \frac{G}{1+G\gamma}, \qquad \eta_G = \frac{S_G}{G} = \frac{1}{1+G\gamma}.
$$

由 $G=8,S_G=6.1$ 反推 $\gamma\approx0.039$；若保持该 $\gamma$，$G=16$ 时 $S\approx9.9$（效率 62%）；若跨节点使 $\gamma$ 升到 0.12，则 $G=16$ 只有约 5.5 倍。实际系统还要考虑同步 patch 注意力所需的通信量：若每层都 all-gather 所有 token 的 K/V，每步通信量为

$$
V_{\text{comm}} \approx 4 L N d \ \text{Byte},
$$

系数 4 来自 K 与 V 两份、FP16 每元素 2 Byte。以 $L=28,N=4096,d=2048$ 计，$4\times28\times4096\times2048\approx0.94$ GB/步；NVLink 单向按 300 GB/s 计约 3.1 ms，100 Gbps InfiniBand（12.5 GB/s）则约 75 ms。相对于约 228 ms 的步时间，前者不足 2%，后者超过 30%——这解释了为什么 DistriFusion 的异步复用特征与拓扑（同节点 NVLink 优先）是效率关键，也解释了跨节点扩展会更早遇到通信墙。视频的序列并行（USP/Ring）同理：把 $N$ 个 token 分片后，注意力需要跨卡交换 K/V 或分块传递；图越大、帧越多，通信与显存收益的权衡越突出。SGLang Diffusion 还支持 CFG 并行（把条件与非条件两次前向分到不同 GPU）与张量并行，但 CFG 会带来近 2 倍计算，现代少步/蒸馏模型常不再使用独立 CFG，需要按模型配置决定是否值得。

## 跨步缓存、步蒸馏与服务质量

### 跨步缓存：复用时间冗余

**DeepCache**（[DeepCache](source:deepcache-2023)，2023 预印本，工作进展报告）针对 U-Net：U-Net 的编码器低层特征变化快，解码器高层特征变化慢；于是每隔 $N_c$ 步才计算一次高层特征，其余步复用缓存，低层特征每步更新。设单步中低层计算占比 $c_L$、高层占比 $c_H$（$c_L+c_H=1$），每 $N_c$ 步中有 1 步计算全量、$N_c-1$ 步只算低层，则加速比

$$
S_{\text{DeepCache}} = \frac{N_c(c_L+c_H)}{N_c c_L + c_H} = \frac{N_c}{N_c c_L + c_H}.
$$

例如 $c_H=0.7,c_L=0.3,N_c=5$ 时 $S=5/(1.5+0.7)=2.27$。论文报告 Stable Diffusion v1.5 上 2.3 倍加速、CLIP Score 下降 0.05，LDM-4-G 上 4.1 倍、ImageNet FID 变化 0.22（原文措辞为 slight decrease）。它是免训练的，但依赖 U-Net 的“高层—低层”结构，对纯 DiT 不能直接照搬。

**TeaCache**（[TeaCache](source:teacache-2024)，CVPR 2025，同行评议）面向视频扩散：不同时间步的输出差异并不均匀，固定间隔缓存不够好。TeaCache 不直接比较昂贵的模型输出，而是用时间步嵌入调制当前噪声输入，估计输入差异，再经重缩放（rescaling）校正，当估计差异低于阈值时复用上一时间步的残差/特征。论文报告 Open-Sora-Plan 上最高 4.41 倍加速，VBench 仅下降 0.07%。它是免训练、基于阈值的自适应缓存，阈值越高跳过越多、质量风险越大。

**Cache-DiT** 把缓存推广到 DiT block 级，综合 DBCache（按残差差异缓存 block 输出）、TaylorSeer（用 Taylor 展开预测特征）与 SCM（步计算掩码，自适应跳过）。vLLM-Omni 同时支持原生 TeaCache 与 Cache-DiT 后端（[vLLM-Omni Diffusion Cache](source:vllm-omni-diffusion-cache-blog)，2025，官方博客）。这些缓存共享同一加速逻辑：设跳过比例为 $p$，去噪部分理想加速 $1/(1-p)$；但端到端受 VAE/编码固定开销限制：

$$
S_{\text{e2e}} = \frac{T t_s + t_{\text{fix}}}{(1-p)T t_s + t_{\text{fix}}},
$$

其中 $t_{\text{fix}}=t_{\text{enc}}+t_{\text{vae}}$。$p=0.4$、$t_{\text{fix}}$ 占基线 20% 时，去噪加速 1.67 倍，端到端只有 $1/(0.6\times0.8+0.2)=1.52$ 倍。**这是缓存加速的 Amdahl 上限**，也说明为什么报告“步数减半”不等于“延迟减半”。

### 步蒸馏

步蒸馏（少步蒸馏、一致性类方法等）训练一个学生模型，用更少步数（如从 50 步到 4 步，示意值）复现教师采样轨迹，从而把 $T$ 直接降一个量级；它需要训练/蒸馏成本，且改变模型本身，质量与适用域依赖蒸馏数据与任务（方法原理属于 [扩散、流匹配与生成模型](topic:core.mm.generation)）。SGLang Diffusion 与 FastVideo 合作提供从后训练到生产服务的生态，明确把模型蒸馏列为训练侧能力（[SGLang Diffusion](source:sglang-diffusion-blog)，2025，官方博客）。服务层选择时可以这样比较：缓存是免训练、按阈值/周期近似，质量损失需逐模型评估；步蒸馏是训练换步数，推理开销低但需要新权重与再验证；并行是堆算力换延迟，不改变输出（在精确收敛与相同数值下）；缓存的近似误差会沿步累积，蒸馏则可能整体改变分布与细节风格，两者不可互相替代。

下面的伪代码概括“按步缓存 + 服务化”的执行流程：

```text
输入: 请求 r(prompt, 分辨率, 步数 T), 去噪网络 Φ, 缓存策略 C
输出: 解码后的图像/视频与阶段延迟
1  x ← 初始噪声(shape(r)); t ← T
2  while t > 0:
3      if C.enabled and C.skip_ok(x, t, r):   # 周期判断或阈值判断
4          f ← C.get_features(t)            # 复用上一有效步的特征
5      else:
6          f ← Φ.blocks(x, t, r.prompt)      # 完整或部分 block 前向
7          C.put_features(t, f)
8      x ← scheduler.step(x, f, t)           # 更新隐变量
9      t ← t - 1
10 media ← VAE.decode(x)                      # 图像或分块视频解码
11 return media; record T_step_p50/p99, skip_ratio, quality_eval
复杂度: 每步 O(L(24Nd^2 + 4N^2d))；跳过步仅缓存读取 O(Nd) 与调度器 O(N)
```

### 视频的时序冗余、帧间批处理与实时性

视频扩散有两类冗余。**步间冗余**是相邻去噪步特征相似，正是 DeepCache/TeaCache 的对象；**帧间/时空冗余**来自相邻视频帧与相邻 latent 帧相似，表现为 3D VAE 压缩、时空注意力、分块生成与帧间批处理。帧间批处理在服务层有多种含义：把多个请求或同一视频的多个时间块放在 batch 维一起算以提高利用率；VAE 解码时按时间块（chunk）解码以限制显存峰值；少步蒸馏模型可对某些帧独立/并行生成。注意批处理不会降低每帧 FLOPs，只是在固定 MFU 下提高吞吐；若视频 token 太长导致注意力受限，效率提升要靠稀疏/分块注意力或序列并行。服务指标除 $T_{\text{first}}$、$T_{\text{img}}$、$R_{\text{fps}}$ 与 RTF 外，还应记录每步延迟、显存峰值、VAE 解码耗时与质量指标（如 VBench/FVD 类任务评测或人工抽检），因为缓存阈值与并行策略都会改变质量与时序一致性。

## 手算示例：图像步数、缓存收益、视频显存与实时性

**例 1：图像 DiT 的步时间与批处理。** 1024×1024、$N=4096$、$P=2.6\times10^9$、$T=30$。单步近似 $F_{\text{step}}=2PN=2\times2.6\times10^9\times4096=21.3$ TFLOP。A100 取 $\mathrm{MFU}=30\%$，有效算力 $93.6$ TFLOPS，$t_s=21.3/93.6=0.228$ s，30 步 $6.83$ s；加 $t_{\text{fix}}=0.20$ s，$T_{\text{img}}=7.03$ s，吞吐约 0.142 张/s。若 $B=4$、批处理把 MFU 提到 45%（140.4 TFLOPS），四张总计算 $4\times30\times21.3=2.556$ PFLOP，时间 $2.556\times10^{15}/(140.4\times10^{12})=18.2$ s，均摊 4.55 s/张，吞吐 0.22 张/s，提升约 1.55 倍——可见批处理收益来自 MFU 上升与权重分摊，而不是计算量减少；若 MFU 不变，吞吐不随批大小改善。

**例 2：缓存收益与 Amdahl。** 延续上例，$T=30$、$p=0.4$（跳过 12 步）时有效步数 18：$(18\times0.228+0.20)=4.30$ s，端到端加速 $7.03/4.30=1.63$ 倍；去噪部分单独加速 $30/18=1.67$ 倍。若 $t_{\text{fix}}$ 增至 0.6 s（大分辨率/视频 VAE 更重），同样 $p=0.4$ 下端到端为 $(30\times0.228+0.6)=7.44$ s 对 $(18\times0.228+0.6)=4.70$ s，仅 1.58 倍。对照 vLLM-Omni 博客的 H200 上 Qwen-Image 基线 20.0 s：TeaCache（阈值 0.2）10.47 s（1.91 倍），Cache-DiT 10.8 s（1.85 倍）；Qwen-Image-Edit 基线 51.5 s，TeaCache 35.0 s（1.47 倍），Cache-DiT 21.6 s（2.38 倍）；Ascend NPU 上 Qwen-Image-Edit 用 Cache-DiT 从 142.38 s 降到 64.07 s（>2.2 倍）。这些是厂商在特定模型与配置下的单点结果，质量“negligible”需按任务复核；它们与 Amdahl 模型一致：端到端倍数低于步数缩减倍数。

**例 3：视频生成的计算、显存与 RTF。** 480p（480×832）、81 帧，3D VAE 空间下采样 8、时间下采样 4：隐变量 $16\times21\times60\times104$（约 2.10M 元素，FP16 约 4.0 MiB）；patch 1×2×2 得 $N=21\times30\times52=32{,}760$，$L=30,d=1536$。单层线性/MLP 项 $24\times32{,}760\times1536^2=1.855$ TFLOP，注意力项 $4\times32{,}760^2\times1536=6.594$ TFLOP，单层合计 8.45 TFLOP，30 层 $253.4$ TFLOP/步；50 步共 $12.67$ PFLOP。H100（989 TFLOPS，取 MFU 35% 即 346 TFLOPS）需 $12.67\times10^{15}/346\times10^{12}=36.6$ s；A100（312 TFLOPS，35% 即 109.2）需 116 s。显存方面：权重 1.3B×2 B=2.6 GB；每个 $N\times d$ 激活约 $32{,}760\times1536\times2=100.6$ MB；若物化 12 头注意力分数为 $N^2\times12\times2\approx25.8$ GB/层，必须用 FlashAttention；激活全部保留则是 30 层×若干张量×100 MB=数十 GB，需重计算/分块。RTF 计算：81 帧按 24 fps 为 3.375 s 视频，36.6 s 生成时 $\mathrm{RTF}=3.375/36.6=0.092$，即约 10.8 倍慢于实时；要达到 RTF≥1，需要约 10.8 倍的总加速（例如把 50 步蒸馏到 4 步约 12.5 倍，叠加缓存/序列并行，但每一步都要验证质量与显存）。

**例 4：并行效率与通信。** DistriFusion 8 卡 6.1 倍对应 $\gamma\approx0.039$；按 $S=G/(1+G\gamma)$，16 卡同 γ 约 9.9 倍，跨节点 γ=0.12 时约 5.5 倍。通信量按 $V_{\text{comm}}=4LNd$ 的 $L=28,N=4096,d=2048$ 计约 0.94 GB/步；NVLink 300 GB/s 约 3.1 ms，100 Gbps IB 约 75 ms；对 228 ms 的步时间分别占 1.4% 与 33%。这给出一条工程规则：先看通信是否能与计算重叠、再看拓扑，最后才决定扩到多少卡。

**例 5：ParaDiGMS 的算力换延迟。** 若 $M=8,K=3$，加速约 $8/3=2.67$ 倍，计算量约 3 倍；若 $M=8,K=2$，加速 4 倍、计算 2 倍。若系统按 30% MFU 运行且 GPU 空闲，2.67 倍延迟收益可能值得；若本来就满负载，增加 3 倍计算会挤占其他请求吞吐，需要按 goodput 而非单请求延迟评估。

## 与 LLM decode 服务的对比及方案权衡

| 维度 | 扩散/视频生成 | 文本 LLM decode |
| --- | --- | --- |
| 进度单位 | 去噪步（固定 $T$ 或蒸馏后少步） | 输出 token（长度可变） |
| 每步状态 | 固定形状隐变量；无逐 token KV | 随输出增长的 KV cache |
| 每步计算/瓶颈 | 整网前向，图像算力受限、长视频注意力受限 | 单 token 前向，权重+KV 带宽受限 |
| 批处理 | 需同步步号/形状/采样器；难随时插入 | 连续批处理可迭代级插入 |
| 中间输出 | 通常无可用输出；可导出预览 | 每 token 可流式返回 |
| 缓存对象 | 跨步特征（DeepCache/TeaCache/Cache-DiT） | 前缀 KV、会话 KV |
| 主要 SLO | 首帧/单张延迟、RTF、每秒帧、goodput | TTFT、TPOT/TBT、端到端 |
| 资源占用 | 单请求占 GPU 整段去噪；长时作业 | decode 可细粒度抢占与批调度 |

| 加速路线 | 机制 | 训练需求 | 证据与量级 | 代价/失效条件 |
| --- | --- | --- | --- | --- |
| 步蒸馏 | 学生模型少步复现轨迹 | 需要 | 少步扩散模型生态；SGLang 与 FastVideo 合作（官方博客） | 需新权重与质量验证；可能改变分布 |
| DeepCache | 复用 U-Net 高层特征，低层每步更新 | 免训练 | 2.3× SD v1.5（CLIP −0.05）、4.1× LDM-4-G（FID 变化 0.22），2023 预印本 | 依赖 U-Net 结构；DiT 不直接适用；质量指标有变化 |
| TeaCache | 用时间步嵌入估计输入差异，自适应跳过 | 免训练 | 最高 4.41× Open-Sora-Plan（VBench −0.07%），CVPR 2025 | 阈值敏感；高运动/细节场景风险；需逐模型评测 |
| Cache-DiT | DiT block 级 DBCache/TaylorSeer/SCM | 免训练 | vLLM-Omni 博客：Qwen-Image 1.85×、Edit 2.38×（H200） | 工程集成与调参；质量退化需监控 |
| 并行采样（ParaDiGMS） | Picard 迭代并行多步 | 免训练 | 2–4×，NeurIPS 2023 | 计算 ×K；迭代不收敛或收益消失；需多份/多卡 |
| 分布式 patch（DistriFusion） | 切 patch + 复用上一步特征异步通信 | 免训练 | 6.1× on 8×A100（SDXL），CVPR 2024 | 通信与拓扑敏感；跨节点效率下降；质量需按分辨率验证 |
| 序列/CFG/TP 并行 | USP（Ulysses+Ring）、CFG 并行、TP | 免训练 | SGLang Diffusion 支持；相对 Diffusers 1.2–5.9×（H100/H200，官方博客） | 通信开销；CFG 计算约翻倍；配置复杂 |

## 常见误区、反例与失效条件

1. **误区：步数减少一半，端到端延迟就减半。** 端到端时间还包含编码、VAE 解码、分块解码与数据搬运；Amdahl 上限由 $t_{\text{fix}}$ 决定。上例中跳过 40% 步只带来 1.63 倍端到端收益；若固定开销占 20%，即使把去噪降到 0 也只有 5 倍上限。视频的 VAE 分块解码往往更重，收益更低于图像。

2. **误区：缓存是无损的，阈值可以一路调高。** DeepCache 的 CLIP 下降 0.05、FID 变化 0.22，TeaCache 的 VBench −0.07% 都来自特定模型与阈值；缓存跳过的是真实计算，本质是近似。高运动视频、细粒度文字、人脸与手部细节更易退化，且误差会沿时间步累积；必须按任务指标与人工抽检校准，而不是只看加速比。

3. **误区：分布式扩散“切开就能线性加速”，不需要通信。** 朴素 patch 并行会破坏跨 patch 注意力交互导致结构断裂；每步 all-gather 全部 K/V 在跨节点链路可达 75 ms/步。DistriFusion 依赖相邻步相似性做位移复用，且并行效率随 $G$ 与 $\gamma$ 下降；视频序列并行还需要处理因果/时序边界与位置编码。并行采样也不是无损并行：它用 $K$ 倍计算换延迟，迭代收敛受步长、调度器与 $M$ 影响。

4. **误区：扩散可以像 LLM 连续批处理一样随时插入新请求。** 不同请求的步号、采样器、步数、分辨率和条件不同，时间步嵌入与噪声水平不同，无法共享同一次前向；新请求要么等待同组，要么单独开一批（牺牲批效率），要么等现有作业结束。扩散作业长、显存大、难抢占，因此准入控制与队列公平设计比“token 级调度”更粗粒度；用 LLM 的 TTFT/TPOT 视角直接套用会漏掉 RTF、首帧与整段延迟。

5. **误区：批越大吞吐越高，或 GPU 利用率高就意味着 goodput 高。** 批处理只有在 MFU 提升区间才有吞吐收益；超过计算饱和后批更大只会拉长单步与单请求延迟。视频 $N$ 大、显存与注意力二次项限制批大小；不同分辨率混跑会 padding 浪费。利用率 90% 也可能在跑低 MFU 的 padding 或无效缓存步，需要用有效计算占比与 SLO 下的 goodput 衡量。

**其他失效条件**：缓存策略与蒸馏模型不匹配（阈值或步数在另一模型上过激）；多个请求步数不同导致批几乎无法形成；高分辨率下显存 OOM 迫使批为 1，MFU 低；跨节点 all-gather 未与计算重叠；VAE 解码成为新瓶颈；视频评测只看平均 FVD 而忽略帧间闪烁；厂商博客的单点加速无法复现于不同 GPU/精度/采样器。

## 2024 年后的前沿与开放问题

研究侧，[DistriFusion](source:distrifusion-2024)（CVPR 2024 Highlight，同行评议）用位移 patch 并行与异步通信把高分辨率扩散扩到 8 卡、报告 6.1 倍；[TeaCache](source:teacache-2024)（CVPR 2025，同行评议）用时间步嵌入估计做自适应缓存，报告 Open-Sora-Plan 最高 4.41 倍与 −0.07% VBench；[DeepCache](source:deepcache-2023)（2023 预印本，工作进展）用 U-Net 高层复用给出免训练加速；[Parallel Sampling of Diffusion Models](source:parallel-sampling-diffusion-2023)（NeurIPS 2023，同行评议）用 Picard 迭代把多步并行、以计算换延迟。这些工作构成了“缓存—并行—少步”三条基本路线，但各自的最佳结果都依赖模型结构、步数、分辨率与评测集，不能直接横比。

系统侧，2025 年的 [SGLang Diffusion](source:sglang-diffusion-blog) 把扩散服务纳入 SGLang 调度与 `sgl-kernel`，用 `ComposedPipelineBase` 与 `PipelineStages`（如 `DenoisingStage`、`DecodingStage`）组织管线，支持 USP（Ulysses-SP+Ring-Attention）、CFG 并行、TP 与 OpenAI 兼容 API，并报告相对 Diffusers 的 1.2–5.9 倍加速（H100/H200）；[vLLM-Omni](source:vllm-omni-blog)（2025，官方博客）把扩散生成器（DiT/解码头）与模态编码器、LLM 核心统一到 OmniStage 抽象，路线图列出 DP/TP/SP/USP 并行、TeaCache/DBCache 缓存、量化/稀疏与完全分离；[vLLM-Omni Diffusion Cache](source:vllm-omni-diffusion-cache-blog)（2025，官方博客）给出 H200/Qwen-Image 与 Qwen-Image-Edit 的 TeaCache/Cache-DiT 单点数据，并称“1.5× 到 2× 以上、质量损失可忽略”。这些属于官方工程博客/文档，非同行评议，硬件、模型、步数和阈值各异。

开放问题：(1) 缓存质量是否有可证明的误差界或在线检测——如何在不逐请求人工评测的前提下知道阈值过高；(2) 自适应缓存与少步蒸馏、并行采样如何组合而不互相放大误差；(3) 视频实时生成（单卡 RTF≥1）需要多少步蒸馏、并行与稀疏注意力的组合，其质量边界在哪里；(4) 扩散与自回归混合模型（SGLang 博客提到 Transfusion、Bagel 等）的服务调度如何统一 token 流与去噪步、如何共享 KV/特征缓存；(5) 分布式扩散在跨节点拓扑上的通信压缩、异步一致性与弹性；(6) 多请求批处理/准入/公平与 SLO（首帧、整段、RTF）的形式化容量模型；(7) 质量与延迟的统一评测协议仍缺少社区共识，厂商单点结果难以复现。

## 自测与面试追问

以下 5 题按概念、计算、诊断到设计递进，用于自测，不是企业真题。

**1. 概念：扩散为什么不能直接使用 LLM 的 KV cache？** 要点：扩散不是逐 token 自回归；每步对固定形状隐变量做整网前向，没有随输出增长的 K/V 状态；可复用的是相邻去噪步的中间特征（DeepCache/TeaCache/Cache-DiT），语义与键值都不同，不应归入 KV 压缩主题。

**2. 计算：$N=4096$、$P=2.6\times10^9$、$T=30$、A100 30% MFU、$t_{\text{fix}}=0.20$ s，求基线时间；跳过 40% 步后端到端加速多少？** 要点：$F_{\text{step}}=2PN=21.3$ TFLOP；有效算力 93.6 TFLOPS，$t_s=0.228$ s；基线 $30\times0.228+0.20=7.03$ s；跳过 12 步为 $18\times0.228+0.20=4.30$ s；加速 1.63 倍（去噪部分 1.67 倍）。

**3. 计算：480p、81 帧视频，$N=32{,}760$、$L=30$、$d=1536$、50 步，H100 35% MFU，求每步注意力项与线性项、总时间与 RTF；为什么显存会爆？** 要点：线性项 1.855 TFLOP/层、注意力项 6.594 TFLOP/层；每步 253.4 TFLOP，50 步 12.67 PFLOP，有效算力 346 TFLOPS，时间 36.6 s；3.375 s 视频对应 RTF=0.092。若物化 12 头分数矩阵，单层约 25.8 GB，必须用 FlashAttention/分块；激活全留也达数十 GB。

**4. 诊断：线上图像生成 P99 延迟高、GPU 利用率 90%，但 goodput 低，可能原因与排查顺序？** 要点：先看批大小与 MFU（是否批 1、padding/形状不齐）；再看步数/采样器与是否启用缓存及跳过率；查 VAE/编码固定开销、跨节点通信、队列等待与长作业占卡；若不同分辨率/步数混跑，批难形成。修复：按形状/步数分桶、准入控制、缓存/蒸馏、并行与拓扑优化、预留容量。

**5. 设计：要在单张 H100 上把 480p、81 帧视频做到 RTF≥1，给出路线与验证。** 要点：当前需约 10.8 倍；优先步蒸馏（如 50→4 步约 12.5 倍）再叠加 TeaCache/Cache-DiT 与稀疏/分块注意力，必要时分块 VAE 解码与帧间批处理；验证每阶段质量（VBench/FVD/人工）、时序一致性、显存峰值与 P99；注意蒸馏改变模型需重训/验证，缓存阈值需重调；若单卡仍不够，考虑多卡并行与实时性 SLO 的 goodput 评估。

## 参考资料

- [DistriFusion](source:distrifusion-2024)：2024，CVPR 2024 Highlight（同行评议）；位移 patch 并行、异步通信与 8×A100 6.1 倍结果。
- [Parallel Sampling of Diffusion Models](source:parallel-sampling-diffusion-2023)：NeurIPS 2023（同行评议）；Picard 迭代并行多步、2–4 倍与计算换延迟。
- [DeepCache](source:deepcache-2023)：2023 预印本（工作进展）；U-Net 高层特征复用与 CLIP/FID 折中。
- [TeaCache](source:teacache-2024)：CVPR 2025（同行评议）；时间步嵌入感知的缓存阈值、4.41 倍与 VBench 数据。
- [SGLang Diffusion](source:sglang-diffusion-blog)：2025，官方工程博客（非同行评议）；管线阶段、USP/CFG/TP 与相对 Diffusers 的加速。
- [vLLM-Omni Diffusion Cache](source:vllm-omni-diffusion-cache-blog)：2025，官方工程博客（非同行评议）；TeaCache/Cache-DiT 的 H200 与 Ascend 数据。

## 覆盖检查与边界

本单元覆盖第 2 单元全部要点：去噪循环的串行依赖与每步计算特征、批处理与多请求调度（依赖链、FLOPs、形状/步号同步与长作业调度）；并行采样/分布式扩散的通信与延迟权衡（ParaDiGMS 的 $M/K$ 与计算倍数、DistriFusion 的位移 patch、$\gamma$ 模型与 $4LNd$ 通信量）；跨步缓存（DeepCache、TeaCache、Cache-DiT）与步蒸馏的机制及质量代价（公式、论文数据与 Amdahl 上限）；视频扩散的时序冗余、帧间批处理与实时性指标（$N$、显存、RTF 与首帧/整段指标）；扩散推理与 LLM decode 服务的本质差异（表格与误区）。主题边界：文本 LLM 引擎见 [推理引擎架构](topic:sys.inf.engine)，服务 SLO 与容量见 [服务指标、调度与容量](topic:sys.inf.serving)；PD 分离的通用机制见 [Prefill-Decode 分离](unit:sys.inf.distributed.pd)；KV 缓存压缩/分层见 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)；扩散数学与训练见 [扩散、流匹配与生成模型](topic:core.mm.generation)、[视频理解与生成](topic:core.mm.video)；编码器服务化见 [多模态编码器与 EPD 分离](unit:sys.inf.multimodal.encoder)；全模态编排见 [全模态与流式服务](unit:sys.inf.multimodal.omni)。

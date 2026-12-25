---
uid: sys.inf.multimodal.encoder
kind: unit
title: "多模态编码器与 EPD 分离"
description: "从视觉与音频编码器的计算、显存和延迟特征出发，推导 Encoder-Prefill-Decode 分离的资源配比、ViT 动态分辨率与编码缓存收益，并比较 vLLM、SGLang 与异构 CPU+GPU EPD 的设计边界。"
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

纯文本 LLM 服务只有 prefill 与 decode 两个阶段。多模态大模型（LMM/VLM）在 prefill 前插入 **Encoder 阶段**：图像（以及音频、视频帧）先经 ViT 或音频编码器转成视觉/音频 token 或嵌入，再与文本一起进入语言模型。vLLM 博客指出，编码器“一次性、计算密集、并行度高”，与“高内存带宽、大 GEMM”的 prefill 和“强内存受限、长生命周期、顺序执行”的 decode 共置时会互相干扰：编码器无法与其他请求的 prefill/decode 重叠；一张多图输入可能拖住整批；三阶段被迫共享同一套并行策略与资源比例（[vLLM Encoder Disaggregation](source:vllm-epd-blog)，2025，官方工程博客，非同行评议）。SGLang 文档同样把 VLM 推理拆为 Encoder、Prefill、Decode 三阶段，并说明编码器只在请求初始化时发生（[SGLang EPD Disaggregation](source:sglang-epd-doc)，2026，官方文档）。

一个可复现的对照是：4×A100 80GB、Qwen3-VL-4B-Instruct、每请求 1–4 张 640×640 图像（每图约 400 视觉 token）、输入 400 文本 token、输出 150 token，1 个 Encoder 加 3 个 PD 实例相对数据并行的 4 份实例，在四图短文本负载上把满足 SLO（20 s TTFT、100 ms TPOT）的 goodput 从 6 QPS 提到 12 QPS，单图只从 23 QPS 提到 24 QPS；在 2000 文本 token 的长文本负载下，稳定 QPS 提升到 18/11/9/8（基线单图 8、三到四图 4，[vLLM Encoder Disaggregation](source:vllm-epd-blog)）。这些是单一模型、单一硬件与特定 SLO 下的数据，但显示了收益随每请求图像数与编码器占比变化。

学完本单元，你应能：

1. 从算力、显存、批量方式、延迟方差与并行策略五个维度区分三阶段，并判断给定模型与图像规模下的主导瓶颈。
2. 写出 ViT 计算量与视觉 token 数的估算式，解释动态分辨率如何改变成本，估算编码器输出缓存的容量与命中收益。
3. 说明 vLLM encoder disaggregation 的代理/路由、远程编码缓存（EC）与连接器，以及 SGLang EPD 的 encoder-only/language-only、传输后端与全局多模态嵌入缓存。
4. 分析多模态与纯文本混部的干扰，推导 EPD 资源配比，比较共置、ViT 数据并行加 LM 张量并行、EPD 与异构 CPU+GPU EPD。
5. 估算图像嵌入与 KV 的传输开销，判断拓扑放置，并指出 EPD 收益不足或失效的条件。

## 先修、直觉与适用边界

先修：[推理引擎架构](topic:sys.inf.engine)（请求生命周期、调度与 KV 管理）、[KV Cache 与自回归解码](topic:sys.inf.kv)（prefill/decode 特征与 KV 字节数）、[视觉表征与编码](topic:core.mm.vision)（ViT、patch 与动态分辨率）、[GPU 架构与性能模型](topic:sys.hw.gpu)（带宽与 Roofline）。PD 分离的通用原理（goodput、KV 传输、PD 配比）归 [Prefill-Decode 分离](unit:sys.inf.distributed.pd)；KV 压缩、驱逐与分层归 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)。注意 **EPD 是在 PD 思想之上再拆出 Encoder**：vLLM 博客的 1E3PD 仍让每个 PD 实例同时负责 prefill 与 decode，SGLang 才把它描述为可与 PD 组合的三层结构。

直觉上，请求像三工位流水线：Encoder 是“暗房冲印”（一次性、耗时随像素与张数变化，产出的视觉嵌入可反复使用），Prefill 是“通读材料并摆好工作台”，Decode 是“逐字誊写”（每写一个字都翻权重和 KV 笔记本）。共置让同一人先冲印再誊写，冲印大图时誊写停顿；EPD 把暗房、阅览室与誊写室分开，用传送带送底片。类比的边界：真实 GPU 上编码器与 decode 是共享 SM 与带宽的分时/竞争，不只是“停住”；三工位比例随图像数、分辨率、文本/输出长度与 batch 变化，固定配比会在负载漂移时一端过载。

## 严格定义、符号与假设

| 符号 | 含义 | 单位与口径 |
| --- | --- | --- |
| $n_{\text{img}}$ | 单请求图像数 | 张 |
| $H,W,P$ | 图像高、宽与 ViT patch 边长 | 像素；$P$ 常为 14 或 16 |
| $N_p,N_v$ | patch 网格数（合并前 ViT token）与 merger 后视觉 token | 个 |
| $N_{\text{text}},N_{\text{in}}$ | 文本 token 数与 LLM 输入总 token 数 | token |
| $L_v,d_v$ | ViT 层数、隐藏维 | 无量纲 |
| $P_{\text{LLM}},N_{\text{out}}$ | 语言模型参数量、输出 token 数 | 个 |
| $B$ | decode 并发批大小 | 条请求 |
| $L_{\text{kv}}$ | 每 token KV 缓存字节数 | Byte/token |
| $P_{\text{peak}},\mathrm{BW}$ | GPU FP16 稠密峰值算力与 HBM 带宽 | FLOP/s、Byte/s |
| $\eta_E,\eta_P,\eta_{\text{bw}}$ | 编码器、prefill 的算力效率与 decode 带宽效率 | 无量纲 |
| $t_E,t_P,t_D^{\text{gpu}}$ | 单请求占用的编码、prefill、decode GPU 时间 | s |
| $n_E,n_P,n_D$ | 三个资源池的 GPU 数量 | 张 |
| $\lambda,h$ | 请求到达率、编码缓存命中率（按图像计） | req/s、无量纲 |

**定义（EPD 分离）**：把视觉/音频编码 $\mathcal{E}$、语言模型 prefill $\mathcal{P}$ 与自回归 decode $\mathcal{D}$ 放到逻辑独立的资源池，由代理/路由器编排，并把编码结果存入可跨请求复用的存储。$\mathcal{P}$ 与 $\mathcal{D}$ 也分开时称完全三池 EPD；PD 共置时称 E+PD 分离。

**假设**：除另作说明，算例取同构 A100 80GB SXM（厂商标称 FP16 稠密 312 TFLOPS、HBM2e 约 2.0 TB/s；见 [GPU 架构与性能模型](topic:sys.hw.gpu)，均为标称值），忽略网络排队与多租户抢占，decode 批稳定。$\eta_E,\eta_P,\eta_{\text{bw}}$ 是说明性假设而非实测，后文给出敏感性。

**视觉 token 与 ViT 计算量**：单图

$$
N_p = \left\lceil \frac{H}{P} \right\rceil \left\lceil \frac{W}{P} \right\rceil , \qquad N_v = \frac{N_p}{m^2} .
$$

$m$ 为 patch merger 空间合并倍数（常见 2，2×2 合并使 token 降为四分之一）。ViT 每层含四个 $d_v\times d_v$ 投影、两次 $N_p\times N_p$ 注意力矩阵乘与 $4d_v$ 宽 MLP，单层前向乘加量近似

$$
F_{\text{layer}} \approx 24 N_p d_v^2 + 4 N_p^2 d_v , \qquad F_E \approx L_v F_{\text{layer}} .
$$

第一项随 token 线性增长，第二项随 token 平方增长；动态分辨率让 $N_p$ 由输入像素决定，成本因此不是常数。

**阶段容量与配比**：单请求 GPU 时间为 $t_E,t_P,t_D^{\text{gpu}}$ 时，单池在利用率 $u$ 下容量 $C_i = n_i u/t_i$；三池均衡（$C_E=C_P=C_D=\lambda$）给出

$$
n_E : n_P : n_D = t_E : t_P : t_D^{\text{gpu}}, \qquad n_i = \frac{\lambda t_i}{u}.
$$

它只平衡平均负载，不保证尾延迟；编码器服务时间方差大，同均值下仍需冗余。

## 三阶段特征推导：Encoder、Prefill 与 Decode

先写请求 GPU 时间的表达式：

$$
t_E = \frac{n_{\text{img}} F_E}{\eta_E P_{\text{peak}}}, \qquad
t_P = \frac{2 P_{\text{LLM}} N_{\text{in}}}{\eta_P P_{\text{peak}}},
$$

$$
t_{\text{step}} \approx \frac{2 P_{\text{LLM}} + B \bar{N}_{\text{ctx}} L_{\text{kv}}}{\mathrm{BW}\,\eta_{\text{bw}}}, \qquad
t_D^{\text{gpu}} = \frac{N_{\text{out}}\, t_{\text{step}}}{B}.
$$

$2P_{\text{LLM}}$ 是 FP16 权重字节数；$\bar N_{\text{ctx}}$ 为 decode 平均上下文；$L_{\text{kv}}$ 由层数、KV 头数、头维和精度决定（32 层、8 KV 头、头维 128、FP16 时为 $2\times32\times8\times128\times2=131{,}072$ Byte=128 KiB/token）。$t_D^{\text{gpu}}$ 把整批一步的时间摊给单请求：批越大，权重读取被越多请求分摊，单请求 GPU 时间下降；但 KV 读取随 $B$ 线性增长，批过大后步时间重新上升。

**算术强度解释三阶段差异。** Roofline 拐点 $\mathrm{AI}^*=P_{\text{peak}}/\mathrm{BW}$；A100 80GB 为 $312\times10^{12}/(2.0\times10^{12})=156$ FLOP/Byte。Decode 每步每请求只推进一个 token，计算约 $2P_{\text{LLM}}$、至少读权重 $2P_{\text{LLM}}$ 字节（尚未计 KV），算术强度约 1 FLOP/Byte，比拐点低两个数量级，**强内存受限**，TPOT 对带宽、上下文和批大小敏感。Prefill 一次处理 $N_{\text{in}}$ 个 token，算术强度近似随 $N_{\text{in}}$ 增长，超过拐点后进入**计算受限**区，大 GEMM 更易获得高 MFU。编码器对 $N_p$ 个 patch 做投影与 MLP，$N_p$ 数百到数千，属**计算受限**，但有三点不同：只在请求初始化出现一次、生命周期短；分辨率/宽高比/张数可变，批次形状不齐；延迟由单张图耗时决定，难以像 prefill 一样用 chunk 切分平滑。

**干扰机制。** 共置单 GPU 上，编码器 kernel 占用 SM 时同刻 decode 无法推进，原本约 9–13 ms 的 TPOT 会被拉长；若 prefill 也未与 decode 分离，长 prefill 同样阻塞 decode。**EPD 解决的是编码器对 PD 的干扰，不自动消除 P 对 D 的干扰**，后者属于 [Prefill-Decode 分离](unit:sys.inf.distributed.pd)。

## 机制与流程：ViT 动态分辨率、缓存与 EPD 资源池

### 动态分辨率、批处理与预处理

固定分辨率（224/336）形状规整、易做 CUDA Graph，但压缩细节且浪费 padding。动态分辨率按原图计算 patch 网格，并把每图 token 限制在上限 $N_{\max}$ 内。图像边长翻倍时 patch 数变 4 倍，注意力项 $4N_p^2d_v$ 变 16 倍，因此服务系统必须处理：不同 $N_p$ 不能直接拼成规则张量，需按分辨率分桶、padding 到桶上限或用 varlen kernel；CUDA Graph 难以覆盖所有形状，SGLang 提供 `SGLANG_VIT_ENABLE_CUDA_GRAPH=1` 按序列长度捕获 ViT block 与 merger 以降低小 batch 低延迟负载的启动开销，但分辨率变化大时额外占显存；每批应按总 patch 数而非请求数设 token budget（[SGLang VLM Performance Tuning](source:sglang-vlm-performance-tuning-doc)，2026，官方文档）。

SGLang 文档把 prefill 前的开销分为主机/GPU 的**媒体预处理**（解码、缩放、patchify、特征传输，通常在 tokenizer 进程）与**视觉编码**（调度器侧 ViT 前向），并组合三层缓存：

| 层 | 位置与开关 | 命中跳过 | 作用 |
| --- | --- | --- | --- |
| 1 预处理缓存 | tokenizer 进程主机内存；`--mm-preprocess-cache-size-mb` | 媒体解码、缩放/patchify、哈希 | 多轮重发历史图像时省主机 CPU 与拷贝 |
| 2 Radix 前缀 KV | GPU KV 池；媒体区间用确定性 sentinel | 匹配轮次的 ViT 与 LLM prefill | 多轮对话与 Agent 循环的主加速 |
| 3 ViT 嵌入缓存 | 从 KV 池划出；`SGLANG_VLM_CACHE_SIZE_MB` | 仅 ViT 前向，仍跑 LLM prefill | 前缀缓存断裂（滑窗、截断、驱逐）时兜底 |

缓存键不是文件名：预处理缓存以原始媒体 sha256、处理器指纹（模型配置、预处理后端、视觉计划字段）与请求选项为键；前缀 KV 用媒体项的 256-bit 多模态身份生成 sentinel。文档指出，当预处理缓存预算小于工作集 $\text{active\_sessions}\times\text{live\_images\_per\_session}\times\text{cached\_bytes\_per\_image}$ 时，多轮会话每轮触碰全部历史图，LRU 会在再次使用前刚好淘汰最老项，命中率出现“working-set cliff”。另外，编码器默认在 CPU 预处理，共置服务在设备上预处理，两者嵌入略有差异；`SGLANG_ENCODER_IMAGE_PROCESSOR_USE_GPU=1` 可让分离编码器也走设备预处理，得到与共置一致的嵌入（[SGLang EPD Disaggregation](source:sglang-epd-doc)）——这是易被忽略的正确性条件。

### vLLM encoder disaggregation

vLLM 的实现有四个组件（[vLLM Encoder Disaggregation](source:vllm-epd-blog)）：**Proxy/Router** 从原请求抽取多模态输入，为每个媒体项创建编码任务；等待全部嵌入写入远程存储后，把只带图像哈希、不带像素的请求转给 PD 实例。**数据传输层**是远程 Encoder Cache（EC），同时作为编码 worker 与 PD worker 的共享传输介质。**EC Connector** 分 scheduler 侧与 worker 侧：前者判断本轮需加载/保存哪些嵌入并生成元数据，后者执行读写与运行时嵌入传输。**执行集成**通过 `ECConnectorModelRunnerMixin` 在模型运行器中注入加载/保存，调度器在迭代末尾构造 `ec_connector_metadata`；PD 侧在 prefill 前把嵌入注入缓存。流程上代理先查远程缓存（`has_caches`），未命中才编码。博客称原生 EPD（PR #25233）于 2025 年 11 月合入、随 0.11.1 提供；此前 vLLM 也有单节点混合并行 ViT DP + LM TP（视觉编码器数据并行、语言模型张量并行），工程改动小，但仍属同一实例，没有独立编码池与跨请求远程缓存。

### SGLang EPD 与异构 CPU+GPU EPD

SGLang 以“只启动一种角色”实现分离：编码器 `--encoder-only`，语言侧 `--language-only` 并通过 `--encoder-urls` 指定编码器；嵌入通过 `--encoder-transfer-backend` 传输，支持 `zmq_to_scheduler`、`zmq_to_tokenizer`、`mooncake`（默认自动按模型与 TP 大小选择）。外部路由器（如 Dynamo）可在语言 worker 运行 Rust 服务时接管编码器选择，请求带 `encoder_handoff` 指明编码器与模态部件。Mooncake 支撑的全局多模态嵌入缓存用 `--enable-mm-global-cache` 开启，重复图像可直接读已算好的 ViT 嵌入，无需重跑；它独立于传输后端，支持 CUDA 与 Ascend NPU，缓存的是多模态嵌入而非语言模型 KV cache。

异构 EPD 把部分视觉编码放到 CPU。SGLang 与 Dynamo 的设备感知加权路由（device-aware weighted router）引入能力比 $R$ 表示 GPU 相对 CPU 的单实例吞吐，按 GPU 池在途数 $I_{\text{gpu}}$ 与实例数计算 CPU 池预算：

$$
B_{\text{cpu}} = \frac{I_{\text{gpu}} N_{\text{cpu}}}{R N_{\text{gpu}}},
$$

$I_{\text{cpu}}<B_{\text{cpu}}$ 时路由到 CPU，否则到 GPU。博客实验为 4 路 CPU 编码器（Intel Xeon 6747P，AMX）加 1 路 GPU 编码器、4 张 L40S 做 PD；Qwen3-VL-8B-Instruct，8 张 1080p，输入/输出 128/256 token，QPS 1–2，$R=12$；报告相对纯 GPU EPD，P99 TTFT 与请求吞吐提升约 1.2–1.3 倍，P99 TPOT 降低约 1.3–30 倍（[SGLang Heterogeneous CPU + GPU EPD](source:sglang-hetero-epd-blog)，2026，官方工程博客，非同行评议；厂商博客自报，未独立复算）。其理由是 ViT 远小于语言模型且只在 prefill 前发生一次，易于插入异构 worker 而无需长期跨 worker 状态；CPU 池用集群闲置的头部节点扩容，边际成本低，预算公式防止 CPU 过载拖慢整体。

### 流水线与请求路径

EPD 让第 $N+1$ 个请求的 E 与第 $N$ 个请求的 P/D 重叠，文本请求绕过 E 直接进 PD。忽略网络与排队时，系统稳态吞吐由最慢阶段决定：

$$
C_{\text{sys}} = \min\left(\frac{n_E u}{t_E},\ \frac{n_P u}{t_P},\ \frac{n_D u}{t_D^{\text{gpu}}}\right).
$$

生产上请求混合会漂移（单图问答切到多图文），router 需感知队列与缓存命中，编码器池应能独立水平扩展。简化后的请求路径如下：

```text
输入: 请求 r = (text, media[]), 编码池 E, 路由 R, 远程嵌入存储 EC
输出: 流式输出 token
1  for each m in r.media:                       # 每个媒体项独立任务
2      key ← hash(m, processor_fingerprint, model_version)
3      if not EC.has(key): submit E_job(m, key)  # 未命中才编码
4  wait all E_job finished; EC stores embedding(key, embed)
5  r' ← (text, media_hashes, enc_refs)           # 不带原始像素
6  route r' to PD instance by queue / prefix affinity
7  PD: load embeddings from EC, replace placeholders, run prefill -> KV
8  decode loop: emit tokens; on finish release KV
复杂度: 未命中每图 O(L_v(24 N_p d_v^2 + 4 N_p^2 d_v))；命中仅 O(1) 查找加 O(N_v d_llm) 传输
```

## 手算示例：阶段耗时、配比与传输开销

说明性配置：A100 80GB（312 TFLOPS FP16、2.0 TB/s）；ViT $d_v=1024,L_v=24,P=16$，2×2 merger；4 张 640×640，$N_p=40\times40=1600$，$N_v=400$，共 1600 视觉 token；文本 400，$N_{\text{in}}=2000$；输出 150；LLM $P=4\times10^9$、FP16 权重 8 GB；KV 128 KiB/token；decode 批 $B=16$，$\bar N_{\text{ctx}}=2000+75=2075$；取 $\eta_E=25\%,\eta_P=30\%,\eta_{\text{bw}}=65\%$。

**编码器。** $d_v^2=1{,}048{,}576$；单层线性/MLP 项 $24\times1600\times1{,}048{,}576=40{,}265{,}318{,}400$ FLOP，注意力项 $4\times1600^2\times1024=10{,}485{,}760{,}000$ FLOP，单层 50.75 GFLOP，24 层约 1.218 TFLOP/图，四图 4.87 TFLOP。有效算力 $0.25\times312=78$ TFLOPS，$t_E=4.87/78=0.0625$ s=62.5 ms。

**Prefill。** $F_P=2\times4\times10^9\times2000=16.0$ TFLOP；有效算力 $93.6$ TFLOPS，$t_P=16/93.6=0.171$ s=171 ms。

**Decode。** 批内 KV 读取 $16\times2075\times131{,}072=4.351\times10^9$ Byte=4.35 GB，加权重 8 GB 共 12.35 GB；有效带宽 $1.3$ TB/s，$t_{\text{step}}=12.35/1300=9.50$ ms；150 步 1.425 s，按批 16 摊分 $t_D^{\text{gpu}}=1.425/16=89.1$ ms。

**配比。** 完全分池的均衡配比 $62.5:171:89.1\approx1:2.73:1.43$。以 $u=0.7,\lambda=1$ req/s 计，$n_E=0.089,n_P=0.244,n_D=0.127$，合计约 0.46 张 GPU 服务 1 req/s。若用 vLLM 式 1E3PD（PD 同池），单请求 PD 时间约 $171+89=260$ ms，1 张编码器容量 $1/0.0625=16$ req/s，3 张 PD 容量 $3/0.260=11.5$ req/s，编码器略富余；与 $t_E:(t_P+t_D^{\text{gpu}})\approx1:4.16$ 同量级。可见在四图 640×640 上，EPD 的收益主要不是“编码器算力大于 prefill”，而是去掉干扰、文本绕过与尾延迟稳定；分辨率或张数加大后比值会迅速偏向编码器。

**效率敏感性。** 若编码器因形状不齐、小 batch 仅达 $\eta_E=15\%$，prefill 大 GEMM 达 $\eta_P=40\%$，则 $t_E=26.0$ ms/图、四图 104 ms，$t_P=16/124.8=128$ ms，配比从 1:2.73 变为约 1:1.23。容量规划应先 profiler 实测各阶段 $\eta$，不要只按 FLOPs 估算。

**缓存与传输。** 4 图命中 3 张（$h=0.75$）时，编码平均节省 $0.75\times62.5=46.9$ ms，约 $0.067$ 张编码器 GPU（按 1 req/s、$u=0.7$）。每图嵌入按 400 token、LLM 隐藏维 2048、FP16 计为 $400\times2048\times2=1.64$ MB（约 1.56 MiB），四图 6.25 MiB；缓存 2 万张需约 30.5 GiB，必须配合 LRU/TTL 与分布式存储。传输 6.25 MiB 在 25/12.5/3.125 GB/s 链路上分别约 0.26/0.52/2.1 ms，相对编码与 prefill 可忽略；而 P→D 的 KV 为 $2000\times131{,}072=262{,}144{,}000$ Byte=250 MiB，三条链路分别需 10.5/21.0/83.9 ms，相当于 1.1/2.2/8.8 个 decode 步。因此**图像嵌入跨节点传输通常不是瓶颈，KV 的拓扑放置才是硬约束**：编码池可放较远节点或 CPU 池，P 与 D 应优先同节点 NVLink 或高带宽 RDMA。若升级到 1024×1024（$N_p=4096$），单图计算量约 $24\times4096\times1{,}048{,}576+4\times4096^2\times1024$ 每层 ≈171.8 GFLOP，24 层约 4.12 TFLOP/图，四图 16.5 TFLOP（640×640 的 3.39 倍），$\eta_E=25\%$ 下 $t_E=211$ ms，超过同配置 $t_P=171$ ms，主导阶段翻转。

## 变体与方案对比：从共置到异构 EPD

| 方案 | 资源池与并行 | 传输与缓存 | 主要收益 | 代价与边界 |
| --- | --- | --- | --- | --- |
| 全共置 | 单实例 E+P+D，ViT 与 LM 共享并行策略 | 本机显存传输，本地 prefix cache | 架构最简单，无跨池网络；小规模够用 | 编码器阻塞 decode；文本与多图互相干扰；资源比例僵硬 |
| ViT DP + LM TP | 单节点；ViT 在 TP rank 间复制，LM 张量并行 | 本机传输，无需独立 EC | 降 TTFT、提吞吐，工程改动小 | 同一实例内，不解决跨请求干扰与独立扩缩 |
| vLLM encoder disaggregation | E 池与 PD 池；常见 1E3PD；PD 内可再拆 | 代理路由 + 远程 EC；EC Connector | 文本绕过编码器；缓存跨请求复用；P99 更稳 | 需远程存储与连接器；PD 内 prefill 仍可能阻塞 decode |
| SGLang EPD | encoder-only 与 language-only，可接 PD 分离 | zmq/mooncake 传输；Mooncake 全局嵌入缓存 | 编码器独立扩缩；传输后端可选；三层缓存覆盖多轮 | 组件多；预处理设备差异改变嵌入；依赖 Mooncake 集群 |
| 异构 CPU+GPU EPD | 4 CPU + 1 GPU 编码器 + 4 GPU PD，$R=12$ | Dynamo 加权路由；NIXL 传输 | 利用闲置 CPU/AMX，边际成本低；P99 改善 | 单 CPU 编码慢、依赖 AMX 与模型适配；需校准 $R$ |

选择上，纯文本为主、偶尔小图时 EPD 的额外组件与跨池成本可能大于收益；每请求多图、分辨率大、图像重复率高或与文本混部且对 P99 敏感时更可能值得。判断依赖三个可测量：编码器占单请求 GPU 时间的比例、图像缓存命中率、共置时 decode 尾延迟被拉长的幅度。

## 常见误区、反例与失效条件

1. **误区：EPD 总是更快，配比越偏编码器越好。** vLLM 自己的数据显示短文本单图仅 23→24 QPS，长文本下编码器只占一小部分，收益主要来自解耦后的稳定性与文本绕过。纯文本或单张小图场景下独立编码池失去统计复用，还引入存储与路由开销；且 EPD 不解决 prefill 对 decode 的阻塞。

2. **误区：编码器也是 compute-bound，应该像 prefill 一样做张量并行。** SGLang 文档给出相反经验：ViT 远小于 LLM decoder，对 ViT 做张量切分每层加 all-reduce 而算力收益有限，因此提供 `--mm-enable-dp-encoder`，在 TP rank 间复制 ViT（dp_size=tp_size）以降低 TTFT。编码器每层参数小、token 少、单次执行短，通信与 kernel 启动占比高。

3. **误区：缓存命中只省时间，不影响正确性。** 嵌入取决于图像内容、处理器配置、模型权重与预处理设备；SGLang 文档说明 CPU 与设备预处理产生略有差异的嵌入。缓存键若不含 processor fingerprint 与模型版本，升级模型或改 resize 后可能返回旧嵌入；跨租户共享全局嵌入缓存还需键含租户/权限域，否则存在缓存侧信道与数据泄露风险。`--trust-mm-content-hashes` 应保持关闭，除非客户端可信。

4. **误区：缓存预算越大越好，LRU 会自动管理。** 预处理缓存小于活跃工作集时会出现 working-set cliff，命中率断崖式下降；ViT 嵌入缓存从 KV 池划出，调大 `SGLANG_VLM_CACHE_SIZE_MB` 会缩小 KV 池，可能引起 decode 期 KV 驱逐与重算，它只是前缀断裂时的兜底。

5. **误区：把平均 TTFT 或单次吞吐当作 EPD 收益。** vLLM 评测用 P99 TTFT/TPOT 定义 goodput：无 EPD 时多图负载在 12–14 QPS 附近 P99 TPOT 骤升 30–50% 并违反 SLO，EPD 推高失稳阈值。异构 EPD 博客报告的是 P99 与吞吐，且局限在 L40S、Qwen3-VL-8B、8×1080p、QPS 1–2；Ascend 910B 复现的吞吐提升为 5–20%，远小于 A100 倍数，说明硬件与模型依赖很强。

**其他失效条件**：图像 token 数极端大时编码与特征传输会压过 decode；远程 EC 存储往返延迟或吞吐不足会把省下的编码时间还给网络；编码器池冷启动（加载 ViT、编译内核）会放大突发首请求延迟；同图重复出现而缓存键不稳定会反复编码；跨节点 KV 走低速网络会吃掉 P→D 收益，需要拓扑放置与传输重叠（Mooncake/NIXL），而非只堆编码器节点。

## 2024 年后的前沿与开放问题

2025–2026 年 EPD 快速产品化：vLLM 于 2025 年 11 月宣布原生 encoder disaggregation 合入并随 0.11.1 提供，报告 4×A100 80GB 上 1E3PD 的 goodput 与 P99 数据，并在 4×Ascend 910B 32G 上复现同方向收益（[vLLM Encoder Disaggregation](source:vllm-epd-blog)，2025，官方工程博客）；vLLM-Omni 把阶段扩展到模态编码器、LLM 核心与模态生成器，并在路线图提出 encoder/prefill/decode/generation 完全分离（[vLLM-Omni](source:vllm-omni-blog)，2025，官方博客）。SGLang 文档提供 encoder-only/language-only、多传输后端与 Mooncake 全局多模态嵌入缓存（[SGLang EPD Disaggregation](source:sglang-epd-doc)，2026，官方文档），2026 年展示 4 CPU（Xeon AMX）+1 GPU 编码器+4 L40S PD 的异构 EPD 与设备感知加权路由（[SGLang Heterogeneous CPU + GPU EPD](source:sglang-hetero-epd-blog)，2026，官方博客）；调优文档把三层缓存、预处理工作集、特征传输、ViT DP 与 CUDA Graph 整理为可操作配置（[SGLang VLM Performance Tuning](source:sglang-vlm-performance-tuning-doc)，2026，官方文档）。这些是工程报告/文档而非同行评议论文，数字随模型、GPU、分辨率与 SLO 变化；应作机制与量级证据，而非普适承诺。

研究上，vLLM 博客把 ModServe（按模态与阶段解耦资源）与 encoder-decoder disaggregation 类工作列为先验，说明“模态/阶段感知配比”正成为研究问题。开放问题：(1) 请求混合动态变化时 E:P:D 最优比例与在线弹性扩缩，能否用排队与缓存命中模型在线求解；(2) 编码缓存的一致性、跨租户隔离、失效与版本升级如何不牺牲命中率；(3) CPU/NPU/GPU 异构池的能力比 $R$ 如何在线校准，预算公式在突发混流下是否稳定；(4) 动态分辨率的 token budget、admission 与 padding 浪费如何与缓存联合优化；(5) 端到端统一多模态 tokenizer/模型是否会移动编码器与 prefill 的边界；(6) 公开可复现的尾延迟与能耗数据仍少，应报告 GPU 型号、分辨率、图像数、并发与 SLO 口径。

## 自测与面试追问

以下 5 题按概念、计算、诊断到设计递进，用于自测，不是企业真题。

**1. 概念：同样是 compute-bound，为什么编码器不适合照搬 prefill 的张量并行？** 要点：ViT 参数量与每层计算远小于 LLM decoder，TP 每层引入 all-reduce 通信而算力收益有限；单次编码短，kernel 启动与通信占比高；动态形状使 CUDA Graph 与内核选择更复杂。SGLang 因此用 ViT 数据并行（`--mm-enable-dp-encoder`）。

**2. 计算：$d_v=1024,L_v=24,P=16$，640×640，2×2 merger，单图编码 FLOPs 与 A100（$\eta_E=25\%$）上的时间是多少？merger 影响哪部分？** 要点：$N_p=1600$；单层 50.75 GFLOP，24 层 1.218 TFLOP，$1.218/78=15.6$ ms。merger 后 $N_v=400$，减少 LLM prefill 的 token 数与 KV；ViT 自身对 1600 patch 的计算不变（除非 merger 之前截断层数）。

**3. 计算：四图配置下缓存命中率 50%、$\eta_E=25\%$，编码器与 PD 配比如何变化？250 MiB 的 KV 在 12.5 GB/s 链路上多久，相当于几个 decode 步？** 要点：平均 $t_E=31.3$ ms，比例约 1:5.5:2.8；1E3PD 下 E:(P+D) 从 1:4.16 变为 1:8.3，可缩减编码器或把预算给 PD。$262{,}144{,}000/(12.5\times10^9)=20.97$ ms，约 2.2 个 decode 步（9.5 ms/步）。

**4. 诊断：线上平均 TPOT 正常，但一有批量截图请求 P99 TPOT 就飙升，GPU 利用率也不低，先查什么？** 要点：查编码器是否与 decode 共置、PD 内 prefill 是否阻塞、单步延迟分布与队列、编码任务插入 decode 批的频率、prefill chunk、KV 传输是否与 decode 重叠、缓存命中与 LRU 抖动、长输入队头阻塞。修复方向：EPD/PD 分离、限制 prefill chunk、decode 优先级、缓存与路由预热、分辨率/token 上限。

**5. 设计：80% 文本 + 20% 多图（每请求 8 张 1080p）的负载如何配池、缓存与传输？** 要点：先按 1080p 估算 $N_p/N_v$ 与 token 上限，估三阶段时间与嵌入/KV 体积；文本绕过 E 池；按 $t_E:t_P:t_D$ 与 70% 利用率配池并留尾延迟冗余；缓存键含内容哈希/模型/处理器/租户，按工作集估容量；对齐三层缓存；编码器可跨节点，P/D 尽量同节点或高带宽 RDMA 并重叠 KV 传输；监控 P99 TTFT/TPOT、编码队列、命中率与每图 token 数；准备降级（限图/限 token/回退共置）。

## 参考资料

- [vLLM Encoder Disaggregation](source:vllm-epd-blog)：2025，官方工程博客（非同行评议）；1E3PD 的 goodput 与 P99 数据、EC 与连接器、A100 与 Ascend 配置。
- [SGLang EPD Disaggregation](source:sglang-epd-doc)：2026，官方文档；分离式编码器用法、多种传输后端与 Mooncake 全局多模态嵌入缓存。
- [SGLang Heterogeneous CPU + GPU EPD](source:sglang-hetero-epd-blog)：2026，官方工程博客（非同行评议）；CPU AMX 编码池、设备感知加权路由公式与 L40S 基准。
- [SGLang VLM Performance Tuning](source:sglang-vlm-performance-tuning-doc)：2026，官方文档；三层 VLM 缓存、工作集、特征传输、ViT DP、ViT CUDA Graph 与显存注意点。
- [vLLM-Omni](source:vllm-omni-blog)：2025，官方博客；模态编码器/LLM 核心/模态生成器的阶段拆分与完全分离路线图。

## 覆盖检查与边界

本单元覆盖第 1 单元全部要点：三阶段算力、显存与延迟特征差异（算术强度与配比推导）；ViT 动态分辨率、批处理与 encoder 输出缓存对成本的影响（$N_p,N_v$、三层缓存与工作集）；vLLM encoder disaggregation 与 SGLang EPD 的资源池/流水设计（代理/EC 连接器、encoder-only/language-only、传输后端、Mooncake 全局缓存、异构 CPU+GPU 与能力比路由）；多模态与纯文本混部的干扰与隔离（队头阻塞、文本绕过、P99 与 goodput）；EPD 传输开销与拓扑放置（图像特征与 KV 的字节/链路对比）。与相邻主题的分界：纯文本 LLM 服务的引擎与调度见 [推理引擎架构](topic:sys.inf.engine)、[服务指标、调度与容量](topic:sys.inf.serving)；goodput 与 KV 传输等通用 PD 原理见 [Prefill-Decode 分离](unit:sys.inf.distributed.pd)；KV 压缩、驱逐与分层见 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)；ViT 结构与动态分辨率见 [视觉表征与编码](topic:core.mm.vision)。扩散去噪与步缓存转 [扩散/视频生成推理的并行与缓存](unit:sys.inf.multimodal.diffusion)，全模态流式与双工转 [全模态与流式服务](unit:sys.inf.multimodal.omni)。

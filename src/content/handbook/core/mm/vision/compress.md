---
uid: core.mm.vision.compress
kind: unit
title: 视觉 token 压缩与多模态推理效率
description: 从视觉 token 的成本模型出发，推导重采样/查询式压缩、注意力与多样性驱动的 token 裁剪合并、嵌套式可变预算表示、动态分辨率与编码器解耦（EPD）的机制、收益与失效边界，并给出按任务分层的评估方法。
order: 5
reviewed: "2026-12-26"
status: published
---

## 问题动机与学习目标

多模态大模型的推理成本首先由**视觉 token 数量**决定。一张 $448\times448$ 的图像按 $14\times14$ 的 patch 切分得到 $32\times32=1024$ 个 token；若采用动态切块把 $1344\times1344$ 的图像切成 $3\times3$ 个子图再加一张全局缩略图，token 数会膨胀到约 $10\times1024=10240$。视频更极端：每秒 1 帧、每帧 256 个 token 的 60 秒视频就是 $15360$ 个 token，足以挤占整个上下文窗口与 KV cache。视觉 token 还带来三重成本：①**prefill 计算**随序列长度平方增长（注意力）或线性增长（FFN）；②**KV cache 显存**随 token 数与层数线性增长；③**延迟**影响首 token 时间（TTFT）与交互体验。因此，“如何在不损失关键视觉信息的前提下压缩视觉 token”是多模态算法工程师的核心能力，而不是推理团队的专属问题。

本单元是 [视觉表征与编码](topic:core.mm.vision) 的第 5 个单元。前四个单元讲 ViT 主干、动态分辨率、寄存器 token 与 token 预算接口；本单元聚焦**压缩方法与效率权衡**：重采样/查询式连接器、训练无关的 token 裁剪与合并、嵌套式可变预算表示、动态分辨率与窗口注意力，以及编码器解耦（encoder disaggregation）与缓存。与 [视觉语言模型](topic:core.mm.vlm) 的分工是：那里讲连接器如何把视觉信息接入 LLM 并训练；这里讲在给定 token 预算下如何选择、压缩与调度。与 [多模态与扩散推理服务](topic:sys.inf.multimodal) 的分工是：那里讲服务系统（EPD 分离、批处理、缓存）的工程实现；这里讲模型侧的 token 经济学与压缩算法。

学完本单元，你应当能够：

1. 写出视觉 token 数、注意力 FLOPs、KV cache 显存与延迟的成本模型，并做数量级手算。
2. 推导查询式重采样（Q-Former/Resampler）的交叉注意力压缩机制，解释信息瓶颈与 token 数选择。
3. 比较注意力驱动、相似度/多样性驱动与可学习 token 裁剪/合并的准则、训练成本与失效模式，解释“相关性陷阱”为何会放大幻觉。
4. 解释 Matryoshka 嵌套表示、动态分辨率/切块、窗口注意力与编码器解耦（EPD）如何在不同层面降低端到端成本。
5. 为给定任务（OCR、文档、计数、小目标、长视频、实时交互）设计 token 预算与压缩方案，并给出分层评估与回退条件。
6. 判断一个“压缩 4 倍仍不掉点”的宣称需要哪些对照（token 数、分辨率、训练数据、评估集、延迟口径）才能成立。

## 定义、符号与假设

**视觉 token**：视觉编码器输出的 patch 级或区域级特征向量序列，记作 $V\in\mathbb{R}^{N_v\times d}$，其中 $N_v$ 为 token 数、$d$ 为隐藏维度。对 ViT，$N_v=(H/p)(W/p)+1$（含 CLS token）；对动态切块，$N_v=\sum_{i=1}^{m}(h_i/p)(w_i/p)+N_{\text{global}}$；对视频，$N_v=T\cdot N_{\text{frame}}$（$T$ 为采样帧数）。

**压缩算子**：把 $N_v$ 个 token 映射为 $N_c<N_v$ 个 token 的算子 $C:\mathbb{R}^{N_v\times d}\to\mathbb{R}^{N_c\times d}$。按是否可学习分为：①**参数化重采样**（Q-Former、Perceiver Resampler、卷积/池化投影）；②**训练无关选择**（按注意力、相似度、多样性或空间覆盖保留子集）；③**结构化压缩**（动态分辨率、切块、窗口注意力、帧采样）；④**系统级解耦**（encoder 独立部署、输出缓存、EPD 分离）。压缩率 $r=N_v/N_c$，压缩后信息损失用任务指标、重建误差或互信息下界度量。

**成本模型假设**：设 LLM 层数为 $L$、隐藏维度 $d$、注意力头数 $h$、KV 头数 $h_{kv}$、精度字节数 $b$（FP16 为 2，FP8 为 1）。视觉 token 与文本 token 一起进入自注意力；为简化，忽略因果掩码对视觉前缀的差异，按全注意力估算。假设视觉编码器只运行一次（每图/每帧），LLM prefill 与 decode 的成本由总序列长度 $N=N_v+N_t$ 决定；实际系统还受批处理、内存带宽与 kernel 效率影响，数量级估算用于比较方案而非精确预测。

| 符号 | 含义 | 典型取值/备注 |
| --- | --- | --- |
| $H,W$ | 输入图像高、宽 | 动态分辨率下可变 |
| $p$ | patch 大小 | ViT 常用 14 或 16 |
| $N_v$ | 视觉 token 数 | 单图数百到上万 |
| $N_t$ | 文本 token 数 | 提示与输出 |
| $N_c$ | 压缩后视觉 token 数 | $N_c=r^{-1}N_v$ |
| $L,d,h_{kv}$ | LLM 层数、维度、KV 头数 | 决定 KV 显存 |
| $b$ | 每元素字节数 | FP16=2，FP8=1 |
| $T$ | 视频采样帧数 | 与帧率、时长相关 |

## 推导、原理与机制

### 1. 视觉 token 的成本模型

**注意力 FLOPs**：对长度 $N$ 的序列，单层自注意力的 QK 与 AV 两次矩阵乘约为 $4N^2d$ FLOPs（忽略 softmax 与投影），$L$ 层为 $4LN^2d$；FFN 约为 $8LNd^2$（按 2 个 $d\times4d$ 矩阵乘、前向 2 倍计）。当 $N\ll d$ 时 FFN 主导，当 $N$ 与 $d$ 可比或更大时注意力主导。视觉 token 把 $N$ 从 $N_t$ 推到 $N_t+N_v$，注意力项按 $(1+N_v/N_t)^2$ 增长。

**KV cache 显存**：每层每个 token 需存 K 与 V，共 $2N h_{kv} d_{\text{head}} b=2N d_{kv} b$ 字节（$d_{kv}=h_{kv}d_{\text{head}}$ 为 KV 维度）。$L$ 层为 $2LN d_{kv} b$。以 $L=32$、$d_{kv}=1024$、$b=2$ 为例，每 token 的 KV 为 $2\times32\times1024\times2=131072$ 字节，即 128 KiB；$N_v=10240$ 的视觉前缀就占 $1.25$ GiB，且随并发请求线性放大。

**延迟分解**：TTFT 约等于视觉编码器前向 + LLM prefill（受 $N$ 与算力影响）+ 调度/传输；decode 阶段每 token 延迟受 KV 读取带宽影响。压缩视觉 token 同时降低 prefill FLOPs 与 KV 显存，因此对 TTFT 与并发吞吐都有收益；但若压缩算子本身很重（如大 Resampler）或需要额外前向，收益会被抵消。

**信息论视角**：设视觉输入 $X$、压缩表示 $Z=C(V)$、任务答案 $Y$。理想压缩保留 $I(Z;Y)$ 而丢弃与任务无关的信息。压缩率越高，$I(Z;Y)$ 的上界越低；当任务需要细粒度信息（OCR、计数、小目标定位）时，$I(Z;Y)$ 对 $N_c$ 更敏感。这解释了为什么“通用 VQA 不掉点”不能推出“OCR 不掉点”。

### 2. 重采样与查询式压缩

**Q-Former/Resampler 机制**：引入 $N_q$ 个可学习查询 $Q\in\mathbb{R}^{N_q\times d}$，通过交叉注意力从视觉特征 $V$ 读取信息：$Q'=\mathrm{Attn}(Q, V, V)$，输出 $N_q$ 个 token。计算复杂度为 $O(N_q N_v d)$，与 $N_q$ 线性相关；当 $N_q\ll N_v$ 时压缩率 $r=N_v/N_q$。BLIP-2 的 Q-Former 用 $N_q=32$ 把数百个 patch 压到 32 个 token；Flamingo 的 Perceiver Resampler 用固定数量 latent 处理任意数量图像。

**信息瓶颈**：查询数 $N_q$ 决定容量上限；交叉注意力是软选择，若查询没有覆盖某些区域（如小字、表格线），信息不可恢复。训练时 Q-Former 常与对比/生成/匹配多任务联合训练，使查询学到任务相关特征；但下游任务变化时，固定查询可能成为瓶颈。**MLP 投影**保留全部 $N_v$ 个 token，不做压缩，信息损失最小但成本最高；**池化/卷积下采样**（如 $2\times2$ 平均池化）简单但会模糊细节；**像素 shuffle/空间合并**按固定网格合并，适合均匀场景但对稀疏文本不友好。

**动态查询/自适应重采样**：让 $N_q$ 随图像复杂度或任务变化（如按文本相关性选择区域），可在相同平均预算下保留更多关键信息；代价是需要额外的打分器或两阶段推理。

### 3. 训练无关的 token 裁剪与合并

**注意力驱动选择**：在 LLM 的某层（常为第 2–4 层）计算文本 token 对视觉 token 的注意力分数 $a_i=\sum_{t\in\text{text}} \mathrm{Attn}(t, v_i)$，保留 top-$k$ 个视觉 token。FastV 类方法在浅层剪掉大量视觉 token，后续层只处理保留子集。优点是无需训练、即插即用；缺点是注意力分数受层数、头数与提示影响，且浅层注意力未必反映最终答案所需信息。

**相似度/多样性驱动合并**：计算视觉 token 之间的余弦相似度，合并冗余 token（如 ToMe 式 bipartite soft matching 或聚类中心），保留代表 token。VisionZip 观察到视觉 token 存在大量冗余，保留少量显著 token 加少量上下文 token 即可维持通用 VQA；LLaVA-PruMerge 用注意力稀疏性自适应保留重要 token 并合并其余 token。合并会改变 token 的空间结构，需要重新计算位置编码或保留位置元数据。

**相关性陷阱与幻觉**：2026 年的研究（[The Relevance Trap](source:token-pruning-hallucination-2026)）发现，按“与问题的相关性”裁剪 token 会形成自我确认循环：模型只保留与已有猜测一致的视觉证据，丢掉反驳证据，从而放大幻觉。也就是说，压缩准则本身会改变模型的证据分布；**保留多样性/覆盖度**（如空间网格覆盖、聚类中心、随机保留一部分）比单纯 top-k 相关性更稳健。评估压缩时必须同时看幻觉指标（POPE、HallusionBench）与视觉必要性（Blind/反事实测试），而不只是平均准确率。

**可学习压缩**：用轻量打分器或策略网络学习保留哪些 token（如基于答案损失的梯度、强化学习选择），可以针对任务优化；代价是训练信号可能过拟合评估集，且打分器本身增加推理开销。**嵌套表示**（[Matryoshka Multimodal Models](source:matryoshka-mm-2024)）训练一个编码器使前 $k$ 个 token 即可解码出不同粒度的表示，推理时按预算截断，避免为每个预算单独训练。

### 4. 动态分辨率、窗口注意力与编码器解耦

**动态分辨率/切块**：按图像纵横比与内容选择切块数，使 token 数随信息密度变化。Qwen2.5-VL 引入窗口注意力（window attention）让 ViT 在原生分辨率下保持计算可控，并用动态 FPS/绝对时间编码处理长视频（[Qwen2.5-VL](source:qwen25vl-2025)）。动态切块提升 OCR/小目标，但 token 数上限需要显式预算（如最大像素数、最大 token 数），否则长尾请求会拖垮服务。

**编码器解耦（EPD）**：视觉编码器的计算特征与 LLM prefill/decode 不同（无 KV cache、批处理形状不同、显存需求不同）。把 encoder、prefill、decode 拆到独立资源池（vLLM encoder disaggregation、SGLang EPD），并对 encoder 输出做缓存，可减少相互干扰、独立扩缩容（[vLLM EPD](source:vllm-epd-blog)）。代价是传输 encoder 输出（$N_v\times d$ 的激活）带来带宽开销，需要压缩/量化或同机部署；缓存命中率取决于图像复用率（同一图片多轮问答、多请求共享）。

**端到端预算分配**：给定延迟/显存预算，选择“分辨率—切块数—压缩率—帧数—批大小”的组合是一个约束优化问题。经验上，OCR/文档优先保分辨率与局部 token；通用 VQA 可提高压缩率；视频优先降帧率与空间分辨率，再用时序聚合；实时交互优先小模型 + 低分辨率 + 流式编码。

```text
choose_visual_budget(image_or_video, task, latency_slo, memory_budget):
    estimate N_v(resolution, patch, tiles, frames)        # 成本模型
    if task in {ocr, document, chart, small_object}:
        keep_resolution(); compress = light_or_none()     # 保细节
    elif task in {general_vqa, caption, retrieval}:
        compress = resampler_or_prune(target_ratio)       # 可到 4-16x
    elif task == video:
        reduce_fps(); spatial_pool(); temporal_merge()    # 先时序后空间
    check KV = 2 * L * (N_v_compressed + N_t) * d_kv * b <= memory_budget
    check TTFT <= latency_slo; fallback if violated
    evaluate on stratified suite: OCR / counting / grounding / hallucination / long-video
```

## 示例：一张 1344×1344 图像的 token 预算手算

设 ViT patch $p=14$，输入 $1344\times1344$。单张全局图 token 数 $N_v=(1344/14)^2=96^2=9216$。若采用 $3\times3$ 动态切块，每个子图 $448\times448$，token 数 $(448/14)^2=32^2=1024$，加全局缩略图（假设缩到 $448\times448$）共 $N_v=9\times1024+1024=10240$。

**成本**：设 LLM $L=32$、$d=4096$、$d_{kv}=1024$、FP16（$b=2$）、文本 $N_t=256$。总序列 $N=10496$。KV cache 显存 $=2\times32\times10496\times1024\times2\approx1.376\times10^9$ 字节 $\approx1.28$ GiB（单请求）。注意力 FLOPs（prefill）$\approx4\times32\times10496^2\times4096\approx5.9\times10^{13}$，即约 59 TFLOPs；若 A100 有效算力 150 TFLOPs/s，仅注意力约 0.39 秒（未计 FFN、编码器与内存带宽）。

**压缩后**：若用 4 倍压缩把 $N_v$ 降到 2560，总序列 $N=2816$。KV 显存降为 $2\times32\times2816\times1024\times2\approx3.69\times10^8$ 字节 $\approx352$ MiB，约为原来的 27%；注意力 FLOPs 降为 $4\times32\times2816^2\times4096\approx4.16\times10^{12}$，约为原来的 7%。可见**压缩视觉 token 对注意力与 KV 的收益是超线性的**（因为 $N^2$ 与 $N$ 同时下降），但对 FFN 只线性。

**质量权衡**：若任务是小字 OCR，4 倍压缩可能把每个字符对应的 patch 数降到不足以辨认；若任务是一般场景问答，4 倍压缩可能只损失 1–2 个点。下表给出一个假设的分层评估模板（数值为示例，不是实测结论）：

| 任务层 | 原始 token | 4× 压缩 | 16× 压缩 | 主要风险 |
| --- | --- | --- | --- | --- |
| 通用 VQA | 基准 | 轻微下降 | 明显下降 | 细节与计数 |
| OCR/文档 | 基准 | 可能下降 | 严重下降 | 小字、表格线 |
| 定位/grounding | 基准 | 下降 | 严重下降 | 坐标精度 |
| 幻觉（POPE） | 基准 | 可能上升 | 明显上升 | 相关性陷阱 |
| 长视频 | 基准 | 收益大 | 收益大但漂移 | 时序事件丢失 |

## 对比、变体与权衡

| 方法族 | 代表 | 是否训练 | 压缩率 | 信息损失 | 适用与风险 |
| --- | --- | --- | --- | --- | --- |
| MLP 投影（不压缩） | LLaVA | 训练投影 | 1× | 最小 | 成本高；高分辨率/视频不可行 |
| 查询式重采样 | Q-Former、Perceiver Resampler | 训练查询 | 4–32× | 中–高（瓶颈） | 固定预算；细节任务弱 |
| 池化/卷积下采样 | 空间池化、pixel shuffle | 无/轻 | 2–8× | 中 | 简单；文本/小目标模糊 |
| 注意力裁剪 | FastV 类 | 无 | 2–8× | 中 | 即插即用；浅层注意力偏差 |
| 相似度合并 | ToMe、VisionZip、PruMerge | 无/轻 | 2–8× | 中 | 冗余利用；破坏空间结构 |
| 可学习选择 | 打分器/RL 选择 | 训练 | 自适应 | 低–中 | 任务适配；过拟合与开销 |
| 嵌套表示 | Matryoshka MM | 训练 | 可变 | 可控 | 一个模型多预算；训练成本 |
| 动态分辨率/切块 | Qwen2-VL/2.5-VL、InternVL | 训练 | 自适应 | 低（高分辨率） | 提升 OCR；token 上限需控制 |
| 编码器解耦/缓存 | vLLM EPD、SGLang EPD | 系统 | 不改 token | 无 | 吞吐/隔离；传输与缓存开销 |

**权衡原则**：①先问任务需要什么信息（文本细节、空间关系、时序事件、全局语义），再选压缩族；②压缩率不是越高越好，需在分层评估上找拐点；③训练无关方法适合快速验证，参数化方法适合固定预算产品；④系统级解耦与模型压缩正交，可叠加；⑤任何压缩都要报告 token 数、延迟、显存与质量/幻觉的联合变化。

## 误区、反例与局限

- **“平均 VQA 不掉点，所以压缩无损。”** 平均分掩盖任务异质性；OCR、计数、定位、幻觉往往先退化。必须分层评估并报告最差子群。
- **“按问题相关性保留 token 最合理。”** 相关性准则会自我确认，丢掉与当前猜测不一致的证据，放大幻觉（[The Relevance Trap](source:token-pruning-hallucination-2026)）；需要覆盖度/多样性约束与反事实测试。
- **“token 压缩只影响速度，不影响能力。”** 压缩改变模型可见的证据分布，可能改变推理路径、校准与安全行为；需要同时评估能力、幻觉与安全。
- **“动态切块越多越好。”** token 数随切块数平方增长，长尾高分辨率请求会拖垮延迟与显存；必须设最大像素/token 预算与降级策略。
- **“编码器解耦一定更快。”** 传输 encoder 输出、缓存失效与调度开销可能抵消收益；需按图像复用率、请求分布与网络带宽测算。
- **“压缩率可以跨模型/任务直接迁移。”** 不同视觉塔、LLM 规模、训练数据与评估集的敏感度不同；一个模型上的 4× 结论不能直接外推到另一个模型。

## 研究前沿与开放问题

证据说明：本单元引用包含预印本、技术报告与工程博客；阅读时请区分同行评议结论、预印本宣称与系统实现细节，并核对版本与评测口径。

- **任务感知与自适应压缩**：按问题、区域或难度动态分配 token 预算；用强化学习或可微选择学习压缩策略，并防止对评估集过拟合。
- **压缩与幻觉/校准的交互**：相关性裁剪、合并与池化如何改变证据分布、置信度与拒答行为；如何设计覆盖度约束与反事实评估。
- **原生分辨率与长视频**：窗口注意力、时序 token 合并、事件级采样与流式编码；如何在流式/因果约束下压缩而不丢关键事件。
- **系统—模型协同**：EPD 分离、encoder 输出缓存、量化与传输压缩、批处理调度；端到端 SLO 下的联合优化。
- **统一模型中的视觉 token**：理解与生成共享 tokenizer 时，压缩对生成保真与理解精度的影响；离散视觉 token 的码本效率。
- **评估方法**：建立压缩专用的分层基准（OCR、计数、定位、幻觉、长视频、安全）与统计口径，报告 token 数—质量—延迟的帕累托前沿。

开放问题：① 是否存在任务无关的“信息充分”压缩下界，如何估计？② 压缩准则如何避免自我确认与证据丢失？③ 动态分辨率与压缩如何联合优化以适配不同纵横比与视频？④ 编码器解耦与缓存的最优资源配比如何随请求分布变化？⑤ 压缩后的模型如何保持校准与安全行为？

## 自测与面试追问

1. 写出 $1344\times1344$ 图像在 $p=14$、$3\times3$ 切块下的 token 数，并估算 $L=32,d_{kv}=1024$、FP16 时的 KV 显存与注意力 FLOPs；压缩 4 倍后各降为多少？（提示：$N_v=9\times1024+1024$；KV 与 $N$ 线性、注意力与 $N^2$ 相关。）
2. Q-Former 与 MLP 投影的压缩机制有何不同？为什么 Q-Former 在 OCR 任务上可能吃亏？（提示：固定查询的交叉注意力瓶颈；MLP 保留全部 patch。）
3. 注意力裁剪、相似度合并与嵌套表示各自的训练成本与失效模式是什么？为什么“按问题相关性裁剪”会放大幻觉？（提示：自我确认、证据覆盖、反事实测试。）
4. 设计一个视频理解服务的 token 预算方案：给定 60 秒视频、延迟 2 秒、单卡 80GB，如何选择帧率、分辨率、压缩率与批大小？如何验证没有丢关键事件？（提示：先时序后空间；分层评估；事件召回。）

## 参考文献与延伸阅读

- [Qwen2.5-VL Technical Report](source:qwen25vl-2025)：原生动态分辨率、窗口注意力与长视频理解。
- [InternVL3](source:internvl3-2025)：开放多模态模型的训练与测试时配方。
- [LLaVA-PruMerge](source:llava-prumerge-2024) 与 [VisionZip](source:visionzip-2024)：自适应 token 裁剪与冗余利用。
- [Matryoshka Multimodal Models](source:matryoshka-mm-2024)：嵌套式可变 token 预算表示。
- [The Relevance Trap](source:token-pruning-hallucination-2026)：相关性裁剪导致幻觉的机制与警示。
- [Encoder Disaggregation for Scalable Multimodal Model Serving](source:vllm-epd-blog)：编码器解耦与缓存的服务视角。
- 关联阅读：[视觉表征与编码](topic:core.mm.vision)、[视觉语言模型](topic:core.mm.vlm)、[多模态与扩散推理服务](topic:sys.inf.multimodal)、[KV Cache 压缩](topic:sys.inf.kvcache)、[多模态评估](topic:core.mm.eval)。

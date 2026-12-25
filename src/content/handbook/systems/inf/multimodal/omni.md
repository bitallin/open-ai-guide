---
uid: sys.inf.multimodal.omni
kind: unit
title: "全模态与流式服务"
description: "从全模态输入输出 token 化与阶段依赖出发，推导流式/双工服务的首包延迟、背压、取消与会话容量，比较 vLLM-Omni 与 SGLang 组件，建立实时性指标与阶段级 SLO 的监控方法。"
order: 3
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

全模态模型把文本、图像、音频、视频作为任意输入，并输出文本、语音、图像或视频。Qwen2.5-Omni 技术报告给出的定义是：一个端到端多模态模型，能感知文本、图像、音频、视频，同时以流式方式生成文本与自然语音；为支持流式多模态输入，音频与视觉编码器采用 block-wise 处理，并用 TMRoPE 把音视频按时间戳交错对齐；输出侧采用 Thinker-Talker 架构，Thinker 做文本生成，Talker 是双轨自回归模型，直接利用 Thinker 的隐藏表示产生音频 token，并用滑动窗口 DiT 受限感受野来降低首包延迟（[Qwen2.5-Omni Technical Report](source:qwen25omni-2025)，2025，技术报告/预印本，非同行评议）。vLLM-Omni 的发布博客把需求归纳为三个转变：真正的全模态处理、超越自回归（DiT 等并行生成模型）、异构模型管线（单请求可调用多个异构组件，如多模态编码、AR 推理、扩散生成）；为此它把模态编码器、LLM 核心与模态生成器拆成阶段，以 `OmniStage` 抽象和流水执行组织（[vLLM-Omni](source:vllm-omni-blog)，2025，官方博客，非同行评议）。

这些能力给服务系统带来与文本 LLM 不同的难点。第一，**输出不再是一条 token 流**：同一请求可能同时产生文本 token、音频 token 与视频帧，各自有不同速率、时间基与解码器；第二，**阶段依赖更复杂**：Talker 依赖 Thinker 的隐藏表示，codec 依赖音频 token，视频帧依赖扩散/VAE 阶段，任何一段慢都会沿链传导；第三，**实时与双工**：语音对话要求首包在数百毫秒内到达，用户可在模型说话时打断（barge-in），系统必须背压、缓冲与取消；第四，**会话长且多模态**：多轮对话反复重发历史图像/音频，缓存从“前缀 token”扩展到预处理、视觉嵌入、音频编码与阶段产物。vLLM-Omni 博客也把“阶段间流水线重叠”列为性能关键：一个阶段计算时其他阶段不应空闲。

学完本单元，你应能：

1. 描述全模态输入/输出的 token 化路径，以及模态编码器、LLM 核心、模态生成器与 codec 的组织方式。
2. 画出 Thinker-Talker、DiT 与流式音频的阶段依赖图，列出每段输入、输出、并行方式与失效模式。
3. 推导首包延迟、流式吞吐、背压稳定条件与中断延迟，计算会话容量，理解缓冲与背压权衡。
4. 比较 vLLM-Omni 的 OmniStage/流水执行与 SGLang 的 EPD + Diffusion 组件组合，给出适用场景。
5. 设计多模态会话缓存与阶段级 SLO 监控，识别“高吞吐仍卡顿”“取消不彻底”“缓存过大”等误区。

## 先修、直觉与适用边界

先修：[多模态编码器与 EPD 分离](unit:sys.inf.multimodal.encoder)（编码器特征、EPD 与多模态缓存）、[扩散/视频生成推理的并行与缓存](unit:sys.inf.multimodal.diffusion)（去噪步与视频 RTF）、[服务指标、调度与容量](topic:sys.inf.serving)（TTFT、TPOT、排队与 goodput）、[语音与音频模型](topic:core.mm.audio)（音频编码、codec 与实时语音）、[统一多模态与任意到任意](topic:core.mm.unified)（离散/混合 token 与统一建模）、[推理引擎架构](topic:sys.inf.engine)。纯文本 LLM 服务的引擎与指标归 [推理引擎架构](topic:sys.inf.engine) 与 [服务指标、调度与容量](topic:sys.inf.serving)；PD 分离通用原理归 [Prefill-Decode 分离](unit:sys.inf.distributed.pd)；KV 压缩与分层归 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)。本单元聚焦**多阶段编排、流式/双工、实时性与会话级缓存**，不重复编码器 EPD 或扩散缓存内部机制。

直觉上，全模态服务像一间直播配音室：多个输入间（音频、视频、文本）由各自的转写员转成稿件，编剧（Thinker）边写台词，配音演员（Talker）拿到一句就录一句，混音与编码器（codec）把声音打成可播放的包，导播台负责缓冲、在用户插话时立刻喊停并清空已排队的片段。流式像水管：上游产得多、下游消得慢，缓冲就会涨；缓冲空了而播放还在继续，就出现“断音”（underrun）。类比的边界：GPU 不能像人一样随时暂停某一个工位而不影响其他会话；批处理会把多个会话的步进绑在一起，一个长 prefill 或大 batch 会同时推高所有会话的延迟；网络与客户端缓冲不在服务端控制之内，服务端必须按最坏网络与客户端缓冲设计。

## 定义、符号与假设

| 符号 | 含义 | 单位与口径 |
| --- | --- | --- |
| $m$ | 模态：文本、图像、音频、视频 | 枚举 |
| $\mathcal{E}_m,\mathcal{G}$ | 模态编码器、模态生成器 | 模块 |
| $r_t,r_a$ | 文本 token 速率、音频 token 速率 | token/s；音频速率由 codec 决定 |
| $t_q,t_{\text{enc}},t_{\text{prefill}}$ | 排队、模态编码、prefill 时间 | s |
| $t_{\text{th}},t_{\text{talk}},t_{\text{codec}},t_{\text{net}}$ | Thinker 首步、Talker 首块、codec、网络时间 | s |
| $T_{\text{TTFA}},T_{\text{TTFF}}$ | 首音频包、首视频帧延迟 | s |
| $T_{\text{int}}$ | 用户打断到播放停止的延迟 | s |
| $B,Q$ | 批大小、客户端/服务端音频缓冲占用 | 条、token 或 ms |
| $t_{\text{step}}(B)$ | 音频/文本解码步时间随批大小的函数 | s |
| $C$ | 缓冲区容量 | token 或 ms |
| $p_h$ | 某阶段缓存命中率 | 无量纲 |
| $\rho$ | 利用率 | 无量纲 |

**假设**：算例使用说明性参数而非某模型实测。音频示例取 $r_a=25$ token/s（每 token 对应 40 ms 音频），具体 codec 的速率、帧长与重叠窗口以模型配置为准；GPU 取单卡 80GB 级、FP16，且 Thinker 与 Talker 的资源分配单独标注。所有目标延迟均标注为“示例目标”，不同产品与网络条件差异很大。

**定义（流式与双工）**：流式指模型在完整输出生成前就持续返回可分块消费的片段（文本增量、音频包、视频帧）；双工指输入与输出可同时进行（用户可在模型说话时继续说话或打断）。与“离线批量生成后一次返回”相比，流式把端到端时间拆成 **首包延迟**（用户感知的启动延迟）与 **持续吞吐**（能否跟上播放/实时速率）。双工还要求取消与背压语义在会话级正确。

**定义（首包延迟 TTFA）**：

$$
T_{\text{TTFA}} = t_q + t_{\text{enc}} + t_{\text{prefill}} + t_{\text{th,first}} + t_{\text{talk,first}} + t_{\text{codec}} + t_{\text{net}} .
$$

$t_{\text{talk,first}}$ 是生成第一段可解码音频块的时间；Qwen2.5-Omni 用滑动窗口 DiT 限制感受野以降低这一项。视频/图像场景对应 $T_{\text{TTFF}}$，把 Talker 与 codec 换成扩散首帧或 VAE 首块的时间。

**定义（流式速率与重叠）**：Thinker 以速率 $r_T$ 产生文本/隐藏状态，Talker 以速率 $r_K$ 消费并产生音频 token，则稳定输出速率为

$$
r_{\text{out}} = \min(r_T, r_K), \qquad
T_{\text{stream}} \approx T_{\text{fill}} + \max\left(\frac{N_T}{r_T},\ \frac{N_K}{r_K}\right),
$$

其中 $T_{\text{fill}}$ 是首块前的管线填充时间。实时播放要求 $r_{\text{out}} \ge r_a$（音频）或 $\ge f_v$（视频帧率）。若串行执行“等 Thinker 全部完成再启动 Talker”，总时间约为 $N_T/r_T + N_K/r_K$，比并行重叠差一个阶段；流式/双工的核心价值就是把二者重叠，同时让首包只依赖首段而非全文。

**背压模型**：把缓冲占用按离散步更新，

$$
Q_{k+1} = \min\bigl(Q_{\max},\ \max(0,\ Q_k + (r_{\text{in}} - r_{\text{out}})\Delta t)\bigr).
$$

平均稳定需要 $\mathbb{E}[r_{\text{out}}] \ge \mathbb{E}[r_{\text{in}}]$；即使均值满足，突发与批处理抖动也会让 $Q$ 瞬时触底（underrun）或触顶（overflow，需丢弃/拒绝/降级）。背压可向上游传播：暂停 Thinker 批、降低 Talker 步频、缩小 batch、拒绝新会话，或允许客户端缓冲吸收。

**中断延迟**：

$$
T_{\text{int}} = t_{\text{detect}} + t_{\text{sched}} + t_{\text{abort}} + t_{\text{flush}} .
$$

$t_{\text{detect}}$ 是语音活动/打断检测，$t_{\text{abort}}$ 是取消在途 GPU 步骤的传播时间，$t_{\text{flush}}$ 是清空服务端与客户端已缓冲音频的时间。缓冲越大，抗抖动越强，但 $t_{\text{flush}}$ 与用户感知打断延迟越差，这是实时语音服务的一个基本权衡。

**定义（会话缓存）**：跨轮保存的预处理结果、模态嵌入、前缀 KV、音视频 codec 状态或生成产物；键应包含内容哈希、模态、模型/处理器版本、时间戳/位置信息（如 TMRoPE 的时间对齐）与租户域。阶段级 SLO 则把端到端目标拆到每个阶段的分位数与队列等待，便于定位。

## 全模态 token 化与阶段依赖机制

### 输入侧：模态编码器组织

不同模态的 token 化路径不同，但最终都要对齐到语言模型的 token/嵌入空间：

- **文本**：标准 tokenizer，直接进入 LLM。
- **图像**：预处理（缩放、归一化、patchify）后经 ViT 编码，再经投影/merger 变成视觉 token 或连续嵌入；动态分辨率下每图 token 数可变，需 token 上限与分桶。
- **音频**：波形 → 帧/梅尔特征 → 音频编码器；流式输入时采用 block-wise 编码，块大小决定首包延迟与上下文质量；编码器可以是 Whisper 类或模型自带的音频 encoder。
- **视频**：解码帧 + 音频轨道；视频帧可按块进入视觉编码器，时间戳需要与音频对齐。Qwen2.5-Omni 的 TMRoPE 把音频与视频按时间交错排列并引入时间对齐的位置编码，使模型能同步理解音视频；服务侧若做前缀缓存，位置/时间戳必须成为缓存键的一部分，否则截断或拼接会破坏位置语义。
- **输出**：文本 token 经 LM head；语音由 Talker/音频生成器产生音频 token，再经 codec 解码为波形；图像/视频由 DiT 产生隐变量，再经 VAE 解码为像素或视频块。

这套组织的关键不是“把几个 encoder 接起来”，而是**每类编码器有不同的并行最优策略与缓存语义**：ViT 适合数据并行与形状分桶（见上一单元），音频编码器常按时间块流式处理，视频还要处理帧率与时间戳；把它们的输出统一成 token/嵌入序列后，LLM 才能在一次 prefill 中消费。若模态很多，prefill 的输入 token 数会随图像/视频/音频时长增长，KV 与 prefill 成本随之上升，需要 token budget 与截断/摘要策略。

### 输出侧：阶段依赖图

| 阶段 | 输入 | 输出 | 依赖 | 典型并行/优化 | 失效模式 |
| --- | --- | --- | --- | --- | --- |
| 媒体预处理 | 原始音视频/图像 | 特征/帧 | 无 | 主机 CPU/GPU 并行、预处理缓存 | CPU 受限、抖动、内存膨胀 |
| 模态编码 | 特征/块 | 嵌入/token | 预处理 | 编码器 DP、ViT CUDA Graph、EPD | 分辨率/时长可变、阻塞 PD |
| LLM prefill | 文本 + 模态 token | KV、首 token | 编码器 | TP、chunked prefill、前缀缓存 | 长输入阻塞 decode |
| Thinker decode | KV + 上一步 token | 文本 token、隐藏状态 | 自回归 | 连续批处理、投机解码 | 长回答延迟 Talker 启动 |
| Talker/音频生成 | Thinker 隐藏/文本块 | 音频 token | 依赖 Thinker 输出块 | 批处理、滑动窗口 DiT、流式解码 | 批次步延迟导致 underrun |
| 扩散/视频生成 | 条件/隐变量 | 图像/视频隐变量 | 条件编码、步循环 | USP/缓存/少步蒸馏 | 步数长、显存大、首帧慢 |
| codec/VAE 解码 | token/隐变量 | 波形/像素/帧 | 分块输入 | 分块解码、GPU/CPU codec | 解码块延迟、音画不同步 |
| 传输与播放 | 数据包 | 用户感知 | 网络/客户端缓冲 | 抖动缓冲、重传/丢包策略 | 网络抖动、打断延迟、缓冲欠载 |

依赖决定流水线能重叠到哪里：视频生成不依赖 Talker；音频生成依赖 Thinker 的隐藏状态或文本块，因此 Thinker 只要产生足够前缀，Talker 就可以开始；codec 依赖音频 token 的块；播放依赖 codec 包与网络。**首包延迟由最慢的“关键路径”决定，而不是各阶段平均延迟之和**（若阶段间可流水重叠）；但首块本身仍要串行走完“编码→prefill→Thinker 首步→Talker 首块→codec→网络”。压首包要优先优化这条关键路径上的最长项，而不是平均吞吐。

## 流式/双工调度、背压与取消

### 调度对象与阶段编排

vLLM-Omni 把单个请求可能调用的异构组件统一为阶段：模态编码器（ViT、Whisper 等）、LLM 核心（一个或多个语言模型，复用 vLLM 的 AR 能力，输出文本与隐藏状态）、模态生成器（DiT 与解码头等）。其架构是“完全解耦的管线”，允许按阶段动态分配资源，并用流水执行让阶段重叠；`OmniStage` 是支持 Qwen-Omni、Qwen-Image 等模型的抽象；发布版本 vllm-omni v0.11.0rc 基于 vLLM v0.11.0，提供 OpenAI 兼容 API 与 Hugging Face 集成（[vLLM-Omni](source:vllm-omni-blog)，2025，官方博客）。路线图包括扩散并行（DP/TP/SP/USP）、缓存加速（TeaCache/DBCache）、量化/稀疏注意力、encoder/prefill/decode/generation 的完全分离以及硬件插件化。

SGLang 侧则把能力拆在两组组件里：VLM/多模态输入用 EPD（`--encoder-only`/`--language-only`、多传输后端、Mooncake 全局多模态嵌入缓存、异构 CPU+GPU EPD），图像/视频生成用 SGLang Diffusion（`ComposedPipelineBase` 与 `PipelineStages`，如 `DenoisingStage`、`DecodingStage`；USP、CFG 并行、TP；复用 SGLang 调度器与 `sgl-kernel`；提供 OpenAI 兼容 API、CLI 与 Python 接口）。服务编排层（如 Dynamo 的设备感知加权路由与 SGLang 的 router）负责把请求分发到编码器、语言 worker 与生成 worker。也就是说，全模态服务在 SGLang 体系里是**组件组合**而非单一开关：编码器池、PD 池、扩散池分别扩缩，由路由与调度协同。SGLang 文档强调 EPD 可与既有 PD 分离集成形成三层架构；异构 EPD 用能力比 $R$ 的设备感知路由在 CPU/GPU 编码器间分配在途请求（[SGLang EPD Disaggregation](source:sglang-epd-doc)；[SGLang Heterogeneous CPU + GPU EPD](source:sglang-hetero-epd-blog)，2026，官方文档/博客，非同行评议）。

无论哪套实现，全模态调度都要解决三个与纯文本不同的耦合问题：

1. **阶段步调不同**：Thinker 按文本 token（可能十几毫秒一级），Talker 按音频 token（数十毫秒一级），扩散按去噪步（数百毫秒一级）；快阶段会被慢阶段反压，慢阶段也会因批处理把延迟传给快阶段。
2. **多路输出共享同一请求**：文本与语音需要对齐（说到哪、显示哪），图像/视频与文本可能有条件关系；取消必须同时停止所有分支并释放各自资源。
3. **输出时间基不同**：文本无固定时钟，音频有 40 ms/块的播放时钟，视频有 33 ms/帧（30 fps）时钟；服务端需要按时钟或缓冲水位调度，而不是按“生成完再发”。

### 背压、缓冲与取消

生产端（Thinker/Talker/扩散）可能快于消费端（codec/网络/播放），也可能因批处理与抢占突然变慢。背压策略包括：暂停上游调度（不再向 Thinker 取新 token）、缩小 batch 以降低单步延迟、降级（降低帧率/音频码率、跳过缓存步）、拒绝新会话或把会话移出 GPU、以及用客户端抖动缓冲吸收短时波动。缓冲水位 $Q$ 应按时间（ms）而不是 token 数监控，因为不同 codec/分辨率的时间基不同；当 $Q$ 接近 $Q_{\max}$ 时暂停上游，$Q$ 接近 0 且仍在播放时标记 underrun，触发加急/降级/告警。

取消（barge-in）要求**阶段级可取消**：调度器要能在迭代边界中止 Thinker decode、Talker 音频生成、扩散去噪步与 VAE 分块解码，释放 KV/显存/缓存引用，并通知 codec 丢弃未播放缓冲；同时阻止已提交但未执行的 GPU 工作继续占用算力。仅仅关闭 HTTP/WebSocket 连接通常不够：GPU 侧批可能仍会跑完当前步甚至整个去噪循环，造成算力浪费与会话泄漏。取消延迟 $T_{\text{int}}$ 的优化点包括：在客户端/边缘做 VAD 及时检测、在调度器给可打断请求较高优先级、把取消信号传到所有 stage、缩短批步、限制客户端缓冲；同时要注意已发送 token 的幂等与回滚，避免用户打断后旧文本/音频继续流出。

下面的伪代码概括流式会话的调度、背压与取消（省略批调度细节）：

```text
输入: 会话 s, 流式输入块, Thinker, Talker, codec, 客户端缓冲上限 C
输出: 音频/文本/视频包; 可在任意时刻取消
1  on input chunk: preprocess + encode; append to session; 若无活跃任务则 start prefill
2  loop:
3      text, hidden ← Thinker.step()        # 按 token/块产生，可批处理
4      audio_tok ← Talker.step(hidden)      # 依赖 Thinker 隐藏/文本块
5      pkt ← codec.decode(audio_tok)        # 分块解码为波形
6      while client_buffer() > C: backpressure()  # 暂停上游或降批/降级
7      send pkt
8      if interrupt_detected: cancel(Thinker, Talker, codec); flush(buffer); release(KV); return
9  if EOS: finish; 按策略保留或清理会话缓存
复杂度: 每 token/块步进由模型与批决定；背压检查 O(1)，取消需传播到所有活跃阶段
```

### 会话缓存与阶段级 SLO 监控

多模态会话缓存至少包括：媒体预处理缓存（原始 sha256 + 处理器指纹）、模态嵌入缓存（ViT/音频编码结果）、前缀 KV（含媒体 sentinel 与 TMRoPE 时间戳）、生成产物/音频 codec 状态。键必须把“内容、模型、处理器、时间/位置、租户”纳入；多轮会话重发历史图像/音频时，若前缀 KV 命中可跳过编码与 prefill，若前缀断裂则依赖嵌入缓存兜底。与纯文本类似，缓存预算应按活跃会话工作集估算，否则会出现 LRU 在下一轮前淘汰最老项、命中率断崖下降；但全模态的工作集更大：一张 1080p 截图的预处理张量在 SGLang 文档示例中约 24 MiB，而 400 token 的视觉嵌入在隐藏维 2048、FP16 下约 1.56 MiB；KV 更重（每 token 128 KiB 量级）。因此缓存预算要分层：主机预处理缓存通常最大，嵌入缓存次之，GPU KV 池最贵，应优先保留热点前缀与可复用嵌入。

阶段级 SLO 监控应覆盖：排队时间、各模态预处理与编码延迟（P50/P95/P99）、prefill 延迟、Thinker 首 token 与每 token 延迟、Talker 每块延迟与音频 token 速率、codec 解码延迟、扩散每步延迟与首帧、网络/客户端缓冲水位、underrun 率、中断延迟、取消后 GPU 浪费、每阶段批大小与排队、缓存命中率（按层）、每模态错误率与拒绝率。端到端指标包括 TTFT、TTFA、TTFF、整段完成时间、实时因子/每秒帧、goodput（在阶段 SLO 同时满足下的会话/请求速率）。只报“平均 TTFA”会掩盖 P99 的长尾与 underrun；只报 GPU 利用率会掩盖“在跑被取消的批”或“在等播放缓冲”的空转。

## 手算示例：TTFA、会话容量与中断延迟

**例 1：语音对话首包延迟。** 设一次语音提问进入时排队 5 ms，音频 block-wise 编码 30 ms，Thinker prefill 100 token、吞吐 2000 token/s 即 50 ms，Thinker 首 token 15 ms，Talker 首音频块（滑动窗口 DiT）40 ms，codec 解首个块 10 ms，网络 25 ms。则

$$
T_{\text{TTFA}} = 5+30+50+15+40+10+25 = 175\ \text{ms}.
$$

若采用“等 Thinker 生成完整 100 个文本 token 再启动 Talker”，Thinker 需 $100\times15=1500$ ms，之后 Talker 还要生成整段 8 s 语音（200 个音频 token，按 18 ms/token 生成约 3.6 s）才能开始播放，首包延迟将达数秒；流式重叠下首包只取决于首段（175 ms），整段生成时间约为填充 175 ms 加 $\max(1.5\ \text{s}, 3.6\ \text{s})$ 即约 3.8 s，而 8 s 音频的播放时长大于生成时长，说明**生成快于实时**（RTF 约 $8/3.6=2.2$ 倍），用户不会听到断音（前提是缓冲与网络稳定）。若 Talker 与 Thinker 串行而非重叠，整段时间约 $1.5+3.6=5.1$ s；重叠节省约 1.3 s，且首包从秒级降到百毫秒级。这个例子也说明优化重点：TTFA 175 ms 中 Talker 首块 40 ms 与 prefill 50 ms 最大，压缩它们（滑窗 DiT、缓存/预填、模型量化）比优化总吞吐更直接。

**例 2：实时音频会话容量。** 仍取 $r_a=25$ token/s，即每 40 ms 播放需要 1 个音频 token。设 Talker 在批大小 $B$ 下单步时间（产生每个会话 1 个 token）为

$$
t_{\text{step}}(B) = 8 + 0.28B\ \text{ms}.
$$

实时不欠载要求 $t_{\text{step}}(B) \le 40$ ms，即 $B \le (40-8)/0.28 = 114.3$，取 $B_{\max}=114$；此时步时间 39.9 ms，几乎贴着 40 ms，缓冲余量很小，工程上应留 20–30% 余量，例如取 $B=80$（$t=30.4$ ms，余量 24%）。若调度或模型使斜率变为 0.4 ms/会话，则 $B \le (40-8)/0.4=80$，同样余量下只取约 56。显存校验：每会话 800 token KV，按 128 KiB/token 为 100 MiB，114 会话约 11.1 GiB；8B 模型 FP16 权重 16 GB、音频解码器约 2 GB，合计约 29.1 GB，可放进 80 GB 卡，说明**实时约束（步时间）先于显存约束成为容量上限**。若把 Thinker 与 Talker 放在同一张卡，步时间包含两者且互相争抢，$t_{\text{step}}$ 上升、会话数下降；把 Thinker 与 Talker 分池（或按阶段配比）能用更多 GPU 换更低单步延迟与更平滑的尾延迟，这与 EPD 的解耦思路一致。

**例 3：多轮截图会话的缓存占用。** 设 96 个活跃会话、每会话 8 张 1080p 截图；按 SGLang 文档示例，Qwen-VL 类处理器缓存 1080p 截图的模型精度像素值约 24 MiB/张，则预处理缓存工作集约 $96\times8\times24\ \text{MiB}=18{,}432\ \text{MiB}\approx18.0\ \text{GiB}$（SGLang 文档按实际张量给出约 18.4 GiB，量级一致）；若改用较小预算，多轮重发会导致 LRU cliff。视觉嵌入按 400 token、隐藏维 2048、FP16 计 1.56 MiB/张，96×8 约 1.17 GiB，比预处理缓存小约 15 倍；但前缀 KV 为 $96\times8\times400=307{,}200$ token，每 token 128 KiB，约 $307{,}200\times131{,}072=4.03\times10^{10}$ Byte ≈37.5 GiB，是三者的最大项。这说明 GPU KV 池是会话规模的主要约束，必须配合前缀驱逐、分层 KV/offload（见 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)）与 token 上限；嵌入缓存虽便宜，也不能替代前缀 KV 对“跳过 prefill”的贡献。

**例 4：缓冲与打断延迟权衡。** 设服务端+客户端缓冲共 200 ms。用户打断时：VAD 检测 80 ms、调度器撤销 5 ms、取消 GPU 步 10 ms、冲刷/丢弃在途缓冲约 100 ms，合计约 195 ms，即 $T_{\text{int}}\approx80+5+10+100=195$ ms。若缓冲设为 100 ms，抗抖动能力下降（更容易 underrun），按一半在途估算冲刷约 50 ms，打断延迟可降至约 $80+5+10+50=145$ ms；若缓冲 300 ms 且不主动 flush，打断延迟可能超过 300 ms。可见 $Q_{\max}$ 是“抗 underrun”与“打断响应”之间的显式 SLO 取舍，不能只按经验设大。

## 方案对比：请求式、流式与双工；vLLM-Omni 与 SGLang 组件

| 模式 | 返回方式 | 典型指标 | 主要挑战 | 适用场景 |
| --- | --- | --- | --- | --- |
| 请求式（一次性） | 全部生成完再返回 | 端到端延迟、单张/整段 | 首包慢；长作业占卡；无法打断 | 离线批处理、非交互图像/视频 |
| 流式文本 | token 增量 | TTFT、TPOT | 与后端多模态阶段的衔接 | 聊天、语音字幕 |
| 流式语音/双工 | 文本 token + 音频包，可同时听/说 | TTFA、音频速率、underrun、打断延迟 | 阶段依赖、背压、取消、音画同步 | 实时语音助手、同传 |
| 流式视频/图像 | 首帧 + 后续帧/块 | TTFF、RTF、帧率 | 去噪步串行、VAE/传输抖动 | 视频生成预览、交互式编辑 |

| 维度 | vLLM-Omni | SGLang 组件组合（EPD + Diffusion） |
| --- | --- | --- |
| 抽象 | `OmniStage` 阶段抽象；模态编码器、LLM 核心、模态生成器 | 编码器/语言 worker 分离（encoder-only/language-only）；扩散管线 `PipelineStages` |
| 调度与流水 | 完全解耦管线，阶段流水重叠；路线图含完整阶段分离 | 复用 SGLang 调度器；EPD 可与 PD 分离集成；设备感知加权路由（Dynamo） |
| 多模态缓存 | 作为模态阶段与 vLLM 能力的一部分；扩散缓存 TeaCache/DBCache | 三层 VLM 缓存、Mooncake 全局多模态嵌入缓存、Radix 前缀 KV、会话缓存 |
| 扩散/视频 | 支持 DiT 生成器、并行与缓存路线图（DP/TP/SP/USP、量化/稀疏） | SGLang Diffusion：USP、CFG 并行、TP、`sgl-kernel`、FastVideo 生态 |
| 流式输出 | 面向文本/语音/图像/视频的统一 API 与 OpenAI 兼容层 | 通过音频/扩散组件与路由编排流式；实时语音需另行组合 Talker/codec 类组件 |
| 适用与边界 | 需要统一多模型阶段与异构生成的一体化管线 | 已有 SGLang EPD/PD/Diffusion 部署，按组件组合与扩缩；工程团队需自行编排流式 |

需要强调：vLLM-Omni 是 2025 年底发布的相对较新的项目（v0.11.0rc 基于 vLLM v0.11.0），其路线图中的并行、缓存与完全分离能力处于演进中，具体版本支持需核对文档；SGLang 侧的 EPD/Diffusion/异构 EPD 也主要是 2025–2026 的官方文档与博客证据，属于工程报告而非同行评议。两者不是“谁替代谁”，而是不同抽象层次：一个提供阶段抽象与统一管线，另一个把阶段拆成可独立扩缩的 worker 与成熟引擎组件。

## 常见误区、反例与失效条件

1. **误区：全模态只是“多接几个 encoder”。** 输出侧有音频 codec、扩散/VAE、文本多头；阶段之间存在 Thinker→Talker、条件→噪声、codec→播放等依赖；时间基与速率不同；还需要流式、背压、取消与会话缓存。只加 encoder 不解决首包、underrun 与打断问题，也无法解释为什么多阶段引擎要做流水线与阶段级资源分配。

2. **误区：平均吞吐高于实时速率就不会卡顿。** 实时性取决于 P99 步延迟、队列抖动、批处理波动与网络；均值 $r_{\text{out}}>r_a$ 仍可能在某个大 batch 或长 prefill 时欠载，导致音频断续。必须用缓冲水位、underrun 率与阶段 P99 监控，并按余量设计容量（上例中 114 会话贴边，工程上应取 80）。

3. **误区：取消请求就是断开连接。** 断开连接只停止网络传输；GPU 上未完成的 decode 步、Talker 音频生成、扩散去噪、VAE 块可能继续执行，浪费算力并占用显存/KV；已缓冲的音频还会继续播放。需要阶段级取消、缓冲 flush、资源释放与幂等语义，并度量“取消后浪费的 GPU 时间”与 $T_{\text{int}}$。

4. **误区：会话缓存越长越好，只按 token 前缀管理。** 全模态会话的预处理张量（1080p 约 24 MiB/图）、视觉嵌入（约 1.56 MiB/图）与 KV（每 400 token 约 50 MiB/图）量级差异大；只缓存前缀 KV 可能在滑窗/截断/驱逐时失效，只缓存预处理又无法跳过 prefill。缓存键要含内容、模型、处理器、时间戳/位置与租户；TMRoPE 等时间对齐位置编码使“同图不同时间”可能需要不同位置语义，不能简单复用旧 KV。LRU 工作集不足时命中率会断崖下降。

5. **误区：用文本 LLM 的 TTFT/TPOT 直接衡量体验。** 语音对话更关心 TTFA、音频 token 是否跟上实时、underrun、打断延迟与自然度；视频更关心首帧与 RTF。TTFT 只覆盖到第一个文本 token，不包含 Talker 首块、codec 与网络；TPOT 也不反映音频块节奏或双工打断。应定义阶段级 SLO 与端到端多指标，并按 P50/P95/P99 报告。

6. **误区：动态路由“哪台空闲就发哪台”即可。** 异构设备（CPU 编码器、GPU PD、扩散池）能力差数量级，且缓存有亲和性；若不按能力比与在途预算路由，CPU 池过载会拖慢整体，或把同一会话的后续请求发到没有缓存的实例导致缓存失效。SGLang/Dynamo 的能力比 $R$ 与 $Q_{\text{in-flight}}$ 预算、缓存感知路由都是针对这一点。

**其他失效条件**：流式输入块太大会拉高首包延迟，太小则编码开销与重算比例上升；音频/视频 block 边界与位置编码不一致导致音画不同步；多路输出共享 GPU 时 Talker 批步被 Thinker 长 prefill 拉长；客户端缓冲设置与服务端 backpressure 不匹配；跨机房部署让网络抖动超过缓冲余量；会话缓存未按模型版本失效导致旧嵌入/旧 KV 污染；N 个阶段各自满足 SLO 但端到端 P99 因串联/排队叠加而超标。

## 2024 年后的前沿与开放问题

2025–2026 年的代表性进展集中在模型与引擎两侧。模型侧，[Qwen2.5-Omni](source:qwen25omni-2025)（2025，技术报告/预印本，非同行评议）给出 Thinker-Talker、TMRoPE、block-wise 音视频编码器与滑动窗口 DiT 流式解码，报告在 Omni-Bench 等基准上具竞争力、流式语音合成在鲁棒性与自然度上优于多数流式/非流式基线；报告同时说明 Thinker/Talker 端到端训练与推理，这为服务侧“文本与语音并行流式”提供了模型基础。引擎侧，[vLLM-Omni](source:vllm-omni-blog)（2025，官方博客，非同行评议）把模态编码器、LLM 核心、模态生成器统一到阶段管线并给出完全分离路线图；[vLLM-Omni Diffusion Cache](source:vllm-omni-diffusion-cache-blog)（2025，官方博客）把 TeaCache/Cache-DiT 用于图像生成与编辑；[SGLang Diffusion](source:sglang-diffusion-blog)（2025，官方博客）提供图像/视频扩散管线与 USP/CFG/TP 并行；[SGLang EPD](source:sglang-epd-doc)（2026，官方文档）与[异构 CPU+GPU EPD](source:sglang-hetero-epd-blog)（2026，官方博客）把编码器分离、全局多模态嵌入缓存与异构路由带到生产配置。这些材料多为官方工程报告/文档，缺第三方复现，且模型、GPU、分辨率、并发与指标口径不统一。

开放问题：(1) **统一调度**：如何在同一个调度器中同时管理 AR token、音频 token、扩散步与流式输入块，既满足各阶段 SLO 又保持 GPU 利用率；(2) **完整双工**：真正的同时听/说（而非轮次式打断）需要何种模型与协议，取消、回声消除、音画同步与打断延迟如何联合优化；(3) **阶段级资源配比与弹性**：Thinker/Talker/编码器/扩散池的比例随会话类型变化，能否用解析排队模型与在线校准（如能力比 $R$）自动扩缩；(4) **缓存一致性**：TMRoPE/时间戳、模型版本、处理器配置与租户隔离如何进入缓存键，跨轮截断/滑窗下如何避免陈旧 KV；(5) **实时视频与长会话**：单卡 RTF≥1 的视频、长时语音会话的显存与缓存预算、分层 KV/offload 与流式解码的协同；(6) **评测与可复现**：TTFA、首帧、underrun、打断延迟、自然度/时序一致性的统一定义与公开 trace 仍缺乏，厂商博客单点数据难以比较；(7) **硬件与协议**：codec 加速器、NPU/GPU 异构、WebRTC/客户端缓冲协同，以及多租户实时公平性。

## 自测与面试追问

以下 5 题按概念、计算、诊断到设计递进，用于自测，不是企业真题。

**1. 概念：流式输出与“全部生成完再返回”在延迟上的本质差别是什么？Thinker-Talker 为什么要同时存在？** 要点：流式把时间拆为首包与持续吞吐，首包只需关键路径上的首段；非流式要等完整输出，延迟随输出长度增长。Thinker 生成文本与隐藏表示，Talker 用隐藏表示生成音频 token，二者可流水重叠；若串行等 Thinker 完成再让 Talker 开始，首包与整段都会被拉长，且 Talker 与 Thinker 共享/竞争 GPU，需要阶段调度与资源配比。

**2. 计算：按例 1 的参数，TTFA 是多少？若 Talker 首块从 40 ms 降到 25 ms、其他不变，TTFA 变成多少？若 Talker 改为等 Thinker 生成 50 个文本 token（15 ms/token）再启动，首包至少增加多少？** 要点：$5+30+50+15+40+10+25=175$ ms；Talker 首块 25 ms 时 160 ms；等待 50 token 需 $50\times15=750$ ms，首包至少增加约 750 ms（还未计随后首块与 codec）。

**3. 计算：$r_a=25$ token/s，$t_{\text{step}}(B)=8+0.28B$ ms；实时的最大批大小是多少？若要求 25% 余量，批大小取多少？若每会话 KV 800 token（128 KiB/token）、模型权重 16 GB、解码器 2 GB，80 GB 卡上哪个约束先到？** 要点：$t_{\text{step}}\le40$ ms 得 $B\le114$；25% 余量指步时间不超过播放间隔的 75%，即 $t_{\text{step}}\le30$ ms，$B\le(30-8)/0.28=78.6$，取 78。显存：114×100 MiB≈11.1 GiB，加 18 GB 约 29.1 GB，远小于 80 GB，故实时步时间约束先到。

**4. 诊断：语音对话 P50 TTFA 正常，但在并发升高时出现音频断续，GPU 利用率约 85%，如何定位与修复？** 要点：查 Talker 步时间 P99 与批大小/排队、Thinker prefill 是否抢占 Talker、音频缓冲水位与 underrun 率、网络抖动、是否与扩散/视频共享 GPU、取消后是否仍有残留批占卡。修复：限制 batch 或分池、给 Talker 实时优先级、缩短 prefill chunk、缓冲水位自适应/扩缓冲（权衡打断延迟）、降级码率/步数、准入控制、阶段级 SLO 告警。

**5. 设计：要上线一个“文本+语音+可打断”的实时助手，给出阶段划分、缓存、指标与取消语义。** 要点：阶段：音频块编码、Thinker prefill/decode、Talker 音频生成、codec、传输/播放；可拆池（编码器/Thinker/Talker）或按能力配比；流式输入 block、滑动窗口/少步音频生成降首包；缓冲按 20–30% 余量、按 ms 监控；取消需 VAD 检测、调度器传播、GPU 步中止、flush 缓冲、释放 KV/缓存、幂等；指标：TTFA、Thinker/Talker 步延迟、音频 token 实时率、underrun、打断延迟、goodput、缓存命中、取消浪费；会话缓存分层并含内容/模型/处理器/时间戳/租户键；SLO 按阶段与端到端 P95/P99 定义并做容量规划。

## 参考资料

- [vLLM-Omni](source:vllm-omni-blog)：2025，官方博客（非同行评议）；OmniStage、模态编码器/LLM 核心/模态生成器、流水执行与完全分离路线图。
- [Qwen2.5-Omni Technical Report](source:qwen25omni-2025)：2025，技术报告/预印本（非同行评议）；Thinker-Talker、TMRoPE、block-wise 编码器与滑动窗口 DiT 流式解码。
- [SGLang Diffusion](source:sglang-diffusion-blog)：2025，官方工程博客（非同行评议）；图像/视频扩散的管线抽象、并行与接口。
- [SGLang EPD Disaggregation](source:sglang-epd-doc)：2026，官方文档；分离式编码器的启动、传输选项与共享嵌入缓存。
- [SGLang Heterogeneous CPU + GPU EPD](source:sglang-hetero-epd-blog)：2026，官方博客（非同行评议）；以能力比 $R$ 在 CPU/GPU 编码器间分配在途请求的案例。

## 覆盖检查与边界

本单元覆盖第 3 单元全部要点：全模态输入/输出 token 化与模态编码器组织（文本/图像/音频/视频到 token/嵌入，输出经 Talker/codec/DiT/VAE）；流式/双工输出的阶段依赖、背压与取消（依赖表、$Q$ 递推、$T_{\text{int}}$、阶段级取消与缓冲权衡）；vLLM-Omni/SGLang 的组件与调度（OmniStage/流水线/路线图；SGLang EPD+Diffusion+异构路由的组件组合）；实时性指标（首包/首帧/每秒帧/RTF/打断延迟）与容量规划（TTFA 分解、会话容量与实时约束）；多模态会话缓存与阶段级 SLO 监控（预处理/嵌入/KV 三层量级、缓存键、监控项）。边界说明：引擎架构与纯文本调度属 [推理引擎架构](topic:sys.inf.engine)，通用指标与容量属 [服务指标、调度与容量](topic:sys.inf.serving)；PD 分离原理属 [Prefill-Decode 分离](unit:sys.inf.distributed.pd)；KV 压缩与分层属 [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)；编码器 EPD 与 ViT 缓存细节属 [多模态编码器与 EPD 分离](unit:sys.inf.multimodal.encoder)；扩散步缓存与并行属 [扩散/视频生成推理的并行与缓存](unit:sys.inf.multimodal.diffusion)。本单元只讲多阶段编排、流式/双工、实时性与会话级缓存。

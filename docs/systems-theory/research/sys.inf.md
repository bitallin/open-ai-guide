# sys.inf 调研笔记

> **落地后记**：调研时点为 9 个主题、36 个知识单元；知识树重构后最终为 13 个主题、55 个单元（新增 `sys.inf.kvcache`、`sys.inf.reasoning`、`sys.inf.moe`、`sys.inf.multimodal` 四主题，以及 engine.kernels/quant.lowbit/spec.mtp/distributed.context/serving.lora/reliability.determinism 六个单元）。下文快照数字保留为调研起点。

## 调研方法与日期

- 调研日期：2026-12-25。
- 读取范围：`src/data/knowledge/domains/systems.json` 的 `sys.inf` 分支（9 个主题、36 个知识单元，含主题 summary/aliases/requires/related、单元 summary/keypoints/sources）；`src/data/knowledge/sources.json` 中绑定到 `sys.inf` 的 30 个来源及全量 1029 条来源的标题/摘要过滤；`storylines.json` 的 `story.sys.inf`、`paths.json` 中 `inference`/`ai-infra` 路径；`docs/systems-theory/content-brief.md`。
- 联网检索：
  - 使用 `python3 scripts/arxiv.py search` 对主题关键词做检索（相关性 + 提交日期），过程中遭遇 arXiv API 并发 429；已完成的检索结果用于发现候选。使用 `python3 scripts/arxiv.py ids` 分两批核对 56 个 arXiv 编号（36 + 20），核对字段含标题、作者、提交日期、`comment`/`journal_ref`。**已核对**的编号直接写入下文；未能核对的候选（例如部分 2026 年 12 月预印本、Star Attention/xDiT 等编号因笔误未命中）标注「待核验」或不列入。
  - 使用 `curl -sL` 访问官方页面核对标题与存在性（vLLM 文档与博客、SGLang 文档与 LMSYS 博客、TensorRT-LLM 文档、llama.cpp/MLC-LLM/DeepSeek 开源仓库、NVIDIA Dynamo、ExecuTorch、ONNX Runtime GenAI、Ray Serve LLM、AIBrix、llm-d、MLPerf、CS336、MLSysbook 等）。官方文档/博客均以实际返回标题为准。
- 证据标记：**已核对** = `scripts/arxiv.py ids` 返回并与标题一致；**检索命中** = 仅由 `scripts/arxiv.py search` 返回（标题/日期来自返回，但未逐条 ids 核对）；**待核验** = 仅有间接线索，未确认。

---

## 现有覆盖评估

### 总体判断

现有 `sys.inf` 的知识树以「KV cache → 批处理/内存 → 引擎 → 量化 → 投机解码 → 分布式/PD → 服务指标 → 端侧 → 可靠性」组织，覆盖了 2022–2024 年 LLM 推理系统的主干，来源以 OSDI/SOSP/MLSys/ICML/NeurIPS 论文和官方文档为主，单元摘要与 keypoints 准确度总体较高。主要问题是：

1. **主体停留在 2024 年基线**：vLLM V1（2025-01）、SGLang v0.4/v1.0、EAGLE-3（2025）、MTP、DeepSeek-R1 类推理负载、Agent 工作流、KV 分层缓存（HiCache/LMCache）、FP4/NVFP4、确定性推理、缓存侧信道等在现有 36 个单元中几乎缺席。
2. **KV 主题只覆盖「容量/分页/前缀/量化」，缺少「驱逐/稀疏/offload/生命周期」**：H2O、SnapKV、StreamingLLM、Quest、MInference、NSA、InfiniGen、CacheGen、CacheBlend、EPIC、HiCache 等没有单元与来源。
3. **多租户与多模型服务不完整**：LoRA 只在 `sys.inf.engine.ecosystem` 的 keypoint 出现，未绑定 Punica/S-LoRA；MoE 专家并行只在 `distributed.inference-tp` 一段 keypoint 提及，未绑定 DeepSeek-V3/DeepEP/EPLB；路由单元只绑定 DistServe 与 ServerlessLLM，未覆盖 vLLM Router、SGLang router、Llumnix、MuxServe。
4. **存在边界重叠与混合单元**：`sys.inf.kv.paging` ↔ `sys.inf.batching.memory`（块分配器重复）；`sys.inf.serving.multiplex` ↔ `sys.inf.distributed.routing`（多模型/多租户放置）；`sys.inf.kv.capacity` 同时装架构（MQA/GQA/MLA）与量化/offload；`sys.inf.quant.fp8kv` 同时装 FP8 与 KV 量化；`sys.inf.spec.lookahead` 同时装 Lookahead 与 Jacobi/自投机；`sys.inf.engine.ecosystem` 同时装 vLLM 特性、LoRA、硬件后端与路由，主题定位模糊。
5. **若干来源与表述过时/不充分**：`sys.inf.distributed.routing` 仅有两篇 2024 年前后来源却声称覆盖缓存感知路由与弹性；`sys.inf.edge.cloud` 用 `speculative-decoding`/`flexgen` 支撑端云协同，关联较弱；TensorRT-LLM 仍被描述为纯编译期优化，未反映其 PyTorch 后端；FP8 表述未覆盖 Blackwell 的 FP4/NVFP4；GPTQ「单卡数小时」表述缺少条件。
6. **缺少负载特征与实验基线**：没有真实 workload trace（BurstGPT）、MLPerf Inference、容量规划解析模型等，`serving` 的排队/容量建议多为经验法则；`serving.summary` 的「70%–80% 利用率」需要限定条件。

### 各主题覆盖度

| 主题 | 覆盖度 | 已有强项 | 主要缺口 / 问题 |
|---|---|---|---|
| `sys.inf.kv` | 中高 | prefill/decode 特征、KV 字节公式、MHA/GQA/MLA、PagedAttention、前缀缓存 | 无驱逐/稀疏保留、无分层 offload、无生命周期/会话/隔离；MLA 推理需矩阵吸收未提；paging 与 batching.memory 重叠 |
| `sys.inf.batching` | 中高 | Orca 连续批处理、Sarathi-Serve chunked prefill、抢占、显存预算 | 无 Agent/推理负载调度；无 token budget 与 SLO 的定量权衡；memory 单元与 paging 重复；未提 vLLM V1 调度器与 Dual-Batch Overlap/PD-Mux |
| `sys.inf.engine` | 中 | 引擎分层、vLLM/SGLang/TensorRT-LLM 对比、SGLang DSL | 无 vLLM V1/SGLang v1.0/TensorRT-LLM PyTorch 后端；无 FlashAttention-2/3、FlashInfer、FlashMLA、CUDA Graph 专题；无多 LoRA；ecosystem 单元边界模糊 |
| `sys.inf.quant` | 中高 | GPTQ/AWQ/SmoothQuant/FP8/KIVI/LLM.int8 | 无 FP4/NVFP4/MXFP4、W4A8KV4（QServe）、KVQuant、SqueezeLLM；FP8 只提 Hopper；权重量化倍数表述需修正；KV 量化与权重 FP8 混在一单元 |
| `sys.inf.spec` | 中 | 投机解码无损性、Medusa、EAGLE/EAGLE-2、Lookahead | 无 EAGLE-3、MTP（DeepSeek-V3/Meta）、SpecInfer、Sequoia、REST、SuffixDecoding、MagicDec、自适应投机、投机与 PD/树验证结合 |
| `sys.inf.distributed` | 中高 | TP/PP/EP、DistServe PD、Mooncake、路由 | 无独立 MoE 专家并行单元（DeepEP/EPLB/DeepGEMM/Wide-EP/Paged Experts）；无长上下文 context parallel；无 EPD（多模态 encoder-prefill-decode）；routing 来源过少、未覆盖 vLLM/SGLang router、Llumnix、MuxServe |
| `sys.inf.serving` | 中 | TTFT/TPOT/SLO/goodput、排队、AlpaServe、容量估算 | 无 BurstGPT/真实 trace、MLPerf；无解析容量模型；无多 LoRA 服务；无 reasoning/agent 级 SLO；与 distributed.routing 重叠 |
| `sys.inf.edge` | 中 | 端侧约束、FlexGen、llama.cpp、端云协同 | 无 PowerInfer/PowerInfer-2、LLM in a flash、MoE-Infinity、WebLLM、MLC-LLM、ExecuTorch、ONNX Runtime GenAI；端云协同来源弱 |
| `sys.inf.reliability` | 中 | 故障/降级、ServerlessLLM 冷启动、多租户配额、滚动更新 | 无确定性推理/训练-推理一致性；无缓存侧信道/租户隔离的 2025–2026 证据；无机密计算；无快速恢复/权重热加载；故障来源偏 K8s 通用文档 |

---

## 缺口与新增建议

### 优先级总览

| 建议 | 优先级 | 类型 | 理由（证据） |
|---|---|---|---|
| 新增主题 `sys.inf.reasoning`（4 单元） | P0 | 新主题 | R1/o1 类长 CoT、并行采样/验证、Agent 会话使推理负载形态改变；vLLM/SGLang 在 2025–2026 增加 thinking budget、reasoning-aware compression、session radix cache、semantic router；Autellix/InferCept/SymbioSys 把调度对象提升到程序/会话 |
| `sys.inf.kv.evict` / `kv.tiered` / `kv.lifecycle` | P0 | 现有主题增补 | H2O/SnapKV/StreamingLLM/Quest/MInference/NSA 已进入生产；SGLang HiCache、LMCache、vLLM/SGLang 分层缓存与 2026 年 KV 池化/SLUICE 文献；但不应新建主题（与 `sys.inf.kv` 边界重叠） |
| `sys.inf.distributed.moe` | P0 | 现有主题增补 | DeepSeek-V3/R1、Kimi K2、gpt-oss 等 MoE 推理需要 EP、all-to-all、EPLB、Wide-EP；现有仅一段 keypoint |
| `sys.inf.serving.lora` | P0 | 现有主题增补 | Punica/S-LoRA 起多租户适配器服务成熟；vLLM/SGLang 均有 LoRA 文档；现有只在 keypoint 提及、无来源 |
| `sys.inf.reliability.determinism` | P0 | 现有主题增补 | RL rollout 与测试需要逐位一致；SGLang 确定性推理（2025-09）、vLLM bitwise 一致（2025-11）、SamePath（2026） |
| `sys.inf.engine.kernels` / `quant.lowbit` / `spec.mtp` / `distributed.context` / `reliability.security` | P1 | 现有主题增补 | FlashAttention-2/3、FlashInfer、FlashMLA；FP4/NVFP4、QServe、TensorBridge；EAGLE-3、MTP、自适应投机；LoongServe/USP/Ring；提示泄露、DP-Prefix、请求隔离 |
| 新增主题 `sys.inf.multimodal`（3–4 单元） | P2 | 新主题 | vLLM-Omni、vLLM encoder disaggregation、SGLang-Diffusion、SGLang EPD/hetero-EPD 已产品化；与 LLM 服务的瓶颈/指标不同 |
| 长上下文主题 `sys.inf.longctx` | P2（暂缓） | 观察 | 内容可先落在 `kv.evict`、`kv.tiered`、`distributed.context` 与 frontier；待长上下文单元 >4 再拆主题 |

### 特别评估：三个候选方向

**1) 「推理负载与 Test-Time Scaling 服务」：建议独立主题 `sys.inf.reasoning`。** 原因不是概念新，而是负载特征、调度单元与 SLO 都发生了变化：输出长度右移一个量级（长 CoT）；同一问题会产生 n 路采样或树搜索分支，KV 与批大小按分支放大；Agent 会话跨越工具等待和多次模型调用，调度对象从单请求变为程序/会话；服务实现随之出现 thinking budget、reasoning-aware pruning、session radix cache、semantic router、program-level scheduler（Autellix/InferCept）。这些内容无法被 `sys.inf.serving` 的 TTFT/TPOT 与排队论覆盖，也不适合拆散到 spec/edge。详见下文单元建议。

**2) 「KV cache 生命周期/分层缓存」：不建议独立主题，建议在 `sys.inf.kv` 下新增 3 个单元。** 现有 `sys.inf.kv` 的名称、aliases、requires 已是「KV Cache 与自回归解码」，再建一个 `sys.inf.kvcache` 会造成主题级别重复（paging/prefix/quant 都已在 `sys.inf.kv` 与 `sys.inf.quant`）；而驱逐/稀疏、分层 offload、生命周期/会话/隔离三者共同依赖分页块表与引用计数，放在同一主题内更利于「分配 → 共享 → 淘汰 → 迁移 → 回收」的连贯叙述。若未来单元超过 8 个，可再把后三者拆为 `sys.inf.kvcache` 主题。

**3) 「多模态/扩散推理」：建议新增独立主题 `sys.inf.multimodal`（P2），最低限度新增 1 个单元。** 证据：vLLM-Omni（2025-11-30）、vLLM encoder disaggregation（2025-12-15）、SGLang Diffusion（2025-11-07、2026-02-16）、SGLang EPD/hetero EPD（2026-01、2026-06）；瓶颈从 decode KV 转向 ViT encoder 计算、扩散迭代步数与视频/流式延迟，指标（首帧/每秒帧/步数）也不同；若只加一个单元，建议 `sys.inf.serving.multimodal` 或在 `sys.inf.engine` 下加 `sys.inf.engine.multimodal`，并同时绑定 EPD 文档与 vLLM-Omni 博客。不要把扩散缓存机制塞进 `sys.inf.kv`（KV 语义不同）。

### 建议 1（P0）：新增主题 `sys.inf.reasoning` — 推理负载与 Test-Time Scaling 服务

- **id**：`sys.inf.reasoning`
- **title**：推理负载与 Test-Time Scaling 服务
- **aliases**：`['reasoning serving', 'long CoT serving', 'test-time scaling', 'thinking budget', 'agent serving', '推理服务', '长思维链']`
- **summary**：推理模型与 Agent 把计算从训练后移到推理期：更长的思维链、并行采样与验证、多轮工具调用使输出长度、KV 占用和请求形态显著偏离传统 chat。本主题覆盖负载建模、并行采样/树搜索、会话/程序级调度以及思考预算与压缩，目标是让服务在质量、尾延迟和成本之间按 SLO 取舍。
- **requires**：`['sys.inf.kv', 'sys.inf.serving']`；**related**：`['sys.inf.batching', 'sys.inf.spec', 'sys.inf.quant', 'core.reasoning.tts', 'core.reasoning.search', 'core.rl.agentic']`
- **sources**：`['deepseek-r1-2025', 's1-2025', 'test-time-scaling-2024', 'monkeys-2024', 'autellix-2025', 'sglang-thinking-budget-doc', 'sglang-session-cache-doc']`
- **理由**：现有 `sys.inf.serving` 以单请求 TTFT/TPOT 与平均 token 数为核心，没有覆盖长 CoT 长度分布、并行采样资源放大、Agent 会话与工具等待、thinking budget 等；这些在 2025–2026 成为 vLLM/SGLang 的一等特性。**归属说明**：主题名不限于「test-time scaling」以免过窄；Agent 工作流先纳入 `reasoning.agent`，若后续单元超过 4 个可拆为独立 `sys.inf.agent` 主题。

**单元建议**（4 个）：

1. **`sys.inf.reasoning.load` — 推理负载与 Test-Time Scaling 特征**
   - summary：推理模型把更多计算放到推理期：长链思考、并行采样与验证使输出长度与算力需求分布显著右移；服务系统需区分思考 token 与答案 token，按输出长度分布、样本数和验证成本建模容量与成本。
   - keypoints：
     - 长 CoT 把单请求 decode 步数从百级推到千级甚至万级，输出 token 主导延迟、显存与能耗
     - test-time scaling 有串行长思考与并行采样/验证（best-of-N、树搜索）两条路线，服务器资源形态不同
     - 并行采样使 KV 与 decode 批按分支数放大，需要前缀共享与结果聚合
     - 需按 reasoning/answer token 分账，并按 P50/P99 输出长度做容量规划
     - 准确率随采样数的边际收益递减，系统应按边际收益决定采样预算（Monkeys 的覆盖扩展需结合任务）
   - sources：`['deepseek-r1-2025', 's1-2025', 'test-time-scaling-2024', 'monkeys-2024']`

2. **`sys.inf.reasoning.parallel` — 并行采样、树搜索与验证服务**
   - summary：best-of-N、beam search、树状推理（ToT/MCTS）在服务端表现为共享前缀的多分支 decode 与验证器调用；引擎需提供 fork/join 原语、分支 KV 管理与树形验证，调度要兼顾分支公平与尾延迟。
   - keypoints：
     - 并行采样 n>1 共享提示前缀 KV，分支按需复制；KV 预算随 n 线性增长
     - 树搜索按节点扩展/剪枝，需动态分支、取消与结果汇总原语
     - 验证器/奖励模型可与生成同池或独立部署，需避免验证尾延迟放大端到端 SLO
     - 树注意力可一次验证多个草稿分支，与投机解码的树形候选统一
     - 按请求组而非单序列计量 token 与缓存占用
   - sources：`['monkeys-2024', 'sglang', 'eagle2', 'sglang-constrained-beam-blog']`（`sglang-constrained-beam-blog` 为 LMSYS 2026-12-11 博文，检索命中、URL 待核验；也可暂用 `sglang` 替代）

3. **`sys.inf.reasoning.agent` — Agent 工作流与会话级服务**
   - summary：Agent 请求由多轮对话、工具调用、分支与重试组成的会话/程序构成；调度单元应从单请求上升到程序或会话，利用工具等待间隙切换请求，并复用会话前缀 KV、隔离租户与恢复中断。
   - keypoints：
     - 以程序/会话为调度单元，按依赖、优先级与 deadline 排队
     - 工具调用等待期间释放/切换 GPU，避免占着显存空等
     - 会话前缀 radix cache 用软引用保护活跃会话，可被紧急回收
     - 多租户/多会话需缓存域隔离、取消、超时与幂等重试
     - 端到端任务 SLO（完成时间/成功率）比单 token 延迟更贴近体验
   - sources：`['autellix-2025', 'infercept-2024', 'sglang-session-cache-doc', 'vllm-router-blog', 'sglang-v04-blog']`

4. **`sys.inf.reasoning.control` — 思考预算、压缩与尾延迟控制**
   - summary：推理模型输出长度不可预测，必须用思考预算、推理轨迹压缩/修剪与上下文压缩控制尾延迟与容量；这些机制需与准入、抢占和降级联动，避免单请求耗尽队列。
   - keypoints：
     - thinking budget 分为 chat template 软提示与 grammar/logit 硬约束两级；硬约束才能保证 token 上限
     - 推理轨迹压缩/修剪减少重算与 KV 占用，但可能损伤准确率，需按任务校准
     - 上下文压缩与会话摘要降低多轮/Agent 的 prefill 与 KV 增长
     - 预算、最大输出长度应与队列长度和 SLO 联动，过载时降级
     - 长尾输出需要单独监控 P95/P99 与 token 分布
   - sources：`['sglang-thinking-budget-doc', 'sglang-rac-doc', 'reasoning-pruning-2025', 'deepseek-r1-2025']`

### 建议 2（P0）：在 `sys.inf.kv` 下新增 3 个单元（不新建主题）

1. **`sys.inf.kv.evict` — KV 压缩、驱逐与稀疏保留**
   - summary：当 KV 超过显存或带宽预算，需要按重要性保留子集：H2O/SnapKV 等驱逐低贡献 token，StreamingLLM 保留 attention sink 与滑动窗口，查询感知稀疏方法在注意力时选择 KV 子集；本质是以精度换容量与带宽，且必须与共享前缀的引用计数协调。
   - keypoints：
     - 驱逐/保留策略：重击者、最近窗口、attention sink、查询感知 top-k
     - 稀疏注意力同时降低 prefill 与 decode 的 KV 读取（Quest/MInference/NSA/DeepSeek-V3.2 DSA）
     - 压缩/驱逐会改变输出分布，需按任务与长上下文召回评估
     - 被多个请求共享的前缀块不能随意驱逐，需锁/引用计数或版本
     - 稀疏索引与分页分配的元数据开销需计入预算
   - sources：`['h2o-2023', 'snapkv-2024', 'streamingllm-2023', 'quest-2024', 'minference-2024', 'nsa-2025', 'vllm-deepseek32-blog', 'sglang-hisparse-blog', 'kv-cache-memory-wall-2026']`
   - requires/related：同 `sys.inf.kv`。

2. **`sys.inf.kv.tiered` — 分层 KV 缓存与 Offload**
   - summary：把 GPU 放不下的 KV 缓存溢出到 CPU DRAM、SSD 或远端内存池，用预取、压缩和计算重叠隐藏传输延迟；HiCache、LMCache、InfiniGen、CacheGen 等以带宽换容量，适用于长上下文与多轮 Agent。
   - keypoints：
     - 层级：HBM→主机 DRAM→NVMe/远端存储；按热度与距离做预取/淘汰
     - 传输必须与 prefill/decode 重叠，否则 PCIe/网络成为新瓶颈
     - 前缀树/页面级元数据、压缩和一致性是系统关键
     - 命中率与传输带宽决定收益；冷数据回填可能拖慢请求
     - 可跨实例/跨节点池化，但需租户隔离与失效策略
   - sources：`['sglang-hicache-doc', 'sglang-hicache-blog', 'sglang-hicache-distributed-blog', 'lmcache-repo', 'infinigen-2024', 'cachegen-2024', 'mooncake', 'sluice-2026', 'monokv-2026']`

3. **`sys.inf.kv.lifecycle` — 缓存生命周期、会话与隔离**
   - summary：KV cache 不是一次性分配：从写入、共享、固定（pin）、驱逐到回收，生命周期由调度器与内存管理器共同管理；会话缓存、非前缀复用、缓存键的作用域与淘汰策略决定命中率、尾延迟和多租户隔离。
   - keypoints：
     - 缓存键包含模型/tokenizer/租户/权限域，避免跨用户泄露
     - 会话缓存用软引用保护活跃会话，但不阻止紧急回收
     - 淘汰策略（LRU/LFU/优先级）影响命中率与公平性
     - 非前缀/跨文档 KV 复用需验证一致性（CacheBlend/EPIC/代理上下文）
     - 失效/版本更新需能批量回收，避免旧权重 KV 污染
   - sources：`['sglang-session-cache-doc', 'sglang-radix-eviction-doc', 'cacheblend-2024', 'epic-2024', 'prompt-cache-2023', 'prompt-leakage-2026', 'dp-prefix-2026', 'surrogate-kv-2026']`

### 建议 3（P0–P1）：现有主题下的关键增补单元

1. **`sys.inf.distributed.moe` — MoE 推理与专家并行**（P0）
   - summary：MoE 以稀疏激活降低每 token 计算，但专家权重总量与 all-to-all 通信成为新瓶颈；系统需在专家并行、冗余/迁移负载均衡与 attention-expert 解耦间取舍，并支持超大 MoE 的专家分页/卸载。
   - keypoints：EP 放置专家、top-k 路由产生 all-to-all，通信需与专家 GEMM 重叠；热点专家需复制/迁移或 EPLB；attention 与 expert 可分离扩缩（MegaScale-Infer）；Wide-EP + PD 分离用于 DeepSeek/Kimi 等大规模部署；专家放不下 GPU 时分页/流式加载（Paged Experts、MoE-Infinity）。
   - sources：`['megascale-infer', 'deepseek-v3-2024', 'deepep-repo', 'eplb-repo', 'deepgemm-repo', 'sglang-paged-experts-doc', 'sglang-kimi-k2-ep-blog', 'vllm-large-scale-serving-blog', 'moe-infinity-2024']`
   - requires：`['sys.inf.distributed', 'sys.hw.accelerators']`；related：`['core.arch.moe', 'sys.train.parallel']`；归属：`sys.inf.distributed`（从 `inference-tp` 拆出 EP/MoE 内容）。

2. **`sys.inf.distributed.context` — 长上下文并行与分块流水**（P1）
   - summary：当序列长度超过单卡 KV 与算力预算，需要把序列维切分到多卡（context parallel），或把 prefill 切块并与 decode/其他阶段重叠；Ring/USP、LoongServe 弹性序列并行、prefill CP 与 chunked pipeline 是主要路线，代价是通信与调度复杂度。
   - keypoints：序列并行按 token/head 分片 KV，attention 需跨卡交换（all-gather/ring）；prefill CP 降低 TTFT，但通信量与上下文长度成正比；chunked pipeline PP 把长上下文分块跨阶段流水，平滑显存峰值；长上下文 PD 分离需传输更大 KV；需与稀疏注意力、KV offload 联合设计。
   - sources：`['ring-attention', 'usp-2024', 'loongserve-2024', 'sglang-chunked-pipeline-blog', 'vllm-large-scale-serving-blog']`
   - requires：`['sys.inf.distributed', 'sys.inf.kv']`；related：`['sys.hw.accelerators', 'sys.train.parallel']`。

3. **`sys.inf.serving.lora` — 多 LoRA 与多适配器服务**（P0）
   - summary：多租户微调模型共享同一基座权重，只需加载小型 LoRA 适配器；Punica、S-LoRA 等通过批内多适配器 GEMM、统一分页与按需加载，把数千适配器放进同一服务，代价是适配器调度、显存与隔离复杂度。
   - keypoints：基座权重共享，适配器按请求动态选择，批内多适配器需要专用 kernel；适配器可按热度换入/换出并统一分页；多租户需按适配器配额、隔离与版本控制；与 prefix cache、量化基座组合时需验证兼容性；按适配器统计吞吐与延迟。
   - sources：`['punica-2023', 'slora-2023', 'vllm-lora-doc', 'sglang-lora-doc']`
   - requires：`['sys.inf.engine']`；related：`['sys.inf.serving', 'sys.inf.reliability', 'core.posttrain.peft']`；归属：`sys.inf.serving`（从 `engine.ecosystem` 的 keypoint 提升为单元）。

4. **`sys.inf.engine.kernels` — 注意力内核、图捕获与编译**（P1）
   - summary：推理性能取决于内核与图执行：FlashAttention-2/3、FlashInfer、FlashMLA、PagedAttention kernel 分别优化长序列、推理服务、MLA 与分页访问；CUDA Graph/torch.compile 降低启动与调度开销；引擎需在可插拔内核与编译优化间平衡。
   - keypoints：IO 感知分块减少 HBM 读写；FlashInfer 提供可定制 decode/prefill 内核；MLA/稀疏注意力需要专用 kernel（FlashMLA、DeepGEMM、DeepSeek-V3.2 DSA）；CUDA Graph 捕获静态 decode 图，torch.compile/piecewise graph 降低 Python 开销；内核需支持 paged KV、变长序列与连续批处理，且依赖 GPU 架构与精度。
   - sources：`['flash-2022', 'flashattention-2', 'flashattention-3', 'flashinfer', 'flashmla-repo', 'deepgemm-repo', 'vllm-v1-blog', 'vllm-cuda-graph-doc', 'vllm-deepseek32-blog']`
   - requires：`['sys.inf.engine']`；related：`['sys.hw.kernels', 'sys.hw.compilers']`。

5. **`sys.inf.quant.lowbit` — FP4、NVFP4 与 W4A8 系统协同**（P1）
   - summary：4bit 权重/激活从研究走向 Blackwell 等硬件：NVFP4/MXFP4 提供硬件格式，QServe 等以 W4A8KV4 做算法-内核协同，TensorBridge 在无 FP4 Tensor Core 的代际上桥接微缩放；需同时评估精度、内核支持与硬件代际。
   - keypoints：W4A8KV4 需融合反量化内核；NVFP4/MXFP4 为 Blackwell 原生低精度格式，Hopper 无 FP4 Tensor Core；微缩放组大小与缩放因子决定精度/开销；低比特 KV 需处理异常值与精度退化；跨硬件代际需准备回退路径。
   - sources：`['qserve-2024', 'squeezellm-2023', 'tensorbridge-2026', '4bit-kv-hopper-2026', 'sglang-nvfp4-kv-blog', 'sglang-quantized-kv-doc', 'trtllm-quant-doc']`
   - requires：`['sys.inf.quant']`；related：`['sys.hw.gpu', 'sys.inf.kv.tiered']`。

6. **`sys.inf.spec.mtp` — 多 token 预测与自适应投机**（P1）
   - summary：多 token 预测（MTP）在训练时加入多步预测头或模块，推理时可作为内置草稿器；EAGLE-3 用训练时测试提升多层特征融合，引擎按接受率动态调整草稿步数。MTP/自适应投机把投机从外挂加速变成模型与运行时协同设计。
   - keypoints：MTP 在训练中学习多步预测，推理时可复用目标模型权重/特征；EAGLE-3 融合多层特征并做 training-time test，提高接受长度；自适应步数按负载/接受率调整草稿深度与候选数；MTP 训练成本与推理收益需按模型与部署配置评估；与 PD、批量、量化叠加时接受率变化，需监控与回退。
   - sources：`['deepseek-v3-2024', 'mtp-2024', 'eagle3-2025', 'sglang-mtp-blog', 'sglang-adaptive-spec-doc', 'specforge-blog', 'specbundle-blog']`
   - requires：`['sys.inf.spec']`；related：`['sys.inf.engine', 'core.arch.block']`。

7. **`sys.inf.reliability.determinism` — 确定性推理与训练-推理一致性**（P0）
   - summary：动态批大小与内核归约顺序导致即使 temperature=0 也可能输出不同；确定性推理要求 batch-invariant 内核、固定归约与一致的数据路径，是 RL rollout、回归测试与多厂商部署可信性的基础。
   - keypoints：批大小变化会改变 GEMM/attention 归约顺序，导致数值漂移；batch-invariant kernel 与固定算子顺序可实现逐位一致；确定性推理对 RL on-policy 训练、调试与审计重要；跨 GPU 代际/厂商的确定性更困难，需要全栈固定（SamePath）；性能与确定性需权衡。
   - sources：`['samepath-2026', 'sglang-deterministic-doc', 'sglang-deterministic-blog', 'vllm-bitwise-blog']`
   - requires：`['sys.inf.engine']`；related：`['sys.train.rl-infra', 'ev.res.repro']`。

8. **`sys.inf.reliability.security` — 缓存侧信道、租户隔离与机密计算**（P1）
   - summary：多租户共享前缀缓存、主机内存与 GPU 会让 KV/提示词成为侧信道与泄露面；需要租户域隔离、差分隐私前缀共享、请求级隔离与机密计算，才能在生产中安全复用缓存。
   - keypoints：CPU-GPU KV 管理可能留下可观测痕迹并导致提示词泄露；前缀缓存键与驱逐策略需租户/权限域隔离；请求隔离、配额与审计日志是基本手段；机密计算（GPU TEE/机密容器）降低云上信任面，但性能与生态待成熟；安全与命中率存在张力，需按租户分级策略。
   - sources：`['prompt-leakage-2026', 'dp-prefix-2026', 'sglang-security-blog', 'shielded-containers-2026']`
   - requires：`['sys.inf.reliability']`；related：`['sys.inf.kv.lifecycle', 'ev.safe.governance']`。

### 建议 4（P2）：新增主题 `sys.inf.multimodal` — 多模态与扩散推理服务

- **summary**：多模态与生成模型推理不再以文本 decode 为中心：视觉/音频 encoder 计算集中在请求初始化，扩散模型按去噪步迭代且可并行/缓存，全模态模型含流式与双工输出。主题覆盖 encoder-prefill-decode 分离（EPD）、扩散并行与步缓存、全模态调度与多模态 SLO，强调与文本 LLM 服务不同的瓶颈与指标。
- **requires**：`['sys.inf.engine', 'sys.inf.kv']`；**related**：`['core.mm.vision', 'core.arch.diffusion', 'sys.hw.accelerators', 'sys.inf.distributed']`
- **sources**：`['vllm-omni-blog', 'vllm-epd-blog', 'sglang-epd-doc', 'sglang-diffusion-blog', 'distrifusion-2024', 'teacache-2024', 'qwen25omni-2025']`
- **单元**：
  1. `sys.inf.multimodal.encoder` — 多模态编码器与 EPD 分离：Encoder/Prefill/Decode 三阶段特征不同；vLLM encoder disaggregation、SGLang EPD 与 hetero-EPD 用独立资源池、流水与 encoder 输出缓存降低干扰；需考虑 ViT 批处理、CUDA Graph 与 encoder cache。sources：`['vllm-epd-blog', 'sglang-epd-doc', 'sglang-hetero-epd-blog', 'sglang-vlm-performance-tuning-doc']`（后两者为官方文档/博客，见新增来源）。
  2. `sys.inf.multimodal.diffusion` — 扩散/视频生成推理的并行与缓存：去噪步串行且每步是完整网络前向；DistriFusion/xDiT 类并行、DeepCache/TeaCache 等跨步缓存、步蒸馏减少步数；指标是首帧/单张/每秒帧延迟与显存。sources：`['distrifusion-2024', 'parallel-sampling-diffusion-2023', 'deepcache-2023', 'teacache-2024', 'sglang-diffusion-blog', 'vllm-omni-diffusion-cache-blog']`。
  3. `sys.inf.multimodal.omni` — 全模态与流式服务：文本、图像、音频、视频任意输入与流式/双工输出需要统一 tokenizer/调度与音视频编解码；vLLM-Omni 与 SGLang-Omni 提供统一引擎，难点在阶段依赖、背压与实时性。sources：`['vllm-omni-blog', 'qwen25omni-2025', 'sglang-diffusion-blog']`。
  4. `sys.inf.multimodal.slo` — 多模态请求的调度、缓存与指标：encoder 输出缓存、多模态前缀/会话缓存、阶段级 SLO（encoder 排队、prefill、去噪步）与容量规划；与文本服务共享 GPU 时需隔离或 EPD。sources：`['vllm-epd-blog', 'sglang-epd-doc', 'vllm-omni-blog', 'sglang-diffusion-blog']`。
- **归属说明**：若暂不新增主题，最低限度在 `sys.inf.serving` 增加 `sys.inf.serving.multimodal` 单元（summary 同主题摘要压缩版），并新增 1 条 branch-level frontier（见六维建议）；与此同时不要把扩散模型「步缓存」并入 `sys.inf.kv` 的 KV 语义。

### 建议 5（P2，暂缓）：长上下文服务

- 不建议立即新建 `sys.inf.longctx` 主题：长上下文的主要机制（稀疏注意力、KV 驱逐压缩、分层 offload、context parallel、cache reuse）分别落在 `kv.evict`、`kv.tiered`、`distributed.context`、`kv.lifecycle`。待这些内容稳定、或专题单元超过 4 个后，再评估 `sys.inf.longctx`（建议单元：`longctx.attention`、`longctx.parallel`、`longctx.cache`、`longctx.slo`）。
- 先在现有主题绑定 `loongserve-2024`、`usp-2024`、`ring-attention`、`nsa-2025`、`minference-2024`、`quest-2024`、`sglang-hisparse-blog`、`sglang-chunked-pipeline-blog`、`vllm-deepseek32-blog` 等来源。

### 不建议新增的项

- **不建议单独建「路由与负载均衡」主题**：已有 `sys.inf.distributed.routing`，应扩充来源与 keypoints（vLLM Router、SGLang router/DPA、Llumnix、MuxServe、PD-aware routing），而不是另起主题造成重复。
- **不建议把「KV cache 量化」再拆主题**：`sys.inf.quant.fp8kv` 与 `sys.inf.kv.capacity` 已有覆盖，建议拆分/重命名单元（见纠偏）并绑定 KVQuant/QServe/NVFP4 即可。
- **不建议为「vLLM/SGLang 对比」单独建主题**：属于 `sys.inf.engine` 的 ongoing 版本对比，应通过文档来源与版本注记更新。

---

## 纠偏与更新建议

| 位置（主题/单元 id） | 现有表述/问题 | 建议改正 | 依据/新增来源 |
|---|---|---|---|
| `sys.inf` 分支 summary | 覆盖列表未包含推理/Agent 负载、KV 分层与确定性；「缓存与批处理增吞吐却增显存和尾延迟」可保留 | 建议在 summary 末尾补「2025–2026 新增推理模型/Agent 负载、KV 驱逐与分层缓存、FP4/NVFP4 与确定性推理」；核心张力继续保留 | vLLM/SGLang 2025–2026 博客；`kv-cache-memory-wall-2026` |
| `sys.inf.kv.decode` keypoint 1 | 「prefill 计算 O(n²) 注意力、并行度高，通常是 compute-bound」 | 补前提：自注意力 FLOPs 随 `n²·d` 增长，长提示/大 batch 时 compute-bound；短提示或小 batch 可能受启动/内存限制 | vLLM/Sarathi 原文；`sys.hw.gpu` 的 Roofline |
| `sys.inf.kv.decode` keypoint 4 | 「TTFT 主要由排队与 prefill 决定，TPOT 由 decode 决定」 | 补「也含网络与调度/内核启动开销；TPOT 受批大小与 KV 读取影响」 | `vllm-metrics-doc`、`sys.inf.serving.metrics` |
| `sys.inf.kv.capacity` keypoint 1 | 「7B 模型 32 层 32 头 FP16 的 KV cache 每 token 约 0.5 MB」 | 写清假设：`head_dim=128`、MHA、FP16，结果约 0.5 MiB（2×32×32×128×2 B = 524,288 B）；头数/头维改变则改变 | 重算；`mqa-2019`/`gqa-2023` |
| `sys.inf.kv.capacity` keypoint 3 | 「DeepSeek MLA 将 KV 压缩为低维潜向量」 | 补「MLA 需把 `W_UK`/`W_UV` 吸收进 Q/O 投影以在推理时只缓存单份潜向量；否则仍会多份 KV 或增加计算」 | `deepseek-v2`、`deepseek-v3-2024` |
| `sys.inf.kv.paging` keypoint 4 | 「碎片率从预留式的 60%–80% 降到个位数」 | 标明这是 vLLM（SOSP 2023）在其评测设置下报告的显存浪费比例；不要写成普适常数 | `vllm`（原文 §4） |
| `sys.inf.kv.prefix` | 「前缀缓存以 token 序列为键」；「LRU 淘汰」 | 键应为 token IDs + 模型/tokenizer/版本，生产上还需租户/权限域；SGLang 默认 LRU，但可配置 LFU/优先级等驱逐策略；补跨实例缓存与泄露风险 | `vllm-prefix-cache-doc`、`sglang-v04-blog`、`sglang-radix-eviction-doc`、`prompt-leakage-2026` |
| `sys.inf.batching.memory` | 与 `kv.paging` 重复（块分配器、引用计数） | 将块分配/引用计数/copy-on-write 归 `kv.paging`；本单元改为「显存预算、CUDA Graph 静态缓冲、`max_num_seqs` 估算、多模型/LoRA 共享、sleep mode」 | `vllm-v1-blog`、`vllm-sleep-doc` |
| `sys.inf.batching.continuous` | 未提 vLLM V1 调度器与零开销前缀缓存 | 补「vLLM V1 重构调度与执行循环、zero-overhead prefix caching、piecewise CUDA Graph」 | `vllm-v1-blog`、`vllm-anatomy-blog` |
| `sys.inf.engine.runtime` | 「TensorRT-LLM 依赖编译期优化与手工内核，vLLM/SGLang 偏向灵活运行时」；只列 FlashAttention/FlashInfer/PagedAttention kernel | 改写为：TensorRT-LLM 早期以 TensorRT 编译引擎为主，现已提供 PyTorch 后端与 in-flight batching，并支持 CUDA Graph/量化内核；vLLM/SGLang 也使用 torch.compile/CUDA Graph。补 FlashAttention-2/3、FlashMLA、Triton 内核与 DeepGEMM | `trtllm-quant-doc`、`tensorrt-llm-repo`、`flashattention-2`、`flashattention-3`、`flashmla-repo`、`deepgemm-repo`、`vllm-v1-blog` |
| `sys.inf.engine.ecosystem` | 单元同时讲 vLLM 特性、LoRA、硬件后端、路由；与 `engine.arch`/`runtime`/`distributed.routing` 重叠 | 重命名为「引擎生态、多 LoRA 与硬件后端」并聚焦：多 LoRA（移出到 `serving.lora` 或交叉引用）、插件化后端（CUDA/ROCm/TPU/NPU）、服务框架（Dynamo/Ray Serve/llm-d/AIBrix）。vLLM TP/PP/EP 细节留给 `distributed` | `vllm-docs`、`sglang-docs`、`dynamo-docs`、`llm-d-repo`、`aibrix-repo` |
| `sys.inf.quant.ptq` keypoint 3 | 「3/4-bit 权重量化可降显存约 4–8 倍」 | 相对 FP16：4-bit 约 4×（加缩放/零点开销略低），3-bit 约 5.3×；8× 是 2-bit 的量级。另「单卡上数小时」需限定模型规模/GPU，GPTQ 原文 175B 级为 GPU 小时量级 | `gptq`；重算 |
| `sys.inf.quant.awq` | 「仅搜索通道级缩放因子…避免 GPTQ 的昂贵重建」 | 基本正确；补「AWQ 可保留少量显著通道为高精度（如 1% FP16）并对 group size 敏感」 | `awq` |
| `sys.inf.quant.smooth` keypoint 3 | 「W8A8 能使用 Tensor Core 的 INT8 吞吐」 | 补「依赖 GPU 代际/内核支持；Hopper/Blackwell 时代 FP8 成为更主流的低精度路径，INT8 支持因 SKU 与库而异」 | `smoothquant`、`fp8-formats`、`sys.hw.gpu` |
| `sys.inf.quant.fp8kv` | 把 FP8 权重/激活与 KV 量化混在一个单元；仅提 Hopper；未提 FP4/NVFP4 | 建议拆为 `quant.fp8`（FP8 格式/缩放/硬件，Hopper/Ada 起）与 `quant.kv`（KIVI/KVQuant/FP8/FP4 KV、per-token/per-channel、K/V 敏感度差异）；补 Blackwell NVFP4/MXFP4、QServe W4A8KV4、TensorBridge 与「Hopper 无 FP4 Tensor Core」 | `kivi`、`kvquant-2024`、`qserve-2024`、`tensorbridge-2026`、`sglang-nvfp4-kv-blog`、`tensorbridge-2026` |
| `sys.inf.spec.draft` keypoint 2 | 「保证输出与目标模型分布完全一致（无损）」 | 补「在精确拒绝采样与相同数值精度下分布等价；实际内核/浮点差异与近似草稿会引入偏差，需评测」 | `speculative-decoding`、`speculative-sampling` |
| `sys.inf.spec.eagle` | 只覆盖 EAGLE/EAGLE-2；未提 EAGLE-3 | 补「EAGLE-3 融合多层特征并引入 training-time test；EAGLE 系列是当前生产投机解码主流（SGLang/vLLM 支持）」 | `eagle3-2025`、`sglang-eagle3-vertex-blog` |
| `sys.inf.spec.lookahead` | 单元把 Lookahead 与 Jacobi/自投机混在一起 | 拆出「自投机/MTP」到 `spec.mtp`；本单元聚焦无草稿 n-gram/检索式（Lookahead、REST、SuffixDecoding、MagicDec），并说明批大小/长度对收益的影响 | `lookahead`、`rest-2023`、`suffixdecoding-2024`、`magicdec-2024` |
| `sys.inf.distributed.inference-tp` | 一个单元同时讲 TP/PP/EP 与 MegaScale-Infer；未绑定 DeepSeek-V3/DeepEP/EPLB | 将 EP/MoE 内容拆到 `distributed.moe`；本单元聚焦 TP/PP 通信、KV/权重分片与拓扑；补「TP 通信暴露程度随 batch/序列长度变化」 | `megascale-infer`、`deepseek-v3-2024`、`deepep-repo`、`eplb-repo` |
| `sys.inf.distributed.pd` | 只讲 DistServe 的 goodput 与资源池；未提 Splitwise、生产 PD 与替代路线 | 补 Splitwise（phase splitting、异构池）、vLLM/SGLang PD 实现与 PD-Mux（GreenContext 时分复用，避免完全分离的开销）；补「并非所有负载都适合 PD 分离」 | `splitwise-2023`、`sglang-pd-doc`、`sglang-pdmux-blog`、`vllm-disagg-doc`、`vllm-router-blog` |
| `sys.inf.distributed.kv-transfer` | 只绑定 Mooncake；「KV 可达数 GB」未限定上下文/模型 | 补 LMCache、HiCache 分布式、MonoKV、Sluice/SluiceKV；注明 KV 大小随层数/头数/上下文线性增长；补传输与计算重叠、RDMA/NVSHMEM | `mooncake`、`lmcache-repo`、`sglang-hicache-distributed-blog`、`monokv-2026`、`sluice-2026`、`sluicekv-2026` |
| `sys.inf.distributed.routing` | 来源只有 `distserve`、`serverlessllm`，与 keypoints（缓存亲和、弹性、多实例）不匹配 | 绑定 vLLM Router（PD-aware、负载均衡）、SGLang router/DPA、Llumnix（抢占式迁移/动态调度）、MuxServe（多模型时空复用）、SGLang v0.4 cache-aware LB；补「路由需知道 prefill/decode 拓扑与缓存位置」 | `vllm-router-blog`、`sglang-router-doc`、`llumnix-2024`、`muxserve-2024`、`sglang-v04-blog`、`llm-d-repo` |
| `sys.inf.serving.metrics` | 未定义 TBT/ITL 差异，未给指标文档与 workload trace | 明确 TTFT、TPOT、TBT/ITL、端到端、goodput 的统计口径；补 vLLM metrics、MLPerf Inference、BurstGPT 分布 | `vllm-metrics-doc`、`mlperf-inference`、`burstgpt-2024` |
| `sys.inf.serving.queue` keypoint 3 | 「利用率过高（约 70%–80% 以上）时排队延迟非线性上升，需容量冗余」 | 标注这是经验/排队模型结论，依赖服务时间变异系数、批处理与扩容策略；不能当普适量化阈值；建议改为「利用率接近 1 且无弹性扩缩时等待时间非线性增长」 | 排队论基础；`distserve`、`burstgpt-2024` |
| `sys.inf.serving.multiplex` | 与 `distributed.routing` 重叠；仅 AlpaServe；未提 vLLM sleep mode/多模型切换 | 明确边界：本单元讲 GPU 上多模型时空复用/统计复用（AlpaServe、MuxServe），路由讲请求放置；补 sleep mode 零重载切换 | `alpaserve`、`muxserve-2024`、`vllm-sleep-blog` |
| `sys.inf.serving.capacity` | 仅 QPS×token 的平均估算；无解析模型与尾部 | 补按输出长度分布/分位数、goodput、PD 两阶段的独立容量模型、集中 SLI 与冗余；补推理成本缩放律 | `inference-optimal-2024`、`provisioning-disagg-2026`、`burstgpt-2024`、`mlperf-inference` |
| `sys.inf.edge.constraints` keypoint 1 | 「INT4 权重可将 7B 模型压到约 4 GB 内存」 | 限定为仅权重（7B×4bit≈3.5 GB，加缩放/元数据与运行时约 4 GB）；另需 KV/激活/框架开销；端侧上下文与并发使总内存更高 | `awq`、`llama-cpp-repo` |
| `sys.inf.edge.offload` | 「FlexGen…适合离线批处理而非低延迟交互」 | 限定为 FlexGen 的设计取舍；现代专家/层 offload 与统一内存可在消费级设备做交互式（PowerInfer、LLM in a flash、MoE-Infinity） | `flexgen`、`powerinfer-2023`、`llm-in-a-flash-2023`、`moe-infinity-2024` |
| `sys.inf.edge.runtime` | 只绑定 llama.cpp；无 MLC/WebGPU/移动 NPU | 补 MLC-LLM（TVM 编译、多后端）、WebLLM（WebGPU）、ExecuTorch/ONNX Runtime GenAI、Apple/移动 NPU；补 GGUF 与不同量化格式的兼容性 | `llama-cpp-repo`、`mlc-llm-repo`、`webllm-2024`、`executorch-docs`、`onnxruntime-genai-docs` |
| `sys.inf.edge.cloud` | 用 `speculative-decoding`/`flexgen` 支撑「端云协同」 | 这两个来源只覆盖 speculation/offload 机制，不足以支撑云边路由/隐私/SLAs；建议补端云协同（speculative verification、隐私路由）专门来源，或把该单元标为待补证据 | `speculative-decoding`、`flexgen`；新增来源待核验 |
| `sys.inf.reliability.fault` | 仅 K8s 通用文档 | 补推理特有故障：KV 容量驱动的亚稳态（2612.38927）、前缀缓存故障（2612.37815）、引擎快速恢复；区分流式断连/重试/幂等 | `kv-metastability-2026`、`prefix-metastability-2026`、`sglang-fast-recovery-blog` |
| `sys.inf.reliability.coldstart` | 只讲 ServerlessLLM；无 2025–2026 恢复/权重加载技术 | 补 R-Fork（权重加载）、SGLang fast recovery（weight cache daemon）、vLLM sleep mode（零重载模型切换）、P2P weight transfer；说明预热包含内核编译/CUDA Graph 捕获 | `serverlessllm`、`sglang-rfork-blog`、`sglang-fast-recovery-blog`、`vllm-sleep-blog` |
| `sys.inf.reliability.tenant` | 缺 2026 缓存侧信道/差分隐私证据 | 补 CPU-GPU KV 管理的提示泄露、DP-Prefix、SGLang 请求隔离更新；把「前缀缓存键含租户」从建议提升为必须 | `prompt-leakage-2026`、`dp-prefix-2026`、`sglang-security-blog` |
| `sys.inf.reliability.update` | 通用滚动更新；无权重/KV 版本失效细节 | 补模型版本与 tokenizer/引擎绑定、KV cache 全量失效/命名空间、sleep-mode 切换、P2P 权重更新；补 prefix-cache 版本污染风险 | `vllm-sleep-blog`、`sglang-rfork-blog`、`prefix-metastability-2026` |
| `sys.inf.spec.lookahead`（再次） | keypoint「自投机复用模型层或量化分支做草稿」无来源 | 若保留在 spec 主题，应至少绑定 `deepseek-v3-2024`（MTP）与 `eagle3-2025`（多层特征），或将此 keypoint 移入 `spec.mtp`；「量化分支」需专门来源，否则删除该半句 | `deepseek-v3-2024`、`eagle3-2025` |

**通用纠偏原则**：所有性能数字都必须带模型、GPU、精度、批大小和序列长度；不要用厂商博客/单次 benchmark 当普适结论；对 2026 年预印本明确标注「预印本、未经同行评议」。现有文本整体已遵循这一点，新增内容需继续执行。

---

## 2024–2026 前沿文献

> 说明：以下「年份」取 arXiv 提交年（`published`）；会议/venue 取 `scripts/arxiv.py ids` 返回的 `comment`/`journal_ref` 或已绑定来源 note，未注明者按预印本处理。**级别**：★原始/奠基，◆重要（系统/方法主流或高影响），○补充/细分。标注「待核验」者仅来自 search 返回或未完成 ids 核对。

### KV cache：压缩、驱逐、分层与池化

| 年份 | arXiv | 标题 | 类型/venue | 关系 | 建议 source id | 级别 |
|---|---|---|---|---|---|---|
| 2023 | 2306.14048 | H2O: Heavy-Hitter Oracle for Efficient Generative Inference of Large Language Models | NeurIPS 2023 | 基于重击者的 KV 驱逐，开启 KV 压缩线 | `h2o-2023` | ◆ |
| 2023 | 2309.17453 | Efficient Streaming Language Models with Attention Sinks | ICLR 2024 | attention sink + 滑动窗口，长流式生成 | `streamingllm-2023` | ◆ |
| 2023 | 2310.07240 | CacheGen: KV Cache Compression and Streaming for Fast Large Language Model Serving | SIGCOMM 2024 | KV 压缩与流式传输，面向网络 | `cachegen-2024` | ◆ |
| 2023 | 2311.04934 | Prompt Cache: Modular Attention Reuse for Low-Latency Inference | MLSys 2024 | 模块化 prefix KV 复用（非前缀/可组合） | `prompt-cache-2023` | ◆ |
| 2024 | 2401.18079 | KVQuant: Towards 10 Million Context Length LLM Inference with KV Cache Quantization | NeurIPS 2024 | KV 量化（per-channel/pre-RoPE 等） | `kvquant-2024` | ◆ |
| 2024 | 2402.02750 | KIVI: A Tuning-Free Asymmetric 2bit Quantization for KV Cache | ICML 2024 | 2bit KV 非对称量化 | 已有 `kivi` | ◆ |
| 2024 | 2404.14469 | SnapKV: LLM Knows What You are Looking for Before Generation | 2024 预印本（NeurIPS 2024 待核验） | 用观察窗口选择保留 KV | `snapkv-2024` | ◆ |
| 2024 | 2405.16444 | CacheBlend: Fast Large Language Model Serving for RAG with Cached Knowledge Fusion | 2024 预印本 | 非前缀/多文档 KV 融合复用 | `cacheblend-2024` | ◆ |
| 2024 | 2406.10774 | Quest: Query-Aware Sparsity for Efficient Long-Context LLM Inference | ICML 2024 | 查询感知 KV 页选择，稀疏 attention 服务 | `quest-2024` | ◆ |
| 2024 | 2406.19707 | InfiniGen: Efficient Generative Inference of Large Language Models with Dynamic KV Cache Management | OSDI 2024 | KV offload + 预取/投机选择 | `infinigen-2024` | ◆ |
| 2024 | 2407.02490 | MInference 1.0: Accelerating Pre-filling for Long-Context LLMs via Dynamic Sparse Attention | NeurIPS 2024 Spotlight | 长上下文 prefill 动态稀疏注意力 | `minference-2024` | ◆ |
| 2024 | 2410.15332 | EPIC: Efficient Position-Independent Caching for Serving Large Language Models | 2024 预印本 | 位置无关上下文缓存 | `epic-2024` | ○ |
| 2025 | 2502.11089 | Native Sparse Attention: Hardware-Aligned and Natively Trainable Sparse Attention | 2025 预印本 | 可训练稀疏注意力，服务侧稀疏化方向 | `nsa-2025` | ◆ |
| 2026 | 2609.30854 | The KV Cache Is the New Memory Wall | 2026 预印本（SoK） | KV 容量/带宽的 Roofline 与五类方法综述，适合做主题综述来源 | 已有 `kv-cache-memory-wall-2026` | ◆ |
| 2026 | 2612.38356 | Atrium: Toward Oracle-Level KV Cache Management | 2026 预印本 | KV 管理策略学习/近最优 | `atrium-2026` | ○ |
| 2026 | 2612.31925 | MonoKV: A SuperPOD-Native Unified KVCache Pool for Efficient LLM Serving | 2026 预印本 | 机柜级统一 KV 池 | `monokv-2026` | ○ |
| 2026 | 2612.36934 | Sluice: Scheduling Host Memory for KV-Cache Reloads on Multi-GPU Nodes | 2026 预印本 | 主机内存 KV 重载调度 | `sluice-2026` | ○ |
| 2026 | 2612.39579 | SluiceKV: Coordinating KV Cache I/O and GPU Admission in LLM Serving | 2026 预印本 | KV I/O 与准入协同 | `sluicekv-2026` | ○ |
| 2026 | 2612.22802 | KV-Cheese: Proactive Learned KV Eviction for Long-Horizon Agents | 2026 预印本 | 面向长时 Agent 的学习式 KV 驱逐 | `kv-cheese-2026` | ○ |
| 2026 | 2612.32638 | Construct Before You Repair: Surrogate Contexts for Non-Prefix KV Cache Reuse | ICLR 2027 已接收 | 非前缀 KV 复用的代理上下文 | `surrogate-kv-2026` | ○ |
| 2026 | 2612.35756 | DemandKV: Learned Sparse Attention with Tiered KV Caching for LLM Serving | 2026 预印本 | 学习式稀疏 + 分层 KV | `demandkv-2026` | ○ |
| 2026 | 2612.39343 | FlashAdapter-KV: Post-Training Cross-Layer Latent Indexing for SSD-Based Sparse Attention Serving | 2026 预印本 | SSD 稀疏注意力索引 | `flashadapter-kv-2026` | ○ |
| 2026 | 2612.32023 | Infmem: Unified and Adaptive Memory Management for LLM Inference | 2026 预印本 | 统一自适应 KV 内存管理 | `infmem-2026` | ○ |
| 2026 | 2611.30027 | Faster than FP8 Without FP4 Hardware: 4-bit KV-Cache Decoding on Hopper GPUs | 2026 预印本 | Hopper 上的 4bit KV 解码系统 | `4bit-kv-hopper-2026` | ○ |

### 调度、引擎、PD 分离与分布式

| 年份 | arXiv | 标题 | 类型/venue | 关系 | 建议 source id | 级别 |
|---|---|---|---|---|---|---|
| 2024 | 2401.09670 | DistServe: Disaggregating Prefill and Decoding for Goodput-optimized Large Language Model Serving | OSDI 2024 | PD 分离与 goodput 原始工作 | 已有 `distserve` | ★ |
| 2024 | 2403.02310 | Taming Throughput-Latency Tradeoff in LLM Inference with Sarathi-Serve | OSDI 2024 | chunked prefill + piggybacking | 已有 `sarathi-serve` | ★ |
| 2024 | 2406.03243 | Llumnix: Dynamic Scheduling for Large Language Model Serving | OSDI 2024 | 跨实例动态迁移/抢占调度 | `llumnix-2024` | ◆ |
| 2024 | 2405.04437 | vAttention: Dynamic Memory Management for Serving LLMs without PagedAttention | ASPLOS 2025 | 连续虚拟内存式 KV 管理（反 PagedAttention 路线） | `vattention-2024` | ◆ |
| 2024 | 2404.02015 | MuxServe: Flexible Spatial-Temporal Multiplexing for Multiple LLM Serving | 2024 预印本 | 多模型时空复用 | `muxserve-2024` | ◆ |
| 2024 | 2404.09526 | LoongServe: Efficiently Serving Long-Context Large Language Models with Elastic Sequence Parallelism | 2024 预印本 | 长上下文弹性序列并行 | `loongserve-2024` | ◆ |
| 2024 | 2405.07719 | USP: A Unified Sequence Parallelism Approach for Long Context Generative AI | 2024 预印本 | 统一序列并行（Ulysses + Ring） | `usp-2024` | ○ |
| 2024 | 2311.18677 | Splitwise: Efficient generative LLM inference using phase splitting | 2023 预印本 | PD 相分离的并行工作 | `splitwise-2023` | ◆ |
| 2024 | 2407.00079 | Mooncake: A KVCache-centric Disaggregated Architecture for LLM Serving | 2024 预印本 | KV 中心 PD 与池化 | 已有 `mooncake` | ★ |
| 2025 | 2504.02263 | MegaScale-Infer: Serving Mixture-of-Experts at Scale with Disaggregated Expert Parallelism | 2025 预印本 | attention 与 expert 解耦的 MoE EP 推理 | 已有 `megascale-infer` | ◆ |
| 2025 | 2502.13965 | Autellix: An Efficient Serving Engine for LLM Agents as General Programs | 2025 预印本 | 程序级 Agent 调度 | `autellix-2025` | ◆ |
| 2024 | 2402.01869 | InferCept: Efficient Intercept Support for Augmented Large Language Model Inference | 2024 预印本 | 拦截/增强推理的中断与资源管理 | `infercept-2024` | ○ |
| 2024 | 2401.17644 | BurstGPT: A Real-world Workload Dataset to Optimize LLM Serving Systems | 2024 预印本 | 真实推理负载 trace | `burstgpt-2024` | ◆ |
| 2026 | 2612.32668 | SymbioSys: Co-Adapting Agentic Workflows and LLM Serving Capacity | 2026 预印本 | Agent 工作流与服务容量协同 | `symbiosys-2026` | ○ |
| 2026 | 2611.28760 | Analytical Modeling and Optimal GPU Provisioning for Disaggregated LLM Inference | 2026 预印本 | PD 分离解析模型与容量规划 | `provisioning-disagg-2026` | ○ |
| 2024 | 2405.04532 | QServe: W4A8KV4 Quantization and System Co-design for Efficient LLM Serving | 2024 预印本 | W4A8KV4 的算法-内核-系统协同 | `qserve-2024` | ◆ |
| 2026 | 2612.39491 | TensorBridge: Bridging Microscaled FP4 Weights to FP8 Tensor Cores for LLM Serving | ATC 2026（journal_ref） | 无 FP4 代际上的微缩放 FP4 权重服务 | `tensorbridge-2026` | ○ |
| 2026 | 2612.11575 | SamePath: Full-Stack Deterministic LLM Inference Across GPU Generations and Vendors | 2026 预印本 | 跨 GPU 逐位确定性推理 | 已有 `samepath-2026` | ◆ |

### 投机解码、多 token 预测与内核

| 年份 | arXiv | 标题 | 类型/venue | 关系 | 建议 source id | 级别 |
|---|---|---|---|---|---|---|
| 2023 | 2305.09781 | SpecInfer: Accelerating Generative Large Language Model Serving with Tree-based Speculative Inference and Verification | ASPLOS 2024 | 树形投机推理/验证（多草稿模型） | `specinfer-2023` | ◆ |
| 2023 | 2311.08252 | REST: Retrieval-Based Speculative Decoding | NAACL 2024 | 无需草稿模型的检索式投机 | `rest-2023` | ○ |
| 2024 | 2401.10774 | Medusa: Simple LLM Inference Acceleration Framework with Multiple Decoding Heads | 2024 预印本 | 多头并行预测 + 树验证 | 已有 `medusa` | ◆ |
| 2024 | 2401.15077 | EAGLE: Speculative Sampling Requires Rethinking Feature Uncertainty | 2024 预印本 | 特征层自回归草稿 | 已有 `eagle` | ◆ |
| 2024 | 2406.16858 | EAGLE-2: Faster Inference of Language Models with Dynamic Draft Trees | 2024 预印本 | 动态草稿树 | 已有 `eagle2` | ◆ |
| 2024 | 2402.02057 | Break the Sequential Dependency of LLM Inference Using Lookahead Decoding | 2024 预印本 | 无草稿 n-gram 池并行解码 | 已有 `lookahead` | ◆ |
| 2024 | 2402.12374 | Sequoia: Scalable, Robust, and Hardware-aware Speculative Decoding | 2024 预印本 | 硬件感知/可扩展投机解码 | `sequoia-2024` | ◆ |
| 2024 | 2408.11049 | MagicDec: Breaking the Latency-Throughput Tradeoff for Long Context Generation with Speculative Decoding | 2024 预印本 | 长上下文中投机与批处理的权衡 | `magicdec-2024` | ○ |
| 2024 | 2411.04975 | SuffixDecoding: Extreme Speculative Decoding for Emerging AI Applications | NeurIPS 2025 Spotlight | 后缀/无模型投机，Agent 重复模式 | `suffixdecoding-2024` | ◆ |
| 2025 | 2503.01840 | EAGLE-3: Scaling up Inference Acceleration of Large Language Models via Training-Time Test | 2025 预印本 | 多层特征融合 + training-time test | `eagle3-2025` | ◆ |
| 2024 | 2404.19737 | Better & Faster Large Language Models via Multi-token Prediction | 2024 预印本 | 训练时多 token 预测 | `mtp-2024` | ◆ |
| 2024 | 2412.19437 | DeepSeek-V3 Technical Report | 2024 技术报告 | MLA + 无辅助损失 MoE + MTP + FP8，MoE 推理系统重要来源 | 已有 `deepseek-v3-2024` | ★ |
| 2024 | 2407.08608 | FlashAttention-3: Fast and Accurate Attention with Asynchrony and Low-precision | 2024 预印本 | Hopper 异步/FP8 attention 内核 | 已有 `flashattention-3` | ◆ |
| 2025 | 2501.01005 | FlashInfer: Efficient and Customizable Attention Engine for LLM Inference Serving | MLSys 2025 | 可定制推理注意力引擎/KV 调度 | 已有 `flashinfer` | ◆ |

### 量化、边缘与单机系统

| 年份 | arXiv | 标题 | 类型/venue | 关系 | 建议 source id | 级别 |
|---|---|---|---|---|---|---|
| 2023 | 2306.07629 | SqueezeLLM: Dense-and-Sparse Quantization | ICML 2024 | 非均匀/稀疏异常值量化（KV 也有存储优化思路） | `squeezellm-2023` | ○ |
| 2023 | 2312.12456 | PowerInfer: Fast Large Language Model Serving with a Consumer-grade GPU | SOSP 2024 | 稀疏激活/热冷神经元，消费级 GPU | `powerinfer-2023` | ◆ |
| 2024 | 2406.06282 | PowerInfer-2: Fast Large Language Model Inference on a Smartphone | 2024 预印本 | 手机端 MoE 推理 | `powerinfer2-2024` | ◆ |
| 2023 | 2312.11514 | LLM in a flash: Efficient Large Language Model Inference with Limited Memory | ACL 2024 | Flash/SSD 权重流式加载 | `llm-in-a-flash-2023` | ◆ |
| 2024 | 2401.14361 | MoE-Infinity: Efficient MoE Inference on Personal Machines with Sparsity-Aware Expert Cache | 2024 预印本 | 专家缓存/卸载 | `moe-infinity-2024` | ○ |
| 2024 | 2412.15803 | WebLLM: A High-Performance In-Browser LLM Inference Engine | 2024 预印本 | 浏览器 WebGPU 推理 | `webllm-2024` | ○ |
| 2023 | 2303.06865 | FlexGen: High-Throughput Generative Inference of Large Language Models with a Single GPU | ICML 2023 | 单卡 offload 与吞吐调度 | 已有 `flexgen` | ◆ |
| 2023 | 2302.11665 | AlpaServe: Statistical Multiplexing with Model Parallelism for Deep Learning Serving | OSDI 2023 | 多模型统计复用 | 已有 `alpaserve` | ◆ |
| 2024 | 2401.14351 | ServerlessLLM: Low-Latency Serverless Inference for Large Language Models | OSDI 2024 | 分层存储加载与冷启动 | 已有 `serverlessllm` | ◆ |

### 推理模型、Agent 与 Test-Time Scaling

| 年份 | arXiv | 标题 | 类型/venue | 关系 | 建议 source id | 级别 |
|---|---|---|---|---|---|---|
| 2025 | 2501.12948 | DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning | 技术报告/预印本；Nature 2025（journal_ref） | 长 CoT 推理模型代表，服务负载变化的直接原因 | 已有 `deepseek-r1-2025` | ★ |
| 2025 | 2501.19393 | s1: Simple test-time scaling | 2025 预印本 | budget forcing 与简单 test-time scaling | 已有 `s1-2025` | ◆ |
| 2024 | 2408.03314 | Scaling LLM Test-Time Compute Optimally can be More Effective than Scaling Model Parameters | 2024 预印本 | test-time compute 与参数规模的取舍 | `test-time-scaling-2024` | ◆ |
| 2024 | 2407.21787 | Large Language Monkeys: Scaling Inference Compute with Repeated Sampling | 2024 预印本 | 重复采样/覆盖扩展，服务成本模型 | 已有 `monkeys-2024` | ◆ |
| 2024 | 2402.01869 | InferCept: Efficient Intercept Support for Augmented Large Language Model Inference | 2024 预印本 | 外部增强/拦截推理的服务支持 | `infercept-2024` | ○ |
| 2025 | 2502.13965 | Autellix: An Efficient Serving Engine for LLM Agents as General Programs | 2025 预印本 | 程序/会话级 Agent 服务调度 | `autellix-2025` | ◆ |
| 2025 | 2509.12464 | Reasoning Models Can be Accurately Pruned Via Chain-of-Thought Reconstruction | ICLR 2026（SGLang 文档标注） | 推理感知剪枝/压缩的校准 | `reasoning-pruning-2025` | ○ |
| 2025 | 2502.03771 | vCache: Verified Semantic Prompt Caching | ICLR 2026 已接收 | 语义缓存与错误界（注意与 KV 前缀缓存区分） | 已有 `vcache-2025` | ○ |

### 多模态与扩散推理服务

| 年份 | arXiv | 标题 | 类型/venue | 关系 | 建议 source id | 级别 |
|---|---|---|---|---|---|---|
| 2023 | 2305.16317 | Parallel Sampling of Diffusion Models | NeurIPS 2023 | 扩散去噪步并行（ParaDiGMS） | `parallel-sampling-diffusion-2023` | ◆ |
| 2023 | 2312.00858 | DeepCache: Accelerating Diffusion Models for Free | 2023 预印本 | 扩散跨步特征缓存 | `deepcache-2023` | ◆ |
| 2024 | 2402.19481 | DistriFusion: Distributed Parallel Inference for High-Resolution Diffusion Models | CVPR 2024 Highlight | 扩散多卡并行 | `distrifusion-2024` | ◆ |
| 2024 | 2411.19108 | Timestep Embedding Tells: It's Time to Cache for Video Diffusion Model | CVPR 2025 | 视频扩散步缓存（TeaCache） | `teacache-2024` | ○ |

### 2026 年最新预印本（KV 安全、稳定性、容量）

| 年份 | arXiv | 标题 | 类型/venue | 关系 | 建议 source id | 级别 |
|---|---|---|---|---|---|---|
| 2026 | 2612.27785 | Your Cache Leaves a Trail: Prompt Leakage through CPU-GPU KV-Cache Management | 2026 预印本 | KV 管理侧信道/提示泄露 | `prompt-leakage-2026` | ◆ |
| 2026 | 2612.23651 | DP-Prefix: Differentially Private Prefix Cache Sharing on LLM Serving Systems | 2026 预印本 | 差分隐私前缀共享 | `dp-prefix-2026` | ○ |
| 2026 | 2612.37815 | Short Prompts, Still Trapped: A Metastable Prefix-Cache Failure in vLLM | 2026 预印本 | 前缀缓存导致的亚稳态/尾延迟故障 | `prefix-metastability-2026` | ○ |
| 2026 | 2612.38927 | Understanding and Preventing KV Capacity Driven Metastability in Agentic LLM Serving | 2026 预印本 | Agent 服务 KV 容量亚稳态 | `kv-metastability-2026` | ○ |

**待核验（检索命中但未逐条 ids 核对）**：`2604.00028`（FlashAttention-3 低头数 decode 的 split heuristic，2026 预印本，标题来自 search）、`2612.33167`（"Model as Inference Advisor: Leveraging LLM Semantics for Agentic KV Cache Scheduling"）、`2612.27994`（"ToolKV: Turning Tool Waits into Scheduling Opportunities for Programmatic Tool-Calling Agents"）、`2612.31925`（MonoKV，已核对）。以上不进入六维建议的 frontier sources，除非后续核对通过。

---


## 建议新增来源

### 一、arXiv 论文（建议加入 `sources.json`）

| id | arxiv | venue | type | note |
|---|---|---|---|---|
| `h2o-2023` | 2306.14048 | NeurIPS 2023 | paper | 重击者 KV 驱逐；KV 压缩原创工作 |
| `streamingllm-2023` | 2309.17453 | ICLR 2024 | paper | attention sink 与滑动窗口，长流式生成 |
| `cachegen-2024` | 2310.07240 | SIGCOMM 2024 | paper | KV 压缩与流式传输 |
| `prompt-cache-2023` | 2311.04934 | MLSys 2024 | paper | 模块化 prefix KV 复用 |
| `kvquant-2024` | 2401.18079 | NeurIPS 2024 | paper | 长上下文 KV 量化 |
| `snapkv-2024` | 2404.14469 | 2024 预印本 | paper | 观察窗口选择保留 KV；NeurIPS 2024 待核验 |
| `cacheblend-2024` | 2405.16444 | 2024 预印本 | paper | RAG 非前缀 KV 融合复用 |
| `quest-2024` | 2406.10774 | ICML 2024 | paper | 查询感知 KV 页稀疏选择 |
| `infinigen-2024` | 2406.19707 | OSDI 2024 | paper | KV offload 与动态管理 |
| `minference-2024` | 2407.02490 | NeurIPS 2024 Spotlight | paper | 长上下文 prefill 动态稀疏注意力 |
| `epic-2024` | 2410.15332 | 2024 预印本 | paper | 位置无关上下文缓存 |
| `nsa-2025` | 2502.11089 | 2025 预印本 | paper | 硬件对齐的可训练稀疏注意力 |
| `atrium-2026` | 2612.38356 | 2026 预印本 | paper | 近最优 KV 管理 |
| `monokv-2026` | 2612.31925 | 2026 预印本 | paper | SuperPOD 统一 KV 池 |
| `sluice-2026` | 2612.36934 | 2026 预印本 | paper | 主机内存 KV 重载调度 |
| `sluicekv-2026` | 2612.39579 | 2026 预印本 | paper | KV I/O 与 GPU 准入协同 |
| `kv-cheese-2026` | 2612.22802 | 2026 预印本 | paper | 面向长时 Agent 的学习式 KV 驱逐 |
| `surrogate-kv-2026` | 2612.32638 | ICLR 2027 已接收 | paper | 非前缀 KV 复用代理上下文 |
| `demandkv-2026` | 2612.35756 | 2026 预印本 | paper | 学习式稀疏 + 分层 KV |
| `flashadapter-kv-2026` | 2612.39343 | 2026 预印本 | paper | SSD 稀疏注意力索引 |
| `infmem-2026` | 2612.32023 | 2026 预印本 | paper | 统一自适应内存管理 |
| `4bit-kv-hopper-2026` | 2611.30027 | 2026 预印本 | paper | Hopper 无 FP4 硬件下的 4bit KV 解码 |
| `llumnix-2024` | 2406.03243 | OSDI 2024 | paper | 跨实例动态调度与迁移 |
| `vattention-2024` | 2405.04437 | ASPLOS 2025 | paper | 非 PagedAttention 的虚拟内存 KV 管理 |
| `muxserve-2024` | 2404.02015 | 2024 预印本 | paper | 多模型时空复用 |
| `loongserve-2024` | 2404.09526 | 2024 预印本 | paper | 长上下文弹性序列并行 |
| `usp-2024` | 2405.07719 | 2024 预印本 | paper | 统一序列并行 |
| `splitwise-2023` | 2311.18677 | 2023 预印本 | paper | PD 相分离 |
| `autellix-2025` | 2502.13965 | 2025 预印本 | paper | Agent 程序级调度引擎 |
| `infercept-2024` | 2402.01869 | 2024 预印本 | paper | 增强推理拦截支持 |
| `burstgpt-2024` | 2401.17644 | 2024 预印本 | paper | 真实 LLM 服务负载 trace |
| `symbiosys-2026` | 2612.32668 | 2026 预印本 | paper | Agent 工作流与服务容量协同 |
| `provisioning-disagg-2026` | 2611.28760 | 2026 预印本 | paper | PD 分离解析模型与 GPU 配置 |
| `qserve-2024` | 2405.04532 | 2024 预印本 | paper | W4A8KV4 系统协同 |
| `tensorbridge-2026` | 2612.39491 | ATC 2026 | paper | FP4 权重桥接到 FP8 Tensor Core |
| `specinfer-2023` | 2305.09781 | ASPLOS 2024 | paper | 树形投机推理与验证 |
| `rest-2023` | 2311.08252 | NAACL 2024 | paper | 检索式投机解码 |
| `sequoia-2024` | 2402.12374 | 2024 预印本 | paper | 可扩展、硬件感知投机解码 |
| `magicdec-2024` | 2408.11049 | 2024 预印本 | paper | 长上下文投机与吞吐权衡 |
| `suffixdecoding-2024` | 2411.04975 | NeurIPS 2025 Spotlight | paper | 后缀式无模型投机 |
| `eagle3-2025` | 2503.01840 | 2025 预印本 | paper | EAGLE-3 多层特征 + training-time test |
| `mtp-2024` | 2404.19737 | 2024 预印本 | paper | 多 token 预测训练 |
| `squeezellm-2023` | 2306.07629 | ICML 2024 | paper | 稠密-稀疏量化 |
| `powerinfer-2023` | 2312.12456 | SOSP 2024 | paper | 消费级 GPU 稀疏激活推理 |
| `powerinfer2-2024` | 2406.06282 | 2024 预印本 | paper | 智能手机 MoE 推理 |
| `llm-in-a-flash-2023` | 2312.11514 | ACL 2024 | paper | Flash/SSD 权重流式加载 |
| `moe-infinity-2024` | 2401.14361 | 2024 预印本 | paper | 个人设备 MoE 专家缓存 |
| `webllm-2024` | 2412.15803 | 2024 预印本 | paper | 浏览器 WebGPU 推理引擎 |
| `test-time-scaling-2024` | 2408.03314 | 2024 预印本 | paper | test-time compute 与参数规模缩放 |
| `reasoning-pruning-2025` | 2509.12464 | ICLR 2026（SGLang 文档标注） | paper | 推理模型剪枝的 CoT 重建校准 |
| `parallel-sampling-diffusion-2023` | 2305.16317 | NeurIPS 2023 | paper | 扩散去噪并行 |
| `deepcache-2023` | 2312.00858 | 2023 预印本 | paper | 扩散跨步缓存 |
| `distrifusion-2024` | 2402.19481 | CVPR 2024 Highlight | paper | 高分辨率扩散分布式并行 |
| `teacache-2024` | 2411.19108 | CVPR 2025 | paper | 视频扩散步缓存 |
| `prompt-leakage-2026` | 2612.27785 | 2026 预印本 | paper | CPU-GPU KV 管理的提示泄露 |
| `dp-prefix-2026` | 2612.23651 | 2026 预印本 | paper | 差分隐私前缀缓存共享 |
| `prefix-metastability-2026` | 2612.37815 | 2026 预印本 | paper | vLLM 前缀缓存亚稳态故障 |
| `kv-metastability-2026` | 2612.38927 | 2026 预印本 | paper | Agent 服务 KV 容量亚稳态 |

**已存在但尚未绑定到 `sys.inf`、建议直接绑定的来源**：`flashattention-2`、`flashattention-3`、`flash-2022`、`mqa-2019`、`deepseek-v3-2024`、`deepseek-r1-2025`、`qwen3-2025`、`monkeys-2024`、`kv-cache-memory-wall-2026`、`samepath-2026`、`vcache-2025`、`routerbench-2024`、`anthropic-prompt-caching`、`mean-cache-2024`、`ragcache-2024`、`mlperf-inference`、`rdma-docs`、`triton-docs`、`cuda-guide`、`deepseek-moe-2024`、`ring-attention`、`yarn-2023`、`inference-optimal-2024`、`qwen25omni-2025`、`shielded-containers-2026`、`s1-2025`、`cs336-2025`。

### 二、官方文档、博客与开源项目（非 arXiv）

| id | url | title | authors/org | year | type | note |
|---|---|---|---|---|---|---|
| `vllm-v1-blog` | https://blog.vllm.ai/2025/01/27/v1-alpha-release.html | vLLM V1: A Major Upgrade to vLLM's Core Architecture | vLLM Team | 2025 | blog | V1 调度器、zero-overhead prefix caching、piecewise CUDA Graph |
| `vllm-anatomy-blog` | https://blog.vllm.ai/2025/09/05/anatomy-of-vllm.html | Inside vLLM: Anatomy of a High-Throughput LLM Inference System | Aleksa Gordic / vLLM | 2025 | blog | 引擎内部架构长文 |
| `vllm-router-blog` | https://blog.vllm.ai/2025/12/13/vllm-router-release.html | vLLM Router: A High-Performance and Prefill/Decode Aware Load Balancer for Large-scale Serving | vLLM Team | 2025 | blog | PD-aware 路由与负载均衡 |
| `vllm-epd-blog` | https://blog.vllm.ai/2025/12/15/vllm-epd.html | Encoder Disaggregation for Scalable Multimodal Model Serving | vLLM Multimodality Workstream | 2025 | blog | 多模态 encoder 分离与缓存 |
| `vllm-large-scale-serving-blog` | https://blog.vllm.ai/2025/12/17/large-scale-serving.html | vLLM Large Scale Serving: DeepSeek @ 2.2k tok/s/H200 with Wide-EP | vLLM Team | 2025 | blog | Wide-EP、DBO、EPLB、PD 分离 |
| `vllm-omni-blog` | https://blog.vllm.ai/2025/11/30/vllm-omni.html | Announcing vLLM-Omni: Easy, Fast, and Cheap Omni-Modality Model Serving | vLLM-Omni Team | 2025 | blog | 全模态服务 |
| `vllm-bitwise-blog` | https://blog.vllm.ai/2025/11/10/bitwise-consistent-train-inference.html | No More Train-Inference Mismatch: Bitwise Consistent On-Policy Reinforcement Learning with vLLM and TorchTitan | vLLM Team | 2025 | blog | 训练-推理逐位一致 |
| `vllm-sleep-blog` | https://blog.vllm.ai/2025/10/26/sleep-mode.html | Zero-Reload Model Switching with vLLM Sleep Mode | Embedded LLM / vLLM | 2025 | blog | 休眠/模型切换 |
| `vllm-semantic-router-blog` | https://blog.vllm.ai/2025/09/11/semantic-router.html | vLLM Semantic Router: Next Phase in LLM inference | vLLM Semantic Router Team | 2025 | blog | 语义路由 |
| `vllm-deepseek32-blog` | https://blog.vllm.ai/2025/09/29/deepseek-v3-2.html | DeepSeek-V3.2-Exp in vLLM: Fine-Grained Sparse Attention in Action | vLLM Team | 2025 | blog | 细粒度稀疏注意力（DSA）服务 |
| `vllm-omni-diffusion-cache-blog` | https://blog.vllm.ai/2025/12/19/vllm-omni-diffusion-cache-acceleration.html | vLLM-Omni Diffusion Cache Acceleration | vLLM-Omni Team | 2025 | blog | 扩散缓存加速 |
| `vllm-disagg-doc` | https://docs.vllm.ai/en/latest/features/disagg_prefill.html | Disaggregated Prefilling (experimental) - vLLM | vLLM Docs | 2025 | docs | 官方 PD 分离文档 |
| `vllm-prefix-cache-doc` | https://docs.vllm.ai/en/latest/design/prefix_caching.html | Automatic Prefix Caching - vLLM | vLLM Docs | 2025 | docs | 自动前缀缓存设计 |
| `vllm-lora-doc` | https://docs.vllm.ai/en/latest/features/lora.html | LoRA Adapters - vLLM | vLLM Docs | 2025 | docs | 多 LoRA 服务 |
| `vllm-sleep-doc` | https://docs.vllm.ai/en/latest/features/sleep_mode.html | Sleep Mode - vLLM | vLLM Docs | 2025 | docs | 休眠模式 |
| `vllm-metrics-doc` | https://docs.vllm.ai/en/latest/design/metrics.html | Metrics - vLLM | vLLM Docs | 2025 | docs | 指标定义 |
| `vllm-cuda-graph-doc` | https://docs.vllm.ai/en/latest/design/cuda_graphs.html | CUDA Graphs - vLLM | vLLM Docs | 2025 | docs | CUDA Graph 设计 |
| `vllm-arch-doc` | https://docs.vllm.ai/en/latest/design/arch_overview.html | Architecture Overview - vLLM | vLLM Docs | 2025 | docs | 引擎架构 |
| `sglang-hicache-doc` | https://docs.sglang.io/docs/advanced_features/hicache_design | HiCache System Design and Optimization - SGLang Documentation | SGLang Team | 2025 | docs | 分层 KV 缓存系统设计 |
| `sglang-pd-doc` | https://docs.sglang.io/docs/advanced_features/pd_disaggregation | PD Disaggregation - SGLang Documentation | SGLang Team | 2025 | docs | PD 分离 |
| `sglang-epd-doc` | https://docs.sglang.io/docs/advanced_features/epd_disaggregation | EPD Disaggregation - SGLang Documentation | SGLang Team | 2026 | docs | VLM 的 Encoder-Prefill-Decode 分离 |
| `sglang-session-cache-doc` | https://docs.sglang.io/docs/advanced_features/session_radix_cache | Session-Aware Radix Cache - SGLang Documentation | SGLang Team | 2026 | docs | 会话 radix 缓存（软保护） |
| `sglang-thinking-budget-doc` | https://docs.sglang.io/docs/advanced_features/thinking_budget | Thinking Budget - SGLang Documentation | SGLang Team | 2026 | docs | 思考预算的三种控制方式 |
| `sglang-rac-doc` | https://docs.sglang.io/docs/advanced_features/reasoning_aware_compression | Reasoning-Aware Compression - SGLang Documentation | SGLang Team | 2026 | docs | 推理模型压缩（CoT 校准） |
| `sglang-deterministic-doc` | https://docs.sglang.io/docs/advanced_features/deterministic_inference | Deterministic Inference - SGLang Documentation | SGLang Team | 2025 | docs | batch-invariant/确定性 |
| `sglang-quantized-kv-doc` | https://docs.sglang.io/docs/advanced_features/quantized_kv_cache | Quantized KV Cache - SGLang Documentation | SGLang Team | 2025 | docs | FP8/FP4/INT8 KV |
| `sglang-paged-experts-doc` | https://docs.sglang.io/docs/advanced_features/paged_experts | Paged Experts - SGLang Documentation | SGLang Team | 2026 | docs | 主机内存专家分页 |
| `sglang-router-doc` | https://docs.sglang.io/docs/advanced_features/dp_dpa_router_guide | DP, DPA and sgl-router - SGLang Documentation | SGLang Team | 2025 | docs | DP/DPA 与路由 |
| `sglang-adaptive-spec-doc` | https://docs.sglang.io/docs/advanced_features/adaptive_speculative_decoding | Adaptive Speculative Decoding - SGLang Documentation | SGLang Team | 2026 | docs | 自适应草稿步数 |
| `sglang-radix-eviction-doc` | https://docs.sglang.io/docs/advanced_features/radix_eviction_policy | Radix Cache Eviction Policies - SGLang Documentation | SGLang Team | 2026 | docs | LRU/LFU/优先级驱逐 |
| `sglang-lora-doc` | https://docs.sglang.io/docs/advanced_features/lora | LoRA - SGLang Documentation | SGLang Team | 2025 | docs | 多 LoRA 服务（URL 由 sitemap 核对） |
| `sglang-vlm-performance-tuning-doc` | https://docs.sglang.io/docs/advanced_features/vlm_performance_tuning | VLM Performance Tuning - SGLang Documentation | SGLang Team | 2026 | docs | VLM 性能调优（URL 由 sitemap 核对） |
| `sglang-v04-blog` | https://lmsys.org/blog/2024-12-04-sglang-v0-4/ | SGLang v0.4: Zero-Overhead Batch Scheduler, Cache-Aware Load Balancer, Faster Structured Outputs | SGLang Team | 2024 | blog | 零开销调度与缓存感知 LB |
| `sglang-hicache-blog` | https://lmsys.org/blog/2025-09-10-sglang-hicache/ | SGLang HiCache: Fast Hierarchical KV Caching with Your Favorite Storage Backends | SGLang Team | 2025 | blog | HiCache 发布 |
| `sglang-hicache-distributed-blog` | https://lmsys.org/blog/2026-11-02-hicache-distributed-serving/ | HiCache Across Multi-Parallelism and Distributed Serving | SGLang Team | 2026 | blog | 分布式 HiCache |
| `sglang-mtp-blog` | https://lmsys.org/blog/2025-07-17-mtp/ | Accelerating SGLang with Multiple Token Prediction | SGLang Team | 2025 | blog | MTP 加速实践 |
| `sglang-deterministic-blog` | https://lmsys.org/blog/2025-09-22-sglang-deterministic/ | Towards Deterministic Inference in SGLang and Reproducible RL Training | SGLang Team | 2025 | blog | 确定性推理与 RL 复现 |
| `sglang-pdmux-blog` | https://lmsys.org/blog/2025-09-28-pdmux/ | PD-Multiplexing: Unlocking High-Goodput LLM Serving with GreenContext | SGLang Team | 2025 | blog | PD 时分复用（URL slug 来自 LMSYS 元数据，待核验） |
| `sglang-eagle3-vertex-blog` | https://lmsys.org/blog/2025-12-01-eagle3-vertex/ | From research to production: Accelerate OSS LLM with EAGLE-3 on Vertex | SGLang/SGLang 团队 | 2025 | blog | EAGLE-3 生产实践（待核验） |
| `sglang-kimi-k2-ep-blog` | https://lmsys.org/blog/2025-07-20-k2-large-scale-ep/ | Deploying Kimi K2 with PD Disaggregation and Large-Scale Expert Parallelism on 128 H200 GPUs | SGLang Team | 2025 | blog | 大规模 PD + EP（待核验） |
| `sglang-gb200-blog` | https://lmsys.org/blog/2025-09-25-gb200-part-2/ | Deploying DeepSeek on GB200 NVL72 with PD and Large Scale EP (Part II) | SGLang Team | 2025 | blog | GB200 PD+EP（待核验） |
| `sglang-nvfp4-kv-blog` | https://lmsys.org/blog/2026-09-16-nvfp4-kv-cache/ | Accelerating Long-Context and Agentic Inference with NVFP4 KV Cache | SGLang Team | 2026 | blog | NVFP4 KV |
| `sglang-hisparse-blog` | https://lmsys.org/blog/2026-04-10-sglang-hisparse/ | HiSparse: Turbocharging Sparse Attention with Hierarchical Memory | SGLang Team | 2026 | blog | 稀疏注意力 + 分层内存（待核验） |
| `sglang-paged-experts-blog` | https://lmsys.org/blog/2026-12-02-paged-experts/ | Paged Experts: Serving MoE Models Larger Than Your GPU in SGLang | SGLang Team | 2026 | blog | 超大 MoE 分页专家（待核验） |
| `sglang-diffusion-blog` | https://lmsys.org/blog/2025-11-07-sglang-diffusion/ | SGLang Diffusion: Accelerating Video and Image Generation | SGLang Team | 2025 | blog | 扩散推理（待核验） |
| `sglang-fast-recovery-blog` | https://lmsys.org/blog/2026-08-21-sglang-fast-recovery/ | Fast Engine Recovery: Sub-Second Engine Restart for SGLang via Weight Cache Daemon | SGLang Team | 2026 | blog | 快速恢复/权重缓存（待核验） |
| `sglang-security-blog` | https://lmsys.org/blog/2026-10-26-cf-security/ | SGLang security update: improving request isolation | SGLang Team | 2026 | blog | 请求隔离 |
| `sglang-rfork-blog` | https://lmsys.org/blog/2025-12-10-rfork/ | Let Tensors Fly — Accelerating Large Model Weight Loading with R-Fork | SGLang Team | 2025 | blog | 权重加载加速（待核验） |
| `sglang-chunked-pipeline-blog` | https://lmsys.org/blog/2026-01-15-chunked-pipeline/ | Pipeline Parallelism in SGLang: Scaling to Million-Token Contexts and Beyond | SGLang Team | 2026 | blog | 长上下文分块流水（待核验） |
| `sglang-hetero-epd-blog` | https://lmsys.org/blog/2026-06-01-hetero-epd/ | Heterogeneous CPU + GPU EPD Disaggregation to Boost VLM Serving | SGLang Team | 2026 | blog | 异构 EPD（待核验） |
| `sglang-constrained-beam-blog` | https://lmsys.org/blog/2026-12-11-sglang-generative-retrieval/ | Generative Retrieval in SGLang: Production-Scale Constrained Beam Search | SGLang Team | 2026 | blog | 约束 beam search 服务（待核验） |
| `sglang` | （已有）https://arxiv.org/abs/2312.07104 | SGLang: Efficient Execution of Structured Language Model Programs | SGLang Team | 2023 | paper | 已有来源；建议更新 `/` 文档 URL |
| `sglang-docs` | （已有）https://docs.sglang.ai/ | SGLang documentation | SGLang Team | 2025 | docs | 可更新为 https://docs.sglang.io/（已核对可访问） |
| `trtllm-disagg-doc` | https://nvidia.github.io/TensorRT-LLM/features/disagg-serving.html | Disaggregated Serving — TensorRT LLM | NVIDIA | 2025 | docs | TRT-LLM PD 分离 |
| `trtllm-kvcache-doc` | https://nvidia.github.io/TensorRT-LLM/features/kvcache.html | KV Cache System — TensorRT LLM | NVIDIA | 2025 | docs | KV 缓存系统 |
| `trtllm-quant-doc` | https://nvidia.github.io/TensorRT-LLM/features/quantization.html | Quantization — TensorRT LLM | NVIDIA | 2025 | docs | 量化支持 |
| `lmcache-repo` | https://github.com/LMCache/LMCache | LMCache: Supercharge Your LLM with the Fastest KV Cache Layer | LMCache | 2025 | project | KV 分层/共享层实现 |
| `deepep-repo` | https://github.com/deepseek-ai/DeepEP | DeepEP: an efficient expert-parallel communication library | DeepSeek-AI | 2025 | project | MoE all-to-all 通信库 |
| `eplb-repo` | https://github.com/deepseek-ai/EPLB | EPLB: Expert Parallelism Load Balancer | DeepSeek-AI | 2025 | project | 专家并行负载均衡 |
| `deepgemm-repo` | https://github.com/deepseek-ai/DeepGEMM | DeepGEMM: clean and efficient BLAS kernel library on GPU | DeepSeek-AI | 2025 | project | FP8 GEMM/MLA 内核 |
| `flashmla-repo` | https://github.com/deepseek-ai/FlashMLA | FlashMLA: Efficient Multi-head Latent Attention Kernels | DeepSeek-AI | 2025 | project | MLA 专属内核 |
| `mlc-llm-repo` | https://github.com/mlc-ai/mlc-llm | MLC-LLM: Universal LLM Deployment Engine with ML Compilation | MLC AI | 2025 | project | 编译式多硬件部署 |
| `dynamo-docs` | https://docs.nvidia.com/dynamo/latest/index.html | Dynamo | NVIDIA | 2025 | docs | 分布式推理框架文档 |
| `executorch-docs` | https://pytorch.org/executorch/stable/index.html | ExecuTorch Documentation | PyTorch | 2025 | docs | 端侧/移动运行时 |
| `onnxruntime-genai-docs` | https://onnxruntime.ai/docs/genai/ | Generate API (Preview) | Microsoft ONNX Runtime | 2025 | docs | 端侧生成式 API |
| `ray-serve-llm-docs` | https://docs.ray.io/en/latest/serve/llm/index.html | Serving LLMs — Ray | Ray Project | 2025 | docs | 分布式 LLM 服务框架 |
| `aibrix-repo` | https://github.com/vllm-project/aibrix | AIBrix: Cost-efficient and pluggable Infrastructure components for GenAI inference | vLLM Project | 2025 | project | 推理基础设施组件 |
| `llm-d-repo` | https://github.com/llm-d/llm-d | llm-d: State of the art inference performance with modern accelerators on Kubernetes | llm-d | 2025 | project | Kubernetes 推理编排 |
| `mlsysbook` | https://mlsysbook.ai/ | Machine Learning Systems: The AI Engineering Textbook (Harvard & MIT Press) | Harvard/MIT Press | 2025 | book | 系统教材（含推理性能建模章节线索） |

> 注：带「待核验」的博客 URL 来自 LMSYS 博客页内嵌元数据中的 slug（标题/日期准确），但未逐条 `curl` 确认最终 URL；加入 `sources.json` 前应逐条访问确认。`sglang` v1.0 发布博客（2026-12-04）在元数据中存在，但直接访问出现 307 重定向，暂不列出 URL。

---

## 六维建议

> 说明：当前 `src/data/knowledge/domains/systems.json` 尚无 `outcomes`/`frontier` 字段（`foundations.json`/`core.json` 已有），建议在落地 `sys.inf` 时先补齐。以下 `sources` 均为本笔记「建议新增来源」或已存在来源 id。

### 1. 分支级（`sys.inf`）

**outcomes（3 条）**

| capability | standard |
|---|---|
| 推理瓶颈与容量建模 | 能给定模型/GPU/精度/上下文/并发，推导 KV 与权重的显存、带宽与 FLOPs 预算，判断请求处于 compute-bound 还是 memory-bound，并解释 MQA/GQA/MLA 与量化的影响。 |
| 调度与 SLO 设计 | 能针对 TTFT/TPOT/goodput 设计连续批处理、chunked prefill、抢占、PD 分离与路由策略，并用排队/负载分布说明尾延迟与容量冗余。 |
| 引擎选型与系统组合 | 能比较 vLLM/SGLang/TensorRT-LLM/llama.cpp 的架构取舍，组合量化、投机、KV 复用与分布式方案，并说明在给定负载下的收益边界与失效条件。 |

**frontier（3 条）**

1. **title**：PD 分离与 KV 中心架构进入生产级  
   **year**：2026；**kind**：预印本/官方博客  
   **summary**：DistServe/Splitwise 之后，2025–2026 的 vLLM/SGLang 生产实践把 PD 分离、Wide-EP、KV 池化与缓存感知路由组合到千卡级部署；HiCache/LMCache/MonoKV 把 KV 变成跨 GPU/主机/SSD 的独立内存层级，调度围绕缓存位置与传输。  
   **sources**：`['distserve', 'mooncake', 'vllm-large-scale-serving-blog', 'sglang-hicache-blog', 'sglang-kimi-k2-ep-blog', 'vllm-router-blog']`
2. **title**：推理模型与 Agent 负载重塑服务系统  
   **year**：2026；**kind**：预印本/官方文档  
   **summary**：长 CoT、并行采样/树搜索、工具调用会话使输出长度与请求形态显著变化；thinking budget、reasoning-aware compression、session radix cache、程序级调度（Autellix/InferCept/SymbioSys）把调度单元从单请求提升到会话/程序，KV 容量成为 Agent 服务稳定性的关键。  
   **sources**：`['deepseek-r1-2025', 's1-2025', 'autellix-2025', 'sglang-thinking-budget-doc', 'sglang-session-cache-doc', 'symbiosys-2026']`
3. **title**：低精度、确定性与缓存安全成为一等约束  
   **year**：2026；**kind**：预印本/官方博客  
   **summary**：Blackwell NVFP4/MXFP4、W4A8KV4 与 Hopper 上的 4bit KV 解码推动 4bit 进入生产；同时 batch-invariant kernel、逐位一致（SamePath）与 KV 缓存侧信道/DP 前缀共享让「可复现」和「可隔离」成为与吞吐并列的系统目标。  
   **sources**：`['qserve-2024', 'tensorbridge-2026', '4bit-kv-hopper-2026', 'samepath-2026', 'vllm-bitwise-blog', 'prompt-leakage-2026']`

### 2. 主题级 outcomes 与 frontier

**`sys.inf.kv`**
- outcomes：
  - 容量与架构：能推导 KV 字节数（含 K/V 两份、层数、kv_heads、head_dim、dtype），比较 MHA/MQA/GQA/MLA 的容量与精度取舍。
  - 分页与共享：能解释块表、引用计数、copy-on-write 与前缀共享，估算碎片与并发上限。
  - 缓存治理：能比较驱逐/稀疏、量化、分层 offload 与生命周期策略的收益、精度与延迟代价。
- frontier：
  - 「KV cache 成为独立内存层级」(2026, 预印本/官方文档) — HiCache/LMCache/MonoKV 等把 KV 从 GPU 扩展到主机/SSD/机柜池，传输与预取成为核心。sources: `['sglang-hicache-blog', 'lmcache-repo', 'kv-cache-memory-wall-2026', 'monokv-2026']`
  - 「稀疏与可学习 KV 管理」(2026, 预印本) — 从 H2O/SnapKV 到 Quest/MInference/NSA，再到学习式驱逐与近最优管理。sources: `['h2o-2023', 'snapkv-2024', 'quest-2024', 'nsa-2025', 'kv-cheese-2026', 'atrium-2026']`
  - 「KV 缓存安全与隐私」(2026, 预印本) — CPU-GPU KV 管理可泄露提示词，推动租户域隔离与 DP 前缀共享。sources: `['prompt-leakage-2026', 'dp-prefix-2026']`

**`sys.inf.batching`**
- outcomes：
  - 迭代级调度：能解释 continuous/selective batching 与 token budget，推导 chunked prefill 对 TBT/TTFT 的影响。
  - 抢占与公平：能比较 recompute 与 swap，设计优先级/deadline/公平队列并分析尾延迟。
  - 预算与内存：能从 profiling 结果估算 `max_num_seqs` 与 KV 块数，理解调度与分配器的耦合。
- frontier：
  - 「程序/会话级调度」(2026, 预印本) — Autellix/InferCept/SymbioSys 把调度对象从单请求提升到 Agent 程序与会话。sources: `['autellix-2025', 'infercept-2024', 'symbiosys-2026']`
  - 「PD 复用与双批重叠」(2026, 官方博客) — PD-Mux（GreenContext 时分复用）与 Dual-Batch Overlap 在分离与共置之间取值。sources: `['sglang-pdmux-blog', 'vllm-large-scale-serving-blog']`
  - 「亚稳态与尾延迟治理」(2026, 预印本) — 前缀缓存与 KV 容量可触发亚稳态故障，需要 admission/驱逐/告警。sources: `['prefix-metastability-2026', 'kv-metastability-2026']`

**`sys.inf.engine`**
- outcomes：
  - 引擎分层：能画出 OpenAI API、tokenizer、调度器、执行器、KV 管理器、采样器与流式输出的请求生命周期。
  - 后端权衡：能比较 vLLM/SGLang/TensorRT-LLM/llama.cpp 在易用性、性能、硬件绑定与模型覆盖上的取舍。
  - 内核与图执行：能解释 CUDA Graph、torch.compile、注意力后端与量化内核的适用条件。
- frontier：
  - 「引擎架构代际升级」(2025–2026, 官方博客/文档) — vLLM V1 重构调度/前缀缓存/piecewise CUDA Graph；SGLang v0.4 零开销调度与 v1.0；TensorRT-LLM 提供 PyTorch 后端。sources: `['vllm-v1-blog', 'sglang-v04-blog', 'trtllm-quant-doc', 'sglang-docs']`
  - 「内核可插拔与架构专用化」(2026, 预印本/开源) — FlashInfer、FlashAttention-3、FlashMLA、DeepGEMM 与 DSA/稀疏内核成为引擎差异化来源。sources: `['flashinfer', 'flashattention-3', 'flashmla-repo', 'deepgemm-repo', 'vllm-deepseek32-blog']`
  - 「多 LoRA 与服务框架化」(2025–2026, 预印本/官方文档) — Punica/S-LoRA 之后，vLLM/SGLang 原生支持 LoRA；Dynamo/llm-d/AIBrix 把路由、PD 与弹性下沉到编排层。sources: `['punica-2023', 'slora-2023', 'vllm-lora-doc', 'dynamo-docs', 'llm-d-repo']`

**`sys.inf.quant`**
- outcomes：
  - PTQ 原理：能解释 GPTQ 的二阶误差补偿、AWQ 的激活感知缩放、SmoothQuant 的 W8A8 平滑。
  - 低精度权衡：能比较 INT8/FP8/INT4/FP4 与 KV 量化在精度、显存、吞吐上的代价，理解离群值与校准集的作用。
  - 系统协同：能说明 W4A8KV4、融合反量化内核与硬件代际（Hopper/Blackwell）的匹配关系。
- frontier：
  - 「FP4/NVFP4 与 MXFP4 进入推理」(2026, 预印本/官方博客) — Blackwell 原生 FP4、SGLang NVFP4 KV、TensorBridge 与 Hopper 4bit KV。sources: `['qserve-2024', 'sglang-nvfp4-kv-blog', 'tensorbridge-2026', '4bit-kv-hopper-2026']`
  - 「KV cache 量化与压缩协同」(2024–2026, 预印本/文档) — KIVI/KVQuant/FP8/FP4 KV 与分页/驱逐/分层缓存联合设计。sources: `['kivi', 'kvquant-2024', 'sglang-quantized-kv-doc', 'kv-cache-memory-wall-2026']`
  - 「量化与训练/RL 对齐」(2024–2026, 技术报告/官方博客) — DeepSeek-V3 FP8 训练/推理与 vLLM bitwise 一致，量化误差与训练-推理一致性相互影响。sources: `['deepseek-v3-2024', 'vllm-bitwise-blog']`

**`sys.inf.spec`**
- outcomes：
  - 无损性：能推导投机解码的接受率/拒绝采样分布等价性，并给出加速比与接受率、草稿成本的关系。
  - 草稿方法：能比较独立草稿模型、Medusa、EAGLE/EAGLE-2/3、MTP、n-gram/REST/后缀的适用条件。
  - 系统集成：能解释批大小、序列长度、树验证内核、自适应步数对收益的影响。
- frontier：
  - 「EAGLE-3 与训练时测试」(2025, 预印本/官方博客) — 多层特征融合与 training-time test，提高接受长度。sources: `['eagle3-2025', 'sglang-eagle3-vertex-blog']`
  - 「MTP 成为模型原生能力」(2024–2026, 技术报告/官方博客) — DeepSeek-V3 与 Meta 的多 token 预测，SGLang 的 MTP 实践。sources: `['deepseek-v3-2024', 'mtp-2024', 'sglang-mtp-blog']`
  - 「无模型/自适应投机」(2024–2026, 预印本/官方文档) — REST、SuffixDecoding、MagicDec 与 SGLang 自适应步数。sources: `['rest-2023', 'suffixdecoding-2024', 'magicdec-2024', 'sglang-adaptive-spec-doc']`

**`sys.inf.distributed`**
- outcomes：
  - 并行策略：能比较 TP/PP/EP 的显存、通信与延迟取舍，解释 decode 阶段 TP 同步对 TPOT 的影响。
  - PD 分离：能解释 DistServe/Splitwise 的 goodput 目标、资源配比与 KV 传输，判断何时值得分离。
  - 路由与弹性：能设计基于缓存亲和、队列长度与 SLO 的路由/扩缩，并处理冷启动与迁移。
- frontier：
  - 「生产级 PD + Wide-EP」(2025–2026, 官方博客) — vLLM Wide-EP/Dual-Batch Overlap/EPLB 与 SGLang Kimi K2、GB200 的大规模 PD+EP。sources: `['vllm-large-scale-serving-blog', 'sglang-kimi-k2-ep-blog', 'sglang-gb200-blog', 'deepseek-v3-2024']`
  - 「KV 中心与分布式缓存池」(2025–2026, 预印本/官方博客) — Mooncake、HiCache 分布式、MonoKV/LMCache 把 KV 变成集群级资源。sources: `['mooncake', 'sglang-hicache-distributed-blog', 'monokv-2026', 'lmcache-repo']`
  - 「MoE 解耦与专家并行」(2025–2026, 预印本/开源) — MegaScale-Infer、DeepEP/EPLB/DeepGEMM、Paged Experts 与专家卸载。sources: `['megascale-infer', 'deepep-repo', 'eplb-repo', 'sglang-paged-experts-doc']`

**`sys.inf.serving`**
- outcomes：
  - 指标与 SLO：能定义 TTFT、TPOT、TBT/ITL、端到端延迟与 goodput，按分位数和长度分布报告。
  - 排队与容量：能用排队论直觉解释利用率-延迟曲线、突发与长尾，按实测曲线估算副本与 GPU 数。
  - 多模型复用：能解释统计复用、模型切换成本与配额隔离，比较 AlpaServe/MuxServe 与路由层方案。
- frontier：
  - 「缓存/PD 感知路由」(2025–2026, 官方文档/博客) — vLLM Router、SGLang router/DPA 与 Llumnix 动态调度。sources: `['vllm-router-blog', 'sglang-router-doc', 'llumnix-2024', 'sglang-v04-blog']`
  - 「容量解析模型与真实 trace」(2024–2026, 预印本) — BurstGPT、PD 分离解析配置与推理感知缩放律。sources: `['burstgpt-2024', 'provisioning-disagg-2026', 'inference-optimal-2024', 'mlperf-inference']`
  - 「多租户统计复用与快速切换」(2024–2026, 预印本/官方博客) — AlpaServe/MuxServe 与 vLLM sleep mode 零重载切换。sources: `['alpaserve', 'muxserve-2024', 'vllm-sleep-blog']`

**`sys.inf.edge`**
- outcomes：
  - 约束建模：能估算端侧权重/量化/KV/激活内存与带宽/功耗约束，判断可跑模型与上下文。
  - 端侧运行时：能比较 llama.cpp/GGUF、MLC-LLM、WebLLM、ExecuTorch/ONNX Runtime GenAI 的后端与算子覆盖。
  - 端云协同：能基于任务难度、隐私、延迟与网络条件设计端云路由/验证策略。
- frontier：
  - 「稀疏激活与专家/权重卸载」(2023–2026, 论文/开源) — PowerInfer/PowerInfer-2、LLM in a flash、MoE-Infinity。sources: `['powerinfer-2023', 'powerinfer2-2024', 'llm-in-a-flash-2023', 'moe-infinity-2024']`
  - 「浏览器与移动统一运行时」(2024–2026, 预印本/官方文档) — WebLLM、MLC-LLM、ExecuTorch、ONNX Runtime GenAI。sources: `['webllm-2024', 'mlc-llm-repo', 'executorch-docs', 'onnxruntime-genai-docs']`
  - 「端侧量化与小模型服务」(2025–2026, 开源/技术报告) — llama.cpp 生态、AWQ/GPTQ 端侧格式与 2025 小模型。sources: `['llama-cpp-repo', 'awq', 'qwen3-2025']`

**`sys.inf.reliability`**
- outcomes：
  - 故障与降级：能区分可重试/不可重试错误，设计健康检查、超时、幂等重试、流式断连恢复与降级。
  - 冷启动与弹性：能解释权重加载瓶颈，使用分层存储/prewarm/休眠切换/快速恢复降低启动延迟。
  - 多租户隔离：能设计配额、缓存键作用域、审计与升级策略，防止噪声邻居和跨租户泄露。
- frontier：
  - 「确定性推理与训练-推理一致」(2025–2026, 官方文档/预印本) — SGLang batch-invariant、vLLM bitwise、SamePath 全栈确定性。sources: `['samepath-2026', 'sglang-deterministic-blog', 'vllm-bitwise-blog']`
  - 「KV 缓存侧信道与隐私」(2026, 预印本/官方博客) — Prompt leakage、DP-Prefix、请求隔离与机密容器。sources: `['prompt-leakage-2026', 'dp-prefix-2026', 'sglang-security-blog', 'shielded-containers-2026']`
  - 「亚稳态与快速恢复」(2026, 预印本/官方博客) — KV 容量/前缀缓存亚稳态、SGLang 快速恢复与 vLLM sleep mode。sources: `['kv-metastability-2026', 'prefix-metastability-2026', 'sglang-fast-recovery-blog', 'vllm-sleep-blog']`

**新增主题 `sys.inf.reasoning`（建议）**
- outcomes：
  - 负载建模：能按输出长度分布、采样数、验证成本估算容量、KV 与成本，区分 reasoning/answer token。
  - 并行与树搜索服务：能设计 fork/join、分支 KV、验证器部署与请求组计量。
  - 预算与 Agent 调度：能实现 thinking budget、压缩/修剪与会话级缓存/调度，并定义任务级 SLO。
- frontier：
  - 「推理模型服务系统化」(2025–2026, 官方文档/论文) — thinking budget、reasoning-aware compression、semantic router。sources: `['deepseek-r1-2025', 'sglang-thinking-budget-doc', 'sglang-rac-doc', 'vllm-semantic-router-blog']`
  - 「Agent 程序级调度」(2025–2026, 预印本) — Autellix/InferCept/SymbioSys。sources: `['autellix-2025', 'infercept-2024', 'symbiosys-2026']`
  - 「并行采样与验证服务」(2024–2026, 预印本/官方博客) — Large Language Monkeys、树验证/约束 beam、SuffixDecoding。sources: `['monkeys-2024', 'suffixdecoding-2024', 'eagle2', 'sglang-constrained-beam-blog']`

**新增主题 `sys.inf.multimodal`（P2 建议）**
- outcomes：
  - 阶段拆解：能把多模态请求拆为 encoder/prefill/decode/去噪步，并为各阶段选并行与缓存策略。
  - 服务指标：能定义首帧/单张/每秒帧/端到端延迟与多模态容量，解释 EPD 分离的收益与代价。
- frontier：
  - 「EPD 分离成为多模态标准架构」(2025–2026, 官方文档/博客) — vLLM encoder disaggregation、SGLang EPD/hetero-EPD。sources: `['vllm-epd-blog', 'sglang-epd-doc', 'sglang-hetero-epd-blog']`
  - 「扩散/全模态服务栈成型」(2025–2026, 官方博客/论文) — vLLM-Omni、SGLang-Diffusion、DistriFusion/TeaCache。sources: `['vllm-omni-blog', 'sglang-diffusion-blog', 'distrifusion-2024', 'teacache-2024']`

### 3. Storyline 改写（`story.sys.inf`）

- 保留现有 9 阶段骨架，但更新阶段 nodes 与 summary：
  - `divergence`：nodes 增加 `sys.inf.reasoning`（推理/Agent 负载开始分化）；原 nodes 中的 engine/quant/spec/distributed 保留。
  - `mainstream`：nodes 增加 `sys.inf.reasoning`；summary 补「PD+Wide-EP、缓存感知路由、thinking budget 与 KV 分层」。
  - `frontier`：nodes 建议改为 `['sys.inf.kv', 'sys.inf.distributed', 'sys.inf.reasoning', 'sys.inf.reliability', 'sys.inf.multimodal']`；summary 改为「KV 分层/池化、PD+Wide-EP、推理/Agent 负载、确定性/缓存安全、多模态 EPD 与扩散服务」；limitation 补「收益强依赖负载与硬件代际，公开复现少」。
  - `open`：nodes 增加 `sys.inf.reasoning`、`sys.inf.kv`；开放问题新增「长 CoT/并行采样的 token 预算与 SLO 如何定义」「Agent 会话缓存的隔离与命中率如何兼得」「KV 分层/池化的传输成本与命中率边界」「跨 GPU 代际的确定性是否可普及」「多模态 EPD 的阶段配比与 SLO」。
- threads 改写：
  - 修改「并行路线：单实例扩展 vs Prefill-Decode 分离」→ 标题「并行路线：单实例优化 vs PD 分离 vs KV 中心架构」；summary 加入 PD-Mux、KV 池化与缓存感知路由；nodes 增加 `sys.inf.kv`。
  - 新增 thread「KV 缓存治理路线：分页 → 驱逐/稀疏 → 分层/池化」nodes `['sys.inf.kv', 'sys.inf.quant']`。
  - 新增 thread「从外挂加速到模型协同：投机解码 vs MTP/EAGLE-3」nodes `['sys.inf.spec', 'sys.inf.engine']`。
  - 新增 thread「引擎与内核：vLLM V1 / SGLang v1 / TensorRT-LLM 与可插拔内核」nodes `['sys.inf.engine']`。
  - 新增 thread「负载分化：chat → 推理/Agent → 多模态」nodes `['sys.inf.reasoning', 'sys.inf.serving', 'sys.inf.multimodal']`。
- sources 更新：`story.sys.inf.sources` 追加 `deepseek-v3-2024`、`eagle3-2025`、`sglang-hicache-blog`、`autellix-2025`、`vllm-v1-blog`、`kv-cache-memory-wall-2026`。

### 4. 学习路径（`paths.json`）建议

- `inference`（推理优化工程师）：在「KV Cache、批处理与引擎」之后新增阶段「推理负载与 Agent 服务」：`['sys.inf.reasoning', 'sys.inf.serving']`；`advanced` 的「模型架构与长上下文优化」加入 `sys.inf.multimodal`；`frontier` 的「推理时计算的调度」加入 `sys.inf.reasoning`（现有 `core.reasoning.tts/search/verifier` 保留）。
- `ai-infra`：`advanced`「推理引擎与内存优化」加入 `sys.inf.reasoning`；「分布式推理与边缘」加入 `sys.inf.multimodal`；`interview` 增加 `['sys.inf.kv', 'sys.inf.reasoning']` 与 `['sys.inf.distributed', 'sys.inf.reliability']` 的组合。
- `agent-infra`：`frontier` 加入 `sys.inf.reasoning`（会话/程序级服务），与 `agt.infra.*` 联动。
- `rag-search`：`advanced`「在线系统与记忆」可加入 `sys.inf.kv` 的 prefix/session cache 与 `prompt-leakage-2026` 关联。

### 5. 来源（`sources.json`）

- 按「建议新增来源」表补新来源，并把「已存在但未绑定」的 26 个来源直接绑定到对应单元/frontier。
- `sglang-docs` 的 URL 可从 `https://docs.sglang.ai/` 更新为 `https://docs.sglang.io/`（已核对可访问）；SGLang 中文档新增大量 advanced_features，可直接作为 `source:`。
- 对 2026 年 LMSYS 博客 URL 逐条 `curl` 核对后再写入 `verified` 字段；`sglang-v1-blog` 因 307 暂缓。

### 6. 内容与结构

- 先按「纠偏与更新建议」改写现有单元（尤其 `kv.capacity`/`kv.prefix`/`batching.memory`/`engine.runtime`/`engine.ecosystem`/`quant.fp8kv`/`spec.lookahead`/`distributed.routing`/`serving.queue`/`edge.runtime`/`reliability.*`）。
- 再按「缺口与新增建议」写新单元；每个单元遵循 `content-brief.md`：问题动机、先修、严格定义、推导/机制、伪代码、手算示例、变体对照、成立条件/误区、2024+ 前沿、自测、参考来源与覆盖检查。
- 单元正文的复杂度：新主题 `sys.inf.reasoning` 4 单元、`sys.inf.kv` 新增 3 单元、`distributed.moe` 等 8 个增补单元可分批落地；优先 P0（reasoning 主题、kv 三单元、distributed.moe、serving.lora、reliability.determinism）。

---

## 参考课程与权威资料

### 课程与教材

- **Stanford CS336: Language Modeling from Scratch（Spring 2025）**：<https://stanford-cs336.github.io/spring2025/>（已访问，标题核对）。课程覆盖 kernels/Triton（Lecture 5）、并行（Lecture 6–7）、scaling laws（Lecture 8/10）与 **Inference（Lecture 9，Percy）**，配套 assignments 包含 FlashAttention-2 Triton 实现与 profiling/benchmark；适合作为「从零实现推理内核与并行」的练习来源。
- **Machine Learning Systems: The AI Engineering Textbook（Harvard & MIT Press, mlsysbook.ai）**：<https://mlsysbook.ai/>（已访问）。提供 ML 系统 taxonomy、训练/推理分析性能模型（Iron Law of ML Systems）与章节学习单，适合作为系统性能建模与容量规划的教材。
- **Programming Massively Parallel Processors（4th ed.，已有 `pmpp-4e`）**：GPU 执行模型、内存层次与并行模式，支撑 `sys.hw` 与内核章节。
- **Computer Architecture: A Quantitative Approach（6th ed.，已有 `hennessy-patterson-2017`）**：存储层次与性能模型；**AI and Memory Wall（已有 `ai-memory-wall`）**：带宽受限视角。
- **MLPerf Inference: Datacenter（已有 `mlperf-inference`）**：<https://mlcommons.org/benchmarks/inference-datacenter/>（已访问）——推理基准与指标口径（吞吐/延迟/合规配置）。

### 官方文档与博客

- **vLLM**：文档 <https://docs.vllm.ai/en/latest/>（已访问）与博客 <https://blog.vllm.ai/>（已访问）。重点页面：V1 架构发布（2025-01-27）、Inside vLLM（2025-09-05）、PD 分离、prefix caching、LoRA、sleep mode、metrics、CUDA Graph、disagg_prefill；博客 Large Scale Serving（2025-12-17）、vLLM Router（2025-12-13）、Encoder Disaggregation（2025-12-15）、vLLM-Omni（2025-11-30）、bitwise consistent（2025-11-10）、DeepSeek-V3.2 sparse attention（2025-09-29）。
- **SGLang**：文档 <https://docs.sglang.io/>（已访问；<https://docs.sglang.ai/> 亦可访问）与 LMSYS 博客 <https://lmsys.org/blog/>（已访问）。重点页面：HiCache 设计与分布式、PD/EPD disaggregation、session-aware radix cache、thinking budget、reasoning-aware compression、deterministic inference、quantized KV cache、paged experts、sgl-router/DPA、adaptive speculative decoding、radix eviction policies、SGLang v0.4（2024-12-04）、SGLang HiCache（2025-09-10）、MTP（2025-07-17）、确定性推理（2025-09-22）、PD-Mux（2025-09-28）、NVFP4 KV（2026-09-16）。
- **TensorRT-LLM**：仓库 <https://github.com/NVIDIA/TensorRT-LLM>（已访问）与文档 <https://nvidia.github.io/TensorRT-LLM/>（已访问）；重点：Disaggregated Serving、KV Cache System、Quantization、Attention（MHA/MQA/GQA）。
- **llama.cpp**：<https://github.com/ggml-org/llama.cpp>（已访问）——GGUF 格式、CPU SIMD/Metal/CUDA 后端与端侧量化。
- **MLC-LLM**：<https://github.com/mlc-ai/mlc-llm>（已访问）——ML 编译与多后端部署。
- **ExecuTorch**：<https://pytorch.org/executorch/stable/index.html>（已访问）；**ONNX Runtime GenAI**：<https://onnxruntime.ai/docs/genai/>（已访问）。
- **NVIDIA Dynamo**：<https://docs.nvidia.com/dynamo/latest/index.html>（已访问）——分布式推理编排；**Ray Serve LLM**：<https://docs.ray.io/en/latest/serve/llm/index.html>（已访问）；**AIBrix**：<https://github.com/vllm-project/aibrix>（已访问）；**llm-d**：<https://github.com/llm-d/llm-d>（已访问）。
- **DeepSeek 开源组件**：FlashMLA <https://github.com/deepseek-ai/FlashMLA>、DeepEP <https://github.com/deepseek-ai/DeepEP>、DeepGEMM <https://github.com/deepseek-ai/DeepGEMM>、EPLB <https://github.com/deepseek-ai/EPLB>（均已访问）——MLA 内核、MoE all-to-all、FP8 GEMM 与专家负载均衡。
- **LMCache**：<https://github.com/LMCache/LMCache>（已访问）——KV cache 分层/共享层；**FlashInfer**：`flashinfer`（MLSys 2025，已有）；**Triton**：`triton-docs`；**CUDA C++ Programming Guide**：`cuda-guide`；**NVIDIA RDMA Aware Programming Guide**：`rdma-docs`。

### 补充建议

- 在单元正文的「前沿与开放问题」中优先引用本笔记「2024–2026 前沿文献」里标注 ★/◆ 的工作，避免把 2026 年预印本当作定论。
- 课程/教材只作为学习路径的补充，不替代一手系统论文与官方文档；任何性能数字需带硬件/模型/精度/负载条件。

---

## 检索与验证记录

- 主要检索关键词（`scripts/arxiv.py search`，部分为带 `submittedDate` 的日期过滤查询）：`KV cache AND serving`、`prefill decode disaggregation`、`speculative decoding`、`LLM serving`、`KV cache offload`、`prefix cache`、`long context serving`、`agent serving`、`test-time serving`、`MoE inference serving`；以及按标题检索：`vAttention`、`Llumnix`、`MegaScale-Infer`、`Mooncake`、`Splitwise`、`Sarathi-Serve`、`FlashInfer`、`FlashAttention-3`、`EAGLE-3`、`Medusa`、`Lookahead Decoding`、`Punica`、`S-LoRA`、`ServerlessLLM`、`AlpaServe`、`PowerInfer`、`MuxServe`、`LoongServe`、`QServe`、`Autellix`、`InferCept`、`SnapKV`、`KVQuant`、`CacheBlend`、`LMCache`、`SpecInfer`、`Sequoia`、`DistriFusion`、`xDiT`、`Star Attention`、`PagedAttention`、`Heavy-Hitter Oracle`、`FlashDecoding`、`speculative decoding survey` 等。
- `scripts/arxiv.py ids` 核对：第一批 36 个编号（含 H2O、StreamingLLM、SpecInfer、Sequoia、REST、SuffixDecoding、MagicDec、MTP、DeepSeek-V3/R1、Qwen3、CacheGen、InfiniGen、EPIC、DistriFusion、DeepCache、TeaCache、s1、test-time scaling、BurstGPT、vCache、USP、MInference、Quest、NSA、MoE-Infinity、LLM in a flash、WebLLM、Prompt Cache、SqueezeLLM 等）；第二批 20 个 2025–2026 编号（含 2509.12464、2609.30854、2611.30027、2612.11575、2612.27785、2612.23651、2612.32668、2612.36934、2612.38927、2612.38356、2612.39491、2612.35756、2612.31925、2612.32638、2612.22802、2612.37815、2611.28760、2612.39343、2612.32023、2612.39579）。共核对 56 个编号，未命中/笔误的编号（2407.10709、2411.09621、2405.16497、2401.13229）已剔除，不进入来源表。
- 已验证存在的一手页面：vLLM 文档/博客（V1、Anatomy、Router、EPD、Large-scale、Omni、bitwise、sleep、semantic-router、DeepSeek-V3.2、diffusion cache）、SGLang 文档（HiCache、PD、EPD、session cache、thinking budget、RAC、determinism、quantized KV、paged experts、router、adaptive spec、eviction、LoRA、VLM tuning）与 LMSYS 博客（v0.4、HiCache、MTP、deterministic、NVFP4 KV、security、PD-Mux 等；标注待核验的 URL 来自博客页元数据，需加入 sources.json 前逐条访问）、TensorRT-LLM 文档、llama.cpp、MLC-LLM、DeepSeek 四个开源仓库、Dynamo、ExecuTorch、ONNX Runtime GenAI、Ray Serve LLM、AIBrix、llm-d、MLPerf、CS336 2025、MLSysbook。
- 未完成/待核验：部分 LMSYS 2026 博客最终 URL（`sglang-hicache-distributed-blog`、`sglang-pdmux-blog`、`sglang-kimi-k2-ep-blog`、`sglang-gb200-blog`、`sglang-hisparse-blog`、`sglang-paged-experts-blog`、`sglang-diffusion-blog`、`sglang-fast-recovery-blog`、`sglang-rfork-blog`、`sglang-chunked-pipeline-blog`、`sglang-hetero-epd-blog`、`sglang-constrained-beam-blog`、`sglang-eagle3-vertex-blog`）；SGLang v1.0 博客（2026-12-04）URL 307 重定向；`Star Attention`、`xDiT`、`Preble`、`LMCache 论文`、`Parrot` 等未有可靠 arXiv 编号，未列入；`2612.33167`/`2612.27994` 仅检索命中，未 ids 核对。
- 说明：本次调研未修改 `systems.json`、`sources.json` 或其他文件，仅生成本笔记；落地时请按仓库 `scripts/verify-sources.py` 与 `scripts/knowledge-report.mjs` 重新核验来源与结构。

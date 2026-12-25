---
uid: sys.inf
kind: branch
title: 大模型推理系统
description: 从 KV Cache 与 prefill/decode 两阶段、连续批处理与引擎，到量化、投机解码、分布式与 PD 分离、服务容量、端侧与可靠性，建立以延迟、吞吐、goodput 与成本为尺子的推理系统知识体系。
reviewed: "2026-12-25"
status: published
---

## 这个方向回答什么问题

自回归解码天生串行：生成第 $t+1$ 个 token 必须等第 $t$ 步完成，而每步都要把历史 token 的键值（KV cache）读一遍。服务一个用户时，交互体验由首 token 延迟（TTFT）与每 token 延迟（TPOT/TBT）决定；同时服务成千上万用户时，吞吐、显存容量与成本又成为约束。**推理系统要回答：如何在给定模型、硬件与 SLO 下，把延迟、吞吐与单位成本同时压到可接受范围？** 这不是“换一个推理框架”能解决的，而要在算法结构（GQA/MLA、稀疏注意力）、数值表示（量化）、并行策略（TP/PP/EP、PD 分离）、内存管理（分页、前缀缓存、offload）与调度（批处理、抢占、路由）之间做联合取舍。

推理系统的核心矛盾可以概括为 **“两阶段、三资源、一条串行链”**：prefill 并行处理提示、计算密集；decode 逐 token 生成、访存密集；权重与 KV cache 争夺 HBM 容量，KV cache 读取消耗带宽，批处理同时拉高吞吐与延迟。KV cache 每 token 字节数为 $2 \times L \times H_{kv} \times d_{head} \times \text{bytes}$，随上下文与并发线性增长；长上下文、推理模型的长输出、多轮 Agent 调用让 KV 容量与带宽成为比 FLOPs 更紧的约束。任何优化都有代价：量化损失精度，投机解码在高批大小下收益递减，PD 分离引入 KV 传输，前缀缓存引入多租户隔离风险。

学完本方向，读者应能：推导 KV cache 容量与 prefill/decode 的算术强度；解释 PagedAttention、连续批处理、chunked prefill 与抢占如何提升显存与吞吐；比较 vLLM、SGLang、TensorRT-LLM 的架构取舍；推导量化误差与投机解码加速比；分析 TP/PP/EP 推理与 PD 分离的通信/容量代价；定义 TTFT/TPOT/goodput 并做容量与成本规划；设计端侧部署、故障降级、冷启动与多租户隔离；并对“吞吐翻倍”的口径保持批判。

## 知识树：十三个模块的分工

本方向现有 13 个主题，按“单序列 KV → KV 治理 → 调度 → 引擎 → 压缩 → 并行解码 → 分布式 → MoE 推理 → 服务 → 推理负载 → 多模态 → 端侧 → 可靠性”组织：

<figure class="theory-figure">
<svg viewBox="0 0 720 270" role="img" aria-labelledby="inf-map-title inf-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="inf-map-title">推理方向十三个模块的分层关系</title>
<desc id="inf-map-desc">第一行是单实例核心：KV、KV 治理、批处理调度、引擎；第二行是加速与扩展：量化、投机解码、分布式、MoE、长上下文；第三行是服务形态与运行保障：服务、推理负载、多模态、端侧、可靠性。</desc>
<defs><marker id="inf-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="10" y="16" width="160" height="52" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/><text x="22" y="38">1 KV Cache 与解码</text><text x="22" y="56" font-size="10" fill="#586779">容量 · 分页 · 前缀</text>
<rect x="188" y="16" width="160" height="52" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/><text x="200" y="38">2 KV 治理</text><text x="200" y="56" font-size="10" fill="#586779">驱逐 · 分层 · 生命周期</text>
<rect x="366" y="16" width="160" height="52" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/><text x="378" y="38">3 连续批处理</text><text x="378" y="56" font-size="10" fill="#586779">chunked · 抢占 · 显存</text>
<rect x="544" y="16" width="166" height="52" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/><text x="556" y="38">4 推理引擎架构</text><text x="556" y="56" font-size="10" fill="#586779">vLLM · SGLang · TRT-LLM</text>
<rect x="10" y="96" width="122" height="58" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/><text x="20" y="120">5 量化</text><text x="20" y="137" font-size="10" fill="#586779">GPTQ · AWQ · FP4</text>
<rect x="144" y="96" width="122" height="58" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/><text x="154" y="120">6 投机解码</text><text x="154" y="137" font-size="10" fill="#586779">EAGLE · MTP</text>
<rect x="278" y="96" width="132" height="58" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/><text x="288" y="120">7 分布式与 PD 分离</text><text x="288" y="137" font-size="10" fill="#586779">TP/PP/EP · KV 传输</text>
<rect x="422" y="96" width="132" height="58" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/><text x="432" y="120">8 MoE 推理</text><text x="432" y="137" font-size="10" fill="#586779">EP · 均衡 · 解耦</text>
<rect x="566" y="96" width="144" height="58" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/><text x="576" y="120">9 服务与容量</text><text x="576" y="137" font-size="10" fill="#586779">SLO · 排队 · LoRA</text>
<rect x="10" y="180" width="132" height="58" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/><text x="20" y="204">10 推理负载</text><text x="20" y="221" font-size="10" fill="#586779">长 CoT · 并行采样</text>
<rect x="154" y="180" width="132" height="58" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/><text x="164" y="204">11 多模态与扩散</text><text x="164" y="221" font-size="10" fill="#586779">EPD · 去噪缓存</text>
<rect x="298" y="180" width="122" height="58" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/><text x="308" y="204">12 端侧与边缘</text><text x="308" y="221" font-size="10" fill="#586779">offload · 端云协同</text>
<rect x="432" y="180" width="278" height="58" rx="8" fill="#fff4f4" stroke="#b23b3b" stroke-width="1.5"/><text x="444" y="204">13 可靠性、容错与多租户</text><text x="444" y="221" font-size="10" fill="#586779">故障 · 冷启动 · 隔离 · 更新 · 确定性</text>
</g>
<g stroke="#586779" stroke-width="1.6" fill="none" marker-end="url(#inf-map-arr)">
<path d="M170 42 H186"/><path d="M348 42 H364"/><path d="M526 42 H542"/>
</g>
</svg>
<figcaption>图 1：单实例的 KV、调度与引擎是核心；量化、投机、分布式、MoE 与长上下文是多维扩展；服务、负载、多模态、端侧与可靠性覆盖部署形态与运行风险。</figcaption>
</figure>

1. [KV Cache 与自回归解码](topic:sys.inf.kv)——prefill/decode 与 KV 生成、容量与压缩、分页 KV、前缀缓存。回答“解码时存什么、占多少、如何按需分配与复用”。
2. [KV Cache 压缩、分层与生命周期](topic:sys.inf.kvcache)——驱逐/稀疏保留、HBM→DRAM→SSD/远端分层 offload、会话缓存与缓存键/失效/隔离。回答“KV 超出单卡后如何跨序列、跨层级管理”。
3. [连续批处理与内存管理](topic:sys.inf.batching)——迭代级调度与连续批处理、chunked prefill 与混合批、抢占/优先级/公平性、显存预算与分配器。回答“请求动态到达与结束时，如何组批并管理显存”。
4. [推理引擎架构](topic:sys.inf.engine)——引擎分层与请求生命周期、注意力内核与 CUDA Graph、SGLang 的结构化程序执行、模块化与硬件适配。回答“一个请求从 API 到输出经过哪些组件，引擎之间如何取舍”。
5. [量化与压缩](topic:sys.inf.quant)——GPTQ、AWQ、SmoothQuant/W8A8、FP8 与 KV 量化、FP4/NVFP4/W4A8 系统协同。回答“如何用更低比特表示权重、激活与 KV，误差与收益如何权衡”。
6. [投机解码与并行解码](topic:sys.inf.spec)——草稿-验证与接受率、Medusa、EAGLE/EAGLE-2/EAGLE-3、Lookahead/REST/后缀、MTP 与自适应投机。回答“如何突破逐 token 串行，加快解码且保持输出分布”。
7. [分布式推理与分离部署](topic:sys.inf.distributed)——推理的 TP/PP/EP、Prefill-Decode 分离、KV 传输与缓存中心、路由与弹性、长上下文并行与分块流水。回答“单卡放不下或吞吐不够时如何跨卡/跨实例部署”。
8. [MoE 推理与专家并行](topic:sys.inf.moe)——专家并行与 all-to-all、冗余专家/EPLB/迁移、attention–expert 解耦与专家分页/卸载。回答“稀疏专家推理如何扩展并保持负载均衡”。
9. [服务指标、调度与容量](topic:sys.inf.serving)——TTFT/TPOT/SLO、排队与延迟-吞吐权衡、多模型复用、多 LoRA 服务、容量规划与成本。回答“怎样定义、测量和规划一个满足 SLO 的服务”。
10. [推理负载与 Test-Time Scaling 服务](topic:sys.inf.reasoning)——长 CoT 负载特征、并行采样/树搜索验证、Agent 会话/程序级调度、思考预算与压缩。回答“推理模型与 Agent 的长输出、多分支、多轮请求如何服务”。
11. [多模态与扩散推理服务](topic:sys.inf.multimodal)——encoder–prefill–decode 分离（EPD）、扩散/视频去噪并行与步缓存、全模态流式服务。回答“视觉/音频/扩散推理的瓶颈与指标和文本 decode 有何不同”。
12. [端侧与边缘推理](topic:sys.inf.edge)——资源约束与模型压缩、offload 与内存层级、端侧运行时与硬件适配、端云协同与隐私。回答“内存/功耗受限的设备上如何部署并协同云端”。
13. [可靠性、容错与多租户](topic:sys.inf.reliability)——故障检测/重试/降级、冷启动与弹性、多租户隔离与配额、模型更新与回滚、确定性推理。回答“长期运行、多租户、频繁更新的服务如何保持可用与一致”。

十三个模块构成从“单请求内存模型”到“多租户生产服务”的链路：KV 与批处理是引擎的核心机制，KV 治理/量化/投机解码是容量与并行加速的路线，分布式、MoE 与长上下文把单实例扩展到集群，服务、推理负载与多模态覆盖不同请求形态，端侧与可靠性覆盖部署边界与运行风险。同一知识点保持唯一归属：KV 公式/分页/前缀在主题 1，驱逐/分层/生命周期在主题 2，调度器与显存预算在主题 3，引擎分层/内核/生态在主题 4，量化算法在主题 5，投机解码在主题 6，并行/PD 分离/长上下文在主题 7，MoE 专家并行在主题 8，指标/排队/容量/LoRA 在主题 9，推理/Agent 负载在主题 10，多模态/扩散在主题 11，端侧在主题 12，故障/冷启动/多租户/更新/确定性在主题 13。注意力的数学变体（MHA/GQA/MLA）属于 [注意力机制](topic:core.arch.attention)，Roofline 与 HBM 属于 [GPU 架构与性能模型](topic:sys.hw.gpu)，本方向只讲它们在推理系统中的代价与实现。

## 技术演进：从静态批处理到 KV 中心与分离部署

早期 LLM 服务把模型包成“请求级批处理”：等一批请求到齐，整批 prefill 后逐 token 解码，直到最长序列结束。这带来 padding 浪费与长尾等待；KV cache 按最大长度预留，碎片率可达 60–80%。Orca（OSDI 2022）提出迭代级调度与选择性批处理，让不同请求在每次 decode iteration 动态加入/退出，成为连续批处理的起点；vLLM（SOSP 2023）用 PagedAttention 把 KV 切块并按逻辑页映射到非连续物理块，配合引用计数实现前缀共享与 copy-on-write，将显存碎片降到个位数并显著提升并发与吞吐。

调度继续细化：Sarathi-Serve（OSDI 2024）提出 chunked prefill，把长提示切块并与 decode 混批，以 token 预算和 piggybacking 平滑每 token 延迟；各引擎加入抢占（recompute/swap）、优先级与公平队列。引擎侧形成三条路线：vLLM 的开源生态与分页 KV、SGLang（NeurIPS 2024）的 RadixAttention 基数树前缀缓存与结构化 LLM 程序、TensorRT-LLM 的编译优化与 NVIDIA 硬件深度适配；FlashInfer 等可组合注意力内核成为共享后端。KV 管理从单实例走向分层：GPU/DRAM/NVMe 多级缓存、前缀复用、量化与驱逐策略，MoE 推理用专家并行并按热度迁移/冗余专家。

加速路线并行发展。量化从 GPTQ（ICLR 2023）、AWQ（MLSys 2024）、SmoothQuant（ICML 2023）到 FP8、KV cache 量化（KIVI，ICML 2024）与块缩放格式；投机解码用草稿-验证的拒绝采样保持分布不变（Leviathan 等，ICML 2023），随后 Medusa 多头预测、EAGLE 特征级草稿与 EAGLE-2 动态草稿树、Lookahead n-gram 池、自投机与多 token 预测（DeepSeek-V3）不断刷新接受率与工程复杂度。解码也不再只有“每步一个 token”：树形验证与并行采样改变了批处理与 KV 管理方式。

部署形态从单实例扩展到分布式与分离。大模型用 TP/PP/EP 跨卡切分，TP 通常限制在机内 NVLink 域；DistServe（OSDI 2024）与 Splitwise（ISCA 2024）把 prefill 与 decode 拆到独立资源池，以 goodput 为目标优化放置与并行；Mooncake 以 KV cache 为中心池化存储与传输，Llumnix 在实例间迁移请求/KV，MegaScale-Infer 分离 attention 与 MoE expert。服务层则用排队论、SLO 与容量模型指导副本数、限流与路由；端侧用 llama.cpp/GGUF、MLC 与 offload（FlexGen）在内存/功耗受限下部署；生产可靠性加入冷启动（ServerlessLLM）、多租户前缀隔离、滚动更新与降级。

2024–2026 年的新负载进一步改变系统设计：**推理模型的长输出与测试时采样**（长 CoT、best-of-N、树搜索）让 decode 步数与并发大幅增加，推动 thinking budget、reasoning-aware compression 与并行采样/验证服务；**Agent 多轮调用**让同一会话的 KV 复用与缓存成为常态，调度单元从单请求上升到程序/会话；**KV 内存墙**（长上下文 KV 容量与带宽）推动驱逐/稀疏、分层缓存（HiCache/LMCache）、KV 池化与 KV 中心架构；**MoE 推理**推动专家并行、EPLB 与 attention–expert 解耦；**多模态与扩散服务**带来 EPD 分离、去噪并行与步缓存；**低精度与跨硬件确定性**（NVFP4、逐位一致推理）也开始进入推理系统议题。完整脉络见 [LLM 推理系统演进主线](story:sys.inf)。

## 先修图、跨方向关联与岗位路线

硬先修包括 [注意力机制](topic:core.arch.attention)（QK/softmax、GQA/MLA 与 KV 结构）、[GPU 架构与性能模型](topic:sys.hw.gpu)（HBM 带宽、SM、Roofline）、[操作系统](topic:fnd.eng.os)（虚拟内存、分页与调度）与 [神经网络](topic:fnd.dl.neural)（矩阵运算与数值表示）；[网络与互联](topic:fnd.eng.networks) 与 [加速器互联](topic:sys.hw.accelerators) 支撑分布式推理。跨方向关系如下：

| 关联方向/主题 | 关系 | 分工 |
| --- | --- | --- |
| [注意力机制](topic:core.arch.attention) | 先修 | MHA/GQA/MQA/MLA 的数学结构；本方向讲 KV 容量、内核与缓存管理 |
| [AI 计算与硬件基础](branch:sys.hw) | 先修 | HBM 带宽、SM、Roofline 与互联；本方向把它们用于 prefill/decode 分析 |
| [大模型训练系统](branch:sys.train) | 关联 | 训练显存/并行/通信；RL rollout 复用推理引擎，训练与推理互相影响 |
| [预训练与模型结构](topic:core.arch.efficient) | 算法接口 | 稀疏/滑窗/SSM 改变 KV 与计算曲线；本方向负责引擎支持与成本 |
| [应用与知识增强](topic:app.rag.index) | 上层 | RAG 检索、上下文管理与缓存复用；本方向只提供推理侧 KV/缓存原语 |
| [Agent 运行时](branch:agt.infra) | 上层 | 多轮会话、工具调用与沙箱；本方向提供底层服务与调度 |

岗位路径上，本方向是 **推理优化工程师**（KV、批处理、引擎、量化、投机、分布式、容量）、**AI Infra 工程师**（推理平台、多租户与可靠性）的核心，也是预训练、应用、Agent Infra 与评估岗位的先修。具体阶段、先修闭包与掌握标准见 [推理优化岗位路径](path:inference) 与 [AI Infra 岗位路径](path:ai-infra)。

## 学习路线与学习成果

**路线 A（首次系统学习）。** 1 KV 与 decode → 2 批处理 → 3 引擎 → 4 量化 → 5 投机解码 → 6 分布式与 PD 分离 → 7 服务指标与容量 → 8 端侧 → 9 可靠性。每个主题完成至少一个手算：KV cache 字节数、prefill/decode 算术强度、连续批处理下的吞吐、量化误差、投机解码加速比、TTFT/TPOT 与副本数、负载下的排队延迟、模型加载时间。

**路线 B（有部署经验）。** 从“TTFT 高”“TPOT 高”“吞吐上不去”“显存 OOM”“长尾严重”五个症状切入：TTFT 看 prefill 与排队（主题 1/2/7），TPOT 看 decode 带宽与批大小（主题 1/5），吞吐看批处理与引擎（主题 2/3），显存看 KV 容量与量化（主题 1/4），长尾看调度与容量（主题 7/9）。再回到量化、投机与分布式做组合优化。

**路线 C（研究/ 平台架构）。** 精读 KV 容量、Roofline、排队论与投机加速比推导，选读 vLLM、SGLang、Orca、Sarathi-Serve、DistServe、Mooncake、EAGLE-2、KIVI 与 DeepSeek-V3 的技术报告，核对模型、GPU、精度、批大小、输入/输出长度与 SLO 口径；对“加速 X 倍”的说法还原到接受率、批大小与基线配置。

可观察学习成果：① **容量与性能模型**：能推导 KV 字节、prefill/decode 算术强度、TTFT/TPOT 与 goodput；② **机制解释**：能解释 PagedAttention、连续批处理、chunked prefill、RadixAttention 与 PD 分离的工作方式与代价；③ **压缩与加速**：能选择并比较量化、投机解码与并行方案，说明精度、接受率与批大小的边界；④ **容量与成本**：能由负载分布估算副本数、GPU 数与每千 token 成本，识别排队与冗余风险；⑤ **可靠性**：能设计降级、冷启动、多租户隔离与更新回滚，并说明其一致性代价。

## 六维贯通：研究前沿与开放问题

- **Knowledge Tree**：13 主题 55 单元通过 `requires/related` 与单元 `order` 连接；主题页给单元分工，本页只做综合导航。
- **Technology Evolution**：九阶段主线覆盖静态批处理 → Orca/连续批处理 → PagedAttention/vLLM → chunked prefill 与引擎分化 → 量化/投机/PD 分离 → 当前主流（vLLM/SGLang/TensorRT-LLM + 前缀缓存 + PD）→ 端侧/可靠/多租户 → 前沿（KV 中心、MCP/Agent 负载、低精度）→ 开放问题；并行路线包括 vLLM/SGLang/TensorRT-LLM、量化 vs 投机、单实例 vs PD 分离。
- **Prerequisite Graph**：硬先修来自 `domains/systems.json`（如 kv 需 attention/gpu，batching 需 kv/os，engine 需 kv/batching，quant 需 neural/kv，spec 需 kv，distributed 需 engine/networks/accelerators，serving 需 engine/batching/distributed，edge 需 quant/kv/storage，reliability 需 serving/distributed）；页面自动展示传递闭包与跨域依赖。
- **Learning Roadmap**：主题页给方向内拓扑顺序与岗位路径；路径页标注核心/进阶阶段与掌握标准；本文给出 A/B/C 三条路线。
- **Learning Outcomes**：每个主题 2–3 条“能力—标准”，单元“学完应能”和自测对齐；方向成果强调容量模型、机制解释、压缩/加速选择、容量成本与可靠性。
- **Research Frontier**：每个主题列出 2024+ 代表工作与开放问题；当前活跃方向包括 PD 分离与 KV 中心架构、分页/前缀缓存与多租户隔离、投机解码树形验证、KV/权重低比特量化、推理模型长输出与并行采样服务、端云协同（[vLLM](source:vllm)、[SGLang](source:sglang)、[DistServe](source:distserve)、[Mooncake](source:mooncake)、[EAGLE-2](source:eagle2)、[KIVI](source:kivi)、[KV Cache Memory Wall](source:kv-cache-memory-wall-2026)）。**争议焦点**：投机解码在批大小/长上下文下的真实收益；PD 分离的 KV 传输与缓存命中能否抵消分离开销；多租户共享前缀缓存的隔离安全；量化在长上下文与推理模型上的退化边界；服务吞吐报告是否披露 SLO 与长度分布。

## 单元阅读顺序与检查方式

方向内建议顺序：KV → KV 治理 → 批处理 → 引擎 → 量化 → 投机解码 → 分布式 → MoE 推理 → 服务 → 推理负载 → 多模态 → 端侧 → 可靠性。推理岗位应完整学习并在 KV、引擎、量化、投机、分布式与服务上深入；AI Infra 岗位侧重分布式、服务容量与可靠性；应用/Agent 岗位应精读 KV/前缀缓存与容量模型。

检查方式：① 每个主题的自测题与手算例独立完成；② 给定模型配置、GPU、输入/输出长度与 SLO，写出 KV 容量、显存预算、单副本吞吐与副本数；③ 解释一次“TTFT 高但 TPOT 正常”或“批大小增大反而吞吐下降”的现象并给出验证步骤；④ 随机选一个单元，向下解释先修、向上说明主题与演进阶段；⑤ 给出反例（如把 KV 只算 K 不算 V、把 prefill 当带宽受限、把接受率高当加速比高、把前缀缓存共享当作无隔离风险），并写出正确推导。完成本方向后，读者应能把“延迟—吞吐—成本”三角落到具体的 KV、批处理、内核、并行与调度决策上。

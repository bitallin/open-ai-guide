# 推理优化工程师职业指南 · 知识缺口审计

## 1. 审计方法

- 以 `src/data/careers/inference-model.json` 的 55 项能力（`IOE-C01`–`IOE-C55`）为左表，逐项检查其 `topics` 是否指向已发布主题，以及主题下知识单元的数量与深度是否覆盖能力陈述、学习目标、检验任务和常见失败。
- 以 `inference` 岗位路径（6 个核心阶段 + 4 个进阶组 + 2 个前沿组 + 先修闭包）为右表，核对 43 个职业关联主题全部可解析、已发布、被路径覆盖或位于先修闭包。
- 再做内容质量审计：运行 `theory-report --domain systems --strict` 与 `systems-audit`，人工抽查是否“只有列表/索引、缺少机制推导/手算/边界”；对缺口回到知识唯一归属方向新增单元，并同步主题页、领域数据和路径。
- 所有能力保留“为什么学、顺序、深度、如何验证、如何组合”的岗位解释；知识正文只在所属主题/单元维护，岗位页不复制正文。

## 2. 能力 × 知识覆盖（55 项）

| 能力 | 领域 | 重要度 | 主题数 | 单元数 | 核心知识主题 |
| --- | --- | --- | --- | --- | --- |
| IOE-C01 推理负载刻画与分布 | 推理负载、数学与性能建模 | 必学 | 4 | 19 | sys.inf.serving, sys.inf.reasoning, app.product.api, ev.eval.context |
| IOE-C02 SLO、尾延迟与 goodput 口径 | 推理负载、数学与性能建模 | 必学 | 4 | 22 | sys.inf.serving, sys.hw.measure, ev.eval.stats, app.product.api |
| IOE-C03 Prefill/Decode 计算图与算术强度 | 推理负载、数学与性能建模 | 必学 | 4 | 17 | sys.inf.kv, core.arch.attention, core.arch.block, sys.hw.gpu |
| IOE-C04 KV、权重与激活显存账本 | 推理负载、数学与性能建模 | 必学 | 4 | 18 | sys.inf.kv, core.arch.attention, sys.hw.gpu, core.arch.moe |
| IOE-C05 Roofline、瓶颈归因与性能上界 | 推理负载、数学与性能建模 | 必学 | 4 | 21 | sys.hw.gpu, sys.hw.measure, sys.inf.engine, sys.hw.kernels |
| IOE-C06 基准方法、统计显著性与回归 | 推理负载、数学与性能建模 | 必学 | 4 | 22 | sys.hw.measure, ev.eval.stats, ev.res.repro, sys.inf.serving |
| IOE-C07 请求级 tracing 与端到端归因 | 推理负载、数学与性能建模 | 必学 | 4 | 22 | sys.hw.measure, sys.inf.serving, sys.inf.engine, sys.inf.distributed |
| IOE-C08 GPU 存储层次、Tensor Core 与代际差异 | 加速器、内核与编译 | 必学 | 3 | 13 | sys.hw.gpu, sys.hw.precision, sys.hw.accelerators |
| IOE-C09 异构加速器架构与可移植约束 | 加速器、内核与编译 | 重点 | 4 | 19 | sys.hw.accelerators, sys.inf.engine, sys.hw.compilers, sys.inf.distributed |
| IOE-C10 数值格式与低精度硬件路径 | 加速器、内核与编译 | 必学 | 3 | 14 | sys.hw.precision, sys.hw.gpu, sys.inf.quant |
| IOE-C11 Attention/GEMM/MoE 内核与 IO 感知 | 加速器、内核与编译 | 必学 | 4 | 17 | sys.hw.kernels, sys.inf.engine, core.arch.attention, sys.inf.moe |
| IOE-C12 Attention 后端、融合与内核选择 | 加速器、内核与编译 | 必学 | 4 | 20 | sys.hw.kernels, sys.inf.engine, sys.hw.compilers, core.arch.efficient |
| IOE-C13 CUDA Graph、编译与执行开销 | 加速器、内核与编译 | 必学 | 4 | 20 | sys.hw.compilers, sys.hw.kernels, sys.inf.engine, fnd.eng.os |
| IOE-C14 自动化内核、自动调优与正确性验证 | 加速器、内核与编译 | 进阶 | 4 | 20 | sys.hw.autokernel, sys.hw.measure, sys.hw.kernels, ev.res.repro |
| IOE-C15 KV 容量、布局与并发上限 | KV Cache 与显存治理 | 必学 | 4 | 17 | sys.inf.kv, core.arch.attention, sys.hw.gpu, sys.inf.batching |
| IOE-C16 分页分配、碎片与抢占 | KV Cache 与显存治理 | 必学 | 4 | 18 | sys.inf.kv, sys.inf.batching, sys.inf.engine, sys.hw.gpu |
| IOE-C17 前缀缓存、RadixAttention 与缓存感知路由 | KV Cache 与显存治理 | 必学 | 4 | 18 | sys.inf.kv, sys.inf.engine, sys.inf.distributed, app.prompt.context |
| IOE-C18 KV 压缩、量化与稀疏保留 | KV Cache 与显存治理 | 必学 | 4 | 16 | sys.inf.kvcache, sys.inf.quant, sys.inf.kv, sys.hw.precision |
| IOE-C19 分层 KV、Offload 与缓存中心 | KV Cache 与显存治理 | 重点 | 4 | 18 | sys.inf.kvcache, sys.inf.distributed, sys.hw.storage, sys.inf.engine |
| IOE-C20 缓存生命周期、驱逐、隔离与安全 | KV Cache 与显存治理 | 重点 | 4 | 19 | sys.inf.kvcache, sys.inf.reliability, sys.inf.serving, ev.safe.privacy |
| IOE-C21 连续批处理与迭代级调度 | 批处理、调度与推理引擎 | 必学 | 4 | 20 | sys.inf.batching, sys.inf.serving, sys.inf.engine, sys.hw.kernels |
| IOE-C22 Chunked Prefill 与混合批延迟控制 | 批处理、调度与推理引擎 | 必学 | 4 | 18 | sys.inf.batching, sys.inf.kv, sys.inf.serving, core.arch.attention |
| IOE-C23 抢占、优先级、公平与队列策略 | 批处理、调度与推理引擎 | 重点 | 4 | 20 | sys.inf.batching, sys.inf.serving, sys.inf.reliability, fnd.eng.os |
| IOE-C24 显存预算、KV 分配器与并发配置 | 批处理、调度与推理引擎 | 必学 | 4 | 18 | sys.inf.batching, sys.inf.kv, sys.inf.engine, sys.hw.gpu |
| IOE-C25 引擎请求生命周期与执行后端 | 批处理、调度与推理引擎 | 必学 | 4 | 20 | sys.inf.engine, sys.inf.serving, sys.inf.batching, sys.inf.reliability |
| IOE-C26 结构化程序执行、约束解码与 RadixAttention | 批处理、调度与推理引擎 | 重点 | 4 | 19 | sys.inf.engine, sys.inf.kv, app.prompt.structured, sys.inf.serving |
| IOE-C27 引擎选型、模块化与硬件适配 | 批处理、调度与推理引擎 | 重点 | 4 | 19 | sys.inf.engine, sys.hw.compilers, sys.hw.accelerators, fnd.eng.os |
| IOE-C28 量化映射、粒度与校准 | 量化、压缩与精度治理 | 必学 | 4 | 18 | sys.inf.quant, sys.hw.precision, sys.inf.kv, fnd.math.linear |
| IOE-C29 权重量化 GPTQ/AWQ 与离群值处理 | 量化、压缩与精度治理 | 必学 | 4 | 18 | sys.inf.quant, core.arch.block, sys.hw.gpu, sys.hw.precision |
| IOE-C30 W8A8、FP8 与 KV 量化 | 量化、压缩与精度治理 | 必学 | 4 | 18 | sys.inf.quant, sys.inf.kv, sys.hw.precision, sys.hw.kernels |
| IOE-C31 FP4/NVFP4、W4A8KV4 与硬件协同 | 量化、压缩与精度治理 | 进阶 | 4 | 18 | sys.inf.quant, sys.hw.precision, sys.hw.gpu, sys.inf.kv |
| IOE-C32 压缩与系统收益评估 | 量化、压缩与精度治理 | 重点 | 4 | 22 | sys.inf.quant, sys.hw.measure, sys.inf.serving, sys.hw.kernels |
| IOE-C33 量化质量评估、长上下文回退与发布门禁 | 量化、压缩与精度治理 | 必学 | 5 | 24 | sys.inf.quant, ev.eval.context, ev.eval.stats, ev.eval.generation, sys.inf.serving |
| IOE-C34 稀疏化、蒸馏与高效结构压缩 | 量化、压缩与精度治理 | 进阶 | 4 | 19 | core.arch.efficient, sys.inf.quant, sys.hw.precision, sys.hw.kernels |
| IOE-C35 投机解码理论、接受率与分布保持 | 解码加速与模型—系统协同 | 必学 | 4 | 19 | sys.inf.spec, sys.inf.kv, core.arch.attention, fnd.math.probability |
| IOE-C36 草稿模型家族：Medusa/EAGLE/Lookahead/MTP | 解码加速与模型—系统协同 | 重点 | 4 | 20 | sys.inf.spec, core.arch.block, sys.inf.engine, sys.hw.gpu |
| IOE-C37 投机解码的服务集成与经济学 | 解码加速与模型—系统协同 | 重点 | 4 | 21 | sys.inf.spec, sys.inf.batching, sys.inf.serving, sys.inf.engine |
| IOE-C38 高效注意力、稀疏/线性注意力与结构协同 | 解码加速与模型—系统协同 | 重点 | 4 | 18 | core.arch.efficient, sys.hw.kernels, sys.inf.kv, core.arch.attention |
| IOE-C39 长上下文推理、上下文并行与压缩 | 解码加速与模型—系统协同 | 重点 | 4 | 16 | sys.inf.distributed, sys.inf.kv, core.arch.position, sys.inf.kvcache |
| IOE-C40 推理模型与 Test-Time Scaling 服务调度 | 解码加速与模型—系统协同 | 重点 | 4 | 20 | sys.inf.reasoning, core.reasoning.tts, sys.inf.serving, sys.inf.reliability |
| IOE-C41 多模态、扩散与流式生成服务优化 | 解码加速与模型—系统协同 | 重点 | 4 | 18 | sys.inf.multimodal, core.arch.diffusion, core.mm.vlm, sys.inf.serving |
| IOE-C42 推理 TP/PP/EP 与通信瓶颈 | 分布式推理与大规模服务 | 必学 | 4 | 19 | sys.inf.distributed, sys.hw.accelerators, sys.inf.engine, sys.hw.gpu |
| IOE-C43 Prefill-Decode 分离与资源池配比 | 分布式推理与大规模服务 | 必学 | 4 | 19 | sys.inf.distributed, sys.inf.serving, sys.inf.kv, sys.hw.accelerators |
| IOE-C44 KV 传输、缓存中心与分布式前缀复用 | 分布式推理与大规模服务 | 重点 | 4 | 18 | sys.inf.distributed, sys.inf.kvcache, sys.hw.storage, fnd.eng.networks |
| IOE-C45 缓存感知路由、负载均衡与多实例弹性 | 分布式推理与大规模服务 | 必学 | 4 | 21 | sys.inf.distributed, sys.inf.serving, sys.inf.reliability, fnd.eng.networks |
| IOE-C46 MoE 推理、专家并行与专家缓存 | 分布式推理与大规模服务 | 重点 | 4 | 17 | sys.inf.moe, core.arch.moe, sys.hw.accelerators, sys.inf.distributed |
| IOE-C47 多模型、多 LoRA 与统计复用 | 分布式推理与大规模服务 | 选修 | 4 | 20 | sys.inf.serving, sys.inf.batching, core.posttrain.peft, sys.inf.engine |
| IOE-C48 弹性扩缩、容量调度与预热池 | 分布式推理与大规模服务 | 重点 | 4 | 21 | sys.inf.distributed, sys.inf.serving, sys.inf.reliability, sys.inf.engine |
| IOE-C49 排队、批处理曲线、准入与降级 | 容量、可靠性、经济性与技术判断 | 必学 | 4 | 21 | sys.inf.serving, sys.hw.measure, sys.inf.reliability, sys.inf.reasoning |
| IOE-C50 容量规划、峰值系数与 PD 配比 | 容量、可靠性、经济性与技术判断 | 必学 | 4 | 22 | sys.inf.serving, sys.hw.measure, sys.hw.storage, sys.inf.distributed |
| IOE-C51 TCO、单位有效 token 成本与能源 | 容量、可靠性、经济性与技术判断 | 必学 | 4 | 20 | sys.inf.serving, sys.hw.measure, sys.inf.edge, fnd.math.calculus |
| IOE-C52 冷启动、模型加载、更新与回滚 | 容量、可靠性、经济性与技术判断 | 必学 | 4 | 21 | sys.inf.reliability, sys.hw.storage, sys.inf.engine, sys.inf.serving |
| IOE-C53 故障降级、重试、确定性与一致性 | 容量、可靠性、经济性与技术判断 | 必学 | 4 | 22 | sys.inf.reliability, sys.hw.measure, sys.inf.serving, sys.inf.distributed |
| IOE-C54 多租户隔离、缓存安全与机密推理 | 容量、可靠性、经济性与技术判断 | 重点 | 4 | 17 | sys.inf.reliability, sys.inf.kvcache, sys.hw.accelerators, ev.safe.privacy |
| IOE-C55 硬件/模型选型、自动调优与路线判断 | 容量、可靠性、经济性与技术判断 | 重点 | 4 | 19 | sys.inf.engine, sys.hw.accelerators, sys.hw.autokernel, sys.hw.measure |

**审计结论**：55/55 项能力至少映射 3 个已发布主题（最少 3、最多 5）、至少 13 个知识单元；43/43 个职业主题被 `inference` 路径或先修闭包覆盖；能力依赖 130 条无环且阶段顺序一致（64 硬 / 66 软）；无悬空题号、来源、主题或阶段引用。全量逐项清单见 [coverage.md](coverage.md)。

## 3. 发现的缺口与补齐记录

### 3.1 缺口 A：推理性能归因、优化实验与回归闭环缺少独立深度单元

- **缺口表现**：`sys.inf.serving` 原有 5 个单元覆盖 SLO、排队、批处理、容量与指标，但没有系统回答“从客户端可观察症状（TTFT P99 突增、goodput 不涨、成本异常）出发，如何沿请求生命周期建立可证伪假设、做数量级一致性检查、设计配对/分层 A/B 并沉淀回归门禁”。仅凭指标定义无法支撑 `IOE-C05`–`IOE-C07` 与系统设计/场景诊断中的归因要求，也容易让岗位页退化为工具与链接清单。
- **补哪里**：在 `systems` 领域 `sys.inf.serving` 下新增第 6 单元 `sys.inf.serving.attribution`《推理性能归因、优化实验与回归闭环》（`src/content/handbook/systems/inf/serving/attribution.md`），不改主题归属与先修主干。
- **补齐内容**：请求级时间瀑布与资源账本的统一口径；Little 定律/容量上界/批处理服务曲线的数量级预检；从症状到候选瓶颈的证据矩阵与可证伪假设；每一步预测/反例/所需日志；分层（长度/租户/模型/冷热）、配对或随机顺序 A/B、样本量与多重比较；主要指标—护栏指标—回滚条件；推理性能归因与实验的伪代码和完整手算示例（P99 TTFT 突增）；与质量、成本、可靠性的联合判断；常见误区、失效边界、前沿开放问题与自测追问。
- **同步链接**：`src/data/knowledge/domains/systems.json` 的单元定义与 `sys.inf.serving` 主题摘要；`src/content/handbook/systems/inf/serving.md` 的单元表、六单元阅读图、阅读路线与清单；`docs/systems-theory/coverage.md`；职业指南 `IOE-C05`、`IOE-C06`、`IOE-C07` 等关联能力与 `inference` 路径的服务阶段。
- **验收**：`theory-report --domain systems --strict` 通过（该单元满足长度、公式、表格、代码块、来源与结构章节要求）；`systems-audit` 报告无问题/警告；主题页可发现该单元。

### 3.2 缺口 B：投机解码的生产集成、自适应与收益边界缺少独立深度单元

- **缺口表现**：`sys.inf.spec` 原有 5 个单元覆盖投机解码原理、接受率、草稿家族与正确性，但“单流 2–3× 加速为何在高 batch、长上下文、量化或流式场景下消失甚至转负”缺少统一成本模型；自适应草稿步数、调度/KV/图捕获集成、线上监控与关闭条件也未成体系，难以支撑 `IOE-C35`–`IOE-C37` 的生产判断与 `D03`/系统设计题。
- **补哪里**：在 `systems` 领域 `sys.inf.spec` 下新增第 6 单元 `sys.inf.spec.serving`《投机解码的生产集成、自适应与收益边界》（`src/content/handbook/systems/inf/spec/serving.md`）。
- **补齐内容**：把加速比拆成 `E[L]`、草稿成本 `c\gamma` 与验证边际成本 `v(\gamma,B,C)` 的收益模型；batch、上下文长度、量化、树验证、KV 布局与流式口径如何改变成本；固定草稿步数的收益曲线与高并发转负条件；自适应步数/树宽/开关控制器及迟滞/抖动控制；与连续批处理、CUDA Graph、PD 分离的集成边界；生产监控、自动关闭与验收指标；手算示例（单流盈利、高并发转负）、对比表、失效边界、开放问题与自测。
- **同步链接**：`src/data/knowledge/domains/systems.json` 的单元定义与 `sys.inf.spec` 主题摘要；`src/content/handbook/systems/inf/spec.md` 的单元表、六单元阅读图、阅读路线、成果与清单；`docs/systems-theory/coverage.md`；职业指南 `IOE-C35`、`IOE-C36`、`IOE-C37` 及路径解码阶段。
- **验收**：`theory-report --domain systems --strict` 与 `systems-audit` 通过，主题页可发现该单元。

### 3.3 复用已有知识而不复制正文

- **负载与性能建模**：复用 `sys.hw.measure`、`sys.hw.gpu`、`fnd.eng.os`、`fnd.math.*`、`ev.eval.stats` 的 roofline、基准、统计与排队内容；岗位页只补“在推理场景如何提问、如何验收”和新增归因单元。
- **硬件、内核与编译**：复用 `sys.hw.kernels`、`sys.hw.precision`、`sys.hw.compilers`、`sys.hw.autokernel`、`sys.hw.accelerators` 的 GPU 存储层次、数值格式、Attention/GEMM/MoE 内核与图捕获内容；岗位页展示它们如何与延迟/显存/吞吐判断组合。
- **KV、调度与引擎**：复用 `sys.inf.kv`、`sys.inf.kvcache`、`sys.inf.batching`、`sys.inf.engine` 的分页、前缀缓存、连续批处理、chunked prefill、调度与引擎生命周期内容。
- **量化、解码与分布式**：复用 `sys.inf.quant`、`sys.inf.spec`（新增单元后 6 单元）、`sys.inf.distributed`、`sys.inf.moe`、`sys.inf.multimodal` 的量化/稀疏、投机/MTP、TP/PP/EP、PD 分离、MoE 与多模态内容。
- **服务、可靠性与治理**：复用 `sys.inf.serving`（新增单元后 6 单元）、`sys.inf.reliability`、`sys.inf.reasoning`、`ev.safe.privacy`、`app.product.api` 的容量、TCO、故障降级、隔离、Agentic/推理负载与 API 内容。

## 4. 知识正文与路径审计结果

- `node scripts/theory-report.mjs --domain systems --strict --write-coverage`：`expected 179 / present 179`，`topics 31/31`，`units 144/144`，`issues 0`，`totalChars 2,222,655`。
- `node scripts/systems-audit.mjs --write`：`issues 0`、`warnings 0`，144 个系统单元非空白字符长度 min 8,788 / median 13,712 / max 24,745；两个新单元均已链接到主题页，无孤立单元。
- 职业指南校验：`validateCareer()` errors 0 / warnings 0；43/43 主题 published 且被路径或先修闭包覆盖；路径 `inference` 覆盖 82 个主题（43 核心 + 31 进阶 + 8 前沿），先修闭包另含 23 个主题。
- 路径升级：`inference` 从旧版 4 阶段/23 核心主题升级为 6 个核心阶段（单卡基础、KV/批处理/引擎、压缩/解码/模型结构、分布式/MoE/异构、服务指标/容量/可靠性/经济性、应用接口/评估/安全/治理）+ 4 个进阶组 + 2 个前沿组 + 14 道面试重点；`recompute-path-prereqs.mjs` 重算先修后 `validateKnowledge` errors 0 / warnings 0。

## 5. 残余缺口与边界

- 按要求不新增工程实战、可运行代码或 Demo；离线实验与真实服务压测需在使用者环境另行验收，指南提供的是理论、定量模型与分析/判断框架。
- 30 条岗位样本以美国头部 AI 实验室/推理平台为主并包含腾讯 5 条，不能外推全部地区、行业、资历与薪酬；公司特定技术栈与自研硬件不作为通用门槛。
- 推理引擎、GPU/NPU 与量化格式演进快，具体版本、API 和峰值数字需按学习时官方文档复核；前沿专题保留证据等级、适用条件与失败边界。
- 新增单元采用公开来源与机制论证，不覆盖所有硬件/云/供应商的细枝末节；“最佳”方案依赖负载、SLO、模型与成本口径，指南要求用自有数据校准。

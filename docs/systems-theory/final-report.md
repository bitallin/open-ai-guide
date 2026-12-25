# 「大模型系统与基础设施」领域建设最终报告

日期：2026-12-25 · 领域：`systems`（3 个方向 / 31 个主题 / 138 个单元）

## 1. 建设成果总览

已完成 `systems` 领域从调研、知识树重构、六个维度数据、正文写作到四级验收的完整建设：

| 方向 | 主题 | 单元 | 非空白正文字符（约） | 主题页 SVG |
| --- | ---: | ---: | ---: | ---: |
| `sys.hw` AI 计算与硬件基础 | 8 | 37 | 48.6 万 | 8 |
| `sys.train` 大模型训练系统 | 10 | 46 | 65.2 万 | 10 |
| `sys.inf` 大模型推理系统 | 13 | 55 | 85.6 万 | 13 |
| 领域页 + 3 方向页 | — | — | — | 4 |
| **合计** | **31** | **138** | **约 215.6 万** | **35** |

- 页面文件 173 个（1 领域 + 3 方向 + 31 主题 + 138 单元），与 `systems.json` 逐项一一对应；主题全部 `status: published`、`reviewed: 2026-12-25`。
- 正文包含 16,924 个公式环境、3,403 行表格、143 个 `text` 伪代码/流程块、170 处手算示例、138 组自测/面试题与误区章节；正文引用 327 个唯一来源（258 个 2024+、190 个 2025+）。
- 六个维度：领域/3 方向/31 主题均具备 `outcomes` 与 `frontier`；主题 `requires`/`related` 构成无环依赖图；方向页含知识树、演进主线、先修图与岗位路线、学习路线、学习成果、研究前沿；3 条 `storyline` 9 阶段与知识树同步；17 条岗位路径覆盖全部 220 个主题（100%）。
- 数据与来源：`sources.json` 共 1,227 条来源（1,177 条完成自动核验；584 条 2024+、362 条 2025+、144 条 2026+），较建设前 +198 条；`storylines.json` 与 `paths.json` 完成同步，路径先修闭包重算正确。
- 配置与脚本：`src/content.config.ts` uid 正则支持 `sys.*`；`rehype-theory-links` 与学习页面路由支持 `sys`；`scripts/systems-audit.mjs`、`scan-systems-render.mjs`、`check-systems-topic.mjs`、`recompute-path-prereqs.mjs` 等工具可用。

## 2. 知识覆盖报告

完整矩阵见 [`coverage.md`](coverage.md) 与 `tasks.json`（31 主题 / 138 单元全部 done），机器可读报告见 `output/systems-theory-report.json`、`output/systems-audit.json`。

### 2.1 硬件方向 `sys.hw`（8 主题 / 37 单元）

`gpu`（5：SM、存储层次、Tensor Core、Roofline、Hopper/Blackwell 代际）；`precision`（4：格式与舍入、FP8/FP4 训练配方、数值分析、精度感知缩放律）；`accelerators`（4：TPU/Trainium/Ironwood、NVLink/NVSwitch/NVL72、InfiniBand/RoCE/UEC、集群拓扑）；`kernels`（5：CUDA、Triton、FlashAttention、融合、decode 注意力）；`compilers`（5：IR/pass、XLA/GSPMD、torch.compile/Inductor、TVM、代码生成与调优）；`autokernel`（4：基准、Agent 生成、正确性验证、跨硬件 DSL）；`measure`（5：Nsight、Roofline/MFU、MLPerf 基准、能耗、电力/散热/可靠性/TEE）；`storage`（5：存储层次、数据加载、分片流式、缓存/检查点暂存、GDS/CXL）。

### 2.2 训练方向 `sys.train`（10 主题 / 46 单元）

`parallel`（5：DP/FSDP、TP、PP、SP/CP、EP）；`moe`（4：all-to-all/DeepEP/DualPipe、负载均衡/EPLB、内核/路由重放、FP8 训练与吞吐）；`memory`（4：混合精度与优化器状态、激活重计算、offload、碎片与峰值）；`longctx`（4：CP 实现、长序列显存、数据/课程、吞吐成本）；`communication`（5：集合通信算法、计算-通信重叠、拓扑调度、通信压缩、NCCL 传输/NVLS/SHARP/NVSHMEM）；`frameworks`（5：Megatron、DeepSpeed、FSDP2、JAX/Pathways、TorchTitan）；`cluster`（5：调度与拓扑放置、故障/慢卡/长尾、检查点/恢复、弹性/异步、checkpointless 与快速恢复）；`rl-infra`（5：rollout 引擎、权重同步与重排、verl/OpenRLHF 编排、异步 rollout 与策略滞后、Agentic RL）；`efficiency`（5：MFU/HFU、吞吐/TTC/成本、效率优化、容量规划与扩展效率、goodput/有效时间）；`data`（4：清洗去重过滤、配比与课程、tokenize/packing/分片、流式加载与确定性）。

### 2.3 推理方向 `sys.inf`（13 主题 / 55 单元）

`kv`（4：prefill/decode 与 KV 生成、容量与压缩、分页 KV、前缀缓存）；`kvcache`（3：压缩/驱逐/稀疏、分层 offload、生命周期/会话/隔离）；`batching`（4：连续批处理、chunked prefill、抢占/公平性、显存预算与分配器）；`engine`（5：引擎分层与生命周期、执行后端、SGLang 与结构化执行、模块化生态、注意力内核/图捕获/编译）；`quant`（5：GPTQ/PTQ、AWQ、SmoothQuant/W8A8、FP8 与 KV 量化、FP4/NVFP4/W4A8 系统协同）；`spec`（5：草稿-验证与接受率、Medusa、EAGLE/EAGLE-2/EAGLE-3、Lookahead/REST/后缀、MTP 与自适应投机）；`distributed`（5：推理 TP/PP/EP、PD 分离、KV 传输与缓存中心、路由/弹性/多实例、长上下文并行与分块流水）；`moe`（3：EP 与 all-to-all、负载均衡/冗余/迁移、Attention–Expert 解耦与专家分页）；`serving`（5：TTFT/TPOT/SLO、排队与延迟-吞吐、多模型复用、容量规划与成本、多 LoRA 服务）；`reasoning`（4：长 CoT/TTS 负载、并行采样/树搜索/验证、Agent 会话级服务、思考预算与尾延迟控制）；`multimodal`（3：多模态编码器与 EPD 分离、扩散/视频并行与步缓存、全模态与流式）；`edge`（4：资源约束与压缩、offload/内存层级、端侧运行时、端云协同与隐私）；`reliability`（5：故障检测/重试/降级、冷启动/弹性、多租户隔离、模型更新/回滚、确定性推理与训练-推理一致性）。

## 3. 重要新增研究与知识发现

依据三份方向调研笔记（`research/sys.hw.md`、`research/sys.train.md`、`research/sys.inf.md`）与 `research-log.md`，本轮新增 8 个主题、45 个知识单元与 198 个来源，主要集中在 2024–2026：

- **精度与数值**：从“BF16/FP16 混合精度”扩展为独立主题 `precision`，覆盖 FP8 E4M3/E5M2、MXFP8/MXFP4/NVFP4 块缩放、FP8/FP4 训练配方与缩放律、舍入/累加/数值验证（Quartet、ResRound、HiFloat4、FP4 MoE 训练等）。
- **自动内核生成**：新增 `autokernel`，覆盖 KernelBench/TritonBench/FlashInfer-Bench 基准、LLM/Agent 迭代优化与搜索、CAKE/KDA/KernelOPT/DRTriton、VeriTile 验证与 Triton/NKI/CuTile/CuTe 跨硬件 DSL。
- **MoE 系统化**：训练侧新增 `train.moe`（DeepEP、EPLB、DualPipe、grouped GEMM/路由重放、FP8 MoE），推理侧新增 `inf.moe`（Wide-EP、冗余专家/迁移、MegaScale-Infer、Paged Experts、专家分页与解耦）。
- **长上下文训练**：新增 `train.longctx`，系统整理 Ring/Ulysses/USP/Composable CP/Lightning CP、长序列激活与重计算、长度课程与 L² 项成本核算。
- **KV cache 治理**：从“容量公式+分页”扩展出 `inf.kvcache`，覆盖 H2O/SnapKV/StreamingLLM/Quest/MInference/NSA 等驱逐与稀疏路线、SGLang HiCache/LMCache/InfiniGen/Mooncake 分层 offload、会话缓存与缓存键/隔离行为（含 prefix metastability、prompt leakage 等 2026 工作）。
- **推理与 Agent 服务**：新增 `inf.reasoning`，覆盖推理模型长输出/TTS 负载、best-of-N/树搜索/验证服务（Monkey/Sequoia/SpecInfer）、Agent 程序级调度（Autellix、InferCept、SymbioSys）、思考预算与尾延迟控制。
- **多模态服务**：新增 `inf.multimodal`，覆盖 EPD 分离与异构 encoder、扩散/视频去噪并行与步缓存（DistriFusion、DeepCache、TeaCache、vLLM-Omni/SGLang diffusion）、全模态与流式服务。
- **既有主题补齐的 2024–2026 单元**：GPU 代际（TMA/WGMMA/tcgen05/TMEM）、decode 注意力内核、编译器代码生成与自动调优、数据中心电力/散热/可靠性/TEE、GDS、TorchTitan、集合通信传输层（NVLS/SHARP/NVSHMEM）、集群 resilience/checkpointless、Agentic RL、goodput/有效训练时间、低比特量化系统协同、MTP/自适应投机、长上下文分布式并行与服务、多 LoRA 服务、确定性推理等。
- **纠偏与口径统一**：MegaScale 为 multi-rail（非 multi-plane），Llama 3 为 24K H100 RoCE 三层 Clos、405B 预训练至多 16K 卡；B200 FP4 区分 18 PFLOPS 稀疏 / 9 PFLOPS 稠密；DeepSeek-V3 训练成本区分预训练 2.664M 与全流程 2.788M H800 GPU 小时；PyTorch stable 文档按 2026（2.16）标注；修正“checkpoint 全量重算 O(L)→O(√L)”等常见误写。
- **合理取舍（已在 research-log 记录）**：将原拟 `train.lowprec` 合并入 `hw.precision`；`train.obs` 不单独设主题，由 `efficiency.goodput + cluster.resilience + hw.measure` 覆盖；因单元 3–5 上限约束把 KV 压缩/分层/生命周期从 `inf.kv` 拆为 `inf.kvcache`；多模态服务作为 P2 主题纳入。

## 4. 质量验收证据

完整记录见 [`qa-log.md`](qa-log.md)、[`reviews/sys.hw-review.md`](reviews/sys.hw-review.md)、[`reviews/sys.inf-review.md`](reviews/sys.inf-review.md)、[`reviews/sys.train-review.md`](reviews/sys.train-review.md)。

### 4.1 自动化门禁（最终轮）

- `node scripts/knowledge-report.mjs`：0 errors / 0 warnings；220 主题 100% 路径覆盖；1,227 来源均有引用。
- `node scripts/theory-report.mjs --domain systems --strict`：173/173 页，issues=0，3/3 方向、31/31 主题、138/138 单元。
- `node scripts/systems-audit.mjs`：173/173 页，issues=0，warnings=0；单元长度 min 9,645 / median 14,046 / max 24,745 非空白字符；无重复段落、无未解析链接、无缺少 2024+ 来源或证据类型的页面。
- `node scripts/check-systems-topic.mjs <topic>` × 31：全部 0 problems。
- `node scripts/scan-systems-render.mjs`：173 页，bad=0，h1Bad=0，katexBad=0，rawDollarBad=0，rawTexBad=0。
- `npm run check`：0 errors；`npm run build`：成功（882 页）；`npm test`：21/21 通过；`CHROMIUM_PATH=... npm run test:browser`：通过。

### 4.2 人工/审读级复核与修复

- `sys.hw` 独立复核 17 项（4 阻断 / 7 重要 / 6 建议），全部修复。典型：TMEM 公式 tab 损坏渲染、Roofline batch=32 用了单序列 KV、Autocomp 被误写为“不依赖 LLM”、B200 FP4 稀疏当稠密、7B 权重 16 vs 14 GB、寄存器未按 256 对齐、GEMM 字节公式多乘 2、SM occupancy 5 block vs 4、nsight bank 冲突/误差、层级带宽高估两个量级、GDS/caching 重复算例。
- `sys.inf` 独立复核 12 项（0 阻断 / 5 重要 / 7 建议），全部修复，二次复核 12/12 通过。典型：decode 算术强度极限分母、连续批 56 条请求算例、容量规划平均 E2E 4.08 s、sleep 释放量 72 GiB、端侧 LoRA 结构重算、AWQ 改独立 13B 算例、Kimi K2 去重与厂商数字标注。
- `sys.train` 主 Agent 定向复核修正 2 处数值错误（roofline 16,384 卡 43% 工期 126→63 天；MoE 专家迁移 12.0→11.5 ms），并核对 Llama 3/Megatron/MegaScale/DeepSeek/ByteRobust 等关键数字跨页一致。
- 文档与数据：research-log 记录调研发现与取舍；briefs 31 份；PLAN 断点记录；研究笔记加“落地后记”。

## 5. 已知边界与真实剩余缺口

1. **训练方向无第二方独立审稿**（原复核子 Agent 因 API 5 小时限额中断，由主 Agent 定向复核），与硬件/推理的独立审读强度不同。
2. **无人类领域专家评审或正式同行评议**；内容由 AI 子 Agent 与主 Agent 建设与复核。
3. **部分厂商规格待核验**：TPU Ironwood/Trillium/Trainium3/4 部分规格与各代 OCS 配置、B200 180 vs 192 GB 容量口径、MLPerf 页面版本年份；已在正文显式标注「待核验」或口径。
4. **6 个 GitHub 仓库未完成自动核验**（DeepEP、EPLB、DeepGEMM、FlashMLA、LMCache、MLC-LLM，链接超时），来源 note 保留未核验标记；正文以论文/官方文档为准，未依赖其仓库内未核验数字。
5. **2025–2026 预印本与厂商博客数字未独立复现**（如 Autocomp、KDA、CAKE、Quartet、TensorBridge、LoongKV 等；Kimi K2/SGLang/异构 EPD 的厂商自报吞吐）；正文已作条件化标注并写「厂商自报，未独立复算」。
6. **无真实集群实测**：性能/带宽/故障/能耗均来自公开资料与手算复核，采购或容量承诺前需基准测量。
7. **工程实践边界**：按任务要求不包含环境搭建、可运行代码与 Demo；若后续需要实验章节，可在本理论体系上扩展。
8. **浏览器检查覆盖**：自动化浏览器/无障碍/窄屏检查通过，未做全部 173 页的人工截图视觉回归。
9. **外部不可达来源**：`mlperf-power`、`mxfp4-spec`、Trillium 博客等写作时 403/404，未纳入高置信数字；`sglang-rfork-blog` 等候选未入库。

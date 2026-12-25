# 「大模型系统与基础设施」调研记录（Research Log）

调研日期：2026-12-25 · 覆盖：`systems` 全部 3 个方向、31 个主题（新增 8 个）、138 个知识单元（新增 45 个） · 来源库：`src/data/knowledge/sources.json`（1227 条，其中 2024+ 584 条、2025+ 362 条、2026 142 条）

## 方法与证据边界

- 先审查 `src/data/knowledge/domains/systems.json` 的 3 分支 23 主题 93 单元（summary/aliases/requires/related/来源绑定），再读取 `sources.json` 中全部绑定与相关来源，核对 `storylines.json` 与 `paths.json` 的引用。
- 三个方向分别由独立调研子 Agent 用 arXiv API（`scripts/arxiv.py search/ids`）、arXiv HTML 搜索页、arXiv abs 元数据与官方文档页面（NVIDIA/AMD/AWS/Google/vLLM/SGLang/TensorRT-LLM/PyTorch/MLCommons 等）调研；主 Agent 复核候选 arXiv 编号（123 个全部经 `scripts/arxiv.py ids` 核对标题/日期一致）并对新增非 arXiv 链接做了可达性检查。
- 证据分级：教材/多篇复现为成熟共识；技术报告与厂商文档标注为技术报告/官方文档；2025–2026 预印本只作为条件化证据，正文须标注「预印本/会议/技术报告」并写清模型、GPU、精度、批大小与序列长度。
- 调研笔记见 [research/sys.hw.md](research/sys.hw.md)、[research/sys.train.md](research/sys.train.md)、[research/sys.inf.md](research/sys.inf.md)。

## 发现的主要缺口（覆盖评估）

1. **硬件代际与低精度**：现有 GPU 主题只写到 Hopper 之前，缺少 Blackwell/Blackwell Ultra、5 代 Tensor Core（tcgen05/TMEM/2-CTA）、TMA/WGMMA、FP4 与 MX/NVFP4 块缩放；NVLink 只到 NVLink 4；专用加速器只到 TPUv4；缺少 UEC/CXL/GPUDirect Storage；BM 带宽数字（“2–8 TB/s”）混用代际。
2. **内核与编译**：缺少 FlashAttention-4、decode 专用注意力内核（FlashInfer/FlashMLA）、CUDA Graph、Inductor/Triton 代码生成与自动调优、以及 2025–2026 年快速形成的 Agent/LLM 内核生成与验证方向（KernelBench、TritonBench、FlashInfer-Bench、KDA、CAKE、VeriTile 等）。
3. **训练系统**：MoE 训练（DeepEP/EPLB/DualPipe、无辅助损失均衡、FP8 EP）与长上下文训练（Composable/Lightning CP、AutoSP、NSP/BASP）缺失；框架缺 FSDP2/TorchTitan；通信缺 NCCL 传输层/NVLS/SHARP/NVSHMEM；集群缺 checkpointless/快速恢复与 goodput；RL 系统缺 Agentic RL 与训练-推理一致性。
4. **推理系统**：KV 只覆盖容量/分页/前缀，缺驱逐/稀疏、分层 offload 与会话生命周期；缺 vLLM V1/SGLang v0.4+ 的代际变化；缺 FP4/NVFP4/W4A8、EAGLE-3/MTP、长上下文 context parallel、多 LoRA；缺 2025–2026 的推理模型长 CoT、并行采样/验证、Agent 会话级调度；缺多模态/扩散推理服务（EPD 分离、扩散步缓存）；缺确定性推理与缓存侧信道安全。
5. **纠偏**：Llama 3 集群口径（24K RoCE 集群 vs 405B 预训练最多使用 16K）；激活检查点 O(√L) 的适用范围；TP 每层 AllReduce 次数；ZeRO/FSDP 通信量 2×/3× 口径；ZeRO++ 机制；NVLS/SHARP 不是自动启用的「传输」；GPTQ 压缩比 4–8× 应为 4-bit≈4×（2-bit≈8×）；`serving.queue` 的 70–80% 阈值需限定；TensorRT-LLM 描述过时；`batching.memory` 与 `kv.paging` 重叠；MLA 需吸收 `W_UK/W_UV`。

## 知识树重构决策

| 新增主题 | 方向 | 单元数 | 理由与边界 |
| --- | --- | ---: | --- |
| `sys.hw.precision` 低精度数值格式与训练数值 | sys.hw | 4 | 格式/硬件支持、FP8/FP4 训练配方、数值稳定性与精度缩放律横跨多主题；与 `sys.inf.quant`（PTQ/推理量化）划清边界。`sys.train.lowprec` 不再单列，避免重复 |
| `sys.hw.autokernel` 自动化内核生成与优化 | sys.hw | 4 | 2025–2026 年形成独立基准/Agent/验证/跨硬件四线，现有内核与编译器主题完全空白 |
| `sys.train.moe` 混合专家（MoE）训练系统 | sys.train | 4 | EP/all-to-all/EPLB/grouped GEMM/FP8 EP 是 2024–2026 训练系统最重要的新形态；模型/路由算法仍在 `core.arch.moe` |
| `sys.train.longctx` 长上下文训练系统 | sys.train | 4 | 百万 token 训练需要 CP 实现、显存/重算、数据课程与成本核算的端到端系统视角；`parallel.sp-cp` 保留概念与通信原语 |
| `sys.inf.reasoning` 推理负载与 Test-Time Scaling 服务 | sys.inf | 4 | 长 CoT、并行采样/树搜索、Agent 会话与思考预算改变输出长度、KV 占用与调度单元 |
| `sys.inf.kvcache` KV Cache 压缩、分层与生命周期 | sys.inf | 3 | 驱逐/稀疏、分层 offload、会话与隔离形成独立治理层；受每主题 ≤5 单元约束从 `sys.inf.kv` 拆出，边界见主题页 |
| `sys.inf.moe` MoE 推理与专家并行 | sys.inf | 3 | 专家并行、冗余/EPLB/迁移、attention–expert 解耦与专家分页是独立推理问题 |
| `sys.inf.multimodal` 多模态与扩散推理服务 | sys.inf | 3 | EPD 分离、扩散去噪并行/步缓存、全模态流式服务的瓶颈与指标不同于文本 decode（P2 但纳入以覆盖“大模型”全貌） |

**未单独建主题的候选及处理**：`sys.train.obs`（训练可观测性）→ 由 `sys.train.efficiency.goodput`、`sys.train.cluster.resilience` 与 `sys.hw.measure` 覆盖，避免与已有四主题重复；`sys.train.lowprec` → 合并进 `sys.hw.precision`；超大规模集群可靠性 → `sys.train.cluster.resilience` 单元；长上下文推理 → 由 `sys.inf.kvcache`、`sys.inf.distributed.context` 与 `sys.inf.reasoning` 覆盖；路由/负载均衡 → 扩充 `sys.inf.distributed.routing` 而非新主题。

**新增单元（16 个）**：`sys.hw.gpu.generations`、`sys.hw.kernels.decode`、`sys.hw.compilers.codegen`、`sys.hw.measure.power`、`sys.hw.storage.gds`、`sys.train.frameworks.torchtitan`、`sys.train.communication.transport`、`sys.train.cluster.resilience`、`sys.train.rl-infra.agentic`、`sys.train.efficiency.goodput`、`sys.inf.engine.kernels`、`sys.inf.quant.lowbit`、`sys.inf.spec.mtp`、`sys.inf.distributed.context`、`sys.inf.serving.lora`、`sys.inf.reliability.determinism`。

**六维与路径**：31 个主题与 3 个分支均补齐 `outcomes`/`frontier`（研究前沿/开放问题/来源）；`storylines.json` 三个九阶段主线补入新主题节点、并行路线与 2024–2026 来源；`paths.json` 将新主题加入 AI Infra、推理、预训练、RL 路径并重算先修闭包。

## 纠偏与更新（已写入数据）

- `sys.hw.gpu.memory`：HBM 带宽改为分代数字并注明厂商口径；`sys.hw.gpu.tensorcore` 补 FP6/FP4/块缩放与 WGMMA/tcgen05/TMEM；`gpu.sm` 补 AMD wavefront=64 与 thread block cluster。
- `sys.hw.accelerators.{nvlink,rdma,tpu,topology}`：NVLink 4/5/6 与 NVL72；UEC/CXL 与 GPUDirect RDMA/Storage 区分；TPUv5/v6e/v7 与 Trainium/wafer-scale/LPU；Llama 3 24K H100 RoCE 集群（三层 Clos，每 pod 3,072 GPU，405B 预训练至多 16K 卡）。
- `sys.hw.kernels.{cuda,flash,fusion}`：cp.async vs TMA；FA-4；融合与 decode 内核边界；`compilers.{torch,tvm,xla}`：编译缓存/CUDA Graph、TVM Unity/Relax/MetaSchedule、Pallas/PJRT。
- `sys.hw.measure.{roofline,energy}` 与 `storage.{hierarchy,caching}`：MFU 6ND 的适用条件、功率测量边界、GPUDirect/CXL、缓存边界。
- `sys.train.parallel.{dp,tp,pp,sp-cp,ep}`：ZeRO-3/FSDP 3× 与 ZeRO-2 2×；每层前向 2 次 AllReduce、反向再 2 次；GPipe 气泡公式限定；1F1B/Zero Bubble/DualPipe；SP/CP 边界；EP 指向 `sys.train.moe`。
- `sys.train.memory.{mixed,activation,offload,fragment}`：每参数 16 字节基线；激活检查点与 √L 分段；offload 收益条件；expandable_segments。
- `sys.train.communication.{collectives,topology,compression}`：Ring 公式、NVLS/SHARP 的启用条件、ZeRO++ qwZ/hpZ/qgZ 与 4-bit 通信。
- `sys.inf.kv.{decode,capacity,paging,prefix}`、`batching.{continuous,memory}`、`engine.runtime`、`quant.{ptq,smooth,fp8kv}`、`spec.{draft,eagle,lookahead}`、`distributed.{inference-tp,pd,kv-transfer,routing}`、`serving.{metrics,queue,multiplex,capacity}`、`edge.{constraints,offload,runtime}`、`reliability.{fault,coldstart,tenant,update}` 按调研笔记逐条修正（见各主题页与 `qa-log.md`）。

## 来源新增与核验

- 新增 198 条候选来源（125 条 arXiv + 73 条官方文档/博客/项目/课程），经批处理脚本 `scripts/add-sources-batch.py` 加入；3 条因 URL 已存在而跳过（改用已有 `precision-scaling-2024`、`switch-2021`、`snell-2024-tts`），补充 `punica-2023`、`slora-2023`、`sglang-pdmux-blog`、`vllm-omni-diffusion-cache-blog` 共 4 条。最终来源库 1227 条，其中 1177 条带核验日期。
- 123 个候选 arXiv 编号全部经 `scripts/arxiv.py ids` 核对标题/首次提交日期（无错配）；非 arXiv 链接约 70 个经 HTTP 检查可达（3 个官方页与 2 个 SGLang 文档经复查为 200），GitHub 仓库（torchtitan/DeepEP/EPLB/DualPipe/LMCache/DeepGEMM/FlashMLA/MLC-LLM）因本环境连接超时未自动核验，已在 note 标注。
- 未附加未核实的厂商数字：如 Trillium/Ironwood 的详细规格只在来源中给出链接与公开描述；正文引用具体数字时须回原文核对。

## 写作与验收约定

- 单元：≥6,000 非空白字符、≥1,200 汉字（目标 7,500–11,000）；≥5 公式环境、≥2 表格、≥1 个 ```text 伪代码、≥2 站内链接、≥2 source 链接（含 ≥1 个 2024+）、九类章节主题、3–5 自测题与边界检查。
- 主题：≥2,500 非空白字符、≥800 汉字（目标 3,000–5,000）；链接本主题全部单元；含 SVG 图示（含 title/desc）。
- 自动化门禁：`node scripts/theory-report.mjs --domain systems --strict`、`node scripts/systems-audit.mjs --write`、`node scripts/scan-systems-render.mjs`；人工/独立审读与修订记录见 `qa-log.md`。

## 建设与验收后记（2026-12-25）

- 最终知识树：3 方向 / 31 主题 / 138 单元（建设前 23 主题 / 93 单元）；新增 8 主题与 45 单元，来源库 1,227 条（198 条新增）。
- 正文与验收：31 个主题页 + 138 个单元页 + 3 方向页 + 1 领域页全部完成并通过 `theory-report --strict`、`systems-audit`（0/0）、`scan-systems-render`（173 页 0 bad）、`npm run check`、`npm run build`（882 页）、`npm test`（21/21）与 `npm run test:browser`。
- 方向复核共修复 31 处问题：`sys.hw` 17（4 阻断/7 重要/6 建议）、`sys.inf` 12（0/5/7，二次复核 12/12 通过）、`sys.train` 2 处数值错误（原独立复核 Agent 因外部 API 5 小时限额中断，由主 Agent 定向复核）；详见 `qa-log.md`、`reviews/`。
- 仍存缺口按实记录：训练方向无第二方独立审稿、无人类专家评审、部分厂商规格（TPU/Trinity/Trillium 等）与 2026 预印本未独立复现、6 个 GitHub 仓库链接超时未自动核验、无真实集群实测、按任务边界未含工程实践代码。

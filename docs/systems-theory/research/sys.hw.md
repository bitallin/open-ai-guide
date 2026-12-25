# sys.hw 调研笔记

> 方向：`sys.hw`（AI 计算与硬件基础）。调研日期：2026-12-25。
>
> **落地后记**：调研时点为 6 个主题、24 个知识单元；知识树重构后最终为 8 个主题、37 个单元（新增 `sys.hw.precision`、`sys.hw.autokernel` 两主题，以及 `generations`/`decode`/`codegen`/`power`/`gds` 5 个单元），来源扩充至 2026 年。下文快照数字保留为调研起点。

## 调研方法与日期

- **日期**：2026-12-25。工作目录：`/data/nlp/ligen/open-ai-guide`。
- **知识树读取**：用 Python 读取 `src/data/knowledge/domains/systems.json` 的 `sys.hw` 分支（6 个主题、24 个单元、34 个去重绑定来源），并读取 `src/data/knowledge/sources.json` 中对应条目。绑定来源年份分布为 2009×1、2017×1、2018×2、2020×1、2021×3、2022×2、2023×4、2024×5、2025×15；类型分布 papers 16、docs 11、standard 2、course/report/survey/project/blog 各 1。**没有任何 2026 年来源**，2024–2025 年来源以文档与推理/训练效率论文为主。
- **arXiv 检索**：使用 `python3 scripts/arxiv.py search`（relevance 与 date 排序）检索硬件代际、低精度、注意力内核、内核生成/编译与能耗等关键词；因多 Agent 并发出现 429，随后按提示缩减检索次数，改用 arXiv abs 页与单次 `scripts/arxiv.py ids` 批量核验。实际执行的关键词见文末。
- **arXiv 核验**：`scripts/arxiv.py ids` 批量核验两批共 40 余个 id，其中 40 个可见返回与预期论文一致；候选 id `2006.06829` 实际指向无关的 fMRI 论文，已剔除，未写入任何建议。部分 2026 年论文的 venue 只依据 arXiv comment 字段（如 "Accepted to IISCW'26"、"Accepted at NeurIPS 2026"），未另行核对会议页面。
- **官方资料核验**：用 `curl -sL` 抓取并解析了 NVIDIA Hopper/Blackwell Tuning Guide、Blackwell 架构页、NVLink 页、H200 页、DGX B200 页、PTX ISA、CUDA C++ Programming Guide（CUDA Graphs 目录）、GPUDirect Storage Overview Guide、AWS Trainium 页、Ultra Ethernet Consortium 页、MLCommons MLPerf Training 页、Stanford CS336/CS149 课程页、CXL Consortium 与 Google Ironwood 博客等；MLPerf Power 与 OCP MX 页面返回 403，Google Trillium 博客 URL 返回 404，均标注「待核验」。
- **限制**：未使用 WebSearch（环境不可用）；Google Cloud/部分站点间歇超时；所有数字均来自检索返回或已抓取页面，未核实的规格明确标注「待核验」。

## 现有覆盖评估

### 覆盖良好

| 主题 | 现有覆盖 | 评价 |
|---|---|---|
| `sys.hw.gpu` | SM/warp、寄存器/共享内存/HBM、Tensor Core、Roofline | **基础扎实**：经典 GPU 执行模型、存储层次与算术强度/Roofline 覆盖准确，适合作为入门主线；但代际停留在 Hopper 之前。 |
| `sys.hw.accelerators` | TPU v1/v4、NVLink 4、IB/RoCE/RDMA、集群拓扑 | **中上**：TPU 脉动阵列、TPUv4 OCS、NVLink/NVSwitch 与 rail-optimized 网络均有覆盖；但专用加速器谱系与互联代际严重偏旧。 |
| `sys.hw.kernels` | CUDA 执行模型、Triton、FlashAttention 1/2/3、融合 | **良好**：IO-aware 注意力、在线 softmax、分块/重计算与 Triton 抽象讲清楚了；缺少 Hopper/Blackwell 新指令与 decode 内核细节。 |
| `sys.hw.compilers` | 图/IR、XLA/GSPMD、torch.compile/Inductor、TVM | **框架完整**：四大编译栈均有单元，IR、图断裂、动态形状、自动分片等概念正确；缺少编译缓存、CUDA Graph 集成与 Triton 编译器内部。 |
| `sys.hw.measure` | Nsight、Roofline/MFU、MLPerf、能耗 | **合格**：剖析工具、MFU 口径与基准方法正确；缺少 2024 年后的 MLPerf 版本、数据中心电力/散热与 GPU 可靠性测量。 |
| `sys.hw.storage` | 存储层次、数据加载、WebDataset/Streaming 分片、缓存 | **覆盖较全**：训练数据供给的主线清晰；缺少 GPUDirect Storage、CXL、NVMe KV offload，且「缓存」单元边界混杂。 |

### 重要缺失、过时与边界问题

1. **GPU 代际缺失（最突出）**：全分支最新硬件来源是 2022 年的 `hopper-blog` 与 2025 年的 `cuda-guide`；`sys.hw.gpu.tensorcore` 只列 "FP16/BF16/TF32/FP8"，没有 Blackwell 的 5 代 Tensor Core（PTX 文档中的 `tcgen05`、Tensor Memory/TMEM、2-CTA MMA）、`block-scaled` 的 MXFP8/MXFP6/MXFP4/NVFP4 格式，也没有 TMA/WGMMA/warp specialization/thread block cluster 的系统讲解（仅在 `sys.hw.kernels.cuda` 提了 TMA 一词）。证据：NVIDIA PTX ISA 已设 "TensorCore 5th Generation Family Instructions" 与 `mxf4`/`mxf4nvf4` 章节；Blackwell 架构页明确写 "Second-Generation Transformer Engine"、"FP4"、"NVFP4"、"GB200 NVL72"；`systems.json` 中无任何 "Blackwell" 字样（outcomes/frontier 中也只出现 "Blackwell 代际" 而无来源绑定）。
2. **HBM/带宽数字过时**：`sys.hw.gpu.memory` 写 "HBM 峰值带宽按代际约 2–8 TB/s（A100/H100 量级）"，把 A100（约 1.5–2 TB/s）与 H100（3.35 TB/s）混为"D 量级"，且没有 H200（官方页 141 GB HBM3e、4.8 TB/s）、B200（DGX B200 官方页 8×B200 共 1,440 GB、64 TB/s，即 ~8 TB/s/GPU）。也未覆盖 HBM3e 与 HBM4 的容量/功耗含义。
3. **互联代际不完整**：`sys.hw.accelerators.nvlink` 只写 NVLink 3 的 600 GB/s 与 NVLink 4 的 900 GB/s；NVIDIA NVLink 页当前规格为：NVLink 4（Hopper）900 GB/s/GPU、18 link、8 GPU 域；NVLink 5（Blackwell）1,800 GB/s/GPU、18 link、8 或 72 GPU 域、NVL72 聚合 130 TB/s；NVLink 6（Vera Rubin）3,000 GB/s/GPU、36 link、NVL72 聚合 216 TB/s（页面注明 preliminary）。缺少 NVSwitch 代际、NVL72 机架级 scale-up 域与 NVLink Fusion。
4. **专用加速器谱系过窄**：`sys.hw.accelerators.tpu` 只到 TPUv4；完全没有 AWS Trainium/Inferentia 与 Neuron/NKI、Google Trillium（TPU v6e）/Ironwood（TPU v7）、Groq LPU、Cerebras wafer-scale、SambaNova SN40L、AMD Instinct MI300/MI325X 等。2026 年综述 `2608.28048` 已把这些作为一条完整谱系讨论；AWS 官方页给出 Trainium2（667 FP16 TFLOPS、96 GB HBM、2.9 TB/s）与 Trainium3（144 GB HBM3e、4.9 TB/s、MXFP8）的公开规格，并预告 Trainium4（10× MXFP4 等，括号内为相对 Trainium3 的官方表述）。
5. **新型互联协议缺失**：`sys.hw.accelerators.rdma` 没有 Ultra Ethernet Consortium（UEC 1.0/1.1 规范已在官网可下载）、CXL、NVLink-C2C；`sys.hw.storage` 没有 GPUDirect Storage（官方 Overview Guide 明确"GPU 内存到存储的 DMA 直通，避免 CPU bounce buffer"）、没有 NVMe/SSD 级 KV offload（如 2026 年 `2611.32954 LoomKV`）与 CXL 内存池。
6. **内核与编译前沿缺失**：没有 FlashAttention-4（2026，`2603.05451`，面向 Blackwell 的算法-内核流水协同设计）、ThunderKittens（`2410.20399`）、CUTLASS/CuTe（`2603.02298`）、CUDA Tile/CuTile（`2604.23466`）；没有 CUDA Graphs 单元（CUDA Programming Guide 已有独立 "CUDA Graphs" 章节，且 `sys.inf.engine.runtime` 已提到引擎使用 CUDA Graph，但 `sys.hw` 没有对应知识单元）；没有自动调优/代码生成的可操作内容（TVM 单元只提 auto-scheduling；torch.compile 单元未讲 Inductor 代码生成、守卫、编译缓存与 CUDA Graph 集成；Triton 单元未讲其 IR 流水线）。
7. **自动化内核生成完全空白**：2025–2026 年已形成独立方向：KernelBench（`2502.10517`）、TritonBench（`2502.14752`）、FlashInfer-Bench（`2601.00227`）、D2K-Bench（`2610.03226`）、KDA（`2612.38337`）、CAKE（`2608.12629`）、KernelOPT（`2609.30059`）、DRTriton（`2603.21465`）、NKI-Agent（`2607.04395`）、Revolta/VeriTile 验证（`2612.14258`/`2612.23724`）。知识树中 `sys.hw.kernels`、`sys.hw.compilers` 均无相关单元，也无可绑定的来源。
8. **能耗/数据中心基础设施不足**：`sys.hw.measure.energy` 只有 RAPL/DCGM/NVML 采样与每 token 归一化，缺少 MLPerf Power、PUE、液冷、机架功率（DGX B200 官方页约 14.3 kW/8-GPU 系统）、功耗封顶（`2612.35957` 2026 年给出 AMD Instinct 在 power cap 下的规划）、Agent 推理的 CPU+GPU 全系统能耗（`2609.29707`）与 GPU 故障/降频（`2503.11901`，1056 卡、1170 万 GPU 小时的 H100/A100 韧性研究）。
9. **重复与边界问题**：
   - `sys.hw.gpu.roofline` 与 `sys.hw.measure.roofline` 主题重叠：前者讲模型、后者讲 MFU 与归因，建议在措辞上明确分工（模型 vs 应用/指标）。
   - `sys.hw.kernels.flash` 与 `sys.hw.kernels.fusion` 都引用 `flashattention-3`，后者又讲 decode 内核，导致 FA 与 decode 注意力边界不清。
   - `sys.hw.accelerators.nvlink` 与 `sys.hw.accelerators.topology` 在 NVLink 域/并行放置上重复。
   - `sys.hw.storage.caching` 把 token packing（数据管线）、OS page cache / KV 缓存（推理系统）、检查点异步上传（训练容错）三件事塞进一个单元，分别与 `sys.train.data`、`sys.inf.kv`、`sys.train.cluster` 重叠，应拆分或重新划定范围。
   - `sys.hw.compilers.tvm` 仍以 Relay/TE 为主叙述；TVM 社区已推进 TVM Unity/Relax，建议更新措辞并注明新旧栈关系（TVM Unity 待核验具体版本）。
10. **来源新鲜度**：34 个绑定来源中 2026 年 0 个；`mlperf-training` 标 2025，但官网当前表已列出 v6.1（含 Llama3.1 405B、DeepSeek-V3、GPT-OSS 20B 等 LLM 任务）；`nvlink-page` 标 2025，实际页面已含 NVLink 6 规格。建议刷新年份并补充 Blackwell/Trainium/UEC/GDS/PTX/CUDA Tile/Kernel agent 等来源。

## 缺口与新增建议

> 设计原则：不改变现有 6 主题骨架的 id；仅对「低精度」与「自动化内核生成」建议新增主题，对「新型加速器」「数据中心基础设施」倾向在现有主题下扩单元，避免主题膨胀和重复。

### 新增主题 1：`sys.hw.precision`（低精度数值格式与训练）

- **title**：低精度数值格式与训练数值
- **summary**：从 BF16/TF32/FP8 到 FP6/FP4 及 OCP Microscaling（MX）/NVFP4 的块缩放格式，理解不同精度如何映射到 Tensor Core 吞吐、HBM 容量与数值误差；覆盖 FP8/FP4 训练配方、缩放策略、随机舍入与精度感知缩放律。范围限定为硬件格式与训练数值，后训练量化/推理压缩保留在 `sys.inf.quant`。
- **keypoints**：
  1. FP32/FP16/BF16/TF32 的位宽、指数/尾数、累加精度与典型硬件支持；FP8 E4M3/E5M2 与 FP6/FP4（E2M1）的数值范围与分辨率取舍。
  2. 块缩放（block scaling）：OCP MX 的 E8M0 共享指数与固定块大小、NVFP4 的微张量缩放（micro-tensor scaling）与二级缩放，以及 PTX `mxf8f6f4`/`mxf4`/`mxf4nvf4` 的指令级支持。
  3. 低精度训练配方：前向/反向哪些算子保持 BF16/FP32、延迟缩放与块级缩放、梯度精度与损失缩放；DeepSeek-V3 的 FP8 混合精度训练与通信/GEMM 协同。
  4. 精度与规模：precision-aware scaling laws（`2411.04330`）、低精度对有效参数量的影响；FP4 训练在 Hopper/Blackwell 上的可行性与回退边界（`2603.02731`、`2612.11732`、`2607.26515`）。
  5. 数值验证：块缩放 GEMM/attention 的误差传播、随机舍入、Hadamard 旋转、按层/按张量敏感性分析与可复现评测口径。
- **sources**：`deepseek-v3-2024`、`scaling-laws-precision-2024`、`fp4-moe-hopper-2026`、`nvfp4-resround-2026`、`hifloat4-rl-2026`、`ptx-isa`、`blackwell-blog`、`nvfp4-blog`（待核验）、`mxfp4-spec`（待核验）。
- **理由**：现有 `sys.hw.gpu.tensorcore` 只有一个 keypoint 提精度，`sys.inf.quant.fp8kv` 站在推理量化视角；低精度训练已独立成为硬件代际（Hopper FP8 → Blackwell FP4）的核心叙事，影响吞吐、显存、能耗与模型质量，值得独立主题。与 `sys.inf.quant` 的边界：本主题不重复 GPTQ/AWQ/SmoothQuant 等 PTQ 方法，只讲格式、硬件与训练数值。
- **requires**：`sys.hw.gpu`（含 Tensor Core 与存储层次）；**related**：`sys.hw.kernels`、`sys.hw.measure`、`sys.inf.quant`、`sys.train.efficiency`。
- **units**：`sys.hw.precision.formats`（格式与硬件支持）、`sys.hw.precision.training`（FP8/FP4 训练配方与缩放律）、`sys.hw.precision.numerics`（块缩放 GEMM/attention 的数值稳定性与验证）。

### 新增主题 2：`sys.hw.autokernel`（自动化内核生成与优化）

- **title**：自动化内核生成与优化
- **summary**：2025–2026 年 LLM/Agent 与编译器协同生成 GPU/加速器内核已形成独立的方法与评测生态：从 KernelBench/TritonBench/FlashInfer-Bench 的基准，到 agentic 搜索、编译器反馈、形式化验证与跨硬件 DSL（Triton/NKI/CuTile/CuTe）。核心张力是「生成速度 vs 正确性保障 vs 可移植性能」。
- **keypoints**：
  1. 任务与基准：KernelBench（PyTorch 参考→CUDA 内核）、TritonBench（Triton 算子生成）、FlashInfer-Bench（推理内核闭环集成）与 D2K-Bench（从设计到内核的差距归因）；指标需同时看正确性、加速比、编译/搜索成本。
  2. Agent 循环：生成—编译—剖析—改写；编译器/微剖析反馈（KernelOPT、CAKE、KDA）、RL 训练（DRTriton）与多轮工具调用；如何防止 reward hacking 与过拟合 benchmark。
  3. 正确性契约：形式化验证与等价性检查（Revolta 多 ISA、VeriTile）、契约级测试（`2608.12700`）、数值/确定性检查；LLM 生成内核必须通过浮点容差、边界形状与随机种子测试。
  4. 跨硬件可编程性：Triton 到 MTIA、NKI（Trainium）、CUDA Tile/CuTile、CuTe layout algebra 与 Autocomp 的编译器式优化；从「CUDA 专用」走向可移植 DSL + 硬件特化。
  5. 与人工内核/自动调优的关系：agent 生成 vs CUTLASS/ThunderKittens 模板、TVM/Triton 自动调优的边界；复杂稀疏/动态形状/长上下文仍是难点。
- **sources**：`kernelbench-2025`、`tritonbench-2025`、`flashinfer-bench-2026`、`kda-2026`、`cake-2026`、`kernelopt-2026`、`drtriton-2026`、`nki-agent-2026`、`revolta-2026`、`veritile-2026`、`triton-mtia-2026`、`autocomp-2025`、`cuda-tile-2026`、`cute-2026`。
- **理由**：当前 `sys.hw.kernels`/`sys.hw.compilers` 完全未覆盖 LLM 生成内核；该方向有独立基准、验证、agent 与跨硬件四条线，且与「编译器自动生成内核」的静态 pass 路线不同（反馈式、数据驱动）。若需控制主题数，可降级为 2 个单元：`sys.hw.kernels.autogen`（基准与 agent）与 `sys.hw.compilers.verify`（验证与契约），但主题独立性更强。
- **requires**：`sys.hw.kernels`、`sys.hw.compilers`；**related**：`sys.hw.measure`、`sys.inf.engine`、`sys.hw.precision`。
- **units**：`sys.hw.autokernel.bench`、`sys.hw.autokernel.agent`、`sys.hw.autokernel.verify`、`sys.hw.autokernel.crosshw`。

### 新增单元（归属现有主题）

| id | title | summary（1 段） | keypoints（4–5） | sources | 理由 / requires / related / 归属 |
|---|---|---|---|---|---|
| `sys.hw.gpu.generations` | Hopper/Blackwell 代际与异步执行单元 | 从 Hopper 到 Blackwell/Blackwell Ultra，SM 增加 TMA、thread block cluster、warpgroup MMA（WGMMA）、warp specialization 与 Tensor Memory（TMEM）；Blackwell 的 5 代 Tensor Core（`tcgen05`）支持 2-CTA MMA 与块缩放 FP4/FP6/FP8，并配合 HBM3e 与双 die 封装（Blackwell 页：两颗 reticle die 以 10 TB/s die-to-die 互连组成单 GPU）。 | ① TMA 把多维张量搬运从线程指令解耦为异步引擎，配合 mbarrier 形成多级流水；② thread block cluster 与 distributed shared memory 让多 SM 共享数据；③ WGMMA/tcgen05 的异步、warpgroup/单线程发射模型与 2-CTA 协同；④ TMEM 与寄存器/共享内存的分工；⑤ 代际吞吐口径（dense/sparse、FP8/FP4、FP16）必须注明。 | `hopper-tuning-guide`、`blackwell-tuning-guide`、`ptx-isa`、`blackwell-blog`、`hopper-blog`、`hopper-bench-2024`、`tma-characterization-2026` | 补齐代际主线；归属 `sys.hw.gpu`；requires `sys.hw.gpu.sm`/`gpu.memory`；related `sys.hw.kernels.tma`、`sys.hw.precision`。 |
| `sys.hw.accelerators.trainium` | Trainium、Trillium 与新型加速器 | 以 AWS Trainium/Neuron 为代表：Trainium2 官方页给出 667 FP16 TFLOPS、96 GB HBM、2.9 TB/s，Trainium3 给出 144 GB HBM3e、4.9 TB/s 与 MXFP8 支持；同时概览 Google Trillium（TPU v6e）/Ironwood（TPU v7）、Groq LPU、Cerebras wafer-scale、SambaNova SN40L 数据流与 AMD Instinct MI325X，比较数据通路、编程模型（NKI/XLA/编译器）与适用负载。 | ① 专用加速器的数据流/脉动阵列/近存与 HBM 组合差异；② Trainium 的多引擎（compute engines）与 Neuron Kernel Interface（NKI）编程模型；③ wafer-scale/LPU/数据流架构的容量换带宽与编译器约束；④ 与 GPU 的编程生态、精度（MXFP8/FP4）与迁移成本对比；⑤ 规格必须区分 chip 级与系统级、dense 与 MX 口径。 | `trainium-page`、`ai-hw-survey-2026`、`sambanova-sn40l-2024`、`amd-mi325x-2026`、`tpu-v4`、`ironwood-blog`、`trainium-barrier-2026`、`nki-agent-2026` | 现有主题只覆盖 TPUv1/v4；2026 综述 `2608.28048` 已把 GPU/TPU/Trainium/Groq/Cerebras 作为完整谱系。归属 `sys.hw.accelerators`；requires `sys.hw.accelerators.tpu`；related `sys.hw.kernels`、`sys.hw.compilers`。 |
| `sys.hw.accelerators.scaleup` | NVLink 5/6、NVSwitch 与机架级 scale-up | NVLink 从 Hopper 的 900 GB/s/GPU 提升到 Blackwell 的 1,800 GB/s/GPU 与 Vera Rubin 的 3,000 GB/s/GPU（NVLink 页标注 preliminary）；NVSwitch 把 8 卡全互联扩展为 NVL72 的 72-GPU 单域（聚合 130 TB/s / 216 TB/s）。机架级 scale-up 域改变了 TP/EP 的并行映射与通信库拓扑假设，也带来液冷与机架功率约束。 | ① 每 GPU 带宽/链路数/域大小代际表（NVLink 4/5/6）；② NVSwitch 代际与 NVL72 全互联、热插拔/部分机架运行；③ scale-up 与 scale-out 的带宽差（数量级）及 TP/EP/DP 放置；④ NVLink Fusion 与半定制机架；⑤ 机架功率/散热与可用性。 | `nvlink-page`、`hopper-blog`、`blackwell-blog`、`llama3-2024`、`megascale`、`dgx-b200-page` | 现有 `nvlink` 单元只到 NVLink 4 且与 `topology` 重复；scale-up 机架域是 2024–2026 的核心变化。归属 `sys.hw.accelerators`；requires `sys.hw.accelerators.nvlink`；related `sys.hw.accelerators.topology`、`sys.train.communication`。 |
| `sys.hw.kernels.tma` | TMA/WGMMA/tcgen05 与现代内核流水 | 系统讲解 Hopper/Blackwell 内核的异步数据流：TMA 多维异步拷贝与 mbarrier、warpgroup MMA（WGMMA）与 tcgen05/TMEM、thread block cluster 的 distributed shared memory、warp specialization 与 persistent kernel；以及 CUTLASS/CuTe、ThunderKittens、CUDA Tile 等抽象如何把这些硬件单元组织为可复用模板。 | ① 生产者-消费者 warp 分工与多级 TMA 流水；② WGMMA/tcgen05 的异步完成机制与 mbarrier；③ cluster/DSMEM 与 TMA multicast；④ CuTe layout algebra、ThunderKittens tile 抽象、CuTile 与 CUTLASS 模板的取舍；⑤ 何时 TMA 有收益、何时 `cp.async` 更合适（`2610.34907` 的工作负载刻画）。 | `hopper-tuning-guide`、`blackwell-tuning-guide`、`ptx-isa`、`thunderkittens-2024`、`cute-2026`、`cuda-tile-2026`、`tma-characterization-2026`、`hopper-bench-2024` | 现有 `kernels.cuda` 只把 TMA 当一句要点，无法解释 FA3/FA4、CUTLASS 3.x/4.x 与 Blackwell 内核。归属 `sys.hw.kernels`；requires `sys.hw.gpu.generations`；related `sys.hw.compilers`、`sys.hw.autokernel`。 |
| `sys.hw.kernels.decode` | Decode 注意力、KV 布局与生成内核 | 自回归 decode 每步只生成一个 token，注意力从 prefill 的 compute-bound 转为 KV 读取的 memory-bound：块表/paged KV 布局、split-KV/FlashDecoding 式并行、GQA/MQA/MLA 的 head 布局、FP8/FP4 KV 与片上反量化，以及 CUDA Graph 下的启动与调度开销。 | ① prefill vs decode 的 Roofline 位置与 KV 流量估算；② block-sparse/paged KV 布局与内核调度（FlashInfer 的可组合模板）；③ split-KV/长上下文负载均衡；④ FP8/FP4 KV 在 Hopper/Blackwell 上的内核支持与数值/带宽权衡；⑤ 与 CUDA Graph、continuous batching 的接口。 | `flashinfer`、`flashattention-3`、`fa4-2026`、`anatomy-triton-attention-2025`、`fp4-kv-hopper-2026`、`liminal-2025`、`loomkv-2026` | 现有 `flash`/`fusion` 只在 keypoint 提 decode；decode 是 LLM 服务主成本，且 2025–2026 有新内核与 FP4 KV 研究。归属 `sys.hw.kernels`；requires `sys.hw.kernels.flash`；related `sys.inf.kv`、`sys.inf.engine.runtime`、`sys.hw.precision`。 |
| `sys.hw.kernels.cudagraph` | CUDA Graph 与内核启动/捕获开销 | CUDA Graph 把多次 kernel launch、内存拷贝与事件依赖捕获为可重复执行的图，降低 CPU 发射与驱动开销；在 LLM 推理（小 batch decode）与固定形状训练步中收益显著，但需要处理捕获期内存池、流、条件分支与动态形状。 | ① graph capture/instantiate/launch 生命周期与 stream capture；② 启动开销在小 batch decode 中的占比；③ graph memory pool 与 torch.compile `mode="reduce-overhead"`；④ 条件/动态图与重新捕获边界；⑤ 与 CUDA event、Nsight 时间线的关系。 | `cuda-guide`、`pytorch-compiler-docs`、`vllm-docs`（若已存在）、`flashinfer` | `sys.inf.engine.runtime` 已提 CUDA Graph，但 `sys.hw` 无任何单元；它是 GPU 编程/编译与推理的交叉基础。归属 `sys.hw.kernels`；requires `sys.hw.kernels.cuda`；related `sys.hw.compilers.torch`、`sys.inf.engine.runtime`。 |
| `sys.hw.compilers.codegen` | Inductor/Triton 代码生成与自动调优 | torch.compile/Inductor 与 Triton 编译器把高层算子降到 Triton/C++ 内核；理解 IR 下降（TTIR/TTGIR/LLVM）、layout/block size/num_warps/num_stages 搜索、warp specialization、persistent matmul 与编译缓存，才能判断「自动生成能否达到手写内核」。 | ① Inductor 的 lowering、调度与 Triton 代码生成；② Triton 编译流水线与 autotune 参数；③ 编译缓存/形状特化与重编译代价；④ 自动调优方法（TVM MetaSchedule、TCL 持续学习、Autocomp 跨加速器）；⑤ 与 agentic 内核生成的分工。 | `pytorch-compiler-docs`、`triton-docs`、`anatomy-triton-attention-2025`、`autocomp-2025`、`tcl-2026`、`cuda-tile-2026` | 现有 `compilers.torch` 停留在 Dynamo/AOTAutograd/Inductor 概述，`kernels.triton` 只讲 DSL；缺少编译器代码生成与调优的机制。归属 `sys.hw.compilers`；requires `sys.hw.kernels.triton`；related `sys.hw.kernels.tma`、`sys.hw.autokernel`。 |
| `sys.hw.measure.power` | 数据中心电力、散热与 PUE | 把 GPU 板卡功率（如 H200 页面 "Up to 700W (configurable)"）扩展到整机、机架与数据中心：液冷、PUE、机架功率预算、功耗封顶与功率感知调度；给出每 token/每请求能耗与容量规划方法。 | ① 功率测量边界：板卡、整机（DGX B200 约 14.3 kW）、机架、站点；② PUE 与冷却技术（风冷/液冷）及对可用算力的影响；③ 功耗封顶/降频下的吞吐—延迟取舍（`2612.35957`）；④ Agent/工具调用负载的 CPU+GPU 全系统能耗（`2609.29707`）；⑤ 能耗披露规范与 MLPerf Power（待核验）。 | `power-hungry`、`dgx-b200-page`、`energy-agent-blackwell-2026`、`power-limit-amd-2026`、`mlperf-power`（待核验）、`iea-energy-ai`（待核验） | 现有 `measure.energy` 只到采样与归一化，数据中心电力/散热已是独立约束。归属 `sys.hw.measure`；requires `sys.hw.measure.energy`；related `sys.hw.accelerators.scaleup`、`sys.inf.serving`。 |
| `sys.hw.measure.resilience` | GPU 故障、降频与集群可观测性 | 大规模集群中 GPU 内存错误、降频、ECC/row remap、NVLink 故障与慢卡决定有效算力；用 2.5 年 1056 卡（H100/A100）运营数据（`2503.11901`）理解故障分布，并把机密计算开销、热降频与 straggler 定位纳入测量。 | ① H100 vs A100 的内存/计算故障率与集群规模效应；② 温度/功耗降频、ECC、row remap 与慢卡检测；③ 机密计算/TEE 对推理的影响（`2409.03992`、`2606.23969`）；④ 集群级可观测指标与故障注入；⑤ 可靠性—检查点—成本权衡。 | `gpu-resilience-2025`、`megascale`、`confidential-hopper-2024`、`blackwell-confidential-2026` | 可靠性以往在 `sys.train.cluster`，但硬件层测量（故障/降频/TEE）属于 `measure`；与 `sys.train.cluster` 分工为「硬件指标」vs「容错策略」。归属 `sys.hw.measure`；requires `sys.hw.gpu`；related `sys.train.cluster`、`sys.hw.measure.nsight`。 |
| `sys.hw.storage.gds` | GPUDirect Storage 与直通 I/O | GPUDirect Storage 在 GPU 显存与 NVMe/文件系统之间建立 DMA 直通路径，绕过主机内存 bounce buffer，降低 CPU 负载与拷贝延迟；用于大模型权重加载、检查点读写、数据加载与 KV/embedding 的盘上 offload。 | ① GDS 的 DMA 路径与兼容文件系统/驱动要求；② 与普通 `read()`+H2D 的带宽/延迟/CPU 占用对比；③ 训练检查点「本地 NVMe 暂存 + 异步上传对象存储」；④ 对象存储/并行文件系统的吞吐与元数据瓶颈；⑤ 与 `O_DIRECT`、pin memory、异步拷贝的配合。 | `gpudirect-storage-docs`、`zero-infinity`、`streaming-docs`、`loomkv-2026`、`pytorch-data-docs` | 现有 `storage` 完全没有 GDS；而官方文档、检查点与 KV offload 都依赖它。归属 `sys.hw.storage`；requires `sys.hw.storage.hierarchy`；related `sys.hw.storage.dataloading`、`sys.train.cluster`、`sys.inf.kv`。 |
| `sys.hw.storage.cxl` | CXL 内存池与 KV/权重 offload | 用 CXL 内存扩展/池化与 NVMe 分层缓解 HBM 容量墙：比较 HBM、DDR、CXL、NVMe 的带宽/延迟/容量；讨论 KV cache、优化器状态与权重 offload 的放置、预取和命中率，以及 Grace Hopper 的统一系统页表等近存方案。 | ① CXL 2.0/3.0 的设备内存、池化与 fabric 拓扑；② 相对 HBM/DDR 的延迟与带宽数量级；③ KV/优化器状态 offload 的预取与淘汰策略（`loomkv-2026`、`zero-infinity`）；④ Grace Hopper NVLink-C2C/统一页表（`2407.07850`）；⑤ 一致性与多租户隔离。 | `cxl-consortium`、`grace-hopper-2024`、`zero-infinity`、`loomkv-2026`、`ai-memory-wall` | 现有 `storage.hierarchy` 提到「经 PCIe/CXL」但无独立讲解，2025–2026 的 KV offload 与内存池化值得单列。归属 `sys.hw.storage`；requires `sys.hw.storage.hierarchy`；related `sys.inf.kv`、`sys.hw.accelerators.uec`。 |

### 关于「是否独立成主题」的判断

| 候选 | 判断 | 理由 |
|---|---|---|
| 新型加速器 | **不独立成主题**，扩展现有 `sys.hw.accelerators` | 该主题已覆盖 TPU 与互联；新增 `trainium`、`scaleup` 两个单元即可，独立主题会与 `accelerators.topology`、`sys.train.communication` 重复。 |
| 低精度 | **建议独立成主题** `sys.hw.precision` | 跨越格式/硬件/训练配方/数值验证，且与推理侧 `sys.inf.quant` 边界清晰（只做训练与格式）。 |
| 自动化内核生成 | **建议独立成主题** `sys.hw.autokernel` | 有独立基准、agent、验证、跨硬件四条线，2025–2026 文献密集且现有主题完全空白；若控制主题数，最低降级为 `kernels.autogen` + `compilers.verify` 两单元。 |
| 数据中心基础设施 | **不独立成主题**，扩展 `sys.hw.measure` | 新增 `measure.power`、`measure.resilience` 两个单元，并把主题描述改为「性能剖析、基准、能耗与数据中心」；单开主题会与 measure/energy 重复。 |

## 纠偏与更新建议

按现有 id 列出需修改的表述（均给出依据）：

1. **`sys.hw.gpu.memory`**：把 "HBM 峰值带宽按代际约 2–8 TB/s（A100/H100 量级）" 改为分代数字并注明来源：A100 约 1.5–2.0 TB/s、H100 SXM 3.35 TB/s、H200 141 GB HBM3e 且 4.8 TB/s（NVIDIA H200 页）、B200/DGX B200 约 8 TB/s/GPU 与 1,440 GB 系统总显存（NVIDIA DGX B200 页）；HBM4 属 Vera Rubin 代，官方页尚未给出可核规格（待核验）。同时把「HBM 容量大但延迟数百周期」保留，但补充 HBM3e 的容量/带宽对 decode 并发的影响。
2. **`sys.hw.gpu.tensorcore`**：支持列表补 "FP6/FP4（含 MXFP8/MXFP6/MXFP4/NVFP4 块缩放）"；补充 Hopper WGMMA 与 Blackwell 5 代 Tensor Core（`tcgen05`、TMEM、2-CTA MMA）及「异步 MMA + 专用 Tensor Memory」的编程模型。现有 keypoint「矩阵分块形状（如 16x8x16、64x256x16 等）」未注明指令与代际，建议改为「Ampere `mma` 的 m16n8k16、Hopper `wgmma` 的 m64nNk16（FP16）/k32（FP8）、Blackwell `tcgen05` 的 M=64/128 与更大 N（具体 shape 以 PTX ISA 为准，部分待核验）」；「结构化稀疏」需注明稀疏 Tensor Core 的 dense 等价口径。
3. **`sys.hw.accelerators.tpu`**：不改变 TPUv1/v4 事实，但把「从 TPUv1 到 TPUv4」的演进叙述扩展一句「至 TPU v5e/v5p、v6e（Trillium）与 v7（Ironwood），Google 继续走 ICI 3D 环面 + OCS + SparseCore 路线」；其中 Trillium/Ironwood 的规格与官方链接本次只成功抓到 Ironwood 博客页（200），Trillium 博客 URL 404，具体数字**待核验**，不要写未核数字。
4. **`sys.hw.accelerators.nvlink`**：将「从 A100（NVLink 3）约 600 GB/s 提升到 H100（NVLink 4）约 900 GB/s 双向」扩为四代对照：NVLink 3（A100）600 GB/s、NVLink 4（Hopper）900 GB/s、NVLink 5（Blackwell）1,800 GB/s、NVLink 6（Vera Rubin）3,000 GB/s（NVIDIA NVLink 页，6 代注明 preliminary）；补充 18/18/36 link 与 8/8|72/8|72 GPU 域，NVL72 聚合 130 TB/s（5 代）与 216 TB/s（6 代）。把「机内 NVLink 域与机间 InfiniBand 域带宽相差约一个数量级」保留，但补充 NVL72 机架域使「机内」边界从 8 卡扩展到 72 卡。
5. **`sys.hw.accelerators.nvlink` 与 `sys.hw.accelerators.topology`**：明确分工：`nvlink` 讲链路/交换/域规格，`topology` 讲 rail-optimized、multi-plane、rank 映射与集合通信；把 `topology` 中重复的 NVLink 细节删去，改为引用。现有 `topology` keypoint 写 "Llama 3 的 24K H100 集群"，而系统 frontier 写 "16K H100 集群"；Llama 3 技术报告存在 16K 同步训练与 24,576 卡集群的不同口径，需按原文统一（**待核验**），建议写成 "Llama 3 405B 在最高 16K H100 上同步训练、集群规模 24K 级（以论文原文为准）"。
6. **`sys.hw.accelerators.rdma`**：补充 Ultra Ethernet Consortium（UEC 1.0/1.1，官网可下载规范）与 CXL；把「InfiniBand … 支持 400G/800G 端口」更新为「400G/800G 及后续速率（具体以 NVIDIA 页面为准，待核验）」，并加一句「UEC 以以太网承载无损/乱序容忍的 AI 网络，目标是与 InfiniBand 竞争的开放标准」。GPUDirect RDMA 与 GPUDirect Storage 要区分：前者是 NIC↔GPU HBM，后者是存储↔GPU HBM。
7. **`sys.hw.kernels.cuda`**：现有 keypoint「共享内存分块配合双缓冲（cp.async/TMA）」需区分代际：`cp.async` 为 Ampere，TMA 为 Hopper 起的独立异步引擎；补充 thread block cluster/distributed shared memory、warp specialization、persistent kernel、CUDA Graph（或引用新单元）。
8. **`sys.hw.kernels.triton`**：补充 Triton 编译器流水线（TTIR/TTGIR → LLVM）、`tl.dot`/block-scaled 支持、autotune 关键参数（BLOCK_SIZE/NUM_WARPS/NUM_STAGES，已有）以及「复杂依赖仍回退 CUDA/CUTLASS」的边界；避免把 Triton 当作只做逐元素融合的 DSL。可补 `2502.14752` TritonBench 作为评测来源。
9. **`sys.hw.kernels.flash`**：把「FA-3 面向 Hopper…」保留，但新增一句「FA-4（2026）针对 Blackwell 的 Tensor Core 与 softmax 非对称扩展做算法-内核流水协同设计（`2603.05451`），并延伸出 FP4 FlashAttention-4（`2609.04105`）」；FA3 的「逼近算力峰值」不要写具体百分比，除非核对原文。
10. **`sys.hw.kernels.fusion`**：与 `flash` 划界：本单元聚焦 elementwise/RMSNorm/SwiGLU/RoPE/GEMM epilogue/量化 epilogue 的融合；把「FlashInfer/FlashDecoding 针对 decode」移到新的 `kernels.decode` 单元（或至少加交叉引用），避免重复。
11. **`sys.hw.kernels.fusion` 与 `sys.hw.kernels.flash` 的来源**：`flashattention-3` 同时绑定两个单元可以保留，但新 `kernels.decode` 应绑定 `flashinfer`、`fa4-2026`、`fp4-kv-hopper-2026`、`liminal-2025`，而非再次堆 FA3。
12. **`sys.hw.compilers.torch`**：补充 Dynamo 的 guard/symbolic shapes、Inductor 的 Triton 代码生成与编译缓存、`mode="reduce-overhead"` 的 CUDA Graph 捕获、动态形状重编译边界；把「首次编译有开销」改为可度量项（编译时间、guard 失败率、重编译次数）。
13. **`sys.hw.compilers.xla`**：把 "XLA 面向 JAX/TensorFlow" 更新为 "XLA/OpenXLA（含 Pallas 内核 DSL、PJRT、GSPMD）"；补充静态形状特化与 `jax.jit` 的编译缓存/持久化缓存；Pallas 等细节**待核验**官方文档版本。
14. **`sys.hw.compilers.tvm`**：修正 Relay 叙述：TVM 正迁移到 TVM Unity/Relax + TIR，自动调度从 AutoTVM/Ansor 演进到 MetaSchedule；把「Relay 图级优化、TE 算子描述与 TIR」改为「早期 Relay/TE 与当前 Relax/TIR 并存，需注明版本」；「auto-scheduling」补 MetaSchedule。
15. **`sys.hw.compilers.ir`**：补 StableHLO/MLIR 生态、Triton IR 与 TVM TIR 的对比；把「Python 控制流…图断裂」保留并补「torch.compile 的 graph break 会回退 eager，影响捕获率」。
16. **`sys.hw.measure.roofline`**：补充「MFU 的 6ND 估算在长上下文/稀疏/MoE 下需加入 attention 二次项或专家激活计算，且必须注明 dense/sparse 与是否含重计算」；与 `sys.hw.gpu.roofline` 明确分工（模型 vs 指标/归因）。
17. **`sys.hw.measure.benchmark`**：更新 MLPerf Training 到当前 v6.1（官网列表：Llama3.1 8B/405B、DeepSeek-V3、GPT-OSS 20B、Llama2 70B finetune、DLRM 等），并写明「版本号与规则年份必须随结果披露」；把 `mlperf-training`/`mlperf-inference` 来源年份从 2025 刷新到 2026（页面为当前版本）。
18. **`sys.hw.measure.energy`**：补 MLPerf Power（待核验）、PUE/液冷/机架功率（DGX B200 约 14.3 kW）、H200 TDP 最高 700W（configurable）与功耗封顶研究（`2612.35957`）；把「RAPL/DCGM/NVML 采样功率」改为「板卡用 NVML/DCGM、CPU 用 RAPL、整机用 PDU/智能电表；需区分采样窗口与空闲功耗」；补充 Agent 推理的 CPU+GPU 能耗（`2609.29707`）。
19. **`sys.hw.measure.nsight`**：保留 Nsight Systems/Compute 分工，补充「Blackwell/Hopper 新增 TMA/TMEM/tensor pipe 计数器与 warp specialization 时间线需要新版 Nsight；内核 replay 的指标口径与时钟/功耗限制有关」。
20. **`sys.hw.storage.hierarchy`**：补 HBM3e/HBM4、NVMe（PCIe 5/6）、CXL 与 GPUDirect Storage；把「CPU DRAM 经 PCIe/CXL 带宽低约一个数量级」保留但注明是数量级而非精确值；修正「NVMe 顺序读可达数 GB/s」为「多块 NVMe 可聚合到数十 GB/s，单盘顺序读数 GB/s，随机小块 IOPS 受限」。
21. **`sys.hw.storage.dataloading`**：补 LLM tokenized 语料的顺序读、shard 预取与 token packing（或移到 `storage.sharding`）；把「FFCV」保留但注明主要面向 CV/小模型，LLM 预训练更常用 MosaicML Streaming/WebDataset + 内存映射。
22. **`sys.hw.storage.sharding`**：补 Dolma（3T token 语料）的公开处理流水线与分片格式、以及 `Streaming` 的断点续传；说明「分片大小需平衡顺序读吞吐、并行度与故障恢复粒度」已有，可加「token 级 packing 会改变 sample 边界，需处理 attention 隔离」。
23. **`sys.hw.storage.caching`**：**建议重构**：token packing 移到 `storage.dataloading`/`storage.sharding`；KV 缓存/OS page cache 的交叉引用 `sys.inf.kv`；本单元保留「检查点写本地 NVMe 再异步上传对象存储」与「页缓存/预取淘汰」，并把标题改为「页缓存、检查点暂存与预取调度」。
24. **`sys.hw.gpu.sm`**：保留 warp=32 时加「NVIDIA 语境；AMD wavefront=64」，并补「Hopper thread block cluster 可将多个 block 协同调度到同一 GPC」——这是 SM 执行模型在 Hopper 后的重要变化。
25. **`sys.hw.measure` 主题描述**：把 "Nsight、CUDA 事件、Roofline 与 MFU" 扩展为 "…以及数据中心电力、散热、可靠性与可复现基准"；把 `sys.hw.measure.energy` 与新增 `measure.power` 的边界写明（前者板卡/请求能耗，后者站点/散热/PUE）。
26. **`sys.hw.accelerators` 主题描述**：从 "围绕 TPU 等专用芯片以及 NVLink/NVSwitch、InfiniBand/RDMA" 扩为 "TPU/Trainium/Trillium/wafer-scale/LPU 等专用与新型加速器，以及 NVLink/NVSwitch/NVL72、InfiniBand/RoCE/Ultra Ethernet、CXL"。
27. **来源年份**：`mlperf-training`、`mlperf-inference`、`nvlink-page`、`cuda-guide` 均建议在下次刷新时改为 2026 并更新 note；`hopper-blog` 保留作历史来源，但不再作为 "current" 依据。
28. **`sys.hw.accelerators.tpu` 中「TPUv4 采用光电路交换机（OCS）实现可重构 3D 环面拓扑**」正确，但建议补「OCS 仅用于部分链路/可重配，不是全部互联」的准确表述（TPUv4 论文细节**待核验**原文后再改）——避免把 OCS 说成唯一互联。

## 2024–2026 前沿文献

说明：年份取 arXiv 首次提交年份；「类型/venue」只写核验到的信息（comment/journal_ref/官方页）；带 * 为重要原始工作。除已列入 `sources.json` 的 `flashattention-3`、`flashinfer` 等外，其余建议新增 source id。

| 重要性 | arXiv id | 准确标题 | 年份 | 类型/venue | 与本方向的关系 | 建议 source id |
|---|---|---|---|---|---|---|
| ★ | 2402.13499 | Benchmarking and Dissecting the Nvidia Hopper GPU Architecture | 2024 | 预印本（cs.AR） | H100 微基准：SM、Tensor Core、TMA、存储层次实测，填补 `gpu` 代际证据 | `hopper-bench-2024` |
| ★* | 2407.08608 | FlashAttention-3: Fast and Accurate Attention with Asynchrony and Low-precision | 2024 | 预印本（已收 `flashattention-3`；会议 venue 待核验） | Hopper 异步/低精度注意力内核 | 已有 `flashattention-3` |
| ★* | 2410.20399 | ThunderKittens: Simple, Fast, and Adorable AI Kernels | 2024 | 预印本（cs.LG） | tile 级 CUDA DSL，面向 Hopper/Blackwell 内核开发 | `thunderkittens-2024` |
| ★* | 2412.19437 | DeepSeek-V3 Technical Report | 2024 | 技术报告（arXiv） | 671B MoE 的 FP8 混合精度训练、MLA；低精度训练与计算通信协同 | `deepseek-v3-2024` |
| ★ | 2411.04330 | Scaling Laws for Precision | 2024 | 预印本（cs.LG） | 精度感知缩放律；低精度训练/推理的质量—成本权衡 | `scaling-laws-precision-2024` |
| ★ | 2501.01005 | FlashInfer: Efficient and Customizable Attention Engine for LLM Inference Serving | 2025 | MLSys 2025（comment 已核） | 推理注意力引擎、块稀疏 KV 布局与 decode 内核 | 已有 `flashinfer` |
| ★* | 2502.10517 | KernelBench: Can LLMs Write Efficient GPU Kernels? | 2025 | 预印本（cs.LG） | LLM 生成 GPU 内核的标准化基准 | `kernelbench-2025` |
| ★ | 2502.14752 | TritonBench: Benchmarking Large Language Model Capabilities for Generating Triton Operators | 2025 | 预印本（cs.CL） | Triton 算子生成基准 | `tritonbench-2025` |
| ★ | 2505.18574 | Autocomp: A Powerful and Portable Code Optimizer for Tensor Accelerators | 2025 | 预印本（cs.PL） | 面向 Tensor 加速器的可移植代码优化（跨加速器） | `autocomp-2025` |
| ★ | 2507.14397 | LIMINAL: Exploring The Frontiers of LLM Decode Performance | 2025 | 预印本（cs.AR） | 自回归 decode 的硬件瓶颈与理论上限建模 | `liminal-2025` |
| ★ | 2502.11089 | Native Sparse Attention: Hardware-Aligned and Natively Trainable Sparse Attention | 2025 | 预印本（cs.CL） | 硬件对齐的稀疏注意力（算法+内核协同） | `nsa-2025` |
| 一般 | 2511.11581 | The Anatomy of a Triton Attention Kernel | 2025 | 预印本（cs.LG） | Triton 注意力内核的跨平台剖析 | `anatomy-triton-attention-2025` |
| ★ | 2503.11901 | Story of Two GPUs: Characterizing the Resilience of Hopper H100 and Ampere A100 GPUs | 2025 | 预印本（cs.DC） | 1056 卡、1170 万 GPU 小时的故障/韧性数据 | `gpu-resilience-2025` |
| ★* | 2601.00227 | FlashInfer-Bench: Building the Virtuous Cycle for AI-driven LLM Systems | 2026 | 预印本（cs.AI） | AI 生成内核与推理系统集成的闭环基准 | `flashinfer-bench-2026` |
| ★* | 2603.05451 | FlashAttention-4: Algorithm and Kernel Pipelining Co-Design for Asymmetric Hardware Scaling | 2026 | 预印本（cs.CL） | Blackwell 代际的注意力算法/内核流水协同设计 | `fa4-2026` |
| 一般 | 2609.04105 | Hardware-Aware FP4 FlashAttention-4 | 2026 | 预印本（cs.LG） | Blackwell FP4 注意力内核的 softmax/依赖瓶颈分析 | `fp4-fa4-2026` |
| ★ | 2603.02731 | Practical FP4 Training for Large-Scale MoE Models on Hopper GPUs | 2026 | 预印本（cs.LG） | Hopper 无原生 FP4 硬件下的 MXFP4 MoE 训练配方 | `fp4-moe-hopper-2026` |
| ★ | 2612.11732 | ResRound: Improving Native NVFP4 Training via Sparse Activation Residuals and Activation-Aware Weight Rounding | 2026 | 预印本（cs.LG） | NVFP4 训练精度改进（激活残差/权重舍入） | `nvfp4-resround-2026` |
| 一般 | 2607.26515 | HiFloat4 Format for End-To-End Reinforcement Learning Post-Training of Large Language Models | 2026 | 预印本（cs.LG） | 端到端 FP4 RL 后训练；低精度格式与 RL 数值 | `hifloat4-rl-2026` |
| ★ | 2604.23466 | Evaluating CUDA Tile for AI Workloads on Hopper and Blackwell GPUs | 2026 | 预印本（cs.LG） | NVIDIA CuTile 块级 Python 抽象的首次独立评测 | `cuda-tile-2026` |
| 一般 | 2603.02298 | CuTe Layout Representation and Algebra | 2026 | 预印本（cs.MS） | CUTLASS/CuTe 布局代数；Tensor Core 数据布局基础 | `cute-2026` |
| ★ | 2610.34907 | When and Why to Use TMA: A Workload-Grounded Characterization of Tensor Memory Acceleration on NVIDIA Hopper GPUs | 2026 | IISCW'26（workshop，comment 已核） | TMA 的适用边界与工作负载刻画 | `tma-characterization-2026` |
| 一般 | 2611.30027 | Faster than FP8 Without FP4 Hardware: 4-bit KV-Cache Decoding on Hopper GPUs | 2026 | 预印本（cs.LG） | Hopper 上 4-bit KV decode 的指令/时钟/SM 限制分析 | `fp4-kv-hopper-2026` |
| ★* | 2612.38337 | KDA: Kernel Design Agents | 2026 | 预印本（cs.AI，NVlabs） | Agent 化内核设计与自我改进闭环 | `kda-2026` |
| ★ | 2608.12629 | CAKE: Compiler-Agent Co-Design for Frontier Kernel Evolution | 2026 | 预印本（cs.LG） | 编译器与 Agent 协同的内核演化 | `cake-2026` |
| 一般 | 2609.30059 | KernelOPT: Dispatch-Aware Agentic Search for GPU Kernel Optimization | 2026 | 预印本（cs.DC） | 面向 Inductor 生成内核的 dispatch-aware agent 搜索 | `kernelopt-2026` |
| 一般 | 2603.21465 | DRTriton: Large-Scale Synthetic Data Driven Reinforcement Learning for Triton Kernel Generation | 2026 | NeurIPS 2026（comment 已核） | RL 训练 Triton 内核生成 | `drtriton-2026` |
| 一般 | 2607.04395 | NKI-Agent: Domain-Specific Fine-Tuning and Agentic Tool Use for Neuron Kernel Generation | 2026 | DL4C @ ICML 2026 Workshop（comment 已核） | 面向 AWS Trainium/Neuron NKI 的内核生成 | `nki-agent-2026` |
| 一般 | 2612.14258 | Revolta: A Multi-ISA Framework for Verifying Machine Learning Kernels | 2026 | 预印本（cs.PL） | 多 ISA 内核验证框架 | `revolta-2026` |
| 一般 | 2612.23724 | VeriTile: Machine-Checked Verification of Triton Kernels with LLM Agents | 2026 | 预印本（cs.AI） | Triton 内核的形式化验证 + LLM Agent | `veritile-2026` |
| 一般 | 2608.00325 | Triton for MTIA: Bridging the Programming Model Gaps for Custom AI Accelerators | 2026 | IEEE Micro（to be published，comment 已核） | 把 Triton 扩展到 Meta MTIA 的编程模型缺口 | `triton-mtia-2026` |
| ★ | 2608.28048 | AI Hardware Accelerators for Large Language Models: Architectures and the Memory Wall | 2026 | 综述（cs.AR） | 覆盖 GPU/TPU/Trainium/Groq/Cerebras/可重构架构的硬件综述 | `ai-hw-survey-2026` |
| 一般 | 2603.10031 | Architecture-Aware LLM Inference Optimization on AMD Instinct GPUs: A Comprehensive Benchmark and Deployment Study | 2026 | 技术报告（cs.AR） | AMD MI325X 上 235B–1T 模型推理基准 | `amd-mi325x-2026` |
| ★ | 2405.07518 | SambaNova SN40L: Scaling the AI Memory Wall with Dataflow and Composition of Experts | 2024 | MICRO 2024（comment 已核） | 数据流 + 组合专家架构；新型加速器代表 | `sambanova-sn40l-2024` |
| 一般 | 2608.13757 | A Barrier-Free Synchronization Algorithm for Multi-Engine AI Accelerators | 2026 | CGO 2027（comment 已核） | Trainium 多引擎编译/同步 | `trainium-barrier-2026` |
| 一般 | 2407.07850 | Harnessing Integrated CPU-GPU System Memory for HPC: a first look into Grace Hopper | 2024 | ICPP 2024（comment 已核） | Grace Hopper 统一 CPU-GPU 页表与系统内存 | `grace-hopper-2024` |
| ★ | 2609.29707 | Where Does the Energy Go? Profiling LLM Agent Inference on Blackwell GPUs | 2026 | 预印本（cs.DC） | Agent 推理的 CPU+GPU 全系统能耗剖析 | `energy-agent-blackwell-2026` |
| ★ | 2612.35957 | When Power Is the Limit: Power-Aware Planning for LLM Training and Serving on AMD Instinct GPUs | 2026 | 预印本（cs.AI） | 功耗封顶下的训练/服务容量规划 | `power-limit-amd-2026` |
| 一般 | 2606.23969 | The Serialized Bridge: Understanding and Recovering LLM Serving Performance under Blackwell GPU Confidential Computing | 2026 | 预印本（cs.DC） | Blackwell 机密计算下 LLM 服务性能 | `blackwell-confidential-2026` |
| 一般 | 2611.32954 | LoomKV: Lossless KV Cache Compression from GPU Memory to SSD for LLM Serving | 2026 | 预印本（cs.AI） | GPU→DRAM→SSD 的 KV 分层 offload | `loomkv-2026` |
| 一般 | 2604.12891 | TCL: Enabling Fast and Efficient Cross-Hardware Tensor Program Optimization via Continual Learning | 2026 | 预印本（cs.LG） | 跨硬件 tensor program 自动调优 | `tcl-2026` |
| 一般 | 2612.32670 | Multi-Agent Reinforcement Learning for MLIR Compiler Optimization | 2026 | 预印本（cs.LG） | MLIR pass 优化的多 Agent RL | `mlir-marl-2026` |
| 一般 | 2409.03992 | Confidential Computing on NVIDIA Hopper GPUs: A Performance Benchmark Study | 2024 | 预印本（cs.DC） | Hopper TEE 对 LLM 推理的性能影响 | `confidential-hopper-2024` |

> 说明：`2407.08608` 在 `sources.json` 中记为 arXiv 预印本；本次未在 abs 页抓到会议 comment，故不写 NeurIPS。类似地，仅依据 arXiv comment 写入 venue 的条目已在上表标注。

## 建议新增来源

### 来自 arXiv（建议写入 `sources.json`）

| id | arxiv | venue | type | note |
|---|---|---|---|---|
| `hopper-bench-2024` | 2402.13499 | arXiv | paper | Hopper 微基准与架构剖析 |
| `thunderkittens-2024` | 2410.20399 | arXiv | paper | tile 级 CUDA DSL 与 AI 内核 |
| `deepseek-v3-2024` | 2412.19437 | arXiv technical report | report | 671B MoE、MLA 与 FP8 混合精度训练 |
| `scaling-laws-precision-2024` | 2411.04330 | arXiv | paper | 精度感知缩放律 |
| `kernelbench-2025` | 2502.10517 | arXiv | paper | LLM 生成 GPU 内核基准 |
| `tritonbench-2025` | 2502.14752 | arXiv | paper | Triton 算子生成基准 |
| `autocomp-2025` | 2505.18574 | arXiv | paper | 跨 Tensor 加速器代码优化 |
| `liminal-2025` | 2507.14397 | arXiv | paper | LLM decode 硬件上限建模 |
| `nsa-2025` | 2502.11089 | arXiv | paper | 硬件对齐的稀疏注意力 |
| `anatomy-triton-attention-2025` | 2511.11581 | arXiv | paper | Triton 注意力内核剖析 |
| `gpu-resilience-2025` | 2503.11901 | arXiv | paper | H100/A100 集群故障与韧性 |
| `flashinfer-bench-2026` | 2601.00227 | arXiv | paper | AI 内核与推理系统闭环基准 |
| `fa4-2026` | 2603.05451 | arXiv | paper | FlashAttention-4（Blackwell 协同设计） |
| `fp4-fa4-2026` | 2609.04105 | arXiv | paper | Blackwell FP4 FlashAttention-4 |
| `fp4-moe-hopper-2026` | 2603.02731 | arXiv | paper | Hopper MXFP4 MoE 训练 |
| `nvfp4-resround-2026` | 2612.11732 | arXiv | paper | NVFP4 训练精度改进 |
| `hifloat4-rl-2026` | 2607.26515 | arXiv | paper | FP4 RL 后训练 |
| `cuda-tile-2026` | 2604.23466 | arXiv | paper | CUDA Tile 独立评测 |
| `cute-2026` | 2603.02298 | arXiv | paper | CuTe 布局表示与代数 |
| `tma-characterization-2026` | 2610.34907 | IISCW 2026 (workshop) | paper | TMA 工作负载刻画 |
| `fp4-kv-hopper-2026` | 2611.30027 | arXiv | paper | Hopper 4-bit KV decode |
| `kda-2026` | 2612.38337 | arXiv | paper | Kernel Design Agents |
| `cake-2026` | 2608.12629 | arXiv | paper | Compiler-Agent 协同内核演化 |
| `kernelopt-2026` | 2609.30059 | arXiv | paper | Dispatch-aware agentic kernel 优化 |
| `drtriton-2026` | 2603.21465 | NeurIPS 2026 | paper | RL 训练 Triton 生成 |
| `nki-agent-2026` | 2607.04395 | DL4C @ ICML 2026 | paper | NKI/Neuron 内核生成 |
| `revolta-2026` | 2612.14258 | arXiv | paper | 多 ISA 内核验证 |
| `veritile-2026` | 2612.23724 | arXiv | paper | Triton 内核机器校验验证 |
| `triton-mtia-2026` | 2608.00325 | IEEE Micro (to appear) | paper | Triton 支持 MTIA 加速器 |
| `ai-hw-survey-2026` | 2608.28048 | arXiv | survey | LLM 加速器谱系与内存墙综述 |
| `amd-mi325x-2026` | 2603.10031 | arXiv technical report | report | AMD MI325X LLM 推理基准 |
| `sambanova-sn40l-2024` | 2405.07518 | MICRO 2024 | paper | 数据流 + 组合专家加速器 |
| `trainium-barrier-2026` | 2608.13757 | CGO 2027 | paper | Trainium 多引擎同步 |
| `grace-hopper-2024` | 2407.07850 | ICPP 2024 | paper | Grace Hopper 统一内存 |
| `energy-agent-blackwell-2026` | 2609.29707 | arXiv | paper | Agent 推理全系统能耗 |
| `power-limit-amd-2026` | 2612.35957 | arXiv | paper | 功耗封顶规划 |
| `blackwell-confidential-2026` | 2606.23969 | arXiv | paper | Blackwell 机密计算服务性能 |
| `loomkv-2026` | 2611.32954 | arXiv | paper | KV cache 到 SSD 的分层 |
| `tcl-2026` | 2604.12891 | arXiv | paper | 跨硬件 tensor 程序持续学习调优 |
| `mlir-marl-2026` | 2612.32670 | arXiv | paper | MLIR 编译器优化的多 Agent RL |
| `confidential-hopper-2024` | 2409.03992 | arXiv | paper | Hopper 机密计算基准 |

### 非 arXiv（官方文档/规范/课程）

| id | title | authors/org | year | type | url | note |
|---|---|---|---|---|---|---|
| `blackwell-blog` | NVIDIA Blackwell Architecture | NVIDIA | 2026（页面当前） | blog/docs | https://www.nvidia.com/en-us/data-center/technologies/blackwell-architecture/ | 官方架构页：FP4/Transformer Engine、Blackwell Ultra、GB200 NVL72；已抓取 |
| `blackwell-tuning-guide` | NVIDIA Blackwell Tuning Guide | NVIDIA | 2026（v13.5） | docs | https://docs.nvidia.com/cuda/blackwell-tuning-guide/index.html | 官方调优指南；已抓取 |
| `hopper-tuning-guide` | NVIDIA Hopper Tuning Guide | NVIDIA | 2026（v13.5） | docs | https://docs.nvidia.com/cuda/hopper-tuning-guide/index.html | TMA、thread block cluster、HBM3、L2；已抓取 |
| `ptx-isa` | NVIDIA PTX ISA | NVIDIA | 2026 | docs | https://docs.nvidia.com/cuda/parallel-thread-execution/index.html | tcgen05、Tensor Memory、`mxf8f6f4`/`mxf4`/`mxf4nvf4`；已抓取 |
| `h200-page` | NVIDIA H200 Tensor Core GPU | NVIDIA | 2026（页面当前） | docs | https://www.nvidia.com/en-us/data-center/h200/ | 141GB HBM3e、4.8 TB/s、最高 700W TDP；已抓取 |
| `dgx-b200-page` | NVIDIA DGX B200 | NVIDIA | 2026（页面当前） | docs | https://www.nvidia.com/en-us/data-center/dgx-b200/ | 8×B200、1,440GB、64TB/s HBM3e、约 14.3kW；已抓取 |
| `trainium-page` | AWS Trainium | AWS | 2026（页面当前） | docs | https://aws.amazon.com/machine-learning/trainium/ | Trainium2/3/4 公开规格与 Neuron；已抓取 |
| `uec-spec` | Ultra Ethernet Consortium Specification (1.0/1.1) | UEC | 2025–2026 | standard | https://ultraethernet.org/ | 官网确认 1.0/1.1 规范；已抓取 |
| `gpudirect-storage-docs` | NVIDIA GPUDirect Storage Overview Guide | NVIDIA | 2026（v1.20） | docs | https://docs.nvidia.com/gpudirect-storage/overview-guide/index.html | GPU↔存储 DMA 直通、避免 bounce buffer；已抓取 |
| `cxl-consortium` | Compute Express Link (CXL) Consortium | CXL Consortium | 2026 | standard | https://computeexpresslink.org/ | CXL 规范官网；已抓取 |
| `ironwood-blog` | Ironwood: The first Google TPU for the age of inference | Google | 2025 | blog | https://blog.google/products/google-cloud/ironwood-tpu-age-of-inference/ | 已抓取（HTTP 200）；具体规格需再从正文核验 |
| `cs336-2026` | Stanford CS336: Language Modeling from Scratch (Spring 2026) | Stanford | 2026 | course | https://cs336.stanford.edu/ | 课程含 FLOPs/内存预算、GPU/TPU、kernel、并行训练；已抓取 |
| `cs149-2025` | Stanford CS149: Parallel Computing (Fall 2025) | Stanford | 2025 | course | https://cs149.stanford.edu/ | GPU 架构、CUDA、DNN 加速、数据中心映射；已抓取 |
| `mlperf-power` | MLPerf Power Benchmark | MLCommons | 2026 | standard | https://mlcommons.org/benchmarks/power/ | 页面返回 403，未抓取成功，**待核验** |
| `mxfp4-spec` | OCP Microscaling Formats (MX) Specification v1.0 | Open Compute Project | 2023 | standard | https://www.opencompute.org/documents/ocp-microscaling-formats-mx-v1-0-spec-final-pdf | 页面返回 403，**待核验** |
| `tpu-trillium-blog` | Trillium (TPU v6e) 官方博客 | Google | 2024 | blog | URL 未确认（原猜测 URL 返回 404） | **待核验**，未写入 URL |
| `iea-energy-ai` | IEA Energy and AI 报告 | IEA | 2025 | report | 未抓取 | 数据中心电力/碳排权威来源，**待核验** |
| `nvfp4-blog` | NVIDIA NVFP4 技术博客 | NVIDIA | 2025 | blog | 见 `blackwell-blog` 中的链接；独立 URL 未核 | **待核验**；可先引用 `blackwell-blog` |

## 六维建议

> 注：`systems.json` 当前已有一版 `outcomes`/`frontier`（分支 3+3，各主题 3 条 outcomes + 2–3 条 frontier）。以下为在其基础上的**增量/改写建议**，不重复已有字段；若采纳新主题，直接按同样 schema 写入。

### 分支级 outcomes（建议替换/增强）

1. **capability**：硬件代际与规格建模
   **standard**：能按代际说明 GPU（Ampere→Hopper→Blackwell→Vera Rubin）的 SM/Tensor Core/TMEM/TMA/HBM/NVLink 变化，区分 NVLink 4/5/6 的 900/1,800/3,000 GB/s 与 NVL72 域，并说明 dense/sparse、FP16/FP8/FP4 口径。
2. **capability**：瓶颈归因与量化估算
   **standard**：能用算术强度与 Roofline 判断算子受算力/带宽/容量限制，手算训练/解码的 FLOPs、HBM 流量、KV 占用与跨卡通信下界，并区分 MFU、带宽利用率与每 token 能耗。
3. **capability**：硬件—软件协同与证据判断
   **standard**：能比较 GPU/TPU/Trainium/wafer-scale/LPU、NVLink/IB/UEC、手写内核/编译器/agent 生成内核的适用条件，识别规格口径、基准版本与数值精度带来的不可比性。

### 分支级 frontier（建议新增/改写）

1. **title**：Blackwell/Blackwell Ultra 与 FP4/块缩放精度体系（2025–2026）
   **kind**：官方文档/预印本
   **summary**：5 代 Tensor Core（`tcgen05`/TMEM/2-CTA）、TMA/WGMMA 异步流水、FP8→FP4（MXFP4/NVFP4）与 2 代 Transformer Engine 把吞吐继续推高，同时把数值稳定性、内核复杂度和功耗约束推向前台。
   **sources**：`blackwell-blog`、`blackwell-tuning-guide`、`ptx-isa`、`deepseek-v3-2024`、`scaling-laws-precision-2024`、`fa4-2026`。
2. **title**：机架级 scale-up 与新型互联（2024–2026）
   **kind**：官方文档/规范
   **summary**：NVLink 5 把域扩展到 NVL72（72 GPU、聚合 130 TB/s），NVLink 6 进一步到 3,000 GB/s/GPU（preliminary）；UEC 1.0/1.1 推动开放以太网互联，Trainium/Trillium/wafer-scale 等专用路线并行发展。
   **sources**：`nvlink-page`、`uec-spec`、`trainium-page`、`ai-hw-survey-2026`、`dgx-b200-page`。
3. **title**：自动化内核生成、验证与 agentic 编译（2025–2026）
   **kind**：预印本/会议
   **summary**：KernelBench/TritonBench/FlashInfer-Bench 建立评测，KDA/CAKE/KernelOPT/DRTriton/NKI-Agent 探索 agent 化内核优化，Revolta/VeriTile 处理正确性契约；编译器与 agent 从割裂走向协同。
   **sources**：`kernelbench-2025`、`tritonbench-2025`、`flashinfer-bench-2026`、`kda-2026`、`cake-2026`、`revolta-2026`、`triton-mtia-2026`。

### 主题级 outcomes（新增/改写建议）

| 主题 | 建议 outcomes（capability / standard） |
|---|---|
| `sys.hw.gpu` | ① 代际执行模型：能解释 TMA/WGMMA/tcgen05/TMEM、thread block cluster 与 warp specialization 如何改变内核流水；② 带宽/容量建模：能按 HBM3e/4、L2、SMEM 容量与带宽估算 decode 与训练算子的内存墙位置；③ 精度-吞吐口径：能区分 FP16/BF16/FP8/FP6/FP4、dense/sparse 的峰值与真实利用率。 |
| `sys.hw.accelerators` | ① 加速器谱系：能比较 TPU/Trainium/Trillium/Ironwood、Groq LPU、Cerebras wafer-scale、SambaNova SN40L 与 GPU 的数据通路/编程模型/精度；② scale-up 域：能计算 NVLink 4/5/6 与 NVL72 的带宽/域大小对 TP/EP/DP 放置的约束；③ 网络协议：能区分 IB/RoCE/UEC 与 GPUDirect RDMA/Storage、CXL 的层级与适用条件。 |
| `sys.hw.kernels` | ① 现代内核流水：能写出 TMA+WGMMA/tcgen05 的 warp-specialized 伪代码并估算流水深度/寄存器/共享内存；② decode 内核：能设计/选择 paged-KV、split-KV、GQA/MLA 的 decode 内核并估算 KV 流量；③ 生成与验证边界：能判断 CUDA Graph、融合、低精度与 agent 生成内核的正确性/性能边界。 |
| `sys.hw.compilers` | ① 代码生成：能解释 Inductor/Triton 从 IR 到 Triton/CUDA 内核的下降与 autotune 参数；② 捕获与缓存：能说明 Dynamo guard、动态形状、编译缓存与 CUDA Graph 捕获的代价与边界；③ 跨硬件编译：能比较 XLA/Pallas、TVM Unity/Relax、Triton/NKI 的抽象层与硬件覆盖。 |
| `sys.hw.measure` | ① 全系统度量：能把时间线拆到内核/TMA/通信/数据搬运/CUDA Graph 开销并对应到硬件指标；② 基准与版本：能按 MLPerf 规则与版本（v6.1）解释结果口径并设计可复现对比；③ 电力/可靠性：能按板卡/整机/机架/PUE 口径报告能耗，并解释降频、故障与 TEE 对有效算力的影响。 |
| `sys.hw.storage` | ① 直通与分层：能解释 GPUDirect Storage、CXL、NVMe KV offload 的路径、带宽/延迟与 CPU 占用；② 数据供给：能为 LLM 语料设计分片/流式/packing 管线并判断 GPU 空转风险；③ 检查点与一致性：能设计本地 NVMe→对象存储的异步检查点与恢复策略。 |

### 主题级 frontier（新增/改写建议）

| 主题 | 建议 frontier（title / year / kind / summary / sources） |
|---|---|
| `sys.hw.gpu` | **Hopper→Blackwell 异步执行与低精度**（2025–2026，官方文档/预印本）：TMA、WGMMA→tcgen05/TMEM、2-CTA MMA、FP8→NVFP4 使内核逼近峰值，也提高编程与数值门槛。sources：`blackwell-blog`、`blackwell-tuning-guide`、`ptx-isa`、`tma-characterization-2026`、`hopper-bench-2024`。 |
| `sys.hw.accelerators` | **机架级 scale-up 与开放以太网**（2025–2026，官方文档/规范）：NVL72 把 72 GPU 连成单域（130 TB/s，5 代；216 TB/s，6 代 preliminary），UEC 1.0/1.1 与 Trainium/Trillium 形成多路线。sources：`nvlink-page`、`uec-spec`、`trainium-page`、`ironwood-blog`、`ai-hw-survey-2026`。 |
| `sys.hw.kernels` | **FA-4 与 Blackwell 内核流水**（2026，预印本）：FA-4 针对 Tensor Core 与 softmax 非对称扩展做算法/流水协同设计；CUDA Tile、CuTe、ThunderKittens 推动 tile 抽象；FP4 KV/attention 进入内核层。sources：`fa4-2026`、`fp4-fa4-2026`、`cuda-tile-2026`、`cute-2026`、`thunderkittens-2024`、`fp4-kv-hopper-2026`。 |
| `sys.hw.compilers` | **编译器—Agent 协同与自动调优**（2025–2026，预印本）：Inductor/Triton 代码生成 + 持续学习调优（TCL）+ LLM agent 闭环（CAKE/KDA/KernelOPT）；验证成为生成内核的必经环节。sources：`pytorch-compiler-docs`、`triton-docs`、`anatomy-triton-attention-2025`、`tcl-2026`、`autocomp-2025`、`cake-2026`、`veritile-2026`。 |
| `sys.hw.measure` | **功耗封顶、数据中心电力与可靠性**（2026，预印本/报告）：H100/A100 大规模故障统计、Blackwell Agent 全系统能耗、AMD power-cap 规划与 DGX B200 ~14.3kW 机架功率，推动「每 token 能耗 + PUE + 可用性」联合度量。sources：`gpu-resilience-2025`、`energy-agent-blackwell-2026`、`power-limit-amd-2026`、`dgx-b200-page`、`h200-page`。 |
| `sys.hw.storage` | **GPUDirect Storage、CXL 与 KV/SSD 分层**（2024–2026，官方文档/预印本）：GDS 打通 GPU↔NVMe 直通，CXL 内存池与 Grace Hopper 统一页表扩展容量层，LoomKV 把 KV cache 扩到 SSD；分层命中率与预取成为新指标。sources：`gpudirect-storage-docs`、`cxl-consortium`、`grace-hopper-2024`、`loomkv-2026`、`zero-infinity`。 |

### 需要改写的 storyline 阶段/threads

`src/data/knowledge/storylines.json` 的 `story.sys.hw`（"从单核访存到万卡互联：AI 计算系统演进主线"）建议：

- **「当前主流」**：把 "H100/H200 级 GPU 集群配 NVLink 与 rail-optimized InfiniBand" 改为 "Hopper（H100/H200）与 Blackwell（B200/GB200 NVL72）并存；NVLink 5 将机内域扩至 72 卡，训练集群采用 rail-optimized InfiniBand/UEC 探索；FlashAttention-3/4、Triton/Inductor 与 CUDA Graph 成为默认组合；FP8 主流、FP4 进入训练试点"。
- **「前沿探索」**：补 "FP4/NVFP4/MX 块缩放训练（DeepSeek-V3→FP4 MoE/NVFP4）、FA-4 与 Blackwell 异步流水、LLM/Agent 生成与验证内核、UEC/CXL、Trainium/Trillium/wafer-scale/LPU、HBM4 与液冷/功耗封顶"；删去或弱化 "CXL 与近存层级存储" 的笼统表述，改为具体 GPUDirect Storage/CXL/SSD KV 分层。
- **「方法分化」**：补一条 "scale-up 机架域（NVLink/NVSwitch/NVL72）vs scale-out 网络（IB/RoCE/UEC）"；把 "通用 GPU vs 专用加速器" 扩为 "GPU vs TPU/Trainium/wafer-scale/LPU"。
- **「技术突破」**：补 TMA/WGMMA/tcgen05 与 Hopper/Blackwell 异步执行，以及 CUDA Graph/编译器代码生成（不只是 FlashAttention）。
- **「开放问题」**：补 "FP4/低精度训练的精度—吞吐—可复现契约如何验证"、"agent 生成内核的正确性/验证与真实负载泛化"、"功耗封顶与液冷约束下的容量规划"，保留原有 MFU/TCO/能耗问题。
- **threads**：
  1. 现有 "并行路线：通用 GPU 与专用加速器" 改写为 "通用 GPU vs 专用/新型加速器（TPU、Trainium/Trillium、wafer-scale、LPU）"；nodes 增加 `sys.hw.accelerators` 新增单元对应主题。
  2. 现有 "并行路线：手写内核 vs 编译器生成" 改写为 "手写内核 vs 编译器/DSL 生成 vs LLM Agent 生成"；nodes 补 `sys.hw.autokernel`、`sys.hw.compilers.codegen`。
  3. 现有 "并行路线：计算优化 vs 访存与数据供给优化" 保留，补 `sys.hw.storage.gds`、`sys.hw.storage.cxl`、`sys.hw.measure.power`。
  4. **新增** "并行路线：scale-up 机架域 vs scale-out 网络"：summary 描述 NVL72 单域与多平面 IB/UEC 的带宽/延迟/故障域取舍；nodes 用 `sys.hw.accelerators.nvlink`、`sys.hw.accelerators.topology`、`sys.hw.accelerators.rdma`、`sys.train.communication`。
  5. **新增** "并行路线：高吞吐低精度 vs 数值保守回退"：summary 描述 FP8/FP4 与 BF16/FP32 回退在训练稳定性、可复现与硬件收益间的张力；nodes 用 `sys.hw.precision`、`sys.hw.gpu.tensorcore`、`sys.hw.measure`。

## 参考课程与权威资料

### 课程

- **Stanford CS336: Language Modeling from Scratch（Spring 2026）** — https://cs336.stanford.edu/ （已抓取；课程含 FLOPs/显存/算术强度资源核算、GPU/TPU、kernel、并行训练与 scaling；适合作为 sys.hw 的系统视角入口）。
- **Stanford CS149: Parallel Computing（Fall 2025）** — https://cs149.stanford.edu/ （已抓取；覆盖 GPU 架构与 CUDA、数据并行、DNN 加速、硬件专用化与数据中心映射）。
- **MIT 6.172: Performance Engineering of Software Systems** — 已在 `sources.json`（`mit-6172`）；缓存、并行与性能工程方法。
- **CS336 Spring 2024/2025 讲义与作业**（GitHub `stanford-cs336/spring2024-lectures`，已抓取 200）可作为历史版本对照。

### 教材

- **Programming Massively Parallel Processors (PMPP), 4th ed.** — David Kirk, Wen-mei Hwu 等，2022；GPU 架构、CUDA、性能模型与并行模式经典教材（出版社页面本次未抓取，**待核验**具体版次/URL）。
- **Computer Architecture: A Quantitative Approach** — Hennessy & Patterson；存储层次、Roofline 与加速器（已有 `roofline-2009` 可配对）。

### 官方文档与规范（均已抓取，除标注外）

- NVIDIA CUDA C++ Programming Guide（已有 `cuda-guide`；含 CUDA Graphs 章节）— https://docs.nvidia.com/cuda/cuda-c-programming-guide/index.html
- NVIDIA Hopper Tuning Guide — https://docs.nvidia.com/cuda/hopper-tuning-guide/index.html
- NVIDIA Blackwell Tuning Guide — https://docs.nvidia.com/cuda/blackwell-tuning-guide/index.html
- NVIDIA PTX ISA（tcgen05、TMEM、块缩放格式）— https://docs.nvidia.com/cuda/parallel-thread-execution/index.html
- NVIDIA Blackwell Architecture — https://www.nvidia.com/en-us/data-center/technologies/blackwell-architecture/
- NVIDIA NVLink — https://www.nvidia.com/en-us/data-center/nvlink/ （已有 `nvlink-page`，建议刷新年份）
- NVIDIA H200 — https://www.nvidia.com/en-us/data-center/h200/
- NVIDIA DGX B200 — https://www.nvidia.com/en-us/data-center/dgx-b200/
- NVIDIA GPUDirect Storage Overview Guide — https://docs.nvidia.com/gpudirect-storage/overview-guide/index.html
- AWS Trainium — https://aws.amazon.com/machine-learning/trainium/
- Ultra Ethernet Consortium — https://ultraethernet.org/
- CXL Consortium — https://computeexpresslink.org/
- MLCommons MLPerf Training — https://mlcommons.org/benchmarks/training/ （已有 `mlperf-training`；当前页面为 v6.1）
- MLCommons MLPerf Inference: Datacenter — https://mlcommons.org/benchmarks/inference-datacenter/ （已有 `mlperf-inference`）
- Google Ironwood 博客 — https://blog.google/products/google-cloud/ironwood-tpu-age-of-inference/ （已抓取 200；具体规格需从正文再核）
- Triton docs — 已有 `triton-docs`；PyTorch torch.compile docs — 已有 `pytorch-compiler-docs`；JAX docs — 已有 `jax-docs`
- MLPerf Power — https://mlcommons.org/benchmarks/power/ （403，待核验）
- OCP MX 规范 — URL 见来源表（403，待核验）

## 检索关键词与验证记录

- **`scripts/arxiv.py search` 实际执行（成功）**：
  `ti:"FlashAttention-4"`、`ti:"FlashAttention-3"`、`abs:"Blackwell" AND abs:"attention"`、`abs:"FP4" AND abs:"training"`、`abs:"MXFP4"`、`ti:"Hopper" AND ti:"GPU"`、`ti:"Blackwell" AND ti:"GPU"`、`abs:"HBM3e" OR abs:"HBM4"`、`abs:"Trainium"`、`abs:"Trillium" AND abs:"TPU"`、`ti:"ThunderKittens"`、`abs:"CUTLASS"`、`ti:"FlashInfer"`、`ti:"decode attention"`、`abs:"attention kernel" AND abs:"LLM"`、`abs:"torch.compile" AND abs:"Inductor"`、`ti:"Triton" AND abs:"compiler"`、`abs:"kernel generation" AND abs:"LLM"`、`abs:"GPU kernel" AND abs:"LLM" AND abs:"agent"`、`abs:"auto-tuning" AND abs:"GPU"`，以及 date 排序的 `Blackwell GPU architecture`、`Hopper tensor core TMA WGMMA`（后两者噪声大，仅作时间线扫描）。
- **因 429 未完成的检索**：`abs:"NVLink" AND abs:"NVSwitch"`、`abs:"Ultra Ethernet"`、`abs:"GPUDirect Storage"`、`abs:"CXL" AND abs:"LLM"`、`abs:"wafer-scale" AND abs:"LLM"`（均返回 429；关于互联/存储的结论改用官方页面与已有检索结果核验）。
- **arXiv HTML 搜索测试**：`https://arxiv.org/search/?query=NVLink&searchtype=all&order=-announced_date_first&size=25` 用 curl 成功返回并解析 3 条结果（含 `2612.28874 DIC` 等），随后重试受站点限流未继续。
- **`scripts/arxiv.py ids` 核验**：两批共请求 50+ id，**40 个可见返回与预期一致**（覆盖上表全部 2026 年条目与 2024–2025 关键条目）；`2006.06829` 实际为无关论文（fMRI），已从候选中剔除。`sources.json` 已有 34 个绑定来源沿用其 `verified: 2026-12-23` 记录，本次未重复逐条核验。
- **官方页面抓取结果**：NVIDIA Blackwell 架构页 200（303,887 B）、Hopper/Blackwell Tuning Guide 200、PTX ISA 200（约 3.96 MB）、H200 200（286,332 B）、DGX B200 200（294,593 B）、NVLink 200（277,517 B，含 NVLink 4/5/6 规格）、GPUDirect Storage 200、AWS Trainium 200、UEC 200、CXL 200、MLPerf Training 200、CS336 200、CS149 200、Ironwood 博客 200；MLPerf Power 403、OCP MX 403、Google Trillium 博客 404（均标「待核验」）。

# 写作简报 · 低精度数值格式与训练数值

- 主题 ID：`sys.hw.precision`
- 所属方向：`sys.hw` · AI 计算与硬件基础
- 主题页文件：`src/content/handbook/systems/hw/precision.md`
- 单元目录：`src/content/handbook/systems/hw/precision/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：sys.hw.gpu
- 相关主题：sys.hw.kernels, sys.train.memory, sys.inf.quant, sys.hw.autokernel
- 方向调研笔记：`docs/systems-theory/research/sys.hw.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

从 FP32/FP16/BF16/TF32 到 FP8 E4M3/E5M2、FP6/FP4（E2M1）与 OCP Microscaling（MX）/NVFP4 块缩放格式，理解低精度如何映射到 Tensor Core 吞吐、HBM 容量与数值误差；覆盖 FP8/FP4 训练配方、缩放策略、误差传播与精度感知缩放律，并与推理侧的量化方法划清边界。

## 本模块知识单元（按顺序写独立文件）

### 1. 数值格式、舍入与硬件支持（`sys.hw.precision.formats`）
- 文件：`src/content/handbook/systems/hw/precision/formats.md`
- order：1
- 摘要：比较 FP32/FP16/BF16/TF32、FP8 E4M3/E5M2、FP6 与 FP4（E2M1）的位宽、指数/尾数分配、动态范围与累加精度；说明 Tensor Core 对格式、块缩放（MX/NVFP4）与稠密/稀疏口径的支持，以及舍入、溢出与下溢对训练的影响。
- 必须覆盖的要点：
  - FP32/FP16/BF16/TF32/FP8(E4M3,E5M2)/FP4(E2M1) 的位宽、指数与尾数分配及动态范围—分辨率取舍
  - 块缩放与微缩放：OCP MX 的共享指数与固定块大小、NVFP4 的微张量缩放与二级缩放
  - Tensor Core 的格式支持与累加精度（FP16/BF16/FP8/FP4、FP32 累加）及稠密/稀疏峰值口径
  - 舍入模式（RN、RZ、随机舍入）、溢出/下溢与异常值对梯度与权重的影响
  - 如何按 GPU 代际与 PTX 指令判断某种低精度格式是否有原生硬件支持
- 绑定来源 ID：fp8-formats、blackwell-blog、ptx-isa、hopper-blog、cuda-guide

### 2. FP8/FP4 训练配方与工程实现（`sys.hw.precision.training`）
- 文件：`src/content/handbook/systems/hw/precision/training.md`
- order：2
- 摘要：讲 FP8 训练的主权重、延迟缩放与块级缩放、前向/反向格式选择、高精度累加与通信精度，以及 DeepSeek-V3、FP8-LM 的工程配方；介绍 FP4 训练（Quartet、MXFP4 MoE、NVFP4 残差/舍入）的 2025–2026 探索与回退边界。
- 必须覆盖的要点：
  - FP8 训练并非单一方言：per-tensor/per-block 缩放、延迟缩放与 amax 历史、E4M3 前向与 E5M2 反向等格式选择
  - 主权重、梯度、优化器状态与累加器保持 BF16/FP32 的必要性，以及显存与通信的字节预算
  - DeepSeek-V3 的 FP8 混合精度训练与 FP8-LM 的缩放/延迟缩放实践，及它们依赖的硬件与内核条件
  - FP4 训练路线：Quartet 的缩放与量化选择、Hopper 上的 MXFP4 MoE 配方、NVFP4 的残差与舍入改进
  - 什么时候必须回退到 BF16/FP32，如何用 loss/梯度监控与可复现实验决定切换
- 绑定来源 ID：deepseek-v3-2024、fp8-lm-2023、fp8-formats、fp4-moe-hopper-2026、quartet-fp4-2025、nvfp4-resround-2026、hifloat4-rl-2026、fp4-rl-moe-2026

### 3. 块缩放数值稳定性与验证（`sys.hw.precision.numerics`）
- 文件：`src/content/handbook/systems/hw/precision/numerics.md`
- order：3
- 摘要：分析块缩放 GEMM/attention 的误差传播、离群值、随机舍入、Hadamard 旋转、按层/按张量敏感性分析与可复现评测；说明为什么 loss 曲线不足以发现长尾退化，以及数值验证的指标与契约。
- 必须覆盖的要点：
  - 量化/块缩放误差如何在矩阵乘、attention 与优化器更新中传播，累加精度为何关键
  - 离群值与异常通道的处理：分块、平滑、Hadamard 旋转与激活残差
  - 随机舍入与确定性舍入对无偏性、可复现性与训练稳定性的取舍
  - 长尾/罕见知识退化：loss 曲线看不出的能力变化需要哪些评测（事实召回、长上下文、生成质量）
  - 数值验证契约：误差界、逐层敏感度、随机种子、跨硬件一致性与回退阈值
- 绑定来源 ID：precision-scaling-2024、fp4-rare-facts-2026、nvfp4-resround-2026、fp4-memory-traffic-2026

### 4. 精度感知缩放律与成本权衡（`sys.hw.precision.scaling`）
- 文件：`src/content/handbook/systems/hw/precision/scaling.md`
- order：4
- 摘要：从 Scaling Laws for Precision 出发，解释有效参数量与精度—数据—参数的最优配置，结合 HBM 流量、吞吐与能耗计算低精度收益；说明何时 FP8/FP4 值得、何时 BF16/FP32 回退更优，以及如何做实验与报告。
- 必须覆盖的要点：
  - 精度感知缩放律：低精度等效于减少有效参数量，与数据量/模型规模联合最优化
  - 低精度的收益来源：Tensor Core 吞吐、权重/激活/KV 字节、通信流量与能耗，需逐项核算
  - 精度—质量—成本前沿：在不同模型规模与 token 预算下比较 BF16/FP8/FP4 的总训练成本
  - 训练与推理精度不必一致：训练用 FP8、推理用 FP4/INT4 等组合的误差与一致性风险
  - 报告规范：注明格式、缩放粒度、硬件代际、精度口径与失败回退，避免跨设置横比
- 绑定来源 ID：precision-scaling-2024、deepseek-v3-2024、fp4-memory-traffic-2026、quartet-fp4-2025、energy-agent-blackwell-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `fp8-formats` · paper · 2022 · FP8 Formats for Deep Learning — Micikevicius et al.；技术报告/预印本；E4M3 与 E5M2 格式定义与缩放 https://arxiv.org/abs/2209.05433
- `deepseek-v3-2024` · report · 2024 · DeepSeek-V3 Technical Report — DeepSeek-AI；技术报告（预印本）；671B 总参/37B 激活 MoE、无辅助损失负载均衡、多 token 预测 https://arxiv.org/abs/2412.19437
- `precision-scaling-2024` · paper · 2024 · Scaling Laws for Precision — Kumar et al.；预印本；量化精度对训练与推理缩放律的影响 https://arxiv.org/abs/2411.04330
- `blackwell-blog` · blog · 2026 · NVIDIA Blackwell Architecture — NVIDIA；官方架构页：Blackwell/Blackwell Ultra、FP4、Transformer Engine、GB200 NVL72 https://www.nvidia.com/en-us/data-center/technologies/blackwell-architecture/
- `ptx-isa` · docs · 2026 · NVIDIA PTX ISA — NVIDIA；PTX ISA 9.5：tcgen05、Tensor Memory、mxf8f6f4/mxf4/mxf4nvf4 指令 https://docs.nvidia.com/cuda/parallel-thread-execution/index.html
- `fp4-moe-hopper-2026` · paper · 2026 · Practical FP4 Training for Large-Scale MoE Models on Hopper GPUs — Wuyue Zhang, Chongdong Huang, Chunbo You et al.；在 Hopper 上训练大规模 MoE 的 MXFP4 配方 https://arxiv.org/abs/2603.02731
- `quartet-fp4-2025` · paper · 2025 · Quartet: Native FP4 Training Can Be Optimal for Large Language Models — Roberto L. Castro, Andrei Panferov, Soroush Tabesh et al.；原生 FP4 训练的可行性与最优性研究 https://arxiv.org/abs/2505.14669

单元绑定来源：
- `blackwell-blog` · blog · 2026 · NVIDIA Blackwell Architecture — NVIDIA；官方架构页：Blackwell/Blackwell Ultra、FP4、Transformer Engine、GB200 NVL72 https://www.nvidia.com/en-us/data-center/technologies/blackwell-architecture/
- `cuda-guide` · docs · 2025 · CUDA C++ Programming Guide — NVIDIA；官方文档（一手） https://docs.nvidia.com/cuda/cuda-c-programming-guide/index.html
- `deepseek-v3-2024` · report · 2024 · DeepSeek-V3 Technical Report — DeepSeek-AI；技术报告（预印本）；671B 总参/37B 激活 MoE、无辅助损失负载均衡、多 token 预测 https://arxiv.org/abs/2412.19437
- `energy-agent-blackwell-2026` · paper · 2026 · Where Does the Energy Go? Profiling LLM Agent Inference on Blackwell GPUs — Qi Luo, Kunlin Li, Ziwen Wang et al.；Blackwell 上 Agent 推理的 CPU+GPU 全系统能耗剖析 https://arxiv.org/abs/2609.29707
- `fp4-memory-traffic-2026` · paper · 2026 · Reducing Memory Traffic in FP4 LLM Training — Chandra Sekhar Mummidi, Sandip Kundu；降低 FP4 LLM 训练的显存流量 https://arxiv.org/abs/2611.39032
- `fp4-moe-hopper-2026` · paper · 2026 · Practical FP4 Training for Large-Scale MoE Models on Hopper GPUs — Wuyue Zhang, Chongdong Huang, Chunbo You et al.；在 Hopper 上训练大规模 MoE 的 MXFP4 配方 https://arxiv.org/abs/2603.02731
- `fp4-rare-facts-2026` · paper · 2026 · What the Loss Curve Misses: FP4 Pretraining Slows the Acquisition of Rare Facts — Chang Lu, Mengjiao Zhang；FP4 预训练会减慢罕见事实的习得 https://arxiv.org/abs/2611.12832
- `fp4-rl-moe-2026` · paper · 2026 · Aligning Training and Rollout Policies for End-to-End FP4 RL on Mixture-of-Experts LLMs — Hei Yi Mak, Hoang Le, Mehran Taghian Jazi et al.；MoE LLM 上训练与 rollout 策略对齐的端到端 FP4 RL https://arxiv.org/abs/2611.04376
- `fp8-formats` · paper · 2022 · FP8 Formats for Deep Learning — Micikevicius et al.；技术报告/预印本；E4M3 与 E5M2 格式定义与缩放 https://arxiv.org/abs/2209.05433
- `fp8-lm-2023` · paper · 2023 · FP8-LM: Training FP8 Large Language Models — Houwen Peng, Kan Wu, Yixuan Wei et al.；FP8-LM：FP8 训练配方与缩放 https://arxiv.org/abs/2310.18313
- `hifloat4-rl-2026` · paper · 2026 · HiFloat4 Format for End-To-End Reinforcement Learning Post-Training of Large Language Models — Hei Yi Mak, Shadan Golestan, Hoang Le et al.；面向 RL 后训练的 HiFloat4 低精度格式 https://arxiv.org/abs/2607.26515
- `hopper-blog` · blog · 2022 · NVIDIA Hopper Architecture In-Depth — NVIDIA Technical Blog；工程博客（一手） https://developer.nvidia.com/blog/nvidia-hopper-architecture-in-depth/
- `nvfp4-resround-2026` · paper · 2026 · ResRound: Improving Native NVFP4 Training via Sparse Activation Residuals and Activation-Aware Weight Rounding — LuHan Zhang, Xinrui Yang, Shaohuai Shi；NVFP4 训练精度改进（稀疏激活残差与激活感知权重舍入） https://arxiv.org/abs/2612.11732
- `precision-scaling-2024` · paper · 2024 · Scaling Laws for Precision — Kumar et al.；预印本；量化精度对训练与推理缩放律的影响 https://arxiv.org/abs/2411.04330
- `ptx-isa` · docs · 2026 · NVIDIA PTX ISA — NVIDIA；PTX ISA 9.5：tcgen05、Tensor Memory、mxf8f6f4/mxf4/mxf4nvf4 指令 https://docs.nvidia.com/cuda/parallel-thread-execution/index.html
- `quartet-fp4-2025` · paper · 2025 · Quartet: Native FP4 Training Can Be Optimal for Large Language Models — Roberto L. Castro, Andrei Panferov, Soroush Tabesh et al.；原生 FP4 训练的可行性与最优性研究 https://arxiv.org/abs/2505.14669

## 技术演进上下文

- 阶段「技术突破」：FlashAttention 用分块与重计算减少 HBM 读写，Tensor Core 与 BF16/FP8 提升矩阵吞吐，NVLink/NVSwitch 与 InfiniBand/RDMA 把强通信留在高带宽域；这些工作把系统从算力受限推进到互联与访存协同优化。（局限：低精度与重计算引入数值稳定性和额外计算代价，拓扑感知编程也提高了软件栈复杂度。）
- 阶段「当前主流」：当前主流是 Hopper（H100/H200）与 Blackwell（B200/GB200 NVL72）并存，配 NVLink 4/5 与 rail-optimized InfiniBand/RoCE 网络；FlashAttention-3/4、Triton/Inductor、CUDA Graph 与融合内核是默认组合，FP8 训练与推理普及、FP4 进入试点；用 Nsight、MFU 与 MLPerf 做系统化度量。（局限：主流方案依赖高端 GPU 供给、液冷与高昂能耗，真实工作负载下的利用率、精度口径与成本仍差异巨大。）
- 阶段「前沿探索」：前沿包括 Blackwell/Blackwell Ultra 的 FP4/NVFP4 与块缩放、TMA/WGMMA/tcgen05 异步内核与 FlashAttention-4、LLM/Agent 生成与验证内核（KernelBench、KDA、VeriTile）、光互联与 NVL72 机架级 scale-up、Ultra Ethernet/CXL、HBM3e/HBM4，以及功耗封顶、液冷与 GPU 可靠性度量。（局限：新硬件与低精度方案的软件生态仍不成熟，生成内核的正确性/可复现性缺乏统一契约，能效与碳排口径也尚未统一。）
- 阶段「开放问题」：开放问题包括如何把真实负载上的 Roofline 与 MFU 损失逐项归因到内核、通信与数据供给；FP4/低精度训练的精度—吞吐—可复现契约如何验证；Agent 生成内核能否在稀疏、动态形状与真实系统中稳定替代手写实现；通用 GPU 与 TPU/Trainium/wafer-scale/LPU 在总拥有成本与能耗上的边界；功耗封顶与液冷约束下如何规划容量。（局限：这些问题跨越硬件、编译与测量方法，需要可复现基准与开放数据支撑，现有结论常依赖厂商配置。）

## 岗位路径出现位置

- AI Infra 工程师（`ai-infra`）：核心阶段 · 算子、编译与存储
- 推理优化工程师（`inference`）：进阶 · 编译、量化与显存

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

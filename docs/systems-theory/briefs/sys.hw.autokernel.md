# 写作简报 · 自动化内核生成与优化

- 主题 ID：`sys.hw.autokernel`
- 所属方向：`sys.hw` · AI 计算与硬件基础
- 主题页文件：`src/content/handbook/systems/hw/autokernel.md`
- 单元目录：`src/content/handbook/systems/hw/autokernel/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：sys.hw.kernels, sys.hw.compilers
- 相关主题：sys.hw.precision, sys.hw.measure, sys.inf.engine, sys.hw.gpu
- 方向调研笔记：`docs/systems-theory/research/sys.hw.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

2025–2026 年 LLM/Agent 与编译器协同生成 GPU/加速器内核已形成独立方向：从 KernelBench/TritonBench/FlashInfer-Bench 的评测，到生成—编译—剖析—改写的 agent 循环、形式化验证与跨硬件 DSL（Triton/NKI/CuTile/CuTe）。核心张力是生成速度、正确性保障与可移植性能之间的取舍。

## 本模块知识单元（按顺序写独立文件）

### 1. 内核生成基准与评价（`sys.hw.autokernel.bench`）
- 文件：`src/content/handbook/systems/hw/autokernel/bench.md`
- order：1
- 摘要：梳理 KernelBench（PyTorch 参考→CUDA 内核）、TritonBench（Triton 算子生成）、FlashInfer-Bench（推理系统闭环集成）等基准的任务定义、指标与陷阱；强调正确性、加速比、编译/搜索成本必须联合报告，并警惕 benchmark 过拟合与奖励黑客。
- 必须覆盖的要点：
  - 任务定义：从 PyTorch 参考到 CUDA/Triton 内核，输入形状、精度、边界与测试覆盖
  - 评价指标：正确性、相对基线的加速比、编译/搜索时间与失败率，不能只看最高分
  - FlashInfer-Bench 把内核放回推理系统闭环，验证端到端集成与动态形状
  - 基准偏差来源：测试集泄露、过拟合 benchmark、选择性报告硬件/精度/基线
  - 可复现要求：固定 GPU 型号、驱动/编译器版本、随机种子与测量协议
- 绑定来源 ID：kernelbench-2025、tritonbench-2025、flashinfer-bench-2026

### 2. Agent 循环、反馈与强化学习（`sys.hw.autokernel.agent`）
- 文件：`src/content/handbook/systems/hw/autokernel/agent.md`
- order：2
- 摘要：解释生成—编译—剖析—改写的 agent 循环：编译器报错、Nsight 计数器、微基准与测试反馈如何驱动多轮改写；比较 KDA、CAKE、KernelOPT 等 agent 设计与 DRTriton 的 RL 训练路线，并讨论搜索成本、验证器依赖与奖励黑客。
- 必须覆盖的要点：
  - agent 循环：任务分解、候选生成、编译/运行反馈、profiling 归因与迭代改写
  - 编译器与 profiler 反馈接口：报错、性能计数器、roofline 与微基准如何进入上下文
  - 搜索与训练路线：树搜索/多候选、持续学习调优、RL 训练 Triton 生成（DRTriton）
  - 与经典自动调优（TVM/Triton autotune）的边界：搜索空间由谁定义、何时更优
  - 奖励黑客与过拟合：如何用隐藏测试、分布外形状与端到端集成评估泛化
- 绑定来源 ID：kda-2026、cake-2026、kernelopt-2026、drtriton-2026、autocomp-2025、tcl-2026

### 3. 正确性契约与形式化验证（`sys.hw.autokernel.verify`）
- 文件：`src/content/handbook/systems/hw/autokernel/verify.md`
- order：3
- 摘要：LLM 生成内核最大的风险是「跑得快但结果错」：需要浮点容差、边界形状、随机种子、确定性与多 ISA 验证；Revolta 与 VeriTile 展示多 ISA 与 Triton 内核的机器校验路径，说明形式化方法如何嵌入 CI 与 agent 回路。
- 必须覆盖的要点：
  - 数值契约：浮点误差容差、累加顺序、非规格化数、NaN/Inf 与确定性要求
  - 边界与形状：非对齐维度、空张量、极大/极小 batch、动态形状与内存越界
  - 验证方法谱系：差分测试、属性测试、符号执行/翻译验证与机器校验证明（Revolta、VeriTile）
  - 多 ISA 与多硬件：同一算子在 NVIDIA/AMD/其他加速器上的语义一致性与后端差异
  - 把验证嵌入 CI 与 agent 闭环：失败即拒绝候选，报告验证覆盖率与未证明边界
- 绑定来源 ID：veritile-2026、revolta-2026、kernelbench-2025、flashinfer-bench-2026

### 4. 跨硬件 DSL 与可移植性（`sys.hw.autokernel.crosshw`）
- 文件：`src/content/handbook/systems/hw/autokernel/crosshw.md`
- order：4
- 摘要：从 Triton、NKI（Trainium）、CUDA Tile、CuTe/CUTLASS 到 ThunderKittens，讨论块级/布局级抽象如何在不同加速器间迁移；可移植性带来覆盖与维护收益，但硬件特化（TMA、TMEM、WGMMA、Tensor Core 形状）仍是性能上限的关键。
- 必须覆盖的要点：
  - 主流 DSL 的抽象层：Triton 块程序、NKI 显式片上内存、CUDA Tile 块级 Python、CuTe layout algebra、ThunderKittens tile 模型
  - 可移植性的真实边界：相同代码在不同加速器上的性能差异来自 layout、指令与编译器后端
  - 硬件特化：TMA/tcgen05/WGMMA、共享内存/张量内存与 warp 专用化如何决定上限
  - 工具链与生态：Triton 多后端（AMD/MTIA 等）、CUTLASS/CuTe 模板、TVM/Relax 与手工 CUDA 的分工
  - 迁移决策：模型覆盖、内核库复用、编译时间、调试难度与供应商锁定
- 绑定来源 ID：cuda-tile-2026、cute-2026、triton-mtia-2026、nki-agent-2026、thunderkittens-2024、triton-docs

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `kernelbench-2025` · paper · 2025 · KernelBench: Can LLMs Write Efficient GPU Kernels? — Anne Ouyang, Simon Guo, Simran Arora et al.；LLM 生成高效 GPU 内核的标准化基准 https://arxiv.org/abs/2502.10517
- `tritonbench-2025` · paper · 2025 · TritonBench: Benchmarking Large Language Model Capabilities for Generating Triton Operators — Jianling Li, Shangzhan Li, Zhenye Gao et al.；LLM 生成 Triton 算子的基准 https://arxiv.org/abs/2502.14752
- `flashinfer-bench-2026` · paper · 2026 · FlashInfer-Bench: Building the Virtuous Cycle for AI-driven LLM Systems — Shanli Xing, Yiyan Zhai, Alexander Jiang et al.；AI 生成内核与推理系统的闭环基准 https://arxiv.org/abs/2601.00227
- `kda-2026` · paper · 2026 · KDA: Kernel Design Agents — Dongyun Zou, Yixin Dong, Junxian Guo et al.；Kernel Design Agents：Agent 化内核设计闭环 https://arxiv.org/abs/2612.38337
- `cake-2026` · paper · 2026 · CAKE: Compiler-Agent Co-Design for Frontier Kernel Evolution — Zihao Ye, Yingyi Huang, Hongyi Jin et al.；编译器与 Agent 协同的内核演化框架 https://arxiv.org/abs/2608.12629
- `veritile-2026` · paper · 2026 · VeriTile: Machine-Checked Verification of Triton Kernels with LLM Agents — Zenan Li, Ziran Yang, Mike He et al.；LLM Agent 辅助的 Triton 内核机器校验验证 https://arxiv.org/abs/2612.23724
- `cuda-tile-2026` · paper · 2026 · Evaluating CUDA Tile for AI Workloads on Hopper and Blackwell GPUs — Divakar Kumar Yadav, Tian Zhao, Deepak Kumar；CUDA Tile 块级抽象在 Hopper/Blackwell 上的独立评测 https://arxiv.org/abs/2604.23466

单元绑定来源：
- `autocomp-2025` · paper · 2025 · Autocomp: A Powerful and Portable Code Optimizer for Tensor Accelerators — Charles Hong, Sahil Bhatia, Alvin Cheung et al.；面向 Tensor 加速器的可移植自动代码优化 https://arxiv.org/abs/2505.18574
- `cake-2026` · paper · 2026 · CAKE: Compiler-Agent Co-Design for Frontier Kernel Evolution — Zihao Ye, Yingyi Huang, Hongyi Jin et al.；编译器与 Agent 协同的内核演化框架 https://arxiv.org/abs/2608.12629
- `cuda-tile-2026` · paper · 2026 · Evaluating CUDA Tile for AI Workloads on Hopper and Blackwell GPUs — Divakar Kumar Yadav, Tian Zhao, Deepak Kumar；CUDA Tile 块级抽象在 Hopper/Blackwell 上的独立评测 https://arxiv.org/abs/2604.23466
- `cute-2026` · paper · 2026 · CuTe Layout Representation and Algebra — Cris Cecka；CuTe 布局表示与代数（CUTLASS 内核基础） https://arxiv.org/abs/2603.02298
- `drtriton-2026` · paper · 2026 · DRTriton: Large-Scale Synthetic Data Driven Reinforcement Learning for Triton Kernel Generation — Siqi Guo, Ming Lin, Tianbao Yang；强化学习驱动的 Triton 内核生成 https://arxiv.org/abs/2603.21465
- `flashinfer-bench-2026` · paper · 2026 · FlashInfer-Bench: Building the Virtuous Cycle for AI-driven LLM Systems — Shanli Xing, Yiyan Zhai, Alexander Jiang et al.；AI 生成内核与推理系统的闭环基准 https://arxiv.org/abs/2601.00227
- `kda-2026` · paper · 2026 · KDA: Kernel Design Agents — Dongyun Zou, Yixin Dong, Junxian Guo et al.；Kernel Design Agents：Agent 化内核设计闭环 https://arxiv.org/abs/2612.38337
- `kernelbench-2025` · paper · 2025 · KernelBench: Can LLMs Write Efficient GPU Kernels? — Anne Ouyang, Simon Guo, Simran Arora et al.；LLM 生成高效 GPU 内核的标准化基准 https://arxiv.org/abs/2502.10517
- `kernelopt-2026` · paper · 2026 · KernelOPT: Dispatch-Aware Agentic Search for GPU Kernel Optimization — Aheli Poddar, Sanskar Prasad, Arindam Samanta et al.；面向 dispatch 的 Agent 内核搜索优化 https://arxiv.org/abs/2609.30059
- `nki-agent-2026` · paper · 2026 · NKI-Agent: Domain-Specific Fine-Tuning and Agentic Tool Use for Neuron Kernel Generation — Junjie Tang, Jun Huan, Hao Zhou et al.；面向 AWS Trainium NKI 的领域微调与 Agent 工具使用 https://arxiv.org/abs/2607.04395
- `revolta-2026` · paper · 2026 · Revolta: A Multi-ISA Framework for Verifying Machine Learning Kernels — Francois Costa, Mark Chen, Merritt Vassallo et al.；多 ISA 的机器学习内核验证框架 https://arxiv.org/abs/2612.14258
- `tcl-2026` · paper · 2026 · TCL: Enabling Fast and Efficient Cross-Hardware Tensor Program Optimization via Continual Learning — Chaoyao Shen, Linfeng Jiang, Yixian Shen et al.；跨硬件 tensor 程序优化的持续学习调优 https://arxiv.org/abs/2604.12891
- `thunderkittens-2024` · paper · 2024 · ThunderKittens: Simple, Fast, and Adorable AI Kernels — Benjamin F. Spector, Simran Arora, Aaryan Singhal et al.；tile 级 CUDA DSL，面向 Hopper/Blackwell 的 AI 内核开发 https://arxiv.org/abs/2410.20399
- `triton-docs` · docs · 2025 · Triton language and compiler documentation — Triton Team；官方文档（一手） https://triton-lang.org/main/index.html
- `triton-mtia-2026` · paper · 2026 · Triton for MTIA: Bridging the Programming Model Gaps for Custom AI Accelerators — Haishan Zhu, Domi Yan, Michael Levesque-Dion et al.；把 Triton 扩展到 Meta MTIA 加速器 https://arxiv.org/abs/2608.00325
- `tritonbench-2025` · paper · 2025 · TritonBench: Benchmarking Large Language Model Capabilities for Generating Triton Operators — Jianling Li, Shangzhan Li, Zhenye Gao et al.；LLM 生成 Triton 算子的基准 https://arxiv.org/abs/2502.14752
- `veritile-2026` · paper · 2026 · VeriTile: Machine-Checked Verification of Triton Kernels with LLM Agents — Zenan Li, Ziran Yang, Mike He et al.；LLM Agent 辅助的 Triton 内核机器校验验证 https://arxiv.org/abs/2612.23724

## 技术演进上下文

- 阶段「方法分化」：路线分化为通用 GPU 加灵活编译栈（CUDA、Triton、torch.compile/Inductor）与专用加速器加静态编译（TPU/XLA）两类；训练偏好大矩阵吞吐与低精度，推理更关注带宽、KV 与延迟，优化目标进一步分离。（局限：两条路线在可编程性、模型覆盖速度与极限效率之间取舍，迁移成本高且生态割裂。）
- 阶段「前沿探索」：前沿包括 Blackwell/Blackwell Ultra 的 FP4/NVFP4 与块缩放、TMA/WGMMA/tcgen05 异步内核与 FlashAttention-4、LLM/Agent 生成与验证内核（KernelBench、KDA、VeriTile）、光互联与 NVL72 机架级 scale-up、Ultra Ethernet/CXL、HBM3e/HBM4，以及功耗封顶、液冷与 GPU 可靠性度量。（局限：新硬件与低精度方案的软件生态仍不成熟，生成内核的正确性/可复现性缺乏统一契约，能效与碳排口径也尚未统一。）
- 阶段「开放问题」：开放问题包括如何把真实负载上的 Roofline 与 MFU 损失逐项归因到内核、通信与数据供给；FP4/低精度训练的精度—吞吐—可复现契约如何验证；Agent 生成内核能否在稀疏、动态形状与真实系统中稳定替代手写实现；通用 GPU 与 TPU/Trainium/wafer-scale/LPU 在总拥有成本与能耗上的边界；功耗封顶与液冷约束下如何规划容量。（局限：这些问题跨越硬件、编译与测量方法，需要可复现基准与开放数据支撑，现有结论常依赖厂商配置。）

## 岗位路径出现位置

- AI Infra 工程师（`ai-infra`）：核心阶段 · 算子、编译与存储
- 推理优化工程师（`inference`）：进阶 · 编译、量化与显存

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

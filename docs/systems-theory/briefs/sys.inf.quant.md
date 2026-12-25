# 写作简报 · 量化与压缩

- 主题 ID：`sys.inf.quant`
- 所属方向：`sys.inf` · 大模型推理系统
- 主题页文件：`src/content/handbook/systems/inf/quant.md`
- 单元目录：`src/content/handbook/systems/inf/quant/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.dl.neural, sys.inf.kv
- 相关主题：sys.hw.kernels, sys.inf.edge, sys.train.memory, sys.hw.gpu
- 方向调研笔记：`docs/systems-theory/research/sys.inf.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

量化用低比特表示权重、激活与 KV 以降低显存与带宽需求；GPTQ、AWQ、SmoothQuant 等后训练方法在精度损失可控下把模型压到 INT4/INT8，FP8 利用硬件支持，KV cache 量化直接提升长上下文并发。

## 本模块知识单元（按顺序写独立文件）

### 1. 后训练量化与 GPTQ（`sys.inf.quant.ptq`）
- 文件：`src/content/handbook/systems/inf/quant/ptq.md`
- order：1
- 摘要：后训练量化（PTQ）不重新训练，用校准数据恢复精度；GPTQ 逐层利用 Hessian 近似做二阶误差补偿，把权重量化到 3–4 bit，并用惰性批更新在单卡上数小时完成。
- 必须覆盖的要点：
  - 逐层最小化输出误差，用近似 Hessian 逆更新未量化权重
  - 按列分块量化并批量更新，降低大模型 PTQ 的计算与显存开销
  - 权重量化相对 FP16 的显存压缩：4-bit 约 4×（加缩放/零点开销略低）、3-bit 约 5.3×、2-bit 约 8×；压缩收益与分组/元数据有关
  - 校准集分布影响泛化，需评估特定任务与长上下文表现
- 绑定来源 ID：gptq、llm-int8、vllm-docs、qserve-2024

### 2. 激活感知权重量化（AWQ）（`sys.inf.quant.awq`）
- 文件：`src/content/handbook/systems/inf/quant/awq.md`
- order：2
- 摘要：AWQ 发现仅少量显著权重通道对激活异常值敏感，通过按激活幅度重缩放通道保护这些权重，无需反向传播即可实现 INT4 权重量化并保持较好精度。
- 必须覆盖的要点：
  - 用校准集的激活统计识别显著通道，按比例放大再缩放权重
  - 仅搜索通道级缩放因子，避免 GPTQ 的昂贵重建与过拟合校准集
  - 面向 INT4 权重加 FP16 激活，适合权重带宽受限的 decode
  - 与分组量化（group size）配合，组越小精度越高而开销略增
- 绑定来源 ID：awq、vllm-docs、qserve-2024

### 3. SmoothQuant 与 W8A8（`sys.inf.quant.smooth`）
- 文件：`src/content/handbook/systems/inf/quant/smooth.md`
- order：3
- 摘要：激活存在难以量化的离群值，SmoothQuant 把激活到权重的量化难度按通道平滑迁移，使 INT8 权重与 INT8 激活（W8A8）成为可能，从而利用整数矩阵乘加速。
- 必须覆盖的要点：
  - 引入 per-channel 平滑因子 s，将激活离群幅度部分转移给权重
  - 做数学等价变换 y=(x/s)(sW)，保持输出不变而均衡动态范围
  - W8A8 可调用 INT8 Tensor Core，但支持随 GPU 代际/SKU 与内核库而变化；Hopper/Blackwell 时代 FP8 成为更主流的低精度路径
  - 需校准激活统计并处理层间精度敏感度，部分层保留高精度
- 绑定来源 ID：smoothquant、vllm-docs

### 4. FP8、KV Cache 量化与混合精度（`sys.inf.quant.fp8kv`）
- 文件：`src/content/handbook/systems/inf/quant/fp8kv.md`
- order：4
- 摘要：FP8（E4M3/E5M2）由 Hopper 等硬件原生支持，训练与推理都可用；推理中权重/激活 FP8 与 KV cache 量化、AWQ/GPTQ 组合，可按层选择精度以平衡吞吐与质量。
- 必须覆盖的要点：
  - E4M3 适合前向权重与激活，E5M2 动态范围大适合梯度
  - KV cache 量化到 FP8/INT4 按 per-token/per-channel 缩放，需保留 K/V 不同敏感度
  - KIVI 对 KV 做 2bit 非对称量化，按通道与 token 分组减小误差
  - LLM.int8() 用混合精度分解处理异常值通道，说明离群值对低精度至关重要
  - Blackwell 的 NVFP4/MXFP4 与 QServe 的 W4A8KV4 把低比特扩展到权重+激活+KV，需要融合反量化内核与硬件代际判断（见 sys.inf.quant.lowbit）
- 绑定来源 ID：fp8-formats、kivi、sglang-quantized-kv-doc、sglang-nvfp4-kv-blog

### 5. FP4、NVFP4 与 W4A8 系统协同（`sys.inf.quant.lowbit`）
- 文件：`src/content/handbook/systems/inf/quant/lowbit.md`
- order：5
- 摘要：4bit 权重/激活从研究走向 Blackwell 等硬件：NVFP4/MXFP4 提供硬件格式，QServe 等以 W4A8KV4 做算法-内核协同，TensorBridge 在无 FP4 Tensor Core 的代际上桥接微缩放；需同时评估精度、内核支持与硬件代际。
- 必须覆盖的要点：
  - W4A8KV4 需要融合反量化内核，权重/激活/KV 的比特分配共同决定精度
  - NVFP4/MXFP4 为 Blackwell 原生低精度格式，Hopper 无 FP4 Tensor Core
  - 微缩放组大小与缩放因子决定精度/开销；TensorBridge 把 FP4 权重桥接到 FP8 Tensor Core
  - 低比特 KV 需处理异常值与精度退化，与 KV 量化/驱逐联合评估
  - 跨硬件代际需准备回退路径，并按模型/任务测量精度损失
- 绑定来源 ID：qserve-2024、tensorbridge-2026、fp4-kv-hopper-2026、sglang-nvfp4-kv-blog、sglang-quantized-kv-doc、kivi、kvquant-2024、squeezellm-2023

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `gptq` · paper · 2022 · GPTQ: Accurate Post-Training Quantization for Generative Pre-trained Transformers — Frantar et al.；同行评议（ICLR 2023）；逐层二阶近似权重量化 https://arxiv.org/abs/2210.17323
- `awq` · paper · 2023 · AWQ: Activation-aware Weight Quantization for LLM Compression and Acceleration — Lin et al.；同行评议（MLSys 2024 最佳论文）；激活感知通道缩放权重量化 https://arxiv.org/abs/2306.00978
- `smoothquant` · paper · 2022 · SmoothQuant: Accurate and Efficient Post-Training Quantization for Large Language Models — Xiao et al.；同行评议（ICML 2023）；W8A8 的激活-权重难度平滑 https://arxiv.org/abs/2211.10438
- `kivi` · paper · 2024 · KIVI: A Tuning-Free Asymmetric 2bit Quantization for KV Cache — Liu et al.；同行评议（ICML 2024）；KV cache 的 2bit 非对称分组量化 https://arxiv.org/abs/2402.02750
- `qserve-2024` · paper · 2024 · QServe: W4A8KV4 Quantization and System Co-design for Efficient LLM Serving — Yujun Lin, Haotian Tang, Shang Yang et al.；QServe：W4A8KV4 量化与系统协同设计 https://arxiv.org/abs/2405.04532
- `sglang-quantized-kv-doc` · docs · 2025 · Quantized KV Cache - SGLang — SGLang Team；FP8/FP4/INT8 KV 缓存 https://docs.sglang.io/docs/advanced_features/quantized_kv_cache

单元绑定来源：
- `awq` · paper · 2023 · AWQ: Activation-aware Weight Quantization for LLM Compression and Acceleration — Lin et al.；同行评议（MLSys 2024 最佳论文）；激活感知通道缩放权重量化 https://arxiv.org/abs/2306.00978
- `fp4-kv-hopper-2026` · paper · 2026 · Faster than FP8 Without FP4 Hardware: 4-bit KV-Cache Decoding on Hopper GPUs — Jian Zhang；无 FP4 硬件时 Hopper 上的 4-bit KV decode https://arxiv.org/abs/2611.30027
- `fp8-formats` · paper · 2022 · FP8 Formats for Deep Learning — Micikevicius et al.；技术报告/预印本；E4M3 与 E5M2 格式定义与缩放 https://arxiv.org/abs/2209.05433
- `gptq` · paper · 2022 · GPTQ: Accurate Post-Training Quantization for Generative Pre-trained Transformers — Frantar et al.；同行评议（ICLR 2023）；逐层二阶近似权重量化 https://arxiv.org/abs/2210.17323
- `kivi` · paper · 2024 · KIVI: A Tuning-Free Asymmetric 2bit Quantization for KV Cache — Liu et al.；同行评议（ICML 2024）；KV cache 的 2bit 非对称分组量化 https://arxiv.org/abs/2402.02750
- `kvquant-2024` · paper · 2024 · KVQuant: Towards 10 Million Context Length LLM Inference with KV Cache Quantization — Coleman Hooper, Sehoon Kim, Hiva Mohammadzadeh et al.；长上下文 KV 量化 https://arxiv.org/abs/2401.18079
- `llm-int8` · paper · 2022 · LLM.int8(): 8-bit Matrix Multiplication for Transformers at Scale — Dettmers et al.；同行评议（NeurIPS 2022）；异常值感知的 8bit 矩阵乘 https://arxiv.org/abs/2208.07339
- `qserve-2024` · paper · 2024 · QServe: W4A8KV4 Quantization and System Co-design for Efficient LLM Serving — Yujun Lin, Haotian Tang, Shang Yang et al.；QServe：W4A8KV4 量化与系统协同设计 https://arxiv.org/abs/2405.04532
- `sglang-nvfp4-kv-blog` · blog · 2026 · Accelerating Long-Context and Agentic Inference with NVFP4 KV Cache — SGLang Team；NVFP4 KV 缓存 https://lmsys.org/blog/2026-09-16-nvfp4-kv-cache/
- `sglang-quantized-kv-doc` · docs · 2025 · Quantized KV Cache - SGLang — SGLang Team；FP8/FP4/INT8 KV 缓存 https://docs.sglang.io/docs/advanced_features/quantized_kv_cache
- `smoothquant` · paper · 2022 · SmoothQuant: Accurate and Efficient Post-Training Quantization for Large Language Models — Xiao et al.；同行评议（ICML 2023）；W8A8 的激活-权重难度平滑 https://arxiv.org/abs/2211.10438
- `squeezellm-2023` · paper · 2023 · SqueezeLLM: Dense-and-Sparse Quantization — Sehoon Kim, Coleman Hooper, Amir Gholami et al.；稠密-稀疏量化 https://arxiv.org/abs/2306.07629
- `tensorbridge-2026` · paper · 2026 · TensorBridge: Bridging Microscaled FP4 Weights to FP8 Tensor Cores for LLM Serving — Jiaxiang Zou, Yonghao Chen, Rui Meng et al.；把微缩放 FP4 权重桥接到 FP8 Tensor Core https://arxiv.org/abs/2612.39491
- `vllm-docs` · docs · 2025 · vLLM documentation — vLLM Team；官方文档（一手） https://docs.vllm.ai/en/latest/

## 技术演进上下文

- 阶段「技术突破」：PagedAttention/vLLM 把 KV 分页并支持前缀共享，continuous batching 与 chunked prefill 平滑调度，FlashAttention/FlashInfer 与量化降低单步代价，投机解码以并行验证减少串行解码步数。（局限：分页与批处理增加调度复杂度，量化与投机在精度、接受率和批大小适配上各有边界。）
- 阶段「方法分化」：引擎路线分化为 vLLM 的灵活开源、SGLang 的结构化程序与 RadixAttention、TensorRT-LLM 的编译优化；加速路线分化为量化压缩与投机解码；部署路线分化为单实例扩展与 Prefill-Decode 分离。（局限：各路线在硬件绑定、模型覆盖、延迟收益与工程复杂度上取舍，难以用单一方案覆盖全部负载。）

## 岗位路径出现位置

- 多模态算法工程师（`multimodal`）：核心阶段 · 多模态评估、具身与端侧部署
- AI Infra 工程师（`ai-infra`）：进阶 · 推理引擎与内存优化
- 推理优化工程师（`inference`）：核心阶段 · 量化、投机解码与算子
- 具身智能算法工程师（`embodied`）：核心阶段 · 系统、评估与安全

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

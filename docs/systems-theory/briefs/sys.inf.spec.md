# 写作简报 · 投机解码与并行解码

- 主题 ID：`sys.inf.spec`
- 所属方向：`sys.inf` · 大模型推理系统
- 主题页文件：`src/content/handbook/systems/inf/spec.md`
- 单元目录：`src/content/handbook/systems/inf/spec/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：sys.inf.kv
- 相关主题：sys.inf.engine, sys.inf.batching, sys.inf.quant
- 方向调研笔记：`docs/systems-theory/research/sys.inf.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

投机解码用小而快的草稿模型或预测头提出多个候选 token，再由目标模型一次前向并行验证，在保持输出分布不变的前提下减少串行解码步数；收益取决于接受率、草稿成本与批大小。

## 本模块知识单元（按顺序写独立文件）

### 1. 草稿-验证与接受率（`sys.inf.spec.draft`）
- 文件：`src/content/handbook/systems/inf/spec/draft.md`
- order：1
- 摘要：投机解码由草稿模型生成 γ 个候选，目标模型并行打分并用拒绝采样保证与原分布一致；加速比由接受率与草稿/目标模型成本比决定，低接受率或高批大小时收益递减。
- 必须覆盖的要点：
  - 草稿模型自回归生成 γ 个 token，目标模型一次前向验证所有位置
  - 在精确拒绝采样与相同数值精度下，投机解码的输出分布等价于目标模型；实际内核/浮点差异、近似草稿与批量实现会引入偏差，需评测
  - 加速比随接受率 α 与草稿成本变化，α 低或 γ 过大时收益下降
  - 自回归草稿成本高，树形候选可并行验证，适合多候选场景
- 绑定来源 ID：speculative-decoding、speculative-sampling、eagle3-2025、deepseek-v3-2024

### 2. Medusa 多头预测（`sys.inf.spec.medusa`）
- 文件：`src/content/handbook/systems/inf/spec/medusa.md`
- order：2
- 摘要：Medusa 在目标模型上增加多个解码头并行预测未来位置，无需独立草稿模型；用树形候选与典型接受方案验证，并通过蒸馏训练预测头。
- 必须覆盖的要点：
  - 在最后一层隐状态上接 K 个预测头，一次前向给出多个未来 token
  - 多候选组成树，用树注意力一次验证多个分支
  - 用自蒸馏与典型接受（typical acceptance）训练和筛选候选
  - 训练成本低、部署改动小，但接受长度受预测头质量限制
- 绑定来源 ID：medusa、eagle2

### 3. EAGLE 特征级草稿（`sys.inf.spec.eagle`）
- 文件：`src/content/handbook/systems/inf/spec/eagle.md`
- order：3
- 摘要：EAGLE 主张在特征空间而非 token 空间做自回归草稿：用目标模型倒数第二层特征输入轻量 draft 头预测下一特征，再经 LM head 得 token，并配合树形验证与动态草稿树 EAGLE-2。
- 必须覆盖的要点：
  - draft 模型以特征向量为输入，降低 token 级自回归的不确定性
  - EAGLE 在特征层递归预测并用目标模型验证，提高接受率
  - EAGLE-2 根据置信度动态扩展草稿树，减少无效候选
  - 训练需对齐目标模型特征分布，换模型需重训或适配
  - EAGLE-3（2025）融合多层特征并引入 training-time test，提高接受长度；EAGLE 系列已成为 vLLM/SGLang 等引擎的生产级投机路线
- 绑定来源 ID：eagle、eagle2、eagle3-2025

### 4. Lookahead 与并行解码（`sys.inf.spec.lookahead`）
- 文件：`src/content/handbook/systems/inf/spec/lookahead.md`
- order：4
- 摘要：Lookahead decoding 不依赖草稿模型，维护 n-gram 池并行生成与验证候选；此外还有 Jacobi 迭代、自投机与量化自投机等路线，在无额外模型条件下挖掘并行性。
- 必须覆盖的要点：
  - 用 n-gram 池记录已生成片段，并行猜测后续 token 并验证
  - 不改变模型结构与输出分布，但需要更多前向计算换并行步数
  - Lookahead 用 n-gram 池并行猜测并验证，REST 用检索、SuffixDecoding 用后缀缓存，均不依赖草稿模型；自投机/多 token 预测系统一归入 spec.mtp
  - 批大小与序列长度会改变投机收益，引擎需自适应启用或关闭
- 绑定来源 ID：lookahead、suffixdecoding-2024、rest-2023、magicdec-2024

### 5. 多 token 预测与自适应投机（`sys.inf.spec.mtp`）
- 文件：`src/content/handbook/systems/inf/spec/mtp.md`
- order：5
- 摘要：多 token 预测（MTP）在训练时加入多步预测头或模块，推理时可作为内置草稿器；EAGLE-3 用 training-time test 融合多层特征，引擎按接受率动态调整草稿步数。MTP/自适应投机把投机从外挂加速变成模型与运行时协同设计。
- 必须覆盖的要点：
  - MTP 在训练中学习多步预测，推理时复用目标模型权重/特征作为草稿
  - EAGLE-3 融合多层特征并做 training-time test，提高接受长度
  - 自适应步数按负载/接受率调整草稿深度与候选数
  - MTP 训练成本与推理收益需按模型与部署配置评估
  - 与 PD、批量、量化叠加时接受率变化，需监控与回退
- 绑定来源 ID：deepseek-v3-2024、mtp-2024、eagle3-2025、sglang-mtp-blog、sglang-adaptive-spec-doc、eagle2

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `speculative-decoding` · paper · 2022 · Fast Inference from Transformers via Speculative Decoding — Leviathan et al.；同行评议（ICML 2023 Oral）；投机解码与接受率分析 https://arxiv.org/abs/2211.17192
- `medusa` · paper · 2024 · Medusa: Simple LLM Inference Acceleration Framework with Multiple Decoding Heads — Cai et al.；预印本；多头并行预测与树注意力验证 https://arxiv.org/abs/2401.10774
- `eagle` · paper · 2024 · EAGLE: Speculative Sampling Requires Rethinking Feature Uncertainty — Li et al.；预印本；特征层自回归 draft 模型 https://arxiv.org/abs/2401.15077
- `eagle3-2025` · paper · 2025 · EAGLE-3: Scaling up Inference Acceleration of Large Language Models via Training-Time Test — Yuhui Li, Fangyun Wei, Chao Zhang et al.；EAGLE-3：多层特征与 training-time test https://arxiv.org/abs/2503.01840
- `mtp-2024` · paper · 2024 · Better & Faster Large Language Models via Multi-token Prediction — Fabian Gloeckle, Badr Youbi Idrissi, Baptiste Rozière et al.；多 token 预测训练 https://arxiv.org/abs/2404.19737
- `suffixdecoding-2024` · paper · 2024 · SuffixDecoding: Extreme Speculative Decoding for Emerging AI Applications — Gabriele Oliaro, Zhihao Jia, Daniel Campos et al.；无模型的后缀式投机解码 https://arxiv.org/abs/2411.04975

单元绑定来源：
- `deepseek-v3-2024` · report · 2024 · DeepSeek-V3 Technical Report — DeepSeek-AI；技术报告（预印本）；671B 总参/37B 激活 MoE、无辅助损失负载均衡、多 token 预测 https://arxiv.org/abs/2412.19437
- `eagle` · paper · 2024 · EAGLE: Speculative Sampling Requires Rethinking Feature Uncertainty — Li et al.；预印本；特征层自回归 draft 模型 https://arxiv.org/abs/2401.15077
- `eagle2` · paper · 2024 · EAGLE-2: Faster Inference of Language Models with Dynamic Draft Trees — Li et al.；预印本；按置信度动态扩展草稿树 https://arxiv.org/abs/2406.16858
- `eagle3-2025` · paper · 2025 · EAGLE-3: Scaling up Inference Acceleration of Large Language Models via Training-Time Test — Yuhui Li, Fangyun Wei, Chao Zhang et al.；EAGLE-3：多层特征与 training-time test https://arxiv.org/abs/2503.01840
- `lookahead` · paper · 2024 · Break the Sequential Dependency of LLM Inference Using Lookahead Decoding — Fu et al.；预印本；无草稿模型的 n-gram 池并行解码 https://arxiv.org/abs/2402.02057
- `magicdec-2024` · paper · 2024 · MagicDec: Breaking the Latency-Throughput Tradeoff for Long Context Generation with Speculative Decoding — Ranajoy Sadhukhan, Jian Chen, Zhuoming Chen et al.；长上下文投机解码的延迟-吞吐权衡 https://arxiv.org/abs/2408.11049
- `medusa` · paper · 2024 · Medusa: Simple LLM Inference Acceleration Framework with Multiple Decoding Heads — Cai et al.；预印本；多头并行预测与树注意力验证 https://arxiv.org/abs/2401.10774
- `mtp-2024` · paper · 2024 · Better & Faster Large Language Models via Multi-token Prediction — Fabian Gloeckle, Badr Youbi Idrissi, Baptiste Rozière et al.；多 token 预测训练 https://arxiv.org/abs/2404.19737
- `rest-2023` · paper · 2023 · REST: Retrieval-Based Speculative Decoding — Zhenyu He, Zexuan Zhong, Tianle Cai et al.；检索式投机解码 https://arxiv.org/abs/2311.08252
- `sglang-adaptive-spec-doc` · docs · 2026 · Adaptive Speculative Decoding - SGLang — SGLang Team；自适应草稿步数 https://docs.sglang.io/docs/advanced_features/adaptive_speculative_decoding
- `sglang-mtp-blog` · blog · 2025 · Accelerating SGLang with Multiple Token Prediction — SGLang Team；MTP 加速实践 https://lmsys.org/blog/2025-07-17-mtp/
- `speculative-decoding` · paper · 2022 · Fast Inference from Transformers via Speculative Decoding — Leviathan et al.；同行评议（ICML 2023 Oral）；投机解码与接受率分析 https://arxiv.org/abs/2211.17192
- `speculative-sampling` · paper · 2023 · Accelerating Large Language Model Decoding with Speculative Sampling — Chen et al.；预印本；投机采样与拒绝采样的分布一致性证明 https://arxiv.org/abs/2302.01318
- `suffixdecoding-2024` · paper · 2024 · SuffixDecoding: Extreme Speculative Decoding for Emerging AI Applications — Gabriele Oliaro, Zhihao Jia, Daniel Campos et al.；无模型的后缀式投机解码 https://arxiv.org/abs/2411.04975

## 技术演进上下文

- 阶段「技术突破」：PagedAttention/vLLM 把 KV 分页并支持前缀共享，continuous batching 与 chunked prefill 平滑调度，FlashAttention/FlashInfer 与量化降低单步代价，投机解码以并行验证减少串行解码步数。（局限：分页与批处理增加调度复杂度，量化与投机在精度、接受率和批大小适配上各有边界。）
- 阶段「方法分化」：引擎路线分化为 vLLM 的灵活开源、SGLang 的结构化程序与 RadixAttention、TensorRT-LLM 的编译优化；加速路线分化为量化压缩与投机解码；部署路线分化为单实例扩展与 Prefill-Decode 分离。（局限：各路线在硬件绑定、模型覆盖、延迟收益与工程复杂度上取舍，难以用单一方案覆盖全部负载。）
- 阶段「开放问题」：开放问题包括投机解码/MTP 在批量与长上下文下收益的量化边界；PD 分离与 PD 复用如何按负载选择；KV 分层/池化如何兼顾命中率、隔离与一致性；长 CoT/并行采样/Agent 会话如何定义与保障任务级 SLO；多租户共享前缀缓存的安全与公平；端侧与云端在质量、延迟、隐私间的路由准则。（局限：这些问题需要真实生产负载与可复现实验，现有公开报告多来自特定模型与硬件配置。）

## 岗位路径出现位置

- AI Infra 工程师（`ai-infra`）：进阶 · 推理引擎与内存优化
- 推理优化工程师（`inference`）：核心阶段 · 量化、投机解码与算子

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

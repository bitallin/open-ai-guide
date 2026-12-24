# 写作简报 · 模型家族与结构设计

- 主题 ID：`core.arch.families`
- 所属方向：`core.arch` · Transformer 与模型架构
- 主题页文件：`src/content/handbook/core/arch/families.md`
- 单元目录：`src/content/handbook/core/arch/families/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.arch.block, core.arch.efficient
- 相关主题：core.arch.moe, core.pretrain.reports, core.token.vocab
- 方向调研笔记：`docs/core-theory/research/core.arch.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

模型家族记录架构选择如何固化为设计配方：encoder-only（BERT）、encoder-decoder（T5）与 decoder-only（GPT/Llama）的分化；Llama 式 RMSNorm、SwiGLU、RoPE、无偏置与 GQA 成为开源稠密基线，Qwen、Gemma、Mistral 在此基础上调整词表、归一化与混合注意力；DeepSeek、Mixtral 则代表稀疏 MoE 路线。对比报告可揭示数据、规模与工程细节对能力的影响。

## 本模块知识单元（按顺序写独立文件）

### 1. 三类主干：encoder-only、encoder-decoder、decoder-only（`core.arch.families.taxonomy`）
- 文件：`src/content/handbook/core/arch/families/taxonomy.md`
- order：1
- 摘要：BERT 类编码器适合理解与嵌入，T5 类编码器-解码器适合条件生成，GPT 类解码器以自回归下一个 token 预测统一生成与上下文学习。系统比较显示 decoder-only 在大规模零样本泛化上更具扩展性，成为当前通用基座主流。
- 必须覆盖的要点：
  - encoder-only 用双向注意力与 MLM，擅长分类、抽取与表示
  - encoder-decoder 用交叉注意力，适合翻译、摘要等输入输出分离任务
  - decoder-only 用因果注意力与自回归目标，可直接复用 KV 缓存与提示
  - 架构与预训练目标的比较需控制参数量、数据与训练步数
- 绑定来源 ID：bert-2018、arch-objective-2022

### 2. Llama 式解码器配方（`core.arch.families.llama-recipe`）
- 文件：`src/content/handbook/core/arch/families/llama-recipe.md`
- order：2
- 摘要：Llama 将多项改进整合为简洁基线：Pre-RMSNorm、SwiGLU FFN、RoPE 位置编码、去掉偏置项，并使用 BPE 词表；Llama 2 引入 GQA，Llama 3 扩大词表至 128K、训练约 15T token 并采用分组查询注意力。
- 必须覆盖的要点：
  - RMSNorm 加 SwiGLU 加 RoPE 加无偏置线性层构成现代 decoder block
  - Llama 2 的 70B 模型用 GQA 降低 80 层模型的推理缓存
  - Llama 3 词表扩至 128K、训练约 15T token，并逐步扩展到长上下文
  - 配方趋同降低复现门槛，但数据与训练细节仍决定性能差异
- 绑定来源 ID：llama-2023、llama3-2024

### 3. 稠密与 MoE 家族的分化（`core.arch.families.dense-vs-moe`）
- 文件：`src/content/handbook/core/arch/families/dense-vs-moe.md`
- order：3
- 摘要：Qwen、Gemma、Phi、OLMo 等以稠密模型为主，通过词表大小、局部与全局注意力交替、蒸馏与小模型数据质量形成差异；Mixtral、DeepSeek-V2/V3、Qwen3 的 MoE 版本则用稀疏激活扩大容量。两者在部署成本、显存占用与训练稳定性上各有取舍。
- 必须覆盖的要点：
  - Qwen2 与 Qwen2.5 采用 151K 词表、GQA 与多种尺寸的稠密系列
  - Gemma 2 交替滑动窗口与全局注意力，并以蒸馏提升小模型
  - Mixtral 与 DeepSeek-V3 以稀疏专家降低激活计算，但显存需求高
  - MoE 总参/激活比与专家并行拓扑决定服务成本
- 绑定来源 ID：qwen2-2024、mixtral-2024

### 4. 设计维度与消融证据（`core.arch.families.design`）
- 文件：`src/content/handbook/core/arch/families/design.md`
- order：4
- 摘要：实际模型在深度宽度比、头维度、词表、FFN 倍率、位置方案、上下文长度与注意力变体上做大量消融。此类选择并非孤立：词表影响嵌入参数量与序列长度，GQA 影响精度与缓存，深度影响稳定性；公开报告与受控实验（如 Pythia、OLMo）提供可复现证据。
- 必须覆盖的要点：
  - 深度宽度比、头数与 FFN 倍率决定容量分布，需与算力匹配
  - 大词表降低序列长度但增大嵌入与 softmax 参数，需联合调参
  - 长上下文依赖位置编码、注意力实现与训练数据共同支持
  - 开放模型报告（Pythia、OLMo）提供训练检查点与消融，便于归因
- 绑定来源 ID：pythia-2023、olmo-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `llama-2023` · paper · 2023 · LLaMA: Open and Efficient Foundation Language Models — Touvron et al.；技术报告（预印本）；RMSNorm+SwiGLU+RoPE 无偏置解码器配方 https://arxiv.org/abs/2302.13971
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783
- `qwen3-2025` · report · 2025 · Qwen3 Technical Report — Qwen Team；技术报告（预印本）；2025 年开放模型，MoE/稠密系列与思考模式 https://arxiv.org/abs/2505.09388

单元绑定来源：
- `arch-objective-2022` · paper · 2022 · What Language Model Architecture and Pretraining Objective Work Best for Zero-Shot Generalization? — Wang et al.；同行评议（ICML 2022）；系统比较架构与目标对零样本泛化 https://arxiv.org/abs/2204.05832
- `bert-2018` · paper · 2018 · BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding — Devlin et al.；同行评议（NAACL 2019）；MLM 预训练与 WordPiece 分词实践 https://arxiv.org/abs/1810.04805
- `llama-2023` · paper · 2023 · LLaMA: Open and Efficient Foundation Language Models — Touvron et al.；技术报告（预印本）；RMSNorm+SwiGLU+RoPE 无偏置解码器配方 https://arxiv.org/abs/2302.13971
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783
- `mixtral-2024` · report · 2024 · Mixtral of Experts — Jiang et al.；技术报告（预印本）；开源稀疏 MoE（8x7B）代表 https://arxiv.org/abs/2401.04088
- `olmo-2024` · paper · 2024 · OLMo: Accelerating the Science of Language Models — Groeneveld et al.；预印本；开放数据、代码、日志与检查点的端到端语言模型 https://arxiv.org/abs/2402.00838
- `pythia-2023` · paper · 2023 · Pythia: A Suite for Analyzing Large Language Models Across Training and Scaling — Biderman et al.；预印本；多规模开放模型与训练检查点套件，用于研究训练动态 https://arxiv.org/abs/2304.01373
- `qwen2-2024` · report · 2024 · Qwen2 Technical Report — Qwen Team；技术报告（预印本）；含 151K 词汇与 GQA 的开放模型系列 https://arxiv.org/abs/2407.10671

## 技术演进上下文

- 阶段「早期方法」：2017 年 Transformer 以多头自注意力、前馈网络、残差与 LayerNorm 替代循环，编码器—解码器在翻译上训练更快、质量更高。随后 BERT 用双向编码器加 MLM、GPT 用因果解码器加自回归、T5 用编码器—解码器加 span corruption，形成三类主干，各自在理解、生成与迁移任务上验证可行性。（局限：早期模型上下文仅数百到数千 token，深层 Post-LN 训练不稳，长序列计算昂贵。）
- 阶段「技术突破」：FlashAttention 以 IO 感知分块实现精确注意力加速；Pre-LN 与 RMSNorm 让深层训练稳定；RoPE 与 GQA 成为解码器标准配置；稀疏 MoE（Switch、GShard）在固定激活计算下扩大总容量；GPT-3 与 Llama 证明 decoder-only 自回归可扩展为通用基座。（局限：FlashAttention 不改变二次复杂度，MoE 引入通信与负载均衡难题，长上下文仍需外推方法。）
- 阶段「方法分化」：模型在架构上分化为多条路线：稠密 decoder（Llama、Qwen、Gemma）追求稳定配方与工程效率；MoE（Mixtral、DeepSeek-V2/V3）追求稀疏容量；长序列方向分化出滑窗与稀疏注意力、线性注意力、SSM（Mamba）与混合架构（Jamba），并探索 MLA 等 KV 压缩与无分词器字节模型。（局限：各路线评测口径不一，稀疏模型显存与通信成本高，线性与 SSM 在检索任务上仍有差距。）
- 阶段「当前主流」：当前开源与产业基座以 decoder-only 加 Pre-RMSNorm、SwiGLU、RoPE 为主干，配合 GQA 与 FlashAttention 内核；大模型广泛采用 MoE（DeepSeek-V3、Mixtral、Qwen3 MoE）与长上下文扩展（YaRN、长文档 mid-training）。稠密与 MoE 并存，按部署成本与任务选择。（局限：配方趋同但数据与训练细节不可比，长上下文与推理稳定性仍依赖大量工程调优。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：核心阶段 · Transformer 架构与规模设计
- AI Infra 工程师（`ai-infra`）：核心阶段 · 训练效率与 RL 训练系统
- 推理优化工程师（`inference`）：进阶 · 模型架构与长上下文优化

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

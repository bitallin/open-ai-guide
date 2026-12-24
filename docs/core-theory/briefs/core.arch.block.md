# 写作简报 · Transformer 块与归一化

- 主题 ID：`core.arch.block`
- 所属方向：`core.arch` · Transformer 与模型架构
- 主题页文件：`src/content/handbook/core/arch/block.md`
- 单元目录：`src/content/handbook/core/arch/block/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.dl.neural, core.arch.attention
- 相关主题：core.arch.position, core.pretrain.optim, core.arch.families
- 方向调研笔记：`docs/core-theory/research/core.arch.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

Transformer 块由多头注意力、前馈网络、残差连接与归一化组成，深度堆叠形成主干。归一化位置（Post-LN 与 Pre-LN）、归一化类型（LayerNorm 与 RMSNorm）、门控 FFN（SwiGLU）、残差缩放与初始化共同决定训练稳定性与深度可扩展性，也是不同模型家族差异的主要来源之一。

## 本模块知识单元（按顺序写独立文件）

### 1. 残差流与块结构（`core.arch.block.residual`）
- 文件：`src/content/handbook/core/arch/block/residual.md`
- order：1
- 摘要：每个子层（注意力或 FFN）输出加上输入形成残差连接，使梯度可沿恒等路径回传；注意力与 FFN 交替堆叠 L 层，构成宽度 d_model、深度 L 的主干。残差流也是机制可解释性研究的核心对象。
- 必须覆盖的要点：
  - 子层更新为 x 加上 LN(x) 经 F 后的输出，残差连接缓解深层梯度消失
  - FFN 通常先升维至约 4d 再降回，占参数与计算的大部分
  - 层数、宽度、头数与 FFN 倍率共同决定参数量与训练成本
  - 残差流承载跨层累积信息，是 logit lens 与探针分析的基础
- 绑定来源 ID：vaswani-2017、ba-2016

### 2. Post-LN、Pre-LN 与归一化稳定性（`core.arch.block.norm-placement`）
- 文件：`src/content/handbook/core/arch/block/norm-placement.md`
- order：2
- 摘要：原始 Transformer 将归一化放在残差相加之后（Post-LN），深层训练需要细致 warmup；Pre-LN 把归一化移到子层输入，梯度更稳定、可训练更深模型，成为 GPT-3 之后的主流，但深层尾部表示可能欠规范。
- 必须覆盖的要点：
  - Post-LN 在残差相加后归一化，深层梯度范数易爆炸并依赖 warmup
  - Pre-LN 在子层输入归一化，恒等通路使梯度稳定、收敛更快
  - Pre-LN 深层模型最后一层输出方差偏大，常需额外 final LN
  - DeepNorm 通过残差缩放与初始化在 Post-LN 下扩展至千层
- 绑定来源 ID：preln-2022、deepnet-2022

### 3. LayerNorm、RMSNorm 与 QK-Norm（`core.arch.block.norm-type`）
- 文件：`src/content/handbook/core/arch/block/norm-type.md`
- order：3
- 摘要：LayerNorm 对特征维做均值中心化与方差归一；RMSNorm 仅除以均方根，减少统计量与计算，在 Llama 等模型中替代 LayerNorm。QK-Norm 对查询、键做归一化，抑制注意力 logits 幅值增长，提升训练稳定性。
- 必须覆盖的要点：
  - LayerNorm 学习缩放与偏移，逐 token 归一化隐藏状态
  - RMSNorm 去掉均值项与偏置，按均方根缩放，计算更省且效果可比
  - QK-Norm 归一化 Q/K 使 logits 尺度不随训练失控，常配可学习温度
  - 归一化位置与类型需和权重初始化、残差缩放联合选择
- 绑定来源 ID：rmsnorm-2019、qknorm-2020

### 4. 前馈网络、激活与 SwiGLU（`core.arch.block.ffn`）
- 文件：`src/content/handbook/core/arch/block/ffn.md`
- order：4
- 摘要：FFN 对每个位置独立做两层线性变换与非线性激活，是模型参数的主要载体。从 ReLU/GELU 到 SwiGLU 门控变体，门控提升表达与优化效率；为保持参数量，SwiGLU 的中间维度常按约 8/3 倍而非 4 倍调整。
- 必须覆盖的要点：
  - 标准 FFN 为 max(0, xW1)W2；门控变体 SwiGLU 用 SiLU(xW) 逐元素乘 xV
  - 门控增加一组投影，需调整中间维以保持与标准 FFN 参数量相当
  - MoE 模型将 FFN 替换为多个专家，注意力部分仍共享
  - 激活函数选择影响训练动力学，但权重初始化与归一化同样关键
- 绑定来源 ID：glu-2020、llama-2023

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `preln-2022` · paper · 2020 · On Layer Normalization in the Transformer Architecture — Xiong et al.；同行评议（ICML 2020）；分析 Post-LN 训练困难并系统采用 Pre-LN https://arxiv.org/abs/2002.04745
- `rmsnorm-2019` · paper · 2019 · Root Mean Square Layer Normalization — Zhang, Sennrich；同行评议（NeurIPS 2019）；RMSNorm 去掉均值中心化，Llama 等主流采用 https://arxiv.org/abs/1910.07467
- `glu-2020` · paper · 2020 · GLU Variants Improve Transformer — Shazeer；预印本；SwiGLU 等门控前馈变体，成为现代 FFN 默认选择 https://arxiv.org/abs/2002.05202

单元绑定来源：
- `ba-2016` · paper · 2016 · Layer Normalization — Jimmy Lei Ba, Jamie Ryan Kiros, Geoffrey E. Hinton；预印本；层归一化及其在 RNN 中的应用 https://arxiv.org/abs/1607.06450
- `deepnet-2022` · paper · 2022 · DeepNet: Scaling Transformers to 1,000 Layers — Wang et al.；预印本；DeepNorm 残差缩放以稳定百层 Transformer https://arxiv.org/abs/2203.00555
- `glu-2020` · paper · 2020 · GLU Variants Improve Transformer — Shazeer；预印本；SwiGLU 等门控前馈变体，成为现代 FFN 默认选择 https://arxiv.org/abs/2002.05202
- `llama-2023` · paper · 2023 · LLaMA: Open and Efficient Foundation Language Models — Touvron et al.；技术报告（预印本）；RMSNorm+SwiGLU+RoPE 无偏置解码器配方 https://arxiv.org/abs/2302.13971
- `preln-2022` · paper · 2020 · On Layer Normalization in the Transformer Architecture — Xiong et al.；同行评议（ICML 2020）；分析 Post-LN 训练困难并系统采用 Pre-LN https://arxiv.org/abs/2002.04745
- `qknorm-2020` · paper · 2020 · Query-Key Normalization for Transformers — Henry et al.；同行评议（EMNLP Findings 2020）；对 Q/K 做归一化以稳定注意力 logits https://arxiv.org/abs/2010.04245
- `rmsnorm-2019` · paper · 2019 · Root Mean Square Layer Normalization — Zhang, Sennrich；同行评议（NeurIPS 2019）；RMSNorm 去掉均值中心化，Llama 等主流采用 https://arxiv.org/abs/1910.07467
- `vaswani-2017` · paper · 2017 · Attention Is All You Need — Ashish Vaswani et al.；同行评议；Transformer 原始论文 https://arxiv.org/abs/1706.03762

## 技术演进上下文

- 阶段「早期方法」：2017 年 Transformer 以多头自注意力、前馈网络、残差与 LayerNorm 替代循环，编码器—解码器在翻译上训练更快、质量更高。随后 BERT 用双向编码器加 MLM、GPT 用因果解码器加自回归、T5 用编码器—解码器加 span corruption，形成三类主干，各自在理解、生成与迁移任务上验证可行性。（局限：早期模型上下文仅数百到数千 token，深层 Post-LN 训练不稳，长序列计算昂贵。）
- 阶段「核心瓶颈」：参数与上下文继续扩大后，注意力二次计算和 KV 缓存成为显存与带宽瓶颈；Post-LN 深网梯度不稳定，位置编码限制长度外推；稠密模型每 token 激活全部参数，训练与推理成本随规模线性上升。这些瓶颈推动高效注意力、归一化改进与稀疏化三条路线。（局限：精确注意力仍受 token 数平方限制，长上下文质量与外推能力未被根本解决。）
- 阶段「当前主流」：当前开源与产业基座以 decoder-only 加 Pre-RMSNorm、SwiGLU、RoPE 为主干，配合 GQA 与 FlashAttention 内核；大模型广泛采用 MoE（DeepSeek-V3、Mixtral、Qwen3 MoE）与长上下文扩展（YaRN、长文档 mid-training）。稠密与 MoE 并存，按部署成本与任务选择。（局限：配方趋同但数据与训练细节不可比，长上下文与推理稳定性仍依赖大量工程调优。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：核心阶段 · Transformer 架构与规模设计
- 大模型数据工程师（`data`）：先修知识
- 大模型后训练工程师（`posttraining`）：先修知识
- 多模态算法工程师（`multimodal`）：先修知识
- AI Infra 工程师（`ai-infra`）：先修知识
- 推理优化工程师（`inference`）：核心阶段 · Transformer 推理与硬件基础
- RAG 与搜索算法工程师（`rag-search`）：先修知识
- LLM 应用工程师（`llm-app`）：先修知识
- Agent 应用工程师（`agent-app`）：先修知识
- Agent Harness 工程师（`agent-harness`）：先修知识
- AI 评估与安全工程师（`eval-safety`）：先修知识
- 对齐与可解释性研究员（`alignment-research`）：核心阶段 · 表征与机制可解释性
- 具身智能算法工程师（`embodied`）：先修知识
- 数学与 AI 基础理论（`foundations`）：进阶 · 大模型架构与训练理论

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

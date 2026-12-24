# 写作简报 · 对比学习与跨模态对齐

- 主题 ID：`core.mm.alignment`
- 所属方向：`core.mm` · 多模态与生成模型
- 主题页文件：`src/content/handbook/core/mm/alignment.md`
- 单元目录：`src/content/handbook/core/mm/alignment/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.ml.representation, fnd.dl.neural
- 相关主题：core.mm.vision, core.mm.vlm, core.mm.unified, fnd.math.information
- 方向调研笔记：`docs/core-theory/research/core.mm.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

对比学习把图像与文本映射到共享嵌入空间，使匹配图文靠近、不匹配远离。CLIP 用 4 亿图文对与 InfoNCE 建立零样本能力，ALIGN 证明噪声数据可规模化，SigLIP 以 sigmoid 损失改进效率；但对比目标偏重词袋匹配，对组合、否定与细粒度关系有限。

## 本模块知识单元（按顺序写独立文件）

### 1. CLIP：双编码器与 InfoNCE（`core.mm.alignment.clip`）
- 文件：`src/content/handbook/core/mm/alignment/clip.md`
- order：1
- 摘要：CLIP 分别用图像编码器与文本编码器得到向量，在一个批内做对称对比学习：正确配对的余弦相似度升高，其余图文对降低。训练后可把任意文本提示当分类器权重，实现零样本识别。
- 必须覆盖的要点：
  - 损失为对称 InfoNCE：图像到文本与文本到图像两个方向的交叉熵之和
  - 批内负样本是关键，温度参数控制 softmax 锐度，大 batch 提供更多负例
  - 零样本分类把类别名填入“a photo of a {label}”等模板，取相似度最高者
  - 目标重视全局相似度，对象数量、空间关系和否定词常被忽略
- 绑定来源 ID：clip-2021

### 2. ALIGN：噪声数据的规模化（`core.mm.alignment.align`）
- 文件：`src/content/handbook/core/mm/alignment/align.md`
- order：2
- 摘要：ALIGN 用约 18 亿条未经严格清洗的 alt-text 图文对训练双塔对比模型，证明数据规模可抵消标签噪声；它把对比学习从精心筛选的数据推向网络规模，推动了后续多模态预训练。
- 必须覆盖的要点：
  - 数据来自网页 alt-text，规模比人工整理数据集大两个数量级，噪声显著
  - 采用双塔编码器与对比损失，训练目标与 CLIP 类似但强调数据扩展
  - 规模带来零样本与检索能力，也说明质量过滤并非缩放的必要条件
  - 噪声 caption 往往只描述部分对象，学到的是概要级语义而非细节
- 绑定来源 ID：align-2021

### 3. SigLIP：sigmoid 损失与编码器演进（`core.mm.alignment.siglip`）
- 文件：`src/content/handbook/core/mm/alignment/siglip.md`
- order：3
- 摘要：SigLIP 用成对 sigmoid 二分类损失替代 softmax 对比损失，无需批内全局归一化，对 batch size 更不敏感；SigLIP 2 增加多语言与定位能力。
- 必须覆盖的要点：
  - 每个图文对独立预测是否匹配，避免 softmax 需要聚合全批计算的限制
  - 用可学习偏置与温度校准 logits，小 batch 下也更稳定
  - SigLIP 2 加入多语言数据、定位任务与稠密特征蒸馏，提升文档与分割表现
  - 对比式视觉塔只给全局/局部嵌入，仍需与生成式解码器或 LLM 对接
- 绑定来源 ID：siglip-2023、siglip2-2025

### 4. 对比对齐的局限与生成式替代（`core.mm.alignment.limits`）
- 文件：`src/content/handbook/core/mm/alignment/limits.md`
- order：4
- 摘要：对比学习学到的是可分的共享嵌入，而非可生成或可精细推理的表示：它容易受词袋偏差影响，也难表达细粒度计数、空间与否定。生成式/描述式对齐与自回归多模态预训练试图补足这一缺口。
- 必须覆盖的要点：
  - 对比目标对 caption 中未出现的对象不敏感，可出现“看见关键词就匹配”
  - 组合泛化、属性绑定、否定与关系推理是 CLIP 类模型的系统弱点
  - BLIP 类方法加入图文匹配、生成与对比多重目标；Emu 等用生成式预训练直接对齐序列
  - 实际 VLM 常叠加 caption、定位与指令数据，不再只依赖单一对比损失
- 绑定来源 ID：siglip2-2025、emu-2023

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `clip-2021` · paper · 2021 · Learning Transferable Visual Models From Natural Language Supervision — Radford et al.；同行评议；对比学习图文双编码器与零样本分类 https://arxiv.org/abs/2103.00020
- `align-2021` · paper · 2021 · Scaling Up Visual and Vision-Language Representation Learning With Noisy Text Supervision — Jia et al.；同行评议；10 亿级噪声 alt-text 对扩展对比学习 https://arxiv.org/abs/2102.05918
- `siglip-2023` · paper · 2023 · Sigmoid Loss for Language Image Pre-Training — Zhai et al.；同行评议；成对 sigmoid 损失替代 softmax 对比损失 https://arxiv.org/abs/2303.15343

单元绑定来源：
- `align-2021` · paper · 2021 · Scaling Up Visual and Vision-Language Representation Learning With Noisy Text Supervision — Jia et al.；同行评议；10 亿级噪声 alt-text 对扩展对比学习 https://arxiv.org/abs/2102.05918
- `clip-2021` · paper · 2021 · Learning Transferable Visual Models From Natural Language Supervision — Radford et al.；同行评议；对比学习图文双编码器与零样本分类 https://arxiv.org/abs/2103.00020
- `emu-2023` · paper · 2023 · Emu: Generative Pretraining in Multimodality — Sun et al.；同行评议；将视觉编码与文本交错的自回归多模态生成 https://arxiv.org/abs/2307.05222
- `siglip-2023` · paper · 2023 · Sigmoid Loss for Language Image Pre-Training — Zhai et al.；同行评议；成对 sigmoid 损失替代 softmax 对比损失 https://arxiv.org/abs/2303.15343
- `siglip2-2025` · paper · 2025 · SigLIP 2: Multilingual Vision-Language Encoders with Improved Semantic Understanding, Localization, and Dense Features — Tschannen et al.；预印本；多语言、定位与稠密特征的视觉语言编码器 https://arxiv.org/abs/2502.14786

## 技术演进上下文

- 阶段「理论基础」：表示学习与对比目标把不同模态映射到共同嵌入空间，扩散与流匹配提供从噪声生成复杂分布的连续过程，自回归语言模型则通过离散 token 统一序列建模；这些理论共同回答“如何对齐”和“如何生成”两个基本问题。（局限：对比表示偏向全局语义、生成目标偏向像素/波形保真，两者目标不一致，统一建模缺少成熟理论。）
- 阶段「早期方法」：ViT 将 Transformer 引入视觉，CLIP/ALIGN 用大规模图文对比学习实现零样本识别，DDPM 与潜空间扩散 LDM 奠定图像生成，Whisper 以弱监督统一语音识别，Flamingo 与 BLIP-2 探索把视觉接入语言模型。（局限：多为专用模型或两阶段拼接，视觉接口简陋，分辨率固定，长视频与实时音频尚未覆盖。）
- 阶段「方法分化」：对齐上分为对比学习（CLIP/SigLIP）与生成式/描述式对齐；生成上分为扩散/流匹配与自回归离散 token；架构上分为以 LLaVA/Qwen-VL 为代表的理解中心 VLM，以及 Chameleon、Janus、Transfusion 等统一模型与模块化任意到任意系统。（局限：各路线评测口径不同，难直接比较；统一模型在理解与生成之间、模块化系统在误差传播上面临权衡。）

## 岗位路径出现位置

- 大模型数据工程师（`data`）：进阶 · 多模态与领域数据
- 大模型后训练工程师（`posttraining`）：进阶 · 多模态与领域后训练
- 多模态算法工程师（`multimodal`）：核心阶段 · 视觉表示与跨模态对齐
- RAG 与搜索算法工程师（`rag-search`）：先修知识
- Agent Harness 工程师（`agent-harness`）：先修知识
- AI 评估与安全工程师（`eval-safety`）：先修知识
- 对齐与可解释性研究员（`alignment-research`）：先修知识
- 具身智能算法工程师（`embodied`）：核心阶段 · 感知、表征与交互基础

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

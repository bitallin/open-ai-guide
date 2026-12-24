# 写作简报 · Transformer 理论与分析

- 主题 ID：`core.arch.theory`
- 所属方向：`core.arch` · Transformer 与模型架构
- 主题页文件：`src/content/handbook/core/arch/theory.md`
- 单元目录：`src/content/handbook/core/arch/theory/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.arch.attention, fnd.math.linear
- 相关主题：core.arch.block, core.token.repr, ev.safe.mech, ev.res.method
- 方向调研笔记：`docs/core-theory/research/core.arch.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

Transformer 理论试图解释其表达力、归纳偏置与可学习性：注意力网络能模拟图灵完备或电路类计算，但纯注意力会随深度秩塌缩；残差、MLP 与多头结构提供冗余。经验理论关注归纳头、长度泛化、捷径解与知识存储，机制可解释性则把注意力子图与特定算法对应。理论结论常依赖简化模型与特定假设，与大规模训练现实仍有距离。

## 本模块知识单元（按顺序写独立文件）

### 1. 表达力与计算模型（`core.arch.theory.expressivity`）
- 文件：`src/content/handbook/core/arch/theory/expressivity.md`
- order：1
- 摘要：研究者用形式语言与电路类刻画 Transformer：RASP 把注意力视为可编程的序列运算，证明固定深度下可模拟特定算法；另一些工作将 Transformer 与自动机、布尔电路比较。结论依赖精度、层数、注意力是否硬对齐等假设，不能简单说可计算一切。
- 必须覆盖的要点：
  - RASP 以 select 与 aggregate 原语描述注意力程序，需固定头数与位置编码
  - 固定精度与深度下注意力可表达特定电路类函数，而非任意图灵计算
  - 自动机与形式语言结果常假设硬注意力或特定位置编码
  - 理论构造通常不计可训练性，表达力不等于优化可发现
- 绑定来源 ID：rasp-2021、shortcuts-2022

### 2. 秩塌缩与深层退化（`core.arch.theory.collapse`）
- 文件：`src/content/handbook/core/arch/theory/collapse.md`
- order：2
- 摘要：无残差与 MLP 的纯注意力堆叠会使表示秩随深度双指数下降，所有 token 趋于同质；残差连接、MLP、多头与归一化是避免退化的关键。该结果解释了为什么现代 Transformer 必须保留残差流与逐位置非线性。
- 必须覆盖的要点：
  - 纯注意力反复矩阵乘使输出秩随层数指数衰减，token 表示趋同
  - 残差连接保留恒等路径，MLP 提供逐位置非线性，打破秩塌缩
  - 注意力熵、头多样性与梯度可解释性并不等价
  - 该分析基于简化无残差模型，其结论需谨慎外推到实际架构
- 绑定来源 ID：attention-rank-2021

### 3. 归纳头、上下文学习与机理电路（`core.arch.theory.circuits`）
- 文件：`src/content/handbook/core/arch/theory/circuits.md`
- order：3
- 摘要：小模型在训练中出现归纳头：某位置关注前缀中相同 token 之后的位置，从而完成模式补全；归纳头的出现与上下文学习能力的跃升相关。后续工作用注意力电路、路径修补等方法定位事实回忆、算术与复制机制，但电路发现仍受可解释性工具可靠性限制。
- 必须覆盖的要点：
  - 归纳头由上一 token 头与匹配头组成，实现从前缀重复模式补全下一 token
  - 在训练过程中归纳头的形成与上下文学习能力提升时间相关
  - 注意力电路与激活、权重分析可将任务分解为可检验子机制
  - 相关不等于因果，需做消融、激活修补与多模型复验
- 绑定来源 ID：induction-heads-2022、physics-lm-2023

### 4. 长度泛化、捷径与知识存储（`core.arch.theory.generalization`）
- 文件：`src/content/handbook/core/arch/theory/generalization.md`
- order：4
- 摘要：Transformer 在训练长度外推上常失败：位置编码与注意力模式导致分布外脆弱。捷径学习让模型用短程序而非一般算法拟合自动机，损害长度泛化；Physics of Language Models 用可控序列揭示知识存储与提取的条件；这些结果影响长上下文与推理架构设计。
- 必须覆盖的要点：
  - 模型可学到只对训练长度有效的捷径解，外推时突然失效
  - 位置编码、循环状态与训练分布决定长度泛化边界
  - 知识提取受共现结构、数据增强与推理链长度影响
  - 理论解释需与缩放实验、可复现消融相互校验
- 绑定来源 ID：shortcuts-2022、physics-lm-2023

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `attention-rank-2021` · paper · 2021 · Attention is Not All You Need: Pure Attention Loses Rank Doubly Exponentially with Depth — Dong et al.；同行评议（ICML 2021）；无残差/MLP 时注意力秩双指数衰减 https://arxiv.org/abs/2103.03404
- `rasp-2021` · paper · 2021 · Thinking Like Transformers — Weiss et al.；同行评议（ICML 2021）；RASP 编程模型刻画 Transformer 的计算能力 https://arxiv.org/abs/2106.06981
- `induction-heads-2022` · paper · 2022 · In-context Learning and Induction Heads — Olsson et al.；预印本/工程报告；归纳头与上下文学习机制 https://arxiv.org/abs/2209.11895

单元绑定来源：
- `attention-rank-2021` · paper · 2021 · Attention is Not All You Need: Pure Attention Loses Rank Doubly Exponentially with Depth — Dong et al.；同行评议（ICML 2021）；无残差/MLP 时注意力秩双指数衰减 https://arxiv.org/abs/2103.03404
- `induction-heads-2022` · paper · 2022 · In-context Learning and Induction Heads — Olsson et al.；预印本/工程报告；归纳头与上下文学习机制 https://arxiv.org/abs/2209.11895
- `physics-lm-2023` · paper · 2023 · Physics of Language Models: Part 3.1, Knowledge Storage and Extraction — Allen-Zhu, Li；预印本；以可控实验研究语言模型如何存储与提取知识 https://arxiv.org/abs/2309.14316
- `rasp-2021` · paper · 2021 · Thinking Like Transformers — Weiss et al.；同行评议（ICML 2021）；RASP 编程模型刻画 Transformer 的计算能力 https://arxiv.org/abs/2106.06981
- `shortcuts-2022` · paper · 2022 · Transformers Learn Shortcuts to Automata — Liu et al.；同行评议（ICLR 2023）；Transformer 对自动机的捷径学习与长度泛化 https://arxiv.org/abs/2210.10749

## 技术演进上下文

- 阶段「前沿探索」：前沿探索包括混合 SSM 与注意力架构、动态字节分块的无分词器模型、更大规模 MoE 与无辅助损失路由、FP8 训练、MLA 与多 token 预测，以及通过 QK-Norm、logit soft-capping 等提升稳定性。理论与可解释性研究尝试刻画长度泛化、归纳头与注意力电路，为架构搜索提供机制线索。（局限：多数新架构仅在有限规模验证，硬件效率与生态成熟度低，理论分析常依赖简化假设。）
- 阶段「开放问题」：开放问题包括：在固定训练与推理算力下，MoE、混合 SSM/注意力与稠密模型的最优边界是什么？如何在百万级上下文保持检索质量而不使成本失控？注意力能否被真正线性替代并保住复制与推理能力？Transformer 的表达力分析如何与规模化训练现实对齐、解释长度泛化与突现能力？（局限：现有基准、架构与理论假设不统一，跨路线比较缺少共同算力与任务口径。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：进阶 · 理论与训练诊断
- 大模型算法研究员（`researcher`）：核心阶段 · 模型理论、推理边界与实验方法
- 推理优化工程师（`inference`）：进阶 · 模型架构与长上下文优化
- 对齐与可解释性研究员（`alignment-research`）：进阶 · 机制解释与模型内部
- 数学与 AI 基础理论（`foundations`）：进阶 · 大模型架构与训练理论

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

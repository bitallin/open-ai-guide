# 写作简报 · 训练样本组织

- 主题 ID：`core.pretrain.batch`
- 所属方向：`core.pretrain` · 预训练与数据
- 主题页文件：`src/content/handbook/core/pretrain/batch.md`
- 单元目录：`src/content/handbook/core/pretrain/batch/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.pretrain.objective, core.token.algorithms
- 相关主题：core.pretrain.optim, core.pretrain.mixture, sys.train.data
- 方向调研笔记：`docs/core-theory/research/core.pretrain.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

训练样本组织把语料变成 GPU 可消费的批次：序列打包、文档边界掩码、padding 与截断、全局批大小与梯度累积、数据排序与采样温度都会影响有效上下文、吞吐与泛化。跨文档注意力泄漏、长文本切分、packing 效率与可复现随机种子是工程关键；批大小又与学习率、优化稳定性耦合。

## 本模块知识单元（按顺序写独立文件）

### 1. 批大小、梯度累积与 microbatch（`core.pretrain.batch.composition`）
- 文件：`src/content/handbook/core/pretrain/batch/composition.md`
- order：1
- 摘要：全局批大小是每步更新所用样本或 token 总数，由每卡 microbatch、数据并行度与梯度累积步数相乘得到。它决定梯度噪声与优化步数，也受显存限制；需与学习率、序列长度和并行策略联合调整，序列变长时同样样本数对应更多 token。
- 必须覆盖的要点：
  - 全局批大小等于每卡 microbatch 乘数据并行度再乘梯度累积步数
  - 按样本计数与按 token 计数在大序列长下差异显著，报告需说明口径
  - 梯度累积用时间换显存，等价于更大批量但需注意 BatchNorm 等统计
  - 批大小与学习率对应梯度噪声，过大批量会降低每步信息量
- 绑定来源 ID：critical-batch-2018、dont-decay-2017

### 2. 序列打包、文档边界与注意力掩码（`core.pretrain.batch.packing`）
- 文件：`src/content/handbook/core/pretrain/batch/packing.md`
- order：2
- 摘要：把多条短文档拼接成固定长度序列可减少 padding、提升吞吐，但必须用块对角或文档掩码阻止跨文档注意力，否则模型会学习到无关拼接关系。打包效率、边界 token 与 FIM 或长文本混排会影响训练信号与评测一致性。
- 必须覆盖的要点：
  - 把多条文档拼到固定长度可显著减少 padding 浪费并提升吞吐
  - 跨文档注意力泄漏会让模型利用无关拼接，需块对角或文档掩码
  - BOS/EOS 与分隔符把文档边界显式告诉模型
  - 打包会改变位置分布与有效上下文长度，需与位置编码和长上下文训练配合
- 绑定来源 ID：packing-2021、llama3-2024

### 3. 截断、切分与长文本策略（`core.pretrain.batch.truncation`）
- 文件：`src/content/handbook/core/pretrain/batch/truncation.md`
- order：3
- 摘要：超长文档需截断或切分，短文档需 padding 或拼接；截断位置与段落边界影响连贯性、长上下文能力与评测。长上下文训练常采用文档级打包、分块注意力与渐进长度扩展；评测需区分真实长文档推理与拼接噪声。
- 必须覆盖的要点：
  - 随机截断会丢失文档结尾信息，可按段落或结构边界切分
  - 长上下文训练常采用逐步增加序列长度的课程与对应位置编码调整
  - padding 需使用 attention mask 隔离，避免影响损失与归一化统计
  - 评测长上下文需控制文档来源，区分真实长文档与拼接片段
- 绑定来源 ID：llama3-2024、yarn-2023

### 4. 数据顺序、采样与可复现性（`core.pretrain.batch.ordering`）
- 文件：`src/content/handbook/core/pretrain/batch/ordering.md`
- order：4
- 摘要：预训练数据通常打乱后流式读取，但采样温度、域混合比例、文件顺序与 epoch 边界会影响模型看到的数据分布。确定性种子、分片与检查点需记录数据位置，以支持中断恢复与消融复现；课程与退火阶段则有意改变顺序和配比。
- 必须覆盖的要点：
  - 流式数据加载常用 shuffle buffer 与确定性种子保证可复现
  - 采样温度控制领域混合的平滑程度，温度越低越接近静态配比
  - epoch 边界与数据重复会影响重复样本的记忆与暴露次数
  - 检查点需记录数据加载器状态，支持可靠续训与消融
- 绑定来源 ID：curriculum-survey-2021、dolma-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `packing-2021` · paper · 2021 · Efficient Sequence Packing without Cross-contamination: Accelerating Large Language Models without Impacting Performance — Krell et al.；预印本；序列拼接打包与跨样本污染问题 https://arxiv.org/abs/2107.02027
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783
- `critical-batch-2018` · paper · 2018 · An Empirical Model of Large-Batch Training — McCandlish et al.；预印本；梯度噪声尺度与临界批大小 https://arxiv.org/abs/1812.06162

单元绑定来源：
- `critical-batch-2018` · paper · 2018 · An Empirical Model of Large-Batch Training — McCandlish et al.；预印本；梯度噪声尺度与临界批大小 https://arxiv.org/abs/1812.06162
- `curriculum-survey-2021` · paper · 2021 · Curriculum Learning: A Survey — Wang et al.；预印本；课程学习定义、策略与分类综述 https://arxiv.org/abs/2101.10382
- `dolma-2024` · paper · 2024 · Dolma: an Open Corpus of Three Trillion Tokens for Language Model Pretraining Research — Soldaini et al.；同行评议（ACL 2024）；公开语料、处理流水线与许可文档 https://arxiv.org/abs/2402.00159
- `dont-decay-2017` · paper · 2017 · Don't Decay the Learning Rate, Increase the Batch Size — Smith et al.；同行评议（ICLR 2018）；学习率衰减与批大小等价性 https://arxiv.org/abs/1711.00489
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783
- `packing-2021` · paper · 2021 · Efficient Sequence Packing without Cross-contamination: Accelerating Large Language Models without Impacting Performance — Krell et al.；预印本；序列拼接打包与跨样本污染问题 https://arxiv.org/abs/2107.02027
- `yarn-2023` · paper · 2023 · YaRN: Efficient Context Window Extension of Large Language Models — Peng et al.；同行评议（ICLR 2024）；RoPE 维数分频缩放，兼顾长上下文与效率 https://arxiv.org/abs/2309.00071

## 技术演进上下文


## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：核心阶段 · 数据、混合与训练稳定性
- 大模型数据工程师（`data`）：核心阶段 · 配比、合成数据与课程

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

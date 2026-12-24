# 写作简报 · 数据清洗与质量控制

- 主题 ID：`core.pretrain.quality`
- 所属方向：`core.pretrain` · 预训练与数据
- 主题页文件：`src/content/handbook/core/pretrain/quality.md`
- 单元目录：`src/content/handbook/core/pretrain/quality/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.pretrain.sources
- 相关主题：core.pretrain.dedup, core.pretrain.mixture, core.pretrain.eval
- 方向调研笔记：`docs/core-theory/research/core.pretrain.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

清洗与质量控制把原始抓取转为可训练的文本：语言识别、正文抽取、长度与重复过滤、启发式规则与模型分类器逐层筛除低质或噪声内容。Gopher 规则、FineWeb 与 DCLM 的分类器显示质量过滤可显著提升基准，但过滤过严会损失多样性、长尾语言与创造力；质量与多样性的权衡本身需要消融与评测。

## 本模块知识单元（按顺序写独立文件）

### 1. 启发式过滤：语言、长度、符号与模板（`core.pretrain.quality.heuristics`）
- 文件：`src/content/handbook/core/pretrain/quality/heuristics.md`
- order：1
- 摘要：Gopher 等报告总结了可复现的启发式规则：语言识别置信度、文档长度、符号与数字比例、停用词比例、重复行与模板检测、URL 黑名单等。它们成本低、可解释，但阈值依赖语料，容易系统性过滤掉特定文体与少数语言。
- 必须覆盖的要点：
  - Gopher 规则覆盖语言 ID、文档长度、符号/数字/停用词比例
  - 重复行、重复 n-gram 与模板页检测可去掉样板与导航内容
  - 规则阈值过严会偏向百科式文本，损害对话、小说与代码
  - 规则需与语言、来源和分词器一起校准，避免一刀切
- 绑定来源 ID：gopher-2021、ccnet-2019

### 2. 正文抽取、格式规范化与内容保真（`core.pretrain.quality.extraction`）
- 文件：`src/content/handbook/core/pretrain/quality/extraction.md`
- order：2
- 摘要：网页抽取需去掉导航、广告与页脚，同时保留代码、公式、表格与换行。CCNet、C4、FineWeb 使用正文抽取与字符修复；过激清洗会破坏数学与代码格式，而规范化规则又需与分词器和训练目标对齐；抽取质量评估常依赖人工抽查与下游消融。
- 必须覆盖的要点：
  - 正文抽取识别主体内容并去除导航、广告、页脚等样板
  - 保留代码缩进、数学符号、表格与段落结构对推理能力重要
  - HTML 实体、Unicode 与空白规范化需与分词器规则一致
  - 抽取工具的输出分布变化会改变后续过滤与去重行为
- 绑定来源 ID：ccnet-2019、t5-2019

### 3. 模型化质量分类器与教育价值（`core.pretrain.quality.classifiers`）
- 文件：`src/content/handbook/core/pretrain/quality/classifiers.md`
- order：3
- 摘要：以正负样本训练 fastText 或 Transformer 分类器给文档打分，可捕捉启发式难以表达的语义质量；DCLM 的 fastText 分类器与 FineWeb-Edu 的教育价值分类器是代表。分类器易继承标注偏差、把某一文体当高质量，并需防止基准泄漏与过度筛选。
- 必须覆盖的要点：
  - 以正负样本训练轻量分类器，对文档质量连续打分
  - DCLM 用 fastText 分类器复现并比较不同过滤策略
  - FineWeb-Edu 以教育价值标签筛选，提升知识与推理基准
  - 分类器可能放大标注偏差、泄漏基准并压低文体多样性
- 绑定来源 ID：dclm-2024、fineweb-2024

### 4. 质量—多样性权衡与消融（`core.pretrain.quality.tradeoff`）
- 文件：`src/content/handbook/core/pretrain/quality/tradeoff.md`
- order：4
- 摘要：过滤能提升困惑度与基准，但过度过滤会缩小数据规模、偏向特定文体与语言并降低多样性，甚至损害罕见知识与创意任务。研究强调应在固定 token 预算或算力下做消融，同时报告过滤率、语言覆盖与下游指标，避免只报告有利的基准结果。
- 必须覆盖的要点：
  - 质量过滤提升平均困惑度，但可能移除长尾事实与少数语言
  - 过滤比例过高会缩小有效数据规模并增加重复曝光
  - 公平比较需固定算力或 token 预算并做多组消融
  - 应同时报告过滤率、语言/域覆盖与下游基准变化
- 绑定来源 ID：fineweb-2024、dclm-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `gopher-2021` · paper · 2021 · Scaling Language Models: Methods, Analysis & Insights from Training Gopher — Rae et al.；技术报告（预印本）；数据质量规则与 280B 模型系统评估 https://arxiv.org/abs/2112.11446
- `fineweb-2024` · paper · 2024 · The FineWeb Datasets: Decanting the Web for the Finest Text Data at Scale — Penedo et al.；预印本；15T token 开放网页语料与过滤消融 https://arxiv.org/abs/2406.17557
- `dclm-2024` · paper · 2024 · DataComp-LM: In search of the next generation of training sets for language models — Li et al.；预印本；受控数据配比与 fastText 质量分类器基线 https://arxiv.org/abs/2406.11794

单元绑定来源：
- `ccnet-2019` · paper · 2019 · CCNet: Extracting High Quality Monolingual Datasets from Web Crawl Data — Wenzek et al.；同行评议（LREC 2020）；Common Crawl 清洗与语言识别流水线 https://arxiv.org/abs/1911.00359
- `dclm-2024` · paper · 2024 · DataComp-LM: In search of the next generation of training sets for language models — Li et al.；预印本；受控数据配比与 fastText 质量分类器基线 https://arxiv.org/abs/2406.11794
- `fineweb-2024` · paper · 2024 · The FineWeb Datasets: Decanting the Web for the Finest Text Data at Scale — Penedo et al.；预印本；15T token 开放网页语料与过滤消融 https://arxiv.org/abs/2406.17557
- `gopher-2021` · paper · 2021 · Scaling Language Models: Methods, Analysis & Insights from Training Gopher — Rae et al.；技术报告（预印本）；数据质量规则与 280B 模型系统评估 https://arxiv.org/abs/2112.11446
- `t5-2019` · paper · 2019 · Exploring the Limits of Transfer Learning with a Unified Text-to-Text Transformer — Raffel et al.；同行评议（JMLR 2020）；T5 框架、span corruption 与 C4 语料 https://arxiv.org/abs/1910.10683

## 技术演进上下文

- 阶段「技术突破」：Chinchilla 用等算力超越 Gopher，GPT-4 展示可预测的能力扩展；Llama 系列以开放权重和 RMSNorm、SwiGLU、RoPE 等现代配方降低复现门槛；DeepSeek-V3、Mixtral 用 MoE 稀疏扩展；Dolma、FineWeb、DCLM 等公开万亿 token 级语料与受控基线，把数据策略变成可比较的研究对象。（局限：开放数据仍以网页为主，长尾与多语言不足；MoE 与超大模型服务成本高，评测可比性受污染影响。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：核心阶段 · 数据、混合与训练稳定性
- 大模型数据工程师（`data`）：核心阶段 · 语料来源、语言与分词基础

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

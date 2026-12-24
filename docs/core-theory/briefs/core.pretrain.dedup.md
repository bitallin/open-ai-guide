# 写作简报 · 去重、污染与隐私

- 主题 ID：`core.pretrain.dedup`
- 所属方向：`core.pretrain` · 预训练与数据
- 主题页文件：`src/content/handbook/core/pretrain/dedup.md`
- 单元目录：`src/content/handbook/core/pretrain/dedup/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.pretrain.sources, core.pretrain.quality
- 相关主题：ev.eval.dynamic, ev.safe.privacy, core.pretrain.eval, core.pretrain.mixture
- 方向调研笔记：`docs/core-theory/research/core.pretrain.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

去重降低训练数据中的精确与近似重复，减少记忆、降低困惑度并抑制重复生成，但去重强度、跨数据集一致性与低资源语言受损需权衡。基准污染是去重的延伸问题：测试集文本泄漏进预训练会虚高分数，需 n-gram 检测、动态基准与时间切分。隐私方面，大规模模型可被提示提取训练文本或遭受成员推断，去重、过滤与差分隐私是主要防线。

## 本模块知识单元（按顺序写独立文件）

### 1. 精确去重、近重复与 MinHash/LSH（`core.pretrain.dedup.methods`）
- 文件：`src/content/handbook/core/pretrain/dedup/methods.md`
- order：1
- 摘要：精确去重按哈希匹配，近重复用 MinHash/LSH 或后缀数组检测长 n-gram 重叠。Lee 等发现网页与代码中存在大量重复，去重后困惑度下降、逐字记忆减少，且在固定算力下训练更多步收益明显；但过度去重会删除合法的模板化与规范性文本。
- 必须覆盖的要点：
  - 精确去重按文档或段落哈希完全匹配，成本低且可扩展
  - MinHash/LSH 通过 Jaccard 近似找出近重复文档，需调阈值与 shingle 长度
  - 后缀数组可精确检测长 n-gram 重复，用于细粒度去重分析
  - 去重降低逐字记忆与重复生成，但过度去重伤害模板化/低资源文本
- 绑定来源 ID：dedup-2021、fineweb-2024

### 2. 基准污染检测与防护（`core.pretrain.dedup.contamination`）
- 文件：`src/content/handbook/core/pretrain/dedup/contamination.md`
- order：2
- 摘要：预训练语料可能包含测试集题目或答案，导致分数虚高。检测包括 n-gram 或嵌入重叠、题目改写匹配与时间切片；防护包括严格去污染、动态生成基准、私有测试集、公开去污染脚本，并在报告中说明训练数据截止时间与污染敏感性分析。
- 必须覆盖的要点：
  - 训练—测试重叠会让基准分数反映记忆而非泛化
  - n-gram 匹配是常用筛查，但改写与翻译可绕过简单匹配
  - 动态基准、时间切分与私有测试集可降低静态泄漏风险
  - 报告需说明去污染流程、数据截止日期与残余污染估计
- 绑定来源 ID：contamination-2023、wimbd-2023

### 3. 记忆、提取攻击与成员推断（`core.pretrain.dedup.privacy`）
- 文件：`src/content/handbook/core/pretrain/dedup/privacy.md`
- order：3
- 摘要：语言模型可复现训练文本，尤其是高频或长尾重复串；Carlini 等从 GPT-2 提取训练数据，Nasr 等在生产对齐模型上放大提取，成员推断利用损失差异判断样本是否在训练集。防护包括去重、PII 清洗、输出过滤、差分隐私与机器遗忘，但隐私与效用存在权衡。
- 必须覆盖的要点：
  - 逐字记忆与数据重复、样本长度、模型容量密切相关
  - 前缀提示与重复采样可提高训练数据提取率，对齐不能消除记忆
  - 成员推断利用训练样本的损失或似然差异，AUROC 可达较高水平
  - 去重、PII 过滤、差分隐私与遗忘学习构成多层防护但各有代价
- 绑定来源 ID：extract-training-2020、mia-2021

### 4. 去重与审计流水线（`core.pretrain.dedup.pipeline`）
- 文件：`src/content/handbook/core/pretrain/dedup/pipeline.md`
- order：4
- 摘要：工业流水线通常分阶段：URL 与文档级精确去重、段落级 MinHash、子串或语义近似去重，并与质量过滤、PII 检测、污染扫描组合。FineWeb、Dolma、DCLM 公开了去重步骤与参数，WIMBD 等审计工具用于验证去重效果与残余重复，数据版本管理保证可追踪。
- 必须覆盖的要点：
  - 去重通常分 URL、文档、段落与 n-gram 多个粒度依次执行
  - MinHash 参数、shingle 长度与阈值需在效率与保真间取舍
  - 去重与质量过滤、PII 检测、污染扫描共享流水线但目标不同
  - 审计残余重复与记录版本哈希，便于复现和下游归因
- 绑定来源 ID：fineweb-2024、dolma-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `dedup-2021` · paper · 2021 · Deduplicating Training Data Makes Language Models Better — Lee et al.；同行评议（ACL 2022）；精确与近似去重对记忆、困惑度的影响 https://arxiv.org/abs/2107.06499
- `contamination-2023` · paper · 2023 · Investigating Data Contamination in Modern Benchmarks for Large Language Models — Xu et al.；预印本；基准污染检测与影响分析 https://arxiv.org/abs/2311.09783
- `scalable-extract-2023` · paper · 2023 · Scalable Extraction of Training Data from (Production) Language Models — Nasr et al.；预印本；对齐前后模型中的训练数据提取与记忆度量 https://arxiv.org/abs/2311.17035

单元绑定来源：
- `contamination-2023` · paper · 2023 · Investigating Data Contamination in Modern Benchmarks for Large Language Models — Xu et al.；预印本；基准污染检测与影响分析 https://arxiv.org/abs/2311.09783
- `dedup-2021` · paper · 2021 · Deduplicating Training Data Makes Language Models Better — Lee et al.；同行评议（ACL 2022）；精确与近似去重对记忆、困惑度的影响 https://arxiv.org/abs/2107.06499
- `dolma-2024` · paper · 2024 · Dolma: an Open Corpus of Three Trillion Tokens for Language Model Pretraining Research — Soldaini et al.；同行评议（ACL 2024）；公开语料、处理流水线与许可文档 https://arxiv.org/abs/2402.00159
- `extract-training-2020` · paper · 2020 · Extracting Training Data from Large Language Models — Nicholas Carlini et al.；同行评议；训练数据提取攻击 https://arxiv.org/abs/2012.07805
- `fineweb-2024` · paper · 2024 · The FineWeb Datasets: Decanting the Web for the Finest Text Data at Scale — Penedo et al.；预印本；15T token 开放网页语料与过滤消融 https://arxiv.org/abs/2406.17557
- `mia-2021` · paper · 2021 · Membership Inference Attacks From First Principles — Carlini et al.；同行评议（IEEE S&P 2022）；基于似然比的成员推断攻击 https://arxiv.org/abs/2112.03570
- `wimbd-2023` · paper · 2023 · What's In My Big Data? — Elazar et al.；同行评议（ICLR 2024）；大规模语料审计工具与发现 https://arxiv.org/abs/2310.20707

## 技术演进上下文


## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：进阶 · 数据深水区：去重、合成与持续训练
- 大模型数据工程师（`data`）：核心阶段 · 清洗、去重、隐私与合规
- AI 评估与安全工程师（`eval-safety`）：进阶 · 隐私与应用安全

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

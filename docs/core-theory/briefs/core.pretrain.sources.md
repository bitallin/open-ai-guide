# 写作简报 · 数据来源与分布

- 主题 ID：`core.pretrain.sources`
- 所属方向：`core.pretrain` · 预训练与数据
- 主题页文件：`src/content/handbook/core/pretrain/sources.md`
- 单元目录：`src/content/handbook/core/pretrain/sources/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.token.algorithms, fnd.nlp.linguistics
- 相关主题：core.pretrain.quality, core.pretrain.dedup, core.pretrain.mixture, ev.safe.privacy
- 方向调研笔记：`docs/core-theory/research/core.pretrain.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

预训练数据来源决定模型的知识边界、语言覆盖与偏见。开放语料通常由 Common Crawl 等网页抓取、书籍、维基百科、学术论文、代码与问答社区混合而成；不同来源在规模、许可、质量、重复度与污染风险上差异巨大。以 The Pile、C4、Dolma、FineWeb、DCLM 为代表的开放数据集与审计工作，使数据是什么成为可追踪、可复现的工程问题。

## 本模块知识单元（按顺序写独立文件）

### 1. 网页语料：Common Crawl 的清洗与分层（`core.pretrain.sources.web`）
- 文件：`src/content/handbook/core/pretrain/sources/web.md`
- order：1
- 摘要：Common Crawl 是最大的开放网页抓取，但原始数据含模板、广告、乱码与低质页。流水线通常做语言识别、域名过滤、正文抽取、启发式质量规则与去重；CCNet、C4、FineWeb、DCLM 代表不同分层，DCLM 同时提供可复现基线、清洗工具与受控实验框架。
- 必须覆盖的要点：
  - 原始爬取含大量导航、广告、样板文本与编码错误，不能直接训练
  - CCNet 以语言识别和段落质量过滤抽取单语高质文本
  - C4 用启发式规则清洗网页，FineWeb 公开 15T token 过滤语料与消融
  - DCLM 提供标准化数据池与基线，便于比较过滤与配比策略
- 绑定来源 ID：ccnet-2019、fineweb-2024

### 2. 书籍、百科、学术与代码等来源（`core.pretrain.sources.curated`）
- 文件：`src/content/handbook/core/pretrain/sources/curated.md`
- order：2
- 摘要：书籍与维基百科提供长程连贯与事实知识，学术论文与代码提供结构化及推理信号。The Pile 汇总 22 个来源，Dolma 公开约 3T token 语料及许可文档，The Stack 聚焦许可可接受的代码；来源混合需标注许可证、作者与时效性，不同来源的 token 数需统一口径。
- 必须覆盖的要点：
  - The Pile 混合网页、学术、代码、书籍、对话等 22 个子集
  - Dolma 提供 3T token 语料、处理脚本与逐来源许可说明
  - The Stack 采集许可宽松的代码并对近重复与敏感信息做过滤
  - 书籍与百科重复风险高，需与网页数据分别去重与配比
- 绑定来源 ID：pile-2020、dolma-2024

### 3. 规模、token 计数与组成审计（`core.pretrain.sources.scale`）
- 文件：`src/content/handbook/core/pretrain/sources/scale.md`
- order：3
- 摘要：不同来源的 token 计数依赖分词器与清洗步骤，报告需说明统计口径。What's In My Big Data 等审计工具揭示大规模语料中的重复、基准文本重叠、PII 与毒性；Dolma、FineWeb、DCLM 公开清洗后 token 数、语言/领域配比与各阶段去重率，使结果可复现和比较。
- 必须覆盖的要点：
  - token 数随分词器、规范化与过滤阈值变化，需报告口径
  - WIMBD 可统计重复、基准污染、PII 与词频分布
  - 数据审计应覆盖原始、清洗后与最终混合三个阶段
  - 开放数据卡与版本哈希是复现预训练数据的基础
- 绑定来源 ID：wimbd-2023、dolma-2024

### 4. 许可、版权与数据治理（`core.pretrain.sources.legality`）
- 文件：`src/content/handbook/core/pretrain/sources/legality.md`
- order：4
- 摘要：网页抓取、书籍扫描与代码再利用涉及版权、robots.txt、许可证兼容与隐私合规。实践包括遵守爬虫协议、过滤个人数据与敏感信息、记录来源与许可证、提供退出机制；不同司法辖区与模型用途对合法性的判断不同，数据卡、审计日志与许可清单成为透明度与风险管理工具。
- 必须覆盖的要点：
  - 遵守 robots.txt 与网站服务条款，记录抓取时间与来源
  - 代码与软件数据需按许可证过滤，保留归属与许可元数据
  - PII 检测与脱敏降低隐私风险，但无法保证完全去除
  - 数据卡记录来源、许可、处理步骤与已知局限，支持合规审查
- 绑定来源 ID：stack-2022、dolma-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `pile-2020` · paper · 2020 · The Pile: An 800GB Dataset of Diverse Text for Language Modeling — Gao et al.；预印本；多源中英混合语料与去重、污染讨论 https://arxiv.org/abs/2101.00027
- `fineweb-2024` · paper · 2024 · The FineWeb Datasets: Decanting the Web for the Finest Text Data at Scale — Penedo et al.；预印本；15T token 开放网页语料与过滤消融 https://arxiv.org/abs/2406.17557
- `dclm-2024` · paper · 2024 · DataComp-LM: In search of the next generation of training sets for language models — Li et al.；预印本；受控数据配比与 fastText 质量分类器基线 https://arxiv.org/abs/2406.11794

单元绑定来源：
- `ccnet-2019` · paper · 2019 · CCNet: Extracting High Quality Monolingual Datasets from Web Crawl Data — Wenzek et al.；同行评议（LREC 2020）；Common Crawl 清洗与语言识别流水线 https://arxiv.org/abs/1911.00359
- `dolma-2024` · paper · 2024 · Dolma: an Open Corpus of Three Trillion Tokens for Language Model Pretraining Research — Soldaini et al.；同行评议（ACL 2024）；公开语料、处理流水线与许可文档 https://arxiv.org/abs/2402.00159
- `fineweb-2024` · paper · 2024 · The FineWeb Datasets: Decanting the Web for the Finest Text Data at Scale — Penedo et al.；预印本；15T token 开放网页语料与过滤消融 https://arxiv.org/abs/2406.17557
- `pile-2020` · paper · 2020 · The Pile: An 800GB Dataset of Diverse Text for Language Modeling — Gao et al.；预印本；多源中英混合语料与去重、污染讨论 https://arxiv.org/abs/2101.00027
- `stack-2022` · paper · 2022 · The Stack: 3 TB of permissively licensed source code — Kocetkov et al.；预印本；代码语料来源、许可过滤与近重复 https://arxiv.org/abs/2211.15533
- `wimbd-2023` · paper · 2023 · What's In My Big Data? — Elazar et al.；同行评议（ICLR 2024）；大规模语料审计工具与发现 https://arxiv.org/abs/2310.20707

## 技术演进上下文

- 阶段「早期方法」：2018–2019 年，GPT 以 Transformer 解码器做自回归预训练，BERT 以双向编码器加 MLM 学习通用表示，T5 统一 encoder-decoder 与 span corruption。模型规模从亿级走向百亿，预训练加微调成为标准范式，Web 数据清洗（C4）与多源语料（The Pile）也开始系统化。（局限：目标与架构尚未收敛，数据来源与清洗不透明，基准有限且易过拟合。）
- 阶段「核心瓶颈」：2020 年 GPT-3 175B 展示少样本学习，但训练算力与数据量急剧上升：高质量文本有限、数据重复与污染、超参不稳、单次训练成本巨大。Kaplan 缩放律建议优先扩大模型，随后 Chinchilla 指出数据与参数需约 20 比 1 均衡，显示资源分配本身成为核心科学与工程问题。（局限：缩放律拟合依赖特定协议，数据质量与分布未进入模型，训练稳定性拖慢大规模实验。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：核心阶段 · 数据、混合与训练稳定性
- 大模型数据工程师（`data`）：核心阶段 · 语料来源、语言与分词基础
- 大模型后训练工程师（`posttraining`）：先修知识
- 强化学习工程师（`rl`）：先修知识
- 大模型算法研究员（`researcher`）：先修知识
- 多模态算法工程师（`multimodal`）：先修知识
- 推理优化工程师（`inference`）：先修知识
- RAG 与搜索算法工程师（`rag-search`）：先修知识
- LLM 应用工程师（`llm-app`）：先修知识
- Agent 应用工程师（`agent-app`）：先修知识
- Agent Harness 工程师（`agent-harness`）：先修知识
- Agent Infra 工程师（`agent-infra`）：先修知识
- AI 评估与安全工程师（`eval-safety`）：先修知识
- 对齐与可解释性研究员（`alignment-research`）：先修知识
- 具身智能算法工程师（`embodied`）：先修知识

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

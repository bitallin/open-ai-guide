# 写作简报 · 文献阅读、综述与证据分级

- 主题 ID：`ev.res.literature`
- 所属方向：`ev.res` · 科学研究方法与实验理论
- 主题页文件：`src/content/handbook/eval/res/literature.md`
- 单元目录：`src/content/handbook/eval/res/literature/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：ev.res.method
- 相关主题：ev.res.artifact, ev.res.ethics, ev.eval.theory, core.pretrain.reports, ev.res.integrity, ev.res.automation
- 方向调研笔记：`docs/eval-theory/research/ev.res.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

研究者需要高效阅读、批判评估并综合文献证据：系统综述通过可复现检索、纳排标准、偏倚评估与证据分级减少选择性引用。主题覆盖 PRISMA、Cochrane 手册、GRADE、三遍阅读法、元分析与异质性，以及用 LLM 辅助文献工作的风险；AI 领域还需面对基准和模型不可比的“苹果橘子”问题。

## 本模块知识单元（按顺序写独立文件）

### 1. 检索策略、纳排标准与可复现筛选（`ev.res.literature.search`）
- 文件：`src/content/handbook/eval/res/literature/search.md`
- order：1
- 摘要：系统综述需围绕明确问题（如 PICO）制定数据库、检索式、时间范围与语言限制，并记录检索日期、结果数与纳入/排除标准。PRISMA 流程图披露筛选全过程；引文追踪与滚雪球补充数据库检索，预注册方案降低事后选择偏倚。
- 必须覆盖的要点：
  - 明确研究问题、数据库、检索式、时间范围、语言与纳排标准
  - 记录检索日期、各步结果数与排除原因，用 PRISMA 流程图交代流程
  - 滚雪球与引文追踪补充数据库检索，可减少漏检；对发表偏倚作用有限且可能放大引用偏差
  - 预注册综述方案与更新策略，说明如何处理重复版本与预印本
  - LLM 可辅助筛选与抽取，但需报告模型版本、人工复核比例与 PRISMA 流程；LLM4SCREENLIT 给出实证评估
- 绑定来源 ID：prisma-2020、cochrane-handbook、llm4screenlit-2025、paperqa2-2024

### 2. 批判性阅读与证据分级（`ev.res.literature.appraisal`）
- 文件：`src/content/handbook/eval/res/literature/appraisal.md`
- order：2
- 摘要：评估证据要检查研究设计（随机化、对照、样本量）、测量效度、混杂控制、报告完整性与可复现性。GRADE 从偏倚风险、不一致性、间接性、不精确和发表偏倚评级证据质量；预印本、同行评议论文与新闻/博客应分开标注，不能混作同一证据等级。
- 必须覆盖的要点：
  - 设计评估：随机化、对照、样本量、测量效度、混杂与盲法
  - GRADE 维度：偏倚风险、不一致性、间接性、不精确与发表偏倚
  - 区分系统综述/对照试验/观察研究/专家意见/预印本与媒体报道
  - 把统计显著、实际重要与外部效度分开，避免以 p 值替代证据质量
  - GRADE 证据分级需适配 AI/ML：把数据泄漏、污染与基准效度纳入偏倚风险评估
- 绑定来源 ID：grade-2008、cochrane-handbook、reforms-2024、contamination-taxonomy-2024

### 3. 证据综合、元分析与异质性（`ev.res.literature.synthesis`）
- 文件：`src/content/handbook/eval/res/literature/synthesis.md`
- order：3
- 摘要：定量综合（元分析）需检查异质性、发表偏倚与小样本效应，不能机械合并不同任务或不同指标的效应量；定性综合按主题和机制归类并保留反例。AI 领域还需处理不同模型、基准、数据划分与评测脚本造成的不可比问题。
- 必须覆盖的要点：
  - 元分析需评估异质性、发表偏倚与小样本效应，必要时用随机效应模型
  - 定性综合按机制/主题归类，保留反例与失败研究
  - 区分统计显著、实践重要与外部效度，不把相关性当因果
  - AI 研究常因模型/基准/评测不可比形成“苹果橘子”，需预先定义可比性标准
  - 发表偏倚可用漏斗图、Egger 回归与 trim-and-fill 定量检验；AI 领域还需处理模型/基准/脚本不可比与异质性
- 绑定来源 ID：cochrane-handbook、grade-2008、egger-1997、duval-tweedie-2000、multiverse-analysis-2024

### 4. 三遍阅读法、笔记与 LLM 辅助综述（`ev.res.literature.read`）
- 文件：`src/content/handbook/eval/res/literature/read.md`
- order：4
- 摘要：三遍阅读法先读框架与贡献，再看方法与实验，最后检查细节与复现；文献矩阵记录问题、数据、方法、指标与局限。LLM 可辅助摘要、筛选和关键词抽取，但存在幻觉引用与过度概括，必须回溯原文核实并披露模型版本与人工复核比例。
- 必须覆盖的要点：
  - 三遍阅读法：先结构/贡献，再方法/实验，最后细节与复现检查
  - 建立文献矩阵与引用管理，追踪关键数字来源与被引/施引关系
  - LLM 可辅助摘要、筛选与综合（PaperQA2、LLM4SCREENLIT），但引用必须回溯原文核实，防幻觉引用
  - 披露 LLM 辅助范围、模型版本与人工复核比例，作者对结论负责
  - 自动生成引用需逐条 DOI/作者/内容核验；幻觉引用可能通过评审，不能以「模型说存在」为证
- 绑定来源 ID：keshav-2007、paperqa2-2024、llm4screenlit-2025、phantom-references-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `prisma-2020` · standard · 2021 · PRISMA 2020 statement: an updated guideline for reporting systematic reviews — Page MJ et al.；系统综述报告规范；官网核验 https://www.prisma-statement.org/
- `cochrane-handbook` · docs · 2024 · Cochrane Handbook for Systematic Reviews of Interventions — Cochrane；系统综述方法学手册 https://training.cochrane.org/handbook
- `grade-2008` · standard · 2008 · GRADE: grading quality of evidence and strength of recommendations — GRADE Working Group；证据质量与推荐强度分级体系 https://www.gradeworkinggroup.org/
- `llm4screenlit-2025` · paper · 2025 · LLM4SCREENLIT: Recommendations on assessing the performance of large language models for screening literature in systematic reviews — Lech Madeyski, Barbara Kitchenham, Martin Shepperd；同行评议期刊（IST 2026；arXiv 2025-11）；LLM 系统综述筛选性能评估建议 https://arxiv.org/abs/2511.12635v3
- `paperqa2-2024` · paper · 2024 · Language agents achieve superhuman synthesis of scientific knowledge — Michael D. Skarlinski, Sam Cox, Jon M. Laurent et al.；预印本（2024-09）；Language agents 合成科学知识（PaperQA2） https://arxiv.org/abs/2409.13740v2
- `reforms-2024` · paper · 2023 · REFORMS: Reporting Standards for Machine Learning Based Science — Sayash Kapoor, Emily Cantrell, Kenny Peng et al.；同行评议期刊（Science Advances 2024-05-03；arXiv 2023）；ML 科学研究报告清单 REFORMS https://arxiv.org/abs/2308.07832v2
- `contamination-taxonomy-2024` · paper · 2024 · A Taxonomy for Data Contamination in Large Language Models — Medha Palavalli, Amanda Bertsch, Matthew R. Gormley；同行评议研讨会（ACL 2024 CONDA，abs comment）；LLM 数据污染分类框架 https://arxiv.org/abs/2407.08716v1
- `egger-1997` · paper · 1997 · Bias in meta-analysis detected by a simple, graphical test — Egger M, Davey Smith G, Schneider M, Minder C；同行评议期刊（BMJ 1997）；元分析发表偏倚 Egger 回归检验 https://doi.org/10.1136/bmj.315.7109.629
- `duval-tweedie-2000` · paper · 2000 · Trim and Fill: A Simple Funnel-Plot-Based Method of Testing and Adjusting for Publication Bias in Meta-Analysis — Duval S, Tweedie R；同行评议期刊（Biometrics 2000）；trim-and-fill 发表偏倚调整 https://doi.org/10.1111/j.0006-341x.2000.00455.x
- `phantom-references-2026` · paper · 2026 · Phantom References: Hallucinated Citations That Survive Peer Review at Top-Tier Conferences — Mark Russinovich, Ram Shankar Siva Kumar, Ahmed Salem；预印本（2026-07）；幻觉引用仍能通过顶会评审的实证 https://arxiv.org/abs/2607.00738v2
- `llm-peer-review-risks-2024` · paper · 2024 · Are We There Yet? Revealing the Risks of Utilizing Large Language Models in Scholarly Peer Review — Rui Ye, Xianghe Pang, Jingyi Chai et al.；预印本（2024-12）；LLM 用于学术同行评审的风险分析 https://arxiv.org/abs/2412.01708v1
- `multiverse-analysis-2024` · paper · 2023 · One Model Many Scores: Using Multiverse Analysis to Prevent Fairness Hacking and Evaluate the Influence of Model Design Decisions — Jan Simson, Florian Pfisterer, Christoph Kern；同行评议（FAccT 2024，journal_ref）；多宇宙分析处理模型设计决策与公平性黑客 https://arxiv.org/abs/2308.16681v3
- `keshav-2007` · paper · 2007 · How to Read a Paper — S. Keshav；经典方法论文（三遍阅读法）；课程站点 PDF 核验 https://web.stanford.edu/class/ee384m/Handouts/HowtoReadPaper.pdf

单元绑定来源：
- `cochrane-handbook` · docs · 2024 · Cochrane Handbook for Systematic Reviews of Interventions — Cochrane；系统综述方法学手册 https://training.cochrane.org/handbook
- `contamination-taxonomy-2024` · paper · 2024 · A Taxonomy for Data Contamination in Large Language Models — Medha Palavalli, Amanda Bertsch, Matthew R. Gormley；同行评议研讨会（ACL 2024 CONDA，abs comment）；LLM 数据污染分类框架 https://arxiv.org/abs/2407.08716v1
- `duval-tweedie-2000` · paper · 2000 · Trim and Fill: A Simple Funnel-Plot-Based Method of Testing and Adjusting for Publication Bias in Meta-Analysis — Duval S, Tweedie R；同行评议期刊（Biometrics 2000）；trim-and-fill 发表偏倚调整 https://doi.org/10.1111/j.0006-341x.2000.00455.x
- `egger-1997` · paper · 1997 · Bias in meta-analysis detected by a simple, graphical test — Egger M, Davey Smith G, Schneider M, Minder C；同行评议期刊（BMJ 1997）；元分析发表偏倚 Egger 回归检验 https://doi.org/10.1136/bmj.315.7109.629
- `grade-2008` · standard · 2008 · GRADE: grading quality of evidence and strength of recommendations — GRADE Working Group；证据质量与推荐强度分级体系 https://www.gradeworkinggroup.org/
- `keshav-2007` · paper · 2007 · How to Read a Paper — S. Keshav；经典方法论文（三遍阅读法）；课程站点 PDF 核验 https://web.stanford.edu/class/ee384m/Handouts/HowtoReadPaper.pdf
- `llm4screenlit-2025` · paper · 2025 · LLM4SCREENLIT: Recommendations on assessing the performance of large language models for screening literature in systematic reviews — Lech Madeyski, Barbara Kitchenham, Martin Shepperd；同行评议期刊（IST 2026；arXiv 2025-11）；LLM 系统综述筛选性能评估建议 https://arxiv.org/abs/2511.12635v3
- `multiverse-analysis-2024` · paper · 2023 · One Model Many Scores: Using Multiverse Analysis to Prevent Fairness Hacking and Evaluate the Influence of Model Design Decisions — Jan Simson, Florian Pfisterer, Christoph Kern；同行评议（FAccT 2024，journal_ref）；多宇宙分析处理模型设计决策与公平性黑客 https://arxiv.org/abs/2308.16681v3
- `paperqa2-2024` · paper · 2024 · Language agents achieve superhuman synthesis of scientific knowledge — Michael D. Skarlinski, Sam Cox, Jon M. Laurent et al.；预印本（2024-09）；Language agents 合成科学知识（PaperQA2） https://arxiv.org/abs/2409.13740v2
- `phantom-references-2026` · paper · 2026 · Phantom References: Hallucinated Citations That Survive Peer Review at Top-Tier Conferences — Mark Russinovich, Ram Shankar Siva Kumar, Ahmed Salem；预印本（2026-07）；幻觉引用仍能通过顶会评审的实证 https://arxiv.org/abs/2607.00738v2
- `prisma-2020` · standard · 2021 · PRISMA 2020 statement: an updated guideline for reporting systematic reviews — Page MJ et al.；系统综述报告规范；官网核验 https://www.prisma-statement.org/
- `reforms-2024` · paper · 2023 · REFORMS: Reporting Standards for Machine Learning Based Science — Sayash Kapoor, Emily Cantrell, Kenny Peng et al.；同行评议期刊（Science Advances 2024-05-03；arXiv 2023）；ML 科学研究报告清单 REFORMS https://arxiv.org/abs/2308.07832v2

## 技术演进上下文

- 阶段「问题背景」：经验研究依赖观察、假设与实验，但机器学习早期论文常以单次结果、单一数据集和对比弱基线宣称进步。科学方法中的可证伪性、对照、随机化与重复原则提供反思框架；随着复现失败积累，社区开始系统讨论研究方法与证据标准问题。（局限：研究问题与基准指标脱节，过度概括、弱对照与选择性报告普遍存在。）
- 阶段「技术突破」：制度化工具出现：NeurIPS ML 可复现性清单与论文 checklist、实验追踪（W&B）与配置版本化、PyTorch 随机性文档、OSF 预注册、开放数据与 artifact 评审。模型卡、数据卡与系统卡把用途、偏差、许可和版本记录标准化；bootstrap 与误差棒成为评估报告惯例。（局限：清单可能流于形式，私有模型/数据无法完全开放；模型卡和系统卡未必被下游真正阅读或验证。）
- 阶段「方法分化」：研究方法分成并行路线：确认性（预注册、假设检验、复制） vs 探索性（大规模试错、benchmark 驱动）；系统综述/证据分级 vs 快速迭代的 ML 实验；小规模代理实验 vs 大规模缩放验证。不同路线对样本量、报告规范和外部效度的要求不同。（局限：路线之间标准不兼容，探索性发现难以进入系统性证据，小规模结论又难以外推。）
- 阶段「前沿探索」：2025–2026 前沿关注缩放律外推的可信度与拟合 uncertainties、LLM 辅助系统综述与文献筛选的风险、Agent 自动化实验的可审计性、模型评估的可复现性（私有 API 与版本漂移）、数据许可与双重用途审查，以及在开放科学与安全控制之间建立分级发布规范。（局限：自动化研究与 LLM 辅助综述带来幻觉引用、选择性综合与责任归属问题，尚无成熟标准。）
- 阶段「开放问题」：开放问题包括：小规模缩放律在何种区间、指标与数据分布下能可靠外推到前沿规模；如何为 LLM 驱动的研究自动化建立可审计的假设—证据链与复现标准；模型卡/数据卡是否真正改变下游风险决策；以及双重用途研究与开放科学之间如何制定可操作的发布阈值与审查流程。（局限：这些问题涉及方法学、激励结构与制度设计，缺少跨学科长期数据与统一评估。）

## 岗位路径出现位置

- 大模型算法研究员（`researcher`）：核心阶段 · 研究流程与科学交付
- 对齐与可解释性研究员（`alignment-research`）：进阶 · 可扩展监督与科学方法

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

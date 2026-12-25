# 写作简报 · 元科学、泄漏与科研诚信

- 主题 ID：`ev.res.integrity`
- 所属方向：`ev.res` · 科学研究方法与实验理论
- 主题页文件：`src/content/handbook/eval/res/integrity.md`
- 单元目录：`src/content/handbook/eval/res/integrity/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：ev.res.method, ev.res.literature
- 相关主题：ev.res.repro, ev.res.artifact, ev.res.ethics, ev.res.automation, ev.res.stats
- 方向调研笔记：`docs/eval-theory/research/ev.res.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

科研产出不仅取决于方法本身，还受激励结构与评审制度影响。本主题覆盖数据泄漏与基准污染、可疑研究实践与发表偏倚、论文工厂与引用幻觉、同行评审危机与 LLM 辅助评审；核心张力是发表速度、开放性与证据完整性。

## 本模块知识单元（按顺序写独立文件）

### 1. 数据泄漏、基准污染与检测（`ev.res.integrity.leakage`）
- 文件：`src/content/handbook/eval/res/integrity/leakage.md`
- order：1
- 摘要：数据泄漏（训练/测试污染、时间泄漏、特征/标签泄漏）会系统性夸大模型表现，是 ML 科学复现危机的主要来源之一。Kapoor 与 Narayanan 给出泄漏分类与再分析流程，REFORMS 给出报告清单；LLM 时代还需区分预训练污染、后训练污染与基准任务重叠。
- 必须覆盖的要点：
  - 泄漏类型：训练—测试重叠、时间或未来信息、特征构造含标签、样本/实体重复、调参选择偏差与基准过拟合
  - 检测手段：n-gram 或嵌入重叠、canary 或后缀、困惑度与记忆检查、时间切分与私有/动态基准；单一方法不足以定性
  - 报告与复核：REFORMS 要求数据来源、划分、预处理与模型选择流程可审计；泄漏怀疑应做再分析或去除后重跑
  - LLM 特有风险：预训练语料包含基准答案、后训练数据混入测试题、benchmark 在社区传播后被剧透
  - 泄漏不一定等于作弊，但会破坏泛化结论；需区分 benchmark contamination 与真实能力提升
- 绑定来源 ID：kapoor-2023-leakage、reforms-2024、contamination-taxonomy-2024、contamination-survey-2025、livebench-2024、contamination-2023、benchleaking-2026

### 2. 可疑研究实践、选择性报告与发表偏倚（`ev.res.integrity.qrp`）
- 文件：`src/content/handbook/eval/res/integrity/qrp.md`
- order：2
- 摘要：p-hacking、HARKing、选择性报告、只报最佳种子或数据集、文件抽屉与发表偏倚会让文献中的效应系统性偏大。多宇宙分析与规格曲线把分析选择显式化，Egger 检验与 trim-and-fill 提供发表偏倚量化；预注册和注册报告是对策。
- 必须覆盖的要点：
  - 常见可疑研究实践：事后改假设（HARKing）、反复看 p 值、挑指标/种子/子组、只报显著结果、隐藏失败运行
  - 多宇宙与规格曲线：枚举合理分析选择并展示结果分布，区分稳健结论与选择出来的显著
  - 发表偏倚检测：漏斗图、Egger 回归、trim-and-fill 估计缺失研究；需注意小样本效应与异质性会混淆
  - 预注册与注册报告固定假设、主指标、样本量与排除规则；探索性分析必须标注并做多重比较校正
  - 报告全部运行（含负结果）与原始输出，减少选择性报告；评审应检查分析计划偏离
- 绑定来源 ID：multiverse-analysis-2024、reforms-2024、egger-1997、duval-tweedie-2000、evaluation-power-2026、asa-pvalue-2016、errorbars-2024

### 3. 论文工厂、引用幻觉与撤稿（`ev.res.integrity.misconduct`）
- 文件：`src/content/handbook/eval/res/integrity/misconduct.md`
- order：3
- 摘要：论文工厂以批量生产、买卖署名与伪造数据污染会议与期刊；LLM 又带来幻觉引用问题——不存在的文献仍可能通过评审。需要引用核验、异常检测、撤稿与关注声明及责任追溯，并区分 AI 辅助写作与 AI 生成虚假证据。
- 必须覆盖的要点：
  - 论文工厂特征：模板化文本或图表、异常署名与引用网络、批量投稿、数据或图像复用；会议与期刊需检测与调查流程
  - 引用幻觉：LLM 生成不存在或错配的参考文献，且可能被审稿人与数据库漏检；必须逐条回溯 DOI 与原文
  - 自动核验工具只能辅助：标题/作者/DOI 匹配、全文或语义核对与人工抽检结合，不能把「未检索到」直接判假
  - 撤稿、关注声明与更正应可追溯；作者与编辑对 AI 使用披露、引用真实性负责
  - 评估自动科研系统时需把研究诚信作为独立能力维度，而非只看论文数量
- 绑定来源 ID：phantom-references-2026、llm-hallucinations-wild-2026、paper-mills-conference-2026、integritybench-2026、icmje

### 4. 同行评审危机与 LLM 辅助审稿（`ev.res.integrity.peerreview`）
- 文件：`src/content/handbook/eval/res/integrity/peerreview.md`
- order：4
- 摘要：审稿人负担上升、评审质量不稳定与激励不足构成同行评审危机；LLM 可辅助筛查、总结与初评，但存在幻觉、偏见、保密与提示注入风险。需要实证评估 LLM 评审与人类的一致性、盲评或开放评审的偏差及披露规范。
- 必须覆盖的要点：
  - 评审危机：投稿量增长、审稿人疲劳、评审延迟与不一致；单盲、双盲、开放评审各有声望偏差与报复或从众风险
  - LLM 辅助评审的合理用途：格式检查、摘要、统计/复现清单核对；高风险判断（创新性、正确性、伦理）需人类负责
  - 风险：评审泄漏、提示注入、评分偏差、自我偏好、捏造理由或引用、对作者使用 AI 的歧视或反向偏见
  - 评估方法：用人类评审作参照但需控制分歧；盲化模型身份、随机顺序、报告一致性与错误类型
  - 披露与治理：投稿/审稿的 AI 使用政策、保密与利益冲突管理；LLM 不应作为唯一决定者
- 绑定来源 ID：llm-peer-review-risks-2024、llm-scholarly-peer-review-2025、prereview-pitfalls-2025、icmje、openreview-docs、neurips-ethics

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `kapoor-2023-leakage` · paper · 2022 · Leakage and the Reproducibility Crisis in ML-based Science — Sayash Kapoor, Arvind Narayanan；同行评议期刊（Patterns 2023；arXiv 2022）；数据泄漏分类与 ML 科学可复现性危机 https://arxiv.org/abs/2207.07048v1
- `reforms-2024` · paper · 2023 · REFORMS: Reporting Standards for Machine Learning Based Science — Sayash Kapoor, Emily Cantrell, Kenny Peng et al.；同行评议期刊（Science Advances 2024-05-03；arXiv 2023）；ML 科学研究报告清单 REFORMS https://arxiv.org/abs/2308.07832v2
- `phantom-references-2026` · paper · 2026 · Phantom References: Hallucinated Citations That Survive Peer Review at Top-Tier Conferences — Mark Russinovich, Ram Shankar Siva Kumar, Ahmed Salem；预印本（2026-07）；幻觉引用仍能通过顶会评审的实证 https://arxiv.org/abs/2607.00738v2
- `llm-peer-review-risks-2024` · paper · 2024 · Are We There Yet? Revealing the Risks of Utilizing Large Language Models in Scholarly Peer Review — Rui Ye, Xianghe Pang, Jingyi Chai et al.；预印本（2024-12）；LLM 用于学术同行评审的风险分析 https://arxiv.org/abs/2412.01708v1
- `integritybench-2026` · paper · 2026 · IntegrityBench: Can LLMs Be Trusted as Co-Scientists? A Research Integrity Benchmark — Sai Sidhanth Manoharan Jayanthi, Yash Tripathi, Silu Sharma et al.；同行评议（NeurIPS 2026 Main，abs comment）；LLM 作为 co-scientist 的研究诚信基准 https://arxiv.org/abs/2608.12345v2
- `contamination-taxonomy-2024` · paper · 2024 · A Taxonomy for Data Contamination in Large Language Models — Medha Palavalli, Amanda Bertsch, Matthew R. Gormley；同行评议研讨会（ACL 2024 CONDA，abs comment）；LLM 数据污染分类框架 https://arxiv.org/abs/2407.08716v1
- `contamination-survey-2025` · survey · 2025 · A Survey on Data Contamination for Large Language Models — Yuxing Cheng, Yi Chang, Yuan Wu；预印本综述（2025-02）；LLM 数据污染的来源、检测与缓解 https://arxiv.org/abs/2502.14425v2
- `livebench-2024` · paper · 2024 · LiveBench: A Challenging, Contamination-Limited LLM Benchmark — Colin White et al.；同行评议；抗污染动态基准 https://arxiv.org/abs/2406.19314
- `contamination-2023` · paper · 2023 · Investigating Data Contamination in Modern Benchmarks for Large Language Models — Xu et al.；同行评议（NAACL 2024；arXiv 2023）；基准污染检测与影响分析 https://arxiv.org/abs/2311.09783
- `benchleaking-2026` · paper · 2026 · Benchleaking Is Accelerating: Benchmark contamination has worsened sharply in the past month -- from post-training down to pre-training base models — Yiwei Qin et al.；预印本；基准泄漏从后训练升级到预训练基座，区分 benchleaking 与 benchmaxxing（arXiv API 核验） https://arxiv.org/abs/2611.21315
- `multiverse-analysis-2024` · paper · 2023 · One Model Many Scores: Using Multiverse Analysis to Prevent Fairness Hacking and Evaluate the Influence of Model Design Decisions — Jan Simson, Florian Pfisterer, Christoph Kern；同行评议（FAccT 2024，journal_ref）；多宇宙分析处理模型设计决策与公平性黑客 https://arxiv.org/abs/2308.16681v3
- `egger-1997` · paper · 1997 · Bias in meta-analysis detected by a simple, graphical test — Egger M, Davey Smith G, Schneider M, Minder C；同行评议期刊（BMJ 1997）；元分析发表偏倚 Egger 回归检验 https://doi.org/10.1136/bmj.315.7109.629
- `duval-tweedie-2000` · paper · 2000 · Trim and Fill: A Simple Funnel-Plot-Based Method of Testing and Adjusting for Publication Bias in Meta-Analysis — Duval S, Tweedie R；同行评议期刊（Biometrics 2000）；trim-and-fill 发表偏倚调整 https://doi.org/10.1111/j.0006-341x.2000.00455.x
- `evaluation-power-2026` · paper · 2026 · Evaluation Power for Large Language Models: Demonstrations versus Comparisons — Connie Hong, Lunjia Hu, Kuan Liu et al.；预印本（2026-12）；LLM 评估的统计功效：展示 vs 比较 https://arxiv.org/abs/2612.31804v1
- `asa-pvalue-2016` · report · 2016 · The ASA Statement on p-Values: Context, Process, and Purpose — Ronald L. Wasserstein, Nicole A. Lazar；权威学会声明；p 值解释与使用规范 https://www.amstat.org/asa/files/pdfs/p-valuestatement.pdf
- `errorbars-2024` · paper · 2024 · Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations — Evan Miller；预印本；评估误差棒与统计方法 https://arxiv.org/abs/2411.00640
- `llm-hallucinations-wild-2026` · paper · 2026 · LLM hallucinations in the wild: Large-scale evidence from non-existent citations — Zhenyue Zhao, Yihe Wang, Toby Stuart et al.；预印本（2026-05）；大规模不存在的引用证据 https://arxiv.org/abs/2605.07723v1
- `paper-mills-conference-2026` · paper · 2026 · Opening Pandora's box: Paper mills in conference proceedings — Anna Abalkina, Marie Kunešová, Yagmur Ozturk et al.；预印本（2026-04）；会议论文中的论文工厂证据 https://arxiv.org/abs/2604.22458v2
- `icmje` · standard · 2024 · Recommendations for the Conduct, Reporting, Editing, and Publication of Scholarly Work in Medical Journals — International Committee of Medical Journal Editors (ICMJE)；官方伦理准则（页面 2026-01 更新，持续更新）；作者、编辑与同行评议伦理准则 https://www.icmje.org/recommendations/
- `llm-scholarly-peer-review-2025` · paper · 2025 · Large Language Models Penetration in Scholarly Writing and Peer Review — Li Zhou, Ruijie Zhang, Xunlian Dai et al.；预印本（2025-02）；LLM 在学术写作与同行评审中的渗透与风险 https://arxiv.org/abs/2502.11193v1
- `prereview-pitfalls-2025` · paper · 2025 · Pre-review to Peer review: Pitfalls of Automating Reviews using Large Language Models — Akhil Pandey Akella, Harish Varma Siravuri, Shaurya Rohatgi；预印本（2025-12）；自动化 LLM 评审的陷阱与预评审边界 https://arxiv.org/abs/2512.22145v1
- `openreview-docs` · docs · 2024 · OpenReview Documentation — OpenReview；开放评审平台官方文档 https://docs.openreview.net/
- `neurips-ethics` · docs · 2024 · NeurIPS Ethics Guidelines — NeurIPS；会议伦理准则 https://neurips.cc/public/EthicsGuidelines

单元绑定来源：
- `asa-pvalue-2016` · report · 2016 · The ASA Statement on p-Values: Context, Process, and Purpose — Ronald L. Wasserstein, Nicole A. Lazar；权威学会声明；p 值解释与使用规范 https://www.amstat.org/asa/files/pdfs/p-valuestatement.pdf
- `benchleaking-2026` · paper · 2026 · Benchleaking Is Accelerating: Benchmark contamination has worsened sharply in the past month -- from post-training down to pre-training base models — Yiwei Qin et al.；预印本；基准泄漏从后训练升级到预训练基座，区分 benchleaking 与 benchmaxxing（arXiv API 核验） https://arxiv.org/abs/2611.21315
- `contamination-2023` · paper · 2023 · Investigating Data Contamination in Modern Benchmarks for Large Language Models — Xu et al.；同行评议（NAACL 2024；arXiv 2023）；基准污染检测与影响分析 https://arxiv.org/abs/2311.09783
- `contamination-survey-2025` · survey · 2025 · A Survey on Data Contamination for Large Language Models — Yuxing Cheng, Yi Chang, Yuan Wu；预印本综述（2025-02）；LLM 数据污染的来源、检测与缓解 https://arxiv.org/abs/2502.14425v2
- `contamination-taxonomy-2024` · paper · 2024 · A Taxonomy for Data Contamination in Large Language Models — Medha Palavalli, Amanda Bertsch, Matthew R. Gormley；同行评议研讨会（ACL 2024 CONDA，abs comment）；LLM 数据污染分类框架 https://arxiv.org/abs/2407.08716v1
- `duval-tweedie-2000` · paper · 2000 · Trim and Fill: A Simple Funnel-Plot-Based Method of Testing and Adjusting for Publication Bias in Meta-Analysis — Duval S, Tweedie R；同行评议期刊（Biometrics 2000）；trim-and-fill 发表偏倚调整 https://doi.org/10.1111/j.0006-341x.2000.00455.x
- `egger-1997` · paper · 1997 · Bias in meta-analysis detected by a simple, graphical test — Egger M, Davey Smith G, Schneider M, Minder C；同行评议期刊（BMJ 1997）；元分析发表偏倚 Egger 回归检验 https://doi.org/10.1136/bmj.315.7109.629
- `errorbars-2024` · paper · 2024 · Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations — Evan Miller；预印本；评估误差棒与统计方法 https://arxiv.org/abs/2411.00640
- `evaluation-power-2026` · paper · 2026 · Evaluation Power for Large Language Models: Demonstrations versus Comparisons — Connie Hong, Lunjia Hu, Kuan Liu et al.；预印本（2026-12）；LLM 评估的统计功效：展示 vs 比较 https://arxiv.org/abs/2612.31804v1
- `icmje` · standard · 2024 · Recommendations for the Conduct, Reporting, Editing, and Publication of Scholarly Work in Medical Journals — International Committee of Medical Journal Editors (ICMJE)；官方伦理准则（页面 2026-01 更新，持续更新）；作者、编辑与同行评议伦理准则 https://www.icmje.org/recommendations/
- `integritybench-2026` · paper · 2026 · IntegrityBench: Can LLMs Be Trusted as Co-Scientists? A Research Integrity Benchmark — Sai Sidhanth Manoharan Jayanthi, Yash Tripathi, Silu Sharma et al.；同行评议（NeurIPS 2026 Main，abs comment）；LLM 作为 co-scientist 的研究诚信基准 https://arxiv.org/abs/2608.12345v2
- `kapoor-2023-leakage` · paper · 2022 · Leakage and the Reproducibility Crisis in ML-based Science — Sayash Kapoor, Arvind Narayanan；同行评议期刊（Patterns 2023；arXiv 2022）；数据泄漏分类与 ML 科学可复现性危机 https://arxiv.org/abs/2207.07048v1
- `livebench-2024` · paper · 2024 · LiveBench: A Challenging, Contamination-Limited LLM Benchmark — Colin White et al.；同行评议；抗污染动态基准 https://arxiv.org/abs/2406.19314
- `llm-hallucinations-wild-2026` · paper · 2026 · LLM hallucinations in the wild: Large-scale evidence from non-existent citations — Zhenyue Zhao, Yihe Wang, Toby Stuart et al.；预印本（2026-05）；大规模不存在的引用证据 https://arxiv.org/abs/2605.07723v1
- `llm-peer-review-risks-2024` · paper · 2024 · Are We There Yet? Revealing the Risks of Utilizing Large Language Models in Scholarly Peer Review — Rui Ye, Xianghe Pang, Jingyi Chai et al.；预印本（2024-12）；LLM 用于学术同行评审的风险分析 https://arxiv.org/abs/2412.01708v1
- `llm-scholarly-peer-review-2025` · paper · 2025 · Large Language Models Penetration in Scholarly Writing and Peer Review — Li Zhou, Ruijie Zhang, Xunlian Dai et al.；预印本（2025-02）；LLM 在学术写作与同行评审中的渗透与风险 https://arxiv.org/abs/2502.11193v1
- `multiverse-analysis-2024` · paper · 2023 · One Model Many Scores: Using Multiverse Analysis to Prevent Fairness Hacking and Evaluate the Influence of Model Design Decisions — Jan Simson, Florian Pfisterer, Christoph Kern；同行评议（FAccT 2024，journal_ref）；多宇宙分析处理模型设计决策与公平性黑客 https://arxiv.org/abs/2308.16681v3
- `neurips-ethics` · docs · 2024 · NeurIPS Ethics Guidelines — NeurIPS；会议伦理准则 https://neurips.cc/public/EthicsGuidelines
- `openreview-docs` · docs · 2024 · OpenReview Documentation — OpenReview；开放评审平台官方文档 https://docs.openreview.net/
- `paper-mills-conference-2026` · paper · 2026 · Opening Pandora's box: Paper mills in conference proceedings — Anna Abalkina, Marie Kunešová, Yagmur Ozturk et al.；预印本（2026-04）；会议论文中的论文工厂证据 https://arxiv.org/abs/2604.22458v2
- `phantom-references-2026` · paper · 2026 · Phantom References: Hallucinated Citations That Survive Peer Review at Top-Tier Conferences — Mark Russinovich, Ram Shankar Siva Kumar, Ahmed Salem；预印本（2026-07）；幻觉引用仍能通过顶会评审的实证 https://arxiv.org/abs/2607.00738v2
- `prereview-pitfalls-2025` · paper · 2025 · Pre-review to Peer review: Pitfalls of Automating Reviews using Large Language Models — Akhil Pandey Akella, Harish Varma Siravuri, Shaurya Rohatgi；预印本（2025-12）；自动化 LLM 评审的陷阱与预评审边界 https://arxiv.org/abs/2512.22145v1
- `reforms-2024` · paper · 2023 · REFORMS: Reporting Standards for Machine Learning Based Science — Sayash Kapoor, Emily Cantrell, Kenny Peng et al.；同行评议期刊（Science Advances 2024-05-03；arXiv 2023）；ML 科学研究报告清单 REFORMS https://arxiv.org/abs/2308.07832v2

## 技术演进上下文

- 阶段「核心瓶颈」：可复现性危机集中暴露：代码与数据缺失、超参和随机种子未记录、依赖环境漂移、评测脚本不一致；同时 p-hacking、HARKing、只在最佳种子或最佳数据集上报告结果，以及 LLM 算力对比不公平（预算/数据/调参次数不匹配）使结论难以累积。（局限：补做复现成本高、激励不足；论文页数限制和激烈竞赛进一步压缩方法披露。）
- 阶段「方法分化」：研究方法分成并行路线：确认性（预注册、假设检验、复制） vs 探索性（大规模试错、benchmark 驱动）；系统综述/证据分级 vs 快速迭代的 ML 实验；小规模代理实验 vs 大规模缩放验证。不同路线对样本量、报告规范和外部效度的要求不同。（局限：路线之间标准不兼容，探索性发现难以进入系统性证据，小规模结论又难以外推。）
- 阶段「前沿探索」：2025–2026 前沿关注缩放律外推的可信度与拟合 uncertainties、LLM 辅助系统综述与文献筛选的风险、Agent 自动化实验的可审计性、模型评估的可复现性（私有 API 与版本漂移）、数据许可与双重用途审查，以及在开放科学与安全控制之间建立分级发布规范。（局限：自动化研究与 LLM 辅助综述带来幻觉引用、选择性综合与责任归属问题，尚无成熟标准。）
- 阶段「开放问题」：开放问题包括：小规模缩放律在何种区间、指标与数据分布下能可靠外推到前沿规模；如何为 LLM 驱动的研究自动化建立可审计的假设—证据链与复现标准；模型卡/数据卡是否真正改变下游风险决策；以及双重用途研究与开放科学之间如何制定可操作的发布阈值与审查流程。（局限：这些问题涉及方法学、激励结构与制度设计，缺少跨学科长期数据与统一评估。）

## 岗位路径出现位置

- 大模型算法研究员（`researcher`）：核心阶段 · 研究流程与科学交付
- AI 评估与安全工程师（`eval-safety`）：进阶 · 研究质量与证据
- 对齐与可解释性研究员（`alignment-research`）：进阶 · 可扩展监督与科学方法

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

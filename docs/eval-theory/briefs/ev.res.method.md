# 写作简报 · 研究问题、假设与可证伪性

- 主题 ID：`ev.res.method`
- 所属方向：`ev.res` · 科学研究方法与实验理论
- 主题页文件：`src/content/handbook/eval/res/method.md`
- 单元目录：`src/content/handbook/eval/res/method/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.ml.statistics
- 相关主题：ev.res.experiment, ev.res.literature, ev.eval.theory, ev.res.stats
- 方向调研笔记：`docs/eval-theory/research/ev.res.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

研究从现象出发，但必须收敛为有边界、可观测、可被反驳的问题与假设。主题覆盖操作化定义、竞争假设、预测与机制、预注册和常见谬误；核心争议是探索性发现与确认性验证如何区分，以及“基准提升”是否等于有意义的科学发现。

## 本模块知识单元（按顺序写独立文件）

### 1. 从现象到可回答的问题（`ev.res.method.question`）
- 文件：`src/content/handbook/eval/res/method/question.md`
- order：1
- 摘要：好的研究问题具备明确对象、可观测结果、边界条件与可检验预测，而不是“提升智能”一类宏大口号。研究需先审计现有基准与文献，确认缺口真实存在；探索性研究用于发现现象，验证性研究则围绕预注册假设展开。
- 必须覆盖的要点：
  - 好问题要明确研究对象、可观测结果、适用边界与可检验预测
  - 区分探索性研究（发现现象）与验证性研究（检验预注册假设）
  - 把抽象问题落到任务、数据分布、指标与对照上，避免不可检验的宏大表述
  - 先做文献与基准审计，确认缺口不是已解决或测量伪影
  - 把「先审计基准与污染」作为问题构造步骤：检查数据泄漏、任务饱和与现有证据再定义缺口
- 绑定来源 ID：sep-scientific-method、evalsafetygap-2026、kapoor-2023-leakage、contamination-taxonomy-2024

### 2. 假设、竞争解释与可证伪预测（`ev.res.method.hypothesis`）
- 文件：`src/content/handbook/eval/res/method/hypothesis.md`
- order：2
- 摘要：假设需给出变量关系、方向、机制与可证伪的观测预言。成熟研究同时提出竞争假设，并设计能区分它们的实验；操作化定义把“推理能力”“对齐度”映射为任务与指标，先验功效规划则约束样本量和噪声预期。
- 必须覆盖的要点：
  - 假设要写清变量关系、方向、机制与可被具体观测反驳的预言
  - 竞争假设：对同一现象准备替代解释，并实验区分二者
  - 操作化定义：把能力、对齐等概念映射为可执行任务、指标与评分规则
  - 先验判断效应量、方差与样本量，避免事后合理化与低功效研究
  - AI 生成假设需满足可证伪、竞争解释与文献依据；研究想法评估应与可检验预测绑定，而非只评表达与新颖度
- 绑定来源 ID：sep-scientific-method、ml-repro-checklist、reforms-2024、researchagent-2024、ai-idea-bench-2025

### 3. 可证伪性、反例与预注册（`ev.res.method.falsify`）
- 文件：`src/content/handbook/eval/res/method/falsify.md`
- order：3
- 摘要：可证伪性要求理论给出会被观测推翻的条件，而不是只寻找支持证据。AI 研究应主动搜索失败案例、分布外测试与对抗样本；预注册固定假设、主指标、样本量和排除规则，把探索性分析与确认性检验分开，降低 p-hacking 与确认偏差。
- 必须覆盖的要点：
  - 可证伪性：理论须与可能反驳它的观测相容，不能靠事后解释回避反例
  - 主动证伪：寻找失败案例、分布外测试、对抗样本与边界条件
  - 预注册固定假设、主指标、样本量与排除规则，区分确认与探索
  - 证伪不等于否定：需评估测量效度与实验灵敏度，区分无效应和没测到
  - 预注册、注册报告与探索/确认分离可控制选择性报告；多宇宙分析显式化分析选择，适合快速迭代的 LLM 研究
- 绑定来源 ID：sep-scientific-method、asa-pvalue-2016、reforms-2024、multiverse-analysis-2024、evaluation-power-2026

### 4. 常见方法谬误与迭代研究管理（`ev.res.method.practice`）
- 文件：`src/content/handbook/eval/res/method/practice.md`
- order：4
- 摘要：常见谬误包括相关当因果、以单次运行代表总体、用训练集指标代替泛化评估、把基准提升等同于真实能力，以及只在单模型单语言上验证就做普遍宣称。ML 迭代快，可用实验登记、版本化配置与时间戳替代传统预注册，但需保留可审计决策记录。
- 必须覆盖的要点：
  - 相关当因果、单次运行代表总体、训练指标冒充泛化、基准提升等同能力
  - 把摘要过度概括：小模型、单语言、单领域结果推广到通用部署
  - 预注册与探索并存：探索可以保留，但必须标注并做多重比较校正
  - 用实验登记、配置版本化与完整日志支撑可审计的假设—证据链
  - 实验登记、harness 披露与多宇宙分析替代传统预注册的折中；AI 辅助研究需明确责任与诚信边界
- 绑定来源 ID：nature-repro-2016、cos-prereg、harness-disclosure-2026、integritybench-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `sep-scientific-method` · docs · 2023 · Scientific Method — Stanford Encyclopedia of Philosophy；权威学术百科条目；科学哲学与假设检验背景 https://plato.stanford.edu/entries/scientific-method/
- `nature-repro-2016` · report · 2016 · 1,500 scientists lift the lid on reproducibility — Monya Baker；Nature 新闻调查（非同行评议研究）；可复现性危机证据 https://www.nature.com/articles/533452a
- `ml-repro-checklist` · docs · 2020 · NeurIPS 2020 ML Reproducibility Checklist — Joelle Pineau et al.；会议可复现性自查清单 https://www.cs.mcgill.ca/~jpineau/ReproducibilityChecklist.pdf
- `kapoor-2023-leakage` · paper · 2022 · Leakage and the Reproducibility Crisis in ML-based Science — Sayash Kapoor, Arvind Narayanan；同行评议期刊（Patterns 2023；arXiv 2022）；数据泄漏分类与 ML 科学可复现性危机 https://arxiv.org/abs/2207.07048v1
- `reforms-2024` · paper · 2023 · REFORMS: Reporting Standards for Machine Learning Based Science — Sayash Kapoor, Emily Cantrell, Kenny Peng et al.；同行评议期刊（Science Advances 2024-05-03；arXiv 2023）；ML 科学研究报告清单 REFORMS https://arxiv.org/abs/2308.07832v2
- `contamination-taxonomy-2024` · paper · 2024 · A Taxonomy for Data Contamination in Large Language Models — Medha Palavalli, Amanda Bertsch, Matthew R. Gormley；同行评议研讨会（ACL 2024 CONDA，abs comment）；LLM 数据污染分类框架 https://arxiv.org/abs/2407.08716v1
- `harness-disclosure-2026` · paper · 2026 · Stop Comparing LLM Agents Without Disclosing the Harness — Yunbei Zhang, Janet Wang, Yingqiang Ge et al.；预印本（2026-05）；Agent 对比必须披露 harness，否则不可复现 https://arxiv.org/abs/2605.23950v1
- `integritybench-2026` · paper · 2026 · IntegrityBench: Can LLMs Be Trusted as Co-Scientists? A Research Integrity Benchmark — Sai Sidhanth Manoharan Jayanthi, Yash Tripathi, Silu Sharma et al.；同行评议（NeurIPS 2026 Main，abs comment）；LLM 作为 co-scientist 的研究诚信基准 https://arxiv.org/abs/2608.12345v2
- `researchagent-2024` · paper · 2024 · ResearchAgent: Iterative Research Idea Generation over Scientific Literature with Large Language Models — Jinheon Baek, Sujay Kumar Jauhar, Silviu Cucerzan et al.；同行评议（NAACL 2025，abs comment）；基于文献迭代生成研究想法与方法的系统 https://arxiv.org/abs/2404.07738v2
- `ai-idea-bench-2025` · paper · 2025 · AI Idea Bench 2025: AI Research Idea Generation Benchmark — Yansheng Qiu, Haoquan Zhang, Zhaopan Xu et al.；预印本（2025-04）；AI 研究想法生成基准 https://arxiv.org/abs/2504.14191v3
- `multiverse-analysis-2024` · paper · 2023 · One Model Many Scores: Using Multiverse Analysis to Prevent Fairness Hacking and Evaluate the Influence of Model Design Decisions — Jan Simson, Florian Pfisterer, Christoph Kern；同行评议（FAccT 2024，journal_ref）；多宇宙分析处理模型设计决策与公平性黑客 https://arxiv.org/abs/2308.16681v3
- `evalsafetygap-2026` · survey · 2026 · EvalSafetyGap: A Hybrid Survey and Conceptual Framework for LLM Evaluation-Safety Failures — Buğra Alperen Uluırmak et al.；2026 预印本综述（373 项研究）；证据尚待同行评议 https://arxiv.org/abs/2606.30219
- `asa-pvalue-2016` · report · 2016 · The ASA Statement on p-Values: Context, Process, and Purpose — Ronald L. Wasserstein, Nicole A. Lazar；权威学会声明；p 值解释与使用规范 https://www.amstat.org/asa/files/pdfs/p-valuestatement.pdf
- `evaluation-power-2026` · paper · 2026 · Evaluation Power for Large Language Models: Demonstrations versus Comparisons — Connie Hong, Lunjia Hu, Kuan Liu et al.；预印本（2026-12）；LLM 评估的统计功效：展示 vs 比较 https://arxiv.org/abs/2612.31804v1
- `cos-prereg` · docs · 2024 · Preregistration — Center for Open Science；预注册平台与方法说明 https://www.cos.io/initiatives/prereg

单元绑定来源：
- `ai-idea-bench-2025` · paper · 2025 · AI Idea Bench 2025: AI Research Idea Generation Benchmark — Yansheng Qiu, Haoquan Zhang, Zhaopan Xu et al.；预印本（2025-04）；AI 研究想法生成基准 https://arxiv.org/abs/2504.14191v3
- `asa-pvalue-2016` · report · 2016 · The ASA Statement on p-Values: Context, Process, and Purpose — Ronald L. Wasserstein, Nicole A. Lazar；权威学会声明；p 值解释与使用规范 https://www.amstat.org/asa/files/pdfs/p-valuestatement.pdf
- `contamination-taxonomy-2024` · paper · 2024 · A Taxonomy for Data Contamination in Large Language Models — Medha Palavalli, Amanda Bertsch, Matthew R. Gormley；同行评议研讨会（ACL 2024 CONDA，abs comment）；LLM 数据污染分类框架 https://arxiv.org/abs/2407.08716v1
- `cos-prereg` · docs · 2024 · Preregistration — Center for Open Science；预注册平台与方法说明 https://www.cos.io/initiatives/prereg
- `evalsafetygap-2026` · survey · 2026 · EvalSafetyGap: A Hybrid Survey and Conceptual Framework for LLM Evaluation-Safety Failures — Buğra Alperen Uluırmak et al.；2026 预印本综述（373 项研究）；证据尚待同行评议 https://arxiv.org/abs/2606.30219
- `evaluation-power-2026` · paper · 2026 · Evaluation Power for Large Language Models: Demonstrations versus Comparisons — Connie Hong, Lunjia Hu, Kuan Liu et al.；预印本（2026-12）；LLM 评估的统计功效：展示 vs 比较 https://arxiv.org/abs/2612.31804v1
- `harness-disclosure-2026` · paper · 2026 · Stop Comparing LLM Agents Without Disclosing the Harness — Yunbei Zhang, Janet Wang, Yingqiang Ge et al.；预印本（2026-05）；Agent 对比必须披露 harness，否则不可复现 https://arxiv.org/abs/2605.23950v1
- `integritybench-2026` · paper · 2026 · IntegrityBench: Can LLMs Be Trusted as Co-Scientists? A Research Integrity Benchmark — Sai Sidhanth Manoharan Jayanthi, Yash Tripathi, Silu Sharma et al.；同行评议（NeurIPS 2026 Main，abs comment）；LLM 作为 co-scientist 的研究诚信基准 https://arxiv.org/abs/2608.12345v2
- `kapoor-2023-leakage` · paper · 2022 · Leakage and the Reproducibility Crisis in ML-based Science — Sayash Kapoor, Arvind Narayanan；同行评议期刊（Patterns 2023；arXiv 2022）；数据泄漏分类与 ML 科学可复现性危机 https://arxiv.org/abs/2207.07048v1
- `ml-repro-checklist` · docs · 2020 · NeurIPS 2020 ML Reproducibility Checklist — Joelle Pineau et al.；会议可复现性自查清单 https://www.cs.mcgill.ca/~jpineau/ReproducibilityChecklist.pdf
- `multiverse-analysis-2024` · paper · 2023 · One Model Many Scores: Using Multiverse Analysis to Prevent Fairness Hacking and Evaluate the Influence of Model Design Decisions — Jan Simson, Florian Pfisterer, Christoph Kern；同行评议（FAccT 2024，journal_ref）；多宇宙分析处理模型设计决策与公平性黑客 https://arxiv.org/abs/2308.16681v3
- `nature-repro-2016` · report · 2016 · 1,500 scientists lift the lid on reproducibility — Monya Baker；Nature 新闻调查（非同行评议研究）；可复现性危机证据 https://www.nature.com/articles/533452a
- `reforms-2024` · paper · 2023 · REFORMS: Reporting Standards for Machine Learning Based Science — Sayash Kapoor, Emily Cantrell, Kenny Peng et al.；同行评议期刊（Science Advances 2024-05-03；arXiv 2023）；ML 科学研究报告清单 REFORMS https://arxiv.org/abs/2308.07832v2
- `researchagent-2024` · paper · 2024 · ResearchAgent: Iterative Research Idea Generation over Scientific Literature with Large Language Models — Jinheon Baek, Sujay Kumar Jauhar, Silviu Cucerzan et al.；同行评议（NAACL 2025，abs comment）；基于文献迭代生成研究想法与方法的系统 https://arxiv.org/abs/2404.07738v2
- `sep-scientific-method` · docs · 2023 · Scientific Method — Stanford Encyclopedia of Philosophy；权威学术百科条目；科学哲学与假设检验背景 https://plato.stanford.edu/entries/scientific-method/

## 技术演进上下文

- 阶段「问题背景」：经验研究依赖观察、假设与实验，但机器学习早期论文常以单次结果、单一数据集和对比弱基线宣称进步。科学方法中的可证伪性、对照、随机化与重复原则提供反思框架；随着复现失败积累，社区开始系统讨论研究方法与证据标准问题。（局限：研究问题与基准指标脱节，过度概括、弱对照与选择性报告普遍存在。）
- 阶段「早期方法」：NLP/ML 论文逐步采用对照实验、消融与统计显著性检验：BLEU 等自动指标的置信区间与 bootstrap、Dror 等的显著性检验指南、Koehn 的配对 bootstrap 方法。实验从“跑一次看分数”转向报告多次运行、方差和基线差异，模型/任务比较开始有统计意识。（局限：显著性检验常被误用，p<0.05 替代效应量；多指标与多数据集选择偏差仍普遍。）
- 阶段「方法分化」：研究方法分成并行路线：确认性（预注册、假设检验、复制） vs 探索性（大规模试错、benchmark 驱动）；系统综述/证据分级 vs 快速迭代的 ML 实验；小规模代理实验 vs 大规模缩放验证。不同路线对样本量、报告规范和外部效度的要求不同。（局限：路线之间标准不兼容，探索性发现难以进入系统性证据，小规模结论又难以外推。）

## 岗位路径出现位置

- 大模型数据工程师（`data`）：先修知识
- 大模型算法研究员（`researcher`）：核心阶段 · 模型理论、推理边界与实验方法
- AI 评估与安全工程师（`eval-safety`）：进阶 · 研究质量与证据
- 对齐与可解释性研究员（`alignment-research`）：进阶 · 可扩展监督与科学方法
- 数学与 AI 基础理论（`foundations`）：前沿 · 基础理论前沿

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

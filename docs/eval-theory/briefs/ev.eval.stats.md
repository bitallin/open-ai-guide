# 写作简报 · 统计显著性与不确定性

- 主题 ID：`ev.eval.stats`
- 所属方向：`ev.eval` · 模型与 Agent 评估
- 主题页文件：`src/content/handbook/eval/eval/stats.md`
- 单元目录：`src/content/handbook/eval/eval/stats/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.ml.statistics
- 相关主题：ev.eval.theory, ev.res.stats, ev.res.experiment, ev.eval.dynamic, ev.eval.context, ev.eval.judge
- 方向调研笔记：`docs/eval-theory/research/ev.eval.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

评估分数是带抽样和随机性噪声的估计量，而不是精确常数。该主题覆盖置信区间与 bootstrap、成对比较与显著性检验、多重比较校正、效应量与方差分解、统计功效和报告规范；目标是把“模型差异”从采样噪声与基准选择偏差中分离出来。

## 本模块知识单元（按顺序写独立文件）

### 1. 把分数当作随机变量：抽样方差与置信区间（`ev.eval.stats.ci`）
- 文件：`src/content/handbook/eval/eval/stats/ci.md`
- order：1
- 摘要：基准题集是总体样本，模型得分会随题目抽样、解码随机性和标注噪声波动。按题目或样本做 bootstrap 重采样可估计指标的经验分布；报告 n、标准误、95% 置信区间与逐题方差，比小数点后的排名更有信息量。
- 必须覆盖的要点：
  - 测试集是总体的抽样，得分随题目采样与解码随机性变化，应报告置信区间
  - bootstrap 按题目或样本重采样，可估计 accuracy、F1 等指标的经验分布
  - 报告 n、标准误、95% CI 与逐题均值/方差，避免虚假精度
  - 小测试集或高方差任务应扩大样本或分层抽样，不能靠重复跑同一题集降低偏差
  - IRT/锚题可降低题目抽样方差，误差棒需报告抽样单元与区间校准（tinyBenchmarks、Fairness-IRT）
- 绑定来源 ID：errorbars-2024、dror-2018、tinybenchmarks-2024、fairness-irt-2024

### 2. 显著性检验与成对比较（`ev.eval.stats.compare`）
- 文件：`src/content/handbook/eval/eval/stats/compare.md`
- order：2
- 摘要：比较两个模型应利用同一批题目的配对结构。配对 bootstrap、McNemar 检验、随机化/置换检验都比独立样本 t 检验更合适，因为它们控制题目难度方差；报告差值及其置信区间比单报 p 值更能说明实际意义。
- 必须覆盖的要点：
  - 成对设计：同一题集比较模型，控制题目难度方差并提高检验功效
  - 常用方法：配对 bootstrap、McNemar 检验、近似随机化检验与置换检验
  - 应报告差值及置信区间，而不只报 p 值，防止“统计显著但无实际意义”
  - 多个模型分数相关，不能把各模型分数当作独立样本做简单 t 检验
  - 自适应评测与配对题集下应使用配对 bootstrap/McNemar 与校准区间，避免把相关样本当独立
- 绑定来源 ID：dror-2018、koehn-2004、errorbars-2024、fairness-irt-2024、deep-cat-2025

### 3. 多重比较、排行榜选择偏差与校正（`ev.eval.stats.multiple`）
- 文件：`src/content/handbook/eval/eval/stats/multiple.md`
- order：3
- 摘要：同时比较多模型、多数据集、多指标会膨胀假阳性。Benjamini-Hochberg 控制错误发现率（FDR），Bonferroni/Holm 控制族错误率（FWER）；排行榜榜首常落在统计并列区间，应报告校正结果、置信区间和并列解释。
- 必须覆盖的要点：
  - 多模型、多数据集、多指标的两两比较会放大假阳性，需要多重比较控制
  - Benjamini-Hochberg 控制 FDR；Bonferroni/Holm 控制 FWER，需报告校正方法
  - 排行榜“第一名”常处于统计并列范围，应按区间而非单一排序解释
  - 预注册主指标与分析计划，把探索性发现与确认性结论分开
  - 排行榜「并列」需按区间与选择偏差解释（Leaderboard Illusion、BetterBench），多重比较校正应公开方法
- 绑定来源 ID：statsmodels-multipletests、errorbars-2024、leaderboard-illusion-2025、betterbench-2024

### 4. 效应量、方差分解、功效与报告规范（`ev.eval.stats.report`）
- 文件：`src/content/handbook/eval/eval/stats/report.md`
- order：4
- 摘要：显著性与实际重要性不同：应报告差值、胜率差或标准化效应量，并分解模型间差异、题目难度、解码随机性和标注噪声。功效分析帮助规划样本量；报告应公开指标定义、种子、区间、检验方法与原始输出，减少选择性汇报。
- 必须覆盖的要点：
  - 报告效应量（差值、胜率差、Cohen's d 等）与区间，不只报 p 值或名次
  - 方差分解：区分模型差异、题目难度、采样随机性与标注者噪声
  - 多次运行/多种子应报告均值与分布，避免挑选最好运行结果
  - 预先做功效分析规划样本量，并公开种子、代码、检验与原始输出
  - 报告应包含误差棒、区间、原始输出、基准审计与预注册（BetterBench、Leaderboard Illusion、PAC-Bayes 裁判可靠性）
- 绑定来源 ID：lakens-2013、asa-pvalue-2016、errorbars-2024、betterbench-2024、leaderboard-illusion-2025、lamb-2026-pacbayes-llm-judges

### 5. 项目反应理论、题目标定与自适应测试（`ev.eval.stats.adaptive`）
- 文件：`src/content/handbook/eval/eval/stats/adaptive.md`
- order：5
- 摘要：把基准题目视为测量仪器：IRT 用题目难度/区分度与能力潜变量建模，可估计少量锚题上的能力、设计计算机化自适应测试并降低评测样本量；它也揭示题目偏置、信息量不足与跨群体测量不变性问题。
- 必须覆盖的要点：
  - IRT 将答对概率建模为能力与题目参数（难度、区分度、猜测）的函数，可用题目信息量而非固定题量设计评测
  - tinyBenchmarks 用 IRT 与锚题估计减少评测样本量，但依赖题库标定、代表性与锚题稳定性
  - 计算机化自适应测试（CAT）按后验能力选下一题，Deep CAT 用贝叶斯/神经网络改进选题与估计
  - 公平性评估需检验题目在不同群体上的测量不变性与差异题目功能（DIF）；IRT 也可用于安全评估的题目与严重度建模
  - 自适应与动态换题带来选择偏差、泄露与可比性问题，需固定版本、随机种子、题库标定与置信区间
- 绑定来源 ID：tinybenchmarks-2024、fairness-irt-2024、deep-cat-2025、irt-safety-2026、psychometric-judge-2026、llm-psychometrics-survey-2025、psychometric-leaderboards-2025、evaluating-llm-psychometrics-2024、stop-human-tests-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `errorbars-2024` · paper · 2024 · Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations — Evan Miller；预印本；评估误差棒与统计方法 https://arxiv.org/abs/2411.00640
- `dror-2018` · paper · 2018 · The Hitchhiker's Guide to Testing Statistical Significance in Natural Language Processing — Rotem Dror et al.；同行评议；NLP 显著性检验指南 https://aclanthology.org/P18-1128/
- `koehn-2004` · paper · 2004 · Statistical Significance Tests for Machine Translation Evaluation — Philipp Koehn；同行评议；机器翻译显著性检验 https://aclanthology.org/W04-3250/
- `tinybenchmarks-2024` · paper · 2024 · tinyBenchmarks: evaluating LLMs with fewer examples — Felipe Maia Polo, Lucas Weber, Leshem Choshen et al.；ICML 2024；tinyBenchmarks 用 IRT 与锚题估计减少评测样本量并给出误差控制 https://arxiv.org/abs/2402.14992v2
- `fairness-irt-2024` · paper · 2024 · Fairness Evaluation with Item Response Theory — Ziqi Xu, Sevvandi Kandanaarachchi, Cheng Soon Ong et al.；同行评议（WWW 2025；arXiv 2024）；用项目反应理论（IRT）做公平性评估与题目难度/区分度建模；正文将其作为个体公平性评估类比，不作为 LLM 基准跨群体 DIF 的直接证据 https://arxiv.org/abs/2411.02414v1
- `deep-cat-2025` · paper · 2025 · Deep Computerized Adaptive Testing — Jiguang Li, Robert Gibbons, Veronika Rockova；Psychometrika 2026（2025 预印本）；深度计算机化自适应测试，采用贝叶斯稀疏多维 IRT 与双深度 Q 学习选题（神经网络用于选题策略，而非能力/响应模型） https://arxiv.org/abs/2502.19275v4
- `irt-safety-2026` · paper · 2026 · Item Response Theory for AI Safety — Joshua Fonseca Rivera, Neil Shah, David Demitri Africa et al.；预印本（2026）；IRT for AI Safety 覆盖 8 个安全基准、5,255 题、192 个模型、三潜因子，用于选题与 person-fit 审计（非单一题目严重度参数建模） https://arxiv.org/abs/2608.05086v1
- `leaderboard-illusion-2025` · paper · 2025 · The Leaderboard Illusion — Shivalika Singh, Yiyang Nan, Alex Wang et al.；同行评议（NeurIPS 2025 Datasets & Benchmarks）；Leaderboard Illusion 分析排行榜数据访问不对称、私有测试与排名博弈 https://arxiv.org/abs/2504.20879v2
- `betterbench-2024` · paper · 2024 · BetterBench: Assessing AI Benchmarks, Uncovering Issues, and Establishing Best Practices — Anka Reuel, Amelia Hardy, Chandler Smith et al.；NeurIPS 2024 Spotlight；BetterBench 审计多个 AI 基准并给出设计与报告最佳实践 https://arxiv.org/abs/2411.12990v1
- `statsmodels-multipletests` · docs · 2024 · statsmodels: Multiple comparisons — statsmodels developers；官方文档；BH/FDR 与 FWER 多重比较校正实现 https://www.statsmodels.org/stable/stats.html
- `lakens-2013` · paper · 2013 · Calculating and reporting effect sizes to facilitate cumulative science: a practical primer for t-tests and ANOVAs — Daniël Lakens；同行评议；效应量实践指南 https://doi.org/10.3389/fpsyg.2013.00863
- `asa-pvalue-2016` · report · 2016 · The ASA Statement on p-Values: Context, Process, and Purpose — Ronald L. Wasserstein, Nicole A. Lazar；权威学会声明；p 值解释与使用规范 https://www.amstat.org/asa/files/pdfs/p-valuestatement.pdf
- `lamb-2026-pacbayes-llm-judges` · paper · 2026 · Tight PAC-Bayes Generalisation Guarantees for Large Language Model Judges — Tom A. Lamb, Philip H. S. Torr, Tim G. J. Rudner；预印本（2026-11）；面向 LLM 裁判的紧致/非空洞 PAC-Bayes 证书（压缩界改进） https://arxiv.org/abs/2611.20818
- `psychometric-judge-2026` · paper · 2026 · Evaluating LLM-as-a-Judge Beyond Score Alignment: A Psychometric Analysis of Residual Judging Difficulty — Longwei Cong et al.；同行评议（2026）；裁判难例心理测量分析 https://arxiv.org/abs/2610.02877
- `llm-psychometrics-survey-2025` · survey · 2025 · Large Language Model Psychometrics: A Systematic Review of Evaluation, Validation, and Enhancement — Haoran Ye, Jing Jin, Yuhang Xie et al.；预印本综述（2025-05）；LLM 心理测量学的评估、验证与增强 https://arxiv.org/abs/2505.08245v3
- `psychometric-leaderboards-2025` · paper · 2025 · Improving LLM Leaderboards with Psychometrical Methodology — Denis Federiakin；预印本（2025-01）；用心理测量方法改进 LLM 排行榜 https://arxiv.org/abs/2501.17200v1
- `evaluating-llm-psychometrics-2024` · paper · 2024 · Evaluating Large Language Models with Psychometrics — Yuan Li, Yue Huang, Hongyi Wang et al.；预印本（2024-06）；心理测量学视角评估 LLM https://arxiv.org/abs/2406.17675v2
- `stop-human-tests-2025` · paper · 2025 · Position: Stop Evaluating AI with Human Tests, Develop Principled, AI-specific Tests instead — Tom Sühr, Florian E. Dorner, Olawale Salaudeen et al.；预印本 position（2025-07）；反对用人类测验评估 AI，主张 AI 专用测量 https://arxiv.org/abs/2507.23009v2

单元绑定来源：
- `asa-pvalue-2016` · report · 2016 · The ASA Statement on p-Values: Context, Process, and Purpose — Ronald L. Wasserstein, Nicole A. Lazar；权威学会声明；p 值解释与使用规范 https://www.amstat.org/asa/files/pdfs/p-valuestatement.pdf
- `betterbench-2024` · paper · 2024 · BetterBench: Assessing AI Benchmarks, Uncovering Issues, and Establishing Best Practices — Anka Reuel, Amelia Hardy, Chandler Smith et al.；NeurIPS 2024 Spotlight；BetterBench 审计多个 AI 基准并给出设计与报告最佳实践 https://arxiv.org/abs/2411.12990v1
- `deep-cat-2025` · paper · 2025 · Deep Computerized Adaptive Testing — Jiguang Li, Robert Gibbons, Veronika Rockova；Psychometrika 2026（2025 预印本）；深度计算机化自适应测试，采用贝叶斯稀疏多维 IRT 与双深度 Q 学习选题（神经网络用于选题策略，而非能力/响应模型） https://arxiv.org/abs/2502.19275v4
- `dror-2018` · paper · 2018 · The Hitchhiker's Guide to Testing Statistical Significance in Natural Language Processing — Rotem Dror et al.；同行评议；NLP 显著性检验指南 https://aclanthology.org/P18-1128/
- `errorbars-2024` · paper · 2024 · Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations — Evan Miller；预印本；评估误差棒与统计方法 https://arxiv.org/abs/2411.00640
- `evaluating-llm-psychometrics-2024` · paper · 2024 · Evaluating Large Language Models with Psychometrics — Yuan Li, Yue Huang, Hongyi Wang et al.；预印本（2024-06）；心理测量学视角评估 LLM https://arxiv.org/abs/2406.17675v2
- `fairness-irt-2024` · paper · 2024 · Fairness Evaluation with Item Response Theory — Ziqi Xu, Sevvandi Kandanaarachchi, Cheng Soon Ong et al.；同行评议（WWW 2025；arXiv 2024）；用项目反应理论（IRT）做公平性评估与题目难度/区分度建模；正文将其作为个体公平性评估类比，不作为 LLM 基准跨群体 DIF 的直接证据 https://arxiv.org/abs/2411.02414v1
- `irt-safety-2026` · paper · 2026 · Item Response Theory for AI Safety — Joshua Fonseca Rivera, Neil Shah, David Demitri Africa et al.；预印本（2026）；IRT for AI Safety 覆盖 8 个安全基准、5,255 题、192 个模型、三潜因子，用于选题与 person-fit 审计（非单一题目严重度参数建模） https://arxiv.org/abs/2608.05086v1
- `koehn-2004` · paper · 2004 · Statistical Significance Tests for Machine Translation Evaluation — Philipp Koehn；同行评议；机器翻译显著性检验 https://aclanthology.org/W04-3250/
- `lakens-2013` · paper · 2013 · Calculating and reporting effect sizes to facilitate cumulative science: a practical primer for t-tests and ANOVAs — Daniël Lakens；同行评议；效应量实践指南 https://doi.org/10.3389/fpsyg.2013.00863
- `lamb-2026-pacbayes-llm-judges` · paper · 2026 · Tight PAC-Bayes Generalisation Guarantees for Large Language Model Judges — Tom A. Lamb, Philip H. S. Torr, Tim G. J. Rudner；预印本（2026-11）；面向 LLM 裁判的紧致/非空洞 PAC-Bayes 证书（压缩界改进） https://arxiv.org/abs/2611.20818
- `leaderboard-illusion-2025` · paper · 2025 · The Leaderboard Illusion — Shivalika Singh, Yiyang Nan, Alex Wang et al.；同行评议（NeurIPS 2025 Datasets & Benchmarks）；Leaderboard Illusion 分析排行榜数据访问不对称、私有测试与排名博弈 https://arxiv.org/abs/2504.20879v2
- `llm-psychometrics-survey-2025` · survey · 2025 · Large Language Model Psychometrics: A Systematic Review of Evaluation, Validation, and Enhancement — Haoran Ye, Jing Jin, Yuhang Xie et al.；预印本综述（2025-05）；LLM 心理测量学的评估、验证与增强 https://arxiv.org/abs/2505.08245v3
- `psychometric-judge-2026` · paper · 2026 · Evaluating LLM-as-a-Judge Beyond Score Alignment: A Psychometric Analysis of Residual Judging Difficulty — Longwei Cong et al.；同行评议（2026）；裁判难例心理测量分析 https://arxiv.org/abs/2610.02877
- `psychometric-leaderboards-2025` · paper · 2025 · Improving LLM Leaderboards with Psychometrical Methodology — Denis Federiakin；预印本（2025-01）；用心理测量方法改进 LLM 排行榜 https://arxiv.org/abs/2501.17200v1
- `statsmodels-multipletests` · docs · 2024 · statsmodels: Multiple comparisons — statsmodels developers；官方文档；BH/FDR 与 FWER 多重比较校正实现 https://www.statsmodels.org/stable/stats.html
- `stop-human-tests-2025` · paper · 2025 · Position: Stop Evaluating AI with Human Tests, Develop Principled, AI-specific Tests instead — Tom Sühr, Florian E. Dorner, Olawale Salaudeen et al.；预印本 position（2025-07）；反对用人类测验评估 AI，主张 AI 专用测量 https://arxiv.org/abs/2507.23009v2
- `tinybenchmarks-2024` · paper · 2024 · tinyBenchmarks: evaluating LLMs with fewer examples — Felipe Maia Polo, Lucas Weber, Leshem Choshen et al.；ICML 2024；tinyBenchmarks 用 IRT 与锚题估计减少评测样本量并给出误差控制 https://arxiv.org/abs/2402.14992v2

## 技术演进上下文

- 阶段「理论基础」：测量学与心理测量提供构念效度、信度与操作化定义；统计推断给出抽样误差、置信区间和假设检验。HELM 等将多场景、多指标与统一协议引入语言模型评估，强调准确率之外还要报告校准、鲁棒性、公平性与效率，从而奠定“评估是测量系统”的基础。（局限：构念与代理指标仍难对齐，多指标体系带来的多重比较与解释负担尚未解决。）
- 阶段「核心瓶颈」：排行榜竞速带来三重症结：测试题泄露或改写进入训练数据造成污染；模型针对基准提示和格式优化而非真实能力；小样本与单次运行的分数差异落在噪声内。同时开放生成缺少唯一答案，传统 n-gram 指标与人类判断相关性有限，人评昂贵且主观。（局限：静态基准可信度下降，换题又损失纵向可比性；人工评估成本高并引入标注者偏差。）
- 阶段「技术突破」：多线突破出现：LiveBench 与私有 ARC-AGI 以定期换题、时间切分和私有留出对抗污染；MT-Bench、Chatbot Arena、G-Eval 把人类偏好与 LLM 裁判规模化；SWE-bench、WebArena、τ-bench 将评估从问答推进到真实仓库、网站与多轮工具任务；评估误差棒与 bootstrap 让分数带置信区间。（局限：LLM 裁判有位置、冗长和自我偏好；Agent 评估昂贵、环境脆弱且轨迹难复现；动态基准跨时间不可直接比较。）
- 阶段「前沿探索」：2025–2026 研究聚焦评估—安全共同失效：LLM 裁判的心理测量与难例结构、长文与多轮可靠性、Agent 轨迹与动态环境、抗污染实时基准、私有集审计与“误差棒+配对检验”的标准化。EvalSafetyGap 等综述指出基准分数、奖励与安全指标提升并不必然对应真实能力的改善。（局限：新基准与裁判更新快、可比性弱，许多 2026 结果尚为预印本，需独立复现与外部效度证据。）
- 阶段「开放问题」：开放问题包括：基准分数对真实部署成功率的预测效度有多大；LLM 裁判在长文、多轮、跨语言与安全边界上如何达到可复现人类水平；动态评估如何兼顾抗污染与跨时间可比；Agent 评估如何同时刻画终态、过程安全与成本；以及排行榜选择偏差下的统计报告规范。（局限：这些问题缺少跨领域长期验证数据与统一标准，短期难以形成稳定结论。）

## 岗位路径出现位置

- 大模型算法研究员（`researcher`）：进阶 · 评估计量
- RAG 与搜索算法工程师（`rag-search`）：进阶 · 搜索评估科学
- AI 评估与安全工程师（`eval-safety`）：核心阶段 · 评估理论与统计
- 数学与 AI 基础理论（`foundations`）：进阶 · 评估、因果与科学方法

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

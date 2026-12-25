# 写作简报 · 人评、标注一致性与盲评

- 主题 ID：`ev.eval.human`
- 所属方向：`ev.eval` · 模型与 Agent 评估
- 主题页文件：`src/content/handbook/eval/eval/human.md`
- 单元目录：`src/content/handbook/eval/eval/human/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：ev.eval.theory, fnd.ml.statistics
- 相关主题：ev.eval.judge, ev.eval.generation, ev.res.stats, ev.res.experiment
- 方向调研笔记：`docs/eval-theory/research/ev.eval.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

人评是开放生成质量的参照标准，但成本高、主观性强且易受标注协议与评估者偏差影响。该主题覆盖点wise/成对偏好、rubric 设计、Cohen/Fleiss kappa 一致性、盲评与随机化位置控制，以及众包与专家评估之间的取舍。

## 本模块知识单元（按顺序写独立文件）

### 1. 评测量表与任务设计（`ev.eval.human.protocol`）
- 文件：`src/content/handbook/eval/eval/human/protocol.md`
- order：1
- 摘要：人评协议要定义评什么、如何评、谁来评：点wise Likert、成对偏好还是排序，各自改变偏差结构。好的 rubric 给出维度、锚点示例和边界案例，并通过培训、试标与黄金题校准标注者，同时记录激励与环境。
- 必须覆盖的要点：
  - 点wise 评分（如 1–5 分）易受刻度使用差异影响，pairwise 偏好通常更稳定但信息量较低
  - rubric 要写清维度、锚点示例与边界案例，减少“好/坏”的笼统主观判断
  - 标注者培训、试标与黄金题用于校准；需记录招募渠道、激励和疲劳控制
  - 人类基线先测专家—普通标注者一致性，再解释模型与人类评分差距
  - 样本高效人评（最大差异竞赛）可在有限标注预算下保持偏好区分，但需报告抽样与代表性
- 绑定来源 ID：mtbench-2023、arena-2024、sample-efficient-human-eval-2024

### 2. 一致性度量：Cohen/Fleiss kappa 与分歧诊断（`ev.eval.human.agreement`）
- 文件：`src/content/handbook/eval/eval/human/agreement.md`
- order：2
- 摘要：一致性指标量化不同标注者在同一题目上的可重复程度。Cohen's κ 适合两名标注者，Fleiss' κ 扩展到多名，连续评分可用 ICC 或 Krippendorff α；κ 受类别流行度和偏斜影响，必须与原始一致率和混淆一起看。
- 必须覆盖的要点：
  - Cohen's κ 校正随机一致，适用于两名标注者；Fleiss' κ 扩展到多名标注者
  - κ 受类别 prevalence 与评分分布偏斜影响，需同时报告原始一致率与混淆矩阵
  - 连续评分可用 ICC 或 Krippendorff α；胜率型偏好可用 Bradley-Terry 聚合
  - 低一致不能直接归咎于标注者能力，可能来自题目歧义、多解性或标准缺失
  - 人评效率与一致性存在权衡：样本高效设计需同时报告标注量、人群构成与一致性区间，不能只看均值
- 绑定来源 ID：statsmodels-fleiss、sklearn-cohen、sample-efficient-human-eval-2024

### 3. 盲评、位置与随机化控制（`ev.eval.human.blind`）
- 文件：`src/content/handbook/eval/eval/human/blind.md`
- order：3
- 摘要：盲评隐藏模型身份与来源，减少品牌光环和自我偏好；成对比较中随机交换 A/B 顺序并对冲统计，可抵消位置偏差。Chatbot Arena 通过匿名两两投票与 Bradley-Terry 模型聚合大众偏好，是公开盲评基础设施的代表。
- 必须覆盖的要点：
  - 盲评隐藏模型身份、系统提示与作者，避免品牌、声望与自我偏好影响判断
  - 成对比较应随机交换 A/B 顺序并双向汇总，抵消位置偏差与近因效应
  - 需控制长度、格式与拒答率等混杂，否则“更长/更客气”会被误判为质量更高
  - Chatbot Arena 用匿名两两投票与 Bradley-Terry/Elo 拟合公开人类偏好排名
  - Arena 类平台存在数据访问、抽样与利益冲突问题，应公开抽样/去重规则与排行榜治理（Leaderboard Illusion）
- 绑定来源 ID：arena-2024、fair-evaluators-2023、leaderboard-illusion-2025

### 4. 众包、专家评估与实践偏差（`ev.eval.human.practice`）
- 文件：`src/content/handbook/eval/eval/human/practice.md`
- order：4
- 摘要：众包人评便宜、可扩展但质量参差，专家评估准确但贵且样本小。两者都存在选择偏差：标注者画像、语言、文化与激励会改变偏好结论。实践上需做注意力检测、重复题、事后抽检，并公开标注者构成与协议。
- 必须覆盖的要点：
  - 众包与专家各有取舍：前者覆盖广、成本低，后者专业但昂贵且样本受限
  - 标注者人口特征、语言背景与激励会影响偏好结论，应披露人群与筛选条件
  - 质量控制：注意力检测、重复题、一致性筛查、黄金标准与事后抽检
  - 人评与自动指标往往只有中低相关，不能把人评当作可被轻易替代的标签
  - 人评与自动裁判的一致性需按任务与人群分层，样本高效人评是成本折中而非金标准替代
- 绑定来源 ID：mtbench-2023、evalsafetygap-2026、sample-efficient-human-eval-2024、llm-judge-survey-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `mtbench-2023` · paper · 2023 · Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena — Lianmin Zheng et al.；同行评议；LLM-as-a-Judge 与 MT-Bench https://arxiv.org/abs/2306.05685
- `arena-2024` · paper · 2024 · Chatbot Arena: An Open Platform for Evaluating LLMs by Human Preference — Wei-Lin Chiang et al.；同行评议；Chatbot Arena 人类偏好评测 https://arxiv.org/abs/2403.04132
- `statsmodels-fleiss` · docs · 2024 · statsmodels.stats.inter_rater.fleiss_kappa — statsmodels documentation — statsmodels developers；官方文档；Fleiss κ 的实现与定义 https://www.statsmodels.org/stable/generated/statsmodels.stats.inter_rater.fleiss_kappa.html
- `sample-efficient-human-eval-2024` · paper · 2024 · Sample-Efficient Human Evaluation of Large Language Models via Maximum Discrepancy Competition — Kehua Feng, Keyan Ding, Hongzhi Tan et al.；ACL 2025；最大差异竞赛（MDC）做样本高效人评，减少标注量并保持偏好区分 https://arxiv.org/abs/2404.08008v2
- `leaderboard-illusion-2025` · paper · 2025 · The Leaderboard Illusion — Shivalika Singh, Yiyang Nan, Alex Wang et al.；同行评议（NeurIPS 2025 Datasets & Benchmarks）；Leaderboard Illusion 分析排行榜数据访问不对称、私有测试与排名博弈 https://arxiv.org/abs/2504.20879v2
- `sklearn-cohen` · docs · 2024 · sklearn.metrics.cohen_kappa_score — scikit-learn documentation — scikit-learn developers；官方文档；Cohen κ 的计算 https://scikit-learn.org/stable/modules/generated/sklearn.metrics.cohen_kappa_score.html
- `fair-evaluators-2023` · paper · 2024 · Large Language Models are not Fair Evaluators — Peiyi Wang et al.；同行评议（ACL 2024；arXiv 2023）；LLM 评估中的位置偏差 https://arxiv.org/abs/2305.17926
- `evalsafetygap-2026` · survey · 2026 · EvalSafetyGap: A Hybrid Survey and Conceptual Framework for LLM Evaluation-Safety Failures — Buğra Alperen Uluırmak et al.；2026 预印本综述（373 项研究）；证据尚待同行评议 https://arxiv.org/abs/2606.30219
- `llm-judge-survey-2024` · survey · 2024 · A Survey on LLM-as-a-Judge — Jiawei Gu, Xuhui Jiang, Zhichao Shi et al.；arXiv 2024 预印本；另有同行评议期刊版 The Innovation 2026，DOI:10.1016/j.xinn.2025.101253 https://arxiv.org/abs/2411.15594v6

单元绑定来源：
- `arena-2024` · paper · 2024 · Chatbot Arena: An Open Platform for Evaluating LLMs by Human Preference — Wei-Lin Chiang et al.；同行评议；Chatbot Arena 人类偏好评测 https://arxiv.org/abs/2403.04132
- `evalsafetygap-2026` · survey · 2026 · EvalSafetyGap: A Hybrid Survey and Conceptual Framework for LLM Evaluation-Safety Failures — Buğra Alperen Uluırmak et al.；2026 预印本综述（373 项研究）；证据尚待同行评议 https://arxiv.org/abs/2606.30219
- `fair-evaluators-2023` · paper · 2024 · Large Language Models are not Fair Evaluators — Peiyi Wang et al.；同行评议（ACL 2024；arXiv 2023）；LLM 评估中的位置偏差 https://arxiv.org/abs/2305.17926
- `leaderboard-illusion-2025` · paper · 2025 · The Leaderboard Illusion — Shivalika Singh, Yiyang Nan, Alex Wang et al.；同行评议（NeurIPS 2025 Datasets & Benchmarks）；Leaderboard Illusion 分析排行榜数据访问不对称、私有测试与排名博弈 https://arxiv.org/abs/2504.20879v2
- `llm-judge-survey-2024` · survey · 2024 · A Survey on LLM-as-a-Judge — Jiawei Gu, Xuhui Jiang, Zhichao Shi et al.；arXiv 2024 预印本；另有同行评议期刊版 The Innovation 2026，DOI:10.1016/j.xinn.2025.101253 https://arxiv.org/abs/2411.15594v6
- `mtbench-2023` · paper · 2023 · Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena — Lianmin Zheng et al.；同行评议；LLM-as-a-Judge 与 MT-Bench https://arxiv.org/abs/2306.05685
- `sample-efficient-human-eval-2024` · paper · 2024 · Sample-Efficient Human Evaluation of Large Language Models via Maximum Discrepancy Competition — Kehua Feng, Keyan Ding, Hongzhi Tan et al.；ACL 2025；最大差异竞赛（MDC）做样本高效人评，减少标注量并保持偏好区分 https://arxiv.org/abs/2404.08008v2
- `sklearn-cohen` · docs · 2024 · sklearn.metrics.cohen_kappa_score — scikit-learn documentation — scikit-learn developers；官方文档；Cohen κ 的计算 https://scikit-learn.org/stable/modules/generated/sklearn.metrics.cohen_kappa_score.html
- `statsmodels-fleiss` · docs · 2024 · statsmodels.stats.inter_rater.fleiss_kappa — statsmodels documentation — statsmodels developers；官方文档；Fleiss κ 的实现与定义 https://www.statsmodels.org/stable/generated/statsmodels.stats.inter_rater.fleiss_kappa.html

## 技术演进上下文

- 阶段「核心瓶颈」：排行榜竞速带来三重症结：测试题泄露或改写进入训练数据造成污染；模型针对基准提示和格式优化而非真实能力；小样本与单次运行的分数差异落在噪声内。同时开放生成缺少唯一答案，传统 n-gram 指标与人类判断相关性有限，人评昂贵且主观。（局限：静态基准可信度下降，换题又损失纵向可比性；人工评估成本高并引入标注者偏差。）
- 阶段「方法分化」：评估分化为多条并行路线：静态基准与动态抗污染评估；人工盲评与 LLM-as-a-Judge；单轮生成指标与 Agent 终态/pass^k 评测；通用能力榜与领域/安全专项评估。每条路线各有交换：标准化程度、成本、真实性与可解释性不同，不能彼此替代。（局限：路线之间缺乏统一校准与外部效度验证，跨基准分数和跨裁判结论难以换算。）

## 岗位路径出现位置

- 大模型后训练工程师（`posttraining`）：核心阶段 · 偏好数据、奖励建模与偏好优化
- 多模态算法工程师（`multimodal`）：前沿 · 多模态评测与安全
- LLM 应用工程师（`llm-app`）：进阶 · 评估与质量门禁
- AI 评估与安全工程师（`eval-safety`）：核心阶段 · 评估方法与人类校准
- 对齐与可解释性研究员（`alignment-research`）：进阶 · 可扩展监督与科学方法

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

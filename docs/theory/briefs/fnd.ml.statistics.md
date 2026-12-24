# 写作简报 · 模型评估与统计推断

- 主题 ID：`fnd.ml.statistics`
- 所属方向：`fnd.ml` · 机器学习与优化理论
- 主题页文件：`src/content/handbook/foundations/ml/statistics.md`
- 单元目录：`src/content/handbook/foundations/ml/statistics/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.math.probability, fnd.ml.learning
- 相关主题：ev.res.stats, ev.eval.stats, fnd.dl.training
- 方向调研笔记：`docs/theory/research/fnd.ml.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

模型评估决定“模型是否真的更好”，涉及数据划分、指标选择、重采样与不确定性量化。本主题覆盖交叉验证与自助法、假设检验与置信区间、效应量、多重比较与指标校准，为基准比较和 A/B 实验提供统计工具；分布偏移下的评估方法见相邻主题。

## 本模块知识单元（按顺序写独立文件）

### 1. 训练/验证/测试划分与交叉验证（`fnd.ml.statistics.splits-cv`）
- 文件：`src/content/handbook/foundations/ml/statistics/splits-cv.md`
- order：1
- 摘要：评估第一步是构造独立于训练的测试数据。k 折交叉验证在有限数据上平衡训练与评估，分层、分组与时间序列划分则避免样本依赖导致的乐观偏差，嵌套交叉验证分离调参与评估。
- 必须覆盖的要点：
  - 数据泄漏、测试集污染与重复样本
  - k 折交叉验证、留一法与分层抽样
  - 时间序列、分组与嵌套交叉验证
  - 交叉验证估计的方差与悲观/乐观偏差
- 绑定来源 ID：esl、nadeau-bengio-2003

### 2. 自助法与重采样估计（`fnd.ml.statistics.bootstrap`）
- 文件：`src/content/handbook/foundations/ml/statistics/bootstrap.md`
- order：2
- 摘要：自助法从经验分布有放回抽样，以重采样分布近似统计量的抽样分布。它适用于难以解析求导的指标，可估计偏差、标准误与置信区间，但在小样本与依赖数据上需谨慎。
- 必须覆盖的要点：
  - 经验分布函数与有放回重采样
  - bootstrap 标准误、偏差修正与 BCa 区间
  - 成对/分层 bootstrap 与时间序列块采样
  - 失败情形：重尾、参数依赖与计算成本
- 绑定来源 ID：efron-1979

### 3. 假设检验、置信区间与多重比较（`fnd.ml.statistics.hypothesis-multiple`）
- 文件：`src/content/handbook/foundations/ml/statistics/hypothesis-multiple.md`
- order：3
- 摘要：假设检验量化观测差异是否超出随机波动，p 值与置信区间需配合效应量解读。比较多个模型时多重比较会膨胀假阳性，需校正或使用预注册与统一评估协议。
- 必须覆盖的要点：
  - 原假设、p 值、第一/二类错误与检验功效
  - 配对 t 检验、McNemar、Wilcoxon 与 Nemenyi 检验
  - 效应量、置信区间与统计显著性的区别
  - Holm/Bonferroni、FDR 与多重比较校正
  - 等价/非劣性检验、预注册与可复现性
- 绑定来源 ID：demsar-2006、nadeau-bengio-2003

### 4. 指标、校准与分布偏移（`fnd.ml.statistics.metrics-calibration`）
- 文件：`src/content/handbook/foundations/ml/statistics/metrics-calibration.md`
- order：4
- 摘要：不同指标对应不同错误代价：精确率/召回率权衡类别不平衡，PR-AUC 对正类稀少更敏感，校准衡量预测概率是否可信。本单元覆盖混淆矩阵、ROC/PR 曲线、Brier/ECE 与 proper scoring；分布偏移与选择性预测见分布偏移主题。
- 必须覆盖的要点：
  - 混淆矩阵、精确率、召回率与 F1 的取舍
  - ROC-AUC 与 PR-AUC 的性质差异及类别不平衡
  - 校准曲线、Brier 分数、ECE 与温度缩放
  - proper scoring rule 与概率预测评估
  - 阈值选择、代价敏感决策与置信区间
- 绑定来源 ID：scikit-eval、nadeau-bengio-2003

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `efron-1979` · paper · 1979 · Bootstrap Methods: Another Look at the Jackknife — Bradley Efron；同行评议；bootstrap 原始论文 https://doi.org/10.1214/aos/1176344552
- `nadeau-bengio-2003` · paper · 2003 · Inference for the Generalization Error — Claude Nadeau, Yoshua Bengio；同行评议；交叉验证方差估计与修正 t 检验 https://link.springer.com/article/10.1023/A:1024068626366
- `demsar-2006` · paper · 2006 · Statistical Comparisons of Classifiers over Multiple Data Sets — Janez Demšar；同行评议；分类器比较的显著性检验建议 https://www.jmlr.org/papers/v7/demsar06a.html

单元绑定来源：
- `demsar-2006` · paper · 2006 · Statistical Comparisons of Classifiers over Multiple Data Sets — Janez Demšar；同行评议；分类器比较的显著性检验建议 https://www.jmlr.org/papers/v7/demsar06a.html
- `efron-1979` · paper · 1979 · Bootstrap Methods: Another Look at the Jackknife — Bradley Efron；同行评议；bootstrap 原始论文 https://doi.org/10.1214/aos/1176344552
- `esl` · book · 2009 · The Elements of Statistical Learning (2nd ed.) — Trevor Hastie, Robert Tibshirani, Jerome Friedman；教材；经典监督学习、交叉验证与集成方法 https://www.statlearning.com/
- `nadeau-bengio-2003` · paper · 2003 · Inference for the Generalization Error — Claude Nadeau, Yoshua Bengio；同行评议；交叉验证方差估计与修正 t 检验 https://link.springer.com/article/10.1023/A:1024068626366
- `scikit-eval` · docs · 2025 · Metrics and scoring: quantifying the quality of predictions — scikit-learn developers；官方文档；分类/回归指标与交叉验证接口 https://scikit-learn.org/stable/modules/model_evaluation.html

## 技术演进上下文

- 阶段「早期方法」：在中小规模数据上，SVM、随机森林、梯度提升与概率图模型是主流。它们依赖特征工程、核函数与集成策略，在表格、文本分类与结构化预测中取得稳定效果。（局限：特征工程成本高，模型难以直接从原始像素、音频或文本端到端扩展。）
- 阶段「当前主流」：预训练-微调与大模型成为主流范式，优化器、学习率调度与数据规模成为关键变量；交叉验证、置信区间与显著性检验逐渐融入模型比较和基准评估，强调可复现性。（局限：主流基准易饱和、被污染，统计显著未必等于实际效用。）
- 阶段「前沿探索」：双下降、隐式偏置、神经正切核与 PAC-Bayes 重新激活学习理论；贝叶斯推断、因果表示学习与分布偏移/OOD 泛化成为可信机器学习的核心；自监督与基础模型探索无标注迁移；评估理论关注动态基准、污染、置信区间与不确定性。（局限：新理论多在小模型或简化设定下验证，向基础模型外推仍需谨慎。）
- 阶段「开放问题」：核心开放问题包括：能否给出解释过参数化与记忆的统一泛化理论？自监督表示的质量如何跨任务度量与比较？统计显著性如何与真实部署收益对齐？（局限：开放问题需要新度量与受控实验，现有基准与理论工具都存在缺口。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：先修知识
- 大模型数据工程师（`data`）：核心阶段 · 清洗、去重、隐私与合规
- 大模型后训练工程师（`posttraining`）：核心阶段 · 偏好数据、奖励建模与偏好优化
- 大模型算法研究员（`researcher`）：核心阶段 · 学习、优化与表示理论
- 多模态算法工程师（`multimodal`）：先修知识
- RAG 与搜索算法工程师（`rag-search`）：核心阶段 · 检索理论与文本表示
- LLM 应用工程师（`llm-app`）：先修知识
- Agent 应用工程师（`agent-app`）：先修知识
- Agent Harness 工程师（`agent-harness`）：先修知识
- AI 评估与安全工程师（`eval-safety`）：核心阶段 · 评估理论与统计
- 对齐与可解释性研究员（`alignment-research`）：先修知识
- 具身智能算法工程师（`embodied`）：先修知识
- 数学与 AI 基础理论（`foundations`）：核心阶段 · 机器学习、优化与统计推断

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。

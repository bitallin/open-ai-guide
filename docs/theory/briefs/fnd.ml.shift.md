# 写作简报 · 分布偏移、鲁棒性与 OOD 泛化

- 主题 ID：`fnd.ml.shift`
- 所属方向：`fnd.ml` · 机器学习与优化理论
- 主题页文件：`src/content/handbook/foundations/ml/shift.md`
- 单元目录：`src/content/handbook/foundations/ml/shift/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.ml.learning, fnd.ml.statistics
- 相关主题：fnd.ml.representation, fnd.ml.causal, ev.eval.theory, core.posttrain.eval
- 方向调研笔记：`docs/theory/research/fnd.ml.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

训练与部署分布不一致是机器学习最常见的失败来源。本主题系统区分协变量偏移、标签偏移、概念偏移与子群偏移，覆盖重要性加权、领域适应、不变表示/IRM、OOD 检测、选择性预测与长尾学习，强调可识别性假设与基准设计。

## 本模块知识单元（按顺序写独立文件）

### 1. 分布偏移的类型、假设与可识别性（`fnd.ml.shift.taxonomy`）
- 文件：`src/content/handbook/foundations/ml/shift/taxonomy.md`
- order：1
- 摘要：按 P(X)、P(Y|X)、P(X|Y) 的变化区分协变量偏移、标签偏移、概念偏移与子群偏移；不同方法只在特定假设下有效，且从无标注目标域判断偏移类型本身往往不可识别。本单元给出统一分类、重要性权重来源与偏移检测的定位。
- 必须覆盖的要点：
  - 协变量/标签/概念/子群/领域偏移的定义
  - 联合分布分解与偏移的可识别性
  - 领域适应、领域泛化与持续学习设定
  - 重要性权重 w(x)=p_t(x)/p_s(x) 及其方差
  - 偏移检测、无标签性能估计与基准陷阱
- 绑定来源 ID：ben-david-2010-domains、quinonero-candela-2009-dataset-shift、khan-2026-shift-survey

### 2. 重要性加权、协变量偏移与领域适应（`fnd.ml.shift.correction`）
- 文件：`src/content/handbook/foundations/ml/shift/correction.md`
- order：2
- 摘要：协变量偏移下用密度比加权可得到无偏风险估计，密度比可通过分类器、核均值嵌入或概率模型估计；领域适应通过对齐特征分布（MMD、对抗、统计矩）学习域不变表示，但负迁移、支持重叠不足与标签偏移叠加会使对齐失败。
- 必须覆盖的要点：
  - 密度比估计与重要性加权风险
  - 核均值嵌入、MMD 与最优传输对齐
  - 对抗领域适应（DANN）与梯度反转
  - 特征对齐的负迁移、支持重叠与诊断
  - 测试时适应与无监督域适应
- 绑定来源 ID：ben-david-2010-domains、sugiyama-2012-density-ratio、ganin-2016-dann

### 3. 不变风险最小化、因果不变性与领域泛化（`fnd.ml.shift.invariance`）
- 文件：`src/content/handbook/foundations/ml/shift/invariance.md`
- order：3
- 摘要：IRM 追求在各环境中同时最优的预测器，因果机制视角主张利用不变的因果特征而非伪相关；多环境数据、不变预测器与领域泛化的理论保证有限，实践中与 ERM 的对比结果不一，基准的域选择与超参搜索也常引发争议。
- 必须覆盖的要点：
  - 多环境风险、不变预测器与 IRM
  - 因果不变性、反因果与伪相关/shortcut
  - VREx、group DRO 与多环境训练
  - IRM 的优化困难、理论局限与失败案例
  - 领域泛化基准、DomainBed 式评估与争议
- 绑定来源 ID：arjovsky-2019-irm、sagawa-2020-group-dro、khan-2026-shift-survey

### 4. OOD 检测、选择性预测与覆盖保证（`fnd.ml.shift.ood-selective`）
- 文件：`src/content/handbook/foundations/ml/shift/ood-selective.md`
- order：4
- 摘要：OOD 检测用置信度、能量、距离或密度估计判断输入是否来自训练分布；选择性预测用拒识阈值换取覆盖-精度权衡，保形预测提供分布无关的覆盖保证。校准、子群评估与部署阈值选择决定这些方法能否真正降低风险。
- 必须覆盖的要点：
  - 置信度阈值、温度缩放与校准
  - 基于能量/距离/密度的 OOD 检测
  - 选择性预测、覆盖-风险曲线与拒识
  - 保形预测与分布无关覆盖保证
  - 子群评估、OOD 基准与失败模式
- 绑定来源 ID：yang-2021-ood-survey、hendrycks-2019-corruptions、ye-2021-ood-bench

### 5. 类别不平衡、长尾学习与子群公平性（`fnd.ml.shift.longtail`）
- 文件：`src/content/handbook/foundations/ml/shift/longtail.md`
- order：5
- 摘要：长尾学习面对类别频率极端不均，重采样、重加权、logit adjustment 与解耦训练各有权衡；平均准确率会掩盖尾部类别的失败，需要 per-class、最差组与校准指标。子群评估与公平性要求把数据偏差和部署风险纳入训练目标。
- 必须覆盖的要点：
  - 长尾分布、不平衡率与尾部风险
  - 重采样、重加权与 logit adjustment
  - 解耦训练、分类器校准与表征学习
  - 长尾指标、最差组与 per-class 评估
  - 子群公平性、数据偏差与基础模型长尾
- 绑定来源 ID：menon-2020-logit-adjust、yang-2022-longtail-survey、koh-2020-wilds、sagawa-2020-group-dro

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `ben-david-2010-domains` · paper · 2010 · A theory of learning from different domains — Shai Ben-David, John Blitzer, Koby Crammer, Alex Kulesza, Fernando Pereira, Jennifer Wortman Vaughan；领域偏移与领域适应的理论界 https://doi.org/10.1007/s10994-009-5152-4
- `sagawa-2020-group-dro` · paper · 2019 · Distributionally Robust Neural Networks for Group Shifts: On the Importance of Regularization for Worst-Case Generalization — Shiori Sagawa, Pang Wei Koh, Tatsunori B. Hashimoto et al.；群分布鲁棒优化与群偏移 https://arxiv.org/abs/1911.08731v2
- `arjovsky-2019-irm` · paper · 2019 · Invariant Risk Minimization — Martin Arjovsky, Léon Bottou, Ishaan Gulrajani et al.；不变风险最小化 IRM（预印本，后续争论较多） https://arxiv.org/abs/1907.02893v3
- `khan-2026-shift-survey` · paper · 2026 · A Unified View of Distribution Shift in Machine Learning: From Classical Foundations to Foundation Models — Behraj Khan, Tahir Qasim Syed；2026 预印本综述；从经典到基础模型的分布偏移统一视角 https://arxiv.org/abs/2611.40336v1

单元绑定来源：
- `arjovsky-2019-irm` · paper · 2019 · Invariant Risk Minimization — Martin Arjovsky, Léon Bottou, Ishaan Gulrajani et al.；不变风险最小化 IRM（预印本，后续争论较多） https://arxiv.org/abs/1907.02893v3
- `ben-david-2010-domains` · paper · 2010 · A theory of learning from different domains — Shai Ben-David, John Blitzer, Koby Crammer, Alex Kulesza, Fernando Pereira, Jennifer Wortman Vaughan；领域偏移与领域适应的理论界 https://doi.org/10.1007/s10994-009-5152-4
- `ganin-2016-dann` · paper · 2016 · Domain-Adversarial Training of Neural Networks — Yaroslav Ganin, Evgeniya Ustinova, Hana Ajakan et al.；域对抗神经网络 https://arxiv.org/abs/1505.07818v4
- `hendrycks-2019-corruptions` · paper · 2019 · Benchmarking Neural Network Robustness to Common Corruptions and Perturbations — Dan Hendrycks, Thomas Dietterich；常见损坏与扰动下的鲁棒性基准 https://arxiv.org/abs/1903.12261v1
- `khan-2026-shift-survey` · paper · 2026 · A Unified View of Distribution Shift in Machine Learning: From Classical Foundations to Foundation Models — Behraj Khan, Tahir Qasim Syed；2026 预印本综述；从经典到基础模型的分布偏移统一视角 https://arxiv.org/abs/2611.40336v1
- `koh-2020-wilds` · paper · 2021 · WILDS: A Benchmark of in-the-Wild Distribution Shifts — Pang Wei Koh, Shiori Sagawa, Henrik Marklund et al.；WILDS：真实世界分布偏移基准 https://arxiv.org/abs/2012.07421v3
- `menon-2020-logit-adjust` · paper · 2021 · Long-tail learning via logit adjustment — Aditya Krishna Menon, Sadeep Jayasumana, Ankit Singh Rawat et al.；logit adjustment 长尾学习方法 https://arxiv.org/abs/2007.07314v2
- `quinonero-candela-2009-dataset-shift` · book · 2009 · Dataset Shift in Machine Learning — Joaquín Quiñonero-Candela, Masashi Sugiyama, Anton Schwaighofer, Neil D. Lawrence；教材；数据集偏移分类、重要性加权与领域适应（MIT Press 页面 curl 403，2026-12-23；ISBN 9780262170055） https://mitpress.mit.edu/9780262170055/dataset-shift-in-machine-learning/
- `sagawa-2020-group-dro` · paper · 2019 · Distributionally Robust Neural Networks for Group Shifts: On the Importance of Regularization for Worst-Case Generalization — Shiori Sagawa, Pang Wei Koh, Tatsunori B. Hashimoto et al.；群分布鲁棒优化与群偏移 https://arxiv.org/abs/1911.08731v2
- `sugiyama-2012-density-ratio` · book · 2012 · Density Ratio Estimation in Machine Learning — Masashi Sugiyama, Taiji Suzuki, Takafumi Kanamori；教材；密度比估计、协变量偏移校正与重要性加权（DOI curl 200） https://doi.org/10.1017/CBO9781139035613
- `yang-2021-ood-survey` · paper · 2021 · Generalized Out-of-Distribution Detection: A Survey — Jingkang Yang, Kaiyang Zhou, Yixuan Li et al.；广义 OOD 检测综述 https://arxiv.org/abs/2110.11334v3
- `yang-2022-longtail-survey` · paper · 2022 · A Survey on Long-Tailed Visual Recognition — Lu Yang, He Jiang, Qing Song et al.；长尾视觉识别综述 https://arxiv.org/abs/2205.13775v1
- `ye-2021-ood-bench` · paper · 2021 · OoD-Bench: Quantifying and Understanding Two Dimensions of Out-of-Distribution Generalization — Nanyang Ye, Kaican Li, Haoyue Bai et al.；OoD-Bench：OOD 泛化的两个维度基准 https://arxiv.org/abs/2106.03721v3

## 技术演进上下文

- 阶段「核心瓶颈」：数据规模与维度同时上升后，经典模型受限于手工特征与核矩阵规模；深度网络虽能端到端学习，却面临非凸训练、梯度消失与泛化之谜。更关键的是，训练与部署分布不一致时，平均误差指标会掩盖子群与 OOD 失败。（局限：容量理论无法解释深度网络的泛化，优化与泛化的双重难题叠加。）
- 阶段「当前主流」：预训练-微调与大模型成为主流范式，优化器、学习率调度与数据规模成为关键变量；交叉验证、置信区间与显著性检验逐渐融入模型比较和基准评估，强调可复现性。（局限：主流基准易饱和、被污染，统计显著未必等于实际效用。）
- 阶段「前沿探索」：双下降、隐式偏置、神经正切核与 PAC-Bayes 重新激活学习理论；贝叶斯推断、因果表示学习与分布偏移/OOD 泛化成为可信机器学习的核心；自监督与基础模型探索无标注迁移；评估理论关注动态基准、污染、置信区间与不确定性。（局限：新理论多在小模型或简化设定下验证，向基础模型外推仍需谨慎。）
- 阶段「开放问题」：核心开放问题包括：能否给出解释过参数化与记忆的统一泛化理论？自监督表示的质量如何跨任务度量与比较？统计显著性如何与真实部署收益对齐？（局限：开放问题需要新度量与受控实验，现有基准与理论工具都存在缺口。）

## 岗位路径出现位置

- 数学与 AI 基础理论（`foundations`）：核心阶段 · 机器学习、优化与统计推断

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。

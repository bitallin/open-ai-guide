# 写作简报 · 学习理论与泛化

- 主题 ID：`fnd.ml.learning`
- 所属方向：`fnd.ml` · 机器学习与优化理论
- 主题页文件：`src/content/handbook/foundations/ml/learning.md`
- 单元目录：`src/content/handbook/foundations/ml/learning/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.math.probability
- 相关主题：fnd.ml.statistics, fnd.ml.optimization, ev.res.method, fnd.math.information
- 方向调研笔记：`docs/theory/research/fnd.ml.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

学习理论回答模型为何能从有限样本泛化，用假设空间、经验风险最小化与容量概念刻画偏差-方差权衡。本主题覆盖 PAC 学习、VC 维、Rademacher 复杂度、算法稳定性与 PAC-Bayes，并讨论过参数化时代经典泛化界与“记忆”现象的冲突。

## 本模块知识单元（按顺序写独立文件）

### 1. 经验风险、泛化误差与偏差-方差（`fnd.ml.learning.risk-decomposition`）
- 文件：`src/content/handbook/foundations/ml/learning/risk-decomposition.md`
- order：1
- 摘要：学习问题被写为在数据分布上最小化期望风险，实际只能最小化经验风险；两者之差是泛化误差。近似误差与估计误差的分解刻画模型类与样本量的作用，而偏差-方差分解只在平方损失等特定设定下成立。
- 必须覆盖的要点：
  - 期望风险、经验风险与泛化差距的定义
  - 偏差-方差分解的平方损失前提与噪声项不可约
  - 近似误差（偏差）与估计误差（方差）的区分
  - 0-1 损失等非平方损失下不存在加性偏差-方差分解
  - 训练误差与测试误差曲线下的欠拟合/过拟合
- 绑定来源 ID：goodfellow-dl、mohri-fml

### 2. 假设空间容量、VC 维与 PAC 学习（`fnd.ml.learning.vc-pac`）
- 文件：`src/content/handbook/foundations/ml/learning/vc-pac.md`
- order：2
- 摘要：PAC 框架要求算法以高概率学到近似正确的假设，分 realizable 与 agnostic 两种设定；VC 维度量假设空间打散样本的能力，给出与分布无关的泛化上界和样本复杂度上下界。无免费午餐定理则说明没有分布先验就不存在普适最优算法。
- 必须覆盖的要点：
  - PAC 可学习性的 (ε,δ) 定义与 realizable/agnostic 设定
  - 增长函数、打散与 VC 维的计算例子
  - VC 泛化界、均匀收敛与结构风险最小化
  - VC 维给出的样本复杂度上界与下界
  - 无免费午餐定理：分布先验不可避免
- 绑定来源 ID：mohri-fml

### 3. Rademacher 复杂度与算法稳定性（`fnd.ml.learning.rademacher-stability`）
- 文件：`src/content/handbook/foundations/ml/learning/rademacher-stability.md`
- order：3
- 摘要：Rademacher 复杂度用独立随机符号与假设类的最大相关度量经验过程复杂度，可给出数据依赖的泛化界；算法稳定性从训练集扰动解释泛化，其界需要损失有界或替代损失等条件。
- 必须覆盖的要点：
  - Rademacher 复杂度的定义、对称化引理与经验过程解释
  - 与 VC 维、增长函数的比较及尺度差异
  - 假设类界与算法稳定性界的区别与所需假设
  - 稳定性界要求损失有界/替代损失，随机化算法需额外处理
  - 数据依赖界对深度网络应用时的松散之处
- 绑定来源 ID：mohri-fml

### 4. 过参数化、双下降与隐式正则（`fnd.ml.learning.overparameterization`）
- 文件：`src/content/handbook/foundations/ml/learning/overparameterization.md`
- order：4
- 摘要：深度网络参数远超样本仍能泛化，且测试误差随模型增大呈非单调的双下降曲线。本单元界定插值阈值、模型—样本双下降与最小范数解等条件，并把 NTK、良性过拟合与 grokking 的机制分析交叉到深度学习理论主题。
- 必须覆盖的要点：
  - 深度网络拟合随机标签与经典容量界的冲突
  - 双下降曲线、插值阈值与模型/样本规模效应
  - 梯度下降隐式偏置与最小范数解成立的条件
  - 插值解范数、数据几何与标签噪声的交互
  - 与深度学习理论的边界：NTK/良性过拟合/grokking 见 fnd.dl.theory
- 绑定来源 ID：zhang-2017-rethinking、nakkiran-2020-double-descent

### 5. PAC-Bayes、压缩界与最小描述长度（`fnd.ml.learning.pac-bayes`）
- 文件：`src/content/handbook/foundations/ml/learning/pac-bayes.md`
- order：5
- 摘要：PAC-Bayes 用对后验的 KL 复杂度与经验风险的权衡给出泛化界，适用于随机化预测器；压缩界与最小描述长度从“用多短的描述编码模型”解释泛化，与贝叶斯、信息论和算法信息论相连，但界常较松且依赖先验选择。
- 必须覆盖的要点：
  - PAC-Bayes 定理与先验/后验 KL 复杂度
  - 随机化预测器与 Gibbs 风险
  - 压缩界、最小描述长度与 Kolmogorov 复杂度
  - 界紧致性、先验选择与数据依赖界
  - 与 VC/Rademacher 界及深度网络应用的比较
- 绑定来源 ID：mohri-fml、mackay-itila、mcallester-1999-pacbayes、dziugaite-roy-2017-pacbayes、alquier-2024-pacbayes、lamb-2026-pacbayes-llm-judges

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `mohri-fml` · book · 2018 · Foundations of Machine Learning (2nd ed.) — Mehryar Mohri, Afshin Rostamizadeh, Ameet Talwalkar；教材；PAC 学习、VC 维、Rademacher 复杂度与泛化界 https://cs.nyu.edu/~mohri/mlbook/
- `goodfellow-dl` · book · 2016 · Deep Learning — Ian Goodfellow, Yoshua Bengio, Aaron Courville；教材；深度学习数学基础、反向传播与生成模型 https://www.deeplearningbook.org/
- `zhang-2017-rethinking` · paper · 2017 · Understanding deep learning requires rethinking generalization — Chiyuan Zhang et al.；同行评议；随机标签拟合与经典泛化理论冲突 https://arxiv.org/abs/1611.03530

单元绑定来源：
- `alquier-2024-pacbayes` · survey · 2024 · User-friendly introduction to PAC-Bayes bounds — Pierre Alquier；综述（arXiv 2021；FnT ML 2024 正式出版）；PAC-Bayes 界、KL、先验选择与紧致界 https://arxiv.org/abs/2110.11216
- `dziugaite-roy-2017-pacbayes` · paper · 2017 · Computing Nonvacuous Generalization Bounds for Deep (Stochastic) Neural Networks with Many More Parameters than Training Data — Gintare Karolina Dziugaite, Daniel M. Roy；同行评议；深度随机网络的非空洞 PAC-Bayes 泛化界 https://arxiv.org/abs/1703.11008
- `goodfellow-dl` · book · 2016 · Deep Learning — Ian Goodfellow, Yoshua Bengio, Aaron Courville；教材；深度学习数学基础、反向传播与生成模型 https://www.deeplearningbook.org/
- `lamb-2026-pacbayes-llm-judges` · paper · 2026 · Tight PAC-Bayes Generalisation Guarantees for Large Language Model Judges — Tom A. Lamb, Philip H. S. Torr, Tim G. J. Rudner；预印本（2026-11）；面向 LLM 裁判的紧致/非空洞 PAC-Bayes 证书（压缩界改进） https://arxiv.org/abs/2611.20818
- `mackay-itila` · book · 2003 · Information Theory, Inference, and Learning Algorithms — David J. C. MacKay；教材；熵、KL、编码与学习算法的信息论视角 https://www.inference.org.uk/mackay/itila/
- `mcallester-1999-pacbayes` · paper · 1999 · Some PAC-Bayesian Theorems — David A. McAllester；原始论文；PAC-Bayes 界与模型平均（DOI curl 200） https://doi.org/10.1023/A:1007618624809
- `mohri-fml` · book · 2018 · Foundations of Machine Learning (2nd ed.) — Mehryar Mohri, Afshin Rostamizadeh, Ameet Talwalkar；教材；PAC 学习、VC 维、Rademacher 复杂度与泛化界 https://cs.nyu.edu/~mohri/mlbook/
- `nakkiran-2020-double-descent` · paper · 2020 · Deep Double Descent: Where Bigger Models and More Data Hurt — Preetum Nakkiran et al.；同行评议；模型大小/数据量上的双下降现象 https://arxiv.org/abs/1912.02292
- `zhang-2017-rethinking` · paper · 2017 · Understanding deep learning requires rethinking generalization — Chiyuan Zhang et al.；同行评议；随机标签拟合与经典泛化理论冲突 https://arxiv.org/abs/1611.03530

## 技术演进上下文

- 阶段「问题背景」：统计决策理论把学习写成从数据估计决策函数的问题，线性回归、分类器与经验风险最小化构成基本框架。研究者很快发现训练误差低不等于泛化好，需要偏差-方差与样本量分析。（局限：早期理论假设模型类和分布简单，难以指导高维非线性任务。）
- 阶段「理论基础」：VC 维、PAC 学习、结构风险最小化与核方法给出泛化界和算法设计原则；凸优化为 SVM、逻辑回归与正则化提供求解保证。Rademacher 复杂度与稳定性进一步发展了更细的容量理论。（局限：这些界对深度网络往往过于松散，难以解释其实际泛化能力。）
- 阶段「核心瓶颈」：数据规模与维度同时上升后，经典模型受限于手工特征与核矩阵规模；深度网络虽能端到端学习，却面临非凸训练、梯度消失与泛化之谜。更关键的是，训练与部署分布不一致时，平均误差指标会掩盖子群与 OOD 失败。（局限：容量理论无法解释深度网络的泛化，优化与泛化的双重难题叠加。）
- 阶段「前沿探索」：双下降、隐式偏置、神经正切核与 PAC-Bayes 重新激活学习理论；贝叶斯推断、因果表示学习与分布偏移/OOD 泛化成为可信机器学习的核心；自监督与基础模型探索无标注迁移；评估理论关注动态基准、污染、置信区间与不确定性。（局限：新理论多在小模型或简化设定下验证，向基础模型外推仍需谨慎。）
- 阶段「开放问题」：核心开放问题包括：能否给出解释过参数化与记忆的统一泛化理论？自监督表示的质量如何跨任务度量与比较？统计显著性如何与真实部署收益对齐？（局限：开放问题需要新度量与受控实验，现有基准与理论工具都存在缺口。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：进阶 · 理论与训练诊断
- 大模型数据工程师（`data`）：先修知识
- 大模型后训练工程师（`posttraining`）：先修知识
- 强化学习工程师（`rl`）：先修知识
- 大模型算法研究员（`researcher`）：核心阶段 · 学习、优化与表示理论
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
- 数学与 AI 基础理论（`foundations`）：核心阶段 · 机器学习、优化与统计推断

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。

# fnd.ml 机器学习与优化理论 · 调研报告

日期：2026-12-23　范围：`foundations` 领域 `fnd.ml` 分支（现有 5 主题 20 单元，以及 `bayes`、`causal`、`shift`、`pac-bayes`、`scale` 候选）。方法：只读审查 `docs/design/11-theory-content-standard.md`、`docs/design/12-foundations-theory.md`、`docs/theory/taxonomy-draft.md`、`src/data/knowledge/domains/foundations.json` 与 `sources.json`（当前 837 条）；arXiv 条目用 `python3 scripts/arxiv.py` 核验，书籍/课程/DOI 用 `curl -L` 检查状态码并记录 403。核验日期均为 2026-12-23。

## 1. 现有目录审查

### 1.1 20 个单元逐项诊断

| 单元 | 诊断 | 修正与补充 |
| --- | --- | --- |
| `fnd.ml.learning.risk-decomposition` | **概念混淆**：把偏差-方差分解与近似-估计误差分解等同；0-1 损失不存在平方损失的加性分解。 | 分开定义总体风险、经验风险、近似误差、估计误差；偏差-方差仅对平方损失（给定 $f^\*$ 与训练集随机性）陈述，并注明条件。 |
| `fnd.ml.learning.vc-pac` | **要点混淆**：“VC 维下界（无免费午餐）”把样本复杂度下界与 NFL 定理混为一谈；未区分 realizable 与 agnostic PAC。 | 拆成“VC 维给出的样本复杂度上/下界”与“无免费午餐定理（分布先验不可避免）”；补 agnostic PAC、uniform convergence 及与算法稳定性界的区别。 |
| `fnd.ml.learning.rademacher-stability` | **表述不精确**：“度量假设类对标签噪声的拟合能力”易误解；未写 Rademacher 对称化引理条件、稳定性界要求有界/Lipschitz 损失。 | 改用“经验过程复杂度：与独立 Rademacher 符号的最大相关”；说明有界损失、uniform stability、随机化算法；补关键假设与典型反例。 |
| `fnd.ml.learning.overparameterization` | **与新增主题重复且过窄**：NTK 推导、隐式偏置已属 `fnd.dl.theory.ntk/landscape`；双下降未区分模型维度、样本量与训练轮次效应；最小范数解仅在线性/可分离等条件下成立。 | 保留“经典容量界失效、插值阈值、模型/样本双下降现象”作为统计学习理论入口；NTK 细节移交 `fnd.dl.theory.ntk`，良性过拟合与 grokking 移交 `fnd.dl.theory.generalization`，此处只做桥接。 |
| `fnd.ml.optimization.gd-convergence` | **条件缺失**：O(1/T)、O(ρ^T) 未标注凸/强凸假设；未写非凸 L-光滑下 min‖∇f‖²=O(1/T)，也缺 Nesterov 加速。 | 补齐假设—速率对应表；区分局部极小、鞍点与驻点；加入加速方法 O(1/T²) 与条件数依赖。 |
| `fnd.ml.optimization.sgd-variance` | **表述含混**：“1/√t 或 1/t 速率”未区分步长衰减与收敛率；线性学习率缩放是有条件的经验规则；噪声有益泛化仍有争议。 | 明确步长衰减与期望风险速率的对应；标注线性缩放需同 epoch、warmup、SGD 等条件；把“噪声逃离鞍点/改善泛化”标为条件性结论与争议。 |
| `fnd.ml.optimization.adaptive-methods` | **偏窄**：缺 Adam 不收敛反例、AMSGrad/epsilon 位置、权重衰减耦合的细节；AdamW 来源年份元数据需核对（arXiv 2017，ICLR 2019）。 | 补 Reddi 等 Adam 收敛反例与修正；区分 L2 与解耦权重衰减；补学习率与 weight decay 的耦合/解耦表。 |
| `fnd.ml.optimization.nonconvex-landscape` | **缺关键讨论**：尖锐/平坦极小与泛化的关系未指明依赖参数化、重参数化不变性与 batch size；缺 edge of stability；“懒惰训练”与 dl.theory 重叠。 | 增加 sharpness 定义与争议、edge of stability、参数化不变性；隐式偏置只保留结论并链接 `fnd.dl.theory.ntk/landscape`。 |
| `fnd.ml.classical.linear-logistic` | **过窄**：仅二分类 sigmoid；缺 multinomial/softmax、广义线性模型、IRLS/Newton、共线性与类别不平衡处理。 | 增加多分类与 GLM 链接；补优化求解（IRLS/梯度）与正则化路径；区分条件均值与条件概率建模。 |
| `fnd.ml.classical.svm-kernel` | **偏窄**：缺 hinge loss 原始/对偶推导、表示定理、SVR 与大样本核近似；O(n²)–O(n³) 仅覆盖核矩阵/QP。 | 补 hinge loss、representer theorem、核选择与 Nyström/随机特征等大规模近似；说明核方法与 GP 的边界（GP 在 `bayes`）。 |
| `fnd.ml.classical.trees-ensembles` | **表述过窄**：“梯度提升的残差拟合”只在平方损失成立；缺现代 GBDT 的类别/缺失值处理与回归树分裂。 | 改为“拟合负梯度（伪残差）”；补 XGBoost/LightGBM/CatBoost 思想、缺失值与正则化；随机森林特征重要性偏差已提及，保留。 |
| `fnd.ml.classical.probabilistic-hmm` | **范围过宽/名实不符**：标题写“概率图模型”但内容只覆盖 NB/HMM/CRF；CRF 仅在摘要出现，缺 MEMM label bias、精确推断复杂度与 PGM 一般推断。 | 改名或限定为“生成式序列模型：NB、HMM 与 CRF”；一般概率图模型表示与推断移到 `fnd.ml.bayes.foundations`，避免与 `causal.graphs` 争夺 PGM。 |
| `fnd.ml.representation.distributed-manifold` | **略带过度承诺**：流形假设并非普适；“解耦因子”缺少可识别性定义；缺因果表示与不变性视角。 | 把流形假设施为经验假设；补解耦定义、可识别性与非可识别反例；链接 `causal.discovery` 与 `shift.invariance`。 |
| `fnd.ml.representation.contrastive-infonce` | **过度概括**：SimCLR 不只是“强增强+大批量即可”；缺 InfoNCE 与互信息下界关系、假负样本、温度与 projection head 的作用。 | 修正表述；补 InfoNCE 推导（含 critic/温度）、假负样本与负样本偏差；与 `alignment-collapse` 分工。 |
| `fnd.ml.representation.alignment-collapse` | **偏窄**：只列 BYOL/DINO；缺 VICReg、Barlow Twins、SimSiam 与维度坍塌/完全坍塌区分。 | 增加“完全坍塌 vs 维度坍塌”、冗余减少与 stop-gradient/EMA 机制对比；保留“机制仍有争论”的表述。 |
| `fnd.ml.representation.masked-autoregressive` | **偏旧/偏窄**：以 MLM 为中心；缺 T5 span corruption、ELECTRA、prefix LM、decoder-only 自回归的现代主线。 | 补 span/prefix/ELECTRA 与因果 LM 目标对比；说明 MLM 在生成与零样本能力上的边界，链接 `core.pretrain.objective`。 |
| `fnd.ml.statistics.splits-cv` | **基本正确但缺现代实践**：未覆盖重复 CV、purged/embargo CV、自适应数据复用与预注册分析。 | 补重复 k 折、时间序列 purging、嵌套 CV 与数据泄漏的 LLM 场景（基准污染）。 |
| `fnd.ml.statistics.bootstrap` | **基本正确但边界不足**：未说明非光滑统计量/极值、层次/聚类数据、m-out-of-n 与块 bootstrap 的选择条件。 | 增加失败情形与聚类/块 bootstrap；与 `hypothesis-multiple` 的检验配合说明。 |
| `fnd.ml.statistics.hypothesis-multiple` | **偏窄**：缺 McNemar、Holm/BH、等价性/非劣性检验与配对依赖；未点明 p 值的常见误读。 | 补配对二元检验、FDR/Holm、等价检验与功效分析；强调 LLM 评估中重复题目/多个 seed 的相关性。 |
| `fnd.ml.statistics.metrics-calibration` | **表述不准确且与新增主题重复**：ROC-AUC vs PR-AUC 的“敏感性”未写明方向；协变量/标签偏移、子群与选择性预测与 `shift` 重叠。 | 改为“PR-AUC 对正类稀少更敏感，ROC-AUC 在负样本很多时可能乐观”；保留指标/校准/ECE/Brier/proper scoring；偏移与选择性预测迁移到 `fnd.ml.shift` 并交叉引用。 |

### 1.2 必须修正项（不超过 3 个）

1. **修正学习理论中的概念混淆（`learning`）**：`risk-decomposition` 明确区分“偏差-方差分解”和“近似-估计误差分解”，并限定平方损失与采样随机性；`vc-pac` 将“VC 维样本复杂度下界”与“无免费午餐定理”拆开，补 agnostic PAC；`rademacher-stability` 把 Rademacher 复杂度改为经验过程/随机符号定义，并写明稳定性界的损失有界与随机化条件。这是定义级错误，优先级最高。
2. **重划过参数化与深度学习理论的归属（`learning.overparameterization` 与新增 `fnd.dl.theory.*`）**：现有单元同时写双下降、隐式偏置、最小范数解与 NTK，既与 `fnd.dl.theory.ntk`、`fnd.dl.theory.generalization` 重复，又把仅在特定条件下成立的结论写成一般规律。建议本单元聚焦“经典容量界为何失效、插值阈值、模型/样本双下降、最小范数解的条件”，把 NTK 推导、懒惰训练、良性过拟合、grokking 留给 `fnd.dl.theory`；并新增 `pac-bayes` 单元承接贝叶斯/信息论泛化主线。
3. **收窄评估统计并消除与 `fnd.ml.shift` 的重复（`statistics.metrics-calibration`）**：把“分布偏移、子群、选择性预测”迁到 `shift`，本单元专注指标性质、阈值/代价、校准与不确定性（Brier、ECE、proper scoring、温度缩放），同时修正 ROC-AUC/PR-AUC 的表述。同步处理 `classical.probabilistic-hmm` 与 `causal.graphs` 对“概率图模型”的重复：前者只保留 NB/HMM/CRF 序列模型，后者只保留因果图与 SCM，一般 PGM 表示/推断归入 `bayes.foundations`。

### 1.3 附带发现

- `sources.json` 中 `wang-2022-align-uniformity` 年度为 2020 而 id 含 2022（ICML 2020 正确），`adamw-2017` 年度为 2017 而 venue 为 ICLR（2019）；建议主 Agent 统一“arXiv 年/会议年”约定。
- `fnd.ml.optimization` 的 `requires` 仅列 `fnd.math.calculus`，但条件数、谱解释与预条件需要 `fnd.math.linear`，建议补为硬先修或至少 `related`。`fnd.ml.learning` 可加 `fnd.math.information` 为 `related` 以衔接 PAC-Bayes/MDL。

## 2. 新主题验证、单元范围与边界

### 2.1 `fnd.ml.bayes` 贝叶斯推断与概率建模

**结论：应保留，4 单元框架合理，但 `gp-bnn` 过宽。** 该主题填补 `fnd.math.probability` 只讲贝叶斯公式/共轭先验、`fnd.dl.generative` 只讲 VAE 生成目标之间的空白，是 LLM 不确定性、贝叶斯优化与概率建模的基础。

- `foundations`：不要重复贝叶斯定理与共轭先验推导（已有 `math.probability.bayes-conditioning`）；聚焦贝叶斯建模流程：层次模型、经验贝叶斯、边缘似然/证据、后验预测、模型比较、决策理论与模型错配。可补概率图模型（有向/无向、因子图、条件独立）作为建模语言，承接从 `classical.probabilistic-hmm` 迁出的通用 PGM 内容。建议先修 `fnd.math.probability`，关联 `fnd.math.calculus`、`fnd.ml.learning`。
- `mcmc`：覆盖 Metropolis–Hastings、Gibbs、HMC 与 NUTS、自适应路径长度、MCMC 诊断（R-hat、ESS、divergence、混合/预热）、梯度与每步成本；明确“后验计算”而非“后验存在性”。与 `math.probability.stochastic`（马尔可夫链混合理论）分工，不重复链收敛证明。
- `vi`：ELBO 的 KL 与 Jensen 两种推导、平均场/CAVI、随机 VI/BBVI、重参数化、摊销 VI；补变分族限制、mode-seeking/mean-seeking、IWVI 与 VI vs MCMC 对比。与 `fnd.dl.generative.vae-elbo` 的边界：生成模型主题负责 VAE 架构、解码器与生成目标，本单元负责一般变分推断算法；与 `bayes.mcmc` 形成近似推断两条路线。
- `gp-bnn`：当前把高斯过程与贝叶斯神经网络压在一个单元，内容密度过高。建议二选一：(a) 拆成 `gp`（GP 回归/分类、核函数、边缘似然、稀疏 GP）与 `bnn`（Bayes by Backprop、Laplace、MC dropout、deep ensembles、认知/偶然不确定性分解与校准），主题变为 5 单元（符合 3–5 单元标准）；(b) 若坚持 4 单元，则 `gp-bnn` 只保留 GP 基础 + BNN 不确定性接口，深度 GP/大规模变分留给进阶阅读。不要把 SVM/核技巧再次讲一遍，核方法主线在 `classical.svm-kernel`。

**边界**：与 `fnd.math.probability` 区分“概率论/估计量”与“后验计算/建模”；与 `fnd.ml.learning.pac-bayes` 区分“贝叶斯后验推断”与“频率派 PAC-Bayes 风险证书”；与 `fnd.ml.statistics` 区分“预测分布/不确定性建模”与“指标、校准评估、显著性检验”；与 `ev.eval` 区分“方法”与“LLM 评估应用”（如语义熵是应用交叉点）；与 `core.rl` 仅通过贝叶斯 RL/探索关联，不复制强化学习内容。

### 2.2 `fnd.ml.causal` 因果推断与因果机器学习

**结论：应保留，是现有目录最大缺口之一；4 单元足够，但必须改限定与命名。** 因果主题连接实验设计、评估、鲁棒性与科学方法，也与 LLM 数据配比、奖励模型和评估因果化直接相关。

- `graphs`：现名含“概率图模型”过宽。建议改题为“因果图、d-分离与结构因果模型”，内容限定 DAG、Markov 分解、d-分离、干预图手术、SCM、反事实与结构方程；一般 PGM 推断（变量消去、置信传播、因子图）移到 `bayes.foundations`，序列 PGM 留在 `classical.probabilistic-hmm`。do-演算建议放入 `identification`（作为识别工具），或在 `graphs` 只陈述定义、在 `identification` 完整推导与应用，避免两单元重复。
- `identification`：聚焦潜在结果框架（一致性与 SUTVA、正性、可忽略性）、ATE/CATE 等 estimand、后门/前门准则、工具变量、do-演算、可识别性与敏感性分析；明确“识别”先于“估计”，不把回归系数默认当因果效应。
- `estimation`：倾向得分、匹配/IPW、双重稳健、S/T/X 元学习器、DML/交叉拟合、异质处理效应与置信区间；补 overlap/positivity 诊断、敏感性分析与估计量 vs 识别假设的区分。与 `statistics` 的分工是：统计主题提供估计/重采样/检验工具，本单元提供因果 estimand 与识别/估计策略。
- `discovery`：约束型（PC/FCI）、分数型（GES）、函数因果模型/LiNGAM、连续优化（NOTEARS）、干预数据与因果表示学习；需明确 Markov 等价类、faithfulness、未观测混杂等假设。草稿中的“稳健性”与 `shift.invariance` 重叠，建议改为“因果发现与因果表示学习”，把 IRM/分布鲁棒性放在 `shift`，只保留因果不变性作为交叉链接。

**边界**：`ev.res.experiment` 负责 RCT/对照/消融的实验设计；本主题负责观测数据下的识别假设与估计；`fnd.ml.shift` 负责分布偏移的分类、校正与 OOD；`core.rl.offline` 负责 RL 中的 OOD 动作与策略学习，不在此重复；`fnd.ml.classical.probabilistic-hmm` 负责序列生成模型而非因果图。建议先修补 `fnd.math.discrete` 图论为 `related`，并保持 `ev.res.experiment` 软关联。

### 2.3 `fnd.ml.shift` 分布偏移、鲁棒性与 OOD 泛化

**结论：应保留，主题命名略宽，且 `ood-longtail` 一个单元装了两类问题。** 该主题填补“评估统计里一个要点”与 `ev.eval` 评估协议之间的方法层空白；与 LLM 部署、基准泛化和安全评估高度相关。

- `taxonomy`：建议覆盖协变量偏移、标签偏移、概念/条件偏移、领域偏移、子群/群体偏移、虚假相关/shortcut、非平稳与持续漂移，并从因果视角区分可识别与不可识别偏移；补“偏移检测/无标签性能估计”的定位。可将单元名改得更具体，如“偏移类型与可识别性”。
- `correction`：重要性加权/密度比估计、标签偏移估计与校正、协变量偏移校正、无监督领域适应（CORAL、DANN 等）与测试时适应；补权重方差、支持重叠与失败诊断。与 `invariance` 的边界：本单元围绕“估计/校正密度比或对齐分布”，后者围绕“跨环境/群体学习不变预测器”。
- `invariance`：IRM、VREx、group DRO、CORAL、因果不变性与领域泛化基准（DomainBed 类）；必须写清 IRM 等方法的假设、失败案例与评测争议（域选择、超参搜索、domain hacks），避免把“不变性”写成万能解。
- `ood-longtail`：建议拆为两个单元（主题变 5 单元）：`ood-selective`（OOD 检测：softmax/energy/Mahalanobis/密度法；选择性预测、拒答/弃权、保形预测与覆盖保证）与 `longtail`（类别不平衡、重加权、logit adjustment、解耦训练、长尾指标与基础模型长尾）。若坚持 4 单元，也应在该单元内显式分节并控制深度，避免把两套评估与训练方法混在一起。删除该单元中与 `statistics.metrics-calibration` 重复的校准基础，改为引用。

**边界**：`fnd.ml.statistics` 保留指标、校准、bootstrap/检验；本主题负责偏移下的学习与评估方法；`ev.eval.theory/stats` 负责评估协议与基准统计；`fnd.ml.representation` 负责自监督/对比表示目标，本主题只吸收其鲁棒表示结论；`core.pretrain.sources/quality` 负责数据分布与清洗，链接但不复制；`core.rl.offline` 的 OOD 动作偏移属于 RL 特例，仅交叉引用。

### 2.4 `pac-bayes` 单元（建议挂在 `fnd.ml.learning`）

**合理且必要，建议作为第 5 单元，标题“PAC-Bayes、压缩界与 MDL”。** 现有学习理论只覆盖 VC/Rademacher/稳定性，缺少“先验—后验—KL”这条与贝叶斯和信息论相连的主线；但必须防止与 `fnd.ml.bayes` 混淆：PAC-Bayes 是针对随机化预测器/后验分布 $Q$ 的频率派泛化界（McAllester、Seeger、Catoni、PAC-Bayes-kl/Bernstein），不是贝叶斯后验计算。

建议要点：① 变化测度/PAC-Bayes 基本定理与 KL 项；② 经验界与总体界、有界损失/有界差假设；③ 先验选择、数据依赖先验与紧致性；④ 随机网络与压缩界（非空洞界只在小/压缩网络上成立）；⑤ MDL/压缩与信息论联系（链接 `fnd.math.information.rate-distortion`）；⑥ 局限：对 LLM 多为空洞、计算与先验依赖、与算法实际行为脱节。先修 `fnd.ml.learning`，关联 `fnd.ml.bayes`、`fnd.math.information`、`fnd.ml.optimization`。

### 2.5 `scale` 单元（建议挂在 `fnd.ml.optimization`）

**范围合理但名称与内容都需收窄。** `scale` 易与 `core.pretrain.scaling` 的 Scaling Laws 混淆；建议改名为 `large-scale` 或 `second-order-llm`，标题“大规模优化器：二阶近似与 LLM 优化器”。单单元可行，但必须聚焦算法与近似理论：L-BFGS/拟牛顿内存、自然梯度与 Fisher、K-FAC、Shampoo 张量预条件、对角 Hessian（Sophia）、符号动量（Lion）、正交化动量（Muon/Newton–Schulz）、内存友好方法（Adafactor、GaLore、Adam-mini、APOLLO）及其内存—计算—通信权衡。不要把 ZeRO/FSDP/流水线并行的系统实现写进来（归 `core.pretrain.optim`、`sys.train.efficiency`），也不要重复 AdamW/学习率调度的训练配方（归 `core.pretrain.optim`、`fnd.dl.training`）。若未来希望拆成“二阶/预条件”和“LLM 优化器”两个单元，需要同步把 `optimization` 主题扩为 6 单元或合并现有单元；当前建议保持 1 个单元、内部用两节组织，并明确“2024–2026 的 Muon/GaLore/APOLLO 证据多为预印本或特定规模报告”。先修 `fnd.ml.optimization`，关联 `fnd.math.linear`、`fnd.math.calculus`、`core.pretrain.optim`。

### 2.6 边界速查

| 相邻主题/领域 | 归属原则 |
| --- | --- |
| `fnd.math.probability` | 概率论、条件概率、估计量性质；不承担 MCMC/VI/GP/因果识别。 |
| `fnd.ml.statistics` | 评估指标、校准、重采样、假设检验；不承担偏移方法或因果 estimand。 |
| `fnd.dl.generative` | VAE/扩散/流的生成目标与架构；VI 的一般理论在 `bayes.vi`。 |
| `fnd.ml.classical` | NB/HMM/CRF、SVM、树模型；GP 的核视角与 PGM 生成模型不重复扩张。 |
| `fnd.ml.learning` | 频率派泛化界（VC/Rademacher/稳定性/PAC-Bayes）；`bayes` 负责后验计算。 |
| `fnd.ml.representation` | 自监督目标与表示性质；`shift` 负责域偏移方法。 |
| `ev.res.experiment` / `ev.eval.*` | 实验设计、评估协议与基准；`causal`/`shift` 提供方法与假设。 |
| `core.rl.offline` / `core.pretrain.optim` | RL 特例、训练配方与系统工程；基础理论只做接口和交叉引用。 |

## 3. 经典来源与核验

以下经典来源均给出建议 id；arXiv 条目均已通过 `scripts/arxiv.py` 的 `ids`/`search` 返回元数据核验，书籍/DOI 已用 `curl -L` 检查。状态码为 403 的页面是出版社反爬而非来源不存在，已在备注标注，正文应以 DOI/ISBN/论文 PDF 交叉引用。

| 主题 | 建议 id | 来源（作者，年份） | 类型 / venue | URL 与核验 |
| --- | --- | --- | --- | --- |
| `bayes` | `blei-2017-vi`（已有） | Blei, Kucukelbir, McAuliffe (2017) *Variational Inference: A Review for Statisticians* | survey / JASA | arXiv:1601.00670，已核验 |
| `bayes` | `hoffman-2014-nuts`（已有） | Hoffman, Gelman (2014) *The No-U-Turn Sampler...* | paper / JMLR | arXiv:1111.4246；JMLR 页面 200 |
| `bayes` | `rasmussen-williams-2006-gpml` | Rasmussen, Williams (2006) *Gaussian Processes for Machine Learning* | book / MIT Press | gaussianprocess.org/gpml/，curl 200 |
| `bayes` | `blundell-2015-bayes-by-backprop` | Blundell et al. (2015) *Weight Uncertainty in Neural Networks* | paper / ICML | arXiv:1505.05424，已核验 |
| `causal` | `pearl-2009-causality` | Pearl (2009) *Causality: Models, Reasoning, and Inference (2nd ed.)* | book / CUP | bayes.cs.ucla.edu/BOOK-2K/，curl 200 |
| `causal` | `hernan-robin-2020-whatif` | Hernán, Robins (2020) *Causal Inference: What If* | book / Chapman & Hall/CRC | hsph.harvard.edu 书目页，curl 200 |
| `causal` | `peters-2017-causal-inference` | Peters, Janzing, Schölkopf (2017) *Elements of Causal Inference* | book / MIT Press | MIT Press 页面 curl 403（ISBN 9780262037310） |
| `causal` | `kunzel-2019-metalearners`（已有） | Künzel, Sekhon, Bickel, Yu (2019) *Metalearners for estimating heterogeneous treatment effects...* | paper / PNAS | arXiv:1706.03461；PNAS DOI 页面 403，arXiv 已核验 |
| `shift` | `quinonero-candela-2009-dataset-shift` | Quiñonero-Candela et al. (2009) *Dataset Shift in Machine Learning* | book / MIT Press | MIT Press 页面 curl 403（ISBN 9780262170055） |
| `shift` | `sugiyama-2012-density-ratio` | Sugiyama, Suzuki, Kanamori (2012) *Density Ratio Estimation in Machine Learning* | book / CUP | DOI 10.1017/CBO9781139035613，curl 200 |
| `shift` | `arjovsky-2019-irm`（已有） | Arjovsky, Bottou, Gulrajani, Lopez-Paz (2019) *Invariant Risk Minimization* | paper / arXiv 预印本 | arXiv:1907.02893，已核验；元数据未标同行评议 |
| `shift` | `menon-2020-logit-adjust`（已有） | Menon et al. (2021) *Long-tail learning via logit adjustment* | paper / ICLR 2021 | arXiv:2007.07314，已核验 |
| `pac-bayes` | `mcallester-1999-pacbayes` | McAllester (1999) *Some PAC-Bayesian Theorems* | paper / Machine Learning | DOI 10.1023/A:1007618624809，curl 200 |
| `pac-bayes` | `dziugaite-roy-2017-pacbayes` | Dziugaite, Roy (2017) *Computing Nonvacuous Generalization Bounds...* | paper / UAI 2017 | arXiv:1703.11008，已核验 |
| `pac-bayes` | `alquier-2024-pacbayes` | Alquier (2024) *User-friendly introduction to PAC-Bayes bounds* | survey / Foundations and Trends in ML | arXiv:2110.11216；2024 正式出版，已核验 |
| `scale` | `martens-grosse-2015-kfac` | Martens, Grosse (2015) *Optimizing Neural Networks with Kronecker-factored Approximate Curvature* | paper / ICML 2015 | arXiv:1503.05671，已核验 |
| `scale` | `shampoo-2018`（已有） | Gupta, Koren, Singer (2018) *Shampoo: Preconditioned Stochastic Tensor Optimization* | paper / ICML 2018 | arXiv:1802.09568，已核验 |

其中 `blei-2017-vi`、`hoffman-2014-nuts`、`kunzel-2019-metalearners`、`arjovsky-2019-irm`、`menon-2020-logit-adjust`、`khan-2026-shift-survey`、`shampoo-2018`、`errorbars-2024` 已在当前 `sources.json` 中，直接复用，不进入下方新增 JSON。

补充（均已通过 arXiv API/curl 核验或检索返回，因 25 条引用预算未单列）：Lion（arXiv:2302.06675，NeurIPS 2023，预印本元数据未标会议）、Sophia（arXiv:2305.14342）、Adafactor（arXiv:1804.04235）、Nocedal & Wright *Numerical Optimization*（出版社页 curl 200）、Muon 实用效率（arXiv:2505.02222）、APOLLO（arXiv:2412.05270，MLSys 2025）、Adam-mini（arXiv:2406.16793）、OOD survey（arXiv:2409.11884，CSUR 2025）、Conformal NLP survey（arXiv:2405.01976）、长尾综述（arXiv:2408.00483）、UQ in LLMs 综述（arXiv:2601.15690，ACL 2026）、CTTA 综述（arXiv:2607.08164，TMLR 2026）、Li & Long（arXiv:2611.21241，NeurIPS 2026）。这些均可作为正文扩展来源。

## 4. 研究前沿（2024–2026，核验日期 2026-12-23）

| 主题 | 代表工作（年份/状态） | 主要贡献 | 开放问题 |
| --- | --- | --- | --- |
| `bayes` | Farquhar, Kossen, Kuhn, Gal (2024) *Detecting hallucinations in LLMs using semantic entropy*，**Nature 同行评议** | 以语义空间熵度量模型对同一问题的语义不确定性，用于检测幻觉；把贝叶斯不确定性思想落到 LLM 生成。 | 长文本/多模态语义等价与覆盖、计算成本、校准与选择性预测、认知/偶然不确定性分离、分布外问题；语义熵的统计保证仍有限。 |
| `causal` | Frauen et al. (2026) *Causal methods for LLM development and evaluation*，**KDD 2026 同行评议** | 把 LLM 数据配比、奖励建模、模型路由与评估重述为因果问题，强调混杂、处理定义与可识别性。 | 未观测混杂与干扰、奖励模型/评估器的因果效度、跨分布迁移、因果假设的可检验性与敏感性分析；LLM 场景下处理与结果定义仍不统一。 |
| `causal` | Zheng, Klindt, Balestriero, Schölkopf (2026) *DSReg: Provably Recovering Individual World Latents without Reconstruction*，**arXiv 预印本** | 在无重建、无解码器、无标签条件下，借助结构多样性约束证明可恢复个体潜变量，连接非线性 ICA、因果表示学习与 JEPA 式世界模型。 | 结构多样性假设在高维真实数据上是否成立、有限样本误差界、与因果图/干预识别的衔接、可扩展训练与评测。 |
| `shift` | Khan, Syed (2026) *A Unified View of Distribution Shift in Machine Learning: From Classical Foundations to Foundation Models*，**arXiv 预印本综述** | 统一经典机器学习、联邦学习、基础模型与世界模型的偏移术语；连接联合分布变化分类与因果可识别性，整理检测、校正、无标签性能估计与适应方法。 | 偏移可识别性的可检验条件、标签偏移/概念偏移占优时的估计、无目标标签的性能估计、持续/复合偏移与基础模型适配的可复现评测。 |
| `learning` | Lamb, Torr, Rudner (2026) *Tight PAC-Bayes Generalisation Guarantees for Large Language Model Judges*，**arXiv 预印本** | 将 PAC-Bayes 压缩界改进用于 LLM 裁判的安全分类风险认证，报告 PEFT 下非空洞甚至紧致的证书，并覆盖 Brier 等损失。 | 裁判分布偏移、自适应选择/数据依赖先验导致的失效、提示与样本非独立时的界、万亿参数/LoRA 规模下紧致性与计算成本的权衡。 |
| `optimization` | Liu et al. (2025) *Muon is Scalable for LLM Training*，**arXiv 预印本** | 用 weight decay 与逐参数更新尺度把矩阵正交化优化器 Muon 扩展到 3B/16B MoE（Moonlight，5.7T tokens），作者报告约 2× 计算效率。 | 正交化更新的非凸收敛理论、超参/批量与 muP 的迁移、与 FP8/分布式状态的交互、独立复现与不同模型家族的外推。 |
| `optimization` | Zhao et al. (2024) *GaLore: Memory-Efficient LLM Training by Gradient Low-Rank Projection*，**ICML 2024 Oral 同行评议** | 将梯度投影到低秩子空间以降低优化器状态内存，同时保持全参数学习；启动预训练/微调的内存高效路线。 | 秩调度与收敛/泛化保证、与二阶方法/ZeRO/量化组合、任务与规模外推、长期训练稳定性。 |
| `statistics` | Miller (2024) *Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations*，**arXiv 预印本** | 把 LLM 评估视为从超总体抽样实验，给出误差棒、模型差异检验与实验规划公式，强调配对/方差缩减与报告规范。 | 非独立提示与聚类样本、多重比较与可选报告、基准污染、自适应/在线评估的有效推断、与基准分数置信区间的统一报告。 |

说明：2026 年的条目均为核验日可检索到的最新预印本或会议论文（KDD/ACL/NeurIPS 等标注以 arXiv comment/venue 为准）；未标注同行评议者不得在正文写成定论。可替换/扩展的前沿：`2601.15690`（UQ in LLMs，ACL 2026）、`2611.21241`（Anytime-Valid PAC-Bayes for Adaptive Test-Time Scaling，NeurIPS 2026）、`2607.08164`（CTTA survey，TMLR 2026）、`2409.11884`（OOD detection survey，CSUR 2025）、`2412.05270`（APOLLO，MLSys 2025）。

## 5. 对 `taxonomy-draft` 的修改建议

1. **保留 3 个新主题，调整标题与单元**：`fnd.ml.bayes` 保留 4 单元，建议将 `gp-bnn` 拆为 `gp` 与 `bnn`（共 5 单元）；`fnd.ml.causal` 保留 4 单元，`graphs` 改名“因果图、d-分离与结构因果模型”，删除通用 PGM 宣称，do-演算归入 `identification`；`fnd.ml.shift` 保留，建议把 `ood-longtail` 拆为 `ood-selective` 与 `longtail`（共 5 单元），标题可改为“分布偏移、鲁棒性与 OOD”并去掉易误解的“泛化”。
2. **新增单元保留但改名/拆分明示**：`fnd.ml.learning.pac-bayes` 保留，标题“PAC-Bayes、压缩界与 MDL”，不要放进 `bayes`；`fnd.ml.optimization.scale` 建议改为 `large-scale` 或 `second-order-llm`，标题“大规模优化器：二阶近似与 LLM 优化器”，单单元聚焦算法，系统并行/ZeRO/FSDP 留在 `core.pretrain.optim` 与 `sys.train`。
3. **不应加入/不应重复**：不要把贝叶斯公式、共轭先验的初等推导搬进 `bayes.foundations`；不要把通用 PGM（因子图、变量消去、置信传播）放在 `causal.graphs`；不要把 selective prediction/保形预测和校准指标基础继续留在 `statistics.metrics-calibration`；不要把 Muon/GaLore 的系统实现细节写进 `scale`；不要让 `learning.overparameterization` 同时承担 NTK、双下降与 grokking 的完整推导。
4. **先修与关联**：`fnd.ml.bayes` 需 `fnd.math.probability`，建议 `related` 加 `fnd.math.calculus`（HMC/VI）、`fnd.ml.learning`、`fnd.dl.generative`；`fnd.ml.causal` 需 `fnd.math.probability`、`fnd.ml.statistics`，建议 `related` 加 `fnd.math.discrete`、`ev.res.experiment`；`fnd.ml.shift` 需 `fnd.ml.learning`、`fnd.ml.statistics`，关联 `fnd.ml.representation`、`ev.eval.theory`、`core.rl.offline`；`pac-bayes` 需 `fnd.ml.learning`，关联 `fnd.ml.bayes`、`fnd.math.information`；`scale` 需 `fnd.ml.optimization`，关联 `fnd.math.linear`、`fnd.math.calculus`、`core.pretrain.optim`。先修图保持无环。

## 6. 建议加入 `sources.json` 的条目与引用归属

共 25 条引用建议，其中 8 条已存在于当前 `sources.json`（直接复用），17 条需新增并列入下方 JSON。引用归属建议：

- `bayes`：`foundations` 用 `blei-2017-vi`、`rasmussen-williams-2006-gpml`；`mcmc` 用 `hoffman-2014-nuts`；`vi` 用 `blei-2017-vi`、`blundell-2015-bayes-by-backprop`（并链接现有 `kingma-2014-vae`）；`gp-bnn` 用 `rasmussen-williams-2006-gpml`、`blundell-2015-bayes-by-backprop`、`farquhar-2024-semantic-entropy`。前沿引用 `farquhar-2024-semantic-entropy`。
- `causal`：`graphs` 用 `pearl-2009-causality`、`peters-2017-causal-inference`；`identification` 用 `pearl-2009-causality`、`hernan-robin-2020-whatif`、`peters-2017-causal-inference`；`estimation` 用 `hernan-robin-2020-whatif`、`kunzel-2019-metalearners`、`frauen-2026-causal-llm`；`discovery` 用 `peters-2017-causal-inference`、`zheng-2026-dsreg`；前沿引用 `frauen-2026-causal-llm`、`zheng-2026-dsreg`。
- `shift`：`taxonomy` 用 `quinonero-candela-2009-dataset-shift`、`khan-2026-shift-survey`；`correction` 用 `sugiyama-2012-density-ratio`、`quinonero-candela-2009-dataset-shift`；`invariance` 用 `arjovsky-2019-irm`、`khan-2026-shift-survey`；`ood-longtail`（或拆分后的 `ood-selective`/`longtail`）用 `menon-2020-logit-adjust`、`khan-2026-shift-survey`；前沿引用 `khan-2026-shift-survey`。
- `pac-bayes` / `learning`：`pac-bayes` 用 `mcallester-1999-pacbayes`、`dziugaite-roy-2017-pacbayes`、`alquier-2024-pacbayes`、`lamb-2026-pacbayes-llm-judges`；`learning` 前沿引用 `lamb-2026-pacbayes-llm-judges`。
- `scale` / `optimization`：`scale` 用 `martens-grosse-2015-kfac`、`shampoo-2018`、`liu-2025-muon`、`zhao-2024-galore`；`optimization` 前沿引用 `liu-2025-muon`、`zhao-2024-galore`。
- `statistics`：`metrics-calibration`/`splits-cv` 与前沿引用 `errorbars-2024`。

```json
[
  {
    "id": "rasmussen-williams-2006-gpml",
    "title": "Gaussian Processes for Machine Learning",
    "authors": "Carl Edward Rasmussen, Christopher K. I. Williams",
    "org": "MIT Press",
    "year": 2006,
    "type": "book",
    "venue": "MIT Press",
    "url": "http://gaussianprocess.org/gpml/",
    "note": "教材；高斯过程回归/分类、核函数与模型选择（官网 curl 200）",
    "verified": "2026-12-23"
  },
  {
    "id": "blundell-2015-bayes-by-backprop",
    "title": "Weight Uncertainty in Neural Networks",
    "authors": "Charles Blundell, Julien Cornebise, Koray Kavukcuoglu, Daan Wierstra",
    "org": "Google DeepMind",
    "year": 2015,
    "type": "paper",
    "venue": "ICML",
    "url": "https://arxiv.org/abs/1505.05424",
    "note": "同行评议；Bayes by Backprop 与 BNN 权后验变分推断",
    "verified": "2026-12-23"
  },
  {
    "id": "farquhar-2024-semantic-entropy",
    "title": "Detecting hallucinations in large language models using semantic entropy",
    "authors": "Sebastian Farquhar, Jannik Kossen, Lorenz Kuhn, Yarin Gal",
    "org": "University of Oxford",
    "year": 2024,
    "type": "paper",
    "venue": "Nature",
    "url": "https://www.nature.com/articles/s41586-024-07421-0",
    "note": "同行评议；语义熵量化 LLM 生成不确定性并检测幻觉",
    "verified": "2026-12-23"
  },
  {
    "id": "pearl-2009-causality",
    "title": "Causality: Models, Reasoning, and Inference (2nd ed.)",
    "authors": "Judea Pearl",
    "org": "Cambridge University Press",
    "year": 2009,
    "type": "book",
    "venue": "Cambridge University Press",
    "url": "https://bayes.cs.ucla.edu/BOOK-2K/",
    "note": "教材；因果图、结构因果模型、do-演算与反事实（作者页 curl 200）",
    "verified": "2026-12-23"
  },
  {
    "id": "hernan-robin-2020-whatif",
    "title": "Causal Inference: What If",
    "authors": "Miguel A. Hernán, James M. Robins",
    "org": "Chapman & Hall/CRC",
    "year": 2020,
    "type": "book",
    "venue": "Chapman & Hall/CRC",
    "url": "https://www.hsph.harvard.edu/miguel-hernan/causal-inference-book/",
    "note": "教材（免费在线）；潜在结果、识别假设、IPW 与 g-方法（curl 200）",
    "verified": "2026-12-23"
  },
  {
    "id": "peters-2017-causal-inference",
    "title": "Elements of Causal Inference: Foundations and Learning Algorithms",
    "authors": "Jonas Peters, Dominik Janzing, Bernhard Schölkopf",
    "org": "MIT Press",
    "year": 2017,
    "type": "book",
    "venue": "MIT Press",
    "url": "https://mitpress.mit.edu/9780262037310/elements-of-causal-inference/",
    "note": "教材；因果发现、SCM、干预与不变性（MIT Press 页面 curl 403，2026-12-23；可经 ISBN 9780262037310 核验）",
    "verified": "2026-12-23"
  },
  {
    "id": "frauen-2026-causal-llm",
    "title": "Causal methods for LLM development and evaluation",
    "authors": "Dennis Frauen et al.",
    "org": "LMU Munich",
    "year": 2026,
    "type": "paper",
    "venue": "KDD 2026",
    "url": "https://arxiv.org/abs/2605.25998",
    "note": "同行评议（KDD 2026）；因果方法用于 LLM 数据配比、奖励模型、路由与评估",
    "verified": "2026-12-23"
  },
  {
    "id": "zheng-2026-dsreg",
    "title": "DSReg: Provably Recovering Individual World Latents without Reconstruction",
    "authors": "Yujia Zheng, David Klindt, Randall Balestriero, Bernhard Schölkopf",
    "org": "Max Planck Institute for Intelligent Systems",
    "year": 2026,
    "type": "paper",
    "venue": "arXiv 预印本",
    "url": "https://arxiv.org/abs/2610.09457",
    "note": "预印本（2026-10）；无重建/无标签下可识别个体潜变量，连接因果表示学习与世界模型",
    "verified": "2026-12-23"
  },
  {
    "id": "quinonero-candela-2009-dataset-shift",
    "title": "Dataset Shift in Machine Learning",
    "authors": "Joaquín Quiñonero-Candela, Masashi Sugiyama, Anton Schwaighofer, Neil D. Lawrence",
    "org": "MIT Press",
    "year": 2009,
    "type": "book",
    "venue": "MIT Press",
    "url": "https://mitpress.mit.edu/9780262170055/dataset-shift-in-machine-learning/",
    "note": "教材；数据集偏移分类、重要性加权与领域适应（MIT Press 页面 curl 403，2026-12-23；ISBN 9780262170055）",
    "verified": "2026-12-23"
  },
  {
    "id": "sugiyama-2012-density-ratio",
    "title": "Density Ratio Estimation in Machine Learning",
    "authors": "Masashi Sugiyama, Taiji Suzuki, Takafumi Kanamori",
    "org": "Cambridge University Press",
    "year": 2012,
    "type": "book",
    "venue": "Cambridge University Press",
    "url": "https://doi.org/10.1017/CBO9781139035613",
    "note": "教材；密度比估计、协变量偏移校正与重要性加权（DOI curl 200）",
    "verified": "2026-12-23"
  },
  {
    "id": "mcallester-1999-pacbayes",
    "title": "Some PAC-Bayesian Theorems",
    "authors": "David A. McAllester",
    "org": "",
    "year": 1999,
    "type": "paper",
    "venue": "Machine Learning",
    "url": "https://doi.org/10.1023/A:1007618624809",
    "note": "原始论文；PAC-Bayes 界与模型平均（DOI curl 200）",
    "verified": "2026-12-23"
  },
  {
    "id": "dziugaite-roy-2017-pacbayes",
    "title": "Computing Nonvacuous Generalization Bounds for Deep (Stochastic) Neural Networks with Many More Parameters than Training Data",
    "authors": "Gintare Karolina Dziugaite, Daniel M. Roy",
    "org": "University of Toronto",
    "year": 2017,
    "type": "paper",
    "venue": "UAI",
    "url": "https://arxiv.org/abs/1703.11008",
    "note": "同行评议；深度随机网络的非空洞 PAC-Bayes 泛化界",
    "verified": "2026-12-23"
  },
  {
    "id": "alquier-2024-pacbayes",
    "title": "User-friendly introduction to PAC-Bayes bounds",
    "authors": "Pierre Alquier",
    "org": "ESSEC Business School",
    "year": 2024,
    "type": "survey",
    "venue": "Foundations and Trends in Machine Learning",
    "url": "https://arxiv.org/abs/2110.11216",
    "note": "综述（arXiv 2021；FnT ML 2024 正式出版）；PAC-Bayes 界、KL、先验选择与紧致界",
    "verified": "2026-12-23"
  },
  {
    "id": "lamb-2026-pacbayes-llm-judges",
    "title": "Tight PAC-Bayes Generalisation Guarantees for Large Language Model Judges",
    "authors": "Tom A. Lamb, Philip H. S. Torr, Tim G. J. Rudner",
    "org": "University of Oxford / New York University",
    "year": 2026,
    "type": "paper",
    "venue": "arXiv 预印本",
    "url": "https://arxiv.org/abs/2611.20818",
    "note": "预印本（2026-11）；面向 LLM 裁判的紧致/非空洞 PAC-Bayes 证书（压缩界改进）",
    "verified": "2026-12-23"
  },
  {
    "id": "martens-grosse-2015-kfac",
    "title": "Optimizing Neural Networks with Kronecker-factored Approximate Curvature",
    "authors": "James Martens, Roger Grosse",
    "org": "University of Toronto",
    "year": 2015,
    "type": "paper",
    "venue": "ICML",
    "url": "https://arxiv.org/abs/1503.05671",
    "note": "同行评议；K-FAC 自然梯度/Fisher 的 Kronecker 分解近似",
    "verified": "2026-12-23"
  },
  {
    "id": "liu-2025-muon",
    "title": "Muon is Scalable for LLM Training",
    "authors": "Jingyuan Liu et al.",
    "org": "Moonshot AI",
    "year": 2025,
    "type": "paper",
    "venue": "arXiv 预印本",
    "url": "https://arxiv.org/abs/2502.16982",
    "note": "预印本（2025-02）；Muon 规模化（weight decay、逐参数更新尺度），报告 3B/16B MoE 训练与约 2× 计算效率，需独立复现",
    "verified": "2026-12-23"
  },
  {
    "id": "zhao-2024-galore",
    "title": "GaLore: Memory-Efficient LLM Training by Gradient Low-Rank Projection",
    "authors": "Jiawei Zhao et al.",
    "org": "California Institute of Technology",
    "year": 2024,
    "type": "paper",
    "venue": "ICML 2024",
    "url": "https://arxiv.org/abs/2403.03507",
    "note": "同行评议（ICML 2024 Oral）；GaLore 梯度低秩投影，全参数训练的低内存优化器",
    "verified": "2026-12-23"
  }
]
```

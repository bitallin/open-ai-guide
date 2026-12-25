# 写作简报 · 可解释性方法与探测

- 主题 ID：`ev.safe.interp`
- 所属方向：`ev.safe` · AI 安全、对齐与可解释性
- 主题页文件：`src/content/handbook/eval/safe/interp.md`
- 单元目录：`src/content/handbook/eval/safe/interp/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.arch.attention, fnd.dl.neural
- 相关主题：ev.safe.mech, core.token.repr, ev.eval.human, ev.safe.defense, ev.safe.control
- 方向调研笔记：`docs/eval-theory/research/ev.safe.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

解释模型内部表征并在多大程度上可信：线性探针与表征读出、注意力与显著性归因、概念级解释与因果验证，以及激活转向、表示工程与特征干预；核心是区分相关解释与机制性/因果证据。

## 本模块知识单元（按顺序写独立文件）

### 1. 线性探针与表征探测（`ev.safe.interp.probes`）
- 文件：`src/content/handbook/eval/safe/interp/probes.md`
- order：1
- 摘要：探针在冻结的隐状态上训练简单分类器，检验事实、情绪、毒性或句法等属性是否线性可解码。探针能用于诊断与监控，但层选择、池化方式和数据集控制影响结果；高探针准确率不等于模型在决策中使用了该特征。
- 必须覆盖的要点：
  - 线性探针在冻结隐状态上训练分类器，检测某概念或属性是否线性可读
  - 实验设计需控制层数、token 池化方式、训练数据规模与对照探针
  - 应用包括事实性、毒性、情绪、句法等特征的诊断与安全监控
  - 可解码不等于被使用：需结合因果干预或消融证明特征影响输出
  - 语义熵探针与欺骗探针表明线性探针可读概念，但高分不等于真实欺骗或因果使用；需控制任务/分布线索并做干预验证
- 绑定来源 ID：probes-2016、mech-primer-2024、semantic-entropy-probes-2024、deception-probes-2026

### 2. 注意力分析与解释边界（`ev.safe.interp.attention`）
- 文件：`src/content/handbook/eval/safe/interp/attention.md`
- order：2
- 摘要：注意力权重可视化能揭示 token 间交互，如句法头、位置头与汇聚到特殊 token 的模式。但 Attention is not Explanation 指出注意力与梯度重要性的相关性弱、可构造替代分布；后续研究认为注意力仍有诊断价值，但不能单独当作因果解释。
- 必须覆盖的要点：
  - 注意力图可观察句法关系、位置模式、[CLS]/句点汇聚与长距离依赖
  - 注意力权重不等于重要性：Attention is not Explanation 给出反例与替代分布
  - 其后研究认为注意力仍有局部诊断价值，但需避免直接作为因果解释
  - 更可靠的方法是将注意力与消融、注意力流或激活干预结合
  - 注意力与显著性属于历史方法；2024+ 解释研究转向特征级评估（Gemma Scope、auto-interp、AxBench），注意力更适合作诊断线索而非因果证明
- 绑定来源 ID：bert-attention-2019、attention-not-explanation-2019、gemma-scope-2024、auto-interp-2024、axbench-2025

### 3. 梯度归因、积分梯度与显著性方法（`ev.safe.interp.saliency`）
- 文件：`src/content/handbook/eval/safe/interp/saliency.md`
- order：3
- 摘要：显著性方法把输出归因到输入 token 或特征：简单梯度、Integrated Gradients 等。IG 满足敏感性与实现不变性等公理，但基线选择影响结果；Sanity Checks 表明部分显著性方法对模型参数和数据顺序不敏感，解释可能只是边缘检测器。
- 必须覆盖的要点：
  - 梯度/显著性图衡量输入变化对输出的敏感度，实现简单但受饱和与噪声影响
  - Integrated Gradients 通过路径积分满足敏感性与实现不变性等公理
  - Sanity Checks 显示部分归因方法对模型参数随机化与标签打乱不敏感
  - 归因分数依赖基线、层与非线性，需报告稳定性并配合忠实性测试
  - 归因方法的局限促发因果特征与电路路线（Sparse Feature Circuits、Transcoders）；显著性图不能替代因果干预
- 绑定来源 ID：ig-2017、sanity-saliency-2019、sparse-feature-circuits-2025、transcoders-2024、gemma-scope-2024、auto-interp-2024、axbench-2025

### 4. 概念级解释：TCAV 与解释评估（`ev.safe.interp.concept`）
- 文件：`src/content/handbook/eval/safe/interp/concept.md`
- order：4
- 摘要：TCAV 学习概念激活向量，用方向导数衡量概念对类别预测的贡献，适合高层概念且对模型类型较通用。概念定义需要样本标注，带主观性；解释的忠实性、稳定性与人类可理解性必须分开评估，不能把“易懂”当作“正确”。
- 必须覆盖的要点：
  - TCAV 用概念样本学习激活方向，并度量该方向对类别预测的影响，具一定模型无关性
  - 概念瓶颈模型将可解释概念作为中间层，以部分精度换取可审计性
  - 概念定义依赖样本与标注，存在主观性、混杂与跨数据集不稳定问题
  - 解释评估需分开测忠实性、稳定性与人类可理解性，并用删除/插入/反事实检验
  - 概念解释的现代替代：SAE 特征、auto-interp 与 AxBench 显示简单基线常优于 SAE，概念评估需可复现的客观基准
- 绑定来源 ID：tcav-2017、sanity-saliency-2019、monosemanticity-2024、gemma-scope-2024、auto-interp-2024、axbench-2025

### 5. 激活转向、表示工程与因果干预（`ev.safe.interp.steering`）
- 文件：`src/content/handbook/eval/safe/interp/steering.md`
- order：5
- 摘要：表示工程与激活转向在隐藏层方向或 SAE 特征上做干预，用于拒答抑制、概念转向与安全行为编辑；但「找到方向」不等于因果可控，简单基线常优于 SAE，需用反事实、泛化与误拒评估。
- 必须覆盖的要点：
  - activation steering/representation engineering：用对比样本得到方向向量并在推理时加减，改变拒答、概念或风格
  - SAE 特征转向：用稀疏特征做更局部干预，但特征吸收、分裂与重建误差影响因果性
  - Circuit breakers 与拒答方向等工作说明内部表示可干预，但可能降低通用能力或产生副效应
  - 评测需区分因果有效性、跨输入泛化、误拒/过度转向与计算成本；简单 baseline 常优于 SAE
  - 安全应用需与权限/监控结合，不能把转向当作可靠对齐或删除危险知识的证明
- 绑定来源 ID：axbench-2025、circuit-breakers-2024、sparse-feature-circuits-2025、fishback-2026、saebench-2025、refusal-direction-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `probes-2016` · paper · 2016 · Understanding intermediate layers using linear classifier probes — Guillaume Alain et al.；预印本；线性分类器探针 https://arxiv.org/abs/1610.01644
- `bert-attention-2019` · paper · 2019 · What Does BERT Look At? An Analysis of BERT's Attention — Kevin Clark et al.；同行评议；BERT 注意力分析 https://arxiv.org/abs/1906.04341
- `tcav-2017` · paper · 2017 · Interpretability Beyond Feature Attribution: Quantitative Testing with Concept Activation Vectors (TCAV) — Been Kim et al.；同行评议；TCAV 概念激活 https://arxiv.org/abs/1711.11279
- `semantic-entropy-probes-2024` · paper · 2024 · Semantic Entropy Probes: Robust and Cheap Hallucination Detection in LLMs — Jannik Kossen, Jiatong Han, Muhammed Razzak et al.；预印本；语义熵探针用于低成本幻觉检测与不确定性估计 https://arxiv.org/abs/2406.15927v1
- `deception-probes-2026` · paper · 2026 · What Do Linear Deception Probes Actually Detect? — Bo Ni, Ngoc N. Tran, Ryan A. Rossi et al.；审计线性欺骗探针实际检测的目标（欺骗意图还是分布/任务线索），指出探针高分不等于真实测谎；2026 arXiv 预印本。 https://arxiv.org/abs/2612.36358v1
- `gemma-scope-2024` · paper · 2024 · Gemma Scope: Open Sparse Autoencoders Everywhere All At Once on Gemma 2 — Tom Lieberum, Senthooran Rajamanoharan, Arthur Conmy et al.；发布覆盖 Gemma 2 全部层的开放 SAE（JumpReLU/TopK）供机制解释研究；2024 arXiv 预印本。 https://arxiv.org/abs/2408.05147v2
- `auto-interp-2024` · paper · 2024 · Automatically Interpreting Millions of Features in Large Language Models — Gonçalo Paulo, Alex Mallen, Caden Juang et al.；自动化可解释性流水线为百万级 SAE 特征生成并筛选可解释性标签，替代昂贵人工评分；2024 arXiv 预印本。 https://arxiv.org/abs/2410.13928v3
- `axbench-2025` · paper · 2025 · AxBench: Steering LLMs? Even Simple Baselines Outperform Sparse Autoencoders — Zhengxuan Wu, Aryaman Arora, Atticus Geiger et al.；AxBench 基准比较 SAE 与简单基线在概念检测和模型转向上的表现，发现简单基线常优于 SAE；2025 arXiv 预印本。 https://arxiv.org/abs/2501.17148v3
- `sparse-feature-circuits-2025` · paper · 2024 · Sparse Feature Circuits: Discovering and Editing Interpretable Causal Graphs in Language Models — Samuel Marks, Can Rager, Eric J. Michaud et al.；以稀疏特征而非神经元构造因果电路，支持特征级编辑与解释；ICLR 2025 同行评议。 https://arxiv.org/abs/2403.19647v3
- `transcoders-2024` · paper · 2024 · Transcoders Find Interpretable LLM Feature Circuits — Jacob Dunefsky, Philippe Chlenski, Neel Nanda；用稀疏转码器近似 MLP 子层并提取可解释特征电路，作为 SAE 的替代分解路线；NeurIPS 2024 同行评议。 https://arxiv.org/abs/2406.11944v2
- `monosemanticity-2024` · blog · 2024 · Scaling Monosemanticity: Extracting Interpretable Features from Claude 3 Sonnet — Templeton et al.；工程博客（一手）；大规模稀疏字典学习提取可解释特征，存在方法学争议 https://transformer-circuits.pub/2024/scaling-monosemanticity/index.html
- `circuit-breakers-2024` · paper · 2024 · Improving Alignment and Robustness with Circuit Breakers — Andy Zou, Long Phan, Justin Wang et al.；Circuit Breakers 通过表示工程与潜在空间干预中断有害内部表示，提升越狱与有害输出鲁棒性；2024 arXiv 预印本。 https://arxiv.org/abs/2406.04313v4
- `fishback-2026` · paper · 2026 · FishBack: Pullback Fisher Geometry for Optimal Activation Steering in Transformers — Sihan Wang, Jiayi Zhao, Qingyan Cao, Hongbo Yao et al.；预印本；softmax Fisher 度量拉回到隐藏层的激活干预。引用：fnd.math.information.geometry；core.posttrain.peft https://arxiv.org/abs/2605.17231
- `mech-primer-2024` · survey · 2024 · A Primer on the Inner Workings of Transformer-based Language Models — Javier Ferrando et al.；综述；Transformer 机制可解释性入门 https://arxiv.org/abs/2405.00208
- `attention-not-explanation-2019` · paper · 2019 · Attention is not Explanation — Sarthak Jain et al.；同行评议；注意力可解释性批评 https://arxiv.org/abs/1902.10186
- `ig-2017` · paper · 2017 · Axiomatic Attribution for Deep Networks — Mukund Sundararajan et al.；同行评议；Integrated Gradients 与公理 https://arxiv.org/abs/1703.01365
- `sanity-saliency-2019` · paper · 2018 · Sanity Checks for Saliency Maps — Julius Adebayo et al.；同行评议；显著性方法合理性检查 https://arxiv.org/abs/1810.03292
- `saebench-2025` · paper · 2025 · SAEBench: A Comprehensive Benchmark for Sparse Autoencoders in Language Model Interpretability — Adam Karvonen, Can Rager, Johnny Lin et al.；SAEBench 系统评测 200+ 稀疏自编码器在稀疏探测、特征吸收、因果干预与自动可解释性等维度；ICML 2025 同行评议。 https://arxiv.org/abs/2503.09532v4
- `refusal-direction-2024` · paper · 2024 · Refusal in Language Models Is Mediated by a Single Direction — Andy Arditi et al.；同行评议；拒答行为的表示方向证据 https://arxiv.org/abs/2406.11717

单元绑定来源：
- `attention-not-explanation-2019` · paper · 2019 · Attention is not Explanation — Sarthak Jain et al.；同行评议；注意力可解释性批评 https://arxiv.org/abs/1902.10186
- `auto-interp-2024` · paper · 2024 · Automatically Interpreting Millions of Features in Large Language Models — Gonçalo Paulo, Alex Mallen, Caden Juang et al.；自动化可解释性流水线为百万级 SAE 特征生成并筛选可解释性标签，替代昂贵人工评分；2024 arXiv 预印本。 https://arxiv.org/abs/2410.13928v3
- `axbench-2025` · paper · 2025 · AxBench: Steering LLMs? Even Simple Baselines Outperform Sparse Autoencoders — Zhengxuan Wu, Aryaman Arora, Atticus Geiger et al.；AxBench 基准比较 SAE 与简单基线在概念检测和模型转向上的表现，发现简单基线常优于 SAE；2025 arXiv 预印本。 https://arxiv.org/abs/2501.17148v3
- `bert-attention-2019` · paper · 2019 · What Does BERT Look At? An Analysis of BERT's Attention — Kevin Clark et al.；同行评议；BERT 注意力分析 https://arxiv.org/abs/1906.04341
- `circuit-breakers-2024` · paper · 2024 · Improving Alignment and Robustness with Circuit Breakers — Andy Zou, Long Phan, Justin Wang et al.；Circuit Breakers 通过表示工程与潜在空间干预中断有害内部表示，提升越狱与有害输出鲁棒性；2024 arXiv 预印本。 https://arxiv.org/abs/2406.04313v4
- `deception-probes-2026` · paper · 2026 · What Do Linear Deception Probes Actually Detect? — Bo Ni, Ngoc N. Tran, Ryan A. Rossi et al.；审计线性欺骗探针实际检测的目标（欺骗意图还是分布/任务线索），指出探针高分不等于真实测谎；2026 arXiv 预印本。 https://arxiv.org/abs/2612.36358v1
- `fishback-2026` · paper · 2026 · FishBack: Pullback Fisher Geometry for Optimal Activation Steering in Transformers — Sihan Wang, Jiayi Zhao, Qingyan Cao, Hongbo Yao et al.；预印本；softmax Fisher 度量拉回到隐藏层的激活干预。引用：fnd.math.information.geometry；core.posttrain.peft https://arxiv.org/abs/2605.17231
- `gemma-scope-2024` · paper · 2024 · Gemma Scope: Open Sparse Autoencoders Everywhere All At Once on Gemma 2 — Tom Lieberum, Senthooran Rajamanoharan, Arthur Conmy et al.；发布覆盖 Gemma 2 全部层的开放 SAE（JumpReLU/TopK）供机制解释研究；2024 arXiv 预印本。 https://arxiv.org/abs/2408.05147v2
- `ig-2017` · paper · 2017 · Axiomatic Attribution for Deep Networks — Mukund Sundararajan et al.；同行评议；Integrated Gradients 与公理 https://arxiv.org/abs/1703.01365
- `mech-primer-2024` · survey · 2024 · A Primer on the Inner Workings of Transformer-based Language Models — Javier Ferrando et al.；综述；Transformer 机制可解释性入门 https://arxiv.org/abs/2405.00208
- `monosemanticity-2024` · blog · 2024 · Scaling Monosemanticity: Extracting Interpretable Features from Claude 3 Sonnet — Templeton et al.；工程博客（一手）；大规模稀疏字典学习提取可解释特征，存在方法学争议 https://transformer-circuits.pub/2024/scaling-monosemanticity/index.html
- `probes-2016` · paper · 2016 · Understanding intermediate layers using linear classifier probes — Guillaume Alain et al.；预印本；线性分类器探针 https://arxiv.org/abs/1610.01644
- `refusal-direction-2024` · paper · 2024 · Refusal in Language Models Is Mediated by a Single Direction — Andy Arditi et al.；同行评议；拒答行为的表示方向证据 https://arxiv.org/abs/2406.11717
- `saebench-2025` · paper · 2025 · SAEBench: A Comprehensive Benchmark for Sparse Autoencoders in Language Model Interpretability — Adam Karvonen, Can Rager, Johnny Lin et al.；SAEBench 系统评测 200+ 稀疏自编码器在稀疏探测、特征吸收、因果干预与自动可解释性等维度；ICML 2025 同行评议。 https://arxiv.org/abs/2503.09532v4
- `sanity-saliency-2019` · paper · 2018 · Sanity Checks for Saliency Maps — Julius Adebayo et al.；同行评议；显著性方法合理性检查 https://arxiv.org/abs/1810.03292
- `semantic-entropy-probes-2024` · paper · 2024 · Semantic Entropy Probes: Robust and Cheap Hallucination Detection in LLMs — Jannik Kossen, Jiatong Han, Muhammed Razzak et al.；预印本；语义熵探针用于低成本幻觉检测与不确定性估计 https://arxiv.org/abs/2406.15927v1
- `sparse-feature-circuits-2025` · paper · 2024 · Sparse Feature Circuits: Discovering and Editing Interpretable Causal Graphs in Language Models — Samuel Marks, Can Rager, Eric J. Michaud et al.；以稀疏特征而非神经元构造因果电路，支持特征级编辑与解释；ICLR 2025 同行评议。 https://arxiv.org/abs/2403.19647v3
- `tcav-2017` · paper · 2017 · Interpretability Beyond Feature Attribution: Quantitative Testing with Concept Activation Vectors (TCAV) — Been Kim et al.；同行评议；TCAV 概念激活 https://arxiv.org/abs/1711.11279
- `transcoders-2024` · paper · 2024 · Transcoders Find Interpretable LLM Feature Circuits — Jacob Dunefsky, Philippe Chlenski, Neel Nanda；用稀疏转码器近似 MLP 子层并提取可解释特征电路，作为 SAE 的替代分解路线；NeurIPS 2024 同行评议。 https://arxiv.org/abs/2406.11944v2

## 技术演进上下文

- 阶段「技术突破」：Constitutional AI 用原则驱动自我批评和 RLAIF 减少人工标注；护栏与分类器（Llama Guard、Constitutional Classifiers）提供输入输出拦截并针对大规模红队迭代；系统卡与模型卡把红队结果与残余风险公开；GCG、PAIR 等自动攻击推动攻防共同进步；探针与电路分析开始打开模型内部。（局限：护栏仍有误拒、延迟与跨语言盲区；解释方法多未达到因果可靠；自动攻击易被再用于恶意场景。）
- 阶段「方法分化」：安全研究分成并行路线：RLHF/偏好对齐 vs 对抗训练、分类器与护栏；输入过滤/规则防御 vs 架构级能力隔离；可解释性自上而下（探针、显著性、概念向量） vs 自下而上机制分析（叠加假设、SAE、电路）；以及模块化内容安全 vs 社会技术风险评估。（局限：各路线评价指标与威胁模型不同，难以统一比较，组合系统可能产生新的盲区。）

## 岗位路径出现位置

- 大模型算法研究员（`researcher`）：进阶 · 可解释性与机制
- AI 评估与安全工程师（`eval-safety`）：进阶 · 可解释性与对齐科学
- 对齐与可解释性研究员（`alignment-research`）：核心阶段 · 表征与机制可解释性
- 数学与 AI 基础理论（`foundations`）：前沿 · 基础理论前沿

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

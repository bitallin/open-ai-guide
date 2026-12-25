# 写作简报 · 机制可解释性与电路

- 主题 ID：`ev.safe.mech`
- 所属方向：`ev.safe` · AI 安全、对齐与可解释性
- 主题页文件：`src/content/handbook/eval/safe/mech.md`
- 单元目录：`src/content/handbook/eval/safe/mech/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：ev.safe.interp, core.arch.theory
- 相关主题：core.arch.attention, ev.safe.defense, core.token.repr, core.reasoning.limits, ev.safe.control
- 方向调研笔记：`docs/eval-theory/research/ev.safe.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

机制可解释性试图逆向 Transformer 内部可解释的特征与算法：叠加假设解释多义神经元，稀疏自编码器分解特征，Logit/Tuned Lens 读出中间预测，归纳头与 IOI 电路展示具体计算回路，因果追踪和 ROME 支持定位与干预。核心挑战是可扩展性、特征完备性与忠实性评估。

## 本模块知识单元（按顺序写独立文件）

### 1. 叠加假设与多义特征（`ev.safe.mech.superposition`）
- 文件：`src/content/handbook/eval/safe/mech/superposition.md`
- order：1
- 摘要：叠加假设认为模型在有限维度中用近似正交方向编码远多于维度的稀疏特征，导致单个神经元多义。Toy Models of Superposition 再现稀疏度与维度压力下的相变和几何结构；这解释了为什么单神经元解释不可靠，需要字典学习分解特征。
- 必须覆盖的要点：
  - 叠加假设：模型用近似正交方向压缩编码远超维度数量的稀疏特征
  - Toy Models of Superposition 展示稀疏度与维度压力下的相变、特征几何与干扰
  - 多义神经元使单神经元归因失效，需转向特征级字典学习
  - 叠加与对抗鲁棒性、灾难遗忘及可解释性—性能权衡相关
  - Gemma Scope 与 SAEBench 把特征分解推进到可比较评测；crosscoder 可比较微调前后特征变化与稀疏伪影
- 绑定来源 ID：superposition-2022、sae-features-2023、gemma-scope-2024、saebench-2025、crosscoder-chat-tuning-2025

### 2. 稀疏自编码器与特征分解（`ev.safe.mech.sae`）
- 文件：`src/content/handbook/eval/safe/mech/sae.md`
- order：2
- 摘要：稀疏自编码器在残差流激活上训练稀疏过完备字典，把多义神经元分解为更单义特征。评估包括重建损失、稀疏度、死亡特征率和人工可解释性评分；Scaling and evaluating SAEs 比较宽度、稀疏度与缩放规律，但特征分裂、吸收与主观评分仍是争议。
- 必须覆盖的要点：
  - SAE 重建残差流激活并施加稀疏惩罚，学习过完备特征字典
  - 评估维度：重建损失、L0 稀疏度、死亡特征率与人工可解释性评分
  - Scaling and evaluating SAEs 系统研究 SAE 宽度、稀疏度与缩放行为
  - 局限：特征分裂与吸收、字典未覆盖全部计算、可解释性评分主观且难复现
  - SAEBench、Gemma Scope 与 AxBench 显示 SAE 并非在所有维度优于简单基线；评测需报告重建、稀疏、因果干预与自动可解释性等维度
- 绑定来源 ID：sae-features-2023、sae-scaling-2024、saebench-2025、gemma-scope-2024、auto-interp-2024、axbench-2025

### 3. Logit Lens、Tuned Lens 与中间读出（`ev.safe.mech.lens`）
- 文件：`src/content/handbook/eval/safe/mech/lens.md`
- order：3
- 摘要：Logit Lens 把中间层残差直接投影到词表，观察预测如何逐层形成；Tuned Lens 为每层训练仿射探针以减少表示不对齐导致的误读。它们能定位事实回忆、复制与拒绝决策出现的层，但读出的“可说内容”不等于因果贡献，仍需干预验证。
- 必须覆盖的要点：
  - Logit Lens 将中间层残差映射到词表，追踪候选 token 概率随层演化
  - Tuned Lens 为每层学习仿射探针，提高中间预测可读性并减少误读
  - 可用于观察事实回忆、复制、拒答等决策何时在层间形成
  - 读出是相关性证据，必须用激活修补或消融验证因果作用
  - Lens/读出可用于审计隐藏目标与定位内部表征（alignment auditing），但读出仍非因果；2024+ Tuned Lens 直接后续待补
- 绑定来源 ID：tuned-lens-2023、rome-2022、auditing-hidden-objectives-2025

### 4. 电路、归纳头与事实定位（`ev.safe.mech.circuits`）
- 文件：`src/content/handbook/eval/safe/mech/circuits.md`
- order：4
- 摘要：电路研究把注意力头与 MLP 的协作拆成可理解算法。归纳头负责重复模式学习与上下文学习，IOI 电路展示名称移动等具体回路；因果追踪与 ROME 通过激活修补定位并编辑事实关联。电路可能存在冗余与多副本，需要因果验证。
- 必须覆盖的要点：
  - 归纳头学习“前文出现过该 token 则预测下一个”模式，是上下文学习的重要机制
  - 电路分析拆解注意力头与 MLP 的协作，例如 IOI 的名称移动回路
  - 因果追踪、激活修补与 ROME 可定位中间计算并编辑事实关联
  - 大模型存在冗余、多副本与任务依赖电路，需因果实验而非仅可视化
  - 稀疏特征电路、转码器、crosscoder 与对齐审计把电路分析推向特征级因果与模型差分；attribution/circuit tracing 技术报告待核验
- 绑定来源 ID：induction-heads-2022、ioi-2022、sparse-feature-circuits-2025、transcoders-2024、crosscoder-chat-tuning-2025、auditing-hidden-objectives-2025

### 5. 开放问题：可扩展性与安全应用（`ev.safe.mech.open`）
- 文件：`src/content/handbook/eval/safe/mech/open.md`
- order：5
- 摘要：机制可解释性仍面临规模与方法学挑战：能否把电路和 SAE 发现扩展到前沿大模型、多模态与长上下文？特征能否可靠连接到欺骗检测、拒答与安全干预？解释的完备性、忠实性与自动评估缺乏公认标准，且解释工具本身存在双重用途风险。
- 必须覆盖的要点：
  - 可扩展性：把电路与 SAE 分析扩展到前沿规模、多模态和长上下文仍是开放问题
  - 安全应用：特征是否可用于欺骗检测、拒答监控与精准去学习尚待验证
  - 方法学：缺少公认的完备性、忠实性指标与自动评估基准
  - 双重用途：解释工具也可能帮助规避监控或更精细地操纵模型
  - 综述与入门可帮助统一术语，但发现仍需独立复现
  - SAEBench/AxBench 显示简单基线常优于 SAE，deception probes 未必检测真实欺骗；可解释性作为安全证据的效度仍是争议
- 绑定来源 ID：mech-primer-2024、sae-scaling-2024、saebench-2025、axbench-2025、deception-probes-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `superposition-2022` · paper · 2022 · Toy Models of Superposition — Elhage et al.；预印本/工程报告；叠加假说，解释神经元多义性 https://arxiv.org/abs/2209.10652
- `induction-heads-2022` · paper · 2022 · In-context Learning and Induction Heads — Olsson et al.；预印本/工程报告；归纳头与上下文学习机制 https://arxiv.org/abs/2209.11895
- `sae-features-2023` · paper · 2023 · Sparse Autoencoders Find Highly Interpretable Features in Language Models — Hoagy Cunningham et al.；同行评议；稀疏自编码器可解释特征 https://arxiv.org/abs/2309.08600
- `gemma-scope-2024` · paper · 2024 · Gemma Scope: Open Sparse Autoencoders Everywhere All At Once on Gemma 2 — Tom Lieberum, Senthooran Rajamanoharan, Arthur Conmy et al.；发布覆盖 Gemma 2 全部层的开放 SAE（JumpReLU/TopK）供机制解释研究；2024 arXiv 预印本。 https://arxiv.org/abs/2408.05147v2
- `saebench-2025` · paper · 2025 · SAEBench: A Comprehensive Benchmark for Sparse Autoencoders in Language Model Interpretability — Adam Karvonen, Can Rager, Johnny Lin et al.；SAEBench 系统评测 200+ 稀疏自编码器在稀疏探测、特征吸收、因果干预与自动可解释性等维度；ICML 2025 同行评议。 https://arxiv.org/abs/2503.09532v4
- `crosscoder-chat-tuning-2025` · paper · 2025 · Overcoming Sparsity Artifacts in Crosscoders to Interpret Chat-Tuning — Julian Minder, Clément Dumas, Caden Juang et al.；用稀疏跨编码器（crosscoder）比较基座与对话微调模型的表征差异并缓解稀疏伪影；NeurIPS 2025 同行评议。 https://arxiv.org/abs/2504.02922v4
- `auto-interp-2024` · paper · 2024 · Automatically Interpreting Millions of Features in Large Language Models — Gonçalo Paulo, Alex Mallen, Caden Juang et al.；自动化可解释性流水线为百万级 SAE 特征生成并筛选可解释性标签，替代昂贵人工评分；2024 arXiv 预印本。 https://arxiv.org/abs/2410.13928v3
- `axbench-2025` · paper · 2025 · AxBench: Steering LLMs? Even Simple Baselines Outperform Sparse Autoencoders — Zhengxuan Wu, Aryaman Arora, Atticus Geiger et al.；AxBench 基准比较 SAE 与简单基线在概念检测和模型转向上的表现，发现简单基线常优于 SAE；2025 arXiv 预印本。 https://arxiv.org/abs/2501.17148v3
- `auditing-hidden-objectives-2025` · paper · 2025 · Auditing language models for hidden objectives — Samuel Marks, Johannes Treutlein, Trenton Bricken et al.；Anthropic 对齐审计：在不提示隐藏目标时通过探针、SAE 特征与黑盒交互发现模型隐藏目标与谄媚奖励；2025 arXiv 预印本。 https://arxiv.org/abs/2503.10965v2
- `sparse-feature-circuits-2025` · paper · 2024 · Sparse Feature Circuits: Discovering and Editing Interpretable Causal Graphs in Language Models — Samuel Marks, Can Rager, Eric J. Michaud et al.；以稀疏特征而非神经元构造因果电路，支持特征级编辑与解释；ICLR 2025 同行评议。 https://arxiv.org/abs/2403.19647v3
- `transcoders-2024` · paper · 2024 · Transcoders Find Interpretable LLM Feature Circuits — Jacob Dunefsky, Philippe Chlenski, Neel Nanda；用稀疏转码器近似 MLP 子层并提取可解释特征电路，作为 SAE 的替代分解路线；NeurIPS 2024 同行评议。 https://arxiv.org/abs/2406.11944v2
- `deception-probes-2026` · paper · 2026 · What Do Linear Deception Probes Actually Detect? — Bo Ni, Ngoc N. Tran, Ryan A. Rossi et al.；审计线性欺骗探针实际检测的目标（欺骗意图还是分布/任务线索），指出探针高分不等于真实测谎；2026 arXiv 预印本。 https://arxiv.org/abs/2612.36358v1
- `sae-scaling-2024` · paper · 2024 · Scaling and evaluating sparse autoencoders — Leo Gao et al.；预印本；SAE 缩放与评估 https://arxiv.org/abs/2406.04093
- `tuned-lens-2023` · paper · 2023 · Eliciting Latent Predictions from Transformers with the Tuned Lens — Nora Belrose et al.；预印本；Tuned Lens 中间预测读出 https://arxiv.org/abs/2303.08112
- `rome-2022` · paper · 2022 · Locating and Editing Factual Associations in GPT — Kevin Meng et al.；同行评议；事实关联定位与编辑（ROME） https://arxiv.org/abs/2202.05262
- `ioi-2022` · paper · 2022 · Interpretability in the Wild: a Circuit for Indirect Object Identification in GPT-2 small — Kevin Wang et al.；同行评议；IOI 间接宾语识别电路 https://arxiv.org/abs/2211.00593
- `mech-primer-2024` · survey · 2024 · A Primer on the Inner Workings of Transformer-based Language Models — Javier Ferrando et al.；综述；Transformer 机制可解释性入门 https://arxiv.org/abs/2405.00208

单元绑定来源：
- `auditing-hidden-objectives-2025` · paper · 2025 · Auditing language models for hidden objectives — Samuel Marks, Johannes Treutlein, Trenton Bricken et al.；Anthropic 对齐审计：在不提示隐藏目标时通过探针、SAE 特征与黑盒交互发现模型隐藏目标与谄媚奖励；2025 arXiv 预印本。 https://arxiv.org/abs/2503.10965v2
- `auto-interp-2024` · paper · 2024 · Automatically Interpreting Millions of Features in Large Language Models — Gonçalo Paulo, Alex Mallen, Caden Juang et al.；自动化可解释性流水线为百万级 SAE 特征生成并筛选可解释性标签，替代昂贵人工评分；2024 arXiv 预印本。 https://arxiv.org/abs/2410.13928v3
- `axbench-2025` · paper · 2025 · AxBench: Steering LLMs? Even Simple Baselines Outperform Sparse Autoencoders — Zhengxuan Wu, Aryaman Arora, Atticus Geiger et al.；AxBench 基准比较 SAE 与简单基线在概念检测和模型转向上的表现，发现简单基线常优于 SAE；2025 arXiv 预印本。 https://arxiv.org/abs/2501.17148v3
- `crosscoder-chat-tuning-2025` · paper · 2025 · Overcoming Sparsity Artifacts in Crosscoders to Interpret Chat-Tuning — Julian Minder, Clément Dumas, Caden Juang et al.；用稀疏跨编码器（crosscoder）比较基座与对话微调模型的表征差异并缓解稀疏伪影；NeurIPS 2025 同行评议。 https://arxiv.org/abs/2504.02922v4
- `deception-probes-2026` · paper · 2026 · What Do Linear Deception Probes Actually Detect? — Bo Ni, Ngoc N. Tran, Ryan A. Rossi et al.；审计线性欺骗探针实际检测的目标（欺骗意图还是分布/任务线索），指出探针高分不等于真实测谎；2026 arXiv 预印本。 https://arxiv.org/abs/2612.36358v1
- `gemma-scope-2024` · paper · 2024 · Gemma Scope: Open Sparse Autoencoders Everywhere All At Once on Gemma 2 — Tom Lieberum, Senthooran Rajamanoharan, Arthur Conmy et al.；发布覆盖 Gemma 2 全部层的开放 SAE（JumpReLU/TopK）供机制解释研究；2024 arXiv 预印本。 https://arxiv.org/abs/2408.05147v2
- `induction-heads-2022` · paper · 2022 · In-context Learning and Induction Heads — Olsson et al.；预印本/工程报告；归纳头与上下文学习机制 https://arxiv.org/abs/2209.11895
- `ioi-2022` · paper · 2022 · Interpretability in the Wild: a Circuit for Indirect Object Identification in GPT-2 small — Kevin Wang et al.；同行评议；IOI 间接宾语识别电路 https://arxiv.org/abs/2211.00593
- `mech-primer-2024` · survey · 2024 · A Primer on the Inner Workings of Transformer-based Language Models — Javier Ferrando et al.；综述；Transformer 机制可解释性入门 https://arxiv.org/abs/2405.00208
- `rome-2022` · paper · 2022 · Locating and Editing Factual Associations in GPT — Kevin Meng et al.；同行评议；事实关联定位与编辑（ROME） https://arxiv.org/abs/2202.05262
- `sae-features-2023` · paper · 2023 · Sparse Autoencoders Find Highly Interpretable Features in Language Models — Hoagy Cunningham et al.；同行评议；稀疏自编码器可解释特征 https://arxiv.org/abs/2309.08600
- `sae-scaling-2024` · paper · 2024 · Scaling and evaluating sparse autoencoders — Leo Gao et al.；预印本；SAE 缩放与评估 https://arxiv.org/abs/2406.04093
- `saebench-2025` · paper · 2025 · SAEBench: A Comprehensive Benchmark for Sparse Autoencoders in Language Model Interpretability — Adam Karvonen, Can Rager, Johnny Lin et al.；SAEBench 系统评测 200+ 稀疏自编码器在稀疏探测、特征吸收、因果干预与自动可解释性等维度；ICML 2025 同行评议。 https://arxiv.org/abs/2503.09532v4
- `sparse-feature-circuits-2025` · paper · 2024 · Sparse Feature Circuits: Discovering and Editing Interpretable Causal Graphs in Language Models — Samuel Marks, Can Rager, Eric J. Michaud et al.；以稀疏特征而非神经元构造因果电路，支持特征级编辑与解释；ICLR 2025 同行评议。 https://arxiv.org/abs/2403.19647v3
- `superposition-2022` · paper · 2022 · Toy Models of Superposition — Elhage et al.；预印本/工程报告；叠加假说，解释神经元多义性 https://arxiv.org/abs/2209.10652
- `transcoders-2024` · paper · 2024 · Transcoders Find Interpretable LLM Feature Circuits — Jacob Dunefsky, Philippe Chlenski, Neel Nanda；用稀疏转码器近似 MLP 子层并提取可解释特征电路，作为 SAE 的替代分解路线；NeurIPS 2024 同行评议。 https://arxiv.org/abs/2406.11944v2
- `tuned-lens-2023` · paper · 2023 · Eliciting Latent Predictions from Transformers with the Tuned Lens — Nora Belrose et al.；预印本；Tuned Lens 中间预测读出 https://arxiv.org/abs/2303.08112

## 技术演进上下文

- 阶段「技术突破」：Constitutional AI 用原则驱动自我批评和 RLAIF 减少人工标注；护栏与分类器（Llama Guard、Constitutional Classifiers）提供输入输出拦截并针对大规模红队迭代；系统卡与模型卡把红队结果与残余风险公开；GCG、PAIR 等自动攻击推动攻防共同进步；探针与电路分析开始打开模型内部。（局限：护栏仍有误拒、延迟与跨语言盲区；解释方法多未达到因果可靠；自动攻击易被再用于恶意场景。）
- 阶段「方法分化」：安全研究分成并行路线：RLHF/偏好对齐 vs 对抗训练、分类器与护栏；输入过滤/规则防御 vs 架构级能力隔离；可解释性自上而下（探针、显著性、概念向量） vs 自下而上机制分析（叠加假设、SAE、电路）；以及模块化内容安全 vs 社会技术风险评估。（局限：各路线评价指标与威胁模型不同，难以统一比较，组合系统可能产生新的盲区。）
- 阶段「前沿探索」：2024–2026 前沿包括可扩展监督（辩论、IDA、弱到强泛化）、对齐伪装与睡眠者智能体等欺骗行为研究、Agent 安全基准与设计级防御（AgentDojo、InjecAgent、CaMeL）、稀疏自编码器与电路可解释性，以及 Constitutional Classifiers 的大规模红队防御；同时出现评估—安全共同失效的系统性反思。（局限：前沿结论多来自预印本与小规模代理任务，真实前沿模型上的有效性与外推性仍待验证。）
- 阶段「开放问题」：开放问题包括：如何证伪地判断模型是真正对齐而非测试时顺从；辩论、IDA 与弱到强泛化哪种能超越人类监督极限；Agent 如何实现可证明的权限隔离与抗间接注入同时保持任务完成率；如何解释前沿模型的安全相关回路；以及安全评估、审计与治理标准如何跨国互认。（局限：这些问题跨技术、制度与政治维度，缺少统一评测基准和可复现的前沿实验平台。）

## 岗位路径出现位置

- 大模型算法研究员（`researcher`）：进阶 · 可解释性与机制
- AI 评估与安全工程师（`eval-safety`）：进阶 · 可解释性与对齐科学
- 对齐与可解释性研究员（`alignment-research`）：核心阶段 · 表征与机制可解释性

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

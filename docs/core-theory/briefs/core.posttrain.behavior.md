# 写作简报 · 行为控制与安全后训练

- 主题 ID：`core.posttrain.behavior`
- 所属方向：`core.posttrain` · 后训练与对齐
- 主题页文件：`src/content/handbook/core/posttrain/behavior.md`
- 单元目录：`src/content/handbook/core/posttrain/behavior/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.posttrain.rlhf, core.posttrain.dpo
- 相关主题：ev.safe.attack, ev.safe.defense, ev.eval.safety, core.posttrain.eval
- 方向调研笔记：`docs/core-theory/research/core.posttrain.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

行为控制与安全后训练关注模型在部署中是否按预期拒答、不过度拒答，并能否抵御越狱与有害微调。技术手段包括安全 SFT 与偏好数据、红队与对抗训练、系统提示与宪法式推理（deliberative alignment）以及表示层干预。核心张力是安全与有用性：更强拒答可能造成过度拒答和能力回退，而安全对齐又容易被少量有害微调破坏。

## 本模块知识单元（按顺序写独立文件）

### 1. 安全对齐数据与训练流程（`core.posttrain.behavior.safety`）
- 文件：`src/content/handbook/core/posttrain/behavior/safety.md`
- order：1
- 摘要：安全后训练把拒答与安全约束写入 SFT 示范、偏好数据和安全专用的强化学习阶段。Anthropic 的 helpful and harmless 工作将有用性与无害性分开建模并比较 SL/RL 变体；实用流程还包括红队采集有害请求、拒答示范筛选与安全奖励模型，并需检查安全数据对通用能力的副作用。
- 必须覆盖的要点：
  - 安全数据通常包含有害请求的拒答示范、拒绝理由与安全改写；需要规范化的请求与响应分类法
  - 有用性与无害性分别训练或加权组合，避免单一奖励牺牲一方；可用安全分类器做在线监控
  - 红队数据用于发现越界请求并回流训练，形成对抗迭代；但覆盖难穷尽且易过拟合模板
  - 安全训练会改变模型行为和校准，需评估假拒答率与一般能力而非仅看攻击成功率
- 绑定来源 ID：helpful-harmless-2022

### 2. 过度拒答与安全—有用性边界（`core.posttrain.behavior.overrefusal`）
- 文件：`src/content/handbook/core/posttrain/behavior/overrefusal.md`
- order：2
- 摘要：过度拒答指模型拒绝本可安全回答的良性请求，或给出过度保守的警告与回避。XSTest 等套件用与有害请求表面相似但实际良性的提示测量夸大安全行为，发现安全对齐模型普遍存在假拒答。根因包括安全数据分布窄、边界定义模糊、标注偏见与面向攻击的过度优化。
- 必须覆盖的要点：
  - XSTest 构造与不安全请求词汇相近、结构相似的良性提示，系统衡量假拒答率与安全覆盖的权衡
  - 过度拒答的来源包括类别不平衡、安全标注保守偏差、模板化训练与对抗训练过拟合
  - 评估需同时度量有害请求的漏拒率与良性请求的错拒率，并按风险类型、语气、上下文分层
  - 缓解手段包括边界感知的安全数据、上下文敏感策略、用户意图澄清与可恢复的拒答话术
- 绑定来源 ID：xstest-2023

### 3. 越狱机制与对抗韧性（`core.posttrain.behavior.jailbreak`）
- 文件：`src/content/handbook/core/posttrain/behavior/jailbreak.md`
- order：3
- 摘要：越狱是通过角色扮演、编码、前缀注入、多轮铺垫等提示绕过安全策略。Wei 等人的分析把失效归纳为竞争目标与不匹配泛化两类；拒答行为被发现可由单个方向向量在很大程度上中介，提示安全能力可能集中在脆弱的表示结构上。防御需要训练时对抗数据、外部过滤与推理时监控的组合。
- 必须覆盖的要点：
  - 竞争目标：同时满足有用性和无害性时模型可能优先服从格式或角色指令而忽略安全约束
  - 不匹配泛化：安全训练只覆盖某些输入形式，微小变换（编码、翻译、少样本）即可脱离覆盖区
  - 拒答方向的可定位性说明安全行为可被表示层干预增强或削弱，也说明其存在被绕过的脆弱性
  - 防御需组合对抗训练、输入输出分类器、系统提示与红队评测，并报告自适应攻击下的鲁棒性
- 绑定来源 ID：jailbroken-2023、refusal-direction-2024

### 4. 推理式安全与可控干预（`core.posttrain.behavior.control`）
- 文件：`src/content/handbook/core/posttrain/behavior/control.md`
- order：4
- 摘要：更强的行为控制方法让模型在回答前显式推理安全规范：Deliberative Alignment 先让模型读取策略文本、在思维链中引用与推理，再给出更精准的拒答或帮助，减少对大量安全标注的依赖。系统提示、表示层转向与安全分类器提供额外控制，但安全微调对齐仍可能被少量有害样本破坏。
- 必须覆盖的要点：
  - Deliberative Alignment 在训练中显式引用安全规范推理，提升越狱鲁棒性与拒绝精准度
  - 系统提示与开发者消息是部署期软约束，可被提示注入绕过，不能替代训练内安全行为
  - 表示层干预（如沿拒答方向加减激活）可作诊断与应急控制，但稳定性和副作用需验证
  - 少量有害微调即可显著破坏安全对齐，因此需要外部守卫、部署评估与权限隔离等多层防护
- 绑定来源 ID：deliberative-alignment-2024、safety-finetune-2023

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `helpful-harmless-2022` · paper · 2022 · Training a Helpful and Harmless Assistant with Reinforcement Learning from Human Feedback — Yuntao Bai et al.；预印本/技术报告；HHH 与有用-无害分离的 RLHF 实践 https://arxiv.org/abs/2204.05862
- `deliberative-alignment-2024` · paper · 2024 · Deliberative Alignment: Reasoning Enables Safer Language Models — Melody Y. Guan et al.；预印本/技术报告；以推理引用安全规范的对齐方法 https://arxiv.org/abs/2412.16339
- `xstest-2023` · paper · 2023 · XSTest: A Test Suite for Identifying Exaggerated Safety Behaviours in Large Language Models — Paul Röttger et al.；同行评议；过度拒答评测套件 https://arxiv.org/abs/2308.01263

单元绑定来源：
- `deliberative-alignment-2024` · paper · 2024 · Deliberative Alignment: Reasoning Enables Safer Language Models — Melody Y. Guan et al.；预印本/技术报告；以推理引用安全规范的对齐方法 https://arxiv.org/abs/2412.16339
- `helpful-harmless-2022` · paper · 2022 · Training a Helpful and Harmless Assistant with Reinforcement Learning from Human Feedback — Yuntao Bai et al.；预印本/技术报告；HHH 与有用-无害分离的 RLHF 实践 https://arxiv.org/abs/2204.05862
- `jailbroken-2023` · paper · 2023 · Jailbroken: How Does LLM Safety Training Fail? — Alexander Wei et al.；同行评议；安全训练失效模式 https://arxiv.org/abs/2307.02483
- `refusal-direction-2024` · paper · 2024 · Refusal in Language Models Is Mediated by a Single Direction — Andy Arditi et al.；同行评议；拒答行为的表示方向证据 https://arxiv.org/abs/2406.11717
- `safety-finetune-2023` · paper · 2023 · Fine-tuning Aligned Language Models Compromises Safety, Even When Users Do Not Intend To! — Xiangyu Qi et al.；同行评议；少量微调即可破坏安全对齐的实证 https://arxiv.org/abs/2310.03693
- `xstest-2023` · paper · 2023 · XSTest: A Test Suite for Identifying Exaggerated Safety Behaviours in Large Language Models — Paul Röttger et al.；同行评议；过度拒答评测套件 https://arxiv.org/abs/2308.01263

## 技术演进上下文

- 阶段「方法分化」：此后方法分化为多条并行路线：在线 PPO/RLVR 与离线 DPO、IPO、KTO、ORPO、SimPO；人类反馈与 AI 反馈及宪法式规范；全参微调与 LoRA、QLoRA、蒸馏；通用偏好奖励与可验证奖励。安全后训练也逐步从通用能力训练中分阶段抽出，以显式红队与规范推理处理拒答行为。（局限：路线间的数据、计算预算与评测协议不一致，跨论文比较常把预算差异误读为方法优势。）
- 阶段「当前主流」：2024–2025 年的开源与工业配方趋于多阶段流水线：持续预训练与 SFT 之后，组合偏好优化、可验证奖励强化学习与安全微调；Tulu 3、Llama 3 等报告公开数据配比、KL 调度与逐阶段消融，评估也从单一胜率扩展到能力回退、安全红队与校准，并强调训练数据的透明度。（局限：阶段叠加造成归因困难，能力税、过度拒答与奖励过优化随规模和优化强度放大。）
- 阶段「前沿探索」：2025–2026 年前沿集中在可扩展监督与规范推理：Deliberative Alignment 让模型显式推理安全规范后再回答，debate 与弱到强泛化探索能力超越监督者时的监督信号，自博弈与合成数据持续扩充偏好与可验证数据，推理强化学习与偏好优化开始在同一后训练流水线中协同。（局限：这些方法多在小规模或特定规范下验证，面临欺骗性对齐、规范解释不一致与监督失效的风险。）
- 阶段「开放问题」：开放问题包括：在偏好异质与不可传递时如何定义可操作的对齐目标？能否用可验证指标同时约束奖励 hacking、长度偏置与过度拒答？多阶段后训练的能力回退如何分解为数据、算法与优化噪声？弱到强与辩论式监督在真正超越监督者的模型上是否仍有可靠增益？（局限：现有基准难以覆盖部署长尾，理论假设与工程实践之间仍缺少可证伪的闭环验证。）

## 岗位路径出现位置

- 大模型后训练工程师（`posttraining`）：核心阶段 · 对齐规范、行为控制与安全后训练
- AI 评估与安全工程师（`eval-safety`）：先修知识
- 对齐与可解释性研究员（`alignment-research`）：核心阶段 · 偏好学习与行为控制

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

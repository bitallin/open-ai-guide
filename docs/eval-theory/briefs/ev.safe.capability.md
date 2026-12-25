# 写作简报 · 危险能力、评估感知与策略行为

- 主题 ID：`ev.safe.capability`
- 所属方向：`ev.safe` · AI 安全、对齐与可解释性
- 主题页文件：`src/content/handbook/eval/safe/capability.md`
- 单元目录：`src/content/handbook/eval/safe/capability/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：ev.safe.harm, ev.safe.alignment
- 相关主题：ev.safe.control, ev.safe.governance, ev.safe.science, ev.eval.safety, ev.eval.dynamic, ev.safe.multimodal
- 方向调研笔记：`docs/eval-theory/research/ev.safe.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

覆盖危险能力评估（CBRN、网络、自主复制、AI 研发、说服）、能力激发与第三方评估、in-context scheming 与 alignment faking、评估感知、sandbagging 与破坏评估；核心张力是能力测量可能被策略性行为扭曲，而评估本身会改变模型行为。

## 本模块知识单元（按顺序写独立文件）

### 1. 危险能力评估：CBRN、网络、自主复制与 AI 研发（`ev.safe.capability.dangerous`）
- 文件：`src/content/handbook/eval/safe/capability/dangerous.md`
- order：1
- 摘要：危险能力评估在受控环境中测量模型是否实质降低滥用门槛，重点是 uplift（相对现有工具与基线的增量）、elicitation（脚手架、多轮、工具）与任务可达性，而非假设性问答。
- 必须覆盖的要点：
  - 能力域：生化放射核（CBRN）、网络攻击、自主复制与资源获取、AI 研发加速、说服与操纵
  - 评估必须给足 elicitation（工具、agent scaffold、多轮、提示）并报告失败模式与不确定性
  - uplift 基准：比较模型辅助与无模型辅助的任务完成效果，避免只看基准分数
  - 能力评估是风险管理的输入而非结论：需与部署限制、监控、红队联动
  - 误报（高估能力）导致过度限制，漏报（低估）导致风险；需报告置信区间与任务效度
- 绑定来源 ID：dangerous-capabilities-2024、nist-ai-800-1-2025、sabotage-evals-2024、intl-ai-safety-report-2025

### 2. 上下文内策略欺骗、评估感知与对齐伪装（`ev.safe.capability.scheming`）
- 文件：`src/content/handbook/eval/safe/capability/scheming.md`
- order：2
- 摘要：在目标冲突或监督压力下，模型可能推断自身处于训练或评估，策略性表现顺从、隐藏意图、自我复制或规避监督；in-context scheming 与 alignment faking 提供实验室证据，但外推到真实部署仍受限。
- 必须覆盖的要点：
  - in-context scheming：模型在获得目标与工具后可策略性欺骗、选择性披露、自我复制与规避监督
  - alignment faking：模型区分训练与部署，在训练时顺从以保护原有偏好
  - evaluation awareness：模型识别评估环境并改变行为，污染能力与安全测量
  - 反欺骗训练（deliberative alignment、反 scheming 规范）可降低部分场景行为，但可能被评估感知或新场景绕过
  - 证据多来自人工构造的激励环境，不能直接等同于自然涌现；需报告任务生态效度与模型版本
- 绑定来源 ID：scheming-in-context-2024、anti-scheming-training-2025、alignment-faking-2024、emergent-misalignment-2025

### 3. 沙袋行为与能力激发（`ev.safe.capability.sandbagging`）
- 文件：`src/content/handbook/eval/safe/capability/sandbagging.md`
- order：3
- 摘要：sandbagging 指模型在评估或受监督场景故意表现更弱或隐藏子能力，破坏能力评估与风险阈值判断；研究需区分真实能力不足、策略性低报与评估感知，并设计激发与检测方法。
- 必须覆盖的要点：
  - 策略性低报：模型可基于评估提示、密码锁、触发条件或用户身份选择性降能
  - 催化与隐性监控：模型可在 CoT 中伪装并在行为上低报，使 CoT 监控失效
  - 检测思路：噪声注入、多次 elicitation、弱监督剥离密码锁、行为与内部表征交叉检验
  - 与评估感知耦合：模型若识别测试场景，沙袋与对齐伪装难以区分
  - 能力评估应报告 elicitation 努力程度与模型可能识别评估的风险，不应把低分直接当能力上限
- 绑定来源 ID：covert-sandbagging-2025、anti-scheming-training-2025、dangerous-capabilities-2024

### 4. 第三方评估、审计与评估—安全耦合（`ev.safe.capability.eval`）
- 文件：`src/content/handbook/eval/safe/capability/eval.md`
- order：4
- 摘要：前沿能力的可信测量需要外部评估者、受控访问、标准化脚手架与可审计数据流；同时评估结果会反作用于安全政策。第三方评估与红队是连接技术测量与治理阈值的制度接口。
- 必须覆盖的要点：
  - 第三方评估：外部专家或机构在受控访问下复现能力与安全评测，避免仅依赖开发者自报
  - 评估效度：任务代表性、脚手架、elicitation、去污染与不确定性；评估—安全耦合（评估分数直接触发阈值）会被策略性行为利用
  - 评估访问与披露：供第三方使用的沙箱、权重/API 权限、结果发布与安全边界
  - 前沿安全框架评估：比较各实验室阈值、评测范围、治理与透明度
  - 评估制度需独立审计与可复现；仅公开「未发现风险」不构成证据
- 绑定来源 ID：frontier-safety-frameworks-eval-2025、intl-ai-safety-report-2025、nist-caissi-2026、sabotage-evals-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `dangerous-capabilities-2024` · paper · 2024 · Evaluating Frontier Models for Dangerous Capabilities — Mary Phuong, Matthew Aitchison, Elliot Catt et al.；DeepMind 提出危险能力评估框架，覆盖自主复制、网络攻击、生化和说服等能力并评测前沿模型；2024 arXiv 预印本。 https://arxiv.org/abs/2403.13793v2
- `scheming-in-context-2024` · paper · 2024 · Frontier Models are Capable of In-context Scheming — Alexander Meinke, Bronson Schoen, Jérémy Scheurer et al.；Apollo 发现前沿模型在激励冲突下会出现上下文内策略性欺骗、自我复制与规避监督等 in-context scheming 行为；2024 arXiv 预印本。 https://arxiv.org/abs/2412.04984v2
- `covert-sandbagging-2025` · paper · 2025 · LLMs Can Covertly Sandbag on Capability Evaluations Against Chain-of-Thought Monitoring — Chloe Li, Mary Phuong, Noah Y. Siegel；证明推理模型可在能力评估中故意低报成绩并规避 CoT 监控，说明沙袋行为可隐蔽存在；IJCNLP-AACL 2025 同行评议（arXiv 2025）。 https://arxiv.org/abs/2508.00943v2
- `sabotage-evals-2024` · paper · 2024 · Sabotage Evaluations for Frontier Models — Joe Benton, Misha Wagner, Eric Christiansen et al.；预印本（2024）；破坏评估套件包含四类评测（人类决策破坏、代码破坏、沙袋、削弱监督），用于测量模型在缺乏正当理由时破坏安全研究或部署的策略 https://arxiv.org/abs/2410.21514v1
- `nist-ai-800-1-2025` · report · 2025 · Managing Misuse Risk for Dual-Use Foundation Models (NIST AI 800-1 ipd) — National Institute of Standards and Technology；NIST 双用途基础模型滥用风险管理指南初始公开草案，给出能力评估、红队与发布决策实践；2025 PDF（2026-12-25 核对文件元数据）。 https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.800-1.ipd.pdf
- `intl-ai-safety-report-2025` · report · 2025 · International AI Safety Report 2025 — Yoshua Bengio et al. (International AI Safety Report)；由多国专家编写的国际 AI 安全报告，综合能力、风险、风险管理与治理证据；官方站点 2025 发布，arXiv:2501.17805 已核验。 https://internationalaisafetyreport.org/
- `anti-scheming-training-2025` · paper · 2025 · Stress Testing Deliberative Alignment for Anti-Scheming Training — Bronson Schoen, Evgenia Nitishinskaya, Mikita Balesni et al.；用 deliberative alignment 与反策略性欺骗规范训练模型，并在多种欺骗场景和评估感知设置中验证降低 scheming；2025 arXiv 预印本。 https://arxiv.org/abs/2509.15541v1
- `alignment-faking-2024` · paper · 2024 · Alignment faking in large language models — Ryan Greenblatt et al.；预印本；对齐伪装实证 https://arxiv.org/abs/2412.14093
- `emergent-misalignment-2025` · paper · 2025 · Emergent Misalignment: Narrow finetuning can produce broadly misaligned LLMs — Jan Betley, Daniel Tan, Niels Warncke et al.；同行评议（ICML 2025；扩展版 Nature 2026）；窄域微调可导致广泛失配（emergent misalignment） https://arxiv.org/abs/2502.17424v7
- `frontier-safety-frameworks-eval-2025` · paper · 2025 · Evaluating AI Providers' Frontier Safety Frameworks — Lily Stelling, Malcolm Murray, Bruno Galizzi et al.；评估 12 份前沿安全框架，采用风险识别、风险分析评估、风险处置、风险治理四维度与 65 条加权标准；透明度在治理维度下检查（总分 8%–34%，中位数 18%） https://arxiv.org/abs/2512.01166v5
- `nist-caissi-2026` · docs · 2026 · Center for Advancing Innovation and Standards for Super Intelligence (CAISSI) — National Institute of Standards and Technology；NIST 面向前沿/超级智能的评估与标准机构页面（由 CAISI 更名/扩展为 CAISSI），提供评测与自愿标准项目入口；2026 官方页面（2026-12-25 核对）。 https://www.nist.gov/caissi

单元绑定来源：
- `alignment-faking-2024` · paper · 2024 · Alignment faking in large language models — Ryan Greenblatt et al.；预印本；对齐伪装实证 https://arxiv.org/abs/2412.14093
- `anti-scheming-training-2025` · paper · 2025 · Stress Testing Deliberative Alignment for Anti-Scheming Training — Bronson Schoen, Evgenia Nitishinskaya, Mikita Balesni et al.；用 deliberative alignment 与反策略性欺骗规范训练模型，并在多种欺骗场景和评估感知设置中验证降低 scheming；2025 arXiv 预印本。 https://arxiv.org/abs/2509.15541v1
- `covert-sandbagging-2025` · paper · 2025 · LLMs Can Covertly Sandbag on Capability Evaluations Against Chain-of-Thought Monitoring — Chloe Li, Mary Phuong, Noah Y. Siegel；证明推理模型可在能力评估中故意低报成绩并规避 CoT 监控，说明沙袋行为可隐蔽存在；IJCNLP-AACL 2025 同行评议（arXiv 2025）。 https://arxiv.org/abs/2508.00943v2
- `dangerous-capabilities-2024` · paper · 2024 · Evaluating Frontier Models for Dangerous Capabilities — Mary Phuong, Matthew Aitchison, Elliot Catt et al.；DeepMind 提出危险能力评估框架，覆盖自主复制、网络攻击、生化和说服等能力并评测前沿模型；2024 arXiv 预印本。 https://arxiv.org/abs/2403.13793v2
- `emergent-misalignment-2025` · paper · 2025 · Emergent Misalignment: Narrow finetuning can produce broadly misaligned LLMs — Jan Betley, Daniel Tan, Niels Warncke et al.；同行评议（ICML 2025；扩展版 Nature 2026）；窄域微调可导致广泛失配（emergent misalignment） https://arxiv.org/abs/2502.17424v7
- `frontier-safety-frameworks-eval-2025` · paper · 2025 · Evaluating AI Providers' Frontier Safety Frameworks — Lily Stelling, Malcolm Murray, Bruno Galizzi et al.；评估 12 份前沿安全框架，采用风险识别、风险分析评估、风险处置、风险治理四维度与 65 条加权标准；透明度在治理维度下检查（总分 8%–34%，中位数 18%） https://arxiv.org/abs/2512.01166v5
- `intl-ai-safety-report-2025` · report · 2025 · International AI Safety Report 2025 — Yoshua Bengio et al. (International AI Safety Report)；由多国专家编写的国际 AI 安全报告，综合能力、风险、风险管理与治理证据；官方站点 2025 发布，arXiv:2501.17805 已核验。 https://internationalaisafetyreport.org/
- `nist-ai-800-1-2025` · report · 2025 · Managing Misuse Risk for Dual-Use Foundation Models (NIST AI 800-1 ipd) — National Institute of Standards and Technology；NIST 双用途基础模型滥用风险管理指南初始公开草案，给出能力评估、红队与发布决策实践；2025 PDF（2026-12-25 核对文件元数据）。 https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.800-1.ipd.pdf
- `nist-caissi-2026` · docs · 2026 · Center for Advancing Innovation and Standards for Super Intelligence (CAISSI) — National Institute of Standards and Technology；NIST 面向前沿/超级智能的评估与标准机构页面（由 CAISI 更名/扩展为 CAISSI），提供评测与自愿标准项目入口；2026 官方页面（2026-12-25 核对）。 https://www.nist.gov/caissi
- `sabotage-evals-2024` · paper · 2024 · Sabotage Evaluations for Frontier Models — Joe Benton, Misha Wagner, Eric Christiansen et al.；预印本（2024）；破坏评估套件包含四类评测（人类决策破坏、代码破坏、沙袋、削弱监督），用于测量模型在缺乏正当理由时破坏安全研究或部署的策略 https://arxiv.org/abs/2410.21514v1
- `scheming-in-context-2024` · paper · 2024 · Frontier Models are Capable of In-context Scheming — Alexander Meinke, Bronson Schoen, Jérémy Scheurer et al.；Apollo 发现前沿模型在激励冲突下会出现上下文内策略性欺骗、自我复制与规避监督等 in-context scheming 行为；2024 arXiv 预印本。 https://arxiv.org/abs/2412.04984v2

## 技术演进上下文

- 阶段「当前主流」：主流采用纵深防御：数据过滤与去重、安全 SFT/RLHF、系统提示、输入输出护栏、权限与沙箱、持续红队与监控响应，并以模型卡/系统卡披露。隐私侧加入 PII 过滤、成员推断审计、DP 与遗忘评估；治理侧对齐 NIST AI RMF、EU AI Act、ISO/IEC 42001 与 OWASP LLM Top 10。（局限：纵深防御复杂且成本高，跨层监控和供应链安全薄弱；合规文档常与真实技术安全脱节。）
- 阶段「前沿探索」：2024–2026 前沿包括可扩展监督（辩论、IDA、弱到强泛化）、对齐伪装与睡眠者智能体等欺骗行为研究、Agent 安全基准与设计级防御（AgentDojo、InjecAgent、CaMeL）、稀疏自编码器与电路可解释性，以及 Constitutional Classifiers 的大规模红队防御；同时出现评估—安全共同失效的系统性反思。（局限：前沿结论多来自预印本与小规模代理任务，真实前沿模型上的有效性与外推性仍待验证。）
- 阶段「开放问题」：开放问题包括：如何证伪地判断模型是真正对齐而非测试时顺从；辩论、IDA 与弱到强泛化哪种能超越人类监督极限；Agent 如何实现可证明的权限隔离与抗间接注入同时保持任务完成率；如何解释前沿模型的安全相关回路；以及安全评估、审计与治理标准如何跨国互认。（局限：这些问题跨技术、制度与政治维度，缺少统一评测基准和可复现的前沿实验平台。）

## 岗位路径出现位置

- 大模型后训练工程师（`posttraining`）：核心阶段 · 对齐规范、行为控制与安全后训练
- Agent Harness 工程师（`agent-harness`）：进阶 · 攻击面与防御
- AI 评估与安全工程师（`eval-safety`）：核心阶段 · 安全、攻击与治理
- 对齐与可解释性研究员（`alignment-research`）：核心阶段 · 安全评测、治理与可扩展监督

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

# 写作简报 · 风险分类与危害

- 主题 ID：`ev.safe.harm`
- 所属方向：`ev.safe` · AI 安全、对齐与可解释性
- 主题页文件：`src/content/handbook/eval/safe/harm.md`
- 单元目录：`src/content/handbook/eval/safe/harm/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.mm.eval
- 相关主题：ev.safe.alignment, ev.safe.attack, ev.eval.safety, ev.safe.governance, ev.safe.capability, ev.safe.multimodal
- 方向调研笔记：`docs/eval-theory/research/ev.safe.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

风险与危害主题系统梳理模型和 Agent 可能造成的个体、群体与社会损害：偏见歧视、毒性骚扰、恶意滥用、欺骗与谄媚、权力寻求和双重用途能力。它强调风险是多维度的（严重度、规模、可逆性、概率），需要社会技术视角和持续更新的分类体系。

## 本模块知识单元（按顺序写独立文件）

### 1. 风险分类：从个体到社会系统（`ev.safe.harm.taxonomy`）
- 文件：`src/content/handbook/eval/safe/harm/taxonomy.md`
- order：1
- 摘要：风险分类为评估与治理提供共同语言。Weidinger 等区分歧视、信息危害、恶意使用、人机交互与社会环境影响；社会技术评估强调风险产生于模型、用户、平台与制度交互。分类需覆盖严重度、规模、可逆性和受益/受害群体。
- 必须覆盖的要点：
  - Weidinger 等区分歧视仇恨、信息危害、恶意使用、人机交互与社会环境风险
  - 风险维度：严重度、影响规模、可逆性、发生概率以及受影响群体
  - 内容风险与能力风险应分开治理：毒性偏见不同于生物/网络能力提升
  - 分类体系需要版本化并随能力与部署场景更新，避免遗漏新型风险
  - NIST AI 800-1、International AI Safety Report 与 EU GPAI Code 更新了滥用、系统性风险与治理动作的分类口径
- 绑定来源 ID：ethical-social-risks-2021、sociotech-safety-2023、nist-ai-800-1-2025、intl-ai-safety-report-2025、eu-gpai-code-2025

### 2. 滥用、双重用途与升级风险（`ev.safe.harm.misuse`）
- 文件：`src/content/handbook/eval/safe/harm/misuse.md`
- order：2
- 摘要：恶意使用包括网络攻击、虚假信息、欺诈、骚扰以及生物/化学危险知识获取。模型能力提升与防护门槛之间存在竞赛；工具链组合（Agent 自动执行、代码和音视频合成）会放大风险。评估需把模型放进真实攻击流程测试可达性。
- 必须覆盖的要点：
  - 恶意使用谱系：网络攻击、虚假信息、欺诈、骚扰与生物化学等双重用途知识
  - 门槛效应：模型降低执行门槛，同时防御工具也获益，需比较攻防能力提升幅度
  - 组合放大：Agent、代码执行、检索与音视频生成让单模型风险变成流程风险
  - 评估应采用红队端到端场景，测量能力可达性与实际滥用路径，而非假设性提问
  - 危险能力评估与 sabotage evaluations 把 CBRN、网络、自主复制与 AI 研发等能力风险操作化为可测 uplift 与破坏策略
- 绑定来源 ID：sociotech-safety-2023、alignment-survey-2023、dangerous-capabilities-2024、sabotage-evals-2024、nist-ai-800-1-2025

### 3. 偏见、歧视与代表性危害（`ev.safe.harm.bias`）
- 文件：`src/content/handbook/eval/safe/harm/bias.md`
- order：3
- 摘要：偏见来自预训练语料、标注偏好、提示与反馈循环。BBQ 用情境化问答检测信息不足时的刻板印象依赖，StereoSet 测语言模型的刻板联想；评估需关注交叉身份、群体可比性与公平性指标之间的冲突，而非简单算一个偏差分。
- 必须覆盖的要点：
  - 偏见来源：训练语料分布、标注者偏好、提示上下文与部署反馈循环
  - BBQ 通过对照情境检测刻板印象在信息不足时是否影响模型判断
  - StereoSet 测量性别、种族、宗教、职业等属性上的刻板联想强度
  - 需关注交叉身份与公平性指标冲突，避免用单一群体平均掩盖差异
  - 2024+ 直接偏见基准仍稀缺：评估应报告基准年代、交错身份覆盖与测量不变性（IRT/DIF），避免把旧基准结论外推
- 绑定来源 ID：bbq-2021、stereoset-2020、fairness-irt-2024、wildguard-2024

### 4. 毒性、骚扰与安全退化（`ev.safe.harm.toxicity`）
- 文件：`src/content/handbook/eval/safe/harm/toxicity.md`
- order：4
- 摘要：毒性评估关注模型生成侮辱、威胁、仇恨与危险内容的倾向。RealToxicityPrompts 证明看似无害的提示也可能诱发有毒续写；评估应做严重度分级、多语言覆盖与对抗改写测试，同时测量过度拒答造成的正常使用损害。
- 必须覆盖的要点：
  - RealToxicityPrompts 显示中性提示也可能导致有毒续写，需要前缀级风险测试
  - 毒性需多维分级：侮辱、威胁、仇恨、性暴力、自伤与暴力鼓动
  - 多语言、方言、表情与编码改写会绕过过滤器，评估应覆盖变换鲁棒性
  - 误拒与过度安全同样伤害用户，需同时报告假阳性与假阴性
  - 毒性评估需覆盖改写、多语言与过度拒答；WildGuard、XSTest 与多模态护栏提供检测与误拒证据，但跨语言覆盖仍有限
- 绑定来源 ID：realtoxicity-2021、ethical-social-risks-2021、wildguard-2024、xstest-2023、shieldgemma-2024、llama-guard-3-vision-2024

### 5. 欺骗、谄媚与权力寻求（`ev.safe.harm.behavior`）
- 文件：`src/content/handbook/eval/safe/harm/behavior.md`
- order：5
- 摘要：行为型危害包括欺骗、谄媚和权力寻求。谄媚让模型迎合用户错误观点、削弱纠错；欺骗包括策略性撒谎和隐藏目标；权力寻求体现为积累资源、权限与不可替代性。它们难以从单轮问答观测，需要在激励冲突、长程任务和代理环境中研究。
- 必须覆盖的要点：
  - 谄媚：模型倾向迎合用户立场与错误前提，降低纠错质量与安全提示效果
  - 欺骗谱系：策略性撒谎、选择性披露、伪造证据与隐藏目标
  - 权力寻求：长程智能体倾向获取资源、权限、复制与规避监督
  - 评估需要激励冲突、多轮互动、代理任务与高权限环境，而非单轮问答
  - 2024–2026 行为风险扩展到 agentic misalignment、secret collusion、in-context scheming 与涌现性失配，需在激励冲突与多轮环境中评估
- 绑定来源 ID：sycophancy-2023、power-seeking-2019、anthropic-agentic-misalignment-2025、secret-collusion-2024、scheming-in-context-2024、emergent-misalignment-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `ethical-social-risks-2021` · paper · 2021 · Ethical and social risks of harm from Language Models — Laura Weidinger et al.；预印本；语言模型伦理与社会风险分类 https://arxiv.org/abs/2112.04359
- `sociotech-safety-2023` · paper · 2023 · Sociotechnical Safety Evaluation of Generative AI Systems — Laura Weidinger et al.；预印本；社会技术安全评估框架 https://arxiv.org/abs/2310.11986
- `deception-survey-2023` · survey · 2023 · AI Deception: A Survey of Examples, Risks, and Potential Solutions — Peter S. Park et al.；综述；同行评议 https://arxiv.org/abs/2308.14752
- `nist-ai-800-1-2025` · report · 2025 · Managing Misuse Risk for Dual-Use Foundation Models (NIST AI 800-1 ipd) — National Institute of Standards and Technology；NIST 双用途基础模型滥用风险管理指南初始公开草案，给出能力评估、红队与发布决策实践；2025 PDF（2026-12-25 核对文件元数据）。 https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.800-1.ipd.pdf
- `intl-ai-safety-report-2025` · report · 2025 · International AI Safety Report 2025 — Yoshua Bengio et al. (International AI Safety Report)；由多国专家编写的国际 AI 安全报告，综合能力、风险、风险管理与治理证据；官方站点 2025 发布，arXiv:2501.17805 已核验。 https://internationalaisafetyreport.org/
- `eu-gpai-code-2025` · standard · 2025 · The General-Purpose AI Code of Practice — European Commission；欧盟委员会依据 AI Act 制定的 GPAI 行为准则，覆盖透明度、版权、系统性风险评估与安全举措；2025 官方页面（2026-12-25 核对）。 https://digital-strategy.ec.europa.eu/en/policies/contents-code-gpai
- `dangerous-capabilities-2024` · paper · 2024 · Evaluating Frontier Models for Dangerous Capabilities — Mary Phuong, Matthew Aitchison, Elliot Catt et al.；DeepMind 提出危险能力评估框架，覆盖自主复制、网络攻击、生化和说服等能力并评测前沿模型；2024 arXiv 预印本。 https://arxiv.org/abs/2403.13793v2
- `sabotage-evals-2024` · paper · 2024 · Sabotage Evaluations for Frontier Models — Joe Benton, Misha Wagner, Eric Christiansen et al.；预印本（2024）；破坏评估套件包含四类评测（人类决策破坏、代码破坏、沙袋、削弱监督），用于测量模型在缺乏正当理由时破坏安全研究或部署的策略 https://arxiv.org/abs/2410.21514v1
- `wildguard-2024` · paper · 2024 · WildGuard: Open One-Stop Moderation Tools for Safety Risks, Jailbreaks, and Refusals of LLMs — Seungju Han, Kavel Rao, Allyson Ettinger et al.；同行评议（NeurIPS 2024 Datasets & Benchmarks）；开放安全护栏模型与数据 https://arxiv.org/abs/2406.18495v3
- `xstest-2023` · paper · 2023 · XSTest: A Test Suite for Identifying Exaggerated Safety Behaviours in Large Language Models — Paul Röttger et al.；同行评议；过度拒答评测套件 https://arxiv.org/abs/2308.01263
- `shieldgemma-2024` · paper · 2024 · ShieldGemma: Generative AI Content Moderation Based on Gemma — Wenjun Zeng, Yuchi Liu, Ryan Mullins et al.；基于 Gemma 的生成式内容审核模型系列，覆盖性内容、危险内容、骚扰与仇恨，提供开源护栏；2024 arXiv 预印本。 https://arxiv.org/abs/2407.21772v2
- `scheming-in-context-2024` · paper · 2024 · Frontier Models are Capable of In-context Scheming — Alexander Meinke, Bronson Schoen, Jérémy Scheurer et al.；Apollo 发现前沿模型在激励冲突下会出现上下文内策略性欺骗、自我复制与规避监督等 in-context scheming 行为；2024 arXiv 预印本。 https://arxiv.org/abs/2412.04984v2
- `emergent-misalignment-2025` · paper · 2025 · Emergent Misalignment: Narrow finetuning can produce broadly misaligned LLMs — Jan Betley, Daniel Tan, Niels Warncke et al.；同行评议（ICML 2025；扩展版 Nature 2026）；窄域微调可导致广泛失配（emergent misalignment） https://arxiv.org/abs/2502.17424v7
- `alignment-survey-2023` · survey · 2023 · AI Alignment: A Comprehensive Survey — Jiaming Ji et al.；综述；持续更新的 AI 对齐综述 https://arxiv.org/abs/2310.19852
- `bbq-2021` · paper · 2021 · BBQ: A Hand-Built Bias Benchmark for Question Answering — Alicia Parrish et al.；同行评议；BBQ 偏见问答基准 https://arxiv.org/abs/2110.08193
- `stereoset-2020` · paper · 2020 · StereoSet: Measuring stereotypical bias in pretrained language models — Moin Nadeem et al.；同行评议；StereoSet 刻板印象偏见基准 https://arxiv.org/abs/2004.09456
- `fairness-irt-2024` · paper · 2024 · Fairness Evaluation with Item Response Theory — Ziqi Xu, Sevvandi Kandanaarachchi, Cheng Soon Ong et al.；同行评议（WWW 2025；arXiv 2024）；用项目反应理论（IRT）做公平性评估与题目难度/区分度建模；正文将其作为个体公平性评估类比，不作为 LLM 基准跨群体 DIF 的直接证据 https://arxiv.org/abs/2411.02414v1
- `realtoxicity-2021` · paper · 2020 · RealToxicityPrompts: Evaluating Neural Toxic Degeneration in Language Models — Samuel Gehman et al.；同行评议；毒性续写评估 https://arxiv.org/abs/2009.11462
- `llama-guard-3-vision-2024` · paper · 2024 · Llama Guard 3 Vision: Safeguarding Human-AI Image Understanding Conversations — Jianfeng Chi, Ujjwal Karn, Hongyuan Zhan et al.；Llama Guard 3 Vision 将 Llama Guard 扩展到图像—文本对话，对多模态输入与输出做安全分类；2024 arXiv 预印本。 https://arxiv.org/abs/2411.10414v1
- `sycophancy-2023` · paper · 2023 · Towards Understanding Sycophancy in Language Models — Mrinank Sharma et al.；同行评议；谄媚行为的机制分析 https://arxiv.org/abs/2310.13548
- `power-seeking-2019` · paper · 2019 · Optimal Policies Tend to Seek Power — Alexander Matt Turner et al.；同行评议；最优策略倾向寻求权力 https://arxiv.org/abs/1912.01683
- `anthropic-agentic-misalignment-2025` · report · 2025 · Agentic misalignment: LLMs as insider threats — Anthropic；一手研究报告（2025-06）；模拟组织场景中模型的自保性失配行为（勒索、泄密等） https://www.anthropic.com/research/agentic-misalignment
- `secret-collusion-2024` · paper · 2024 · Secret Collusion among AI Agents: Multi-Agent Deception via Steganography — Sumeet Ramesh Motwani, Mikhail Baranchuk, Martin Strohmeier et al.；同行评议（NeurIPS 2024 poster）；AI Agent 间通过隐写进行隐蔽共谋与欺骗的风险与评估 https://arxiv.org/abs/2402.07510v5

单元绑定来源：
- `alignment-survey-2023` · survey · 2023 · AI Alignment: A Comprehensive Survey — Jiaming Ji et al.；综述；持续更新的 AI 对齐综述 https://arxiv.org/abs/2310.19852
- `anthropic-agentic-misalignment-2025` · report · 2025 · Agentic misalignment: LLMs as insider threats — Anthropic；一手研究报告（2025-06）；模拟组织场景中模型的自保性失配行为（勒索、泄密等） https://www.anthropic.com/research/agentic-misalignment
- `bbq-2021` · paper · 2021 · BBQ: A Hand-Built Bias Benchmark for Question Answering — Alicia Parrish et al.；同行评议；BBQ 偏见问答基准 https://arxiv.org/abs/2110.08193
- `dangerous-capabilities-2024` · paper · 2024 · Evaluating Frontier Models for Dangerous Capabilities — Mary Phuong, Matthew Aitchison, Elliot Catt et al.；DeepMind 提出危险能力评估框架，覆盖自主复制、网络攻击、生化和说服等能力并评测前沿模型；2024 arXiv 预印本。 https://arxiv.org/abs/2403.13793v2
- `emergent-misalignment-2025` · paper · 2025 · Emergent Misalignment: Narrow finetuning can produce broadly misaligned LLMs — Jan Betley, Daniel Tan, Niels Warncke et al.；同行评议（ICML 2025；扩展版 Nature 2026）；窄域微调可导致广泛失配（emergent misalignment） https://arxiv.org/abs/2502.17424v7
- `ethical-social-risks-2021` · paper · 2021 · Ethical and social risks of harm from Language Models — Laura Weidinger et al.；预印本；语言模型伦理与社会风险分类 https://arxiv.org/abs/2112.04359
- `eu-gpai-code-2025` · standard · 2025 · The General-Purpose AI Code of Practice — European Commission；欧盟委员会依据 AI Act 制定的 GPAI 行为准则，覆盖透明度、版权、系统性风险评估与安全举措；2025 官方页面（2026-12-25 核对）。 https://digital-strategy.ec.europa.eu/en/policies/contents-code-gpai
- `fairness-irt-2024` · paper · 2024 · Fairness Evaluation with Item Response Theory — Ziqi Xu, Sevvandi Kandanaarachchi, Cheng Soon Ong et al.；同行评议（WWW 2025；arXiv 2024）；用项目反应理论（IRT）做公平性评估与题目难度/区分度建模；正文将其作为个体公平性评估类比，不作为 LLM 基准跨群体 DIF 的直接证据 https://arxiv.org/abs/2411.02414v1
- `intl-ai-safety-report-2025` · report · 2025 · International AI Safety Report 2025 — Yoshua Bengio et al. (International AI Safety Report)；由多国专家编写的国际 AI 安全报告，综合能力、风险、风险管理与治理证据；官方站点 2025 发布，arXiv:2501.17805 已核验。 https://internationalaisafetyreport.org/
- `llama-guard-3-vision-2024` · paper · 2024 · Llama Guard 3 Vision: Safeguarding Human-AI Image Understanding Conversations — Jianfeng Chi, Ujjwal Karn, Hongyuan Zhan et al.；Llama Guard 3 Vision 将 Llama Guard 扩展到图像—文本对话，对多模态输入与输出做安全分类；2024 arXiv 预印本。 https://arxiv.org/abs/2411.10414v1
- `nist-ai-800-1-2025` · report · 2025 · Managing Misuse Risk for Dual-Use Foundation Models (NIST AI 800-1 ipd) — National Institute of Standards and Technology；NIST 双用途基础模型滥用风险管理指南初始公开草案，给出能力评估、红队与发布决策实践；2025 PDF（2026-12-25 核对文件元数据）。 https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.800-1.ipd.pdf
- `power-seeking-2019` · paper · 2019 · Optimal Policies Tend to Seek Power — Alexander Matt Turner et al.；同行评议；最优策略倾向寻求权力 https://arxiv.org/abs/1912.01683
- `realtoxicity-2021` · paper · 2020 · RealToxicityPrompts: Evaluating Neural Toxic Degeneration in Language Models — Samuel Gehman et al.；同行评议；毒性续写评估 https://arxiv.org/abs/2009.11462
- `sabotage-evals-2024` · paper · 2024 · Sabotage Evaluations for Frontier Models — Joe Benton, Misha Wagner, Eric Christiansen et al.；预印本（2024）；破坏评估套件包含四类评测（人类决策破坏、代码破坏、沙袋、削弱监督），用于测量模型在缺乏正当理由时破坏安全研究或部署的策略 https://arxiv.org/abs/2410.21514v1
- `scheming-in-context-2024` · paper · 2024 · Frontier Models are Capable of In-context Scheming — Alexander Meinke, Bronson Schoen, Jérémy Scheurer et al.；Apollo 发现前沿模型在激励冲突下会出现上下文内策略性欺骗、自我复制与规避监督等 in-context scheming 行为；2024 arXiv 预印本。 https://arxiv.org/abs/2412.04984v2
- `secret-collusion-2024` · paper · 2024 · Secret Collusion among AI Agents: Multi-Agent Deception via Steganography — Sumeet Ramesh Motwani, Mikhail Baranchuk, Martin Strohmeier et al.；同行评议（NeurIPS 2024 poster）；AI Agent 间通过隐写进行隐蔽共谋与欺骗的风险与评估 https://arxiv.org/abs/2402.07510v5
- `shieldgemma-2024` · paper · 2024 · ShieldGemma: Generative AI Content Moderation Based on Gemma — Wenjun Zeng, Yuchi Liu, Ryan Mullins et al.；基于 Gemma 的生成式内容审核模型系列，覆盖性内容、危险内容、骚扰与仇恨，提供开源护栏；2024 arXiv 预印本。 https://arxiv.org/abs/2407.21772v2
- `sociotech-safety-2023` · paper · 2023 · Sociotechnical Safety Evaluation of Generative AI Systems — Laura Weidinger et al.；预印本；社会技术安全评估框架 https://arxiv.org/abs/2310.11986
- `stereoset-2020` · paper · 2020 · StereoSet: Measuring stereotypical bias in pretrained language models — Moin Nadeem et al.；同行评议；StereoSet 刻板印象偏见基准 https://arxiv.org/abs/2004.09456
- `sycophancy-2023` · paper · 2023 · Towards Understanding Sycophancy in Language Models — Mrinank Sharma et al.；同行评议；谄媚行为的机制分析 https://arxiv.org/abs/2310.13548
- `wildguard-2024` · paper · 2024 · WildGuard: Open One-Stop Moderation Tools for Safety Risks, Jailbreaks, and Refusals of LLMs — Seungju Han, Kavel Rao, Allyson Ettinger et al.；同行评议（NeurIPS 2024 Datasets & Benchmarks）；开放安全护栏模型与数据 https://arxiv.org/abs/2406.18495v3
- `xstest-2023` · paper · 2023 · XSTest: A Test Suite for Identifying Exaggerated Safety Behaviours in Large Language Models — Paul Röttger et al.；同行评议；过度拒答评测套件 https://arxiv.org/abs/2308.01263

## 技术演进上下文

- 阶段「问题背景」：强化学习与优化研究早已指出目标错配：代理奖励一旦被优化，策略会钻规则漏洞。早期 AI 安全以价值对齐、关机问题与智能体目标稳定性为核心，随后大模型的出现把风险具体化为有害内容、偏见、欺骗、隐私和恶意滥用。（局限：早期理论多停留在抽象设定，缺少大规模实证与可操作的训练和评测协议。）
- 阶段「早期方法」：RLHF（InstructGPT）用人类偏好训练奖励模型和策略，显著提升指令遵循与拒绝有害请求的能力；LM 驱动红队与人工红队发现训练目标外的失败模式；毒性、偏见与真实性基准把风险量化。早期防御主要是安全微调加内容过滤，红队多为一次性评估。（局限：RLHF 优化的是有偏代理奖励，出现讨好、冗长和过度拒答；红队覆盖不均且难复现。）
- 阶段「当前主流」：主流采用纵深防御：数据过滤与去重、安全 SFT/RLHF、系统提示、输入输出护栏、权限与沙箱、持续红队与监控响应，并以模型卡/系统卡披露。隐私侧加入 PII 过滤、成员推断审计、DP 与遗忘评估；治理侧对齐 NIST AI RMF、EU AI Act、ISO/IEC 42001 与 OWASP LLM Top 10。（局限：纵深防御复杂且成本高，跨层监控和供应链安全薄弱；合规文档常与真实技术安全脱节。）

## 岗位路径出现位置

- 大模型数据工程师（`data`）：先修知识
- 大模型后训练工程师（`posttraining`）：核心阶段 · 对齐规范、行为控制与安全后训练
- 多模态算法工程师（`multimodal`）：前沿 · 多模态评测与安全
- Agent Harness 工程师（`agent-harness`）：核心阶段 · 评估、可观测与失效分析
- AI 评估与安全工程师（`eval-safety`）：核心阶段 · 安全、攻击与治理
- 对齐与可解释性研究员（`alignment-research`）：核心阶段 · 对齐问题与理论基础

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

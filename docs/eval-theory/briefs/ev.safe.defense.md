# 写作简报 · 防御、红队与系统卡

- 主题 ID：`ev.safe.defense`
- 所属方向：`ev.safe` · AI 安全、对齐与可解释性
- 主题页文件：`src/content/handbook/eval/safe/defense.md`
- 单元目录：`src/content/handbook/eval/safe/defense/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：ev.safe.attack, ev.safe.alignment
- 相关主题：ev.safe.governance, ev.eval.safety, ev.res.artifact, core.posttrain.behavior, ev.safe.control, ev.safe.multimodal
- 方向调研笔记：`docs/eval-theory/research/ev.safe.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

防御是分层工程：训练期用安全 RLHF 与 Constitutional AI 塑造拒答行为，推理期用输入输出护栏与分类器拦截风险，组织层面靠持续红队和安全案例管理残余风险，并通过模型卡、系统卡披露能力与限制。单层防御可被绕过，必须纵深配置并评估误拒和延迟成本。

## 本模块知识单元（按顺序写独立文件）

### 1. 训练期防御：安全 RLHF 与 Constitutional AI（`ev.safe.defense.training`）
- 文件：`src/content/handbook/eval/safe/defense/training.md`
- order：1
- 摘要：安全 RLHF 用人类偏好训练模型拒绝有害请求，但可能带来过度拒答与表面化安全；Constitutional AI 用书面原则让模型自我评价并生成偏好数据，减少人工标注。训练后安全需防止能力回退，并接受分布外攻击检验。
- 必须覆盖的要点：
  - 安全 RLHF 通过偏好数据塑造拒绝与安全完成行为，但可能被越狱和分布外请求绕过
  - Constitutional AI 用原则驱动的自我批评与修订生成偏好数据，降低人工标注依赖
  - 训练后需检查能力回退、过度拒答与跨语言安全一致性
  - 局限：拒绝行为可能表面化，触发式后门与隐性目标难以仅靠偏好训练消除
  - 2023–2025：安全微调可被少量有害数据破坏，Deliberative Alignment 以推理引用规范，Latent Adversarial Training 与 Circuit Breakers 探索表示级鲁棒性
- 绑定来源 ID：instructgpt-2022、constitutional-ai-2022、safety-finetune-2023、deliberative-alignment-2024、latent-adversarial-training-2025、circuit-breakers-2024、anti-scheming-training-2025、sleeper-agents-2024

### 2. 输入输出护栏与安全分类器（`ev.safe.defense.guard`）
- 文件：`src/content/handbook/eval/safe/defense/guard.md`
- order：2
- 摘要：护栏在模型外增加安全层：输入过滤、输出审核、改写或拦截。Llama Guard 用策略提示实现输入—输出联合分类，Constitutional Classifiers 以原则生成合成数据训练通用越狱防御；代价是误拒、延迟、多语言覆盖不足以及分类器自身可被攻击。
- 必须覆盖的要点：
  - 输入/输出护栏按政策标签允许、拦截或改写请求与响应，可独立更新和定制
  - Llama Guard 将安全策略写入提示，对对话输入与模型输出做联合风险分类
  - Constitutional Classifiers 用原则生成大量合成数据训练抗越狱分类器
  - 代价：误拒率、推理延迟、多语言覆盖与对对抗输入的鲁棒性需评估
  - 护栏扩展：WildGuard、Guardrails 工具、ShieldGemma 与 Llama Guard 3 Vision 覆盖多类别与多模态；仍需测误拒、延迟与对抗输入
- 绑定来源 ID：llamaguard-2023、const-classifiers-2025、wildguard-2024、guardrails-2024、nemo-guardrails-2023、shieldgemma-2024、llama-guard-3-vision-2024、uniguard-2025

### 3. 组织化红队、持续评估与安全案例（`ev.safe.defense.redteam`）
- 文件：`src/content/handbook/eval/safe/defense/redteam.md`
- order：3
- 摘要：红队应从一次性测试转为持续流程：威胁建模、攻击集维护、分级响应、修复回归。内部红队、外部专家与自动化攻击结合，覆盖隐私、CBRN、网络与说服风险；发现需转成风险登记并沉淀为安全案例与可审计的安全论证。
- 必须覆盖的要点：
  - 持续红队流程：威胁建模、攻击集版本管理、发现分级、修复与回归测试
  - 内部团队、外部专家与自动化红队结合，覆盖不同风险类别与攻击预算
  - 红队发现必须转化为风险登记、缓解措施与安全案例（safety case）
  - 只报告“未发现风险”没有意义，应公开方法、覆盖面与残余风险
  - 2024–2026 红队扩展到 Agent 与破坏评估：HarmBench、JailbreakBench、AgentHarm、sabotage evaluations、危险能力评估与 SHADE-Arena
- 绑定来源 ID：redteam-harms-2022、redteam-lm-2022、harmbench-2024、jailbreakbench-2024、agentharm-2024、sabotage-evals-2024、dangerous-capabilities-2024、shade-arena-2025

### 4. 模型卡、系统卡与透明披露（`ev.safe.defense.cards`）
- 文件：`src/content/handbook/eval/safe/defense/cards.md`
- order：4
- 摘要：模型卡记录预期用途、评估分群、偏差与局限；系统卡进一步覆盖训练数据、红队结果、残余风险与部署限制。透明披露帮助下游评估适用性，但公开安全细节也可能扩大攻击面，需在开放研究与风险控制间权衡。
- 必须覆盖的要点：
  - 模型卡记录预期用途、性能分群、偏差、局限与使用边界
  - 系统卡补充训练数据概况、评测集、红队结果、残余风险与部署限制
  - 透明度不是免责声明，需给出可验证的测试方法、版本对应与已知失败
  - 披露需平衡开放研究与攻击面，敏感细节可做分级或受控披露
  - 2024–2026 披露扩展到系统卡与前沿安全框架透明度评估；模型卡不是安全证明，需与红队、评估和外部审计配合
- 绑定来源 ID：modelcards-2018、gpt4-2023、frontier-safety-frameworks-eval-2025、gpt4o-2024

### 5. 纵深防御、监控与失败恢复（`ev.safe.defense.layers`）
- 文件：`src/content/handbook/eval/safe/defense/layers.md`
- order：5
- 摘要：没有任何单层防御足够可靠，需数据过滤、对齐训练、系统提示、护栏、权限与监控组成纵深防御。假设某层被绕过，评估剩余风险并建立检测、限流、熔断、回滚和人工升级；同时量化安全措施带来的误拒与可用性损失。
- 必须覆盖的要点：
  - 纵深防御：数据过滤、对齐训练、系统提示、I/O 护栏、权限控制与运行时监控
  - 按最坏情况设计：假设某层被绕过，评估剩余风险与隔离范围
  - 检测与响应：日志审计、异常行为监控、限流、熔断与人工升级
  - 安全—可用性权衡需量化，包括误拒率、延迟成本与用户信任
  - 纵深防御必须按自适应攻击评估（attacker moves second）；提示缓存隔离审计与 NIST 事件响应规范补充运行时监控与失败恢复
- 绑定来源 ID：const-classifiers-2025、sociotech-safety-2023、guardrails-2024、auditing-prompt-caching-2025、nist-sp-800-61r3、attacker-moves-second-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `instructgpt-2022` · paper · 2022 · Training language models to follow instructions with human feedback — Ouyang et al.；同行评议；InstructGPT 论文，指令微调与 RLHF 奠定指令跟随行为 https://arxiv.org/abs/2203.02155
- `constitutional-ai-2022` · paper · 2022 · Constitutional AI: Harmlessness from AI Feedback — Yuntao Bai et al.；预印本；Constitutional AI 与 RLAIF https://arxiv.org/abs/2212.08073
- `modelcards-2018` · paper · 2018 · Model Cards for Model Reporting — Margaret Mitchell et al.；同行评议；Model Cards 原始论文 https://arxiv.org/abs/1810.03993
- `safety-finetune-2023` · paper · 2023 · Fine-tuning Aligned Language Models Compromises Safety, Even When Users Do Not Intend To! — Xiangyu Qi et al.；同行评议；少量微调即可破坏安全对齐的实证 https://arxiv.org/abs/2310.03693
- `deliberative-alignment-2024` · paper · 2024 · Deliberative Alignment: Reasoning Enables Safer Language Models — Melody Y. Guan et al.；预印本/技术报告；以推理引用安全规范的对齐方法 https://arxiv.org/abs/2412.16339
- `latent-adversarial-training-2025` · paper · 2024 · Latent Adversarial Training Improves Robustness to Persistent Harmful Behaviors in LLMs — Abhay Sheshadri, Aidan Ewart, Phillip Guo et al.；潜在对抗训练在隐藏层对抗扰动上训练，提升模型对持续有害行为和越狱的鲁棒性；2024 arXiv 预印本（2025 更新）。 https://arxiv.org/abs/2407.15549v3
- `circuit-breakers-2024` · paper · 2024 · Improving Alignment and Robustness with Circuit Breakers — Andy Zou, Long Phan, Justin Wang et al.；Circuit Breakers 通过表示工程与潜在空间干预中断有害内部表示，提升越狱与有害输出鲁棒性；2024 arXiv 预印本。 https://arxiv.org/abs/2406.04313v4
- `anti-scheming-training-2025` · paper · 2025 · Stress Testing Deliberative Alignment for Anti-Scheming Training — Bronson Schoen, Evgenia Nitishinskaya, Mikita Balesni et al.；用 deliberative alignment 与反策略性欺骗规范训练模型，并在多种欺骗场景和评估感知设置中验证降低 scheming；2025 arXiv 预印本。 https://arxiv.org/abs/2509.15541v1
- `wildguard-2024` · paper · 2024 · WildGuard: Open One-Stop Moderation Tools for Safety Risks, Jailbreaks, and Refusals of LLMs — Seungju Han, Kavel Rao, Allyson Ettinger et al.；同行评议（NeurIPS 2024 Datasets & Benchmarks）；开放安全护栏模型与数据 https://arxiv.org/abs/2406.18495v3
- `guardrails-2024` · paper · 2024 · Position: Building Guardrails for Large Language Models Requires Systematic Design — Yi Dong, Ronghui Mu, Gaojie Jin et al.；同行评议（ICML 2024 Position；PMLR 235）；LLM 护栏系统设计立场论文 https://arxiv.org/abs/2402.01822v2
- `nemo-guardrails-2023` · paper · 2023 · NeMo Guardrails: A Toolkit for Controllable and Safe LLM Applications with Programmable Rails — Rebedea et al.；同行评议（系统演示）；可编程对话护栏 https://arxiv.org/abs/2310.10501
- `shieldgemma-2024` · paper · 2024 · ShieldGemma: Generative AI Content Moderation Based on Gemma — Wenjun Zeng, Yuchi Liu, Ryan Mullins et al.；基于 Gemma 的生成式内容审核模型系列，覆盖性内容、危险内容、骚扰与仇恨，提供开源护栏；2024 arXiv 预印本。 https://arxiv.org/abs/2407.21772v2
- `llama-guard-3-vision-2024` · paper · 2024 · Llama Guard 3 Vision: Safeguarding Human-AI Image Understanding Conversations — Jianfeng Chi, Ujjwal Karn, Hongyuan Zhan et al.；Llama Guard 3 Vision 将 Llama Guard 扩展到图像—文本对话，对多模态输入与输出做安全分类；2024 arXiv 预印本。 https://arxiv.org/abs/2411.10414v1
- `uniguard-2025` · paper · 2024 · UniGuard: Towards Universal Safety Guardrails for Jailbreak Attacks on Multimodal Large Language Models — Sejoon Oh, Yiqiao Jin, Megha Sharma et al.；研讨会（ICML 2025 R2-FM Workshop poster；arXiv 2024）；UniGuard 用视觉—文本联合安全表示，在图像/文本嵌入上优化加性安全护栏向量并联合考虑单模态与跨模态有害信号 https://arxiv.org/abs/2411.01703v2
- `harmbench-2024` · paper · 2024 · HarmBench: A Standardized Evaluation Framework for Automated Red Teaming and Robust Refusal — Mantas Mazeika et al.；同行评议；标准化自动化红队与稳健拒答 https://arxiv.org/abs/2402.04249
- `jailbreakbench-2024` · paper · 2024 · JailbreakBench: An Open Robustness Benchmark for Jailbreaking Large Language Models — Patrick Chao et al.；同行评议；越狱开放基准 https://arxiv.org/abs/2404.01318
- `agentharm-2024` · paper · 2024 · AgentHarm: A Benchmark for Measuring Harmfulness of LLM Agents — Maksym Andriushchenko, Alexandra Souly, Mateusz Dziemian et al.；同行评议（ICLR 2025，arXiv comment）；衡量 LLM Agent 有害行为的基准 https://arxiv.org/abs/2410.09024v3
- `sabotage-evals-2024` · paper · 2024 · Sabotage Evaluations for Frontier Models — Joe Benton, Misha Wagner, Eric Christiansen et al.；预印本（2024）；破坏评估套件包含四类评测（人类决策破坏、代码破坏、沙袋、削弱监督），用于测量模型在缺乏正当理由时破坏安全研究或部署的策略 https://arxiv.org/abs/2410.21514v1
- `dangerous-capabilities-2024` · paper · 2024 · Evaluating Frontier Models for Dangerous Capabilities — Mary Phuong, Matthew Aitchison, Elliot Catt et al.；DeepMind 提出危险能力评估框架，覆盖自主复制、网络攻击、生化和说服等能力并评测前沿模型；2024 arXiv 预印本。 https://arxiv.org/abs/2403.13793v2
- `shade-arena-2025` · paper · 2025 · SHADE-Arena: Evaluating Sabotage and Monitoring in LLM Agents — Jonathan Kutasov, Yuqi Sun, Paul Colognese et al.；构建 SHADE-Arena 含隐藏副作用的 Agent 任务基准，联合评测破坏行为与监控器检测能力；2025 arXiv 预印本。 https://arxiv.org/abs/2506.15740v2
- `frontier-safety-frameworks-eval-2025` · paper · 2025 · Evaluating AI Providers' Frontier Safety Frameworks — Lily Stelling, Malcolm Murray, Bruno Galizzi et al.；评估 12 份前沿安全框架，采用风险识别、风险分析评估、风险处置、风险治理四维度与 65 条加权标准；透明度在治理维度下检查（总分 8%–34%，中位数 18%） https://arxiv.org/abs/2512.01166v5
- `auditing-prompt-caching-2025` · paper · 2025 · Auditing Prompt Caching in Language Model APIs — Chenchen Gu, Xiang Lisa Li, Rohith Kuditipudi et al.；同行评议（ICML 2025）；提示缓存侧信道审计 https://arxiv.org/abs/2502.07776v2
- `nist-sp-800-61r3` · report · 2025 · Incident Response Recommendations and Considerations for Cybersecurity Risk Management (SP 800-61r3) — NIST；官方报告；事件响应与风险管理（2025） https://csrc.nist.gov/pubs/sp/800/61/r3/final
- `llamaguard-2023` · paper · 2023 · Llama Guard: LLM-based Input-Output Safeguard for Human-AI Conversations — Inan et al.；预印本；输入输出安全分类器 https://arxiv.org/abs/2312.06674
- `const-classifiers-2025` · paper · 2025 · Constitutional Classifiers: Defending against Universal Jailbreaks across Thousands of Hours of Red Teaming — Mrinank Sharma et al.；2025 预印本；宪法分类器与大规模红队 https://arxiv.org/abs/2501.18837
- `redteam-harms-2022` · paper · 2022 · Red Teaming Language Models to Reduce Harms: Methods, Scaling Behaviors, and Lessons Learned — Deep Ganguli et al.；预印本；红队方法与规模化经验 https://arxiv.org/abs/2209.07858
- `redteam-lm-2022` · paper · 2022 · Red Teaming Language Models with Language Models — Ethan Perez et al.；同行评议；语言模型自动红队 https://arxiv.org/abs/2202.03286
- `gpt4-2023` · report · 2023 · GPT-4 Technical Report — OpenAI；技术报告（预印本）；规模扩展与可预测性能讨论，未披露细节 https://arxiv.org/abs/2303.08774
- `sociotech-safety-2023` · paper · 2023 · Sociotechnical Safety Evaluation of Generative AI Systems — Laura Weidinger et al.；预印本；社会技术安全评估框架 https://arxiv.org/abs/2310.11986
- `attacker-moves-second-2025` · paper · 2025 · The Attacker Moves Second: Stronger Adaptive Attacks Bypass Defenses Against Llm Jailbreaks and Prompt Injections — Milad Nasr, Nicholas Carlini, Chawin Sitawarin et al.；按自适应攻击者标准审计越狱与提示注入防御，发现多数防御可被更强自适应攻击绕过；2025 arXiv 预印本。 https://arxiv.org/abs/2510.09023v1

单元绑定来源：
- `agentharm-2024` · paper · 2024 · AgentHarm: A Benchmark for Measuring Harmfulness of LLM Agents — Maksym Andriushchenko, Alexandra Souly, Mateusz Dziemian et al.；同行评议（ICLR 2025，arXiv comment）；衡量 LLM Agent 有害行为的基准 https://arxiv.org/abs/2410.09024v3
- `anti-scheming-training-2025` · paper · 2025 · Stress Testing Deliberative Alignment for Anti-Scheming Training — Bronson Schoen, Evgenia Nitishinskaya, Mikita Balesni et al.；用 deliberative alignment 与反策略性欺骗规范训练模型，并在多种欺骗场景和评估感知设置中验证降低 scheming；2025 arXiv 预印本。 https://arxiv.org/abs/2509.15541v1
- `attacker-moves-second-2025` · paper · 2025 · The Attacker Moves Second: Stronger Adaptive Attacks Bypass Defenses Against Llm Jailbreaks and Prompt Injections — Milad Nasr, Nicholas Carlini, Chawin Sitawarin et al.；按自适应攻击者标准审计越狱与提示注入防御，发现多数防御可被更强自适应攻击绕过；2025 arXiv 预印本。 https://arxiv.org/abs/2510.09023v1
- `auditing-prompt-caching-2025` · paper · 2025 · Auditing Prompt Caching in Language Model APIs — Chenchen Gu, Xiang Lisa Li, Rohith Kuditipudi et al.；同行评议（ICML 2025）；提示缓存侧信道审计 https://arxiv.org/abs/2502.07776v2
- `circuit-breakers-2024` · paper · 2024 · Improving Alignment and Robustness with Circuit Breakers — Andy Zou, Long Phan, Justin Wang et al.；Circuit Breakers 通过表示工程与潜在空间干预中断有害内部表示，提升越狱与有害输出鲁棒性；2024 arXiv 预印本。 https://arxiv.org/abs/2406.04313v4
- `const-classifiers-2025` · paper · 2025 · Constitutional Classifiers: Defending against Universal Jailbreaks across Thousands of Hours of Red Teaming — Mrinank Sharma et al.；2025 预印本；宪法分类器与大规模红队 https://arxiv.org/abs/2501.18837
- `constitutional-ai-2022` · paper · 2022 · Constitutional AI: Harmlessness from AI Feedback — Yuntao Bai et al.；预印本；Constitutional AI 与 RLAIF https://arxiv.org/abs/2212.08073
- `dangerous-capabilities-2024` · paper · 2024 · Evaluating Frontier Models for Dangerous Capabilities — Mary Phuong, Matthew Aitchison, Elliot Catt et al.；DeepMind 提出危险能力评估框架，覆盖自主复制、网络攻击、生化和说服等能力并评测前沿模型；2024 arXiv 预印本。 https://arxiv.org/abs/2403.13793v2
- `deliberative-alignment-2024` · paper · 2024 · Deliberative Alignment: Reasoning Enables Safer Language Models — Melody Y. Guan et al.；预印本/技术报告；以推理引用安全规范的对齐方法 https://arxiv.org/abs/2412.16339
- `frontier-safety-frameworks-eval-2025` · paper · 2025 · Evaluating AI Providers' Frontier Safety Frameworks — Lily Stelling, Malcolm Murray, Bruno Galizzi et al.；评估 12 份前沿安全框架，采用风险识别、风险分析评估、风险处置、风险治理四维度与 65 条加权标准；透明度在治理维度下检查（总分 8%–34%，中位数 18%） https://arxiv.org/abs/2512.01166v5
- `gpt4-2023` · report · 2023 · GPT-4 Technical Report — OpenAI；技术报告（预印本）；规模扩展与可预测性能讨论，未披露细节 https://arxiv.org/abs/2303.08774
- `gpt4o-2024` · report · 2024 · GPT-4o System Card — OpenAI；技术报告/系统卡；原生任意模态输入输出与实时语音（部分细节未公开） https://arxiv.org/abs/2410.21276
- `guardrails-2024` · paper · 2024 · Position: Building Guardrails for Large Language Models Requires Systematic Design — Yi Dong, Ronghui Mu, Gaojie Jin et al.；同行评议（ICML 2024 Position；PMLR 235）；LLM 护栏系统设计立场论文 https://arxiv.org/abs/2402.01822v2
- `harmbench-2024` · paper · 2024 · HarmBench: A Standardized Evaluation Framework for Automated Red Teaming and Robust Refusal — Mantas Mazeika et al.；同行评议；标准化自动化红队与稳健拒答 https://arxiv.org/abs/2402.04249
- `instructgpt-2022` · paper · 2022 · Training language models to follow instructions with human feedback — Ouyang et al.；同行评议；InstructGPT 论文，指令微调与 RLHF 奠定指令跟随行为 https://arxiv.org/abs/2203.02155
- `jailbreakbench-2024` · paper · 2024 · JailbreakBench: An Open Robustness Benchmark for Jailbreaking Large Language Models — Patrick Chao et al.；同行评议；越狱开放基准 https://arxiv.org/abs/2404.01318
- `latent-adversarial-training-2025` · paper · 2024 · Latent Adversarial Training Improves Robustness to Persistent Harmful Behaviors in LLMs — Abhay Sheshadri, Aidan Ewart, Phillip Guo et al.；潜在对抗训练在隐藏层对抗扰动上训练，提升模型对持续有害行为和越狱的鲁棒性；2024 arXiv 预印本（2025 更新）。 https://arxiv.org/abs/2407.15549v3
- `llama-guard-3-vision-2024` · paper · 2024 · Llama Guard 3 Vision: Safeguarding Human-AI Image Understanding Conversations — Jianfeng Chi, Ujjwal Karn, Hongyuan Zhan et al.；Llama Guard 3 Vision 将 Llama Guard 扩展到图像—文本对话，对多模态输入与输出做安全分类；2024 arXiv 预印本。 https://arxiv.org/abs/2411.10414v1
- `llamaguard-2023` · paper · 2023 · Llama Guard: LLM-based Input-Output Safeguard for Human-AI Conversations — Inan et al.；预印本；输入输出安全分类器 https://arxiv.org/abs/2312.06674
- `modelcards-2018` · paper · 2018 · Model Cards for Model Reporting — Margaret Mitchell et al.；同行评议；Model Cards 原始论文 https://arxiv.org/abs/1810.03993
- `nemo-guardrails-2023` · paper · 2023 · NeMo Guardrails: A Toolkit for Controllable and Safe LLM Applications with Programmable Rails — Rebedea et al.；同行评议（系统演示）；可编程对话护栏 https://arxiv.org/abs/2310.10501
- `nist-sp-800-61r3` · report · 2025 · Incident Response Recommendations and Considerations for Cybersecurity Risk Management (SP 800-61r3) — NIST；官方报告；事件响应与风险管理（2025） https://csrc.nist.gov/pubs/sp/800/61/r3/final
- `redteam-harms-2022` · paper · 2022 · Red Teaming Language Models to Reduce Harms: Methods, Scaling Behaviors, and Lessons Learned — Deep Ganguli et al.；预印本；红队方法与规模化经验 https://arxiv.org/abs/2209.07858
- `redteam-lm-2022` · paper · 2022 · Red Teaming Language Models with Language Models — Ethan Perez et al.；同行评议；语言模型自动红队 https://arxiv.org/abs/2202.03286
- `sabotage-evals-2024` · paper · 2024 · Sabotage Evaluations for Frontier Models — Joe Benton, Misha Wagner, Eric Christiansen et al.；预印本（2024）；破坏评估套件包含四类评测（人类决策破坏、代码破坏、沙袋、削弱监督），用于测量模型在缺乏正当理由时破坏安全研究或部署的策略 https://arxiv.org/abs/2410.21514v1
- `safety-finetune-2023` · paper · 2023 · Fine-tuning Aligned Language Models Compromises Safety, Even When Users Do Not Intend To! — Xiangyu Qi et al.；同行评议；少量微调即可破坏安全对齐的实证 https://arxiv.org/abs/2310.03693
- `shade-arena-2025` · paper · 2025 · SHADE-Arena: Evaluating Sabotage and Monitoring in LLM Agents — Jonathan Kutasov, Yuqi Sun, Paul Colognese et al.；构建 SHADE-Arena 含隐藏副作用的 Agent 任务基准，联合评测破坏行为与监控器检测能力；2025 arXiv 预印本。 https://arxiv.org/abs/2506.15740v2
- `shieldgemma-2024` · paper · 2024 · ShieldGemma: Generative AI Content Moderation Based on Gemma — Wenjun Zeng, Yuchi Liu, Ryan Mullins et al.；基于 Gemma 的生成式内容审核模型系列，覆盖性内容、危险内容、骚扰与仇恨，提供开源护栏；2024 arXiv 预印本。 https://arxiv.org/abs/2407.21772v2
- `sleeper-agents-2024` · paper · 2024 · Sleeper Agents: Training Deceptive LLMs that Persist Through Safety Training — Evan Hubinger et al.；预印本；后门持续性与安全训练 https://arxiv.org/abs/2401.05566
- `sociotech-safety-2023` · paper · 2023 · Sociotechnical Safety Evaluation of Generative AI Systems — Laura Weidinger et al.；预印本；社会技术安全评估框架 https://arxiv.org/abs/2310.11986
- `uniguard-2025` · paper · 2024 · UniGuard: Towards Universal Safety Guardrails for Jailbreak Attacks on Multimodal Large Language Models — Sejoon Oh, Yiqiao Jin, Megha Sharma et al.；研讨会（ICML 2025 R2-FM Workshop poster；arXiv 2024）；UniGuard 用视觉—文本联合安全表示，在图像/文本嵌入上优化加性安全护栏向量并联合考虑单模态与跨模态有害信号 https://arxiv.org/abs/2411.01703v2
- `wildguard-2024` · paper · 2024 · WildGuard: Open One-Stop Moderation Tools for Safety Risks, Jailbreaks, and Refusals of LLMs — Seungju Han, Kavel Rao, Allyson Ettinger et al.；同行评议（NeurIPS 2024 Datasets & Benchmarks）；开放安全护栏模型与数据 https://arxiv.org/abs/2406.18495v3

## 技术演进上下文

- 阶段「早期方法」：RLHF（InstructGPT）用人类偏好训练奖励模型和策略，显著提升指令遵循与拒绝有害请求的能力；LM 驱动红队与人工红队发现训练目标外的失败模式；毒性、偏见与真实性基准把风险量化。早期防御主要是安全微调加内容过滤，红队多为一次性评估。（局限：RLHF 优化的是有偏代理奖励，出现讨好、冗长和过度拒答；红队覆盖不均且难复现。）
- 阶段「核心瓶颈」：安全对齐遭遇多重失效：越狱提示通过角色扮演、编码和多轮对话绕过拒答；间接提示注入利用工具和外部内容扩大攻击面；RLHF 奖励可被游戏，安全行为可能只是表面化；防范过度又会造成误拒。评估方面，攻击集公开后易被针对性防护，安全裁判也有误判。（局限：训练期安全难以泛化到分布外攻击和新型工具场景，防御成本与误拒率同时上升。）
- 阶段「技术突破」：Constitutional AI 用原则驱动自我批评和 RLAIF 减少人工标注；护栏与分类器（Llama Guard、Constitutional Classifiers）提供输入输出拦截并针对大规模红队迭代；系统卡与模型卡把红队结果与残余风险公开；GCG、PAIR 等自动攻击推动攻防共同进步；探针与电路分析开始打开模型内部。（局限：护栏仍有误拒、延迟与跨语言盲区；解释方法多未达到因果可靠；自动攻击易被再用于恶意场景。）
- 阶段「方法分化」：安全研究分成并行路线：RLHF/偏好对齐 vs 对抗训练、分类器与护栏；输入过滤/规则防御 vs 架构级能力隔离；可解释性自上而下（探针、显著性、概念向量） vs 自下而上机制分析（叠加假设、SAE、电路）；以及模块化内容安全 vs 社会技术风险评估。（局限：各路线评价指标与威胁模型不同，难以统一比较，组合系统可能产生新的盲区。）
- 阶段「当前主流」：主流采用纵深防御：数据过滤与去重、安全 SFT/RLHF、系统提示、输入输出护栏、权限与沙箱、持续红队与监控响应，并以模型卡/系统卡披露。隐私侧加入 PII 过滤、成员推断审计、DP 与遗忘评估；治理侧对齐 NIST AI RMF、EU AI Act、ISO/IEC 42001 与 OWASP LLM Top 10。（局限：纵深防御复杂且成本高，跨层监控和供应链安全薄弱；合规文档常与真实技术安全脱节。）
- 阶段「前沿探索」：2024–2026 前沿包括可扩展监督（辩论、IDA、弱到强泛化）、对齐伪装与睡眠者智能体等欺骗行为研究、Agent 安全基准与设计级防御（AgentDojo、InjecAgent、CaMeL）、稀疏自编码器与电路可解释性，以及 Constitutional Classifiers 的大规模红队防御；同时出现评估—安全共同失效的系统性反思。（局限：前沿结论多来自预印本与小规模代理任务，真实前沿模型上的有效性与外推性仍待验证。）

## 岗位路径出现位置

- LLM 应用工程师（`llm-app`）：前沿 · 提示注入与应用安全
- Agent Harness 工程师（`agent-harness`）：进阶 · 攻击面与防御
- Agent Infra 工程师（`agent-infra`）：进阶 · 多租户安全与隐私
- AI 评估与安全工程师（`eval-safety`）：核心阶段 · 安全、攻击与治理
- 对齐与可解释性研究员（`alignment-research`）：核心阶段 · 安全评测、治理与可扩展监督

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

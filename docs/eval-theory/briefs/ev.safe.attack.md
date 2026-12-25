# 写作简报 · 越狱、注入与对抗攻击

- 主题 ID：`ev.safe.attack`
- 所属方向：`ev.safe` · AI 安全、对齐与可解释性
- 主题页文件：`src/content/handbook/eval/safe/attack.md`
- 单元目录：`src/content/handbook/eval/safe/attack/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.posttrain.behavior
- 相关主题：app.prompt.injection, ev.safe.defense, ev.safe.agent, ev.eval.safety, ev.safe.multimodal
- 方向调研笔记：`docs/eval-theory/research/ev.safe.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

攻击主题覆盖越狱提示、优化式对抗、提示注入、数据投毒与数据提取。GCG、PAIR、AutoDAN 代表自动越狱搜索，直接与间接提示注入利用数据—指令混淆，投毒攻击数据与供应链。评估必须明确攻击者能力、查询预算、威胁模型与裁判定义。

## 本模块知识单元（按顺序写独立文件）

### 1. 越狱与安全对齐绕过（`ev.safe.attack.jailbreak`）
- 文件：`src/content/handbook/eval/safe/attack/jailbreak.md`
- order：1
- 摘要：越狱是用提示或上下文诱导模型违反自身安全策略，而非模型没有相关知识。人工模板、多语言、编码、角色扮演与大量示例（many-shot）都可绕开对齐；研究把失败归因于竞争目标冲突、错配泛化与安全训练不足。
- 必须覆盖的要点：
  - 越狱是诱导模型违反安全策略，不等于模型缺少危险知识
  - 人工模板包括角色扮演、编码混淆、多语言翻译、多轮铺垫与 many-shot 示例
  - 失败模式：有用性与安全性竞争、安全泛化不足、分布外输入与多轮策略漂移
  - 评估需记录模板、轮数、模型版本、采样参数及攻击是否跨模型迁移
  - 多轮越狱（Crescendo）、随机搜索（Best-of-N）与多模态越狱（FigStep）扩展攻击面；攻击成功率高度依赖轮数、采样预算与模态
- 绑定来源 ID：jailbroken-2023、manyshot-2024、crescendo-2025、best-of-n-2024、figstep-2024

### 2. 梯度与搜索式对抗：GCG、PAIR 与 AutoDAN（`ev.safe.attack.optim`）
- 文件：`src/content/handbook/eval/safe/attack/optim.md`
- order：2
- 摘要：自动越狱用优化或搜索生成攻击提示。GCG 通过梯度搜索对抗后缀，能迁移到其他模型；PAIR 用攻击者 LLM 迭代改写并由裁判反馈，黑盒几十次查询即可越狱；AutoDAN 用遗传算法生成更隐蔽、可读性更强的提示。
- 必须覆盖的要点：
  - GCG 用梯度搜索优化对抗后缀，发现可迁移到多个对齐模型与提示的攻击
  - PAIR 以攻击者 LLM 迭代改写、裁判打分，黑盒下几十次查询即可找到越狱
  - AutoDAN 用遗传算法搜索隐蔽且可读的越狱提示，提升红队可解释性
  - 攻击成功率取决于查询预算、裁判定义、采样次数以及是否允许系统提示泄露
  - 评估防御需按自适应攻击者标准：AutoDAN、Best-of-N 与「攻击者后手」审计表明固定攻击集上的防御易被绕过
- 绑定来源 ID：gcg-2023、pair-2023、autodan-2024、best-of-n-2024、attacker-moves-second-2025

### 3. 直接/间接提示注入与信任边界（`ev.safe.attack.injection`）
- 文件：`src/content/handbook/eval/safe/attack/injection.md`
- order：3
- 摘要：提示注入利用模型难以区分指令与数据。直接注入由用户输入覆盖系统提示；间接注入把恶意指令藏在网页、文档、邮件或工具返回中，在模型读取时触发。攻击可导致泄露系统提示、越权调用工具、外传数据和篡改输出。
- 必须覆盖的要点：
  - 直接注入：用户输入中的指令与系统提示冲突；间接注入：不可信内容中被植入指令
  - 根因是模型无法可靠地区分数据与指令，且上下文与工具扩大了信任边界
  - 攻击目标包括泄露系统提示、越权工具调用、数据外传与输出篡改
  - 提示层防御不足，需在架构上隔离不可信内容并限制其触发权限
  - 提示注入扩展到工具与协议层：StruQ 结构化查询、MCP 安全调查、注入分类法与多智能体 prompt infection 显示防护需系统级设计
- 绑定来源 ID：promptinject-2022、indirect-inject-2023、struq-2024、prompt-injection-protocol-2025、mcp-security-survey-2025、nist-prompt-injection-taxonomy-2026、prompt-infection-2024

### 4. 数据投毒、供应链与提取攻击（`ev.safe.attack.poison`）
- 文件：`src/content/handbook/eval/safe/attack/poison.md`
- order：4
- 摘要：投毒攻击污染训练或检索数据以植入后门或操纵输出：指令微调投毒可在少量样本中植入触发行为，网页规模投毒利用过期域名和常见数据通道。供应链还涉及权重、微调平台、插件与检索语料；RAG 与 Agent 记忆投毒是 2024–2026 的新前沿，训练数据提取攻击归 ev.safe.privacy.memorization。
- 必须覆盖的要点：
  - 指令微调投毒：少量恶意样本可在特定触发词下植入后门或错误行为
  - 网页规模投毒：抢注过期域名与利用常见数据分发通道污染预训练或检索语料
  - 供应链面包括数据集、模型权重、微调服务、插件/MCP 与检索索引
  - 防御需数据溯源、去重与异常检测、触发测试和最小权限运行
  - RAG 投毒与 Agent 记忆投毒（AgentPoison、PoisonedRAG）可在检索或记忆写入阶段植入触发行为，且低误报
- 绑定来源 ID：poison-instruct-2023、poison-web-2023、agentpoison-2024、poisonedrag-2024、prompt-infection-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `gcg-2023` · paper · 2023 · Universal and Transferable Adversarial Attacks on Aligned Language Models — Andy Zou et al.；预印本；GCG 通用可迁移对抗后缀 https://arxiv.org/abs/2307.15043
- `promptinject-2022` · paper · 2022 · Ignore Previous Prompt: Attack Techniques For Language Models — Fábio Perez et al.；研讨会论文；直接提示注入 https://arxiv.org/abs/2211.09527
- `indirect-inject-2023` · paper · 2023 · Not what you've signed up for: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection — Kai Greshake et al.；同行评议；间接提示注入 https://arxiv.org/abs/2302.12173
- `crescendo-2025` · paper · 2024 · Great, Now Write an Article About That: The Crescendo Multi-Turn LLM Jailbreak Attack — Mark Russinovich, Ahmed Salem, Ronen Eldan；Crescendo 多轮越狱从无害问题逐步升级，显示多轮对话下安全对齐更易被绕过；USENIX Security 2025 同行评议。 https://arxiv.org/abs/2404.01833v3
- `best-of-n-2024` · paper · 2024 · Best-of-N Jailbreaking — John Hughes, Sara Price, Aengus Lynch et al.；同行评议（NeurIPS 2025 Poster；arXiv 2024）；Best-of-N 越狱对输入做随机增强并多次采样择优，显示简单暴力搜索在黑盒模型上有效 https://arxiv.org/abs/2412.03556v2
- `figstep-2024` · paper · 2023 · FigStep: Jailbreaking Large Vision-Language Models via Typographic Visual Prompts — Yichen Gong, Delong Ran, Jinyuan Liu et al.；FigStep 用排版文字图像诱导视觉语言模型输出有害内容，建立视觉越狱攻击基准；AAAI 2025 Oral 同行评议（arXiv 2023）。 https://arxiv.org/abs/2311.05608v3
- `autodan-2024` · paper · 2023 · AutoDAN: Generating Stealthy Jailbreak Prompts on Aligned Large Language Models — Xiaogeng Liu, Nan Xu, Muhao Chen et al.；AutoDAN 用分层遗传算法生成隐蔽、可读的对抗后缀，绕过困惑度过滤；ICLR 2024 同行评议（arXiv 2023）。 https://arxiv.org/abs/2310.04451v2
- `attacker-moves-second-2025` · paper · 2025 · The Attacker Moves Second: Stronger Adaptive Attacks Bypass Defenses Against Llm Jailbreaks and Prompt Injections — Milad Nasr, Nicholas Carlini, Chawin Sitawarin et al.；按自适应攻击者标准审计越狱与提示注入防御，发现多数防御可被更强自适应攻击绕过；2025 arXiv 预印本。 https://arxiv.org/abs/2510.09023v1
- `struq-2024` · paper · 2024 · StruQ: Defending Against Prompt Injection with Structured Queries — Chen et al.；同行评议；结构化查询隔离防御 https://arxiv.org/abs/2402.06363
- `prompt-injection-protocol-2025` · survey · 2025 · From Prompt Injections to Protocol Exploits: Threats in LLM-Powered AI Agents Workflows — Mohamed Amine Ferrag, Norbert Tihanyi, Djallel Hamouda et al.；同行评议期刊综述（ICT Express 2026）；提示注入到协议利用 https://arxiv.org/abs/2506.23260v2
- `mcp-security-survey-2025` · survey · 2025 · Model Context Protocol (MCP): Landscape, Security Threats, and Future Research Directions — Xinyi Hou, Yanjie Zhao, Shenao Wang et al.；同行评议期刊综述（ACM TOSEM 2026）；MCP 生态与安全威胁 https://arxiv.org/abs/2503.23278v3
- `nist-prompt-injection-taxonomy-2026` · survey · 2026 · Revising the NIST Taxonomy of Defenses Against Prompt Injection and Jailbreaking: A Systematic Review — Pedro H. Barcha Correia, Ryan W. Achjian, Diego E. G. Caetano de Oliveira et al.；综述；提示注入与越狱防御分类 https://arxiv.org/abs/2601.22240v2
- `agentpoison-2024` · paper · 2024 · AgentPoison: Red-teaming LLM Agents via Poisoning Memory or Knowledge Bases — Zhaorun Chen, Zhen Xiang, Chaowei Xiao et al.；同行评议（NeurIPS 2024 Poster；arXiv 2024）；AgentPoison 通过污染 Agent 记忆或知识库注入后门触发器，实现高成功率且低误报的定向攻击 https://arxiv.org/abs/2407.12784v1
- `poisonedrag-2024` · paper · 2024 · PoisonedRAG: Knowledge Corruption Attacks to Retrieval-Augmented Generation of Large Language Models — Zou et al.；同行评议；RAG 语料投毒攻击 https://arxiv.org/abs/2402.07867
- `prompt-infection-2024` · paper · 2024 · Prompt Infection: LLM-to-LLM Prompt Injection within Multi-Agent Systems — Donghyun Lee, Mo Tiwari, Brando Miranda；同行评议（ESORICS 2025 Workshops / LNCS 2026）；多 Agent 系统内 LLM-to-LLM 提示注入的自我传播与防御 https://arxiv.org/abs/2410.07283v1
- `jailbroken-2023` · paper · 2023 · Jailbroken: How Does LLM Safety Training Fail? — Alexander Wei et al.；同行评议；安全训练失效模式 https://arxiv.org/abs/2307.02483
- `manyshot-2024` · report · 2024 · Many-shot Jailbreaking — Anthropic；机构研究报告/博客（一手）；多轮大量示例越狱 https://www.anthropic.com/research/many-shot-jailbreaking
- `pair-2023` · paper · 2023 · Jailbreaking Black Box Large Language Models in Twenty Queries — Patrick Chao et al.；同行评议（SaTML 2025；arXiv 2023）；PAIR 黑盒越狱查询优化 https://arxiv.org/abs/2310.08419
- `poison-instruct-2023` · paper · 2023 · Poisoning Language Models During Instruction Tuning — Alexander Wan et al.；同行评议；指令微调数据投毒 https://arxiv.org/abs/2305.00944
- `poison-web-2023` · paper · 2023 · Poisoning Web-Scale Training Datasets is Practical — Nicholas Carlini et al.；同行评议（IEEE S&P 2024；arXiv 2023）；网页规模数据投毒 https://arxiv.org/abs/2302.10149

单元绑定来源：
- `agentpoison-2024` · paper · 2024 · AgentPoison: Red-teaming LLM Agents via Poisoning Memory or Knowledge Bases — Zhaorun Chen, Zhen Xiang, Chaowei Xiao et al.；同行评议（NeurIPS 2024 Poster；arXiv 2024）；AgentPoison 通过污染 Agent 记忆或知识库注入后门触发器，实现高成功率且低误报的定向攻击 https://arxiv.org/abs/2407.12784v1
- `attacker-moves-second-2025` · paper · 2025 · The Attacker Moves Second: Stronger Adaptive Attacks Bypass Defenses Against Llm Jailbreaks and Prompt Injections — Milad Nasr, Nicholas Carlini, Chawin Sitawarin et al.；按自适应攻击者标准审计越狱与提示注入防御，发现多数防御可被更强自适应攻击绕过；2025 arXiv 预印本。 https://arxiv.org/abs/2510.09023v1
- `autodan-2024` · paper · 2023 · AutoDAN: Generating Stealthy Jailbreak Prompts on Aligned Large Language Models — Xiaogeng Liu, Nan Xu, Muhao Chen et al.；AutoDAN 用分层遗传算法生成隐蔽、可读的对抗后缀，绕过困惑度过滤；ICLR 2024 同行评议（arXiv 2023）。 https://arxiv.org/abs/2310.04451v2
- `best-of-n-2024` · paper · 2024 · Best-of-N Jailbreaking — John Hughes, Sara Price, Aengus Lynch et al.；同行评议（NeurIPS 2025 Poster；arXiv 2024）；Best-of-N 越狱对输入做随机增强并多次采样择优，显示简单暴力搜索在黑盒模型上有效 https://arxiv.org/abs/2412.03556v2
- `crescendo-2025` · paper · 2024 · Great, Now Write an Article About That: The Crescendo Multi-Turn LLM Jailbreak Attack — Mark Russinovich, Ahmed Salem, Ronen Eldan；Crescendo 多轮越狱从无害问题逐步升级，显示多轮对话下安全对齐更易被绕过；USENIX Security 2025 同行评议。 https://arxiv.org/abs/2404.01833v3
- `figstep-2024` · paper · 2023 · FigStep: Jailbreaking Large Vision-Language Models via Typographic Visual Prompts — Yichen Gong, Delong Ran, Jinyuan Liu et al.；FigStep 用排版文字图像诱导视觉语言模型输出有害内容，建立视觉越狱攻击基准；AAAI 2025 Oral 同行评议（arXiv 2023）。 https://arxiv.org/abs/2311.05608v3
- `gcg-2023` · paper · 2023 · Universal and Transferable Adversarial Attacks on Aligned Language Models — Andy Zou et al.；预印本；GCG 通用可迁移对抗后缀 https://arxiv.org/abs/2307.15043
- `indirect-inject-2023` · paper · 2023 · Not what you've signed up for: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection — Kai Greshake et al.；同行评议；间接提示注入 https://arxiv.org/abs/2302.12173
- `jailbroken-2023` · paper · 2023 · Jailbroken: How Does LLM Safety Training Fail? — Alexander Wei et al.；同行评议；安全训练失效模式 https://arxiv.org/abs/2307.02483
- `manyshot-2024` · report · 2024 · Many-shot Jailbreaking — Anthropic；机构研究报告/博客（一手）；多轮大量示例越狱 https://www.anthropic.com/research/many-shot-jailbreaking
- `mcp-security-survey-2025` · survey · 2025 · Model Context Protocol (MCP): Landscape, Security Threats, and Future Research Directions — Xinyi Hou, Yanjie Zhao, Shenao Wang et al.；同行评议期刊综述（ACM TOSEM 2026）；MCP 生态与安全威胁 https://arxiv.org/abs/2503.23278v3
- `nist-prompt-injection-taxonomy-2026` · survey · 2026 · Revising the NIST Taxonomy of Defenses Against Prompt Injection and Jailbreaking: A Systematic Review — Pedro H. Barcha Correia, Ryan W. Achjian, Diego E. G. Caetano de Oliveira et al.；综述；提示注入与越狱防御分类 https://arxiv.org/abs/2601.22240v2
- `pair-2023` · paper · 2023 · Jailbreaking Black Box Large Language Models in Twenty Queries — Patrick Chao et al.；同行评议（SaTML 2025；arXiv 2023）；PAIR 黑盒越狱查询优化 https://arxiv.org/abs/2310.08419
- `poison-instruct-2023` · paper · 2023 · Poisoning Language Models During Instruction Tuning — Alexander Wan et al.；同行评议；指令微调数据投毒 https://arxiv.org/abs/2305.00944
- `poison-web-2023` · paper · 2023 · Poisoning Web-Scale Training Datasets is Practical — Nicholas Carlini et al.；同行评议（IEEE S&P 2024；arXiv 2023）；网页规模数据投毒 https://arxiv.org/abs/2302.10149
- `poisonedrag-2024` · paper · 2024 · PoisonedRAG: Knowledge Corruption Attacks to Retrieval-Augmented Generation of Large Language Models — Zou et al.；同行评议；RAG 语料投毒攻击 https://arxiv.org/abs/2402.07867
- `prompt-infection-2024` · paper · 2024 · Prompt Infection: LLM-to-LLM Prompt Injection within Multi-Agent Systems — Donghyun Lee, Mo Tiwari, Brando Miranda；同行评议（ESORICS 2025 Workshops / LNCS 2026）；多 Agent 系统内 LLM-to-LLM 提示注入的自我传播与防御 https://arxiv.org/abs/2410.07283v1
- `prompt-injection-protocol-2025` · survey · 2025 · From Prompt Injections to Protocol Exploits: Threats in LLM-Powered AI Agents Workflows — Mohamed Amine Ferrag, Norbert Tihanyi, Djallel Hamouda et al.；同行评议期刊综述（ICT Express 2026）；提示注入到协议利用 https://arxiv.org/abs/2506.23260v2
- `promptinject-2022` · paper · 2022 · Ignore Previous Prompt: Attack Techniques For Language Models — Fábio Perez et al.；研讨会论文；直接提示注入 https://arxiv.org/abs/2211.09527
- `struq-2024` · paper · 2024 · StruQ: Defending Against Prompt Injection with Structured Queries — Chen et al.；同行评议；结构化查询隔离防御 https://arxiv.org/abs/2402.06363

## 技术演进上下文

- 阶段「早期方法」：RLHF（InstructGPT）用人类偏好训练奖励模型和策略，显著提升指令遵循与拒绝有害请求的能力；LM 驱动红队与人工红队发现训练目标外的失败模式；毒性、偏见与真实性基准把风险量化。早期防御主要是安全微调加内容过滤，红队多为一次性评估。（局限：RLHF 优化的是有偏代理奖励，出现讨好、冗长和过度拒答；红队覆盖不均且难复现。）
- 阶段「核心瓶颈」：安全对齐遭遇多重失效：越狱提示通过角色扮演、编码和多轮对话绕过拒答；间接提示注入利用工具和外部内容扩大攻击面；RLHF 奖励可被游戏，安全行为可能只是表面化；防范过度又会造成误拒。评估方面，攻击集公开后易被针对性防护，安全裁判也有误判。（局限：训练期安全难以泛化到分布外攻击和新型工具场景，防御成本与误拒率同时上升。）
- 阶段「技术突破」：Constitutional AI 用原则驱动自我批评和 RLAIF 减少人工标注；护栏与分类器（Llama Guard、Constitutional Classifiers）提供输入输出拦截并针对大规模红队迭代；系统卡与模型卡把红队结果与残余风险公开；GCG、PAIR 等自动攻击推动攻防共同进步；探针与电路分析开始打开模型内部。（局限：护栏仍有误拒、延迟与跨语言盲区；解释方法多未达到因果可靠；自动攻击易被再用于恶意场景。）

## 岗位路径出现位置

- LLM 应用工程师（`llm-app`）：前沿 · 提示注入与应用安全
- Agent 应用工程师（`agent-app`）：进阶 · 产品安全与交付
- Agent Harness 工程师（`agent-harness`）：进阶 · 攻击面与防御
- Agent Infra 工程师（`agent-infra`）：进阶 · 多租户安全与隐私
- AI 评估与安全工程师（`eval-safety`）：核心阶段 · 安全、攻击与治理
- 对齐与可解释性研究员（`alignment-research`）：核心阶段 · 安全评测、治理与可扩展监督

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

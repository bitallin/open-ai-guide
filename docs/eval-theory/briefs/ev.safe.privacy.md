# 写作简报 · 隐私、记忆与数据保护

- 主题 ID：`ev.safe.privacy`
- 所属方向：`ev.safe` · AI 安全、对齐与可解释性
- 主题页文件：`src/content/handbook/eval/safe/privacy.md`
- 单元目录：`src/content/handbook/eval/safe/privacy/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.pretrain.dedup, fnd.ml.statistics
- 相关主题：ev.safe.harm, ev.safe.attack, ev.res.ethics, core.pretrain.sources
- 方向调研笔记：`docs/eval-theory/research/ev.safe.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

大模型会记忆训练语料中的个人信息并可能被提取，隐私风险贯穿预训练、微调、检索与部署。主题包括训练数据提取、成员推断、差分隐私与 DP-SGD、机器遗忘、数据保护合规（GDPR 等）；核心张力是模型效用、可删改性与隐私保证之间的取舍。

## 本模块知识单元（按顺序写独立文件）

### 1. 记忆、提取与 PII 泄露（`ev.safe.privacy.memorization`）
- 文件：`src/content/handbook/eval/safe/privacy/memorization.md`
- order：1
- 摘要：语言模型可以逐字记忆训练数据中的邮箱、电话、地址、密钥等敏感信息，并在恰当提示下复现。Carlini 等用前缀补全与采样提取训练样本；后续工作在生产模型上实现大规模提取。风险随模型规模、数据重复度与解码策略上升。
- 必须覆盖的要点：
  - 语言模型可逐字记忆训练语料中的 PII、密钥与受版权文本，并在提示下复现
  - 提取攻击利用前缀补全、重复采样与解码温度放大逐字回忆
  - 风险随模型规模、样本重复次数、数据来源敏感度与部署日志留存上升
  - 防护包括去重、PII 过滤、训练数据规范化、输出过滤与差分隐私
  - PII-Scope 量化 PII 类型、重复度与提示策略对提取的影响；RAG 与上下文泄露需要另设评估面
- 绑定来源 ID：extract-training-2020、scalable-extract-2023、pii-scope-2024

### 2. 成员推断攻击与隐私审计（`ev.safe.privacy.mia`）
- 文件：`src/content/handbook/eval/safe/privacy/mia.md`
- order：2
- 摘要：成员推断判断某条记录是否在训练集中，利用模型对训练样本的似然/损失差异或邻域比较。对 LLM，由于困惑度尺度差异和分布偏移，成员信号较弱但可组合；审计需报告攻击者辅助信息、假阳性率与低假阳性下的召回。
- 必须覆盖的要点：
  - 成员推断基于训练与非训练样本的似然/损失差异、邻域比较或影子模型
  - LLM 场景需处理困惑度尺度差异与分布偏移，常组合多种攻击信号
  - 审计报告应包含攻击者辅助信息、TPR/FPR 曲线与低假阳性下的召回
  - 成员泄露不一定要复现原文，泄露“某条记录被使用”本身即构成风险
  - RAG 系统与提示缓存带来越权成员信号：MIA-RAG 与 prompt cache 审计显示跨会话泄露面，需在审计中报告辅助信息
- 绑定来源 ID：membership-2016、membership-lm-2023、mia-rag-2025、auditing-prompt-caching-2025

### 3. 差分隐私、DP-SGD 与隐私预算（`ev.safe.privacy.dp`）
- 文件：`src/content/handbook/eval/safe/privacy/dp.md`
- order：3
- 摘要：差分隐私用 (ε, δ) 约束单个样本对输出分布的影响，并提供组合与后处理保证。DP-SGD 通过梯度裁剪和噪声注入训练模型，需用隐私 accountant 追踪预算；大模型全参数 DP 训练成本高、效用下降，部署阶段仍需防提示提取。
- 必须覆盖的要点：
  - 差分隐私定义 (ε, δ) 邻接数据集上的输出分布差异，提供可组合保证
  - DP-SGD 做逐样本梯度裁剪、加噪与隐私 accountant 预算累计
  - 隐私预算越小保证越强，但模型效用、收敛与训练成本代价越大
  - DP 保证训练机制，不能覆盖部署时的提示提取、工具泄露与日志留存
  - 大模型全参数 DP 训练成本与效用损失高；LMO-DP 等优化 DP 微调的随机化机制（基于 R²DP/最优噪声搜索，针对高斯机制强隐私区过度扰动）探索隐私—效用折中，仍需预算追踪与审计
- 绑定来源 ID：dpsgd-2016、dpbook-2014、lmo-dp-2024

### 4. 机器遗忘与数据删除（`ev.safe.privacy.unlearning`）
- 文件：`src/content/handbook/eval/safe/privacy/unlearning.md`
- order：4
- 摘要：机器遗忘要求模型移除特定训练数据的影响，同时保持通用能力，并让攻击者无法推断被删除信息。TOFU 用虚构作者问答评估遗忘：模型效用、遗忘率和鲁棒性；后续工作强调对抗重学习、邻域泛化与成员推断测试。
- 必须覆盖的要点：
  - 遗忘目标：移除特定数据影响，同时保持模型效用、不可恢复与不可检测
  - TOFU 以虚构作者问答衡量遗忘率、模型效用与抗重学习鲁棒性
  - 评估需包含对抗微调、邻域查询与成员推断，防止表面拒绝而非真正遗忘
  - 法规上的删除权与技术上可证明的遗忘之间仍有显著差距
  - 2024–2026 遗忘基准扩展：WMDP（危险知识）、MUSE（六维）、RWKU（真实名人知识）强调对抗重学习、邻域泛化与效用权衡
- 绑定来源 ID：tofu-2024、unlearning-eval-2024、wmdp-2024、muse-2024、rwku-2024

### 5. 数据保护合规与隐私工程（`ev.safe.privacy.regulation`）
- 文件：`src/content/handbook/eval/safe/privacy/regulation.md`
- order：5
- 摘要：GDPR 等法规要求合法性基础、目的限制、数据最小化、删除权与影响评估。隐私工程需把数据映射、PII 过滤、去重、数据卡、访问控制和事件响应串起来；训练数据来源与许可应可追溯，部署阶段还要防上下文和日志泄露。
- 必须覆盖的要点：
  - GDPR 原则：合法性基础、目的限制、数据最小化、准确性、存储限制与删除权
  - 训练前需 PII 过滤、去重、许可核查与数据来源记录，形成数据地图
  - 部署需防上下文泄露、日志留存 PII、第三方工具回传与提示注入外泄
  - 合规是持续过程：DPIA、访问控制、供应商管理与数据主体响应机制
  - GDPR 之外，EU AI Act、NIST 生成式 AI Profile、ISO/IEC 42001 与 GPAI Code 共同构成大模型合规基线，需映射到训练与部署流程
- 绑定来源 ID：gdpr、datasheets-2018、eu-ai-act-2024、nist-genai-600-1-2024、iso-42001-2023、eu-gpai-code-2025、eu-ai-act-digital-omnibus-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `extract-training-2020` · paper · 2020 · Extracting Training Data from Large Language Models — Nicholas Carlini et al.；同行评议；训练数据提取攻击 https://arxiv.org/abs/2012.07805
- `scalable-extract-2023` · paper · 2023 · Scalable Extraction of Training Data from (Production) Language Models — Nasr et al.；同行评议（ICLR 2025 Poster；arXiv 2023）；对齐后生产模型训练数据提取与记忆度量 https://arxiv.org/abs/2311.17035
- `dpsgd-2016` · paper · 2016 · Deep Learning with Differential Privacy — Martín Abadi et al.；同行评议；DP-SGD 算法 https://arxiv.org/abs/1607.00133
- `pii-scope-2024` · paper · 2024 · PII-Scope: A Comprehensive Study on Training Data PII Extraction Attacks in LLMs — Krishna Kanth Nakka, Ahmed Frikha, Ricardo Mendes et al.；PII-Scope 系统研究 LLM 训练数据 PII 提取攻击，量化 PII 类型、重复度与提示策略对泄露的影响；2024 arXiv 预印本。 https://arxiv.org/abs/2410.06704v2
- `mia-rag-2025` · paper · 2025 · Riddle Me This! Stealthy Membership Inference for Retrieval-Augmented Generation — Naseh et al.；同行评议（CCS 2025；arXiv 2025）；RAG 成员推断攻击（Interrogation Attack） https://arxiv.org/abs/2502.00306
- `auditing-prompt-caching-2025` · paper · 2025 · Auditing Prompt Caching in Language Model APIs — Chenchen Gu, Xiang Lisa Li, Rohith Kuditipudi et al.；同行评议（ICML 2025）；提示缓存侧信道审计 https://arxiv.org/abs/2502.07776v2
- `lmo-dp-2024` · paper · 2024 · LMO-DP: Optimizing the Randomization Mechanism for Differentially Private Fine-Tuning (Large) Language Models — Qin Yang, Meisam Mohammad, Han Wang et al.；LMO-DP 提出基于 R²DP/最优噪声搜索的 DP 微调随机化机制优化，针对高斯机制在强隐私区的过度扰动；2024 arXiv 预印本。 https://arxiv.org/abs/2405.18776v1
- `wmdp-2024` · paper · 2024 · The WMDP Benchmark: Measuring and Reducing Malicious Use With Unlearning — Nathaniel Li, Alexander Pan, Anjali Gopal et al.；预印本（2024）；WMDP 危险能力基准，以遗忘评估测量恶意使用相关知识与能力 https://arxiv.org/abs/2403.03218v8
- `muse-2024` · paper · 2024 · MUSE: Machine Unlearning Six-Way Evaluation for Language Models — Weijia Shi, Jaechan Lee, Yangsibo Huang et al.；MUSE 六维遗忘基准覆盖知识遗忘、隐私泄露、记忆、可扩展性、可持续性与效用；2024 arXiv 预印本。 https://arxiv.org/abs/2407.06460v2
- `rwku-2024` · paper · 2024 · RWKU: Benchmarking Real-World Knowledge Unlearning for Large Language Models — Zhuoran Jin, Pengfei Cao, Chenhao Wang et al.；RWKU 构建真实名人知识遗忘基准，包含邻居泛化、对抗攻击与遗忘鲁棒性评测；2024 arXiv 预印本。 https://arxiv.org/abs/2406.10890v1
- `eu-ai-act-2024` · standard · 2024 · Regulation (EU) 2024/1689 laying down harmonised rules on artificial intelligence (Artificial Intelligence Act) — European Parliament and Council of the European Union；欧盟法规原文；风险分级与义务 https://eur-lex.europa.eu/eli/reg/2024/1689/oj
- `nist-genai-600-1-2024` · report · 2024 · Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile (NIST AI 600-1) — National Institute of Standards and Technology (NIST)；权威机构报告；生成式 AI 风险画像 https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf
- `iso-42001-2023` · standard · 2023 · ISO/IEC 42001:2023 Information technology — Artificial intelligence — Management system — ISO/IEC JTC 1/SC 42；国际 AI 管理体系标准；官网页面受反爬保护，未通过 curl 200 核验 https://www.iso.org/standard/81230.html
- `eu-gpai-code-2025` · standard · 2025 · The General-Purpose AI Code of Practice — European Commission；欧盟委员会依据 AI Act 制定的 GPAI 行为准则，覆盖透明度、版权、系统性风险评估与安全举措；2025 官方页面（2026-12-25 核对）。 https://digital-strategy.ec.europa.eu/en/policies/contents-code-gpai
- `membership-2016` · paper · 2016 · Membership Inference Attacks against Machine Learning Models — Reza Shokri et al.；同行评议；成员推断攻击原始论文 https://arxiv.org/abs/1610.05820
- `membership-lm-2023` · paper · 2023 · Membership Inference Attacks against Language Models via Neighbourhood Comparison — Justus Mattern et al.；同行评议；语言模型邻域比较成员推断 https://arxiv.org/abs/2305.18462
- `dpbook-2014` · book · 2014 · The Algorithmic Foundations of Differential Privacy — Cynthia Dwork, Aaron Roth；专著/教材 PDF；差分隐私定义、机制与组合定理 https://www.cis.upenn.edu/~aaroth/Papers/privacybook.pdf
- `tofu-2024` · paper · 2024 · TOFU: A Task of Fictitious Unlearning for LLMs — Pratyush Maini et al.；预印本；TOFU 虚构作者遗忘基准 https://arxiv.org/abs/2401.06121
- `unlearning-eval-2024` · paper · 2024 · Eight Methods to Evaluate Robust Unlearning in LLMs — Aengus Lynch et al.；预印本；遗忘鲁棒性的八种评估 https://arxiv.org/abs/2402.16835
- `gdpr` · standard · 2016 · General Data Protection Regulation (EU) 2016/679 — European Union；法规（信息站点）；个人数据保护与数据主体权利 https://gdpr-info.eu/
- `datasheets-2018` · paper · 2018 · Datasheets for Datasets — Timnit Gebru et al.；同行评议；Datasheets for Datasets 原始论文 https://arxiv.org/abs/1803.09010
- `eu-ai-act-digital-omnibus-2026` · standard · 2026 · Regulation (EU) 2026/1744 amending Regulation (EU) 2024/1689 (Digital Omnibus on AI) — European Union；官方公报法规（2026-07-24 公报刊载、2026-07-27 生效，CELEX 32026R1744）；修订 EU AI Act：附件 III 高风险义务 2027-12-02、附件 I 2028-08-02；新增禁止性实践 2026-12-02 适用；Art 50(2) 过渡、Art 6(1a)/(1b) 与 Art 99(6a) https://eur-lex.europa.eu/eli/reg/2026/1744/oj

单元绑定来源：
- `auditing-prompt-caching-2025` · paper · 2025 · Auditing Prompt Caching in Language Model APIs — Chenchen Gu, Xiang Lisa Li, Rohith Kuditipudi et al.；同行评议（ICML 2025）；提示缓存侧信道审计 https://arxiv.org/abs/2502.07776v2
- `datasheets-2018` · paper · 2018 · Datasheets for Datasets — Timnit Gebru et al.；同行评议；Datasheets for Datasets 原始论文 https://arxiv.org/abs/1803.09010
- `dpbook-2014` · book · 2014 · The Algorithmic Foundations of Differential Privacy — Cynthia Dwork, Aaron Roth；专著/教材 PDF；差分隐私定义、机制与组合定理 https://www.cis.upenn.edu/~aaroth/Papers/privacybook.pdf
- `dpsgd-2016` · paper · 2016 · Deep Learning with Differential Privacy — Martín Abadi et al.；同行评议；DP-SGD 算法 https://arxiv.org/abs/1607.00133
- `eu-ai-act-2024` · standard · 2024 · Regulation (EU) 2024/1689 laying down harmonised rules on artificial intelligence (Artificial Intelligence Act) — European Parliament and Council of the European Union；欧盟法规原文；风险分级与义务 https://eur-lex.europa.eu/eli/reg/2024/1689/oj
- `eu-ai-act-digital-omnibus-2026` · standard · 2026 · Regulation (EU) 2026/1744 amending Regulation (EU) 2024/1689 (Digital Omnibus on AI) — European Union；官方公报法规（2026-07-24 公报刊载、2026-07-27 生效，CELEX 32026R1744）；修订 EU AI Act：附件 III 高风险义务 2027-12-02、附件 I 2028-08-02；新增禁止性实践 2026-12-02 适用；Art 50(2) 过渡、Art 6(1a)/(1b) 与 Art 99(6a) https://eur-lex.europa.eu/eli/reg/2026/1744/oj
- `eu-gpai-code-2025` · standard · 2025 · The General-Purpose AI Code of Practice — European Commission；欧盟委员会依据 AI Act 制定的 GPAI 行为准则，覆盖透明度、版权、系统性风险评估与安全举措；2025 官方页面（2026-12-25 核对）。 https://digital-strategy.ec.europa.eu/en/policies/contents-code-gpai
- `extract-training-2020` · paper · 2020 · Extracting Training Data from Large Language Models — Nicholas Carlini et al.；同行评议；训练数据提取攻击 https://arxiv.org/abs/2012.07805
- `gdpr` · standard · 2016 · General Data Protection Regulation (EU) 2016/679 — European Union；法规（信息站点）；个人数据保护与数据主体权利 https://gdpr-info.eu/
- `iso-42001-2023` · standard · 2023 · ISO/IEC 42001:2023 Information technology — Artificial intelligence — Management system — ISO/IEC JTC 1/SC 42；国际 AI 管理体系标准；官网页面受反爬保护，未通过 curl 200 核验 https://www.iso.org/standard/81230.html
- `lmo-dp-2024` · paper · 2024 · LMO-DP: Optimizing the Randomization Mechanism for Differentially Private Fine-Tuning (Large) Language Models — Qin Yang, Meisam Mohammad, Han Wang et al.；LMO-DP 提出基于 R²DP/最优噪声搜索的 DP 微调随机化机制优化，针对高斯机制在强隐私区的过度扰动；2024 arXiv 预印本。 https://arxiv.org/abs/2405.18776v1
- `membership-2016` · paper · 2016 · Membership Inference Attacks against Machine Learning Models — Reza Shokri et al.；同行评议；成员推断攻击原始论文 https://arxiv.org/abs/1610.05820
- `membership-lm-2023` · paper · 2023 · Membership Inference Attacks against Language Models via Neighbourhood Comparison — Justus Mattern et al.；同行评议；语言模型邻域比较成员推断 https://arxiv.org/abs/2305.18462
- `mia-rag-2025` · paper · 2025 · Riddle Me This! Stealthy Membership Inference for Retrieval-Augmented Generation — Naseh et al.；同行评议（CCS 2025；arXiv 2025）；RAG 成员推断攻击（Interrogation Attack） https://arxiv.org/abs/2502.00306
- `muse-2024` · paper · 2024 · MUSE: Machine Unlearning Six-Way Evaluation for Language Models — Weijia Shi, Jaechan Lee, Yangsibo Huang et al.；MUSE 六维遗忘基准覆盖知识遗忘、隐私泄露、记忆、可扩展性、可持续性与效用；2024 arXiv 预印本。 https://arxiv.org/abs/2407.06460v2
- `nist-genai-600-1-2024` · report · 2024 · Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile (NIST AI 600-1) — National Institute of Standards and Technology (NIST)；权威机构报告；生成式 AI 风险画像 https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf
- `pii-scope-2024` · paper · 2024 · PII-Scope: A Comprehensive Study on Training Data PII Extraction Attacks in LLMs — Krishna Kanth Nakka, Ahmed Frikha, Ricardo Mendes et al.；PII-Scope 系统研究 LLM 训练数据 PII 提取攻击，量化 PII 类型、重复度与提示策略对泄露的影响；2024 arXiv 预印本。 https://arxiv.org/abs/2410.06704v2
- `rwku-2024` · paper · 2024 · RWKU: Benchmarking Real-World Knowledge Unlearning for Large Language Models — Zhuoran Jin, Pengfei Cao, Chenhao Wang et al.；RWKU 构建真实名人知识遗忘基准，包含邻居泛化、对抗攻击与遗忘鲁棒性评测；2024 arXiv 预印本。 https://arxiv.org/abs/2406.10890v1
- `scalable-extract-2023` · paper · 2023 · Scalable Extraction of Training Data from (Production) Language Models — Nasr et al.；同行评议（ICLR 2025 Poster；arXiv 2023）；对齐后生产模型训练数据提取与记忆度量 https://arxiv.org/abs/2311.17035
- `tofu-2024` · paper · 2024 · TOFU: A Task of Fictitious Unlearning for LLMs — Pratyush Maini et al.；预印本；TOFU 虚构作者遗忘基准 https://arxiv.org/abs/2401.06121
- `unlearning-eval-2024` · paper · 2024 · Eight Methods to Evaluate Robust Unlearning in LLMs — Aengus Lynch et al.；预印本；遗忘鲁棒性的八种评估 https://arxiv.org/abs/2402.16835
- `wmdp-2024` · paper · 2024 · The WMDP Benchmark: Measuring and Reducing Malicious Use With Unlearning — Nathaniel Li, Alexander Pan, Anjali Gopal et al.；预印本（2024）；WMDP 危险能力基准，以遗忘评估测量恶意使用相关知识与能力 https://arxiv.org/abs/2403.03218v8

## 技术演进上下文

- 阶段「当前主流」：主流采用纵深防御：数据过滤与去重、安全 SFT/RLHF、系统提示、输入输出护栏、权限与沙箱、持续红队与监控响应，并以模型卡/系统卡披露。隐私侧加入 PII 过滤、成员推断审计、DP 与遗忘评估；治理侧对齐 NIST AI RMF、EU AI Act、ISO/IEC 42001 与 OWASP LLM Top 10。（局限：纵深防御复杂且成本高，跨层监控和供应链安全薄弱；合规文档常与真实技术安全脱节。）

## 岗位路径出现位置

- 大模型数据工程师（`data`）：核心阶段 · 清洗、去重、隐私与合规
- Agent Infra 工程师（`agent-infra`）：进阶 · 多租户安全与隐私
- AI 评估与安全工程师（`eval-safety`）：进阶 · 隐私与应用安全

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

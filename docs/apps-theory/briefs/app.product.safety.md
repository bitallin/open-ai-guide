# 写作简报 · 应用安全、隐私与合规

- 主题 ID：`app.product.safety`
- 所属方向：`app.product` · LLM 应用架构与产品工程
- 主题页文件：`src/content/handbook/apps/product/safety.md`
- 单元目录：`src/content/handbook/apps/product/safety/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：app.prompt.injection, app.product.architecture
- 相关主题：ev.safe.defense, ev.safe.privacy, app.rag.production
- 方向调研笔记：`docs/apps-theory/research/app.product.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

应用安全不仅要过滤有害内容，还要处理越权、数据泄露、隐私合规与供应链风险；需要把政策、权限、内容护栏、日志审计与法规要求落到系统设计。

## 本模块知识单元（按顺序写独立文件）

### 1. 风险分类与使用政策（`app.product.safety.policy`）
- 文件：`src/content/handbook/apps/product/safety/policy.md`
- order：1
- 摘要：应用需定义可接受使用边界与风险分类（有害内容、越权、隐私、误导等），并把政策转成可执行规则与拦截点。
- 必须覆盖的要点：
  - 按危害类型与严重度建立风险矩阵，明确拒绝、降级与升级人工的阈值
  - 区分禁止内容、受控内容与需披露内容，避免一刀切影响体验
  - 政策应覆盖模型输出、工具调用与生成文件的全链路
  - 参考 OWASP LLM Top 10 与 NIST AI RMF 建立控制项清单
  - 风险矩阵需覆盖提示注入、过度代理、供应链与隐私；政策要落到入口、工具与输出三个拦截点
- 绑定来源 ID：owasp-llm-top10、nist-ai-rmf、nist-prompt-injection-taxonomy-2026、nist-genai-600-1-2024、eu-ai-act-2024、gdpr

### 2. 输入输出护栏与内容过滤（`app.product.safety.guardrails`）
- 文件：`src/content/handbook/apps/product/safety/guardrails.md`
- order：2
- 摘要：护栏在输入与输出两端检测恶意输入、越狱、敏感信息与不安全输出，并支持规则、分类器与模型协作。
- 必须覆盖的要点：
  - Llama Guard 等安全分类器可对输入输出按风险政策打标
  - NeMo Guardrails 用可编程对话护栏约束主题、动作与工具调用
  - 多级过滤减少误杀：先规则与轻量模型，再对高风险样本复核
  - 护栏存在漏检与误报，需用对抗集与人工复核持续调优
  - 安全分类器与可编程护栏需应对越狱、RAG 上下文脆化与误杀；用 HarmBench 等对抗基准校准
- 绑定来源 ID：llamaguard-2023、nemo-guardrails-2023、guardrails-2024、wildguard-2024、harmbench-2024、xstest-2023、mia-rag-2025、nist-genai-600-1-2024、eu-ai-act-2024

### 3. 隐私、数据最小化与合规（`app.product.safety.privacy`）
- 文件：`src/content/handbook/apps/product/safety/privacy.md`
- order：3
- 摘要：隐私保护要求最小化收集、目的限定、保留期限与用户权利响应；模型应用还需防训练数据泄露与成员推断。
- 必须覆盖的要点：
  - 不向第三方模型发送超范围个人信息，必要时脱敏或本地处理
  - 日志与训练数据需最小化、加密、限权并设定保留期
  - 防范模型与 RAG 记忆泄露：抽取攻击、成员推断与越权检索
  - 对接 GDPR、EU AI Act 等要求，提供访问、更正与删除机制
  - RAG、记忆与日志增加泄露面；成员推断与抽取攻击要求数据最小化、权限隔离、保留期与删除传播
- 绑定来源 ID：gdpr、extract-training-2020、mia-rag-2025、eu-ai-act-2024、nist-genai-600-1-2024、scalable-extract-2023

### 4. 审计、事件响应与供应链（`app.product.safety.governance`）
- 文件：`src/content/handbook/apps/product/safety/governance.md`
- order：4
- 摘要：安全治理覆盖模型与数据供应链、权限变更、审计日志、事件响应与第三方评估，强调可追溯与问责。
- 必须覆盖的要点：
  - 记录何时用哪个模型处理了哪些数据与调用了哪些工具
  - 对第三方模型、库与数据集做来源审查、版本锁定与漏洞监控
  - 建立事件分级、遏制、通知与复盘流程，保留证据链
  - 高风险场景进行红队与上线前评估，保留模型卡与决策记录
  - 供应链（模型/数据/工具）审查与版本锁定、事件响应与审计证据链；高风险场景上线前红队与评估
- 绑定来源 ID：nist-genai-600-1-2024、eu-ai-act-2024、nist-sp-800-61r3、nist-ai-rmf、gdpr、owasp-llm-top10、iso-42001-2023、slsa

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `owasp-llm-top10` · standard · 2025 · OWASP Top 10 for LLM Applications — OWASP GenAI Security Project；行业标准/清单；LLM 应用十大风险 https://owasp.org/www-project-top-10-for-large-language-model-applications/
- `nist-ai-rmf` · standard · 2023 · AI Risk Management Framework (AI RMF 1.0) — National Institute of Standards and Technology；标准框架；AI 风险管理治理 https://www.nist.gov/itl/ai-risk-management-framework
- `gdpr` · standard · 2016 · General Data Protection Regulation (EU) 2016/679 — European Union；法规（信息站点）；个人数据保护与数据主体权利 https://gdpr-info.eu/
- `wildguard-2024` · paper · 2024 · WildGuard: Open One-Stop Moderation Tools for Safety Risks, Jailbreaks, and Refusals of LLMs — Seungju Han, Kavel Rao, Allyson Ettinger et al.；同行评议（NeurIPS 2024 Datasets & Benchmarks）；开放安全护栏模型与数据 https://arxiv.org/abs/2406.18495v3
- `harmbench-2024` · paper · 2024 · HarmBench: A Standardized Evaluation Framework for Automated Red Teaming and Robust Refusal — Mantas Mazeika et al.；同行评议；标准化自动化红队与稳健拒答 https://arxiv.org/abs/2402.04249
- `mia-rag-2025` · paper · 2025 · Riddle Me This! Stealthy Membership Inference for Retrieval-Augmented Generation — Naseh et al.；同行评议（CCS 2025；arXiv 2025）；RAG 成员推断攻击（Interrogation Attack） https://arxiv.org/abs/2502.00306
- `nist-sp-800-61r3` · report · 2025 · Incident Response Recommendations and Considerations for Cybersecurity Risk Management (SP 800-61r3) — NIST；官方报告；事件响应与风险管理（2025） https://csrc.nist.gov/pubs/sp/800/61/r3/final
- `llamaguard-2023` · paper · 2023 · Llama Guard: LLM-based Input-Output Safeguard for Human-AI Conversations — Inan et al.；预印本；输入输出安全分类器 https://arxiv.org/abs/2312.06674
- `nemo-guardrails-2023` · paper · 2023 · NeMo Guardrails: A Toolkit for Controllable and Safe LLM Applications with Programmable Rails — Rebedea et al.；同行评议（系统演示）；可编程对话护栏 https://arxiv.org/abs/2310.10501
- `guardrails-2024` · paper · 2024 · Position: Building Guardrails for Large Language Models Requires Systematic Design — Yi Dong, Ronghui Mu, Gaojie Jin et al.；同行评议（ICML 2024 Position；PMLR 235）；LLM 护栏系统设计立场论文 https://arxiv.org/abs/2402.01822v2
- `nist-genai-600-1-2024` · report · 2024 · Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile (NIST AI 600-1) — National Institute of Standards and Technology (NIST)；权威机构报告；生成式 AI 风险画像 https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf
- `eu-ai-act-2024` · standard · 2024 · Regulation (EU) 2024/1689 laying down harmonised rules on artificial intelligence (Artificial Intelligence Act) — European Parliament and Council of the European Union；欧盟法规原文；风险分级与义务 https://eur-lex.europa.eu/eli/reg/2024/1689/oj
- `iso-42001-2023` · standard · 2023 · ISO/IEC 42001:2023 Information technology — Artificial intelligence — Management system — ISO/IEC JTC 1/SC 42；国际 AI 管理体系标准；官网页面受反爬保护，未通过 curl 200 核验 https://www.iso.org/standard/81230.html

单元绑定来源：
- `eu-ai-act-2024` · standard · 2024 · Regulation (EU) 2024/1689 laying down harmonised rules on artificial intelligence (Artificial Intelligence Act) — European Parliament and Council of the European Union；欧盟法规原文；风险分级与义务 https://eur-lex.europa.eu/eli/reg/2024/1689/oj
- `extract-training-2020` · paper · 2020 · Extracting Training Data from Large Language Models — Nicholas Carlini et al.；同行评议；训练数据提取攻击 https://arxiv.org/abs/2012.07805
- `gdpr` · standard · 2016 · General Data Protection Regulation (EU) 2016/679 — European Union；法规（信息站点）；个人数据保护与数据主体权利 https://gdpr-info.eu/
- `guardrails-2024` · paper · 2024 · Position: Building Guardrails for Large Language Models Requires Systematic Design — Yi Dong, Ronghui Mu, Gaojie Jin et al.；同行评议（ICML 2024 Position；PMLR 235）；LLM 护栏系统设计立场论文 https://arxiv.org/abs/2402.01822v2
- `harmbench-2024` · paper · 2024 · HarmBench: A Standardized Evaluation Framework for Automated Red Teaming and Robust Refusal — Mantas Mazeika et al.；同行评议；标准化自动化红队与稳健拒答 https://arxiv.org/abs/2402.04249
- `iso-42001-2023` · standard · 2023 · ISO/IEC 42001:2023 Information technology — Artificial intelligence — Management system — ISO/IEC JTC 1/SC 42；国际 AI 管理体系标准；官网页面受反爬保护，未通过 curl 200 核验 https://www.iso.org/standard/81230.html
- `llamaguard-2023` · paper · 2023 · Llama Guard: LLM-based Input-Output Safeguard for Human-AI Conversations — Inan et al.；预印本；输入输出安全分类器 https://arxiv.org/abs/2312.06674
- `mia-rag-2025` · paper · 2025 · Riddle Me This! Stealthy Membership Inference for Retrieval-Augmented Generation — Naseh et al.；同行评议（CCS 2025；arXiv 2025）；RAG 成员推断攻击（Interrogation Attack） https://arxiv.org/abs/2502.00306
- `nemo-guardrails-2023` · paper · 2023 · NeMo Guardrails: A Toolkit for Controllable and Safe LLM Applications with Programmable Rails — Rebedea et al.；同行评议（系统演示）；可编程对话护栏 https://arxiv.org/abs/2310.10501
- `nist-ai-rmf` · standard · 2023 · AI Risk Management Framework (AI RMF 1.0) — National Institute of Standards and Technology；标准框架；AI 风险管理治理 https://www.nist.gov/itl/ai-risk-management-framework
- `nist-genai-600-1-2024` · report · 2024 · Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile (NIST AI 600-1) — National Institute of Standards and Technology (NIST)；权威机构报告；生成式 AI 风险画像 https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf
- `nist-prompt-injection-taxonomy-2026` · survey · 2026 · Revising the NIST Taxonomy of Defenses Against Prompt Injection and Jailbreaking: A Systematic Review — Pedro H. Barcha Correia, Ryan W. Achjian, Diego E. G. Caetano de Oliveira et al.；综述；提示注入与越狱防御分类 https://arxiv.org/abs/2601.22240v2
- `nist-sp-800-61r3` · report · 2025 · Incident Response Recommendations and Considerations for Cybersecurity Risk Management (SP 800-61r3) — NIST；官方报告；事件响应与风险管理（2025） https://csrc.nist.gov/pubs/sp/800/61/r3/final
- `owasp-llm-top10` · standard · 2025 · OWASP Top 10 for LLM Applications — OWASP GenAI Security Project；行业标准/清单；LLM 应用十大风险 https://owasp.org/www-project-top-10-for-large-language-model-applications/
- `scalable-extract-2023` · paper · 2023 · Scalable Extraction of Training Data from (Production) Language Models — Nasr et al.；同行评议（ICLR 2025 Poster；arXiv 2023）；对齐后生产模型训练数据提取与记忆度量 https://arxiv.org/abs/2311.17035
- `slsa` · standard · 2025 · SLSA: Supply-chain Levels for Software Artifacts — OpenSSF；供应链安全框架；构建来源与可验证性等级 https://slsa.dev/
- `wildguard-2024` · paper · 2024 · WildGuard: Open One-Stop Moderation Tools for Safety Risks, Jailbreaks, and Refusals of LLMs — Seungju Han, Kavel Rao, Allyson Ettinger et al.；同行评议（NeurIPS 2024 Datasets & Benchmarks）；开放安全护栏模型与数据 https://arxiv.org/abs/2406.18495v3
- `xstest-2023` · paper · 2023 · XSTest: A Test Suite for Identifying Exaggerated Safety Behaviours in Large Language Models — Paul Röttger et al.；同行评议；过度拒答评测套件 https://arxiv.org/abs/2308.01263

## 技术演进上下文

- 阶段「核心瓶颈」：流量上升后暴露质量-成本-延迟三角：大模型昂贵、长上下文慢、单模型故障影响全局；记忆膨胀带来隐私与一致性问题，缺少发布门禁使回归频发。（局限：路由与缓存可能带来误判和陈旧答案，评测集与线上分布脱节。）
- 阶段「技术突破」：模型路由与级联、提示缓存、语义缓存和降级策略显著降本；RAG 与结构化输出提升可控性；LLM 裁判与在线实验让评估规模化，护栏与审计支撑上线。（局限：多模型多缓存组合复杂度高，裁判偏置与隐私风险需持续校准，安全仍依赖纵深防御。）
- 阶段「方法分化」：架构分化为轻量 API 编排加托管能力与自建模型网关、推理两条路线；交互分化为聊天助手、嵌入式 copilot 与自动化代理；治理上出现集中平台团队与产品团队自治的取舍。（局限：自建带来运维与合规负担，托管受锁定与配额限制；代理化放大权限与不可预测风险。）
- 阶段「当前主流」：主流实践采用分层架构：统一模型网关、路由与回退、分层缓存、带权限的记忆与检索、离线与在线评测门禁、隐私与内容护栏，以及监控和成本归因。（局限：长尾失败与模型升级回归仍存在，跨供应商兼容与成本预测困难，用户信任依赖透明与可控。）
- 阶段「前沿探索」：前沿探索自适应路由与级联、端到端可观测与自动根因分析、用户可控记忆与遗忘、语义缓存一致性与面向代理的权限审批架构；评测走向影子回放与持续学习。 2024–2026 年 LLM-as-Judge 校准、动态模型路由综述、提示缓存侧信道审计、Mem0/A-MEM 记忆与 OpenTelemetry GenAI 可观测性，把应用工程推向评测统计化与运行可审计。（局限：自适应系统难以验证，记忆删除与缓存失效的传播尚无统一标准，监管要求持续演化。）
- 阶段「开放问题」：该领域仍待回答：路由、缓存与级联能在质量约束下把单位任务成本降低多少；LLM 裁判与在线指标的相关系数需达到多少才足以作为发布门禁；用户可控记忆的删除能否在缓存与多端会话中保持一致；以及语义缓存如何兼顾命中率与多租户隐私。 仍需回答：路由/缓存/级联在质量约束下能降低多少单位成本、裁判与在线指标的相关系数达到多少才可作门禁、记忆删除与缓存隔离如何在多端一致，以及开源与商业栈之间的语义与成本可比性。（局限：这些问题需要跨租户的真实流量与长期实验，离线评测无法完全代表线上收益与风险。）

## 岗位路径出现位置

- LLM 应用工程师（`llm-app`）：核心阶段 · 应用架构与交付
- Agent 应用工程师（`agent-app`）：进阶 · 产品安全与交付
- AI 评估与安全工程师（`eval-safety`）：进阶 · 隐私与应用安全

## 写作要求

严格遵循 `docs/apps-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain apps` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

# 写作简报 · 治理、法规与标准

- 主题 ID：`ev.safe.governance`
- 所属方向：`ev.safe` · AI 安全、对齐与可解释性
- 主题页文件：`src/content/handbook/eval/safe/governance.md`
- 单元目录：`src/content/handbook/eval/safe/governance/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：ev.safe.harm, core.posttrain.theory
- 相关主题：ev.safe.defense, ev.res.ethics, ev.eval.safety, app.product.safety, ev.safe.capability
- 方向调研笔记：`docs/eval-theory/research/ev.safe.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

治理把风险管理和安全评估制度化。主题覆盖 NIST AI RMF 的 Govern/Map/Measure/Manage 框架与生成式 AI Profile、欧盟 AI Act 的风险分级与 GPAI 义务、ISO/IEC 42001 的 AI 管理体系、OWASP LLM Top 10 的应用安全基线和前沿模型的透明度与审计，强调风险管理是持续流程而非一次合规。

## 本模块知识单元（按顺序写独立文件）

### 1. 风险框架：NIST AI RMF 与生成式 AI Profile（`ev.safe.governance.risk`）
- 文件：`src/content/handbook/eval/safe/governance/risk.md`
- order：1
- 摘要：NIST AI RMF 以 Govern、Map、Measure、Manage 四个职能组织 AI 风险管理，强调风险容忍度、角色责任、跨部门协作与持续监测。NIST AI 600-1 针对生成式 AI 补充预训练、合成内容、隐私与信息安全等风险画像和治理动作。
- 必须覆盖的要点：
  - NIST AI RMF 四职能：Govern（治理）、Map（情境映射）、Measure（度量）、Manage（处置）
  - 风险管理是贯穿生命周期的持续流程，需定义风险容忍度、角色与责任
  - NIST AI 600-1 为生成式 AI 提供风险画像、建议动作与治理清单
  - 该框架不具备强制法律效力，但常用于组织政策、审计与跨团队共同语言
  - NIST AI 800-1、CAISSI 与 International AI Safety Report 更新危险能力评估与前沿风险管理实践
- 绑定来源 ID：nist-ai-rmf、nist-genai-600-1-2024、nist-ai-800-1-2025、nist-caissi-2026、intl-ai-safety-report-2025

### 2. 欧盟 AI Act 的风险分级与义务（`ev.safe.governance.eu`）
- 文件：`src/content/handbook/eval/safe/governance/eu.md`
- order：2
- 摘要：EU AI Act 采用风险分级：禁止不可接受风险实践，对高风险系统规定风险管理、数据治理、技术文档、日志、人机监督与合格评定，对通用目的 AI 模型提出透明度、版权政策、系统性风险评估与通知义务，并设罚则和时间表。
- 必须覆盖的要点：
  - 风险分级：不可接受风险禁止、高风险严格义务、有限风险透明义务、最小风险少干预
  - 高风险系统要求风险管理、数据治理、技术文档、日志、人机监督与合格评定
  - GPAI 模型有透明度、版权政策、系统性风险评估与严重事件报告等义务
  - 实施依赖协调标准与指南，企业需把义务映射到产品生命周期与供应链合同
  - GPAI Code of Practice 细化透明度、版权、系统性风险评估与安全举措义务；具体条款以官方发布为准
- 绑定来源 ID：eu-ai-act-2024、iso-42001-2023、eu-gpai-code-2025、eu-ai-act-digital-omnibus-2026

### 3. ISO/IEC 42001 与 AI 管理体系（`ev.safe.governance.iso`）
- 文件：`src/content/handbook/eval/safe/governance/iso.md`
- order：3
- 摘要：ISO/IEC 42001 规定 AI 管理体系（AIMS）要求，采用计划—执行—检查—改进循环，覆盖组织情境、领导力、风险评估、控制措施、内部审计与管理评审。它能与 ISO 27001、ISO 9001 集成，强调文档化责任与供应链管理；认证不等于技术安全。
- 必须覆盖的要点：
  - ISO/IEC 42001 定义 AI 管理体系要求，采用 PDCA 持续改进
  - 覆盖组织情境、领导力、风险评估、控制措施、内部审计与管理评审
  - 可与 ISO 27001/9001 等管理体系整合，落实角色责任与供应链管理
  - 认证是过程合规，不保证模型安全，需与红队、评估和事件响应配合
  - ISO/IEC 42001 需与 NIST 指南、MITRE ATLAS 及前沿安全框架配合；认证是过程合规，不等于技术安全
- 绑定来源 ID：iso-42001-2023、nist-ai-800-1-2025、nist-caissi-2026、mitre-atlas-2026

### 4. 应用安全基线：OWASP LLM Top 10（`ev.safe.governance.owasp`）
- 文件：`src/content/handbook/eval/safe/governance/owasp.md`
- order：4
- 摘要：OWASP Top 10 for LLM Applications 汇总应用层风险：提示注入、敏感信息泄露、供应链、数据与模型投毒、不当输出处理、过度代理、系统提示泄露、向量与嵌入弱点、错误信息和无界消耗。它提供缓解建议并与治理框架互补。
- 必须覆盖的要点：
  - 覆盖提示注入、敏感信息泄露、供应链、投毒、越权代理与不当输出处理等风险
  - 2025 版关注系统提示泄露、向量/嵌入弱点、错误信息与无界资源消耗
  - 面向研发与安全团队的应用层控制清单，可与 NIST/EU 治理要求互补
  - 清单是共识指南而非法规，需要结合具体威胁模型做风险排序
  - MITRE ATLAS 提供 AI 系统对抗战术与技术知识库，补充 OWASP 应用安全基线与事件响应
- 绑定来源 ID：owasp-llm-top10-2025、nist-ai-rmf、mitre-atlas-2026、owasp-llm-top10-2026

### 5. 前沿模型承诺、透明度与审计（`ev.safe.governance.frontier`）
- 文件：`src/content/handbook/eval/safe/governance/frontier.md`
- order：5
- 摘要：前沿实验室以安全框架或责任扩展策略，在能力达到阈值时触发更强保护；外部审计、第三方评估和事件披露是可信度关键。治理还需处理开源发布与双重用途研究的差异化规则，避免一刀切；2024 年以来 EU AI Act、NIST 指南与产业承诺并行，标准仍需对齐。
- 必须覆盖的要点：
  - 前沿安全框架/责任扩展策略：以能力阈值触发分级保护、红队与部署限制
  - 外部审计、第三方评估与事件披露是治理可信度的重要机制，但标准化不足
  - 开源与双重用途研究需差异化治理，平衡透明度、创新与滥用风险
  - 多套法规与标准并存，需要映射、互认与供应链合同来减少合规碎片化
  - 2024–2026：EU GPAI Code、Seoul Commitments、NIST AI 800-1、International AI Safety Report、Anthropic RSP、DeepMind FSF、CAISSI 与框架评估研究
- 绑定来源 ID：sociotech-safety-2023、nist-genai-600-1-2024、anthropic-rsp-2026、deepmind-fsf-2025、seoul-frontier-commitments-2024、intl-ai-safety-report-2025、nist-caissi-2026、frontier-safety-frameworks-eval-2025、eu-gpai-code-2025、nist-ai-800-1-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `nist-ai-rmf` · standard · 2023 · AI Risk Management Framework (AI RMF 1.0) — National Institute of Standards and Technology；标准框架；AI 风险管理治理 https://www.nist.gov/itl/ai-risk-management-framework
- `eu-ai-act-2024` · standard · 2024 · Regulation (EU) 2024/1689 laying down harmonised rules on artificial intelligence (Artificial Intelligence Act) — European Parliament and Council of the European Union；欧盟法规原文；风险分级与义务 https://eur-lex.europa.eu/eli/reg/2024/1689/oj
- `iso-42001-2023` · standard · 2023 · ISO/IEC 42001:2023 Information technology — Artificial intelligence — Management system — ISO/IEC JTC 1/SC 42；国际 AI 管理体系标准；官网页面受反爬保护，未通过 curl 200 核验 https://www.iso.org/standard/81230.html
- `nist-ai-800-1-2025` · report · 2025 · Managing Misuse Risk for Dual-Use Foundation Models (NIST AI 800-1 ipd) — National Institute of Standards and Technology；NIST 双用途基础模型滥用风险管理指南初始公开草案，给出能力评估、红队与发布决策实践；2025 PDF（2026-12-25 核对文件元数据）。 https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.800-1.ipd.pdf
- `nist-caissi-2026` · docs · 2026 · Center for Advancing Innovation and Standards for Super Intelligence (CAISSI) — National Institute of Standards and Technology；NIST 面向前沿/超级智能的评估与标准机构页面（由 CAISI 更名/扩展为 CAISSI），提供评测与自愿标准项目入口；2026 官方页面（2026-12-25 核对）。 https://www.nist.gov/caissi
- `intl-ai-safety-report-2025` · report · 2025 · International AI Safety Report 2025 — Yoshua Bengio et al. (International AI Safety Report)；由多国专家编写的国际 AI 安全报告，综合能力、风险、风险管理与治理证据；官方站点 2025 发布，arXiv:2501.17805 已核验。 https://internationalaisafetyreport.org/
- `eu-gpai-code-2025` · standard · 2025 · The General-Purpose AI Code of Practice — European Commission；欧盟委员会依据 AI Act 制定的 GPAI 行为准则，覆盖透明度、版权、系统性风险评估与安全举措；2025 官方页面（2026-12-25 核对）。 https://digital-strategy.ec.europa.eu/en/policies/contents-code-gpai
- `mitre-atlas-2026` · standard · 2026 · MITRE ATLAS (Adversarial Threat Landscape for Artificial-Intelligence Systems) — MITRE；面向 AI 系统的对抗战术与技术知识库（ATT&CK 风格），持续更新；2026-12-25 访问核对。 https://atlas.mitre.org/
- `anthropic-rsp-2026` · standard · 2026 · Anthropic's Responsible Scaling Policy — Anthropic；Anthropic 责任扩展政策（RSP），定义 AI 安全等级（ASL）与能力阈值触发的防护要求；页面标注更新于 2026-12-10（2026-12-25 核对）。 https://www.anthropic.com/responsible-scaling-policy
- `deepmind-fsf-2025` · report · 2025 · Strengthening our Frontier Safety Framework — Google DeepMind；DeepMind 前沿安全框架强化版，扩展关键能力等级（CCL）、评估与缓解措施（2025 发布，2026-04 更新 Tracked Capability Levels）；2026-12-25 核对。 https://deepmind.google/blog/strengthening-our-frontier-safety-framework/
- `seoul-frontier-commitments-2024` · standard · 2024 · Frontier AI Safety Commitments, AI Seoul Summit 2024 — UK Government; Republic of Korea；AI 首尔峰会前沿 AI 安全承诺，要求实验室发布安全框架、设阈值并接受外部评估；2024 官方页面（2026-12-25 核对）。 https://www.gov.uk/government/publications/frontier-ai-safety-commitments-ai-seoul-summit-2024
- `frontier-safety-frameworks-eval-2025` · paper · 2025 · Evaluating AI Providers' Frontier Safety Frameworks — Lily Stelling, Malcolm Murray, Bruno Galizzi et al.；评估 12 份前沿安全框架，采用风险识别、风险分析评估、风险处置、风险治理四维度与 65 条加权标准；透明度在治理维度下检查（总分 8%–34%，中位数 18%） https://arxiv.org/abs/2512.01166v5
- `nist-genai-600-1-2024` · report · 2024 · Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile (NIST AI 600-1) — National Institute of Standards and Technology (NIST)；权威机构报告；生成式 AI 风险画像 https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf
- `owasp-llm-top10-2025` · standard · 2025 · OWASP Top 10 for LLM Applications 2025 — OWASP GenAI Security Project；开放安全风险清单（2025 版）；社区共识文档 https://genai.owasp.org/llm-top-10/
- `sociotech-safety-2023` · paper · 2023 · Sociotechnical Safety Evaluation of Generative AI Systems — Laura Weidinger et al.；预印本；社会技术安全评估框架 https://arxiv.org/abs/2310.11986
- `eu-ai-act-digital-omnibus-2026` · standard · 2026 · Regulation (EU) 2026/1744 amending Regulation (EU) 2024/1689 (Digital Omnibus on AI) — European Union；官方公报法规（2026-07-24 公报刊载、2026-07-27 生效，CELEX 32026R1744）；修订 EU AI Act：附件 III 高风险义务 2027-12-02、附件 I 2028-08-02；新增禁止性实践 2026-12-02 适用；Art 50(2) 过渡、Art 6(1a)/(1b) 与 Art 99(6a) https://eur-lex.europa.eu/eli/reg/2026/1744/oj
- `owasp-llm-top10-2026` · standard · 2026 · OWASP Top 10 for LLM Applications 2026 — OWASP GenAI Security Project；2026 版社区共识文档；条目重排（Excessive Agency→LLM03、Unbounded Consumption→LLM06、Misinformation→LLM07，新增 LLM08 Hidden Context Exposure 等），System Prompt Leakage 不再单列 https://genai.owasp.org/top-10-for-llm-applications-2026/

单元绑定来源：
- `anthropic-rsp-2026` · standard · 2026 · Anthropic's Responsible Scaling Policy — Anthropic；Anthropic 责任扩展政策（RSP），定义 AI 安全等级（ASL）与能力阈值触发的防护要求；页面标注更新于 2026-12-10（2026-12-25 核对）。 https://www.anthropic.com/responsible-scaling-policy
- `deepmind-fsf-2025` · report · 2025 · Strengthening our Frontier Safety Framework — Google DeepMind；DeepMind 前沿安全框架强化版，扩展关键能力等级（CCL）、评估与缓解措施（2025 发布，2026-04 更新 Tracked Capability Levels）；2026-12-25 核对。 https://deepmind.google/blog/strengthening-our-frontier-safety-framework/
- `eu-ai-act-2024` · standard · 2024 · Regulation (EU) 2024/1689 laying down harmonised rules on artificial intelligence (Artificial Intelligence Act) — European Parliament and Council of the European Union；欧盟法规原文；风险分级与义务 https://eur-lex.europa.eu/eli/reg/2024/1689/oj
- `eu-ai-act-digital-omnibus-2026` · standard · 2026 · Regulation (EU) 2026/1744 amending Regulation (EU) 2024/1689 (Digital Omnibus on AI) — European Union；官方公报法规（2026-07-24 公报刊载、2026-07-27 生效，CELEX 32026R1744）；修订 EU AI Act：附件 III 高风险义务 2027-12-02、附件 I 2028-08-02；新增禁止性实践 2026-12-02 适用；Art 50(2) 过渡、Art 6(1a)/(1b) 与 Art 99(6a) https://eur-lex.europa.eu/eli/reg/2026/1744/oj
- `eu-gpai-code-2025` · standard · 2025 · The General-Purpose AI Code of Practice — European Commission；欧盟委员会依据 AI Act 制定的 GPAI 行为准则，覆盖透明度、版权、系统性风险评估与安全举措；2025 官方页面（2026-12-25 核对）。 https://digital-strategy.ec.europa.eu/en/policies/contents-code-gpai
- `frontier-safety-frameworks-eval-2025` · paper · 2025 · Evaluating AI Providers' Frontier Safety Frameworks — Lily Stelling, Malcolm Murray, Bruno Galizzi et al.；评估 12 份前沿安全框架，采用风险识别、风险分析评估、风险处置、风险治理四维度与 65 条加权标准；透明度在治理维度下检查（总分 8%–34%，中位数 18%） https://arxiv.org/abs/2512.01166v5
- `intl-ai-safety-report-2025` · report · 2025 · International AI Safety Report 2025 — Yoshua Bengio et al. (International AI Safety Report)；由多国专家编写的国际 AI 安全报告，综合能力、风险、风险管理与治理证据；官方站点 2025 发布，arXiv:2501.17805 已核验。 https://internationalaisafetyreport.org/
- `iso-42001-2023` · standard · 2023 · ISO/IEC 42001:2023 Information technology — Artificial intelligence — Management system — ISO/IEC JTC 1/SC 42；国际 AI 管理体系标准；官网页面受反爬保护，未通过 curl 200 核验 https://www.iso.org/standard/81230.html
- `mitre-atlas-2026` · standard · 2026 · MITRE ATLAS (Adversarial Threat Landscape for Artificial-Intelligence Systems) — MITRE；面向 AI 系统的对抗战术与技术知识库（ATT&CK 风格），持续更新；2026-12-25 访问核对。 https://atlas.mitre.org/
- `nist-ai-800-1-2025` · report · 2025 · Managing Misuse Risk for Dual-Use Foundation Models (NIST AI 800-1 ipd) — National Institute of Standards and Technology；NIST 双用途基础模型滥用风险管理指南初始公开草案，给出能力评估、红队与发布决策实践；2025 PDF（2026-12-25 核对文件元数据）。 https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.800-1.ipd.pdf
- `nist-ai-rmf` · standard · 2023 · AI Risk Management Framework (AI RMF 1.0) — National Institute of Standards and Technology；标准框架；AI 风险管理治理 https://www.nist.gov/itl/ai-risk-management-framework
- `nist-caissi-2026` · docs · 2026 · Center for Advancing Innovation and Standards for Super Intelligence (CAISSI) — National Institute of Standards and Technology；NIST 面向前沿/超级智能的评估与标准机构页面（由 CAISI 更名/扩展为 CAISSI），提供评测与自愿标准项目入口；2026 官方页面（2026-12-25 核对）。 https://www.nist.gov/caissi
- `nist-genai-600-1-2024` · report · 2024 · Artificial Intelligence Risk Management Framework: Generative Artificial Intelligence Profile (NIST AI 600-1) — National Institute of Standards and Technology (NIST)；权威机构报告；生成式 AI 风险画像 https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf
- `owasp-llm-top10-2025` · standard · 2025 · OWASP Top 10 for LLM Applications 2025 — OWASP GenAI Security Project；开放安全风险清单（2025 版）；社区共识文档 https://genai.owasp.org/llm-top-10/
- `owasp-llm-top10-2026` · standard · 2026 · OWASP Top 10 for LLM Applications 2026 — OWASP GenAI Security Project；2026 版社区共识文档；条目重排（Excessive Agency→LLM03、Unbounded Consumption→LLM06、Misinformation→LLM07，新增 LLM08 Hidden Context Exposure 等），System Prompt Leakage 不再单列 https://genai.owasp.org/top-10-for-llm-applications-2026/
- `seoul-frontier-commitments-2024` · standard · 2024 · Frontier AI Safety Commitments, AI Seoul Summit 2024 — UK Government; Republic of Korea；AI 首尔峰会前沿 AI 安全承诺，要求实验室发布安全框架、设阈值并接受外部评估；2024 官方页面（2026-12-25 核对）。 https://www.gov.uk/government/publications/frontier-ai-safety-commitments-ai-seoul-summit-2024
- `sociotech-safety-2023` · paper · 2023 · Sociotechnical Safety Evaluation of Generative AI Systems — Laura Weidinger et al.；预印本；社会技术安全评估框架 https://arxiv.org/abs/2310.11986

## 技术演进上下文

- 阶段「当前主流」：主流采用纵深防御：数据过滤与去重、安全 SFT/RLHF、系统提示、输入输出护栏、权限与沙箱、持续红队与监控响应，并以模型卡/系统卡披露。隐私侧加入 PII 过滤、成员推断审计、DP 与遗忘评估；治理侧对齐 NIST AI RMF、EU AI Act、ISO/IEC 42001 与 OWASP LLM Top 10。（局限：纵深防御复杂且成本高，跨层监控和供应链安全薄弱；合规文档常与真实技术安全脱节。）
- 阶段「开放问题」：开放问题包括：如何证伪地判断模型是真正对齐而非测试时顺从；辩论、IDA 与弱到强泛化哪种能超越人类监督极限；Agent 如何实现可证明的权限隔离与抗间接注入同时保持任务完成率；如何解释前沿模型的安全相关回路；以及安全评估、审计与治理标准如何跨国互认。（局限：这些问题跨技术、制度与政治维度，缺少统一评测基准和可复现的前沿实验平台。）

## 岗位路径出现位置

- 大模型数据工程师（`data`）：核心阶段 · 清洗、去重、隐私与合规
- Agent Harness 工程师（`agent-harness`）：进阶 · 攻击面与防御
- Agent Infra 工程师（`agent-infra`）：前沿 · 长时沙箱与隔离前沿
- AI 评估与安全工程师（`eval-safety`）：核心阶段 · 安全、攻击与治理
- 对齐与可解释性研究员（`alignment-research`）：核心阶段 · 安全评测、治理与可扩展监督

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

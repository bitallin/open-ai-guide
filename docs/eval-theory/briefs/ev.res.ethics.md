# 写作简报 · 研究伦理、许可与审稿

- 主题 ID：`ev.res.ethics`
- 所属方向：`ev.res` · 科学研究方法与实验理论
- 主题页文件：`src/content/handbook/eval/res/ethics.md`
- 单元目录：`src/content/handbook/eval/res/ethics/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：ev.res.method, ev.res.literature
- 相关主题：ev.safe.governance, ev.safe.privacy, ev.res.artifact, ev.res.integrity, ev.res.automation
- 方向调研笔记：`docs/eval-theory/research/ev.res.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

研究活动涉及人类受试者、数据权利、双重用途与学术诚信。主题覆盖 IRB/知情同意、数据许可与版权、双重用途审查、作者署名与利益冲突、同行评审与双盲/开放评审，以及 AI 辅助写作与审稿的披露；核心张力是开放科学、创新速度与保护受试者、避免滥用的责任。

## 本模块知识单元（按顺序写独立文件）

### 1. 人类受试者、IRB 与知情同意（`ev.res.ethics.human`）
- 文件：`src/content/handbook/eval/res/ethics/human.md`
- order：1
- 摘要：涉及人类参与者（标注、用户研究、医疗或行为数据）的研究需经 IRB/伦理审查并评估风险与受益；知情同意需说明目的、数据使用、隐私保护、退出权与补偿。弱势群体、可识别信息与敏感数据需额外保护；协议变更、新用途或数据共享需重新评估。
- 必须覆盖的要点：
  - 涉及人类参与者的研究需 IRB/伦理审查，评估风险、受益与隐私保护
  - 知情同意应说明研究目的、数据用途、存储期限、退出权与补偿
  - 弱势群体、敏感信息与可识别数据需额外保护和数据最小化
  - 协议变更、数据共享与新用途需重新评估或补充同意
  - AI/LLM 研究涉及人类受试者、标注者与社区时，需报告 IRB/同意流程；2024+ 针对 LLM 研究的专门指引仍不足，应标注证据缺口
- 绑定来源 ID：apa-ethics、commonrule-2018、neurips-ethics、international-ai-safety-report-2025

### 2. 数据许可、版权与数据集来源（`ev.res.ethics.data`）
- 文件：`src/content/handbook/eval/res/ethics/data.md`
- order：2
- 摘要：使用数据前需核对许可证、服务条款与著作权，区分研究和商业用途。数据集发布应明确许可、归属、允许与禁止的使用；抓取数据、个人数据与公平使用存在法律和伦理不确定性，需记录决策依据。数据卡与来源追踪有助于下游理解权利与限制。
- 必须覆盖的要点：
  - 使用前核对许可证、服务条款、版权与同意范围，区分研究与商业用途
  - 数据集发布明确许可、归属、允许用途、禁止行为与撤回机制
  - 抓取数据、个人数据与合理使用存在法律不确定性，应记录判断与限制
  - 数据卡与 provenance 追踪帮助下游理解权利边界与合规义务
  - 训练数据版权与来源审计成为合规重点：USCO 报告、EU AI Act 数据治理与数据集文档需联动
- 绑定来源 ID：cc-licenses、datasheets-2018、usco-ai-copyright-2025、eu-ai-act-2024、dclm-2024

### 3. 双重用途、安全审查与发布风险（`ev.res.ethics.dualuse`）
- 文件：`src/content/handbook/eval/res/ethics/dualuse.md`
- order：3
- 摘要：生物、网络、化学与心理操纵等能力提升可能被滥用，研究需做双重用途评估。发布模型、数据或代码前应评估能力门槛、可复现性与缓解措施，可采用分级发布、受控访问、延迟发布与红队审查；伦理审查需纳入潜在滥用者视角，不能只考虑预期用户。
- 必须覆盖的要点：
  - 识别双重用途风险：生物、网络、化学、监控与说服等能力提升
  - 发布前评估能力门槛、可复现成本、可缓解性与可能滥用路径
  - 干预：分级发布、受控访问、延迟公开、使用协议与红队审查
  - 伦理审查纳入滥用者与受影响群体视角，超越预期用户利益
  - 2025 国际安全报告与自动科研诚信评估把双重用途风险扩展到模型能力、自动实验与发布链条
- 绑定来源 ID：neurips-ethics、sociotech-safety-2023、international-ai-safety-report-2025、integritybench-2026

### 4. 署名、利益冲突与同行评审伦理（`ev.res.ethics.review`）
- 文件：`src/content/handbook/eval/res/ethics/review.md`
- order：4
- 摘要：署名应按实质贡献，披露资金、商业关系与利益冲突，禁止数据/图表篡改与抄袭；AI 工具使用需披露，作者对内容与引用真实性负责。同行评审中，双盲减少声望偏差但难防预印本泄露，开放评审提升透明度却可能带来报复压力；审稿人需保密、回避冲突并给出可执行意见。
- 必须覆盖的要点：
  - 署名依据实质贡献，记录贡献者角色，披露资金与利益冲突
  - 禁止抄袭、数据/图表篡改与选择性报告；AI 工具使用需披露
  - 双盲减少声望偏差但难防预印本暴露；开放评审提升透明度但有从众与报复风险
  - 审稿人保密、回避利益冲突并给出可执行、可核对的专业意见
  - 同行评审危机与 LLM 辅助审稿带来保密、幻觉、偏见与责任问题；需披露 AI 使用范围并保留人类责任
- 绑定来源 ID：icmje、openreview-docs、llm-peer-review-risks-2024、llm-scholarly-peer-review-2025、prereview-pitfalls-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `neurips-ethics` · docs · 2024 · NeurIPS Ethics Guidelines — NeurIPS；会议伦理准则 https://neurips.cc/public/EthicsGuidelines
- `apa-ethics` · standard · 2017 · Ethical Principles of Psychologists and Code of Conduct — American Psychological Association；人类受试者研究伦理规范 https://www.apa.org/ethics/code
- `icmje` · standard · 2024 · Recommendations for the Conduct, Reporting, Editing, and Publication of Scholarly Work in Medical Journals — International Committee of Medical Journal Editors (ICMJE)；官方伦理准则（页面 2026-01 更新，持续更新）；作者、编辑与同行评议伦理准则 https://www.icmje.org/recommendations/
- `usco-ai-copyright-2025` · report · 2025 · Copyright and Artificial Intelligence, Part 3: Generative AI Training (Pre-Publication Version) — U.S. Copyright Office；官方报告（2025-05-09 预发布版）；生成式 AI 训练与版权 https://www.copyright.gov/ai/
- `international-ai-safety-report-2025` · report · 2025 · International AI Safety Report 2025 — Yoshua Bengio et al.；国际专家报告（2025-01）；前沿 AI 安全与风险证据 https://internationalaisafetyreport.org/publication/international-ai-safety-report-2025
- `llm-peer-review-risks-2024` · paper · 2024 · Are We There Yet? Revealing the Risks of Utilizing Large Language Models in Scholarly Peer Review — Rui Ye, Xianghe Pang, Jingyi Chai et al.；预印本（2024-12）；LLM 用于学术同行评审的风险分析 https://arxiv.org/abs/2412.01708v1
- `llm-scholarly-peer-review-2025` · paper · 2025 · Large Language Models Penetration in Scholarly Writing and Peer Review — Li Zhou, Ruijie Zhang, Xunlian Dai et al.；预印本（2025-02）；LLM 在学术写作与同行评审中的渗透与风险 https://arxiv.org/abs/2502.11193v1
- `prereview-pitfalls-2025` · paper · 2025 · Pre-review to Peer review: Pitfalls of Automating Reviews using Large Language Models — Akhil Pandey Akella, Harish Varma Siravuri, Shaurya Rohatgi；预印本（2025-12）；自动化 LLM 评审的陷阱与预评审边界 https://arxiv.org/abs/2512.22145v1
- `commonrule-2018` · standard · 2018 · 45 CFR Part 46: Protection of Human Subjects (Common Rule) — U.S. Department of Health and Human Services；美国人类受试者保护法规（含 IRB 要求） https://www.ecfr.gov/current/title-45/subtitle-A/subchapter-A/part-46
- `cc-licenses` · docs · 2024 · About CC Licenses — Creative Commons；开放许可说明 https://creativecommons.org/licenses/
- `datasheets-2018` · paper · 2018 · Datasheets for Datasets — Timnit Gebru et al.；同行评议；Datasheets for Datasets 原始论文 https://arxiv.org/abs/1803.09010
- `eu-ai-act-2024` · standard · 2024 · Regulation (EU) 2024/1689 laying down harmonised rules on artificial intelligence (Artificial Intelligence Act) — European Parliament and Council of the European Union；欧盟法规原文；风险分级与义务 https://eur-lex.europa.eu/eli/reg/2024/1689/oj
- `dclm-2024` · paper · 2024 · DataComp-LM: In search of the next generation of training sets for language models — Li et al.；同行评议（NeurIPS 2024 Datasets & Benchmarks Track Poster）；DCLM 数据筛选与开放数据集（DCLM-BASELINE）及缩放分析 https://arxiv.org/abs/2406.11794
- `sociotech-safety-2023` · paper · 2023 · Sociotechnical Safety Evaluation of Generative AI Systems — Laura Weidinger et al.；预印本；社会技术安全评估框架 https://arxiv.org/abs/2310.11986
- `integritybench-2026` · paper · 2026 · IntegrityBench: Can LLMs Be Trusted as Co-Scientists? A Research Integrity Benchmark — Sai Sidhanth Manoharan Jayanthi, Yash Tripathi, Silu Sharma et al.；同行评议（NeurIPS 2026 Main，abs comment）；LLM 作为 co-scientist 的研究诚信基准 https://arxiv.org/abs/2608.12345v2
- `openreview-docs` · docs · 2024 · OpenReview Documentation — OpenReview；开放评审平台官方文档 https://docs.openreview.net/

单元绑定来源：
- `apa-ethics` · standard · 2017 · Ethical Principles of Psychologists and Code of Conduct — American Psychological Association；人类受试者研究伦理规范 https://www.apa.org/ethics/code
- `cc-licenses` · docs · 2024 · About CC Licenses — Creative Commons；开放许可说明 https://creativecommons.org/licenses/
- `commonrule-2018` · standard · 2018 · 45 CFR Part 46: Protection of Human Subjects (Common Rule) — U.S. Department of Health and Human Services；美国人类受试者保护法规（含 IRB 要求） https://www.ecfr.gov/current/title-45/subtitle-A/subchapter-A/part-46
- `datasheets-2018` · paper · 2018 · Datasheets for Datasets — Timnit Gebru et al.；同行评议；Datasheets for Datasets 原始论文 https://arxiv.org/abs/1803.09010
- `dclm-2024` · paper · 2024 · DataComp-LM: In search of the next generation of training sets for language models — Li et al.；同行评议（NeurIPS 2024 Datasets & Benchmarks Track Poster）；DCLM 数据筛选与开放数据集（DCLM-BASELINE）及缩放分析 https://arxiv.org/abs/2406.11794
- `eu-ai-act-2024` · standard · 2024 · Regulation (EU) 2024/1689 laying down harmonised rules on artificial intelligence (Artificial Intelligence Act) — European Parliament and Council of the European Union；欧盟法规原文；风险分级与义务 https://eur-lex.europa.eu/eli/reg/2024/1689/oj
- `icmje` · standard · 2024 · Recommendations for the Conduct, Reporting, Editing, and Publication of Scholarly Work in Medical Journals — International Committee of Medical Journal Editors (ICMJE)；官方伦理准则（页面 2026-01 更新，持续更新）；作者、编辑与同行评议伦理准则 https://www.icmje.org/recommendations/
- `integritybench-2026` · paper · 2026 · IntegrityBench: Can LLMs Be Trusted as Co-Scientists? A Research Integrity Benchmark — Sai Sidhanth Manoharan Jayanthi, Yash Tripathi, Silu Sharma et al.；同行评议（NeurIPS 2026 Main，abs comment）；LLM 作为 co-scientist 的研究诚信基准 https://arxiv.org/abs/2608.12345v2
- `international-ai-safety-report-2025` · report · 2025 · International AI Safety Report 2025 — Yoshua Bengio et al.；国际专家报告（2025-01）；前沿 AI 安全与风险证据 https://internationalaisafetyreport.org/publication/international-ai-safety-report-2025
- `llm-peer-review-risks-2024` · paper · 2024 · Are We There Yet? Revealing the Risks of Utilizing Large Language Models in Scholarly Peer Review — Rui Ye, Xianghe Pang, Jingyi Chai et al.；预印本（2024-12）；LLM 用于学术同行评审的风险分析 https://arxiv.org/abs/2412.01708v1
- `llm-scholarly-peer-review-2025` · paper · 2025 · Large Language Models Penetration in Scholarly Writing and Peer Review — Li Zhou, Ruijie Zhang, Xunlian Dai et al.；预印本（2025-02）；LLM 在学术写作与同行评审中的渗透与风险 https://arxiv.org/abs/2502.11193v1
- `neurips-ethics` · docs · 2024 · NeurIPS Ethics Guidelines — NeurIPS；会议伦理准则 https://neurips.cc/public/EthicsGuidelines
- `openreview-docs` · docs · 2024 · OpenReview Documentation — OpenReview；开放评审平台官方文档 https://docs.openreview.net/
- `prereview-pitfalls-2025` · paper · 2025 · Pre-review to Peer review: Pitfalls of Automating Reviews using Large Language Models — Akhil Pandey Akella, Harish Varma Siravuri, Shaurya Rohatgi；预印本（2025-12）；自动化 LLM 评审的陷阱与预评审边界 https://arxiv.org/abs/2512.22145v1
- `sociotech-safety-2023` · paper · 2023 · Sociotechnical Safety Evaluation of Generative AI Systems — Laura Weidinger et al.；预印本；社会技术安全评估框架 https://arxiv.org/abs/2310.11986
- `usco-ai-copyright-2025` · report · 2025 · Copyright and Artificial Intelligence, Part 3: Generative AI Training (Pre-Publication Version) — U.S. Copyright Office；官方报告（2025-05-09 预发布版）；生成式 AI 训练与版权 https://www.copyright.gov/ai/

## 技术演进上下文

- 阶段「前沿探索」：2025–2026 前沿关注缩放律外推的可信度与拟合 uncertainties、LLM 辅助系统综述与文献筛选的风险、Agent 自动化实验的可审计性、模型评估的可复现性（私有 API 与版本漂移）、数据许可与双重用途审查，以及在开放科学与安全控制之间建立分级发布规范。（局限：自动化研究与 LLM 辅助综述带来幻觉引用、选择性综合与责任归属问题，尚无成熟标准。）
- 阶段「开放问题」：开放问题包括：小规模缩放律在何种区间、指标与数据分布下能可靠外推到前沿规模；如何为 LLM 驱动的研究自动化建立可审计的假设—证据链与复现标准；模型卡/数据卡是否真正改变下游风险决策；以及双重用途研究与开放科学之间如何制定可操作的发布阈值与审查流程。（局限：这些问题涉及方法学、激励结构与制度设计，缺少跨学科长期数据与统一评估。）

## 岗位路径出现位置

- 大模型算法研究员（`researcher`）：进阶 · 科学产出与伦理
- AI 评估与安全工程师（`eval-safety`）：进阶 · 研究质量与证据

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

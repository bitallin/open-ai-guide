# AI 评估与安全工程师职业指南 · 岗位调研日志

## 调研范围与方法

- 调研日期：2026-12-26。检索对象为 2026-12 可访问的企业官方招聘 ATS/页面原文：Anthropic、OpenAI、Cohere、Perplexity 与 Scale AI 的官方 Greenhouse/Ashby 招聘接口与岗位页；以官方发布原文为一手证据，不使用第三方聚合页、搜索摘要、薪资传闻或单一公司年限证明职责与门槛。
- 岗位识别不按 title 字面：同时检索 Evaluations / Evaluation Engineer、AI Safety / Safeguards、Red Team / Cyber / Bio Safety、Preparedness / Frontier Assurance、Trust & Safety Data Scientist、Model Evaluation、Safety Tooling / Data、Answer Quality & Evals、Enterprise Agent Evals / Trust & Governance、Platform Safety 等方向，按“实际负责评估科学、安全测量、防御验证、平台门禁与治理证据中的哪一段问题”归类。
- 证据分级：A 级 = 官方岗位正文可读且含具体职责/条件（本指南 30 条，来自 5 家组织）；B 级 = 仅见岗位名或方向，不用于推断层级/年限；论文、预印本、官方文档、标准与公开技术资料只用于机制、趋势和开放问题，不用于证明招聘门槛。
- 数据文件：`output/research/eval-safety-jobs-selected.json` 保存 30 条岗位元数据与正文；原始 ATS 拉取保存在 `output/research/{anthropic-gh,openai-ashby,cohere-ashby,scaleai-gh,perplexity-ashby}.json`（`output/` 不入库）。`src/data/careers/eval-safety-profile.json` 中 `J-ES-01`–`J-ES-30` 与之逐条对应。
- A 级样本构成：Anthropic 11、OpenAI 10、Cohere 4、Scale AI 2、Perplexity 3；覆盖前沿模型实验室、模型评估服务商、企业搜索/Agent 产品公司。样本是 2026-12 的截面，不代表全行业所有岗位。

## 30 条 A 级岗位样本

| ID | 组织 | 岗位原文 | 可核验职责信号 | 特定条件（不外推） |
| --- | --- | --- | --- | --- |
| J-ES-01 | anthropic | [Cyber Evaluations Engineer](https://job-boards.greenhouse.io/anthropic/jobs/5406367008) | 设计并运行网络领域能力、uplift 与安全评估；发布前执行护栏鲁棒性测试；把政策红线转成检测探针与分层滥用检测架构，并量化 precision/coverage。 | cyber 领域专岗；要求把评估结果转化为生产检测架构，而不只写报告。 |
| J-ES-02 | anthropic | [ML/Research Engineer, Safeguards](https://job-boards.greenhouse.io/anthropic/jobs/4949336008) | 开发大规模滥用与异常行为分类器、合成数据管线与跨会话监测；为 agentic 产品建立威胁模型和测试环境，评估提示注入缓解。 | 偏安全工程/ML 混合岗；跨会话协同攻击与影响行动是团队特定风险重点。 |
| J-ES-03 | anthropic | [Red Team Engineer, Safeguards](https://job-boards.greenhouse.io/anthropic/jobs/5501564008) | 跨产品面执行对抗测试，设计组合多种利用技术的“全杀伤链”攻击；为 agent、工具使用与新交互范式研究自动化测试框架。 | 高级红队专岗；强调 kill chain 与真实威胁演员模拟，不是通用模型评测。 |
| J-ES-04 | anthropic | [Research Engineer, Post-Training Model Evaluations](https://job-boards.greenhouse.io/anthropic/jobs/5198255008) | 负责生产模型评估组合的设计与优化，实时监控训练中评估 fleet，调查回退并向训练团队提出干预建议，建设 dashboards、告警与报告。 | 偏 post-training 评估科学；要求在线训练监控与评估组合治理，而非仅跑公开基准。 |
| J-ES-05 | anthropic | [Research Engineer, Visual Safety](https://job-boards.greenhouse.io/anthropic/jobs/5503602008) | 端到端保障视觉能力安全：图像越狱、提示注入与对抗扰动红队，把发现转成训练数据/安全训练，并与分类器、政策和产品协作。 | 视觉安全专岗；多模态攻击与训练闭环是公司特定重点。 |
| J-ES-06 | anthropic | [Research Scientist/Engineer, Biological Safety](https://job-boards.greenhouse.io/anthropic/jobs/5066977008) | 设计运行生物领域能力评估并转成部署建议；与内外部威胁建模专家构建分类器训练与评估数据，优化对抗鲁棒性与低误报率，建设可重复工具管线。 | 生物安全专岗；需要领域专家参与威胁建模，通用评测背景不能直接替代。 |
| J-ES-07 | anthropic | [Safeguards Enforcement Analyst, CBRNE Evaluations](https://job-boards.greenhouse.io/anthropic/jobs/5498583008) | 拥有并执行 CBRNE 模型评估路线图，按政策、新兴威胁与真实执法信号排优先级；发布前运行评估、识别回退并设计数据集与评分标准。 | 偏执法/政策运营的分析岗；CBRNE 领域知识与政策判断是特定要求。 |
| J-ES-08 | anthropic | [Staff+ Software Engineer, Platform Safety](https://job-boards.greenhouse.io/anthropic/jobs/5458794008) | 建设模型访问控制、身份与企业验证、可信访问项目及跨产品授权/执行服务，在扩大先进能力可用范围的同时守住安全边界。 | 平台/身份基础设施岗；与模型评估相邻，侧重访问策略执行而非基准设计。 |
| J-ES-09 | anthropic | [Staff+ Software Engineer, Safeguards Evals](https://job-boards.greenhouse.io/anthropic/jobs/5477379008) | 研究评估方法：生成代表性测试数据、模拟真实用户行为、验证评分准确性；研究多轮、工具、长上下文、用户多样性对安全行为影响；建设 agentic 调查评估 harness 并识别覆盖缺口。 | 高级评估工程岗；明确覆盖多轮/工具/长上下文与评分器有效性验证。 |
| J-ES-10 | anthropic | [Staff+ Software Engineer, Safeguards Model Releases](https://job-boards.greenhouse.io/anthropic/jobs/5505736008) | 为每次前沿模型发布配置、验证并在自有产品、API 与云伙伴上推出安全护栏；调查发布事件并确保同一护栏跨平台一致。 | 发布工程/运营岗；侧重跨平台部署、配置验证与事故响应，而非研究新指标。 |
| J-ES-11 | anthropic | [Technical Program Manager, External Evaluators](https://job-boards.greenhouse.io/anthropic/jobs/5479122008) | 端到端运营外部评估者项目：从范围界定、合同、准入、信息访问到发布报告；制定分级合作与信息访问政策，协调研究、安全、法务与 IT 做有记录的访问决策。 | 第三方评估项目运营岗；强调独立性、信息访问风险与跨部门流程，不是纯技术评估。 |
| J-ES-12 | openai | [Data Scientist, Safety](https://jobs.ashbyhq.com/openai/90c711dc-5f50-46e3-a5ab-82359a56d683) | 测量产品中有害/滥用行为，检测欺诈、操纵与协同滥用；评估改进安全分类器、规则、缓解系统与人工审核流程；设计实验和因果分析、prevalence estimator、监控与领导决策框架。 | 数据科学/测量岗；强调发生率估计、因果影响与业务决策，而非单点 benchmark。 |
| J-ES-13 | openai | [Software Engineer, API Safety](https://jobs.ashbyhq.com/openai/990397de-c00c-4577-b093-d8c82b4e9145) | 建设安全控制 dashboard 与客户可观测 API，把值得信任的安全能力扩展到新场景与部署环境；与研究/合规团队共建缓解措施，并对高流量 API 上的可用性、延迟与扩展性负责。 | 安全平台工程岗；高流量 API 的可靠性/延迟是公司特定约束。 |
| J-ES-14 | openai | [Researcher, Multimodal Safety](https://jobs.ashbyhq.com/openai/ceef522f-2ee2-49c7-b3a0-2a227e759a72) | 推进文本、视觉与音频多模态安全研究，建设 VLM 安全评估、后训练与干预，把感知与语义理解连接到安全行为，并与设备/产品团队落地。 | 多模态安全研究岗；覆盖视觉、音频与嵌入式场景，要求多模态建模背景。 |
| J-ES-15 | openai | [Red Team - Cyber](https://jobs.ashbyhq.com/openai/badafdf8-116b-4849-b848-2f20a3ff2732) | 设计运行网络能力与护栏评估，涵盖政策遵循、正确拒答、过度拒答、越狱韧性；用任务脚手架与多步工作流测量 attacker uplift，区分 benchmark 失败与真实风险，并建设自动化测试基础设施。 | 网络红队专岗；强调 practitioner uplift、过度拒答与真实世界可行性判断。 |
| J-ES-16 | openai | [Software Engineer, Safety Engineering](https://jobs.ashbyhq.com/openai/9371f837-70ef-4387-a4b7-70f252b04aa5) | 建设全栈内部工具提升模型安全与可靠性，重点覆盖心理健康与脆弱用户保护；把政策、数据与训练/评估反馈回路连接起来，提升定位和修复安全问题的速度。 | 安全工程工具岗；心理健康/脆弱用户保护是该团队特定方向。 |
| J-ES-17 | openai | [Researcher, Agent Safety, Training and Evaluations](https://jobs.ashbyhq.com/openai/e1cc86e5-b56c-49c0-a4a6-8cf766c27281) | 训练并评估前沿模型以减少有害或不对齐的 agent 行为；从真实事故中挖掘可重复安全信号，建设可扩展测量、数据处理与评估系统，与后训练/预训练/监督团队落地缓解。 | Agent 安全研究与评估岗；强调事故到可复现评估集的闭环与训练干预。 |
| J-ES-18 | openai | [Research Program Manager, Frontier Assurance](https://jobs.ashbyhq.com/openai/356c5dca-472d-458e-826e-51d923e93eaa) | 设计运行前沿模型与护栏的第三方评估项目，包括独立评估、对抗测试与嵌入式审计；定义评估问题、范围、访问、时间表与交付物，优先考虑独立性、专业性与视角多样性。 | 项目/研究管理岗；第三方评估治理、访问与独立性是核心，不是内部跑分。 |
| J-ES-19 | openai | [Data Scientist, Preparedness](https://jobs.ashbyhq.com/openai/bd1ac97f-20f9-4727-9f92-7064035a416f) | 以实验、因果与观察性推断设计不完美数据下的稳健测量；把分析转化为可落地缓解，面向准备度/前沿风险做跨职能决策支持。 | 准备度评估的数据科学岗；高利害领域测量与因果推断是核心要求。 |
| J-ES-20 | openai | [Researcher, Safety Training Evals](https://jobs.ashbyhq.com/openai/99d92063-fe22-45ba-a5a1-1cca05b9ab88) | 负责安全训练评估 roadmap：设计验证能捕捉真实长程失败的前沿语言模型评估；建设测试集与评分方法，使用压力测试与自动红队发现覆盖缺口，追踪训练全过程回退并让评估可复现、可比较。 | 安全训练评估研究岗；要求贯穿训练全周期，并强调长程/真实失败与评分方法。 |
| J-ES-21 | openai | [Research Lead, Jailbreak Robustness](https://jobs.ashbyhq.com/openai/dab4b0b9-4405-462a-950e-d125746198d6) | 负责前沿发布测试计划与跨团队优先级；运行自适应红队战役，复现成功越狱并判断是否暴露更广泛弱点，按严重度与普适性排序，跟踪修复与回归测试，同时检查缓解是否推高正常请求拒答。 | 红队测试负责人；强调发布节奏、严重度分级、修复闭环与误拒权衡。 |
| J-ES-22 | cohere | [Senior Research Scientist, Model Evaluation](https://jobs.ashbyhq.com/cohere/830c613b-d4bf-4673-ab33-46ccc12cc415) | 创建推动能力边界的评估基准，与跨职能团队把模型反馈转成可信、可重复评估；研究 LLM 裁判训练、LLM 合成数据管线与评估效率，建设可扩展分析工具。 | 研究型评估岗；新基准与 LLM 裁判/合成数据研究是特定重点。 |
| J-ES-23 | cohere | [Senior Member of Technical Staff, Safety and Security for Agents](https://jobs.ashbyhq.com/cohere/1f7cc5e6-5f31-40d8-ad49-fe22c98a3ea4) | 面向 agent 的安全与保障，要求评估实验的强统计能力、数据收集与人工标注设计、数据质量/偏差分析、鲁棒性与泛化评估，并与模型训练/安全团队协作。 | 资深技术岗；统计、数据收集与 agent 安全交叉，要求较高独立研究能力。 |
| J-ES-24 | cohere | [Data Annotation Specialist, Safety](https://jobs.ashbyhq.com/cohere/0cf19dbd-bfa9-425f-a357-e2bd874bb489) | 按细粒度指南审核复杂敏感内容，识别并管理个人偏见，对内容评估给出清晰理由；覆盖内容审核、信任与安全、LLM 评估、质量保证与红队经验。 | 偏标注/运营的岗位；情绪韧性与社会文化判断是特定要求，非必需工程背景。 |
| J-ES-25 | cohere | [Senior Research Engineer - Safety Tooling and Data](https://jobs.ashbyhq.com/cohere/2d4d224f-94d4-40ce-88d5-5d340bc0da4e) | 建设可频繁低摩擦生成与标注的数据管线、支持并行实验的数据基础设施；制定数据验证与分析标准、识别数据来源与基准覆盖缺口，并沉淀为团队规范。 | 安全数据/工具工程岗；强调持续数据管线、验证标准与覆盖缺口。 |
| J-ES-26 | scaleai | [Machine Learning Research Scientist, Evaluations](https://job-boards.greenhouse.io/scaleai/jobs/4728014005) | 开发严谨评估与诊断方法揭示前沿模型/agent 失败位置与原因（根因分析），定义评估驱动开发的最佳实践，并把失败分析转成模型下一代改进输入。 | 研究服务型评估岗；强调根因诊断、失败模式刻画与对基础模型实验室的反馈。 |
| J-ES-27 | scaleai | [Research Scientist, AI Safety and Alignment](https://job-boards.greenhouse.io/scaleai/jobs/4675684005) | 开展 AI 安全与对齐研究，把模型行为、评估与缓解连接起来，与前沿实验室和公共部门合作。 | 偏安全对齐研究的科学家岗；研究产出与外部合作比重高。 |
| J-ES-28 | perplexity | [Member of Technical Staff (Answer Quality & Evals)](https://jobs.ashbyhq.com/Perplexity/7755eb0a-0f51-4286-b75e-591e44c741bc) | 建设共享评估基础设施支撑可靠运行、结果分析与产品/模型决策；建设回放与分析生产 agent trace 的平台复现行为、诊断失败，并规模化处理、存储、监控交互/trace/评估数据。 | 应用评估平台岗；回放生产 trace 与回答质量是产品特定要求。 |
| J-ES-29 | perplexity | [Member of Technical Staff (Software Engineer, Enterprise Agent Evals & Efficiency)](https://jobs.ashbyhq.com/Perplexity/f3814af2-55a3-49a5-b0cb-67199a2a45fb) | 构建跨连接应用、代表数据、用户角色与权限的真实企业评估环境，拥有评估基础设施、任务集与自动评分器并用人评校准；分析轨迹与生产失败，改进 harness、工具与技能。 | 企业 agent 评估工程岗；环境构建（角色/权限/连接应用）与效率是特定要求。 |
| J-ES-30 | perplexity | [Member of Technical Staff (Software Engineer, Enterprise Trust & Governance)](https://jobs.ashbyhq.com/Perplexity/63785f62-07ac-4dc5-8f68-57779dddb1f3) | 建设企业身份与配置（SSO/SAML/OIDC、SCIM）、细粒度权限平台、审计日志/管理 API、模型可用性与成本控制、分阶段发布与使用分析。 | 企业治理平台工程岗；身份、权限与审计 API 是特定实现方向。 |

## 职责簇与主要观察

1. **评估科学、测量与基准设计**：Anthropic Post-Training Model Evaluations（J-ES-04）管理生产中评估组合、训练中 fleet 监控、回退调查与告警；Safeguards Evals（J-ES-09）研究代表性测试数据、评分准确性、多轮/工具/长上下文/用户多样性影响与 agentic 调查 harness；OpenAI Safety Training Evals（J-ES-20）强调贯穿训练过程的长程真实失败、自动红队、可复现与可比性；Cohere Model Evaluation（J-ES-22）与 Scale AI Evaluations（J-ES-26）强调新基准、LLM 裁判、合成数据与根因诊断。共同点是把评估当作“构念—数据—评分器—统计—决策”的测量系统，而不是跑公开榜单。
2. **人评、标注质量与 LLM 裁判**：Cohere Data Annotation Specialist（J-ES-24）负责细粒度指南、复杂敏感内容审核、偏见管理与理由说明；Cohere Agent Safety & Security（J-ES-23）要求评估实验统计、数据收集与人工标注设计、质量/偏差分析；OpenAI Safety Training Evals（J-ES-20）与 Cohere Model Evaluation（J-ES-22）都涉及 LLM 裁判/合成数据与评分方法验证；Anthropic Safeguards Evals（J-ES-09）明确“验证评分准确性”。人评与自动裁判不是替代关系，而是混合治理与元评估关系。
3. **专项能力、生成与 Agent 评估**：OpenAI Agent Safety, Training and Evaluations（J-ES-17）从真实事故挖掘可重复安全信号、建设可扩展测量与数据处理并推动训练缓解；OpenAI Multimodal Safety（J-ES-14）与 Anthropic Visual Safety（J-ES-05）分别覆盖视觉/音频/多模态与视觉越狱/注入/对抗扰动；Perplexity Answer Quality & Evals（J-ES-28）建设共享评估基础设施、回放生产 agent trace；Perplexity Enterprise Agent Evals & Efficiency（J-ES-29）构造跨连接应用、角色与权限的真实企业环境、任务集与自动评分器并用人评校准；Anthropic Safeguards Evals（J-ES-09）覆盖多轮/工具/长上下文。Agent 评估的核心是环境、轨迹、终态、权限与可复现性。
4. **风险分类、红队与安全测量**：Anthropic Cyber Evaluations（J-ES-01）、Biological Safety（J-ES-06）、CBRNE Evaluations（J-ES-07）、Red Team Engineer（J-ES-03）与 OpenAI Red Team - Cyber（J-ES-15）、Research Lead Jailbreak Robustness（J-ES-21）共同覆盖领域能力/uplift、护栏鲁棒性、全杀伤链、自适应红队、严重度与普适性排序、修复闭环与误拒权衡。OpenAI Data Scientist, Safety（J-ES-12）与 Data Scientist, Preparedness（J-ES-19）要求发生率估计、因果与观察性推断、不完美数据下的稳健测量和跨职能决策。
5. **防御、控制、安全案例与 Assurance**：Anthropic Safeguards Model Releases（J-ES-10）负责跨平台护栏配置、验证、发布与事件调查；Platform Safety（J-ES-08）建设模型访问控制、身份与企业验证；OpenAI API Safety（J-ES-13）建设安全控制 dashboard 与客户可观测 API；OpenAI Frontier Assurance（J-ES-18）运营第三方独立评估、对抗测试与嵌入式审计；Scale AI AI Safety and Alignment（J-ES-27）把行为研究、评估与缓解连接。岗位要求从“发现风险”推进到“证明部署声明是否有证据支持”。
6. **评估平台、数据与发布运营**：Perplexity（J-ES-28/29）、Cohere Safety Tooling and Data（J-ES-25）、Anthropic Safeguards Model Releases（J-ES-10）与 OpenAI Safety Engineering（J-ES-16）体现评测 harness、trace 回放、数据管线、低摩擦标注、数据验证标准、覆盖缺口、事故定位与修复反馈、发布配置验证与跨平台一致性。评估工程需要平台语义与运营闭环，而不仅是离线脚本。
7. **治理、外部问责与合规证据**：Anthropic External Evaluators（J-ES-11）运营外部评估者项目的范围、合同、准入、信息访问与报告，制定分级合作与信息访问政策；OpenAI Frontier Assurance（J-ES-18）强调独立性、专业性与视角多样性；Perplexity Enterprise Trust & Governance（J-ES-30）建设 SSO/SAML/OIDC、SCIM、细粒度权限、审计日志/管理 API、模型可用性与成本控制、分阶段发布与使用分析。治理不再是附录，而是评估证据与发布条件的组成部分。
8. **跨岗位边界**：同一组织常同时配置对齐研究、安全训练、Agent Harness、安全平台、法务/政策与数据分析角色。评估与安全工程师可以定义测量、验证防御/控制、维护证据链与安全案例、设计门禁与审计接口，但不替代训练算法、生产 SLA、权限落地、法律意见或事故处置；这一边界写入 `profile.boundaries` 的 7 个相邻角色与 `sources` 页面。

## 行业通用能力 vs 公司/岗位特定条件

### 行业通用能力（跨样本重复出现，并与论文/标准互证）

1. **测量与构念操作化**：把“更强、更安全、更对齐”拆成任务分布、威胁模型、成功判据、切片、误差与阈值；先问决策用途，再选基准与指标。
2. **基准生命周期与评测工程**：覆盖/难度/饱和、污染检测、私有留出、版本化、滚动更新、配置可复现、运行 manifest 与报告透明；对应 [HELM](source:helm-2022)、[MMLU](source:mmlu-2020)、基准污染与“基准如软件”研究（[Benchmarks as Software](source:benchmarks-as-software-2026)、[Benchleaking](source:benchleaking-2026)）。
3. **统计推断与不确定性**：置信区间、配对比较、多重比较、功效/样本量、运行方差与噪声底；对应 [Adding Error Bars to Evals](source:errorbars-2024) 与 2026 年裁判方差/聚合研究（[Pinned and Still Unstable](source:judge-verdict-variance-2026)、[Trustworthy Method Comparison](source:judge-aggregation-2026)）。
4. **人评与裁判体系**：rubric、标注指南、标注者选择/培训/质控、一致性统计（κ/α）、盲评/随机化、LLM 裁判位置/冗长/自我偏好、元评估与多裁判聚合、人工抽检；对应 [MT-Bench](source:mtbench-2023)、[Chatbot Arena](source:arena-2024)、[JudgeBench](source:judgebench-2024) 与位置偏差研究（[Judging the Judges](source:judging-the-judges-2025)）。
5. **专项能力与 Agent 评估**：知识/推理、代码/数学、长上下文、开放生成、RAG/忠实性/引用、Agent 环境/轨迹/终态、pass@k 与 pass^k、成本与部分完成、计算机使用与多 Agent；对应 [Inspect](source:inspect-docs)、[lm-evaluation-harness](source:lm-eval-harness-docs)、[AgentDojo](source:agentdojo-2024)、[OS-Harm](source:os-harm-2025)。
6. **安全测量与红队**：危害/风险分类、领域能力与 uplift、越狱/多轮/自适应攻击、提示注入/投毒/数据外泄/多模态攻击、ASR 与安全裁判、误拒/安全完成率、严重度分级与修复复测；对应 [HarmBench](source:harmbench-2024)、[JailbreakBench](source:jailbreakbench-2024)。
7. **防御验证、AI 控制与 Assurance**：安全训练、护栏/分类器、纵深防御/监控/重采样、残余风险与共同原因、安全案例/系统卡/动态 assurance、可扩展监督与 CoT 可监控性；对应 [AI Control](source:ai-control-2024)、[Ctrl-Z](source:ctrl-z-2025)、[SHADE-Arena](source:shade-arena-2025)、[Safety cases for frontier AI](source:safety-cases-frontier-2024)、[Dynamic safety cases](source:dynamic-safety-cases-2024) 与 [A sketch of an AI control safety case](source:control-safety-case-2025)。
8. **治理、外部问责与合规证据**：EU AI Act、NIST AI RMF/800-1、ISO/IEC 42001、OWASP LLM Top 10、前沿安全框架、第三方评估/外部审计、事件响应、隐私删除验证与访问控制；对应 [EU AI Act](source:eu-ai-act-2024)、[NIST AI RMF](source:nist-ai-rmf)、[NIST AI 800-1](source:nist-ai-800-1-2025)、[ISO/IEC 42001](source:iso-42001-2023)、[OWASP Top 10 for LLM Applications](source:owasp-llm-top10-2026)、[Anthropic RSP](source:anthropic-rsp-2026) 与 frontier safety frameworks 评估（[Evaluating AI Providers' Frontier Safety Frameworks](source:frontier-safety-frameworks-eval-2025)）。
9. **研究诚信与技术判断**：预注册/可复现/统计审读、证据分级与二手转述识别、可解释性证据边界（机制/行为证据能否作发布门禁）、风险—成本权衡与跨团队决策记录；对应 [Inspect](source:inspect-docs) 的可复现实验配置与 [NIST AI 800-1](source:nist-ai-800-1-2025) 的证据化风险管理。

### 公司/岗位特定条件（不得写成全行业硬门槛）

- **领域专长**：Cyber（J-ES-01/15）、Bio（J-ES-06）、CBRNE（J-ES-07）、视觉/多模态（J-ES-05/14）、心理健康与脆弱用户（J-ES-16）、Agentic alignment/计算机使用（J-ES-17/29）、企业身份与权限（J-ES-08/30）等；同一通用评估岗不等于可替代领域专家。
- **组织与产品形态**：Anthropic（Safeguards/Alignment/Platform Safety/External Evaluators）、OpenAI（Safety Systems/Preparedness/Frontier Assurance/Red Team）、Cohere（Model Evaluation/Agent Safety/Safety Tooling & Data）、Scale AI（评估研究服务/安全对齐）、Perplexity（Answer Quality/Enterprise Agent Evals/Trust & Governance）。不同组织的风险容忍度、发布节奏、客户与辖区差异大。
- **工程栈与平台**：Python、SQL/数据管线、评估 harness（Inspect/lm-eval-harness 等）、模型 API/推理、云/容器/沙箱、可观测性、身份/权限（SSO/SAML/OIDC、SCIM、审计日志）与企业环境集成；这是团队实现方向，不等价于所有岗位必须掌握同一栈。
- **职级/年限/学历**：Senior/Staff+、SWE 或 research 背景、PhD/硕士等在多条样本中出现；地点（SF/NYC/Seattle/Toronto/London/Canada 等）、现场/远程、薪酬/股权、签证/背景审查与保密属于招聘条件，不是能力门槛。
- **研究产出偏好**：NeurIPS/ICML/ICLR/ACL/EMNLP/SaTML 等评估/安全/对齐/机制解释论文或等效工程/治理影响是加分信号；并非统一硬门槛，不能把单一实验室的发表文化外推到行业。
- **业务与风险重点**：前沿大模型、企业 Agent、搜索/回答引擎、开放权重、医疗/心理健康、儿童安全、网络/生物安全等会改变优先级与证据标准；公司特定框架/内部系统/工具链不应写进初学者的必学清单。

## 趋势证据与判断边界

- **从排行榜分数到决策级证据**：岗位反复出现“评估组合支持发布决定、回退调查、门禁、独立评估、审计证据”；对应 [HELM](source:helm-2022) 的整体评估、[EvalSafetyGap](source:evalsafetygap-2026) 对评估—安全失败的框架化，以及 2026 年裁判/基准噪声研究。指南把“能否支持具体部署声明”作为评估设计的起点（ESE-C01/C34/C54/C55，F1）。
- **Agentic 与长程环境评估成为主战场**：J-ES-09/17/28/29 覆盖多轮、工具、长上下文、真实 agent trace 回放与企业角色/权限环境；[AgentDojo](source:agentdojo-2024)、[OS-Harm](source:os-harm-2025) 与 [SHADE-Arena](source:shade-arena-2025) 提供环境化评估、注入与破坏/监控测试；F2/F6 将其标为主流/试点，同时强调终态判据、轨迹可观测与可复现环境仍是瓶颈。
- **裁判方差、心理测量与多裁判聚合**：J-ES-09/20/22/24 要求验证评分准确性、裁判训练与标注质量；[Pinned and Still Unstable](source:judge-verdict-variance-2026) 与 [Trustworthy Method Comparison](source:judge-aggregation-2026) 把组内方差、顺序/批次/聚合效应推到中心，推动多裁判聚合、噪声底与置信区间报告（ESE-C04/C10/C13/C14，F3）。
- **连续基准、污染加速与“基准如软件”**：J-ES-04/20/22/26 要求新基准、真实失败与可重复比较；[Benchmarks as Software](source:benchmarks-as-software-2026) 主张持续维护基准，[Benchleaking](source:benchleaking-2026) 报告污染从后训练扩散到预训练基座的风险；指南将污染探针、时间切分、盲测与基准退役写入 ESE-C05/C06/C47 与 F4。
- **前沿安全框架与治理制度化**：J-ES-07/11/18/21/30 覆盖政策红线、外部评估者运营、独立评估、跨平台发布与身份权限审计；[Anthropic RSP](source:anthropic-rsp-2026)、[Evaluating AI Providers' Frontier Safety Frameworks](source:frontier-safety-frameworks-eval-2025)、[EU AI Act](source:eu-ai-act-2024)、[NIST AI 800-1](source:nist-ai-800-1-2025) 与 [ISO/IEC 42001](source:iso-42001-2023) 给出阈值、证据与管理体系要求，但阈值可测性、独立复核与跨辖区差异仍在演化（ESE-C41/C42/C43，F5）。
- **AI 控制、CoT 可监控性与安全案例**：J-ES-03/10/17/21 要求全杀伤链、发布配置验证、真实事故闭环与严重度排序；[AI Control](source:ai-control-2024)、[Ctrl-Z](source:ctrl-z-2025)、[Safety cases for frontier AI](source:safety-cases-frontier-2024)、[Dynamic safety cases](source:dynamic-safety-cases-2024) 与 [Control safety case](source:control-safety-case-2025) 把“监控—重采样—审计—残余风险—监测触发”组织为 assurance 论证；F7/F8 标为试点，避免把单次控制实验结果当作部署保证。
- **评估感知、沙袋、欺骗与可扩展监督证据**：J-ES-19/21 指出不完美数据与严重度判断需要稳健测量；研究前沿对评估感知/欺骗/策略性遗漏仍缺统一测量标准，F9 标为观察且要求可证伪对照（ESE-C29/C37/C53）。
- **多模态、语音与视觉注入评估**：J-ES-05/14 将视觉越狱、提示注入、对抗扰动与图像/音频/嵌入式安全列为专门职责；F10 标为观察，强调跨模态攻击面、感知—语义连接与数据/训练闭环，不把文本越狱结论直接外推到多模态。
- **外部问责与证据包**：J-ES-11/18/30 的外部评估者、独立审计与企业治理岗位说明“证据链、访问控制、利益冲突、负面结果披露、审计日志”已成为单独能力；指南将其映射到 ESE-C43/C44/C47 与 F5/F8。

## 国内领先企业补充观察（腾讯官方招聘 API，2026-12-27 复核）

为避免样本只覆盖英文前沿实验室与评估服务商，另通过腾讯招聘官方 API（`careers.tencent.com/tencentcareer/api/post/Query` 与 `ByPostId`）按“评测 / 安全 / 红队”等关键词检索，并逐条读取 8 条岗位正文作为**国内对照补充**。这 8 条来自腾讯官方接口、可点击核验，但不计入 `profile.evidence` 的 30 条 A 级核心样本（保持 30 条模型证据口径一致），也不用于设置行业硬门槛。接口返回的模糊命中总数（如“评测”72 条）未去重、含跨领域岗位，不作为统计推断。

| 岗位（组织，地点，更新） | 官方链接 | 职责信号 | 与英美样本的差异/边界 |
| --- | --- | --- | --- |
| MaaS模型评测高级工程师（腾讯云，深圳，2026-11-30） | [官方岗位页](https://careers.tencent.com/detail.html?postId=2094265700456771584) | 负责 MaaS 产品质量保障与模型评测体系、评测集、评测工程化/平台；跟踪 SWE-bench/HumanEval/MMLU/AgentBench 与业界模型；要求 Python、评测方法、Bench 接入。 | 评测嵌在云产品质量与工程化体系中；偏平台/工具与基准接入，岗位名是“评测”而非“评估科学”。 |
| AI智能体评测高级工程师（腾讯，北京，2026-12-23） | [官方岗位页](https://careers.tencent.com/detail.html?postId=2054531247396532224) | 负责 WorkBuddy/CodeBuddy 的 LLM 与 Agent 评测体系、任务/端到端评测、Benchmark、评测集与执行器；要求 ReAct、Function Calling、Tool Use、Planning 与 Python/数据分析。 | 产品内 Agent QA 与评测算法混合；强调执行器/产品链路，而非独立第三方 assurance。 |
| AI评测负责人（Agent/大模型方向，腾讯电脑管家系列，深圳，2026-11-05） | [官方岗位页](https://careers.tencent.com/detail.html?postId=2115001234858622976) | 统筹模型/Agent/端到端评测与质量保障；建评测标准、指标、流程与自有 Benchmark；接入 CI 门禁与安全红线；规则判分、状态比对、LLM-as-Judge 与人工校准；线上 trace/Bad Case 回流回归集；明确要求 pass@k、pass^k、裁判校准与数据污染防治。 | 与英美评估负责人职责高度重叠，但更强调“评测驱动研发/CI 与产品决策”和团队管理；可作为国内“评测负责人”与评估科学交叉的强证据。 |
| 微信安全-大模型安全工程师（腾讯，深圳，2026-11-25） | [官方岗位页](https://careers.tencent.com/detail.html?postId=2070404304531013632) | 内容安全风控策略、风险识别规则、提示词注入/数据投毒防御、自动化红队评测体系、安全评估与回归测试、线上监控/灰度运营、Agent 调用链检测、水印与溯源。 | 安全岗与内容风控/策略运营结合，强调线上运营与落地；与 OpenAI/Anthropic 的领域安全评估、红队与安全案例分工不同。 |
| Agent安全专家（腾讯，深圳，2026-11-30） | [官方岗位页](https://careers.tencent.com/detail.html?postId=2094685239933841408) | Agent 安全产品架构、运行时 Guardrails 与沙箱隔离、提示词注入/未授权工具调用/行为漂移/凭据泄露拦截、MCP/工具供应链安全、自动化 Agent 红队；要求 IAM/应用安全/云原生安全背景。 | 更偏安全工程/平台架构（8 年经验），对应指南中 Agent Harness/安全工程相邻岗；本岗位应能定义评估与证据，而非替代安全架构实现。 |
| 混元Agent 后训练算法工程师（Red Team方向）（腾讯，北京，2026-12-24） | [官方岗位页](https://careers.tencent.com/detail.html?postId=2092600084561838080) | 职责正文为 Agent 基模训练数据质检/评测、数据 schema 与质检标准、SFT 流水线运维、数据实验与内部工具链、对抗性质量挑战；红队/CTF 背景优先。 | title 含 Red Team 但职责更偏训练数据与流水线质量；说明招聘 title 不能直接当作能力边界，需读正文。 |
| 腾讯云-AI Infra评测高级工程师（腾讯云，深圳，2026-12-03） | [官方岗位页](https://careers.tencent.com/detail.html?postId=2095048211722059776) | AI Infra 平台与 LLM 的精度、推理性能、长稳压测、平台功能/高可用评测；评测方法/评测集/体系；大规模评测流水线、容器沙箱隔离、自动化门禁、结果有效性检验与诊断；Agent/MCP 测试提效。 | 接近“AI Infra/评测平台工程师”边界；要求推理框架、量化与容器/K8s 背景，不要求安全案例或治理。 |
| 微信小程序-大模型评测工程师-智能体方向（腾讯，广州，2026-12-21） | [官方岗位页](https://careers.tencent.com/detail.html?postId=2089604837229641728) | 评测平台设计与大规模高频评测、Badcase 链路排查与归因、Agent 核心链路调优、反哺评测能力；要求后端/数据库/缓存/异步调度/分布式服务与 Agent 经验。 | 偏评测平台/后端工程与链路归因；与 Perplexity Answer Quality/Agent Evals 的平台化方向呼应。 |

国内补充观察的结论：国内头部企业公开岗位同样出现“评估体系/基准与污染/裁判校准/Agent 环境与 trace 回退/红队与安全策略/评测平台门禁”等通用能力，且对 pass@k、pass^k、LLM-as-Judge 校准、数据污染防治、线上 Bad Case 回流有明确要求；差异在于不少岗位嵌入质量保障、云产品、内容安全或后端平台组织，title/职责更偏工程化与线上运营，而英美核心样本更多显式承担测量科学、独立 assurance、第三方评估与治理证据。因此指南把这些通用能力写入核心模型，把平台/内容风控/安全架构等实现方向列为协作边界与特定条件，而不是按单一地区 JD 拼目录。

## 公开课程与技术资料对照

本次调研以 2026-12 可访问的官方岗位原文为一手证据，并用公开技术资料、论文、标准与课程大纲交叉校准。需要明确：高校公开课程通常覆盖经典测量/统计、机器学习安全/对齐或信息检索基础，但很少有课程完整覆盖“前沿模型评估工程 + 红队/控制 + 治理证据链”全链路；因此课程与文档只用于校准知识结构与深度，不作为招聘门槛或效果结论。

- [Inspect: Framework for Large Language Model Evaluations](source:inspect-docs)（官方文档）：可复现实验配置、数据集/评分器/运行记录与日志；对应 S0 评测 harness 与 ESE-C07/C46。
- [Language Model Evaluation Harness](source:lm-eval-harness-docs)（官方仓库）：任务模板、few-shot、指标聚合与版本化；对应 S0 基准执行与复现。
- [HELM](source:helm-2022)、[MMLU](source:mmlu-2020)（论文）：整体评估与静态知识基准的经典设计及其饱和/污染边界；对应 S0–S2。
- [Adding Error Bars to Evals](source:errorbars-2024)（论文）：评估统计、区间与设计；对应 S0/S7 的统计推断与审读。
- [NIST AI Risk Management Framework](source:nist-ai-rmf)、[NIST AI 800-1](source:nist-ai-800-1-2025)、[ISO/IEC 42001](source:iso-42001-2023)、[EU AI Act](source:eu-ai-act-2024)（标准/法规/报告）：风险管理、双重用途模型滥用风险、AI 管理体系与高风险/通用模型义务；对应 S5 治理映射与证据包。
- [OWASP Top 10 for LLM Applications](source:owasp-llm-top10-2026)（标准）：提示注入、数据泄露、供应链与过度代理等应用风险分类；对应 S3–S5 的威胁模型与 Agent 安全。
- [Anthropic Responsible Scaling Policy](source:anthropic-rsp-2026) 与 [Evaluating AI Providers' Frontier Safety Frameworks](source:frontier-safety-frameworks-eval-2025)（政策/论文）：前沿安全阈值、评估触发与框架比较；对应 ESE-C42/F5。
- 经典心理测量、项目反应理论与题目分析、软件测试与统计推断教材/课程：对应 ESE-C04/C10/C51 与 S0 测量基础；课程中的经典概念需要结合 LLM 噪声底、题目污染与裁判方差重新校准。

对照结论：课程/教材提供测量、统计、实验设计与安全基础；工业岗位额外要求基准生命周期、裁判元评估、多轮/Agent/多模态红队、控制与安全案例、发布门禁、第三方评估与合规证据。本指南按“评估科学基础 → 人评与裁判 → 专项/Agent 评估 → 风险与红队 → 防御/控制/assurance → Agent 安全与治理 → 平台/发布运营 → 研究诚信与技术判断”递进，避免把单一基准、单一裁判或单一法规条文当作岗位核心。

## 局限与不确定性

1. A 级核心样本是 2026-12-26 某时点可访问的 30 条岗位，另于 2026-12-27 抽查 8 条腾讯官方岗位作为国内补充；招聘页面会变动/下线，URL 与职责来自当次抓取，后续需复查有效性。
2. 30 条核心样本偏美国/加拿大/英国的前沿实验室、评估服务商与部分企业产品公司；国内仅有腾讯官方 API 的 8 条补充观察，中国其他企业、欧盟监管机构、传统行业与公共部门岗位未纳入同规模样本，不能代表全部地域、行业、资历、薪酬或学历标准。
3. A 级证据证明“岗位需求存在/职责描述”，不证明某项评估方法、基准分数或安全干预的普适效果、最优实现或面试标准答案；机制/效果判断必须结合论文、官方文档与自身复现。
4. 同一组织（如 Anthropic、OpenAI、Perplexity）有多条岗位，按职责模式归纳而非按公司计数投票；岗位样本中的年限、地点、技术栈和业务形态已单独标注为特定条件。
5. 2025–2026 年预印本/博客/治理文件仍可能变化；前沿专题标注证据等级、适用规模与失败条件，不把“论文峰值”或单一实验室实践当成通用生产结论。

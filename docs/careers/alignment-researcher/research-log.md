# 对齐与可解释性研究员职业指南 · 岗位调研日志

## 调研范围与方法

- 调研日期：2026-12-27。检索对象为 2026-12 可访问的企业官方招聘 ATS/页面原文：Anthropic（Greenhouse `anthropic`）、OpenAI（Ashby `openai`）、Redwood Research（Ashby `redwoodresearch`）、Goodfire（Greenhouse `goodfire`）、Scale AI（Greenhouse `scaleai`）与 Perplexity（Ashby `perplexity`）；以官方发布原文为一手证据，不使用第三方聚合页、搜索摘要、薪资传闻或单一公司年限证明职责与门槛。
- 岗位识别不按 title 字面：同时检索 Interpretability / Alignment / Research Scientist / Research Engineer / Alignment Interpretability / CoT Monitorability / Misalignment Monitoring / Safety Oversight / Agent Safety / Recursive Self-Improvement Safety / Empirical Researcher / Conceptual Reasoning / Research Fellow / AI Safety & Alignment / Model Behavior 等方向，按“实际负责对齐理论、行为/偏好、可扩展监督、机制可解释性、欺骗/控制、审计/治理中的哪一段问题”归类。
- 证据分级：A 级 = 官方岗位正文可读且含具体职责/条件（本指南 30 条，来自 6 家组织）；B 级 = 仅见岗位名或方向，不用于推断层级/年限；论文、预印本、官方技术报告与文档只用于机制、趋势和开放问题，不用于证明招聘门槛。
- 数据文件：`output/research/alignment/` 保存原始 ATS 拉取与筛选记录（`output/` 不入库）；`src/data/careers/alignment-profile.json` 中 `J-AR-01`–`J-AR-30` 与之逐条对应。原始 ATS 使用 2026-12-26/27 快照；部分 Anthropic 岗位为 expression of interest/人才储备或项目制入口，已在“特定条件”中标注。
- A 级样本构成：Anthropic 9、OpenAI 12、Redwood Research 3、Goodfire 3、Scale AI 2、Perplexity 1；覆盖前沿模型实验室、非营利/研究机构、可解释性研究公司与评估/数据服务商。样本是 2026-12 的截面，不代表全行业所有岗位。

## 30 条 A 级岗位样本

| ID | 组织 | 岗位原文 | 可核验职责信号 | 特定条件（不外推） |
| --- | --- | --- | --- | --- |
| J-AR-01 | anthropic | [Research Scientist, Interpretability](https://job-boards.greenhouse.io/anthropic/jobs/4980427008) | 以机制可解释性逆向训练模型，发现参数到算法/回路的映射；设计并推动可扩展到前沿模型的研究议程，把内部理解用于安全。 | 偏研究科学家轨道；要求能提出并验证机制假说，不只是运行可解释性工具。 |
| J-AR-02 | anthropic | [Research Engineer, Interpretability](https://job-boards.greenhouse.io/anthropic/jobs/4980430008) | 建设大规模可解释性显微镜与工具链：训练字典学习/跨层转码器、扩展推理与分析服务，用归因图等工具追踪模型内部计算。 | 偏研究工程；强调大规模训练/推理基础设施与跨团队工具复用，可解释性经验非硬门槛。 |
| J-AR-03 | anthropic | [Research Engineer / Scientist, Alignment](https://job-boards.greenhouse.io/anthropic/jobs/4631822008) | 围绕强大未来模型的风险开展探索性对齐实验，覆盖可扩展监督、AI Control、对齐压力测试与模型生物等方向，并与可解释性、后训练及前线红队协作。 | 研究/工程混合岗；聚焦 ASL-3/ASL-4 级未来风险，实验品味与安全判断是特定要求。 |
| J-AR-04 | anthropic | [[Expression of Interest] Research Engineer / Scientist, Alignment - London](https://job-boards.greenhouse.io/anthropic/jobs/4610158008) | 伦敦对齐团队意向登记：AI Control、对齐压力测试、模型生物与可扩展监督等方向；从模糊行为问题构造实验、干预与测量。 | 意向登记岗而非确认开放名额；地区与具体方向依团队需求决定。 |
| J-AR-05 | anthropic | [Research Engineer / Scientist, Pretraining Alignment](https://job-boards.greenhouse.io/anthropic/jobs/5506000008) | 研究预训练数据过滤/配比、预训练如何影响对齐泛化、预训练阶段对齐与安全评估、更安全架构；把技术产品化并与对齐/可解释性团队协作。 | 偏预训练—对齐交叉；要求大规模 ML/数据管线能力，不是纯机制解释岗。 |
| J-AR-06 | anthropic | [Anthropic Fellows Program, AI Safety & Security](https://job-boards.greenhouse.io/anthropic/jobs/5183044008) | 面向早期研究者的 4 个月全额资助项目：使用开源模型/API 完成与实验室优先方向一致的实证安全/对齐研究并产出公开成果，配导师与算力。 | 早期职业入口；不要求全部资历，强调研究潜力、公开输出与独立项目能力。 |
| J-AR-07 | anthropic | [Staff+ Research Scientist, Multi-Agent](https://job-boards.greenhouse.io/anthropic/jobs/4017544008) | 研究大规模多智能体训练、通信/记忆架构与组合激励，建设多 Agent 任务的严格量化评测；关注能力扩展同时保持安全。 | 偏 RL/多智能体系统研究；机制设计、大规模 RL 与小模型子代理是特定方向。 |
| J-AR-08 | anthropic | [Technical Enforcement Lead, Agentic Alignment & Frontier Technical Harms](https://job-boards.greenhouse.io/anthropic/jobs/5514581008) | 管理 Agentic Alignment 执行分析团队，制定检测/定义新型技术危害的规范与流程；理解模型训练、行为与失效，与对齐、情报、政策、法务和事故响应协作。 | 偏执行/政策运营管理岗；不训练模型或交付生产系统，但要求判断对齐研究证据。 |
| J-AR-09 | anthropic | [[Expression of Interest] Research Manager, Interpretability](https://job-boards.greenhouse.io/anthropic/jobs/4980436008) | 可解释性研究管理人才储备：带领机制可解释性研究、制定方向与标准、培养研究者并把发现用于安全。 | 意向登记/管理岗；当前以 IC 招聘为主，管理经验与研究方向判断是特定条件。 |
| J-AR-10 | openai | [Researcher, Alignment](https://jobs.ashbyhq.com/openai/941bad28-7abe-43c7-b20a-2bc7e5b3c6e8) | 围绕能力提升下的对齐与人类监督开展研究：从模糊行为问题形成假设、构建评测或干预、运行实验并判断证据支持什么。 | 通用对齐研究岗；强调能力扩展与人类监督两条支柱，写作与跨团队影响力重要。 |
| J-AR-11 | openai | [Researcher, Alignment CoT Monitorability](https://jobs.ashbyhq.com/openai/82492010-ea96-449d-9949-b726b1a22616) | 研究前沿推理模型思维链何时可被监控以支持可扩展监督：测量可监控性、训练干预如何影响可读性、构建评测并改进监控系统。 | CoT 可监控性专向；要求实证 ML 能力，CoT 可解释性经验欢迎但非必需。 |
| J-AR-12 | openai | [Researcher, Alignment Interpretability](https://jobs.ashbyhq.com/openai/d4983a0f-1004-4f27-94b3-e1a38c168c1a) | 发展机制可解释性技术理解深度网络内部表示，建设研究模型内部的规模化基础设施，并把理解用于强大 AI 系统的对齐与安全。 | 偏研究科学家/工程师；要求工程、定量与研究过程能力，2+ 年研究工程经验为岗位条件。 |
| J-AR-13 | openai | [Researcher, Misalignment Monitoring Lead](https://jobs.ashbyhq.com/openai/c955617d-f465-4f7a-b57c-98284fd14777) | 领导前沿模型失配监控研究：设计评估监控器有效性与失效模式的严格实验，分析误报/漏报，压力测试并改进监控系统。 | 资深研究领导岗；监控指标、误报/漏报与能力扩展下的可靠性是核心。 |
| J-AR-14 | openai | [Researcher, Safety Oversight](https://jobs.ashbyhq.com/openai/9b11373c-1643-4ea6-bbcd-033d5b8a0d3e) | 开发 AI 监控模型与人类—AI 协作方法，识别并缓解误用/失配；设计端到端红队管线测试安全系统鲁棒性，推动模型更好推理人类价值。 | 偏安全系统/可扩展监督；资深研究员需设定方向并跨 Trust & Safety、政策与法务协作。 |
| J-AR-15 | openai | [Researcher, Recursive Self-Improvement Safety](https://jobs.ashbyhq.com/openai/5a9e68f6-30b5-40c0-aa8c-c822c59140d0) | 面向递归自我改进风险：研究可扩展监督、自动化审计、失控风险缓解、发布前风险评估与控制措施，并转成制度化实践。 | 前瞻风险岗；需在风险尚未来临前做判断，自动化审计与超人类监督是关键主题。 |
| J-AR-16 | openai | [Researcher, Agent Safety, Oversight and System Mitigations](https://jobs.ashbyhq.com/openai/7d49af15-623e-476a-9d35-831c5c9c9bf5) | 设计并评估 Agent 系统级监督与缓解（审查、沙箱、权限边界），研究如何监督/约束/纠正日益自主的 Agent，并与 Codex harness 协作。 | Agent 安全工程与研究交叉；AI Control/安全背景欢迎但非必需，生产落地是特定要求。 |
| J-AR-17 | openai | [Researcher, Safety Training - Frontier Risks and Robustness](https://jobs.ashbyhq.com/openai/0503a31f-5550-44e8-bec3-99b493532000) | 构造真实高风险评估并用后训练塑造模型在复杂、模糊、对抗情境下的安全判断，使鲁棒性跨领域扩展。 | 偏安全后训练/评估；要求 LLM 后训练经验，安全经验优先但非硬门槛。 |
| J-AR-18 | openai | [Research Engineer / Research Scientist, Post-Training — Collective Alignment (User Signals)](https://jobs.ashbyhq.com/openai/ce15d226-65db-43f1-98ec-078e96a3a281) | 研究如何从嘈杂、有偏的真实用户反馈中学习对齐信号：奖励建模、RL 与后训练，做控制实验/消融并检验离线评估与线上行为差距。 | 偏偏好学习/后训练的数据与实验；不是纯机制可解释性岗，体现“对齐信号从哪来”的相邻方向。 |
| J-AR-19 | openai | [Researcher, Safety Training](https://jobs.ashbyhq.com/openai/2560ed50-5535-42b8-b069-9ebc28ce7493) | 研究 RLHF、RLAIF、DPO、PPO、偏好优化、对抗训练、合成数据与可扩展监督，分析欺骗、谄媚、过度拒答等行为并落进产品。 | 安全后训练通用岗；强调从模糊安全问题上定义研究计划、训练干预与评测。 |
| J-AR-20 | openai | [Researcher, Frontier Risk Mitigations](https://jobs.ashbyhq.com/openai/ac371165-c2b3-4289-9e97-0abc68287b91) | 把可解释性、控制与对齐技术转成前沿风险缓解：识别新兴风险、构建评估、设计可执行且可扩展的安全缓解，并跨领域协作。 | 准备度团队缓解岗；明确把解释/控制/对齐方法组合成端到端安全栈。 |
| J-AR-21 | openai | [Researcher, Frontier Robustness](https://jobs.ashbyhq.com/openai/ff2490f4-84db-4c2e-b41f-8247e5613601) | 研究前沿系统在沙箱、研究基础设施与工具可达服务中的失效模式：模型如何逃逸、通过未授权渠道通信或规避监控；把发现转为防御与威胁模型。 | 偏安全/控制与前沿系统安全；与 AI Control、监控规避和红队相邻，要求安全判断。 |
| J-AR-22 | redwood | [Empirical Researcher](https://jobs.ashbyhq.com/redwoodresearch/2e2c2638-6c2e-47b6-bf63-4ba5df82268b) | 设计并运行前沿语言模型实验评估 AI 风险、测试安全措施；需熟悉 AI 安全威胁模型、前沿 LLM 实验与失控风险评估方法。 | 研究机构实证岗；重视风险报告阅读、安全评估与写作，招聘含工作测试/试岗。 |
| J-AR-23 | redwood | [Conceptual Reasoning Capabilities Researcher](https://jobs.ashbyhq.com/redwoodresearch/dab52f55-2af6-4b47-9607-cb7600999e9c) | 评估并改进模型在概念推理（哲学、AI 战略与安全中难以验证、靠论证推进的问题）上的能力；大量工作为数据集、rubric 与论证评估。 | 概念推理/论证评估方向；要求强逻辑与模糊论证判断、耐心写数百项 rubric，与实证对齐不同。 |
| J-AR-24 | redwood | [Empirical Research Intern](https://jobs.ashbyhq.com/redwoodresearch/15c935f7-bdd3-4a58-aa6d-3686e85f8b24) | 全日制现场实习：在导师指导下设计并运行前沿模型风险与安全措施实验，与 Empirical Researcher 同一流程。 | 早期入口；伯克利现场、需基础 AI 安全威胁模型与 LLM 实验经验。 |
| J-AR-25 | goodfire | [Member of Technical Staff (Scientist)](https://job-boards.greenhouse.io/goodfire/jobs/4746990008) | 发展理解与操控大模型的新技术：表示/计算机制基础研究、高风险高回报方法、应用研究与可解释性代理/工具。 | 研究科学家岗；强调机制研究深度与把方法产品化为可解释性工具。 |
| J-AR-26 | goodfire | [Member of Technical Staff (Engineer)](https://job-boards.greenhouse.io/goodfire/jobs/5019847008) | 建设可解释性研究基础设施：大规模激活存储/服务、训练与推理工具、可解释性代理与客户产品，跨研究工程与 ML Infra。 | 偏基础设施/全栈工程；可解释性研究背景非必需，但需服务研究规模与可靠性。 |
| J-AR-27 | goodfire | [Research Fellow](https://job-boards.greenhouse.io/goodfire/jobs/4499053008) | 面向早期研究者/工程师的 3 个月可解释性研究项目，在导师指导下执行研究、产出成果并学习机制可解释性方法。 | 早期职业入口；项目制、需已有一定工程/研究基础，适合作为转岗跳板。 |
| J-AR-28 | scaleai | [Research Scientist, AI Safety and Alignment](https://job-boards.greenhouse.io/scaleai/jobs/4675684005) | 研究前沿模型对齐、控制协议与监控、可监控性/推理忠实性、多智能体与递归自我改进风险；构建评估、工具与数据集并公开发表。 | 研究服务/政策交叉；跨越可解释性、控制与评估，强调公开发表与政策影响。 |
| J-AR-29 | scaleai | [AI Safety Residency — Scale Labs Preparedness & Policy (SLPreP)](https://job-boards.greenhouse.io/scaleai/jobs/4744402005) | 面向早期研究者的安全驻留项目：AI Control/CoT 监控、对齐红队、多智能体安全、RSI 安全、评估科学（评估感知）等方向，把开放问题转成实证研究。 | 项目制早期入口；导师指导、偏实证评估与安全控制，不是纯机制可解释性。 |
| J-AR-30 | perplexity | [Member of Technical Staff (Model Behavior)](https://jobs.ashbyhq.com/perplexity/2c6ae16b-d03e-4e33-9d32-362c5388e956) | 通过提示/上下文工程、工具/技能与记忆设计塑造产品中模型行为，做实验分析失效模式、跟踪对齐技术并落地产品。 | 产品行为塑形岗而非研究科学家；体现“行为工程”与“对齐研究”的边界，工程与产品实验是特定要求。 |

## 行业通用能力与公司/岗位特定条件的区分

### 跨组织反复出现的通用能力

1. **把模糊现象转成可证伪研究问题**：Anthropic Alignment/Interpretability、OpenAI Researcher（Alignment/CoT Monitorability/Interpretability/RSI Safety）、Redwood Empirical Researcher、Goodfire Scientist、Scale AI Safety & Alignment 均要求从问题/假设到实验/评测/干预、再到证据判断的闭环；不是只运行工具或复现论文。
2. **机制可解释性与因果证据**：Anthropic Interpretability（Scientist/Engineer）、OpenAI Alignment Interpretability、Goodfire Scientist/Engineer 共同强调机制假说、大规模内部研究基础设施、可扩展工具与“demonstrable usefulness”；不是只看 SAE/探针准确率或可视化。
3. **可扩展监督、欺骗与 AI Control**：Anthropic Alignment、OpenAI CoT Monitorability/Safety Oversight/Misalignment Monitoring/Agent Safety/RSI、Scale AI Safety & Alignment/Residency、Redwood Empirical Researcher 均覆盖监控、控制、欺骗/失配、可监控性或自适应评估；框架、术语与具体任务不同，但都要求威胁模型、测量可靠性与安全判断。
4. **可复现/统计/负结果与跨团队沟通**：OpenAI 多个岗位、Redwood（工作测试/试岗）、Goodfire Research Fellow、Scale Residency 与 Anthropic Fellows 强调实验设计、可复现/公开产出、写作与跨团队协作；资深岗还要求研究领导力与议程设定。
5. **安全/伦理边界与发布判断**：OpenAI Preparedness/RSI Safety、Anthropic Alignment/Technical Enforcement、Scale Labs 政策交叉与 Redwood 风险报告文化都要求理解证据如何进入缓解/发布/治理；不能把研究结论直接当部署安全证明。

### 公司/岗位特定条件（不应写成行业硬门槛）

- **组织使命/方向**：Anthropic 的 Interpretability / Alignment Science / Pretraining Alignment / Fellows；OpenAI 的 CoT Monitorability / Misalignment Monitoring / Agent Safety / RSI Safety / Preparedness；Redwood 的实证风险与概念推理（哲学/战略论证）；Goodfire 的可解释性代理/基础设施/商业化；Scale Labs 的安全—政策交叉与驻留项目；Perplexity 的产品行为塑形（提示/上下文/工具/记忆）。
- **学历/年限/职级**：MS/PhD 或等效研究经历、2+ 年研究工程、Senior/Staff/Lead/Manager；也有 Fellows/Intern/Residency 等早期入口。年限与学位是岗位筛选条件，不是能力定义的替代。
- **地点/现场/雇佣形态**：San Francisco、New York、Seattle、London、Berkeley、Toronto 等；部分岗位要求 hybrid/on-site、工作测试/试岗或 expression of interest；薪酬/股权/签证/安全审查差异大。
- **细分领域与工具栈**：多智能体 RL、预训练数据配比、自动化审计、自主系统安全、概念推理 rubric、产品行为工程等是团队特定方向；Python/PyTorch/JAX、分布式训练/推理、激活存储/SAE/归因图/评测/监控平台是常见工程条件，但不同岗位权重不同。
- **发表/开源**：对齐/机制解释/安全论文、技术报告、开源基准/工具是加分信号；Fellows/Residency 明确期望公开产出，但企业岗位不把顶会论文当唯一标准。

## 趋势证据如何进入能力模型

| 趋势 | 关键一手/学术证据 | 进入指南的能力/章节 |
| --- | --- | --- |
| 机制可解释性从单层 SAE/探针走向跨层归因图、模型差分与自动化审计 | Circuit Tracing/On the Biology（2025 技术报告）、Crosscoders（2025）、Open Problems in Mechanistic Interpretability（2025）、Petri（2025）、SAEBench/AxBench（2025） | D5 机制可解释性、D4 可解释性基础、F1/F2/F9/F8、新单元 attribution/diffing |
| 可扩展监督与 AI Control 成为独立方向 | Weak-to-Strong（2023）、AI Control（2023/2024）、Ctrl-Z（2025）、SHADE-Arena（2025）、control safety case（2025）、adaptive monitor attacks（2025） | D3 可扩展监督、D6 AI Control、F6/F7 |
| 推理模型 CoT 可监控性与监控规避 | CoT Monitorability（2025）、Monitoring Reasoning Models（2025）、Covert Sandbagging（2025）、OpenAI CoT Monitorability 岗位 | C47、D6、F4、PB4、S01 |
| 欺骗、评估感知与对齐伪装实证化 | Sleeper Agents（2024）、Alignment Faking（2024）、In-context Scheming（2024）、Emergent Misalignment（2025）、Agentic Misalignment（2025）、Subliminal Learning（2025）、Anti-scheming Training（2025） | D1/D2/D6、F5、PB1/PB2、S03 |
| 自动化审计、模型内省与人审校准 | Petri（2025）、Auditing Hidden Objectives（2025）、Introspection（2025）、Deception Probes 批判（2026） | C38/C42、D5/D6、F3/F8、新单元 introspection/audit |
| 对齐/机制证据进入安全案例与治理 | Control Safety Case（2025）、OpenAI Preparedness/RSI、Anthropic RSP/Frontier Red Team、Scale Labs 政策交叉 | D8、F6/F10、C55、SD05/SD06 |

## 调研限制与后续维护

1. **样本地区/机构偏差**：30 条核心样本来自美国为主的前沿实验室、研究机构与可解释性/评估公司；未覆盖中国、欧盟、学术界、公共部门与监管机构的同规模岗位。国内岗位可用腾讯招聘等官方 API 做补充抽查，但本指南未将其纳入 30 条核心口径，避免样本权重失衡。
2. **岗位动态性**：Anthropic/OpenAI/Goodfire 等招聘页变化快；本指南记录的是 2026-12-27 快照。若岗位下线/改名，`profile.evidence` 的 URL 与职责信号应季度复核，能力模型不应依赖某条岗位是否仍在开放。
3. **title 与职责不一致**：如 Perplexity Model Behavior 偏产品行为塑形、Anthropic Technical Enforcement Lead 偏执行管理、Anthropic Fellows/Goodfire Fellow/Redwood Intern/Scale Residency 为早期/项目制入口；本指南按职责边界标注，不把它们等同于独立研究科学家。
4. **证据类型**：论文中 2025–2026 预印本占比较高，部分结论（归因图可扩展性、内省可靠性、自动化审计效果、控制协议在真实部署的鲁棒性）仍需同行评议/独立复现；指南在正文与前沿中标明预印本/技术报告性质与适用边界。
5. **未纳入**：未系统调研高校博士/博后课程、非英语岗位、薪资/股权、签证/安全审查细则与具体面试流程；这些不影响能力模型，但会因地区/机构差异影响求职策略。

## 主要来源（节选）

- Anthropic Transformer Circuits: Circuit Tracing（2025）、On the Biology of a Large Language Model（2025）、Scaling Monosemanticity（2024）
- OpenProblems in Mechanistic Interpretability（2025）、SAEBench（2025）、AxBench（2025）、Gemma Scope（2024）、Crosscoders（2025）
- Anthropic/OpenAI/Scale/学术：Alignment Faking（2024）、Sleeper Agents（2024）、In-context Scheming（2024）、Emergent Misalignment（2025）、Agentic Misalignment（2025）、Subliminal Learning（2025）、Cot Monitorability（2025）、Monitoring Reasoning Models（2025）、Anti-scheming Training（2025）、Control Safety Case（2025）、SHADE-Arena（2025）、Ctrl-Z（2025）、Adaptive Monitor Attacks（2025）、Petri（2025）、Introspection（2025）、What Do Linear Deception Probes Actually Detect?（2026）

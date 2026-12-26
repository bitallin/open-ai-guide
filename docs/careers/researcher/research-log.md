# 大模型算法研究员 · 调研日志

- 调研日期：2026-12-26
- 方法：通过企业官方 Greenhouse/Ashby ATS API、企业官方招聘页面与腾讯招聘接口直接抓取并逐条复核 30 条 A 级岗位原文；通过 arXiv API 核验 15 条新增来源元数据（标题、作者、年份、arXiv ID）；与 2024–2026 官方技术报告、综述、预印本及高校课程交叉建模。搜索摘要、第三方招聘聚合页、薪资传闻与单一公司年限/地点不外推为行业通用条件。
- 证据样本：Anthropic 8、OpenAI 6、Cohere 1、Thinking Machines 5、Mercor 2、Perplexity 1、Scale AI 2、Tencent 腾讯 5（共 30 条）。
- 岗位命名：同一职责常叫 Research Scientist、Research Engineer / Scientist、Researcher、算法研究员、高级研究员、预训练/后训练/推理算法研究员；本指南按“研究职责（提出问题—设计实验—机制解释—可迁移结论）”而非 title 建模。
- 已知限制：样本集中于美国头部模型实验室/AI 公司与腾讯；未覆盖其他中国模型实验室、欧洲/日韩/印度、传统行业甲方、公共部门与高校逐岗样本；不以样本推算薪资、录取率、学历或地域门槛。

## 1. A 级岗位证据（逐条可核验）

| ID | 组织 | 岗位原文 | 职责信号 | 特定条件（不外推为行业标准） | URL |
| --- | --- | --- | --- | --- | --- |
| J-RS-01 | Anthropic | Research Engineer / Research Scientist, RL Frontiers | 研究 RL 随模型规模、上下文长度与算力如何扩展；开发下一代架构与 RL 算法并推到前沿规模；为算法/架构变更建性能与成本模型；诊断训练动力学、发散与吞吐回退。 | 研究与工程并重；前沿规模 RL；SF/NYC/SEA。 | [https://job-boards.greenhouse.io/anthropic/jobs/5438044008](https://job-boards.greenhouse.io/anthropic/jobs/5438044008) |
| J-RS-02 | Anthropic | Research Engineer, RL Scaling Science | 设计、运行与解释大规模 RL 实验；研究时程/算力/模型规模增长下 RL 的收益；建设长时程 RL 基准；把验证过的发现转成生产训练配方；研究—系统边界调试。 | 实证研究能力；长时程 RL；论文或落地经验。 | [https://job-boards.greenhouse.io/anthropic/jobs/5264619008](https://job-boards.greenhouse.io/anthropic/jobs/5264619008) |
| J-RS-03 | Anthropic | Research Engineer / Scientist, Pretraining | 在模型架构、算法、数据处理与优化器上做研究与实现；独立主导小研究项目；设计、运行、分析科学实验；平衡研究目标与工程约束。 | MS/PhD；PyTorch；大规模语言模型经验。 | [https://job-boards.greenhouse.io/anthropic/jobs/5468947008](https://job-boards.greenhouse.io/anthropic/jobs/5468947008) |
| J-RS-04 | Anthropic | Research Engineer, Pretraining Scaling | 负责生产预训练管线的性能、可观测与可靠性；设计并运行实验提升训练效率与模型性能；调试从硬件/网络到训练动力学与评测基础设施的全栈问题。 | 研究/工程约 50/50；JAX/TPU/PyTorch；on-call。 | [https://job-boards.greenhouse.io/anthropic/jobs/4938432008](https://job-boards.greenhouse.io/anthropic/jobs/4938432008) |
| J-RS-05 | Anthropic | Research Engineer / Research Scientist, Tokens | 参与大规模 ML 系统与训练实验；代表性项目包括优化注意力机制吞吐、比较 Transformer 变体算力效率、构建数据集、扩展分布式训练、设计容错。 | 强软件工程；GPU/分布式；语言模型与 RL 背景。 | [https://job-boards.greenhouse.io/anthropic/jobs/4951814008](https://job-boards.greenhouse.io/anthropic/jobs/4951814008) |
| J-RS-06 | Anthropic | Research Scientist, Interpretability | 对训练好的模型做机制可解释性研究（superposition、SAE、circuits、features）；把理解用于安全审计与模型行为；发表研究并建设可扩展分析工具。 | 机制可解释性；大规模实验与工具；SF。 | [https://job-boards.greenhouse.io/anthropic/jobs/4980427008](https://job-boards.greenhouse.io/anthropic/jobs/4980427008) |
| J-RS-07 | Anthropic | Research Engineer / Scientist, Alignment | 设计与运行机器学习实验理解并引导强模型行为；覆盖可扩展监督、AI Control、对齐压力测试（misalignment model organisms）、自动对齐研究、对齐评估。 | 科学家+工程师；安全研究；跨团队。 | [https://job-boards.greenhouse.io/anthropic/jobs/4631822008](https://job-boards.greenhouse.io/anthropic/jobs/4631822008) |
| J-RS-08 | Anthropic | Research Engineer, Post-Training Model Evaluations | 负责生产后训练 run 的评估科学：定义测什么、保持信号可信与及时、发现回归；研究 eval mix、评测方法学、实时 eval 舰队可靠性与报告。 | 大规模评测设计；测量质量；影响跨团队。 | [https://job-boards.greenhouse.io/anthropic/jobs/5198255008](https://job-boards.greenhouse.io/anthropic/jobs/5198255008) |
| J-RS-09 | OpenAI | Research Scientist | 开发新的机器学习方法并推进团队研究议程；寻找简单、可泛化、在大规模仍有效的想法；拥有并推进长期研究项目。 | 第一作者论文/项目证据；自主研究议程。 | [https://jobs.ashbyhq.com/openai/5f0c6579-0bfb-4a06-8a43-1dd371499e10](https://jobs.ashbyhq.com/openai/5f0c6579-0bfb-4a06-8a43-1dd371499e10) |
| J-RS-10 | OpenAI | Researcher, Training | 架构团队：设计、原型并扩展新架构提升智能与效率；自主与协作执行分析实验；研究并优化模型性能与计算性能；贡献训练/推理基础设施。 | LLM 架构深度；经验性方法；Transformer 修改与效率。 | [https://jobs.ashbyhq.com/openai/97d3670c-e75a-4bb2-a235-171765f5f10e](https://jobs.ashbyhq.com/openai/97d3670c-e75a-4bb2-a235-171765f5f10e) |
| J-RS-11 | OpenAI | Research Scientist / Research Engineer - Foundations, Search | Foundations：数据、scaling laws、优化技术、模型架构与效率；Search：嵌入训练目标、可扩展向量索引、动态索引、检索与推理协同。 | 高风险高回报；可发表；系统与模型协同。 | [https://jobs.ashbyhq.com/openai/020b2aae-8be0-408c-ab49-20eefa8541af](https://jobs.ashbyhq.com/openai/020b2aae-8be0-408c-ab49-20eefa8541af) |
| J-RS-12 | OpenAI | Research Engineer/Research Scientist, RL/Reasoning | 推进 RL 与推理范式（o 系列）；在受控设定下做简单实验、得出可信结论；快速迭代并深入大型 ML 代码库调试。 | 原则性方法；受控实验；RL 研究背景。 | [https://jobs.ashbyhq.com/openai/7e198d81-34e0-48b6-b64e-a501a75f9d53](https://jobs.ashbyhq.com/openai/7e198d81-34e0-48b6-b64e-a501a75f9d53) |
| J-RS-13 | OpenAI | Research Engineer/Research Scientist-Post Training | 研究并改进模型能力、可靠性与真实表现；拥有研究议程，从定义假设、运行实验到分析结果并落地；发展后训练方法与系统。 | 强 ML 工程与研究经验；产品驱动研究。 | [https://jobs.ashbyhq.com/openai/4acc3515-887f-4bc9-8c2a-00f36ae480c3](https://jobs.ashbyhq.com/openai/4acc3515-887f-4bc9-8c2a-00f36ae480c3) |
| J-RS-14 | OpenAI | Researcher, Alignment CoT Monitorability | 研究推理模型 CoT 是否可监控以支持可扩展监督；测量 monitorability、训练机制的影响、改进方法；把发现用于最大 RL 训练 run 的监控。 | 实证 ML；模型行为/对齐/可解释性；CoT 监控。 | [https://jobs.ashbyhq.com/openai/82492010-ea96-449d-9949-b726b1a22616](https://jobs.ashbyhq.com/openai/82492010-ea96-449d-9949-b726b1a22616) |
| J-RS-15 | Cohere | Senior Research Scientist, Model Evaluation | 创建下一代评估方法与基础设施测量 LLM 进展；设计 ambitious benchmark；研究 LLM 裁判、合成数据与评测效率；把模型反馈转成可信可重复评估。 | 评估方法研究；跨职能；Toronto。 | [https://jobs.ashbyhq.com/cohere/830c613b-d4bf-4673-ab33-46ccc12cc415](https://jobs.ashbyhq.com/cohere/830c613b-d4bf-4673-ab33-46ccc12cc415) |
| J-RS-16 | Thinking Machines | Research, RL Scaling | 扩展前沿模型 RL：更多 rollout、更大模型、高训练算力长时程 RL；异步 RL 的算法与系统设计；推理系统、低精度数值与量化；定量推理 rollout 吞吐与成本。 | 算法—系统全栈；异步 RL；推理经济学。 | [https://jobs.ashbyhq.com/ThinkingMachines/0871bc29-7ca0-4906-a674-7b32527617ab](https://jobs.ashbyhq.com/ThinkingMachines/0871bc29-7ca0-4906-a674-7b32527617ab) |
| J-RS-17 | Thinking Machines | Research, Pre-Training Data | 预训练数据研究：来源、策展、质量与性能分析；自动流水线与人机协作；把科学洞察写成生产级代码。 | 数据×ML×系统；研究/工程不分家。 | [https://jobs.ashbyhq.com/ThinkingMachines/27ec4240-9f70-4ebe-abc0-a7336358a9a4](https://jobs.ashbyhq.com/ThinkingMachines/27ec4240-9f70-4ebe-abc0-a7336358a9a4) |
| J-RS-18 | Thinking Machines | Research, Mid Training | 预训练与后训练之间的 mid-training：合成数据策略、数据混合、质量提升、上下文扩展与 coding/math/reasoning 能力；设计并测量知识注入干预。 | 跨预训练/后训练；数据与实验。 | [https://jobs.ashbyhq.com/ThinkingMachines/f9c03f58-c968-492c-b40c-fbc46a38ce05](https://jobs.ashbyhq.com/ThinkingMachines/f9c03f58-c968-492c-b40c-fbc46a38ce05) |
| J-RS-19 | Thinking Machines | Research, Post-Training Evals | 为研究信号建设可靠评估：内部评估与能力/行为信号、可用性评估、评测稳健性（grader 可靠性、模糊真值、评估者分歧、FP/FN）、benchmark 审计、agentic 评估环境与用户模拟器。 | 评估创建/审计/效率；后训练与泛化。 | [https://jobs.ashbyhq.com/ThinkingMachines/602f2a99-34eb-4fde-9eec-b4945ee4aab6](https://jobs.ashbyhq.com/ThinkingMachines/602f2a99-34eb-4fde-9eec-b4945ee4aab6) |
| J-RS-20 | Thinking Machines | Research, Model Behavior | 发现、理解与塑造模型行为（character、actions、interactions）；跨训练栈干预与长期机制理解；公开发表研究发现与工具。 | 行为科学；对齐；开放科学。 | [https://jobs.ashbyhq.com/ThinkingMachines/8d9a8793-f914-4327-9393-7851ec18cc66](https://jobs.ashbyhq.com/ThinkingMachines/8d9a8793-f914-4327-9393-7851ec18cc66) |
| J-RS-21 | Mercor | Research Scientist, APEX Benchmarks | 领导下一代 APEX 基准与专家数据设计（单轮专业任务与多小时多轮 Agent 任务）；衡量前沿模型能否完成经济价值工作。 | 基准设计；专家数据；SF/NY/London 现场。 | [https://jobs.ashbyhq.com/mercor/bebd78ce-5f12-46e9-a285-674e33838211](https://jobs.ashbyhq.com/mercor/bebd78ce-5f12-46e9-a285-674e33838211) |
| J-RS-22 | Mercor | Research Scientist - Environments, Data and Post-Training | 在前沿后训练交叉点：开发新训练与评估方法、通过严格实验检验并在规模上实现；研究数据、奖励、环境与优化方法如何塑造模型能力。 | 后训练+评估+数据；严格实验。 | [https://jobs.ashbyhq.com/mercor/1dcab154-b92d-4a5f-aed5-b1b8c049cdbc](https://jobs.ashbyhq.com/mercor/1dcab154-b92d-4a5f-aed5-b1b8c049cdbc) |
| J-RS-23 | Perplexity | Member of Technical Staff (AI Researcher) | 用 SFT/DPO/GRPO 等后训练 SOTA LLM；把研究想法变成算法并跑实验上线；自建数据/训练/评估流水线；推进个性化与偏好优化。 | 全栈训练与实验；产品导向。 | [https://jobs.ashbyhq.com/Perplexity/8fe61c73-0daf-4432-a47d-44714c1ef764](https://jobs.ashbyhq.com/Perplexity/8fe61c73-0daf-4432-a47d-44714c1ef764) |
| J-RS-24 | Scale AI | Machine Learning Research Scientist, Evaluations | 评估方向研究：设计并分析模型评估、构建评估方法与分析报告，为前沿模型能力与安全提供测量证据。 | 评估科学；可发表；SF/SEA/NY。 | [https://job-boards.greenhouse.io/scaleai/jobs/4728014005](https://job-boards.greenhouse.io/scaleai/jobs/4728014005) |
| J-RS-25 | Scale AI | Machine Learning Research Scientist, Post-Training | 后训练研究：发展训练方法、奖励/偏好与数据配方，并用受控实验验证收益。 | 后训练算法研究；工程实现。 | [https://job-boards.greenhouse.io/scaleai/jobs/4528009005](https://job-boards.greenhouse.io/scaleai/jobs/4528009005) |
| J-RS-26 | Tencent 腾讯 | 混元大模型预训练算法研究员/专家研究员 | 生成式大模型预训练：大规模预训练、长文本预训练、线性模型结构探索；探索高效知识嵌入与在线学习更新；探索预训练 scaling law，在小规模低成本下更精准预测大规模表现。 | 腾讯混元 TEG；北京/深圳/上海；顶会论文优先。 | [https://careers.tencent.com/detail.html?postId=2031289374469160960](https://careers.tencent.com/detail.html?postId=2031289374469160960) |
| J-RS-27 | Tencent 腾讯 | 混元 Agentic Vision 算法研究员 | Visual2Code：视觉—代码理解/生成/执行验证；数据合成与配比；SFT/RL/执行反馈/Verifier/Reward Model；系统化评测体系；Agentic Vision 闭环。 | 多模态+代码 Agent；TEG；北京/上海/深圳。 | [https://careers.tencent.com/detail.html?postId=2092149663925977088](https://careers.tencent.com/detail.html?postId=2092149663925977088) |
| J-RS-28 | Tencent 腾讯 | 微信小微-大模型算法研究员-对话方向 | 对话效果优化（数据构建、后训练、评测、A/B）；追问推荐系统与数据飞轮；经验自进化；记忆与人物图谱；建设数据与评测工具。 | 微信 WXG；对话/记忆/Agent；北京。 | [https://careers.tencent.com/detail.html?postId=2084268346076999680](https://careers.tencent.com/detail.html?postId=2084268346076999680) |
| J-RS-29 | Tencent 腾讯 | 微信-WeLM 基座大模型后训练研究员 | WeLM 后训练与 RL：SFT/RL/OPD 提升推理、代码、指令与通用能力；长程 Agent（规划、工具、记忆、上下文、Agentic RL）；Environment Scaling 与训练环境；模型自进化与 RSI；持续学习。 | 微信 WXG；Agentic RL+Environment Scaling+自进化；北京/上海。 | [https://careers.tencent.com/detail.html?postId=2122156553934123008](https://careers.tencent.com/detail.html?postId=2122156553934123008) |
| J-RS-30 | Tencent 腾讯 | 混元多模态强化学习（RL）算法研究员 | 面向图像/视频扩散模型、多模态理解自回归模型与统一多模态框架的 RL 算法研究；RL 训练框架与奖励建模；稳定性与 reward hacking；下一代 RL 范式。 | 多模态 RL；TEG；顶会论文；北京/上海。 | [https://careers.tencent.com/detail.html?postId=2034532284522196992](https://careers.tencent.com/detail.html?postId=2034532284522196992) |

## 2. 从证据到能力模型：行业通用 vs 公司特定

### 行业通用能力（跨 8 家组织反复出现）

1. **把开放现象转成可证伪研究问题与假设**：定义变量/指标、写预注册与停止规则，拥有从问题到结论的完整研究议程（OpenAI Research Scientist、Anthropic Pretraining/RL Scaling、Thinking Machines Model Behavior）。
2. **受控实验、消融与预算匹配**：在等算力/等数据/等推理预算下比较，控制数据、规模、提示、解码、裁判等混杂；报告效应量与不确定性（OpenAI RL/Reasoning “受控设定下的简单实验”、Anthropic RL Scaling Science、Cohere Evaluation、Mercor）。
3. **Scaling 与小规模外推**：拟合缩放律、预测大规模训练表现、理解涌现/指标伪影、跨规模排名稳定性（Anthropic Pretraining Scaling、OpenAI Foundations、Tencent 混元预训练、Thinking Machines RL Scaling）。
4. **模型架构、优化与训练动力学机制**：Transformer/MoE/长上下文/线性结构、优化器与学习率、稳定性、数值精度、吞吐与成本模型（OpenAI Training、Anthropic Tokens/RL Frontiers、Tencent 预训练）。
5. **数据配方、配比与数据科学**：数据来源/质量/去重/合成/配比/课程/mid-training；数据归因与质量测量（Thinking Machines Pre-Training Data/Mid Training、Anthropic Tokens、Tencent 预训练）。
6. **后训练与强化学习算法研究**：SFT/偏好学习/RLHF/DPO/RLVR/GRPO 及其变体、奖励/验证器、训练稳定性、能力回退与多样性（OpenAI Post-Training/RL-Reasoning、Mercor、Perplexity、Scale、Tencent WeLM/混元多模态 RL）。
7. **推理与测试时计算**：长思维链、过程/结果监督、验证器、搜索与采样、推理成本最优（OpenAI RL/Reasoning、Anthropic RL Scaling、Thinking Machines Post-Training Evals）。
8. **评估科学与测量**：构念效度、基准设计、统计功效、LLM 裁判校准、污染/泄漏检测、agentic/长上下文/多模态评估、实时 eval 舰队与回归诊断（Anthropic Post-Training Model Evaluations、Cohere Evaluation、Scale Evaluations、Mercor APEX、Thinking Machines Post-Training Evals）。
9. **机制可解释性、模型行为与对齐科学**：探针/电路/SAE/因果干预，行为科学，可扩展监督、AI Control、CoT 可监控性、欺骗与评估感知（Anthropic Interpretability/Alignment、OpenAI CoT Monitorability、Thinking Machines Model Behavior）。
10. **可复现性与科学交付**：实验台账、配置/数据版本、可复现工件、论文/技术报告/模型卡/数据卡、开源与许可、科研诚信（跨所有样本；也是 Cohere “repeatable evaluations”与 Thinking Machines “公开发表工具”的直接要求）。
11. **研究自动化与自进化**：AI Scientist/研究代理、自动实验闭环、模型自主发现短板与生成训练任务（OpenAI RSI 岗位、Tencent WeLM 自进化、Anthropic 自动对齐研究）。
12. **跨领域扩展与安全判断**：多模态（VLM/扩散/视频）、Agent 与工具使用、具身/科学发现、前沿安全阈值与部署风险（Tencent Agentic Vision/多模态 RL、OpenAI RSI/Safety、Anthropic Alignment/Interpretability）。

### 公司/岗位特定条件（不外推）

- 语言/框架：Python、PyTorch、JAX/TPU、Megatron、分布式训练、推理引擎与量化；Anthropic 强调 JAX/TPU 与大规模实验基础设施，OpenAI 强调大型 ML 代码库调试与架构原型，腾讯要求 Megatron 等大模型训练框架经验。
- 平台/产品：Anthropic 的 RL Science stack / interpretability 工具链 / eval fleet；OpenAI 的 Research infra、RSI 研究代理与搜索系统；Cohere/Scale/Mercor 的评估与专家数据平台；腾讯微信生态、混元、腾讯云与游戏业务场景。
- 细分方向：RL Scaling、RL Frontiers、Pretraining Scaling、Tokens、Interpretability、Alignment（可扩展监督/AI Control）、Post-Training Evaluations、Pre-Training Data、Mid Training、Model Behavior、Research Automation/RSI、Agentic Vision、多模态 RL、对话与记忆、AI for Science 等。
- 职级/年限/学历（MS/PhD、2+ 年研究工程、5+ 年工程、奥赛/顶会论文）、地点与现场要求（SF/NYC/Seattle/London/Toronto/北京/上海/深圳）、薪酬与股权、签证与安全审查。
- 论文发表偏好（NeurIPS/ICML/ICLR/ACL/EMNLP/CVPR 等）、第一作者经历、开源模型/数据集贡献；这些是加分信号而非所有岗位的统一门槛。

## 3. 趋势：2024–2026 的研究岗位变化

1. **从“发论文”到“可复现且可落地”**：研究议程必须带预算匹配消融、统计不确定性、可复现工件与明确的落地路径（Anthropic/OpenAI/Mercor/Scale）。
2. **RL Scaling 与长时程成为一等研究问题**：异步 RL、rollout 经济学、时程/算力/模型规模交互、环境规模化与训练稳定性（Anthropic RL Frontiers/RL Scaling Science、Thinking Machines RL Scaling、Tencent WeLM）。
3. **评估升格为独立学科**：eval mix、评测元科学（grader 可靠性、模糊真值、评估者分歧）、实时 eval 舰队、抗污染与动态评估（Anthropic、Cohere、Scale、Thinking Machines、Mercor）。
4. **机制可解释性进入安全审计主流程**：SAE/电路/因果干预规模化，CoT 可监控性与 AI Control 成为可操作的安全机制（Anthropic Interpretability/Alignment、OpenAI CoT Monitorability）。
5. **数据研究科学化**：从“清洗管线”走向配比律、数据归因、合成数据缩放、mid-training 干预与测量（Thinking Machines、Anthropic Tokens、Tencent 预训练）。
6. **研究自动化与自进化**：AI Scientist、研究代理、RSI 与持续学习成为正式研究方向（OpenAI RSI、Tencent WeLM、Anthropic 自动对齐研究）。
7. **跨领域与多模态扩展**：多模态统一模型、生成模型 RL、Agentic Vision、具身与 AI for Science 扩展研究边界（Tencent、Thinking Machines、Anthropic Discovery）。
8. **安全与能力研究耦合**：对齐评估、欺骗/评估感知、可扩展监督不再是“另一个团队的事”，而是模型研究者的默认判断维度（Anthropic、OpenAI、Thinking Machines）。

## 4. 来源核验

- 新增 15 条来源均通过 arXiv API 核验标题、作者与提交年份：`influence-functions-2017`（1703.04730）、`datamodels-2022`（2202.00622）、`llm-influence-2023`（2308.03296）、`inference-scaling-laws-2024`（2408.00724）、`efficient-scaling-inference-2022`（2211.05102）、`rlvr-invisible-leash-2025`（2507.14843）、`spurious-rewards-2025`（2506.10947）、`intuitor-2025`（2505.19590）、`task-arithmetic-2022`（2212.04089）、`model-soups-2022`（2203.05482）、`ties-merging-2023`（2306.01708）、`model-merging-survey-2024`（2408.07666）、`novel-research-ideas-2024`（2409.04109）、`research-taste-2026`（2611.03424）、`research-taste-choice-2026`（2611.19794）。
- 复用既有一手来源：`kaplan-2020`、`chinchilla-2022`、`data-constrained-2023`、`emergent-2022`、`mirage-2023`、`snell-2024-tts`、`monkeys-2024`、`s1-2025`、`rl-capacity-2025`、`mixing-laws-2024`、`doremi`、`synthetic-scaling-2025`、`ai-scientist-v2-2025`、`paperbench-2025`、`reprobench-2025`、`ai-idea-bench-2025`、`noveltybench-2025`、`monosemanticity-2024`、`sae-scaling-2024`、`transcoders-2024`、`sparse-feature-circuits-2025`、`cot-monitorability-2025`、`control-safety-case-2025`、`anti-scheming-training-2025`、`deception-probes-2026` 等。

## 5. 调研限制

- 样本为 2026-12 时点可访问的官方 ATS/招聘 API 原文；岗位关闭或内容更新会影响 URL 可用性，复核时应重新抓取。
- 岗位样本集中于美国头部实验室与腾讯，缺少其他中国模型实验室、欧洲/日韩/印度、传统行业、公共部门与高校样本；不能据此推断薪资、录取率、学历或地域门槛。
- 多数前沿论文为 2025–2026 预印本或技术报告，未经长期独立复现；指南以条件化表述、证据等级与观察信号标注，需按季度复核。
- 岗位名与职责边界持续漂移：Research Scientist 与 Research Engineer 在许多组织已合并为同一职类；本指南以“研究职责”而非 title 建模，投递时需逐条核对团队边界。

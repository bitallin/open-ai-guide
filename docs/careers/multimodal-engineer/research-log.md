# 多模态算法工程师 · 调研日志

- 调研日期：2026-12-26
- 方法：通过企业官方 Greenhouse/Ashby ATS API、企业官方招聘页面与腾讯招聘接口直接抓取并逐条复核 30 条 A 级岗位原文；通过 arXiv API 核验新增来源元数据（标题、作者、年份、arXiv ID）；与 2024–2026 官方技术报告、综述、预印本及公开课程交叉建模。搜索摘要、第三方招聘聚合页、薪资传闻与单一公司年限/地点不外推为行业通用条件。
- 证据样本：OpenAI 4、Anthropic 3、Cohere 1、Thinking Machines 2、Google 1、Google DeepMind 5、NVIDIA 2、Tencent 腾讯 11、Perplexity 1（共 30 条）。
- 岗位命名：同一职责常叫 Multimodal Engineer、Vision-Language / VLM Researcher、Multimodal RL、Video/Image Generation、Omni-Modal、Multimodal Evaluation/Safety、VLA/Embodied、多模态算法工程师/研究员/专家；本指南按“多模态职责（编码器/对齐/理解/生成/RL/评估/安全/系统）”而非 title 建模。
- 已知限制：样本集中于美国头部模型实验室/AI 公司与腾讯；未覆盖其他中国模型实验室、欧洲/日韩/印度、传统行业甲方、公共部门与高校逐岗样本；不以样本推算薪资、录取率、学历或地域门槛。

## 1. A 级岗位证据（逐条可核验）

| ID | 组织 | 岗位原文 | 职责信号 | 特定条件（不外推为行业标准） | URL |
| --- | --- | --- | --- | --- | --- |
| J-MM-01 | OpenAI | RE/RS, Data Understanding (MM) | 合成多模态数据（图像/音频/视频）与监督、VQ 表示、过滤/去重/质量控制、数据改动对模型性能的测量。 | Foundations 团队；2026-05 发布；SF。 | [https://jobs.ashbyhq.com/openai/d5331989-2a73-446c-be86-ca5379f27563](https://jobs.ashbyhq.com/openai/d5331989-2a73-446c-be86-ca5379f27563) |
| J-MM-02 | OpenAI | Researcher, Multimodal Safety | VLM 安全后训练与评估、视觉/音频/视频安全、感知与语言融合、端到端多模态系统。 | Chat and Multimodal Safety；2026-08 发布；SF 混合办公。 | [https://jobs.ashbyhq.com/openai/ceef522f-2ee2-49c7-b3a0-2a227e759a72](https://jobs.ashbyhq.com/openai/ceef522f-2ee2-49c7-b3a0-2a227e759a72) |
| J-MM-03 | OpenAI | Agent Post-Training, Computer Use Research | 训练模型操作浏览器/桌面、视觉感知与 Agent 能力、RL/数据/评分器/评估与长时程任务。 | Post-training；2026-10 发布；SF。 | [https://jobs.ashbyhq.com/openai/34c2ed3f-840f-4a68-9a00-0a0606660abf](https://jobs.ashbyhq.com/openai/34c2ed3f-840f-4a68-9a00-0a0606660abf) |
| J-MM-04 | OpenAI | Research Scientist | 提出新 ML 想法、独立研究议程、大规模可泛化方法；多模态团队共享此通用研究岗。 | 通用 Research Scientist 岗；2025-04 发布；SF。 | [https://jobs.ashbyhq.com/openai/5f0c6579-0bfb-4a06-8a43-1dd371499e10](https://jobs.ashbyhq.com/openai/5f0c6579-0bfb-4a06-8a43-1dd371499e10) |
| J-MM-05 | Anthropic | Research Engineer, Visual Safety | 图像攻击红队（越狱/注入/对抗扰动）、视觉注入 RL 环境、多模态分类器/探针、VLM 架构与训练。 | Safeguards/Alignment 协作；NYC/SF/SEA。 | [https://job-boards.greenhouse.io/anthropic/jobs/5503602008](https://job-boards.greenhouse.io/anthropic/jobs/5503602008) |
| J-MM-06 | Anthropic | Research Engineer, Visual Knowledge Work | 视觉知识工作数据策略、视觉 RL 环境、奖励设计、评测、数据配比与泛化实验。 | Vision 团队；NYC/SF/SEA。 | [https://job-boards.greenhouse.io/anthropic/jobs/5074217008](https://job-boards.greenhouse.io/anthropic/jobs/5074217008) |
| J-MM-07 | Anthropic | Research Engineer/Research Scientist, Computer Use | 计算机使用感知与 Agent 能力、评估框架、视觉 RL 环境、多模态模型训练。 | Computer Use 团队；SF/NYC/SEA。 | [https://job-boards.greenhouse.io/anthropic/jobs/5285246008](https://job-boards.greenhouse.io/anthropic/jobs/5285246008) |
| J-MM-08 | Cohere | Member of Technical Staff, Multimodal AI | 多模态表示学习/迁移学习、文本/语音/视觉集成、自回归多模态任务、分布式训练与评测。 | Pre-Training；SF/远程；2024-12 发布。 | [https://jobs.ashbyhq.com/cohere/443368a3-6276-4b90-9671-27fed40fd6d2](https://jobs.ashbyhq.com/cohere/443368a3-6276-4b90-9671-27fed40fd6d2) |
| J-MM-09 | Thinking Machines | Research, Vision Expertise | 视觉架构/预训练数据/评估/后训练数据（RL/SFT）、机器人/计算机使用/3D、端到端视觉能力。 | Research；SF；2026-08 发布；evergreen。 | [https://jobs.ashbyhq.com/ThinkingMachines/2d72cec2-bad2-4d70-9b55-ee1dd73dc3d4](https://jobs.ashbyhq.com/ThinkingMachines/2d72cec2-bad2-4d70-9b55-ee1dd73dc3d4) |
| J-MM-10 | Thinking Machines | Research, Audio Expertise | 音频训练、低延迟推理、原生音频输入输出、缩放行为、音频数据管线与评估。 | Research；SF；2026-08 发布；evergreen。 | [https://jobs.ashbyhq.com/ThinkingMachines/24f4c1e0-12bc-4f6c-ae7a-637ecd6bd56c](https://jobs.ashbyhq.com/ThinkingMachines/24f4c1e0-12bc-4f6c-ae7a-637ecd6bd56c) |
| J-MM-11 | Google | Research Scientist, Generative Media and Multimodal LLM | 多模态机器学习、LLM/多模态研究、后训练与对齐、视觉语言模型。 | Sydney；Mid 级；要求 CVPR/ICCV/NeurIPS/ICML/ICLR 等发表。 | [https://www.google.com/about/careers/applications/jobs/results/131643695366578886-research-scientist-generative-media-and-multimodal-llm](https://www.google.com/about/careers/applications/jobs/results/131643695366578886-research-scientist-generative-media-and-multimodal-llm) |
| J-MM-12 | Google DeepMind | Research Scientist, Frontier Speech and Multimodal Conversational AI | 实时全双工音视频对话、语音基础模型、ASR/TTS、多模态生成、大规模预训练/后训练与评估。 | Tokyo；DeepMind Japan。 | [https://www.google.com/about/careers/applications/jobs/results/77707715106742982-research-scientist-frontier-speech-and-multimodal-conversational-ai-multilingual-and-multicultural-deepmind](https://www.google.com/about/careers/applications/jobs/results/77707715106742982-research-scientist-frontier-speech-and-multimodal-conversational-ai-multilingual-and-multicultural-deepmind) |
| J-MM-13 | Google DeepMind | Senior Staff Research Scientist, GenAI, MultiModal | 统一多模态编码模型、多模态视觉评论器、开放式 RL、多模态感知/视觉/音频/机器人。 | Mountain View；5+ 年独立研究议程；要求顶会发表。 | [https://www.google.com/about/careers/applications/jobs/results/135707687911334598-senior-staff-research-scientist-genai-multimodal-deepmind](https://www.google.com/about/careers/applications/jobs/results/135707687911334598-senior-staff-research-scientist-genai-multimodal-deepmind) |
| J-MM-14 | Google DeepMind | Senior Research Engineer, Multimodal Reasoning and Media Forensics | 多模态推理、媒体取证、计算机视觉/多模态模型训练与部署、LLM 推理/RL/Agent。 | Mountain View/SF；2+ 年大规模模型训练部署。 | [https://www.google.com/about/careers/applications/jobs/results/128352815188714182-senior-research-engineer-multimodal-reasoning-and-media-forensics-deepmind](https://www.google.com/about/careers/applications/jobs/results/128352815188714182-senior-research-engineer-multimodal-reasoning-and-media-forensics-deepmind) |
| J-MM-15 | Google DeepMind | Research Scientist, Multimodal Alignment, Safety and Fairness | 多模态 AI 模型与系统、RL/对齐后训练、生成式架构、视觉语言模型、安全与公平。 | Mountain View/Kirkland/NYC；要求 NeurIPS/CVPR/ICML/ICLR/ICCV/ECCV 发表。 | [https://www.google.com/about/careers/applications/jobs/results/102723867012670150-research-scientist-multimodal-alignment-safety-and-fairness-deepmind](https://www.google.com/about/careers/applications/jobs/results/102723867012670150-research-scientist-multimodal-alignment-safety-and-fairness-deepmind) |
| J-MM-16 | Google DeepMind | Research Engineer, GenMedia Safety Evaluations and Threat Intelligence TLM | 图像/视频/音频/实时生成模型的安全后训练、运行时护栏、评估与威胁情报。 | Mountain View/NYC/SF；5+ 年技术领导与 ML 经验。 | [https://www.google.com/about/careers/applications/jobs/results/139660544956080838-research-engineer-genmedia-safety-evaluations-and-threat-intelligence-tlm-deepmind](https://www.google.com/about/careers/applications/jobs/results/139660544956080838-research-engineer-genmedia-safety-evaluations-and-threat-intelligence-tlm-deepmind) |
| J-MM-17 | NVIDIA | Senior Research Scientist, Multimodal Foundation Models and Robotics | 多模态基础模型、VLM、视频生成/扩散、动作 Transformer、机器人学习与仿真。 | GEAR 团队；Santa Clara；2026-11 发布。 | [https://nvidia.wd5.myworkdayjobs.com/en-US/NVIDIAExternalCareerSite/job/US-CA-Santa-Clara/Senior-Research-Scientist--Multimodal-Foundation-Models-and-Robotics_JR2017288](https://nvidia.wd5.myworkdayjobs.com/en-US/NVIDIAExternalCareerSite/job/US-CA-Santa-Clara/Senior-Research-Scientist--Multimodal-Foundation-Models-and-Robotics_JR2017288) |
| J-MM-18 | NVIDIA | Senior Software Engineer, Multimodal AI Evaluation – Physical AI | 视频推理/计数/搜索/物理测量基准、评估 harness、置信区间与 held-out、VLM/视频理解。 | Santa Clara；2026-12 发布；8+ 年经验。 | [https://nvidia.wd5.myworkdayjobs.com/en-US/NVIDIAExternalCareerSite/job/US-CA-Santa-Clara/Senior-Software-Engineer--Multimodal-AI-Evaluation---Physical-AI_JR2031477](https://nvidia.wd5.myworkdayjobs.com/en-US/NVIDIAExternalCareerSite/job/US-CA-Santa-Clara/Senior-Software-Engineer--Multimodal-AI-Evaluation---Physical-AI_JR2031477) |
| J-MM-19 | Tencent 腾讯 | 混元多模态算法研究员（Omni模态） | Omni 多模态大模型、数据设计、预训练/SFT/RL、评测、Diffusion/AR、音视频跨模态。 | TEG 混元；深圳/北京/上海/北美；2026-12-25 更新。 | [https://careers.tencent.com/jobdesc.html?postId=1976541211254743040](https://careers.tencent.com/jobdesc.html?postId=1976541211254743040) |
| J-MM-20 | Tencent 腾讯 | 混元多模态强化学习（RL）算法研究员 | 图像/视频生成扩散模型与多模态理解自回归模型的 RL、奖励建模、训练稳定性与奖励作弊。 | TEG 混元；北京/上海；2026-12-16 更新。 | [https://careers.tencent.com/jobdesc.html?postId=2034532284522196992](https://careers.tencent.com/jobdesc.html?postId=2034532284522196992) |
| J-MM-21 | Tencent 腾讯 | 混元AIGC算法研究员（多模态生成基模方向） | 图像/视频生成、多模态迭代生成与编辑、Diffusion/AR、数据科学、训练与推理加速、scaling law。 | TEG 混元；深圳/北京/上海；2026-12-11 更新。 | [https://careers.tencent.com/jobdesc.html?postId=1967856352005083136](https://careers.tencent.com/jobdesc.html?postId=1967856352005083136) |
| J-MM-22 | Tencent 腾讯 | 混元视频感知与理解算法研究员 | VLM 视频感知与理解、时序/运动/事件/空间关系、长上下文、视频评测与数据飞轮、SFT/RL。 | TEG 混元；北京/上海/深圳；2026-12-25 更新。 | [https://careers.tencent.com/jobdesc.html?postId=2092149612814184448](https://careers.tencent.com/jobdesc.html?postId=2092149612814184448) |
| J-MM-23 | Tencent 腾讯 | 微信-WeLM 多模态大模型算法专家 | 基于 LLM 的多模态理解训练、从预训练建设多模态模型、Long-Horizon 多模 Agent 训练。 | WXG 微信；深圳/上海；2026-12-21 更新。 | [https://careers.tencent.com/jobdesc.html?postId=2021521585860673536](https://careers.tencent.com/jobdesc.html?postId=2021521585860673536) |
| J-MM-24 | Tencent 腾讯 | 微信-多模态大模型算法工程师-OCR与文档理解方向 | OCR/文档理解多模态大模型、预训练/SFT/RLHF/DPO、表格/版面/KIE、大规模数据与分布式训练。 | WXG 微信；北京；2026-11-27 更新。 | [https://careers.tencent.com/jobdesc.html?postId=2034237425647255552](https://careers.tencent.com/jobdesc.html?postId=2034237425647255552) |
| J-MM-25 | Tencent 腾讯 | 企业微信-多模态算法工程师-文生图方向 | 文生图/图生图、扩散/自回归、ControlNet/ID 一致性、可控生成、推理加速。 | WXG 企业微信；广州；2026-10-19 更新。 | [https://careers.tencent.com/jobdesc.html?postId=2112015111257505792](https://careers.tencent.com/jobdesc.html?postId=2112015111257505792) |
| J-MM-26 | Tencent 腾讯 | 混元多模态大模型评测 | 多模态（语音/图/视频生成/编辑）评测体系、评测流程、结果归因与数据分析。 | TEG 混元；深圳/北京/上海；2026-12-09 更新。 | [https://careers.tencent.com/jobdesc.html?postId=1997884330793394176](https://careers.tencent.com/jobdesc.html?postId=1997884330793394176) |
| J-MM-27 | Tencent 腾讯 | 混元多模态大模型算法加速工程师 | Diffusion/多模态理解/语音/统一模型加速、量化/稀疏/蒸馏/投机解码/KV cache、生成对齐（DPO/RLHF）。 | TEG 混元；深圳/北京/上海/杭州；2026-12-18 更新。 | [https://careers.tencent.com/jobdesc.html?postId=2007768437438439424](https://careers.tencent.com/jobdesc.html?postId=2007768437438439424) |
| J-MM-28 | Tencent 腾讯 | 微信安全-大模型算法工程师-多模态方向 | 多模态内容安全、图文/视频/AIGC、CPT/SFT/RL/在线蒸馏、奖励模型、跨模态对齐、评测。 | WXG 微信安全；北京；2026-11-24 更新。 | [https://careers.tencent.com/jobdesc.html?postId=2122601212921688064](https://careers.tencent.com/jobdesc.html?postId=2122601212921688064) |
| J-MM-29 | Tencent 腾讯 | 光子 AI-高级研究员-语音合成与多模态大模型 | TTS/语音转换/音乐生成、全双工流式多模态、语音 tokenizer/适配器、扩散/流匹配/AR/编解码器。 | IEG 光子；深圳；2026-12-10 更新；博士。 | [https://careers.tencent.com/jobdesc.html?postId=2075441484701806592](https://careers.tencent.com/jobdesc.html?postId=2075441484701806592) |
| J-MM-30 | Perplexity | Member of Technical Staff (Software Engineer, Multimodal) | 实时语音/视觉多模态体验、会话基础设施、流式协议、工具/Agent 编排与生产系统。 | SF；2026-08 发布；偏后端/系统方向。 | [https://jobs.ashbyhq.com/Perplexity/6e328b72-9f57-49e0-a1a8-4428abf8ff81](https://jobs.ashbyhq.com/Perplexity/6e328b72-9f57-49e0-a1a8-4428abf8ff81) |

## 2. 从证据到能力模型：行业通用 vs 公司特定

### 行业通用能力（跨 9 家组织反复出现）

1. **视觉/多模态编码与对齐**：理解 ViT/动态分辨率/位置编码、CLIP/SigLIP 对比对齐、连接器与融合，能计算视觉 token/KV/注意力成本（OpenAI Data Understanding、Cohere Multimodal AI、Google DeepMind GenAI、Tencent 混元 Omni/OCR）。
2. **VLM 理解与训练阶段**：预训练/SFT/RLHF/DPO、OCR/文档/图表、视频时序理解、长上下文与视觉推理（Tencent 混元/微信 OCR/视频感知、Google DeepMind、Anthropic Visual Knowledge Work）。
3. **生成模型与可控生成**：扩散/流匹配/DiT、文生图/图生视频、ControlNet/ID 一致性、编辑与个性化、视频/音频生成（Tencent 混元 AIGC/文生图/光子语音、Google GenMedia、NVIDIA 视频生成）。
4. **多模态 RL 与后训练**：视觉推理 RLVR/GRPO、生成 RL/偏好优化、奖励建模、训练稳定性与 reward hacking、Blind RL 诊断（Tencent 混元多模态 RL、Anthropic Visual Knowledge Work、OpenAI Agent Post-Training）。
5. **多模态数据配方**：合成多模态数据（图像/音频/视频）、过滤/去重/质量控制、数据配比与数据改动测量、数据飞轮（OpenAI Data Understanding、Anthropic Visual Knowledge Work、Tencent 视频感知/OCR）。
6. **多模态评估与统计**：分层基准、幻觉/视觉必要性、置信区间与 held-out、LLM 裁判校准、污染审计、评测流程与结果归因（NVIDIA Physical AI Evaluation、Tencent 混元评测、Google DeepMind GenMedia Safety Evaluations）。
7. **多模态安全与红队**：视觉提示注入、跨模态越狱、图像攻击红队、安全后训练、运行时护栏、内容安全与威胁情报（Anthropic Visual Safety、OpenAI Multimodal Safety、Google DeepMind Alignment/Safety、Tencent 微信安全）。
8. **多模态推理与系统**：token 预算、EPD 解耦、量化/稀疏/蒸馏/投机解码/KV cache、低延迟流式与全双工、端侧与生产服务（Tencent 混元加速、Perplexity 实时语音/视觉、Thinking Machines Audio 低延迟推理）。
9. **Agent/具身与交互**：计算机使用/浏览器操作、视觉 grounding、长时程规划、VLA/机器人、3D/空间智能、实时音视频对话（OpenAI Computer Use、Anthropic Computer Use、Google DeepMind 机器人/实时对话、NVIDIA Robotics、Thinking Machines Vision）。
10. **实验设计与工程判断**：预算匹配消融、可复现、模型/数据卡、许可/隐私/内容溯源、跨团队协作与成本权衡（跨组织通用）。

### 公司/岗位特定要求（影响投递匹配，不写成行业门槛）

1. 语言/框架：Python、PyTorch、JAX、Megatron/vLLM/SGLang、分布式训练与推理引擎、低精度/量化、视频/音频处理栈。
2. 平台/产品：OpenAI 多模态/实时/Agent 产品、Anthropic 多模态与安全、Google/DeepMind Gemini 与机器人、NVIDIA 训练/推理与具身平台、腾讯混元/微信/云多模态业务、Perplexity 多模态检索。
3. 细分方向：VLM/OCR/文档、视觉推理 RL、生成/视频/世界模型、统一全模态、语音全双工、多模态评估与安全、VLA/具身、多模态 Agent、EPD/推理系统。
4. 职级/年限/学历（MS/PhD、2+ 年相关经验）、地点与现场要求（SF/NYC/Seattle/London/北京/上海/深圳等）、薪酬与股权、签证/安全审查。
5. 论文发表偏好（CVPR/ICCV/ECCV/NeurIPS/ICML/ICLR/ACL 等）、一作经历、开源模型/数据集贡献；加分信号而非统一门槛。
6. 团队/平台资源（大规模 GPU/视频数据/标注与红队团队）与招聘批次/团队规模。

## 3. 趋势证据（2024–2026）

1. **原生全模态与统一理解/生成**：Qwen3-Omni、Gemini 2.5、BAGEL、Janus-Pro、Chameleon/Emu3/Transfusion 等推动统一编码、理解与生成；岗位要求从“接一个视觉塔”转向统一架构、表示冲突与联合评估。
2. **视觉推理 RL 与生成 RL**：Vision-R1、MM-Eureka、Visual-RFT、Flow-GRPO、DanceGRPO、Blind RL、模块级 RL 等把 RLVR/GRPO 扩展到视觉推理与生成；岗位要求奖励设计、视觉依赖诊断与防 reward hacking。
3. **长视频、可控生成与世界模型**：Wan、HunyuanVideo、Seedance 1.5/2.0、EverMem、Beyond-the-Window 等推进长时程一致性、记忆与交互式生成；评估需覆盖时序/物理/身份一致性。
4. **多模态 Agent 与计算机使用**：OpenAI/Anthropic Computer Use、OSWorld/AndroidWorld、视觉注入与伪造 UI 研究；岗位要求视觉 grounding、长时程规划、工具调用与安全治理。
5. **数据配方与合成数据**：FineVision、DataComp-VLM、Data Foundations、自适应数据选择等；岗位要求过滤/去重/合成/配比/归因与预算匹配消融。
6. **视觉 token 压缩与 EPD 服务**：LLaVA-PruMerge、VisionZip、Matryoshka、Qwen2.5-VL、InternVL3、token pruning 幻觉研究、vLLM/SGLang EPD；岗位要求 token 预算、KV/FLOPs 估算与服务 SLO。
7. **多模态安全与视觉注入**：Image Hijacks、Repeat After Me、Web Agent Visual Injection、Render Before Reading、Adversarial Web Agent；岗位要求红队、指令层级、最小权限与纵深防御。
8. **端侧与实时语音交互**：CosyVoice 3、Seed-TTS、Kimi-Audio、Qwen3-Omni、Gemini 实时对话；岗位要求低延迟流式、全双工、音频 tokenizer 与端侧部署。

## 4. 新增/核验来源（节选）

本次新增并核验的来源覆盖：数据（data-foundations-mm-2026、cambrian-2024、llava-onevision-2024、molmo-2024、adaptive-mm-data-2026）、RL（vision-r1-2025、mm-eureka-2025、visual-rft-2025、flow-grpo-2025、dance-grpo-2025、deepeyes-2025、blind-rl-2026、module-specific-rl-2026）、压缩（llava-prumerge-2024、visionzip-2024、matryoshka-mm-2024、qwen25vl-2025、internvl3-2025、token-pruning-hallucination-2026）、视频（wan-2025、hunyuanvideo-2024、seedance-2025、seedance15-2025、seedance2-2026、evermem-2026、best-streaming-video-2026）、安全（image-hijacks-2023、repeat-after-me-2026、web-agent-visual-injection-2026、render-before-reading-2026、adversarial-web-agent-2026）、基准/模型（mathvista-2023、ocrbench-2023、video-mme-2024、video-mme-v2-2026、mmstar-2024、geneval-2023、qwen3-vl-2025、qwen3-omni-2025、gemini25-2025、bagel-2025、seed15-vl-2025、kimi-vl-2025、internvl35-2025、r1-onevision-2025、vlm-r1-2025、cosyvoice3-2025、seed-tts-2024、kimi-audio-2025、gemini-robotics15-2025、gr00t-n1-2025、pi05-2025、janus-pro-2025）。全部来源已通过 arXiv API 核验并写入 `src/data/knowledge/sources.json`。

## 5. 调研限制与反例

- 岗位样本偏向头部实验室与腾讯，不能代表全部行业；中国其他模型实验室、欧洲/日韩、传统行业与公共部门样本不足。
- 招聘 JD 描述的是“期望”，不等于日常真实工作比例；本指南用工作流、交付物与检验任务把期望转成可观察能力。
- 趋势判断基于 2024–2026 论文/技术报告与产品公告，部分方向（世界模型、全双工、具身 VLA）仍早期，状态标注为“试点/观察”。
- 不把单一榜单、单一模型或单一公司的年限/学历/薪酬写成行业门槛。

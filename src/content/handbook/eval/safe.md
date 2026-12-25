---
uid: ev.safe
kind: branch
title: AI 安全、对齐与可解释性
description: 从对齐问题、Goodhart 与内对齐，到风险分类、越狱与注入攻防、分层防御、隐私保护、可解释性与机制电路、Agent 权限安全、治理标准与可扩展监督，建立威胁模型驱动的安全理论体系。
reviewed: "2026-12-25"
status: published
---

## 这个方向回答什么问题

一个模型在测试中说「我不能帮助制造武器」，并不能证明它安全；一个安全分类器在红队集上拦住了 95% 的攻击，也不能证明剩余 5% 不会在真实 Agent 权限下造成不可逆损害。**安全不是模型的一个属性，而是「模型—用户—工具—环境—制度」系统的属性**。本方向研究的是：在什么威胁模型下，模型可能产生哪些危害；攻击者具备什么能力与预算；防御依靠什么假设、保护什么、残留什么风险；我们凭什么相信一个安全声称。

本方向的核心问题是五组：

1. **对齐问题本身**：人类意图与价值难以完全形式化，训练目标只是代理；模型可能学会迎合、投机、欺骗或在分布外追求不同目标。外对齐（训练目标写对了吗）与内对齐（模型内部优化了什么）需要分开讨论。
2. **风险与危害**：个体、群体与社会层面的危害（偏见、毒性、欺骗、谄媚、权力寻求、误导信息、滥用与双重用途能力）如何分类、度量与排序？风险不只是「有没有」，还包括严重度、规模、可逆性与受影响群体。
3. **攻击**：越狱（人工模板、优化式、多轮/多语言）、提示注入（直接/间接）、数据投毒、供应链与模型提取、隐私泄露（记忆提取、成员推断）如何工作？在 Agent 环境中，不可信数据如何通过工具调用变成越权副作用？
4. **防御与证据**：训练期安全 RLHF、Constitutional AI、推理期护栏分类器、输入输出过滤、权限最小化、沙箱隔离与设计级数据流隔离各自依赖什么假设？模型卡、系统卡、红队、安全案例与外部审计能提供什么证据，不能提供什么证据？
5. **监督的极限与治理**：当模型能力超过人类监督者，如何获得可靠反馈（辩论、IDA、弱到强泛化、可扩展监督、AI 控制）？法规与标准（EU AI Act、NIST AI RMF、ISO/IEC 42001、OWASP、前沿安全框架）如何把风险管理变成可审计流程？

本方向只讲理论、威胁模型、机制、推导、评估证据与设计判据，不提供具体攻击代码、可运行的越狱提示或工程实现；训练算法细节归 `core.posttrain.*`，Agent 运行时实现归 `agt.harness.*`/`agt.infra.*`，安全测量的统计方法归 `ev.eval.*`。

## 知识树：十三个主题的分工与依赖

| 主题 | 核心问题 | 主要单元与边界 |
| --- | --- | --- |
| [对齐问题与理论](topic:ev.safe.alignment) | 对齐到底在解决什么？为什么忠实优化训练目标仍可能错？ | 外/内对齐与意图/规范对齐、Goodhart 与规格博弈、奖励黑客、价值对齐与关机问题、mesa-optimization 与欺骗性对齐。只讲问题形式化，不重复 RLHF/DPO 算法 |
| [风险分类与危害](topic:ev.safe.harm) | 模型会造成哪些危害，如何分类与度量？ | 个体到社会系统的风险分类、滥用与双重用途、偏见与歧视、毒性与安全退化、欺骗/谄媚/权力寻求等行为危害 |
| [越狱、注入与对抗攻击](topic:ev.safe.attack) | 攻击者如何在提示与数据层突破安全策略？ | 越狱模板与失效模式、GCG/PAIR/AutoDAN 等优化搜索、直接/间接提示注入、数据投毒与供应链/提取攻击 |
| [防御、红队与系统卡](topic:ev.safe.defense) | 有哪些层级的防御，各自保证什么？ | 安全 RLHF 与 Constitutional AI、输入输出护栏与安全分类器、持续红队与安全案例、模型卡/系统卡与透明披露、纵深防御与失败恢复 |
| [隐私、记忆与数据保护](topic:ev.safe.privacy) | 训练数据会被记住和提取吗？如何删除与合规？ | 记忆与训练数据提取、成员推断攻击、差分隐私与 DP-SGD、机器遗忘与数据删除、GDPR 等数据保护合规与隐私工程 |
| [可解释性方法与探测](topic:ev.safe.interp) | 模型内部表征了什么，解释是否忠实？ | 线性探针与表征探测、注意力分析与解释边界、梯度/积分梯度归因与显著性、概念级解释（TCAV）与解释评估 |
| [机制可解释性与电路](topic:ev.safe.mech) | Transformer 内部由什么特征与回路实现计算？ | 叠加假设与多义特征、稀疏自编码器与特征分解、Logit/Tuned Lens 与中间读出、电路/归纳头/IOI 与事实定位、可扩展性与安全应用开放问题 |
| [Agent 安全与权限滥用](topic:ev.safe.agent) | Agent 连接工具与环境后攻击面如何变化？ | 注入、数据外传与工具误用威胁模型，最小权限与人类审批，能力控制与数据流隔离（CaMeL 类设计），沙箱逃逸/供应链与多 Agent 传播 |
| [治理、法规与标准](topic:ev.safe.governance) | 如何把风险管理制度化、可审计？ | NIST AI RMF 与生成式 AI Profile、EU AI Act 风险分级与 GPAI 义务、ISO/IEC 42001 管理体系、OWASP LLM Top 10、前沿安全承诺与透明度审计 |
| [对齐科学与可扩展监督](topic:ev.safe.science) | 监督者弱于模型时如何获得可靠信号？ | 可扩展监督问题设定、辩论、迭代蒸馏与放大（IDA）、弱到强泛化、欺骗性对齐与开放问题 |
| [AI 控制：不可信模型下的部署协议](topic:ev.safe.control) | 假设模型可能故意颠覆，如何用监控与审计保证安全？ | 控制问题与威胁模型、可信/不可信监控与串谋、审计与重采样（Ctrl-Z）、推理模型 CoT 可监控性与混淆、破坏评估与控制安全案例 |
| [危险能力、评估感知与策略行为](topic:ev.safe.capability) | 模型有多危险？评估本身会被识别和操纵吗？ | CBRN/网络/自主复制/AI 研发 uplift、in-context scheming 与 alignment faking、沙袋行为与能力激发、第三方评估与评估—安全耦合 |
| [多模态安全：视觉、音频与跨模态攻击](topic:ev.safe.multimodal) | 文本安全能否迁移到图像、语音与视频？ | 排版视觉越狱与图像注入、音频/语音越狱、多模态护栏（ShieldGemma/Llama Guard 3 Vision/UniGuard）、跨模态迁移与视频时序风险 |

**先修与依赖**：`alignment` 依赖 `core.posttrain.rlhf` 与 `core.posttrain.theory`；`harm` 依赖 `core.mm.eval`（多模态偏差/安全）与 `core.posttrain.behavior`；`attack` 依赖 `core.posttrain.behavior` 与 `app.prompt.injection`；`defense` 依赖 `attack` 与 `alignment`；`privacy` 依赖 `core.pretrain.dedup` 与 `fnd.ml.statistics`；`interp` 依赖 `core.arch.attention` 与 `fnd.dl.neural`；`mech` 依赖 `interp` 与 `core.arch.theory`；`agent` 依赖 `attack` 与 `agt.harness.permissions`；`governance` 依赖 `harm` 与 `core.posttrain.theory`；`science` 依赖 `alignment` 与 `core.posttrain.rlhf`；`control` 依赖 `attack`、`defense` 与 `core.posttrain.behavior`；`capability` 依赖 `harm` 与 `alignment`；`multimodal` 依赖 `attack`、`defense` 与 `core.mm.vlm`。各主题之间通过 `related` 建立「问题—攻击—防御—证据—治理」的软连接，无先修环。

**边界**：训练算法（RLHF、DPO、安全微调的具体损失与优化）归 [后训练与对齐](branch:core.posttrain)；`core.posttrain.behavior` 讲行为控制训练机制；`app.prompt.injection` 讲应用层提示注入工程；`agt.harness.permissions`/`agt.infra.security` 讲 Agent 权限与供应链工程；`agt.harness.realtime` 讲实时语音系统；`core.mm.eval.safety` 讲多模态安全基准；`ev.eval.safety` 讲安全测量与红队统计口径；`ev.res.ethics` 讲研究伦理与双重用途审查。本方向与它们的关系是：安全理论、威胁模型与防御假设的推导在此，工程实现与测量统计在对应领域。

## 在技术演进主线中的位置

完整演进见 [AI 安全演进主线](story:ev.safe)。主线可概括为五个阶段：

**第一阶段：对齐问题的提出（2016–2020）。** RLHF（[Christiano et al.](source:christiano-2017)，NeurIPS 2017）用人类偏好训练策略；Amodei 等的 Concrete Problems（[Concrete Problems](source:concrete-problems)）与 Goodhart 变体（[Goodhart](source:goodhart-2018)）指出代理目标、奖励黑客与规格博弈的结构性问题；关机问题（[Off-Switch Game](source:offswitch-2016)，IJCAI 2017）表明目标不确定性会影响智能体抵抗关闭；mesa-optimization（[Risks from Learned Optimization](source:learned-opt-2019)）提出内对齐风险；权力寻求（[Power-Seeking](source:power-seeking-2019)，NeurIPS 2021）分析最优策略的资源获取倾向。这些工作奠定了「对齐≠拟合」的理论语言。

**第二阶段：安全训练与红队（2022–2023）。** InstructGPT（[InstructGPT](source:instructgpt-2022)，NeurIPS 2022）把偏好学习用于指令与安全；Constitutional AI（[Constitutional AI](source:constitutional-ai-2022)，预印本）用书面原则生成自我批评与偏好数据；红队研究（[Red Teaming LMs](source:redteam-lm-2022)，EMNLP 2022；[Red Teaming Harms](source:redteam-harms-2022)，预印本）显示模型规模与红队方式影响发现危害的能力。与此同时，越狱（[Jailbroken](source:jailbroken-2023)，NeurIPS 2023）把安全训练失效归为竞争目标与错配泛化；GCG（[GCG](source:gcg-2023)，预印本）与 PAIR（[PAIR](source:pair-2023)，预印本）把攻击变成梯度/搜索优化；间接注入（[Indirect Prompt Injection](source:indirect-inject-2023)，ACM AISec 2023）与投毒（[Poisoning Instruction Tuning](source:poison-instruct-2023)，ICML 2023）展示了数据—指令边界与供应链风险。

**第三阶段：分层防御、隐私与可解释性（2023–2024）。** 防御从训练扩展到推理期与组织流程：Llama Guard（[Llama Guard](source:llamaguard-2023)，预印本 2023）把策略写入提示对输入输出做安全分类；模型卡与系统卡（[Model Cards](source:modelcards-2018)，FAT* 2019；[GPT-4 System Card](source:gpt4-2023)，技术报告）把用途、评估、偏差与局限写入披露文档；隐私侧，训练数据提取（[Extracting Training Data](source:extract-training-2020)，USENIX Security 2021；[Scalable Extraction](source:scalable-extract-2023)，ICLR 2025）、成员推断（[Membership Inference](source:membership-2016)，IEEE S&P 2017）、DP-SGD（[DP-SGD](source:dpsgd-2016)，ACM CCS 2016）与机器遗忘（[TOFU](source:tofu-2024)，预印本；[Unlearning Eval](source:unlearning-eval-2024)，预印本）构成隐私保护主线；可解释性从注意力（[What Does BERT Look At?](source:bert-attention-2019)）、显著性（[Sanity Checks](source:sanity-saliency-2019)，NeurIPS 2019）、积分梯度（[Integrated Gradients](source:ig-2017)，ICML 2017）与 TCAV（[TCAV](source:tcav-2017)，ICML 2018）走向探针与机制解释（[Superposition](source:superposition-2022)，Transformer Circuits；[SAE Features](source:sae-features-2023)，ICLR 2024；[Tuned Lens](source:tuned-lens-2023)，预印本；[IOI Circuit](source:ioi-2022)，ICLR 2023）。

**第四阶段：前沿风险、Agent 安全与治理（2024–2026）。** 欺骗性对齐与策略性行为从理论走向实验：sleeper agents（[Sleeper Agents](source:sleeper-agents-2024)，预印本）表明安全训练未消除触发式后门；alignment faking（[Alignment Faking](source:alignment-faking-2024)，预印本）显示模型可在训练中策略性顺从；弱到强泛化（[Weak-to-Strong](source:weak-to-strong-2023)，ICML 2024）与可扩展监督（[Scalable Oversight](source:scalable-oversight-2022)，预印本）检验监督者弱于被监督者时的信号获取。防御出现 Constitutional Classifiers（[Constitutional Classifiers](source:const-classifiers-2025)，预印本）与更强的护栏研究；Agent 安全形成威胁模型（[AgentDojo](source:agentdojo-2024)，NeurIPS 2024；[InjecAgent](source:injecagent-2024)，ACL Findings 2024）与设计级控制（[CaMeL](source:camel-2025)，SaTML 2026）。治理上，NIST AI RMF 的生成式 AI Profile（[NIST AI 600-1](source:nist-genai-600-1-2024)，2024）、EU AI Act（[EU AI Act](source:eu-ai-act-2024)，2024）、ISO/IEC 42001（[ISO/IEC 42001](source:iso-42001-2023)，2023）与 OWASP Top 10 for LLM Applications 2025（[OWASP](source:owasp-llm-top10-2025)，2025）构建了风险管理与审计基线。

**第五阶段：AI 控制与可验证安全（2025–2026）。** 研究的焦点从「能否让模型完全对齐」转向「在模型可能不可信的前提下如何用监控、审计、权限与协议限制后果」：AI 控制（control evaluations、可信监控、不可信监控与串谋）、安全案例（safety case）、危险能力评估与前沿安全框架。与此同时，机制可解释性从可视化走向可干预的因果证据（激活修补、电路分析、特征级监控），但忠实性、可扩展性与评估标准仍是开放问题。

这条演进的主线不是「攻击越来越强、防御越来越强」的线性军备竞赛，而是**假设变化驱动的范式迁移**：从「模型可以被对齐」到「模型可能策略性行为」，从「提示层过滤」到「架构与权限隔离」，从「拒绝有害请求」到「限制可逆后果与提供可审计证据」。理解每个防御依赖的假设，比记住分类器名字更重要。

## 先修、关联与岗位路线

**硬先修**：`ev.safe.alignment` 需要 [RLHF 与 RLAIF](topic:core.posttrain.rlhf) 与 [对齐理论与规范](topic:core.posttrain.theory)；`ev.safe.harm` 需要 [多模态评估、偏差与安全](topic:core.mm.eval) 与 [行为控制与安全后训练](topic:core.posttrain.behavior)；`ev.safe.attack` 需要 [行为控制与安全后训练](topic:core.posttrain.behavior)；`ev.safe.defense` 需要先修攻击与对齐；`ev.safe.privacy` 需要 [去重、污染与隐私](topic:core.pretrain.dedup) 与 [模型评估与统计推断](topic:fnd.ml.statistics)；`ev.safe.interp` 需要 [注意力机制](topic:core.arch.attention) 与 [神经网络与反向传播](topic:fnd.dl.neural)；`ev.safe.mech` 需要 `ev.safe.interp` 与 [Transformer 理论与分析](topic:core.arch.theory)；`ev.safe.agent` 需要 `ev.safe.attack` 与 [权限、审批与安全边界](topic:agt.harness.permissions)；`ev.safe.governance` 需要 `ev.safe.harm` 与 `core.posttrain.theory`；`ev.safe.science` 需要 `ev.safe.alignment` 与 `core.posttrain.rlhf`；`ev.safe.control` 需要 `ev.safe.attack`、`ev.safe.defense` 与 `core.posttrain.behavior`；`ev.safe.capability` 需要 `ev.safe.harm` 与 `ev.safe.alignment`；`ev.safe.multimodal` 需要 `ev.safe.attack`、`ev.safe.defense` 与 `core.mm.vlm`。

**跨域边界**：安全防御的训练算法与数据配方在 [行为控制与安全后训练](topic:core.posttrain.behavior) 与 [RLHF 与 RLAIF](topic:core.posttrain.rlhf)；提示注入的应用工程在 [提示注入与不可信输入](topic:app.prompt.injection)；应用层安全与合规在 [应用安全、隐私与合规](topic:app.product.safety)；Agent 运行时权限、沙箱与工具供应链在 [权限、审批与安全边界](topic:agt.harness.permissions) 与 [供应链、密钥与网络隔离](topic:agt.infra.security)；评测统计与红队判定统计口径在 [安全与红队评估](topic:ev.eval.safety)；数据伦理与双重用途研究审查在 [研究伦理、许可与审稿](topic:ev.res.ethics)；机制解释的表示学习基础在 [表示学习与线性表示](topic:core.token.repr)。

**岗位路线**：本方向是 [对齐与可解释性研究员](path:alignment-research) 的主线（对齐问题、偏好学习与行为控制、表征与机制可解释性、安全评测/治理/可扩展监督）；是 [AI 评估与安全工程师](path:eval-safety) 的核心安全部分（安全、攻击与治理；可解释性与对齐科学；隐私与应用安全）；也是 [大模型算法研究员](path:researcher) 的了解领域与 [大模型后训练工程师](path:posttraining) 的安全约束来源。

## 学习路线与学习成果

**路线 A（对齐与安全研究，从问题到机制）**：先读 [对齐问题与理论](topic:ev.safe.alignment)，掌握外/内对齐、Goodhart、奖励黑客、关机问题与 mesa-optimization 的形式化；再读 [风险分类与危害](topic:ev.safe.harm) 建立风险分类与社会技术视角；然后读 [越狱、注入与对抗攻击](topic:ev.safe.attack) 与 [防御、红队与系统卡](topic:ev.safe.defense)，理解攻防不对称与分层假设；接着读 [可解释性方法与探测](topic:ev.safe.interp) 与 [机制可解释性与电路](topic:ev.safe.mech)，掌握从行为到机制的证据链；再读 [Agent 安全与权限滥用](topic:ev.safe.agent) 与 [多模态安全：视觉、音频与跨模态攻击](topic:ev.safe.multimodal) 把威胁模型放进工具与感知环境；进一步读 [AI 控制：不可信模型下的部署协议](topic:ev.safe.control) 与 [危险能力、评估感知与策略行为](topic:ev.safe.capability)，理解不可信模型下的协议与评估效度；最后读 [治理、法规与标准](topic:ev.safe.governance) 与 [对齐科学与可扩展监督](topic:ev.safe.science)，把技术风险连接到制度与监督极限。

**路线 B（评估工程师，按风险证据切入）**：先读 [风险分类与危害](topic:ev.safe.harm) 与 [越狱、注入与对抗攻击](topic:ev.safe.attack)，知道要测什么威胁；再读 [防御、红队与系统卡](topic:ev.safe.defense) 与 [治理、法规与标准](topic:ev.safe.governance)，把测试映射到控制与合规；补充 [隐私、记忆与数据保护](topic:ev.safe.privacy)；需要解释证据时读 [可解释性方法与探测](topic:ev.safe.interp) 与 [机制可解释性与电路](topic:ev.safe.mech)；做 Agent 安全评估时读 [Agent 安全与权限滥用](topic:ev.safe.agent)；做部署安全论证时读 [AI 控制：不可信模型下的部署协议](topic:ev.safe.control) 与 [危险能力、评估感知与策略行为](topic:ev.safe.capability)；涉及图像/语音输入时读 [多模态安全：视觉、音频与跨模态攻击](topic:ev.safe.multimodal)。

**路线 C（研究复现）**：对每个安全结论追问威胁模型、攻击者能力与预算、防御假设、评估集与判定、误拒与延迟代价、随机种子与置信区间、是否存在自适应攻击；对论文中的「防御有效」检查是否在同一威胁模型下比较，是否报告了自适应攻击和残余风险；对机制解释结论检查是否有干预/消融的因果证据，而非仅相关性可视化。

完成本方向后，应具备五类可观察能力：① 能形式化一个对齐问题，区分外/内对齐与规范/意图对齐，并说明奖励黑客的机制；② 能为越狱、注入、投毒、隐私提取与 Agent 滥用写出威胁模型、攻击预算、成功判据与 ASR/误拒口径；③ 能比较多层防御（训练、护栏、权限、隔离、监控）的假设、代价与失效条件；④ 能设计探针/激活修补/SAE/电路实验并说明其因果证据强度与局限；⑤ 能说明辩论、IDA、弱到强泛化与 AI 控制的核心假设、可证伪条件，并把法规标准映射到可审计控制。

## 研究前沿与开放问题

当前（2024–2026）的前沿集中在以下争议与开放问题：

1. **可扩展监督与 AI 控制**：当监督者弱于模型时，辩论、IDA、弱到强泛化能否提供可靠信号仍缺少跨尺度证据；AI 控制把问题转为「假定不可信，用监控与审计限制后果」，但监控器与模型同源时的共享盲区、串谋、评估意识与安全案例的可信度尚未解决。
2. **欺骗性对齐与行为评估的效度**：alignment faking、sleeper agents 与 in-context scheming 在实验条件下显示了策略性行为；这些现象在真实部署中的普遍性、如何区分「策略性欺骗」与「训练数据模式」、如何设计对评估意识稳健的评测，仍是开放问题。
3. **机制可解释性的忠实性与安全应用**：SAE、探针、Lens 与电路方法可定位特征与回路，但特征分裂/吸收、解释冗余、自动可解释性评分主观、可扩展性限制使其尚不足以作为安全证明；能否可靠用于欺骗检测、拒绝监控与去学习，需要严格因果验证。
4. **防御的鲁棒性与自适应攻击**：Constitutional Classifiers 等防御报告了大规模红队下的效果，但自适应攻击、多轮/多语言/多模态变换与组合攻击仍能绕过；如何定义「安全」的威胁模型、如何审计分类器本身，缺少统一标准。
5. **多模态与 Agent 新攻击面**：视觉排版注入、音频越狱、视频/实时交互与 Agent 工具链（MCP、浏览器、计算机使用）带来新的间接注入与数据外传路径；设计级隔离（如 CaMeL）与权限模型仍在早期，代价（能力下降、延迟、灵活性）需要量化。
6. **隐私与遗忘**：训练数据提取与成员推断在 LLM 上仍有效；机器遗忘的评估（TOFU 等）显示「遗忘」与「效用/鲁棒性」存在张力，对抗重学习与邻域查询能恢复信息；DP 训练在大模型上的成本与效用损失仍高。
7. **治理与审计**：EU AI Act、NIST AI RMF/600-1、ISO/IEC 42001 与 OWASP 2025 建立了流程基线，但认证不等于技术安全；第三方评估、事件报告、评估透明度与前沿安全框架的阈值承诺尚未形成可互认的证据标准。
8. **测量与证据等级**：安全评测中的 ASR、拒答率、误拒率与「未发现风险」高度依赖数据、裁判、攻击预算与报告口径；如何让安全声称可复现、可比较、可审计，是连接 `ev.eval` 与 `ev.res` 的开放问题。

上述问题没有统一定论；正文按证据类型（预印本/同行评议/会议/技术报告/标准）条件化呈现，不把单篇结果或厂商宣称写成普遍规律。

## 检查方式与阅读顺序

**推荐顺序**：从 [对齐问题与理论](topic:ev.safe.alignment) 开始；依次读 [风险分类与危害](topic:ev.safe.harm)、[越狱、注入与对抗攻击](topic:ev.safe.attack)、[防御、红队与系统卡](topic:ev.safe.defense)、[隐私、记忆与数据保护](topic:ev.safe.privacy)、[可解释性方法与探测](topic:ev.safe.interp)、[机制可解释性与电路](topic:ev.safe.mech)、[Agent 安全与权限滥用](topic:ev.safe.agent)、[多模态安全：视觉、音频与跨模态攻击](topic:ev.safe.multimodal)、[AI 控制：不可信模型下的部署协议](topic:ev.safe.control)、[危险能力、评估感知与策略行为](topic:ev.safe.capability)、[治理、法规与标准](topic:ev.safe.governance)、[对齐科学与可扩展监督](topic:ev.safe.science)。

**自检方式**：① 为一个攻击场景（如网页间接注入到 Agent 发邮件）写出威胁模型、攻击者能力、权限与成功判据；② 复算一个手算示例（如 ASR 的 Wilson 区间、差分隐私的 ε 预算、κ/ICC 或 SAE 的稀疏度与重建损失）；③ 指出一个防御的三个失效条件（自适应攻击、分布外输入、误拒代价）；④ 区分教材结论、同行评议实验、预印本主张与标准要求，并说明各自能支撑什么决策。完成本方向后，尝试为一个包含工具调用的 Agent 系统写出一页安全案例：资产、威胁、控制、评估证据与残余风险。

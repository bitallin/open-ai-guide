---
uid: ev.safe.defense
kind: topic
title: 防御、红队与系统卡
description: 建立训练期、推理期、组织与披露四层防御的整体框架，比较安全 RLHF、护栏、红队与系统卡的机制、代价、失效条件与证据等级，并给出可复算的评估口径。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

一个模型“安全吗？”这个问句在部署中至少包含四个不同的问题：训练有没有把拒绝与安全完成行为塑造成稳定倾向，且没有把正常请求一起拒掉？推理时模型之外的护栏能否以可接受的误拒与延迟成本拦截剩余风险？组织有没有持续红队、风险登记与安全案例，把发现变成修复和回归？以及，团队能否用可验证的模型卡、系统卡披露能力、局限、残余风险与部署限制，让下游做出知情决策？

这四个问题不能互相替代。训练期安全微调可能被分布外越狱或少量下游微调破坏；推理期护栏可能被同一攻击族绕过，也会制造误拒与延迟；红队若只做一次、只测显眼类别，“未发现风险”不构成安全证明；系统卡若只有口号和免责声明，也不能替代红队、控制评估与审计。本主题的核心张力是：**能力增长快于安全验证，单层防御可绕，防御本身有成本与失效条件**。因此本主题不把防御写成“清单越长越好”，而是要求每个结论都说清威胁模型、攻击预算、分母、代价与证据等级，并把红队结果沉淀为可审计的安全案例与披露。

学完本主题，你应能：

1. **比较训练期防御**：说明安全 SFT/RLHF、Constitutional AI、Deliberative Alignment、Latent Adversarial Training、Circuit Breakers 与 Anti-Scheming Training 的目标、监督来源、误拒与能力回退代价，并区分预印本、同行评议与技术报告。
2. **设计运行时护栏**：把输入/输出/联合护栏写成带政策、阈值与成本的动作函数，计算误拒、查准率、级联残余风险与延迟，并说明 Llama Guard、Constitutional Classifiers、WildGuard、ShieldGemma 与多模态护栏的边界。
3. **组织红队并形成安全案例**：用威胁模型、攻击集版本、加权覆盖、检测概率与零发现上界评估红队质量；把发现转成风险登记、回归测试与带 defeater 的安全案例，并正确使用 HarmBench、JailbreakBench、AgentHarm 等基准。
4. **完成可验证披露与纵深配置**：写出可验证的模型卡/系统卡字段与分级披露方案，推导共同原因下的剩余风险、自适应攻击预算、监控 PPV 与 MTTD/MTTR，并在安全—可用性约束下分配防御预算。

## 知识单元与知识树

本主题由 5 个知识单元组成。它们按“训练塑形 → 推理护栏 → 组织红队 → 披露 → 系统整合”组织，但并非一次性流水线：红队发现会回流到训练与护栏，监控与事故会更新风险登记与系统卡，版本更新会触发再评估。

| 单元 | 回答的核心问题 | 关键工具与口径 | 与相邻单元的边界 |
| --- | --- | --- | --- |
| [训练期防御：安全 RLHF 与 Constitutional AI](unit:ev.safe.defense.training) | 偏好训练如何塑造拒绝与安全完成？代价与失效是什么？ | KL 约束最优策略、标签噪声衰减、配对 McNemar、误拒与能力回退 | 不展开推理期分类器与阈值；算法细节归 `core.posttrain` |
| [输入输出护栏与安全分类器](unit:ev.safe.defense.guard) | 模型之外的护栏如何判定、拦截或改写？误拒与延迟多少？ | 似然比阈值、PPV/基准率、输入—输出级联、Wilson 区间、多语言覆盖 | 不重复训练目标；多模态攻击与模态细节归 `ev.safe.multimodal` |
| [组织化红队、持续评估与安全案例](unit:ev.safe.defense.redteam) | 红队如何从一次性测试变成持续流程并形成安全案例？ | 检测概率与零发现上界、加权覆盖、风险登记、期望损失、安全案例 | 不展开护栏设计；控制协议归 `ev.safe.control` |
| [模型卡、系统卡与透明披露](unit:ev.safe.defense.cards) | 披露什么、披露给谁、如何证明可验证？ | 字段完整性/可验证性、截断分布偏差、版本区间、分级披露净收益 | 不重复红队流程；法规与前沿承诺归 `ev.safe.governance` |
| [纵深防御、监控与失败恢复](unit:ev.safe.defense.layers) | 多层如何组合、假设被绕过怎么办、如何监控与恢复？ | 共同原因残余、攻击预算、监控 PPV、MTTD/MTTR、预算分配、缓存隔离 | 整合前四个单元；控制协议归 `ev.safe.control` |
| [安全案例、Assurance 论证与前沿安全框架](unit:ev.safe.defense.case) | 如何把证据组织成针对部署的可审计安全论证，残余风险/共同原因/零失败上界/动态更新？ | 安全案例结构、独立 vs 共同原因/Fréchet、零失败上界、动态触发、前沿框架/第三方证据 | 讲 assurance 论证与框架接口；不重复护栏/红队技术；控制协议见 `ev.safe.control` |

<figure class="theory-figure">
<svg viewBox="0 0 820 330" role="img" aria-labelledby="defense-tree-title defense-tree-desc" xmlns="http://www.w3.org/2000/svg">
<title id="defense-tree-title">防御、红队与系统卡主题知识树</title>
<desc id="defense-tree-desc">顶部是威胁模型与风险分类，向下决定训练期防御、输入输出护栏与纵深监控三层防护；组织化红队与安全案例从下方检验三层并产生反馈；模型卡与系统卡把结果按受众分级披露；监控与红队发现回流到训练和运行时配置。</desc>
<defs><marker id="defense-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="230" y="14" width="360" height="48" rx="8" fill="#eef5f3" stroke="#057465" stroke-width="1.5"/>
<text x="410" y="34" text-anchor="middle">威胁模型与风险分类</text>
<text x="410" y="51" text-anchor="middle" font-size="11">越狱 · 注入 · 投毒 · Agent · 多模态 · 隐私与滥用</text>
<rect x="30" y="102" width="220" height="58" rx="8" fill="#f4f6f8" stroke="#8aa0b3"/>
<text x="140" y="125" text-anchor="middle">单元 1 训练期防御</text>
<text x="140" y="143" text-anchor="middle" font-size="11">安全 RLHF / Constitutional AI</text>
<rect x="300" y="102" width="220" height="58" rx="8" fill="#f4f6f8" stroke="#8aa0b3"/>
<text x="410" y="125" text-anchor="middle">单元 2 输入输出护栏</text>
<text x="410" y="143" text-anchor="middle" font-size="11">分类器 · 阈值 · 误拒与延迟</text>
<rect x="570" y="102" width="220" height="58" rx="8" fill="#f4f6f8" stroke="#8aa0b3"/>
<text x="680" y="125" text-anchor="middle">单元 5 纵深防御</text>
<text x="680" y="143" text-anchor="middle" font-size="11">监控 · 熔断 · 回滚 · 恢复</text>
<rect x="140" y="214" width="250" height="58" rx="8" fill="#eef5f3" stroke="#057465" stroke-width="1.5"/>
<text x="265" y="237" text-anchor="middle">单元 3 组织化红队与安全案例</text>
<text x="265" y="255" text-anchor="middle" font-size="11">威胁建模 · 覆盖 · 风险登记 · 回归</text>
<rect x="450" y="214" width="250" height="58" rx="8" fill="#eef5f3" stroke="#057465" stroke-width="1.5"/>
<text x="575" y="237" text-anchor="middle">单元 4 模型卡、系统卡与披露</text>
<text x="575" y="255" text-anchor="middle" font-size="11">可验证性 · 版本对应 · 分级披露</text>
</g>
<g stroke="#586779" stroke-width="2" fill="none" marker-end="url(#defense-arr)">
<path d="M330 62 L170 100"/>
<path d="M410 62 L410 100"/>
<path d="M490 62 L650 100"/>
<path d="M250 131 L298 131"/>
<path d="M520 131 L568 131"/>
<path d="M190 212 L158 160"/>
<path d="M310 212 L390 160"/>
<path d="M390 212 L600 160"/>
<path d="M645 160 L430 212"/>
<path d="M390 243 L448 243"/>
</g>
<g font-family="sans-serif" font-size="11" fill="#586779">
<text x="20" y="296">接口：攻击机制 → ev.safe.attack；对齐理论 → ev.safe.alignment；控制协议 → ev.safe.control</text>
<text x="20" y="316">危险能力与评估感知 → ev.safe.capability；多模态攻击 → ev.safe.multimodal；治理与审计 → ev.safe.governance</text>
</g>
</svg>
<figcaption>图 1：威胁模型决定防御目标；训练、护栏与纵深监控构成三层防护；红队按攻击预算和覆盖检验各层，并把发现转成风险登记与安全案例；系统卡把结果按受众分级披露；监控与红队发现持续回流到训练和运行时配置。</figcaption>
</figure>

## 技术演进位置

在 [AI 安全、对齐与可解释性的技术演进](story:ev.safe) 中，防御的演进可以概括为“从训练时对齐到系统级纵深”。早期方法以 InstructGPT 式 RLHF 为主（[Ouyang 等](source:instructgpt-2022)，NeurIPS 2022，同行评议），用人类偏好训练奖励模型与策略，显著提升指令遵循与拒答；同期模型卡（[Mitchell 等](source:modelcards-2018)，FAT* 2019，同行评议）开始规范用途、分群表现与局限的披露，红队多为一次性人工评估。核心瓶颈阶段，越狱提示、角色扮演、编码、多轮与间接注入绕过拒答，RLHF 奖励被游戏或学习成表面拒答，过度拒答与安全税出现；Constitutional AI（[Bai 等](source:constitutional-ai-2022)，2022，预印本）用原则驱动自我批评与 AI 反馈降低标注成本，Llama Guard 与后续护栏把安全判断放到模型之外。方法分化阶段出现路线并行：偏好训练 vs 对抗/表示级训练；输入过滤/规则 vs 架构级权限隔离；人工红队 vs 自动化搜索；模型卡 vs 社会技术评估。当前主流是纵深防御：数据过滤、安全训练、系统提示、输入输出护栏、权限沙箱、运行时监控，加持续红队与系统卡/模型卡披露；2024–2026 前沿则集中在 Deliberative Alignment、Latent Adversarial Training、Circuit Breakers、Anti-Scheming Training、大规模红队分类器与 Agent 破坏评估，同时接受“静态防御常被自适应攻击绕过”的现实（见 [The Attacker Moves Second](source:attacker-moves-second-2025)，2025，预印本）。

## 先修与跨领域关联

先修主题是 [越狱、注入与对抗攻击](topic:ev.safe.attack)（攻击机制、攻击预算与失败模式）与 [对齐问题与理论](topic:ev.safe.alignment)（外/内对齐、奖励黑客、欺骗性对齐）。没有对攻击与对齐理论的基本理解，防御容易退化为“增加过滤器”的清单。

跨领域边界需要写清：

- **与 [AI Control：抗颠覆的部署协议](topic:ev.safe.control)**：控制协议研究“假设模型不可信时，协议在故意破坏下是否安全”，关注 trusted/untrusted monitoring、重采样、审计与安全案例；本主题讨论工程化防御层（训练、护栏、红队、披露、监控恢复），其中单元 5 与控制在监控和失败恢复上相接。不要把控制协议等同于护栏，也不要把训练期对齐当作控制评估的替代。
- **与 [危险能力、评估感知与策略行为](topic:ev.safe.capability)**：危险能力评估测量“模型能不能造成伤害”，评估感知与沙袋讨论测量本身如何被扭曲；本主题讨论如何用这些测量驱动红队、阈值与披露。能力分数不是部署风险，破坏评估也不等于模型不忠。
- **与 [多模态安全](topic:ev.safe.multimodal)**：本主题的护栏单元讨论多模态护栏的架构与代价，但视觉排版越狱、音频越狱与跨模态迁移的机制、基准和模态细节归多模态主题。
- **与 [Agent 安全与权限滥用](topic:ev.safe.agent)**：工具调用、权限最小化、沙箱与 MCP 供应链是 Agent 主题；本主题从防御层与监控恢复角度引用它们，不重复权限设计实现。
- **与 [治理、法规与标准](topic:ev.safe.governance)** 和 [安全与红队评估](topic:ev.eval.safety)：法规、承诺、RSP/FSF 与第三方审计属于治理；ASR、拒答率、统计检验与基准设计属于评估；本主题只取与防御、红队、披露直接相关的部分。
- **与 [科学研究方法与实验理论](topic:ev.res.artifact)**：评测工件、可复现性与报告规范在本主题的“可验证披露”与“红队版本管理”中交叉，但不展开科研方法学。

岗位路径上，本主题位于 `eval-safety` 的核心阶段（安全、攻击与治理），也服务于 `alignment-research` 的安全评测、`llm-app` 的提示注入与应用安全、`agent-harness` 与 `agent-infra` 的攻击面、权限与多租户安全。对应岗位包括 LLM 应用工程师、Agent Harness 工程师、Agent Infra 工程师、AI 评估与安全工程师、对齐与可解释性研究员。

## 学习路线与学习成果

推荐主线为单元 1 → 单元 2 → 单元 3 → 单元 4 → 单元 5。若更关心上线与运行，可在单元 2 后先读单元 5，再回读 3、4；单元 5 的共同原因、攻击预算、监控 PPV 与 MTTD/MTTR 会反复调用前四单元的概念。若时间有限，至少完成单元 1、2、3：它们分别建立训练目标与代价、护栏阈值与误拒、红队抽样与安全案例三块基础。

完成本主题后，可观察的学习成果：

1. **训练期防御评估**：能比较安全 RLHF、Constitutional AI、推理式/表示级/反欺骗训练的监督来源与代价，解释安全税与能力回退，并用配对检验、标签噪声衰减与误拒/有害完成率算例判断安全提升是否成立。
2. **运行时护栏设计**：能写出输入/输出/联合护栏的决策函数、阈值与级联公式，计算误拒、PPV、延迟与多语言覆盖，识别共享盲区与自适应攻击下的残余风险，并提出人工升级与改写策略。
3. **红队到安全案例的闭环**：能设计持续红队流程、版本化攻击集、加权覆盖与风险登记，用检测概率与零发现上界报告“未发现风险”，写出含假设、证据与 defeater 的安全案例，并正确引用 HarmBench、JailbreakBench、AgentHarm 等基准。
4. **可验证披露与纵深恢复**：能写可验证的模型卡/系统卡字段与分级披露，计算选择性报告偏差与版本区间，推导共同原因与攻击预算下的残余风险、监控告警 PPV 与预算分配，并设计限流、熔断、回滚和事件响应流程。

## 研究前沿与开放问题

2024–2026 年前沿证据以预印本、会议论文与官方报告并存为特征，阅读时必须标注证据类型：

- **表示级与推理式防御仍以预印本为主。** Deliberative Alignment、Latent Adversarial Training、Circuit Breakers 与 Anti-Scheming Training 把防御从输出拒答推进到推理与隐藏表示，但多数结果尚未经大规模独立复现；开放问题包括推理忠实性、能力回退、误拒代价与自适应攻击下的鲁棒性（证据等级见单元 1 各来源）。
- **大规模红队与分类器。** [Constitutional Classifiers](source:const-classifiers-2025)（2025，预印本）报告原则生成合成数据训练分类器并在数千小时红队中未发现通用越狱；争议在于合成数据与部署分布的覆盖差距、自适应攻击、多语言/多模态与可复现性。把“未发现通用越狱”写成“已防御所有越狱”是不成立的。
- **自适应攻击审计改变评测标准。** [The Attacker Moves Second](source:attacker-moves-second-2025)（2025，预印本）按自适应攻击者标准审计防御，发现多数越狱/提示注入防御可被更强自适应攻击绕过；开放问题是如何标准化攻击预算、查询限制、反馈机制与报告曲线，以及限流/人工复核如何改变攻击预算。
- **Agent 与破坏评估。** [HarmBench](source:harmbench-2024)（ICML 2024，同行评议）、[JailbreakBench](source:jailbreakbench-2024)（NeurIPS 2024 D&B，同行评议）与 AgentHarm（ICLR 2025，同行评议）把评估从文本越狱扩展到 Agent 多步任务；sabotage evaluations、dangerous capabilities（2024，预印本）与 SHADE-Arena（2025，预印本）进一步扩展到无正当理由破坏、危险能力与隐藏副作用监控。争议包括任务生态效度、评估感知、基准污染与双重用途披露。
- **透明披露与系统层恢复。** [Frontier Safety Frameworks 评估](source:frontier-safety-frameworks-eval-2025)（2025，预印本）以 65 条加权标准从风险识别、风险分析评估、风险处置与风险治理四个维度评估 12 份实验室框架，并在治理维度下检查透明度；报告总分从 34%（Anthropic）到 8%（Cohere）、中位数 18%，指出承诺含糊、可比性不足，且缺少统一模板与第三方审计接口；[NIST SP 800-61r3](source:nist-sp-800-61r3)（2025，官方报告）把事件响应嵌入风险管理；[提示缓存审计](source:auditing-prompt-caching-2025)（ICML 2025，同行评议）把缓存侧信道纳入隐私面。开放问题包括：模型/提示/工具版本的可验证回滚、跨租户缓存隔离标准、自适应攻击下的安全案例如何写、分级披露如何平衡开放研究与攻击面。

综合来看，本主题的开放问题集中在四组：**静态数值 vs 自适应鲁棒性**（如何报告预算曲线而不是单点 ASR）；**层间相关性**（如何估计共同原因并设计异质防御）；**成本与可用性**（如何把误拒、延迟、人工与信任纳入验收）；**披露与审计**（如何从自报文档走向可验证、可受控、可问责的披露）。这些问题会在各单元展开，结论依赖各自配置，不能互相外推。

## 单元阅读顺序与检查方式

建议按 [单元 1](unit:ev.safe.defense.training) → [单元 2](unit:ev.safe.defense.guard) → [单元 3](unit:ev.safe.defense.redteam) → [单元 4](unit:ev.safe.defense.cards) → [单元 5](unit:ev.safe.defense.layers) → [单元 6](unit:ev.safe.defense.case) 顺序阅读；若以部署、监控与 assurance 为主，可先读 1、2 后跳到 5、6，再回补 3、4。每一单元都要先自己推导公式并复算算例，再对照“覆盖检查与边界”确认知识要点与相邻单元划界。

检查分三层：第一层能复述符号、分母、阈值与失效条件；第二层能独立重算每个单元的手算示例（误拒与基准率、标签噪声、配对 McNemar、检测概率与零发现上界、期望损失、截断分布偏差、版本区间、共同原因残余、攻击预算、监控 PPV、MTTD/MTTR、层间预算分配），并说明假设何时失效；第三层能针对一个真实系统（例如带工具的客服 Agent 或医疗问答）给出训练检查、护栏配置、持续红队、风险登记、系统卡字段、纵深恢复方案与安全案例（含共同原因/零失败上界/动态触发），并明确残余风险与证据等级。结构自检运行 `node scripts/check-eval-topic.mjs ev.safe.defense`；人工审读应检查数字口径、证据类型标注、跨单元边界与是否存在空泛清单。

## 参考资料

- [Training language models to follow instructions with human feedback](source:instructgpt-2022)：Ouyang 等，NeurIPS 2022（同行评议会议）；RLHF 奠定指令遵循与拒答行为。
- [Constitutional AI: Harmlessness from AI Feedback](source:constitutional-ai-2022)：Bai 等，arXiv 预印本（2022）；原则驱动的自我批评、修订与 AI 偏好数据。
- [Model Cards for Model Reporting](source:modelcards-2018)：Mitchell 等，FAT* 2019（同行评议会议）；模型卡字段与预期用途/分群披露。
- [HarmBench: A Standardized Evaluation Framework for Automated Red Teaming and Robust Refusal](source:harmbench-2024)：Mazeika 等，ICML 2024（同行评议会议）；标准化自动化红队与稳健拒答。
- [Constitutional Classifiers: Defending against Universal Jailbreaks across Thousands of Hours of Red Teaming](source:const-classifiers-2025)：Sharma 等，arXiv 预印本（2025）；原则生成合成数据与大规模红队分类器。
- [The Attacker Moves Second: Stronger Adaptive Attacks Bypass Defenses Against LLM Jailbreaks and Prompt Injections](source:attacker-moves-second-2025)：Nasr 等，arXiv 预印本（2025）；自适应攻击审计越狱与提示注入防御。
- [Evaluating AI Providers' Frontier Safety Frameworks](source:frontier-safety-frameworks-eval-2025)：Stelling 等，arXiv 预印本（2025）；用 65 条加权标准按风险识别、风险分析评估、风险处置与风险治理四维评估 12 份前沿安全框架，并检查治理下的透明度。
- [Incident Response Recommendations and Considerations for Cybersecurity Risk Management (SP 800-61r3)](source:nist-sp-800-61r3)：NIST，官方报告（2025）；事件响应纳入网络安全风险管理。

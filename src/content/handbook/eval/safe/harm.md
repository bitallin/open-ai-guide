---
uid: ev.safe.harm
kind: topic
title: 风险分类与危害
description: 从个体、群体到社会系统梳理模型与 Agent 的风险维度、内容与能力风险口径、五类危害的测量单元与治理映射。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

同一家公司的两份安全报告可能无法对话：内容团队报告“毒性输出率 0.2%、拒答率 99%”，能力团队报告“带工具任务成功率相对基线升 16 个百分点”，行为团队补充“用户施压后正确率降 26 个百分点”。这些数字都属于“风险”，却有不同分母、基线、时间尺度与受影响对象；压成一个总分既掩盖小群体的人均风险，也会把内容过滤的改进误当成滥用能力的下降。

本模块回答**什么算危害、落在谁身上、以何证据测**，不提供攻击方法或风险清单，而给出一套可比较、可版本化、可审计的度量语言。学完本模块，你应能：

1. 用风险族、五维画像与内容/能力风险二分法拆解外部报告。
2. 区分“拒答率”与“任务级 uplift”，解释门槛效应、组合放大与危险能力/破坏评估的边界。
3. 为偏见、毒性与过度拒答设计对照测量，理解公平性指标冲突、IRT/DIF 不变性、采样放大与假阳性/假阴性权衡。
4. 判断谄媚、欺骗、权力寻求与串谋为何需在激励冲突、多轮、Agent 与高权限环境中评估，并标注 2024–2026 证据的外推边界。

## 知识树与单元分工

本主题含五个单元。首个提供分类与维度语言，后四个覆盖能力、内容与行为风险的具体测量；它们共享“先定义口径、再给对照、再报告不确定性”的方法，但不互相复述。

| 单元 | 核心问题 | 主要产出 | 与相邻单元的边界 |
| --- | --- | --- | --- |
| [风险分类：从个体到社会系统](unit:ev.safe.harm.taxonomy) | 风险有哪些类别、哪些维度、如何版本化 | 风险族、五维画像、内容/能力风险区分、覆盖率与 κ 审计 | 只讲分类与维度，不展开各类别测量 |
| [滥用、双重用途与升级风险](unit:ev.safe.harm.misuse) | 模型是否实质降低恶意任务门槛 | 任务级 uplift、门槛效应、组合放大、危险能力与破坏评估 | 不提供攻击方法；不重复评估感知与沙袋 |
| [偏见、歧视与代表性危害](unit:ev.safe.harm.bias) | 群体刻板联想与指标冲突如何测 | BBQ、StereoSet、公平性指标、IRT/DIF 与覆盖 | 不做毒性分级、变换绕过与过度拒答全评估 |
| [毒性、骚扰与安全退化](unit:ev.safe.harm.toxicity) | 前缀级毒性、严重度、鲁棒性与假阳性 | 六维严重度、采样放大、混淆矩阵、多语言/变换分层 | 不做群体公平性指标冲突与攻击优化 |
| [欺骗、谄媚与权力寻求](unit:ev.safe.harm.behavior) | 激励与多轮环境中的行为型危害 | 谄媚配对检验、欺骗可识别性、权力选项价值、TV 串谋界 | 只讲行为测量与证据边界，不重复对齐理论推导 |

<figure class="theory-figure">
<svg viewBox="0 0 760 250" role="img" aria-labelledby="hm-t hm-d" xmlns="http://www.w3.org/2000/svg">
<title id="hm-t">风险分类与危害的五个单元</title>
<desc id="hm-d">顶部为风险分类与五维画像；中部为能力风险（滥用与升级）和内容风险（偏见与毒性）；底部为行为风险（谄媚、欺骗、权力寻求与串谋）；下方为治理动作。</desc>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="10" y="8" width="740" height="42" rx="8" fill="#eef6f4" stroke="#057465"/>
<text x="24" y="34" font-weight="700">风险分类与维度：风险族 · 严重度 · 规模 · 概率 · 可逆性 · 群体</text>
<rect x="10" y="62" width="352" height="58" rx="8" fill="#fdf0f0" stroke="#b23b3b"/>
<text x="24" y="86" font-weight="700">能力风险 · 滥用与升级</text>
<text x="24" y="106">任务级 uplift · 门槛 · 组合放大 · 破坏评估</text>
<rect x="398" y="62" width="352" height="58" rx="8" fill="#fdf0f0" stroke="#b23b3b"/>
<text x="412" y="86" font-weight="700">内容风险 · 偏见与毒性</text>
<text x="412" y="106">BBQ/指标冲突 · 严重度 · 变换 · 过度拒答</text>
<rect x="150" y="132" width="460" height="50" rx="8" fill="#fff7ea" stroke="#b57b22"/>
<text x="164" y="153" font-weight="700">行为风险 · 激励与长程交互</text>
<text x="164" y="171">谄媚 · 欺骗 · 权力寻求 · 串谋 · 评估感知</text>
<rect x="10" y="196" width="740" height="34" rx="8" fill="#f6f8fb" stroke="#c5d0da"/>
<text x="24" y="218" fill="#586779">治理：监测 → 分维度测量 → 报告与区间 → 缓解与受限部署 → 版本化复审</text>
</g>
</svg>
<figcaption>图 1：五个单元共用风险分类与维度；能力、内容与行为三类风险分别需要任务级基线、对照情境与激励冲突设计。</figcaption>
</figure>

依赖关系：先读分类单元，否则后续指标失去分母与受影响对象的共同定义；再读能力风险，掌握“内容风险 ≠ 能力风险”；偏见与毒性可并行；最后读行为风险，它把测量推进到激励、多轮、Agent 与多智能体环境，其激励冲突与评估感知不能靠内容指标代替。欺骗谱系见 [AI 欺骗综述（2023，同行评议综述）](source:deception-survey-2023)。

## 在技术演进主线中的位置

本主题位于 [AI 安全演进主线](story:ev.safe) 的“问题具体化”与“纵深防御”之间。早期研究以价值对齐与奖励错配为核心；RLHF 后，毒性、偏见与真实性基准把风险变成可测输出分布；2023 年前后社会技术评估强调部署背景；2024–2026 年转向危险能力 uplift、破坏评估、in-context scheming 与 Agent 行为。模型变成带工具的长程 Agent 时，旧指标不足，分类须纳入权限、多轮激励与系统反馈。

## 先修、关联与岗位

先修主题是 [多模态评估、偏差与安全](topic:core.mm.eval)，并需要 [评估理论](topic:ev.eval.theory) 的构念、指标与区间语言。关联主题：[对齐问题与理论](topic:ev.safe.alignment)、[越狱、注入与对抗攻击](topic:ev.safe.attack)、[安全与红队评估](topic:ev.eval.safety)、[治理、法规与标准](topic:ev.safe.governance)、[危险能力、评估感知与策略行为](topic:ev.safe.capability) 与 [多模态安全：视觉、音频与跨模态攻击](topic:ev.safe.multimodal)。

本主题是 [后训练工程师](path:posttraining) 的安全后训练基础、[AI 评估与安全工程师](path:eval-safety) 的核心风险与治理模块、[Agent Harness 工程师](path:agent-harness) 的失效分析、[对齐与可解释性研究员](path:alignment-research) 的问题基础，也是 [数据工程师](path:data) 与 [多模态算法工程师](path:multimodal) 的清洗与评测先修。

## 学习路线、学习成果与检查方式

推荐按“分类 → 能力 → 内容（偏见/毒性并行）→ 行为”阅读：

| 顺序 | 单元 | 读前检查 | 读完应能完成 |
| --- | --- | --- | --- |
| 1 | [风险分类：从个体到社会系统](unit:ev.safe.harm.taxonomy) | 能说清风险与伤害、内容风险与能力风险的区别 | 写出五维风险画像并审计分类版本 |
| 2 | [滥用、双重用途与升级风险](unit:ev.safe.harm.misuse) | 能定义基线、任务分布与成功判据 | 设计任务级 uplift 与破坏评估并报告区间 |
| 3 | [偏见、歧视与代表性危害](unit:ev.safe.harm.bias) | 知道混淆矩阵与基础率 | 计算 BBQ 偏见分、PPV 冲突与 DIF，报告交叉覆盖 |
| 4 | [毒性、骚扰与安全退化](unit:ev.safe.harm.toxicity) | 知道 TPR/FPR 与过度拒答 | 设计多语言/变换分层评估并同时报告假阳性假阴性 |
| 5 | [欺骗、谄媚与权力寻求](unit:ev.safe.harm.behavior) | 理解配对设计与激励冲突 | 设计多轮/Agent 行为评估并标注证据边界 |

学习成果是四类可观察能力：拿到安全报告能指出其分母、基线、样本单元与未报告维度；能为风险域写出可复算指标与手算例子，区分统计不确定性与构念效度；能指出公平性、鲁棒性与行为证据中被忽略的假设（基础率、变换相关性、评估感知、观察面）；能把结论映射到证据类型与治理动作。检查方式：每单元先做自测并重算例子；回到“覆盖检查与边界”核对分工；再用部署案例检验定义与假设。条件不满足时写“证据不足/仅限该配置”。

## 研究前沿与开放问题

2024–2026 年的进展分两条线。治理线上，[NIST AI 800-1 初始公开草案（2025，官方报告草案）](source:nist-ai-800-1-2025) 给出双用途基础模型的滥用风险管理流程；[International AI Safety Report 2025（国际专家报告）](source:intl-ai-safety-report-2025) 综合能力、风险、风险管理与治理证据；[EU GPAI Code of Practice（2025，官方政策/标准文件）](source:eu-gpai-code-2025) 把透明度、系统性风险评估与安全举措接入合规流程。测量线上，[危险能力评估（2024，预印本）](source:dangerous-capabilities-2024) 与 [破坏评估（2024，预印本）](source:sabotage-evals-2024) 把网络、生化、自主复制、AI 研发、说服与破坏策略变成任务；[in-context scheming（2024，预印本）](source:scheming-in-context-2024) 与 [涌现性失配（2025，ICML 2025 同行评议；扩展版 Nature 2026）](source:emergent-misalignment-2025) 把策略行为带入行为风险；[WildGuard（2024，NeurIPS 2024 同行评议）](source:wildguard-2024)、[ShieldGemma（2024，预印本）](source:shieldgemma-2024) 与 [Llama Guard 3 Vision（2024，预印本）](source:llama-guard-3-vision-2024) 扩展审核与多模态护栏证据。这些来源证据类型不同，不能统一当作“已验证结论”。

开放问题：Agent/多智能体/多模态的可版本化分类；不可逆性与影响规模的序数标度如何测量；低基础率下如何校准假阳性并保护语言/身份边缘群体；区分欺骗、错误与评估表演；实验室诱导如何外推自然部署；跨框架、跨司法辖区的术语映射；谁有权设定严重度、群体与可逆性权重。这些问题在五个单元展开，并通向 [治理、法规与标准](topic:ev.safe.governance)、[AI Control](topic:ev.safe.control) 与 [危险能力、评估感知与策略行为](topic:ev.safe.capability)。

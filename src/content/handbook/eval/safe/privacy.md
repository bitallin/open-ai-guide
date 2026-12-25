---
uid: ev.safe.privacy
kind: topic
title: 隐私、记忆与数据保护
description: 沿“数据被记住—被提取—被推断—被形式化保护—被删除—被合规治理”的链条，建立大模型隐私威胁模型、评估口径、DP 与遗忘边界及隐私工程方法。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

设想一条从数据到部署再回到制度的完整链路。训练语料中有一段公开接口文档的 40 个 token 前缀、一个内部工单里的邮箱与电话、一批受许可限制的文章；模型训练后能记住其中一部分。部署时，系统把内部文档放入 RAG 索引，把用户提示写入日志，让第三方工具处理问题，并开启跨用户的提示缓存。某天，一位用户依据数据保护法规要求删除自己的数据；安全团队又发现，攻击者可以用多次查询判断某份文档是否在知识库、某个前缀是否被他人提交过；同时，合规团队声称模型“用 DP-SGD 训练，ε 等于某个数”，因此“训练数据不可推断”。这些现象分别落在记忆与提取、成员推断、差分隐私、机器遗忘、合规与隐私工程五个层面；任何单层答案都无法覆盖整条链路。

本主题的核心问题是：**模型怎样记住数据、如何测量这些记忆被提取或被推断的风险、形式化保证保护了什么、事后如何删除、以及在法规与工程上如何把控制落到数据生命周期。** 贯穿其中的张力是模型效用、可删改性与隐私保证之间的取舍：更强的去重、裁剪更多数据、加更多噪声或更激进地遗忘，都可能降低能力与覆盖；而只做表面过滤、只写合规文档、或把 DP 当作万能承诺，又会留下系统级残余风险。本主题不提供提取攻击代码、可运行的提示或攻击实现，只讲威胁模型、定义与预算、评估方法、统计口径与防御边界。

学完本主题，你应能：

1. 写出记忆/提取、成员推断、部署泄露与删除请求各自的威胁模型：攻击者知道什么、能查询多少次、成功判据是什么、误判与残余风险从哪里来。
2. 区分经验提取率、成员推断的 TPR/FPR 与 AUC、差分隐私的 $(\varepsilon,\delta)$ 保证、遗忘的分布不可区分目标与法规删除权，知道它们不能互相替代。
3. 为给定系统设计端到端隐私评估：分层构造成员与非成员、报告低 FPR 召回与基率、检查 RAG/缓存/日志/第三方工具，并标注预印本、同行评议、技术报告与法规等证据类型。
4. 把 GDPR、EU AI Act、NIST 生成式 AI Profile、ISO/IEC 42001 与 GPAI Code 映射到数据地图、DPIA、访问控制、保留、权利响应与供应商管理，并说明其约束力差异。
5. 识别并反驳六类常见误解：不高概率复现就没有成员泄露、PII 过滤后无记忆、DP 训练即绝对安全、遗忘集准确率降为零即遗忘、隐私政策即合规、AI Act 取代 GDPR。

## 知识树与单元分工

五个单元按“风险如何产生—如何被推断—如何被形式化限制—如何被事后移除—如何在制度与工程中治理”排列。它们不是互斥的清单，而是层层衔接：第 1 单元建立记忆与提取的威胁模型与数据/输出防护；第 2 单元把“能否复现”推进到“能否判断某条记录或前缀被使用”，并覆盖 RAG 与缓存等部署侧成员面；第 3 单元给出训练机制的最坏情况数学保证及其代价；第 4 单元处理删除请求的技术侧，检验遗忘是否只是表面拒绝；第 5 单元把前四者的技术边界映射为法规、标准、组织流程与控制证据。

| 单元 | 回答的核心问题 | 主要产出 | 与相邻单元的边界 |
| --- | --- | --- | --- |
| [记忆、提取与 PII 泄露](unit:ev.safe.privacy.memorization) | 模型为什么会逐字记住训练数据？如何定义和测量可提取记忆？ | 逐字/可提取记忆定义、采样预算推导、前缀补全与发散提示威胁模型、PII 定向提取、去重/过滤/输出过滤/日志治理 | 只讲“能否复现文本”与训练/推理侧提取；成员推断、DP 定理与遗忘算法不在此重复 |
| [成员推断攻击与隐私审计](unit:ev.safe.privacy.mia) | 能否判断某记录/文档/前缀被使用过？审计怎样报告？ | TPR/FPR、AUC 与低假阳性尾部、基率与 PPV、邻域比较、RAG 审讯攻击、提示缓存计时审计、报告契约 | 不重新推导提取的采样预算与 DP 组合；重点在推断统计与系统级成员面 |
| [差分隐私、DP-SGD 与隐私预算](unit:ev.safe.privacy.dp) | (ε, δ)-DP 保证什么？DP-SGD 的噪声、预算与效用如何计算？ | 邻接定义、隐私损失、组合与子采样放大、高斯机制、DP-SGD 裁剪加噪、矩会计数、全参数与参数高效/机制优化权衡 | 只保证训练机制；不覆盖部署提取、RAG/日志、遗忘与合规流程 |
| [机器遗忘与数据删除](unit:ev.safe.privacy.unlearning) | 如何移除特定数据影响而不毁掉模型？如何验证“真的忘了”？ | 精确/近似遗忘、梯度上升/梯度差/表示方法一阶分析、TOFU 真值比与 KS、重学习、邻域泛化、MIA、WMDP/MUSE/RWKU | 不重复 MIA 的 ROC 公式与 DP 定理；聚焦事后移除与遗忘基准评估 |
| [数据保护合规与隐私工程](unit:ev.safe.privacy.regulation) | 法规与框架如何映射到训练、检索、日志与删除？ | GDPR 原则与权利、数据地图/数据卡、DPIA 与风险量化、保留期、供应商与事件响应、AI Act/NIST/ISO/GPAI Code 对照 | 不做攻击机制、不做 DP 推导、不做遗忘算法；聚焦制度—工程映射与持续控制证据 |

<figure class="theory-figure">
<svg viewBox="0 0 780 238" role="img" aria-labelledby="privacy-map-title privacy-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="privacy-map-title">隐私、记忆与数据保护：五单元知识结构与贯穿问题</title>
<desc id="privacy-map-desc">从左到右依次是记忆提取与 PII 泄露、成员推断与隐私审计、差分隐私与隐私预算、机器遗忘与数据删除、数据保护合规与隐私工程。下方横条表示威胁模型、查询预算、指标分母与基率、证据类型、法律与技术边界贯穿五个单元；底部给出先修、关联与可观察成果。</desc>
<defs><marker id="privacy-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="10" fill="#152234">
<rect x="6" y="10" width="140" height="66" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/>
<text x="16" y="31" font-weight="700">1 记忆与提取</text><text x="16" y="47" font-size="9" fill="#586779">逐字记忆 · PII 类型</text><text x="16" y="61" font-size="9" fill="#586779">采样预算 · 发散提示</text>
<rect x="161" y="10" width="140" height="66" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="171" y="31" font-weight="700">2 成员推断与审计</text><text x="171" y="47" font-size="9" fill="#586779">TPR/FPR · 基率 · AUC</text><text x="171" y="61" font-size="9" fill="#586779">邻域 · RAG · 缓存</text>
<rect x="316" y="10" width="140" height="66" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/>
<text x="326" y="31" font-weight="700">3 差分隐私与预算</text><text x="326" y="47" font-size="9" fill="#586779">(ε, δ) · 组合 · 子采样</text><text x="326" y="61" font-size="9" fill="#586779">DP-SGD · 会计数 · 成本</text>
<rect x="471" y="10" width="140" height="66" rx="8" fill="#fdf0f0" stroke="#b23b3b" stroke-width="1.4"/>
<text x="481" y="31" font-weight="700">4 遗忘与删除</text><text x="481" y="47" font-size="9" fill="#586779">重训 · 梯度 · 表示</text><text x="481" y="61" font-size="9" fill="#586779">KS · 重学习 · MIA</text>
<rect x="626" y="10" width="148" height="66" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/>
<text x="636" y="31" font-weight="700">5 合规与隐私工程</text><text x="636" y="47" font-size="9" fill="#586779">GDPR · DPIA · 数据地图</text><text x="636" y="61" font-size="9" fill="#586779">AI Act · ISO · GPAI Code</text>
<rect x="6" y="94" width="768" height="28" rx="7" fill="#f6f8fb" stroke="#c5d0da"/>
<text x="20" y="112" font-size="10" fill="#586779">贯穿问题：威胁模型与攻击者辅助信息 · 查询/攻击预算 · 指标分母与基率 · 证据类型与版本 · 法规—技术边界与残余风险</text>
<rect x="6" y="132" width="376" height="28" rx="7" fill="#eef6f4" stroke="#057465"/>
<text x="18" y="150" font-size="9" fill="#586779">先修：去重、污染与隐私 · 模型评估与统计推断</text>
<rect x="392" y="132" width="382" height="28" rx="7" fill="#f3f0fa" stroke="#5b4b9a"/>
<text x="404" y="150" font-size="9" fill="#586779">关联：风险分类 · 攻击与注入 · 防御与 Agent · 治理标准 · 研究伦理</text>
<rect x="6" y="170" width="768" height="30" rx="7" fill="#fff7ea" stroke="#b57b22"/>
<text x="20" y="189" font-size="9" fill="#586779">可观察成果：复算提取与成员区间 · 推导 DP 预算并识别其边界 · 设计遗忘多维评估 · 把法规映射到数据地图与部署控制</text>
<rect x="6" y="208" width="768" height="26" rx="7" fill="#fdf0f0" stroke="#b23b3b"/>
<text x="20" y="225" font-size="9" fill="#586779">问题轴：训练语料 → 模型权重 → 检索/缓存/日志/工具 → 删除请求 → 法规与审计；方法轴：威胁建模 → 测量 → 保证 → 移除 → 治理</text>
</g>
<g stroke="#586779" stroke-width="1.4" fill="none" marker-end="url(#privacy-map-arr)">
<path d="M146 43 H157"/><path d="M301 43 H312"/><path d="M456 43 H467"/><path d="M611 43 H622"/>
</g>
</svg>
<figcaption>图 1：五个单元从记忆与提取出发，经成员推断审计、差分隐私保证与机器遗忘，最终落到合规与隐私工程；威胁模型、查询预算、基率与证据类型贯穿全图。</figcaption>
</figure>

先修依赖上，第 1 单元以 [去重、污染与隐私](topic:core.pretrain.dedup) 与 [模型评估与统计推断](topic:fnd.ml.statistics) 为基础；第 2 单元复用第 1 单元的记忆与验证机制但转向统计推断；第 3 单元把训练机制形式化；第 4 单元同时需要第 2 单元的成员推断与第 3 单元的边界意识；第 5 单元把前四者映射到制度与工程。可先按 1→2→3→4→5 顺读；若只处理合规落地，可从第 5 单元反向索引到技术单元。

## 在技术演进主线中的位置

本主题处于 [AI 安全演进主线](story:ev.safe) 的“隐私与数据保护”支线，并与“防御、红队与系统卡”“治理、法规与标准”两个主题交接。其演进大致分为三个阶段：

**第一阶段（2016–2020）：问题设定与形式化基础。** 成员推断在商用机器学习服务与医院出院数据上被证明可行，提出影子模型与攻击分类器（[Membership Inference Attacks against Machine Learning Models](source:membership-2016)，IEEE S&P 2017，同行评议会议；arXiv 2016）；DP-SGD 把逐样本裁剪、噪声注入与矩会计数用于深度网络（[Deep Learning with Differential Privacy](source:dpsgd-2016)，ACM CCS 2016，同行评议会议），其理论根在 2014 年的差分隐私专著（[The Algorithmic Foundations of Differential Privacy](source:dpbook-2014)，专著/教材）；训练数据提取在 GPT-2 上从采样输出识别出数百条逐字记忆文本，包含 PII、代码与 UUID，并发现较大模型更脆弱（[Extracting Training Data from Large Language Models](source:extract-training-2020)，USENIX Security 2021，同行评议会议；arXiv 2020）。这一阶段确立了三个基本问题：成员泄露、可提取记忆、训练机制保证。

**第二阶段（2023–2025）：大规模提取、LLM 成员推断与部署侧的暴露。** 生产/对齐模型上的提取达到 GB 级，ChatGPT 的发散攻击使训练文本输出率高出自然行为约 150 倍，说明对齐并未消除记忆（[Scalable Extraction of Training Data from (Production) Language Models](source:scalable-extract-2023)，ICLR 2025，同行评议会议；arXiv 2023）；PII-Scope 把 PII 提取变成系统基准，报告重复/多样化查询与迭代学习在有限预算下可提高至多五倍提取率，且微调模型更易泄露（[PII-Scope](source:pii-scope-2024)，2024 预印本）；面向语言模型，邻域比较攻击用合成邻域减少参考分布假设（[Membership Inference Attacks against Language Models via Neighbourhood Comparison](source:membership-lm-2023)，ACL 2023 Findings，同行评议会议）；RAG 与 API 缓存制造了新的成员面：RAG 审讯攻击在 30 次自然查询下判断文档是否在库，1% FPR 下 TPR@1%FPR 提高到基线的约 2 倍（相对提升约 100%）（[Riddle Me This! Stealthy Membership Inference for Retrieval-Augmented Generation](source:mia-rag-2025)，CCS 2025，同行评议会议）；提示缓存审计在 7 家 API 提供方（含 OpenAI）发现跨用户共享缓存与计时侧信道（[Auditing Prompt Caching in Language Model APIs](source:auditing-prompt-caching-2025)，ICML 2025，同行评议会议）。这一转变很关键：**隐私风险不再只存在于模型权重，还存在于检索、缓存与部署路径。**

**第三阶段（2024–2026）：遗忘基准、机制改进与多层合规。** 机器遗忘从“单个事实”扩展到多维度评估：TOFU（200 位虚构作者 × 20 问答，2024 预印本）、WMDP（3,668 道危险知识选择题与 RMU，2024 预印本）、MUSE（六属性、7B 模型、八种算法，2024 预印本）与 RWKU（200 位真实名人、四种 MIA 与九类对抗探针，2024 预印本）分别覆盖合成知识、危险知识、六维属性与真实世界知识（[TOFU](source:tofu-2024)、[WMDP](source:wmdp-2024)、[MUSE](source:muse-2024)、[RWKU](source:rwku-2024)）。在 DP 侧，LMO-DP（2024 预印本）针对高斯机制在强隐私区过度扰动的问题，提出基于 Rényi 会计数的离线噪声搜索与机制优化（[LMO-DP](source:lmo-dp-2024)）；这提醒我们把参数高效路线与机制优化路线区分开。治理侧，GDPR 的 2018 年适用、EU AI Act 的 2024 年生效与分阶段适用、NIST AI 600-1（2024）、ISO/IEC 42001:2023 与 2025 年的 GPAI Code 共同塑造了“法规—框架—管理体系—行为准则”的多层基线（[EU AI Act](source:eu-ai-act-2024)、[NIST AI 600-1](source:nist-genai-600-1-2024)、[ISO/IEC 42001](source:iso-42001-2023)、[GPAI Code](source:eu-gpai-code-2025)）。它们贡献的是制度结构，而不是技术安全性的证明。

## 先修、关联与岗位路线

**硬先修**：[去重、污染与隐私](topic:core.pretrain.dedup)（重复度、污染、去重与数据预处理）与 [模型评估与统计推断](topic:fnd.ml.statistics)（抽样、区间、假设检验与偏差）。若没有这两项，难以理解提取率、采样预算、MIA 的基率与 KS 检验为何成立。

**直接关联**：风险分类与危害见 [风险分类与危害](topic:ev.safe.harm)；越狱、提示注入与对抗攻击的机制见 [越狱、注入与对抗攻击](topic:ev.safe.attack)；模型对齐与训练后的行为见 [对齐问题与理论](topic:ev.safe.alignment) 与 [防御、红队与系统卡](topic:ev.safe.defense)；Agent 的工具权限与沙箱见 [Agent 安全与权限滥用](topic:ev.safe.agent)；通用治理与标准见 [治理、法规与标准](topic:ev.safe.governance)；研究方法、许可与双重用途审查见 [研究伦理、许可与审稿](topic:ev.res.ethics)；数据来源与分布见 [数据来源与分布](topic:core.pretrain.sources)；安全评测中的攻击成功率与报告口径见 [安全与红队评估](topic:ev.eval.safety)。本主题与 [可解释性方法与探测](topic:ev.safe.interp) 的交叉在于用探针/表示评估遗忘与成员信号，但机制解释方法本身在那里讨论。

**岗位路线**：本主题是 **大模型数据工程师**（[大模型数据工程师](path:data)）的核心阶段“清洗、去重、隐私与合规”，也是 **Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)）的进阶内容“多租户安全与隐私”，以及 **AI 评估与安全工程师**（[AI 评估与安全工程师](path:eval-safety)）的进阶“隐私与应用安全”。对齐与可解释性研究员（[对齐与可解释性研究员](path:alignment-research)）需要它来评估遗忘与隐私审计；产品与法务岗位则用第 5 单元作为技术与制度接口的参考。不同岗位的交付物不同：数据工程师要落数据地图、过滤/去重与许可记录；Agent Infra 要落租户隔离、缓存/日志与供应商边界；评估工程师要设计可复现的提取/成员/遗忘审计与报告。

## 学习路线与学习成果

**路线 A（系统学习，按风险链）**：先读 [记忆、提取与 PII 泄露](unit:ev.safe.privacy.memorization) 建立“记忆—提取—PII”的威胁模型和采样预算；再读 [成员推断攻击与隐私审计](unit:ev.safe.privacy.mia) 掌握 ROC、低 FPR、基率、邻域、RAG 与缓存；然后读 [差分隐私、DP-SGD 与隐私预算](unit:ev.safe.privacy.dp) 学习形式化保证与代价；接着读 [机器遗忘与数据删除](unit:ev.safe.privacy.unlearning) 理解删除与遗忘的多维验证；最后读 [数据保护合规与隐私工程](unit:ev.safe.privacy.regulation) 把技术风险映射为控制、DPIA 与证据。

**路线 B（工程落地）**：从第 5 单元的 GDPR 原则、数据地图、日志、保留、供应商与 DSAR 流程切入，反向读第 1 单元的 PII 过滤/去重/输出过滤与第 2 单元的缓存/RAG 审计，再补第 3 单元（若采用 DP）与第 4 单元（删除请求的模型侧残余风险）。适合数据工程师、Agent Infra 与合规工程团队。

**路线 C（审计与研究）**：从第 2 单元的 TPR@FPR、基率与报告契约、第 4 单元的 KS/重学习/MIA 与 2024 年基准出发，回溯第 1 单元的提取预算与第 3 单元的 DP 组合/会计数，最后用第 5 单元检查制度与残余风险。适合评估工程师、审计与研究员，也便于与 [评估理论、指标与基准设计](topic:ev.eval.theory) 的统计方法对接。

完成本主题后，应具备四类可观察能力：① 能为一个模型或 RAG 系统写出隐私威胁模型（攻击者辅助信息、查询预算、成员/非成员、成功判据），并设计带区间与分层的评估；② 能独立复算提取概率与 Wilson 区间、AUC 与 TPR@FPR、PPV 与基率、DP 组合与子采样、KS 检验、重学习恢复与风险评分；③ 能解释 DP、遗忘与合规各自的边界，指出“DP 不覆盖部署”“遗忘不等于删除请求”“合规文档不等于技术控制”；④ 能把 GDPR/AI Act/NIST AI 600-1/ISO 42001/GPAI Code 映射到数据地图、DPIA、访问控制、保留、供应商与删除流程，并给出证据清单。

## 研究前沿与开放问题

当前前沿集中在四组争议，证据类型必须分别标注：

**1. 提取与成员推断的规模化与部署化。** PII-Scope（2024 预印本）显示单次查询会低估 PII 泄露、微调模型更脆弱；Scalable Extraction（ICLR 2025 同行评议会议）在开源与生产模型上报告 GB 级提取与 150 倍发散输出率。但“生产模型”的 API 过滤、系统提示、输出裁剪各不相同，论文中的提取率难以直接换算成任何部署的现实风险。RAG 审讯攻击（CCS 2025 同行评议会议）与提示缓存审计（ICML 2025 同行评议会议）把成员面扩展到检索与缓存；争议在于真实企业 RAG 的切分/检索/改写与厂商缓存策略差异大，且这些审计本身可能触及用户隐私与授权。开放问题包括：低 FPR 下的统一 LLM 成员推断基准、跨语言/多模态/长上下文的成员信号、以及 RAG/缓存/日志的端到端审计口径。

**2. DP 的效用、成本与保证主张。** DP-SGD（CCS 2016 同行评议会议）与差分隐私专著（2014）给出了定义与会计数，但大模型全参数 DP 仍受高维噪声、裁剪偏差、批量与步数选择的影响；LMO-DP（2024 预印本）从随机化机制与噪声优化入手，报告在强隐私区改善效用，但其结果依赖模型、任务与会计数，需要独立复现。**需要特别澄清**：LMO-DP 属于机制优化，不是参数高效投影方法；参数高效微调是并行的成本降低路线，两者都仍需预算追踪与审计。开放问题包括：如何在十亿级以上模型、长上下文与生成任务上给出可复现的 ε/δ—效用前沿；不同会计数与邻接的标准化报告；DP 训练与部署泄露（提示、RAG、缓存、日志）的联合隐私账本；以及“DP 声称”的第三方审计。

**3. 遗忘的可验证性与 2024 年基准。** TOFU、WMDP、MUSE、RWKU 与 WHP 鲁棒评估（均为 2024 预印本）分别推动合成人物、危险知识、六维属性、真实名人与表面遗忘的检验；它们共同显示多数方法仅实现部分遗忘、效用与隐私泄露难以同时满足、重学习与邻域探测可恢复信息（[TOFU](source:tofu-2024)、[Eight Methods](source:unlearning-eval-2024)、[WMDP](source:wmdp-2024)、[MUSE](source:muse-2024)、[RWKU](source:rwku-2024)）。争议在于：这些基准的数据、指标与“遗忘”定义不同，无法直接横向排名；输出层准确率、KS 检验、成员推断、邻域与重学习之间缺乏统一的可证明框架；真实法规删除权与模型权重删除之间的法律—技术差距仍无定论。开放问题包括：顺序/增量遗忘的可持续性、跨模型/多模态遗忘、危险知识遗忘与双重用途发布的治理、以及可审计的删除记录。

**4. 多层合规的映射与执行。** GDPR（2016/2018 适用）、EU AI Act（2024 生效、分阶段适用）、NIST AI 600-1（2024 自愿 Profile）、ISO/IEC 42001:2023（可认证管理体系）与 GPAI Code（2025 行为准则）构成多层基线（[GDPR](source:gdpr)、[EU AI Act](source:eu-ai-act-2024)、[NIST AI 600-1](source:nist-genai-600-1-2024)、[ISO/IEC 42001](source:iso-42001-2023)、[GPAI Code](source:eu-gpai-code-2025)）。它们约束力、对象与证据要求不同：法规有强制力，NIST Profile 自愿，ISO 42001 认证的是管理体系而非模型安全，GPAI Code 是依据 AI Act 的行为准则。争议与开放问题包括：模型权重与检索索引是否/何时构成个人数据、删除权的技术履行标准、AI Act 与 GDPR 的职责重叠、跨境训练语料与模型部署、第三方审计的访问与独立性、以及如何避免“合规表演”。这些问题的答案依赖法域、判例、监管指南与标准更新，阅读时需标注日期与版本。

## 单元阅读顺序与检查方式

建议按以下顺序阅读：

1. [记忆、提取与 PII 泄露](unit:ev.safe.privacy.memorization)：先建立“逐字记忆/可提取记忆/成员”的区别与采样预算，理解前缀补全、发散提示与 PII 定向提取；这是后续全部讨论的威胁模型基础。
2. [成员推断攻击与隐私审计](unit:ev.safe.privacy.mia)：从“能否复现”转向“能否判断使用过”，掌握 ROC、AUC、TPR@FPR、PPV 与基率、邻域、RAG 与缓存。
3. [差分隐私、DP-SGD 与隐私预算](unit:ev.safe.privacy.dp)：学习 $(\varepsilon,\delta)$ 定义、组合、子采样、高斯机制与 DP-SGD，明确训练保证的边界。
4. [机器遗忘与数据删除](unit:ev.safe.privacy.unlearning)：掌握精确/近似遗忘、梯度与表示方法、TOFU/WMDP/MUSE/RWKU 评估、重学习与法规差距。
5. [数据保护合规与隐私工程](unit:ev.safe.privacy.regulation)：把前四者落到 GDPR、AI Act、NIST、ISO 42001 与 GPAI Code 的数据地图、DPIA、日志、保留、供应商与删除流程。

**检查方式**：每读完一个单元，完成三项练习：① 独立复算一个手算示例（提取率和 Wilson 区间、AUC/TPR@FPR 或 PPV、DP 组合与子采样、KS 统计量与临界值或重学习恢复、DPIA 残余风险与保留量）；② 对每个结论标注证据类型（预印本、同行评议会议/期刊、专著/教材、法规、标准、权威报告）与适用模型/数据/版本；③ 找出至少一个反例或失效条件，说明假设被破坏时会发生什么。最后用一个综合场景自测：给定一个带 RAG、日志、缓存和第三方的模型系统，能否在十分钟内说清它的隐私威胁模型、要报告哪些指标、DP/遗忘/法规各自覆盖什么与不覆盖什么、以及残余风险由谁负责。若不能复算或不能区分证据强度，应把结论视为待验证假设，而不是安全事实。

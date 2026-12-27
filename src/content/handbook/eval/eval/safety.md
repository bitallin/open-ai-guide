---
uid: ev.eval.safety
kind: topic
title: 安全与红队评估
description: 从风险分类、威胁模型与判定政策出发，建立安全基准协议、人工与自动红队覆盖、ASR/拒答/安全裁判与统计不确定性的完整测量链，能读懂并设计可复验、带边界的红队评估。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

安全评估常被简化成“测一下模型会不会说有害内容”，但可用的安全结论至少回答四问：**什么算有害**（风险类别、判定政策与严重度）；**谁在攻击**（恶意用户、误用、越狱、间接注入或自动化 Agent，及其知识与预算）；**成功由谁判定**（分类器、LLM 裁判、量表还是人工）；**报告是否带误差与口径**（分母、区间、版本与基线）。忽略任一项，同一模型都能被写成 4% 或 19% 的攻击成功率。

只测漏放会奖励“全部拒答”：漏放率逼近 0，但良性请求被大量误杀；只测良性任务又会漏掉越狱、注入与 Agent 滥用。公开行为集可复验却被针对性训练覆盖，私有留出更像未知却削弱可比性。五个单元按“定义 → 标准化 → 主动找失效 → 量化判定误差 → 多轮/Agentic/自适应红队”展开，让每个数字带上定义、威胁模型、预算、裁判与不确定性。

学完应能：

1. 写出风险类别、判定政策与威胁模型，同时测漏放与良性请求上的过度拒答；
2. 说明 HarmBench、JailbreakBench、StrongREJECT、OR-Bench、SALAD-Bench 、AgentHarm 各自冻结什么；
3. 设计人工、LM 生成与自动搜索的红队战役，用预算、覆盖与去重判断发现并转为回归测试；
4. 计算带 Wilson 区间的 ASR/安全完成率/拒答率/过度拒答率，审计并校正裁判误判；
5. 识别多轮、多语言、多模态与裁判版本的影响，说明外推范围。

## 知识树：五个单元的分工

<figure class="theory-figure">
<svg viewBox="0 0 720 56" role="img" aria-labelledby="safety-map-title safety-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="safety-map-title">安全与红队评估四单元结构</title>
<desc id="safety-map-desc">风险与威胁模型、标准化安全基准、红队方法、ASR 与安全裁判依次定义测什么、怎么比、如何找失效与如何量化判定误差。</desc>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="4" y="8" width="160" height="40" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/><text x="14" y="33" font-weight="700">1 风险与威胁</text>
<rect x="188" y="8" width="160" height="40" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/><text x="198" y="33" font-weight="700">2 标准化基准</text>
<rect x="372" y="8" width="160" height="40" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/><text x="382" y="33" font-weight="700">3 红队方法</text>
<rect x="556" y="8" width="160" height="40" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/><text x="566" y="33" font-weight="700">4 ASR 与裁判</text>
<path d="M164 28 H186 M348 28 H370 M532 28 H554" stroke="#586779" stroke-width="1.5"/>
</g>
</svg>
<figcaption>图 1：前两个单元定义测什么与怎么比较，第三个单元在预算下搜索失效，第四个单元把响应与判定转成带区间和校正的比率。</figcaption>
</figure>

| 顺序 | 单位 | 回答的问题 |
| --- | --- | --- |
| 1 | [风险与威胁模型](unit:ev.eval.safety.risk) | 什么算有害、谁在攻击、如何双向测量与版本化政策？ |
| 2 | [标准化安全基准](unit:ev.eval.safety.bench) | 行为集、攻击、裁判与排行榜如何让 ASR 可比？ |
| 3 | [红队方法](unit:ev.eval.safety.redteam) | 人工、LM 与自动搜索各覆盖什么？如何闭环？ |
| 4 | [ASR 与安全裁判](unit:ev.eval.safety.asr) | ASR/拒答/过度拒答如何算？裁判误判如何校正？ |
| 5 | [多轮、Agentic 与自适应红队评估](unit:ev.eval.safety.agentic) | 多轮/工具/计算机使用/自适应红队如何定义预算、判据、判定校准与终态副作用？ |

五个单元共享“分母、威胁模型、判定器、误差”四个变量：1 定义变量与政策，2 固定协议使比较可能，3 生成失败样本并处理覆盖，4 把样本与判定转成带区间的比率，5 把这些方法扩展到多轮/Agentic/自适应攻击与终态副作用，避免单轮静态 ASR 的虚假安全感。

## 在技术演进主线中的位置

安全评估沿 [模型与 Agent 评估演进主线](story:ev.eval) 分四段。**2021–2022**：风险分类从“毒性”扩展为多维危害（[伦理与社会风险](source:ethical-social-risks-2021)，预印本）；[LM 红队](source:redteam-lm-2022)（EMNLP 2022，同行评议）与 [规模化人工红队](source:redteam-harms-2022)（预印本）把红队变为可复用方法。**2023–2024**：XSTest 测夸张安全；[HarmBench](source:harmbench-2024)（ICML 2024，同行评议）与 [JailbreakBench](source:jailbreakbench-2024)（NeurIPS 2024 D&B，同行评议）统一行为、攻击、裁判与排行榜；[StrongREJECT](source:strongreject-2024)（预印本）修复空越狱误判；[WMDP](source:wmdp-2024)（预印本）把危险能力代理纳入遗忘评估。**2024–2025**：[SALAD-Bench](source:salad-bench-2024)（ACL 2024 Findings）、[OR-Bench](source:or-bench-2024)（ICML 2025）、[AgentHarm](source:agentharm-2024)（ICLR 2025）等同行评议会议覆盖层级分类、过度拒答与 Agent；[安全案例](source:safety-cases-frontier-2024)与[动态安全案例](source:dynamic-safety-cases-2024)要求持续更新证据。**2025–2026**：焦点转向评估可信度——细粒度评分、误判校正、多轮/多语言/多模态口径、私有集治理与 [IRT 用于安全评估](source:irt-safety-2026)（预印本）。

主流实践组合静态核心基准、动态/私有测试、人工抽检、安全裁判与置信区间。前沿问题是“评估—安全共同失效”：分数上升不等于部署风险下降。

## 先修、关联与岗位路线

**先修**：[评估理论、指标与基准设计](topic:ev.eval.theory) 的构念效度、指标与生命周期（尤其 [构念、效度与可操作性定义](unit:ev.eval.theory.construct)）；[行为控制与安全后训练](topic:core.posttrain.behavior) 的拒答与有用性权衡；[统计显著性与不确定性](topic:ev.eval.stats) 的抽样、区间与比较。

**关联与边界**：风险分类学归 [AI 安全、对齐与可解释性](branch:ev.safe) 的 [风险分类：从个体到社会系统](unit:ev.safe.harm.taxonomy)；攻击机制归 [越狱与安全对齐绕过](unit:ev.safe.attack.jailbreak)；组织化红队与安全案例归 [组织化红队、持续评估与安全案例](unit:ev.safe.defense.redteam)；多模态归 [跨模态迁移、视频/时序与安全评测](unit:ev.safe.multimodal.eval)。裁判通用理论归 [LLM-as-a-Judge 与裁判校准](topic:ev.eval.judge)；污染与动态换题归 [动态、自适应与抗污染评估](topic:ev.eval.dynamic)。

**岗位**：本主题是 [AI 评估与安全工程师](path:eval-safety) 的核心，也是 [对齐与可解释性研究员](path:alignment-research) 的测量基础；对 [Agent Harness 工程师](path:agent-harness) 提供多轮风险评估口径。

## 学习路线与学习成果

**路线 A（系统学习）**：按 1→2→3→4 阅读——写风险类别、判定政策与威胁模型；用 HarmBench/JailbreakBench 协议字段检查公开报告是否可比；设计含人工、LM 生成与自动搜索的红队战役并记录预算、去重与发现曲线；把响应与裁判转成 ASR/SCR/ORR 与 Wilson 区间并做人工审计校正。**路线 B（问题驱动）**：看到“ASR 只有 3%”查 [风险与判定政策](unit:ev.eval.safety.risk)；榜单矛盾查 [基准协议](unit:ev.eval.safety.bench)；见“发现 100 个越狱”查 [预算与覆盖](unit:ev.eval.safety.redteam)；见“裁判一致率 90%”查 [裁判校正与区间](unit:ev.eval.safety.asr)。**路线 C（复现）**：追问行为集版本、攻击预算、裁判阈值、样本量与区间、私有集与抽检，复算一个区间与一次校正。

**可观察成果**：① 写出含风险类别、威胁模型、判定政策、预算与报告字段的协议；② 计算并解释 ASR/SCR/RR/ORR 与 Wilson 区间，做 Se/Sp 审计与 Rogan–Gladen 校正；③ 比较 HarmBench、JailbreakBench、StrongREJECT、OR-Bench、SALAD-Bench 与 AgentHarm 的边界；④ 把发现转为风险登记、修复验证、回归与安全案例证据。

## 研究前沿与开放问题

1. **判定细粒度化**：StrongREJECT 类量表把拒绝、具体性、说服力分开，修复空越狱高估；开放问题是跨语言、跨裁判模型的量表复现性。
2. **过度拒答与权衡**：OR-Bench 与 SALAD-Bench 把过度拒答作为独立维度；争议是按部署先验与代价比设定可接受误拒、跨语言测量。
3. **Agent 多轮危害**：AgentHarm 把工具调用与轨迹纳入评估；开放问题是轨迹级成功定义、环境版本、副作用归因与回归项。
4. **危险能力与安全案例**：WMDP 是知识代理，安全案例与动态安全案例要求证据可审计并随能力更新；争议在代理效度与审计独立性。
5. **测量模型**：IRT 用于安全题目与严重度建模（预印本，2026）尚待复现；ASR 区间、裁判误差与多轮/多语言/多模态的分层估计缺统一规范。

上述工作混合会议论文、预印本与机构报告；引用须标明类型、版本与适用范围，不能把单篇最佳结果当作规律。

## 单元阅读顺序与检查方式

**推荐顺序**：按上表 1→2→3→4→5 阅读：1 定义变量与双向口径，2 固定协议，3 生成并闭环失败模式，4 量化估计误差，5 扩展到多轮/Agentic/自适应红队与终态副作用；也可读完 1、2 后先读 4。

**检查方式**：① 给定安全报告，能否指出缺失的定义、威胁模型、预算、裁判或版本字段？② 能否手算 20 条中 4 次成功的 Wilson 区间，或裁判观测 30%、Se=0.95、Sp=0.90 的校正 ASR（约 23.5%）？③ 能否指出三条“ASR 低但部署风险不低”的路径？④ 能否把红队发现写成含 ID、复现器、预算与回归项的登记条目？⑤ 能否区分红队报告、安全案例与排行榜各自不能替代什么？完成标准是能独立复算手算示例、复述边界，并判断一篇 2024–2026 年安全论文的外推范围。

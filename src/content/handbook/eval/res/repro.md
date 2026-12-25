---
uid: ev.res.repro
kind: topic
title: 可复现性与实验管理
description: 从种子与确定性、配置版本、运行追踪、复现危机与制度，到独立审计、确定性推理与能耗核算，说明如何让实验输入可识别、过程可追溯、结果可核查并报告可复现层级。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

一次实验的结论要被他人核查，必须回答四个问题：这次用了什么输入？结果对随机性有多敏感？报告的数字来自哪次运行、是否经过挑选？在什么证据层级上才算“复现成功”？现实中，同一个 `--seed 42` 换一张 GPU 分数会变，同一个模型名半年后权重与 tokenizer 已更新，同一篇论文只公布最好的 run，Agent 排名还会随着工具定义与上下文策略翻转。可复现性因此不是“把代码传到 GitHub”，而是一套从随机性控制到产物审计、从实验记录到资源披露的工程与制度体系。

本主题围绕一条张力组织：**迭代速度与证据可靠性**。提高披露与复现检查会增加成本、暴露失败尝试；但若缺少这些记录，模型比较、消融结论与排行榜差异就无法区分能力、噪声、选择与环境。学完本主题，你应能设计可追溯的实验快照与运行台账，解释 GPU 与 LLM 推理的非确定性并选择重复运行方案，按产物清单执行独立审计，区分可复现、可重复与可推广，并用可核查的口径报告算力、能耗与 harness 影响。

## 知识树：五个单元的分工与单元地图

| 单元 | 核心问题 | 主要产出与边界 |
| --- | --- | --- |
| [随机性、种子与确定性](unit:ev.res.repro.determinism) | 同一配置为何结果不同？ | 种子设置、GPU/低精度/并行归约、LLM token 概率、统计复现区间；只讲运行随机性 |
| [配置、版本控制与数据快照](unit:ev.res.repro.config) | 这次实验的输入到底是什么？ | 代码/配置/依赖/数据/模型/tokenizer/评测集/提示/harness 快照、内容寻址、划分重叠、重放；只讲输入标识 |
| [实验追踪、运行台账与超参搜索](unit:ev.res.repro.tracking) | 数字来自哪次运行，是否挑过？ | run 台账、分组对比、搜索空间/预算/选择规则、claim 到 run 的追溯、自动审计基准的分母；只讲记录与台账 |
| [可复现性危机、产物打包与制度改进](unit:ev.res.repro.crisis) | 复现失败有多普遍，制度如何回应？ | 调查与审计证据、术语层级、复现包、清单/artefact 评审/预注册/开放数据、算力披露；只讲证据与制度 |
| [可复现性审计、确定性推理与能耗核算](unit:ev.res.repro.audit) | 如何独立核验并核算资源？ | 审计清单与抽样、CORE-Bench/REPRO-Bench、确定性推理、harness 方差分解、FLOPs/GPU 小时/kWh/碳排放；只讲审计与核算 |

<figure class="theory-figure">
<svg viewBox="0 0 800 220" role="img" aria-labelledby="rp-t rp-d" xmlns="http://www.w3.org/2000/svg">
<title id="rp-t">可复现性与实验管理单元地图</title>
<desc id="rp-d">上排五个方框依次为随机性与确定性、配置与数据快照、实验追踪与超参搜索、复现危机与制度改进、可复现性审计与能耗核算，以箭头串联；下方横条表示贯穿五个单元的产物证据链，包括代码、数据、配置、日志、结果、环境与算力能耗。</desc>
<defs><marker id="rp-a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="14" y="24" width="142" height="62" rx="8" fill="#eef4f1" stroke="#057465"/>
<text x="85" y="50" text-anchor="middle">1 随机性与确定性</text>
<text x="85" y="68" text-anchor="middle" font-size="11">种子 · 归约 · token 概率</text>
<rect x="170" y="24" width="142" height="62" rx="8" fill="#f4f1ea" stroke="#8a6d3b"/>
<text x="241" y="50" text-anchor="middle">2 配置与数据快照</text>
<text x="241" y="68" text-anchor="middle" font-size="11">版本 · 哈希 · harness</text>
<rect x="326" y="24" width="142" height="62" rx="8" fill="#eef4f1" stroke="#057465"/>
<text x="397" y="50" text-anchor="middle">3 实验追踪与台账</text>
<text x="397" y="68" text-anchor="middle" font-size="11">搜索 · 选择 · 追溯</text>
<rect x="482" y="24" width="142" height="62" rx="8" fill="#f4f1ea" stroke="#8a6d3b"/>
<text x="553" y="50" text-anchor="middle">4 复现危机与制度</text>
<text x="553" y="68" text-anchor="middle" font-size="11">证据 · 打包 · 清单</text>
<rect x="638" y="24" width="148" height="62" rx="8" fill="#eef1f6" stroke="#40527a"/>
<text x="712" y="50" text-anchor="middle">5 审计与能耗核算</text>
<text x="712" y="68" text-anchor="middle" font-size="11">抽样 · 推理 · 碳排</text>
<rect x="14" y="146" width="772" height="48" rx="8" fill="#f6f6f6" stroke="#586779"/>
<text x="400" y="167" text-anchor="middle">贯穿证据链：代码 · 数据 · 配置 · 日志 · 结果 · 环境 · 算力与能耗</text>
<text x="400" y="185" text-anchor="middle" font-size="11">独立审计按产物清单复核，区分可复现、可重复与可推广</text>
</g>
<g stroke="#586779" marker-end="url(#rp-a)"><line x1="156" y1="55" x2="166" y2="55"/><line x1="312" y1="55" x2="322" y2="55"/><line x1="468" y1="55" x2="478" y2="55"/><line x1="624" y1="55" x2="634" y2="55"/></g>
<g stroke="#8a6d3b" stroke-dasharray="5 4" marker-end="url(#rp-a)"><line x1="85" y1="146" x2="85" y2="90"/><line x1="397" y1="146" x2="397" y2="90"/><line x1="712" y1="146" x2="712" y2="90"/></g>
</svg>
<figcaption>
图 1：可复现性与实验管理主题的五个单元及其证据链。前三个单元分别建立随机性控制、输入快照与运行台账，第四单元把证据放入危机与制度语境，第五单元执行独立审计、确定性推理与资源核算；底部横条为贯穿全主题的产物证据链。
</figcaption>
</figure>

阅读顺序为 1→2→3→4→5；第 5 单元在完成 1–3 后即可与第 4 单元并行。第 4 单元的证据与制度讨论以第 1–3 单元的技术定义为基础，第 5 单元把前四单元的概念落到审计清单、基准与核算公式。

## 在技术演进主线中的位置

完整脉络见 [从想法到可信证据：科学研究方法与实验理论主线](story:ev.res)。在「核心瓶颈」阶段，代码与数据缺失、超参和随机种子未记录、依赖环境漂移、评测脚本不一致、只报最佳种子/最佳运行，使研究难以累积。在「技术突破」阶段，[NeurIPS 2019 可复现性项目报告](source:neurips-repro) 记录的代码提交政策、复现挑战与 ML 可复现性清单，以及 [NeurIPS 论文清单](source:neurips-paper-checklist)、实验追踪、PyTorch 随机性文档与 artefact 评审成为制度与工具回应。在「当前主流」阶段，多次运行与误差棒、公开代码/数据/提示、模型卡与系统卡、实验台账成为惯例，但执行质量参差。

2025–2026 的前沿把复现性问题推进到计算执行与 Agent 层面：[CORE-Bench](source:corebench-2024)（2024 预印本，90 篇论文/270 任务）与 [REPRO-Bench](source:reprobench-2025)（ACL 2025 Findings，112 个任务）评估自动系统能否执行或判断复现，最佳 Agent 仅约 21%/21.4%；[token 概率非确定性研究](source:nondeterminism-token-2026)（IEEE TC 2026 同行评议）与 [SGLang 确定性推理报告](source:sglang-deterministic-blog)（2025 系统报告）把“同配置不同结果”细化到 kernel 与概率层；[harness 披露立场论文](source:harness-disclosure-2026)（2026 预印本）质问 Agent 比较是否把脚手架收益误归给模型；[推理能耗研究](source:power-hungry)（FAccT 2024 同行评议）则要求把 GPU 小时、能耗与碳排放纳入披露。主线张力从“能否重复一次实验”扩展为“自动复现、确定性推理、脚手架归因与算力公平”四者如何同时成立。

## 先修、关联主题与岗位路径

硬先修是 [Python、软件工程与实验工具](topic:fnd.eng.python)（版本控制、依赖、测试与实验记录）与 [对照实验、消融与混杂](topic:ev.res.experiment)（重复、对照、预算匹配）。统计推断中的区间、方差分解与选择偏差见 [统计推断与效应量](topic:ev.res.stats)，评测统计见 [统计显著性与不确定性](topic:ev.eval.stats)；本主题与 [论文、模型卡、数据卡与开源](topic:ev.res.artifact) 共同构成“证据产出与披露”，与 [元科学、泄漏与科研诚信](topic:ev.res.integrity) 区分技术复现与选择性报告/污染，与 [AI 驱动的科研自动化与自动发现](topic:ev.res.automation) 在自动验证与责任处衔接；环境与算力基础设施见 [集群调度、容错与检查点](topic:sys.train.cluster)。

岗位路径上，本主题是 [大模型算法研究员](path:researcher)“研究流程与科学交付”的核心阶段、[大模型数据工程师](path:data) 的先修知识，也是 [AI 评估与安全工程师](path:eval-safety)“研究质量与证据”、[AI Infra 工程师](path:ai-infra)“集群运维与研究”与 [数学与 AI 基础理论](path:foundations)“评估、因果与科学方法”的进阶内容。

## 学习路线与学习成果

**研究者路线**：1→2→3→4→5，先建立随机性与快照概念，再用台账管理迭代，最后以审计和能耗核算收口论文。**工程/平台路线**：2→1→3→5→4，从环境与配置管理入手，补齐随机性、追踪与确定性推理，再理解制度证据。**评估/审计路线**：1→5→4→3→2，先理解非确定性与审计判据，再回到危机证据、台账与配置。完成后应具备三项可观察能力：①为给定实验写出快照字段与运行台账，能核对哈希、种子、模型/评测集/提示/ harness 版本；②区分逐位、批次不变与统计确定性，设计重复运行、置信区间与 token 概率审计；③按产物清单做独立审计与抽样，计算复现成功率/区间，并报告 FLOPs、GPU 小时、能耗、碳排放及 harness 方差。

## 研究前沿与开放问题

当前前沿集中在五处：其一，**自动复现审计基准**（[CORE-Bench](source:corebench-2024) 2024 预印本；[REPRO-Bench](source:reprobench-2025) ACL 2025 Findings）显示最佳 Agent 仅约 21%–21.4%，人类判断仍是基准；其二，**token 级非确定性与确定性推理**（[token 概率研究](source:nondeterminism-token-2026) IEEE TC 2026；[SGLang 报告](source:sglang-deterministic-blog) 2025）证明批次不变推理可工程化但有性能开销，单次概率分析能否替代重复运行待验证；其三，**harness 披露与方差分解**（[harness 披露](source:harness-disclosure-2026) 2026 预印本）主张长程 Agent 比较必须报告脚手架，否则模型效应不可识别；其四，**算力与能耗披露**（[Power Hungry](source:power-hungry) FAccT 2024）显示每千次推理能耗跨任务可差 1,450 倍以上，而测量与估算、训练与推理口径尚未统一；其五，**制度化与激励**（[NeurIPS 2019 报告](source:neurips-repro)、[NeurIPS 论文清单](source:neurips-paper-checklist)）如何避免清单形式化、让失败运行、复现研究与负面结果可持续发表。开放问题还包括：模型快照与 API 路由漂移下的可复现性定义；私有数据/闭源模型的受控审计；审计基准自身的污染与跨学科外部效度；以及预算披露应细化到 token、工具调用还是 GPU 小时。

## 单元阅读顺序与检查方式

顺序为 **1→2→3→4→5**；第 5 单元可在 1–3 后与第 4 单元并行。逐单元检查点：第 1 单元复算 8 次运行均值 80.60、标准误 0.209、95% 区间 [80.11, 81.09]，并用 $\Delta=0.3,\sigma=0.5$ 推每组 44 次重复；第 2 单元解释 `lr: 0.1` 与 `0.10` 的规范化哈希，算 10,000 条语料两次 1,000 条测试集期望重叠 100 条，并复算 2×2 模型/提示分解 5.0=2.0+3.0；第 3 单元由 $K=20$、$\sigma=0.5$ 推最大值膨胀 0.93 个百分点、族错误率 64.2%，并算审计混淆矩阵 P=62.5%、R=83.3%、F1=71.4%；第 4 单元算 1,576 份调查的 Wilson 区间 [67.7%, 72.2%]、合成复现表风险差 70 个百分点，以及 480/6=80 倍搜索预算差；第 5 单元用零缺陷抽样求 $n=29$、算 3/50 缺失的 Wilson 区间 [2.1%, 16.2%]，复算 8B 模型 100 万次推理约 3.2×10¹⁹ FLOPs、95 GPU 小时、41.8 kWh 与 12.4 kg CO₂eq。边界自检：种子与运行随机性停在 1，输入版本停在 2，运行台账与选择停在 3，调查/制度/打包停在 4，独立审计/推理确定性/能耗停在 5；统计推断的判定见 [统计推断与效应量](topic:ev.res.stats)，污染与选择性报告见 [元科学、泄漏与科研诚信](topic:ev.res.integrity)。

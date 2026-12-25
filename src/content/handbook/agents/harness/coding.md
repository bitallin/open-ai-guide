---
uid: agt.harness.coding
kind: topic
title: Coding Agent
description: 从 SWE-bench 的真实仓库评测出发，串起 ACI、仓库地图与代码检索、补丁测试闭环、开放平台与无 Agent 基线，建立可诊断、可复算的编码 Agent 工程视角。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

Coding Agent 在真实仓库里读 issue、定位跨文件代码、编辑、运行测试、读取失败并再修改，最终产出能通过回归的补丁。它把 harness 的核心问题集中暴露：任务如何定义与判定？模型如何与仓库交互？大仓库如何检索？补丁如何验证与评审？平台、基线与训练又如何改变结果与排名？本主题用五个单元回答这些问题，并把结论放回模型、脚手架、环境与预算的条件中。

学完本主题，你应能：

1. 解释 SWE-bench、SWE-bench Verified、SWE-bench Pro、SWE-rebench 与 SWE-Lancer 的任务构造、测试判定、污染风险与长程/报酬口径。
2. 设计或评估 Agent-Computer Interface（ACI）与 CodeAct 的取舍，并手算轮数、token 与动作合法率。
3. 说明仓库地图的构建与增量更新，比较整文件、符号地图、grep、语义检索与 agentic search。
4. 执行“复现—小步修改—测试—回归—评审”的补丁闭环，识别测试作弊、范围蔓延与隐藏回归。
5. 比较 OpenHands、Agentless、交互式 Agent 与 SWE-Gym/SWE-RL，解释排行榜归因与 pass@k/pass^k。

## 知识树：五个单元的分工

本主题按“评测对象 → 动作接口 → 定位检索 → 补丁闭环 → 平台与训练”组织。单元 1 定义问题与判定；2、3 解决“看哪里、怎么动手”；4 确认“改完是否正确”；5 回答“分数在比较什么”。

| 顺序 | 知识单元 | 回答的问题 | 边界 |
| --- | --- | --- | --- |
| 1 | [SWE-bench 与真实仓库任务](unit:agt.harness.coding.swebench) | 任务如何构造？F2P/P2P 如何判定？污染与环境偏差为何影响可比性？ | 不展开 ACI、检索、评审与平台 |
| 2 | [SWE-agent 与 Agent-Computer Interface](unit:agt.harness.coding.aci) | 受约束的查看/编辑/搜索/受控 shell 如何降低无效动作？与 CodeAct 如何取舍？ | 不重复基准协议与索引实现 |
| 3 | [仓库地图与代码检索](unit:agt.harness.coding.repomap) | 仓库放不进上下文时如何构建符号地图、裁剪、检索与增量更新？ | 不重复 ACI 命令与补丁测试 |
| 4 | [补丁生成、测试与评审](unit:agt.harness.coding.patch-test) | 如何复现、小步修改、跑回归、评审并防作弊？ | 不重复基准判定、检索与平台 |
| 5 | [开放平台、无 Agent 基线与协作](unit:agt.harness.coding.platforms) | OpenHands、Agentless、交互式 Agent 与 RL 训练如何改变成本与排名？ | 不重复单元 1–4 的机制 |

<figure class="theory-figure">
<svg viewBox="0 0 740 120" role="img" aria-labelledby="coding-map-title coding-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="coding-map-title">Coding Agent 五个单元</title>
<desc id="coding-map-desc">从左到右是任务判定、动作接口、仓库检索、补丁闭环与平台训练，箭头表示阅读与依赖顺序。</desc>
<defs><marker id="coding-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="4" y="24" width="128" height="60" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/><text x="14" y="48">1 任务与判定</text><text x="14" y="66" font-size="9" fill="#586779">SWE-bench · 污染</text>
<rect x="148" y="24" width="128" height="60" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/><text x="158" y="48">2 动作接口</text><text x="158" y="66" font-size="9" fill="#586779">ACI · CodeAct</text>
<rect x="292" y="24" width="128" height="60" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/><text x="302" y="48">3 仓库检索</text><text x="302" y="66" font-size="9" fill="#586779">地图 · 增量更新</text>
<rect x="436" y="24" width="128" height="60" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/><text x="446" y="48">4 补丁闭环</text><text x="446" y="66" font-size="9" fill="#586779">测试 · 评审</text>
<rect x="580" y="24" width="128" height="60" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/><text x="590" y="48">5 平台训练</text><text x="590" y="66" font-size="9" fill="#586779">基线 · RL · 归因</text>
</g>
<g stroke="#586779" stroke-width="1.4" fill="none" marker-end="url(#coding-map-arr)">
<path d="M134 54 H146"/><path d="M278 54 H290"/><path d="M422 54 H434"/><path d="M566 54 H578"/>
</g>
</svg>
<figcaption>图 1：五个单元从任务判定与动作接口，到仓库检索、补丁闭环与平台训练；箭头表示阅读与依赖顺序。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [Agent Harness 演进主线](story:agt.harness) 中，Coding Agent 属于“方法分化”阶段出现的专用 Harness 路线，并在“当前主流”阶段成为代表性落地形态。2023 年，[SWE-bench](source:swe-bench-2023)（ICLR 2024，同行评议）把真实 GitHub issue 修复变成可执行评测；2024 年，[SWE-agent](source:swe-agent-2024)（NeurIPS 2024，同行评议）提出 ACI，[CodeAct](source:codeact-2024)（ICML 2024，同行评议）用可执行代码统一动作，[Agentless](source:agentless-2024)（预印本）给出固定流水线强基线，[OpenHands](source:openhands-2024)（ICLR 2025，同行评议）把沙箱与事件流平台化，[SWE-bench Verified](source:openai-swebench-verified)（2024，官方报告）用 500 题人工筛选降噪。2025 年，[SWE-bench Pro](source:swe-bench-pro-2025)（预印本）与 [SWE-Lancer](source:swe-lancer-2025)（预印本）推进长程与真实报酬，[SWE-rebench](source:swe-rebench-2025)（NeurIPS 2025，同行评议）抵抗污染，[SWE-Gym](source:swe-gym-2025)（ICML 2025，同行评议）与 [SWE-RL](source:swe-rl-2025)（NeurIPS 2025，同行评议）推进训练。2026 年，[排行榜审计](source:harness-leaderboard-audit-2026)（预印本/审计）追问 harness 优势是否 model-specific。贯穿其中的三组张力是：固定流程 vs 自主循环；动作约束 vs 表达力；终态分数 vs 可靠性、成本与归因。

## 先修、关联与岗位路线

硬先修是 [工具定义与函数调用](topic:agt.harness.tools)、[验证器、测试与反馈](topic:agt.harness.verification) 与 [上下文管理、压缩与工件](topic:agt.harness.context)。相关主题包括 [基准与评测集](topic:ev.eval.benchmarks)、[子代理与任务委派](topic:agt.harness.subagent)、[权限、审批与安全边界](topic:agt.harness.permissions)、[持久化、幂等与故障恢复](topic:agt.harness.recovery) 与 [Harness 评估与可观测性](topic:agt.harness.eval)。与 [Computer-Use 与浏览器 Agent](topic:agt.harness.computer) 的分工是：本主题面向代码仓库与测试，后者面向 GUI 与浏览器。岗位路径上，本主题是 [Agent Harness 工程师](path:agent-harness) 在“领域 Harness 与委派”阶段的核心内容，也是 [Agent 应用工程师](path:agent-app) 进阶“Coding 与 Computer Use 应用”的核心；上游循环见 [Agent Loop 与状态机](topic:agt.harness.loop)。

## 学习路线与学习成果

**路线 A**：按 1→5 阅读——先写 SWE-bench 判定式与污染/抖动模型，再手算 ACI 的轮数与 token、仓库地图的预算与检索压缩比、测试 oracle 精度与补丁闭环，最后比较平台、基线与训练。**路线 B**：分数不可比查单元 1；无效命令查单元 2；找不到文件查单元 3；测试过但回归查单元 4；换平台排名变化查单元 5。**路线 C**：对每篇工作追问任务来源、判定协议、模型/harness、预算、污染与成本。可观察成果：① 写出 SWE-bench 判定式并手算解决率、抖动与污染；② 设计 ACI/检索方案并说明失效条件；③ 执行带检查点的补丁闭环并识别作弊；④ 对排行榜结论做归因审查并报告 pass@k/pass^k 与成本。

## 研究前沿与开放问题

- 长程与真实价值：[SWE-bench Pro](source:swe-bench-pro-2025)（预印本，2025）、[SWE-Lancer](source:swe-lancer-2025)（预印本，2025）、[SWE-rebench](source:swe-rebench-2025)（NeurIPS 2025，同行评议）。
- 训练环境：[SWE-Gym](source:swe-gym-2025)（ICML 2025，同行评议）用可执行环境与验证器；[SWE-RL](source:swe-rl-2025)（NeurIPS 2025，同行评议）用软件演化数据与相似度奖励。
- 接口与归因：[SWE-agent](source:swe-agent-2024)（NeurIPS 2024，同行评议）与 [CodeAct](source:codeact-2024)（ICML 2024，同行评议）；[排行榜审计](source:harness-leaderboard-audit-2026)（预印本/审计，2026）与 [Agentless](source:agentless-2024)（预印本，2024）。

开放问题：持续新鲜且跨语言的评测；测试 oracle 强度与补丁通过率的联合报告；长程任务的成本与失败归因；RL 奖励设计与防作弊；权限最小化与人工评审成本的平衡。上述问题在 2026 年仍无统一答案，正文按来源类型（预印本/同行评议/官方报告/工程博客）条件化呈现。

## 单元阅读顺序与检查方式

1. [SWE-bench 与真实仓库任务](unit:agt.harness.coding.swebench)：写出判定式，手算 45/2,294、500/1,699、40 个回归测试在 1% 抖动下的误判概率与污染份额反推。
2. [SWE-agent 与 Agent-Computer Interface](unit:agt.harness.coding.aci)：列出四类 ACI 动作，手算 50 vs 30 轮 token、观察截断后的 $T_{\max}$ 与 0.95/0.855 的 20 步连乘。
3. [仓库地图与代码检索](unit:agt.harness.coding.repomap)：写出图排序迭代与 0-1 背包反例，手算 6,000,000 vs 17,400 token 的压缩比与增量更新占比。
4. [补丁生成、测试与评审](unit:agt.harness.coding.patch-test)：推导 $P(\mathrm{correct}\mid\mathrm{pass})$ 与 $C_{\text{accept}}$，手算 200 行 vs 5×40 行的缺陷概率与全量/目标测试耗时。
5. [开放平台、无 Agent 基线与协作](unit:agt.harness.coding.platforms)：推导 2×2 双重差分与 pass@k/pass^k，手算 28/20 次运行、Agentless 的 96/0.32=300 题与成本归一化。

检查方式：十分钟内复算上述数字；对“分数涨了”的结论按模型、harness、预算、时间、污染、测试 oracle 的顺序做归因；说清每个结论的成立条件与失效边界。

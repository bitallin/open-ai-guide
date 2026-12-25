---
uid: agt.harness.verification
kind: topic
title: 验证器、测试与反馈
description: 从模型自述完成不可信出发，建立可执行测试、终态验收、critic 与过程奖励、有限重试与反馈闭环四层验证体系，把概率输出对齐到可检查的真实任务目标。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

Agent 输出是概率性的，任务目标却具体：修好 issue、迁移表、生成可核验报告或完成多步操作。模型说“完成了”只是自述；上下文压缩会丢信息，跨窗口后模型可能“看到进展就宣布结束”，工具返回可能被截断，模型也可能为让检查变绿而改测试或硬编码。验证层在模型之外建立**可执行、可追踪、可回填**的反馈链：用测试与终态条件判定结果，用 critic 与过程奖励补充质量判断，再把失败转成结构化信息驱动有限重试或升级。

核心问题：**如何用模型之外的机制把概率输出对齐到真实任务目标，并在失败时形成有预算、有去重、有锚点的反馈闭环？** 这不是“多写几个测试”，而是关于证据强度、偏差、成本与终止的控制理论。学完本主题，你应能：

1. 把目标转成测试与终态验收条件，判断“通过”的可信度与风险。
2. 缺测试时设计 critic、过程奖励与 LLM 评审，识别偏差与可操纵性。
3. 把验证结果结构化回填，设计有限重试、同签名去重、策略切换与人工升级。
4. 评估闭环的成本、成功率与可靠性，说明失效条件与改进方向。

## 知识树：四个单元的分工

按“证据从硬到软、控制从判定到闭环”组织，见表 1 与图 1。

| 顺序 | 知识单元 | 回答的问题 | 边界与不覆盖 |
| --- | --- | --- | --- |
| 1 | [单元测试与可执行检查](unit:agt.harness.verification.tests) | 测试如何作 oracle？如何防作弊？ | 不展开终态与重试 |
| 2 | [终态检查与验收条件](unit:agt.harness.verification.terminal) | 如何把目标改写为终态条件并独立验收？ | 不展开测试与评审 |
| 3 | [Critic、过程奖励与 LLM 评审](unit:agt.harness.verification.critic) | 无测试时如何评分选优？偏差与可操纵性？ | 不展开终态与重试 |
| 4 | [反馈闭环与重试策略](unit:agt.harness.verification.feedback-loop) | 失败信息如何结构化？重试与去重如何设计？ | 不重复测试与评审 |

<figure class="theory-figure">
<svg viewBox="0 0 740 150" role="img" aria-labelledby="verif-map-title verif-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="verif-map-title">验证器、测试与反馈四单元闭环</title>
<desc id="verif-map-desc">可执行测试、终态验收、critic 与过程奖励、反馈闭环与重试；箭头表示失败后修订并回到验证。</desc>
<defs><marker id="verif-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="6" y="26" width="156" height="66" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="18" y="50" font-weight="700">1 可执行测试</text>
<text x="18" y="68" font-size="9" fill="#586779">断言 · 防作弊</text>
<text x="18" y="82" font-size="9" fill="#586779">SWE 基准</text>
<rect x="196" y="26" width="156" height="66" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="208" y="50" font-weight="700">2 终态验收</text>
<text x="208" y="68" font-size="9" fill="#586779">验收条件 · 独立</text>
<text x="208" y="82" font-size="9" fill="#586779">特性清单</text>
<rect x="386" y="26" width="156" height="66" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="398" y="50" font-weight="700">3 Critic 与评审</text>
<text x="398" y="68" font-size="9" fill="#586779">过程奖励 · 偏差</text>
<text x="398" y="82" font-size="9" fill="#586779">校准 · 选择</text>
<rect x="576" y="26" width="158" height="66" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="588" y="50" font-weight="700">4 反馈闭环</text>
<text x="588" y="68" font-size="9" fill="#586779">结构化错误</text>
<text x="588" y="82" font-size="9" fill="#586779">去重 · 升级</text>
</g>
<g stroke="#586779" stroke-width="1.5" fill="none" marker-end="url(#verif-map-arr)">
<path d="M162 59 H192"/><path d="M352 59 H382"/><path d="M542 59 H572"/>
<path d="M655 92 V122 H84 V96"/>
</g>
<text x="250" y="140" font-size="10" fill="#586779">失败 → 反馈 → 修订 → 再验证（有限次）；同签名则换策略或升级</text>
</svg>
<figcaption>图 1：四个单元与失败后的有限重试反馈闭环。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [Agent Harness 演进主线](story:agt.harness) 中，验证位于“技术突破”阶段：长任务跨窗口后，更强模型也无法解决上下文溢出与“看起来完成”，需要终态验证与反馈闭环。Anthropic 的 [Anthropic 2024](source:anthropic-agents-2024)（工程博客，2024）归纳 workflow 与自主 Agent 的边界；[长任务 harness](source:anthropic-long-harness)（工程博客，2025）给出跨上下文窗口的会话交接（特性清单、进度文件、git 提交）与端到端终态验证；[Claude Agent SDK](source:anthropic-agent-sdk)（工程博客，2025）与 [OpenAI Agents SDK](source:openai-agents-sdk)（官方文档，2025）将其产品化。[SWE-bench](source:swe-bench-2023)（同行评议，ICLR 2024）确立真实仓库任务与测试判定范式，SWE-bench Pro、SWE-rebench、SWE-Lancer、SWE-Gym 推进长程、去污染与真实报酬；[Let's Verify](source:lets-verify-2023)（同行评议，ICLR 2024）与 [CriticGPT](source:criticgpt-2024)（预印本，2024）把过程奖励与 critic 带入开放任务验证。四层叠加：**可执行证据、终态验收、评审信号与反馈控制**。

## 先修、关联与岗位路线

硬先修 [Agent Loop 与状态机](topic:agt.harness.loop)（验证是循环状态，失败是正常转移）。相关：[验证器与自我修正](topic:core.reasoning.verifier)、[搜索与树搜索](topic:agt.found.search)；[Harness 评估与可观测性](topic:agt.harness.eval)、[Agent 与多轮任务评估](topic:ev.eval.agent)；[反思、自我修正与元认知](topic:agt.found.reflection)；[Coding Agent](topic:agt.harness.coding)、[Computer-Use 与浏览器 Agent](topic:agt.harness.computer)、[深度研究 Agent](topic:agt.harness.research)；[权限、审批与安全边界](topic:agt.harness.permissions)；[持久化、幂等与故障恢复](topic:agt.harness.recovery)。岗位：**Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）核心阶段“上下文、权限与验证恢复”；**Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）需能定义验收条件并设计失败兜底。边界见 [Agent Harness](branch:agt.harness)：只讲单任务验证；沙箱、调度与多租户平台归 [Agent Infrastructure](branch:agt.infra)。

## 学习路线与学习成果

**路线 A（系统学习）**：按 1→2→3→4 阅读：[单元测试与可执行检查](unit:agt.harness.verification.tests) 建立测试作为 oracle 的直觉；[终态检查与验收条件](unit:agt.harness.verification.terminal) 把目标转成验收条件并独立验收；[Critic、过程奖励与 LLM 评审](unit:agt.harness.verification.critic) 理解无测试时的评分、选优与偏差；[反馈闭环与重试策略](unit:agt.harness.verification.feedback-loop) 接成有限重试、去重与升级闭环。**路线 B（线上诊断）**：测试通过但功能坏 → 查覆盖与终态验收（1、2）；评审分数高但质量降 → 查偏差与可操纵性（3）；反复改同一处 → 查反馈可操作性与同签名去重（4）；长任务“看起来完成” → 查特性清单、进度交接与端到端断言（2 与 [上下文交接](unit:agt.harness.context.memory-handoff)）。**路线 C（研究复现）**：追问去污染、隐藏测试、盲评与校准、重试预算与成本是否报告（见 [Harness 评估与可观测性](topic:agt.harness.eval)）。

学习成果：① 写出验收条件并区分自动检查与人工 rubric；② 手算 oracle 后验、检测率、重试预算与选择增益；③ 设计含防作弊、去重与升级的闭环；④ 诊断线上失败、评审虚高与原地打转。

## 研究前沿与开放问题

**可执行验证器与去污染评测**：[SWE-Gym](source:swe-gym-2025)（ICML 2025，同行评议）提供可执行训练环境与验证器；[SWE-rebench](source:swe-rebench-2025)（NeurIPS 2025，同行评议）持续采集新任务并去污染；[SWE-bench Pro](source:swe-bench-pro-2025)（预印本，2025）提供企业级长程与未公开/商业任务。**LLM critic 与过程奖励**：[Let's Verify](source:lets-verify-2023)（ICLR 2024，同行评议）显示过程监督优于结果监督；[CriticGPT](source:criticgpt-2024)（预印本，2024）显示 critic 可发现人类遗漏的 bug 但会幻觉；[Agent-as-a-Judge](source:agent-as-judge)（预印本，2024）用智能体检查过程与产物。**长任务与开放目标验收**：Anthropic 长任务 harness（工程博客，2025）强调特性清单、端到端测试与不可篡改测试；[DeepResearch Bench](source:deepresearch-bench-2025)（预印本，2025）评估开放研究报告的引用准确性。争议：测试可被奖励黑客或污染、评审偏差、过程奖励泛化与校准、无外部反馈自纠有限、harness 归因难。开放问题：自动生成低误杀验收条件；不可被 Agent 识别的隐藏测试；评审器校准；成本与成功率联合报告；长程终态断言；引用核验。

## 单元阅读顺序与检查方式

1. [单元测试与可执行检查](unit:agt.harness.verification.tests)：写 oracle 贝叶斯公式，手算后验与 20 条测试检测率，区分覆盖率与变异得分。
2. [终态检查与验收条件](unit:agt.harness.verification.terminal)：把“导出报表并发送邮件”改写成验收条件，手算自述/独立检查后验、覆盖率与抽样区间。
3. [Critic、过程奖励与 LLM 评审](unit:agt.harness.verification.critic)：写 best-of-N 选择增益与最优候选数推导，手算位置偏差交换与 ECE。
4. [反馈闭环与重试策略](unit:agt.harness.verification.feedback-loop)：写截断几何与反馈质量公式，手算重试预算与去重后验，设计结构化错误与升级规则。

检查方式：十分钟内能否写出验收条件、估计误放行与误判、说明防作弊与重试预算，并选对测试、终态检查、评审或人工？面对“测试通过但功能坏”“评审分数高但质量降”“Agent 反复改同一处”，能否按四单元顺序定位原因？完成标准是复算四单元示例，并写出可回填、可版本化、可升级的记录。

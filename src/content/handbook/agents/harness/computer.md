---
uid: agt.harness.computer
kind: topic
title: Computer-Use 与浏览器 Agent
description: 从环境基准、视觉定位、长程可靠性到商业 CUA 安全，建立用截图、DOM 或无障碍树操作浏览器与桌面的系统认知，能选型、诊断失败并设计安全边界。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

绝大多数软件不是为 Agent 设计的：它们只有给人看的按钮、表单、菜单与画布，没有稳定的 API、结构化参数与错误码。Computer-Use Agent（CUA）因此选择一条更“像人”的路径：看屏幕（截图、DOM 或无障碍树），理解当前界面，用点击、输入、滚动、拖拽等动作操作浏览器或桌面。这条路径的吸引力是通用性——同一套屏幕/鼠标/键盘接口可以覆盖长尾软件；代价是环境、定位、可靠性与安全四道难题同时出现。

先看几个数字。WebArena（ICLR 2024）用 812 条自托管网页任务、功能断言评测，最强 GPT-4 基线 14.41%，人类 78.24%；OSWorld（NeurIPS 2024）用 369 条真实操作系统任务、执行型脚本，最佳模型 12.24%，人类超过 72.36%；VisualWebArena（ACL 2024）用 910 条视觉依赖任务，最佳 VLM Agent 16.4%，人类 88.7%。到 2025 年，厂商报告 OpenAI CUA 在 OSWorld 达到 38.1%（人类 72.4%），但仍是厂商自评、特定 harness 与步数设置。数字在涨，但离“可靠地把活干完”还有明显距离：长程误差连乘、元素定位、状态检查、弹窗与等待、提示注入与误操作，任何一项都可能让任务失败或造成副作用。

本主题回答四个问题：第一，如何构造可重置、可复现、判定可靠的浏览器/桌面环境？第二，如何把自然语言意图落到界面元素与动作空间上？第三，如何评估多模态 Web 与长程 GUI 任务的可靠性？第四，商业 CUA 把视觉 GUI 操作做成通用工具后，屏幕内容不可信带来哪些安全风险，如何用确认、范围、沙箱与接管兜底？学完本主题，你应能：

1. 比较 WebArena、VisualWebArena、OSWorld、AndroidWorld、Windows Agent Arena 等环境与基准的任务、观测、动作和判定方式，说明跨平台差异与不可比之处。
2. 在元素 ID、文本候选、Set-of-Mark、像素坐标与端到端 GUI 模型之间做出有条件的定位与动作空间选型，并定位误点击来源。
3. 用 pass^k、误差连乘、检测—重试与人类接管模型诊断长程 GUI 失败，设计状态检查与重试策略。
4. 识别屏幕内容不可信导致的提示注入与误操作风险，为 CUA 设计敏感动作确认、范围限制、沙箱隔离、监控与人工接管。

## 知识树：五个单元的分工

五个单元按“环境 → 桌面 → 定位 → 可靠性 → 产品化与安全”组织。前两个单元回答“在哪里测、怎么判”，第三单元回答“怎么把意图落到元素/坐标”，第四单元回答“怎么衡量长程可靠性”，第五单元回答“怎么把 CUA 做成受控产品”。

| 顺序 | 知识单元 | 回答的问题 | 关键内容 | 边界与不覆盖 |
| --- | --- | --- | --- | --- |
| 1 | [WebArena 与浏览器环境](unit:agt.harness.computer.webarena) | 如何构造可重置的网页环境并用功能断言判定？ | 四领域自托管站点、812 条任务、Docker/reset、功能断言、Mind2Web/WebShop、Android/Windows/UI-TARS 扩展 | 不展开桌面 OS、视觉定位与商业安全 |
| 2 | [OSWorld 与桌面操作](unit:agt.harness.computer.osworld) | 真实桌面任务如何评测？截图与坐标动作有什么误差？ | 369 条任务、执行型脚本、多应用协作、分辨率/等待/弹窗、检查点重试、Android/Windows 对照 | 不重复 Web 环境与定位机制 |
| 3 | [视觉定位与动作空间](unit:agt.harness.computer.visual-grounding) | 如何把自然语言意图落到元素或坐标？ | DOM/无障碍树、Set-of-Mark、SeeAct 规划—定位、像素坐标、UI-TARS 端到端 | 不展开环境基准与安全策略 |
| 4 | [多模态 Web 基准与长程可靠性](unit:agt.harness.computer.benchmarks) | 视觉任务如何测？长程可靠性如何量化？ | VisualWebArena、WebVoyager、BrowserGym、pass^k、连乘、接管率、跨平台对比 | 不重复环境设计与定位细节 |
| 5 | [商业 Computer-Use Agent 与安全](unit:agt.harness.computer.cua) | 商业 CUA 如何工作？屏幕不可信输入如何防？ | OpenAI CUA、Anthropic Computer Use、UI-TARS 并行、确认阈值、范围/沙箱/监控/接管 | 不展开通用权限系统与沙箱实现 |

依赖关系是：单元 1 与 2 定义环境与判定，单元 3 依赖前两者理解元素 ID 与截图坐标，单元 4 依赖前三者评估可靠性与跨平台对比，单元 5 依赖单元 2、3 的桌面/定位机制以及权限主题的注入与确认概念。首次学习建议按 1→2→3→4→5；做安全设计可先读 5 再回看 2、3。

<figure class="theory-figure">
<svg viewBox="0 0 780 132" role="img" aria-labelledby="cua-map-title cua-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="cua-map-title">Computer-Use 与浏览器 Agent 五单元地图</title>
<desc id="cua-map-desc">从左到右是 WebArena 浏览器环境、OSWorld 桌面操作、视觉定位与动作空间、多模态 Web 基准与长程可靠性、商业 Computer-Use Agent 与安全；前两个单元定义环境，第三个连接感知与动作，第四个评估可靠性，第五个讨论产品化与安全。</desc>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="4" y="26" width="140" height="66" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/><text x="14" y="50">1 WebArena</text><text x="14" y="66" font-size="9" fill="#586779">自托管 · 功能断言</text><text x="14" y="80" font-size="9" fill="#586779">812 任务 · reset</text>
<rect x="156" y="26" width="140" height="66" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/><text x="166" y="50">2 OSWorld</text><text x="166" y="66" font-size="9" fill="#586779">真实 OS · 执行脚本</text><text x="166" y="80" font-size="9" fill="#586779">截图 · 坐标动作</text>
<rect x="308" y="26" width="140" height="66" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/><text x="318" y="50">3 视觉定位</text><text x="318" y="66" font-size="9" fill="#586779">SoM · SeeAct</text><text x="318" y="80" font-size="9" fill="#586779">像素坐标 · UI-TARS</text>
<rect x="460" y="26" width="140" height="66" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/><text x="470" y="50">4 基准与可靠性</text><text x="470" y="66" font-size="9" fill="#586779">VisualWebArena</text><text x="470" y="80" font-size="9" fill="#586779">BrowserGym · pass^k</text>
<rect x="612" y="26" width="160" height="66" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/><text x="622" y="50">5 商业 CUA 与安全</text><text x="622" y="66" font-size="9" fill="#586779">OpenAI CUA · Anthropic</text><text x="622" y="80" font-size="9" fill="#586779">确认 · 沙箱 · 接管</text>
<path d="M146 59 H154" stroke="#8aa0b3" stroke-width="1.4"/><path d="M298 59 H306" stroke="#8aa0b3" stroke-width="1.4"/><path d="M450 59 H458" stroke="#8aa0b3" stroke-width="1.4"/><path d="M602 59 H610" stroke="#8aa0b3" stroke-width="1.4"/>
</g>
</svg>
<figcaption>图 1：五个单元从浏览器与桌面环境出发，经视觉定位、长程可靠性，到商业 CUA 与安全。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [Agent Harness 的演进主线](story:agt.harness) 中，Computer-Use 属于“方法分化”阶段的**专用 Agent 路线**：与持久化执行、安全边界、子代理隔离并列。早期网页 Agent 多在合成环境（如 MiniWoB 风格小组件）上做短任务；2022 年 WebShop 用 118 万商品与 12,087 条指令构造可扩展模拟电商；2023 年 WebArena 把四领域真实网站自托管并用功能断言评测，Mind2Web 从 137 个真实网站、31 个领域收集 2,350 条任务与动作序列。2024 年，OSWorld 把评测搬到真实操作系统（369 条任务），VisualWebArena 加入 910 条视觉依赖任务，BrowserGym 统一多个浏览器基准的观测/动作接口，AndroidWorld 与 Windows Agent Arena 把 GUI 基准扩展到移动端与 Windows。2025 年，UI-TARS 用仅截图的端到端 GUI 模型直接输出坐标/动作，OpenAI CUA 与 Anthropic Computer Use 把视觉 GUI 操作做成通用工具与研究预览。

这条演进线的核心张力是“通用性 vs 可控性”：屏幕/鼠标/键盘接口覆盖长尾软件，但没有结构化 API 的权限、参数校验与错误码；自托管环境可复现，但只是固定快照；端到端模型减少 DOM 依赖，却仍需要 harness 的状态检查与安全控制。主线把 Computer-Use 与 [Coding Agent](topic:agt.harness.coding) 并列放在“专用 Agent”位置，二者共享循环、工具、上下文、验证与恢复机制，但 Computer-Use 额外面对像素感知、坐标动作、不可信屏幕内容与不可逆点击。与主线中的并行路线“协议标准化 vs 专用集成”相呼应：MCP/API 工具适合结构化、可授权任务，Computer-Use 适合长尾、视觉界面任务，二者在实践中互补。

## 先修、关联与岗位路线

硬先修是 [工具定义与函数调用](topic:agt.harness.tools)（动作接口、参数校验、错误处理）、[验证器、测试与反馈](topic:agt.harness.verification)（终态验收、反馈闭环）与 [视觉语言模型](topic:core.mm.vlm)（图像编码、分辨率、视觉 token）。建议先读 [终态检查与验收条件](unit:agt.harness.verification.terminal) 与 [observe-think-act 循环](unit:agt.harness.loop.cycle)，再进入本主题。

关联分工：环境型基准的评估口径归 [Agent 与多轮任务评估](topic:ev.eval.agent)；编码 Agent 的仓库/测试/补丁机制归 [Coding Agent](topic:agt.harness.coding)；提示注入、审批与沙箱归 [权限、审批与安全边界](topic:agt.harness.permissions)（具体见 [不可信输入与提示注入](unit:agt.harness.permissions.untrusted)、[审批与人类确认](unit:agt.harness.permissions.approval)、[沙箱与安全边界](unit:agt.harness.permissions.sandbox-boundary)）；上下文与长任务状态归 [上下文管理、压缩与工件](topic:agt.harness.context)；成本、轨迹与可靠性评估归 [Harness 评估与可观测性](topic:agt.harness.eval)；运行时隔离与调度归 [Agent Infra](branch:agt.infra)。本主题与 [Agent Harness](branch:agt.harness) 的其他主题共享控制循环与恢复机制，但不重复其一般理论。

岗位路线上，本主题是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）“领域 Harness 与委派”阶段的核心内容（浏览器/桌面控制层、动作空间、不可逆点击保护），也是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）“Coding 与 Computer Use 应用”的进阶能力；对 **Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)），它提供运行时隔离、虚拟显示、网络出口与审计的需求来源。具身智能方向（[具身智能算法工程师](path:embodied)）在视觉—动作接口与评测上与本主题相邻，但机器人控制不在本主题范围。

## 学习路线与学习成果

**路线 A（首次系统学习）**：1→2→3→4→5。先建立“可重置环境 + 终态判定”的框架（WebArena、OSWorld），再理解元素 ID 与像素坐标的定位差异（SoM、SeeAct、UI-TARS），然后用 pass^k、连乘、接管率评估长程可靠性（VisualWebArena、WebVoyager、BrowserGym），最后进入商业 CUA 的确认、范围、沙箱与监控（OpenAI CUA、Anthropic Computer Use）。

**路线 B（线上诊断）**：任务成功率低 → 先查环境/重置/判定（[WebArena 与浏览器环境](unit:agt.harness.computer.webarena) 的断言误差、[OSWorld 与桌面操作](unit:agt.harness.computer.osworld) 的脚本与无效 episode）；点错元素 → 查定位与动作空间（[视觉定位与动作空间](unit:agt.harness.computer.visual-grounding) 的容差、分辨率、SoM/元素 ID）；长程失败 → 查连乘、状态检查与重试（[多模态 Web 基准与长程可靠性](unit:agt.harness.computer.benchmarks)）；被注入/误操作 → 查确认、范围、沙箱与接管（[商业 Computer-Use Agent 与安全](unit:agt.harness.computer.cua)）。**路线 C（研究与复现）**：追问任务数、观测（截图/DOM/无障碍树/SoM）、动作空间、步数、模型版本、评测脚本、裁判、成本与人类基线；不要把不同配置的数字直接横比。

可观察成果：① 能比较 WebArena、VisualWebArena、OSWorld、AndroidWorld 与 Windows Agent Arena 的环境、任务类型与判定，说明 Web/桌面/移动/Windows 差异；② 能比较 DOM/无障碍树、SoM、SeeAct 混合定位与端到端视觉坐标预测的适用条件，设计元素 ID vs 像素坐标的动作空间与截图分辨率策略；③ 能用 pass^k、误差连乘、检测—重试与接管率诊断长程 GUI 失败；④ 能识别屏幕内容不可信导致的注入与误点击，为 CUA 设计确认、范围、沙箱、监控与人工接管。

## 研究前沿与开放问题

前沿集中在两组证据。**跨平台 GUI 基准与原生 GUI 模型**：[WebArena](source:webarena-2023)（同行评议，ICLR 2024）确立自托管 + 功能断言；[OSWorld](source:osworld-2024)（同行评议，NeurIPS 2024）用 369 条真实 OS 任务与执行型脚本；[VisualWebArena](source:visualwebarena-2024)（同行评议，ACL 2024）加入 910 条视觉依赖任务与 46 条不可完成任务；[BrowserGym](source:browsergym-2024)（预印本，2024）统一多个浏览器基准的观测/动作接口；[AndroidWorld](source:androidworld-2024)（预印本/基准，2024）与 [Windows Agent Arena](source:windowsagentarena-2024)（预印本/基准，2024）把基准扩展到移动端与 Windows；[UI-TARS](source:ui-tars-2025)（预印本/技术报告，2025）用仅截图的端到端模型输出统一动作/坐标。争议在截图分辨率、动作空间（像素 vs 元素 ID）、真实 OS 与沙箱的取舍；长程 GUI 任务成功率仍低（WebArena 14.41%、OSWorld 12.24%、VisualWebArena 16.4% 等基线均远低于人类）。

**商业 CUA 的确认、权限与屏幕安全**：[OpenAI CUA](source:openai-cua)（官方博客，2025-01-23）以 GPT-4o 视觉 + 强化学习训练，报告 OSWorld 38.1%、WebArena 58.1%、WebVoyager 87.0%，并给出敏感动作确认、任务限制、Watch mode、监控与检测管线等分层控制；[Anthropic Computer Use](source:claude-computer-use-docs)（官方文档，2024；本页核对 2026-12-23）提供虚拟显示与受控工具接口，提醒 beta 阶段的提示注入风险；[UI-TARS](source:ui-tars-2025) 与商业 CUA 并行。争议是屏幕内容与网页文本属于不可信输入，长程 GUI 任务的权限、审计与误操作恢复仍缺乏公开独立评测；厂商自评的注入识别率需要第三方复现。

开放问题包括：如何构造动态、去污染、不可记忆的 GUI 任务？如何证明评测断言的完备性并估计假阳性/假阴性？跨平台（Web、Android、Windows、macOS）能否共用动作空间与观测表示？长程任务的成功率如何按步数、预算与成本归一化，pass^k、接管率与人工时间如何标准化报告？如何在不牺牲可用性的前提下设计确认、范围、沙箱与监控？如何独立评估 CUA 的提示注入防御、误操作率与数据外泄？OSWorld-Verified 等更新版本以官方发布为准，本页不引用未经核验的数字。这些问题与 [Harness 评估与可观测性](topic:agt.harness.eval) 和 [Agent 与多轮任务评估](topic:ev.eval.agent) 直接相连。

## 单元阅读顺序与检查方式

1. [WebArena 与浏览器环境](unit:agt.harness.computer.webarena)：能解释功能断言 vs 参照答案匹配、Docker/reset、812 条任务与 14.41%/78.24% 基线；能手算 812 条任务的置信区间与 $q^L$ 连乘。
2. [OSWorld 与桌面操作](unit:agt.harness.computer.osworld)：能解释 369 条任务、执行型脚本、多应用协作与 12.24%/72.36%；能手算坐标容差、分辨率缩放、等待成本与检查点重试。
3. [视觉定位与动作空间](unit:agt.harness.computer.visual-grounding)：能解释元素 ID、文本候选、SoM、SeeAct 与像素坐标的差异；能手算候选 token、点击容差与规划—定位—执行分解。
4. [多模态 Web 基准与长程可靠性](unit:agt.harness.computer.benchmarks)：能解释 VisualWebArena、WebVoyager、BrowserGym 与 pass^k；能手算至少一次成功 vs 全成功、检测—重试与接管率。
5. [商业 Computer-Use Agent 与安全](unit:agt.harness.computer.cua)：能解释 OpenAI CUA 与 Anthropic Computer Use 的循环/接口与安全控制；能推导确认阈值、注入残余风险与确认负担。

检查方式：给定一个环境/基准，能否写出任务、观测、动作、判定、重置与人类基线？给定“点错/长程失败/被注入”，能否按“环境与断言 → 定位与动作空间 → 可靠性口径 → 安全策略”的顺序排查？给定任务风险与成本，能否设计确认、范围、沙箱、监控与接管并算出其代价？完成标准是能独立复算五个单元的手算示例，并在报告里写清配置与证据类型。

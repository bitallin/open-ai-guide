---
uid: agt.harness.realtime
kind: topic
title: 实时语音与全双工 Agent
description: 从流式语音闭环的延迟预算出发，理解全双工轮次与打断、语音工具调用和实时评测，能设计并诊断低延迟语音 Agent 的控制层。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

文本 Agent 可以等三秒再回复，用户只会觉得它在思考；语音 Agent 等三秒，用户会以为掉线、重复一遍，或者直接挂断。实时语音把感知、决策与表达压进同一条连续时间轴：麦克风每 20–80 毫秒送来一帧音频，系统要在用户还没说完时就开始识别，在停顿的几百毫秒内判断轮次，在开口后允许用户随时插话，还要在说话的同时查订单、改日程并保持外部状态一致。这里的核心矛盾不是声学建模精度，而是**流式时间约束下的控制与一致性**：延迟预算如何分配，轮次何时算结束，打断后哪些工作要停、哪些要补偿，以及怎样证明这些行为真的变好了。

本主题把实时语音 Agent 当作 harness 问题来处理：模型可以是级联的 VAD/ASR→LLM→TTS，也可以是端到端 speech-to-speech（如 Moshi）；harness 负责音频帧调度、端点判定、取消传播、工具生命周期、会话恢复与评测。学完本主题，你应能：

1. 把端到端响应延迟拆成端点判定、识别稳定、首 token、TTS 首包、网络与播放缓冲，并解释帧率与流式部分结果如何改变预算。
2. 比较级联与端到端两条路线，说明音频 token、采样率、编解码与会话恢复的代价。
3. 设计轮次检测与 barge-in 流程，权衡误切与响应延迟，并定义打断后的取消、补偿与回滚语义。
4. 为语音场景选择工具调用时机、确认方式与进度播报，处理歧义确认、幂等重试与身份绑定。
5. 设计可回放的语音评测，计算首音延迟 P50/P95、WER 与槽位错误、打断恢复率、容量与成本，并覆盖语音注入与冒充风险。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 回答的问题 | 边界与不覆盖 |
| --- | --- | --- | --- |
| 1 | [流式语音循环与延迟预算](unit:agt.harness.realtime.arch) | 音频如何流过 VAD/ASR、决策与 TTS？延迟预算怎么分？ | 不展开轮次阈值与打断状态机 |
| 2 | [全双工、轮次与打断](unit:agt.harness.realtime.duplex) | 何时算轮次结束？用户插话时停什么、留什么？ | 不展开工具参数确认与权限 |
| 3 | [语音场景的工具调用与状态同步](unit:agt.harness.realtime.tools) | 说话中如何调用工具、确认、播报进度与补偿？ | 不展开通用工具 schema 与协议 |
| 4 | [实时语音评测、体验与安全](unit:agt.harness.realtime.eval) | 怎样测量延迟分布、轮次、鲁棒性与语音安全？ | 不展开声学模型训练与通用 Agent 评测 |

单元 1 给出时间轴与延迟账本，是后续讨论的坐标系；单元 2 在时间轴上加入双向轮次与打断；单元 3 把工具副作用放进打断与确认的约束里；单元 4 为前三者提供可回放、可复算的验收方法。四个单元共享同一组核心来源：Moshi 技术报告、Full-Duplex-Bench 与 SLP3 教材草案，但各自只引用与自身边界相关的结论。

<figure class="theory-figure">
<svg viewBox="0 0 760 250" role="img" aria-labelledby="rt-map-title rt-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="rt-map-title">实时语音 Agent 的流式闭环与四个单元</title>
<desc id="rt-map-desc">上行音频依次经过端点判定、语音识别或端到端语音模型、对话与工具决策、流式语音合成与播放；下方是延迟预算分段；用户打断信号指向播放缓冲与输出链路；底部四个标签对应架构与延迟、轮次与打断、工具与状态、评测与安全四个单元。</desc>
<defs>
<marker id="rt-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#586779"/></marker>
<marker id="rt-red-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="#b23a3a"/></marker>
</defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="8" y="18" width="118" height="52" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/>
<text x="18" y="40">麦克风音频流</text>
<text x="18" y="56" font-size="9" fill="#586779">20–80 ms 分帧</text>
<path d="M126 44 H144" stroke="#586779" stroke-width="1.4" marker-end="url(#rt-arrow)"/>
<rect x="148" y="18" width="142" height="52" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="158" y="40">VAD / ASR 或端到端</text>
<text x="158" y="56" font-size="9" fill="#586779">部分结果 · 端点判定</text>
<path d="M290 44 H308" stroke="#586779" stroke-width="1.4" marker-end="url(#rt-arrow)"/>
<rect x="312" y="18" width="128" height="52" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/>
<text x="322" y="40">对话与工具决策</text>
<text x="322" y="56" font-size="9" fill="#586779">状态 · 确认 · 取消</text>
<path d="M440 44 H458" stroke="#586779" stroke-width="1.4" marker-end="url(#rt-arrow)"/>
<rect x="462" y="18" width="128" height="52" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.4"/>
<text x="472" y="40">流式 TTS / 解码</text>
<text x="472" y="56" font-size="9" fill="#586779">首包 · 分块合成</text>
<path d="M590 44 H608" stroke="#586779" stroke-width="1.4" marker-end="url(#rt-arrow)"/>
<rect x="612" y="18" width="140" height="52" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/>
<text x="622" y="40">播放与回声消除</text>
<text x="622" y="56" font-size="9" fill="#586779">抖动缓冲 · 可打断</text>
<text x="8" y="96" font-size="10" fill="#586779">端到端响应延迟：从用户停止说话到首个可听音频</text>
<rect x="8" y="104" width="150" height="30" rx="4" fill="#eef6f4" stroke="#057465" stroke-width="1.2"/>
<text x="18" y="123">端点判定</text>
<rect x="158" y="104" width="150" height="30" rx="4" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.2"/>
<text x="168" y="123">ASR 稳定</text>
<rect x="308" y="104" width="160" height="30" rx="4" fill="#fff7ea" stroke="#b57b22" stroke-width="1.2"/>
<text x="318" y="123">LLM 首 token</text>
<rect x="468" y="104" width="140" height="30" rx="4" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.2"/>
<text x="478" y="123">TTS 首包</text>
<rect x="608" y="104" width="144" height="30" rx="4" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.2"/>
<text x="618" y="123">网络与缓冲</text>
<path d="M690 168 V146" stroke="#b23a3a" stroke-width="1.4" marker-end="url(#rt-red-arrow)"/>
<text x="8" y="170" font-size="10" fill="#b23a3a">用户打断：检测 → 客户端停播 flush → 取消生成 → 回听 → 丢弃或续接</text>
<rect x="8" y="194" width="176" height="38" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.2"/>
<text x="18" y="218">1 架构与延迟预算</text>
<rect x="192" y="194" width="176" height="38" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.2"/>
<text x="202" y="218">2 轮次与打断</text>
<rect x="376" y="194" width="176" height="38" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.2"/>
<text x="386" y="218">3 工具与状态同步</text>
<rect x="560" y="194" width="192" height="38" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.2"/>
<text x="570" y="218">4 评测与安全</text>
</g>
</svg>
<figcaption>图 1：实时语音 Agent 的流式闭环与延迟预算，四个单元分别覆盖架构、轮次打断、工具状态与评测安全。</figcaption>
</figure>

## 在技术演进主线中的位置

本主题属于 [Agent Harness](branch:agt.harness) 方向，在 [Agent Harness 演进主线](story:agt.harness) 中位于“前沿探索”阶段，并与 [Agent Loop 与状态机](topic:agt.harness.loop) 形成并行路线：回合制文本 Agent 把用户输入当成离散消息，实时语音 Agent 则把输入看成连续音频流，轮次、打断与工具调用都必须在流上重新定义。早期语音助手采用级联流水线（VAD、ASR、文本对话、TTS 各自独立），工程上易调试、可复用文本 LLM 与工具调用，但 [Moshi](source:moshi-2024)（技术报告/预印本，arXiv 2024）指出这类流水线的组件复杂度会带来数秒级交互延迟，且文本中间层丢失情绪、非语音声音与重叠语音信息；Moshi 以 7B Helium 文本主干、Mimi 神经编解码器与双流建模实现全双工 speech-to-speech，报告理论延迟 160 ms、实测约 200 ms。2025 年 [Full-Duplex-Bench](source:full-duplex-bench-2025)（同行评议，ASRU 2025）把停顿处理、backchannel、平滑轮次与用户打断变成可自动计算的指标，标志着实时语音从“能对话”走向“可比较、可诊断”。[SLP3](source:slp3)（教材草案，2026-08 更新）提供语音识别、合成与对话结构的基础口径，帮助把工程指标放回语音科学语境。

需要强调的是，这一阶段仍以技术报告、预印本与单一基准为主：Moshi 的数字来自其自建配置，Full-Duplex-Bench 是英文、自动指标且尚未连接人类偏好；官方实时语音 API 的会话协议与工具调用细节随版本快速变化，阅读时应以文档日期与具体模型版本为准。

## 先修、关联与岗位路线

硬先修是 [Agent Loop 与状态机](topic:agt.harness.loop)（循环、状态与终止条件）、[工具定义与函数调用](topic:agt.harness.tools)（工具契约、参数与错误）与 [上下文管理、压缩与工件](topic:agt.harness.context)（长会话预算与状态外置）。关联分工：声学模型、音频编解码与语音语言模型训练归 [语音与音频模型](topic:core.mm.audio) 及其 [流式、全双工与实时语音对话](unit:core.mm.audio.realtime)；通用 Agent 评测与成本观测归 [Harness 评估与可观测性](topic:agt.harness.eval)；提示与上下文预算归 [上下文工程](topic:app.prompt.context)；并发服务与延迟优化归 [推理系统与服务](topic:sys.inf.serving)。权限审批、幂等与恢复分别参考 [审批与人类确认](unit:agt.harness.permissions.approval)、[幂等与重复副作用](unit:agt.harness.recovery.idempotency) 与 [Agent Loop 与状态机](topic:agt.harness.loop)。

岗位上是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）领域 Harness 与委派阶段的核心内容，也是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）深度研究与实时交互 Agent 阶段的进阶内容，以及 **LLM 应用工程师**（[LLM 应用工程师](path:llm-app)）Agent 化改造阶段的扩展能力。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4 阅读：先建立延迟预算与音频 token 账本，再理解轮次与打断，然后把工具调用放进打断、确认与补偿语义，最后用可回放评测验收。**路线 B（线上诊断）**：延迟高 → 按端点判定、ASR 稳定、LLM 首 token、TTS 首包、网络与缓冲逐段量测（单元 1）；频繁抢话或打断后答非所问 → 查 VAD、回声、阈值与取消语义（单元 2）；工具结果与用户认知不一致 → 查确认、幂等、补偿与状态同步（单元 3）；指标好看但用户不满 → 查 P95、槽位错误、打断恢复与安全（单元 4）。**路线 C（研究复现）**：追问语料语言、模型版本、VAD/端点阈值、音频格式、评测样本量与裁判，区分技术报告、同行评议与教材口径。

可观察成果：① 能在十分钟内把一条语音链路的总延迟拆开并指出最值得优化的一段；② 能写出轮次阈值与打断停止延迟的期望代价模型；③ 能为语音工具调用设计确认、幂等、补偿与进度播报策略；④ 能设计含可回放音频、噪声与口音切片、打断脚本和安全红队的评测方案。

## 研究前沿与开放问题

前沿集中在三组带条件的竞争。其一是**架构路线**：[Moshi](source:moshi-2024)（技术报告/预印本，2024）报告端到端全双工可把理论延迟压到 160 ms，但需要联合语音-文本建模与双流训练，且工具调用协议尚未标准化；级联路线（VAD/ASR→LLM→TTS）仍因可复用文本 LLM、工具与可观测性而广泛使用。其二是**轮次与打断评测**：[Full-Duplex-Bench](source:full-duplex-bench-2025)（同行评议，ASRU 2025）用 TOR、backchannel 频率、JSD、响应延迟与 GPT-4o 评分等指标，从停顿处理、backchannel、平滑轮次与用户打断四个维度比较模型，报告端到端模型在停顿处更容易抢话、带显式轮次控制的系统 TOR 更低；但该基准只覆盖英文、依赖自动指标且未连接人类偏好。其三是**语音安全与工具一致性**：背景音注入、深度伪造与声纹冒充让“语音确认”不能等同于身份认证；端到端语音模型如何在说话中安全调用工具、如何取消或补偿副作用，仍是开放问题。其他开放问题包括：跨语言与跨口音的轮次规范；P95 延迟与打断恢复的可复现测量；语音通道的权限最小化与二次确认；以及音频 token 成本与并发容量的标准化报告。

## 单元阅读顺序与检查方式

1. [流式语音循环与延迟预算](unit:agt.harness.realtime.arch)：画出级联与端到端两条链路，写出延迟分解，手算 10 分钟会话的音频 token 与带宽。
2. [全双工、轮次与打断](unit:agt.harness.realtime.duplex)：推导端点阈值与停止延迟，写出 barge-in 状态机与取消语义表。
3. [语音场景的工具调用与状态同步](unit:agt.harness.realtime.tools)：手算确认阈值、重试期望与重复副作用，设计长任务进度播报。
4. [实时语音评测、体验与安全](unit:agt.harness.realtime.eval)：计算 P50/P95、WER 与槽位错误、置信区间与并发容量，列出语音安全测试。

检查方式：给定一段对话脚本与配置（帧长、端点阈值、模型、工具），能否在十分钟内算出延迟预算、打断停止时间、音频 token 成本与至少三项评测指标？给定“用户抱怨反应慢、老打断我、工具做错、评测分数高但体验差”，能否按架构→轮次→工具→评测的顺序定位？完成标准是四个单元的手算示例都能独立复算。

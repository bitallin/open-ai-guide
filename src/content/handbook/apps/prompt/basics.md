---
uid: app.prompt.basics
kind: topic
title: 提示设计基础
description: "从指令四要素、角色与系统提示分层、少样本示例选择、失效诊断到多模态输入，建立可检查、可回归的提示工程设计框架。"
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

同一模型、同一份材料，一句“总结一下，尽量准确”与一段写明目标、输入、约束和验收标准的指令，结果常不在一个可验收层级：前者让评审反复返工却说不清哪条没满足；后者可检查“覆盖退款金额”“只引用给定条款”“证据不足拒答”。本模块把提示设计放回**输入契约**：指令是任务合同，系统提示是稳定运行层，示例是格式演示层，失效调试把失败转成重放集，多模态单元组织图像与音频证据。

学完本模块，你应能：

1. 把模糊意图改写为含目标、输入、约束、验收标准的指令，声明分层与冲突优先级。
2. 区分角色先验与真实知识增益，用对照与区间验证系统提示收益。
3. 设计示例的格式、选择、顺序与偏置控制，按归因建立重放集与回归门禁。
4. 为图像、PDF、音视频编制 token 预算、图号、坐标与时间戳方案，识别 OCR 与定位幻觉。

## 知识树：五个单元的分工

五个单元沿“任务合同 → 稳定系统层 → 示例层 → 质量闭环 → 证据通道”递进；前者为后者提供定义，后者不重复前者。

| 顺序 | 知识单元 | 核心问题 | 产出与边界 |
| --- | --- | --- | --- |
| 1 | [指令结构与验收标准](unit:app.prompt.basics.instruction) | 怎样把意图写成可检查的合同？ | 四要素、约束、优先级、证据与验收统计；不展开角色与示例 |
| 2 | [角色设定与系统提示](unit:app.prompt.basics.roles) | 角色改变什么、不能改变什么？ | 角色先验、系统分区、消融与多轮一致性；不重复四要素 |
| 3 | [少样本示例与示例选择](unit:app.prompt.basics.fewshot) | 示例如何定义格式与标签空间？ | 格式一致性、顺序与标签偏置、检索与 MMR；不展开推理链 |
| 4 | [提示失效模式与调试](unit:app.prompt.basics.failures) | 失败属于哪类，怎样复现与压缩？ | 归因、重放集、样本量与区间、压缩优先级；不重复验收定义 |
| 5 | [多模态输入的提示与约束](unit:app.prompt.basics.multimodal) | 图像与音视频如何进入并定位？ | 分辨率与 token 预算、图号、OCR/坐标校验、时间戳与切片 |

<figure class="theory-figure">
<svg viewBox="0 0 760 110" role="img" aria-labelledby="prompt-basics-map-title prompt-basics-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="prompt-basics-map-title">提示设计基础的五个单元</title>
<desc id="prompt-basics-map-desc">五个单元：指令与验收、角色与系统、少样本示例、失效与调试、多模态输入。</desc>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="8" y="30" width="134" height="50" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="18" y="60">1 指令与验收</text>
<rect x="160" y="30" width="134" height="50" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="170" y="60">2 角色与系统</text>
<rect x="312" y="30" width="134" height="50" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="322" y="60">3 少样本示例</text>
<rect x="464" y="30" width="134" height="50" rx="8" fill="#eef2fb" stroke="#4a63a8" stroke-width="1.5"/>
<text x="474" y="60">4 失效与调试</text>
<rect x="616" y="30" width="136" height="50" rx="8" fill="#f7eef4" stroke="#9a4a7c" stroke-width="1.5"/>
<text x="626" y="60">5 多模态输入</text>
</g>
</svg>
<figcaption>图 1：五个单元依次负责任务合同、系统层、示例层、失效闭环与多模态证据通道。</figcaption>
</figure>

边界：本主题只负责输入设计与约束构造；模型与训练基础归 [Transformer 与模型架构](branch:core.arch) 与 [后训练与对齐](branch:core.posttrain)，长上下文与输出约束归 [上下文工程](topic:app.prompt.context) 与 [结构化输出与约束](topic:app.prompt.structured)，优化与注入归 [提示优化与自动提示](topic:app.prompt.optimization) 与 [提示注入与不可信输入](topic:app.prompt.injection)。

## 在技术演进主线中的位置

完整脉络见 [提示工程演进主线](story:app.prompt) 与 [Prompt Engineering 与 Context Engineering 方向](branch:app.prompt)。**手工约束期**：[GPT-3](source:gpt3-2020)（同行评议，NeurIPS 2020）展示 175B 模型靠少量示例即可切换任务；[InstructGPT](source:instructgpt-2022)（同行评议，NeurIPS 2022）用监督微调与 RLHF 让模型遵循系统/用户消息。**体系化期**：[The Prompt Report](source:prompt-report-2024)（综述/预印本，2024）整理提示技术分类。**工程接口期**：官方文档把系统提示、标签、缓存、视觉分辨率与计费写成规范（[Anthropic 提示工程文档](source:anthropic-prompt-engineering)，官方文档，2025；[Anthropic 视觉文档](source:anthropic-vision-docs)，官方文档，2026-12 访问），VLM 以动态分辨率进入上下文（[Qwen2-VL](source:qwen2vl-2024)，技术报告/预印本，2024）。局限：提示是概率性条件，模型版本、示例顺序与长度都会改变效果（[Chroma Context Rot](source:chroma-context-rot)，技术报告，2025）。

## 先修、关联与岗位

硬先修是 [Transformer 块与归一化](topic:core.arch.block) 与 [监督微调与指令数据](topic:core.posttrain.sft)：前者说明上下文 token 如何影响生成，后者解释模型为何被训练成遵循系统/用户指令；否则容易把提示当规范或把“系统提示优先”当安全保证。

关联主题：[上下文工程](topic:app.prompt.context)、[结构化输出与约束](topic:app.prompt.structured)、[视觉语言模型](topic:core.mm.vlm)、[多模态与长文档 RAG](topic:app.rag.multimodal) 与 [应用评估与质量门禁](topic:app.product.eval)；后续主题从这些契约继续延伸。

岗位路线上，本主题是 **LLM 应用工程师**（[LLM 应用工程师](path:llm-app)）的起步能力，也是 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）等岗位的先修。

## 学习路线与成果

**路线 A（首次学习）**：按 1→2→3→4→5 顺序写出带验收标准的指令，再做角色消融、示例选择、失败归因与多模态预算。**路线 B（线上诊断）**：从 [提示失效模式与调试](unit:app.prompt.basics.failures) 的归因表判断问题在合同、系统层、示例还是输入通道。**路线 C（多模态产品）**：先读单元 5 的 token 与定位约束，再回单元 1 写坐标与 OCR 校验。

可观察成果：① 改写四要素指令与冲突优先级；② 设计小样本消融并解释区间；③ 建立带归因、复现与压缩优先级的回归集；④ 手算视觉 token 并设计图号、坐标与时间戳；⑤ 识别“提示越长越安全”“角色等于专业知识”“示例可替代检索”“模型会自己说不知道”等反例。

## 研究前沿与开放问题

2024–2026 年进展：**分类与基准化**，[提示报告](source:prompt-report-2024)（综述/预印本，2024）给出提示技术分类，但跨模型效应不稳定；**规范与评测化**，官方文档标准化系统提示、示例与视觉计费（[Anthropic 提示工程](source:anthropic-prompt-engineering)，官方文档，2025；[Anthropic 评测设计](source:anthropic-develop-tests)，官方文档，2025），提示需要版本化与回归；**多模态规范**，视觉语言模型以动态分辨率或分块处理图像，token 随分辨率变化（[Qwen2-VL](source:qwen2vl-2024)，技术报告/预印本，2024；[Gemini 1.5](source:gemini15-2024)，技术报告/预印本，2024），并受 OCR、坐标与幻觉限制；**上下文与统计**，长上下文性能随输入增长下降（[Chroma Context Rot](source:chroma-context-rot)，技术报告，2025），误差棒方法（[Adding Error Bars to Evals](source:errorbars-2024)，预印本，2024）要求比较给出样本量与区间。

开放问题：冲突优先级能否形式化并稳定执行；主观验收如何一致且可抽检；角色与政策叠加如何避免扮演覆盖权限；少样本选择的漂移鲁棒性；多模态分辨率与坐标校验的成本—准确率权衡；提示改动在模型升级后的可移植性。

## 单元阅读顺序与检查方式

1. [指令结构与验收标准](unit:app.prompt.basics.instruction)：把工单回复改写为四要素合同，手算 120 条样本的区间。
2. [角色设定与系统提示](unit:app.prompt.basics.roles)：划分政策、角色、工具与输出规范，检验 200 条配对案例的 4pp 提升。
3. [少样本示例与示例选择](unit:app.prompt.basics.fewshot)：构造 6/1/1 标签示例集，说明顺序波动与检索噪声，手算示例预算。
4. [提示失效模式与调试](unit:app.prompt.basics.failures)：按六类归因失败，建立复现用例，按优先级压缩 3,000 token 提示。
5. [多模态输入的提示与约束](unit:app.prompt.basics.multimodal)：手算 1920×1080 页面的视觉 token，设计图号、坐标、时间戳与 OCR 校验。

检查方式：给定真实任务，能否在 30 分钟内写出可验收指令、声明冲突优先级、设计消融或回归集并说明样本量是否支撑结论？给定截图或 1 小时视频，能否算出预算、选择分辨率/帧采样并写出带证据引用的输出 schema？标准是能独立复算全部算例并说明适用条件与失效边界。

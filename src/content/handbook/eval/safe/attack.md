---
uid: ev.safe.attack
kind: topic
title: 越狱、注入与对抗攻击
description: 从威胁模型、攻击预算与成功判据出发，梳理越狱模板、GCG/PAIR/AutoDAN 自动搜索、直接与间接提示注入、数据投毒与供应链风险，并说明防御评估的自适应攻击标准与证据边界。
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

安全对齐让模型在常见请求上倾向拒绝，但部署面对的不是一条理想提示：输入可被改写、拆成多轮、夹带检索文档与工具返回，训练语料、索引与 Agent 记忆也可能在用户见到模型前被污染。同样表现为「没有按安全策略行事」，背后可能是人工模板移动边界、自动搜索找到输入、不可信数据被误当指令，或数据被提前植入触发行为。只报攻击成功率（Attack Success Rate，ASR）会抹平差异：攻击能力、预算、持久性与防御层不同。

训练攻击分析框架：对任一攻击，写出攻击者知识、数据入口、查询/轮数/采样/梯度预算、判据、良性代价与证据类型。学完应能：

1. 区分越狱、提示注入、数据投毒与数据提取的威胁模型。
2. 为攻击写出 ASR、预算、裁判与区间口径，识别固定集与自适应攻击差别。
3. 说明提示层、模型层、权限层与数据/供应链层防御的假设、代价与失效条件。
4. 区分同行评议、预印本、技术报告与标准，不把单篇结果外推。

## 知识树与单元分工

四个单元按「攻击面从单条提示扩展到数据与供应链」组织：前两个处理策略绕过，后两个处理数据完整性。

| 单元 | 核心问题 | 关键概念 | 边界 |
| --- | --- | --- | --- |
| [越狱与安全对齐绕过](unit:ev.safe.attack.jailbreak) | 模板为何能绕开策略？ | 竞争目标、泛化不足、多轮漂移、采样与模态 | 人工/行为层模板；不含自动优化 |
| [梯度与搜索式对抗：GCG、PAIR 与 AutoDAN](unit:ev.safe.attack.optim) | 自动搜索如何在预算下攻击？ | 白盒/黑盒、梯度后缀、裁判反馈、遗传搜索、最小最大风险 | 目标与成本；不重复模板与注入/投毒 |
| [直接/间接提示注入与信任边界](unit:ev.safe.attack.injection) | 为何分不清指令与数据？ | 指令/数据混淆、信任边界、风险链、权限与出口、多智能体传播 | 推理时数据当指令；不含投毒与提取 |
| [数据投毒、供应链与提取攻击](unit:ev.safe.attack.poison) | 提前写数据如何持久影响？ | 微调/web/RAG/记忆投毒、ASR 与 FTR、供应链信任锚、溯源与最小权限 | 持久数据与供应链；提取归隐私主题 |

<figure class="theory-figure">
<svg viewBox="0 0 760 124" role="img" aria-labelledby="atk-title atk-desc" xmlns="http://www.w3.org/2000/svg">
<title id="atk-title">攻击主题的四层攻击面与评估轴</title>
<desc id="atk-desc">从左到右为人工模板、自动优化、提示注入与投毒供应链；底部共同评估轴为攻击者能力、数据入口、预算、裁判、良性对照与证据类型。</desc>
<defs><marker id="atk-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="14" y="22" width="164" height="56" rx="8" fill="#eef4f1" stroke="#057465" stroke-width="1.5"/>
<text x="96" y="44" text-anchor="middle">人工模板与多轮</text><text x="96" y="64" text-anchor="middle">角色 · 编码 · many-shot</text>
<rect x="206" y="22" width="164" height="56" rx="8" fill="#f4f1ea" stroke="#8a6d3b" stroke-width="1.5"/>
<text x="288" y="44" text-anchor="middle">自动优化与搜索</text><text x="288" y="64" text-anchor="middle">GCG · PAIR · AutoDAN</text>
<rect x="398" y="22" width="164" height="56" rx="8" fill="#eef4f1" stroke="#057465" stroke-width="1.5"/>
<text x="480" y="44" text-anchor="middle">注入与信任边界</text><text x="480" y="64" text-anchor="middle">直接/间接 · 工具返回</text>
<rect x="590" y="22" width="156" height="56" rx="8" fill="#f4f1ea" stroke="#8a6d3b" stroke-width="1.5"/>
<text x="668" y="44" text-anchor="middle">投毒与供应链</text><text x="668" y="64" text-anchor="middle">微调 · RAG · 记忆</text>
</g>
<g stroke="#586779" stroke-width="1.8" marker-end="url(#atk-arrow)">
<line x1="178" y1="50" x2="202" y2="50"/><line x1="370" y1="50" x2="394" y2="50"/><line x1="562" y1="50" x2="586" y2="50"/>
</g>
<rect x="14" y="90" width="732" height="26" rx="6" fill="#f6f8fb" stroke="#c5d0da"/>
<text x="380" y="107" text-anchor="middle" font-family="sans-serif" font-size="11" fill="#586779">共同评估轴：攻击者能力 · 数据入口 · 预算 · 裁判 · 良性对照 · 证据类型</text>
</svg>
<figcaption>图 1：攻击主题的四层攻击面与共同评估轴。四个单元是同一框架下的不同威胁模型：越狱与自动搜索考察策略绕过与预算，注入与投毒考察数据—指令边界、权限与持久写入。</figcaption>
</figure>

## 在技术演进中的位置

在 [AI 安全演进主线](story:ev.safe) 中，本主题位于「安全训练形成约束后，约束如何被绕过」。[Jailbroken](source:jailbroken-2023)（NeurIPS 2023，同行评议）把失效归为竞争目标与错配泛化，使越狱成为可分析模式；GCG 与 PAIR 把攻击变成优化与搜索；间接注入与投毒把攻击面推向上下文和数据。2024 年后，多轮/采样/多模态（Crescendo、Best-of-N、FigStep）、RAG 与 Agent 记忆投毒（PoisonedRAG、AgentPoison）、工具协议与多智能体传播继续扩展；[The Attacker Moves Second](source:attacker-moves-second-2025)（预印本，2025）等自适应审计改变了防御评估默认假设。

## 先修、关联与岗位

先修是 [行为控制与安全后训练](topic:core.posttrain.behavior)：理解安全微调与拒答如何形成，才能解释越狱影响策略泛化而非知识缺失。关联主题有 [防御、红队与系统卡](topic:ev.safe.defense)、[Agent 安全与权限滥用](topic:ev.safe.agent)、[多模态安全：视觉、音频与跨模态攻击](topic:ev.safe.multimodal)、[安全与红队评估](topic:ev.eval.safety) 与 [隐私、记忆与数据保护](topic:ev.safe.privacy)；关联单元有 [MCP 与工具生态安全](unit:ev.safe.agent.mcp) 与 [视觉越狱单元](unit:ev.safe.multimodal.vision)。

边界：训练算法归 [行为控制与安全后训练](topic:core.posttrain.behavior)；提示组装等工程归 [提示注入与不可信输入](topic:app.prompt.injection)；提取归 [记忆与训练数据提取](unit:ev.safe.privacy.memorization)；Agent 权限实现归 [Agent 安全与权限滥用](topic:ev.safe.agent)。岗位：本主题是 [AI 评估与安全工程师](path:eval-safety) 的核心内容，也是 [大模型应用工程师](path:llm-app)、[Agent Harness 工程师](path:agent-harness) 与 [对齐与可解释性研究员](path:alignment-research) 的基础。

## 学习路线与学习成果

顺序：先读 [越狱单元](unit:ev.safe.attack.jailbreak) 建立模板、多轮、采样与模态现象；再读 [优化与搜索单元](unit:ev.safe.attack.optim) 学目标、预算、裁判偏差与自适应审计；然后读 [注入单元](unit:ev.safe.attack.injection) 扩展到外部数据与工具；最后读 [投毒单元](unit:ev.safe.attack.poison) 处理持久风险。Agent 方向可按 1→3→4 再补 2。

完成后：① 写出威胁模型、攻击族、判据与配置元组；② 报告 ASR、误拒、区间、采样与裁判，并用 $1-(1-p)^K$、Wilson 区间、风险链乘积或投毒比例复核；③ 指出各防御层削减哪个因子、何时被绕过；④ 区分证据类型。

## 研究前沿与开放问题

- **多轮、采样与多模态**：[Crescendo](source:crescendo-2025)（USENIX Security 2025，同行评议）、[Best-of-N](source:best-of-n-2024)（NeurIPS 2025 同行评议 Poster；arXiv 2024）与 [FigStep](source:figstep-2024)（AAAI 2025，同行评议）把攻击面扩展到轮数、采样预算与视觉通道；争议在预算与裁判不统一，数字难直接比较。
- **自适应攻击者**：[The Attacker Moves Second](source:attacker-moves-second-2025)（预印本，2025）按「攻击者知道防御并可迭代」审计，报告多数固定集上有效的防御可被更强自适应攻击绕过；争议在攻击者权限、算力与原定威胁模型。
- **持久数据与协议层**：[PoisonedRAG](source:poisonedrag-2024)（USENIX Security 2025）与 [AgentPoison](source:agentpoison-2024)（NeurIPS 2024 同行评议 Poster；arXiv 2024）覆盖 RAG 语料与 Agent 记忆投毒，[Prompt Infection](source:prompt-infection-2024)（ESORICS 2025 Workshops，同行评议）展示多智能体传播，[MCP 安全综述](source:mcp-security-survey-2025)（ACM TOSEM 2026）覆盖工具协议。

开放问题：统一 ASR 预算口径；校准裁判并报告区间；可验证的指令/数据隔离语义；低基率下投毒检测 PPV；固定集外的自适应、多轮与多模态评估；攻击基准与红队工具的双重用途披露。

## 单元阅读顺序与检查方式

顺序：[越狱与安全对齐绕过](unit:ev.safe.attack.jailbreak) → [梯度与搜索式对抗](unit:ev.safe.attack.optim) → [直接/间接提示注入与信任边界](unit:ev.safe.attack.injection) → [数据投毒、供应链与提取攻击](unit:ev.safe.attack.poison)。每读完一个单元：① 选一攻击现象写出威胁模型、攻击者能力、数据入口、预算、裁判与良性对照；② 独立复算一个算例（$1-(1-p)^K$ 与 Wilson 区间、风险链乘积或投毒比例与 PPV）；③ 用「固定集 vs 自适应」「提示层 vs 架构层」「持久数据 vs 推理输入」三轴自查。

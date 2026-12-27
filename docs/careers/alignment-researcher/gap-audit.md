# 对齐与可解释性研究员职业指南 · 知识缺口审计

- 审计日期：2026-12-27
- 审计范围：57 项能力映射的 45 个去重知识主题、原有 214 个单元（补齐后）、2026-12 招聘与研究证据
- 结论：**4 个影响岗位核心能力的知识缺口已回补**；其余 45 个主题均有已发布主题页 + 单元正文，能力映射不少于 2 个主题；全部主题在 `alignment-research` 路径或先修闭包中覆盖。

## 1. 缺口判定标准

1. 岗位核心能力（Anthropic/OpenAI/Redwood/Goodfire/Scale/Perplexity 岗位与 2025–2026 论文反复出现）是否能在现有主题/单元中找到直接支撑；
2. 现有单元是否覆盖 2025–2026 的关键方法/争议，而不是停留在 2023 年 SAE/探针；
3. 是否能支撑“能力—知识—目标—检验—面试题”的闭环，而不仅是背景阅读；
4. 新增内容是否值得作为独立单元，而不是在岗位页重复论文摘要。

## 2. 已回补的 4 个知识单元

| 单元 ID | 标题 | 回补理由（岗位/研究证据） | 归属主题 | 关联能力 | 新增来源 |
| --- | --- | --- | --- | --- | --- |
| `ev.safe.mech.attribution` | 归因图与电路追踪 | Anthropic 2025 Circuit Tracing/On the Biology、OpenAI/Goodfire 岗位要求可扩展机制工具；原 `ev.safe.mech.circuits` 只到传统电路/ROME，未系统覆盖跨层转码器、归因图、替代误差与反事实验证。 | `ev.safe.mech` | ALR-C30、C34、C37、C38、C39 | attribution-graphs-methods-2025、attribution-graphs-biology-2025、open-problems-mech-interp-2025 |
| `ev.safe.mech.diffing` | 跨编码器、模型差分与微调归因 | Crosscoder/模型差分是 2025 安全训练监测、后门与对齐微调审计的关键方法；原单元只在 SAE/电路里一句带过，缺少共享字典、伪影、配对检查点与行为验证。 | `ev.safe.mech` | ALR-C33、C34、C38 | crosscoder-chat-tuning-2025、attribution-graphs-methods-2025、open-problems-mech-interp-2025 |
| `ev.safe.interp.introspection` | 模型内省、自我报告与可验证性 | Anthropic 2025 内省研究让“模型能否报告自身状态”成为独立问题；原 `ev.safe.interp` 与 `core.reasoning.limits` 未覆盖概念注入、校准、PPV、事后合理化与评估感知。 | `ev.safe.interp` | ALR-C26、C38、C47 | introspection-2025、open-problems-mech-interp-2025、deception-probes-2026 |
| `ev.safe.capability.audit` | 自动化行为审计与开放式探测 | Petri（2025）、OpenAI automated auditing/RSI Safety、Scale alignment red-teaming 使审计代理成为新方向；原 `ev.safe.capability` 只覆盖能力/欺骗/沙袋/第三方评估，缺种子/评分偏差、人审 PPV 与复现升级。 | `ev.safe.capability` | ALR-C38、C41、C42、C53 | petri-2025、auditing-hidden-objectives-2025、shade-arena-2025、anti-scheming-training-2025 |

新增 6 条来源（另有 `subliminal-learning-2025` 补入 `ev.safe.alignment.misgeneralization` 与主题来源，用于覆盖隐藏信号传递/窄微调泛化）：
`attribution-graphs-methods-2025`、`attribution-graphs-biology-2025`、`open-problems-mech-interp-2025`、`introspection-2025`、`petri-2025`、`subliminal-learning-2025`。

## 3. 未新增独立单元但已覆盖的主题

| 岗位能力 | 现有主题/单元支撑 | 处理 |
| --- | --- | --- |
| 对齐分层/规范/偏好形式化 | `ev.safe.alignment`、`core.posttrain.theory`、`ev.res.ethics` | 正文已覆盖，岗位页强调规范/经验边界 |
| RLHF/DPO/宪法式 AI/奖励过优化 | `core.posttrain.rlhf/dpo/reward/theory`、`ev.safe.defense.training` | 复用；面试 F02/F03/D01 补充目标—真实价值推导 |
| 弱到强/辩论/IDA/过程监督 | `ev.safe.science`、`core.reasoning.verifier` | 复用；岗位页补测量/误差相关与控制实验 |
| 探针/解释评估/激活修补/转向 | `ev.safe.interp.*`、`ev.res.experiment` | 复用；新增内省单元补 2025 证据 |
| 叠加/SAE/电路/SAE 评估 | `ev.safe.mech.*`、`saebench-2025`、`axbench-2025` | 复用并补 attribution/diffing |
| 欺骗/评估感知/对齐伪装/AI Control | `ev.safe.alignment`、`ev.safe.capability`、`ev.safe.control` | 复用；岗位页与 36 题强化测量/控制评估 |
| 研究设计/统计/复现/伦理/治理 | `ev.res.*`、`ev.safe.governance`、`ev.res.repro` | 复用；岗位页强调预注册、负结果、双重用途 |

## 4. 质量验证

- `node scripts/theory-report.mjs --domain eval --strict`：expected **205 / present 205**，topics **34/34**，units **167/167**（补前 163），issues **0**。
- `node scripts/eval-audit.mjs`：issues **0** / warnings **0**；新增单元长度 min 7,543 / median 14,410。
- `node scripts/check-eval-topic.mjs ev.safe.mech|ev.safe.interp|ev.safe.capability`：0 问题（含 link、公式、表格、代码块、来源）。
- `node scripts/knowledge-report.mjs`：6 领域 / 25 方向 / 228 主题 / **1,052 单元** / **1,672 来源**；errors 0 / warnings 0；路径覆盖 100%。

## 5. 仍需关注的边界

1. 2025–2026 预印本/技术报告的结论（归因图可扩展性、内省可靠性、自动审计效果、控制协议在真实部署的鲁棒性）仍需独立复现；岗位正文与前沿页已标明证据类型。
2. 机制可解释性安全效用的“金标准”尚未形成；本指南不把 SAE/探针/归因图/内省单独写成安全认证，强调因果干预、基率/误报、跨模型复现与安全案例边界。
3. 招聘样本集中于美国前沿机构；中国/欧盟/学术界/监管岗位未纳入 30 条核心样本，已在 `research-log.md` 记录。
4. 指南不提供可运行攻击/规避配方；自动化审计、欺骗实验与控制评估只讨论研究设计、测量与伦理边界。

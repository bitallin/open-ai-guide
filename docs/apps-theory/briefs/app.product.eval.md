# 写作简报 · 应用评估与质量门禁

- 主题 ID：`app.product.eval`
- 所属方向：`app.product` · LLM 应用架构与产品工程
- 主题页文件：`src/content/handbook/apps/product/eval.md`
- 单元目录：`src/content/handbook/apps/product/eval/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：app.product.architecture, app.rag.eval
- 相关主题：ev.eval.judge, ev.eval.theory, app.prompt.optimization, ev.eval.stats
- 方向调研笔记：`docs/apps-theory/research/app.product.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

应用评估把产品目标转成可重复的测试集、指标与发布门禁；结合离线回放、LLM 裁判、人工抽检与在线实验，避免凭感觉式迭代。

## 本模块知识单元（按顺序写独立文件）

### 1. 评测集与任务分布（`app.product.eval.dataset`）
- 文件：`src/content/handbook/apps/product/eval/dataset.md`
- order：1
- 摘要：评测集应从真实流量与失败案例构造，覆盖主要意图、长尾、边界与高风险场景，并持续更新防污染。
- 必须覆盖的要点：
  - 按意图、难度、语言与渠道分层采样，保留真实用户表达与上下文
  - 为每条样本定义输入、期望行为、可接受答案与评分细则
  - 纳入历史失败与对抗样例形成回归集，定期补充新分布
  - 调参集与最终评测集分离，避免过拟合与基准污染
  - 分层采样需考虑样本量与统计功效；评测集需版本化并定期审计污染
- 绑定来源 ID：anthropic-develop-tests、promptfoo-docs、errorbars-2024、arena-2024

### 2. LLM 裁判、规则校验与人工抽检（`app.product.eval.judges`）
- 文件：`src/content/handbook/apps/product/eval/judges.md`
- order：2
- 摘要：评估手段包括确定性规则、模型裁判与人工评审；LLM 裁判可扩展规模，但需校准偏置与一致性。
- 必须覆盖的要点：
  - 能用程序判定的格式、检索命中与工具调用优先用规则
  - LLM 裁判需明确 rubric、参考证据与评分档位，并校准位置偏置
  - 人工抽检用于建立金标与监控裁判漂移，报告一致性系数
  - 对主观体验质量采用成对比较胜率而非绝对分
  - LLM 裁判存在位置、冗长、自我偏好与对自家输出的识别偏差；可用开源裁判模型（Prometheus 2）、多裁判与人工抽检校准
- 绑定来源 ID：mtbench-2023、anthropic-develop-tests、llm-judge-survey-2024、prometheus-2-2024、self-preference-2024、psychometric-judge-2026、se-judge-2025

### 3. CI 门禁与发布流程（`app.product.eval.gates`）
- 文件：`src/content/handbook/apps/product/eval/gates.md`
- order：3
- 摘要：质量门禁把评测结果与阈值绑定到发布流程，任何提示、模型、索引或代码变更都需通过回归测试。
- 必须覆盖的要点：
  - 为关键指标设置阈值与最大退化容忍，并区分阻断项与告警项
  - 在预发环境回放固定集合并比对基线，记录差异与统计显著性
  - 模型升级、提示变更与索引重建都触发门禁，支持一键回滚
  - 门禁需控制运行成本与时长，采用分层抽样和并行评测
  - 门禁阈值需考虑抽样方差与置信区间，避免把噪声当回归；可用 Inspect/promptfoo 组织评测与回放
- 绑定来源 ID：promptfoo-docs、anthropic-develop-tests、errorbars-2024、inspect-docs

### 4. 在线实验与用户反馈闭环（`app.product.eval.online`）
- 文件：`src/content/handbook/apps/product/eval/online.md`
- order：4
- 摘要：离线指标需与在线行为对齐；通过 A/B、金丝雀、任务成功率与用户反馈持续验证真实价值。
- 必须覆盖的要点：
  - 小流量金丝雀先观察错误率、延迟与成本，再逐步放量
  - 在线指标包括任务完成、追问率、采纳率、投诉与人工接管率
  - 建立失败案例回流通道，把线上问题转成离线回归集
  - 防止指标博弈：质量、成本与延迟需联合设约束
  - 在线实验（金丝雀/A-B）与用户反馈应回流离线集；质量、成本与延迟需联合约束，防指标博弈
- 绑定来源 ID：promptfoo-docs、anthropic-develop-tests、arena-2024、errorbars-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `anthropic-develop-tests` · docs · 2025 · Create strong empirical evaluations — Anthropic；官方文档；评测设计与 LLM 裁判 https://docs.anthropic.com/en/docs/test-and-evaluate/develop-tests
- `mtbench-2023` · paper · 2023 · Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena — Lianmin Zheng et al.；同行评议；LLM-as-a-Judge 与 MT-Bench https://arxiv.org/abs/2306.05685
- `promptfoo-docs` · docs · 2025 · Promptfoo documentation — Promptfoo；官方文档；提示评测、红队与 CI 集成 https://www.promptfoo.dev/
- `llm-judge-survey-2024` · survey · 2024 · A Survey on LLM-as-a-Judge — Jiawei Gu, Xuhui Jiang, Zhichao Shi et al.；arXiv 2024 预印本；另有同行评议期刊版 The Innovation 2026，DOI:10.1016/j.xinn.2025.101253 https://arxiv.org/abs/2411.15594v6
- `prometheus-2-2024` · paper · 2024 · Prometheus 2: An Open Source Language Model Specialized in Evaluating Other Language Models — Seungone Kim, Juyoung Suk, Shayne Longpre et al.；同行评议（EMNLP 2024）；开源可评估多类模型的语言模型裁判 https://arxiv.org/abs/2405.01535v2
- `errorbars-2024` · paper · 2024 · Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations — Evan Miller；预印本；评估误差棒与统计方法 https://arxiv.org/abs/2411.00640
- `inspect-docs` · docs · 2024 · Inspect: Framework for Large Language Model Evaluations — UK AI Security Institute；官方文档/开源框架；任务、求解器与评分器抽象 https://inspect.aisi.org.uk/
- `arena-2024` · paper · 2024 · Chatbot Arena: An Open Platform for Evaluating LLMs by Human Preference — Wei-Lin Chiang et al.；同行评议；Chatbot Arena 人类偏好评测 https://arxiv.org/abs/2403.04132
- `self-preference-2024` · paper · 2024 · LLM Evaluators Recognize and Favor Their Own Generations — Arjun Panickssery et al.；同行评议；评估者自我偏好 https://arxiv.org/abs/2404.13076
- `psychometric-judge-2026` · paper · 2026 · Evaluating LLM-as-a-Judge Beyond Score Alignment: A Psychometric Analysis of Residual Judging Difficulty — Longwei Cong et al.；同行评议（2026）；裁判难例心理测量分析 https://arxiv.org/abs/2610.02877
- `se-judge-2025` · paper · 2025 · Can LLMs Replace Human Evaluators? An Empirical Study of LLM-as-a-Judge in Software Engineering — Ruiqi Wang et al.；同行评议；软件工程中的 LLM-as-a-Judge 实证 https://arxiv.org/abs/2502.06193

单元绑定来源：
- `anthropic-develop-tests` · docs · 2025 · Create strong empirical evaluations — Anthropic；官方文档；评测设计与 LLM 裁判 https://docs.anthropic.com/en/docs/test-and-evaluate/develop-tests
- `arena-2024` · paper · 2024 · Chatbot Arena: An Open Platform for Evaluating LLMs by Human Preference — Wei-Lin Chiang et al.；同行评议；Chatbot Arena 人类偏好评测 https://arxiv.org/abs/2403.04132
- `errorbars-2024` · paper · 2024 · Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations — Evan Miller；预印本；评估误差棒与统计方法 https://arxiv.org/abs/2411.00640
- `inspect-docs` · docs · 2024 · Inspect: Framework for Large Language Model Evaluations — UK AI Security Institute；官方文档/开源框架；任务、求解器与评分器抽象 https://inspect.aisi.org.uk/
- `llm-judge-survey-2024` · survey · 2024 · A Survey on LLM-as-a-Judge — Jiawei Gu, Xuhui Jiang, Zhichao Shi et al.；arXiv 2024 预印本；另有同行评议期刊版 The Innovation 2026，DOI:10.1016/j.xinn.2025.101253 https://arxiv.org/abs/2411.15594v6
- `mtbench-2023` · paper · 2023 · Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena — Lianmin Zheng et al.；同行评议；LLM-as-a-Judge 与 MT-Bench https://arxiv.org/abs/2306.05685
- `prometheus-2-2024` · paper · 2024 · Prometheus 2: An Open Source Language Model Specialized in Evaluating Other Language Models — Seungone Kim, Juyoung Suk, Shayne Longpre et al.；同行评议（EMNLP 2024）；开源可评估多类模型的语言模型裁判 https://arxiv.org/abs/2405.01535v2
- `promptfoo-docs` · docs · 2025 · Promptfoo documentation — Promptfoo；官方文档；提示评测、红队与 CI 集成 https://www.promptfoo.dev/
- `psychometric-judge-2026` · paper · 2026 · Evaluating LLM-as-a-Judge Beyond Score Alignment: A Psychometric Analysis of Residual Judging Difficulty — Longwei Cong et al.；同行评议（2026）；裁判难例心理测量分析 https://arxiv.org/abs/2610.02877
- `se-judge-2025` · paper · 2025 · Can LLMs Replace Human Evaluators? An Empirical Study of LLM-as-a-Judge in Software Engineering — Ruiqi Wang et al.；同行评议；软件工程中的 LLM-as-a-Judge 实证 https://arxiv.org/abs/2502.06193
- `self-preference-2024` · paper · 2024 · LLM Evaluators Recognize and Favor Their Own Generations — Arjun Panickssery et al.；同行评议；评估者自我偏好 https://arxiv.org/abs/2404.13076

## 技术演进上下文

- 阶段「理论基础」：应用工程需理解 token 计费、速率限制、流式协议、重试语义与幂等，并借用分层架构、缓存、路由与评估理论，把概率性模型能力纳入可控的服务系统。（局限：模型行为随机且存在版本漂移，传统确定性测试与固定 SLA 难以直接套用。）
- 阶段「核心瓶颈」：流量上升后暴露质量-成本-延迟三角：大模型昂贵、长上下文慢、单模型故障影响全局；记忆膨胀带来隐私与一致性问题，缺少发布门禁使回归频发。（局限：路由与缓存可能带来误判和陈旧答案，评测集与线上分布脱节。）
- 阶段「技术突破」：模型路由与级联、提示缓存、语义缓存和降级策略显著降本；RAG 与结构化输出提升可控性；LLM 裁判与在线实验让评估规模化，护栏与审计支撑上线。（局限：多模型多缓存组合复杂度高，裁判偏置与隐私风险需持续校准，安全仍依赖纵深防御。）
- 阶段「当前主流」：主流实践采用分层架构：统一模型网关、路由与回退、分层缓存、带权限的记忆与检索、离线与在线评测门禁、隐私与内容护栏，以及监控和成本归因。（局限：长尾失败与模型升级回归仍存在，跨供应商兼容与成本预测困难，用户信任依赖透明与可控。）
- 阶段「前沿探索」：前沿探索自适应路由与级联、端到端可观测与自动根因分析、用户可控记忆与遗忘、语义缓存一致性与面向代理的权限审批架构；评测走向影子回放与持续学习。 2024–2026 年 LLM-as-Judge 校准、动态模型路由综述、提示缓存侧信道审计、Mem0/A-MEM 记忆与 OpenTelemetry GenAI 可观测性，把应用工程推向评测统计化与运行可审计。（局限：自适应系统难以验证，记忆删除与缓存失效的传播尚无统一标准，监管要求持续演化。）
- 阶段「开放问题」：该领域仍待回答：路由、缓存与级联能在质量约束下把单位任务成本降低多少；LLM 裁判与在线指标的相关系数需达到多少才足以作为发布门禁；用户可控记忆的删除能否在缓存与多端会话中保持一致；以及语义缓存如何兼顾命中率与多租户隐私。 仍需回答：路由/缓存/级联在质量约束下能降低多少单位成本、裁判与在线指标的相关系数达到多少才可作门禁、记忆删除与缓存隔离如何在多端一致，以及开源与商业栈之间的语义与成本可比性。（局限：这些问题需要跨租户的真实流量与长期实验，离线评测无法完全代表线上收益与风险。）

## 岗位路径出现位置

- LLM 应用工程师（`llm-app`）：核心阶段 · 应用架构与交付
- Agent 应用工程师（`agent-app`）：核心阶段 · 评估、交付与产品化

## 写作要求

严格遵循 `docs/apps-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain apps` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

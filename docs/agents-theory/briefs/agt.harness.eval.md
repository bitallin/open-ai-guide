# 写作简报 · Harness 评估与可观测性

- 主题 ID：`agt.harness.eval`
- 所属方向：`agt.harness` · Agent Harness
- 主题页文件：`src/content/handbook/agents/harness/eval.md`
- 单元目录：`src/content/handbook/agents/harness/eval/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.harness.loop, agt.harness.verification
- 相关主题：ev.eval.agent, ev.eval.judge, agt.infra.observability
- 方向调研笔记：`docs/agents-theory/research/agt.harness.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

Harness 评估关注任务终态成功率、可靠性与成本，而非单轮回答质量；本主题覆盖轨迹与 trace、终态断言、回归套件、τ-bench 式可靠性指标、长期任务时域与可观测性基础设施。

## 本模块知识单元（按顺序写独立文件）

### 1. 终态成功率与任务基准（`agt.harness.eval.terminal-success`）
- 文件：`src/content/handbook/agents/harness/eval/terminal-success.md`
- order：1
- 摘要：Agent 评估以最终状态是否满足任务目标为主指标，配合任务环境与判定器；GAIA、τ-bench、SWE-bench、WebArena 分别覆盖通用助理、业务工具对话、代码与网页。
- 必须覆盖的要点：
  - 终态断言或判定器定义成功，而非模型自评
  - GAIA 强调真实世界多步问题与难度分层
  - τ-bench 让模拟用户交互，检查最终数据库状态
  - 跨基准汇总时注意领域、工具与预算不可比
  - 2025–2026 基准：τ²-bench 双控制、HAL 统一评测、TheAgentCompany、METR 时域与 SWE-bench Pro
- 绑定来源 ID：gaia-2023、taubench-2024、tau2-bench-2025、hal-2025、theagentcompany-paper、metr-horizon-2025

### 2. 可靠性与跨尝试一致性（`agt.harness.eval.reliability`）
- 文件：`src/content/handbook/agents/harness/eval/reliability.md`
- order：2
- 摘要：除平均成功率外，还需衡量同一任务的多次尝试一致性、最坏情况与失败模式；高均值可能掩盖不稳定。
- 必须覆盖的要点：
  - pass^k 要求 k 次尝试全部成功，衡量一致性而非峰值
  - 报告均值、方差、最坏任务与失败样本分布
  - 长任务时域扩展时成功率快速衰减
  - 区分模型能力与 harness 稳定性：同模型换 harness 差异显著
  - 同模型换 harness 排名会变化；报告预算归一化、pass^k 与置信区间
- 绑定来源 ID：taubench-2024、metr-horizon-2025、harness-leaderboard-audit-2026、hal-2025、agents-matter-2024

### 3. 轨迹评估与错误定位（`agt.harness.eval.trajectory`）
- 文件：`src/content/handbook/agents/harness/eval/trajectory.md`
- order：3
- 摘要：轨迹记录每一步思考、工具调用、观测与状态变化；分析轨迹可定位错误来源、评估过程质量并构建训练数据，TRAIL 等尝试系统化标注错误。
- 必须覆盖的要点：
  - trace 包含输入、模型输出、工具调用、耗时与状态的关联
  - 过程指标：步数、工具错误率、重试次数与无效循环
  - TRAIL 基于 trace 做推理与工具使用错误定位
  - 轨迹可用于 SFT 或 RL 数据，但需去重与质量控制
- 绑定来源 ID：trail-2025

### 4. 成本、追踪与可观测性（`agt.harness.eval.cost-observability`）
- 文件：`src/content/handbook/agents/harness/eval/cost-observability.md`
- order：4
- 摘要：生产 harness 需观测延迟、token 与金额、工具成功率、审批与失败；OpenTelemetry GenAI 语义约定、LangSmith 等提供 trace/span 级遥测与回放。
- 必须覆盖的要点：
  - 按任务统计 token、工具调用、墙钟时间与费用
  - span 模型：模型调用、工具执行、子代理与审批各成节点
  - 采样、脱敏与长轨迹存储，支持离线回归与告警
  - 成本与成功率并列报告，避免更贵即更好的误导
  - 成本与成功率并列报告；HAL 的成本预算报告与 Langfuse 等 trace 工具
- 绑定来源 ID：otel-genai、langsmith-observability、hal-2025、langfuse-docs、agents-matter-2024

### 5. 离线回归与持续评估（`agt.harness.eval.regression`）
- 文件：`src/content/handbook/agents/harness/eval/regression.md`
- order：5
- 摘要：把真实失败样本固化为回归用例，每次修改提示、工具或 harness 后重跑，防止能力回退；结合 Inspect 等框架做可复现评测与人工审阅。
- 必须覆盖的要点：
  - 回放套件：固定环境快照、工具 mock 或录制响应
  - 回归门禁：终态成功率、关键子任务与安全策略不退化
  - 线上抽样与离线评测互补，关注分布漂移
  - Inspect 等框架提供任务、求解器与评分器抽象
  - 用 SWE-rebench 等持续更新基准做去污染回归，定期重跑防止数据泄漏导致虚高
- 绑定来源 ID：inspect-docs、agent-as-judge、swe-rebench-2025、hal-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `taubench-2024` · paper · 2024 · $τ$-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains — Shunyu Yao et al.；预印本；τ-bench 工具-用户交互基准 https://arxiv.org/abs/2406.12045
- `gaia-2023` · paper · 2023 · GAIA: a benchmark for General AI Assistants — Grégoire Mialon et al.；同行评议（ICLR 2024）；真实世界多步问答基准 https://arxiv.org/abs/2311.12983
- `otel-genai` · standard · 2025 · Semantic Conventions for Generative AI Systems (GenAI) — OpenTelemetry；开放标准；模型/工具调用的 trace 与指标语义约定 https://opentelemetry.io/docs/specs/semconv/gen-ai/
- `tau2-bench-2025` · paper · 2025 · $τ^2$-Bench: Evaluating Conversational Agents in a Dual-Control Environment — Victor Barres, Honghua Dong, Soham Ray et al.；预印本/基准；双控制环境下的对话 Agent 评测 https://arxiv.org/abs/2506.07982v2
- `hal-2025` · paper · 2025 · Holistic Agent Leaderboard: The Missing Infrastructure for AI Agent Evaluation — Sayash Kapoor, Benedikt Stroebl, Peter Kirgis et al.；预印本/评测基础设施；Agent 评测的统一排行榜与缺失基础设施 https://arxiv.org/abs/2510.11977v1
- `theagentcompany-paper` · paper · 2024 · TheAgentCompany: Benchmarking LLM Agents on Consequential Real World Tasks — Frank F. Xu, Yufan Song, Boxuan Li et al.；预印本；模拟真实职场软件任务的基准 https://arxiv.org/abs/2412.14161
- `metr-horizon-2025` · paper · 2025 · Measuring AI Ability to Complete Long Software Tasks — Thomas Kwa et al.；预印本；任务时域与长任务成功率 https://arxiv.org/abs/2503.14499
- `harness-leaderboard-audit-2026` · paper · 2026 · Can Coding-Agent Leaderboards Tell Whether a Harness Advantage Is Model-Specific? An Audit of Terminal-Bench and SWE-bench — Yuanyuan Tan, Yingxin Jia, Youwen Zhu et al.；预印本/审计；审计 Terminal-Bench 与 SWE-bench 中 harness 优势是否 model-specific https://arxiv.org/abs/2612.00693v1

单元绑定来源：
- `agent-as-judge` · paper · 2024 · Agent-as-a-Judge: Evaluate Agents with Agents — Mingchen Zhuge, Changsheng Zhao, Dylan Ashley et al.；预印本；用智能体检查中间步骤与最终产物 https://arxiv.org/abs/2410.10934
- `agents-matter-2024` · paper · 2024 · AI Agents That Matter — Sayash Kapoor et al.；预印本；Agent 评估的成本、可复现性与可靠性 https://arxiv.org/abs/2407.01502
- `gaia-2023` · paper · 2023 · GAIA: a benchmark for General AI Assistants — Grégoire Mialon et al.；同行评议（ICLR 2024）；真实世界多步问答基准 https://arxiv.org/abs/2311.12983
- `hal-2025` · paper · 2025 · Holistic Agent Leaderboard: The Missing Infrastructure for AI Agent Evaluation — Sayash Kapoor, Benedikt Stroebl, Peter Kirgis et al.；预印本/评测基础设施；Agent 评测的统一排行榜与缺失基础设施 https://arxiv.org/abs/2510.11977v1
- `harness-leaderboard-audit-2026` · paper · 2026 · Can Coding-Agent Leaderboards Tell Whether a Harness Advantage Is Model-Specific? An Audit of Terminal-Bench and SWE-bench — Yuanyuan Tan, Yingxin Jia, Youwen Zhu et al.；预印本/审计；审计 Terminal-Bench 与 SWE-bench 中 harness 优势是否 model-specific https://arxiv.org/abs/2612.00693v1
- `inspect-docs` · docs · 2024 · Inspect: Framework for Large Language Model Evaluations — UK AI Security Institute；官方文档/开源框架；任务、求解器与评分器抽象 https://inspect.aisi.org.uk/
- `langfuse-docs` · docs · 2025 · Langfuse Documentation: LLM Observability and Tracing — Langfuse；官方文档；LLM 追踪、提示管理与评估 https://langfuse.com/docs
- `langsmith-observability` · docs · 2024 · LangSmith Observability — LangChain；官方文档；trace、评估与监控 https://docs.langchain.com/langsmith/observability
- `metr-horizon-2025` · paper · 2025 · Measuring AI Ability to Complete Long Software Tasks — Thomas Kwa et al.；预印本；任务时域与长任务成功率 https://arxiv.org/abs/2503.14499
- `otel-genai` · standard · 2025 · Semantic Conventions for Generative AI Systems (GenAI) — OpenTelemetry；开放标准；模型/工具调用的 trace 与指标语义约定 https://opentelemetry.io/docs/specs/semconv/gen-ai/
- `swe-rebench-2025` · paper · 2025 · SWE-rebench: An Automated Pipeline for Task Collection and Decontaminated Evaluation of Software Engineering Agents — Ibragim Badertdinov, Alexander Golubev, Maksim Nekrashevich et al.；同行评议（NeurIPS 2025）；自动采集与去污染的 SWE 评测管线 https://arxiv.org/abs/2505.20411v2
- `tau2-bench-2025` · paper · 2025 · $τ^2$-Bench: Evaluating Conversational Agents in a Dual-Control Environment — Victor Barres, Honghua Dong, Soham Ray et al.；预印本/基准；双控制环境下的对话 Agent 评测 https://arxiv.org/abs/2506.07982v2
- `taubench-2024` · paper · 2024 · $τ$-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains — Shunyu Yao et al.；预印本；τ-bench 工具-用户交互基准 https://arxiv.org/abs/2406.12045
- `theagentcompany-paper` · paper · 2024 · TheAgentCompany: Benchmarking LLM Agents on Consequential Real World Tasks — Frank F. Xu, Yufan Song, Boxuan Li et al.；预印本；模拟真实职场软件任务的基准 https://arxiv.org/abs/2412.14161
- `trail-2025` · paper · 2025 · TRAIL: Trace Reasoning and Agentic Issue Localization — Darshan Deshpande et al.；预印本；Agent 轨迹错误分类与定位基准 https://arxiv.org/abs/2505.08638

## 技术演进上下文

- 阶段「当前主流」：当前主流 harness 组合事件循环或状态机、按需工具目录、上下文压缩与工件、权限审批、检查点与验证器；Coding Agent 在 SWE-bench 等任务上成为代表性落地形态。（局限：评测仍集中于终态成功率，可靠性、成本与长任务一致性覆盖不足。）
- 阶段「前沿探索」：前沿包括代码模式工具调用与 MCP 网关、自动合成与演化 harness、协议化互操作（MCP、A2A、Skills）、轨迹级评估与错误定位（TRAIL），以及带故障注入的恢复测试。（局限：新协议与自动 harness 带来新的供应链、权限与可观测性挑战。）
- 阶段「开放问题」：开放问题包括：如何在不可信输入与工具生态中保证权限最小化与可验证边界；如何以可接受成本提供长任务级持久化与幂等；以及如何衡量 harness 对模型能力的增益与稳定性。（局限：缺少跨实现的标准化基准、预算归一化方法与形式化保证。）

## 岗位路径出现位置

- Agent 应用工程师（`agent-app`）：核心阶段 · 评估、交付与产品化
- Agent Harness 工程师（`agent-harness`）：核心阶段 · 评估、可观测与失效分析

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

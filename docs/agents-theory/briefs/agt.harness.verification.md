# 写作简报 · 验证器、测试与反馈

- 主题 ID：`agt.harness.verification`
- 所属方向：`agt.harness` · Agent Harness
- 主题页文件：`src/content/handbook/agents/harness/verification.md`
- 单元目录：`src/content/handbook/agents/harness/verification/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.harness.loop
- 相关主题：core.reasoning.verifier, ev.eval.agent, agt.found.reflection
- 方向调研笔记：`docs/agents-theory/research/agt.harness.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

验证把模型输出与真实任务目标对齐：涵盖单元测试、终态检查、过程奖励、critic 评审与工具执行结果，形成可追踪的反馈闭环以驱动重试或终止。

## 本模块知识单元（按顺序写独立文件）

### 1. 单元测试与可执行检查（`agt.harness.verification.tests`）
- 文件：`src/content/handbook/agents/harness/verification/tests.md`
- order：1
- 摘要：可执行测试是最强的客观验证：代码跑测试与构建、SQL 查询校验行数、网页任务检查 DOM 或数据库终态，而非依赖模型自述成功。
- 必须覆盖的要点：
  - 测试即 oracle：退出码、断言与覆盖率提供确定反馈
  - 代码 Agent 循环：改代码、跑测试、读失败、再修改
  - 测试需防作弊：隔离测试文件、检测硬编码与跳过断言
  - SWE-bench 以仓库真实测试判定补丁是否解决 issue
  - 2025–2026 基准（SWE-bench Pro、SWE-rebench、SWE-Lancer、SWE-Gym）推进去污染评测与可执行训练环境
- 绑定来源 ID：swe-bench-2023、swe-bench-pro-2025、swe-rebench-2025、swe-lancer-2025、swe-gym-2025

### 2. 终态检查与验收条件（`agt.harness.verification.terminal`）
- 文件：`src/content/handbook/agents/harness/verification/terminal.md`
- order：2
- 摘要：任务开始前把目标转为可检查的终态条件（文件存在、接口返回、数据库状态、指标阈值），结束时逐项核对，避免看起来完成。
- 必须覆盖的要点：
  - 把自然语言目标改写为可验证的验收条件
  - 终态检查可自动化，也可部分交给人判断
  - 区分过程正确与结果正确，结果导向验收更抗模型自述
  - 在 harness 层独立执行检查，不让模型自报完成
  - 结果导向验收与长任务终态断言；深度研究报告的引用与主张核验见深度研究主题
- 绑定来源 ID：swe-bench-2023、anthropic-long-harness、swe-bench-pro-2025、deepresearch-bench-2025

### 3. Critic、过程奖励与 LLM 评审（`agt.harness.verification.critic`）
- 文件：`src/content/handbook/agents/harness/verification/critic.md`
- order：3
- 摘要：当缺少可执行测试时，可用批评模型、过程奖励模型或 LLM-as-Judge 对中间步骤与最终产物评分；需关注其偏差、可操纵性与校准。
- 必须覆盖的要点：
  - 过程奖励模型对推理步骤打分，优于只看最终结果
  - Critic 类模型可发现代码中的细微 bug，但仍有漏报
  - LLM 评审存在位置、冗长与自我偏好偏差，需盲评与校准
  - 把评审信号用于选择或重试，而非当作绝对真值
  - LLM critic、过程奖励与 Agent-as-a-Judge 的 2024+ 证据；注意评审偏差与可操纵性
- 绑定来源 ID：lets-verify-2023、criticgpt-2024、agent-as-judge

### 4. 反馈闭环与重试策略（`agt.harness.verification.feedback-loop`）
- 文件：`src/content/handbook/agents/harness/verification/feedback-loop.md`
- order：4
- 摘要：验证结果需结构化为可操作的错误信息回填给模型，并驱动有限次重试、改写或升级；每次尝试应记录原因与差异，避免原地打转。
- 必须覆盖的要点：
  - 错误信息包含失败位置、期望与实际、可能修复方向
  - 限制重试次数并对相同失败去重，触发换策略或求助
  - 验证通过的产物版本化，失败尝试保留用于反思
  - Self-Refine 与 Reflexion 把反馈迭代内建为控制循环
  - 无外部反馈时自纠可能无效；反馈须锚定测试、检索或验证器
- 绑定来源 ID：self-refine-2023、reflexion-2023、agents-matter-2024、swe-gym-2025、search-r1-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `swe-bench-2023` · paper · 2023 · SWE-bench: Can Language Models Resolve Real-World GitHub Issues? — Carlos E. Jimenez et al.；同行评议（ICLR 2024）；真实仓库 issue 修复基准 https://arxiv.org/abs/2310.06770
- `self-refine-2023` · paper · 2023 · Self-Refine: Iterative Refinement with Self-Feedback — Madaan et al.；同行评议；生成-批评-修改循环 https://arxiv.org/abs/2303.17651
- `lets-verify-2023` · paper · 2023 · Let's Verify Step by Step — Hunter Lightman et al.；同行评议（ICLR 2024）；过程监督与过程奖励模型 https://arxiv.org/abs/2305.20050
- `swe-bench-pro-2025` · paper · 2025 · SWE-Bench Pro: Can AI Agents Solve Long-Horizon Software Engineering Tasks? — Xiang Deng, Jeff Da, Edwin Pan et al.；预印本/基准；企业级长程软件工程任务 https://arxiv.org/abs/2509.16941v2
- `swe-rebench-2025` · paper · 2025 · SWE-rebench: An Automated Pipeline for Task Collection and Decontaminated Evaluation of Software Engineering Agents — Ibragim Badertdinov, Alexander Golubev, Maksim Nekrashevich et al.；同行评议（NeurIPS 2025）；自动采集与去污染的 SWE 评测管线 https://arxiv.org/abs/2505.20411v2
- `swe-lancer-2025` · paper · 2025 · SWE-Lancer: Can Frontier LLMs Earn $1 Million from Real-World Freelance Software Engineering? — Samuel Miserendino, Michele Wang, Tejal Patwardhan et al.；预印本/基准；真实自由职业软件任务与报酬 https://arxiv.org/abs/2502.12115v4
- `swe-gym-2025` · paper · 2025 · Training Software Engineering Agents and Verifiers with SWE-Gym — Jiayi Pan, Xingyao Wang, Graham Neubig et al.；同行评议（ICML 2025；arXiv 2024）；真实仓库可执行训练环境与验证器 https://arxiv.org/abs/2412.21139v2
- `criticgpt-2024` · paper · 2024 · LLM Critics Help Catch LLM Bugs — Nat McAleese et al.；预印本；LLM Critic 发现代码缺陷 https://arxiv.org/abs/2407.00215

单元绑定来源：
- `agent-as-judge` · paper · 2024 · Agent-as-a-Judge: Evaluate Agents with Agents — Mingchen Zhuge, Changsheng Zhao, Dylan Ashley et al.；预印本；用智能体检查中间步骤与最终产物 https://arxiv.org/abs/2410.10934
- `agents-matter-2024` · paper · 2024 · AI Agents That Matter — Sayash Kapoor et al.；预印本；Agent 评估的成本、可复现性与可靠性 https://arxiv.org/abs/2407.01502
- `anthropic-long-harness` · blog · 2025 · Effective harnesses for long-running agents — Anthropic；工程博客（一手）；长任务 harness、上下文交接与终态验证 https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents
- `criticgpt-2024` · paper · 2024 · LLM Critics Help Catch LLM Bugs — Nat McAleese et al.；预印本；LLM Critic 发现代码缺陷 https://arxiv.org/abs/2407.00215
- `deepresearch-bench-2025` · paper · 2025 · DeepResearch Bench: A Comprehensive Benchmark for Deep Research Agents — Mingxuan Du, Benfeng Xu, Chiwei Zhu et al.；预印本/基准；面向深度研究 Agent 的多步检索、综合与引用丰富报告评估 https://arxiv.org/abs/2506.11763v1
- `lets-verify-2023` · paper · 2023 · Let's Verify Step by Step — Hunter Lightman et al.；同行评议（ICLR 2024）；过程监督与过程奖励模型 https://arxiv.org/abs/2305.20050
- `reflexion-2023` · paper · 2023 · Reflexion: Language Agents with Verbal Reinforcement Learning — Shinn et al.；同行评议；语言化反思记忆 https://arxiv.org/abs/2303.11366
- `search-r1-2025` · paper · 2025 · Search-R1: Training LLMs to Reason and Leverage Search Engines with Reinforcement Learning — Jin et al.；同行评议（COLM 2025）；RL 训练搜索交互策略 https://arxiv.org/abs/2503.09516
- `self-refine-2023` · paper · 2023 · Self-Refine: Iterative Refinement with Self-Feedback — Madaan et al.；同行评议；生成-批评-修改循环 https://arxiv.org/abs/2303.17651
- `swe-bench-2023` · paper · 2023 · SWE-bench: Can Language Models Resolve Real-World GitHub Issues? — Carlos E. Jimenez et al.；同行评议（ICLR 2024）；真实仓库 issue 修复基准 https://arxiv.org/abs/2310.06770
- `swe-bench-pro-2025` · paper · 2025 · SWE-Bench Pro: Can AI Agents Solve Long-Horizon Software Engineering Tasks? — Xiang Deng, Jeff Da, Edwin Pan et al.；预印本/基准；企业级长程软件工程任务 https://arxiv.org/abs/2509.16941v2
- `swe-gym-2025` · paper · 2025 · Training Software Engineering Agents and Verifiers with SWE-Gym — Jiayi Pan, Xingyao Wang, Graham Neubig et al.；同行评议（ICML 2025；arXiv 2024）；真实仓库可执行训练环境与验证器 https://arxiv.org/abs/2412.21139v2
- `swe-lancer-2025` · paper · 2025 · SWE-Lancer: Can Frontier LLMs Earn $1 Million from Real-World Freelance Software Engineering? — Samuel Miserendino, Michele Wang, Tejal Patwardhan et al.；预印本/基准；真实自由职业软件任务与报酬 https://arxiv.org/abs/2502.12115v4
- `swe-rebench-2025` · paper · 2025 · SWE-rebench: An Automated Pipeline for Task Collection and Decontaminated Evaluation of Software Engineering Agents — Ibragim Badertdinov, Alexander Golubev, Maksim Nekrashevich et al.；同行评议（NeurIPS 2025）；自动采集与去污染的 SWE 评测管线 https://arxiv.org/abs/2505.20411v2

## 技术演进上下文

- 阶段「技术突破」：Anthropic 归纳 workflow 与自主 Agent 的边界及多种编排模式，提出长任务 harness 的上下文重置、工具接口与终态验证；Claude Agent SDK 与 OpenAI Agents SDK 把这些机制产品化。（局限：模式仍依赖人工设计，跨任务泛化与成本控制未解。）

## 岗位路径出现位置

- Agent 应用工程师（`agent-app`）：先修知识
- Agent Harness 工程师（`agent-harness`）：核心阶段 · 上下文、权限与验证恢复
- 具身智能算法工程师（`embodied`）：进阶 · 世界模型与搜索

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

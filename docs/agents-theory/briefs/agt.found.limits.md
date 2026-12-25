# 写作简报 · 失败模式、可靠性与理论边界

- 主题 ID：`agt.found.limits`
- 所属方向：`agt.found` · Agent 基础、推理、规划与决策
- 主题页文件：`src/content/handbook/agents/found/limits.md`
- 单元目录：`src/content/handbook/agents/found/limits/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.found.reasoning, agt.found.llm
- 相关主题：ev.eval.agent, ev.res.method
- 方向调研笔记：`docs/agents-theory/research/agt.found.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

长程 Agent 的可靠性受错误累积、循环、目标漂移、工具误用、上下文退化与评估困难等限制；本主题梳理典型失败模式、实证证据、理论边界与缓解方向。

## 本模块知识单元（按顺序写独立文件）

### 1. 错误累积与级联失败（`agt.found.limits.error-compound`）
- 文件：`src/content/handbook/agents/found/limits/error-compound.md`
- order：1
- 摘要：多步任务中单步错误会沿轨迹传播并被后续推理当作事实；即便单步成功率高，步骤一多整体成功率也指数下降，这是长程 Agent 的核心可靠性瓶颈。
- 必须覆盖的要点：
  - 成功率随步数近似乘积衰减，单步略低于 1 时整体迅速趋零
  - 错误级联：错误观测或工具结果写入上下文并影响后续决策
  - MAST 将多 Agent 失败归因为规格、协调与验证三类问题
  - 缓解：检查点、验证器、回滚与最大步数预算
  - 工具失败下的动态重规划与异常恢复基准；错误恢复率本身需要评测
- 绑定来源 ID：why-multi-fail、metr-horizon-2025、replan-benchmark-2026、plan-and-act-2025

### 2. 循环、目标漂移与投机（`agt.found.limits.loops-drift`）
- 文件：`src/content/handbook/agents/found/limits/loops-drift.md`
- order：2
- 摘要：Agent 可能重复调用同一工具、在验证循环中耗尽预算，或逐渐偏离原始目标；这些失败在弱监督和外部反馈存在时尤其隐蔽。
- 必须覆盖的要点：
  - 重复循环：相同状态或动作反复出现，缺乏进展检测
  - 目标漂移：长上下文中初始约束被稀释或覆盖
  - 委托诱导活锁：外部通道维持完成条件不可达，Agent 无限重试
  - 缓解：状态哈希去重、目标复述、预算上限与外部终止检查
  - 计划承诺阈值与放弃条件；重规划失败会表现为重复重试与漂移
- 绑定来源 ID：livelock-2026、plan-commitment-2026、replan-benchmark-2026

### 3. 工具误用与过度权限（`agt.found.limits.tool-misuse`）
- 文件：`src/content/handbook/agents/found/limits/tool-misuse.md`
- order：3
- 摘要：Agent 可能选错工具、传错参数或选择权限过高的工具；工具风险与提示注入叠加时，会造成数据泄露、非预期副作用或违反约束。
- 必须覆盖的要点：
  - 参数错误与 schema 不匹配是常见工具调用失败
  - 过度权限选择：存在低权限替代时仍选择高权限工具
  - 间接提示注入可驱动数据外泄或执行越权操作
  - 缓解：最小权限、参数校验、沙箱与执行前审批
- 绑定来源 ID：toolpriv-2026、toolemu-2023

### 4. 上下文退化与长上下文失效（`agt.found.limits.context-rot`）
- 文件：`src/content/handbook/agents/found/limits/context-rot.md`
- order：4
- 摘要：上下文变长会带来位置偏差、干扰信息与推理性能下降；即使模型标称支持长窗口，有效利用能力也常低于名义长度。
- 必须覆盖的要点：
  - Lost in the Middle：关键信息位于中间时利用率显著下降
  - context rot：随输入 token 增加，检索与推理表现非单调下降
  - 上下文污染：错误或无关内容进入并持续影响后续步骤
  - 缓解：压缩摘要、外部工件、检索精选与上下文隔离
  - 长历史记忆与上下文退化相关：MemoryAgentBench 的测试时学习与长程理解表现弱；Context Rot 为技术报告而非同行评议
- 绑定来源 ID：chroma-context-rot、lost-middle-2023、memoryagentbench-2025、memory-survey-2024

### 5. 理论边界与评估困难（`agt.found.limits.theory-eval`）
- 文件：`src/content/handbook/agents/found/limits/theory-eval.md`
- order：5
- 摘要：LLM Agent 面临计算复杂度、可判定性与评估方法论的多重边界；静态基准易饱和或受污染，成本、准确率与可靠性度量常被忽视。
- 必须覆盖的要点：
  - 组合与长链推理存在表达和计算边界，不可能对所有问题可靠求解
  - AI Agents That Matter 主张同时报告成本、可复现性与可靠性
  - 基准饱和与数据污染让分数提升难以推断真实能力
  - 任务时域随年份增长，但长任务成功率仍急剧下降
  - Illusion of Thinking 的实验结论存在争议（与评论并列），METR 时域指标依赖 harness、成本与任务分布，不能单点外推
- 绑定来源 ID：agents-matter-2024、illusion-thinking-2025、illusion-comment-2025、metr-horizon-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `agents-matter-2024` · paper · 2024 · AI Agents That Matter — Sayash Kapoor et al.；预印本；Agent 评估的成本、可复现性与可靠性 https://arxiv.org/abs/2407.01502
- `metr-horizon-2025` · paper · 2025 · Measuring AI Ability to Complete Long Software Tasks — Thomas Kwa et al.；预印本；任务时域与长任务成功率 https://arxiv.org/abs/2503.14499
- `chroma-context-rot` · report · 2025 · Context Rot: How Increasing Input Tokens Impacts LLM Performance — Chroma Research；技术报告；长上下文性能衰退的实证 https://research.trychroma.com/context-rot
- `illusion-comment-2025` · paper · 2025 · Comment on The Illusion of Thinking: Understanding the Strengths and Limitations of Reasoning Models via the Lens of Problem Complexity — A. Lawsen；预印本评论；对 The Illusion of Thinking 的实验设计与复杂度结论提出质疑 https://arxiv.org/abs/2506.09250v2
- `replan-benchmark-2026` · paper · 2026 · When Tools Fail: Benchmarking Dynamic Replanning and Anomaly Recovery in LLM Agents — Dongsheng Zhu, Xuchen Ma, Yucheng Shen et al.；预印本；工具失败下的动态重规划与异常恢复基准 https://arxiv.org/abs/2606.05806v1
- `plan-commitment-2026` · paper · 2026 · When AI Agents Should Repair, Replan, or Abandon: A Threshold Theory of Plan Commitment — Gaurav Tewari；预印本；Agent 修复/重规划/放弃的阈值理论（计划承诺） https://arxiv.org/abs/2611.19663v1
- `memoryagentbench-2025` · paper · 2025 · Evaluating Memory in LLM Agents via Incremental Multi-Turn Interactions — Yuanzhe Hu, Yu Wang, Julian McAuley；预印本；增量多轮交互下的记忆评测（检索、测试时学习、长程理解、冲突消解） https://arxiv.org/abs/2507.05257v4

单元绑定来源：
- `agents-matter-2024` · paper · 2024 · AI Agents That Matter — Sayash Kapoor et al.；预印本；Agent 评估的成本、可复现性与可靠性 https://arxiv.org/abs/2407.01502
- `chroma-context-rot` · report · 2025 · Context Rot: How Increasing Input Tokens Impacts LLM Performance — Chroma Research；技术报告；长上下文性能衰退的实证 https://research.trychroma.com/context-rot
- `illusion-comment-2025` · paper · 2025 · Comment on The Illusion of Thinking: Understanding the Strengths and Limitations of Reasoning Models via the Lens of Problem Complexity — A. Lawsen；预印本评论；对 The Illusion of Thinking 的实验设计与复杂度结论提出质疑 https://arxiv.org/abs/2506.09250v2
- `illusion-thinking-2025` · paper · 2025 · The Illusion of Thinking: Understanding the Strengths and Limitations of Reasoning Models via the Lens of Problem Complexity — Parshin Shojaee et al.；预印本；推理模型复杂度边界（方法论存在争议） https://arxiv.org/abs/2506.06941
- `livelock-2026` · paper · 2026 · Livelock in the Agent Harness: Delegation-Induced Liveness Failure in LLM Systems — Mohammad Hasan et al.；预印本；委派诱导的 harness 活锁失败 https://arxiv.org/abs/2612.09306
- `lost-middle-2023` · paper · 2023 · Lost in the Middle: How Language Models Use Long Contexts — Liu et al.；同行评议；长上下文位置偏置证据 https://arxiv.org/abs/2307.03172
- `memory-survey-2024` · survey · 2025 · A Survey on the Memory Mechanism of Large Language Model based Agents — Zeyu Zhang et al.；同行评议综述（ACM TOIS 2025；arXiv 2024）；Agent 记忆类型、写入与检索 https://arxiv.org/abs/2404.13501
- `memoryagentbench-2025` · paper · 2025 · Evaluating Memory in LLM Agents via Incremental Multi-Turn Interactions — Yuanzhe Hu, Yu Wang, Julian McAuley；预印本；增量多轮交互下的记忆评测（检索、测试时学习、长程理解、冲突消解） https://arxiv.org/abs/2507.05257v4
- `metr-horizon-2025` · paper · 2025 · Measuring AI Ability to Complete Long Software Tasks — Thomas Kwa et al.；预印本；任务时域与长任务成功率 https://arxiv.org/abs/2503.14499
- `plan-and-act-2025` · paper · 2025 · Plan-and-Act: Improving Planning of Agents for Long-Horizon Tasks — Lutfi Eren Erdogan, Nicholas Lee, Sehoon Kim et al.；预印本；Planner/Executor 解耦与合成轨迹训练，改进长程 Web Agent 规划 https://arxiv.org/abs/2503.09572v3
- `plan-commitment-2026` · paper · 2026 · When AI Agents Should Repair, Replan, or Abandon: A Threshold Theory of Plan Commitment — Gaurav Tewari；预印本；Agent 修复/重规划/放弃的阈值理论（计划承诺） https://arxiv.org/abs/2611.19663v1
- `replan-benchmark-2026` · paper · 2026 · When Tools Fail: Benchmarking Dynamic Replanning and Anomaly Recovery in LLM Agents — Dongsheng Zhu, Xuchen Ma, Yucheng Shen et al.；预印本；工具失败下的动态重规划与异常恢复基准 https://arxiv.org/abs/2606.05806v1
- `toolemu-2023` · paper · 2023 · Identifying the Risks of LM Agents with an LM-Emulated Sandbox — Yangjun Ruan et al.；同行评议（ICLR 2024）；工具 Agent 风险仿真 https://arxiv.org/abs/2309.15817
- `toolpriv-2026` · paper · 2026 · When Lower Privileges Suffice: Investigating Over-Privileged Tool Selection in LLM Agents — Kaiyue Yang et al.；预印本；过度权限工具选择基准 ToolPrivBench https://arxiv.org/abs/2606.20023
- `why-multi-fail` · paper · 2025 · Why Do Multi-Agent LLM Systems Fail? — Mert Cemri, Melissa Z. Pan, Shuyi Yang et al.；预印本；提出 MAST 多 Agent 失败分类法 https://arxiv.org/abs/2503.13657

## 技术演进上下文

- 阶段「开放问题」：开放问题集中在 LLM 推理的理论边界与忠实性、长程任务的错误累积与目标漂移、记忆的可靠写入与遗忘和隐私，以及如何用可验证反馈替代自评来校准 Agent。（局限：现有基准难以覆盖开放环境与长期自主性，评测与方法论均未成熟。）

## 岗位路径出现位置

- 强化学习工程师（`rl`）：进阶 · 多智能体与自主学习
- Agent 应用工程师（`agent-app`）：核心阶段 · 多步任务、RAG 与决策
- Agent Harness 工程师（`agent-harness`）：核心阶段 · 评估、可观测与失效分析
- AI 评估与安全工程师（`eval-safety`）：前沿 · 评估失效与涌现风险
- 对齐与可解释性研究员（`alignment-research`）：进阶 · Agent 对齐与多智能体
- 具身智能算法工程师（`embodied`）：核心阶段 · 系统、评估与安全

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

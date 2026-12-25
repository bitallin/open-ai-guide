# 写作简报 · 子代理与任务委派

- 主题 ID：`agt.harness.subagent`
- 所属方向：`agt.harness` · Agent Harness
- 主题页文件：`src/content/handbook/agents/harness/subagent.md`
- 单元目录：`src/content/handbook/agents/harness/subagent/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.harness.tools, agt.harness.context
- 相关主题：agt.multi.topology, agt.multi.failure, agt.harness.patterns
- 方向调研笔记：`docs/agents-theory/research/agt.harness.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

子代理把大任务拆给拥有独立上下文与工具集的执行者，主代理负责规划、委派与综合；本主题覆盖隔离带来的上下文优势、任务接口设计、并行与失败传播以及何时不应拆。

## 本模块知识单元（按顺序写独立文件）

### 1. 上下文隔离与子任务接口（`agt.harness.subagent.context-isolation`）
- 文件：`src/content/handbook/agents/harness/subagent/context-isolation.md`
- order：1
- 摘要：子代理在独立上下文中运行，只接收主代理定义的任务说明，并返回结构化结果；这种隔离减少主上下文污染，但也要求清晰的任务契约。
- 必须覆盖的要点：
  - 输入：目标、约束、可用工具、输出格式与截止条件
  - 输出：结果摘要、工件引用、未决问题与可信度
  - 隔离避免长探索日志挤占主 Agent 上下文
  - 接口不清会导致重复工作、遗漏约束与错误合并
- 绑定来源 ID：anthropic-multiagent、claude-subagents-docs

### 2. 并行委派与编排（`agt.harness.subagent.parallel-delegation`）
- 文件：`src/content/handbook/agents/harness/subagent/parallel-delegation.md`
- order：2
- 摘要：主代理或编排器可并行派出多个只读或独立子任务，再汇总结果；Anthropic 多代理研究系统显示并行子代理在广度检索上有效，但协调与 token 成本显著上升。
- 必须覆盖的要点：
  - orchestrator-workers：拆解、并行分派、综合与仲裁
  - 只读探索适合并行，写操作需分区避免冲突
  - 子代理结果需校验与去重，不能简单拼接
  - 成本可达单代理数倍，需按任务价值选择
- 绑定来源 ID：anthropic-multiagent

### 3. 失败传播与委派层级（`agt.harness.subagent.failure-propagation`）
- 文件：`src/content/handbook/agents/harness/subagent/failure-propagation.md`
- order：3
- 摘要：委派链会把局部失败放大成整体失败：误解任务、循环等待、虚假汇报与上下文丢失都会跨层传播，且更难定位根因。
- 必须覆盖的要点：
  - MAST 将多 Agent 失败分为规格、协调与验证问题
  - 子代理可能过度自信汇报成功，需要独立验证
  - 委派深度增加时，目标与约束在传递中衰减
  - 并行子代理在存在隐含决策时难以保持一致
  - 委派诱导的活锁与多 Agent 失败分类；深度研究 orchestrator-workers 的 token 成本
- 绑定来源 ID：why-multi-fail、cognition-multiagents、livelock-2026、anthropic-multiagent

### 4. 何时拆分与替代方案（`agt.harness.subagent.when-not`）
- 文件：`src/content/handbook/agents/harness/subagent/when-not.md`
- order：4
- 摘要：并非所有任务都该用子代理：强耦合、共享隐含上下文或需要全局一致决策的任务，单代理加工具或确定性工作流往往更可靠、更便宜。
- 必须覆盖的要点：
  - 适合拆分：可独立验证的检索、测试、审查等边界清晰子任务
  - 不适合：需频繁共享状态、统一风格或连续隐含决策的任务
  - 替代：子流程工具化、单代理分阶段提示或工作流编排
  - 衡量：成功率、总 token 与时间成本以及调试可追溯性
- 绑定来源 ID：cognition-multiagents、anthropic-agents-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `anthropic-multiagent` · blog · 2025 · How we built our multi-agent research system — Anthropic；工程博客（一手）；orchestrator-worker 多代理经验与成本 https://www.anthropic.com/engineering/multi-agent-research-system
- `cognition-multiagents` · blog · 2025 · Don't Build Multi-Agents — Cognition；工程博客（一手）；上下文共享与多代理一致性问题 https://cognition.ai/blog/dont-build-multi-agents
- `why-multi-fail` · paper · 2025 · Why Do Multi-Agent LLM Systems Fail? — Mert Cemri, Melissa Z. Pan, Shuyi Yang et al.；预印本；提出 MAST 多 Agent 失败分类法 https://arxiv.org/abs/2503.13657
- `livelock-2026` · paper · 2026 · Livelock in the Agent Harness: Delegation-Induced Liveness Failure in LLM Systems — Mohammad Hasan et al.；预印本；委派诱导的 harness 活锁失败 https://arxiv.org/abs/2612.09306

单元绑定来源：
- `anthropic-agents-2024` · blog · 2024 · Building effective agents — Anthropic；工程博客（一手）；workflow 与 agent 模式区分 https://www.anthropic.com/engineering/building-effective-agents
- `anthropic-multiagent` · blog · 2025 · How we built our multi-agent research system — Anthropic；工程博客（一手）；orchestrator-worker 多代理经验与成本 https://www.anthropic.com/engineering/multi-agent-research-system
- `claude-subagents-docs` · docs · 2025 · Subagents — Anthropic；官方文档；子代理配置、上下文隔离与委派 https://code.claude.com/docs/en/sub-agents
- `cognition-multiagents` · blog · 2025 · Don't Build Multi-Agents — Cognition；工程博客（一手）；上下文共享与多代理一致性问题 https://cognition.ai/blog/dont-build-multi-agents
- `livelock-2026` · paper · 2026 · Livelock in the Agent Harness: Delegation-Induced Liveness Failure in LLM Systems — Mohammad Hasan et al.；预印本；委派诱导的 harness 活锁失败 https://arxiv.org/abs/2612.09306
- `why-multi-fail` · paper · 2025 · Why Do Multi-Agent LLM Systems Fail? — Mert Cemri, Melissa Z. Pan, Shuyi Yang et al.；预印本；提出 MAST 多 Agent 失败分类法 https://arxiv.org/abs/2503.13657

## 技术演进上下文

- 阶段「前沿探索」：前沿包括代码模式工具调用与 MCP 网关、自动合成与演化 harness、协议化互操作（MCP、A2A、Skills）、轨迹级评估与错误定位（TRAIL），以及带故障注入的恢复测试。（局限：新协议与自动 harness 带来新的供应链、权限与可观测性挑战。）

## 岗位路径出现位置

- Agent Harness 工程师（`agent-harness`）：核心阶段 · 领域 Harness 与委派

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

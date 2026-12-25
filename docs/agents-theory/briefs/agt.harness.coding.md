# 写作简报 · Coding Agent

- 主题 ID：`agt.harness.coding`
- 所属方向：`agt.harness` · Agent Harness
- 主题页文件：`src/content/handbook/agents/harness/coding.md`
- 单元目录：`src/content/handbook/agents/harness/coding/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.harness.tools, agt.harness.verification, agt.harness.context
- 相关主题：ev.eval.benchmarks, agt.harness.subagent
- 方向调研笔记：`docs/agents-theory/research/agt.harness.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

Coding Agent 在真实仓库中定位问题、修改代码、运行测试并提交补丁；本主题覆盖 SWE-bench 评测、SWE-agent 的 ACI、repository map、补丁生成与验证、以及开放平台与无 Agent 基线。

## 本模块知识单元（按顺序写独立文件）

### 1. SWE-bench 与真实仓库任务（`agt.harness.coding.swebench`）
- 文件：`src/content/handbook/agents/harness/coding/swebench.md`
- order：1
- 摘要：SWE-bench 从 GitHub issue 与对应 PR 构建任务，要求在真实仓库中生成能通过测试的补丁；它把代码 Agent 评估从函数补全推到端到端软件工程。
- 必须覆盖的要点：
  - 任务输入是 issue 描述与代码库，输出是补丁 diff
  - 评测应用补丁后运行 FAIL_TO_PASS 与 PASS_TO_PASS 测试
  - SWE-bench Verified 经人工筛选与复现验证，降低噪声
  - 数据污染与测试环境差异会影响可比性
  - SWE-bench 的污染、测试环境与长程不足；SWE-bench Pro、SWE-rebench 与 SWE-Lancer 补充多文件与真实经济价值任务
- 绑定来源 ID：swe-bench-2023、openai-swebench-verified、swe-bench-pro-2025、swe-rebench-2025、swe-lancer-2025

### 2. SWE-agent 与 Agent-Computer Interface（`agt.harness.coding.aci`）
- 文件：`src/content/handbook/agents/harness/coding/aci.md`
- order：2
- 摘要：SWE-agent 提出为模型设计专用 ACI：受约束的查看、编辑、搜索与运行命令，让 LLM 在仓库中高效探索，并减少无效工具使用。
- 必须覆盖的要点：
  - ACI 提供文件查看器、带行号编辑、搜索与受控 shell
  - 限制单次输出长度，把反馈格式规范化
  - 在 SWE-bench 上以较少轮次达到当时最优
  - ACI 设计影响后续 OpenHands 与 Codex 类编码 Agent
  - ACI 之外的动作接口：CodeAct 以可执行代码表达动作
- 绑定来源 ID：swe-agent-2024、codeact-2024、code-as-harness-2026

### 3. 仓库地图与代码检索（`agt.harness.coding.repomap`）
- 文件：`src/content/handbook/agents/harness/coding/repomap.md`
- order：3
- 摘要：大型仓库超出上下文，需要结构化索引：repository map、符号与依赖图以及代码检索把相关文件与函数按需呈现给模型。
- 必须覆盖的要点：
  - Aider 用 tree-sitter 构建符号级仓库地图并按相关性裁剪
  - 文件与函数摘要加强调用关系，帮助模型定位修改点
  - 先检索再读取（grep、符号搜索、语义检索）减少无关上下文
  - 仓库地图需随文件改动增量更新
  - 代码检索从符号地图走向 agentic search 与语义/图检索；仓库地图需要增量更新
- 绑定来源 ID：aider-repomap、swe-bench-pro-2025、code-as-harness-2026

### 4. 补丁生成、测试与评审（`agt.harness.coding.patch-test`）
- 文件：`src/content/handbook/agents/harness/coding/patch-test.md`
- order：4
- 摘要：编码 Agent 的典型轨迹是复现与定位、修改、运行测试、读取失败、再修改；补丁需最小化、可回滚并通过回归测试，才提交或请求评审。
- 必须覆盖的要点：
  - 先写复现测试或运行现有失败测试确认问题
  - 小步修改并频繁验证，避免大 diff 难以归因
  - 检查 PASS_TO_PASS 防止修复引入回归
  - 最终补丁需人工评审，关注测试作弊与范围蔓延
  - 防污染与防作弊评估、SWE-Lancer 的真实经济价值任务、长程多文件修改
- 绑定来源 ID：swe-bench-2023、anthropic-claude-code、swe-lancer-2025、swe-bench-pro-2025、swe-rebench-2025

### 5. 开放平台、无 Agent 基线与协作（`agt.harness.coding.platforms`）
- 文件：`src/content/handbook/agents/harness/coding/platforms.md`
- order：5
- 摘要：OpenHands 等平台把编码能力组织为可执行环境与事件流；Agentless 表明固定流程也能强基线；同时结构化的自动修复可与人类评审协作。
- 必须覆盖的要点：
  - OpenHands 提供沙箱、事件流与多工具集成
  - Agentless 用定位-修复-验证的固定流水线取得有竞争力的 SWE-bench 结果
  - 固定流程降低了 agent 自由度过高带来的不可控与成本
  - Claude Code 等交互式 Agent 强调权限、测试闭环与人工评审
  - 同一模型在不同 harness/平台上排名会变化；RL 训练与可执行环境（SWE-Gym、SWE-RL）
- 绑定来源 ID：openhands-2024、agentless-2024、harness-leaderboard-audit-2026、swe-gym-2025、swe-rl-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `swe-bench-2023` · paper · 2023 · SWE-bench: Can Language Models Resolve Real-World GitHub Issues? — Carlos E. Jimenez et al.；同行评议（ICLR 2024）；真实仓库 issue 修复基准 https://arxiv.org/abs/2310.06770
- `swe-agent-2024` · paper · 2024 · SWE-agent: Agent-Computer Interfaces Enable Automated Software Engineering — John Yang et al.；同行评议（NeurIPS 2024）；Agent-Computer Interface 设计 https://arxiv.org/abs/2405.15793
- `openai-swebench-verified` · blog · 2024 · Introducing SWE-bench Verified — OpenAI；官方报告；经人工筛选的 SWE-bench 子集 https://openai.com/index/introducing-swe-bench-verified/
- `swe-bench-pro-2025` · paper · 2025 · SWE-Bench Pro: Can AI Agents Solve Long-Horizon Software Engineering Tasks? — Xiang Deng, Jeff Da, Edwin Pan et al.；预印本/基准；企业级长程软件工程任务 https://arxiv.org/abs/2509.16941v2
- `swe-lancer-2025` · paper · 2025 · SWE-Lancer: Can Frontier LLMs Earn $1 Million from Real-World Freelance Software Engineering? — Samuel Miserendino, Michele Wang, Tejal Patwardhan et al.；预印本/基准；真实自由职业软件任务与报酬 https://arxiv.org/abs/2502.12115v4
- `swe-gym-2025` · paper · 2025 · Training Software Engineering Agents and Verifiers with SWE-Gym — Jiayi Pan, Xingyao Wang, Graham Neubig et al.；同行评议（ICML 2025；arXiv 2024）；真实仓库可执行训练环境与验证器 https://arxiv.org/abs/2412.21139v2
- `swe-rebench-2025` · paper · 2025 · SWE-rebench: An Automated Pipeline for Task Collection and Decontaminated Evaluation of Software Engineering Agents — Ibragim Badertdinov, Alexander Golubev, Maksim Nekrashevich et al.；同行评议（NeurIPS 2025）；自动采集与去污染的 SWE 评测管线 https://arxiv.org/abs/2505.20411v2
- `swe-rl-2025` · paper · 2025 · SWE-RL: Advancing LLM Reasoning via Reinforcement Learning on Open Software Evolution — Yuxiang Wei, Olivier Duchenne, Jade Copet et al.；同行评议（NeurIPS 2025）；开源软件演化上的 RL 推理训练 https://arxiv.org/abs/2502.18449v2
- `codeact-2024` · paper · 2024 · Executable Code Actions Elicit Better LLM Agents — Xingyao Wang, Yangyi Chen, Lifan Yuan et al.；同行评议（ICML 2024）；可执行代码动作提升 LLM Agent https://arxiv.org/abs/2402.01030v4
- `harness-leaderboard-audit-2026` · paper · 2026 · Can Coding-Agent Leaderboards Tell Whether a Harness Advantage Is Model-Specific? An Audit of Terminal-Bench and SWE-bench — Yuanyuan Tan, Yingxin Jia, Youwen Zhu et al.；预印本/审计；审计 Terminal-Bench 与 SWE-bench 中 harness 优势是否 model-specific https://arxiv.org/abs/2612.00693v1

单元绑定来源：
- `agentless-2024` · paper · 2024 · Agentless: Demystifying LLM-based Software Engineering Agents — Chunqiu Steven Xia et al.；预印本；定位-修复-验证的固定流水线 https://arxiv.org/abs/2407.01489
- `aider-repomap` · blog · 2023 · Building a better repository map with tree sitter — Paul Gauthier；工程博客（一手）；仓库符号地图构建与裁剪 https://aider.chat/2023/10/22/repomap.html
- `anthropic-claude-code` · blog · 2025 · Claude Code: Best practices for agentic coding — Anthropic；工程博客（一手）；编码 Agent 工作流与验证实践 https://www.anthropic.com/engineering/claude-code-best-practices
- `code-as-harness-2026` · paper · 2026 · Code as Agent Harness — Xuying Ning et al.；预印本；把代码作为 Agent 推理、行动与验证的载体 https://arxiv.org/abs/2605.18747
- `codeact-2024` · paper · 2024 · Executable Code Actions Elicit Better LLM Agents — Xingyao Wang, Yangyi Chen, Lifan Yuan et al.；同行评议（ICML 2024）；可执行代码动作提升 LLM Agent https://arxiv.org/abs/2402.01030v4
- `harness-leaderboard-audit-2026` · paper · 2026 · Can Coding-Agent Leaderboards Tell Whether a Harness Advantage Is Model-Specific? An Audit of Terminal-Bench and SWE-bench — Yuanyuan Tan, Yingxin Jia, Youwen Zhu et al.；预印本/审计；审计 Terminal-Bench 与 SWE-bench 中 harness 优势是否 model-specific https://arxiv.org/abs/2612.00693v1
- `openai-swebench-verified` · blog · 2024 · Introducing SWE-bench Verified — OpenAI；官方报告；经人工筛选的 SWE-bench 子集 https://openai.com/index/introducing-swe-bench-verified/
- `openhands-2024` · paper · 2024 · OpenHands: An Open Platform for AI Software Developers as Generalist Agents — Xingyao Wang et al.；同行评议（ICLR 2025）；事件流与沙箱化软件开发 Agent 平台 https://arxiv.org/abs/2407.16741
- `swe-agent-2024` · paper · 2024 · SWE-agent: Agent-Computer Interfaces Enable Automated Software Engineering — John Yang et al.；同行评议（NeurIPS 2024）；Agent-Computer Interface 设计 https://arxiv.org/abs/2405.15793
- `swe-bench-2023` · paper · 2023 · SWE-bench: Can Language Models Resolve Real-World GitHub Issues? — Carlos E. Jimenez et al.；同行评议（ICLR 2024）；真实仓库 issue 修复基准 https://arxiv.org/abs/2310.06770
- `swe-bench-pro-2025` · paper · 2025 · SWE-Bench Pro: Can AI Agents Solve Long-Horizon Software Engineering Tasks? — Xiang Deng, Jeff Da, Edwin Pan et al.；预印本/基准；企业级长程软件工程任务 https://arxiv.org/abs/2509.16941v2
- `swe-gym-2025` · paper · 2025 · Training Software Engineering Agents and Verifiers with SWE-Gym — Jiayi Pan, Xingyao Wang, Graham Neubig et al.；同行评议（ICML 2025；arXiv 2024）；真实仓库可执行训练环境与验证器 https://arxiv.org/abs/2412.21139v2
- `swe-lancer-2025` · paper · 2025 · SWE-Lancer: Can Frontier LLMs Earn $1 Million from Real-World Freelance Software Engineering? — Samuel Miserendino, Michele Wang, Tejal Patwardhan et al.；预印本/基准；真实自由职业软件任务与报酬 https://arxiv.org/abs/2502.12115v4
- `swe-rebench-2025` · paper · 2025 · SWE-rebench: An Automated Pipeline for Task Collection and Decontaminated Evaluation of Software Engineering Agents — Ibragim Badertdinov, Alexander Golubev, Maksim Nekrashevich et al.；同行评议（NeurIPS 2025）；自动采集与去污染的 SWE 评测管线 https://arxiv.org/abs/2505.20411v2
- `swe-rl-2025` · paper · 2025 · SWE-RL: Advancing LLM Reasoning via Reinforcement Learning on Open Software Evolution — Yuxiang Wei, Olivier Duchenne, Jade Copet et al.；同行评议（NeurIPS 2025）；开源软件演化上的 RL 推理训练 https://arxiv.org/abs/2502.18449v2

## 技术演进上下文

- 阶段「方法分化」：路线分化：一是持久化执行路线（Temporal、检查点、事件日志、幂等与对账）；二是安全边界路线（CaMeL、审批、沙箱与注入防御）；三是专用 Agent 路线（Coding Agent 与 Computer-Use Agent）；四是子代理隔离路线。（局限：不同路线的延迟、成本与实现复杂度不同，缺少统一评估口径。）
- 阶段「当前主流」：当前主流 harness 组合事件循环或状态机、按需工具目录、上下文压缩与工件、权限审批、检查点与验证器；Coding Agent 在 SWE-bench 等任务上成为代表性落地形态。（局限：评测仍集中于终态成功率，可靠性、成本与长任务一致性覆盖不足。）

## 岗位路径出现位置

- Agent 应用工程师（`agent-app`）：进阶 · Coding 与 Computer Use 应用
- Agent Harness 工程师（`agent-harness`）：核心阶段 · 领域 Harness 与委派

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

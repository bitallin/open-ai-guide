# 写作简报 · 通信开销与错误传播

- 主题 ID：`agt.multi.failure`
- 所属方向：`agt.multi` · Multi-Agent 与自主学习
- 主题页文件：`src/content/handbook/agents/multi/failure.md`
- 单元目录：`src/content/handbook/agents/multi/failure/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.multi.protocols, agt.multi.topology
- 相关主题：agt.found.limits, agt.multi.eval
- 方向调研笔记：`docs/agents-theory/research/agt.multi.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

本主题关注多 Agent 系统的代价与失效机制：每条消息都重复携带上下文导致 token 与方法调用呈组合增长，上游错误会沿交接链级联放大，Agent 间可能互相等待或反复循环，而缺少验证的共识会掩盖错误。可靠系统需要预算上限、验证门与降级策略。

## 本模块知识单元（按顺序写独立文件）

### 1. 通信开销与上下文膨胀（`agt.multi.failure.token-cost`）
- 文件：`src/content/handbook/agents/multi/failure/token-cost.md`
- order：1
- 摘要：多 Agent 对话中，每个 Agent 都要读取共享历史、角色提示与工具说明，消息在多个上下文中反复复制；轮数增加时 token 消耗可接近平方增长，延迟与成本同步上升。共享黑板、摘要压缩、按需检索与严格消息预算能缓解但不能消除这一开销。
- 必须覆盖的要点：
  - 同一消息被多个 Agent 重读与重述，成本随参与者和轮数叠加
  - 完整对话历史进入每个上下文，导致注意力分散与长上下文费用
  - 共享工件与摘要压缩可减少重复传递，但可能丢失关键细节
  - 为每次运行设置 token 与轮次硬预算，并记录每个 Agent 的消耗
  - 通信冗余的形式化与剪枝（AgentPrune）以及 orchestrator-worker 的实际 token 成本证据
- 绑定来源 ID：why-multi-fail、guo-survey、agentprune-2024、anthropic-multiagent

### 2. 错误传播与级联失败（`agt.multi.failure.error-propagation`）
- 文件：`src/content/handbook/agents/multi/failure/error-propagation.md`
- order：2
- 摘要：多 Agent 失败分类法 MAST 将失败归为规格与系统设计、Agent 间协作失调、任务验证与终止三类；上游误解需求或给出错误中间产物，会被下游当作事实继续加工并放大。相比单 Agent，多 Agent 增加了交接接口这一新的错误来源。
- 必须覆盖的要点：
  - 需求规格不清会被每个下游 Agent 重新解释，误差逐层累积
  - Agent 间信息隐瞒、冲突或角色越界属于协作失调类失败
  - 缺少对中间产物的验证使错误进入后续阶段并放大
  - 失败分类可用于构建检查表与改进优先级，而非只看最终成功率
  - LLM-to-LLM 提示注入传播与错误/恶意消息跨 Agent 扩散
- 绑定来源 ID：why-multi-fail、prompt-infection-2024、agentprune-2024

### 3. 循环、死锁与活锁（`agt.multi.failure.loops`）
- 文件：`src/content/handbook/agents/multi/failure/loops.md`
- order：3
- 摘要：Agent 可能礼貌性来回确认、重复委派同一任务、互相等待对方先行动，或在两个相近方案间反复修改而不收敛；这些非终止行为持续消耗预算却不推进任务。工程上以最大轮数、进度检测、看门狗与显式终止协议加以约束。
- 必须覆盖的要点：
  - 互相等待与循环委派表现为消息持续产生而任务状态不变
  - 以轮次上限、墙上时钟与 token 预算作为硬性终止条件
  - 基于任务状态的进度检测可识别活锁，而不仅看是否有消息
  - 委派链需记录深度与负责人，避免无限嵌套与责任真空
  - 框架层终止条件与交接深度限制
- 绑定来源 ID：why-multi-fail、guo-survey、openai-agents-sdk、autogen-docs

### 4. 可靠性模式：验证、仲裁与降级（`agt.multi.failure.reliability`）
- 文件：`src/content/handbook/agents/multi/failure/reliability.md`
- order：4
- 摘要：降低多 Agent 风险要引入独立验证：在交接点检查产物契约，用测试或外部工具验证，无法统一时由仲裁者裁决；同时准备降级路径，如协作成本超限时回退到单 Agent、缓存中间结果或仅保留关键角色。验证器本身也可能出错，需校准。
- 必须覆盖的要点：
  - 在角色交接处设置结构化验收标准与自动化验证器
  - 冗余执行与投票只在错误相关性低时有效，需配合异构检查
  - 设置熔断机制：预算耗尽或失败率升高时回退单 Agent 或人工
  - 校验器需评估误报与漏报，避免引入新的错误传播节点
  - 等预算单 Agent 基线与多 Agent 并非更优的反方证据
- 绑定来源 ID：why-multi-fail、multiagent-debate、cognition-multiagents

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `why-multi-fail` · paper · 2025 · Why Do Multi-Agent LLM Systems Fail? — Mert Cemri, Melissa Z. Pan, Shuyi Yang et al.；预印本；提出 MAST 多 Agent 失败分类法 https://arxiv.org/abs/2503.13657
- `guo-survey` · survey · 2024 · Large Language Model based Multi-Agents: A Survey of Progress and Challenges — Taicheng Guo, Xiuying Chen, Yaqi Wang et al.；综述；多 Agent 系统的方法图谱与开放挑战 https://arxiv.org/abs/2402.01680
- `agentprune-2024` · paper · 2024 · Cut the Crap: An Economical Communication Pipeline for LLM-based Multi-Agent Systems — Guibin Zhang, Yanwei Yue, Zhixun Li et al.；预印本；定义通信冗余并剪枝多 Agent 冗余/恶意消息（AgentPrune），降低 token 成本 https://arxiv.org/abs/2410.02506v1
- `anthropic-multiagent` · blog · 2025 · How we built our multi-agent research system — Anthropic；工程博客（一手）；orchestrator-worker 多代理经验与成本 https://www.anthropic.com/engineering/multi-agent-research-system
- `prompt-infection-2024` · paper · 2024 · Prompt Infection: LLM-to-LLM Prompt Injection within Multi-Agent Systems — Donghyun Lee, Mo Tiwari；预印本；多 Agent 系统内 LLM-to-LLM 提示注入的自我传播与防御 https://arxiv.org/abs/2410.07283v1
- `openai-agents-sdk` · docs · 2025 · OpenAI Agents SDK — OpenAI；官方文档；agent loop、handoffs、guardrails 与 tracing https://openai.github.io/openai-agents-python/
- `autogen-docs` · docs · 2026 · AutoGen Documentation — Microsoft；官方文档；AgentChat 与群聊协调接口 https://microsoft.github.io/autogen/stable/
- `cognition-multiagents` · blog · 2025 · Don't Build Multi-Agents — Cognition；工程博客（一手）；上下文共享与多代理一致性问题 https://cognition.ai/blog/dont-build-multi-agents

单元绑定来源：
- `agentprune-2024` · paper · 2024 · Cut the Crap: An Economical Communication Pipeline for LLM-based Multi-Agent Systems — Guibin Zhang, Yanwei Yue, Zhixun Li et al.；预印本；定义通信冗余并剪枝多 Agent 冗余/恶意消息（AgentPrune），降低 token 成本 https://arxiv.org/abs/2410.02506v1
- `anthropic-multiagent` · blog · 2025 · How we built our multi-agent research system — Anthropic；工程博客（一手）；orchestrator-worker 多代理经验与成本 https://www.anthropic.com/engineering/multi-agent-research-system
- `autogen-docs` · docs · 2026 · AutoGen Documentation — Microsoft；官方文档；AgentChat 与群聊协调接口 https://microsoft.github.io/autogen/stable/
- `cognition-multiagents` · blog · 2025 · Don't Build Multi-Agents — Cognition；工程博客（一手）；上下文共享与多代理一致性问题 https://cognition.ai/blog/dont-build-multi-agents
- `guo-survey` · survey · 2024 · Large Language Model based Multi-Agents: A Survey of Progress and Challenges — Taicheng Guo, Xiuying Chen, Yaqi Wang et al.；综述；多 Agent 系统的方法图谱与开放挑战 https://arxiv.org/abs/2402.01680
- `multiagent-debate` · paper · 2023 · Improving Factuality and Reasoning in Language Models through Multiagent Debate — Yilun Du, Shuang Li, Antonio Torralba et al.；同行评议；多智能体多轮辩论提升事实性与推理 https://arxiv.org/abs/2305.14325
- `openai-agents-sdk` · docs · 2025 · OpenAI Agents SDK — OpenAI；官方文档；agent loop、handoffs、guardrails 与 tracing https://openai.github.io/openai-agents-python/
- `prompt-infection-2024` · paper · 2024 · Prompt Infection: LLM-to-LLM Prompt Injection within Multi-Agent Systems — Donghyun Lee, Mo Tiwari；预印本；多 Agent 系统内 LLM-to-LLM 提示注入的自我传播与防御 https://arxiv.org/abs/2410.07283v1
- `why-multi-fail` · paper · 2025 · Why Do Multi-Agent LLM Systems Fail? — Mert Cemri, Melissa Z. Pan, Shuyi Yang et al.；预印本；提出 MAST 多 Agent 失败分类法 https://arxiv.org/abs/2503.13657

## 技术演进上下文

- 阶段「核心瓶颈」：规模化尝试暴露了多 Agent 的结构性问题：每个 Agent 重复读取对话历史导致 token 开销激增，上游错误沿交接链放大，Agent 互相等待或反复委派，且缺少过程指标就无法判断收益来自协作还是更多计算；MAST 等失败研究发现大量系统失败源于规格、协作失调和验证缺失。（局限：盲目增加 Agent 数量和对话轮次收益递减甚至为负，现有框架缺少内建验证与预算约束。）
- 阶段「当前主流」：当前工程实践倾向把多 Agent 收敛为受控编排：由主代理拆分可并行子任务并委派给子代理，通过 MCP/A2A 接入工具与外部代理，以结构化工件和验收标准交接，设置预算、超时与终止条件，并用分布式追踪记录每一步；评估关注成本对齐与协作失败分类。（局限：多数生产收益仍来自并行和上下文隔离，而非真正的协商，长期状态与跨代理记忆仍难管理。）
- 阶段「开放问题」：开放问题包括：在相同 token 与墙钟预算下，多 Agent 相比单 Agent 在哪些任务分布上具有稳定增益；如何设计可靠仲裁与过程验证；如何约束开放式自我进化避免评估器被优化；以及多智能体共谋、欺骗与社会模拟的外部效度如何评估。（局限：这些问题同时涉及方法设计、评估标准与安全治理，当前证据分散且结论相互冲突。）

## 岗位路径出现位置

- Agent Harness 工程师（`agent-harness`）：进阶 · 多 Agent 编排与故障
- Agent Infra 工程师（`agent-infra`）：进阶 · 多 Agent 平台化

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

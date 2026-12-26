# 「Agent 智能体」知识覆盖矩阵

> 由 `node scripts/theory-report.mjs --write-coverage` 于 2026-12-26 生成。状态以 handbook 内容文件与结构检查为准；独立审读与构建验收见 docs/agents-theory/qa-log.md。

## 总览

- 领域总览：已完成
- 方向导论：4 / 4
- 主题导论：42 / 42
- 知识单元正文：199 / 199
- 正文字符数（非空白）：3,348,555
- 报告问题数：0

## 分方向覆盖

| 方向 | 主题完成 | 单元完成 | 单元总数 |
| --- | ---: | ---: | ---: |
| Agent 基础、推理、规划与决策（agt.found） | 10/10 | 49/49 | 49 |
| Agent Harness（agt.harness） | 14/14 | 69/69 | 69 |
| Agent Infrastructure（agt.infra） | 9/9 | 42/42 | 42 |
| Multi-Agent 与自主学习（agt.multi） | 9/9 | 39/39 | 39 |

## 逐主题与单元

### Agent 定义、类型与历史（agt.found.concepts）

- 主题导论：完成（5038 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 理性 Agent 与环境耦合（agt.found.concepts.rational-agent） | complete | 11063 | 5962 |  |
| 反应式、审议式与混合架构（agt.found.concepts.taxonomy） | complete | 11454 | 6140 |  |
| BDI 与意图导向 Agent（agt.found.concepts.bdi） | complete | 11286 | 5960 |  |
| 强化学习与学习型 Agent（agt.found.concepts.learning-agent） | complete | 11576 | 5237 |  |
| 从符号 Agent 到 LLM Agent 的历史线索（agt.found.concepts.history） | complete | 11890 | 5858 |  |

### LLM Agent 架构范式（agt.found.llm）

- 主题导论：完成（5448 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| Profile、Memory、Planning、Action 四模块（agt.found.llm.four-modules） | complete | 14858 | 7484 |  |
| 感知-规划-行动-反思循环（agt.found.llm.perceive-think-act） | complete | 13833 | 7156 |  |
| 从 prompt chain 到自治循环的架构谱系（agt.found.llm.architecture-spectrum） | complete | 13284 | 7385 |  |
| 推理-行动交错范式（agt.found.llm.react-paradigm） | complete | 14124 | 6964 |  |
| CoALA：语言 Agent 的认知架构视角（agt.found.llm.cognitive-arch） | complete | 14069 | 7838 |  |

### Agent 推理（agt.found.reasoning）

- 主题导论：完成（7889 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 思维链与提示式推理（agt.found.reasoning.cot） | complete | 13825 | 7641 |  |
| Self-Ask 与分解式提问（agt.found.reasoning.self-ask） | complete | 12838 | 6671 |  |
| ReAct 与工具增强推理（agt.found.reasoning.act-interleave） | complete | 14771 | 7179 |  |
| Reflexion 与语言化反馈（agt.found.reasoning.reflexion-head） | complete | 13890 | 7329 |  |
| LLM-as-Reasoner 的局限（agt.found.reasoning.limits-reasoner） | complete | 15557 | 8679 |  |

### 任务分解与规划（agt.found.planning）

- 主题导论：完成（7609 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 经典规划、PDDL 与 HTN（agt.found.planning.classical） | complete | 14502 | 7837 |  |
| LLM 任务分解（agt.found.planning.llm-decompose） | complete | 13122 | 7792 |  |
| Plan-and-Execute 与 ReWOO 类方法（agt.found.planning.plan-execute） | complete | 14720 | 7343 |  |
| LLM+P 与神经符号规划（agt.found.planning.llm-p-formal） | complete | 13784 | 7713 |  |
| 执行监控、重规划与计划修复（agt.found.planning.replan） | complete | 16481 | 8578 |  |

### 搜索与树搜索（agt.found.search）

- 主题导论：完成（10123 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 蒙特卡洛树搜索基础（agt.found.search.mcts） | complete | 11576 | 6183 |  |
| Tree of Thoughts：思维作为搜索节点（agt.found.search.tot） | complete | 11555 | 6904 |  |
| LATS：语言 Agent 树搜索（agt.found.search.lats） | complete | 10984 | 6269 |  |
| LLM 作为策略与价值函数（agt.found.search.llm-as-value） | complete | 12663 | 7231 |  |
| 学习型价值模型与自演化搜索（agt.found.search.learned-search） | complete | 13228 | 7642 |  |

### 记忆机制（agt.found.memory）

- 主题导论：完成（8599 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 短期、长期、情景与语义记忆（agt.found.memory.types） | complete | 11718 | 6704 |  |
| 向量记忆与检索式记忆（agt.found.memory.vector-store） | complete | 14464 | 7412 |  |
| 记忆写入、摘要与反思（agt.found.memory.reflect-write） | complete | 13026 | 7484 |  |
| 遗忘、冲突与记忆管理（agt.found.memory.forgetting） | complete | 14332 | 7781 |  |
| 经验记忆与工作流复用（agt.found.memory.experience） | complete | 13085 | 7326 |  |

### 决策理论、不确定性与风险（agt.found.decision）

- 主题导论：完成（7395 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| MDP、POMDP 与信念状态（agt.found.decision.mdp-pomdp） | complete | 14066 | 5497 |  |
| 效用、风险与贝叶斯决策（agt.found.decision.utility-bayes） | complete | 15279 | 6303 |  |
| 偶然不确定性与认知不确定性（agt.found.decision.uncertainty） | complete | 14134 | 6794 |  |
| LLM Agent 的风险决策（agt.found.decision.risk-llm） | complete | 14201 | 7034 |  |
| 置信度校准、弃答与选择性行动（agt.found.decision.calibration） | complete | 15086 | 6927 |  |

### 反思、自我修正与元认知（agt.found.reflection）

- 主题导论：完成（8140 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| Self-Refine 与迭代式自我反馈（agt.found.reflection.self-refine） | complete | 13597 | 6576 |  |
| Reflexion 的尝试级学习（agt.found.reflection.reflexion） | complete | 13644 | 7131 |  |
| 元认知与策略选择（agt.found.reflection.meta-cognition） | complete | 14140 | 7562 |  |
| 跨任务经验提炼（agt.found.reflection.experience） | complete | 14729 | 8247 |  |
| 自我修正的局限与外评（agt.found.reflection.limits） | complete | 15443 | 8711 |  |

### 世界模型与环境交互（agt.found.world）

- 主题导论：完成（10514 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 基于模型的规划与想象 rollout（agt.found.world.model-rollout） | complete | 16415 | 8129 |  |
| 潜空间与生成式世界模型（agt.found.world.latent-generative） | complete | 19238 | 9656 |  |
| 环境接口与交互式基准（agt.found.world.env-interface） | complete | 18435 | 9266 |  |
| LLM Agent 的环境建模（agt.found.world.model-based-llm） | complete | 19606 | 10182 |  |

### 失败模式、可靠性与理论边界（agt.found.limits）

- 主题导论：完成（8831 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 错误累积与级联失败（agt.found.limits.error-compound） | complete | 16822 | 8689 |  |
| 循环、目标漂移与投机（agt.found.limits.loops-drift） | complete | 17117 | 8675 |  |
| 工具误用与过度权限（agt.found.limits.tool-misuse） | complete | 15849 | 8578 |  |
| 上下文退化与长上下文失效（agt.found.limits.context-rot） | complete | 16827 | 8382 |  |
| 理论边界与评估困难（agt.found.limits.theory-eval） | complete | 17781 | 9152 |  |

### Agent Loop 与状态机（agt.harness.loop）

- 主题导论：完成（7128 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| observe-think-act 循环（agt.harness.loop.cycle） | complete | 14691 | 7150 |  |
| 状态机与显式状态（agt.harness.loop.state-machine） | complete | 14275 | 7411 |  |
| 副作用与工具执行边界（agt.harness.loop.side-effects） | complete | 14480 | 7604 |  |
| 预算、步数与终止控制（agt.harness.loop.budget-control） | complete | 14651 | 7855 |  |
| 代码作为行动（CodeAct）（agt.harness.loop.code-action） | complete | 15670 | 7674 |  |
| Harness 假设与模型—Harness 协同演进（agt.harness.loop.co-design） | complete | 9955 | 5325 |  |

### 工具定义与函数调用（agt.harness.tools）

- 主题导论：完成（7541 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 工具定义与 JSON Schema（agt.harness.tools.schema） | complete | 11681 | 5444 |  |
| 函数调用解析与参数校验（agt.harness.tools.call-parse） | complete | 13236 | 6444 |  |
| 错误处理与重试语义（agt.harness.tools.errors） | complete | 12345 | 5795 |  |
| 工具检索与选择（agt.harness.tools.retrieval） | complete | 14745 | 7061 |  |
| 工具学习与自我调用（agt.harness.tools.learning） | complete | 14107 | 7353 |  |

### 工具协议与互操作（agt.harness.protocols）

- 主题导论：完成（9688 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| MCP 架构与能力原语（agt.harness.protocols.mcp） | complete | 15022 | 6942 |  |
| MCP 的安全与信任边界（agt.harness.protocols.mcp-trust） | complete | 13469 | 7542 |  |
| A2A：智能体间互操作（agt.harness.protocols.a2a） | complete | 13812 | 6617 |  |
| Agent Skills 与渐进式披露（agt.harness.protocols.skills） | complete | 13059 | 7144 |  |
| Function Calling 与结构化输出约定（agt.harness.protocols.function-calling） | complete | 15912 | 7196 |  |

### 上下文管理、压缩与工件（agt.harness.context）

- 主题导论：完成（8740 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 上下文预算与内容选择（agt.harness.context.budget） | complete | 16424 | 8180 |  |
| 压缩、摘要与裁剪（agt.harness.context.compaction） | complete | 16522 | 8123 |  |
| 外部工件与文件系统卸载（agt.harness.context.artifacts） | complete | 14407 | 7594 |  |
| 记忆交接与会话接续（agt.harness.context.memory-handoff） | complete | 15694 | 8182 |  |
| 上下文布局与缓存效率（agt.harness.context.cache） | complete | 17005 | 7899 |  |

### 权限、审批与安全边界（agt.harness.permissions）

- 主题导论：完成（10014 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 最小权限与工具授权（agt.harness.permissions.least-privilege） | complete | 14337 | 8121 |  |
| 审批与人类确认（agt.harness.permissions.approval） | complete | 13562 | 7460 |  |
| 不可信输入与提示注入（agt.harness.permissions.untrusted） | complete | 13342 | 7634 |  |
| 沙箱与安全边界（agt.harness.permissions.sandbox-boundary） | complete | 13529 | 7705 |  |
| 运行时护栏与输出校验（agt.harness.permissions.guardrails） | complete | 13898 | 7166 |  |

### 持久化、幂等与故障恢复（agt.harness.recovery）

- 主题导论：完成（7470 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 检查点与事件日志（agt.harness.recovery.checkpoint） | complete | 12701 | 6355 |  |
| 操作 ID 与幂等（agt.harness.recovery.idempotency） | complete | 12145 | 6846 |  |
| 重试、租约与对账（agt.harness.recovery.retry-lease） | complete | 13186 | 6387 |  |
| 未决动作与崩溃一致性（agt.harness.recovery.pending-actions） | complete | 14059 | 6899 |  |
| 故障注入与恢复测试（agt.harness.recovery.durable-failure） | complete | 14312 | 7874 |  |

### 验证器、测试与反馈（agt.harness.verification）

- 主题导论：完成（6000 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 单元测试与可执行检查（agt.harness.verification.tests） | complete | 14442 | 7559 |  |
| 终态检查与验收条件（agt.harness.verification.terminal） | complete | 14223 | 7845 |  |
| Critic、过程奖励与 LLM 评审（agt.harness.verification.critic） | complete | 13822 | 7492 |  |
| 反馈闭环与重试策略（agt.harness.verification.feedback-loop） | complete | 16310 | 7988 |  |

### Coding Agent（agt.harness.coding）

- 主题导论：完成（5997 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| SWE-bench 与真实仓库任务（agt.harness.coding.swebench） | complete | 12866 | 6048 |  |
| SWE-agent 与 Agent-Computer Interface（agt.harness.coding.aci） | complete | 12172 | 5579 |  |
| 仓库地图与代码检索（agt.harness.coding.repomap） | complete | 12525 | 6160 |  |
| 补丁生成、测试与评审（agt.harness.coding.patch-test） | complete | 13886 | 6682 |  |
| 开放平台、无 Agent 基线与协作（agt.harness.coding.platforms） | complete | 13176 | 5983 |  |

### Computer-Use 与浏览器 Agent（agt.harness.computer）

- 主题导论：完成（9060 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| WebArena 与浏览器环境（agt.harness.computer.webarena） | complete | 13491 | 6869 |  |
| OSWorld 与桌面操作（agt.harness.computer.osworld） | complete | 13538 | 6848 |  |
| 视觉定位与动作空间（agt.harness.computer.visual-grounding） | complete | 14025 | 7184 |  |
| 多模态 Web 基准与长程可靠性（agt.harness.computer.benchmarks） | complete | 14540 | 6954 |  |
| 商业 Computer-Use Agent 与安全（agt.harness.computer.cua） | complete | 14684 | 8081 |  |

### 子代理与任务委派（agt.harness.subagent）

- 主题导论：完成（9517 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 上下文隔离与子任务接口（agt.harness.subagent.context-isolation） | complete | 16341 | 8438 |  |
| 并行委派与编排（agt.harness.subagent.parallel-delegation） | complete | 16407 | 8627 |  |
| 失败传播与委派层级（agt.harness.subagent.failure-propagation） | complete | 17391 | 9413 |  |
| 何时拆分与替代方案（agt.harness.subagent.when-not） | complete | 15592 | 8133 |  |

### 设计模式与编排（agt.harness.patterns）

- 主题导论：完成（8187 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| Workflow 与 Autonomous Agent 的区分（agt.harness.patterns.workflow-vs-agent） | complete | 12910 | 6834 |  |
| Prompt Chaining 与 Routing（agt.harness.patterns.chaining-routing） | complete | 14779 | 7042 |  |
| Parallelization 与 Orchestrator-Workers（agt.harness.patterns.parallel-orch） | complete | 14346 | 6625 |  |
| Evaluator-Optimizer 与反思循环（agt.harness.patterns.evaluator-optimizer） | complete | 12944 | 6644 |  |
| 图编排与确定性边界（agt.harness.patterns.langgraph-orchestration） | complete | 13536 | 7349 |  |

### Harness 评估与可观测性（agt.harness.eval）

- 主题导论：完成（9650 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 终态成功率与任务基准（agt.harness.eval.terminal-success） | complete | 15922 | 8819 |  |
| 可靠性与跨尝试一致性（agt.harness.eval.reliability） | complete | 16754 | 7114 |  |
| 轨迹评估与错误定位（agt.harness.eval.trajectory） | complete | 14701 | 8265 |  |
| 成本、追踪与可观测性（agt.harness.eval.cost-observability） | complete | 17202 | 8098 |  |
| 离线回归与持续评估（agt.harness.eval.regression） | complete | 16448 | 8966 |  |
| 模型—Harness 失效归因与受控消融（agt.harness.eval.attribution） | complete | 9356 | 5391 |  |
| Harness 披露、榜单审计与持续基准（agt.harness.eval.disclosure） | complete | 10984 | 5642 |  |

### 深度研究 Agent（Deep Research）（agt.harness.research）

- 主题导论：完成（9023 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 计划-搜索-阅读-综合循环（agt.harness.research.loop） | complete | 18937 | 9871 |  |
| 开放网络检索与证据收集（agt.harness.research.browse） | complete | 18402 | 9836 |  |
| 报告合成、引用与忠实性（agt.harness.research.synthesis） | complete | 19925 | 10376 |  |
| 深度研究评测与训练（agt.harness.research.eval） | complete | 21481 | 10257 |  |

### 实时语音与全双工 Agent（agt.harness.realtime）

- 主题导论：完成（7703 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 流式语音循环与延迟预算（agt.harness.realtime.arch） | complete | 18486 | 9992 |  |
| 全双工、轮次与打断（agt.harness.realtime.duplex） | complete | 17954 | 9397 |  |
| 语音场景的工具调用与状态同步（agt.harness.realtime.tools） | complete | 17930 | 10426 |  |
| 实时语音评测、体验与安全（agt.harness.realtime.eval） | complete | 18344 | 9886 |  |

### 沙箱、容器与执行环境（agt.infra.runtime）

- 主题导论：完成（12295 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 隔离原语：namespace、cgroup 与 seccomp（agt.infra.runtime.isolation-primitives） | complete | 18730 | 8325 |  |
| 容器与 microVM：安全边界与启动开销（agt.infra.runtime.container-vs-vm） | complete | 18440 | 8375 |  |
| 用户态内核：gVisor 的拦截模型（agt.infra.runtime.userspace-kernel） | complete | 20206 | 8944 |  |
| 运行时加固与权限收缩（agt.infra.runtime.hardening） | complete | 18362 | 8917 |  |
| 执行状态快照、恢复与 fork（agt.infra.runtime.snapshot-restore） | complete | 21632 | 10587 |  |
| 托管执行环境：会话、环境与自托管数据面（agt.infra.runtime.managed-environments） | complete | 10142 | 5293 |  |

### 文件系统、工作区与版本（agt.infra.workspace）

- 主题导论：完成（6178 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 每会话工作区与 overlay 分层（agt.infra.workspace.overlay-layout） | complete | 13809 | 6559 |  |
| 检查点、快照与回滚（agt.infra.workspace.snapshot-rollback） | complete | 13301 | 7180 |  |
| Git worktree 与分支隔离（agt.infra.workspace.git-isolation） | complete | 14198 | 7061 |  |
| 临时目录、配额回收与泄漏防护（agt.infra.workspace.lifecycle） | complete | 14272 | 7380 |  |

### 队列、租约、并发与配额（agt.infra.scheduling）

- 主题导论：完成（7805 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 任务队列与租约语义（agt.infra.scheduling.queue-leases） | complete | 19170 | 10511 |  |
| 分布式锁、fencing token 与脑裂（agt.infra.scheduling.fencing） | complete | 19048 | 10600 |  |
| Worker pool、并发上限与抢占取消（agt.infra.scheduling.worker-pool） | complete | 20068 | 10637 |  |
| 配额、公平共享与限流（agt.infra.scheduling.quota-rate） | complete | 20434 | 11182 |  |

### 状态存储与事件日志（agt.infra.persistence）

- 主题导论：完成（9011 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 状态存储与核心数据模型（agt.infra.persistence.state-model） | complete | 16736 | 7458 |  |
| 事件日志与事件溯源（agt.infra.persistence.event-log） | complete | 12046 | 6087 |  |
| 检查点与幂等键（agt.infra.persistence.checkpoint-idempotency） | complete | 14861 | 7297 |  |
| 并发控制、一致性边界与恢复（agt.infra.persistence.consistency-recovery） | complete | 17554 | 7924 |  |
| 持久执行引擎与确定性重放（agt.infra.persistence.durable-exec） | complete | 16284 | 8172 |  |

### 追踪、审计与成本（agt.infra.observability）

- 主题导论：完成（5999 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 分布式追踪与 Agent span 建模（agt.infra.observability.tracing） | complete | 16404 | 6870 |  |
| GenAI 语义约定与指标（agt.infra.observability.genai-telemetry） | complete | 15624 | 6483 |  |
| 审计日志、脱敏与合规留存（agt.infra.observability.audit） | complete | 13798 | 7645 |  |
| Token 计费、成本归因与预算控制（agt.infra.observability.cost） | complete | 18175 | 8150 |  |

### 工具注册中心与权限网关（agt.infra.tools）

- 主题导论：完成（5944 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 工具注册表与 schema 版本管理（agt.infra.tools.registry-schema） | complete | 14368 | 7153 |  |
| MCP 网关与协议中介（agt.infra.tools.mcp-gateway） | complete | 16912 | 8560 |  |
| 凭证代理与最小权限令牌（agt.infra.tools.credential-broker） | complete | 16080 | 8072 |  |
| 调用策略、审批与风险分级（agt.infra.tools.policy-gate） | complete | 16102 | 8089 |  |

### 多租户与弹性扩缩容（agt.infra.scaling）

- 主题导论：完成（7524 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 多租户模型：租户、项目与命名空间（agt.infra.scaling.tenancy） | complete | 19840 | 9733 |  |
| 弹性扩缩容与冷启动控制（agt.infra.scaling.autoscaling） | complete | 15679 | 7425 |  |
| 会话亲和与有状态调度（agt.infra.scaling.session-affinity） | complete | 14420 | 7438 |  |
| 容量规划、排队与成本权衡（agt.infra.scaling.capacity） | complete | 15358 | 6668 |  |
| 公平调度、隔离等级与噪声邻居（agt.infra.scaling.fair-isolation） | complete | 11088 | 5802 |  |

### 供应链、密钥与网络隔离（agt.infra.security）

- 主题导论：完成（9086 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 依赖固定、镜像与 SBOM（agt.infra.security.supply-chain） | complete | 15188 | 8429 |  |
| 密钥管理与运行时注入（agt.infra.security.secrets） | complete | 16457 | 9112 |  |
| 网络隔离与出网控制（agt.infra.security.network） | complete | 14140 | 8131 |  |
| 运行时威胁模型与攻击面收缩（agt.infra.security.runtime-threat） | complete | 16226 | 9273 |  |
| 工具与 MCP 服务器供应链信任（agt.infra.security.tool-supply） | complete | 14973 | 8723 |  |

### 平台部署与运维（agt.infra.deployment）

- 主题导论：完成（7360 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| SLI、SLO 与错误预算（agt.infra.deployment.slo） | complete | 11839 | 6000 |  |
| 渐进式发布、灰度与回滚（agt.infra.deployment.rollout） | complete | 11619 | 6426 |  |
| 灾备、备份与恢复演练（agt.infra.deployment.disaster-recovery） | complete | 11923 | 6535 |  |
| 变更、值班与事故响应（agt.infra.deployment.operations） | complete | 11385 | 6132 |  |
| 控制面、声明式对账与多云端可移植性（agt.infra.deployment.control-plane） | complete | 11449 | 5993 |  |

### 多 Agent 通信与协议（agt.multi.protocols）

- 主题导论：完成（6674 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 消息模型与结构化格式（agt.multi.protocols.message-model） | complete | 11787 | 6070 |  |
| A2A 与 MCP：Agent 互操作的分工（agt.multi.protocols.a2a-mcp） | complete | 12475 | 6260 |  |
| 消息总线与共享黑板（agt.multi.protocols.bus-blackboard） | complete | 12783 | 7240 |  |
| 投递语义、能力协商与互操作（agt.multi.protocols.interoperability） | complete | 13112 | 7278 |  |
| 协议生态：AG-UI、ACP 与 ANP（agt.multi.protocols.ecosystem） | complete | 12115 | 6850 |  |

### 协作拓扑与角色分工（agt.multi.topology）

- 主题导论：完成（9417 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 中心化编排：Orchestrator 与 Worker（agt.multi.topology.centralized） | complete | 14091 | 6451 |  |
| 层级式组织与角色专精（agt.multi.topology.hierarchical） | complete | 12294 | 7067 |  |
| 去中心化、点对点与角色扮演社会（agt.multi.topology.decentralized） | complete | 12891 | 7138 |  |
| 辩论、专家小组与并行冗余（agt.multi.topology.debate-panel） | complete | 12258 | 6712 |  |
| 群聊、交接与蜂群式协作（agt.multi.topology.group） | complete | 14956 | 7545 |  |

### 规划、协商与冲突解决（agt.multi.coordination）

- 主题导论：完成（8257 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 任务分配：Contract Net 与能力匹配（agt.multi.coordination.task-allocation） | complete | 13753 | 6894 |  |
| 协商、承诺与共享计划（agt.multi.coordination.negotiation） | complete | 13818 | 8006 |  |
| 冲突检测与解决机制（agt.multi.coordination.conflict-resolution） | complete | 14643 | 8279 |  |
| 投票、辩论裁决与共识边界（agt.multi.coordination.consensus） | complete | 16528 | 8180 |  |

### 多 Agent 框架（agt.multi.frameworks）

- 主题导论：完成（8682 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 对话式协调：AutoGen 与 CAMEL（agt.multi.frameworks.conversational） | complete | 14487 | 7309 |  |
| 图与 SOP：LangGraph 与 MetaGPT（agt.multi.frameworks.graph-sop） | complete | 13588 | 7690 |  |
| 角色团队与平台：CrewAI、ChatDev 与 AgentScope（agt.multi.frameworks.role-platforms） | complete | 13463 | 7282 |  |
| 框架抽象比较与选型边界（agt.multi.frameworks.comparison） | complete | 15639 | 7621 |  |

### 通信开销与错误传播（agt.multi.failure）

- 主题导论：完成（9735 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 通信开销与上下文膨胀（agt.multi.failure.token-cost） | complete | 19646 | 9262 |  |
| 错误传播与级联失败（agt.multi.failure.error-propagation） | complete | 20172 | 10046 |  |
| 循环、死锁与活锁（agt.multi.failure.loops） | complete | 18517 | 8782 |  |
| 可靠性模式：验证、仲裁与降级（agt.multi.failure.reliability） | complete | 20361 | 9923 |  |

### 多 Agent 学习与经验迁移（agt.multi.learning）

- 主题导论：完成（8252 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 共享记忆与知识沉淀（agt.multi.learning.shared-memory） | complete | 13555 | 6093 |  |
| 轨迹筛选、经验回放与蒸馏（agt.multi.learning.experience-replay） | complete | 13447 | 6504 |  |
| 协作式多智能体强化学习（agt.multi.learning.marl） | complete | 13730 | 5801 |  |
| 技能迁移、专精与持续学习（agt.multi.learning.transfer） | complete | 14530 | 7378 |  |
| Agentic RL 与多 Agent 训练（agt.multi.learning.agentic-rl） | complete | 15244 | 5991 |  |

### 自我进化与开放式学习（agt.multi.evolve）

- 主题导论：完成（9163 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 自举推理：STaR 与自训练循环（agt.multi.evolve.self-training） | complete | 14623 | 7370 |  |
| 开放式探索与技能库：Voyager（agt.multi.evolve.open-ended） | complete | 16022 | 8279 |  |
| 自修改智能体与达尔文 Gödel 机（agt.multi.evolve.self-modifying） | complete | 17037 | 8887 |  |
| 反馈黑客、漂移与演化风险（agt.multi.evolve.risks） | complete | 16917 | 8861 |  |

### 多 Agent 评估（agt.multi.eval）

- 主题导论：完成（8347 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 协作任务基准与终态评估（agt.multi.eval.task-suites） | complete | 14931 | 7834 |  |
| 过程指标与协作质量诊断（agt.multi.eval.process-metrics） | complete | 15516 | 7660 |  |
| Agent-as-a-Judge 与自动评审（agt.multi.eval.judging） | complete | 14319 | 7628 |  |
| 成本对齐、对照与统计显著性（agt.multi.eval.cost-stat） | complete | 16474 | 7913 |  |

### 涌现行为、社会模拟与安全（agt.multi.emergence）

- 主题导论：完成（7552 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 生成式智能体与社会模拟（agt.multi.emergence.social-sim） | complete | 12458 | 7181 |  |
| 集体行为、规范与群体偏差（agt.multi.emergence.collective） | complete | 13546 | 7020 |  |
| 多智能体风险：共谋、欺骗与协调（agt.multi.emergence.risks） | complete | 12678 | 7631 |  |
| 安全边界、监控与治理（agt.multi.emergence.safety-control） | complete | 14525 | 8666 |  |


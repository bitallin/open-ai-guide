# 岗位能力—知识覆盖与缺口审计

- 日期：2026-12-26
- 对象：40 项能力（AH-C01…AH-C40）映射到 63 个知识主题、289 个知识单元。
- 结论：40/40 项能力具备 ≥2 个已发布主题支撑；63/63 主题状态为 `published`，均有学习目标与检验任务。发现 3 处“能力有要求、主题存在但单元级支撑不足”的深度缺口，已在 `agents` 领域补齐 3 个知识单元；其余边界项记录理由。原 `agent-harness` 路径升级为 6 核心阶段 + 进阶/前沿分组，覆盖全部 63 个职业主题（含先修闭包）。

## 1. 自动覆盖结果

| 检查 | 结果 |
| --- | --- |
| 能力映射到 ≥2 个主题 | 40 / 40 |
| 能力有可观察学习目标 | 40 / 40 |
| 能力有检验任务 | 40 / 40 |
| 能力映射到 ≥1 道面试题 | 40 / 40 |
| 能力归入唯一学习阶段 | 40 / 40 |
| 关联主题已发布 | 63 / 63 |
| 路径（含先修闭包）覆盖职业主题 | 63 / 63 |
| 能力依赖/阶段顺序错误 | 0（92 边：57 硬 / 35 软） |
| 悬空主题/来源/题号/阶段引用 | 0 |
| 职业指南规则校验 | errors 0 / warnings 0 |

## 2. 发现并补齐的缺口

### 缺口 A：Harness 假设与模型协同缺少独立单元

- **发现**：能力 AH-C02（Harness 假设与模型—Harness 协同）、AH-C05（终态成功、预算与退出策略）与 AH-C37（模型升级与 Harness 迁移）要求工程师记录“Harness 在替模型补什么”、在模型升级时验证旧脚手架是否仍必要；`agt.harness.loop` 原 5 个单元覆盖循环、状态机、副作用、预算与代码动作，但缺少把 Harness 设计假设与模型代际变化连起来的机制。
- **处理**：新增单元 `agt.harness.loop.co-design`（《Harness 假设与模型协同》），覆盖假设清单与失效模式、模型×Harness 二维对照、受控消融与交互效应、脚手架简化/删除退出条件、能力探测与升级门禁、成本/延迟重算。同步更新主题页 `loop.md`、`domains/agents.json` 单元摘要/keypoints/来源与阅读顺序。
- **边界**：不训练模型、不规定特定模型的提示模板；聚焦 Harness 侧可验证假设、实验设计和决策记录。

### 缺口 B：模型—Harness 失效归因与受控消融缺少单元级方法

- **发现**：能力 AH-C28（轨迹、遥测与失败归因）、AH-C29（消融、模型—Harness 归因与实验设计）与 AH-C25（故障注入与恢复验证）要求能从轨迹中区分模型、工具、上下文、编排与验证器问题，并设计强对照实验；`agt.harness.eval` 原 5 个单元覆盖终态成功、可靠性、轨迹、成本与回归，但缺少“如何公平归因、如何做消融”的方法与统计边界。
- **处理**：新增单元 `agt.harness.eval.attribution`（《模型—Harness 失效归因与受控消融》），覆盖分层失效分类、任务×模型事实设计、控制变量与交互、配对/分层估计与置信区间、trace/span 证据链、归因陷阱（混杂、选择偏差、预算不对齐）、消融优先级与门禁。同步更新主题页 `eval.md`、`domains/agents.json` 与来源。
- **边界**：不建设完整实验平台或运行代码；强调统计与因果推断所需的假设、数量级与退出条件。

### 缺口 C：Harness 披露、榜单审计与持续基准缺少单元

- **发现**：能力 AH-C27（基准有效性、Harness 披露与污染）、AH-C26（终态成功、可靠性与成本评估）与 AH-C30（回归、灰度与生产 SLO）要求理解为何分数依赖 Harness/预算/环境、如何比较模型/榜单以及如何做去污染持续评估；原 `agt.harness.eval` 对榜单与披露只作零散提及。
- **处理**：新增单元 `agt.harness.eval.disclosure`（《Harness 披露、榜单审计与持续基准》），覆盖披露字段与最小可复现配置、Harness 优势的 model-specific 审计、预算归一化、污染与版本化、持续基准与回归、公众沟通边界。同步更新主题页 `eval.md`、`domains/agents.json` 与来源。
- **边界**：不评价单一厂商榜单排名；强调任何比较都需要披露条件、统计不确定性与可复现配置。

## 3. 单元上限调整说明

知识校验原要求每主题 3–5 个单元。Harness 的 3 个新单元分别与 `agt.harness.loop`（控制假设）和 `agt.harness.eval`（评估/归因/披露）高度耦合；为避免人为拆分主题、割裂“控制—评估—证据”链，采用如下处理：

- 将 `src/lib/knowledge.ts` 的主题单元上限调整为 3–8，同步 `tests/knowledge.test.mjs` 与 `docs/design/11-theory-content-standard.md`；
- 常规主题仍保持 3–5 单元；本次例外为 `agt.harness.loop` 6 单元、`agt.harness.eval` 7 单元；
- `agents` 领域仍为 4 方向 / 42 主题 / 196 单元，`theory-report --domain agents --strict` 与 `agents-audit` 均 0 issues；`validateKnowledge` errors 0 / warnings 0。

## 4. 经审查不需新增主题的边界项

| 能力/要求 | 既有知识支撑 | 判断 |
| --- | --- | --- |
| AH-C06–C10 工具契约、ACI 与协议 | `agt.harness.tools`、`agt.harness.protocols`、`agt.harness.coding`、`agt.infra.tools` | 工具 schema/参数校验、错误分类、ACI、MCP/A2A/Skills 与协议故障已有完整单元；不重复造“工具调用”主题。 |
| AH-C11–C14 上下文、缓存、压缩与工作区 | `agt.harness.context`、`agt.found.memory`、`sys.inf.kvcache`、`agt.infra.workspace` | 上下文预算/压缩/工件/缓存与记忆交接已有支撑；工作区隔离由权限/沙箱与 coding 单元覆盖。 |
| AH-C15–C19 权限、审批、注入、沙箱与凭证 | `agt.harness.permissions`、`ev.safe.*`、`agt.infra.runtime`、`agt.infra.security` | 权限/审批/注入/沙箱/凭证/审计有独立主题与 2024–2026 来源；沙箱引擎实现留在 Infra 边界。 |
| AH-C20–C22、C25 检查点、幂等、取消与故障注入 | `agt.harness.recovery`、`sys.inf.fault`、`ev.res.experiment`、LangGraph/Temporal 文档 | 恢复语义、故障注入与可验证续跑已有完整单元；不新增“持久化”重复主题。 |
| AH-C23、C24、C26、C30 验证、可靠性与回归 | `agt.harness.verification`、`agt.harness.eval`、`ev.eval.agent`、`ev.eval.stats`、`app.product.eval` | 验证器/测试/critic/反馈、终态成功率、pass^k 与回归门禁已有支撑；以场景题检验验证器误判与成本。 |
| AH-C31、C32 编排与子代理 | `agt.harness.patterns`、`agt.multi.*`、`agt.found.planning` | 工作流/自主模式、图编排、条件化多 Agent 与活锁已有完整主题；以判断与设计题检验，不把多 Agent 当默认范式。 |
| AH-C33–C35 Coding/Computer-Use/研究/实时 | `agt.harness.coding`、`agt.harness.computer`、`agt.harness.research`、`agt.harness.realtime` | 领域方向有完整主题；CUA（进阶）与实时/研究（选修）不设全员统一深度。 |
| AH-C36–C40 性能、升级、兼容、选型与运营 | `sys.inf.serving`、`sys.inf.cost`、`ev.res.*`、`app.product.api`、`agt.infra.deployment`、`agt.harness.eval` | 容量/成本、模型迁移、版本兼容、选型与事故响应由系统/评估/平台主题支撑；Harness 侧重点是可迁移语义与证据化取舍。 |

## 5. 残余风险

1. 63 个主题覆盖“单任务执行控制层”；集群调度、多租户平台、云沙箱引擎实现、基座/后训练算法与推理引擎内核只作边界与选修。
2. 组织实践（跨团队协议评审、安全签字、事故沟通、模型升级发布）难以由单一知识主题替代；通过工作流、交付物、场景题与阶段门禁检验。
3. 2025–2026 预印本、协议规范与产品文档（MCP/A2A/Skills、Managed Agents、榜单审计等）迭代快，部分证据未经长期独立复现，需按 `frontier` 观察信号季度复核。
4. 自动校验只能检查结构、引用、覆盖与页面渲染；论证质量、事实正确性与是否过度简化仍需领域专家抽检。
5. 新增 3 个单元为单作者撰写，虽通过结构/公式/表格/链接与内容审计，仍建议后续做独立复核。

## 6. 复核方式

- `npm run career:harness:check`：能力/主题/题号/阶段/来源完整性与路径覆盖。
- `node scripts/theory-report.mjs --domain agents --strict`：agents 领域 196/196 单元完整，issues 0。
- `node scripts/agents-audit.mjs`：结构、长度、公式、表格、链接与重复检查 0 issues / warnings 0。
- `node --input-type=module -e "import {validateKnowledge} from './src/lib/knowledge.ts'; console.log(validateKnowledge())"`：errors 0 / warnings 0。
- `npm run build && npm test`：渲染页面、内部链接、锚点、搜索与断言的最终验证。

# AI 评估与安全工程师职业指南 · 知识缺口审计

## 1. 审计方法

- 以 `src/data/careers/eval-safety-model.json` 的 55 项能力（`ESE-C01`–`ESE-C55`）为左表，逐项检查其 `topics` 是否指向已发布主题，以及主题下知识单元的数量与深度是否覆盖能力陈述、学习目标、检验任务和常见失败。
- 以 `eval-safety` 岗位路径（6 个核心阶段 + 2 个进阶组 + 1 个前沿组 + 先修闭包）为右表，核对 64 个职业关联主题全部可解析、已发布、被路径覆盖或位于先修闭包。
- 再做内容质量审计：运行 `theory-report --domain eval --strict` 与 `eval-audit`，人工抽查是否“只有列表/索引、缺少机制推导/手算/边界”；对缺口回到知识唯一归属方向（`eval` 领域）新增单元，并同步主题页、领域数据与路径。
- 所有能力保留“为什么学、顺序、深度、如何验证、如何组合”的岗位解释；知识正文只在所属主题/单元维护，岗位页不复制正文。

## 2. 能力 × 知识覆盖（55 项）

| 能力 | 领域 | 重要度 | 主题数 | 单元数 | 核心知识主题 |
| --- | --- | --- | --- | --- | --- |
| ESE-C01 评估构念与任务操作化 | 评估科学、测量与基准基础 | must | 3 | 15 | ev.eval.theory, fnd.nlp.tasks, ev.res.method |
| ESE-C02 指标族、聚合与校准 | 评估科学、测量与基准基础 | must | 3 | 16 | ev.eval.theory, ev.eval.stats, ev.eval.benchmarks |
| ESE-C03 统计推断、区间与功效 | 评估科学、测量与基准基础 | must | 3 | 14 | ev.eval.stats, fnd.ml.statistics, fnd.math.probability |
| ESE-C04 心理测量、题目分析与自适应测评 | 评估科学、测量与基准基础 | advanced | 3 | 15 | ev.eval.theory, ev.eval.stats, fnd.ml.statistics |
| ESE-C05 基准设计、审计与生命周期 | 评估科学、测量与基准基础 | must | 3 | 16 | ev.eval.benchmarks, ev.eval.theory, ev.eval.dynamic |
| ESE-C06 污染检测、动态评估与滚动基准 | 评估科学、测量与基准基础 | must | 3 | 14 | ev.eval.dynamic, ev.res.integrity, ev.eval.benchmarks |
| ESE-C07 评测 harness、版本化与可复现配置 | 评估科学、测量与基准基础 | must | 3 | 15 | ev.res.repro, ev.eval.theory, app.product.eval |
| ESE-C08 评估量表、rubric 与标注指南 | 人评、标注与 LLM 裁判 | must | 3 | 14 | ev.eval.human, ev.eval.theory, ev.eval.generation |
| ESE-C09 标注者选择、培训与质量控制 | 人评、标注与 LLM 裁判 | focus | 3 | 14 | ev.eval.human, ev.res.ethics, ev.eval.theory |
| ESE-C10 一致性统计与分歧归因 | 人评、标注与 LLM 裁判 | must | 3 | 13 | ev.eval.human, ev.eval.stats, fnd.ml.statistics |
| ESE-C11 盲评、随机化与偏好聚合 | 人评、标注与 LLM 裁判 | focus | 3 | 15 | ev.eval.human, ev.eval.theory, ev.eval.benchmarks |
| ESE-C12 裁判范式与评分提示设计 | 人评、标注与 LLM 裁判 | must | 3 | 14 | ev.eval.judge, ev.eval.generation, ev.eval.human |
| ESE-C13 裁判偏差、校准与元评估 | 人评、标注与 LLM 裁判 | must | 3 | 16 | ev.eval.judge, ev.eval.stats, ev.res.experiment |
| ESE-C14 多裁判聚合、人工抽检与 RLAIF 风险 | 人评、标注与 LLM 裁判 | focus | 3 | 14 | ev.eval.judge, ev.eval.human, core.posttrain.reward |
| ESE-C15 知识与推理能力评估 | 能力、生成与 Agent 评估 | must | 3 | 13 | ev.eval.benchmarks, fnd.nlp.tasks, core.pretrain.eval |
| ESE-C16 代码、数学与科研能力评估 | 能力、生成与 Agent 评估 | must | 3 | 14 | ev.eval.benchmarks, core.reasoning.verifier, ev.res.automation |
| ESE-C17 长上下文、多语言与事实性评估 | 能力、生成与 Agent 评估 | must | 3 | 13 | ev.eval.context, ev.eval.benchmarks, fnd.nlp.linguistics |
| ESE-C18 开放生成质量与指令遵循评估 | 能力、生成与 Agent 评估 | must | 3 | 14 | ev.eval.generation, ev.eval.human, ev.eval.judge |
| ESE-C19 幻觉、忠实性与引用评估 | 能力、生成与 Agent 评估 | must | 3 | 14 | ev.eval.generation, ev.eval.rag, ev.eval.judge |
| ESE-C20 RAG 检索、归因与端到端评估 | 能力、生成与 Agent 评估 | must | 3 | 14 | app.rag.eval, ev.eval.rag, ev.res.experiment |
| ESE-C21 Agent 环境、轨迹与终态评估 | 能力、生成与 Agent 评估 | must | 3 | 15 | ev.eval.agent, agt.harness.eval, agt.multi.eval |
| ESE-C22 Agent 可靠性、成本与部分完成 | 能力、生成与 Agent 评估 | must | 3 | 13 | ev.eval.agent, agt.found.limits, agt.multi.failure |
| ESE-C23 风险分类、威胁模型与安全政策 | 风险、红队与安全测量 | must | 3 | 16 | ev.safe.harm, ev.safe.governance, ev.eval.theory |
| ESE-C24 偏见、毒性、谄媚与过度拒答评估 | 风险、红队与安全测量 | must | 3 | 13 | ev.safe.harm, ev.eval.generation, core.mm.eval |
| ESE-C25 危险能力与滥用 uplift 评估 | 风险、红队与安全测量 | must | 3 | 14 | ev.safe.capability, ev.safe.harm, ev.eval.benchmarks |
| ESE-C26 越狱评估、自动化红队与多轮攻击 | 风险、红队与安全测量 | must | 3 | 13 | ev.safe.attack, ev.eval.safety, ev.safe.capability |
| ESE-C27 提示注入、投毒、泄露与多模态攻击评估 | 风险、红队与安全测量 | must | 3 | 15 | ev.safe.attack, ev.safe.agent, ev.safe.multimodal |
| ESE-C28 攻击成功率、安全裁判与安全基准 | 风险、红队与安全测量 | must | 3 | 16 | ev.eval.safety, ev.eval.benchmarks, ev.eval.judge |
| ESE-C29 欺骗、评估感知、沙袋与破坏行为评估 | 风险、红队与安全测量 | focus | 3 | 13 | ev.safe.capability, ev.safe.alignment, core.reasoning.limits |
| ESE-C30 隐私、记忆与遗忘评估 | 风险、红队与安全测量 | must | 3 | 14 | ev.safe.privacy, core.pretrain.dedup, core.pretrain.sources |
| ESE-C31 训练期安全与对齐防御评估 | 防御、控制与 Assurance | must | 3 | 15 | ev.safe.defense, core.posttrain.behavior, core.posttrain.theory |
| ESE-C32 护栏、分类器与运行时防御评估 | 防御、控制与 Assurance | must | 3 | 14 | ev.safe.defense, app.product.safety, app.prompt.injection |
| ESE-C33 纵深防御、监控与失败恢复评估 | 防御、控制与 Assurance | focus | 3 | 15 | ev.safe.defense, ev.safe.control, app.product.eval |
| ESE-C34 安全案例、系统卡与 assurance 论证 | 防御、控制与 Assurance | must | 3 | 15 | ev.safe.defense, ev.res.artifact, ev.safe.governance |
| ESE-C35 AI Control 威胁模型与控制评估 | 防御、控制与 Assurance | focus | 3 | 15 | ev.safe.control, ev.safe.capability, ev.safe.agent |
| ESE-C36 监控、CoT 可监控性与审计协议 | 防御、控制与 Assurance | advanced | 3 | 14 | ev.safe.control, core.reasoning.limits, ev.safe.interp |
| ESE-C37 可扩展监督、弱到强与监督可靠性 | 防御、控制与 Assurance | advanced | 3 | 14 | ev.safe.science, ev.safe.alignment, core.posttrain.rlhf |
| ESE-C38 Agent 权限、工具/MCP 与沙箱评估 | Agent 安全、治理与合规 | must | 3 | 16 | ev.safe.agent, agt.harness.permissions, agt.infra.security |
| ESE-C39 计算机使用、多 Agent 与长期自治风险 | Agent 安全、治理与合规 | focus | 3 | 13 | agt.harness.computer, agt.multi.emergence, agt.multi.failure |
| ESE-C40 数据保护、合规评估与隐私工程验证 | Agent 安全、治理与合规 | must | 3 | 14 | ev.safe.privacy, app.product.safety, ev.safe.governance |
| ESE-C41 法规标准映射（EU AI Act/NIST/ISO/OWASP） | Agent 安全、治理与合规 | focus | 3 | 13 | ev.safe.governance, app.product.safety, ev.res.ethics |
| ESE-C42 前沿安全框架、阈值与发布决策 | Agent 安全、治理与合规 | focus | 3 | 15 | ev.safe.governance, ev.safe.capability, ev.safe.defense |
| ESE-C43 第三方评估、外部审计与透明度 | Agent 安全、治理与合规 | must | 3 | 13 | ev.safe.capability, ev.res.artifact, ev.safe.governance |
| ESE-C44 事件响应、漏洞披露与监管报告 | Agent 安全、治理与合规 | elective | 3 | 14 | ev.safe.governance, ev.res.repro, app.product.eval |
| ESE-C45 评测集构建、采样与标注供应链 | 评估平台、数据与发布运营 | must | 3 | 15 | ev.eval.theory, ev.eval.human, ev.res.repro |
| ESE-C46 评测平台、实验追踪与可观测性 | 评估平台、数据与发布运营 | must | 3 | 16 | ev.res.repro, agt.infra.observability, agt.harness.eval |
| ESE-C47 评测访问控制、保密与基准防泄露 | 评估平台、数据与发布运营 | focus | 3 | 14 | ev.eval.dynamic, ev.res.integrity, ev.eval.benchmarks |
| ESE-C48 发布门禁、回归测试与灰度策略 | 评估平台、数据与发布运营 | must | 3 | 14 | app.product.eval, ev.res.experiment, core.posttrain.eval |
| ESE-C49 线上监测、分布漂移与事故回放 | 评估平台、数据与发布运营 | focus | 3 | 13 | app.product.eval, fnd.ml.shift, fnd.ml.causal |
| ESE-C50 评估预算、吞吐与运营 | 评估平台、数据与发布运营 | focus | 3 | 13 | ev.res.repro, app.product.eval, agt.infra.observability |
| ESE-C51 可复现、预注册与统计审读 | 研究诚信、解释证据与技术判断 | must | 3 | 15 | ev.res.repro, ev.res.experiment, ev.res.stats |
| ESE-C52 文献证据分级与基准批判 | 研究诚信、解释证据与技术判断 | must | 3 | 13 | ev.res.literature, ev.res.integrity, ev.eval.benchmarks |
| ESE-C53 可解释性与机制证据评估 | 研究诚信、解释证据与技术判断 | advanced | 3 | 15 | ev.safe.interp, ev.safe.mech, agt.found.limits |
| ESE-C54 评估方法选择与风险—成本权衡 | 研究诚信、解释证据与技术判断 | focus | 3 | 15 | ev.res.experiment, ev.res.scaling, ev.safe.governance |
| ESE-C55 安全政策、行为规范与跨团队决策 | 研究诚信、解释证据与技术判断 | focus | 3 | 14 | ev.safe.governance, ev.res.ethics, ev.safe.alignment |

## 3. 知识缺口与补齐记录

审计发现 6 处“能力有要求、主题有目录，但现有单元深度不足以支撑推导、实验与专业判断”的缺口，全部回补到 `eval` 域原有主题下，未新建主题，也未改变主题归属：

| 新知识单元 | 所属主题 | 内容与补齐理由 |
| --- | --- | --- |
| `ev.eval.theory.psychometrics` | `ev.eval.theory` | 心理测量、项目反应理论（IRT）与题目分析：难度/区分度/猜测参数、信息量、测验特征曲线、自适应测评与分数等值；支撑 ESE-C04/C10 及“指标分数不是能力真值”的测量判断。 |
| `ev.eval.judge.aggregation` | `ev.eval.judge` | 多裁判聚合、判定方差与噪声底：组内/组间方差、顺序与批次效应、加权/多数/贝叶斯聚合、方差缩减与成本、残余相关偏差；支撑 ESE-C13/C14 的裁判元评估与聚合设计。 |
| `ev.eval.dynamic.continuous` | `ev.eval.dynamic` | 连续基准、时间切分与基准完整性：滚动评测、私有/留出集、污染探针、版本化与退役、基准漂移/饱和、运行预算；支撑 ESE-C05/C06/C47 与 F4。 |
| `ev.eval.safety.agentic` | `ev.eval.safety` | 多轮、Agentic 与自适应红队评估：威胁模型、攻击预算、多轮状态、工具/环境交互、自动红队搜索、成功判据与 ASR 汇总、抽检误差；支撑 ESE-C26/C27/C28 与 F6。 |
| `ev.safe.defense.case` | `ev.safe.defense` | 安全案例、Assurance 论证与前沿安全框架：声明—证据—假设—反证结构、残余风险、动态更新/失效条件、阈值与独立复核、系统卡与外部审计接口；支撑 ESE-C34/C42/C48 与 F5/F8。 |
| `ev.safe.agent.cua` | `ev.safe.agent` | 计算机使用 Agent 的安全评估与权限控制：屏幕/浏览器/桌面攻击面、不可信内容到工具调用链、最小权限/确认/沙箱、轨迹审计与不可逆操作阻断；支撑 ESE-C38/C39 与 F6。 |

除此之外，其余能力均有 2–3 个已发布主题支撑，主题下单元均满足 eval 理论严格门禁（≥6000 非空白字符、≥1200 汉字、≥5 公式、≥2 表格、≥1 代码块、≥2 内部链接、≥2 来源、九类标题与证据类型标记）。

## 4. 路径升级与覆盖验证

- `eval-safety` 路径原为 4 阶段 / 26 核心主题；本次升级为 **6 个核心阶段 / 54 个核心主题**：`measurement-foundations`（10）、`human-judge-specialized-eval`（11）、`risk-redteam-safety`（11）、`defense-control-privacy`（6）、`agent-security-governance`（8）、`research-integrity-judgment`（8）；另有 2 个进阶组（评估科学/证据综合/形式验证 3 主题；可解释性/机制证据/高级控制安全 2 主题）、1 个前沿组（评估失效/策略行为/涌现风险 3 主题）与 16 道面试重点。
- `node scripts/recompute-path-prereqs.mjs` 重算先修闭包；`validateKnowledge` errors 0 / warnings 0；`scripts/knowledge-report.mjs` 统计 228 主题 / 1,048 单元 / 1,666 来源、路径覆盖 100%。
- 64/64 个职业关联主题被 `eval-safety` 路径或先修闭包覆盖，全部状态为已发布；`pathAligned=64`、`allTopicsPublished=true`。
- `node scripts/theory-report.mjs --domain eval --strict --write-coverage`：expected 201 / present 201、topics 34/34、units 163/163、issues 0；`node scripts/eval-audit.mjs`：issues 0 / warnings 0，长度 min 7,874 / median 14,610 / max 30,989。
- 路径阶段约束修复记录：初版把 `core.posttrain.rlhf`、`core.posttrain.theory` 放入 `defense-control-privacy`、把 `agt.multi.emergence` 放入 `agent-security-governance`，导致硬先修顺序/前沿重复告警；已把前两者留在先修闭包、删除核心阶段中的重复项与前沿重复项，重算闭包后通过。此调整不降低能力覆盖，因为相关主题仍由先修闭包覆盖且在职业指南中保留知识映射。

## 5. 剩余缺口与边界

- 本指南按任务要求只建设理论、分析、推导与判断能力，不包含可运行工程代码、Demo 或真实系统压测；能力检验任务以“可复现实验设计、手算、对比报告、审查备忘录”的形式给出。
- 30 条官方岗位样本集中在 2026-12 可访问的前沿实验室、评估服务商与企业产品公司官方渠道；不能覆盖全部地区与公司，企业特定条件已在 `sources` 页与 `research-log.md` 中与行业通用能力分开。
- 评估感知/沙袋、欺骗与可扩展监督证据、多模态注入、动态 assurance 的前沿实践仍在快速演进，以“观察/试点 + 开放问题 + 复评信号”标注，不写成稳定标准；后续若新增 eval 单元，会改变共享主题单元数与其他指南的单元总数断言，需要同步测试。

# Agent Harness 权限与恢复主题 独立复核报告

- 复核日期：2026-12-25
- 复核范围：`agt.harness.permissions`（主题页 `src/content/handbook/agents/harness/permissions.md` + 5 个单元页）与 `agt.harness.recovery`（主题页 `src/content/handbook/agents/harness/recovery.md` + 5 个单元页），共 12 个文件
- 复核方法：完整通读全部 12 个文件；运行 `node scripts/check-agents-topic.mjs`（两个主题）与 `node scripts/agents-audit.mjs`；用 node 复算全部手算示例；核对 `agents.json` 的 keypoints/单元顺序/来源与 `sources.json` 元数据；对 arXiv abs/API、Crossref、ACL Anthology 做联网抽查（核验日期 2026-12-25）
- 统计：单元页 10 个；非空白字符约 151,083（单元 133,775 + 主题页 17,308）；汉字约 79,125（单元 72,016 + 主题页 7,109）

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| agt.harness.permissions | least-privilege | Pass with fixes | 来源标注（ToolPrivBench、MCP Security Survey 实际已发表，见 2.0）；`E=Over(t)` 与收益 `b_s` 的定义措辞矛盾（minor）；ToolPrivBench 具体归因待复核（minor） |
| agt.harness.permissions | approval | Pass with fixes | 来源标注（CaMeL 实际为 SaTML 2026，见 2.0）；误拒阈值未解出闭式、符号表缺 `s/K` 且多列 `V`（minor） |
| agt.harness.permissions | untrusted | Pass with fixes | 来源标注（CaMeL、Protocol Exploits、MCP Security Survey 实际已发表，见 2.0） |
| agt.harness.permissions | sandbox-boundary | Pass with fixes | 来源标注（MCP Security Survey 实际已发表，见 2.0）；对 AI Code Sandboxes 的“排序/得分”表述与该文摘要不符（minor） |
| agt.harness.permissions | guardrails | Pass with fixes | 来源标注（MCP Security Survey，见 2.0）；伪代码 block 分支跳出内层循环后仍执行工具（major） |
| agt.harness.recovery | checkpoint | Pass with fixes | 来源标注（mcp-faults-2026 实际为 NeurIPS 2026，见 2.0）；keypoint“阶段边界”仅一句带过（minor） |
| agt.harness.recovery | idempotency | Pass with fixes | 来源标注（mcp-faults-2026，见 2.0）；服务端伪代码对 `failed` 记录未处理，`goto 1` 会死循环（major） |
| agt.harness.recovery | retry-lease | Pass with fixes | 来源标注（mcp-faults-2026，见 2.0）；心跳只在成功分支停止，失败/放弃路径遗留续租（major） |
| agt.harness.recovery | pending-actions | Pass with fixes | 来源标注（mcp-faults-2026，见 2.0）；恢复伪代码跳过探测、对未执行/失败动作排补偿，与补偿定义矛盾（major） |
| agt.harness.recovery | durable-failure | Pass with fixes | 来源标注（mcp-faults-2026，见 2.0）；`R` 的“重试次数/尝试次数”口径与 idempotency 单元不一致（minor） |

**总评**：两个主题均无 blocker（全部手算数字复算一致、全部 keypoints 实质覆盖、九类认知要素齐全、门禁 count 0）；但存在 1 组跨单元来源证据等级错误与 4 处伪代码逻辑错误，需修复后验收。两主题结论均为 **Pass with fixes**。

## 2. 逐单元发现

### 2.0 跨单元来源元数据核验（重要）

正文标注与当前 `sources.json` 的 `venue`/`note` 基本一致（均按“预印本/arXiv”或“综述/预印本”描述），因此逐字对照 `sources.json` 不会报错；但 2026-12-25 联网核验发现以下 5 条来源已有正式发表/接收记录，`sources.json` 元数据滞后，导致正文多处证据等级与“预印本尚未经过同行评议”类警示语不成立。需同步更新 `sources.json`、`agents.json` 的 `frontier.kind` 与全部正文标注。

| 来源 ID | 正文/数据现状 | 实际核验结果（2026-12-25） | 证据 | 需修改处 |
| --- | --- | --- | --- | --- |
| `camel-2025` | “预印本，arXiv 2025” | **2026 IEEE SaTML（SaTML 2026）**，2026-03，DOI `10.1109/SATML68715.2026.00040` | Crossref 记录；标题/作者一致 | 改为“同行评议，SaTML 2026（arXiv 2025）”；`permissions.md:70,99`、`approval.md:243`、`least-privilege.md:227,249`、`untrusted.md:15,92,214,240` |
| `toolpriv-2026` | “预印本，arXiv 2026” | **Findings of EMNLP 2026**，2026-10，DOI `10.18653/2026.findings-emnlp.2059` | ACL Anthology `2026.findings-emnlp.2059`；Crossref | 改为“同行评议，Findings of EMNLP 2026（arXiv 2026）”；`permissions.md:72,98`、`least-privilege.md:15,112,223,247` |
| `mcp-security-survey-2025` | “综述/预印本，arXiv 2025” | **ACM TOSEM**，2026-09-16，DOI `10.1145/3796519` | Crossref 记录；标题/作者一致 | 改为“同行评议期刊综述，ACM TOSEM 2026（arXiv 2025）”；`permissions.md:70,100`、`least-privilege.md:225,248`、`untrusted.md:216,242`、`sandbox-boundary.md:240`、`guardrails.md:15,223,248` |
| `prompt-injection-protocol-2025` | “综述/预印本，2025” | **ICT Express（Elsevier）**，2026-04，DOI `10.1016/j.icte.2025.12.001`；arXiv 注释“The paper is published in ICT Express (Elsevier)” | Crossref；arXiv API comment | 改为“同行评议期刊综述，ICT Express 2026（arXiv 2025）”；`permissions.md:70,100`、`untrusted.md:15,41,181,216,241` |
| `mcp-faults-2026` | “预印本，2026，arXiv:2610.32555” | **NeurIPS 2026（poster）**；arXiv 注释“Accepted at NeurIPS 2026 (poster)” | arXiv abs 页 comments | 改为“会议/同行评议，NeurIPS 2026（arXiv:2610.32555）”；`recovery.md:58,76`、`checkpoint.md:186,190,212`、`idempotency.md:215,219,240`、`retry-lease.md:221,225,246`、`pending-actions.md:73,226,230,251`、`durable-failure.md:15,62,219,221,242` |

数据同步点：`src/data/knowledge/sources.json` 的 `mcp-faults-2026`（:216）、`toolpriv-2026`（:305）、`camel-2025`（:592）、`mcp-security-survey-2025`（:14628）、`prompt-injection-protocol-2025`（:14639）的 `venue`/`note`（及必要时的 `year`）；`src/data/knowledge/domains/agents.json` 的 permissions frontier `kind`（:2383、:2395，更新后两项均可改为“同行评议”）与 recovery frontier `kind`（:2530，改为“会议/预印本”或“会议”）。

**特别注意**：`recovery.md:76` 的“预印本尚未经过同行评议，具体数值需回原文核对”在 mcp-faults-2026 已被 NeurIPS 2026 接收后是错误表述；应改为“具体故障比例、模型与数值结果以论文原文为准”（同行评议不改变“配置相关”的提醒，但不能再写“尚未经过同行评议”）。其余来源（AgentDojo、InjecAgent、Guardrails 立场论文、NeMo Guardrails、ToolEmu、AI Code Sandboxes、Temporal/Stripe/Kubernetes/LangGraph/OpenAI/Anthropic 文档）的标注与核验一致；AI Code Sandboxes 未检索到正式发表记录，仍按预印本标注合理。

### agt.harness.permissions.least-privilege 最小权限与工具授权

- [major] 见 2.0：`least-privilege.md:15,112,223,247-248` — “2026 年的预印本 ToolPrivBench”“MCP 安全综述……综述/预印本，arXiv 2025” → 两文实际分别为 Findings of EMNLP 2026 与 ACM TOSEM 2026；按 2.0 统一修改标注与“由于它是预印本”类警示语。
- [minor] `least-privilege.md:80` — 原文“设任务真正需要的集合为 $\mathrm{Req}(t)$，额外授予的 scope 集合为 $E=\mathrm{Over}(t)$。对每个额外 scope $s\in E$……当任务确实需要它时，带来完成任务的收益 $b_s$” → 若 $s\in E=G(t)\setminus\mathrm{Req}(t)$，则按定义任务不需要它，与“任务确实需要它时带来收益”矛盾；示例二又用 $p_s$ 表示“任务确实需要它”的概率。建议把 $s$ 定义为候选 scope（$s\notin G(t)$）、$b_s=p_sV$ 为“任务需要它的期望收益”，或明确 $E$ 是“需求不确定下的候选额外 scope”，不要与事后 $\mathrm{Over}(t)$ 混用。
- [minor，需主代理复核] `least-privilege.md:15` — “工具描述、任务措辞与模型先验会让它偏好能力更强、步骤更少的工具” → arXiv 摘要只确认“过度权限选择在主流 Agent 中常见、被瞬时故障放大；通用安全对齐不能可靠迁移、提示级控制缓解有限”，未在摘要中给出这三个具体成因；建议核对原文后再保留，或改为“可能来自……”并标注为解释性推测。
- 未发现其他需修复问题。**亮点**：凭据泄漏概率与暴露窗口、三组 scope 收益—风险判定、过度权限期望损失三组手算全部复算一致；能力闭包 $L(G)$、凭证代理、权限等级表、路径规范化/网络白名单、授权判定伪代码与复杂度说明完整；7 条误区都说明了假设被破坏后的现象。

### agt.harness.permissions.approval 审批与人类确认

- [major] 见 2.0：`approval.md:243` — “CaMeL……预印本，arXiv 2025” → 实际为 SaTML 2026 同行评议论文，改为“同行评议，SaTML 2026（arXiv 2025）”。
- [minor] `approval.md:43-53,79-87` — 符号表列了 $V$“任务成功价值（用于误拒分析）”，但误拒推导使用的是未列出的 $s$（误拒概率）与 $K$（误拒损失），$V$ 全文未再使用；且 `:85` 写作 $p>\frac{c+(1-p)sK}{rL}$，右侧仍含 $p$，不是解出的阈值。建议补列 $s,K$（或令 $K=V$ 并删去重复符号），并给出闭式 $p>\frac{c+sK}{rL+sK}$。
- 未发现其他需修复问题。**亮点**：审批阈值 $p^*=c/(rL)$、确认疲劳 $r(n)>c/(pL)$、批量条件 $c(1-1/k)>(r-r_b)pL$、指数响应超时四组推导与算例全部复算一致（含 84.25%、3.30%）；审批负载/摘要绑定/状态机/恢复再校验、LangGraph interrupts 恢复重跑与幂等注意点、Agents SDK guardrails 与审批的分工都写得具体；8 条误区覆盖了“审批越细越安全”“审批替代幂等/沙箱”等真实失效。

### agt.harness.permissions.untrusted 不可信输入与提示注入

- [major] 见 2.0：`untrusted.md:15,41,92,181,214,216,240-242` — “CaMeL……预印本”“Protocol Exploits……综述/预印本”“MCP Security Survey……综述/预印本” → 三文实际分别为 SaTML 2026、ICT Express 2026、ACM TOSEM 2026；统一修改。
- 未发现其他需修复问题。**亮点**：形式化安全目标 $\forall D,\ a=\pi(T,D)\in\mathcal{A}_{\text{allow}}(T)$、能力/数据流检查 $\mathrm{Req}(a)\subseteq\bigcup C(v)$、可达动作集合 $\mathcal{A}_{\text{reach}}(D)$ 定义清楚；CaMeL 双模型/能力标签/解释器边界与代价讲得准确；多层防御残余风险/误报公式与 1/2/3 层、自适应 $r=0.5$ 算例全部复算一致；CaMeL 隔离成本 16 s / 0.024 USD 复算一致；三张对比表与 7 条误区到位。

### agt.harness.permissions.sandbox-boundary 沙箱与安全边界

- [major] 见 2.0：`sandbox-boundary.md:240` — “MCP 安全综述……综述/预印本，arXiv 2025” → 实际为 ACM TOSEM 2026；修改标注。
- [minor] `sandbox-boundary.md:101,211` — “具体引擎的得分与结论需按论文原文核对，不能把某一篇预印本的排序当作长期选型结论” → AI Code Sandboxes 摘要明确“no overall ranking is proposed”，只报告 per-axis orderings、per-product portraits 与 threat-model qualification matrix；文中“得分/排序”会让人误以为该文给出了总体评分或排名。建议改为“各轴排序与逐产品画像需按原文核对；论文明确不给出总体排名，不能把某一轴排序当作长期选型结论”。
- 未发现其他需修复问题。**亮点**：策略/沙箱联合概率 $p_a(1-d_p)(1-d_s)(1-d_e)$ 与 10,000 任务期望（0.4/20/4 次）复算一致；CPU/工具成本上界 1.0033 USD、无限制 200 USD/2.78 h 复算一致；污染概率 18.16% 与快照开销 6.25%/20% 复算一致；文件系统/网络/进程/资源/生命周期/凭据六控制面与引擎对比表、可丢弃环境伪代码完整；8 条误区都指向具体配置错误。

### agt.harness.permissions.guardrails 运行时护栏与输出校验

- [major] 见 2.0：`guardrails.md:15,223,248` — “MCP 安全综述……综述/预印本，arXiv 2025” → 实际为 ACM TOSEM 2026；修改标注。
- [major] `guardrails.md:120,123` — 伪代码在工具调用层写：
  `12 if d == block: x' ← x' + tool_error(d.reason); break`，随后 `15 obs ← execute(a); x' ← x' + obs`。`break` 只跳出 `for g in G_tool` 内层循环，缩进回到 `if a is tool_call` 层后仍会执行 `execute(a)`，即被护栏 `block` 的工具调用仍被执行，与正文“block：拒绝并把结构化错误返回给模型”直接矛盾。建议增加 `blocked ← true` 标志并在执行前判断（`if not blocked: execute(...)`），或 `block` 分支直接 `continue` 到 agent_loop 下一轮；同时明确输出层 `block` 的 `retry` 有次数上限（正文 :138 已说明，伪代码 :128 未体现）。
- 未发现其他需修复问题。**亮点**：$C(\theta)$ 求导与最优阈值 $f_m/f_b=(1-p)K/(pL)$、基率精确率、A/B 工作点成本、延迟预算（780 ms/5.78%、4,000 ms/29.6%）全部复算一致；三层护栏职责、声明式策略/可编程 rail/LLM 裁判/Schema 校验对比、8 条误区都具体；延迟公式与复杂度结论正确。

### agt.harness.recovery.checkpoint 检查点与事件日志

- [major] 见 2.0：`checkpoint.md:186,190,212` — “2026 年预印本……预印本，2026，arXiv:2610.32555” → 实际为 NeurIPS 2026 poster；修改标注与警示语。
- [minor] `checkpoint.md:90,216` — keypoint 要求“检查点粒度权衡：每步或阶段边界，平衡存储与重做代价”，但正文只在 `:90` 末尾一句“实际选择还要叠加存储约束、检查点写入抖动与任务阶段边界”，`:192` 开放问题提到“按任务阶段自适应调整”；对“阶段边界检查点”（如在不可逆动作前、审批/计划阶段结束处强制检查点）没有展开。建议补一小段/对照表：固定每 $k$ 条 vs 阶段边界强制检查点（不可逆动作前加密、只读探索期放疏），说明与 $k^*$ 模型的关系。
- [nit] `checkpoint.md:127` — 伪代码 `else: escalate(a, reason="indeterminate")` 同时覆盖“探测结果 ABSENT 但不可重试”的情况，原因标签应为 `absent_not_retryable` 而非 `indeterminate`；建议拆分分支。
- 未发现其他需修复问题。**亮点**：事件溯源重放公式与确定性条件清楚；摊还/崩溃加权成本推导、$k^*=\sqrt{2C_{\text{cp}}/(p_c c_e)}$、SLO 上界与 2,000 步存储/恢复算例（k=400/390、1.0 ms/步、585 ms、损坏回退 2.285 s）全部复算一致；LangGraph 与 Temporal 的边界（库级检查点 vs 跨服务持久执行、外部副作用仍靠幂等/对账）写得准确；6 条误区到位。

### agt.harness.recovery.idempotency 操作 ID 与幂等

- [major] 见 2.0：`idempotency.md:215,219,240` — mcp-faults-2026 标为“预印本” → 实际 NeurIPS 2026；修改。
- [major] `idempotency.md:103-108` — 服务端去重伪代码：
  `2 if rec exists: 3 if rec.request_hash ≠ request_hash: return CONFLICT 4 if rec.status == completed: return rec.response 5 if rec.status == in_progress: return IN_PROGRESS(retry_after) 6 try: store.insert_if_absent(...) 7 except KeyExists: goto 1`。若记录存在且状态为 `failed`（或 `unknown`，正文 `:115` 明确会 `store.fail(key,e)` 保存失败/未知），第 4、5 行都不命中，落到第 6 行 `insert_if_absent` 再次失败、`goto 1`，形成无限循环；且正文说“重复请求返回同一结果”的失败缓存路径没有实现。建议在 `if rec exists` 内补 `if rec.status == failed: return rec.response`（或按接口语义重抛缓存错误），并确保 `goto 1` 只在并发插入竞争时重试、有界退出。
- 未发现其他需修复问题。**亮点**：超时窗口重复期望 $Rqe$、64/128 位键碰撞、重试成功概率/期望尝试、保留窗口不等式、存储估算全部复算一致（280 次、5,600 元、2.7e-6、1.5e-25、0.9744/1.624、0.936/1.56、4.88 MB）；原子占键、参数哈希、TTL 与五种操作类型表清楚；6 条误区具体。

### agt.harness.recovery.retry-lease 重试、租约与对账

- [major] 见 2.0：`retry-lease.md:221,225,246` — mcp-faults-2026 标为“预印本” → 实际 NeurIPS 2026；修改。
- [major] `retry-lease.md:124,130-134,137` — 伪代码 `4 token ← t.fencing_token; start_heartbeat(...)`，但 `stop_heartbeat()` 只出现在成功分支 `10 commit_result(t, r); stop_heartbeat(); break`；`12 permanent(e): mark_failed; break`、`13 ambiguous(e): probe_or_mark_unknown; break`、`14 attempt == max_attempts: release(t); break` 都没有停止心跳。结果是失败/放弃的任务仍被心跳续租，租约不会按预期过期、其他 worker 无法接管；若 `mark_failed`/`release` 未隐含停心跳，这是活性 bug。建议用 `try/finally` 或统一退出路径确保所有分支调用 `stop_heartbeat()`；另外 `17 if not lease_valid(t, token): abandon(t)` 在成功 `commit_result` 之后也可能因租约过期调用 `abandon(t)`，应只对未提交结果执行放弃，或让 `commit_result` 以 fencing token 校验。
- 未发现其他需修复问题。**亮点**：完全抖动期望等待（7.75 s、75.75 s、固定 15.5/151.5/511.5 s）、重试成功概率（0.9919/1.417、0.7599/2.533、0.3439/3.439）、租约重叠 $m e^{-T/m}$（0.040 s/1.13 s）、对账收敛（4 轮/40 s、4.44 轮/44.4 s）全部复算一致；fencing token、水平触发 vs 边沿触发、Kubernetes controller 与 Agent 的差异、6 条误区都具体。

### agt.harness.recovery.pending-actions 未决动作与崩溃一致性

- [major] 见 2.0：`pending-actions.md:73,226,230,251` — mcp-faults-2026 标为“预印本” → 实际 NeurIPS 2026；修改。
- [major] `pending-actions.md:142,148,150-151` — 启动恢复伪代码：
  `2 if a.deadline passed and a.compensation: mark_for_compensation(a); continue` 在未探测外部状态时就标记补偿；`8 else: transition(a, failed); enqueue_compensation(a)` 对 `ABSENT`（明确未执行）且不可重试的动作排补偿；`10-11 for a ... where a.status == failed and a.compensation ...: enqueue_compensation(a)` 对失败动作本身排补偿。这与本单元定义 `:52`“对已确认的动作 $a_i$ 定义补偿动作……按逆序执行 $\bar a_{k-1},\dots,\bar a_1$（跳过未确认或明确未执行的动作）”以及 `:48`“`unknown` 不得直接重试，必须先探测”直接矛盾。建议：① 删除 `:142` 的免探测分支，deadline 到期也必须先探测；② 补偿对象改为流程中**已确认执行**的前驱动作（逆序），不要对 `ABSENT`/`failed` 动作本身排补偿；若 `enqueue_compensation(a)` 本意是触发整条流程的补偿，应显式传入流程/前驱集合，避免歧义。
- 未发现其他需修复问题。**亮点**：Little 法则在途动作 $500/3600\times0.205=0.0285$（约 35 h 一次）与 0.833 算例、探测/重试阈值 $p^*=c_{\text{probe}}/(q c_{\text{dup}})$ 与 6/100/1.01/0.2 元算例、四步补偿期望 0.08396 与至少一步失败 0.1855、人工挂起升级 30/10 个/天全部复算一致；五状态生命周期、探测三结果、补偿逆序/幂等/不可逆限制、挂起记录与到期策略表完整；7 条误区具体。

### agt.harness.recovery.durable-failure 故障注入与恢复测试

- [major] 见 2.0：`durable-failure.md:15,62,219,221,242` — mcp-faults-2026 标为“预印本”，`:62` 写“该论文为 2026 年预印本”，`:219` 写“一篇 2026 年预印本” → 实际 NeurIPS 2026 poster；统一修改。
- [minor] `durable-failure.md:57,117-121` 与 `idempotency.md:54,67,165` — 同一符号 $R$ 在 idempotency 中定义为“最大重试次数（即最多 $R+1$ 次尝试）”（$R=3$ 得 0.9744），在 durable-failure 中“重试 $R$ 次可恢复概率 $1-(1-p)^R$”实际按“共 $R$ 次尝试”使用（$R=3$ 得 0.936，并加注“把首次尝试也计入重试序列时可相应调整下标”）。数值本身都正确，但跨单元口径不一致；建议统一为“最大尝试次数 $A$”或明确 $R$ 是重试次数并在 durable-failure 用 $1-(1-p)^{R+1}$。
- [nit] `durable-failure.md:142-143` — 指标定义 `:41` 说 $t_0$ 是注入时刻，伪代码在 `inject_fault(...)` 之后才 `t0 ← now()`；建议把 `t0` 放到 `inject_fault` 前，或把定义改为“注入完成时刻”。
- 未发现其他需修复问题。**亮点**：3×5×3×2=90（加顺序 180）矩阵、1,800 次/15 h/360 元、样本量 149/299、$0.97^5\approx0.859$、重复率 0.4%±1.96×0.141%=[0.12%,0.68%]、规则三 0.15%、7.5 s 恢复时延、$R\ge5.03$ 取 6 全部复算一致；故障类型/崩溃点/指标定义、协议层/工具层/进程层分工、模型与 harness 对照实验设计具体；7 条误区到位。

## 3. 主题页发现

### `src/content/handbook/agents/harness/permissions.md`

- [major] 见 2.0：`:70,72,98,99,100` 把 CaMeL、Protocol Exploits、MCP Security Survey、ToolPrivBench 分别标为“预印本/综述预印本”，需随 2.0 统一更新；`:70` 的阶段“2024–2025”可在正式发表年后微调（如 CaMeL SaTML 2026、ToolPrivBench Findings of EMNLP 2026）。
- [minor] `permissions.md:56-57` — SVG 箭头路径异常：`M202 84 V70 H270`、`M354 84 V70 H420` 的终点 $(270,70)$、$(420,70)$ 悬在上下两排框之间（上排框底为 $y=66$，下排框顶为 $y=88$），并未连到任何框；`M202 74 V70 H270` 与前者重复，产生重复箭头/重叠线段。图中框体、文字与图注一致，XML 合法，但连接关系与 `<desc>` 的“策略判定→审批→沙箱→工具、不可信输入/护栏/输出校验在上层”不完全对应。建议改为 1→3（如 `M202 84 V66`）、2→5（`M354 84 V66`）、4→输出校验（`M510 84 V66`）或删除悬空路径并去重。
- 结构与导航：七块结构齐全（模块问题/学习目标、知识树、演进位置、先修/关联/岗位、学习路线与成果、研究前沿、阅读顺序与检查方式）；链接本主题全部 5 个单元（表格、路线、阅读顺序多处），并有 tools/loop/recovery/context/verification/infra.security/app.prompt.injection/ev.safe.*/app.prompt.structured/eval 等跨主题链接与 `branch/story/path` 链接；22 个 source 链接；不是单元摘要拼接，有“四对矛盾、三组张力”的综合。
- [nit] 学习成果列了 5 条（content-brief 建议 2–4 条）；非空白字符 9,918，高于主题页目标 3,000–6,000（下限 2,500）。内容均为综合与导航、未见注水；如需控制篇幅可压缩演进阶段/前沿条目，但非阻断。

### `src/content/handbook/agents/harness/recovery.md`

- [major] 见 2.0：`:58,76` 把 mcp-faults-2026 标为“预印本，2026，arXiv:2610.32555”，`:76` 还写“预印本尚未经过同行评议”；实际为 NeurIPS 2026 poster，需改为“会议/同行评议，NeurIPS 2026（arXiv:2610.32555）”，并删除“尚未经过同行评议”。
- [minor] `recovery.md:58` — “2026 年的预印本（MCP 故障注入研究，预印本，2026）则提醒：扩大模型规模并不能买到故障容忍” → 论文摘要的结论限定在“所测两个 gpt-oss 骨干（20B/120B）与三种 agent 栈”；建议改为“在其测试的两个 gpt-oss 骨干与三种 agent 栈上，扩大规模未带来故障容忍”，或保留“标题主张”措辞。
- 结构与导航：七块结构齐全；链接本主题全部 5 个单元；先修/关联/跨域（loop/tools/context/recovery 内部、infra.persistence、infra.scheduling、sys.train.cluster、verification、eval、protocols）与岗位路径清楚；SVG 结构合法（5 个单元框 + 下方横向覆盖虚线框），与图注/正文一致；11 个 source 链接；学习路线 A/B/C 与检查方式具体；不是单元摘要拼接。
- [nit] 学习成果列了 5 条；非空白字符 7,390，高于主题页目标 3,000–6,000；内容为综合/导航，无注水。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| least-privilege | 无 | 无（九要素齐全；来源等级需按 2.0 修正） | 与 approval/untrusted/sandbox/guardrails 边界清楚；`E=Over(t)` 定义措辞需澄清（见 2） |
| approval | 无 | 无（来源等级需按 2.0 修正） | 与 pending-actions 在“人工挂起/过期”有视角重叠（审批请求/摘要/状态机 vs 动作生命周期/补偿/挂起记录），无长段复制、无矛盾 |
| untrusted | 无 | 无（来源等级需按 2.0 修正） | 与 sandbox/guardrails/least-privilege 边界清楚；“能力/数据流”与 least-privilege 的“能力闭包”互补 |
| sandbox-boundary | 无 | 无（来源等级需按 2.0 修正） | 与 untrusted/guardrails/least-privilege 边界清楚；AI Code Sandboxes 表述需按 2 修正 |
| guardrails | 无 | 无（来源等级需按 2.0 修正；伪代码逻辑有 major） | 与 untrusted/sandbox/approval 边界清楚；工具层护栏与 least-privilege scope 检查互补 |
| checkpoint | 无；keypoint“每步或阶段边界”中“阶段边界”仅一句带过（minor） | 无（来源等级需按 2.0 修正） | 与 idempotency/retry-lease/pending-actions 边界清楚；与 context.memory-handoff、infra.persistence 分工明确 |
| idempotency | 无 | 无（来源等级需按 2.0 修正；伪代码逻辑有 major） | 与 checkpoint/retry-lease/pending-actions 边界清楚；`R` 口径与 durable-failure 不一致（minor） |
| retry-lease | 无 | 无（来源等级需按 2.0 修正；伪代码逻辑有 major） | 与 idempotency/pending-actions/checkpoint 边界清楚；Kubernetes/Temporal 对照准确 |
| pending-actions | 无 | 无（来源等级需按 2.0 修正；伪代码逻辑有 major） | 与 approval 在人工挂起有视角重叠但无矛盾；补偿/探测/生命周期内容实质 |
| durable-failure | 无 | 无（来源等级需按 2.0 修正） | 与 checkpoint/idempotency/retry-lease/pending-actions 边界清楚；`R` 口径 minor；模型/harness 分离评估具体 |

补充：① 10 个单元均实质具备问题动机、定义假设、推导机制、手算示例、对比权衡、边界反例（6–8 条误区）、前沿（2024+ 来源 + 争议/开放问题）、自测（3–4 题带要点）、来源与覆盖边界；未发现空泛管理话术或模板化堆砌。② 跨单元边界段存在样板化重复（如 `sandbox-boundary.md` 与 `guardrails.md` 的“边界：……”链接列表最长约 225 字完全相同；recovery 各单元边界/参考资料也有类似重复），但属导航性样板、非正文长段复制，`agents-audit.mjs` 对两主题 0 issues/0 warnings；若严格按“不复制长段”可各自改写边界句（nit）。③ 单元非空白字符 12,011–14,204、汉字 6,140–8,098，高于建议目标 7,500–11,000（下限 6,000/1,200），内容密度高、未见注水；属篇幅提示，非阻断。

## 5. 门禁输出

### `node scripts/check-agents-topic.mjs agt.harness.permissions`

- `count: 0`，`problems: []`
- 文件：`least-privilege` 14,171 字符 / 8,098 汉字 / 110 公式 / 44 表格行 / 1 代码块 / 11 source / 21 内部链接；`approval` 13,548 / 7,449 / 138 / 30 / 1 / 11 / 14；`untrusted` 13,282 / 7,615 / 109 / 32 / 1 / 19 / 18；`sandbox-boundary` 13,469 / 7,677 / 107 / 38 / 1 / 11 / 16；`guardrails` 13,722 / 7,157 / 110 / 33 / 1 / 15 / 16；主题页 9,918 / 3,833 / 1 / 7 / 0 / 22 / 32。
- 门禁通过（结构、链接、来源 ID、长度、公式/表格/代码块、证据类型标记、占位语/H1/标题公式/figcaption/表格裸竖线等均无问题）。

### `node scripts/check-agents-topic.mjs agt.harness.recovery`

- `count: 0`，`problems: []`
- 文件：`checkpoint` 12,325 字符 / 6,140 汉字 / 116 公式 / 21 表格行 / 1 代码块 / 8 source / 19 内部链接；`idempotency` 12,011 / 6,821 / 88 / 28 / 1 / 7 / 18；`retry-lease` 13,072 / 6,366 / 142 / 29 / 1 / 7 / 20；`pending-actions` 13,971 / 6,861 / 120 / 31 / 1 / 7 / 18；`durable-failure` 14,204 / 7,832 / 93 / 33 / 1 / 14 / 20；主题页 7,390 / 3,276 / 1 / 7 / 0 / 11 / 35。
- 门禁通过。

### 补充审计

- `node scripts/agents-audit.mjs`：本两主题 `issues: 0`、`warnings: 0`，无 overlap pair 记录。
- 说明：门禁/审计不检查来源 `venue` 真实性、伪代码语义与数值正确性；本次发现的 5 条来源等级滞后与 4 处伪代码逻辑错误均未被门禁捕获，已在本报告 2.0 与逐单元部分列出。

## 6. 必须由主代理修复的清单

**无 blocker（blocker=0）。** 以下按严重程度排序，major 修复后再验收：

1. [major] 来源证据等级/年份/会议批量修正（见 2.0 表）— `sources.json:216,305,592,14628,14639` 与 `agents.json:2383,2395,2530` 元数据滞后，正文 `permissions.md:70,72,98,99,100`、`least-privilege.md:15,112,223,247,248`、`approval.md:243`、`untrusted.md:15,41,92,181,214,216,240-242`、`sandbox-boundary.md:240`、`guardrails.md:15,223,248`、`recovery.md:58,76`、`checkpoint.md:186,190,212`、`idempotency.md:215,219,240`、`retry-lease.md:221,225,246`、`pending-actions.md:73,226,230,251`、`durable-failure.md:15,62,219,221,242` 均按“预印本/综述预印本”标注 — 实际分别为 CaMeL=SaTML 2026、ToolPrivBench=Findings of EMNLP 2026、MCP Security Survey=ACM TOSEM 2026、Protocol Exploits=ICT Express 2026、mcp-faults-2026=NeurIPS 2026 poster；同步修改正文警示语（尤其 `recovery.md:76`“预印本尚未经过同行评议”）。
2. [major] `guardrails.md:120,123` — `block` 分支 `break` 后仍执行 `execute(a)` — 增加 `blocked` 标志/`continue`，确保被拒绝工具不执行；输出层 `block` 的 retry 补次数上限。
3. [major] `idempotency.md:103-108` — `rec.status == failed`（或 unknown）时未处理，落到 `insert_if_absent` → `KeyExists` → `goto 1` 死循环 — 增加缓存失败/未知状态返回分支，并限制 `goto 1` 的并发重试。
4. [major] `retry-lease.md:124,130-134,137` — 心跳只在成功分支 `stop_heartbeat()`，失败/ambiguous/达上限路径遗留心跳；成功 commit 后仍可能 `abandon(t)` — 用 `try/finally` 或统一退出路径停心跳；只对未提交结果放弃。
5. [major] `pending-actions.md:142,148,150-151` — deadline 分支跳过探测直接补偿；`ABSENT`/`failed` 动作被排补偿，与 `:52`“跳过未确认或明确未执行的动作”及 `:48`“unknown 先探测”矛盾 — 删除免探测分支；只补偿已确认执行的前驱动作（逆序），明确流程级补偿对象。
6. [minor] `approval.md:43-53,79-87` — 符号表缺 `s,K`、多列未用 `V`；`:85` 阈值右侧仍含 $p$ — 补符号/删 `V`，改为闭式 $p>\frac{c+sK}{rL+sK}$。
7. [minor] `least-privilege.md:80` — $E=\mathrm{Over}(t)=G(t)\setminus\mathrm{Req}(t)$ 与“任务确实需要它时带来收益 $b_s$”矛盾 — 改为候选 scope 的期望收益 $b_s=p_sV$，与事后 `Over(t)` 区分。
8. [minor] `least-privilege.md:15` — 将“工具描述、任务措辞与模型先验”具体归因于 ToolPrivBench，摘要未支持 — 核对原文或改为解释性推测。
9. [minor] `sandbox-boundary.md:101,211` — 称 AI Code Sandboxes 的“得分/排序”，摘要明确“no overall ranking is proposed” — 改为“各轴排序/逐产品画像；论文不给出总体排名”。
10. [minor] `permissions.md:56-57` — SVG 箭头终点悬空且 `M202 74 V70 H270` 重复 — 修正为连接 1→3、2→5、4→输出校验并去重。
11. [minor] `recovery.md:58` 与 `agents.json:2531` — “扩大模型规模并不能买到故障容忍”未限定测试配置 — 限定为“所测两个 gpt-oss 骨干（20B/120B）与三种 agent 栈”。
12. [minor] `checkpoint.md:90,216` — keypoint“阶段边界”仅一句带过 — 补阶段边界检查点（不可逆动作前加密、只读探索期放疏）与固定 $k$ 的对照。
13. [minor] `durable-failure.md:57,117-121` 与 `idempotency.md:54,67,165` — 符号 $R$ 分别按“重试次数”和“尝试次数”使用 — 统一口径（建议用 $A$ 表示最大尝试次数）。
14. [nit] `checkpoint.md:127`（ABSENT 不可重试误标 `indeterminate`）、`durable-failure.md:142-143`（$t_0$ 在注入后记录）、`sandbox-boundary.md:117`（`disk=D` 未在输入 $L$ 中定义）、跨单元边界段样板重复与主题页/单元超出建议字数上限 — 可顺手修正。

## 7. 亮点与总体判断

**可保留的优质内容**：

- **数值与推导扎实**：本次用 node 复算了两个主题全部手算示例（含连乘、阈值、期望次数、租约重叠积分、Little 法则、生日碰撞、二项标准误、样本量、成本/延迟账本），未发现任何数值不一致；推导（审批阈值、批量条件、护栏最优阈值、检查点 $k^*$、幂等碰撞、租约重叠、探测阈值、补偿期望、样本量）步骤完整、单位一致。
- **机制解释与边界意识强**：权限单元把“策略判定 vs 沙箱隔离”“检测型防御 vs 结构性边界”“审批不是安全边界”“护栏不能替代最小权限”讲成可执行判据；恢复单元把“检查点不等于外部副作用”“幂等不等于事务”“租约不等于锁”“对账不是重发请求”“补偿不等于回滚”区分清楚。
- **伪代码与复杂度**：除 4 处 major 逻辑问题外，其余伪代码输入/输出/终止条件/复杂度结论基本正确；表格式对照（权限等级、审批粒度、隔离形态、六控制面、五类操作、故障类型、指标口径）信息密度高、可操作。
- **误区与自测**：每单元 6–8 条误区均说明假设被破坏后的现象，3–4 道自测均带可核对要点；前沿均标注证据类型并讨论争议/开放问题，2024+ 来源真实支撑前沿讨论。
- **主题页综合**：两主题页都承担了知识树、演进位置、先修/岗位、学习路线、成果、前沿与检查方式，链接全部单元与跨域主题，不是单元摘要拼接；recovery 主题页 SVG 结构/图注一致，permissions 主题页 SVG 仅箭头路径需修。

**总体判断**：两主题均为 **Pass with fixes**。没有 blocker（无手算数字错误、无未覆盖 keypoints、无缺失认知要素、门禁 count 0），但来源证据等级滞后（5 条来源）与 4 处伪代码逻辑错误属于会误导学习者的实质问题，建议主代理先修 6 中的 1–5 项，再同步 minor 与数据文件，然后验收。

**残余风险**：① 来源正式发表信息可能继续更新（尤其 NeurIPS 2026 刚接收），修改 `sources.json` 时建议记录核验日期与 DOI/URL；② 修改“预印本”标注时，不要连带删掉“特定配置/任务集/模型下结果”的限定——同行评议不等于普适结论；③ 单元与主题页篇幅均高于建议上限，若后续增补内容需注意压缩，避免向“长而全”漂移；④ 跨单元边界句有样板化复用，后续若做全局重复审计可顺手改写。

# app.prompt.optimization / app.prompt.workflow 独立复核报告

- 复核日期：2026-12-25
- 复核范围：`app.prompt.optimization`（主题页 + 5 个单元）与 `app.prompt.workflow`（主题页 + 4 个单元），共 11 个页面；核对 `src/data/knowledge/domains/apps.json` 对应 keypoints/sources 与 `src/data/knowledge/sources.json` 引用来源元数据。
- 复核方法：完整通读全部 11 个文件 + `check-apps-topic.mjs` 门禁 + 手算脚本复算全部关键算例 + 来源元数据逐条比对 + arXiv API/OpenReview 抽查当前发表状态 + SVG/链接/frontmatter 检查。
- 统计：单元页 9 个，非空白字符 107,796，汉字 54,627；主题页 2 个，非空白字符 10,752，汉字 4,556；合计 11 个页面，非空白字符 118,548，汉字 59,183。

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| app.prompt.optimization | 主题页 `optimization.md` | Pass with fixes | GEPA 预印本标签；开头案例数字未标“示意”；学习路线顺序小冲突 |
| app.prompt.optimization | `search` | Pass with fixes | keypoint 5 的示例空间未实质覆盖且覆盖句越界；AutoPrompt 公式缺项；AutoPrompt/Promptbreeder 无来源；PromptWizard 证据状态过时；自测 4 预算方案未落地（minor） |
| app.prompt.optimization | `dspy` | Pass with fixes | $T$ 同时表示 trial 轮数与采样次数；论文方法名为 MIPRO 而正文统一写 MIPROv2；全部成本数字复算正确 |
| app.prompt.optimization | `gradient` | Pass with fixes | 仅随全局项更新 GEPA 证据标签；本单元公式、成本、配对检验与早停算例复算正确 |
| app.prompt.optimization | `eval` | Pass with fixes | 切片单臂 95% 区间与“覆盖 0”表述不符（minor）；其余统计量、样本量、门禁与成本复算正确 |
| app.prompt.optimization | `gepa` | Pass with fixes | GEPA 证据级别误标为预印本；0.71 偏好算例自相矛盾；单元 1 成本对照口径不一致；其余 Pareto/超体积/预算复算正确 |
| app.prompt.workflow | 主题页 `workflow.md` | Pass | 未发现需修复问题；图示、导航、边界与来源均通过检查 |
| app.prompt.workflow | `chain` | Pass with fixes | AWM 预印本状态过时（minor）；100 万次请求成本口径歧义（minor）；其余算例复算正确 |
| app.prompt.workflow | `routing` | Pass with fixes | 路由器/分类器成本未计入成本与效用，当前算例的收益余量仅 0.00239 美元/请求，可能被路由成本吃掉 |
| app.prompt.workflow | `resilience` | Pass with fixes | $q=0.8$ 时 $A\approx2.44$ 未写 $N=3$ 条件；10%–20% 重试预算为无来源经验值（minor）；其余算例正确 |
| app.prompt.workflow | `hitl` | Pass with fixes | τ-bench 预印本状态过时（minor）；M/M/1、M/M/c、Erlang C 与阈值算例复算正确 |

## 2. 逐单元发现

### app.prompt.optimization.search 离散搜索与进化

- [major] `src/content/handbook/apps/prompt/optimization/search.md:243`（对应 `src/data/knowledge/domains/apps.json:575`）— 覆盖检查写“⑤ 将离散搜索扩展到示例与程序空间”，但正文对示例空间只有定义中的“示例组合”（第 31 行）和 PromptWizard 表格中的“示例精简”（第 194 行），没有演示集合如何生成、评分、选择或排序的机制；程序空间则被第 245 行明确划给 `app.prompt.optimization.dspy`（“多阶段程序的签名、模块与联合编译属于声明式程序与自动编译”）。这使 keypoint 5 的“示例空间”实质未覆盖，且覆盖句与边界句自相矛盾。建议补一小节“示例/演示的离散选择（示例池、选择/排序、PromptWizard 示例精简）”，或把覆盖句收缩到实际内容并修正为“扩展了示例候选讨论，程序编译见 DSPy”。
- [major] `src/content/handbook/apps/prompt/optimization/search.md:84-88` — 原文 $\Delta_j(v)\approx \mathbf{e}_v^\top\nabla_{\mathbf{e}_{s_j}}\mathcal{L}(\mathbf{s})$ 紧接着解释“把候选词向量与当前词向量之差投影到梯度上”。一阶展开应为 $(\mathbf{e}_v-\mathbf{e}_{s_j})^\top\nabla_{\mathbf{e}_{s_j}}\mathcal{L}$（若 $\Delta$ 表示损失下降还应取负号）；当前式漏掉了与候选 $v$ 无关的 $-\mathbf{e}_{s_j}^\top\nabla$ 项。因为排序 $\arg\max_v$ 不受常数项影响，方法结论不受影响，但公式与文字不一致。建议改为差值形式，或明确“这是用于排序的分数，省略了与 $v$ 无关的常数项并统一了符号”。
- [minor] `src/content/handbook/apps/prompt/optimization/search.md:17,80-98,235-239` — AutoPrompt 与 Promptbreeder 是 keypoint 3 要求说明的核心方法，但正文没有给这两个方法任何 `source:` 链接，参考资料（第 235–239 行）也没有对应条目，`sources.json` 中不存在这两个来源记录。建议为 AutoPrompt（Shin et al.）和 Promptbreeder（Fernando et al.）补来源，或在方法段与比较表处明确引用 `source:prompt-report-2024` 作为二级来源。
- [minor] `src/content/handbook/apps/prompt/optimization/search.md:92-96` — 写“若采用适应度比例或 softmax 选择”，但给出的公式 $P_i=\exp(S_i/\tau)/\sum_j\exp(S_j/\tau)$ 只是 softmax；适应度比例选择应为 $P_i=f_i/\sum_j f_j$（$f_i\ge0$）。建议将两种算子分开写，或只保留一种并匹配公式。
- [minor] `src/content/handbook/apps/prompt/optimization/search.md:194,210,237`（另见 `optimization.md:78`）— PromptWizard 仍被标注为“预印本（2024）”且“结果属于预印本证据”。OpenReview/ACL 记录显示同作者已有 ACL Findings 2025 版本（`PromptWizard: Optimizing Prompts via Task-Aware, Feedback-Driven Self-Evolution`，`2025.findings-acl.1025`）；2024 arXiv 条目的标题与 2025 版本略有不同，需主代理核对版本对应后更新证据等级（可写“2024 预印本；后发表于 ACL Findings 2025”）。
- [minor] `src/content/handbook/apps/prompt/optimization/search.md:227-228` — 自测 4 要求 1,000 次评分调用以内设计方案，但答案先算出 3,200、2,000、1,400 次均超预算，最后只说“需进一步缩候选或采样”，没有给出落在 1,000 次内的一套分配。建议直接给出可行方案（例如 20 个候选 × 20 条初筛 = 400，取前 3 名 × 200 条 = 600，合计 1,000 次；或明确生成调用是否另计），并保留 100 条锁定测试。
- 复核评价：独立复算通过——示例一 40 次生成与 7,000 次评分合计 11.9544 美元、两阶段 6.375 美元省约 46%、三随机种子 35.86 美元/21,120 次调用；示例二 $N_v=200,p=0.70$ 时 $\sigma=0.0324$、35 候选最大噪声 8.6 个百分点及表中 $K=5/10/60/200$ 的值；自测 2 的 7.4 个百分点和自测 3 的诊断均正确。关键推导（最大选择噪声上界、两个直接推论）扎实。

### app.prompt.optimization.dspy 声明式程序与自动编译

- [minor] `src/content/handbook/apps/prompt/optimization/dspy.md:59,93-99,157` — 符号表定义 $T$ 为“优化尝试（trial）轮数”，第 93 行“采样 $T$ 次”又用 $T$ 表示每个配置的采样次数，第 96 行与第 99 行的 $T$ 恢复为 trial 轮数，第 157 行的 $(B\cdot D)^m N_v T m$ 同样含义不清；示例中全枚举实际按“跑一次”计算。建议将 trial 轮数与每配置采样次数分开命名（如 $T_{\text{trial}}$ 与 $s$），并同步调整 $C_{\text{full}}$、$C_{\text{search}}$ 与伪代码。
- [minor] `src/content/handbook/apps/prompt/optimization/dspy.md:5,99,214,228,254`（另见 `optimization.md:28,42,72,78`、`gepa.md:214`）— 正文和来源注记统一把论文方法称为 MIPROv2；但该 EMNLP 2024 论文（arXiv:2406.11695）的摘要与 HTML 全文只使用 MIPRO，MIPROv2 是 DSPy 实现/后续优化器的名称。建议首次出现写“MIPRO（DSPy 实现中常称 MIPROv2）”，来源注记同步更正。
- 复核评价：本单元所有成本手算复算正确——$m=3,B=8,D=4$ 时联合空间 $32^3=32{,}768$、完整穷举 19,660,800 次调用、70,778.88 美元、为小批量 11.2944 美元的 6,267 倍；示例引导 1.296 美元、指令提案 0.0624 美元、24 轮搜索 7.776 美元、最终验证 2.16 美元、合计 3,144 次调用均与表一致；70/30 分片的整体/宏平均准确率计算也正确。全局 GEPA 证据标签需随 `gepa` 单元一并更新。

### app.prompt.optimization.gradient 文本梯度与反馈优化

- 未发现本单元需修复的公式、算例或边界问题。复核通过：单轮前向/批评/编辑/验证成本 0.0892 与含验证 0.4492 美元、验证占比 80.1%、4 轮 1.7968 美元与 $q=0.4$ 时单位接受成本 1.123 美元、$q=0.1$ 时 4.492 美元、验证缩到 40 条时的 7.2 个百分点标准误、示例二 McNemar $z=2.13$ 与 Wald 区间 $[1.0,19.0]$ 个百分点、示例三的 59.0%/83.2% 误报概率与早停规则、自测 2 的 0.2532 美元/82.1%/1.013 美元全部一致。
- 复核评价：文本梯度与数值梯度的三点本质差别、“批评—编辑—验证—回滚”闭环和“验证集先小批量筛选再全量配对”的工程论述清楚，边界（只改文本、不更新权重）明确。仅全局项中 GEPA 被标为预印本的问题涉及本页第 209、223、244、251 行，需随 GEPA 来源元数据一并更新。

### app.prompt.optimization.eval 优化与评估闭环

- [minor] `src/content/handbook/apps/prompt/optimization/eval.md:194` — 原文先按单臂计算：$n_s=150,p=0.62$ 时标准误约 4.0 个百分点、95% 半宽约 7.8 个百分点，随后说“区间仍可能覆盖 0”。按正态近似，$0.62\pm1.96\sqrt{0.62\times0.38/150}=[54.2\%,69.8\%]$，其上界略低于基线 70%，并不覆盖 70%（也不覆盖 0%）；若想表达“与基线的差未达显著”，应给出配对/两样本差值区间（约 $\pm 11$ 个百分点），或把“覆盖 0”改为“覆盖 0.70/差值区间覆盖 0”的准确计算。业务阈值规则本身不受影响。
- 复核评价：其余统计与成本复算全部正确——$\sigma=3.24$ 个百分点、60 候选最大噪声 9.27 个百分点/79.3%、留出 2,000 条 $\sigma=1.02$ 个百分点、功效 9%/23%、两组样本量 3,660 与配对 1,830、500 对最小可检测差 5.7 个百分点、McNemar $[0.06,4.74]$、Bonferroni 门槛 3.09 个百分点、切片的 4.0/7.8 个百分点、成本表 66.30/936 美元/14.1 倍/含裁判 107.10 美元、示例四 $[0.93,3.07]$ 个百分点与 $\delta_{\min}=1.0$ 的拒绝判定均一致。版本记录字段、CI 门禁与伪代码完整。

### app.prompt.optimization.gepa 反思式提示进化与 GEPA

- [major] `src/content/handbook/apps/prompt/optimization/gepa.md:15,126-128,214,239`（另见 `src/content/handbook/apps/prompt/optimization/search.md:196,238`、`dspy.md:228,256`、`gradient.md:209,223,251`、`eval.md:237,265`、`optimization.md:31,78,86`）— 全文把 GEPA 标注为“预印本（arXiv 2025）”并在第 128 行明确写“预印本尚未经过完整同行评议”。复核时在 arXiv API 查得 `2507.19457v2` 的 comment 为“Accepted to ICLR 2026 (Oral).”，OpenReview 检索记录亦显示 venue 为“ICLR 2026 Oral”。因此“预印本/尚未同行评议”已过时，需更新 `sources.json:14243-14252`（venue/note）、`apps.json:639,665`（keypoint 2 与 frontier kind）及所有单元的标签；可保留“结果依赖任务/预算、需独立复现”的提醒，但不能再以“预印本未经同行评议”为理由。
- [major] `src/content/handbook/apps/prompt/optimization/gepa.md:112` — 原文“业务可能需要‘准确率至少 0.71 且成本尽可能低’的非线性偏好，此时 A 恰是可行前沿上的关键候选。”与同一节候选表冲突：F 为 $(0.71,0.90)$，满足准确率 $\ge0.71$ 且成本 0.90 低于 A 的 1.80，因此该约束会选择 F 而非 A。若要使 A 成为最低成本可行候选，应写“准确率至少 0.72”（或换一个真正的非线性偏好）；同时，F 加入后 B 已被 F 支配，“选中的只会是 B 或 C（或 F）”中 B 也不再可能被线性加权选中，建议改为“只会是 C 或 F”。
- [major] `src/content/handbook/apps/prompt/optimization/gepa.md:180` 与 `src/content/handbook/apps/prompt/optimization/search.md:154-160` — 本节把单元 1 的“35 个候选 × 200 条验证 = 7,000 次 rollout”按 0.0036 美元/次计为 25.20 美元、合计约 25.25 美元，并据此称成本少约 5.3 倍；但单元 1 自己的评分单价是 450 输入/100 输出 token，即 0.0017 美元/次，7,000 次是 11.90 美元（总计 11.9544 美元）。25.20 是改用本单元 600 输入/300 输出的假设重算的结果，不能称为“单元 1 的标量搜索成本”。按单元 1 原口径，4.7368 对 11.9544 仅约 2.52 倍，而非 5.3 倍。建议要么统一按 600/300 假设并明确“重算”，要么直接用单元 1 的 11.9544 美元并同步修改 5.3 倍与结论的对比幅度；rollout 次数比 7.1 倍可保留。
- [minor] `src/content/handbook/apps/prompt/optimization/gepa.md:112` — “选中的只会是 B 或 C（或 F）”在已加入 F 后包含已被 F 支配的 B；按 Pareto 前沿 $\{F,A,C\}$，任何线性加权和只可能在 F 与 C 之间取到最优，A 与 B 都不可能。建议删去 B 或说明“在 F 出现之前为 B 或 C，F 出现后为 F 或 C”。
- 复核评价：除上述问题外，GEPA 的支配关系、原前沿 $\{B,A,C\}$ 的超体积 $0.139$、加入 F 后 $\{F,A,C\}$ 的 $0.153$（提高 10.1%）全部复算正确；单轮 16 次 rollout 0.0576 美元、反思输入 7,400 token/0.0188 美元、每轮 0.0764 美元、62 轮 4.7368 美元、反思占 24.6%、500 条留出后 6.54 美元；示例二的 59.0%/83.2% 误报概率与示例三的 25 轮/2.31 美元均正确。Pareto 与标量搜索/文本梯度/GRPO 的边界论述扎实。

## 3. 主题页发现

### `app.prompt.optimization` 主题页（`optimization.md`）

- [minor] `src/content/handbook/apps/prompt/optimization.md:12` — 开篇“一个团队把人工提示从 61% 调到 66%（200 条验证样本），部署后在线只提升 0.8 个百分点”给出一组具体数字但未标注为教学示意/虚构案例；建议加“以下为示意场景”，避免读者把它当作可引用的实测统计。
- [nit] `src/content/handbook/apps/prompt/optimization.md:58` 与 `:72` — 第 58 行建议单元 4 “在读完单元 1 或 2 后立即阅读，并在单元 5 之后回看”，而第 72 行路线 A 写“按 1→2→3→5→4 阅读”；两处学习顺序口径可统一（例如路线 A 明确写 1→2→4→3→5，或说明 4 可先泛读再回看）。
- 其余检查：SVG 可被 XML 解析，`aria-labelledby`/`title`/`desc`/`viewBox` 正常；图示与正文“四个方法单元 + 横切评估闭环”一致；5 个单元全部有 `unit:` 链接；知识树、学习路线、成果、前沿与来源齐全，不是单元摘要拼接。GEPA 预印本标签见第 2 节全局项。

### `app.prompt.workflow` 主题页（`workflow.md`）

- 未发现需修复问题。SVG 结构合法（`aria-labelledby` 对应 `wf-t`/`wf-d`，四个节点与图注一致）；4 个单元均有 `unit:` 链接；学习路线、成果、workflow 与 agent 的边界、前沿与开放问题完整；来源链接均可解析。仅一处可选 [nit]：第 68 行路线 C 提到的 “RouterBench、MCP 故障注入研究” 未就地给 `source:` 链接（对应单元内已链接 `routerbench-2024` 与 `mcp-faults-2026`），可在主题页补链接以方便交叉跳转。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| `app.prompt.optimization.search` | keypoint 5 的“示例空间”只有关键词与一行表格，无生成/选择/排序机制；覆盖句还声明了正文未讲的“程序空间” | 无（九类认知要素均有） | 第 243 行覆盖句称扩展到程序空间，第 245 行把程序编译划给 `dspy`，两处冲突 |
| `app.prompt.optimization.dspy` | 无 | 无 | 与 `search` 的“示例空间”分工需在 `search` 修订后同步；其余边界清晰 |
| `app.prompt.optimization.gradient` | 无 | 无 | 无；与 `ev`、`app.product.eval` 的边界清楚 |
| `app.prompt.optimization.eval` | 无 | 无 | 无；评估统计与 `ev.eval.stats` 分工明确，产品门禁指向 `app.product.eval` |
| `app.prompt.optimization.gepa` | 无（但 keypoint 2 把已同行评议的 GEPA 写成预印本，需改） | 无 | 与单元 1 的成本口径未统一（见第 2 节）；其余边界清楚 |
| `app.prompt.workflow.chain` | 无 | 无 | 无；固定工作流与 `agt.harness.patterns` / `app.prompt.reasoning.reflection` 分工清楚 |
| `app.prompt.workflow.routing` | 无 | 无 | 与 `app.product.architecture` 的网关路由边界清楚；示例中未计入的分类器成本需补假设 |
| `app.prompt.workflow.resilience` | 无 | 无 | 无；与 `chain` / `hitl` / `agt.harness.recovery.idempotency` 分工清楚 |
| `app.prompt.workflow.hitl` | 无 | 无 | 无；与审批/权限/安全检查的跨域边界清楚 |

## 5. 门禁输出

- `node scripts/check-apps-topic.mjs app.prompt.optimization` → `count: 0`，`problems: []`；6 个文件（5 个单元 + 主题页）均通过（公式 108–174 个、表格 25–30 行、每单元 1 个伪代码块、来源与站内链接均可解析）。
- `node scripts/check-apps-topic.mjs app.prompt.workflow` → `count: 0`，`problems: []`；5 个文件（4 个单元 + 主题页）均通过（公式 91–115 个、表格 23–37 行、每单元 1 个伪代码块）。
- 补充：`node scripts/apps-audit.mjs` 全局 3 项 issues 均在 `app.product.delivery`（不在本次范围）；本次两个主题无 issue/warning；9 个单元的 frontmatter `uid`/`kind`/`title`/`order`/`reviewed: "2026-12-25"`/`status` 与数据一致；所有 `topic:`/`unit:`/`source:`/`branch:`/`story:`/`path:` 链接解析成功；两个 SVG 均通过 XML 解析；无 H1、无标题公式、无占位语、无表格裸竖线公式、figcaption 为纯文本。

## 6. 必须由主代理修复的清单

**无 blocker；以下 6 项 major 必须修复（按重要性排序）：**

1. [major] `src/content/handbook/apps/prompt/optimization/gepa.md:15,126-128,214,239` 及 `search.md:196,238`、`dspy.md:228,256`、`gradient.md:209,223,251`、`eval.md:237,265`、`optimization.md:31,78,86` — 把已录用为 ICLR 2026 Oral 的 GEPA 写成“预印本（arXiv 2025）/尚未经过完整同行评议” → 更新 `src/data/knowledge/sources.json` 的 `gepa-2025`（venue/note）、`apps.json:639,665`（keypoint 2 与 frontier kind）及所有正文标签，保留“需独立复现”的结论边界。
2. [major] `src/content/handbook/apps/prompt/optimization/gepa.md:112` — “准确率至少 0.71 且成本尽可能低”实际会选 F$(0.71,0.90)$ 而非 A$(0.72,1.80)$ → 改为“至少 0.72”或换用真正的非线性偏好；同时修正“B 或 C（或 F）”中已被 F 支配的 B。
3. [major] `src/content/handbook/apps/prompt/optimization/gepa.md:180` 对 `search.md:154-160` — 把单元 1 的 7,000 次评分按 0.0036 计成 25.20 美元，与单元 1 的 0.0017/次、11.90 美元矛盾 → 统一单价假设并明确重算，或改用 11.9544 美元；相应把“成本少约 5.3 倍”改为约 2.5 倍（rollout 次数 7.1 倍可保留）。
4. [major] `src/content/handbook/apps/prompt/optimization/search.md:243`（`apps.json:575`）— keypoint 5 的示例空间没有实质机制，且覆盖句声称扩展到“程序空间”与第 245 行边界冲突 → 补示例/演示搜索内容（演示池、选择/排序、PromptWizard 示例精简），并修正覆盖句与 keypoint 的对应关系。
5. [major] `src/content/handbook/apps/prompt/optimization/search.md:84-88` — AutoPrompt 一阶展开公式漏掉 $-\mathbf{e}_{s_j}^\top\nabla$ 项（或漏负号） → 改为 $(\mathbf{e}_v-\mathbf{e}_{s_j})^\top\nabla_{\mathbf{e}_{s_j}}\mathcal{L}$，或明确它是省略与 $v$ 无关常数的排序分数。
6. [major] `src/content/handbook/apps/prompt/workflow/routing.md:58-78,91-94,150-161` — $\mathbb{E}[C]$、阈值与效用均未计入分类器/路由器成本；当前路由相较全便宜仅余 $0.04139-0.0390=0.00239$ 美元/请求，若分类器成本高于此值结论会翻转 → 增加 $c_{\text{router}}$ 项或明确假设其为 0，并给敏感性；同步更新示例表格与结论。

**建议一并修复的 minor（按主题）：**

- `search.md:17,80-98,235-239`：AutoPrompt/Promptbreeder 无 `source:` 与参考资料；建议补来源或用 Prompt Report 作为二级来源。
- `search.md:92-96`：适应度比例与 softmax 公式区分不清。
- `search.md:194,210,237` / `optimization.md:78`：PromptWizard 证据状态（ACL Findings 2025）需更新。
- `search.md:227-228`：自测 4 给出落在 1,000 次内的具体预算分配。
- `dspy.md:59,93-99,157`：$T$ 同时表示 trial 轮数与采样次数，建议拆分符号。
- `dspy.md:99,214,228,254` / `optimization.md:28,42,72,78` / `gepa.md:214`：MIPRO vs MIPROv2 命名。
- `eval.md:194`：单臂 95% 区间与“覆盖 0/基线”的表述按实际 $[54.2\%,69.8\%]$ 修正。
- `chain.md:208,233`：AWM 已发表于 ICML 2025（poster），`sources.json:2131` 的 preprint 标注需更新。
- `chain.md:166`：100 万次请求的 13,100 美元按总请求 0.01312 计；若按成功请求 0.01408 应为 14,080，建议明确“总请求/成功请求”。
- `resilience.md:85`：$q=0.8$ 时 $A\approx2.44$ 仅对应 $N=3$（$N=5$ 为 3.3616，无上限为 5），补条件；“10%–20%”重试预算标注为经验值或补来源。
- `hitl.md:173`：τ-bench 已发表于 ICLR 2025（poster），`sources.json:3933` 的 preprint 标注需更新；并把它补进驻单元的参考资料列表。
- `optimization.md:12,58,72`：开场数字标“示意”；统一单元 4 的阅读顺序表述。

## 7. 亮点与总体判断

- **亮点**：九个单元的机制推导、手算示例与误区设计总体扎实，未发现算术错误（除上述 major 中的口径/示例逻辑问题外，全部算例均能复算一致）。特别是：`search` 的高斯极值选择偏差上界与两阶段预算；`dspy` 的 32,768 组穷举 vs 小批量 70,778.88 美元/11.2944 美元对照；`gradient` 的配对 McNemar 接受门槛、Wald 区间与单位接受成本；`eval` 的样本量、功效、切片、多重比较和 CI 门禁账本；`gepa` 的超体积与 1,000 rollout 预算分解；`chain` 的 $(\Delta P)(V+R)>\Delta C$ 判据与并行加速比；`routing` 的阈值推导与混淆矩阵四类分解；`resilience` 的重试/修复/幂等/级联公式；`hitl` 的 $p^*=c_h/(sL)$、M/M/1 与 Erlang C 队列分析，均具有可复算、可检验的优点。
- **总体判断**：两个主题应定为 **Pass with fixes**（0 blocker / 6 major）。修复上述 6 项 major 后建议接受；其中 GEPA 证据级别与跨单元成本对照需要连同 `sources.json`/`apps.json` 一起改，避免仅改正文造成数据与页面再次不一致。残余风险主要是 2024–2025 来源的发表状态还会继续变化（GEPA、AWM、τ-bench、PromptWizard 已有更新），建议在最终发布前对 `sources.json` 做一次集中刷新核验。

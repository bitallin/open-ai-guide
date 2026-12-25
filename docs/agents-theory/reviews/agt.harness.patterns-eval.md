# Agent Harness 设计模式与编排 / 评估与可观测性 独立复核报告

- 复核日期：2026-12-25
- 复核范围：`agt.harness.patterns`（主题页 1 + 单元 5）、`agt.harness.eval`（主题页 1 + 单元 5），共 12 个文件
- 复核方法：完整通读 + 自动门禁 + 数值复算 + 来源元数据核对（`sources.json`、arXiv 摘要/HTML 抽查）
- 统计：单元页 10 个；非空白字符约 147,658；汉字约 74,990。主题页 2 个；非空白字符约 16,350；汉字约 6,203。全部 12 个文件非空白字符约 164,008、汉字约 81,193。

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| `agt.harness.patterns` | 5 | Pass with fixes（修复 1 blocker + 2 major 后通过） | `chaining-routing.md:245-251` gate 成本算例漏计坏输出被接受后的下游返工成本（0.02252 应为约 0.03035）；`evaluator-optimizer.md:153-164` 伪代码 `best` 更新错位；`parallel-orch.md:79,234` ρ=1 表述与共同错误模型矛盾；另有伪代码、SVG、长度等 minor/nit |
| `agt.harness.eval` | 5 | Pass with fixes（修复 2 major 后通过） | `cost-observability.md:47-50` 缓存费用公式错误（示例计算正确）；`reliability.md:346` 尝试相关性对 `pass^k` 的偏差方向写反；另有 GAIA 划分 165/301 与论文 166/300 不一致、轨迹保留率标签错误等 minor/nit |

## 2. 逐单元发现

### agt.harness.patterns.workflow-vs-agent Workflow 与 Autonomous Agent 的区分

- [minor] `src/content/handbook/agents/harness/patterns/workflow-vs-agent.md:132-136` — 伪代码第 2 行“步骤可枚举且每步有可校验输出”为真、第 4 行“某节点子任务开放”为假时，没有返回 `workflow`，会直接落到第 7 行的 agent 分支判断；且第 129 行输入参数 `T_ok` 未被使用。→ 在第 4 行后补 `否则返回 workflow`（或在第 3 行后显式返回），删除或使用 `T_ok`。
- 其余未发现需修复问题。亮点：四阶段 fail-fast 推导与算例正确（$S=0.8128$、$C_{\mathrm{wf}}=0.02589$、$C_{\mathrm{success}}=0.03186$）；agent 步数方差 $5.64$、覆盖率盈亏平衡 $x=0.9843$、混合架构 $C=0.02795/S=0.8110/0.03447$ 均复算一致；六条误区（含“workflow 里没有模型决策”“加了 workflow 就自然可靠”）真正解释了假设被破坏后的现象，五道自测题答案要点完整。

### agt.harness.patterns.chaining-routing Prompt Chaining 与 Routing

- [blocker] `src/content/handbook/agents/harness/patterns/chaining-routing.md:245-251` — 有 gate 时的期望成本写成
  `0.003 + 0.305×0.003 + 0.0930×0.20 = 0.02252`，漏掉了“坏但被接受”的输出仍会产生的下游返工成本：$P_{\text{bad}}\times h=0.03915\times0.20=0.00783$ 美元。无 gate 时已按 $0.30\times0.20$ 计入返工，因此有 gate 时也必须计入残余坏输出。按同一口径正确值为
  `0.003 + 0.000915 + 0.018605 + 0.00783 ≈ 0.03035` 美元；结论“从 0.063 降到 0.0225”应改为“降到约 0.0304”（仍优于 0.063，但节省从约 64% 降为约 52%）。
- [minor] `src/content/handbook/agents/harness/patterns/chaining-routing.md:176-192` — 伪代码第 7 行“重试 v_i(state)，回到第 5 行”会跳过重新调用与计费（第 3-4 行）；应回到第 3 行，并初始化每阶段的“已重试次数”。
- 其余未发现需修复问题。亮点：gate 的 $r$、$P_{\text{good}}$、$P_{\text{bad}}$、$P_{\text{esc}}$ 推导与 $0.8678/0.0392/0.0930$ 复算一致，$\beta=0.20$ 的反直觉结果正确；路由成本上界 0.0026、误路由 $0.00862/0.884$、级联 $0.0064/0.9615$、拆链盈亏平衡 $10.17$ 秒均正确；路由/级联与 evaluator-optimizer 的边界写得清楚。

### agt.harness.patterns.parallel-orch Parallelization 与 Orchestrator-Workers

- [major] `src/content/handbook/agents/harness/patterns/parallel-orch.md:79,234` — 模型把 $\rho$ 定义为“共同模式错误概率”，于是 $p=(1-\rho)p_{\text{ind}}$、$P_{\text{maj}}^{\text{corr}}(k)=(1-\rho)P_{\text{maj}}(k,p_{\text{ind}})$；当 $\rho=1$ 时 $p=0$、$P_{\text{maj}}^{\text{corr}}=0$，但第 234 行写“若 $\rho=1$（完全共同盲区），无论投多少次都还是 0.765”，与定义矛盾。→ 改为“若 $\rho=1$，单次边际准确率降为 0，投票无法挽回”；若想表达“错误完全相关但边际准确率仍为 0.765”，需把 $\rho$ 改名为“错误相关系数”并换用相应的联合概率模型，不能与当前共同错误模型混用。
- 其余未发现需修复问题。亮点：多数票公式与 $P_{\text{maj}}(3,0.7)=0.784$、$P_{\text{maj}}(5,0.7)=0.8369$、单次成功成本 $3.827c/5.974c$、$h>23.8c$ 阈值、相关性例子 $0.860\to0.8262$、sectioning 加速比 $4.0/1.56/1.84$、token 放大 $3.75$ 倍、$S_{\text{all}}=0.4437$ 与 $S_{\ge4}=0.8352$、覆盖饱和 $0.4\to0.922$ 均复算正确；合并冲突、部分失败与 token 预算讨论扎实。

### agt.harness.patterns.evaluator-optimizer Evaluator-Optimizer 与反思循环

- [major] `src/content/handbook/agents/harness/patterns/evaluator-optimizer.md:153-164` — 伪代码第 11 行 `best ← (score, y_new)` 把第 3 行对当前 `y` 的评分与尚未评估的 `y_new` 配对；第 10 行“新一轮质量下降”也在评估 `y_new` 之前判断；第 1 行 `score(y)` 未定义；`ext` 在 `verify` 不可用时未定义却在第 6 行使用。反例：$y_0$ 评分 0.6、$y_1$ 评分 0.8、$y_2$ 评分 0.7 时，第 11 行会把 `best` 记成 $(0.8, y_2)$，下一轮返回错误的最佳版本。→ 在评估当前 `y` 后立即更新 `best=(score, y)`，生成 `y_new` 后进入下一轮再评估/比较；把 `ext` 初始化为空或按可用性分支；删除或重写第 10 行。
- 其余未发现需修复问题。亮点：几何收敛表 $0.6000\to0.9391$、性价比 $8.75\to0.55$、停机公式 $3.13$/轮次 4、$S_3=0.784$、$\mathbb{E}[T_3]=1.96$、封顶 $p=0.25$ 的 $0.5781$、$h^*\approx0.1524$、$P_{\text{miss}}=\rho b+(1-\rho)b^2$ 与 $0.20/0.12/0.04$ 均正确；Self-Refine 的“7 项任务平均约 20 个百分点绝对提升”与论文摘要一致。

### agt.harness.patterns.langgraph-orchestration 图编排与确定性边界

- [minor] `src/content/handbook/agents/harness/patterns/langgraph-orchestration.md:37` — “一个四元组 $\mathcal{G}=(S,V,E,s_0,F)$”实际列出 5 个成分（$S,V,E,s_0,F$），应为“五元组”或去掉一个成分；同句 $f_v:S\to\Delta S$ 的 $\Delta S$ 未定义，建议写成 $S\to(S,A)$ 或明确“状态更新/动作”。
- 其余未发现需修复问题。亮点：检查点期望成本 $E_{\text{no}}=13.35$ 与 $E(k)$ 表（$k=1..5$）、$k^*=\sqrt{2w/q}=2$、19.5% 节省、审批阈值 $p^*=0.00211$、路径数 $243/59{,}049$、混合路由 $0.972/0.1608$ 均复算正确；reducer 交换律/幂等性的分类与反例清楚，检查点与副作用重复的风险讲透。

### agt.harness.eval.terminal-success 终态成功率与任务基准

- [minor] `src/content/handbook/agents/harness/eval/terminal-success.md:116` — 按所引 arXiv:2311.12983 原文（§1 与结论），GAIA 为 466 题，其中 166 道带标注 developer/validation 题与 300 道测试题；正文写“165 道在验证集、301 道在测试集”。若依据的是 HuggingFace 数据集拆分（165/301），请注明数据口径；否则改为 166/300。
- [minor] `src/content/handbook/agents/harness/eval/terminal-success.md:120` — “SWE-bench Verified 是经人工筛选的高质量子集”未落到 `source:` 记录（`sources.json` 中无对应条目）；建议补 OpenAI SWE-bench Verified 来源，或删去该细节/改为泛指。
- 其余未发现需修复问题。亮点：自评偏差推导 $\Pr(c=1,y=0)-\Pr(c=0,y=1)$、六元组定义、50 题 $0.62$/SE $0.0686$/正态与 Wilson 区间 $[0.486,0.755]$ 与 $[0.482,0.741]$、分层 $0.44$ vs $0.50$、权重翻转 $0.525/0.535$ vs $0.475/0.461$、预算翻转 $0.254/0.229/0.133/0.145$、判定器松紧 $92\%$ vs $80\%$ 均正确；GAIA、τ-bench、SWE-bench、WebArena 的判定对象对照表与 2025–2026 基准的机制/局限覆盖完整。

### agt.harness.eval.reliability 可靠性与跨尝试一致性

- [major] `src/content/handbook/agents/harness/eval/reliability.md:346` — 原文“一次失败往往意味着多次失败，$p_i^k$ 会高估‘全部成功’的概率（因为正相关使联合成功概率大于 $p_i^k$）；反之若尝试间负相关，$p_i^k$ 会低估。”把偏差方向写反：正相关使联合成功概率大于 $p_i^k$，因此独立公式 $p_i^k$ **低估**“全部成功”概率（不是高估）；负相关使联合成功概率小于 $p_i^k$，独立公式**高估**（不是低估）。→ 改为“正相关 → $p_i^k$ 低估；负相关 → $p_i^k$ 高估”。
- [minor] `src/content/handbook/agents/harness/eval/reliability.md:176,343,355`（以及 `src/content/handbook/agents/harness/eval.md:94`） — 排行榜审计（arXiv:2612.00693）摘要的结论是“公开榜单记录无法认证任何 top-20 条目的 harness 优势是否 model-specific”；“同一模型换 harness 排名反转/10–30 分波动”是它引用的 crossed studies 的结果。→ 把“审计指出同一模型换 harness 会改变排名”改为“审计发现公开记录缺少同一模型跨 harness 的配对比较，无法认证 harness 优势是否 model-specific；其引用的交叉研究显示换 harness 可致显著分数波动与排名反转”。
- 其余未发现需修复问题。亮点：`pass^k` 无偏估计 $\binom{s_i}{k}/\binom{n}{k}$、界 $(\mathrm{pass}^1)^k\le\mathrm{pass}^k\le\mathrm{pass}^1$、$\mathrm{pass}^2-(\mathrm{pass}^1)^2=\sigma_p^2$、全方差分解、$L_{50}$ 为 $68.97/138.3/692.8$、$4\times8$ 矩阵 $0.6875/0.5357/0.3929/0.25$、配对 SE $0.0433$ 与 $z=1.15$ 均正确；A/B 同均值不同可靠性的例子很有说服力。

### agt.harness.eval.trajectory 轨迹评估与错误定位

- [minor] `src/content/handbook/agents/harness/eval/trajectory.md:141` — 主文写“保留率为 $3{,}900/8{,}200\approx47.6\%$（成功）”，但 47.6% 是成功轨迹占全部唯一轨迹的比例；成功轨迹保留率应为 $3{,}900/5{,}100\approx76.5\%$（示例五第 196 行已正确区分）。→ 主文改为“成功轨迹保留率 76.5%（按唯一成功轨迹计），占全部唯一轨迹 47.6%”。
- [nit] `src/content/handbook/agents/harness/eval/trajectory.md:133` — TRAIL 顶层三类为 Reasoning Errors（含 Decision Making→Tool Selection Error）、System Execution Errors、Planning and Coordination Errors；正文“工具选择与参数使用、观测理解”是子类/概括而非类别名，建议按论文层级表述。
- 其余未发现需修复问题。亮点：工具错误率/重试率分母口径 $3/9$、$2/9$ vs $3/12$、循环浪费 $r(m-1)$、$0.95^{12}=0.540$、几何首错均值 $20$、重试期望 $3.86$、定位随机基线 $10\%/30\%$、去重 $8{,}200/5{,}100/3{,}100$ 与 131 MB 估算均正确；TRAIL 的定位/分类分离与 SFT/RL 风险讨论到位。

### agt.harness.eval.cost-observability 成本、追踪与可观测性

- [major] `src/content/handbook/agents/harness/eval/cost-observability.md:47-50` — 缓存费用公式错误：第二项写成 $\sum_i (n_i^{\text{cache}}p_{\text{cache}}-n_i^{\text{in}}p_{\text{in}})$，会把未命中的输入 token 也一并扣掉；正确形式为 $\sum_i n_i^{\text{cache}}(p_{\text{cache}}-p_{\text{in}})$，或 $\sum_i[(n_i^{\text{in}}-n_i^{\text{cache}})p_{\text{in}}+n_i^{\text{cache}}p_{\text{cache}}+n_i^{\text{out}}p_{\text{out}}]$。反例：$n^{\text{in}}=4{,}000,n^{\text{cache}}=1{,}600,p_{\text{in}}=3\times10^{-6},p_{\text{cache}}=0.3\times10^{-6},n^{\text{out}}=300,p_{\text{out}}=15\times10^{-6}$ 时，正确总费用为 $0.00768+0.0045=0.01218$ 美元，按现式算得 $0.00498$ 美元（漏计未命中部分）。后文第 128 行示例用的是正确算法（$0.04608$），与公式不一致。
- [minor] `src/content/handbook/agents/harness/eval/cost-observability.md:244` — 末尾每成功成本用 0.629（含 20% 重试）除以 0.60 得 1.048，但前一句刚算出含缓存总成本 0.583；建议明确口径，或同时给出 $0.629/0.60\approx1.048$（含重试）与 $0.583/0.60\approx0.972$（含缓存）。
- 其余未发现需修复问题。亮点：0.609 成本分解与 $16.3\%/1.6\%/82.1\%$ 占比、重试 0.629、缓存 0.583、墙钟 $30.2/38.2/15.2$、$V^*=15$ 与 17.5、存储 $12.7/254/49.0$ GB、相对标准误 $1.34\%/14.1\%$ 与 40% 采样均正确；span 模型与采样策略表实用。

### agt.harness.eval.regression 离线回归与持续评估

- 未发现需修复问题。亮点：样本量 $n\approx1{,}319$、$\delta_{\min}\approx12.8$ 个百分点（$n=100$ 时 18.2）、McNemar $\chi^2=121/32\approx3.78$（$p\approx0.052$，精确双侧约 0.050）、20 指标家族误报 $64.2\%$、flaky $1-0.95^{200}\approx0.99996$ 与 $1-0.99^{200}\approx0.866$、在线 2 个百分点需 $n\approx8{,}241$、时间切片 $0.664$ vs $0.664$、门禁 $9.0\times10^7$ token/\$180/\$9,360/7.5h/28min 均复算正确；Inspect 抽象、SWE-rebench 去污染与安全项硬约束的讨论到位。

## 3. 主题页发现

### `src/content/handbook/agents/harness/patterns.md`

- [minor] `src/content/handbook/agents/harness/patterns.md:34-60` — SVG 把 5 个单元画在“确定性 workflow → 自主 Agent”箭头下方，caption 说“五个单元沿谱系排列”，但单元 5 讲图编排与确定性边界，并不是最自主的一端；容易让读者误以为单元 5 位于自治谱系最右。→ 把上方谱系轴与单元阅读顺序解耦（例如轴只表示架构谱系、单元按阅读顺序另排），或把 caption 改为“单元按阅读顺序排列，上方轴表示本主题讨论的架构谱系”。
- [nit] 长度 8,020 非空白字符 / 2,988 汉字，高于内容简报 3,000–6,000 的目标；内容为综合导航而非单元摘要拼接，可接受，但可压缩。
- [nit] 若干站内链接文本与目标标题不完全一致（如 `patterns.md:72` “反思与自我修正” vs 实际“反思、自我修正与元认知”）；链接均可解析，属一致性 nit。
- 正面：七块结构齐全（模块问题与学习目标、知识树与分工、演进位置、先修/岗位、学习路线与成果、研究前沿、阅读顺序与检查）；链接全部 5 个单元；SVG 结构合法（`role="img"`、`<title>`/`<desc>`、`aria-labelledby` 匹配、figcaption 纯文本）；学习路线 A/B/C 与可观察成果具体；前沿明确区分工程博客/官方文档/同行评议/预印本并给出四个开放问题。

### `src/content/handbook/agents/harness/eval.md`

- [minor] `src/content/handbook/agents/harness/eval.md:90` — 写“前沿是四组带条件的竞争”，下面实际列出 5 组（双控制与长程任务、统一评测与成本口径、harness 与模型归因、轨迹与过程评估、持续去污染）；→ 改为“五组”或合并条目。
- [minor] `src/content/handbook/agents/harness/eval.md:78` — 边界表述“`ev.eval.agent` 讲评测的一般概念与设计”与其 summary 不符（`ev.eval.agent` 也覆盖 τ-bench/WebArena/GAIA、`pass^k`、轨迹错误传播与 token/工具成本）；建议明确“`ev.eval.agent` 为跨领域评测总览，本主题聚焦 harness 任务级实现、统计口径与发布门禁”。
- [nit] 长度 8,330 非空白字符 / 3,215 汉字，高于目标；链接文本有若干与目标标题不一致（如“检查点与恢复点” vs “检查点与事件日志”）。
- 正面：七块结构齐全；链接全部 5 个单元；SVG 结构合法且含“线上失败回流”闭环；学习路线 A/B/C 与 5 条可观察成果；前沿按五组带条件竞争组织并明确预印本/同行评议；开放问题具体；与 `agt.harness.patterns` 的跨主题链接清晰。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| `agt.harness.patterns.workflow-vs-agent` | 无 | 无 | 与 loop/planning/app.prompt.workflow/subagent 边界清晰 |
| `agt.harness.patterns.chaining-routing` | keypoint 2 的“工具集”路由仅在定义层提及，缺少具体例子（minor；建议补一句按意图暴露不同工具白名单） | 无 | 与 app.prompt.workflow、tools 分工清晰 |
| `agt.harness.patterns.parallel-orch` | 无 | 无 | 与 subagent、multi.topology 边界清晰 |
| `agt.harness.patterns.evaluator-optimizer` | 无 | 无 | 与 chaining-routing 的 gate、verification、reflection 边界清晰 |
| `agt.harness.patterns.langgraph-orchestration` | 无 | 无 | 与 loop.state-machine、recovery、permissions 边界清晰 |
| `agt.harness.eval.terminal-success` | 无 | 无 | 与 verification.terminal、coding.swebench、computer.webarena 边界清晰；SWE-bench Verified 未落源（minor） |
| `agt.harness.eval.reliability` | 无 | 无 | 与 terminal-success、cost、regression 边界清晰；audit 归因表述需精确（minor） |
| `agt.harness.eval.trajectory` | 无 | 无 | 与 cost-observability、regression、verification 边界清晰；TRAIL 类别表述可更精确（nit） |
| `agt.harness.eval.cost-observability` | 无 | 无 | 与 trajectory、infra.observability 边界清晰；缓存公式错误（major） |
| `agt.harness.eval.regression` | 无 | 无 | 与 verification.tests/feedback-loop、coding.patch-test 边界清晰 |

另注：`eval.md:78` 与 `ev.eval.agent` 的边界表述略窄（minor）；两主题的 10 个单元均实质具备九类认知要素（问题动机、定义假设、推导机制、手算示例、对比权衡、边界反例、前沿、自测、来源），且每个单元均引用至少 1 条 2024+ 来源。

## 5. 门禁输出

- `node scripts/check-agents-topic.mjs agt.harness.patterns` → `count: 0`，`problems: []`。文件统计：主题页 8,020 字符/2,988 汉字；5 个单元 12,758–14,282 字符、6,562–7,336 汉字；公式 90–188、表格 27–45、代码块 1–2、source 链接 8–10、站内链接 10–27。
- `node scripts/check-agents-topic.mjs agt.harness.eval` → `count: 0`，`problems: []`。文件统计：主题页 8,330 字符/3,215 汉字；5 个单元 14,507–16,975 字符、6,892–8,953 汉字；公式 91–243、表格 29–48、代码块 1、source 链接 5–11、站内链接 14–23。
- 人工核对：frontmatter 全部一致（`uid`/`kind`/`title`/`order`/`reviewed: "2026-12-25"`/`status: published`）；无 H1、标题无公式、无占位语、figcaption 纯文本、表格无裸 `|` 公式、显示公式独立成行；全部站内链接与 source ID 可解析；无跨文件长行复制。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/agents/harness/patterns/chaining-routing.md:245-251` — gate 期望成本漏计“坏但被接受”输出的下游返工 $0.03915\times0.20=0.00783$，0.02252 应为约 0.03035；结论“降到 0.0225”改为“降到约 0.0304”。
2. [major] `src/content/handbook/agents/harness/patterns/evaluator-optimizer.md:153-164` — 伪代码 `best ← (score, y_new)` 把当前 `y` 的评分配给 `y_new`，第 10 行在评估 `y_new` 前判断“质量下降”，第 1 行 `score(y)` 未定义、`ext` 在无 `verify` 时未定义；修复评估/更新顺序。
3. [major] `src/content/handbook/agents/harness/patterns/parallel-orch.md:79,234` — 按共同错误模型 $\rho=1$ 时 $p=0$、$P_{\text{maj}}=0$，与“还是 0.765”矛盾；改为“$\rho=1$ 时边际准确率降为 0”，或把 $\rho$ 重定义为错误相关系数并换公式。
4. [major] `src/content/handbook/agents/harness/eval/cost-observability.md:47-50` — 缓存费用公式应为 $\sum n^{\text{cache}}(p_{\text{cache}}-p_{\text{in}})$ 或等价形式；现式会漏计未命中输入（反例 0.00498 vs 正确 0.01218）。
5. [major] `src/content/handbook/agents/harness/eval/reliability.md:346` — 相关性方向写反：正相关使 $p_i^k$ 低估“全部成功”概率，负相关使其高估；按此改正。
6. [minor] `src/content/handbook/agents/harness/eval/terminal-success.md:116` — GAIA 划分按论文改为 166/300，或注明 HuggingFace 165/301 口径。
7. [minor] `src/content/handbook/agents/harness/eval/trajectory.md:141` — 47.6% 是成功轨迹占全部唯一轨迹的比例；成功轨迹保留率应写 76.5%（$3{,}900/5{,}100$）。
8. [minor] `src/content/handbook/agents/harness/eval/reliability.md:176,343,355` 与 `src/content/handbook/agents/harness/eval.md:94` — 排行榜审计归因改为“公开记录无法认证 model-specific、需配对实验；交叉研究显示排名反转”。
9. [minor] `src/content/handbook/agents/harness/eval.md:90` — “四组”改为“五组”。
10. [minor] `src/content/handbook/agents/harness/eval.md:78` — 明确与 `ev.eval.agent` 的分工（跨领域总览 vs harness 任务级实现/门禁）。
11. [minor] `src/content/handbook/agents/harness/patterns.md:34-60` — SVG 谱系轴与单元阅读顺序解耦，或改 caption 避免暗示单元 5 最自主。
12. [minor] `src/content/handbook/agents/harness/patterns/workflow-vs-agent.md:132-136`（补返回 workflow 分支）、`src/content/handbook/agents/harness/patterns/chaining-routing.md:186`（重试回到第 3 行并计费）、`src/content/handbook/agents/harness/patterns/langgraph-orchestration.md:37`（四元组→五元组、定义 $\Delta S$）、`src/content/handbook/agents/harness/eval/cost-observability.md:244`（明确 0.629/0.583 口径）、`src/content/handbook/agents/harness/eval/terminal-success.md:120`（SWE-bench Verified 补源）。
13. [nit] 两主题页与单元长度普遍高于目标区间（单元 12.8k–17.0k vs 7–11k；主题页 8.0k/8.3k vs 3–6k），可后续压缩重复示例；若干链接文本与目标标题不一致；`src/content/handbook/agents/harness/eval/trajectory.md:133` TRAIL 类别表述可更精确。

## 7. 亮点与总体判断

- 两主题整体质量高：问题动机—定义/假设—推导—手算—对比—误区—前沿—自测—覆盖检查闭环完整，手算算例绝大多数可逐步复算且与正文一致；来源元数据、年份与证据类型标注基本准确；2024+ 来源（`agents-matter-2024`、`anthropic-agent-sdk` 2025、`ms-patterns` 2025、`tau2-bench-2025`、`hal-2025`、`metr-horizon-2025`、`trail-2025`、`harness-leaderboard-audit-2026`、`swe-rebench-2025`、`langfuse-docs` 2025 等）真实支撑前沿讨论，而非只挂链接。
- 最突出的亮点：patterns 的 gate 概率账本（$P_{\text{good}}/P_{\text{bad}}/P_{\text{esc}}$ 全概率校验）、voting 误差相关性、sectioning 加速比与 orchestrator token 放大、检查点间隔 $k^*=\sqrt{2w/q}$、路径数指数爆炸与 reducer 交换律/幂等性；eval 的 `pass^k` 界与方差分解、$4\times8$ 矩阵、配对 McNemar 与样本量、成本—成功率盈亏平衡、GAIA/τ-bench/SWE-bench/WebArena 判定对照、TRAIL 定位与 SWE-rebench 去污染回归。
- 结论：两个主题均建议 **Pass with fixes**；修复 1 个 blocker 与 4 个 major 后可通过验收。残余风险：patterns 前沿以工程博客/官方文档为主，缺少 2025–2026 对照实验（作者已诚实说明）；`ev.eval.agent` 与 `agt.harness.eval` 的边界需在后续跨域整合时统一口径；单元长度普遍高于目标，建议后续在不损失算例的前提下压缩重复的误区/表格。

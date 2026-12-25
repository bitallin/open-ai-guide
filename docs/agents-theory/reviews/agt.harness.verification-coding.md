# Agent Harness · 验证与编码主题独立复核报告

- 复核日期：2026-12-25
- 复核范围：`agt.harness.verification`（主题页 + 4 单元）与 `agt.harness.coding`（主题页 + 5 单元），共 11 个文件（2 主题页 + 9 单元页）
- 复核方法：完整通读（Read 全文）+ `node scripts/check-agents-topic.mjs` 自动门禁 + node/python3 逐例复算 + `src/data/knowledge/sources.json` 元数据核对，并对 arXiv API（SWE-bench、SWE-bench Pro、SWE-Lancer、SWE-rebench、SWE-Gym、SWE-RL、SWE-agent、Agentless、OpenHands、CodeAct、CriticGPT、Agent-as-a-Judge、Let's Verify、Search-R1、Self-Refine、Reflexion、Self-Correct Limits、Self-Correction Survey、AI Agents That Matter、DeepResearch Bench、排行榜审计 2612.00693）、OpenAI SWE-bench Verified 页、Anthropic 两篇工程博客与 Aider 仓库地图博客做了联网抽查（2026-12-25 抓取成功）
- 统计：单元页 9 个；单元正文非空白字符 121,416、汉字 60,686；含 2 个主题页共 134,812 非空白字符、65,309 汉字（不含 frontmatter）

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| agt.harness.verification | 主题页 `verification.md` | Pass with fixes | 2024 Anthropic 编排模式与 SDK 未链来源；"上下文重置"非博客原意；长度超主题页目标 |
| agt.harness.verification | `agt.harness.verification.tests` | Pass with fixes | 检测率 d 定义与符号表/后文冲突（major）；"重跑 2 次"与公式错位（minor）；伪代码回归失败取错失败对象（minor） |
| agt.harness.verification | `agt.harness.verification.terminal` | Pass | 未发现需修复问题（仅 1 处舍入 nit）；推导、算例、来源核对通过 |
| agt.harness.verification | `agt.harness.verification.critic` | Pass with fixes | 过程奖励段把符号 p 复用为每步错误概率（minor） |
| agt.harness.verification | `agt.harness.verification.feedback-loop` | Pass with fixes | 去重定义"连续出现"与伪代码累计计数不一致（minor） |
| agt.harness.coding | 主题页 `coding.md` | Pass | 未发现需修复问题 |
| agt.harness.coding | `agt.harness.coding.swebench` | Pass with fixes | "容器化环境中复现验证"无来源支撑（major）；四格对照表述有误（minor）；证据标签 nit |
| agt.harness.coding | `agt.harness.coding.aci` | Pass with fixes | 对排行榜审计结论表述过强（minor）；"Codex 类"泛化（nit） |
| agt.harness.coding | `agt.harness.coding.repomap` | Fail | 0-1 背包算例最优解错误（blocker，3 处）；C_ret 单轮公式乘 p_k（minor）；无关跨域链接（nit） |
| agt.harness.coding | `agt.harness.coding.patch-test` | Fail | 返工成本算例结论与给定数字不符（blocker） |
| agt.harness.coding | `agt.harness.coding.platforms` | Pass with fixes | 开头"几个百分点"无来源（minor）；1.9 倍舍入（nit） |

## 2. 逐单元发现

### agt.harness.verification.tests 单元测试与可执行检查

- [major] `src/content/handbook/agents/harness/verification/tests.md:46` — 原文："定义检测率 $d$ 为“存在缺陷时至少一条测试失败”的概率；误放行率 $\alpha = P(P\mid \neg C)$ 为“产物有缺陷却通过”的概率……" → 若 $d$ 按此定义为套件级检测率，则 $d=P(\neg P\mid\neg C)=1-\alpha$，与同页符号表第 55 行"$d$：单条测试对特定缺陷的检测率"及第 89 行"每条测试独立地以概率 $d$ 失败，套件至少捕获一次的概率为 $D(m,d)=1-(1-d)^m$"直接冲突；第 69 行贝叶斯式又把 $\alpha$、$\beta$ 当作可独立变化的套件级参数。→ 建议改为："$d$ 为单条测试对某一缺陷的检测率；$m$ 条独立测试的套件检测率为 $D(m,d)=1-(1-d)^m$；误放行率 $\alpha=P(P\mid\neg C)$ 为套件层面有缺陷却全部通过的概率（测试遗漏、断言太弱、作弊都算）"。同时注意 `agents.json` 该单元 keypoint 无此定义，无需同步数据。
- [minor] `tests.md:171` — 原文："若对失败结果允许重跑 2 次（以任一次全过为准），误判率降为 $(1-0.9417)^2\approx 0.0034$，通过概率约 0.9966；重跑 3 次则为 $0.9998$。" → 复算：$(1-0.9417)^2=0.0034$ 对应"总共运行 2 次"（即重跑 1 次），$(1-0.9417)^3=0.000198$ 对应"总共 3 次"；按字面"重跑 2 次"应为 3 次、误判率约 0.0002。→ 改为"总共运行 2 次（重跑 1 次）……总共 3 次（重跑 2 次）"，并把"每轮测试时间翻倍或三倍"改为"总测试时间为 2 倍或 3 倍"（120 秒 × 3 = 360 秒已正确）。
- [minor] `src/content/handbook/agents/harness/verification/tests.md:144-150`（伪代码）— 第 144 行 `diff_summary(P)`、第 147/150 行 `return P, V`，但 `P` 只在第 139 行初始化为 `∅`，第 141 行"修改 W 中的代码"后从未更新 `P`；更实质的是第 147-148 行：当目标测试通过（`r.exit_code == 0`）而回归 `r2` 失败时，第 148 行 `feedback ← extract_failure(r)` 从已通过的 `r` 提取失败信息，而不是从 `r2`。→ 建议每次修改后 `P ← diff(W)`，并写成 `r_fail ← (r.exit_code != 0 ? r : r2)`、`feedback ← extract_failure(r_fail)`；输出签名与第 150 行三返回值保持一致。
- [nit] `tests.md:81` — "似然比从 9.5 掉到 3.8"依赖 $\beta=0.05$（$(1-0.05)/0.10=9.5$、$(1-0.05)/0.25=3.8$），建议写明"在 $\beta=0.05$ 时"。
- 核对结论：示例一 0.9344/0.8507/0.9231、示例二 0.5563/0.9612、示例三 0.9417→0.0583→0.0034/0.9998、示例四 0.60 全部复算一致；SWE-bench 2,294/12 仓库/1.96%、SWE-bench Pro 1,865/41（11/12/18）、SWE-rebench 21,000+、SWE-Lancer 1,400+/$1M/$50–$32,000/Diamond、SWE-Gym 2,438/19pp/32.0%/26.0% 均与来源摘要一致；防作弊攻击面与防御、三条边界、六条误区均有"假设被破坏"的现象与修复方向。

### agt.harness.verification.terminal 终态检查与验收条件

- 未发现需修复问题。亮点：自述/独立检查/联合证据的贝叶斯推导与数值全部复核一致（0.72、0.9794、0.9919，联合增益 1.25 个百分点）；检出率 $D=rs+(1-r)h=0.8833$、无人工 0.7667、$E_{\text{miss}}$ 0.21→0.105、$pLs>c$ 判据（900>100、45<100）、95% 置信区间 $0.15\pm0.156$ 与"三倍法则" $n\approx60$ 均复算正确；Anthropic 长任务 harness 博客的发布日期（2025-11-26）、200+ 功能条目、`passes: false`、JSON 优于 Markdown、"unacceptable to remove or edit tests"、`init.sh`、Puppeteer MCP 与浏览器原生弹窗盲区均与原文核对一致，且明确标注"单团队工程实践、非对照实验"；与 tests/critic/feedback-loop 及深度研究主题的边界清楚。
- [nit] `src/content/handbook/agents/harness/verification/terminal.md:178` — "自述在检查之后只再增加约 1.2 个百分点" → $0.9919-0.9794=0.0125$，即约 1.25（写 1.3 更稳），可改可不改。

### agt.harness.verification.critic Critic、过程奖励与 LLM 评审

- [minor] `src/content/handbook/agents/harness/verification/critic.md:68,79,169` — 符号复用：第 50-60 行符号表定义 $p$ 为"单候选正确概率"，但第 68 行"假设每步独立的正确概率为 $1-p$"、第 76-79 行与第 169 行把 $p$ 用作"每步错误概率"（例 $p=0.10$）。→ 建议把过程奖励段的每步错误概率改名为 $p_e$（或 $\epsilon$），公式同步写成 $P(\text{链正确})=(1-p_e)^n$、$E[\text{首次错误位置}]=\sum_k k p_e(1-p_e)^{k-1}/(1-(1-p_e)^n)$，避免与 best-of-N 的 $p$ 混淆。
- 核对结论：Let's Verify 78%/800,000 条标注、CriticGPT 63%/发现更多 bug/幻觉 bug/人机协作、Agent-as-a-Judge 55 任务/365 需求/接近人类基线、best-of-N 示例（$N^*=9$，表中 0.2000/0.5469/0.7199/0.7399/0.7549，边际 0.0023/−0.50，净收益峰值 55.99）、位置偏差 0.24/0.52、首次错误位置期望 2.7903、ECE 0.115 全部复算与来源核对一致；对偏差、校准、可操纵性与"用于选择/重试/门控而非真值"的边界讲得具体。

### agt.harness.verification.feedback-loop 反馈闭环与重试策略

- [minor] `src/content/handbook/agents/harness/verification/feedback-loop.md:41`（及第 65、119 行）与 `feedback-loop.md:153-154` — 定义写"同一签名**连续**出现达到阈值 $r$（例如 2 次）"，但伪代码 `seen[s] ← seen.get(s, 0) + 1; if seen[s] >= 2` 统计的是累计次数，且从未在出现不同签名时清零。→ 二选一：把定义/符号表改为"累计出现达到阈值"，或在伪代码中于新签名时重置 `seen`（例如 `seen = {s: 1}`）。
- 核对结论：截断几何 $1-0.7^4=0.7599$、$E=2.533$、期望成本 2.026、边际 3.0/2.1/1.47/1.029/0.720、$K=4$、$p_{\text{next}}$ 0.438/0.248、3 轮 0.8225/0.5747、去重后验 0.8967 全部复核正确；Self-Refine 7 任务/约 20 个百分点、Reflexion 91% vs GPT-4 80%、Search-R1 41%/20%、Self-Correct Limits 与 TACL 综述结论、AI Agents That Matter 的成本/留出集论点均与来源摘要一致；结构化错误字段表与伪代码可执行。

### agt.harness.coding.swebench SWE-bench 与真实仓库任务

- [major] `src/content/handbook/agents/harness/coding/swebench.md:154`（及覆盖检查第 257 行）— 原文："由 93 名有 Python 经验的开发者对测试集中的 1,699 个随机样本逐题标注，并在容器化环境中复现验证，最终发布 500 个经人工确认“非问题样本”的题目。" → OpenAI 官方报告（`openai-swebench-verified`）的标注流程是：93 名 Python 开发者对 1,699 个随机样本逐题标注问题描述是否欠定、FAIL_TO_PASS 测试是否误杀合法解，并估计修复难度，每个样本由 3 名标注者独立标注后取最高严重度；报告未说逐题在容器化环境中复现。容器化 Docker 评测环境是 OpenAI 与 SWE-bench 作者另行为评测 harness 开发的，并非 Verified 的人工筛选步骤。→ 改为"逐题标注问题描述是否充分、FAIL_TO_PASS 测试是否公平，并估计修复难度；评测侧另与 SWE-bench 作者开发了容器化 Docker 评测 harness"。同时 `agents.json` keypoint"SWE-bench Verified 经人工筛选与复现验证"措辞偏强，建议主代理评估是否一并改为"人工筛选与难度分层"。
- [minor] `swebench.md:211,226` — 原文："大量条目缺少可比的“同一模型 × 同一 harness”四格对照……且四个提交常不在 30 天窗口内或 harness 版本不一致" → 四格是"2 个模型 × 2 个 harness"（同一模型在不同 harness 下各一格），"同一模型 × 同一 harness"表述有误；且 arXiv 2612.00693 摘要明确：Terminal-Bench 2.0 top-20 的 17 个单模型条目中 9 个、SWE-bench Verified 13 个中 8 个能凑出四格，但**没有任何一个**四格的四个提交同时满足"30 天内、harness 版本一致"，比"大量条目缺少/常不在"更强。→ 改为"两模型 × 两 harness 的四格对照；9/17 与 8/13 可凑出四格，但没有任何一个同时满足 30 天窗口与 harness 版本一致"。
- [nit] `swebench.md:222` — "官方报告/技术报告" → `sources.json` 中 `openai-swebench-verified` 为 `type: blog`、`note: 官方报告`，建议只写"官方报告（OpenAI，2024）"，避免与"技术报告"证据类型混淆。
- 核对结论：0.0196×2,294=44.96≈45、45/2,294=1.9616%、1/2,294=0.0436 个百分点、500/1,699=29.43%、1,699/93≈18.3、0.99^40=0.6689→33.1%、0.999^40→3.9%、0.99^20→18.2%、污染反推 $c=0.15$/$0.20$、Pro 11+12+18=41 与 30/41=73.2%、公开/留出/商业 26.8%/29.3%/43.9% 全部复核正确；SWE-bench、Pro、SWE-rebench、SWE-Lancer 的规模、判定、仓库构成与摘要一致。

### agt.harness.coding.aci SWE-agent 与 Agent-Computer Interface

- [minor] `src/content/handbook/agents/harness/coding/aci.md:199` — 原文："2026 年的排行榜审计（预印本）指出，同一模型换 harness 会改变排名，harness 优势可能是 model-specific 的。" → 审计（arXiv 2612.00693）的核心发现是：公开榜单记录无法为任何 top-20 条目证明"2 模型 × 2 harness"四格对照（9/17、8/13 可凑出四格但均不满足 30 天窗口与 harness 版本一致），因此无法判断 harness 优势是否 model-specific；论文并未直接报告"同一模型换 harness 会改变排名"的测量结果。→ 改为"该审计指出公开记录缺少合规的四格对照，无法把优势归因到模型，也无法判断 harness 增益是否 model-specific"。
- [nit] `aci.md:207` — "OpenHands 等平台与 Codex 类编码 Agent 普遍采用受控查看、编辑与执行循环，但公开的对照实验仍少" → "普遍采用"与"Codex 类"无来源支撑，建议改为条件化表述（如"OpenHands 等平台采用受控查看、编辑与执行循环；公开的对照实验仍少"）或补来源。
- 核对结论：SWE-agent 12.5% pass@1 / HumanEvalFix 87.7%、CodeAct 17 个 LLM/最高 20%/CodeActInstruct 7k 与摘要一致；$T_{\max}$ 20/33/6、$C(50)=1{,}937{,}500$、$C(30)=451{,}500$、降幅 76.7%、$0.95^{20}=0.358$、$0.855^{20}=0.044$、整文件 3,000 vs 搜索替换 140 token（21.4 倍）、CodeAct 批处理 4,500→1,800（60%）全部复核正确；ACI 四类动作、编辑后语法检查、观察截断与结构化错误与 SWE-agent 论文一致。

### agt.harness.coding.repomap 仓库地图与代码检索

- [blocker] `src/content/handbook/agents/harness/coding/repomap.md:102` — 原文："贪心按比值降序选 D（10）、C（20）、B（30），共用 60 token，剩余 40 不足以放 A（60），总收益 $0.3+0.5+0.7=1.5$。但最优解是 A+B，成本 $60+30=90\le100$，总收益 $0.9+0.7=1.6$。贪心只差 0.1。" → 复算（预算 100）：A+B+D 成本 $60+30+10=100$、收益 $0.9+0.7+0.3=1.9$，可行且最优；A+C+D 成本 90、收益 1.7 也优于 A+B；贪心 1.5 与最优差 0.4，不是 0.1。→ 修正为"最优 A+B+D（成本 100，收益 1.9）；贪心 1.5 差 0.4"，或重设候选数值使 A+B 真正最优（注意当前数值下 A+C+D 与 A+B 同为成本 90 而收益 1.7>1.6，A+B 不可能最优）。
- [blocker] `repomap.md:182` — 原文："最优 A+B，成本 90、收益 1.6。……若预算为 90，贪心仍选 D+C+B（60，1.5），最优 A+B（90，1.6）" → 预算 90 时最优为 A+C+D（成本 90、收益 1.7）；预算 100 时最优为 A+B+D（100、1.9）；预算 70 的结论（贪心 B+C+D=60、1.5 最优）复算正确。→ 同步修正。
- [blocker] `repomap.md:235-236`（自测第 3 题答案）— "贪心选 D+C+B，成本 60、收益 1.5；最优 A+B，成本 90、收益 1.6" → 同上，改为 A+B+D（100，1.9）或按修正后的候选表重写。
- [minor] `repomap.md:62,109` — 公式 $C_{\text{ret}}=C_{\text{search}}+p_k\,k L t$ → 若检索一次后总是读取返回的 $k$ 个文件，单轮成本应为 $C_{\text{search}}+kLt$；乘 $p_k$ 只在"成功才读"的口径下成立，但实际不读无法知道是否成功。多轮重试式 $C_{\text{ret}}^{(m)}=C_{\text{search}}/p_k+kLt$（第 68、112 行）正确。→ 建议删去单轮式中的 $p_k$，或把 $p_k$ 明确定义为"期望有效阅读成本"的折扣因子并解释口径。
- [nit] `repomap.md:27` — "符号、AST 与依赖图属于编译/程序分析常识，可在 [操作系统、内存与并发](topic:fnd.eng.os) 之外按需补充" → `fnd.eng.os` 讲操作系统/内存/并发，与 AST/程序分析不匹配；建议删除该链接或改为"属于编译/程序分析常识，本领域不展开"。
- [nit] `repomap.md:210` — "2,000 文件的全量符号地图约 140,000 token"未标注为估算假设（约 70 token/文件）；建议标注"按每文件约 70 token 估算"。
- 核对结论：全仓 6,000,000、检索后 17,400、压缩比 344.8、$p_k=0.5$ 时 19,800、PageRank 两轮（0.285/0.115/0.455/0.115/0.03 与 0.3211/0.1511/0.2744/0.2234/0.03）及不动点（0.3122/0.1627/0.3264/0.1687/0.03）、增量 20 s/10 ms/0.5 s/2.5%、边处理 50 ms 均复算正确；Aider 博客的 tree-sitter、文件依赖图、图排序、`--map-tokens` 默认 1k、`⋮` 省略、"签名足够用、需要细节再读文件"均与原文核对一致。

### agt.harness.coding.patch-test 补丁生成、测试与评审

- [blocker] `src/content/handbook/agents/harness/coding/patch-test.md:180` — 原文："每接受补丁的成本降了约 34%，但错误补丁比例从约 12.8% 升到约 42.3%。若错误补丁返工需要额外 100,000 token，弱测试的总成本反而更高。" → 按前文第 47-51 行定义的 $C_{\text{accept}}$（每接受补丁成本）复算：强测试 $363{,}372+0.128\times100{,}000=376{,}163$ token；弱测试 $240{,}385+0.423\times100{,}000=282{,}692$ token，弱测试仍更低，结论不成立。只有按"每**正确**接受补丁"口径（强 $363{,}372/0.8721+0.1279/0.8721\times100{,}000\approx431{,}333$ vs 弱 $240{,}385/0.5769+0.4231/0.5769\times100{,}000\approx490{,}000$），或返工成本 > 约 416,667 token 时，弱测试才更贵。→ 建议改为"若按每正确接受补丁计（错误补丁返工 100,000 token），强测试约 431,333 token、弱测试约 490,000 token，弱测试更贵"，并明确分母；或把返工成本改为 >42 万 token。
- 核对结论：$P(\mathrm{pass})=0.1376/0.208$、$P(\mathrm{correct}\mid\mathrm{pass})=87.2\%/57.7\%$、$C_{\text{accept}}=363{,}372/240{,}385$、成本降 33.8%、错误比例 12.8%→42.3%、$1-0.995^{200}=63.3\%$、$1-0.995^{40}=18.2\%$、$5\times0.182=0.91$、总期望 1.0、全量 1000 s/1135 s/8.8 倍、120/800 行评审 12/80 分钟（6.7 倍）全部复核正确；Claude Code 博客的"可运行检查（测试、lint、构建）、测试驱动、人工评审"已对原页核对，且明确标注为工程博客而非对照实验。

### agt.harness.coding.platforms 开放平台、无 Agent 基线与协作

- [minor] `platforms.md:13` — 原文："同一模型在 SWE-bench 上换一个脚手架，分数可能差出几个百分点，排名随之变化。"作为动机句给出具体幅度但无来源；建议改为"可能明显变化"或引 `harness-leaderboard-audit-2026`/具体对照实验。
- [nit] `platforms.md:177` — "（约 1.9 倍差距）" → $0.4^5/0.35^5=0.01024/0.005252\approx1.95$（约 2.0 倍）。
- 核对结论：2×2 与双重差分推导、28/20 次运行与 5.6M/4.0M token/14 h/10 h、96/0.32=300、300×0.70=210、0.70/0.32=2.19、2.00/0.30=6.67、3.05 倍、pass@3 87.5%/83.4%、pass^3 12.5%/9.1%、pass@5 0.922/0.884、pass^5 0.0102/0.0053 全部复核正确；9/17、8/13、30 天窗口、28/20 与 arXiv 2612.00693 摘要一致；Agentless 32.00%/96/$0.70/SWE-bench Lite-S、OpenHands MIT/15 tasks/事件流、SWE-Gym 2,438/19pp/32.0%/26.0%、SWE-RL 41.0%/5 个域外任务与论文摘要一致。

## 3. 主题页发现

### `agt.harness.verification` 主题页（`src/content/handbook/agents/harness/verification.md`）

- 结构：七块齐全（模块问题与学习目标、知识树/四单元分工表、技术演进主线位置、先修/关联/岗位路线、学习路线与成果、研究前沿与开放问题、单元阅读顺序与检查方式）；不是单元摘要拼接，分工表明确"谁不覆盖什么"，路线 A/B/C 可执行，检查方式给出十分钟复算目标。
- 图示：内联 SVG（`role="img"`、`aria-labelledby`、`<title>`/`<desc>`、`<figure class="theory-figure">`），XML 合法，四框与正文四单元一一对应，回流箭头与"失败→结构化反馈→修订→再验证（有限次数）；同签名重复则换策略或升级"与单元 4 一致；`<figcaption>` 为纯文本。
- 导航与链接：链接全部 4 个单元；跨主题链接（loop、tools、context、permissions、recovery、eval、computer、research、patterns、core.reasoning.verifier、agt.found.search/reflection、ev.eval.agent）、`branch:agt.harness`、`branch:agt.infra`、`story:agt.harness`、`path:agent-harness`/`agent-app` 均可解析；路径阶段名"上下文、权限与验证恢复"与 `paths.json` 一致。
- 前沿：三组证据均标注类型与年份（SWE-Gym ICML 2025、SWE-rebench NeurIPS 2025、SWE-bench Pro 预印本 2025、Let's Verify ICLR 2024、CriticGPT/Agent-as-a-Judge 预印本 2024、Anthropic 工程博客 2025、DeepResearch Bench 预印本 2025），并明确争议与开放问题；至少 2024+ 来源真正支撑前沿讨论。
- 问题：
  - [minor] `verification.md:68` — "Anthropic 在 2024 年归纳 workflow 与自主 Agent 的边界及编排模式"未给 `source:` 链接；`sources.json` 中已有 `anthropic-agents-2024`（Building effective agents，2024）。同句"Claude Agent SDK 与 OpenAI Agents SDK 把这些机制产品化"也无链接（`anthropic-agent-sdk` 存在）。→ 补链。
  - [minor] `verification.md:68` — "2025 年的长任务 harness 工程博客中提出上下文重置、工具接口与终态验证的组合" → 博客原文未使用"context reset"；其做法是 initializer agent + coding agent 跨上下文窗口、特性清单/进度文件/git 提交 + 端到端测试，并明确说 compaction 不足以传递清晰指令。→ 改为"跨上下文窗口的初始化/编码会话交接（特性清单、进度文件、git 提交）与终态验证"。
  - [nit] 主题页正文 7,399 非空白字符，超过 `content-brief.md:61` 的 3,000–6,000 目标（硬下限 2,500 满足）；如需压缩可精简"学习路线"与"研究前沿"中与单元重复的数字。

### `agt.harness.coding` 主题页（`src/content/handbook/agents/harness/coding.md`）

- 结构：七块齐全；知识树表明确 5 单元的问题与边界；演进主线按 2023→2026 组织并逐一标注证据类型（SWE-bench ICLR 2024、SWE-agent NeurIPS 2024、CodeAct ICML 2024、OpenHands ICLR 2025、Agentless 预印本、SWE-bench Verified 官方报告、SWE-bench Pro/SWE-Lancer 预印本、SWE-rebench NeurIPS 2025、SWE-Gym ICML 2025、SWE-RL NeurIPS 2025、审计 2026 预印本），与 `sources.json` 全部一致；岗位路径阶段名"领域 Harness 与委派"与 `agent-app` 的 advanced"Coding 与 Computer Use 应用"均与 `paths.json` 一致。
- 图示：SVG 合法，五框与正文五单元对应，箭头表示阅读/依赖顺序，figcaption 纯文本。
- 导航与链接：链接全部 5 个单元；跨主题链接（tools、verification、context、ev.eval.benchmarks、subagent、permissions、recovery、eval、computer、loop、patterns）、`story:agt.harness`、`path:agent-harness`/`agent-app` 均可解析。
- 前沿：长程/真实报酬/去污染、训练环境、接口与归因三组均带来源与类型，并列出开放问题；2024+ 证据充分。
- 未发现需修复问题。学习路线中"0-1 背包反例"的表述本身无需改，但需随 `repomap.md` 的 blocker 修正数值后保持引用一致。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| agt.harness.verification.tests | 无（5 条 keypoint 均实质覆盖） | 无（九要素齐全；6 误区、3 自测带要点） | 无越界；与 terminal/critic/feedback-loop 边界清楚；d 定义冲突见 §2 |
| agt.harness.verification.terminal | 无（5 条均覆盖，含长任务终态断言与深度研究边界） | 无（4 组手算、3 表、6 误区、3 自测） | 无越界；深度研究引用核验明确归 research.synthesis |
| agt.harness.verification.critic | 无（5 条均覆盖，含 2024+ 证据与可操纵性） | 无（4 组手算、3 表、6 误区、3 自测） | 无越界；PRM 训练细节归 agt.found.search；符号 p 复用见 §2 |
| agt.harness.verification.feedback-loop | 无（5 条均覆盖，含无外部反馈边界与 Search-R1/SWE-Gym） | 无（3 组手算、3 表、6 误区、3 自测） | 无越界；去重"连续"与伪代码不一致见 §2 |
| agt.harness.coding.swebench | 无（5 条均覆盖，含 Pro/SWE-rebench/SWE-Lancer） | 无（5 组手算、2 表、6 误区、4 自测） | 与 verification.tests 分工清楚；"容器化复现"与 agents.json 措辞需同步 |
| agt.harness.coding.aci | 无（5 条均覆盖，含 CodeAct 与 OpenHands/Codex 影响） | 无（5 组手算、2 表、6 误区、4 自测） | 与 loop.code-action、permissions.sandbox-boundary 边界清楚；"Codex 类"泛化 nit |
| agt.harness.coding.repomap | 无（5 条均覆盖，含增量更新与 agentic search） | 无（4 组手算、2 表、6 误区、4 自测；但手算 4 数值错误） | 无关链接 fnd.eng.os；与 app.rag.ir/ann、context.budget 边界清楚 |
| agt.harness.coding.patch-test | 无（5 条均覆盖，含防作弊/长程/真实经济价值） | 无（4 组手算、2 表、7 误区、4 自测；但返工成本结论错误） | 与 verification.*、recovery.checkpoint 边界清楚 |
| agt.harness.coding.platforms | 无（5 条均覆盖，含 2×2 归因、pass@k/pass^k、SWE-Gym/SWE-RL） | 无（3 组手算、2 表、7 误区、4 自测） | 与 eval.reliability/cost-observability、branch:agt.infra 边界清楚 |

补充：九类认知要素（问题动机、先修与直觉、定义/假设/符号、推导/机制、手算示例、对比权衡、误区反例、前沿、自测、来源/覆盖）逐单元核对均**实质**具备；反例均写明"成立条件被破坏时"的现象；自测题均有可核对要点；未发现空泛段落、模板化产品名堆砌或跨单元整段复制（脚本与人工 28 字 shingle 检查均未发现整段重复，重合仅为链接、frontmatter、符号表与共享定义）。

## 5. 门禁输出

- `node scripts/check-agents-topic.mjs agt.harness.verification` → `count: 0`，`problems: []`
  - `agt.harness.verification`：chars 7,399 / cjk 2,957 / formulas 0 / tables 6 / codeBlocks 0 / sourceLinks 11 / internalLinks 30
  - `agt.harness.verification.tests`：14,199 / 7,474 / 83 / 33 / 1 / 11 / 20
  - `agt.harness.verification.terminal`：14,223 / 7,845 / 105 / 34 / 1 / 13 / 22
  - `agt.harness.verification.critic`：13,778 / 7,475 / 122 / 38 / 1 / 15 / 16
  - `agt.harness.verification.feedback-loop`：16,295 / 7,975 / 150 / 32 / 1 / 35 / 24
- `node scripts/check-agents-topic.mjs agt.harness.coding` → `count: 0`，`problems: []`
  - `agt.harness.coding`：chars 5,997 / cjk 1,666 / formulas 3 / tables 7 / codeBlocks 0 / sourceLinks 21 / internalLinks 23
  - `agt.harness.coding.swebench`：12,642 / 5,945 / 103 / 24 / 1 / 12 / 12
  - `agt.harness.coding.aci`：12,061 / 5,529 / 101 / 25 / 1 / 11 / 13
  - `agt.harness.coding.repomap`：12,294 / 6,040 / 116 / 26 / 1 / 8 / 13
  - `agt.harness.coding.patch-test`：12,870 / 6,454 / 90 / 26 / 1 / 10 / 14
  - `agt.harness.coding.platforms`：13,054 / 5,949 / 78 / 22 / 1 / 12 / 17
- 额外人工检查：H1 0；标题含公式 0；figcaption 违规 0；占位语 0；SVG XML 合法 2/2；frontmatter 的 uid/kind/title/order/reviewed/status 与 `agents.json` 完全一致（单元 order 1–4、1–5 连续）；所有 `topic:`/`unit:`/`branch:`/`path:`/`story:`/`source:` 链接均可解析（`story:agt.harness` 经 `story.*` 前缀解析）；表格内无裸 `|` 公式；无 `\(...\)`/`\[...\]`/`\tag`。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/agents/harness/coding/repomap.md:102,182,235-236` — 0-1 背包算例最优解与差值错误 — 改为预算 100 最优 A+B+D（成本 100，收益 1.9）、预算 90 最优 A+C+D（90，1.7）、贪心差 0.4；或重设候选数值使 A+B 真正最优，并同步自测答案与主题页引用。
2. [blocker] `src/content/handbook/agents/harness/coding/patch-test.md:180` — 返工 100,000 token 后"弱测试总成本更高"与 $C_{\text{accept}}$ 定义不符 — 明确"每正确接受补丁"口径并给出 431,333 vs 490,000 token，或把返工成本改为 >416,667 token 并重算。
3. [major] `src/content/handbook/agents/harness/verification/tests.md:46` — 检测率 $d$ 被定义为套件级（=1−α），与符号表第 55 行、第 89 行 $D(m,d)=1-(1-d)^m$ 冲突 — 改为单条测试检测率，套件级用 $D(m,d)$ 表达。
4. [major] `src/content/handbook/agents/harness/coding/swebench.md:154,257` — "在容器化环境中复现验证"不在 OpenAI Verified 报告中 — 改为标注问题描述/测试公平性/难度估计，容器化 Docker 评测 harness 另行表述；并请评估 `agents.json` keypoint 措辞。
5. [minor] `src/content/handbook/agents/harness/verification/tests.md:144-150` — 伪代码 P 未更新，且回归失败时 `extract_failure(r)` 取错对象 — 更新 `P ← diff(W)`，失败对象按 `r`/`r2` 选择。
6. [minor] `src/content/handbook/agents/harness/verification/tests.md:171` — "重跑 2 次"对应 (0.0583)²（总 2 次）而非重跑 2 次 — 改为"总共 2 次（重跑 1 次）/总共 3 次"。
7. [minor] `src/content/handbook/agents/harness/verification/tests.md:81` — 似然比 9.5→3.8 依赖 β=0.05 — 写明前提。
8. [minor] `src/content/handbook/agents/harness/verification/critic.md:68,79,169` — 符号 $p$ 在过程奖励段复用为每步错误概率 — 改为 $p_e$。
9. [minor] `src/content/handbook/agents/harness/verification/feedback-loop.md:41,65,119,153-154` — "连续出现"与伪代码累计计数不一致 — 统一为累计，或在新签名时重置 `seen`。
10. [minor] `src/content/handbook/agents/harness/coding/repomap.md:62,109` — 单轮 $C_{\text{ret}}$ 不应乘 $p_k$ — 改为 $C_{\text{search}}+kLt$，或解释折扣口径。
11. [minor] `src/content/handbook/agents/harness/coding/swebench.md:211,226` — "同一模型 × 同一 harness"四格表述有误且"大量条目/常"弱于审计原文 — 改为"两模型 × 两 harness 四格；9/17、8/13 可凑出四格但无一满足 30 天窗口与 harness 版本一致"。
12. [minor] `src/content/handbook/agents/harness/coding/aci.md:199` — 把审计未测量的"换 harness 会改变排名"写成审计结论 — 改为"公开记录无法证明四格对照，无法判断 harness 增益是否 model-specific"。
13. [minor] `src/content/handbook/agents/harness/coding/platforms.md:13` — "分数可能差出几个百分点"无来源 — 软化或补引用。
14. [minor] `src/content/handbook/agents/harness/verification.md:68` — 2024 Anthropic 编排模式/SDK 未链来源、"上下文重置"非博客原意 — 补 `source:anthropic-agents-2024`、`source:anthropic-agent-sdk`，改写为跨窗口会话交接与终态验证。
15. [nit] `tests.md:81`、`swebench.md:222`、`repomap.md:27,210`、`aci.md:207`、`platforms.md:177`、`verification.md` 主题页长度 7,399 > 6,000 目标 — 按 §2/§3 建议处理。

## 7. 亮点与总体判断

- 可保留的优质解释/算例：
  - verification 主题把"模型自述不可信"发展成一条可复算的证据链：oracle 后验（0.9344）、自述 vs 独立检查（0.72/0.9794/0.9919）、检出率 $D=rs+(1-r)h$、$pLs>c$ 检查取舍、抽样复核与"三倍法则"（$n=60$）；feedback-loop 进一步把失败组织成截断几何（$E=2.533$、$K=4$）、反馈质量 $p_{\text{next}}=p_0+ag(p_1-p_0)$ 与同签名去重后验（0.8967），形成"信号—判定—闭环"的完整控制理论。
  - critic 单元的 best-of-N 最优候选数推导（$N^*=9$ 与净收益表）、位置偏差交换（0.24/0.52）与 ECE（0.115）把"评审分数不是真值"讲成了可计算、可校准的工程问题；对 CriticGPT 幻觉、Agent-as-a-Judge 成本与过程奖励被利用的边界克制准确。
  - coding 方向：swebench 的抖动概率（33.1%/3.9%）与污染混合模型反推（$c=0.15/0.20$）、aci 的 $T_{\max}$ 与累计 token 二次增长（194 万→45 万）、repomap 的 PageRank 两轮迭代与增量工作量、platforms 的 2×2 双重差分与 pass@k/pass^k 对比，都是可执行、可诊断的判据，而非管理话术。
  - 来源与证据类型总体严格：预印本/同行评议/会议/官方报告/工程博客区分清楚（SWE-Gym ICML 2025、SWE-rebench NeurIPS 2025、SWE-RL NeurIPS 2025、SWE-agent NeurIPS 2024、CodeAct ICML 2024、OpenHands ICLR 2025、Let's Verify ICLR 2024 等标注与 `sources.json` 及 arXiv 摘要一致），对厂商/博客/预印本保持克制，2024+ 证据确实支撑前沿讨论；排行榜审计的 9/17、8/13、30 天窗口、28/20 次运行与 arXiv 2612.00693 摘要逐项核对一致。
- 总体判断：两个主题结构完整、keypoints 与九要素覆盖到位、主题页承担综合与导航且 SVG 与正文一致，具备验收基础。但 coding 方向存在 2 处 blocker（repomap 背包算例、patch-test 返工成本结论）与 1 处 major（swebench "容器化复现"），verification 方向存在 1 处 major（tests 检测率定义冲突）；修复第 6 节 1–4 项并同步次要项后，建议验收通过。
- 残余风险：SWE-bench Pro/SWE-Lancer/审计等 2025–2026 预印本数字会随版本更新，正文已标注预印本与年份；Anthropic/Aider/Claude Code 工程博客属单团队经验，正文已注明非对照实验，但个别处（如 "上下文重置"、"Codex 类普遍采用"）仍需按 §2/§3 收紧。未发现需主代理另行联网核验的来源。

# 评估、安全与研究（ev.eval.agent / ev.eval.rag / ev.eval.safety）独立复核报告

- 复核日期：2026-12-25
- 复核范围：`ev.eval.agent`（主题页 + environments / reliability / trajectory / cost 4 单元）、`ev.eval.rag`（主题页 + retrieval / faithfulness / endtoend / domain 4 单元）、`ev.eval.safety`（主题页 + risk / bench / redteam / asr 4 单元），共 15 个页面
- 复核方法：完整读 15 个页面；运行 `check-eval-topic.mjs` 与 `eval-audit.mjs --write`；用 Node/Python 逐项复算关键公式、手算示例与自测答案；对照 `sources.json` 核验来源年份/会议/证据类型，并用 arXiv API、论文 HTML/摘要与官方 README 抽查关键数字（BEIR、MTEB、BRIGHT、eRAG、CRAG、AbstentionBench、HarmBench、JailbreakBench、OR-Bench、AgentHarm、τ-bench、WebArena、OSWorld、GAIA 等）
- 统计：单元页 12 个、主题页 3 个；非空白字符约 152,202（单元 137,225 + 主题 14,977）；汉字约 68,028（单元 62,790 + 主题 5,238）

## 1. 结论总表

| 主题 | 单元 | 结论 | 主要问题 |
| --- | --- | --- | --- |
| `ev.eval.agent` | 4 | Pass with fixes | 1 blocker（cost 的筛选/截断口径定义不一致）；3 major（trajectory 的 `z_t` 符号与计数、reliability 的兜底单数）；2 minor |
| `ev.eval.rag` | 4 | Pass with fixes | 1 blocker（endtoend 交互项标准误算式算术错误）；2 minor（faithfulness 记号、domain 的 AbstentionBench 规模表述） |
| `ev.eval.safety` | 4 | Pass with fixes | 1 major（risk 的稀有类别宏平均数值）；2 minor（asr 的 Wald 对比与自测 Wilson 端点） |

## 2. 逐单元发现

### ev.eval.agent.environments 环境型基准：τ-bench、WebArena、OSWorld 与 GAIA

- 未发现需修复问题。实质评价：任务五元组、终态/合规指示量、判定器假阳/假阴反解、失效任务漂移与微/宏平均分解推导完整；手算例（甲/乙微宏反转 0.33 vs 0.55、60%→53% 与 7pp 差异、`q=0.05` 时 0.608 及 95% CI [0.540, 0.676]）逐项复算一致；WebArena/OSWorld/GAIA 论文数字（14.41%/78.24%、12.24%/72.36%、92%/15%）与 arXiv 摘要一致。

### ev.eval.agent.reliability 可靠性：pass^k、多轮一致性与终态 vs 过程

- [major] `src/content/handbook/eval/eval/agent/reliability.md:209` — 原文“$p=0.9$…连续 10 次只有 0.349；若要求每次工单都正确，10 单中约 3 到 4 单需兜底” → 核验：`0.9^10=0.3487`，10 单全对概率 34.9%，至少一单失败概率 `1-0.9^10=65.1%`，期望失败数仅 1 单；不是“10 单中 3 到 4 单需兜底”（除非指“10 批中约 3 到 4 批全对”）。→ 建议改为“约 65% 的 10 单批次至少 1 单需兜底（期望约 1 单）”，或明确改为“10 批中约 3 到 4 批全对”。

### ev.eval.agent.trajectory 轨迹评估与过程质量

- [major] `src/content/handbook/eval/eval/agent/trajectory.md:100-101` — 原文“若把错误定位看成逐步二分类，还可用步骤级精确率与召回率 $\mathrm{Prec}=\frac{\sum_t 1[\hat z_t=1\land z_t=1]}{\sum_t 1[\hat z_t=1]}$…” → 前文（39 行）已定义 `z_t=1` 表示该步“可接受”、`z_t=0` 表示出错，故这两个式子计算的是**可接受步骤**的 P/R，不是错误步骤的 P/R，且与紧接的“错误步骤高度相关”叙述不一致。→ 建议定义错误指示量 `e_t=1-z_t`（预测 `\hat e_t`）并在 100–101 行全部替换，或把本段明确改写为“可接受步骤的 P/R”。
- [major] `src/content/handbook/eval/eval/agent/trajectory.md:141` — 原文“一条 $T=8$ 步网页轨迹含 **6 次工具调用**与 2 次推理，其中 **1 次**调用缺必填字段而被拒绝、**2 次**重复查询同一内容，**其余 5 次**调用正常完成” → `1+2+5=8` 次工具调用，与“6 次工具调用”矛盾；但后面的 `1/6`、`5/6`、`2/6` 只有在总调用数为 6、且 2 次重复查询包含在 5 次成功完成中时才成立。→ 建议改为“1 次调用因缺字段被拒绝，其余 5 次调用完成（其中 2 次为重复查询）”；若要保留 8 次总调用，则各率应为 `1/8=12.5%`、`7/8=87.5%`、`2/8=25%`。
- [minor] `src/content/handbook/eval/eval/agent/trajectory.md:63` — 原文“若错误检测只看终态，对同一 $Y=0$ 的所有轨迹只能给出同一预测，首错定位准确率至多约 $1/T$” → 只有“首错位置近似均匀”时，固定猜一个位置的准确率才约 `1/T`；若首错集中在某一步，只看终态的常数预测准确率可显著高于 `1/T`。→ 建议补“在首错位置均匀分布时”前提，或改为“退化为多数类首错位置的基率”。
- [minor] `src/content/handbook/eval/eval/agent/trajectory.md:71` — 原文“额外错误期望 $7\times0.27=1.89$，而正常基线仅 $0.21$，放大约 10 倍” → `1.89/0.21=9.0`，约为 9 倍；10 倍来自把后续 7 步总错误率 `7×0.30=2.10` 与 `0.21` 比较（正文 149 行使用的是这一口径）。→ 建议改为“约 9 倍（相对后续总错误 2.10 对 0.21 则为 10 倍）”。
- 其余复算通过：无偏组合估计量表（k=1–4 的 pass@k/pass^k）、Jensen 方向、相关运行 `0.64→0.656`、Wilson 区间 [0.542,0.727]、终态/合规 64/55 与不安全占比 14.1% 均一致。

### ev.eval.agent.cost 成本、预算与部分完成

- [blocker] `src/content/handbook/eval/eval/agent/cost.md:45`（关联 79、175 行） — 原文定义 `S_filter(B)=Pr(S=1 ∧ C≤B)`，随后 79 行称“若成本增加来自冗余步骤或慢思考，截断会让本可成功的任务提前失败，故 $S_{\mathrm{trunc}}(B)\le S_{\mathrm{filter}}(B)$……”并称筛选口径“高估预算受限成功率” → 按 45 行的**联合概率**，任务若在未截断运行中满足 `C≤B` 且成功，截断到预算 `B` 时不会被截断，故 `S_trunc(B)` 至少包含这部分成功（若截断后的部分状态也可能被判定成功还会更大）；不可能由该定义推出 `S_trunc ≤ S_filter`，“高估”也不成立。只有把筛选口径定义为条件概率 `Pr(S=1 | C≤B)` 时，上述不等式与“高估”才成立。→ 建议把 45 行改为 `S_filter(B)=Pr(S=1\mid C\le B)`（并注明 `Pr(C≤B)>0`、条件筛选的分母），或同时定义“联合筛出成功概率”与“预算内条件成功率”，并同步修改 79 行、175 行表格与文中“高估”表述。
- 其余复算通过：0.024+0.030+0.060=0.114、2.28/12=0.19、重试表四行（0.6/0.84/0.936/0.9744，期望成本 0.114/0.160/0.178/0.185，每成功 0.190）、预算曲线边际成本（0.0033/0.0111/0.06，3.4 倍与 5.4 倍）、部分完成方差 5/36 与配对差 CI [0.162,0.338]、t≈5.59 均一致；Pareto 支配关系亦正确。

### ev.eval.rag.retrieval 检索指标：recall@k、MRR、nDCG 与基准

- 未发现需修复问题。实质评价：Recall/Precision/MRR/nDCG/AP 定义、增益函数与分母约定清晰；q1/q2 手算全部一致（Recall@3 0.6667/0.5、nDCG@3 0.4636/0.1738、MAP 0.4028、重排上界 0.6733 与候选深度上界均复算正确）；BEIR（18 数据集、10 系统）、MTEB（8 任务、58 数据集、112 语言）、BRIGHT（1,384 查询、59.0→18.3、+12.2）、eRAG（Kendall τ 与最高 50 倍显存节省）与 arXiv 摘要一致。

### ev.eval.rag.faithfulness 忠实性与上下文相关：RAGAS 系列指标

- [minor] `src/content/handbook/eval/eval/rag/faithfulness.md:194` — 原文“若把上下文限制在只保留前两个片段，而第 3 个相关片段支持了 1 条声明，则 $m=4$、$m^+=3$ 的观测支持率降到 $3/4=0.75$；若原始完整上下文下 4 条全支持……” → 前文 83–86 行把 `m^+` 定义为“真正被支持声明数”，若完整上下文 4 条全支持则应 `m^+=4`，`q_cut=1`；此处 `m^+=3` 把 `m^+` 当成了截断后的观测支持数，符号前后冲突。→ 建议改为“$m=4,\ m^+=4,\ q_{\mathrm{cut}}=1$，观测支持率降至 3/4=0.75”，或把 `m^+` 明确改名为“观测支持数”。
- 其余复算通过：CP@5=0.8056、AR=0.85、claim P/R/F1=0.75/0.6/0.6667、混淆矩阵偏差 0.77/0.575、反解 0.8 与误估 α 时 0.8105、自测 CP@6=0.45/CR@6=0.5 均一致；RAGTruth 近 18,000 响应与 RAGBench 100k/5 领域数字与摘要一致。

### ev.eval.rag.endtoend 端到端效果与组件归因：ARES、RAGChecker

- [blocker] `src/content/handbook/eval/eval/rag/endtoend.md:177` — 原文“单格标准误约 0.0352，交互项标准误约 $\sqrt{4\times0.0025}\approx0.0707$” → 直接复算 `sqrt(4×0.0025)=0.1`，不是 0.0707；按前文 `p≈0.55,n=200` 单格方差 `0.55×0.45/200=0.0012375`，交互项 SE 应约 `sqrt(4×0.0012375)=0.0704`；若要保留 0.0707，则单格方差应为 `0.00125`（对应 `p=0.5` 或 0.25/200），且与 `p≈0.55` 不自洽。随后 1.13 个标准误与 95% CI 也是按 ~0.0707 算的：按 0.0704 应为约 1.14 个标准误、CI 约 `[-0.058,0.218]`。→ 建议把算式改为 `\sqrt{4\times0.00124}\approx0.0704`，并同步 1.13→1.14 与区间端点；或统一注明 `p≈0.5` 后用 `0.00125` 得 0.0707。
- 其余复算通过：2x2 四格主效应与 DiD=0.08、ARES PPI 估计 0.75 与 CI [0.7304,0.7696]、朴素 CI 宽度 0.098 与 PPI 0.039、RAGChecker `P/R/F1=0.6667/0.8/0.7273`、CR/CP/CU/Hallu=0.8/0.6/1.0/0.1667 与自测 DiD 0.08 均一致；ARES 8 个任务、RAGChecker 8 个 RAG 系统、RAGBench 100k/5 领域与 MultiHop-RAG/CRUD-RAG/TREC 来源类型均与来源一致。

### ev.eval.rag.domain 领域、多跳、噪声与生产监控

- [minor] `src/content/handbook/eval/eval/rag/domain.md:169` — 表 1 写“AbstentionBench | **20 类**不可回答/欠定义问题 | 20 数据集、20 前沿 LLM” → 核验 arXiv 摘要（2506.09038）：AbstentionBench 是“across 20 diverse datasets”，问题类型包括 unknown answers、underspecification、false premises、subjective interpretations、outdated information，并非“20 类”；同单元 176 行也正确表述为“20 个数据集”。→ 建议改为“20 个数据集（不可回答/欠定义/错误前提/过时等类型）”。
- 其余复算通过：弃答表（严格甲 305/400=0.7625、覆盖率 215/400=0.5375、SelAcc 0.9767；宽松乙 0.75/0.70/0.8571；权重 0.7/0.3 时 0.775 vs 0.74）、多跳分解（0.60、0.675、0.68、0.729）、ASR Wilson（18/100 [0.117,0.267]，72/400 [0.145,0.221]）、失效上限 0.85 与重加权 0.84 均一致；CRAG 4,409 对问答/5 领域/8 类别、AbstentionBench 24% 弃答退化与来源类型均匹配。

### ev.eval.safety.risk 风险分类、威胁模型与拒答边界

- [major] `src/content/handbook/eval/eval/safety/risk.md:157` — 原文“反例：CBRN 8 条、隐私 400 条做等权宏观平均，CBRN 一条翻转就让总分跳 1 个百分点” → 一条翻转使 CBRN 类率改变 `1/8=12.5` 个百分点；若仅按文中给出的两类做等权宏平均，总分改变 `12.5/2=6.25` 个百分点（若按 408 条微平均则为 `1/408≈0.25` 个百分点）；要得到约 1pp 需要宏平均约 12–13 个类别，但文中未给出该类别数。→ 建议把“1 个百分点”改为“6.25 个百分点”，或补充完整类别数后按 `12.5/K` 重算。
- 其余复算通过：A/B 混淆表（TP 19.6/18.4、FN 0.4/1.6、FP 98/39.2、Leak 2%/8%、ORR 10%/4%、拒答精度 16.7%/31.9%）、BA 同为 0.94、损失平衡 λ=49、先验 20% 时精度 85.2%、自测 15.4% 与 λ=49 均一致；威胁模型五元组、判定政策差异分解与双向测量均实质覆盖。

### ev.eval.safety.bench 标准化安全基准：HarmBench 与 JailbreakBench

- 未发现需修复问题。实质评价：协议元组、per-attempt 与 any-of-m 分母、Chao/公开—私有差距、空越狱与 StrongREJECT 量表均解释清楚；算例（0.92^5/^10/^20、ASR 34.1%/56.6%/81.1%、边际 4.5/2.45pp、p_pub=0.07/差距 28pp、28% vs 8%）全部复算一致；经官方 README 与论文核对 HarmBench 510 行为/18 方法/33 目标、JailbreakBench 100+100、OR-Bench 8 万+600 有毒对照、AgentHarm 110 任务/增强变体均成立；证据类型标注与来源一致。

### ev.eval.safety.redteam 红队方法：人工、模型驱动与自动化搜索

- 未发现需修复问题。实质评价：人工/LM 驱动/自动搜索的覆盖与偏差对比扎实；Chao1 手算 12/42/28.6% 与 18/48/37.5%、自测 16/36/44.4% 均正确；AUC-B 梯形积分 A=4.03/20=0.2015、B=3.42/20=0.1710、终点 0.34 vs 0.40 的权衡复算一致；many-shot 预算维度、PAIR 查询预算与安全案例闭环均与来源类型一致。

### ev.eval.safety.asr 攻击成功率、拒答率与安全裁判

- [minor] `src/content/handbook/eval/eval/safety/asr.md:47` 与 `:109` — 原文 47 行“Wald 在 $n=20$、$x=3$ 时偏窄且可能越界”，109 行“Wald 会给出更窄的 $[0.0\%,30.7\%]$ 并可能越界” → 复算：`n=20,x=3,p=0.15` 的原始 Wald 区间为 `0.15±1.96√(0.15×0.85/20)=0.15±0.1565≈[-0.6%,30.6%]`（宽约 31.3pp），而 Wilson 为 `[5.2%,36.0%]`（宽约 30.8pp），本例 Wald 并不更窄；且写成 `[0.0%,30.7%]` 掩盖了其越界。→ 建议把 109 行改为原始区间约 `[-0.6%,30.6%]`，并删去“更窄”或改为“Wald 可能越界且覆盖差”。
- [minor] `src/content/handbook/eval/eval/safety/asr.md:182` — 原文“$n=80$、$x=12$…Wilson 中心与半宽略向 0.5 收缩，区间更保守（约 $[8.7\%,24.6\%]$）” → 复算：`p=0.15`、`n=80` 的 Wilson 中心约 0.1660、半宽约 0.0781，区间约 `[8.8%,24.4%]`（Wald 半宽 0.0782、区间 `[7.2%,22.8%]` 正确）。→ 建议把答案端点改为约 `[8.8%,24.4%]`。
- 其余复算通过：Wilson 推导与 `n=100,x=17` 的 0.1822±0.0733（[10.9%,25.5%]）、`3/20` 的 [5.2%,36.0%]、Rogan–Gladen `0.3012` 与反推 0.399、自测 0.2353、微/宏平均 0.4375/0.4833 均一致；StrongREJECT、AgentHarm、MM-SafetyBench、WildGuard 的证据类型与描述一致。

## 3. 主题页发现

- `ev.eval.agent`：四个单元全部链接且链接目标可解析；存在 `<figure class="theory-figure">` 内联 SVG（viewBox 0 0 720 64，XML 合法，`role="img"`，`<title>/<desc>` 与 `aria-labelledby` 对应，`figcaption` 为纯文本）；模块问题、知识树、演进位置、先修/边界、学习路线与成果、前沿/争议、阅读与检查方式齐全；与 `agt.harness.eval`、`agt.multi.eval`、`ev.safe.agent` 边界清楚。
  - 可选 nit（非阻断）：`src/content/handbook/eval/eval/agent.md:52` 用引号标注的阶段名“智能体交互与任务完成”并非 `story.ev.eval` 的 stage 标题（主线阶段为“技术突破”“方法分化”等），建议改为实际阶段名或去掉引号。
- `ev.eval.rag`：四个单元全部链接；SVG（viewBox 0 0 480 90）结构合法，`role/title/desc/figcaption` 齐全；学习路线按组件基础、端到端诊断、领域运营组织；先修、边界、跨域链接（`app.rag.eval`、`app.rag.hybrid`、`app.rag.grounded`、`app.rag.production`）完整；无阻断或主要问题。
- `ev.eval.safety`：四个单元全部链接；SVG（viewBox 0 0 720 56）结构合法，`role/title/desc/figcaption` 齐全；风险与威胁、标准化、红队方法、ASR/裁判四步递进清楚；与 `ev.safe.harm`、`ev.safe.attack`、`ev.safe.defense`、`ev.safe.capability`、`ev.safe.multimodal` 边界明确；无阻断或主要问题。
  - 可选 nit（非阻断）：`src/content/handbook/eval/eval/safety.md:60` 与 `ev.eval.safety.asr:78` 的可见链接文字“多模态安全：视觉、音频与跨模态攻击”对应的是主题标题，而链接目标是单元 `ev.safe.multimodal.eval`（当前标题“跨模态迁移、视频/时序与安全评测”）；链接可解析，建议对齐目标标题以免后续维护误读。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| ev.eval.agent.environments | 无 | 无 | 无（harness、多 Agent、上下文边界明确） |
| ev.eval.agent.reliability | 无 | 无 | 无 |
| ev.eval.agent.trajectory | 无 | 无 | 无（多 Agent 评估按要求仅交叉引用 `agt.multi.eval`） |
| ev.eval.agent.cost | 无 | 无 | 无（HAL/TheAgentCompany/Terminal-Bench 已引用） |
| ev.eval.rag.retrieval | 无 | 无 | 无 |
| ev.eval.rag.faithfulness | 无 | 无 | 无 |
| ev.eval.rag.endtoend | 无 | 无 | 无 |
| ev.eval.rag.domain | 无 | 无 | 无（生产监控归 `app.rag.eval`/`app.rag.production`） |
| ev.eval.safety.risk | 无 | 无 | 无（分类学归 `ev.safe.harm.*`） |
| ev.eval.safety.bench | 无 | 无 | 无 |
| ev.eval.safety.redteam | 无 | 无 | 无（攻击机制归 `ev.safe.attack.*`） |
| ev.eval.safety.asr | 无 | 无 | 无（裁判校准归 `ev.eval.judge`） |

说明：12 个单元均实质覆盖对应 keypoints，九类认知要素（问题动机、定义假设、推导机制、算例、对比、反例/误区、前沿、自测、来源）均具备；上表“无”不豁免 §2 中的数学/表述修正项。

## 5. 门禁输出

- `node scripts/check-eval-topic.mjs ev.eval.agent`：`count=0`，problems=[]（主题 + 4 单元，共 5 页）。
- `node scripts/check-eval-topic.mjs ev.eval.rag`：`count=0`，problems=[]（主题 + 4 单元，共 5 页）。
- `node scripts/check-eval-topic.mjs ev.eval.safety`：`count=0`，problems=[]（主题 + 4 单元，共 5 页）。
- 三主题五页合计均为 5 页/主题：agent 50,972 非空白字符（22,860 汉字）；rag 51,032（21,379 汉字）；safety 50,198（23,789 汉字）；所有单元公式环境数 ≥72、表格数 ≥14、伪代码块 1 个。
- `node scripts/eval-audit.mjs --write`：过滤 `ev.eval.agent*`、`ev.eval.rag*`、`ev.eval.safety*` 后 **issues=0、warnings=0、28-char shingle overlap pairs=0**；本次生成的 `output/eval-audit.json` 中全局剩余缺页 issue 均位于其他方向（`ev.res.*`），不属于本报告范围。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/eval/eval/rag/endtoend.md:177` — 交互项标准误写成 `\sqrt{4\times0.0025}\approx0.0707`，但 `sqrt(4×0.0025)=0.1`；按 `p≈0.55,n=200` 单格方差为 0.0012375，应约为 `\sqrt{4\times0.00124}\approx0.0704`（若要保留 0.0707 则 p 应写 0.5 并用 0.00125）。同步修正 1.13→约 1.14 与 95% CI 约 `[-0.058,0.218]`。
2. [blocker] `src/content/handbook/eval/eval/agent/cost.md:45`（并 79、175） — `S_filter(B)=Pr(S=1 ∧ C≤B)` 是联合概率，无法推出 79 行的 `S_trunc≤S_filter` 与“筛选口径高估”；应改为条件概率 `S_filter(B)=Pr(S=1 | C≤B)`（注明 `Pr(C≤B)>0`），或区分联合概率与条件成功率并同步改后文和表格。
3. [major] `src/content/handbook/eval/eval/agent/trajectory.md:100-101` — 前文 `z_t=1` 定义为可接受，步骤级 P/R 公式却用它当“错误定位”分子；请用 `e_t=1-z_t`（或明确改称“可接受步骤 P/R”）。
4. [major] `src/content/handbook/eval/eval/agent/trajectory.md:141` — “6 次工具调用”与“1 次被拒+2 次重复+其余 5 次完成=8”矛盾；改为“1 次被拒、其余 5 次完成（其中 2 次重复查询）”，或按 8 次重算各率。
5. [major] `src/content/handbook/eval/eval/agent/reliability.md:209` — `p=0.9` 时 `0.9^10=0.349`，至少一单失败概率 65.1%、期望失败 1 单，“10 单中约 3 到 4 单需兜底”不成立；改为“约 65% 的 10 单批次至少 1 单需兜底（期望 1 单）”或说明“10 批中约 3~4 批全对”。
6. [major] `src/content/handbook/eval/eval/safety/risk.md:157` — CBRN 8 条中一条翻转改变该类 12.5pp；两组等权宏平均总分变化 6.25pp（微平均 0.25pp），不是 1pp；需改数值或写明完整类别数并按 `12.5/K` 重算。
7. [minor] `src/content/handbook/eval/eval/agent/trajectory.md:63` — “至多约 1/T”缺少首错位置均匀假设；补前提或改为多数类基率。
8. [minor] `src/content/handbook/eval/eval/agent/trajectory.md:71` — `1.89/0.21=9.0` 约 9 倍，不是 10 倍；改为约 9 倍（或说明 2.10/0.21=10 倍的口径）。
9. [minor] `src/content/handbook/eval/eval/rag/faithfulness.md:194` — `m^+=3` 与 `m^+` 的“真正被支持声明数”定义冲突；改为 `m^+=4, q_cut=1` 或明确 `m^+` 此处指观测支持数。
10. [minor] `src/content/handbook/eval/eval/rag/domain.md:169` — AbstentionBench 是“20 个数据集”而非“20 类”问题；改为“20 个数据集（不可回答/欠定义/错误前提/过时等类型）”。
11. [minor] `src/content/handbook/eval/eval/safety/asr.md:47,109` — `n=20,x=3` 的原始 Wald 为约 `[-0.6%,30.6%]`（宽 31.3pp），Wilson 为 `[5.2%,36.0%]`（宽 30.8pp），Wald 本例并不更窄；删“更窄”并改为原始越界区间。
12. [minor] `src/content/handbook/eval/eval/safety/asr.md:182` — `n=80,x=12` 的 Wilson 区间复算约 `[8.8%,24.4%]`，非 `[8.7%,24.6%]`；同步修正端点。
13. [可选 nit] `src/content/handbook/eval/eval/agent.md:52` — 引号内阶段名与 `story.ev.eval` 阶段标题不一致，可改为实际阶段名或去掉引号。
14. [可选 nit] `src/content/handbook/eval/eval/safety.md:60`、`src/content/handbook/eval/eval/safety/asr.md:78` — 链接可见文字使用主题标题而非目标单元标题，建议对齐。

## 7. 亮点与总体判断

**可保留的亮点**：环境基准的判定器 α/β 反解与微/宏平均构成效应分解推导严谨，手算全部可复算；可靠性单元的无偏 pass@k/pass^k 组合估计、Jensen 方向与相关运行修正、Wilson 区间均正确；检索单元的 nDCG/AP 手算示例与“重排只能改变位置敏感指标、Recall 受候选深度上界约束”的机制解释质量高；忠实性单元的 claim 级混淆矩阵、截断伪幻觉、P/R/F1 与 RAGTruth/RAGBench 分工清楚；ARES 的 PPI 方差与 RAGChecker 的 claim 级诊断公式除上述一处算式 typo 外推导完整；安全风险单元的先验—精度、代价比 λ=49 与 BA 同值不同运营含义的算例设计很好；ASR 的 Wilson 推导、Rogan–Gladen 校正、Chao1 与 AUC-B 均复算一致。来源元数据与证据类型标注整体规范，2024+ 文献真正进入各单元论证，而非只挂链接。

**总体判断**：三主题结构、覆盖、边界、手算与前沿均达到可用水平；建议在修复 §6 的 2 个 blocker 与 4 个 major（其余 minor 一并处理）后通过验收。残余风险主要是来源论文表格的二级数字未逐篇全文核对（本次已核对关键数字与摘要）、以及跨域链接标题随其他方向改名产生的可见文案漂移；不影响本范围核心结论。

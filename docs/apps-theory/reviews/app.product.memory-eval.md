# `app.product.memory` / `app.product.eval` 独立复核报告

- 复核日期：2026-12-25
- 复核范围：`src/content/handbook/apps/product/memory.md` 与 `memory/{short,longterm,episodic,eval}.md`，`src/content/handbook/apps/product/eval.md` 与 `eval/{dataset,judges,gates,online}.md`，共 10 个文件（2 个主题页 + 8 个单元）；配套核对 `src/data/knowledge/domains/apps.json` 与 `src/data/knowledge/sources.json`。
- 复核方法：完整通读 10 个页面；运行 `node scripts/check-apps-topic.mjs app.product.memory`、`node scripts/check-apps-topic.mjs app.product.eval` 与 `node scripts/apps-audit.mjs`；用 Node/Python 逐项复算公式与手算示例；核对 `keypoints`/来源元数据；通过 arXiv API/HTML、OpenReview 与 Crossref 核验论文年份、会议/期刊与摘要事实（2026-12-25）。
- 统计：单元页 8 个，非空白字符约 **114,465**，汉字约 **57,402**；连同 2 个主题页为 **128,192** 字符、**63,292** 汉字。分主题：`app.product.memory` 4 个单元 46,588 字符/20,193 汉字 + 主题页 4,679/2,044；`app.product.eval` 4 个单元 67,877 字符/37,209 汉字 + 主题页 9,048/3,846。

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| `app.product.memory` | 主题页 | Pass with fixes | Mem0、A-MEM、AWM、Memory Survey 的来源等级/年份标注过时（major）；导航、图示、边界与学习路线通过 |
| `app.product.memory` | 短期会话与上下文状态（short） | Pass with fixes | Memory Survey 被标为“综述，2024”，实为 ACM TOIS 2025（major）；模板页其余算例、推导通过 |
| `app.product.memory` | 长期记忆的写入、抽取与检索（longterm） | Fail | 示例四把 episodic 的重要性原值 8/9 与 10.586/9.710 抄入本表，按本表归一值不能推出“B 反超第一”（blocker）；Mem0/A-MEM/Memory Survey 来源标签过时（major） |
| `app.product.memory` | 情节记忆、反思与经验复用（episodic） | Pass with fixes | AWM/A-MEM 仍标“预印本”（实为 ICML 2025/NeurIPS 2025，major）；Beta 后验措辞、Wilson/Beta 区间与 Reflexion 成本口径 minor |
| `app.product.memory` | 记忆评估、隐私与遗忘（eval） | Fail | 删除耗时 `240/100` 漏掉索引 240，按本页公式应为 `480/100`，总耗时 47.8 秒而非 45.4 秒（blocker）；与 longterm 重复同一检索算例（major）；Mem0/Memory Survey 来源标签（major） |
| `app.product.eval` | 主题页 | Pass with fixes | Prometheus 2 与 LLM-as-a-Judge Survey 的来源等级/年份误标（major）；结构、图示与导航通过 |
| `app.product.eval` | 评测集与任务分布（dataset） | Pass（仅 nit） | 无实质错误；SRS 标准误 1.435→1.43 的舍入与 Neyman 配额合计 801 属 nit |
| `app.product.eval` | LLM 裁判、规则校验与人工抽检（judges） | Pass with fixes | Prometheus 2 应为 EMNLP 2024（major）；LLM-as-a-Judge Survey 应为 The Innovation 2026（major）；与 `ev.eval.judge/human` 的推导边界需协调（minor） |
| `app.product.eval` | CI 门禁与发布流程（gates） | Fail | 示例二区间上界 -0.46 实际高于 -0.5，却写成“低于 -0.5”，并给出错误的非劣效阻断依据（blocker）；样本量/倍数口径 minor |
| `app.product.eval` | 在线实验与用户反馈闭环（online） | Fail | “1 个百分点要接近两天”与同页表格 3.8 天及 75,020/20,000=3.75 天矛盾（blocker）；4,127 与 z=3.78 等 minor |

## 2. 逐单元发现

### `app.product.memory.short` 短期会话与上下文状态

- [major] `src/content/handbook/apps/product/memory/short.md:154,178` — 将 [Memory Survey](source:memory-survey-2024) 写为“综述，2024”。Crossref 记录显示该文已发表于 **ACM Transactions on Information Systems 43 (2025), 1–47**（DOI `10.1145/3748302`，2025-09-10；arXiv 2404.13501 为 2024）。应改为“同行评议，ACM TOIS 2025（arXiv 2024）”，并同步 `sources.json:3085` 的 `year`/`venue`/`note`。

其余复核通过：$F=10{,}000$、$H=22{,}000$、$n_{\max}=29$、第 30 轮 22,500 越界、第 17 轮触及 0.70W 警告均复算一致；递归摘要稳态 $S^*=16{,}000/7\approx2{,}285.7$、$N_{\mathrm{cycle}}\approx21.33$、$\tau_{\mathrm{comp}}=750(1+2/7)\approx964.3$ token/轮与 4.0%/0.4% 成本占比均一致；$0.9^{14}=0.229$、期望丢 1.4 个字段、$350/22{,}000\approx1.6\%$、轮次 29→28 均一致；自测第 2 题 $F=15{,}000$、$H=49{,}000$、$n_{\max}=81$、$S^*\approx4{,}571$、$\tau\approx771.4$ 均正确；多端 `base_seq`/`seq`/幂等键/epoch 规则自洽。

### `app.product.memory.longterm` 长期记忆的写入、抽取与检索

- [blocker] `src/content/handbook/apps/product/memory/longterm.md:171`（并在 `:189` 被再次引用） — 原文：“若把重要性按 1–10 原值直接参与 $\beta=0.2$ 加权，B 变为 $0.45+0.2\times9+0.002\approx2.252$，A 变为 $0.48+0.2\times8+0.121\approx2.201$，B 反超第一……若三项权重均取 1，原值会让 B 达 10.586 远超 A 的 9.710。”
  - 本页表（`:166-169`）给出的重要性是**归一值** A=0.9、B=0.5、C=0.8；若按 1–10 原值，应为 A=9、B=5、C=8，而非 A=8、B=9、C=3。原文 2.252/2.201 的算式把 B 的重要性取成 9、A 取成 8，10.586/9.710 也恰好是 `memory/episodic` 示例一（A 重要性 8、B 9，余弦 0.72/0.80，新近度 0.9900/0.7862）的不归一化得分，属于跨单元误抄。
  - 按本表一致的原值复算：$\beta=0.2$ 时 A $=0.48+0.2\times9+0.1213=2.4013$，B $=0.45+0.2\times5+0.0022=1.4522$，C $=0.33+0.2\times8+0.1213=2.0513$，B 仍最后，**不会反超第一**；三项权重均取 1 时 A $=0.80+9+0.6065=10.4065$、B $=0.75+5+0.0111=5.7611$、C $=0.55+8+0.6065=9.1565$，B 同样不在前列。因此 `:189` 的“B 又会被错误推到前列”在本表示例下不成立。
  - 建议二选一修复：① 若保留本表，改用 A=9/B=5/C=8 的原值重算并改写量纲反例（说明权重错误会改变相对量级但不能制造 B 第一），删除 10.586/9.710；② 若想保留 8/9/3 的原始重要性，则需重做整张表及其归一值、示例四总分，并同步 `:189`。
- [major] `src/content/handbook/apps/product/memory/longterm.md:55,178,191,196,219` — Mem0 仍被标为“预印本”（`:55` 还写“有条件的预印本结果”，`:178` 写“预印本报告”）。OpenReview 显示 **Mem0 为 ECAI 2025**（Crossref DOI `10.3233/faia251160`，ECAI 2025 / Frontiers in Artificial Intelligence and Applications）；`sources.json:1035` 的 `venue`/`note` 也过时。应改为“同行评议，ECAI 2025（arXiv 2025）”，并同步 `apps.json:3064` 的 frontier `kind`。
- [major] `src/content/handbook/apps/product/memory/longterm.md:57,179,191,197,220` — A-MEM 仍被标为“预印本”，`:197` 还写“仍需同行评议验证”；arXiv:2502.12110 注释及 OpenReview 均为 **NeurIPS 2025 poster**，应改为“同行评议，NeurIPS 2025（arXiv 2025）”，并同步 `sources.json:328`、`apps.json:3064`。
- [major] `src/content/handbook/apps/product/memory/longterm.md:198,222` — Memory Survey 标为“综述，2024”；应按上文更新为“同行评议，ACM TOIS 2025（arXiv 2024）”。
- [minor] `src/content/handbook/apps/product/memory/longterm.md:57,196`（另见 `memory.md:64`、`memory/episodic.md:188`、`memory/eval.md:216,223`） — 多处以 `LOCOMO`/`LoCoMo` 指代基准但没有 `source:` 链接，`sources.json` 也无该来源。相关数字由 Mem0/A-MEM 支撑，故不是数字错误，但建议新增 `locomo-2024`（Maharana et al., ACL 2024，arXiv:2402.17753，DOI `10.18653/v1/2024.acl-long.747`）并在首次出现处引用，统一大小写 `LoCoMo`。

其余复核通过：存储示例 $1.46\times10^8\times3{,}392\approx495.2$ GB（461.2 GiB）、int8 158.8 GB（少 67.9%）、70% 条数 111.2 GB、1536 维 944 GB 全部一致；抽取盈亏 $n>8.87$、$n=8$ 净亏、$n=9$ 净赚 0.00022、$n=50$ 省 0.370 美元/用户/日及 10 万用户 3.7 万美元/日正确；P@5=0.4、R@5=0.667、nDCG@5≈0.704、P@10=0.3、R@10=1、nDCG@10≈0.860 与 $k\le10/5$ 正确；MemoryBank 的 $R=e^{-t/S}$、半衰期 $S\ln2$、冷存储阈值 2.996S 与示例四 A/B/C 三项分数 0.7813/0.5522/0.6113 复算一致（仅示例四后的原值反例需按上述重写）。

### `app.product.memory.episodic` 情节记忆、反思与经验复用

- [major] `src/content/handbook/apps/product/memory/episodic.md:83,187,211` — AWM 被标为“预印本，2024”且 `:187` 写“仍是预印本”；OpenReview 记录为 **ICML 2025 poster**（PMLR v267，DBLP `conf/icml/WangMFN25`），应改为“同行评议，ICML 2025（arXiv 2024）”，并同步 `sources.json:2131` 与 `apps.json:3064`。
- [major] `src/content/handbook/apps/product/memory/episodic.md:188,212` — A-MEM 被标为“预印本，2025”；按上文应改为 NeurIPS 2025，并同步 `sources.json:328`、`apps.json:3064`。
- [minor] `src/content/handbook/apps/product/memory/episodic.md:104` — “再加 7 败 3 胜得 $\mathrm{Beta}(4,8)$”字面读作在 3 胜后追加 7 败 3 胜，则应为 $\mathrm{Beta}(7,8)$（均值 $7/15=0.467$），不是 $\mathrm{Beta}(4,8)$（均值 0.333）；`:159` 的“7 败 3 胜后后验 Beta(4,8)”是总 3 胜 7 败的正确用法。建议改为“若共 3 胜 7 败（即再加 4 败、总 7 败）得 Beta(4,8)”。
- [minor] `src/content/handbook/apps/product/memory/episodic.md:159` — “后验 Beta(4,8) 均值 0.333、区间约 [0.108,0.603]”中的区间是 3/10 的 **Wilson 95% 区间**（计算 [0.1078,0.6032]）；Beta(4,8) 的 95% 等尾可信区间是 [0.1093,0.6097]。这不是大错，但应标明区间类型或改用后验可信区间。
- [minor] `src/content/handbook/apps/product/memory/episodic.md:77-79,151` — Reflexion 成本比较把“每次尝试 2,000 token”计为尝试成本，未说明反思文本生成与注入后续上下文的 token 是否计入（本页前面专门推导了反思生成 $R$ 的成本）。若 2,000 不含反思生成/注入，则 3,907 vs 5,000 token/成功的约 21.9% 净节省会被高估；建议声明假设或把反思生成成本加到失败分支。

其余复核通过：新近度 $0.995^{24}=0.887$、$0.995^{168}=0.431$、$0.995^{720}=0.027$、半衰期约 138 小时正确；三因子归一化表 A/B/C 总分 2.2646/2.0000/1.0000、未归一化 9.710/10.586/4.648 正确；反思盈亏平衡 $T^*=5$、20 次复用省 4,080、污染概率 $1-0.95^{20}=0.642$ 正确；Reflexion 成功/期望/每成功 token 3,907/5,000 与 p′=0.45 的 0.8185/1.93/4,716 正确；AWM 命中率 0.6/0.1、净省 1,040/−160、平衡 $q>16.7\%$、错误工作流 13.8 步均正确；污染概率 $1-\binom{588}{6}/\binom{600}{6}=11.46\%$ 与 $1-\binom{48}{6}/\binom{60}{6}=75.49\%$、Wilson 下界 0.438 均复算一致。

### `app.product.memory.eval` 记忆评估、隐私与遗忘

- [blocker] `src/content/handbook/apps/product/memory/eval.md:188,240` — 示例四及自测答案把删除耗时算成 $240/100+18/1+50\times0.5=2.4+18+25=45.4$ 秒。但同页 `:114` 的公式是 $N_{\mathrm{raw+idx}}/v_{\mathrm{del}}$，`:188` 明细列出原始 240 条与向量/索引 240 条，合计 480 个对象；按“原始+索引 100 条/秒”应为 $480/100=4.8$ 秒，总耗时 $4.8+18+25=47.8$ 秒。若本意是“原始、索引各 100 条/秒”，则须明确写成 $480/200=2.4$ 秒或“每类 100 条/秒”，不能直接用 240/100。结论（<1 小时 SLA）不变，但数字必须修正。
- [major] `src/content/handbook/apps/product/memory/eval.md:184` — 示例三前半段“3 条相关证据，top-5 命中第 1、3 位，第 7 位另有一条：R@5=2/3…；top-10 时 R@10=1.0、P@10=0.3、nDCG@10≈0.860”与 `memory/longterm.md:159` 的手算示例场景、名次与全部数字完全相同（只需读 longterm 即可）；跨单元重复。建议 memory.eval 改为引用 longterm 的检索示例，或换一组不同的相关/命中位置只计算本单元新增的知识更新/过时指标，避免重复占篇幅。
- [major] `src/content/handbook/apps/product/memory/eval.md:223,244` — Mem0 仍标“预印本，2025”（`:223` 还写“属……预印本结果”）；应按 ECAI 2025 更新为“同行评议，ECAI 2025（arXiv 2025）”，并同步 `sources.json:1035`、`apps.json:3064`。
- [major] `src/content/handbook/apps/product/memory/eval.md:224,245` — Memory Survey 仍标“综述，2024”；应按 ACM TOIS 2025 更新为“同行评议，ACM TOIS 2025（arXiv 2024）”，并同步 `sources.json:3085`、`apps.json:3064`。
- [minor] `src/content/handbook/apps/product/memory/eval.md:32,217` — 论文 LongMemEval 的 GPT-4o 裁判元评估为“**more than 97% agreement with human experts**”，并称评估提示在各设置下 90% 以上；正文只写“与人类专家抽样对照一致率 90% 以上”，随后 `:217` 又以“约 90% 以上仍意味着约 10% 不一致”展开，弱化/扭曲了原始报告。建议改为“论文报告与人类专家一致率超过 97%（元评估），各子设置下 90% 以上”，并相应改写 :217 的保守讨论。
- [minor] `src/content/handbook/apps/product/memory/eval.md:188`（另见 `:218`、`:240`） — “对象完整率仍有 546/549≈99.45%”实际是**删除/清理完整率**（549 个对象中删了 546 个），写成“对象完整率”会与“剩余对象仍完整”语义相反；建议统一为“删除完整率/清理完成率”。

其余复核通过：LongMemEval 500 题、五项能力、七类问题、S 约 115k token/题、M 约 1.5M token、相对 oracle 30%–60% 下降、索引键扩展 Recall@k +9.4%/QA +5.4% 与论文一致；示例一 0.620±1.96×0.0217=[0.577,0.663] 正确；示例二宏微观 68.4% vs 60.0%、非配对 SE 0.0310 与区间 [-2.1,10.1]pp、McNemar $\chi^2=4.444$、连续性校正 4.011 正确；示例三 80 题更新 64/12/4、$A_{\mathrm{upd}}=80\%$、$S_{\mathrm{stale}}=85\%$、$M_{\mathrm{rewrite}}=1.8\%$ 正确；示例五 1.044 TB（972.7 GiB）→ 153.6 GB（-85.3%）、投毒 9.63% 与 B=2 的 0.998%、错误率 +6.74pp/+0.70pp 全部复算一致。

### `app.product.eval.dataset` 评测集与任务分布

- [nit] `src/content/handbook/apps/product/eval/dataset.md:195` — 同规模简单随机抽样 SE 为 $\sqrt{0.792\times0.208/800}=0.014350$，即 **1.44 个百分点（1.435）**，正文写“1.43 个百分点，分层只省了约 0.03 个百分点”（差值 0.035pp）。建议统一舍入为 1.44/约 0.04，或明确使用截断/近似；另外同段 Neyman 取整配额 $(317,244,140,100)$ 合计 801，应调整 1 条使合计 800。均为展示精度问题。
- 其余未发现需修复问题。示例一加权成功率 0.792、分层方差合计 0.0001971、SE 1.40pp、95% 区间 [0.764,0.820]、SRS 方差 0.0002059 复算正确；示例二单版本 683、800 条半宽 2.8pp、独立两版本 2,626/组、MDE 5.6pp、各切片/组合样本量表 1,537/246/984/900 正确；示例三 Wilson 中心 0.0389、半宽 0.0250、区间 [0.0138,0.0639]、12/60 召回 20%、12/45 精确率 26.7%、污染高估 0.9pp/1.9pp 正确；聚类设计效应 1.45、有效样本量 1,379 正确。来源与边界（`errorbars-2024` 预印本、`arena-2024` ICML 2024、Anthropic/Promptfoo 官方文档、与 `ev.eval.dynamic.contamination`/`ev.eval.stats.ci` 的分工）均清晰。

### `app.product.eval.judges` LLM 裁判、规则校验与人工抽检

- [major] `src/content/handbook/apps/product/eval/judges.md:263,292`（另见 `eval.md:81`） — Prometheus 2 被标为“预印本，2024”，`:263` 还断言“它仍是预印本”。arXiv:2405.01535 注释与 OpenReview 均显示 **EMNLP 2024（Main Conference）**；应改为“同行评议，EMNLP 2024（arXiv 2024）”，并同步 `sources.json:14584` 与 `apps.json:3198` frontier `kind`。
- [major] `src/content/handbook/apps/product/eval/judges.md:263,291`（另见 `eval.md:81`） — [A Survey on LLM-as-a-Judge](source:llm-judge-survey-2024) 被标为“综述，2024”。Crossref 同一作者记录（Gu et al., DOI `10.1016/j.xinn.2025.101253`）为 **The Innovation 7 (2026), 101253**（期刊论文；arXiv 版本 2024）。应改为“期刊论文/同行评议，The Innovation 2026（arXiv 2024）”，并同步 `sources.json:14573` 与 `apps.json:3198`。
- [minor] `src/content/handbook/apps/product/eval/judges.md:26,125-144,301` 与 `src/content/handbook/apps/product/eval/gates.md`、`online.md:200-212` — 与跨域主题存在理论推导重叠：本单元完整推导 Cohen κ、SE、混淆矩阵与位置偏差，而 `ev.eval.human.agreement` 与 `ev.eval.judge.calibration` 的关键点已声明覆盖一致性系数与裁判校准；`gates` 重复 `ev.eval.stats.compare/multiple` 的 McNemar、非劣效与多重检验；`online` 又重复 `judges` 与 `ev.eval.human.blind` 的胜率/ Bradley-Terry/Elo 公式。各页都有边界声明，但建议主代理在 ev 域正文落地时统一“理论完整推导归 ev、应用侧保留一个应用算例并链接”的归属，避免同一条公式在三处重复。
- 其余复核通过：规则通过率公式、600/1,000 规则筛后剩余 40% 正确；示例一 $p_o=0.80$、$p_e=0.53$、$\kappa=0.574$、SE 0.060、CI [0.456,0.692]、假通过率 31.3%、假拒绝 12.5%、精确率 80.8% 正确；示例二第一位置 56%±、SE 0.0157、CI [52.9,59.1]、样本量 1,067 正确；示例三 $e=0.2$ 的三裁判错误率 0.104、$e=0.12$ 时 0.0397、调用 6,000 次/7.68M token/28.8 美元、单裁判 9.6 美元与 375 秒正确；示例四 $\hat w=0.625$、CI [0.578,0.672]、Elo 88.7、样本量 2,305/1,025 正确；自测 2 的 κ≈0.531、自测 3 的位置偏差 56.7%/CI [52.7,60.6] 均正确。

### `app.product.eval.gates` CI 门禁与发布流程

- [blocker] `src/content/handbook/apps/product/eval/gates.md:227` — 示例二给出 $b=120,c=70,n=5{,}000$，差值 -1.0 个百分点、95% CI 约 **[-1.54, -0.46] 个百分点**；原文却写“上界 -0.46 个百分点也低于业务容忍的 -0.5 个百分点（若 $\delta=0.5$），所以阻断无争议”。实际上 **-0.46 > -0.5**，上界并未低于容忍线；非劣效检验要求**下界**高于 $-\delta$，这里下界 -1.54 小于 -0.5，因此不能证明退化不超过 0.5 个百分点。结论“阻断”仍然成立（且点估计/区间整体低于 0，显示显著退化），但数值与理由必须改为：“区间上界 -0.46 高于 -0.5，下界 -1.54 低于 -0.5，无法通过 $\delta=0.5$ 的非劣效检验；同时区间整体低于 0。”
- [minor] `src/content/handbook/apps/product/eval/gates.md:227,233` — 同一段称“独立两组公式约需每组 25,117 条”是取 $p_1=p_2=0.8$ 的 $2p(1-p)=0.32$ 近似；按本页独立公式与 $p_2=0.81$，应为 $(1.96+0.8416)^2[0.16+0.81\times0.19]/0.01^2\approx24{,}638$ 条/组。又“约省了 8 倍样本量”是拿独立组**每组** 25,117 与配对**总** 2,983 比较（8.4×）；若与独立总样本 50,234 比较则为约 16.8×。建议明确近似与比较口径。配对 2,983 使用双侧 $z=1.96$，而示例三表中 MDE 按单侧 1.645；正文应写明两处 α 口径（自测 3 已区分，可移到正文）。
- [nit] `src/content/handbook/apps/product/eval/gates.md:274` — “反例四中 5 次/天”应为“示例四”；同句“$n=1{,}200$ 时 MDE 约 1.4 个百分点”对应示例三的 $\pi_{\mathrm{dis}}=3.8\%$，而示例一 n=1,200 的 $\pi_{\mathrm{dis}}=126/1{,}200=10.5\%$，其配对 MDE 约 2.3–2.6 个百分点；建议写明该 MDE 的 π_dis/单双侧前提，避免读者与示例一混算。

其余复核通过：示例一 $\hat\Delta=-0.015$、SE 0.00934、$z=-1.60$、双侧 $p=0.109$、CI [-3.33,+0.33]pp、非劣效 $T=-0.54$ 均正确；示例三调用 16,000 次/33.3 分钟/26.32M token/106.8 美元、3,600 条 48.1 美元、1,200 条 16.0 美元与月成本 64,080/32,382 美元均正确；示例四 22.6%、99.4%、63.4%、4.9%、9.5%、0.5% 与 $m=8$ 的 $\alpha'=0.00625$、$z=2.73$、样本量 ×1.95 均正确。

### `app.product.eval.online` 在线实验与用户反馈闭环

- [blocker] `src/content/handbook/apps/product/eval/online.md:127` — 原文称“每天只有 20,000 个符合条件的会话、50/50 分流……1 个百分点要接近两天”。但 +1pp 需每组 37,510 条（`:224` 表格已列两组合计 75,020 条），按每天 20,000 总流量（50/50）需 $75{,}020/20{,}000=3.75$ 天，表格写作“约 3.8 天”。应改为“接近 **4 天（约 3.8 天）**”；“3pp 不到一天”为 $8{,}254/20{,}000=0.41$ 天，正确。
- [minor] `src/content/handbook/apps/product/eval/online.md:127,292`（以及 `:222` 表） — +3pp 的每组样本量按 $p_c=0.60,p_t=0.63$ 精确计算为 $4{,}125.9\approx4{,}126$（不是 4,127）；虽仅差 1 条，建议统一。另 +1pp 的 37,510/组与 +2pp 9,332/组复算一致。
- [nit] `src/content/handbook/apps/product/eval/online.md:236` — 金丝雀表 20% 行的“观察 z=3.78（含大流量对照）”无法用与 1%/5% 行一致的合并方差/对照 80,000 口径复现（按 pooled z≈3.71；用 $e_0$ 方差近似约 3.81）；1%（0.95）与 5%（2.06）可由 pooled 公式复现。建议写明该列的 z 公式与对照流量假设，或重算 20% 行。
- [minor] `src/content/handbook/apps/product/eval/online.md:200-212` — 成对胜率 SE、Bradley-Terry、Elo 公式与 `judges.md:94-111`（以及 `ev.eval.human.blind` 的关键点）重复；建议本单元保留 Arena 式在线收集/区间/偏差的应用要点，公式处链接 `judges`/`ev.eval.human`，避免三处维护同一推导。
- 其余复核通过：示例一 3pp 8,254 合计、2pp 18,664、1pp 75,020、0.4/0.9/3.8 天（1pp 已在 blocker 修正文字）、4,000/日×7 天时 MDE≈1.6pp 正确；示例二基线 e0=1% 时 5% 流量 MDE 0.35pp、20% 0.18pp、100% 0.08pp，5%/20%/100% 额外错误 25/100/500 正确；示例三 B 投诉 0.60%>0.50%、C p95 5.2>4.0 的联合约束否决正确；示例四投诉偏差 36/360=10%、300 条审计 SE 0.98pp/±1.9pp、1,118 条、衰减相关 0.52、Arena 620/380 的 0.62±0.030、Elo≈85、4,023 票均正确。

## 3. 主题页发现

### `src/content/handbook/apps/product/memory.md`

- [major] `src/content/handbook/apps/product/memory.md:50,64,66` — 主题页继续把 Mem0、A-MEM 标为“预印本，2025”并把 AWM 标为“预印本，2024”，`:64` 还写“两者……但仍是预印本”；应按本报告 §6 更新为 ECAI 2025 / NeurIPS 2025 / ICML 2025。`:66` 的 Memory Survey 标“综述，2024”，应改 ACM TOIS 2025（arXiv 2024）。同时更新 `apps.json:3064` frontier `kind`。
- 导航与结构通过：知识树表、SVG 四单元递进图（有 `role="img"`、`title`、`desc`，`<figcaption>` 为纯文本）与正文分工一致；4 个单元在学习路线、知识树和阅读顺序中全部链接；主线位置、先修、岗位、学习成果、前沿、检查方式齐全；`description` 与数据一致；无 H1/占位语/标题公式/未解析链接（门禁亦通过）。与 `agt.found.memory`、`agt.harness.context`、`agt.infra.persistence`、`app.prompt.context`、`app.rag.arch`、`app.product.eval`、`app.product.safety.privacy` 的边界句均存在且定向准确。
- [minor] 边界建议：`memory.md:46` 及 `short.md:25` 将运行时压缩/工件/会话交接指向 `topic:agt.harness.context`，可进一步点名 `agt.harness.context.budget/compaction/artifacts/memory-handoff`；`memory.eval` 可补 `ev.safe.privacy.*`（memorization/MIA/unlearning）以区分隐私攻击理论与产品控制。另 `apps.json` 中本主题 `sources` 列了 `memgpt-2023`、`llm-agents-mooc-2024` 而主题页未直接引用 `memgpt-2023`，主题页引用的 `generative-agents`、`reflexion-2023` 又未在主题 `sources` 中（属数据-正文引用一致性小项）。

### `src/content/handbook/apps/product/eval.md`

- [major] `src/content/handbook/apps/product/eval.md:81` — Prometheus 2 标“预印本，2024”（应为 EMNLP 2024），LLM-as-a-Judge Survey 标“综述，2024”（应为 The Innovation 2026）；应按 §6 同步，更新 `apps.json:3198` frontier `kind`（当前“综述/预印本”）。
- 导航与结构通过：四组张力、知识树分工表、四单元递进 SVG（`role="img"`/`title`/`desc`、回流箭头与正文一致）、技术演进、先修、学习路线、可观察成果、前沿与开放问题、阅读顺序齐全；4 个单元均在知识树/路线/阅读顺序中链接；`ev.eval.stats`、`ev.eval.judge`、`ev.eval.theory`、`ev.eval.agent`、`ev.eval.human`、`app.rag.eval`、`app.prompt.optimization.eval`、`app.product.delivery.observability` 等跨域链接均解析。主题页 9,048 非空白字符，超过 content-brief 建议的 3,000–6,000 目标，但内容是综合梳理而非拼接，作为排版/精简建议（nit），不影响事实与导航。
- [minor] `apps.json` 主题 `sources` 未包含主题页实际引用的 `self-preference-2024`、`psychometric-judge-2026`、`se-judge-2025`；`eval/online.md` 引用了 `errorbars-2024` 但该单元 `apps.json` 的 `sources` 仅列 `promptfoo-docs`、`anthropic-develop-tests`、`arena-2024`。建议让主题/单元来源数组与正文引用对齐（不改来源内容）。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| `app.product.memory.short` | 无；预算/状态机/硬槽位摘要、多端合并、分层可控性均有实质推导与算例 | 无；九类要素齐全（问题动机、先验、定义/假设、递归摘要推导、伪代码、算例、比较表、7 条误区、前沿、自测与来源） | 与 `agt.harness.context.*`/`agt.found.memory`/`agt.infra.persistence`/`app.prompt.context` 边界明确；建议点名前四个 harness context 单元；来源标签需更新（见 §2） |
| `app.product.memory.longterm` | 无；写入价值、元数据/冲突、Mem0 管线、时间衰减/重要性/相似度融合、注入数量限制均覆盖 | 无；容量/盈亏/检索/遗忘推导与 4 个算例齐全 | 与 `short`/`episodic`/`memory.eval` 边界清晰；示例四的量纲反例误用 episodic 数字（blocker）；Mem0/A-MEM/Memory Survey 标签过时 |
| `app.product.memory.episodic` | 无；Generative Agents 三因子、反思成本/污染、Reflexion、AWM、作用域隔离与淘汰全部覆盖 | 无；反思阈值/成本、重试模型、AWM 命中率、Beta/Wilson、污染概率与 5 个算例齐全 | 与 `longterm`、`agt.found.memory`、`agt.harness.context`、`agt.harness.permissions` 分工明确；AWM/A-MEM 标签过时；Reflexion 成本假设需补充 |
| `app.product.memory.eval` | 无；LongMemEval 五维/七类、召回与更新指标、删除传播、隐私最小化、投毒均覆盖 | 无；统计检验、删除闭包、存储/投毒算例、误区、前沿、自测齐全；但检索算例与 longterm 重复 | 与 `longterm` 重复同一检索算例；`ev.safe.privacy.*` 未显式链接；删除耗时算例漏索引 240（blocker）；Mem0/Memory Survey 标签过时 |
| `app.product.eval.dataset` | 无；真实流量分层/保留表达、样本字段、失败/对抗回流、调参/锁定分离、样本量/功效、污染/版本化全部覆盖 | 无；分层方差、Neyman、设计效应、功效、污染 Wilson 与高估等推导和 3 个算例齐全 | 与 `ev.eval.stats.ci`、`ev.eval.dynamic.contamination`、`ev.eval.theory.lifecycle`、`app.rag.eval.rubric` 分工清楚；仅舍入 nit |
| `app.product.eval.judges` | 无；规则优先、rubric/参考/锚点/位置交换、人工金标与漂移、成对胜率、全部裁判偏差与 Prometheus 2 均覆盖 | 无；κ/Elo/多数投票/成本/样本量算例与自测齐全 | 与 `ev.eval.judge`/`ev.eval.human` 存在理论推导重叠（κ、位置偏差）；Prometheus 2 与 survey 标签过时（major） |
| `app.product.eval.gates` | 无；阈值/最大容忍/阻断告警、固定集配对回放、触发矩阵与回滚、成本/并行、方差/CI 全部覆盖 | 无；McNemar/非劣效/配对样本量/成本/假阳性 4 个算例与自测齐全 | 与 `ev.eval.stats.compare/multiple` 有推导重叠；示例二符号/非劣效错误（blocker）；样本量近似口径 minor |
| `app.product.eval.online` | 无；金丝雀分级、在线指标与博弈、失败回流、联合约束、A/B 与 Arena 全部覆盖 | 无；样本量/MDE、金丝雀检测力、反馈偏差、衰减相关与 Arena 算例齐全 | 与 `ev.eval.stats.*`/`ev.eval.human`/`ev.eval.agent`/`delivery.observability` 边界明确；`errorbars-2024` 未列入单元 sources；A/B 时间 blocker 与 Elo 重复推导 minor |

## 5. 门禁输出

`node scripts/check-apps-topic.mjs app.product.memory`：

- `count: 0`，`problems: []`；5 个文件均无 problems。
- 文件指标（非空白字符/汉字）：`short` 9,830/4,661；`longterm` 11,640/4,693；`episodic` 12,084/5,492；`eval` 13,034/5,347；主题 `memory` 4,679/2,044。
- 4 个单元公式环境 105–133 处、表格 18–23 个、`text` 代码块各 1、来源链接 10–11、内部链接 13–17；主题页来源链接 9、内部链接 25。无未解析链接、H1、占位语、标题公式、表格裸竖线或 figcaption 违规。

`node scripts/check-apps-topic.mjs app.product.eval`：

- `count: 0`，`problems: []`；5 个文件均无 problems。
- 文件指标：`dataset` 14,660/7,904；`judges` 16,818/8,886；`gates` 17,516/9,430；`online` 18,883/10,989；主题 `eval` 9,048/3,846。
- 4 个单元公式环境 121–145 处、表格 40–47 个、`text` 代码块各 1、来源链接 8–22、内部链接 17–27；主题页来源链接 21、内部链接 38。无未解析链接、H1、占位语、标题公式、表格裸竖线或 figcaption 违规。

额外运行 `node scripts/apps-audit.mjs`（只读）：`issues: 0`、`warnings: 0`；`expected 140`、`present 140`、`units 110`，结构完整。另以脚本核对 10 个文件 frontmatter：`uid`、`kind`、`title`、`order`（单元 1–4）与 `reviewed: "2026-12-25"`/`status: published` 均与 `apps.json` 一致；SVG 均含 `role="img"`、`title`、`desc`，`figcaption` 为纯文本。门禁通过不代表学术结论正确，上述 blocker/major 需人工修复。

## 6. 必须由主代理修复的清单

1. **[blocker]** `src/content/handbook/apps/product/memory/longterm.md:171,189` — 重要性量纲反例误用 episodic 的原值 8/9 与 10.586/9.710：按本表归一值 A=0.9/B=0.5/C=0.8（原值 A=9/B=5/C=8）复算，B 不会反超 A；请按本表数据重算并改写 :189，或重做整张表后同步所有总分、归一值与示例。
2. **[blocker]** `src/content/handbook/apps/product/memory/eval.md:188,240` — 删除耗时 $240/100$ 漏掉 240 条索引；按本页公式应为 $(240+240)/100+18/1+50\times0.5=47.8$ 秒（或明确“各 100 条/秒”并写 $240/100$ 两次），同步示例四与自测答案。
3. **[blocker]** `src/content/handbook/apps/product/eval/gates.md:227` — CI [-1.54,-0.46]pp 上界 -0.46 **大于** -0.5，不是“低于 -0.5”；应改为下界 -1.54<-0.5 导致 δ=0.5 非劣效不通过，并删除错误上界比较。
4. **[blocker]** `src/content/handbook/apps/product/eval/online.md:127` — +1pp 需 $2\times37{,}510=75{,}020$ 条，按 20,000/日、50/50 为 3.75 天，应改“接近两天”为“约 3.8 天/接近 4 天”。
5. **[major]** `src/content/handbook/apps/product/eval/judges.md:263,292`、`src/content/handbook/apps/product/eval.md:81` — Prometheus 2 实为 EMNLP 2024（Main Conference），不是预印本；删除“仍是预印本”等限定，更新 `sources.json:14584` 的 venue/note 与 `apps.json:3198` frontier kind。
6. **[major]** `src/content/handbook/apps/product/memory.md:50,64`、`memory/longterm.md:55,178,191,196,219`、`memory/eval.md:223,244` — Mem0 实为 ECAI 2025（DOI `10.3233/faia251160`）；统一改为“同行评议，ECAI 2025（arXiv 2025）”，更新 `sources.json:1035` 与 `apps.json:3064` frontier kind。
7. **[major]** `src/content/handbook/apps/product/memory.md:64`、`memory/longterm.md:57,179,191,197,220`、`memory/episodic.md:188,212` — A-MEM 实为 NeurIPS 2025；删除“预印本/仍需同行评议验证”，更新 `sources.json:328` 与 `apps.json:3064`。
8. **[major]** `src/content/handbook/apps/product/memory.md:66`、`memory/episodic.md:83,187,211` — AWM 实为 ICML 2025（PMLR v267）；改“预印本，2024/仍是预印本”，更新 `sources.json:2131` 与 `apps.json:3064`。
9. **[major]** `src/content/handbook/apps/product/eval.md:81`、`eval/judges.md:263,291` — LLM-as-a-Judge Survey 已发表于 The Innovation 7 (2026) 101253（DOI `10.1016/j.xinn.2025.101253`）；改为“期刊论文/同行评议，The Innovation 2026（arXiv 2024）”，更新 `sources.json:14573` 与 `apps.json:3198`。
10. **[major]** `src/content/handbook/apps/product/memory.md:66`、`memory/short.md:154,178`、`memory/longterm.md:198,222`、`memory/eval.md:224,245` — Memory Survey 已发表于 ACM TOIS 43 (2025)（DOI `10.1145/3748302`）；改“综述，2024/arXiv 2024”为“同行评议，ACM TOIS 2025（arXiv 2024）”，更新 `sources.json:3085` 与 `apps.json:3064`。
11. **[major]** `src/content/handbook/apps/product/memory/longterm.md:159` 与 `src/content/handbook/apps/product/memory/eval.md:184` — 两页使用完全相同的“3 条相关、top-5 命中 1/3 位、第 7 位另有一条”检索手算示例及相同数值；请改为链接 longterm 示例，或在 memory.eval 换成不同相关数/命中位置的例子。
12. **[minor]** `src/content/handbook/apps/product/memory/longterm.md:57,196`、`memory/episodic.md:188`、`memory/eval.md:216,223`、`memory.md:64` — 正文多处 LOCOMO/LoCoMo 无来源条目；建议新增 `locomo-2024`（ACL 2024，arXiv:2402.17753）并首次引用、统一为 `LoCoMo`。
13. **[minor]** `src/content/handbook/apps/product/memory/episodic.md:104,159` — 修正“再加 7 败 3 胜得 Beta(4,8)”的累计措辞；标明 :159 的 [0.108,0.603] 是 3/10 的 Wilson 区间（Beta(4,8) 等尾区间约 [0.109,0.610]），或改用后验区间。
14. **[minor]** `src/content/handbook/apps/product/memory/episodic.md:77-79,151` — 说明 Reflexion 成本算例的 2,000 token/尝试是否包含反思生成与后续注入；若不包含，补计反思 token 成本并重算 3,907 vs 5,000 的净节省。
15. **[minor]** `src/content/handbook/apps/product/memory/eval.md:32,217` — 将 LongMemEval 裁判一致性改为论文的“与人类专家 >97%（元评估）”，并保留“各设置下 90% 以上”；避免以“约 90% 以上 → 约 10% 不一致”作为实际报告。
16. **[minor]** `src/content/handbook/apps/product/memory/eval.md:188,218,240` — “对象完整率”应为“删除/清理完整率”（546/549 是已删除对象比例），否则语义相反。
17. **[minor]** `src/content/handbook/apps/product/eval/gates.md:227,233` — 独立两组 1pp 的 25,117 用 $2p(1-p)$ 近似，按 p₂=0.81 的公式为 24,638/组；“省 8 倍”应说明是 25,117/组 ÷ 2,983 配对总样本，若按独立总 50,234 则为约 16.8 倍；同时把配对 1.96（双侧）与示例三 1.645（单侧）口径写明。
18. **[minor]** `src/content/handbook/apps/product/eval/gates.md:274` — “反例四中 5 次/天”改为“示例四”；“n=1,200 时 MDE 约 1.4pp”注明依据 π_dis=3.8%，而非示例一的 10.5%。
19. **[minor]** `src/content/handbook/apps/product/eval/online.md:127,222,292` — +3pp n_arm 由 4,127 统一为 4,126（公式值 4,125.9）；:236 的 20% 金丝雀 z=3.78 请补明公式/对照量或重算（一致口径约 3.71/3.81）。
20. **[minor]** 跨域/跨单元归属：`app.product.eval.judges` 的 κ/偏差推导与 `ev.eval.human.agreement`/`ev.eval.judge.calibration`、`gates` 的 McNemar/多重检验与 `ev.eval.stats.compare/multiple`、`online` 的胜率/Elo 与 `judges`/`ev.eval.human.blind` 重复；请在 ev 正文落地时统一“理论归 ev、应用侧保留一个应用算例并链接”。另 `app.product.memory.short` 与 `agt.harness.context.budget/compaction/artifacts/memory-handoff` 的概念覆盖需主代理协调，可在边界句点名具体单元；`memory.eval` 建议补 `ev.safe.privacy.*` 链接。
21. **[minor/nit]** 数据同步：`apps.json` 中 `app.product.eval.online.sources` 缺少正文引用的 `errorbars-2024`；`app.product.memory` 主题 `sources` 与主题页引用不一致（声明的 `memgpt-2023`、`llm-agents-mooc-2024` 未在主题页直接引用，而主题页引用了 `generative-agents`、`reflexion-2023`）；`app.product.eval` 主题 `sources` 未列主题页引用的 `self-preference-2024`、`psychometric-judge-2026`、`se-judge-2025`。请按主代理的来源绑定规范对齐。
22. **[nit]** `src/content/handbook/apps/product/eval/dataset.md:195` — SRS SE 1.435 应舍入为 1.44 或写“约 1.43/1.44”；Neyman 配额 $(317,244,140,100)$ 合计 801，调整 1 条至 800。

## 7. 亮点与总体判断

- **可复算性与推导质量高**：两个主题的 8 个单元均给出明确假设、公式推导与算例；除本报告列出的 4 个 blocker 与若干舍入/口径 minor 外，递归摘要稳态、存储/抽取盈亏、检索指标、三因子检索、AWM 命中率、Wilson/Beta、LongMemEval 宏微观与 McNemar、删除传播、存储最小化与投毒、κ/Elo/多数投票、A/B 样本量与金丝雀检测力、成本/时长/假阳性表均复算通过。尤其 `memory.short`、`episodic` 与 `eval.dataset`、`judges` 的算例与误解清单不仅数字自洽，而且指出了假设被破坏后的具体现象（如量纲、零极差、样本量不足、多端时钟漂移）。
- **覆盖与教学结构扎实**：`apps.json` 的 8 个单元 keypoints 均被实质覆盖，未发现只写关键词的空壳段；九类认知要素、至少 3 条反例、可核对自测答案、2024+ 前沿与开放问题均具备。主题页承担了分工、主线、先修、学习路线、检查方式与跨域边界，不是单元摘要拼接。边界声明总体准确，且能区分产品应用层记忆与 Agent 运行时/认知记忆、离线门禁与在线实验。
- **主要残余风险**：① 来源元数据系统性过时（Mem0、Prometheus 2、A-MEM、AWM、LLM-as-a-Judge Survey、Memory Survey 共 6 项；本次以 arXiv comment/OpenReview/Crossref 核实，建议同步 `sources.json`、`apps.json` frontier 与正文所有“预印本”限定）；② `memory.eval` 与 `longterm` 的重复检索算例、`eval.online` 与 `judges`/`ev.eval.*` 的公式重复，需在主代理统一来源与理论归属时处理；③ `memory.eval` 的 45.4 秒删除耗时与 `online` 的“1pp 接近两天”都属于分母/取整类错误，虽然不影响 SLA/周期结论，但会训练读者错误复算习惯，必须先修复；④ eval 域单元长度（14.7k–18.9k 非空白字符）与主题页 9k 超出 content-brief 的建议区间，内容确有实质但后续可压缩重复理论以改善可读性。
- **总体判断：修复 blockers 与 majors 后建议通过（Pass with fixes）**。本报告共记录 **4 个 blocker**（`memory.longterm:171/189`、`memory.eval:188/240`、`eval.gates:227`、`eval.online:127`）与 **7 个 major**（6 项来源等级/年份误标 + 1 项跨单元重复检索算例）；其余为 minor/nit。完成 §6 第 1–11 项并可择要处理 minor 后，两个主题的事实、来源与统计口径即可达到验收标准。

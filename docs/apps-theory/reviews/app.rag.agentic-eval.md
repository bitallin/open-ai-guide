# app.rag.agentic 与 app.rag.eval 独立复核报告

- 复核日期：2026-12-25
- 复核范围：`app.rag.agentic`（主题页 + 4 个单元）与 `app.rag.eval`（主题页 + 4 个单元），共 10 个文件：`src/content/handbook/apps/rag/agentic.md`、`agentic/{loop,multihop,learning,orchestration}.md`、`eval.md`、`eval/{retrieval,generation,e2e,rubric}.md`。仓库根为 `/data/nlp/ligen/open-ai-guide`。
- 复核方法：完整通读 10 个文件；读取 `src/data/knowledge/domains/apps.json` 中两个主题及全部单元的 `keypoints`/`sources`；读取 `src/data/knowledge/sources.json` 中被引来源元数据；运行 `node scripts/check-apps-topic.mjs app.rag.agentic` 与 `node scripts/check-apps-topic.mjs app.rag.eval`、`node scripts/apps-audit.mjs`、`node scripts/scan-apps-render.mjs`（已有 dist）；用 Python 独立复算全部手算示例；用 arXiv API、Crossref、OpenReview、OpenAlex 核验来源年份/会议/类型（核验日期 2026-12-25）。只写本报告，未修改任何正文、数据或脚本。
- 统计（`theory-report` 口径，去 frontmatter）：单元页 8 个，非空白字符约 103,886，汉字约 52,516；连同 2 个主题页共 10 个文件，非空白字符约 117,323，汉字约 57,351。其中 `app.rag.agentic` 五页 47,788 / 21,152，`app.rag.eval` 五页 69,535 / 36,199。

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| app.rag.agentic | 主题页 | Pass with fixes | MultiHop-RAG 误标 EMNLP 2024（实为 COLM 2024）；Search-R1/Search-o1/DeepResearcher 仍标预印本；“上述 RL 工作”措辞含非 RL 的 Search-o1（minor） |
| app.rag.agentic | `app.rag.agentic.loop` | Pass with fixes | Search-o1 仍标“预印本/未经同行评议”（实为 EMNLP 2025）；多事实覆盖乘积“作为上界”表述不严（minor） |
| app.rag.agentic | `app.rag.agentic.multihop` | Fail（含 blocker） | 三跳重试表 m=3 期望查询数 5.25 应为 3.9375，连带“新增 1.50/收益 0.087”及正文、误区错误（blocker）；MultiHop-RAG、DeepResearcher 来源标注错误（major）；伪代码尝试计数未递增、去重百分比基数不清（minor） |
| app.rag.agentic | `app.rag.agentic.learning` | Pass with fixes | Search-R1（COLM 2025）、Search-o1（EMNLP 2025）、DeepResearcher（EMNLP 2025）仍标预印本（major） |
| app.rag.agentic | `app.rag.agentic.orchestration` | Pass with fixes | 公式含未赋值的 `p_verify`；0.372 实际用批评后 `p'_synth=0.956` 但未明示（minor） |
| app.rag.eval | 主题页 | Pass with fixes | RGB/BRIGHT/MultiHop-RAG 会议标注错误（major）；TREC 与 Ragas 文档“测试集生成”归因略宽（minor）；长度 7,444 超过主题页目标上限 6,000（minor） |
| app.rag.eval | `app.rag.eval.retrieval` | Pass with fixes | BRIGHT 误标预印本（实为 ICLR 2025 Spotlight）（major）；漏标“同时缩小分子分母”、返回不足 k、eRAG 7.5×口径（minor） |
| app.rag.eval | `app.rag.eval.generation` | Pass with fixes | Fair Evaluators 误标预印本（实为 ACL 2024）（major）；RAGChecker context utilization 声明级/片段级口径需说明；LLM 裁判综述期刊版待核（minor） |
| app.rag.eval | `app.rag.eval.e2e` | Pass with fixes | RGB、MultiHop-RAG 会议误标（major）；RAGBench 仅点名且无来源、无可解释标签实质内容（major） |
| app.rag.eval | `app.rag.eval.rubric` | Pass with fixes | “574 条可稳定检测 ±3pp 差异”把估计半宽当功效计算（major）；企业失败来源归因需核对原文（minor）；一处措辞笔误（nit） |

## 2. 逐单元发现

### `app.rag.agentic.loop` 推理-检索循环与工具调用

- [major] `src/content/handbook/apps/rag/agentic/loop.md:191,214` 与 `src/data/knowledge/sources.json:1714` — 原文写 Search-o1“（预印本，2025，arXiv:2501.05366）”“但提案未经同行评议”。核验：Crossref 检出 `10.18653/v1/2025.emnlp-main.276`（EMNLP 2025 Main），OpenReview 亦为 EMNLP 2025；`sources.json` 的 `search-o1-2025` 仍为 `venue: arXiv 2025`、`note: 预印本`。→ 改为“同行评议（EMNLP 2025；arXiv 2025）”，同步来源元数据；“不训练策略、推理期搜索与 Reason-in-Documents”描述本身与摘要一致，可保留。
- [minor] `src/content/handbook/apps/rag/agentic/loop.md:83` — 原文“真实检索中同一段落可能同时覆盖多个事实（正相关），也可能因查询聚焦一个槽位而此消彼长（负相关），因此只能作为上界或规划直觉”。问题：乘积 $\prod_i[1-(1-p_i)^n]$ 仅在事实发现事件独立时精确；正相关时实际联合覆盖高于乘积（乘积偏保守，是下界而非上界），负相关时才偏乐观（上界）。原文同时承认两种方向，却称“只能作为上界”，结论过强。→ 改为“既非普适上界也非下界；独立时才是精确值，正相关时低估、负相关时高估，只能作为规划直觉”。
- 其余复核正确：四轮成功概率表（0.45/0.6975/0.8336/0.9085）、期望输入 3,673、期望轮数 2.0189、总 token 3,975.8、并行 4 路 4,600（省 624 token / 13.6%）、硬预算 5,000 下仅 2 轮（3,300 vs 6,450）、两事实 3/4 轮覆盖 0.819/0.9135、自测 2 与 3 均与公式一致；ReAct 的会议标注正确；停止条件、重复检测与观察截断机制具体可执行，直觉和边界说明扎实。

### `app.rag.agentic.multihop` 多跳分解与迭代检索

- [blocker] `src/content/handbook/apps/rag/agentic/multihop.md:154,156-160,162,192` — 三跳重试模型给出期望查询公式 $3\times\frac{1-0.25^m}{0.75}$，但表格 m=3 行写“期望查询总数 5.25、新增查询 1.50、每新增查询收益 0.087”，正文重复“新增 1.5 次期望查询……单位查询收益从 0.536 跌到 0.087”，误区 5 再重复“每查询收益从 0.536 跌到 0.087”。复算：单跳期望尝试 $\mathbb{E}[\min(N,3)]=1+0.25+0.25^2=1.3125$，三跳合计 $3\times1.3125=3.9375$，不是 5.25；新增期望查询 $3.9375-3.75=0.1875$，不是 1.50；每新增期望查询收益 $(0.9539-0.8240)/0.1875\approx0.693$，不是 0.087。若只比较“允许的每跳尝试上限从 2 加到 3”，联合成功率的绝对增量确实从 0.4021 降到 0.1299，但“每新增预期查询收益”反而上升（0.536→0.693），不能作为“上限应停在 2”的依据；上限 3 的代价主要是最坏延迟与长尾预算。→ 修正表、正文与误区：期望查询总数 3.9375、新增 0.1875、每新增查询收益 0.693；重写结论为“绝对联合增益从 40.2pp 降到 13.0pp，且最坏跳数与 token 上升，故通常不值得把每跳上限设为 3”，或改用最坏 token/延迟作为论据。
- [major] `src/content/handbook/apps/rag/agentic/multihop.md:199,200,222,223` 与 `sources.json:3229`、`sources.json:14430` — 原文两处把 MultiHop-RAG 标为“同行评议（EMNLP 2024）”（`:199` 前沿、`:222` 参考资料），并写 DeepResearcher“（预印本，2025，arXiv:2504.03160v4）”（`:200`、`:223`）。核验：MultiHop-RAG 的 Crossref DOI 为 `10.52202/087200-0171`（COLM 2024），OpenReview venue 为 COLM；DeepResearcher 的 Crossref DOI 为 `10.18653/v1/2025.emnlp-main.22`（EMNLP 2025 Main）。`:200` 的“两者均为预印本”也把 DeepResearcher 误含在内。→ 两处改为“同行评议（COLM 2024）”；DeepResearcher 改为“同行评议（EMNLP 2025；arXiv 2025）”；同步 `sources.json` 元数据。
- [minor] `src/content/handbook/apps/rag/agentic/multihop.md:131-139` — 伪代码第 6 行 `while 尝试 < m 且 spent < B`，但循环体内从未出现 `尝试 ← 尝试 + 1`；重复查询分支（第 7 行）还可能反复 `Rewrite(q)` 而不消耗尝试次数。按伪代码字面执行可能不终止。→ 在每次真正尝试（含重复改写尝试）前递增计数器，或明确“一次 while 迭代即一次尝试”，并给重写循环加次数上限。
- [minor] `src/content/handbook/apps/rag/agentic/multihop.md:164` — 原文在三轮输入 5,910、含输出共 6,270 之后写“合计 5,190，省 720 token（约 12.2%）”。720/5,910=12.2%（输入口径），720/6,270=11.5%（总 token 口径）。→ 写明“输入由 5,910 降至 5,190，省 720 token，占原输入约 12.2%（占总 token 约 11.5%）”，避免基数混淆。
- 其余复核正确：两跳重试 0.56→0.8736、期望查询 2.5、每额外查询 +0.63 正确；三跳上下文 650/1,970/3,290、和 5,910、输出 360、共 6,270 正确；去重后 650/1,730/2,810、和 5,190 正确；最坏 6 次查询 5,910/10,520/16,450/23,700 正确；级联 $0.85^3=0.614$、$c'=0.913$、$0.913^3=0.761$、$0.4\times0.8\times0.8=0.256$ 与 $0.8^2=0.64$ 正确；IRCoT 机制、证据账本、动态槽位与无答案处理解释到位。

### `app.rag.agentic.learning` 搜索策略学习与强化学习

- [major] `src/content/handbook/apps/rag/agentic/learning.md:152-155,177-179,200-203` 与 `sources.json:1714,1726,14430` — 对比表四行均标“（预印本，2025）”，正文写 Search-R1“（预印本，2025，arXiv:2503.09516）”、Search-o1“（预印本，2025，arXiv:2501.05366）”、DeepResearcher“（预印本，2025，arXiv:2504.03160v4）”，并称“上述工作均为预印本”。核验：Search-R1 为 COLM 2025（Crossref DOI `10.52202/087201-0039`）；Search-o1 为 EMNLP 2025 Main（DOI `10.18653/v1/2025.emnlp-main.276`）；DeepResearcher 为 EMNLP 2025 Main（DOI `10.18653/v1/2025.emnlp-main.22`）。R1-Searcher 经 OpenReview/Crossref 未检出同行评议版本，仍可按预印本处理；Agentic RAG 综述亦为预印本。→ 更新上述表、正文与参考资料的类型/会议，删除或改写“上述工作均为预印本”“尚未经同行评议”等总括句；同步 `sources.json` 与 `apps.json` frontier 的类型标注。
- [minor] `src/content/handbook/apps/rag/agentic/learning.md:53` — 假设口径句写“所引 2025 年搜索 RL 工作均为 arXiv 预印本（见来源），尚未经同行评议”，与上条核验冲突；随上条一并改。其余假设（独立、成本固定、无噪声超时）已明确限定为演示口径。
- 其余复核正确：$T_{\mathrm{tok}}(n)=(n+1)(1{,}150+400n)$ 的 0/1/2/3/4 值为 1,150/3,100/5,850/9,400/13,750；A/B/C/D 奖励 1.0190/0.7625/0.0885/0.0190、均值 0.47225、总体标准差 0.4289、优势 1.275/0.677/−0.895/−1.057 正确；D 加 0.2 得 0.219 与条件项设计正确；最优搜索次数 $n^*=4$、边际 0.400/0.240/0.144/0.0864/0.05184 与 $U(4)=0.5504$ 正确；自测 2（$n^*=3$）、3（9,400 token、$R=0.856$）正确；检索 token 掩码与防作弊缓存机制说明到位。

### `app.rag.agentic.orchestration` 多代理与检索编排

- [minor] `src/content/handbook/apps/rag/agentic/orchestration.md:122,147,160` — 公式含 $p_{\mathrm{verify}}$（`:122`），但算例只给 $p_{\mathrm{plan}}=0.95$、$p_i=0.9$、$p_{\mathrm{synth}}=0.9$，从未给 $p_{\mathrm{verify}}$ 赋值；`:147` 的 0.561 实际等于 $0.95\times0.9^4\times0.9$（即把验证因子隐含为 1）。同段“worker 若只有 0.8，多代理约 0.372”复算只有用批评后 $p'_{\mathrm{synth}}=0.956$ 才得 $0.95\times0.8^4\times0.956\approx0.372$；若按同段未加批评的 $p_{\mathrm{synth}}=0.9$ 应为 $0.350$。`:160` 重复 0.372 与 0.389 的比较。→ 删除未使用的 $p_{\mathrm{verify}}$ 或明确其取值；写清 0.372 使用的是 $p'_{\mathrm{synth}}=0.956$，并统一单代理/多代理算例是否计入综合阶段因子。
- 其余复核正确：单代理 9.5 s / 13,000 输入 / 1,100 输出 / 14,100 总 token；多代理 4.9 s / 9,800 输入 / 1,650 输出 / 11,450 总 token、节省 2,650（18.8%）；综合 3.0 s 时 6.4 s、加速比 1.48；不重复数 14.854、重复率 7.2%；$0.8^4\times0.95=0.389$；合取 0.561/0.505/0.623、批评修正后 0.596、析取 0.84/0.936；摘要压缩 4,800→600、去重 3,600、回读总 token 15,050 均正确。来源标注（Agentic RAG 综述预印本、Anthropic 博客、RAGChecker NeurIPS 2024、RAGTruth ACL 2024）正确；与 `agt.*` 的边界声明清楚。

### `app.rag.eval.retrieval` 检索指标：hit@k、recall 与 nDCG

- [major] `src/content/handbook/apps/rag/eval/retrieval.md:241,246,253,263,289` 与 `sources.json:14331` — 原文多处把 BRIGHT 标为“预印本（2024）/预印本（arXiv 2024）”，并称“该工作为预印本”“预印本基准”。核验：OpenReview venue 为 **ICLR 2025 Spotlight**（arXiv:2407.12883v4，2024 年提交）；`sources.json` 的 `bright-2024` 仍为 `venue: arXiv 2024`、`note: 预印本`。→ 更新为“同行评议（ICLR 2025 Spotlight；arXiv 2024）”，修改表格、正文与参考资料，并同步 `sources.json`。
- [minor] `src/content/handbook/apps/rag/eval/retrieval.md:72` — 原文“漏标一条相关文档会同时缩小分子和分母”。问题：分母 $|R_q|$ 必缩小；分子 $h_q(k)$ 只有在该漏标文档本就在返回 top-$k$ 内时才缩小，若它未被检索到则分子不变（紧随其后的示例正是这种情况：$d_4$ 在完整标注集却不在前三，漏标后 recall 从 1/2 升到 1/1，分子未变）。→ 改为“漏标会缩小分母；若漏标文档落在 top-$k$ 内也会缩小分子，否则分子不变，故对 recall 的影响方向不固定（示例中因此被抬高）”。
- [minor] `src/content/handbook/apps/rag/eval/retrieval.md:39` — 原文“若系统返回不足 $k$ 条，按实际条数计算，不要凭空补齐”，但 `Precision@k` 定义为 $h_q(k)/k$（`:77`）。若返回 $d<k$ 条，按“实际条数”作分母会变成 Precision@$d$，与定义冲突；Recall@k、Hit@k、DCG@k、MRR 不受此歧义影响。→ 明确“缺失位置按 0 处理（分母仍为 $k$）”，或统一改用 $k'=\lvert\pi_q\rvert$ 并在所有指标上重命名/报告截断深度。
- [minor] `src/content/handbook/apps/rag/eval/retrieval.md:146` — eRAG 成本段：eRAG 输入 $500\times20\times600=6.0\times10^6$；端到端 500 次调用每次 1,500 输入+100 输出，共 $8.0\times10^5$ 总 token，其中输入 $7.5\times10^5$。原文“前者的输入 token 约为后者的 7.5 倍”对应的是“输入对总 token”（6.0e6/8.0e5=7.5），同口径“输入对输入”应为 8.0 倍（6.0e6/7.5e5=8.0）。→ 写明“对后者总 token 为 7.5 倍、对后者输入 token 为 8.0 倍”，避免口径混用。
- 其余复核正确：相关集 $\{d_2,d_3,d_5\}$ 的 Hit@k、Recall@k、Precision@k、DCG/IDCG/nDCG 全表数值（含 nDCG@1=0.333、@2=0.204、@3=0.464、@5=0.679）；系统 B 的 MRR@5=0.5、nDCG@3=0.395、nDCG@5=0.610；三查询 MRR 4/9；eRAG 均值/位置加权表（0.594/0.525/0.395/0.494、宏平均 0.494 vs 0.509）与自测 2 全部正确。BEIR（NeurIPS 2021）、eRAG（SIGIR 2024）标注正确；标签三来源与漏标示例、eRAG“不是端到端正确率”的边界清楚。

### `app.rag.eval.generation` 忠实度、答案相关与上下文利用

- [major] `src/content/handbook/apps/rag/eval/generation.md:294,323` 与 `sources.json:4539` — 原文把“Large Language Models are not Fair Evaluators”标为“位置偏置研究（预印本，2023）”与参考资料“预印本（2023）”。核验：Crossref DOI `10.18653/v1/2024.acl-long.511`，为 ACL 2024 Long Paper；`sources.json` 的 `fair-evaluators-2023` 仍为 `venue: arXiv preprint`、`note: 预印本`。→ 改为“同行评议（ACL 2024；arXiv 2023）”，同步元数据。另 `:294` 把“位置、长度、风格与自我偏好”的整理同时归给该文与综述；该文主要贡献是位置偏置实证与校准，建议表述为“综述系统整理各类偏置；位置偏置研究提供交换顺序实证与校准”，避免张冠李戴。
- [minor] `src/content/handbook/apps/rag/eval/generation.md:71-77,159` — 单元定义的 `Utilization(a,E)=|U(a,E)|/|E|` 是**片段级**（回答依赖的片段数/检索片段数）；而 RAGChecker 原论文的 `Context Utilization` 是**声明级**：`|{金标声明 ∈ 检索 chunk 且 ∈ 回答}| / |{金标声明 ∈ 检索 chunk}|`。原文已在 `:89` 与 `:77` 提醒“不同实现可能按 token、片段或声明数计算分母”，方向正确，但把两者同名呈现仍易让读者把片段级数值与 RAGChecker 报告值直接比较。→ 明确“本单元的 |U|/|E| 是简化的片段级定义；RAGChecker 的 context utilization 按声明级计算，比较时须标注口径”。
- [minor] `src/content/handbook/apps/rag/eval/generation.md:294,322` 与 `sources.json:14573` — LLM-as-a-Judge 综述现标“综述/预印本（2024）”；Crossref 检索到同作者（Gu、Jiang、Shi 等）的期刊版“A survey on LLM-as-a-judge”，The Innovation，2026，DOI `10.1016/j.xinn.2025.101253`。是否采用期刊版需主代理复核：若采用，改“同行评议（The Innovation 2026）”；若仍引 arXiv 2024 版，建议写“arXiv 2024 预印本（另有 2026 期刊版）”。此项列为需复核，不阻断。
- [nit] `src/content/handbook/apps/rag/eval/generation.md:315-323` — 参考资料列 7 条，略超 content-brief 建议的 3–5 条；内容均有实质引用，不阻断，可合并 Ragas 文档与论文或保留。
- 其余复核正确：小声明集 TP=3/FP=3/FN=1、P=0.5/R=0.75/F1=0.6、faithfulness 4/6、矛盾率 1/6；context precision 序列 0.5/0.5/0.6 得 0.533，context recall 0.75、utilization 0.40；AR=(0.8+0.6+0)/3=0.4667；ARES 200 样本 SE=0.02525、95% CI≈[0.800,0.900]；自测 2（P=0.5、R=0.667、F1=0.571、faithfulness=0.75）与 5 题要点正确。RAGAS（EACL 2024 Demo）、ARES（NAACL 2024）、RAGChecker（NeurIPS 2024）、RAGTruth（ACL 2024）标注正确；框架分工与“上下文支持≠事实正确”的边界到位。

### `app.rag.eval.e2e` 端到端评估与基准集

- [major] `src/content/handbook/apps/rag/eval/e2e.md:126,220,253,279` 与 `sources.json:5582` — 原文把 RGB 标为“同行评议（ACL 2024；arXiv 2023）”/“同行评议，ACL 2024”。核验：arXiv 2309.01431v2 注释“Accepted to AAAI 2024”，OpenAlex DOI `10.1609/aaai.v38i16.29728`（AAAI Proceedings 38(16)）；`sources.json` 仍为 `venue: ACL 2024`。→ 全部改为“同行评议（AAAI 2024；arXiv 2023）”，同步 `sources.json`。
- [major] `src/content/handbook/apps/rag/eval/e2e.md:133,223,253,282` 与 `sources.json:3229` — 原文把 MultiHop-RAG 标为“同行评议（EMNLP 2024）”。核验：Crossref DOI `10.52202/087200-0171` 为 COLM 2024，OpenReview venue 为 COLM。→ 改为“同行评议（COLM 2024；arXiv 2024）”，同步 `sources.json`。
- [major] `src/content/handbook/apps/rag/eval/e2e.md:18,27,133,224,226,253,275,288` 与 `src/data/knowledge/domains/apps.json:2463` — 单元 `keypoints` 包含“CRUD-RAG、MultiHop-RAG 与 RAGBench 覆盖中文、多跳与可解释标签”，但正文对 RAGBench 只有“可解释的细粒度标签”“本页未绑定 RAGBench 的来源条目”等名称级表述：没有说明其标签维度（如可解释 RAG 评测的 use/relevance/adherence/completeness 维度）、如何使用、没有 `source:` 条目，`sources.json` 检索无 `ragbench` 条目。→ 该要点未实质覆盖且缺来源：在 `sources.json` 增加 RAGBench 原始论文/项目来源，绑定到 `app.rag.eval.e2e`（以及 apps.json 单元 sources），在对照表与正文补其可解释标签机制与适用边界；如主代理决定不新增来源，则应把该 keypoint 改窄并在正文明确“本单元不展开 RAGBench”，不要保留“未绑定”占位式表述。
- 其余复核正确：系统 A/B/C 的 74%/84%/60%、加权分解 0.54+0.20 等；系统 X/Y 的 63% 双瓶颈分解、X 提到 76.5%（+13.5pp）、Y 提到 72%（+9pp）；噪声例 84%→70%、绝对 14pp、相对 16.7%、上下文 3 倍；自测 2（64%/78%）、4（0.63→0.765）、3/5 要点均正确。CRUD-RAG（ACM TOIS 2025）、CRAG Benchmark（NeurIPS 2024 D&B）、RAGChecker（NeurIPS 2024）标注正确；“端到端总分必须与组件/证据状态分解联合报告”的主线清楚，报告清单完整。

### `app.rag.eval.rubric` 评测集构建与在线度量

- [major] `src/content/handbook/apps/rag/eval/rubric.md:253`（对照 `:141`）— 原文“要稳定检测约 $\pm3$ 个百分点差异，在 $\hat p\approx0.84$ 时至少需要约 574 条样本”。复算与统计口径：`:141` 的 $n=z^2 p(1-p)/e^2\approx574$ 是**单个比例的估计半宽** $\pm3$pp（正态近似），不是“检测两个版本 3pp 差异”的功效样本量。若比较两个独立比例 0.84 与 0.81（双侧 $\alpha=0.05$、80% 功效），每组约需 $2{,}514$–$2{,}517$ 条（按未合并/合并方差近似）；同题配对设计取决于不一致率，正文自举的 400 对中 20 条变差、12 条变好，McNemar 精确双侧 $p\approx0.215$，也确实不显著。→ 将句子改为“574 条只够把单组通过率估计到约 ±3pp；若要检测 3pp 版本差异，需按独立或配对设计做功效分析（独立两组约 2,500 条/组，配对依不一致率而定）”，不要把估计半宽当作差异检测能力。
- [minor] `src/content/handbook/apps/rag/eval/rubric.md:149,293,299` 与 `src/content/handbook/apps/rag/eval.md:82` — 正文说 `RAG Does Not Work for Enterprises`“强调数据、权限与组织流程等问题”“指出数据质量、权限与流程是落地失败的重要来源”。仅从 arXiv 摘要可核验的是“data security, accuracy, scalability, integration”与评估框架（quantitative/qualitative/ablation/case studies），未见“数据质量/权限/组织流程”的直接表述（全文未在本环境成功提取）。该文为预印本，按预印本处理正确；但具体归因需主代理核对原文或将其改写为“本单元据此扩展的企业检查清单”，不要写成论文原结论。
- [nit] `src/content/handbook/apps/rag/eval/rubric.md:197` — “过采样 simpler 较少、困难与无答案较多”措辞不通且有笔误（simple/评测集层占比）；建议改为“评测集中 simple 层占 50%（低于流量 70%），困难与无答案层相对过采样”。
- 其余复核正确：分层重加权 0.790 vs 0.830；Cohen's kappa 0.524 与 0.444；rubric A/B 0.8625/0.8500、换权后 0.8000/0.9125；在线指标 72%/15%/15%/4 条每千会话/3%/8%；CI 与样本量 ±3pp→574、±5pp→207；线上/线下校准例 0.71 与 0.85 差 14pp；自测 2、3、4、5 均正确。评测集版本化/CI 门禁/配对比较/在线指标分母与误读解释扎实，企业失败可观察指标具体。

## 3. 主题页发现

### `app.rag.agentic` 主题页

- [major] `src/content/handbook/apps/rag/agentic.md:56,76` — 演化主线与前沿两处都把 MultiHop-RAG 标为“同行评议，EMNLP 2024”（应为 COLM 2024），并把 Search-R1、Search-o1、R1-Searcher、DeepResearcher 统称“均为 2025 年预印本”，且写“上述 RL 工作均为预印本”。核验见上：Search-R1=COLM 2025、Search-o1=EMNLP 2025 Main、DeepResearcher=EMNLP 2025 Main；R1-Searcher 仍为预印本。另 Search-o1 不是 RL 策略训练（是推理期搜索），把它归入“上述 RL 工作”不准确。→ 改为按论文分别标注会议/预印本；把“上述 RL 工作”改为“上述搜索策略工作”，并保留“配置与奖励口径差异大，不能直接横比”的提醒。
- 其余检查通过：模块问题与 4 条学习目标、四单元知识树与分工表、技术演进主线、硬先修（`app.prompt.workflow`、`app.rag.arch`）、软关联、岗位路线、三条学习路线与 4 条可观察成果、2024–2026 前沿与开放问题、阅读顺序与检查方式齐全；SVG 四框顺序与正文 1→4 一致，`role="img"`/`<title>`/`<desc>` 合法，图注纯文本；链接全部单元；非空白字符 5,993、汉字 2,252，在主题页目标区间内；无 H1/占位语/标题公式。与 `agt.*`、`app.rag.arch` 的边界声明清楚。

### `app.rag.eval` 主题页

- [major] `src/content/handbook/apps/rag/eval.md:60,62,82` — `:60` 把 RGB 标为“同行评议，ACL 2024”、把 BRIGHT 标为“预印本，2024”；`:62` 把 MultiHop-RAG 标为“同行评议，EMNLP 2024”；`:82` 再次称 BRIGHT“预印本，2024”。核验：RGB=AAAI 2024；BRIGHT=ICLR 2025 Spotlight；MultiHop-RAG=COLM 2024（依据同逐单元部分）。→ 三处会议/类型同步修正。
- [minor] `src/content/handbook/apps/rag/eval.md:82` — “TREC 2024 RAG Track 与 Ragas 文档推动共享评估流程与测试集生成工程化”把“测试集生成”归给 TREC 不准确：TREC RAG Track 提供共享语料、查询与评测流程；测试集/合成问题生成是 Ragas 文档的能力。→ 拆句为“TREC 推动共享语料与评测流程；Ragas 文档覆盖指标与测试集生成”。
- [minor] `src/content/handbook/apps/rag/eval.md` 主题页非空白字符 7,444，超过 content-brief 给主题页的目标区间 3,000–6,000（下限 2,500 达标）；内容多为实质综合与导航，不阻断；可在修订会议标注时顺带压缩“路线 C/前沿”中的重复表述。
- 其余检查通过：模块问题、4 条学习目标、四单元分工表、三条演进线、硬先修 `app.rag.arch`、软关联（`ev.eval.rag`、`ev.eval.judge`、`app.product.eval`、`ev.eval.stats`）、岗位路线、三条学习路线与 4 条可观察成果、前沿与开放问题、阅读顺序与检查方式齐全；SVG 结构合法、箭头与“检索+生成→端到端→评测闭环”一致，图注纯文本；4 个单元全部内链；`source:` 链接均解析；无 H1/占位语/标题公式。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| `app.rag.agentic.loop` | 无（4/4：ReAct 交替、证据缺口生成查询、停止/重复/预算、工具描述/截断/引用格式均实质覆盖） | 无（含手算、伪代码、对比表、5 条误区、前沿、4 题自测） | 与 `agt.harness.loop`/`budget-control`/`protocols` 分工表述清楚；预算/停止推导限定在检索循环，合理；`multihop`/`learning`/`orchestration` 边界明确 |
| `app.rag.agentic.multihop` | 无（5/5：IRCoT、动态实体/槽位、合并去重与来源、单跳不足、子问题分解与级联均覆盖） | 无；但三跳重试手算表有 blocker，伪代码计数有 minor | 与 `app.rag.structured`（图检索）、`app.rag.eval`、`agt.found.planning` 边界清楚；账本/冲突延伸链接合理 |
| `app.rag.agentic.learning` | 无（5/5：Search-R1、Search-o1、奖励分解、可复现环境/防作弊缓存、RL 搜索策略均覆盖） | 无（策略梯度/组内优势、奖励与 token 算例、对比表、误区、自测齐） | 与 `core.rl.policy-opt`/`core.rl.rlvr`/`core.posttrain.sft` 边界清楚；通用 PPO/GRPO 细节正确外链；来源标注需同步 |
| `app.rag.agentic.orchestration` | 无（4/4：角色分工、并行与重复/冲突/膨胀、共享账本 vs 自由对话、延迟/调试与启用判据均覆盖） | 无；`p_verify` 符号与 0.372 口径需小修 | 与 `agt.multi.*`/`agt.harness.*`/`app.rag.arch`/`app.rag.grounded`/`production` 边界清楚；通用拓扑与失败传播外链合理 |
| `app.rag.eval.retrieval` | 无（5/5：hit/recall/MRR/nDCG、标签来源与噪声、eRAG、BRIGHT/高召回≠高收益均覆盖） | 无（指标推导、手算表、eRAG 成本、误区、自测齐） | 与 `ev.eval.rag`/`ev.eval.stats` 边界声明清楚，但单元内做了 nDCG 证明与通用指标定义；`ev` 正文目录尚未建立，无法比对重复；建议措辞明确“与 ev 同口径的最小推导” |
| `app.rag.eval.generation` | 无（5/5：faithfulness/AR、context P/R、ARES、LLM 裁判偏置、RAGChecker/RAGTruth 均覆盖） | 无（声明集 P/R/F1、AP、AR、CI 算例、对比表、误区、自测齐） | 与 `ev.eval.judge`/`ev.eval.rag`/`app.rag.grounded.*` 边界清楚；RAGChecker context utilization 粒度需补一句；LLM 裁判综述期刊版待核 |
| `app.rag.eval.e2e` | **RAGBench 仅出现名称，缺可解释标签的维度/用法与来源条目**（keypoint 2 未实质覆盖）；其余 4/5 实质覆盖 | 无（混淆矩阵、证据状态分解、噪声/时效、报告清单、6 条误区、5 题自测齐） | 与 `app.rag.eval.retrieval/generation/rubric`、`ev.eval.theory/dynamic/stats`、`app.rag.production.*` 边界清楚；RAGBench 需补来源 |
| `app.rag.eval.rubric` | 无（5/5：日志分层采样、标注协议/一致性、在线指标、版本化 CI、企业失败与离线-在线校准均覆盖） | 无（分层重加权、kappa、rubric、CI/样本量、在线指标、5 题自测齐）；574 功效表述需修 | 与 `ev.eval.stats`/`ev.eval.human`/`app.product.eval`/`app.rag.production.*` 边界清楚；与 `ev` 在样本量/CI/kappa 推导上有轻度职责重叠（当前 `ev` 内容未落盘）；企业失败来源归因需核对原文 |

补充：8 个单元均至少含 1 条 2024+ 来源并在正文实质讨论；`source:` 链接 ID 全部存在；8 个单元均有 5–7 条误区/反例、4–5 道带答案要点的自测、1 个 ` ```text ` 伪代码、2+ 表格与 5+ 公式环境。跨单元无长段复制（`theory-report`/`apps-audit` 未报重复；本次 28-char shingle 抽查最大仅 8 个重叠，内容为共享的 DeepResearcher 来源标注/链接行等，非长段正文）。

## 5. 门禁输出

运行 `node scripts/check-apps-topic.mjs app.rag.agentic`：`count: 0`，`problems: []`。文件统计：`agentic` 主题页 chars 5,993 / cjk 2,252；`loop` 9,413 / 4,343；`multihop` 10,493 / 5,184；`learning` 10,923 / 4,726；`orchestration` 10,966 / 4,647（formulas / tables / codeBlocks / sourceLinks / internalLinks 均达到门禁）。

运行 `node scripts/check-apps-topic.mjs app.rag.eval`：`count: 0`，`problems: []`。文件统计：`eval` 主题页 chars 7,444 / cjk 2,583；`retrieval` 14,000 / 7,031；`generation` 15,754 / 8,248；`e2e` 15,646 / 8,500；`rubric` 16,691 / 9,837（结构门禁同样全部通过）。

另运行 `node scripts/apps-audit.mjs`：全局 `issues=3`（均为 `app.product.delivery` 缺文件/缺少证据标记，与本复核范围无关）；全局 `warnings=0`，本范围无 unresolved link、无 H1、无占位语、无 table raw pipe、无 figcaption 公式、无 2024+ 来源缺失。`node scripts/scan-apps-render.mjs`（已有 `dist/learn/apps`）：`pages=30`，`bad=0`，`katexBad=0`，`rawDollarBad=0`；因未重新构建，若 dist 落后于最新正文，主代理需在最终构建后重跑该扫描。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/apps/rag/agentic/multihop.md:154,156-160,162,192` — 三跳重试表把 m=3 期望查询数算成 5.25（按公式应为 3.9375），连带“新增 1.50、每新增查询收益 0.087”及正文/误区 5 的“0.536→0.087”均错 — 改为 3.9375 / 0.1875 / 0.693，并把“上限停在 2”的论证改用绝对联合增益（40.2pp→13.0pp）或最坏 token/延迟。
2. [major] `src/data/knowledge/sources.json:5582` 与 `src/content/handbook/apps/rag/eval.md:60`、`src/content/handbook/apps/rag/eval/e2e.md:126,220,253,279` — RGB 标为 ACL 2024（实为 AAAI 2024，arXiv 2309.01431v2 注释及 DOI 10.1609/aaai.v38i16.29728） — 全部改为“同行评议（AAAI 2024；arXiv 2023）”，同步 `sources.json` 的 `venue`/`year`。
3. [major] `src/data/knowledge/sources.json:3229` 与 `src/content/handbook/apps/rag/agentic.md:56,76`、`agentic/multihop.md:199,222`、`eval.md:62`、`eval/e2e.md:133,223,253,282` — MultiHop-RAG 标为 EMNLP 2024（实为 COLM 2024，Crossref DOI 10.52202/087200-0171） — 全部改为 COLM 2024 并同步元数据。
4. [major] `src/data/knowledge/sources.json:14331` 与 `src/content/handbook/apps/rag/eval.md:60,82`、`eval/retrieval.md:241,246,253,263,289` — BRIGHT 标为 2024 预印本（实为 ICLR 2025 Spotlight） — 改为“同行评议（ICLR 2025 Spotlight；arXiv 2024）”，更新表格/正文/参考资料与元数据。
5. [major] `src/data/knowledge/sources.json:4539` 与 `src/content/handbook/apps/rag/eval/generation.md:294,323` — Fair Evaluators 标为 2023 预印本（实为 ACL 2024，DOI 10.18653/v1/2024.acl-long.511） — 改为“同行评议（ACL 2024；arXiv 2023）”，并把长度/风格/自我偏好偏置的整理主要归于综述、位置偏置研究提供实证。
6. [major] `src/data/knowledge/sources.json:1714,1726,14430`、`apps.json` agentic frontier，及 `agentic.md:56,76`、`loop.md:191,214`、`multihop.md:200,223`、`learning.md:152-155,177-179,200-203` — Search-R1（COLM 2025）、Search-o1（EMNLP 2025 Main）、DeepResearcher（EMNLP 2025 Main）仍标预印本，并有“提案未经同行评议”“两者均为预印本”“上述工作均为预印本”等总括句；Search-o1 也被误计为“RL 工作” — 按论文分别更新会议/类型与元数据；仅 R1-Searcher 与 Agentic RAG 综述保留预印本；改正“RL”总括措辞。
7. [major] `src/content/handbook/apps/rag/eval/e2e.md:18,27,133,224,226,253,275,288` 与 `src/data/knowledge/domains/apps.json:2463` — keypoint 中的 RAGBench 仅有名称和“可解释的细粒度标签”一句话，且明确“未绑定 RAGBench 的来源条目”，没有标签维度/用法/来源 — 增加 RAGBench 来源条目并绑定单元，实质补充其可解释标签；或主代理收窄 keypoint 并删去“未绑定”表述。
8. [major] `src/content/handbook/apps/rag/eval/rubric.md:253` — 把 $n\approx574$（单组比例估计 ±3pp 的半宽样本量）写成“稳定检测约 ±3pp 差异”；独立比较 0.84 vs 0.81（80% 功效）约需 2,500 条/组，配对检验取决于不一致率（自举 20 vs 12 的 McNemar 精确 $p\approx0.215$） — 改写为估计精度与差异功效两种口径，删除“574 即可检测 3pp 差异”。
9. [minor] 其余按文件小修：
   - `agentic/loop.md:83`：乘积不是普适上界，正相关时偏低、负相关时偏高；
   - `agentic/multihop.md:131-139` 伪代码 `尝试` 未递增；`:164` 12.2% 的基数写清（输入口径，非总 token）；
   - `agentic/orchestration.md:122,147,160` 删除/赋值 `p_verify`；`0.372` 明示使用 `p'_synth=0.956`（无批评的 `p_synth=0.9` 为 0.350）；
   - `eval/retrieval.md:39` 返回不足 k 与 `Precision@k=h/k` 冲突；`:72` “同时缩小分子分母”不成立；`:146` eRAG 7.5× 实为输入对总 token，同口径为 8.0×；
   - `eval/generation.md:71-77,159` 明确 RAGChecker context utilization 为声明级，片段级公式是简化类比；`:294,322` LLM 裁判综述期刊版（The Innovation 2026，DOI 10.1016/j.xinn.2025.101253）需核对是否更新；`:315-323` 7 条参考可按需压缩到 5 条；
   - `eval/rubric.md:149,293,299` 企业失败“数据质量/权限/流程”归因核对原文或改写为本单元扩展清单；`:197` “过采样 simpler 较少”笔误；
   - `eval.md:82` TREC 与 Ragas 文档职责拆开；主题页长度 7,444（目标上限 6,000）可顺带压缩；
   - 跨域边界：`eval/retrieval.md:25,296` 与 `eval/rubric.md:25,332` 声明一般定义/统计归 `ev.eval.*`，但正文含完整 nDCG 证明、kappa/CI/样本量推导；建议改为“与 `ev.eval.*` 同口径的最小推导”，待 `ev` 正文落地后避免跨域重复；
   - 数据同步：`apps.json` 中 `app.rag.agentic`、`app.rag.eval` 的 `status` 仍为 `pending`，与正文 frontmatter `published` 不一致（全局多数主题同类，待主代理统一同步）；`apps.json` eval frontier 的 `kind: 预印本/项目` 也应按上述真实类型更新。

## 7. 亮点与总体判断

可保留的优质内容：`loop` 用成功概率链、期望轮数与单条轨迹硬预算把“多轮收益递减/预算撞墙”讲成了可复算模型，四轮表、并行对比与自测 2/3 全部一致；`multihop` 的 IRCoT 交替机制、动态槽位表、证据账本与级联误差公式（$0.85^3$→$c'=0.913$→$0.761$）推导完整，三跳上下文/去重/最坏 token 算例（除重试表数值外）可复算；`learning` 的奖励分解、组内优势、检索 token 掩码与最优搜索次数推导干净，A–D 轨迹算例与 $n^*=4$ 结论成立；`orchestration` 把并行墙钟、输入 token 复制、摘要/回读权衡与合取/析取失败传播放在同一张账本上，4.9 s/11,450 token 与 15,050 token 回读反例很有说服力；`eval.retrieval` 的 nDCG/IDCG 全表、非单调性说明与 eRAG 聚合/成本估算（除口径句）扎实；`eval.generation` 的声明级 P/R/F1、AP、AR 与 ARES 区间算例完整，框架分工表实用；`eval.e2e` 的混淆矩阵、证据状态条件正确率分解、“同为 63% 两种病”及噪声/时效预算讨论很适合诊断；`eval.rubric` 的分层重加权、kappa、rubric 权重反转、在线指标分母与 CI 门禁全部可复算，企业切片清单具体。8 个单元均达到动机、定义、推导、手算、伪代码、对比、反例、前沿、自测、来源与边界覆盖；主题页承担了导航、演进主线、学习路线与成果，而非单元摘要拼接。

总体判断：**建议修复后再验收通过**。必须处理 1 个 blocker（多跳重试曲线算错）和 7 个 major（RGB/MultiHop-RAG/BRIGHT/Fair Evaluators 的会议或证据类型错误，Search-R1/Search-o1/DeepResearcher 的预印本标注过时，RAGBench 要点缺来源与实质内容，rubric 样本量功效表述错误）。这些修复主要是数值重算与来源元数据/标注同步，不改动整体结构；修复后本两主题的内容深度、推导与可学习性达到较高水准。残余风险：`sources.json` 与 `apps.json` 多处来源元数据需与正文同步更新；LLM-as-a-Judge 综述是否采用 2026 期刊版、企业 RAG 预印本归因是否与原文一致需主代理复核；`eval` 域正文尚未落盘，未来可能与 `ev.eval.*` 在指标/统计推导上重复；`dist` 未重新构建，最终验收前需按 QA 流程重跑构建与渲染扫描。

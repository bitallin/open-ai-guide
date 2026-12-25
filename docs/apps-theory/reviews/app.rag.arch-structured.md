# app.rag.arch 与 app.rag.structured 独立复核报告

- 复核日期：2026-12-25
- 复核范围：`app.rag.arch`（主题页 `arch.md` + 5 个单元：naive、advanced、modular、adaptive、finetune）与 `app.rag.structured`（主题页 `structured.md` + 4 个单元：kg、graphrag、tree、rows），共 11 个文件；同时核对 `apps.json`、`sources.json`、方向调研笔记与两篇主题简报。
- 复核方法：完整 Read 全部 11 个文件；`node scripts/check-apps-topic.mjs app.rag.arch` 与 `app.rag.structured` 自动门禁；用 Python 复算全部手算示例（token/成本、误差传播、FiD 比值、DAG/配置、路由混淆矩阵、REPLUG/RAFT 成本、模块度、GraphRAG 索引/查询/增量、RAPTOR 树、PPR、schema/连接/扇出）；逐条核对来源 `year`/`venue`/`note` 与正文证据类型标注；用 arXiv API/摘要页抽查 REPLUG（2301.12652v4）、RAFT（2403.10131v2）、Self-RAG（2310.11511）、Adaptive-RAG（2403.14403）与 GraphRAG under Fire（2501.14050）。未逐篇复核全部预印本全文，具体实验细节需主代理按来源复核。
- 统计：单元页 9 个 + 主题页 2 个；正文非空白字符 142,837（含 frontmatter 约 144,854），汉字 69,415；两个主题门禁均为 `count: 0`、`problems: []`。

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| app.rag.arch | naive | Pass with fixes | 仅 minor/nit：三段误差开场只乘两段、检索器更新与重建索引条件、对 2023 综述 Naive RAG 的归纳过宽、伪代码边界与符号 |
| app.rag.arch | advanced | Pass with fixes | 仅 minor/nit：top-20 相关块 3–5 条为未标注来源的启发式；推导与算例复算全部通过 |
| app.rag.arch | modular | Pass with fixes | 仅 minor/nit：分层抽样行“各抽 100 条，合计 4,800”口径、280 token 是查询-块对而非单块、并集去重 D 的定义 |
| app.rag.arch | adaptive | Pass with fixes | 仅 minor：“30% 的复杂查询”与算式按复杂查询占全部查询 30% 解释不一致；算例其余全部正确 |
| app.rag.arch | finetune | Pass with fixes（含 blocker） | blocker：REPLUG 被写成“把检索器视为黑盒/冻结检索器、用似然微调模型”，与论文“冻结黑盒 LM、训练检索器”相反，且正文自相矛盾；minor：“知识固化进参数”过宽、符号 T 冲突 |
| app.rag.structured | kg | Pass with fixes（含 blocker） | blocker：`0.95^3≈0.857` 算错（应为 `0.9025^3≈0.735`，与示例二一致）；minor：Cypher 边数 1,830 少计 30 条 |
| app.rag.structured | graphrag | Pass with fixes | 无公式/算例错误；minor：GraphRAG under Fire 只写“放大”未写“既有攻击在 GraphRAG 下更弱、图关系带来新攻击面”的限定；与 production.security 边界略重叠 |
| app.rag.structured | tree | Pass with fixes（含 blocker） | blocker：自测 Q3 traversal 比较次数 56 应为 80（比值 40.8 应为 28.5）；minor：伪代码从顶层节点直接展开全部子节点、`b` 同时表示字节数与分支数 |
| app.rag.structured | rows | Pass with fixes | major：前沿与来源缺 2024+ Text-to-SQL/表格问答一手来源且“缺少统一基准”无依据；块嵌套循环成本口径可能高估 100 倍；其余 minor/nit |

主题页 `app.rag.arch` 与 `app.rag.structured` 均承担了综合、导航、边界、学习路线与前沿，结构与格式合格；各有少量 wording/边界 minor，见 §3。**总计 blocker 3 个、major 2 个、其余为 minor/nit。**

## 2. 逐单元发现

### app.rag.arch.naive Naive RAG：索引、检索与生成

- [minor] `src/content/handbook/apps/rag/arch/naive.md:15` — “若检索命中率为 85%、证据在上下文时的条件正确率约为 70%，端到端正确率就只剩约 60%——……三段误差相乘后的结果。” → `0.85×0.70=0.595` 只乘了检索命中与条件生成两段，未乘 `P_chunk`；若切块不完整则会更低，且与“三段误差相乘”表述不符。建议补一句“假设 `P_chunk=1`”，或直接写 `P_chunk·P_ret·P_gen`。
- [minor] `src/content/handbook/apps/rag/arch/naive.md:93` — “这解释了为什么后来检索器更新后必须重建索引。” → 只有文档编码器或向量表示改变时才必须重编码文档；若仅查询编码器更新、文档向量未变，索引仍可复用（本单元自测 Q1 已正确区分）。建议改为“文档侧编码器或向量空间更新时必须重建索引；仅查询编码器更新需重新校准/验证分布”。
- [minor] `src/content/handbook/apps/rag/arch/naive.md:95`（同见表 `:253`、误区 `:269`） — “2023 综述……所说的 Naive RAG 更常指‘冻结检索器 + 固定 top-$k$ 拼接 + 生成’的推理期基线。” → Gao et al. 综述把 Naive RAG 描述为索引—检索—生成的三段流程，并未以“冻结检索器/不做联合训练”作为定义；这是作者对工程语境的归纳。建议限定为“工程语境中常被简化为……”，不要归为综述原意。
- [nit] `src/content/handbook/apps/rag/arch/naive.md:154`、`:168` — 伪代码 `T[s .. min(s+c, N_tok)]` 按闭区间包含 `c+1` 个 token，应写 `s+c-1`；在线复杂度 `生成长度·P` 中的 `P` 未在符号表定义（易与 `P_gen` 混淆）。
- 评价：RAG-Sequence/Token 公式、token 预算表、三段误差表、FiD 比值、自测算例全部复算正确；覆盖 5/5 keypoints，来源证据类型与元数据一致，是扎实的基础单元。

### app.rag.arch.advanced Advanced RAG：检索前后增强

- [minor] `src/content/handbook/apps/rag/arch/advanced.md:13` — “top-20 候选里也常只有 3–5 条真正相关” → 该经验频率未给来源或配置前提。建议写成“例如假设 top-20 中只有 3–5 条相关”，或补充对应来源/语料条件。
- 评价：多查询并集与边际增量公式、重排 token 与 1,000 万美元外推、迭代递减收益、压缩净节省与准确率盈亏、顺序利用率算例全部复算一致；来源与会议/预印本标注正确；无阻断问题。

### app.rag.arch.modular Modular RAG 与可编排模块

- [minor] `src/content/handbook/apps/rag/arch/modular.md:165` — 表格行“分层抽样全组合 | 48 | 按查询层各抽 100 条，合计 4,800” → `48×100=4,800` 对应的是“总计 100 条”而非“每层各 100 条”；若有 `L` 个查询层，应为 `48×100×L`。建议改为“按查询层分层共抽 100 条”或明确层数与总运行数。
- [minor] `src/content/handbook/apps/rag/arch/modular.md:155` — “对 280 token 的块，去重还降低重复内容在上下文中的权重” → 前文 `:147` 的 280 token 是“查询 24 + 块 256”的一对（pair），不是单块 token；建议改为“对 280 token 的查询-块对”。
- [nit] `src/content/handbook/apps/rag/arch/modular.md:98` — “$D$ 为重复出现（按文档 ID+块 ID 或内容哈希计）的候选总数”在 3 路及以上列表时需明确是“多计次数”（每多一路计 1）而非去重后的重复项个数，否则并集公式会产生歧义。
- 评价：串并行延迟、候选并集与重排 token、组合数/OFAT、多跳误差与延迟算例均正确；模块契约与 Agentic 边界清楚；覆盖全部 keypoints。

### app.rag.arch.adaptive 自适应与按需检索

- [minor] `src/content/handbook/apps/rag/arch/adaptive.md:160` — “若 30% 的复杂查询用多步检索可把 $A_{\cdot\mid C}$ 从 0.80 提到 0.86……平均每查询成本增加 $0.30\times120=36$ 单位……期望准确率提升 $0.30\times0.06=1.8$ 个百分点。” → 算式中的 `0.30` 是复杂查询占全部查询的比例（$1-p$），不是“复杂查询中的 30%”；按字面理解应为 $0.30\times0.30\times120=10.8$ 单位与 $0.54$ 个百分点。建议改为“若占比 30% 的复杂查询（即全部复杂查询）改用多步检索”。
- [nit] `src/content/handbook/apps/rag/arch/adaptive.md:94` — “根据结果或结果与复杂度的关系构造‘查询复杂度/最适策略’标签”表述偏模糊；建议明确为“按训练集上哪条策略答对/代价最低自动标注复杂度层级”。
- 评价：期望准确率/成本公式、α/β 灵敏度反例、路由器盈亏平衡、自测 Q2–Q4 全部正确；对 Adaptive-RAG 与 Self-RAG 的决策粒度区分与边界写得好。

### app.rag.arch.finetune 检索增强微调（REPLUG 与 RAFT）

- [blocker] `src/content/handbook/apps/rag/arch/finetune.md:15`（同源错误见 `:37`、`:89`、`:259`、`:281`、`:307`、`:314`） — `:15` 原文“**REPLUG**……把检索器视为（可冻结的）黑盒，让语言模型对目标答案的似然来监督检索器或模型”，`:37`“用目标答案的似然……去训练检索器或语言模型”，`:89`“或等价地训练模型在给定检索文档时的目标似然（……最大化 $\log p_\theta(y^+\mid x,d_i)$ 的变体……）”，`:281`“用冻结检索器与黑盒语言模型的似然监督来训练检索器/适配模型”，`:307`“冻结检索器 + 黑盒语言模型似然监督”，`:314`“REPLUG 由冻结检索器返回文档……（可微调模型或训练检索器）”。 → 与来源相反：arXiv 2301.12652v4 摘要明确“treats the language model (LM) as a black box and augments it with a tuneable retrieval model”“prepends retrieved documents to the input for the frozen black-box LM”“the LM can be used to supervise the retrieval model”；§4.3 明确“we can only update the retrieval model parameters. The LM parameters are fixed due to our black-box assumption”，且 §4 标题为“REPLUG LSR: Training the Dense Retriever”。正文 `:61` 与自测答案 `:291` 又写“把语言模型当作黑盒……训练检索器”，因此本单元自相矛盾。建议统一改为：“REPLUG 将语言模型视为冻结黑盒，把可调检索器作为插件；REPLUG LSR 用目标答案在检索文档条件下的 LM 似然作为软监督来训练检索器（LM 参数固定）。” 把“最大化 $\log p_\theta(y^+\mid x,d_i)$ 微调模型”单独标注为白盒/扩展变体，不能称与 LSR“等价”，也不能作为 REPLUG 核心设定。**该错误同时存在于 `src/data/knowledge/domains/apps.json` 的 `app.rag.arch.finetune` keypoint 1 与 `docs/apps-theory/briefs/app.rag.arch.md:69,71`；主代理需同步修正数据/简报，否则正文修正后会与 keypoint 冲突。**
- [minor] `src/content/handbook/apps/rag/arch/finetune.md:314`（并见 `:73` 的 keypoint 表述） — “检索增强微调……但知识固化进参数，更新与删除需要重训或混合 RAG” → 对 REPLUG/RAFT 而言事实知识仍留在外部索引，写入参数的是“如何使用检索/引用/抗噪”的行为与格式；单元表格 `:252` 已正确写为“参数学‘如何用检索’ + 外部索引存事实”。建议改为“行为/格式固化进参数或检索器，事实仍依赖索引；只有纯指令微调才会把知识固化进参数”。
- [nit] `src/content/handbook/apps/rag/arch/finetune.md:80` 与 `:55`/`:218` — 符号 `T` 同时用作温度（$w_i/T$）与 $6NT$ 的训练 token 数；建议温度改用 $\tau$，避免同单元符号冲突。
- 评价：除 REPLUG 设定外，LSR 损失形式、RAFT 数据构造与 arXiv 摘要一致；REPLUG 前向 token、RAFT 2×3 轮训练量/FLOPs、RAG vs SFT 盈亏平衡与延迟算例全部复算正确；选型与控制变量分析很有价值。

### app.rag.structured.kg 知识图谱与关系检索

- [blocker] `src/content/handbook/apps/rag/structured/kg.md:80` — “即使都提高到 0.95，三跳也只有 $0.95^3\approx0.857$。” → 若“都”指 $\rho=\eta=0.95$，按本段公式 $\Pr(\pi)\approx\prod \rho_i\eta_i$，单跳为 $0.9025$，三跳为 $0.9025^3\approx0.735$（本单元 `:166` 正好给出 73.5%），不是 0.857；若想表达“单跳总保留率提高到 0.95”，需写成使 $\rho\eta=0.95$（例如 $\rho=\eta\approx0.9747$）而非“都提高到 0.95”。建议改为“若 $\rho=\eta=0.95$，单跳 0.9025、三跳 $0.9025^3\approx0.735$；即使单跳总保留率提高到 0.95，三跳也只有 $0.95^3\approx0.857$”。
- [minor] `src/content/handbook/apps/rag/structured/kg.md:168` — “按上例做 1–2 跳 `SUPPLIES_TO` 再走 `LOCATED_IN`：第 1 跳 30 条，第 2 跳最多 $30\times30=900$ 条，再走 900 条 `LOCATED_IN`，访问边数上界 $30+900+900=1{,}830$。” → 对上文 Cypher 模式 `(:Company)-[:SUPPLIES_TO*1..2]->(b:Company)-[:LOCATED_IN]->(c:City)`，1 跳到达的 30 个 $b$ 和 2 跳到达的 900 个 $b$ 都应各走 1 条 `LOCATED_IN`，共 930 条，访问边数上界应为 $30+900+930=1{,}860$；对应全路径文本约 37,200 token（700/37,200≈1/53，而非 1/52）。若只想统计 2 跳端点，请把模式改为 `*2` 或在正文说明。
- 评价：三跳全展开/束搜索表、ToG token、路径存活率（除上述一句）、Cypher 遍历与上下文节省、自测 Q2 都复算正确；对抽取噪声、实体链接、别名消解与时间/n 元边界的讨论扎实。

### app.rag.structured.graphrag GraphRAG 与全局摘要

- [minor] `src/content/handbook/apps/rag/structured/graphrag.md:133`（并见 `kg.md:195`、`structured.md:101,103`） — “投毒文本可以经抽取进入图、再经社区摘要放大到全局回答……一条恶意边可以经社区摘要影响多个报告与多层查询。” → 来源 GraphRAG under Fire（2501.14050）摘要的关键结论是：既有普通 RAG 投毒攻击在 GraphRAG 下反而更不有效（因图索引/检索），但图结构同时产生新的攻击面；GragPoison 利用共享关系（relation injection/enhancement）同时影响多个查询。建议补上“既有攻击效果下降、共享关系带来新的多查询/全局攻击面”的限定，避免读者理解为“GraphRAG 只是更容易被投毒”。
- [minor] `src/content/handbook/apps/rag/structured/graphrag.md:239`（并见 `:133`） — 投毒防御设计自测（准入、来源认证、隔离、监控、回滚）与 `src/content/handbook/apps/rag/production/security.md:243` 的 GraphRAG under Fire 生产安全段重叠；主题页 `structured.md:85` 又声明“权限、缓存、审计与投毒的生产治理属于生产化与治理”。建议本单元保留“为何图/摘要放大”的机制，防御清单压缩并链接到 `app.rag.production.security`，避免跨单元重复。
- 评价：模块度公式与小图手算、索引三块 token/成本、全局/局部/基础查询成本、路由期望成本、摊销/增量算例均逐项复算一致；局部/全局/基础查询与 LightRAG 的对比表清晰；无算术错误。

### app.rag.structured.tree 层级树与递归摘要

- [blocker] `src/content/handbook/apps/rag/structured/tree.md:232` — “traversal 顶层评估 32 个，选 3 个后各展开约 8 个孩子，约 $32+24=56$ 个，比 collapsed 少约 40 倍（2,282/56≈40.8）。路径正确概率约 $0.9^2=0.81$。” → 该树（`:229`）有 2,000 叶子、250 个第 1 层摘要、32 个顶层（第 2 层）摘要，按定义 `:37-39`“逐层取 top-k 沿子节点下降到叶子”，从顶层到叶子需要两次分支：评估 32 个顶层节点 → 选 3 个展开 $3\times8=24$ 个第 1 层摘要 → 再选 3 个展开 $3\times8=24$ 个叶子；共 $32+24+24=80$ 个待比较节点（而非 56，56 少算了叶子层）。对应比值 $2{,}282/80\approx28.5$ 倍，不是 40.8 倍；`0.9^2` 也恰对应两次分支，与只展开一次的 56 不一致。请改为 80 与约 28.5 倍（或明确说明 traversal 不下降到叶子，并相应改为一次分支概率 0.9）。
- [minor] `src/content/handbook/apps/rag/structured/tree.md:150-153` — 伪代码 `frontier ← 顶层节点` 后在 `for l = 0..H-1` 中直接 `cand ← frontier 的子节点`，即先展开所有顶层节点再取 top-k；对自测 Q2 的 32 个顶层节点会先评估 250 个第 1 层节点，而不是先对 32 个顶层节点取 top-3（与正文 `:99`“每层取 top-k”及主例 `:174` 的 70/71 次口径不一致）。建议在进入循环前先对顶层节点做 `TopK`，或规定顶层只有根节点。另 `:105` 的 $p^H$ 与 `:174` 从根/从第 2 层起算的 71/70 次对应了不同的分支数，需统一“起点/计分节点”的定义。
- [minor] `src/content/handbook/apps/rag/structured/tree.md:49` 与 `:99`、`:105` — 符号 $b$ 在符号表定义为“每元素字节数”（`:93` 使用 $b=4$ B），`:99` 又用 $b$ 表示“每个父节点的孩子数”（$b=10$）。建议分支数改用 $c$（与 `:45`“每簇子节点数上限”一致）或 $B_f$，避免同单元符号冲突。
- 评价：RAPTOR 构建节点/摘要 token/向量存储、压缩比、PPR 更新与手算表、自测 Q2/Q4 全部正确；对摘要失真、更新与 HippoRAG 图记忆的边界讨论扎实；问题集中在自测 Q3 与伪代码/符号一致性。

### app.rag.structured.rows 表格、数据库与结构化查询

- [major] `src/content/handbook/apps/rag/structured/rows.md:212-216` — 前沿部分仅引用 `rag-survey-2023`、`rag-survey-2024` 两篇通用 RAG 综述与 `neo4j-genai-docs`（产品文档），没有 2024 年及以后 Text-to-SQL/表格问答的一手来源；`:216` 却断言“上述方向在 2024–2026 的综述与产品文档中已被反复提及，但缺少统一基准与通用安全验收标准”。 → 通用 RAG 综述并不支撑表格/数据库 schema 链接、执行准确率与基准现状；“缺少统一基准”也需要限定与来源（公开领域已有 Spide/BIRD 等基准，至少应说明“缺少统一的执行/答案/安全综合验收口径”或补充经核验的 2024+ 一手来源）。`:213` 把“提示结构化源接入需要与文档证据统一的接口、评估和来源管理”归给 `rag-survey-2024`，属于过度归因。建议补充 2024+ Text-to-SQL/Table QA 来源（或改写为明确标注的工程经验/开放问题），并区分通用综述能支持的结论。
- [major] `src/content/handbook/apps/rag/structured/rows.md:105`、`:169`、`:195` — `:105` 写“块嵌套循环约 $O(\lvert R\rvert\lvert S\rvert/B_{\mathrm{blk}})$（I/O 口径）”，`:169` 由此算出 $10^{12}/100=10^{10}$“次块比较”。 → 若块嵌套循环两侧都按 $B_{\mathrm{blk}}=100$ 行分块读取，标准 I/O 上界约为 $b_R b_S+b_R\approx \lvert R\rvert\lvert S\rvert/B_{\mathrm{blk}}^2\approx10^8$（而非 $10^{10}$）；$10^{10}$ 只对应“外层分块、内层逐行/单侧分块”的特定假设。且元组比较次数仍是 $\lvert R\rvert\lvert S\rvert$，称“次块比较”混淆了块 I/O 数与比较数。结论“远大于哈希”不受影响，但数量级差 100 倍。建议明确块/页大小与单侧分块假设，或统一用 $b_R,b_S$ 公式，并将 `:169` 改称“块 I/O 次数”（并给对应假设下的数值）。
- [minor] `src/content/handbook/apps/rag/structured/rows.md:177` — “若只看总行数 6 行 ×‘平均每单 50 元’的直觉，也会得到 300 的错误巧合” → 6 是明细行数，300/6=50 是“平均每明细行 50 元”，不是每单；每单平均为 300/3=100 元。建议改“平均每明细行 50 元”。
- [nit] `src/content/handbook/apps/rag/structured/rows.md:143` 与 `:105` — 伪代码“最大重试 R=2”与连接成本中的 `|R|`（表行数）复用字母 `R`，建议重试上限改为 $R_{\rm retry}$。
- 评价：schema token 预算、Recall@5 门限、嵌套循环/哈希连接算例、扇出重复（560 vs 300）、行检索 vs SQL 上下文、自测 Q2–Q4 均复算正确；机制讲得清楚，主要短板是前沿证据与 BNLJ 成本口径。

## 3. 主题页发现

- `src/content/handbook/apps/rag/arch.md`
  - [minor] `:14` — “把检索监督写进模型参数” → 在修复 finetune 后建议精确为“把检索监督写进检索器或生成器参数（REPLUG 训练检索器，RAFT 训练生成器）”，否则会与 REPLUG“冻结 LM、训练检索器”的表述混淆。
  - 正面：五单元分工表、边界表、SVG（`viewBox`/`title`/`desc`/`figcaption` 纯文本）与学习路线完整；链接了全部 5 个单元、`story:app.rag`、先修/相关主题与岗位路径；前沿按同行评议/预印本/综述分类，未发现摘要拼接或导航缺失。信息一致。
- `src/content/handbook/apps/rag/structured.md`
  - [minor] `:77` — “2023 与 2024 年的 RAG 综述（Gao 等、Huang 与 Huang）把检索增强生成扩展到多源” → 这两篇是一般 RAG 综述，对结构化数据问答/Text-to-SQL 的具体覆盖有限，建议改为“提供了检索增强的通用框架”，避免让读者以为其直接覆盖表格/数据库问答。
  - [minor] `:85` — 边界声明“权限、缓存、审计与投毒的生产治理属于生产化与治理”，与 `graphrag.md:133,239` 的投毒防御设计有重叠；建议在 GraphRAG 单元保留机制、把防御清单交叉链接到 `app.rag.production.security`（详见 §2 graphrag）。
  - 正面：四单元分工与边界表、SVG 图示、技术演进、学习路线与检查题、前沿证据类型说明齐全；全部单元、`story:app.rag`、`topic:app.rag.arch`、岗位路径链接可解析，无 H1/公式标题/占位语。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| app.rag.arch.naive | 无 | 无 | 与 dense/index/advanced/grounded/agentic 边界清晰；无 agt.* 冲突 |
| app.rag.arch.advanced | 无 | 无 | 与 hybrid/rerank/context/grounded 边界清晰；无 agt.* 冲突 |
| app.rag.arch.modular | 无 | 无 | 与 Agentic 的“设计者编排 vs 模型自主规划”边界清晰；无 agt.* 冲突 |
| app.rag.arch.adaptive | 无 | 无 | 与 Agentic、grounded、eval、production 边界清晰 |
| app.rag.arch.finetune | 无（但 keypoint 1 的内容与 REPLUG 论文冲突，需同步数据/简报） | 无 | 与 core.posttrain.sft / peft 边界清晰；`apps.json` keypoint 1 与 `briefs/app.rag.arch.md:69,71` 仍写错误设定 |
| app.rag.structured.kg | 无 | 无 | 与 graphrag/tree/rows 边界清晰；`agt.*` 无知识图谱/结构化查询单元，未发现职责冲突 |
| app.rag.structured.graphrag | 无 | 无 | 与 kg/tree/rows 边界清晰；与 `app.rag.production.security` 的投毒防御略重叠（minor） |
| app.rag.structured.tree | 无 | 无 | 与 kg/graphrag/rows 边界清晰；HippoRAG 图记忆与 `agt.found.memory`（Agent 记忆）概念相邻但未越界，可加软关联 |
| app.rag.structured.rows | 无 | 无（九要素齐全；前沿证据薄弱） | 与 production/injection/multimodal 边界清晰；`agt.*` 无表格/数据库问答职责；2024+ 领域一手来源不足（major） |

补充：
- 9 个单元均覆盖各自所有 keypoints；每个单元均有问题动机/学习目标、先修直觉、定义与符号表、推导机制、伪代码与复杂度、手算示例、对比表、≥3 条反例/误区、前沿、自测答案、参考资料与覆盖/边界。形式上的“认知要素”无缺失。
- 每个单元均有至少 1 条 2024+ 来源，但 `rows` 的 2024+ 来源为通用 RAG 综述与产品文档，实质支撑前沿不足（见 §2）。
- 跨域引用 `core.posttrain.sft`、`core.posttrain.peft`、`app.rag.eval`、`app.prompt.context`、`app.prompt.injection` 等均存在且分工合理；未发现与 `agt.*`（Agent 记忆、工具检索、工作流图）发生内容越界或错误归责。`tree` 的 HippoRAG 图记忆与 `agt.found.memory` 可互链但当前无冲突。

## 5. 门禁输出

- `node scripts/check-apps-topic.mjs app.rag.arch`
  - 6 个文件（主题页 + 5 单元），字符数（body）：主题 6,988/2,492 汉字；naive 14,785/6,177；advanced 14,238/7,421；modular 12,494/7,093；adaptive 13,822/7,390；finetune 16,308/8,253。
  - `problems: []`，`count: 0`（exit 0）。
- `node scripts/check-apps-topic.mjs app.rag.structured`
  - 5 个文件（主题页 + 4 单元），字符数（body）：主题 7,793/3,042 汉字；kg 11,660/5,643；graphrag 15,231/7,589；tree 14,204/6,824；rows 15,314/7,491。
  - `problems: []`，`count: 0`（exit 0）。
- 门禁覆盖：无 H1、标题无公式、无占位语、figcaption 无 Markdown/math、表格内公式无裸 `|`、内部 `topic:/unit:/branch:/source:/story:/path:` 链接全部可解析、来源 ID 全部存在；所有单元均有证据类型标注。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/apps/rag/arch/finetune.md:15`（连带 `:37,89,259,281,307,314`） — REPLUG 被误写为“把检索器视为黑盒/冻结检索器、用 LM 似然微调模型”，与 arXiv 2301.12652v4 的“冻结黑盒 LM、用 LM 似然监督训练检索器”相反，并与本单元 `:61`/`:291` 自相矛盾。 → 统一改为“语言模型为冻结黑盒，检索器可调；LSR 用 LM 似然训练检索器”；将“训练模型/最大化 $\log p_\theta$”标为白盒扩展而非 LSR 等价变体。同时修正 `apps.json` 的 `app.rag.arch.finetune` keypoint 1 与 `docs/apps-theory/briefs/app.rag.arch.md:69,71`，否则数据/简报仍会误导后续写作。
2. [blocker] `src/content/handbook/apps/rag/structured/kg.md:80` — `0.95^3≈0.857` 与 `:166` 的“ρ=η=0.95 → 0.9025³≈0.735”冲突。 → 改为 `0.9025^3≈0.735`（或明确区分“单跳总保留率 0.95”与“ρ、η 都为 0.95”）。
3. [blocker] `src/content/handbook/apps/rag/structured/tree.md:232` — 自测 Q3 traversal 56 个节点/40.8 倍少算叶子层；按 `:229` 树结构与 `:37-39` 定义应为 80 个与约 28.5 倍，且与同句 `0.9^2` 两次分支不一致。 → 改为 80 / 28.5；并修正 `tree.md:150-153` 伪代码“顶层节点先展开全部子节点再 top-k”的问题（先对顶层取 top-k 或明确顶层为单根），统一 `:105`/`:174` 的起点与 $p^H$ 分支计数。
4. [major] `src/content/handbook/apps/rag/structured/rows.md:212-216` — 前沿/证据缺少 2024+ Text-to-SQL/表格问答一手来源，且“缺少统一基准”等判断无来源支撑；`:213` 对 `rag-survey-2024` 过度归因。 → 补充经核验的 2024+ 领域来源，或改写为明确标注的工程开放问题，并删除/限定无依据的领域判断。
5. [major] `src/content/handbook/apps/rag/structured/rows.md:105,169,195` — 块嵌套循环成本公式与 $10^{10}$“次块比较”在标准双侧分块下可能高估 100 倍（应为约 $10^8$ 块 I/O；元组比较仍是 $10^{12}$）。 → 明确页/块大小与单侧/双侧分块假设，用 $b_R b_S+b_R$ 或说明口径；把“次块比较”改为“块 I/O 次数”。
6. [minor] `src/content/handbook/apps/rag/structured/rows.md:177` — “平均每单 50 元”应为“平均每明细行 50 元”；`:143` 的重试 `R` 与 `|R|` 撞名，建议改 `R_retry`。
7. [minor] `src/content/handbook/apps/rag/structured/graphrag.md:133`（及 `kg.md:195`、`structured.md:101-103`） — 补充 GraphRAG under Fire 的安全悖论：既有 RAG 投毒在 GraphRAG 下效果更低，但共享关系带来新的多查询/全局攻击面；`graphrag.md:239` 的防御清单与 `production/security.md:243` 重叠，建议交叉引用而不是重复。
8. [minor] `src/content/handbook/apps/rag/arch/modular.md:165,155,98` — 分层抽样“各抽 100 条，合计 4,800”的口径；280 token 是查询-块对而非单块；去重 `D` 定义为多计次数。
9. [minor] `src/content/handbook/apps/rag/arch/adaptive.md:160,94` — 多步门槛的“30% 的复杂查询”与算式假设（复杂查询占全部 30%）不一致；Adaptive-RAG 标签构造表述可更精确。
10. [minor] `src/content/handbook/apps/rag/arch/naive.md:15,93,95,253,269`（及 `:154,168` nit） — 三段误差开场未含 `P_chunk`；检索器更新后并非必然重建索引；对 2023 综述 Naive RAG 的“冻结检索器”归纳过宽；伪代码闭区间与未定义 `P`。
11. [minor] `src/content/handbook/apps/rag/arch/advanced.md:13` — “top-20 只有 3–5 条相关”未给来源/假设，建议标注为示例假设。
12. [minor] `src/content/handbook/apps/rag/arch/finetune.md:314`（及 `:73` 数据 keypoint） — “知识固化进参数”对 RAFT/REPLUG 过宽，改为“行为/格式在参数或检索器，事实留在索引”；`:80` 温度 `T` 与 `6NT` 符号冲突。
13. [minor] `src/content/handbook/apps/rag/structured/tree.md:49,99,105` — 符号 `b` 同时表示每元素字节数与分支因子，建议分支数用 `c` 或 $B_f$。
14. [minor] `src/content/handbook/apps/rag/arch.md:14`、`src/content/handbook/apps/rag/structured.md:77,85` — 主题页措辞与边界微调（见 §3）。

## 7. 亮点与总体判断

可保留的优质内容：
- `naive` 的 RAG-Sequence/Token 条件生成公式、token 预算闭式解、三段误差无重叠分解，以及 FiD 二次项比值推导完整且复算自洽；
- `advanced` 的多查询并集边际收益、重排 token/候选上界、压缩净节省与 `r_c P'_gen` 盈亏条件、顺序位置利用率算例都写得清楚，且强调联合评估而非组件堆叠；
- `adaptive` 的混淆矩阵期望准确率/成本公式与 α/β 灵敏度、路由器盈亏平衡手算，是同类单元中较完整的量化分析；
- `finetune` 的 RAG vs SFT TCO 盈亏平衡、更新次数反转与 2×2 归因控制实验设计有工程价值（但 REPLUG 设定必须先修正）；
- `graphrag` 的模块度推导与小图手算、索引三块 token 账本、全局/局部/基础查询成本、摊销/增量与路由成本算例全部正确，是结构化主题的高质量核心；
- `tree` 的 RAPTOR 节点/摘要/存储推导、PPR 更新与手算表、HippoRAG 图记忆对比扎实；
- `rows` 的 schema 预算、连接/哈希成本、扇出重复与行检索/SQL 对比、审计元数据与自测题可操作性强；
- 两个主题页的导航、单元边界表、SVG 图示、学习路线与前沿分类完整；全部 9 个单元覆盖 keypoints，格式门禁均通过。

总体判断：**内容基础好、可学习性与工程判据较强，建议修复 3 个 blocker 与 2 个 major 后验收通过。** 残余风险：预印本（REPLUG、RAFT、RAG vs Fine-tuning、LightRAG、HippoRAG 2、GraphRAG under Fire 等）的部分机制/攻击结论仍依赖其特定配置；`rows` 缺少表格/Text-to-SQL 一手 2024+ 来源，需主代理决定补充来源或降级相关断言；`GraphRAG`/`LightRAG`/`HippoRAG 2` 的全文实验细节本轮未逐篇复现，需按来源再次核对。

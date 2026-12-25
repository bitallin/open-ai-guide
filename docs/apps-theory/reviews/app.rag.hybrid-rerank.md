# app.rag.hybrid 与 app.rag.rerank 独立复核报告

- 复核日期：2026-12-25
- 复核范围：`app.rag.hybrid`（主题页 + 4 个单元）与 `app.rag.rerank`（主题页 + 4 个单元），共 10 个文件。以下文件路径均相对仓库根 `/data/nlp/ligen/open-ai-guide`。
- 复核方法：完整通读 10 个文件；读取 `src/data/knowledge/domains/apps.json` 对应主题/单元 keypoints 与 sources，逐条核对 `src/data/knowledge/sources.json` 元数据；运行 `node scripts/check-apps-topic.mjs app.rag.hybrid` 与 `app.rag.rerank`；用 node/python 独立复算 BM25、归一化融合、RRF、HyDE 几何与成本、nDCG/LambdaRank、FLOPs/延迟、窗口数/费用、候选深度与阈值算例。离线环境未能稳定访问 arXiv API/Cohere 官方页（仅 `2506.05176` 返回空结果页），论文实验细节与官方文档措辞以 `sources.json` 元数据为准，无法外部核验的内容已标注「需主代理复核」。
- 统计（`theory-report` 口径，去 frontmatter）：单元页 8 个，非空白字符约 81,743，汉字约 37,696；连同 2 个主题页共 10 个文件，非空白字符约 93,909，汉字约 42,165。

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| app.rag.hybrid | 主题页 | Pass with fixes | 图注操作顺序与 SVG/desc 顺序不一致；长度超过目标上限（均 minor） |
| app.rag.hybrid | `app.rag.hybrid.lexical-dense` | Fail（含 blocker） | 正文定义 min-max 归一化，手算表/文字却按 `除以最大值` 计算，数值与公式冲突（blocker）；余弦分布范围表述缺依据（minor） |
| app.rag.hybrid | `app.rag.hybrid.query` | Pass with fixes | 「候选并集规模」16/24/29 缺 k/重叠假设且不可复算（major）；伪代码复杂度与单次改写模型矛盾（minor） |
| app.rag.hybrid | `app.rag.hybrid.hyde` | Fail（含 blocker） | 成本公式含 `Σ_j C_enc`，但 m=3/5 的延迟表只计一次编码与一次 ANN，9.15/15.15 s 与公式冲突（blocker） |
| app.rag.hybrid | `app.rag.hybrid.fusion` | Pass with fixes | 示例三漏述稠密路第 2 名票源（minor）；「严格递减」措辞错误（minor）；与 lexical-dense 重复 min-max 公式及 BM25 at Scale 表述（minor） |
| app.rag.rerank | 主题页 | Pass | 未发现需修复问题 |
| app.rag.rerank | `app.rag.rerank.cross` | Pass | 未发现需修复问题 |
| app.rag.rerank | `app.rag.rerank.ltr` | Fail（含 blocker） | `λ_ij` 定义为负号，但表格/算例/伪代码按正的上推量计算与更新，梯度方向前后矛盾（blocker）；IPS 中 `y_i` 口径需说明（minor） |
| app.rag.rerank | `app.rag.rerank.llm` | Pass with fixes | 将「轻量稳定 vs 高成本灵活生成」两条路线归因给 Cohere 文档，归因略超文档职责范围（minor，需复核） |
| app.rag.rerank | `app.rag.rerank.pipeline` | Fail（含 blocker） | 自测 4 端到端召回写 0.49，按正文公式应为 0.47（blocker）；「留 50% 余量约 344，故 100–500 可容纳」自相矛盾（major）；σ 未定义、正文自链接（minor） |

## 2. 逐单元发现

### `app.rag.hybrid.lexical-dense` 稀疏与稠密的互补

- [blocker] `src/content/handbook/apps/rag/hybrid/lexical-dense.md:88-92,162-170` — 原文先定义 min-max 归一化：`\tilde{s}_r(d)=\frac{s_r(d)-\min_{d'\in C_r}s_r(d')}{\max_{d'\in C_r}s_r(d')-\min_{d'\in C_r}s_r(d')}`，但手算表头写「最大归一化和」，正文写「BM25 除以 3.315、余弦除以 0.94 后等权相加，D1 = 1+0.872=1.872，D3 = 0.205+1=1.205」，并给出 D2=0.585、D4=0.298。复算：按最大值归一化确实得到 D1=1+0.82/0.94=1.8723、D3=0.679/3.315+1=1.2048、D2=0.55/0.94=0.5851、D4=0.28/0.94=0.2979，D1/D3≈1.554；但按正文公式的 min-max 应为 D1=1+0.8182=1.8182、D3=1.2048、D2=0.4091、D4=0，D1/D3≈1.509，二者不一致。此外同段「若某路只有两个候选，第二名会被压成 0」只在 min-max 下成立，在最大归一化下第二名为正数（除非原始分为 0）。→ 需统一口径：要么把公式改为明确的最大值归一化 `s_r/\max s_r` 并把「第二名压成 0」改为关于 min-max 的独立说明，要么按 min-max 重算表、`1.55` 倍差值和后续自测表述。
- [minor] `src/content/handbook/apps/rag/hybrid/lexical-dense.md:86` — 「相关文档常集中在 0.5–0.95」是把嵌入模型的余弦区间写成经验规律，未见来源且随模型/领域/归一化变化。→ 改为「本算例的合成余弦取 0.28–0.94」或补充限定与来源。

其余算例复核正确：IDF(df=1)=1.20397、IDF(df=2)=0.69315、D1=3.3152、D3=0.6785、β/α 阈值 21.97、RRF 0.03252/0.01587/0.01563 与加权 0.04892/0.04865 均一致；SPLADE 公式与 postings 代价说明到位。

### `app.rag.hybrid.query` 查询理解、改写与扩展

- [major] `src/content/handbook/apps/rag/hybrid/query.md:142-150` — 表前写「计算得」，但「候选并集规模」列 10/16/24/29 没有任何可复算前提：全文未给出每路 top-$k$（10 暗示 $k=10$ 但未声明）、各路重叠率、去重规则或新增唯一候选数，恢复/丢失条数（6/2、9/2、10/2）与并集增量 16/(24)/(29) 之间也无对应关系。读者无法按正文复算这列；它也不是由 `(m+1)k` 推导出的上界。→ 补充假设（如每路 top-10、每 m 新增独立候选数）并重算，或删除该列/改为区间上界。
- [minor] `src/content/handbook/apps/rag/hybrid/query.md:126` — 伪代码复杂度 `O(m·T_rewrite + 并行检索的最慢路 + Σ_q k)` 与摘要的单次调用成本模型 `C_tok=C_in+m C_out`/`L_rw=C_in/v_pre+m C_out/v_dec`（`query.md:61-68`）、伪代码 `LLM.rewrite(qc, H, m=m_max, keep=constraints)`（`query.md:119`）以及正文「改写一次生成 m 条」不一致；若一次调用生成 m 条，应为 `O(T_rewrite + max_q T_ret(q) + Σ_q k)`；若拆成 m 次独立调用，则成本与延迟模型需改。→ 统一模型与复杂度式。

其余计算复核正确：m=1/3/5 的 Recall 0.66/0.69/0.70、token 410/530/650、改写延迟 1.00/2.50/4.00 s、并行总延迟 1.15/2.65/4.15 s；独立调用 3×(350+60)=1,230 为 2.32 倍；独立概率 0.84/0.936、重叠情形 0.72，均与文中一致；历史补全与澄清边界清晰。

### `app.rag.hybrid.hyde` HyDE 与假设文档嵌入

- [blocker] `src/content/handbook/apps/rag/hybrid/hyde.md:50,138-147,193` — 成本公式为 `C_{\mathrm{HyDE}}^{(m)}\approx C_{\mathrm{ret}}+\sum_{j=1}^{m}C_{\mathrm{gen}}+\sum_{j=1}^{m}C_{\mathrm{enc}}`，伪代码也对每个假设文档执行 `v_j ← E_d(ĝ_j)` 与 `I.search(v_j,k)`；但延迟表 m=3 写 `0.10+9.00+0.02+0.03=9.15`、m=5 写 `0.10+15.00+0.02+0.03=15.15`，只计一次编码 0.02 s 与一次 ANN 0.03 s。按公式（m 次编码、单次检索）应为 m=3: `0.10+9.00+3×0.02+0.03=9.19` s、m=5: `15.23` s；若按伪代码 m 次 ANN 检索则为 9.25/15.35 s。自测 4（`hyde.md:193`）也重复了 9.15 s。m=1 的 3.15 s 不受影响；主结论「m 线性增成本」不变，但公式与算例数字必须一致。→ 明确批处理编码/单次检索的假设并删掉 `Σ C_enc` 与循环语义，或按 m 次编码（及检索）重算表、正文与自测。
- 说明：`hyde.md:50` 的 `C_ret` 也与伪代码 m 次检索不一致，建议一并统一为 m 次 ANN 或说明采用向量平均后单次检索。

几何与 token 算例复核正确：直接/高质量/错误假设的余弦与排序（D2>D1>D3>D4；D1>D2>D3>D4；D3>D2>D1>D4）均与余弦值一致；预填 0.10 s、decode m=1/3/5 为 3.00/9.00/15.00 s、每 1,000 查询 token 300k/660k/1.02M 无误；偏差—方差与「假设文档不进入证据」边界清楚。

### `app.rag.hybrid.fusion` 多路召回与 RRF

- [minor] `src/content/handbook/apps/rag/hybrid/fusion.md:172-175` — 示例三写「若每路取 top-5，D 获得 SPLADE 第 3 与 BM25 第 4 的票，RRF 0.04763 排第三」。按前表，D 还在稠密路排第 2（`fusion.md:150-154`），`0.04763=1/64+1/62+1/63` 实际包含稠密第 2 的票；原文漏述该票源，虽数值正确。→ 补为「稠密第 2、SPLADE 第 3 与 BM25 第 4 的票」。
- [minor] `src/content/handbook/apps/rag/hybrid/fusion.md:87` — 「对任意不改变名次的严格递减分数变换不敏感」措辞有数学歧义：严格递减变换会反转名次，不能同时「不改变名次」。→ 改为「对任意保持排序的严格单调递增分数变换不敏感」或「对任意不改变名次的分数变换不敏感」。
- [minor] `src/content/handbook/apps/rag/hybrid/fusion.md:48-51,120` 与 `src/content/handbook/apps/rag/hybrid/lexical-dense.md:88-92,116` — 两单元逐字重复了同一段 min-max 公式（119 字符的 TeX 片段）和同一句「BM25 at Scale（预印本，2026）在 28 档语料规模上比较…」；两页边界都声称分数尺度/互补归 lexical-dense。→ fusion 可改为引用 lexical-dense 的归一化定义（仅列公式编号/简述其候选集依赖），并改写重复的来源句，降低跨单元 shingle 重叠。

其余数值复核正确：RRF k=0/10/60 的 6 个文档分数与排序、两组权重（BM25 0.5/2）的 0.05607/0.05648/0.05594 与 0.06479/0.06428/0.06325、k=0 与 k=10 的头部翻转、top-2/top-5 的 Recall@3=2/3 与 3/3、3.09 GB 存储账本、85/180/165/260 ms 延迟，全部一致。

### `app.rag.rerank.cross` 交叉编码器与精细打分

未发现需修复问题。实质评价：FLOPs 推导完整，`2P_enc m + 4L n_h m^2 d_h` 手算 192 token 为 32.64+1.359=34.0 GFLOP、352 token 为 59.84+4.568=64.41 GFLOP（约 1.89 倍），100 候选延迟 10.9/36.3 ms、1,000 候选 109/363 ms 与 `Nmax≈220`（长文档 116）均与公式一致；双塔 5.48 GFLOP、153,600 FLOP、约 620 倍对比正确；截断公式 `L_d^max=L_max-L_q-c`、Platt 校准及 +0.3 平移例（精确率 1→0.5）正确；来源类型与年份和 `sources.json` 完全一致，边界清楚。

### `app.rag.rerank.ltr` 学习排序：点式、配对与列表目标

- [blocker] `src/content/handbook/apps/rag/rerank/ltr.md:95-98,105-108,118-121,172-177` — 配对梯度定义为 `\lambda_{ij}=-\lvert\Delta_{ij}\rvert/(1+e^{s_i-s_j})`（`ltr.md:95`）。对 `y_i>y_j` 且 `s_i-s_j=-0.20` 的 A>B，得 `λ_AB=-0.1118`，于是 `λ_i` 合计为 `λ_A=-0.1526`、`λ_B=+0.0661`、`λ_C=+0.0865`。但表格用正的 `w_ij=|λ_ij|`（`ltr.md:166-170`），算例按 `A 得 0.1118+0.0408=0.1526`、`s_A=0.70+η·0.1526`（`ltr.md:172-178`）更新——这是 `s←s−ηλ` 的方向；而伪代码写「以 `λ_i` 为伪残差拟合回归树 `h_t`」「叶子 `γ=Σλ_i/Σh_i`」「`F←F+η·h_t`」（`ltr.md:118-121`），若按定义 `λ_i` 为负，该更新会把高标签低分文档的分数继续压低，方向相反。→ 统一符号约定：若保留表格/算例/伪代码（上推为正、`F←F+η·h_t`），应将 `ltr.md:95` 改为 `λ_ij=+\lvert\Delta_{ij}\rvert/(1+e^{s_i-s_j})` 并称其为上推权重/负梯度；若保留负号公式，则伪代码应拟合 `−λ_i` 或改为 `F←F−η·h_t`。同时说明表格 `w_ij` 与 `λ_ij` 的符号关系。
- [minor] `src/content/handbook/apps/rag/rerank/ltr.md:29,145-151` — 点击模型公式中 `y_i` 沿用第 29 行的「相关等级」，而 IPS 式 `1/n Σ C_i/ρ_{r_i} ℓ(fθ(x_i),y_i)` 同时含点击 `C_i` 与 `y_i`；若 `y_i` 是真实分级，未点击/不相关样本权重与目标 estimand 需要说明（按 `P(C_i=1)=ρP(R_i=1)`，`E[C_i/ρ]=P(R_i=1)` 只对相关项加权），若 `y_i` 是观测点击标签则应显式改记为 `c_i` 并与分级标签区分。→ 补一句估计目标与符号约定。
- [nit] `src/content/handbook/apps/rag/rerank/ltr.md:252-253` — 参考列表最后一条与 `## 覆盖检查与边界` 之间缺空行，建议补空行以保 Markdown/MDX 渲染兼容。

其余算例复核正确：DCG=2.8928、IDCG=3.6309、NDCG=0.7967；三对 `|Δ|` 与权重 0.1118/0.0408/0.0457、A/B/C 梯度 0.1526/−0.0661/−0.0865、η=2 更新后排序 `[A,B,C]` 与 NDCG=1 均正确；点击 IPS 0.5→0.875 正确；三类目标对比与冷启动、位置偏置边界充分。

### `app.rag.rerank.llm` LLM 重排与列表式提示

- [minor] `src/content/handbook/apps/rag/rerank/llm.md:194` — 「工业侧 Rerank overview（官方文档，2025）以交叉编码器服务为主，提示“轻量稳定”与“高成本灵活生成”是两条并行路线」把路线对比归因给 Cohere 文档；该官方页主要说明重排 API/交叉编码器服务，是否提出这两条并行路线无法离线核验，属作者归纳而非文档结论。→ 改为「本文归纳」或删除「提示」归因，并标注需主代理复核文档原文。

其余窗口、费用、解析与聚合算例复核正确：`T=1+⌈(N-w)/s⌉` 对 N=20/50/100/200 得 1/4/9/19；单窗口 `I_w=1,790`、`O_w=60` token，费用 0.00627/0.02508/0.05643/0.11913 正确；`0.97^9≈0.760`、`[1−0.03^2]^9≈0.992`、期望调用 9.27 正确；Borda A=4/B=5/C=3 与 Kendall `τ=-0.333` 正确；自测 2 的 5 窗口、0.03135、0.8587/0.9955 正确；Rank-R1 目标明确标注为概括/示例，并保留预印本证据边界。

### `app.rag.rerank.pipeline` 多阶段检索与重排管线

- [blocker] `src/content/handbook/apps/rag/rerank/pipeline.md:207-208` — 自测 4 写「首阶段 Recall@100=0.90，重排 top-10 条件保留率仅 0.55，端到端证据召回约 0.49」。按本单元定义及同题答案后文使用的 `σ=0.95`，应为 `0.90×0.55×0.95=0.47025≈0.47`（答案后文 `0.9×0.9×0.95≈0.77` 也隐含 σ=0.95）；只有取 σ≈0.99 才会得 0.49（`0.9×0.55×0.99≈0.490`）。→ 将题干/答案改为约 0.47，或明确给出该小问的 σ 值并与全文一致。
- [major] `src/content/handbook/apps/rag/rerank/pipeline.md:143` — 原文「250 ms 预算下理论 `N_max≈688`，留 50% 余量约 344，故 100–500 可容纳，1000 不够」。344 < 500；按表 N=500 需 181.6 ms，已超过 250 ms 的一半 125 ms，因此在 50% 余量下 500 不可容纳（仅在用满 250 ms、不留余量时 500 才可容纳）。→ 改为「100、200 可容纳（≤344），500 仅在用满 250 ms 时可容纳」，或调整预算/余量表述与表行。
- [minor] `src/content/handbook/apps/rag/rerank/pipeline.md:147-153` — 表列使用 `ρ`、`σ` 并写 `R_e2e=R_1×0.94×0.96`，但符号表和正文只定义 `ρ_j`（条件保留），未定义 `σ`（自测 2 才出现「阈值选择保留率 0.95」）。→ 在符号表补 `σ` 为阈值/证据选择的条件保留率并说明 `0.96` 的假设来源。
- [minor] `src/content/handbook/apps/rag/rerank/pipeline.md:61` — 单元正文里出现指向自身的链接 `[多阶段管线](unit:app.rag.rerank.pipeline)`（「的常见误区正是…」），应为「本单元的常见误区」或指向页内锚点；自链接不增加导航信息。

其余算例复核正确：1,500 ms 预算分解、100/500/1,000 候选 36.3/181.6/363 ms、1,400 ms 预算求重排 200 ms 与 `Nmax≈550`、召回链 0.776/0.821/0.848 及 0.045/0.027 增益、0.8256/0.8302、LLM 替换重排 2,050 ms、8 候选阈值表（0.80: 2/2, 1.00, 0.50, 240 token；0.60: 4/3, 0.75, 0.75, 480 token）及 τ=0.45 的 720 token 均正确；自测 2/3 正确。

## 3. 主题页发现

### `app.rag.hybrid` 主题页

- [minor] `src/content/handbook/apps/rag/hybrid.md:38,52-57` — SVG 与 `<desc>` 的节点顺序为「输入 → 1 稀疏 + 稠密 → 2 查询理解 → 3 HyDE → 4 多路 + RRF」，但 `<figcaption>` 写「查询经理解与改写、稀疏/稠密互补召回、HyDE 补充假设向量、多路 RRF 融合…」，图注把「理解与改写」放在「稀疏/稠密召回」之前，与 SVG/desc 顺序相反；按真实管线，查询理解通常也先于召回。→ 要么按管线顺序调整 SVG（查询理解在前、稀疏/稠密在后），要么在图注/desc 中明确「按单元学习顺序 1→4」并与 SVG 一致。
- [minor/观察，非阻断] `src/content/handbook/apps/rag/hybrid.md` 非空白字符 7,602，超过 content-brief 给主题页的目标上限 6,000（下限 2,500 达标）；内容均为实质综合，无明显空话。可选择性压缩「研究前沿」与检查方式重复表述，不必阻断。

其余检查通过：四个单元全部内链；知识树、演进主线、先修/关联/岗位路线、学习路线与成果、前沿开放问题、阅读顺序/检查方式齐全；SVG 的 `role="img"`、`<title>`、`<desc>`、marker id 合法；图注纯文本；来源类型标注与 `sources.json` 一致。

### `app.rag.rerank` 主题页

未发现需修复问题。实质评价：模块问题、四条学习目标、四单元分工表、演进主线、先修/岗位、学习路线与成果、2024–2026 前沿与开放问题、阅读顺序/检查方式完整；SVG 顺序与单元 1→4 一致且标题/描述/图注纯文本合法；长度 4,564 非空白字符、1,547 汉字在目标区间内；全部单元页内链与来源标注（含 2024–2025 来源）与数据一致。

数据层备注：`src/data/knowledge/domains/apps.json` 中全部 25 个主题的 `status` 仍为 `pending`（仅 1 个为 `practice`），与正文 frontmatter 的 `status: published` 不一致；属全局同步项，请主代理统一确认，不单独归责于本两主题。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| `app.rag.hybrid.lexical-dense` | 无（5/5 要点实质覆盖：互补机制、BEIR/零样本、SPLADE 扩展与 postings、尺度/RRF、Fusion Tax 条件） | 无（动机/定义/推导/伪代码/手算/对比/反例/前沿/自测/来源/覆盖检查齐备） | 边界清晰；与 `hybrid.fusion` 重复 min-max 公式与 BM25 at Scale 句（minor）；归一化口径与算例冲突（blocker） |
| `app.rag.hybrid.query` | 无（指代补全、改写/扩展、Rewrite-Retrieve-Read、多查询成本、RaFe/DMQR 与漂移均覆盖） | 无；手算表「候选并集规模」列缺前提（major） | 与 `hyde` 分工明确（HyDE 机制归第 3 单元）；与 `ir`/`dense`/`agentic` 边界清楚 |
| `app.rag.hybrid.hyde` | 无（幻觉向量假设、零样本条件、质量/偏移、组合成本、改写/重排对比均覆盖） | 无；成本公式与延迟表不一致（blocker） | 与 `query`/`fusion`/`rerank` 边界清楚；无越界内容 |
| `app.rag.hybrid.fusion` | 无（RRF/wRRF、k/权重/深度、去重/provenance、索引延迟成本、Fusion Tax 均覆盖） | 无；示例三票源说明漏项（minor） | 与 `lexical-dense` 重复归一化公式与来源句（minor）；与 `rerank`/`production` 边界清晰 |
| `app.rag.rerank.cross` | 无（联编码交互、线性代价/top100→10、BERT/MonoT5、校准、多语言/指令均实质覆盖） | 无 | 与 `ltr`/`llm`/`pipeline` 分工明确；与 `dense`/`ann` 边界正确 |
| `app.rag.rerank.ltr` | 无（RankNet/LambdaRank/LambdaMART、点击/行为/LLM 弱监督、特征/位置偏差/冷启动、演进均覆盖） | 无；λ 符号与伪代码方向冲突（blocker）；IPS 符号口径（minor） | 与 `cross`/`llm`/`pipeline` 边界清楚；跨域引用 `ir`/`eval` 合理 |
| `app.rag.rerank.llm` | 无（RankGPT 滑窗、位置偏置/长度、成本路由、理由/不确定性记录、Rank-R1 均覆盖） | 无；官方文档归因略超范围（minor，需复核） | 与 `cross`/`ltr`/`pipeline` 边界清楚；缓存/权限归 production 正确 |
| `app.rag.rerank.pipeline` | 无（召回上限/重排精度、阈值与 token 证据选择、延迟分解/并行蒸馏缓存、逐阶段监控、预算分配均覆盖） | 无；σ 未定义、自链接（minor） | 与 `cross`/`ltr`/`llm`/`production`/`eval` 边界清楚；主要数值矛盾见 blocker/major |

补充：8 个单元均有至少 1 条 2024+ 来源且在正文实质讨论；22 个被引 `source:` ID 全部存在，`year/venue/type/note` 与 `sources.json` 逐条一致，未发现年份/会议/预印本误标；各单元均含 3+ 条真正破坏假设的反例/误区、4–5 道带答案要点的自测。

## 5. 门禁输出

运行 `node scripts/check-apps-topic.mjs app.rag.hybrid`：

- `count`: **0**，`problems`: **[]**
- 文件：`hybrid` 主题页 chars 7602/cjk 2922；`lexical-dense` 11761/5547；`query` 11263/5928；`hyde` 11185/6083；`fusion` 11647/5207（`formulas`、`tables`、`codeBlocks`、`sourceLinks`、`internalLinks` 均达到单元门禁，无缺节/未解析链接/原始竖线公式/占位语/H1）。

运行 `node scripts/check-apps-topic.mjs app.rag.rerank`：

- `count`: **0**，`problems`: **[]**
- 文件：`rerank` 主题页 chars 4564/cjk 1547；`cross` 8922/3499；`ltr` 9061/3533；`llm` 9004/4210；`pipeline` 8900/3689（结构门禁同样全部通过）。

另运行 `node scripts/apps-audit.mjs`：全局 `issues=3` 均为 `app.product.delivery` 的缺文件/证据标记，与本复核范围无关；本范围未报告长度/链接/结构类问题。离线环境下未执行外部 URL 内容抓取。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/apps/rag/hybrid/lexical-dense.md:88-92,162-170` — min-max 公式与手算表的「最大归一化和」数值、比值及「第二名压成 0」说明不一致 — 统一归一化定义并按所选定义重算 D1/D3/D2/D4、1.55 倍差值与相关自测。
2. [blocker] `src/content/handbook/apps/rag/hybrid/hyde.md:50,138-147,193` — 成本公式含 `Σ_j C_enc` 但 m=3/5 延迟表只计一次 0.02 s 编码（及一次 ANN 检索）→ 9.15/15.15 s 应为 9.19/15.23 s（伪代码 m 次检索则 9.25/15.35 s）— 统一批处理/逐样本假设并改表、正文与自测 4。
3. [blocker] `src/content/handbook/apps/rag/rerank/ltr.md:95-98,105-108,118-121,172-177` — `λ_ij` 带负号，但算例与伪代码按正上推量更新，符号/方向矛盾 — 去负号定义为正上推权重（或把更新改为 `F←F−η·h_t`/拟合 `−λ`），统一 `w_ij`、`λ_i`、`γ` 与伪代码。
4. [blocker] `src/content/handbook/apps/rag/rerank/pipeline.md:207-208` — 自测 4 端到端证据召回 0.49 与 `0.90×0.55×0.95=0.470` 不一致（且答案后文按 0.95 算）— 改为约 0.47 或补充该题 σ=0.99 的前提并保持一致。
5. [major] `src/content/handbook/apps/rag/hybrid/query.md:142-150` — 「候选并集规模」10/16/24/29 无 k/重叠/去重假设、不可复算 — 补假设并重算或删除该列。
6. [major] `src/content/handbook/apps/rag/rerank/pipeline.md:143` — 「留 50% 余量约 344，故 100–500 可容纳」自相矛盾（500>344，500 候选需 181.6 ms > 125 ms）— 改为 100/200 在余量内、500 需用满 250 ms 或调整表述。
7. [minor] 其余按文件小修：`query.md:126` 复杂度式；`fusion.md:87` 严格递减措辞、`fusion.md:172-175` D 票源、与 `lexical-dense.md` 重复公式/来源句；`ltr.md:145-151` IPS 符号口径、`ltr.md:252-253` 空行；`pipeline.md:147-153` 补定义 σ、`pipeline.md:61` 去自链接；`llm.md:194` Cohere 归因（需主代理复核原文）；`hybrid.md:38,52-57` 图注/SVG 顺序；`lexical-dense.md:86` 余弦区间表述。

## 7. 亮点与总体判断

优质可保留部分：`lexical-dense` 把 BM25 与余弦量纲差异转化为可复算的 β/α≈21.97 翻转阈值，并用原始和/归一化/RRF 三法对照，教学价值高（仅归一化口径需统一）；`fusion` 对 RRF 的 k=0/10/60、权重与候选深度做了完整可复算表，3.09 GB 存储账本和 165/260 ms 延迟示例扎实；`cross` 的 FLOPs 分解、延迟下界、`Nmax` 与双塔对比全部可复算且推导完整；`hyde` 的二维几何排序直觉清楚、偏差—方差与「假设文档仅作向量」的边界准确；`ltr` 的 nDCG 与配对梯度算例（除符号约定外）数值正确，点击/位置偏差、冷启动与特征治理论述具体；`pipeline` 阈值表、召回链与逐阶段诊断表可执行性强；`llm` 窗口数、token 费用、解析重试与 Kendall/Borda 聚合算例正确，Rank-R1 证据边界克制。所有 22 个来源元数据与 `sources.json` 一致，2024+ 来源（RaFe、DMQR-RAG、Revisiting HyDE、Fusion Tax、BM25 at Scale、Qwen3 Embedding、Rank-R1、Rerank Survey、BRIGHT、eRAG 等）均被实质讨论而非挂链接，未发现模板化空话或跨单元大段复制正文（除 fusion/lexical-dense 的归一化公式与一句来源重复）。

总体判断：内容质量高、机制与算例密度足，但 4 个 blocker（归一化定义/算例冲突、HyDE 成本表与公式冲突、LTR λ 符号/更新方向矛盾、pipeline 自测召回数算错）和 2 个 major（query 并集规模无前提、pipeline 余量/候选数矛盾）必须先修复再验收；修完上述项后建议通过。残余风险：2026 预印本与 Cohere 官方文档的具体结论受离线环境限制未独立外部核验，需主代理按 `sources.json` 核验日期/版本抽查；`apps.json` 全局 `status: pending` 与正文 `published` 的同步请一并确认。

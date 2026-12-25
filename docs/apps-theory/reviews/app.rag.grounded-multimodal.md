# 证据核验、引用与幻觉 / 多模态与长文档 RAG 独立复核报告

- 复核日期：2026-12-25
- 复核范围：`app.rag.grounded`（4 个单元）与 `app.rag.multimodal`（4 个单元），共 2 个主题页 + 8 个单元页；对照方向调研笔记 `docs/apps-theory/research/app.rag.md`。
- 复核方法：完整 Read 全部 10 个页面；运行 `node scripts/check-apps-topic.mjs app.rag.grounded` 与 `node scripts/check-apps-topic.mjs app.rag.multimodal`；用 Python/Node 复算全部关键手算示例；读取 `apps.json` 中两个主题的 `keypoints`/`sources` 以及 `sources.json` 中被引用的来源元数据，并用 arXiv API/abs 页面抽查关键来源（CiteGuard、RULER、NoLiMa、FActScore、RAGTruth、ALCE、WebGPT、ColPali、Docling、LongRAG 等）。未修改任何正文、数据或脚本。
- 统计：主题页 2 个、单元页 8 个；非空白字符约 124,916（其中单元页约 113,022）；汉字约 59,630（其中单元页约 55,310）。

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| `app.rag.grounded` | 主题页 `app.rag.grounded` | Pass with fixes | 主题页整体结构与导航完整；`RARR` 无来源记录（随 verify 单元修复） |
| `app.rag.grounded` | `citation` | Pass with fixes | 1 个 blocker：自测 2 的 `CPrec` 算术错误；另有 3 个 minor |
| `app.rag.grounded` | `verify` | Pass with fixes | 1 个 major：核心方法 `RARR` 无 `source:` 记录；其余算例复算一致 |
| `app.rag.grounded` | `conflict` | Pass with fixes | 1 个 major：伪代码在低分与并列分支的检查顺序违反正文拒答规则 |
| `app.rag.grounded` | `halluc` | Pass | 未发现需修复问题；FActScore/RAGTruth 数字与算例均核对一致 |
| `app.rag.multimodal` | 主题页 `app.rag.multimodal` | Pass with fixes | 1 个 major：RULER/NoLiMa 被误标为预印本；1 个 minor：Nougat 能力表述过宽 |
| `app.rag.multimodal` | `parsing` | Pass with fixes | 1 个 minor：自测双侧失配 7.8% 与正文 7.7% 不一致；其余算例一致 |
| `app.rag.multimodal` | `visual` | Pass with fixes | 1 个 blocker：MaxSim 时间单位（s/ms、ms/µs）与瓶颈结论错误，读字节 MiB 单位也错 |
| `app.rag.multimodal` | `longdoc` | Pass with fixes | 1 个 blocker：位置分箱表与总体准确率/证据覆盖率互相矛盾；1 个 major：RULER/NoLiMa 来源类型错；1 个 minor |
| `app.rag.multimodal` | `ragpipe` | Pass with fixes | 1 个 major：候选冲突队列漏计真实冲突，审核负荷算术口径不一致 |

总体判断：两个主题的内容骨架、覆盖面、公式体系和教学结构均较强，但存在 **3 个 blocker、4 个 major**。建议逐项修订后验收（Pass with fixes），不建议原样通过。

## 2. 逐单元发现

### `app.rag.grounded.citation` 引用生成与句级归因

- [blocker] `src/content/handbook/apps/rag/grounded/citation.md:242` — 自测 2 答案原文：“两条都不满足‘去掉后剩余仍支持’，故均不计为 irrelevant，$\mathrm{CPrec}$ 仍为 5/6；引用数变 7，$\mathrm{StrictP}=4/7\approx57.1\%$，$\mathrm{CRec}$ 仍为 4/6”。问题：题设把 $s_4$ 的引用由 $\{B\}$ 改为 $\{B,D\}$ 后，总引用数 $|C|$ 已从 6 变为 7；$B,D$ 均不满足 irrelevant 条件，唯一 irrelevant 仍是 $s_3$ 的 $A$，故 $\mathrm{CPrec}=1-\frac{1}{7}=\frac{6}{7}\approx85.7\%$，不是 $5/6$。建议改为 `CPrec=6/7≈85.7%`；`StrictP=4/7`、`CRec=4/6` 保留即可。这是自测答案中的明确算术矛盾。
- [minor] `src/content/handbook/apps/rag/grounded/citation.md:202` — 表项“先答后补引用（PostCite 类）”没有 `source:` 链接，`sources.json` 中也无对应记录；arXiv 与 Crossref 检索均未见名为 PostCite 的方法。建议改为描述性名称（如“先答后补引用 / 事后归因”），或补充真实来源后再保留专名。
- [minor] `src/content/handbook/apps/rag/grounded/citation.md:212` — 指标表将 `CPrec` 回答的问题写成“多少引用既无用又多余？”。按第 106 行的定义，`CPrec` 是 $1-\frac{1}{|C|}\sum\operatorname{Irr}$，高值表示“不是既无用又多余的比例”；该表述把指标方向说反。建议改为“多少引用不是既无用又多余（即未被判为 irrelevant）”，或另列 `1-CPrec`。
- [minor] `src/content/handbook/apps/rag/grounded/citation.md:60-74` — 伪代码第 10 行仅在“通过”分支“累计 Cov, CRec, CPrec counts”，未累计 `Valid` 与 `ClaimSup`；且 `Cov_cit` 按定义只检查 $C_i\neq\varnothing$，不应只在支持分支计数。若该伪代码只作流程示意，应注明指标另按公式计算；若承担指标累计，应把结构校验、存在性、支持判定拆开计数。

核对亮点：示例一五项指标（83.3%、66.7%、83.3%、66.7%、63.6%）与示例二时间（205/15/6 s，34 倍与 10.5 倍）、token 成本（160/240/660 token，0.0024/0.0036/0.0099 美元，基础 0.0075 美元，2.3 倍）、人工复核时间价值（3.42/0.10 美元）均复算一致；示例三的 78%/70%/22% 一致；WebGPT 的 56%/69%、ALCE 的约 50% 引用不完整支持、CiteGuard 68.1%/69.2%/10 个百分点均与来源摘要/页面一致。

### `app.rag.grounded.verify` 事实验证与一致性检查

- [major] `src/content/handbook/apps/rag/grounded/verify.md:65-77`（另见 `:37`、`:225`、`:236`；主题页 `src/content/handbook/apps/rag/grounded.md:60`）— RARR 是本单元三条核验路线之一，正文给出定义、修订公式与失效边界，且 `apps.json` 的 keypoint 明确要求“RARR 通过检索与修订使模型输出更可归因”；但全单元与主题页均没有 `source:` 链接，`sources.json` 中也不存在 RARR 来源记录，参考文献列表（`verify.md:266-270`）没有它。可核对信息：RARR 为 Gao et al., “RARR: Researching and Revising What Language Models Say, Using Language Models”, ACL 2023, arXiv:2210.08726；正文的英文展开“Retrofit Attribution using Research and Revision”正确。建议新增 `rarr-2023` 来源记录（或确认现有来源库中的对应 ID），在 `verify.md` 的 RARR 小节、对比表、参考资料与 `grounded.md:60` 补 `source:` 链接；同时把主题页“RARR 与检索回退 CRAG 预印本 2024”的年份归属改清楚（RARR 为 ACL 2023）。

核对亮点：CoVe 的 15,900/1,860 token、0.0756/0.0063/0.0693 美元、12 倍、$f^+$/$f^-$ 示例 0.78、$P'_{err}=0.06$、$V^*=0.495$、弱校验器 0.22；CRAG 混淆矩阵 90%/72%、回退精确率 76.7%、召回率 92%、成本 0.85 对 0.60（+41.7%）；停止轮次表 0.37/0.29/0.32 美元与最优轮数 2；自测 2 的 0.105/0.52/$V^*=0.414$ 均复算一致。

### `app.rag.grounded.conflict` 冲突、时效与拒答

- [major] `src/content/handbook/apps/rag/grounded/conflict.md:88-91` — 伪代码顺序存在逻辑缺陷：第 5 行“若 $5$ 无矛盾证据：return answer(...)”在检查 $S_1<\theta$ 之前直接回答；第 7 行“if $S_1-S_2<\delta$: return present_both”也在第 8 行 $S_1<\theta$ 之前。反例：$E_{\mathrm{app}}$ 非空、无矛盾证据，$S_1=0.30$、$\theta=0.50$，按第 5 行仍会回答低分证据；若有矛盾且 $S_1=0.30$、$S_2=0.28$、$\delta=0.05$，按第 7 行返回 `present_both` 而非拒答。两者都违反第 78 行“所有候选低于 $\theta$ 或缺少关键字段时拒答”的规则。建议先检查最低证据门槛（$S_1<\theta$ 或关键字段缺失/无支持证据）拒答，再判断无冲突回答、冲突时并列或采信；并明确 $Sup$ 为空时的动作。
- 其余核对：示例一 E1=0.960、E6=0.840、E5=0.435、E3=0.365、E4=0.860、E7=0.900，差值 0.120/0.060 与 $\delta=0.05/0.10$ 的决策、历史查询 E2=0.960 均正确；示例二/三和自测 3 的多数投票错误率（0.104/0.05792/0.028/0.00856/0.02661）以及拒答阈值与成本（1.36/3.56、62%、3.16）均一致。

### `app.rag.grounded.halluc` 幻觉分解与原子事实评估

- 未发现需修复问题。
- 亮点：FActScore 的 58%、自动估计器误差 <2%、6,500 条生成与约 2.6 万美元人工成本均与论文摘要一致；RAGTruth 的近 18,000 条响应、四类术语（Evident/Subtle Conflict、Evident/Subtle Introduction of Baseless Information）与 ACL 2024 标注一致；示例一至五的 0%/66.7%/80%、0.701/0.746/0.61、SE 0.0458/0.0229、案例级 F1 82.8%/跨度级 72.2%、κ=0.318、自测题的 77.8%/88.9%/74.3% 等均复算一致。

### `app.rag.multimodal.parsing` 版面、表格与图像解析

- [minor] `src/content/handbook/apps/rag/multimodal/parsing.md:262` — 自测 2 答案把双侧 OCR 失配写成 $1-0.995^{16}\approx7.8\%$；精确值为 $7.707\%$，正文第 194 行写“约 7.7%”，两处不一致。建议改为 7.7%。
- 核对亮点：示例一 38,420 token、结构敏感 19.0%、页眉页脚 2.9%；示例二 360/180/120 token 的 8.3%/16.7%/33.3%；示例三 0.995^6、0.995^120、0.985^6、0.985^120、$1-(0.995)^8$ 的 3.9%、$1-(0.995)^{16}$ 的 7.7%；示例四 13,800 s/3.83 h、3,450 s/57.5 min、60,000 s/16.7 h、17.4 GB/39.0 GB（300 DPI 结果约 39.15 GB 的四舍五入）与 1,024 patch、$3.07\times10^7$ 视觉 token 均复算一致。

### `app.rag.multimodal.visual` 视觉检索与页面嵌入

- [blocker] `src/content/handbook/apps/rag/multimodal/visual.md:106`（并见 `:190-193`、`:195`、`:243`、`:269`）— 原文：“按演示口径 100 TFLOP/s 估算约 2.62 s……计算明显成为主导”；以及“C=10……计算约 52.4 MFLOP（约 0.52 ms）”。复算：
  - $262.1\ \mathrm{GFLOP}/100\ \mathrm{TFLOP/s}=2.62\ \mathrm{ms}$，不是 2.62 s；表格第 193 行本身写 2.62 ms，正文 106/243/269 却写 2.62 s，相互矛盾。
  - $52.4\ \mathrm{MFLOP}/100\ \mathrm{TFLOP/s}=0.524\ \mu\mathrm{s}$，不是 0.52 ms；表格第 190 行的 0.52 µs 才是正确值。
  - 全扫读取 13.11 GB、按 2 TB/s 为 6.55 ms，大于 2.62 ms 的计算下界，因此在给定假设下是**读取带宽主导，而非“计算明显成为主导”**；第 195 行“算力下界 2.62 ms 在演示口径下更大”同样把大小关系说反。请统一改为表格的 2.62 ms/0.52 µs，并根据“读取 6.55 ms > 计算 2.62 ms”重写瓶颈结论与“必须候选裁剪”的理由。
  - 同段/表格的读取字节列还有单位错误：按 256 KiB/页，10/100/1,000 页应为 2.5/25/250 MiB（或十进制的 2.62/26.2/262.1 MB），不是 2.56/25.6/256 MiB；第 193 行 13.11 GB 本身是十进制 GB（约 12.21 GiB），与列头的 MiB 混用。第 106 行“读取约 2.56 MiB”也需改为 2.5 MiB 或统一为 MB。
- 核对亮点：存储部分全部正确：$N_p=1{,}024$、$M_{\mathrm{page}}=262{,}144$ B $=256$ KiB、5 万页 13.11 GB（12.21 GiB）、单向量 768 维 FP16 76.8 MB、4 个文本块 307.2 MB、170.7 倍与 42.7 倍、896 分辨率 52.43 GB、INT8 6.55 GB；MaxSim 单页 5.24 MFLOP 与 224/448/896 的 patch/分辨率表也正确。

### `app.rag.multimodal.longdoc` 长文档检索与分层聚合

- [blocker] `src/content/handbook/apps/rag/multimodal/longdoc.md:217-238`（自测 4 见 `:294-295`）— 示例先说 100 题、$R_{\mathrm{evi}}=88\%$、$U=72\%$，由此 $\mathrm{Acc}=0.88\times0.72=63.4\%$（100 题约 63.4 题正确、88 题有证据）；但位置分箱表（第 231-236 行）用“题数 33/34/33、合计 100、正确数 69、准确率 69.0%”做位置分箱，既与 63.4% 的正确率矛盾，也把 12 道无证据题纳入了“证据位置”分箱。按 88 道有证据题分箱时，题数与正确数都应重新按 88/约 63.4 设计（或明确标注该表是另一组独立示例并给出其自身 $R_{\mathrm{evi}}$、$U$）；同时更新第 238 行“损失约四分之一”以及自测 4 的数值。当前表格的 $\Delta_{\mathrm{pos}}=25.9$ 个百分点虽由 78.8−52.9 算对，但基于与总体不一致的样本。
- [major] `src/content/handbook/apps/rag/multimodal/longdoc.md:131`、`:276`、`:307` 以及 `src/content/handbook/apps/rag/multimodal.md:98` — 正文把 RULER 与 NoLiMa 标为“2024 年预印本”“2025 年预印本”“预印本（2024–2025）”。`sources.json` 明确为：`ruler-2024` 的 venue 是 **COLM 2024**、note 为“同行评议（COLM 2024）”；`nolima-2025` 的 venue 是 **ICML 2025**、note 为“同行评议（ICML 2025）”；arXiv 页面 comments 也分别写“COLM 2024”和“Accepted at ICML 2025”。请全部改为同行评议会议标注（并同步主题页第 98 行）；同类错误也出现在相邻 `app.prompt.context.position`/`rag-vs-long`，建议全局统一。
- [minor] `src/content/handbook/apps/rag/multimodal/longdoc.md:88`、`:302` — LongRAG 写作“预印本”，但 arXiv:2406.15319 页面 Comments 为“Technical Report”。两者均非同行评议，但若按规范区分“预印本/技术报告”，建议改为技术报告并同步 `sources.json` 的 note。
- 核对亮点：示例一 250/25 单元、5.5k/43.5k/70k 位置、第 2/11/18 单元、42.2%/72.9%/85.7%；示例二 200 叶块、20/4/1 节点、25 次摘要、104,800 输入+5,000 输出=109,800、集中更新 12,600（11.5%）；示例三的 63.4%/24.6%/12.0% 与 78.8%/52.9%/75.8% 的 $\Delta_{\mathrm{pos}}$ 本身均复算一致（除上述表格与总体口径矛盾）。

### `app.rag.multimodal.ragpipe` 多模态融合与生成

- [major] `src/content/handbook/apps/rag/multimodal/ragpipe.md:230` — “审核侧按 10,000 份报告计约 11,920 个候选冲突；若每份平均 2% 的核对项是真实冲突（40×2%=0.8 个/报告），在检测敏感度 90% 的假设下可检出 0.8×0.9=0.72 个/报告……若审核员每分钟处理 40 个候选冲突，11,920 个约需 298 分钟（约 5.0 小时）”。问题：11,920 是“真实一致时 40×2.98%×10,000”的**误报**数，不含被检出的真实冲突；若 2% 真实冲突假设同时成立，10,000 份还有约 7,200 个真阳性候选（0.72×10,000），总候选约 19,120 个（若按 98% 一致项的误报率算约 18,880 个），审核时长约 472–478 分钟（约 7.9–8.0 小时），不是 298 分钟。建议明确“11,920 仅是误报队列”并分开报告误报/真阳性，或加上真阳性后重算审核负荷。
- 核对亮点：示例一 840/2,598/1,744/1,830 token 与 3.09/2.08/2.18 倍；示例二固定开销 225/285 ms、prefill 168/348.8 ms、总延迟 793/1,033.8 ms 及 30.4%/8.6%/3.8%；示例三 $\delta=1.62\%$、$p_{\mathrm{ff}}=2.98\%$、$1.19$ 个/报告；示例四 9,040 token/额外正确回答、$\Delta T=45.2$ token/查询、4,520 token/100 查询、全文本 −30.1%、有误路由 +3.8%、全混合 +45.1%、4×25%=1 个/100；引用指标 80%/80%/64% 均复算一致。

## 3. 主题页发现

### `app.rag.grounded` 主题页（`src/content/handbook/apps/rag/grounded.md`）

- 结构完整：具备模块问题与学习目标、四单元知识树与分工表、技术演进主线、先修/关联/岗位路线、学习路线与成果、前沿与开放问题、单元阅读顺序与检查方式；四个单元均已链接，边界与相邻主题（`app.rag.arch`、`app.rag.eval`、`app.prompt.reasoning`、`ev.eval.generation`、`ev.safe.alignment`）交代清楚。
- 图示检查：内联 SVG XML 合法（可被 XML 解析器解析），含 `role="img"`、`<title>`、`<desc>`、`aria-labelledby`，`<figcaption>` 为纯文本且与“评估回流”的路径一致。
- 问题：第 60 行在演进主线中把 `RARR` 与 `CoVe`、`CRAG` 并列介绍，但 `RARR` 无 `source:` 链接且 `sources.json` 无记录；同时该句容易让读者把 RARR 归入“预印本 2024”。随 `verify` 单元的 major 一并修复（补 `rarr-2023` 链接并写 ACL 2023）。
- 其余内容核对：WebGPT 56%/69%、ALCE 约 50%、RAGTruth 近 18,000、RAGChecker claim 级、CiteGuard 68.1%/69.2% 等均与来源一致；主题页未做单元正文的整段复制。

### `app.rag.multimodal` 主题页（`src/content/handbook/apps/rag/multimodal.md`）

- 结构完整：具备问题动机、四单元知识树、演进主线、先修/关联/岗位、学习路线、前沿、阅读与检查方式；四个单元均链接；边界指向 `app.rag.index`、`app.rag.structured`、`app.prompt.context`、`app.rag.grounded`、`core.mm.vlm`，分工基本清楚。
- 图示：SVG XML 合法，含 `role="img"`、`title`、`desc`，`figcaption` 纯文本，箭头与四单元顺序一致。
- [major，随 longdoc] `src/content/handbook/apps/rag/multimodal.md:98` — “RULER 与 NoLiMa（预印本，2024/2025）”把两篇同行评议论文写成预印本；应分别为 RULER（COLM 2024）、NoLiMa（ICML 2025）。
- [minor] `src/content/handbook/apps/rag/multimodal.md:78` — 主题页称解析路线“Docling 式模块化版面/表格管线与 Nougat 式端到端学术页面模型，保留表格行列、公式与阅读顺序并输出结构化 JSON/Markdown”。其中 Nougat 实际上面向学术页面输出带 LaTeX 的 Markdown，不保证表格行列与单元格锚点，也不以结构化 JSON 为主；细节单元 `parsing.md:223,242` 也明确写了缺单元格坐标/锚点。建议把主题页句子改写为“Docling 侧保留版面/表格结构与 JSON/Markdown；Nougat 侧输出带 LaTeX 的 Markdown，但表格结构与单元格锚点有限”。
- 其余来源：ColPali/VisRAG（ICLR 2025）、Nougat（ICLR 2024）、Docling（技术报告 2024）、RAPTOR（ICLR 2024）、LongRAG（2024 预印本）、Lost in the Middle（TACL 2024）、MM-RAG Survey（2025 预印本综述）与 `sources.json` 一致；`RAG or Long-Context`（EMNLP 2024）与 `In Defense of RAG`（2024 预印本）标注一致。

### 来源元数据抽查摘要

- 已核对一致的条目：`CiteGuard`（arXiv:2510.17853v4 摘要 68.1% vs 人类 69.2%、较基线 +10 个百分点；Comments 标注 ACL 2026 Main Conference）；`FActScore`（ChatGPT 58%、自动估计器 <2%、6,500 条生成/约 $26K）；`RAGTruth`（近 18,000 条响应，ACL 2024）；`ALCE`（EMNLP 2023，ELI5 约 50% 不完整支持）；`WebGPT`（56%/69%）；`ColPali`/`VisRAG`（ICLR 2025）；`Nougat`（ICLR 2024）；`Docling`（Docling Technical Report，2024）；`RAGChecker`（NeurIPS 2024，8 个 RAG 系统）。
- 明确不一致的条目：`ruler-2024`（COLM 2024 同行评议）与 `nolima-2025`（ICML 2025 同行评议）被正文标成预印本；`rarr-2023` 缺失来源记录；`LongRAG` 的 arXiv Comments 为 Technical Report 而正文/源记录写预印本（minor）。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| `app.rag.grounded.citation` | 无 | 无 | 与 `verify` 的后验校验/校验器误差有轻度概念重叠；`citation` 有 3 个 minor |
| `app.rag.grounded.verify` | 无（RARR 有机制但无来源） | 来源覆盖：RARR 缺 source 记录 | RARR major；与 `citation`/`halluc` 的校验器误差模型重复，建议明确“引用支持度校验/核验回路/评测误差”各自口径 |
| `app.rag.grounded.conflict` | 无 | 无 | 伪代码兜底顺序 major；与 `verify` 的拒答/校验边界清楚 |
| `app.rag.grounded.halluc` | 无 | 无 | 与 `verify` 的 α/β 与 f/f 误差模型有交叉；引用均存在 |
| `app.rag.multimodal.parsing` | 无 | 无 | 与 `app.rag.index.parsing` 在 Docling/Nougat、表头切块、OCR 概率算例上存在概念重叠；边界声明已写，建议保留页面图像/视觉 token 等专有部分，通用推导引用 `index.parsing` |
| `app.rag.multimodal.visual` | 无 | 无 | 与 `core.mm.vlm`/`app.rag.dense.colbert` 边界清楚；无来源缺失 |
| `app.rag.multimodal.longdoc` | 无 | 无 | 与 `app.prompt.context.position`/`rag-vs-long` 在位置偏置与 RAG vs 长上下文对照上概念重叠；边界声明已有；RULER/NoLiMa 来源类型 major |
| `app.rag.multimodal.ragpipe` | 无 | 无 | 与 `app.prompt.basics.multimodal` 的视觉 token 输入口径需区分：本文 14 px ColPali patch/1,024 token 与 API 28/32 px patch 不是同一口径，边界链接已有，建议首段显式注明 |

`apps.json` 的 40 条单元 keypoints 均能在正文找到实质性机制、算例或边界说明，未发现整条 keypoint 未覆盖；未发现模板化空话堆砌或整段跨单元复制。三组边界重叠属于轻度范围重复，不是事实冲突，建议通过明确的“本文只负责……”一句进一步收紧。

## 5. 门禁输出

```text
$ node scripts/check-apps-topic.mjs app.rag.grounded
{
  "topic": "app.rag.grounded",
  "count": 0,
  "problems": [],
  "files": [
    { "uid": "app.rag.grounded.citation", "chars": 11380, "cjk": 4770, "formulas": 139, "tables": 35, "codeBlocks": 1, "sourceLinks": 10, "internalLinks": 13, "problems": [] },
    { "uid": "app.rag.grounded.conflict", "chars": 13453, "cjk": 6516, "formulas": 160, "tables": 47, "codeBlocks": 1, "sourceLinks": 6, "internalLinks": 17, "problems": [] },
    { "uid": "app.rag.grounded.halluc", "chars": 14492, "cjk": 6969, "formulas": 149, "tables": 35, "codeBlocks": 1, "sourceLinks": 11, "internalLinks": 17, "problems": [] },
    { "uid": "app.rag.grounded.verify", "chars": 11619, "cjk": 5456, "formulas": 123, "tables": 26, "codeBlocks": 1, "sourceLinks": 9, "internalLinks": 16, "problems": [] },
    { "uid": "app.rag.grounded", "chars": 5345, "cjk": 2039, "formulas": 1, "tables": 6, "codeBlocks": 0, "sourceLinks": 13, "internalLinks": 26, "problems": [] }
  ]
}

$ node scripts/check-apps-topic.mjs app.rag.multimodal
{
  "topic": "app.rag.multimodal",
  "count": 0,
  "problems": [],
  "files": [
    { "uid": "app.rag.multimodal.longdoc", "chars": 15268, "cjk": 7743, "formulas": 163, "tables": 49, "codeBlocks": 1, "sourceLinks": 26, "internalLinks": 24, "problems": [] },
    { "uid": "app.rag.multimodal.parsing", "chars": 14361, "cjk": 8281, "formulas": 76, "tables": 35, "codeBlocks": 1, "sourceLinks": 7, "internalLinks": 20, "problems": [] },
    { "uid": "app.rag.multimodal.ragpipe", "chars": 18456, "cjk": 9010, "formulas": 131, "tables": 46, "codeBlocks": 1, "sourceLinks": 22, "internalLinks": 23, "problems": [] },
    { "uid": "app.rag.multimodal.visual", "chars": 13993, "cjk": 6565, "formulas": 100, "tables": 45, "codeBlocks": 1, "sourceLinks": 19, "internalLinks": 17, "problems": [] },
    { "uid": "app.rag.multimodal", "chars": 6549, "cjk": 2281, "formulas": 1, "tables": 6, "codeBlocks": 0, "sourceLinks": 18, "internalLinks": 28, "problems": [] }
  ]
}
```

两个主题的门禁均为 `count: 0`、`problems: []`（含 frontmatter、H1、标题公式、占位语、表格裸竖线、figcaption、内部链接与来源链接解析）；SVG 另经 XML 解析检查通过。门禁不覆盖算术、来源元数据与内容逻辑，因此上述 blocker/major 仍需主代理修复。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/apps/rag/multimodal/visual.md:106,190-193,195,243,269` — MaxSim 时间单位与瓶颈结论错误（2.62 s 应为 2.62 ms，0.52 ms 应为 0.524 µs；读取 6.55 ms > 计算 2.62 ms，故“计算明显成为主导”与“算力下界更大”均反了）；同时把 10/100/1,000 页读取字节从 2.56/25.6/256 MiB 改为 2.5/25/250 MiB（或统一十进制 MB），并统一 13.11 GB 与 MiB/GiB 的列口径。
2. [blocker] `src/content/handbook/apps/rag/multimodal/longdoc.md:217-238,294-295` — 证据覆盖率/总体准确率（88%、72%、63.4%）与位置分箱表（100 题、69 正确、69.0%）互相矛盾，且把无证据题纳入位置分箱；请按 88 道有证据题重算分箱表（或明确标注独立示例并给出自身 R_evi/U），并同步自测 4。
3. [blocker] `src/content/handbook/apps/rag/grounded/citation.md:242` — 自测 2 的 `CPrec` 应为 `6/7≈85.7%`（引用数变 7，唯一 irrelevant 仍为 s3 的 A），不是 `5/6`。
4. [major] `src/content/handbook/apps/rag/grounded/conflict.md:88-91` — 伪代码先返回 answer/present_both、后检查 `S1<θ`，违反第 78 行规则；应先检查最低分数/缺少关键字段/无支持证据并拒答，再做无冲突回答与并列决策。
5. [major] `src/content/handbook/apps/rag/grounded/verify.md:65-77,225,236` 与 `src/content/handbook/apps/rag/grounded.md:60` — RARR 无 `source:` 链接且 `sources.json` 无记录；新增 `rarr-2023`（Gao et al., ACL 2023, arXiv:2210.08726）并补全引用，同时修正主题页“RARR … 2024”的时间暗示。
6. [major] `src/content/handbook/apps/rag/multimodal/longdoc.md:131,276,307` 与 `src/content/handbook/apps/rag/multimodal.md:98` — RULER 应为 COLM 2024 同行评议，NoLiMa 应为 ICML 2025 同行评议，不能写作预印本；同步检查相邻 `app.prompt.context` 页面同类标注。
7. [major] `src/content/handbook/apps/rag/multimodal/ragpipe.md:230` — 11,920 仅为真实一致时的误报队列；加入 2% 真实冲突/90% 敏感度假设后，总候选约 18,880–19,120 个，审核约 472–478 分钟（7.9–8.0 h），不是 298 分钟；请明确口径并重算。
8. [minor] `src/content/handbook/apps/rag/multimodal/parsing.md:262` — 双侧 OCR 失配改为 `7.7%`，与正文第 194 行一致。
9. [minor] `src/content/handbook/apps/rag/grounded/citation.md:202` — `PostCite 类` 无来源/无记录；改为描述性名称或补来源。
10. [minor] `src/content/handbook/apps/rag/grounded/citation.md:212` — `CPrec` 行问题“多少引用既无用又多余？”方向与指标相反，改为“不是既无用又多余的比例”或列 `1-CPrec`。
11. [minor] `src/content/handbook/apps/rag/grounded/citation.md:60-74` — 伪代码仅在支持分支累计 Cov 等，且未累计 Valid/ClaimSup；按定义拆分结构校验/存在性/支持计数，或注明只作流程示意。
12. [minor] `src/content/handbook/apps/rag/multimodal/longdoc.md:88,302` — LongRAG 的 arXiv Comments 为 Technical Report；若按规范区分，改为技术报告并同步 `sources.json`。
13. [minor] `src/content/handbook/apps/rag/multimodal.md:78` — “Docling 与 Nougat … 保留表格行列/结构化 JSON/Markdown”表述过宽；按 `parsing.md:223,242` 的边界改写。

边界建议（非阻断，建议一并处理）：`grounded` 的 citation/verify/halluc 三处校验器误差模型应明确各自口径并互相链接；`multimodal.parsing` 与 `app.rag.index.parsing` 的通用解析/表格/OCR 推导应避免重复；`longdoc` 与 `app.prompt.context.position`/`rag-vs-long` 的位置偏置与 RAG-LC 对照保持“本文只报告长文档聚合口径”；`visual`/`ragpipe` 应显式区分 14 px ColPali patch 与 `app.prompt.basics.multimodal` 中 28/32 px API 视觉 token 口径。

## 7. 亮点与总体判断

- **优点**：两个主题的数学骨架很扎实。`citation` 把引用存在、结构有效、引用召回/精度、严格支持和声明级支持区分清楚，长文档定位的时间/ token 权衡与 CiteGuard 口径限制写得准确；`verify` 的残余错误、期望收益、$V^*$ 与停止轮次、CRAG 混淆矩阵/回退成本完整；`conflict` 的适用性过滤、加权裁决、独立多数与拒答阈值均可手算；`halluc` 的 FActScore/RAGTruth/RAGChecker 对比、粒度/裁判误差/置信区间/κ 均与来源一致；`multimodal` 的页面存储、patch/视觉 token、MaxSim 成本、摘要树账本、延迟分解和路由成本模型都提供了可复算示例，且广泛标注了“合成假设/非厂商承诺”。
- **来源核验**：除上述错误外，正文论文数字与摘要核对良好（FActScore、RAGTruth、ALCE、WebGPT、CiteGuard、RAGChecker）；ColPali/VisRAG/Nougat/Docling 的会议/技术报告类型正确。主要来源问题集中在 RARR 缺记录、RULER/NoLiMa 类型误标，以及相邻主题的同类标注需全局统一。
- **整体判断**：两主题均可作为高质量候选内容，但 `visual` 的时间/单位/瓶颈错误、`longdoc` 的位置分箱表矛盾和 `citation` 的自测 CPrec 错误会直接误导学习者，必须先修；`conflict` 的伪代码、RARR 来源、RULER/NoLiMa 类型与 `ragpipe` 队列口径也应在验收前修订。未发现 keypoints 未覆盖、无来源支撑的核心论文数字、模板化空话或整段跨单元复制。
- **残余风险**：除了上述 blocker/major，citation/verify/halluc 的校验器误差模型和 longdoc/context 的位置与长上下文讨论存在轻度重复，建议以“谁负责定义、谁负责应用”的方式收束；多模态视觉 token 的 14 px 与 API 28/32 px 口径需明确区分，避免读者把 ColPali 的 1,024 token/页误当成通用 VLM 计费规则。

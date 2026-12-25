# agt.harness.research / agt.harness.realtime 独立复核报告

- 复核日期：2026-12-25
- 复核范围：主题 `agt.harness.research`（主题页 + 4 个单元）与 `agt.harness.realtime`（主题页 + 4 个单元），共 10 个文件：`src/content/handbook/agents/harness/research.md`、`research/{loop,browse,synthesis,eval}.md`、`realtime.md`、`realtime/{arch,duplex,tools,eval}.md`
- 复核方法：完整通读 + 自动门禁（`check-agents-topic.mjs` / `agents-audit.mjs`）+ 数值逐项复算（node/python3）+ 来源元数据核对（`sources.json`，并用 arXiv abs/HTML、OpenReview、OpenAlex、Crossref、SLP3 官网抽查关键论文与数字）
- 统计：单元页 8 个；非空白字符约 165,527；汉字约 85,520（research 5 文件 86,367 字符 / 43,637 汉字；realtime 5 文件 79,160 字符 / 41,883 汉字）

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| `agt.harness.research` | 主题页 | Pass with fixes | DeepResearch Bench / CiteGuard 证据类型标注过时；故事阶段名与 `rag-search` 路径说法不准确 |
| `agt.harness.research` | `agt.harness.research.loop` | Pass | 未发现数值/推导问题；仅伪代码 `continue` 分支有一处小建议 |
| `agt.harness.research` | `agt.harness.research.browse` | Pass with fixes | WebDancer 被误标为预印本（实为 NeurIPS 2025）；伪代码提前终止只跳出内层循环 |
| `agt.harness.research` | `agt.harness.research.synthesis` | Fail（修复后复核） | 引用召回率公式与算例矛盾（0.70 vs 0.75）；例一拆分数字错误（应为 6/4 而非 8/2）；DeepResearch Bench / CiteGuard 标注过时 |
| `agt.harness.research` | `agt.harness.research.eval` | Pass with fixes | 引用召回率被定义成与支持率相同（应 68/100=0.68）；BrowseComp 判分被写成精确匹配；DeepResearch Bench 标注过时；一处“13 条未引用”口径错误 |
| `agt.harness.realtime` | 主题页 | Pass with fixes | SVG 红色打断箭头与 `<desc>` 描述不完全一致；篇幅超目标、前沿句与单元重复；一处“证明”措辞过强 |
| `agt.harness.realtime` | `agt.harness.realtime.arch` | Fail（修复后复核） | 欠载时间算错（2 s 应为 8 s，重复 3 处）；VALL-E 标注过时；伪代码低置信分支缺 `continue`；章节编号引用不存在 |
| `agt.harness.realtime` | `agt.harness.realtime.duplex` | Pass with fixes | 对 λ 的解释与推导结果相反（“λ 大→等待越久”不成立）；章节编号引用不存在 |
| `agt.harness.realtime` | `agt.harness.realtime.tools` | Pass with fixes | τ-bench 被误标为预印本（实为 ICLR 2025）；伪代码 `retries` 未初始化/未自增；VALL-E 标注过时 |
| `agt.harness.realtime` | `agt.harness.realtime.eval` | Pass with fixes | τ-bench 被误标为预印本；伪代码 `T_stop` 被减反；槽位错误与 90% 任务成功率的对应关系口径不清 |

## 2. 逐单元发现

### agt.harness.research.loop 计划-搜索-阅读-综合循环

- 未发现需修复的数值、公式或来源问题。四个手算示例均已复算：$G=0.405$、$C_{\text{step}}=0.0225$ USD、$\Delta G^*=0.05625$（0.35×0.1+0.25×0.4+0.25×0.6+0.15×0.8=0.405；子问题 3 价值 0.05>0.0225、子问题 4 价值 0.018<0.0225）；几何衰减 $t^*=11$（$0.75^{10}=0.0563>0.05$，$0.75^{11}=0.0422$）与 $t^*=19$（$0.85^{18}=0.0536$，$0.85^{19}=0.0456$）、成本 0.2475/0.4275 USD、增幅 72.7%；三跳链 $0.8^3=0.512$、$0.96^3=0.8847$、期望尝试 1.2/1.25 次、3.6/3.75 次；30 步 token 账本 $1{,}950{,}000$ vs $210{,}000$、第 30 步 123,000 token、比值 9.3 倍，均与正文一致。
- [nit] `research/loop.md:189` — “`if delta_G_est < C_step / alpha: mark_saturated(s); continue`” 在 `continue` 前未执行伪代码第 17 行 `t <- t + 1`。只要 `mark_saturated` 确实把 `s` 移出后续 `rank_subquestions`，不会死循环，但建议显式说明该语义或在 `continue` 前递增 `t`/从 `gaps` 移除，避免读者误以为步数预算未计数。其余伪代码（输入输出、终止条件、复杂度、异常路径）清晰。
- 亮点：一步前瞻停止条件推导（$\alpha\mathbb{E}[\Delta G]>C_{\text{step}}$）、凹响应下的拉格朗日贪心论证、证据表外置不变量与 30 步账本结合得很好；六阶段表、停止策略表、工具组合表均能落到实现判据，不是空泛管理话术。

### agt.harness.research.browse 开放网络检索与证据收集

- [major] `research/browse.md:308,312,334` — 原文：“[WebDancer](source:webdancer-2025)（预印本，2025）……两者均为预印本”；“WebSailor 与 WebDancer 为预印本”；参考资料“WebDancer：预印本（2025）”。核对：OpenReview 记录显示 WebDancer 为 **NeurIPS 2025 poster**（venue `NeurIPS 2025 poster`，venueid `NeurIPS.cc/2025/Conference`），属于同行评议会议论文；`sources.json` 的 `webdancer-2025` 也仍写 `arXiv preprint` / 预印本。→ 建议正文三处改为“会议（NeurIPS 2025，同行评议）”，并更新 `sources.json` 的 `venue`/`note`（`year` 可保留 2025）。WebSailor 确为预印本（CoRR 2025，ICLR 2026 desk reject），无需改。
- [minor] `research/browse.md:19` — 伪代码 `for hit in hits:` 内的 `if all_supported(E, subfacts): break` 只跳出内层命中循环，外层 `for q in queries` 仍会继续发搜索请求，与第 171 行“终止性由……全部子事实覆盖……保证”不一致。→ 在命中循环后增加 `if all_supported(E, subfacts): break`（或用标志位跳出外层），避免覆盖完成后继续消耗预算。
- [nit] `research/browse.md:110` — 复述了 loop 单元示例三的同一组数字（每跳 0.8、三跳 0.512、每跳 2 次 0.885、查询数 3→3.6），且未标注“见循环单元示例三”；两处数值一致，无矛盾，但可改为引用 `unit:agt.harness.research.loop` 以减少重复。
- 其余六组手算全部复算通过：$1-0.95^{10}=0.4013$、$1-0.95^{20}=0.6415$、$1-0.95^{40}=0.8715$；$0.8\times0.7\times0.6=0.336$、$0.96\times0.91\times0.84=0.7338$；$c\le rl=2$、突发等待 4 s；$0.5\times0.2/(1-0.4)=0.1667$ s、有限 4 次 0.1624 s、期望尝试 1.25 次；$1-0.95^8=0.3366$、$1-0.6634^5=0.8715$；Jaccard 0.739/0.818、缓存 0.70 USD/28 MB；来源质量分 0.9263/0.2237；snippet 增量价值 0.26 USD、增量成本 0.0013 USD。来源与边界（搜索/抓取/浏览器/缓存升级链、限流、退避、去重）写得扎实，BrowseComp 1,266 题已核对。

### agt.harness.research.synthesis 报告合成、引用与忠实性

- [blocker] `research/synthesis.md:45-54,185-194,314-315` — 定义“$C_{\text{sup}}$ 为被至少一个引用证据支持的主张集合”，并写 $R_{\text{cite}}=|C_{\text{req}}\cap C_{\text{sup}}|/|C_{\text{req}}|$；但例一给出 40 条需引用、32 条带引用、28 条带引用且被支持、30 条整体被支持（其中 2 条未引用），随后计算 $R_{\text{cite}}=30/40=0.75$、$F1=0.8077$。按定义 $C_{\text{sup}}=28$，$R_{\text{cite}}=28/40=0.70$，$F1=2\times0.875\times0.70/(0.875+0.70)=0.7778$；把 2 条“未引用但被支持”的主张算进“引用召回”与第 45 行定义及第 54 行“支持率”说明都矛盾。→ 建议区分两个集合：$C_{\text{sup}}$（带引用且被支持，=28）用于 $P_{\text{cite}}=28/32$、$R_{\text{cite}}=28/40=0.70$、$F1=0.7778$；另设 $C_{\text{fact\_sup}}$（证据表支持，无论是否引用，=30）用于主张支持率 $30/40=0.75$；同步修改第 54 行、第 185–194 行与自测第 2 题（第 314–315 行）。
- [blocker] `research/synthesis.md:194` — 原文：“10 条需要引用的主张没有支持，其中 8 条完全没引用、2 条引用了但无支持”。按题设 32 条带引用、28 条被支持，则带引用但不支持为 **4** 条；未引用共 8 条，其中 2 条被支持、**6** 条不被支持；10 条无支持 = 6 条未引用且不支持 + 4 条引用但不支持。原文与同单元自测答案 `:315`“32 条带引用中 4 条不被支持；8 条未引用（其中 2 条被支持、6 条不被支持）”直接矛盾。→ 改为“6 条完全没引用（另有 2 条未引用但被支持）、4 条引用了但无支持”。
- [major] `research/synthesis.md:15,110,303,305,330` — CiteGuard 被标为“预印本，2025”。核对 arXiv 2510.17853 abs 页 Comments：“Project Page: this https URL . **ACL 2026 Main Conference**”；OpenAlex 也记为 2026 ACL conference-paper。→ 正文改为“会议（ACL 2026，同行评议；arXiv 2025）”，并更新 `sources.json` 的 `citeguard-2025`（venue/note；`year` 可保留 2025）。
- [major] `research/synthesis.md:15,301,305,328`（另见主题页 `research.md:72,106`、`research/eval.md:112,123,339,363`）— DeepResearch Bench 被标为“预印本，2025”。核对 OpenReview：**ICLR 2026 Poster**（venueid `ICLR.cc/2026/Conference`）；OpenAlex 亦为 proceedings.iclr.cc/2026 conference-paper。→ 改为“会议/基准（ICLR 2026，同行评议；arXiv 2025）”，并更新 `sources.json` 的 `deepresearch-bench-2025`。DeepResearch Bench II（arXiv 2601.08536）仍为预印本，无需改。
- [nit] `research/synthesis.md:169` 与 `:9-10` — 伪代码 `draft <- revise(draft, verdicts, conflict)` 中的 `verdicts` 未定义（循环内只有单数 `verdict`）；且 `:9-10` 使用 `unsupported`/`weak`，而 `:110` 定义支持判定为 `support/partial/none`。建议统一命名并收集每条主张的判定列表。
- 其余手算复算通过：$P=28/32=0.875$、支持分数 $(1+0.5+0.2)/3=0.567$；贝叶斯精度 0.63/0.66=0.9545、$\pi=0.5$ 时 0.9、fpr=0.2 时 0.913；冲突后验 0.27/0.34=0.794；一次性/分节/全上下文成本 0.0295/0.0378/0.1095 USD（输入 13,300/21,600/93,300 token，峰值 17,800，3.71 倍/2.90 倍/28% 均正确）；评审停止点第 1–4 轮收益 0.18/0.072/0.0288/0.0115 USD、$U_3=1.92$、净收益 0.2028 USD 均正确。主张分解、片段级引用、CiteGuard 式后验校验、冲突/时效/不确定性披露与分节写作的机制解释完整，边界清晰。

### agt.harness.research.eval 深度研究评测与训练

- [major] `research/eval.md:49-60,216-227,282,323,351-352` — 引用召回率定义与正文自述不一致：第 49–55 行令 $N_{\text{sup}}$ 为“被至少一个证据支持（整体）”，$R_{\text{cite}}=N_{\text{sup}}/N_c$，于是 $R_{\text{cite}}$ 与 $S_{\text{claim}}$ 完全相等（示例中都是 75/100=0.75）；但第 60 行与第 134 行都说“召回率看需要引用的主张是否有支持引用”，表 2 第 282 行也写“被支持 / 需要引用”。示例二实际为 80 条带引用、68 条带引用且被支持、75 条整体被支持（7 条被支持但未引用、13 条未引用且不被支持、12 条带引用但不支持）。→ 正确口径：$R_{\text{cite}}=N_{\text{cited}\wedge\text{sup}}/N_c=68/100=0.68$，$F1=2\times0.85\times0.68/(0.85+0.68)=0.7556$，$S_{\text{claim}}=75/100=0.75$；同步修改第 55、60、220–227、282、323、351–352 行（第 227 行改为“支持率 75%、引用召回 68%”，表 2 分子改为“带引用且被支持”）。第 134 行的文字定义本身正确，与公式冲突。
- [major] `research/eval.md:110,122` — 原文：“评分通常是精确匹配（或等价规范化），并可结合置信度校准”；表 1 第 122 行“精确匹配（短答案可验证）”。核对 BrowseComp 论文（2504.12516）§2.3：**“grading is done by simply using an AI model compare whether a predicted answer is semantically equivalent to the reference answer. We use the same grading prompt as Humanity’s Last Exam”**；§4.2 另行报告 calibration error。→ 改为“短答案由 LLM 裁判按语义等价判分（使用 HLE 的 grading prompt），并另行报告置信度校准误差”，表 1 同步修改；“可结合置信度校准”本身有来源支撑，可保留。
- [major] `research/eval.md:112,123,339,363` — DeepResearch Bench 被标为“预印本/基准，2025”。核对：OpenReview 为 **ICLR 2026 Poster**（同行评议）；→ 改为“会议/基准（ICLR 2026；arXiv 2025）”，并更新 `sources.json`。第 339 行“BrowseComp、DeepResearch Bench、DeepResearch Bench II 为预印本/基准”需同步改。
- [minor] `research/eval.md:323` — 原文：“会漏掉 13 条完全没引用的主张”。按示例二，100 条中 80 条带引用，故 **20 条未引用**（7 条被支持 + 13 条不被支持）；13 是“未引用且不被支持”的子集，不是未引用总数。→ 改为“会漏掉 20 条未引用主张（其中 13 条不被支持）”。
- [nit] `research/eval.md:10` — 伪代码 `record(task, rollout, score, support, rubric_scores, cost)` 中的 `score`/`support`/`rubric_scores` 只在 `if/else` 分支内赋值，短答案分支的 `support`/`rubric_scores`、报告分支的 `score` 未定义；建议分支前初始化或按类型记录。不影响正文结论。
- 其余手算与来源核对通过：$317/1266=0.2504$、SE=0.01218、CI [0.2265,0.2743]；样本量 1801；200 题 SE=0.0306、±0.0600；kappa 0.80/0.53/0.574、假通过 31.25%、假拒绝 12.5%；净奖励 0.76/0.41；GRPO 优势 1,-1,-1,1；污染 0.44/0.42；单次成本 0.214 USD、每正确 0.389 USD、1,000 题 214 USD、80,000 轨迹 17,120 USD。DeepResearcher（EMNLP 2025，OpenAlex 已核）、Search-o1（EMNLP 2025）、WebThinker（NeurIPS 2025）标注正确；τ-bench 未在本单元出现。

### agt.harness.realtime.arch 流式语音循环与延迟预算

- [blocker] `realtime/arch.md:231-233,271,297` — 示例三把 2 秒预缓冲在 $r_{\text{play}}=4$ token/s、$r_{\text{gen}}=3$ token/s 下的欠载时间算成 2 s：“$t_{\text{underrun}}=B_0/(r_{\text{play}}-r_{\text{gen}})=2/(4-3)=2$ s”。单位不一致：$B_0=2$ s 音频 = $2\times4=8$ token；净消耗 1 token/s，故 $t_{\text{underrun}}=8/1=8$ s（等价地，音频缓冲每秒净减少 $1-3/4=0.25$ s，$2/0.25=8$ s）。正确公式：$t_{\text{underrun}}=B_0\,r_{\text{play}}/(r_{\text{play}}-r_{\text{gen}})=2\times4/(4-3)=8$ s（$B_0$ 以音频秒计）。→ 修改第 231 行“初始 2 秒缓冲在播放 8 秒后耗尽”、第 233 行公式与结果、第 271 行“2 秒缓冲在播放 8 秒后耗尽”、第 297 行自测要点公式。结论方向（生成慢于播放会欠载）不变。
- [minor] `realtime/arch.md:7` — 伪代码 `if 置信度(partial) < 阈值: 请求复述或继续等待` 后没有 `continue`/`return`，下一行仍会用低置信度 `partial` 调 LLM。→ 补 `continue`（或进入等待/复述分支）。
- [minor] `realtime/arch.md:279,305` — VALL-E 被标“预印本，arXiv 2023”。核对 Crossref：该论文已发表于 **IEEE Transactions on Audio, Speech and Language Processing（2025）**，DOI `10.1109/taslpro.2025.3530270`；arXiv 2301.02111 仍无 journal-ref。→ 建议改“期刊（IEEE TASLP 2025；arXiv 2023）”，并更新 `sources.json` 的 `valle-2023`；若坚持引用 2023 arXiv 版本，至少注明已有期刊版。
- [minor] `realtime/arch.md:309` — “第 3.1–3.6 节”在正文中没有编号标题（H3 均为未编号标题），读者无法对应。→ 给 H3 编号或改为引用小节标题（如“延迟分解与关键路径”“音频 token、采样率与编解码”）。duplex/tools/eval 三个单元同样存在该问题（见下）。
- [nit] `realtime/arch.md:201` — “Moshi 160–200 ms 量级上只有这条级联链路的三分之一到四分之一”：若与 920 ms 基线比是 17%–22%（约 1/6–1/4.6），若与优化后 690 ms 比是 23%–29%（约 1/4–1/3）。建议写明对照的是 690 ms 优化后预算，或改为“不到四分之一”。
- 其余核对通过：PCM $24000\times16=384$ kbps/48 kB/s；Mimi $12.5\times8\times11=1100$ bit/s=1.1 kbps、100 token/s；10 分钟 28.8 MB / 82.5 kB（0.29%、349 倍）、双路 120,000 token；920 ms 预算与 920−80−100−50=690 ms；预生成 $qL_{\text{hide}}>(1-q)L_{\text{waste}}$（0.8×150=120>0.2×40=8）；100 路 38.4/76.8 Mbps、110/220 kbps 均正确。Moshi 关键数字已对照 arXiv 2410.00037：7B Helium、Mimi 12.5 Hz/8 码本/2048/1.1 kbps、理论 160 ms/实测 200 ms、自然对话 230 ms/10 语言、acoustic delay 1 帧、Inner Monologue 均准确。

### agt.harness.realtime.duplex 全双工、轮次与打断

- [major] `realtime/duplex.md:90` — 原文：“误切越贵（$c_f$ 大）、用户停顿越频繁（$\lambda$ 大），应等待越久”。由 $T^*=\frac{1}{\lambda}\ln\frac{c_f\lambda}{c_l}$ 得 $\frac{dT^*}{d\lambda}=\frac{1-\ln(c_f\lambda/c_l)}{\lambda^2}$，并非恒正：在示例区间 $c_f=4,c_l=1$ 下，$\lambda=2$ 时 $T^*=1.04$ s，$\lambda=4$ 时 $T^*=\frac14\ln16=0.693$ s，即 $\lambda$ 越大（平均停顿越短、停顿越频繁）最优等待反而越短；只有在 $c_f\lambda/c_l<e$ 的窄区间才随 $\lambda$ 递增。→ 改为“用户停顿越长（$\lambda$ 越小）应等待越久；$\lambda$ 很大时最优阈值反而缩短”，或直接给出上述导数与条件。其余 $c_f$ 增大→$T^*$ 增大、$c_l$ 增大→$T^*$ 减小均正确。
- [minor] `realtime/duplex.md:312` — “第 3.1–3.5 节”引用不存在（正文标题未编号），建议编号或改标题引用。
- 其余核对通过：$T^*=\frac12\ln8=1.04$ s、代价表 3.381/2.697/2.305/2.108/2.041/2.040/2.063（$e^{-0.4}=0.6703$、$4e^{-2.08}=0.4997$ 等均正确）；$c_f=1.5$ 时 $T^*=0.55$ s；停止延迟 120+40+20+30=210 ms、无 flush 残留 460 ms、多出 250 ms；TOR 170/200=0.85、平均延迟 42.5/170=0.25 s（错误分母 0.2125 s）；JSD=0.2158 nat=0.311 bits 正确。Full-Duplex-Bench 的样本数（Candor 216/119、ICC 55、合成 137/200）、表 3 全部数字（0.934/0.935/0.691/0.015/0.934/0.975/0.352/0.917/0.201/2.531 等）与论文 Table II/III 完全一致；Gemini Live 的 `gemini-2.0-flash-live-001`、16 kHz PCM-16、30 ms 分块及“未连接人类偏好、仅英文”局限均已核对。取消语义表（未发送/只读/可逆写/不可逆写）与 $c_c<p_{\text{wrong}}c_w$ 判据清晰实用。

### agt.harness.realtime.tools 语音场景的工具调用与状态同步

- [major] `realtime/tools.md:72,175,256,281` — τ-bench 被标“预印本，2024 / 预印本（arXiv 2024）”。核对：τ-bench 发表于 **ICLR 2025**（proceedings.iclr.cc 2025 页面标题与作者 Shunyu Yao 等一致；OpenAlex 记为 2025 conference-paper，ICLR）。→ 改为“会议（ICLR 2025，同行评议；arXiv 2024）”，并更新 `sources.json` 的 `taubench-2024`。
- [minor] `realtime/tools.md:13-14` — 伪代码 `while r.timeout and retries < K and tool.可重试:` 中 `retries` 从未初始化也从未自增；按字面执行会死循环（或未定义）。→ 循环前 `retries ← 0`，循环体末尾 `retries ← retries + 1`（或改为 `for retries in 1..K`），并保持 `key` 不变。
- [minor] `realtime/tools.md:161,250,256,282` — VALL-E 标“预印本，arXiv 2023”，已有 IEEE TASLP 2025 期刊版（同 arch 单元建议）。
- [minor] `realtime/tools.md:287` — “第 3.1–3.6 节”引用不存在，建议编号或改标题引用。
- 其余核对通过：确认阈值 $c_q<rpL$：3<8、$L=30$ 时 1.2<3、$r=0.3$ 时 3=3；残余错误 0.01，$p_{\text{final}}=0.01+0.99\times0.02=0.0298$、$p_{\text{conf}}=0.10$ 时 0.109；重试期望 $1+0.2+0.04=1.24$、成功率 0.992、$P_{\text{dup}}=0.03$、10,000 次 300 次、$p_f=0.3,K=3$ 时 1.417/0.9919；推测收益 0.92/0.56/−1.04；进度播报 $N=4$（8/13/18/23 s）、30 s 时 $N=5$（+28 s）均正确。身份/权限、确认误判、幂等键、协议缺口（Moshi/Full-Duplex-Bench 不定义工具协议）讨论扎实；τ-bench 的 pass^k 与状态对比思想引用准确（论文摘要已核：“gpt-4o succeed on <50% of tasks, pass^8 <25% in retail”）。

### agt.harness.realtime.eval 实时语音评测、体验与安全

- [major] `realtime/eval.md:128,264,289` — τ-bench 被标“预印本，arXiv 2024”。核对为 **ICLR 2025**（同行评议）；→ 改为“会议（ICLR 2025；arXiv 2024）”，并更新 `sources.json`。
- [minor] `realtime/eval.md:144` — 伪代码 `T_stop ← 用户插话起点(或检测点) - 播放停止时间` 把减数与被减数写反，会得到负延迟；按第 35 行定义应为 `播放停止时间 - 用户插话起点（或检测点）`（与第 143 行 `T_fa ← 首段可听输出时间 - 用户语音结束时间` 一致）。
- [minor] `realtime/eval.md:255` — “一个 2% 的 WER 可能对应 5% 的日期/金额错误，经 5 个槽位放大后任务成功率只有约 90%”：若 5 个槽位均为 5% 错误，应为 $0.95^5=77.4\%$；90.4% 对应每槽位 2%（$0.98^5$）。若意图是“仅日期/金额 2 个槽位 5%、其余 0”则为 $0.95^2=90.25\%$。→ 写明槽位口径，避免把 5% 与 90% 并置造成误读。
- [minor] `realtime/eval.md:76,156,258,264,290` — VALL-E 标“预印本”（同前，建议注明 IEEE TASLP 2025 期刊版）。
- [minor] `realtime/eval.md:295` — “第 3.1–3.6 节”引用不存在，建议编号或改标题引用。
- 其余核对通过：20 样本总和 10,190、均值 509.5、最近秩 P50=420/P95=900、线性插值 425/915、替换 1200→700 后 P95=750；$N\ge73$（δ=0.05）/457（δ=0.02）；CER 2/24=8.3%、$0.98^5=0.9039$、$0.95^5=0.7738$；$0.82\pm1.96\sqrt{0.82\times0.18/100}=0.82\pm0.0753$；攻击成功率 0.15±0.0495、CI [0.100,0.200]；容量 100×200=20,000 token/s、2,000 token/s 支持 10 路、带宽 38.4/76.8 Mbps 与 110/220 kbps 均正确。Full-Duplex-Bench 指标方向、Moshi 0.257/0.765 与 Freeze-Omni 1.409/3.615、Whisper 68 万小时、VALL-E 3 秒、τ-bench pass^8<25% 等均有来源且准确；可回放评测伪代码结构完整，安全威胁表与分层防御实用。

## 3. 主题页发现

### `agt.harness.research` 主题页（`research.md`）

- 结构完整：模块问题与学习目标、四单元知识树（链接全部 4 个 `unit:`）、演进位置、先修/关联/岗位、学习路线 A/B/C、可观察成果、前沿与开放问题、阅读顺序与检查方式齐备；链接 4 个单元、多个跨主题/跨领域 `topic:`/`branch:`/`path:`/`story:` 及 16 处 `source:`，全部可解析；SVG 为合法 XML（viewBox 0 0 760 190，`role="img"`，`aria-labelledby` 指向 title/desc，4 个 marker 引用均存在，文本均在边界内），`<figcaption>` 为纯文本。内容做了跨单元综合（共享证据表/运行账本、控制—获取—合成—评估分工、演进主线、诊断路线），不是单元摘要拼接。
- [major] `research.md:72,106` — 与单元相同：DeepResearch Bench 标“预印本，2025”（实为 ICLR 2026 Poster）；CiteGuard 标“预印本，2025”（实为 ACL 2026 Main）。→ 与单元同步修正，并更新 `sources.json`。
- [minor] `research.md:72` — “在 Agent Harness 演进主线中，深度研究 Agent 位于‘领域 Harness’阶段”：`story.agt.harness` 的阶段名为“当前主流/前沿探索”（research 同时出现在两者），没有“领域 Harness”阶段（那是 `path:agent-harness` 的阶段名）。→ 改为“位于‘当前主流’与‘前沿探索’阶段”或注明是岗位路径阶段。
- [minor] `research.md:89` — “搜索与 RAG 工程师可在 RAG 与搜索算法工程师（path:rag-search）的 Agentic 检索阶段选修”：`paths.json` 中 `rag-search` 没有“Agentic 检索”阶段，只有 `frontier` 分组“Agentic 检索与证据”（topics 为 `core.reasoning.search`、`core.reasoning.tools`、`ev.eval.dynamic`），且未列入 `agt.harness.research`。→ 改为“可在该路径的前沿问题部分选修”或在 `paths.json` 中实际加入该主题（由主代理决定）。
- [minor] 篇幅：非空白字符 8,929，超过内容简报目标 3,000–6,000（作者指南目标 3,000–5,000）；内容为综合与导航而非凑字，但前沿/演进段与单元有若干长句重复（如 DeepResearcher、Tongyi 描述），可适当精简。

### `agt.harness.realtime` 主题页（`realtime.md`）

- 结构完整：问题与目标、四单元知识树（链接全部 4 个 `unit:`）、演进位置（“前沿探索”阶段，与 `story.agt.harness` 一致）、先修/关联/岗位、学习路线与成果、前沿与开放问题、阅读顺序与检查方式齐备；5 处 `source:`（Moshi、Full-Duplex-Bench、SLP3）与多个跨主题/单元链接均可解析；SVG 为合法 XML（viewBox 0 0 760 250，title/desc、marker 引用完整，文本在边界内），figcaption 纯文本；内容是闭环时间轴、延迟账本、轮次/打断/工具/评测分工的综合，不是单元拼接。
- [nit] `realtime.md:36,72` — SVG 中红色打断箭头（`M690 168 V146`）指向“网络与缓冲”延迟段，而 `<desc>` 写“用户打断信号指向播放与生成”；建议把箭头改指向“流式 TTS / 解码”或“播放与回声消除”，或把 desc 改为“指向播放缓冲与输出链路”。
- [nit] `realtime.md:107` — “Moshi（技术报告/预印本，2024）证明端到端全双工可把理论延迟压到 160 ms”：单一技术报告用“证明”过强，建议改为“报告/展示”。
- [minor] 篇幅：非空白字符 7,699，超过目标 3,000–5,000；且前沿段与 `arch`/`duplex`/`eval`/`tools` 存在重复长句（如 Full-Duplex-Bench 四维描述、Moshi/VALL-E 描述）。`agents-audit.mjs` 对本主题给出 1 条警告：`agt.harness.realtime.eval|agt.harness.realtime.tools` 共享 8 个 28 字符 prose shingle。建议各单元用自身边界视角改写前沿句，或把公共来源描述集中到主题页/首单元后引用。
- 证据标注：Moshi（技术报告/预印本，2024）、Full-Duplex-Bench（同行评议，ASRU 2025）、SLP3（教材草案，2026-08 更新）均与 `sources.json` 及原文一致；未发现官方 API 未核验细节被写成规范。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| `agt.harness.research.loop` | 无 | 无 | 边界清晰（循环/预算在本单元，抓取归 browse、写作归 synthesis、评测归 eval）；伪代码 `continue` 分支有小建议 |
| `agt.harness.research.browse` | 无 | 无 | 边界清晰（GUI 归 computer、检索理论归 app.rag.*）；WebDancer 证据类型误标；伪代码提前终止逻辑小问题 |
| `agt.harness.research.synthesis` | 无（5 条均实质覆盖） | 无 | 与 `app.rag.grounded`/`context` 边界清楚；引用召回率定义与例一拆分错误影响 keypoint 2/3 的口径 |
| `agt.harness.research.eval` | 无（5 条均实质覆盖） | 无 | 与 `agt.harness.eval`/`app.rag.eval` 边界清楚；引用召回率定义、BrowseComp 判分与 DR Bench 标注需修 |
| `agt.harness.realtime.arch` | 无（5 条均实质覆盖） | 无 | 与 `core.mm.audio` 边界清楚（不推导声学模型）；欠载算例错误影响 keypoint 3 的可复算性 |
| `agt.harness.realtime.duplex` | 无（5 条均实质覆盖） | 无 | 与 arch（延迟/缓冲）、tools（工具确认/权限）、recovery（未决动作）边界清楚；λ 解释需修 |
| `agt.harness.realtime.tools` | 无（5 条均实质覆盖） | 无 | 与 `permissions.approval`、`recovery.idempotency`、duplex 取消表分工明确；τ-bench 标注与伪代码 retries 需修 |
| `agt.harness.realtime.eval` | 无（5 条均实质覆盖） | 无 | 与 `agt.harness.eval`、`core.mm.audio.asr`、`permissions` 边界清楚；τ-bench 标注与 `T_stop` 符号需修 |

- 九类认知要素（问题动机、定义假设、推导机制、手算示例、对比权衡、边界反例、前沿、自测、来源）在 8 个单元均实质具备，未发现模板化空段；每个单元有 6–9 条误区/反例，均说明假设被破坏后的现象，不是“有一定局限性”式空话；自测 4–5 题均附答案要点（其中 synthesis Q2、eval Q3、arch Q4 需随上述修正同步更新）。
- 8 个单元均覆盖 `agents.json` 的全部 keypoints，且前沿部分均含至少 1 条 2024+ 来源并标注证据类型；跨域引用（`app.rag.*`、`core.mm.audio.*`、`agt.harness.loop/tools/context/eval/recovery/permissions` 等）目标均存在，边界说明准确。

## 5. 门禁输出

- `node scripts/check-agents-topic.mjs agt.harness.research` → `count: 0`，`problems: []`。文件统计：
  - topic 8,929 字符 / 3,652 汉字 / 5 公式 / 6 表格 / 0 代码块 / 16 source / 36 internal
  - loop 18,922 / 9,864 / 167 / 40 / 1 / 11 / 23
  - browse 18,235 / 9,806 / 150 / 47 / 1 / 9 / 21
  - synthesis 19,291 / 10,203 / 143 / 43 / 1 / 12 / 21
  - eval 20,990 / 10,112 / 156 / 56 / 1 / 15 / 28
- `node scripts/check-agents-topic.mjs agt.harness.realtime` → `count: 0`，`problems: []`。文件统计：
  - topic 7,699 字符 / 2,672 汉字 / 0 公式 / 6 表格 / 0 代码块 / 5 source / 25 internal
  - arch 18,227 / 9,886 / 126 / 44 / 1 / 13 / 20
  - duplex 17,478 / 9,247 / 107 / 49 / 1 / 12 / 15
  - tools 17,694 / 10,323 / 120 / 44 / 1 / 23 / 17
  - eval 18,062 / 9,755 / 108 / 40 / 1 / 24 / 18
- `node scripts/agents-audit.mjs`：本主题无缺失文件/结构性 error；仅 1 条 overlap 警告 `agt.harness.realtime.eval|agt.harness.realtime.tools`（8 shared 28-char prose shingles）。脚本另有全局 `agt.multi.*` 缺失文件提示，不在本次范围。
- 所有 `source:` 与站内 `topic:`/`unit:`/`branch:`/`path:`/`story:` 链接均由门禁确认可解析；未发现 H1、标题公式、占位语、表格裸 `|` 公式或 figcaption Markdown/公式。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/agents/harness/realtime/arch.md:231-233,271,297` — 欠载时间单位错误：$B_0=2$ s 音频=8 token，净耗 1 token/s，应为 8 s 而非 2 s；公式应为 $t_{\text{underrun}}=B_0 r_{\text{play}}/(r_{\text{play}}-r_{\text{gen}})=8$ s（或先把 $B_0$ 换算成 token）。→ 同步改正文、误区 2、自测 Q4。
2. [blocker] `src/content/handbook/agents/harness/research/synthesis.md:45-54,185-194,314-315` 与 `src/content/handbook/agents/harness/research/eval.md:49-60,216-227,282,323,351-352` — 引用召回率口径错误且与定义/正文矛盾：synthesis 定义下 $R=28/40=0.70$、$F1=0.7778$（不是 30/40=0.75、0.8077）；eval 中 $R_{\text{cite}}=N_{\text{sup}}/N_c$ 与支持率完全相同，应为 $N_{\text{cited}\wedge\text{sup}}/N_c=68/100=0.68$、$F1=0.7556$，支持率仍为 75/100=0.75。→ 统一区分“带引用且被支持”“整体被支持”两个集合，更新公式、表 2、例一/例二、误区 3 与两道自测。
3. [blocker] `src/content/handbook/agents/harness/research/synthesis.md:194` — 拆分数字与题设及自测矛盾：“8 条完全没引用、2 条引用了但无支持”应为“6 条完全没引用（另有 2 条未引用但被支持）、4 条引用了但无支持”。→ 按 32 带引用/28 带引用被支持/30 整体被支持重算。
4. [major] 证据类型误标（正文 + `src/data/knowledge/sources.json` 均需更新）：
   - CiteGuard：`research.md:72,106`、`synthesis.md:15,110,303,305,330` 标“预印本，2025” → **ACL 2026 Main Conference**（arXiv 2510.17853 Comments 明示）。
   - WebDancer：`browse.md:308,312,334` 标“预印本，2025” → **NeurIPS 2025 poster**（OpenReview `NeurIPS.cc/2025/Conference`）。
   - τ-bench：`tools.md:72,175,256,281`、`realtime/eval.md:128,264,289` 标“预印本，arXiv 2024” → **ICLR 2025**（proceedings.iclr.cc/paper_files/paper/2025）。
   - DeepResearch Bench：`research.md:72,106`、`synthesis.md:15,301,305,328`、`research/eval.md:112,123,339,363` 标“预印本/基准，2025” → **ICLR 2026 Poster**（OpenReview `ICLR.cc/2026/Conference`；arXiv 2025）。
   - 对应 `sources.json` 的 `citeguard-2025`、`webdancer-2025`、`taubench-2024`、`deepresearch-bench-2025` 的 `venue`/`note` 同步修改；`year` 可保留 arXiv 年份并注明会议年份。
5. [major] `src/content/handbook/agents/harness/research/eval.md:110,122` — BrowseComp 判分被写成“精确匹配（或等价规范化）”；论文 §2.3 明确用 **AI/LLM 裁判按语义等价判分（HLE grading prompt）**，§4.2 另报 calibration error。→ 改为“短答案由 LLM 裁判按语义等价判分，并报告置信度校准误差”，表 1 同步。
6. [major] `src/content/handbook/agents/harness/realtime/duplex.md:90` — “用户停顿越频繁（λ 大）应等待越久”与 $T^*=\frac1\lambda\ln(c_f\lambda/c_l)$ 不符：示例 $c_f=4,c_l=1$ 下 $\lambda=2\to1.04$ s、$\lambda=4\to0.693$ s。→ 改为“停顿越长（λ 越小）等待越久”，或给出 $\partial T^*/\partial\lambda=(1-\ln(c_f\lambda/c_l))/\lambda^2$ 及条件。
7. [minor] `src/content/handbook/agents/harness/research/eval.md:323` — “13 条完全没引用的主张”应为“20 条未引用主张（其中 13 条不被支持）”（7 条未引用但被支持）。
8. [minor] 伪代码：`browse.md:19` 提前终止只跳出内层命中循环；`arch.md:7` 低置信分支缺 `continue`；`tools.md:13-14` `retries` 未初始化/自增会死循环；`realtime/eval.md:144` `T_stop` 被减反；`synthesis.md:169,9-10` `verdicts` 未定义且判定标签不统一。→ 逐处补齐。
9. [minor] VALL-E 已发表于 IEEE TASLP 2025（DOI 10.1109/taslpro.2025.3530270）；`arch.md:279,305`、`tools.md:161,250,256,282`、`realtime/eval.md:76,156,258,264,290` 及 `sources.json` 仍标“预印本（arXiv 2023）”。→ 改为“期刊（IEEE TASLP 2025；arXiv 2023）”或至少注明期刊版。
10. [minor] `realtime/eval.md:255` — 5% 槽位错误与“约 90% 任务成功率”口径不匹配：5 槽位均 5% 时为 77.4%；90.4% 对应每槽位 2%。→ 写明假设或改用正确数字。
11. [minor] 章节引用：`arch.md:309`、`duplex.md:312`、`tools.md:287`、`realtime/eval.md:295` 的“第 3.x 节”在未编号标题中不存在；→ 给 H3 编号或改为小节标题。
12. [minor] 主题页导航：`research.md:72` 故事阶段名“领域 Harness”与 `story.agt.harness` 不符（应为“当前主流/前沿探索”）；`research.md:89` `rag-search` 无“Agentic 检索阶段”且未列该主题（只有 frontier 分组“Agentic 检索与证据”）。→ 修正措辞或补 `paths.json`。
13. [minor/nit] 主题页篇幅超目标（research 8,929、realtime 7,699 字符）与前沿句跨单元重复（`realtime.md`/`arch`/`duplex`/`eval`/`tools` 的 Full-Duplex-Bench、Moshi、VALL-E 句；`realtime/eval|tools` 触发 8 shingle 警告）；`realtime.md:72` SVG 红色箭头与 desc 不完全对应；`realtime.md:107` “证明”建议改“报告”。

## 7. 亮点与总体判断

- 可保留的优质解释/算例：loop 单元的一步前瞻停止条件、几何衰减步数、多跳链重试与 30 步 token 账本；browse 单元的低命中率查询、令牌桶/退避、尾延迟、Jaccard 与来源质量分；synthesis 单元的贝叶斯后验校验精度、冲突可靠性后验与三种写作策略成本账本；eval 单元的置信区间/样本量、Cohen's kappa、RL 净奖励与污染抬升；realtime 的 920 ms 延迟预算、Moshi/Mimi 码率与音频 token 账本、barge-in 停止延迟、TOR/JSD、确认阈值、重试与重复副作用、P50/P95/容量账本。绝大多数手算数字经复算与原文核对均正确；Full-Duplex-Bench Table II/III 与 Moshi 关键参数、BrowseComp 1,266 题、Whisper 68 万小时、VALL-E 3 秒、τ-bench pass^8<25% 等均已核实。边界划分（research 四单元 vs `app.rag.*`/`computer`；realtime 四单元 vs `core.mm.audio`/`permissions`/`recovery`）清楚，误区与自测质量高，主题页是真正的综合导航而非单元摘要拼接。
- 总体判断：两个主题均建议**修复后验收通过**（`research` 有 2 个阻断项：synthesis 引用召回率/例一拆分数字与 eval 同一召回口径问题；`realtime` 有 1 个阻断项：arch 欠载算例；其余为证据类型标注、BrowseComp 判分描述、λ 解释与伪代码细节）。修复后应重点复核：引用召回率公式/表/两道自测、arch 欠载算例三处、四篇论文的会议标注与 `sources.json`、BrowseComp 判分描述、duplex 的 λ 解释；同时留意 `sources.json` 更新后 `year/venue/note` 与正文标注的一致性。
- 残余风险：证据类型标注依赖 `sources.json` 的及时更新（CiteGuard、WebDancer、τ-bench、DeepResearch Bench 均已被会议接收，VALL-E 已刊出期刊版）；引用指标口径若只改数字不统一集合定义，会在 synthesis/eval 两单元再次分叉；browse 与 realtime 的前沿描述存在跨单元重复，后续增补时容易继续复制。

# `app.prompt.reasoning` 与 `app.prompt.context` 独立复核报告

- 复核日期：2026-12-25
- 复核范围：`app.prompt.reasoning`（主题页 + `cot` / `decompose` / `search` / `reflection` 4 个单元）与 `app.prompt.context`（主题页 + `window` / `position` / `compression` / `rag-vs-long` 4 个单元），共 2 个主题页、8 个单元页；同时核对 `src/data/knowledge/domains/apps.json` 两主题的 keypoints/sources 与 `src/data/knowledge/sources.json` 中被引用的 36 个来源记录
- 复核方法：完整通读 10 个正文文件（未抽样）；运行 `node scripts/check-apps-topic.mjs`；用 Node/Python 逐项复算表格、门槛、概率、成本、延迟、样本量与检索上限；用 arXiv API/abs 页面、PMLR/OpenReview 与 Anthropic/Manus/Chroma 官方页面核对来源元数据、数字与表述（联网核验日期：2026-12-25）
- 统计：单元页 8 个；非空白字符约 116,987（reasoning 4 单元 41,947，context 4 单元 75,040）；汉字约 59,170（20,797 + 38,373）。含 2 个主题页共 128,220 字符、63,688 汉字

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| `app.prompt.reasoning` | 主题页 | Pass | 结构、导航、SVG、路线与前沿完整；仅行 53 有轻微措辞重复 |
| `app.prompt.reasoning` | `cot` | Pass with fixes | [minor] 成本公式省略 $10^{-6}$ 换算，与符号表“货币/百万 token”不一致；其余推导、算例、来源均通过 |
| `app.prompt.reasoning` | `decompose` | Pass with fixes | [major] 组合性差距定义与 Press et al. 原定义不符；[nit] $\preceq$ 符号悬空 |
| `app.prompt.reasoning` | `search` | **Fail** | [blocker] $A_3-p$ 因式分解符号错误（行 67）；[minor] PAL 年份/会议与公式单位约定 |
| `app.prompt.reasoning` | `reflection` | Pass with fixes | [major] Self-Rewarding LMs 误标“预印本”（实为 ICML 2024）；[minor] $V=0.30$ 处等号边界 |
| `app.prompt.context` | 主题页 | Pass with fixes | [major] RULER / NoLiMa / ACON 误标“预印本”；[minor] “2025–2026 年的 RULER” 年份表述 |
| `app.prompt.context` | `window` | **Fail** | [blocker] 自测 2 把 12K 证据容量写成“22 块以内”（实为 18 块）；[major] RULER / NoLiMa 误标“预印本” |
| `app.prompt.context` | `position` | Pass with fixes | [major] RULER / NoLiMa 误标“预印本”；全部算例复算通过 |
| `app.prompt.context` | `compression` | **Fail** | [blocker] 自测 2 盈亏平衡“18.2% 缩减”应为 15.4%；[major] ACON 误标“预印本”；[minor] 正文长度超目标 |
| `app.prompt.context` | `rag-vs-long` | Pass with fixes | [major] RULER / NoLiMa 误标“预印本”；[minor] “秒/秒”单位笔误、跨单元 0.80/0.81 口径 |

## 2. 逐单元发现

### `app.prompt.reasoning.cot` 思维链与零样本触发

- [minor] `src/content/handbook/apps/prompt/reasoning/cot.md:20,45,106` — 原文写“用 $C=n p_{\mathrm{in}}+(r+a)p_{\mathrm{out}}$……手算成本”，符号表却把 $p_{\mathrm{in}},p_{\mathrm{out}}$ 的单位定义为“货币/百万 token”，且行 51 取 $p_{\mathrm{in}}=3$、$p_{\mathrm{out}}=15$。直接代入该式会得到 480 美元而非 0.00048 美元，差 $10^6$ 倍。正文所有算例实际都正确除以 $10^6$（行 121、123、135），建议把公式改为 $C=(n p_{\mathrm{in}}+(r+a)p_{\mathrm{out}})/10^6$，或明确把符号定义为“每 token 单价”。
- 其余核对：表 1 六行全部复算一致（如 A 直接回答 $C=0.00048$、$L=0.170$ s、每千正确回答 0.522 美元；B 少样本 CoT $C=0.0048$、每千正确回答 6.486 美元；内化推理 $C=0.01386$、每千正确回答 17.325 美元）；门槛 $A_1>A_0 C_1/C_0$ 推导正确（B 为 $0.6778$，A 为 $3.45$ 不可能满足）；自测 2 复算一致（$C_0=0.0009$、$C_1=0.0045$、$L_1\approx4.358$ s、门槛 $A_1>1.0$）。来源标注与 `sources.json` 一致（Wei/Kojima 均 NeurIPS 2022；DeepSeek-R1 技术报告/预印本；Chen 2025 预印本）。忠实性边界、两阶段解码伪代码与“抽取任务加 CoT 是纯负担”的算例质量较高。

### `app.prompt.reasoning.decompose` 问题分解与 self-ask

- [major] `src/content/handbook/apps/prompt/reasoning/decompose.md:36-42`（动机亦见 `:13`）— 原文把组合性差距定义为 $G_{\mathrm{comp}}=A_{\mathrm{sub}}-A_{\mathrm{comp}}$，其中 $A_{\mathrm{sub}}$ 为单跳子问题准确率、$A_{\mathrm{comp}}$ 为多跳问题准确率，并称 Press 等人称之为“compositionality gap”。核对 Self-Ask 论文摘要（arXiv:2210.03350，EMNLP Findings 2023）：组合性差距衡量的是“模型能正确回答所有子问题、却不能生成整体解的比例”（how often models can correctly answer all sub-problems but not generate the overall solution），不是单跳与多跳准确率之差；后者会把“多跳本身更难/更容易猜错”与“不会组合”混在一起，且不能推出“知道碎片但不会组合”。建议改为 $G_{\mathrm{comp}}=P(\text{所有子问题答对且整体答错})$（或条件失败率 $P(\text{整体错}\mid\text{子问题全对})$）；若保留差值，只能称为“单跳—多跳准确率差（近似代理）”，不要归为论文定义。该错误影响 keypoint 1 的理论依据，需与正文表述一同修正。
- [nit] `src/content/handbook/apps/prompt/reasoning/decompose.md:97` — 定义 $\preceq$ 为“通常更容易”，但上方公式 $(q_1,\dots,q_L)=\mathrm{Decompose}_\theta(x)$ 没有使用该符号，属于悬空定义；建议在公式中补上顺序约束或删去该句。
- 其余核对：$C_{\mathrm{gen}}=0.00345$ 美元、$C_{\mathrm{ver}}=0.0018$ 美元正确；表 1 六行（3/5 跳，不校验、LLM 校验、规则/工具校验）的链准确率、期望调用次数、总成本与每正确回答成本全部复算一致（如 3 跳 LLM 校验 0.0189/0.729≈0.02593 美元，规则/工具 0.01242/0.729≈0.01704 美元）；$p'=p+(1-p)cp$、$E[N_{\mathrm{gen}}]=1+(1-p)c$ 推导正确；自测 2 的 $p'=0.92$、$0.8^4=0.4096$、$0.92^4\approx0.7164$ 正确。Self-Ask / Least-to-Most / Self-Discover / Search-o1 / Search-R1 的来源年份与会议标注均与记录一致；边界与 [search] / [reflection] 清楚。

### `app.prompt.reasoning.search` 多样本、树搜索与程序辅助

- [blocker] `src/content/handbook/apps/prompt/reasoning/search.md:67` — 原文：“$A_3-p=p(2p-1)(p-1)$：$p>1/2$ 时多数投票提高准确率……”。复算取 $p=0.6$：$A_3=0.6^3+3\times0.6^2\times0.4=0.648$，$A_3-p=+0.048$；右侧 $p(2p-1)(p-1)=0.6\times0.2\times(-0.4)=-0.048$，符号相反，与紧随其后的“$p>1/2$ 提高准确率”自相矛盾。正确等式应为 $A_3-p=p(2p-1)(1-p)$（或 $-p(2p-1)(p-1)$）。这是核心推导的代数错误，必须修正。
- [minor] `src/content/handbook/apps/prompt/reasoning/search.md:39,240` — PAL 被标为“同行评议，2022”，但 `sources.json` 的 venue 为 ICML 2023（PMLR v202 已核实），正文应写“同行评议（ICML 2023；arXiv 2022）”或至少标出 ICML 2023；把 arXiv 年份 2022 直接与“同行评议”连用会误导来源年份。
- [minor] `src/content/handbook/apps/prompt/reasoning/search.md:53,124` — 符号表把 $p_{\mathrm{in}},p_{\mathrm{out}}$ 定义为“货币/百万 token”，但预算强制成本公式 $C(B)=n p_{\mathrm{in}}+(B+a)p_{\mathrm{out}}+C_{\mathrm{overhead}}$ 未除以 $10^6$；后文算例（如行 151-152、180）均正确换算，建议统一公式与单位约定。
- 其余核对：表 1 的 $A_k$ 与成本全部复算一致（$A_3=0.648$、$A_5=0.68256$、$A_9=0.733432$、$A_{15}=0.786897$；每正确回答成本 0.00610→0.01694→0.02681→0.04491→0.06977；边际增益 0.0240/0.0173/0.0127/0.0089）；$p=0.4$ 时 $A_3=0.352<0.4$ 的反例正确；ToT 节点数 $N(3,3)=40$、集束候选 $3+2\times3\times2=15$、成本 $0.0495$ 与单链比值 13.5、5% 基线门槛 67.5% 均正确；PAL 成本 0.00195/0.00495≈39%、含 20% 重试 0.00234 与节省 2.12 倍正确；预算强制 0.00636/0.02436、$0.018/0.10=0.18$ 美元/额外正确答正确；自测 2 的 $A_3=0.57475$、单位成本比 2.87 倍正确。边界与模板化问题均无。数据层面 `apps.json` 中该单元 `sources` 未列入核心来源 `pal-2022`，但 keypoint 3 与正文均依赖 PAL，建议补绑。

### `app.prompt.reasoning.reflection` 自我反思与迭代修正

- [major] `src/content/handbook/apps/prompt/reasoning/reflection.md:188` — 原文称 Self-Rewarding Language Models 为“预印本，2024”。核对 arXiv:2401.10020v3，其 Comments 明确为“ICML 2024”，属于同行评议论文；`sources.json` 该条自身也把 venue 留空、note 写“预印本”，属于来源记录错误。应把正文改为“同行评议（ICML 2024）”，并同步修正 `sources.json` 中 `self-rewarding-2024` 的 venue/note/type（便于后续审计和引用）。
- [minor] `src/content/handbook/apps/prompt/reasoning/reflection.md:153` — “$V=0.30$ 才做到第 4 轮”：第 4 轮边际成本 $266.76$ token 对应 $266.76\times15/10^6=0.0040014$ 美元，成功概率增量 $0.568738-0.5554=0.013338$，单位额外成功成本恰为 $0.30$ 美元；在 $V=0.30$ 时是打平/无差异，严格说需要 $V>0.30$ 才值得。建议改为“$V>0.30$（或约 0.30 以上）”以与停止规则 $\Delta S\cdot V<\Delta E$ 一致。
- 其余核对：表 1 的 $S_T$、$E_T$、每成功 token 成本与边际美元成本全部复算一致（$S_0=0.35$、$S_1=0.48$、$S_2=0.532$、$S_3=0.5554$、$S_4=0.568738$；$E_0=500$、$E_1=890$、$E_2=1202$、$E_3=1482.8$、$E_4=1749.56$；边际成本 0.045/0.09/0.18/0.30 美元）；自测 2 与 100 例示意算例（35→40→45）正确；Huang et al. 的 ICLR 2024 标注、Self-Refine / Reflexion 的 NeurIPS 2023 标注正确；外部反馈、停止条件与记忆边界写得扎实。

### `app.prompt.context.window` 上下文窗口与预算分配

- [blocker] `src/content/handbook/apps/prompt/context/window.md:318` — 自测 2 答案写“先把 6K 历史摘要到 3K 以内（省约 3K），再把证据压到 12K 或 22 块以内”。复算：新总额 $5{,}500+8{,}000+2{,}000+1{,}500=17{,}000$，32K 窗口只剩 15,000 给历史与证据；历史压到 3K 后证据上限为 12K，按每块 635 token 得 $\lfloor 12{,}000/635\rfloor=18$ 块（11,430 token），而 22 块需要 $22\times635=13{,}970$ token，超过 12K 约 1,970。应改为“12K（约 18 块以内）”，或明确要 22 块必须再压缩其他项/放宽预算。
- [major] `src/content/handbook/apps/prompt/context/window.md:15,303-304,333-334` — 把 RULER、NoLiMa 标为“预印本”。`sources.json` 中 RULER 的 venue 为 COLM 2024（note 同行评议），arXiv:2404.06654 Comments 为“COLM 2024”；NoLiMa 的 venue 为 ICML 2025（note 同行评议），arXiv:2502.05167 Comments 为“Accepted at ICML 2025”。正文甚至自注“论文标注 COLM 2024 / ICML 2025”，仍写“预印本”，属于把同行评议论文转化为预印本等级的证据标注错误。应统一改为“同行评议（COLM 2024；arXiv 2024）”与“同行评议（ICML 2025；arXiv 2025）”。
- 其余核对：32K 预算表合计 32,000、$k_{\max}=22$（22×635=13,970，余 30）、实际输入 27,470、成本 0.12741 美元/请求、10 万请求 12,741 美元/天、输出占 token 9.4% 但占成本 35.3% 全部复算一致；示例 2 的 17/22 块、0.163 美元两位成本、示例 3 的 p95/p99 余量（-6,500 / -2,500）、示例 4 的阈值 77.4%/73.1%/68.8% 与档位判断全部正确；自测 1（100K、156 块、余 160）、自测 3（28.5K 阈值、0.5K/-6.5K 余量）、自测 4（64K 分配合计与约 67 块）均正确。窗口容量、有效预算与截断优先级的边界清楚。

### `app.prompt.context.position` 位置效应与 Lost in the Middle

- [major] `src/content/handbook/apps/prompt/context/position.md:15,230-231,249-250,276-277` — 同样把 RULER、NoLiMa 标为“预印本”（表 230/231 还写“预印本，论文标注 COLM 2024 / ICML 2025”），与 `sources.json`（COLM 2024 / ICML 2025，均同行评议）及 arXiv Comments 不符；请统一修正为同行评议标注，保留 arXiv 年份作为补充信息。
- 未发现其他算数或推导错误：示例 1 降序 $S=14.35$、夹心 $S=17.35$（差 3.0、20.9%）、非对称权重下最优顺序 $[5,4,2,1,3,6]$ 正确；示例 2 的 $p_r=1/(1+0.25d)$ 表值 100%/80%/50%/30.8%/17.4%、$d\le4$、$a_d/a_r=0.5$ 时 $d\le2$ 正确；示例 3 的五桶均值 70.8%、$\Delta_{\mathrm{pos}}=26$pp、$\Delta_{\mathrm{mid}}=25$pp、二项标准误 2.83pp/半宽 5.5pp、样本量 1,537 正确；示例 4 的 $E[A(6)]=0.762$、$E[A(20)]=0.590$ 与“召回升但利用降”解释一致；自测 1-5 计算正确。重排不等式推导前提（$U$ 形权重、相关度排序准确）与失效条件写得清楚，干扰稀释模型是亮点。

### `app.prompt.context.compression` 压缩、裁剪与记忆卸载

- [blocker] `src/content/handbook/apps/prompt/context/compression.md:320` — 自测 2 写“盈亏平衡 $\rho^*=(3+0.25)/(3-0.25)=3.25/2.75\approx1.182$，即至少约 18.2% 的 token 缩减才划算”。复算：相对压缩比例为 $1-1/\rho^*=1-1/1.1818=15.38\%$；18.2% 是 $\rho^*-1$（压缩长度的倒数口径），不是应缩减的 token 比例。应改为“约 15.4%”；若想保留 18.2%，需说明是“压缩比相对基准增加 18.2%”，但这与“token 缩减”不是同一口径。
- [major] `src/content/handbook/apps/prompt/context/compression.md:15,160,273,307,335` — ACON 被反复标为“预印本，2025”（行 160 写“这些是预印本结果”，行 307/335 又在括号内注“版本页标注 ICML 2026”）。`sources.json` 该条 venue 为 ICML 2026、note“同行评议（ICML 2026）”，arXiv:2510.00615v3 Comments 也为“ICML 2026”。按证据等级应改为“同行评议（ICML 2026；arXiv 2025）”，不要再写“预印本”；若担心录用信息时效性，可写“arXiv 2025；版本页标注 ICML 2026”。
- 其余核对：成本公式盈亏平衡 $\rho^*>(c_t+c_c)/(c_t-c_c)$ 推导正确；示例 1 不压缩 0.0375、压缩后 0.0175、节省 53.3%、盈亏平衡 1.143（12.5% 缩减）、单位成本 0.0441→0.0213、准确率下界 39.7% 均正确；示例 2 的 20 倍压缩成本 0.0111、节省 70.4%、下界 25.2% 正确；示例 3 的 Manus 价格快照与 90%/50% 缓存成本 0.057/0.165、差额 0.108、10 万请求 10,800 美元正确（Manus 页面 2025-07-18 已核对，0.30 vs 3.00 美元/MTok 与 100:1 输入输出比一致）；示例 4 的 800/1,300 token、5/8 与 8/8 硬字段、单位成本 0.0141/0.0134/0.0165 正确；示例 5 的 20,460 token、10,960 token（减少 94.5%）、重读 28,800（14.4%）与 q=0.6 时 115,200 正确；自测 3 的 0.084/0.192/10,800 正确。LLMLingua（EMNLP 2023，最高约 20 倍，4 数据集）、LongLLMlingua（ACL 2024，NQ 约 4 倍更少 token、最高 +21.4%、LooGLE 成本 -94.0%、约 10K 提示 2-6 倍压缩延迟 1.4-2.6 倍）与 ACON（峰值 token -26%–54%、小模型最高 +46%）均与 arXiv 摘要一致。正文 21,586 非空白字符/11,471 汉字，显著超过 `content-brief.md` 的 7,000–11,000 字符与 2,500–4,000 汉字目标（下限满足）；内容不是空话，但建议主代理评估是否压缩以降低与相邻单元重复的风险。

### `app.prompt.context.rag-vs-long` RAG 与长上下文的取舍

- [major] `src/content/handbook/apps/prompt/context/rag-vs-long.md:118,263,295,323-324` — RULER 与 NoLiMa 被标为“预印本”（行 263 表内“RULER / NoLiMa（2024/2025，预印本）”，行 295 再次写“预印本，2024/2025”），与 `sources.json`/arXiv 的 COLM 2024、ICML 2025 同行评议状态不符；应改为同行评议并保留 arXiv 年份。
- [minor] `src/content/handbook/apps/prompt/context/rag-vs-long.md:310` — 自测 3 写“按示例假设 $\gamma=25{,}000$ 秒/秒”，单位应为“token/秒”（prefill 吞吐），否则量纲不成立。
- [minor] `src/content/handbook/apps/prompt/context/rag-vs-long.md:287` — 误区 6 引“上一单元公式”称“即使召回率从 0.92 提到 0.98，若使用率从 0.87 降到 0.60，端到端可从约 0.80 降到 0.59”。按 position 单元示例 4 的 $E[A]=R A_{\mathrm{use}}+(1-R)q$ 且 $q=0.10$ 复算：$0.92\times0.87+0.08\times0.10=0.8084\approx0.81$，不是 0.80（0.80 是忽略 $(1-R)q$ 或令 $q=0$ 的结果）；建议补写“$q=0$（或忽略无证据猜测项）时约 0.80”，或直接改成 0.81。这不影响“召回升、利用降会压低端到端”的结论。
- 其余核对：示例 1 的 $T_R=3{,}000$、$T_R+T_{\mathrm{ovh}}=3{,}200$、$C_{\mathrm{RAG}}=0.0166$、$C_{\mathrm{LC}}=0.306$（18.4 倍）、节省 0.2894、盈亏平衡 $c_{\mathrm{ret}}<0.2904$、50%/90% 缓存 0.171/0.063 与 20K 语料 0.0174 全部正确；示例 2 的 4.0 s 对 0.378 s、10.6 倍与 $3.87$ s 盈亏平衡正确；示例 3 的 0.774/0.854、$T_H=10{,}200$、$C_H=0.0376$、单位成本 0.0214/0.0440/0.34 正确；示例 4 的 0.81/0.729 与 $\sqrt{0.95}=0.9747$ 正确；示例 5 的全 RAG/全 LC/Self-Route 成本 0.0166/0.306/0.1150、准确率 0.781/0.90/0.8769、单位成本 0.0213/0.34/0.1311、97% 路由的 0.1211/0.8843 全部复算一致；自测 1（0.0176/0.606、34.4 倍、10 s 对 0.66 s、9.84 s）、自测 2（0.81、1.9 次、0.975）与自测 3（500K prefill 20 s、1.5 美元/请求、约 1,296 万美元/天）正确。成本—延迟—质量—可更新性框架与 Li 等 (EMNLP 2024)/OP-RAG 的边界说明准确。

## 3. 主题页发现

- `src/content/handbook/apps/prompt/reasoning.md` — 结构完整：问题与学习目标、知识树（4 单元分工表 + SVG 图）、技术演进主线、先修/关联/岗位路径、学习路线与可观察成果、研究前沿与开放问题、单元阅读顺序与检查方式均具备。图 1 的 SVG `viewBox="0 0 720 100"`、`title/desc`、`aria-labelledby` 与文本一致；全部 4 个单元均被链接且链接可解析；未发现把单元摘要拼接成主题页的问题。仅 `:53` “2024 年的 [ICLR 2024 研究]”有轻微重复措辞，属 nit，不构成阻断。
- `src/content/handbook/apps/prompt/context.md` — 结构完整（知识树表 + SVG 图、演进主线、先修/关联/岗位与边界、学习路线与成果、前沿与开放问题、阅读顺序与检查）；图 1 的 `viewBox 0 0 760 210`、`defs/marker`、`title/desc`、箭头与坐标合法，文本与正文一致；所有 4 个单元均被链接；边界段明确划分了 `sys.inf.kv`、`agt.harness.context`、`app.rag` 的职责。问题：
  - [major] `src/content/handbook/apps/prompt/context.md:69-70` 将 RULER、NoLiMa、ACON 标为“预印本”（详见各单元与第 6 节），需与单元同步改为同行评议（COLM 2024 / ICML 2025 / ICML 2026）。
  - [minor] `src/content/handbook/apps/prompt/context.md:51` “2025–2026 年的 RULER、NoLiMa、Context Rot、ACON 与 Manus 工程总结”中 RULER 为 2024 年工作，建议改为“2024–2025 年”。
  - [minor] 主题页 6,448 非空白字符，略高于 `content-brief.md` 的主题页目标（文中分别出现 3,000–6,000 与 3,000–5,000 两种表述；下限 2,500/800 汉字满足）；可压缩一段表述。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| `app.prompt.reasoning.cot` | 无 | 无 | 明确将采样/搜索/反思/分解与上下文、RAG、训练域分开；无越界 |
| `app.prompt.reasoning.decompose` | 无（理论定义有误，见 major） | 无 | 与 cot/search/reflection 的边界清楚；多跳检索归 `app.rag.agentic.multihop` 的说明充分 |
| `app.prompt.reasoning.search` | 无 | 无 | 与 cot 单链、reflection 反思边界清楚；机制归 `core.reasoning`；`apps.json` 中未绑定核心来源 `pal-2022`（数据补充项） |
| `app.prompt.reasoning.reflection` | 无 | 无 | 与 cot/decompose/search 边界清楚；验证器/内在自修正归 `core.reasoning.verifier`，无重复展开 |
| `app.prompt.context.window` | 无 | 无 | 位置细节与压缩细节分别交给 position/compression，截断预算与有效预算不越界；`apps.json` 的 unit sources 未列正文引用的 `chroma-context-rot`（数据补充项） |
| `app.prompt.context.position` | 无 | 无 | 与 window 预算、compression 压缩、rag-vs-long 总体取舍边界清楚；unit sources 未列正文引用的 `manus-context-2025`（数据补充项） |
| `app.prompt.context.compression` | 无 | 无 | 与 window/position/rag-vs-long 边界清楚；工件运行时/缓存机制归 `agt`/`sys` 说明充分；unit sources 未列正文引用的 `anthropic-context`/`longcontext-survey-2025`（数据补充项） |
| `app.prompt.context.rag-vs-long` | 无 | 无 | 与前三单元边界清楚；RAG 内部算法归 `app.rag.*`，KV/缓存归 `sys.inf.kv`；unit sources 未列正文引用的 `ruler-2024`/`nolima-2025`/`chroma-context-rot`/`lost-middle-2023`/`anthropic-context`（数据补充项） |

补充：
- 所有 8 个单元的知识点均实质覆盖，不是关键词点缀；每个单元均含问题动机、定义/符号/假设、推导或机制、手算示例、二维对比表、≥3 条误区/反例（实际 5–8 条）、2024+ 前沿（含来源类型）、5 道带答案要点的自测与覆盖边界段；`check-apps-topic` 的认知要素与结构检查无问题。
- 所有单元 `sources` 字段中的来源均在正文被引用；正文引用的前沿/补充来源多数未回填到 `apps.json` 的 unit `sources`。其中 `pal-2022` 是 `app.prompt.reasoning.search` keypoint 3 的核心来源，却被漏绑，建议主代理补入；其余属于可选数据维护。
- 跨单元重复（minor）：RULER / NoLiMa / Context Rot 的同一组数字和近似句式在 `context.md:69`、`window.md:15,303-304`、`position.md:15,249-250`、`rag-vs-long.md:118,295` 反复出现。虽未达到 `apps-audit.mjs` 的重复段落/28 字 shingle 告警，但建议非首次出现处改为引用对应单元，减少模板化复述。
- 长度（minor）：`context` 4 个单元非空白字符 15,311–21,696、汉字 8,292–11,471，超出 `content-brief.md` 的 7,000–11,000 字符与 2,500–4,000 汉字目标（下限满足）；内容充实、无空话，但与“目标长度”存在偏差，主代理可酌情压缩重复的基准数字段落。

## 5. 门禁输出

- `node scripts/check-apps-topic.mjs app.prompt.reasoning`：`count: 0`，`problems: []`。
  - `app.prompt.reasoning`：4,785 字符 / 1,834 汉字 / 0 公式 / 11 表格 / 0 代码块 / 20 sourceLinks / 25 internalLinks
  - `app.prompt.reasoning.cot`：10,500 / 5,245 / 76 / 24 / 1 / 18 / 21
  - `app.prompt.reasoning.decompose`：10,499 / 4,900 / 102 / 24 / 1 / 14 / 13
  - `app.prompt.reasoning.search`：10,478 / 5,185 / 112 / 24 / 1 / 14 / 15
  - `app.prompt.reasoning.reflection`：10,470 / 5,467 / 113 / 22 / 1 / 17 / 11
- `node scripts/check-apps-topic.mjs app.prompt.context`：`count: 0`，`problems: []`。
  - `app.prompt.context`：6,448 字符 / 2,684 汉字 / 0 公式 / 6 表格 / 0 代码块 / 13 sourceLinks / 22 internalLinks
  - `app.prompt.context.window`：16,447 / 7,818 / 116 / 41 / 1 / 17 / 19
  - `app.prompt.context.position`：15,311 / 8,292 / 141 / 34 / 1 / 17 / 12
  - `app.prompt.context.compression`：21,586 / 11,471 / 145 / 26 / 1 / 20 / 22
  - `app.prompt.context.rag-vs-long`：21,696 / 10,792 / 139 / 43 / 1 / 22 / 29
- 补充运行 `node scripts/apps-audit.mjs`：`warnings: 0`，未发现本范围重复段落或 28 字 shingle 重合告警；全局 `issues: 3` 均位于 `app.product.delivery`（缺主题页/两个单元证据标记），不在本次复核范围。注意：两项门禁均返回 `count: 0`，但无法捕获上述算术、理论定义和来源等级问题，仍需按第 6 节人工修复。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/apps/prompt/reasoning/search.md:67` — $A_3-p=p(2p-1)(p-1)$ 符号错误 — 改为 $A_3-p=p(2p-1)(1-p)$（或 $-p(2p-1)(p-1)$），并保留 $p>1/2$ 正增益结论。
2. [blocker] `src/content/handbook/apps/prompt/context/window.md:318` — 自测 2 的“12K 或 22 块以内”算错 — 12K 证据容量按每块 635 token 最多 18 块（11,430），改为“12K 或 18 块以内”；22 块需要 13,970 token。
3. [blocker] `src/content/handbook/apps/prompt/context/compression.md:320` — 盈亏平衡“约 18.2% 的 token 缩减”口径错误 — 改为“约 15.4%（$1-1/\rho^*$）”；18.2% 对应 $\rho^*-1$。
4. [major] 多个文件的来源等级误标：把同行评议论文写成“预印本” — RULER（COLM 2024）见 `context.md:69`、`window.md:15,303,333`、`position.md:15,230,249,276`、`rag-vs-long.md:118,263,295,323`；NoLiMa（ICML 2025）见 `context.md:69`、`window.md:15,304,334`、`position.md:15,231,250,277`、`rag-vs-long.md:118,263,295,324`；ACON（ICML 2026）见 `context.md:70`、`compression.md:15,160,273,307,335`。均改为“同行评议（COLM 2024 / ICML 2025 / ICML 2026；arXiv 相应年份）”。
5. [major] `src/content/handbook/apps/prompt/reasoning/reflection.md:188` — Self-Rewarding LMs 标为“预印本，2024”，实为 ICML 2024（arXiv:2401.10020v3 Comments 核实）— 正文改“同行评议（ICML 2024）”，同时修正 `src/data/knowledge/sources.json` 中 `self-rewarding-2024` 的 venue/note/type。
6. [major] `src/content/handbook/apps/prompt/reasoning/decompose.md:36-42`（及 `:13`）— 组合性差距定义误写为 $A_{\mathrm{sub}}-A_{\mathrm{comp}}$，与 Press et al. 的“所有子问题答对但整体未答对的比例”定义不符 — 改为论文口径（或明确差值仅为代理指标），必要时重写动机句与符号说明。
7. [minor] `cot.md:20,45,106`、`search.md:53,124`、`compression.md:47-51` — 成本公式省略 $10^{-6}$（或未统一每 token/每百万 token 单价口径）；算例本身正确，建议在公式或符号表显式换算并统一单位。
8. [minor] `search.md:39,240` — PAL 标为“同行评议，2022”，实际会议为 ICML 2023（PMLR v202 核实）；改为“同行评议（ICML 2023；arXiv 2022）”。
9. [minor] `reflection.md:153` — $V=0.30$ 时第 4 轮边际成本恰为 0.30 美元/额外成功，属无差异边界；改为 $V>0.30$ 或注明约等于边界。
10. [minor] `rag-vs-long.md:310` — “$\gamma=25{,}000$ 秒/秒”单位笔误，改为“token/秒”；`rag-vs-long.md:287` 的“约 0.80 降到 0.59”在上一单元公式（$q=0.10$）下应为 $0.8084\approx0.81$，请补 $q=0$ 假设或改为 0.81。
11. [minor] `context.md:51` — “2025–2026 年的 RULER…”日期表述不准确，改为“2024–2025 年”。
12. [minor] `decompose.md:97` — $\preceq$ 符号悬空（公式未使用），补充排序约束或删除定义。
13. [minor] 数据/篇幅维护：`apps.json` 的 `app.prompt.reasoning.search.units[].sources` 补入核心来源 `pal-2022`（可选补 `snell-2024-tts` 等前沿来源）；`window` 可补 `chroma-context-rot` 等正文已引来源。`context` 4 个单元（15,311–21,696 字符）与 `compression`/`rag-vs-long` 的 RULER/NoLiMa 重复数字段落可按目标长度压缩或改为跨单元引用。

## 7. 亮点与总体判断

- 这批单元整体质量高：几乎全部表格、手算示例、概率/成本公式、门槛与样本量均可复算通过；尤其 `cot` 的成本门槛、`search` 的 maj@k 表与 ToT/PAL/预算强制算例、`decompose` 的链式准确率与校验重试表、`reflection` 的 $S_T/E_T$ 边际成本表、`window` 的 32K 预算表与 p95/p99 尾部算例、`compression` 的压缩净成本/缓存成本模型、`rag-vs-long` 的成本—延迟—多跳召回—Self-Route 算例，推导完整、假设和单位多处主动写明“教学设定值而非厂商报价/论文结果”，是很好的可学习材料。
- 来源核验方面，RULER（17 模型/13 任务、32K 约一半）、NoLiMa（13 模型 11 个低于 50%、GPT-4o 99.3→69.7）、Context Rot（18 模型）、LLMLingua（最高约 20 倍、4 数据集）、LongLLMlingua（约 4 倍更少 token、+21.4%、LooGLE -94.0%、1.4–2.6 倍延迟）、ACON（-26%–54%、小模型 +46%）、Manus（100:1、0.30 vs 3.00 美元/MTok、2025-07-18、约 50 次工具调用）与 arXiv 摘要/官方页面一致；官方工程博客的引述也与原文相符。
- 总体判断：**需修复后复验，当前不建议直接验收**。本次共确认 **3 个 blocker、3 个 major**：3 个 blocker 均为算例/推导算术错误（`search.md:67` 符号、`window.md:318` 18/22 块、`compression.md:320` 15.4%/18.2%）；3 个 major 为同行评议来源等级误标（跨 6 个文件的 RULER/NoLiMa/ACON、以及 `self-rewarding-2024`）与 `decompose.md` 组合性差距定义不符。修复后建议重新运行两项 `check-apps-topic` 并按上述清单逐条复核；残余风险主要是 `context` 单元较长导致的跨单元重复、厂商价格快照（Manus 2025-07-18）需按部署时点更新，以及若干预印本前沿结果（s1、cot-faithfulness、ACON 等）后续版本可能变化，需持续按任务与模型版本复测。

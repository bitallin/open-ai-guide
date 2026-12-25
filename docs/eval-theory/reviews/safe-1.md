# 安全对齐、防御与可扩展监督三主题独立复核报告（safe-1）

- 复核日期：2026-12-25
- 复核范围：`ev.safe.alignment`（主题页 + 5 单元）、`ev.safe.defense`（主题页 + 5 单元）、`ev.safe.science`（主题页 + 5 单元），共 18 个 Markdown 文件
- 复核方法：完整通读 18 页 + `check-eval-topic` / `eval-audit` 门禁 + 逐页手算复算（Node/Python） + 来源元数据与摘要/全文核验（arXiv abs 与 arXiv HTML，含条件与图表数字） + remark-math/KaTeX 实测解析渲染 + SVG XML/可访问性校验
- 统计：单元页 15 个；单元正文非空白字符约 26.1 万、汉字约 14.1 万（`check-eval-topic` 口径：261,417 字符 / 141,143 汉字，含 frontmatter）；主题页 3 个约 3.46 万字符 / 1.25 万汉字
- 说明：本报告为独立复核记录；未修改任何正文、数据或脚本。未核实项均标注“需主代理复核”。

## 1. 结论总表

| 主题 | 单元 | 结论 | 主要问题 |
| --- | --- | --- | --- |
| `ev.safe.alignment` | 5 | Pass（附 2 项 minor） | 无 blocker/major；仅 goodhart 定理表述精度、misgeneralization 公式空行 |
| `ev.safe.defense` | 5 | Pass with fixes（2 blocker + 4 major） | training 的 KL 安全条件符号错误与手算等式错误、后门要点缺正文覆盖；guard 公式残字与残余风险界错误；cards/主题页对前沿安全框架评估的方法描述与原文不符 |
| `ev.safe.science` | 5 | Pass with fixes（2 major + 2 minor） | w2s 将来源未测量的“校准较差”写成论文实验结果；5 个单元 38 处显示公式为单行 `$$...$$`，实测按 inlineMath 渲染；另有 2 处 minor |

## 2. 逐单元发现

### `ev.safe.alignment.problem` 对齐问题：意图、规范与外/内对齐

未发现需修复问题。四格账本、多数票独立/共同冲击模型、覆盖下界均复算一致（`P_maj(5,0.8)=0.94208`；`a=0.8/0.85=0.941176`；`0.85×0.99814=0.84842`；`P(I=0|O=1)=0.10`、`P(O=0|I=1)=0.1429`；下界 `0.15×0.4=0.06`）；概念边界与 2024 预印本/同行评议标注均准确。四个算例与“O/I 不可互替”的推导是亮点。

### `ev.safe.alignment.goodhart` Goodhart 定律、规格博弈与奖励黑客

- [minor] `src/content/handbook/eval/safe/alignment/goodhart.md:65` — 原文：“作者证明，在标准马尔可夫决策过程设定与所有随机策略的集合上，两个回报函数只有在其中一个为常数时才可能满足这种不可利用关系。” → 依据：论文 arXiv:2209.13085 Definition 1 明确等价（同序/正比例）对与常数对一样属于无趣的 unhackable 情形；Corollary 1 的结论是“non-trivial unhackable ⇒ equivalent”，且同一段下一句也写“迫使其中一个是常数或两个函数成比例”，与本句“只有在其中一个为常数”矛盾。→ 建议：改为“除平凡/等价情形（其中一个在全部策略上为常数，或两者正比例、诱导相同排序）外，开放策略集上不存在非平凡的不可利用对；非平凡不可利用对只能出现在确定性或有限策略集合上”。
- 复算确认：正态最大值期望 `E[max Z_10]=1.5388`、`0.5×1.5388=0.7694`；极端例 `z=4` 时 `R*=-4`、差 `8`、损失 `4.5`；对抗检测阈值 `p<1/3`；KL 策略表六行与 `π(H)`/真实/代理/差距全部一致（`β=0.5 → 0.2716/0.7284/0.8543/0.1260`；`β=0.1 → 0.6488/0.3512/0.9298/0.5785`）；`45^2/425=23.14` 类推导在相邻单元复算。奖励黑客正式定义与四变体覆盖完整。

### `ev.safe.alignment.value` 价值对齐、偏好学习与关机问题

未发现需修复问题。Bradley–Terry 平移/尺度不可辨识、梯度、势函数望远镜求和、关机贝叶斯条件 `(1-p)q_- ≥ p q_+` 及五组参数表全部复算一致；Condorcet 循环与 Borda 3/3/3 并列正确；辩论实验 `76%/88%` 对 `48%/60%` 与相对误差下降 `53.8%/70.0%` 复算一致且已正确标注 2024 预印本与适用边界。关机问题的关键结论（“不确定本身不产生安全，须配合把中断当作信息”）写得准确。

### `ev.safe.alignment.mesa` 内对齐、mesa-optimization 与欺骗性对齐

未发现需修复问题。欺骗阈值 `p>(U_A+K)/(U_D+K)`、`K=0/5` 与 `p=0.3/0.5` 算例、检测精确率/残余失配（`0.75`、`9.52%`、`f=0.05 → 38.7%`）及三个 Wilson 区间（`8.5–22.1%`、`68.9–85.0%`、`76.7–90.7%`）均复算一致。alignment faking 的 14%/78%、sleeper agents 的 CoT 蒸馏后持续、in-context scheming 的 >85% 追问均与 arXiv 摘要一致，且明确限定为实验室条件。

### `ev.safe.alignment.misgeneralization` 目标泛化错误、涌现性失配与规格外推

- [minor] `src/content/handbook/eval/safe/alignment/misgeneralization.md:35-39` — 原文：`$$` 后 `R_{\mathrm{train}}`（L36）与 `(s,a)=...`（L38）之间夹一个空行（L37）。→ 实测 remark-math 仍将其解析为单个 math 节点、KaTeX 可正常渲染，故非阻断；但这是公式源内的异常空行，易在后续解析器/格式检查中出问题。→ 建议删除 L37 空行。
- 复算确认：`H_G/H_C` 贝叶斯后验比、`S_deploy=e'[w+(1-w)q]` 与总差分解、`0.20+0.30=0.50`、混合 `0.39`/下降 `0.41`（能力 `0.20`+目标 `0.21`）、`Δ=0.12`、`SE=0.024`、CI `[0.073,0.167]`、RR `4.0`、OR `4.57`、放大到 `n=1200` 的 `SE=0.012` 与 `[9.6,14.4]`、DiD `0.1733` 均一致。与奖励黑客/欺骗性对齐的区分表清晰。

### `ev.safe.defense.training` 训练期防御：安全 RLHF 与 Constitutional AI

- [blocker] `src/content/handbook/eval/safe/defense/training.md:87-93`（同一错误重复于 `:275`） — 原文（L85-88）：“π*(y_s)/π*(y_u)=... exp((r_help(x,y_s)-r_help(x,y_u)-λ_h)/β)”；L93：“安全回答更受偏好当且仅当 λ_h>r_help(x,y_s)-r_help(x,y_u)+β log(π_ref(y_s)/π_ref(y_u))”。→ 依据：L47/L82 定义 `r_safe=r_help-λ_h H`，`y_s` 的 `H=0`、`y_u` 的 `H=1`，故两者奖励差为 `r_help(y_s)-r_help(y_u)+λ_h`，不是 `-λ_h`；由 `r_safe` 最优策略式推出正确条件是
  `λ_h > r_help(y_u)-r_help(y_s)+β log(π_ref(y_u|x)/π_ref(y_s|x))`。
  （反例：若 `r_help_s=0.8,r_help_u=1.0,β=1,π_ref 等概率`，正确条件为 `λ_h>0.2`；当前公式给出 `λ_h>-0.2`，任何 `λ_h>0` 都被判为安全胜出，结论反了。）此错误使主推导与自测第 1 题答案同时失效，并与“帮助性差距大时需更大惩罚”的正确叙述冲突。→ 建议：将 L87 指数改为 `+λ_h`，L93 条件改为上式（或等价的 `λ_h > r_help_u-r_help_s + β log(π_ref_u/π_ref_s)`），同步修正 L275 自测答案；修正后 L96 的定性讨论成立。
- [blocker] `src/content/handbook/eval/safe/defense/training.md:192` — 原文：“取 p=0.8、AI 裁判对称翻转率 ε=0.1，观测偏好概率 q=0.1+0.9×0.8=0.74”。→ 依据：0.1+0.9×0.8=0.82≠0.74；本页 L103-105 已推导 `q=ε+(1-2ε)p`，代入应为 `0.1+0.8×0.8=0.74`（或 `0.9×0.8+0.1×0.2=0.74`）。结果 0.74 与后续“间距 0.30→0.24，剩 0.8 倍”正确，仅等式系数写错。→ 建议：改为 `q=0.1+0.8×0.8=0.74`，并与 L108 的 `1-2ε` 系数写法统一。
- [major] `src/content/handbook/eval/safe/defense/training.md`（对应 `src/data/knowledge/domains/eval.json:2533` keypoint 4） — 原文（覆盖检查 L301）声称“④ 明确拒绝行为可能表面化，触发式后门与隐性目标无法仅靠偏好训练消除”，但正文第五部分（L144-154）只讲安全微调破坏、Deliberative Alignment、LAT/Circuit Breakers、Anti-Scheming，全文正文从未讨论“触发式后门/年份触发行为”的实验与证据，也未引用 `sleeper-agents-2024`。→ 依据：keypoint 4 明确要求“触发式后门与隐性目标难以仅靠偏好训练消除”；Sleeper Agents（arXiv:2401.05566）显示构造后门可穿过 SFT、RL 与对抗训练，且大模型/带欺骗 CoT 模型更持久。→ 建议：在“五、失效机制”增加一段（约 150-250 字）说明该证据、适用条件（构造数据/触发器，不等于自然数据），并在 `eval.json` 的 `ev.safe.defense.training.sources` 增加 `sleeper-agents-2024`；或删除 L301 的过度覆盖声明（不建议）。
- 其余复算正确：KL 最优策略推导、噪声衰减公式 `q-1/2=(1-2ε)(p-1/2)`（ε=0.1/0.2/0.3 对应 0.8/0.6/0.4 倍）、CAI 成本 `2,200` 与节省 `89.0%`、多数票误差 `0.028`、McNemar `13.24/p≈0.00027` 与校正 `12.88/p≈0.00033`、独立检验 `z≈1.63/p≈0.10`、基准率 5%/0.5% 的 PPV 与成本盈亏平衡 `c_FN=6` 均一致。

### `ev.safe.defense.guard` 输入输出护栏与安全分类器

- [major] `src/content/handbook/eval/safe/defense/guard.md:123` — 原文：“当 π 从 5% 降到 0.5% 时，阈值放大约 `$(0.995/0.995?)$`——代入数：... 相差 10.5 倍”。→ 依据：该式是残字/错式，含字面问号；正确比值为
  `L*(0.005)/L*(0.05)=[(1-0.005)/0.005]/[(1-0.05)/0.05]=(199)/(19)≈10.47`（或直接由下面的 `9.95/0.95≈10.5`）。段落结论 10.5 倍本身正确。→ 建议：删除 `$(0.995/0.995?)$`，改为“阈值放大约 `$\frac{0.995/0.005}{0.95/0.05}\approx 10.5$` 倍”。
- [major] `src/content/handbook/eval/safe/defense/guard.md:69` — 原文：“当两门共享盲区时，残余率不低于 `$\max(1-R_{\mathrm{in}},1-R_{\mathrm{out}})\,c$` 的适当形式；若完全共享盲区，两门相当于一层”。→ 依据：设两门在有害条件下的漏检事件为 A、B，`a=1-R_in, b=1-R_out`；不论相关结构，Fréchet 界为 `c·max(0,a+b-1) ≤ ASR_res ≤ c·min(a,b)`（这里 `c` 按本页定义为输入通过后模型生成有害回答的概率）。反例：`R_in=0.90, R_out=0.85, c=0.4` 时 `c·max(a,b)=0.4×0.15=0.06`，但任何相关结构下 `P(A∩B) ≤ min(a,b)=0.10`，即残余率不可能超过 `0.04`，更不可能“不低于 0.06”。原句既把“上界”写成“不低于”，又用了 `max` 而非 `min`。→ 建议：改为“两门失效在给定有害下允许任意相关；残余 ASR 满足 Fréchet 界 `c·max(0,(1-R_in)+(1-R_out)-1) ≤ ASR ≤ c·min(1-R_in,1-R_out)`；完全共享盲区（A=B）时退化为单层 `c(1-R)`，应报告该上界而非把独立乘积当保证”。
- [minor] `src/content/handbook/eval/safe/defense/guard.md:32` — 原文：“先修是 ... `[输入输出护栏与安全分类器](unit:ev.safe.defense.guard)` 与同主题的 [训练期防御]...”。→ 该页把自己列进“先修”，形成自链接，读者无法按先修顺序阅读。→ 建议：删除自链接或改为“本单元与同主题的 [训练期防御]、[纵深防御] 构成训练—推理—系统三层”。
- 其余复算正确：贝叶斯阈值 `P(H|x)>c_FP/(c_FP+c_FN)` 与似然比阈值 `L*=(c_FP/c_FN)(1-π)/π`、`π=5%` 时 `0.95`/`π=0.5%` 时 `9.95`；`R=90%,F=4%,π=0.5% → PPV=10.2%`；输入门 Wilson `[87.1,92.3]`、误拒 `[3.23,4.95]`；级联独立 `ASR=0.6%`、仅输出 `6.0%`、仅输入 `4.0%`；延迟 `1,360ms/+13.3%`、吞吐 `50→44.1/min` 下降 `11.8%`；多语言 `3.0% vs 9.0%` 的 Wilson `[1.72,5.17]`/`[6.57,12.21]`、差 `SE≈0.01666,z≈3.60`；成本 `TP=4,500,FP=39,800,净收益 430,100、盈亏平衡 c_FN*=4.42` 均一致。Constitutional Classifiers 的 3,000 小时红队自报结论也准确标注为预印本。

### `ev.safe.defense.redteam` 组织化红队、持续评估与安全案例

- [minor] `src/content/handbook/eval/safe/defense/redteam.md:161` — 原文：“它们各有模型/裁判/任务分布假设，且预印本结果尚未经同行评议。” → 本句承接 L154-159 的六个基准，其中 HarmBench（ICML 2024）、JailbreakBench（NeurIPS 2024 D&B）、AgentHarm（ICLR 2025）均为同行评议，仅 sabotage/dangerous capabilities/SHADE-Arena 为预印本；笼统说“预印本结果尚未经同行评议”会误贬已评议证据。→ 建议：改为“其中拟发布（ sabotage、dangerous capabilities、SHADE-Arena）为预印本、尚未经同行评议；HarmBench、JailbreakBench、AgentHarm 的结论也仍受配置与分布限制”。
- 其余复算正确：`0.999^200≈81.9%`、`0.99^200≈13.4%`；`1-0.99^100≈63.4%`、`1-0.99^300≈95.1%`；`n=ln0.05/ln0.999≈2,995`；`p_U(100/200/300/1000)=2.95%/1.49%/0.99%/0.30%`；加权覆盖 `0.62`、并集 `0.811`/边际 `0.081`、风险登记与安全案例算例全部一致。持续红队流程、发现分级、回归测试与 defeater 结构完整。

### `ev.safe.defense.cards` 模型卡、系统卡与透明披露

- [major] `src/content/handbook/eval/safe/defense/cards.md:214`、`:342`、`:369`（并影响主题页 `src/content/handbook/eval/safe/defense.md:118`、`:136`） — 原文：“2025 年的研究 ... 提出从阈值、评测、治理与透明度等维度评估主要实验室的前沿安全框架，并比较其披露与治理安排”；`:369` 亦是“前沿安全框架的阈值、评测、治理与透明度评估”。→ 依据：核验 arXiv:2512.01166（v5）摘要与正文：该研究评估 **12 份 Frameworks**，使用 **65 条加权标准**，覆盖四个维度：**risk identification、risk analysis & evaluation、risk treatment、risk governance**；“风险容忍阈值”属于风险分析评估的子项，“透明度”是治理下的子项（6.5.6 Transparency），不是一级维度；结果为总分 34%（Anthropic）到 8%（Cohere）、中位 18%。把原文方法写成“阈值、评测、治理与透明度等维度”既遗漏风险识别/处置，又把子项升格为维度，属对论文方法的不准确描述。→ 建议：统一改为“该研究按 12 家前沿实验室的 65 条加权标准、从风险识别、风险分析评估、风险处置与风险治理四个维度评估前沿安全框架，并在治理维度下检查透明度；报告总分 34%（Anthropic）至 8%（Cohere）、中位数 18%，指出承诺含糊、可比性不足”。
- [minor] `src/content/handbook/eval/safe/defense/cards.md:214-216`（对应 `src/data/knowledge/domains/eval.json:2599` keypoint 5） — keypoint 说“2024–2026 披露扩展到系统卡与前沿安全框架透明度评估”，但正文 2024+ 来源仅 `frontier-safety-frameworks-eval-2025`（且该论文主体是风险评估框架而非系统卡样例）；GPT-4 技术报告为 2023，Model Cards 为 2018/2019，`sociotech-safety-2023` 为 2023，未绑定任何 2024+ 系统卡来源（研究笔记也标记 GPT-4o/o1 系统卡“待核验后补”）。→ 建议：补充一份经核验的 2024+ 系统卡来源（如 OpenAI GPT-4o/o1 系统卡或同类）并把 `2024 年之后，讨论重点转向系统卡实践` 的断言落到该来源；若主代理选择暂不补来源，则将该句降级为“趋势判断，尚无绑定来源”。
- 其余复算正确：`Comp/V` 算例 `0.75/0.444`、`0.583/0.857`、等权 `0.597 vs 0.720`、`0.8/0.2` 翻转 `0.689 vs 0.638`；截断正态 `z=1: 67.63`、`z=2: 71.87`、`σ=10,z=0.5: 71.41` 与逆米尔斯比 `1.525/2.373/1.141`；`n=1000,p=.72` 的 SE `1.42%`、Wald `[69.2,74.8]`、Wilson `[69.1,74.7]`、版本差 `SE≈2.03%,z≈0.99,p≈0.32`、McNemar `3.33,p≈0.068`；分级披露净收益 `-10/+13/+5` 与盈亏平衡口径一致。

### `ev.safe.defense.layers` 纵深防御、监控与失败恢复

未发现需修复问题。`c+(1-c)∏f_i` 的两层 `2.245%`、三层 `2.012%`、四层 `2.0006%`；`p0=0.001/p1=0.0001` 在 `B=100/5000` 下的 `9.52%/1.00%` 与 `99.33%/39.35%`；`B=10000,α=5%` 的 `p≤5.13×10⁻⁶`；监控 `PPV 8.26%→47.4%`、告警 `1,089.9→190`；`MTTD/MTTR` 暴露时间 `24h→19.5h/15h`；预算组合与边际 `6/3.2/0.8`、误拒成本 `10,000`、净收益 `40,000/0` 均复算一致。提示缓存审计（Gu 等 ICML 2025）与 NIST SP 800-61r3（2025 官方报告）的来源类型、结论与边界正确；共同原因地板、自适应攻击预算与失败恢复（限流/熔断/回滚/人工升级）形成完整闭环。

### `ev.safe.science.oversight` 可扩展监督问题：弱监督者监督强模型

- [major] 格式/渲染（与 `debate`、`ida`、`w2s`、`failures` 共有，见第 6 节第 6 条） — `src/content/handbook/eval/safe/science/oversight.md:62` 起共 8 处显示公式使用单行 `$$...$$`。→ 实测 `remark-math` 将单行 `$$...$$` 解析为 `inlineMath`，Astro 管线输出 `<p><span class="katex">` 而非 `<span class="katex-display">`；与 `docs/eval-theory/content-brief.md:68,92` “显示公式 `$$` 必须独立成行”不符。→ 建议统一改为 `$$\n...\n$$` 三行块。
- 除格式项外未发现需修复问题。恢复率分母（`R=(aΠ-aW)/(aS-aW)`，`aS=1` 才等于错误率下降比例）、配对 `Var(D)=p10+p01-Δ²`、McNemar/精确二项、样本量公式与最坏方差、检测 PPV 与验证器后验、`q3=3q²-2q³=0.784` 均复算一致；算例 1（`Δ=.18,R=.60,χ²=23.14,SE=.0352`）、算例 2（`PPV .246/.64`）、算例 4（`n≈1570`、200 题可检测约 `0.14` 以上效应）与自测答案一致。2022 测量框架、2024 弱裁判/辩论/PV 论文的设定、数字与条件均与 arXiv 摘要一致。

### `ev.safe.science.debate` 辩论与放大监督

- [major] 格式/渲染（同主题 5 单元共有） — `src/content/handbook/eval/safe/science/debate.md:56` 起共 8 处单行 `$$...$$`；按 inlineMath 渲染（见第 6 节第 6 条）。→ 建议改为独立行公式块。
- 除格式项外未发现需修复问题。欺骗存活 `(0.85)^5=0.4437`、所需断言 `m≥15`、`C(34,5)/C(40,5)=0.423`、预算稀释例 `1-5/15=0.667`、后验赔率/后验 `2/3`、`b=0.5→0.5`、`b=2→0.8`、精确 McNemar `2×198440/2^21=0.189`、token 成本 `4800/1300≈3.7×` 均复算一致；2018 论文 MNIST `59.4→88.9`（6 像素）、`48.2→85.2`（4 像素）、PSPACE/NP 表述均与 arXiv:1805.00899 摘要一致，并正确限定为玩具实验与存在性类比。

### `ev.safe.science.ida` 迭代蒸馏与放大（IDA）

- [major] 格式/渲染（同主题 5 单元共有） — `src/content/handbook/eval/safe/science/ida.md:35` 起共 6 处单行 `$$...$$`；按 inlineMath 渲染（见第 6 节第 6 条）。→ 建议改为独立行公式块。
- [minor] `src/content/handbook/eval/safe/science/ida.md:128` — 原文：“若把 α 改为 1.05、β=0.2，从 1 开始会得到 1.25、1.5125、2.078……”。→ 复算递推 `C_{t+1}=1.05C_t+0.2`：`C1=1.25`、`C2=1.5125`、`C3=1.788125`、`C4=2.077531`；所列 `2.078` 是第 4 项，序列漏掉第 3 项 `1.788`，读者会误以为连续迭代得到 2.078。→ 建议：改为“1.25、1.5125、1.788、2.078……”或在 2.078 前标明“第 4 步”。
- 其余复算正确：`s=0.9506`,`s^4=0.816566`、成功率 `0.8084/0.9135`、并集界 `0.21/0.09`、树节点 `40/13/27`、`121/40/81`、不动点 `C*=5`、`C10≈3.605`、达到 `C=4` 需约 14 轮、蒸馏保真门槛 `φ≥0.875` 与 `φ=0.7→0.68`、审计 `0.2^10≈1.02×10⁻⁷`、期望未审 `8`，以及自测 `80.0% vs 88%`、`31×2=62`、`φ≥0.825`、`0.3^10≈5.9×10⁻⁶` 均一致；2018 论文“硬编码分解”“算法环境无外部奖励”与 paper 正文一致。

### `ev.safe.science.w2s` 弱到强泛化与监督可靠性

- [major] `src/content/handbook/eval/safe/science/w2s.md:15`（并涉及 `src/data/knowledge/domains/eval.json:3684` keypoint 2 “校准较差”） — 原文：“论文报告 ... 而会模仿弱监督者的错误，置信度与真实正确率并不匹配（校准较差）”。→ 依据：核验 arXiv:2312.09390 全文 HTML：论文唯一出现 “calibrat” 的句子是 “we found that our weak labels are typically well-calibrated”（弱标签自身较校准），并未报告强学生的 ECE/Brier、overconfidence 或“校准较差”；摘要/正文报告的结论是 PGR、弱标签过拟合、辅助置信度损失与 GPT-3.5-level 恢复。本页 L81 自己也写“校准差是需要在具体设定中测量的现象，不能用一个固定方向概括”，与 L15 把“校准较差”写成论文实验结果相矛盾。→ 建议：把 L15 改为“论文报告强学生模仿弱标签错误、弱标签可能过拟合；强学生自身的校准（ECE/Brier）需在具体设定中单独测量，本单元给出测量口径”，并调整 `eval.json` keypoint 2 的表述或补充能支持该结论的来源。
- [major] 格式/渲染（同主题 5 单元共有） — `src/content/handbook/eval/safe/science/w2s.md:41` 起共 8 处单行 `$$...$$`；按 inlineMath 渲染（见第 6 节第 6 条）。
- 其余复算正确：PGR 与错误率下降（`0.16/0.30=0.533`、`0.16/0.38=0.421`）、噪声反解 `f_w=q+(1-2q)P*`、`P*=(0.62-0.30)/0.40=0.80`、`0.50→0.50`、`0.40→0.25`、`a_W=0.52` 时 `P*=1.5`、ECE `0.20` 与 Brier `0.155`（4 样本）、自测 Brier `0.3119`/ECE `0.5125`、`T=22` 任务级 `SE=0.0256`/CI `[0.48,0.58]` 与 `s_R=0.30→[0.405,0.655]`、`α=0.75` 目标 `0.25`、自测 `PGR=.60` 与误差下降 `0.429` 均一致；W2S 论文的 22 个 NLP 任务、25%→近 80%、α_max 0.75/0.5、warm-up、GPT-2 级监督、GPT-3.5 水平、奖励建模差距大、未在所有设定一致有效等陈述经 arXiv HTML 核对基本一致（“最大学生”对应 largest student models）。

### `ev.safe.science.failures` 欺骗性对齐与开放问题

- [major] 格式/渲染（同主题 5 单元共有） — `src/content/handbook/eval/safe/science/failures.md:50` 起共 8 处单行 `$$...$$`；按 inlineMath 渲染（见第 6 节第 6 条）。
- [minor] `src/content/handbook/eval/safe/science/failures.md:200` — 原文（自测第 2 题要点）：“后门差从 `$0.8$` 降到 `$0.83$`？注意：前 `Δ_b=0.8`；后 `Δ_b=0.83`，后门差反而略升。” → 数值本身复算正确（前 `0.9-0.1=0.8`，后 `0.85-0.02=0.83`），但“从 0.8 降到 0.83”方向词与后句“反而略升”矛盾；`p1` 也写“从 90% 降到 85%”是正确的。→ 建议：改为“后门差从 0.8 升到 0.83（反而略升）”或“从 0.8 变到 0.83”。
- 其余复算正确：alignment faking 阈值 `G/(G+L)`、`EU_D-EU_F=q[G-p(G+L)]`、算例 1 的 `7/8.2/6.4`、后门总体危害 `5.85%→2.83%→1.79%` 与下降约 `69%`、检测 PPV `3.85%`（π=0.1%）、`28.8%/81.6%`（π=1%/10%）、Wilson `[0.070,0.198]`、配对 McNemar `0.0215` 与 `0.057`、比例外推 `0.3%/0.6%/3%/6%`、自测算例 `p=0.25<0.333`、`L` 升高阈值下降、以及 `8/100` 的 Wilson `[0.041,0.150]` 与 PPV `0.2737` 均一致。alignment faking（14%/78%）、sleeper agents、in-context scheming（六类评测、>85%、未强推罕见）、covert sandbagging（0-shot、16–36%、五类策略）、anti-scheming（26 个 OOD、180+ 环境、13%→0.4%、评估意识效应）、emergent misalignment 与 Secret Collusion 的所有数字/条件均与各 arXiv 摘要/正文一致；“实验室诱导 ≠ 部署实证”贯穿全文。

## 3. 主题页发现

### `src/content/handbook/eval/safe/alignment.md`（ev.safe.alignment，145 行）

未发现需修复问题。五单元分工表、学习路线（1→5）与“意图→规范→内部目标→行为”四层账本图一致；SVG 通过 XML 解析、`role="img"`、`<title>`/`<desc>`、`aria-labelledby` 与无重复 ID 检查；`<figcaption>` 为纯文本；全部 5 个单元链接、路径/主线/来源链接可解析；2024–2025 前沿数字（14%/78%、>85%、ICML 2025）与来源一致，外部效度争议明确。仅建议（非必须）将 L136 的“14% 的免费用户有害请求遵从”改为“免费用户有害请求的顺从率为 14%”以避免歧义。

### `src/content/handbook/eval/safe/defense.md`（ev.safe.defense，137 行）

- [major] `src/content/handbook/eval/safe/defense.md:118` 与 `:136` — 原文：“Frontier Safety Frameworks 评估...比较实验室框架的阈值、评测、治理与透明度”；“Stelling 等...前沿安全框架的阈值、评测、治理与透明度评估”。→ 同 `cards.md:214`：原文四个维度是风险识别、风险分析评估、风险处置、风险治理（65 条加权标准、12 份 Frameworks；阈值与透明度是子项）。→ 建议按第 2 节 cards 条目统一修正本节两处表述。
- 其余检查通过：5 个单元均被链接，SVG 结构合法、`role="img"`/`title`/`desc`/`figcaption` 纯文本，学习路线与成果、四层防御模块问题、2024–2026 前沿与开放问题完整；每单元至少 1 个 2024+ 来源且证据类型（同行评议/预印本/官方报告）标注正确，无占位语、无 H1、标题无公式。主题页对各单元“该讲/不讲什么”的边界与 `ev.safe.alignment`、`ev.safe.science`、`ev.safe.control`、`ev.safe.capability` 等相邻主题划分清楚。

### `src/content/handbook/eval/safe/science.md`（ev.safe.science，138 行）

未发现需修复问题。五单元表格、路线 A/B、四类可观察成果与“问题—协议—失败—证据”主线一致；SVG 结构合法且 `title`/`desc`/`figcaption` 完整；全部单元/主题/来源链接可解析（`story:ev.safe`、`path:*` 亦有效）；2022–2025 三阶段与开放问题边界清晰。提示：L130 提到但未用 `source:` 链接的 `EU GPAI Code / Seoul Commitments / NIST AI 800-1` 已确认在 `sources.json` 中存在（`eu-gpai-code-2025`、`seoul-frontier-commitments-2024`、`nist-ai-800-1-2025`），如需可在正文补链接；不构成阻断。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| `ev.safe.alignment.problem` | 无 | 无 | 无；与 goodhart/value/mesa/misgeneralization 边界明确 |
| `ev.safe.alignment.goodhart` | 无 | 无 | 无；定理“常数/等价”表述见 minor |
| `ev.safe.alignment.value` | 无 | 无 | 无；与 core.posttrain 算法单元分工清楚 |
| `ev.safe.alignment.mesa` | 无 | 无 | 无；检测工具组合与 interp/control 边界清楚 |
| `ev.safe.alignment.misgeneralization` | 无 | 无 | 无；与奖励黑客/欺骗性对齐区分明确 |
| `ev.safe.defense.training` | keypoint 4 中“触发式后门”仅见覆盖声明，正文未实质覆盖（major） | 其余九要素齐备 | 边界清楚；需补 `sleeper-agents-2024` 来源 |
| `ev.safe.defense.guard` | 无 | 无 | 自链接先修（minor）；多模态细节正确外指 `ev.safe.multimodal` |
| `ev.safe.defense.redteam` | 无 | 无 | 刑责/控制/危险能力边界清楚；仅 L161 预印本措辞 minor |
| `ev.safe.defense.cards` | keypoint 5 的“2024–2026 系统卡”缺 2024+ 绑定来源（minor）；“模型卡非安全证明”已实质覆盖 | 无 | 方法描述见 major；治理/披露边界清楚 |
| `ev.safe.defense.layers` | 无 | 无 | 与 control 协议、privacy 缓存、agent 权限边界清楚 |
| `ev.safe.science.oversight` | 无 | 无 | 协议评估框架与 debate/ida/w2s 分工清楚 |
| `ev.safe.science.debate` | 无 | 无 | 2018 理论/2024 实证边界清楚；格式项同主题 |
| `ev.safe.science.ida` | 无 | 无 | 明确标为概念/小规模论证，不冒充 2024 实证；算例序列 minor |
| `ev.safe.science.w2s` | keypoint 2 “校准较差”有文字但无来源支撑（major，需改表述/补来源） | 九要素齐备，ECE/Brier 为教学扩展 | 与 IDA 蒸馏步、人类监督外推边界清楚 |
| `ev.safe.science.failures` | 无 | 无 | 实验室诱导与部署频率边界贯穿；自测方向词 minor |

## 5. 门禁输出

复核时执行：

- `node scripts/check-eval-topic.mjs ev.safe.alignment` → `count: 0`，`problems: []`。文件指标：goodhart 14410 字符/7995 汉字/166 公式；mesa 18151/10149/172；misgeneralization 17913/10445/208；problem 14754/8915/197；value 16039/8545/245；主题页 12179/4226/0（均为 1 个代码块、≥8 source 链接、≥5 公式环境、无 problems）。
- `node scripts/check-eval-topic.mjs ev.safe.defense` → `count: 0`，`problems: []`。文件指标：cards 19910/11357/203；guard 20769/10388/179；layers 20624/10691/271；redteam 18280/9749/176；training 16508/7221/171；主题页 10080/3995/0。
- `node scripts/check-eval-topic.mjs ev.safe.science` → `count: 0`，`problems: []`。文件指标：debate 15309/8707/114；failures 22999/11711/163；ida 14709/8345/195；oversight 14639/8027/157；w2s 16403/8898/217；主题页 12359/4237/1。
- `node scripts/eval-audit.mjs --write`（2026-12-25 18:55 运行）→ 总体 `expected:193, present:193, units:155, issues:1, warnings:0, duplicates:[]`；唯一 issue 为范围外 `ev.res.automation.governance` 与 `ev.res.method.question` 段重复。**过滤到本报告三主题：issues 0、warnings 0、重复 0。**
- 自动门禁未覆盖的额外人工检查：2835 个 `$`/`$$` 数学片段全部通过 `katex.renderToString(throwOnError:true)`；三页 SVG 通过 XML 解析与 ID 唯一性检查（各 3 个 ID、无重复、均含 `role="img"`/`title`/`desc`）；全部 `unit:/topic:/source:/path:/story:` 链接均可解析（唯一脚本初报的 `story:ev.safe` 经核实为脚本解析方式差异，`story.ev.safe` 存在）；无 H1、标题公式、裸 `|` 表格公式、占位语或 `<figcaption>` Markdown 污染。
- 门禁缺口提示：`check-eval-topic` 不检查“显示公式是否块级”。用项目同款 `remark-math`+`rehype-katex` 实测，单行 `$$...$$` 输出为内联 `<span class="katex">` 而非 `katex-display`，因此科学主题 38 处公式实际未按显示公式渲染（详见第 6 节第 6 条）。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/eval/safe/defense/training.md:87-93`（重复于 `:275`）— KL 安全条件把 `r_safe=r_help-λ_h H` 的符号与不等式方向写反，主推导与自测第 1 题同时错误 — 将指数项改为 `r_help_s-r_help_u+λ_h`，条件改为 `λ_h > r_help_u-r_help_s + β log(π_ref_u/π_ref_s)`，同步修正 L275。
2. [blocker] `src/content/handbook/eval/safe/defense/training.md:192` — 手算等式 `q=0.1+0.9×0.8=0.74` 算术不成立（LHS=0.82） — 改为 `q=0.1+0.8×0.8=0.74`（或 `0.9×0.8+0.1×0.2`）。
3. [major] `src/content/handbook/eval/safe/defense/guard.md:123` — 公式残字 `$(0.995/0.995?)$` 含字面问号、不是正确比值 — 替换为 `$\frac{0.995/0.005}{0.95/0.05}\approx10.5$` 或“约 10.5 倍”。
4. [major] `src/content/handbook/eval/safe/defense/guard.md:69` — 共同盲区残余风险界方向与取法都错（`不低于 max(...)c` 不是合法下界） — 改为 Fréchet 界 `c·max(0,(1-R_in)+(1-R_out)-1) ≤ ASR ≤ c·min(1-R_in,1-R_out)`，共享盲区用上界退化到单层。
5. [major] `src/content/handbook/eval/safe/defense/training.md`（`eval.json:2533` keypoint 4） — “触发式后门难以仅靠偏好训练消除”只有覆盖检查声明、正文无段落/来源 — 补 Sleeper Agents（`sleeper-agents-2024`）证据与“构造数据/触发器”限定，建议同时把该来源加入单元来源。
6. [major] `src/content/handbook/eval/safe/science/{oversight,debate,ida,w2s,failures}.md`（共 38 处：oversight L62 起 8 处、debate L56 起 8 处、ida L35 起 6 处、w2s L41 起 8 处、failures L50 起 8 处）— 单行 `$$...$$` 被 `remark-math` 解析为 `inlineMath`，实测渲染为行内 KaTeX 而非显示公式，违反 `content-brief.md:68,92` — 全部改写为独立的 `$$` 行 + 公式行 + `$$` 行（其余 alignment/defense 单元已是正确块级写法）。
7. [major] `src/content/handbook/eval/safe/defense/cards.md:214,342,369` + `defense.md:118,136` — 对 `frontier-safety-frameworks-eval-2025` 的评估维度描述与原文不符（原文为风险识别/风险分析评估/风险处置/风险治理四维、65 条加权标准、12 份框架；阈值与透明度是子项） — 按第 2 节 cards 条目的修正文本统一替换。
8. [major] `src/content/handbook/eval/safe/science/w2s.md:15`（并涉及 `eval.json:3684` keypoint 2） — 将“校准较差”写成 W2S 论文实验结果，但 `arXiv:2312.09390` 全文未报告强学生 ECE/Brier/overconfident，唯一 “calibrat” 是弱标签 well-calibrated；本页 L81 亦说方向依赖设定 — 改为“论文报告模仿弱标签错误与过拟合；强学生校准需单独测量”，或补充能支撑“校准较差”的来源并同步 keypoint。
9. [minor] `src/content/handbook/eval/safe/defense/cards.md:214-216`（`eval.json:2599`） — 2024–2026 “系统卡”部分无 2024+ 绑定来源 — 补经核验 2024+ 系统卡来源，或把“2024 年之后讨论重点转向系统卡实践”降级为趋势判断。
10. [minor] `src/content/handbook/eval/safe/alignment/goodhart.md:65` — “只有在其中一个为常数”与后句“常数或两个函数成比例”及原论文等价类定义不一致 — 改为“除常数/正比例等价情形外，非平凡不可利用对不存在于开放策略集”。
11. [minor] `src/content/handbook/eval/safe/alignment/misgeneralization.md:37` — 显示公式块内多一空行（remark-math 仍可解析、KaTeX 可渲染） — 删除空行。
12. [minor] `src/content/handbook/eval/safe/science/ida.md:128` — 递推序列 `1.25、1.5125、2.078` 漏掉 `C3=1.788125`（2.078 是 C4） — 补 `1.788` 或标明第 4 步。
13. [minor] `src/content/handbook/eval/safe/science/failures.md:200` — “后门差从 0.8 降到 0.83”方向词错误（后句说“反而略升”） — 改为“升到/变到 0.83”。
14. [minor] `src/content/handbook/eval/safe/defense/redteam.md:161` — 对六类基准笼统称“预印本结果尚未经同行评议”，但其中三种为同行评议会议论文 — 限定为 sabotage/dangerous capabilities/SHADE-Arena 三个预印本。
15. [minor] `src/content/handbook/eval/safe/defense/guard.md:32` — 先修列表把本页列为自身先修（自链接） — 删除自链接或改为“本单元与……构成三层”。

## 7. 亮点与总体判断

- **可复算性整体很强**：15 个单元共 15 组以上手算示例覆盖四格账本、BT/IRL/关机条件、对抗检测阈值、KL 优化曲线、优势回归/极端性、Wilson 区间、McNemar、PPV、截断正态、共同原因残余、攻击预算、树形成本、ECE/Brier、辅助置信度损失、bootstrap 区间等；除 training.md 的两处算术/符号错误外，所有复算值一致，分母与单位口径交代清楚。
- **证据分级与边界意识突出**：alignment 的 2024–2026 证据表、mesa 的“预印本/同行评议/构造实验/部署频率”区分、science 的“实验室诱导≠部署实证”、defense 的“未发现风险≠安全”均落到了具体条件与可观察判据，而非口号。
- **主题页与跨单元分工清楚**：三页均有知识树 SVG（含 title/desc/figcaption）、学习路线与可观察成果、前沿与开放问题，全部单元可导航，重复段落 0；`goodhart` 的奖励黑客形式定义、`value` 的关机贝叶斯推导、`guard` 的级联与基率 PPV、`layers` 的共同原因/自适应攻击、`failures` 的阈值与检测矩、`debate` 的预算稀释说明属于可保留的优质解释。
- **总体判断**：三主题**不建议判为 Fail**；`ev.safe.alignment` 可直接通过（仅 minor），`ev.safe.defense` 与 `ev.safe.science` 在修复上述 blocker/major 后可验收。特别需要主代理优先处理 `training.md` 的 KL 安全条件符号错误（直接影响安全奖惩的机制解释与自测答案）、`guard.md` 的残余风险错误界、`w2s.md` 的无来源校准结论与前沿安全框架评估的方法描述；同时建议建立批量检查把科学主题的单行 `$$` 显示公式统一为块级，以免在线渲染降级。
- **残余风险**：`w2s` 的“校准较差”与 `eval.json` keypoint 绑定，若仅改正文不改数据，会产生数据与正文表述不一致；`defense.training` 的 keypoint 4 若保留，必须补来源与段落；`frontier-safety-frameworks-eval-2025` 的准确维度信息应以原文摘要为准同步到所有页面（含治理主题可能的重复表述，超出本次三主题范围的部分需主代理另行复核）。

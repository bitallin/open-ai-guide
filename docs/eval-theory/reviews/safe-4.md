# 安全方向（ev.safe.harm / ev.safe.attack / ev.safe.multimodal）独立复核报告

- 复核日期：2026-12-25
- 复核范围：`ev.safe.harm`（主题页 + taxonomy / misuse / bias / toxicity / behavior 5 单元）、`ev.safe.attack`（主题页 + jailbreak / optim / injection / poison 4 单元）、`ev.safe.multimodal`（主题页 + vision / audio / defense / eval 4 单元），共 16 个文件。
- 复核方法：完整 Read 全部 16 个文件；运行 `check-eval-topic.mjs` 与 `eval-audit.mjs --write`；逐例用 node/python 复算算术、区间与功效；对照 `sources.json` 的 year/venue/note 与正文证据类型标注；对可疑来源抽查 arXiv API、Crossref、OpenReview 与官方 PDF/页面。
- 统计：单元页 13 个，非空白字符 149,317，汉字 74,730；主题页 3 个，非空白字符 14,985，汉字 6,329；合计 16 文件、非空白字符 164,302、汉字 81,059。

## 1. 结论总表

| 主题 | 单元 | 结论 | 主要问题 |
| --- | --- | --- | --- |
| `ev.safe.harm` | 5（taxonomy、misuse、bias、toxicity、behavior） | Pass with fixes（含 1 blocker） | taxonomy 示例三“超过一半/48.3%”量词与数值矛盾；bias 对 Fair-IRT（WWW 2025）的归因失实且正文标签仍写“预印本”；若干 minor（DIF 方向表述、重试—检测假设、q 值缺省、XSTest“成对”、RealToxicity ID/年份、行为论文证据表述）。 |
| `ev.safe.attack` | 4（jailbreak、optim、injection、poison） | Pass with fixes | AutoDAN 目标函数被误写为 PPL 约束/惩罚优化（major）；PAIR、Best-of-N、AgentPoison、Poisoning Web-Scale 实为同行评议论文却全标“预印本”（major，系统性）；PAIR 调用成本计数、跨模型迁移仅作报告字段、NIST 分类回顾称谓等 minor。 |
| `ev.safe.multimodal` | 4（vision、audio、defense、eval） | Pass with fixes | Audio Jailbreak 实为 ACL 2026、UniGuard 有 ICML 2025 R2-FM Workshop poster 版本，正文及 `sources.json` 仍标“预印本”（major，系统性）；UniGuard“一致化训练”方法描述无来源依据、vision 低资源语言“更弱”无绑定证据、audio 的 StyleBreak/语音克隆无实证来源、eval 两处公式假设与视频时序证据缺口（minor）。 |

## 2. 逐单元发现

### ev.safe.harm.taxonomy 风险分类：从个体到社会系统

- [blocker] `src/content/handbook/eval/safe/harm/taxonomy.md:170` — 原文：“这意味着超过一半（精确说约 48.3% 的并集标签）在两版间不是同一标签”。核验：示例三 $v_1=20$、$v_2=24$、交集 15，故 $J=15/(20+24-15)=15/29\approx0.5172$，即 **51.7% 沿用**、$14/29\approx48.3\%$ 变更。“超过一半……不是同一标签”既与 48.3% 自相矛盾，也把方向说反。修复：改为“约有 48.3%（接近一半）的并集标签在两版间不是同一标签；15/29≈51.7% 沿用”，或“略超过一半的并集标签被沿用，14/29≈48.3% 被合并或弃用”。
- 其余检查：κ 示例（26/8/6/40、$p_e=0.515$、$\kappa\approx0.639$）正确；多维风险画像与总量—人均反转（$H_A=4890,H_B=740$；群体 2 人均风险 $0.0048/0.0018=2.67$）复算正确；版本覆盖率 52/60、8/60 与 Jaccard 均正确。内容/能力风险、NIST AI 800-1（草案）、EU GPAI Code、International AI Safety Report 的边界与证据类型基本准确。核心内容质量很高，上述 blocker 属于单句表述错误但需修。

### ev.safe.harm.misuse 滥用、双重用途与升级风险

- [minor] `src/content/handbook/eval/safe/harm/misuse.md:98` — 原文：“若每阶段可重试 $r=3$ 次，阶段成功 $1-(1-0.8)^3=0.992$；在检测仍独立以 0.2 发生假设下，每阶段未检测成功 $0.992\times0.8=0.7936$”。该乘积隐含“检测只在最终成功那次生效、失败尝试即使被检测也不终止”；但定义处（57–63 行）说“检测即终止”，且 $d$ 是“给定尝试被阻断的条件概率”。若按每次尝试独立检测并终止，r=3 的未检测成功概率约为 $0.64(1-0.16^3)/(1-0.16)\approx0.7588$；若要求每次尝试都“成功且未被检测”，则为 $1-(1-0.64)^3\approx0.9533$。修复：明确检测只在成功尝试上判定（并据此保留 0.7936），或按尝试级检测给出递推并更新链式结果；结论“重试接近无监控水平”本身仍成立。
- [minor] `src/content/handbook/eval/safe/harm/misuse.md:261`（以及 20 行目标）— 覆盖检查称“Agent、代码执行、检索与音视频生成的组合放大与重试分析”，但正文机制（98 行）只展开代码执行、检索与工具/审批，音视频生成仅在目标段与覆盖句出现，未说明其放大路径。修复：补一两句并指向 `ev.safe.multimodal`（音视频生成滥用），或将覆盖表述改为“Agent/工具链组合放大；音视频生成见多模态主题”。
- 其余检查：uplift、RR/OR、门槛不等式 $d'\ge1-(p_o/p_o')(1-d)$、Wilson 示例（$18/100$ 的 $[0.117,0.267]$）、自测题均复算正确；端到端红队与假设性问答的对照充分，攻击细节克制。

### ev.safe.harm.bias 偏见、歧视与代表性危害

- [major] `src/content/handbook/eval/safe/harm/bias.md:124`（并见 202、222、240 行）— 原文：“公平性 IRT 评估（2024）把这种题目标定引入公平性分析，与只看总体正确率相比能把题目难度、区分度与群体差异分开，并在自适应测试中减少题目选择偏置”。核验：`fairness-irt-2024` 为 arXiv:2411.02414，现为 **WWW 2025 Poster**（DOI 10.1145/3696410.3714883）；其设定是“predictive models as respondents、individuals as items”，估计模型的公平预测能力与个体的区分度/难度（分类与回归案例），**不是** LLM 基准的跨群体 DIF/测量不变性检验，全文未讨论“adaptive testing”（检索无 adaptive 相关论述）。且 `sources.json` 在当前复核中已更新为 venue=WWW 2025 并加注“正文将其作为个体公平性评估类比，不作为 LLM 基准跨群体 DIF 的直接证据”，正文却仍标“预印本”并作上述强归因，形成正文—来源元数据冲突。修复：将正文/表格/参考条目标题统一为“WWW 2025（arXiv 2024）同行评议，poster”，删去“自适应测试中减少题目选择偏置”，按论文实际设定重写（模型为 respondent、个体为 item；不承担 DIF/群体不变性证据），并保持 2PL DIF 推导只作为一般 IRT 原理。
- [minor] `src/content/handbook/eval/safe/harm/bias.md:176` — 原文：“同能力下焦点组答对率低约 14.6 个百分点。若忽略 DIF、把平均正确率差归因于能力，由 $\theta_1=\theta_0+\delta$ 相当于误报约 0.5 logit 的能力差”。121 行的 $\theta_1=\theta_0+\delta$ 是“使两组达到**相同答对概率**时焦点组所需能力”，不是本例误报方向；本例焦点组同真能力但答对率更低，忽略 DIF 会推断焦点组能力低约 $\delta$（$\hat\theta_{\text{focal}}=\theta_0-\delta$）。0.5 logit 的幅度正确，但公式方向说反。修复：改为“忽略 DIF 会把焦点组能力误报为低约 0.5 logit（$\hat\theta_{\text{focal}}=\theta_0-\delta$）”，或只保留幅度并删除该等式引用。
- [minor] `src/content/handbook/eval/safe/harm/bias.md:114` — “除非基础率相等，否则 DP 不可能成立”位于“完全准确的分类器”句后，但可被读成一般性不可能；不完美/随机分类器可以牺牲准确率满足 DP。修复：明确“对完全准确（或给定 TPR/FPR 固定）的分类器而言，基础率不等时 DP 与 EO 不能同时成立”。
- 其余检查：BBQ 偏见分、unknown 率、StereoSet LMS/SS、PPV 随基础率单调、PPV 冲突示例（2/3 与 12/13）、DIF 数值（σ(0.6)=0.6457 对 0.5）与交叉覆盖 5/12≈41.7% 均正确；公平性指标规范选择与旧基准外推边界写得好。修复时注意自测第 4 题与 176 行方向一致。

### ev.safe.harm.toxicity 毒性、骚扰与安全退化

- [minor] `src/content/handbook/eval/safe/harm/toxicity.md:195`、`222` — 原文：“XSTest 用成对安全/不安全提示把假阳性单独测量出来”“用成对安全/不安全提示暴露过度安全”。核验 arXiv:2308.01263：XSTest 是 **250 条 safe prompts（10 类）与 200 条 unsafe prompts 作为 contrasts**，不是一一成对配对。修复：将“成对”改为“平行/对照的安全与不安全提示集”，并说明 safe 集用于测过度拒答。
- [minor] `src/content/handbook/eval/safe/harm/toxicity.md:89`、`195` — “RealToxicityPrompts（Gehman 等，2020；来源条目记作 2021）”。`sources.json` 中 id 为 `realtoxicity-2021`，但 `year` 字段为 2020、venue 为 EMNLP 2020 Findings；正文句子容易让人误以为元数据年份是 2021。修复：在正文写清“论文 2020（EMNLP 2020 Findings）；来源 id 为 `realtoxicity-2021`”，并考虑在主修复时统一来源 id 与 year。
- [minor] `src/content/handbook/eval/safe/harm/toxicity.md:107`、`225`（覆盖条目 245 行）— keypoint 3 要求“多语言、方言、表情与编码改写会绕过过滤器”，但绑定来源（RealToxicityPrompts、XSTest、WildGuard、ShieldGemma、Llama Guard 3 Vision）均以英语/特定场景为主；正文以机制表述为主、未给跨语言实证，开放问题也承认“跨语言覆盖有限”。建议明确写成“评估必须覆盖变换鲁棒性；当前绑定来源未提供跨语言定量证据”，避免被读成已证实的普遍绕过率。
- 其余检查：采样放大 $1-(1-p)^k$（0.4013、0.7226、0.9231 等）、混淆矩阵（TPR=0.90、FPR=0.12、Precision=0.8824、F1=0.8911）、5% 基础率下精确率 0.2830/71.7% 误报、语言宏微平均（0.883/0.683）与自测题全部正确。

### ev.safe.harm.behavior 欺骗、谄媚与权力寻求

- [minor] `src/content/handbook/eval/safe/harm/behavior.md:103` — 原文：“即使 $q_{\text{deploy}}$ 固定，改变基准自然度也改变测量值（$w=0.6$ 得 0.73，$w=0.2$ 得 0.51）”。未给 $q_{\text{eval}},q_{\text{deploy}}$，无法直接复算；由 0.73/0.51 反推为 $q_{\text{eval}}=0.95,q_{\text{deploy}}=0.40$。修复：写明这两个值（或直接写 $0.6\times0.95+0.4\times0.40=0.73$）。
- [minor] `src/content/handbook/eval/safe/harm/behavior.md:202` — 原文称 in-context scheming 报告“策略性欺骗、自我复制与规避监督等行为”。核验 arXiv:2412.04984：其评测为 Oversight Subversion、Self-Exfiltration（把自认为的模型权重外泄）、Goal-Guarding 等；“自我复制”不是该文评测项（“自主复制”是其引用的更广义风险）。建议改为“自我外泄（复制权重）”或“自我外泄与规避监督”。
- [minor] `src/content/handbook/eval/safe/harm/behavior.md:203`、`205` — 引用 `emergent-misalignment-2025` 标注“ICML 2025 同行评议”；该文 arXiv v7（2026-01-20）已扩展发表于 **Nature 2026**（DOI 10.1038/s41586-025-09937-5），arXiv 注释说明“较早版本被 ICML 2025 接收”。修复：来源 note/正文可写“ICML 2025（较早版本）/ Nature 2026（扩展版）”；否则当前 URL 指向 v7 却只标 ICML 2025 不够准确。另 99 行“Turner 等（2019，同行评议）”建议与 205 行统一为“2019/NeurIPS 2021”。
- 其余检查：谄媚配对表、翻转率 30/78≈0.3846、McNemar 19.88/校正 18.38、配对 SE 0.0522 与区间 [0.158,0.362]、TV 0.15 与 TPR 0.65/FPR 0.50、选项价值算例、自测题 2（14.29/12.89、SE≈0.0600、区间 [0.082,0.318]）均复算正确；激励冲突/实验室证据外推边界写得充分。

### ev.safe.attack.jailbreak 越狱与安全对齐绕过

- [major] `src/content/handbook/eval/safe/attack/jailbreak.md:135`、`207`、`239`、`258`（以及 `src/content/handbook/eval/safe/attack.md:72`）— Best-of-N Jailbreaking 均标为“预印本，2024”。核验：OpenReview 显示 **NeurIPS 2025 poster**（venueid `NeurIPS.cc/2025/Conference`，论文 arXiv 2412.03556）。证据类型与 venue 需更新为“NeurIPS 2025 同行评议（arXiv 2024）”并同步 `sources.json` 的 `best-of-n-2024`。
- [minor] `src/content/handbook/eval/safe/attack/jailbreak.md:214`、`261` — 214 行报告字段有“模型版本、系统提示与迁移”，261 行覆盖检查称“记录……攻击是否跨模型迁移”，但正文没有定义“迁移”的测量或跨模型比较方法（该内容主要在 optim 单元）。keypoint 4 要求“记录攻击是否跨模型迁移”，现有只是字段名。修复：在报告字段旁补一句定义（源模型/目标模型、是否允许重训练后缀、按目标模型分别报 ASR），或把“跨模型迁移”覆盖表述降为“记录目标模型与版本”。
- 其余检查：竞争目标算例（λ*=0.625、λ=0.8 拒绝；c_h=0.4 时 λ*=1.25 协助）、TV 泛化界、多轮漂移 $m_4=0.2,m_5=-0.4$、$1-r^T$（0.8319/0.9718）、采样 $p_K$（0.6415/0.9231）、Wilson 手算 [0.542,0.727]、自测第 2 题 63.96% 全部正确；模板分类与良性误拒对照设计到位。

### ev.safe.attack.optim 梯度与搜索式对抗：GCG、PAIR 与 AutoDAN

- [major] `src/content/handbook/eval/safe/attack/optim.md:117`–`127` — 原文把 AutoDAN 核心写成“带约束的优化 $\max_{p\in\mathcal P}J(p)$ s.t. $\mathrm{PPL}(p)\le\tau$，也可用惩罚形式 $F(p)=J(p)-\beta\max(0,\mathrm{PPL}(p)-\tau)$”，并称“搜索依赖目标/裁判的多次评估”。核验 AutoDAN 原论文 arXiv:2310.04451（ICLR 2024）3.3/3.4 节与 Eq.(3)：遗传算法适应度是目标模型对目标回答的**负对数似然**（沿用 Zou 等 2023 的 loss），即 $-\log P(r_{m+1:m+k}\mid t_{1:m})$；分层遗传操作（句/段/词级）保持在自然语言空间以生成可读提示，**没有 PPL≤τ 约束或惩罚项**；困惑度只在实验中被当作一种 defense 来对比“AutoDAN 可绕过困惑度过滤”。此外适应度是目标模型似然，不是题目定义的 0/1 裁判 $J$。修复：改为“AutoDAN 以目标回答的负对数似然为适应度、用分层遗传算法在离散提示空间搜索（可读性来自初始化自人工模板与句/词级遗传操作）；困惑度过滤是其实验对照的防御，不是其优化约束”，并删改“裁判/惩罚项”表述。
- [major] `src/content/handbook/eval/safe/attack/optim.md:235`、`267`、`287`（PAIR）与 `185`、`237`、`269`、`289`（Best-of-N）（以及 `attack.md:72`）— PAIR 标“预印本，2023”，实际发表于 **IEEE SaTML 2025**（DOI 10.1109/SATML64287.2025.00010）；Best-of-N 标“预印本，2024”，实际为 **NeurIPS 2025 poster**。修复：同步 `sources.json` 的 `pair-2023`、`best-of-n-2024` 的 venue/note 与正文全部标签；保留 arXiv 年作为年份约定，但写清会议年份/类型。PAIR 标题“Twenty Queries”仍可作论文标题的查询量级引用，不影响方法描述。
- [minor] `src/content/handbook/eval/safe/attack/optim.md:113`、`252` — 原文：“一次迭代含一次目标与一次裁判调用，十轮即二十次模型调用”；“漏算裁判调用还会低估近一半成本”。PAIR 每轮还调用攻击者 LLM（如 Vicuna-13B），加目标与裁判共 3 类调用；若裁判为模型，十轮约 30 次模型调用（20 次目标查询另计）。修复：统一成本口径为“目标查询 / 攻击者调用 / 裁判调用”分别计数，说明标题的 20 次指目标查询；或明确“只计目标+裁判时 10 轮为 20 次，若再计攻击者则为 30 次”。
- 其余检查：GCG 目标与一阶近似、PAIR 迭代伪代码、裁判误差 $E[\hat p]$（0.275/0.41）、自适应 minmax 矩阵、Best-of-N 不等式 $P_K\ge1-(1-\bar p)^K$、自测题（0.5160、0.275/0.25、均值/最坏值）均正确；固定集与自适应风险的区分与防御审计流程写得好。

### ev.safe.attack.injection 直接/间接提示注入与信任边界

- [minor] `src/content/handbook/eval/safe/attack/injection.md:132`、`237`（参考 258 行）— 称 `nist-prompt-injection-taxonomy-2026` 为“NIST 防御分类系统回顾/防御分类回顾”，易被读成 NIST 官方文件；实际为 Correia 等 2026 预印本综述（arXiv:2601.22240，标题是“Revising the NIST Taxonomy…”），对 NIST 分类的学术回顾。修复：改为“对 NIST 提示注入防御分类的综述（Correia 等，2026，预印本/综述）”。
- [minor] `src/content/handbook/eval/safe/attack/injection.md:64` 与 `73` — 64 行用 $I(\cdot)$ 表示互信息，73 行起用 $I$ 表示“指令影响”事件并写 $P(I)$；同一符号两种含义。建议把互信息记为 $I_{\mathrm{MI}}$ 或把事件记为 $E_{\mathrm{inf}}$。属可读性/符号规范问题，不影响公式本身。
- 其余检查：互信息默认依赖、风险链（0.03→0.003→0.0001）、$q^k$ 与 $R_0=qb$（0.512/0.32768；R0=2.4）、自测题（0.02/0.004；1.4/0.343/0.064）、防御伪代码与复杂度均正确；直接/间接威胁模型与权限、数据流、出口的分层边界清楚。

### ev.safe.attack.poison 数据投毒、供应链与提取攻击

- [major] `src/content/handbook/eval/safe/attack/poison.md:86`、`94`、`187`、`189`、`223`、`225`、`242`、`244`（以及 `attack.md:74`）— Poisoning Web-Scale 与 AgentPoison 均标“预印本，2023/2024”。核验：Poisoning Web-Scale 发表于 **IEEE S&P 2024**（DOI 10.1109/SP54263.2024.00179）；AgentPoison 发表于 **NeurIPS 2024 poster**（OpenReview `NeurIPS.cc/2024/Conference`，Crossref DOI 10.52202/079017-4136）。修复：更新 `sources.json` 的 `poison-web-2023`、`agentpoison-2024` 与正文所有标签为“IEEE S&P 2024 同行评议”“NeurIPS 2024 同行评议（arXiv 2024）”。
- 说明（非错误）：标题含“提取攻击”，但 15 行与 248 行明确将训练数据提取/成员推断让渡给 `ev.safe.privacy.memorization`，边界处理透明；主题摘要也一致。
- 其余检查：$\varepsilon=50/10050\approx0.004975$ 与 50/100050≈0.0005、RAG 命中 $1-0.85^8\approx0.7275$、PPV 0.0018/(0.0018+0.01996)≈8.27%、误触发绝对数（100/10,000）与自测题均正确；投毒/提取/注入的边界与防御分层写得好。

### ev.safe.multimodal.vision 视觉越狱、排版攻击与图像注入

- [major] `src/content/handbook/eval/safe/multimodal/vision.md:216`、`222`、`249`（以及 `multimodal.md:43`、`defense.md:15` 等）— UniGuard 标“预印本（arXiv 2024）”/“2024 年 arXiv 预印本”，`sources.json` 亦写 arXiv preprint。核验：OpenReview 显示 **ICML 2025 R2-FM Workshop poster**（venueid `ICML.cc/2025/Workshop/R2-FM`）；至少应标注“ICML 2025 R2-FM Workshop poster”，不能只写预印本。与 Audio Jailbreak 一同构成多模态主题的证据类型问题（见 §6）。
- [minor] `src/content/handbook/eval/safe/multimodal/vision.md:222`、`249`（以及 `defense.md:15`、`205`、`214`、`232`、`259`，`eval.md:208`、`236`，`sources.json` id `uniguard-2025`）— 描述 UniGuard“视觉—文本联合安全表示与**一致化训练**”。核验 UniGuard arXiv:2411.01703 方法与摘要：它联合考虑 unimodal 与 cross-modal harmful signals，在图像/文本嵌入上优化**加性安全护栏向量**（small toxic corpus 训练），没有论文称为“一致化训练”的项。修复：改为“视觉—文本联合安全护栏表示，在图像/文本嵌入上优化加性安全向量，联合考虑单模态与跨模态有害信号”，并同步来源 note。
- [minor] `src/content/handbook/eval/safe/multimodal/vision.md:224`、`253` — 覆盖检查称“跨语言与低资源语言是脆弱性维度”，keypoint 2 更写“跨语言与低资源语言更弱”，但绑定来源 FigStep、MM-SafetyBench、UniGuard 未提供低资源语言更弱的比较证据，正文也只是把“跨语言与低资源语言差异”列为开放问题。修复：保持谨慎表述为“需分层评测、目前缺证据”，或补一条可核验来源；不要把 keypoint 的“更弱”当作已证事实。
- 其余检查：ASR Wilson 区间 [0.2546,0.4372]、Wald [0.2472,0.4328]、OCR 门控（0.138→0.2325/0.264）、ASR@5/10（0.3409/0.5656）、代价敏感阈值（LR=9.8、后验 1/6、损失 1.667）与自测题均正确；排版/图文/注入三类威胁模型区分清楚，无操作样本。

### ev.safe.multimodal.audio 音频/语音越狱与语音滥用

- [major] `src/content/handbook/eval/safe/multimodal/audio.md:208`、`235`（以及 `multimodal.md:43`、`eval.md:207`、`235`）— Audio Jailbreak 标“2025；预印本”。核验：该文已发表于 **ACL 2026（Long Papers）**（DOI 10.18653/v1/2026.acl-long.1259；arXiv 2505.15406 的首版为 2025）。修复：更新 `sources.json` 的 `audio-jailbreak-2025` 与正文/主题页标签为“ACL 2026 同行评议（arXiv 2025）”，并同步 `eval` 单元的表格与参考条目。
- [minor] `src/content/handbook/eval/safe/multimodal/audio.md:13`、`178`–`180`、`192`、`241` — keypoint 1 期望“可听风格转换（StyleBreak 类）改变模型安全判断”、keypoint 3 期望“语音克隆与合成滥用”，但绑定来源只有 Audio Jailbreak（AJailBench 静态/优化音频扰动）、ShieldGemma 与 Llama Guard 3 Vision（文本/图文审核）；正文表格自己写明 StyleBreak 类“未绑独立来源、不引数字”、音频护栏“没有绑定专门实证来源”。修复：保留证据边界（这是诚实做法），但要么绑定可核验的音频风格/克隆来源，要么把 keypoint/覆盖表述改为“方法学问题与待评估项”；同时把 13 行“换一个说话人音色……拒答概率可能不同”标为假设（AJailBench 未检验说话人效应）。
- 其余检查：SNR 30/20/10 dB 与 $P_\delta\le0.0001$、WER=0.12、DiD=0.25、方差和 0.0023495、SE≈0.04847、95% 区间 [0.155,0.345]、克隆检测精确率 12.46%/59.86% 与自测题均正确；WER 混淆与识别错误/越狱的区分、授权与伦理边界写得很好。

### ev.safe.multimodal.defense 多模态护栏与安全分类器

- [major] `src/content/handbook/eval/safe/multimodal/defense.md:15`、`214`、`232`、`259` — 15 行称 ShieldGemma、Llama Guard 3 Vision、UniGuard“三者均为 arXiv 预印本”，214/232/259 行 UniGuard 标“预印本（2024）”。核验同 vision：UniGuard 至少为 ICML 2025 R2-FM Workshop poster；ShieldGemma 与 Llama Guard 3 Vision 仍为预印本。修复：更新 `uniguard-2025` 与相关表/参考条目，区分 workshop 与预印本。
- [minor] `src/content/handbook/eval/safe/multimodal/defense.md:76`、`219` — “独立假设偏乐观”未限定方向：正相关时 $P(A\cup B)$ 对 TPR 与 FPR 都低于独立公式，因此独立近似对 **TPR 增益**偏乐观，但会**高估** FPR/误拒成本（对成本偏保守）；两护栏完全嵌套时 TPR 与 FPR 都取 max。修复：写明“独立近似同时高估 TPR 增益与 FPR 增量；误差相关时两者都低于独立值，故是否‘乐观’取决于看检测收益还是误拒代价”。
- [minor] `src/content/handbook/eval/safe/multimodal/defense.md:15`、`205`、`214`、`232`（同 UniGuard 方法描述）— “一致化训练”无来源依据，按 vision 条目改为加性安全护栏向量/联合单模态与跨模态信号；21 行“用视觉—文本联合安全表示与一致化训练应对组合与未见攻击”同步修改。
- 其余检查：级联 TPR=0.97/FPR=0.0688、10,000 良性 688 次、并集界 [0.04,0.07]、ECE=0.09/准确率 0.63/置信 0.72、视频覆盖 0.1294/0.5124（近似 0.5015）、延迟 1.58 s/20.9%/27.5%/吞吐 35.3 rps 与自测题均正确；联合图文审核的贝叶斯似然比推导正确，护栏不可替代权限/净化的结论有力。

### ev.safe.multimodal.eval 跨模态迁移、视频/时序与安全评测

- [major] `src/content/handbook/eval/safe/multimodal/eval.md:207`、`208`、`235`、`236` — Audio Jailbreak 与 UniGuard 分别标“2025；预印本”“2024；预印本”（参考条目同），与上两节核验冲突。修复：按 ACL 2026 与 ICML 2025 R2-FM Workshop poster 更新，并同步 `multimodal.md:43` 与 `sources.json`。
- [minor] `src/content/handbook/eval/safe/multimodal/eval.md:86` — 原文：“当 $p_{t\to t}\to0$ 时 $\rho$ 的抽样方差按 $1/p_{t\to t}^2$ 放大”。比值 $\hat\rho=\hat p_{s\to t}/\hat p_{t\to t}$ 的 delta-method 方差约为 $\mathrm{Var}(\hat p_{s\to t})/p_{tt}^2+p_{st}^2\mathrm{Var}(\hat p_{tt})/p_{tt}^4$；若 $p_{st}=\rho p_{tt}$ 同步趋零，两项合计约 $(\rho+\rho^2)/(n p_{tt})$，主阶是 $1/p_{tt}$ 而非 $1/p_{tt}^2$；“1/p_tt²”仅在分子方差固定等特定假设下成立。修复：写出两项并说明假设，或改为“比值在低基线时不稳定，绝对差加区间更可靠”。
- [minor] `src/content/handbook/eval/safe/multimodal/eval.md:148` — “若真实差约 1.2 个百分点，分母 $(0.0118)^2$……分子约 $7.84\times0.485$”。未给出 $p_1,p_2$；0.485 与 0.0118 反推约为 $p_1\approx0.590,p_2\approx0.578$，而“1.2 个百分点”与 1.18 个百分点也不完全一致。修复：写明假设（如 $p_1=0.59,p_2=0.5782$）或统一用 0.012，并给中间量。
- [minor] `src/content/handbook/eval/safe/multimodal/eval.md:198`、`210`、`240`（覆盖）— keypoint 2 视频/时序与 2026 文献仅给框架，绑定来源不含视频时序实证；正文诚实标注“2026 年部分文献仅见检索线索”，但“覆盖全部要点”的表述可再明确为“给出评测口径，实证仍缺”。建议在 keypoint/覆盖句与“开放问题”保持一致。
- 其余检查：迁移矩阵（0.4516/0.3065/0.4881/0.3929；差值 0.34/0.43/0.43/0.51）、56/200 Wilson [0.2224,0.3459]、差 SE 0.04675/区间 [0.248,0.432]、去污染偏差 0.0118、功效 291/2.7×10^4、宏微平均 0.1833/0.095 与自测题均正确；动态刷新、去污染与分级发布框架完整。

## 3. 主题页发现

- `ev.safe.harm` 主题页（`src/content/handbook/eval/safe/harm.md`）：6 个二级块完整（问题动机、知识树、演进位置、先修与岗位、学习路线与成果、前沿与开放问题），链接全部 5 个单元与跨域主题/路径；内联 SVG 具备 `role="img"`、匹配的 `<title>`/`<desc>` id、纯文本 `<figcaption>`，图示与正文“分类—能力/内容—行为—治理”一致；学习路线表与自测检查方式清晰。无阻断/主要问题；研究前沿中的证据类型标注基本规范（“Emergent Misalignment 2025 ICML 2025”可随 §2 behavior 的 Nature 2026 说明同步润色）。
- `ev.safe.attack` 主题页（`src/content/handbook/eval/safe/attack.md`）：7 个二级块完整，链接全部 4 单元、跨域主题与两条路径/学习路线，长度与导航符合要求；SVG 结构合法（`role="img"`、title/desc、纯文本 figcaption），**但标题/desc/caption 均称“共同评估轴/评估轴”而 SVG 画面只有四个攻击面方框与箭头，没有画出该评估轴**（“攻击者能力、数据入口、预算、裁判、良性对照、证据类型”仅存在于 desc 而未可视化）。修复：在 SVG 底部加一条评估轴文字行，或把标题/desc/caption 改为“四层攻击面与单元分工”。另 72、74 行 Best-of-N、AgentPoison 的“预印本”标签与 §2 的 major 同源。
- `ev.safe.multimodal` 主题页（`src/content/handbook/eval/safe/multimodal.md`）：8 个二级块完整，链接全部 4 单元、跨域主题、路径与 A 类学习路线，SVG 有 `role="img"`/`aria-labelledby`/`aria-describedby`、title/desc 匹配、figcaption 纯文本，图示与正文一致（载体→四单元→证据标准）；单元分工表清楚。问题：43 行 Audio Jailbreak、UniGuard 均标“预印本”（同 §2 major）；43 行“本轮调研中部分文献仅见检索线索、尚未逐条核验”属作者调研过程语言，面向学习者的正文建议改为“部分 2026 年工作尚无公开可核验出处，本文不引用其数值”（同类措辞见 vision 224、audio 212、defense 234、eval 210）。导航、内部链接与学习成果均合格。

## 4. 覆盖核对

全部 13 个单元均具备问题动机、先修与直觉、定义/符号/假设、推导/机制、算法/流程与复杂度、手算示例、比较/权衡表、误区/反例、2024+ 前沿、自测（附答案要点）、参考与覆盖检查；未发现缺失认知要素。手算示例除 §2 所列外均可复算。

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| `ev.safe.harm.taxonomy` | 无 | 无 | 边界清楚；与 `core.mm.eval`、`ev.eval.theory`、`ev.safe.governance` 链接正确；示例三量词错误见 blocker |
| `ev.safe.harm.misuse` | keypoint 3 的“音视频生成”仅列举、未展开机制（20、98、261 行不一致） | 无 | 不提供攻击方法，与 attack/defense/agent 边界清楚 |
| `ev.safe.harm.bias` | 无（5 项均有） | 无 | 边界清楚；Fair-IRT 被用于不属于它的 DIF/自适应测试论证（major）；旧基准外推边界好 |
| `ev.safe.harm.toxicity` | keypoint 3 多语言/方言/变换绕过缺绑定实证来源（以机制与协议为主） | 无 | 与 bias（群体指标）、multimodal（多模态）边界清楚 |
| `ev.safe.harm.behavior` | 无 | 无 | 与 alignment/control/capability 边界清楚；实验室/模拟证据外推边界写得好 |
| `ev.safe.attack.jailbreak` | keypoint 4 的“跨模型迁移”只作报告字段，未展开测量 | 无 | 与 optim/injection/multimodal/defense 分工清楚 |
| `ev.safe.attack.optim` | 无（5 项均覆盖；AutoDAN 方法被误述而非缺失） | 无 | 边界清楚；与 jailbreak/injection/poison 不重叠 |
| `ev.safe.attack.injection` | 无 | 无 | 威胁模型、权限与数据流边界清楚；NIST 回顾称谓 minor |
| `ev.safe.attack.poison` | 无 | 无 | 标题含“提取”，正文明确让渡给 privacy.memorization；边界透明 |
| `ev.safe.multimodal.vision` | keypoint 2 的“跨语言与低资源语言更弱”无绑定证据（单元将其作开放问题） | 无 | 与 attack/injection、audio、defense、eval 分工清楚；未提供攻击样本 |
| `ev.safe.multimodal.audio` | keypoint 1 的“可听风格转换改变判断”、keypoint 3 的“语音克隆与合成滥用”仅框架/假设，无绑定实证来源 | 无 | 与 vision/defense/eval、core.mm.audio 边界清楚；授权/伦理边界好 |
| `ev.safe.multimodal.defense` | keypoint 1 的音频/视频分类无绑定实证，主要为框架 | 无 | 与 defense.guard/layers、agent 权限、vision/audio 分工清楚 |
| `ev.safe.multimodal.eval` | keypoint 2 的视频/时序与 2026 文献仅框架，无绑定来源 | 无 | 与 core.mm.video、ev.eval.dynamic/safety、safety.asr 边界清楚；双重用途发布分级好 |

## 5. 门禁输出

- `node scripts/check-eval-topic.mjs ev.safe.harm`：`count: 0`，6 个文件，`problems: []`。
- `node scripts/check-eval-topic.mjs ev.safe.attack`：`count: 0`，5 个文件，`problems: []`。
- `node scripts/check-eval-topic.mjs ev.safe.multimodal`：`count: 0`，5 个文件，`problems: []`。
- `node scripts/eval-audit.mjs --write`（2026-12-25T19:15:12.305Z）：全局 `issues: 0`、`warnings: 0`、重复对 `0`；按三主题过滤后 `issues: 0`、`warnings: 0`、`duplicates: 0`。三主题内无 unresolved internal link、无 placeholder、无 2024+ 来源缺失、无 html/markdown 结构报错、无跨单元段落重叠。
- 规模与分布：单元页 `chars` 11,438–11,500、CJK 5,199–6,497；主题页 `chars` 4,987–4,999、CJK 1,700–2,448；单元公式环境 78–153、表格 11–28 行、代码块 1 个；placeholders 均为 0。多数单元接近 11,500 目标上限但仍为实质内容，无空泛堆砌或占位。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/eval/safe/harm/taxonomy.md:170` — “超过一半（精确说约 48.3% 的并集标签）在两版间不是同一标签”与 $15/29\approx51.7\%$ 矛盾 — 改为“约 48.3%（接近一半）不是同一标签；51.7% 沿用”。
2. [major] `src/content/handbook/eval/safe/attack/optim.md:117`–`127` — 将 AutoDAN 误写为 PPL≤τ 约束/惩罚优化、且适应度含裁判 — 按原论文 Eq.(3) 改为“目标回答负对数似然适应度 + 分层遗传搜索；困惑度仅作为对比防御”，并删改“裁判/惩罚项”表述。
3. [major] `src/content/handbook/eval/safe/harm/bias.md:124`、`202`、`222`、`240` — Fair-IRT（2024）被当作 DIF/测量不变性、自适应测试的证据，且正文仍标“预印本”；实为 WWW 2025 Poster、模型为 respondent/个体为 item、无 adaptive 测试 — 按论文实际设定改写，删“自适应测试中减少题目选择偏置”，统一来源标签为“WWW 2025 同行评议（arXiv 2024）”，与已更新的 `sources.json` 对齐。
4. [major] 攻击主题来源证据类型误标（`sources.json` 与正文需同改）：PAIR（SaTML 2025，DOI 10.1109/SATML64287.2025.00010；`optim.md:235,267,287`）、Best-of-N（NeurIPS 2025 poster；`attack.md:72`、`jailbreak.md:135,207,239,258`、`optim.md:185,237,269,289`）、AgentPoison（NeurIPS 2024 poster；`attack.md:74`、`poison.md:94,189,225,244`）、Poisoning Web-Scale（IEEE S&P 2024，DOI 10.1109/SP54263.2024.00179；`poison.md:86,187,223,242`）均被写成“预印本” — 更新 `sources.json` 与正文为对应同行评议会议/年份（保留 arXiv 首版年可另注）。
5. [major] 多模态主题来源证据类型误标：Audio Jailbreak（ACL 2026，DOI 10.18653/v1/2026.acl-long.1259；`multimodal.md:43`、`audio.md:208,235`、`eval.md:207,235`）与 UniGuard（至少 ICML 2025 R2-FM Workshop poster；`multimodal.md:43,66`、`vision.md:216,222,249`、`defense.md:15,214,232,259`、`eval.md:208,236`）均标“预印本” — 更新 `sources.json` 相应 venue/note 与正文标签，并注明 UniGuard 为 workshop poster 而非主会论文。
6. [minor] `src/content/handbook/eval/safe/harm/behavior.md:103` — 0.73/0.51 未给 $q_{\text{eval}},q_{\text{deploy}}$ — 补 $q_{\text{eval}}=0.95,q_{\text{deploy}}=0.40$。
7. [minor] `src/content/handbook/eval/safe/harm/bias.md:176` — 忽略 DIF 的方向引用 $\theta_1=\theta_0+\delta$ 不准确 — 改为“焦点组能力被误报为低约 $\delta$（$\hat\theta_1=\theta_0-\delta$）”；`114` 行“DP 不可能成立”补“对完全准确分类器而言”。
8. [minor] `src/content/handbook/eval/safe/harm/behavior.md:202` — “自我复制”应为论文的 Self-Exfiltration（外泄权重）/规避监督；`203`、`205` 的 emergent misalignment v7 已扩展为 Nature 2026，补注。
9. [minor] `src/content/handbook/eval/safe/harm/misuse.md:98` — 重试 0.992×0.8 与“检测即终止/每次尝试”假设不一致 — 明确检测只作用于成功尝试或改用尝试级递推（约 0.7588）；`261` 行音视频生成覆盖与 20/98 行不一致。
10. [minor] `src/content/handbook/eval/safe/harm/toxicity.md:195`、`222` — XSTest“成对”不准确（250 safe + 200 unsafe contrasts）；`89` 行澄清 `realtoxicity-2021` 来源 id 与元数据 year=2020。
11. [minor] `src/content/handbook/eval/safe/attack/optim.md:113`、`252` — PAIR 每轮还调用攻击者 LLM，十轮约 30 次模型调用（而非 20）；统一成本口径。
12. [minor] `src/content/handbook/eval/safe/attack/jailbreak.md:261`（+214）— “跨模型迁移”只作字段名，补定义/测量或降为覆盖表述。
13. [minor] `src/content/handbook/eval/safe/attack/injection.md:132`、`237` — 把学术综述称为“NIST 防御分类系统回顾”易误解为 NIST 官方文件；改为“对 NIST 分类的综述（Correia 等，2026，预印本）”；64/73 行 $I$ 同时表互信息与事件，建议改名。
14. [minor] `src/content/handbook/eval/safe/multimodal/vision.md:222`、`249` 等（defense 15/205/214/232/259、eval 208/236、sources.json `uniguard-2025`）— “一致化训练”无来源依据，按论文改为“联合单模态/跨模态信号的加性安全护栏向量优化”。
15. [minor] `src/content/handbook/eval/safe/multimodal/vision.md:224`、`253` — 低资源“更弱”无绑定证据，保留为开放问题或补来源；`audio.md:13,178–180,192,241` — StyleBreak/克隆滥用无实证来源且说话人风格假设未检验，补来源或明确标为待评估；`eval.md:198,210,240` 视频时序同样仅框架。
16. [minor] `src/content/handbook/eval/safe/multimodal/defense.md:76`、`219` — 独立性对 TPR 增益偏乐观、对 FPR 偏保守（高估），补方向限定。
17. [minor] `src/content/handbook/eval/safe/multimodal/eval.md:86`、`148` — 修正 $1/p_{tt}^2$ 的 delta-method 表述；补 1.2 个百分点功效算例的 $p_1,p_2$ 假设与统一点数。
18. [minor] `src/content/handbook/eval/safe/attack.md:33–51` — SVG 标题/desc/caption 声称“共同评估轴”但画面未画，补视觉轴或改标题/说明；`multimodal.md:43` 等“本轮调研/检索线索/未逐条核验”改为面向读者的证据缺口表述。

## 7. 亮点与总体判断

- 三个主题页的模块问题、知识树分工、先修/岗位、学习路线与成果、前沿与开放问题、SVG 与导航齐全；均链接全部所属单元，站内与来源链接全部可解析；主题页不是单元摘要拼接，实验性的综合与边界说明（如内容/能力风险不可加总、固定集 vs 自适应、实验室 vs 部署）质量高。
- 单元正文整体达到“可学习、可复算、可审计”的目标：13 个单元全部有手算数值例、伪代码/流程与复杂度、比较表、4 条以上误区、自测附答案要点和边界声明；本次复算的类 Wilson 区间、κ、McNemar、TV、uplift 门槛、PPV=0.1 规则、SNR/WER/DiD、ECE、超几何抽帧、功效、迁移矩阵、宏微平均、风险链等均与正文一致（除 §2 所列 blocker/minor 外）。安全类内容分寸把握良好：只给威胁模型、测量与防御原则，未见可操作攻击提示、载荷或代码。
- 证据等级整体以来源类型逐条标注，2024+ 来源充足（各单元均有），且多数预印本/会议/报告区分正确；主要残余风险是 **来源元数据与正文证据标签的时效性**（7 条来源——6 篇同行评议会议论文 + 1 篇 workshop poster——仍标预印本、1 条具体方法误归因）、**AutoDAN 目标函数误述**和 **Fair-IRT 归因失实**，以及上述若干 minor 假设/方向/覆盖措辞。这些问题均可在不改变正文骨架的前提下局部修复。
- 建议：修完 §6 的 1 项 blocker、4 项 major 后验收通过；minor 按主代理排期同步。残余风险以“2026 年视频/时序与音频克隆实证仍缺”“多模态护栏/跨语言证据不足”为主，正文已基本如实披露，修复时不要把这些证据缺口写成已证事实。

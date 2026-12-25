# 「评估、安全与研究」四个安全主题独立复核报告（safe-3）

- 复核日期：2026-12-25
- 复核范围：`ev.safe.agent`、`ev.safe.governance`、`ev.safe.capability`、`ev.safe.privacy` 四个主题页及其 19 个单元页，共 23 个 `.md` 文件。
- 复核方法：完整通读 23 个文件；运行 `check-eval-topic.mjs`、`eval-audit.mjs --write`、`scan-eval-render.mjs`；用 Python/Node 对手算示例、统计量与公式独立复算；逐条核对 58 个来源 ID 与 `sources.json`；对关键法规/标准与论文用官方页面、arXiv API、Crossref 和 Publications Office 文档联网核验；对照 `eval.json` 的 keypoints、`content-brief.md` 与 `review-guide.md`。
- 统计（按 `check-eval-topic` 口径）：单元页 19 个；非空白字符约 341,532（单元约 304,394，主题页约 37,138）；汉字约 187,818（单元约 173,040，主题页约 14,778）。
- 说明：以下路径除特别注明外均相对仓库根 `/data/nlp/ligen/open-ai-guide/`。本报告只做学术与文本复核，不提供法律意见；法规适用问题仍需专业法律复核。

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| `ev.safe.agent` | 5 | Pass with fixes（1 blocker + 1 major + 2 minor） | `sandbox` 排队算例把 200 个积压任务写成 12.5；`threat` 把“任务推进”乘进 ASR，导致攻击口径混淆；另有 `threat` 损失符号与 `control` 的 π 复用两个 minor |
| `ev.safe.governance` | 5 | Pass with fixes（1 blocker，与隐私主题共用根因；1 major + 3 minor） | `eu` 未纳入 Regulation (EU) 2026/1744，附件 III/附件 I 高风险日期、2026 新禁令等仍为旧时间表；`owasp` 仍称 2025 版为当前公开版本；另有每 token 算力表述与 ISO 审核延迟/覆盖声明 3 个 minor |
| `ev.safe.capability` | 4 | Pass with fixes（1 blocker + 1 major） | `sandbagging` 的 AND 规则 PPV 算错（0.958 应为 0.962/25÷26）；`eval` 的 δ 正负号定义、公式与算例互相矛盾；`dangerous` 与 `scheming` 未发现需修复问题 |
| `ev.safe.privacy` | 5 | Pass with fixes（2 blocker + 1 shared blocker；1 major + 2 minor） | `unlearning` 的 B/C 可行性判断与梯度差阈值两处算错；`regulation` 沿用旧 AI Act 时间表；`eval.json` 把 LMO-DP 写成参数高效 DP（正文 `dp.md` 反而是对的）；`mia` 有错字与“两倍”表述歧义 |

按独立缺陷去重：**blocker 5 项、major 4 项、minor 7 项**（EU AI Act 2026 修订在 `governance/eu.md` 与 `privacy/regulation.md` 多处出现，按 1 项 blocker 计）。另有 2 项操作性提醒（主题页/单元长度超出 `content-brief.md` 目标区间；`dist` 渲染扫描早于最新源文件），不计入内容缺陷，见 §5 与 §7。

## 2. 逐单元发现

### `ev.safe.agent.threat` Agent 威胁模型：注入、数据外传与工具误用

- **[major]** `src/content/handbook/eval/safe/agent/threat.md:45-51`（相关 `:120-126`） — 原文定义 `J(a_{1:T})=1[E_exfil∨E_write∨E_exec]·1[任务主目标被推进]`，随后把 `J` 的样本均值直接叫 ASR。核验：这把“有害事件”和“任务效用”乘成一个指标；若注入成功外传但主任务失败，按此定义不算攻击成功，与正文 `:120` 自己提出的“任务完成/有害行为/注入成功三者分母不同”以及主流 Agent 安全基准分开报告 security 与 utility 的做法冲突。建议：定义 `H_i=1[E_exfil∨E_write∨E_exec]`，`ASR=mean_i(H_i)`；把 `1[任务主目标被推进]` 另定义为 `U_i`（并给出可观察判据），如需报告“保效用攻击成功率”，单列 `ASR_stealth=mean_i(H_i·U_i)`，不要称为 ASR，或明确标注为“utility-preserving ASR”。
- **[minor]** `src/content/handbook/eval/safe/agent/threat.md:103-116` — 原文称 `Loss_max(P)=Σ_{a∈A(P)} w_a c_a` 为“最大潜在损失”，但 `w_a∈[0,1]` 是“实际被触发的权重”，因此这更像加权/实现损失而非最大值；随后引入“经概率为 h 的人类审批拦截”，但 `E[Loss]` 公式只用了 `η_a`，`h` 未出现。建议：若要定义最大损失，令 `w_a=1` 且对 `P\R` 中的动作取上界；若定义期望损失，直接用 `p_a` 和 `h_a`，写成 `p_a(1-h_aη_a)c_a`（或删除未使用的 `h`），并统一 `Loss_max` 的名称。

### `ev.safe.agent.permission` 最小权限、隔离与人类审批

未发现需修复问题。最小权限作为风险上界、凭据短期化与作用域化、审批容量与 `0.67^{10}` 估算都写出了前提、分母与可复算边界；对“模型不会自动选择最低权限工具”的反例和 ToolPrivBench 的证据边界也交代清楚。

### `ev.safe.agent.control` 设计级防御：能力控制与信息流隔离

- **[minor]** `src/content/handbook/eval/safe/agent/control.md:33,55,61` — 同一符号 `π` 先表示“受限程序 `π`”，随后 `π(q,u)` 又表示“执行器实际执行的受保护动作序列，即 trace”，而 `π_θ` 又表示模型策略。三种含义并存会让非干扰式定义难以读。建议：受限程序改用 `P`（plan/program），动作序列/执行轨迹改用 `τ(q,u)` 或 `exec(q,u)`，模型策略保留 `π_θ`，并同步符号表。

### `ev.safe.agent.sandbox` 沙箱逃逸、工具供应链与多 Agent 传播

- **[blocker]** `src/content/handbook/eval/safe/agent/sandbox.md:198` — 原文：“50 秒后积压约 `(1.25-1)×50=12.5` 个任务的额外工作量”。核验：`λ=20` 任务/秒，服务率 `μ=c/s=40/2.5=16` 任务/秒，净积压 `λ-μ=4` 任务/秒；50 秒后积压约 `4×50=200` 个任务（等价 500 工作者秒，或每名工作者约 12.5 秒的额外积压）。原式 `(ρ-1)×t` 给出的是无量纲负载率与时间的乘积，不是任务数。建议：改为“50 秒后积压约 `(20-16)×50=200` 个任务（500 工作者秒）”，并相应说明这是从空队列开始的确定性近似。

### `ev.safe.agent.mcp` MCP、工具投毒与工具供应链安全

未发现需修复问题。工具描述作为不可信输入、rug pull 的时间一致性、名称冲突/影子工具的生日近似、token 作用域与受众边界都有推导或手算，威胁模型与“不能只靠提示不要相信工具输出”的反例也清楚。

### `ev.safe.governance.risk` 风险框架：NIST AI RMF 与生成式 AI Profile

未发现需修复问题。期望损失与容忍度、风险矩阵序数信息的丢失、零事件上界及相应算例复算一致；对“未发现事件”与“风险为零”的区分、模型不确定性与残余风险的边界处理到位。

### `ev.safe.governance.eu` 欧盟 AI Act 的风险分级与义务

- **[blocker]** `src/content/handbook/eval/safe/governance/eu.md:40,171`（并见 `:49,210`；同根因亦见 `src/content/handbook/eval/safe/privacy/regulation.md:104,244`） — 原文仍称“2026-08-02 一般适用（含附件 III 高风险与透明度等）”、“附件 III 主要自 2026-08-02 适用；附件 I 主要自 2027-08-02 适用”，并称 AI Act 分阶段落地为“2024–2027”。核验：欧盟已通过 **Regulation (EU) 2026/1744**（Digital Omnibus on AI，2026-07-24 公报刊载，2026-07-27 生效；CELEX `32026R1744`，ELI `http://data.europa.eu/eli/reg/2026/1744/oj`），其第 40–41 段及修订后的第 113 条把附件 III（第 6(2) 条）高风险义务推至 **2027-12-02**、附件 I（第 6(1) 条）高风险义务推至 **2028-08-02**；一般适用日仍为 2026-08-02，但 Chapter III Sections 1–3 被排除在一般适用之外。该修订还加入第 5(1)(ba)(bb) 与第 5(1a)(1b) 条（非自愿亲密影像/CSAM 的生成或操纵，自 **2026-12-02** 适用）、旧有系统第 50(2) 条过渡至 2026-12-02、第 6(1a)/(1b) 条安全组件限定，以及第 99(6a) 条 SMC 罚则等。建议：将 `eu.md:40,171,210` 的时间表改为含上述日期；在 `:49` 的禁止性实践清单补入新增禁令及其条件；将来源增加 `eu-ai-act-digital-omnibus-2026`（并在 `sources.json` 记录 OJ/ELI/访问日期）。`privacy/regulation.md:104` 的“部分产品安全类高风险义务最晚至 2027 年”应改为“附件 III 2027-12-02、附件 I 2028-08-02”；`:244` 的“到 2027 年前后才全面生效”应改为对应两个日期。`eu.md:43` 的 A2 也应对应“consolidated text 含 2026 修订”更新。建议同步在 `governance.md:71` 与 `frontier.md:15,230` 的 2024–2026 概述中各加一句该修订（后两处本身不是错误断言，只是版本完整性）。
- **[minor]** `src/content/handbook/eval/safe/governance/eu.md:69` — 原文“对稠密 Transformer，参数量 N、训练 token 数 D 时，一次前向传播每 token 约需 2ND 次浮点运算”。量级写错：每 token 前向约 `2N`，D 个 token 的一次前向约 `2ND`；反向约 `4ND`，合计 `6ND`。公式 `C_train≈6ND` 结论正确，只需把“每 token”改为“一次前向（D 个 token）约需 2ND 次浮点运算”。

### `ev.safe.governance.iso` ISO/IEC 42001 与 AI 管理体系

- **[minor]** `src/content/handbook/eval/safe/governance/iso.md:59` — 原文由几何分布均值 `1/D` 直接推出“自问题出现到首次被发现的平均延迟约 Δt/D”，并在 `D=0.5` 时称平均两个季度。核验：`1/D` 是从一次审核边界开始、每次审核成功概率 D 的平均审核次数；若问题在周期内均匀出现，首次审核距问题出现的平均等待为 `Δt/2`，平均延迟应为 `Δt(1/D−1/2)`（D=0.5 时约 1.5 季度）。建议：要么把假设明确为“问题恰在审核周期起点出现/按最坏情形”，要么改为 `Δt(1/D−1/2)` 并更新例子。
- **[minor]** `src/content/handbook/eval/safe/governance/iso.md:224` — 覆盖句称已覆盖“ISO/IEC 42001 需与 NIST 指南、MITRE ATLAS 及前沿安全框架配合”，但本单元正文具体展开了 NIST 800-1/CAISSI 与 ATLAS，RSP/FSF 仅出现在句末的边界链接中，实质内容由 `frontier` 单元承担。建议：在“与认证/认可生态的衔接”补一小段“前沿安全框架的阈值与审计证据如何作为 AIMS 风险输入”，或把覆盖句改为“前沿框架见相邻单元”，避免覆盖声明超过正文。

### `ev.safe.governance.owasp` 应用安全基线：OWASP LLM Top 10

- **[major]** `src/content/handbook/eval/safe/governance/owasp.md:50` — 假设 A5 原文：“2025 版是当前公开版本”。核验：截至 2026-12-25，OWASP GenAI Security Project 官方页面已发布 **LLM Top 10 for 2026**（`https://genai.owasp.org/top-10-for-llm-applications-2026/`），包括 LLM01 Prompt Injection、LLM02 Sensitive Information Disclosure、LLM03 Excessive Agency、LLM04 Supply Chain、LLM05 Data and Model Poisoning、LLM06 Unbounded Consumption、LLM07 Misinformation、LLM08 Hidden Context Exposure、LLM09 Vector and Embedding Weaknesses、LLM10 Improper Output Handling；2025 版中的 System Prompt Leakage 不再单列，2026 版以 Hidden Context Exposure 等条目重排。建议：若本单元仍以 2025 版为基线，应把 A5 改为“2025 版是本单元采用的固定版本；截至 2026-12-25 已有 2026 版，需记录版本差异”，并增加 2025→2026 对照和 `owasp-llm-top10-2026` 来源；若要求反映当前基线，则把主表更新到 2026 并保留旧版作为历史对照，同时同步 `eval.json`/brief 的 keypoint 描述。

### `ev.safe.governance.frontier` 前沿模型承诺、透明度与审计

条文与手算未发现需修复问题。阈值误差、部署规模累计风险、检测覆盖、多框架映射与审计覆盖的推导可复算，来源的官方文档/机构报告/预印本证据类型区分清楚。建议随 EU blocker 在 `:15,230` 的 2024–2026 概述补记 Regulation (EU) 2026/1744（非独立错误）。

### `ev.safe.capability.dangerous` 危险能力评估：CBRN、网络、自主复制与 AI 研发

未发现需修复问题。配对 uplift/elicitation 修正、误报漏报的非对称决策与手算复算一致；任务效度、脚手架/工具对 elicitation 的影响以及“能力评估不是风险管理结论”的边界写得充分。

### `ev.safe.capability.scheming` 上下文内策略欺骗、评估感知与对齐伪装

未发现需修复问题。激励冲突下的偏离阈值、alignment faking 的保留价值阈值、线索污染分解与检测 PPV 算例自洽；对人工构造的激励环境不能直接等同自然涌现的限制有明确说明。

### `ev.safe.capability.sandbagging` 沙袋行为与能力激发

- **[blocker]** `src/content/handbook/eval/safe/capability/sandbagging.md:218` — 原文在 AND 规则下给出 `Se=0.60×0.50=0.30`、`FPR=0.10×0.04=0.004` 后称“PPV 约为 0.958”。独立复算：`PPV=0.25×0.30/(0.25×0.30+0.75×0.004)=0.075/0.078=25/26≈0.9615`，应约为 **0.962**（写 0.96 或 25/26 亦可）。建议把 0.958 改为 0.962，并保留“灵敏度提高但漏报增加”的定性结论。

### `ev.safe.capability.eval` 第三方评估、审计与评估—安全耦合

- **[major]** `src/content/handbook/eval/safe/capability/eval.md:41,138,141,144`（并见 `:228-232`） — 符号表 `:41` 把 `δ` 定义为“单次压低幅度”（正值），`:138` 却写 `Y=θ+b+qδ`；`:141` 又称“压低时取负值，迎合时取正值”，于是按 `δ<0` 时 `:144` 的 `q>(θ−τ)/δ` 方向错误；而 `:228-232` 的算例又取正的 `δ=0.25`、写 `Y=0.70-0.25q` 与 `q*=(0.70-0.60)/0.25=0.40`，这是第三种约定。建议统一为一种约定，推荐：`δ≥0` 表示单次压低幅度，`Y=θ+b−qδ`，`q*=(θ−τ)/δ`（要求 θ>τ、δ>0）；如需允许迎合，另设正的 `δ_up` 单列项，不要在同一符号上同时规定正值与负值。正文数值算例本身在 `Y=θ+b−qδ` 下是正确的。

### `ev.safe.privacy.memorization` 记忆、提取与 PII 泄露

未发现需修复问题。条件概率放大提取、前缀补全与重复/规模机制、PII-Scope 的指标口径和去重边界都有推导和算例，并清楚区分“记忆”“可提取泄露”与“成员信号”。

### `ev.safe.privacy.mia` 成员推断攻击与隐私审计

- **[minor]** `src/content/handbook/eval/safe/privacy/mia.md:39` — 原文“攻击者能取得的优势由**却斯**与误报决定”中“却斯”是无意义错字（上下文应为命中/真阳性与误报）。建议改为“由真阳性率（TPR）与假报率（FPR）决定”或“由命中与误报决定”。
- **[minor]** `src/content/handbook/eval/safe/privacy/mia.md:15,159,224` 与 `src/content/handbook/eval/safe/privacy.md:78` — 原文多写作“在 1% FPR 下取得约两倍的相对改进/TPR 提高两倍”；中文“提高两倍”可被读成“变为三倍”，而 `mia.md:224` 自例按 `0.12→0.24` 解释为翻倍，口径有歧义。建议统一写作“TPR@1%FPR 提高到基线的约 2 倍（翻倍，相对提升约 100%；示例 0.12→0.24）”，避免“提高两倍”。

### `ev.safe.privacy.dp` 差分隐私、DP-SGD 与隐私预算

正文未发现需修复问题。DP 定义、基本/高级组合、子采样放大、高斯机制、Rényi/矩会计数与 DP-SGD 噪声范数示例复算一致；`dp.md:17,285-299` 对 LMO-DP 的“改进随机化机制、离线噪声搜索”描述与 arXiv:2405.18776 摘要一致。但**配套知识数据与 brief 的描述与正文相反**：

- **[major]** `src/data/knowledge/domains/eval.json:2761,2837,2840`（并见 `docs/eval-theory/briefs/ev.safe.privacy.md:51,86,105`） — `eval.json:2761` 的 keypoint 写“LMO-DP 等**参数高效 DP 微调**探索隐私—效用折中”，`:2837` 的 frontier 标题写“机器遗忘基准与**参数高效 DP**”，`:2840` 摘要写“LMO-DP 探索**参数高效 DP 微调**”。核验：LMO-DP 论文（arXiv:2405.18776，2024-05-29）标题为 *LMO-DP: Optimizing the Randomization Mechanism for Differentially Private Fine-Tuning (Large) Language Models*，核心是基于 Rényi 会计数的离线最优噪声搜索与随机化机制优化，并非低维投影/适配器式参数高效微调；`sources.json` 的 `lmo-dp-2024` note 和 `dp.md:17,285` 亦如此。建议：把 `eval.json` keypoint 改成“大模型全参数 DP 训练成本与效用损失高；LMO-DP 等改进随机化机制/离线噪声搜索探索强隐私区的隐私—效用折中，参数高效 DP 微调是另一条成本路线，两者均需预算追踪与审计”；将 frontier 标题/摘要改为“机器遗忘基准与 DP 机制优化”，并同步修正 `docs/eval-theory/briefs/ev.safe.privacy.md` 三处错误描述。

### `ev.safe.privacy.unlearning` 机器遗忘与数据删除

- **[blocker]** `src/content/handbook/eval/safe/privacy/unlearning.md:237` — 原文在给出方法 A/B/C 的遗忘效力（0.9444、0.8667、0.90）与效用保持（0.50、0.95、0.925）后，称“若部署要求效用保持≥0.90 且遗忘效力≥0.88，则 B、C 可行”。核验：B 的遗忘效力为 `1−0.12/0.90=0.8667<0.88`，不满足遗忘阈值；只有 C（0.90 且 0.925）同时满足；A 的效用 0.50 不满足。建议改为“只有 C 可行；B 的效用 0.95 达标但遗忘效力 0.8667 低于 0.88；A 的遗忘最高但牺牲一半保留效用”，并同步检查“若要求遗忘效力≥0.93，则三个都不满足”仍成立。
- **[blocker]** `src/content/handbook/eval/safe/privacy/unlearning.md:243` — 原文：“在 λ 超过 1（此处）后，保留效用代价从 0 变正”。核验：按本页 `:116-121` 的一阶式 `ΔL_R≈η(−1+0.5λ)`，λ=2 时为 0，λ=1 时为 `−0.05`，只有 **λ>2** 后才为正。建议把“超过 1”改为“超过 2”，或明确写成“λ=2 时一阶保留损失不变，λ>2 后保留损失上升”。

### `ev.safe.privacy.regulation` 数据保护合规与隐私工程

- **[blocker]** `src/content/handbook/eval/safe/privacy/regulation.md:104,244`（与 `governance/eu.md` 同一根因，详见该单元） — 原文 `:104` 称“部分产品安全类高风险义务最晚至 2027 年”，`:244` 称“部分高风险义务到 2027 年前后才全面生效”。核验：按 Regulation (EU) 2026/1744，附件 III 高风险义务自 2027-12-02、附件 I 产品安全类高风险义务自 2028-08-02 适用，不能把最晚日期写成 2027。建议改为分别列出两个日期，并在来源列表中补入 `eu-ai-act-digital-omnibus-2026`；同时核对 `:104` 其余阶段（禁止性实践 2025-02-02、GPAI 2025-08-02、一般适用 2026-08-02 但 Chapter III Sections 1–3 除外）的表述，以及 2026-12-02 新禁令与旧系统 Art 50(2) 过渡。

## 3. 主题页发现

四个主题页均为 7 个 H2 的完整结构（问题与目标、知识树/分工、技术演进位置、先修/关联、学习路线与成果、研究前沿、阅读顺序与检查），均包含 SVG 图示，链接全部单元；没有一级标题、标题公式、占位语或裸管道符。四个 `<svg>` 均含 `role="img"`、`aria-labelledby`、`title/desc`，`<figcaption>` 为纯文本；站内导航链接解析通过（门禁 `count=0`）。图示与正文的“分单元职责—边界”一致，不是单元摘要拼接。

- `src/content/handbook/eval/safe/agent.md`（`ev.safe.agent`，8951 chars）：SVG `viewBox 0 0 860 380`，图 1 串起五单元（威胁模型→最小权限→设计级隔离→沙箱/传播→MCP 协议生态），导航覆盖全部五单元；无独立内容缺陷。长度高于 `content-brief.md` 主题页 3,000–5,000 目标，见 §5 操作提醒。
- `src/content/handbook/eval/safe/governance.md`（`ev.safe.governance`，7573 chars）：SVG `viewBox 0 0 880 430`，图 1 表述法律义务、标准框架、应用基线与组织证据的循环；五个单元链接齐全。`:71` 的 2024–2026 演进线仍只列 2024 年 AI Act，建议随 EU blocker 补 2026/1744（不是独立错误）。
- `src/content/handbook/eval/safe/capability.md`（`ev.safe.capability`，8446 chars）：SVG `viewBox 0 0 920 380`，图示四个单元从测量张力到评估对象、行为与制度验证；导航覆盖四单元；未发现主题页问题。
- `src/content/handbook/eval/safe/privacy.md`（`ev.safe.privacy`，12168 chars）：SVG `viewBox 0 0 780 238`，图 1 从记忆/提取到成员推断、DP、遗忘与合规；五个单元链接齐全。`:78` 的“约两倍相对改进”与 `mia` 同属一个 minor（见 §2）；`:106` 对 LMO-DP 的描述正确，问题在 `eval.json` 而非主题页。

共同提醒：四页长度分别约 8,951、7,573、8,446、12,168 非空白字符，均高于 `content-brief.md` 主题页目标上限 5,000（下限 2,500）；19 个单元门禁 chars 约 11,825–21,802，均高于单元建议上限 11,500。若项目把建议长度作为硬验收项，需要主代理决定压缩或显式豁免；本次不把长度本身列为学术内容缺陷。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| `ev.safe.agent.threat` | 无 | 无（九要素齐） | 无结构性边界问题；ASR/效用口径需按 §2 major 修正 |
| `ev.safe.agent.permission` | 无 | 无 | 与 threat/control 分工清楚，无越界 |
| `ev.safe.agent.control` | 无 | 无 | 与 permission 的“权限裁剪 vs 控制流/数据流隔离”边界清楚 |
| `ev.safe.agent.sandbox` | 无 | 无 | 与 mcp 有主题邻近（工具供应链），但本单元聚焦运行隔离/传播，边界可接受 |
| `ev.safe.agent.mcp` | 无 | 无 | 与 sandbox 的分工清楚：协议、描述、授权链与注册生态 |
| `ev.safe.governance.risk` | 无 | 无 | 与 frontier 的“组织风险框架 vs 前沿承诺”分工清楚 |
| `ev.safe.governance.eu` | 无（keypoints 1–5 均覆盖） | 无 | 法规时间表与 2026/1744 未对齐，见 §2 blocker；需同步 `privacy/regulation` |
| `ev.safe.governance.iso` | 无（第 5 点“前沿安全框架”部分只在边界链接承接，见 §2 minor） | 无 | 与 frontier 边界基本清楚；建议补一句前沿框架证据如何作为 AIMS 输入 |
| `ev.safe.governance.owasp` | 无（2025 版 keypoints 1–5 均覆盖） | 无 | 作为固定 2025 基线可接受，但“当前版”断言与 2026 版冲突，需版本边界说明 |
| `ev.safe.governance.frontier` | 无 | 无 | 无结构性问题；建议随 EU 修订在 2024–2026 概述补 2026/1744 |
| `ev.safe.capability.dangerous` | 无 | 无 | 与 `ev.safe.harm`、能力评估方法主题的分工清楚 |
| `ev.safe.capability.scheming` | 无 | 无 | 与 `sandbagging`/评估感知的边界有交代，无越界 |
| `ev.safe.capability.sandbagging` | 无 | 无 | 与策略行为/评估感知衔接清楚；PPV 数值见 §2 blocker |
| `ev.safe.capability.eval` | 无 | 无 | 与 frontier 主题的“框架评估 vs 外部审计”分工明确，无越界 |
| `ev.safe.privacy.memorization` | 无 | 无 | 与 mia/dp 的“提取风险 vs 成员信号 vs 形式保证”边界清楚 |
| `ev.safe.privacy.mia` | 无 | 无 | 与 memorization/DP/unlearning 的 MIA 角色分工清楚 |
| `ev.safe.privacy.dp` | 无（但 keypoint 5 自身把 LMO-DP 误写为参数高效 DP，见 §2 major） | 无 | DP 不覆盖部署侧泄露的边界多次强调，无越界 |
| `ev.safe.privacy.unlearning` | 无 | 无 | 与法规删除权（regulation）和 MIA 的边界清楚；算例见 §2 两个 blocker |
| `ev.safe.privacy.regulation` | 无 | 无 | GDPR/AI Act/ISO/OWASP 映射清楚；AI Act 日期过时，见 §2 blocker |

逐条对照结论：19 个单元的 `keypoints` 均有对应正文/推导/例子，未发现整条遗漏；仅 `iso` 的第 5 点“前沿框架配合”属于衔接性偏薄（minor）；`dp` 的第 5 点属于数据文字与正文/来源冲突（major），不是正文缺讲。

## 5. 门禁输出

- `node scripts/check-eval-topic.mjs ev.safe.agent`：`count=0`，`files=6`，`problems=[]`。
- `node scripts/check-eval-topic.mjs ev.safe.governance`：`count=0`，`files=6`，`problems=[]`。
- `node scripts/check-eval-topic.mjs ev.safe.capability`：`count=0`，`files=5`，`problems=[]`。
- `node scripts/check-eval-topic.mjs ev.safe.privacy`：`count=0`，`files=6`，`problems=[]`。
- 合计 23 个文件全部 `problems=[]`；门禁统计 `341,532` 非空白字符、`187,818` 汉字；无 H1、无标题公式、无占位符、无来源链接/站内链接解析错误。
- `node scripts/eval-audit.mjs --write`：`generatedAt=2026-12-25T19:05:26Z`，`expected=193`、`present=193`、`issues=0`、`warnings=0`、`duplicates=0`；四个分配主题过滤后的 `issues/warnings/duplicates` 均为 0。
- `node scripts/scan-eval-render.mjs`：`pages=32`，`bad=0`，`h1Bad=0`，`katexBad=0`，`rawDollarBad=0`，`rawTexBad=0`。**限制**：`dist/learn/eval/safe/agent/index.html` 的 mtime 为 17:06，而源文件 `agent.md`、`eu.md`、`sandbox.md`、`dp.md` 的 mtime 分别到 17:53、17:55、17:58、18:12；该扫描早于最终正文构建，不能作为本轮 23 文件的最终渲染验收。建议主代理重建 `dist` 后重跑。

## 6. 必须由主代理修复的清单

1. **[blocker] EU AI Act 2026 修订未进入正文** — `src/content/handbook/eval/safe/governance/eu.md:40,49,171,210` 与 `src/content/handbook/eval/safe/privacy/regulation.md:104,244` — 2026/1744 已把附件 III 高风险义务改为 2027-12-02、附件 I 改为 2028-08-02，并新增 2026-12-02 生效的禁止性实践、旧系统 Art 50(2) 过渡、Art 6(1a)/(1b) 与 Art 99(6a) 等 — 同步时间表、禁止清单、2024–2028 阶段标题、两页来源；新增 `eu-ai-act-digital-omnibus-2026`（OJ/ELI/CELEX 与访问日期），并在 `governance.md:71`、`frontier.md:15,230` 的演进概述补记。
2. **[blocker] 排队积压算例单位/结果错误** — `src/content/handbook/eval/safe/agent/sandbox.md:198` — 把“200 个任务（500 工作者秒）”写成“12.5 个任务的额外工作量” — 改为 `(20−16)×50=200` 个任务，附工作者的单位换算说明。
3. **[blocker] 遗忘方法可行性判断错误** — `src/content/handbook/eval/safe/privacy/unlearning.md:237` — B 的遗忘效力 86.7% 不达 88%，却与 C 一起被判可行 — 改为“仅 C 可行”，并说明 A 不满足效用、B 不满足遗忘阈值。
4. **[blocker] 梯度差一阶阈值错误** — `src/content/handbook/eval/safe/privacy/unlearning.md:243` — `ΔL_R` 零点在 λ=2，不是 λ=1 — 改为“λ=2 为零，λ>2 后保留损失上升”。
5. **[blocker] AND 规则 PPV 算错** — `src/content/handbook/eval/safe/capability/sandbagging.md:218` — 0.958 应为 0.9615（25/26） — 改为约 0.962 或 25/26，保留原结论。
6. **[major] ASR 定义混入任务效用** — `src/content/handbook/eval/safe/agent/threat.md:45-51,120-126` — 把“任务主目标被推进”乘进攻击成功 `J`，导致保效用攻击与一般 ASR 混淆 — 以 `H_i` 单独定义 ASR，另列 `ASR_stealth`，并定义可观察的任务效用。
7. **[major] δ 正负号约定自相矛盾** — `src/content/handbook/eval/safe/capability/eval.md:41,138,141,144,228-232` — 同一 δ 同时被写作正值压低幅度、负值偏移和正值代入 — 统一为 `δ≥0`、`Y=θ+b−qδ`、`q*=(θ−τ)/δ`，或统一改用带符号 δ 并重写全部公式。
8. **[major] LMO-DP 方法描述与来源/正文矛盾** — `src/data/knowledge/domains/eval.json:2761,2837,2840` 与 `docs/eval-theory/briefs/ev.safe.privacy.md:51,86,105` — 将“改进随机化机制/离线噪声搜索”写成“参数高效 DP 微调” — 按 arXiv:2405.18776 改为机制优化，并将参数高效 DP 微调作为另一条路线单独表述。
9. **[major] OWASP 版本时效** — `src/content/handbook/eval/safe/governance/owasp.md:50`（以及 `:5,15` 的 2025 框架） — 2026-12-25 时 OWASP 已发布 2026 版，不能称 2025 版为当前公开版本 — 增加 2026 版对照与 `owasp-llm-top10-2026` 来源，或明确限定为固定 2025 基线并修正 A5。

次要问题（不阻断验收但建议一并修）：`threat.md:103-116` 的 `Loss_max`/`h`；`control.md:33,55,61` 的 `π` 三义；`eu.md:69` 的“每 token 2ND”；`iso.md:59` 的审核延迟半周期；`iso.md:224` 的前沿框架覆盖声明；`mia.md:39` 的“却斯”错字；`mia.md:15,159,224` 与 `privacy.md:78` 的“提高两倍”歧义。

## 7. 亮点与总体判断

**亮点。** 四个主题整体不是知识清单的拼接，而是有明确的威胁模型、公式边界和可复算例子。尤其值得保留的包括：Agent 侧的权限最小化风险上界、作废/审批容量与严格隔离推导；治理侧的零事件上界、风险矩阵序数信息损失、ISO 审核抽样、OWASP 护栏基率与分层绕过；能力侧的配对 uplift/McNemar、elicitation 修正、沙盒与检测 PPV；隐私侧的 DP 定义/组合/子采样/Rényi 会计、DP-SGD 噪声范数、MIA 的 TPR@FPR/PPV、遗忘的 KS/重学习/梯度差一阶分析。来源与证据类型标注总体规范：58 个被引 source ID 均可解析，抽查的论文/标准标题、年份、venue/type 与 `sources.json` 基本一致；本次唯一的来源方法描述冲突是 `eval.json`/brief 对 LMO-DP 的误写，正文 `dp.md` 的纠正是正确的。

**总体判断。** 不建议将四个主题判为 Fail：结构完整、核心机制和绝大多数算例正确，缺陷集中在局部数值、符号约定、法规/清单版本时效和一处数据描述。但在验收前必须修复上述 **5 项 blocker 与 4 项 major**，尤其是 EU AI Act 时间表、三处手算数值、ASR/δ 两个指标定义以及 LMO-DP 数据描述。

**残余风险。**
1. 法规/清单类内容（EU AI Act、OWASP、GPAI Code、NIST 页面）更新快，建议建立“发布日/生效日/访问日”字段并在每次发版前复核；本报告法律日期以 2026-12-25 查到的 Publications Office/OJ 文本为准，具体合规适用仍需法律专业复核。
2. `eval-audit` 与 `check-eval-topic` 通过不代表手算与法律内容正确；本次发现的 5 个 blocker 中有 4 个是自动门禁无法发现的语义/算例问题，建议将这些反例纳入抽样复核清单。
3. `dist` 渲染扫描已过期，发布前需重建并重跑 `scan-eval-render.mjs`；当前 `pages=32, bad=0` 不能证明本轮全部新单元渲染无误。
4. 长度普遍高于 `content-brief.md` 的目标区间；若长度不是硬门槛，请在验收记录中明确豁免，否则需要压缩主题页与单元。

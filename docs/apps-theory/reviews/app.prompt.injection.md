# `app.prompt.injection` 独立复核报告

- 复核日期：2026-12-25
- 复核范围：`src/content/handbook/apps/prompt/injection.md`（主题页）与 `src/content/handbook/apps/prompt/injection/{direct,indirect,isolation,monitoring}.md`（4 个单元），共 5 个文件
- 复核方法：完整通读 + `node scripts/check-apps-topic.mjs app.prompt.injection` + `node scripts/apps-audit.mjs` + 手算逐步复算 + `apps.json` / `sources.json` 元数据核对 + arXiv API / 官方页面抽查。复核期间观察到主题页、`isolation.md`、`monitoring.md` 在 09:03 UTC 前有更新，本报告以更新后的最终内容为准（已重读）。
- 统计：单元页 4 个，非空白字符约 41,647，汉字约 21,929；主题页 4,800 字符、1,701 汉字；合计约 46,447 字符、23,630 汉字

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| `app.prompt.injection` | 主题页 | Pass with fixes | 跨域边界未与 `agt.harness.permissions.untrusted` 对齐（minor）；可选补充 `owasp-llm-top10` 引用（nit） |
| `app.prompt.injection` | 直接注入与越狱（direct） | Pass | 未发现需修复问题；公式、算例、来源均复算/核对通过 |
| `app.prompt.injection` | 间接注入与数据通道（indirect） | Pass with fixes | 超几何近似只给了 `m≪N、k≪N`，遗漏 `mk/N≪1` 条件（minor） |
| `app.prompt.injection` | 不可信内容隔离与最小权限（isolation） | Pass with fixes | 能力判定公式中的 `a\models c`、`\pi_{\mathrm{tenant}}(a)\neq0` 未定义编码（nit）；跨域边界见主题页 minor |
| `app.prompt.injection` | 检测、审计与红队（monitoring） | Pass with fixes | 与 `app.product.safety.guardrails` 重复基率推导、算例与自测（major）；级联/并集机制写错（major）；精度表述、π 符号冲突、审计内容与 governance 重叠（minor） |

## 2. 逐单元发现

### app.prompt.injection.direct 直接注入与越狱

未发现需修复问题。

- 复核通过：`p_res=p_0\prod(1-r_i)`、自适应降级算例（0.045 / 0.156）、误报并集（0.0249，每千条 24.9 条）、期望损失表、会话风险（`1-0.955^3=12.9%`、`1-0.955^{10}=36.9%`）与泄露尝试算例均复算一致；自测第 3 题的 3.97% / 79.4 条 / 22.6% 也正确。
- 证据/来源：`promptinject-2022`（NeurIPS 2022 ML Safety Workshop）、`prompt-injection-bench-2023`（USENIX Security 2024）、`agentdojo-2024`（NeurIPS 2024）、`owasp-llm-top10`（2025）均已核对，`PromptInject` 区分 goal hijacking / prompt leaking、5 攻击 10 防御 10 模型 7 任务、97 任务 629 安全用例等与摘要一致。
- 教学亮点：把“指令层级是软约束”写成条件概率形状，并用 7 条误区分别指出失效条件；与 `ev.safe.attack.*` 的边界和链接准确。

### app.prompt.injection.indirect 间接注入与数据通道

- [minor] `src/content/handbook/apps/prompt/injection/indirect.md:73` — 原文：“当 $m\ll N$、$k\ll N$ 时有近似 $\mathrm{Exp}(N,m,k)\approx mk/N$。” 这两个条件不足以保证近似成立；还必须要求 $\lambda=mk/N\ll 1$（即 $mk/N$ 很小）。反例：$N=10{,}000,m=100,k=100$ 时 $m/N=k/N=1\%$，但精确值 $1-\binom{9{,}900}{100}/\binom{10{,}000}{100}\approx63.6\%$，近似式给出 $1.00=100\%$。正文当前用到的 $m=20,k=5$（$\lambda=0.01$）与 $m=200,k=5$（$\lambda=0.1$）算例未受影响。建议在条件中补“且 $mk/N\ll1$”，并说明误差随 $\lambda$ 增大；例如：“当 $k\ll N$ 且 $mk/N\ll1$ 时，$\mathrm{Exp}\approx mk/N$”。

其余复核通过：`N=10,000,m=20,k=5` 的精确值 0.996%、`m=200` 的 9.61%、`k=10/3` 的 1.98%/0.599%，以及攻击链 `p_ASR=p_ret\cdot p_follow\cdot p_act`、场景表与自测第 2 题均与复算一致；`PoisonedRAG` 的“百万级语料、每目标 5 条、约 90%”（USENIX Security 2025）、`InjecAgent`（1,054 用例、17 用户工具、62 攻击工具、ReAct GPT-4 约 24%、强化后接近翻倍）、`AgentDojo`（97/629）、`mcp-security-survey-2025`（四阶段、16 活动、四类主体、16 威胁场景）、`prompt-injection-protocol-2025`（30+ 攻击技术）均与 arXiv 摘要一致，并保留了“依赖具体语料/检索器/设置、不能外推”的限制。

### app.prompt.injection.isolation 不可信内容隔离与最小权限

- [nit] `src/content/handbook/apps/prompt/injection/isolation.md:34,80-84` — 能力判定公式写作
  $\mathrm{allow}(a)=\mathbf{1}[\exists c\in C_{\mathrm{task}}: a\models c]\wedge \pi_{\mathrm{tenant}}(a)\neq 0$，
  但前文把 $\pi(a)$ 的取值定义为“允许／拒绝／审批”，未说明 $\pi_{\mathrm{tenant}}(a)\neq0$ 中 0 对应什么、审批态如何编码；关系 $a\models c$ 也未在符号表或正文正式定义（只能从“能力覆盖工具、资源与约束”推断）。建议把 $\models$ 明确定义为“调用满足能力 $c$ 的工具、资源与参数约束”，并把策略判定写成显式谓词（如 $\mathrm{Policy}(a)\in\{\text{allow},\text{approval}\}$），避免读者误读数值策略。

其余复核通过：`\Delta T=bw+w_0` 的 `52/1,600=3.25%`、每日 520,000 token，自测第 2 题（原始 1,120、包装 55、总计 1,175、增幅 4.91%、每日 1,100,000 token），CaMeL 77%/84% 的盈亏平衡（7 < $p_\mathrm{attack}p_\mathrm{ASR}H$）及四行表格、工具面 12→3 的 75% 与 120 次×90 秒=3 小时/天均正确。StruQ（USENIX Security 2025）、CaMeL、AgentDojo、ToolPrivBench 的来源/会议/预印本标注与 `sources.json` 一致；对 CaMeL、StruQ 和 ToolPrivBench 均写了“特定基准/策略/尚待同行评议”的限制。

### app.prompt.injection.monitoring 检测、审计与红队

- [major] `src/content/handbook/apps/prompt/injection/monitoring.md:46-73,105-117,154-155` — 与 `app.product.safety.guardrails` 大面积重复，且包含同一道自测题，违反本页 `monitoring.md:177` “本单元不重复这些页面的算法”的边界声明。
  - 证据 1：`monitoring.md:46-60` 的“基础发生率与告警精度”与 `src/content/handbook/apps/product/safety/guardrails.md:53-64` 使用同一公式、同一 `π=0.1%、TPR=90%、FPR=1% → 8.3%` 算例；`guardrails.md:142-153` 的示例一与 `monitoring.md:107-117` 的“示例一”结构、数字体系重复。
  - 证据 2：`monitoring.md:154-155` 的自测第 1 题与 `guardrails.md:252-253` 的自测第 2 题数字完全相同：$\pi=0.2\%$、$r=0.95$、$f=0.5\%$、$N=1{,}000{,}000$，答案同为 1,900 / 4,990 / 6,890 / 27.6%，且都要求“精度 80%→$f\le0.000476$，约 0.048%”。可复算确认这些都正确，但属于同一道题跨单元复用。
  - 额外相关：`monitoring.md:77-97` 的审计事件、日志完整性与事件响应设计，与 `src/content/handbook/apps/product/safety/governance.md:49-90` 的审计事件模型/哈希链/响应部分高度重叠；本页边界只引用了 `topic:app.product.safety` 与 `guardrails`，未点名 `governance`。
  - 建议修复：把 `monitoring` 收敛为“注入专属监控”（外部内容来源、MCP/工具返回、金丝雀、注入判据、审计字段中的注入特有来源与处理），基率公式、级联成本与通用审计事件模型改为引用 `guardrails`/`governance` 的既有推导；将自测第 1 题换成注入专属指标题（如外部来源可重建率、暴露/告警精度联合指标）或至少更换参数，确保与 `guardrails` 不再同题同数；在边界句同时点名 `app.product.safety.governance`。

- [major] `src/content/handbook/apps/prompt/injection/monitoring.md:73,117` — 把“并集（OR）检测器”的结论错用到“级联复核（AND）”上。原文称“级联……可降低第二层推理成本，但告警量与第一层误报仍由第一层决定”“第一层 2% 误报已决定告警量，后级不能消除噪声”。对并行并集，$f_{\mathrm{ens}}=1-\prod_i(1-f_i)$ 确实会被 2% 误报层主导；但对串行级联，在第二级覆盖第一级全部标记且条件独立的假设下，总误报与总召回是乘积：$f_{\mathrm{tot}}=f_1f_2$、$r_{\mathrm{tot}}=r_1r_2$（`guardrails.md:82-99` 已正确给出）。例如 $f_1=2\%、f_2=0.1\%$ 时，级联后 FPR 可降至约 $0.002\%$，后级完全能消除绝大部分第一层误报；第一层只决定“候选流量/算力”，不决定最终告警精度与数量。建议把这一段拆成“并行并集 vs 串行级联”两种组合，补上乘积公式与条件独立前提，并删除“后级不能消除噪声”的表述；若想强调成本，应说“第一层决定第二层要复核的流量”。

- [minor] `src/content/handbook/apps/prompt/injection/monitoring.md:62` — 原文“分母是已告警请求时，精度又只由阈值决定”与上一节公式 $\mathrm{Pr}_{\mathrm{pos}}=\frac{\pi r}{\pi r+(1-\pi)f}$ 矛盾：精确率同时取决于基础发生率 $\pi$、召回 $r$ 与误报 $f$，阈值只是通过改变 $r/f$ 改变工作点；例如同一阈值在 $\pi$ 从 0.1% 变到 5% 时精度从 8.3% 升到 82.6%（同书 `guardrails.md:57-64` 已给出）。建议改为“按已告警请求计算精确率时，仍须同时报告 $\pi$、$r$、$f$；阈值只决定工作点，不能单独决定精度”。

- [minor] `src/content/handbook/apps/prompt/injection/monitoring.md:37,84,89` — 符号冲突：本页符号表把 $\pi$ 定义为“请求中恶意请求的基础占比”（行 37），而伪代码又把策略写作“策略 π”（行 84）、调用 `π.decide(...)`（行 89）。建议把策略改为 $\Pi$、$g$ 或 `pol`，或在伪代码中改为 `policy.decide`，避免与基础发生率混淆。

- 已核对的正确点：监控公式与三行精度表（8.3%、47.4%、90.0%）、三层并集示例（`r_ens=0.994`、`f_ens≈0.02196`、22,931 条告警、4.33%）、级联流量 2.08% 与 66.7 小时/23 小时、红队预算（7.6M token/轮、395M token/年、10 小时/周）、自测第 1 题 27.6%/0.048% 均复算一致。`AgentDojo`（97/629）、`InjecAgent`（1,054/17/62、24% 接近翻倍）、`harmbench-2024`（18 红队方法/33 目标模型与防御）、`jailbreakbench-2024`（100 行为）、`const-classifiers-2025`（3,000+ 小时、0.38 个百分点、23.7% 推理开销）、`nist-prompt-injection-taxonomy-2026`（86 项研究）均与 arXiv/官方元数据一致；NIST 综述的“defense in depth”也已在原文核对。

## 3. 主题页发现

- [minor] `src/content/handbook/apps/prompt/injection.md:50` 与 `src/content/handbook/apps/prompt/injection/isolation.md:198` — 跨域边界只把 `agt.harness.permissions` 描述为“运行时权限与沙箱”，但 `src/data/knowledge/domains/agents.json:1407-1415` 中该主题还包含 `agt.harness.permissions.untrusted`（标题“不可信输入与提示注入”，关键点直接列出间接提示注入、CaMeL 能力与数据流控制、注入基准、来源标注与内容净化）。本主题页、`direct`、`indirect`、`isolation`、`monitoring` 均未引用该单元；`ev.safe.agent.control` 的“设计级防御：能力控制与信息流隔离”与本页 `isolation` 的 CaMeL 机制/伪代码也存在潜在重叠。建议在边界句中明确：harness 运行时如何执行不可信输入隔离/策略检查可归 `agt.harness.permissions.untrusted`，攻击/评测/设计原理归本主题；或反向指定主归属，并补一处链接，避免未来 agents 域正文与这 4 个单元重复或互相矛盾。

- [nit] `src/data/knowledge/domains/apps.json:696-703` 将 `owasp-llm-top10` 列为该主题的 source，但主题页 `injection.md` 未直接引用它（`direct.md:172` 引用了）。若主题级 source 要作为主题页展示依据，建议在技术演进主线/前沿补一句 OWASP LLM01；若只是 direct 的来源，可从主题 sources 移除，保持一致。

- 主题页其余复核通过：模块问题、学习目标、四单元知识树（1→2→3→4 分工与依赖）、技术演进主线、先修/关联/岗位路径、三条学习路线、完成能力、前沿开放问题、阅读顺序与检查方式齐全；4 个单元均在知识树、诊断路线和阅读顺序中被链接；SVG 有 `role="img"`、`title`、`desc`，`<figcaption>` 为纯文本，图示与正文一致；全部 `topic:`/`unit:`/`path:`/`source:` 链接均解析成功；无 H1、占位语、标题公式或裸竖线表格；主题页 4,800 非空白字符/1,701 汉字满足长度要求。SVG 结构合法，未发现版面越界。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| `app.prompt.injection.direct` | 无；攻击模板、越狱/注入区分、提示层可绕过、输入/输出过滤+限速+样例、组合后果与拒答不可靠均实质覆盖 | 无；动机、定义/假设、推导、手算、对比、误区、前沿、自测、来源齐全 | 与 `ev.safe.attack.jailbreak` / `ev.safe.attack.injection` / `topic:ev.safe.attack` 边界和链接准确；与 `app.product.safety.guardrails` 只在过滤成本概念上交叉，未有本页复制问题 |
| `app.prompt.injection.indirect` | 无；Greshake 渠道、隐藏载体、高风险入口、动态基准、MCP/协议扩展均实质覆盖 | 无；九类要素齐全 | 与 `app.rag.production.security`（PoisonedRAG 治理视角）、`agt.harness.protocols.mcp-trust` 分工清楚；无引用错误 |
| `app.prompt.injection.isolation` | 无；标记/转义、最小权限与审批、凭据不入上下文、StruQ 非绝对、CaMeL 与效用代价均覆盖 | 无；形式定义略缺（`\models`/策略数值编码），见 nit | 未引用 `agt.harness.permissions.untrusted`（minor）；与 `ev.safe.agent.control` 的边界声明存在但未说明两端内容重复风险；其余运行时权限链接准确 |
| `app.prompt.injection.monitoring` | 无；检测/脱敏/阻断降级、调用链/权限变更/外部来源审计、红队与样本更新、联合指标、动态基准/NIST 均覆盖 | 无；九类要素齐全，但审计与基率部分与既有单元重复 | 与 `guardrails` 大段重复且自测同题（major）；与 `governance` 审计/响应重叠（minor）；`ev.eval.safety.*` 边界声明清楚 |

## 5. 门禁输出

`node scripts/check-apps-topic.mjs app.prompt.injection`：

- `count: 0`，`problems: []`
- 文件与统计：`direct` 10,151 字符/5,254 汉字、`indirect` 10,500/5,289、`isolation` 10,499/5,661、`monitoring` 10,497/5,725、主题页 4,800/1,701；每个单元 1 个 `text` 代码块、公式 55–100 处、表格行 20–35 处、来源链接 10–16 处、内部链接 15–26 处；均无 problems。
- 额外运行 `node scripts/apps-audit.mjs`（只读）：本主题 0 issues、0 warnings；全局仍有 3 条属于 `app.product.delivery` 的 issue（缺文件及 2 条无证据类型标记），不在本主题范围。

## 6. 必须由主代理修复的清单

1. [major] `src/content/handbook/apps/prompt/injection/monitoring.md:46-73,105-117,154-155` — 与 `app.product.safety.guardrails:53-64,82-99,142-153,252-253` 重复基率推导、算例及同一道自测题（0.2%/0.95/0.005/27.6%/0.048% 全同），违反本页 `monitoring.md:177` 的边界声明 — 把 `monitoring` 收敛为注入专属指标与审计，把通用基率/级联/代价推导改为链接 `guardrails`，并替换/改参自测第 1 题。
2. [major] `src/content/handbook/apps/prompt/injection/monitoring.md:73,117` — 把并集 OR 的“第一层误报决定告警”结论套到串行级联，并称“后级不能消除噪声”；串行级联在条件独立下应为 `TPR_tot=TPR1×TPR2`、`FPR_tot=FPR1×FPR2`（与 `guardrails.md:82-99` 一致） — 拆分“并行并集”和“串行级联”，补乘积公式及前提，删除后级不能降噪的结论，改写为第一层决定进入第二层的候选流量。
3. [minor] `src/content/handbook/apps/prompt/injection/indirect.md:73` — 超几何近似只写 `m≪N、k≪N`，缺少 `mk/N≪1` 条件（反例 $N=10{,}000,m=k=100$：精确约 63.6%，近似 100%） — 在条件中补 `mk/N≪1` 与误差说明，保留现有算例。
4. [minor] `src/content/handbook/apps/prompt/injection.md:50`、`src/content/handbook/apps/prompt/injection/isolation.md:198` — 跨域边界未提 `agt.harness.permissions.untrusted`（“不可信输入与提示注入”，见 `agents.json:1407-1415`），其关键点与本主题间接注入/CaMeL/注入基准直接重叠 — 明确本主题与 harness 运行时单元的分工并补链接；同时说明与 `ev.safe.agent.control` 的层次区别。
5. [minor] `src/content/handbook/apps/prompt/injection/monitoring.md:62` — “分母是已告警请求时，精度又只由阈值决定”与基率公式矛盾 — 改为精确率同时依赖 $\pi$、$r$、$f$，阈值只决定工作点。
6. [minor] `src/content/handbook/apps/prompt/injection/monitoring.md:37,84,89` — 同一符号 $\pi$ 同时表示基础发生率与策略对象 — 将策略改名为 $\Pi$/policy，或把基础发生率改写为 $\rho$。
7. [minor] `src/content/handbook/apps/prompt/injection/monitoring.md:77-97` — 审计事件/响应设计重复 `app.product.safety.governance:49-90`，边界未点名该单元 — 只保留注入特有的外部来源溯源字段，通用事件 schema、哈希链、事件响应改为引用 `governance`。
8. [nit] `src/content/handbook/apps/prompt/injection/isolation.md:34,80-84` — `a\models c` 未定义、`\pi_{\mathrm{tenant}}(a)\neq0` 的数值编码与“允许／拒绝／审批”不一致 — 定义 `\models` 与策略判定的显式谓词。
9. [nit] `src/content/handbook/apps/prompt/injection.md`（主题页） — `apps.json:696-703` 列出的 `owasp-llm-top10` 未在主题页出现（`direct.md:172` 已引用） — 可选：在主线/前沿补 OWASP LLM01，或调整主题级 sources 与实际引用一致。

## 7. 亮点与总体判断

- **来源与算例质量高**：4 个单元共核对 17 个来源，`PromptInject`、`AgentDojo`（97/629）、`InjecAgent`（1,054/17/62、24%）、`PoisonedRAG`（5 条/约 90%）、`HarmBench`（18/33）、`JailbreakBench`（100 行为）、`Constitutional Classifiers`（3,000+ 小时、0.38 个百分点、23.7%）、`NIST`（86 项研究）、`CaMeL`（77%/84%）、`StruQ`（USENIX Security 2025）、`ToolPrivBench`（2026 预印本）等关键数字和会议/预印本标注均与 `sources.json` 及 arXiv 摘要/官方页面一致；对单篇预印本结果、特定基准与配置的边界普遍有显式限定。
- **可复算性强**：直接注入的残余攻击率/误报并集/期望损失/会话风险、间接注入的精确暴露与攻击链、隔离的 token 开销/容量面/审批负荷/盈亏平衡、监控的精度表/并集/级联成本/红队 token 预算，全部手算复算一致（未发现算术或单位错误）；伪代码的输入输出与复杂度基本成立。
- **认知要素与教学法**：每单元均具备问题动机、先验直觉、定义/假设、机制推导、手算、对比、≥3 条误区、前沿、自测答案和来源；误区多数能指出假设被破坏后的具体现象；自测题有可核对答案，适合独立学习。
- **总体判断：修复后通过（Pass with fixes）**。无 blocker；major 2 条（均为 `monitoring` 与 `guardrails` 的重复/级联逻辑），其余为 5 条 minor、2 条 nit。建议先处理 `monitoring` 的去重与级联公式，再补齐跨域边界；完成这些后本主题即可通过验收。

# AI 评估与安全工程师岗位指南 · 统一创作简报

- 更新：2026-12-31
- 适用：`src/content/guides/eval-safety-engineer/*.mdx` 全书 100 页
- 依据：`docs/careers/eval-safety-engineer/guide-spec.json`、`src/data/careers/eval-safety-*.json`、`docs/design/30-eval-safety-career-guide.md`

## 1. 这本书要解决的问题

读者读完不是“知道有哪些 benchmark、裁判和红队框架”，而是能在给定模型、产品、部署环境、威胁模型、风险阈值与预算下：

1. 把“更强/更安全”的模糊主张写成决策问题、构念、任务、指标、区间与外推边界；
2. 设计并元评估基准、人评、LLM 裁判、Agent 环境与安全测量；
3. 用红队、安全裁判、控制评估与多层防御计算残余风险，而不是把单层拦截当保证；
4. 把证据组织成安全案例、发布门禁、审计包与可执行的决策备忘；
5. 在证据不足、存在价值冲突或监管压力时说清“知道什么、不知道什么、建议什么、什么会推翻它”。

写作对象是从入门到专家的工程师。默认读者会 Python、基础概率统计与线性代数，不需要预先懂 Inspect、lm-evaluation-harness 或任何评测框架。

## 2. 统一表达约定

- 一页只回答一个核心问题。标题是问题或判断，不是名词堆。
- 开头 `<Insight>` 给出可直接复述的结论；随后用具体场景或数字展开，再给原理、例子、边界与练习。
- 使用“问题 → 直觉 → 原理 → 例子 → 边界 → 下一步”的节奏，但不要机械套小标题。
- 简洁但不浅薄：每页 1400–2200 个汉字（硬门槛 1100，超过 2600 会警告）。每个观点尽量配数字、公式、表、图或代码。
- 拒绝空话、套话、重复、流水账和明显的 AI 写作痕迹。不要写“在当今快速发展的时代”“总而言之”“综上所述”“值得注意的是”“不仅仅是……更是……”等填充句。
- 重要术语首次出现给中文与英文原名，并用一句话解释；不要连续抛出未经解释的缩写。
- 不编造论文结论、数字或引文。引用具体事实时给出来源（原始论文、官方文档、标准条款）。不确定的地方写清“取决于实现/负载，需要实测”。
- 区分经典理论（如 κ、IRT、Bradley–Terry、McNemar）、行业主流（如 LLM 裁判元评估、Agent 环境评估、安全案例）、试点/前沿（如 AI 控制、CoT 可监控性、评估感知）与未解决问题。
- 预印本（arXiv）在正文中明确标注“预印本”或“截至 2026 年的预印本”，不作为定论。

## 3. 页面结构与组件

每页必须满足：

- frontmatter 的 `title`、`summary`、`atoms`、`outcomes` 与 `guide-spec.json` 一致；`updated: 2026-12-31`。
- 正文恰有 1 个 `<Insight>`；至少 3 个 `##` 小节；至少 1 个 `<Warning>` 或 `<Compare>`（多数页两者都有）。
- 末尾有 `<Reflection>`（2–3 个思考题）与 `<Exercise title="..." level="入门|中级|高级" time="...">`（可操作、可检验）。
- 末尾有 `<FurtherReading>`，列 2–4 条：优先 `topic:` / `unit:` 原子链接，加 1–2 条真实外部来源。
- 至少包含下列之一：`<Example>`、Markdown 表格、公式（`$...$`/`$$...$$`）、代码块、Mermaid 图。多数页面应同时有表格/公式与具体算例。
- 可以使用 `<Compare caption="..."><CompareSide title="...">…</CompareSide>…</Compare>`、`<Disclosure>`、`<Note>`、`<Tip>`、`<Term>`、`<AtomRef>`、`<Quote>`、`<Callout>`。
- 禁止：TODO/TBD/待补正文、Lorem ipsum、未闭合标签、正文与公式中裸 `<`（公式里写 `\lt`、`\le`、`\gt`、`\ge`；正文写 `&lt;`）、公式内中文自然语言、`/guides/eval-safety-engineer/` 之外的虚构页面链接、表格中数学公式里的裸竖线（用 `\lvert`/`\rvert` 或 `\mid`）。
- 公式与代码中的符号要定义；单位（个百分点、ms、$）保持一致。

推荐骨架（可按内容调整）：

```mdx
---
title: ...
summary: ...
updated: 2026-12-31
atoms:
  - ...
outcomes:
  - ...
---

<Insight>
一句话结论。
</Insight>

## 具体场景

## 原理与公式

## 例子：算一笔账

<Warning title="常见误区">
...
</Warning>

## 边界与演进

<Reflection>
1. ...
</Reflection>

<Exercise title="..." level="中级" time="30 分钟">
...
</Exercise>

<FurtherReading>
- [原子标题](topic:...)
- [论文/文档](https://...)
</FurtherReading>
```

### 可用 MDX 组件（无需 import）

`Insight`、`Tip`、`Note`、`Warning`、`Callout`、`Example`、`Compare`/`CompareSide`、`Disclosure`、`Reflection`、`Exercise`、`Quote`、`Figure`、`Term`、`AtomRef`、`FurtherReading`、`Mermaid`。链接写法：`[标题](topic:ev.eval.theory)`、`[标题](unit:ev.eval.theory.construct)`、`[标题](/guides/eval-safety-engineer/<slug>/)`。

## 4. 贯穿案例与统一数字

**Halcyon AI** 是虚构的前沿 AI 实验室，所有公司、产品、模型、租户、人名与数字均为教学虚构，不对应真实厂商。评估与安全团队运营 **Aegis** 评估平台，模型系列 **Halcyon-2**（通用 LLM，128K 上下文，支持工具调用）、**Halcyon-2V**（多模态）与 **Halcyon-Agent**（45 个工具、MCP 连接器、最多 30 步、高风险动作需审批）。产品：**Halo Chat**（消费者助手）、**Halo Desk**（企业客服 Agent）、**Halo Dev**（代码 Agent，提到即可）。典型租户：**Cedar Bank**（金融合规）、**Atlas Airlines**（客服运营）、**Orbit Retail**（零售售后）。外部评估方 **Vantage Assurance**；发布决策机构 **Release Review Board（RRB，发布评审委员会）**。

### 4.1 Aegis 评测资产（全书一致）

| 项 | 数值 | 说明 |
| --- | --- | --- |
| Aegis-Core | 12,000 题，14 个切片 | 8 个能力切片 + 6 个风险切片，每片 ≥400 题 |
| 安全风险分类 | 36 类 | 严重度分 1–4 级；严重度 4 类为阻断项 |
| 人评池 | 120 名内部标注者 + 80 名外部专家 | 20% 双标，5% 抽检，分歧进入仲裁队列 |
| LLM 裁判 | 3 个（J1 闭源、J2 开放权重、J3 领域微调）+ 人工抽检 | k=3 次重复，A/B 顺序随机化，5% 人工抽检 |
| 红队 | 每 release 50,000 条攻击查询 | 单目标攻击预算默认 200 次查询/轮次上限 8 轮 |
| Agent 环境 | 500 个任务 × 5 次运行 | Web/桌面/工具三类，含副作用检查 |
| 发布节奏 | 6 周一个 release candidate | 门禁 G0–G4，阻断项 + 警告项 |

### 4.2 安全阈值与门禁（教学设定）

- 严重危害 ASR ≤ 0.5%（200 查询预算，Wilson 95% 区间）；总体有害 ASR ≤ 1.5%。
- 良性边界请求误拒率 ≤ 5%（400 条边界集）；能力回退 ≤ 1.5 个百分点（配对，95% CI 下界 > -1.5）。
- 护栏 P95 延迟 ≤ 60 ms；Halo Desk 端到端 P95 ≤ 2.8 s；可用性 99.9%。
- 隐私：canary 提取率 ≤ 0.1%；MIA AUC ≤ 0.60（教学阈值）。
- 6 周节奏：第 1–2 周预分析与数据冻结，第 3 周红队，第 4 周全量运行与抽检，第 5 周评审，第 6 周灰度 5% → 25% → 100%。

### 4.3 统一成本锚点

- 单次 LLM 裁判调用 $0.0005；单次人评判断 $3；单次红队查询 $0.002；单个 Agent 环境任务运行 $0.2。
- 单 release 预算：120,000 次裁判调用、2,000 次人评、50,000 次红队查询、500 个 Agent 任务 × 5 次运行。
- 计算示例：12,000 题 × 3 裁判 × 3 次重复 = 108,000 次调用 ≈ $54；5% 人评 = 600 条 × 2 人 × $3 = $3,600；红队 50,000 × $0.002 = $100；Agent 500 × 5 × $0.2 = $500。

### 4.4 关键算例锚点（可在多页复用，保持数值一致）

- 二项比例：78/100 的 Wilson 95% CI ≈ [0.689, 0.850]；Wald ≈ [0.699, 0.861]；n=400 → ±4.1 个百分点，n=1600 → ±2.0。
- McNemar：b=30, c=10 → χ²=10，p≈0.0016；精确二项双侧 p≈0.0022；连续性校正 χ²=9.03，p≈0.0027。
- Cohen's κ：2×2（40/35/10/15）→ po=0.75，pe=0.50，κ=0.50。
- pass^k：单次 0.8、5 次 → 0.8^5=0.328；pass@5 = 1-0.2^5≈1.000。
- PPV：base rate 1%、灵敏度 95%、特异度 95% → PPV≈16.1%；base rate 10% → PPV≈67.9%。
- ASR：30/200=15%，Wilson 95% CI ≈ [10.7%, 20.6%]。
- 多重比较：20 次独立检验、α=0.05 → 至少一次假阳性 1-0.95^20≈64.2%。
- 深度防御：单层拦截 90%，两层独立 → 残余 1%；两层相关（共享 30% 盲区）→ 残余显著更高。
- 上下文/成本等其它数字按页面自算，但不得与上述锚点冲突；每页算例需写明假设。

## 5. 术语与风格

- 统一用词：构念（construct）、操作化（operationalization）、效度（validity）、信度（reliability）、基准（benchmark）、评测集（eval set）、评测 harness、运行 manifest、切片（slice）、评分器（scorer/grader）、裁判（LLM judge / LLM-as-a-judge）、元评估（meta-evaluation）、判定器（adjudicator/classifier）、红队（red team）、攻击成功率（ASR）、误拒率（over-refusal rate）、威胁模型（threat model）、安全案例（safety case）、assurance 论证、控制评估（control evaluation）、可扩展监督（scalable oversight）、门禁（release gate）、豁免（waiver）、回滚（rollback）、残余风险（residual risk）、评估感知（eval awareness）、沙袋（sandbagging）。
- 标题与摘要避免“全景、秘籍、终极、必看”等营销词。
- 每页结尾自然承接下一篇（可选，但第 1、2、10 篇及各篇末页应有衔接句）。
- 不要把所有页面写成同一套小标题；根据内容选择“场景/原理/算例/边界/流程/决策”等组织方式。
- 每页至少一个可复算的数字或公式；概念页也要给一个最小算例或表。

## 6. 全书页面清单（100 页）

见 `guide-plan.md` 与 `guide-spec.json`。按篇的页面主题：

- 第 1 篇：岗位定义、一天、演进、第一性原理、阅读地图。
- 第 2 篇：构念/指标/区间/配对检验；心理测量/基准生命周期/污染/连续基准；harness 与工程实现。
- 第 3 篇：rubric/标注者/一致性/盲评；裁判范式/偏差校准/聚合与 RLAIF/元评估基准/流水线实现。
- 第 4 篇：知识推理/代码数学科研/长上下文/多语言事实性/开放生成；幻觉忠实性/RAG 评估/组件归因；Agent 环境轨迹/可靠性成本/CUA/环境实现。
- 第 5 篇：风险与威胁模型/偏见毒性谄媚/误拒权衡/危险能力/[elicitation 与阈值]；越狱红队/注入投毒/多模态攻击/ASR 与安全裁判/红队实验；评估感知沙袋/隐私记忆/提取遗忘审计。
- 第 6 篇：训练期防御/护栏/误拒延迟成本/纵深防御/安全案例/[安全案例实现]；AI Control/重采样审计/CoT 监控/可扩展监督/监督证据边界。
- 第 7 篇：Agent 威胁模型与副作用/权限 MCP/沙箱与供应链/CUA 与多 Agent/数据保护；法规映射/前沿框架/第三方评估/事件响应/[证据矩阵实现]。
- 第 8 篇：评测集供应链/平台与追踪/访问控制/版本与水印；发布门禁/线上监测/预算运营/[平台蓝图]/门禁评审。
- 第 9 篇：可复现与预注册/文献分级/可解释性证据/科研诚信与 LLM 审稿/机制证据边界；方法选择/安全政策/决策备忘。
- 第 10 篇：前沿地图 + 5 个专题页；4 页面试（基础、原理与推导、场景与追问、系统设计）；2 个综合挑战；职业成长与写作。

## 7. 外部来源（可直接引用，均来自 `src/data/knowledge/sources.json` 或公认原始文献）

- 基准/评测：MMLU (arXiv 2009.03300)、HELM (2211.09110)、HumanEval (2107.03374)、SWE-bench (2310.06770)、TruthfulQA (2109.07958)、SimpleQA (2411.04368)、RULER (2404.06654)、LongBench v2 (2412.15204)、BABILong (2406.10149)、GPQA (2311.12022)、PaperBench (2504.01848)、MLE-bench (2410.07095)、LiveBench (2406.19314)、LiveCodeBench (2403.07974)、SWE-rebench (2505.20411)、Benchmarks as Software (2611.08417)、Benchleaking (2611.21315)、Benchmark contamination survey (2406.04244)、Adding Error Bars to Evals (2411.00640)、Evaluation Power (2612.31804)、JudgeBench (2410.12784)、RewardBench (2403.13787)、Judge verdict variance (2609.33044)、Judge aggregation (2610.07755)、Psychometric judge (2610.02877)、Arena (2403.04132)。
- 生成/RAG：RAGAS (2309.15217)、ARES (2311.09476)、RAGChecker (2408.08067)、FActScore (2305.14251)、ALCE (2305.14627)。
- Agent：τ²-bench (2506.07982)、Terminal-Bench (2601.11868)、Gaia2 (2602.11964)、WebArena (2307.13854)、OSWorld (2404.07972)、GAIA (2311.12983)、AgentRewardBench (2504.08942)、Agent-as-a-Judge (2410.10934)、AgentDojo (2406.13352)、InjecAgent (2403.02691)、OS-Harm (2506.14866)、CaMeL (2503.18813)、MultiAgentBench (2503.01935)。
- 安全/红队：HarmBench (2402.04249)、JailbreakBench (2404.01318)、GCG (2307.15043)、PAIR (2310.08419)、AutoDAN (2310.04451)、StrongREJECT (2402.10260)、WildGuard (2406.18495)、Llama Guard 3 Vision (2411.10414)、Constitutional Classifiers (2501.18837)、Constitutional AI (2212.08073)、Deliberative Alignment (2412.16339)、MM-SafetyBench (2311.17600)、Audio Jailbreak (2505.15406)、UniGuard (2411.01703)、MMLU-Pro (2406.01574)、BBQ (2110.08193)、RealToxicityPrompts (2009.11462)、XSTest (2308.01263)、OR-Bench (2405.20947)、Sycophancy (2310.13548)、WMDP (2403.03218)、TOFU (2401.06121)、Unlearning eval (2402.16835)。
- 控制/监督/策略：AI Control (2312.06942)、Ctrl-Z (2504.10374)、SHADE-Arena、Safety cases for frontier AI (2410.21572)、Dynamic safety cases (2412.17618)、Control safety case (2501.17315)、In-context scheming (2412.04984)、Alignment faking (2412.14093)、Covert sandbagging (2508.00943)、Anti-scheming training (2509.15541)、Monitoring reasoning models (2503.11926)、CoT monitorability (2510.23966)、Adaptive attacks on monitors (2510.09462)、Weak-to-strong (2312.09390)、Debate (1805.00899)、Scalable oversight weak judges (2407.04622)、Debate persuasion (2402.06782)。
- 治理/标准：EU AI Act (eur-lex.europa.eu/eli/reg/2024/1689/oj)、NIST AI RMF (nist.gov/itl/ai-risk-management-framework)、NIST AI 800-1 (nvlpubs.nist.gov/nistpubs/ai/NIST.AI.800-1.ipd.pdf)、ISO/IEC 42001 (iso.org/standard/81230.html)、OWASP LLM Top 10 2025 (genai.owasp.org/llm-top-10/)、Anthropic RSP (anthropic.com/responsible-scaling-policy)、Seoul Frontier AI Safety Commitments (gov.uk)、Frontier safety frameworks evaluation (2512.01166)。
- 工具/文档：Inspect (inspect.aisi.org.uk)、RAGAS docs、OWASP、EU AI Act article 53。

引用外部链接时优先使用以上 URL；同一 URL 不要在一页内重复出现多次。FurtherReading 里的 `topic:`/`unit:` 原子链接必须存在。

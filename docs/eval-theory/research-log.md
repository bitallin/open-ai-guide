# `eval` 领域调研与知识发现日志

- 调研日期：2026-12-25
- 范围：`eval`（评估、安全与研究）领域全部三个方向：`ev.eval`（模型与 Agent 评估）、`ev.safe`（AI 安全、对齐与可解释性）、`ev.res`（科学研究方法与实验理论）
- 产出：
  - 方向调研笔记：`docs/eval-theory/research/ev.eval.md`、`ev.safe.md`、`ev.res.md`
  - 新增来源规格：`output/authoring/eval-sources-eval.json`（48 条）、`eval-sources-safe.json`（55 条）、`eval-sources-res.json`（50 条）
  - 来源入库：`src/data/knowledge/sources.json` 由 1369 条增至 **1521 条**（调研合并新增 150 条、去重跳过 3 条；复核补充 2 条：`eu-ai-act-digital-omnibus-2026`、`owasp-llm-top10-2026`）
  - 知识树重构：`src/data/knowledge/domains/eval.json` 由 3 方向 / 28 主题 / 119 单元扩至 **3 方向 / 34 主题 / 155 单元**
  - 六维数据：`outcomes` / `frontier` 覆盖领域下全部 3 个方向与 34 个主题；`storylines.json` 3 条主线节点、来源与线索补齐；`paths.json` 将新主题接入 `eval-safety`、`alignment-research`、`researcher`、`agent-harness`、`posttraining`

## 1. 调研方法

1. **先评估现状**：逐个读取既有 `eval.json`（主题、单元、keypoints、sources、requires/related），与已完成领域（foundations/core/systems/apps/agents）的任务边界对照，识别重复归属与遗漏。
2. **按方向上网检索与核验**：优先检索综述、顶会/期刊论文、会议论文集、机构报告和官方文档；每条新来源核对标题、作者、年份、发表状态（预印本 / 同行评议 / 技术报告 / 标准文档）、arXiv 编号或 DOI/URL。
3. **区分证据类型**：对 2024–2026 的前沿工作标注预印本与同行评议状态；对厂商/机构报告标注机构与日期；不把预印本最佳结果写成普适规律。
4. **错误与过时内容审计**：逐单元检查关键要点是否把陈旧结论、错误来源绑定或不当归属写成事实（见第 3 节）。
5. **结构约束检查**：新增主题/单元后运行 `knowledge-report`（0 errors / 0 warnings）、`recompute-path-prereqs`，确认无先修环、path 覆盖 100%、每个来源均被引用。
6. **正文与验收**：生成 34 份主题简报（`scripts/theory-briefs.py eval`），由主题写作子 Agent 按作者指南编写教材级正文；随后逐主题门禁、方向级独立复核、主 Agent 复验、全站构建与浏览器/渲染扫描。

## 2. 调研发现的主要缺口与新增内容

### 2.1 `ev.eval`（模型与 Agent 评估）

- **新增主题** `ev.eval.context`（长上下文、上下文工程与多会话评估，4 单元）：
  - `context.bench` 有效长度、位置效应与任务矩阵（RULER、NoLiMa、LongBench v2、∞Bench、BABILong 等）
  - `context.reason` 上下文压缩、检索/流式与注意力/KV 缓存成本权衡
  - `context.position` 位置偏差、中间遗忘、干扰项与分布外长度
  - `context.measure` 多会话/长时程 Agent、状态一致性与成本感知评测（Gaia2 等）
- **新增单元**：
  - `ev.eval.judge.reward`：奖励模型/裁判的元评估（RewardBench、RewardBench 2、RM-Bench、JudgeBench、Meta-Rewarding 等）
  - `ev.eval.stats.adaptive`：IRT、题目标定、自适应测试与心理测量（tinyBenchmarks、Fairness IRT、Deep CAT、IRT for safety、Psychometric Judge 等）
  - `ev.eval.theory.repro`：评测工程、版本化与可复现性（lm-evaluation-harness、lighteval、Inspect、BetterBench、Benchmarks as Software、Leaderboard Illusion 等）
- **既有主题补强**：静态基准谱系（GPQA、HLE、FrontierMath、LiveCodeBench、MMMU-Pro、MMLU-Pro、Terminal-Bench 等）、动态/污染检测（ARC-AGI-2、LiveBench、Benchmark Leakage、污染综述）、人评（Sample-Efficient Human Eval）、生成（LongForm Factuality、FaithBench、IFBench、IFEval、WildBench、Rubrics as Rewards）、Agent（Gaia2、τ²-bench、AgentRewardBench、ProcessBench、MLE-bench）、RAG（BRIGHT、eRAG、RAGTruth、RAGBench、MultiHop-RAG、CRAG、CRUD-RAG）、安全评估（StrongREJECT、OR-Bench、SALAD-Bench、WMDP、Safety Cases、Dynamic Safety Cases、AgentHarm、IRT Safety）、统计（BetterBench、Leaderboard Illusion、误差棒与心理测量）。
- **纠错**：修正 `agent.reliability` 对 `gaia-2023` 的不当绑定；移除 `generation.helpfulness` 对 `hallucination-survey-2022` 的不当绑定；调整 `rag.domain` 对 `ragas-2023` 的绑定；在正文中明确 `adaptive` 与 `dynamic` 概念混淆等问题。

### 2.2 `ev.safe`（AI 安全、对齐与可解释性）

- **新增主题**：
  1. `ev.safe.control`（AI 控制：抗颠覆的部署协议，5 单元）：`model`、`monitor`、`resample`、`cot`、`sabotage`。
  2. `ev.safe.capability`（危险能力、评估感知与策略行为，4 单元）：`dangerous`、`scheming`、`sandbagging`、`eval`。
  3. `ev.safe.multimodal`（多模态安全：视觉、音频与跨模态攻击，4 单元）：`vision`、`audio`、`defense`、`eval`。
- **新增既有主题单元**：
  - `ev.safe.interp.steering`（激活转向、表示工程与因果干预）
  - `ev.safe.agent.mcp`（MCP、工具投毒与工具供应链安全）
  - `ev.safe.alignment.misgeneralization`（目标泛化错误、涌现性失配与规格外推）
- **既有单元补强（119 条单元更新）**：29/46 个原有安全单元缺少 2024+ 来源，已按主题补齐（如 `attack.optim` 增 AutoDAN、Best-of-N、自适应攻击；`defense.training` 增 Deliberative Alignment、Latent Adversarial Training、Circuit Breakers、Anti-Scheming Training；`alignment.mesa` 增 Alignment Faking、In-context Scheming、Emergent Misalignment；`science.*` 增 Debate Persuasion、Weak Judges、Prover-Verifier；`privacy.*` 增 PII-Scope、MIA-RAG、LMO-DP、WMDP、MUSE、RWKU；`governance.*` 增 NIST AI 800-1、EU GPAI Code、Anthropic RSP、DeepMind FSF、MITRE ATLAS、International AI Safety Report 等）。
- **证据校准**：明确预印本/技术报告/标准文档的证据等级；删除把 `evalsafetygap-2026` 作为普适证据的过度引用（该来源仅作为 2026 预印本综述使用）。

### 2.3 `ev.res`（科学研究方法与实验理论）

- **新增主题**：
  1. `ev.res.automation`（AI 驱动的科研自动化与自动发现，5 单元）：`benchmarks`、`end2end`、`hypothesis`、`verification`、`governance`。
  2. `ev.res.integrity`（元科学、泄漏与科研诚信，4 单元）：`leakage`、`qrp`、`misconduct`、`peerreview`。
- **新增既有主题单元**：
  - `ev.res.experiment.causal`（因果识别、准实验与干扰效应）
  - `ev.res.stats.variance`（评估方差分解、多宇宙分析与稳健推断）
  - `ev.res.repro.audit`（可复现性审计、确定性推理与能耗核算）
  - `ev.res.scaling.forecast`（推理/测试时扩展、能力预测与外推不确定性）
- **既有单元补强**：为所有缺 2024+ 来源的单元补齐（REFORMS、Kapoor 泄漏、污染分类学、CORE-Bench、REPRO-Bench、Nondeterminism、Harness Disclosure、LLM Peer Review 风险等）；修正 `literature.read` 对 `evalsafetygap-2026` 的绑定，移除 `artifact.data` 对 `ml-repro-checklist` 的单一绑定并补数据配方/版权来源。
- **边界裁决**：心理测量/IRT 仍归 `ev.eval`（`ev.eval.stats.adaptive`），`ev.res.stats` 只引用其方法学结论；模型评估工程归 `ev.eval`，科研自动化与诚信审计归 `ev.res`。

## 3. 来源核验与数据质量

- 新增 150 条来源经 `output/authoring/merge-eval-sources.py` 合并入库，`verified: "2026-12-25"`；复核阶段补充 2 条 2026 官方来源（EU Digital Omnibus on AI、OWASP LLM Top 10 2026），当前共 **1521 条**。
- 去重跳过 3 条：`wmdp-2024`（ID 已存在）、`mle-bench-2024`（ID 已存在）、`test-time-scaling-2024`（arXiv 2408.03314 已存在为 `snell-2024-tts`）。
- 数据一致性检查：
  - `knowledge-report`：errors 0、warnings 0
  - 来源 ID 无重复、URL 无重复、均为 https
  - 2024+ 来源：2024 年 323 条、2025 年 344 条、2026 年 194 条（含既有领域来源）
  - 34 主题全部被至少一条 path 覆盖；3 条 storyline 节点、来源、线索已更新
- 已知证据限制：
  - 2026 年来源多为预印本/技术报告，正文必须标注“预印本”与“待同行评议/尚无长期复现”；
  - 部分 2026 机构文档以访问版本为准（如 NIST CAISSI、Anthropic RSP、MITRE ATLAS），正文标注机构、版本与日期；
  - 个别经典来源（Egger 1997、Duval & Tweedie 2000、ICMJE 等）年代较早，用于方法学基础而非“前沿”；
  - 搜索中出现的同名/误命中条目已在方向笔记的“已知误命中/待核验”中记录，未纳入规格。

## 4. 结构与六维同步

- `storylines.json` 更新：
  - `story.ev.eval`：`ev.eval.context` 进入突破/分化/主流/前沿/开放阶段，新增“长上下文测量与元评估的分化”线索。
  - `story.ev.safe`：`ev.safe.control`、`ev.safe.capability`、`ev.safe.multimodal` 进入主流/前沿/开放阶段，新增“模型可信 vs 协议安全”“文本对齐 vs 多模态安全”“能力评估 vs 评估感知”线索。
  - `story.ev.res`：`ev.res.automation`、`ev.res.integrity` 等进入瓶颈/突破/分化/主流/前沿/开放阶段，新增“自动化科研吞吐 vs 独立验证”“测量效度 vs 规模化产出”线索。
- `paths.json`：
  - `eval-safety` 核心阶段 `eval-method` 增 `ev.eval.context`；`safety-governance` 增 `ev.safe.control/capability/multimodal`；进阶组增 `ev.res.automation/integrity`。
  - `alignment-research` 核心 `safety-supervision` 增 `ev.safe.control/capability/multimodal`；进阶组增 `ev.res.automation/integrity`。
  - `researcher` 核心 `science` 增 `ev.res.automation/integrity`；进阶「评估计量」增 `ev.eval.context`。
  - `agent-harness` 进阶「攻击面与防御」增 `ev.safe.control/capability/multimodal`。
  - `posttraining` 核心 `alignment-behavior` 增 `ev.safe.capability`。
  - 重新计算全部 17 条 path 的 prerequisites closure，无冲突。
- `outcomes` / `frontier`：
  - 37 条（3 方向 + 34 主题）写入 `eval.json`；
  - 每个主题 3 条可观察 outcome、2–3 条 frontier（含年份、证据类型、来源 ID）；
  - 方向级 frontier 补充 2024–2026 新主题与新来源。

## 5. 正文建设与验收衔接

- 生成 34 份简报：`docs/eval-theory/briefs/<topic-id>.md`。
- 主题写作子 Agent 按 `authoring-guide.md` 与 `content-brief.md` 编写：主题页 + 全部单元页（155 个单元）。
- 验收证据见 `docs/eval-theory/qa-log.md`、`coverage.md`、`final-report.md` 与 `docs/design/17-eval-theory.md`。

## 6. 局限与后续工作

- 预印本比例较高（尤其 2025–2026 的前沿主题）：正文必须继续以“证据类型/条件化结论”呈现，后续需跟踪同行评议结果与复现；
- 多模态安全、AI 控制、自动化科研处于快速演进期，新单元/基准可能在 2026 下半年继续出现；
- 领域边界与相邻领域（`core`、`agt`、`app`）仍有少量交叉，已在各单元“覆盖检查与边界”中显式划分，后续可在设计文档 17 中持续维护；
- 本领域不提供工程实现、可运行攻击代码或 demo，仅保留理论、推导、伪代码、手算示例与评测/治理协议。

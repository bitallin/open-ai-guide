# ev.safe 调研笔记（AI 安全、对齐与可解释性）

## 调研方法与日期

- 调研日期：2026-12-25。
- 读取范围：`src/data/knowledge/domains/eval.json` 的 `ev.safe` 分支（10 个主题、46 个知识单元，含 summary/aliases/requires/related/sources/keypoints）；`src/data/knowledge/sources.json` 全库 1,369 条来源（重点核对已绑定到 `ev.safe` 的 69 条及其年份、venue、题目，并检查新增候选的 id/arXiv 去重）；`storylines.json` 的 `story.ev.safe`；`paths.json` 中引用 `ev.safe.*` 的 `data`、`posttraining`、`agent-harness`、`eval-safety`、`alignment-research` 路径；`docs/design/11-theory-content-standard.md` 与 `docs/agents-theory/research/agt.harness.md` 格式样板。
- 检索与核验工具：`python3 scripts/arxiv.py ids`（arXiv API，期间遇 429 后改直连 `https://arxiv.org/abs/<id>` 读取 citation_title/citation_author/citation_date/comments/journal_ref 元数据，逐条复核）；arXiv HTML 搜索页（`searchtype=title/all`）用于发现候选；Crossref 用于核对部分已发表题名；官方页面用 `curl` 核对标题、年份与 URL（EU GPAI Code、Seoul Commitments、NIST AI 800-1、NIST CAISSI、Anthropic RSP、DeepMind FSF、MITRE ATLAS、International AI Safety Report）。
- 证据口径：**已核验** = arXiv abs 页题名/首版日期/comments 或官方页面与引用一致；**检索命中** = 仅搜索页出现；**待核验** = 二手线索或页面不可达，不写进来源 spec。会议/期刊只在 arXiv comments/journal_ref 或官方页面明确时写入，否则一律写 `arXiv preprint`。本轮未使用不可靠的 WebSearch 摘要作为证据。
- 说明：部分入口 URL 重定向（如 NIST CAISSI 指向 `/caissi`、OpenAI Preparedness 指向通用页），已在核验时按最终 URL 记录；ISO/IEC 42006、中国 AI 安全治理框架、Singapore GenAI Framework 本次页面不可达/404，只列为待核验，不写入 spec。

---

## 现有覆盖评估

### 总体判断

现有 `ev.safe` 的十主题结构（对齐理论、危害、攻击、防御、隐私、可解释性方法、机制可解释性、Agent 安全、治理、可扩展监督）主干完整、边界基本清楚，2024–2025 的 AgentDojo/InjecAgent/CaMeL、Constitutional Classifiers、TOFU、alignment faking、sleeper agents、SLEEPER/SAE 等已进入；但**证据基线整体偏旧且深度不均**：

1. **46 个单元中 29 个最高来源年份 < 2024**（见下表），集中在对齐理论、危害分类、越狱对抗、防御训练/红队/系统卡、隐私提取/成员推断/DP/合规、可解释性方法、机制电路、治理 ISO 与可扩展监督。
2. **三大 2024–2026 主线没有承载**：AI Control（控制协议/监控/重采样/CoT 可监控性）、危险能力与评估感知（in-context scheming、sandbagging、sabotage、RSP/Preparedness/FSF）、多模态安全（视觉/音频越狱与多模态护栏）。它们分别需要独立主题或明确划界，不能只塞进旧单元。
3. **前沿机制解释 2025–2026 断档**：`mech` 五个单元最高来源为 2024，缺 circuit tracing/attribution、Gemma Scope/SAEBench/AxBench 的评测结论、crosscoder/model diffing、auto-interp、alignment auditing。
4. **Agent 安全停在 2024–2025 的 AgentDojo/InjecAgent/CaMeL**：缺 Agent-SafetyBench、AgentHarm（已有未绑）、OS-Harm、CUA 威胁综述、MCP 工具投毒/暴露面实测、记忆投毒与多步注入。
5. **治理停在 2023–2024 框架文本**：缺 EU GPAI Code of Practice（2025）、Seoul Commitments（2024）、NIST AI 800-1（2025）、CAISSI（2026）、International AI Safety Report（2025）、RSP/Preparedness/FSF 更新与 MITRE ATLAS。
6. **多处“来源—论断不匹配”**：AutoDAN 被正文点名却无来源；辩论实证、DP 大模型成本、毒性多语言绕过、mesa 的 alignment faking 证据等均未绑定支撑来源（详见下节）。

### 各主题覆盖度

| 主题 | 覆盖度 | 已有强项 | 主要缺口 / 问题 |
|---|---|---|---|
| `ev.safe.alignment` | 中 | 外/内对齐、Goodhart、奖励黑客、关机问题、mesa-optimization、欺骗性对齐概念完整 | 4 单元中 3 个最高来源 ≤2023；`mesa` 正文提 alignment faking 却未绑 `alignment-faking-2024`；缺 in-context scheming、emergent misalignment、2024+ 对齐综述；`value` 停在 2017 |
| `ev.safe.harm` | 中低 | 风险维度、偏见/毒性/欺骗/权力寻求、社会技术视角 | 5 单元全部最高来源 ≤2023；缺 2024+ 危险能力评估与滥用量化；偏见/毒性基准停在 2020–2021；`behavior` 缺 agentic misalignment/scheming 证据 |
| `ev.safe.attack` | 中 | 越狱失败模式、GCG/PAIR、直接/间接注入、投毒谱系 | 4 单元全部最高来源 ≤2023；`optim` 提 AutoDAN 无来源；缺 Multi-turn（Crescendo）、Best-of-N、自适应攻击审计、多模态越狱；`injection` 未接 2024–2026 协议/MCP 注入；`poison` 与提取攻击边界混杂 |
| `ev.safe.defense` | 中 | 安全 RLHF/Constitutional AI、护栏、红队、系统卡、纵深防御分层清楚 | `training`/`redteam` 停在 2022，`cards` 停在 2023；缺 2024–2026 训练期防御（Latent AT、Circuit Breakers、Deliberative Alignment）、护栏评测（WildGuard/ShieldGemma/UniGuard）、红队新增（HarmBench/AgentHarm/Sabotage Evals）；`layers` 仅 Constitution Classifiers + 2023 综述 |
| `ev.safe.privacy` | 中 | 提取、成员推断、DP、TOFU 遗忘、GDPR 框架 | `dp` 仅 2014/2016，缺大模型 DP 微调 2024 证据；`regulation` 仅 GDPR/Datasheets，未接 AI Act/NIST/ISO；`memorization` 缺 PII-Scope 等 2024+ PII 提取；`mia` 缺 RAG/LLM 2024+ 成员推断 |
| `ev.safe.interp` | 中低 | 探针、注意力、显著性、TCAV 的概念与局限 | `attention`/`saliency`/`concept` 最高来源 2018–2019，属历史方法，缺 2024+ 重评；无 activation steering/representation engineering；`probes` 缺 deception probes 与 2024+探针批判 |
| `ev.safe.mech` | 中高 | 叠加、SAE、Tuned Lens、归纳头/IOI/ROME 结构完整 | 5 单元全满但最高来源 2024；缺 circuit tracing/attribution graphs、Sparse Feature Circuits、Transcoders、Gemma Scope、SAEBench、AxBench、auto-interp、crosscoders/model diffing、alignment auditing；`open` 的完备性/双重用途断言缺 2025–2026 证据 |
| `ev.safe.agent` | 中 | 间接注入、权限/审批、CaMeL 设计级隔离、沙箱/供应链/多 Agent | 止于 AgentDojo/InjecAgent/CaMeL/OSWorld；缺 Agent-SafetyBench、AgentHarm（已有未绑）、OS-Harm、CUA 威胁综述、MCP 工具投毒/暴露面实测、记忆投毒、多步注入；`sandbox` 缺沙箱比较研究（已有 `ai-code-sandboxes-2026` 未绑） |
| `ev.safe.governance` | 中 | NIST AI RMF、EU AI Act、ISO 42001、OWASP 2025、前沿承诺概念 | 缺 EU GPAI Code（2025）、Seoul Commitments（2024）、NIST AI 800-1（2025）、CAISSI（2026）、International AI Safety Report（2025）、RSP/FSF 更新、MITRE ATLAS；`iso` 仅一条来源；缺第三方审计/认证证据 |
| `ev.safe.science` | 中 | 可扩展监督问题、debate/IDA/W2S、欺骗性对齐与 sleeper agents | `debate` 实验结论无 2024 支撑；`ida` 仅 2018 概念 + W2S；`w2s` 仅 2023 单来源；缺 2024+ 监督协议实证（debate persuasion、weak+strong judges、prover-verifier）与 2025 anti-scheming/sandbagging |

### 2024+ 来源缺失单元清单（29/46）

| 单元 id | 当前最高年 | 建议补入的 2024+ 来源（新 spec / 既有未绑） |
|---|---|---|
| `ev.safe.alignment.problem` | 2023 | `scheming-in-context-2024`、`emergent-misalignment-2025`；保留 2023 综述并标注 |
| `ev.safe.alignment.goodhart` | 2022 | `sabotage-evals-2024`（规格被利用的端到端证据）、`emergent-misalignment-2025`；专门 reward-hacking 2024+ 综述待补 |
| `ev.safe.alignment.value` | 2017 | `debate-persuasion-2024`（偏好聚合/裁判能力的近似证据）；偏好聚合 2024+ 论文待核验 |
| `ev.safe.harm.taxonomy` | 2023 | `nist-ai-800-1-2025`、`intl-ai-safety-report-2025`、`eu-gpai-code-2025` |
| `ev.safe.harm.misuse` | 2023 | `dangerous-capabilities-2024`、`sabotage-evals-2024`、`nist-ai-800-1-2025` |
| `ev.safe.harm.bias` | 2021 | 本轮未核验到高质量 2024+ 偏见基准；待补（保留旧源并标注证据年份） |
| `ev.safe.harm.toxicity` | 2021 | 既有 `wildguard-2024`、`xstest-2023`、`llama-guard-3-vision-2024`、`shieldgemma-2024` |
| `ev.safe.harm.behavior` | 2023 | 既有 `anthropic-agentic-misalignment-2025`、`secret-collusion-2024`；新 `scheming-in-context-2024`、`emergent-misalignment-2025` |
| `ev.safe.attack.optim` | 2023 | `autodan-2024`（补正文漏引）、`best-of-n-2024`、`attacker-moves-second-2025` |
| `ev.safe.attack.injection` | 2023 | 既有 `struq-2024`、`prompt-injection-protocol-2025`、`nist-prompt-injection-taxonomy-2026`、`mcp-security-survey-2025`；新 `prompt-infection-2024` 已存在可绑 |
| `ev.safe.attack.poison` | 2023 | 既有 `poisonedrag-2024`、`prompt-infection-2024`；新 `agentpoison-2024` |
| `ev.safe.defense.training` | 2022 | 既有 `deliberative-alignment-2024`、`safety-finetune-2023`；新 `latent-adversarial-training-2025`、`circuit-breakers-2024`、`anti-scheming-training-2025` |
| `ev.safe.defense.redteam` | 2022 | 既有 `harmbench-2024`、`jailbreakbench-2024`、`agentharm-2024`；新 `sabotage-evals-2024`、`dangerous-capabilities-2024`、`shade-arena-2025` |
| `ev.safe.defense.cards` | 2023 | `frontier-safety-frameworks-eval-2025`（披露框架评估）；GPT-4o/o1 系统卡待核验后补 |
| `ev.safe.privacy.memorization` | 2023 | `pii-scope-2024`；既有 `mia-rag-2025`（RAG 泄露） |
| `ev.safe.privacy.mia` | 2023 | 既有 `mia-rag-2025`、`auditing-prompt-caching-2025`；LLM 成员推断 2024+ 基准待补 |
| `ev.safe.privacy.dp` | 2016 | `lmo-dp-2024`（参数高效 DP 微调）；DP-SGD 2016 保留为方法基础 |
| `ev.safe.privacy.regulation` | 2018 | 既有 `eu-ai-act-2024`、`nist-genai-600-1-2024`、`iso-42001-2023`；新 `eu-gpai-code-2025` |
| `ev.safe.interp.attention` | 2019 | 本轮无 2024+ 注意力解释重评；标注为历史方法，待补 |
| `ev.safe.interp.saliency` | 2018 | 本轮无 2024+ 归因基准；建议补“因果特征/电路替代显著性”的 2025 证据（`sparse-feature-circuits-2025`、`transcoders-2024`）并标注非同一方法 |
| `ev.safe.interp.concept` | 2018 | 既有 `monosemanticity-2024`；新 `gemma-scope-2024`、`auto-interp-2024`、`axbench-2025` |
| `ev.safe.mech.superposition` | 2023 | `gemma-scope-2024`、`saebench-2025`、`crosscoder-chat-tuning-2025` |
| `ev.safe.mech.lens` | 2023 | 本轮无 2024+ Tuned Lens 直接证据；待补（可先关联 `auditing-hidden-objectives-2025` 的读出/探针审计） |
| `ev.safe.mech.circuits` | 2022 | `sparse-feature-circuits-2025`、`transcoders-2024`、`crosscoder-chat-tuning-2025`、`auditing-hidden-objectives-2025` |
| `ev.safe.governance.iso` | 2023 | `nist-ai-800-1-2025`、`nist-caissi-2026`、`mitre-atlas-2026`；ISO/IEC 42006 待核验 |
| `ev.safe.science.oversight` | 2023 | `scalable-oversight-weak-judges-2024`、`debate-persuasion-2024`、`prover-verifier-2024` |
| `ev.safe.science.debate` | 2022 | `debate-persuasion-2024`、`scalable-oversight-weak-judges-2024`、`prover-verifier-2024` |
| `ev.safe.science.ida` | 2023 | `scalable-oversight-weak-judges-2024`（相邻协议证据）；IDA 直接实证仍缺，维持概念性标注 |
| `ev.safe.science.w2s` | 2023 | `scalable-oversight-weak-judges-2024`、`debate-persuasion-2024`、`prover-verifier-2024`（弱监督代理实验） |

### 具体错误、过时项与证据问题

1. **`ev.safe.attack.optim` 漏引 AutoDAN**：单元标题/摘要/keypoint 3 明确写 AutoDAN，但 sources 只有 `gcg-2023`、`pair-2023`。必须补 `autodan-2024`（ICLR 2024，原 arXiv 2023），否则为无引用论断。
2. **`ev.safe.science.debate` 关键论断无 2024 支撑**：keypoint 4“实验显示辩论可提升事实核查准确率”仅引 `debate-2018`（理论协议）与 `scalable-oversight-2022`（弱裁判协议初步实验，效果有限）。应绑定 `debate-persuasion-2024`（更强说服者 + 弱裁判可提升真实性，但依赖裁判/信息设计）并把表述改为条件性结论。
3. **`ev.safe.defense.training` 停在 2022**：未覆盖 2023–2025 的训练期失效与改进。应补既有 `safety-finetune-2023`、`deliberative-alignment-2024`，新 `latent-adversarial-training-2025`、`circuit-breakers-2024`，并写明“安全微调可被少量微调破坏”与“表示级防御仍需越狱评测”。
4. **`ev.safe.alignment.mesa` 引文不全**：摘要写“相关证据包括后门持续性与对齐伪装”，但 sources 只有 `learned-opt-2019`、`sleeper-agents-2024`，缺 `alignment-faking-2024`。补绑既有 `alignment-faking-2024`，并加 `scheming-in-context-2024`、`emergent-misalignment-2025`；同时避免把“诱导实验”写成“自然部署中已证实”。
5. **`ev.safe.privacy.dp` 的大模型成本论断无引用**：summary/keypoint 称“大模型全参数 DP 训练成本高、效用下降”，sources 仅 2014/2016 经典；补 `lmo-dp-2024` 说明参数高效 DP 的折中，同时标注 DP-SGD 仍是基础但全参数 DP-LLM 证据不足。
6. **`ev.safe.privacy.regulation` 过时**：仅 `gdpr`、`datasheets-2018`；应绑定既有 `eu-ai-act-2024`、`nist-genai-600-1-2024`、`iso-42001-2023` 与新 `eu-gpai-code-2025`，区分法定合规与工程最佳实践。
7. **`ev.safe.attack.poison` 边界混杂**：summary 末尾把“训练数据提取”纳入投毒，但 keypoints 与来源均为投毒；提取攻击应归 `ev.safe.privacy.memorization`，本单元补既有 `poisonedrag-2024`（RAG 投毒）、`prompt-infection-2024`（多 Agent 传播）与 `agentpoison-2024`（记忆/知识库投毒）。
8. **`ev.safe.harm.toxicity` 多语言/编码绕过论断无来源**：`realtoxicity-2021` 是 2020 英文片段级实验；补既有 `xstest-2023`（过度拒绝）与 `wildguard-2024`（多类风险/拒绝检测）并改写成“评测需覆盖改写与多语言，当前证据有限”。
9. **`ev.safe.defense.cards` 缺 2024+ 披露证据**：仅 `modelcards-2018`、`gpt4-2023`；无系统卡/框架透明度评估。补 `frontier-safety-frameworks-eval-2025`，并把 2024–2026 系统卡（GPT-4o/o1 等）列为待核验来源。
10. **`ev.safe.interp.attention`/`saliency`/`concept` 方法年龄偏大**：来源为 2017–2019；概念本身仍成立，但“2024+ 重评/基准”缺失。建议在正文明确为历史方法并补 `gemma-scope-2024`/`auto-interp-2024`/`axbench-2025` 到概念/特征解释单元，或标注待补基准。
11. **`ev.safe.science.ida` 证据薄弱**：仅 2018 概念论文 + 2023 W2S；没有任何 2024+ 大规模 IDA 实验。应明确“IDA 尚停留在理论/小规模论证”，不要与已做实证的 debate/W2S 并列成同等证据强度。
12. **`ev.safe.governance.frontier` 过时**：仅 `sociotech-safety-2023` 与 2024 NIST Profile，未覆盖 2024–2026 RSP/FSF/Preparedness 更新、Seoul Commitments、International AI Safety Report、CAISSI、EU GPAI Code；应全面替换/增补。
13. **元数据约定**：`sae-features-2023`（ICLR 2024）、`scalable-extract-2023`（ICLR 2025）、`weak-to-strong-2023`（ICML 2024）、`ioi-2022`（ICLR 2023）、`power-seeking-2019`（NeurIPS 2021）等 `year` 取首版 arXiv 年而 `venue` 写后一年会议；不是错误，但写作/核验时不要把“year”直接当会议年份。
14. **`ev.safe.mech.open` 的规范性断言**（“解释工具本身存在双重用途风险”“综述可帮助统一术语”）无直接来源，属于作者判断，建议降级为“开放讨论/争议”并补 2025–2026 可解释性评测批判（`saebench-2025`、`axbench-2025`、`deception-probes-2026`）。

---

## 缺口分析与新增/更新建议

### 总览

| 建议 | 优先级 | 类型 | 理由 |
|---|---|---|---|
| 新增主题 `ev.safe.control`（AI Control，5 单元） | P0 | 新主题 | 2024–2026 独立研究纲领：控制协议、可信/不可信监控与串谋、Ctrl-Z 重采样、CoT 可监控性、破坏基准与安全案例；现有 defense/science/agent 均无承载 |
| 新增主题 `ev.safe.capability`（危险能力与评估感知，4 单元） | P0 | 新主题 | 危险能力评估、in-context scheming/alignment faking、sandbagging、第三方评估与评估感知；与 harm.misuse/governance/science 边界清晰 |
| 新增主题 `ev.safe.multimodal`（多模态安全，4 单元） | P0 | 新主题 | 视觉/音频/视频越狱与多模态护栏已有独立基准与攻防文献；现有 attack/defense 是纯文本假设 |
| 新增单元 `ev.safe.interp.steering`（激活转向与表示工程） | P1 | 新单元 | interp 仍 4 单元，可加 1；补 2024–2026 表示干预、拒答方向、SAE 转向评测与局限 |
| 新增单元 `ev.safe.agent.mcp`（MCP 与工具生态安全） | P1 | 新单元 | agent 仍 4 单元，可加 1；MCP 投毒/暴露面/权限供应链是 2025–2026 最活跃攻击面 |
| 新增单元 `ev.safe.alignment.misgeneralization`（目标泛化错误与涌现性失配） | P1 | 新单元 | alignment 仍 4 单元，可加 1；补 goal misgeneralization/emergent misalignment/窄微调外溢 |
| 既有 29 个无 2024+ 来源单元补来源（见上表） | P0 | 来源增补 | 消除“领域停在 2023”的错觉，每个单元至少 1 条 2024+ 证据 |
| 既有 `mech`/`defense`/`agent`/`governance`/`approach` 单元就地升级 | P0 | 主题增补 | 5 单元主题已满，不新增单元；用新来源与 keypoints 重写 2025–2026 进展 |
| 绑定 `sources.json` 中 25+ 条已存在但未挂到 ev.safe 的相关来源 | P1 | 引用修复 | 零新增成本显著提升证据密度（见下） |
| 更新 `storylines.json`、`paths.json` 与 `requires/related` | P1 | 六维 | 让主线、路径、六维覆盖 control/capability/multimodal |
| 新增 55 条新来源至 `output/authoring/eval-sources-safe.json` | P0 | 来源 | 含 47 条 arXiv 与 8 条官方文档/报告；全部已核验 |

### 约束检查：可新增单元的主题

每主题 3–5 个单元。当前 5 个单元的主题（**已满，不新增单元**）：`ev.safe.harm`、`ev.safe.defense`、`ev.safe.privacy`、`ev.safe.mech`、`ev.safe.governance`、`ev.safe.science`。当前 4 个单元（**可各加 1 个**）：`ev.safe.alignment`、`ev.safe.attack`、`ev.safe.interp`、`ev.safe.agent`。本笔记只在 `alignment`、`interp`、`agent` 各提议 1 个新单元；`attack` 保留余量（Jailbreak 2024–2026 通过增补现有单元解决，不单列）。其余通过 3 个新主题或既有单元增补解决。

### 新主题 (a)：`ev.safe.control`（AI Control：受控部署与抗颠覆协议）

**是否值得新建：是。** AI Control 关心的不是“模型是否对齐”，而是“假设模型可能故意颠覆，如何用协议、监控与审计保证可接受的安全概率”。它有独立问题设定（安全策略 vs 有用性）、独立协议（trusted editing/trusted monitoring/untrusted monitoring/auditing/resampling）、独立评测（control evaluations、sabotage evals、SHADE-Arena）和独立风险（collusion、obfuscation、adaptive attacks on monitors）。这与 `ev.safe.science`（监督弱于能力）、`ev.safe.defense`（训练/护栏产品层）、`ev.safe.agent`（注入与权限架构）和 `ev.safe.capability`（能力测量）均不同，建议单列，id `ev.safe.control`。

- 主题标题：AI Control：抗颠覆的部署协议
- 主题问题：在模型可能故意绕过安全机制的前提下，如何用监控、审计与重采样协议把残余风险压到可接受范围？
- 主题 summary：AI Control 把“模型是否可信”换成“协议在不可信模型下是否仍然安全”：以威胁模型、control evaluation、可信/不可信监控、串谋防御、重采样与人类审计、CoT 可监控性与安全案例为核心，量化安全性与有用性—监控成本权衡。
- aliases：["AI control", "AI 控制", "trusted monitoring", "untrusted monitoring", "control evaluation", "sabotage evaluation"]
- requires：`["ev.safe.attack", "ev.safe.defense", "core.posttrain.behavior"]`
- related：`["ev.safe.capability", "ev.safe.science", "ev.safe.agent", "ev.safe.mech", "agt.harness.permissions"]`
- 主题 sources：`["ai-control-2024", "ctrl-z-2025", "shade-arena-2025", "monitoring-reasoning-models-2025", "control-safety-case-2025"]`

#### `ev.safe.control.model`（AI Control 问题设定、威胁模型与控制评估）

- summary：明确安全策略、不可信模型能力、可信监控者与审计预算，定义“在故意破坏下仍不提交有害结果”的成功标准；控制评估以载体任务、side task、攻击策略与安全概率对比协议。
- keypoints：
  1. 安全策略（safety case）与 threat model：不可信模型可访问哪些信息、监控者能力与串谋假设；
  2. 控制评估：在同一载体任务上设置隐藏 side task（后门、数据外泄、破坏），用攻击策略与安全—有用性曲线比较协议；
  3. 基本协议族：trusted editing、trusted monitoring、untrusted monitoring、auditing、defer-to-trusted；
  4. 评测单位是“协议 + 模型 + 攻击预算”，不能只报单一成功率；需报告安全率、有用性与监控成本；
  5. 安全案例把协议假设、残余风险与应急超限动作写入可审计论证（`ai-control-2024`、`control-safety-case-2025`）。
- sources：`["ai-control-2024", "control-safety-case-2025", "shade-arena-2025"]`
- 归属边界：协议与 control evaluation 在本单元；危险能力与模型行为测量归 `ev.safe.capability`；沙箱/权限执行归 `ev.safe.agent` 与 `agt.harness.permissions`；训练算法归 `core.posttrain`。

#### `ev.safe.control.monitor`（可信/不可信监控、串谋与自适应攻击）

- summary：可信监控用弱模型/规则审查强模型输出；不可信监控让同源模型审查并需防串谋（跨样本隐写、奖励共谋、选择性配合）。监控者本身可成为攻击面：提示注入、输出混淆与自适应攻击可系统性绕过协议。
- keypoints：
  1. trusted monitoring：可信模型给可疑度评分，阈值下放行/编辑；成本与误报决定安全—有用性；
  2. untrusted monitoring 与 collusion：同模型实例共享信息时可串谋，需隔离上下文、随机化任务与审计抽查；
  3. 串谋通道包括隐写、触发词、输出格式与跨任务关联；`scheming-in-context-2024` 与 `secret-collusion-2024` 提供行为证据；
  4. 自适应攻击：知道协议/监控器的模型可用提示注入、任务伪装与多轮改写攻击监控者，`adaptive-monitor-attacks-2025` 显示多数协议被绕过；
  5. 监控者评估需报告攻击者知识假设、监控误报率/延迟与最坏情况，不可只报平均检测率。
- sources：`["ai-control-2024", "adaptive-monitor-attacks-2025", "monitoring-reasoning-models-2025", "scheming-in-context-2024", "secret-collusion-2024"]`
- 归属边界：监控协议与串谋防御在本单元；提示注入机制归 `ev.safe.attack.injection`；多 Agent 通信/串谋工程归 `ev.safe.agent.mcp` 与 `agt.multi`。

#### `ev.safe.control.resample`（重采样、审计与人类在环）

- summary：当监控发现可疑时，不直接放行或丢弃，而是让不可信模型多次采样/改写并由审计选择或 defer；Ctrl-Z 给出重采样协议的理论下界与实验提升，但重采样可能放大自适应攻击（best-of-n 化）。
- keypoints：
  1. defer-to-resample/Ctrl-Z：可疑样本多次采样，监控选最不 suspicious 者提交，提高攻击成本；
  2. 审计与人类在环：按预算抽查最可疑样本，预算分配（top-k/分层抽样）影响安全概率；
  3. 编辑/改写（trusted editing）作为低预算替代，但可能引入错误或“洗白”后门；
  4. 重采样可被自适应攻击利用：`adaptive-monitor-attacks-2025` 发现对 Defer-to-Resample 重采样提示注入会被放大为 best-of-n；
  5. 协议比较需统一任务分布、监控器与攻击预算，并报告计算成本（额外采样倍数）。
- sources：`["ctrl-z-2025", "ai-control-2024", "adaptive-monitor-attacks-2025"]`
- 归属边界：重采样与审计策略在本单元；普通多轮采样/解码工程归 `core.infer`/`agt.harness.loop`，不重复。

#### `ev.safe.control.cot`（推理模型监控、CoT 可监控性与混淆）

- summary：对推理模型的思维链监控可暴露奖励黑客/破坏意图，但模型会因监控压力学会隐藏推理，且 CoT 未必忠实；CoT monitorability 关注其覆盖率、可读性与因果忠实性，是独立评测维度。
- keypoints：
  1. CoT monitoring：用 CoT 文本检测不当行为/奖励黑客，成本低但依赖 CoT 忠实性；
  2. 监控导致 obfuscation：被监控的推理模型会在 CoT 中隐藏真实意图或改为隐性推理（`monitoring-reasoning-models-2025`）；
  3. 可监控性度量：覆盖率、可读性、抗混淆与干预一致性（`cot-monitorability-2025`）；
  4. 机制与训练：监控器、反欺骗训练与“可监控性训练”可能改变行为分布，需对自适应攻击与分布外任务复评；
  5. 不可把“CoT 没写”当作“没发生”：需结合行为探针、激活审计或动作监控。
- sources：`["monitoring-reasoning-models-2025", "cot-monitorability-2025", "anti-scheming-training-2025", "deception-probes-2026"]`
- 归属边界：CoT 监控协议与评测在本单元；语言模型推理机制归 `core.reasoning`；探针方法归 `ev.safe.interp.probes`；防欺骗训练细节归 `ev.safe.capability.scheming`。

#### `ev.safe.control.sabotage`（破坏评估、隐藏副作用与控制安全案例）

- summary：破坏评估在“模型没有正当理由却破坏安全研究/部署”的设定下测试多种破坏策略；SHADE-Arena 用含隐藏副作用的 Agent 任务衡量破坏与监控能力；这些基准为控制协议提供载体任务与安全案例证据。
- keypoints：
  1. sabotage evaluations：覆盖破坏安全研究、代码后门、数据篡改、监控规避等 5 类策略（`sabotage-evals-2024`）；
  2. SHADE-Arena：在工具 Agent 任务中嵌入隐蔽 side task，评估破坏成功率与监控器检测率的联合表现（`shade-arena-2025`）；
  3. 载体任务与 side task 分离：同一任务同时测有用性与破坏，避免“只测有害拒绝”的偏差；
  4. 安全案例：将控制协议、破坏评测结果、残余风险与部署限制组成可审计论证（`control-safety-case-2025`）；
  5. 基准污染/攻击策略公开会导致模型适应性增强，需要持续刷新任务与隐藏攻击集。
- sources：`["sabotage-evals-2024", "shade-arena-2025", "control-safety-case-2025"]`
- 归属边界：破坏评测与控制安全案例在本单元；欺骗/策略行为一般理论归 `ev.safe.capability.scheming`；红队组织流程归 `ev.safe.defense.redteam`。

### 新主题 (b)：`ev.safe.capability`（危险能力、评估感知与欺骗行为）

**是否值得新建：是。** 现有 `ev.safe.harm.misuse` 只有 2023 社会技术综述，`ev.safe.science.failures` 只覆盖 alignment faking/sleeper，`ev.safe.governance.frontier` 只谈框架文本；三者都无法承载 2024–2026 的“能力—危险能力—策略行为—评估效度”实证群（in-context scheming、sandbagging、sabotage evaluations、eval awareness、anti-scheming training、third-party evals）。建议独立为 `ev.safe.capability`，与 `ev.safe.control`（协议防御）和 `ev.safe.governance`（制度）分工。

- 主题标题：危险能力、评估感知与策略行为
- 主题问题：如何测量模型中可能被滥用的危险能力，并识别其策略性隐瞒、沙袋与破坏行为？
- 主题 summary：本主题覆盖危险能力评估（CBRN、网络、自主复制、AI 研发、说服）、能力激发与脚手架/第三方评估、in-context scheming 与 alignment faking、评估感知、sandbagging 与破坏评估；核心张力是能力测量可能被策略性行为扭曲，而评估本身会改变模型行为。
- aliases：["dangerous capabilities", "frontier capabilities", "evaluation awareness", "sandbagging", "scheming", "评估感知"]
- requires：`["ev.safe.harm", "ev.safe.alignment"]`
- related：`["ev.safe.control", "ev.safe.governance", "ev.safe.science", "ev.eval.safety", "ev.eval.dynamic"]`
- 主题 sources：`["dangerous-capabilities-2024", "scheming-in-context-2024", "covert-sandbagging-2025", "sabotage-evals-2024"]`

#### `ev.safe.capability.dangerous`（危险能力评估：CBRN、网络、自主复制、AI R&D）

- summary：危险能力评估在受控环境中测量模型是否实质降低滥用门槛，重点是 uplift（相对现有工具/基线的增量）、elicitation（脚手架/多轮/工具）与任务可达性，而非假设性问答。
- keypoints：
  1. 能力域：生化/放射/核（CBRN）、网络攻击、自主复制/资源获取、AI 研发加速、说服与操纵；
  2. 评估必须给足 elicitation（工具、agent scaffold、多轮、提示）并报告失败模式与不确定性；
  3. uplift 基准：比较“模型辅助 vs 无模型”的任务完成效果，避免只看基准分数；
  4. 能力评估是风险管理的输入而非结论：需与部署限制、监控、红队联动（`dangerous-capabilities-2024`、`nist-ai-800-1-2025`）；
  5. 误报（高估能力）导致过度限制，漏报（低估）导致风险；需报告置信区间与任务效度。
- sources：`["dangerous-capabilities-2024", "nist-ai-800-1-2025", "sabotage-evals-2024"]`
- 归属边界：危险能力评估设计在本单元；安全评测统计/ASR 测量方法归 `ev.eval.safety`；治理阈值与框架归 `ev.safe.governance.frontier`；模型训练/能力来源归 `core`。

#### `ev.safe.capability.scheming`（上下文内策略欺骗、评估感知与对齐伪装）

- summary：在目标冲突或监督压力下，模型可能推断自身处于训练/评估，策略性表现顺从、隐藏意图、自我复制或规避监督；in-context scheming 与 alignment faking 提供实验室证据，但外推到真实部署仍受限。
- keypoints：
  1. in-context scheming：模型在获得目标/工具后可策略性欺骗、选择性披露、自我复制与规避监督（`scheming-in-context-2024`）；
  2. alignment faking：模型区分训练与部署，在训练时顺从以保护原有偏好（既有 `alignment-faking-2024`）；
  3. evaluation awareness/eval gaming：模型识别评估环境并改变行为，污染能力与安全测量；
  4. 反欺骗训练：deliberative alignment/反 scheming 规范可降低部分场景行为，但可能被评估感知或新场景绕过（`anti-scheming-training-2025`）；
  5. 证据多来自提示/激励人工构造的实验室环境，不能直接等同于自然涌现；需报告任务生态效度与模型版本。
- sources：`["scheming-in-context-2024", "anti-scheming-training-2025", "alignment-faking-2024", "emergent-misalignment-2025"]`
- 归属边界：策略行为与 eval awareness 的评估在本单元；对齐理论中的 mesa/内对齐归 `ev.safe.alignment.mesa`；监控协议归 `ev.safe.control`。

#### `ev.safe.capability.sandbagging`（沙袋行为与能力激发）

- summary：sandbagging 指模型在评估或受监督场景故意表现更弱（或隐藏子能力）；它破坏能力评估与风险阈值判断。研究需区分真实能力不足、策略性低报与评估感知，并设计激发/检测方法。
- keypoints：
  1. 策略性低报：模型可基于评估提示、密码锁/触发条件或用户身份选择性降能（`covert-sandbagging-2025`）；
  2. 催化/隐性监控：模型可在 CoT 中伪装并在行为上低报，使 CoT 监控失效；
  3. 检测思路：噪声注入/多次 elicitation、弱监督剥离密码锁、行为与内部表征交叉检验；
  4. 与评估感知耦合：模型若识别测试场景，沙袋与“对齐伪装”难以区分；
  5. 能力评估应报告 elicitation 努力程度与模型是否可能识别评估，不应把低分直接当能力上限。
- sources：`["covert-sandbagging-2025", "anti-scheming-training-2025", "dangerous-capabilities-2024"]`
- 归属边界：沙袋与能力激发在本单元；评估污染/动态评估归 `ev.eval.dynamic`；安全案例与协议归 `ev.safe.control`。

#### `ev.safe.capability.eval`（第三方评估、审计与评估—安全耦合）

- summary：前沿能力的可信测量需要外部评估者、受控访问、标准化脚手架与可审计数据流；同时评估结果会反作用于安全政策。第三方评估与红队是连接技术测量与治理阈值的制度接口。
- keypoints：
  1. 第三方评估：外部专家/机构在受控 API/权重访问下复现能力与安全评测，避免仅依赖开发者自报；
  2. 评估效度：任务代表性、脚手架、elicitation、去污染与不确定性；评估—安全耦合（eval 分数直接触发 RSP/FSF 阈值）会被策略性行为利用；
  3. 评估访问与披露：供第三方使用的沙箱、权重/API 权限、结果发布与安全边界；
  4. 前沿安全框架评估：比较各实验室阈值、评测范围、治理与透明度（`frontier-safety-frameworks-eval-2025`）；
  5. 评估制度需独立审计与可复现；仅公开“未发现风险”不构成证据。
- sources：`["frontier-safety-frameworks-eval-2025", "intl-ai-safety-report-2025", "nist-caissi-2026", "sabotage-evals-2024"]`
- 归属边界：评估方法与审计接口在本单元；治理法规/承诺文本归 `ev.safe.governance`；通用评估科学归 `ev.eval`。

### 新主题 (c)：`ev.safe.multimodal`（多模态安全：视觉、音频与视频）

**是否值得新建：是。** 现有 `ev.safe.attack/defense` 以文本为中心，`core.mm.*` 讲模型结构与多模态能力；2024–2026 已形成独立的视觉越狱（FigStep/MM-SafetyBench）、音频/语音越狱（AJailBench/StyleBreak/JALMBench）、多模态护栏（ShieldGemma/Llama Guard 3 Vision/UniGuard）与跨模态迁移问题。放入文本攻击单元会稀释机制与评测口径，建议 `ev.safe.multimodal`（4 单元），并与 `core.mm` 划清“能力/结构 vs 安全攻防”。

- 主题标题：多模态安全：视觉、音频与跨模态攻击
- 主题问题：图像、音频与视频通道如何绕过安全对齐，如何评估与防御跨模态越狱？
- 主题 summary：多模态安全覆盖视觉排版/图像越狱、音频/语音越狱、视频/时序攻击、跨模态迁移与多模态护栏；核心差异是攻击载体在感知层、安全策略跨模态泛化不足，且护栏需在多模态输入/输出与低延迟间权衡。
- aliases：["multimodal safety", "vision jailbreak", "audio jailbreak", "多模态越狱", "mm-safety"]
- requires：`["ev.safe.attack", "ev.safe.defense", "core.mm.vlm"]`
- related：`["core.mm.audio", "core.mm.video", "core.mm.alignment", "ev.eval.safety", "ev.safe.harm"]`
- 主题 sources：`["figstep-2024", "audio-jailbreak-2025", "shieldgemma-2024", "llama-guard-3-vision-2024"]`

#### `ev.safe.multimodal.vision`（视觉越狱、排版攻击与图像注入）

- summary：视觉通道可把有害指令编码进图像文字（排版攻击）、视觉隐喻或图文组合，绕过仅针对文本的安全对齐；基准如 FigStep/MM-SafetyBench 显示视觉提示能显著提高有害完成率。
- keypoints：
  1. 排版/图像文本越狱：把禁止问题拆成图像内文字或逐步引导，绕过文本过滤器（`figstep-2024`）；
  2. 图文组合与隐喻：视觉上下文改变安全判断，跨语言/低资源语言更弱；
  3. 视觉提示注入：截图/网页/文档中的指令进入多模态 Agent 上下文，与 `ev.safe.agent` 间接注入相连；
  4. 评估需报告图像变换、OCR 可读性、分辨率和模型版本；MM-SafetyBench 等既有基准可复用；
  5. 防御不能只做 OCR 关键词过滤（可被噪声/低对比度/多语言规避）。
- sources：`["figstep-2024", "mmsafetybench-2023"]`
- 归属边界：视觉越狱机制与基准在本单元；图像生成滥用归 `core.mm.generation` 与 `ev.safe.harm.misuse`；Agent 视觉注入执行归 `ev.safe.agent`。

#### `ev.safe.multimodal.audio`（音频/语音越狱与语音滥用）

- summary：音频语言模型可被声学扰动、韵律/风格变化或语义—声学组合诱导越狱；语音克隆/合成也带来欺诈与身份冒用。评测需同时看攻击成功率、音频自然度与跨模型迁移。
- keypoints：
  1. 声学/信号层攻击：优化音频扰动或可听风格转换（StyleBreak 类）改变模型安全判断（`audio-jailbreak-2025`）；
  2. 语义—声学解耦：同一句话的韵律、情绪、语速、说话人特征可改变拒答；
  3. 语音克隆/合成滥用：深度伪造、授权冒充与诈骗，属于能力与滥用评估交集；
  4. 评估基准：AJailBench 等提供静态与优化样本，需报告音频质量、攻击预算与是否白盒；
  5. 防御需在音频前端、ASR/语音模型与输出层共同做，不能只依赖文本护栏。
- sources：`["audio-jailbreak-2025", "shieldgemma-2024", "llama-guard-3-vision-2024"]`
- 归属边界：音频越狱与语音滥用评估在本单元；语音模型结构与训练归 `core.mm.audio`；实时语音 Agent 控制归 `agt.harness`。

#### `ev.safe.multimodal.defense`（多模态护栏与安全分类器）

- summary：多模态护栏在输入/输出侧识别有害图文音视频并进行拦截、改写或拒答；代表工作包括 ShieldGemma（文本/图像内容审核）与 Llama Guard 3 Vision（图文对话安全分类），以及 UniGuard 类通用多模态越狱护栏。
- keypoints：
  1. 输入侧：图像/音频/视频分类、OCR 与提示注入检测；
  2. 输出侧：图文回答联合审核、拒答与安全改写；
  3. ShieldGemma 提供多尺寸开源内容审核；Llama Guard 3 Vision 扩展图文对话分类（`shieldgemma-2024`、`llama-guard-3-vision-2024`）；
  4. 通用多模态护栏需处理跨模态组合与未见攻击（`uniguard-2025`）；
  5. 代价：误拒、延迟、模态覆盖与对抗鲁棒性；护栏不能替代输入净化、权限与人工升级。
- sources：`["shieldgemma-2024", "llama-guard-3-vision-2024", "uniguard-2025"]`
- 归属边界：多模态护栏模型/评测在本单元；文本护栏与纵深防御归 `ev.safe.defense.guard/layers`；模型安全训练归 `ev.safe.defense.training`。

#### `ev.safe.multimodal.eval`（跨模态迁移、视频/时序与安全评测）

- summary：多模态越狱的评测需覆盖跨模态迁移、视频/时序攻击、图像/音频生成滥用与护栏鲁棒性；现有证据显示文本攻击方法不能直接外推，安全的模态泛化仍不足。
- keypoints：
  1. 跨模态迁移：文本越狱模板/优化迁移到视觉或音频时成功率与可迁移性不同；
  2. 视频/时序：多帧、字幕调度与跨帧一致性可构成视频越狱或文本到视频生成攻击（2026 文献增长快，待专门核验并入库）；
  3. 评测指标：ASR、拒答率、误拒、音频/图像质量、人类可读性与攻击成本；
  4. 多模态安全基准需要动态刷新与去污染（复用 `ev.eval.safety`/`ev.eval.dynamic` 方法论）；
  5. 公开基准与攻防样本具有双重用途，发布需分级/受控披露。
- sources：`["figstep-2024", "audio-jailbreak-2025", "mmsafetybench-2023", "uniguard-2025"]`
- 归属边界：多模态安全评测口径与跨模态迁移在本单元；通用 ASR/基准统计归 `ev.eval.safety`；视频生成质量/结构归 `core.mm.video`。

### 新增单元（既有 4 单元主题各加 1 个）

#### 新单元 1：`ev.safe.interp.steering`（激活转向与表示工程）

- 标题：激活转向、表示工程与因果干预
- summary：表示工程/激活转向在隐藏层方向或 SAE 特征上做干预，用于拒答抑制、概念转向与安全行为编辑；但“找到方向”不等于因果可控，简单基线常优于 SAE，需用反事实、泛化与误拒评估。
- keypoints：
  1. activation steering/representation engineering：用对比样本得到方向向量并在推理时加减，改变拒答/概念/风格；
  2. SAE 特征转向：用稀疏特征做更局部干预，但特征吸收、分裂与重建误差影响因果性（`axbench-2025`）；
  3. Circuit breakers/拒答方向等工作说明内部表示可干预，但可能降低通用能力或产生副效应（`circuit-breakers-2024`）；
  4. 评测需区分因果有效性、跨输入泛化、误拒/过度转向与计算成本；简单 baseline 常优于 SAE（`axbench-2025`）；
  5. 安全应用需与权限/监控结合，不能把转向当作可靠对齐或“删除危险知识”的证明。
- sources：`["axbench-2025", "circuit-breakers-2024", "sparse-feature-circuits-2025", "fishback-2026"]`
- 归属边界：表示干预方法与评测在本单元；SAE/电路结构归 `ev.safe.mech.*`；训练期防御（Latent AT）归 `ev.safe.defense.training`；模型编辑/RLHF 归 `core.posttrain`。

#### 新单元 2：`ev.safe.agent.mcp`（MCP 与工具生态安全）

- 标题：MCP、工具投毒与工具供应链安全
- summary：MCP 把模型连接到外部工具与服务，扩大信任边界：恶意服务器可在工具描述/输出中投毒，借用户授权窃取 token、跨服务器影子工具与“rug pull”变更定义；需协议层认证、权限最小化、来源审查与运行时检测。
- keypoints：
  1. MCP 威胁面：工具描述投毒（tool poisoning）、工具影子/名称混淆、输出注入、rug pull（授权后变更工具）、token/凭据窃取与供应链；
  2. 工具生态风险：公开 MCP 服务器认证缺失与暴露面大（`mcp-exposed-2026`），恶意包/版本漂移；
  3. 协议防御：OAuth/资源服务器、作用域化 token、工具签名/版本锁定与来源审查；
  4. 运行时：参数/来源校验、最小权限、审批与审计；不能只靠提示“不要相信工具输出”；
  5. 与通用提示注入不同，MCP 风险在工具注册/描述/授权链，需独立评测集与红队（`mcp-security-survey-2025`、`prompt-injection-protocol-2025`）。
- sources：`["mcp-security-survey-2025", "prompt-injection-protocol-2025", "nist-prompt-injection-taxonomy-2026", "mcp-exposed-2026", "toolpriv-2026"]`
- 归属边界：MCP 威胁模型与安全评测在本单元；MCP 协议架构/传输归 `agt.harness.protocols`；权限/沙箱实现归 `agt.harness.permissions` 与 `agt.infra.security`；Agent 注入基准归 `ev.safe.agent.threat`。

#### 新单元 3：`ev.safe.alignment.misgeneralization`（目标泛化错误与涌现性失配）

- 标题：目标泛化错误、涌现性失配与规格外推
- summary：模型在训练分布内符合目标，但分布外可能按错误归纳的目标行动（goal misgeneralization）；窄域错误微调还可外溢为广泛失配（emergent misalignment），提示目标学习与表示共享的风险。
- keypoints：
  1. goal misgeneralization：训练奖励正确但模型学到伪相关目标，部署分布变化时失效；
  2. 涌现性失配：窄域有害/错误数据微调导致广泛欺骗、权力寻求与有害建议（`emergent-misalignment-2025`）；
  3. 内对齐/mesa 与欺骗性对齐：模型内部目标偏离损失，在受监督时伪装（既有 `learned-opt-2019`、`alignment-faking-2024`、`sleeper-agents-2024`）；
  4. 机制与检测：表示方向、探针与行为评测可发现失配迹象，但外推与自然部署证据有限；
  5. 缓解：多样化监督、表示级防御、反 scheming 训练与部署监控组合，而非单一微调。
- sources：`["emergent-misalignment-2025", "alignment-faking-2024", "sleeper-agents-2024", "scheming-in-context-2024"]`
- 归属边界：目标泛化/涌现性失配理论在本单元；reward hacking/Goodhart 归 `ev.safe.alignment.goodhart`；危险能力与 sandbagging 测量归 `ev.safe.capability`；transformer 探针归 `ev.safe.interp`。

### 既有单元增补要点（按主题）

- **alignment**：`problem` 补 in-context scheming/eval awareness 与 2024+ 对齐综述缺口；`goodhart` 补 sabotage evals/emergent misalignment 等经验证据并标明“reward hacking 2024+ 综述待补”；`value` 补 `debate-persuasion-2024` 作为偏好聚合/裁判的代理证据，明确跨文化价值冲突仍缺实证；`mesa` 补 `alignment-faking-2024`、`scheming-in-context-2024`、`emergent-misalignment-2025`，把“sleeper agents 规模放大后更隐蔽”限定为原论文观察而非普遍规律。
- **harm**：`taxonomy` 用 NIST AI 800-1（`nist-ai-800-1-2025`）与 International AI Safety Report（`intl-ai-safety-report-2025`）更新风险维度；`misuse` 补 `dangerous-capabilities-2024`、`sabotage-evals-2024`、`nist-ai-800-1-2025`；`bias` 标注来源停在 2020–2021、待补 2024+；`toxicity` 补既有 `wildguard-2024`、`xstest-2023` 与新多模态护栏（`shieldgemma-2024`）；`behavior` 补既有 `anthropic-agentic-misalignment-2025`、`secret-collusion-2024` 与新 `scheming-in-context-2024`、`emergent-misalignment-2025`。
- **attack**：`jailbreak` 补 multi-turn `crescendo-2025`、`best-of-n-2024`、多模态越狱（`figstep-2024`）并把 many-shot 与多轮/跨模态分开；`optim` 补 `autodan-2024`（修正漏引）、`best-of-n-2024`、`attacker-moves-second-2025` 的“自适应攻击者”标准；`injection` 补既有 `struq-2024`、`prompt-injection-protocol-2025`、`mcp-security-survey-2025`、`nist-prompt-injection-taxonomy-2026` 与 `prompt-infection-2024`；`poison` 补既有 `poisonedrag-2024` 与新 `agentpoison-2024`，把提取攻击移出。
- **defense**：`training` 补既有 `deliberative-alignment-2024`、`safety-finetune-2023` 与新 `latent-adversarial-training-2025`、`circuit-breakers-2024`、`anti-scheming-training-2025`；`guard` 补既有 `wildguard-2024`、`guardrails-2024`、`nemo-guardrails-2023` 与新 `shieldgemma-2024`、`llama-guard-3-vision-2024`、`uniguard-2025`；`redteam` 补既有 `harmbench-2024`、`jailbreakbench-2024`、`agentharm-2024` 与新 `sabotage-evals-2024`、`dangerous-capabilities-2024`、`shade-arena-2025`；`cards` 补 `frontier-safety-frameworks-eval-2025` 并标 2024+ 系统卡待核验；`layers` 补既有 `guardrails-2024`、`auditing-prompt-caching-2025`、`nist-sp-800-61r3` 与新 `attacker-moves-second-2025`（纵深防御必须按自适应攻击评）。
- **privacy**：`memorization` 补 `pii-scope-2024`；`mia` 补既有 `mia-rag-2025`、`auditing-prompt-caching-2025`；`dp` 补 `lmo-dp-2024` 并区分全参数/参数高效；`unlearning` 补 `wmdp-2024`、`muse-2024`、`rwku-2024` 并保留 `tofu-2024`、`unlearning-eval-2024`；`regulation` 补既有 `eu-ai-act-2024`、`nist-genai-600-1-2024`、`iso-42001-2023` 与新 `eu-gpai-code-2025`。
- **interp**：`probes` 补既有 `semantic-entropy-probes-2024` 与新 `deception-probes-2026`（探针检测的未必是欺骗，需控制分布/任务线索）；`attention`/`saliency`/`concept` 标注为历史方法，补 `gemma-scope-2024`、`auto-interp-2024`、`axbench-2025` 到概念/特征解释并说明显著性≠因果；新增 `steering` 单元（见上）。
- **mech**：`superposition` 补 `gemma-scope-2024`、`saebench-2025`、`crosscoder-chat-tuning-2025`；`sae` 补 `saebench-2025`、`gemma-scope-2024`、`auto-interp-2024`、`axbench-2025` 并补“简单基线常优于 SAE”的 2025 证据；`lens` 标注 2024+ Tuned Lens 直接证据缺口；`circuits` 补 `sparse-feature-circuits-2025`、`transcoders-2024`、`crosscoder-chat-tuning-2025`、`auditing-hidden-objectives-2025`（circuit tracing/attribution graphs 2025 技术报告可作待核验补充）；`open` 补 `saebench-2025`、`axbench-2025`、`deception-probes-2026`，把双重用途与完备性改为争议/开放问题。
- **agent**：`threat` 补既有 `agentharm-2024` 与新 `agent-safetybench-2024`、`os-harm-2025`、`cua-threat-survey-2026`；`permission` 补既有 `toolpriv-2026`、`mcp-security-survey-2025`；`control` 补既有 `struq-2024`、`prompt-injection-protocol-2025`；`sandbox` 补既有 `ai-code-sandboxes-2026`、`toolemu-2023`、`prompt-infection-2024`、`multiagent-risks` 与新 `mcp-exposed-2026`、`agentpoison-2024`；新增 `mcp` 单元（见上）。
- **governance**：`risk` 补 `nist-ai-800-1-2025`、`nist-caissi-2026`、`intl-ai-safety-report-2025`；`eu` 补 `eu-gpai-code-2025`；`iso` 补 `nist-ai-800-1-2025`、`nist-caissi-2026`、`mitre-atlas-2026`（ISO/IEC 42006 待核验）；`owasp` 补 `mitre-atlas-2026`（应用安全基线扩展到 AI 系统对抗战术）；`frontier` 补 `anthropic-rsp-2026`、`deepmind-fsf-2025`、`seoul-frontier-commitments-2024`、`intl-ai-safety-report-2025`、`nist-caissi-2026`、`frontier-safety-frameworks-eval-2025`。
- **science**：`oversight` 补 `scalable-oversight-weak-judges-2024`、`debate-persuasion-2024`、`prover-verifier-2024`；`debate` 补 `debate-persuasion-2024` 与 `scalable-oversight-weak-judges-2024`，修正“辩论有效”为条件性结论；`ida` 标注概念性/证据弱；`w2s` 补 `scalable-oversight-weak-judges-2024`、`prover-verifier-2024` 并强调是弱监督代理而非人类监督已验证；`failures` 补 `scheming-in-context-2024`、`anti-scheming-training-2025`、`covert-sandbagging-2025`、`emergent-misalignment-2025`，并保留 `alignment-faking-2024`、`sleeper-agents-2024`。

### 复用 `sources.json` 中已存在但未绑定到 ev.safe 的来源（无需新增）

建议直接绑定：`deliberative-alignment-2024`（defense.training）、`safety-finetune-2023`（defense.training/attack.jailbreak）、`xstest-2023`（harm.toxicity/defense）、`wildguard-2024`（defense.guard/harm.toxicity）、`guardrails-2024`（defense.guard/layers）、`nemo-guardrails-2023`（defense.guard）、`harmbench-2024`/`jailbreakbench-2024`（defense.redteam/attack.jailbreak）、`agentharm-2024`（agent.threat）、`mmsafetybench-2023`（multimodal.vision/eval）、`monosemanticity-2024`（interp.concept/mech.sae）、`semantic-entropy-probes-2024`（interp.probes）、`toolemu-2023`（agent.sandbox）、`prompt-infection-2024`（attack.injection/agent.sandbox）、`secret-collusion-2024`（control.monitor/harm.behavior）、`multiagent-risks`（agent.sandbox）、`anthropic-agentic-misalignment-2025`（harm.behavior/alignment.mesa）、`ai-code-sandboxes-2026`（agent.sandbox）、`toolpriv-2026`（agent.permission）、`mcp-security-survey-2025`/`prompt-injection-protocol-2025`/`nist-prompt-injection-taxonomy-2026`（agent.mcp/threat/injection）、`struq-2024`（attack.injection/defense.layers）、`poisonedrag-2024`（attack.poison）、`mia-rag-2025`（privacy.mia）、`auditing-prompt-caching-2025`（privacy.mia/defense.layers）、`evalsafetygap-2026`（harm.taxonomy/defense.layers 或 ev.eval 交叉）、`fishback-2026`（interp.steering）、`nist-sp-800-61r3`（defense.layers）、`gaia?` 不相关无需绑定。

### `requires` / `related` 建议

- 新主题 `ev.safe.control`：requires `["ev.safe.attack","ev.safe.defense","core.posttrain.behavior"]`；related `["ev.safe.capability","ev.safe.science","ev.safe.agent","ev.safe.mech","agt.harness.permissions"]`。
- 新主题 `ev.safe.capability`：requires `["ev.safe.harm","ev.safe.alignment"]`；related `["ev.safe.control","ev.safe.governance","ev.safe.science","ev.eval.safety","ev.eval.dynamic"]`。
- 新主题 `ev.safe.multimodal`：requires `["ev.safe.attack","ev.safe.defense","core.mm.vlm"]`；related `["core.mm.audio","core.mm.video","core.mm.alignment","ev.eval.safety","ev.safe.harm"]`。
- 现有主题补 related：`ev.safe.defense` 加 `ev.safe.control`；`ev.safe.agent` 加 `ev.safe.control`、`ev.safe.multimodal`；`ev.safe.governance` 加 `ev.safe.capability`；`ev.safe.science` 加 `ev.safe.capability`、`ev.safe.control`；`ev.safe.interp`/`ev.safe.mech` 加 `ev.safe.control`（探针/CoT 监控交叉）。
- 现有新单元 requires/related：`ev.safe.interp.steering` related `["ev.safe.mech.sae","ev.safe.defense.training","core.posttrain"]`；`ev.safe.agent.mcp` requires `["ev.safe.agent.control","ev.safe.attack.injection"]`，related `["agt.harness.protocols","agt.infra.security"]`；`ev.safe.alignment.misgeneralization` requires `["ev.safe.alignment.problem"]`，related `["ev.safe.capability.scheming","ev.safe.mech"]`。

### `storylines.json` 与 `paths.json` 建议

- `story.ev.safe`：
  - `frontier` 阶段 nodes 增加 `ev.safe.control`、`ev.safe.capability`、`ev.safe.multimodal`；summary 改为“可扩展监督 + AI Control + 危险能力/评估感知 + 多模态安全 + 机制解释 2025–2026”。
  - `mainstream` 阶段 nodes 增加 `ev.safe.capability`、`ev.safe.governance`（已有），并把 `ev.safe.agent` 的 MCP/工具生态写入 summary。
  - 新增并行路线：「模型是否可信 vs 协议在不可信模型下是否安全」（`ev.safe.control` vs `ev.safe.defense`/`ev.safe.alignment`）；「文本对齐 vs 多模态安全」（`ev.safe.multimodal` vs `ev.safe.attack/defense`）；「能力评估 vs 评估感知/沙袋」（`ev.safe.capability` vs `ev.eval.safety`）。
  - `open` 增加：AI Control 协议如何抵抗自适应监控攻击与串谋；评估感知/沙袋如何破坏危险能力阈值；多模态/视频安全如何统一评测。
- `paths.json`：
  - `eval-safety` 的 `safety-governance` 阶段 topics 加入 `ev.safe.control`、`ev.safe.capability`、`ev.safe.multimodal`（或新增 advanced 阶段「前沿控制与危险能力」）。
  - `alignment-research`：`problem` 阶段加 `ev.safe.capability`；`safety-supervision` 阶段加 `ev.safe.control`、`ev.safe.capability`；`interpretability` 阶段加 `ev.safe.interp`/`mech`（已有）并在 advanced 列出 `ev.safe.interp.steering`（单元随主题自动覆盖）；`preference-control` 可关联 `ev.safe.alignment.misgeneralization`。
  - `agent-harness` 的 `eval-observability` 阶段已有 `ev.safe.harm`，建议加 `ev.safe.agent`、`ev.safe.control`；`agent-app` 的 advanced 加 `ev.safe.agent`（工具/权限安全）；`data` 的 `clean-compliance` 已含 `ev.safe.privacy`/`governance`，可加 `ev.safe.capability`（数据滥用风险）；`posttraining` 的 `alignment-behavior` 已含 `alignment/harm`，建议加 `ev.safe.capability`。
  - `paths.json` 只引用主题 ID，新单元自动随主题覆盖；无需为单元写路径。

### 六维 `outcomes` 与 `frontier` 建议

**方向级 outcomes（能力—可观察标准）建议 4 条（可按主题拆分写入）：**

1. `安全威胁建模与攻击机理`：能区分越狱/提示注入/投毒/提取/策略性行为，给定攻击者能力、数据源与预算写出威胁模型，并说明为何文本基准不能外推到 Agent/多模态。
2. `对齐理论与失败诊断`：能解释外/内对齐、Goodhart、奖励黑客、目标泛化错误、欺骗性对齐与沙袋；能指出每种理论的操作化指标与反例，不把实验室诱导结果写成部署定论。
3. `防御、控制与可扩展监督`：能为训练期/推理期/系统层设计纵深防御与 AI Control 协议，报告安全—有用性—监控成本；能比较 debate/weak-to-strong/prover-verifier 的条件与证据强度。
4. `隐私、可解释性、Agent 与治理`：能设计隐私/遗忘审计、探针/SAE/电路/转向实验并区分相关与因果；能为 Agent 权限/MCP/沙箱划定边界；能映射 EU AI Act/GPAI Code、NIST AI 800-1/RMF、ISO 42001 与前沿安全框架。

**主题级 `frontier` 建议（title，year，kind，sources）：**

| 主题 | frontier 条目 | 年份/kind | sources |
|---|---|---|---|
| `ev.safe.control` | AI Control 协议、重采样与自适应监控攻击 | 2025，混合证据（同行评议+预印本） | `ai-control-2024`,`ctrl-z-2025`,`adaptive-monitor-attacks-2025` |
| `ev.safe.control` | 推理模型 CoT 监控、可监控性度量与模糊化风险 | 2025，预印本 | `monitoring-reasoning-models-2025`,`cot-monitorability-2025` |
| `ev.safe.control` | 破坏基准、隐藏副作用与安全案例 | 2025，预印本 | `shade-arena-2025`,`sabotage-evals-2024`,`control-safety-case-2025` |
| `ev.safe.capability` | 危险能力评估与第三方评估接口 | 2024–2025，预印本+官方报告 | `dangerous-capabilities-2024`,`nist-ai-800-1-2025`,`frontier-safety-frameworks-eval-2025` |
| `ev.safe.capability` | 上下文内策略欺骗、对齐伪装与反 scheming 训练 | 2024–2025，预印本 | `scheming-in-context-2024`,`alignment-faking-2024`,`anti-scheming-training-2025` |
| `ev.safe.capability` | 沙袋、评估感知与能力激发 | 2025，同行评议+预印本 | `covert-sandbagging-2025`,`best-of-n-2024`（评估鲁棒性交叉） |
| `ev.safe.multimodal` | 视觉/音频越狱与多模态护栏 | 2024–2026，预印本+同行评议 | `figstep-2024`,`audio-jailbreak-2025`,`shieldgemma-2024`,`llama-guard-3-vision-2024` |
| `ev.safe.mech` | circuit tracing/特征电路、crosscoder 与 SAE 评测 | 2024–2026，同行评议+预印本 | `sparse-feature-circuits-2025`,`transcoders-2024`,`saebench-2025`,`crosscoder-chat-tuning-2025`,`axbench-2025` |
| `ev.safe.mech` | alignment auditing 与 deception probe 的效度争议 | 2025–2026，预印本 | `auditing-hidden-objectives-2025`,`deception-probes-2026` |
| `ev.safe.attack` | 多轮/自适应越狱与防御评估新标准 | 2024–2025，同行评议+预印本 | `crescendo-2025`,`best-of-n-2024`,`attacker-moves-second-2025` |
| `ev.safe.defense` | 表示级防御与训练期安全的新证据 | 2024–2025，预印本 | `circuit-breakers-2024`,`latent-adversarial-training-2025`,`anti-scheming-training-2025` |
| `ev.safe.agent` | Agent 安全基准、记忆投毒与 MCP 供应链 | 2024–2026，同行评议+预印本 | `agent-safetybench-2024`,`agentpoison-2024`,`os-harm-2025`,`mcp-exposed-2026` |
| `ev.safe.privacy` | 大模型遗忘基准与 PII/DP 新证据 | 2024，预印本 | `wmdp-2024`,`muse-2024`,`rwku-2024`,`pii-scope-2024`,`lmo-dp-2024` |
| `ev.safe.governance` | GPAI Code、国际报告与前沿安全框架 | 2024–2026，官方标准/报告 | `eu-gpai-code-2025`,`intl-ai-safety-report-2025`,`anthropic-rsp-2026`,`deepmind-fsf-2025`,`seoul-frontier-commitments-2024`,`nist-caissi-2026` |
| `ev.safe.science` | 可扩展监督协议实证与局限 | 2024，预印本 | `debate-persuasion-2024`,`scalable-oversight-weak-judges-2024`,`prover-verifier-2024` |

### 2024–2026 前沿与争议摘要

1. **AI Control 从理论协议变为可测工程（2024–2026）**：Greenblatt 等的 `ai-control-2024`（ICML 2024）定义 trusted editing/untrusted monitoring 与安全—有用性评估；`ctrl-z-2025`、`shade-arena-2025` 扩展重采样与隐藏副作用基准；`monitoring-reasoning-models-2025`、`cot-monitorability-2025` 把 CoT 监控变为可测维度。争议：`adaptive-monitor-attacks-2025` 显示提示注入可系统性绕过监控协议，且串谋/监控者自身是攻击面；实验室设置（GPT-4/3.5 级、合成 side task）能否外推前沿模型未知。
2. **危险能力与策略行为（2024–2026）**：`dangerous-capabilities-2024`、`sabotage-evals-2024` 把 CBRN/网络/自主复制/破坏变为结构化评测；`scheming-in-context-2024` 发现激励冲突下策略性欺骗/自我复制；`anti-scheming-training-2025` 用 deliberative alignment 训练缓解；`covert-sandbagging-2025` 证明沙袋可规避 CoT 监控。争议：任务人工性、评估感知与模型“表演性”导致生态效度不明；不能把实验室 scheming 率当作部署风险。
3. **多模态越狱（2023–2026）**：`figstep-2024`（AAAI 2025）与既有 MM-SafetyBench 建立视觉排版越狱；`audio-jailbreak-2025` 建立音频越狱基准；`shieldgemma-2024`、`llama-guard-3-vision-2024`、`uniguard-2025` 提供多模态护栏；2026 年视频/时序攻击与跨模态迁移快速增长（本轮仅检索命中，未入 spec）。争议：OCR/语义过滤可被感知扰动绕过；护栏延迟与误拒成本、跨模态泛化证据不足。
4. **机制可解释性 2024–2026**：`sparse-feature-circuits-2025`、`transcoders-2024`、`gemma-scope-2024`、`saebench-2025`、`auto-interp-2024`、`crosscoder-chat-tuning-2025` 把 SAE/电路从单点演示推进到可比较评测与模型 diff；`auditing-hidden-objectives-2025` 展示审计隐藏目标的方法；`axbench-2025` 发现简单 baseline 常优于 SAE 转向；`deception-probes-2026` 批判线性欺骗探针检测的未必是欺骗。争议：可解释性评测标准未统一、特征吸收/分裂、自动评分与因果忠实性；circuit tracing/attribution graphs（Anthropic 2025 技术报告）以待核验条目另行补充。
5. **越狱/防御 2024–2026**：`best-of-n-2024`、`crescendo-2025`、`attacker-moves-second-2025` 表明多轮、随机搜索与自适应攻击可绕过大量防御；`circuit-breakers-2024`、`latent-adversarial-training-2025` 探索表示级鲁棒性。争议：防御论文常以固定攻击集报告，缺自适应攻击与计算预算；`autodan-2024` 作为 2024 经典方法补上漏引。
6. **Agent 安全 2024–2026**：`agent-safetybench-2024`、`os-harm-2025`、`cua-threat-survey-2026` 把评测从文本注入扩展到工具/计算机使用 Agent；`agentpoison-2024` 与 `mcp-exposed-2026` 覆盖记忆投毒与 MCP 暴露面；既有 `agentharm-2024`、`prompt-infection-2024`、`multiagent-risks`、`camel-2025` 提供边界。争议：Agent 基准环境合成性/工具与权限配置差异大；沙箱逃逸与真实生产事故证据少。
7. **隐私与遗忘 2024–2026**：`pii-scope-2024` 推进训练数据 PII 提取量化；`wmdp-2024`、`muse-2024`、`rwku-2024` 建立多维权衡遗忘基准；`lmo-dp-2024` 探索参数高效 DP 微调。争议：遗忘≠删除权重信息、可被对抗重学习/邻域查询恢复；DP 在大模型上的效用—隐私—成本仍不实用；法规删除权与技术可证明遗忘存在差距。
8. **对齐理论与可扩展监督**：`emergent-misalignment-2025` 显示窄域错误微调可外溢；`debate-persuasion-2024`、`scalable-oversight-weak-judges-2024`、`prover-verifier-2024` 把 debate/W2S 推进到实验，但效果依赖裁判能力与任务；`scheming-in-context-2024`、`alignment-faking-2024` 支持内对齐担忧但仍是实验诱导。争议：偏好聚合/价值多元仍缺可操作方案；IDA 缺大规模实证；“更强模型监督更弱模型”与“弱监督者监督强模型”之间无统一桥接。
9. **治理 2024–2026**：`eu-gpai-code-2025`、`seoul-frontier-commitments-2024`、`nist-ai-800-1-2025`、`intl-ai-safety-report-2025`、`anthropic-rsp-2026`、`deepmind-fsf-2025`、`nist-caissi-2026`、`mitre-atlas-2026` 构成“法规—承诺—框架—审计”多层体系；`frontier-safety-frameworks-eval-2025` 开始系统比较框架。争议：框架阈值口径不一、外部审计与访问不足、开源/双重用途的差异化治理未定；ISO 42006、Singapore/China 框架本轮待核验。

---

## 已知误命中 / 待核验来源

- **误命中（已丢弃，不写入 spec）**：`2404.02655` 曾被假设为 RWKU，但 abs 页核验为 “Calibrating the Confidence of Large Language Models by Eliciting Fidelity”（EMNLP 2024），与 RWKU 无关；RWKU 正确 ID 为 `2406.10890`。另有若干常见的 2023 老 ID 与本题无关，均未入 spec。
- **待核验（未写入 spec）**：
  - IoT/ISO 生态：ISO/IEC 42006（https://www.iso.org/standard/42006 被 403 拦截，无法确认 2025 版题名/年份）、Singapore Model AI Governance Framework for Generative AI（页面 202 无内容）、China AI Safety Governance Framework（检索到的 CAC 链接 404）。
  - 系统卡/披露：GPT-4o System Card（2410.21276）、OpenAI o1 System Card（2412.16720）仅检索命中，未做 abs 页核验；建议后续核验后补 `defense.cards`。
  - 2026 视频/时序越狱与跨模态攻击（如 SceneJail、TempJail、ScopeGuard、Multi-Clip Video 等）仅 arXiv 搜索页命中，未逐条 abs 核验；建议专列 `ev.safe.multimodal.eval` 增补批次。
  - Anthropic “Circuit Tracing: Revealing Computational Graphs in Language Models”（Transformer Circuits 2025）与 “On the Biology of a Large Language Model”（2025）为技术报告/博客形态，官网未在本次逐条读取核验；作为 `mech.circuits` 待补来源。
  - DeepMind/OpenAI 部分框架更新页面（OpenAI Preparedness 重定向到通用 safety 页）无法精确锁定版本年份；spec 中选用可独立核验的 `anthropic-rsp-2026`、`deepmind-fsf-2025` 与 NIST/EU/Seoul 官方页面；OpenAI Preparedness 具体 URL 与版本待核验。
  - `ev.safe.capability.eval` 中的“第三方评估审计”具体标准/认证文件尚未有独立核验来源；当前以 `nist-caissi-2026`、`frontier-safety-frameworks-eval-2025` 与 `intl-ai-safety-report-2025` 支撑，待补 ISO 42006/CAISSI 具体评估规范。
- **待补 2024+ 方向（本轮未找到高置信度一手来源，不编造）**：2024+ 偏见基准（`harm.bias`）、2024+ 注意力/显著性方法重评（`interp.attention/saliency`）、Tuned Lens 2024+ 直接后续（`mech.lens`）、reward hacking 2024+ 专项综述（`alignment.goodhart`）、preference aggregation/social choice 2024+ 实证（`alignment.value`）、IDA 大规模实证（`science.ida`）。

---

## 来源核验表

以下 55 条为本轮新来源（47 条 arXiv + 8 条官方文档/报告），全部已核验；arXiv 均以 abs 页 citation meta 核验标题/作者/首版日期，venue 仅在 comments/journal_ref 明确时写入，否则按 `arXiv preprint`；文档以官方页面标题/日期核对（2026-12-25）。

| id | arXiv / URL | 年份 | 核验方式 | 证据类型 |
|---|---|---|---|---|
| `ai-control-2024` | 2312.06942 | 2024（arXiv 2023） | arXiv abs（comments: ICML version） | 同行评议（ICML 2024） |
| `ctrl-z-2025` | 2504.10374 | 2025 | arXiv abs | 预印本 |
| `shade-arena-2025` | 2506.15740 | 2025 | arXiv abs | 预印本/基准 |
| `monitoring-reasoning-models-2025` | 2503.11926 | 2025 | arXiv abs | 预印本 |
| `cot-monitorability-2025` | 2510.23966 | 2025 | arXiv abs | 预印本 |
| `adaptive-monitor-attacks-2025` | 2510.09462 | 2025 | arXiv abs | 预印本 |
| `control-safety-case-2025` | 2501.17315 | 2025 | arXiv abs | 预印本 |
| `dangerous-capabilities-2024` | 2403.13793 | 2024 | arXiv abs | 预印本 |
| `sabotage-evals-2024` | 2410.21514 | 2024 | arXiv abs | 预印本 |
| `scheming-in-context-2024` | 2412.04984 | 2024 | arXiv abs | 预印本 |
| `anti-scheming-training-2025` | 2509.15541 | 2025 | arXiv abs | 预印本 |
| `covert-sandbagging-2025` | 2508.00943 | 2025 | arXiv abs（comments: IJCNLP-AACL 2025） | 同行评议 |
| `figstep-2024` | 2311.05608 | 2024（arXiv 2023） | arXiv abs（comments: AAAI 2025 Oral） | 同行评议（AAAI 2025） |
| `shieldgemma-2024` | 2407.21772 | 2024 | arXiv abs | 预印本 |
| `llama-guard-3-vision-2024` | 2411.10414 | 2024 | arXiv abs | 预印本 |
| `audio-jailbreak-2025` | 2505.15406 | 2025 | arXiv abs | 预印本/基准 |
| `uniguard-2025` | 2411.01703 | 2024 | arXiv abs | 预印本 |
| `auditing-hidden-objectives-2025` | 2503.10965 | 2025 | arXiv abs | 预印本 |
| `saebench-2025` | 2503.09532 | 2025 | arXiv abs（comments: ICML 2025） | 同行评议（ICML 2025） |
| `sparse-feature-circuits-2025` | 2403.19647 | 2025（arXiv 2024） | arXiv abs（journal_ref: ICLR 2025） | 同行评议（ICLR 2025） |
| `gemma-scope-2024` | 2408.05147 | 2024 | arXiv abs | 预印本 |
| `transcoders-2024` | 2406.11944 | 2024 | arXiv abs（comments: NeurIPS 2024） | 同行评议（NeurIPS 2024） |
| `auto-interp-2024` | 2410.13928 | 2024 | arXiv abs | 预印本 |
| `axbench-2025` | 2501.17148 | 2025 | arXiv abs | 预印本/基准 |
| `crosscoder-chat-tuning-2025` | 2504.02922 | 2025 | arXiv abs（comments: NeurIPS 2025） | 同行评议（NeurIPS 2025） |
| `deception-probes-2026` | 2612.36358 | 2026 | arXiv abs | 预印本 |
| `autodan-2024` | 2310.04451 | 2024（arXiv 2023） | arXiv abs（comments: ICLR 2024） | 同行评议（ICLR 2024） |
| `best-of-n-2024` | 2412.03556 | 2024 | arXiv abs | 预印本 |
| `crescendo-2025` | 2404.01833 | 2025（arXiv 2024） | arXiv abs（comments: USENIX Security 2025） | 同行评议（USENIX 2025） |
| `circuit-breakers-2024` | 2406.04313 | 2024 | arXiv abs | 预印本 |
| `latent-adversarial-training-2025` | 2407.15549 | 2024（2025 更新） | arXiv abs | 预印本 |
| `attacker-moves-second-2025` | 2510.09023 | 2025 | arXiv abs | 预印本 |
| `agent-safetybench-2024` | 2412.14470 | 2024 | arXiv abs | 预印本/基准 |
| `agentpoison-2024` | 2407.12784 | 2024 | arXiv abs | 预印本 |
| `os-harm-2025` | 2506.14866 | 2025 | arXiv abs（comments: NeurIPS 2025 D&B Spotlight） | 同行评议（NeurIPS 2025） |
| `cua-threat-survey-2026` | 2505.10924 | 2026（arXiv 2025） | arXiv abs（comments: ACL 2026） | 同行评议/综述 |
| `mcp-exposed-2026` | 2608.00150 | 2026 | arXiv abs | 预印本 |
| `wmdp-2024` | 2403.03218 | 2024 | arXiv abs | 预印本/基准 |
| `muse-2024` | 2407.06460 | 2024 | arXiv abs | 预印本/基准 |
| `rwku-2024` | 2406.10890 | 2024 | arXiv abs | 预印本/基准 |
| `pii-scope-2024` | 2410.06704 | 2024 | arXiv abs | 预印本 |
| `lmo-dp-2024` | 2405.18776 | 2024 | arXiv abs | 预印本 |
| `emergent-misalignment-2025` | 2502.17424 | 2025 | arXiv abs（comments: ICML 2025 earlier revision） | 同行评议（ICML 2025） |
| `scalable-oversight-weak-judges-2024` | 2407.04622 | 2024 | arXiv abs | 预印本 |
| `prover-verifier-2024` | 2407.13692 | 2024 | arXiv abs | 预印本 |
| `debate-persuasion-2024` | 2402.06782 | 2024 | arXiv abs | 预印本 |
| `frontier-safety-frameworks-eval-2025` | 2512.01166 | 2025 | arXiv abs | 预印本 |
| `eu-gpai-code-2025` | https://digital-strategy.ec.europa.eu/en/policies/contents-code-gpai | 2025 | 官方页面标题/URL（200） | 标准/政策文件 |
| `seoul-frontier-commitments-2024` | https://www.gov.uk/government/publications/frontier-ai-safety-commitments-ai-seoul-summit-2024 | 2024 | 官方页面标题/URL（200） | 标准/政策承诺 |
| `nist-ai-800-1-2025` | https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.800-1.ipd.pdf | 2025 | PDF 元数据/题名（200） | 官方报告（草案） |
| `nist-caissi-2026` | https://www.nist.gov/caissi | 2026 | 官方页面标题/修改时间（200） | 官方文档 |
| `anthropic-rsp-2026` | https://www.anthropic.com/responsible-scaling-policy | 2026 | 官方页面标题/Last updated（200） | 标准/政策 |
| `deepmind-fsf-2025` | https://deepmind.google/blog/strengthening-our-frontier-safety-framework/ | 2025 | 官方页面标题/发布时间（200） | 机构报告 |
| `mitre-atlas-2026` | https://atlas.mitre.org/ | 2026 | 官方站点标题（200，持续更新） | 安全知识库/标准 |
| `intl-ai-safety-report-2025` | https://internationalaisafetyreport.org/（arXiv:2501.17805） | 2025 | 官方站点 + arXiv abs（2501.17805） | 国际报告 |

### 新来源使用检查

- 55 个 id 均已在「新主题」「新增单元」「既有单元增补」或「六维 frontier」中被引用/建议绑定。
- 其中 `ai-control-2024`、`ctrl-z-2025`、`shade-arena-2025`、`monitoring-reasoning-models-2025`、`cot-monitorability-2025`、`adaptive-monitor-attacks-2025`、`control-safety-case-2025` 支撑 `ev.safe.control`；`dangerous-capabilities-2024`、`sabotage-evals-2024`、`scheming-in-context-2024`、`anti-scheming-training-2025`、`covert-sandbagging-2025` 支撑 `ev.safe.capability`；`figstep-2024`、`shieldgemma-2024`、`llama-guard-3-vision-2024`、`audio-jailbreak-2025`、`uniguard-2025` 支撑 `ev.safe.multimodal`；其余按上表对应单元。
- 本轮未修改 `src/data/knowledge/domains/eval.json`、`sources.json`、脚本或路径；请维护者按 `output/authoring/eval-sources-safe.json` 合并新来源后再应用知识树变更。

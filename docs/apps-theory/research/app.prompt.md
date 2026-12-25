# app.prompt 调研笔记（Prompt Engineering 与 Context Engineering）

## 调研方法与日期

- 调研日期：2026-12-25。
- 读取范围：`src/data/knowledge/domains/apps.json` 的 `app.prompt` 分支（7 个主题、28 个知识单元，含 summary/aliases/requires/related/单元 keypoints/sources）；`src/data/knowledge/sources.json` 中绑定到 `app.prompt` 的 80 余条来源及全量 1,227 条来源的标题/年份过滤；`storylines.json` 的 `story.app.prompt`、`paths.json` 中 `llm-app`、`rag-search`、`inference`、`ai-infra`、`agent-app` 路径；`docs/design/11-theory-content-standard.md`。
- 检索工具：`python3 scripts/arxiv.py search`（标题/摘要字段与日期排序）与 `python3 scripts/arxiv.py ids` 逐条核对 arXiv 编号、标题与提交月份；`curl`/WebFetch 直接访问 Anthropic、OpenAI、Manus、Chroma、LangChain 等官方页面核对标题与可达性。受本机网络与搜索通道限制，通用网页搜索（Google/Bing）不稳定，因此本笔记的论文证据以 arXiv API 返回为主，官方文档以直接访问结果为准。
- 证据标记：**已核对** = arXiv API / 官方页面返回与标题一致；**检索命中** = 仅搜索结果出现、未逐条 ids 核对；**待核验** = 仅二手线索。

---

## 现有覆盖评估

### 总体判断

现有 `app.prompt` 以「提示基础 → 推理提示 → 上下文工程 → 结构化输出 → 自动优化 → 注入防御 → 工作流」组织，覆盖了 2020–2024 年提示工程的主干，来源以 CoT/ToT/Self-Refine/DSPy/TextGrad/Prompt Report 等一手论文与 Anthropic/OpenAI 官方文档为主，单元摘要与 keypoints 总体准确。主要缺口与问题：

1. **知识基线停在 2023–2024 年**：推理模型（DeepSeek-R1/o1 类）内化长思考后提示 CoT 的角色变化、思维链忠实性、上下文腐蚀（Context Rot）、GEPA 反思式进化、ACON 上下文压缩、XGrammar 结构化解码、CaMeL 设计级提示注入防御、MCP/协议层注入威胁等在现有单元与 keypoints 中缺席或只有一句话。
2. **上下文工程缺少「长上下文利用率」证据**：现有 `context` 只有 Lost in the Middle 与压缩；没有 RULER、NoLiMa、Long-Context Survey、Context Rot 等 2024–2025 的系统评估，也没有把「窗口预算」「有效利用率」「压缩失真」分开讲。
3. **推理提示与推理模型边界未说明**：`reasoning` 4 个单元全部基于 2022–2023 的 CoT/SC/ToT/Self-Refine，未区分「提示式推理」与「RL 内化推理」，也未写明无外部反馈时自我修正的局限（Huang et al., ICLR 2024）。
4. **提示优化缺少 2025 年方法**：已有 APE/OPRO、DSPy/MIPROv2、TextGrad，但缺少 GEPA（2025）这类「用自然语言反思执行轨迹 + Pareto 候选前沿」的方法；已有 `gradient` 只有 1 条来源。
5. **注入防御缺少设计级与协议层视角**：现有 `injection` 的 direct/indirect/isolation/monitoring 结构好用，但 keypoints 停留在 2023–2024 的 StruQ/AgentDojo；2025 年 CaMeL 的「设计即防御」、MCP 协议利用与 NIST 防御分类修订值得写进单元。
6. **多模态输入提示空白**：`basics` 只覆盖文本指令、角色、示例与失效模式；图像/PDF/视频输入的分辨率 token 预算、交错顺序、定位坐标、隐式 OCR 局限未成单元。该知识点不属于 `core.mm`（模型架构/训练），也不属于 `app.rag.multimodal`（文档检索管线），是提示工程自身的缺口。

### 各主题覆盖度

| 主题 | 覆盖度 | 已有强项 | 主要缺口 / 问题 |
|---|---|---|---|
| `app.prompt.basics` | 高 | 指令四要素、系统/用户分层、few-shot 示例选择、失效模式 | 无多模态输入提示；示例来源偏 2020–2022；元提示与验收标准可加强 |
| `app.prompt.reasoning` | 中高 | CoT、零样本触发、Self-Ask、Least-to-Most、SC、ToT、Self-Refine、Reflexion | 未区分推理模型与提示 CoT；无忠实性/监控性证据；反思缺少「无外评不可靠」的反例；全部单元缺 2024+ 来源 |
| `app.prompt.context` | 中 | 窗口预算、Lost in the Middle、LLMLingua、RAG vs 长上下文 | 无 RULER/NoLiMa/Context Rot；压缩单元无 2024+ 来源；未说明「长上下文不是免费替代」；与 Agent 上下文治理边界需写清 |
| `app.prompt.structured` | 中高 | JSON Schema、受限解码、函数调用、校验重试 | 受限解码缺 XGrammar 等 2024+ 工程证据；工具单元未讨论工具协议与权限边界（MCP 归 `agt.harness.protocols`） |
| `app.prompt.optimization` | 中高 | APE/OPRO、DSPy/MIPROv2、TextGrad、评测闭环 | 缺 GEPA 与 PromptWizard/EvoPrompt 类方法；`gradient` 只有 1 条来源；过拟合与留出集讨论不足 |
| `app.prompt.injection` | 中高 | 直接/间接注入、StruQ 隔离、AgentDojo 基准 | 缺 CaMeL 设计级隔离；缺协议层/MCP 注入；缺 NIST 分类与防御系统性综述；`direct` 单元缺 2024+ 来源 |
| `app.prompt.workflow` | 高 | 提示链、路由、重试与回退、Human-in-the-loop | 路线与工具编排偏框架文档；可补 `anthropic-tools` 工具设计、幂等与审批审计细节 |

---

## 缺口分析与新增/更新建议

### 总览

| 建议 | 优先级 | 类型 | 理由 |
|---|---|---|---|
| 新增单元 `app.prompt.basics.multimodal`（多模态输入的提示与约束） | P0 | 新单元 | 2024–2026 应用广泛使用图像/PDF/视频输入；分辨率与 token 预算、定位、OCR 幻觉是独立知识单元 |
| 新增单元 `app.prompt.optimization.gepa`（反思式提示进化与 GEPA） | P0 | 新单元 | GEPA 以自然语言反思解决 RL/提示优化痛点，2025 年代表性方法，现有 4 单元未覆盖 |
| `app.prompt.reasoning` 4 单元补 2024+ 来源与边界 | P0 | 现有主题增补 | 推理模型改变提示分工；CoT 忠实性与自我修正局限需纳入；现无任何单元有 2024+ 来源 |
| `app.prompt.context` 补长上下文证据与压缩前沿 | P0 | 现有主题增补 | RULER/NoLiMa/Context Rot/ACON 是 2024–2025 关键结果 |
| `app.prompt.structured` 补 XGrammar 与工具清单 | P1 | 现有主题增补 | 受限解码工程化与工具定义质量影响显著；保持 MCP 归属 `agt.harness.protocols` |
| `app.prompt.injection` 补 CaMeL、协议威胁与分类 | P1 | 现有主题增补 | 设计级防御与系统级威胁是 2025 主流讨论 |
| 更新 storylines 与 frontier | P1 | 六维 | 让演进主线覆盖推理模型、上下文腐蚀、GEPA、CaMeL |

### 新增单元 1：`app.prompt.basics.multimodal`（多模态输入的提示与约束）

- 建议 id：`app.prompt.basics.multimodal`
- 建议标题：多模态输入的提示与约束
- 建议 summary：图像、文档页面、音频与视频以视觉/音频 token 进入上下文；分辨率与分块、指代顺序、结构化定位输出与隐式 OCR 局限共同决定模型能否可靠读取证据。
- 建议 keypoints：
  1. 图像经缩放/分块转为视觉 token，分辨率档位同时改变成本、延迟与小字识别上限；
  2. 用明确的图号、区域与任务顺序组织多图比较或文档问答，避免模糊指代与无关画面干扰；
  3. 定位与计数任务应要求结构化坐标并尽量用工具校验，模型复述图像文字可能出现 OCR 错字与视觉幻觉；
  4. 视频与音频提示需时间戳、采样帧与转写对齐，长媒体先检索/切片再进入上下文。
- 建议 sources：`anthropic-vision-docs`、`openai-vision-docs`、`gemini15-2024`、`qwen2vl-2024`。
- 归属边界：VLM 架构、训练与视觉编码器在 `core.mm`；文档版面解析与视觉检索在 `app.rag.multimodal`；本单元只讲输入构造与约束设计。

### 新增单元 2：`app.prompt.optimization.gepa`（反思式提示进化与 GEPA）

- 建议 id：`app.prompt.optimization.gepa`
- 建议标题：反思式提示进化与 GEPA
- 建议 summary：GEPA 用自然语言反思执行轨迹与多目标反馈来进化提示或程序，维护 Pareto 候选前沿；它把优化从标量搜索推进到可解释文本批评，但依赖可靠反馈并需要防过拟合。
- 建议 keypoints：
  1. GEPA 读取轨迹、失败原因与多目标反馈，生成自然语言修改并保留多个 Pareto 候选；
  2. 论文报告以显著更少的 rollout 在多项任务上优于 GRPO 等 RL 微调（预印本结果，需独立复现）；
  3. 反思信号取决于评测器/奖励质量，噪声或单一指标会被放大并导致提示过拟合；
  4. 适合提示与程序级迭代；需独立留出集、预算上限、版本管理与回归门禁。
- 建议 sources：`gepa-2025`、`dspy-mipro-2024`、`textgrad-2024`、`prompt-report-2024`。
- 归属边界：搜索式优化（APE/OPRO/PromptWizard）归 `optimization.search`；文本梯度归 `optimization.gradient`；GEPA 讲反思式进化与 Pareto 选择。

### 既有单元增补要点（摘要/要点/来源）

- `app.prompt.reasoning.cot`：补「RL 内化推理（DeepSeek-R1）后显式 CoT 提示的边际收益变化」与「思维链可能不忠实反映内部计算（Anthropic 2025）」；来源补 `deepseek-r1-2025`、`cot-faithfulness-2025`、`s1-2025`、`prompt-report-2024`。
- `app.prompt.reasoning.decompose`：补「分解子问题需要可验证或工具/检索闭环，否则误差沿链放大」；来源补 `prompt-report-2024`。
- `app.prompt.reasoning.search`：补「并行采样与测试时预算控制（s1 的 budget forcing）用更多推理计算换准确率，边际收益递减」；来源补 `s1-2025`、`prompt-report-2024`。
- `app.prompt.reasoning.reflection`：补「无外部反馈时自我纠正可能无效甚至变差（Huang et al., ICLR 2024），需要测试、检索、验证器或人工反馈锚定」；来源补 `self-correct-limits-2023`、`prompt-report-2024`、`agent-as-judge`。
- `app.prompt.context.window`：补「窗口上限不等于有效利用率；长上下文的检索/推理性能随长度与干扰下降」；来源补 `ruler-2024`、`nolima-2025`、`longcontext-survey-2025`。
- `app.prompt.context.position`：补「RULER/NoLiMa 表明位置偏置在真实任务上更复杂，模型可能依赖字面匹配而非理解」；来源补 `ruler-2024`、`nolima-2025`、`chroma-context-rot`。
- `app.prompt.context.compression`：补「压缩与摘要会造成不可逆细节损失；ACON 等方法通过反馈优化压缩策略，仍需任务校准」；来源补 `acon-2025`、`chroma-context-rot`、`anthropic-context`。
- `app.prompt.context.rag-vs-long`：补「2025 长上下文综述与 RAG/长上下文对照研究：两者在成本、延迟、可更新性与位置效应上互补」；来源补 `longcontext-survey-2025`、`rag-longcontext-2024`、`in-defense-rag-2024`。
- `app.prompt.structured.decoding`：补「XGrammar 等语法引擎通过预计算 token 掩码与持久化栈降低约束开销，但只保语法不保语义」；来源补 `xgrammar-2024`。
- `app.prompt.structured.tools`：补「工具描述与参数模式是模型决策的一部分；MCP 等协议把发现/调用/权限标准化（协议架构归 `agt.harness.protocols`）」；来源补 `anthropic-tools`、`mcp-security-survey-2025`。
- `app.prompt.optimization.search`：补「进化与反思式候选生成（EvoPrompt/PromptWizard/GEPA）与离散搜索的取舍」；来源补 `promptwizard-2024`、`gepa-2025`。
- `app.prompt.optimization.gradient`：补「文本梯度依赖自然语言批评的质量、预算与回滚；与标量 RL/进化方法各有适用面」；来源补 `gepa-2025`、`textgrad-2024`。
- `app.prompt.optimization.eval`：补「自动优化会过拟合评测集；需独立留出集、成本预算、统计不确定性与回归门禁」；来源补 `gepa-2025`、`dspy-mipro-2024`。
- `app.prompt.injection.direct`：补「直接注入常与越狱、系统提示泄露组合；模型级拒答不可靠，需指令-数据分割与输出约束」；来源补 `prompt-injection-protocol-2025`、`agentdojo-2024`。
- `app.prompt.injection.indirect`：补「检索文档、网页、邮件、工具返回与 MCP 资源均可携带间接注入；2025 综述将威胁扩展到协议通道」；来源补 `prompt-injection-protocol-2025`、`mcp-security-survey-2025`。
- `app.prompt.injection.isolation`：补「CaMeL 用能力控制与信息流隔离实现设计级防御；StruQ 结构化查询把指令与数据分离」；来源补 `camel-2025`、`struq-2024`。
- `app.prompt.injection.monitoring`：补「动态基准（AgentDojo）与分类器监控面对自适应攻击与误报成本；NIST 分类修订强调纵深防御」；来源补 `nist-prompt-injection-taxonomy-2026`、`agentdojo-2024`。
- `app.prompt.workflow.hitl`：补「审批需与权限系统、幂等与审计日志结合；恢复执行依赖持久化检查点」；来源补 `langgraph-interrupts`、`langgraph-persistence`。

---

## 2024–2026 前沿与争议

1. **推理模型 vs 提示式推理**：DeepSeek-R1（2025）展示 RL 可直接激励长 CoT；Anthropic 2025 发现推理模型未必如实说出影响答案的因素（cot-faithfulness-2025）。争议：显式 CoT 提示是否成为遗留技巧、思维链能否作为监控信号。结论：提示式分解/自洽仍在编辑、工具与可验证任务上有用，但应承认模型内化推理与忠实性局限。
2. **测试时算力与预算控制**：s1（2025）用简单预算强制在少量样本上激发长推理与自我验证；与并行采样、树搜索形成路线分歧。开放问题：如何在服务成本与准确率间分配预算，何时多采样不划算。
3. **长上下文利用与上下文腐蚀**：RULER（2024）、NoLiMa（2025）、Chroma Context Rot（2025）报告随长度与干扰增加性能下降，且字面匹配可高估模型能力；Long-Context Survey（2025）综述长上下文训练、外推与效率。争议：有效上下文长度取决于任务、模型与提示设计，不能用一个标称窗口数概括。
4. **上下文压缩**：LLMLingua（2023）→ ACON（2025）从 token 剪枝走向以反馈优化压缩策略；压缩可能损伤忠实性、数字与引用，需要按任务评估。
5. **提示优化**：APE/OPRO → DSPy/MIPROv2 → TextGrad → GEPA（2025）。GEPA 报告较少 rollout 超过 GRPO，但为预印本、评测依赖具体任务；争议：可复现性、对评测器的过拟合、与 RL 微调成本的成本公平比较。
6. **结构化输出与约束解码**：Outlines（2023）→ XGrammar（2024）以持久化栈和预计算掩码降低开销；开放问题：语法约束下的语义质量、工具调用参数与长结构化输出的截断/错误恢复。
7. **提示注入的系统化防御**：StruQ（2024）、AgentDojo（2024）→ CaMeL（2025，设计级能力控制）→ 2025/2026 综述把威胁扩展到 MCP 等协议层。争议：没有完备防御；能力隔离牺牲可用性/延迟，分类器监控易被自适应攻击绕过；需要纵深防御与最小权限。
8. **推理提示的自我修正反例**：Huang et al.（ICLR 2024）发现无外部反馈时自纠可能降低推理正确率；这与 Self-Refine/Reflexion 在代码/写作上的正结果并存，边界在「有无可验证反馈」。
9. **多模态输入**：GPT-4V 时代提示技巧逐渐被官方 API 规范（分辨率档位、图像 token 计费、坐标输出）与 VLM 原生能力替代；争议：VLM 的 OCR/视觉定位可靠性有限，复杂文档应交给版面解析/视觉检索管线（`app.rag.multimodal`）。

## 来源核验记录

- 已核对（arXiv API + 标题）：`gepa-2025`（2507.19457）、`acon-2025`（2510.00615）、`xgrammar-2024`（2411.15100）、`promptwizard-2024`（2405.18369）、`ruler-2024`（2404.06654）、`nolima-2025`（2502.05167）、`longcontext-survey-2025`（2503.17407）、`s1-2025`（2501.19393）、`cot-faithfulness-2025`（2505.05410）、`deepseek-r1-2025`（2501.12948，已有）、`self-correct-limits-2023`（2310.01798，已有）、`camel-2025`（2503.18813，已有）、`struq-2024`（2402.06363，已有）、`agentdojo-2024`（2406.13352，已有）、`mcp-security-survey-2025`（2503.23278，新增）、`prompt-injection-protocol-2025`（2506.23260，新增）、`nist-prompt-injection-taxonomy-2026`（2601.22240，新增）。
- 已访问官方页面：Anthropic Effective Context Engineering、Anthropic Writing Effective Tools for Agents、Manus Context Engineering、Chroma Context Rot、OpenAI Structured Outputs/Function Calling/Streaming、Anthropic Tool Use/Structured Outputs/Prompt Caching、LangGraph Docs，以及新增的 Anthropic/OpenAI Vision 文档、OpenTelemetry GenAI 语义约定。
- 未完成自动核验或仅检索命中：未逐条核对的 2026 年预印本会在 sources.json 的 `note` 中标注「预印本」；本笔记不引用未核对的具体数字。`self-correct-limits-2023` 为 ICLR 2024 论文，sources 的年份保留 arXiv 2023（以 `venue`/`note` 记录会议年份），因此不作为 2024+ 唯一来源，单元同时绑定 `prompt-report-2024`。

## 边界与取舍

- **不新建「Context Engineering」主题**：现有 `app.prompt.context` 即承担该主题；Agent 侧压缩/工件/子代理在 `agt.harness.context`，RAG 检索在 `app.rag`，推理侧 KV/前缀缓存在 `sys.inf.kv`，本主题只讲输入上下文设计。
- **不新建「MCP」主题**：`agt.harness.protocols` 已拥有 MCP 架构、安全与 A2A；`app.prompt.structured.tools` 只在工具调用与提示设计视角交叉引用。
- **不新建「Prompt Evaluation」主题**：`app.prompt.optimization.eval` 与 `app.product.eval` 分别覆盖优化闭环与产品门禁；统计显著性归 `ev.eval.stats`。
- **不把多模态提示并入 `app.rag.multimodal`**：后者面向文档解析、视觉检索与多模态 RAG 管线；本领域在 `basics.multimodal` 只讲输入构造。
- **新增 2 个单元后**：`app.prompt` 为 7 主题 / 30 单元（28 + 2），仍不超过每主题 5 单元上限；`basics`、`optimization` 各为 5 单元。

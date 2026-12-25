# 「评估、安全与研究」领域建设最终报告

- 日期：2026-12-25
- 范围：`eval` 领域（3 个方向：`ev.eval` 模型与 Agent 评估、`ev.safe` AI 安全/对齐与可解释性、`ev.res` 科学研究方法与实验理论）
- 结论：**完成并通过四级验收**；真实残余缺口见第 5 节。

## 1. 建设成果

| 层级 | 建设前 | 建设后 |
| --- | --- | --- |
| 方向 | 3 | 3 |
| 主题 | 28 | **34**（新增 6） |
| 知识单元 | 119 | **155**（新增 36） |
| 页面 | 4 | **193**（领域 1 + 方向 3 + 主题 34 + 单元 155） |
| Keypoints | — | 4,597（领域内） |
| 来源 | 1,369 | **1,521**（调研合并新增 150，去重跳过 3；复核补充 2 条 2026 官方来源） |

- **新增主题 6 个**：`ev.eval.context`（长上下文 4 单元）、`ev.safe.control`（AI 控制 5 单元）、`ev.safe.capability`（危险能力与评估感知 4 单元）、`ev.safe.multimodal`（多模态安全 4 单元）、`ev.res.automation`（科研自动化 5 单元）、`ev.res.integrity`（元科学与科研诚信 4 单元）。
- **新增既有主题单元 10 个**：`ev.eval.judge.reward`、`ev.eval.stats.adaptive`、`ev.eval.theory.repro`、`ev.safe.interp.steering`、`ev.safe.agent.mcp`、`ev.safe.alignment.misgeneralization`、`ev.res.experiment.causal`、`ev.res.stats.variance`、`ev.res.repro.audit`、`ev.res.scaling.forecast`。
- **既有单元系统补强**：119 条单元更新（摘要、keypoints、来源、关联），新增 2024–2026 前沿来源并修正误绑/过时表述。
- **正文规模**：领域内正文约 2.69M 非空白字符；单元 min 10,790 / median 14,751 / p90 21,385 / max 31,089 非空白字符；全部含 9 类章节主题、≥5 公式、≥2 表格、≥1 伪代码、≥2 站内链接、≥2 来源链接（含 2024+）、手算示例、边界与反例、前沿与自测、覆盖检查。

## 2. 六个维度贯通

1. **Knowledge Tree**：3 方向 → 34 主题 → 155 单元 → 4,597 keypoints；主题/单元页面自动展开，无缺页/悬空引用。
2. **Technology Evolution**：`storylines.json` 3 条九阶段主线补齐新主题节点、来源与并行线程；`ev.eval` 新增“长上下文测量与元评估的分化”，`ev.safe` 新增“模型可信 vs 协议安全”“文本对齐 vs 多模态安全”“能力评估 vs 评估感知与沙袋”，`ev.res` 新增“自动化科研吞吐 vs 独立验证”“测量效度 vs 规模化产出”。
3. **Prerequisite Graph**：主题 `requires` 无环、`related` 跨域链接；`knowledge-report` 0 errors/0 warnings；硬边 415、related 805、跨域 requires 108。
4. **Learning Roadmap**：`paths.json` 17 条路径 100% 覆盖 228 主题；`eval-safety`、`alignment-research`、`researcher`、`agent-harness`、`posttraining` 纳入新主题并重算 prerequisites closure。
5. **Learning Outcomes**：3 方向 + 34 主题均写入能力—可观察标准；与单元“学完应能”与自测对应。
6. **Research Frontier**：3 方向 + 34 主题 `frontier` 均含年份、证据类型、摘要、开放问题与存在的来源 ID，且每条至少 1 条 2024+ 来源。

## 3. 重要研究与纠错

### 3.1 调研新增

- 三方向调研笔记：`docs/eval-theory/research/ev.{eval,safe,res}.md`；新来源规格 48/55/50 条（合并新增 150，跳过 3 条重复）。复核补充 `eu-ai-act-digital-omnibus-2026` 与 `owasp-llm-top10-2026`。
- 重要新方向：长上下文有效长度/位置效应/成本测量；AI 控制协议（监控、重采样、审计、CoT 可监控性、破坏评估）；危险能力/评估感知/sandbagging/第三方评估；多模态视觉与音频越狱及护栏；自动化科研代理基准与端到端发现；数据泄漏、可疑研究实践、论文工厂、引用幻觉与同行评审危机。
- 来源核验：1,521 条来源，2024+ 861 条（2024=323、2025=344、2026=194）；所有新来源注 `verified: 2026-12-25` 并标注预印本/同行评议/会议/期刊/技术报告/官方文档。

### 3.2 复核纠正的关键错误（详见 `qa-log.md` 第 4 节）

- 公式/数值：配对差 CI、交互项 SE、条件概率口径、3PL 信息量、最优运行分配、DiD 标准误、float32 反结合律、effect/事后功效、Wilson/集成区间、KL 安全条件、Fréchet 残余界、DTR 重采样、SAE/转向、PPV、排队积压、AND 规则 PPV、遗忘可行性、τ²/预测区间、`D*/N*` 与 `D_eff≤D`、验证器公式、pass@n、rubric 叶平均、Wilson 端点等。
- 事实/口径：Chollet 2019 已提出 400 公开 + 200 私有 ARC 评估集；Leaderboard Illusion 开源模型合计 29.7% 与提供方关系；SAFE F1@K 的 K 超参数召回（无需参考事实集）；ICC(2,k) 绝对一致 vs ICC(3,1) 一致性、IRT 项目特征曲线 ICC 与组内相关 ICC 区分；AutoDAN 适应度与遗传搜索；MOF 等级顺序；污染分类（Palavalli 预训练数据集级/实例级）；EU AI Act Regulation (EU) 2026/1744 时间表与新增条款；OWASP 2026 版本；LMO-DP 机制；MLE-bench ICLR 2025 Oral；DCLM NeurIPS 2024 D&B 等。
- 来源元数据：修正 25+ 条 venue/note（HELM、BIG-bench、GPQA、LiveCodeBench、FaithBench、Leaderboard Illusion、contamination-2023、Fairness-IRT、7 条 scaling 来源、PAIR、Best-of-N、AgentPoison、Poison-Web、Audio Jailbreak、UniGuard、DCLM、MLE-bench、rlaif-2023、emergent-misalignment、LMO-DP、ICMJE 等）。
- 链接与渲染：修复 4 处 `(source=...)`/`(source/...)` 坏链、1 处 `topic:`→`unit:`、1 处 `branch:core` 非法分支链接、1 处元评估链接标签、1 处公式/段落误重复；统一 15 个文件 127 行显示公式为块级 `$$`；修复 shingle 重叠 3 组，最终 audit 0 警告/0 重复。

## 4. 质量验收证据

四级验收记录全文见 `docs/eval-theory/qa-log.md`；独立复核报告 12 份见 `docs/eval-theory/reviews/`；覆盖矩阵见 `docs/eval-theory/coverage.md`；机器报告：`output/eval-theory-report.json`、`output/eval-audit.json`、`output/knowledge-report.json`。

| 验收项 | 最终结果 |
| --- | --- |
| 独立复核报告 | 12 份（按 3 方向分组，覆盖 34 主题 / 155 单元）；修复前计 33 blocker、62 major 及 80+ minor/nit，全部逐条修复并复验 |
| 结构/覆盖严格门禁 `theory-report --domain eval --strict` | exit 0；193/193 页，34/34 主题，155/155 单元，issues 0；总字符 2,690,627 |
| 内容审计 `eval-audit --write` | issues 0，warnings 0，duplicates 0；单元长度 min 10,790 / median 14,751 / max 31,089 |
| 34 主题逐项 `check-eval-topic` | 34/34 `count: 0` |
| 知识数据 `knowledge-report` | 0 errors / 0 warnings；sources 1,521；covered 228/228（100%）；reachableWithPrereqs 212 |
| 类型/内容检查 `npm run check` | 0 errors / 0 warnings / 15 hints |
| 生产构建 `npm run build` | 成功；1,348 HTML 页；Pagefind 索引成功 |
| 测试 `npm test` | 21/21 通过（`catalog`、知识图谱、搜索、handbook、legacy、practice 等；catalog 需将 Node 堆上限由 8 GB 调至 16 GB 并记录） |
| 浏览器/无障碍/窄屏 `npm run test:browser` | passed |
| 渲染扫描 `scan-eval-render.mjs` | 193 页，bad 0，katexBad 0，rawDollarBad 0，rawTexBad 0，h1Bad 0 |
| 设计同步 `npm run docs:sync` / 任务 `sync-theory-tasks` | 通过；34 主题、155 单元、155 done |

## 5. 真实剩余缺口

1. **预印本与时效**：2025–2026 来源中预印本/技术报告占比较高，后续同行评议与复现可能改变部分结论；正文已标注证据类型并条件化表述，需持续跟踪。
2. **个别子主题一手证据缺口**：跨文化价值聚合实验、音频专用护栏/视频时序攻击定量证据、IDA 大规模实证、涌现能力 2024+ 直接复现、LLM 用户研究伦理专门指引等；相关单元已显式标注缺口而非编造来源。
3. **法规/标准核验层级**：EU AI Act 及 2026/1744 依据官方公报与官方页面整理；ISO/IEC 42001 等标准正文未自动获取，依据公开标准信息；不构成法律意见。
4. **来源元数据口径**：部分来源 `year` 为 arXiv 首版年而 `venue` 为会议/期刊年（如 reforms-2024、multiverse-analysis-2024、helm-2022、power-hungry 等）；正文双标并另引 2024+ 来源满足审计，但字段统一仍是后续数据治理项。
5. **工具链边界**：`eval-audit` 对坏链语法和公式块级解析存在盲区（本轮由复核与构建后扫描补足）；`check-eval-topic` 不检查全部链接语法，后续可将链接语法与块级 `$$` 检查纳入常规门禁；catalog 测试依赖 16 GB 堆，低内存 CI 需拆分或流式化测试。
6. **复核性质**：方向级复核为未参与写作的独立子 Agent 完成，含逐项手算复算与来源元数据核对，但不是外部人类同行评议；部分论文数字依据摘要/公开元数据而非全文重统计。
7. **篇幅与深度**：部分单元/主题页高于 `content-brief` 的软目标（但满足硬下限且无跨单元复制），后续如需统一版式可做不损内容的精简。

# `apps` 领域四级验收与质量记录

- 验收日期：2026-12-25
- 验收范围：`src/content/handbook/apps.md`、`apps/{prompt,rag,product}.md`、26 个主题页、110 个单元页；对应 `src/data/knowledge/domains/apps.json`、`storylines.json`、`paths.json`、`sources.json`
- 验收方法：自动化门禁 + 逐主题写作自检 + 方向级独立审读 + 主 Agent 定向复核 + 全站构建/测试/渲染扫描/浏览器测试
- 原则：页面数量、目录数量、字数、自动检查通过或构建成功只作为**必要证据**，不替代对学术准确性、推导、教学深度、边界与覆盖的人工判断。

## 1. 验收结论

**通过（Pass with recorded residual gaps）**。

`apps` 领域 3 个方向 / 26 个主题 / 110 个知识单元共 140 个页面已全部落盘，知识树、技术演进、先修图、学习路线、学习成果、研究前沿六个维度与 26 个主题的 `status: published` 同步完成。四级验收中：
- 单元级：110/110 通过结构/深度门禁，8 个方向的逐单元复核（14 份独立复核报告，覆盖全部 26 个主题）发现的 blocker 与 major 均逐项修复并回验，minor 择要修复，未修复项列入 §7 真实剩余缺口。
- 模块/主题级：26/26 主题页覆盖模块问题、学习目标、四单元分工、主线、学习路线、成果、前沿与导航，且 `check-apps-topic` 0 problems。
- 方向级：3/3 方向页与 `storylines.json`/`paths.json` 六维数据齐全，方向导论与 26 个主题、110 个单元互链无误。
- 领域级：领域页 `apps.md` 与 `apps.json` 全站导航、来源与知识校验通过；`theory-report --domain apps --strict`、`apps-audit`、`knowledge-report` 与构建/测试/浏览器/渲染扫描全部通过。

验收结论不意味着所有学术争议已有定论：§7 记录了检索环境限制、部分 2026 来源仅核对摘要/元数据、产品文档快照时效与少量未修的跨域推导重叠等真实限制。

## 2. 四级验收记录

### 2.1 单元级（110/110）

- **内容规模**：110 个单元页非空白字符合计约 1.55M（含主题/方向/领域页全领域 1,666,503 非空白字符、约 791,928 汉字）；单元最短 8,922、中位 11,832、最长 24,285 非空白字符，均达到“≥6,000 非空白 / ≥1,200 汉字”门槛。
- **认知要素**：每个单元均含问题动机/历史、先修与直觉、定义/符号/假设、推导与机制（含伪代码或流程）、至少 1 组手算示例、复杂度/对比表、适用边界/反例/误区（每单元 5–8 条）、2024–2026 前沿、自测/面试题与参考资料；`theory-report` 的 9 主题标题检查全部通过。
- **格式与链接**：公式环境每单元 60+（最低门槛 5）、表格 18+ 行、`text` 伪代码 1 个、内部链接与 `source:` 链接均达到门槛且可解析；无 H1、标题公式、占位文本、表格裸竖线、figcaption Markdown/公式问题。
- **独立复核**：14 份复核报告覆盖所有方向/主题组（Prompt 4 组、RAG 7 组、Product 3 组，见 `docs/apps-theory/reviews/`）。报告逐项列出了 blocker/major/minor；主 Agent 按清单修复后重新运行对应主题门禁与全局审计，关键修复见 §4。

### 2.2 模块/主题级（26/26）

- 26 个主题页均在 `apps.json` 中为 `published`，正文 frontmatter `status: published`、`reviewed: "2026-12-25"`。
- 每个主题页含模块问题、学习目标、知识树/单元分工表、在技术演进主线中的位置、先修/关联/岗位路线、三条学习路线与可观察成果、研究前沿与开放问题、单元阅读顺序与检查方式；并含合法的 Mermaid/SVG 图（`role="img"`、`title`、`desc`，图注纯文本）。
- 主题页长度均 ≥2,500 非空白 / ≥800 汉字；多数在建议区间，部分长主题页（如 `app.rag.eval`、`app.product.eval`）略高于 6,000 字符目标，作为可读性建议保留。
- 26 个主题 `check-apps-topic.mjs` 全部 `count: 0 / problems: []`；`apps-audit` 无未解析内部链接、缺 2024+ 来源、缺证据类型标记、跨单元重复 shingle（duplicates=0）。

### 2.3 方向级（3/3）

- `docs/design/15-apps-theory.md` 的六维数据：`storylines.json` 3 条九阶段主线纳入新增单元与 2024–2026 来源；`paths.json` 岗位路线覆盖全部主题且先修闭包正确；`apps.json` 方向/主题 `outcomes`（52 条以上）、`frontier`（26 条主题前沿 + 方向前沿）与 `keypoints` 已同步；`requires` 无环、`related` 与跨域依赖由 `knowledge-report` 校验。
- 3 个方向页（`src/content/handbook/apps/{prompt,rag,product}.md`）与领域页 `apps.md` 互链全部解析；方向页 long-form 综合与导航、前沿、学习路线、检查方式齐全；复核指出的 2026 来源/会议与“预印本”统括表述已同步修正。
- 复核报告覆盖三方向全部主题：`app.prompt`（4 份）、`app.rag`（7 份）、`app.product`（3 份）。

### 2.4 领域级（1/1）

- `src/content/handbook/apps.md` 与 `apps.json` 的领域/方向/主题/单元层级完整；`theory-report --domain apps --strict` 报告 `expected 140 / present 140 / issues 0`，`statusMismatch 0`。
- `knowledge-report.mjs`：0 errors / 0 warnings；220 topics / 947 units / 1287 sources（跨全部领域），`covered 220`，新增来源均被引用且通过类型/HTTPS/可追溯校验。
- 站点构建后 `scan-apps-render.mjs` 检查 140 个渲染页：`bad=0 / h1Bad=0 / katexBad=0 / rawDollarBad=0 / rawTexBad=0`；浏览器检查通过。

## 3. 自动化门禁记录（最终轮）

以下命令均在最终内容状态下执行（2026-12-25）：

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 领域覆盖/结构 | `node scripts/theory-report.mjs --domain apps --strict` | 140/140 页面、26/26 主题、110/110 单元、issues 0、statusMismatch 0 |
| 覆盖矩阵 | `node scripts/theory-report.mjs --domain apps --strict --write-coverage` | 写入 `docs/apps-theory/coverage.md`，1,666,503 非空白字符，0 问题 |
| 内容审计 | `node scripts/apps-audit.mjs --write` | issues 0、warnings 0、duplicates 0；length min 8,922 / median 11,832 / max 24,285 |
| 逐主题门禁 | `node scripts/check-apps-topic.mjs <topic>`（全部 26 个） | 26/26 `count: 0, problems: []` |
| 知识数据校验 | `node scripts/knowledge-report.mjs` | 0 errors、0 warnings；sources 1,287；covered 220/220 |
| 类型/内容检查 | `npm run check` | 0 errors、0 warnings（15 hints） |
| 生产构建 | `npm run build` | 992 页构建成功，Pagefind 索引完成 |
| 单元/知识测试 | `npm test` | 21/21 通过（含设计文档同步、知识数据、链接/资源/片段解析） |
| 浏览器检查 | `CHROMIUM_PATH=/root/.cache/ms-playwright/chromium-1148/chrome-linux/chrome npm run test:browser` | browser checks passed |
| 渲染扫描 | `node scripts/scan-apps-render.mjs` | pages 140、bad 0、katexBad 0、rawDollarBad 0 |
| 设计文档同步 | `npm run docs:sync` | `docs/design/10-knowledge-system.md` 已更新并通过 `npm test` 的 `--check` |
| 任务清单 | `node scripts/sync-theory-tasks.mjs --domain apps` | topics 26、units 110、doneUnits 110；M4 已置 done |

补充：`node scripts/theory-briefs.py apps` 重新生成 26 份 `docs/apps-theory/briefs/*.md`，与最终 `keypoints`/`sources` 一致。

## 4. 本轮发现并修复的典型问题

独立复核采用“通读正文 + 复算手算 + arXiv/OpenReview/Crossref/官方文档核验 + 结构门禁”的方式，发现了结构门禁无法覆盖的实质问题。以下按类别记录修复（每份报告中的 blocker/major 逐项消项）：

1. **数值与统计口径重算**
   - 多跳重试期望查询数：`m=3` 由 5.25 改为 3.9375，新增 0.1875，每新增查询收益 0.693，并改用绝对联合增益（40.2pp→13.0pp）与最坏 token/延迟论证重试上限。
   - 分层架构 p95 表统一按 `mean+1.645σ` 重算（网关 11.3、检索 215.8、TTFT 481.6 等），p95 之和 7,505.4 ms、高估 159 ms（2.2%），修正原 7,559/213 ms。
   - 语义缓存验证器条件补上 `r_FP(c−ε)` 项，`r_v=0.2` 净节省由 0.063 修正为 0.0748（及保守口径说明），容量例与示例二统一 `h∞=0.2275` 假设（55,620 条/282 MiB/1,295 s）。
   - API 成本 TTL 建议重写：稳定前缀下只要缓存回本，1 小时档期望倍率不高于 5 分钟档；修正表格建议与交叉点解释。
   - 门禁非劣效：CI [-1.54,-0.46]pp 的上界 -0.46 高于 -0.5，改为“下界 -1.54 < -0.5 导致 δ=0.5 非劣效不通过 + 区间整体低于 0 显著退化”；独立样本量由 25,117 改为 24,638/组并说明 8.3×/16.5× 口径。
   - 在线实验 +1pp 周期由“接近两天”改为“3.75 天/接近 4 天”；+3pp 每组 4,126、合计 8,252；金丝雀 20% 行 z 统一为 pooled 3.71 并注明公式。
   - 记忆评估删除耗时补上 240 条索引（480/100=4.8 s，总 47.8 s）；LongMemEval 裁判一致性改为论文“元评估 >97%、各设置 90% 以上”；修正 Beta 累计措辞与 Wilson/Beta 区间口径；rubric 样本量区分“估计半宽”与“差异检测功效”（574 条 vs 独立两组约 2,500/组）。
   - 安全判别概率 `P_correct=Φ(z)` 改为对称阈值 `Φ(z/2)` 并重算 0.988/0.999997/0.841/0.977/0.641。
   - 权限示例二统一 20% 跨租户匹配（120,000 次/天、¥1,102/天）；生命周期阈值处查询时间 421→400 s/天；p95 慢请求分位改为 300 个慢请求中的第 250 个（约 83% 分位）。
   - 其他：ReAct/检索循环乘积覆盖由“上界”改为“非普适上下界”；上下文利用率区分片段级与 RAGChecker 声明级；BM25/DPR/nDCG 等检索算例口径逐项复算；RAGCache/生命周期/路由/缓存公式与单位补齐 `/10^6` 或 `/1000`。

2. **来源证据等级、会议与年份修正**
   - 依据 arXiv 注释、OpenReview、Crossref 与会议官网，批量更新 `sources.json` 与正文：RGB（AAAI 2024）、MultiHop-RAG（COLM 2024）、Search-R1（COLM 2025）、Search-o1/DeepResearcher（EMNLP 2025）、BRIGHT（ICLR 2025 Spotlight）、Fair Evaluators（ACL 2024）、RAGCache（ACM TOCS 2025）、CacheBlend（EuroSys 2025）、vCache（ICLR 2026）、MeanCache（IPDPS 2025）、Auditing Prompt Caching（ICML 2025）、Prompt Cache（MLSys 2024）、RAGBench 与 LoCoMo 新增来源（ACL 2024）、GraphRAG under Fire（IEEE S&P 2026）、Riddle Me This!（CCS 2025，方法名 Interrogation Attack）、Memory Survey（ACM TOIS 2025）、Mem0（ECAI 2025）、A-MEM（NeurIPS 2025）、AWM（ICML 2025）、Prometheus 2（EMNLP 2024）、LLM-as-a-Judge 综述（The Innovation 2026，arXiv 2024）、Model Routing Survey（TMLR 2026）。
   - CacheProbe 标注为 SAGAI '26 研讨会论文（与 IEEE S&P 2026 同址）；仍为预印本的来源保持标注（R1-Searcher、Agentic RAG Survey、FrugalGPT、Error Bars、GraphRAG 原论文等），删除了“上述工作均为预印本”“仍需同行评议”等过时统括句。
   - 同步 `apps.json` 的 frontier `kind`/`summary` 与主题/单元 sources 绑定（新增 `ragbench-2024`、`locomo-2024` 及 eval/memory 主题遗漏引用来源）。

3. **学术归因与边界**
   - GraphRAG under Fire 重写：论文主要研究局部推理与共享关系，既有 RAG 投毒在 GraphRAG 下反而更弱；GragPoison 用关系注入/增强/叙事生成报告最高 98% 成功率、少于 68% 投毒文本；“社区摘要→全局问答放大”明确标为该文未验证的开放假设，A=5 算例改标假设。
   - 企业 RAG 失败分析（预印本）只依据可核验摘要归因为数据安全、准确性、扩展与集成；“数据质量/权限/流程”检查清单明确标为本单元扩展，而非论文原结论。
   - RAGBench 补全 TRACe 四维标签（Utilization/Relevance/Adherence/Completeness）、约 10 万条/5 工业领域与预印本身份，删除“未绑定来源”占位表述。
   - Fair Evaluators 与 LLM-as-a-Judge 综述的偏置整理分工拆清；ReAct/Search-o1 的“RL 工作”误括修正；DPR/REALM hit@k 与 Recall@k 定义统一；RAGCache/REPLUG 机制与训练/数据归属按原文修正。

4. **结构与深度补强**
   - 可观测层补写“质量治理闭环”（任务成功率、引用支持、schema 通过率、用户反馈/裁判、离线-在线回归与 trace/版本关联）；流式单元补“协议状态—界面状态映射表”并标明伪代码为 Anthropic 流示例、OpenAI/Responses 由 Adapter 映射；并行工具调用伪代码改为先校验整轮、单条 assistant 消息 + 统一结果分组；熔断器检查移到调用前并补 half-open 探针语义；生命周期伪代码改为文档级指纹先筛 `Δ_doc` 再解析，版本变化条件补 `κ`。
   - 减少跨单元重复：`production.cost` 将通用提示缓存/TTL/路由推导改为链接 `product.api.cost`/`architecture.routing`，只保留 RAG 特有成本（知识 KV、组合缓存账、按检索深度路由质量—成本账、内存/陈旧/隔离代价）并重写示例二/四/五；`memory.eval` 删除与 `longterm` 重复的检索算例，改用更新/改写指标与链接；`cache` 删除重复的提示缓存经济性公式推导；`eval.rubric` 明确与 `ev.eval.*` 的最小推导边界。
   - 安全与交付组补充修复：`delivery.problem` 分层复核成本由 0.788 修正为 $C_C=2.03$ 美元/单（月成本 20,300、月省 59,700；$p_u=97\%$ 时 3.71 美元），澄清伪代码改为比较 $(1-\hat p)(1-r)L$ 与 $C_{\mathrm{ask}}$；`delivery.ops` 10% 错误耗尽时间 3 小时改为 7.2 小时；`delivery.ux` 统一 $V$ 为“失败后放弃的额外等效耗时”并重算恢复时间 3,660 秒（节省 2,640 秒），补 $J$ 定义；`safety.policy` 严格覆盖率改给交集上下界 40%–70% 与前提；`safety.privacy` 统一 KB 总量 636.076 KB；WildGuard 改 NeurIPS 2024 D&B、Guardrails 改 ICML 2024 Position、Riddle Me This! 改 CCS 2025、Scalable Extraction 改 ICLR 2025（arXiv 2023）；交付安全主题来源数组按正文引用补齐。
   - 修复 152 处 `](source/...)`/`](path/...)` 错误相对链接（应为 `source:`/`path:` scheme），避免渲染出断链；浏览器 catalog 测试 21/21 通过。

## 5. 数据与知识结构一致性

- 26 个主题 `status` 全部为 `published`，与正文 frontmatter 一致；`statusMismatch: []`。
- 领域 3 方向 / 26 主题 / 110 单元与 `src/content/handbook/apps` 页面一一对应（present 140 / expected 140）；新增 5 单元与调研记录一致。
- 六维：`storylines.json` 三方向主线、`paths.json` 岗位覆盖、`apps.json` outcomes/frontier/keypoints 与 `sources.json` 引用全部通过 `knowledge-report` 校验，无悬空来源/未知 ID/先修环。
- 2024+ 来源与证据类型标记每单元 ≥1；`apps-audit` 未报告缺失证据、未解析链接或跨单元长 shingle 重复。

## 6. 中断与恢复记录

- 写作阶段按主题分批启动子 Agent，每个主题完成即运行 `check-apps-topic` 与 `apps-audit`，发现门禁/重复/公式问题即由主 Agent 修复；148 个页面文件最终全部落盘。
- 独立复核阶段共启动 13 个主题组复核 Agent（覆盖 26 个主题）；其中安全-交付组 Agent 首次 API 连接失败、重试遇外部服务配额限制，未产出报告；主 Agent 在其他 13 份报告消项后重新启动独立复核 Agent 复核 `app.product.safety` 与 `app.product.delivery`，并以其报告完成最终验收（见 `docs/apps-theory/reviews/app.product.safety-delivery.md`）。
- 构建验证阶段修复了资料链接 scheme 错误与 `docs/design/10-knowledge-system.md` 同步问题，随后完整重跑 `npm run check/build/test/test:browser`、渲染扫描与全量门禁。

## 7. 真实剩余缺口（不粉饰）

1. **检索环境限制**：WebSearch 工具在本会话不可用，Google/DuckDuckGo 搜索页被反爬拦截；知识更新依赖 arXiv API、OpenReview、Crossref、会议官网与少量官方文档直连，无法做开放式网页搜索与全面灰色文献核查。
2. **全文与付费数据库限制**：无 ACM/IEEE/Springer/Elsevier 付费全文访问；部分 2026 预印本/研讨会论文仅核对摘要、Comments 与会议元数据，未逐篇复现实验；少数学术结论的页码/最终版式需按正式出版版本复核。
3. **来源状态持续演进**：研讨会/预印本论文（如 CacheProbe、RAGBench、GraphRAG under Fire、R1-Searcher 等）的最终出版状态、页码与补充实验可能更新，正文与 `sources.json` 需在后续定期复核。
4. **文档与价格快照**：Anthropic/OpenAI 价格、缓存倍率、TTL、API 错误码按 2025–2026 文档快照；2026 年部分新模型缓存读倍率更低（如 0.025×/0.05×），上线前必须以当年官方文档复核；OpenAI 文档来源记录注明 403，相关字段未独立 curl 核验。
5. **理论归属重叠**：`ev` 领域正文尚未完整落盘，`app.product.eval` 的 κ/Elo/统计检验与 `app.rag.eval` 的指标推导目前保留了“与 `ev.eval.*` 同口径的最小推导/应用算例”；待 `ev` 正文落地后可按“理论完整推导归 ev、应用侧留一个算例并链接”进一步去重（本领域已保留边界声明与链接）。
6. **未逐项修复的 minor/nit**：少量主题页长度高于 6,000 字符建议值（内容为实质综合，非注水）；Reflexion 等算例中反思 token 成本采用“每次尝试 2,000 token 含反思生成/注入”的显式假设；部分构造性说明性参数（延迟、价格、样本率）为教学假设而非实测；这些均已在正文标注假设或列入复核报告残余风险。
7. **人工审读边界**：四级验收依赖自动化门禁 + 多组独立复核 + 主 Agents 复算，不包含真实企业流量、线上回放或领域专家访谈；`app.product.*` 的权限/合规/交付流程结论应按企业法务与安全团队复核后使用。

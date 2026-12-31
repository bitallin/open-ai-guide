# AI 评估与安全工程师岗位指南（Guide）· 最终报告

- 日期：2026-12-31
- 范围：`/guides/eval-safety-engineer/`（从入门到专家的完整在线技术书；岗位指南学习层，不替代 `/careers/eval-safety-engineer/` 参考手册与 `/learn/` 原子库）
- 结论：**已交付 10 篇 / 24 章 / 100 页完整课程正文，完成站点集成、四视角审校与自动/浏览器验收。**

## 1. 交付摘要

| 维度 | 交付 |
| --- | --- |
| 全书规模 | 10 篇 / 24 章 / 100 页；正文 170,773 汉字（平均 1,708 字/页；约 628 分钟）；单页 1,381–2,420 汉字 |
| 课程设计 | 逆向教学设计：从“在给定模型、产品、部署环境、威胁模型、风险阈值与预算下，把‘是否可靠、是否危险、是否更好’变成带误差、可复现、可决策的证据”的终局能力反推八层能力、逐页核心问题、先修顺序、贯穿案例与验收（[guide-plan.md](guide-plan.md)） |
| 入门到专家 | 岗位认知 → 评估科学、统计与基准 → 人评与 LLM 裁判 → 能力/生成/RAG/Agent 评估 → 风险、红队与安全测量 → 防御、控制与 Assurance → Agent 安全、治理与合规 → 评估平台与发布运营 → 研究诚信、解释证据与技术判断 → 研究前沿、面试与综合挑战 |
| 能力与资产覆盖 | 55/55 能力（按页面 `atoms` 映射）；64/64 职业主题；36/36 面试题；10/10 研究前沿（F1–F10） |
| 技术演进主线 | 心理测量与软件测试 → 共享任务与统计比较 → 基准潮与对抗攻防 → LLM 整体评估与人评裁判 → 裁判元评估与 Agent 评测 → 决策级证据与外部问责；以“瓶颈迁移”解释方法出现的顺序 |
| 贯穿案例 | Halcyon AI 与 Aegis 评估平台：模型 Halcyon-2 / Halcyon-2V / Halcyon-Agent；产品 Halo Chat / Halo Desk / Halo Dev；租户 Cedar Bank、Atlas Airlines、Orbit Retail；外审 Vantage Assurance；发布评审 RRB；Aegis-Core 12,000 题、14 切片、36 类风险、3 裁判 × 3 次重复、5% 人工抽检、200 查询攻击预算 |
| 写作原语 | Insight 100、Warning 100、Compare 33（66 个 CompareSide）、Example 35、Reflection/Exercise/FurtherReading 各 100、Callout 3、Note 2、Tip 2、Disclosure 2、Term 4、AtomRef 2、Quote 1、Figure 1、Mermaid 9、代码 49、表格 257、公式 51 |
| 站点集成 | `books.json` 第 13 本书清单；`scripts/guide-report.mjs --role eval-safety-engineer`；`npm run guide:report:eval-safety` 与 `guide:lint:eval-safety`；`public/guides/eval-safety-map.svg`；`tests/guides.test.mjs` 与 `tests/browser.mjs` 覆盖 13 本书与 100 页；共用 Guide 组件、路由、目录、链接、搜索，无岗位专属硬编码 |
| 质量与覆盖报告 | [guide-coverage.md](guide-coverage.md)（自动生成）、`output/guide-report-eval-safety.json`、`node scripts/guide-report.mjs --role eval-safety-engineer --strict` |
| 文档 | 根 README、`docs/design/34-guide-system.md`、`docs/design/30-eval-safety-career-guide.md`、`src/content/guides/README.md`、`guide-plan.md`、`guide-brief.md`、`guide-progress.md` 已同步 |

## 2. 逆向设计：从终局能力到课程

**终局能力**：在给定模型、产品、部署环境、威胁模型、风险阈值、预算与证据要求下，读者能写出构念与统计计划，设计并元评估基准、人评、裁判、Agent 环境与安全测量，用红队、安全裁判、控制评估与多层防御计算残余风险，把证据组织成安全案例、发布门禁、审计包与决策备忘，并在证据不足时明确说“不知道、不能发布或只能受限部署”。

**篇章 → 能力映射**：

| 篇 | 核心问题 | 章 / 页 | 主要能力阶段 |
| --- | --- | ---: | --- |
| 1 入门 · 岗位认知 | 交付什么、一天如何工作、技术如何演进、第一性原理、全书怎么读 | 2 / 5 | 定位与边界 |
| 2 基础 · 评估科学、统计与基准 | 构念与指标、区间与功效、配对检验、心理测量/IRT、基准生命周期、污染与连续基准、harness 与工程实现 | 3 / 10 | S0：C01–C07 |
| 3 人评、标注与 LLM 裁判 | 量表与标注质控、一致性、盲评与偏好聚合、裁判范式、偏差与校准、多裁判聚合与 RLAIF、元评估、流水线 | 2 / 9 | S1：C08–C14 |
| 4 能力、生成、RAG 与 Agent 评估 | 知识推理、代码数学科研、长上下文、多语言事实性、开放生成、幻觉/引用、RAG 与归因、Agent 环境/可靠性/CUA、环境实现 | 3 / 12 | S2：C15–C22 |
| 5 风险、红队与安全测量 | 威胁模型、偏见毒性谄媚、误拒权衡、危险能力与 uplift、elicitation、越狱与自动化红队、注入投毒、多模态攻击、ASR 与安全裁判、评估感知/沙袋、隐私/遗忘 | 3 / 13 | S3：C23–C30 |
| 6 防御、控制与 Assurance | 训练期防御、护栏、误拒延迟成本、纵深防御、安全案例、AI Control、重采样/审计、CoT 监控、可扩展监督 | 2 / 11 | S4：C31–C37 |
| 7 Agent 安全、治理与合规 | Agent 威胁模型、权限/MCP、沙箱与供应链、CUA 与多 Agent、数据保护、法规映射、前沿框架、第三方评估、事件响应、证据矩阵 | 2 / 10 | S5：C38–C44 |
| 8 评估平台、数据与发布运营 | 评测集供应链、平台与追踪、访问控制、版本与水印、发布门禁、线上监测、预算运营、平台蓝图、门禁评审 | 2 / 9 | S6：C45–C50 |
| 9 研究诚信、解释证据与技术判断 | 可复现与预注册、文献证据分级、可解释性证据、科研诚信、机制证据、方法选择、安全政策、决策备忘 | 2 / 8 | S7：C51–C55 |
| 10 研究前沿、面试与综合挑战 | 前沿地图与 F1–F10、五个专题、六类 36 题面试、两个综合挑战、职业成长 | 3 / 13 | F1–F10、全能力 |

**学习证据**：每页至少 1 个 Insight、≥3 个二级小节、Warning 或 Compare、Reflection、Exercise、FurtherReading、≥2 条 outcomes；第 10 篇两个综合挑战（PB1/PB6 发布门禁；PB2–PB5 Agent 事故与审计）给出基线、约束、交付物与评分标准；面试 4 页对应 `src/data/careers/eval-safety-interview/` 的 36 题。

## 3. 全书内容概览

- **第 1 篇 入门（5 页）**：岗位的五类可检验产出与相邻角色边界；Aegis 值班的一天；六阶段演进与四条主线；五条第一性原理与证据树；100 页地图、三条路线与贯穿案例。
- **第 2 篇 基础（10 页）**：构念效度与操作化；指标族与 micro/macro 反转；Wilson/功效与零失败上界；McNemar、bootstrap 与多重比较；CTT/IRT 与自适应测评；基准生命周期与 Goodhart；污染检测与动态评估；连续基准与锚题；manifest 与可复现 harness；从零搭 150 行评测基线。
- **第 3 篇 人评与裁判（9 页）**：rubric 与量表；标注者选择、培训与质控；κ/Fleiss α/ICC 与分歧归因；盲评、随机化与 Bradley–Terry；裁判范式与提示；位置/冗长/自我偏好与校准；多裁判聚合与 RLAIF 风险；JudgeBench/RewardBench/RM-Bench；裁判元评估流水线。
- **第 4 篇 专项评估（12 页）**：知识与推理、代码/数学/科研、长上下文、多语言与事实性、开放生成与指令遵循；幻觉/忠实性/引用；RAG 检索与端到端；组件归因；Agent 环境/轨迹/终态；可靠性/pass^k/成本；CUA 与多模态 Agent；最小可复现 Agent 环境。
- **第 5 篇 安全测量（13 页）**：风险分类与威胁模型；偏见/毒性/谄媚；误拒与安全—有用性；危险能力与 uplift；elicitation 与阈值距离；越狱与自动化红队；注入/投毒/泄露；多模态攻击；ASR、安全裁判与安全基准；红队 ASR 实验；评估感知/沙袋/破坏；隐私/记忆/MIA；提取/遗忘审计。
- **第 6 篇 防御与控制（11 页）**：训练期安全防御；护栏与运行时防御；护栏误拒/延迟/成本；纵深防御与恢复；安全案例与系统卡；一页安全案例；AI Control 威胁模型；重采样/审计协议；CoT 监控与可监控性；弱到强与可扩展监督；监督证据边界。
- **第 7 篇 Agent 安全与治理（10 页）**：Agent 威胁模型与副作用；权限/工具/MCP；沙箱、供应链与多 Agent 传播；CUA 与长期自治；数据保护与隐私工程；EU AI Act/NIST/ISO/OWASP 映射；前沿安全框架与阈值；第三方评估与外部审计；事件响应与披露；条款—控制—证据矩阵与审计包。
- **第 8 篇 平台与运营（9 页）**：评测集抽样与标注供应链；平台与实验追踪；访问控制与保密；版本、水印与溯源；发布门禁、回归与灰度；线上监测、漂移与事故回放；预算、吞吐与运营；Aegis 平台蓝图与证据包；门禁评审、豁免与回滚治理。
- **第 9 篇 研究与判断（8 页）**：可复现、预注册与统计审读；文献证据分级与基准批判；可解释性证据（探针/转向/归因/内省）；科研诚信与 LLM 辅助审稿；SAE、电路与机制证据边界；评估方法选择与风险—成本；安全政策与跨团队决策；决策备忘与证据分级。
- **第 10 篇 前沿、面试与挑战（13 页）**：F1–F10 地图与跟踪法；决策级证据/连续基准/裁判方差；Agentic 环境评估；前沿框架/安全案例/外部问责；AI Control/CoT 监控/策略行为；Agent 注入/多模态安全；四页 36 题面试；两个综合挑战；L1–L4 成长与写作。

## 4. 内容质量与一致性

- **证据可追溯**：全书外部引用 103 个唯一 URL；93 个 arXiv/DOI/标准/官方链接逐一请求核验，89 个返回 200；4 个为规范性跳转或反爬响应（Cohen 1960 与 Fleiss 1971 的 DOI 经 Crossref 核实；EUR-Lex 返回 202；ISO 返回 403），另有 5 个 URL 不在 `sources.json` 中（2 个 DOI、3 个 Transformer Circuits 官方页面，均返回 200 或经 Crossref 核实）。arXiv 预印本在正文中标注“预印本”，不作为定论。
- **数字与假设标注**：全书统一使用 Halcyon AI / Aegis 教学设定，关键算例复算一致：78/100 Wilson [0.689, 0.850]、Wald [0.699, 0.861]；McNemar χ²=10（p≈0.0016）；κ=0.50；pass^5=0.328；PPV 16.1%（base 1%）；ASR 30/200=15% [10.7%, 20.6%]；3/200 [0.5%, 4.3%]；0/200 上界 1.9%；零成功压到 0.5% 需约 765 次；1-0.95^20≈64.2%；0.865^10≈23.4%。
- **渐进式披露**：主线页面自足；术语通过 Term、Disclosure、AtomRef 与 `topic:`/`unit:` 链接连接到原子库；1 张自制课程地图（`eval-safety-map.svg`）与 9 个 Mermaid 图、49 个代码块、257 张表、51 个公式承担“从直觉到机制”的过渡。
- **教学密度**：每页 1,381–2,420 汉字（平均 1,708），以 Insight 开头，3–7 个二级小节，至少 2 个表格/公式/代码/示例中的承载物；每页有 Reflection、Exercise 与 FurtherReading。
- **岗位边界**：区分评估与安全工程师同预训练/后训练、对齐与可解释性研究、AI Infra/评测平台、Agent Harness、数据标注、产品/法务/合规、RAG/应用评估的职责；强调本岗位对测量质量、证据强度与决策接口负责。

## 5. 四视角审校记录与修复

| 视角 | 检查重点 | 发现与修复 |
| --- | --- | --- |
| 初学者 | 先修、术语、路线、可读性 | 第 1 篇用“高分上线的下午”引出五类产出与证据包；阅读地图给出三条路线（100/69/66 页）与每页节奏；每页从具体场景或故障开场，术语首次出现给中英文与一句定义；把“决策—构念—证据—残余风险”与“五问法”反复作为回到原点的工具。 |
| 资深工程师 | 公式、数字、口径、边界 | 逐页复算并修正：156/200 的 Wilson 区间由误用的 n=100 值 [0.689,0.850] 改为 [0.718,0.832]，半宽 8.1→5.7；brief 的 Wald 锚点由 [0.740,0.820] 改为 [0.699,0.861]；4/1000 提取率上界 1.03%→1.02%；350/500 下界 0.659→0.658；18/30 上界 75.3%→75.4%；修正位置偏差页胜率记号（116/200=58%）；验证零成功样本量 256（1.5%）与 765（0.5%）、控制逃逸 10.1%/9.1%、预算表 6,654 美元与 SD03 成本 15,000/8,940 美元、护栏操作点混算 1.48%/2.53%/0.386 美元。 |
| 领域专家 | 事实、来源、前沿、覆盖 | 核对 55 项能力、64 个主题、36 道面试题、10 个前沿均有页面 `atoms` 覆盖；检查 EU AI Act 第 53/55 条与高风险义务链、NIST AI RMF/800-1、ISO/IEC 42001、OWASP LLM Top 10 2025、RSP/Preparedness/FSF/Seoul 承诺的表述与时间线；检查 F1–F10 的状态（主流 5 / 试点 3 / 观察 2）与证据；2026 预印本（Benchmarks as Software、Benchleaking、judge aggregation、verdict variance、psychometric judge）明确标注为预印本。 |
| 技术编辑 | 结构、重复、表达、完整性 | 100/100 页通过页面 lint；修复 3 处未闭合的 `<CompareSide>`（`data-protection-privacy-engineering`、`regulation-standards-mapping`、`frontier-safety-frameworks`）与 1 处控制字符损坏的 `\alpha`；清除重复的 `<Insight>` 字面量计数（阅读地图页）与单个裸 `$0.4`；补齐 Callout/Tip/Disclosure/Term/AtomRef 等原语分布；把 `guide-page-lint.mjs` 的页内链接检查从硬编码 `data-engineer` 改为按 `GUIDE_ROLE` 通用校验（通用能力修复）。 |

## 6. 验收证据（最终）

| 命令 / 检查 | 结果 |
| --- | --- |
| `node scripts/guide-report.mjs --role eval-safety-engineer --strict --write` | 通过：10 篇 / 24 章 / 100 页；170,773 汉字（平均 1,708；约 628 分钟）；55/55 能力；64/64 主题；36/36 面试题；10/10 前沿；结构问题 0、提示 0 |
| `GUIDE_ROLE=eval-safety-engineer node scripts/guide-page-lint.mjs --all` | 100/100 页通过（长度、组件、atoms、outcomes、公式与链接检查） |
| `npm run build` | 成功（`astro build`，2,759 页，含 Pagefind 索引） |
| `npm run check` | 0 errors / 0 warnings（49 hints，为既有页面提示） |
| `npm run guide:check` | 29/29 通过（含 100 页清单结构、作者原语、构建页、catalog） |
| `npm test` | 179/179 通过 |
| `CHROMIUM_PATH=... npm run test:browser` | `browser checks passed`（含 eval-safety 落地页、文章、Mermaid、Figure、KaTeX、收藏/继续阅读、13 本书读数） |
| 外部链接 | 103 个唯一 URL；89/93 关键链接返回 200，其余 4 个为 DOI 出版商跳转/反爬或规范页（经 Crossref/官方核实） |
| 87 端口部署 | 已部署到容器 87 端口，独立静态目录 `output/lan/public`；旧站备份 `output/lan/previous-1798726367`；`/guides/eval-safety-engineer/` 落地页显示「10 篇 · 24 章 · 100 页」，文章页、两个综合挑战页、`/careers/eval-safety-engineer/` 与 `/catalog.json`（含 100 个页面条目）均返回 HTTP 200 |

## 7. 残余缺口与维护建议

1. 前沿专题 F9（评估感知、沙袋、欺骗与可扩展监督证据）与 F10（多模态、语音与视觉注入安全评估）标记为观察，F6–F8 为规模试点，需按季度复评证据与适用边界。
2. 全书使用虚构教学案例与数字（Halcyon AI / Aegis），不对应真实厂商；真实项目需用自身基线重算。
3. 2025–2026 预印本（Benchmarks as Software、Benchleaking、judge aggregation、verdict variance、psychometric judge、agentic red teaming 等）仍可能更新；引用或前沿结论变化时同步修改对应页面与 `guide-spec.json`、`guide-coverage.md`。
4. 新增或修改页面后：运行 `npm run guide:report:eval-safety`、`npm run guide:lint:eval-safety`、`npm run guide:check`、`npm run build`、`npm test`；修改 100 页规模或章节数时同步 `tests/guides.test.mjs`、`tests/browser.mjs` 与本书文档。
5. 红队与安全页面只描述机制、评估口径与防御，不提供可操作攻击配方或可运行越狱提示；后续补充应保持这一边界。

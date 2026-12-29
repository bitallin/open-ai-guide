# 大模型预训练工程师岗位指南（Guide）· 最终报告

- 日期：2026-12-29
- 范围：`/guides/pretraining-engineer/`（从入门到专家的完整在线技术书；岗位指南学习层，不替代 `/careers/pretraining-engineer/` 参考手册与 `/learn/` 原子库）
- 结论：**已交付 10 篇 / 22 章 / 86 页完整课程正文，完成站点集成、四视角审校、自动与浏览器验收，并更新到 87 端口。**

## 1. 交付摘要

| 维度 | 交付 |
| --- | --- |
| 全书规模 | 10 篇 / 22 章 / 86 页；正文 144,839 个汉字（平均 1,684 字/页；预计阅读 551 分钟） |
| 课程设计 | 逆向教学设计：从“可预测、可复现、可审计的基座训练交付者”终局能力反推课程、逐页核心问题、先修顺序、贯穿案例与验收（[guide-plan.md](guide-plan.md)） |
| 入门到专家 | 岗位认知 → 必要基础 → 核心理论 → 关键技术 → 工程实现 → 生产实践 → 高级进阶 → 专家专题 → 研究前沿 → 面试与综合挑战 |
| 能力与资产覆盖 | 35/35 能力（按 `atoms` 映射）；78/78 职业主题；36/36 面试题；10/10 研究前沿（RF1–RF10） |
| 技术演进主线 | E1 可扩展主干与预训练范式 → E2 规模化 → E3 计算最优与数据质量 → E4 开放复现/MoE/长上下文 → E5 多目标规模化与后训练协同 → E6 前沿多元 |
| 贯穿案例 | Meridian Lab 的 Atlas 基座计划：v0 120M 教学模型（2B token/8 卡）→ v1 7B（2T token/64 卡/8K）→ v2 6T 数据重建 → v3 128K 长上下文 → v4 70B 总参/7B 激活 MoE + FP8（2048 卡）→ v5 发布与移交 → v6 路线图 |
| 写作原语 | Insight 86、Warning 86、Compare 74（148 个 CompareSide）、Example 85、Reflection 86、Exercise 86、FurtherReading 86、Term 8、AtomRef 2、Disclosure 2、Figure 1、Quote 1、Tip 1、Callout 2、Mermaid 8、代码块 72、表格 93、公式 74 |
| 工程实现 | 分词器与数据管线、最小 Transformer、训练循环、分片检查点与续训、Scaling 实验工具、评估与去污染流水线、Atlas v1 集成蓝图七页；六个综合挑战与作品集评分表 |
| 站点集成 | `books.json` 完整清单；`scripts/guide-report.mjs --role pretraining-engineer`；`npm run guide:report:pretrain`；`public/guides/pretraining-recipe.svg`；`tests/guides.test.mjs` 与 `tests/browser.mjs` 覆盖预训练指南；`catalog.json` 含 87 条（书 + 86 页）；四本书共用页面、组件与路由，无岗位专属硬编码 |
| 质量与覆盖报告 | [guide-coverage.md](guide-coverage.md)（自动生成）、`output/guide-report-pretraining.json`、`node scripts/guide-report.mjs --role pretraining-engineer --strict` |
| 文档 | 根 README、`docs/design/34-guide-system.md`、`docs/design/18-career-guide.md`、`docs/careers/pretraining-engineer/README.md`、`src/content/guides/README.md`、`guide-plan.md`、`guide-progress.md` 已同步 |

## 2. 逆向设计：从终局能力到课程

**终局能力**：读者能独立把一个基座模型的训练目标转化为可预测、可复现、可审计的训练配方——用 Scaling Laws 与预算估算确定模型/数据/算力分配，设计数据来源、过滤、去重、去污染、配比与打包管线，选择并验证架构、分词器、优化器与精度，配置并行与容错系统，建立稳定性监控、评估、事故响应、合规与发布交接，并能在面试与真实事故中给出带假设、数字与边界的判断。

**篇章 → 能力映射**：

| 篇 | 核心问题 | 页数 | 主要能力阶段 |
| --- | --- | ---: | --- |
| 1 入门 · 岗位认知 | 这个岗位交付什么、一天如何工作、技术如何演进、用什么原则判断、全书如何读 | 5 | 定位与边界 |
| 2 基础 · 必要的训练科学语言 | 语言建模目标、概率与不确定性、反向传播、实验设计、Transformer、GPU、分布式与数据管线的最小语言 | 8 | 先修 |
| 3 核心理论 · 训练配方的科学 | Scaling Laws、注意力与块结构、位置与长上下文、MoE、数据质量与配比、优化动态、系统物理、评估科学 | 8 | S0–S2 |
| 4 关键技术 · 训练配方的子系统 | 架构/分词、数据配方、优化/数值/稳定性、分布式/性能、评估/交付五个子系统共 27 个专题 | 27 | S1–S5 |
| 5 工程实现 · 从零搭建 Atlas 训练栈 | 用可运行的最小实现串起数据、模型、训练循环、检查点、缩放实验、评估与集成蓝图 | 7 | S2–S4 |
| 6 生产实践 · 大规模训练运行与交付 | 可观测、事故响应、故障恢复与灾备、成本容量、治理合规、发布交接与跨团队协作 | 7 | S4–S5 |
| 7 高级进阶 · 规模与阶段的设计 | 大规模 Scaling 实验、长上下文规模化、MoE 规模化、mid-training 与退火、向后训练衔接、多模态迁移 | 6 | S5 |
| 8 专家专题 · 深水区 | loss spike 取证、FP8/FP4 生产、Muon 类优化器、数据墙经济学、评估效度、万卡集群故障 | 6 | S5 |
| 9 研究前沿 · 正在变化的问题 | 2026 前沿地图与四组前沿、证据等级、开放问题与观察信号 | 5 | RF1–RF10 |
| 10 面试与综合挑战 | 六类 36 题表达、推导估算、场景排障、系统设计、六个端到端挑战与成长路线 | 7 | 全能力 |

**学习证据**：每页 2–4 条 outcomes；每页 Reflection + Exercise + FurtherReading；六个综合挑战给出情境、交付物、验收标准、反模式与作品集评分表；面试页与 `/careers/pretraining-engineer/interview/` 的 36 题直接对应。

## 3. 全书内容概览

- **第 1 篇 入门（5 页）**：岗位交付与五类职责；真实工作日八步流程与交付物；E1–E6 演进主线与四条并行路线；第一性原理与可证伪训练观；阅读地图、Atlas 案例与学习路线。
- **第 2 篇 基础（8 页）**：交叉熵/困惑度/bpb；概率估计、区间与 bootstrap；反向传播与 AdamW；实验设计、因果与统计；Transformer 解剖；GPU、显存层次与 Roofline；DP/TP/PP/通信原语；从原始文本到训练批次。
- **第 3 篇 核心理论（8 页）**：Kaplan→Chinchilla→多目标缩放；MHA/GQA/MQA/MLA 与块结构；RoPE/ALiBi/YaRN 与长度外推；MoE 路由、容量与均衡；质量、去重与配比理论；临界批大小与优化动态；显存/通信/气泡/MFU；损失、能力与不确定性的评估科学。
- **第 4 篇 关键技术（27 页）**：注意力与 KV 实现；块结构配方；长上下文工程；MoE 训练配方；线性/混合/稀疏/扩散架构；分词器设计；语料来源与许可；质量过滤与去重；基准污染与去污染；配比与课程；合成数据；打包与文档边界；优化器配方；学习率与批大小；低精度；数值验证；稳定性与 spike；并行组合；显存与重计算；集合通信；性能归因与 MFU；框架与容错；验证集；下游评测；污染审计；训练报告与复现；技术证据与决策。
- **第 5 篇 工程实现（7 页）**：BPE 与可重放数据管线；最小 decoder-only Transformer；训练循环与混合精度；分片检查点与确定性续训；多尺度消融与缩放拟合；评估/去污染/报告流水线；Atlas v1 训练栈集成蓝图。
- **第 6 篇 生产实践（7 页）**：训练可观测性与告警；事故响应与无责复盘；检查点、恢复与灾备演练；算力预算与成本归因；数据合规、隐私与审计；发布 Go/No-Go 与移交；跨团队协作与决策记录。
- **第 7 篇 高级进阶（6 页）**：多尺度实验与外推；8K→256K 长上下文配方；大规模 MoE 的 EP、通信与均衡；mid-training 与退火；预训练—后训练接口契约；领域与多模态迁移。
- **第 8 篇 专家专题（6 页）**：loss spike 逐层取证；FP8 生产化与 FP4 早期验证；Muon 机制、收益与风险；数据墙的重复/合成/边际收益；评测效度与统计争议；万卡集群故障、慢卡与值班。
- **第 9 篇 研究前沿（5 页）**：如何判断新变化与证据分级；数据墙与多目标缩放；低精度与优化器稳定性；MoE 协同、长上下文与架构多元；可靠性、自动化内核与评估科学。
- **第 10 篇 面试与综合挑战（7 页）**：面试地图与评分维度；F01–F06/P01–P06 基础原理；D01–D06 推导估算；S01–S06/FU01–FU06 场景追问；SD01–SD06 系统设计；六个综合挑战；L1–L4 成长、作品集与技术判断。

## 4. 内容质量与一致性

- **证据可追溯**：全书 60 个唯一外部 URL 全部对齐 `src/data/knowledge/sources.json` 的规范 URL；2025–2026 预印本、技术报告与工程材料在正文标注证据等级或“教学示意”。
- **渐进式披露**：主线页面自足；细粒度定义与机制通过 `Term`/`AtomRef`/`topic:` 链接到唯一归属原子页；共 8 个 Term、2 个 AtomRef、2 个可展开推导（Chinchilla 指数推导与 nats→bits→bpb 单位链）与流程图/决策表。
- **术语一致**：交叉熵、困惑度、bpb、Chinchilla 计算最优、6ND、临界批大小、WSD、RMSNorm、SwiGLU、RoPE/YaRN、MHA/GQA/MQA/MLA、MoE 容量因子、辅助损失与无辅助损失均衡、MinHash/LSH、DoReMi/RegMix、AdamW/Muon、FP8 E4M3/E5M2、FP4、ZeRO/FSDP、TP/PP/CP/EP、气泡、MFU/goodput、RPO/RTO、decontamination、mid-training、退火。
- **与相邻指南的分工**：本书讲基座预训练的数据、配方、系统与运行；后训练/对齐/推理优化只在 `pretraining-to-posttraining` 与专家页按接口和检查点契约引用，不复制其正文。
- **去重与衔接**：每页以一个问题开头，前页概念为后页先修；如语言建模目标 → Scaling Laws → 优化动态 → 稳定性；数据来源 → 过滤去重 → 去污染 → 配比 → 打包；工程实现七页按 Atlas 训练栈逐步组装，最后集成蓝图。
- **排版克制**：每页 1,151–2,523 汉字（平均 1,684），以 Insight 开头，3–7 个二级小节，至少一个例子/代码/公式/图/表，一个 Warning 或 Compare，篇末 Reflection + Exercise + FurtherReading。

## 5. 四视角审校记录与修复

| 视角 | 检查重点 | 发现与修复 |
| --- | --- | --- |
| 初学者 | 先修、术语、阅读路线、可读性 | 首篇先建立岗位—交付物—边界再进入数学；`how-to-read-this-book` 增加总览图与路线；对计算最优、困惑度、KV 缓存、专家并行、MinHash、激活重计算、数据血统等首次出现术语加内联定义；Chinchilla 指数来源与 bpb 单位链改为可展开推导；每页练习可独立完成。 |
| 资深工程师 | 公式、代码、数字、边界 | 复算并统一 6ND、Chinchilla 20:1、7B/2T 与 70B/1T 的 FLOPs/GPU 天、KV 缓存 GiB、流水线气泡、RPO/goodput 与 MFU 例子；修复 `build-training-loop` 未定义的 `eval_every`；补全 `build-minimal-transformer` 的最小实现说明；`interview-derivations` 增加三个敏感性分析；把正文裸 `<` 改为“小于/低于/以下”，修复 MDX 解析失败；清除 8 处数学模式中文以消除 KaTeX 告警。 |
| 领域专家 | 事实、来源、前沿、岗位边界 | 核对 60 个外部链接全部落入 `sources.json` 规范 URL（修正 PyTorch DCP、nanoGPT、污染综述、GPT-2、bootstrap、SRE 与因果推断 7 处）；统一标注教学示意与预印本边界；核对 35 能力、78 主题、36 题、10 前沿与页面 atoms 映射；为 `efficient-and-alternative-architectures` 补上 `fnd.dl.diffusion` 主题；复核 DeepSeek-V3 FP8、MLA、无辅助损失均衡、Muon、FP4 等事实表述。 |
| 技术编辑 | 结构、重复、表达、完整性 | 86 页全部通过长度与必需组件门禁；`interview-foundations` 与 `interview-scenarios` 仅两个二级小节，补写“跨题追问三条主线”与“决策记录”两节并新增场景决策表；修复字数不足的 3 页；统一标题层级、summary、outcomes 与目录；确认无残留占位、无 `$`/TeX 原文、无断链、无重复长段落。 |

## 6. 验收证据（最终）

| 命令 / 检查 | 结果 |
| --- | --- |
| `node scripts/guide-report.mjs --role pretraining-engineer --strict --write` | 通过：10 篇 / 22 章 / 86 页；144,839 汉字；35/35 能力；78/78 主题；36/36 面试题；10/10 前沿；结构问题 0、提示 0 |
| `npm run guide:check`（`node --test tests/guides.test.mjs`） | 11/11 通过：四本书 manifest/原子与章节结构、预训练 86 页与必需组件、构建页结构、catalog 索引、`/careers/` 重定向 |
| `npm run check` | 0 errors、0 warnings（345 files，48 hints） |
| `npm run build` | 成功：1,930 个 HTML 页面；Pagefind 与 sitemap 正常 |
| `npm test` | 161/161 通过（含全站内部链接/锚点、渲染、搜索、职业指南与知识图谱回归） |
| `CHROMIUM_PATH=/root/.cache/ms-playwright/chromium-1148/chrome-linux/chrome npm run test:browser` | 通过：桌面与 320px 窄屏；预训练指南 86 页目录/进度、Insight、术语浮层、KaTeX、Mermaid、Figure、代码复制、阅读进度/继续阅读、搜索、axe 0 violations |
| 87 端口部署 | 备份 `output/lan/previous-1798534648` 后同步 `dist/` 至 `output/lan/public/`；`/guides/pretraining-engineer/` 200 且含“10 篇 · 22 章 · 86 页”；86/86 页面 HTTP 200；Harness 73、Agent App 69、Agent Infra 80 首页仍 200；`catalog.json` 含书 1 条 + 页面 86 条（`pages: 86`）；未知路径 404 |

## 7. 真实剩余缺口与边界

1. 未组织外部独立专家盲审；四视角审校为内部审校加自动检查，不等于企业标准答案。
2. 2025–2026 的前沿结论部分来自预印本、技术报告与工程博客；虽已标证据等级并优先引用来源库，仍建议按季度复核观察信号。
3. 工程实现页提供最小可运行风格的代码与测试骨架，不是完整可下载仓库；完整实战仍需读者按综合挑战自行搭建环境。
4. 综合挑战与面试答案为教学验收标准，不是真实通过率或企业评分数据。
5. 浏览器验收基于 Chromium 桌面与 320px 视口，未做 Firefox/Safari 实机与真实屏幕阅读器测试。
6. 其余 12 个岗位仍为参考版落地页；四本书的课程设计、写作规范与 `guide-report --role` 门禁可复用到后续岗位。

## 8. 维护规则

1. 修改任何页面后运行 `npm run guide:check` 与 `node scripts/guide-report.mjs --role pretraining-engineer --strict`；新增/删除页面同步 `books.json`、`tests/guides.test.mjs`（86 页断言）与 `tests/browser.mjs`（目录/进度/文章检查）并重跑全量测试。
2. 每季度按 `src/data/careers/pretraining-frontier.json` 的观察信号复核第 9 篇与相关专家页；新硬件/精度/优化器发布后重跑第 8 篇核对清单。
3. 新增外部引用必须来自 `src/data/knowledge/sources.json`（或先补来源并更新来源计数文档）；不把预印本写成定论，不编造数字与案例；所有教学数字标注“教学示意”。
4. 页面 `slug` 发布后不改名；确需改名时同步 manifest 并检查旧链接（必要时加重定向）。
5. 保持“一页一问题、先结论后机制、必有边界与练习”的写作约束；新增内容优先放在唯一归属页，其他页面链接而不复制；与后训练/对齐/推理优化指南共享概念时明确边界。

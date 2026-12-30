# 大模型后训练工程师岗位指南（Guide）· 最终报告

- 日期：2026-12-30
- 范围：`/guides/posttrain-engineer/`（从入门到专家的完整在线技术书；岗位指南学习层，不替代 `/careers/posttrain-engineer/` 参考手册与 `/learn/` 原子库）
- 结论：**已交付 10 篇 / 22 章 / 80 页完整课程正文，完成站点集成、四视角审校、自动与浏览器验收，并更新到 87 端口。**

## 1. 交付摘要

| 维度 | 交付 |
| --- | --- |
| 全书规模 | 10 篇 / 22 章 / 80 页；正文 157,692 汉字（平均 1,971 字/页；预计阅读 584 分钟） |
| 课程设计 | 逆向教学设计：从“把 Atlas 基座训练成可评估、可发布、行为可控的 Mira 助手与 Agent”的终局能力反推课程、逐页核心问题、先修顺序、贯穿案例与验收（[guide-plan.md](guide-plan.md)） |
| 入门到专家 | 岗位认知 → 必要基础 → 核心理论 → 关键技术 → 工程实现 → 生产实践 → 高级进阶 → 专家专题 → 研究前沿 → 面试与综合挑战 |
| 能力与资产覆盖 | 49/49 能力（按页面 `atoms` 映射）；82/82 职业主题；36/36 面试题；10/10 研究前沿（RF1–RF10） |
| 技术演进主线 | SFT（2021–2022）→ RLHF（2017–2022）→ DPO/偏好优化（2023–）→ RLVR（2024–2025）→ Agentic RL（2023–2026）；四条并行线索为数据、奖励、优化与环境 |
| 贯穿案例 | Meridian Lab：Atlas-7B/32B 基座 → M0 契约 → M1 SFT（Mira-S1）→ M2 偏好/DPO（Mira-D1）→ M3 RLVR（Mira-R1）→ M4 Agentic RL（Mira-A1）→ M5 安全与发布（Mira-1.0） |
| 写作原语 | Insight 80、Warning 80、Compare 23（51 个 CompareSide）、Example 31、Disclosure 13、Reflection 80、Exercise 80、FurtherReading 80、Quote 5、Callout 7、Note 1、Tip 1、Term 23、AtomRef 54、Figure 1、Mermaid 5、代码块 69、表格 105、展示公式 114 |
| 工程实现 | SFT 模板与掩码、偏好与奖励模型、RLVR rollout 与 GRPO、奖励作弊沙箱、异步权重同步、评估门禁、Mira 栈集成蓝图 7 页；含可运行短代码与验收断言 |
| 站点集成 | `books.json` 完整清单；`scripts/guide-report.mjs --role posttrain-engineer`；`npm run guide:report:posttrain` 与 `guide:lint:posttrain`；`public/guides/posttrain-loop.svg`；`tests/guides.test.mjs` 与 `tests/browser.mjs` 覆盖；`catalog.json` 含 `guide.posttrain-engineer`（`pages: 80`）与 80 条页面条目；六本书共用页面、组件与路由，无岗位专属硬编码 |
| 质量与覆盖报告 | [guide-coverage.md](guide-coverage.md)（自动生成）、`output/guide-report-posttrain.json`、`node scripts/guide-report.mjs --role posttrain-engineer --strict` |
| 文档 | 根 README、`docs/design/34-guide-system.md`、`docs/design/23-posttrain-career-guide.md`、`src/content/guides/README.md`、`guide-plan.md`、`guide-progress.md` 已同步 |

## 2. 逆向设计：从终局能力到课程

**终局能力**：读者能独立把模糊的能力与行为目标写成后训练契约；诊断基座差距并选择 SFT、偏好优化、RLVR、Agentic RL 的阶段顺序；构造指令、偏好、推理、轨迹与安全数据；训练奖励模型、验证器与裁判；实现并调优 DPO、PPO、GRPO/GSPO 与 Agentic RL；建立评估门禁、发布证据与回滚机制；定位奖励过优化、能力回退、多样性坍缩与安全退化；并在面试与真实事故中给出带假设、数字和边界的判断。

**篇章 → 能力映射**：

| 篇 | 核心问题 | 页数 | 主要能力阶段 |
| --- | --- | ---: | --- |
| 1 入门 · 岗位认知 | 交付什么、一天怎么工作、如何演进、用什么原则判断、全书怎么读 | 5 | 定位与边界 |
| 2 基础 · 必要的后训练语言 | 概率抽样、策略梯度、实验设计、指标统计、Transformer/分词、显存并行、rollout、数据标注 | 8 | 先修 |
| 3 核心理论 · 行为、偏好与验证 | 行为契约、基座诊断、SFT 掩码、Bradley–Terry、DPO/RLHF、PPO/GRPO、RLVR、奖励过优化 | 8 | S0–S1 |
| 4 关键技术 · 后训练配方子系统 | SFT 数据/模板/PEFT/蒸馏；偏好采集、奖励模型、rubric/PRM、DPO 家族；RLHF、GRPO、推理数据、稳定性；Agentic SFT/环境/信用/在线反馈；安全与行为 | 19 | S1–S5 |
| 5 工程实现 · 从零搭建后训练栈 | SFT 掩码、偏好奖励、RLVR rollout、奖励作弊沙箱、异步同步、评估门禁、Mira 栈蓝图 | 7 | S2–S4 |
| 6 生产实践 · 评估、发布与运行 | 评估矩阵、裁判校准、回归污染、显著性、可观测与事故、检查点门禁、成本与数据运营 | 7 | S5–S6 |
| 7 高级进阶 · 规模化与持续学习 | Agentic RL 规模、异步 off-policy、记忆个性化、持续学习、mid-training、多模态、专项 Agent | 7 | S6 |
| 8 专家专题 · 深水区 | 奖励过优化取证、推理泛化多样性、规范与可扩展监督、AI Control、可复现性、安全治理 | 6 | S6–S7 |
| 9 研究前沿 · 正在变化的问题 | 前沿地图、RLVR 推理、Agentic 与系统、评估与奖励、行为与安全、持续学习与蒸馏 | 6 | RF1–RF10 |
| 10 面试与综合挑战 | 面试地图、F/P 基础、D 推导、S 场景、SD 系统设计、六个综合挑战与成长路线 | 7 | 全能力 |

**学习证据**：每页 2–4 条 `outcomes`；每页 Reflection + Exercise + FurtherReading + Warning 或 Compare；六个综合挑战（C1–C6）给出输入、约束、验收表与作品集要求；面试页按 30 秒回答、追问、误区与算例组织，并与 `/careers/posttrain-engineer/interview/` 的 36 题对应。

## 3. 全书内容概览

- **第 1 篇 入门（5 页）**：岗位交付与七个角色边界；Mira 发布候选周与八步工作流；五阶段技术演进；分布塑形第一性原理；阅读地图、三条路线与作品集。
- **第 2 篇 基础（8 页）**：条件概率、交叉熵、温度、抽样方差与置信区间；策略梯度、基线、优势、重要性采样、KL 与 PPO 裁剪；对照实验、配对与功效；pass@k、maj@k、胜率与 Elo；模板与 loss mask 的 token 落点；7B 显存账本与并行；rollout、KV、时延与策略滞后；SFT/偏好/轨迹数据契约与 κ。
- **第 3 篇 核心理论（8 页）**：可观察行为契约与冲突优先级；六类基座差距与阶段配方；SFT 条件损失与掩码；Bradley–Terry 推导、平移不变性与偏好污染；KL 正则 RLHF 到 DPO 的闭式推导；PPO/GAE 与组相对优势；RLVR、ORM/PRM、pass@k 与验证器边界；Goodhart、对齐税与训练期监控。
- **第 4 篇 关键技术（19 页）**：指令合成与筛选；SFT 模板/配比/课程；LoRA/QLoRA 与全参；蒸馏与合并；偏好采集与去偏；奖励模型训练与校准；rubric/PRM；DPO 家族与在线偏好；PPO 与 KL 控制；GRPO/GSPO/DAPO/Dr. GRPO；推理冷启动与数据；长度、熵、裁剪与稳定性；Agentic SFT；RL 环境与验证器；多轮信用分配；在线反馈飞轮；安全数据与越狱；误拒与基率；人格、谄媚与行为副作用。
- **第 5 篇 工程实现（7 页）**：SFT 掩码管线；偏好清洗与 BT 训练；RLVR rollout 与 GRPO；奖励作弊沙箱；异步 RL 与权重同步；评估 runner、bootstrap CI 与门禁；Mira 栈部件、制品与端到端验收。
- **第 6 篇 生产实践（7 页）**：六维评估矩阵；LLM 裁判与人评校准；回归、污染与动态评估；配对检验、功效与多重比较；生产监控与事故；检查点选择与发布门禁；成本容量与数据运营。
- **第 7 篇 高级进阶（7 页）**：Agentic RL 环境经济学；异步 off-policy 与滞后；记忆、个性化与主动性；持续学习与可塑性；mid-training 与后训练边界；多模态/语音/领域迁移；Coding/Computer-Use/Search 专项。
- **第 8 篇 专家专题（6 页）**：奖励过优化取证；推理泛化与多样性；规范对齐与可扩展监督；AI Control 与失配监测；可复现性与配方外推；安全发布、治理与模型卡。
- **第 9 篇 研究前沿（6 页）**：RF1–RF10 地图与证据等级；RLVR 泛化/多样性；Agentic RL 与异步系统；评估科学/裁判/奖励监测；行为工程与安全监督；持续更新、蒸馏与多模态。
- **第 10 篇 面试与综合挑战（7 页）**：面试地图；F01–F06 与 P01–P06；D01–D06 推导；S01–S06 故障现场；SD01–SD05 系统设计 + SD06 扩展；C1–C6 综合挑战；L1–L4 成长与作品集。

## 4. 内容质量与一致性

- **证据可追溯**：全书 69 个唯一外链；61 个与 `src/data/knowledge/sources.json` 的规范 URL 对齐，8 个为教学补充的经典论文/官方仓库（arXiv:1612.00796、1802.01561、2312.06942、2405.09673、2412.06559、2412.21139、huggingface/trl、OpenRLHF/OpenRLHF）。2025–2026 的新工作按 L2/L3 证据档位标注，区分主流、发展与探索，不把预印本写成定论。
- **渐进式披露**：主线页面自足；细粒度定义与推导通过 `Term`（23 处）、`Disclosure`（13 处）、`AtomRef`（54 处）与 `topic:`/`unit:` 链接到唯一归属原子页；1 张自制闭环图（`posttrain-loop.svg`）与 5 个 Mermaid 图。
- **术语与符号一致**：策略 $\pi_\theta$、参考策略 $\pi_{\text{ref}}$、奖励 $r$、KL 系数 $\beta$、优势 $\hat A$、裁剪 $\epsilon$ 全书统一；DPO 的 β 方向、GRPO 归一化口径、pass@k 估计量、KL 估计量与置信区间公式在理论、技术、实现与面试页一致；有口径差异处（如样本/总体标准差）明确说明。
- **教学密度**：每页 1,579–2,599 汉字（平均 1,971），以 Insight 开头，3–8 个二级小节，至少一个代码/公式/表格/例子/图；Connections 与共同案例贯穿。
- **岗位边界**：区分后训练与预训练、数据工程、评估与安全、训练 Infra、产品、法务的职责；明确模型、评估、系统与治理问题各自的第一现场。

## 5. 四视角审校记录与修复

| 视角 | 检查重点 | 发现与修复 |
| --- | --- | --- |
| 初学者 | 先修、术语、路线、可读性 | 第 1 篇先给岗位契约、四层框架与 Mira 案例，再进入数学；阅读地图提供 A/B/C 三条路线与自检方式；所有核心术语首次出现给出解释；每页练习可独立完成；补充 `/practice/` 两个离线实验的先修入口。 |
| 资深工程师 | 公式、代码、数字、边界 | 复核 DPO 闭式推导、BT 损失与平移不变性、GRPO 组优势算例、pass@k/maj@k、置信区间/功效/样本量、7B 显存 112GB 与 KV 128KiB/token 估算；修复 `grpo-gspo-and-rlvr-recipes` 表格公式中 `\|` 破坏 MDX 解析的问题（改用 `\mid`/`\lvert`），重跑构建通过；复核 27 段 Python 代码块全部语法可解析。 |
| 领域专家 | 事实、来源、前沿、岗位边界 | 49 项能力与 82 个职业主题全覆盖；核验 2025–2026 前沿表述与 `posttrain-frontier.json` 的档位/证据一致；检查 36 道面试题的主题映射；确认外链无编造；不把合成/持续学习/可扩展监督写成已解决的生产能力。 |
| 技术编辑 | 结构、重复、表达、完整性 | 80 页全部通过长度/组件/原子/链接 lint；三篇超长页（frontier-behavior、frontier-continual、interview-scenarios）压缩到 2,600 字以内；修复裁剪后残留标点与悬空句；统一组件闭合后的空行；补充 `Note` 与 `Tip`，使全书组件覆盖完整；将 5 个 `term` 原子与所有前端字段逐项校验。 |

## 6. 验收证据（最终）

| 命令 / 检查 | 结果 |
| --- | --- |
| `node scripts/guide-report.mjs --role posttrain-engineer --strict --write` | 通过：10 篇 / 22 章 / 80 页；157,692 汉字（平均 1,971；约 584 分钟）；49/49 能力；82/82 主题；36/36 面试题；10/10 前沿；结构问题 0、提示 0 |
| `npm run guide:check`（`node --test tests/guides.test.mjs`） | 15/15 通过：六本书 manifest/原子与章节结构、Post-training 80 页与必需组件、组件原语、构建页结构、`catalog.json` 索引、`/careers/` 重定向 |
| `npm run check` | 0 errors、0 warnings（346 files，49 hints） |
| `npm run build` | 成功：2,099 个 HTML；Pagefind 索引 2,099 个文件；sitemap 正常 |
| `npm test` | 165/165 通过（含全站内部链接/锚点、搜索、渲染、职业指南与知识图谱回归） |
| `CHROMIUM_PATH=... npm run test:browser` | `browser checks passed`：桌面与 320px 窄屏；80 页目录/进度、Insight、Figure、Term 浮层、KaTeX、代码复制、收藏/继续阅读与 axe 0 violations |
| 87 端口部署 | 备份 `output/lan/previous-1798625197` 后同步 `dist/`；`/guides/posttrain-engineer/` 200 且含“10 篇 · 22 章 · 80 页”；80/80 页面 HTTP 200；`catalog.json` 含 `guide.posttrain-engineer`（`pages: 80`）与 80 条页面条目；未知路径 404 |
| 机器报告 | `output/guide-report-posttrain.json`；覆盖清单 `docs/careers/posttrain-engineer/guide-coverage.md`；进度 `docs/careers/posttrain-engineer/guide-progress.md` |

## 7. 真实剩余缺口与边界

1. **外部独立盲审缺失**：四视角审校为内部审校加自动检查，不等价于资深后训练工程师、对齐研究员与安全治理专家对每页内容的逐条盲审；建议上线前邀请 2–3 名领域专家复核。
2. **岗位样本与地域偏差**：能力模型主要来自美国头部模型厂商的 A 级招聘原文，未覆盖中国/欧洲、中小企业、垂直行业与外包岗位；不用于推算行业平均门槛或薪酬。
3. **前沿时效**：2025–2026 的 RLVR 变体、Agentic RL、评估与可扩展监督证据多为预印本或技术报告，页面已标档位与开放问题；建议按季度复核 `posttrain-frontier.json`，不把探索档写成定论。
4. **8 个新增外链未进入 sources.json**：均为可核实的经典论文或官方仓库，但未完成与来源库的字段对齐；后续应补入并记录核验日期。
5. **工程实现为教学骨架**：第 5 篇代码可运行且带断言，但不是完整分布式后训练框架，不含真实集群、异步调度与大规模环境；读者需按 C1–C6 在自有资源上扩展。
6. **面试题为教学参考**：题目与答案来自职业指南数据，不宣称为企业标准答案；案例数字为教学示意，迁移到真实项目必须重新估算。
7. **浏览器验收范围**：仅 Chromium 桌面与 320px 视口；未做 Firefox/Safari 实机与真实屏幕阅读器测试。
8. **其余 10 个岗位**仍为「本书正在编写」参考版落地页，可复用同一 Guide 内容模型与 `guide-report --role` 门禁继续建设。

## 8. 维护规则

1. 修改任何页面后运行 `npm run guide:lint:posttrain`、`node scripts/guide-report.mjs --role posttrain-engineer --strict` 与 `npm run guide:check`；新增/删除页面同步 `books.json`、`tests/guides.test.mjs`（80 页断言）与 `tests/browser.mjs`（目录/进度/文章检查），并重跑全量测试与浏览器验收。
2. 每季度按 `src/data/careers/posttrain-frontier.json` 的观察信号复核第 9 篇与第 8 篇相关页面；新增外部引用必须真实可查，优先补入 `src/data/knowledge/sources.json`，不编造数字、论文或案例；所有教学数字标注“示意/算例”。
3. 保持“一页一问题、先结论后机制、必有边界与练习”的写作约束；新增内容优先放在唯一归属页，其他页面链接而不复制；与预训练/数据/评估指南共享概念时明确边界。
4. 页面 `slug` 发布后不改名；确需改名时同步 manifest、测试与重定向，并检查旧链接。
5. 面试题与综合挑战的答案会随行业实践变化；更新时同步核对 `posttrain-interview/` 与 `posttrain-model.json` 的能力映射，并保持 49 项能力、82 个主题、36 道题、10 个前沿的覆盖门禁。

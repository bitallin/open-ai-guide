# 强化学习工程师岗位指南（Guide）· 最终报告

- 日期：2026-12-30
- 范围：`/guides/rl-engineer/`（从入门到专家的完整在线技术书；岗位指南学习层，不替代 `/careers/rl-engineer/` 参考手册与 `/learn/` 原子库）
- 结论：**已交付 10 篇 / 24 章 / 92 页完整课程正文，完成站点集成、四视角审校、自动与浏览器验收，并更新到 87 端口。**

## 1. 交付摘要

| 维度 | 交付 |
| --- | --- |
| 全书规模 | 10 篇 / 24 章 / 92 页；正文 182,911 汉字（平均 1,988 字/页；预计阅读 709 分钟） |
| 课程设计 | 逆向教学设计：从“把 RL 原理落成可扩展、可复现、可验证的算法与系统”的终局能力反推课程、逐页核心问题、先修顺序、贯穿案例与验收（[guide-plan.md](guide-plan.md)） |
| 入门到专家 | 岗位认知 → 必要基础 → 核心理论 → 关键技术 → 工程实现 → 生产实践 → 高级进阶 → 专家专题 → 研究前沿 → 面试与综合挑战 |
| 能力与资产覆盖 | 54/54 能力（按页面 `atoms` 映射）；89/89 职业主题；36/36 面试题；10/10 研究前沿（F-RL-01 至 F-RL-10） |
| 技术演进主线 | 值函数（TD-Gammon 1992 / DQN 2015）→ 策略梯度 → 信任域（TRPO/PPO）→ 离线 RL → RLHF/DPO → RLVR（GRPO/DAPO/GSPO/Dr. GRPO）→ Agentic RL 与异步系统；七次重心迁移 |
| 贯穿案例 | Meridian Lab 的 Orbit RL 栈（Orbit-Train / Orbit-Rollout / Orbit-Gym / Orbit-Judge / Orbit-Eval）；Atlas-7B/32B 基座 → Mara-R1（RLVR）→ Mara-R2（Agentic RL）→ Mara-R3（异步规模化） |
| 写作原语 | Insight 92、Warning 91、Compare 33（66 个 CompareSide）、Example 27、Disclosure 5、Reflection 92、Exercise 92、FurtherReading 92、Quote 1、Note 1、Tip 1、Callout 1、Term 23、AtomRef 23、Figure 1、Mermaid 7、代码块 93、表格 138、公式 218 |
| 工程实现 | REINFORCE/GAE、DQN、PPO、GRPO+RLVR、奖励模型与验证器、离线 RL/OPE、Agentic 环境、分布式 RL 组装、评估与 run 健康面板 9 页；代码可对照，核心片段含验收断言 |
| 站点集成 | `books.json` 完整清单；`scripts/guide-report.mjs --role rl-engineer`；`npm run guide:report:rl` 与 `guide:lint:rl`；`public/guides/rl-loop.svg`；`tests/guides.test.mjs` 与 `tests/browser.mjs` 覆盖；`catalog.json` 含 `guide.rl-engineer`（`pages: 92`）与 92 条页面条目；七本书共用页面、组件与路由，无岗位专属硬编码 |
| 质量与覆盖报告 | [guide-coverage.md](guide-coverage.md)（自动生成）、`output/guide-report-rl.json`、`node scripts/guide-report.mjs --role rl-engineer --strict` |
| 文档 | 根 README、`docs/design/34-guide-system.md`、`docs/design/24-rl-career-guide.md`、`src/content/guides/README.md`、`guide-plan.md`、`guide-progress.md` 已同步 |

## 2. 逆向设计：从终局能力到课程

**终局能力**：读者能独立把任务写成 MDP/POMDP 或序列 bandit 并定义回报、约束与 KL 目标；设计奖励、验证器、偏好模型与多奖励组合并审计 reward hacking；实现并调优 PPO、GRPO/GSPO/DAPO/Dr. GRPO、DPO、离线 RL 与 OPE；控制方差、KL、熵、长度与裁剪；搭建环境、轨迹、rollout、解耦异步训练与可观测体系；用统计与泛化评估证明真实收益，区分 elicitation 与能力增长；并把结论写成可复现的配方、审计与报告。

**篇章 → 能力映射**：

| 篇 | 核心问题 | 页数 | 主要能力阶段 |
| --- | --- | ---: | --- |
| 1 入门 · 岗位认知 | 交付什么、一天怎么工作、七次迁移如何演进、第一性原理、全书怎么读 | 5 | 定位与边界 |
| 2 基础 · 必要的 RL 语言 | 概率与决策、优化与函数逼近、统计与实验、评估指标、模型与 logprob、显存并行、推理与 rollout、轨迹与环境 | 8 | 先修 |
| 3 核心理论 · 决策、优化与奖励 | MDP/POMDP、Bellman/DP、MC/TD/DQN、策略梯度、Actor-Critic/GAE、TRPO/PPO/KL、离策略修正与滞后、奖励失配、信用与探索、离线 RL 与 OPE | 10 | S0–S2 |
| 4 关键技术 · LLM RL 的算法与配方 | 序列 bandit 与 token MDP、RLHF/PPO、DPO、GRPO、GSPO/DAPO/Dr. GRPO、RLVR、冷启动与长 CoT、长度熵稳定、奖励模型校准与过优化、PRM/裁判、reward hacking 审计、多奖励约束、轨迹与环境、任务课程、异步 RL、轨迹筛选与污染、Agentic/多轮、搜索代码 GUI、长时程 POMDP、多智能体自博弈 | 21 | S1–S6 |
| 5 工程实现 · 从零搭建 RL 训练栈 | REINFORCE/GAE、DQN、PPO、GRPO+RLVR、奖励模型与验证器、离线 RL/OPE、Agentic 环境、分布式 RL 组装、评估与 run 健康面板 | 9 | S2–S4 |
| 6 生产实践 · 规模、可靠性与成本 | 解耦架构与调度、显存并行与数值一致性、rollout 成本、容错与可观测、实验归因、泛化与 OOD、污染与动态评测、统计与样本量、上线差距与数据飞轮 | 9 | S4–S5 |
| 7 高级进阶 · 规模化、泛化与持续学习 | RL scaling 与算力分配、scaling 实验外推、elicitation 与多样性、持续学习与自训练、奖励过优化诊断、失败取证、可复现与配方迁移、容量与成本 | 8 | S5–S6 |
| 8 专家专题 · 深水区 | 约束 MDP 与安全探索、可扩展监督与 AI Control、训练审计与环境治理、生成式/多模态 RL、控制机器人博弈、工业决策、专家取舍 | 7 | S6–S7 |
| 9 研究前沿 · 正在变化的问题 | 前沿地图与七个专题：Agentic 环境、组相对变体、异步系统、奖励验证器、scaling 泛化、多智能体持续学习、安全与领域扩展 | 8 | RF1–RF10 |
| 10 面试与综合挑战 | 面试地图、基础与推导、原理与故障、系统设计、追问沟通、六个综合挑战、成长路线 | 7 | 全能力 |

**学习证据**：每页至少 2 条 `outcomes`；每页 Reflection + Exercise + FurtherReading + Warning 或 Compare；六个综合挑战（C1–C6）给出输入、约束、验收表与作品集要求；面试页按 F/D/P/S/SD/FU 六类组织，并与 `/careers/rl-engineer/interview/` 的 36 题对应。

## 3. 全书内容概览

- **第 1 篇 入门（5 页）**：岗位交付与七个相邻角色边界；Mara-R1 的一次 RLVR 值班日；从 TD-Gammon 到 Agentic RL 的七次重心迁移；带反馈的分布优化第一性原理；阅读地图、三类论证与学习路线。
- **第 2 篇 基础（8 页）**：条件分布、回报期望与三种随机性；随机梯度、Adam、函数逼近与三类误差；置信区间、配对、功效与偷看；pass@k、maj@k、胜率、校准与 OPE；Transformer/分词/logprob 与模板掩码；16 B/参数量、并行与 KV 账本；推理引擎、采样、连续批处理与投机解码；轨迹 schema、环境契约与复现。
- **第 3 篇 核心理论（10 页）**：MDP/POMDP 与目标；Bellman 方程、策略迭代/值迭代；MC/TD/DQN 与过估计；策略梯度推导、基线与方差；Actor-Critic、GAE 与截断；TRPO/PPO、裁剪与 KL；重要性采样、PDIS、滞后与 ESS；奖励设计、势函数塑形与失配；信用分配、探索与内在奖励；离线 RL、CQL/IQL 与 IPS/SNIPS/DR。
- **第 4 篇 关键技术（21 页）**：序列 bandit 与 token MDP；RLHF 四模型与 KL；DPO 推导、家族与在线偏好；GRPO 组相对优势；DAPO/GSPO/Dr. GRPO；RLVR 验证器与推理；冷启动与长 CoT 课程；长度、熵与稳定性；奖励模型校准与过优化；PRM/裁判/rubric；reward hacking 审计；多奖励与拉格朗日；轨迹 schema 与数据流；环境接口与沙箱；任务生成与课程；异步 RL、权重同步与滞后；轨迹筛选、回放与污染；多轮 Agentic RL 与回合级信用；搜索/代码/GUI RL；长时程与 POMDP；多智能体、自博弈与种群。
- **第 5 篇 工程实现（9 页）**：REINFORCE/GAE；DQN；PPO；GRPO+RLVR；BT 奖励模型与验证器；离线 RL/OPE；Agentic 环境与轨迹；分布式 RL 组装与故障注入；评估、台账与 run 健康面板。
- **第 6 篇 生产实践（9 页）**：解耦架构、调度与放置；并行、显存、低精度与数值一致性；rollout 吞吐、长尾与成本；容错、检查点与静默失败；消融、预算匹配与归因；泛化、OOD 与 elicitation；污染、泄漏与动态评测；pass@k、置信区间与样本量；上线差距、A/B 与数据飞轮。
- **第 7 篇 高级进阶（8 页）**：RL 扩展律与算力分配；scaling 实验与外推；能力激发还是能力增长；持续学习、可塑性与自训练；奖励过优化诊断；训练失败取证；可复现、配方迁移与台账；容量、成本与集群经济学。
- **第 8 篇 专家专题（7 页）**：约束 MDP、拉格朗日、CVaR 与安全探索；可扩展监督、debate/IDA/弱到强与 AI Control；训练审计、环境权限与治理；扩散/视频/多模态 RL；连续控制、sim-to-real、MCTS 与 MuZero；推荐/定价/工业决策的 bandit/OPE；专家取舍与承重假设。
- **第 9 篇 研究前沿（8 页）**：前沿地图与主流/试点/观察三档；Agentic RL 与环境规模化；组相对变体与序列级设计；异步/解耦 RL 与 rollout 经济学；奖励/验证器工程与 reward hacking；RL scaling、泛化与多样性；多智能体、开放学习与持续学习；安全 RL、监督与领域扩展。
- **第 10 篇 面试与综合挑战（7 页）**：面试地图与六维评分；基础与六个核心推导；原理与故障题；RLVR/环境/异步系统设计；MoE、长序列、多轮、低精度与跨领域追问；六个综合挑战；L1–L4 能力阶梯、作品集与季度复盘。

## 4. 内容质量与一致性

- **证据可追溯**：全书 83 个唯一真实外链（另有 1 个代码示例占位 URL）；64 个与 `src/data/knowledge/sources.json` 的规范 URL 对齐，19 个为教学补充的经典教材、论文、官方文档或仓库（Sutton & Barto、DQN Nature、IMPALA、EWC、Retrace、OpenAI Faulty Reward、vLLM、OpenRLHF、AReaL、Stable-Baselines3、Gymnasium 等）；69 个唯一 arXiv 编号经 arXiv API 核验存在且标题与引用一致；14 个非 arXiv 外链逐个请求核验（仅 nature.com 因网络不可达返回 000，为已知有效的 DQN 论文）。2025–2026 的新工作标注“预印本/规模试点/观察”，不把预印本写成定论。
- **渐进式披露**：主线页面自足；细粒度定义与推导通过 `Term`（23 处）、`Disclosure`（5 处）、`AtomRef`（23 处）与 `topic:`/`unit:` 链接到唯一归属原子页；1 张自制闭环图（`rl-loop.svg`）与 7 个 Mermaid 图。
- **术语与符号一致**：策略 $\pi_\theta$、旧策略 $\pi_{\text{old}}$、参考策略 $\pi_{\text{ref}}$、行为策略 $\mu$、奖励 $r$、折扣 $\gamma$、GAE $\lambda$、KL 系数 $\beta$、真值优势 $A^\pi$ 与估计优势 $\hat A$、裁剪 $\epsilon$ 全书统一；GRPO 组内标准差明确“本书约定总体标准差（除以 $G$）”，并说明原论文未指定 ddof、PyTorch/TRL 默认样本标准差的差异；KL 的 token 平均/序列求和口径、pass@k 无偏估计与置信区间在理论、技术、实现与面试页一致。
- **数学与数字复核**：逐页复算 Bellman/DP 两状态、GAE 递推与 λ 端点、PPO 裁剪四种情形、IS 二阶矩与 ESS、IQL expectile、IPS/SNIPS/DR 四条日志、pass@k、McNemar/功效/样本量、DAPO 长度惩罚、GSPO 序列比率、Dr. GRPO 优势、Gao 过优化曲线、CVaR、PUCT、PGR 与 Little 定律；发现的算术与口径问题已修正（见第 5 节）。
- **教学密度**：每页 1,594–2,312 汉字（平均 1,988），以 Insight 开头，3–8 个二级小节，至少一个代码/公式/表格/例子/图；Mermaid 与例子服从“先直觉后机制”的节奏，避免模板化开头与空话。
- **岗位边界**：区分 RL 与预训练、后训练、训练/推理 Infra、数据与环境工程、评估安全、Agent Harness/产品、法务治理的职责；明确模型、奖励、环境、系统与评估问题各自的第一现场。

## 5. 四视角审校记录与修复

| 视角 | 检查重点 | 发现与修复 |
| --- | --- | --- |
| 初学者 | 先修、术语、路线、可读性 | 第 1 篇先给岗位四层框架，第一性原理页补上公式符号的白话注解与“四层→五要素”的对应；为 PPO/RLVR/GRPO/DPO/pass@1 首次出现补中文全称；把“第 3 题/第 9 题”的悬空引用改为可定位的页面；修正 pass@k 重复推导与统计页的 3/6 个百分点口径。 |
| 资深工程师 | 公式、代码、数字、边界 | 统一策略梯度与基线公式中的 $\gamma^t$ 与折扣解释；修正 PDIS 用前缀比率乘优势的表述；把 DAPO 的 $L_{\max}$ 改为 20480（软惩罚缓存 4096、线性区间 16384–20480）；补 GRPO 标准差的 ddof 说明；修正统计页样本量与配对断言、DR 无偏条件、IQL 归类与“致命三角”术语；修正 CVaR 公式口径与指数效用的时间一致性；修正 RL scaling 的 GPU 小时量纲、审计负荷算术、Little 定律的平均工具调用数、异步 logprob 偏差为“带符号均值 vs 随机噪声”的区分。 |
| 领域专家 | 事实、来源、前沿、岗位边界 | 54 项能力与 89 个职业主题全覆盖；核验 36 道面试题、10 个前沿专题与 `rl-frontier.json` 的档位/证据一致；将 elicitation 争议改为条件化表述，MuZero 归因改为“此类方法的风险”，补充 CoLES/rubric/同质化等 2026 预印本标注；修正 reward hacking 的 34% 算例与多智能体反事实贡献定义；把“未见对手的 exploitability”改为纳什间隙 + 留出对手泛化。 |
| 技术编辑 | 结构、重复、表达、完整性 | 92 页全部通过长度/组件/原子/链接 lint；修复 `CompareSide title` 内数学导致的 raw `$`、两处 `</Example>` 与正文同行造成的 MDX 解析错误、公式内中文（\text{中文} → 英文标签）、三个错误 arXiv 标题/编号（2201.03544→2209.13085、1604.00981→1606.02647、0908.1982→1701.07274）与一个失效外链；补齐 Quote/Note/Tip/Callout 使组件覆盖完整；对全部 69 个 arXiv ID 与 14 个非 arXiv 外链做存在性核验；逐页对齐 spec 的 title/summary/atoms/outcomes（0 差异）。 |

## 6. 验收证据（最终）

| 命令 / 检查 | 结果 |
| --- | --- |
| `node scripts/guide-report.mjs --role rl-engineer --strict --write` | 通过：10 篇 / 24 章 / 92 页；182,911 汉字（平均 1,988；约 709 分钟）；54/54 能力；89/89 主题；36/36 面试题；10/10 前沿；结构问题 0、提示 0 |
| `npm run guide:check`（`node --test tests/guides.test.mjs`） | 17/17 通过：七本书 manifest/原子与章节结构、RL 92 页与必需组件、构建页结构、`catalog.json` 索引、`/careers/` 重定向 |
| `npm run check` | 0 errors、0 warnings（346 files，49 hints） |
| `npm run build` | 成功：2,191 个 HTML；Pagefind 索引 2,191 个文件；sitemap 正常 |
| `npm test` | 167/167 通过（含全站内部链接/锚点、搜索、渲染、职业指南与知识图谱回归） |
| `CHROMIUM_PATH=... npm run test:browser` | `browser checks passed`：桌面与 320px 窄屏；92 页目录/进度、Insight、Figure、Term 浮层、KaTeX、代码复制、收藏/继续阅读与 axe 0 violations |
| 87 端口部署 | 备份 `output/lan/previous-1798635956` 后同步 `dist/`；`/guides/rl-engineer/` 200 且含“10 篇 · 24 章 · 92 页”；92/92 页面 HTTP 200；`catalog.json` 含 `guide.rl-engineer`（`pages: 92`）与 92 条页面条目；未知路径 404 |
| 机器报告 | `output/guide-report-rl.json`；覆盖清单 `docs/careers/rl-engineer/guide-coverage.md`；进度 `docs/careers/rl-engineer/guide-progress.md` |

## 7. 真实剩余缺口与边界

1. **外部独立盲审缺失**：四视角审校为内部审校加自动检查，不等价于资深 RL 工程师、系统工程师与安全治理专家对每页内容的逐条盲审；建议上线前邀请 2–3 名领域专家复核。
2. **岗位样本与地域偏差**：能力模型主要来自 30 条 A 级招聘原文（Anthropic、OpenAI、Cohere、Thinking Machines、Mercor、Scale AI、腾讯），未覆盖其他实验室、中小企业、传统行业与公共部门；不用于推算行业平均门槛或薪酬。
3. **前沿时效**：2025–2026 的 Agentic RL、组相对变体、异步系统、奖励审计、scaling 与泛化证据多为预印本或技术报告，页面已标档位与开放问题；建议按季度复核 `rl-frontier.json`，不把试点/观察档写成定论。
4. **19 个教学补充外链未进入 sources.json**：均为可核实的经典论文、教材、官方文档或开源仓库，但未完成与来源库的字段对齐；后续应补入并记录核验日期。
5. **工程实现为教学骨架**：第 5 篇代码语法与核心算例已核对，但不是完整分布式 RL 框架，不含真实集群、异步调度与大规模环境；C1–C6 挑战需要在读者自己的资源上扩展。
6. **面试题为教学参考**：题目与答案来自职业指南数据，不宣称为企业标准答案；案例数字为教学示意，迁移到真实项目必须重新估算。
7. **浏览器验收范围**：仅 Chromium 桌面与 320px 视口；未做 Firefox/Safari 实机与真实屏幕阅读器测试。
8. **其余 9 个岗位**仍为「本书正在编写」参考版落地页，可复用同一 Guide 内容模型与 `guide-report --role` 门禁继续建设。

## 8. 维护规则

1. 修改任何页面后运行 `npm run guide:lint:rl`、`node scripts/guide-report.mjs --role rl-engineer --strict` 与 `npm run guide:check`；新增/删除页面同步 `books.json`、`tests/guides.test.mjs`（92 页断言）与 `tests/browser.mjs`（目录/进度/文章检查），并重跑全量测试与浏览器验收。
2. 每季度按 `src/data/careers/rl-frontier.json` 的观察信号复核第 9 篇与第 8 篇相关页面；新增外部引用必须真实可查，优先补入 `src/data/knowledge/sources.json`，不编造数字、论文或案例；所有教学数字标注“示意/算例”。
3. 保持“一页一问题、先结论后机制、必有边界与练习”的写作约束；新增内容优先放在唯一归属页，其他页面链接而不复制；与后训练/预训练/评估指南共享概念时明确边界。
4. 页面 `slug` 发布后不改名；确需改名时同步 manifest、测试与重定向，并检查旧链接。
5. 面试题与综合挑战的答案会随行业实践变化；更新时同步核对 `rl-interview/` 与 `rl-model.json` 的能力映射，并保持 54 项能力、89 个主题、36 道题、10 个前沿的覆盖门禁。

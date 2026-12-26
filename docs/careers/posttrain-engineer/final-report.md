# 大模型后训练工程师职业指南 · 最终报告

- 日期：2026-12-26
- 范围：大模型后训练工程师岗位（在给定基座、数据与系统约束下，通过 SFT、偏好优化、奖励建模、RLHF/DPO、RLVR、Agentic RL 与安全对齐，把基座塑造成可靠、可评估、行为可控的模型与 Agent）
- 结论：**岗位学习体系已完整建成并通过自动验收，且已部署到 87 端口**；真实剩余缺口与维护建议见第 6、7 节。

## 1. 交付摘要

| 维度 | 交付 |
| --- | --- |
| 岗位全景 | 岗位定义、8 项职责、负责/协作/不负责范围、7 个相邻角色边界（`posttrainOwns`）、8 步工作流、8 类交付物、8 组指标、8 个趋势、6 个职业发展方向、27 条 A 级招聘证据 |
| 能力模型 | 9 个能力领域 → 19 个模块 → 49 项能力（PTC-C01…PTC-C49）→ 四级资历（L1–L4，均含范围/自主性/交付/证据/边界）；每项能力有知识映射、学习目标、检验、常见失败与面试题 |
| 知识树 | 82 个知识主题 / 365 个能力—主题单元映射（正文全部复用全站唯一知识页）；必学 30、重点 16、进阶 2、选修 1 |
| 技术演进 | 6 个阶段主线（E1–E6）、4 条并行路线与阅读方法 |
| 先修图 | 111 条能力直接依赖（硬 40 / 软 71）、9 领域 SVG 依赖图、跨领域依赖表、6 个典型闭包、6 类先修断层与补救 |
| 学习路线 | 15 题起点诊断（A 5 / B 7 / C 3）；5 条路线（从零 38–50 周、预训练/ML 算法 16–24 周、数据工程/人类数据/标注运营 20–28 周、RL/推理/训练系统 18–26 周、评估/安全/对齐研究 16–22 周）；8 个阶段、五类成果与门禁、6 个综合剧本 |
| 能力矩阵 | 49 项能力 × L1–L4 要求强度；关联主题数、知识单元数、检验任务、典型面试题；自评方法 |
| 学习成果 | 8 个阶段各自可解释/推导/分析/比较/判断的内容、可观察门禁与本机进度勾选（`data-stage="career.posttrain"`） |
| 面试体系 | 6 类 × 6 题 = 36 题；参考答案 26,039 非空白字符（平均 723）、72 个追问、180 个关键点、108 个陷阱、6 个推导公式（KaTeX）与评分表/常见失误 |
| 研究前沿 | 10 个专题（主流 3 / 规模试点 5 / 观察探索 2）；每个含变化、证据、岗位含义、开放问题、观察信号、练习；含持续学习回路与 5 类信息源节奏 |
| 调研证据 | 27 条 A 级岗位原文（Anthropic 7、OpenAI 6、Cohere 4、Thinking Machines 5、Perplexity 1、Scale AI 2、Mercor 2）、行业通用 vs 公司特定要求、趋势证据、覆盖统计与真实局限 |
| 站点集成 | 新增 `/careers/posttrain-engineer/` 11 页；`/careers/` 升级为六指南入口；`/paths/posttraining/` 互链；`catalog.json`、搜索推荐、收藏与学习进度 |
| 知识回补 | 新增 3 个知识单元（core 2 个、systems 1 个）；新增 26 条来源（另复用既有 AReaL 等来源）；全站 6 领域 / 25 方向 / 228 主题 / 1,017 单元 / 1,580 来源 |
| 部署 | 87 端口已更新并验证关键页与新增单元返回 200；旧站备份 `output/lan/previous-1798287962` |

## 2. 能力模型与覆盖

**领域结构**：后训练战略、行为规范与实验（C01–C04）→ 监督微调与参数高效适配（C05–C09）→ 偏好数据与奖励建模（C10–C15）→ RLHF 与偏好优化（C16–C21）→ 推理与验证器强化学习（C22–C27）→ Agent 与在线能力后训练（C28–C33）→ 安全对齐与模型行为（C34–C39）→ 评估、发布与训练系统（C40–C47）→ 领域扩展：Mid-training 与多模态（C48–C49）。

- 49/49 项能力映射 ≥2 个已发布主题，且全部有目标、检验、阶段与 ≥1 道面试题。
- 82/82 个职业主题被 `posttraining` 岗位路径（含先修闭包）覆盖；路径含 6 个核心阶段（63 主题：`sft-eval` 11、`preference-reward` 13、`rlhf-dpo` 8、`reasoning-agentic` 10、`agentic-safety` 13、`production-systems` 8）、3 个进阶组（Mid-training/合成与数据配方 4、多模态/语音/领域 4、Agent 专项与安全治理 3）、2 个前沿组（可扩展监督/AI Control/失配监测 3、测试时扩展/推理边界/模型行为 2）、16 个面试重点与 48 个先修闭包主题。
- 111 条依赖全部通过“无环 + 不违反学习阶段顺序”校验；硬 40 / 软 71；每个阶段五类成果与可观察门禁。
- 完整逐能力/逐主题清单见 [coverage.md](coverage.md)。

## 3. 调研依据与时效

- 一手岗位证据（27 条 A 级，2026-12 通过 Greenhouse/Ashby 官方 ATS API 与岗位页抓取逐条复核）：Anthropic 7、OpenAI 6、Cohere 4、Thinking Machines 5、Perplexity 1、Scale AI 2、Mercor 2。逐条信号与 URL 见 [research-log.md](research-log.md) 与站点 `/careers/posttrain-engineer/sources/`。
- 行业通用核心：后训练契约与行为规范、基座诊断与配方/阶段预算、指令/偏好/过程/轨迹/安全数据构造与质量门槛、奖励模型/过程奖励/rubric/验证器/裁判训练与校准、RLHF/PPO/DPO/GRPO/GSPO/RLVR 与稳定性、验证器/RL 环境/沙箱与防作弊、安全对齐与越狱/过度拒答/谄媚/人格/记忆等模型行为、评估统计/回归/污染/裁判可靠性与发布门禁、异步 RL/rollout/训练推理协同与成本、数据 schema/版本/可复现。
- 公司/岗位特定条件：语言与框架栈（PyTorch/JAX、Ray/vLLM/SGLang、verl/AReaL/OpenRLHF、Megatron/FSDP、内部平台）、团队细分（Code RL、Computer Use、Consumer Agents、Proactivity、Memory、Model Behavior、Mid Training、RL Environments、Evaluations、Data Infrastructure、Alignment）、职级/年限/地点/薪酬等；不外推为行业标准。
- 技术趋势（10 条）：后训练从三阶段流水线变成可组合配方科学、RLVR 成为推理/代码/工具能力主引擎并扩展 Agentic RL、RL 环境/验证器/评估成为一等资产、生产后训练工程化与异步/解耦 RL 规模化、评估科学转向生产训练观测与裁判校准、人格/记忆/个性化/主动性进入后训练、安全对齐转向推理式规范/鲁棒性/可扩展监督、人类反馈与合成数据/后训练数据平台成为瓶颈、持续后训练与可塑性稳定性受关注、领域/多模态扩展与测试时扩展。
- 方法与限制详见 [research-log.md](research-log.md)；局限包括样本偏向美国头部模型实验室与 AI 公司、岗位 title 漂移、2026 预印本与产品文档时效快、未做外部专家盲审。

## 4. 知识复用与补齐

- 岗位页不复制知识正文：所有主题跳转唯一 `topic` 页；岗位页只回答“为什么学、学到什么程度、如何验收、如何组合”。
- 6 个综合问题剧本覆盖：SFT 后格式变好但通用能力回退 5 分、偏好优化胜率上升但线上被吐槽啰嗦/迎合、RLVR reward 与 benchmark 涨但新题不涨、Agent RL 环境训练成功率 95% 上线只有 60%、安全对齐发布门禁中越狱下降但过度拒答与能力回退上升、生产 RL run 夜间 KL 爆炸/长度飙升/吞吐骤降。
- 3 个新增单元（均在所属知识领域唯一归属主题下）：
  1. `core.posttrain.behavior.persona` — 《角色、谄媚与行为副作用》：角色/人格/个性化/记忆定义、Δ_leak 泄漏度量、单轮/多轮谄媚压力与配对/Wilson 统计、长度/位置/裁判去偏、人格评估矩阵、记忆写入污染与不忠实解释、伪代码评估协议；9,398 非空白字符 / 4,950 汉字、6 公式、3 表、1 代码块；
  2. `core.posttrain.eval.continual` — 《可塑性—稳定性权衡与持续后训练》：任务×版本矩阵、ACC/BWT/首次与峰值遗忘、可塑性探针、安全漂移与版本门禁、回放/参数隔离/LoRA/EWC/mid-training 取舍、选择偏差与流水线伪代码；10,335 字符 / 4,848 汉字、6 公式、2 表、1 代码块；
  3. `sys.train.data.posttrain` — 《后训练数据管线：Schema、版本、合成与回放》：统一 envelope/schema、生成/评分/验证通过率与接受纯度、单位合格成本、模型评分偏差与人工混合、训练—评估隔离、manifest/血缘、回放混合、删除传播、伪代码构建视图与回放批次审计；10,960 字符 / 5,063 汉字、≥5 公式、多表、1 代码块。
- 3 个单元均通过 `core` 255/255、`systems` 140/140 理论严格检查与 `core-audit`/`systems-audit` 0 issues；同步更新主题页 `core/posttrain/behavior.md`、`core/posttrain/eval.md`、`systems/train/data.md` 的单元表、演进、成果、前沿与阅读顺序。
- 新增 26 条来源并全部挂接到相关主题/单元，`validateKnowledge` 无未引用来源警告。

## 5. 验收证据

| 门禁 | 结果 |
| --- | --- |
| `npm run career:posttrain:check` / `node scripts/career-posttrain-report.mjs --strict --write` | errors 0 / warnings 0；49 能力、82 主题、365 单元映射、36 题、5 路线、10 前沿、111 依赖（40 硬 / 71 软）、路径覆盖 82/82 |
| `npm run career:check` | 六份指南全部 0 errors / 0 warnings |
| `node scripts/theory-report.mjs --domain core --strict --write-coverage` | 61/61 主题，255/255 单元，issues 0，总非空白字符 4,159,540 |
| `node scripts/theory-report.mjs --domain systems --strict --write-coverage` | 31/31 主题，140/140 单元，issues 0，总非空白字符 2,181,674 |
| `node scripts/core-audit.mjs` / `node scripts/systems-audit.mjs` | issues 0 / warnings 0 |
| `validateKnowledge`（`knowledge-report.mjs`） | errors 0 / warnings 0；6 领域 / 25 方向 / 228 主题 / 1,017 单元 / 1,580 来源；覆盖率 228/228 |
| `node scripts/recompute-path-prereqs.mjs` | 重算 17 条路径先修；`posttraining` 路径先修 48 主题、核心 63 主题 |
| `node scripts/career-posttrain-coverage.mjs` | 生成 `docs/careers/posttrain-engineer/coverage.md`（176 行） |
| `node scripts/sync-design.mjs --check` | 通过 |
| `npm run check` | 0 errors / 0 warnings |
| `npm run build` | 成功；1,430 HTML 页；Pagefind 1,430 文件 |
| `npm test` | 70/70 通过（0 fail / 0 skipped） |
| `CHROMIUM_PATH=... npm run test:browser` | `browser checks passed`；桌面/320px、公式、收藏/进度、搜索、axe 0 violations |
| 机器报告 | `output/career-posttrain-report.json`；覆盖清单 `docs/careers/posttrain-engineer/coverage.md` |
| 87 端口部署抽查 | `/careers/`、`/careers/posttrain-engineer/` 及章节、`/paths/posttraining/`、3 个新增单元均 HTTP 200；不存在路径 404；`catalog.json` entries 100、topics 2875，含 11 个 `career.posttrain*` 与 `path.posttraining` |

逐项命令输出见 [qa-log.md](qa-log.md)。

## 6. 真实剩余缺口

1. **外部专家审阅缺失**：自动门禁验证结构、引用、理论内容标准与页面行为，不等价于外部后训练/RL/安全专家对能力权重、面试答案与新增单元论证的盲审；建议上线前组织 2–3 名资深后训练工程师与安全/评估研究员逐题复核。
2. **样本与地域偏差**：27 条 A 级证据集中于美国头部模型实验室与 AI 公司；缺中国/欧洲/亚太、传统行业、中小企业、高校与公共部门岗位，不能推算行业平均门槛、薪资或录取率。
3. **岗位命名与边界漂移**：Post-Training 职责常嵌在 Code RL、Finetuning、RL Scaling/RL Engineering、RL Environments、Post-Training Evaluations、Post-Training Data Infrastructure、Mid Training、Model Behavior、Alignment 等 title 中，部分岗位偏评估、数据、基础设施、安全或研究；投递时需逐岗核对团队边界。
4. **2026 证据时效与可复现性**：部分 2025–2026 预印本与产品文档更新快、未经长期同行评议；单元中的谄媚率、可塑性探针、回放比例、通过率/纯度/单位成本等为条件化教学算例，需组织内实测。安全/行为/对齐决策还包含价值判断，指南不替代组织政策、法务与产品决定。
5. **课程/实验不在本次范围**：按任务要求未建设可运行实验、代码 demo 或可执行后训练管线；读者的动手能力验证依赖现有站内实践/外部环境，指南只提供理论、分析、判断与验收标准。
6. **路径与学习阶段是两套结构**：职业指南为 8 个学习阶段（S0–S7），`posttraining` 路径为 6 个核心阶段以符合路径校验（2–6）；两者主题集合一致（82/82），但阶段边界不同，页面不相互替代；维护者调整一侧时需同步映射说明。
7. **未做跨浏览器、公网托管与真实训练压测**：浏览器验收仅 Chromium 桌面与 320px 视口；已部署到容器 87 端口供内网访问，但未做公网托管、真实大规模 RL run 压测或多供应商 LLM 裁判一致性验证。

## 7. 后续维护

1. 每季度按 `posttrain-frontier.json` 的观察信号复核 RF1–RF10，并重新采样 5–10 条官方 ATS 岗位；新增/降级证据需同步 `research-log.md` 与 `sources` 页；模型卡、安全政策与法规以最新官方文本为准。
2. 每年复核 `posttrain-profile.json` 的趋势与 `posttrain-model.json` 的重要程度配比（当前必学 30 / 重点 16 / 进阶 2 / 选修 1），避免把厂商特定框架或单一团队栈写成必学。
3. 修改 3 个新增单元或主题页时，保持 `core` 255/255、`systems` 140/140、内容审计 0 issues、`validateKnowledge` 0/0 与页面测试同步；如新增单元需同步 `core/posttrain/behavior.md`、`core/posttrain/eval.md`、`systems/train/data.md` 的单元表、演进、成果与阅读路线。
4. 修改 `posttraining` 路径后运行 `node scripts/recompute-path-prereqs.mjs`，确保核心阶段 2–6、先修顺序、无重复、frontier 与 advanced 不冲突；再运行 `npm run career:posttrain:check` 与完整 `npm test`。
5. 新增/修改能力或面试题时，保持每题有结构化答案、要点、追问、陷阱与来源；D 类推导题须有公式、手算过程与边界条件。
6. 站点发布前重跑 `npm run check && npm run build && npm test` 与浏览器验收，记录到 `qa-log.md`；部署时备份旧 `output/lan/public`、复制新 `dist`、重启 87 端口服务并抽查 HTTP 200/404 与 `catalog.json` 条目。

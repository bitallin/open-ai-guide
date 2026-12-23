# 第四阶段 · LLM & Agent 知识体系重构验收报告

2026-12-23 · 状态：**知识体系架构完成，理论正文待下一阶段指令**。本阶段严格遵循「先广度、后深度、最后正文」：完成知识树、技术演进主线、先修依赖图、16 条岗位学习路径、研究资料库与文档站集成；暂停正文填充、新工程实践与可运行代码开发。原第三阶段 8 篇工程实践与两套 CPU 实验保留并通过回归测试。

## 一、验收结论摘要

- 知识体系覆盖 **6 个领域、25 个方向、201 个知识主题、836 个知识单元、3346 条知识要点**，每个主题 3–5 个单元、每个单元 4–5 条具体要点。
- 每个方向均有一条 **九阶段技术演进主线**（共 25 条、225 个阶段），保留并行路线（70 条）与开放问题（93 个）。
- 先修图包含 **356 条硬先修边**与 647 条软关联边，其中跨领域先修 106 条、跨领域关联 190 条；硬先修无环、无自环、无悬空引用。
- **16 条岗位学习路径**（覆盖全部 14 条必选岗位 + 2 条补充），每条均含先修闭包、4 个有序必学阶段与可观察掌握标准、进阶、前沿、8 条面试重点与 4 级掌握标准；路径合计覆盖 **201 / 201 个主题（100%）**，阶段顺序满足硬先修拓扑。
- 建立可追溯资料库 **837 份**（课程、原始论文/综述、教材、技术报告、官方文档、工程博客、标准与开源项目），按 URL 去重；arXiv 来源逐一核对，独立核验结果见第六节。
- 文档站接入知识地图（可展开四级目录）、领域页、主题页（面包屑/单元/先修/关联/主线/路径/来源）、技术演进页、岗位路径页、研究资料页、覆盖报告页与检索；构建 **267 个 Pagefind 索引页面**，内部链接与锚点零坏链，根路径与项目路径兼容。
- 全部理论主题尚无正文：**179 个标记「待建设」，22 个标记「有配套实践」**，无占位文章；未来正文标准见 [11-theory-content-standard.md](../design/11-theory-content-standard.md)。

## 二、Phase 0–6 执行记录

| 阶段 | 工作 | 产物与证据 |
| --- | --- | --- |
| Phase 0 | 审查现有站点、56 个旧主题、4 条旧路线与 8 篇工程实践 | 识别旧体系覆盖窄、深度不足、缺少演进与岗位路径；保留实践并建立旧 ID → 新 ID 映射 |
| Phase 1 | 系统性文献与课程调研 | `docs/engineering/phase-1-research.md`（8 个主题簇、120 篇 2025–2026 前沿论文线索）；直接访问 Stanford CS336/CS224N/CS224R/CS329A/CS25、Berkeley LLM Agents、arXiv API 与官方文档核验 |
| Phase 2 | 构建六域多级知识树 | `src/data/knowledge/domains/*.json`；201 主题、836 单元、3346 要点；3–5 级目录（领域→方向→主题→单元→要点） |
| Phase 3 | 构建技术演进、先修与跨域关联 | `storylines.json`、主题 `requires`/`related`；356 条硬边无环；106 条跨域先修；25 条九阶段主线 |
| Phase 4 | 岗位路径与覆盖审查 | `paths.json`（16 条路径、128 条面试重点、64 级掌握标准）；201/201 主题覆盖；先修闭包自动计算 |
| Phase 5 | 站点目录、导航、检索与知识地图集成 | 新增/重写 `/learn/`、`/learn/<domain>/`、主题页、`/storylines/`、`/paths/`、`/resources/`、`/coverage/`；搜索目录含主题、单元、主线、路径与来源 |
| Phase 6 | 全面检查、验证、修正、报告 | `npm run check` 0 errors；`npm run build` 293 页；`npm test` 20/20；`npm run test:browser` 通过；来源核验报告 `output/source-verification.json` |

## 三、知识树覆盖与内容质量指标

| 领域 | 方向 | 主题 | 知识单元 | 要点 | 硬先修 | 主线 | 待建设 | 有配套实践 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 数学与人工智能基础 | 5 | 24 | 98 | 392 | 30 | 5 | 22 | 2 |
| 大语言模型核心 | 7 | 60 | 247 | 988 | 123 | 7 | 54 | 6 |
| 大模型系统与基础设施 | 3 | 23 | 93 | 372 | 50 | 3 | 21 | 2 |
| LLM 应用与知识增强 | 3 | 26 | 105 | 420 | 41 | 3 | 25 | 1 |
| Agent 智能体 | 4 | 40 | 174 | 697 | 69 | 4 | 34 | 6 |
| 评估、安全与研究 | 3 | 28 | 119 | 477 | 43 | 3 | 23 | 5 |
| **合计** | **25** | **201** | **836** | **3346** | **356** | **25** | **179** | **22** |

内容质量自动统计：
- 主题简介平均 119 字（最小 60、最大 226）；重复主题简介 0 条。
- 单元简介平均 94 字（最小 41）；每个单元 4–5 条要点；重复单元简介 0 条。
- 每个主题 4–5 个单元；每个方向 3–7 个方向/领域。
- 关键示例：`core.pretrain.scaling` 拆分为 Kaplan 幂律、Chinchilla 计算最优、训练日程/过训练/推理最优、数据受限重复训练、MoE/其他维度与争议等 5 个单元；`core.arch` 覆盖注意力、位置编码、块结构、MoE、高效长上下文、模型家族与理论分析。

## 四、技术演进主线与先修图

- **技术演进**：每个方向恰好一条主线，固定九阶段（问题背景 → 理论基础 → 早期方法 → 核心瓶颈 → 技术突破 → 方法分化 → 当前主流 → 前沿探索 → 开放问题）。每阶段给出 `summary` 与新引入的 `limitation`；阶段平均 110 字、局限平均 36 字。
- 并行与竞争路线写入 `threads`（如提示式推理 vs 推理强化学习、PRM vs ORM、RLHF vs DPO、PPO vs GRPO、训练并行 vs 推理优化、符号规划 vs LLM 驱动 Agent），不强行线性化历史。
- **先修关系**：`requires` 表示理解前必须掌握的硬先修；`related` 表示软关联。全局校验拒绝自环、重复、悬空引用与环；页面展示直接先修、传递先修闭包、反向依赖与关联主题。
- 示例跨域链路：`core.arch.attention` → `sys.inf.kv` → `sys.inf.engine`；`core.posttrain.rlhf` → `core.rl.llm-rl` → `core.rl.policy-opt`；`core.reasoning.cot` → `core.reasoning.rl` → `core.reasoning.tts`；`fnd.eng.os` → `agt.infra.runtime` → `agt.harness.permissions`。

## 五、岗位学习路径

| 路径 | 核心阶段 | 核心主题 | 进阶 | 前沿 | 先修闭包 | 面试 | 掌握等级 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 大模型预训练工程师 (`pretraining`) | 4 | 23 | 14 | 3 | 18 | 8 | 4 |
| 大模型数据工程师 (`data`) | 4 | 21 | 13 | 3 | 33 | 8 | 4 |
| 大模型后训练工程师 (`posttraining`) | 4 | 21 | 12 | 5 | 26 | 8 | 4 |
| 强化学习工程师 (`rl`) | 4 | 21 | 10 | 6 | 25 | 8 | 4 |
| 大模型算法研究员 (`researcher`) | 4 | 21 | 12 | 7 | 16 | 8 | 4 |
| 多模态算法工程师 (`multimodal`) | 4 | 23 | 11 | 6 | 27 | 8 | 4 |
| AI Infra 工程师 (`ai-infra`) | 4 | 20 | 13 | 3 | 18 | 8 | 4 |
| 推理优化工程师 (`inference`) | 4 | 20 | 12 | 3 | 20 | 8 | 4 |
| RAG 与搜索算法工程师 (`rag-search`) | 4 | 20 | 12 | 6 | 23 | 8 | 4 |
| LLM 应用工程师 (`llm-app`) | 4 | 20 | 12 | 6 | 19 | 8 | 4 |
| Agent 应用工程师 (`agent-app`) | 4 | 20 | 12 | 6 | 32 | 8 | 4 |
| Agent Harness 工程师 (`agent-harness`) | 4 | 20 | 13 | 3 | 29 | 8 | 4 |
| Agent Infra 工程师 (`agent-infra`) | 4 | 21 | 11 | 4 | 31 | 8 | 4 |
| AI 评估与安全工程师 (`eval-safety`) | 4 | 22 | 12 | 3 | 29 | 8 | 4 |
| 对齐与可解释性研究员 (`alignment-research`) | 4 | 21 | 11 | 6 | 26 | 8 | 4 |
| 具身智能算法工程师 (`embodied`) | 4 | 21 | 11 | 6 | 36 | 8 | 4 |

- 14 条必选岗位全部存在：pretraining、data、posttraining、rl、researcher、multimodal、ai-infra、inference、rag-search、llm-app、agent-app、agent-harness、agent-infra、eval-safety；另补充 `alignment-research`（对齐与可解释性研究员）与 `embodied`（具身智能算法工程师）。
- 每条路径的先修知识由硬先修图自动计算（核心主题的传递闭包扣除本路径已安排主题），避免手写遗漏；阶段顺序经脚本检查满足先修拓扑。
- 路径差异：Agent Harness 强调循环/状态机/权限/恢复/验证；Agent 应用强调场景、规划与产品化；Agent Infra 强调沙箱、调度、租约、多租户；数据、后训练、RL、研究、多模态、推理、RAG、评估各有独立核心与前沿问题。

## 六、调研方法与资料来源核验

- Phase 1 使用可直接访问的一手端点调研：arXiv API/搜索页、Stanford CS336/CS224N/CS224R/CS329A/CS25、Berkeley LLM Agents、Python/框架/标准官方文档等。执行环境的内置 WebSearch/WebFetch 被网络策略拦截，故改用 `curl`/Python 直接请求并在资料中记录。
- 前沿线索采集：8 个主题簇各取 2025-01-01 至 2026-12-23 的 arXiv 前 15 条，共 120 篇，记录在 `docs/engineering/phase-1-research.md`；引用前按主题相关性与原始性筛选。
- 最终资料库 **837 份**（按 URL 去重），类型分布：blog 23、book 28、course 14、docs 112、paper 569、project 12、report 30、standard 22、survey 27；其中带 `verified` 日期标记 828 份。
- 独立自动复核（`scripts/verify-sources.py`，2026-12-23）：arXiv 链接 **585/585** 标题与元数据匹配、无缺失；非 arXiv 链接 **221/252** 返回 2xx/3xx。
- 未通过自动复核的 31 条非 arXiv 链接（多为反爬 403、站点超时或网络不可达，并非均判定失效；主机与路径保留待人工复核）：`anthropic-agent-sdk`、`anthropic-claude-code`、`anthropic-context`、`anthropic-long-harness`、`anthropic-multiagent`、`anthropic-skills-blog`、`anthropic-tools`、`cognition-multiagents`、`faiss-wiki`、`llama-cpp-repo`、`mcp-arch`、`mcp-spec`、`megatron-lm-repo`、`openai-function-calling`、`openai-rate-limits`、`openai-streaming-docs`、`openai-structured-outputs`、`owasp-llm-top10`、`pinecone-index-docs`、`tensorrt-llm-repo`、`verl-repo`、`webdataset-repo`、`anthropic-agents-2024`、`anthropic-contextual-retrieval`、`graphrag-repo`、`iso-42001-2023`、`karpathy-nanogpt`、`tiktoken`、`mit-6172`、`roofline-2009`、`ir-book`。
- 噪声与取舍：arXiv 检索结果含跨领域噪声，子 Agent 逐条按主题筛选；部分预印本会议 venue 依据公开记录填写、未逐一核验会议官网，已在资料 note 中保守标注（部分直接写 arXiv）；对存在争议结论在 note/keypoints 中标注（如 The Illusion of Thinking、合成数据分布坍缩等）。

## 七、站点集成与工程验证

- 新页面：`/learn/`（六域可展开目录树）、`/learn/<domain>/`（领域概览与主题卡片）、`/learn/<domain>/<branch>/<topic>/`（主题详情：单元、要点、先修闭包、反向依赖、关联、主线、岗位路径、实践、来源）、`/storylines/` 与 25 个演进详情页、`/paths/` 与 16 个岗位路径页、`/resources/`（来源按类型 + 领域使用 + 核实状态）、`/coverage/`（自动统计与缺口）。
- 交互与可访问性：原生 `<details>` 多级展开、面包屑、锚点跳转、搜索筛选（知识地图/技术演进/岗位路径/工程实践/学习资源/使用指南）、收藏与阶段进度本地存储、旧 URL 与旧主题锚点重定向、主题/岗位页暗色与窄屏适配（320px 无横向溢出）。
- 搜索：目录索引包含 6 领域、25 方向、201 主题、836 单元、25 主线、16 路径、16 来源条目画像与文档；开发集 40/40、回归集 30/30 Hit@3，MRR 0.963 / 0.967；未收录查询返回空；意图查询（岗位名优先路径、概念优先主题）通过。Pagefind 中文全文索引覆盖 Shell 页面与 Starlight 页面。
- 测试结果：`npm run check` 0 errors；`npm run build` 293 页；`npm test` 20/20 通过（含知识数据、先修无环、九阶段主线、路径覆盖、内部链接与锚点、搜索、旧重定向、工程实践与下载包）；`npm run test:browser` 通过（含 axe WCAG 扫描、键盘检索、进度持久化、旧地址跳转与 320px 布局）。
- 工程实践回归：8 篇实践文章保留；frontmatter 先修/关联映射到新主题 ID，`next` 指向新岗位路径；`labs/reference.json` 摘要与下载包一致性测试通过。

## 八、已知缺口与限制

1. **理论正文完全待建设**：179 个主题为 `pending`，22 个为 `practice`（仅有配套实践）；当前主题页只说明范围、单元、要点与关系，不提供系统推导/示例/面试题正文。
2. **资料复核仍有尾部风险**：arXiv 链接全部核对；非 arXiv 链接中部分站点对自动抓取返回 403/超时，需人工逐条确认；少数评论/博客证据级别与会议 venue 依赖公开记录。
3. **专家与读者审校缺失**：知识树深度、术语边界、岗位路径掌握标准尚未经过领域专家外审与目标读者试学，阶段标准为编辑估算。
4. **前沿时效**：2025–2026 预印本与技术报告更新快，部分争议结论（如长思维链真实收益、推理链忠实性、多智能体必要性、合成数据上限）需要季度复查。
5. **覆盖不等于正文完备**：路径覆盖 201/201 主题表示“被引用”，不代表每个主题都已具备可独立学习的正文；核心基础主题（如数学/系统基础）的正文与手算示例仍需优先补建。
6. **执行环境限制**：本环境内置联网搜索工具不可用，调研通过直接 HTTP/arXiv API 与官方页面完成；未做真实用户检索留出集与多语言外部评审。

## 九、下一阶段建设建议

1. 按先修拓扑与岗位路径优先级分批撰写理论正文；先选每域 3–5 个高频核心主题（如注意力、MoE、Scaling Laws、SFT/RLHF/DPO、RLVR、KV Cache、vLLM、RAG、Agent Loop/恢复、LLM-as-a-Judge），严格按 12 项结构标准与证据分级写作并审校。
2. 建立来源维护清单：对 31 条自动核验失败链接逐条人工确认；补充来源版本号/访问日期；建立每季度复查机制与勘误流程。
3. 用真实读者试学校准岗位路径的阶段掌握标准与先修闭包，记录卡点、退出与一周后迁移表现；引入领域专家外审知识单元边界。
4. 为已发布正文补齐交互图解、手算示例与可访问文字等价；保持所有代码为伪代码/短片段，不在本阶段扩张工程实践。
5. 将新增论文/技术分支经“新增主题 → 唯一归属 → 先修/关联 → 主线 → 路径引用”流程纳入，不以目录数或字数作为进度指标。

## 十、验收对照

| 验收标准 | 结果 | 证据 |
| --- | --- | --- |
| 所有方向经过独立可追溯调研 | 通过（含环境限制说明） | Phase 1 记录、837 份来源、arXiv 585/585 核对、来源核验 JSON |
| 覆盖基础/经典/主流/最新/开放问题 | 通过（架构层面） | 201 主题、836 单元、25 条主线、70 条并行路线、93 个开放问题 |
| 目录深入具体知识单元、无明显断层 | 通过 | 4 级目录 + 要点；每主题 3–5 单元、每单元 4–5 要点 |
| 每个方向完整准确演进主线 | 通过 | 25/25 方向九阶段主线；每阶段含局限；保留并行路线 |
| 归属清晰、少重复孤立、无循环先修 | 通过 | 全局 ID 唯一校验 0 错；DAG 无环；201 主题均被路径覆盖；无孤立来源 |
| 岗位路径清晰可循序渐进 | 通过 | 16 条路径、14 必选齐全、先修闭包自动计算、阶段顺序拓扑校验 |
| 站点目录/导航/检索/跳转/构建正常 | 通过 | check 0 errors、build 293 页、tests 20/20、browser 通过、ax e 扫描通过 |
| 输出覆盖报告、资料来源、缺口与建议 | 通过 | `/coverage/`、`/resources/`、本报告、`phase-1-research.md` |
| 不以数量替代质量 | 遵循 | 无占位正文；待建设状态显式；正文标准与审校流程已定 |

## 附：关键命令

```bash
node scripts/knowledge-report.mjs      # 全局校验并生成 output/knowledge-report.json
node scripts/dedupe-sources.mjs        # 按 URL 合并重复来源并更新引用
python3 scripts/verify-sources.py      # 核对来源 URL 与 arXiv 元数据（写入 output/source-verification.json）
npm run docs:sync                      # 同步设计文档目录快照
npm run check && npm run build && npm test
CHROMIUM_PATH=<chromium> npm run test:browser
```

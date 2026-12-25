# 写作简报 · 深度研究 Agent（Deep Research）

- 主题 ID：`agt.harness.research`
- 所属方向：`agt.harness` · Agent Harness
- 主题页文件：`src/content/handbook/agents/harness/research.md`
- 单元目录：`src/content/handbook/agents/harness/research/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.harness.loop, agt.harness.tools, agt.harness.context
- 相关主题：app.rag.agentic, app.rag.eval, agt.harness.eval, agt.found.planning
- 方向调研笔记：`docs/agents-theory/research/agt.harness.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

深度研究 Agent 把开放式问题拆解为计划、搜索、浏览、证据整理与报告合成，跨多轮工具调用与长上下文完成小时级信息任务；本主题覆盖计划-搜索-阅读循环、开放网络证据收集、引用绑定与报告合成、以及深度研究专用评测与 RL 训练，区别于一次性 RAG 与通用单任务 harness。

## 本模块知识单元（按顺序写独立文件）

### 1. 计划-搜索-阅读-综合循环（`agt.harness.research.loop`）
- 文件：`src/content/handbook/agents/harness/research/loop.md`
- order：1
- 摘要：深度研究 harness 先把开放问题转为研究计划，再迭代生成查询、调用搜索与网页阅读工具、抽取并归档证据，依据缺口决定继续或停止，最后综合为带引用的长报告。
- 必须覆盖的要点：
  - 循环阶段：澄清与规划 → 查询生成 → 搜索/抓取/阅读 → 证据抽取 → 缺口判断 → 分节综合
  - 查询改写与多跳扩展；依据预算、边际信息增益与覆盖缺口决定何时停止
  - 搜索 API、网页阅读、代码/表格工具与并行探索的组合
  - 证据表外置（来源、日期、片段、去重），压缩后仍可回溯
  - 搜索预算、延迟与 token 成本统一记账，避免无限探索
- 绑定来源 ID：deep-research-agents-roadmap-2025、search-o1-2025、deepresearcher-2025、webthinker-2025、webresearcher-2025

### 2. 开放网络检索与证据收集（`agt.harness.research.browse`）
- 文件：`src/content/handbook/agents/harness/research/browse.md`
- order：2
- 摘要：搜索 API 负责候选发现，浏览器负责动态页面、登录与多步交互；查询构造、来源甄别、正文抽取与证据归档共同决定研究证据的质量与可核验性。
- 必须覆盖的要点：
  - 搜索 API 与浏览器渲染/抓取互补；JS 页面、登录与反爬需真实浏览
  - 查询分解与改写、多跳追踪；避免只读 snippet 导致证据缺失
  - 来源质量、时效与冲突标注；保存 URL、抓取时间与引用原文
  - 并行搜索/抓取、去重与页面缓存；失败与限流需可恢复
  - 难找事实型任务（BrowseComp 式）考验持久搜索与创造性查询
- 绑定来源 ID：browsecomp-2025、websailor-2025、webdancer-2025、search-r1-2025

### 3. 报告合成、引用与忠实性（`agt.harness.research.synthesis`）
- 文件：`src/content/handbook/agents/harness/research/synthesis.md`
- order：3
- 摘要：将分散证据组织为结构化长报告，并为关键论断绑定可追溯引用；需要主张分解、引用绑定、事实一致性校验与冲突/不确定性表达。
- 必须覆盖的要点：
  - 先大纲/证据表再写作，维护段落-证据-来源映射
  - 引用绑定到具体主张与来源片段，区分直接支持、间接支持与推断
  - 引用后验校验（CiteGuard 式）与事实一致性检查，剔除不支持引用
  - 冲突证据与时间敏感性显式披露；不确定性与覆盖边界写入报告
  - 长报告分节起草、迭代修订与评审，控制单次上下文占用
- 绑定来源 ID：deepresearch-bench-2025、deepresearch-bench-ii-2026、citeguard-2025、tongyi-deepresearch-2025

### 4. 深度研究评测与训练（`agt.harness.research.eval`）
- 文件：`src/content/handbook/agents/harness/research/eval.md`
- order：4
- 摘要：深度研究缺少唯一标准答案，评测需同时衡量事实正确性、覆盖度、引用可信度与报告质量；训练侧以检索环境中的 RL 学习查询与综合策略，并警惕数据污染。
- 必须覆盖的要点：
  - 基准分工：BrowseComp 考难找事实与持久浏览；DeepResearch Bench/II 考报告质量、引用与 rubric 诊断
  - 指标：答案正确、主张支持率、引用精确率/召回率、覆盖与深度
  - LLM-as-judge 需任务 rubric、人工抽检与偏差校准
  - RL/agentic training：结果奖励与过程奖励、真实搜索环境、工具调用成本
  - 网络动态、数据污染与模型记忆影响可比性，需去污染与动态任务
- 绑定来源 ID：browsecomp-2025、deepresearch-bench-2025、deepresearch-bench-ii-2026、tongyi-deepresearch-2025、deepresearcher-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `deep-research-agents-roadmap-2025` · paper · 2025 · Deep Research Agents: A Systematic Examination And Roadmap — Yuxuan Huang, Yihang Chen, Haozheng Zhang et al.；综述/预印本；深度研究 Agent 的系统分类与研究路线 https://arxiv.org/abs/2506.18096v2
- `browsecomp-2025` · paper · 2025 · BrowseComp: A Simple Yet Challenging Benchmark for Browsing Agents — Jason Wei, Zhiqing Sun, Spencer Papay et al.；预印本/OpenAI 基准；1,266 道难找事实型浏览题，强调持久多跳检索与短答案可验证 https://arxiv.org/abs/2504.12516v1
- `deepresearch-bench-2025` · paper · 2025 · DeepResearch Bench: A Comprehensive Benchmark for Deep Research Agents — Mingxuan Du, Benfeng Xu, Chiwei Zhu et al.；预印本/基准；面向深度研究 Agent 的多步检索、综合与引用丰富报告评估 https://arxiv.org/abs/2506.11763v1
- `tongyi-deepresearch-2025` · paper · 2025 · Tongyi DeepResearch Technical Report —  Tongyi DeepResearch Team, Baixuan Li, Bo Zhang et al.；技术报告；面向长程信息搜寻的深度研究 agentic LLM https://arxiv.org/abs/2510.24701v3

单元绑定来源：
- `browsecomp-2025` · paper · 2025 · BrowseComp: A Simple Yet Challenging Benchmark for Browsing Agents — Jason Wei, Zhiqing Sun, Spencer Papay et al.；预印本/OpenAI 基准；1,266 道难找事实型浏览题，强调持久多跳检索与短答案可验证 https://arxiv.org/abs/2504.12516v1
- `citeguard-2025` · paper · 2025 · CiteGuard: Faithful Citation Attribution for LLMs via Retrieval-Augmented Validation — Yee Man Choi, Xuehang Guo, Yi R. Fung et al.；预印本；引用后验校验 https://arxiv.org/abs/2510.17853v4
- `deep-research-agents-roadmap-2025` · paper · 2025 · Deep Research Agents: A Systematic Examination And Roadmap — Yuxuan Huang, Yihang Chen, Haozheng Zhang et al.；综述/预印本；深度研究 Agent 的系统分类与研究路线 https://arxiv.org/abs/2506.18096v2
- `deepresearch-bench-2025` · paper · 2025 · DeepResearch Bench: A Comprehensive Benchmark for Deep Research Agents — Mingxuan Du, Benfeng Xu, Chiwei Zhu et al.；预印本/基准；面向深度研究 Agent 的多步检索、综合与引用丰富报告评估 https://arxiv.org/abs/2506.11763v1
- `deepresearch-bench-ii-2026` · paper · 2026 · DeepResearch Bench II: Diagnosing Deep Research Agents via Rubrics from Expert Reports — Ruizhe Li, Mingxuan Du, Benfeng Xu et al.；预印本/基准；基于专家报告 rubric 诊断深度研究 Agent https://arxiv.org/abs/2601.08536v3
- `deepresearcher-2025` · paper · 2025 · DeepResearcher: Scaling Deep Research via Reinforcement Learning in Real-world Environments — Yuxiang Zheng, Dayuan Fu, Xiangkun Hu et al.；同行评议（EMNLP 2025；arXiv 2025）；真实环境 RL 深度研究 https://arxiv.org/abs/2504.03160v4
- `search-o1-2025` · paper · 2025 · Search-o1: Agentic Search-Enhanced Large Reasoning Models — Li et al.；同行评议（EMNLP 2025；arXiv 2025）；推理模型按需触发搜索 https://arxiv.org/abs/2501.05366
- `search-r1-2025` · paper · 2025 · Search-R1: Training LLMs to Reason and Leverage Search Engines with Reinforcement Learning — Jin et al.；同行评议（COLM 2025）；RL 训练搜索交互策略 https://arxiv.org/abs/2503.09516
- `tongyi-deepresearch-2025` · paper · 2025 · Tongyi DeepResearch Technical Report —  Tongyi DeepResearch Team, Baixuan Li, Bo Zhang et al.；技术报告；面向长程信息搜寻的深度研究 agentic LLM https://arxiv.org/abs/2510.24701v3
- `webdancer-2025` · paper · 2025 · WebDancer: Towards Autonomous Information Seeking Agency — Jialong Wu, Baixuan Li, Runnan Fang et al.；预印本；自主信息搜寻 Agent https://arxiv.org/abs/2505.22648v3
- `webresearcher-2025` · paper · 2025 · WebResearcher: Unleashing unbounded reasoning capability in Long-Horizon Agents — Zile Qiao, Guoxin Chen, Xuanzhong Chen et al.；预印本；长程研究 Agent 的推理能力扩展 https://arxiv.org/abs/2509.13309v2
- `websailor-2025` · paper · 2025 · WebSailor: Navigating Super-human Reasoning for Web Agent — Kuan Li, Zhongwang Zhang, Huifeng Yin et al.；预印本；面向高难网页任务的 Web Agent https://arxiv.org/abs/2507.02592v1
- `webthinker-2025` · paper · 2025 · WebThinker: Empowering Large Reasoning Models with Deep Research Capability — Xiaoxi Li, Jiajie Jin, Guanting Dong et al.；同行评议（NeurIPS 2025）；赋予大推理模型深度研究能力 https://arxiv.org/abs/2504.21776v2

## 技术演进上下文

- 阶段「当前主流」：当前主流 harness 组合事件循环或状态机、按需工具目录、上下文压缩与工件、权限审批、检查点与验证器；Coding Agent 在 SWE-bench 等任务上成为代表性落地形态。（局限：评测仍集中于终态成功率，可靠性、成本与长任务一致性覆盖不足。）
- 阶段「前沿探索」：前沿包括代码模式工具调用与 MCP 网关、自动合成与演化 harness、协议化互操作（MCP、A2A、Skills）、轨迹级评估与错误定位（TRAIL），以及带故障注入的恢复测试。（局限：新协议与自动 harness 带来新的供应链、权限与可观测性挑战。）

## 岗位路径出现位置

- LLM 应用工程师（`llm-app`）：进阶 · Agent 化改造
- Agent 应用工程师（`agent-app`）：进阶 · 深度研究与实时交互 Agent
- Agent Harness 工程师（`agent-harness`）：核心阶段 · 领域 Harness 与委派

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

# 写作简报 · 上下文工程

- 主题 ID：`app.prompt.context`
- 所属方向：`app.prompt` · Prompt Engineering 与 Context Engineering
- 主题页文件：`src/content/handbook/apps/prompt/context.md`
- 单元目录：`src/content/handbook/apps/prompt/context/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：app.prompt.basics
- 相关主题：app.prompt.reasoning, app.rag.arch, sys.inf.kv, agt.harness.context
- 方向调研笔记：`docs/apps-theory/research/app.prompt.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

上下文工程把有限窗口视为预算资源，研究在何处放入指令、证据、工具输出与历史，以及如何压缩、裁剪与缓存；核心张力是信息完整性与位置偏置、成本延迟之间的权衡。

## 本模块知识单元（按顺序写独立文件）

### 1. 上下文窗口与预算分配（`app.prompt.context.window`）
- 文件：`src/content/handbook/apps/prompt/context/window.md`
- order：1
- 摘要：上下文窗口是硬容量约束，需要为系统提示、用户输入、检索证据、工具结果与输出版位预留预算，并监控实际占用。
- 必须覆盖的要点：
  - 窗口上限同时约束输入与输出，长输出任务需倒推可用证据空间
  - 按任务阶段做 token 预算表：指令、检索、历史、草稿与最终答案各占配额
  - 超窗时优先压缩历史与冗余证据，而非删除安全规则和用户约束
  - 统计 p95 长度与截断率，避免长尾请求静默丢失关键材料
  - 窗口上限不等于有效利用率；长上下文的检索与推理性能随长度、干扰与任务类型下降，需按任务实测有效预算
- 绑定来源 ID：anthropic-context-windows、anthropic-context、ruler-2024、nolima-2025、longcontext-survey-2025

### 2. 位置效应与 Lost in the Middle（`app.prompt.context.position`）
- 文件：`src/content/handbook/apps/prompt/context/position.md`
- order：2
- 摘要：模型对上下文中信息的利用并不均匀，开头与结尾更易被注意，长上下文中间的证据常被忽略，形成中间丢失现象。
- 必须覆盖的要点：
  - Lost in the Middle 发现关键文档位于长上下文中间时准确率显著下降
  - 相似干扰文档越多，检索证据被淹没的风险越高，需控制噪声比例
  - 将最关键证据放在首尾、按相关性排序并显式编号可缓解位置偏置
  - 长上下文不是越长越好，需用位置扰动测试模型的实际利用能力
  - RULER 与 NoLiMa 表明真实任务的位置利用更复杂，模型可能依赖字面匹配而非真正理解，关键证据仍应放在显眼位置
- 绑定来源 ID：lost-middle-2023、anthropic-context、ruler-2024、nolima-2025、chroma-context-rot

### 3. 压缩、裁剪与记忆卸载（`app.prompt.context.compression`）
- 文件：`src/content/handbook/apps/prompt/context/compression.md`
- order：3
- 摘要：上下文压缩通过摘要、token 级剪枝与结构化笔记降低占用，把长期历史卸载到外部存储，再按需召回。
- 必须覆盖的要点：
  - LLMLingua 用小模型估计 token 信息量并删除低价值片段，实现高倍压缩
  - LongLLMlingua 针对长文档问答先重排再压缩，缓解位置偏置与成本
  - 摘要压缩会引入失真，关键数字、引用与约束应保留原文或校验字段
  - 历史对话可转入外部记忆与工件，主上下文只保留索引和近期状态
  - 上下文压缩与摘要需保留约束、数字与引用；ACON 等以反馈优化压缩策略，仍须按任务校准失真
- 绑定来源 ID：llmlingua-2023、longllmlingua-2023、acon-2025、chroma-context-rot、manus-context-2025

### 4. RAG 与长上下文的取舍（`app.prompt.context.rag-vs-long`）
- 文件：`src/content/handbook/apps/prompt/context/rag-vs-long.md`
- order：4
- 摘要：长上下文可直接放入原始材料，RAG 则先筛选再放入；二者在成本、延迟、召回率与可更新性上各有取舍，实践中常混合使用。
- 必须覆盖的要点：
  - 长上下文省去检索器，但 token 成本与首 token 延迟随长度上升
  - RAG 降低输入成本并支持频繁更新与权限过滤，但受召回质量瓶颈约束
  - 混合方案先用检索筛选候选，再以长上下文承载关键章节或完整文档
  - 选择需按查询分布、语料规模与延迟 SLO 做 A/B，而非押注单一范式
  - 长上下文不是 RAG 的免费替代：二者在成本、延迟、位置效应与可更新性上互补，常以检索筛选证据再用长上下文承载
- 绑定来源 ID：rag-longcontext-2024、in-defense-rag-2024、longcontext-survey-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `anthropic-context` · blog · 2025 · Effective context engineering for AI agents — Anthropic；工程博客（一手）；上下文预算、压缩与工件 https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
- `lost-middle-2023` · paper · 2023 · Lost in the Middle: How Language Models Use Long Contexts — Liu et al.；同行评议；长上下文位置偏置证据 https://arxiv.org/abs/2307.03172
- `rag-longcontext-2024` · paper · 2024 · Retrieval Augmented Generation or Long-Context LLMs? A Comprehensive Study and Hybrid Approach — Li et al.；同行评议；RAG 与长上下文系统比较及混合方案 https://arxiv.org/abs/2407.16833
- `ruler-2024` · paper · 2024 · RULER: What's the Real Context Size of Your Long-Context Language Models? — Cheng-Ping Hsieh, Simeng Sun, Samuel Kriman et al.；同行评议（COLM 2024）；长上下文真实利用率评测 https://arxiv.org/abs/2404.06654v3
- `nolima-2025` · paper · 2025 · NoLiMa: Long-Context Evaluation Beyond Literal Matching — Ali Modarressi, Hanieh Deilamsalehy, Franck Dernoncourt et al.；同行评议（ICML 2025）；非字面匹配长上下文评测 https://arxiv.org/abs/2502.05167v3
- `chroma-context-rot` · report · 2025 · Context Rot: How Increasing Input Tokens Impacts LLM Performance — Chroma Research；技术报告；长上下文性能衰退的实证 https://research.trychroma.com/context-rot
- `acon-2025` · paper · 2025 · ACON: Optimizing Context Compression for Long-horizon LLM Agents — Minki Kang, Wei-Ning Chen, Dongge Han et al.；同行评议（ICML 2026）；面向长程 Agent 的上下文压缩优化 https://arxiv.org/abs/2510.00615v3
- `longcontext-survey-2025` · survey · 2025 · A Comprehensive Survey on Long Context Language Modeling — Jiaheng Liu, Dawei Zhu, Zhiqi Bai et al.；综述；长上下文语言建模 https://arxiv.org/abs/2503.17407v2
- `manus-context-2025` · blog · 2025 · Context Engineering for AI Agents: Lessons from Building Manus — Manus；工程博客（一手）；KV-cache 命中、工具遮蔽、文件系统记忆与错误保留 https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus

单元绑定来源：
- `acon-2025` · paper · 2025 · ACON: Optimizing Context Compression for Long-horizon LLM Agents — Minki Kang, Wei-Ning Chen, Dongge Han et al.；同行评议（ICML 2026）；面向长程 Agent 的上下文压缩优化 https://arxiv.org/abs/2510.00615v3
- `anthropic-context` · blog · 2025 · Effective context engineering for AI agents — Anthropic；工程博客（一手）；上下文预算、压缩与工件 https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
- `anthropic-context-windows` · docs · 2025 · Context windows — Anthropic；官方文档；上下文窗口与 token 预算 https://docs.anthropic.com/en/docs/build-with-claude/context-windows
- `chroma-context-rot` · report · 2025 · Context Rot: How Increasing Input Tokens Impacts LLM Performance — Chroma Research；技术报告；长上下文性能衰退的实证 https://research.trychroma.com/context-rot
- `in-defense-rag-2024` · paper · 2024 · In Defense of RAG in the Era of Long-Context Language Models — Tan Yu, Anbang Xu, Rama Akkiraju；预印本；对 RAG 与长上下文路线的辩护与分析 https://arxiv.org/abs/2409.01666
- `llmlingua-2023` · paper · 2023 · LLMLingua: Compressing Prompts for Accelerated Inference of Large Language Models — Jiang et al.；同行评议；提示 token 级压缩 https://arxiv.org/abs/2310.05736
- `longcontext-survey-2025` · survey · 2025 · A Comprehensive Survey on Long Context Language Modeling — Jiaheng Liu, Dawei Zhu, Zhiqi Bai et al.；综述；长上下文语言建模 https://arxiv.org/abs/2503.17407v2
- `longllmlingua-2023` · paper · 2023 · LongLLMLingua: Accelerating and Enhancing LLMs in Long Context Scenarios via Prompt Compression — Jiang et al.；同行评议；长上下文压缩与重排 https://arxiv.org/abs/2310.06839
- `lost-middle-2023` · paper · 2023 · Lost in the Middle: How Language Models Use Long Contexts — Liu et al.；同行评议；长上下文位置偏置证据 https://arxiv.org/abs/2307.03172
- `manus-context-2025` · blog · 2025 · Context Engineering for AI Agents: Lessons from Building Manus — Manus；工程博客（一手）；KV-cache 命中、工具遮蔽、文件系统记忆与错误保留 https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus
- `nolima-2025` · paper · 2025 · NoLiMa: Long-Context Evaluation Beyond Literal Matching — Ali Modarressi, Hanieh Deilamsalehy, Franck Dernoncourt et al.；同行评议（ICML 2025）；非字面匹配长上下文评测 https://arxiv.org/abs/2502.05167v3
- `rag-longcontext-2024` · paper · 2024 · Retrieval Augmented Generation or Long-Context LLMs? A Comprehensive Study and Hybrid Approach — Li et al.；同行评议；RAG 与长上下文系统比较及混合方案 https://arxiv.org/abs/2407.16833
- `ruler-2024` · paper · 2024 · RULER: What's the Real Context Size of Your Long-Context Language Models? — Cheng-Ping Hsieh, Simeng Sun, Samuel Kriman et al.；同行评议（COLM 2024）；长上下文真实利用率评测 https://arxiv.org/abs/2404.06654v3

## 技术演进上下文

- 阶段「核心瓶颈」：当任务进入长上下文、多轮对话与外部数据，信息位置偏置、窗口预算、格式漂移和提示注入成为主要瓶颈；模型对上下文中间证据利用差，单次提示难以可靠完成多步工作。（局限：简单加长上下文与堆叠指令会抬高成本与噪声，且提示层无法解决知识时效、权限与可验证性问题。）
- 阶段「技术突破」：结构化输出、函数调用与受限解码让模型结果可被程序消费；上下文工程把窗口当预算，结合压缩、分段与检索；APE、DSPy 把提示变成可搜索与可编译程序，工作流把单次调用扩展为可校验流程。（局限：受限解码只保语法不保语义，优化与编排引入新组件和失效模式，评测与调试成本上升。）
- 阶段「方法分化」：方法分成几条路线：继续打磨提示与上下文（自动提示、压缩、缓存）、把复杂度交给工作流与工具、或用 RAG 替代无限长上下文；工程上依风险在确定性 workflow 与自主 Agent 之间分工。（局限：路线间缺少统一的成本-质量模型，组件叠加导致延迟、调试与归因困难。）
- 阶段「当前主流」：当前主流是“系统提示 + 少量示例 + 结构化输出与工具调用 + 检索上下文 + 评测门禁”的组合：提示与模型版本被版本化管理，关键链路用确定性编排，失败时回退人工或更强模型。（局限：提示与模型版本强耦合，升级即回归；长尾失败与注入风险仍靠工程兜底，缺乏形式保证。）
- 阶段「前沿探索」：前沿聚焦面向智能体的上下文工程（压缩、记忆、工件与子代理）、长时程上下文管理、自动提示与程序优化、以及提示注入的隔离与形式化防御，并开始量化位置利用与 token 预算。 2025–2026 年的 GEPA 反思式进化、ACON 上下文压缩、CaMeL 设计级隔离与 Context Rot 评测把上下文工程从经验技巧推进到可量化、可防御的系统问题。（局限：自动优化易过拟合评测集，注入防御尚无完备保证，压缩对忠实性与关键细节的影响仍缺稳定验证。）
- 阶段「开放问题」：该领域仍待回答：在固定 token 预算与延迟目标下如何选择指令、示例与证据的配比；长上下文中间信息利用率能否稳定提升；工具可写场景下的注入防御下限；以及工作流与 Agent 的任务边界。 2025 年后还须在真实 token 预算与推理模型条件下回答：自动优化如何避免过拟合评测器、上下文压缩如何保持引用忠实、以及设计级隔离的可用性代价。（局限：这些问题缺少统一基准与成本模型，结论常随模型版本和任务分布漂移。）

## 岗位路径出现位置

- 推理优化工程师（`inference`）：进阶 · 应用侧性能预算
- RAG 与搜索算法工程师（`rag-search`）：进阶 · 查询理解与提示工程
- LLM 应用工程师（`llm-app`）：核心阶段 · 上下文、工作流与安全
- Agent 应用工程师（`agent-app`）：先修知识

## 写作要求

严格遵循 `docs/apps-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain apps` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

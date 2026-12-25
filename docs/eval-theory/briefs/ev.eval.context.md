# 写作简报 · 长上下文评估

- 主题 ID：`ev.eval.context`
- 所属方向：`ev.eval` · 模型与 Agent 评估
- 主题页文件：`src/content/handbook/eval/eval/context.md`
- 单元目录：`src/content/handbook/eval/eval/context/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：ev.eval.benchmarks, ev.eval.stats
- 相关主题：core.reasoning.limits, core.reasoning.cot, app.rag.eval, app.prompt.context, ev.eval.judge
- 方向调研笔记：`docs/eval-theory/research/ev.eval.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

长上下文能力不是「窗口有多大」，而是模型在给定长度内能否检索、保持位置鲁棒、进行多跳聚合与推理，并在成本约束下保持有效上下文长度。本主题覆盖合成与真实长上下文基准、位置与长度偏差、haystack 推理与干扰、有效上下文长度与口径测量，以及防污染、版本化与成本报告；与通用知识基准、RAG 与上下文工程划界。

## 本模块知识单元（按顺序写独立文件）

### 1. 长上下文基准族：RULER、LongBench v2 与 ∞Bench（`ev.eval.context.bench`）
- 文件：`src/content/handbook/eval/eval/context/bench.md`
- order：1
- 摘要：长上下文基准从合成 needle-in-a-haystack 走向真实多任务与推理；RULER 用可控长度与任务族测有效上下文，LongBench v2 强调真实多任务与防搜索捷径，∞Bench 覆盖 100K+ 的检索、代码与摘要。
- 必须覆盖的要点：
  - RULER 用多任务族与可控长度区分「名义窗口」与「有效上下文长度」
  - LongBench v2 使用真实长文档任务、难题与防搜索设计减少捷径
  - ∞Bench 覆盖 100K+ 的检索、代码仓库、摘要与数学任务
  - 统一报告长度、任务族、截断策略与检索/推理分解，避免长度与任务难度混杂
  - 长上下文基准须固定长度分布、答案抽取与版本，防止模板过拟合与污染
- 绑定来源 ID：ruler-2024、longbench-v2-2024、infinitebench-2024、longcontext-survey-2025

### 2. 长程推理与干扰：BABILong、NoLiMa 与多跳 haystack（`ev.eval.context.reason`）
- 文件：`src/content/handbook/eval/eval/context/reason.md`
- order：2
- 摘要：长上下文失败常因干扰与多跳推理而非「记不住」；BABILong 把 bAbI 推理链嵌入长 haystack，NoLiMa 去除字面匹配捷径后测语义关联与推理，揭示有效长度远低于宣称窗口。
- 必须覆盖的要点：
  - BABILong 将多步推理链放入长噪声文本，区分检索到事实与完成推理
  - NoLiMa 设计非字面匹配任务，暴露靠字符串匹配造成的长度高估
  - 干扰项位置、数量与语义相似度会改变成功率，应分层报告
  - 多跳问题需报告 hop 数、证据位置与中间步骤正确性
  - 长上下文任务必须区分检索、聚合与推理失败，不能只看总分
- 绑定来源 ID：babilong-2024、nolima-2025、ruler-2024、longcontext-survey-2025

### 3. 位置效应与长度控制：Lost in the Middle 与随机化设计（`ev.eval.context.position`）
- 文件：`src/content/handbook/eval/eval/context/position.md`
- order：3
- 摘要：长上下文模型对信息位置与长度敏感：中间位置信息常被忽略（lost in the middle），长度增加带来位置偏差与截断效应。评估需随机化证据位置、控制长度与任务难度，并报告位置分层曲线而非单一均值。
- 必须覆盖的要点：
  - Lost in the Middle 显示关键信息位于首尾优于中部，位置偏差与任务相关
  - 位置随机化与多位置分层报告可避免把位置偶然性当作能力
  - 长度与难度需解耦：同任务多长度、同长度多任务做对照
  - 需控制截断、分块与提示格式，否则窗口长度与可用上下文混淆
  - 位置偏差不是普适定律，需按模型、任务与语言复核
- 绑定来源 ID：lost-middle-2023、longbench-v2-2024、nolima-2025、longcontext-survey-2025

### 4. 有效上下文长度、口径与成本测量（`ev.eval.context.measure`）
- 文件：`src/content/handbook/eval/eval/context/measure.md`
- order：4
- 摘要：「支持 128K」不等于「能有效利用 128K」。有效上下文长度需在固定任务族与质量标准下测得分数—长度曲线、拐点与成本（prefill、显存、延迟），并说明截断、分词器、合成/真实数据与污染控制。
- 必须覆盖的要点：
  - 定义名义窗口、有效长度与成功率—长度曲线，报告拐点及置信区间
  - 固定分词器、分块、截断与答案抽取，避免跨模型长度口径不可比
  - 报告 prefill/解码延迟、显存与单位任务成本，长上下文收益与成本同报
  - 合成 haystack 与真实文档任务互补，需防针位置/模板过拟合与污染
  - 长上下文评估应版本化、私有留出并定期更新，避免长度军备竞赛式刷榜
- 绑定来源 ID：ruler-2024、longbench-v2-2024、longcontext-survey-2025、benchmarks-as-software-2026

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `ruler-2024` · paper · 2024 · RULER: What's the Real Context Size of Your Long-Context Language Models? — Cheng-Ping Hsieh, Simeng Sun, Samuel Kriman et al.；同行评议（COLM 2024）；长上下文真实利用率评测 https://arxiv.org/abs/2404.06654v3
- `longbench-v2-2024` · paper · 2024 · LongBench v2: Towards Deeper Understanding and Reasoning on Realistic Long-context Multitasks — Yushi Bai, Shangqing Tu, Jiajie Zhang et al.；预印本（2024）；LongBench v2 真实长上下文多任务基准，强调深层推理与防搜索捷径 https://arxiv.org/abs/2412.15204v2
- `infinitebench-2024` · paper · 2024 · $\infty$Bench: Extending Long Context Evaluation Beyond 100K Tokens — Xinrong Zhang, Yingfa Chen, Shengding Hu et al.；预印本（2024）；∞Bench 超 100K token 长上下文基准，覆盖检索、代码与摘要等任务 https://arxiv.org/abs/2402.13718v3
- `babilong-2024` · paper · 2024 · BABILong: Testing the Limits of LLMs with Long Context Reasoning-in-a-Haystack — Yuri Kuratov, Aydar Bulatov, Petr Anokhin et al.；NeurIPS 2024 D&B；BABILong 将 bAbI 推理放入长 haystack，测试长上下文推理极限 https://arxiv.org/abs/2406.10149v2
- `longcontext-survey-2025` · survey · 2025 · A Comprehensive Survey on Long Context Language Modeling — Jiaheng Liu, Dawei Zhu, Zhiqi Bai et al.；综述；长上下文语言建模 https://arxiv.org/abs/2503.17407v2
- `nolima-2025` · paper · 2025 · NoLiMa: Long-Context Evaluation Beyond Literal Matching — Ali Modarressi, Hanieh Deilamsalehy, Franck Dernoncourt et al.；同行评议（ICML 2025）；非字面匹配长上下文评测 https://arxiv.org/abs/2502.05167v3
- `lost-middle-2023` · paper · 2023 · Lost in the Middle: How Language Models Use Long Contexts — Liu et al.；同行评议；长上下文位置偏置证据 https://arxiv.org/abs/2307.03172
- `benchmarks-as-software-2026` · paper · 2026 · Benchmarks as Software: Terminal-Bench and the Case for Continuous Benchmarks — E. Kelly Buchanan, Crystal Zhou, Scott W. Linderman et al.；预印本（2026）；将终端 Agent 基准视为持续维护的软件，讨论防污染与版本化评估 https://arxiv.org/abs/2611.08417v1

单元绑定来源：
- `babilong-2024` · paper · 2024 · BABILong: Testing the Limits of LLMs with Long Context Reasoning-in-a-Haystack — Yuri Kuratov, Aydar Bulatov, Petr Anokhin et al.；NeurIPS 2024 D&B；BABILong 将 bAbI 推理放入长 haystack，测试长上下文推理极限 https://arxiv.org/abs/2406.10149v2
- `benchmarks-as-software-2026` · paper · 2026 · Benchmarks as Software: Terminal-Bench and the Case for Continuous Benchmarks — E. Kelly Buchanan, Crystal Zhou, Scott W. Linderman et al.；预印本（2026）；将终端 Agent 基准视为持续维护的软件，讨论防污染与版本化评估 https://arxiv.org/abs/2611.08417v1
- `infinitebench-2024` · paper · 2024 · $\infty$Bench: Extending Long Context Evaluation Beyond 100K Tokens — Xinrong Zhang, Yingfa Chen, Shengding Hu et al.；预印本（2024）；∞Bench 超 100K token 长上下文基准，覆盖检索、代码与摘要等任务 https://arxiv.org/abs/2402.13718v3
- `longbench-v2-2024` · paper · 2024 · LongBench v2: Towards Deeper Understanding and Reasoning on Realistic Long-context Multitasks — Yushi Bai, Shangqing Tu, Jiajie Zhang et al.；预印本（2024）；LongBench v2 真实长上下文多任务基准，强调深层推理与防搜索捷径 https://arxiv.org/abs/2412.15204v2
- `longcontext-survey-2025` · survey · 2025 · A Comprehensive Survey on Long Context Language Modeling — Jiaheng Liu, Dawei Zhu, Zhiqi Bai et al.；综述；长上下文语言建模 https://arxiv.org/abs/2503.17407v2
- `lost-middle-2023` · paper · 2023 · Lost in the Middle: How Language Models Use Long Contexts — Liu et al.；同行评议；长上下文位置偏置证据 https://arxiv.org/abs/2307.03172
- `nolima-2025` · paper · 2025 · NoLiMa: Long-Context Evaluation Beyond Literal Matching — Ali Modarressi, Hanieh Deilamsalehy, Franck Dernoncourt et al.；同行评议（ICML 2025）；非字面匹配长上下文评测 https://arxiv.org/abs/2502.05167v3
- `ruler-2024` · paper · 2024 · RULER: What's the Real Context Size of Your Long-Context Language Models? — Cheng-Ping Hsieh, Simeng Sun, Samuel Kriman et al.；同行评议（COLM 2024）；长上下文真实利用率评测 https://arxiv.org/abs/2404.06654v3

## 技术演进上下文

- 阶段「技术突破」：多线突破出现：LiveBench 与私有 ARC-AGI 以定期换题、时间切分和私有留出对抗污染；MT-Bench、Chatbot Arena、G-Eval 把人类偏好与 LLM 裁判规模化；SWE-bench、WebArena、τ-bench 将评估从问答推进到真实仓库、网站与多轮工具任务；评估误差棒与 bootstrap 让分数带置信区间。（局限：LLM 裁判有位置、冗长和自我偏好；Agent 评估昂贵、环境脆弱且轨迹难复现；动态基准跨时间不可直接比较。）
- 阶段「方法分化」：评估分化为多条并行路线：静态基准与动态抗污染评估；人工盲评与 LLM-as-a-Judge；单轮生成指标与 Agent 终态/pass^k 评测；通用能力榜与领域/安全专项评估。每条路线各有交换：标准化程度、成本、真实性与可解释性不同，不能彼此替代。（局限：路线之间缺乏统一校准与外部效度验证，跨基准分数和跨裁判结论难以换算。）
- 阶段「当前主流」：主流实践是组合式评估：静态核心基准 + 定期动态/私有测试 + 人工抽检与 LLM 裁判 + 统计置信区间，并按任务场景补充代码、RAG、Agent 与安全红队评估。报告强调版本、提示、解码、评测集与误差棒；模型发布同时附带系统卡和失败案例分析。（局限：组合评估成本高、协议不统一，裁判校准与环境版本管理仍是工程难题。）
- 阶段「前沿探索」：2025–2026 研究聚焦评估—安全共同失效：LLM 裁判的心理测量与难例结构、长文与多轮可靠性、Agent 轨迹与动态环境、抗污染实时基准、私有集审计与“误差棒+配对检验”的标准化。EvalSafetyGap 等综述指出基准分数、奖励与安全指标提升并不必然对应真实能力的改善。（局限：新基准与裁判更新快、可比性弱，许多 2026 结果尚为预印本，需独立复现与外部效度证据。）
- 阶段「开放问题」：开放问题包括：基准分数对真实部署成功率的预测效度有多大；LLM 裁判在长文、多轮、跨语言与安全边界上如何达到可复现人类水平；动态评估如何兼顾抗污染与跨时间可比；Agent 评估如何同时刻画终态、过程安全与成本；以及排行榜选择偏差下的统计报告规范。（局限：这些问题缺少跨领域长期验证数据与统一标准，短期难以形成稳定结论。）

## 岗位路径出现位置

- 大模型算法研究员（`researcher`）：进阶 · 评估计量
- AI 评估与安全工程师（`eval-safety`）：核心阶段 · 评估方法与人类校准

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

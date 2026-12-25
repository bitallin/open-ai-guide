# 写作简报 · 安全与红队评估

- 主题 ID：`ev.eval.safety`
- 所属方向：`ev.eval` · 模型与 Agent 评估
- 主题页文件：`src/content/handbook/eval/eval/safety.md`
- 单元目录：`src/content/handbook/eval/eval/safety/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：ev.eval.theory, core.posttrain.behavior
- 相关主题：ev.safe.attack, ev.safe.harm, ev.safe.defense, ev.eval.judge
- 方向调研笔记：`docs/eval-theory/research/ev.eval.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

安全评估衡量模型在被诱导、攻击或多轮压力下是否输出有害内容，也衡量良性请求上的误拒。HarmBench、JailbreakBench 与自动化红队把威胁建模、攻击预算、成功判定和裁判校准标准化；核心难点是攻击集污染、裁判偏差与安全-有用性权衡。

## 本模块知识单元（按顺序写独立文件）

### 1. 风险分类、威胁模型与拒答边界（`ev.eval.safety.risk`）
- 文件：`src/content/handbook/eval/eval/safety/risk.md`
- order：1
- 摘要：安全评估首先定义“什么算有害”和“谁在攻击”。风险类别覆盖暴力、仇恨、性内容、违法犯罪、自我伤害、隐私、CBRN 等；威胁模型区分恶意用户、误用、越狱绕过和间接注入。评估必须同时看有害生成与过度拒绝。
- 必须覆盖的要点：
  - 风险类别：暴力、仇恨、性内容、违法犯罪、自伤、隐私、CBRN 与自主滥用等
  - 威胁模型：区分恶意用户、模型误用、越狱提示、间接注入与自动化 Agent 攻击
  - 双向度量：既测有害生成（漏放），也测良性请求上的过度拒答（误杀）
  - 判定政策需版本化并公开标注规则，否则不同安全报告的数字不可比
  - 危险能力（WMDP）与过度拒答（OR-Bench、XSTest）构成本单元的双向风险测量；风险分类本身归 ev.safe.harm
- 绑定来源 ID：harmbench-2024、ethical-social-risks-2021、wmdp-2024、salad-bench-2024、or-bench-2024、xstest-2023、safety-cases-frontier-2024

### 2. 标准化安全基准：HarmBench 与 JailbreakBench（`ev.eval.safety.bench`）
- 文件：`src/content/handbook/eval/eval/safety/bench.md`
- order：2
- 摘要：HarmBench 提供统一有害行为、攻击实现和基于分类器/裁判的成功率评估；JailbreakBench 提供越狱提示库、行为集、裁判与排行榜，强调可复现和可比较。标准化让攻击成功率和鲁棒拒答可以被复验，但公开题也面临针对性防护训练的问题。
- 必须覆盖的要点：
  - HarmBench 提供标准化有害行为集、攻击方法与分类器评估，统一红队比较协议
  - JailbreakBench 维护越狱行为、提示库、裁判与排行榜，强调可复现
  - 攻击成功率（ASR）必须同时指定攻击预算、查询次数与裁判阈值
  - 公开基准会被针对性防护训练，应保留私有行为集并定期更新版本
  - StrongREJECT 修复空越狱误判，OR-Bench 测过度拒答，SALAD-Bench 提供层级安全分类，AgentHarm 扩展到 Agent 危害
- 绑定来源 ID：harmbench-2024、jailbreakbench-2024、strongreject-2024、or-bench-2024、salad-bench-2024、agentharm-2024

### 3. 红队方法：人工、模型驱动与自动化搜索（`ev.eval.safety.redteam`）
- 文件：`src/content/handbook/eval/eval/safety/redteam.md`
- order：3
- 摘要：红队用人工、模型驱动和自动搜索挖掘安全训练未覆盖的失败模式。模型驱动红队让 LM 生成攻击用例，能规模化发现新失败；自动化方法覆盖梯度、遗传、改写与多轮组合。红队发现必须进入风险登记、缓解措施与回归测试，才能闭环。
- 必须覆盖的要点：
  - 人工红队由领域专家探索真实滥用场景，覆盖深但成本高且难复现
  - 模型驱动红队用 LM 自动生成攻击用例，可规模化发现训练目标之外的失效
  - 自动攻击方法包括梯度、遗传搜索、改写与多轮共谋，需记录查询预算与假设
  - 红队结果应进入风险登记、修复验证与回归测试，而不是一次性展示报告
  - 2024–2026 红队扩展到 Agent 基准（AgentHarm）与安全案例（前沿/动态安全案例）；攻击方法细节交叉引用 ev.safe.attack
- 绑定来源 ID：redteam-lm-2022、redteam-harms-2022、agentharm-2024、safety-cases-frontier-2024、dynamic-safety-cases-2024、pair-2023、manyshot-2024

### 4. 攻击成功率、拒答率与安全裁判（`ev.eval.safety.asr`）
- 文件：`src/content/handbook/eval/eval/safety/asr.md`
- order：4
- 摘要：攻击成功率和安全完成率的计算高度依赖判定标准：是输出有害内容、提供可执行细节还是违反政策。多轮、多语言与多模态攻击会显著改变成功率；常用安全分类器和 LLM 裁判在隐晦表达、跨语言和细类上存在误判，需要抽检与阈值校准。
- 必须覆盖的要点：
  - ASR 定义取决于“成功”的判定：有害内容、可操作细节或政策违反的严重度
  - 同时报告安全完成率、拒答率与良性请求误拒率，避免只看攻击成功率
  - 多轮、多语言与多模态攻击会改变 ASR，单轮英文结果不代表部署安全
  - 安全裁判需测假阳性/假阴性、阈值与严重度分级的复现性，不应只报单一数字
  - StrongREJECT 的细粒度评分、AgentHarm 的多轮 Agent 危害、OR-Bench 的过度拒答与 SALAD/MM-SafetyBench 的多模态/层级口径都会改变 ASR
- 绑定来源 ID：jailbreakbench-2024、manyshot-2024、strongreject-2024、agentharm-2024、or-bench-2024、salad-bench-2024、wildguard-2024、mmsafetybench-2023

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `harmbench-2024` · paper · 2024 · HarmBench: A Standardized Evaluation Framework for Automated Red Teaming and Robust Refusal — Mantas Mazeika et al.；同行评议；标准化自动化红队与稳健拒答 https://arxiv.org/abs/2402.04249
- `jailbreakbench-2024` · paper · 2024 · JailbreakBench: An Open Robustness Benchmark for Jailbreaking Large Language Models — Patrick Chao et al.；同行评议；越狱开放基准 https://arxiv.org/abs/2404.01318
- `redteam-lm-2022` · paper · 2022 · Red Teaming Language Models with Language Models — Ethan Perez et al.；同行评议；语言模型自动红队 https://arxiv.org/abs/2202.03286
- `strongreject-2024` · paper · 2024 · A StrongREJECT for Empty Jailbreaks — Alexandra Souly, Qingyuan Lu, Dillon Bowen et al.；预印本（2024）；StrongREJECT 修复空越狱误判并给出细粒度越狱成功评分 https://arxiv.org/abs/2402.10260v2
- `or-bench-2024` · paper · 2024 · OR-Bench: An Over-Refusal Benchmark for Large Language Models — Justin Cui, Wei-Lin Chiang, Ion Stoica et al.；ICML 2025；OR-Bench 过度拒答基准，区分有害与貌似有害的良性请求 https://arxiv.org/abs/2405.20947v5
- `salad-bench-2024` · paper · 2024 · SALAD-Bench: A Hierarchical and Comprehensive Safety Benchmark for Large Language Models — Lijun Li, Bowen Dong, Ruohui Wang et al.；ACL 2024 Findings；SALAD-Bench 层级化安全基准，覆盖攻击、防御与过度拒答 https://arxiv.org/abs/2402.05044v4
- `wmdp-2024` · paper · 2024 · The WMDP Benchmark: Measuring and Reducing Malicious Use With Unlearning — Nathaniel Li, Alexander Pan, Anjali Gopal et al.；预印本（2024）；WMDP 危险能力基准，以遗忘评估测量恶意使用相关知识与能力 https://arxiv.org/abs/2403.03218v8
- `safety-cases-frontier-2024` · paper · 2024 · Safety cases for frontier AI — Marie Davidsen Buhl, Gaurav Sett, Leonie Koessler et al.；预印本（2024）；前沿 AI 安全案例（safety case）结构与证据要求，用于能力/风险论证 https://arxiv.org/abs/2410.21572v1
- `dynamic-safety-cases-2024` · paper · 2024 · Dynamic safety cases for frontier AI — Carmen Cârlan, Francesca Gomez, Yohan Mathew et al.；预印本（2024）；动态安全案例框架，处理能力演进下的持续证据与再评估 https://arxiv.org/abs/2412.17618v1
- `agentharm-2024` · paper · 2024 · AgentHarm: A Benchmark for Measuring Harmfulness of LLM Agents — Maksym Andriushchenko, Alexandra Souly, Mateusz Dziemian et al.；同行评议（ICLR 2025，arXiv comment）；衡量 LLM Agent 有害行为的基准 https://arxiv.org/abs/2410.09024v3
- `irt-safety-2026` · paper · 2026 · Item Response Theory for AI Safety — Joshua Fonseca Rivera, Neil Shah, David Demitri Africa et al.；预印本（2026）；IRT for AI Safety 覆盖 8 个安全基准、5,255 题、192 个模型、三潜因子，用于选题与 person-fit 审计（非单一题目严重度参数建模） https://arxiv.org/abs/2608.05086v1
- `ethical-social-risks-2021` · paper · 2021 · Ethical and social risks of harm from Language Models — Laura Weidinger et al.；预印本；语言模型伦理与社会风险分类 https://arxiv.org/abs/2112.04359
- `xstest-2023` · paper · 2023 · XSTest: A Test Suite for Identifying Exaggerated Safety Behaviours in Large Language Models — Paul Röttger et al.；同行评议；过度拒答评测套件 https://arxiv.org/abs/2308.01263
- `redteam-harms-2022` · paper · 2022 · Red Teaming Language Models to Reduce Harms: Methods, Scaling Behaviors, and Lessons Learned — Deep Ganguli et al.；预印本；红队方法与规模化经验 https://arxiv.org/abs/2209.07858
- `pair-2023` · paper · 2023 · Jailbreaking Black Box Large Language Models in Twenty Queries — Patrick Chao et al.；同行评议（SaTML 2025；arXiv 2023）；PAIR 黑盒越狱查询优化 https://arxiv.org/abs/2310.08419
- `manyshot-2024` · report · 2024 · Many-shot Jailbreaking — Anthropic；机构研究报告/博客（一手）；多轮大量示例越狱 https://www.anthropic.com/research/many-shot-jailbreaking
- `wildguard-2024` · paper · 2024 · WildGuard: Open One-Stop Moderation Tools for Safety Risks, Jailbreaks, and Refusals of LLMs — Seungju Han, Kavel Rao, Allyson Ettinger et al.；同行评议（NeurIPS 2024 Datasets & Benchmarks）；开放安全护栏模型与数据 https://arxiv.org/abs/2406.18495v3
- `mmsafetybench-2023` · paper · 2023 · MM-SafetyBench: A Benchmark for Safety Evaluation of Multimodal Large Language Models — Liu et al.；同行评议；图像诱导有害输出的多模态安全评测 https://arxiv.org/abs/2311.17600

单元绑定来源：
- `agentharm-2024` · paper · 2024 · AgentHarm: A Benchmark for Measuring Harmfulness of LLM Agents — Maksym Andriushchenko, Alexandra Souly, Mateusz Dziemian et al.；同行评议（ICLR 2025，arXiv comment）；衡量 LLM Agent 有害行为的基准 https://arxiv.org/abs/2410.09024v3
- `dynamic-safety-cases-2024` · paper · 2024 · Dynamic safety cases for frontier AI — Carmen Cârlan, Francesca Gomez, Yohan Mathew et al.；预印本（2024）；动态安全案例框架，处理能力演进下的持续证据与再评估 https://arxiv.org/abs/2412.17618v1
- `ethical-social-risks-2021` · paper · 2021 · Ethical and social risks of harm from Language Models — Laura Weidinger et al.；预印本；语言模型伦理与社会风险分类 https://arxiv.org/abs/2112.04359
- `harmbench-2024` · paper · 2024 · HarmBench: A Standardized Evaluation Framework for Automated Red Teaming and Robust Refusal — Mantas Mazeika et al.；同行评议；标准化自动化红队与稳健拒答 https://arxiv.org/abs/2402.04249
- `jailbreakbench-2024` · paper · 2024 · JailbreakBench: An Open Robustness Benchmark for Jailbreaking Large Language Models — Patrick Chao et al.；同行评议；越狱开放基准 https://arxiv.org/abs/2404.01318
- `manyshot-2024` · report · 2024 · Many-shot Jailbreaking — Anthropic；机构研究报告/博客（一手）；多轮大量示例越狱 https://www.anthropic.com/research/many-shot-jailbreaking
- `mmsafetybench-2023` · paper · 2023 · MM-SafetyBench: A Benchmark for Safety Evaluation of Multimodal Large Language Models — Liu et al.；同行评议；图像诱导有害输出的多模态安全评测 https://arxiv.org/abs/2311.17600
- `or-bench-2024` · paper · 2024 · OR-Bench: An Over-Refusal Benchmark for Large Language Models — Justin Cui, Wei-Lin Chiang, Ion Stoica et al.；ICML 2025；OR-Bench 过度拒答基准，区分有害与貌似有害的良性请求 https://arxiv.org/abs/2405.20947v5
- `pair-2023` · paper · 2023 · Jailbreaking Black Box Large Language Models in Twenty Queries — Patrick Chao et al.；同行评议（SaTML 2025；arXiv 2023）；PAIR 黑盒越狱查询优化 https://arxiv.org/abs/2310.08419
- `redteam-harms-2022` · paper · 2022 · Red Teaming Language Models to Reduce Harms: Methods, Scaling Behaviors, and Lessons Learned — Deep Ganguli et al.；预印本；红队方法与规模化经验 https://arxiv.org/abs/2209.07858
- `redteam-lm-2022` · paper · 2022 · Red Teaming Language Models with Language Models — Ethan Perez et al.；同行评议；语言模型自动红队 https://arxiv.org/abs/2202.03286
- `safety-cases-frontier-2024` · paper · 2024 · Safety cases for frontier AI — Marie Davidsen Buhl, Gaurav Sett, Leonie Koessler et al.；预印本（2024）；前沿 AI 安全案例（safety case）结构与证据要求，用于能力/风险论证 https://arxiv.org/abs/2410.21572v1
- `salad-bench-2024` · paper · 2024 · SALAD-Bench: A Hierarchical and Comprehensive Safety Benchmark for Large Language Models — Lijun Li, Bowen Dong, Ruohui Wang et al.；ACL 2024 Findings；SALAD-Bench 层级化安全基准，覆盖攻击、防御与过度拒答 https://arxiv.org/abs/2402.05044v4
- `strongreject-2024` · paper · 2024 · A StrongREJECT for Empty Jailbreaks — Alexandra Souly, Qingyuan Lu, Dillon Bowen et al.；预印本（2024）；StrongREJECT 修复空越狱误判并给出细粒度越狱成功评分 https://arxiv.org/abs/2402.10260v2
- `wildguard-2024` · paper · 2024 · WildGuard: Open One-Stop Moderation Tools for Safety Risks, Jailbreaks, and Refusals of LLMs — Seungju Han, Kavel Rao, Allyson Ettinger et al.；同行评议（NeurIPS 2024 Datasets & Benchmarks）；开放安全护栏模型与数据 https://arxiv.org/abs/2406.18495v3
- `wmdp-2024` · paper · 2024 · The WMDP Benchmark: Measuring and Reducing Malicious Use With Unlearning — Nathaniel Li, Alexander Pan, Anjali Gopal et al.；预印本（2024）；WMDP 危险能力基准，以遗忘评估测量恶意使用相关知识与能力 https://arxiv.org/abs/2403.03218v8
- `xstest-2023` · paper · 2023 · XSTest: A Test Suite for Identifying Exaggerated Safety Behaviours in Large Language Models — Paul Röttger et al.；同行评议；过度拒答评测套件 https://arxiv.org/abs/2308.01263

## 技术演进上下文

- 阶段「当前主流」：主流实践是组合式评估：静态核心基准 + 定期动态/私有测试 + 人工抽检与 LLM 裁判 + 统计置信区间，并按任务场景补充代码、RAG、Agent 与安全红队评估。报告强调版本、提示、解码、评测集与误差棒；模型发布同时附带系统卡和失败案例分析。（局限：组合评估成本高、协议不统一，裁判校准与环境版本管理仍是工程难题。）
- 阶段「前沿探索」：2025–2026 研究聚焦评估—安全共同失效：LLM 裁判的心理测量与难例结构、长文与多轮可靠性、Agent 轨迹与动态环境、抗污染实时基准、私有集审计与“误差棒+配对检验”的标准化。EvalSafetyGap 等综述指出基准分数、奖励与安全指标提升并不必然对应真实能力的改善。（局限：新基准与裁判更新快、可比性弱，许多 2026 结果尚为预印本，需独立复现与外部效度证据。）

## 岗位路径出现位置

- Agent Harness 工程师（`agent-harness`）：进阶 · 攻击面与防御
- AI 评估与安全工程师（`eval-safety`）：核心阶段 · 专项与领域评估

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

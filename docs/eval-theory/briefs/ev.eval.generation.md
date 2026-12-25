# 写作简报 · 生成质量评估

- 主题 ID：`ev.eval.generation`
- 所属方向：`ev.eval` · 模型与 Agent 评估
- 主题页文件：`src/content/handbook/eval/eval/generation.md`
- 单元目录：`src/content/handbook/eval/eval/generation/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：ev.eval.theory, core.reasoning.limits
- 相关主题：ev.eval.judge, ev.eval.rag, ev.safe.harm, core.reasoning.verifier
- 方向调研笔记：`docs/eval-theory/research/ev.eval.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

开放生成没有唯一答案，质量须拆为忠实性、事实性、有用性、连贯性与安全性等维度。评估手段包括原子事实分解、黑盒/白盒幻觉检测、rubric 人评与 LLM 裁判；核心争论是自动指标与人类判断的相关性以及事实性评分的知识源依赖。

## 本模块知识单元（按顺序写独立文件）

### 1. 维度拆分：忠实性、事实性、有用性与连贯性（`ev.eval.generation.dimensions`）
- 文件：`src/content/handbook/eval/eval/generation/dimensions.md`
- order：1
- 摘要：生成质量至少包含四个维度：忠实性（是否有给定上下文支持）、事实性（对世界是否真实）、有用性与指令遵循、连贯性。它们可能彼此冲突，例如更详细可能更不忠实、更安全可能更拒答，因此需要分别报告而非混成一个“质量分”。
- 必须覆盖的要点：
  - 忠实性 faithfulness 指内容是否由给定上下文或证据支持；事实性 factuality 指对世界事实正确
  - 有用性与指令遵循关注任务完成度、约束满足与可操作性，不等同于事实正确
  - 连贯性涵盖篇章结构、指代一致与逻辑推进，长文评估需要细粒度维度
  - 维度冲突：详细度、安全拒答与事实精确率可能互相牵制，应分项报告并说明权衡
  - 长文精确率与召回需分开报告（SAFE）；FaithBench 揭示摘要幻觉的标注分歧，RAGTruth 提供上下文忠实性标注
- 绑定来源 ID：factscore-2023、halueval-2023、longform-factuality-2024、faithbench-2024、ragtruth-2024、ifbench-2025

### 2. 事实性与长文精确度：FActScore 与 SimpleQA（`ev.eval.generation.factuality`）
- 文件：`src/content/handbook/eval/eval/generation/factuality.md`
- order：2
- 摘要：FActScore 把长文拆成原子事实并逐条核验，用精确率衡量事实密度；SimpleQA 用短答案题联合考察正确率与校准。事实性评分的知识源、时间切点与覆盖范围会系统性影响结论，长文还应同时报告覆盖或召回。
- 必须覆盖的要点：
  - FActScore 将长文分解为原子事实，逐条对照知识源计算事实精确率
  - 短答案事实性需联合正确率与“不知道”校准，防止猜题和过度回避
  - 知识源、时间切点与领域覆盖会系统性影响事实性分数，需公开核验流程
  - 长文需同时报告精确率与召回，否则会奖励少说或只说安全的空话
  - SAFE 用搜索增强分解原子事实并报告精确率/召回，FaithBench 给出多样化摘要幻觉与人类分歧；知识源时效影响分数
- 绑定来源 ID：factscore-2023、simpleqa-2024、longform-factuality-2024、faithbench-2024

### 3. 幻觉检测：黑盒自检、白盒不确定性与基准（`ev.eval.generation.hallucination`）
- 文件：`src/content/handbook/eval/eval/generation/hallucination.md`
- order：3
- 摘要：幻觉检测分为黑盒、白盒与基准化路线：SelfCheckGPT 通过多次采样的一致性识别无依据陈述，白盒方法利用 token 概率与隐状态估计不确定性，HaluEval 则构造幻觉正负例评测检测器。检测器本身也需评估误报与分布外稳健性。
- 必须覆盖的要点：
  - 黑盒检测：SelfCheckGPT 通过多次采样检测语义不一致，识别无依据的幻觉陈述
  - 白盒信号：token 概率、熵、隐状态探针用于估计模型是否“知道”
  - 基准方法：HaluEval 构造问答、摘要与对话中的幻觉正负例评估检测器
  - 检测器评估需覆盖分布偏移与对抗改写下的误报/漏报，不能只报告 AUROC
  - 白盒不确定性包含语义熵（Nature 2024）与语义熵探针（2024）；FaithBench 标注分歧说明单一真值标签本身不确定
- 绑定来源 ID：selfcheckgpt-2023、halueval-2023、farquhar-2024-semantic-entropy、semantic-entropy-probes-2024、faithbench-2024、hallucination-survey-2022

### 4. 有用性、指令遵循与自动指标边界（`ev.eval.generation.helpfulness`）
- 文件：`src/content/handbook/eval/eval/generation/helpfulness.md`
- order：4
- 摘要：有用性没有唯一答案，可用细粒度 rubric、成对偏好或任务完成度衡量；指令遵循应分解为格式、长度、否定和引用等约束逐项核对。BLEU/ROUGE 等 n-gram 指标只测表面重叠，模型指标也带训练偏差，需与人评和裁判三角验证。
- 必须覆盖的要点：
  - 有用性可用 rubric 维度、成对偏好或规则化任务完成度衡量，并覆盖澄清、拒答与多轮修正
  - 指令遵循拆解为可检查约束集合：格式、长度、否定条件、引用与安全边界（IFEval/IFBench）
  - WildBench 用真实用户挑战任务与检查表评估开放生成；Length-Controlled AlpacaEval 校正冗长偏差
  - rubrics-as-rewards 将结构化评分用于奖励；自动指标需与 LLM 裁判、人工抽检与执行验证并用
- 绑定来源 ID：mtbench-2023、ifeval-2023、ifbench-2025、wildbench-2024、length-controlled-alpacaeval-2024、rubrics-as-rewards-2025、geval-2023

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `factscore-2023` · paper · 2023 · FActScore: Fine-grained Atomic Evaluation of Factual Precision in Long Form Text Generation — Min et al.；同行评议；原子事实精度评估 https://arxiv.org/abs/2305.14251
- `selfcheckgpt-2023` · paper · 2023 · SelfCheckGPT: Zero-Resource Black-Box Hallucination Detection for Generative Large Language Models — Potsawee Manakul et al.；同行评议；黑盒幻觉检测 https://arxiv.org/abs/2303.08896
- `halueval-2023` · paper · 2023 · HaluEval: A Large-Scale Hallucination Evaluation Benchmark for Large Language Models — Junyi Li et al.；同行评议；幻觉评估基准 https://arxiv.org/abs/2305.11747
- `longform-factuality-2024` · paper · 2024 · Long-form factuality in large language models — Jerry Wei, Chengrun Yang, Xinying Song et al.；NeurIPS 2024；Long-form factuality 提出 SAFE 搜索增强事实性评估与精确率/召回率 https://arxiv.org/abs/2403.18802v4
- `faithbench-2024` · paper · 2024 · FaithBench: A Diverse Hallucination Benchmark for Summarization by Modern LLMs — Forrest Sheng Bao, Miaoran Li, Renyi Qu et al.；同行评议（NAACL 2025；arXiv 2024）；FaithBench 多样化摘要幻觉基准，标注者间分歧与模型幻觉诊断 https://arxiv.org/abs/2410.13210v1
- `ifbench-2025` · paper · 2025 · Generalizing Verifiable Instruction Following — Valentina Pyatkin, Saumya Malik, Victoria Graf et al.；NeurIPS 2025 D&B；IFBench 以可验证约束泛化指令遵循评测并暴露过拟合 https://arxiv.org/abs/2507.02833v3
- `ifeval-2023` · paper · 2023 · Instruction-Following Evaluation for Large Language Models — Jeffrey Zhou, Tianjian Lu, Swaroop Mishra et al.；预印本（2023）；IFEval 可验证指令遵循基准，按明确约束自动判定 https://arxiv.org/abs/2311.07911v1
- `wildbench-2024` · paper · 2024 · WildBench: Benchmarking LLMs with Challenging Tasks from Real Users in the Wild — Bill Yuchen Lin, Yuntian Deng, Khyathi Chandu et al.；预印本（2024）；WildBench 用真实用户挑战任务与检查表评估开放生成有用性 https://arxiv.org/abs/2406.04770v2
- `rubrics-as-rewards-2025` · paper · 2025 · Rubrics as Rewards: Reinforcement Learning Beyond Verifiable Domains — Anisha Gunjal, Anthony Wang, Elaine Lau et al.；预印本（2025）；Rubrics as Rewards 用结构化 rubrics 评估与奖励开放领域生成 https://arxiv.org/abs/2507.17746v2
- `ragtruth-2024` · paper · 2024 · RAGTruth: A Hallucination Corpus for Developing Trustworthy Retrieval-Augmented Language Models — Niu et al.；同行评议；RAG 词级幻觉标注语料 https://arxiv.org/abs/2401.00396
- `simpleqa-2024` · paper · 2024 · Measuring short-form factuality in large language models — Jason Wei et al.；预印本；SimpleQA 短答案事实性 https://arxiv.org/abs/2411.04368
- `farquhar-2024-semantic-entropy` · paper · 2024 · Detecting hallucinations in large language models using semantic entropy — Sebastian Farquhar, Jannik Kossen, Lorenz Kuhn, Yarin Gal；同行评议；语义熵量化 LLM 生成不确定性并检测幻觉 https://www.nature.com/articles/s41586-024-07421-0
- `semantic-entropy-probes-2024` · paper · 2024 · Semantic Entropy Probes: Robust and Cheap Hallucination Detection in LLMs — Jannik Kossen, Jiatong Han, Muhammed Razzak et al.；预印本；语义熵探针用于低成本幻觉检测与不确定性估计 https://arxiv.org/abs/2406.15927v1
- `hallucination-survey-2022` · survey · 2022 · Survey of Hallucination in Natural Language Generation — Ziwei Ji et al.；综述；同行评议 https://arxiv.org/abs/2202.03629
- `mtbench-2023` · paper · 2023 · Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena — Lianmin Zheng et al.；同行评议；LLM-as-a-Judge 与 MT-Bench https://arxiv.org/abs/2306.05685
- `length-controlled-alpacaeval-2024` · paper · 2024 · Length-Controlled AlpacaEval: A Simple Way to Debias Automatic Evaluators — Yann Dubois, Balázs Galambosi, Percy Liang et al.；COLM 2024；Length-Controlled AlpacaEval 用长度回归校正裁判冗长偏差 https://arxiv.org/abs/2404.04475v2
- `geval-2023` · paper · 2023 · G-Eval: NLG Evaluation using GPT-4 with Better Human Alignment — Yang Liu et al.；同行评议；G-Eval LLM 评分框架 https://arxiv.org/abs/2303.16634

单元绑定来源：
- `factscore-2023` · paper · 2023 · FActScore: Fine-grained Atomic Evaluation of Factual Precision in Long Form Text Generation — Min et al.；同行评议；原子事实精度评估 https://arxiv.org/abs/2305.14251
- `faithbench-2024` · paper · 2024 · FaithBench: A Diverse Hallucination Benchmark for Summarization by Modern LLMs — Forrest Sheng Bao, Miaoran Li, Renyi Qu et al.；同行评议（NAACL 2025；arXiv 2024）；FaithBench 多样化摘要幻觉基准，标注者间分歧与模型幻觉诊断 https://arxiv.org/abs/2410.13210v1
- `farquhar-2024-semantic-entropy` · paper · 2024 · Detecting hallucinations in large language models using semantic entropy — Sebastian Farquhar, Jannik Kossen, Lorenz Kuhn, Yarin Gal；同行评议；语义熵量化 LLM 生成不确定性并检测幻觉 https://www.nature.com/articles/s41586-024-07421-0
- `geval-2023` · paper · 2023 · G-Eval: NLG Evaluation using GPT-4 with Better Human Alignment — Yang Liu et al.；同行评议；G-Eval LLM 评分框架 https://arxiv.org/abs/2303.16634
- `hallucination-survey-2022` · survey · 2022 · Survey of Hallucination in Natural Language Generation — Ziwei Ji et al.；综述；同行评议 https://arxiv.org/abs/2202.03629
- `halueval-2023` · paper · 2023 · HaluEval: A Large-Scale Hallucination Evaluation Benchmark for Large Language Models — Junyi Li et al.；同行评议；幻觉评估基准 https://arxiv.org/abs/2305.11747
- `ifbench-2025` · paper · 2025 · Generalizing Verifiable Instruction Following — Valentina Pyatkin, Saumya Malik, Victoria Graf et al.；NeurIPS 2025 D&B；IFBench 以可验证约束泛化指令遵循评测并暴露过拟合 https://arxiv.org/abs/2507.02833v3
- `ifeval-2023` · paper · 2023 · Instruction-Following Evaluation for Large Language Models — Jeffrey Zhou, Tianjian Lu, Swaroop Mishra et al.；预印本（2023）；IFEval 可验证指令遵循基准，按明确约束自动判定 https://arxiv.org/abs/2311.07911v1
- `length-controlled-alpacaeval-2024` · paper · 2024 · Length-Controlled AlpacaEval: A Simple Way to Debias Automatic Evaluators — Yann Dubois, Balázs Galambosi, Percy Liang et al.；COLM 2024；Length-Controlled AlpacaEval 用长度回归校正裁判冗长偏差 https://arxiv.org/abs/2404.04475v2
- `longform-factuality-2024` · paper · 2024 · Long-form factuality in large language models — Jerry Wei, Chengrun Yang, Xinying Song et al.；NeurIPS 2024；Long-form factuality 提出 SAFE 搜索增强事实性评估与精确率/召回率 https://arxiv.org/abs/2403.18802v4
- `mtbench-2023` · paper · 2023 · Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena — Lianmin Zheng et al.；同行评议；LLM-as-a-Judge 与 MT-Bench https://arxiv.org/abs/2306.05685
- `ragtruth-2024` · paper · 2024 · RAGTruth: A Hallucination Corpus for Developing Trustworthy Retrieval-Augmented Language Models — Niu et al.；同行评议；RAG 词级幻觉标注语料 https://arxiv.org/abs/2401.00396
- `rubrics-as-rewards-2025` · paper · 2025 · Rubrics as Rewards: Reinforcement Learning Beyond Verifiable Domains — Anisha Gunjal, Anthony Wang, Elaine Lau et al.；预印本（2025）；Rubrics as Rewards 用结构化 rubrics 评估与奖励开放领域生成 https://arxiv.org/abs/2507.17746v2
- `selfcheckgpt-2023` · paper · 2023 · SelfCheckGPT: Zero-Resource Black-Box Hallucination Detection for Generative Large Language Models — Potsawee Manakul et al.；同行评议；黑盒幻觉检测 https://arxiv.org/abs/2303.08896
- `semantic-entropy-probes-2024` · paper · 2024 · Semantic Entropy Probes: Robust and Cheap Hallucination Detection in LLMs — Jannik Kossen, Jiatong Han, Muhammed Razzak et al.；预印本；语义熵探针用于低成本幻觉检测与不确定性估计 https://arxiv.org/abs/2406.15927v1
- `simpleqa-2024` · paper · 2024 · Measuring short-form factuality in large language models — Jason Wei et al.；预印本；SimpleQA 短答案事实性 https://arxiv.org/abs/2411.04368
- `wildbench-2024` · paper · 2024 · WildBench: Benchmarking LLMs with Challenging Tasks from Real Users in the Wild — Bill Yuchen Lin, Yuntian Deng, Khyathi Chandu et al.；预印本（2024）；WildBench 用真实用户挑战任务与检查表评估开放生成有用性 https://arxiv.org/abs/2406.04770v2

## 技术演进上下文


## 岗位路径出现位置

- 大模型后训练工程师（`posttraining`）：进阶 · 评估与数据飞轮
- 多模态算法工程师（`multimodal`）：核心阶段 · 多模态评估、具身与端侧部署
- LLM 应用工程师（`llm-app`）：进阶 · 评估与质量门禁
- AI 评估与安全工程师（`eval-safety`）：核心阶段 · 评估方法与人类校准

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

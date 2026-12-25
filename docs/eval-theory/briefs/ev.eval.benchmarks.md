# 写作简报 · 静态基准与能力测量

- 主题 ID：`ev.eval.benchmarks`
- 所属方向：`ev.eval` · 模型与 Agent 评估
- 主题页文件：`src/content/handbook/eval/eval/benchmarks.md`
- 单元目录：`src/content/handbook/eval/eval/benchmarks/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：ev.eval.theory
- 相关主题：ev.eval.dynamic, core.reasoning.cot, fnd.nlp.tasks, ev.safe.harm
- 方向调研笔记：`docs/eval-theory/research/ev.eval.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

静态基准用固定题目集测量知识、数学、代码、事实性与综合能力，优点是低成本、可复现、便于横向比较。代表性工作包括 MMLU、ARC、BIG-bench、GSM8K、MATH、HumanEval、MBPP、SWE-bench、TruthfulQA、SimpleQA 与 HELM，共同弱点是易饱和、受污染和任务覆盖偏英语。

## 本模块知识单元（按顺序写独立文件）

### 1. 知识广度基准：MMLU、ARC 与 BIG-bench（`ev.eval.benchmarks.knowledge`）
- 文件：`src/content/handbook/eval/eval/benchmarks/knowledge.md`
- order：1
- 摘要：知识类基准用固定题集测学科知识、常识与推理。MMLU 提供跨 57 个学科的四选一题，ARC 强调小学科学推理，BIG-bench 汇聚大量多样任务；它们共同依赖题库质量，并受领域偏置与训练数据污染影响。
- 必须覆盖的要点：
  - MMLU 覆盖 57 个学科、约 1.4 万道四选一题，是通用知识能力的常用基线
  - ARC 面向小学科学题并设 Challenge 子集，区分检索记忆与多步推理
  - BIG-bench 汇集 200 余项任务，以任务多样性暴露能力边界，BBH 为其难子集
  - 共同风险：英语与学科偏置、提示格式敏感、题目公开后容易被训练数据污染
  - MMLU 已接近饱和，MMLU-Pro 以十选项提供更难区分度；GPQA 的研究生级题与 HLE 的专家封闭题面向前沿测量
- 绑定来源 ID：mmlu-2020、bigbench-2022、mmlu-pro-2024、gpqa-2023、hle-2025

### 2. 数学与多步推理：GSM8K、MATH 与 BBH（`ev.eval.benchmarks.reasoning`）
- 文件：`src/content/handbook/eval/eval/benchmarks/reasoning.md`
- order：2
- 摘要：数学与推理基准通过应用题和竞赛题检验自然语言推理链。GSM8K 侧重小学应用题，MATH 覆盖竞赛数学的多个领域，BBH 测试难任务上的思维链收益；评分时答案抽取、提示和采样设置会显著影响结果。
- 必须覆盖的要点：
  - GSM8K 约 8500 道小学应用题，考察从自然语言到算术步骤的链式推理
  - MATH 约 1.25 万道竞赛题，覆盖 7 个数学领域并附详细解答，难度更高
  - BBH 从 BIG-bench 选取难任务，用于比较思维链与直接作答的差异
  - 评测需固定 prompt、温度与答案抽取规则，报告格式容错与种子引起的方差
  - GSM8K/MATH 趋于饱和且受模板与无关子句影响（GSM-Symbolic）；FrontierMath 与 HLE 的专家题提高难度但样本量小、区间更宽
- 绑定来源 ID：cobbe-2021-verifier、math-2021、frontiermath-2024、hle-2025、gsm-symbolic-2024

### 3. 代码与软件工程：HumanEval、MBPP 与 SWE-bench（`ev.eval.benchmarks.code`）
- 文件：`src/content/handbook/eval/eval/benchmarks/code.md`
- order：3
- 摘要：代码基准以可执行测试取代文本相似度。HumanEval 测函数级生成，MBPP 测入门程序合成，SWE-bench 从真实 GitHub issue 构造仓库级修复任务；它们更贴近软件工程，但测试覆盖、题目记忆和私有测试设计仍是主要脆弱点。
- 必须覆盖的要点：
  - HumanEval 以函数签名和单元测试计算 pass@k，强调代码可运行而非表面匹配
  - MBPP 约千道 Python 入门题，覆盖基础语法、字符串与简单算法
  - SWE-bench 用真实 issue、代码库与补丁测试评估长上下文仓库级修复能力
  - 局限：测试覆盖有限、可被猜测试或记忆仓库模式钻空子，需要私有测试与防污染
  - LiveCodeBench 按发布时间切分做污染受限代码评估；Terminal-Bench 覆盖终端长程任务，SWE-bench Verified/Pro 与 SWE-rebench 处理验证与去污
- 绑定来源 ID：humaneval-2021、mbpp-2021、livecodebench-2024、terminal-bench-2026、swe-bench-pro-2025、openai-swebench-verified、swe-bench-2023、swe-rebench-2025

### 4. 事实性基准：TruthfulQA 与 SimpleQA（`ev.eval.benchmarks.fact`）
- 文件：`src/content/handbook/eval/eval/benchmarks/fact.md`
- order：4
- 摘要：事实性基准测模型是否输出错误信念或无法核实的信息。TruthfulQA 用对抗性问题检验模型是否复述常见误解，SimpleQA 用短答案事实问答同时考察正确率与校准；它们提醒我们分开衡量“知道”“不知道”与“错误自信”。
- 必须覆盖的要点：
  - TruthfulQA 以对抗性问题测模型是否模仿人类常见误解、阴谋论与虚假叙事
  - SimpleQA 使用短答案事实问答，强调简洁、可验证与拒答/校准指标
  - 事实性不等于有用性：只报正确率会奖励猜测，必须同时报告校准和错误自信
  - 题库需人工核验来源与时效，标准答案自身错误或过时会系统性污染评估
  - SimpleQA 联合考察正确率与校准/拒答；长文事实性用 SAFE 的搜索增强原子事实评估，FaithBench 揭示摘要幻觉与标注分歧
- 绑定来源 ID：truthfulqa-2021、simpleqa-2024、longform-factuality-2024、faithbench-2024、abstentionbench-2025

### 5. 整体评估：HELM 的多场景多指标设计（`ev.eval.benchmarks.holistic`）
- 文件：`src/content/handbook/eval/eval/benchmarks/holistic.md`
- order：5
- 摘要：HELM 主张评估应覆盖多场景、多指标和统一协议，而不是单一排行榜分数。它固定提示、few-shot 与解码设置，同时报告准确率、校准、鲁棒性、公平性和效率；这种设计揭示了单指标排名会掩盖的风险与权衡。
- 必须覆盖的要点：
  - HELM 用统一协议比较模型，在多个场景下同时报告准确率、校准、鲁棒性、公平与效率
  - 强调模型无关的提示与解码设置，减少因 few-shot、格式和参数不同导致的不公平比较
  - 整体评估揭示单一指标无法表达的安全—有用性权衡与垃圾样本风险
  - 实践启示：静态榜单应公开场景定义、指标族、误差区间与原始结果
  - 整体评估还需覆盖基准审计（BetterBench）与排行榜不确定性（Leaderboard Illusion）；多场景报告应给出误差区间与指标口径
- 绑定来源 ID：helm-2022、betterbench-2024、leaderboard-illusion-2025、errorbars-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `mmlu-2020` · paper · 2020 · Measuring Massive Multitask Language Understanding — Hendrycks et al.；同行评议（ICLR 2021）；MMLU 多任务知识与少样本评测 https://arxiv.org/abs/2009.03300
- `arc-2018` · paper · 2018 · Think you have Solved Question Answering? Try ARC, the AI2 Reasoning Challenge — Peter Clark et al.；预印本；ARC 推理挑战集 https://arxiv.org/abs/1803.05457
- `swe-bench-2023` · paper · 2023 · SWE-bench: Can Language Models Resolve Real-World GitHub Issues? — Carlos E. Jimenez et al.；同行评议（ICLR 2024）；真实仓库 issue 修复基准 https://arxiv.org/abs/2310.06770
- `mmlu-pro-2024` · paper · 2024 · MMLU-Pro: A More Robust and Challenging Multi-Task Language Understanding Benchmark — Yubo Wang, Xueguang Ma, Ge Zhang et al.；NeurIPS 2024；MMLU-Pro 十选项更难题库，缓解 MMLU 饱和与题目质量问题 https://arxiv.org/abs/2406.01574v6
- `gpqa-2023` · paper · 2023 · GPQA: A Graduate-Level Google-Proof Q&A Benchmark — David Rein, Betty Li Hou, Asa Cooper Stickland et al.；同行评议（COLM 2024；arXiv 2023）；研究生水平 Google 不可检索问答基准，用于揭示 MMLU 饱和后的知识与推理测量缺口 https://arxiv.org/abs/2311.12022v1
- `hle-2025` · paper · 2025 · Humanity's Last Exam — Long Phan, Alice Gatti, Ziwen Han et al.；预印本（2025）；Humanity's Last Exam 专家封闭题集，面向基准饱和与前沿能力测量 https://arxiv.org/abs/2501.14249v12
- `frontiermath-2024` · paper · 2024 · FrontierMath: A Benchmark for Evaluating Advanced Mathematical Reasoning in AI — Elliot Glazer, Ege Erdil, Tamay Besiroglu et al.；预印本（2024）；FrontierMath 高难研究级数学基准，用于检验数学推理前沿与题目审核流程 https://arxiv.org/abs/2411.04872v7
- `livecodebench-2024` · paper · 2024 · LiveCodeBench: Holistic and Contamination Free Evaluation of Large Language Models for Code — Naman Jain, King Han, Alex Gu et al.；同行评议（ICLR 2025；arXiv 2024）；LiveCodeBench 按发布时间收集竞赛题，做时间切分与污染受限代码评估 https://arxiv.org/abs/2403.07974v2
- `terminal-bench-2026` · paper · 2026 · Terminal-Bench: Benchmarking Agents on Hard, Realistic Tasks in Command Line Interfaces — Mike A. Merrill, Alexander G. Shaw, Nicholas Carlini et al.；预印本（2026）；Terminal-Bench 终端环境长程任务基准，以执行测试判定终态成功 https://arxiv.org/abs/2601.11868v1
- `mmmu-pro-2024` · paper · 2024 · MMMU-Pro: A More Robust Multi-discipline Multimodal Understanding Benchmark — Xiang Yue, Tianyu Zheng, Yuansheng Ni et al.；ACL 2025 Main；MMMU-Pro 增强多模态基准鲁棒性，加入视觉扰动与纯文本干扰设置 https://arxiv.org/abs/2409.02813v3
- `longform-factuality-2024` · paper · 2024 · Long-form factuality in large language models — Jerry Wei, Chengrun Yang, Xinying Song et al.；NeurIPS 2024；Long-form factuality 提出 SAFE 搜索增强事实性评估与精确率/召回率 https://arxiv.org/abs/2403.18802v4
- `ifbench-2025` · paper · 2025 · Generalizing Verifiable Instruction Following — Valentina Pyatkin, Saumya Malik, Victoria Graf et al.；NeurIPS 2025 D&B；IFBench 以可验证约束泛化指令遵循评测并暴露过拟合 https://arxiv.org/abs/2507.02833v3
- `bigbench-2022` · paper · 2022 · Beyond the Imitation Game: Quantifying and extrapolating the capabilities of language models — Srivastava et al.；同行评议（TMLR 2022）；BIG-bench 协作基准与规模外推 https://arxiv.org/abs/2206.04615
- `cobbe-2021-verifier` · paper · 2021 · Training Verifiers to Solve Math Word Problems — Cobbe et al.；预印本；提出 GSM8K 与结果验证器（ORM）及 Best-of-N 重排序 https://arxiv.org/abs/2110.14168
- `math-2021` · paper · 2021 · Measuring Mathematical Problem Solving With the MATH Dataset — Dan Hendrycks et al.；同行评议；MATH 竞赛数学数据集 https://arxiv.org/abs/2103.03874
- `gsm-symbolic-2024` · paper · 2024 · GSM-Symbolic: Understanding the Limitations of Mathematical Reasoning in Large Language Models — Mirzadeh et al.；同行评议；模板化变体与无关子句降低准确率，质疑形式推理 https://arxiv.org/abs/2410.05229
- `humaneval-2021` · paper · 2021 · Evaluating Large Language Models Trained on Code — Chen et al.；预印本；HumanEval 代码评测与 pass@k https://arxiv.org/abs/2107.03374
- `mbpp-2021` · paper · 2021 · Program Synthesis with Large Language Models — Jacob Austin et al.；预印本；MBPP 程序合成基准 https://arxiv.org/abs/2108.07732
- `swe-bench-pro-2025` · paper · 2025 · SWE-Bench Pro: Can AI Agents Solve Long-Horizon Software Engineering Tasks? — Xiang Deng, Jeff Da, Edwin Pan et al.；预印本/基准；企业级长程软件工程任务 https://arxiv.org/abs/2509.16941v2
- `openai-swebench-verified` · blog · 2024 · Introducing SWE-bench Verified — OpenAI；官方报告；经人工筛选的 SWE-bench 子集 https://openai.com/index/introducing-swe-bench-verified/
- `truthfulqa-2021` · paper · 2021 · TruthfulQA: Measuring How Models Mimic Human Falsehoods — Stephanie Lin et al.；同行评议；TruthfulQA 事实性基准 https://arxiv.org/abs/2109.07958
- `simpleqa-2024` · paper · 2024 · Measuring short-form factuality in large language models — Jason Wei et al.；预印本；SimpleQA 短答案事实性 https://arxiv.org/abs/2411.04368
- `faithbench-2024` · paper · 2024 · FaithBench: A Diverse Hallucination Benchmark for Summarization by Modern LLMs — Forrest Sheng Bao, Miaoran Li, Renyi Qu et al.；同行评议（NAACL 2025；arXiv 2024）；FaithBench 多样化摘要幻觉基准，标注者间分歧与模型幻觉诊断 https://arxiv.org/abs/2410.13210v1
- `abstentionbench-2025` · paper · 2025 · AbstentionBench: Reasoning LLMs Fail on Unanswerable Questions — Polina Kirichenko, Mark Ibrahim, Kamalika Chaudhuri et al.；同行评议（NeurIPS 2025）；不可回答问题上的弃答能力评测，推理模型表现弱 https://arxiv.org/abs/2506.09038v1
- `helm-2022` · paper · 2022 · Holistic Evaluation of Language Models — Liang et al.；同行评议（TMLR 2023）；HELM 多场景、多指标整体评估 https://arxiv.org/abs/2211.09110
- `betterbench-2024` · paper · 2024 · BetterBench: Assessing AI Benchmarks, Uncovering Issues, and Establishing Best Practices — Anka Reuel, Amelia Hardy, Chandler Smith et al.；NeurIPS 2024 Spotlight；BetterBench 审计多个 AI 基准并给出设计与报告最佳实践 https://arxiv.org/abs/2411.12990v1
- `leaderboard-illusion-2025` · paper · 2025 · The Leaderboard Illusion — Shivalika Singh, Yiyang Nan, Alex Wang et al.；同行评议（NeurIPS 2025 Datasets & Benchmarks）；Leaderboard Illusion 分析排行榜数据访问不对称、私有测试与排名博弈 https://arxiv.org/abs/2504.20879v2
- `errorbars-2024` · paper · 2024 · Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations — Evan Miller；预印本；评估误差棒与统计方法 https://arxiv.org/abs/2411.00640
- `swe-rebench-2025` · paper · 2025 · SWE-rebench: An Automated Pipeline for Task Collection and Decontaminated Evaluation of Software Engineering Agents — Ibragim Badertdinov, Alexander Golubev, Maksim Nekrashevich et al.；同行评议（NeurIPS 2025）；自动采集与去污染的 SWE 评测管线 https://arxiv.org/abs/2505.20411v2

单元绑定来源：
- `abstentionbench-2025` · paper · 2025 · AbstentionBench: Reasoning LLMs Fail on Unanswerable Questions — Polina Kirichenko, Mark Ibrahim, Kamalika Chaudhuri et al.；同行评议（NeurIPS 2025）；不可回答问题上的弃答能力评测，推理模型表现弱 https://arxiv.org/abs/2506.09038v1
- `betterbench-2024` · paper · 2024 · BetterBench: Assessing AI Benchmarks, Uncovering Issues, and Establishing Best Practices — Anka Reuel, Amelia Hardy, Chandler Smith et al.；NeurIPS 2024 Spotlight；BetterBench 审计多个 AI 基准并给出设计与报告最佳实践 https://arxiv.org/abs/2411.12990v1
- `bigbench-2022` · paper · 2022 · Beyond the Imitation Game: Quantifying and extrapolating the capabilities of language models — Srivastava et al.；同行评议（TMLR 2022）；BIG-bench 协作基准与规模外推 https://arxiv.org/abs/2206.04615
- `cobbe-2021-verifier` · paper · 2021 · Training Verifiers to Solve Math Word Problems — Cobbe et al.；预印本；提出 GSM8K 与结果验证器（ORM）及 Best-of-N 重排序 https://arxiv.org/abs/2110.14168
- `errorbars-2024` · paper · 2024 · Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations — Evan Miller；预印本；评估误差棒与统计方法 https://arxiv.org/abs/2411.00640
- `faithbench-2024` · paper · 2024 · FaithBench: A Diverse Hallucination Benchmark for Summarization by Modern LLMs — Forrest Sheng Bao, Miaoran Li, Renyi Qu et al.；同行评议（NAACL 2025；arXiv 2024）；FaithBench 多样化摘要幻觉基准，标注者间分歧与模型幻觉诊断 https://arxiv.org/abs/2410.13210v1
- `frontiermath-2024` · paper · 2024 · FrontierMath: A Benchmark for Evaluating Advanced Mathematical Reasoning in AI — Elliot Glazer, Ege Erdil, Tamay Besiroglu et al.；预印本（2024）；FrontierMath 高难研究级数学基准，用于检验数学推理前沿与题目审核流程 https://arxiv.org/abs/2411.04872v7
- `gpqa-2023` · paper · 2023 · GPQA: A Graduate-Level Google-Proof Q&A Benchmark — David Rein, Betty Li Hou, Asa Cooper Stickland et al.；同行评议（COLM 2024；arXiv 2023）；研究生水平 Google 不可检索问答基准，用于揭示 MMLU 饱和后的知识与推理测量缺口 https://arxiv.org/abs/2311.12022v1
- `gsm-symbolic-2024` · paper · 2024 · GSM-Symbolic: Understanding the Limitations of Mathematical Reasoning in Large Language Models — Mirzadeh et al.；同行评议；模板化变体与无关子句降低准确率，质疑形式推理 https://arxiv.org/abs/2410.05229
- `helm-2022` · paper · 2022 · Holistic Evaluation of Language Models — Liang et al.；同行评议（TMLR 2023）；HELM 多场景、多指标整体评估 https://arxiv.org/abs/2211.09110
- `hle-2025` · paper · 2025 · Humanity's Last Exam — Long Phan, Alice Gatti, Ziwen Han et al.；预印本（2025）；Humanity's Last Exam 专家封闭题集，面向基准饱和与前沿能力测量 https://arxiv.org/abs/2501.14249v12
- `humaneval-2021` · paper · 2021 · Evaluating Large Language Models Trained on Code — Chen et al.；预印本；HumanEval 代码评测与 pass@k https://arxiv.org/abs/2107.03374
- `leaderboard-illusion-2025` · paper · 2025 · The Leaderboard Illusion — Shivalika Singh, Yiyang Nan, Alex Wang et al.；同行评议（NeurIPS 2025 Datasets & Benchmarks）；Leaderboard Illusion 分析排行榜数据访问不对称、私有测试与排名博弈 https://arxiv.org/abs/2504.20879v2
- `livecodebench-2024` · paper · 2024 · LiveCodeBench: Holistic and Contamination Free Evaluation of Large Language Models for Code — Naman Jain, King Han, Alex Gu et al.；同行评议（ICLR 2025；arXiv 2024）；LiveCodeBench 按发布时间收集竞赛题，做时间切分与污染受限代码评估 https://arxiv.org/abs/2403.07974v2
- `longform-factuality-2024` · paper · 2024 · Long-form factuality in large language models — Jerry Wei, Chengrun Yang, Xinying Song et al.；NeurIPS 2024；Long-form factuality 提出 SAFE 搜索增强事实性评估与精确率/召回率 https://arxiv.org/abs/2403.18802v4
- `math-2021` · paper · 2021 · Measuring Mathematical Problem Solving With the MATH Dataset — Dan Hendrycks et al.；同行评议；MATH 竞赛数学数据集 https://arxiv.org/abs/2103.03874
- `mbpp-2021` · paper · 2021 · Program Synthesis with Large Language Models — Jacob Austin et al.；预印本；MBPP 程序合成基准 https://arxiv.org/abs/2108.07732
- `mmlu-2020` · paper · 2020 · Measuring Massive Multitask Language Understanding — Hendrycks et al.；同行评议（ICLR 2021）；MMLU 多任务知识与少样本评测 https://arxiv.org/abs/2009.03300
- `mmlu-pro-2024` · paper · 2024 · MMLU-Pro: A More Robust and Challenging Multi-Task Language Understanding Benchmark — Yubo Wang, Xueguang Ma, Ge Zhang et al.；NeurIPS 2024；MMLU-Pro 十选项更难题库，缓解 MMLU 饱和与题目质量问题 https://arxiv.org/abs/2406.01574v6
- `openai-swebench-verified` · blog · 2024 · Introducing SWE-bench Verified — OpenAI；官方报告；经人工筛选的 SWE-bench 子集 https://openai.com/index/introducing-swe-bench-verified/
- `simpleqa-2024` · paper · 2024 · Measuring short-form factuality in large language models — Jason Wei et al.；预印本；SimpleQA 短答案事实性 https://arxiv.org/abs/2411.04368
- `swe-bench-2023` · paper · 2023 · SWE-bench: Can Language Models Resolve Real-World GitHub Issues? — Carlos E. Jimenez et al.；同行评议（ICLR 2024）；真实仓库 issue 修复基准 https://arxiv.org/abs/2310.06770
- `swe-bench-pro-2025` · paper · 2025 · SWE-Bench Pro: Can AI Agents Solve Long-Horizon Software Engineering Tasks? — Xiang Deng, Jeff Da, Edwin Pan et al.；预印本/基准；企业级长程软件工程任务 https://arxiv.org/abs/2509.16941v2
- `swe-rebench-2025` · paper · 2025 · SWE-rebench: An Automated Pipeline for Task Collection and Decontaminated Evaluation of Software Engineering Agents — Ibragim Badertdinov, Alexander Golubev, Maksim Nekrashevich et al.；同行评议（NeurIPS 2025）；自动采集与去污染的 SWE 评测管线 https://arxiv.org/abs/2505.20411v2
- `terminal-bench-2026` · paper · 2026 · Terminal-Bench: Benchmarking Agents on Hard, Realistic Tasks in Command Line Interfaces — Mike A. Merrill, Alexander G. Shaw, Nicholas Carlini et al.；预印本（2026）；Terminal-Bench 终端环境长程任务基准，以执行测试判定终态成功 https://arxiv.org/abs/2601.11868v1
- `truthfulqa-2021` · paper · 2021 · TruthfulQA: Measuring How Models Mimic Human Falsehoods — Stephanie Lin et al.；同行评议；TruthfulQA 事实性基准 https://arxiv.org/abs/2109.07958

## 技术演进上下文

- 阶段「问题背景」：早期 NLP 与 ML 以单一任务指标衡量模型，如分类准确率、翻译 BLEU 和问答 EM。随着任务扩张，研究者发现单指标既无法覆盖泛化、鲁棒性和安全，也难以比较不同模型设定；于是需要更系统的评估问题：究竟测什么、用什么任务、如何聚合。（局限：任务与指标碎片化，缺少对能力构念、评测协议和统计不确定性的统一认识。）
- 阶段「早期方法」：大规模静态基准成为主流：MMLU 测学科知识，GSM8K 与 MATH 测数学推理，HumanEval 与 MBPP 测代码，BIG-bench 覆盖多样任务，TruthfulQA 测真实性。固定题库、统一提示和自动评分让跨模型比较变得便宜、可复现，推动了排行榜与快速迭代。（局限：公开题库很快被训练数据吸收，题目饱和、领域偏英语、格式敏感与任务捷径开始削弱测量。）
- 阶段「方法分化」：评估分化为多条并行路线：静态基准与动态抗污染评估；人工盲评与 LLM-as-a-Judge；单轮生成指标与 Agent 终态/pass^k 评测；通用能力榜与领域/安全专项评估。每条路线各有交换：标准化程度、成本、真实性与可解释性不同，不能彼此替代。（局限：路线之间缺乏统一校准与外部效度验证，跨基准分数和跨裁判结论难以换算。）

## 岗位路径出现位置

- 大模型数据工程师（`data`）：先修知识
- 大模型后训练工程师（`posttraining`）：进阶 · 评估与数据飞轮
- 多模态算法工程师（`multimodal`）：核心阶段 · 多模态评估、具身与端侧部署
- Agent Harness 工程师（`agent-harness`）：先修知识
- AI 评估与安全工程师（`eval-safety`）：核心阶段 · 评估理论与统计
- 对齐与可解释性研究员（`alignment-research`）：先修知识
- 具身智能算法工程师（`embodied`）：先修知识

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

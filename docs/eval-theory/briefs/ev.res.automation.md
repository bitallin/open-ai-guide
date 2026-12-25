# 写作简报 · AI 驱动的科研自动化与自动发现

- 主题 ID：`ev.res.automation`
- 所属方向：`ev.res` · 科学研究方法与实验理论
- 主题页文件：`src/content/handbook/eval/res/automation.md`
- 单元目录：`src/content/handbook/eval/res/automation/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：ev.res.method, ev.res.experiment, ev.res.repro
- 相关主题：ev.res.integrity, ev.res.literature, ev.res.artifact, ev.res.ethics, agt.harness.research, ev.eval.agent
- 方向调研笔记：`docs/eval-theory/research/ev.res.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

LLM Agent 开始承担文献调研、想法生成、实验执行、论文写作与评审。本主题覆盖研究代理基准、端到端发现系统、假设与新颖性评估、验证与复现，以及人类监督与披露；核心张力是自动化吞吐与证据可信度——基准分数、论文产出与真实科学贡献之间仍需可审计的验证链。

## 本模块知识单元（按顺序写独立文件）

### 1. 研究代理基准：ML 工程与科学发现（`ev.res.automation.benchmarks`）
- 文件：`src/content/handbook/eval/res/automation/benchmarks.md`
- order：1
- 摘要：研究代理基准把开放科研任务转成可评分环境，从 Kaggle ML 工程（MLE-bench）、ML 研究流程（MLAgentBench、MLGym）、AI R&D 预算任务（RE-Bench）、数据驱动科学发现（ScienceAgentBench）到完整科研套件（AstaBench）。核心问题是任务真实性、评分器效度、人工基线、算力/时间预算与训练集污染。
- 必须覆盖的要点：
  - 基准需说明任务来源、环境可执行性、评分器（单元测试、隐藏 rubric、专家评审）与人工/专家基线，否则分数不可解释
  - MLE-bench 用 Kaggle 竞赛与奖牌基线、RE-Bench 用专家时间/算力预算、AstaBench 用多任务套件，分别量 ML 工程、R&D 与科研工作流能力
  - 必须报告时间、token、工具调用与算力预算；不控预算的 Agent 排名会被更多尝试或采样混淆
  - 污染与训练集泄漏是核心威胁：需检查任务/答案是否进入预训练与后训练，并使用留出或动态任务
  - 评分器鲁棒性与人工复核：自动 rubric 与 LLM 评审需校准，避免把格式合规或评审偏差当科学能力
- 绑定来源 ID：mle-bench-2024、mlagentbench-2023、rebench-2024、scienceagentbench-2025、mlgym-2025、astabench-2025、evalsafetygap-2026

### 2. 端到端发现系统：从假设到实验闭环（`ev.res.automation.end2end`）
- 文件：`src/content/handbook/eval/res/automation/end2end.md`
- order：2
- 摘要：端到端系统把想法生成、代码与实验执行、结果分析与论文写作连成闭环：AI Scientist 及其 v2 用 agentic tree search 自动生成与评审论文，Co-Scientist 以多 Agent 辩论生成并验证生物医学假设，Virtual Lab 让 Agent 设计纳米抗体并进入湿实验验证。关键是区分「可运行流水线」与「产生可靠科学发现」。
- 必须覆盖的要点：
  - 端到端闭环包括假设/计划、实验实现、结果解释、写作与内部评审，每一环都会传播错误
  - AI Scientist 类系统证明可以低成本产出完整论文草稿，但新颖性、正确性与评审可靠性需独立验证
  - Co-Scientist 用多 Agent 生成、辩论、排序与验证，展示假设空间扩展与湿实验闭环的可行路径
  - Virtual Lab 用专家评审与实验验证连接计算假设和真实实验，说明干实验与湿实验联合验证的重要性
  - 端到端产出必须报告人工介入点、模型/工具版本、失败运行与验证方式，不把单次成功当通用发现能力
- 绑定来源 ID：ai-scientist-2024、ai-scientist-v2-2025、coscientist-2025、virtual-lab-2025、paperbench-2025

### 3. 假设生成、想法评估与新颖性（`ev.res.automation.hypothesis`）
- 文件：`src/content/handbook/eval/res/automation/hypothesis.md`
- order：3
- 摘要：自动研究的核心不是写代码而是提出有价值且可检验的想法。AI Idea Bench、ResearchAgent 等评估想法生成与文献迭代，NoveltyBench 评估输出多样性与新颖性；难点是新奇与可行、正确、重要的权衡，以及用 LLM 评审想法时的偏差。
- 必须覆盖的要点：
  - 想法评估需分开新颖性、可行性、正确性/可检验性、重要性与文献依据，不能压成单一「创意分」
  - 研究想法生成应基于文献检索与缺口定位，输出竞争假设和可证伪预测，而非只给标题
  - 多样性/新颖性指标（如 NoveltyBench 的语义多样性）与专家判断可能不一致，需报告指标定义与人工复核
  - LLM 评审会受表面表达、熟悉度与自我偏好影响，想法评分必须盲化、随机化并校准
  - 评估集应防污染与防想法泄漏：训练或提示中出现过的想法不能作为新颖性证据
- 绑定来源 ID：ai-idea-bench-2025、noveltybench-2025、researchagent-2024、paperbench-2025、self-preference-2024

### 4. 验证、复现与科学可信度（`ev.res.automation.verification`）
- 文件：`src/content/handbook/eval/res/automation/verification.md`
- order：4
- 摘要：自动化系统可以生成大量看似合理的论文、代码与结论，验证成为瓶颈。PaperBench 评估 Agent 复制论文的能力，CORE-Bench 与 REPRO-Bench 评估计算与社会科学的可复现性判断，IntegrityBench 评估作为 co-scientist 的研究诚信；需要区分复现实验、验证结论与评估科学贡献。
- 必须覆盖的要点：
  - 验证层级：代码可运行、结果可复现、结论可核对、主张与证据一致；不同层级需不同评分器
  - PaperBench 用 rubric 分解论文复制任务，CORE-Bench 与 REPRO-Bench 用可执行环境与真实论文检查复现判断
  - 自动验证器本身需被验证：rubric 覆盖、评审一致性、对抗样本与人工抽检缺一不可
  - 证据链审计：保存实验配置、日志、数据/模型版本与失败尝试，支持第三方复核
  - 科学可信度不等于能复现代码：还需检查假设是否被支持、基线是否公平、统计不确定性与外部效度
- 绑定来源 ID：paperbench-2025、corebench-2024、reprobench-2025、integritybench-2026、reforms-2024、errorbars-2024

### 5. 人类监督、披露与责任（`ev.res.automation.governance`）
- 文件：`src/content/handbook/eval/res/automation/governance.md`
- order：5
- 摘要：自动研究系统把「谁对科学结论负责」推到前台：需要人类在假设选择、实验批准、结果解释与论文署名中承担实质责任，披露 AI 使用范围与模型版本，并防止评审或评估被自动化操纵。IntegrityBench 与同行评审风险研究给出可评估的诚信维度。
- 必须覆盖的要点：
  - 人类监督要落在实质决策点（假设批准、高风险实验、论文主张与署名），不是形式化点击确认
  - 披露 AI 使用范围、模型/工具版本、提示与人工修改比例，作者对内容与引用真实性负责
  - 自动评审与自动验证器需防提示注入、隐私泄露、利益冲突与自评偏差，且不能替代外部同行评审
  - 高风险领域（生物、化学、网络、医疗）需额外双重用途与安全审查，限制自主实验执行
  - 审查应覆盖整个生命周期：数据/文献许可、实验安全、结果发布、署名与撤稿责任
- 绑定来源 ID：integritybench-2026、llm-peer-review-risks-2024、llm-scholarly-peer-review-2025、international-ai-safety-report-2025、icmje、neurips-ethics

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `mle-bench-2024` · paper · 2024 · MLE-bench: Evaluating Machine Learning Agents on Machine Learning Engineering — Jun Shern Chan, Neil Chowdhury, Oliver Jaffe et al.；同行评议（ICLR 2025 Oral）；MLE-bench 用 Kaggle 机器学习工程任务评估 Agent 端到端实验能力 https://arxiv.org/abs/2410.07095v6
- `rebench-2024` · paper · 2024 · RE-Bench: Evaluating frontier AI R&D capabilities of language model agents against human experts — Hjalmar Wijk, Tao Lin, Joel Becker et al.；预印本（2024-11）；对比人类专家与前沿模型 Agent 的 AI R&D 任务基准 https://arxiv.org/abs/2411.15114v2
- `paperbench-2025` · paper · 2025 · PaperBench: Evaluating AI's Ability to Replicate AI Research — Giulio Starace, Oliver Jaffe, Dane Sherburn et al.；预印本（2025-04）；以复制 AI 研究论文为任务并含 rubric 的 Agent 基准 https://arxiv.org/abs/2504.01848v3
- `ai-scientist-2024` · paper · 2024 · The AI Scientist: Towards Fully Automated Open-Ended Scientific Discovery — Chris Lu, Cong Lu, Robert Tjarko Lange et al.；预印本（2024-08）；端到端生成想法、实验、论文与评审的 AI Scientist https://arxiv.org/abs/2408.06292v3
- `coscientist-2025` · paper · 2025 · Accelerating scientific discovery with Co-Scientist — Juraj Gottweis, Wei-Hung Weng, Alexander Daryin et al.；预印本（2025-02；abs comment 标注 Nature 2026）；多 Agent 科学假设生成与验证系统 Co-Scientist https://arxiv.org/abs/2502.18864v2
- `astabench-2025` · paper · 2025 · AstaBench: Rigorous Benchmarking of AI Agents with a Scientific Research Suite — Jonathan Bragg, Mike D'Arcy, Nishant Balepur et al.；同行评议（ICLR 2026，abs comment）；AI2 科学研究任务套件与 Agent 基准 https://arxiv.org/abs/2510.21652v2
- `corebench-2024` · paper · 2024 · CORE-Bench: Fostering the Credibility of Published Research Through a Computational Reproducibility Agent Benchmark — Zachary S. Siegel, Sayash Kapoor, Nitya Nadgir et al.；预印本（2024-09）；计算可复现性 Agent 基准 CORE-Bench https://arxiv.org/abs/2409.11363v2
- `integritybench-2026` · paper · 2026 · IntegrityBench: Can LLMs Be Trusted as Co-Scientists? A Research Integrity Benchmark — Sai Sidhanth Manoharan Jayanthi, Yash Tripathi, Silu Sharma et al.；同行评议（NeurIPS 2026 Main，abs comment）；LLM 作为 co-scientist 的研究诚信基准 https://arxiv.org/abs/2608.12345v2
- `mlagentbench-2023` · paper · 2023 · MLAgentBench: Evaluating Language Agents on Machine Learning Experimentation — Qian Huang, Jian Vora, Percy Liang et al.；预印本（2023-10）；语言 Agent 在 ML 实验流程中的端到端基准 https://arxiv.org/abs/2310.03302v2
- `scienceagentbench-2025` · paper · 2024 · ScienceAgentBench: Toward Rigorous Assessment of Language Agents for Data-Driven Scientific Discovery — Ziru Chen, Shijie Chen, Yuting Ning et al.；同行评议（ICLR 2025，abs comment）；数据驱动科学发现 Agent 基准 https://arxiv.org/abs/2410.05080v3
- `mlgym-2025` · paper · 2025 · MLGym: A New Framework and Benchmark for Advancing AI Research Agents — Deepak Nathani, Lovish Madaan, Nicholas Roberts et al.；预印本（2025-02）；面向 AI 研究 Agent 的强化学习框架与基准 https://arxiv.org/abs/2502.14499v1
- `ai-scientist-v2-2025` · paper · 2025 · The AI Scientist-v2: Workshop-Level Automated Scientific Discovery via Agentic Tree Search — Yutaro Yamada, Robert Tjarko Lange, Cong Lu et al.；预印本（2025-04）；agentic tree search 驱动的 AI Scientist-v2 工作坊级自动发现 https://arxiv.org/abs/2504.08066v1
- `virtual-lab-2025` · paper · 2025 · The Virtual Lab of AI agents designs new SARS-CoV-2 nanobodies — Swanson et al.；同行评议期刊（Nature 2025-07-29）；AI agents 设计纳米抗体并有湿实验验证 https://doi.org/10.1038/s41586-025-09442-9
- `ai-idea-bench-2025` · paper · 2025 · AI Idea Bench 2025: AI Research Idea Generation Benchmark — Yansheng Qiu, Haoquan Zhang, Zhaopan Xu et al.；预印本（2025-04）；AI 研究想法生成基准 https://arxiv.org/abs/2504.14191v3
- `noveltybench-2025` · paper · 2025 · NoveltyBench: Evaluating Language Models for Humanlike Diversity — Yiming Zhang, Harshita Diddee, Susan Holm et al.；预印本（2025-04）；评估语言模型输出多样性与新颖性的基准 https://arxiv.org/abs/2504.05228v4
- `researchagent-2024` · paper · 2024 · ResearchAgent: Iterative Research Idea Generation over Scientific Literature with Large Language Models — Jinheon Baek, Sujay Kumar Jauhar, Silviu Cucerzan et al.；同行评议（NAACL 2025，abs comment）；基于文献迭代生成研究想法与方法的系统 https://arxiv.org/abs/2404.07738v2
- `self-preference-2024` · paper · 2024 · LLM Evaluators Recognize and Favor Their Own Generations — Arjun Panickssery et al.；同行评议；评估者自我偏好 https://arxiv.org/abs/2404.13076
- `reprobench-2025` · paper · 2025 · REPRO-Bench: Can Agentic AI Systems Assess the Reproducibility of Social Science Research? — Chuxuan Hu, Liyun Zhang, Yeji Lim et al.；同行评议（ACL 2025 Findings，abs comment）；评估 Agent 判断社会科学研究可复现性的基准 https://arxiv.org/abs/2507.18901v1
- `reforms-2024` · paper · 2023 · REFORMS: Reporting Standards for Machine Learning Based Science — Sayash Kapoor, Emily Cantrell, Kenny Peng et al.；同行评议期刊（Science Advances 2024-05-03；arXiv 2023）；ML 科学研究报告清单 REFORMS https://arxiv.org/abs/2308.07832v2
- `errorbars-2024` · paper · 2024 · Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations — Evan Miller；预印本；评估误差棒与统计方法 https://arxiv.org/abs/2411.00640
- `llm-peer-review-risks-2024` · paper · 2024 · Are We There Yet? Revealing the Risks of Utilizing Large Language Models in Scholarly Peer Review — Rui Ye, Xianghe Pang, Jingyi Chai et al.；预印本（2024-12）；LLM 用于学术同行评审的风险分析 https://arxiv.org/abs/2412.01708v1
- `llm-scholarly-peer-review-2025` · paper · 2025 · Large Language Models Penetration in Scholarly Writing and Peer Review — Li Zhou, Ruijie Zhang, Xunlian Dai et al.；预印本（2025-02）；LLM 在学术写作与同行评审中的渗透与风险 https://arxiv.org/abs/2502.11193v1
- `international-ai-safety-report-2025` · report · 2025 · International AI Safety Report 2025 — Yoshua Bengio et al.；国际专家报告（2025-01）；前沿 AI 安全与风险证据 https://internationalaisafetyreport.org/publication/international-ai-safety-report-2025
- `icmje` · standard · 2024 · Recommendations for the Conduct, Reporting, Editing, and Publication of Scholarly Work in Medical Journals — International Committee of Medical Journal Editors (ICMJE)；官方伦理准则（页面 2026-01 更新，持续更新）；作者、编辑与同行评议伦理准则 https://www.icmje.org/recommendations/
- `neurips-ethics` · docs · 2024 · NeurIPS Ethics Guidelines — NeurIPS；会议伦理准则 https://neurips.cc/public/EthicsGuidelines
- `evalsafetygap-2026` · survey · 2026 · EvalSafetyGap: A Hybrid Survey and Conceptual Framework for LLM Evaluation-Safety Failures — Buğra Alperen Uluırmak et al.；2026 预印本综述（373 项研究）；证据尚待同行评议 https://arxiv.org/abs/2606.30219

单元绑定来源：
- `ai-idea-bench-2025` · paper · 2025 · AI Idea Bench 2025: AI Research Idea Generation Benchmark — Yansheng Qiu, Haoquan Zhang, Zhaopan Xu et al.；预印本（2025-04）；AI 研究想法生成基准 https://arxiv.org/abs/2504.14191v3
- `ai-scientist-2024` · paper · 2024 · The AI Scientist: Towards Fully Automated Open-Ended Scientific Discovery — Chris Lu, Cong Lu, Robert Tjarko Lange et al.；预印本（2024-08）；端到端生成想法、实验、论文与评审的 AI Scientist https://arxiv.org/abs/2408.06292v3
- `ai-scientist-v2-2025` · paper · 2025 · The AI Scientist-v2: Workshop-Level Automated Scientific Discovery via Agentic Tree Search — Yutaro Yamada, Robert Tjarko Lange, Cong Lu et al.；预印本（2025-04）；agentic tree search 驱动的 AI Scientist-v2 工作坊级自动发现 https://arxiv.org/abs/2504.08066v1
- `astabench-2025` · paper · 2025 · AstaBench: Rigorous Benchmarking of AI Agents with a Scientific Research Suite — Jonathan Bragg, Mike D'Arcy, Nishant Balepur et al.；同行评议（ICLR 2026，abs comment）；AI2 科学研究任务套件与 Agent 基准 https://arxiv.org/abs/2510.21652v2
- `corebench-2024` · paper · 2024 · CORE-Bench: Fostering the Credibility of Published Research Through a Computational Reproducibility Agent Benchmark — Zachary S. Siegel, Sayash Kapoor, Nitya Nadgir et al.；预印本（2024-09）；计算可复现性 Agent 基准 CORE-Bench https://arxiv.org/abs/2409.11363v2
- `coscientist-2025` · paper · 2025 · Accelerating scientific discovery with Co-Scientist — Juraj Gottweis, Wei-Hung Weng, Alexander Daryin et al.；预印本（2025-02；abs comment 标注 Nature 2026）；多 Agent 科学假设生成与验证系统 Co-Scientist https://arxiv.org/abs/2502.18864v2
- `errorbars-2024` · paper · 2024 · Adding Error Bars to Evals: A Statistical Approach to Language Model Evaluations — Evan Miller；预印本；评估误差棒与统计方法 https://arxiv.org/abs/2411.00640
- `evalsafetygap-2026` · survey · 2026 · EvalSafetyGap: A Hybrid Survey and Conceptual Framework for LLM Evaluation-Safety Failures — Buğra Alperen Uluırmak et al.；2026 预印本综述（373 项研究）；证据尚待同行评议 https://arxiv.org/abs/2606.30219
- `icmje` · standard · 2024 · Recommendations for the Conduct, Reporting, Editing, and Publication of Scholarly Work in Medical Journals — International Committee of Medical Journal Editors (ICMJE)；官方伦理准则（页面 2026-01 更新，持续更新）；作者、编辑与同行评议伦理准则 https://www.icmje.org/recommendations/
- `integritybench-2026` · paper · 2026 · IntegrityBench: Can LLMs Be Trusted as Co-Scientists? A Research Integrity Benchmark — Sai Sidhanth Manoharan Jayanthi, Yash Tripathi, Silu Sharma et al.；同行评议（NeurIPS 2026 Main，abs comment）；LLM 作为 co-scientist 的研究诚信基准 https://arxiv.org/abs/2608.12345v2
- `international-ai-safety-report-2025` · report · 2025 · International AI Safety Report 2025 — Yoshua Bengio et al.；国际专家报告（2025-01）；前沿 AI 安全与风险证据 https://internationalaisafetyreport.org/publication/international-ai-safety-report-2025
- `llm-peer-review-risks-2024` · paper · 2024 · Are We There Yet? Revealing the Risks of Utilizing Large Language Models in Scholarly Peer Review — Rui Ye, Xianghe Pang, Jingyi Chai et al.；预印本（2024-12）；LLM 用于学术同行评审的风险分析 https://arxiv.org/abs/2412.01708v1
- `llm-scholarly-peer-review-2025` · paper · 2025 · Large Language Models Penetration in Scholarly Writing and Peer Review — Li Zhou, Ruijie Zhang, Xunlian Dai et al.；预印本（2025-02）；LLM 在学术写作与同行评审中的渗透与风险 https://arxiv.org/abs/2502.11193v1
- `mlagentbench-2023` · paper · 2023 · MLAgentBench: Evaluating Language Agents on Machine Learning Experimentation — Qian Huang, Jian Vora, Percy Liang et al.；预印本（2023-10）；语言 Agent 在 ML 实验流程中的端到端基准 https://arxiv.org/abs/2310.03302v2
- `mle-bench-2024` · paper · 2024 · MLE-bench: Evaluating Machine Learning Agents on Machine Learning Engineering — Jun Shern Chan, Neil Chowdhury, Oliver Jaffe et al.；同行评议（ICLR 2025 Oral）；MLE-bench 用 Kaggle 机器学习工程任务评估 Agent 端到端实验能力 https://arxiv.org/abs/2410.07095v6
- `mlgym-2025` · paper · 2025 · MLGym: A New Framework and Benchmark for Advancing AI Research Agents — Deepak Nathani, Lovish Madaan, Nicholas Roberts et al.；预印本（2025-02）；面向 AI 研究 Agent 的强化学习框架与基准 https://arxiv.org/abs/2502.14499v1
- `neurips-ethics` · docs · 2024 · NeurIPS Ethics Guidelines — NeurIPS；会议伦理准则 https://neurips.cc/public/EthicsGuidelines
- `noveltybench-2025` · paper · 2025 · NoveltyBench: Evaluating Language Models for Humanlike Diversity — Yiming Zhang, Harshita Diddee, Susan Holm et al.；预印本（2025-04）；评估语言模型输出多样性与新颖性的基准 https://arxiv.org/abs/2504.05228v4
- `paperbench-2025` · paper · 2025 · PaperBench: Evaluating AI's Ability to Replicate AI Research — Giulio Starace, Oliver Jaffe, Dane Sherburn et al.；预印本（2025-04）；以复制 AI 研究论文为任务并含 rubric 的 Agent 基准 https://arxiv.org/abs/2504.01848v3
- `rebench-2024` · paper · 2024 · RE-Bench: Evaluating frontier AI R&D capabilities of language model agents against human experts — Hjalmar Wijk, Tao Lin, Joel Becker et al.；预印本（2024-11）；对比人类专家与前沿模型 Agent 的 AI R&D 任务基准 https://arxiv.org/abs/2411.15114v2
- `reforms-2024` · paper · 2023 · REFORMS: Reporting Standards for Machine Learning Based Science — Sayash Kapoor, Emily Cantrell, Kenny Peng et al.；同行评议期刊（Science Advances 2024-05-03；arXiv 2023）；ML 科学研究报告清单 REFORMS https://arxiv.org/abs/2308.07832v2
- `reprobench-2025` · paper · 2025 · REPRO-Bench: Can Agentic AI Systems Assess the Reproducibility of Social Science Research? — Chuxuan Hu, Liyun Zhang, Yeji Lim et al.；同行评议（ACL 2025 Findings，abs comment）；评估 Agent 判断社会科学研究可复现性的基准 https://arxiv.org/abs/2507.18901v1
- `researchagent-2024` · paper · 2024 · ResearchAgent: Iterative Research Idea Generation over Scientific Literature with Large Language Models — Jinheon Baek, Sujay Kumar Jauhar, Silviu Cucerzan et al.；同行评议（NAACL 2025，abs comment）；基于文献迭代生成研究想法与方法的系统 https://arxiv.org/abs/2404.07738v2
- `scienceagentbench-2025` · paper · 2024 · ScienceAgentBench: Toward Rigorous Assessment of Language Agents for Data-Driven Scientific Discovery — Ziru Chen, Shijie Chen, Yuting Ning et al.；同行评议（ICLR 2025，abs comment）；数据驱动科学发现 Agent 基准 https://arxiv.org/abs/2410.05080v3
- `self-preference-2024` · paper · 2024 · LLM Evaluators Recognize and Favor Their Own Generations — Arjun Panickssery et al.；同行评议；评估者自我偏好 https://arxiv.org/abs/2404.13076
- `virtual-lab-2025` · paper · 2025 · The Virtual Lab of AI agents designs new SARS-CoV-2 nanobodies — Swanson et al.；同行评议期刊（Nature 2025-07-29）；AI agents 设计纳米抗体并有湿实验验证 https://doi.org/10.1038/s41586-025-09442-9

## 技术演进上下文

- 阶段「技术突破」：制度化工具出现：NeurIPS ML 可复现性清单与论文 checklist、实验追踪（W&B）与配置版本化、PyTorch 随机性文档、OSF 预注册、开放数据与 artifact 评审。模型卡、数据卡与系统卡把用途、偏差、许可和版本记录标准化；bootstrap 与误差棒成为评估报告惯例。（局限：清单可能流于形式，私有模型/数据无法完全开放；模型卡和系统卡未必被下游真正阅读或验证。）
- 阶段「当前主流」：主流研究实践包括：预注册分析计划（或实验登记）、配对/分层 bootstrap 置信区间、效应量与功效报告、多重比较校正、固定随机种子与多次运行、公开代码/数据/提示、使用实验追踪和论文清单；AI 论文普遍附模型卡或系统卡，评估强调误差棒和污染控制。（局限：执行质量参差，计算与隐私限制让完全开放困难；统计规范在会议之间仍不统一。）
- 阶段「前沿探索」：2025–2026 前沿关注缩放律外推的可信度与拟合 uncertainties、LLM 辅助系统综述与文献筛选的风险、Agent 自动化实验的可审计性、模型评估的可复现性（私有 API 与版本漂移）、数据许可与双重用途审查，以及在开放科学与安全控制之间建立分级发布规范。（局限：自动化研究与 LLM 辅助综述带来幻觉引用、选择性综合与责任归属问题，尚无成熟标准。）
- 阶段「开放问题」：开放问题包括：小规模缩放律在何种区间、指标与数据分布下能可靠外推到前沿规模；如何为 LLM 驱动的研究自动化建立可审计的假设—证据链与复现标准；模型卡/数据卡是否真正改变下游风险决策；以及双重用途研究与开放科学之间如何制定可操作的发布阈值与审查流程。（局限：这些问题涉及方法学、激励结构与制度设计，缺少跨学科长期数据与统一评估。）

## 岗位路径出现位置

- 大模型算法研究员（`researcher`）：核心阶段 · 研究流程与科学交付
- AI 评估与安全工程师（`eval-safety`）：进阶 · 研究质量与证据
- 对齐与可解释性研究员（`alignment-research`）：进阶 · 可扩展监督与科学方法

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

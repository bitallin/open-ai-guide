# 大模型算法研究员指南 · 写作简报（供分篇作者使用）

## 这本书是什么

面向从初学者到专家的《大模型算法研究员》在线技术书，共 10 篇 / 21 章 / 92 页。读者顺着目录从第 1 页读到最后即可建立完整研究能力。不是论文综述，不是 API 手册，不是术语表。

贯穿案例：Vela Lab 的研究平台 **Forge**、评估系统 **Lens** 与数据归因工具 **Trace**；模型线 **Vela-7B/70B → Vela-R1（推理 RL）→ Vela-M（多模态）→ Vela-A（Agent）**。每页可自然引用，但不要每页都从头讲一遍。

写作风格参考：`src/content/guides/rl-engineer/what-is-rl-engineer.mdx`、`src/content/guides/rl-engineer/rl-first-principles.mdx`、`src/content/guides/posttrain-engineer/policy-optimization-and-group-advantages.mdx`（只学节奏与密度，不照抄内容）。目标：**简洁但不浅薄，专业但不晦涩，深入但不冗长**。每页只回答一个核心问题。

## 硬约束（校验器会检查）

1. 文件位置：`src/content/guides/researcher/<slug>.mdx`，slug 必须与 `guide-spec.json` 一致。
2. frontmatter 必填：`title`、`summary`（≥20 字符）、`updated: 2026-12-30`、`atoms`（照抄本页 spec，不要增删）、`outcomes`（2–4 条）。
3. 正文 **1500–2100 汉字**（硬下限 1100，硬上限 2600；不要靠代码/英文凑字数），至少 3 个 `##` 二级标题（建议 4–6 个）。
4. `<Insight>` 恰好一次，放在开头，给可复述的核心结论（2–4 句）。
5. `<Reflection>`、`<Exercise title="..." level="..." time="...">`、`<FurtherReading>` 各一次；`<Warning>` 或 `<Compare>` 至少一次。
6. 每页至少一种具体材料：代码、公式、表格、最小例子、Mermaid 图或 `<Example>`；最好 2 种以上。
7. 公式用 `$...$` / `$$...$$`；**公式内部不能有中文**；正文不要出现裸 `<`（用“小于/高于”或反引号代码）；不要写 `$100` 这种非公式美元符号。
8. 只使用已注册的 MDX 组件：`Insight, Warning, Tip, Note, Callout, Example, Compare, CompareSide, Disclosure, Reflection, Exercise, Quote, Figure, FurtherReading, Term, AtomRef, Mermaid`。`<Term>` 的 atom 必须是真实知识 ID。
9. `FurtherReading` 用 3–5 条：至少 1 条站内 `[标题](topic:<id>)` 或 `[标题](unit:<id>)`，其余为真实外部论文/官方文档链接。**不要虚构链接、论文、编号或数字**；本指南的 arXiv 链接已逐一经 arXiv API 核验。
10. 文末自检：`GUIDE_ROLE=researcher node scripts/guide-page-lint.mjs <本批所有slug>` 全部 ✅；整书 `node scripts/guide-report.mjs --role researcher --strict` 0 issues / 0 warnings。

## 可引用的真实外部来源（优先从中选，不确定就不要放）

- Attention Is All You Need: https://arxiv.org/abs/1706.03762 ；BERT: https://arxiv.org/abs/1810.04805 ；GPT-3: https://arxiv.org/abs/2005.14165
- Scaling Laws (Kaplan): https://arxiv.org/abs/2001.08361 ；Chinchilla: https://arxiv.org/abs/2203.15556 ；Data-Constrained: https://arxiv.org/abs/2305.16264
- Adam: https://arxiv.org/abs/1412.6980 ；Large-Batch Training: https://arxiv.org/abs/1812.06162 ；Mixed Precision: https://arxiv.org/abs/1710.03740
- Megatron-LM: https://arxiv.org/abs/1909.08053 ；ZeRO: https://arxiv.org/abs/1910.02054 ；GSPO: https://arxiv.org/abs/2507.18071
- Scaling Laws for Transfer: https://arxiv.org/abs/2102.01293 ；Emergent Abilities: https://arxiv.org/abs/2206.07682 ；Mirage: https://arxiv.org/abs/2304.15004
- RoFormer (RoPE): https://arxiv.org/abs/2104.09864 ；YaRN: https://arxiv.org/abs/2309.00071 ；Position Interpolation: https://arxiv.org/abs/2306.15595
- Switch Transformers: https://arxiv.org/abs/2101.03961 ；Mamba: https://arxiv.org/abs/2312.00752 ；LLaDA: https://arxiv.org/abs/2502.09992 ；NSA: https://arxiv.org/abs/2502.11089
- SentencePiece: https://arxiv.org/abs/1808.06226 ；Multi-token Prediction: https://arxiv.org/abs/2404.19737
- Data Mixing Laws: https://arxiv.org/abs/2403.16952 ；Dedup: https://arxiv.org/abs/2107.06499 ；Textbooks Are All You Need: https://arxiv.org/abs/2306.11644
- Self-Instruct: https://arxiv.org/abs/2212.10560 ；LoRA: https://arxiv.org/abs/2106.09685 ；InstructGPT: https://arxiv.org/abs/2203.02155
- DPO: https://arxiv.org/abs/2305.18290 ；Reward Model Overoptimization: https://arxiv.org/abs/2210.10760 ；Constitutional AI: https://arxiv.org/abs/2212.08073
- CoT: https://arxiv.org/abs/2201.11903 ；Let's Verify Step by Step: https://arxiv.org/abs/2305.20050 ；Self-Consistency: https://arxiv.org/abs/2203.11171
- PPO: https://arxiv.org/abs/1707.06347 ；GAE: https://arxiv.org/abs/1506.02438 ；DeepSeekMath/GRPO: https://arxiv.org/abs/2402.03300 ；DeepSeek-R1: https://arxiv.org/abs/2501.12948 ；DAPO: https://arxiv.org/abs/2503.14476
- Test-Time Compute: https://arxiv.org/abs/2408.03314 ；Large Language Monkeys: https://arxiv.org/abs/2407.21787 ；s1: https://arxiv.org/abs/2501.19393
- Toolformer: https://arxiv.org/abs/2302.04761 ；ReAct: https://arxiv.org/abs/2210.03629 ；SWE-bench: https://arxiv.org/abs/2310.06770
- CQL: https://arxiv.org/abs/2006.04779 ；Decision Transformer: https://arxiv.org/abs/2106.01345 ；AI Control: https://arxiv.org/abs/2312.06942 ；Weak-to-Strong: https://arxiv.org/abs/2312.09390
- TCAV: https://arxiv.org/abs/1711.11279 ；Grokking progress measures: https://arxiv.org/abs/2301.05217 ；Activation Patching/IOI: https://arxiv.org/abs/2202.05262
- Towards Monosemanticity: https://transformer-circuits.pub/2023/monosemantic-features ；Scaling Monosemanticity: https://transformer-circuits.pub/2024/scaling-monosemanticity
- CLIP: https://arxiv.org/abs/2103.00020 ；Visual Instruction Tuning: https://arxiv.org/abs/2304.08485 ；DDPM: https://arxiv.org/abs/2006.11239 ；Domain Randomization: https://arxiv.org/abs/1703.06907
- LLM-as-a-Judge: https://arxiv.org/abs/2306.05685 ；Length-Controlled AlpacaEval: https://arxiv.org/abs/2404.04475 ；HELM: https://arxiv.org/abs/2211.09110
- Model Cards: https://arxiv.org/abs/1810.03993 ；Datasheets for Datasets: https://arxiv.org/abs/1803.09010 ；Influence Functions: https://arxiv.org/abs/1703.04730 ；Datamodels: https://arxiv.org/abs/2202.00622
- TIES-Merging: https://arxiv.org/abs/2306.01708 ；Task Arithmetic: https://arxiv.org/abs/2212.04089 ；AI Scientist: https://arxiv.org/abs/2408.06292 ；MLE-bench: https://arxiv.org/abs/2410.07095
- AlphaFold: https://www.nature.com/articles/s41586-021-03819-2 ；FunSearch: https://www.nature.com/articles/s41586-023-06924-6
- 官方文档与工具：The Turing Way https://the-turing-way.netlify.app/ ；Reproducibility Checklist https://www.cs.mcgill.ca/~jpineau/ReproducibilityChecklist.pdf ；Papers with Code https://paperswithcode.com/

## 内容要求

- **先问题后定义**：从读者熟悉的真实研究困境切入，再给直觉、原理与例子。避免“首先/其次/最后”的机械罗列和空泛套话。
- **准确**：区分经典结论、行业主流、前沿试点与观察项；涉及数字/论文结论必须可追溯；不要声称“所有模型”“必然”。教学数字标注“示意/算例/假设”。
- **边界**：每页写清适用条件、失败模式；`Warning` 要具体，不要“要注意安全”这种空话。
- **连贯**：结尾用一两句自然承接下一篇，但不要写“下一篇我们将”。不要写“本节将介绍”。
- **术语**：首次出现给英文与一句定义；可内联 `<Term>`，但不要每页堆很多。全书的 Term/AtomRef 分布由编辑平衡。
- **数学**：推导简洁、符号定义清楚；复杂推导放 `<Disclosure>`。公式内禁止中文。
- **例子**：尽量给数字最小例子（如效应量、置信区间、显存估算、pass@k、KL 预算），数字应合理、可手算。
- **代码**：Python 优先，短而正确；不要伪代码却标 python；代码中不出现中文全角引号。
- **多样性**：不要每页都是同一个模板。按内容选择推导型、故障型、对照型、实现型、决策型结构。
- **原创与复讲**：共享知识结合研究员语境重讲，不复制站内原子正文或其它指南的段落。

## 一致性约定

- 组织与案例：**Vela Lab**；**Forge**（研究平台）、**Lens**（评估系统）、**Trace**（数据归因）；模型线 **Vela-7B/70B → Vela-R1 → Vela-M → Vela-A**。
- 符号：效应量 $\Delta$、置信区间 CI、最小可检测效应 MDE、算力 $C\approx6ND$、幂律 $L(N,D)=E+A/N^{\alpha}+B/D^{\beta}$、KL 系数 $\beta$、组大小 $G$、裁剪 $\epsilon$、学习率 $\eta$、pass@k 无偏估计。
- 统计口径：配对比较优先 McNemar 与配对 bootstrap；多重比较 Holm/BH；只报效应量+区间，不只报 p 值；pass@k 用无偏估计并说明 $n,k,c$。
- 研究流程八步（WF1–WF8）与六类面试题（F/P/D/S/SD/FU）在各页引用一致。
- 2025–2026 的工作标注为预印本/试点/观察，不写成定论；不编造未核实的论文编号或数字。
- 安全治理：研究员负责把假设、证据、权衡与风险显式化并可复核，不替代产品/政策/法务的最终决策。

## 建议节奏（每页结构，不必机械套用）

1. `<Insight>`：一句话结论 + 展开。
2. 问题场景（2–4 段）：读者熟悉的研究困境或真实失败。
3. `## 机制/原理`：定义、公式、图或表；关键推导放正文或 Disclosure。
4. `## 例子/实践`：最小数值例、代码或故障案例。
5. `## 边界与误区`：Warning/Compare。
6. 小结与自然承接（1–2 句）。
7. `<Reflection>`、`<Exercise>`、`<FurtherReading>`。

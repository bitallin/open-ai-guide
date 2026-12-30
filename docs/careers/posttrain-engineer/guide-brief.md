# 后训练指南写作简报（供分篇作者使用）

## 这本书是什么

面向从初学者到专家的《大模型后训练工程师》在线技术书，共 10 篇 / 22 章 / 80 页。读者顺着目录从第 1 页读到最后即可建立完整能力。不是论文综述，不是 API 手册，不是术语表。

贯穿案例：Meridian Lab 的 **Atlas 基座**（7B/32B）经过后训练变成 **Mira 助手**。阶段标记：M0 行为契约、M1 SFT、M2 偏好/DPO、M3 RLVR、M4 Agentic RL、M5 安全与发布。每页可自然引用这个案例，但不要每页都从头讲一遍。

写作风格参考：`src/content/guides/pretraining-engineer/a-day-in-pretraining.mdx`、`src/content/guides/data-engineer/what-makes-data-valuable.mdx`（只学节奏和密度，不要照抄内容）。目标：**简洁但不浅薄，专业但不晦涩，深入但不冗长**。每页只回答一个核心问题。

## 硬约束（校验器会检查）

1. 文件位置：`src/content/guides/posttrain-engineer/<slug>.mdx`，slug 见 `guide-spec.json`。
2. frontmatter 必填：`title`、`summary`（≥20 字）、`updated: 2026-12-30`、`atoms`（照抄本页 spec，不要增删）、`outcomes`（照抄或微调 spec 的 2–4 条）。
3. 正文 **1500–2100 汉字**（硬下限 1100，硬上限 2600；不要靠代码/英文凑字数），至少 3 个 `##` 二级标题。
4. `<Insight>` 恰好一次，放在开头，给可复述的核心结论。
5. `<Reflection>`、`<Exercise title="..." level="..." time="...">`、`<FurtherReading>` 各一次；`<Warning>` 或 `<Compare>` 至少一次。
6. 每页至少一种具体材料：代码、公式、表格、最小例子、Mermaid 图或 `<Example>`；最好 2 种以上。
7. 公式用 `$...$` / `$$...$$`；**公式内部不能有中文**；正文不要出现裸 `<`（用“小于”或代码反引号）；不要写 `$100` 这种非公式美元符号。
8. 只使用已注册的 MDX 组件：`Insight, Warning, Tip, Note, Callout, Example, Compare, CompareSide, Disclosure, Reflection, Exercise, Quote, Figure, FurtherReading, Term, AtomRef, Mermaid`。组件内可用 Markdown；`<Term term="..." def="..." atom="..." />` 的 atom 必须是真实知识 ID。
9. `FurtherReading` 用 3–5 条：站内 `[标题](topic:<id>)` 与真实外部论文/官方文档链接。**不要虚构链接、论文或数字**。可以引用：
   - InstructGPT: https://arxiv.org/abs/2203.02155
   - Christiano et al. 2017: https://arxiv.org/abs/1706.03741
   - Ziegler et al. 2019: https://arxiv.org/abs/1909.08593
   - LoRA: https://arxiv.org/abs/2106.09685 ；QLoRA: https://arxiv.org/abs/2305.14314
   - Chain-of-Thought: https://arxiv.org/abs/2201.11903
   - Self-Instruct: https://arxiv.org/abs/2212.10560
   - LIMA: https://arxiv.org/abs/2305.11206
   - DPO: https://arxiv.org/abs/2305.18290
   - PPO: https://arxiv.org/abs/1707.06347 ；GAE: https://arxiv.org/abs/1506.02438
   - GRPO / DeepSeekMath: https://arxiv.org/abs/2402.03300
   - DeepSeek-R1: https://arxiv.org/abs/2501.12948
   - Tulu 3: https://arxiv.org/abs/2411.15124
   - Let's Verify Step by Step: https://arxiv.org/abs/2305.20050
   - Scaling Laws for Reward Model Overoptimization: https://arxiv.org/abs/2210.10760
   - Constitutional AI: https://arxiv.org/abs/2212.08073
   - HarmBench: https://arxiv.org/abs/2402.04249
   - XSTest: https://arxiv.org/abs/2308.01263
   - MT-Bench / LLM-as-a-Judge: https://arxiv.org/abs/2306.05685
   - LiveBench: https://arxiv.org/abs/2406.19314
   - SWE-bench: https://arxiv.org/abs/2310.06770
   - τ-bench: https://arxiv.org/abs/2406.12045
   - ReAct: https://arxiv.org/abs/2210.03629
   - AI Safety via Debate: https://arxiv.org/abs/1805.00899
   - AI Control: https://arxiv.org/abs/2312.06942
   - Weak-to-Strong Generalization: https://arxiv.org/abs/2312.09390
   - MMMU / VLM 综述等仅在确定时使用；不确定就不放外链。
10. 文末运行 `GUIDE_ROLE=posttrain-engineer node scripts/guide-page-lint.mjs <本批次所有slug>`，必须全部 ✅。

## 内容要求

- **先问题后定义**：从读者熟悉的真实困境切入，再给直觉、原理与例子。避免“首先/其次/最后”的机械罗列和空泛套话。
- **准确**：区分经典结论、主流工程实践与开放问题；涉及数字/论文结论必须可追溯；不要声称“所有模型”“必然”。
- **边界**：每页写清适用条件、失败模式；`Warning` 要具体，不要“要注意安全”这种空话。
- **连贯**：结尾用一两句自然承接到下一篇，但不要写“下一篇我们将”。不要写“本节将介绍”。
- **术语**：首次出现给英文与一句定义；可内联 `<Term>`，但不要每页堆很多。全书至少若干页使用 Term/AtomRef，且外链/atom 合法。
- **数学**：推导简洁、符号定义清楚；复杂推导放 `<Disclosure>`。
- **例子**：尽量给数字最小例子（如 7B 模型显存、pass@k 计算、胜率置信区间）。数字应合理、可手算。
- **代码**：Python 优先，短而正确；不要伪代码却标 python。代码中不出现中文全角引号。
- **多样性**：不要每页都是同一个“背景—问题—方案—局限—总结”模板。按内容选择推导型、故障型、对照型、实现型、决策型结构。

## 一致性约定

- 模型：Atlas-7B / Atlas-32B 基座；Mira-S1（SFT）、Mira-D1（DPO）、Mira-R1（RLVR）、Mira-A1（Agent）、Mira-1.0（发布）。
- 角色：数据工程、预训练、评估与安全、Infra、产品、法务。
- 公式符号统一：策略 $\pi_\theta$，参考策略 $\pi_{\text{ref}}$，奖励 $r$，KL 系数 $\beta$，优势 $\hat A$，裁剪 $\epsilon$。
- 不引用未核实的 2026 具体论文编号；对 2025–2026 趋势用“近年/2025 年以来”并引用已知 2025 年前论文或站内前沿资料。

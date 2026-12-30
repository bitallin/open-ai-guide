# 强化学习工程师指南 · 写作简报（供分篇作者使用）

## 这本书是什么

面向从初学者到专家的《强化学习工程师》在线技术书，共 10 篇 / 24 章 / 92 页。读者顺着目录从第 1 页读到最后即可建立完整能力。不是论文综述，不是 API 手册，不是术语表。

贯穿案例：Meridian Lab 的 **Orbit RL 栈**（`Orbit-Rollout` 推理采样、`Orbit-Train` 训练、`Orbit-Gym` 环境与任务、`Orbit-Judge` 奖励/验证器服务、`Orbit-Eval` 评估），把 **Atlas-7B/32B 基座**训练成推理与 Agent 策略：**Mara-R1（RLVR）→ Mara-R2（Agentic RL）→ Mara-R3（异步规模化）**。每页可自然引用，但不要每页都从头讲一遍。

写作风格参考：`src/content/guides/posttrain-engineer/policy-optimization-and-group-advantages.mdx`、`src/content/guides/posttrain-engineer/what-is-posttraining-engineer.mdx`、`src/content/guides/pretraining-engineer/a-day-in-pretraining.mdx`（只学节奏与密度，不照抄内容）。目标：**简洁但不浅薄，专业但不晦涩，深入但不冗长**。每页只回答一个核心问题。

## 硬约束（校验器会检查）

1. 文件位置：`src/content/guides/rl-engineer/<slug>.mdx`，slug 必须与 `guide-spec.json` 一致。
2. frontmatter 必填：`title`、`summary`（≥20 字符）、`updated: 2026-12-30`、`atoms`（照抄本页 spec，不要增删）、`outcomes`（照抄 spec 的 3 条，可微调措辞，2–4 条）。
3. 正文 **1500–2100 汉字**（硬下限 1100，硬上限 2600；不要靠代码/英文凑字数），至少 3 个 `##` 二级标题（建议 4–6 个）。
4. `<Insight>` 恰好一次，放在开头，给可复述的核心结论（2–4 句）。
5. `<Reflection>`、`<Exercise title="..." level="..." time="...">`、`<FurtherReading>` 各一次；`<Warning>` 或 `<Compare>` 至少一次（两者都用更好）。
6. 每页至少一种具体材料：代码、公式、表格、最小例子、Mermaid 图或 `<Example>`；最好 2 种以上。全书的组件分布由编辑统一平衡，单页不强制堆砌。
7. 公式用 `$...$` / `$$...$$`；**公式内部不能有中文**；正文不要出现裸 `<`（用“小于”或反引号代码）；不要写 `$100` 这种非公式美元符号。
8. 只使用已注册的 MDX 组件：`Insight, Warning, Tip, Note, Callout, Example, Compare, CompareSide, Disclosure, Reflection, Exercise, Quote, Figure, FurtherReading, Term, AtomRef, Mermaid`。组件内可用 Markdown；`<Term term="..." def="..." atom="..." />` 的 atom 必须是真实知识 ID（见 spec 或该页 atoms）。
9. `FurtherReading` 用 3–5 条：至少 1 条站内 `[标题](topic:<id>)` 或 `[标题](unit:<id>)`，其余为真实外部论文/官方文档链接。**不要虚构链接、论文、编号或数字**。可引用下面清单中的链接，或你确定存在的 arXiv/官方仓库链接。
10. 文末自检：`GUIDE_ROLE=rl-engineer node scripts/guide-page-lint.mjs <本批所有slug>` 全部 ✅。

## 可引用的真实外部来源（优先从中选，不确定就不要放）

- Sutton & Barto, *Reinforcement Learning: An Introduction* (2nd ed.): http://incompleteideas.net/book/the-book-2nd.html
- DQN (Mnih et al. 2015): https://www.nature.com/articles/nature14236 ；Rainbow: https://arxiv.org/abs/1710.02298
- TRPO: https://arxiv.org/abs/1502.05477 ；PPO: https://arxiv.org/abs/1707.06347 ；GAE: https://arxiv.org/abs/1506.02438
- DDPG: https://arxiv.org/abs/1509.02971 ；TD3: https://arxiv.org/abs/1802.09477 ；SAC: https://arxiv.org/abs/1801.01290
- DPO: https://arxiv.org/abs/2305.18290 ；IPO: https://arxiv.org/abs/2310.12036 ；KTO: https://arxiv.org/abs/2402.01306
- RLHF / InstructGPT: https://arxiv.org/abs/2203.02155 ；Christiano et al. 2017: https://arxiv.org/abs/1706.03741 ；Ziegler et al. 2019: https://arxiv.org/abs/1909.08593
- Deep RL from Human Preferences: https://arxiv.org/abs/1706.03741 ；Constitutional AI: https://arxiv.org/abs/2212.08073
- GRPO / DeepSeekMath: https://arxiv.org/abs/2402.03300 ；DeepSeek-R1: https://arxiv.org/abs/2501.12948
- DAPO: https://arxiv.org/abs/2503.14476 ；GSPO: https://arxiv.org/abs/2507.18071 ；Dr. GRPO（Understanding R1-Zero-Like Training）: https://arxiv.org/abs/2503.20783
- Let's Verify Step by Step (PRM): https://arxiv.org/abs/2305.20050 ；Scaling Laws for Reward Model Overoptimization: https://arxiv.org/abs/2210.10760
- Reward hacking / Goodhart: https://arxiv.org/abs/2201.03544（Defining and Characterizing Reward Hacking）
- Offline RL: BCQ https://arxiv.org/abs/1812.02900 ；CQL https://arxiv.org/abs/2006.04779 ；IQL https://arxiv.org/abs/2110.06169 ；DQN off-policy correction (Retrace) https://arxiv.org/abs/1604.00981 ；DR-OPE: https://arxiv.org/abs/1511.03722
- MuZero: https://arxiv.org/abs/1911.08265 ；AlphaZero: https://arxiv.org/abs/1712.01815 ；PSRO: https://arxiv.org/abs/1711.00832
- DDPO: https://arxiv.org/abs/2305.13301 ；DPOK: https://arxiv.org/abs/2305.16381 ；RLHF for diffusion: https://arxiv.org/abs/2306.02207
- CPO: https://arxiv.org/abs/1705.10528 ；的安全探索: https://arxiv.org/abs/1805.10350 ；AI Control: https://arxiv.org/abs/2312.06942
- Weak-to-Strong Generalization: https://arxiv.org/abs/2312.09390 ；AI Safety via Debate: https://arxiv.org/abs/1805.00899
- SWE-bench: https://arxiv.org/abs/2310.06770 ；τ-bench: https://arxiv.org/abs/2406.12045 ；ReAct: https://arxiv.org/abs/2210.03629
- Lost in the Middle? 不要引用不确定的。Search-R1 / ToolRL 等如不确定就不放外链，可链接站内 topic。
- verl: https://github.com/volcengine/verl ；AReaL: https://github.com/inclusionAI/AReaL ；OpenRLHF: https://github.com/OpenRLHF/OpenRLHF ；vLLM: https://github.com/vllm-project/vllm ；SGLang: https://github.com/sgl-project/sglang
- TRL: https://github.com/huggingface/trl ；Gymnasium: https://gymnasium.farama.org/ ；Stable-Baselines3: https://github.com/DLR-RM/stable-baselines3

## 内容要求

- **先问题后定义**：从读者熟悉的真实困境切入，再给直觉、原理与例子。避免“首先/其次/最后”的机械罗列和空泛套话。
- **准确**：区分经典结论、主流工程实践与开放问题；涉及数字/论文结论必须可追溯；不要声称“所有模型”“必然”。教学数字标注“示意/假设/算例”。
- **边界**：每页写清适用条件、失败模式；`Warning` 要具体，不要“要注意安全”这种空话。
- **连贯**：结尾用一两句自然承接下一篇，但不要写“下一篇我们将”。不要写“本节将介绍”。
- **术语**：首次出现给英文与一句定义；可内联 `<Term>`，但不要每页堆很多（每页 0–2 个）。全书的 Term/AtomRef 分布由编辑平衡。
- **数学**：推导简洁、符号定义清楚；复杂推导放 `<Disclosure>`。公式内禁止中文。
- **例子**：尽量给数字最小例子（如组内优势、pass@k、显存估算、KL 预算），数字应合理、可手算。
- **代码**：Python 优先，短而正确；不要伪代码却标 python；代码中不出现中文全角引号。
- **多样性**：不要每页都是同一个“背景—问题—方案—局限—总结”模板。按内容选择推导型、故障型、对照型、实现型、决策型结构。
- **原创与复讲**：共享知识结合 RL 工程师语境重讲，不复制站内原子正文或其它指南的段落。

## 一致性约定

- 组织与案例：Meridian Lab；Atlas-7B/32B 基座；Orbit RL 栈（Orbit-Rollout / Orbit-Train / Orbit-Gym / Orbit-Judge / Orbit-Eval）；Mara-R1（RLVR）、Mara-R2（Agentic RL）、Mara-R3（异步规模化）。
- 符号：策略 $\pi_\theta$，参考策略 $\pi_{\text{ref}}$，旧策略 $\pi_{\text{old}}$，奖励 $r$，折扣 $\gamma$，GAE $\lambda$，KL 系数 $\beta$，优势 $\hat A$，裁剪 $\epsilon$，组大小 $G$，学习率 $\eta$。
- GRPO 组内标准差默认总体标准差（除以 $G$）；若用样本标准差须明确说明。
- 数值口径：KL 按 token 平均或按序列求和的差异要说明；pass@k 用无偏估计 $\hat{\text{pass@}k}=1-\binom{n-c}{k}/\binom{n}{k}$。
- 不引用未核实的 2026 具体论文编号；对 2025–2026 趋势用“近年/2025 年以来”并引用已知论文或站内前沿资料。
- 安全治理：RL 工程师负责把目标、证据、权衡与风险显式化并可复核，不替代产品/政策/法务的最终决定。
- 经典 RL（控制/博弈）与 LLM RL 并重：不要把所有内容都写成“LLM RL”；但岗位主流是 LLM/Agent RL，例子优先服务它，经典方法作为理论与方法来源。

## 建议节奏（每页结构，不必机械套用）

1. `<Insight>`：一句话结论 + 展开。
2. 问题场景（2–4 段）：读者熟悉的现象或真实工程困境。
3. `## 机制/原理`：定义、公式、图或表；关键推导放正文或 Disclosure。
4. `## 例子/实践`：最小数值例、代码或故障案例。
5. `## 边界与误区`：Warning/Compare。
6. 小结与自然承接（1–2 句）。
7. `<Reflection>`、`<Exercise>`、`<FurtherReading>`。

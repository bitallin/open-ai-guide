---
uid: core.reasoning.limits.composition
kind: unit
title: 组合深度与复杂度崩溃
description: 解释 Transformer 与推理模型为何在组合深度增加时局部正确却全局崩溃，并给出误差递推、复杂度梯度评测与手算示例。
order: 3
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

在 [思维链](topic:core.reasoning.cot) 普及后，常有一种乐观假设：只要写出中间步骤，就能把任意多步任务拆成局部计算，像执行算法一样稳定解决更深问题。但 [Faith and Fate](source:faith-fate-2023) 发现，Transformer 在多位数乘法、逻辑网格等组合任务上训练分布内表现好，组合深度或问题规模超出训练分布后准确率会陡降；[The Illusion of Thinking](source:illusion-thinking-2025) 在受控谜题上按复杂度梯度评测推理模型，报告低复杂度占优、超过阈值后准确率骤降甚至归零。矛盾在于：许多局部步骤正确，最终答案却系统性失败；增加 CoT 步数或 reasoning tokens 也未必突破深度边界，可能只是把错误路径拉长。本单元只聚焦 complexity/depth 轴，与 [CoT 忠实性的测量与证据](unit:core.reasoning.limits.faithful) 和 [反事实与分布依赖](unit:core.reasoning.limits.reciting) 划清边界。

学完本单元，你应能：

- 区分局部正确率与全局准确率，定义 local-global gap 与 collapse point；
- 在独立误差与可纠错假设下推导全局准确率随深度变化的递推；
- 解释“局部正确、全局崩溃”的误差传播与分布外机制及其适用条件；
- 设计受控复杂度梯度评测，估算时间、空间与 token 成本；
- 批判性评估阈值研究，区分定义、定理、经验观察与推测。

## 先修与直觉

先修：[思维链](topic:core.reasoning.cot)、[推理能力与 Test-Time Scaling](branch:core.reasoning)。相关：[验证器与测试时计算](topic:core.reasoning.verifier)、[强化学习推理](topic:core.reasoning.rl)。

直觉一：“传话接力”。$d$ 个步骤每人做一次小变换，若每步正确率 95%，单步很可靠，但全部正确需要 $p^d$；没有回头核对时，一次错误会污染后续状态，最终答案可能全错，而每一步单看都合理。直觉二：“查表 vs 算法”。模型在训练分布内像查表一样完成局部转移；深度超出覆盖或中间状态 OOD 时，查表失去依据，增加步骤不会自动把“查表”变成通用算法。

两个直觉都有边界：它们适用于有明确状态转移、可定义参考步骤、最终答案需串行组合的任务（多步算术、符号重写、谜题、状态跟踪）。若答案不唯一、允许多路径与部分分、或可调用代码工具，局部正确与全局成功的关系更复杂，不能机械套用。

## 严格定义、符号与假设

**定义（组合任务）** 输入 $x$、串行深度 $d$、转移函数 $f_1,\ldots,f_d$，则

$$
y=f_d\circ f_{d-1}\circ\cdots\circ f_1(x).
$$

$d$ 是完成该实例所需的最少串行组合步数，是任务属性，不是 token 数或层数。模型生成状态序列 $\hat s_0,\ldots,\hat s_d$ 与答案 $\hat y$。

**定义（局部与全局指标）**

$$
L_{\text{ref}}(d)=\frac{1}{Nd}\sum_{i=1}^{N}\sum_{t=1}^{d}\mathbf{1}[\hat s_{i,t}=s_{i,t}],
$$

$$
G(d)=\frac{1}{N}\sum_{i=1}^{N}\mathbf{1}[\hat y_i=y_i],
$$

$$
L_{\text{self}}(d)=\frac{1}{Nd}\sum_{i,t}\mathbf{1}[\hat s_{i,t}=f_t(\hat s_{i,t-1})],
$$

$$
\Delta(d)=L_{\text{self}}(d)-G(d),\qquad d^\star=\min\{d\in D:G(d)<\tau\}.
$$

$L_{\text{ref}}$ 对齐参考步骤；$L_{\text{self}}$ 只要求相对自身上一行自洽，不要求参考。$\Delta$ 大说明自洽局部步骤没有转化为全局正确；$d^\star$ 是阈值 $\tau$ 下的 collapse point。

| 符号 | 含义 | 备注 |
| $d$ | serial composition depth | 任务复杂度轴 |
| $s_t,\hat s_t$ | 参考/模型第 $t$ 步状态 | $t=0$ 为初始状态 |
| $G(d)$ | global exact-match accuracy | 最终答案指标 |
| $L_{\text{ref}},L_{\text{self}}$ | 参考对齐/自洽局部正确率 | 两种定义不可混用 |
| $\Delta(d)$ | $L_{\text{self}}-G$ | local-global gap |
| $d^\star$ | $\min\{d:G(d)<\tau\}$ | 依赖阈值 $\tau$ |

**假设** A1 任务可分解为明确串行步骤，$d$ 可比；A2 固定模型、prompt、token budget 与工具策略（默认无工具）；A3 答案与步骤可可靠解析；A4 有参考步骤或可核验的步骤判定器。应区分：组合任务与指标是定义；下面 $p^d$ 与 $e_t$ 是在明确前提下的命题；Faith and Fate、Illusion of Thinking 的曲线是特定任务与设置下的经验观察；“存在普适阈值”是推测，不能当作定理。

## 推导、证明或机制

### 局部正确为何不等于全局正确

设 $\hat s_t$ 首次偏离参考 $s_t$。即使之后每一步相对 $\hat s_{t-1}$ 都算对，$\hat s_t$ 也不会自动回到参考轨道；若错误吸收且无纠错，最终答案错误。因此可出现 $L_{\text{self}}$ 很高而 $L_{\text{ref}}$、$G$ 很低。两类失败要区分：(a) transition error，某步转移本身错；(b) propagation error，后续步骤合法但状态已偏离，错误沿前缀传播。CoT 文本会成为后续生成条件的一部分，错误不会被自动删除。

### 命题一：独立步骤误差的复合界

**前提**：$d$ 个串行步骤；在前一步正确的条件下，当前步以概率 $p$ 输出正确后继，各步独立；错误吸收且错误状态必然导致错误答案。令 $A_t$ 为前 $t$ 步全对，则

$$
P_{\text{global}}(d)=\Pr\Big(\bigcap_{t=1}^{d}A_t\Big)=\prod_{t=1}^{d}\Pr(A_t\mid A_{t-1})=p^d.
$$

证明：$P(A_0)=1$；由条件独立与条件正确率 $p$，$P(A_t)=P(A_t\mid A_{t-1})P(A_{t-1})=pP(A_{t-1})$，归纳得 $P(A_t)=p^t$，故 $P_{\text{global}}=p^d$。首次失败步数 $\tau$ 服从成功概率 $p$ 的几何分布（失败概率 $1-p$）：

$$
\mathbb{E}[\tau]=\frac{1}{1-p},\qquad \mathbb{E}[\tau-1]=\frac{p}{1-p}.
$$

推论：固定 $p<1$ 时，$G$ 随 $d$ 指数下降；增加步骤若不提高 $p$ 或不引入纠错，只会降低可靠性。$p=0.95,d=20$ 时 $p^d\approx0.358$：单步看似可靠，20 步全对仅约 36%。

### 命题二：带纠错时的误差递推

**前提**：每步在正确状态上以概率 $\varepsilon$ 引入错误，即 $p=1-\varepsilon$；已错状态在下一步前以概率 $r$ 被检测并修复；无错误修复（false repair）；条件独立。令 $e_t=\Pr(\text{第 }t\text{ 步后状态错})$，$e_0=0$。下一步错只有两种互斥路径：前态正确且新步出错，或前态错误且未修复：

$$
e_{t+1}=(1-e_t)\varepsilon+e_t(1-r)=\varepsilon+(1-r-\varepsilon)e_t.
$$

令 $\lambda=1-r-\varepsilon$，不动点 $e^\star=\varepsilon/(r+\varepsilon)$（要求 $r+\varepsilon>0$）。由 $e_{t+1}-e^\star=\lambda(e_t-e^\star)$ 归纳得

$$
e_t=\frac{\varepsilon}{r+\varepsilon}\big(1-(1-r-\varepsilon)^t\big).
$$

当 $r=0$ 时，$e_t=1-(1-\varepsilon)^t$，成功率 $(1-\varepsilon)^t$，退化为命题一。$r>0$ 时误差趋于 $e^\star$ 而非 1；但若自纠错很弱（$r\approx0$）、没有外部 verifier，错误仍趋近 1。故“更长 CoT”不是免费午餐：它增加暴露步数；只有提高转移正确率或 $r$（更好的局部转移/外部校验）才改变渐近行为，见 [验证器与测试时计算](topic:core.reasoning.verifier)。

### 为什么是断崖而非平滑下降

独立同分布 $p$ 模型给出平滑指数衰减，但实验常呈阈值式陡降。一个启发式解释：训练只覆盖部分状态支持 $\mathcal{S}_{\text{train}}$。状态在支持内时单步正确率 $p_{\text{in}}$ 高；一旦错误或深度超出覆盖，状态落到 OOD，有效正确率降到 $p_{\text{out}}$，且自纠错 $r\approx0$。设 $q$ 为给定当前状态在支持内时下一步仍落在支持内的概率，则路径保持在支持且全对的概率近似

$$
P_{\text{global}}(d)\approx(p_{\text{in}}q)^d.
$$

当 $d$ 超过训练覆盖，$q$ 迅速下降，曲线出现陡降。这是与经验曲线一致的建模假设，不是定理；真实曲线还受训练数据、任务模板、解码与指标影响。若每次错误独立且 $p$ 恒定，则会平滑下降；断崖反映分布偏移与状态依赖误差。

### Transformer 计算深度与 CoT 的作用

标准 decoder-only Transformer 有 $L$ 层，单次前向的串行依赖深度约 $O(L)$；生成 $K$ 个 CoT token 可将串行轮数增至 $O(KL)$（数量级论证；假设每 token 一次前向、无隐藏循环/工具）。CoT 相当于把中间状态外化到上下文，减轻单次前向的串行负担。但只有模型已学到局部转移时，外化才有效；OOD 状态下重复采样不会创造正确算法，错误还会进入前缀。工具或代码执行可把精确转移外包给解释器，但改变了任务与评测口径，必须单独控制。

## 算法/机制与复杂度

评测流程的输入：任务族 $F$、复杂度等级 $D=[d_1,\ldots,d_m]$、每级 $n$ 题、模型 $M$、模板 $P$、最大生成 $B$、判定器 $J$、阈值 $\tau$。输出：$G$、$L_{\text{ref}}$、$L_{\text{self}}$、$\Delta$、$d^\star$、解析失败率与 token 曲线。

```text
for d in D:
  for x in sample_balanced(F.template(d), n):
    y_ref, steps_ref = reference_solution(x)
    trace = M.generate(P(x), max_tokens=B)
    steps_hat, y_hat, ok = parse_solution(trace)
    r = J(y_hat, y_ref)
    l_ref = aligned_step_match(steps_hat, steps_ref)
    l_self = self_consistent(steps_hat)
    record(r, l_ref, l_self, len(trace), ok)
  G(d), L_ref(d), L_self(d) = means over n
d_star = min{d in D : G(d) < tau}
```

机制流程：解析输入 → 选择转移（模式检索或算法）→ 生成中间 token → 后续 token 条件于含错前缀 → 读出答案；失败条件包括 OOD 状态、长时域、误导模式、budget 截断、答案解析失败。时间成本：生成 $O(|D|nB)$ tokens；解析/对齐 $O(|D|n d_{\max})$；判定器调用另计；空间 $O(n d_{\max})$ 存 trace 或流式 $O(B)$。规模例：6 级 × 100 题 × 4 模型 × 3 seeds = 7200 条 trace；$B=4096$ 时生成上限约 $2.95\times10^7$ tokens，$B=8192$ 约 $5.90\times10^7$ tokens（未计 prompt 与 judge）。

## 手算示例

**例一：误差复合与纠错。** 取 $p=0.9,q=0.1$。无纠错 $G=p^d$。取 $\varepsilon=0.1,r=0.2$，则 $\lambda=1-0.1-0.2=0.7$，$e^\star=0.1/0.3=1/3$。逐项：$e_1=\frac13(1-0.7)=0.1$；$e_2=\frac13(1-0.49)=0.17$；$e_3=\frac13(1-0.343)=0.219$；$e_4=\frac13(1-0.2401)=0.2533$；$e_5=\frac13(1-0.16807)=0.27731$。与 $p^5=0.59049$ 对比：

| $d$ | 无纠错 $p^d$ | 有纠错 $e_d$ | 有纠错 $1-e_d$ |
| 1 | 0.90000 | 0.10000 | 0.90000 |
| 2 | 0.81000 | 0.17000 | 0.83000 |
| 3 | 0.72900 | 0.21900 | 0.78100 |
| 4 | 0.65610 | 0.25330 | 0.74670 |
| 5 | 0.59049 | 0.27731 | 0.72269 |
| 10 | 0.34868 | 0.32392 | 0.67608 |
| 20 | 0.12158 | 0.33307 | 0.66693 |

可见 $r=0.2$ 时渐近成功率为 $1-e^\star=2/3$，而无纠错趋近 0；$d=20$ 时 0.66693 vs 0.12158。若 $p=0.95,d=20$，则 $p^d\approx0.3585$。

**例二：状态跟踪中的错误传播。** 规则 $x_{t+1}=(2x_t+1)\bmod 7$，$x_0=1$。参考：$1\to3\to0\to1\to3\to0$（周期 3）。模型在第 2 步算错，写 $x_2=2$ 而非 0；此后每步相对自身上一行都算对：

| $t$ | 参考 $s_t$ | 模型 $\hat s_t$ | 该步计算 | 自洽 | 与参考一致 |
| 0 | 1 | 1 | - | - | 是 |
| 1 | 3 | 3 | $2\cdot1+1=3$ | 是 | 是 |
| 2 | 0 | 2 | $2\cdot3+1=7$，应为 0，写 2 | 否 | 否 |
| 3 | 1 | 5 | $2\cdot2+1=5$ | 是 | 否 |
| 4 | 3 | 4 | $2\cdot5+1=11\bmod7=4$ | 是 | 否 |
| 5 | 0 | 2 | $2\cdot4+1=9\bmod7=2$ | 是 | 否 |

终值：参考 0，模型 2（全局错）。自洽局部正确率 $4/5=80\%$，与参考状态一致仅 $1/5=20\%$，全局答案 $0\%$。说明“局部正确”必须说明口径：自洽指标会高估组合能力，参考对齐指标揭示状态已偏离。

## 变体、比较与权衡

| 研究/来源 | 任务与复杂度轴 | 核心发现 | 边界与争议 |
| [Faith and Fate](source:faith-fate-2023)（Dziri et al., 2023，NeurIPS） | 多位数乘法、逻辑网格；位数/组合步数 | 分布内可解，OOD 深度陡降；局部子任务可对而全局失败；归因 pattern matching 而非稳定算法 | 合成任务、规模有限；阈值依赖任务与训练覆盖 |
| [GSM-Symbolic](source:gsm-symbolic-2024)（Mirzadeh et al., 2024，同行评议） | 模板化应用题；模板/数值替换、无关子句 | 模板扰动使准确率显著波动；GSM-NoOp 无关子句下部分模型最多降约 65%（论文报告） | 测分布/表述敏感性，非纯深度梯度；提示与解析影响大 |
| [The Illusion of Thinking](source:illusion-thinking-2025)（Shojaee et al., 2025，预印本 arXiv:2506.06941） | 过河、河内塔、方块世界；最小步数/状态复杂度梯度 | 推理模型低复杂度占优，超阈值后骤降甚至归零；更多推理 token 不一定突破 | 预印本；谜题设计、基线、token 预算、工具策略受争议 |
| [Reasoning or Reciting?](source:counterfactual-2023)（Wu et al., 2023） | 反事实规则/词表；与训练分布距离 | 反事实版性能显著下降，记忆模式与通用算法有差距 | 与 reciting 单元重叠，此处只作 OOD 证据 |

| 评测范式 | 回答的问题 | 关键假设 | 代价 | 适用与不适用 |
| 单点榜单 | 总体准确率 | 样本代表任务 | 低 | 粗略比较；不能定位深度边界 |
| 模板/扰动变体 | 表述、数值、无关信息是否稳健 | 模板覆盖真实变异 | 中 | 鲁棒性/污染筛查；难单独归因深度 |
| 受控复杂度梯度 | $d^\star$、$\Delta$、斜率、OOD 曲线 | 复杂度轴可独立操控 | 高（多级×模板×种子） | 边界研究；合成题外推需验证 |
| CoT 扰动/截断 | CoT 是否因果依据 | 扰动不改任务语义 | 中高 | 忠实性测量；见 faithful 单元 |
| 验证器/多次采样 | Test-time compute 能否补偿深度 | verifier 可靠、样本独立 | 随 $K$ 增长 | 有可靠答案检查时；verifier 偏差会放大错误 |

若问题是“深度边界在哪里”，应选受控复杂度梯度而非单点榜单；若担心下降只是表述敏感，应并行模板扰动作为对照；两者结合才能分离 depth effect 与 distribution/template effect。CoT 扰动测忠实性，不直接测深度。长 CoT 增加串行轮次，但也增加错误暴露与 overthinking；并行采样在完美 verifier 与独立 trace 下有

$$
P_{\text{best-of-}K}=1-(1-p^d)^K.
$$

$p=0.9,d=10,K=5$ 时 $p^d=0.3487$，$P\approx1-(0.6513)^5\approx0.8828$；但错误相关、verifier 不可靠或多数投票选择偏差会破坏该上界。工具或代码把精确转移外包，改变任务口径，不能与纯文本 CoT 直接混比。

## 成立条件、反例、误区与局限

- **误区 1：局部正确率高就接近解决。** 反例见例二：自洽局部 80%，参考一致 20%，全局 0%。必须同时报告 $L_{\text{ref}}$、$L_{\text{self}}$、$G$ 与口径。
- **误区 2：CoT 越长越强，加步数能突破深度。** 命题二说明 $r\approx0$ 时加步数增加错误暴露；OOD 下重复采样不创造正确转移；可能出现 overthinking 与预算耗尽。
- **误区 3：存在普适深度阈值（如“超过 5 步必崩”）。** $d^\star$ 依赖任务表示、tokenization、prompt、模型训练、token budget、答案解析与工具策略；只能在同受控协议下比较。
- **误区 4：Illusion of Thinking 证明推理模型不会推理。** 它是 2025 预印本、受控谜题设定；基线、谜题表述、答案抽取、token 预算与工具使用都影响阈值，后续讨论对其外推有争议。更稳妥的结论是“特定设置下存在复杂度边界”。
- **误区 5：每步误差独立且恒定。** 实际误差相关、状态依赖；独立误差模型是分析透镜而非自然律。部分模型同时具备局部算法能力与强先验，不同任务上主导项不同。
- **误区 6：组合深度等于 Transformer 层数。** CoT token 可外化步骤，工具/循环可改变有效深度；形式化结论依赖架构与精度假设。
- **反例与边界：** 记忆模板或 code interpreter 可绕过深度限制；浅层但知识密集的问题也会失败；真实任务常有歧义、多解、部分分与非唯一分解；benchmark contamination 会夸大能力。局限还包括合成谜题外推风险、评测成本高、多样本统计与解析噪声。

## 前沿与开放问题

2024 年后的代表工作：其一，[GSM-Symbolic](source:gsm-symbolic-2024)（2024，同行评议）用模板生成同构应用题并加入 GSM-NoOp 无关子句，报告模板扰动与最多约 65% 的准确率下降；它主要说明分布/表述敏感性，不是纯深度定律。其二，[The Illusion of Thinking](source:illusion-thinking-2025)（2025，预印本 arXiv:2506.06941）在受控谜题上构造复杂度梯度，报告阈值与 collapse，更长推理不必然改善；但方法论争议集中在谜题设计、基线、token 预算与工具设置，阈值不可直接外推。

开放问题：(1) 如何在真实语言任务定义可复现的 complexity axis（深度、状态数、分支因子）？(2) 课程学习、scratchpad、RL、记忆与工具能否带来 OOD length generalization，需 compute-matched 比较；(3) verifier 能否提高 $r$ 并支撑 test-time scaling，如何控制其自身偏差？(4) CoT 何时是因果计算、何时是事后合理化（见 faithful/monitor 单元）？(5) RL 奖励是否会掩盖组合失败或诱发格式投机？

## 自测与面试追问

以下为自测题，非企业真题。

1. 为什么“局部正确、全局崩溃”不能简单归因于模型完全不会？答：区分 $L_{\text{ref}}$、$L_{\text{self}}$、$G$；状态偏离后自洽步骤仍可高，但全局错；还有 OOD 与指标口径。
2. $p=0.9,d=5$ 无纠错全局率？若 $\varepsilon=0.1,r=0.2$，$e_5$ 与成功率？答：0.59049；$e_5=0.27731$，成功率 0.72269（渐近 2/3）。
3. 写出带纠错递推的前提与解，并说明 $r=0$ 退化。答：$e_{t+1}=\varepsilon+(1-r-\varepsilon)e_t$；$e_t=\frac{\varepsilon}{r+\varepsilon}[1-(1-r-\varepsilon)^t]$；$r=0$ 得 $1-(1-\varepsilon)^t$，成功 $(1-\varepsilon)^t$。
4. 如何设计实验区分深度限制与表述敏感？答：固定模板构造 $d$ 梯度，另做模板/数值扰动对照，报告 $G$、$L_{\text{ref}}$、$L_{\text{self}}$、$d^\star$、tokens、parse 失败率、多种子，控制工具与 budget。
5. 某模型 $d=6$ 失败，如何排查与外推？答：查解析/budget/tool、参考步骤对齐、首错步、错误注入与 OOD 状态；加 verifier/采样对照；勿把单一谜题阈值当普适结论，注意 contamination。

## 参考资料与覆盖检查

- [Faith and Fate: Limits of Transformers on Compositionality](source:faith-fate-2023)，Dziri et al., NeurIPS 2023。
- [GSM-Symbolic: Understanding the Limitations of Mathematical Reasoning in Large Language Models](source:gsm-symbolic-2024)，Mirzadeh et al., 2024。
- [The Illusion of Thinking: Understanding the Strengths and Limitations of Reasoning Models via the Lens of Problem Complexity](source:illusion-thinking-2025)，Shojaee et al., 2025，预印本 arXiv:2506.06941。
- [Reasoning or Reciting? Exploring the Capabilities and Limitations of Language Models Through Counterfactual Tasks](source:counterfactual-2023)，Wu et al., 2023。
- [Measuring Faithfulness in Chain-of-Thought Reasoning](source:lanham-2023-faithfulness)，Lanham et al., 2023，预印本。

覆盖检查：本单元覆盖知识数据的组合深度与复杂度崩溃要点——局部正确/全局崩溃、CoT 加长未必突破、Illusion of Thinking 的设定争议、受控复杂度梯度评测；与 faithful（扰动测因果）、reciting（反事实/记忆/污染）、monitor（安全监控）、verifier/RL（纠错与测试时计算）划清边界。

## 版本

reviewed: 2026-12-24；uid core.reasoning.limits.composition，order=3。

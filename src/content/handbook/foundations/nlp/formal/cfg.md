---
uid: fnd.nlp.formal.cfg
kind: unit
title: 上下文无关文法、CKY 与 PCFG
description: 从上下文无关文法与歧义出发，完整推导 Chomsky 范式、CKY 与 Earley 解析、PCFG 的 inside-outside 与 EM，并用可复算的表格与概率例子展示句法分析的能力与假设边界。
order: 3
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

“Dogs chase cats”可以切成词，但句法分析要回答的是：哪些词先组成短语、短语又如何层层组合成句子？上下文无关文法（context-free grammar, CFG）用非终结符与递归产生式描述这种嵌套结构；对长度为 $n$ 的句子，直接枚举所有推导树会随长度指数增长，而**动态规划把子串的相同子问题缓存起来**，使识别与解析降到 $O(n^3)$ 时间。CKY 与 Earley 是两条经典路线：前者把文法化为二元规范形并按区间长度填表，后者在任意 CFG 上从左到右维护项目集，天然支持左递归与空产生式。

但真实句子有大量歧义：介词短语挂在哪个动词/名词上，并列范围多大，代词指谁。把文法概率化得到概率上下文无关文法（PCFG），每条产生式赋概率，树概率是规则概率之积，字符串概率是所有推导树概率之和；inside 算法对树求和，Viterbi 变体取最大概率树，outside 算法给出每个规则在句法树中的期望使用次数，从而可用 EM 从无标注句法树中学习参数。Klein 与 Manning 的工作又说明：在树库上对 PCFG 做语言学动机的状态拆分，即使不使用词头词汇化，也能显著提升解析准确率（[Klein & Manning, 2003](source:klein-manning-2003)）。然而 PCFG 的独立假设过强、树库标注不完全一致、无监督 EM 易陷局部最优，这些限制推动了词法化、特征化与神经解析方法。本单元结束时，你应能：

- 写出 CFG、推导树、歧义与 Chomsky 范式的严格定义，并说明消歧为什么不能只靠“更强文法”；
- 推导 CKY 动态规划的正确性与复杂度，手算一个句子的完整 CKY 表并恢复解析树；
- 解释 Earley 的预测、扫描、完成三步及最坏/典型复杂度，比较 CKY 与 Earley 的适用条件；
- 推导 PCFG 的树概率、字符串概率、inside/outside 递推、Viterbi 与 EM 的期望计数更新；
- 用一个小型 PCFG 手算 inside、outside、Viterbi 与期望计数，并核对归一化；
- 说明 PCFG 作为语言模型的含义、独立性假设的失效、树库标注不一致与结构监督的作用，并识别“EM 必得全局最优”“PCFG 概率高即语义好”等误区。

## 先修检查与直觉图像

先修包括三块。形式部分来自 [形式文法、乔姆斯基层级与文法等价](unit:fnd.nlp.formal.grammar)：CFG 四元组、推导、推导树、歧义、Chomsky 范式与泵引理；如果对“产生式与推导树产出”不熟，先回到该单元的定义与示例。算法部分来自 [排序、分治与动态规划](unit:fnd.eng.algorithms.sorting-dp)：区间动态规划、最优子结构、按长度递推与回指；自动机部分可回顾 [有限状态自动机、转导与形态分析](unit:fnd.nlp.formal.automata) 中的路径与转移图直觉。概率部分来自 [概率论与统计推断](topic:fnd.math.probability) 中的条件概率、极大似然与期望，EM 的完整一般理论在概率/统计方向，本单元会在 PCFG 语境下重新推导其更新式。

**直觉图像：区间三角形与“所有树的加权和”。** 把句子看成 $n$ 个词，任意连续子串 $w_i\cdots w_{j-1}$ 是一个区间。一个以非终结符 $A$ 为根、产出该子串的子树，在根处必然使用某条规则 $A\to BC$，并把子串在某个切分点 $k$ 分成左右两段，分别由 $B$、$C$ 生成。于是“$A$ 能生成这段子串吗”只依赖更短的左右两段，可以像填三角形一样从长度 1 填到长度 $n$。若把每个区间节点换成“所有可能子树的概率之和”，填表公式仍是同一个递归，只是把逻辑或换成求和；把求和换成取最大值，就得到最可能树（Viterbi）。下图给出“dogs chase cats”的一棵成分树；CKY 表最终就在根区间 $[0,3]$ 中检查或求和 $S$ 的分数。

<figure class="theory-figure">
<svg viewBox="0 0 620 300" role="img" aria-labelledby="cfg-title cfg-desc" xmlns="http://www.w3.org/2000/svg">
<title id="cfg-title">dogs chase cats 的一棵成分句法树</title>
<desc id="cfg-desc">根节点 S 分成 NP 与 VP；NP 由名词 dogs 构成；VP 分成动词 chase 与另一个 NP；右侧 NP 由名词 cats 构成。叶子从左到右读出 dogs chase cats。</desc>
<g stroke="#8aa0b3" stroke-width="1.8" fill="none">
<line x1="300" y1="48" x2="150" y2="94"/><line x1="300" y1="48" x2="438" y2="94"/>
<line x1="150" y1="120" x2="108" y2="176"/><line x1="438" y1="120" x2="350" y2="176"/>
<line x1="438" y1="120" x2="494" y2="176"/><line x1="494" y1="200" x2="494" y2="242"/>
</g>
<g font-family="sans-serif" font-size="13" fill="#152234">
<ellipse cx="300" cy="32" rx="28" ry="17" fill="#eef2f7" stroke="#4f6b8a" stroke-width="1.6"/>
<ellipse cx="150" cy="106" rx="34" ry="17" fill="#eef5f3" stroke="#057465" stroke-width="1.6"/>
<ellipse cx="438" cy="106" rx="34" ry="17" fill="#eef5f3" stroke="#057465" stroke-width="1.6"/>
<ellipse cx="108" cy="192" rx="44" ry="18" fill="#f7f2ea" stroke="#9a6b2f" stroke-width="1.5"/>
<ellipse cx="350" cy="192" rx="46" ry="18" fill="#f7f2ea" stroke="#9a6b2f" stroke-width="1.5"/>
<ellipse cx="494" cy="190" rx="34" ry="17" fill="#eef5f3" stroke="#057465" stroke-width="1.6"/>
<ellipse cx="494" cy="260" rx="44" ry="18" fill="#f7f2ea" stroke="#9a6b2f" stroke-width="1.5"/>
<text x="294" y="37">S</text><text x="142" y="111">NP</text><text x="430" y="111">VP</text>
<text x="84" y="197">N: dogs</text><text x="322" y="197">V: chase</text><text x="486" y="195">NP</text>
<text x="470" y="265">N: cats</text>
</g>
</svg>
<figcaption>

图 1：句子 dogs chase cats 的一棵成分句法树。CKY 从叶子词性出发，先在区间 [1,3) 组合 VP，再在 [0,3) 组合 S；树的每个内部节点对应一次规则应用与一个切分点。

</figcaption>
</figure>

直觉的适用边界必须明确：**$O(n^3)$ 的动态规划依赖“子树的得分只由根非终结符与覆盖区间决定”**，这正是 CFG/PCFG 的上下文无关与马尔可夫（规则独立）假设；一旦引入词头、上下文特征或神经网络打分，简单区间表不再足够，需要词法化、超图或近似搜索。另外，inside 求和得到的是**模型下所有树的概率质量**，不是“某个正确树”；Viterbi 找到的是**得分最高的一棵树**，模型选错规则时两者都会偏离语言学正确性。

## 严格定义、符号与假设

### CFG、推导树与歧义

**定义（上下文无关文法）。** 一个 CFG 是四元组 $G=(N,\Sigma,P,S)$，其中 $N$ 是非终结符有限集，$\Sigma$ 是终结符有限集，$N\cap\Sigma=\varnothing$，$S\in N$ 是起始符号，$P$ 是有限规则集，每条规则形如 $A\to\beta$，$A\in N$，$\beta\in(N\cup\Sigma)^*$。一步推导 $\alpha A\gamma\Rightarrow\alpha\beta\gamma$；$L(G)=\{w\in\Sigma^*:S\Rightarrow^* w\}$。若 $S\Rightarrow^*w$ 存在两棵不同推导树，称 $G$ 对 $w$ 有歧义；若存在某个 $w$ 有歧义，称 $G$ 歧义。对同一棵树，规则出现次数之和给出规则的**使用计数**（rule usage counts），这是 PCFG 有监督 MLE 的基础。

**定义（Chomsky 范式，CNF）。** CNF 中每条规则形如 $A\to BC$（$B,C\in N$）或 $A\to a$（$a\in\Sigma$），若允许空串可额外有 $S\to\varepsilon$ 且 $S$ 不出现在任何右部。任何不含空串的 CFL 都有等价 CNF 文法；含空串时可用新起始符号 $S_0\to S\mid\varepsilon$ 处理。将一般 CFG 转为 CNF 需要删除无用符号、消去 $\varepsilon$ 与单元规则、替换长右部和孤立终结符并二值化；这些步骤保持弱等价（语言相同），但可能改变树形、非终结符规模与规则概率对应关系（详见 [形式文法、乔姆斯基层级与文法等价](unit:fnd.nlp.formal.grammar)）。

**定义（句法树与产出）。** 一棵以 $A$ 为根的推导树中，内部节点 $B$ 的子节点从左到右拼成某条规则 $B\to\gamma$ 的右部；叶子为终结符；从根到叶子的所有叶子从左到右读出产出 $yield(T)$。对句子 $w=w_0w_1\cdots w_{n-1}$（下文用 0 起始的区间 $[i,j)$ 表示子串 $w_i\cdots w_{j-1}$），根为 $S$ 且产出为 $w$ 的树集合记为 $\mathcal T(w)$。

### PCFG 与概率语义

**定义（概率上下文无关文法，PCFG）。** PCFG 在 CFG 上为每条规则 $r=(A\to\beta)$ 赋概率 $P(r)>0$，并满足对每个非终结符 $A$ 的归一化条件

$$
\sum_{\beta:\ (A\to\beta)\in P}P(A\to\beta)=1.
$$

一棵推导树 $T$ 的概率是各节点规则概率之积：若 $T$ 的规则多重集（按出现计）为 $\{r_e\}$，则

$$
P_\theta(T)=\prod_{e\in T}P_\theta(r_e).
$$

句子 $w$ 的概率为所有产出为 $w$ 的树概率之和：

$$
P_\theta(w)=\sum_{T\in\mathcal T(w)}P_\theta(T).
$$

字典（词法）规则 $A\to w_i$ 也是普通规则；若一个词可在多个词性间歧义，则不同词性对应不同词法规则，它们的概率参与求和。

**成立条件（归一化与 properness）。** 逐非终结符归一化只保证“给定左部时，各右部概率和为 1”；要让 $\sum_{w\in L(G)}P_\theta(w)=1$（称为 proper/一致的概率文法），还需要没有“永不终止”的正概率路径且所有可生成子树最终终止。直观判据是推导树的期望分支过程处于次临界或临界以下；例如 $S\to SS$ 概率 $p$、$S\to a$ 概率 $q=1-p$ 时，若 $p>1/2$，则有正概率产生无限深推导，所有有限句子的概率总和小于 1，虽然每条规则概率仍归一。本单元的数值例子取 $p=0.4<1/2$，满足 proper 条件；若文法含 $\varepsilon$ 环、单元正概率环或未归一化，inside 的“概率和”需要额外的闭包（线性方程）处理，不能直接当普通动态规划。

### Inside、Outside 与 Viterbi 记号

给定 CNF 形式的 PCFG（规则为 $A\to BC$ 与 $A\to a$；若保留单元规则，则在递推前做单元闭包或预先消除），定义：

- **Inside 概率** $\beta[i,j,A]$：由 $A$ 生成子串 $w_i\cdots w_{j-1}$ 的所有树概率之和，$0\le i<j\le n$。由定义 $P_\theta(w)=\beta[0,n,S]$。
- **Viterbi 分数** $\delta[i,j,A]$：由 $A$ 生成该子串的最高树概率；它对应“树概率最大值”而不是和。
- **Outside 概率** $\alpha[i,j,A]$：所有“以 $S$ 为根、产出整句 $w$、在区间 $[i,j)$ 留出一个 $A$ 洞（hole）”的上下文树概率之和；初值 $\alpha[0,n,S]=1$，其余初始为 0。

**假设清单。** ① 规则概率对位置、上下文、词头独立，只依赖左部；② 树是一棵完整的二叉（或词法）推导树，区间切分唯一；③ 句子 $w$ 可被文法生成（$P(w)>0$），否则所有条件后验未定义；④ 数值上使用对数或缩放避免下溢；⑤ 若存在单元循环，需在预处理中消除或求解闭包，本文默认 CNF 无单元环、无 $\varepsilon$ 环。

## 推导：CKY、Earley 与 Inside-Outside

### 1 从树的根切分到 CKY 递推

设文法已是 CNF，句子长度 $n$。对长度 $L=1$，区间 $[i,i+1)$ 只有一个词 $w_i$，以 $A$ 为根的树只能是单条词法规则 $A\to w_i$（或经由单元规则闭包），于是布尔 CKY 的基例为

$$
T[i,i+1,A]=\mathbf 1[\exists (A\to w_i)\in P].
$$

对长度 $L\ge2$ 的区间 $[i,j)$，任意以 $A$ 为根的推导树在根处使用某条二元规则 $A\to BC$；根的两个子树分别覆盖 $[i,k)$ 与 $[k,j)$，其中 $k\in\{i+1,\dots,j-1\}$。因此

$$
T[i,j,A]=\bigvee_{(A\to BC)\in P}\ \bigvee_{k=i+1}^{j-1}\Bigl(T[i,k,B]\land T[k,j,C]\Bigr).
$$

**正确性证明（归纳）。** 对区间长度归纳。$L=1$ 时由词法规则定义成立。设 $L\ge2$ 且所有更短区间成立。若右端为真，则存在规则 $A\to BC$ 与切分 $k$ 使 $T[i,k,B]=T[k,j,C]=1$；由归纳假设存在以 $B$、$C$ 为根、产出左右子串的树，把两棵树挂在 $A\to BC$ 的新根下即得 $A$ 生成 $w_i\cdots w_{j-1}$ 的树，故“$T[i,j,A]=1\Rightarrow$ 存在树”。反之，若存在以 $A$ 为根的树，根规则必为某条 $A\to BC$，其两个子树产出把连续区间分成 $[i,k)$ 与 $[k,j)$；由归纳假设左、右条目为真，因此右端为真。归纳完成，句子被生成当且仅当 $T[0,n,S]=1$。$\square$

**恢复解析树。** 在填表时保存使 $T[i,j,A]$ 首次为真的切分 $k$ 与规则 $A\to BC$（backpointer）。从 $(0,n,S)$ 递归展开，遇到基例停止，即得一棵解析树。若要枚举所有树或构造共享的 parse forest，则保留所有可行 $(B,C,k)$ 组合；这对应下一节的 chart/parse forest 思想。注意布尔 CKY 记录“是否至少存在一棵”，不记录概率；把 $\lor$ 换成 $\sum$ 并加权就是 inside，把 $\lor$ 换成 $\max$ 并加权就是 Viterbi，二者的切分结构相同。

**为什么是 $O(n^3)$。** 区间 $[i,j)$ 共有 $O(n^2)$ 个，每个区间的切分 $k$ 有 $O(n)$ 个，每条规则 $A\to BC$ 与组合相乘；若文法规模 $|P|$、非终结符数 $|N|$ 固定，则时间为 $O(n^3)$，空间为 $O(n^2|N|)$ 或布尔表 $O(n^2|N|)$。更精确地，对每条二元规则与切分、左右非终结符组合计算，复杂度可写为 $O(n^3|P|)$（若按 $A\to BC$ 遍历并查表则乘规则数；按组合遍历则为 $O(n^3|N|^3)$，在文法固定时均视为 $O(n^3)$）。若把单元规则直接保留，需要在每个单元格上迭代或预先求单元闭包；若含 $\varepsilon$，标准 CKY 对空串和空成分需要额外处理（常用 Earley 或先消除 $\varepsilon$）。

### 2 Earley 算法：项目、预测、扫描与完成

Earley 不要求 CNF，也不需要改变原文法。它从左到右建立图表 $E_0,\dots,E_n$，其中 $E_j$ 是读完前 $j$ 个词后的一组**项目**（item）：

$$
[A\to\alpha\bullet\beta,\ i]
$$

表示“存在某棵以 $A$ 为根、覆盖 $w_i\cdots w_j$ 的局部推导，其中规则 $A\to\alpha\beta$ 已匹配前缀 $\alpha$，从位置 $i$ 开始，点号后剩 $\beta$ 待匹配”。对输入 $w=w_0\cdots w_{n-1}$，三步操作如下：

- **预测（Predict）**：若 $[A\to\alpha\bullet B\beta,\ i]\in E_j$ 且 $B\in N$，对每条规则 $B\to\gamma$ 把 $[B\to\bullet\gamma,\ j]$ 加入 $E_j$（因为从位置 $j$ 开始期待 $B$）。这一步会产生左递归项目，只要避免重复加入即可终止。
- **扫描（Scan）**：若 $[A\to\alpha\bullet a\beta,\ i]\in E_j$ 且 $a=w_j$（$j<n$），把 $[A\to\alpha a\bullet\beta,\ i]$ 加入 $E_{j+1}$。
- **完成（Complete）**：若 $[A\to\alpha\bullet,\ i]\in E_j$（即 $A$ 已从 $i$ 完整生成到 $j$），则对每个在 $E_i$ 中的 $[B\to\beta\bullet A\gamma,\ k]$，把 $[B\to\beta A\bullet\gamma,\ k]$ 加入 $E_j$。

初始化把 $[S\to\bullet\gamma,\ 0]$ 对所有规则 $S\to\gamma$ 加入 $E_0$；若有起始增广规则 $S'\to S$，也可加入 $[S'\to\bullet S,0]$。接受条件是 $E_n$ 中含有 $[S\to\gamma\bullet,\ 0]$（对某条 $S$ 规则），或增广项目完成。

**正确性直觉与复杂度。** 对每个项目 $[A\to\alpha\bullet\beta,i]\in E_j$，由构造可归纳证明存在 $w_i\cdots w_j$ 的推导使 $A\Rightarrow^*\alpha\beta$（$\alpha$ 已匹配为 $w_i\cdots$ 的某前缀；在完成步中，两个已匹配片段拼接）。反之任何从 $i$ 出发覆盖到 $j$ 的规则前缀都会被预测/扫描/完成逐步加入。项目数至多为 $O(n^2|G|)$，最坏完成步在每个项目上扫描 $O(n|G|)$ 个项目，总时间 $O(n^3|G|)$；对无歧义文法可收紧到 $O(n^2)$，对受限的确定性文法/实现可接近线性；空间 $O(n^2|G|)$。Earley 天然处理左递归（预测会生成循环但项目去重）与任意 CFG 的 $\varepsilon$ 规则（需要空产生式的预测/完成闭包，工程上要注意空跨度项目的终止）；要恢复解析树或所有树，需要在项目上记录推导来源并抽取 parse forest。Earley 的常数与实现复杂度通常高于专门针对小 CNF 文法的 CKY，但它免去了范式转换与文法改写，适合通用 CFG 识别、错误诊断与需要保留原规则结构的场景。

### 3 Inside 算法：对树求和

在 CNF PCFG 下，inside 递推与 CKY 同构，只是把布尔或换成概率和：

$$
\beta[i,i+1,A]=\sum_{a=w_i:\ (A\to a)\in P}P(A\to a),
$$

$$
\beta[i,j,A]=\sum_{(A\to BC)\in P}P(A\to BC)
\sum_{k=i+1}^{j-1}\beta[i,k,B]\,\beta[k,j,C].
$$

**推导与正确性。** 对任一由 $A$ 生成 $w_i\cdots w_{j-1}$ 的树 $T$，根规则唯一是某条 $A\to BC$，根的两个子树唯一对应某个切分 $k\in(i,j)$，且分别是 $B$ 生成 $w_i\cdots w_{k-1}$ 与 $C$ 生成 $w_k\cdots w_{j-1}$ 的树。因此 $\mathcal T_{A}(i,j)$（所有以 $A$ 为根、产出该区间的树）与“规则 $A\to BC$ 选定、切分 $k$ 选定、左树属于 $\mathcal T_B(i,k)$、右树属于 $\mathcal T_C(k,j)$”构成无交并；树概率为 $P(A\to BC)\cdot P(T_L)\cdot P(T_R)$。对无交并求和并按规则/切分分组即得递推。对 $|\mathcal T_A(i,j)|$ 的树数做区间长度归纳，基例与递推均成立，故 $\beta[0,n,S]=P_\theta(w)$。$\square$

注意两个推论。第一，**同一棵树不会被重复计数**：根规则与切分点由树本身唯一决定；若文法歧义，不同树对应不同 $(k,B,C)$ 或不同子树，会在求和中分别贡献。第二，若把求和换成最大值并记录回指（Viterbi），得到

$$
\delta[i,i+1,A]=\max_{a=w_i:\ (A\to a)\in P}P(A\to a),\qquad
\delta[i,j,A]=\max_{(A\to BC)}\max_{k}\Bigl(P(A\to BC)\delta[i,k,B]\delta[k,j,C]\Bigr),
$$

终止分数 $\delta[0,n,S]$ 是最高概率树的概率；沿回指回溯即得最优树。若某区间没有可生成树，约定 $\beta=0$、$\delta=-\infty$（对数域），算法自然传播不可行性。

### 4 Outside 算法与期望计数

Outside 概率 $\alpha[i,j,A]$ 记录“在包含一个 $A$ 洞的整句树中，洞外部分”的总概率。根区间没有外部上下文，故

$$
\alpha[0,n,S]=1,\qquad \alpha[i,j,A]=0\ \text{（其他初始）}.
$$

对每个外层区间 $[i,j)$、规则 $A\to BC$ 与切分 $k$，把洞分别放到左子节点 $B$ 覆盖的 $[i,k)$ 或右子节点 $C$ 覆盖的 $[k,j)$：

$$
\alpha[i,k,B]\mathrel{+}=\alpha[i,j,A]\,P(A\to BC)\,\beta[k,j,C],
$$

$$
\alpha[k,j,C]\mathrel{+}=\alpha[i,j,A]\,P(A\to BC)\,\beta[i,k,B].
$$

为了保证 $\alpha[i,j,A]$ 在外层区间已算完后再向更短区间传播，应按区间长度**从大到小**迭代（根长度为 $n$，依次到 1）。对叶子词法规则 $A\to w_i$，其使用期望直接由 $\alpha[i,i+1,A]P(A\to w_i)$ 得到；对二元规则 $A\to BC$，规则在切分 $k$ 处使用的期望概率质量为

$$
\gamma_{A\to BC}(i,k,j)
=\frac{\alpha[i,j,A]\,P(A\to BC)\,\beta[i,k,B]\,\beta[k,j,C]}{P_\theta(w)}.
$$

对整句话与所有位置求和，得到该规则在句子后验分布下的期望使用次数：

$$
\mathbb E[c_{A\to BC}\mid w]
=\frac{1}{P_\theta(w)}
\sum_{0\le i<k<j\le n}
\alpha[i,j,A]P(A\to BC)\beta[i,k,B]\beta[k,j,C],
$$

词法规则同理为 $\mathbb E[c_{A\to a}\mid w]=\frac{1}{P_\theta(w)}\sum_{i:w_i=a}\alpha[i,i+1,A]P(A\to a)$。**正确性**来自如下双射：每棵包含 $A\to BC$ 在区间 $[i,j)$ 且切分 $k$ 使用的树，唯一分解为“外部上下文树（由 $\alpha$ 计数）”“规则概率”“左子树（由 $\beta_B$ 计数）”“右子树（由 $\beta_C$ 计数)”；除以 $P(w)$ 即把“树概率之和”归一成后验期望。$\square$

### 5 EM 估计：从无标注句子学习 PCFG

有标注树库时，PCFG 的极大似然估计就是规则使用计数归一化：

$$
\widehat P_{\mathrm{MLE}}(A\to\beta)=\frac{c(A\to\beta)}{\sum_{\beta'}c(A\to\beta')}.
$$

当只有句子 $w^{(1)},\dots,w^{(M)}$ 而没有句法树时，把树视为隐变量，不完全数据对数似然为

$$
\mathcal L(\theta)=\sum_{m=1}^{M}\ln\sum_{T\in\mathcal T(w^{(m)})}P_\theta(T).
$$

直接优化困难，因为对数内有和。EM 用任意当前参数 $\theta^{(t)}$ 构造后验 $q_m(T)=P_{\theta^{(t)}}(T\mid w^{(m)})$，由 Jensen 不等式（或 KL 分解）

$$
\ln P_\theta(w^{(m)})
=\ln\sum_T q_m(T)\frac{P_\theta(w^{(m)},T)}{q_m(T)}
\ge \sum_T q_m(T)\ln P_\theta(w^{(m)},T)+H(q_m),
$$

右端在 $q_m$ 固定时是 $\theta$ 的函数。**E 步**期望计数：用当前参数运行 inside-outside，对每个句子得到每条规则的期望使用次数 $\mathbb E_{\theta^{(t)}}[c_r\mid w^{(m)}]$，并对语料求和 $C_r^{(t)}=\sum_m\mathbb E_{\theta^{(t)}}[c_r\mid w^{(m)}]$。**M 步**最大化期望完全数据对数似然：

$$
P_{\theta^{(t+1)}}(A\to\beta)=\frac{C_{A\to\beta}^{(t)}}{\sum_{\beta'}C_{A\to\beta'}^{(t)}}.
$$

E 步和 M 步交替保证不完全数据对数似然单调不减；但目标非凸，EM 只收敛到局部最优（或鞍点/边界），对初始化敏感，并且存在标签置换对称（交换两个非终结符的名字不改变似然）。此外若无标注数据与强先验，PCFG-EM 往往学到与语言学不对应的结构、过拟合长句或陷入平凡解；实际工作中更多使用树库有监督计数、平滑与结构先验，EM 用于半监督/模型精化或理论分析。

## 算法、流程与复杂度

下面给出 CKY（布尔/概率统一形式）与 Earley 的伪代码概要；inside/Viterbi/outside 只是 CKY 半环与反向遍历的变体，代码结构相同，只需替换合并运算。

```text
算法 CKY(G, w[0..n-1]):
  输入: CNF 文法 G（规则 A→BC 或 A→a），句子 w
  输出: 根区间 T[0,n,S] 的分数（布尔/和/最大），及可选回指
  1. for i = 0 .. n-1:                     # 长度 1 基例
       for 规则 A→w[i]: T[i, i+1, A] ← combine(T[i,i+1,A], score(A→w[i]))
  2. for length = 2 .. n:
       for i = 0 .. n-length:
         j ← i + length
         for k = i+1 .. j-1:
           for 规则 A→BC in G:
             s ← combine_left(T[i,k,B], T[k,j,C], P(A→BC))
             T[i,j,A] ← combine(T[i,j,A], s)      # 布尔: 或; inside: 和; Viterbi: 最大
             if s 改善了 T[i,j,A]: back[i,j,A] ← (k, B, C, 规则)
  3. return T[0,n,S] 与 backpointers
复杂度: 时间 O(n^3 |P|)，空间 O(n^2 |N|)；布尔/概率固定文法时为 O(n^3)。
```

```text
算法 EarleyRecognize(G, w[0..n-1]):
  输入: 任意 CFG G，句子 w
  输出: 是否 w ∈ L(G)；可扩展为带来源指针的 parse forest
  1. E[0..n] ← 空集; 对每条 S→γ 加入 [S→•γ, 0] 到 E[0]
  2. for j = 0 .. n:
       repeat 直到 E[j] 不再增长:
         对 [A→α•Bβ, i] ∈ E[j], B∈N:
           对每条 B→γ: 将 [B→•γ, j] 加入 E[j]          # Predict
         对 [A→α•, i] ∈ E[j]:
           对每个 [B→β•Aγ, k] ∈ E[i]:
             将 [B→βA•γ, k] 加入 E[j]                  # Complete
       if j < n:
         对 [A→α•w[j]β, i] ∈ E[j]:
           将 [A→αw[j]•β, i] 加入 E[j+1]               # Scan
  3. 若存在 [S→γ•, 0] ∈ E[n] 则接受，否则拒绝
复杂度: 项目数 O(n^2|G|)，最坏时间 O(n^3|G|)，无歧义 O(n^2)；空间 O(n^2|G|)。
```

把 inside/outside 的代价放在一张表里，便于比较“求和、求最大、反向求期望”的来源与用途：

| 算法/量 | 递推方向 | 合并运算 | 输出含义 | 时间 | 空间 | 典型用途 |
| --- | --- | --- | --- | --- | --- | --- |
| 布尔 CKY | 区间长度递增 | 逻辑或 | 是否可生成 | $O(n^3)$（固定文法） | $O(n^2\vert N\vert )$ | 识别、语法检查 |
| Inside $\beta$ | 区间长度递增 | 概率和 | $P(w)$ 与词/规则边际 | $O(n^3\vert P\vert )$ | $O(n^2\vert N\vert )$ | 句子概率、EM E 步 |
| Viterbi $\delta$ | 区间长度递增 | 概率最大 | 最优树概率与回指 | $O(n^3\vert P\vert )$ | $O(n^2\vert N\vert )$ | 1-best 解析 |
| Outside $\alpha$ | 区间长度递减 | 概率和 | 上下文树概率 | $O(n^3\vert P\vert )$ | $O(n^2\vert N\vert )$ | 期望计数、边际、重估 |
| Earley 识别 | 位置从左到右 | 项目集合闭包 | 是否可生成/parse forest | 最坏 $O(n^3\vert G\vert )$，无歧义 $O(n^2)$ | $O(n^2\vert G\vert )$ | 任意 CFG（含 $\varepsilon$/左递归） |

**数值与实现细节。** ① 概率连乘在长句上极易下溢（$n=40$ 时概率可小于 $10^{-200}$），应在对数空间做加法与 logsumexp，或对 inside/outside 做逐层缩放；Viterbi 用对数概率后把乘积变加法、最大值变 max，数值更稳。② 若保留单元规则，需在每个单元格做单元闭包（或预先消除），并避免正概率单元环导致 inside 方程需要求解线性系统；若出现 $\varepsilon$，要么用技巧消除，要么改用 Earley。③ 词法规则需要为未登录词与低频词平滑（例如把概率质量分给 `<UNK>` 词性类或使用形态/特征回退），否则 $P(w)=0$ 会让整棵树后验无定义；平滑也改变归一化，需要检查每个左部的概率和。④ 树库提取的 PCFG 往往有低概率/未出现规则，直接 MLE 会过拟合；加-k 平滑是最小基线，但会稀释结构差异，实际系统使用更细的状态拆分、词法化或神经打分。⑤ 对长句 $O(n^3)$ 可能不可接受，可用剪枝（只保留高概率 span/规则）、束搜索、提前合并超距配词或改用转移式/依存解析（第 4 单元）。

## 手算示例：CKY 表与 PCFG 的 inside、outside、EM

### 示例 1：CKY 解析“dogs chase cats”

取文法（为保持可读性保留单元规则 $NP\to N$，填表后做单元闭包；若严格转成 CNF，可以预先消除该单元规则或引入等价拆分）：

$$
\begin{aligned}
&S\to NP\ VP,\qquad VP\to V\ NP,\qquad NP\to N,\\
&N\to dogs\mid cats,\qquad V\to chase.
\end{aligned}
$$

句子 $w=$ `dogs chase cats`，$n=3$，区间用 0 起始半开 $[i,j)$。按长度填表：

| 区间 | 长度 | 子串 | 条目（由规则与切分得到） |
| --- | ---: | --- | --- |
| $[0,1)$ | 1 | dogs | $N$（$N\to dogs$）；单元闭包得 $NP$ |
| $[1,2)$ | 1 | chase | $V$（$V\to chase$） |
| $[2,3)$ | 1 | cats | $N$（$N\to cats$）；单元闭包得 $NP$ |
| $[0,2)$ | 2 | dogs chase | 无（无法组合成完整成分） |
| $[1,3)$ | 2 | chase cats | 切分 $k=2$：$T[1,2,V]$ 与 $T[2,3,NP]$ 用 $VP\to V\,NP$ 得 $VP$ |
| $[0,3)$ | 3 | dogs chase cats | 切分 $k=1$：$T[0,1,NP]$ 与 $T[1,3,VP]$ 用 $S\to NP\,VP$ 得 $S$ |

根区间 $[0,3)$ 含 $S$，句子可生成。回溯：$(0,3,S)$ 的切分为 $k=1$，左子 $(0,1,NP)\Rightarrow N\Rightarrow dogs$，右子 $(1,3,VP)$ 切分 $k=2$，左子 $V\Rightarrow chase$，右子 $(2,3,NP)\Rightarrow N\Rightarrow cats$，得到图 1 的树。若交换 $dogs$ 与 $cats$ 得到“cats chase dogs”仍可解析；若输入“dogs dogs cats”则在 $[1,2)$ 没有 $V$，根区间无 $S$，拒绝。该表也展示单元规则的影响：若不在填表后做单向闭包 $N\Rightarrow^* NP$，$[0,3)$ 的 $S$ 无法在切分 $k=1$ 处得到 $NP$，会误判拒绝。

### 示例 2：PCFG 的 inside、Viterbi 与 outside

取文法 $S\to SS$ 概率 $p=0.4$，$S\to a$ 概率 $q=0.6$（满足 $p+q=1$ 且 $2p=0.8<1$，为 proper 文法），句子 $w=aaa$，$n=3$。区间基例：

$$
\beta[0,1,S]=\beta[1,2,S]=\beta[2,3,S]=q=0.6.
$$

长度 2：

$$
\beta[0,2,S]=p\,q^2=0.4\times0.36=0.144,\qquad
\beta[1,3,S]=0.144.
$$

长度 3：根规则 $S\to SS$ 有两种切分 $k=1,2$：

$$
\beta[0,3,S]
=p\bigl(\beta[0,1,S]\beta[1,3,S]+\beta[0,2,S]\beta[2,3,S]\bigr)
=0.4(0.6\times0.144+0.144\times0.6)
=0.4\times0.1728
=0.06912.
$$

直接按两棵树核对：每棵树的规则为两次 $S\to SS$ 与三次 $S\to a$，概率都是 $p^2q^3=0.16\times0.216=0.03456$，两棵合计 $0.06912$，与 inside 一致。Viterbi 方面，$\delta$ 在长度 2 为 0.144；长度 3 取两种切分的最大值，二者相等：

$$
\delta[0,3,S]=\max\{0.03456,\ 0.03456\}=0.03456,
$$

因此最优树有并列两棵，回指可任选 $k=1$ 或 $k=2$；若文法加入微小的词法/规则偏置就会打破并列。注意 $\delta[0,3,S]\le\beta[0,3,S]$，因为概率和包含多个树，而最大只选一棵。

接着算 outside。初值 $\alpha[0,3,S]=1$。按长度递减，先处理区间 $[0,3)$ 的规则 $S\to SS$：

- $k=1$：$\alpha[0,1,S]\mathrel{+}=1\times0.4\times\beta[1,3,S]=0.4\times0.144=0.0576$；$\alpha[1,3,S]\mathrel{+}=1\times0.4\times\beta[0,1,S]=0.4\times0.6=0.24$。
- $k=2$：$\alpha[0,2,S]\mathrel{+}=1\times0.4\times\beta[2,3,S]=0.24$；$\alpha[2,3,S]\mathrel{+}=1\times0.4\times\beta[0,2,S]=0.4\times0.144=0.0576$。

再处理长度 2 的区间 $[0,2)$ 与 $[1,3)$：

- $\alpha[0,2,S]=0.24$，其唯一规则 $S\to SS$、$k=1$：$\alpha[0,1,S]\mathrel{+}=0.24\times0.4\times0.6=0.0576$（累计 $0.1152$）；$\alpha[1,2,S]\mathrel{+}=0.24\times0.4\times0.6=0.0576$。
- $\alpha[1,3,S]=0.24$，规则 $S\to SS$、$k=2$：$\alpha[1,2,S]\mathrel{+}=0.24\times0.4\times0.6=0.0576$（累计 $0.1152$）；$\alpha[2,3,S]\mathrel{+}=0.24\times0.4\times0.6=0.0576$（累计 $0.1152$）。

汇总：$\alpha[0,3,S]=1$；$\alpha[0,2,S]=\alpha[1,3,S]=0.24$；$\alpha[0,1,S]=\alpha[1,2,S]=\alpha[2,3,S]=0.1152$。用公式核对期望计数。对规则 $S\to SS$，只需对所有区间、所有切分求和：

$$
\begin{aligned}
&\alpha[0,3,S]p\bigl(\beta[0,1,S]\beta[1,3,S]+\beta[0,2,S]\beta[2,3,S]\bigr)
=1\times0.4\times(0.6\times0.144+0.144\times0.6)=0.06912,\\
&\alpha[0,2,S]p\,\beta[0,1,S]\beta[1,2,S]=0.24\times0.4\times0.6\times0.6=0.03456,\\
&\alpha[1,3,S]p\,\beta[1,2,S]\beta[2,3,S]=0.24\times0.4\times0.6\times0.6=0.03456.
\end{aligned}
$$

三项合计 $0.13824$，除以 $P(w)=0.06912$ 得 $\mathbb E[c_{S\to SS}\mid w]=2$。对词法规则 $S\to a$：

$$
\mathbb E[c_{S\to a}\mid w]
=\frac{1}{0.06912}\sum_{i=0}^{2}\alpha[i,i+1,S]q
=\frac{3\times0.1152\times0.6}{0.06912}
=\frac{0.20736}{0.06912}=3.
$$

两个期望计数之和为 $5$，恰好每棵树有 $2$ 个内部节点、$3$ 个叶子节点。若这是 EM 的一步，M 步更新为 $p'=2/(2+3)=0.4$、$q'=3/(2+3)=0.6$，在当前参数处不动；这不是偶然：对单句 $aaa$，$P(w)=2p^2(1-p)^3$ 的极大似然解正是 $p=2/5=0.4$（求导 $2/p-3/(1-p)=0$ 得 $2(1-p)=3p$）。若换一句话或加平滑，更新会改变参数。例如树库中有 100 次 $S\to SS$ 与 150 次 $S\to a$，MLE 为 $p=100/250=0.4$；对每个左部加 $\alpha=1$ 的 Laplace 平滑得到 $p=(100+1)/(250+2)=101/252\approx0.4008$、$q=151/252\approx0.5992$，两者之和为 1。

### 示例 3：Earley 在图 1 句子上的简化表

为展示 Earley 三步而不堆叠完整项目，取文法 $S\to AB$、$A\to a$、$B\to b$ 与输入 `ab`（位置 0,1,2）。按位置写出关键项目：

| 图表 | 初始/预测/扫描/完成后的项目 | 触发原因 |
| --- | --- | --- |
| $E_0$ | $[S\to\bullet AB,0]$；$[A\to\bullet a,0]$ | 初始规则；预测 $A$ |
| $E_1$ | $[A\to a\bullet,0]$；$[S\to A\bullet B,0]$；$[B\to\bullet b,1]$ | 读 $a$ 扫描；完成 $A$；预测 $B$ |
| $E_2$ | $[B\to b\bullet,1]$；$[S\to AB\bullet,0]$ | 读 $b$ 扫描；完成 $B$ |

$E_2$ 含 $[S\to AB\bullet,0]$ 即接受。这个极小例子显示了项目如何用“起点索引 + 点号位置”同时记录已匹配内容与预期剩余；左递归时预测会在同一图表内产生新项目，靠集合去重终止。

## 对比、变体与权衡

先把两类解析器放在一起比较。表中“典型时间”指常见实现与常见文法下的观察，不是对所有文法的严格保证：

| 维度 | CKY（区间 DP） | Earley（项目图表） |
| --- | --- | --- |
| 输入文法要求 | 通常要求 CNF（或处理单元/$\varepsilon$ 闭包） | 任意 CFG，包含左递归、$\varepsilon$、单元规则 |
| 处理方向 | 自底向上按区间长度 | 自左向右按位置扩展 |
| 最坏时间 | $O(n^3\vert P\vert )$（固定文法 $O(n^3)$） | $O(n^3\vert G\vert )$ |
| 较优情形 | 短句、小 CNF 文法、需要 inside/outside 求和 | 无歧义 $O(n^2)$、受限确定性文法可近线性；原文法不化简 |
| 空间 | $O(n^2\vert N\vert )$ | $O(n^2\vert G\vert )$（项目数） |
| 歧义输出 | 保存所有切分可枚举/构造森林；单回指给 1-best | 项目自然共享前缀，抽取 parse forest |
| 与概率模型接口 | 直接换半环到 inside/Viterbi/outside | 也可概率化/加权，但工程更复杂 |
| 典型用途 | 教学、PCFG 推断、小规模精确解析 | 通用 CFG 识别、需要保留原规则/错误诊断、语法工程 |

再看 PCFG 的几个变体与扩展，它们对应不同的独立假设和计算代价：

| 模型/扩展 | 改变了什么假设 | 监督与训练 | 优点 | 代价/局限 |
| --- | --- | --- | --- | --- |
| 普通 PCFG（树库 MLE） | 规则只依赖左部，无词头/上下文 | 标注树计数，闭式 | 简单、可解释、精确 inside/outside | 独立假设过强、歧义消解弱、稀疏严重 |
| 加平滑 PCFG | 给未见/低频规则分配质量 | 计数 + 平滑 | 避免零概率，可处理未登录词 | 平滑稀释结构信号；仍需词性/词法处理 |
| 无词化但状态拆分的 PCFG | 把原本一个非终结符拆成多个带上下文/标注的状态 | 树库计数 + 语言学设计 | Klein & Manning 报告 WSJ 86.3 F1，显著优于朴素 PCFG | 状态设计依赖语言学与语料；仍无词头；参数增加 |
| 词法化 PCFG | 规则/状态以词头或词为条件 | 标注树计数/EM | 能利用词与搭配消解歧义 | 参数爆炸、稀疏更严重、需要回退/骨架化 |
| Inside-Outside EM | 树为隐变量，用后验期望计数 | 仅句子，无树 | 可做无监督/半监督学习与精化 | 非凸、局部最优、标签对称、常需树库初始化 |
| 依存/神经解析（第 4 单元、交叉） | 放弃短语结构或规则独立性，用词间弧/特征/表示打分 | 树库或端到端 | 跨语言、可用上下文表示、准确率高 | 结构假设/标注规范不同；与 PCFG 输出不可直接互换 |

**为什么选择 A 而不是 B。** 若目标是理解精确推断与概率求和、实现 inside-outside 或在小 CNF 文法上做精确解析，CKY 的对称结构最直接、实现最简单；若输入文法是手写通用 CFG、含左递归/$\varepsilon$、需要动态诊断或不想改文法，Earley 更合适。若目标是生成式句法建模并有树库，状态拆分/词法化 PCFG 比朴素 PCFG 更接近可用；若目标是跨语言句子结构与工业级准确率，现代系统通常转向依存解析或神经成分解析（但树库标注、评估与结构监督仍是共同问题）。PCFG 与 n-gram 语言模型也不互相替代：前者建模嵌套结构与树概率，后者建模局部词序列概率；PCFG 本身可视为对字符串的生成分布，但训练/推断方式与链式 n-gram 完全不同（参见 [n-gram 语言模型与极大似然](unit:fnd.nlp.lm.ngram-mle)）。

## 误区、反例与局限

1. **“PCFG 给句子概率，所以它和 n-gram 语言模型可以直接比困惑度、直接做下一个词预测。”** PCFG 定义的是产出字符串的分布：若 proper，则 $\sum_{w}P(w)=1$，句子概率可通过 inside 精确求和，但它不是按位置归一化的条件语言模型，链式分解 $P(w_t\mid w_{<t})$ 需要额外边缘化，比较不同文法/词表的句子概率时必须确保事件空间与词表相同。PCFG 的概率质量还分布在长度上：调整规则概率会系统改变生成句长的倾向；per-token 困惑度需要定义清楚除以什么 token 数、是否包含未知词与句末符。
2. **“CKY 只要把文法写成 CNF 就行，转换不影响结果与概率。”** CNF 转换保持弱等价，但树形被二值化拉长、单个规则被拆成多条；若给原 PCFG 规则赋概率后直接拆分而不重新分配，句子概率与 inside 结果会改变。单元规则与 $\varepsilon$ 规则尤其需要小心：直接忽略单元规则会漏解（如示例 1 的 $N\Rightarrow^* NP$），不处理 $\varepsilon$ 会漏掉空成分；含正概率单元环时 inside 方程可能发散，需要预处理与归一化。
3. **“Earley 最坏 $O(n^3)$，所以总是比 CKY 慢、没有实用价值。”** 渐进上界相同；Earley 的优势是无需 CNF、原生支持任意 CFG/左递归/$\varepsilon$、项目共享前缀，且在无歧义或受限确定性文法上有更低的实际复杂度；CKY 的优势是常数小、表格对称、便于实现概率半环的 inside/outside 与向量化。选择取决于文法来源、是否需要概率推断、句子长度与工程实现，而不是只看最坏复杂度。
4. **“inside-outside 的 EM 一定收敛到正确的语法/全局最优。”** EM 只保证不完全数据对数似然单调不减，目标非凸，收敛点依赖初始化；非终结符标签可任意置换而不改变似然；无监督 PCFG 还容易学到平凡/不具语言学意义的规则，或者因 properness/平滑不足给长句分配不合理的质量。有树库时闭式 MLE 更可靠，但仍受树库标注偏差与稀疏影响。
5. **“Viterbi 找到最高概率树，所以它是最好的句法分析。”** Viterbi 是**模型内**的最优；若规则独立假设错误、词法/搭配信息缺失或树库标注与目标不一致，最高概率树可能是语言学上错误的（如介词短语误挂）。同时 Viterbi 只返回 1-best，往往丢失并列候选；正确分析可能不在最高概率处，需要 n-best、重排序、词法化/神经模型或人工评测。PCFG 的句子概率高也不等于语义合理。
6. **“PCFG 的独立性只是小问题，加一点平滑就能解决真实句法歧义。”** 独立性假设排除了词头与上下文对规则选择的直接影响：同一个 $VP\to V\,NP\,PP$ 的概率无论动词是“saw”还是“put”、名词是“man”还是“telescope”都相同，无法建模“介词短语更倾向于修饰哪个词”。Klein 与 Manning 的无词化状态拆分通过隐式结构特征大幅改善，但其“无词化”并非忽略词汇，而是用父节点标注、标签拆分、马尔可夫化等状态表示近似上下文；其 86.3 F1 是在 Penn Treebank 特定实验设定下的经验结果，不能外推为“词法信息不重要”或所有语言/树库都相同。
7. **“树库是干净的真值，树库文法抽取没有标注问题。”** 树库有标注约定（平铺 NP、空类别、标点、词性细粒度）、标注者差异与错误；不同树库的 head/短语约定不同，抽出的规则分布与歧义结构受其影响。结构监督也不是无代价：标注树越细，PCFG 参数越稀疏，需要状态拆分、平滑或词法化；这些属于标注与评估问题，参见 [语言学、多语言与语料](topic:fnd.nlp.linguistics) 与 [语料库、标注规范与一致性](unit:fnd.nlp.linguistics.corpora-annotation)。
8. **“Inside 得到 $P(w)$ 就一定等于测试集上的概率，未登录词也不会出问题。”** 固定文法若词表未覆盖测试词，$P(w)=0$；树库词法规则需要处理 `<UNK>`、低频词回退与平滑，否则 inside 会在词法层直接归零。对于长句，概率数值极小且易下溢，必须用对数/缩放；若文法非 proper（存在正概率无限推导）或规则未归一化，inside 的“概率”甚至连概率都不是。实现时要验证：每个左部规则概率和为 1、无死非终结符、无未处理正概率空/单元环、词法平滑后仍归一。

## 前沿与开放问题

PCFG 与 CKY 作为精确推断工具已经成熟，2024 年后的相关研究前沿主要集中在“神经模型是否学到上下文无关结构、如何与概率文法/结构监督结合”，而不是重新发明区间动态规划。需要如实说明：`sources.json` 中与 `fnd.nlp.formal.cfg` 直接对应的 2024+ 论文很少，下面以已收录的 2026 年预印本为前沿入口，并把大规模神经解析的架构与理论内容留给相应主题，避免在本单元重复。

- **神经网络在形式语言类上的系统基准（预印本）**：DuSell 等人 2026 年的 *Benchmarking Neural Networks on Formal Language Classes* 指出既有理论工作常依赖硬注意力或简化假设，而实证工作往往只测少量手工构造语言，因此系统评测未简化神经网络在形式语言类上的学习与长度泛化（[DuSell et al., 2026](source:formal-lang-bench-2026)）。对 CFG/PCFG 而言，这提出一个直接问题：模型在训练长度内答对嵌套句子，是学到了可组合的上下文无关规则（可外推到更长嵌套），还是记住了局部模式？作为预印本，结论应限定在其基准的语言集、架构与解码设定内，不能直接断言“所有 Transformer 都学不会 CFG”或“都能学会”。
- **PCFG 的语言学状态拆分与结构监督经验**：Klein 与 Manning 的无词化 PCFG 表明，在 Penn Treebank 上通过语言学动机的状态拆分可以达到 86.3 F1（[Klein & Manning, 2003](source:klein-manning-2003)）；其现代含义是**结构先验与分解方式（如何定义非终结符、如何共享统计强度）对概率解析的影响可能大于是否显式词法化**。但该结果是特定树库/评测的实证，后续的潜在标注、神经语法与跨语言树库扩展不在本单元展开；需要区分“模型拟合树库标注”与“发现语言普遍语法”。
- **PCFG 语言模型、语法归纳与结构监督的开放问题**：如何在保持精确 inside/outside 可计算性的同时，引入上下文/词法/神经表示而不让复杂度爆炸？如何从少量树库或部分括号/弱监督中学到可泛化文法，避免 EM 的局部最优与标签对称？如何用形式语言基准与控制变量实验区分“统计模式补全”和“组合结构泛化”？如何评估概率解析树与语义/下游任务的关系，而不只看树库 F1？这些都需要同时报告数据、规模、评测口径与失败条件，单一基准上的分数不足以作为普适结论。

## 自测与面试追问

1. **概念/推导题**：写出 CKY 的布尔递推并证明其正确性；为什么它需要 Chomsky 范式？时间与空间复杂度各是什么？  
   *要点*：基例 $T[i,i+1,A]=\mathbf 1[\exists A\to w_i]$；递推 $T[i,j,A]=\bigvee_{A\to BC}\bigvee_{k=i+1}^{j-1}(T[i,k,B]\land T[k,j,C])$。正确性按区间长度归纳：根规则必然把区间切成左右两段；反之左右子树组合成新树。CNF 把任意长规则二值化，使根处只有两个子节点、切分点唯一（不含单元/$\varepsilon$ 时），从而只需枚举一个切分 $k$。时间 $O(n^3)$（固定文法；含规则因子 $O(n^3|P|)$），空间 $O(n^2|N|)$。单元规则需闭包或预消除；$\varepsilon$ 需要额外处理或改用 Earley。
2. **对比题**：Earley 的 Predict、Scan、Complete 分别在做什么？为什么它能把左递归和 $\varepsilon$ 规则纳入同一框架？在什么情形下它比 CKY 更合适？  
   *要点*：项目 $[A\to\alpha\bullet\beta,i]$ 记录规则匹配进度与起点；Predict 在点后为非终结符时加入其规则项目；Scan 匹配当前词推进点号；Complete 在 $A$ 完成时把外层待匹配 $A$ 的项目推进。左递归通过“预测自身规则 + 项目集合去重”处理；$\varepsilon$ 通过空跨度完成/闭包处理（需注意终止）。它不需要 CNF、不改变原文法、天然共享前缀并可处理错误诊断；输入文法手写复杂/含 $\varepsilon$ 或需要保留结构时选 Earley，短句小 CNF、需 inside/outside 向量化时选 CKY。
3. **计算题**：对 $S\to SS$（概率 $p$）与 $S\to a$（概率 $q=1-p$），句子 $aaa$。取 $p=0.5,q=0.5$，计算 inside 根概率、Viterbi 分数与 $S\to SS$、$S\to a$ 的期望使用次数。  
   *要点*：$\beta$ 单区间 $0.5$；长度 2 $\beta=0.5\times0.25=0.125$；根 $\beta=0.5(0.5\times0.125+0.125\times0.5)=0.0625$。Viterbi 每棵树 $p^2q^3=0.25\times0.125=0.03125$（两棵并列）。Outside：$\alpha[0,3]=1$，$\alpha[0,2]=\alpha[1,3]=0.5\times0.5=0.25$，单区间 $\alpha=0.25\times0.5\times0.5+0.25\times0.5\times0.5=0.125$（每个位置）。期望 $S\to SS$：根项 $0.5(0.5\times0.125+0.125\times0.5)=0.0625$ 加两个长度 2 区间各 $0.25\times0.5\times0.5\times0.5=0.03125$，总 $0.125$，除以 $P(w)=0.0625$ 得 $2$；$S\to a$：$3\times0.125\times0.5/0.0625=3$。
4. **机制题**：写出 outside 的递推，并解释为什么必须按区间长度从大到小计算；期望规则计数除以 $P(w)$ 的作用是什么？  
   *要点*：对规则 $A\to BC$ 与切分 $k$：$\alpha[i,k,B]+=\alpha[i,j,A]P(A\to BC)\beta[k,j,C]$，$\alpha[k,j,C]+=\alpha[i,j,A]P(A\to BC)\beta[i,k,B]$；外层区间依赖更长的上下文，若先算短区间会漏掉后来从更长区间传入的贡献，按长度递减才能保证外层已完整。$\alpha\beta\prod P$ 是所有包含该规则使用的树概率之和；除以 $P(w)$ 得到后验概率质量（条件期望使用次数），M 步再按左部归一成概率。
5. **应用/局限题**：为什么普通 PCFG 难以正确消解介词短语附着歧义？Klein & Manning 的无词化 PCFG 做了什么、如何理解 86.3 F1 这一结果？  
   *要点*：普通 PCFG 的规则概率只依赖左部，不依赖词、词头或远程上下文；$VP\to V\,NP\,PP$ 与 $NP\to NP\,PP$ 的竞争无法利用动词/名词搭配与语义倾向，常产生系统性偏置。Klein & Manning 通过语言学动机的状态拆分、父节点标注、标签细化与马尔可夫化等丰富非终结符状态，报告 WSJ 上 86.3 F1；这是特定树库、文法提取与实验条件下的经验结果，说明结构状态设计很关键，不意味着词法信息无关，也不能直接外推到其他语言/树库。
6. **设计题**：若要实现一个 PCFG 解析器，你会如何处理未登录词、长句数值下溢、歧义输出与概率归一化？  
   *要点*：未登录词用词性类别/形态回退与平滑，并确保每左部归一；长句用对数域 inside/outside（logsumexp）或缩放，Viterbi 用对数加法；歧义用 inside 求总概率、Viterbi 给 1-best、保留 backpointers/parse forest 支持 n-best 与重排序；转换 CNF 时记录原规则对应与概率分配，检查 properness/无死符号/无正概率单元环；若句子不被文法覆盖明确报错而非返回零概率树。

## 参考资料与覆盖检查

- Christopher D. Manning & Hinrich Schütze, *Foundations of Statistical Natural Language Processing*（1999）：CFG、CKY、概率句法分析、inside-outside 与 EM 的经典教材推导（[manning-schutze-1999](source:manning-schutze-1999)）。
- Daniel Jurafsky & James H. Martin, *Speech and Language Processing*（3rd ed. draft, 2026）：CFG、CKY/Earley、PCFG 与句法分析章节（[slp3](source:slp3)）。
- Dan Klein & Christopher D. Manning, *Accurate Unlexicalized Parsing*（ACL 2003）：无词化 PCFG 的状态拆分与 Penn Treebank 经验结果（[klein-manning-2003](source:klein-manning-2003)）。
- Brian DuSell et al., *Benchmarking Neural Networks on Formal Language Classes*（2026，预印本）：神经模型在形式语言类（含上下文无关类）上的系统基准与长度泛化问题（[formal-lang-bench-2026](source:formal-lang-bench-2026)）。

**覆盖检查。** 本单元对应知识要点：① CFG、推导树与歧义——见定义、图 1 与示例 1；② Chomsky 范式与 CKY 动态规划——见定义、CKY 递推证明、伪代码与示例 1；③ Earley 算法与复杂度——见推导第 2 节、伪代码与示例 3；④ PCFG、inside-outside 与 EM 估计——见定义、推导第 3–5 节、示例 2 与复杂度表；⑤ 语言模型化、标注不一致与结构监督——见 PCFG 独立性/语言模型段落、误区 1、5–8 与对比表。**归属边界**：CKY 算法、PCFG 推断、inside-outside 与 EM 的主责在本单元；形式文法层级、范式与泵引理在 [形式文法、乔姆斯基层级与文法等价](unit:fnd.nlp.formal.grammar)，自动机/FST 与形态分析在 [有限状态自动机、转导与形态分析](unit:fnd.nlp.formal.automata)，依存语法与转移式/图式解析在 [依存句法、转移式与图式解析](unit:fnd.nlp.formal.dependency)；句法分析任务、UAS/LAS 等指标与共指/语义角色在 [句法分析、语义角色与共指](unit:fnd.nlp.tasks.parsing-coref)，树库规范与标注一致性在 [语料库、标注规范与一致性](unit:fnd.nlp.linguistics.corpora-annotation)；Transformer/神经架构的表达力与架构主线交叉 [深度学习理论](topic:fnd.dl.theory) 与 [序列架构、状态空间模型与混合架构](unit:fnd.dl.architecture.sequence)。版本与复核日期见 frontmatter（2026-12-23）。

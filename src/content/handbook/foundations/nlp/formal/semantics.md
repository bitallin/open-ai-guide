---
uid: fnd.nlp.formal.semantics
kind: unit
title: 组合范畴文法、λ-演算与形式语义
description: 从 λ-演算与类型系统出发，推导蒙塔古式模型论语义、CCG 句法—语义接口、量词辖域与事件语义，并用可复算的模型与范围歧义例子解释语义解析、组合泛化与评测边界。
order: 5
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

句法分析回答“句子由哪些成分怎样组合”，形式语义进一步追问：**这些成分组合起来究竟表达了什么真值条件，并且这种意义如何从词义与组合方式系统地算出？** 自然语言语义高度组合：理解“Every cat chased a mouse”需要知道每个词的意思、量词与谓词的组合方式、时态与事件结构，还要判断它是否蕴含“A cat chased a mouse”或“Some cat chased some mouse”。蒙塔古把自然语言的句法规则逐条对应到模型论语义规则，提出自然语言的意义可以与形式逻辑一样严格处理（[Montague, 1970](source:montague-1970)）；λ-演算与简单类型论提供“函数应用/抽象”的组合机制，生成语法语义学（[Heim & Kratzer, 1998](source:heim-kratzer-1998)）与组合范畴文法（CCG，[Steedman, 2000](source:steedman-2000)）分别从树状句法与范畴组合两个方向实现句法—语义接口。量词辖域、事件语义、进行体与完成体的区别，则检验形式语义能否刻画歧义、蕴含与时体推理；这些也是语义解析、组合泛化与语言模型语义评测的基础。

本单元不把形式语义当作哲学注脚，而是把它当作可计算、可检验的语义工程骨架：类型决定哪些组合合法，β-归约决定语义如何被计算，量词与事件结构决定歧义与时间指称，组合泛化决定模型能否处理未见搭配。本单元结束时，你应能：

- 写出简单类型 λ-演算的语法、类型规则与 β-归约，区分类型化与未类型化演算的终止性，并正确执行捕获避免的替换；
- 用模型与赋值函数定义指称、真值与蕴含，证明规则对规则的组合语义对应，并在给定有限模型中求值；
- 构造 CCG 的词项范畴与语义项，用功能应用、组合与类型提升推导“Every cat sleeps”和“John sleeps”，并说明其量词辖域机制；
- 对比量词提升（QR）与 CCG 类型提升/组合如何产生表层与逆序辖域读法，并用模型区分两种读法的真值；
- 用事件语义表示工具/结果/时间修饰，区分活动与完成类动词，严格表述进行体悖论并非蕴含关系；
- 说明语义解析、组合泛化基准与神经语义评测的任务形式、指标与边界，识别“分布式相似度等于真值条件语义”“进行体总蕴含完成”“λ-演算必终止”等误区。

## 先修检查与直觉图像

先修来自三块。形式语言与句法来自 [形式文法、乔姆斯基层级与文法等价](unit:fnd.nlp.formal.grammar) 与 [上下文无关文法、CKY 与 PCFG](unit:fnd.nlp.formal.cfg)：需要熟悉产生式、推导树、成分结构与歧义；若对“同一句子多棵解析树”不熟，会影响理解辖域歧义。逻辑与关系来自 [集合、关系与逻辑](unit:fnd.math.discrete.logic-relations)：量词、谓词、函数、满足关系与归纳证明是模型论语义的语言。语言学层面可参考 [语言层级、歧义与分布证据](unit:fnd.nlp.linguistics.levels-ambiguity)：句法歧义、词汇歧义与语义歧义的区分；语音/形态或依存结构分别在 [有限状态自动机、转导与形态分析](unit:fnd.nlp.formal.automata) 与 [依存句法、转移式与图式解析](unit:fnd.nlp.formal.dependency) 中处理，本单元不重复其算法细节。

**直觉图像：意义是一台“函数机器”。** 把每个词看成一个带类型的函数/值：专有名词指称个体（类型 $e$），不及物动词是“个体到真值”的函数（类型 $e\to t$），及物动词是“先吃宾语个体、再吃主语个体、返回真值”的柯里化函数（类型 $e\to(e\to t)$），量词则是“吃一个性质（$e\to t$）、返回真值”的高阶函数（类型 $(e\to t)\to t$）。组合规则只有一条核心：**函数应用**——把类型为 $\sigma\to\tau$ 的表达式作用于类型为 $\sigma$ 的表达式，得到 $\tau$；语义上就是 λ-演算的 β-归约。下图以“Every cat sleeps”为例，展示句法范畴与语义类型如何逐层组合成真值条件。

<figure class="theory-figure">
<svg viewBox="0 0 720 310" role="img" aria-labelledby="sem-title sem-desc" xmlns="http://www.w3.org/2000/svg">
<title id="sem-title">Every cat sleeps 的组合语义树</title>
<desc id="sem-desc">根节点 S 的语义是“对所有 x，若 cat(x) 则 sleep(x)”。左子节点 S/(S\NP) 的语义是 λQ. 对所有 x，cat(x) 蕴含 Q(x)；右子节点 S\NP 的语义是 λx.sleep(x)。左子节点由 every（类型 (e→t)→(e→t)→t）与 cat（类型 e→t）通过函数应用得到。</desc>
<g stroke="#8aa0b3" stroke-width="1.6" fill="none">
<line x1="360" y1="68" x2="185" y2="120"/><line x1="360" y1="68" x2="555" y2="120"/>
<line x1="185" y1="164" x2="105" y2="224"/><line x1="185" y1="164" x2="300" y2="224"/>
</g>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="222" y="30" width="276" height="42" rx="8" fill="#eef2f7" stroke="#4f6b8a"/>
<text x="360" y="48" text-anchor="middle">S : ∀x(cat(x) → sleep(x))</text>
<text x="360" y="64" text-anchor="middle" font-size="11" fill="#586779">类型 t（真值）</text>
<rect x="46" y="116" width="278" height="48" rx="8" fill="#eef5f3" stroke="#057465"/>
<text x="185" y="135" text-anchor="middle">S/(S∖NP) : λQ.∀x(cat(x) → Q(x))</text>
<text x="185" y="153" text-anchor="middle" font-size="11" fill="#586779">类型 (e→t)→t</text>
<rect x="402" y="116" width="208" height="48" rx="8" fill="#eef5f3" stroke="#057465"/>
<text x="506" y="135" text-anchor="middle">S∖NP : λx.sleep(x)</text>
<text x="506" y="153" text-anchor="middle" font-size="11" fill="#586779">类型 e→t</text>
<rect x="20" y="220" width="170" height="62" rx="8" fill="#f7f2ea" stroke="#9a6b2f"/>
<text x="105" y="239" text-anchor="middle">every</text>
<text x="105" y="255" text-anchor="middle" font-size="10">(S/(S∖NP))/N</text>
<text x="105" y="271" text-anchor="middle" font-size="10">λP.λQ.∀x(P(x)→Q(x))</text>
<rect x="226" y="220" width="150" height="62" rx="8" fill="#f7f2ea" stroke="#9a6b2f"/>
<text x="301" y="242" text-anchor="middle">cat : N : λx.cat(x)</text>
<text x="301" y="262" text-anchor="middle" font-size="11" fill="#586779">类型 e→t</text>
</g>
</svg>
<figcaption>

图 1：Every cat sleeps 的句法—语义组合。every 与 cat 先通过前向应用得到广义量词，再与 sleeps 通过前向应用得到 S；每一步语义对应一次 λ-演算的 β-归约。

</figcaption>
</figure>

直觉的边界必须说明：**函数应用/组合语义是一种理想化的意义理论，不等于心理加工过程或全部语用推理**。它假设组合性（整体意义由部分意义与组合方式决定），但自然语言还有预设、会话含义、指代消解、动态语境更新与言语行为；形式语义模型可以按需扩展（赋值函数、可能世界、话语指称、事件变量），但任何具体模型都只在所设假设内有效。CCG 的语义透明性依赖丰富词典与组合规则约束；模型论语义的“真”是相对于给定模型与解释的，不是绝对真理。

## 严格定义、符号与假设

### 类型与 λ-演算

**定义（简单类型与项）。** 设基本类型集合含 $e$（实体）与 $t$（真值）。类型递归定义为

$$
\sigma ::= e \mid t \mid (\sigma\to\tau).
$$

简单类型 λ-项由语法生成：

$$
M ::= x^\sigma \mid c^\sigma \mid (MN) \mid (\lambda x^\sigma.M),
$$

其中 $x^\sigma$ 是类型 $\sigma$ 的变量，$c^\sigma$ 是常量，$MN$ 表示应用，$\lambda x^\sigma.M$ 表示抽象。通常用 $\to$ 右结合，$MN$ 左结合。类型规则为

$$
\frac{\Gamma,x:\sigma\vdash M:\tau}{\Gamma\vdash \lambda x^\sigma.M:\sigma\to\tau}\quad(\to\text{I}),\qquad
\frac{\Gamma\vdash M:\sigma\to\tau\quad\Gamma\vdash N:\sigma}{\Gamma\vdash MN:\tau}\quad(\to\text{E}).
$$

常量表通常按语义类型声明：专有名词 $j:e$，不及物动词 $sleep:e\to t$，及物动词 $love:e\to(e\to t)$，量词 $every:(e\to t)\to((e\to t)\to t)$，否定 $\neg:t\to t$，等等。

**定义（自由变量、替换、$\alpha/\beta/\eta$）。** $FV(M)$ 为自由变量集；捕获避免的替换 $M[x:=N]$ 在替换前若有必要先对绑定变量做 $\alpha$-重命名，避免 $N$ 中的自由变量被 $\lambda$ 捕获。$\alpha$-等价表示仅改名绑定变量；$\beta$-归约规则为

$$
(\lambda x.M)N\ \to_\beta\ M[x:=N],
$$

以及 $\eta$-归约 $(\lambda x.Mx)\to_\eta M$（当 $x\notin FV(M)$）。若项不含可归约式，称处于 $\beta$-正规形。Church–Rosser 定理说明（未类型化与类型化）β-归约合流：若 $M\to^*N_1$ 且 $M\to^*N_2$，则存在 $L$ 使 $N_1\to^*L$ 且 $N_2\to^*L$，因此正规形若存在则在 $\alpha$-等价意义下唯一。未类型化 λ-演算不保证所有项都有正规形：$\Omega=(\lambda x.xx)(\lambda x.xx)$ 有 $\Omega\to_\beta\Omega\to_\beta\cdots$；不动点组合子 $Y=\lambda f.(\lambda x.f(xx))(\lambda x.f(xx))$ 也无法在简单类型演算中得到类型（不含递归类型时）。**简单类型 λ-演算是强规范化的**：每个项的所有 β-归约序列都有限并终止于正规形；代价是它不能表达一般递归（不是图灵完备的），需要递归类型或额外算子才可表达一般计算。这个区分是理解“λ-演算作为语义组合工具”而非“自然语言解析器”的关键：语义项只用于组合词义，不承担程序语言的全部计算。

### 模型论语义与组合性

**定义（模型、赋值与指称）。** 给定带基本类型 $e,t$ 的语法，模型 $\mathcal M=\langle D_e,D_t,I\rangle$，其中 $D_e$ 是非空个体域，$D_t=\{0,1\}$（真、假），$I$ 把每个常量映射到相应类型的外延：$I(e\text{-型常量})\in D_e$，$I(e\to t)\subseteq D_e$ 的可识别为特征函数，$I(t)\in\{0,1\}$，高阶类型按函数空间递归解释。赋值函数 $g$ 给每个类型变量分配一个该类型的值。指称 $\llbracket\cdot\rrbracket^{\mathcal M,g}$ 递归定义：

$$
\llbracket x\rrbracket^g=g(x),\quad
\llbracket c\rrbracket^g=I(c),\quad
\llbracket MN\rrbracket^g=\llbracket M\rrbracket^g(\llbracket N\rrbracket^g),
$$

$$
\llbracket \lambda x^\sigma.M\rrbracket^g
=\text{函数 } d\in D_\sigma\mapsto \llbracket M\rrbracket^{g[x\mapsto d]}.
$$

句子 $S:t$ 在 $\mathcal M$ 与 $g$ 下**为真**当且仅当 $\llbracket S\rrbracket^{\mathcal M,g}=1$。若句子的自由变量已绑定或无自由变量（句子），真值通常不依赖 $g$。**蕴含**定义为：$\phi\models\psi$ 当且仅当对每个模型 $\mathcal M$ 与每个赋值 $g$，若 $\llbracket\phi\rrbracket^{\mathcal M,g}=1$ 则 $\llbracket\psi\rrbracket^{\mathcal M,g}=1$。自然语言的预设、会话含义与语境依赖通常不能仅用这一静态蕴含定义覆盖，需要额外语义层或语用层。

**原则（组合性/规则对规则）。** 设语法代数以句法规则为操作构造复杂表达式，语义代数以相应类型的函数/函数应用/抽象为操作；若对每条句法规则 $R$ 都指定语义操作 $R^*$，并且对复合表达式 $R(E_1,\dots,E_k)$ 定义

$$
\llbracket R(E_1,\dots,E_k)\rrbracket^g=R^*\bigl(\llbracket E_1\rrbracket^g,\dots,\llbracket E_k\rrbracket^g\bigr),
$$

则按句法树结构归纳，每个表达式的指称仅由其直接成分的指称与组合规则决定。这就是蒙塔古的**规则对规则假设**（rule-to-rule hypothesis）：句法组合与语义组合同构，语义由语法树递归计算；Heim & Kratzer 的树语义（functional application、predicate modification 等）也是同一原则的不同实现。注意这里“组合性”不等于“每个句子只有一种组合方式”：歧义句法树、量词提升、类型提升会产生不同语义操作序列，从而产生不同读法；组合性要求的是**给定句法与组合规则后意义可递归确定**，不是“一个表层串只有唯一意义”。

### CCG 的范畴、组合规则与语义接口

**定义（CCG 范畴）。** 原子范畴集合通常包含 $S,NP,N,PP$ 等；复杂范畴由斜杠递归构造：$X/Y$ 表示需要在其右侧找到一个 $Y$ 才能成为 $X$ 的表达式；$X\setminus Y$ 表示需要在其左侧找到一个 $Y$。每个范畴对应一个语义类型：$NP:e$（专有名词/个体），$N:e\to t$，$S:t$，及物动词 $(S\setminus NP)/NP:e\to(e\to t)$；广义量词 $S/(S\setminus NP):(e\to t)\to t$。词典为每个词项给出有限多个“范畴—语义项”对。

**组合规则与语义操作。** 下表列出核心规则（$f,g$ 为语义项，$x,z$ 为新变量）：

| 规则 | 句法形式 | 语义操作 |
| --- | --- | --- |
| 前向应用 $>$ | $X/Y:f,\ Y:g\Rightarrow X:f(g)$ | 函数应用 |
| 后向应用 $<$ | $Y:g,\ X\setminus Y:f\Rightarrow X:f(g)$ | 函数应用 |
| 前向组合 $>B$ | $X/Y:f,\ Y/Z:g\Rightarrow X/Z:\lambda z.f(g(z))$ | 函数复合 |
| 后向组合 $<B$ | $Y\setminus Z:g,\ X\setminus Y:f\Rightarrow X\setminus Z:\lambda z.f(g(z))$ | 函数复合 |
| 前向类型提升 $>T$ | $X:x\Rightarrow T/(T\setminus X):\lambda f.f(x)$ | 把个体变为“作用于谓词的性质” |
| 后向类型提升 $<T$ | $X:x\Rightarrow T\setminus(T/X):\lambda f.f(x)$ | 对称方向 |

其中 $T$ 为范畴变量（常取 $S$ 等）；实际 CCG 会限制组合规则的阶数与方向，以保持可解析性并控制过度生成。**句法—语义接口**指的是每条组合规则同时规定句法范畴结果与语义操作：推导树既是范畴归约证明，也是 λ-项构造过程；因此在 CCG 中语法关系（主语/宾语、修饰）与语义项是“同一推导的两面”，而不是事后贴标签。CCG 的推导可能有**虚假歧义**（spurious ambiguity）：同一串、同一范畴与同一语义项存在多条组合路径；这会增加解析搜索空间，但不会改变语义结果（除非组合顺序真的导致不同辖域/不同 λ-项）。这也是 CCG 需要词项范畴设计、组合子限制与高效图表解析的原因。

## 推导：类型推导、β-归约、类型提升与量词辖域

### 1 “Every cat sleeps”的类型推导与 β-归约

取词典：

$$
\begin{aligned}
\text{every}&:(S/(S\setminus NP))/N &&:\ \lambda P.\lambda Q.\forall x(P(x)\to Q(x)),\\
\text{cat}&:N &&:\ \lambda y.cat(y),\\
\text{sleeps}&:S\setminus NP &&:\ \lambda z.sleep(z).
\end{aligned}
$$

对应的语义类型分别为 $(e\to t)\to((e\to t)\to t)$、$e\to t$、$e\to t$。**前向应用**把 every 作用于 cat：

$$
\begin{aligned}
&\bigl(\lambda P.\lambda Q.\forall x(P(x)\to Q(x))\bigr)(\lambda y.cat(y))\\
&\quad\to_\beta \lambda Q.\forall x\bigl((\lambda y.cat(y))(x)\to Q(x)\bigr)
&&\text{替换 }P:=\lambda y.cat(y),\\
&\quad\to_\beta \lambda Q.\forall x\bigl(cat(x)\to Q(x)\bigr)
&&\text{内层 β-归约}.
\end{aligned}
$$

得到范畴 $S/(S\setminus NP)$、类型 $(e\to t)\to t$ 的广义量词“every cat”。再与 sleeps 前向应用：

$$
\begin{aligned}
&\bigl(\lambda Q.\forall x(cat(x)\to Q(x))\bigr)(\lambda z.sleep(z))\\
&\quad\to_\beta \forall x\bigl(cat(x)\to (\lambda z.sleep(z))(x)\bigr)
\to_\beta \forall x(cat(x)\to sleep(x)).
\end{aligned}
$$

最后一步的类型是 $t$，即一个真值条件；该结果与图 1 一致。类型检查可以从左到右做：若把 $cat$ 直接作用到 $sleep$ 上会因 $cat$ 的类型 $e\to t$ 需要参数 $e$ 而 $sleep$ 是 $e\to t$ 而类型不匹配，组合失败；这说明**类型系统提前排除了大量无意义组合**，也为语义解析中的合法逻辑式生成提供约束。

**捕获避免替换的例子。** 考虑 $(\lambda x.\lambda y.love(x,y))(mary)$。若机械地把 $x$ 替换为 $mary$ 而不注意绑定变量，结果 $\lambda y.love(mary,y)$ 是合法的（$y$ 未被 $\lambda x$ 绑定）；但若项为 $(\lambda x.\lambda y.love(x,y))(y)$，直接把 $y$ 代入会得到 $\lambda y.love(y,y)$，原本自由的外层 $y$ 被内层 $\lambda y$ 错误捕获。正确做法先 $\alpha$-重命名内层绑定变量：$\lambda y'.love(x,y')$，再替换得 $\lambda y'.love(y,y')$。语义组合中自由变量少见（大多使用闭项），但涉及代词、变量绑定或形式语义的赋值函数时，捕获避免是正确性的前提。

### 2 量词辖域：表层读法与逆序读法

考虑句子“Every student reads a book”。

- $every:\lambda P.\lambda Q.\forall x(P(x)\to Q(x))$；
- $a:\lambda P.\lambda Q.\exists y(P(y)\land Q(y))$（存在量词，义为“至少一个”）；
- $reads:\lambda y.\lambda x.read(x,y)$（先宾语后主语，柯里化）。

**表层辖域（surface scope）：** 把“a book”作为 VP 内部的存在量词，先形成一个以主语为自由变量的性质，再由“every student”量化主语：

$$
\lambda x.\bigl(\lambda P.\lambda Q.\exists y(P(y)\land Q(y))\bigr)(\lambda y.book(y))(\lambda y'.read(x,y'))
\to \lambda x.\exists y(book(y)\land read(x,y)),
$$

再作用于主语量词：

$$
\bigl(\lambda P.\lambda Q.\forall x(P(x)\to Q(x))\bigr)(\lambda x.student(x))
\bigl(\lambda x.\exists y(book(y)\land read(x,y))\bigr)
\to \forall x\bigl(student(x)\to \exists y(book(y)\land read(x,y))\bigr).
$$

**逆序辖域（inverse scope）：** 让宾语量词“a book”取宽域，在主句量词之外量化：

$$
\exists y\bigl(book(y)\land \forall x(student(x)\to read(x,y))\bigr).
$$

两种逻辑式都类型正确，但在同一模型下真值可以不同。它们可以通过不同的句法—语义机制产生：

- **蒙塔古/生成语法路径**：量词短语在表层位置被类型提升或提升（quantifier raising, QR）到更高节点，形成隐性移位；线性表面顺序仍对应表层辖域，而 QR 产生逆序辖域。Heim & Kratzer 用 QR 与变量赋值解释辖域、约束与指代。
- **CCG 路径**：通过类型提升 $>T$ 把“a book”提升为广义量词；动词/句子层面的前向或后向组合让量词选择不同作用域。不同推导对应不同 λ-项与逻辑式；组合顺序的变化正是辖域灵活性的来源。注意 CCG 也会产生语义相同的虚假歧义，但不同辖域读法在逻辑式上是不同的。

**范式性差异。** 辖域不是任意自由的：自然语言受孤岛约束、量词类型、主题/焦点、语序与语境影响；具体哪些读法可及取决于语言与句子，通常由句法—语义界面与语用共同限制，不能由“类型正确”单独决定。形式语义给出可能的逻辑式与真值条件空间，但哪些读法被语法允许、如何消解歧义需要句法/语用理论或经验证据。

### 3 模型论求值与组合性的归纳证明

**组合性命题（简化形式）。** 若对每条句法组合规则定义相应语义操作，并且词典给每个词项一个指称，则对任意句法树 $T$，其指称可由叶子指称按树结构唯一递归计算；若两棵树产生相同句法结构（相同规则与相同叶序），其指称相同。

*证明.* 对树的结构归纳。叶子的指称由词典指定。设根使用规则 $R$，子节点为 $T_1,\dots,T_k$；由归纳假设每个子树的指称已确定；根指称按 $R^*$ 作用于子指称，故唯一。$\square$ 这个命题看起来平淡，但它给出两个重要推论：**句法歧义可能传递为语义歧义**（若不同句法树对应不同语义操作，且模型使结果不同）；**表层同形、不同树可能导致不同辖域读法**。同时，若某些句法规则没有对应语义规则（或词项缺少语义项），组合会失败——这正是 CCG 词典设计与类型检查约束起作用的地方。

**模型求值。** 取个体域 $D_e=\{a,b\}$，$I(cat)=\{a,b\}$，$I(sleep)=\{a\}$。则 $\forall x(cat(x)\to sleep(x))$ 在 $x=b$ 时前提真而后件假，故句子为假；若把 $I(sleep)$ 改为 $\{a,b\}$，则句子为真。量化陈述可等价写成集合包含 $I(cat)\subseteq I(sleep)$（在一元谓词情形下）；存在陈述“Some cat sleeps”对应 $I(cat)\cap I(sleep)\ne\varnothing$。在标准一阶逻辑中，全称并不蕴含存在：若 $I(cat)=\varnothing$，则“Every cat sleeps”为真（空真），而“Some cat sleeps”为假；自然语言中“Every cat sleeps”是否预设猫存在属于预设/语用讨论，不能直接从形式真值定义推出。这提醒我们在语义评测中区分**形式蕴含**与**自然语言预设/会话含义**。

### 4 CCG 类型提升与“John sleeps”

取词典 $john:NP:j$，$sleeps:S\setminus NP:\lambda x.sleep(x)$。直接后向应用：

$$
john:NP:j,\quad sleeps:S\setminus NP:\lambda x.sleep(x)
\Rightarrow S:sleep(j).
$$

类型提升把 $john$ 变成 $S/(S\setminus NP):\lambda f.f(j)$（取 $T=S$），再前向应用：

$$
\lambda f.f(j)\quad\text{作用于}\quad \lambda x.sleep(x)
\Rightarrow (\lambda x.sleep(x))(j)\to_\beta sleep(j).
$$

直接应用与“提升后应用”得到相同语义，但提升后的 $john$ 可以参与并列、量词协调与组合（例如与另一个广义量词并列或作为“every student”式成分的一部分）。这也是 CCG 用统一的范畴/组合子处理主语、宾语与量词的基础：**类型提升让个体可以站在需要广义量词的位置**，函数组合让远距离依赖与辖域在组合过程中展开。

### 5 事件语义与进行体

传统谓词把“John built a house”视为原子谓词 $build(j,h)$，难以自然表示“在星期二建”“用锤子建”“慢慢建”的时间/工具/方式修饰，也难以区分“正在建”与“建成了”。事件语义（Davidsonian 传统）引入事件变量 $e$ 作为个体，句子断言存在一个事件，并把参与者作为关系：

$$
\exists e\bigl[build(e)\land agent(e,john)\land theme(e,house)\bigr].
$$

“用锤子建”增加 $instrument(e,hammer)$，“昨天”增加 $time(e,yesterday)$ 或通过时态指称到具体时间；“John built and Mary painted”变成两个事件的存在；“John built a house with a hammer”蕴含“John built a house”对应于存在量词丢弃一个合取项。Neo-Davidsonian 形式把主谓词也分离为主题角色谓词，用角色名称（agent、patient、theme、instrument、location）连接事件与个体，使不同动词的参与者框架可统一比较：

$$
\exists e\bigl[build(e)\land agent(e,john)\land theme(e,house)\land instrument(e,hammer)\bigr].
$$

**体（aspect）与进行体。** 按动词的时间结构常区分四类：状态（know）、活动（run）、完成/达成终点（build a house、reach the top，后者常为瞬时达成）。进行体“正在做”并不统一蕴含完成：

- 活动：“John was running”通常蕴含“John ran”（进行中的活动在参考时间已发生了一部分，去除进行体仍为真）；
- 完成类：“John was building a house”**不**蕴含“John built a house”——他可能被打断、尚未封顶；“正在建”描述的是过程事件在进行中，不保证终点事件实现。这就是**进行体悖论**（imperfective paradox）：进行体把一个有终点的完成类事件指向其过程，却不保证终点的实现。

形式语义中对进行体的处理有不同的理论方案（如在参考时间存在一个正在进行的、其自然终点尚未实现的过程事件；或对过程与 culmination 分开建模），彼此在事件同一性、模态/倾向性与终点结构上有争议；但“完成类进行体不蕴含完成、活动类进行体通常蕴含活动”是常见的语义对比，不能用一个简单的“进行体 = 未完成”规则一概而论。与现在完成/过去完成、进行体的区别还牵涉时态与参照时间。本单元的语义框架为这些区分提供事件变量、角色与终点结构的表达，但不假定某一种具体分析为唯一正确。

## 算法、机制与复杂度：从组合语义到语义解析

形式语义理论本身是声明式定义，但落到 NLP 系统有三种常见计算形态：**基于语法的组合解析**、**类型驱动/约束的语义构造**、**端到端语义解析**。它们共享“把表层串映射到逻辑式或可执行意义表示”的目标，但表示、监督与搜索方式不同。

```text
流程 组合语义解析（CCG/Montague 风格）:
  输入: 句子词序列 w, 词典 Lex（词项→范畴+语义项）, 有限组合规则集 R
  输出: 合法的逻辑式集合 {φ}（可带概率/权重）
  1. 用 CCG 图表解析器（CKY 风格/超标注+束）为前缀构造派生树:
       每个节点携带 (范畴, 语义 λ-项, 权重)
  2. 对每条组合规则同时归约范畴与语义项（β-归约）
  3. 过滤类型不合法/语义项不可解析的推导；对歧义保留多个 φ
  4. 若需消歧: 用词频/语言模型/上下文重排序，或交给下游任务在模型中求值
复杂度: 取决于词典规模、组合规则与搜索策略；固定规则集/受控文法下为多项式，
        实际由词典歧义、组合子限制与束搜索主导；语义项化简与去重可减少虚假歧义。
```

```text
流程 神经语义解析与组合泛化评估:
  输入: 训练对 (句子, 意义表示/执行结果) 或弱监督 (句子, 数据库/环境)
  输出: 预测意义表示 φ 或执行结果
  1. 编码句子（seq2seq/encoder-decoder 或受约束解码），生成逻辑式/查询/程序
  2. 约束: 语法合法性（目标语言 CFG）、类型检查、可执行性/数据库模式
  3. 评估: 逻辑式精确匹配 / 指称执行准确率 / 人工判断；按组合分割测试
  4. 诊断: 新词汇、新组合、更长嵌套、同义改写下的失败类型与捷径
复杂度: 训练/推理由模型决定；精确匹配与执行验证 O(|φ|) 或 O(执行代价)；
        受约束解码把搜索限制在合法表示空间，但可能漏掉需要复杂程序的解。
```

**复杂度与计算要点。** ① CCG/类型化组合解析的搜索空间受词典范畴歧义与组合子数量影响；在固定组合规则集与受控文法下解析可保持在多项式复杂度内，但具体阶数依赖规则限制与文法形式化，实际系统常用超标注器先预测每个词的少量候选范畴，再用束搜索/图表解析，以控制组合爆炸；语义项的 β-归约需要规范化与 α-去重，避免虚假歧义导致项膨胀。② 模型论求值对给定有限模型与闭项是结构递归，代价与公式/项的大小线性相关；固定公式时对一阶量词公式在有限域上求值可在多项式（域大小）时间内完成；把公式长度也计入输入的一般一阶模型检测是 PSPACE 完全的，而一般定理证明/可满足性则不可判定；本单元的有限模型求值只是语义验证，不是通用定理证明。③ 语义解析的精确匹配可能过于严格（同义逻辑式形式不同），执行准确率更贴近指称语义但依赖执行环境/数据库；弱监督（由执行结果反推程序）存在虚假程序与歧义，需搜索/正则化。组合泛化评估需要控制训练/测试的词汇重叠与结构重叠，否则高分可能只反映记忆或模板匹配。

**与相邻方法的边界。** 基于 CCG/Montague 的组合解析把语义构造绑定到句法推导，可解释、类型安全、能系统处理辖域与组合，但依赖词典覆盖与规则设计；端到端神经语义解析（编码器—解码器、序列生成、受约束解码）覆盖开放域、可利用分布统计，但组合泛化、可验证性与歧义处理较弱，常需类型检查/执行约束/检索记忆等混合方案。序列到序列的架构细节（编码器-解码器瓶颈、注意力）见 [编码器-解码器与定长上下文瓶颈](unit:fnd.nlp.seq2seq.encoder-decoder) 与 [加性/乘性注意力与软对齐](unit:fnd.nlp.seq2seq.attention-alignment)，本单元只讨论语义表示与组合约束。分布语义与词向量在 [词表示与分布语义](topic:fnd.nlp.words) 中处理，不能与真值条件语义混为一谈。

## 手算示例：类型、模型求值、辖域与进行体

### 示例 1：类型检查与 β-归约

使用上面的词典，逐步归约“Every cat sleeps”：

1. 类型：$every:(e\to t)\to((e\to t)\to t)$，$cat:e\to t$，$sleeps:e\to t$。
2. $every(cat)$ 类型检查：$(e\to t)\to((e\to t)\to t)$ 需要参数 $e\to t$，$cat$ 恰为 $e\to t$，结果类型 $(e\to t)\to t$。
3. 归约：
   $(\lambda P.\lambda Q.\forall x(P(x)\to Q(x)))(\lambda y.cat(y))
   \to_\beta \lambda Q.\forall x((\lambda y.cat(y))(x)\to Q(x))
   \to_\beta \lambda Q.\forall x(cat(x)\to Q(x))$。
4. 作用于 $sleeps$：
   $(\lambda Q.\forall x(cat(x)\to Q(x)))(\lambda z.sleep(z))
   \to_\beta \forall x(cat(x)\to(\lambda z.sleep(z))(x))
   \to_\beta \forall x(cat(x)\to sleep(x))$。
5. 结果类型 $t$，在任一模型中的真值由 $I(cat)\subseteq I(sleep)$ 决定（一元谓词情形）。若把“every”误写成 $\lambda P.\lambda Q.\exists x(P(x)\land Q(x))$，类型仍合法但真值条件变成“存在一只猫在睡觉”，说明语义错误不一定被类型检查捕获；类型只能排除部分非法组合，不能保证词义正确。

### 示例 2：模型求值与蕴含

取 $D=\{a,b,c\}$，$I(cat)=\{a,b\}$，$I(sleep)=\{a\}$。则 $\forall x(cat(x)\to sleep(x))$ 为假，因为 $b\in I(cat)$ 但 $b\notin I(sleep)$；若 $I(sleep)=\{a,b,c\}$ 则为真。再取 $I(sleep)=\{a,b\}$，则“Every cat sleeps”为真；“Some cat sleeps”也为真，因为 $I(cat)\cap I(sleep)=\{a,b\}\ne\varnothing$。若 $I(cat)=\varnothing$，则前者空真、后者为假，说明在标准一阶语义中存在性不由全称蕴含；自然语言是否接受“Every cat sleeps”而不承诺猫存在，需要预设/语用理论解释，不能把“every→some”当作形式逻辑定理。

### 示例 3：辖域两个读法的模型区分

令个体域 $D=\{s_1,s_2,b_1,b_2\}$，$I(student)=\{s_1,s_2\}$，$I(book)=\{b_1,b_2\}$，$I(read)=\{(s_1,b_1),(s_2,b_2)\}$（只有这两对为真）。则：

- 表层读法 $\forall x(student(x)\to\exists y(book(y)\land read(x,y)))$：对 $s_1$ 有 $b_1$ 满足，对 $s_2$ 有 $b_2$ 满足，故为真；
- 逆序读法 $\exists y(book(y)\land\forall x(student(x)\to read(x,y)))$：检查 $b_1$：$s_2$ 不读 $b_1$；检查 $b_2$：$s_1$ 不读 $b_2$；没有一本书被所有学生读，故为假。

若把 $read$ 改为 $\{(s_1,b_1),(s_2,b_1)\}$，则两种读法都真（都可由 $b_1$ 见证）。这个例子说明**语义歧义不是句法歧义的自动结果，而是需在模型中检查不同逻辑式是否真值不同**；同时也说明为什么语义解析评估不能只看“是否生成某个合法逻辑式”，还要看所指模型/环境下的指称正确性。

### 示例 4：CCG 推导“John sleeps”及类型提升

直接后向应用：

$$
\frac{\text{John}:NP:j\qquad \text{sleeps}:S\setminus NP:\lambda x.sleep(x)}
{S:sleep(j)}\ (<)
$$

类型提升后前向应用：

$$
\frac{\displaystyle\frac{\text{John}:NP:j}{S/(S\setminus NP):\lambda f.f(j)}\ (>T)\qquad \text{sleeps}:S\setminus NP:\lambda x.sleep(x)}
{S:(\lambda f.f(j))(\lambda x.sleep(x))\to_\beta sleep(j)}\ (>)
$$

提升后的语义项与直接应用结果 β-等价；区别在于提升后的范畴 $S/(S\setminus NP)$ 可以像广义量词一样参与组合。这也解释了 CCG 处理量词与并列时为什么需要类型提升与函数组合：它们不是额外语义假设，而是把名词短语放到“等待一个谓词”的位置上，使量词和并列等组合在单一类型系统中统一。

### 示例 5：事件语义与进行体非蕴含

设事件域包含事件 $e_1$（John 建房的过程事件，参考时间为周二下午，尚未完成）与 $e_2$（John 建成房子的完成事件）。则 $e_1$ 满足描述“John was building a house”的过程条件（如 $\exists e[building(e)\land agent(e,john)\land theme(e,a\_house)\land during(e,tuesday)]$），但不满足完成条件“John built a house”（需要存在一个 culminate 的 build 事件且房子建成）。因此前者不蕴含后者。相反，“John was running”中的活动没有必须实现的终点，过程事件的一部分已发生即可支持“John ran”的过去式断言。注意自然语言判断也受语境影响（例如“他正在盖房子，但后来放弃了”与“他正在盖，而且盖完了”的对比），形式语义需要时体/事件结构进一步细化；不能用一个简单的“进行体 = 未完成”规则覆盖全部动词与语境。LLM 若把目标导向的进行体事件一律判为已完成，就是在事件组合与体语义上系统性出错（见前沿的 ImperfectiveNLI 诊断）。

## 对比、变体与权衡

先看类型与语义角色的对应，这是读任何形式语义公式的“字典”：

| 表达式类型 | 语义对象 | 典型词项/例子 | λ-项示例 |
| --- | --- | --- | --- |
| $e$ | 个体 | John、a cat 中的个体参数 | $j$、$x$ |
| $t$ | 真值 | 句子、命题 | $sleep(j)$、$\forall x(cat(x)\to sleep(x))$ |
| $e\to t$ | 性质/一元谓词 | cat、sleeps | $\lambda x.cat(x)$ |
| $e\to(e\to t)$ | 二元关系（柯里化） | reads、loves | $\lambda y.\lambda x.read(x,y)$ |
| $(e\to t)\to t$ | 广义量词 | every cat、a book | $\lambda Q.\forall x(cat(x)\to Q(x))$ |
| $(e\to t)\to((e\to t)\to t)$ | 限定词 | every、a、no | $\lambda P.\lambda Q.\forall x(P(x)\to Q(x))$ |

再对比几种语义/组合框架在“意义表示、组合机制、辖域、事件与可计算性”上的取舍：

| 框架 | 意义表示 | 组合机制 | 量词辖域 | 事件/体 | 长处 | 局限/边界 |
| --- | --- | --- | --- | --- | --- | --- |
| 蒙塔古规则对规则语义 | 模型论外延/内涵（可能世界） | 句法规则逐条对应语义操作；函数应用/λ | 类型提升/量化规则/QR 类机制 | 可扩展事件变量（后来发展） | 严格组合性、真值条件清晰 | 词典/类型复杂；语境/语用需扩展；英语中心片段 |
| 生成语法语义（Heim & Kratzer 式） | 模型论外延/可能世界，变量赋值、预设 | 树结构规则（函数应用、谓词修饰等）+ 隐性移位 QR | QR 与变量约束、孤岛限制 | 可加入时体/事件分析 | 与句法移位/约束接口自然；处理代词、预设 | 隐性移位与约束的理论争议；实现/学习依赖句法 |
| CCG | 类型化 λ-项（可接模型论解释） | 词典范畴 + 应用/组合/类型提升，同构构造语义 | 类型提升与组合顺序产生不同辖域；虚假歧义 | 可给事件语义词典项 | 句法—语义接口透明、可学习/可解析、跨语言词序灵活 | 词典覆盖与范畴设计；虚假歧义与解析搜索；规则限制 |
| 事件语义/Neo-Davidsonian | 带事件个体的逻辑式 | 存在量化 + 角色谓词 + 合取修饰 | 对事件/参与者量化，与量词辖域交互 | 自然表示时间、工具、方式、体与终点 | 解释修饰、蕴含、时体悖论 | 事件同一性/进行体语义有争议；组合框架仍需指定 |
| 分布语义/神经语言模型 | 向量/概率/隐表示 | 学习到的表示与注意力/序列组合（非规则化） | 隐式、难解释 | 从数据中学习时体模式 | 覆盖广、鲁棒、可扩展 | 无显式真值条件/类型约束；组合泛化与可验证性弱 |
| 语义解析系统 | 逻辑式/查询/可执行程序 | 语法驱动或 seq2seq/受约束解码 | 取决于目标逻辑语言与解码 | 可编码事件/时体查询 | 可执行、可评估、下游可用 | 监督/弱监督难；歧义与虚假程序；组合泛化挑战 |

**为什么选择 A 而不是 B。** 若目标是精确、可验证、可解释的语义组合与逻辑推理，选择类型化 λ-演算/CCG/规则对规则语义，并把量词、事件与体作为明确的语义操作；若目标是开放域、从大规模语料中获取语义相似性/上下文推理，选择分布/神经方法作为表示层，但不要把其相似度分数直接当作真值条件语义，必要时用组合约束、执行验证或形式诊断补足。若目标是数据库/API 的自然语言接口，选择语义解析并明确表示语言、监督形式与评估口径（指称执行 vs 逻辑式匹配）；若只做蕴含/一致性判断，则需要区分形式逻辑蕴含、预设与语用含义，不能用一个 NLI 标签替代语义分析。CCG 与 Montague/QR 也不是互斥：前者是句法—语义组合的范畴化实现，后者提供模型论与移位/约束的语义解释；选择取决于是否需要与生成句法、跨语言词序或可解析性假设对齐。

## 误区、反例与局限

1. **“λ-演算的 β-归约总是会终止。”** 未类型化 λ-演算中 $\Omega=(\lambda x.xx)(\lambda x.xx)$ 每一步都回到自身，永不终止；不动点组合子也允许一般递归。简单类型 λ-演算强规范化，但不是图灵完备的；要表达一般计算需要递归类型/额外算子。语义组合使用的是受限类型化片段，不能把“语义项可计算”误解为“任意 λ-项都可安全求值”。
2. **“Montague 语义把自然语言意义完全形式化，所以不需要语用/语境。”** 规则对规则语义处理的是真值条件与组合结构；指示词、代词、预设、会话含义、言语行为、隐喻与语境依赖需要赋值函数、动态语义、语用理论或话语模型扩展。同一句子在不同语境下真值不同，模型论模型必须把语境变量显式化；“形式化”不等于“穷尽自然语言意义”。
3. **“CCG 的语义只是句法树最后贴上的一个标签；不同推导都一样。”** CCG 每条组合规则同时规定语义操作，不同推导顺序/类型提升/组合可产生不同辖域逻辑式（如示例 3 的两个读法）；另一方面，大量虚假歧义确实产生相同语义项，这是解析效率问题而非语义等价问题。把 CCG 当成“CFG + 事后语义标注”会遗漏其词项范畴与组合子设计带来的句法—语义耦合与跨语言词序处理能力。
4. **“Every cat sleeps 逻辑上蕴含 Some cat sleeps。”** 在标准一阶模型中，若 $I(cat)=\varnothing$，全称为真而存在为假；自然语言中“every”的预设/存在性蕴含（existential import）是一个有争议的语用/预设问题，不同逻辑传统与语境可能不同。把全称与存在的关系当作逻辑定理会在空类/否定语境/量化域受限时出错；语义评测要明确逻辑语言与预设假设。
5. **“进行体总蕴含完成，或总不蕴含任何事件。”** 进行体与动词体类交互：活动类“was running”通常蕴含“ran”，完成类“was building a house”不蕴含“built a house”（imperfective paradox）；达成类、状态类行为又不同；语境、终点结构、时态与参照时间都会影响判断。把“进行体 = 未完成”当统一规则也会错（活动类并不需要未完成终点）。语义分析应区分词汇体（events/processes/states）与语法体（progressive/perfective）。
6. **“词向量/LLM 能预测下一个词或判断句子相似，就等于有真值条件语义。”** 分布语义衡量上下文相似性，神经语言模型建模 $P(w_t\mid w_{<t})$，它们没有显式的模型、赋值函数、量词约束与真值条件；可能学到大量语义规律，但不能自动保证组合泛化、蕴含传递、量词辖域或事件时体正确。LLM 在 ImperfectiveNLI 等事件语义诊断中出现系统性偏置，正是“表面流畅 ≠ 形式语义正确”的经验证据（[Ma & Miyao, 2026](source:imperfective-paradox-2026)）。反之，形式语义也不能替代分布表示来处理开放域鲁棒性；两者应互补。
7. **“语义解析在测试集上精确匹配高，就代表理解了组合语义。”** 随机划分的测试集可能与训练集共享模板/词汇/结构；模型可用表面线索/记忆通过，而在新词汇、新组合、更长嵌套、句法改写或不同数据库上失败。组合泛化需要明确控制训练/测试的词汇与结构重叠，报告执行准确率与表示精确匹配、错误类型与泛化分割；逻辑式合法、类型正确也不保证语义正确（如把 every 写成 ∃）。
8. **“类型检查能保证所有非法语义都被排除。”** 类型系统只保证组合在类型上合法；$\lambda P.\lambda Q.\exists x(P(x)\land Q(x))$ 与 $\lambda P.\lambda Q.\forall x(P(x)\to Q(x))$ 类型相同而意义不同；词义错误、逻辑连接词错误、量词/否定范围错误都可能是良类型的。类型是必要条件而非充分条件；语义正确性还需要模型求值、执行验证或人工判断。
9. **“事件语义只是给公式多加一个变量，没有可检验内容。”** 事件变量使修饰语成为事件谓词的合取、使“用锤子建”对“建”的蕴含可直接由存在量词与合取推出，并能区分活动与完成类的体行为；它对论元结构、时体、名词化与副词修饰给出统一形式。当然，事件同一性、进行体的精确语义与终点实现机制仍有理论争议，不能把某一种分析当作无争议定论。

## 前沿与开放问题

形式语义与神经语言模型的交汇是 2024 年后语义研究的前沿之一：模型能否真正表示组合语义、事件结构与逻辑推理，而不是依赖表面线索？需要如实说明来源覆盖：`sources.json` 中本单元直接可追溯的 2024 年后语义学论文是 2026 年 ACL 的 *The Imperfective Paradox in Large Language Models*；以下以其为核心，其他开放问题只作问题陈述，不编造未核验论文或数字。

- **进行体悖论与 LLM 事件语义（同行评议）**：Ma 与 Miyao 的 *The Imperfective Paradox in Large Language Models*（ACL 2026）用 ImperfectiveNLI 诊断大语言模型对事件组合语义（进行体悖论）的理解，报告了系统性的**目的论偏置**：模型倾向于把目标导向的进行体事件推断为已经完成（例如把“正在建房”判为蕴含“建了房”）（[Ma & Miyao, 2026](source:imperfective-paradox-2026)）。这项工作把传统事件/体语义的经典难题转化为可检验的自然语言推理诊断；其结论是同行评议论文在其数据与模型设定下的经验结果，跨语言、不同规模/训练数据与提示方式下的稳健性、以及与形式语义特征的因果关系仍是开放问题。它也提示语义评测不能只考察表面蕴含分类准确率，而要按体类、事件结构、目的性/终点类型分层分析，并区分模型是真正掌握事件组合还是利用“目标导向→完成”的启发式。
- **组合泛化与神经符号语义**：规则对规则语义与 CCG 类型组合提供显式组合骨架，但神经模型在未见词汇/结构组合上的泛化仍是核心难题；纯 seq2seq 语义解析可能在分布内高准确率、在组合分割上失败。潜在方向包括类型约束解码、语法/执行验证、程序搜索与可微逻辑、以形式语义检查器作为评测 oracle；但“哪种组合偏置最有效”“形式语义应在模型中显式到什么程度”“如何避免类型合法但语义错误的捷径”仍无定论。相关句法组合与解析背景见 [上下文无关文法、CKY 与 PCFG](unit:fnd.nlp.formal.cfg) 与 [句法分析、语义角色与共指](unit:fnd.nlp.tasks.parsing-coref)，序列生成与注意力结构见 [编码器-解码器与定长上下文瓶颈](unit:fnd.nlp.seq2seq.encoder-decoder)。
- **语义评测与形式语义的接口**：如何设计兼顾覆盖度、跨语言、可验证性与抗捷径的语义基准？如何把模型论语义（真值、蕴含、指称）与分布语义/神经表示的评估统一？如何处理预设、语用含义与上下文依赖，而非把它们压缩为二分类 NLI 标签？这些开放问题与 [语言学、多语言与语料](topic:fnd.nlp.linguistics) 中的语义/语料规范、[词表示与分布语义](topic:fnd.nlp.words) 中的表示评估互相交叉，本单元只在形式语义与事件/组合层面给出约束与诊断框架。

## 自测与面试追问

1. **类型与 β-归约题**：给定词典 $every:(e\to t)\to((e\to t)\to t):\lambda P.\lambda Q.\forall x(P(x)\to Q(x))$、$cat:e\to t:\lambda y.cat(y)$、$sleeps:e\to t:\lambda z.sleep(z)$，写出 $every(cat)$ 与 $every(cat)(sleeps)$ 的类型及 β-归约步骤，并说明若把 `cat` 直接作用于 `sleeps` 会怎样。  
   *要点*：$every(cat):(e\to t)\to t$，归约为 $\lambda Q.\forall x(cat(x)\to Q(x))$；再作用于 sleeps 得 $t$ 型 $\forall x(cat(x)\to sleep(x))$。$cat$ 类型 $e\to t$ 需要 $e$ 型参数，而 $sleeps$ 类型 $e\to t$，应用类型不匹配；类型检查直接拒绝。
2. **辖域与模型题**：写出“Every student reads a book”的表层与逆序逻辑式，构造一个有限模型使表层为真、逆序为假；解释 QR/类型提升在此的作用。  
   *要点*：表层 $\forall x(student(x)\to\exists y(book(y)\land read(x,y)))$；逆序 $\exists y(book(y)\land\forall x(student(x)\to read(x,y)))$。模型 $students=\{s_1,s_2\}$、$books=\{b_1,b_2\}$、$read=\{(s_1,b_1),(s_2,b_2)\}$：表层真、逆序假。QR 把量词短语隐性移位到不同高度；CCG 用类型提升与组合顺序产生不同 λ-项/辖域，二者都受句法/语用语境限制。
3. **模型论/预设题**：在 $D=\{a,b\}$、$I(cat)=\{a,b\}$、$I(sleep)=\{a\}$ 的模型中求值“Every cat sleeps”和“Some cat sleeps”；再令 $I(cat)=\varnothing$ 重新求值，并说明形式蕴含与自然语言存在预设的区别。  
   *要点*：第一种模型全称为假（$b$ 反例）、存在为真（$a$ 见证）；$I(cat)=\varnothing$ 时全称空真、存在假，所以标准一阶逻辑中 every 不蕴含 some；自然语言是否把“every cat”视为预设猫存在属于预设/语用分析，不能混同为形式真值结论。
4. **事件/体语义题**：用事件语义写出“John was building a house”与“John built a house”的直观条件，说明为什么前者不蕴含后者；再对比“John was running”与“John ran”。  
   *要点*：前者表达参考时间存在进行中的建房过程事件，不保证存在完成的建房事件（无 culmination）；后者断言存在完成/终结的建房事件，故前者不蕴含后者；活动类“running”没有必须实现的终点，进行中的活动部分已发生，通常支持“ran”。需要区分词汇体（活动/完成/达成/状态）与语法体（进行/完成），并注意语境与理论分析差异。
5. **CCG 机制题**：写出前向应用、前向组合与类型提升的语义操作；用它们推导“John sleeps”，并说明为什么类型提升能帮助处理量词/并列。  
   *要点*：$>$：$X/Y:f,Y:g\Rightarrow X:f(g)$；$>B$：$X/Y:f,Y/Z:g\Rightarrow X/Z:\lambda z.f(g(z))$；$>T$：$X:x\Rightarrow T/(T\setminus X):\lambda f.f(x)$。John:$NP:j$，sleeps:$S\setminus NP:\lambda x.sleep(x)$；直接后向应用得 $sleep(j)$；提升 John 为 $S/(S\setminus NP):\lambda f.f(j)$ 再前向应用也 β-归约到 $sleep(j)$。提升让个体处于需要广义量词/谓词参数的范畴位置，使并列、量化与组合在统一类型系统中进行。
6. **设计/评测题**：如何评估一个语义解析/语言模型是否真正具备组合泛化与事件语义能力？请从数据分割、表示约束与指标三方面给出方案。  
   *要点*：构造受控分割（新词、新组合、更长嵌套/不同句法改写、不同数据库/环境），避免训练测试模板泄漏；显式约束类型/语法/可执行性，比较逻辑式精确匹配与指称执行准确率；按事件体类/量词辖域/目的性分层诊断（如 ImperfectiveNLI 的目的论偏置），加入对抗/反事实例子；报告置信区间与错误分析，区分分布内拟合与系统性组合行为。

## 参考资料与覆盖检查

- Richard Montague, *Universal Grammar*（1970）：把自然语言句法与模型论语义规则对规则对应的奠基论文（[montague-1970](source:montague-1970)）。
- Irene Heim & Angelika Kratzer, *Semantics in Generative Grammar*（1998）：生成句法框架下的类型论、模型论语义、量词提升、变量赋值与预设的教材（[heim-kratzer-1998](source:heim-kratzer-1998)）。
- Mark Steedman, *The Syntactic Process*（2000）：组合范畴文法、组合规则、类型提升与句法—语义接口的专著（[steedman-2000](source:steedman-2000)）。
- Bolei Ma & Yusuke Miyao, *The Imperfective Paradox in Large Language Models*（ACL 2026，同行评议）：ImperfectiveNLI 诊断与 LLM 事件组合语义的目的论偏置（[imperfective-paradox-2026](source:imperfective-paradox-2026)）。

**覆盖检查。** 本单元对应知识要点：① λ-演算、类型与 β-归约——见定义、推导第 1 节、示例 1 与误区 1/2；② 蒙塔古语法、模型论语义与类型提升——见严格定义、推导第 1–4 节、示例 2–4 与对比表；③ 组合范畴文法（CCG）的句法—语义接口——见 CCG 定义、规则表、推导第 4 节、示例 4 与误区 3；④ 量词辖域、事件语义与语义解析——见量词辖域推导、事件语义与进行体、算法流程、示例 3/5、对比表与误区 4–6；⑤ 组合泛化、神经符号与语义评测前沿——见算法/复杂度段、误区 6–9、前沿与自测第 6 题，并明确前沿只使用已核验的来源 `imperfective-paradox-2026`。**归属边界**：λ-演算、类型论、模型论语义、CCG 语义、量词辖域/事件语义与语义解析的组合语义部分在本单元；形式文法层级与自动机在 [形式文法、乔姆斯基层级与文法等价](unit:fnd.nlp.formal.grammar) 与 [有限状态自动机、转导与形态分析](unit:fnd.nlp.formal.automata)，成分解析算法与 PCFG 在 [上下文无关文法、CKY 与 PCFG](unit:fnd.nlp.formal.cfg)，依存结构在 [依存句法、转移式与图式解析](unit:fnd.nlp.formal.dependency)；语言层级/歧义总览与语料规范分别在 [语言层级、歧义与分布证据](unit:fnd.nlp.linguistics.levels-ambiguity) 与 [语言学、多语言与语料](topic:fnd.nlp.linguistics)，分布语义与词向量在 [词表示与分布语义](topic:fnd.nlp.words)，序列生成架构在 [循环网络与 Seq2Seq](topic:fnd.nlp.seq2seq)，任务级句法/语义角色/共指指标在 [句法分析、语义角色与共指](unit:fnd.nlp.tasks.parsing-coref)。版本与复核日期见 frontmatter（2026-12-23）。

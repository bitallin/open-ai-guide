---
uid: core.token.eval.intrinsic
kind: unit
title: 内在指标：压缩率、bpb 与熵
description: "系统讲清 bytes/token、chars/token、fertility、bits-per-byte、词表覆盖率与 Rényi 熵的定义、推导、手算和失效边界，为分词器的受控评估建立可复现的度量基础。"
order: 1
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

分词器评估最先遇到的矛盾是：压缩效率与模型学习难度并不总是同向。设同一段 200 字节的文本被分词器 A 切成 100 个 token、被分词器 B 切成 80 个 token；只数 token 时 B 似乎更优。但如果 B 的 token 更大、更罕见，使模型在 B 上的每 token 平均负对数似然从 A 的 2.0 nats 升到 2.5 nats，那么两者的 bits-per-byte（bpb）可以完全相同；若再升到 2.6 nats，B 的 bpb 反而更高。这说明“切得更短”不等于“预测得更省”，需要一套把 token 数、原始字节数和预测概率放在同一口径下的指标。

本单元讨论的内在指标，指不依赖下游任务微调、主要由分词器与语料统计决定的度量：bytes/token、chars/token、tokens/word（fertility）、词表覆盖率与 Rényi 熵。bpb 需要参考模型给出负对数似然，但只需打分，不必为每个候选分词器从零训练大模型；它把交叉熵按原始 UTF-8 字节数归一化，使不同 token 粒度的模型至少在单位上可比。这里的“内在”不等于“与模型无关”，也不等于“能完全预测下游”。

学完本单元，你应能：

- 正确定义并计算 bytes/token、chars/token、fertility、类型覆盖率、token 质量覆盖率与 Rényi 熵，说明各自分母和计数口径。
- 从链式法则与每 token 平均 NLL 出发推导 bpb，并用它解释为什么 token 更少不一定 bpb 更低。
- 识别长尾 token 利用率、分布偏移、规范化、特殊 token 与参数量权衡对指标的影响。
- 设计一次可复现的留出语料内在审计，并知道何时必须转入受控下游实验。

本单元只建立度量与边界，不展开受控下游比较（见[下游影响与受控比较](unit:core.token.eval.downstream)）、Unicode 与故障 token 的专项审计（见[鲁棒性与故障 token](unit:core.token.eval.robustness)）以及数据切分与工具发布（见[评估协议与可复现工具](unit:core.token.eval.protocol)）。

## 先修与直觉

先修是[子词算法](topic:core.token.algorithms)中的 BPE 或 Unigram 切分、[词表设计](topic:core.token.vocab)中的词表规模与特殊 token，以及概率论中的熵、交叉熵与条件概率。若对“序列概率可按位置分解为条件概率之积”不熟悉，先复习[预训练评测](topic:core.pretrain.eval)中的语言模型损失定义。

直觉上，可以把分词器看成一个把 UTF-8 字节流改写成整数 token 序列的无损编码器：bytes/token 是每个整数平均承载的字节数；tokens/word 是每个词被拆成多少块；bpb 是把“预测下一个 token 需要多少比特”摊回每个原始字节之后的结果；词表覆盖率与利用率则在问，这套整数编号是否把词表用起来了，还是把大量容量闲置在长尾里。像集装箱运输一样，箱子变大使箱子数变少，但每个箱子更重、更难搬运时，单位货物的总成本未必下降。

以 SentencePiece 为代表的子词框架把规范化、切分与可逆解码放在同一接口里，这提醒我们：统计口径本身就是方法的一部分，不能把规范化当作无关紧要的实现细节。[SentencePiece 原论文](source:sentencepiece-2018)说明了语言无关、可逆设计对跨语言分词的重要性。

直觉有三条边界。第一，bytes/token 高只说明序列短，不保证每 token 的预测难度不变。第二，Rényi 熵低不一定坏，它可能只反映语料集中在少数高频 token；熵高也不一定是好事，随机或均匀的 token 使用同样会抬高熵。第三，fertility 依赖“词”的切分规则，在中文、日文、泰文或代码上尤其脆弱，不能脱离词边界约定跨语料比较。

## 定义、符号与假设

设经过固定规范化配置 $C$ 处理的文本为 $s$，分词器 $V$ 把 $s$ 无损编码为 $T$ 个 token（不计特殊 token）。本单元统一使用下表符号；其中“字符”默认指 Unicode 码点（scalar value），不是 grapheme cluster。

| 符号 | 含义 | 本单元的约定 |
|---|---|---|
| $N_b$ | UTF-8 字节数 | 对 $s$ 计数，不含 BOM |
| $N_c$ | 字符数 | Unicode 码点个数 |
| $T$ | 有效 token 数 | 不含控制与聊天特殊 token |
| $N_w$ | 词数 | 固定词边界规则，如 Unicode UAX #29 |
| $V$ | 词表 | 固定版本，含特殊 token 时单列 |
| $c_v$ | token $v$ 出现次数 | 留出语料上的计数 |
| $p_v$ | token 使用频率 | $p_v=c_v/T$ |
| $\alpha$ | Rényi 阶数 | $\alpha\ge 0$，$\alpha\ne 1$ |
| $\bar{\ell}_{\mathrm{nat}}$ | 平均 NLL | nats/token，由参考模型给出 |

三个压缩与碎片化指标定义为

$$
\mathrm{BPT}=\frac{N_b}{T},\qquad
\mathrm{CPT}=\frac{N_c}{T},\qquad
\mathrm{Fert}=\frac{T}{N_w}.
$$

BPT 即 bytes/token，越高表示序列越短；CPT 即 chars/token，越高表示每个 token 承载越多字符；Fert（fertility）即 tokens/word，越高表示每个词被切得越碎。为免“压缩率”方向歧义，本单元不使用百分数压缩率，而直接报告 BPT 与 CPT。

词表覆盖率至少有两种含义。类型覆盖率统计词表中有多少类型在语料上真正出现；对预先指定的集合 $S$（如非字节回退 token 或高频前 $k$ 个 token），token 质量覆盖率统计这些类型占全部 token 出现的比例。另用 $\tau$ 阈值下的尾部 token 质量观察长尾依赖：

$$
\mathrm{Cov}_{\mathrm{type}}=\frac{1}{\lvert V\rvert}\sum_{v\in V}\mathbf{1}[c_v>0],\qquad
\mathrm{Cov}_{\mathrm{mass}}(S)=\frac{1}{T}\sum_{v\in S}c_v,\qquad
\mathrm{Tail}_{\tau}=\frac{1}{T}\sum_{v:c_v\le\tau}c_v.
$$

令 $p_v=c_v/T$ 为 token 使用分布。对阶数 $\alpha\ge 0$、$\alpha\ne 1$，Rényi 熵为

$$
H_\alpha(p)=\frac{1}{1-\alpha}\log_b\!\left(\sum_{v\in V}p_v^\alpha\right),
$$

其中底数 $b$ 取 2 时单位为 bit，取 $e$ 时为 nat。三个常用极限是

$$
H_1(p)=-\sum_{v\in V}p_v\log_b p_v,\qquad
H_0=\log_b\lvert\operatorname{supp}p\rvert,\qquad
H_\infty=-\log_b\max_{v\in V}p_v.
$$

$H_1$ 是 Shannon 熵，$H_0$ 只看出现了多少种类型，$H_\infty$ 只由最高频 token 决定。$H_\alpha$ 定义在分词器的语料使用分布上，不是语言模型对下一个 token 的预测熵；$b^{H_\alpha}$ 可解释为有效词表大小。实证估计时要用留出语料的 $p_v$，并注意小样本会低估熵、`c_v=1` 的类型会让不同 $\alpha$ 的估计对样本量敏感。

计算以上指标前必须冻结四个假设：第一，规范化函数 $C$、词表版本、特殊 token 列表与大小写规则固定，且编码与解码可验证；第二，$N_b$ 与 $N_c$ 在同一规范化文本上计数，若 $C$ 是有损规范化（如改变兼容字符或丢弃空白），必须单列其信息损失；第三，$T$ 不含特殊 token，若模板 token 被计入必须报告另一口径；第四，bpb 还依赖参考模型、上下文长度、分词边界和损失掩码，跨模型比较时只能把 bpb 当单位统一的对照量，而非因果隔离分词器的证据。

## 推导：压缩指标与 bits-per-byte

设文本 $s$ 被切成 $x_{1:T}$，模型按链式法则给出

$$
p(x_{1:T})=\prod_{i=1}^{T}p(x_i\mid x_{<i}),\qquad
\bar{\ell}_{\mathrm{nat}}=-\frac{1}{T}\ln p(x_{1:T})
=\frac{1}{T}\sum_{i=1}^{T}-\ln p(x_i\mid x_{<i}).
$$

这里要求分词没有丢字、没有把特殊 token 与正文混淆，并且每个条件概率都使用同一前缀约定。$\bar{\ell}_{\mathrm{nat}}$ 是每 token 平均负对数似然，也是语料上的经验交叉熵（nats/token）。理想的编码长度（忽略算术编码的常数开销）为 $-\log_2 p(x_{1:T})=T\bar{\ell}_{\mathrm{nat}}/\ln 2$ bit。把这个总比特数除以原始字节数，就得到 bpb：

$$
\begin{aligned}
\mathrm{bpb}
&=\frac{-\log_2 p(x_{1:T})}{N_b} \\
&=\frac{T\,\bar{\ell}_{\mathrm{nat}}}{N_b\ln 2} \\
&=\frac{\bar{\ell}_{\mathrm{nat}}}{\ln 2}\cdot\frac{T}{N_b}
=\frac{\bar{\ell}_{\mathrm{nat}}}{\ln 2\,\mathrm{BPT}}
=\frac{H_{\mathrm{tok}}}{\mathrm{BPT}},
\end{aligned}
$$

其中 $H_{\mathrm{tok}}=\bar{\ell}_{\mathrm{nat}}/\ln 2$ 是每 token 的交叉熵（bit/token）。推导的每一步分别使用了：链式法则给出总概率；负对数把乘积变为逐 token 求和；$T\bar{\ell}_{\mathrm{nat}}$ 是总 NLL；最后除以 $N_b$ 并利用 $\mathrm{BPT}=N_b/T$。等价地，若用 tokens/byte 记 $\mathrm{TPB}=T/N_b=1/\mathrm{BPT}$，则

$$
\mathrm{bpb}=\frac{\bar{\ell}_{\mathrm{nat}}}{\ln 2}\cdot \mathrm{TPB}.
$$

这个式子揭示了比较分词器的关键条件。对同一文本（$N_b$ 相同），Tokenizer B 的 bpb 严格低于 A 当且仅当

$$
\bar{\ell}_B\,T_B<\bar{\ell}_A\,T_A
\quad\Longleftrightarrow\quad
\frac{\bar{\ell}_B}{\bar{\ell}_A}<\frac{T_A}{T_B}=\frac{\mathrm{BPT}_B}{\mathrm{BPT}_A}.
$$

因此，token 数减少 20% 时，BPT 从 2.0 升到 2.5，只是增加 25%；如果每 token 平均 NLL 也从 2.0 升到 2.5，正好抵消。只有每 token 难度增幅小于 BPT 增幅，压缩才真正转化为更低的 bpb。

若把分母换成 Unicode 字符数，可定义 bits-per-char：

$$
\mathrm{bpc}=\frac{\bar{\ell}_{\mathrm{nat}}}{\ln 2\,\mathrm{CPT}}.
$$

对纯中文文本，一个汉字常占 3 个 UTF-8 字节，所以同一系统的 bpc 约为 bpb 的 3 倍；跨语言或含 emoji 的文本中这个比例会变化。是以 bpb 更适合与存储、传输和字节级评测对齐；若关注排版字符成本，则同时报告 bpc，但要明确“字符”是码点还是 grapheme cluster。若用困惑度 $\mathrm{PPL}=\exp(\bar{\ell}_{\mathrm{nat}})$，还有 $\mathrm{bpb}=\log_2\mathrm{PPL}/\mathrm{BPT}$，但 PPL 依赖词表粒度，不应直接跨分词器比较。

## 算法、指标与复杂度

内在审计应先在留出语料上单遍累计计数，再派生指标。输入为语料 $D$、分词器 $T$、固定规范化配置 $C$ 与可选打分模型 $M$；输出为 BPT、CPT、fertility、类型覆盖率、质量覆盖率、尾部比例、各 $\alpha$ 的 Rényi 熵与 bpb。下面给出聚合流程，实际实现可为每种语言、领域与文档分别保存计数后再合并。

```text
输入：留出语料 D、分词器 T、规范化配置 C、打分模型 M（仅 bpb 需要）
输出：BPT、CPT、fertility、覆盖率、Rényi 熵、bpb 及分层结果

冻结 C、词表版本、特殊 token 规则与 UTF-8 字节计数口径
for doc in D:
    s ← normalize(doc, C)
    b ← utf8_bytes(s); c ← unicode_codepoints(s); w ← words(s, 固定词边界规则)
    ids ← T.encode(s, add_special_tokens=false)
    if T.decode(ids) != s: 记录不可逆文档并单列
    N_b += b; N_c += c; N_w += w; T_n += len(ids)
    for id in ids: count[id] += 1
    if M 存在: NLL += M.nll(ids)        # 对 ids 做教师强制打分
BPT = N_b / T_n; CPT = N_c / T_n; fertility = T_n / N_w
cov_type = 已出现类型数 / |V|
bpb = NLL / (ln 2 * N_b)
对给定 alpha 列表计算 H_alpha(count / T_n)，按文档自助采样报告区间
```

若有多个文档或语言，bpb 必须用总 NLL 除以总字节数，而不是对文档 bpb 取算术平均：

$$
\mathrm{bpb}_{\mathrm{micro}}
=\frac{\sum_d T_d\bar{\ell}_{\mathrm{nat},d}}{\ln 2\sum_d N_{b,d}}.
$$

这样才能保证长文档与高 token 数文档按实际贡献加权。

复杂度方面，设总字节数为 $N_b$、总 token 数为 $T$、观测到的 token 类型数为 $K$、$\alpha$ 的取值个数为 $A$。分词编码本身的耗时记为 $\tau_T(N_b)$，依实现不同通常近线性或带 $\log\lvert V\rvert$ 因子；指标累计耗时 $O(N_b+T+KA)$，若计算多语言或多领域分层则为各层之和；空间为 $O(K+\text{单篇最大长度})$，无需保存整份语料的 token 序列即可统计压缩与使用分布。bpb 的模型打分耗时 $O(\tau_M(T))$，通常由模型前向计算主导，并随上下文长度与模型规模增长；自助采样 $R$ 次会额外乘以 $R$，可对文档级计数做重采样以保留相关性。不能编码为有效 token 或解码不可逆的样本必须单独统计，不能静默混入分母。

## 手算示例

设一段文本 $s$ 有 $N_b=200$ 个 UTF-8 字节、$N_c=120$ 个 Unicode 码点和 $N_w=40$ 个按固定规则切出的词。分词器 A 与 B 均无损编码：A 输出 $T_A=100$ 个 token，平均 NLL 为 $\bar{\ell}_A=2.0$ nats/token；B 输出 $T_B=80$ 个 token，平均 NLL 为 $\bar{\ell}_B=2.5$ nats/token。先算压缩与碎片化指标：

- A：$\mathrm{BPT}=200/100=2.0$，$\mathrm{CPT}=120/100=1.2$，$\mathrm{Fert}=100/40=2.5$。
- B：$\mathrm{BPT}=200/80=2.5$，$\mathrm{CPT}=120/80=1.5$，$\mathrm{Fert}=80/40=2.0$。

B 的序列更短、词级碎片更少。代入 bpb 公式：

$$
\begin{aligned}
\text{A: }&
\mathrm{bpb}=\frac{2.0\times(100/200)}{\ln 2}\approx 1.4427,\\
\text{B: }&
\mathrm{bpb}=\frac{2.5\times(80/200)}{\ln 2}\approx 1.4427.
\end{aligned}
$$

A 的总 NLL 为 $100\times2.0=200$ nats，B 为 $80\times2.5=200$ nats，总编码比特都是 $200/\ln2\approx288.54$ bit；除以 200 字节都得到约 1.443 bpb。因此 B 的 token 少 20%，每 token 的 NLL 却高 25%，bpb 只打平而并不更低。若 B 的平均 NLL 升到 2.6，则总 NLL 为 208 nats，bpb 为 $208/(200\ln2)\approx1.5004$，反而高于 A。要让 B 的 bpb 低于 A，需要 $\bar{\ell}_B<2.0\times(100/80)=2.5$ nats/token。

再看 Rényi 熵与覆盖率。为演示计数，设词表大小为 10，A 的 100 个 token 在 8 个类型上的计数为 $40,20,10,10,5,5,5,5$，即频率 $0.4,0.2,0.1,0.1,0.05\times4$。则类型覆盖率为 $8/10=0.8$；若阈值 $\tau=10$，尾部质量为 $0.1+0.1+4\times0.05=0.4$。取 $\log_2$ 时：

$$
\begin{aligned}
H_0&=\log_2 8=3.000,\\
H_1&=-\left[0.4\log_2 0.4+0.2\log_2 0.2+2(0.1\log_2 0.1)+4(0.05\log_2 0.05)\right]\approx 2.522,\\
H_2&=-\log_2\!\left(0.4^2+0.2^2+2\cdot0.1^2+4\cdot0.05^2\right)=-\log_2 0.23\approx 2.120,\\
H_\infty&=-\log_2 0.4\approx 1.322.
\end{aligned}
$$

有效词表 $2^{H_1}\approx5.74$，而 $2^{H_\infty}=2.5$；从 $H_1$ 到 $H_\infty$ 的落差说明高频头部占了大部分质量，虽然 $H_0$ 显示了 8 种类型，长尾并没有均匀参与。这个熵例子只描述使用分布，不涉及模型预测质量。

## 变体、比较与权衡

下表把常用指标放到同一张对照中。方向一列只表示数值越大时通常如何解读，不代表“越大越好”。

| 指标与方向 | 核心计算 | 主要回答的问题 | 主要盲点 |
|---|---|---|---|
| bytes/token，越高序列越短 | $N_b/T$ | 固定字节下序列长度、吞吐与显存占用 | 高值可能来自更大多字符合并，使每 token 更难预测；不等同于文件压缩率 |
| chars/token，越高序列越短 | $N_c/T$ | 字符级信息密度与排版成本 | 多字节脚本与组合字符受计数口径影响，不能替代字节成本 |
| fertility，越低词级碎片越少 | $T/N_w$ | 词级碎片化及语言间 token 成本差异 | 依赖词边界规则；无空格语言与代码尤其不稳定 |
| 类型/质量覆盖率，分层看 | 已用类型比例与预设集合质量占比 | 词表是否闲置、长尾是否被利用 | 词表越大类型覆盖率分母越大；训练集覆盖率因泄漏接近 100% |
| Rényi 熵，不是越高越好 | $H_\alpha(p)$ | 使用分布的集中度与有效词表 | 依赖 $\alpha$ 与样本量，不度量预测质量 |
| bpb，越低预测越省 | $\bar{\ell}_{\mathrm{nat}}/(\ln 2\,\mathrm{BPT})$ | 跨 token 粒度的字节级预测成本 | 依赖模型、上下文与数据，不等于下游任务表现 |

比较分词器时，建议至少联合报告 BPT、fertility、留出集类型覆盖率、token 质量覆盖率、尾部比例与 bpb，而不是只报一个平均数。BPT 与 fertility 在多语言比较上的分母不同：BPT 以 UTF-8 字节为锚，适合跨脚本比较；fertility 以词为锚，只在相同词边界规则下可解释，但能直接暴露同样内容在不同语言中需要多少 token。对多语言系统，还可报告每语言的 BPT、fertility 及语言间极差，观察某一脚本是否被系统性抬高成本。

变体包括 bits-per-char、bits-per-token、以及“真实压缩率”。真实压缩率若指压缩后占原文件的百分比，还取决于是否用熵编码存储 token ID，不能只由 BPT 推出；若指序列节省比例，应写明 $1-T/T_{\text{基线}}$，并同时给出基线。扩大词表通常会降低 fertility 和 BPT，但会增大嵌入矩阵与输出层 softmax 的参数和计算，并让更多 token 落入低频长尾；[词表缩放律预印本](source:vocab-scaling-2024)指出词表大小应与模型规模、数据与算力联合选择，因此“大词表必然更好”没有固定答案。Rényi 的阶数也是权衡：$\alpha<1$ 对稀有类型更敏感，$H_0$ 反映类型丰富度；$\alpha>1$ 压低头部，$H_\infty$ 只看最频繁 token；报告时至少给出 $H_1$ 与 $H_\infty$，并说明 $\alpha$ 与对数底。

## 误区、反例与失效条件

**误区一：token 越少，bpb 必然越低。** 手算示例已经给出反例：A 为 100 token、2.0 nats/token，B 为 80 token、2.5 nats/token，二者 bpb 相同；B 的 NLL 到 2.6 时 bpb 更高。更少的 token 只降低了序列长度，是否降低每字节成本取决于每个 token 增加的信息量是否被模型学好；在固定算力或固定 token 预算下，两者的训练成本甚至不可直接比较。

**误区二：词表越大、覆盖率越高，分词器越好。** 类型覆盖率的分母是词表大小；把大量几乎不用的类型塞进词表，会稀释类型覆盖率，也未必提高 token 质量覆盖率。大词表还增加嵌入与输出参数，长尾 token 在训练中样本不足，并可能在领域或语言分布偏移时变成闲置容量。要分别看留出集上各语言的覆盖率、尾部质量与下游受控结果，不能把“训练集覆盖率接近 100%”当作证据。

**误区三：把各文档的平均 NLL 简单平均就是 bpb。** 若文档 A 有 10 个 token、平均 NLL 1.0，文档 B 有 100 个 token、平均 NLL 3.0，直接平均得到 2.0，但按 token 加权应为 $(10\times1.0+100\times3.0)/110\approx2.818$。即使先按 token 加权，bpb 仍要按字节加权；正确做法是汇总所有文档的 $\sum T_d\bar{\ell}_d$ 与 $\sum N_{b,d}$，再代入公式。用每篇文档的 bpb 取平均、只保留两位小数或用不同掩码的 NLL 混合，都会制造偏差。

**误区四：Rényi 熵或有效词表能单独判断分词器优劣。** 熵衡量使用分布的集中度，不衡量语义合理性。高频常用 token 集中会让熵下降，随机分配编号或均匀使用反而可能让熵升高；同一语料换一个 $\alpha$ 或对数底，结论的绝对值也会变。熵低可能是高效复用，也可能是语料单调；熵高可能是长尾覆盖好，也可能是均匀噪声。有限样本还会把稀有类型压缩成一次性计数，导致 $H_\alpha$ 被低估或对不同阈值跳变，必须报告样本量、$\alpha$、对数底与自助置信区间。

**误区五：规范化、特殊 token 和字节计数只是细节。** 这些设置会改变分子与分母。NFKC 规范化可能把兼容字符折叠、改变原始字节数；CRLF 与 LF、BOM、尾随空格会影响字节数和 token 数；聊天模板特殊 token 若计入 $T$，会虚增 token 并改变 NLL；字节回退和 OOV 处理则决定无法编码的文本是否泄漏到统计外。若规范化有损，解码文本可能与原文字节不一致，此时“每原始字节多少比特”的分母与模型实际预测对象错位。可复现做法是写明 normalizer、词表与特殊 token 列表、是否计入模板、是否按原文字节或规范化文本计字节，并检查 `decode(encode(s)) == s`；SentencePiece 等框架把可逆解码作为显式设计项，但用户仍需在审计报告中固定口径。

**误区六：内在指标能替代下游评测，或者完全无用。** 内在指标不训练大模型，速度快、可分层、适合回归筛查与分词器审计；但它看不到 token 边界对代码和数学表达式的影响、嵌入学习、序列打包、长上下文注意力成本以及训练动态。Schmidt 等（2024）在[分词器比较研究](source:tokenization-compression-2024)中强调，压缩率与下游表现并非简单单调关系。合理定位是把内在指标作为第一层筛选，再在匹配算力或 token 预算的条件下做受控下游比较；详见[下游影响与受控比较](unit:core.token.eval.downstream)。此外，当评测语料发生领域或语言分布偏移时，留出覆盖率、fertility 与 bpb 都可能同时恶化，不能把同分布下的排序直接外推。

## 前沿与开放问题

以下选取 2024 年起的代表工作，并标明证据类型。它们推动的是“怎样联合看指标”，而非给出一个万能公式。

- **同行评议（EMNLP 2024）**：Schmidt 等的[Tokenization Is More Than Compression](source:tokenization-compression-2024)比较不同分词器与压缩程度，指出压缩率本身不足以解释下游差异。争议在于其比较依赖选定的模型、数据与任务集合，不能外推为“压缩无用”或“某一类分词器普遍更好”。
- **预印本（arXiv:2407.13623，2024）**：Tao 等的[Scaling Laws with Vocabulary](source:vocab-scaling-2024)研究词表大小与模型规模、数据量、算力的联合缩放。它提示最优词表并非固定超参；但拟合范围、分词器家族、语言构成与跨规模外推仍有限，预印本结论需要独立复现。
- **技术报告（预印本，2024）**：Qwen2 团队在[Qwen2 技术报告](source:qwen2-2024)中报告了十万级多语言词表、特殊 token 与大规模预训练配置。这提供了工业级词表工程的数据点，但模型、数据配比与训练配方同时变化，不能隔离词表大小的因果效应。

开放问题集中在四处。其一，在固定算力与固定多语言数据配比下，词表容量、fertility 与各语言 bpb 如何分配才算公平；跨语言 bpb 应如何加权，macro 与 micro 会给出不同排序。其二，内在指标在多大程度上能预测代码、数学、推理和多语言任务的下游收益，哪些机制（语义边界、嵌入学习、上下文长度）必须通过受控训练才能观察。其三，长尾覆盖率与 Rényi 熵的统计估计如何在小语料、重尾和分布偏移下保持稳定，是否需要按文档、语言、领域分层报告置信区间。其四，字节级或无分词语言模型在规模扩大后是否仍保留 BPT 优势，以及特殊 token 与聊天模板的接口风险如何纳入统一审计。这些问题尚无共识，不能把单一预印本或技术报告的结果当成定论。

## 自测与面试追问

以下 4 题用于自测，不是企业真题。

1. **概念题：** bytes/token、chars/token 与 fertility 的分母各是什么？为什么跨语言比较不能只看 fertility？  
   要点：三者分母依次是有效 token 数、有效 token 数与固定规则下的词数；BPT 比字节，CPT 比码点，fertility 比词。词边界在无空格语言、代码与多语言混合文本上不稳定，所以跨脚本主比较应以字节为锚，并同时报告 token 数与语言分层结果。

2. **推演计算：** 某留出语料有 600 个 UTF-8 字节。分词器 A 用 200 个 token，平均 NLL 为 1.8 nats/token；分词器 B 用 150 个 token，平均 NLL 为 2.3 nats/token。分别求 bpb 并比较。  
   要点：A 的 BPT 为 3.0，$\mathrm{bpb}_A=1.8/(3\ln2)\approx0.866$；B 的 BPT 为 4.0，$\mathrm{bpb}_B=2.3/(4\ln2)\approx0.830$。B 的 bpb 更低，因为每 token 的 NLL 增至约 1.278 倍，而 BPT 增至约 1.333 倍；总 NLL 分别为 360 与 345 nats。必须按总 NLL 除以 600 字节核算，而不是只看 token 数。

3. **指标辨析：** 写出 $H_0$、$H_1$、$H_2$ 与 $H_\infty$ 的含义。一个分词器的 $H_1$ 很高但 $H_\infty$ 很低，可能说明什么？能据此判定它更好吗？  
   要点：$H_0$ 是出现类型数的对数；$H_1$ 是 Shannon 熵；$H_2=-\log_b\sum p_v^2$ 是碰撞熵，对常见类型的集中度敏感；$H_\infty$ 由最大频率决定。$H_1$ 高而 $H_\infty$ 低表示类型较丰富但头部仍高度集中，长尾可能稀疏。该组合不能判定优劣，还要结合留出集覆盖率、尾部质量、bpb 和下游任务，并说明对数底与 $\alpha$。

4. **设计题：** 你要在同一批多语言留出文本上比较两个候选分词器，但暂时不能训练大模型。请给出内在审计的最小方案，并说明何时必须进入下游实验。  
   要点：冻结语料版本、规范化、特殊 token 处理和字节口径；验证 encode-decode 可逆性；按语言与领域报告 BPT、CPT、fertility、类型覆盖率、token 质量覆盖率、尾部比例、$H_1$ 与 $H_\infty$；若用已有参考模型，固定上下文、损失掩码与模型版本并按总 NLL/总字节数计算 bpb，同时报告 macro 与 micro 及自助置信区间。内在审计只能筛选；当结论涉及代码与数学表现、长上下文、训练算力分配或词表规模与下游收益时，必须在匹配模型、数据、算力或 token 预算的条件下做受控比较，见[评估协议与可复现工具](unit:core.token.eval.protocol)。

## 参考资料与覆盖检查

- [SentencePiece: A simple and language independent subword tokenizer and detokenizer for Neural Text Processing](source:sentencepiece-2018)，EMNLP 2018 同行评议论文；语言无关子词切分、可逆解码与规范化设计的原始来源。
- [Tokenization Is More Than Compression](source:tokenization-compression-2024)，EMNLP 2024 同行评议论文；比较多种分词器并讨论压缩率与下游表现的非单调关系，是本单元“压缩不等于全部”的核心依据。
- [Scaling Laws with Vocabulary](source:vocab-scaling-2024)，2024 预印本（arXiv:2407.13623）；讨论词表大小与模型/数据/算力的联合缩放，结论受训练设置与规模范围约束。
- [Qwen2 技术报告](source:qwen2-2024)，2024 技术报告（预印本）；十万级多语言词表与特殊 token 的工程实例，仅作工程证据，不作受控因果证据。
- [CS336: Language Modeling from Scratch](source:cs336)，2025 课程（一手材料）；提供分词、语言模型与评测的可复现实现路径，适合把本单元公式落到代码与实验记录。

覆盖检查：本单元覆盖了 `core.token.eval.intrinsic` 的全部要点——bytes/token、chars/token、tokens/word（fertility）与词表覆盖率；bits-per-byte 通过把交叉熵除以 UTF-8 字节数实现跨分词器可比；内在指标不训练大模型但不能完全预测下游；长尾 token 利用率、覆盖率与分布偏移；以及评估必须固定规范化、特殊 token 与字节计数约定。正文包含完整 bpb 推导、200 字节手算反例、Rényi 熵极限、单遍审计伪代码、指标比较表、多维误区与 4 道自测题。

与相邻单元的边界是：本单元停在定义、推导、计算与统计口径；[下游影响与受控比较](unit:core.token.eval.downstream)处理匹配算力/token 预算的下游实验与更换分词器的重训问题，[鲁棒性与故障 token](unit:core.token.eval.robustness)展开 Unicode、故障 token 与多语言一致性，[评估协议与可复现工具](unit:core.token.eval.protocol)负责语料切分、工具链与发布规范。

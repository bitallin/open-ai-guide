---
uid: core.token.eval.robustness
kind: unit
title: 鲁棒性、故障 token 与多语言一致性
description: 分析分词器在大小写、空白、Unicode 规范化、罕见脚本与特殊 token 上的鲁棒性风险，给出故障 token 审计、多语言一致性与注入防护的可复算方法。
order: 3
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

同一个句子，只因输入法把 `é` 写成预组合字符还是 `e` 加组合符，模型收到的 token 序列就可能从 2 个变成 4 个；一段用户输入里的 `<|im_end|>` 若与模板共用字符串通道并被解析，模型看到的就不再是普通文本而是一个控制 token。分词器位于原始文本与模型参数之间，既是压缩器，也是协议解析器；训练覆盖不到的字符、空白与组合序列，会把统计误差放大为推理成本、生成退化与安全边界问题。

学完本单元应能：

- 解释规范化、大小写与空白处理的等价类，说明同一文本为何得到不同 token 序列；
- 用 fertility、bpb 与字节数分层区分“语言更难”与“分词器分配不均”，量化 token 预算差异；
- 识别 UNK、字节回退、罕见 token、死 token 与未充分训练 token，写出可执行审计流程；
- 说明特殊 token 与用户文本同形造成的模板破坏与提示注入路径，并选择编码隔离、转义与审计等防御；
- 为多语言/代码混合语料设计可复现的鲁棒性报告与验收阈值。

## 先修与直觉

先修包括 [分词算法](topic:core.token.algorithms) 中的 BPE/Unigram 合并与切分、[词表与词频](topic:core.token.vocab) 中的词频与词表规模，以及 [内在指标](unit:core.token.eval.intrinsic) 中 fertility、bytes/token 与 bpb 的定义；下游影响见 [受控比较](unit:core.token.eval.downstream)，完整验收流程见 [评估协议](unit:core.token.eval.protocol)。

把分词器想成两层：第一层是规范化与分段，决定哪些差异被抹去、字符串如何切成字符或字节；第二层是查表与合并，决定切分后的片段怎样映射成 id。第一层改变“看到什么”，第二层改变“怎样编号”。第二层稳定不能挽救第一层的不一致；反过来，字节回退保证任意字节可编码，也不保证每个 id 在训练中被充分学习。

第二个直觉是“边界即攻击面”：聊天模板用特殊 token 标记系统、用户、助手三方的边界；若用户文本与特殊 token 共用字符串命名空间，边界就会由用户输入决定。该直觉的适用边界是：当模型输出被再次解析为消息、或工具结果未经隔离进入模板时，仅隔离用户输入仍不够，需要端到端检查。

## 定义、符号与假设

设 $s$ 为输入字符串，$N$ 为固定版本的 Unicode 规范化函数（可能含大小写折叠或空白映射），$E$ 为编码器，$D$ 为解码器，$t=(t_1,\ldots,t_T)$ 为 token id 序列，$S$ 为特殊 token 集合：

$$
t=E(N(s)),\qquad \hat{s}=D(t).
$$

若 $D(E(N(s)))=N(s)$ 对所有样本成立，称分词器在给定规范化下可逆；若某 $s$ 解码产生 U+FFFD 或无法还原，则发生信息损失。对语料或语言 $L$ 中的词序列 $s_i$，记 $T(s_i)$ 为 token 数、$W(s_i)$ 为词数、$B_{\mathrm{UTF8}}(s_i)$ 为 UTF-8 字节数，定义 fertility 与每 token 字节数：

$$
\operatorname{fert}(L)=\frac{\sum_i T(s_i)}{\sum_i W(s_i)},\qquad \frac{B}{T}=\frac{\sum_i B_{\mathrm{UTF8}}(s_i)}{\sum_i T(s_i)}.
$$

对模型 $\theta$ 与文本 $x$，以 UTF-8 字节数归一化 token 交叉熵，得到 bits-per-byte：

$$
\operatorname{bpb}(x;\theta)=\frac{-\sum_{j=1}^{T}\log_2 p_\theta(t_j\mid t_{<j})}{B_{\mathrm{UTF8}}(x)}.
$$

跨分词器比较时需同时记录 $T/B$，因为同一文本在不同词表下 $T$ 不同。

称 token $k$ 为死 token，若它在训练语料与所有合法编码路径中从未出现；称其为罕见或未充分训练 token，若其频次低于阈值 $\tau$；称输入字节序列编码后落入 UNK、或解码产生 U+FFFD 的情况为故障 token 事件。UNK 把多个不同字符串映射到同一 id，是不可逆的多对一；字节回退把未登录序列拆成字节级 token，保持可逆，但可能增加 $T$。

假设：(A1) 训练与推理使用同一分词器版本、同一规范化版本与同一 Unicode 版本；(A2) 用户文本不可信，可含任意 Unicode、控制字符与特殊 token 字面串；(A3) 特殊 token 的语义由模板或协议定义，不由自然语言语料统计决定；(A4) 高频 token 的参数能被充分估计，低频 token 不作此保证。假设被破坏的后果见第 4、8 节。

## 推导：规范化、故障 token 与注入面

### 规范化如何改变 token 数

对 `café` 的两种形式：

$$
\mathrm{NFC}\ \Rightarrow\ 4\ \text{codepoints},\ 5\ \text{bytes};\qquad \mathrm{NFD}\ \Rightarrow\ 5\ \text{codepoints},\ 6\ \text{bytes}.
$$

NFC 中 `é` 是 U+00E9（UTF-8：C3 A9），NFD 中拆成 `e`（65）与组合尖音符 U+0301（CC 81）。若示词表合并了 `caf` 与预组合 `é`，却没有合并 `e` 与组合符，则 NFC 得 $T=2$、$B/T=2.5$、fertility=2，NFD 得 $T=4$、$B/T=1.5$、fertility=4。没有哪种形式必然“更正确”，关键是训练、推理与评测一致；训练用 NFKC、推理不做规范化，模型就会见到分布外的组合序列。

大小写与空白同样不是等价变换。`Hello` 与 `hello` 在常见英语词表中常各占 1 个 token，而 `HELLO` 往往被拆成 `HE`、`LL`、`O` 等子词，具体数量随词表变化。空白方面，ASCII 空格 U+0020 在 SentencePiece 中常表示为 `▁`，U+00A0（不换行空格）、U+3000（表意空格）与 U+200B（零宽空格）通常不与普通空格共享 token：`hello world` 为 11 字节、若编码成 2 个 token，则 $B/T=5.5$；换成 `hello world` 后为 12 字节，常拆成 `hello`、C2、A0、`world` 四个 token，$B/T=3.0$。对英文中心词表，西里尔、阿拉伯、天城文、泰文脚本与 emoji 等训练样本较少的文字通常切得更碎；其中从未见过的组合字符序列或区域变体更容易落入 UNK、触发字节回退或成为低频 token。

NFKC 做兼容分解后再规范合成，可把全角 `Ａ` 变成 `A`、上标 `²` 变成 `2`、连字 `ﬁ` 变成 `fi`、带圈数字 `①` 变成 `1`，减少 token 并提高跨写法一致性，但改变了字符串本身。对代码、数学表达式、化学式与版本号，`x²` 与 `x2`、`µ` 与 `μ` 的合并会改变语义；大小写折叠（casefold）还把德语 `ß` 变成 `ss`，并按 Unicode 规则处理土耳其语 `İ`/`I`，对标识符与密码同样危险。因此 NFKC 与 casefold 是用语义损失换一致性。

### bpb 与 fertility 的关系

令 $H_{\mathrm{tok}}$ 为每 token 平均交叉熵（bit），$T$ 为 token 数，$B$ 为字节数。由定义 $\operatorname{PPL}=2^{H_{\mathrm{tok}}}$，且 $\operatorname{bpb}=T H_{\mathrm{tok}}/B$，于是

$$
\operatorname{bpb}=\frac{H_{\mathrm{tok}}}{B/T}=\frac{H_{\mathrm{tok}}\cdot\operatorname{fert}}{B/W}.
$$

这说明 bpb 同时受每 token 不确定性与分词粒度影响：同样 $H_{\mathrm{tok}}=4$ bit，若 $B/T=4$，bpb 为 1.0；若更碎的切分使 $B/T=3$，bpb 约为 1.33。跨分词器比较 bpb 时，若规范化不同、字节数不同，比较的就不是同一个字符串。多语言比较应同时报告 fertility、bpb 与 $B/T$，并按脚本分层；只报平均 fertility 会被高资源语言的低频词稀释。若用单一比值概括不一致程度，可报告分层极差

$$
\rho_{\mathrm{fert}}=\frac{\max_{\ell}\operatorname{fert}(L_\ell)}{\min_{\ell}\operatorname{fert}(L_\ell)},
$$

但必须同时给出各语言的样本量与置信区间，否则极端值会掩盖整体分布。

### 故障 token 的梯度与信息论解释

考虑输出层权重第 $k$ 行 $w_k$（或与输入嵌入共享），对目标 token $y$，logit 为 $z_k=w_k^\top h$，交叉熵损失的梯度为

$$
\frac{\partial \mathcal L}{\partial w_k}=(p_k-\mathbf{1}[y=k])\,h.
$$

若 $y\neq k$ 且 $p_k\approx 0$，该行几乎不更新；若 $k$ 从未作为输入出现，嵌入 $e_k$ 的梯度为 0；若 $k$ 偶尔作为目标出现，则 $p_k-1\approx -1$，单步梯度幅度接近 $\lVert h\rVert$，但样本极少，造成高方差。结果可能表现为：高频 token 学得很好，低频 token 嵌入接近随机，被强行触发时输出退化。UNK 更严重：它把多个字符串折叠到同一 id，梯度把不同上下文混在一起，且解码无法恢复原文，这正是 $D(E(s))\neq s$ 的来源。字节回退避免 UNK，却把罕见字符拆成若干字节 token；这些字节 token 若在训练中稀少，仍是未充分训练 token。

### 特殊 token 注入的形式化

设模板把系统前缀 $p$、用户文本 $u$、后缀 $q$ 拼成字符串再编码：$t=E(p\oplus u\oplus q)$，其中 $E$ 会识别并保留特殊 token 字面串。若 $u$ 含 `<|im_end|>`，$E$ 就可能为它输出控制 id，于是“$u$ 的全部内容都位于用户通道”这一不变式被破坏。记 $E_{\mathrm{ord}}$ 为不解析特殊 token 的普通编码，$I_S$ 为特殊 token 的 id 集合。安全条件可写为

$$
E_{\mathrm{ord}}(u)\cap I_S=\varnothing,\qquad t=t_{\mathrm{prefix}}\oplus E_{\mathrm{ord}}(u)\oplus t_{\mathrm{suffix}},
$$

即控制 id 只由模板程序以 id 形式插入，不从用户字符串扫描得到。若实现做不到，可选择转义或拒绝：把字面 `<` 或 `<|` 分隔成不会形成特殊串的片段，并在解码后检查模型输出是否含控制串；更稳妥的是使用结构化消息数组（role 与 content 分字段），并在接口层禁止用户填充 system 通道。直接删除用户文本中的 `<|im_end|>` 会改变用户内容，属于策略选择而非无损修复，审计应记录删除次数与原文哈希。

## 算法、审计流程与复杂度

审计目标不是给分词器打总分，而是定位在哪些变换、哪些脚本与哪些 token 上会失败。输入为分词器 $E,D$、规范化函数 $N$、按语言分层语料 $\{C_\ell\}$、变体生成器 $V$ 与特殊 token 表 $S$；输出为失败样本、分层指标与阈值告警。

```text
AUDIT(E, D, N, corpora, variants, specials):
  record hash(E), unicode_version, N, vocab_size
  pairs = []
  for each s in sample(corpora):
    for f in variants:            # 大小写、NFC/NFD/NFKC、空白替换
      pairs.append((s, f(s)))
  for (s, s') in pairs:
    t0, t1 = E(N(s)), E(N(s'))
    if t0 != t1: report first_diff, delta_tokens
  for each language L in corpora:
    T = B = W = 0; count = map()
    for s in C_L:
      tok = E(N(s)); ts = tokens(tok)
      T += len(ts); B += utf8_bytes(N(s)); W += words(s)
      count[ts] += 1
      if UNK in tok or U+FFFD in D(tok): report fault(s)
    report fert=T/W, bytes_per_token=B/T, rare_ratio=count<tau
  for s in specials:
    for u in [s, s.lower(), s.upper(), s.strip()]:
      if any(id in E_ordinary(u) for id in special_ids):
        report leak(u)
  return report
```

设单条文本长度为 $n$，审计样本数为 $M$，每个样本生成 $V$ 个变体。朴素 BPE 编码最坏 $O(n^2)$，带优先队列或缓存可达 $O(n\log n)$；Unigram/Viterbi 通常 $O(nK)$，$K$ 为每位置候选数。词频扫描为 $O(Mn)$，变体比较为 $O(MVn)$，特殊 token 检查为 $O(|S||u|)$。总时间 $O(MVn\log n+|S||u|)$，空间 $O(Mn+|\mathcal V|)$ 用于样本与词表计数；大语料应先按语言/脚本分层再抽样。复杂度不是重点，阈值才是：规范化对的 token 差中位数、最差脚本 fertility 比值、UNK/U+FFFD 率、死 token 比例与特殊 token 泄漏次数，每个阈值都必须绑定语料版本与抽样方法，否则报告不可复现。

| 维度 | 输入或操作 | 指标或判定 | 处置 |
| --- | --- | --- | --- |
| 规范化 | 同一文本施加 NFC、NFD、NFKC、大小写变体 | 首个分歧位置率、token 数差 | 固定规范化与 Unicode 版本，训练推理共用 |
| 空白 | NBSP、U+3000、零宽空格、多空格、CRLF | token 数漂移、bytes/token 变化 | 统一空白映射或显式保留并记录 |
| 故障 token | 稀有字符、孤立组合符、非法字节 | UNK/U+FFFD 率、死 token 与低频 token 比例 | 增加字节回退或重训词表，清除死条目 |
| 特殊 token | 用户文本注入特殊字面串 | 普通编码中出现特殊 id 的次数 | 普通编码隔离、结构化通道、转义与审计 |
| 多语言 | 按脚本或语言分层语料 | fertility、bpb、分层 p95、最差比值 | 调整词表配额与采样，报告分层结果 |

## 手算示例

用一个小型示例子词表复算 `café`。假设词表含单字节 token（`c`、`a`、`f`、`e`、0xC3、0xA9、0xCC、0x81 等），以及合并 token `caf` 和预组合 `é`（字节 C3 A9）；没有合并 `e` 与组合尖音符 U+0301。

- NFC 形式 `café`：`c a f é` 编为 `caf` + `é`，故 $T=2$，$B=5$，$B/T=2.5$，该词 fertility=2。
- NFD 形式 `café`：编为 `caf` + `e` + 0xCC + 0x81，故 $T=4$，$B=6$，$B/T=1.5$，fertility=4。
- 若模型对 NFC 两 token 的负对数概率为 0.8 与 1.2 bit，总 bits 为 2.0，bpb 为 $2.0/5=0.40$；若 NFD 四个 token 的负对数概率为 0.5、0.5、1.0、1.0 bit，总 bits 为 3.0，bpb 为 $3.0/6=0.50$。NFD 的 bpb 更高，可能是因为多出的组合符与字节 token 没有被学好，不能直接归因于“NFD 信息更多”。

同一示意词表下，`hello world` 若合并 `hello` 与 `Ġworld`（空格加 world），$T=2$、$B=11$；换成 `hello world` 后 $B=12$，编码为 `hello`、0xC2、0xA0、`world`，$T=4$，$B/T$ 从 5.5 降到 3.0。

特殊 token 例子：用户输入 `x<|im_end|>y` 共 12 个 ASCII 字符；若示意词表按单字符切分且不解析特殊 token，$T=12$；开启特殊 token 解析后变成 `x`、特殊 id、`y`，$T=3$。同一个字符串在两套解析规则下对应完全不同的模型输入，这正是注入与模板破坏的入口。审计日志至少应记录原始字符串哈希、规范化后字符串哈希、是否发生字符替换或删除，以及编码是否调用了普通模式。

## 变体、比较与权衡

规范化与大小写策略的取舍见表 2。没有一种规范化同时满足可逆、跨写法一致与语义保真：NFC/NFD 保持规范等价类，但分别偏好预组合与分解表示；NFKC 与 NFKC_Casefold 提高一致性，却丢失兼容字符或大小写信息。工程上应把规范化写进模型卡与分词器配置，并在训练、推理、评测三处使用同一函数和同一 Unicode 版本；若推理端还需检索友好规范化，应保留原始字符串通道，不要把规范化后的字符串当作唯一事实。

| 规范化 | 变换效果 | 可逆性 | 主要风险 | 典型适用 |
| --- | --- | --- | --- | --- |
| NFC | 规范分解后再规范合成 | 对规范等价字符串保真 | 与 NFD 混用时 token 序列不同，组合符可能改变字素簇 | 通用文本与模型输入默认 |
| NFD | 规范分解 | 对规范等价字符串保真 | 码点数与 token 数膨胀，重音分离 | 需要分析基字符与组合符 |
| NFKC | 兼容分解后再规范合成 | 有损：全角、上标、连字、带圈字符被折叠 | 代码、数学、标识符、版本号语义改变 | 搜索与用户输入归一，需保留原文 |
| NFKC_Casefold | 兼容分解并大小写折叠、移除默认可忽略字符 | 有损更强 | 大小写与部分字符区别消失，区域规则有差异 | 不区分大小写的匹配与去重统计 |

故障 token 的处理方案比较见表 3。字节级 BPE 以 256 个字节为底座，任意 UTF-8 字节都能编码，不需要 UNK；代价是罕见脚本可能拆成大量字节 token，且若模型逐字节采样，解码器仍需拒绝非法 UTF-8。SentencePiece 的字节回退用 `<0xHH>` 形式保留字节，配合 Unigram 或 BPE 可逆；但罕见字节 token 同样可能欠训练。WordPiece 式 UNK 最省词表，却直接造成多对一丢失。特殊 token 隔离则是协议层问题，不是词表问题。

| 方案 | 代表实现 | 优点 | 代价与风险 | 对故障 token 的含义 |
| --- | --- | --- | --- | --- |
| 字节级 BPE | GPT-2 等 | 无 UNK，任意字节可逆 | 罕见脚本 token 多，单字节 token 难学 | 不丢信息，但欠训练字节 token 可致退化 |
| 字节回退 | SentencePiece 等 | 保留未登录字符，可逆 | 字节 token 在训练中可能很少 | 需审计字节 token 频率与解码合法性 |
| UNK 折叠 | WordPiece 等 | 词表小，实现简单 | 多对一不可逆，分布外文本失真 | UNK 率是硬指标，需监控并扩充词表 |
| 特殊 token 隔离 | 聊天模板与编码接口 | 控制边界清晰 | 依赖 API 正确使用 | 与普通 token 分开审计，不参与普通编码 |

## 误区、反例与失效条件

1. **误区：训练与推理都调用同一个 `encode` 就不会有规范化问题。** 反例：`encode` 的规范化开关在预处理脚本中开启 NFKC、在线服务中关闭，或两边 Unicode 版本不同；也可能客户端预先规范化后再送入服务。类名相同不等于有效函数 $N$ 相同。应分别对成对变体做编码，比较 token 序列并记录配置哈希。
2. **误区：用了字节回退或字节级 BPE 就没有故障 token。** 反例：无 UNK 只保证输入可编码，不保证每个字节 token、特殊 token 或未使用词表项在训练中出现过；模型逐字节输出时仍可能生成不完整 UTF-8 序列，解码得到 U+FFFD。需要频次统计、解码合法性检查与生成端统计。
3. **误区：bpb 与 PPL 可以直接跨分词器比较，压缩率越高下游必然越好。** PPL 依赖 token 粒度，同一文本在不同词表下 $T$ 不同；只有固定字节定义、规范化与评测数据后，bpb 才可比较。压缩率与下游并非单调关系：更长的子词压缩率更高，却可能让模型更难学习词与词的组合；[Tokenization Is More Than Compression](source:tokenization-compression-2024) 也强调压缩之外的效应。
4. **误区：把用户输入中的特殊 token 字面串删掉或换成空格就安全了。** 这种字符串黑名单会误伤正常内容、破坏可逆性，还可被大小写、空白、全角字符或规范化变体绕过；模型输出与工具结果同样可能含特殊串。正确做法是控制通道只写 id、用户通道用普通编码或结构化消息，并在端到端链路上按解析结果审计。
5. **误区：多语言一致性只需看所有语言的平均 fertility 或平均 bpb。** 平均值会掩盖尾部：两个语言均值同为 1.8，一个脚本的 p95 可能是 4.0，另一个是 2.2；固定上下文窗口下，尾部语言的可用词数显著更少。应报告分层样本量、分位数与最差脚本比值，并区分分词器分配不均与语言本身的熵差异。
6. **误区：NFKC 与大小写折叠总能提升鲁棒性。** 反例：代码标识符 `x²` 与 `x2`、化学式 `CO₂` 与 `CO2`、密码或哈希中的大小写若被折叠，语义与安全性都可能改变；NFKC 还会把部分兼容字符映射成普通字符，使往返不可逆。

失效条件：当规范化版本不同、Unicode 版本升级、控制通道由字符串拼接、某脚本在训练语料中占比过低、或模型输出被再次当作模板输入时，上述假设与指标都会失效。此时应先冻结并统一 $N$，再隔离控制与用户通道，最后在留出语料上重跑分层审计。

## 前沿与开放问题

2024 年后的代表工作主要沿两条线推进：扩大词表以改善多语言与代码压缩，以及重新审视分词对模型学习的影响。

- [The Llama 3 Herd of Models](source:llama3-2024)（技术报告，预印本，2024）使用 128K 词表的 BPE，面向多语言与代码，配合 15T token 训练；扩大词表能降低罕见脚本的 fertility，但嵌入与输出层参数随之增大，且新加入的低频 token 缺乏足够样本。其最优词表规模依赖模型与数据规模，不能直接外推到小模型。
- [Tokenization Is More Than Compression](source:tokenization-compression-2024)（EMNLP 2024，同行评议）系统比较不同分词器，指出压缩率与下游表现并非单调关系，分词边界、词表难度与训练动态共同起作用；但受控实验覆盖的模型规模与语言数量有限，跨语言结论仍需复验。
- [SentencePiece](source:sentencepiece-2018)（EMNLP 2018，同行评议）提供语言无关、空白转义、可逆编解码与字节回退接口，仍是许多多语言分词器的工程基础；其规范化选项与字节回退在现代大规模语料上的频率分布仍需重新审计。
- [Qwen2 Technical Report](source:qwen2-2024)（技术报告，预印本，2024）采用约 15 万词表的 BPE，强调多语言与代码能力；更大词表带来的稀有 token 欠训练与特殊 token 注入面如何随模型规模变化，尚无一致结论。
- [CS336: Language Modeling from Scratch](source:cs336)（课程，2025，一手材料）提供了从零实现分词器、评测与故障分析的练习，适合把本单元的审计流程落到代码。

开放问题包括：Unicode 版本升级与冻结词表如何共存；无分词器或字节级模型能否从根源消除特殊 token 注入面；低资源脚本的 bpb 目标应如何定义才算公平；特殊 token 与聊天模板的鲁棒性能否通过性质测试与差分测试系统化验证；固定算力下多语言词表配比与模型规模的联合优化仍缺乏统一结论。

## 自测与面试追问

以下为自测题与面试追问，不是企业真题；建议先独立作答，再对照要点。

1. 概念：NFC 与 NFKC 的区别是什么？各举一个会改变 token 数的例子。要点：NFC 只做规范分解与合成，保持规范等价；NFKC 做兼容分解，把全角、上标、连字等映射为普通字符，有语义损失。例：`é` 的预组合与分解形式；`ﬁ`→`fi`、`①`→`1`。
2. 推导：给定 $T$、$B$ 与 $H_{\mathrm{tok}}$，写出 bpb 并说明为何两个分词器的 PPL 不可直接比较。要点：$\operatorname{bpb}=T H_{\mathrm{tok}}/B=H_{\mathrm{tok}}/(B/T)$；PPL 等于 $2^{H_{\mathrm{tok}}}$，会随 token 粒度改变，需用字节归一化并固定规范化。
3. 计算：文本 NFC 编码为 2 个 token、共 5 字节，模型对这两个 token 的总负对数概率为 1.6 bit；NFD 编码为 3 个 token、共 6 字节，总负对数概率为 2.4 bit。分别求 bpb。要点：NFC 为 $1.6/5=0.32$，NFD 为 $2.4/6=0.40$；bpb 更高不一定说明分词器更差，还要看训练分布、词表与模型是否匹配。
4. 设计：审计一个面向多语言的聊天模型，用户可能输入 `<|im_end|>`、NBSP、零宽空格与组合字符。至少列出四项检查与对应修复。要点：成对变体编码检查规范化；普通编码后检查是否出现特殊 id；往返解码与 U+FFFD 统计；按脚本分层统计 fertility、bpb 与 $B/T$；统计死 token 与低频 token；检查模型输出被重新解析的风险。修复：统一规范化版本、普通编码隔离、结构化消息、按 id 停止生成、转义与端到端审计。
5. 开放：团队想用 256K 词表替代现有 64K 词表以改善多语言 fertility，你会追问什么？要点：固定算力还是固定 token 预算；模型规模与训练 token 数；嵌入/输出参数与显存；分层 fertility 与 bpb 而不只看均值；低频 token 欠训练与死 token；代码、数学与特殊 token 的影响；注入面与模板兼容性；留出集与可复现实验。

## 参考资料与覆盖检查

参考资料：

- [SentencePiece: A simple and language independent subword tokenizer and detokenizer for Neural Text Processing](source:sentencepiece-2018)，Kudo 与 Richardson，EMNLP 2018，同行评议。
- [Tokenization Is More Than Compression](source:tokenization-compression-2024)，Schmidt 等，EMNLP 2024，同行评议。
- [The Llama 3 Herd of Models](source:llama3-2024)，Grattafiori 等，技术报告（预印本），2024。
- [Qwen2 Technical Report](source:qwen2-2024)，Qwen 团队，技术报告（预印本），2024。
- [CS336: Language Modeling from Scratch](source:cs336)，Stanford CS336 教学团队，2025，课程（一手）。

覆盖检查：本单元覆盖了知识数据中“Unicode 规范化与空白处理需固定”“罕见/故障 token 对应异常梯度或生成退化，需要专项审计”“不同文字 fertility 差异放大推理成本与上下文占用不平等”“特殊 token 与普通文本同形或用户可控时需防护注入与模板破坏”四个要点，并补充了 bpb 与 fertility 的关系、审计算法及手算示例。边界上，本单元不重复内在指标的定义与测量细节（见 [内在指标](unit:core.token.eval.intrinsic)），不展开受控下游实验设计（见 [受控比较](unit:core.token.eval.downstream)），也不覆盖发布级工具链与完整评估协议（见 [评估协议](unit:core.token.eval.protocol)）；它聚焦异常输入、罕见 token 与特殊 token 边界上的行为与防御。

---
uid: sys.train.data.packing
kind: unit
title: "Tokenize、打包与分片格式"
description: "从 BPE 分词与 token id 存储，到变长序列装箱、文档隔离掩码、varlen 内核成本与 tokenized 分片格式，量化打包效率、显存开销与加载吞吐。"
order: 3
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

设上下文长度 $L=8{,}192$，平均文档长度只有 800 token。逐文档补齐时槽位利用率仅 $800/8192\approx9.8\%$，九成算力花在 padding 上；把多篇文档拼进一个定长序列（packing）可把利用率拉到 95% 以上。但拼接带来三个工程问题：后一篇能否看到前一篇（跨文档注意力泄漏）、位置编号如何分配、移位标签会让前一篇末 token 去预测后一篇首 token。若把文本预先转成 token id 存进分片，还会遇到词表宽度（128K 词表放不进 uint16）、分片粒度、tokenizer 版本与可观测性等问题。

本单元回答：**如何把文本变成 token 序列、把变长文档安全地装进定长训练槽位，并以 token 分片的形式供大规模训练读取。** 它向上承接 [清洗、去重与过滤管线](unit:sys.train.data.pipeline) 的干净文档，向下把 token 分片与文档隔离元数据交给 [流式加载、预取与训练确定性](unit:sys.train.data.loading)。

学完本单元，你应能：

1. 计算 padding 与 packing 的利用率与增益，说明打包后注意力 FLOPs 与掩码内存的真实变化。
2. 说明 BPE、词表大小、token id 数据类型与存储字节的关系，识别 128K 词表的宽度陷阱。
3. 写出 best-fit decreasing 装箱伪代码与复杂度，比较流式拼接与离线装箱。
4. 比较稠密掩码、varlen、位置重置与损失边界掩码的正确性与开销，并按并行度与 token 预算选择分片大小、数量与 tokenized 格式。

## 先修、直觉与格式边界

先修是 [清洗、去重与过滤管线](unit:sys.train.data.pipeline)（干净文档与 token 计数）、[分词算法](topic:core.token.algorithms)（BPE 与词表）、[序列打包、文档边界与注意力掩码](unit:core.pretrain.batch.packing)（打包等价性与位置编码理论）与 [分片、流式与 WebDataset 格式](unit:sys.hw.storage.sharding)（并行文件系统与按 rank 划分的基础）。本单元聚焦**实现与格式**：token id 布局与 dtype、装箱成本、掩码/varlen 字节开销、分片粒度与 tokenizer 溯源；打包等价性与位置外推归 [序列打包、文档边界与注意力掩码](unit:core.pretrain.batch.packing)。

直觉上，打包像把长短不一的信件装进固定信封：逐文档 padding 是每封信独占一个信封再塞空气；packing 把多封信依次装入同一信封，并用隔板（文档掩码）禁止后一封信读到前一封；位置编号像信内行号，从 1 重编更符合单封信的习惯，但**只重编号不会挡住偷看前一封**。token 分片像把信封按大小装进集装箱：箱子太大，单 rank 装不满、洗牌粒度粗、重试代价高；箱子太小，箱子数与元数据爆炸。

三个边界：① **收益要用有效 token 与注意力开销衡量**；② **存储格式与 tokenizer 绑定**，词表变了要全量重分词；③ **分片 I/O 与内容格式分属两层**：并行文件系统、对象存储与预取调度归 [存储层次与数据供给](topic:sys.hw.storage)，token 内容、打包与分片粒度归本单元；global batch 切分与续训归 [流式加载、预取与训练确定性](unit:sys.train.data.loading)，长上下文课程与 CP 归 [长上下文数据、packing 与课程](unit:sys.train.longctx.curriculum)。

## 定义、符号与假设

**定义**：tokenizer 把文本映射为词表 $V$ 上的整数序列；**打包**把文档或切块分配给容量 $L$ 的 bin，保留偏移、长度与位置重置信息；**文档隔离**保证 bin 内位置只能注意同一文档前缀，由块对角掩码或变长内核累计长度数组实现；**tokenized 分片**由头部（版本、tokenizer hash、词表、dtype、特殊 token）、索引（样本偏移/长度）与拼接 token id 数据组成。

$$
U_{\text{pad}}=\frac{\bar\ell}{L},\qquad
U_{\text{pack}}=\frac{\sum_{i=1}^{n_{\text{doc}}}\ell_i}{n_{\text{bin}}L},\qquad
\eta=\frac{U_{\text{pack}}}{U_{\text{pad}}}=\frac{n_{\text{doc}}}{n_{\text{bin}}},
$$

$$
F_{\text{dense}}\propto n_{\text{bin}}L^2,\qquad
F_{\text{varlen}}\propto\sum_{i=1}^{n_{\text{doc}}}\ell_i^2.
$$

符号：$\ell_i$ 为文档 token 长度；$n_{\text{doc}}$、$n_{\text{bin}}$ 为文档数与 bin 数；$T$ 总 token；$b$ 每 token 字节数；$V$ 词表大小；$b_m$ 掩码每元素字节；$F$ 为注意力对数（未乘头数与头维）。**假设**：因果解码器；注意力计算随序列长度二次增长；tokenizer 固定；打包除 EOS 外不改变 token 总数；稠密实现为屏蔽位置也计算打分；varlen 内核只计算文档内对。

**打包后的边界损失**：拼接序列为 $x_0,\dots,x_{L-1}$，标准移位标签让位置 $t$ 预测 $x_{t+1}$。定义

$$
m_t=\mathbf{1}\big[\text{doc}(t)=\text{doc}(t+1)\ \text{且}\ t,t+1\ \text{非 PAD}\big],\qquad
\mathcal L=\frac{\sum_{t=0}^{L-2}m_t\,\ell\big(f(x_{\le t}),x_{t+1}\big)}{\sum_{t=0}^{L-2}m_t}.
$$

若 $t$ 是文档 A 的末 token、$t+1$ 是文档 B 的首 token，则 $m_t=0$；否则模型被要求从 A 的结尾预测 B 的开头，制造不存在的依赖。

## 推导：打包利用率、注意力开销与掩码内存

### 1. 利用率与打包增益

逐文档 padding 时每篇占 $L$ 个槽位，平均利用率 $\bar\ell/L$。打包把 $n_{\text{doc}}$ 篇装进 $n_{\text{bin}}$ 个 bin；总 token 不变时 $U_{\text{pack}}=\sum_i\ell_i/(n_{\text{bin}}L)$，增益 $\eta=n_{\text{doc}}/n_{\text{bin}}$。平均 800 token、$L=8{,}192$ 时 $\eta\approx10$。上界 $U_{\text{pack}}\le1$；best-fit decreasing 对长度差异大的文档通常接近 1，但需缓冲与重排；流式顺序拼接只在最后留有残余，却可能切碎长文档。

### 2. 注意力计算：padding、打包稠密与 varlen

逐文档 padding 的注意力对数为 $n_{\text{doc}}L^2$。打包后 bin 数降为 $n_{\text{bin}}$；若只用稠密块对角掩码、内核仍对 $L^2$ 所有对打分，对数为 $n_{\text{bin}}L^2$，仅按 $\eta$ 降低，被屏蔽的跨文档对仍消耗矩阵乘与 softmax。真正按段跳过的 varlen 内核把对数降为 $\sum_i\ell_i^2$：

$$
\frac{F_{\text{packed dense}}}{F_{\text{varlen}}}
=\frac{n_{\text{bin}}L^2}{\sum_i\ell_i^2}\ge1,
\qquad
\frac{F_{\text{pad dense}}}{F_{\text{varlen}}}
=\frac{n_{\text{doc}}L^2}{\sum_i\ell_i^2}.
$$

要让打包同时省 padding 与注意力，必须用支持变长段的 FlashAttention 类内核（[Dao et al., 2022](source:flash-2022)，NeurIPS 2022，**同行评议**）或等价段内核，并正确处理段边界、位置参数与梯度。

### 3. 掩码内存与长上下文

稠密掩码按 $L^2b_m$ 增长。$L=8{,}192$ 时 $L^2=67{,}108{,}864$：布尔掩码约 64 MiB、fp16 加性掩码约 128 MiB（每 bin、每层）；$L=131{,}072$ 时布尔掩码约 16 GiB，不可能按序列物化。varlen 元数据只需 $4(n_{\text{doc}}+1)$ 字节的 `cu_seqlens`（int32），8 篇文档的 bin 仅 36 B。这是长上下文训练依赖 varlen/分块注意力的原因。

### 4. token 宽度与存储字节

token id 字节数 $b$ 必须满足 $V\le2^{8b}$：uint16 最多 65,536 个 id，uint32 可达约 42.9 亿。128K 词表有 128,000 个 token，落在 $2^{16}<V\le2^{17}$，需 17 位，uint16 存不下，常用 uint32 或打包的 3 字节编码。1T token 时 4 B/token 为 4 TB、2 B/token 为 2 TB；词表从 32K 扩到 128K 让同样 token 数的存储翻倍，还增加 embedding 参数量 $Vd_{\text{model}}$ 与输出层宽度。词表选择是压缩率、序列长度、参数量与存储宽度的联合权衡。

### 5. 预分词与在线分词成本

$$
C_{\text{tok}}^{\text{online}}=T\cdot c_{\text{tok}}\cdot E_{\text{passes}},
\qquad
C_{\text{tok}}^{\text{offline}}=T\cdot c_{\text{tok}}+I_{\text{read}}.
$$

1T token、单核 1M token/s 时 $Tc_{\text{tok}}=10^6$ CPU·秒 = 277.8 CPU·小时，128 核约 2.17 小时。若一年 20 次实验、每次 2 个 epoch，在线分词 40 轮约 11,111 CPU·小时且与 GPU 争 CPU；离线分词一次约 278 CPU·小时，另加 4 TB 存储。预分词把 tokenize 移出关键路径且更可复现，代价是 tokenizer 升级需全量重分词。

## 机制与算法：Tokenize、装箱、文档隔离与分片

### 1. 分词与样本表示

文本规范化后用字节级 BPE 等模型分词得到整数序列，附加 EOS/BOS，记录每篇文档长度；超长文档按截断/切分策略处理，切块保留原始文档 ID 以便追踪。tokenizer 的 hash、词表大小、特殊 token id 与规范化规则必须写入分片头部；换 tokenizer 意味着全量重分词与重算 token 预算、配比与分片大小。把 token id 而非原文存盘，训练时免去逐批 Python 分词；但数据不再可读，调试、审计与跨模型复用需要原始文本 ID 或回映射表。

### 2. 装箱算法

下面给出离线 best-fit decreasing（BFD）装箱的简化流程；流式实现可用有限个未满 bin 的“开放箱”近似。

```text
输入: 文档 token 序列 D（含 len 与 doc_id）, 容量 L, EOS token
输出: bins[], 每 bin 的 token ids、doc_offsets 与 lengths
1  对每篇文档: 若 len > L 则按策略截断或切块; 追加 EOS
2  按 len 降序排序 D
3  bins ← []
4  for doc in D:
5      cand ← bins 中剩余空间 ≥ len 且剩余空间最小的 bin    # best fit
6      if 找到 cand: 追加到 cand; 更新剩余空间与偏移
7      else: 新建 bin 并放入 doc
8  每个 bin 记录 doc_offsets=[[start,end],...]; 必要时 PAD 补齐到 L
9  输出 bins 与 doc_offsets（可转成 cu_seqlens）
```

复杂度：排序 $O(n\log n)$；线性扫描找 bin 为 $O(nB)$，用平衡树/堆为 $O(n\log B)$，$B$ 为 bin 数；空间 $O(n+LB)$。流式顺序拼接只需 $O(L)$ 缓冲，但可能切开长文档且不保证 bin 内文档数上限；BFD 需要全局或窗口缓冲，适合离线预打包。长文档接近 $L$ 时装箱退化为逐文档填充；超过 $L$ 时切块会丢失跨块依赖，需要与长上下文策略（整篇保留、分块记录、或单独长序列批次）配合。

### 3. 文档隔离与损失实现

隔离有三层：**稠密块对角掩码**在分数上加 $-\infty$ 屏蔽跨文档与未来位置，简单但为屏蔽付费；**varlen 内核**用 `cu_seqlens` 只算文档内因果注意力，依赖内核支持；**位置重置**为每篇文档生成从 0 开始的位置 id。位置重置只修正位置语义，**不阻断注意力**，真正隔离靠掩码或 varlen；两者都要传到每层，损失按 $m_t$ 屏蔽边界与 PAD，位置 id 在所有层一致，EOS 是否计损失要有约定。CP 下文档可能跨 rank 被切开，边界元数据要随分片传递。

### 4. tokenized 分片格式

最小 schema：`header`（格式版本、tokenizer hash、词表、dtype、特殊 token、样本数、是否预打包）；`index`（每样本 offset、length、可选 source/domain 与原始文档 ID）；`data`（拼接 token id；预打包样本记录 bin 内 start/end 或 `cu_seqlens`）。预打包 bin 让训练端零装箱、顺序确定，但绑定 $L$ 与打包策略，换长度要重新打包（不必重分词）；按需打包保留灵活性与审计，代价是训练端 CPU 装箱与随机读。header 必须写 tokenizer 与 dtype，启动时校验，避免“128K 权重加载 32K shard”的静默错误。

## 手算示例：装箱利用率、token 宽度与分片预算

**1. 8 篇文档的 BFD 装箱。** 长度 $(900,700,400,300,200,150,100,50)$，$L=1{,}024$，总 token 2,800。

- 逐文档 padding：$8\times1{,}024=8{,}192$ 槽位，$U_{\text{pad}}=2{,}800/8{,}192=34.18\%$。
- BFD 装箱：$900+100$、$700+300$、$400+200+150+50$，共 3 个 bin；$U_{\text{pack}}=2{,}800/3{,}072=91.15\%$，$\eta=8/3=2.67$；浪费 272 token（8.85%）。
- 注意力对数：$\sum\ell_i^2=1{,}625{,}000$。padding 稠密 $8\times1{,}024^2=8{,}388{,}608$（5.16 倍）；打包稠密 $3\times1{,}024^2=3{,}145{,}728$（1.94 倍）；varlen $1{,}625{,}000$。打包稠密比 padding 降 62.5%，但仍比 varlen 多 93.6%。
- 掩码内存：每 bin 布尔掩码 1 MiB，3 个 bin 为 3 MiB/层；32 层全部物化为 96 MiB（实际常按块生成或用 varlen）。varlen 元数据 $4\times(8+1)=36$ B/bin。

**2. 128K 词表的 token 宽度。** $V=128{,}000$ 落在 $2^{16}$ 与 $2^{17}$ 之间，需 17 位，uint16 溢出；uint32 每 token 4 B，1T token 为 4 TB。词表 32,000 时可用 uint16，1T token 为 2 TB：32K→128K 使同样 token 数的存储翻倍。

**3. 分片预算。** 1T token、4 B/token、共 4 TB；按 16,384 个数据并行 rank 计，每 rank 每 epoch 约 $10^{12}/16{,}384=61.0$M token = 244 MB。

| 分片大小 | 分片数 | 每片 token | 相对单 rank epoch |
| ---: | ---: | ---: | ---: |
| 4 GB | 1,000 | 1.0B | 16.4 倍 |
| 1 GB | 4,000 | 250M | 4.1 倍 |
| 256 MB | 15,625 | 64M | 1.05 倍 |
| 64 MB | 62,500 | 16M | 0.26 倍 |
| 16 MB | 250,000 | 4M | 0.066 倍 |

1 GB 分片意味着一个 rank 的整轮 epoch 只覆盖约四分之一个分片，重排粒度粗、重试要 1 GB；64 MB 分片让每 rank 每 epoch 读约 3.8 片，洗牌与重试更细，但文件数增到 62,500。分片数不必等于 rank 数：256 MB 分片（约 8,192 个 bin）正好接近一个 8,192 bin 的全局 step（67.1M token），按样本索引切读即可；分片不宜按“一 rank 一片”硬分，也不宜小到几十万片让元数据爆炸。

## 变体与比较：打包策略与分片格式

| 方案 | 槽位利用率 | 跨文档隔离 | 注意力对数 | 主要代价与风险 |
| --- | --- | --- | --- | --- |
| 逐文档 padding | 低（示例 34%） | 天然无跨文档 | $n_{\text{doc}}L^2$ | 浪费大；调试基线 |
| 拼接 + 稠密块对角掩码 | 高（示例 91%） | 掩码阻断，需每层一致 | $n_{\text{bin}}L^2$ | 掩码内存/带宽；被屏蔽对仍计算 |
| 拼接 + varlen 内核 | 高 | 内核按 `cu_seqlens` 阻断 | $\sum\ell_i^2$ | 依赖内核支持；元数据与调试复杂 |

| 存储格式 | 样本单元 | 随机访问 | 加载 CPU | 压缩/存储 | tokenizer 耦合 |
| --- | --- | --- | --- | --- | --- |
| 原始文本 JSONL/tar | 文本 | 好 | 高（在线分词） | 原文压缩率高 | 低；换 tokenizer 只重算 |
| tar/WebDataset token 文件 | 每文档 token 数组 | 顺序；可按 key | 低 | 中等 | 高；header 需校验 |
| MDS 流式分片 | token 样本 + index | 顺序 + 局部缓存 | 低 | 较好 | 高；tokenizer hash 入 header |
| 原始二进制 + offset index | 拼接 token id | O(1) 偏移 | 近零 | 压缩率通常较低 | 高；头部与 dtype 必须校验 |

没有唯一最优：训练端要省 CPU、可确定性重放，选预分词分片（二进制/MDS/Parquet 均可）；需要多模型共享原文、审计或频繁换 tokenizer，保留原始文本更灵活；多模态数据则解码与样本体积才是大头。关键是把 tokenizer hash、dtype、词表与索引写进格式，并在启动时校验。

## 常见误区、反例与失效条件

1. **误区：packing 只减少 padding，不改变计算量。** 稠密掩码下序列长度仍是 $L$，内核仍对 $L^2$ 对打分；示例中打包稠密是 varlen 文档内计算的 1.94 倍。只有 varlen/分段内核才把计算降到 $\sum\ell_i^2$；否则以为打包后长上下文自动变快，实际注意力 FLOPs 随 bin 长度平方增长。

2. **误区：重置位置编码就隔离了文档。** 位置 id 只影响位置嵌入或 RoPE 相位；因果 softmax 仍会给前一篇的 key 非零权重，除非掩码或 varlen 阻断。应掩码/varlen + 合适位置策略同时使用；只重置位置会在跨文档检索与复制任务上暴露泄漏。

3. **误区：有 EOS/BOS 就不需要边界处理，移位标签可照常跨文档。** 边界 token 只是输入符号，不会把注意力权重清零；更隐蔽的是标准损失会让文档 A 的末 token 预测文档 B 的首 token。反例：A 占位置 0–2、B 占 3–5，不移位掩码时位置 2 的目标是 B 的 BOS，损失含跨文档伪依赖。必须用 $m_t$ 把边界与 PAD 目标置零，并固定 EOS 是否计损失。

4. **误区：打包率越高越好。** 为填满 bin 任意切碎长文档会破坏文档内部依赖；一个 bin 塞入过多短文档会让单篇有效上下文仍很小；跨来源混装让按域统计损失更困难。应同时看利用率、文档完整性、每 bin 文档数与长上下文评测。

5. **误区：保存 token id 一定比原文省空间省事，或可以随便用 uint16。** 4 B/token 的未压缩 id 往往不比压缩原文小；tokenizer 升级要全量重分词且分片失效。128K 词表超过 uint16 上限 65,535，会静默截断/回绕，必须在写盘前校验 $V$ 与 dtype 并写入 header。

失效条件：tokenizer hash 不一致；EOS 缺失或重复；掩码只在第一层生效；varlen 的 `cu_seqlens` 与 offsets 不一致；长文档截断未标记；CP 在文档中间切分却未同步边界；PAD 进入损失分母；预打包换 $L$ 后未重打包；dtype 溢出；分片索引与数据长度不符。

## 2024 年后的前沿与开放问题

Tokenization Is More Than Compression（[Schmidt et al., 2024](source:tokenization-compression-2024)，EMNLP 2024，**同行评议**）说明分词对下游的影响不止于 token 数；Dolma（[Soldaini et al., 2024](source:dolma-2024)，ACL 2024，**同行评议**）公开语料与工具链，文档边界、分词与打包约定可追溯；MosaicML Streaming 文档（[MosaicML Team, 2025](source:streaming-docs)，2025，**官方文档，一手**）描述带索引的 MDS 分片与可续传流式读取；Llama 3（[Grattafiori et al., 2024](source:llama3-2024)，2024，**技术报告**）报告 15T token、128K 词表与多阶段长上下文；NSP（[Wang et al., 2026](source:nsp-2026)，2026，**预印本**）研究变长序列的嵌套序列并行。更早的 [Krell et al., 2021](source:packing-2021)（2021，**预印本**）讨论打包与跨样本污染，[FlashAttention](source:flash-2022)（NeurIPS 2022，**同行评议**）提供变长注意力内核基础。

开放问题：① 屏蔽跨文档注意力后如何按文档/域归因损失与梯度以服务配比实验；② 打包与 CP、百万 token 长上下文如何组合而不破坏边界或造成负载不均；③ 能否设计 tokenizer 感知的打包与长度课程；④ 换上下文长度时如何只重打包不重分词并保持可复现；⑤ tokenized 分片是否需跨框架统一 schema；⑥ varlen 内核在不同硬件上的效率与数值等价性。

## 自测与面试追问

以下 4 题按计算、宽度、隔离与诊断递进，用于自测而非企业真题。

**1. 计算：文档长度 $(500,400,350,300)$，$L=1{,}000$。求利用率、bin 数与注意力对数比。** 总长 1,550。padding：$1{,}550/4{,}000=38.75\%$；BFD 装箱 $500+400$、$350+300$，2 个 bin，$U_{\text{pack}}=77.5\%$，$\eta=2$。$\sum\ell_i^2=622{,}500$；padding 稠密 $4\times10^6$（6.43 倍），装箱稠密 $2\times10^6$（3.21 倍），varlen 为 622,500；打包稠密是 padding 稠密的一半，但仍比 varlen 多 2.21 倍。

**2. 宽度：词表 100,000，500B token，uint32 存多少字节？1 GB 分片多少片？8,192 rank 时每 rank 每 epoch 多少 token？** $100{,}000$ 落在 $2^{16}$ 与 $2^{17}$ 之间，需 17 位，uint32 每 token 4 B；500B × 4 B = 2 TB，1 GB 分片约 2,000 片。每 rank 每 epoch $500\text{B}/8{,}192=61.0$M token = 244 MB；一个 1 GB 分片约 250M token，约 4.1 个 rank epoch。

**3. 概念：为什么“重置位置编码”单独使用不够？打包的边界损失如何实现？** 位置 id 只改变位置嵌入/RoPE 相位，不改变因果 softmax 对前文 key 的可见性；阻断跨文档注意力必须用块对角掩码或 varlen 内核。边界损失按 $m_t=\mathbf{1}[\text{doc}(t)=\text{doc}(t+1)\ \text{且非 PAD}]$ 将跨文档与 PAD 目标置零，并固定 EOS 是否计损失。

**4. 诊断：打包利用率 98%，但长上下文验证集退化，可能原因与排查顺序？** 先查文档是否被切碎/截断或每 bin 文档过多（有效上下文仍短）；再查掩码/varlen 是否在所有层生效、`cu_seqlens`/offsets 是否一致、是否只重置位置而没隔离；检查损失边界 $m_t$、EOS 约定、PAD 分母与位置 id；CP 下检查跨 rank 文档边界；最后核对长上下文数据比例、长度课程与评测构造，并用关闭 packing、切换掩码实现、改变 bin 内文档数等消融定位。

## 参考资料

- [Soldaini et al., 2024](source:dolma-2024)：ACL 2024，**同行评议**；Dolma 开放三万亿 token 语料与处理工具链，文档边界与分词约定可追溯。
- [Krell et al., 2021](source:packing-2021)：2021，**预印本**；高效序列打包与跨样本污染问题。
- [MosaicML Team, 2025](source:streaming-docs)：2025，**官方文档（一手）**；MDS 分片、确定性洗牌与可续传流式读取。
- [Wang et al., 2026](source:nsp-2026)：2026，**预印本**；NSP 的变长序列嵌套序列并行。
- [Schmidt et al., 2024](source:tokenization-compression-2024)：EMNLP 2024，**同行评议**；分词器、压缩率与下游影响。

## 覆盖检查与边界

本单元覆盖全部 4 条要点：packing 减少 padding 与短文档拼接（利用率推导、BFD 伪代码、手算、策略表）；跨文档注意力用 mask 或位置重置隔离（定义、机制 3、误区 2–3、自测 3）；分片大小与数量影响并行读、打乱粒度与失败重试（手算 3、分片表、误区 5）；保存 token id 减少训练时 tokenize（推导 4–5、机制 1/4、格式表、误区 5）。边界：打包等价性与位置/损失理论归 [序列打包、文档边界与注意力掩码](unit:core.pretrain.batch.packing)；并行文件系统、页缓存与 WebDataset/MDS 读取语义归 [存储层次与数据供给](topic:sys.hw.storage) 与 [分片、流式与 WebDataset 格式](unit:sys.hw.storage.sharding)，这里不重复 I/O；global batch、预取与续训归 [流式加载、预取与训练确定性](unit:sys.train.data.loading)；长上下文课程与 CP 归 [长上下文数据、packing 与课程](unit:sys.train.longctx.curriculum)；域权重归 [数据配比与课程](unit:sys.train.data.mixture)，清洗归 [清洗、去重与过滤管线](unit:sys.train.data.pipeline)；MFU 归 [吞吐、MFU 与成本](topic:sys.train.efficiency)。

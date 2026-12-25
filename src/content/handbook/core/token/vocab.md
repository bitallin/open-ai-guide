---
uid: core.token.vocab
kind: topic
title: 词表、压缩率与多语言
description: 词表大小与构成如何共同决定嵌入与 softmax 成本、序列长度、跨语言公平性和特殊符号行为，并建立不依赖单一压缩率数字的比较框架。
reviewed: "2026-12-24"
status: published
---

## 模块问题与学习目标

词表不是一个可以事后随意替换的“字典”，而是模型参数、序列长度与接口契约的一部分。词表规模 $V$ 直接进入嵌入矩阵与输出 softmax 的参数和计算量；平均每个 token 覆盖的字节越多，同样文本的序列越短，注意力与 KV 缓存压力越小；但更大的词表会让尾部 token 训练不足、softmax 更贵，也会把更多长尾字符串压成模型难以泛化的整体符号。多语言场景还引入额外的不平等：以英文为中心的切分会把其他脚本拆成更多碎片，放大训练算力、上下文占用与推理费用。

本模块要回答四个相互牵连的问题：词表应多大？如何衡量压缩与序列长度？不同语言和脚本应如何分配词表？数字、代码、空白、特殊控制符与聊天模板应怎样进入词表？学完后，读者应能根据模型规模、数据量、上下文与部署语言估算词表成本，解释“压缩率更高不等于模型更好”的条件，审计特殊 token 冲突，并设计不混淆算力与 token 预算的分词器比较。

本模块只讨论词表层面的设计、成本与指标；训练 BPE/Unigram 的具体算法与可逆性在 [分词算法](topic:core.token.algorithms)，内在/下游评测协议在 [分词评估](topic:core.token.eval)，嵌入与输出权重绑定的数学在 [Token 嵌入与表示](topic:core.token.embedding)。特殊 token 作为接口契约的模型侧行为会在后训练与工具调用页面继续出现，但这里聚焦它们如何占用词表、与普通文本冲突以及如何划分数字/代码/空白。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 核心问题 | 主要内容与边界 |
| --- | --- | --- | --- |
| 1 | [词表规模与参数/算力权衡](unit:core.token.vocab.size) | $V$ 变大到底省了什么、贵了什么？ | 嵌入/输出参数 $2Vd$ 与绑定、序列长度与注意力成本、词表—模型—数据联合缩放、固定算力比较 |
| 2 | [压缩率、fertility 与序列长度](unit:core.token.vocab.compression) | 如何准确刻画“一个 token 覆盖多少内容”？ | chars/token、bytes/token、tokens/word、序列长度分布、压缩率与下游非单调、固定算力/固定 token 陷阱 |
| 3 | [多语言、文字系统与公平性](unit:core.token.vocab.multilingual) | 同一内容为何在不同语言里成本不同？ | 脚本 fertility 差异、Unicode 字节长度、英文中心词表偏差、多语言配额与 parity 指标、字节回退的边界 |
| 4 | [特殊 token、数字、代码与模板](unit:core.token.vocab.design) | 除自然语言子词外词表还要装什么？ | BOS/EOS/PAD/角色/工具符号、预留与冲突、数字切分、代码缩进与空白、聊天模板兼容性 |

四个单元从“代价模型”走向“度量”，再走向“跨语言分配”与“接口符号”。单元 1 给出参数和序列长度的基本方程，单元 2 把压缩率放进分母（字节、字符、词）并指出指标陷阱，单元 3 解释这些差异如何在语言间累积为公平性问题，单元 4 处理不遵循自然语言统计的符号：它们要么承担控制语义，要么具有与语言不同的结构（数字、代码）。四者共同回答“词表应该长什么样”，而不是只报一个词表大小。

<figure class="theory-figure">
<svg viewBox="0 0 720 190" role="img" aria-labelledby="vocab-map-title vocab-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="vocab-map-title">词表设计的四个单元</title>
<desc id="vocab-map-desc">四个单元依次为规模与参数算力、压缩率与 fertility、多语言公平性、特殊符号与模板。上方总问题为词表大小与构成如何影响成本、公平性与接口。</desc>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="30" y="60" width="148" height="66" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/><text x="42" y="87">1 规模与成本</text><text x="42" y="106" font-size="10" fill="#586779">2Vd · 序列 · 缩放律</text>
<rect x="198" y="60" width="148" height="66" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/><text x="210" y="87">2 压缩与 fertility</text><text x="210" y="106" font-size="10" fill="#586779">bytes/tok · 词/token</text>
<rect x="366" y="60" width="148" height="66" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/><text x="378" y="87">3 多语言与公平</text><text x="378" y="106" font-size="10" fill="#586779">脚本 · parity · 配额</text>
<rect x="534" y="60" width="156" height="66" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/><text x="546" y="87">4 特殊符号与模板</text><text x="546" y="106" font-size="10" fill="#586779">数字 · 代码 · 控制符</text>
</g>
<g stroke="#586779" stroke-width="1.6" marker-end="url(#vocab-arrow)"><defs><marker id="vocab-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs><path d="M178 93 H196" fill="none"/><path d="M346 93 H364" fill="none"/><path d="M514 93 H532" fill="none"/></g>
<text x="30" y="30" font-family="sans-serif" font-size="12" fill="#057465">总问题：在给定模型规模、数据与部署语言下，V 的大小与构成怎样改变总成本与行为？</text>
<text x="30" y="157" font-family="sans-serif" font-size="11" fill="#586779">成本 → 度量 → 跨语言分配 → 非语言符号；每个单元都必须回到相同算力与数据条件下的比较。</text>
</svg>
<figcaption>

图 1：词表设计从参数/序列成本出发，经过度量指标与多语言分配，最终落到数字、代码和控制符号；任何单一指标都无法代表整体质量。

</figcaption>
</figure>

## 在技术演进主线中的位置

早期神经语言模型多沿用约 3 万–5 万词表；BERT 的 WordPiece 与 GPT 的 BPE 把这一规模固化。随着多语言与代码语料进入预训练，词表扩至 10 万以上：Qwen2 约 15 万、Llama 3 约 12.8 万、Gemma 等也采用大词表，以缩短非英文与代码序列。2024 年的词表缩放律研究（Scaling Laws with Vocabulary）进一步指出，最优词表并非固定常数，而应随模型参数量与训练数据量增长——大模型能承受更大嵌入矩阵并从更短序列中获益，小模型则可能被大词表拖累。

另一条进展是评估视角的改变：早期只看词表覆盖率或平均字符/token，随后发现压缩率与下游表现并不单调（Tokenization Is More Than Compression, 2024 对多种分词器做受控比较，强调分词边界与训练预算共同影响结果）。词表设计因此从“压缩率最大化”转向联合考虑模型规模、算力预算、多语言公平与接口符号。特殊 token 也随聊天模板、工具调用与多模态占位符膨胀，预留空间、版本兼容与用户输入冲突成为部署问题。完整脉络见 [Tokenization 与表示演进主线](story:core.token)。

## 先修、关联与岗位路线

先修是 [分词算法](topic:core.token.algorithms) 与 [语言模型基础](topic:fnd.nlp.lm)：需要知道 token 序列如何进入条件概率模型，以及不同分词方式会产生不同序列长度。若对嵌入矩阵与 softmax 的参数量计算不熟，可先阅读 [Token 嵌入与表示](topic:core.token.embedding)。

| 相关主题 | 关系 | 分工 |
| --- | --- | --- |
| [分词算法](topic:core.token.algorithms) | 先修 | BPE/WordPiece/Unigram 如何构造词表；本模块不重讲合并/剪枝伪代码 |
| [分词评估](topic:core.token.eval) | 评测 | 内在指标、下游任务、协议与鲁棒性；本模块给成本与设计模型 |
| [Token 嵌入与表示](topic:core.token.embedding) | 直接关联 | $Vd$ 嵌入矩阵、输出头绑定与表示几何 |
| [模型家族](topic:core.arch.families) | 横向 | 不同家族的词表规模与配方比较 |
| [缩放律](topic:core.pretrain.scaling) | 定量关联 | 词表—模型—数据联合缩放，不能把固定 $V$ 当成最优 |

岗位路径上，本主题出现在大模型预训练工程师、数据工程师、多语言/评估与推理优化岗位中；具体阶段与掌握标准由站内路径页自动关联。数据岗需要能设计词表扫描和语言配额；预训练岗需据此估算嵌入参数与序列长度；评估岗需把 token 成本与任务表现同时报告。

## 学习路线与学习成果

**路线 A（首次系统学习）。** 按 1→2→3→4 阅读。先用 $V=32K,128K$ 与 $d=4096$ 手算绑定/不绑定嵌入参数量；再用同一段中英文文本手算 bytes/token 与 fertility；接着为 10 种语言列出脚本字节长度与预期切分；最后检查一个聊天模板中的特殊 token 是否会与普通文本冲突。

**路线 B（已有模型经验）。** 从多语言成本或特殊 token 冲突切入，回看词表规模公式与压缩率定义；对照 [分词评估](topic:core.token.eval) 的协议检查已有比较是否控制算力与数据，避免被“token 数少”误导。

**路线 C（研究入门）。** 完成 A 后重点追踪词表缩放律、压缩率与下游非单调性、多语言 parity、无分词器替代与特殊 token 安全；读论文时记录模型规模、数据量、分词器训练语料、评测语言与算力口径。

可观察学习成果：① 能写出嵌入/输出参数量并估算词表变动对总参数、序列长度与注意力成本的影响；② 能解释 chars/token、bytes/token、fertility 与 bpb 的区别，指出固定 token 预算比较的偏差；③ 能计算至少两种语言/脚本的 token 成本差异并提出配额与评估方案；④ 能识别数字、代码、空白、控制符与模板 token 的设计冲突并给出防护；⑤ 能反驳“词表越大越好”“压缩率越高下游越好”“byte fallback 解决多语言公平”等绝对化说法。

## 研究前沿与开放问题

- **词表与模型/数据的联合缩放。** 已有 2024 年预印本提出最优词表随参数量与训练 token 数增长，但系数依赖数据分布、语言混合、模型形状与训练算力；能否从少量实验外推到万亿 token 与新语言，仍需多组独立复现。
- **分词与下游能力的因果机制。** 压缩率高可能缩短序列，却也可能制造更稀疏、更难学的 token；代码、数学与形态丰富语言对边界尤其敏感。需要控制算力、数据曝光与模型规模，并同时报告 bytes 级指标。
- **多语言公平与配额。** 扩大词表、调整采样比例与采用字节回退之间如何取舍，如何定义可操作的 parity 指标，以及如何避免“为了平均压缩率”牺牲低资源语言质量，仍是开放问题。
- **特殊 token、模板与安全。** 聊天模板、工具调用和推理控制符进入词表后，用户文本与保留符号的冲突、版本升级兼容、流式解码边界都会影响系统安全；这些符号的训练充分性也会影响行为稳定性。参见 [分词评估](topic:core.token.eval) 的鲁棒性单元。
- **无分词器与动态边界。** 字节/字符级与动态分块方法试图减少固定词表的语言偏差，但在长序列成本、边界学习和超大训练规模上的证据仍有限；2024+ 后续工作正在检验其能否在经济性上竞争。

开放问题包括：① 在给定总算力、模型规模与语言组合下，是否存在可复现的最优 $V$ 与词表分配规律？② 如何把压缩、语义稳定性、多语言公平与接口安全统一为一个可验证目标？③ 词表替换对已有模型的影响能否被可靠预测？④ 特殊 token 的预留、升级与隔离应如何纳入词表训练和模型协议？这些问题分别对应单元 1–4，并在 [分词评估](topic:core.token.eval) 与 [预训练目标](topic:core.pretrain.objective) 中继续展开。

## 单元阅读顺序与检查方式

1. [词表规模与参数/算力权衡](unit:core.token.vocab.size)（order 1）——推导 $2Vd$、绑定收益与序列长度变化，说明联合缩放律的假设。
2. [压缩率、fertility 与序列长度](unit:core.token.vocab.compression)（order 2）——计算同一文本的 chars/token、bytes/token 与 tokens/word，指出指标歧义。
3. [多语言、文字系统与公平性](unit:core.token.vocab.multilingual)（order 3）——估算不同脚本的 token 成本差异，讨论配额、parity 与字节回退。
4. [特殊 token、数字、代码与模板](unit:core.token.vocab.design)（order 4）——审计一个词表中的保留符号、数字切分与模板冲突。

完成标准：独立完成单元自测与上述手算；针对一个具体模型提出“词表从 32K 扩到 128K”的成本—收益清单，并标出哪些结论需要实验验证；如果只能说“大词表压缩率高”，应回到单元 1 与 2 重做参数和序列长度计算，再阅读 [分词评估](topic:core.token.eval)。

# 「大语言模型核心」知识覆盖矩阵

> 由 `node scripts/theory-report.mjs --write-coverage` 于 2026-12-27 生成。状态以 handbook 内容文件与结构检查为准；独立审读与构建验收见 docs/core-theory/qa-log.md。

## 总览

- 领域总览：已完成
- 方向导论：7 / 7
- 主题导论：63 / 63
- 知识单元正文：277 / 277
- 正文字符数（非空白）：4,371,480
- 报告问题数：0

## 分方向覆盖

| 方向 | 主题完成 | 单元完成 | 单元总数 |
| --- | ---: | ---: | ---: |
| Transformer 与模型架构（core.arch） | 8/8 | 34/34 | 34 |
| Tokenization 与表示学习（core.token） | 5/5 | 21/21 | 21 |
| 预训练与数据（core.pretrain） | 13/13 | 58/58 | 58 |
| 后训练与对齐（core.posttrain） | 8/8 | 36/36 | 36 |
| 强化学习与大模型强化学习（core.rl） | 10/10 | 45/45 | 45 |
| 推理能力与 Test-Time Scaling（core.reasoning） | 8/8 | 33/33 | 33 |
| 多模态与生成模型（core.mm） | 11/11 | 50/50 | 50 |

## 逐主题与单元

### 注意力机制（core.arch.attention）

- 主题导论：完成（6415 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| Q/K/V 与缩放点积注意力（core.arch.attention.qkv） | complete | 9751 | 3174 |  |
| 多头注意力与头维度（core.arch.attention.multihead） | complete | 9548 | 3857 |  |
| 自注意力、交叉注意力与掩码（core.arch.attention.cross） | complete | 9883 | 4508 |  |
| MHA→MQA→GQA→MLA 的 KV 压缩路线（core.arch.attention.variants） | complete | 12085 | 4220 |  |

### 位置编码与外推（core.arch.position）

- 主题导论：完成（4439 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 绝对位置编码：正弦与可学习嵌入（core.arch.position.absolute） | complete | 12115 | 5937 |  |
| 相对位置与局部性偏置（core.arch.position.relative） | complete | 9994 | 3982 |  |
| 旋转位置编码 RoPE（core.arch.position.rope） | complete | 10593 | 4340 |  |
| 长上下文扩展与外推方法（core.arch.position.extrapolation） | complete | 10787 | 4257 |  |

### Transformer 块与归一化（core.arch.block）

- 主题导论：完成（5007 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 残差流与块结构（core.arch.block.residual） | complete | 10616 | 3537 |  |
| Post-LN、Pre-LN 与归一化稳定性（core.arch.block.norm-placement） | complete | 13691 | 5413 |  |
| LayerNorm、RMSNorm 与 QK-Norm（core.arch.block.norm-type） | complete | 19653 | 5915 |  |
| 前馈网络、激活与 SwiGLU（core.arch.block.ffn） | complete | 13478 | 5358 |  |

### 混合专家模型（MoE）（core.arch.moe）

- 主题导论：完成（3879 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 稀疏路由与门控（core.arch.moe.routing） | complete | 24762 | 10690 |  |
| 负载均衡、容量因子与路由稳定性（core.arch.moe.balance） | complete | 19983 | 9508 |  |
| 专家专化、细粒度与共享专家（core.arch.moe.experts） | complete | 9641 | 3903 |  |
| 专家并行与系统工程（core.arch.moe.parallel） | complete | 17505 | 7889 |  |
| MoE 缩放律与争议（core.arch.moe.scaling） | complete | 10265 | 4069 |  |

### 高效序列建模与长上下文架构（core.arch.efficient）

- 主题导论：完成（5380 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| FlashAttention 与 IO 感知精确注意力（core.arch.efficient.flash） | complete | 16812 | 7928 |  |
| 面向解码的 KV 缓存优化（core.arch.efficient.kv） | complete | 14858 | 7487 |  |
| 滑动窗口、局部与稀疏注意力（core.arch.efficient.sparse） | complete | 12536 | 5191 |  |
| 状态空间模型、线性注意力与循环替代（core.arch.efficient.ssm） | complete | 14659 | 7266 |  |
| 混合架构与当前取舍（core.arch.efficient.hybrid） | complete | 14363 | 6389 |  |

### 模型家族与结构设计（core.arch.families）

- 主题导论：完成（3525 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 三类主干：encoder-only、encoder-decoder、decoder-only（core.arch.families.taxonomy） | complete | 20496 | 10614 |  |
| Llama 式解码器配方（core.arch.families.llama-recipe） | complete | 14071 | 5421 |  |
| 稠密与 MoE 家族的分化（core.arch.families.dense-vs-moe） | complete | 10441 | 4722 |  |
| 设计维度与消融证据（core.arch.families.design） | complete | 12033 | 5773 |  |

### Transformer 理论与分析（core.arch.theory）

- 主题导论：完成（4966 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 表达力与计算模型（core.arch.theory.expressivity） | complete | 15809 | 8326 |  |
| 秩塌缩与深层退化（core.arch.theory.collapse） | complete | 27905 | 12420 |  |
| 归纳头、上下文学习与机理电路（core.arch.theory.circuits） | complete | 10856 | 5777 |  |
| 长度泛化、捷径与知识存储（core.arch.theory.generalization） | complete | 13823 | 8363 |  |

### 扩散语言模型与并行解码（core.arch.diffusion）

- 主题导论：完成（4904 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 离散扩散、掩码过程与训练目标（core.arch.diffusion.masking） | complete | 15673 | 7040 |  |
| 训练目标、参数化与似然界（core.arch.diffusion.objective） | complete | 22431 | 8836 |  |
| 并行解码、重掩码与块扩散（core.arch.diffusion.parallel） | complete | 13571 | 7658 |  |
| 规模化、系统与开放问题（core.arch.diffusion.scaling） | complete | 15900 | 8481 |  |

### 分词算法（core.token.algorithms）

- 主题导论：完成（6905 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| BPE 与合并式分词（core.token.algorithms.bpe） | complete | 13944 | 6843 |  |
| WordPiece 与 BERT 分词（core.token.algorithms.wordpiece） | complete | 13031 | 5395 |  |
| Unigram 语言模型分词与子词正则（core.token.algorithms.unigram） | complete | 12955 | 5216 |  |
| SentencePiece 与可逆文本处理（core.token.algorithms.sentencepiece） | complete | 12997 | 6474 |  |
| 字符、字节与无分词器探索（core.token.algorithms.boundary） | complete | 15890 | 7781 |  |

### 词表、压缩率与多语言（core.token.vocab）

- 主题导论：完成（6244 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 词表规模与参数/算力权衡（core.token.vocab.size） | complete | 21046 | 9267 |  |
| 压缩率、fertility 与序列长度（core.token.vocab.compression） | complete | 12220 | 5795 |  |
| 多语言、文字系统与公平性（core.token.vocab.multilingual） | complete | 16639 | 8519 |  |
| 特殊 token、数字、代码与模板（core.token.vocab.design） | complete | 10267 | 5329 |  |

### 嵌入、输出头与权重绑定（core.token.embedding）

- 主题导论：完成（4820 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 嵌入查找与词表矩阵（core.token.embedding.lookup） | complete | 12440 | 5547 |  |
| 权重绑定（Weight Tying）的利弊（core.token.embedding.tying） | complete | 11960 | 5864 |  |
| 输出头、logits 与 softmax（core.token.embedding.head） | complete | 15827 | 7207 |  |
| 嵌入空间、缩放与归一化（core.token.embedding.geometry） | complete | 13936 | 6362 |  |

### 分词器训练与评估（core.token.eval）

- 主题导论：完成（6141 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 内在指标：压缩率、bpb 与熵（core.token.eval.intrinsic） | complete | 13460 | 5723 |  |
| 下游影响与受控比较（core.token.eval.downstream） | complete | 14249 | 7692 |  |
| 鲁棒性、故障 token 与多语言一致性（core.token.eval.robustness） | complete | 11589 | 5325 |  |
| 评估协议与可复现工具（core.token.eval.protocol） | complete | 12252 | 5939 |  |

### 表示学习与线性表示（core.token.repr）

- 主题导论：完成（4613 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 分布式表示与上下文嵌入（core.token.repr.distributional） | complete | 10789 | 4669 |  |
| 线性表示假说与因果结构（core.token.repr.linear） | complete | 17113 | 10618 |  |
| 叠加、多义性与稀疏特征（core.token.repr.superposition） | complete | 9773 | 4687 |  |
| 表示的可解释性边界与争议（core.token.repr.limitations） | complete | 12698 | 7733 |  |

### 预训练理论基础与目标（core.pretrain.objective）

- 主题导论：完成（4997 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 自回归语言建模（core.pretrain.objective.ar） | complete | 14302 | 5993 |  |
| 掩码语言模型与去噪目标（core.pretrain.objective.masked） | complete | 24047 | 13313 |  |
| 目标比较与 decoder-only 收敛（core.pretrain.objective.comparison） | complete | 20352 | 11748 |  |
| 填充中间（FIM）与多 token 预测（core.pretrain.objective.fim） | complete | 12242 | 4930 |  |

### 数据来源与分布（core.pretrain.sources）

- 主题导论：完成（4593 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 网页语料：Common Crawl 的清洗与分层（core.pretrain.sources.web） | complete | 11016 | 6620 |  |
| 书籍、百科、学术与代码等来源（core.pretrain.sources.curated） | complete | 12426 | 5581 |  |
| 规模、token 计数与组成审计（core.pretrain.sources.scale） | complete | 11706 | 5993 |  |
| 许可、版权与数据治理（core.pretrain.sources.legality） | complete | 8467 | 5270 |  |
| 数据溯源、许可兼容与监管证据链（core.pretrain.sources.provenance） | complete | 9696 | 5184 |  |

### 数据清洗与质量控制（core.pretrain.quality）

- 主题导论：完成（4498 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 启发式过滤：语言、长度、符号与模板（core.pretrain.quality.heuristics） | complete | 15082 | 7747 |  |
| 正文抽取、格式规范化与内容保真（core.pretrain.quality.extraction） | complete | 19647 | 10442 |  |
| 模型化质量分类器与教育价值（core.pretrain.quality.classifiers） | complete | 17854 | 9277 |  |
| 质量—多样性权衡与消融（core.pretrain.quality.tradeoff） | complete | 18773 | 10072 |  |

### 去重、污染与隐私（core.pretrain.dedup）

- 主题导论：完成（4393 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 精确去重、近重复与 MinHash/LSH（core.pretrain.dedup.methods） | complete | 10597 | 5296 |  |
| 基准污染检测与防护（core.pretrain.dedup.contamination） | complete | 12303 | 6671 |  |
| 记忆、提取攻击与成员推断（core.pretrain.dedup.privacy） | complete | 11517 | 6876 |  |
| 去重与审计流水线（core.pretrain.dedup.pipeline） | complete | 9600 | 4659 |  |

### 数据选择、配比与课程（core.pretrain.mixture）

- 主题导论：完成（5258 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 领域权重与混合规律（core.pretrain.mixture.weights） | complete | 12642 | 6390 |  |
| 数据选择与重要性重采样（core.pretrain.mixture.selection） | complete | 11061 | 5822 |  |
| 课程、数据顺序与阶段训练（core.pretrain.mixture.curriculum） | complete | 11534 | 5922 |  |
| 退火、冷却与配比调度（core.pretrain.mixture.annealing） | complete | 13794 | 7170 |  |
| 数据归因、影响函数与配比反事实（core.pretrain.mixture.attribution） | complete | 9944 | 4335 |  |

### Scaling Laws（core.pretrain.scaling）

- 主题导论：完成（5524 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| Kaplan 幂律与早期缩放规范（core.pretrain.scaling.kaplan） | complete | 17240 | 8792 |  |
| Chinchilla 与计算最优配比（core.pretrain.scaling.chinchilla） | complete | 15622 | 7423 |  |
| 超越固定预算：训练日程、过训练与推理最优（core.pretrain.scaling.horizon） | complete | 10180 | 4551 |  |
| 数据受限缩放与重复训练（core.pretrain.scaling.data-constrained） | complete | 13462 | 6724 |  |
| MoE 缩放、其他维度与后续修正争议（core.pretrain.scaling.corrections） | complete | 8163 | 2688 |  |

### 训练优化与稳定性（core.pretrain.optim）

- 主题导论：完成（5413 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| Adam、AdamW 与低显存优化器（core.pretrain.optim.optimizers） | complete | 15720 | 6002 |  |
| 学习率调度：warmup、cosine 与 WSD（core.pretrain.optim.schedules） | complete | 14722 | 7398 |  |
| 批大小、学习率与临界批大小（core.pretrain.optim.batch-lr） | complete | 9675 | 3717 |  |
| 稳定性：梯度裁剪、归一化与 loss spike（core.pretrain.optim.stability） | complete | 10581 | 4507 |  |
| 混合精度、显存与数值格式（core.pretrain.optim.precision） | complete | 17164 | 9026 |  |

### 训练样本组织（core.pretrain.batch）

- 主题导论：完成（4946 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 批大小、梯度累积与 microbatch（core.pretrain.batch.composition） | complete | 20019 | 9422 |  |
| 序列打包、文档边界与注意力掩码（core.pretrain.batch.packing） | complete | 9724 | 4710 |  |
| 截断、切分与长文本策略（core.pretrain.batch.truncation） | complete | 16189 | 9254 |  |
| 数据顺序、采样与可复现性（core.pretrain.batch.ordering） | complete | 10244 | 4968 |  |

### 合成数据（core.pretrain.synthetic）

- 主题导论：完成（5618 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 为什么使用合成数据：规模、难度与分布控制（core.pretrain.synthetic.motivation） | complete | 17273 | 8973 |  |
| 生成流水线：指令、自训练与过滤（core.pretrain.synthetic.pipelines） | complete | 7712 | 3406 |  |
| 模型崩溃、自消费与尾部丢失（core.pretrain.synthetic.risks） | complete | 16683 | 9145 |  |
| 收益证据、局限与小规模争议（core.pretrain.synthetic.evidence） | complete | 16001 | 7734 |  |
| 前沿：蒸馏、验证与程序化生成（core.pretrain.synthetic.frontier） | complete | 21352 | 10568 |  |

### 持续预训练与 Mid-training（core.pretrain.midtrain）

- 主题导论：完成（5493 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 定位与阶段划分（core.pretrain.midtrain.definition） | complete | 16565 | 9374 |  |
| 长上下文 mid-training（core.pretrain.midtrain.longctx） | complete | 15346 | 9058 |  |
| 退火、数据混合与领域适应（core.pretrain.midtrain.annealing） | complete | 18666 | 9070 |  |
| 目标与数据形态：FIM、合成与推理（core.pretrain.midtrain.objectives） | complete | 19182 | 9593 |  |
| 证据、遗忘与评测挑战（core.pretrain.midtrain.evidence） | complete | 23699 | 12188 |  |

### 预训练评估与科学方法（core.pretrain.eval）

- 主题导论：完成（4730 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 损失、困惑度与跨分词器比较（core.pretrain.eval.loss） | complete | 24308 | 11505 |  |
| 基座基准、少样本与生成评测（core.pretrain.eval.benchmarks） | complete | 22030 | 11910 |  |
| 方法学：突现、污染与指标选择（core.pretrain.eval.methodology） | complete | 13091 | 7075 |  |
| 可复现预训练科学与开放模型（core.pretrain.eval.science） | complete | 14350 | 8550 |  |

### 经典模型与技术报告（core.pretrain.reports）

- 主题导论：完成（4204 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 早期规模化报告：GPT-3、Gopher、PaLM、Chinchilla（core.pretrain.reports.early） | complete | 17895 | 8584 |  |
| 开放模型报告：Llama、Qwen、Gemma、Mistral、Phi（core.pretrain.reports.open） | complete | 11519 | 5158 |  |
| MoE 与前沿开放模型：DeepSeek、Qwen3、Gemma 3（core.pretrain.reports.moe） | complete | 16633 | 8838 |  |
| 如何阅读技术报告：披露、口径与可复现性（core.pretrain.reports.critique） | complete | 14106 | 7269 |  |

### 前沿研究与开放问题（core.pretrain.frontier）

- 主题导论：完成（5344 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 数据墙、重复与合成数据的可持续性（core.pretrain.frontier.data-wall） | complete | 8671 | 3498 |  |
| 精度、稀疏与推理感知的规模化（core.pretrain.frontier.efficiency） | complete | 17565 | 9896 |  |
| 可预测性、评测与方法学（core.pretrain.frontier.science） | complete | 18082 | 8992 |  |
| 2025–2026 开放问题与争议（core.pretrain.frontier.open-questions） | complete | 16248 | 10044 |  |

### 监督微调与指令数据（core.posttrain.sft）

- 主题导论：完成（5415 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 指令微调的目标与样本格式（core.posttrain.sft.objective） | complete | 9642 | 5250 |  |
| 指令数据的构造：人工示范、模板与合成（core.posttrain.sft.data） | complete | 12670 | 7246 |  |
| 数据规模与质量：多任务定标到 LIMA 假说（core.posttrain.sft.scaling） | complete | 18894 | 12817 |  |
| 训练配方与多阶段衔接（core.posttrain.sft.recipe） | complete | 11047 | 4679 |  |
| 人工数据运营：标注规范、质控统计与 RL 轨迹（core.posttrain.sft.annotation） | complete | 12517 | 6582 |  |

### 奖励建模与偏好数据（core.posttrain.reward）

- 主题导论：完成（4816 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 偏好数据的采集与标注（core.posttrain.reward.pref） | complete | 20535 | 12468 |  |
| Bradley–Terry 与偏好损失（core.posttrain.reward.bt） | complete | 15759 | 7980 |  |
| 奖励模型结构与训练细节（core.posttrain.reward.model） | complete | 23377 | 14156 |  |
| 奖励过优化、代理失配与 Goodhart（core.posttrain.reward.overopt） | complete | 21575 | 11857 |  |

### RLHF 与 RLAIF（core.posttrain.rlhf）

- 主题导论：完成（5193 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 三阶段流水线与 KL 约束目标（core.posttrain.rlhf.pipeline） | complete | 19385 | 9882 |  |
| 在语言模型上实现 PPO 的细节（core.posttrain.rlhf.ppo） | complete | 14672 | 6250 |  |
| RLAIF 与宪法式 AI 反馈（core.posttrain.rlhf.rlaif） | complete | 15488 | 8100 |  |
| 工程实践、稳定性与开源配方（core.posttrain.rlhf.practice） | complete | 17563 | 8457 |  |

### 直接偏好优化（core.posttrain.dpo）

- 主题导论：完成（4871 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 从 KL 正则 RLHF 到 DPO 的闭式推导（core.posttrain.dpo.derivation） | complete | 10217 | 3729 |  |
| 损失变体：IPO、KTO、ORPO 与 SimPO（core.posttrain.dpo.family） | complete | 7971 | 2573 |  |
| 在线、迭代与自博弈变体（core.posttrain.dpo.variants） | complete | 14983 | 7216 |  |
| 训练细节、偏置与取舍（core.posttrain.dpo.practice） | complete | 18432 | 10164 |  |

### 参数高效微调与蒸馏（core.posttrain.peft）

- 主题导论：完成（4975 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 适配器与低秩分解：LoRA 机制（core.posttrain.peft.lora） | complete | 15319 | 7895 |  |
| 量化微调与显存预算（core.posttrain.peft.qlora） | complete | 16898 | 8830 |  |
| 知识蒸馏与合成监督（core.posttrain.peft.distill） | complete | 10698 | 5476 |  |
| 方法选择、复用与代价（core.posttrain.peft.tradeoff） | complete | 16474 | 8771 |  |
| 模型合并与权重空间迁移（core.posttrain.peft.merging） | complete | 9942 | 4838 |  |

### 对齐理论与规范（core.posttrain.theory）

- 主题导论：完成（5491 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 对齐问题的层次：外部对齐与内部对齐（core.posttrain.theory.problem） | complete | 16645 | 9448 |  |
| 偏好学习理论与可辨识性（core.posttrain.theory.preference） | complete | 13603 | 6056 |  |
| 可扩展监督：debate、弱到强与递归分解（core.posttrain.theory.oversight） | complete | 18468 | 11435 |  |
| 规范、宪法与治理张力（core.posttrain.theory.normative） | complete | 14625 | 8060 |  |

### 行为控制与安全后训练（core.posttrain.behavior）

- 主题导论：完成（5803 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 安全对齐数据与训练流程（core.posttrain.behavior.safety） | complete | 8826 | 4282 |  |
| 过度拒答与安全—有用性边界（core.posttrain.behavior.overrefusal） | complete | 15694 | 8091 |  |
| 越狱机制与对抗韧性（core.posttrain.behavior.jailbreak） | complete | 19114 | 10765 |  |
| 推理式安全与可控干预（core.posttrain.behavior.control） | complete | 19973 | 11263 |  |
| 角色、谄媚与行为副作用（core.posttrain.behavior.persona） | complete | 9398 | 4950 |  |

### 后训练评估与能力回退（core.posttrain.eval）

- 主题导论：完成（5551 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 评估维度：能力、指令遵循、安全与校准（core.posttrain.eval.axes） | complete | 19501 | 10576 |  |
| 能力回退、对齐税与灾难性遗忘（core.posttrain.eval.regression） | complete | 15603 | 7755 |  |
| 人评、LLM-as-a-Judge 与基准（core.posttrain.eval.methods） | complete | 11918 | 5765 |  |
| 后训练实验协议与配方消融（core.posttrain.eval.protocol） | complete | 11576 | 4848 |  |
| 可塑性—稳定性权衡与持续后训练（core.posttrain.eval.continual） | complete | 10335 | 4848 |  |

### 强化学习基础（core.rl.foundations）

- 主题导论：完成（5100 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| MDP、回报与马尔可夫性（core.rl.foundations.mdp） | complete | 18127 | 9784 |  |
| Bellman 方程与最优性（core.rl.foundations.bellman） | complete | 14047 | 4546 |  |
| 值迭代与策略迭代（core.rl.foundations.dp） | complete | 19965 | 7738 |  |
| 蒙特卡洛、TD 与探索基础（core.rl.foundations.mc-td） | complete | 26074 | 10892 |  |

### 策略梯度与 Actor-Critic（core.rl.policy-gradient）

- 主题导论：完成（5072 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| REINFORCE 与策略梯度定理（core.rl.policy-gradient.reinforce） | complete | 16672 | 7440 |  |
| Actor-Critic 与优势函数（core.rl.policy-gradient.actor-critic） | complete | 27403 | 13079 |  |
| GAE 与偏差-方差权衡（core.rl.policy-gradient.gae） | complete | 19360 | 7384 |  |
| 方差缩减与重要性采样（core.rl.policy-gradient.variance） | complete | 9017 | 3420 |  |

### 经典深度 RL 算法（core.rl.algorithms）

- 主题导论：完成（4188 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| DQN 与值函数近似家族（core.rl.algorithms.dqn） | complete | 20082 | 10100 |  |
| TRPO：信任域与单调改进（core.rl.algorithms.trpo） | complete | 13360 | 4916 |  |
| PPO：裁剪目标与实现细节（core.rl.algorithms.ppo） | complete | 22645 | 10130 |  |
| 连续控制：DDPG、TD3 与 SAC（core.rl.algorithms.offpolicy-cont） | complete | 23810 | 11061 |  |

### 离线 RL 与模仿学习（core.rl.offline）

- 主题导论：完成（4785 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 离线 RL 的问题设定与分布偏移（core.rl.offline.problem） | complete | 15328 | 7273 |  |
| 模仿学习：BC、DAgger 与 GAIL（core.rl.offline.imitation） | complete | 18908 | 9978 |  |
| 保守值方法：BCQ、CQL、IQL 与 AWAC（core.rl.offline.value） | complete | 17430 | 7296 |  |
| 序列建模与偏好优化视角（core.rl.offline.sequence） | complete | 17659 | 8075 |  |
| 离线策略评估：IPS、双重稳健与置信区间（core.rl.offline.ope） | complete | 9236 | 4016 |  |

### RLHF 的强化学习视角（core.rl.llm-rl）

- 主题导论：完成（4450 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 把生成过程写成 MDP/bandit（core.rl.llm-rl.mdp） | complete | 12625 | 5273 |  |
| KL 正则目标与奖励塑形（core.rl.llm-rl.objective） | complete | 11487 | 4157 |  |
| 策略梯度实现：PPO、critic 与优势（core.rl.llm-rl.pg） | complete | 18246 | 6653 |  |
| LLM RL 的特有困难（core.rl.llm-rl.challenges） | complete | 16043 | 8785 |  |

### 可验证奖励强化学习（core.rl.rlvr）

- 主题导论：完成（4319 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 验证器与奖励设计：规则、测试与格式（core.rl.rlvr.reward） | complete | 15949 | 7166 |  |
| ORM 与 PRM：结果监督 vs 过程监督（core.rl.rlvr.orm-prm） | complete | 12585 | 6746 |  |
| 训练动力学：长度、熵与能力边界（core.rl.rlvr.dynamics） | complete | 13200 | 7200 |  |
| 前沿进展、争议与开放问题（core.rl.rlvr.frontier） | complete | 13303 | 6969 |  |

### 策略优化算法家族（core.rl.policy-opt）

- 主题导论：完成（4323 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| GRPO：组内相对优势与无 critic 目标（core.rl.policy-opt.grpo） | complete | 20902 | 9374 |  |
| 裁剪、KL 与损失归一化的设计空间（core.rl.policy-opt.clip） | complete | 19723 | 8635 |  |
| 序列级比值：GSPO 与 off-policy 稳定性（core.rl.policy-opt.gspo） | complete | 22261 | 9825 |  |
| DAPO、Dr. GRPO、Flat-RLVR 等改进路线（core.rl.policy-opt.variants） | complete | 16450 | 7005 |  |

### 信用分配、探索与多轮 RL（core.rl.credit）

- 主题导论：完成（3845 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 稀疏奖励下的信用分配（core.rl.credit.assignment） | complete | 9653 | 3839 |  |
| 探索策略：从 ε-greedy 到新颖性驱动（core.rl.credit.exploration） | complete | 12959 | 5747 |  |
| 多轮对话与工具调用的信用分配（core.rl.credit.multiturn） | complete | 15491 | 7767 |  |
| 长程任务、过程奖励与稳定训练（core.rl.credit.longhorizon） | complete | 13657 | 6772 |  |

### Agentic RL 与环境（core.rl.agentic）

- 主题导论：完成（4646 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 环境设计：工具、沙箱与可验证反馈（core.rl.agentic.env） | complete | 11320 | 5367 |  |
| 多轮轨迹采样与训练循环（core.rl.agentic.rollout） | complete | 12471 | 5894 |  |
| 代表工作：搜索、代码与工具使用（core.rl.agentic.cases） | complete | 14942 | 8842 |  |
| 基础设施、安全与成本（core.rl.agentic.infra） | complete | 10670 | 4568 |  |
| 环境规模化：任务生成、难度课程与质量审计（core.rl.agentic.scaling） | complete | 8751 | 4895 |  |

### RL 理论、方差与稳定性（core.rl.theory）

- 主题导论：完成（5519 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 策略梯度估计：偏差、方差与函数逼近（core.rl.theory.estimator） | complete | 21062 | 9776 |  |
| 训练稳定性：KL、裁剪、熵与长度（core.rl.theory.stability） | complete | 17946 | 7587 |  |
| 奖励失配与优化边界（core.rl.theory.mismatch） | complete | 9108 | 4317 |  |
| LLM RL 的开放理论问题（core.rl.theory.open） | complete | 17866 | 8748 |  |
| 约束 RL、安全探索与风险敏感目标（core.rl.theory.cmdp） | complete | 9937 | 4665 |  |
| RL 扩展律与计算预算分配（core.rl.theory.scaling） | complete | 9962 | 4862 |  |
| RL 泛化、多样性与能力边界（core.rl.theory.generalization） | complete | 13655 | 5746 |  |

### 思维链与提示式推理（core.reasoning.cot）

- 主题导论：完成（5016 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 少样本思维链与规模涌现（core.reasoning.cot.few-shot） | complete | 14688 | 8656 |  |
| 零样本思维链与触发提示（core.reasoning.cot.zero-shot） | complete | 15066 | 8670 |  |
| 分解式、计划式与自问自答提示（core.reasoning.cot.structured） | complete | 17900 | 11000 |  |
| 收益条件、成本与解释性争议（core.reasoning.cot.conditions） | complete | 21870 | 14048 |  |

### 采样、搜索与自洽（core.reasoning.search）

- 主题导论：完成（4830 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 自洽性采样与多数投票（core.reasoning.search.self-consistency） | complete | 21497 | 12752 |  |
| 思维树与前瞻搜索（core.reasoning.search.tree） | complete | 16308 | 10323 |  |
| Best-of-N 与验证器重排序（core.reasoning.search.best-of-n） | complete | 12705 | 7105 |  |
| 搜索预算与计算最优分配（core.reasoning.search.budget） | complete | 21421 | 12937 |  |

### 过程监督与结果监督（core.reasoning.supervision）

- 主题导论：完成（4059 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 结果监督与最终答案验证器（core.reasoning.supervision.orm） | complete | 15516 | 9177 |  |
| 过程监督与步骤级奖励（core.reasoning.supervision.prm） | complete | 13466 | 7549 |  |
| 自动过程标注与无监督 PRM（core.reasoning.supervision.auto） | complete | 17370 | 9023 |  |
| PRM 与 ORM 的取舍与评测陷阱（core.reasoning.supervision.compare） | complete | 16551 | 9070 |  |

### 推理强化学习（core.reasoning.rl）

- 主题导论：完成（3979 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| STaR、RFT 与拒绝采样自训练（core.reasoning.rl.self-training） | complete | 8391 | 3652 |  |
| 可验证奖励与 R1-Zero（core.reasoning.rl.rlvr） | complete | 13459 | 7090 |  |
| 长思维链、冷启动与长度塑造（core.reasoning.rl.longcot） | complete | 17804 | 10255 |  |
| 奖励设计、泛化与验证边界（core.reasoning.rl.limits） | complete | 8090 | 3951 |  |

### Test-Time Scaling（core.reasoning.tts）

- 主题导论：完成（4303 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 推理时扩展的两条轴与计算最优（core.reasoning.tts.axes） | complete | 20503 | 8414 |  |
| pass@k、maj@k 与采样覆盖（core.reasoning.tts.passmaj） | complete | 16324 | 7998 |  |
| 长思维链与 budget forcing（core.reasoning.tts.longcot） | complete | 12405 | 5875 |  |
| 过度思考、效率与能力边界（core.reasoning.tts.overthink） | complete | 12322 | 7075 |  |
| 测试时扩展律与计算最优分配（core.reasoning.tts.scaling） | complete | 10597 | 4853 |  |

### 验证器与自我修正（core.reasoning.verifier）

- 主题导论：完成（3946 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 验证器作为选择与早停信号（core.reasoning.verifier.reward） | complete | 15469 | 8412 |  |
| 内在自我修正与 Self-Refine/Reflexion（core.reasoning.verifier.intrinsic） | complete | 12673 | 6258 |  |
| 内在自我修正的边界（core.reasoning.verifier.limit） | complete | 16288 | 9726 |  |
| Critic 模型与可扩展监督（core.reasoning.verifier.critic） | complete | 13221 | 6656 |  |

### 推理边界与忠实性（core.reasoning.limits）

- 主题导论：完成（3719 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| CoT 忠实性的测量与证据（core.reasoning.limits.faithful） | complete | 10919 | 6254 |  |
| 推理还是背诵：反事实与分布依赖（core.reasoning.limits.reciting） | complete | 19203 | 10033 |  |
| 组合深度与复杂度崩溃（core.reasoning.limits.composition） | complete | 10350 | 3649 |  |
| 不忠实推理的安全与监控含义（core.reasoning.limits.monitor） | complete | 12978 | 7991 |  |

### 程序执行与工具增强推理（core.reasoning.tools）

- 主题导论：完成（3836 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 程序化思维与 PAL（core.reasoning.tools.pot） | complete | 9441 | 4150 |  |
| ReAct 与 Toolformer 的行动学习（core.reasoning.tools.react） | complete | 16931 | 8477 |  |
| 工具集成推理代理（ToRA/MathCoder）（core.reasoning.tools.tora） | complete | 12914 | 6796 |  |
| 搜索增强、解释器与工具安全（core.reasoning.tools.search） | complete | 18021 | 10382 |  |

### 视觉表征与编码（core.mm.vision）

- 主题导论：完成（4382 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| ViT：图像切块与 Transformer 主干（core.mm.vision.vit） | complete | 16946 | 8257 |  |
| 动态分辨率与任意纵横比（core.mm.vision.resolution） | complete | 21457 | 11685 |  |
| 寄存器 token 与视觉伪影（core.mm.vision.registers） | complete | 18989 | 10311 |  |
| 视觉 token 预算与编码器接口（core.mm.vision.tokens） | complete | 21580 | 11433 |  |
| 视觉 token 压缩与多模态推理效率（core.mm.vision.compress） | complete | 9573 | 4218 |  |

### 对比学习与跨模态对齐（core.mm.alignment）

- 主题导论：完成（3975 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| CLIP：双编码器与 InfoNCE（core.mm.alignment.clip） | complete | 8584 | 3406 |  |
| ALIGN：噪声数据的规模化（core.mm.alignment.align） | complete | 11079 | 5525 |  |
| SigLIP：sigmoid 损失与编码器演进（core.mm.alignment.siglip） | complete | 12718 | 5939 |  |
| 对比对齐的局限与生成式替代（core.mm.alignment.limits） | complete | 20331 | 10960 |  |

### 视觉语言模型（core.mm.vlm）

- 主题导论：完成（4535 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 连接视觉与语言的架构谱系（core.mm.vlm.arch） | complete | 22275 | 12568 |  |
| 视觉指令微调与开源基线（core.mm.vlm.instruct） | complete | 16133 | 8425 |  |
| 高分辨率、原生多模态与任意输入（core.mm.vlm.frontier） | complete | 16894 | 7772 |  |
| 数据配方、对齐与幻觉权衡（core.mm.vlm.challenges） | complete | 16877 | 8496 |  |
| 多模态数据配方与训练阶段：图文对、交错语料、合成描述与配比（core.mm.vlm.data） | complete | 7926 | 4279 |  |

### 语音与音频模型（core.mm.audio）

- 主题导论：完成（4031 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| Whisper 与大规模弱监督语音识别（core.mm.audio.asr） | complete | 13689 | 7680 |  |
| 神经音频编解码与语音生成（core.mm.audio.codec） | complete | 18426 | 9736 |  |
| 音频语言模型与统一理解（core.mm.audio.llm） | complete | 6769 | 1837 |  |
| 流式、全双工与实时语音对话（core.mm.audio.realtime） | complete | 16830 | 9109 |  |

### 视频理解与生成（core.mm.video）

- 主题导论：完成（4226 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 视频表征与长视频理解（core.mm.video.understand） | complete | 19561 | 10349 |  |
| 时空扩散与潜空间视频生成（core.mm.video.diffusion） | complete | 14932 | 6749 |  |
| 自回归离散 token 与 Sora 路线（core.mm.video.ar） | complete | 19248 | 9208 |  |
| 视频生成评估与一致性（core.mm.video.eval） | complete | 19022 | 10760 |  |
| 长视频生成、可控性与世界模型：时空一致性、记忆与交互式模拟（core.mm.video.world） | complete | 8233 | 4327 |  |

### 扩散、流匹配与生成模型（core.mm.generation）

- 主题导论：完成（4804 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| DDPM：前向加噪与反向去噪（core.mm.generation.ddpm） | complete | 13079 | 4140 |  |
| 潜空间扩散、条件注入与 CFG（core.mm.generation.ldm） | complete | 10934 | 5018 |  |
| DiT、扩展规律与 MMDiT（core.mm.generation.dit） | complete | 18825 | 9208 |  |
| 流匹配、Rectified Flow 与少步生成（core.mm.generation.flow） | complete | 13750 | 5478 |  |
| 生成模型的 RL 微调：奖励加权、DPO 与策略梯度（core.mm.generation.rlft） | complete | 10539 | 4731 |  |

### 统一多模态与任意到任意（core.mm.unified）

- 主题导论：完成（4289 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 离散 token 与早期融合（core.mm.unified.discrete） | complete | 16591 | 8395 |  |
| 解耦编码与混合训练目标（core.mm.unified.hybrid） | complete | 13885 | 6898 |  |
| 模块化任意到任意与原生全模态（core.mm.unified.anytoany） | complete | 8429 | 4591 |  |
| 统一架构的权衡与评测难题（core.mm.unified.tensions） | complete | 8043 | 4530 |  |
| 统一多模态模型的强化学习：理解 RLVR、生成偏好优化与统一奖励（core.mm.unified.rl） | complete | 8310 | 4161 |  |

### 具身智能与端侧模型（core.mm.embodied）

- 主题导论：完成（3292 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 视觉-语言-动作模型范式（core.mm.embodied.vla） | complete | 15711 | 8942 |  |
| 机器人数据、跨形态与泛化（core.mm.embodied.data） | complete | 7430 | 4358 |  |
| 端侧与手机端多模态模型（core.mm.embodied.edge） | complete | 7877 | 3838 |  |
| 实时控制、安全与评测挑战（core.mm.embodied.challenges） | complete | 17526 | 9230 |  |
| 生成式动作策略：扩散、ACT 与流匹配（core.mm.embodied.policy） | complete | 7661 | 3725 |  |
| 灵巧操作、触觉与接触丰富控制（core.mm.embodied.contact） | complete | 7485 | 4123 |  |
| 腿足运动、全身控制与移动操作（core.mm.embodied.locomotion） | complete | 7908 | 4078 |  |

### 机器人物理控制、世界模型与安全（core.mm.robot）

- 主题导论：完成（3034 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 具身世界模型、预测与规划（core.mm.robot.world） | complete | 8980 | 4265 |  |
| Sim-to-Real：系统辨识、域随机化与数字孪生（core.mm.robot.sim2real） | complete | 9298 | 4521 |  |
| 物理安全、约束控制与人机协作（core.mm.robot.safety） | complete | 9147 | 4312 |  |

### 多模态评估、偏差与安全（core.mm.eval）

- 主题导论：完成（3844 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 综合能力基准与评测设计（core.mm.eval.bench） | complete | 6834 | 3808 |  |
| 物体幻觉与视觉错觉诊断（core.mm.eval.halluc） | complete | 16549 | 8826 |  |
| 偏差、公平与分布失衡（core.mm.eval.bias） | complete | 14743 | 7944 |  |
| 多模态安全、越狱与评估陷阱（core.mm.eval.safety） | complete | 15576 | 8266 |  |

### 3D 视觉、几何重建与空间场景（core.mm.3d）

- 主题导论：完成（2710 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 多视图几何、相机模型与机器人标定（core.mm.3d.geometry） | complete | 7438 | 3711 |  |
| 深度估计、位姿跟踪、SLAM 与占用地图（core.mm.3d.slam） | complete | 7971 | 3960 |  |
| 场景表示、开放词汇三维感知与仿真就绪资产（core.mm.3d.scene） | complete | 8155 | 4129 |  |


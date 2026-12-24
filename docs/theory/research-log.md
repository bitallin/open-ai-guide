# 基础理论领域调研记录（Research Log）

调研日期：2026-12-23。范围：`foundations` 领域 5 个方向。方法：先审查既有知识树与单元要点，再对照高校课程、经典教材、权威综述、原始论文与 2024–2026 年会议/预印本进行缺口分析；所有新增数值或前沿结论均以 `src/data/knowledge/sources.json` 中已核验条目为依据。详细逐方向报告见 `docs/theory/research/fnd.{math,ml,dl,nlp,eng}.md`。

## 1. 总体结论

- 既有目录（5 方向、24 主题、98 单元）覆盖了教材主干，但在**高维概率、扩散模型、深度学习理论、因果/分布偏移、NLP 形式语义与文本分类、系统数值性能**等方向存在结构性盲区，且部分单元的知识点归属重叠（如 BPE 同时出现在词表示与 tokenization、LSA 同时出现在词向量与主题模型、HMM/CRF 同时在 ML 与 NLP）。
- 调研后知识树扩展为 **5 个方向、34 个主题、155 个知识单元**（含 NLP 语义单元拆分与 math 高阶单元补充）。新增 10 个主题、57 个单元，并对 10 余个既有主题进行范围收窄或要点重写。
- 全部新增/修改已通过 `validateKnowledge()`（ID 唯一、先修无环、引用完整、来源被使用、路径覆盖）与 `scripts/knowledge-report.mjs` 校验。

## 2. 数学基础（fnd.math）

报告：`docs/theory/research/fnd.math.md`。

- **修正项**：区分 VJP（反向模式，向量–Jacobian 积）与 JVP（前向模式，Jacobian–向量积）；把“概率集中”从概率主题拆分为高维概率中的集中不等式；把高维投影拆为 `projection`（投影几何）与 `regression`（高维回归）；补充矩阵/算子/对偶范数、PSD 锥、张量运算、随机微积分与信息几何；精确化 JS 散度、DPI、困惑度、MAP 与 KKT 条件表述。
- **新增主题**：`fnd.math.highdim`（高维概率与随机矩阵，5 单元：concentration、geometry、random-matrix、projection、regression）。
- **新增单元**：线性代数 `tensor-ops`；信息论 `geometry`（统计流形、Fisher、自然梯度）；概率论 `stochastic`（随机过程/随机微积分基础）。
- **前沿跟踪（2024–2026）**：随机矩阵在大模型上下文学习、灾难性遗忘与权重谱分析中的应用（如自由概率分解、谱边工作）；LoRA 自然梯度初始化与 Fisher 曲率估计（K-FAC、FishBack）；语义熵用于幻觉检测；分词压缩率与下游性能的争议。相关来源已并入 `sources.json` 并在主题/单元中引用。

## 3. 机器学习与优化理论（fnd.ml）

报告：`docs/theory/research/fnd.ml.md`。

- **修正项**：区分偏差–方差分解（平方损失下成立）与近似–估计误差；区分 VC 样本复杂度上下界与无免费午餐定理的假设；采用 Rademacher 复杂度与经验过程视角；将 NTK 等深度理论细节移入 `fnd.dl.theory`；把原 `scale` 单元改为 `large-scale`（大型优化/规模化），避免与缩放律混淆；贝叶斯 GP/BNN 分开；分布偏移拆为 `ood-selective` 与 `longtail`，并限定因果图的应用边界。
- **新增主题**：`fnd.ml.bayes`（5 单元：foundations、mcmc、vi、gp、bnn）；`fnd.ml.causal`（4 单元：graphs、identification、estimation、discovery）；`fnd.ml.shift`（5 单元：taxonomy、correction、invariance、ood-selective、longtail）。
- **新增单元**：`fnd.ml.learning.pac-bayes`（PAC-Bayes、压缩界、MDL）；`fnd.ml.optimization.large-scale`。
- **前沿跟踪**：PAC-Bayes 界在深度网络与 LLM 裁判上的紧致化；双下降、grokking 与隐式偏置的机制研究；因果表示与结构发现；OOD 检测/选择性预测与长尾校准；评估统计中的基准污染与不确定性。注意：理论界的“紧致”结果多在小规模或受限设定，正文明确标注适用条件。

## 4. 深度学习基础（fnd.dl）

报告：`docs/theory/research/fnd.dl.md`。

- **修正项**：替换原 `generative.diffusion-flow` 的单单元写法，拆分为独立的 `fnd.dl.diffusion` 主题（forward、score、sampling、guidance、flow）；新增 `fnd.dl.theory`（approximation、ntk、landscape、generalization）与 `fnd.dl.gnn`（message-passing、spectral、attention、geometric）；新增 `fnd.dl.architecture.sequence`（序列架构与状态空间模型）、`fnd.dl.generative.ebm`（能量模型与 Hopfield）、`fnd.dl.neural.loss-output`（输出层与损失）；收窄 `blocks-attention` 范围；精确化归一化的内部协变量偏移解释（ICS 并非普适机制）、Dropout 的表述边界，把线性学习率缩放标为经验规律并说明条件。
- **前沿跟踪**：扩散/流匹配理论（概率流 ODE、分数匹配、引导采样与可证明采样界）；Transformer 与 SSM/Mamba 的表达力与效率比较；GNN 表达力、图 Transformer 与图基础模型；训练稳定性、低精度与优化器规模化；特征学习与 grokking 的可复现研究。

## 5. 自然语言处理基础（fnd.nlp）

报告：`docs/theory/research/fnd.nlp.md`。

- **结构修正**：将原 `formal.dependency-semantics` 拆为 `fnd.nlp.formal.dependency`（依存语法、转移式/图式解析）与 `fnd.nlp.formal.semantics`（λ-演算、蒙塔古语法、CCG、语义解析）；把 `lm.neural` 收窄为“神经语言模型：NPLM 与 RNN LM”，把上下文预训练细节交给 `core.token.repr`/`core.pretrain`；把 `words.subword` 收窄为子词/形态词表示，BPE/WordPiece/Unigram 等分词算法归 `core.token.algorithms`。
- **内容纠偏**：word2vec 层次 softmax 是 Huffman 路径上的不同参数化，**不是**全 softmax 的无偏近似；负采样是判别式替代目标，**不是**精确 softmax 代理或严格 NCE，噪声分布 $P(w)^{0.75}$ 是经验选择；n-gram 困惑度是交叉熵的指数，并非总是“平均分支因子”；LSA/主题模型归 `textclass.topic-models`，BLEU/ROUGE 归 `tasks.mt-summarization`，HMM/CRF 通用推导归 `fnd.ml.classical`（NLP 只写应用与标注差别）；语料标注一致性补充 Cohen/Fleiss κ、Krippendorff α、ICC 的适用口径。
- **来源元数据修复**：删除 `hopcroft-ullman-1979` 的错误 DOI 条目（该 DOI 对应 2001 年 SIGACT 书评而非 1979 年教材），形式语言改用 Kozen（1997）与 Mohri（1997）；`slp3` 年份更新为 2026（2026-08 草案）；`fasttext-2016` URL 改为 ACL Anthology Q17-1010；`nlp-textclass-llm-2026` 标注为 KONVENS 2026 接收。
- **新增来源与前沿**：词/形态（Botha & Blunsom 2014、Mielke 等 2021、子词组合性 2025）、RNN LM 与正则（Mikolov 2010、Zaremba 2014、Jozefowicz 2016、ELMo 2018）、TF-IDF/BM25 的 KL 解释与规模化（2026）、上下文 n-gram 与 unigram surprisal（2025/2026）、状态空间模型的记忆幻觉（2024）、体貌悖论与形式语义（2026）、软指标与基准泄漏（2026）。正文只引用已核验条目，并标注预印本/同行评议状态。

## 6. 编程与计算基础（fnd.eng）

报告：`docs/theory/research/fnd.eng.md`。

- **修正项**：GIL 表述更新为 CPython 3.13/3.14 自由线程（PEP 703/779）及“实现锁而非语言级用户锁”；虚拟内存补充 TLB、页表遍历与缺页路径；并发单元澄清 GIL 不等同于粗粒度锁；文件系统精确化 `fsync`/`mmap` 语义；网络补充 HTTP/2、HTTP/3/QUIC、TLS 1.3、CUBIC/BBR；数据库隔离级别注明 PostgreSQL Repeatable Read 实际为快照隔离以及 SSI/写偏斜；存储区分 WAL、缓存与复制；共识补充线性一致读、FLP 与 2PC；HPC 主题更名为「数值计算与高性能计算基础」，单元 `perf-model` 引入 Roofline；新增容器与 RPC/消息/对象存储的边界。
- **新增主题/单元**：`fnd.eng.hpc`（floating、memory、blas、perf-model，4 单元）；`fnd.eng.os.containers`；`fnd.eng.networks.rpc-messaging`（主题名扩展为网络、数据库与分布式系统基础）。
- **前沿跟踪**：自由线程 Python 生态与扩展线程安全；QUIC/HTTP/3、BBR 变体与数据中心网络；非易失内存与崩溃一致性、共识延迟；异构计算与性能可移植性；ML 训练/推理中的通信压缩、KV 缓存与带宽瓶颈。

## 7. 来源库与核验方式

- 使用 `scripts/add-sources.py` 合并核验后的来源规格：脚本对 arXiv 条目抓取 API 元数据（标题、作者、年份、分类），对非 arXiv 链接做 HTTP 可达性检查（单次 12s 超时，失败重试），按 ID 与 URL 去重。
- 初步新增 25+25+25+17+25 条候选来源，去重并删除重复/错误条目后，`sources.json` 从 837 条增至 1023 条；`knowledge-report.mjs` 的“未被引用来源”警告为 0。
- 在线核验限制：部分出版社/课程站点对自动请求返回 403/超时；这类条目保留官方 DOI/URL 并在备注中说明核验方式，未声称已全文阅读。2025–2026 预印本按预印本标注，不作为成熟定理引用。

## 8. 尚未解决/需持续复核的问题

1. 部分非 arXiv 资源的最终出版信息（会议/期刊卷期、页码）未逐条人工核对，需在后续维护中按季度复查。
2. 2025–2026 年 AI 系统与理论预印本更新快，正文引用需标注时间点；后续若出现正式发表版本或结果被推翻，应同步修订。
3. 领域外五个方向的正文仍待按同一范式建设；本领域仅完成 `foundations`，不将结构覆盖误报为全站完成。
4. 真实读者试学与外部专家外审尚未进行；自动化检查与作者自审不能替代教学效果验证。

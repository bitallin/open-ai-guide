# 写作简报 · 预训练理论基础与目标

- 主题 ID：`core.pretrain.objective`
- 所属方向：`core.pretrain` · 预训练与数据
- 主题页文件：`src/content/handbook/core/pretrain/objective.md`
- 单元目录：`src/content/handbook/core/pretrain/objective/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.nlp.lm, fnd.math.information, fnd.dl.neural
- 相关主题：core.pretrain.scaling, core.pretrain.eval, core.token.algorithms
- 方向调研笔记：`docs/core-theory/research/core.pretrain.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

预训练目标定义模型从无标注文本中学习什么。自回归语言模型以链式分解最大化下一个 token 似然，是 GPT 系与多数现代基座的默认选择；掩码语言模型、span corruption、替换 token 检测与置换建模提供了不同的双向或去噪归纳偏置。目标选择影响上下文利用、生成效率、缩放行为与下游迁移，相关争论贯穿从 BERT、T5 到 decoder-only 的范式收敛。

## 本模块知识单元（按顺序写独立文件）

### 1. 自回归语言建模（`core.pretrain.objective.ar`）
- 文件：`src/content/handbook/core/pretrain/objective/ar.md`
- order：1
- 摘要：按链式法则把序列概率分解为各位置条件概率的乘积，以交叉熵或负对数似然训练；训练时教师强制可并行计算所有位置，推理时逐 token 生成并复用 KV 缓存，天然支持提示与上下文学习，是 GPT、LLaMA、Qwen 等基座的默认目标。
- 必须覆盖的要点：
  - 链式分解 p(x)=∏p(x_t|x_<t)，交叉熵等价于最小化负对数似然
  - 因果掩码保证每个位置只看见前缀，使训练可并行于所有时间步
  - 教师强制避免训练与测试的输入分布不一致，但推理误差会累积
  - 困惑度是交叉熵的指数形式，按 token 归一化，跨词表不可直接比较
- 绑定来源 ID：gpt3-2020

### 2. 掩码语言模型与去噪目标（`core.pretrain.objective.masked`）
- 文件：`src/content/handbook/core/pretrain/objective/masked.md`
- order：2
- 摘要：BERT 随机掩盖部分 token 让模型利用双向上下文还原；T5 用 span corruption 将连续片段替换为哨兵再重建；ELECTRA 训练判别器判断每个 token 是否被替换。此类目标擅长理解型表示与去噪，但训练与生成推理不一致，不能直接做自由自回归生成。
- 必须覆盖的要点：
  - MLM 随机遮挡 token，仅在被遮位置计算损失，可利用左右双向上下文
  - T5 span corruption 遮挡连续片段并预测被替换的哨兵序列
  - ELECTRA 以替换 token 检测把生成式任务转为更省算力的判别任务
  - XLNet 排列语言建模试图兼得双向上下文与自回归分解，但工程复杂
- 绑定来源 ID：bert-2018、electra-2020

### 3. 目标比较与 decoder-only 收敛（`core.pretrain.objective.comparison`）
- 文件：`src/content/handbook/core/pretrain/objective/comparison.md`
- order：3
- 摘要：控制架构、参数与数据的比较显示，大型 decoder-only 自回归模型在零样本泛化与少样本上下文学习上更具扩展性；encoder-decoder 与 MLM 在翻译、抽取等任务上仍有优势。UL2 用混合去噪器统一多种目标，但工业基座普遍选择自回归预训练再接指令与偏好后训练。
- 必须覆盖的要点：
  - decoder-only 自回归在大规模零样本与少样本场景下扩展性最好
  - encoder-decoder 适合输入输出分离的条件生成，可共享编码器
  - UL2 混合多种去噪器以兼顾理解与生成，但增加训练复杂度
  - 统一预训练与后训练接口是自回归目标流行的重要工程原因
- 绑定来源 ID：arch-objective-2022、ul2-2022

### 4. 填充中间（FIM）与多 token 预测（`core.pretrain.objective.fim`）
- 文件：`src/content/handbook/core/pretrain/objective/fim.md`
- order：4
- 摘要：FIM 将文档重排为前缀、中间、后缀并插入哨兵，让自回归模型学会按上下文填补中间内容，是代码补全模型的关键训练增强。多 token 预测（MTP）在每个位置额外预测未来多个 token，可提供更密集的训练信号并支持投机式推理，DeepSeek-V3 将其用于大规模训练。
- 必须覆盖的要点：
  - FIM 通过随机切分与哨兵拼接，把中间片段预测转化为自回归任务
  - 训练数据混合 FIM 与常规自回归样本，兼顾生成与补全能力
  - MTP 增加多步预测头或序列，提升表示学习信号并可用于草稿生成
  - MTP 需调整损失权重与推理接口，是否稳定提升仍依模型而变
- 绑定来源 ID：fim-2022、deepseek-v3-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `gpt3-2020` · paper · 2020 · Language Models are Few-Shot Learners — Brown et al.；同行评议（NeurIPS 2020）；175B 自回归预训练与上下文学习 https://arxiv.org/abs/2005.14165
- `bert-2018` · paper · 2018 · BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding — Devlin et al.；同行评议（NAACL 2019）；MLM 预训练与 WordPiece 分词实践 https://arxiv.org/abs/1810.04805
- `t5-2019` · paper · 2019 · Exploring the Limits of Transfer Learning with a Unified Text-to-Text Transformer — Raffel et al.；同行评议（JMLR 2020）；T5 框架、span corruption 与 C4 语料 https://arxiv.org/abs/1910.10683

单元绑定来源：
- `arch-objective-2022` · paper · 2022 · What Language Model Architecture and Pretraining Objective Work Best for Zero-Shot Generalization? — Wang et al.；同行评议（ICML 2022）；系统比较架构与目标对零样本泛化 https://arxiv.org/abs/2204.05832
- `bert-2018` · paper · 2018 · BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding — Devlin et al.；同行评议（NAACL 2019）；MLM 预训练与 WordPiece 分词实践 https://arxiv.org/abs/1810.04805
- `deepseek-v3-2024` · report · 2024 · DeepSeek-V3 Technical Report — DeepSeek-AI；技术报告（预印本）；671B 总参/37B 激活 MoE、无辅助损失负载均衡、多 token 预测 https://arxiv.org/abs/2412.19437
- `electra-2020` · paper · 2020 · ELECTRA: Pre-training Text Encoders as Discriminators Rather Than Generators — Clark et al.；同行评议（ICLR 2020）；替换 token 检测目标 https://arxiv.org/abs/2003.10555
- `fim-2022` · paper · 2022 · Efficient Training of Language Models to Fill in the Middle — Bavarian et al.；预印本；FIM 目标与文档级训练/评测细节 https://arxiv.org/abs/2207.14255
- `gpt3-2020` · paper · 2020 · Language Models are Few-Shot Learners — Brown et al.；同行评议（NeurIPS 2020）；175B 自回归预训练与上下文学习 https://arxiv.org/abs/2005.14165
- `ul2-2022` · paper · 2022 · UL2: Unifying Language Learning Paradigms — Tay et al.；预印本；混合去噪器统一多种预训练目标 https://arxiv.org/abs/2205.05131

## 技术演进上下文

- 阶段「理论基础」：最大似然语言建模把文本概率分解为条件预测，交叉熵与困惑度给出统一训练目标；信息论视角将其视为压缩与预测。word2vec、ELMo 与 RNN/LSTM 语言模型展示大规模无标注语料可以学到可迁移表示；早期缩放观察提示参数、数据与算力存在可预测关系。（局限：循环语言模型训练慢且长程依赖弱，目标函数如何对应下游能力仍缺乏理论保证。）
- 阶段「早期方法」：2018–2019 年，GPT 以 Transformer 解码器做自回归预训练，BERT 以双向编码器加 MLM 学习通用表示，T5 统一 encoder-decoder 与 span corruption。模型规模从亿级走向百亿，预训练加微调成为标准范式，Web 数据清洗（C4）与多源语料（The Pile）也开始系统化。（局限：目标与架构尚未收敛，数据来源与清洗不透明，基准有限且易过拟合。）
- 阶段「方法分化」：预训练路线分化：目标上 decoder-only 自回归成为主流，但 encoder-only、encoder-decoder、FIM 与多 token 预测仍有空间；规模上稠密与 MoE、全精度与低精度、固定训练长度与过训练及推理最优并存；数据上网页过滤、精选高质量、合成数据与领域 mid-training 形成不同配比。（局限：各路线依赖不同数据与算力口径，最优方案随部署成本与任务变化，难以直接比较。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：核心阶段 · 预训练目标与数学基础
- 大模型数据工程师（`data`）：先修知识
- 大模型后训练工程师（`posttraining`）：先修知识
- 强化学习工程师（`rl`）：先修知识
- 大模型算法研究员（`researcher`）：核心阶段 · 模型理论、推理边界与实验方法
- 多模态算法工程师（`multimodal`）：先修知识
- 推理优化工程师（`inference`）：先修知识
- RAG 与搜索算法工程师（`rag-search`）：先修知识
- LLM 应用工程师（`llm-app`）：先修知识
- Agent 应用工程师（`agent-app`）：先修知识
- Agent Harness 工程师（`agent-harness`）：先修知识
- Agent Infra 工程师（`agent-infra`）：先修知识
- AI 评估与安全工程师（`eval-safety`）：先修知识
- 对齐与可解释性研究员（`alignment-research`）：先修知识
- 具身智能算法工程师（`embodied`）：先修知识

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

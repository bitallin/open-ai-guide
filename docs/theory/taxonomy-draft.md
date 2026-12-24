# 数学与人工智能基础 · 知识树重构草案（调研输入）

日期：2026-12-23 · 状态：待调研验证与主 Agent 定稿

## 现有结构

5 个方向、24 个主题、98 个单元：

| 方向 | 现有主题 |
| --- | --- |
| `fnd.math` 数学基础 | linear、calculus、probability、information、discrete |
| `fnd.ml` 机器学习与优化理论 | learning、optimization、classical、representation、statistics |
| `fnd.dl` 深度学习基础 | neural、architecture、generative、training、pytorch |
| `fnd.nlp` 自然语言处理基础 | lm、words、seq2seq、tasks、linguistics |
| `fnd.eng` 编程与计算基础 | python、algorithms、os、networks |

## 已识别的知识缺口

1. **高维与随机矩阵**：泛化、集中、经验协方差、随机投影是理解过参数化与缩放的基础，现有目录只在单个要点里提及。
2. **贝叶斯推断与近似推断**：只有概率主题里的贝叶斯公式与共轭先验，缺 MCMC、变分推断、高斯过程与贝叶斯神经网络。
3. **因果推断与概率图模型**：完全没有独立主题；对评估、鲁棒性与科学方法重要。
4. **分布偏移、鲁棒性与 OOD**：只在评估统计里作为一个单元出现，缺系统分类、校正方法、不变表示与长尾。
5. **扩散模型与流匹配**：只在生成模型主题的一个单元里简要覆盖，缺 ELBO 推导、score matching、采样器、guidance 与连续时间流。
6. **深度学习理论**：NTK、双下降、隐式偏置只在学习理论个别单元出现，缺系统主题。
7. **图神经网络与几何深度学习**：全站 201 个主题中为零；图结构数据与等变归纳偏置是基础架构分支。
8. **文本特征、IR 与主题模型**：缺 TF-IDF/BM25、经典文本分类、LSA/pLSA/LDA 的系统整理，而这些是 RAG 与评估的直接先修。
9. **形式语言、句法与形式语义**：缺乔姆斯基层级、有限状态转导、CFG/CKY/PCFG、依存句法与组合语义，是语言学与 NLP 的桥梁。
10. **数值计算与高性能计算**：缺 IEEE 754、误差分析、数据布局、BLAS、向量化、GPU 执行模型与 Roofline 的基础解释（系统域从硬件与并行切入，不重复讲数值基础）。
11. **少量现有主题缺关键单元**：张量运算、随机过程/马尔可夫链、信息几何、PAC-Bayes、大规模二阶优化、现代序列架构、能量模型、神经语言模型、子词表示、容器隔离、RPC/消息队列。

## 建议新增主题（10 个，各 4 个单元）

### `fnd.math.highdim` 高维概率与随机矩阵
先修：`fnd.math.probability`、`fnd.math.linear`；关联：`fnd.ml.learning`、`fnd.ml.statistics`。
- `concentration` 集中不等式与高维尾界
- `geometry` 高维几何、测度集中与维度灾难
- `random-matrix` 随机矩阵、Wigner 半圆律与 Marchenko–Pastur 分布
- `projection` 随机投影、Johnson–Lindenstrauss 引理与高维回归

### `fnd.ml.bayes` 贝叶斯推断与概率建模
先修：`fnd.math.probability`；关联：`fnd.ml.learning`、`fnd.ml.classical`、`fnd.dl.generative`。
- `foundations` 贝叶斯推断、共轭先验、证据与预测分布
- `mcmc` 马尔可夫链蒙特卡洛、Metropolis–Hastings、Gibbs 与 HMC
- `vi` 变分推断、ELBO、平均场与黑盒变分
- `gp-bnn` 高斯过程、贝叶斯神经网络与不确定性分解

### `fnd.ml.causal` 因果推断与因果机器学习
先修：`fnd.math.probability`、`fnd.ml.statistics`；关联：`fnd.ml.classical`、`ev.res.experiment`。
- `graphs` 概率图模型、d-分离、结构因果模型与 do-演算
- `identification` 潜在结果、识别假设、后门/前门与工具变量
- `estimation` 因果效应估计、元学习器、双重稳健与双重机器学习
- `discovery` 因果发现、因果表示学习与稳健性

### `fnd.ml.shift` 分布偏移、鲁棒性与 OOD 泛化
先修：`fnd.ml.learning`、`fnd.ml.statistics`；关联：`fnd.ml.representation`、`ev.eval.theory`。
- `taxonomy` 分布偏移类型、协变量/标签/概念偏移与可识别性
- `correction` 重要性加权、协变量偏移校正与领域适应
- `invariance` 不变风险最小化、因果不变性与领域泛化
- `ood-longtail` OOD 检测、选择性预测、类别不平衡与长尾学习

### `fnd.dl.diffusion` 扩散模型与流匹配
先修：`fnd.dl.generative`、`fnd.math.probability`；关联：`fnd.math.information`、`fnd.ml.bayes`。
- `forward` 前向扩散、变分下界与闭式高斯转移
- `score` 去噪分数匹配、score SDE 与训练目标
- `sampling` DDPM、DDIM、高阶采样器与蒸馏加速
- `guidance-flow` 条件生成、classifier-free guidance、连续流与流匹配

### `fnd.dl.theory` 深度学习理论
先修：`fnd.ml.learning`、`fnd.dl.neural`；关联：`fnd.ml.optimization`、`fnd.math.highdim`。
- `approximation` 表示能力、万能逼近与深度分离
- `ntk` 无限宽极限、神经正切核与惰性训练
- `landscape` 损失景观、隐式偏置与优化动力学
- `generalization` 过参数化、双下降、良性过拟合与 grokking

### `fnd.dl.gnn` 图神经网络与几何深度学习
先修：`fnd.dl.neural`、`fnd.math.linear`、`fnd.math.discrete`；关联：`fnd.dl.architecture`。
- `message-passing` 图表示、消息传递与 WL 表达能力
- `spectral` 谱图理论、谱卷积与过平滑
- `attention` GraphSAGE、GAT 与图 Transformer
- `geometric` 等变与不变网络、几何深度学习与图生成

### `fnd.nlp.textclass` 文本特征、主题模型与经典分类
先修：`fnd.nlp.lm`、`fnd.math.linear`；关联：`fnd.ml.classical`、`app.rag.retrieval`。
- `features` 文本预处理、词袋、n-gram 与特征选择
- `tfidf-bm25` 向量空间模型、TF-IDF 与 BM25
- `nb-linear` 朴素贝叶斯、逻辑回归与线性文本分类
- `topic-models` LSA、pLSA 与 LDA 主题模型

### `fnd.nlp.formal` 形式语言、句法与语义
先修：`fnd.math.discrete`；关联：`fnd.nlp.linguistics`、`fnd.nlp.tasks`。
- `grammar` 形式文法、乔姆斯基层级与文法等价
- `automata` 有限状态自动机、转导与形态分析
- `cfg` 上下文无关文法、CKY 与 PCFG
- `dependency-semantics` 依存句法、组合范畴文法与形式语义

### `fnd.eng.hpc` 数值计算与高性能计算基础
先修：`fnd.eng.os`、`fnd.eng.algorithms`、`fnd.math.linear`；关联：`sys.hw.gpu`、`sys.inf.engine`。
- `floating` IEEE 754、舍入误差、条件数与数值稳定性
- `memory` 内存层次、数据布局、缓存友好与 roofline 前的基础
- `blas` 向量化、BLAS/LAPACK、矩阵乘法与并行分解
- `gpu-roofline` GPU 执行模型、带宽/算力瓶颈与 Roofline 分析

## 现有主题新增单元（11 个）

| 主题 | 新单元 | 理由 |
| --- | --- | --- |
| `fnd.math.linear` | `tensor-ops` 张量、爱因斯坦求和与线性映射复合 | 多头注意力、批量矩阵乘与自动微分的语言 |
| `fnd.math.probability` | `stochastic` 随机过程、马尔可夫链与混合 | MCMC、扩散、序列模型共同基础 |
| `fnd.math.information` | `geometry` 信息几何、Fisher 信息与自然梯度 | KL 局部几何、自然梯度、镜像下降 |
| `fnd.ml.learning` | `pac-bayes` PAC-Bayes、压缩界与最小描述长度 | 泛化理论的另一主线，连接贝叶斯与信息论 |
| `fnd.ml.optimization` | `scale` 大规模优化、二阶近似与 LLM 优化器 | L-BFGS、K-FAC、Shampoo、Lion、Muon 等 |
| `fnd.dl.architecture` | `sequence` 序列架构、状态空间模型与混合架构 | SSM/Mamba、线性注意力与混合堆叠 |
| `fnd.dl.generative` | `ebm` 能量模型、Hopfield 网络与统一视角 | 生成建模第三路线，连接 diffusion/score |
| `fnd.nlp.lm` | `neural` 神经语言模型与上下文表示 | Bengio NPLM 到 RNN LM 的过渡，缺失环节 |
| `fnd.nlp.words` | `subword` 子词、fastText 与形态感知表示 | OOV、形态丰富语言，连接分词主题 |
| `fnd.eng.os` | `containers` 虚拟化、容器与隔离 | 沙箱、Agent 执行环境与资源隔离基础 |
| `fnd.eng.networks` | `rpc-messaging` RPC、消息队列与对象存储 | 分布式应用接口与异步通信基础 |

## 调研需要回答的问题

1. 上述新主题是否属于「数学与 AI 基础」而非相邻领域？边界是否与 `core`、`systems`、`eval` 重复？
2. 每个新主题的 4 个单元是否覆盖完整、命名是否准确？是否漏掉必须的经典/前沿分支？
3. 每个新主题应引用哪些原始论文、权威教材/课程与 2024–2026 前沿工作？给出可核验的标题、作者、年份、链接。
4. 现有 98 个单元的定义是否需要修正、拆分或合并？是否存在过时表述？
5. 每个方向的 Research Frontier 应列哪些代表工作与开放问题（至少 2024 年以后 3 项）？

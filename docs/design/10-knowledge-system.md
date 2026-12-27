# 10 · 知识体系重构：数据模型与展示架构

[评审入口](../../README.md) · 更新于 2026-12-23 · 阶段：知识体系重构（Phase 0–6）

本阶段暂停正文创作、实验项目与新工程实践，只建设四类共享同一套 ID 的知识资产，并将它们接入文档站。

## 四类资产与唯一归属

| 资产 | 数据源 | 职责 | 唯一性约束 |
| --- | --- | --- | --- |
| Knowledge Tree | `src/data/knowledge/domains/*.json` | 领域 → 方向 → 主题 → 知识单元（叶节点为可独立学习/讲解的单元） | 每个主题有且仅有一个父方向；ID 全局唯一 |
| Technology Evolution | `src/data/knowledge/storylines.json` | 每个方向一条九阶段演进主线、并行路线与开放问题 | 每个方向恰好一条 storyline，只能引用既存主题 |
| Prerequisite Graph | 主题的 `requires` / `related` | 硬先修（理解前必须掌握）与软关联（横向延伸） | `requires` 无环、无自环、目标存在；`related` 可双向 |
| Learning Roadmap | `src/data/knowledge/paths.json` | 岗位路径：先修、阶段必修、进阶、前沿、面试、掌握标准 | 只引用既存主题；阶段顺序满足硬先修拓扑序 |

数据层是唯一事实来源。页面组件只做选择、排序与渲染；站点导航、搜索索引、依赖图、覆盖报告均由数据派生。内容页面（未来的理论正文）通过 `uid` 关联主题 ID，反过来按 ID 展示，不在多个页面重复定义同一主题。

## 标识规范

- 领域：`foundations`、`core`、`systems`、`apps`、`agents`、`eval`。
- 方向：`core.arch`、`sys.inf`、`agt.harness` 等，前缀表明领域。
- 主题：`core.arch.attention`、`core.pretrain.scaling` 等，段数 3，稳定、可读、不编码位置。
- 知识单元：`core.pretrain.scaling.kaplan` 等，以所属主题 ID 为前缀。
- 演进主线：`story.<branch-id>`；岗位路径：语义 slug（`pretraining`、`agent-harness` 等）。
- 迁移：旧版短编号（`M1`、`T1`…）与旧领域/路线 slug 在 `src/data/knowledge/legacy.json` 中建立只读映射，由站点生成重定向，不进入新 ID 空间。

## 关系语义

- `requires`（硬先修）：缺少它就无法理解本主题的定义、推导或机制。构成本路径的「先修知识」闭包，必须无环。
- `related`（软关联）：同层对比、跨领域应用或后续延伸，不承担教学顺序约束，允许双向。
- 岗位路径的阶段划分是教学顺序；不得反向修改先修关系来迁就排期。

## 建设状态

主题与知识单元均带 `status`：`pending`（待建设，默认）、`practice`（已有配套工程实践但理论正文未建）、`drafting`、`published`。本阶段所有理论内容为 `pending`/`practice`，页面清晰标注「待建设」，不生成占位正文。已有八篇工程实践保留原 uid，并通过主题映射挂到相关主题。

## 站点入口

| 路径 | 内容 |
| --- | --- |
| `/learn/` | 六域总览、可展开多级目录树、统计与覆盖入口 |
| `/learn/<domain>/` | 领域页：方向、主题卡片、先修/关联、状态与进展 |
| `/learn/<domain>/<branch>/<topic>/` | 主题页：目标、知识单元、先修/关联、相关演进主线与岗位路径、来源 |
| `/storylines/` 与 `/storylines/<branch>/` | 技术演进总览与九阶段时间线（含并行路线、开放问题） |
| `/paths/` 与 `/paths/<id>/` | 岗位路径总览、阶段计划、先修闭包、进阶/前沿/面试/掌握标准 |
| `/resources/` | 可追溯资料库（论文、课程、报告、教材、文档），按类型与领域浏览 |
| `/coverage/` | 知识覆盖报告：数量、关系、覆盖缺口与检查结果（构建时生成） |

## 验证

`npm test` 中的 `tests/knowledge.test.mjs` 检查：ID 唯一与格式、必填字段、先修/关联/来源引用存在、硬先修无环、方向与主线一一对应、主线九阶段完整、岗位路径引用与阶段拓扑顺序、所有主题全路径可达、来源 URL 合法性、覆盖统计与页面/搜索索引一致性。构建后静态测试继续验证内部链接、锚点、面包屑、搜索与无障碍。

## 目录快照

以下快照由 `npm run docs:sync` 从知识数据生成，用于评审 234 个主题的唯一归属与直接先修；站点页面与搜索不读取本快照。

<!-- catalog:start -->

```text
数学与人工智能基础  /learn/foundations/
  数学基础  #math
    fnd.math.linear 线性代数与矩阵分析 · 5 单元
    fnd.math.calculus 微积分与最优化基础 · 4 单元  ← fnd.math.linear
    fnd.math.probability 概率论与统计推断 · 5 单元  ← fnd.math.calculus
    fnd.math.information 信息论与熵 · 5 单元  ← fnd.math.probability
    fnd.math.highdim 高维概率与随机矩阵 · 5 单元  ← fnd.math.probability、fnd.math.linear
    fnd.math.discrete 离散数学、图论与组合 · 4 单元
    fnd.math.game 博弈论、机制设计与社会选择 · 4 单元  ← fnd.math.probability、fnd.ml.optimization
    fnd.math.proof 形式化数学与证明工程 · 4 单元  ← fnd.math.discrete
  机器学习与优化理论  #ml
    fnd.ml.learning 学习理论与泛化 · 5 单元  ← fnd.math.probability
    fnd.ml.optimization 优化理论 · 5 单元  ← fnd.math.calculus、fnd.math.linear
    fnd.ml.classical 经典机器学习模型 · 4 单元  ← fnd.math.linear、fnd.ml.learning、fnd.ml.optimization
    fnd.ml.representation 表示学习与自监督 · 4 单元  ← fnd.dl.neural
    fnd.ml.statistics 模型评估与统计推断 · 4 单元  ← fnd.math.probability、fnd.ml.learning
    fnd.ml.bayes 贝叶斯推断与概率建模 · 5 单元  ← fnd.math.probability
    fnd.ml.causal 因果推断与因果机器学习 · 4 单元  ← fnd.math.probability、fnd.ml.statistics
    fnd.ml.shift 分布偏移、鲁棒性与 OOD 泛化 · 5 单元  ← fnd.ml.learning、fnd.ml.statistics
  深度学习基础  #dl
    fnd.dl.neural 神经网络与反向传播 · 5 单元  ← fnd.math.calculus、fnd.math.linear、fnd.ml.optimization
    fnd.dl.architecture 深度网络架构与归一化 · 5 单元  ← fnd.dl.neural
    fnd.dl.generative 生成模型基础 · 5 单元  ← fnd.math.probability、fnd.dl.neural
    fnd.dl.training 深度学习训练实践 · 4 单元  ← fnd.dl.neural、fnd.ml.optimization
    fnd.dl.pytorch PyTorch 与自动微分 · 5 单元  ← fnd.dl.neural、fnd.math.linear
    fnd.dl.diffusion 扩散模型与流匹配 · 5 单元  ← fnd.dl.generative、fnd.math.probability
    fnd.dl.theory 深度学习理论 · 4 单元  ← fnd.ml.learning、fnd.dl.neural
    fnd.dl.gnn 图神经网络与几何深度学习 · 4 单元  ← fnd.dl.neural、fnd.math.linear、fnd.math.discrete
    fnd.dl.dynamics 学习动力学与特征学习 · 4 单元  ← fnd.dl.neural、fnd.dl.theory、fnd.ml.optimization
  自然语言处理基础  #nlp
    fnd.nlp.lm 统计语言模型与序列标注 · 5 单元  ← fnd.math.probability、fnd.math.information
    fnd.nlp.words 词表示与分布语义 · 5 单元  ← fnd.math.linear
    fnd.nlp.seq2seq 循环网络与 Seq2Seq · 4 单元  ← fnd.dl.neural、fnd.nlp.lm
    fnd.nlp.tasks 经典 NLP 任务与评估 · 4 单元  ← fnd.nlp.lm
    fnd.nlp.linguistics 语言学、多语言与语料 · 4 单元
    fnd.nlp.textclass 文本特征、主题模型与经典分类 · 4 单元  ← fnd.nlp.lm、fnd.math.linear
    fnd.nlp.formal 形式语言、句法与语义 · 5 单元  ← fnd.math.discrete
  编程与计算基础  #eng
    fnd.eng.python Python、软件工程与实验工具 · 5 单元
    fnd.eng.algorithms 算法、数据结构与复杂度 · 4 单元  ← fnd.math.discrete
    fnd.eng.os 操作系统、内存与并发 · 5 单元  ← fnd.eng.algorithms
    fnd.eng.networks 网络、数据库与分布式基础 · 5 单元  ← fnd.eng.os
    fnd.eng.hpc 数值计算与性能基础 · 4 单元  ← fnd.eng.os、fnd.eng.algorithms、fnd.math.linear

大语言模型核心  /learn/core/
  Transformer 与模型架构  #arch
    core.arch.attention 注意力机制 · 4 单元  ← fnd.dl.neural、fnd.nlp.seq2seq
    core.arch.position 位置编码与外推 · 4 单元  ← core.arch.attention
    core.arch.block Transformer 块与归一化 · 4 单元  ← fnd.dl.neural、core.arch.attention
    core.arch.moe 混合专家模型（MoE） · 5 单元  ← core.arch.block、fnd.dl.neural
    core.arch.efficient 高效序列建模与长上下文架构 · 5 单元  ← core.arch.attention、core.arch.position
    core.arch.families 模型家族与结构设计 · 4 单元  ← core.arch.block、core.arch.efficient
    core.arch.theory Transformer 理论与分析 · 4 单元  ← core.arch.attention、fnd.math.linear
    core.arch.diffusion 扩散语言模型与并行解码 · 4 单元  ← core.arch.attention、core.arch.efficient
  Tokenization 与表示学习  #token
    core.token.algorithms 分词算法 · 5 单元  ← fnd.nlp.words、fnd.nlp.lm
    core.token.vocab 词表、压缩率与多语言 · 4 单元  ← core.token.algorithms
    core.token.embedding 嵌入、输出头与权重绑定 · 4 单元  ← core.token.algorithms、fnd.dl.neural
    core.token.eval 分词器训练与评估 · 4 单元  ← core.token.algorithms、core.token.vocab
    core.token.repr 表示学习与线性表示 · 4 单元  ← core.token.embedding、fnd.dl.neural
  预训练与数据  #pretrain
    core.pretrain.objective 预训练理论基础与目标 · 4 单元  ← fnd.nlp.lm、fnd.math.information、fnd.dl.neural
    core.pretrain.sources 数据来源与分布 · 5 单元  ← core.token.algorithms、fnd.nlp.linguistics
    core.pretrain.quality 数据清洗与质量控制 · 4 单元  ← core.pretrain.sources
    core.pretrain.dedup 去重、污染与隐私 · 4 单元  ← core.pretrain.sources、core.pretrain.quality
    core.pretrain.mixture 数据选择、配比与课程 · 5 单元  ← core.pretrain.sources、core.pretrain.quality
    core.pretrain.scaling Scaling Laws · 5 单元  ← core.pretrain.objective、fnd.math.probability
    core.pretrain.optim 训练优化与稳定性 · 5 单元  ← fnd.ml.optimization、fnd.dl.training
    core.pretrain.batch 训练样本组织 · 4 单元  ← core.pretrain.objective、core.token.algorithms
    core.pretrain.synthetic 合成数据 · 5 单元  ← core.pretrain.sources、core.pretrain.quality
    core.pretrain.midtrain 持续预训练与 Mid-training · 5 单元  ← core.pretrain.objective、core.pretrain.mixture
    core.pretrain.eval 预训练评估与科学方法 · 4 单元  ← core.pretrain.scaling、fnd.ml.statistics
    core.pretrain.reports 经典模型与技术报告 · 4 单元  ← core.pretrain.objective、core.pretrain.sources
    core.pretrain.frontier 前沿研究与开放问题 · 4 单元  ← core.pretrain.scaling、core.pretrain.eval
  后训练与对齐  #posttrain
    core.posttrain.sft 监督微调与指令数据 · 5 单元  ← core.pretrain.objective、core.pretrain.sources、fnd.ml.learning
    core.posttrain.reward 奖励建模与偏好数据 · 4 单元  ← core.posttrain.sft、fnd.math.probability
    core.posttrain.rlhf RLHF 与 RLAIF · 4 单元  ← core.posttrain.reward、core.posttrain.sft
    core.posttrain.dpo 直接偏好优化 · 4 单元  ← core.posttrain.rlhf、fnd.math.probability
    core.posttrain.peft 参数高效微调与蒸馏 · 5 单元  ← core.posttrain.sft、fnd.dl.neural
    core.posttrain.theory 对齐理论与规范 · 4 单元  ← core.posttrain.rlhf、fnd.ml.learning
    core.posttrain.behavior 行为控制与安全后训练 · 5 单元  ← core.posttrain.rlhf、core.posttrain.dpo
    core.posttrain.eval 后训练评估与能力回退 · 5 单元  ← core.posttrain.sft、fnd.ml.statistics
  强化学习与大模型强化学习  #rl
    core.rl.foundations 强化学习基础 · 4 单元  ← fnd.math.probability
    core.rl.policy-gradient 策略梯度与 Actor-Critic · 4 单元  ← core.rl.foundations、fnd.math.calculus
    core.rl.algorithms 经典深度 RL 算法 · 4 单元  ← core.rl.policy-gradient、fnd.dl.neural
    core.rl.offline 离线 RL 与模仿学习 · 5 单元  ← core.rl.foundations、core.rl.policy-gradient
    core.rl.llm-rl RLHF 的强化学习视角 · 4 单元  ← core.posttrain.rlhf、core.rl.policy-gradient、core.rl.foundations
    core.rl.rlvr 可验证奖励强化学习 · 4 单元  ← core.rl.llm-rl、core.posttrain.sft
    core.rl.policy-opt 策略优化算法家族 · 4 单元  ← core.rl.llm-rl、core.rl.policy-gradient
    core.rl.credit 信用分配、探索与多轮 RL · 4 单元  ← core.rl.policy-gradient、core.rl.llm-rl
    core.rl.agentic Agentic RL 与环境 · 5 单元  ← core.rl.rlvr、core.rl.credit
    core.rl.theory RL 理论、方差与稳定性 · 7 单元  ← core.rl.policy-gradient、core.rl.foundations、fnd.math.probability
  推理能力与 Test-Time Scaling  #reasoning
    core.reasoning.cot 思维链与提示式推理 · 4 单元  ← core.pretrain.objective、core.posttrain.sft
    core.reasoning.search 采样、搜索与自洽 · 4 单元  ← core.reasoning.cot、fnd.math.probability
    core.reasoning.supervision 过程监督与结果监督 · 4 单元  ← core.reasoning.cot、core.posttrain.reward
    core.reasoning.rl 推理强化学习 · 4 单元  ← core.posttrain.rlhf、core.rl.rlvr、core.rl.policy-opt
    core.reasoning.tts Test-Time Scaling · 5 单元  ← core.reasoning.search、core.reasoning.cot
    core.reasoning.verifier 验证器与自我修正 · 4 单元  ← core.reasoning.supervision、core.posttrain.reward
    core.reasoning.limits 推理边界与忠实性 · 4 单元  ← core.reasoning.cot
    core.reasoning.tools 程序执行与工具增强推理 · 4 单元  ← core.reasoning.cot、agt.harness.tools
  多模态与生成模型  #mm
    core.mm.vision 视觉表征与编码 · 5 单元  ← core.arch.block、fnd.dl.architecture
    core.mm.alignment 对比学习与跨模态对齐 · 4 单元  ← fnd.ml.representation、fnd.dl.neural
    core.mm.vlm 视觉语言模型 · 5 单元  ← core.mm.vision、core.mm.alignment、core.arch.block
    core.mm.audio 语音与音频模型 · 4 单元  ← fnd.dl.architecture、core.arch.block
    core.mm.video 视频理解与生成 · 5 单元  ← core.mm.vision、core.mm.generation
    core.mm.generation 扩散、流匹配与生成模型 · 5 单元  ← fnd.dl.generative、fnd.math.probability
    core.mm.unified 统一多模态与任意到任意 · 5 单元  ← core.mm.vlm、core.mm.generation、core.token.algorithms
    core.mm.embodied 具身智能与端侧模型 · 7 单元  ← core.mm.vlm、core.rl.offline、core.arch.efficient
    core.mm.robot 机器人物理控制、世界模型与安全 · 3 单元  ← core.mm.embodied、core.rl.theory
    core.mm.eval 多模态评估、偏差与安全 · 4 单元  ← core.mm.vlm、ev.eval.benchmarks
    core.mm.3d 3D 视觉、几何重建与空间场景 · 3 单元  ← core.mm.vision、fnd.math.linear

大模型系统与基础设施  /learn/systems/
  AI 计算与硬件基础  #hw
    sys.hw.gpu GPU 架构与性能模型 · 5 单元  ← fnd.eng.os、fnd.dl.architecture
    sys.hw.precision 低精度数值格式与训练数值 · 4 单元  ← sys.hw.gpu
    sys.hw.accelerators 专用加速器与互联 · 4 单元  ← sys.hw.gpu、fnd.eng.networks
    sys.hw.kernels GPU 编程与算子 · 5 单元  ← fnd.eng.os、core.arch.attention、sys.hw.gpu
    sys.hw.compilers 计算图与编译器 · 5 单元  ← fnd.dl.pytorch、fnd.eng.os
    sys.hw.autokernel 自动化内核生成与优化 · 4 单元  ← sys.hw.kernels、sys.hw.compilers
    sys.hw.measure 性能剖析、基准与能耗 · 6 单元  ← sys.hw.gpu
    sys.hw.storage 存储层次与数据供给 · 5 单元  ← sys.hw.gpu、fnd.eng.os
  大模型训练系统  #train
    sys.train.parallel 并行策略 · 5 单元  ← fnd.eng.networks、core.arch.attention
    sys.train.moe 混合专家（MoE）训练系统 · 4 单元  ← sys.train.parallel、sys.train.communication
    sys.train.memory 显存管理与重计算 · 4 单元  ← sys.train.parallel、fnd.dl.training
    sys.train.longctx 长上下文训练系统 · 4 单元  ← sys.train.parallel、sys.train.memory、sys.train.communication
    sys.train.communication 集合通信与重叠 · 5 单元  ← fnd.eng.networks、sys.hw.accelerators、sys.train.parallel
    sys.train.frameworks 训练框架 · 5 单元  ← sys.train.parallel、sys.train.memory、sys.train.communication
    sys.train.cluster 集群调度、容错与检查点 · 6 单元  ← sys.train.frameworks、fnd.eng.os
    sys.train.rl-infra RL 训练系统与 Rollout · 5 单元  ← sys.train.parallel、sys.inf.engine
    sys.train.efficiency 吞吐、MFU 与成本 · 5 单元  ← sys.train.parallel、sys.hw.measure
    sys.train.data 数据预处理与加载系统 · 6 单元  ← fnd.eng.os、fnd.dl.training
  大模型推理系统  #inf
    sys.inf.kv KV Cache 与自回归解码 · 4 单元  ← core.arch.attention、sys.hw.gpu
    sys.inf.kvcache KV Cache 压缩、分层与生命周期 · 3 单元  ← sys.inf.kv
    sys.inf.batching 连续批处理与内存管理 · 4 单元  ← sys.inf.kv、fnd.eng.os
    sys.inf.engine 推理引擎架构 · 5 单元  ← sys.inf.kv、sys.inf.batching
    sys.inf.quant 量化与压缩 · 5 单元  ← fnd.dl.neural、sys.inf.kv
    sys.inf.spec 投机解码与并行解码 · 6 单元  ← sys.inf.kv
    sys.inf.distributed 分布式推理与分离部署 · 5 单元  ← sys.inf.engine、fnd.eng.networks、sys.hw.accelerators
    sys.inf.moe MoE 推理与专家并行 · 3 单元  ← sys.inf.distributed、sys.inf.kv
    sys.inf.serving 服务指标、调度与容量 · 6 单元  ← sys.inf.engine、sys.inf.batching、sys.inf.distributed
    sys.inf.edge 端侧与边缘推理 · 4 单元  ← sys.inf.quant、sys.inf.kv、sys.hw.storage
    sys.inf.multimodal 多模态与扩散推理服务 · 3 单元  ← sys.inf.engine、sys.inf.kv
    sys.inf.reliability 可靠性、容错与多租户 · 5 单元  ← sys.inf.serving、sys.inf.distributed
    sys.inf.reasoning 推理负载与 Test-Time Scaling 服务 · 4 单元  ← sys.inf.kv、sys.inf.serving

LLM 应用与知识增强  /learn/apps/
  Prompt Engineering 与 Context Engineering  #prompt
    app.prompt.basics 提示设计基础 · 5 单元  ← core.arch.block、core.posttrain.sft
    app.prompt.reasoning 推理提示与反思 · 4 单元  ← app.prompt.basics
    app.prompt.context 上下文工程 · 4 单元  ← app.prompt.basics
    app.prompt.structured 结构化输出与约束 · 4 单元  ← app.prompt.basics
    app.prompt.optimization 提示优化与自动提示 · 5 单元  ← app.prompt.basics
    app.prompt.injection 提示注入与不可信输入 · 4 单元  ← app.prompt.basics
    app.prompt.workflow 从提示到工作流 · 4 单元  ← app.prompt.basics、app.prompt.structured
  信息检索与 RAG  #rag
    app.rag.ir 信息检索基础 · 4 单元  ← fnd.nlp.words、fnd.ml.statistics
    app.rag.dense 稠密检索与表示 · 6 单元  ← fnd.ml.representation、core.arch.attention、app.rag.ir
    app.rag.index 文档解析、分块与索引 · 4 单元  ← app.rag.ir
    app.rag.ann 向量索引与近似最近邻 · 5 单元  ← fnd.eng.algorithms、app.rag.dense
    app.rag.hybrid 混合检索与查询理解 · 5 单元  ← app.rag.ir、app.rag.dense
    app.rag.rerank 重排与学习排序 · 5 单元  ← app.rag.hybrid
    app.rag.arch RAG 架构演进 · 6 单元  ← app.rag.dense、app.rag.index
    app.rag.grounded 证据核验、引用与幻觉 · 4 单元  ← app.rag.arch
    app.rag.structured 图检索与结构化 RAG · 4 单元  ← app.rag.arch
    app.rag.multimodal 多模态与长文档 RAG · 4 单元  ← app.rag.index、core.mm.vlm
    app.rag.agentic Agentic RAG · 4 单元  ← app.prompt.workflow、app.rag.arch
    app.rag.eval 检索与 RAG 评估 · 5 单元  ← app.rag.arch
    app.rag.production 生产化与治理 · 6 单元  ← app.rag.arch、app.rag.index
  LLM 应用架构与产品工程  #product
    app.product.api 模型 API、流式与成本 · 5 单元  ← app.prompt.basics
    app.product.architecture 应用架构与路由 · 5 单元  ← app.prompt.workflow、app.rag.arch
    app.product.memory 记忆与用户状态 · 4 单元  ← app.prompt.context、app.product.architecture
    app.product.eval 应用评估与质量门禁 · 4 单元  ← app.product.architecture、app.rag.eval
    app.product.safety 应用安全、隐私与合规 · 4 单元  ← app.prompt.injection、app.product.architecture
    app.product.delivery 需求、交付与体验 · 5 单元  ← app.product.eval

Agent 智能体  /learn/agents/
  Agent 基础、推理、规划与决策  #found
    agt.found.concepts Agent 定义、类型与历史 · 5 单元
    agt.found.llm LLM Agent 架构范式 · 5 单元  ← agt.found.concepts、core.posttrain.sft
    agt.found.reasoning Agent 推理 · 5 单元  ← agt.found.llm、core.reasoning.cot
    agt.found.planning 任务分解与规划 · 5 单元  ← agt.found.reasoning、fnd.math.discrete
    agt.found.search 搜索与树搜索 · 5 单元  ← core.reasoning.search、fnd.eng.algorithms
    agt.found.memory 记忆机制 · 5 单元  ← agt.found.llm
    agt.found.decision 决策理论、不确定性与风险 · 5 单元  ← fnd.math.probability、fnd.ml.learning
    agt.found.reflection 反思、自我修正与元认知 · 5 单元  ← agt.found.reasoning
    agt.found.world 世界模型与环境交互 · 4 单元  ← agt.found.decision、core.rl.foundations
    agt.found.limits 失败模式、可靠性与理论边界 · 5 单元  ← agt.found.reasoning、agt.found.llm
  Agent Harness  #harness
    agt.harness.loop Agent Loop 与状态机 · 6 单元  ← agt.found.concepts、agt.found.llm、core.posttrain.sft
    agt.harness.tools 工具定义与函数调用 · 5 单元  ← agt.harness.loop
    agt.harness.protocols 工具协议与互操作 · 5 单元  ← agt.harness.tools
    agt.harness.context 上下文管理、压缩与工件 · 5 单元  ← agt.harness.loop
    agt.harness.permissions 权限、审批与安全边界 · 5 单元  ← agt.harness.tools
    agt.harness.recovery 持久化、幂等与故障恢复 · 5 单元  ← agt.harness.loop
    agt.harness.verification 验证器、测试与反馈 · 4 单元  ← agt.harness.loop
    agt.harness.coding Coding Agent · 5 单元  ← agt.harness.tools、agt.harness.verification、agt.harness.context
    agt.harness.computer Computer-Use 与浏览器 Agent · 5 单元  ← agt.harness.tools、agt.harness.verification、core.mm.vlm
    agt.harness.subagent 子代理与任务委派 · 4 单元  ← agt.harness.tools、agt.harness.context
    agt.harness.patterns 设计模式与编排 · 5 单元  ← agt.harness.loop、agt.found.planning
    agt.harness.eval Harness 评估与可观测性 · 7 单元  ← agt.harness.loop、agt.harness.verification
    agt.harness.research 深度研究 Agent（Deep Research） · 4 单元  ← agt.harness.loop、agt.harness.tools、agt.harness.context
    agt.harness.realtime 实时语音与全双工 Agent · 4 单元  ← agt.harness.loop、agt.harness.tools、agt.harness.context
  Agent Infrastructure  #infra
    agt.infra.runtime 沙箱、容器与执行环境 · 6 单元  ← fnd.eng.os
    agt.infra.workspace 文件系统、工作区与版本 · 4 单元  ← fnd.eng.os
    agt.infra.scheduling 队列、租约、并发与配额 · 4 单元  ← fnd.eng.os、fnd.eng.networks、sys.train.cluster
    agt.infra.persistence 状态存储与事件日志 · 5 单元  ← fnd.eng.networks
    agt.infra.observability 追踪、审计与成本 · 4 单元  ← agt.harness.loop
    agt.infra.tools 工具注册中心与权限网关 · 4 单元  ← agt.harness.tools、agt.harness.permissions
    agt.infra.scaling 多租户与弹性扩缩容 · 5 单元  ← agt.infra.scheduling、sys.inf.reliability
    agt.infra.security 供应链、密钥与网络隔离 · 5 单元  ← fnd.eng.networks
    agt.infra.deployment 平台部署与运维 · 5 单元  ← agt.infra.scaling、sys.inf.reliability
  Multi-Agent 与自主学习  #multi
    agt.multi.protocols 多 Agent 通信与协议 · 5 单元  ← agt.harness.protocols、agt.harness.loop
    agt.multi.topology 协作拓扑与角色分工 · 5 单元  ← agt.found.llm、agt.found.planning
    agt.multi.coordination 规划、协商与冲突解决 · 4 单元  ← agt.found.planning、agt.multi.topology
    agt.multi.frameworks 多 Agent 框架 · 4 单元  ← agt.multi.topology、agt.multi.protocols
    agt.multi.failure 通信开销与错误传播 · 4 单元  ← agt.multi.protocols、agt.multi.topology
    agt.multi.learning 多 Agent 学习与经验迁移 · 5 单元  ← agt.found.memory、core.rl.foundations
    agt.multi.evolve 自我进化与开放式学习 · 4 单元  ← agt.multi.learning、agt.found.reflection
    agt.multi.eval 多 Agent 评估 · 4 单元  ← ev.eval.agent、agt.multi.failure
    agt.multi.emergence 涌现行为、社会模拟与安全 · 4 单元  ← agt.multi.topology、ev.safe.agent

评估、安全与研究  /learn/eval/
  模型与 Agent 评估  #eval
    ev.eval.theory 评估理论、指标与基准设计 · 6 单元  ← fnd.ml.statistics
    ev.eval.benchmarks 静态基准与能力测量 · 5 单元  ← ev.eval.theory
    ev.eval.dynamic 动态、自适应与抗污染评估 · 5 单元  ← ev.eval.benchmarks
    ev.eval.human 人评、标注一致性与盲评 · 4 单元  ← ev.eval.theory、fnd.ml.statistics
    ev.eval.judge LLM-as-a-Judge 与裁判校准 · 6 单元  ← ev.eval.human
    ev.eval.generation 生成质量评估 · 4 单元  ← ev.eval.theory、core.reasoning.limits
    ev.eval.agent Agent 与多轮任务评估 · 4 单元  ← ev.eval.theory
    ev.eval.rag 检索与 RAG 评估 · 4 单元  ← ev.eval.generation
    ev.eval.safety 安全与红队评估 · 5 单元  ← ev.eval.theory、core.posttrain.behavior
    ev.eval.stats 统计显著性与不确定性 · 5 单元  ← fnd.ml.statistics
    ev.eval.context 长上下文评估 · 4 单元  ← ev.eval.benchmarks、ev.eval.stats
    ev.eval.embodied 具身智能评测与安全评估 · 3 单元  ← ev.eval.theory、ev.eval.stats
  AI 安全、对齐与可解释性  #safe
    ev.safe.alignment 对齐问题与理论 · 5 单元  ← core.posttrain.rlhf、core.posttrain.theory
    ev.safe.harm 风险分类与危害 · 5 单元  ← core.mm.eval
    ev.safe.attack 越狱、注入与对抗攻击 · 4 单元  ← core.posttrain.behavior
    ev.safe.defense 防御、红队与系统卡 · 6 单元  ← ev.safe.attack、ev.safe.alignment
    ev.safe.privacy 隐私、记忆与数据保护 · 5 单元  ← core.pretrain.dedup、fnd.ml.statistics
    ev.safe.interp 可解释性方法与探测 · 6 单元  ← core.arch.attention、fnd.dl.neural
    ev.safe.mech 机制可解释性与电路 · 7 单元  ← ev.safe.interp、core.arch.theory
    ev.safe.agent Agent 安全与权限滥用 · 6 单元  ← ev.safe.attack
    ev.safe.governance 治理、法规与标准 · 5 单元  ← ev.safe.harm、core.posttrain.theory
    ev.safe.science 对齐科学与可扩展监督 · 5 单元  ← ev.safe.alignment、core.posttrain.rlhf
    ev.safe.control AI Control：抗颠覆的部署协议 · 5 单元  ← ev.safe.attack、ev.safe.defense、core.posttrain.behavior
    ev.safe.capability 危险能力、评估感知与策略行为 · 5 单元  ← ev.safe.harm、ev.safe.alignment
    ev.safe.multimodal 多模态安全：视觉、音频与跨模态攻击 · 5 单元  ← ev.safe.attack、ev.safe.defense、core.mm.vlm
  科学研究方法与实验理论  #res
    ev.res.method 研究问题、假设与可证伪性 · 5 单元  ← fnd.ml.statistics
    ev.res.experiment 对照实验、消融与混杂 · 5 单元  ← ev.res.method、fnd.ml.statistics
    ev.res.stats 统计推断与效应量 · 5 单元  ← fnd.ml.statistics
    ev.res.repro 可复现性与实验管理 · 5 单元  ← fnd.eng.python、ev.res.experiment
    ev.res.artifact 论文、模型卡、数据卡与开源 · 4 单元  ← ev.res.method、ev.res.repro
    ev.res.literature 文献阅读、综述与证据分级 · 4 单元  ← ev.res.method
    ev.res.scaling 小规模实验与规模化外推 · 5 单元  ← ev.res.experiment、core.pretrain.scaling
    ev.res.ethics 研究伦理、许可与审稿 · 4 单元  ← ev.res.method、ev.res.literature
    ev.res.automation AI 驱动的科研自动化与自动发现 · 5 单元  ← ev.res.method、ev.res.experiment、ev.res.repro
    ev.res.integrity 元科学、泄漏与科研诚信 · 4 单元  ← ev.res.method、ev.res.literature
```

<!-- catalog:end -->

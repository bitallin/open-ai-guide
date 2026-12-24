# 写作简报 · 数据选择、配比与课程

- 主题 ID：`core.pretrain.mixture`
- 所属方向：`core.pretrain` · 预训练与数据
- 主题页文件：`src/content/handbook/core/pretrain/mixture.md`
- 单元目录：`src/content/handbook/core/pretrain/mixture/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.pretrain.sources, core.pretrain.quality
- 相关主题：core.pretrain.scaling, core.pretrain.midtrain, core.pretrain.dedup, core.pretrain.synthetic
- 方向调研笔记：`docs/core-theory/research/core.pretrain.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

数据配比决定有限训练算力下各来源与领域的权重。DoReMi 学习域权重，Data Mixing Laws 用少量实验预测混合损失，RegMix 将配比选择视为回归，DSIR 按目标分布重要性采样；课程与退火策略则在训练过程中改变数据顺序与质量。配比优化容易对验证集或目标任务过拟合，需要在固定 token 预算下评估并报告方差。

## 本模块知识单元（按顺序写独立文件）

### 1. 领域权重与混合规律（`core.pretrain.mixture.weights`）
- 文件：`src/content/handbook/core/pretrain/mixture/weights.md`
- order：1
- 摘要：预训练语料通常按域（网页、代码、数学、百科等）采样，域权重显著影响收敛速度与下游能力。DoReMi 用小型代理模型与组分布鲁棒优化学习权重；Data Mixing Laws 把验证损失建模为各域比例的幂律函数；RegMix 用回归从小实验预测大规模最佳配比。
- 必须覆盖的要点：
  - 域权重决定每步见到各来源的概率，是低成本且高杠杆的设计变量
  - DoReMi 在代理模型上用 group DRO 学习能降低 worst-domain 损失的权重
  - Data Mixing Laws 用幂律或多项式拟合混合比例到验证损失的关系
  - RegMix 用少量小规模实验回归预测大模型的最佳数据配比
- 绑定来源 ID：mixing-laws-2024、regmix-2024

### 2. 数据选择与重要性重采样（`core.pretrain.mixture.selection`）
- 文件：`src/content/handbook/core/pretrain/mixture/selection.md`
- order：2
- 摘要：不同于域权重，数据选择在样本粒度决定取舍。DSIR 用目标分布与源分布的重要性权重做重采样，适合为目标任务挑选预训练数据；分类器打分、困惑度筛选与质量过滤可组合。其风险是选择偏差、分布外泛化下降与评估集泄漏。
- 必须覆盖的要点：
  - DSIR 用目标分布与源分布的似然比作为重要性权重进行重采样
  - 样本级选择可针对代码、数学或特定领域，减少无关数据
  - 选择会改变数据分布，可能牺牲通用能力与长尾知识
  - 用目标任务数据构造选择器时，必须避免把评测集信息泄漏进训练
- 绑定来源 ID：dsir-2023、dclm-2024

### 3. 课程、数据顺序与阶段训练（`core.pretrain.mixture.curriculum`）
- 文件：`src/content/handbook/core/pretrain/mixture/curriculum.md`
- order：3
- 摘要：课程学习按由易到难或按能力阶段组织样本；大模型实践更多是分阶段混合：主训练用大规模网页，后期增加高质量、合成、数学与代码比例并退火。数据顺序与阶段的影响常被忽略，但 Llama 3 等报告显示退火阶段可明显提升基准。
- 必须覆盖的要点：
  - 课程学习可按难度、长度、领域或模型能力动态调整样本顺序
  - 大模型预训练常分主阶段与退火阶段，配比随阶段切换
  - 数据顺序在固定 token 预算下可能影响收敛与最终质量
  - 阶段设计需与学习率调度、上下文长度扩展相协调
- 绑定来源 ID：curriculum-survey-2021、llama3-2024

### 4. 退火、冷却与配比调度（`core.pretrain.mixture.annealing`）
- 文件：`src/content/handbook/core/pretrain/mixture/annealing.md`
- order：4
- 摘要：退火阶段在训练后段切换到高质量语料并配合学习率冷却，使模型在有限额外算力下获得提升。Llama 3 与 MiniCPM 等工作把数据配比与学习率调度（如 WSD）联合设计；收益与模型规模、数据重复及评测相关性需独立验证，避免把基准提升误归因于数据本身。
- 必须覆盖的要点：
  - 退火阶段提高高质量、数学、代码与合成数据的采样比例
  - 学习率冷却与数据切换同步，可放大退火数据的收益
  - WSD 调度在稳定阶段保持学习率、末段短促衰减，便于反复退火
  - 退火可能对特定基准收益更大，需要多任务评测与消融
- 绑定来源 ID：llama3-2024、minicpm-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `doremi` · paper · 2023 · DoReMi: Optimizing Data Mixtures Speeds Up Language Model Pretraining — Xie et al.；同行评议（NeurIPS 2023）；数据域配比优化 https://arxiv.org/abs/2305.10429
- `mixing-laws-2024` · paper · 2024 · Data Mixing Laws: Optimizing Data Mixtures by Predicting Language Modeling Performance — Ye et al.；预印本；数据混合比例与验证损失的可预测关系 https://arxiv.org/abs/2403.16952
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783

单元绑定来源：
- `curriculum-survey-2021` · paper · 2021 · Curriculum Learning: A Survey — Wang et al.；预印本；课程学习定义、策略与分类综述 https://arxiv.org/abs/2101.10382
- `dclm-2024` · paper · 2024 · DataComp-LM: In search of the next generation of training sets for language models — Li et al.；预印本；受控数据配比与 fastText 质量分类器基线 https://arxiv.org/abs/2406.11794
- `dsir-2023` · paper · 2023 · Data Selection for Language Models via Importance Resampling — Xie et al.；同行评议（NeurIPS 2023）；基于重要性重采样的目标分布数据选择 https://arxiv.org/abs/2302.03169
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783
- `minicpm-2024` · paper · 2024 · MiniCPM: Unveiling the Potential of Small Language Models with Scalable Training Strategies — Hu et al.；预印本；WSD 学习率调度、过训练小模型与数据配比实践 https://arxiv.org/abs/2404.06395
- `mixing-laws-2024` · paper · 2024 · Data Mixing Laws: Optimizing Data Mixtures by Predicting Language Modeling Performance — Ye et al.；预印本；数据混合比例与验证损失的可预测关系 https://arxiv.org/abs/2403.16952
- `regmix-2024` · paper · 2024 · RegMix: Data Mixture as Regression for Language Model Pre-training — Liu et al.；预印本；用小实验回归预测最佳数据配比 https://arxiv.org/abs/2407.01492

## 技术演进上下文

- 阶段「方法分化」：预训练路线分化：目标上 decoder-only 自回归成为主流，但 encoder-only、encoder-decoder、FIM 与多 token 预测仍有空间；规模上稠密与 MoE、全精度与低精度、固定训练长度与过训练及推理最优并存；数据上网页过滤、精选高质量、合成数据与领域 mid-training 形成不同配比。（局限：各路线依赖不同数据与算力口径，最优方案随部署成本与任务变化，难以直接比较。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：核心阶段 · 数据、混合与训练稳定性
- 大模型数据工程师（`data`）：核心阶段 · 配比、合成数据与课程

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

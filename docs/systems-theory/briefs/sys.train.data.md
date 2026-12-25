# 写作简报 · 数据预处理与加载系统

- 主题 ID：`sys.train.data`
- 所属方向：`sys.train` · 大模型训练系统
- 主题页文件：`src/content/handbook/systems/train/data.md`
- 单元目录：`src/content/handbook/systems/train/data/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.eng.os, fnd.dl.training
- 相关主题：sys.hw.storage, core.pretrain.sources, core.pretrain.quality, core.pretrain.mixture
- 方向调研笔记：`docs/systems-theory/research/sys.train.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

预训练数据管线把原始网页/代码/书籍转为 token 序列：清洗、去重、过滤、配比与 tokenize 后，以分片、打包与流式读取供给训练；管线吞吐、确定性与可追溯性直接影响训练成本与数据质量。

## 本模块知识单元（按顺序写独立文件）

### 1. 清洗、去重与过滤管线（`sys.train.data.pipeline`）
- 文件：`src/content/handbook/systems/train/data/pipeline.md`
- order：1
- 摘要：原始语料要经过语言识别、抽取、启发式过滤、去重与质量分类才能进入训练；Dolma 等开放管线把每一步工具化并保留处理标签，保证可复现与可审计。
- 必须覆盖的要点：
  - HTML 抽取、语言识别与规则过滤去除模板、乱码与低质页面
  - MinHash/SimHash 近似去重与 URL/文档级精确去重减少重复记忆与算力浪费
  - 质量分类器与毒性过滤需权衡覆盖率与误伤，公开规则便于复现
  - 保存文档来源、过滤原因与管线版本，支持数据配比实验与污染追溯
- 绑定来源 ID：dolma-2024、dclm-2024、fineweb-2024

### 2. 数据配比与课程（`sys.train.data.mixture`）
- 文件：`src/content/handbook/systems/train/data/mixture.md`
- order：2
- 摘要：不同来源的数据在 token 数与质量上差异很大，配比直接决定模型能力与收敛速度；DoReMi 用参考模型与代理模型动态调整域权重，实践上还需小规模消融后再外推到大规模。
- 必须覆盖的要点：
  - 域权重（web/code/math/books）影响下游能力与训练稳定性
  - DoReMi 用 group DRO 目标与参考模型损失调整各域采样比例
  - 课程学习与阶段退火调整数据分布，如长上下文与高质量数据后期加入
  - 配比实验需控制 token 预算与评估任务，避免小规模结论误导
- 绑定来源 ID：doremi、dolma-2024、llama3-2024

### 3. Tokenize、打包与分片格式（`sys.train.data.packing`）
- 文件：`src/content/handbook/systems/train/data/packing.md`
- order：3
- 摘要：文本经 BPE 分词后拼接打包为固定长度序列以提高有效 token 比例，同时用遮罩阻断跨样本注意力；数据以 tar/parquet/MDS 分片存储，配合索引与随机访问支持大规模并行加载。
- 必须覆盖的要点：
  - packing 减少 padding 浪费，通常将多条短文档拼至上下文长度
  - 跨文档注意力需通过 attention mask 或重置位置编码隔离，否则产生伪依赖
  - 分片大小与数量影响并行读吞吐、打乱粒度与失败重试代价
  - 保存样本为 token id 而非原文，减少训练时 tokenize 开销
- 绑定来源 ID：dolma-2024、streaming-docs、nsp-2026

### 4. 流式加载、预取与训练确定性（`sys.train.data.loading`）
- 文件：`src/content/handbook/systems/train/data/loading.md`
- order：4
- 摘要：训练侧需要按全局批次切分数据并保证各 rank 不重叠、断点续训恢复位置一致；预取、异步传输与多 worker 缓解 I/O 抖动，而过慢的数据管线会让 GPU 等待。
- 必须覆盖的要点：
  - 按 global batch 与 rank 划分样本，确保 sampler 在中断后可从游标续接
  - 流式读取按分片顺序与 epoch 打乱结合，避免一次性解压全量语料
  - 多 worker 解码与 pin_memory 异步 H2D 隐藏 CPU/IO 延迟
  - 数据吞吐需大于 GPU 消费速度，否则表现为周期性 GPU 空转
- 绑定来源 ID：webdataset-repo、pytorch-data-docs、streaming-docs

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `dolma-2024` · paper · 2024 · Dolma: an Open Corpus of Three Trillion Tokens for Language Model Pretraining Research — Soldaini et al.；同行评议（ACL 2024）；公开语料、处理流水线与许可文档 https://arxiv.org/abs/2402.00159
- `doremi` · paper · 2023 · DoReMi: Optimizing Data Mixtures Speeds Up Language Model Pretraining — Xie et al.；同行评议（NeurIPS 2023）；数据域配比优化 https://arxiv.org/abs/2305.10429
- `ffcv` · paper · 2023 · FFCV: Accelerating Training by Removing Data Bottlenecks — Leclerc et al.；同行评议（CVPR 2023）；数据加载瓶颈与紧凑格式 https://arxiv.org/abs/2306.12517
- `streaming-docs` · docs · 2025 · MosaicML Streaming documentation — MosaicML Team；官方文档（一手）；分片流式数据集与断点续传 https://docs.mosaicml.com/projects/streaming/en/stable/

单元绑定来源：
- `dclm-2024` · paper · 2024 · DataComp-LM: In search of the next generation of training sets for language models — Li et al.；预印本；受控数据配比与 fastText 质量分类器基线 https://arxiv.org/abs/2406.11794
- `dolma-2024` · paper · 2024 · Dolma: an Open Corpus of Three Trillion Tokens for Language Model Pretraining Research — Soldaini et al.；同行评议（ACL 2024）；公开语料、处理流水线与许可文档 https://arxiv.org/abs/2402.00159
- `doremi` · paper · 2023 · DoReMi: Optimizing Data Mixtures Speeds Up Language Model Pretraining — Xie et al.；同行评议（NeurIPS 2023）；数据域配比优化 https://arxiv.org/abs/2305.10429
- `fineweb-2024` · paper · 2024 · The FineWeb Datasets: Decanting the Web for the Finest Text Data at Scale — Penedo et al.；预印本；15T token 开放网页语料与过滤消融 https://arxiv.org/abs/2406.17557
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783
- `nsp-2026` · paper · 2026 · NSP: Accelerating Variable-Length LLM Training via Nested Sequence Parallelism — Yi'ou Wang, Xiaoyang Li, Yijie Zheng et al.；NSP：变长 LLM 训练的嵌套序列并行 https://arxiv.org/abs/2609.22755
- `pytorch-data-docs` · docs · 2025 · PyTorch DataLoader documentation — PyTorch Team；官方文档（一手） https://docs.pytorch.org/docs/stable/data.html
- `streaming-docs` · docs · 2025 · MosaicML Streaming documentation — MosaicML Team；官方文档（一手）；分片流式数据集与断点续传 https://docs.mosaicml.com/projects/streaming/en/stable/
- `webdataset-repo` · project · 2025 · WebDataset repository — WebDataset Contributors；开源项目（一手）；tar 分片流式数据格式 https://github.com/webdataset/webdataset

## 技术演进上下文

- 阶段「问题背景」：模型参数量与训练 token 数迅速超出单卡显存与算力，训练必须跨多张 GPU；同时数据规模增大，数据加载与预处理成为不可忽视的供给环节，单机时代的训练栈不再适用。（局限：单卡优化无法线性外推，跨卡后显存、通信与同步开销会抵消增加硬件的收益。）
- 阶段「核心瓶颈」：优化器状态与激活带来显存墙，跨节点 AllReduce 带来通信墙，流水线气泡与数据加载让 GPU 空转；万卡规模下硬件故障与慢卡进一步拉低有效算力，系统进入多瓶颈并存阶段。（局限：各瓶颈相互耦合，压缩通信会增加计算，减少显存会增加重算，局部优化容易顾此失彼。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：进阶 · 长上下文与训练系统扩展
- 大模型数据工程师（`data`）：核心阶段 · 数据管线系统与效果验证
- AI Infra 工程师（`ai-infra`）：核心阶段 · 分布式训练系统

## 写作要求

严格遵循 `docs/systems-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain systems` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

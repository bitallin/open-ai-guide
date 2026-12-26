---
uid: sys.train.data
kind: topic
title: "数据预处理与加载系统"
description: "串联清洗去重、配比课程、tokenize 打包、流式加载与语料/后训练数据管线，建立训练数据系统的可审计性、供给吞吐、确定性与版本回放地图。"
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

训练数据管线把原始网页、代码、书籍与论文转成喂给 GPU 的 token 批次，并把 SFT/偏好/过程/轨迹/安全等后训练数据组织成可版本化、可回放的数据视图，回答五问：洗掉多少、留下什么；各域占多少 token；文本如何变成定长序列；每个训练步如何按时、按序、不重复地取数；以及跨预训练、后训练与评估的数据如何版本化、回放、去重与审计。前四问互相牵制：阈值改动成倍改变原始页面需求；按文档采样让长文档域占比翻倍；无文档掩码或边界损失制造伪依赖；预取读过头或按 step 切阶段让续训后顺序与曲线跳变。学完应能画出全链路并说明每步保留率、成本与元数据；判断供给瓶颈；设计预取、分片打包与可恢复续训；用受控实验评估配比与课程；为后训练数据设计 schema、版本/血缘、模型评分/合成、回放与训练—评估隔离。

## 知识树：六个单元的分工

| 顺序 | 知识单元 | 核心问题 | 主要产出 |
| --- | --- | --- | --- |
| 1 | [清洗、去重与过滤管线](unit:sys.train.data.pipeline) | 脏页面如何变成带标签文档？ | 抽取/语言/规则/去重/质量毒性；保留率与预算；标签审计 |
| 2 | [数据配比与课程](unit:sys.train.data.mixture) | 域权重如何影响能力？ | DoReMi group DRO；token/文档换算与轮次；token 赤字与退火 |
| 3 | [Tokenize、打包与分片格式](unit:sys.train.data.packing) | 文本如何变成 token 分片并安全装箱？ | BPE 与 token id 宽度；BFD 装箱；掩码/varlen 成本；边界损失 |
| 4 | [流式加载、预取与训练确定性](unit:sys.train.data.loading) | 每 rank 如何按 global batch 不重不漏取数？ | DP 切分；供给/预取/慢 rank 公式；无状态采样与可恢复游标 |
| 5 | [语料处理平台：分布式执行、幂等回填与数据血统](unit:sys.train.data.corpus-infra) | 如何把前面的步骤组织成可复现、可回填、可审计的数据工厂？ | DAG 与重试/尾延迟；幂等写入与确定性；物化/流式边界；回填成本；列式与表格式；manifest/血统；单位 token 成本 |
| 6 | [后训练数据管线：Schema、版本、合成与回放](unit:sys.train.data.posttrain) | SFT/偏好/过程/RLVR/轨迹/安全/反馈数据如何可版本化、可回放、可审计？ | 统一 envelope/schema；生成/评分/验证通过率与单位合格成本；纯度/假阳假阴；版本/血缘/隔离；混合/回放/删除传播 |

<figure class="theory-figure">
<svg viewBox="0 0 720 190" role="img" aria-labelledby="data-map-title data-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="data-map-title">数据预处理与加载系统的四个单元关系</title>
<desc id="data-map-desc">从左到右四个单元：清洗去重与过滤把原始抓取变成带标签的文档，配比与课程决定每类文档的 token 份额，tokenize 打包把文档变成定长序列与 token 分片，流式加载按 global batch 和 rank 供给训练。前三个单元的输出是第四个单元的输入约束。</desc>
<defs><marker id="data-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="8" y="36" width="150" height="62" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="18" y="60">1 清洗去重与过滤</text><text x="18" y="80" font-size="10" fill="#586779">保留率 · 标签 · 审计</text>
<rect x="184" y="36" width="150" height="62" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="194" y="60">2 配比与课程</text><text x="194" y="80" font-size="10" fill="#586779">域权重 · 轮次 · 退火</text>
<rect x="360" y="36" width="160" height="62" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="370" y="60">3 Tokenize 与打包</text><text x="370" y="80" font-size="10" fill="#586779">token id · 装箱 · 分片</text>
<rect x="546" y="36" width="166" height="62" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="556" y="60">4 流式加载与确定性</text><text x="556" y="80" font-size="10" fill="#586779">批次 · 预取 · 游标</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none" marker-end="url(#data-arrow)">
<path d="M158 67 H182"/><path d="M334 67 H358"/><path d="M520 67 H544"/>
</g>
<text x="10" y="140" font-family="sans-serif" font-size="12" fill="#586779">原始抓取 → 带标签文档 → token 份额 → token 分片 → 每个 rank 的训练批次。</text>
<text x="10" y="162" font-family="sans-serif" font-size="11" fill="#586779">单元 4 的供给约束（吞吐、尾延迟、确定性）反向决定单元 3 的分片粒度与单元 2 的采样实现。</text>
</svg>
<figcaption>
图 1：四个单元从原始抓取到训练批次的依赖链；配比以 token 计，打包改变样本形态，加载决定每个 rank 看到什么，偏差沿链路放大。
</figcaption>
</figure>

前四个单元回答“留什么、占多少、怎么装、怎么送”，第五单元把这些步骤组织成可重放、可回填、可审计的语料平台，第六单元把同一套版本化/回放/审计原则扩展到后训练的多类型数据与模型评分/合成/轨迹数据。过滤、去重、配比理论与打包等价性归 [数据质量过滤](topic:core.pretrain.quality)、[去重、污染与隐私](topic:core.pretrain.dedup)、[数据选择、配比与课程](topic:core.pretrain.mixture) 与 [序列打包、文档边界与注意力掩码](unit:core.pretrain.batch.packing)；本主题讲系统实现、成本、格式与确定性。

## 在技术演进主线中的位置

数据管线从规则脚本演变为可审计发布物。2024 年前后，[Dolma](source:dolma-2024)（ACL 2024，**同行评议**）公开 3T token 语料与标签，[FineWeb](source:fineweb-2024)（2024，**预印本**）公开 15T token 网页语料，[DCLM](source:dclm-2024)（2024，**预印本**）提供数据池与质量分类器基线；配比侧 [DoReMi](source:doremi)（NeurIPS 2023，**同行评议**）用 group DRO 学域权重，[Llama 3](source:llama3-2024)（2024，**技术报告**）报告 15T token、128K 词表与多阶段长上下文；[MosaicML Streaming](source:streaming-docs)（2025，**官方文档，一手**）把分片、确定性洗牌与续传做成库能力。2025–2026 年，后训练数据基础设施（统一 schema、版本/可复现、模型生成/评分扩展、Agent 轨迹/环境回放）成为专门岗位与平台问题，数据从“静态清洗产物”变成持续回流、评分/合成/回放并存的资产。见 [大模型训练系统演进主线](story:sys.train)。

## 先修、关联与岗位路线

硬先修是 [操作系统](topic:fnd.eng.os) 与 [深度学习训练](topic:fnd.dl.training)；建议先读 [数据质量过滤](topic:core.pretrain.quality) 与 [数据选择、配比与课程](topic:core.pretrain.mixture)，分词见 [分词算法](topic:core.token.algorithms)。岗位：[大模型数据工程师](path:data) 的核心，也是 [大模型预训练工程师](path:pretraining) 与 [AI Infra 工程师](path:ai-infra) 的基础，属于 [大模型训练系统](branch:sys.train)；与硬件/I/O、效率口径的分工见下。

## 学习路线与学习成果

路线 A：按 1→2→3→4→5→6 阅读，每单元完成一次手算与自测（保留率与 token 预算；DoReMi 与有效轮次；packing、token 宽度与分片；供给、预取与慢 rank；DAG/回填与血统；后训练通过率/纯度/单位成本与版本隔离）。路线 B：从问题切入——token 不够看单元 1，占比漂移看 2，利用率随分片切换掉坑看 3–4，续训异常看游标协议。路线 C：选一篇 2024 年后的工作，用本主题账本复算保留率与有效轮次。

学习成果：能画出全链路并说明每步输入输出、保留率、成本与元数据；能判断供给瓶颈并设计预取、分片与可恢复续训；能算 packing 利用率、掩码内存与 token 宽度，识别跨文档泄漏与边界损失；能为后训练数据设计统一 schema、manifest/版本/血缘、质量门禁、回放与训练—评估隔离。

## 研究前沿与开放问题

前沿三条线：开放语料与可复现管线（[Dolma](source:dolma-2024)，ACL 2024，**同行评议**；[FineWeb](source:fineweb-2024)，2024，**预印本**；[DCLM](source:dclm-2024)，2024，**预印本**）；配比与课程（[DoReMi](source:doremi)，NeurIPS 2023，**同行评议**；[Llama 3](source:llama3-2024)，2024，**技术报告**）；后训练数据平台与模型评分/合成治理（[MosaicML Streaming 文档](source:streaming-docs)，2025，**官方文档，一手**；[NSP](source:nsp-2026)，2026，**预印本**）。

开放问题：⓪ 后训练多类型数据（SFT/偏好/过程/轨迹/评分/安全）的统一 schema、版本/许可与防泄漏如何标准化；① 小规模消融能否预测过滤阈值与配比的大规模收益；② 多语言、代码、数学与长尾文本的过滤器校准；③ 质量、长度、长上下文与合成数据的联合调度；④ 打包 bin 内按文档/域归因损失；⑤ 续训、弹性与异步预取统一已消费语义与游标 schema。

## 单元阅读顺序与检查方式

1. [清洗、去重与过滤管线](unit:sys.train.data.pipeline)（order 1）：算保留率与 token 预算，解释 MinHash/LSH 与去重算力收益。
2. [数据配比与课程](unit:sys.train.data.mixture)（order 2）：写 DoReMi 更新，算有效轮次与 token/文档换算，设计固定预算消融。
3. [Tokenize、打包与分片格式](unit:sys.train.data.packing)（order 3）：算 packing 利用率、掩码内存、128K 词表宽度与分片数。
4. [流式加载、预取与训练确定性](unit:sys.train.data.loading)（order 4）：写两种 batch 映射，算供给与预取，解释慢 rank 放大与续训协议。
5. [语料处理平台：分布式执行、幂等回填与数据血统](unit:sys.train.data.corpus-infra)（order 5）：画 DAG 与重试/幂等边界，算回填窗口与尾延迟，写 manifest/血统字段。
6. [后训练数据管线：Schema、版本、合成与回放](unit:sys.train.data.posttrain)（order 6）：设计统一 schema/manifest，算通过率、接受纯度与单位合格成本，写训练—评估隔离/回放/删除方案。

检查方式：给定 1T token 预算，数据够不够、最贵一步在哪？占比与配置不符时，是采样口径、分片权重、窗口方差还是 tokenizer 不一致？利用率锯齿与续训异常时，是供给不足、慢 rank，还是游标与顺序问题？

## 边界说明

本主题只覆盖数据算法与管线：存储介质、并行文件系统、页缓存与 GDS 属 [存储层次与数据供给](topic:sys.hw.storage)；MFU、goodput 与容量规划属 [吞吐、MFU 与成本](topic:sys.train.efficiency)；去重/质量/配比理论与污染研究属 [数据质量过滤](topic:core.pretrain.quality)；并行、显存、通信、框架与集群属 [大模型训练系统](branch:sys.train)。

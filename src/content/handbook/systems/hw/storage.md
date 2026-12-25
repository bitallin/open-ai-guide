---
uid: sys.hw.storage
kind: topic
title: "存储层次与数据供给"
description: "从容量、带宽与延迟的层级权衡出发，串联数据加载、分片流式、缓存与检查点暂存、GPUDirect Storage 与分层 I/O，建立训练与推理数据供给的定量分析与选型能力。"
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

算力峰值只有在数据按时到达时才兑现。70B 模型训练状态约 1.12 TB，而 8 张 H100 的 HBM 只有 640 GB；一次检查点约 980 GB，按 10 GB/s 直写对象存储需 98 秒，一步训练约 152 秒。供给不足会让 GPU 从“算不动”变成“等数据”。

学完本模块，你应能：① 估算各层容量/带宽/延迟并推导 offload 条件；② 设计 worker/预取与分片流式读取并复算元数据/等待；③ 设计检查点打包/暂存/异步上传并复算写与重启；④ 解释 page cache/淘汰、GDS 回退与 CXL/统一内存/SSD 分层边界。

## 知识树：五个单元的分工

单元 1 提供容量、带宽、延迟与 offload 条件的共同语言；单元 2 与 3 覆盖数据加载管线及分片/并行文件系统；单元 4 覆盖缓存、检查点暂存与预取/淘汰；单元 5 接通直通 I/O、CXL 与 KV/权重分层。

| 顺序 | 知识单元 | 核心问题 | 主要产出与边界 |
| --- | --- | --- | --- |
| 1 | [存储层次与带宽/容量权衡](unit:sys.hw.storage.hierarchy) | HBM 为什么不够？offload 何时划算？ | 层次表、带宽比、offload 阈值与 70B 手算 |
| 2 | [数据加载管线与预取](unit:sys.hw.storage.dataloading) | 数据怎样按 GPU 节拍送达？瓶颈在哪？ | 管线/worker/预取/H2D、`pin_memory`、FFCV、等待与诊断 |
| 3 | [分片、流式与 WebDataset 格式](unit:sys.hw.storage.sharding) | 分片怎样并行、洗牌与续传？ | 并行文件系统对照、WebDataset/MDS、rank/epoch、分片大小与元数据 |
| 4 | [缓存、打包与预取调度](unit:sys.hw.storage.caching) | 缓存/暂存如何影响命中与停顿？ | page cache、LRU/LFU、检查点打包与本地 NVMe 异步上传、公平性 |
| 5 | [GPUDirect Storage、CXL 与分层 I/O](unit:sys.hw.storage.gds) | 如何绕过主机拷贝？CXL/SSD 分层何时有效？ | GDS 路径与 cuFile、回退、CXL/Grace Hopper、KV/权重分层 |

<figure class="theory-figure">
<svg viewBox="0 0 720 160" role="img" aria-labelledby="stor-map-title stor-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="stor-map-title">存储层次与数据供给的五个单元关系</title>
<desc id="stor-map-desc">五单元：存储层次、数据加载与预取、分片流式、缓存与检查点暂存、GDS 与分层 IO；前者为基础，中间三者覆盖读写路径，最后接通直通与容量扩展。</desc>
<defs><marker id="stor-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="8" y="50" width="128" height="56" rx="7" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="16" y="72">1 存储层次</text>
<rect x="152" y="50" width="128" height="56" rx="7" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="160" y="72">2 数据加载与预取</text><text x="160" y="90" font-size="10" fill="#586779">worker·prefetch</text>
<rect x="296" y="50" width="128" height="56" rx="7" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="304" y="72">3 分片与流式</text><text x="304" y="90" font-size="10" fill="#586779">WebDataset·MDS</text>
<rect x="440" y="50" width="128" height="56" rx="7" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="448" y="72">4 缓存与暂存</text>
<rect x="584" y="50" width="128" height="56" rx="7" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="592" y="72">5 GDS与分层 I/O</text><text x="592" y="90" font-size="10" fill="#586779">cuFile·CXL·KV</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none" marker-end="url(#stor-arrow)">
<path d="M136 78 H150"/><path d="M280 78 H294"/><path d="M424 78 H438"/><path d="M568 78 H582"/>
</g>
</svg>
<figcaption>图 1：单元 1 建立层次与容量/带宽条件；单元 2、3、4 覆盖数据加载、分片流式与缓存/检查点暂存；单元 5 把 GPUDirect Storage、CXL 与分层 I/O 接到读写路径上。</figcaption>
</figure>

## 在技术演进主线中的位置

演进可看作三次转移：从单机磁盘到并行文件系统与 NVMe；从文件与目录到分片、流式与清单，WebDataset 用 tar 分片与文件名 key，MosaicML Streaming 用 MDS 分片、确定性洗牌与断点续传（[Streaming 文档](source:streaming-docs)，2025，官方文档）；从周期检查点与 POSIX 拷贝到分层显存、异步持久化与直通 I/O，ZeRO-Infinity 用 CPU/NVMe 扩展显存（[ZeRO-Infinity](source:zero-infinity)，2021，同行评议，SC 2021），DCP 支持按 rank 分片与异步暂存，GDS 把 GPU–存储 DMA 直通工程化（[GDS 文档](source:gpudirect-storage-docs)，2026，官方文档），CXL 与 SSD KV 分层继续扩展容量层（[KV Cache 新内存墙](source:kv-cache-memory-wall-2026)，2026，预印本；[LoomKV](source:loomkv-2026)，2026，预印本）。共同矛盾是算力与容量增长快于带宽，优化转向“少搬、提前搬、并行搬、只搬需要的字节”。完整脉络见 [AI 计算系统演进主线](story:sys.hw)。

## 先修、关联与岗位路线

硬先修是 [GPU 架构与性能模型](topic:sys.hw.gpu) 与 [操作系统](topic:fnd.eng.os)；H2D 拷贝见 [CUDA 执行模型与访存组织](unit:sys.hw.kernels.cuda)。

| 关联主题 | 分工 |
| --- | --- |
| [数据预处理与加载系统](topic:sys.train.data) | 清洗、去重、配比、tokenize 与 packing；本模块讲读取、分片流式、预取与缓存 |
| [集群调度、容错与检查点](topic:sys.train.cluster) | MTBF/MTTR、goodput、检查点间隔与 checkpointless；本模块讲打包、暂存与恢复时间 |
| [KV Cache 与自回归解码](topic:sys.inf.kv) | KV 容量、分页、前缀复用与淘汰；本模块讲 KV 到 DRAM/SSD 的 I/O 与命中率 |

岗位路线上，本模块是 [大模型数据工程师](path:data)、[AI Infra 工程师](path:ai-infra)、[推理优化工程师](path:inference) 以及 Agent Infra/多模态岗位的基础。

## 学习路线与学习成果

路线 A：按 1→2→3→4→5 阅读，每单元至少手算一次。路线 B：GPU 利用率锯齿看单元 2/3，检查点/缓存命中看 4，模型放不下看 1，KV/权重加载慢看 5。路线 C：选 2024+ 工作核对硬件、精度、规模、基线与端到端收益。

可观察成果：① 推导 offload 阈值；② 设计 worker/预取与分片流式读取并定位元数据/CPU/等待；③ 设计检查点打包/暂存/上传并复算停顿与重启；④ 解释 page cache/淘汰、GDS、CXL 与 SSD 分层边界；⑤ 指出常见说法的条件与反例。

## 研究前沿与开放问题

2024 年后的代表工作：[AI and Memory Wall](source:ai-memory-wall)（2024，同行评议，IEEE Micro）量化算力—带宽剪刀差；[Streaming 文档](source:streaming-docs)（2025，官方文档）与 [WebDataset](source:webdataset-repo)（2025，开源项目）把确定性、断点续传与分片流式做成格式/库能力；[GDS 文档](source:gpudirect-storage-docs)（2026，官方文档）记录动态路由与 NVMe 驱动变化；[CXL Consortium](source:cxl-consortium)（2026，标准/规范官网）推动内存扩展/池化；[KV Cache 新内存墙](source:kv-cache-memory-wall-2026)（2026，预印本）与 [LoomKV](source:loomkv-2026)（2026，预印本）把 KV 压缩与 SSD 分层推到前沿。

开放问题：自动分层/预取如何随带宽、队列与命中率自适应；CXL 池化的延迟、QoS 与隔离；统一内存与 GDS 如何协同；KV 压缩/分层的正确性与可复现评测。

## 单元阅读顺序与检查方式

1. [存储层次与带宽/容量权衡](unit:sys.hw.storage.hierarchy)（order 1）——写层次表；复算 70B 状态、带宽比与阈值。
2. [数据加载管线与预取](unit:sys.hw.storage.dataloading)（order 2）——算 worker/预取/H2D 与等待比例；说明 `pin_memory`、FFCV。
3. [分片、流式与 WebDataset 格式](unit:sys.hw.storage.sharding)（order 3）——比较并行文件系统；算分片/元数据；写 rank/epoch/续传伪代码。
4. [缓存、打包与预取调度](unit:sys.hw.storage.caching)（order 4）——算 page cache/KV 命中率与 70B 检查点暂存/上传/重启；比较 LRU/LFU。
5. [GPUDirect Storage、CXL 与分层 I/O](unit:sys.hw.storage.gds)（order 5）——画直通与回退；算 GDS 收益与 KV 链路下界；说明 CXL/统一内存/SSD 边界。

检查方式：GPU 周期空转时瓶颈在元数据、CPU 解码、存储带宽还是预取？检查点恢复失败在打包、分片、manifest 还是重分片？KV/权重下沉后每 token/每步的字节与链路带宽是否允许？

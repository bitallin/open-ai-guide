---
uid: fnd.eng.networks
kind: topic
title: 网络、数据库与分布式基础
description: 从网络协议、关系数据库与存储引擎到复制共识和服务接口，建立模型系统运行所需的网络、存储与分布式一致性基础，并导航五个知识单元的学习路线、边界与研究前沿。
order: 4
reviewed: "2026-12-23"
status: published
---

## 模块问题与学习目标

当用户向一个 LLM 服务发起请求时，系统远不止“调用一次模型”：请求经过 DNS、TCP、TLS 与 HTTP 到达网关；网关把请求经 RPC 发给推理运行时；运行时读取缓存与数据库中的配额、会话与索引；模型产物、检查点与日志写入本地 WAL 或远端对象存储；多副本之间通过复制与共识决定谁可以写入、读请求如何保持一致；异步任务通过消息队列解耦并重试。任何一层对语义的理解错误，都可能表现为重复计费、陈旧读、丢数据、超时风暴或看似偶然的并发错误。

本模块要回答的核心问题是：**协议、数据库与分布式系统各自提供什么保证，这些保证依赖什么假设，在假设失效时会发生什么，以及工程上如何用合适的机制组合出可验证的正确性与性能。** 它不是产品配置手册，而是贯穿网络的“字节如何可靠到达”、数据库的“并发与持久化如何定义正确性”、存储的“写入何时真正落盘”、多副本的“一致性模型与故障容错如何取舍”，以及服务接口的“一次请求是否已经执行、消息会重复几次”。完成本模块后，你应能：

- 用分层与端到端原理解释 TCP、TLS 1.3、HTTP/1.1–3 与流式 API 的行为和失败模式；
- 分析索引、连接算法、事务隔离与 MVCC 的代价与正确性边界，识别写偏斜与实现差异；
- 推导存储布局、LSM compaction、WAL 恢复、`fsync` 与缓存失效的持久性和一致性边界；
- 区分线性一致、可串行化、CAP 与 PACELC，解释 Raft/Paxos、线性一致读、2PC 与 exactly-once 的前提；
- 为 RPC、消息队列与对象存储选择合适的接口与失败语义，设计幂等、限流与可观测性方案。

本主题的先修是 [操作系统](topic:fnd.eng.os)（进程与线程、虚拟内存、文件系统 I/O 与并发原语）；它同时依赖 [算法与数据结构](topic:fnd.eng.algorithms) 的复杂度、排序、哈希与树结构，并与 [数值计算与性能基础](topic:fnd.eng.hpc) 共享缓存、带宽与性能模型的语言。跨方向的直接连接包括 [推理引擎架构](topic:sys.inf.engine)、[集群调度、容错与检查点](topic:sys.train.cluster)、[存储层次与数据供给](topic:sys.hw.storage) 与 [Agent 状态存储与事件日志](topic:agt.infra.persistence)。

## 知识单元地图与分工

本模块由五个知识单元构成，顺序对应从协议到状态再到服务契约的递进关系。它们不是互不相关的五个专题：网络单元定义了接口与传输语义；数据库单元规定单机状态的事务边界；存储单元解释状态如何落盘、恢复与缓存；复制共识单元处理多副本下的故障与一致性；服务接口单元把前四者组织成可解耦的系统。

| 顺序 | 知识单元 | 核心问题 | 关键概念 | 与相邻单元的边界 |
| --- | --- | --- | --- | --- |
| 1 | [分层模型、TCP/IP 与 HTTP/TLS](unit:fnd.eng.networks.networking-http) | 字节如何可靠、安全、低延迟地到达应用？ | 分层与封装、DNS/NAT、TCP 握手与重传、CUBIC/BBR、HTTP/1.1–3、QUIC、TLS 1.3、连接池与流式接口 | 不讨论数据库事务与多副本共识；HTTP/2/3 与 TLS 细节归本单元 |
| 2 | [关系模型、索引与事务](unit:fnd.eng.networks.db-index-tx) | 并发读写时，什么结果是正确的？ | 关系模型与键、连接算法、B+ 树与覆盖索引、统计信息与 `EXPLAIN`、ACID、隔离级别、MVCC、PostgreSQL 快照隔离与 SSI | 事务隔离与查询访问路径归本单元；页布局、LSM、WAL 归单元 3；线性一致读归单元 4 |
| 3 | [存储布局、WAL 与缓存语义](unit:fnd.eng.networks.storage-wal-cache) | 数据如何布局、落盘、恢复并被缓存？ | 行存/列存、字典/RLE/位打包、向量化、B+ 树 vs LSM/SSTable、compaction、WAL、redo/undo、检查点、`fsync`、应用缓存模式与击穿/雪崩 | 不重复隔离级别与索引查询细节；不展开复制协议；读己之写只点出边界 |
| 4 | [复制、共识与容错](unit:fnd.eng.networks.replication-consensus) | 多副本在网络分区和崩溃下如何保持一致？ | 主从/多主/无主复制、状态机复制、线性/顺序/因果/最终一致、CAP/PACELC、quorum、FLP、Paxos、Raft、线性一致读、2PC、幂等与 exactly-once | 不重复单机事务与 WAL；不重讲 RPC 与消息投递细节 |
| 5 | [RPC、消息队列与对象存储](unit:fnd.eng.networks.rpc-messaging) | 服务之间如何调用、解耦并交换大块数据？ | gRPC/IDL、序列化与 schema、deadline、重试、幂等键、至少一次/恰好一次效果、队列/发布订阅/分区日志、消费位点、对象存储、API 网关与可观测性 | 不重讲 HTTP 协议与共识算法；聚焦接口契约与投递/存储语义 |

下图把五个单元放回一次典型请求的路径中，帮助读者建立“每一层由谁负责”的整体地图。

<figure class="theory-figure">
<svg viewBox="0 0 760 260" role="img" aria-labelledby="map-title map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="map-title">网络、数据库与分布式基础的知识地图</title>
<desc id="map-desc">从左到右展示一次请求的路径：客户端经 DNS、TCP/TLS 与 HTTP 到网关，网关通过 RPC 调用推理服务或写入消息队列，服务读取数据库与缓存，数据落盘到 WAL 或对象存储，多副本通过复制与共识保持一致。五个知识单元分别覆盖传输协议、服务接口、事务索引、持久化缓存与复制共识。</desc>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="20" y="40" width="100" height="48" rx="6" fill="#dce9f5" stroke="#8aa0b3"/>
<text x="48" y="69">客户端</text>
<rect x="150" y="40" width="140" height="48" rx="6" fill="#dce9f5" stroke="#8aa0b3"/>
<text x="164" y="60">DNS / TCP / TLS</text>
<text x="164" y="80">HTTP/1.1–3</text>
<rect x="320" y="40" width="130" height="48" rx="6" fill="#e3f2ee" stroke="#057465"/>
<text x="340" y="60">API 网关</text>
<text x="340" y="80">RPC / 流式</text>
<rect x="480" y="40" width="120" height="48" rx="6" fill="#f7efd8" stroke="#b08a2e"/>
<text x="496" y="60">服务/消费者</text>
<text x="496" y="80">消息队列</text>
<rect x="630" y="40" width="110" height="48" rx="6" fill="#f4f7fa" stroke="#8aa0b3"/>
<text x="652" y="69">对象存储</text>
<path d="M120 64 H142" stroke="#586779" stroke-width="2" marker-end="url(#mar)"/>
<path d="M290 64 H312" stroke="#586779" stroke-width="2" marker-end="url(#mar)"/>
<path d="M450 64 H472" stroke="#586779" stroke-width="2" marker-end="url(#mar)"/>
<path d="M600 64 H622" stroke="#586779" stroke-width="2" marker-end="url(#mar)"/>
<rect x="150" y="140" width="440" height="44" rx="6" fill="#eef3f8" stroke="#8aa0b3"/>
<text x="166" y="167" font-weight="bold">数据库：关系模型 / B+ 树索引 / 事务 MVCC 与隔离级别</text>
<rect x="150" y="196" width="440" height="44" rx="6" fill="#f3f0e8" stroke="#b08a2e"/>
<text x="166" y="223" font-weight="bold">本机存储：行/列存 · B+ 树/LSM · WAL 与检查点 · 应用缓存</text>
<rect x="600" y="140" width="140" height="100" rx="6" fill="#e3f2ee" stroke="#057465"/>
<text x="614" y="164">多副本同步：</text>
<text x="614" y="186">复制 / quorum</text>
<text x="614" y="208">Raft / Paxos</text>
<text x="614" y="230">线性一致读</text>
<path d="M390 88 V132" stroke="#586779" stroke-width="2" marker-end="url(#mar)"/>
<path d="M390 184 V188" stroke="#586779" stroke-width="2" marker-end="url(#mar)"/>
<path d="M590 210 H594" stroke="#057465" stroke-width="2" marker-end="url(#mg)"/>
<text x="20" y="164" fill="#586779">单元 1：网络</text>
<text x="20" y="184" fill="#586779">单元 5：接口与消息</text>
<text x="20" y="204" fill="#586779">单元 2：数据库</text>
<text x="20" y="224" fill="#586779">单元 3：存储</text>
<text x="20" y="244" fill="#586779">单元 4：复制共识</text>
<defs>
<marker id="mar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker>
<marker id="mg" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#057465"/></marker>
</defs>
</g>
</svg>
<figcaption>

图 1：一次请求经过网络协议、API 网关与 RPC/消息队列，落到数据库与存储，并由多副本复制/共识维持一致性；五个知识单元分别负责路径中的不同层与边界。

</figcaption>
</figure>

## 技术演进脉络

本模块位于主线 [从算法与机器到 GPU 集群：模型实现的工程基础演进](story:fnd.eng) 的“理论基础—方法分化—当前主流—前沿探索”阶段，也与 [存储层次与数据供给](topic:sys.hw.storage)、[推理引擎架构](topic:sys.inf.engine) 的演进相互印证。

**网络协议：从字节流到多路复用与安全握手。** TCP/IP 确立了端到端可靠传输，HTTP/1.1 在 1999 年统一了请求语义、持久连接与缓存；浏览器同源并发连接数与流水线按序响应导致队头阻塞。HTTP/2（RFC 9113）用二进制帧、多流复用、HPACK 与流控把一条 TCP 连接变成多路通道，但没有解决 TCP 层丢包阻塞。HTTP/3（RFC 9114）把传输迁到基于 UDP 的 QUIC，以独立流、集成 TLS 1.3 的 1-RTT 握手与连接迁移进一步降低延迟；TLS 1.3（RFC 8446）移除了静态 RSA 密钥交换与冗余轮次，以临时 (EC)DHE 提供前向保密，同时留下 0-RTT 早发数据的重放风险。这一演进直接支撑了 LLM 的 SSE 流式 API 与低延迟推理网络。

**数据库：从关系代数到快照隔离与 SSI。** 关系模型与 SQL 让声明式查询与代价优化成为标准；B+ 树索引、统计信息与连接算法（嵌套循环、哈希、排序归并）构成查询处理的主干。并发控制从严格两阶段锁发展到 MVCC：读不阻塞写、写不阻塞读，快照提供事务内一致性；但 SQL 标准的隔离级别与实现并不一一对应——PostgreSQL 的 Repeatable Read 实际是快照隔离，允许写偏斜，Serializable 通过 SSI 跟踪读写反依赖并中止潜在环；理解这一区别，比记住“四种隔离级别”的名称更能避免并发缺陷。

**存储引擎：从原地更新到日志结构与列式分析。** 事务型数据库用页缓存、WAL 与检查点实现崩溃恢复；写密集系统转向 LSM-tree/SSTable，用内存表加顺序刷写和后台 compaction 把随机写转为顺序写，代价是写放大、读放大与空间放大；分析型负载则采用列存、字典/RLE/位打包编码与向量化执行，以投影裁剪和压缩换取扫描吞吐。`fsync`、write-ahead 规则、组提交与检查点决定“提交成功”何时真正持久；应用缓存用内存降低延迟，却引入失效竞态、击穿、穿透与雪崩。

**分布式：从复制到共识与线性一致读。** 主从复制提供读扩展与故障切换，但异步复制会丢已确认写；多主与无主复制提高可用性却引入冲突。CAP 说明网络分区期间无法同时保证线性一致与可用，PACELC 补充无分区时的延迟/一致性权衡；FLP 说明异步确定性共识无法保证总是终止。Paxos 与 Raft 用多数派日志复制保证安全性，并在部分同步与故障恢复假设下保证活性；但“复制了多数派”不等于“读一定最新”——线性一致读还需要 leader lease 或 ReadIndex、提交当前 term 条目并等待状态机应用。线性一致性（单对象操作历史）与可串行化（多对象事务）是两个不同概念；跨分区事务的原子提交由 2PC 等协议处理，而 2PC 的协调者故障阻塞与 exactly-once 的幂等前提仍是关键边界。

**服务接口：从 RPC 到消息日志与对象存储。** RPC 把远程调用包装成接口与 stub，但超时歧义、部分失败与 schema 演进无法消除；gRPC 在 HTTP/2 上提供流式、deadline 与流控。消息系统从点对点队列与发布订阅演进到 Kafka 式分区持久日志，以 offset、消费组与保留期支持回放、扩展与多消费者；对象存储以扁平桶/对象、不可变对象与多段上传承担检查点、模型权重与数据湖，S3 自 2020 年底提供强 read-after-write 一致性，但不提供跨对象事务。2025 年前后的 MCP 与流式 LLM API 把这些语义带入 Agent 工具调用场景。

## 学习路线、学习成果与检查方式

**建议阅读顺序。** 先读单元 1 建立网络、TLS 与 HTTP 的传输直觉，再读单元 2 掌握单机数据库的查询与事务语义；单元 3 解释这些语义依赖的页、WAL、恢复与缓存机制；单元 4 把单机一致性推广到多副本与故障模型；最后单元 5 把协议与状态组织成服务接口、消息队列与对象存储。每读完一个单元，建议完成该单元的 4–5 道自测题，并回到本页的知识地图说明“这个机制位于请求路径的哪一层、它依赖谁的什么假设”。

**学习成果（可观察能力）。**

- **网络与协议语义**：能解释 HTTP/1.1–3、TCP、TLS 1.3、RPC 的超时/重试与幂等；给定 RTT、带宽与丢包场景，能估算握手轮次、BDP、窗口与队头阻塞影响。
- **存储与一致性**：能区分事务隔离级别、快照隔离、SSI、WAL/缓存、复制/共识与线性一致读；能指出一段并发代码在何种隔离实现下会写偏斜、丢失更新或读到陈旧副本。
- **系统设计与诊断**：能为一组服务选择同步 RPC、消息队列或对象存储，说明投递/一致性语义、幂等键与重试边界，并给出限流、超时、可观测性与故障恢复方案。

**先修与跨领域关联。** 若对进程/线程、页缓存、`fsync` 与 `mmap` 不熟，先补 [操作系统](topic:fnd.eng.os) 的 [文件系统与 I/O](unit:fnd.eng.os.io-fs-perf) 与 [虚拟内存与页表](unit:fnd.eng.os.virtual-memory)。网络性能与带宽模型可结合 [Roofline、算术强度与性能建模](unit:fnd.eng.hpc.perf-model)，分布式训练通信可结合 [集合通信与重叠](unit:sys.train.communication.collectives)，推理排队与 KV cache 可结合 [推理引擎架构](topic:sys.inf.engine) 与 [存储层次与数据供给](topic:sys.hw.storage)，Agent 的事件日志与恢复可结合 [Agent 状态存储与事件日志](unit:agt.infra.persistence.event-log)。岗位路径上，本主题是大模型预训练/强化学习/具身智能的先修知识，也是数据、AI Infra、推理优化与 Agent Infra 的核心阶段内容（见 [AI Infra 工程师](path:ai-infra)、[Agent Infra 工程师](path:agent-infra) 与 [数学与 AI 基础理论](path:foundations)）。

**检查方式。** 结构上运行 `node scripts/theory-report.mjs` 检查每个单元的字数、公式、表格、代码块、站内与来源链接；内容上应完成：① 手算 B+ 树高度或连接代价；② 复算 RTT 握手、BDP 或 RTO；③ 构造一个写偏斜调度并说明 PostgreSQL SI 与 SSI 的差别；④ 计算 LSM 写放大或缓存回源率；⑤ 用 Raft matchIndex 推提交索引并解释 ReadIndex；⑥ 为一个超时后可能重复的 RPC 设计幂等键与去重窗口。若某题无法独立解释，回到对应单元的“机制推导”“手算示例”和“误区”部分。

## 研究前沿与开放问题

截至 2026 年，本模块的基础协议与理论仍以经典标准与论文为主：HTTP/3 与 TLS 1.3 分别在 RFC 9114（2022）与 RFC 8446（2018）中标准化，PostgreSQL 的 MVCC/SSI 语义持续在官方文档（2025–2026 版）中维护，Raft 与 Paxos 仍是 MIT 6.824 等分布式系统课程（2025）的核心内容。2024–2026 年的新进展更多出现在模型系统负载与工程标准：

- **LLM 流式接口与工具调用协议**：流式 token 输出普遍使用 SSE（[Anthropic Streaming messages, 2025](source:anthropic-streaming-docs)），而 Model Context Protocol（[MCP Specification, 2025](source:mcp-spec)）以 JSON-RPC 统一工具、资源与提示调用，并讨论授权与流式传输。开放问题包括：长连接的代理/负载均衡超时、断线重连后的事件去重、工具副作用的幂等与取消、模型生成参数的校验与审计。
- **推理集群的数据面**：分离式推理把 prefill/decode 节点之间的 KV cache 传输与池化推到核心位置，Mooncake（[Qin et al., 2024](source:mooncake)，arXiv 预印本）提出以 KVCache 为中心的架构；RDMA/InfiniBand 提供低延迟网络路径（[NVIDIA RDMA Aware Programming Guide, 2025](source:rdma-docs)；[NVIDIA InfiniBand Networking, 2025](source:infiniband-page)，官方文档）。开放问题包括跨节点 KV cache 的一致性/校验、多租户隔离、传输与重算的代价权衡，以及非 TCP 传输对拥塞控制与可观测性的影响。
- **缓存语义与存储分层**：向量/语义缓存使缓存命中从精确键扩展到相似度匹配，vCache（[Schroeder et al., 2025](source:vcache-2025)，arXiv 预印本）尝试给出错误界与验证机制；KV cache 池化（[Mooncake, 2024](source:mooncake)）让内存缓存、SSD 与对象存储的分层边界变得模糊。如何在命中率、错误率、隐私隔离与持久性之间给出可证明的保证，是开放问题。
- **可观测性与容错的工程实践**：OpenTelemetry 文档（[otel-docs, 2026](source:otel-docs)）推动 traces/metrics/logs 的统一与跨异步链路上下文传播；云原生系统中，消息队列、RPC 与对象存储的失败语义组合仍是故障诊断与可靠性工程的重点。对于共识与事务，“更低延迟的硬件能否改变协议选择”“如何验证真实实现而不仅是规范”仍是研究与实践的交界问题；本页不引用 sources.json 之外的未核验新论文作为定论。

更完整的来源核验、前沿条目与开放问题见方向页 [编程与计算基础](branch:fnd.eng) 以及 `docs/theory/research/fnd.eng.md`；学习时请以每个单元末尾的“成立条件、反例与常见误区”为边界清单，区分成熟结论、工程经验与预印本结果。

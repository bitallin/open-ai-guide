# 写作简报 · 网络、数据库与分布式基础

- 主题 ID：`fnd.eng.networks`
- 所属方向：`fnd.eng` · 编程与计算基础
- 主题页文件：`src/content/handbook/foundations/eng/networks.md`
- 单元目录：`src/content/handbook/foundations/eng/networks/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.eng.os
- 相关主题：sys.inf.engine, sys.train.cluster, agt.infra.persistence
- 方向调研笔记：`docs/theory/research/fnd.eng.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

模型系统运行在网络、存储与多副本之上：HTTP/TLS 承载 API，数据库保证事务，分布式协议处理一致性与故障，RPC、消息队列与对象存储支撑服务解耦。本主题覆盖网络分层与协议、关系数据库与索引/事务、缓存与存储、复制与共识，以及 CAP 与容错的实践权衡。

## 本模块知识单元（按顺序写独立文件）

### 1. 分层模型、TCP/IP 与 HTTP/TLS（`fnd.eng.networks.networking-http`）
- 文件：`src/content/handbook/foundations/eng/networks/networking-http.md`
- order：1
- 摘要：网络协议分层把应用、传输、网络与链路职责分离。TCP 提供可靠字节流、拥塞控制与重传；HTTP/1.1、HTTP/2 多路复用与 HTTP/3（QUIC）演进应用语义，TLS 1.3 提供 1-RTT 握手与前向保密；流式 API（SSE/WebSocket/gRPC streaming）支撑 LLM 服务。
- 必须覆盖的要点：
  - OSI/TCP-IP 分层与封装；DNS/NAT
  - TCP 三次握手、重传、CUBIC/BBR 拥塞控制
  - HTTP/1.1 语义、HTTP/2 多路复用与 HTTP/3/QUIC
  - TLS 1.3 握手、证书链与前向保密；0-RTT 重放风险
  - 连接池、超时/重试与 SSE/WebSocket/gRPC 流式接口
- 绑定来源 ID：kurose-ross、rfc9110、rfc9113-http2、rfc9114-http3、rfc8446-tls13

### 2. 关系模型、索引与事务（`fnd.eng.networks.db-index-tx`）
- 文件：`src/content/handbook/foundations/eng/networks/db-index-tx.md`
- order：2
- 摘要：关系数据库用表与约束组织数据，B+ 树索引加速范围查询，查询优化器基于统计信息选择连接算法与顺序。事务通过 ACID 与锁/MVCC 隔离并发操作；ANSI 隔离级别与实际实现（如 PostgreSQL 的快照隔离与 SSI）并不一一对应，理解写偏斜、幻读与实现差异才是正确性关键。
- 必须覆盖的要点：
  - 关系模型、键、范式与连接；nested loop/hash/sort-merge
  - B+ 树索引、覆盖索引、统计信息与 EXPLAIN
  - ACID、四种隔离级别与异常（lost update/write skew/phantom）
  - PostgreSQL Repeatable Read 实为快照隔离，SSI 实现串行化
  - MVCC 版本链、快照隔离与写冲突
- 绑定来源 ID：postgres-docs、postgres-mvcc、postgres-isolation

### 3. 存储布局、WAL 与缓存语义（`fnd.eng.networks.storage-wal-cache`）
- 文件：`src/content/handbook/foundations/eng/networks/storage-wal-cache.md`
- order：3
- 摘要：存储引擎在 B+ 树与 LSM-tree/SSTable 之间权衡写放大与读延迟；WAL 先写日志再改页，检查点截断日志，redo/undo 与 fsync 决定崩溃恢复与持久性。应用缓存（cache-aside/write-through/write-behind）减少后端压力但引入失效与一致性难题；行存适事务、列存适分析。
- 必须覆盖的要点：
  - 行存/列存、字典/RLE/bitpacking 与向量化执行
  - B+ 树 vs LSM-tree/SSTable、compaction 与写放大
  - WAL、redo/undo、检查点、fsync 与持久性边界
  - 应用缓存模式、TTL、失效、缓存击穿/雪崩
  - 副本复制延迟与读己之写（细节见复制与共识单元）
- 绑定来源 ID：sqlite-wal、sqlite-docs、postgres-docs

### 4. 复制、共识与容错（`fnd.eng.networks.replication-consensus`）
- 文件：`src/content/handbook/foundations/eng/networks/replication-consensus.md`
- order：4
- 摘要：复制提升可用性与读吞吐，但副本网络分区时需在一致性与可用性间选择。共识算法用多数派日志复制保证状态机复制，Raft 以领导者选举与日志匹配简化 Paxos；线性一致读需要 leader lease/ReadIndex 等协议，线性一致性（并发历史）与可串行化（事务）是不同概念，2PC、幂等与重试处理跨分区事务。
- 必须覆盖的要点：
  - 主从/多主复制、数据分区与状态机复制
  - 线性一致性、顺序/因果/最终一致性、CAP 与 PACELC
  - Raft 领导者选举、日志复制、安全性与线性一致读
  - Paxos、FLP 不可能性、quorum 与 Byzantine 共识
  - 2PC/分布式事务、超时重试、幂等与 exactly-once 前提
- 绑定来源 ID：raft、paxos-simple

### 5. RPC、消息队列与对象存储（`fnd.eng.networks.rpc-messaging`）
- 文件：`src/content/handbook/foundations/eng/networks/rpc-messaging.md`
- order：5
- 摘要：除了 HTTP 请求-响应，分布式系统还用 RPC、消息队列与对象存储解耦控制面与数据面；RPC 需要处理序列化、超时、重试与幂等，队列提供异步、削峰与至少一次投递，对象存储承担大规模不可变数据，理解语义边界才能避免重复与不一致。
- 必须覆盖的要点：
  - RPC 语义、序列化、超时与重试
  - 幂等性、去重与至少一次/恰好一次
  - 消息队列、发布订阅与消费位点
  - 对象存储、不可变性与一致性模型
  - API 网关、请求限流与可观测性
- 绑定来源 ID：rfc9110、grpc-docs、kafka-docs、s3-docs、kafka-paper-2011

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `kurose-ross` · book · 2021 · Computer Networking: A Top-Down Approach (8th ed.) — James F. Kurose, Keith W. Ross；教材；应用层到链路层与 TCP/IP 原理 https://gaia.cs.umass.edu/kurose_ross/index.php
- `postgres-docs` · docs · 2025 · PostgreSQL Documentation — PostgreSQL Global Development Group；官方文档；SQL、索引、事务与扩展 https://www.postgresql.org/docs/
- `mixu-distsys` · book · 2013 · Distributed Systems for Fun and Profit — Mikito Takada；在线教材；复制、分区、一致性与 CAP 的直观讲解 https://book.mixu.net/distsys/

单元绑定来源：
- `grpc-docs` · docs · 2025 · gRPC Documentation: Introduction — gRPC Authors；gRPC 与 RPC 语义官方文档 https://grpc.io/docs/what-is-grpc/introduction/
- `kafka-docs` · docs · 2025 · Apache Kafka Documentation — Apache Software Foundation；消息队列与日志持久化官方文档 https://kafka.apache.org/documentation/
- `kafka-paper-2011` · paper · 2011 · Kafka: a Distributed Messaging System for Log Processing — Jay Kreps, Neha Narkhede, Jun Rao；原始论文；分区日志、消费组与消息持久化；PDF 200 https://notes.stephenholiday.com/Kafka.pdf
- `kurose-ross` · book · 2021 · Computer Networking: A Top-Down Approach (8th ed.) — James F. Kurose, Keith W. Ross；教材；应用层到链路层与 TCP/IP 原理 https://gaia.cs.umass.edu/kurose_ross/index.php
- `paxos-simple` · paper · 2001 · Paxos Made Simple — Leslie Lamport；经典技术短文；Paxos 提案与多数派达成 https://lamport.azurewebsites.net/pubs/paxos-simple.pdf
- `postgres-docs` · docs · 2025 · PostgreSQL Documentation — PostgreSQL Global Development Group；官方文档；SQL、索引、事务与扩展 https://www.postgresql.org/docs/
- `postgres-isolation` · docs · 2026 · PostgreSQL Documentation: Transaction Isolation — PostgreSQL Global Development Group；官方文档；隔离级别与并发异常 https://www.postgresql.org/docs/current/transaction-iso.html
- `postgres-mvcc` · docs · 2025 · PostgreSQL: Concurrency Control — PostgreSQL Global Development Group；官方文档；MVCC、隔离级别与锁 https://www.postgresql.org/docs/current/mvcc.html
- `raft` · paper · 2014 · The Raft Consensus Algorithm — Diego Ongaro, John Ousterhout；同行评议；可理解的共识算法与可视化说明 https://raft.github.io/
- `rfc8446-tls13` · standard · 2018 · RFC 8446: The Transport Layer Security (TLS) Protocol Version 1.3 — Eric Rescorla；标准；TLS 1.3 握手、前向保密与 0-RTT 重放风险（200） https://www.rfc-editor.org/rfc/rfc8446.html
- `rfc9110` · standard · 2022 · RFC 9110: HTTP Semantics — Roy Fielding et al.；标准文档；HTTP 方法、幂等性、缓存与语义 https://www.rfc-editor.org/rfc/rfc9110.html
- `rfc9113-http2` · standard · 2022 · RFC 9113: HTTP/2 — Martin Thomson, Cory Benfield；标准；HTTP/2 多路复用、头部压缩与流控制（200） https://www.rfc-editor.org/rfc/rfc9113.html
- `rfc9114-http3` · standard · 2022 · RFC 9114: HTTP/3 — Mike Bishop；标准；基于 QUIC 的 HTTP/3、流多路复用与低延迟连接建立（200） https://www.rfc-editor.org/rfc/rfc9114.html
- `s3-docs` · docs · 2025 · Amazon S3 User Guide — Amazon Web Services；对象存储语义与一致性模型官方文档 https://docs.aws.amazon.com/AmazonS3/latest/userguide/Welcome.html
- `sqlite-docs` · docs · 2025 · SQLite Documentation — SQLite Development Team；官方文档；SQL 语法、事务与存储引擎 https://www.sqlite.org/docs.html
- `sqlite-wal` · docs · 2025 · Write-Ahead Logging — SQLite Development Team；官方文档；WAL 模式、检查点与并发读 https://www.sqlite.org/wal.html

## 技术演进上下文

- 阶段「理论基础」：复杂度分析、虚拟内存、并发同步与分布式一致性为系统设计提供理论工具。CAP、复制与共识刻画多副本系统的取舍，事务与隔离级别定义数据库的正确性边界。（局限：这些理论常依赖抽象模型，真实硬件、网络与故障模式使其假设失效。）
- 阶段「方法分化」：框架生态分化为动态图（PyTorch）与静态图（TensorFlow 等）路线，训练与推理系统分离；数据侧出现关系数据库、向量索引与对象存储等不同方案，分布式系统采用复制与分片。（局限：技术栈碎片化带来兼容、调试与可移植性负担，性能模型更难统一。）
- 阶段「当前主流」：PyTorch、容器化环境、分布式文件存储与实验追踪成为事实标准；数据库/缓存提供状态，HTTP API 暴露服务，CI 与测试保障代码质量。工程实践强调可复现清单与成本核算。（局限：基础设施运维成本高，多租户隔离、安全与数据治理仍常被低估。）
- 阶段「前沿探索」：编译化（torch.compile/MLIR）、低精度/量化、GPU 通信与分布式一致性的融合成为前沿；IO 感知算法、Roofline 性能建模与容器隔离/Agent 沙箱进入模型栈。（局限：编译与低精度优化可能牺牲数值正确性，隔离与性能之间的张力仍未解决。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：先修知识
- 大模型数据工程师（`data`）：核心阶段 · 数据管线系统与效果验证
- 强化学习工程师（`rl`）：先修知识
- AI Infra 工程师（`ai-infra`）：核心阶段 · 硬件、内存与网络基础
- 推理优化工程师（`inference`）：先修知识
- Agent Infra 工程师（`agent-infra`）：核心阶段 · 运行时、工作区与安全
- 具身智能算法工程师（`embodied`）：先修知识
- 数学与 AI 基础理论（`foundations`）：核心阶段 · 自然语言处理与计算系统

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。

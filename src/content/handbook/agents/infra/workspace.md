---
uid: agt.infra.workspace
kind: topic
title: 文件系统、工作区与版本
description: 从每会话 overlay 工作区、三层快照与回滚、git worktree 分支隔离到 TTL 与配额回收，建立 Agent 工作区可丢弃、可回滚、可审计的工程视角。
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

一个 Agent 任务会持续读写文件：安装依赖、下载语料、改代码、生成报告、清理临时产物。如果所有任务共享同一个目录，未提交的修改会互相覆盖，失败的运行会留下脏状态，恶意或失控的脚本可能写满磁盘；如果每个任务都完整复制镜像与仓库，磁盘、启动时间和对象存储成本又会随并发线性膨胀。工作区要同时满足三件事：**写时隔离、失败可回滚、结束可回收**，并且回滚与回收必须和进程、卷、对象存储等外部状态对齐。

本主题把工作区当作一层可组合的“状态管理”问题：先用 overlayfs 把只读镜像层与每会话可写层拼成合并视图，再用快照/检查点与内容寻址标识可恢复的版本，随后用 git worktree 把代码并发隔离到独立分支与工作树，最后用 TTL、磁盘/inode 配额、对象存储工件上传与控制面对账把临时目录收干净。学完应能：

1. 解释 lowerdir、upperdir、mergeddir 与 copy-up/whiteout 语义，手算共享镜像层与每会话差分层相对完整复制的磁盘与延迟差异。
2. 区分文件系统快照、内容哈希工件与 VM/进程执行状态快照三层状态，设计破坏性操作前的检查点、回滚顺序与密钥排除策略。
3. 用 git worktree 为并行任务创建共享对象库、独立 HEAD 与索引的工作树，处理子模块、LFS、未跟踪文件与清理。
4. 为运行目录设计 TTL、容量与 inode 配额、工件上传校验和残留扫描，并用控制面控制器对账孤儿目录。

## 知识树：四个单元的分工

| 顺序 | 知识单元 | 回答的问题 | 边界与不覆盖 |
| --- | --- | --- | --- |
| 1 | [每会话工作区与 overlay 分层](unit:agt.infra.workspace.overlay-layout) | 如何用只读 lowerdir 与每会话 upperdir 组成合并根文件系统？copy-up 与 whiteout 代价是什么？ | 不展开容器运行时隔离原语、块设备快照实现与镜像构建流水线 |
| 2 | [检查点、快照与回滚](unit:agt.infra.workspace.snapshot-rollback) | 快照要覆盖哪些状态？如何保证回滚后文件、进程、连接与外部副作用一致？ | 不重复 overlay 挂载细节，不展开数据库事务与事件溯源理论 |
| 3 | [Git worktree 与分支隔离](unit:agt.infra.workspace.git-isolation) | 并行编码任务如何共享对象库又互不覆盖工作区？如何清理分支与工作树？ | 不讨论代码评审流程、CI 系统与合并策略本身 |
| 4 | [临时目录、配额回收与泄漏防护](unit:agt.infra.workspace.lifecycle) | 如何用 TTL、配额、工件上传与控制面对账防止磁盘与 inode 泄漏？ | 不展开调度队列、租约协议与计费模型 |

四个单元按“空间结构 → 时间版本 → 并发隔离 → 生命周期”递进：单元 1 给出文件系统的静态布局，单元 2 在其上定义可恢复版本，单元 3 把同一思路用于代码仓库，单元 4 负责把前三个单元产生的目录、快照与分支收尾。

<figure class="theory-figure">
<svg viewBox="0 0 720 150" role="img" aria-labelledby="ws-map-title ws-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="ws-map-title">工作区主题四个单元的关系</title>
<desc id="ws-map-desc">从左到右依次是 overlay 分层、快照与回滚、git worktree 隔离、临时目录与配额回收；前三个单元共享可丢弃工作区的思路，第四个单元负责生命周期收尾。</desc>
<defs><marker id="ws-map-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="11" fill="#152234">
<rect x="4" y="22" width="160" height="76" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.4"/>
<text x="14" y="46">1 overlay 分层</text><text x="14" y="64" font-size="9" fill="#586779">lower · upper · merged</text><text x="14" y="80" font-size="9" fill="#586779">copy-up · whiteout</text>
<rect x="176" y="22" width="160" height="76" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.4"/>
<text x="186" y="46">2 快照与回滚</text><text x="186" y="64" font-size="9" fill="#586779">文件系统 · 内容哈希</text><text x="186" y="80" font-size="9" fill="#586779">执行状态 · 密钥排除</text>
<rect x="348" y="22" width="160" height="76" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.4"/>
<text x="358" y="46">3 worktree 隔离</text><text x="358" y="64" font-size="9" fill="#586779">共享对象库 · 独立 HEAD</text><text x="358" y="80" font-size="9" fill="#586779">分支 · 清理 · 合并</text>
<rect x="520" y="22" width="196" height="76" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.4"/>
<text x="530" y="46">4 TTL、配额与回收</text><text x="530" y="64" font-size="9" fill="#586779">磁盘/inode · 工件上传</text><text x="530" y="80" font-size="9" fill="#586779">残留扫描 · 控制面对账</text>
<path d="M164 60 H176 M336 60 H348 M508 60 H520" stroke="#586779" stroke-width="1.4" marker-end="url(#ws-map-arr)"/>
</g>
</svg>
<figcaption>图 1：四个单元从每会话 overlay 布局出发，经快照回滚与 worktree 并发隔离，最后落到 TTL、配额与回收对账。</figcaption>
</figure>

## 在技术演进主线中的位置

在 [Agent Infra 演进主线](story:agt.infra) 中，工作区是“从单机脚本到多租户运行平台”的第一道状态边界。早期系统直接在开发机上执行 shell 并挂载宿主目录，多个任务共享同一份文件与长期凭证；容器化后用镜像只读层加挂载卷保存工作区，但长期复用会污染镜像、失败后难以恢复。第三阶段平台开始组合多种机制：以 [Overlay Filesystem](source:overlayfs-docs)（官方文档，2026-12-25 访问）的 lowerdir/upperdir/mergeddir 为每会话构造可丢弃根文件系统，以 [Firecracker Snapshotting](source:firecracker-snapshot-docs)（官方文档，2026-12-25 访问）和 [gVisor Checkpoint/Restore](source:gvisor-checkpoint-restore)（官方文档，2026-12-25 访问）保存执行状态，以 [git-worktree](source:git-worktree)（官方文档，2026-12-25 访问）隔离并行代码任务，并把快照、预热池与持久化做成平台能力（[Daytona 文档](source:daytona-docs)，官方文档，2026-12-25 访问）。这条线的核心不是“用了某个文件系统”，而是把工作区、版本与回收纳入控制面，使其可审计、可对账。

## 先修、关联与岗位路线

硬先修是 [操作系统、内存与并发](topic:fnd.eng.os) 中的进程、虚拟内存、文件系统与挂载命名空间；容器与 microVM 的隔离边界见 [沙箱、容器与执行环境](topic:agt.infra.runtime)。关联分工：上下文中的工件卸载与文件引用归 [上下文管理、压缩与工件](topic:agt.harness.context)，单任务检查点、幂等与未决动作归 [持久化、幂等与故障恢复](topic:agt.harness.recovery)；任务队列与并发上限归 [队列、租约、并发与配额](topic:agt.infra.scheduling)；事件日志与状态模型归 [状态存储与事件日志](topic:agt.infra.persistence)。本主题只讲工作区自身的布局、版本、隔离与回收，不重复这些相邻主题的协议与算法。

岗位路径上，本主题是 **Agent Infra 工程师**（[Agent Infra 工程师](path:agent-infra)）的核心阶段（运行时、工作区与安全），也是 **Agent Harness 工程师**（[Agent Harness 工程师](path:agent-harness)）理解持久化与恢复的进阶基础，并为 **Agent 应用工程师**（[Agent 应用工程师](path:agent-app)）提供“任务为什么需要干净工作区”的系统视角。所属方向见 [Agent Infrastructure](branch:agt.infra)。

## 学习路线与学习成果

**路线 A（首次系统学习）**：按 1→2→3→4 阅读：先算清共享镜像层与每会话 upperdir 的磁盘账本，再理解为什么只回滚文件不够、需要三层快照，随后用 worktree 把并发代码任务拆到独立分支，最后用 TTL、配额与控制面对账收尾。**路线 B（线上诊断）**：磁盘涨 → 查 upperdir 大文件 copy-up、缓存与孤儿目录（单元 1、4）；回滚后服务报错 → 查进程/连接/外部状态是否一起恢复（单元 2）；并行 Agent 互相覆盖 → 查是否共享工作树、分支是否独占（单元 3）；节点 inode 耗尽 → 查小文件生成与配额（单元 4）。**路线 C（平台评审）**：给定一个 Agent 产品，追问每个会话的 lower/upper 边界、快照包含范围、worktree 与分支生命周期、工件上传与删除顺序、配额与残留扫描指标，并要求给出可复算的数字。

可观察成果：① 能画出并解释一次会话从挂载、首次写入 copy-up、删除 whiteout 到丢弃 upperdir 的完整路径；② 能区分文件系统快照、内容哈希工件与执行状态快照，设计破坏性操作前的检查点与密钥排除；③ 能用 git worktree 组织并行任务并处理清理、子模块、LFS 与合并冲突；④ 能给出 TTL、容量/inode 配额、上传校验与孤儿扫描的指标和容量公式。

## 研究前沿与开放问题

前沿集中在“分层组合”而不是单点机制。其一，**工作区快照与预热池衔接**：[Firecracker Snapshotting](source:firecracker-snapshot-docs) 提供 full/diff 快照、UFFD 与 SharedMemfd 内存后端、VMGenID 与 vsock 重置；[gVisor Checkpoint/Restore](source:gvisor-checkpoint-restore) 提供压缩、零页排除、Direct I/O 与后台恢复；[Daytona 文档](source:daytona-docs) 把快照与预热池作为沙箱平台能力。争议在于三层状态（文件、内存、数据库事务）缺少统一一致性语义，跨层回滚与密钥排除仍需平台自行实现。其二，**worktree 隔离的边界与清理**：[git-worktree](source:git-worktree) 共享对象库但每工作树拥有独立 HEAD 与索引，不提供文件系统或环境回滚；孤儿工作树清理与并发写冲突需由控制面按 [Kubernetes Operator 模式](source:k8s-operator) 对账处理。其三，**配额与回收的可观测性**：[Kubernetes Concepts](source:k8s-concepts) 与 [E2B 文档](source:e2b-docs) 提供了资源配额、模板与沙箱生命周期语义，但“孤儿目录比例、残留扫描差异、工件上传失败重试”仍缺跨平台统一指标。开放问题包括：copy-up 对大文件启动延迟的 P95 实测、overlay upper 与卷/对象存储快照的跨层一致性、快照克隆的跨租户隔离、以及按任务画像预测磁盘与 inode 用量。

## 单元阅读顺序与检查方式

1. [每会话工作区与 overlay 分层](unit:agt.infra.workspace.overlay-layout)：写出 lower/upper/merged 职责与 copy-up 成本公式，手算 200 会话共享 8 GiB 镜像与 2 GiB 文件首次写入的延迟。
2. [检查点、快照与回滚](unit:agt.infra.workspace.snapshot-rollback)：区分三层快照，推导全量/增量快照的存储与恢复时间，解释为什么只回滚文件会造成状态分裂。
3. [Git worktree 与分支隔离](unit:agt.infra.workspace.git-isolation)：手算 12 个并行任务用 clone 与 worktree 的磁盘差异，说明子模块、LFS、未跟踪文件与清理顺序。
4. [临时目录、配额回收与泄漏防护](unit:agt.infra.workspace.lifecycle)：用 Little 定律算活跃工作区容量，推导孤儿目录稳态数量，设计上传校验与残留扫描指标。

检查方式：给定镜像大小、会话数、写入量、文件大小分布与节点容量，能否在十分钟内写出磁盘、inode、copy-up 延迟、快照链存储与孤儿磁盘账本？给定“回滚后服务异常”“磁盘缓慢上涨”“并行任务互相覆盖”等现象，能否按单元 1→2→3→4 定位到具体机制？完成标准是能独立复算四个单元的手算示例，并说明每条结论的假设与失效条件。

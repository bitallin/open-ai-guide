# 写作简报 · 文件系统、工作区与版本

- 主题 ID：`agt.infra.workspace`
- 所属方向：`agt.infra` · Agent Infrastructure
- 主题页文件：`src/content/handbook/agents/infra/workspace.md`
- 单元目录：`src/content/handbook/agents/infra/workspace/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：fnd.eng.os
- 相关主题：agt.harness.context, agt.harness.recovery
- 方向调研笔记：`docs/agents-theory/research/agt.infra.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

本主题关注 Agent 在长时间运行中对文件的读写如何被组织、隔离与回收：以 overlayfs 分层构建每会话根文件系统，以 git worktree 或分支实现代码的并发隔离与回滚，以及临时目录、快照和配额如何防止工作区污染、磁盘泄漏与状态丢失。

## 本模块知识单元（按顺序写独立文件）

### 1. 每会话工作区与 overlay 分层（`agt.infra.workspace.overlay-layout`）
- 文件：`src/content/handbook/agents/infra/workspace/overlay-layout.md`
- order：1
- 摘要：容器镜像的只读层可作为 overlayfs 的 lowerdir，每个 Agent 会话挂载独立 upperdir 存放写入，mergeddir 提供合并视图；首次写入触发 copy-up，共享的镜像层保持只读，会话结束后直接丢弃 upperdir 即可回收。
- 必须覆盖的要点：
  - lowerdir 只读镜像层、upperdir 可写差分层、mergeddir 合并视图的职责划分
  - copy-up 在首次修改文件时把文件复制到 upper 层，影响大文件写入与启动延迟
  - whiteout 标记删除，使 merged 视图隐藏下层文件，回收上层即完整回滚
  - 可叠加只读依赖层（工具链、语料）而不复制到每个会话，降低磁盘占用
  - overlay 层与卷/对象存储快照的关系；copy-up 对启动延迟的影响需实测
- 绑定来源 ID：overlayfs-docs、firecracker-snapshot-docs、daytona-docs

### 2. 检查点、快照与回滚（`agt.infra.workspace.snapshot-rollback`）
- 文件：`src/content/handbook/agents/infra/workspace/snapshot-rollback.md`
- order：2
- 摘要：在破坏性操作前对可写层做快照，失败时可恢复到已知状态；对代码仓库则以提交或树对象哈希标记版本。快照需明确包含范围（文件、环境变量、数据库事务）并排除密钥，否则回滚会带来不一致或泄露。
- 必须覆盖的要点：
  - 快照粒度需覆盖文件、进程环境与外部状态，避免只回滚文件导致状态分裂
  - 使用内容寻址哈希或提交 ID 标识工件版本，便于差异比较与审计追溯
  - 回滚要关闭并重建相关进程与连接，不能只替换磁盘文件
  - 快照中避免写入明文凭证，采用短期令牌或引用外部密钥
  - 快照分三层：overlay upperdir/卷的文件系统快照、内容哈希工件、VM/进程执行状态快照（Firecracker Snapshotting、gVisor Checkpoint/Restore）
- 绑定来源 ID：git-worktree、firecracker-snapshot-docs、gvisor-checkpoint-restore、overlayfs-docs、daytona-docs

### 3. Git worktree 与分支隔离（`agt.infra.workspace.git-isolation`）
- 文件：`src/content/handbook/agents/infra/workspace/git-isolation.md`
- order：3
- 摘要：git worktree add 创建与主仓库共享对象库、但拥有独立 HEAD 与索引的工作树，适合并发任务各占一个分支而无需完整克隆；任务结束后删除工作树与临时分支，并用 diff/status 作为变更核查依据。
- 必须覆盖的要点：
  - worktree 共享 .git 对象库，创建与清理成本远低于重复 clone 或复制仓库
  - 每个任务绑定独立分支与工作目录，避免并行 Agent 相互覆盖未提交修改
  - 子模块、LFS 与未跟踪文件的行为与主工作树不同，必须在镜像中预先准备
  - 任务完成后归档 patch 或提交再清理 worktree，防止分支与磁盘残留
  - worktree 与沙箱快照、分支发布流水线衔接，注意清理与并发写冲突
- 绑定来源 ID：git-worktree、k8s-operator

### 4. 临时目录、配额回收与泄漏防护（`agt.infra.workspace.lifecycle`）
- 文件：`src/content/handbook/agents/infra/workspace/lifecycle.md`
- order：4
- 摘要：Agent 会创建大量临时文件、缓存与下载物；平台需要为每次运行分配带 TTL 的临时目录、设定磁盘与 inode 配额、在取消或超时后强制清理，并把需要保留的工件先上传到对象存储再销毁沙箱，防止长期运行导致磁盘泄漏。
- 必须覆盖的要点：
  - 按运行分配临时目录并继承 TTL，取消、超时与失败路径都触发幂等清理
  - 对工作区设置磁盘容量与 inode 配额，避免缓存或递归生成撑满节点
  - 产物先上传对象存储并校验哈希，再销毁本地工作区，保证可追溯
  - 记录目录占用与残留扫描指标，暴露回收失败与孤儿目录
  - TTL 与配额回收由控制面控制器对账执行，孤儿目录需定期扫描
- 绑定来源 ID：k8s-concepts、k8s-operator、daytona-docs、e2b-docs

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `overlayfs-docs` · docs · 2026 · Overlay Filesystem — Linux Kernel Documentation；内核文档；lower/upper/merged 与 copy-up 语义 https://docs.kernel.org/filesystems/overlayfs.html
- `git-worktree` · docs · 2026 · git-worktree Documentation — Git Project；官方文档；多工作树共享对象库的隔离方式 https://git-scm.com/docs/git-worktree
- `firecracker-snapshot-docs` · docs · 2026 · Firecracker Documentation: Snapshotting — Amazon Web Services；官方文档（2026-12-25 访问）；microVM 快照/恢复、full/diff 快照、UFFD 与 SharedMemfd 内存后端、VMGenID 与 vsock 重置、快照唯一性与安全约束 https://github.com/firecracker-microvm/firecracker/blob/main/docs/snapshotting/snapshot-support.md
- `gvisor-checkpoint-restore` · docs · 2026 · gVisor Documentation: Checkpoint/Restore — Google gVisor Team；官方文档（2026-12-25 访问）；gVisor 沙箱检查点/恢复、压缩与零页排除、Direct I/O、后台恢复及与 Docker 网络/时钟的兼容性限制 https://gvisor.dev/docs/user_guide/checkpoint_restore/
- `daytona-docs` · docs · 2026 · Daytona Documentation — Daytona；官方文档（2026-12-25 访问）；Agent 沙箱平台的隔离、快照、预热池、持久化、MCP Server、Computer Use 与 OpenTelemetry 观测等功能 https://www.daytona.io/docs
- `k8s-operator` · docs · 2026 · Kubernetes Documentation: Operator pattern — Kubernetes Authors；官方文档（2026-12-25 访问）；CRD + 自定义控制器对账期望状态，是 Agent 平台控制面与租户资源编排的通用模式 https://kubernetes.io/docs/concepts/extend-kubernetes/operator/
- `e2b-docs` · docs · 2026 · E2B Documentation — E2B；官方文档（2026-12-25 访问）；云端 Agent 代码沙箱、模板、存储、网络、密钥与身份、SSO 与配额限制 https://e2b.dev/docs

单元绑定来源：
- `daytona-docs` · docs · 2026 · Daytona Documentation — Daytona；官方文档（2026-12-25 访问）；Agent 沙箱平台的隔离、快照、预热池、持久化、MCP Server、Computer Use 与 OpenTelemetry 观测等功能 https://www.daytona.io/docs
- `e2b-docs` · docs · 2026 · E2B Documentation — E2B；官方文档（2026-12-25 访问）；云端 Agent 代码沙箱、模板、存储、网络、密钥与身份、SSO 与配额限制 https://e2b.dev/docs
- `firecracker-snapshot-docs` · docs · 2026 · Firecracker Documentation: Snapshotting — Amazon Web Services；官方文档（2026-12-25 访问）；microVM 快照/恢复、full/diff 快照、UFFD 与 SharedMemfd 内存后端、VMGenID 与 vsock 重置、快照唯一性与安全约束 https://github.com/firecracker-microvm/firecracker/blob/main/docs/snapshotting/snapshot-support.md
- `git-worktree` · docs · 2026 · git-worktree Documentation — Git Project；官方文档；多工作树共享对象库的隔离方式 https://git-scm.com/docs/git-worktree
- `gvisor-checkpoint-restore` · docs · 2026 · gVisor Documentation: Checkpoint/Restore — Google gVisor Team；官方文档（2026-12-25 访问）；gVisor 沙箱检查点/恢复、压缩与零页排除、Direct I/O、后台恢复及与 Docker 网络/时钟的兼容性限制 https://gvisor.dev/docs/user_guide/checkpoint_restore/
- `k8s-concepts` · docs · 2026 · Kubernetes Documentation: Concepts — Kubernetes Authors；官方文档；调度、资源配额、命名空间与工作负载 https://kubernetes.io/docs/concepts/
- `k8s-operator` · docs · 2026 · Kubernetes Documentation: Operator pattern — Kubernetes Authors；官方文档（2026-12-25 访问）；CRD + 自定义控制器对账期望状态，是 Agent 平台控制面与租户资源编排的通用模式 https://kubernetes.io/docs/concepts/extend-kubernetes/operator/
- `overlayfs-docs` · docs · 2026 · Overlay Filesystem — Linux Kernel Documentation；内核文档；lower/upper/merged 与 copy-up 语义 https://docs.kernel.org/filesystems/overlayfs.html

## 技术演进上下文

- 阶段「问题背景」：LLM Agent 从演示脚本走向真实任务后，需要执行不可信代码、读写文件并长时间运行；早期系统往往在开发者本机直接起 shell、挂载宿主目录并复用长期凭证，多个任务互相干扰，失败后也难以恢复。多租户与合规需求迫使平台化隔离、持久化与审计成为必需。（局限：单机脚本假设单人单任务，无法隔离恶意代码，也没有并发控制与成本可见性。）
- 阶段「早期方法」：最初的 Agent 平台以 Docker 容器运行工具、用挂载卷保存工作区，以数据库或简单队列记录任务，日志直接写入文件系统。这一代方案验证了云端执行 Agent 的可行性，开发者和团队可以在受控环境里调试工具调用，但每个环节都是分离且手工配置的。（局限：容器共享宿主内核，工作区长期复用会污染，任务重复执行与磁盘泄漏依靠人工清理。）
- 阶段「技术突破」：平台开始组合多种隔离技术：Firecracker 等微虚拟机提供独立内核与快速启动，gVisor 在用户态实现系统调用接口，overlayfs 与 git worktree 为每个会话提供可丢弃、可回滚的工作区；队列引入租约、fencing token 与幂等键，状态转为追加事件日志和检查点，trace 与 GenAI 语义约定使每个模型和工具调用可追踪。（局限：强隔离带来启动延迟、内存占用与系统调用兼容性成本，事件日志与检查点增加存储和实现复杂度。）

## 岗位路径出现位置

- Agent Infra 工程师（`agent-infra`）：核心阶段 · 运行时、工作区与安全

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

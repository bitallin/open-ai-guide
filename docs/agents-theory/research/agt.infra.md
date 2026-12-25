# agt.infra 调研笔记（Agent Infrastructure）

## 调研方法与日期

- 调研日期：2026-12-25。
- 读取范围：`src/data/knowledge/domains/agents.json` 的 `agt.infra` 分支（9 个主题、36 个知识单元，含 summary/aliases/requires/related/keypoints/sources，已确认每个主题恰为 4 个单元）；`src/data/knowledge/sources.json` 中绑定到 `agt.infra` 的 29 条来源与全量 1,287 条来源的标题/年份/类型过滤；`storylines.json` 的 `story.agt.infra`、`paths.json` 的 `agent-infra` 路径；`docs/design/11-theory-content-standard.md`、`docs/design/16-agents-theory.md`、`docs/agents-theory/content-brief.md`。
- 检索工具：`python3 scripts/arxiv.py search/ids` 在调研期间返回 HTTP 429（四个调研 Agent 并发访问 arXiv API 被限流），因此**本轮没有新增任何 arXiv 编号**；改用 `https://arxiv.org/abs/<id>` 页面核对已存在来源（`2503.23278`、`2606.08433` 标题/作者/提交日期一致），并用 curl 直接抓取官方文档、规范与 RFC 页面（记录 HTTP 200、页面标题与关键段落）。WebSearch 返回空结果，WebFetch 对 `arxiv.org` 报域名安全校验失败，均不可用；`raw.githubusercontent.com` 不可达，`sre.google`/`mcp-spec 首轮`/`modal.com` 请求超时或 TLS 失败。
- 证据标记：**已核对** = 直接抓取页面且标题/版本/日期与记录一致；**已存在** = `sources.json` 已有记录（verified 2026-12-23/25），本轮仅重新读取未逐篇复核；**待核验** = 仅二手线索或抓取失败，未写入新来源清单。
- 产物：本笔记 + `output/authoring/agents-sources-infra.json`（14 条已核对的新增非 arXiv 来源）。

---

## 现有覆盖评估

### 总体判断

`agt.infra` 以「执行环境 → 工作区 → 调度 → 持久化 → 可观测 → 工具网关 → 扩缩容 → 安全 → 部署」组织，主干完整、边界意识清楚，单元摘要与 keypoints 大体准确，覆盖了 2016–2023 年的操作系统隔离、租约/幂等、事件溯源与 OTel 基础。主要问题：

1. **来源基数薄且偏文档**：分支仅 29 条唯一来源，19 个单元只有 1 条来源，`workspace`/`scheduling`/`scaling`/`deployment` 四个主题只有 2 条主题级来源；大量单元以通用文档（`k8s-concepts`、`otel-docs`）承担其并未覆盖的理论结论（如利特尔法则、SLO、审计留存）。
2. **唯一全为 2024 前来源的单元**：`agt.infra.scheduling.fencing` 只引 `kleppmann-locking`（2016）；`runtime.hardening` 依赖 NIST SP 800-190（2017），`snapshot-rollback` 只引 `git-worktree`。
3. **2024–2026 的机制性进展缺席**：执行状态快照/恢复与 fork、durable execution 引擎、工具/MCP 服务器供应链、机密计算与远程证明、AI 代码沙箱的系统性安全测量、OTel GenAI 语义约定的迁库与开发态，都没有进入单元要点。
4. **两处来源错配**：`workspace.snapshot-rollback` 用 `git-worktree` 支撑"文件/环境/数据库快照"；`scaling.capacity` 用 `k8s-concepts` 支撑利特尔法则与排队论；`deployment.slo` 只引 `otel-docs`（非 SLO 来源）。
5. **规范状态未更新**：`otel-genai` 页面已显示"Moved"，GenAI 语义约定迁至独立仓库且 schema 为 `semconv-genai-dev`；`mcp-spec` 已是 2025-11-25 版（规范正文新增 experimental Tasks、增强 Elicitation、补齐 OAuth 发现与工具元数据；Registry 为文档站独立 preview 栏目、Extensions 为可选扩展），现有 MCP 单元仍停留在 initialize/capabilities/工具列表。

### 各主题覆盖度

| 主题 | 覆盖度 | 已有强项 | 主要缺口 / 问题 |
|---|---|---|---|
| `agt.infra.runtime` | 中高 | namespace/cgroup/seccomp、容器 vs microVM、gVisor、加固清单 | 缺执行状态快照/恢复与 fork；Firecracker 125 ms/<5 MiB 为 NSDI'20 论文值未注明条件与年份；缺 2026 沙箱安全测量与机密计算线索 |
| `agt.infra.workspace` | 中 | overlayfs 分层、copy-up/whiteout、worktree 隔离 | `snapshot-rollback` 只引 `git-worktree` 且未区分文件系统快照与执行状态；缺快照/卷/对象存储与配额实测；overlay 层无 2024+ 来源 |
| `agt.infra.scheduling` | 中 | 队列/租约语义、fencing、worker pool、配额限流 | `fencing` 只引 2016 博客，未说明 Kubernetes Lease 不提供 fencing；缺 durable execution 的租约/所有权与长时任务；缺流控/并发控制的 2026 工程来源 |
| `agt.infra.persistence` | 中 | run/task/step 模型、事件溯源、幂等键、事务发件箱 | 缺 durable execution 引擎（确定性重放、历史、版本化、信号/定时器）；`consistency-recovery` 只引 PostgreSQL 隔离文档 |
| `agt.infra.observability` | 中 | trace/span 建模、GenAI 属性、审计、token 成本 | 未注明 GenAI semconv 为开发态且已迁库；审计仅引 `otel-docs`；成本缺账单规范化（FOCUS）与沙箱/缓存 token 计量；未提 Langfuse/LangSmith 等平台定位 |
| `agt.infra.tools` | 中 | 注册表 schema、MCP 网关、凭证代理、策略门 | 未覆盖 MCP 2025-11-25 的 experimental Tasks、Elicitation 增强、OAuth 发现（RFC 9728/8707）与文档站独立的 Registry/Extensions；工具投毒/rug pull 与 MCP 故障未进要点 |
| `agt.infra.scaling` | 中 | 多租户分层、队列信号扩缩容、会话亲和、容量规划 | 冷启动仅一句话带过快照恢复；`capacity` 用 `k8s-concepts` 支撑利特尔法则；缺预热池/快照恢复与 serving 边界（`sys.inf.serving`） |
| `agt.infra.security` | 中 | 镜像/依赖固定、SBOM/SLSA、密钥、网络策略、运行时威胁 | 缺工具/MCP 服务器供应链（描述/schema 投毒、审批后变更）；机密计算/证明未提；运行时威胁只引 seccomp 手册与 2017 指南 |
| `agt.infra.deployment` | 中 | SLI/SLO、金丝雀/蓝绿、expand-contract、灾备、值班 | `slo` 只引 `otel-docs`；缺错误预算与发布门禁的工程来源；运维/IR 未引 2025 版 NIST SP 800-61r3 |

### 具体错误 / 过时项（附证据）

1. **`otel-genai` 来源已迁移、成熟度被高估**：`https://opentelemetry.io/docs/specs/semconv/gen-ai/` 页面标题为 "Moved: Generative AI semantic conventions"，正文说明约定已迁至 `open-telemetry/semantic-conventions-genai`，新仓库 README 使用 `semconv-genai-dev` schema URL（开发态）。`sources.json` 的 note 写"开放标准"、单元写"统一属性"而未注明开发态与迁库（已核对，2026-12-25）。
2. **MCP 单元未跟上 2025-11-25 规范**：2025-11-25 规范正文含 experimental Tasks（`basic/utilities/tasks`）、Elicitation 增强、OAuth 发现（RFC 9728/8707）与工具元数据；Registry（preview）与 Extensions（可选扩展）是文档站独立栏目，不在规范正文；现有 `mcp-gateway`/`registry-schema` 只写 initialize/capabilities/工具列表/截断（已核对）。
3. **`fencing` 唯一来源为 2016 博客且边界易误导**：Kubernetes 官方 Leases 文档表明 Lease 用于节点心跳与 leader election（靠 `resourceVersion` 乐观并发），它不向被保护存储传递单调 fencing token；"持有 Lease 的旧 leader 仍可能写入"需存储层条件写/epoch 校验。现有 keypoints 方向正确但缺现代来源与这一具体辨析（已核对 `k8s-leases`）。
4. **`workspace.snapshot-rollback` 来源错配**：`git-worktree` 是工作树/分支隔离机制，不提供文件系统快照、环境变量或数据库事务状态回滚；应区分 overlay upperdir 快照、卷/对象存储快照与 VM/进程执行状态快照（Firecracker Snapshotting、gVisor Checkpoint/Restore 官方文档已核对）。
5. **`scaling.capacity` 与 `deployment.slo` 的来源不支撑结论**：`k8s-concepts` 不包含利特尔法则或排队模型；`otel-docs` 不定义 SLI/SLO/错误预算。应改绑 `argo-rollouts`（分析/指标门禁）并补 SRE 类来源（Google SRE Workbook 本次抓取失败，**待核验**，不写入 spec）。
6. **Firecracker 数字需标注来源与条件**：`container-vs-vm` 的"约 125 ms 启动、单实例内存开销低于 5 MiB"来自 NSDI 2020 论文的特定配置；2026 年已有对五款 AI 代码沙箱引擎级属性（攻击面、信息泄露、可叠加性、CVE 历史、补丁节奏、fuzzing）的比较研究 `ai-code-sandboxes-2026`（已核对 arXiv 页面），说明单一指标不能代表隔离强度。
7. **`runtime.hardening` 以 2017 指南为唯一威胁清单**：NIST SP 800-190 仍可作检查表，但缺 2024–2026 的沙箱 CVE/补丁节奏与机密计算证据；另有 `ai-code-sandboxes-2026`、`shielded-containers-2026` 等已在库却未绑定。
8. **`observability.cost` / `observability.audit` 来源单一**：成本只引 `otel-genai`，未提 FinOps FOCUS 账单规范化、prompt cache 读写 token 分开计价、沙箱 CPU/内存/存储/出网成本；审计只引 `otel-docs`，缺 NIST SP 800-61r3（2025）与 EU AI Act（2024）留存/记录义务。

---

## 缺口分析与新增/更新建议

### 总览

| 建议 | 优先级 | 类型 | 理由 |
|---|---|---|---|
| 新增单元 `agt.infra.runtime.snapshot-restore`（执行状态快照、恢复与 fork） | P0 | 新单元 | 冷启动/预热池的核心机制，现仅散见于 `scaling.autoscaling` 一句；Firecracker/gVisor/Daytona 官方文档与 2026 沙箱研究可支撑 |
| 新增单元 `agt.infra.persistence.durable-exec`（持久执行引擎与确定性重放） | P0 | 新单元 | Temporal/Restate/DBOS/Inngest/LangGraph 构成独立引擎知识；现有单元只讲静态存储与事件模型 |
| 新增单元 `agt.infra.security.tool-supply`（工具与 MCP 服务器供应链信任） | P0 | 新单元 | 工具描述/schema 与 MCP 服务器是 Agent 特有供应链输入；2025–2026 综述、规范与故障研究齐备 |
| 更新 `otel-genai` 来源与 4 个观测单元（迁库、开发态、MCP/agent span） | P0 | 既有更新 | 现有 URL 已是"Moved"页面，成熟度表述不准确，直接误导读者 |
| `scheduling.fencing` 补 2024+ 来源并辨析 Kubernetes Lease | P0 | 既有增补 | 唯一全为 2024 前来源的单元；Lease≠fencing 是高频误区 |
| `workspace.snapshot-rollback` 换源并区分快照层次 | P1 | 既有增补 | 现仅引 `git-worktree`，来源与主题错配 |
| MCP 2025-11-25 新原语与 OAuth 发现（RFC 9728/8707）进网关/凭证/策略单元 | P1 | 既有增补 | 规范迭代快；experimental Tasks、Elicitation 增强、OAuth 发现（RFC 9728/8707）与文档站独立 Registry/Extensions 影响网关设计 |
| 成本/审计/安全补 FOCUS、NIST 800-61r3、EU AI Act、2026 沙箱与机密计算证据 | P1 | 既有增补 | 已有来源在库未绑定或缺失；补齐 2024–2026 证据链 |
| 更新 `storylines.json` frontier 与 `paths.json` `agent-infra` 验收标准 | P2 | 六维 | 主线需覆盖快照恢复、durable execution、工具供应链 |
| 新主题候选：机密计算/远程证明（暂不落地） | P2 | 观察 | 已有 3 篇 2024–2026 论文，但不足以支撑 4 个单元；先并入 runtime/security 要点 |

### 新增单元 1：`agt.infra.runtime.snapshot-restore`（执行状态快照、恢复与 fork）

- 建议 id：`agt.infra.runtime.snapshot-restore`（`agt.infra.runtime` 当前 4 单元，加后为 5，不超上限）。
- 建议标题：执行状态快照、恢复与 fork
- 建议 summary：沙箱可以在暂停点序列化 CPU、内存与设备状态并在另一进程或节点恢复：Firecracker 把 microVM 状态与内存写成快照文件，gVisor 通过 Checkpoint/Restore 保存 Sentry 与进程状态。快照恢复把冷启动压到毫秒级并支撑预热池/fork，但快照携带内存中的密钥、网络连接与时钟状态，必须处理唯一性、隔离与兼容性边界。
- 建议 keypoints：
  1. 快照包含 CPU/虚拟设备状态与内存镜像，恢复时可用 UFFD 或 SharedMemfd 按页懒加载，full 与 diff 快照权衡体积与恢复时间；
  2. 进程级检查点（gVisor Checkpoint/Restore）与文件系统快照（overlay upperdir/卷快照）解决不同层次状态，恢复后需重建网络连接与外部副作用；
  3. 快照克隆会复制内存中的令牌、随机数与网络标识，需 VMGenID/vsock 重置、快照加密、一次性使用与租户隔离约束；
  4. 快照兼容性受 CPU 特性、内核/运行时版本与设备模型限制，跨节点恢复需校验环境并预置相同镜像；
  5. 预热池与 fork 式恢复适合短任务，但共享 CoW 页与快照缓存引入跨租户泄露与内存放大风险，需配额、回收与审计。
- 建议 sources：`firecracker-snapshot-docs`、`gvisor-checkpoint-restore`、`firecracker-docs`、`daytona-docs`、`ai-code-sandboxes-2026`。
- 归属边界：文件系统/工作区回滚在 `agt.infra.workspace.snapshot-rollback`；扩缩容与预热池策略在 `agt.infra.scaling.autoscaling`；本单元只讲执行状态快照/恢复的机制、语义与安全限制。

### 新增单元 2：`agt.infra.persistence.durable-exec`（持久执行引擎与确定性重放）

- 建议 id：`agt.infra.persistence.durable-exec`（`agt.infra.persistence` 当前 4 单元，加后为 5）。
- 建议标题：持久执行引擎与确定性重放
- 建议 summary：持久执行把 Agent 循环写成可重放的工作流：引擎把每次活动调用、定时器、信号与随机结果追加进历史日志，崩溃后按历史确定性重放并只执行未完成步骤。Temporal、Restate、DBOS、Inngest 与 LangGraph checkpointer 分别代表外部编排、durable runtime、内嵌库与图状态检查点，其边界是副作用仍需幂等键与版本化管理。
- 建议 keypoints：
  1. 工作流代码只做确定性逻辑，时钟、随机数、网络与 LLM 输出通过活动/步骤记录并在重放时从历史返回；
  2. 历史日志是唯一事实源：活动结果、定时器、信号与子工作流均写入事件，崩溃后从最近历史点恢复，不重复已提交步骤；
  3. 非确定性变更（改代码、分支或工具 schema）会破坏重放，需要工作流版本化、补丁标记或 continue-as-new 限制历史增长；
  4. 实现谱系：外部编排服务（Temporal）、依赖数据库的内嵌库（DBOS）、durable runtime（Restate）、事件驱动平台（Inngest）与图状态检查点（LangGraph）在部署与状态归属上取舍不同；
  5. 恰好一次只在引擎边界内成立：外部工具、支付与 API 副作用仍依赖幂等键、去重表与对账，信号/查询是人工审批与长时等待的入口。
- 建议 sources：`temporal-docs`、`restate-docs`、`dbos-docs`、`inngest-docs`、`langgraph-persistence`、`stripe-idempotent`。
- 归属边界：harness 层的检查点/未决动作/对账语义在 `agt.harness.recovery`；事件溯源模型在 `agt.infra.persistence.event-log`；本单元讲引擎机制、重放语义与版本化。

### 新增单元 3：`agt.infra.security.tool-supply`（工具与 MCP 服务器供应链信任）

- 建议 id：`agt.infra.security.tool-supply`（`agt.infra.security` 当前 4 单元，加后为 5）。
- 建议标题：工具与 MCP 服务器供应链信任
- 建议 summary：Agent 的能力来自不断变化的工具与 MCP 服务器：工具描述、参数 schema 与服务器代码本身都是供应链输入。平台需要在注册时验证来源与版本、在变更时重新审批（防止审批后换壳/rug pull）、运行期约束 MCP 服务器的身份与权限，并把工具制品纳入 SBOM、签名与来源证明。
- 建议 keypoints：
  1. 工具描述与 schema 是给模型的指令也是攻击面：工具投毒（把恶意指令写进描述）、同名覆盖与审批后变更（rug pull）必须在注册与网关层检测；
  2. 注册表以内容摘要/版本固定工具定义与服务器包，变更触发重新审核、灰度与回滚，而不是信任可变的 latest；
  3. MCP 服务器按 OAuth 资源服务器建模：受保护资源元数据发现、最小 scope 令牌与按租户授权，禁止共享长期凭据；
  4. 工具/服务器制品接入 SBOM、SLSA 来源与 Sigstore 签名验证，并限制其网络、文件与出网权限，缩小被投毒服务器的影响半径；
  5. 运行期维护服务器清单与调用审计，发现影子/未登记 MCP 服务器与异常工具调用，并对第三方工具做隔离与速率限制。
- 建议 sources：`mcp-security-survey-2025`、`prompt-injection-protocol-2025`、`mcp-spec`、`owasp-llm-top10-2025`、`sigstore-docs`、`slsa`、`mcp-faults-2026`。
- 归属边界：镜像/依赖/SBOM/SLSA 在 `agt.infra.security.supply-chain`；攻击分类与多 Agent 传播在 `ev.safe.agent.sandbox`；协议信任模型在 `agt.harness.protocols.mcp-trust`；本单元只讲平台侧工具/MCP 供应链控制。

### 边界与取舍（不新增的判断）

- **不新增「机密计算」主题**：已有 `shielded-containers-2026`（ARM CCA 机密容器）、`confidential-hopper-2024`、`blackwell-confidential-2026` 三篇 2024–2026 来源，但尚不足以支撑 4 个独立单元（TEE 原语、机密容器、GPU CC、证明/密钥释放）；先在 `runtime.container-vs-vm`、`runtime.hardening`、`security.runtime-threat` 要点中纳入远程证明与机密容器，待补 3 篇以上一手来源再设 `agt.infra.trust` 主题。
- **不新增「Agent 评测/回放基础设施」单元**：trace 回放与回归套件已由 `agt.harness.eval.cost-observability`/`agt.harness.eval.regression` 与 `ev.eval` 拥有；`agt.infra.observability` 只提供遥测底座（trace/span、采样、成本）。
- **不新增「GPU/Agent 负载服务」单元**：模型服务、KV/前缀缓存与 GPU 调度归 `sys.inf.serving`/`sys.inf.kv`；`agt.infra.scaling.capacity` 只在容量规划处引用其排队/延迟结论并写明边界。
- **不把 durable execution 放在 `scheduling`**：队列/租约是调度原语，持久执行引擎的落点在 `persistence`；`scheduling.queue-leases` 只交叉引用。

### 既有单元增补要点（摘要/要点/来源）

- `agt.infra.runtime.container-vs-vm`：补「2026 年对五款 AI 代码沙箱的引擎级安全测量（攻击面、信息泄露、CVE 历史、补丁节奏、fuzzing）表明单一隔离指标不足以选型」；Firecracker 数字标注 NSDI'20 与配置前提；补托管沙箱产品形态与机密容器线索；来源补 `ai-code-sandboxes-2026`、`shielded-containers-2026`、`e2b-docs`、`daytona-docs`。
- `agt.infra.runtime.userspace-kernel`：补 gVisor Checkpoint/Restore 与快照能力、Docker 网络/时钟兼容性限制；来源补 `gvisor-checkpoint-restore`、`gvisor-docs`。
- `agt.infra.runtime.hardening`：补「镜像/工具来源验证（Sigstore/SLSA）与快照/沙箱租户唯一性」；来源补 `sigstore-docs`、`ai-code-sandboxes-2026`、`shielded-containers-2026`。
- `agt.infra.workspace.overlay-layout`：补「overlay 层与卷/对象存储快照的关系及 copy-up 对启动延迟影响需实测」；来源补 `firecracker-snapshot-docs`、`daytona-docs`。
- `agt.infra.workspace.snapshot-rollback`：重写为「文件系统快照（overlay upperdir/卷）、工件内容哈希与执行状态快照（VM/进程）三层」，删除仅靠 `git-worktree` 的表述；来源补 `firecracker-snapshot-docs`、`gvisor-checkpoint-restore`、`overlayfs-docs`、`daytona-docs`。
- `agt.infra.workspace.git-isolation`：补「worktree 与沙箱快照/分支发布流水线的衔接，清理与并发写冲突」；来源补 `git-worktree`、`k8s-operator`。
- `agt.infra.workspace.lifecycle`：补「TTL/配额回收由控制面控制器对账执行，孤儿目录需定期扫描」；来源补 `k8s-operator`、`daytona-docs`、`e2b-docs`。
- `agt.infra.scheduling.queue-leases`：补「持久执行引擎以历史/所有权实现租约，可见性超时与租约续期在 Temporal/Inngest 中的语义」；来源补 `inngest-docs`、`restate-docs`、`dbos-docs`。
- `agt.infra.scheduling.fencing`：补「Kubernetes Lease 只是带 `resourceVersion` 乐观并发的协调对象，不向存储传递单调 fencing token；被保护资源需用条件写/epoch 校验拒绝旧持有者」；来源补 `k8s-leases`、`kleppmann-locking`、`temporal-docs`（工作流所有权/重试）。
- `agt.infra.scheduling.worker-pool`：补「流控/并发上限/取消由平台（Inngest flow control、K8s 控制器）与队列水位共同实施」；来源补 `inngest-docs`、`k8s-operator`、`k8s-leases`。
- `agt.infra.scheduling.quota-rate`：补「按租户/项目/步骤的多级配额与公平队列；429 与 Retry-After 语义」；来源补 `inngest-docs`、`k8s-leases`。
- `agt.infra.persistence.state-model`：补「LangGraph 的 thread/checkpoint 状态模型与关系表 run/task/step 的映射」；来源补 `langgraph-persistence`、`langgraph-docs`。
- `agt.infra.persistence.event-log`：补「durable execution 的工作流历史就是事件日志，含活动结果、定时器与信号」；来源补 `temporal-docs`、`restate-docs`。
- `agt.infra.persistence.checkpoint-idempotency`：补「DBOS/LangGraph 以数据库检查点实现恢复；幂等键需跨重放稳定」；来源补 `dbos-docs`、`langgraph-persistence`、`temporal-docs`。
- `agt.infra.persistence.consistency-recovery`：补「事务发件箱与工作流历史/活动提交的边界；K8s 控制器对账与 leases 在恢复中的角色」；来源补 `k8s-operator`、`k8s-leases`、`dbos-docs`。
- `agt.infra.observability.tracing`：补「OTel GenAI 约定已迁至独立仓库，含 agent span 与 MCP 约定；接入 Langfuse/LangSmith 等平台时注意语义约定版本」；来源补 `otel-genai-repo`、`langfuse-docs`、`langsmith-observability`。
- `agt.infra.observability.genai-telemetry`：修正成熟度表述为「开发态约定（`semconv-genai-dev`），属性仍可能变动」；补 agent spans、MCP 遥测约定；来源补 `otel-genai-repo`、`otel-genai`。
- `agt.infra.observability.audit`：补「事件响应/审计留存依据 NIST SP 800-61r3（2025）与 EU AI Act 记录义务；审计与调试数据分级」；来源补 `nist-sp-800-61r3`、`eu-ai-act-2024`、`nist-genai-600-1-2024`。
- `agt.infra.observability.cost`：补「按 FOCUS 规范化账单/用量数据，区分模型 token（含缓存读/写）、工具调用与沙箱 CPU/内存/存储/出网成本；成本归因需与账单口径一致」；来源补 `focus-spec`、`daytona-docs`、`langfuse-docs`。
- `agt.infra.tools.registry-schema`：补「MCP 2025-11-25 已有 Registry/Extensions 与工具元数据；注册表以摘要固定 schema 并支持版本/弃用；工具描述本身需审核」；来源补 `mcp-spec`、`mcp-security-survey-2025`、`daytona-docs`。
- `agt.infra.tools.mcp-gateway`：补「2025-11-25 新原语 Tasks（长时异步）、Elicitation（向用户补充输入）、Extensions、Registry；网关需版本协商、任务状态与故障降级」；来源补 `mcp-spec`、`mcp-faults-2026`、`mcp-security-survey-2025`、`prompt-injection-protocol-2025`。
- `agt.infra.tools.credential-broker`：补「MCP OAuth 资源服务器模型：RFC 9728 受保护资源元数据发现 + RFC 8707 资源指示器 + RFC 8693 令牌交换；工作负载身份（SPIFFE SVID）与用户委托链分离」；来源补 `rfc9728`、`spiffe-overview`、`vault-docs`、`rfc8693`。
- `agt.infra.tools.policy-gate`：补「工具投毒/rug pull 的策略層检测：审批后 schema 变化重审、按工具风险分级与异常调用阻断」；来源补 `mcp-security-survey-2025`、`owasp-llm-top10-2025`、`opa-docs`。
- `agt.infra.scaling.tenancy`：补「控制面以 Operator/CRD 表达租户配额与命名空间；计费/成本维度与租户边界对齐」；来源补 `k8s-operator`、`focus-spec`。
- `agt.infra.scaling.autoscaling`：补「冷启动由快照/恢复与预热池解决，策略在本单元、机制在 `runtime.snapshot-restore`；缩容排空与稳定窗口」；来源补 `firecracker-snapshot-docs`、`daytona-docs`、`gvisor-checkpoint-restore`。
- `agt.infra.scaling.session-affinity`：补「会话状态外置到 durable execution/数据库（Restate/Temporal/LangGraph）以支持重调度；持久化沙箱/快照的亲和代价」；来源补 `restate-docs`、`temporal-docs`、`e2b-docs`、`daytona-docs`。
- `agt.infra.scaling.capacity`：删去以 `k8s-concepts` 支撑利特尔法则的写法，改为独立表述并标注为排队论基本结论；补「Agent 任务长尾/外部工具抖动需用分位数；GPU 服务与沙箱容量边界见 `sys.inf.serving`」；来源补 `temporal-docs`、`k8s-operator`。
- `agt.infra.security.supply-chain`：补「Sigstore 无密钥签名/透明日志与 SLSA 来源证明组合；镜像/依赖之外把工具包与 MCP 服务器纳入 SBOM」；来源补 `sigstore-docs`、`slsa`、`spdx`、`oci-image-spec`、`ai-code-sandboxes-2026`。
- `agt.infra.security.secrets`：补「工作负载身份（SPIFFE SVID）替代长期密钥；MCP OAuth 元数据发现与最小 scope」；来源补 `spiffe-overview`、`sigstore-docs`、`vault-docs`。
- `agt.infra.security.network`：补「托管沙箱的网络白名单/出网代理与元数据地址封禁；MCP 服务器的网络隔离」；来源补 `e2b-docs`、`daytona-docs`、`k8s-networkpolicy`。
- `agt.infra.security.runtime-threat`：补「2026 沙箱安全测量显示 CVE 历史与补丁节奏差异；机密容器/远程证明可作为高敏感租户的额外边界；MCP 工具投毒与协议故障」；来源补 `ai-code-sandboxes-2026`、`shielded-containers-2026`、`mcp-security-survey-2025`、`prompt-injection-protocol-2025`、`owasp-llm-top10-2025`。
- `agt.infra.deployment.slo`：补「SLO 以用户视角的任务成功率/时延分位数定义，发布门禁消费 Argo Rollouts 分析指标；避免把模型能力失败计入基础设施 SLO」；来源补 `argo-rollouts`、`k8s-operator`。
- `agt.infra.deployment.rollout`：补「用 Argo Rollouts 的分析模板按指标自动晋升/回滚，schema 遵循 expand-contract」；来源补 `argo-rollouts`、`k8s-operator`。
- `agt.infra.deployment.disaster-recovery`：补「durable execution 历史与对象存储工件共同构成可重放恢复面；事件响应按 NIST SP 800-61r3 组织」；来源补 `nist-sp-800-61r3`、`temporal-docs`、`restate-docs`。
- `agt.infra.deployment.operations`：补「值班/事故响应引 NIST SP 800-61r3（2025）；控制器与 Lease 支撑接管与故障切换」；来源补 `nist-sp-800-61r3`、`k8s-operator`、`k8s-leases`。
- `storylines.json`（`story.agt.infra`）：在 `breakthrough`/`frontier` 节点与 `sources` 中加入快照恢复、durable execution、工具供应链与 `otel-genai-repo`；开放问题补「快照克隆的跨租户泄露边界」。
- `paths.json`（`agent-infra`）：在 `state-scheduling` 与 `runtime-security` 的 criteria 中加入「设计沙箱快照/预热池与恢复语义」「对工具/MCP 服务器做来源固定与变更重审」。

---

## 2024–2026 前沿与争议

1. **AI 代码沙箱的引擎级安全测量（预印本，2026）**：`ai-code-sandboxes-2026`（arXiv 2606.08433，已核对标题/日期）从宿主攻击面、信息泄露、防御深度可叠加性、公开 CVE 历史、补丁节奏与 fuzzing 六个维度比较五款 AI 沙箱产品。争议：厂商常以单一隔离标签（microVM/gVisor）作结论，但 CVE 与补丁节奏差异同样重要；测量口径与版本随时间变化，需标注日期。相关性：`runtime.container-vs-vm`、`runtime.hardening`、`security.runtime-threat`。
2. **机密容器与 GPU 机密计算（预印本，2024–2026）**：`shielded-containers-2026`（2605.26018，ARM CCA 上的轻量机密容器 Fasco）、`confidential-hopper-2024`（2409.03992，Hopper GPU 机密计算基准）、`blackwell-confidential-2026`（2606.23969，Blackwell 机密计算下 LLM 服务性能）。（均已在库，本轮未逐篇复核）争议：机密容器把信任根移到硬件，但性能/吞吐下降与对推理栈改造成本显著；远程证明与密钥释放的运维复杂度常被低估。相关性：`runtime.container-vs-vm`、`security.runtime-threat`。
3. **持久执行成为 Agent 运行时原语（官方文档，2025–2026）**：Temporal、Restate（"durable runtime for AI agents"）、DBOS（库/注解 + 数据库）、Inngest（durable agents + flow control）与 LangGraph checkpointer 均把「历史日志 + 确定性重放 + 步骤」作为核心抽象。争议：确定性重放 vs 事件溯源的 Agent 状态模型；引擎内恰好一次不等于外部副作用恰好一次；工作流版本化与代码演进成本。相关性：`persistence.durable-exec`（新）、`scheduling.queue-leases`。
4. **MCP 规范化与安全（标准 + 综述，2025–2026）**：MCP 2025-11-25 规范正文新增 experimental Tasks、增强 Elicitation、补齐 OAuth 发现与工具元数据；Registry/Extensions 为文档站独立栏目（preview/可选扩展）；`mcp-security-survey-2025`（2503.23278，已核对）系统梳理生态与威胁；`mcp-faults-2026`（2610.32555，已在库）报告协议层故障下规模不能购买容错。争议：工具投毒/rug pull 缺乏跨 registry 的强制信任模型；任务原语与长时运行带来新的状态与授权问题。相关性：`tools.mcp-gateway`、`security.tool-supply`（新）。
5. **快照/恢复与预热池（官方文档，2026）**：Firecracker Snapshotting 文档（full/diff 快照、UFFD/SharedMemfd、VMGenID 与 vsock 重置、快照安全与唯一性、Nitro Sandbox 不支持快照）、gVisor Checkpoint/Restore（压缩、零页排除、后台恢复、Docker 网络/时钟限制）、Daytona（Snapshots、Warm Pools）表明"快照恢复 + 预热池"是生产冷启动主流。争议：快照携带内存密钥与随机数，跨租户复用/克隆的隔离保证与失效清理缺少标准测试。相关性：`runtime.snapshot-restore`（新）、`scaling.autoscaling`。
6. **遥测约定重组与 Agent 可观测平台（官方文档，2026）**：OpenTelemetry GenAI 语义约定迁至独立仓库（`semantic-conventions-genai`），覆盖 GenAI client spans/metrics/events、MCP 与各 provider 约定，schema URL 为 `semconv-genai-dev`（开发态）；Langfuse、LangSmith 等平台提供 trace/评估/监控。争议：约定仍在演进、字段不稳定，平台私有字段与 OTel 标准之间存在锁定/迁移成本。相关性：`observability.tracing`、`observability.genai-telemetry`。
7. **工作负载身份与委托授权（标准，2020–2025）**：SPIFFE（SVID/信任域）用于动态工作负载身份；MCP 2025-11-25 核心授权规范要求 RFC 8707 并对齐 RFC 9728 受保护资源元数据发现；RFC 8693（2020）是可选委托令牌交换（MCP 企业托管授权扩展也使用）。争议：工作负载身份 vs 用户委托身份的边界、confused deputy、token 链过长与撤销困难；平台需审计每次签发。相关性：`tools.credential-broker`、`security.secrets`。
8. **成本归因与 FinOps for AI（规范，2026）**：FOCUS 规范把 AI、云、SaaS 账单数据统一字段，支撑跨供应商成本归因；现有成本单元只算 token。争议：prompt cache 读/写 token 的计价差异、多租户/子代理成本分摊、沙箱与存储/出网成本常被漏计，账单与监控口径易分裂。相关性：`observability.cost`、`scaling.tenancy`。
9. **开放问题**：缺少在相同任务集与预算下对 microVM/gVisor/容器 + 快照恢复的隔离强度、P95 启动延迟、单任务成本的可复现权衡曲线；快照克隆的跨租户泄露边界、durable execution 重复副作用的可验证上界仍无标准基准（与 `story.agt.infra` 开放问题一致）。

---

## 来源核验

### 新增来源（均已直接抓取页面核对标题，2026-12-25；写入 `agents-sources-infra.json`）

| id | URL | 核验标题 / 年份 / venue | 证据类型 | 支持的单元 / 主题 |
|---|---|---|---|---|
| `otel-genai-repo` | https://github.com/open-telemetry/semantic-conventions-genai | OpenTelemetry Semantic Conventions for Generative AI (GenAI) / 2026 / OpenTelemetry | 官方仓库/标准（开发态） | `observability.genai-telemetry`、`observability.tracing`、`observability.cost` |
| `firecracker-snapshot-docs` | https://github.com/firecracker-microvm/firecracker/blob/main/docs/snapshotting/snapshot-support.md | Firecracker Documentation: Snapshotting / 2026 / Firecracker Docs | 官方文档 | `runtime.snapshot-restore`（新）、`workspace.snapshot-rollback`、`scaling.autoscaling` |
| `gvisor-checkpoint-restore` | https://gvisor.dev/docs/user_guide/checkpoint_restore/ | gVisor Documentation: Checkpoint/Restore / 2026 / gVisor Docs | 官方文档 | `runtime.snapshot-restore`（新）、`runtime.userspace-kernel` |
| `k8s-leases` | https://kubernetes.io/docs/concepts/architecture/leases/ | Kubernetes Documentation: Leases / 2026 / Kubernetes Docs | 官方文档 | `scheduling.fencing`、`scheduling.worker-pool`、`deployment.operations` |
| `k8s-operator` | https://kubernetes.io/docs/concepts/extend-kubernetes/operator/ | Kubernetes Documentation: Operator pattern / 2026 / Kubernetes Docs | 官方文档 | `scheduling.worker-pool`、`scaling.tenancy`、`deployment.rollout` |
| `restate-docs` | https://docs.restate.dev/ | Restate Documentation / 2026 / Restate Docs | 官方文档 | `persistence.durable-exec`（新）、`scaling.session-affinity` |
| `dbos-docs` | https://docs.dbos.dev/ | DBOS Documentation / 2026 / DBOS Docs | 官方文档 | `persistence.durable-exec`（新）、`persistence.checkpoint-idempotency` |
| `inngest-docs` | https://www.inngest.com/docs | Inngest Documentation / 2026 / Inngest Docs | 官方文档 | `persistence.durable-exec`（新）、`scheduling.queue-leases`、`scheduling.worker-pool` |
| `spiffe-overview` | https://spiffe.io/docs/latest/spiffe-about/overview/ | SPIFFE Overview / 2026 / SPIFFE | 开放标准概览 | `tools.credential-broker`、`security.secrets` |
| `sigstore-docs` | https://docs.sigstore.dev/ | Sigstore Documentation / 2026 / Sigstore Docs | 官方文档 | `security.tool-supply`（新）、`security.supply-chain` |
| `focus-spec` | https://focus.finops.org/ | FOCUS: FinOps Open Cost and Usage Specification / 2026 / FinOps Foundation | 开放规范 | `observability.cost`、`scaling.tenancy` |
| `daytona-docs` | https://www.daytona.io/docs | Daytona Documentation / 2026 / Daytona Docs | 官方文档 | `runtime.snapshot-restore`（新）、`runtime.container-vs-vm`、`tools.mcp-gateway`、`observability.tracing` |
| `e2b-docs` | https://e2b.dev/docs | E2B Documentation / 2026 / E2B Docs | 官方文档 | `runtime.container-vs-vm`、`security.network`、`scaling.session-affinity` |
| `rfc9728` | https://www.rfc-editor.org/rfc/rfc9728 | RFC 9728: OAuth 2.0 Protected Resource Metadata / 2025 / IETF RFC | IETF 标准 | `tools.credential-broker`、`tools.mcp-gateway` |

### 已存在于 `sources.json`、本轮建议新增绑定或继续使用的来源（不重复写入 spec）

`ai-code-sandboxes-2026`（arXiv 2606.08433，已核对）、`shielded-containers-2026`（2605.26018）、`confidential-hopper-2024`（2409.03992）、`blackwell-confidential-2026`（2606.23969）、`mcp-security-survey-2025`（2503.23278，已核对）、`mcp-faults-2026`（2610.32555）、`prompt-injection-protocol-2025`（2506.23260）、`owasp-llm-top10-2025`、`nist-genai-600-1-2024`、`eu-ai-act-2024`、`nist-sp-800-61r3`、`langfuse-docs`、`langsmith-observability`、`k8s-controllers`、`oci-image-spec`、`mcp-arch`、`langgraph-docs`、`nist-prompt-injection-taxonomy-2026`、`firecracker-docs`、`gvisor-docs`、`temporal-docs`、`slsa`、`spdx`、`argo-rollouts`。

### 未核验 / 限制

- **arXiv 本轮未新增**：API 返回 429，HTML 检索受并发影响未产出可用新结果；为避免编造编号，未添加任何新 arXiv 论文。已有 arXiv 编号仅用 abs 页面核对了两条（2503.23278、2606.08433），其余"已存在"来源沿用 `sources.json` 的 verified 记录，未逐篇复核。
- **待核验（未写入 spec）**：Google SRE Workbook 的 SLO 章节、Modal 文档、MCP Registry 独立文档页、OpenTelemetry GenAI 仓库 changelog（raw.githubusercontent 不可达）、E2B/Modal 价格与性能数字、Kubernetes 版本（页面显示 v1.38）对应的精确发布年份。RFC 8707（Resource Indicators，2020-02）已抓取核对但早于 2024，仅作为 RFC 9728 的配套说明，不列入新增来源。
- 新来源的 `year` 为页面访问年份（2026，与 `sources.json` 对活文档的惯例一致）；RFC 9728 为发布年 2025。SPIFFE、FOCUS、OTel 仓库为持续维护文档，"2026"表示本次访问版本。

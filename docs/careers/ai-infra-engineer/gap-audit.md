# AI Infra 工程师职业指南 · 知识缺口审计

## 1. 审计方法

- 以 `aiinfra-model.json` 的 55 项能力为左表，逐项检查其 `topics` 是否指向已发布主题、主题下知识单元数量/深度是否覆盖能力的陈述/目标/检验/失败条件。
- 再以 `ai-infra` 岗位路径（6 核心阶段 + 4 进阶组 + 2 前沿组 + 先修闭包）为右表，核对 52 个职业主题全部可解析、已发布且被路径覆盖。
- 最后用内容审计（`systems-audit`、`theory-report --domain systems --strict`）与人工抽样检查：是否存在只有列表/索引、缺少机制/手算/边界的内容；对缺失或深度不足处回到所属知识方向补单元并同步主题页/来源/路径。

## 2. 能力 × 知识覆盖（55 项）

| 能力 | 领域 | 重要度 | 主题数 | 单元数 | 核心知识主题 |
| --- | --- | --- | --- | --- | --- |
| AIC-C01 GPU 架构与执行模型 | 硬件、网络与性能建模 | must | 3 | 14 | sys.hw.gpu, fnd.eng.os, sys.hw.accelerators |
| AIC-C02 内存层次与显存容量 | 硬件、网络与性能建模 | must | 3 | 14 | sys.hw.gpu, sys.train.memory, sys.hw.storage |
| AIC-C03 低精度格式与数值正确性 | 硬件、网络与性能建模 | must | 3 | 13 | sys.hw.precision, fnd.dl.training, sys.hw.gpu |
| AIC-C04 节点内互联与拓扑 | 硬件、网络与性能建模 | must | 3 | 14 | sys.hw.accelerators, sys.train.communication, fnd.eng.networks |
| AIC-C05 集群网络与集合通信 | 硬件、网络与性能建模 | must | 3 | 14 | sys.hw.accelerators, sys.train.communication, fnd.eng.networks |
| AIC-C06 存储层次与数据供给 | 硬件、网络与性能建模 | must | 3 | 16 | sys.hw.storage, sys.train.data, fnd.eng.os |
| AIC-C07 Roofline 与瓶颈建模 | 硬件、网络与性能建模 | must | 3 | 16 | sys.hw.measure, sys.hw.gpu, sys.train.efficiency |
| AIC-C08 性能剖析、基准与能耗 | 硬件、网络与性能建模 | must | 3 | 14 | sys.hw.measure, fnd.eng.hpc, fnd.eng.algorithms |
| AIC-C09 CUDA/Triton 内核基础 | 算子、编译与内核 | must | 3 | 15 | sys.hw.kernels, fnd.dl.pytorch, sys.hw.gpu |
| AIC-C10 Attention、MoE 与融合内核 | 算子、编译与内核 | focus | 3 | 14 | sys.hw.kernels, core.arch.attention, core.arch.moe |
| AIC-C11 图捕获、布局与内存分配 | 算子、编译与内核 | focus | 3 | 14 | sys.hw.kernels, sys.inf.engine, sys.inf.batching |
| AIC-C12 计算图、IR 与编译器 | 算子、编译与内核 | focus | 3 | 14 | sys.hw.compilers, sys.hw.autokernel, fnd.dl.pytorch |
| AIC-C13 自动调优、内核生成与验证 | 算子、编译与内核 | elective | 3 | 14 | sys.hw.autokernel, sys.hw.compilers, sys.hw.kernels |
| AIC-C14 数据并行与 FSDP/ZeRO | 分布式训练系统 | must | 3 | 14 | sys.train.parallel, sys.train.memory, sys.train.frameworks |
| AIC-C15 张量、流水线与序列并行 | 分布式训练系统 | must | 3 | 14 | sys.train.parallel, sys.train.longctx, sys.train.communication |
| AIC-C16 MoE 训练与专家并行 | 分布式训练系统 | focus | 3 | 14 | sys.train.moe, sys.train.parallel, core.arch.moe |
| AIC-C17 显存管理、重计算与卸载 | 分布式训练系统 | must | 3 | 13 | sys.train.memory, sys.train.parallel, sys.train.longctx |
| AIC-C18 集合通信与计算通信重叠 | 分布式训练系统 | must | 3 | 14 | sys.train.communication, sys.hw.accelerators, sys.train.parallel |
| AIC-C19 训练框架与组合并行 | 分布式训练系统 | must | 3 | 15 | sys.train.frameworks, sys.train.parallel, sys.train.efficiency |
| AIC-C20 MFU、Goodput 与训练成本 | 分布式训练系统 | must | 3 | 16 | sys.train.efficiency, sys.hw.measure, ev.res.scaling |
| AIC-C21 训练数据加载、确定性与可复现 | 分布式训练系统 | must | 3 | 15 | sys.train.data, sys.hw.storage, fnd.dl.training |
| AIC-C22 长上下文与多模态训练系统 | 分布式训练系统 | focus | 3 | 12 | sys.train.longctx, core.arch.efficient, sys.inf.multimodal |
| AIC-C23 作业调度、Gang 与拓扑放置 | 集群平台与可靠性 | must | 3 | 16 | sys.train.cluster, fnd.eng.networks, sys.train.parallel |
| AIC-C24 多租户配额、隔离与公平 | 集群平台与可靠性 | must | 3 | 16 | sys.train.cluster, sys.inf.reliability, ev.safe.privacy |
| AIC-C25 容量规划、弹性与抢占 | 集群平台与可靠性 | must | 3 | 17 | sys.train.cluster, sys.train.efficiency, sys.hw.measure |
| AIC-C26 故障分类、慢卡与静默错误 | 集群平台与可靠性 | must | 3 | 17 | sys.train.cluster, sys.hw.measure, fnd.eng.os |
| AIC-C27 分布式检查点与恢复 | 集群平台与可靠性 | must | 3 | 16 | sys.train.cluster, sys.hw.storage, sys.train.frameworks |
| AIC-C28 Checkpointless、弹性重配与快速重启 | 集群平台与可靠性 | focus | 3 | 16 | sys.train.cluster, sys.train.parallel, sys.train.communication |
| AIC-C29 可观测性、归因与自动修复 | 集群平台与可靠性 | must | 3 | 17 | sys.train.cluster, sys.hw.measure, sys.inf.reliability |
| AIC-C30 节点上线、验收与 Burn-in | 集群平台与可靠性 | focus | 3 | 16 | sys.train.cluster, sys.hw.accelerators, sys.hw.measure |
| AIC-C31 变更管理、演练与故障复盘 | 集群平台与可靠性 | focus | 3 | 16 | sys.train.cluster, ev.res.repro, sys.inf.reliability |
| AIC-C32 KV Cache、分页与前缀复用 | 推理系统与服务 | must | 3 | 11 | sys.inf.kv, sys.inf.kvcache, sys.inf.batching |
| AIC-C33 连续批处理与推理调度 | 推理系统与服务 | must | 3 | 13 | sys.inf.batching, sys.inf.serving, sys.inf.reasoning |
| AIC-C34 推理引擎 Runtime、图与硬件适配 | 推理系统与服务 | must | 3 | 15 | sys.inf.engine, sys.inf.reliability, sys.hw.compilers |
| AIC-C35 量化、压缩与低精度服务 | 推理系统与服务 | focus | 3 | 12 | sys.inf.quant, sys.hw.precision, sys.inf.kvcache |
| AIC-C36 投机解码与并行解码 | 推理系统与服务 | focus | 3 | 14 | sys.inf.spec, sys.inf.kv, sys.inf.engine |
| AIC-C37 分布式推理、PD 分离与 MoE EP | 推理系统与服务 | focus | 3 | 11 | sys.inf.distributed, sys.inf.moe, sys.inf.multimodal |
| AIC-C38 TTFT/TPOT、SLO 与容量 | 推理系统与服务 | must | 3 | 16 | sys.inf.serving, sys.train.efficiency, sys.hw.measure |
| AIC-C39 路由、多租户与发布可靠性 | 推理系统与服务 | must | 3 | 15 | sys.inf.reliability, sys.inf.serving, app.product.api |
| AIC-C40 Rollout 引擎与训推编排 | RL 与后训练基础设施 | focus | 3 | 14 | sys.train.rl-infra, sys.inf.engine, core.rl.rlvr |
| AIC-C41 权重同步、重分片与数值一致 | RL 与后训练基础设施 | focus | 3 | 15 | sys.train.rl-infra, sys.train.parallel, sys.inf.reliability |
| AIC-C42 异步 RL、策略滞后与资源调度 | RL 与后训练基础设施 | focus | 3 | 15 | sys.train.rl-infra, sys.train.cluster, core.rl.llm-rl |
| AIC-C43 Agentic RL 与环境执行接口 | RL 与后训练基础设施 | advanced | 3 | 15 | sys.train.rl-infra, core.rl.agentic, sys.inf.reliability |
| AIC-C44 RL 平台可观测性与复现 | RL 与后训练基础设施 | focus | 3 | 15 | sys.train.rl-infra, sys.train.efficiency, ev.res.repro |
| AIC-C45 平台 API、自助与开发者体验 | 平台工程、成本与安全 | focus | 3 | 15 | app.product.api, app.product.architecture, sys.inf.reliability |
| AIC-C46 多集群、多云与可移植性 | 平台工程、成本与安全 | focus | 3 | 15 | sys.train.cluster, sys.hw.accelerators, fnd.eng.networks |
| AIC-C47 成本归因、TCO 与预算治理 | 平台工程、成本与安全 | must | 3 | 16 | sys.train.efficiency, sys.hw.measure, sys.inf.serving |
| AIC-C48 多租户隔离、机密计算与权重保护 | 平台工程、成本与安全 | must | 3 | 15 | sys.inf.reliability, ev.safe.privacy, ev.safe.defense |
| AIC-C49 权限、供应链与审计接口 | 平台工程、成本与安全 | advanced | 3 | 15 | ev.safe.defense, ev.safe.governance, fnd.eng.os |
| AIC-C50 性能假设、实验与因果判断 | 技术判断与前沿 | must | 3 | 16 | ev.res.experiment, ev.res.repro, sys.hw.measure |
| AIC-C51 Benchmark、回归与可复现性 | 技术判断与前沿 | must | 3 | 16 | ev.res.repro, sys.hw.measure, sys.train.efficiency |
| AIC-C52 架构—系统协同与扩展效率判断 | 技术判断与前沿 | focus | 3 | 14 | core.arch.efficient, core.arch.families, sys.train.efficiency |
| AIC-C53 硬件代际与技术路线评估 | 技术判断与前沿 | advanced | 3 | 14 | sys.hw.gpu, sys.hw.accelerators, core.pretrain.scaling |
| AIC-C54 可靠性风险、发布与降级判断 | 技术判断与前沿 | must | 3 | 16 | sys.train.cluster, sys.inf.reliability, ev.res.repro |
| AIC-C55 跨团队协作、知识沉淀与能力迁移 | 技术判断与前沿 | focus | 3 | 15 | ev.res.repro, ev.res.experiment, app.product.architecture |

**审计结论**：55/55 项能力至少映射 2 个已发布主题；52/52 个职业主题被 `ai-infra` 路径（含先修闭包）覆盖；能力依赖 156 条无环、满足阶段顺序；无悬空题号/来源/阶段引用。

## 3. 发现的知识缺口与补齐记录

### 3.1 缺口 A：集群生命周期、验收与可观测运营缺少独立深度单元

- **缺口表现**：原 `sys.train.cluster`（5 单元）覆盖调度、故障/慢卡、检查点、弹性与可靠性，但没有把“节点从到货→provisioning→burn-in→验收到灰度/隔离/返修”的状态机、配置漂移、跨层遥测归因与变更/演练运营讲清楚。仅有故障/恢复公式不足以支撑岗位中的节点上线、Fleet HPC、Compute Foundations、Capacity/observability 与多租户运营职责。
- **补哪里**：在 `systems` 领域 `sys.train.cluster` 下新增第 6 单元 `sys.train.cluster.lifecycle`《GPU 集群生命周期、验收与可观测运营》，不改主题归属与先修主干。
- **补齐内容**：生命周期状态机与不变量；provisioning 可重复制品与拓扑/版本一致性；burn-in 分层测试矩阵（算力/显存/NVLink/IB/存储/真实作业/故障注入）；性能验收的通信占比/降级计算；指标→可行动信号→归因流程；变更/演练/审计；与调度/多租户/容量联动；误报/漏报与自动化边界；开放问题与自测。
- **同步链接**：`domains/systems.json` 单元定义与 outcome；`src/content/handbook/systems/train/cluster.md` 知识树/产物/阅读顺序；`docs/systems-theory/coverage.md`；职业指南 C29/C30/C31 与路径阶段 `distributed-training` 中 `sys.train.cluster`。

### 3.2 缺口 B：有效容量、功率约束与 TCO 缺少系统建模

- **缺口表现**：原 `sys.hw.measure` 5 单元覆盖剖析、roofline/MFU、基准、能耗、电力/散热与可靠性，但“如何在同一模型下做容量规划、功率封顶/统一封顶/负载感知规划比较、排队/故障/维护余量、全系统能耗盲区、单位 token/任务 TCO 与扩容/采购退出条件”停留在零散指标，不足以支撑岗位中的 Capacity Engineering、Model Serving Platform、Fleet Infrastructure 与推理容量/成本判断。
- **补哪里**：在 `systems` 领域 `sys.hw.measure` 下新增第 6 单元 `sys.hw.measure.capacity`《容量规划、功率/能源约束与 TCO 核算》。
- **补齐内容**：训练/推理有效容量推导与排队非线性；统计余量/工程故障余量/功率与散热约束；功率感知规划与全系统能耗；TCO 成本项/利用率/自建租用多云权衡；负载画像与跨硬件/长度/多租户外推风险；可审计决策、敏感性、里程碑/退出条件；失败边界与面试自测。
- **同步链接**：`domains/systems.json` 单元定义与 outcome；`src/content/handbook/systems/hw/measure.md` 知识树/阅读顺序；`docs/systems-theory/coverage.md`；职业指南 C08/C25/C38/C47/C53 与路径阶段 `hardware`/`platform-judgment`。

### 3.3 复用已有知识而不复制正文

- 内核与编译：复用 `sys.hw.kernels`、`sys.hw.compilers`、`sys.hw.autokernel` 的 CUDA/Triton/FlashAttention/图捕获/IR/调优内容；职业指南只补“何时自研/复用/回退、正确性与数值验收”。
- 分布式训练：复用 `sys.train.parallel/memory/moe/longctx/communication/frameworks/efficiency/data` 的并行/显存/通信/框架/goodput 单元；补齐路径为 6 个核心阶段，仍以主题为唯一正文入口。
- 推理与服务：复用 `sys.inf.kv/kvcache/batching/engine/quant/spec/distributed/moe/serving/reliability/reasoning/multimodal` 的 KV/批处理/量化/PD/路由/SLO 内容。
- 可靠性与 RL：复用 `sys.train.cluster`（含新增 lifecycle）与 `sys.train.rl-infra`；职业指南不重复检查点/rollout 公式，而是要求解释边界、实验与交付证据。
- 实验/判断：复用 `ev.res.experiment/repro/scaling`、`ev.safe.*`、`app.product.api/architecture`；岗位页只回答为何学/顺序/验收/组合。

## 4. 知识正文审计结果

- `node scripts/theory-report.mjs --domain systems --strict --write-coverage`：units 142/142、issues 0，新增两单元字数/章节/公式/代码/来源 link 全满足。
- `node scripts/systems-audit.mjs`：issues 0；主题页已链接 `sys.train.cluster.lifecycle` 与 `sys.hw.measure.capacity`，无孤立/未链接单元警告。
- 职业指南校验：`validateCareer()` errors 0 / warnings 0；52/52 主题 published；路径覆盖 52/52。

## 5. 残余缺口与边界

- 本指南不新增工程实践/可运行代码/Demo；对框架/驱动/供应商特定命令与参数只作为例子，不把某版本 API 当能力标准。
- 岗位样本以美国头部公司为主+腾讯 WeLM，区域/薪酬/年限外推有限；未来招聘变化需按维护规则复查。
- 新单元采用现有来源与机制论证，不宣称覆盖所有硬件/云/供应商细节；功率/容量/TCO 数值须按组织实际测量/合同口径校准。

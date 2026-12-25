# 平台部署与运维 / 多 Agent 通信与协议（agt.infra.deployment / agt.multi.protocols）独立复核报告

- 复核日期：2026-12-25
- 复核范围：`agt.infra.deployment` 与 `agt.multi.protocols` 两个主题页及全部 9 个单元页（deployment 4 + protocols 5），共 11 个文件
- 复核方法：完整通读 + 自动门禁（`node scripts/check-agents-topic.mjs`）+ 数值复算（node/python3）+ 来源元数据核对（`src/data/knowledge/sources.json`；联网抽查 A2A v1.0 规范页、AG-UI Events 文档、arXiv 元数据 2504.16736/2505.02279/2501.06322/2410.02506）
- 统计：单元页 9 个；非空白字符约 106,850（单元页）+ 13,299（主题页）= 120,149；汉字约 58,000（单元页）+ 5,710（主题页）= 63,710

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| agt.infra.deployment | 主题页 | Pass with fixes | 结构、导航、SVG、链接完整；minor：前沿 NIST/Operator 句与单元重复；阅读顺序用“MTTR”而单元只定义 T_total（nit）；篇幅略超目标（nit） |
| agt.infra.deployment | agt.infra.deployment.slo | Pass with fixes | 正文推导与全部算例复算正确；minor：符号 C 同时表示任务完成时间与预算消耗比例 |
| agt.infra.deployment | agt.infra.deployment.rollout | Pass with fixes | major：250 样本“适合发现 0.5%→2% 以上”在 80% 功效下不成立（功效约 32.6%，需每组约 860 样本）；minor：Operator 参考句与邻单元/主题页重复 |
| agt.infra.deployment | agt.infra.deployment.disaster-recovery | Pass with fixes | major：B 以小时、RPO 以分钟却写 B≤RPO（应为 60B≤RPO）；minor：RTO 公式含 T_decide 而算例未计入；TB/GB 二进制约定（nit）；NIST 句重复 |
| agt.infra.deployment | agt.infra.deployment.operations | Pass with fixes | 告警负荷、runbook 收益、Lease 接管窗口算例正确；minor：20% 误报阈值无来源；NIST/Operator 句与邻单元重复 |
| agt.multi.protocols | 主题页 | Pass with fixes | 结构、导航、SVG、链接完整；minor：A2A 年份 2025 与 sources.json 2026/v1.0.0 不一致；2025 综述比较 AG-UI 的表述需核实；提示注入传播缺 prompt-infection-2024 链接；阅读顺序引用两处有误算例 |
| agt.multi.protocols | agt.multi.protocols.message-model | Pass with fixes | minor：c_content 未在符号表定义、s_evt 未使用；AG-UI 基础事件无单调序列号（应写明为工程建议）；A2A 年份 2025 vs 2026 |
| agt.multi.protocols | agt.multi.protocols.a2a-mcp | Pass with fixes | blocker：组件数算例设定自相矛盾（“每 Agent 12 个工具”与“共 12 个 MCP server”不能同时成立；按字面应为 672 条适配/112 组件）；minor：T/D 符号重载；A2A 年份 |
| agt.multi.protocols | agt.multi.protocols.bus-blackboard | Pass with fixes | blocker：分区乱序算例把独立随机分配公式用于“轮询”（连续到达时轮询下 n=4,K=8 同分区概率为 0、乱序 100%，不是 0.20%）；minor：自测答案 0.38 应为 0.36；S/F/W 符号与术语 |
| agt.multi.protocols | agt.multi.protocols.interoperability | Pass with fixes | 五个算例全部复算正确；minor：A2A 年份 2025 vs 2026 |
| agt.multi.protocols | agt.multi.protocols.ecosystem | Pass with fixes | minor：p_compat^L 依赖各层独立假设未写明；AG-UI 综述归属需核实；A2A 年份 2025 vs 2026 |

## 2. 逐单元发现

### agt.infra.deployment.slo SLI、SLO 与错误预算

- [minor] `src/content/handbook/agents/infra/deployment/slo.md:39,55` — 原文 :39“设任务完成时间为 $C$，阈值 $T$……”；:55“预算消耗比例为 $C=\frac{F_{\text{plat}}}{A}=\frac{e}{B}$”。同一个 $C$ 在延迟 SLI 中是任务完成时间，在错误预算中是预算消耗比例，属于符号重名。建议把预算消耗比例改为 $u$ 或 $C_{\text{budget}}$（并同步 :57-65、:85 的 $C_{\text{release}}$ 与 :174-178 的算式），或把完成时间改为 $t_i$。
- 其余未发现需修复问题。实质评价：good event/valid task 口径、SLO/错误预算/燃烧率 $r=e/B$ 与 $C(t)=rt/W$ 的推导完整；归因误排除的 $X/F_{\text{plat}}$ 与 1.25 倍消耗、预算冻结阈值、多窗口燃烧率阈值 $k=C_{\text{target}}W/t$、静态阈值慢烧/尖峰两个反例、发布门禁条件、P95 不能按实例平均的反例全部复算正确；三个手算示例（978,800 / 4,894 / 69.47% / 93.9% / 4.92 倍；4x / 0.556% / 7.5 天；0.6%→1.2 / 25 天；10% 5 分钟→0.231%）与三道自测答案一致；误区 6 条都能指出假设被破坏后的现象；前沿明确声明来源为官方文档而非同行评议，并给出争议与开放问题。

### agt.infra.deployment.rollout 渐进式发布、灰度与回滚

- [major] `src/content/handbook/agents/infra/deployment/rollout.md:68` — 原文：“1% 流量、30 分钟只能收集约 250 个样本，适合发现‘失败率从 0.5% 升到 2% 以上’的大回归，不适合发现翻倍级别的小回归”。按同页两比例公式（$\alpha=0.05$ 双侧、功效 80%、$p_0=0.005$、$p_1=0.02$）复算，每组需 $n\approx860$，不是 250；$n=250$ 时对 0.5%→2% 的功效仅约 32.6%（正态近似），要在这 250 样本下达到 80% 功效，可检出的 $p_1$ 约 4.4%–4.5%（约 9 倍基线），而不是 2%。→ 建议改为“1% 流量、30 分钟约 250 个样本，80% 功效下只能发现约 4.5% 以上的大回归（对 0.5%→2% 只有约 33% 功效）；要发现 2% 需每组约 860 样本/约 1.72 小时”。若保留“2% 以上”，必须明确写“功效约 33%”而不是沿用 80% 口径。
- [minor] `src/content/handbook/agents/infra/deployment/rollout.md:191` — 参考资料的 Kubernetes Operator 描述与 `slo.md:213`、`deployment.md:80`、`operations.md:175` 的句子近 81 字相同（“Kubernetes Documentation: Operator pattern：官方文档（2026-12-25 访问）；CRD + 自定义控制器对账期望状态，是……”）。建议在参考资料中用更短、各单元不同侧重的表述，避免跨单元模板化重复。
- 其余未发现需修复问题。实质评价：暴露风险 $N_{\text{exp}}=f\lambda T$、回滚暴露 $f\lambda\tau p$、固定样本量下“检测前期望失败数 $np$ 与 $f$ 无关”的推导很漂亮；两比例样本量公式代入得 4,673，1%/5%/25% 流量所需 9.35/1.87/0.37 小时，阶段暴露 250/2,500/25,000、合计 27,750，候选失败 5/50/500、全量 1,000 约为 555 的 1.8 倍，1% 阶段“至少一次失败”99.4% vs 71.4% 全部复算正确；蓝绿 166.7、金丝雀 1.67/41.7、切换回 16.7 也正确；expand-contract 三阶段、事件 schema 版本化+upcaster、模型/提示/工具 schema 版本元组与回滚演练的边界清楚；误区 6 条具体。

### agt.infra.deployment.disaster-recovery 灾备、备份与恢复演练

- [major] `src/content/handbook/agents/infra/deployment/disaster-recovery.md:33-40` — 原文定义“业务要求最多丢失 RPO 分钟的数据……若只做每 B 小时一次的全量备份……必须满足 $B \le \mathrm{RPO}$”；:39 对 WAL 归档间隔 $A$ 分钟写 $A \le \mathrm{RPO}$。$B$ 的单位是小时、RPO 的单位是分钟，$B\le\mathrm{RPO}$ 量纲不一致：B=1 小时、RPO=5 分钟时 1≤5 为真，但实际 60≤5 不满足。→ 改为 $60B \le \mathrm{RPO}$（或把 $B$ 定义为分钟）；同步修正自测 1 要点 :207 的同一表述。其余 $A\le\mathrm{RPO}$、$L\le\mathrm{RPO}$ 单位一致。
- [minor] `src/content/handbook/agents/infra/deployment/disaster-recovery.md:45,122,138` — 定义 :45 的 RTO 分解包含 $T_{\text{decide}}$ 六项，但算例 :122 只列“检测 5 分钟、资源准备 5 分钟、验证 2 分钟”，:138 的 $5+5+43.69+4.27+13.33+2=73.29$ 实际隐含 $T_{\text{decide}}=0$（WAL 4.27 与事件重放 13.33 合并对应 $T_{\text{replay}}$）。→ 在算例中明确“决策时间忽略/为 0”，或补上决策时间并重算总时长与 60 分钟目标对比。
- [nit] `src/content/handbook/agents/infra/deployment/disaster-recovery.md:122,146` — 全文按 1 TB=1,048,576 MB、1 TB=1,024 GB 的二进制约定计算，但标签写 TB/GB；建议统一标为 TiB/GiB，或保留十进制 TB/GB 并重算（数值会变为 1,000,000 MB、1,000 GB；当前算例在自声明约定下自洽）。
- [minor] `src/content/handbook/agents/infra/deployment/disaster-recovery.md:198` — NIST 句“把事件响应纳入网络安全风险管理，强调准备、检测、响应、恢复与事后复盘的治理”与 `operations.md:174` 近 95 字相同，建议两单元各自侧重（灾备演练 vs 事故指挥）改写。
- 其余未发现需修复问题。实质评价：RPO/RTO 定义、备份存储 $S=(n_fD+n_w\Delta)/c$、重放负载 $T_{\text{replay}}=N_{\text{active}}H/R_{\text{replay}}$、PITR 与共同安全点 $T^*\le\min(T_{\text{db}},T_{\text{event}},T_{\text{artifact}})$、降级积压 $(1-\rho)\lambda T_d$ 与排空 $T_{\text{drain}}$ 的推导完整；全量恢复 43.69 分钟、WAL 4.27 分钟、事件重放 13.33 分钟、总 73.29 分钟、并行 4 分片后 63.29、再优化到 57.29；备份存储 2,501 GB/2.44 TB、14 天 5,003 GB/4.89 TB；积压 240,000、净排空 10,000/小时、24 小时全部复算正确；表 1–3、伪代码、6 条误区与 NIST 组织方式完整。

### agt.infra.deployment.operations 变更、值班与事故响应

- [minor] `src/content/handbook/agents/infra/deployment/operations.md:65` — 原文：“误报处理占值班时间 20% 以上时团队会逐渐麻木”。20% 是无来源的经验阈值，正文也未标注为经验规则；来源列表（k8s-concepts、NIST SP 800-61r3、k8s-operator、k8s-leases）均不支撑该数字。→ 改为“经验上，误报处理占值班时间较高（例如超过 20%）时团队会逐渐麻木”，或补充可核验来源。
- [minor] `src/content/handbook/agents/infra/deployment/operations.md:174-175` — NIST 句与 `disaster-recovery.md:198`、Operator 句与 `deployment.md:80`/`slo.md:213`/`rollout.md:191` 近重复（分别约 95 字、81 字），建议改写。
- 其余未发现需修复问题。实质评价：误报负荷 120×0.25×15=450 分钟/7.5 小时/18.75%、60% 可行动时 48 条/12 小时/30%；runbook 收益 $E[T_m]=T_r+(1-p_r)T_d$ 的 16/25/40 分钟；Lease 15 秒租约、5 秒续约、2 秒重试、2 秒选举延迟下的 17 秒接管、t=30 恢复双写、15 秒×100 次/秒=1,500 次潜在冲突写、5 秒/30 秒租约的 7/32 秒对比全部正确；事故角色（IC/Ops/Comms/Scribe）、先止血后定位、无责复盘行动项可验证、版本小步升级与 Kubernetes 不可原地降级、Lease 不是 fencing token 的辨析都到位；6 条误区具体。

### agt.multi.protocols.message-model 消息模型与结构化格式

- [minor] `src/content/handbook/agents/multi/protocols/message-model.md:54,83-85` — 符号表 :54 定义 $c_{\text{payload}}$，但 :83-85 的自由文本期望成本公式使用 $c_{\text{content}}$，该符号未定义（示例 :140 用 220 token 作为内容成本）；同时 :57 的 $s_{\text{evt}}$ 定义了但未在公式/示例中使用。→ 在符号表补 $c_{\text{content}}$（自由文本内容 token），把 $s_{\text{evt}}$ 用于 :150 的事件封装开销，或删除未用符号。
- [minor] `src/content/handbook/agents/multi/protocols/message-model.md:43,105` — 原文 :43 定义事件流“把一次运行的增量更新拆成带序列号的事件”，:105 说“工程上应让事件携带……单调递增序列号”。核对 docs.ag-ui.com/concepts/events（2026-12-25 抓取）：AG-UI 所有事件的公共属性是 `type`、`timestamp`、`rawEvent`、`metadata`，具体事件带 `threadId`/`runId`/`messageId` 等，并未定义单调序列号；AG-UI 用 threadId/runId，A2A 用 contextId/taskId，跨协议映射本身是 :182 的开放问题。→ 建议把 :43 改为“理想情况下/工程上应携带序列号”，并注明 AG-UI 现有字段；不要把序列号写成 AG-UI 既有能力。
- [minor] `src/content/handbook/agents/multi/protocols/message-model.md:180,202` — A2A 规范标注为“官方规范，2025”，但 `sources.json` 的 `a2a-spec` 记录为 `year: 2026`、note“v1.0.0，2026-03-12”；brief 写 2025。需主代理统一（见 §6 第 7 项）。
- 其余未发现需修复问题。实质评价：信封 $m=\langle id,sid,tid,from,to,ts,role,\mathbf p,meta\rangle$、correlation/causation 树、$M(d)=(b^{d+1}-1)/(b-1)$ 与 40 条/2,880 B/9.0% 算例；自由文本 $E[N]=1/(1-p_f)^k$ 与结构化 $C_s=(c_{\text{env}}+c_{\text{payload}})/(1-q)+q c_{\text{err}}/(1-q)$ 的推导与 511.0/255.7/233.7 token、50.0%/22.0 token 对比；流式事件 56.4 KB→7.8 KB、86.2%、450 ms、90/9 KB/s；schema 版本与扩展字段、优雅降级、6 条误区与 4 道自测都扎实。

### agt.multi.protocols.a2a-mcp A2A 与 MCP：Agent 互操作的分工

- [blocker] `src/content/handbook/agents/multi/protocols/a2a-mcp.md:144` — 原文：“设系统有 $A=8$ 个 Agent，每个 Agent 平均有 $T=12$ 个内部工具……若让每个 Agent 直接为其他 Agent 的每个工具写适配，需要 $A\times T=8\times12=96$ 条工具适配边……每个工具通过 MCP server 暴露一次共 $T=12$ 个 server，合计 $2A+T=28$ 个组件……约 70.8%”。按字面设定（每 Agent 12 个工具）总工具数是 $A\cdot T=96$，不是 12：直接适配应为 $A(A-1)T=8\times7\times12=672$ 条；MCP server 按“每个工具一个”应为 96 个；组合组件应为 $2A+AT=16+96=112$，不是 28。若按“系统共有 $T=12$ 个共享工具、每个 Agent 都可能调用”的共享工具模型，96 条适配与 $2A+T=28$ 个组件才成立。→ 建议二选一：(a) 把设定改为“系统共有 $T=12$ 个共享工具，每个 Agent 都可能调用；每个 Agent 直接为每个工具写适配”，保留 96/28/70.8%；或 (b) 保留“每 Agent 12 个内部工具”，改为直接适配 $A(A-1)T=672$、组合组件 $2A+AT=112$、节省 560 条（83.3%）。同时修正“A2A 把 Agent 对 Agent 的连接从乘积关系降为线性关系”的表述，并同步主题页 `protocols.md:72` 的“A2A + MCP 组件数”描述。
- [minor] `src/content/handbook/agents/multi/protocols/a2a-mcp.md:39,43,53,82` — 符号重载：$T$ 在 :39 是工具集合、:53 是“每 Agent 平均内部工具数”、:82 是“任务描述 $T$”；$D$ 在 :43 是“候选远程 Agent 数量”、:82 是“候选 Agent 目录 $D$”。→ 工具集合用 $\mathcal T$、工具数用 $T$、任务描述用 $\tau$ 或 $Q$；候选数量用 $D$、目录用 $\mathcal D$。
- [minor] `src/content/handbook/agents/multi/protocols/a2a-mcp.md:55,175,197` — A2A 年份 2025 与 `sources.json` 2026/v1.0.0 不一致（同 §6 第 7 项）。
- 其余未发现需修复问题。实质评价：MCP 的 host/client/server 与 tools/resources/prompts 边界、A2A Agent Card 字段与任务生命周期（submitted/working/input-required/auth-required/completed/failed/canceled/rejected，终态不再接受消息——已对照 A2A v1.0 规范页核验）、A2A 委派 + MCP 取工具的组合与信任域划分都准确；两阶段发现 160,000→8,000 token（95.0%）、盈亏点 195；几何分布 $E[N]=r/(1-r)$ 与 61.19/61.25/61.17 s、375 token；6 条误区与 4 道自测扎实（除组件算例外）。

### agt.multi.protocols.bus-blackboard 消息总线与共享黑板

- [blocker] `src/content/handbook/agents/multi/protocols/bus-blackboard.md:73-77,168,235` — 原文 :73“若省略分区键、按轮询分配到 $K$ 个分区，同一会话的 $n$ 条消息全部落在同一分区的概率为 $P_{\text{same}}=(1/K)^{n-1}$”；:168 示例 $K=8,n=4$ 得 $1/512\approx0.20\%$、99.80% 乱序；:235 自测重复。该公式是独立均匀随机分配的结果；按“轮询（round-robin）”分配，连续到达的消息会落到不同分区，若这 4 条消息连续到达（$n\le K$）必在 4 个不同分区，$P_{\text{same}}=0$、乱序概率 100%，不是 0.20%（若与其他会话交错，$P_{\text{same}}$ 取决于交错位置，也不是 $(1/K)^{n-1}$）。→ 二选一：(a) 把“按轮询分配”改为“无键且分区器随机/均匀选择分区”，保留公式与 0.20%；或 (b) 保留“轮询”，把 $P_{\text{same}}$ 改为 0（连续到达且 $n\le K$）、乱序改为 100%，并说明轮询下顺序会被打乱。同步修正 :168、:235 的数值与结论。
- [minor] `src/content/handbook/agents/multi/protocols/bus-blackboard.md:238` — 自测 4 答案“把 16 个字段的冲突期望降到约 0.38”，而正文 :181 写“约 0.36”。复算：$E[\text{conflict}]=4-16(1-(15/16)^4)=4-16(1-0.772476)=0.3596\approx0.36$。→ 改为 0.36。
- [minor] `src/content/handbook/agents/multi/protocols/bus-blackboard.md:37,50,52` — 符号重载：$S$ 在 :37 是黑板状态 $S=(F,V)$、:50 是“订阅者数量”；$F$ 在 :37 是“字段集合”、:52 是“黑板字段数”。→ 黑板状态改用 $\mathcal S$ 或 $B$，字段集合改用 $\mathcal F$；或把订阅者数改为 $S_{\text{sub}}$、字段数改为 $n_F$。
- [nit] `src/content/handbook/agents/multi/protocols/bus-blackboard.md:46,81-84` — $W=1/(\mu-\lambda)$ 是 M/M/1 的系统内逗留时间（含服务时间），不是排队等待时间（排队等待 $W_q=\rho/(\mu-\lambda)$）；文中称“平均等待时间”。→ 改为“系统内平均逗留时间”，或明确 $W$ 为 sojourn time。
- 其余未发现需修复问题。实质评价：pub/sub 与队列带宽 $B_{\text{pubsub}}=\lambda sS$ vs $B_{\text{queue}}=\lambda s$、M/M/1 的 $W$ 与 $L$ 在 $\mu=50/42/40.5$ 下 0.1/0.5/2 s 与 4/20/80 条、缓冲 1,000 条在 5 条/s 净堆积下 200 s/80% 阈值 160 s/余量 40 s/死信 18,000 条；黑板冲突 0.410/0.590/0.690 与 16 字段 0.667/0.36；AgentPrune 30 边/6,000 token→12 边/2,400 token/省 60%/5 轮 18,000 token；两张伪代码、三张表、6 条误区都扎实（除上述两处）。

### agt.multi.protocols.interoperability 投递语义、能力协商与互操作

- [minor] `src/content/handbook/agents/multi/protocols/interoperability.md:214,236` — A2A 年份 2025 与 `sources.json` 2026/v1.0.0 不一致（同 §6 第 7 项）。
- [nit] `src/content/handbook/agents/multi/protocols/interoperability.md:121,243` — keypoint 4 的“结构化消息比自由文本更省 token”在单元 1 已被限定（确定性解析时自由文本 233.7 token 低于结构化 255.7 token）；本单元 :121 只交叉引用单元 1，:243 覆盖检查却写“结论”。建议改为“在解析错误代价高的场景下更省，见消息模型单元”，避免把有条件结论写成普适结论。
- 其余未发现需修复问题。实质评价：至少一次/有效一次的区分与“恰好一次传输不可实现”、去重窗口 $S=\lambda Wb$ 与 $W>T_{\text{retry,max}}+T_{\text{clock skew}}$、指数分布超时 $P(T>T_{\text{out}})=e^{-T_{\text{out}}/\mu_T}$ 与查询替代重发的 $\Delta C$、Webhook 最终成功 $1-(1-p)^{R+1}$ 与期望尝试 $(1-(1-p)^{R+1})/p$、握手摊销 $H/N<p_{\text{fail}}C_{\text{fail}}$、严格校验 $c_{\text{reject}}<p_{\text{bad}}C_{\text{down}}$ 的推导都完整；五个手算示例（e^-0.8=0.4493、5,392/67.4/5,325/98.8%、e^-1.5=0.2231/2,678/2,644；72,000/4.608 MB、1,728,000/110.6 MB、12,096,000/774.1 MB、168 倍；0.9999/1.111/7 s/0.0001；4/200/1/40/5；400/30/370/0.375%）全部复算正确；三张表、伪代码、7 条误区与 4 道自测质量高。

### agt.multi.protocols.ecosystem 协议生态：AG-UI、ACP 与 ANP

- [minor] `src/content/handbook/agents/multi/protocols/ecosystem.md:93` — 原文“设协议栈有 $L$ 层，每层双方兼容的概率为 $p_{\text{compat}}$，则整个栈全部兼容的概率为 $p_{\text{compat}}^{L}$”。该乘法要求各层兼容事件相互独立；若各层共享 SDK/版本漂移（失败相关），实际全栈兼容概率高于 $p^L$。→ 在假设中补“各层兼容事件相互独立”，或改用更保守的相关性说明。
- [minor] `src/content/handbook/agents/multi/protocols/ecosystem.md:15,58,178,205` — A2A 年份 2025 与 `sources.json` 2026/v1.0.0 不一致；:15“两篇 2025 年综述……比较这些协议”把 AG-UI 也算入综述比较范围，而 `agent-interop-survey-2025` 明确只比较 MCP/ACP/A2A/ANP；`agent-protocols-survey-2025` 的摘要与已抓取部分未见 AG-UI（需主代理复核全文）。→ 建议区分“2025 综述比较 MCP/ACP/A2A/ANP；AG-UI 由官方文档定义”，不要把 AG-UI 归给两篇综述；同步 `protocols.md:67` 与 `agents.json` 的 protocols frontier 摘要。
- 其余未发现需修复问题。实质评价：三层协议栈与 AG-UI/ACP/ANP/MCP/A2A 定位准确；加权评分 $S(A)=3.60$、$S(B)=3.35$、差 $w_d+2w_u-w_r=0.25$、第二组权重 3.05/3.20 与条件 $w_r>w_d+2w_u$；分层兼容 $0.9^3=0.729$、$0.8^3=0.512$、$0.9^4=0.6561$；三张表、伪代码、7 条误区与 4 道自测扎实；AG-UI 事件类型与 ACP/ANP 定位已对照官方文档/来源记录核验。

## 3. 主题页发现

### agt.infra.deployment 主题页（`src/content/handbook/agents/infra/deployment.md`）

- 图示：内联 SVG（760×190）XML 解析合法，4 个编号方框与 4 个单元一一对应，连线 1→2→3→4 与虚线反馈 4→1（均无箭头，方向由 desc/caption 表达）；含 `role="img"`、`<title>`、`<desc>`、`aria-labelledby`，`<figcaption>` 纯文本。图文与正文“错误预算约束发布、发布/变更进入事故响应、复盘反馈回 SLO、灾备接受演练验证”一致。nit：`<desc>` 未覆盖 SVG 底部“共同底座：trace、事件日志、审计与版本元组”一行（可补）。
- 导航与结构：含模块问题与学习目标（4 条）、四单元分工表（含“回答的问题/边界与不覆盖”）、技术演进位置（story.agt.infra 的方法分化/前沿探索/开放问题/核心瓶颈）、先修/关联/岗位路线、学习路线 A/B/C、4 条可观察成果、研究前沿 2 组（2025–2026 官方文档/技术报告，标注证据类型与争议）、单元阅读顺序与检查方式。链接全部 4 个单元，另有 `topic:`/`unit:`/`branch:`/`path:`/`story:` 与 5 个 `source:` 链接，全部可解析。不是单元摘要拼接。
- 问题：[minor] :80-81 的 NIST/Operator 句与 `disaster-recovery.md:198`、`operations.md:174-175`、`slo.md:213`、`rollout.md:191` 近重复（详见 §2）；[nit] :89 用“MTTR 分解”，而 `operations.md:49-51` 只定义单次事故的总恢复时间 $T_{\text{total}}$（未定义 MTTR），建议统一术语；[nit] 非空白字符 6,565，超过主题页 3,000–6,000 的目标（内容质量高，可适当精简）；数据 minor：`agents.json` 两个主题的 `status` 仍为 `pending`，页面为 `published`，验收后需同步。

### agt.multi.protocols 主题页（`src/content/handbook/agents/multi/protocols.md`）

- 图示：内联 SVG（720×240）XML 解析合法，上层 AG-UI、中层 A2A/ACP/ANP、下层 MCP，左侧“贯穿各层”列与正文分层一致；含 `role="img"`、`<title>`、`<desc>`、`aria-labelledby`，`<figcaption>` 纯文本。nit：`<desc>` 只列“消息信封、相关标识、投递语义、总线与黑板”，未列左侧列中的“能力协商、版本与治理”（可补）。
- 导航与结构：含模块问题与学习目标（5 条）、五单元分工表（含边界）、技术演进位置（story.agt.multi 的理论基础/技术突破/当前主流/前沿探索）、先修/关联/岗位路线、学习路线 A/B/C、4 条可观察成果、研究前沿 4 组（含争议与开放问题）、单元阅读顺序与检查方式。链接全部 5 个单元，另有 `topic:`/`unit:`/`branch:`/`path:`/`story:` 与 5 个 `source:` 链接，全部可解析。不是单元摘要拼接。
- 问题：[minor] :51 A2A 年份 2025 与 `sources.json` 2026/v1.0.0 不一致；[minor] :67“2025 年综述把 MCP、A2A、AG-UI、ACP、ANP……分类比较”需核实/拆分（`agent-interop-survey-2025` 仅 MCP/ACP/A2A/ANP）；[minor] :67“多 Agent 消息还可能成为提示注入传播通道”未链接 `prompt-infection-2024`（该来源已在 `sources.json` 且被 `agents.json` 的 protocols frontier 绑定）；[nit] :72-73 阅读顺序引用了 `a2a-mcp.md:144` 组件算例与 `bus-blackboard.md:168` 分区算例，需随 §6 的 blocker 修正同步；[nit] 非空白字符 6,734，超过主题页 3,000–6,000 目标。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| agt.infra.deployment.slo | 无 | 无 | 与 rollout 的“错误预算慢变量 vs 金丝雀”边界清楚；与 observability 的 trace/成本边界清楚；minor：C 符号重名 |
| agt.infra.deployment.rollout | 无 | 无 | 与 slo 的指标/门禁分工、与 disaster-recovery 的备份/版本固定分工明确；major：2% 功效表述；minor：Operator 参考句重复 |
| agt.infra.deployment.disaster-recovery | 无 | 无 | 与 rollout 的 schema/版本固定、与 operations 的事故指挥边界明确；major：B≤RPO 单位；minor：T_decide、NIST 句重复 |
| agt.infra.deployment.operations | 无 | 无 | 与 disaster-recovery 的演练/事故响应边界明确；与 scheduling.fencing 的完整推导边界明确；minor：20% 阈值、NIST/Operator 句重复 |
| agt.multi.protocols.message-model | 无 | 无 | 与 a2a-mcp 的 Part/任务生命周期、与 interoperability 的幂等/重试、与 ecosystem 的 AG-UI 分层边界明确；minor：c_content、AG-UI 序列号、A2A 年份 |
| agt.multi.protocols.a2a-mcp | 无 | 无 | 与 harness.protocols 的 MCP/A2A 规范字段、与 bus-blackboard 的总线、与 interoperability 的投递/协商边界明确；blocker：组件算例；minor：T/D 重载、A2A 年份 |
| agt.multi.protocols.bus-blackboard | 无 | 无 | 与 message-model 的信封、与 interoperability 的幂等、与 failure.token-cost 的通信成本、与 frameworks.graph-sop 的共享/交接状态边界明确；blocker：轮询概率；minor：0.38、S/F/W |
| agt.multi.protocols.interoperability | 无 | 无 | 与 message-model 的结构化成本、与 bus-blackboard 的去重/背压、与 harness.protocols.mcp-trust 的 OAuth 边界明确；minor：A2A 年份；nit：token 结论应保留单元 1 的限定 |
| agt.multi.protocols.ecosystem | 无 | 无 | 与 a2a-mcp 的规范字段、与 message-model 的 AG-UI 封装、与 harness.protocols 的细节边界明确；minor：独立假设、AG-UI 综述归属、A2A 年份 |

补充核对结果：9 个单元均实质具备九类认知要素（问题动机、定义/假设/符号、推导/机制、手算示例、对比权衡、边界反例、前沿、自测、来源），每单元 3–7 条误区、3–4 道带答案要点的自测、至少 1 个 2024+ 来源；所有 `source:`/`unit:`/`topic:`/`branch:`/`path:`/`story:` 链接均可解析；`agents.json` 中两个主题及 9 个单元的全部 keypoints 均被正文实质覆盖；除 A2A 规范年份外，证据类型标注（官方规范/官方文档/官方报告/预印本/预印本综述/综述）与 `sources.json` 的 `year`/`venue`/`note` 一致，未发现把同行评议写成预印本或相反；2024+ 来源（2025 综述、AgentPrune 2024、2025 NIST、2026 官方文档）确实支撑前沿讨论，而非只挂链接。边界：两主题的单元间分工在知识树、正文“覆盖检查与边界”和首段先修中均写明，无长段复制；仅发现少量近重复的前沿/参考句（NIST 95 字、Operator 81 字）。

## 5. 门禁输出

```text
$ node scripts/check-agents-topic.mjs agt.infra.deployment
count: 0
files: 5 (topic + 4 units), all problems: []
stats: topic chars 6,565, cjk 2,786, formulas 0, tables 6, codeBlocks 0,
       sourceLinks 5, internalLinks 32;
       units chars 11,319–11,841, cjk 6,019–6,478, formulas 40–83,
       tables 12–21, codeBlocks 1 each, sourceLinks 4–11, internalLinks 15–20

$ node scripts/check-agents-topic.mjs agt.multi.protocols
count: 0
files: 6 (topic + 5 units), all problems: []
stats: topic chars 6,734, cjk 2,924, formulas 1, tables 7, codeBlocks 0,
       sourceLinks 5, internalLinks 23;
       units chars 11,354–13,039, cjk 5,968–7,243, formulas 73–140,
       tables 24–32, codeBlocks 1–2 each, sourceLinks 7–16, internalLinks 12–17
```

两个主题门禁均为 `count: 0`，无未解析链接、无 H1/标题公式/占位语/figcaption Markdown/表格裸竖线/证据类型缺失问题。`node scripts/theory-report.mjs --domain agents` 的 `issues: 0`。门禁不检查数值复算、来源语义、符号一致性与 frontmatter/数据状态，上述问题来自人工复核与联网抽查。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/agents/multi/protocols/a2a-mcp.md:144` — 组件数算例按字面设定不成立：每 Agent 12 个工具时总工具 96、直接适配 $A(A-1)T=672$、MCP server 96、组合组件 $2A+AT=112$；原 96/28/70.8% 只在“系统共有 12 个共享工具”的设定下成立 — 改写设定或改算数字，并同步 `protocols.md:72`。
2. [blocker] `src/content/handbook/agents/multi/protocols/bus-blackboard.md:73-77,168,235` — 把独立随机分配的 $P_{\text{same}}=(1/K)^{n-1}$ 写成“按轮询分配”；连续到达时轮询下 n=4,K=8 的 $P_{\text{same}}=0$、乱序 100%，不是 0.20% — 改“轮询”为“随机/均匀分配”并保留公式，或保留轮询并把数值改为 0%/100%。
3. [major] `src/content/handbook/agents/infra/deployment/disaster-recovery.md:33-40,207` — B 为小时、RPO 为分钟，公式写 $B\le\mathrm{RPO}$ 量纲不一致 — 改为 $60B\le\mathrm{RPO}$（或统一 $B$ 为分钟），同步自测 1。
4. [major] `src/content/handbook/agents/infra/deployment/rollout.md:68` — 250 样本对 0.5%→2% 的功效约 32.6%，80% 功效需每组约 860 样本；250 样本可检出的 $p_1$ 约 4.4%–4.5%，不是 2% — 修正阈值或明确功效口径。
5. [minor] `src/content/handbook/agents/infra/deployment/disaster-recovery.md:45,122,138` — RTO 公式含 $T_{\text{decide}}$ 而算例未计入 — 明确 $T_{\text{decide}}=0$ 或补上决策时间并重算。
6. [minor] `src/content/handbook/agents/multi/protocols/bus-blackboard.md:238` — 自测 4 的 0.38 应为 0.36（与正文 :181 一致） — 修正。
7. [minor] A2A 规范年份/版本系统性不一致：`protocols.md:51`、`message-model.md:180,202`、`a2a-mcp.md:55,175,197`、`interoperability.md:214,236`、`ecosystem.md:58,178,205` 写 2025，`sources.json` 的 `a2a-spec` 为 `year: 2026`、note“v1.0.0，2026-03-12”；brief 写 2025 — 主代理统一：若引用 v1.0.0 快照改为 2026/“2025–2026（v1.0.0，2026-03-12）”，若坚持 2025 版则更新 `sources.json` 与 URL 指向对应版本；同步 `agents.json` protocols frontier 的 year。
8. [minor] `src/content/handbook/agents/multi/protocols/message-model.md:43,105`（并及 `ecosystem.md:70`） — AG-UI 所有事件的公共属性是 type/timestamp/rawEvent/metadata，具体事件带 threadId/runId/messageId 等（docs.ag-ui.com/concepts/events），不含单调序列号；正文应把序列号明确为工程建议，并注明 AG-UI threadId/runId 与 A2A contextId/taskId 的跨协议映射是开放问题 — 改写定义/建议措辞。
9. [minor] `src/content/handbook/agents/multi/protocols/ecosystem.md:15` 与 `protocols.md:67`（并及 `agents.json` protocols frontier 摘要） — “2025 综述比较 MCP、A2A、AG-UI、ACP、ANP”把 AG-UI 归给两篇综述；`agent-interop-survey-2025` 仅 MCP/ACP/A2A/ANP，`agent-protocols-survey-2025` 已抓取部分未见 AG-UI — 区分“综述比较 MCP/ACP/A2A/ANP；AG-UI 由官方文档定义”，或复核全文后补充引用。
10. [minor] `src/content/handbook/agents/multi/protocols/message-model.md:54,57,83-85,150` — $c_{\text{content}}$ 未定义、$s_{\text{evt}}$ 未使用 — 补定义并把 $s_{\text{evt}}$ 用于事件封装开销，或删除未用符号。
11. [minor] 符号重载：`a2a-mcp.md:39,43,53,82`（$T$ 工具集合/工具数/任务描述，$D$ 数量/目录）；`bus-blackboard.md:37,50,52`（$S$ 黑板状态/订阅者数，$F$ 字段集合/字段数）；`slo.md:39,55`（$C$ 完成时间/预算消耗比例） — 分别改名或加下标。
12. [minor] `src/content/handbook/agents/multi/protocols/ecosystem.md:93` — $p_{\text{compat}}^{L}$ 依赖各层独立假设未写明 — 补假设或说明相关性。
13. [minor] `src/content/handbook/agents/infra/deployment/operations.md:65` — “误报处理占值班时间 20% 以上时团队会逐渐麻木”是无来源的具体阈值 — 标注为经验规则或补来源。
14. [minor] `src/content/handbook/agents/multi/protocols.md:67` — “多 Agent 消息还可能成为提示注入传播通道”未链接 `prompt-infection-2024`（该来源已在 `sources.json` 且被 `agents.json` protocols frontier 绑定） — 补 `[Prompt Infection](source:prompt-infection-2024)`。
15. [minor] 跨单元近重复前沿/参考句：`deployment.md:80-81`、`slo.md:213`、`rollout.md:191`、`disaster-recovery.md:198`、`operations.md:174-175` — NIST 句约 95 字、Operator 句约 81 字相同 — 按各单元侧重改写，减少模板化重复。
16. [nit] 主题页/单元篇幅与术语：`deployment.md:89` 的“MTTR 分解”与 `operations.md:49-51` 的 $T_{\text{total}}$ 统一；两主题页非空白字符 6,565/6,734 略超 3,000–6,000 目标；两个主题页 SVG 的 `<desc>` 可补全底部“共同底座”/左侧“能力协商、版本与治理”；`disaster-recovery.md:122,146` 的二进制 TB/GB 建议标为 TiB/GiB；`agents.json` 两个主题 `status: pending` 与页面 `published` 待验收后同步。

## 7. 亮点与总体判断

可保留的优质解释/算例：

- `slo`：good event/valid task 口径与归因四分类、燃烧率 $r=e/B$ 与 $C(t)=rt/W$、多窗口阈值 $k=C_{\text{target}}W/t$、静态阈值慢烧 25 天/尖峰 0.231% 两个反例、P95 不能按实例平均的反例、发布门禁与误归因 1.25 倍消耗，推导完整、算例可复算；误区与自测质量高。
- `rollout`：固定样本量下“检测前期望失败数 $np$ 与流量无关”的推导很有教学价值；4,673 样本、9.35/1.87/0.37 小时、27,750 暴露、555 vs 1,000、99.4%/71.4% 全部正确；expand-contract、事件 upcaster、模型/提示/工具 schema 版本元组与回滚演练讲得透（除 2% 功效表述）。
- `disaster-recovery`：RTO 六阶段分解、PITR 共同安全点、备份存储/重放负载/降级积压排空公式完整；43.69/4.27/13.33/73.29 分钟、2.44/4.89 TB、240,000/24 小时全部正确；NIST 800-61r3 的组织定位与演练清单可执行（除 B≤RPO 单位与 T_decide）。
- `operations`：误报负荷 7.5 小时/18.75%、runbook 收益 16/25/40 分钟、Lease 17 秒接管/1,500 次冲突写/5 秒与 30 秒租约对比、事故角色与无责复盘闭环、Lease≠fencing token 的辨析扎实；6 条误区具体。
- `message-model`：信封与因果树 $M(d)$、相关标识 2,880 B/9.0%、自由文本与结构化期望成本 511.0/255.7/233.7 token、流式 56.4 KB→7.8 KB/86.2%/450 ms 全部正确；Part 类型、schema 版本与优雅降级、AG-UI 与信封分工清楚。
- `a2a-mcp`：MCP/A2A 原语边界、Agent Card 字段、任务生命周期（已对照 A2A v1.0 规范核验）、两阶段发现 160,000→8,000（95%）、几何分布补充输入时延 61.19 s/375 token、组合架构与信任域划分都准确（除组件算例设定）。
- `bus-blackboard`：pub/sub vs 队列带宽、M/M/1 等待/队列、缓冲填满/死信、黑板冲突概率 0.410/0.590/0.690、AgentPrune 通信冗余与剪枝边界、共享状态/交接状态区分都扎实（除轮询概率与 0.38）。
- `interoperability`：至少一次+幂等、去重窗口、超时查询替代重发、Webhook 重试与退避、握手摊销、严格校验六个推导/算例全部正确；跨组织身份/授权/信任缺口讲得清楚。
- `ecosystem`：三层协议栈、AG-UI/ACP/ANP 定位、加权选型 $S(A)=3.60$/$S(B)=3.35$ 与 $w_r>w_d+2w_u$、分层兼容 0.729/0.512/0.6561、版本核对清单完整。
- 两个主题页：SVG 结构合法、图文一致、链接全部单元与相邻主题/路径/主线，学习路线/成果/前沿/边界完整，承担了综合与导航职责，不是单元摘要拼接。

来源与证据：所有 `source:` 链接均可解析；`argo-rollouts`/`k8s-operator`/`k8s-leases`/`otel-docs`/`postgres-isolation`/`temporal-docs`/`restate-docs`/`k8s-concepts`（2025–2026 官方文档）、`nist-sp-800-61r3`（2025 官方报告）、`mcp-spec`（2025-11-25）、`agui-docs`/`acp-docs`/`anp-docs`（2025 官方文档/仓库/站点）、`agentprune-2024`（2024 预印本，arXiv 元数据已核）、`agent-protocols-survey-2025`/`agent-interop-survey-2025`/`multiagent-collab-survey-2025`（2025 预印本综述，arXiv 标题/日期已核）与 `sources.json` 的标注一致；唯一系统性不一致是 `a2a-spec` 的 2025 vs 2026/v1.0.0。2024+ 来源确实支撑前沿讨论；未发现把厂商性能数字或预印本最佳结果写成普适规律；所有手算示例均标注为教学示意值。

总体判断：**两个主题建议“Pass with fixes”**。内容深度、结构完整性与教学价值均高，门禁全部 `count: 0`、`theory-report` issues 0；但验收前必须修复 2 个 blocker（`a2a-mcp` 组件算例设定、`bus-blackboard` 轮询概率）与 2 个 major（`disaster-recovery` 的 B≤RPO 单位、`rollout` 的 250 样本 2% 功效），并统一 A2A 规范年份/版本（影响 4 个单元 + 主题页 + 数据 frontier）。残余风险主要在：A2A 年份/版本与 `sources.json`/brief 的不一致若只改正文不改数据，仍会留下证据元数据矛盾；AG-UI 综述归属与序列号表述需按官方文档/综述全文再核实；`agents.json` 两个主题 `status` 仍为 `pending`，验收后需同步。修复上述项目后重新运行两个主题的 `check-agents-topic`，并复核 `a2a-mcp`、`bus-blackboard`、`disaster-recovery`、`rollout` 的相关算例即可验收；其余 minor/nit 可在同一轮或后续修订中处理，不影响主体验收。

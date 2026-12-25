# 多租户弹性扩缩容与平台安全（agt.infra.scaling / agt.infra.security）独立复核报告

- 复核日期：2026-12-25
- 复核范围：`agt.infra.scaling` 与 `agt.infra.security` 两个主题页及全部 9 个单元页（scaling 4 + security 5），共 11 个文件
- 复核方法：完整通读 + 自动门禁（`node scripts/check-agents-topic.mjs`）+ 数值复算（node/python3）+ 来源元数据核对（`sources.json`；本环境 WebSearch/WebFetch 不可用，未另行联网抽查）
- 统计：单元页 9 个；非空白字符约 139,780（单元页）/ 156,566（含主题页）；汉字约 74,230（单元页）/ 81,373（含主题页）

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| agt.infra.scaling | 主题页 | Pass with fixes | SVG `<desc>` 把第 4 单元写成“底部”（实际在最右，minor）；主题页推荐 1→2→3→4，但单元 2 把单元 4 列为先修（minor）；篇幅 7,180 非空白字符略超目标（nit） |
| agt.infra.scaling | agt.infra.scaling.tenancy | Fail | 示例一 $\lambda_A=0.1$ 与“平均占用 20 槽位、$\mu=0.02$”矛盾（blocker）；$c=100$ 共享池套用单服务台 M/M/1 公式，与 Erlang-C 差约 5 个数量级并与 capacity 单元矛盾（blocker）；成本公式缺月秒数、共享成本分摊分母口径不清（major） |
| agt.infra.scaling | agt.infra.scaling.autoscaling | Pass with fixes | $F$ 定义“包含执行中与排队中”与 $N_{\text{des}}=\lceil(Q+F)/k\rceil$ 及 $Q=6,F=10\to8$ 的例子矛盾（major）；$v$ 单位与预热池补充假设、伪代码输入、先修顺序（minor） |
| agt.infra.scaling | agt.infra.scaling.session-affinity | Pass with fixes | “等权时 12.5%”与 3 个等权 worker 的 33.3% 不符（minor）；MB/s 与 MiB 分子混用（minor）；伪代码 `ring.lookup` 未排除不健康 owner（minor） |
| agt.infra.scaling | agt.infra.scaling.capacity | Pass with fixes | 伪代码 `P95(Wq_est)` 对均值估计未定义（minor）；Erlang-C“下界”需限定 $C_v\ge1$（nit）；算例全部复算正确 |
| agt.infra.security | 主题页 | Pass with fixes | `mcp-faults-2026` 写成“预印本”（sources.json 为 NeurIPS 2026 同行评议，major）；两篇同行评议期刊综述只写“综述，2025”（major）；`branch:ev.safe` 链接文字与现标题不符（nit）；篇幅 9,234 超目标（nit） |
| agt.infra.security | agt.infra.security.supply-chain | Pass with fixes | 重建周期 $T$ 的定义与 $T/2$ 推导前提混用（minor）；算例全部复算正确 |
| agt.infra.security | agt.infra.security.secrets | Pass with fixes | 伪代码续期 `while` 循环无休眠/退出（minor）；`scope=min(S_u,S_t)` 应为交集（minor）；先修含 network（单元 3）与主题页顺序矛盾（minor） |
| agt.infra.security | agt.infra.security.network | Pass with fixes | MCP 安全综述写成“综述，2025”，应为“同行评议期刊综述（ACM TOSEM 2026）”（major）；算例全部复算正确 |
| agt.infra.security | agt.infra.security.runtime-threat | Pass with fixes | `mcp-faults-2026` 误标预印本（major）；两篇同行评议期刊综述误标“综述，2025”（major）；符号表漏 $p_{\text{exec}}$（minor） |
| agt.infra.security | agt.infra.security.tool-supply | Pass with fixes | `mcp-faults-2026` 误标预印本（major）；两篇同行评议期刊综述误标“综述，2025”（major）；算例全部复算正确 |

> 说明：`mcp-faults-2026` 与两篇综述的证据类型问题跨 4 个文件（security 主题页 + runtime-threat/network/tool-supply），在 §2 按单元分别列出，在 §6 合并为 2 项系统性 major 修复项。`agt.infra.scaling` 主题整体建议 **Fail**（tenancy 2 个 blocker + 2 个 major；其余 3 个单元与主题页可 Pass with fixes）；`agt.infra.security` 主题整体建议 **Pass with fixes**（无 blocker，2 项系统性 major 集中在证据标签，跨 4 个文件）。

## 2. 逐单元发现

### agt.infra.scaling.tenancy 多租户模型：租户、项目与命名空间

- [blocker] `src/content/handbook/agents/infra/scaling/tenancy.md:157-183,260` — 原文 :157-159“租户 A 平均占用 20 个槽位，其他租户平均占用 50 个槽位，则共享池平均利用率 $\rho_{\text{avg}}=(20+50)/100=0.70$”；:175-181“取 $\mu=0.02$ 任务/s，则 $1/\mu=50$ s；共享池与专属池的平均等待差为 $(2.333-1.0)\times50=66.7$ s。若租户 A 的到达率为 $\lambda_A=0.1$ 任务/s……$v^*=\frac{1{,}800}{1.728\times10^7}\approx1.04\times10^{-4}$ USD/s”；:260 自测要点重复。复算：平均占用 20 槽位、平均服务时长 $1/\mu=50$ s，由利特尔法则 $\lambda_A=20/50=0.4$ 任务/s；若 $\lambda_A=0.1$，A 平均只占 5 个槽位，总占用 55、$\rho=0.55$，不是 0.70。保持 $\lambda_A=0.4$ 时，月等待减少 $0.4\times66.7\times2{,}592{,}000\approx6.915\times10^7$ 任务·s/月，$v^*=1{,}800/(6.915\times10^7)\approx2.60\times10^{-5}$ USD/(任务·s)≈0.00156 USD/(任务·min)；:260 同步修正。→ 统一参数口径：要么把 A 的平均占用改为 5 槽位并重算全部利用率/等待/溢价，要么保留 20 槽位并把 $\lambda_A$ 改为 0.4 任务/s、重算 $v^*$。
- [blocker] `src/content/handbook/agents/infra/scaling/tenancy.md:63,83-95,161-173` — 原文 :63“共享池排队用单队列 M/M/1 公式作近似”，:85“$W_q=\rho/(\mu(1-\rho)),\rho=\lambda/(c\mu)$”，:95“$5.667/2.333=2.43$”，:161-173 给出 $W_q(0.70)=2.333/\mu$、$W_q(0.85)=5.667/\mu$、专属池 $W_q(0.50)=1.0/\mu$（取 $\mu=0.02$ 即 116.7 s、283.3 s、50 s）。核验：$W_q=\rho/(\mu(1-\rho))$ 是单服务台（服务率 $\mu$）的 M/M/1 等待，不是 $c=100$ 槽位共享队列的 M/M/c；按 `capacity.md:47-53` 的 Erlang-C（与 capacity 单元 :191-198 一致），$c=100,a=70,S=50$ s 时 $C(100,70)\approx4.59\times10^{-4}$、$W_q\approx0.000765$ s；$a=85$ 时 $C\approx0.0749$、$W_q\approx0.2495$ s；专属池 $c=40,a=20$ 时 $C\approx5.56\times10^{-5}$、$W_q\approx0.000139$ s。正文绝对等待高估约 5 个数量级，突发/平均比 2.43 倍也与精确 326 倍不符（专属池相对平均为 5.5 倍，不是 2.33 倍）；与 `capacity.md:191-198` 的 Erlang-C 算例直接矛盾。→ 改用 Erlang-C/M/M/c（或明确把模型定义为租户级单队列、服务率取有效值并说明其不是 M/M/c 上界）；重算 :161-183 与 :260，不要把该近似值用于盈亏平衡。若想保留“20 s→180 s”的叙事，需要调整 $\rho$ 或服务方差（M/G/1）并给出假设。
- [major] `src/content/handbook/agents/infra/scaling/tenancy.md:97-106,60` — 原文 :99-105“$C_{\text{shared}}=c_a p_s+\lambda_T v W_q^{\text{shared}}$……$c_d p_d-c_a p_s<\lambda_T v(W_q^{\text{shared}}-W_q^{\text{dedicated}})$”，:60 符号表“$v$ 每秒等待的折算成本 USD/s”。量纲：$c_a p_s$ 为 USD/月，$\lambda_T v W_q$ 在 $v$ 为 USD/(任务·s) 时为 USD/s，二者不能直接相加；应补月秒数 $T_{\text{month}}=2{,}592{,}000$ s：$C_{\text{shared}}=c_a p_s+T_{\text{month}}\lambda_T v W_q^{\text{shared}}$，盈亏平衡为 $c_d p_d-c_a p_s<T_{\text{month}}\lambda_T v(W_q^{\text{shared}}-W_q^{\text{dedicated}})$，$v$ 单位应为 USD/(任务·s)。示例 :175-181 实际乘了 2,592,000，所以最终 $v^*$ 在修正 $\lambda_A$ 后可用，但公式/符号表需同步。
- [major] `src/content/handbook/agents/infra/scaling/tenancy.md:193` — 原文：“若另有一个共享控制面成本 9,000 USD/月，按 GPU·h 分摊：该租户每月用量 120×30=3,600 GPU·h，分摊率 9,000/3,600=2.5 USD/GPU·h……合计 9,000 USD”。若 9,000 是平台总共享成本，分摊分母应是平台总 GPU·h 而不是单个租户的 3,600；按 :77 的 $\sum_T\alpha_{T,s}=1$，单租户分母等于把 100% 共享成本分给该租户。→ 明确 9,000 是“该租户已分摊到的共享成本”（并给出平台总量/占比，例如平台总用量 36,000 GPU·h、该租户占 10%），或改为用平台总 GPU·h 作分母并重算三项目分摊。
- [minor] `src/content/handbook/agents/infra/scaling/tenancy.md:33-44` — $O_T=\sum q_P/q_T$ 与 $q_P^{\text{eff}}$ 对向量做除法/加法未定义；应写成分量式 $O_{T,d}=\sum_P q_{P,d}/q_{T,d}$、$q_{P,d}^{\text{eff}}=\max(0,\min(q_{P,d},q_{T,d}-\sum_{P'\ne P}u_{P',d}))$，并说明各维度分别检查。
- 其余未发现需修复问题。亮点：三级边界与配额继承、共享/专属/混合池与数据面方案两张表、前缀碰撞与无过滤查询的 500 倍/99.8%/(0.002)^100 算例、break-glass 与控制器身份治理、准入伪代码都扎实；示例三复算正确，示例二除共享成本分摊口径外算术正确；7 条误区具体。

### agt.infra.scaling.autoscaling 弹性扩缩容与冷启动控制

- [major] `src/content/handbook/agents/infra/scaling/autoscaling.md:31,46,170,259` — 原文 :31“队列中等待的任务数为 $Q$，已准入但未完成的任务数为 $F$（包含执行中与排队中），……$N_{\text{des}}=\lceil(Q+F)/k\rceil$”；:170“若队列 $Q=6$、$F=10$，则 $N_{\text{des}}=\lceil 16/2\rceil=8$”；:259 自测重复 8。若 $F$ 已包含排队任务，则 $Q+F$ 重复计数，总待处理为 10、$N_{\text{des}}=5$，不是 8。→ 把 $F$ 定义为“已准入且已开始执行、尚未完成的任务数（不含排队）”，保留 $Q+F$ 公式与 $8$ 的例子；或保留 $F$ 定义、把公式改为 $\lceil F/k\rceil$ 并重算示例与自测。
- [minor] `src/content/handbook/agents/infra/scaling/autoscaling.md:40,50-51,104-116,174-188` — $v$ 标为“延迟折算价值 USD/s”，但 $C(W)=Wc+b\max(0,K-W)L_c v$ 只有在 $v$ 为 USD/(任务·s) 时量纲一致；$v^*=c/(bL_c)$ 的量纲为 USD/(槽位·s)（按每槽位一任务即 USD/(任务·s)）。→ 符号表与正文改为 USD/(任务·s) 或“每任务每秒等待的折算成本”。同一模型还假设每次突发都有 $W$ 个空闲预热槽位；突发消耗后补充预热槽位的时间/成本未计入，建议补一句“假设两次突发之间可无延迟补回预热池，或补充成本已计入 $c$”。
- [minor] `src/content/handbook/agents/infra/scaling/autoscaling.md:133-139,145` — 伪代码输入未列 :139 使用的 `SLO`/`SLO_low`；:145 的 `low_load_duration(Q, F, L95)` 用原始值，而 :136-138 用窗口平均 `Q_avg,F_avg` 与窗口最大 `L95_max`。→ 输入补 `SLO`/`SLO_low`，:145 改用平滑后的量，或说明 `low_load_duration` 内部自行聚合。
- [minor] `src/content/handbook/agents/infra/scaling/autoscaling.md:27` — 先修列表包含 [容量规划、排队与成本权衡](unit:agt.infra.scaling.capacity)（单元 4），而主题页 `scaling.md:30` 推荐 1→2→3→4 阅读；单元 2 只在 CPU 算例用到利特尔法则 $L=\lambda S$，可改为“后续/相关”引用或调整阅读顺序。→ 把容量单元从“先修”移到“后续/参考”，或主题页改为先 4 后 2。
- 其余未发现需修复问题。亮点：CPU 失灵 $u=\lambda c_{\text{cpu}}/N=3.33\%$、积压阈值 $Q_{\text{trigger}}\le30-1\times20=10$、预热池 $W=0/10/20$ 成本 1.60/1.30/1.00 USD/h 与 $v^*=0.03125$（$L_c=1$ 时 0.25）、快照带宽 4.096/0.4/0.819 s、排空成本 0.40 USD 与 $e^{-2.5}=8.2\%$/$e^{-5}=0.67\%$、控制循环伪代码都扎实；6 条误区具体。数据 `sources` 与正文一致。

### agt.infra.scaling.session-affinity 会话亲和与有状态调度

- [minor] `src/content/handbook/agents/infra/scaling/session-affinity.md:147` — 原文：“权重 0.5 的 worker 故障时，需要迁移 5,000 个会话，而不是等权时的 12.5%”。12.5% 是前文 8 个等权 worker 的 $1/8$；若 3 个等权 worker，故障迁移应为 $1/3=33.3\%$。→ 改为“相比前面 8 个等权 worker 的 12.5%；若 3 个等权 worker 则为 33.3%”。
- [minor] `src/content/handbook/agents/infra/scaling/session-affinity.md:151-153,159-163` — 原文 :151-153“迁移一个 2 GiB 的会话工作区，带宽 100 MB/s，传输时间 $T_{\text{mig}}=(2\times1024)/100=20.48$ s”；:159-163“每个工作区 8 GiB（8,192 MiB），共享恢复带宽 200 MB/s……$T_{\text{one}}=8{,}192/200=40.96$ s”“$0.8$ GiB $=819.2$ MiB，时间 $819.2/200=4.096$ s”。分子用 MiB、分母写 MB/s；若 100/200 MB/s 是十进制，则 2 GiB/100 MB/s=21.47 s、8 GiB/200 MB/s=42.95 s、0.8 GiB/200 MB/s=4.29 s，后续 1.14%/5.7%/34.13 min/4.27 min/25.6 s 也需按比例重算。→ 最简单是把带宽统一写成 MiB/s（保留现有数字）；否则按十进制 MB/s 重算全部下游数字。
- [minor] `src/content/handbook/agents/infra/scaling/session-affinity.md:113-117` — 伪代码第 4 行 `new_owner ← ring.lookup(session_id)` 可能返回刚被判定不健康或 draining 的 owner；若 owner 不健康，`ring.lookup` 仍可能命中它。→ 使用排除不健康/draining 节点的 `ring.lookup_healthy(session_id)`，或在命中后重试下一个节点。
- 其余未发现需修复问题。亮点：一致性哈希迁移 $1/N$、$1/(N+1)$、加权 5,000/3,000/2,000、热点重平衡 160/100/80/60→120/100/80/100、状态分层 $L_0$–$L_3$、恢复时间分解、缓存命中 90%→20% 的 700 次/1,400 s、7 条误区都扎实；示例一/四复算正确。数据 `sources` 与正文一致。

### agt.infra.scaling.capacity 容量规划、排队与成本权衡

- [minor] `src/content/handbook/agents/infra/scaling/capacity.md:167` — 伪代码“若 $P95(W_q^{\text{est}})\le SLO$”：$W_q^{\text{est}}$ 是 Erlang-C×Allen-Cunneen 得到的均值估计，没有分布，取其 P95 未定义；:168 已计划用 trace 仿真复核。→ 改为“若 $W_q^{\text{est}}\le SLO$ 且满足突发余量”，或“若仿真得到的 $P95(W_q)\le SLO$”。
- [nit] `src/content/handbook/agents/infra/scaling/capacity.md:120` — “Erlang-C 更适合做‘下界/基准估算’”只在 $C_v\ge1$ 的重尾服务下成立；$C_v<1$ 时 M/M/c 会高估等待。→ 加限定“对 $C_v\ge1$ 的 Agent 任务”。
- 其余未发现需修复问题。亮点：利特尔法则证明、M/M/1 推导、Erlang-C 值 $C(21,20)=0.7606/W_q=7.61$ s、$C(22,20)=0.5679/2.84$ s、$C(23,20)=0.4157/1.39$ s、重尾 95/5 均值 19.5、$\mathbb{E}[S^2]=2{,}095$、$C_v^2=4.51$、修正因子 2.755、$c=20/22/25$ 修正等待 34.03/3.764/0.601→93.8/10.37/1.65 s、spot $r^*=0.35/0.05$、月度 1,606/1,825/6,424/16,060 USD 全部复算正确；两张表、伪代码、7 条误区扎实。数据 `sources` 与正文一致。

### agt.infra.security.supply-chain 依赖固定、镜像与 SBOM

- [minor] `src/content/handbook/agents/infra/security/supply-chain.md:114,172` — 原文 :114“设某类漏洞以平均间隔 $\lambda$ 出现，每次出现后到平台完成重建并上线的时间为 $T$，若漏洞到达在时间上均匀分布，则平均暴露时间为 $T/2$”；:172 例三又写“漏洞公开后平台完成重建并上线的时间为 $T$……采用每月重建（$T=30$ 天）”。若 $T$ 是“出现后到重建”的响应延迟，平均暴露应为 $T$；只有 $T$ 是重建周期（漏洞在周期内均匀到达，等到下一次重建）时平均暴露才是 $T/2$。→ 把 :114 改为“设平台每 $T$ 天重建一次，漏洞在重建周期内均匀到达，则平均暴露为 $T/2$”，并删去未使用的 $\lambda$ 或用它算年暴露总量。
- [nit] `src/content/handbook/agents/infra/security/supply-chain.md:229` — AI Code Sandboxes 测量的是沙箱引擎的 CVE 历史与补丁节奏；用它支持“镜像/工具链重建节奏”是类比而非直接证据。→ 加“类比地”或改为“提示同样需要度量补丁节奏”。
- 其余未发现需修复问题。亮点：digest 内容树、锁文件哈希、SBOM 图反向可达、SLSA/Sigstore 谓词、Merkle 证明 $30\times32=960$ B、层共享 44,500→940 MB（97.9%）、SBOM 100,000 条/40 MB/89 GB 扫描 445 s、重建暴露 3,000→700 镜像-天（76.7%）全部复算正确；6 条误区、5 道自测扎实。证据类型与 `sources.json` 一致；数据 `sources` 与正文一致。

### agt.infra.security.secrets 密钥管理与运行时注入

- [minor] `src/content/handbook/agents/infra/security/secrets.md:172-174` — 伪代码“9 while now < expiry - renew_margin: 10 renew or rotate(handle)”：若 `renew` 延长 `expiry`，条件将一直为真，且循环无 sleep/break，会忙等。→ 改为 `while task_running: if now >= expiry - renew_margin: renew or rotate(handle); sleep(renew_interval)`，或明确 `renew` 不更新循环条件。
- [minor] `src/content/handbook/agents/infra/security/secrets.md:167` — 伪代码 `scope=min(S_u,S_t)`：前文 :136 已定义 $S_{\text{new}}\subseteq S_u\cap S_t$，这里应写集合交集 `S_u ∩ S_t`，不是 `min`。
- [minor] `src/content/handbook/agents/infra/security/secrets.md:27` — 先修列表包含 [网络隔离与出网控制](unit:agt.infra.security.network)（单元 3），而主题页 `security.md:80` 推荐 1→2→3→4→5 阅读；单元 2 可把 network 改为“相关/后续”引用，或主题页改为先 3 后 2。→ 统一先修与阅读顺序。
- [nit] `src/content/handbook/agents/infra/security/secrets.md:119-123` — $D=\lceil N/b\rceil(s+w)$ 假设每批的 $s$ 与 $w$ 串行；若 $s$ 是批次起点间隔且允许预热重叠，最短时间为 $(B-1)s+w$（$B=\lceil N/b\rceil$），示例 24/4、15 s、20 s 下为 95 s（若每批串行预热则为 $Bw=120$ s），而非 210 s。→ 注明 $s$ 是“每批健康检查等待”还是“批次起点间隔”。
- 其余未发现需修复问题。亮点：暴露窗口积分 $\mathbb{E}[\min(T,D)]=d(1-e^{-T/d})$、静态 6.99998 天/动态 0.041545 天/168.5 倍/2160 倍、续期 36 次/天/108,000 次/天/1.25 次/s/0.347 次/s/1.6 次/s、泊松阈值 46（$P(X\ge42)=1.19\times10^{-5}$、$P(X\ge45)=1.06\times10^{-6}$、$P(X\ge46)=4.54\times10^{-7}$）、Chernoff $\exp(-1129)$、轮换 $6\times35=210$ s 全部复算正确；两张表、5 道自测、6 条误区扎实。证据类型与 `sources.json` 一致；数据 `sources` 缺正文引用的 `mcp-spec`/`rfc9728`（数据 minor，见 §4）。

### agt.infra.security.network 网络隔离与出网控制

- [major] `src/content/handbook/agents/infra/security/network.md:224,253` — 原文 :224“MCP 安全综述（[MCP Security Survey](source:mcp-security-survey-2025)，综述，2025）”，:253“MCP Security Survey：综述（2025）”。核验 `sources.json`：`type: survey`、`venue: ACM TOSEM 2026`、`note: 同行评议期刊综述（ACM TOSEM 2026）`；应标注为“同行评议期刊综述（ACM TOSEM 2026）”，而不是只写“综述，2025”。
- [nit] `src/content/handbook/agents/infra/security/network.md:118` — 伪代码只在“src 与 dst 在同一命名空间”时检查 NetworkPolicy；跨命名空间流量依赖 :119 的内部服务 mTLS 或 :120 的外部代理，未显式说明跨命名空间同样受默认拒绝/`namespaceSelector` 约束。→ 在 :118 前加“跨命名空间先按默认拒绝检查 ingress/egress 与 namespaceSelector”。
- 其余未发现需修复问题。亮点：可达图 $200\times199=39{,}800$、$800/39{,}800=2.01\%$、出网 1.1 GB/天、日志 10 MB/天/300 MB、DNS $253\times5=1265$ bit=158.1 B、1,000/50,000 查询 154 KiB/7.9 MB、元数据窗口 $2(1-e^{-3})=1.9004$ h 全部复算正确；NetworkPolicy 语义、元数据四层防护、mTLS 授权谓词、托管沙箱/MCP 边界、6 条误区扎实。数据 `sources` 缺正文引用的 `mcp-security-survey-2025`（数据 minor，见 §4）。

### agt.infra.security.runtime-threat 运行时威胁模型与攻击面收缩

- [major] `src/content/handbook/agents/infra/security/runtime-threat.md:128,230,238` — 原文 :128“预印本 [MCP 故障注入研究](source:mcp-faults-2026)（预印本，arXiv 2610.32555，2026）报告……”，:230“预印本 [MCP 故障注入研究]（预印本，2026）”，:238 同。核验 `sources.json`：`type: paper`、`venue: NeurIPS 2026`、`note: 同行评议（NeurIPS 2026 poster）`。→ 改为“同行评议会议论文（NeurIPS 2026 poster；arXiv 2610.32555）”，并删去“预印本”。
- [major] `src/content/handbook/agents/infra/security/runtime-threat.md:45,238,266` — 原文 :45“MCP 安全综述（……综述，2025）、从提示注入到协议利用（……综述，2025）”，:238 同，:266“MCP 安全综述：综述（2025）”。核验 `sources.json`：`mcp-security-survey-2025` 为 ACM TOSEM 2026 同行评议期刊综述，`prompt-injection-protocol-2025` 为 ICT Express 2026 同行评议期刊综述。→ 改为“同行评议期刊综述（ACM TOSEM 2026）”与“同行评议期刊综述（ICT Express 2026）”。
- [minor] `src/content/handbook/agents/infra/security/runtime-threat.md:47-57` — 符号表列了 $p_{\text{inj}}$、$p_{\text{esc}}$、$p_{\text{exfil}}$，但 :65-68 的公式还使用 $p_{\text{exec}}$，符号表漏项。→ 补“$p_{\text{exec}}$ 注入后执行代码的条件概率”。
- [nit] `src/content/handbook/agents/infra/security/runtime-threat.md:104` — “要避免给沙箱 PR_SET_NO_NEW_PRIVS 之外的提权路径”：`PR_SET_NO_NEW_PRIVS` 是阻止提权的 prctl，不是“提权路径”。→ 改为“在设置 `no_new_privs` 的同时，避免其他提权路径（如允许的 setuid/capability）”。
- 其余未发现需修复问题。亮点：威胁链 $0.2\times0.5\times0.05\times0.3=0.0015\to15$/天、加固后 $0.00005\to0.5$/天/30 倍、PPV 0.94%/8.7%/$FPR=9.5\times10^{-5}$、seccomp $1-60/300=80\%$、补丁暴露 28→6 天/78.6% 全部复算正确；隔离层对比、不可信输入四层、检测响应、6 条误区、5 道自测扎实。数据 `sources` 缺正文引用的 `mcp-faults-2026`（数据 minor，见 §4）。

### agt.infra.security.tool-supply 工具与 MCP 服务器供应链信任

- [major] `src/content/handbook/agents/infra/security/tool-supply.md:15,206,216` — 原文 :15“预印本 [MCP 故障注入研究](source:mcp-faults-2026)（预印本，arXiv 2610.32555，2026）”，:206“预印本 [MCP 故障注入研究]（预印本，2026）”，:216“（预印本，arXiv 2610.32555，2026）”。核验 `sources.json` 为 NeurIPS 2026 同行评议 poster。→ 改为“同行评议会议论文（NeurIPS 2026 poster）”，删去“预印本”。
- [major] `src/content/handbook/agents/infra/security/tool-supply.md:15,213,214,243,244` — 原文 :15“MCP 安全综述（……综述，2025）、从提示注入到协议利用（……综述，2025）”，:213/:214 同，:243/:244 参考文献“综述（2025）”。核验 `sources.json` 分别为 ACM TOSEM 2026 与 ICT Express 2026 同行评议期刊综述。→ 改为“同行评议期刊综述（ACM TOSEM 2026）”“同行评议期刊综述（ICT Express 2026）”。
- 其余未发现需修复问题。亮点：工具描述 $50\times150=7{,}500$ token/30 步 225,000/3.75%/20 token 0.27%/600、scope $0.01\times100=1.0$ vs $0.01$/1,000 任务 1,000 vs 10、审批 $500\times20\%=100\times10$ min=16.7 h/10.4%、50% 250 次/41.7 h/26%、影子 $65-40=25$/38.5%/75 工具、审计 12,000 条/6 MB/180 MB 全部复算正确；注册/网关/审计伪代码、两张表、6 条误区、5 道自测扎实。数据 `sources` 缺正文引用的 `rfc9728`（数据 minor，见 §4）。

## 3. 主题页发现

### agt.infra.scaling 主题页（`src/content/handbook/agents/infra/scaling.md`）

- 图示：内联 SVG（760×170）解析合法，4 个编号方框与 4 个单元一一对应，箭头连接与正文“边界→弹性→状态→容量”一致；含 `role="img"`、`<title>`、`<desc>`、`aria-labelledby`，`<figcaption>` 为纯文本。问题：[minor] :35 的 `<desc>` 写“底部是容量规划与成本权衡”，实际第 4 个方框在最右（同一行 y=30），底部是共同约束文字；→ 把“底部”改为“最右/依次”。
- 导航与结构：含模块问题与学习目标（4 条）、四单元分工表（每行有“回答的问题/边界与不覆盖”）、技术演进位置、先修/关联/岗位路线、学习路线 A/B/C、四项可观察成果、研究前沿（官方文档/开放规范，标注 2026/2025 与争议/开放问题）、单元阅读顺序与检查方式。链接全部 4 个单元，另有 `topic:`/`branch:`/`unit:`/`path:`/`story:` 与 8 处 `source:` 链接，全部可解析。不是单元摘要拼接，综合与导航职责明确。
- 其他问题：[minor] :30 推荐 1→2→3→4，但单元 2 的“先修”包含单元 4（`autoscaling.md:27`），与阅读顺序矛盾（见 §2 autoscaling）；[nit] 非空白字符 7,180，超过主题页 3,000–6,000 目标区间，可精简演进/前沿段。
- 数据：主题 `sources` 列了 `k8s-concepts`/`firecracker-docs`（主题页未直接引用，但单元使用），无正文引用缺失；数据 `status` 仍为 `pending` 而页面为 `published`（数据 nit，见 §6）。

### agt.infra.security 主题页（`src/content/handbook/agents/infra/security.md`）

- 图示：内联 SVG（760×300）解析合法，5 个编号方框对应 5 个单元，下方“构建时/运行时/检测与响应”三阶段与正文一致；含 `role="img"`、`<title>`、`<desc>`、`aria-labelledby`，`<figcaption>` 纯文本。未发现 SVG 结构或图文矛盾。
- 导航与结构：含模块问题与学习目标（5 条）、五单元分工表（每行有“回答的问题/边界与不覆盖”）、技术演进位置、先修/关联/岗位路线、学习路线 A/B/C、五项可观察成果、研究前沿（预印本/综述/官方文档/开放标准/技术报告，含争议/开放问题）、单元阅读顺序与检查方式。链接全部 5 个单元，另有 `topic:`/`branch:`/`unit:`/`path:`/`story:` 与 15 处 `source:` 链接，全部可解析。不是单元摘要拼接。
- 问题：[major] :105 把 `mcp-faults-2026` 标为“预印本，arXiv 2610.32555，2026”，但 `sources.json` 为 NeurIPS 2026 同行评议 poster；同段把 `mcp-security-survey-2025`、`prompt-injection-protocol-2025` 标为“综述，2025”，但二者分别为 ACM TOSEM 2026、ICT Express 2026 同行评议期刊综述；:102“前沿证据以预印本、综述、官方文档、开放标准与技术报告为主”也应改为“预印本、同行评议期刊综述、会议论文、官方文档、开放标准与技术报告”。[nit] :90 的 `[评估、安全与研究](branch:ev.safe)` 链接文字与现标题“AI 安全、对齐与可解释性”不符，建议用现标题或更准确的描述。[nit] 非空白字符 9,234，超过主题页 3,000–6,000 目标，前沿段可压缩。
- 数据：主题 `sources` 缺正文引用的 `mcp-faults-2026`/`linux-seccomp`，多出未在主题页引用的 `spiffe-overview`/`vault-docs`（数据 minor，见 §4/§6）；`status` 为 `pending` 而页面 `published`（数据 nit）。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| agt.infra.scaling.tenancy | 无 | 无 | 与 `capacity` 的排队模型矛盾（本单元用单服务台 M/M/1 近似 100 槽位，capacity 用 Erlang-C，blocker）；共享成本分摊分母口径（major）；数据 `sources` 与正文一致 |
| agt.infra.scaling.autoscaling | 无 | 无 | $F$ 定义与 $Q+F$ 公式/示例矛盾（major）；先修含 capacity（单元 4）与主题页 1→2→3→4 顺序矛盾（minor）；数据 `sources` 与正文一致 |
| agt.infra.scaling.session-affinity | 无 | 无 | MB/s 与 MiB 混用、12.5% 比较、伪代码 lookup 排除不健康节点（minor）；与 capacity 的排队/恢复边界清楚；数据 `sources` 与正文一致 |
| agt.infra.scaling.capacity | 无 | 无 | 伪代码 `P95(Wq_est)`、Erlang-C 下界适用 $C_v\ge1$（minor/nit）；与 `sys.inf.serving` 的 GPU 服务边界明确；数据 `sources` 与正文一致 |
| agt.infra.security.supply-chain | 无 | 无 | 重建周期 $T$ 定义（minor）；与 tool-supply 的通用制品/工具制品边界清楚；数据 `sources` 与正文一致 |
| agt.infra.security.secrets | 无 | 无 | 先修含 network（单元 3）与主题页 1→2→3→4→5 顺序矛盾（minor）；伪代码循环/交集（minor）；数据 `sources` 缺 `mcp-spec`/`rfc9728` |
| agt.infra.security.network | 无 | 无 | MCP 安全综述证据类型/年份（major）；与 runtime-threat 的元数据/出网边界清楚；数据 `sources` 缺 `mcp-security-survey-2025` |
| agt.infra.security.runtime-threat | 无 | 无 | `mcp-faults-2026` 与两篇综述的证据类型/年份（major）；符号表漏 $p_{\text{exec}}$（minor）；与 secrets/network/tool-supply 边界清楚；数据 `sources` 缺 `mcp-faults-2026` |
| agt.infra.security.tool-supply | 无 | 无 | `mcp-faults-2026` 与两篇综述的证据类型/年份（major）；与 supply-chain/secrets 的边界清楚；数据 `sources` 缺 `rfc9728` |

补充核对结果：9 个单元均实质具备九类认知要素（问题动机、定义/假设/符号、推导/机制、手算示例、对比权衡、边界反例、前沿、自测、来源），每单元 4–5 道带答案要点的自测、6–7 条误区、至少 1 个 2024+ 来源；所有 `source:`/`unit:`/`topic:`/`branch:`/`path:`/`story:` 链接均可解析。frontmatter 核对：11 个文件的 `uid`/`kind`/`title`/`order` 与 `agents.json` 一致（scaling order 1–4，security order 1–5），`description` 均 ≥20 字，`reviewed` 为 `2026-12-25`，`status` 为 `published`；数据层两个主题的 `status` 仍为 `pending`（见 §6）。跨单元重复检查：60 字 shingle 仅命中来源链接与边界短语，未发现长段复制。对照 `agents.json`，两个主题 9 个单元的全部 keypoints 均已实质覆盖（不是只出现关键词）。`ai-code-sandboxes-2026`、`shielded-containers-2026`、`mcp-faults-2026`、两篇 2025/2026 综述及 2026 官方文档确实支撑前沿讨论，不是只挂链接；但其中 `mcp-faults-2026` 与两篇综述的证据类型/年份标注错误（见 §2/§6）。除这 3 个来源外，其余来源的 `year`/`venue`/`type`/`note` 与 `sources.json` 一致（`nist-container-guide` 2017 技术报告、`rfc8693` 2020、`temporal-docs` 2025、`k8s-*`/`firecracker-*`/`gvisor-*`/`daytona-*`/`e2b-*`/`restate-*`/`sigstore-*`/`vault-*`/`spiffe-*`/`focus-*`/`spdx`/`slsa`/`oci-image-spec` 2025–2026 均核对一致）。

## 5. 门禁输出

```text
$ node scripts/check-agents-topic.mjs agt.infra.scaling
count: 0
files: 5 (topic + 4 units), all problems: []
stats:
  topic      chars 7,180   cjk 3,280  formulas 1   tables 6  codeBlocks 0  sourceLinks 8  internalLinks 23
  tenancy    chars 16,968  cjk 9,029  formulas 97  tables 26 codeBlocks 1  sourceLinks 6  internalLinks 20
  autoscaling chars 15,194 cjk 7,133  formulas 211 tables 28 codeBlocks 1  sourceLinks 10 internalLinks 19
  session    chars 14,310  cjk 7,414  formulas 124 tables 26 codeBlocks 1  sourceLinks 15 internalLinks 19
  capacity   chars 15,284  cjk 6,634  formulas 251 tables 27 codeBlocks 1  sourceLinks 6  internalLinks 14

$ node scripts/check-agents-topic.mjs agt.infra.security
count: 0
files: 6 (topic + 5 units), all problems: []
stats:
  topic        chars 9,234   cjk 3,705  formulas 1   tables 7  codeBlocks 0  sourceLinks 15 internalLinks 25
  supply-chain chars 15,068  cjk 8,364  formulas 76  tables 23 codeBlocks 1  sourceLinks 14 internalLinks 14
  secrets      chars 16,194  cjk 8,991  formulas 118 tables 27 codeBlocks 1  sourceLinks 16 internalLinks 13
  network      chars 14,028  cjk 8,083  formulas 67  tables 27 codeBlocks 1  sourceLinks 13 internalLinks 19
  runtime-threat chars 15,978 cjk 9,175 formulas 70  tables 26 codeBlocks 1  sourceLinks 21 internalLinks 19
  tool-supply  chars 14,826  cjk 8,667  formulas 71  tables 27 codeBlocks 1  sourceLinks 20 internalLinks 20
```

两个主题门禁均为 `count: 0`，无未解析链接、无 H1/标题公式/占位语/figcaption Markdown/表格裸竖线/证据类型缺失问题。门禁不检查数值复算、来源语义、证据类型正确性与 frontmatter/数据一致性，上述问题来自人工复核与 `sources.json` 核对。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/agents/infra/scaling/tenancy.md:157-183,260` — 示例一 $\lambda_A=0.1$ 与“平均占用 20 槽位、$\mu=0.02$”矛盾（应为 0.4 任务/s）；$v^*$ 应由 $1.04\times10^{-4}$ 改为 $2.60\times10^{-5}$ USD/(任务·s)≈0.00156 USD/(任务·min)，或改占用为 5 槽位并重算全部数字 — 统一参数并同步自测。
2. [blocker] `src/content/handbook/agents/infra/scaling/tenancy.md:63,83-95,161-173` — $c=100$ 共享池套用单服务台 M/M/1 公式，精确 M/M/c 等待约 0.000765 s/0.2495 s（不是 116.7 s/283.3 s），与 `capacity.md:191-198` 的 Erlang-C 矛盾 — 改用 Erlang-C/M/M/c 或明确单队列有效服务率近似，重算示例与盈亏平衡，不把近似值用于绝对决策。
3. [major] `src/content/handbook/agents/infra/scaling/tenancy.md:97-106,60` — 成本公式 $C_{\text{shared}}=c_a p_s+\lambda_T v W_q$ 缺月秒数 $T_{\text{month}}$，USD/月与 USD/s 混加；$v$ 单位应为 USD/(任务·s) — 补 $T_{\text{month}}$ 并统一符号表/示例。
4. [major] `src/content/handbook/agents/infra/scaling/tenancy.md:193` — 共享控制面成本 9,000 USD/月按单个租户 3,600 GPU·h 作分母，隐含把 100% 共享成本分给该租户 — 明确 9,000 是该租户已分摊份额（给出平台总用量/占比），或用平台总 GPU·h 作分母重算。
5. [major] `src/content/handbook/agents/infra/scaling/autoscaling.md:31,46,170,259` — $F$ 定义“包含执行中与排队中”与 $Q+F$ 公式及 $Q=6,F=10\to8$ 例子矛盾（按定义应为 5） — 把 $F$ 改为“执行中、未完成（不含排队）”，或公式改 $\lceil F/k\rceil$ 并同步示例/自测。
6. [major] `src/content/handbook/agents/infra/security.md:105`、`src/content/handbook/agents/infra/security/runtime-threat.md:128,230,238`、`src/content/handbook/agents/infra/security/tool-supply.md:15,206,216` — `mcp-faults-2026` 写成“预印本”，但 `sources.json` 为 NeurIPS 2026 同行评议 poster — 全部改为“同行评议会议论文（NeurIPS 2026 poster；arXiv 2610.32555）”，并同步 `agents.json` 中 security frontier 的 `kind`（现为“综述/预印本”）。
7. [major] `src/content/handbook/agents/infra/security.md:102,105`、`src/content/handbook/agents/infra/security/network.md:224,253`、`src/content/handbook/agents/infra/security/runtime-threat.md:45,238,266`、`src/content/handbook/agents/infra/security/tool-supply.md:15,213,214,243,244` — `mcp-security-survey-2025` 与 `prompt-injection-protocol-2025` 只写“综述，2025”，但 `sources.json` 分别为 ACM TOSEM 2026、ICT Express 2026 同行评议期刊综述 — 改为“同行评议期刊综述（ACM TOSEM 2026）”与“（ICT Express 2026）”，主题页 :102 的前沿类型说明同步加入“同行评议期刊综述、会议论文”。
8. [minor] `src/content/handbook/agents/infra/scaling/autoscaling.md:40,50-51,104-116,174-188` — $v$ 单位应为 USD/(任务·s)；预热池模型假设每次突发都有 $W$ 个空闲槽位，补充预热成本未计 — 修单位并补假设。
9. [minor] `src/content/handbook/agents/infra/scaling/autoscaling.md:133-139,145` — 伪代码输入缺 `SLO`/`SLO_low`，:145 用原始 Q/F/L95 而非平滑值 — 补输入并统一聚合口径。
10. [minor] `src/content/handbook/agents/infra/scaling/autoscaling.md:27`、`src/content/handbook/agents/infra/security/secrets.md:27` — 先修列表包含后序单元（capacity/network），与主题页 1→2→3→4（→5）阅读顺序矛盾 — 改为“后续/相关”引用或调整阅读顺序。
11. [minor] `src/content/handbook/agents/infra/scaling/session-affinity.md:147,151-153,159-163,113-117` — 12.5% 比较应说明 8 个等权 worker（3 个等权为 33.3%）；MB/s 与 MiB 混用（改为 MiB/s 或重算 21.47/42.95/4.29 s）；伪代码 `ring.lookup` 排除不健康/draining owner。
12. [minor] `src/content/handbook/agents/infra/scaling/capacity.md:167` — `P95(Wq_est)` 未定义 — 改为 `Wq_est ≤ SLO` 或仿真 P95；:120 加 $C_v\ge1$ 限定（nit）。
13. [minor] `src/content/handbook/agents/infra/security/supply-chain.md:114,172` — 重建周期 $T$ 与“出现后到重建时间”混用 — 明确 $T$ 是重建周期（漏洞在周期内均匀到达）时平均暴露才为 $T/2$；删去未使用的 $\lambda$。
14. [minor] `src/content/handbook/agents/infra/security/secrets.md:172-174,167` — 续期 `while` 循环无 sleep/退出；`scope=min(S_u,S_t)` 应为交集 — 改为任务生命周期内按间隔续期，scope 用 $S_u\cap S_t$。
15. [minor] `src/content/handbook/agents/infra/security/runtime-threat.md:47-57` — 符号表漏 $p_{\text{exec}}$ — 补入。
16. [minor] `src/content/handbook/agents/infra/scaling.md:35` — SVG `<desc>` 把第 4 单元写成“底部”而实际在最右 — 改为“最右/依次”。
17. [minor] `src/content/handbook/agents/infra/scaling/tenancy.md:33-44` — $O_T$、$q_P^{\text{eff}}$ 对向量除法/加法未定义 — 写成分量式。
18. [minor] 数据同步 — `agents.json`：`security` 主题 `sources` 缺正文引用的 `mcp-faults-2026`/`linux-seccomp`；`network` 单元缺 `mcp-security-survey-2025`；`runtime-threat` 单元缺 `mcp-faults-2026`；`secrets` 单元缺 `mcp-spec`/`rfc9728`；`tool-supply` 单元缺 `rfc9728`；两个主题 `status` 为 `pending` 而页面为 `published` — 验收后同步数据。
19. [nit] 篇幅与链接文字 — 两个主题页 7,180/9,234 非空白字符超 3,000–6,000 目标；`security.md:90` 的 `branch:ev.safe` 链接文字“评估、安全与研究”与现标题“AI 安全、对齐与可解释性”不符；`supply-chain.md:229` 用 AI 沙箱测量支持镜像重建节奏属类比；`network.md:118` 跨命名空间默认拒绝未在伪代码显式；`runtime-threat.md:104` `PR_SET_NO_NEW_PRIVS` 表述；`secrets.md:119-123` $D$ 公式的 $s/w$ 串行假设 — 后续统一。

## 7. 亮点与总体判断

可保留的优质解释/算例：

- `tenancy`：三级边界与配额继承、共享/专属/混合池与数据面方案两张表、前缀碰撞（`tenant/12` 命中 20 万对象、1.67 倍）与无过滤查询（500 倍、99.8%、$(0.002)^{100}$）、break-glass 与控制器身份治理、准入伪代码都讲得清楚；示例三与示例二除共享成本分摊口径外算术正确；7 条误区具体。主要风险集中在示例一的排队模型与参数口径，修复后其余内容可保留。
- `autoscaling`：CPU 利用率失灵（3.33% 却已满载）、积压阈值 $Q_{\text{trigger}}\le10$、预热池边际/盈亏平衡 $W=0/10/20$（1.60/1.30/1.00 USD/h，$v^*=0.03125$，$L_c=1$ 时 0.25）、快照带宽 4.096/0.4/0.819 s、排空成本 0.40 USD 与指数剩余 $e^{-2.5}/e^{-5}$、控制循环伪代码都扎实；6 条误区具体。
- `session-affinity`：一致性哈希迁移 $1/N$、$1/(N+1)$、加权 5,000/3,000/2,000、热点重平衡 160/100/80/60→120/100/80/100、$L_0$–$L_3$ 状态分层、恢复时间分解、缓存命中 90%→20% 的 700 次/1,400 s、7 条误区都扎实；示例一/四复算正确。
- `capacity`：利特尔法则证明、M/M/1 推导、Erlang-C 三个值（0.7606/7.61 s、0.5679/2.84 s、0.4157/1.39 s）、重尾 95/5 分布（19.5 s、2,095 s²、$C_v^2=4.51$、因子 2.755、修正等待 93.8/10.37/1.65 s）、spot 盈亏平衡（0.35/0.05、月度 1,606/1,825/6,424/16,060 USD）全部复算正确；两张表、伪代码、7 条误区扎实。
- `supply-chain`：digest 内容树、锁文件哈希、SBOM 图反向可达、SLSA/Sigstore 谓词、Merkle 证明 960 B、层共享 97.9%、SBOM 100,000 条/40 MB/89 GB 扫描 445 s、重建暴露 76.7% 全部复算正确；6 条误区、5 道自测扎实。
- `secrets`：暴露窗口积分与 168.5/2160 倍、续期 1.25/0.347/1.6 次/s、泊松阈值 46（精确尾概率 1.19e-5/1.06e-6/4.54e-7）、Chernoff $\exp(-1129)$、轮换 210 s 全部复算正确；两张表、5 道自测、6 条误区扎实。
- `network`：可达图 39,800/800/2.01%、出网 1.1 GB/天、日志 10 MB/天/300 MB、DNS 253×5=1265 bit=158.1 B/154 KiB/7.9 MB、元数据窗口 1.9004 h 全部复算正确；NetworkPolicy 语义、元数据四层防护、mTLS 授权谓词、托管沙箱/MCP 边界、6 条误区扎实。
- `runtime-threat`：威胁链 0.0015→15/天、加固后 0.00005→0.5/天/30 倍、PPV 0.94%/8.7%/9.5e-5、seccomp 80%、补丁暴露 28→6 天/78.6% 全部复算正确；隔离层对比、不可信输入四层、检测响应、6 条误区、5 道自测扎实。
- `tool-supply`：工具描述 7,500 token/225,000/3.75%/0.27%/600、scope 100 倍、审批 16.7 h/10.4% 与 41.7 h/26%、影子 25/38.5%/75、审计 6 MB/180 MB 全部复算正确；注册/网关/审计伪代码、两张表、6 条误区、5 道自测扎实。
- 两个主题页：SVG 结构合法、图文基本一致、链接全部单元与相邻主题/路径/主线，学习路线/成果/前沿/边界完整，承担综合与导航职责，不是单元摘要拼接。

来源与证据：所有 `source:` 链接均可解析；`ai-code-sandboxes-2026`（预印本，arXiv 2606.08433，2026-06-07）、`shielded-containers-2026`（预印本，arXiv 2605.26018，2026-05-25）、`nist-container-guide`（技术报告，2017）、`rfc8693`（2020）、`temporal-docs`（2025）及 2025–2026 官方文档/开放标准的标注与 `sources.json` 一致；2024+ 来源确实支撑前沿讨论。**但** `mcp-faults-2026`（NeurIPS 2026 同行评议 poster）被写成预印本，`mcp-security-survey-2025`（ACM TOSEM 2026）与 `prompt-injection-protocol-2025`（ICT Express 2026）只写“综述，2025”，这是本次安全主题最需要修正的证据等级问题。

总体判断：

- **`agt.infra.scaling`：建议 Fail（需修订后复审）**。`tenancy` 有 2 个 blocker（示例一 $\lambda_A$ 与占用不一致、$c=100$ 共享池误用单服务台 M/M/1 公式，且与 `capacity` 的 Erlang-C 直接矛盾）和 2 个 major（成本公式缺 $T_{\text{month}}$、共享成本分摊分母口径），必须先修；`autoscaling` 的 $F$ 定义/示例矛盾（major）也应一并修。其余 `session-affinity`、`capacity` 与主题页质量高，修完 `tenancy`/`autoscaling` 后可 Pass with fixes。
- **`agt.infra.security`：建议 Pass with fixes**。无 blocker；2 项系统性 major 集中在证据类型/年份（`mcp-faults-2026` 预印本误标、两篇同行评议期刊综述只写“综述，2025”），涉及 `security.md`、`runtime-threat.md`、`network.md`、`tool-supply.md` 共 4 个文件，必须统一修正；其余为伪代码/符号/单位 minor 与数据 `sources` 同步。修正后可验收。

残余风险：`tenancy` 的模型修订会牵动示例一、自测 2、主题页“手算示例”描述与可能的 keypoint 表述，建议修完后重新运行 `node scripts/check-agents-topic.mjs agt.infra.scaling` 并人工复核 tenancy 的全部数字；证据类型修正需同步 `agents.json` 的 security frontier `kind` 与单元 `sources`，否则数据与正文仍不一致。

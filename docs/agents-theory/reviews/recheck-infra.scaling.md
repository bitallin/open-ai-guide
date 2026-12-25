# 复审报告：agt.infra.scaling 修复验证

- 复审日期：2026-12-25
- 复审范围：原独立复核报告 `docs/agents-theory/reviews/agt.infra.scaling-security.md` §6 must-fix 清单中与 `agt.infra.scaling` 相关的修复项（第 1–5、8–12、16–17 项，以及第 18–19 项的 scaling 部分）。涉及文件：
  - `src/content/handbook/agents/infra/scaling/tenancy.md`
  - `src/content/handbook/agents/infra/scaling/autoscaling.md`
  - `src/content/handbook/agents/infra/scaling/session-affinity.md`
  - `src/content/handbook/agents/infra/scaling/capacity.md`
  - `src/content/handbook/agents/infra/scaling.md`
  - 数据一致性：`src/data/knowledge/domains/agents.json`（scaling 条目）
- 复审方法：逐项对照 §6 must-fix 清单重读修订后正文与公式；用 `python3` 独立复算 Erlang-C、等待时间比、成本与盈亏平衡、GPU 成本分摊、会话迁移与恢复时间、预热池成本；核对 `tenancy.md` 与 `capacity.md` 的排队模型一致性；运行 `node scripts/check-agents-topic.mjs agt.infra.scaling`；核对 `agents.json` 中 scaling 的状态与来源。未修改除本报告外的任何文件。

## 1. 逐项验证表

| 原发现（§6 编号） | 状态 | 证据（file:line）与复算 |
| --- | --- | --- |
| 1. [blocker] `tenancy.md` 示例一 $\lambda_A=0.1$ 与“平均占用 20 槽位、$\mu=0.02$”矛盾，$v^*$ 需重算（§6-1） | fixed | `tenancy.md:163` 已改为 $\lambda_A=20\mu=0.4$ 任务/s，并注明取 0.1 则只占 5 槽位；总到达率 1.4、$a=70$。`tenancy.md:184-196` 重算盈亏平衡；`tenancy.md:274` 自测 2 同步。复算：$C(100,70)=4.5925\times10^{-4}$、$W_q=7.654\times10^{-4}$ s；平均等待差 $6.265\times10^{-4}$ s，月等待减少 $0.4\times6.265\times10^{-4}\times2{,}592{,}000=649.6$ 任务·s，$v^*=1{,}800/649.6=2.771\approx2.77$ USD/(任务·s)；持续突发上界 $0.4\times0.24936\times2{,}592{,}000=2.585\times10^5$ 任务·s，$v^*=6.962\times10^{-3}$ USD/(任务·s)$\approx0.418$ USD/(任务·min)，与正文一致。 |
| 2. [blocker] `tenancy.md` $c=100$ 共享池套用单服务台 M/M/1，与 Erlang-C 及 `capacity.md` 矛盾（§6-2） | fixed | `tenancy.md:66` 假设改为共享单队列 M/M/c（Erlang-C）；`tenancy.md:86-97` 给出 Erlang-C 公式与 $c=100$ 的 0.70/0.85 等待值；`tenancy.md:164-179` 示例全部改用 Erlang-C；`tenancy.md:197` 把 M/M/1 仅作为“错误对照”；`tenancy.md:274` 自测同步。复算：$C(100,70)=4.5925\times10^{-4}$、$W_q=7.654\times10^{-4}$ s；$C(100,85)=0.0748505$、$W_q=0.249502$ s；比值 $325.97\approx326$；专属池 $C(40,20)=5.5551\times10^{-5}$、$W_q=1.3888\times10^{-4}$ s；相对平均 5.51 倍、相对突发 1,796.6 倍，与正文“5.5 倍/1,800 倍”一致。与 `capacity.md:47-54,191-198` 的 Erlang-C 定义和算例一致。 |
| 3. [major] `tenancy.md` 成本公式缺月秒数 $T_{\text{month}}$、$v$ 单位不清（§6-3） | fixed | `tenancy.md:62` 符号表补 $T_{\text{month}}=2{,}592{,}000$ s；`tenancy.md:63` $v$ 单位改为 USD/(任务·s)；`tenancy.md:99-108` 公式改为 $C_{\text{shared}}=c_a p_s+T_{\text{month}}\lambda_T v W_q^{\text{shared}}$ 并给出量纲说明与盈亏平衡式；示例 `tenancy.md:184-196` 与公式一致。 |
| 4. [major] `tenancy.md` 共享控制面成本 9,000 USD/月以单个租户 3,600 GPU·h 作分母（§6-4） | fixed | `tenancy.md:207` 明确平台当月总用量 36,000 GPU·h，$\alpha_{T,s}=3{,}600/36{,}000=0.10$，该租户分摊 900 USD/月；统一分摊率 $9{,}000/36{,}000=0.25$ USD/GPU·h；三项目 1,500/1,200/900 GPU·h 分别承担 375/300/225 USD，合计 900 USD。复算全部一致。 |
| 5. [major] `autoscaling.md` $F$ 定义含排队任务却用 $Q+F$ 计算并得 8（§6-5） | fixed | `autoscaling.md:31-35` 定义 $F=E+Q$，公式改为 $N_{\text{des}}=\lceil F/k\rceil$，并明确 $Q$ 是 $F$ 的子集、不可相加；`autoscaling.md:139` 伪代码为 `ceil(F_avg/k)` 并注释含排队；`autoscaling.md:171` 例中 $Q=6,F=10,k=2\to\lceil10/2\rceil=5$（不再得 8）；`autoscaling.md:260` 自测同步；表 1 `autoscaling.md:215` 的 $F$ 定义一致。 |
| 8. [minor] `autoscaling.md` $v$ 单位与预热池补回假设（§6-8） | fixed | `autoscaling.md:41,52` 将 $v$ 统一为 USD/(任务·s)；`autoscaling.md:105-117` 成本式与 $v^*$ 量纲一致（复算 $W=0/10/20$ 为 1.60/1.30/1.00 USD/h，$v^*=0.03125$，$L_c=1$ 时 $v^*=0.25$、$W=0$ 成本 0.20 USD/h，均正确）；`autoscaling.md:57` 补充“两次突发之间预热槽位可无延迟补回，或补回成本已计入 $c$”的假设。 |
| 9. [minor] `autoscaling.md` 伪代码输入缺 `SLO`/`SLO_low`，`low_load_duration` 用原始值（§6-9） | fixed | `autoscaling.md:134-135` 输入已列 `SLO 与缩容阈值 SLO_low`；`autoscaling.md:137-138` 计算窗口平均/最大；`autoscaling.md:146` 改为 `low_load_duration(Q_avg, F_avg, L95_max)`，聚合口径统一。 |
| 10. [minor] `autoscaling.md` 先修含后序 capacity 单元，与主题页 1→2→3→4 矛盾（§6-10） | fixed | `autoscaling.md:27` 已把容量单元改为“后续单元”引用，不再列入先修；与 `scaling.md:30` 的 1→2→3→4 顺序一致。（§6-10 中 `secrets.md` 部分属 security 主题，不在本次 scaling 复审范围。） |
| 11. [minor] `session-affinity.md` 12.5% 比较、MB/s 与 MiB 混用、`ring.lookup` 未排除不健康 owner（§6-11） | fixed | `session-affinity.md:147` 明确“相比前面 8 个等权 worker 的 12.5%”，并补“若 3 个等权 worker 则为 $1/3\approx33.3\%$”；`session-affinity.md:151-155`、`159-163` 带宽统一为 MiB/s（100/200 MiB/s），复算 2048/100=20.48 s、8192/200=40.96 s、50×40.96=2,048 s≈34.13 min、/8=256 s≈4.27 min、819.2/200=4.096 s、50×4.096/8=25.6 s 全部一致；`session-affinity.md:113,116` 改为 `ring.lookup_healthy` 并注释排除 unhealthy/draining。 |
| 12. [minor] `capacity.md` 伪代码 `P95(Wq_est)` 未定义；Erlang-C“下界”需限定 $C_v\ge1$（§6-12） | fixed | `capacity.md:167` 改为“若 $W_{q,\text{est}}\le SLO$ 且满足突发余量”；`capacity.md:120` 加“对 $C_v\ge1$ 的 Agent 任务”，并说明 $C_v<1$ 时 M/M/c 会高估等待。复算 `capacity.md:194-196` 的 $C(21,20)=0.76064/W_q=7.606$ s、$C(22,20)=0.56792/2.840$ s、$C(23,20)=0.41574/1.386$ s 与 `capacity.md:203-205` 重尾修正 34.034/3.764/0.601→93.77/10.37/1.655 s 均正确。 |
| 16. [minor] `scaling.md:35` SVG `<desc>` 把第 4 单元写成“底部”（§6-16） | fixed | `scaling.md:35` 已改为“向右依次是扩缩容与冷启动、会话亲和与有状态调度，最右是容量规划与成本权衡”，与 SVG 中四个方框的横向布局（`scaling.md:37-52`）一致。 |
| 17. [minor] `tenancy.md` $O_T$、$q_P^{\text{eff}}$ 对向量运算未定义（§6-17） | fixed | `tenancy.md:37-45` 改为分量式 $O_{T,d}=\sum_{P\in\mathcal{P}(T)}q_{P,d}/q_{T,d}$、$O_T=\max_d O_{T,d}$、$q_{P,d}^{\text{eff}}=\max(0,\min(q_{P,d},q_{T,d}-\sum_{P'\ne P}u_{P',d}))$，并说明各维度分别计算、分别检查。 |
| 18. [minor] 数据同步：scaling 主题 `status` 为 `pending` 而页面 `published`（§6-18） | fixed | `src/data/knowledge/domains/agents.json:4711` 的 `agt.infra.scaling` 主题 `status` 已为 `published`；`agents.json:4722-4731` 的 sources 已与主题页引用对齐（含 `k8s-operator`/`focus-spec`/`firecracker-snapshot-docs`/`gvisor-checkpoint-restore`/`restate-docs`/`temporal-docs`/`e2b-docs` 等）；4 个单元的 `sources` 与各自正文引用一致。 |
| 19. [nit] scaling 主题页篇幅超 3,000–6,000 非空白字符目标（§6-19，scaling 部分） | partially fixed | `scaling.md` 当前门禁统计 `chars 6,638`（原 7,180），已精简但略超 6,000 目标；属 nit，不影响验收。§6-19 的其余 nit（security 主题页、`supply-chain.md`、`network.md`、`runtime-threat.md`、`secrets.md`）属 security 范围，不在本次复审范围。 |

## 2. 复算与一致性核验摘要

- 排队模型一致性：`tenancy.md:86-97` 与 `capacity.md:47-54` 使用同一 Erlang-C 定义；`tenancy.md:90` 的 $W_q=C/(c\mu-\lambda)$ 与 `capacity.md:53` 的 $W_q=C/(c/S-\lambda)$ 在 $\mu=1/S$ 下等价。`tenancy.md` 示例一（$c=100,a=70/85$）与 `capacity.md` 示例三（$c=21/22/23,a=20$）、示例四（$a=19.5$）互不矛盾。
- 数值复算结果（独立 python3，与正文一致）：
  - $C(100,70)=4.5925\times10^{-4}$，$W_q=7.654\times10^{-4}$ s；$C(100,85)=0.0748505$，$W_q=0.249502$ s；比值 $325.97$。
  - $C(40,20)=5.5551\times10^{-5}$，$W_q=1.3888\times10^{-4}$ s；$W_q(0.70)/W_q(0.50)=5.51$，$W_q(0.85)/W_q(0.50)=1{,}796.6$。
  - $v^*$：平均状态 $2.771$ USD/(任务·s)；持续突发上界 $6.962\times10^{-3}$ USD/(任务·s)（$0.4177$ USD/(任务·min)）；M/M/1 错误对照 $2.603\times10^{-5}$ USD/(任务·s)（$0.001562$ USD/(任务·min)），比值 $267.5\approx1/268$。
  - GPU 分摊：$3{,}600/36{,}000=0.10$，$0.10\times9{,}000=900$，$9{,}000/36{,}000=0.25$，$1{,}500\times0.25=375$、$1{,}200\times0.25=300$、$900\times0.25=225$，合计 900。
  - 会话迁移/恢复：$2\times1{,}024/100=20.48$ s；$8{,}192/200=40.96$ s；$50\times40.96=2{,}048$ s $=34.13$ min；$2{,}048/8=256$ s $=4.27$ min；$819.2/200=4.096$ s；$50\times4.096/8=25.6$ s。
  - 自动扩缩容：$W=0/10/20$ 成本 1.60/1.30/1.00 USD/h；$v^*=0.05/(0.2\times8)=0.03125$；$L_c=1$ 时 $v^*=0.25$、$W=0$ 成本 0.20 USD/h；$Q=6,F=10,k=2\Rightarrow\lceil10/2\rceil=5$。
- 旧缺陷残留检索：`tenancy.md` 中 `M/M/1` 仅出现在 `:197` 的错误对照段；未发现旧值 `2.333`、`5.667`、`116.7`、`283.3`、`1.04e-4`、`2.43` 等残留；`autoscaling.md` 未发现 `Q+F` 或 `ceil((Q+F)/k)` 残留；`session-affinity.md` 未发现 `MB/s` 残留（均为 MiB/s）。

## 3. 门禁输出

```text
$ node scripts/check-agents-topic.mjs agt.infra.scaling
count: 0
files: 5 (topic + 4 units), all problems: []
stats:
  topic           chars 6,638   cjk 2,822  formulas 1   tables 6  codeBlocks 0 sourceLinks 8  internalLinks 23
  tenancy         chars 19,840  cjk 9,733  formulas 159 tables 29 codeBlocks 1 sourceLinks 6  internalLinks 21
  autoscaling     chars 15,679  cjk 7,425  formulas 231 tables 28 codeBlocks 1 sourceLinks 10 internalLinks 19
  session-affinity chars 14,420 cjk 7,438  formulas 125 tables 26 codeBlocks 1 sourceLinks 15 internalLinks 19
  capacity        chars 15,358  cjk 6,668  formulas 253 tables 27 codeBlocks 1 sourceLinks 6  internalLinks 14
```

门禁 `count: 0`，5 个文件均无问题（无未解析链接、无 H1/标题公式/占位语/表格裸竖线等）。

## 4. 剩余问题

无 blocker / major / 原 must-fix minor 残留。仅余 1 项非阻塞 nit：

- [nit] `src/content/handbook/agents/infra/scaling.md` 全文非空白字符 6,638，仍略高于主题页 3,000–6,000 的目标区间（原报告 §6-19）。建议后续精简“技术演进主线”或“研究前沿”段落；不影响本次验收。

## 5. 最终结论

**Pass（fixes verified）**。原报告 §6 中 `agt.infra.scaling` 的 2 个 blocker（`tenancy` 示例一参数口径、共享池误用单服务台 M/M/1）与 3 个 major（`tenancy` 成本公式量纲、共享成本分摊分母、`autoscaling` 的 $F$ 定义与公式）均已实际修复并通过独立数值复算；所有 scaling 相关 minor（§6 第 8–12、16–17 项）与数据同步项亦已修复；`node scripts/check-agents-topic.mjs agt.infra.scaling` 输出 `count: 0`。剩余 blocker 0 个、major 0 个，仅余 1 项篇幅 nit。

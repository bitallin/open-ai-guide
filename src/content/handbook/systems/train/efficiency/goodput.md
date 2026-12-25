---
uid: sys.train.efficiency.goodput
kind: unit
title: "Goodput、时间到训练与故障/排队修正"
description: "把故障、检查点、回滚与排队纳入有效吞吐：推导 MTBF、检查点间隔与恢复时间的最优关系，用 P50/P95 口径报告时间到训练，并把存储、网络、能耗与失败重跑计入每有效 token 成本。"
order: 5
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

Llama 3 405B 在最高 16,384 张 H100 上预训练。一个 54 天的快照里，作业共中断 466 次：47 次是固件升级、配置变更等计划内中断，419 次是意外中断；约 78% 的意外中断归因于已确认或疑似硬件问题，其中 GPU 问题占全部意外问题的 58.7%。尽管每天至少中断一次，Meta 报告其“有效训练时间”（time spent on useful training over elapsed time）仍高于 90%（[Llama 3](source:llama3-2024)，2024，技术报告）。另一边，MegaScale 的生产任务在数周内训练数万亿 token，期间修复与恢复超过 100 次（[MegaScale](source:megascale)，NSDI 2025，同行评议）；ByteRobust 报告在 9,600 卡上运行三个月的任务达到 97% ETTR（有效训练时间占比），并在 16,384 卡微基准中把恢复速度提升最高 10.87 倍至 11.04 倍（[ByteRobust](source:byte-robust-2025)，2025，预印本）。

这些数字说明：**MFU 高不等于训练任务更快完成。** 一个 MFU 55% 的系统如果每三天故障一次、恢复要几小时、检查点每两小时写一次并阻塞训练，实际有效算力可能不如一个 MFU 45% 但故障恢复极快、有效时间 98% 的系统。本单元把 MFU 之外的故障、恢复、检查点、回滚、排队与数据等待统一折算为 goodput（有效吞吐）与 time-to-train（时间到训练），并给出可直接用于容量承诺与成本核算的公式。故障分类、检查点实现与恢复机制本身属于 [集群调度、容错与检查点](topic:sys.train.cluster)，本单元只做定量建模与报告口径。

学完本单元，你应能：

1. 区分 MFU、HFU、ETTR/有效训练时间、goodput 与 time-to-train，并说明每个指标的回答对象。
2. 用集群 MTBF、检查点间隔、检查点开销与恢复时间推导有效时间占比，并求最优检查点间隔。
3. 用 Llama 3、MegaScale、ByteRobust 的公开数据复算故障频率、平均恢复开销与有效时间。
4. 计算时间到训练的分布（均值、P50、P95）并解释为什么只报平均步时间会低估风险。
5. 把失败重跑、存储、网络、排队与能耗纳入每有效 token 成本，并给出一张可复现的联合报告清单。

## 先修与直觉

先修包括：[MFU 与有效算力](unit:sys.train.efficiency.mfu)（MFU/HFU 与统计窗口）、[吞吐、时间到收敛与成本](unit:sys.train.efficiency.throughput)（$D^*/R$、GPU 小时与每 token 成本），以及 [集群调度、容错与检查点](topic:sys.train.cluster) 中故障分类、检查点与弹性的机制。若想直接跳到机制实现，可读 [超大规模可靠性、checkpointless 与快速恢复](unit:sys.train.cluster.resilience) 与 [检查点、恢复与版本管理](unit:sys.train.cluster.checkpoint)；本单元假设这些机制已存在，只回答“它们如何改变有效吞吐与工期”。

直觉上，训练像一条净水管道：MFU 是水泵本身的效率，goodput 是最终接到桶里的净水流量。管道沿途有四种漏损：**计划内维护与意外故障让水泵停机**；**检查点写入让水泵暂停**；**故障后从上一个检查点重来，等于把一段已经抽过的水倒掉**；**排队与数据等待让水泵空转**。有效时间占比就是“真正抽进桶里的时间 / 总墙钟时间”。这个类比的边界是：故障不是均匀发生的（相关故障、机架/网络事件、固件升级会成簇），而管道漏损模型是独立同分布的；因此简单公式给出的是基准预测，真实尾部（P95）往往更差，必须用实测或带相关性的模拟修正。

## 严格定义、符号与假设

| 符号 | 含义 | 单位与口径 |
| --- | --- | --- |
| $D_{\text{useful}}$ | 最终保留在模型中的有效 token 数；不含被回滚后丢弃的计算 | token |
| $T_{\text{wall}}$ | 作业从提交到完成的墙钟时间 | s 或 h |
| $T_{\text{active}}$ | 健康运行、真正推进训练的时间 | s 或 h |
| $G$ | goodput，集群有效吞吐 | token/s |
| $\eta_{\text{eff}}$ | 有效时间占比，即 ETTR | 无量纲 |
| $M$ | 集群 MTBF（相邻故障之间的平均健康运行时间） | h 或 s |
| $\tau$ | 两次检查点之间的健康训练时间（检查点间隔） | h 或 s |
| $c$ | 一次检查点对训练造成的暴露开销（阻塞/降速折算时间） | h 或 s |
| $r$ | 从故障发生到训练恢复并开始推进的平均恢复时间 | h 或 s |
| $Q$ | 排队/等待时间（初始排队与重启排队） | h |
| $p$ | 单卡单价 | 美元/GPU 小时 |

**定义（goodput）**：

$$
G = \frac{D_{\text{useful}}}{T_{\text{wall}}},
\qquad
G_{\text{gpu}} = \frac{G}{N_{\text{gpu}}} .
$$

若用健康窗口的每卡吞吐 $R_{\text{gpu}}$ 与有效时间占比 $\eta_{\text{eff}}$ 表示，则

$$
G = R_{\text{gpu}}\,N_{\text{gpu}}\,\eta_{\text{eff}},
\qquad
\mathrm{MFU}_{\text{effective}} = \mathrm{MFU}\cdot\eta_{\text{eff}} ,
$$

其中 MFU 必须在同一“健康窗口”定义下测得；若 MFU 的统计窗口已经包含故障与排队，则它本身就更接近 goodput，不能再重复乘 $\eta_{\text{eff}}$。

**定义（有效训练时间占比 / ETTR）**：

$$
\eta_{\text{eff}} = \frac{T_{\text{active}}}{T_{\text{wall}}} = \frac{T_{\text{productive}}}{T_{\text{elapsed}}} .
$$

ByteRobust 将其定义为“productive training time 与 wall-clock time 的比值”；Llama 3 的“effective training time”定义为“花在有用训练上的时间除以流逝时间”。二者口径一致，均以“有用/有效”而非“GPU 通电”为标准。有效 token 的定义必须包含回滚语义：若故障后从上一个检查点恢复，检查点之后到故障发生前算出的 token 被丢弃并重算，它们在最终模型中只算一次，但消耗了两次墙钟。

**定义（时间到训练）**：

$$
T_{\text{train}} = \frac{D^*}{G} ,
$$

其中 $D^*$ 是达到目标损失所需的有效 token 数。$T_{\text{train}}$ 是随机变量，应报告均值、P50、P95 等分位数，而不是只给“平均步时间乘步数”。

**故障模型假设**：设单卡故障率为 $\lambda$（单位时间内的故障概率），$N_{\text{gpu}}$ 张卡独立，则每个组件故障都会导致同步训练作业重启，集群 MTBF 近似为

$$
M = \frac{1}{\lambda\,N_{\text{gpu}}} .
$$

若故障按节点/机架相关、或存在计划内维护，则独立性假设失效，实际 $M$ 可能更短，且分布不再是指数分布。下面推导默认：故障到达服从泊松过程、故障间隔内健康运行、检查点写入是原子的、恢复从最近一次已提交检查点开始、$\tau$ 固定、$c$ 为暴露开销、无排队。这些假设正是后面“局限”一节要逐条检查的。

## 推导：检查点、恢复与 goodput 的定量关系

### 从 renewal-reward 到有效时间占比

考虑一段很长的健康训练时间 $T$。按泊松模型，$T$ 内平均发生 $T/M$ 次故障。每次故障的损失分为三部分：

1. **重做损失**：故障发生在两次检查点之间，平均位置在 $\tau/2$ 处（故障时刻在 $[0,\tau]$ 上均匀分布时，距上一个检查点的平均时间为 $\tau/2$）。这部分已计算但未提交的 token 必须重算，平均损失 $\tau/2$ 的健康时间。
2. **恢复损失**：从故障诊断、替换节点、加载检查点到继续训练，平均耗时 $r$。
3. **检查点开销**：每 $\tau$ 健康时间写一次检查点，每次暴露开销 $c$，频率 $1/\tau$。

把“有用时间”归一化为 1，则总墙钟时间相对有用时间的倍数为

$$
\frac{T_{\text{wall}}}{T_{\text{useful}}}
\;\approx\;
1 + \frac{\tau/2 + r}{M} + \frac{c}{\tau} ,
$$

因此有效时间占比

$$
\eta_{\text{ckpt}} \approx \frac{1}{1 + \dfrac{\tau/2 + r}{M} + \dfrac{c}{\tau}} .
$$

这个式子的三个分项分别对应“重做 + 恢复 / 故障间隔”和“检查点开销比例”。代入 Llama 3 的量级：$M\approx3.1$ h、$\tau=0.25$ h、$r=0.083$ h、$c=0.0083$ h，可得 $(0.125+0.083)/3.1\approx0.067$，$c/\tau\approx0.033$，合计约 0.100，故 $\eta\approx0.909$，与“高于 90%”的报告一致。注意这里 $c$ 是“暴露开销”，若异步检查点把写入藏进计算，则 $c$ 只是提交/同步的暴露部分；存储与网络带宽消耗仍计入成本，但不一定阻塞训练。

### 最优检查点间隔

把上式分母中与 $\tau$ 有关的项记为

$$
f(\tau) = \frac{\tau}{2M} + \frac{c}{\tau} .
$$

对 $\tau$ 求导并令其为零：$\dfrac{1}{2M} - \dfrac{c}{\tau^2} = 0$，得

$$
\tau^* = \sqrt{2\,M\,c} .
$$

这是经典的“检查点间隔 = 故障间隔与检查点开销的几何平均”结果。$\tau<\tau^*$ 时检查点写得太频繁，$c/\tau$ 主导；$\tau>\tau^*$ 时故障后重做太多，$\tau/(2M)$ 主导。该式只在独立泊松故障、固定 $c$ 与固定 $r$ 下成立。若检查点异步且 $c\to0$，$\tau^*\to0$ 意味着“越频繁越好”，但实际会受存储带宽、写放大与恢复元数据约束；ByteRobust 的 every-step checkpointing 在 <0.9% 开销下实现（[ByteRobust](source:byte-robust-2025)，2025，预印本），说明 $c$ 可以被工程压到很小，但并非严格为零，且存储成本上升。

用 Llama 3 量级代入：$M=3.093$ h、$c=0.5$ min $=30$ s，$r$ 不影响 $\tau^*$。$M=11{,}135$ s，故 $\tau^*=\sqrt{2\times11{,}135\times30}\approx817$ s $\approx13.6$ min。下表给出不同 $\tau$ 下的 $\eta_{\text{ckpt}}$（$r=5$ min、$c=0.5$ min）：

| 检查点间隔 $\tau$ | 重做+恢复项 $(\tau/2+r)/M$ | 检查点项 $c/\tau$ | 有效时间占比 $\eta_{\text{ckpt}}$ |
| --- | --- | --- | --- |
| 5 min | 0.0404 | 0.1000 | 0.877 |
| 10 min | 0.0539 | 0.0500 | 0.906 |
| 13.6 min（最优附近） | 0.0636 | 0.0368 | 0.909 |
| 15 min | 0.0674 | 0.0333 | 0.909 |
| 30 min | 0.1078 | 0.0167 | 0.889 |

可以看到，$\tau$ 从 15 min 放宽到 30 min 时有效时间从 90.9% 降到 88.9%；从 15 min 缩到 5 min 时因检查点开销上升反而降到 87.7%。最优间隔不是“越频繁越安全”，而是两条曲线的平衡。

### 时间到训练的分布与分位数

设健康训练时间为 $T_{\text{active}}$，故障次数 $K\sim\text{Poisson}(T_{\text{active}}/M)$。忽略排队，总墙钟时间的随机部分主要来自每次故障的 $(\tau/2+r)$：

$$
E[T_{\text{train}}] \approx T_{\text{active}}\left(1+\frac{\tau/2+r}{M}\right) + \frac{T_{\text{active}}}{\tau}\,c,
$$

$$
\operatorname{SD}(T_{\text{train}}) \approx \left(\frac{\tau}{2}+r\right)\sqrt{\frac{T_{\text{active}}}{M}} .
$$

推导依据是：$\mathrm{Var}(K)=E[K]=T_{\text{active}}/M$，每次故障的 downtime 视为近似独立、方差为 $(\tau/2+r)^2$，故总 downtime 的方差约为 $E[K](\tau/2+r)^2$；检查点项近似为确定性。这个正态/泊松近似适合“故障次数较多”的情况；当 $T_{\text{active}}/M$ 很小（例如几天的短作业），$K$ 的偏态明显，P95 应直接用泊松分位数或模拟。

以 $T_{\text{active}}=66$ 天 $=1{,}584$ h、$M=3.093$ h、$\tau=0.25$ h、$r=0.0833$ h、$c=0.00833$ h 为例：$E[T]\approx1{,}584\times(1+0.0673)+1{,}584\times0.0333\approx1{,}743$ h $\approx72.6$ 天；$\operatorname{SD}(T)\approx0.2083\times\sqrt{1{,}584/3.093}\approx4.7$ h，P95 用正态近似约 $1{,}743+1.645\times4.7\approx1{,}751$ h $\approx73.0$ 天。这个模型的尾部很窄，因为 66 天里平均发生约 512 次故障，大数定律把波动平均掉了。**真实训练为什么仍可能出现远超均值的 P95？** 因为故障并不独立：机架掉电、网络抖动、固件 bug、存储拥塞、任务排队都会造成相关的大段停机；此外，$M$ 本身在长作业期间会漂移（硬件老化、维护窗口），而排队时间 $Q$ 可能长达数小时到数天。因此工程上不能把上面的 P95 当承诺值；它只是“独立泊松下界”，真实报告应基于历史作业数据的经验分布或带相关故障的模拟。

### 排队、回滚与 loss spike：把中断来源补齐

完整有效时间可写成多个因子的乘积：

$$
\eta_{\text{total}} = \eta_{\text{ckpt}}\cdot\eta_{\text{queue}}\cdot\eta_{\text{data}}\cdot\eta_{\text{spike}},
$$

其中 $\eta_{\text{queue}}$ 反映排队等待（初始排队与每次重启后的重新排队），$\eta_{\text{data}}$ 反映数据加载/存储停顿，$\eta_{\text{spike}}$ 反映因 loss spike、数值异常或数据事故导致的回滚与重做。若只估计 $\eta_{\text{queue}} = T_{\text{active}}/(T_{\text{active}}+Q)$，66 天作业初始排队 12 h 的影响不到 1%；但在抢占式实例上，每次重启都可能重新排队，$Q$ 乘以期望故障次数后不能再忽略。对 loss spike，DeepSeek-V3 报告“全程没有不可恢复的 loss spike 与回滚”（[DeepSeek-V3](source:deepseek-v3-2024)，2024，技术报告），这是稳定性带来的 goodput 收益；反过来，MoE + Muon 系优化器可能出现的 loss spike 需要靠工程或算法手段处理。EnergyCal 在 4B MoE 上报告的方案，在开发集选定的较低学习率 MuonH 配方上，平均阈值化 loss-spike 负担降低 99.51%、最终几何平均困惑度降低 4.06%，代价是“适度的吞吐成本”（[EnergyCal](source:energycal-2026)，2026，预印本；单一规模实验，待独立复现）。这提醒我们：稳定性干预本身也是一项吞吐—goodput 权衡，需要同时报告。

### 成本：不只 GPU 小时

完整成本写为

$$
C_{\text{total}} = N_{\text{gpu}}\,T_{\text{wall}}\,p
+ C_{\text{storage}} + C_{\text{network}} + C_{\text{energy}} + C_{\text{redo}} + C_{\text{queue}} .
$$

$C_{\text{redo}}$ 是失败重跑消耗的 GPU 小时与存储/网络；$C_{\text{queue}}$ 是排队期间占用的配额或机会成本。Llama 3 的规模给了具体量级：16,384 张 H100、每卡 700 W TDP；其存储集群 240 PB、持续吞吐 2 TB/s、峰值 7 TB/s；检查点保存每卡 1 MB 到 4 GB 的状态（[Llama 3](source:llama3-2024)，2024，技术报告）。若按每卡 4 GB 的最坏情况，一个检查点约 $16{,}384\times4$ GB $=65.5$ TB；以 2 TB/s 持续写入需要约 32.8 s，以 7 TB/s 峰值约 9.4 s。这说明检查点写入量本身是存储与网络容量规划的一等公民：如果检查点间隔缩到每步（ByteRobust 的 every-step checkpointing 用 <0.9% 开销实现），写入量会随步数急剧上升，存储带宽与保留策略必须跟上。

能耗方面，16,384 张 H100 按 700 W 计约 11.5 MW；若 PUE 为 1.2，整站点约 13.8 MW。以 72.6 天（1,742 h）计，耗电约 $13.8\text{ MW}\times1{,}742\text{ h}\approx24.0$ GWh；按 0.07 美元/kWh 约 168 万美元。相比按每卡 2.5 美元/小时计算的 GPU 租用成本约 $16{,}384\times1{,}742\times2.5\approx7{,}140$ 万美元，电费是较小项，但如果是自建集群、含冷却/配电资本开支或高电价地区，这一项与 PUE 会更显著。能耗的测量边界与碳强度属于 [性能剖析、基准与能耗](topic:sys.hw.measure) 的能耗单元。

每有效 token 成本为

$$
\frac{C_{\text{total}}}{D_{\text{useful}}} .
$$

用上面的数字：$D_{\text{useful}}=15.6$T token、GPU 租用成本约 7,140 万美元，则约 4.58 美元/百万 token；若不计 goodput、按 66 天健康窗口算则是 4.16 美元/百万 token，差约 10%。作为对照，DeepSeek-V3 官方口径全流程 2.788M H800 GPU 小时、按 2 美元/小时为 557.6 万美元（不含前期研究与消融），对应预训练约 0.36 美元/百万 token（[DeepSeek-V3](source:deepseek-v3-2024)，2024，技术报告）；但这是不同模型（MoE 37B 激活）、不同硬件与单价、且未计失败/排队的数据，不能直接横向比较，只能说明“成本口径必须同时给全”。

下面的伪代码给出从日志估算 goodput 与时间到训练分布的最小流程。

```text
ESTIMATE_GOODPUT(logs, target_tokens, N_gpu, price):
  INPUT: 作业日志（步时间、故障事件、检查点提交与恢复时间、排队段）
         target_tokens D_star, GPU 数, 单价 p
  OUTPUT: eta_eff, goodput G, T_train 均值/P50/P95, 成本分解
  # 1) 从日志估计集群 MTBF 与恢复/检查点开销
  M       = healthy_hours / failure_count_effective   // 包含计划维护与相关故障
  tau     = median(checkpoint_interval_hours)
  c       = checkpoint_exposed_seconds / 3600
  r       = mean(recovery_seconds) / 3600
  # 2) 解析基准（独立泊松假设）
  eta_ckpt = 1 / (1 + (tau/2 + r)/M + c/tau)
  eta_queue = active_hours / (active_hours + queue_hours)
  eta_total = eta_ckpt × eta_queue × eta_spike
  # 3) 用经验 bootstrap / 泊松重采样给 P50/P95
  samples  = resample_failures(logs, B=10000)
  T_train  = D_star / (R_gpu × N_gpu × eta_total)
  # 4) 成本与报告
  cost     = N_gpu × T_train × p + storage + network + energy + redo
  return eta_total, T_train.quantiles([0.5, 0.95]), cost / D_star
```

## 手算示例：用 Llama 3 的数据复算有效时间

### 故障频率与平均停机时间

从 54 天、16,384 张 H100、419 次意外中断出发：

- 总 GPU 小时 $=16{,}384\times54\times24=2.123\times10^7$ GPU 小时。
- 等效单卡 MTBF $=2.123\times10^7/419\approx50{,}670$ GPU 小时；若假设故障独立，集群 MTBF $=50{,}670/16{,}384\approx3.09$ 小时，也就是平均每 3.1 小时一次意外中断。
- 若把 47 次计划内中断也算上，总中断 466 次，平均间隔 $1{,}296/466\approx2.78$ 小时；计划维护是“可预期但不可忽略”的停机。
- Llama 3 报告有效率高于 90%，即 54 天（1,296 h）内总停机少于 129.6 h；平均到 466 次中断，每次约 16.7 分钟。这与“自动故障定位 + 快速重启 + 检查点恢复”的工程能力一致，也说明不能把每次故障都按“几小时恢复”估算。

### 检查点间隔与有效时间

取 $M=3.093$ h（意外中断）、$\tau=15$ min、$r=5$ min、$c=0.5$ min：

$$
\eta_{\text{ckpt}}
= \frac{1}{1 + \frac{0.125+0.0833}{3.093} + \frac{0.00833}{0.25}}
= \frac{1}{1+0.0673+0.0333}
\approx0.909 .
$$

与 >90% 的报告相符。若使用最优间隔 $\tau^*=\sqrt{2Mc}$，在 $M=3.093$ h、$c=0.5$ min 下为约 13.6 min；若 $c$ 因异步检查点降到 0.1 min，$\tau^*\approx6.1$ min，但每次检查点的存储/网络量增加 2.5 倍。若恢复时间 $r$ 从 5 min 增到 30 min，$\eta$ 降为 $1/(1+(0.125+0.5)/3.093+0.0333)\approx0.810$，说明恢复练习与自动化比“更频繁检查点”更能提升有效时间。

### 把 goodput 折算成工期与 GPU 小时

健康窗口下 16,384 卡、41% MFU 的 405B 训练约需 66 天（见 [容量规划与扩展效率](unit:sys.train.efficiency.roofline)）。若 $\eta_{\text{eff}}=0.909$，则

$$
T_{\text{train}} \approx \frac{66}{0.909}\approx72.6\ \text{天},
\qquad
\text{GPU 小时} \approx 16{,}384\times72.6\times24\approx2.86\times10^7 .
$$

与健康窗口的 2.60e7 GPU 小时相比增加约 10%；按 2.5 美元/GPU 小时计，成本从约 6,490 万美元增到约 7,140 万美元。若系统能在 $\tau=15$ min 下做到 97% 的 ETTR（ByteRobust 报告在 9,600 卡三个月任务上达到 97%），则同样 66 天健康窗口只需约 68.0 天，GPU 小时约 2.67e7；这说明在万卡规模上，把有效时间从 91% 提到 97% 可以省下约 6%–7% 的 GPU 小时与成本，而这项改进往往比再把 MFU 从 41% 提到 43% 容易。

### MFU 与 goodput 的联合判断

把两个系统放在一起：系统 A MFU 55%、有效时间 80%，系统 B MFU 45%、有效时间 98%。按 $\mathrm{MFU}\times\eta_{\text{eff}}$：

$$
\mathrm{A}: 0.55\times0.80=0.440,
\qquad
\mathrm{B}: 0.45\times0.98=0.441 .
$$

两者“墙钟有效算力”几乎相同；如果目标损失所需的 $D^*$ 相同，它们的总工期也接近。但如果 B 的有效时间更稳定、P95 更短，B 在交付承诺上更可靠。只报 MFU 55% 的系统会让读者误以为快 22%，而实际有效算力几乎持平。

## 变体、比较与权衡

| 中断来源 | 常见量级或例子 | 影响的指标 | 可行缓解 | 残余代价 |
| --- | --- | --- | --- | --- |
| 硬件意外故障（GPU、NVLink、网卡、主机） | Llama 3：419 次/54 天/16K 卡；GPU 占 58.7% | MTBF、$\eta_{\text{ckpt}}$、P95 工期 | 健康检查、快速定位、热备、自动重启 | 恢复时间 $r$、重做 $\tau/2$、诊断期间资源占用 |
| 计划内维护（固件、配置、数据集更新） | Llama 3：47 次/54 天 | $\eta_{\text{total}}$、排队 | 错峰维护、灰度升级、热更新 | 仍需停机或重启；与训练窗口冲突 |
| 检查点写入与提交 | 每卡 1 MB–4 GB；2 TB/s 持续、7 TB/s 峰值 | $c$、存储带宽 | 异步检查点、分片并行、增量/去重 | 存储容量、网络带宽、提交延迟下的重做 |
| 重启排队与资源重调度 | 抢占实例、集群繁忙 | $Q$、P95 工期 | 预留池、warm standby、gang scheduling | 资源利用率下降、预约成本 |
| 数据加载/存储抖动 | 每步数据等待、读取拥塞 | $\eta_{\text{data}}$、步时间 | 预取、缓存、分片、局部副本 | 存储与内存成本、数据新鲜度 |
| loss spike / 数值异常回滚 | MoE/Muon 等稳定性问题 | $\eta_{\text{spike}}$、重做 | 监控、裁剪、稳定化方法（如 EnergyCal）、回退 | 吞吐下降、需要多规模复验 |
| 慢卡与长尾 | 同步训练中最慢 rank 决定步时间 | 步时间、MFU | 慢卡检测、隔离、集合通信缓解 | 检测开销、误隔离 |

联合报告清单（建议在论文/技术报告/内部周报中至少给出）：

| 字段 | 建议口径 | 用途 |
| --- | --- | --- |
| MFU 与 HFU | 写明 $N_{\text{act}}$、精度、稠密峰值、是否含重计算 | 比较算力兑现率与重算代价 |
| 有效时间占比 ETTR | 有用训练时间 / 墙钟，注明是否含计划维护与排队 | 把 MFU 折算为 goodput |
| goodput | 有效 token / 墙钟（与每卡） | 容量规划与成本 |
| 时间到训练 | $D^*$、均值、P50、P95，注明目标损失与置信区间 | 交付承诺 |
| MTBF/故障率 | 集群 MTBF、故障分类、相关故障比例 | 评估扩展后的停机风险 |
| 检查点设置 | $\tau$、$c$（暴露开销）、存储/网络带宽、恢复 $r$ | 复现有效时间并优化 $\tau$ |
| 每有效 token 成本 | GPU 小时单价 + 存储/网络/能耗/重跑 | 真实 TCO |
| 稳定性事件 | loss spike/回滚次数、处理策略、吞吐代价 | 评估 $\eta_{\text{spike}}$ |

## 常见误区、反例与成立边界

1. **“MFU 高就等于训练快”**。MFU 是健康计算窗口的算力兑现率，不含故障、检查点、排队与回滚。上面的 A/B 对比显示 55%×80% 与 45%×98% 的有效算力几乎相同；只报 MFU 会误导决策。
2. **“平均步时间乘步数就是工期”**。步时间的均值掩盖了故障与排队的尾部；P95 可能由相关故障、排队或存储拥塞主导。66 天的作业即使按独立泊松模型只有约 4.7 h 的标准差，真实 P95 仍可能远高于此，因为故障不是独立同分布的。
3. **“MTBF 是单卡属性，直接拿来算集群”**。同步训练中任何一张卡故障都可能重启整个作业；若单卡 MTBF 为 50,670 GPU 小时，16,384 卡集群的独立模型 MTBF 只有约 3.1 小时。故障还可能按节点/机架相关，实际集群 MTBF 更短；计划内维护与固件升级也要计入有效时间。
4. **“检查点越频繁越好”**。检查点有暴露开销 $c$ 与存储/网络成本；$\eta_{\text{ckpt}}$ 在 $\tau^*=\sqrt{2Mc}$ 处最优，过密会因 $c/\tau$ 降低有效时间。异步检查点可以降低 $c$，但仍有提交延迟、带宽与存储成本；若写入未提交前故障，恢复点仍是上一次已提交检查点。
5. **“异步检查点零成本，所以不用估存储”**。Llama 3 的检查点规模（每卡 1 MB–4 GB）与存储集群（240 PB、2 TB/s 持续、7 TB/s 峰值）说明检查点写入是突发大流量；every-step 检查点即使暴露开销 <0.9%，也会让写入总量随步数线性增加，需要增量/去重与保留策略。
6. **“成本就是 GPU 小时乘单价”**。失败重跑、排队、存储、网络、能耗与运维都应计入；上面的 405B 例子中，仅 goodput 折扣就把 GPU 租用成本从约 6,490 万美元推到约 7,140 万美元，另外还有 24.0 GWh 的站点用电。DeepSeek-V3 的 557.6 万美元也明确排除了前期研究与消融实验，引用时要带边界。
7. **“没有 loss spike 就没有稳定性损失”**。DeepSeek-V3 报告没有不可恢复的 loss spike 与回滚，这是很好的稳定性结果；但其他模型（尤其 MoE + Muon 系优化器）可能需要回滚或额外稳定化，EnergyCal 的 4B 实验显示稳定化方法能以适度吞吐代价大幅降低 loss-spike 负担（[EnergyCal](source:energycal-2026)，2026，预印本）。稳定性回滚会同时消耗 $\eta_{\text{spike}}$ 与重算成本。
8. **“用 97% 或 99.9% 的可用性数字外推任意规模”**。ByteRobust 的 97% ETTR 来自 9,600 卡、三个月的特定任务与系统；Llama 3 的 >90% 来自 16,384 卡的不同硬件与软件栈；gpu-resilience 对 1,056 卡、11.7M GPU 小时的分析还提示 H100 与 A100 的内存错误 MTBE 差异、以及应用层恢复能力不足，并预测更大规模需要约 5% 的过量配置（[GPU 韧性研究](source:gpu-resilience-2025)，2025，预印本）。这些数字都不能直接外推到任意集群、模型与故障环境。
9. **把“重启”当成“没有损失”**。重启后从检查点恢复，检查点之后的计算全部作废（重做）；即使检查点是 every-step，也仍有检测、调度、加载与通信组初始化等恢复时间。MegaScale 报告 2,048 卡初始化时间从约 1,047 s 降到 361 s，说明启动/通信组初始化本身就是可观的恢复成本（[MegaScale](source:megascale)，NSDI 2025，同行评议）。

假设被破坏时会发生什么？若故障按机架相关成簇，泊松模型低估 P95；若检查点写入与训练共享网络，检查点期间步时间变长，$c$ 不再是与训练无关的常数；若采用弹性训练并改变世界大小，恢复后需要重分片与重新调度，$r$ 与数据/优化器状态恢复语义都会变化；若使用抢占式实例，$Q$ 与 $\eta_{\text{spike}}$ 都可能上升，单价折扣必须按完整 $\eta_{\text{total}}$ 折算。这些情形的实现机制属于 [集群调度、容错与检查点](topic:sys.train.cluster) 与 [弹性与异步训练](unit:sys.train.cluster.elastic)。

## 研究前沿与开放问题

- **万卡有效训练时间**：Llama 3 405B 在 16K H100 上报告 >90% 有效训练时间，并披露 54 天 466 次中断（47 次计划、419 次意外）、78% 硬件归因、GPU 问题占 58.7%，以及检查点/存储规模（[Llama 3](source:llama3-2024)，2024，技术报告/预印本）。这些是可复算 goodput 的少见公开数据，但仍缺少完整的 P50/P95 工期与故障时间序列。
- **生产训练的故障恢复工程**：MegaScale 报告万卡生产任务在数周内修复与恢复超过 100 次，并用 heartbeat、诊断测试、3D 并行可视化与快速恢复来降低中断损失（[MegaScale](source:megascale)，NSDI 2025，同行评议）。其 MFU 55.2% 与恢复次数一起，才构成完整的效率图景。
- **高 ETTR 的可靠性系统**：ByteRobust 在超过 200,000 卡的平台上部署，报告三个月内识别 38,236 次显式故障与 5,948 次隐式故障；在 9,600 卡任务上达到 97% ETTR，通过 warm standby、in-place hot update 与每步检查点在 16,384 卡上实现最高 10.87 倍与 11.04 倍的恢复加速（[ByteRobust](source:byte-robust-2025)，2025，预印本）。这些数字尚未经过同行评议与独立复现，但给出了 ETTR 的明确目标与工程手段。
- **GPU 故障统计与过量配置**：对 1,056 张 A100/H100、11.7M GPU 小时的运营数据分析显示，H100 内存错误的 per-GPU MTBE 比 A100 低 3.2 倍，GPU 错误常因应用层恢复不足而导致作业失败，并预测更大规模需要约 5% 的过量配置（[GPU 韧性研究](source:gpu-resilience-2025)，2025，预印本）。这为容量规划的故障冗余提供了独立于厂商口径的证据。
- **稳定化方法的吞吐—goodput 权衡**：EnergyCal 针对稀疏 MoE 与 Muon 系优化器的 loss spike，在 4B 模型上以适度吞吐成本降低 99.51% 的平均阈值化 spike 负担与 4.06% 的最终几何平均困惑度（[EnergyCal](source:energycal-2026)，2026，预印本）。它是单规模、单模型的结果，仍需在更大规模与不同优化器上复验；但方法学上说明 goodput 模型应包含“稳定性干预”这一项。
- **检查点基础设施**：PyTorch Distributed Checkpoint 文档提供分片状态字典的并行保存/加载、加载时重分片与异步保存接口（[DCP 文档](source:pytorch-dcp-docs)，2025，官方文档；异步细节随版本变化）。检查点间隔优化、增量/去重与 checkpointless 的机制进展，见 [超大规模可靠性、checkpointless 与快速恢复](unit:sys.train.cluster.resilience)。

开放问题：① 如何在运行中在线估计 $\lambda$ 与相关故障率，并据此自适应调整检查点间隔（而不是用静态 $\tau^*$）？② 如何用少量生产日志估计 P95/P99 时间到训练，并把排队、抢占与存储拥塞纳入模型？③ checkpointless、热备与弹性重分片能把 $r$ 和 $\tau/2$ 压到多低，其帕累托边界在哪里？④ MFU、goodput、time-to-train 与每有效 token 成本能否形成统一的报告标准，避免只报最好看的数字？⑤ 如何量化 loss spike 回滚（$\eta_{\text{spike}}$）与稳定化方法的吞吐代价，使“稳定”与“高效”可比较？⑥ 能耗、碳排与大规模故障的冗余配置（如 5% 过量配置）如何进入总拥有成本？这些问题依赖真实生产日志、故障注入与可复现基准，公开数据仍然稀缺。

## 自测与面试追问

1. **计算题**：16,384 张 GPU 在 54 天内发生 419 次意外中断，等效集群 MTBF 是多少？若再考虑 47 次计划内中断，总中断的平均间隔是多少？答：总 GPU 小时 2.123e7，等效单卡 MTBF 约 50,670 GPU 小时，集群 MTBF 约 3.09 h；计入计划维护后，总中断 466 次，平均间隔约 2.78 h。
2. **推导题**：写出检查点间隔 $\tau$ 与有效时间占比的关系，并求使 $\eta_{\text{ckpt}}$ 最大的 $\tau^*$。为什么异步检查点让 $\tau^*$ 变小但不为零？答：$\eta_{\text{ckpt}}\approx1/(1+(\tau/2+r)/M+c/\tau)$，求导得 $\tau^*=\sqrt{2Mc}$。异步把暴露开销 $c$ 压小，$\tau^*$ 随之变小；但提交同步、存储/网络带宽、增量/去重开销与恢复元数据仍存在，所以 $c$ 不能严格为零，$\tau$ 也不能无限小。
3. **应用题**：系统 A MFU 55%、有效时间 80%，系统 B MFU 45%、有效时间 98%，其他条件相同且 $D^*$ 相同，哪个更快完成？答：有效算力分别为 0.440 与 0.441，几乎相同；B 的 P95 更可控。需要看两者的 MTBF、检查点与排队分布再作承诺。
4. **判断题**：一篇报告说“训练全程没有回滚，所以 goodput 等于 MFU”。这句话缺了什么？答：没有回滚只说明没有因 loss spike 等回滚，硬件故障、重启、检查点、排队与数据等待仍会降低有效时间；goodput 还要乘 $\eta_{\text{eff}}$，并定义有效 token 与墙钟窗口。
5. **设计题**：一个 405B 训练计划按健康窗口需要 66 天、16,384 张 H100，要求“P95 不超过 75 天”，你会如何配置检查点与冗余？提示：先估计集群 MTBF 与故障率随规模的变化；用 $\eta_{\text{ckpt}}$ 优化 $\tau$；用历史/模拟估计 P95 并加入排队与相关故障；预留 5%–10% 冗余或 warm standby；把结果代回 $T_{\text{train}}$ 与成本模型，核对 P95 是否达标。

## 参考资料与覆盖检查

- [Llama 3 技术报告](source:llama3-2024)（2024，技术报告/预印本）：54 天 466 次中断、419 次意外、78% 硬件归因、>90% 有效训练时间、检查点与存储规模。
- [MegaScale](source:megascale)（NSDI 2025，同行评议）：万卡生产任务数周内修复恢复超过 100 次、启动/诊断优化。
- [ByteRobust](source:byte-robust-2025)（2025，预印本）：ETTR 定义、97% ETTR（9,600 卡/三个月）、每步检查点 <0.9% 开销、warm standby/热更新恢复加速。
- [GPU 韧性研究](source:gpu-resilience-2025)（2025，预印本）：1,056 卡、11.7M GPU 小时的 A100/H100 故障统计、5% 过量配置预测。
- [EnergyCal](source:energycal-2026)（2026，预印本）：MoE/Muon loss spike 治理与吞吐—稳定性权衡（4B 规模）。
- [DeepSeek-V3 技术报告](source:deepseek-v3-2024)（2024，技术报告/预印本）：2.788M H800 GPU 小时、无不可恢复 loss spike 与回滚、成本口径。
- [PyTorch DCP 文档](source:pytorch-dcp-docs)（2025，官方文档）：分片检查点、重分片与异步保存接口。
- [MLPerf Training](source:mlperf-training)（2025，行业标准）：时间到目标质量的目标质量口径，可与 time-to-train 报告对照。

### 覆盖检查与边界

本单元覆盖 `sys.train.efficiency.goodput` 的全部要点：goodput = 有效 token / 墙钟时间并含故障、排队与恢复损失；MTBF、检查点间隔、恢复时间与重算损失的定量关系（推导与最优间隔）；time-to-train 的 P50/P95 口径与分布近似；成本包含失败重跑、存储、网络与能耗；MFU 与 goodput 的差异及联合报告清单。与相邻单元的边界：MFU/HFU 公式与口径在 [MFU 与有效算力](unit:sys.train.efficiency.mfu)；吞吐、$D^*/R$ 与每 token 成本的基本公式在 [吞吐、时间到收敛与成本](unit:sys.train.efficiency.throughput)；GPU 数、显存与网络账本在 [容量规划与扩展效率](unit:sys.train.efficiency.roofline)；故障分类、健康检查、checkpointless、弹性重分片与 DCP 机制在 [集群调度、容错与检查点](topic:sys.train.cluster)（尤其 `resilience`、`checkpoint`、`elastic` 单元）；优化手段的端到端收益在 [常见效率优化手段](unit:sys.train.efficiency.optimizations)；能耗测量与 PUE 口径在 [性能剖析、基准与能耗](topic:sys.hw.measure)。本单元不重复讲故障硬件机理、内核优化或 Roofline 归因。

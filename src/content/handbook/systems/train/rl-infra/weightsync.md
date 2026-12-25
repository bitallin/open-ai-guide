---
uid: sys.train.rl-infra.weightsync
kind: unit
title: "权重同步与并行重排"
description: "解释训练侧 FSDP/TP/PP 分片与推理侧 TP/EP 布局的差异，推导重排通信量、同步频率与 dtype/量化转换代价，并给出 colocate 与分离池下的同步协议与失效诊断。"
order: 2
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

策略更新完成后，rollout 引擎仍在用上一版权重生成下一批样本；如果不同步，样本分布会越来越旧，梯度与当前策略错位。最朴素的做法是训练侧保存 checkpoint，再让引擎从磁盘加载：一个 70B BF16 模型权重 140 GB，按 5 GB/s 的顺序读盘就要 28 秒，还不算序列化与引擎重启；若每个优化步同步，训练几乎无法推进。即使放进内存，布局也不一致：训练通常用 FSDP 把每个参数切到 16 张卡，或用 TP/PP 按隐藏维与层切分；推理引擎按注意力头与 KV 头做 TP、按专家做 EP，还可能把 QKV 融合或拆开、对词表做 padding、把权重量化成 FP8 或 AWQ。直接把同一个张量拷贝过去，目标 rank 根本不知道该拿哪一片。

本单元回答：**训练与推理的权重布局差在哪；如何用重排（reshard）而不是全量广播把权重送到目标 rank；要搬多少字节、花多少时间；同步频率如何影响策略新鲜度；BF16 训练如何与 FP8/AWQ 推理共存。** 学完你应能：

1. 画出 FSDP/TP/PP/EP 下参数元素到 rank 的映射，说明为什么同一参数在训练与推理由不同 rank 持有。
2. 推导全量 AllGather + 切片与布局感知重排的通信量与峰值显存差异，解释 HybridFlow 3D-HybridEngine 与 ReaL 的共同思路。
3. 用模型字节、链路带宽与转换流量手算同步时间，并选择每步同步或延迟 $k$ 步同步。
4. 解释 BF16→FP8/AWQ 的缩放与校准代价，识别量化重同步带来的训练—推理不一致风险。
5. 设计带版本号、双缓冲与缓存失效的原子切换协议，并诊断“只有部分 rank 更新”“权重换版后 reward 崩溃”等故障。

## 先修与直觉

需要先理解 [数据并行（DP / FSDP）](unit:sys.train.parallel.dp) 中参数/梯度/优化器状态的分片、[张量并行（TP）](unit:sys.train.parallel.tp) 的按头或按维切分、[流水线并行（PP）](unit:sys.train.parallel.pp) 的按层切分，以及 [专家并行（EP）](unit:sys.train.parallel.ep) 的按专家切分；集合通信的字节模型见 [集合通信与重叠](topic:sys.train.communication)，推理引擎如何按 TP/EP 加载权重见 [推理引擎](topic:sys.inf.engine)。前序的 [Rollout 生成与推理引擎](unit:sys.train.rl-infra.rollout) 解释了为什么需要同步。

直觉上，训练结束后每个 rank 手里是一本“撕成 16 份的教材”，每份写着若干页；rollout 引擎却要求每张卡拿到“按章节（头）装订的 4 本分册”，而且有 4 个副本都要整套。同步不是“把整套教材复印给所有人”，而是把每一页送到需要它的分册位置——这就是重排。用“全量 AllGather 再各取所需”等于给所有 16 张卡都印一套完整教材（16 份），而实际只需要 4 套（$R$ 个副本），多印的 12 套既占显存又占带宽。两条边界：第一，如果训练与推理的切分轴、顺序与并行组恰好对齐，部分参数可以本地复用，重排量下降；第二，重排需要在内存里同时容纳源分片与目标缓冲，峰值显存可能成为隐性瓶颈。

## 定义、符号与假设

设模型参数量为 $P$，权重每参数字节数为 $b_w$（BF16 为 2），模型字节 $M=P b_w$。定义：

- **布局（layout）**：把每个参数元素映射到“哪个 rank、哪个偏移、什么形状”的函数；训练布局记为 $\mathcal{L}_{\text{train}}$，推理布局记为 $\mathcal{L}_{\text{inf}}$。
- **重排（reshard）**：把分布式张量从一种切分方式变换到另一种切分方式，通常由 AllGather、切片、拼接（concat）、转置（all-to-all）与 P2P 组合完成。
- **训练并行**：$N$ 为 FSDP/数据并行组大小；TP 度为 $t$；PP 把层分到不同 stage；EP 把专家分到不同 rank。
- **推理副本**：$R$ 个 rollout 引擎副本，每个副本内部 TP 度为 $t'$，各副本独立持有整套权重，因此目标侧需要的唯一权重总量为 $R M$。
- **同步频率**：每 $k$ 个优化步同步一次；$k=1$ 表示每个 optimizer step 后同步。
- **版本（version）**：每次成功同步递增的单调整数；每个 sample 与每个引擎请求记录其生成时的版本。

**假设与口径**：GB 为 $10^9$ 字节，GiB 为 $2^{30}$；通信量按“每 rank 发送字节数”与“全网交付字节数”分别注明；示例假设有效 NVLink 带宽 200 GB/s、跨节点每卡 25 GB/s、HBM 带宽 3 TB/s，均是可替换的示例假设。忽略控制消息与小张量延迟；真实系统中大量逐层/逐参数消息的固定延迟会累积，必要时需要融合或分层通信。训练侧的 FP32 主权重与优化器状态不进入推理引擎，因此同步的是 BF16/FP8 等推理权重，而不是 16 字节/参数的完整训练状态。

## 推导：布局差异、通信量与同步时间

### 为什么“训练布局”与“推理布局”不同

1. **并行切分对象不同**：FSDP 把参数（以及优化器状态）沿参数维切成 $N$ 份，每个 rank 持有每个参数的大约 $1/N$；TP 沿隐藏维或注意力头切分，例如 QKV 输出维按头分到 $t$ 张卡；PP 按层分段，stage 0 持有前若干层；EP 把 MoE 专家分到不同 rank。推理引擎为了低延迟，通常按注意力头做 TP（且要把 KV 头整除或复制）、按专家做 EP，不一定使用 PP。结果：同一个参数元素在训练时属于 rank 5 的 FSDP 分片，在推理时可能属于 rank 2 的 TP 分片，或属于某个 EP 专家槽位。
2. **张量组织方式不同**：训练可能使用融合 QKV 矩阵、融合 gate/up 的 MLP、按 TP 顺序排列的头；推理引擎可能把它们拆成 q/k/v 三个张量，对 GQA 复制 KV 头，对 MLA 拆开低秩投影，对词表做 padding 以对齐内核。张量形状与元素顺序的变化意味着即使 rank 相同，也要做局部索引/拼接/转置。
3. **副本与分片数不同**：训练常是 16 卡 FSDP，推理可能是 4 个 TP=4 副本（16 卡）或 2 个 TP=8 副本（16 卡）；若总卡数相同，元素总量一样，但目标布局的“每 rank 需要的字节”与源布局完全不同。

### 通信量模型

**朴素做法：训练组内全量 AllGather，再本地切片。** 在 $N$ 卡环状 AllGather 中，每个 rank 发送 $(N-1)/N\cdot M$ 字节（接收同样量），最终每个 rank 都拥有完整模型：

$$
V_{\text{ag, per-rank}} = \frac{N-1}{N} M, \qquad
V_{\text{ag, total}} = (N-1) M,
$$

并且总参数显存为 $N\cdot M$（每 rank 一份完整模型）。若 $N=16$、$R=4$，就为 4 个副本多印了 12 份模型。

**布局感知重排。** 目标侧真正需要的唯一模型字节总量是 $R M$（每个副本一份完整模型；每个 TP rank 只拿 $M/t'$）。每个元素至少要送到每个副本一次，因此全网交付量下界约为 $R M$；若源 rank 与目标 rank 部分重合且能本地复用，可降到 $(R-1)M$ 甚至更低。重排可以只做“切片—发送—拼接”，不必让每个训练 rank 都物化完整模型：

$$
V_{\text{reshard, total}} \approx R M - \lambda_{\text{local}} M,
\qquad
V_{\text{reshard, per-train-rank}} \approx \frac{R M}{N} - \lambda_{\text{local}} \frac{M}{N},
$$

其中 $\lambda_{\text{local}}\in[0,1]$ 表示本地可复用的比例（同机同卡、TP 组对齐、同一 shard 恰好是目标所需时接近 1，否则接近 0）。通信时间由单秩最大发送量与链路带宽决定：

$$
T_{\text{sync}} = T_{\text{plan}} + \max_{r}\frac{B_r}{\beta_r} + T_{\text{convert}} + T_{\text{barrier}} + T_{\text{swap}}.
$$

$T_{\text{plan}}$ 可按参数名、形状、切分元数据离线计算并缓存；$T_{\text{convert}}$ 是 dtype/量化转换；$T_{\text{barrier}}$ 保证所有 rank 完成；$T_{\text{swap}}$ 是写引擎缓冲或指针切换。AllGather 的交换字节远大于直接重排，并且物化完整模型会挤占激活与训练状态显存；HybridFlow 的 3D-HybridEngine 与 ReaL 的 parameter reallocation 都属于“按训练/推理两套并行布局做参数重排/重分配，减少冗余物化与通信”的思路（[HybridFlow](source:verl-2024)，预印本，2024；[ReaL](source:real-2024)，预印本，2024）。

### 同步频率与策略新鲜度

每 $k$ 个优化步同步一次时，平均每步的同步开销降为 $T_{\text{sync}}/k$，但 rollout 可能用旧权重继续生成，步级策略滞后最高可达 $k$（token 级滞后还取决于生成与训练的并发方式，见 [异步 rollout 与策略滞后](unit:sys.train.rl-infra.async)）。设一次含 rollout 与训练的步时间近似为 $T_{\text{step}}$，则平均同步开销占比约为

$$
f_{\text{sync}} \approx \frac{T_{\text{sync}}}{k\,T_{\text{step}}},
\qquad
\overline{\text{lag}}_{\text{step}} \approx \frac{k-1}{2}\ \text{(同步生成、均匀到达时)}.
$$

当 $T_{\text{sync}}\ll T_{\text{step}}$（例如 0.1 s 对 200 s）时，$k=1$ 的额外开销不到 0.1%，显然应立即同步保持新鲜；只有 $T_{\text{sync}}$ 相对步时间不可忽略、或训练步很短时，才值得用 $k>1$ 换取带宽，并用重要性采样/裁剪处理滞后。同步发生在 **optimizer step 之后**，而不是每个 micro-batch 或梯度累积步之后；否则会把中间参数当作策略版本，既浪费带宽又产生无意义版本。

### dtype 与量化转换

训练侧权重以 BF16 保存（另有 FP32 主权重与优化器状态，不用于推理）；推理引擎可能需要 BF16、FP16、FP8（E4M3/E5M2）或 AWQ 4-bit。转换不是免费拷贝：

- **BF16→FP8**：需要读取 BF16（$2P$ 字节）、求缩放因子（amax 或 per-block max）、写入 FP8（$P$ 字节）。若 amax 与量化融合，一遍流量约 $3P$ 字节；若先单独求 amax 再量化，约 $5P$ 字节。
- **AWQ/4-bit**：需要分组缩放因子，且量化感知的缩放通常依赖激活校准统计；每个优化步重新校准几乎不可行，实践上要么定期量化，要么在权重更新后只做近似的重缩放，精度与稳定性需要验证。
- **FP16**：从 BF16 转 FP16 同样要一趟 $3P$ 字节读写，并注意动态范围变窄可能溢出。

量化还带来一个系统级后果：rollout 引擎的分布与训练侧 BF16 策略存在系统性差异，等效于一种“结构性 off-policy”；这与策略滞后不同，不会因同步更频繁而消失（详见 [Agentic RL 训练系统](unit:sys.train.rl-infra.agentic) 与 IsoExec 的目标）。

## 机制、伪代码与复杂度

### 布局转换的三类操作

- **拼接/切片（concat/slice）**：当训练 TP 度小于推理 TP 度，或推理要合并两个训练分片时使用；例如训练 TP=8、推理 TP=4，需要把相邻两个头的分片拼成一个更宽的 TP=4 分片。
- **重排/转置（all-to-all）**：当专家或头在不同 rank 集合间重新分布时使用；每个 rank 向多个目标发送不同片段，类似矩阵转置。
- **复制（broadcast/多播）**：同一片段要被 $R$ 个副本使用时发送多份；同节点可用 NVLink 多播或一次读多次写，跨节点需要多路发送。

同一节点内可用 CUDA IPC 句柄、NVLink P2P 或共享内存减少拷贝；跨节点用 NCCL AllGather/All-to-All/SendRecv 或 RDMA。对于 colocate 场景，训练与推理进程可能共享物理 GPU，重排完成后直接写入引擎的参数槽；对于分离池，还要加上网络传输和引擎侧同步。

### 原子切换协议

```text
输入: 训练分片 {S_r}, 版本 v, 目标布局 L_inf, 重排计划 plan(可缓存),
      同步模式: barrier 或 double-buffer
输出: 所有 rollout 引擎 rank 持有版本 v 的一致权重
1  等待 optimizer.step() 完成并确认所有 rank 的参数分片就绪 (barrier)
2  若布局未变: 复用缓存的 plan; 否则按参数名/shape/切分元数据生成
3  for 参数组 g in plan (按拓扑分组、尽量融合):
4      if 本地片段恰好可用: 直接取用或设备内拷贝
5      else: all_gather / all_to_all / send_recv 得到目标分片
6      if b_w 或量化格式变化: 量化/转换并生成/更新缩放因子
7      写入引擎备用缓冲区 (双缓冲) 或暂停引擎后写入当前缓冲
8  barrier; 递增 version=v; 原子发布版本号
9  使旧版本 KV/前缀缓存失效; 标记在途请求的版本; 后台释放旧缓冲
10 校验: 抽样 checksum / 参数哈希, 任一 rank 失败则 abort 整个版本
```

**复杂度**：直接重排的总交付量为 $O(R M)$（朴素全量 AllGather 为 $O(N M)$），每 rank 发送量约 $O(RM/N)$；显存从 $O(N M)$（全量物化）降到 $O(R M)$；若需要转换，额外 $O(P)$ 点对点读写；计划生成 $O(\#\text{参数})$，可静态缓存。**校验与原子性**是正确性要求：版本号未递增前，引擎不得读取半更新的权重；旧版本缓冲必须在所有旧请求结束后才能释放。

### 同步策略对比与选择

| 方案 | 传输量（约） | 峰值参数显存 | 阻塞与新鲜度 | 适用场景 |
| --- | --- | --- | --- | --- |
| checkpoint 落盘后引擎重载 | 读写各 $M$，I/O 极慢 | 每副本 $M$ | 阻塞数十秒，版本最新 | 冷启动、恢复；不适合每步同步 |
| 全量 AllGather 再切片 | $(N-1)M$，每 rank $(N-1)M/N$ | 训练侧 $N M$ | 阻塞、显存压力大 | 布局简单、$N$ 小、配置简单 |
| 布局感知重排（3D-HybridEngine/ReaL） | 约 $R M$，每 rank $R M/N$ | 约 $R M$ | 阻塞时间短、显存低 | 训练与推理并行度不同、大规模 |
| 每步同步（$k=1$） | 同上，每步一次 | 同上 | 策略最新，开销 $T_{\text{sync}}/T_{\text{step}}$ | 同步开销占比小（常见默认） |
| 延迟 $k$ 步同步 | 每步均摊 $1/k$ | 同上 | 策略滞后最高 $k$ 步 | 带宽极贵或步极短，需 off-policy 校正 |
| 双缓冲/流水线同步 | 同上，可重叠 | 额外一份旧缓冲 | 训练与传输重叠；需防止混合版本 | 异步 RL、长生成（见异步单元） |

## 手算示例：7B 与 70B 的重排与同步

### 示例 A：7B、FSDP-16 → 4 个 TP=4 副本

取 $P=7\times10^9$、BF16，$M=14$ GB；训练 $N=16$，推理 $R=4$ 个副本、每个 TP=4（共 16 个推理 rank）。

- 每个训练 rank 持有 $14/16=0.875$ GB；每个推理 rank 需要 $14/4=3.5$ GB。
- **朴素全量 AllGather**：每 rank 发送 $15/16\times14=13.125$ GB，全网发送 $16\times13.125=210$ GB，且每个 rank 物化 14 GB（总计 224 GB）。
- **布局感知重排**：目标侧总交付量 $R M=4\times14=56$ GB；每推理 rank 收 3.5 GB，总参数显存 56 GB。相比朴素做法，通信量少 $210/56=3.75$ 倍，显存少 4 倍（若本地复用更好，下界可到 $(R-1)M=42$ GB）。
- **时间**：机内有效 200 GB/s 时，朴素每 rank 需 $13.125/200=65.6$ ms；直接重排每 rank 需 $3.5/200=17.5$ ms。若跨节点有效 25 GB/s，则分别为 525 ms 与 140 ms。
- **频率**：若一步墙钟约 222 s（沿用 rollout 单元示例），17.5 ms 的同步占比约 0.008%；即使按 65.6 ms 也仅 0.03%。因此在 NVLink 域内，7B 规模下同步流量不是瓶颈，真正要小心的是显存峰值、版本一致与阶段切换；把 $k$ 设为 4 只会平白引入最多 4 步滞后。

### 示例 B：70B、FSDP-16 → 2 个 TP=8 副本（分离池）

取 $P=70\times10^9$、BF16，$M=140$ GB；$N=16$，$R=2$，每个副本 TP=8（共 16 个推理 rank）。

- 每个推理 rank 需要 $140/8=17.5$ GB；目标侧总交付 $R M=280$ GB。
- 每个训练 rank 持有 $140/16=8.75$ GB，需要向两个副本各送一份，发送 $2\times8.75=17.5$ GB；按 25 GB/s 需 0.7 s；若 16 个训练 rank 并行，聚合发送能力约 $16\times25=400$ GB/s，280 GB 约需 0.7 s。
- 若用朴素全量 AllGather：每 rank 发送 $15/16\times140=131.25$ GB，按 25 GB/s 需 5.25 s，且训练侧需物化 16 份共 2240 GB，直接在分离池场景下不可行。
- **BF16→FP8 转换**：读 BF16 140 GB、写 FP8 70 GB，融合 amax 时约 210 GB，按 3 TB/s 约 70 ms；若单独做一遍 amax 再量化（140+140+70=350 GB），约 117 ms。若引擎用 FP8、KV 用 BF16/FP8，则每步还要重新计算缩放因子；相比 0.7 s 的传输，转换本身不是主要项，但若再做 AWQ 校准，代价与稳定性风险会显著上升。
- 若一步墙钟 1000 s，0.7 s 同步占 0.07%；若为了省这 0.07% 而设置 $k=4$，会引入平均约 1.5 步的滞后与方差风险，通常不划算。

## 常见误区、反例与失效条件

1. **误区：权重同步就是写 checkpoint 再让引擎读。** 140 GB 按 5 GB/s 已需 28 s，而且还要引擎重启、显存重新分配、缓存失效；per-step 同步不可行。checkpoint 用于故障恢复，实时同步应走集合通信/设备内拷贝/共享内存，并缓存重排计划。
2. **误区：训练和推理 TP 度相同就不需要重排。** 即使 TP 度相同，FSDP 的分片轴与 TP 的头切分轴也不同；训练可能用融合 QKV、推理用分开的 q/k/v；GQA 的 KV 头在 TP 下可能复制；PP 层到 stage 的切分与引擎“每副本持有全部层”不同；EP 的专家槽位也可能不同。必须按参数名、形状与切分元数据建立映射，不能只看并行度数字。
3. **误区：每次同步都做全量 AllGather 最安全。** 全量 AllGather 让每个 rank 物化完整模型，内存峰值与通信量都按 $N$ 放大；在 $N=16$、$R=4$ 时通信量是直接重排的 3.75 倍。布局感知重排也能保证一致性，前提是重排计划正确并做校验；99% 的“安全”来自版本与原子切换，而不是把所有参数都复制一遍。
4. **误区：BF16→FP8 只是无损截断，缩放因子可以忽略。** FP8 只有有限的指数/尾数位，需要计算缩放因子并对溢出/下溢裁剪；per-block 缩放、动态 amax 历史与高精度累加都影响数值。AWQ 还依赖激活校准，逐优化步重校准不可行；引擎量化精度与训练 BF16 的差异会造成结构性 logprob 偏差，reward 可能在若干步后才崩塌。
5. **误区：同步只传参数，引擎的 KV/前缀缓存不受影响。** KV 是旧权重前向的结果；权重换版后继续用旧 KV，等于把旧策略的注意力状态接到新权重上，生成的 token 与 logprob 都不再对应任何一致策略。必须在版本切换时清空/隔离前缀缓存，并给在途请求标版本；否则异步/colocate 下会出现混合版本样本。
6. **误区：权重同步延迟只由带宽决定。** 实际还包括重排计划生成、逐层小消息的固定延迟、barrier 等待最慢 rank、量化转换、显存分配与引擎暂停/恢复。若把每个参数单独做一次 RPC，几万个小消息的延迟可达秒级；应融合参数组、按层流水、预分配缓冲与异步拷贝。

**失效条件**：重排时同时保留旧缓冲、全量模型与新缓冲导致 OOM；训练/推理 rank 映射在集群拓扑变化后失效；部分 rank 失败或 NCCL 超时导致“半版本”被发布；双缓冲切换时引擎仍在读旧缓冲；量化缩放因子未更新或与权重版本错配；词表 padding 与 tokenizer 不一致；权重形状变化（如 LoRA 合并、专家重排）使缓存计划失效；在途生成跨版本却只记录了一个版本号。

## 2024 年后的前沿与开放问题

- **HybridFlow 与 3D-HybridEngine**：verl 的工作把训练/推理并行布局统一到可切换的 actor 与资源池中，用 3D-HybridEngine 做参数重分片，减少同步通信与内存占用（[HybridFlow](source:verl-2024)，预印本，2024；[verl 文档](source:verl-docs)，官方文档，2025）。
- **参数重分配**：ReaL 把不同并行策略之间的参数重分配作为一等系统问题，计算重分配计划并在 GPU 间搬移参数，以支持训练与生成使用不同并行度（[ReaL](source:real-2024)，预印本，2024）。
- **异步与在途更新**：AReaL 把生成与训练解耦后，权重同步从“步末阻塞”变成持续/异步的数据流，需要版本化与滞后控制（[AReaL](source:areal-2025)，预印本，2025）；PipelineRL 在长序列生成尚未结束时向 rollout 推送新权重（in-flight weight update），把策略滞后压到 token 级（[PipelineRL](source:pipelinelr-2025)，预印本，2025）。
- **训练—推理一致性**：IsoExec 直接以消除 RL 系统中训练与推理不一致为目标（[IsoExec](source:isoexec-2026)，预印本，2026），其问题域与“量化同步、内核差异、MoE 路由”紧密相关；具体机制与适用边界应以原文和独立复现为准。
- **开放问题**：① 万亿参数模型能否做亚秒级、增量式（delta/low-rank/压缩）权重同步？② 如何在不重算整模型缩放因子的前提下安全地做 FP8/AWQ 重同步，并保证 logprob 一致？③ 自动生成拓扑感知的重排计划，并在节点/并行度变化后无停机重规划；④ 权重同步与生成完全重叠时，如何定义和验证 token 级版本一致？⑤ 同步、量化与 MoE 路由重放能否统一成一个“策略一致性层”？

## 自测与面试追问

以下 5 题用于自测，并非企业真题。

**1. 概念：为什么不能只把权重 broadcast 给推理引擎，而要做重排？** 训练与推理对参数的切分轴、并行组、张量组织（融合/拆分、头顺序、专家槽位）不同；同一参数元素在两侧属于不同 rank。broadcast 只能复制，不能改变布局，因此需要 AllGather/切片/拼接/all-to-all 等重排操作，把元素送到目标 rank 的正确位置。

**2. 计算：7B BF16、FSDP-16 到 4 个 TP=4 副本，全量 AllGather 与直接重排的通信量、显存各是多少？** $M=14$ GB。全量 AllGather：每 rank 发送 $15/16\times14=13.125$ GB，全网 210 GB，物化 224 GB；直接重排：目标总交付 $R M=56$ GB，每 rank 3.5 GB，参数显存 56 GB。按 200 GB/s，前者每 rank 约 65.6 ms，后者约 17.5 ms。

**3. 计算：70B BF16、16 训练 rank、2 个 TP=8 副本，跨节点 25 GB/s，一次直接重排需要多久？转换 FP8 呢？** 每训练 rank 发送 $2\times140/16=17.5$ GB，25 GB/s 下约 0.7 s；总交付 280 GB，聚合带宽 $16\times25=400$ GB/s 也约 0.7 s。FP8 转换一遍约 210 GB 读写，3 TB/s 下约 70 ms；若单独求 amax 再量化约 117 ms。

**4. 设计：什么情况下应该延迟 $k$ 步同步？如何验证这个选择？** 当 $T_{\text{sync}}/T_{\text{step}}$ 不可忽略（例如跨网络同步占 5% 以上）、或训练步很短而同步成为主要开销时，可尝试 $k>1$ 并把平均开销降为 $T_{\text{sync}}/k$。必须同时测量策略滞后分布（步级与 token 级）、clip fraction、KL、reward 曲线与样本效率；若奖励或稳定性变差，应回到 $k=1$ 或配合重要性采样/裁剪（见异步单元）。

**5. 诊断：切换到 FP8 rollout 后，reward 先升后降，日志显示权重版本一致，可能哪里有问题？** 版本一致排除策略滞后后，优先检查数值一致性：FP8 缩放因子是否按正确粒度/per-block 计算并在每次同步更新；是否做了 amax 校准或 AWQ 校准；引擎 KV 精度与注意力实现是否与训练差异过大；前缀 KV 是否在换版后未失效；是否有 tokenizer/模板差异导致 logprob 偏差；是否只同步了部分参数（层/LoRA/专家）。可在固定 prompt 上比较两引擎逐 token logprob、奖励分布和梯度方向，定位是量化误差还是缓存/版本问题。

## 参考资料

- [HybridFlow: A Flexible and Efficient RLHF Framework](source:verl-2024)：预印本（2024）；单控制器与 3D-HybridEngine 重分片。
- [ReaL: Efficient RLHF Training of Large Language Models with Parameter Reallocation](source:real-2024)：预印本（2024）；训练/生成并行布局间的参数重分配。
- [verl documentation](source:verl-docs)：官方文档（2025）；混合引擎与并行配置的一手说明。
- [AReaL: A Large-Scale Asynchronous Reinforcement Learning System for Language Reasoning](source:areal-2025)：预印本（2025）；异步解耦下的权重同步与滞后控制。
- [PipelineRL: Faster On-policy Reinforcement Learning for Long Sequence Generation](source:pipelinelr-2025)：预印本（2025）；长序列生成期间的 in-flight 权重更新。
- [IsoExec: Eliminating Training-Inference Mismatch in LLM Reinforcement Learning Systems](source:isoexec-2026)：预印本（2026）；训练—推理一致性问题。

## 覆盖检查与边界

本单元覆盖 `sys.train.rl-infra.weightsync` 的全部要点：① 训练侧 FSDP/TP/PP 分片与推理侧 TP/EP 切分不同，说明了按参数名/形状/切分元数据建立重排映射的必要性；② 推导了全量 AllGather 与布局感知重排的通信量/显存差异，并介绍 HybridFlow 3D-HybridEngine 与 ReaL 的参数重排/重分配思路；③ 给出同步频率 $k$、同步开销占比、步级滞后的关系，并用手算比较每步与延迟同步；④ 说明了 BF16/FP16/FP8/AWQ 的转换流量、缩放校准与一致性风险。边界：各并行维的切分与通信原语归 [并行策略](topic:sys.train.parallel) 与 [集合通信与重叠](topic:sys.train.communication)；训练与推理引擎内存管理归 [显存管理与重计算](topic:sys.train.memory) 与 [推理引擎](topic:sys.inf.engine)；本单元只讨论“权重如何在训练/推理布局之间搬移与换版”。政策滞后、重要性采样与异步队列见 [异步 rollout 与策略滞后](unit:sys.train.rl-infra.async)；模板/tokenizer/logprob/MoE 路由导致的数值不一致见 [Agentic RL 训练系统](unit:sys.train.rl-infra.agentic)；本主题聚焦 RL 训练系统编排，不展开引擎内部 kernel 与通用服务扩缩容（归 [推理服务系统](topic:sys.inf.serving)）。

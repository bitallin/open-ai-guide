---
uid: sys.train.rl-infra.async
kind: unit
title: "异步 rollout 与策略滞后"
description: "推导异步 rollout 下的策略滞后、重要性采样方差与裁剪偏差，比较同步/流水线吞吐与样本效率，并给出 staleness 控制、版本化与部分回放的可复现设计。"
order: 4
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

同步 RL 的每一轮都有一道屏障：rollout 把整批样本生成完，训练才开始；训练结束并同步权重后，下一轮 rollout 才能开始。若 rollout 与训练使用分离的资源池，一轮里两个池各忙一段时间、其余时间互相等待，固定配比下利用率可能只有一半；即使全部 GPU 时分复用，批内长尾（少数 8K–16K 的长回答）也会让所有短样本与训练一起等。异步 rollout 把生成与训练流水化：训练器消费已经完成的样本，rollout 引擎继续生成下一批。但新样本可能由旧版策略生成——策略滞后（policy lag）让梯度基于旧分布，产生 off-policy 偏差；过度异步时，裁剪比例上升、KL 漂移、奖励曲线震荡甚至崩塌，样本效率反而下降。

本单元回答：**滞后如何量化；为什么需要重要性采样或裁剪，它们在长序列下为什么方差大；staleness 阈值、同步频率与部分回放如何控制偏差；版本化控制面如何保证可复现；怎样用吞吐—质量曲线选择异步程度。** 学完你应能：

1. 定义步级与 token 级策略滞后，写出基于行为策略样本的重要性采样策略梯度与 token 级裁剪目标。
2. 推导序列重要性权重的方差随序列长度与每 token 偏差增长的关系，计算有效样本量并解释长思维链为何更敏感。
3. 比较同步、双缓冲流水线与有界异步的吞吐与滞后，用手算给出“GPU 配比—周期—平均 token 滞后”的权衡表。
4. 设计 staleness 阈值、版本化样本、部分轨迹复用与部分回放的系统机制，并说明对可复现性的要求。
5. 区分策略滞后与训练—推理数值不一致，诊断异步训练中奖励停滞的常见原因，并设计吞吐—质量实验。

## 先修与直觉

需要先理解 [大语言模型的强化学习](topic:core.rl.llm-rl) 中的策略梯度、PPO 裁剪目标与 KL 正则，以及 [Rollout 生成与推理引擎](unit:sys.train.rl-infra.rollout) 的生成流程、[权重同步与并行重排](unit:sys.train.rl-infra.weightsync) 的版本切换、[编排框架](unit:sys.train.rl-infra.orchestration) 的资源池。更系统的 RLVR 算法背景见 [可验证奖励强化学习](topic:core.rl.rlvr)。

直觉上，异步系统像餐厅同时准备下一桌的菜而上菜上一桌：厨师（rollout）按当前菜谱做菜，服务员（训练）把已经做好的菜端走；如果菜谱（策略权重）在菜没做完时换了，桌上就会出现“半份旧菜谱、半份新菜谱”的菜。重要性采样相当于给旧菜谱做的菜贴一个“折算系数”，按新旧菜谱概率比重新加权；裁剪则把系数限制在 $[1-\epsilon,1+\epsilon]$ 内，防止某道菜的权重过大。两条边界必须牢记：第一，序列级概率比是每 token 概率比的乘积，长序列会让权重方差指数增长，所以 **token 级裁剪与有限滞后** 比“给整条轨迹乘一个大权重”稳健得多；第二，同步下的权重差（policy lag）与同版本下引擎/训练内核差异（train-inference mismatch）是两种不同来源的偏差，都表现为“采样分布与训练分布不同”，但修复手段不同（后者见 [Agentic RL 训练系统](unit:sys.train.rl-infra.agentic)）。

## 定义、符号与假设

设当前训练策略为 $\pi_\theta$，训练步计数为 $v$；生成某条轨迹时使用的行为策略为 $\mu=\pi_{\theta_b}$，版本记为 $v_b$。定义：

- **步级滞后（step lag）**：$s = v - v_b$，即该样本生成后、被用于梯度更新前，策略经历了多少次优化器步。
- **token 级滞后（token lag）**：生成第 $t$ 个 token 到它被用于梯度计算之间的优化器步数；当权重在一条序列生成中途更新（in-flight update）时，同一条序列的不同 token 可以有不同的 token lag。
- **staleness 上界**：系统允许的最大步级滞后 $S_{\max}$；$s>S_{\max}$ 的样本被丢弃、截断或降权。
- **行为 logprob**：生成时引擎记录的逐 token $\log \mu(a_t\mid h_t)$；它必须与采样时的策略和数值路径一致，否则重要性比从一开始就是错的。
- **on-policy / off-policy**：$s=0$ 且无结构性数值差异时近似 on-policy；$s>0$ 时梯度按 off-policy 处理。

**符号与假设**：一条序列 $y=(y_1,\dots,y_L)$，长度 $L$；优势估计 $\hat A_t$（token 级）或 $\hat A$（序列级）。推导方差时假设各 token 的对数概率比近似独立同分布、方差为 $\sigma^2$；真实系统中相邻 token 高度相关、分布有偏，因此推导只用于量级判断。文档中的吞吐数字与 $T_r,T_t$ 均是可替换示例；假设同构 GPU、无尾部与同步开销的理想流水线，用于说明工作守恒与滞后下界。

## 推导：off-policy 目标、方差与吞吐

### 1. 重要性采样梯度

on-policy 策略梯度为

$$
\nabla_\theta J(\theta) = \mathbb{E}_{y\sim \pi_\theta}\left[\nabla_\theta \log \pi_\theta(y)\,\hat A(y)\right].
$$

样本来自行为策略 $\mu$ 时，利用恒等式 $\pi_\theta(y)=\mu(y)\cdot \pi_\theta(y)/\mu(y)$ 可改写为

$$
\nabla_\theta J(\theta) = \mathbb{E}_{y\sim \mu}\left[w(y)\,\nabla_\theta \log \pi_\theta(y)\,\hat A(y)\right],
\qquad
w(y) = \frac{\pi_\theta(y)}{\mu(y)} = \prod_{t=1}^{L}\frac{\pi_\theta(y_t\mid h_t)}{\mu(y_t\mid h_t)}.
$$

这就是序列级重要性采样（importance sampling，IS）。$w(y)$ 无偏但方差大：它要求行为策略在整条序列的每个前缀上都有足够覆盖；若某个 token 在 $\mu$ 下概率很小而 $\pi_\theta$ 下概率变大，乘积极易爆炸。实际实现通常使用 **token 级比率** $\rho_t = \pi_\theta(y_t\mid h_t)/\mu(y_t\mid h_t)$，并配 PPO 风格裁剪：

$$
L^{\text{clip}}(\theta) = \mathbb{E}_{t}\left[\min\left(\rho_t \hat A_t,\ \operatorname{clip}(\rho_t,1-\epsilon,1+\epsilon)\,\hat A_t\right)\right].
$$

注意标准 PPO 的 $\rho_t$ 通常是当前策略与“更新前旧策略”之比；在异步系统中，采样策略 $\mu$ 可能比旧策略更旧，因此 $\rho_t$ 在优化器步开始时就可能偏离 1，裁剪的假设（允许小范围偏离）更容易被破坏。**截断重要性采样（truncated IS，TIS）** 则用 $\tilde\rho_t=\min(\rho_t,C)$ 限制上界，换取方差有界，但会引入偏差；$C$ 太小梯度失真，太大方差仍高，需要在验证集/训练曲线上选。除此之外，KL 正则（对 reference 或对行为策略）只约束策略漂移，不能替代对陈旧样本的修正。

### 2. 方差随序列长度与每 token 偏差增长

令 $z_t=\log \pi_\theta(y_t\mid h_t)-\log \mu(y_t\mid h_t)$，假设 $z_t$ 独立同分布、均值 0、方差 $\sigma^2$（实际均值通常非零，但这里只看方差量级）。序列对数比 $Z=\sum_t z_t$ 的方差为

$$
\operatorname{Var}(Z) = L\sigma^2,
\qquad
w(y)=e^{Z}.
$$

若进一步取 $Z\sim\mathcal{N}(-\sigma_Z^2/2,\ \sigma_Z^2)$（使 $\mathbb{E}[w]=1$），则 $\mathbb{E}[w^2]=e^{\sigma_Z^2}$。用有效样本量 $\mathrm{ESS}=(\sum_i w_i)^2/\sum_i w_i^2$ 衡量重加权后的信息量，有

$$
\frac{\mathrm{ESS}}{N} \approx \frac{1}{1+\operatorname{Var}(w)} = e^{-\sigma_Z^2} = e^{-L\sigma^2}.
$$

取值示例（仅演示公式）：每 token 对数比标准差 $\sigma=0.01$、$L=2048$ 时，$\sigma_Z=\sqrt{2048}\times0.01\approx0.452$，$\mathrm{ESS}/N\approx e^{-0.204}\approx0.82$；$\sigma=0.02$ 时 $\sigma_Z\approx0.905$，$\mathrm{ESS}/N\approx0.44$；$\sigma=0.05$ 时 $\sigma_Z\approx2.26$，$\mathrm{ESS}/N\approx0.006$。也就是说，每 token 2% 的对数概率偏差在 2K 序列上只剩约 44% 的有效样本，5% 时只剩不到 1%；长思维链（4K–32K）与多轮 Agent 轨迹的 token 数更大，**序列级 IS 基本不可用**，必须依赖 token 级裁剪、限制滞后与改进同步，而不是只把序列权重截断。

### 3. 吞吐：同步、流水线与分离池

设一个 batch 的 rollout 工作量为 $W_r$ GPU·秒，训练与参考打分工作量为 $W_t$ GPU·秒，总卡数 $N=N_r+N_t$。

- **colocate 同步**：所有卡先 rollout 再训练，理想步时间为 $(W_r+W_t)/N$。这是 work bound，无滞后。
- **分离池同步**：固定 $N_r,N_t$，每步先 rollout 后训练并 barrier，墙钟为 $T_r+T_t=W_r/N_r+W_t/N_t$；两池在另一阶段空闲。若按工作量配比 $N_r:N_t=W_r:W_t$，则两阶段时间相等，墙钟为 $2W/N$，比 work bound 多出一倍空闲。
- **分离池流水线（异步）**：rollout 与训练重叠，周期 $T_{\text{pipe}}\approx\max(T_r,T_t)$，相对同步分离的加速比为

$$
\frac{T_{\text{sync, sep}}}{T_{\text{pipe}}}
= \frac{T_r+T_t}{\max(T_r,T_t)}
= 1+\frac{\min(T_r,T_t)}{\max(T_r,T_t)} \le 2.
$$

在单步流水的两阶段系统中，若 rollout 批在训练进行时继续生成，平均 token 滞后约为

$$
\overline{\Delta}_{\text{tok}} \approx \frac{T_t}{T_r},
\qquad
s_{\max} \approx 1\ \text{（一版在途）}.
$$

因为训练结束时权重更新，下一批 rollout 中在更新前生成的比例约为 $T_t/T_r$，这些 token 的行为版本比当前训练版本旧一步，其余 token 来自新版本。若训练本来就要对同一批数据做多步更新或权重延迟 $k$ 步同步，滞后还要叠加 $(k-1)/2$ 量级。由此得到一个关键权衡：**想让流水线更快，就让 $T_r$ 与 $T_t$ 接近（配比均衡），但此时 $T_t/T_r\approx1$，平均 token 滞后接近 1 步；想让滞后小，就让训练侧分到更多卡使 $T_t\ll T_r$，代价是 rollout 成为周期瓶颈，速度下降。**

### 4. staleness 控制与队列

除了限制 $S_{\max}$，系统还需控制队列深度与生产/消费速率。用 Little 定律描述在途样本数 $E=\lambda W$（$\lambda$ 为吞吐，$W$ 为样本在系统中的平均停留时间）；若 rollout 生产快于训练消费，队列增长、停留时间与滞后随之增长。控制手段包括：训练侧限流（每步最多消费 $B$ 条、每次只取版本差 $\le S_{\max}$ 的样本）、rollout 侧背压（队列满时暂停提交新 prompt）、动态调整生成副本或一次生成的样本数、丢弃过期样本并记录丢弃率、把长样本拆成部分轨迹稍后继续（partial rollout）。丢弃会降低样本效率：若丢弃率为 $d$，有效吞吐约为 $(1-d)$ 倍；**按整个样本丢弃比例过高时，异步带来的加速可能被完全抵消**，这也是要尽量用 token 级裁剪/部分轨迹而不是整条丢弃的原因。

## 机制、伪代码与复杂度

### 版本化样本与异步控制面

每条轨迹/每个 token 至少要记录：样本 ID、prompt ID、生成时策略版本 $v_b$、完整 token id、行为 logprob、stop reason、采样参数、模板/tokenizer 哈希、引擎 ID、时间戳；若 token 级权重在生成中途更新，还要记录每个 token 的版本或允许分段记录。训练侧记录当前版本 $v$，按 $(v-v_b)$ 过滤或加权；任何重放、断点恢复与离线审计都以这些字段为准。只保存文本而不保存 token/logprob/版本，后续既算不出正确比率，也无法复现实验。

### 异步训练循环

```text
输入: prompt 流 D, rollout 池, 训练池, 最大滞后 S_max,
      权重同步周期 k, 校正: clip / TIS / KL
输出: 训练后的策略, 吞吐与质量指标
1  rollout worker 循环:
2      组装 prompt 请求, 读取当前已发布版本 v_pub
3      生成 token; 每条记录 (v_pub, behavior logprob, finish_reason)
4      完成或超时后写入样本队列; 队列满则背压等待
5  trainer 循环:
6      从队列取样本; s ← v_train - v_sample
7      if s > S_max: 丢弃或截断过期 token, 计数 discard_rate
8      计算 token 比率 rho = pi_theta / pi_behavior
9      rho ← clip(rho, 1-eps, 1+eps) 或 min(rho, C) (TIS)
10     组 batch; 计算 clipped 目标 + KL(pi_theta || pi_ref); 更新 theta
11     v_train += 1
12     if v_train % k == 0: 将新权重重排并同步到 rollout; v_pub ← v_train
13     记录 lag 分布、clip_fraction、ESS、KL、reward、tokens/s、discard_rate
14     若指标异常 (KL 突增/奖励下降/裁剪率>阈值): 收紧 S_max 或降低生产速率
```

**复杂度**：每 token 的额外存储约为 4 字节行为 logprob 加版本元数据；比率与裁剪是逐 token 的 $O(N)$ 计算；过滤与打包的 CPU 开销 $O(\text{样本数})$；队列内存与在途 token 数成正比。主要系统风险不是算力，而是版本/队列状态的一致性：控制器重启、权重只同步到部分副本、样本乱序到达、队列积压都需要显式处理。

### 部分轨迹与部分回放

- **部分轨迹（partial rollout）**：长回答达到单批 token 预算或最大长度时，不整条丢弃，而是保存已生成前缀与元数据，下一轮或稍后继续生成；Kimi k1.5 的技术报告把 partial rollout 用于长推理轨迹复用，避免因长度上限浪费已生成内容（[Kimi k1.5](source:kimi-k15-2025)，技术报告/预印本，2025）。系统侧要点是：前缀可能来自旧版本，续写前要么按新版本重算前缀 logprob，要么在 loss 中用 mask/IS 区分新旧段；若能保留 KV 缓存，可省去前缀 prefill，但必须确认版本与缓存一致。
- **在途权重更新（in-flight weight update）**：生成尚未结束时推送新权重，使后续 token 立即使用新策略，从而把 token 级滞后限制在很小范围。PipelineRL 以此在长序列生成上保持接近 on-policy 并实现流水线加速（[PipelineRL](source:pipelinelr-2025)，预印本，2025）；它要求引擎支持暂停/切换权重、逐 token 版本记录与对旧段 logprob 的校正。
- **部分回放（replay）**：保留最近若干版本的样本，按比例混入新 batch，以提高样本利用率或平滑方差；必须限制回放年龄、按版本过滤并配合 IS/裁剪，否则等价于人为放大滞后。on-policy RL 通常不设长期 replay buffer，异步队列本身已经是一种有限的隐式回放。

## 手算示例：吞吐、滞后与样本效率

### 示例 A：8 卡 7B 的配比—周期—滞后表

沿用 rollout 单元的示例工作量：$W_r=1400$ GPU·s（rollout）、$W_t=367$ GPU·s（训练+参考+奖励），总工作量 1767 GPU·s，8 卡下界约 221 s；colocate 顺序执行约 222 s，滞后为 0。若使用分离池并按不同配比异步流水，取 $T_r=W_r/N_r$、$T_t=W_t/N_t$、异步周期 $\max(T_r,T_t)$、同步分离墙钟 $T_r+T_t$、平均 token 滞后 $T_t/T_r$：

| rollout/训练卡数 | 同步分离墙钟（s） | 异步周期（s） | 相对同步分离加速 | 平均 token 滞后（步） |
| --- | ---: | ---: | ---: | ---: |
| 6 / 2 | 233.3 + 183.5 = 416.8 | 233.3 | 1.79 | 183.5/233.3 ≈ 0.79 |
| 5 / 3 | 280.0 + 122.3 = 402.3 | 280.0 | 1.44 | 122.3/280.0 ≈ 0.44 |
| 4 / 4 | 350.0 + 91.8 = 441.8 | 350.0 | 1.26 | 91.8/350.0 ≈ 0.26 |
| 8 / 0（colocate 同步） | 221（顺序） | 221 | 1.00 | 0 |

读法：均衡配比（6/2）异步加速最大，但平均 token 滞后约 0.79 步；给训练更多卡（4/4）滞后降到 0.26 步，但异步周期变长、相对加速仅 1.26。若同时要求 $S_{\max}=1$，4/4 配比所有 token 的滞后都 $\le 1$，6/2 配比也满足步级上界但平均更旧、裁剪压力更大。还要注意 colocate 同步的 221 s 并不比异步差：在理想同构、无尾延迟假设下，它直接达到 work bound；异步的收益主要来自消除分离池空闲、长尾与同步屏障（以及与训练并行时隐藏环境/数据等待），代价是滞后与版本复杂度。

### 示例 B：序列级 IS 的方差与有效样本量

设每 token 对数比近似独立、标准差 $\sigma=0.02$，序列长度 $L=4096$：

$$
\sigma_Z = \sqrt{L}\,\sigma = 64\times0.02 = 1.28,
\qquad
\frac{\mathrm{ESS}}{N}\approx e^{-\sigma_Z^2}=e^{-1.638}\approx 0.194.
$$

也就是说，序列级 IS 下平均只有约 19% 的样本“有效”；若 $\sigma$ 升到 0.05，$\sigma_Z=3.2$，$\mathrm{ESS}/N\approx e^{-10.24}\approx 3.6\times10^{-5}$，几乎完全失效。换成 token 级裁剪，$\rho_t$ 被限制在 $[1-\epsilon,1+\epsilon]$（如 $\epsilon=0.2$），方差被控制住，但当真实比率大量落在裁剪区外时，梯度是有偏的。由此可以理解为什么异步系统要尽量降低 $T_t/T_r$、限制 $S_{\max}$、缩短反馈回路（in-flight 更新），并用 clip fraction 与 ESS 监控是否“校正过头”。

### 示例 C：丢弃率对有效加速的抵消

假设 6/2 配比下异步相对同步分离的周期加速为 1.79；若设置 $S_{\max}=1$ 并对所有 $s>1$ 的样本丢弃，假设丢弃率为 10%，则有效吞吐约为 $1.79\times(1-0.10)\approx1.61$；若丢弃率升到 30%，则约 1.25，且被丢弃的样本若与长度/难度相关，还会改变训练分布。这说明“用丢弃换简单”只适合丢弃率很低的情况；更好的做法是 token 级版本记录与部分轨迹复用。若丢弃率与质量损失同时存在（例如奖励下降 5%），定义有效 goodput 时可再乘质量因子，但质量因子必须由受控实验测量，不能拍脑袋假设。

## 对比与变体

| 方案 | 资源利用 | 策略滞后 | 校正/控制手段 | 实现复杂度 | 适用场景 |
| --- | --- | --- | --- | --- | --- |
| 同步 colocate | 理想 work bound，阶段切换有开销 | 0 | 不需要 IS（但需对齐数值） | 低 | 同构集群、单作业、rollout 占比高 |
| 同步分离池 | 两池互相等待，最多损失约一半 | 0 | 同上 | 中 | 需要独立扩缩容、异构硬件 |
| 双缓冲异步（1 步在途） | 接近 $\max(T_r,T_t)$ | 步级约 1，平均 token 滞后 $T_t/T_r$ | token 裁剪、版本过滤、$\epsilon$ | 中 | 长思维链 rollout 主导 |
| 有界异步（$S_{\max}$） | 取决于阈值与队列 | 有上界但分布更宽 | 丢弃/降权、TIS、KL、背压 | 高 | 大规模异步 RL（AReaL 类） |
| 在途权重更新/部分轨迹 | 高，减少尾部浪费 | token 级小滞后、前缀可能旧版 | 逐 token 版本、重算/掩码、TIS | 很高 | 长序列、多轮 Agent（PipelineRL/Kimi 类） |

| 校正手段 | 方差 | 偏差 | 成立条件与风险 |
| --- | --- | --- | --- |
| 序列级 IS | 随 $L\sigma^2$ 指数增长 | 无偏（理论上） | 仅适合很短序列或极小差异；长序列 ESS 极低 |
| token 级 IS | 随 $L$ 增长但较缓 | 无偏（理论上） | 需要逐 token 行为 logprob；仍有高方差 |
| TIS 截断 | 有界 | 有偏 | 上界 $C$ 难选；过小压制学习、过大无效 |
| PPO clip | 有界 | 有偏 | 假设采样策略与当前策略接近；滞后大时大量 token 被裁剪 |
| KL 正则 | 降低漂移 | 改变目标 | 只约束到 reference 的距离，不修正陈旧样本 |
| 丢弃过期样本 | 降低 | 改变数据分布 | 丢弃率与样本难度相关时引入选择偏差 |

**为什么选 A 而不是 B**：若目标只是训练稳定且集群同构，colocate 同步最简单、无滞后；只有当你已经处于分离池、或有明显长尾/异步环境等待可隐藏时，异步才有净收益。异步程度的选择应遵循“先用小 $S_{\max}$ 与在途更新，把滞后压在 token 级；只有当吞吐仍受队列/资源配比限制时，才放宽滞后并配合 token 级裁剪/TIS”。不能仅凭“异步更快”就把 $S_{\max}$ 调大。

## 常见误区、反例与失效条件

1. **误区：异步一定比同步快。** 由 work bound，同构同卡数下理想 colocate 同步已接近总工作量下界；异步只在分离池消除空闲、隐藏长尾/环境等待或允许异构资源时才有净加速，且要付出滞后与丢弃成本。前面例子中 6/2 异步周期 233 s 仍慢于 colocate 221 s，只是比同步分离 417 s 快。
2. **误区：有重要性采样就可以无限异步。** 序列级 IS 的方差随 $L\sigma^2$ 指数增长，2K–4K 序列上每 token 2%–5% 的差异就让 ESS 降到 20% 甚至 1% 以下；裁剪与 TIS 把方差压住却引入偏差。无限异步会让 clip fraction 饱和、KL 漂移、奖励崩塌，不是免费午餐。
3. **误区：用步级滞后就足以描述样本陈旧程度。** 同一版本下不同长度的样本 token 级滞后不同；在途更新会让一条序列内部混合多个版本；一个“步级滞后 1”的 16K 序列，其前缀可能比后缀旧数千 token。必须逐 token 记录版本/行为 logprob，至少用平均 token 滞后与最大 token 滞后两个指标。
4. **误区：异步只是系统层的事，算法无需改动。** 异步样本需要算法配合：token 级损失归一化、裁剪/TIS、KL 正则、长度偏置处理与陈旧过滤；与异步正交的算法改进（如 DAPO 的 token 级策略梯度损失、Clip-Higher、动态采样、超长奖励塑形）在大规模训练中同样重要（[DAPO](source:dapo-2025)，技术报告/预印本，2025）。系统侧必须把版本、滞后与丢弃率暴露给算法层。
5. **误区：版本号只是日志字段，丢了也能重算。** 没有逐 token 行为 logprob 与版本，就无法计算正确的比率或过滤陈旧样本；断点恢复后若只恢复权重而丢失队列版本，会重新引入未知滞后或重复样本。版本字段应进入样本 schema、队列 checkpoint 与审计日志，并支持从任意检查点复现（必要时保留对应权重版本或接受近似复现）。
6. **误区：把异步问题和训练—推理不一致混为一谈。** 两者都让“采样分布 ≠ 训练分布”，但策略滞后来自时间上的权重版本差，同步更频繁/drop 旧样本可缓解；不一致来自模板、tokenizer、logprob 计算、MoE 路由与精度等结构性差异，即使 $v=v_b$ 也存在，需要对齐执行路径（见 [Agentic RL 训练系统](unit:sys.train.rl-infra.agentic) 与 IsoExec）。诊断时应分别测量“同一版本下两引擎 logprob 差异”与“跨版本比率分布”。

**失效条件**：权重只同步到部分 rollout 副本，导致同批样本来自不同权重且只记录单一版本；行为 logprob 与采样 logits 不一致（数值路径或 logit processor 不同）；队列无界增长；丢弃策略与样本长度/难度相关造成分布偏移；裁剪比例长期高企、梯度被大量 token 裁剪掉；部分轨迹续写时前缀版本未记录、前缀 token 被错误地当作当前策略生成；回放 buffer 中样本过旧；KL 系数与裁剪系数未随滞后调整；控制器重启导致重复/丢失样本；长序列在批内形成尾部拖慢整个同步周期。

## 2024 年后的前沿与开放问题

- **AReaL（异步 RL 系统）**：把生成与训练完全解耦，使用异步队列与滞后控制，在推理任务上报告相对同步系统的吞吐提升；其设计说明异步要同时处理 staleness、生成/训练负载平衡与正确性，而不是简单加队列（[AReaL](source:areal-2025)，预印本，2025；具体数值依模型与配置）。
- **PipelineRL（长序列 on-policy 流水线）**：针对长序列生成，在生成尚未结束时 in-flight 更新 rollout 权重，把策略滞后压到 token 级，报告在保持接近 on-policy 的同时加速训练（[PipelineRL](source:pipelinelr-2025)，预印本，2025）。
- **部分轨迹复用**：Kimi k1.5 在长上下文 RL 中使用 partial rollout，避免达到长度上限就丢弃整条轨迹（[Kimi k1.5](source:kimi-k15-2025)，技术报告/预印本，2025）；这要求系统管理部分轨迹、版本与续写时的 loss mask。
- **算法—系统协同**：DAPO 的 token 级损失、动态采样、Clip-Higher 与超长奖励塑形处理了长 CoT 训练中的长度偏置、零优势组与截断问题（[DAPO](source:dapo-2025)，技术报告/预印本，2025），与异步的滞后控制互补；verl/OpenRLHF 提供资源池与角色编排底座（[HybridFlow](source:verl-2024)，预印本，2024；[OpenRLHF](source:openrlhf)，预印本，2024）。
- **开放问题**：① 如何统一刻画“步级滞后 + token 级混合版本 + 数值不一致”对梯度方差与偏差的联合影响？② 如何为长 CoT/Agent 轨迹设计可证明有界的 token 级 IS 与裁剪方案？③ 部分轨迹的 KV 缓存能否跨版本复用，如何增量重算前缀？④ 在异构集群与长尾环境调用下，如何动态平衡节点与滞后（生成/训练配比、在途批数、每卡负载）？⑤ 版本化与队列 checkpoint 怎样做到故障后精确续跑而不保存所有历史权重？⑥ 异步程度、丢弃率、裁剪系数与学习率如何联合自动调参？⑦ 训练—推理一致性（MoE 路由、FP8、模板）与异步滞后如何分项度量与修复？

## 自测与面试追问

以下 5 题用于自测，并非企业真题。

**1. 概念：什么是 policy lag？为什么它需要重要性采样或裁剪？** policy lag 是样本生成时的行为策略版本 $v_b$ 与梯度更新时策略版本 $v$ 之差（步级与 token 级）。样本来自 $\mu$ 而非当前 $\pi_\theta$，直接对它们求策略梯度会偏向 $\mu$ 下高概率的样本；重要性采样用 $w=\pi_\theta/\mu$ 重新加权得到无偏估计，但长序列上方差指数增长，因此实际用 token 级 PPO clip 或 TIS 把比率限制住，代价是偏差。

**2. 计算：$T_r=80$ s、$T_t=20$ s，同步分池与异步流水的周期各是多少？平均 token 滞后多少？** 同步分离墙钟 $80+20=100$ s；异步周期 $\max(80,20)=80$ s，加速 1.25 倍；一版在途时平均 token 滞后约 $T_t/T_r=20/80=0.25$ 步，最大步级滞后为 1。若改为 4 卡 rollout/4 卡训练使 $T_r=T_t$，周期约减半但平均 token 滞后升到 1 步，裁剪压力增大。

**3. 推导：每 token 对数比标准差 0.02，序列长度 4096，序列级 IS 的有效样本量比例是多少？** $\sigma_Z=\sqrt{4096}\times0.02=1.28$；若 $Z$ 近似正态且权重均值归一，$\mathrm{ESS}/N\approx e^{-\sigma_Z^2}=e^{-1.638}\approx0.19$。长度升到 16K 时 $\sigma_Z=2.56$，$\mathrm{ESS}/N\approx e^{-6.55}\approx0.0014$；因此长序列必须用 token 级裁剪/截断和更严格的滞后控制。

**4. 设计：一个异步 RL 系统需要哪些版本与队列机制？** 样本 schema 记录 sample/prompt ID、生成版本、逐 token 行为 logprob、stop reason、模板/tokenizer 哈希、时间戳；若在途更新则分段记录 token 版本。队列有界并支持背压；训练侧按 $S_{\max}$ 过滤/降权、计算比率与裁剪；权重发布采用原子版本切换并失效旧 KV/前缀缓存；控制器定期 checkpoint 队列与版本状态；指标记录滞后分布、discard rate、clip fraction、ESS、KL 与奖励。

**5. 诊断：异步训练 100 步后奖励下降、clip fraction 升到 0.5、KL 突增，如何排查与修复？** 先看滞后分布：是否队列积压或生成快于训练使 $s$ 超出阈值；检查权重同步是否原子、所有副本是否版本一致；核对行为 logprob 是否与 rollout 采样 logits 一致（排除数值不一致）；查看丢弃/回放是否造成分布偏移；检查学习率与裁剪系数是否匹配新 batch 组成。修复可从收紧 $S_{\max}$、降低生成速率或增加训练卡（减小 $T_t/T_r$）、提高同步频率、缩短回放年龄、启用 TIS/token 级裁剪与更保守的 KL 开始；若同一版本下两引擎 logprob 差异已很大，应先解决一致性（见 Agentic 单元）。

## 参考资料

- [AReaL: A Large-Scale Asynchronous Reinforcement Learning System for Language Reasoning](source:areal-2025)：预印本（2025）；异步生成/训练解耦与滞后控制。
- [PipelineRL: Faster On-policy Reinforcement Learning for Long Sequence Generation](source:pipelinelr-2025)：预印本（2025）；长序列生成下的 in-flight 权重更新。
- [HybridFlow: A Flexible and Efficient RLHF Framework](source:verl-2024)：预印本（2024）；rollout/训练混合编排与重排基础。
- [OpenRLHF: An Easy-to-use, Scalable and High-performance RLHF Framework](source:openrlhf)：预印本（2024）；Ray 多角色编排与推理后端集成。
- [Kimi k1.5: Scaling Reinforcement Learning with LLMs](source:kimi-k15-2025)：技术报告/预印本（2025）；长上下文推理 RL 与 partial rollout。
- [DAPO: An Open-Source LLM Reinforcement Learning System at Scale](source:dapo-2025)：技术报告/预印本（2025）；token 级策略梯度损失、动态采样、Clip-Higher 与超长奖励塑形。

## 覆盖检查与边界

本单元覆盖 `sys.train.rl-infra.async` 的全部要点：① 策略滞后使梯度基于旧分布，给出序列/token 级重要性采样推导、有效样本量分析，以及裁剪/TIS 的方差—偏差权衡；② 按 staleness 阈值丢弃过期样本、用背压与配比调节生成/训练速度，并用 Little 定律与配比—滞后表说明；③ 异步控制面用版本号、行为 logprob、样本来源与队列 checkpoint 保证可复现，并讨论部分轨迹与在途更新；④ 过度异步降低样本效率与稳定性，给出吞吐—质量指标（ESS、clip fraction、丢弃率、KL、reward）与实验方法。边界：策略梯度的数学定义与 KL 理论归 [大语言模型的强化学习](topic:core.rl.llm-rl)；采样与训练并行、通信归 [并行策略](topic:sys.train.parallel) 与 [集合通信与重叠](topic:sys.train.communication)；引擎调度归 [推理引擎](topic:sys.inf.engine)，服务化 SLO 归 [推理服务系统](topic:sys.inf.serving)；本单元聚焦 RL 训练系统的异步编排与滞后控制。权重如何重排与同步见 [权重同步](unit:sys.train.rl-infra.weightsync)，引擎与生成容量见 [Rollout 生成与推理引擎](unit:sys.train.rl-infra.rollout)；训练—推理数值不一致与多轮环境见 [Agentic RL 训练系统](unit:sys.train.rl-infra.agentic)。本主题聚焦 RL 训练系统编排，不展开通用推理服务扩缩容。

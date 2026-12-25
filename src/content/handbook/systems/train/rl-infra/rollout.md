---
uid: sys.train.rl-infra.rollout
kind: unit
title: "Rollout 生成与推理引擎"
description: "从 rollout 的生成吞吐画像出发，推导解码带宽瓶颈、KV cache 与长思维链显存、采样参数对齐以及 colocate 与分离池的资源模型，并用手算比较 rollout 与训练步时间。"
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

预训练的数据是离线语料，RL 后训练的数据却由当前策略在线生成：每个优化步都要对一批 prompt 采样 $G$ 条回答，交给奖励或验证器打分，再回到训练侧更新参数。一次 7B 模型、8 卡、每 prompt 采 8 条、平均回答 2048 token 的作业，生成阶段可能占掉 75%–85% 的墙钟时间；与此同时，训练卡在等待样本时几乎空闲。另一个常见现象是：把最大生成长度从 2K 提到 8K 后显存突然不够，而 GPU 算力利用率反而更低。这两个现象并非“GPU 太慢”，而是 rollout 与训练的资源画像根本不同：解码逐 token 依赖权重读取与不断增长的 KV cache，训练则是大矩阵乘与反向传播。

本单元回答四个系统问题：rollout 为什么是带宽与显存受限；如何用 vLLM、SGLang 这类推理引擎加速采样并保持采样语义对齐；长思维链为什么把 KV cache 变成容量瓶颈；以及在有限 GPU 上如何选择 colocate（时分复用）与分离池（独立训练/推理资源）。学完你应能：

1. 写出解码的算术强度与 KV cache 字节公式，解释 decode 的带宽受限、prefill 的计算受限，以及训练为何是计算受限。
2. 根据 prompt 数、采样组大小、回答长度与引擎吞吐，手算 rollout、参考模型打分与训练的时间占比，并判断瓶颈在生成还是在训练。
3. 列出 rollout 引擎与训练侧必须对齐的采样参数、精度、停止条件与 logprob 口径，识别不一致导致的梯度偏差。
4. 解释 PagedAttention、连续批处理、前缀缓存对 RL 组采样（同一 prompt 采 $G$ 条）的收益，以及权重更新后 KV 缓存必须失效的原因。
5. 用 work conservation（GPU 秒守恒）比较 colocate 与分离池，判断何时应分池、何时应时分复用，并定位采集长尾。

## 先修与直觉

需要先理解 [并行策略](topic:sys.train.parallel) 中训练侧的 DP/FSDP 与 TP，以及 [推理引擎与连续批处理](topic:sys.inf.engine) 中引擎如何做请求调度、批处理与 KV 管理；算法侧读 [大语言模型的强化学习](topic:core.rl.llm-rl) 与 [可验证奖励强化学习](topic:core.rl.rlvr) 即可，理解“为什么需要在线采样本”而不必推导 PPO/GRPO。KV 的分页与前缀共享细节在 [KV 缓存与推理系统](topic:sys.inf.kv)，本单元只使用其容量与复用结论。

直觉上，训练像“一次读完一大摞书再统一做笔记”：一个 micro-batch 里所有 token 并行做前向与反向，矩阵很大，GPU 的算力单元忙得起来；rollout 像“写一个字就要把整本参考书和已经写好的草稿重翻一遍”：每生成一个 token 都要读一遍权重与全部历史 KV，计算量相对访存量很小，所以显存带宽而不是算力决定速度。两条边界必须记住：第一，prompt 的 prefill 一次并行处理很多 token，仍然偏计算，只有 decode 阶段才强带宽受限；第二，批量很大时权重读取被分摊，但每个序列的 KV 读取随批大小与上下文长度一起增长，decode 可能转为 KV 带宽受限，再大的 batch 也救不了。

## 定义、符号与假设

设策略为 $\pi_\theta$，一个批次有 $B_p$ 个 prompt，每个 prompt 采样 $G$ 条回答，prompt 长度为 $L_p$，回答长度为 $L_g$，总序列长度 $L=L_p+L_g$。记 rollout 引擎的聚合吞吐为 $\mathrm{TPS}$（tokens/s，所有副本合计），单副本吞吐为 $\mathrm{TPS}_{\text{rep}}$。定义：

- **rollout**：用当前（或某一版本）策略对 prompt 采样回答并记录 token、停止原因与行为策略 logprob 的过程；GRPO 等组相对算法对同一 prompt 共享前缀、采 $G$ 条样本。
- **colocate（时分复用）**：训练与 rollout 共享同一组 GPU，按阶段切换角色，权重在两种并行布局间重排（重排机制见 [权重同步](unit:sys.train.rl-infra.weightsync)）。
- **分离池（disaggregated）**：rollout 与训练使用不相交的 GPU 集合，rollout 可在训练进行时继续生成，权重跨网络同步。
- **KV cache**：自回归解码时缓存的每层键与值；按 token 数线性增长，与层数、KV 头数、头维和精度成正比。
- **前缀缓存（prefix cache）**：对共享的 prompt 前缀复用已算好的 KV（vLLM 的 PagedAttention 与 SGLang 的 RadixAttention 均提供机制，见 [vLLM 论文](source:vllm) 与 [SGLang 论文](source:sglang)）。

**假设与口径**：文档中 GB 按十进制 $10^9$ 字节，GiB 按 $2^{30}$ 字节；模型为稠密 Transformer，若用 GQA 则 KV 头数小于查询头数；FLOPs 只计线性层 $2P$ 与训练 $6P$（前向 $2P$ + 反向 $4P$），忽略注意力的 $O(L^2)$ 项，因此长序列下是下界。示例中的 GPU 峰值（假设 1 PFLOP/s BF16 稠密）与 HBM 有效带宽（假设 3 TB/s）是**教学假设**，用于演示计算流程，不代表任何具体型号的标称或实测值；有效吞吐假设（如单卡 1500 token/s）也同样只是示例，真实系统必须压测。

## 推导：解码带宽、KV 容量与步时间分解

### 解码的算术强度

对一条活跃序列，生成一个 token 至少要读取一次权重（$P b_w$ 字节，$b_w$ 为权重每参数字节数，BF16 时取 2），并读取当前上下文对应的 KV：单个序列的 KV 字节数为

$$
\mathrm{KV}(L) = 2\, L\, n_{\text{layer}}\, n_{\text{kv}}\, d_h\, b_{\text{kv}},
$$

其中系数 2 来自 K 与 V 两份，$n_{\text{layer}}$ 为层数，$n_{\text{kv}}$ 为 KV 头数，$d_h$ 为每头维度，$b_{\text{kv}}$ 为缓存元素字节数（BF16 为 2）。当单副本同时服务 $B_c$ 条序列、每步生成 $B_c$ 个 token 时，权重只读一次、KV 读 $B_c$ 份，算术强度为

$$
I_{\text{dec}} \approx \frac{2 P\, B_c}{P b_w + B_c\, \mathrm{KV}(L)}.
$$

小批量时 $B_c\,\mathrm{KV}(L)\ll P b_w$，于是 $I_{\text{dec}}\approx 2/b_w=1$ FLOP/byte（BF16），远低于典型加速器的 roofline 拐点（示例中 $10^{15}/3\times10^{12}\approx 333$ FLOP/byte），因此 decode 由 HBM 带宽决定；增大 $B_c$ 能摊薄权重，但 KV 项按 $B_c$ 增长，且 KV 还要占显存容量，不能无限增大。训练时一个 micro-batch 的 token 数大，权重被复用在大量 token 上，计算量 $6P$ per token，权重读取相对小，通常落在算力受限区。这就是“rollout 吃带宽与容量、训练吃算力”的定量来源。

### KV 容量与长思维链

把 $L$ 从 2048 提到 32768，单序列 KV 增长 16 倍；而组采样还要乘以并发数。以 32B 模型、64 层、8 个 KV 头、头维 128、BF16 为例：

$$
\mathrm{KV}(L) = 2 \times 64 \times 8 \times 128 \times 2 \times L = 262{,}144\,L\ \text{字节}.
$$

$L=32768$ 时单序列 KV 为 $8.59\times10^{9}$ 字节 $\approx 8$ GiB；32 条并发序列就是 256 GiB。若改为 64 个 KV 头的 MHA，KV 再乘 8，256 条并发根本放不下。DeepSeek-R1 的技术报告显示，RLVR 训练中回答长度会随训练显著增长，长思维链让 KV 与生成长度成为 rollout 的主要容量压力（[DeepSeek-R1](source:deepseek-r1-2025)，技术报告/预印本，2025）。GQA、MLA、FP8 KV 与降低并发是架构或系统侧的常见应对，但会分别影响质量、精度或吞吐。

### 步时间分解

一次同步 RL 迭代的墙钟时间可写成

$$
T_{\text{step}} = T_{\text{roll}} + T_{\text{ver}} + T_{\text{ref}} + T_{\text{train}} + T_{\text{sync}},
\qquad
T_{\text{roll}} \approx \frac{B_p G \bar L_g}{\mathrm{TPS}},
$$

其中 $T_{\text{ver}}$ 是奖励/验证耗时，$T_{\text{ref}}$ 是参考模型前向打分（每 token 约 $2P$ FLOPs），$T_{\text{train}}$ 是策略（以及 critic）更新（每 token 约 $6P$ FLOPs），$T_{\text{sync}}$ 是权重重排与同步。训练时间为

$$
T_{\text{train}} \approx \frac{6 P\, N_{\text{train}}}{N_{\text{gpu}}\, \mathrm{MFU}\, F_{\text{peak}}},
\qquad
N_{\text{train}} = B_p G (L_p + \bar L_g).
$$

由于 $T_{\text{roll}}$ 与 $T_{\text{train}}$ 都随 token 总数线性增长，二者的比值主要由模型规模、引擎有效率与训练 MFU 决定：小模型训练便宜，rollout 占比高；大模型训练贵，占比会下降。这个比值决定了下面资源池的配比。

### GPU 秒守恒与资源池配比

设 rollout 与训练各自需要的 GPU 秒为 $W_r=N_r T_r$ 与 $W_t=N_t T_t$（忽略同步与空闲），总卡数 $N$。同步执行时无论 colocate（所有卡先 rollout 再训练）还是分离池（两组卡各自等待），理想墙钟时间都满足

$$
T \ge \frac{W_r + W_t}{N},
$$

等号在“无尾延迟、无切换开销、两阶段完美均衡”时取得。分离池若固定配比且同步 barrier，每个池在另一池工作时空闲，墙钟为 $T_r+T_t$，只有当两池各占一半时间且总卡数固定时才会损失接近 2 倍效率；colocate 让全部卡顺序做完两阶段，天然达到 work bound，但会带来引擎/训练状态切换与内存复用问题。异步流水线可以让分离池重叠，但会引入策略滞后（见 [异步 rollout 与策略滞后](unit:sys.train.rl-infra.async)）；它并不能凭空超过总工作量下界。

## 机制、伪代码与复杂度

### 推理引擎提供的三件关键能力

- **PagedAttention 与分页 KV**：把 KV 切成固定大小的块，用块表映射逻辑位置到物理块，避免预分配连续显存造成的内部/外部碎片；vLLM 论文报告其 KV 显存浪费可降到 4% 以下，并借助连续批处理在测试配置中取得相对基线的 2–4 倍吞吐（[vLLM](source:vllm)，同行评议，SOSP 2023）。这使长回答、变长序列的并发更可行。
- **连续批处理（continuous batching）**：调度粒度从“整批请求”细化到“每个解码步”，新请求可加入、完成请求立即退出，显著减少等待与 padding；RL 中同一批样本长度差异大，收益尤其明显。
- **前缀缓存**：同一 prompt 的 $G$ 条回答共享前缀，SGLang 用基数树管理可复用前缀（RadixAttention），在结构化与共享前缀负载上报告了最高约 6.4 倍的吞吐提升（[SGLang](source:sglang)，同行评议，NeurIPS 2024）。对 GRPO 组采样，prompt 的 prefill 与 prompt KV 可只算一次，理想情况下节省比例约 $(G-1)/G$。但缓存 KV 由**旧权重**算出，权重同步后必须失效或按版本重新计算，否则旧 KV 与新 logits 混用会破坏采样语义。

### 采样语义对齐清单

RL 的梯度依赖“采样时的行为策略分布”，因此 rollout 引擎与训练侧必须逐项对齐：

1. **模板与 tokenizer**：system prompt、chat template、特殊 token、工具输出拼接方式完全一致；应保存 token id 而非只保存文本，并记录 tokenizer 与模板哈希。
2. **采样参数**：temperature、top-p、top-k、min-p、重复/频率/存在惩罚、随机种子；logit 处理顺序要一致，例如先温度再 top-p 还是相反会改变分布。
3. **停止条件**：最大生成长度、停止 token/字符串、EOS 处理、长度截断标记；必须区分“自然结束”与“被截断”，后者要进入奖励或 mask 设计。
4. **logprob 口径**：至少返回被采样 token 的逐 token logprob；引擎返回的 logprob 与训练侧重算的 logprob 必须可比较（精度、并行布局、MoE 路由都会影响，详见 [Agentic RL 训练系统](unit:sys.train.rl-infra.agentic)）。
5. **精度与量化**：rollout 用 BF16 还是 FP8/AWQ、KV cache 是否 FP8，要与训练侧的策略数值和 logprob 口径一起评估。

### Rollout 循环伪代码

```text
输入: prompt 流 D, 引擎 E(已加载策略版本 v), group 大小 G,
      采样参数 s, 最大长度 L_max, 超时 t_max
输出: 轨迹集合 T, 每条含 token ids / behavior logprobs / finish_reason / 版本
1  for prompt 小块 in D:
2      prompt_ids ← tokenize(template, prompt)      # 固定 tokenizer 与模板哈希
3      提交 G 条请求: (prompt_ids, params=s, max_tokens=L_max)
4      while 仍有未完成请求:
5          引擎按连续批处理推进解码, 到期请求返回
6          收下 token ids、逐 token logprob、stop reason、请求时间戳
7          超时或超过 L_max 的请求: 截断并标记 truncated
8      失败请求: 记录错误码, 按版本标签重试; 重试仍失败则入失败集
9      T.append(records with policy_version=v, engine_id, template_hash)
10 return T
```

复杂度：生成的 token 数为 $B_p G \bar L_g$，模型计算约 $2P$ FLOPs/token，显存访问约 $P b_w+B_c\,\mathrm{KV}(L)$/步；内存由并发序列的 KV 与权重主导；前缀缓存使 prompt prefill 从 $O(B_p G L_p)$ 的重复计算降为 $O(B_p L_p)$（同组共享时），但调度与块表管理引入额外开销。

## 手算示例：7B 模型的 rollout 与训练占比

**假设**：7B 稠密模型，BF16；8 张 80 GB GPU；$B_p=128$、$G=8$，共 1024 条序列；$L_p=512$、$\bar L_g=2048$、$L=2560$；引擎 8 个 TP=1 副本，示例有效吞吐取每卡 1500 token/s（合计 12000 token/s）；训练侧 BF16 稠密峰值设为 1 PFLOP/s、MFU 40%，8 卡有效 3.2 PFLOP/s；GPU 带宽设为 3 TB/s。

**1. 生成 token 与 rollout 时间**

$$
N_g = 1024 \times 2048 = 2{,}097{,}152,\qquad
T_{\text{roll}} = \frac{2{,}097{,}152}{12{,}000}\ \text{s} \approx 174.8\ \text{s}.
$$

prompt 共享前缀时 prefill 只需 $128\times512=65{,}536$ token，按示例假设的 prefill 吞吐可忽略（约 0.4 s）；不共享时为 $1024\times512=524{,}288$ token，约 3.3 s，相对 175 s 仅约 2%。因此下文以 $T_{\text{roll}}\approx 175$ s 计。

**2. 训练与参考模型打分**

$$
N_{\text{train}} = 1024\times2560 = 2{,}621{,}440,
$$

$$
T_{\text{train}} = \frac{6\times7\times10^9\times2.62144\times10^6}{3.2\times10^{15}}\ \text{s} \approx 34.4\ \text{s},
$$

$$
T_{\text{ref}} = \frac{2\times7\times10^9\times2.62144\times10^6}{3.2\times10^{15}}\ \text{s} \approx 11.5\ \text{s}.
$$

奖励/验证按 1 s、同步与切换按 0.1 s 粗估，得到 $T_{\text{step}}\approx 175+34.4+11.5+1+0.1=222$ s。rollout 占 78.8%，训练占 15.5%，参考模型占 5.2%。

**3. KV 容量核算**

取 32 层、8 个 KV 头、头维 128、BF16：

$$
\mathrm{KV}(2560) = 2\times32\times8\times128\times2\times2560\ \text{字节} \approx 335.5\ \text{MB} \approx 320\ \text{MiB}.
$$

每卡并发约 $1024/8=128$ 条序列，KV 约 $128\times320$ MiB $=40$ GiB，加 14 GB 权重后约 54 GB，80 GB 卡仍有少量余量；若平均长度升到 8704（约 8K 回答），单条 KV 变为约 1.06 GiB，每卡 KV 约 136 GiB，必然 OOM。可行手段是降并发（如从 128 降到 30 以下）、提高 TP 切分 KV、降低 KV 精度（FP8）或使用 GQA/MLA 模型。

**4. 解码带宽下界对照**

每卡每步读取约 14 GB 权重与 40 GiB KV（约 42.9 GB），共约 56.9 GB；每步产生 $B_c=128$ 个 token，按 3 TB/s 带宽，理论步时间约 $56.9\times10^9/3\times10^{12}\approx19$ ms，对应约 $128/0.019\approx6{,}700$ token/s。示例假设的 1500 token/s 约为该带宽下界的 22%，差额来自调度、短批、prefill、长尾请求、采样与实现开销；这提醒我们：**纸面带宽下界不是可用吞吐，容量规划必须用目标负载压测**。

**5. 资源池对比**

工作量 $W_r=8\times175=1400$ GPU·s，$W_{\text{train}}+W_{\text{ref}}=8\times(34.4+11.5)\approx367$ GPU·s，合计 1767 GPU·s，8 卡下界 $T\ge221$ s。colocate 顺序执行约 222 s，正好贴近下界。若固定 6 卡 rollout、2 卡训练并同步 barrier，则 $T_r=1400/6=233$ s、$T_t=367/2=184$ s，墙钟 417 s（两组卡各空闲一半）；改成异步流水线后周期约 233 s，是 417 s 的 0.56 倍，但代价是平均 token 策略滞后约 $T_t/T_r\approx0.79$ 步（推导见异步单元）。可见同构集群上 colocate 同步并不劣于分离池同步，分离池的价值要在异构硬件、独立扩容、内存限制或减少尾延迟时才能兑现。

## 对比与权衡

| 方案 | 资源组织 | 主要优点 | 主要代价 | 适用场景 |
| --- | --- | --- | --- | --- |
| colocate 时分复用 | 同一组 GPU 先 rollout 后训练 | 无跨池空闲、权重可本地重排、显存按阶段复用 | 阶段切换与重排开销；两套引擎不能同时常驻 | 同构集群、单作业、步时间中各阶段占比稳定 |
| 分离池同步 | 独立 rollout/训练 GPU 池，步末 barrier | 各自调参、独立并行策略与副本数 | 两池互相等待，固定配比时利用率可低至一半 | 阶段耗时差异大、需独立扩缩容 |
| 分离池异步流水 | 独立池 + 队列 + 版本化权重 | 消除等待与部分长尾，可连续生成 | 策略滞后、样本版本混合、需要校正与版本管理 | 长思维链、rollout 占比高且可容忍小滞后 |

| 引擎/方式 | KV 管理 | 批处理粒度 | 前缀复用 | 在 RL 中的注意点 |
| --- | --- | --- | --- | --- |
| vLLM | 分页 KV 块表 | 迭代级连续批处理 | 支持前缀缓存 | 权重更新后失效旧 KV；采样参数与训练侧逐项对齐 |
| SGLang | RadixAttention 基数树 | 连续批处理 | 前缀共享强 | 组采样共享 prompt 收益大；模板变化会使前缀失配 |
| 训练框架内 `generate` | 连续张量预分配 | 静态批或简单批次 | 基本无 | 显存碎片与利用率差，只适合小规模验证 |

**为何选 A 而非 B**：当 rollout 比例高、硬件同构且作业独占时，colocate 顺序执行已贴近 GPU 秒下界，优先把工程复杂度花在 KV 容量与引擎吞吐上；当 rollout 与训练的最优并行度不同、需要独立扩缩容或要隐藏长尾时，才值得付出分离池的权重传输与滞后控制成本。推理引擎本身的选择（vLLM 还是 SGLang）更多取决于前缀共享比例、长上下文与内核效率，不能只看公开 benchmark 的单一吞吐数字。

## 常见误区、反例与失效条件

1. **误区：rollout 慢就是算力不够，加卡或加大 batch 就能线性加速。** decode 是带宽与 KV 容量受限；加卡做 TP 只分摊权重与 KV，边际收益随通信与 KV 头整除约束下降；加大 batch 会增加 KV 显存并可能触发抢占，反而拖慢长请求。反例是 8K 回答、128 并发的配置：加卡若不能降低单卡 KV，仍然 OOM。
2. **误区：serving 引擎的公开吞吐可以直接拿来做 RL 容量规划。** 公开数字通常对应特定模型、GPU、输入输出长度、前缀命中率与 batch；RL 有组采样、长思维链、无多轮复用、top-p 采样与截断重试，有效吞吐可能只有纸面的一半或更低，必须用真实 prompt/长度分布压测。
3. **误区：训练与推理都是同一份权重，采样参数看着一样就对齐了。** 即使 temperature 相同，top-p/top-k 顺序、重复惩罚、停止字符串、chat template、tokenizer 版本、精度与内核实现都可能不同；必须用同一模板与 tokenizer、显式记录参数、比较逐 token logprob，而不是“看起来一样”。
4. **误区：长思维链只是生成久一点，显存不变。** KV 随 $L$ 线性增长，随并发线性叠加；8K 回答比 2K 回答单序列 KV 大 4 倍，若 batch 不减就是 4 倍显存；实际系统会因抢占、重算或降低并发而损失吞吐。
5. **误区：权重更新后前缀缓存可以继续用。** 前缀 KV 是旧权重前向的结果，与更新后的策略不再一致；继续复用相当于把旧策略的注意力状态喂给新权重，会让样本分布与 logprob 都处于混合状态。正确做法是清空/按版本隔离缓存，并把在途请求标上版本。
6. **误区：分离池一定比 colocate 快，或 colocate 一定更省。** 由 GPU 秒守恒，固定工作量与卡数下总时间有下界；同步分离池会因互相等待而浪费，colocate 顺序执行可以贴近下界；异步分离池能减少等待但引入滞后与版本管理成本。收益取决于尾延迟、异构性、阶段切换开销与是否需要独立扩缩容，不是部署形态本身。

**失效条件**：KV 显存耗尽触发请求抢占或 OOM；超长回答导致批内长尾，所有短请求等待；权重同步后未失效缓存造成分布漂移；模板/tokenizer 不一致导致有效长度或 token 边界变化；引擎与训练侧精度不同导致 logprob 系统性偏移；奖励服务成为串行瓶颈；连续批处理下请求优先级配置不当造成饥饿。

## 2024 年后的前沿与开放问题

- **推理引擎能力继续下沉到 RL**：vLLM 的 PagedAttention 与连续批处理、SGLang 的 RadixAttention 前缀共享已成为 RL rollout 的常见后端，相关配置（前缀缓存、调度策略、KV 精度）在官方文档中持续更新（[vLLM 文档](source:vllm-docs)，官方文档，2025；[SGLang 文档](source:sglang-docs)，官方文档，2025）。前沿问题不是“能不能复用”，而是如何在权重频繁更新的 RL 负载下管理缓存生命周期与版本一致性。
- **长思维链 rollout 的压力**：DeepSeek-R1 展示大规模 RLVR 下回答长度显著增长（[DeepSeek-R1](source:deepseek-r1-2025)，技术报告/预印本，2025），2025 年后的系统工作普遍需要同时处理 16K–32K+ 生成、KV 容量、截断奖励与部分轨迹复用（部分轨迹见 [异步 rollout](unit:sys.train.rl-infra.async) 与 [Agentic RL](unit:sys.train.rl-infra.agentic)）。
- **混合引擎与参数重排**：verl/HybridFlow 把 rollout 与训练做成可切换的 actor 与资源池，并用 3D-HybridEngine 在布局间重排权重（[HybridFlow](source:verl-2024)，预印本，2024）；ReaL 则把参数重分配显式建模（[ReaL](source:real-2024)，预印本，2024）。
- **开放问题**：① 在固定卡数下，rollout 并发、TP 度、KV 精度与训练批大小如何联合优化才能最大化 reward/GPU-hour？② 前缀缓存与权重版本如何做细粒度失效，能否只重算变化层的 KV 或做增量修正？③ 投机采样/草稿模型在 RL rollout 中会改变采样分布，如何保证无偏或可校正？④ 超长回答的截断、部分轨迹与 KV 复用如何影响奖励与梯度方差？⑤ 引擎与训练侧 logprob 的系统性差异如何度量并消除（见 [Agentic RL 训练系统](unit:sys.train.rl-infra.agentic) 与 IsoExec 一类工作）？

## 自测与面试追问

以下 5 题按概念、计算、推导与设计递进，用于自测，并非企业真题。

**1. 概念：为什么 decode 是带宽受限，而训练通常计算受限？** decode 每生成一个 token 都要读取权重与 KV，计算量约 $2P$，算术强度在小批量下约 $2/b_w=1$ FLOP/byte（BF16），远低于 roofline 拐点；训练对每个 token 做前向与反向约 $6P$，权重被大量 token 复用，算术强度高。批量增大能摊薄权重，但 KV 读取与容量线性增长，长上下文下仍可能受带宽与容量限制。

**2. 计算：7B 模型、8 卡、每卡 1500 token/s、$B_p=128$、$G=8$、平均回答 2048，rollout 需要多久？** 生成 token $=128\times8\times2048=2{,}097{,}152$；聚合吞吐 $8\times1500=12{,}000$ token/s；时间约 $2{,}097{,}152/12{,}000\approx175$ s。若回答长度翻倍到 4096，时间约 350 s，同时 KV 容量翻倍。

**3. 计算：32 层、8 个 KV 头、头维 128、BF16，回答加 prompt 共 2560 token，每条序列 KV 多大？每卡 128 条并发需要多少显存？** 每 token KV $=2\times32\times8\times128\times2=131{,}072$ 字节（128 KiB）；2560 token 为 320 MiB；128 条约 40 GiB。再加 14 GB 权重与工作区，80 GB 卡接近上限；若长度升到 8704 token，每条约 1.06 GiB，每卡约 136 GiB，必须降并发、提 TP、压低 KV 精度或换 GQA/MLA。

**4. 设计：一个 RL 作业 rollout 占 80%，你会按什么顺序优化？** 先确认瓶颈：是 decode 吞吐低、KV 受限、长尾还是 prefill/重复计算。优先做前缀缓存共享同组 prompt、提高连续批处理有效 batch、控制最大长度与长尾、对齐采样参数减少无效重跑；再看 FP8 KV、TP/副本配比与是否分离池。若训练不是瓶颈，保持 colocate 顺序执行往往已接近 GPU 秒下界；只有需要独立扩缩容或长尾严重时再考虑异步分离，并承担策略滞后成本。

**5. 诊断：把 rollout 引擎换成另一个框架后，reward 在 20 步内崩溃，可能是什么原因？** 优先检查采样语义与数值一致性：chat template/tokenizer 是否一致、top-p/temperature 与停止条件是否相同、逐 token logprob 与训练侧重算是否一致、权重是否完整同步、旧前缀 KV 是否被错误复用。再看是否因新引擎更慢/更快改变了批组成与策略滞后。可固定一批 prompt 对比两个引擎的输出分布、logprob 差异与奖励分布，并逐步回滚参数定位。

## 参考资料

- [vLLM: Efficient Memory Management for Large Language Model Serving with PagedAttention](source:vllm)：同行评议（SOSP 2023）；分页 KV、连续批处理与显存浪费的原始工作。
- [SGLang: Efficient Execution of Structured Language Model Programs](source:sglang)：同行评议（NeurIPS 2024）；RadixAttention 前缀缓存与结构化程序执行。
- [DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning](source:deepseek-r1-2025)：技术报告/预印本（2025）；大规模 RLVR 与长思维链回答长度增长。
- [HybridFlow: A Flexible and Efficient RLHF Framework](source:verl-2024)：预印本（2024）；rollout 与训练混合编排及权重重排。
- [vLLM documentation](source:vllm-docs)：官方文档（2025）；连续批处理、前缀缓存与引擎配置的一手说明。
- [SGLang documentation](source:sglang-docs)：官方文档（2025）；RadixAttention、前缀缓存与调度配置的一手说明。

## 覆盖检查与边界

本单元覆盖 `sys.train.rl-infra.rollout` 的全部要点：① rollout 以生成 token 吞吐为主、训练以反向计算为主，用算术强度与 $6P$ 公式推导了两者资源画像差异；② 用推理引擎加速采样时需要对模板/tokenizer、采样参数、stop 条件、logprob 与精度逐项对齐；③ 长思维链下 KV cache 字节与并发容量成为显存瓶颈，并区分了 prefill 与 decode、prompt 共享与生成增长；④ colocate 时分复用与分离池（同步/异步）的机制、GPU 秒守恒与配比计算。边界：训练侧的 DP/TP/PP/SP/CP/EP 切分与通信归 [并行策略](topic:sys.train.parallel)；引擎内部的调度器、分页分配、chunked prefill 与 PD 分离实现归 [推理引擎](topic:sys.inf.engine)；多租户、SLO 与容量服务归 [推理服务系统](topic:sys.inf.serving)；本单元把推理引擎当作可配置组件。权重如何重排到引擎见 [权重同步与并行重排](unit:sys.train.rl-infra.weightsync)，异步滞后与校正见 [异步 rollout 与策略滞后](unit:sys.train.rl-infra.async)，多轮工具与环境 rollout 见 [Agentic RL 训练系统](unit:sys.train.rl-infra.agentic)。本主题聚焦 RL 训练系统编排，不重复 RL 目标函数与算法推导（见 [大语言模型的强化学习](topic:core.rl.llm-rl)）。

---
uid: sys.train.rl-infra.agentic
kind: unit
title: "Agentic RL 训练系统"
description: "拆解多轮工具调用、代码执行与环境交互的 rollout：沙箱并发与可验证奖励、部分轨迹与 loss mask、解耦资源池与重试，以及模板/tokenizer/logprob/MoE 路由/精度造成的训练-推理不一致。"
order: 5
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

单轮 RLVR 的样本是“一个 prompt → 一段回答 → 一个验证器分数”，系统瓶颈主要是推理引擎的生成吞吐。Agentic RL 把环境接进来：模型在多轮中调用搜索、读写文件、执行代码、操作浏览器或与其他 Agent 交互，每一次动作后环境返回观察（observation），直到任务完成或预算耗尽，最后才得到可验证奖励或过程奖励。这时一次 rollout 可能持续数十秒到数分钟，包含 10–100 轮工具调用、数千到数万 token、多个状态化沙箱；一个慢工具调用或崩溃的沙箱就能卡住整批样本；轨迹长度差异大，观察文本可能比模型动作还长；更隐蔽的是，即使把同一份权重交给 rollout 引擎和训练器，chat template、tokenizer、logprob 计算、MoE 路由与精度差异也会让训练侧“看到的分布”与采样时的分布不一致。

本单元回答：**如何组织环境、沙箱与可验证奖励；如何处理部分轨迹、截断与 loss mask；如何把环境执行与推理/训练解耦成可调度的资源池并处理失败重试；训练—推理不一致来自哪里、如何度量与缓解；以及 Agent Lightning、SkyRL-Agent、IsoExec 等系统各自的切入点。** 学完你应能：

1. 画出 agentic rollout 的推理—环境—训练三平面结构，计算工具并发、沙箱数量与 GPU 利用率之间的关系。
2. 写出带 loss mask 的 token 级策略梯度目标，处理观察 token、padding、截断与多轮轨迹拼接。
3. 解释可验证奖励的沙箱隔离、资源限制、确定性、失败分类与重试对样本分布的影响。
4. 列举模板/tokenizer/logprob/MoE 路由/精度导致训练—推理不一致的机制，估计序列对数比偏差并给出对齐或校正手段。
5. 比较 Agent Lightning、SkyRL-Agent、IsoExec 的设计，使用轨迹级吞吐与 goodput 评估系统，而不是只看 token/s。

## 先修与直觉

需要先理解 [Rollout 生成与推理引擎](unit:sys.train.rl-infra.rollout)、[权重同步与并行重排](unit:sys.train.rl-infra.weightsync)、[编排框架](unit:sys.train.rl-infra.orchestration)、[异步 rollout 与策略滞后](unit:sys.train.rl-infra.async)；算法侧读 [可验证奖励强化学习](topic:core.rl.rlvr) 与 [Agentic RL 算法](topic:core.rl.agentic)；环境隔离与运行时读 [Agent 基础设施运行时](topic:agt.infra.runtime) 与 [Agent 执行循环](topic:agt.harness.loop)。

直觉上，单轮 RL 像“闭卷考试”：学生（策略）写一张答卷，老师（验证器）打分。Agentic RL 像“车间实训”：学生写操作指令，机器（沙箱/工具）执行并返回结果，学生再根据结果决定下一步；最后按成品是否通过测试打分。只有学生写下的指令算成绩，机器的输出只是环境反馈——因此 loss mask 必须只覆盖模型生成的 token。两条边界：第一，环境执行是 CPU/IO 负载，不占 GPU，但会决定 GPU 等待多久；第二，环境状态是轨迹的一部分，工具版本、文件系统快照、随机种子与测试集都会影响奖励，系统必须可追溯，否则同一策略在不同时间得到不同奖励，训练信号会漂移。

## 定义、符号与假设

- **episode / trajectory**：$\tau = (x, h_0, a_1, o_1, a_2, o_2, \ldots, a_T, r)$，其中 $x$ 是任务输入，$a_t$ 是第 $t$ 轮模型生成的动作 token 序列（可能包含工具调用 JSON/代码），$o_t$ 是环境返回的观察 token 序列，$r$ 是终局或过程奖励。
- **loss mask**：逐 token 的 $m_i\in\{0,1\}$；模型生成的 action token（含决定停止/工具调用的特殊 token，按实现约定）为 1，prompt、环境观察、padding、被截断掉的填充为 0。
- **轮次（turn）与预算**：最大轮数 $T_{\max}$、最大上下文/总 token $B_{\max}$、单工具超时 $t_{\max}$、沙箱资源配额（CPU、内存、磁盘、进程数、网络）。
- **部分轨迹（partial rollout）**：因长度、轮数或批次预算未完成而保存的轨迹前缀；之后可续写、拼接或丢弃。
- **可验证奖励**：由确定性程序（单元测试、精确匹配、格式检查、状态断言）或模型评判给出的奖励；前者需要在隔离沙箱中执行。
- **训练—推理不一致**：同一权重版本下，rollout 引擎的采样分布/对数概率与训练器重算分布/对数概率之间的差异，记 $\delta_i = \log \pi_{\text{train}}(a_i\mid h_i) - \log \pi_{\text{roll}}(a_i\mid h_i)$。
- **轨迹级吞吐**：单位墙钟完成的有效 episode 数，或每 GPU 小时的 valid episode 数；区别于 token/s，它包含环境等待、失败与重试。

**假设与口径**：示例中 32B 模型、8 卡、引擎聚合 3,000 token/s、每轮 512 动作 token、观察 200 token、工具 1.5 s/轮、验证 30 CPU·s/episode；训练按完整序列 6P FLOPs、8 卡峰值 1 PFLOP/s、MFU 40%。这些均为教学假设，用于展示计算流程；真实系统需按目标模型、工具与集群压测。文档默认动作与观察按轮交替、环境是单线程工具调用；并行工具调用、多 Agent 交互会进一步增大调度复杂度。

## 推导：轨迹时间、掩码与一致性

### 1. 轨迹时间与 Little 定律

一条 episode 的墙钟时间由模型生成、工具执行与调度/网络组成：

$$
T_{\text{ep}} = \sum_{t=1}^{T}\left(\frac{|a_t|}{\mathrm{TPS}_{\text{seq}}} + t_{\text{tool},t} + t_{\text{sched},t}\right),
$$

其中 $\mathrm{TPS}_{\text{seq}}$ 是单序列有效解码速度，$T$ 为轮数。记每条 episode 的模型生成 token 数 $N_a=\sum_t|a_t|$，工具总时间 $T_{\text{tool}}=\sum_t t_{\text{tool},t}$。在并发服务下，引擎的 episode 吞吐受两个上限约束：

$$
\lambda_{\text{ep}} \le \min\left(\frac{\mathrm{TPS}}{N_a},\ \frac{C_{\text{sandbox}}}{T_{\text{tool}}},\ \frac{C_{\text{pend}}}{\mathbb{E}[T_{\text{pend}}]}\right),
$$

其中第一项是模型 token 容量（聚合 $\mathrm{TPS}$），第二项是沙箱容量 $C_{\text{sandbox}}$ 对工具时间的限制，第三项是其他有界资源（如验证器 CPU、队列槽位）。由 Little 定律，系统内平均在途 episode 数为 $E=\lambda_{\text{ep}}T_{\text{ep}}$；若 $E$ 太大，KV cache 与轨迹存储都会膨胀。**要让 GPU 不空闲，沙箱数量必须与引擎吞吐匹配**：$C_{\text{sandbox}}\ge \lambda_{\text{ep,max}}T_{\text{tool}}$。如果沙箱不够，模型生成完动作后只能排队等工具，GPU 的算术单元与显存带宽都被闲置，此时增加 GPU 或 batch 没有收益，必须扩沙箱并发或降低工具延迟。

### 2. loss mask 与 token 级目标

设一条拼接后的训练序列包含 $N$ 个 token，每个 token 属于某个 episode $e(i)$，优势为 $\hat A_{e(i)}$。带 mask 的 token 级策略梯度目标为

$$
\mathcal{L}(\theta) = -\frac{1}{\sum_{i=1}^{N} m_i}\sum_{i=1}^{N} m_i\,\rho_i\,\hat A_{e(i)}\,\log \pi_\theta(a_i\mid h_i),
$$

其中 $m_i$ 只对模型生成的 action token 为 1；若样本来自旧策略或存在不一致，$\rho_i=\pi_\theta/\pi_{\text{behavior}}$ 为重要性比（on-policy 且行为一致时可取 1），裁剪方式见 [异步 rollout](unit:sys.train.rl-infra.async)。分母用 $\sum_i m_i$ 而不是 $N$，否则观察文本越长、padding 越多，梯度就被稀释得越厉害；若按 episode 先平均再平均，长 episode 的每个 token 权重又会变小，两种口径对应不同的长度偏置，需要按算法选择并固定。以 6 轮、每轮 512 动作 token 与 200 观察 token 为例，动作占比为 $3072/4272\approx71.9\%$；用全部 token 做分母会把有效梯度尺度压低约 28%，且这个比例随工具输出长度变化。

**截断**：当达到 $B_{\max}$ 或 $T_{\max}$ 时，可选择在轮次边界截断并给出零/负奖励、对超长给予塑形惩罚、把动作截在中间并标记无效，或保存为部分轨迹等待续写。截断后必须把丢弃的后缀位置 mask 置 0，并记录 `truncated` 状态；不能把截断后未发生的动作当成有效动作。**轨迹拼接**：多条部分轨迹或同一 episode 的多段只能在其 token 顺序与 mask 正确时拼接；不同 episode 之间必须用 padding 与位置隔离（或分别计算 attention mask），不能把两条无关轨迹直接接在一起训练，否则上下文互相污染。

### 3. 训练—推理不一致的传播

同一版本下，设某 token 的对数概率差为 $\delta_i$，近似独立、均值 0、标准差 $\sigma$。序列对数比为

$$
\log\frac{\pi_{\text{train}}(y\mid x)}{\pi_{\text{roll}}(y\mid x)} = \sum_{i=1}^{L}\delta_i,
\qquad
\operatorname{Std}\left(\sum_i\delta_i\right) \approx \sigma\sqrt{L}.
$$

取 $\sigma=0.02$、$L=4096$，序列对数比标准差约 $1.28$；若近似正态，95% 区间约为 $\pm2.51$，对应概率比 $e^{\pm2.51}$ 约为 $0.08$ 到 $12.3$。这说明即使单 token 差异只有 2%，在 4K 序列上也可能让整条轨迹的概率相差一个数量级。对 token 级裁剪而言，逐 token 比率通常落在 $1\pm0.04$ 内，$\epsilon=0.2$ 几乎不触发裁剪，看起来“风平浪静”；但采样仍由引擎分布产生，训练器在重算状态分布和比率时带着数值误差，序列级校正、部分轨迹重放与精确 off-policy 方法则会直接遇到指数级方差。更严重的是 **MoE 路由翻转**：路由 logits 的微小差异可能改变 top-k 专家选择，使 $\delta_i$ 出现非小量的跳变，clip fraction 随之上升。因此不一致必须按“逐 token 分布差 + 序列累积差 + 路由/裁剪统计”分别度量，不能只看平均 loss。

## 机制、伪代码与复杂度

### 三平面解耦架构

- **推理平面（GPU）**：vLLM/SGLang 等引擎按 token 生成动作；多轮之间可以把上下文与 KV 缓存保留在引擎中（前缀缓存），但每次工具观察插入后上下文改变，需要重新 prefill 新增部分。
- **环境/沙箱平面（CPU/IO）**：容器或微虚拟机执行工具调用；每个 episode 有独立工作目录/文件系统快照、资源配额与超时；工具集合、版本、网络策略可配置；可验证奖励的测试也在这里或独立验证器中运行。
- **训练平面（GPU）**：消费带 mask 的轨迹，计算 logprob、优势与策略梯度；与推理平面可以是 colocate 时分复用，也可以是分离池（通过权重同步连接，见 [权重同步](unit:sys.train.rl-infra.weightsync)）。
- **轨迹存储/控制面**：保存 token id、逐 token 行为 logprob、mask、版本、模板/tokenizer 哈希、状态与奖励、工具日志摘要；调度器按任务难度、预算与配额派发 episode，做背压与重试。

### Agentic rollout 与训练伪代码

```text
输入: 任务集 D, 策略版本 v, 工具集, 沙箱池 S, 引擎 E,
      最大轮数 T_max, 最大 token B_max, 最大工具超时 t_max
输出: 轨迹记录 T (token ids, mask, behavior logprobs, version, reward, status)
1  worker 循环:
2      x ← 取任务; 初始化沙箱与状态; h ← chat_template(x)
3      action_mask ← []
4      while turns < T_max and len(h) < B_max and not done:
5          a, lp_a ← E.generate(h, max_new_tokens=..., record_logprobs=true)
6          记录 action token、逐 token 行为 logprob、版本 v; mask 置 1
7          解析工具/动作; if 非法: status=invalid; break
8          在沙箱中执行 (超时 t_max, 资源限制, 隔离); 得到 o
9          if 超时/崩溃/工具错误: status=failed; 记录错误类别; break
10         h ← h + a + o; 记录观察 token (mask 置 0); 检查环境终止
11     若结束: reward ← verifier(最终状态/测试)  # 可验证奖励
12     若达到预算: status=truncated/partial; 保存可续写前缀
13     写入轨迹存储: token ids, mask, behavior logprobs, version,
         template_hash, tokenizer_hash, status, reward, tool_trace
14  trainer 循环:
15     取 batch; 按版本/status 过滤或加权; 拼接/分桶并生成 padding mask
16     对完整序列前向, 仅对 mask=1 的 token 计算损失与梯度
17     记录 logprob 一致性、clip_fraction、mask 比例、成功率/重试率
```

**复杂度**：模型计算 $O(N_{\text{total}}\cdot P)$（前向覆盖完整序列），反向主要来自动作 token 的损失；轨迹存储 $O(N_{\text{token}})$；沙箱成本 $O(\text{episodes}\times\text{tools})$。调度复杂度随 episode 数、工具并发与重试次数增长；若用优先队列按长度/难度调度，需要额外的排序与观测开销。

### 可验证奖励与沙箱工程

- **隔离**：每个 episode 使用独立容器/微虚拟机、只读基础镜像加可写层、禁用或白名单网络、限制 CPU/内存/进程/磁盘与执行时间；代码执行不能访问宿主机文件与其他 episode 的状态。
- **可复现**：固定镜像/依赖版本、测试集版本、随机种子、文件初始状态；保存测试输出与退出码；重试时用干净沙箱，不继承上一次污染状态。
- **防奖励作弊**：隐藏测试、检查最终状态而非仅 stdout、限制生成代码访问测试文件；对外部工具结果做可信度校验；对多次运行结果取一致判定或统计显著性。
- **失败分类**：超时、OOM、工具报错、动作格式非法、上下文超限、验证器错误、策略主动停止。不同类别应分别统计；失败样本是否进入训练、给什么奖励/优势必须明确。长任务更容易超时，如果只保留成功样本或无限重试到成功，会改变任务难度分布，必须记录尝试次数并按统一规则处理。

### 训练—推理不一致清单与对策

| 来源 | 典型机制 | 影响 | 对策 |
| --- | --- | --- | --- |
| 模板与特殊 token | chat template、system prompt、工具 schema、BOS/EOS 拼接不同 | token 序列错位，训练看到的前缀与采样不同 | 单一模板源；保存 token id 与模板哈希；训练前回放比对 |
| tokenizer 版本 | 版本升级、padding 侧、特殊 token 映射变化 | token 边界变化，logprob 对应错位 | 固定 tokenizer 版本并记录哈希；不要只存文本 |
| logprob 计算路径 | 引擎与训练器的注意力/融合内核、TP 布局、批形状、累加顺序不同 | 逐 token 对数概率系统性偏移 | 同精度/同内核路径；训练侧重算 old logprob；TIS/裁剪；logprob 审计 |
| MoE 路由 | 路由 logits 微小差异使 top-k 专家翻转；批组成不同改变路由 | 概率跳变、clip fraction 上升 | 路由重放/冻结；确定性路由；对齐精度与批形状 |
| 精度与量化 | rollout FP8/AWQ、KV cache FP8，训练 BF16 | 分布偏移与数值误差；与滞后叠加 | 统一精度或评估误差；必要时 BF16 rollout；量化校准 |
| 采样与停止 | 温度/top-p/top-k 顺序、随机种子、停止条件、max tokens | 实际采样分布与记录不一致 | 记录采样参数与行为 logprob；固定 logit processor 顺序 |

**IsoExec** 直接把“消除 LLM RL 系统中的训练—推理不一致”作为目标（[IsoExec](source:isoexec-2026)，预印本，2026）；上面的表格可作为阅读其系统设计时的检查清单。无论采用哪种方案，至少要能在固定输入上比较引擎返回 logprob 与训练器重算 logprob 的均值差、P99 差、序列对数比分布与 clip fraction；如果同一版本下差异已经接近或超过策略滞后造成的差异，应先解决一致性。

### 代表性系统

- **Agent Lightning**：把“任意 Agent 的执行”与“RL 训练”解耦，Agent 侧只需上报轨迹/事件（论文中使用 LightningStore 汇聚、Trainer 独立消费），从而尽量少改已有 Agent 框架就能接入 RL（[Agent Lightning](source:agent-lightning-2025)，预印本，2025）；代价是轨迹表示/插桩与信用分配。
- **SkyRL-Agent**：面向多轮 LLM Agent 的 RL 训练系统，把环境执行与模型生成解耦，支持异步环境步进、轨迹级调度与训练集成，并以轨迹级吞吐衡量效率（[SkyRL-Agent](source:skyrl-agent-2025)，预印本，2025）。
- **IsoExec**：以训练—推理一致性为切入点，试图在系统执行层消除采样与训练数值路径的不一致（[IsoExec](source:isoexec-2026)，预印本，2026）；其具体机制与可扩展性仍需独立复现。
- **AReaL/verl/OpenRLHF**：分别代表异步解耦编排、单控制器资源池与 Ray 多角色调度（[AReaL](source:areal-2025)，预印本，2025；[HybridFlow](source:verl-2024)，预印本，2024），可作为 Agentic RL 的底座；DeepSeek-R1 则展示了大规模 RLVR 与长思维链训练趋势（[DeepSeek-R1](source:deepseek-r1-2025)，技术报告/预印本，2025）。

## 手算示例：轨迹吞吐、沙箱配比与一致性

### 示例 A：6 轮工具调用的 32B Agent RL

**假设**：32B 策略、8 卡；引擎聚合 3,000 token/s；每 episode 6 轮，每轮生成 512 token、环境观察 200 token；工具 1.5 s/轮；调度/网络合计 0.5 s；验证器 30 CPU·s/episode；训练 8 卡、峰值 1 PFLOP/s、MFU 40%。

- 动作 token：$6\times512=3{,}072$；观察 token：$6\times200=1{,}200$；总 token：4,272。
- 模型时间：$3{,}072/3{,}000=1.024$ s；工具时间：$6\times1.5=9$ s；故 $T_{\text{ep}}\approx1.024+9+0.5\approx10.5$ s。
- 引擎上限：$\lambda_{\text{ep}}\le3{,}000/3{,}072\approx0.977$ episode/s。要饱和引擎，沙箱必须满足 $C_{\text{sandbox}}\ge0.977\times9\approx8.8$，即至少 9 个可用沙箱槽位；在途 episode $E\approx0.977\times10.5\approx10.3$。
- 若只有 $C=4$ 个沙箱：$\lambda_{\text{ep}}\le4/9\approx0.444$ episode/s，实际生成 token 吞吐 $0.444\times3{,}072\approx1{,}365$ token/s，只有引擎容量的 45.5%；GPU 约一半时间在等工具。若 $C=9$，$\lambda_{\text{ep}}=\min(0.977,9/9)=0.977$，引擎基本饱和。
- 512 条 episode 的批量：$C=4$ 时 $512/0.444\approx1{,}153$ s；$C=9$ 时 $512/0.977\approx524$ s。验证器 CPU 需求：$C=4$ 时 $0.444\times30\approx13.3$ 核，$C=9$ 时 $0.977\times30\approx29.3$ 核，需要与沙箱池分开或共同配额。
- 训练量：512 条完整序列共 $512\times4{,}272\approx2.19\times10^6$ token；按完整序列 $6P$ 粗估，FLOPs $=6\times32\times10^9\times2.19\times10^6\approx4.2\times10^{17}$；8 卡有效 $3.2\times10^{15}$ FLOP/s，训练时间约 131 s（若只按动作 token 3,072 计则约 94 s）。rollout 524 s 明显大于训练 131 s，系统由环境/生成侧主导；应优先扩沙箱与优化工具延迟，而不是加训练卡。
- 轨迹级 goodput：若有 5% episode 因沙箱/验证失败被丢弃，有效轨迹吞吐为 $0.977\times0.95\approx0.928$ episode/s，goodput 应按有效完成数而非发起数计。

### 示例 B：loss mask 与长度偏置

同一配置下动作 token 占比 $3{,}072/4{,}272=71.9\%$。若损失分母误用全部 4,272 token，每个动作 token 的平均梯度尺度变为正确值的 0.719 倍，且观察文本越长的任务梯度越被稀释。若不同 episode 长度差异为 2K–16K，且按 episode 平均后不再按 token 归一，则长 episode 的每个 token 权重约比短 episode 小 8 倍，产生长度偏置；使用 $\sum m_i$ 的 token 级归一化（或显式长度塑形）可避免这一点，但要与算法设计一致。

### 示例 C：不一致的序列累积

每 token 对数概率差标准差 $\sigma=0.02$、序列长度 $L=4096$：$\sigma_Z=0.02\times64=1.28$，95% 序列概率比约 0.08–12.3；若 $\sigma=0.05$，$\sigma_Z=3.2$，95% 区间约为 $e^{\pm6.27}$，即约 $0.002$ 到 $528$。虽然 token 级裁剪会把单 token 比率压在 $[0.8,1.2]$，但序列级重要性采样、部分轨迹重放与诊断量会被这种累积放大；MoE 路由翻转还会让单 token 差异从 0.02 跳到 1 以上，使裁剪大量触发。因此要以逐 token 与序列级两套指标监控一致性，并优先选择同精度、同 tokenizer、同模板、确定性路由的执行路径。

## 对比与权衡

| 系统/方案 | 解耦对象 | 环境/工具体系 | 一致性处理 | 主要优势 | 主要代价 |
| --- | --- | --- | --- | --- | --- |
| Agent Lightning | Agent 执行与 RL 训练 | 任意 Agent 框架上报轨迹/事件，集中存储 | 依赖上报的 token/logprob 质量 | 少改 Agent 代码，算法与框架解耦 | 插桩与存储开销；信用分配需额外设计 |
| SkyRL-Agent | 多轮环境执行与模型生成 | 工具调用、异步环境步进、轨迹级调度 | 训练集成与轨迹采集 | 面向多轮 Agent 的端到端训练 | 环境并发与调度复杂，依赖任务适配 |
| IsoExec | 推理执行与训练重算路径 | 关注执行隔离与数值一致 | 直接消除训练—推理不一致 | 从根因减少 off-policy 噪声 | 额外执行/隔离成本；新预印本需复现 |
| 解耦异步（AReaL 等） | 生成与训练资源池 | 通用 rollout/队列 | 版本与滞后控制 | 提高重叠与利用率 | 需处理滞后、版本与队列一致性 |
| 单控制器/Ray 编排 | 模型角色与资源池 | 不直接管沙箱 | 由外部 rollout 实现 | 灵活编排 critic/参考/奖励 | 环境与沙箱需要另接 |

| 方案 | token 吞吐 | 轨迹完整性 | 实现复杂度 | 滞后/偏置 | 适用场景 |
| --- | --- | --- | --- | --- | --- |
| 同步整条 episode | 受最长 episode 拖尾 | 完整 | 低 | 无（同版本） | 短任务、轮数少 |
| 异步环境步进 | 高（工具等待可重叠） | 完整 | 中 | 需按轮次记录版本 | 工具延迟大、多轮任务 |
| 部分轨迹续写 | 高（不浪费已生成前缀） | 可续写 | 高 | 前缀可能旧版，需 mask/IS/重算 | 长任务、上下文/轮数预算受限 |
| 截断并丢弃后缀 | 可控预算 | 不完整 | 低 | 奖励塑形与无效样本风险 | 需要严格预算上限 |

**选型取舍**：如果任务轮数少、工具快，同步整条 episode 最简单，且没有版本混合；如果工具延迟高（每次 1–10 s）或任务长，异步环境步进与部分轨迹能显著提高 GPU 利用率，但必须配套逐 token 版本、mask 与一致性度量。Agent Lightning 适合已有复杂 Agent 框架、想以最小侵入接入训练的场景；SkyRL-Agent 适合需要系统支持多轮环境与异步步进的训练；IsoExec 解决的是数值一致性根因，应与前述调度方案正交使用。无论选哪种，评估指标都应包含轨迹级 goodput、成功率、平均轮数/工具时间、失败/重试率与一致性指标，而不是只报 token/s。

## 常见误区、反例与失效条件

1. **误区：Agentic RL 只是把单轮 prompt 拼长一点。** 多轮环境是有状态的：工具延迟、沙箱失败、上下文增长、轮数预算、观察 token 的 mask 都会改变系统与梯度；一个 10 秒的工具调用可以让 8 卡引擎空等，token/s 看起来很高但轨迹吞吐很低。必须按 episode 级时间与并发建模。
2. **误区：观察 token 参与 loss 也没关系。** 观察是环境输出，不是策略动作；若不给观察 token 置 0 mask，模型被训练去预测工具输出/测试日志，既浪费梯度又造成信息泄漏；同时分母按全部 token 会稀释动作梯度（示例中约 28%），并随观察长度引入长度偏置。
3. **误区：同一份权重就不会有训练—推理不一致。** 即使权重版本相同，chat template、tokenizer、特殊 token、logprob 计算内核、批形状、TP 布局、MoE 路由与 FP8/AWQ 精度都可能不同；逐 token 差异在 4K 序列上可累积到概率比 0.08–12.3，MoE 路由翻转还会造成跳变。必须用逐 token/序列级/路由指标监控并采取对齐、重算、裁剪或隔离执行等手段。
4. **误区：沙箱只是安全隔离，不影响吞吐与统计。** 沙箱数量决定能同时执行多少工具，直接限制 GPU 利用率（示例中 4 个沙箱只能让引擎跑到 45.5%）；超时、崩溃、验证失败往往与任务长度/难度相关，只重试到成功或只保留成功样本会改变任务分布与奖励含义；测试集泄漏、状态未重置还会带来奖励作弊。
5. **误区：轨迹越长、思考轮数越多越好。** 长轨迹消耗上下文与预算，推动截断、掩码与奖励塑形；长 episode 的尾部拖慢同步批次；未做 token 归一化时还有长度偏置。系统应支持轮数/token 预算、部分轨迹、超长奖励塑形与按长度的调度/分桶。
6. **误区：只要训练侧重算 logprob 就解决了不一致。** 重算 old/behavior logprob 能消除一部分比率偏差，但样本仍由引擎分布采样（状态分布不同），而且重算需要额外一次前向（约 $2P$ token 的成本，示例中 8 卡 2.19M token 约 44 s）；若引擎与训练器内核/精度/路由差异大，重算并不会让采样分布变成训练器分布，仍需裁剪/TIS 或执行路径对齐。
7. **误区：异步环境步进没有策略滞后。** 若权重在 episode 进行中更新，不同轮次甚至同一轮的不同 token 来自不同策略版本；没有逐轮/逐 token 版本记录与 mask/IS，异步环境步进会同时引入滞后与不一致，不能只当作“调度优化”。

**失效条件**：模板/tokenizer 不一致导致 token 边界错位；工具观察插在动作 token 中间使 mask 错位；上下文超限截断在工具调用 JSON 中间；沙箱崩溃或网络故障导致 episode 失败；验证器依赖不确定环境（时间、随机、外部服务）产生漂移奖励；测试泄露或状态未清理导致奖励作弊；训练数据拼接时把不同 episode 串在一起造成上下文污染；权重同步后多轮前缀缓存未失效；部分轨迹续写时前缀版本丢失或重复计 loss；重试样本与新样本混批且未标注版本；CPU 沙箱/验证器成为瓶颈时 GPU 空转。

## 2024 年后的前沿与开放问题

- **Agent Lightning**：以解耦方式训练“任意 Agent”，把 Agent 执行与 RL 训练分开，用集中轨迹存储与独立 Trainer 降低接入成本（[Agent Lightning](source:agent-lightning-2025)，预印本，2025）；开放问题是轨迹 schema 标准化、跨 Agent 框架的信用分配与大规模存储开销。
- **SkyRL-Agent**：支持多轮 LLM Agent 的 RL 训练系统，重点在环境执行与生成解耦、异步环境步进与轨迹级调度（[SkyRL-Agent](source:skyrl-agent-2025)，预印本，2025）；开放问题是沙箱弹性、长尾工具调用调度、跨轮 KV/前缀复用与失败重试的统计控制。
- **IsoExec**：直接针对训练—推理不一致，试图在系统执行层消除源误差（[IsoExec](source:isoexec-2026)，预印本，2026）；开放问题是消除一致性所需的额外计算（如双前向/隔离执行）能否控制在可接受范围，以及它能否覆盖 MoE 路由、FP8 与模板等全部来源。
- **大规模 RLVR 与长思维链**：DeepSeek-R1 展示了规则可验证奖励与长思维链的大规模训练（[DeepSeek-R1](source:deepseek-r1-2025)，技术报告/预印本，2025）；agentic 场景把“验证器”扩展为代码测试、工具状态与环境交互，奖励工程与沙箱安全成为新瓶颈（Agentic RL 综述见 [Agentic RL 综述](source:agentic-rl-survey-2025)，综述/预印本，2025）。
- **异步系统底座**：AReaL 与 verl 提供异步生成/训练解耦与资源编排基础（[AReaL](source:areal-2025)，预印本，2025；[verl](source:verl-2024)，预印本，2024）；部分轨迹复用（Kimi k1.5，技术报告/预印本，2025）与超长奖励塑形（[DAPO](source:dapo-2025)，技术报告/预印本，2025）是长轨迹训练中与系统紧密相关的算法配套。
- **开放问题**：① 开放任务的可验证奖励如何设计得既抗作弊又可扩展（隐藏测试、状态断言、模糊测试、模型评判与人工抽检结合）？② 如何为长轨迹提供高效、可版本化的前缀 KV 复用，而不引入隐式策略滞后？③ 如何在系统层面统一“策略滞后 + 数值不一致 + 部分轨迹版本混合”的校正与方差控制？④ 沙箱资源调度如何兼顾长尾、公平与 GPU 利用率，能否按工具延迟/任务难度做预测式放置？⑤ 如何为 agentic RL 定义可比较的轨迹级 goodput、成本与质量指标？⑥ 训练—推理一致性（MoE 路由、FP8/FP4、内核差异）能否在不加倍计算的前提下保证？⑦ 部分轨迹与多 Agent 交互下的信用分配、奖励塑形与可复现性如何统一？

## 自测与面试追问

以下 5 题用于自测，并非企业真题。

**1. 概念：轨迹级吞吐与 token/s 的区别是什么？为什么 agentic RL 不能只看 token/s？** token/s 只衡量模型生成速度；轨迹级吞吐衡量单位时间完成的有效 episode 数（或每 GPU 小时 valid episode），包含工具执行、沙箱等待、失败与重试。Agentic RL 中 GPU 可能在等工具（示例中 4 个沙箱只能让引擎跑到 45.5%），token/s 高不代表任务产出高；必须同时看工具时间、沙箱并发、成功率与 goodput。

**2. 计算：32B、8 卡、引擎 3,000 token/s、6 轮 × 512 动作 token、每轮工具 1.5 s、验证 30 CPU·s，需要多少沙箱与验证核？$C=4$ 时 GPU 利用率多少？** 每 episode 动作 3,072 token，模型时间 1.024 s，工具时间 9 s，$T_{\text{ep}}\approx10.5$ s；引擎上限 $3000/3072\approx0.977$ ep/s，饱和需要 $0.977\times9\approx8.8$ 个沙箱（取 9）；验证需要 $0.977\times30\approx29.3$ CPU 核。$C=4$ 时 $\lambda=4/9\approx0.444$ ep/s，token 吞吐约 1,365 token/s，为引擎容量 45.5%；512 条需约 1,153 s，对比 $C=9$ 的 524 s。

**3. 计算：动作 3,072 token、观察 1,200 token，若损失分母用全部 token，梯度尺度变多少？每 token 对数概率差标准差 0.02、$L=4096$，序列概率比的 95% 区间约多少？** 动作占比 $3072/4272\approx71.9\%$，误用全 token 分母会把动作梯度尺度压到约 0.719 倍，并随观察长度变化。序列对数比标准差 $\sigma_Z=0.02\times\sqrt{4096}=1.28$；95% 区间约 $\pm2.51$，概率比约 0.08–12.3；应使用逐 token 与序列级指标分别监控，并做模板/tokenizer/logprob/路由/精度对齐。

**4. 设计：如何把环境执行与训练/推理资源池解耦？需要哪些组件？** 需要：任务队列与调度器（按预算、难度、工具类型派发）、沙箱池（CPU/内存/磁盘/网络配额、镜像与快照、超时与清理）、GPU 推理引擎（支持多轮前缀缓存与版本记录）、轨迹存储（token、mask、behavior logprob、版本、模板/tokenizer 哈希、状态、奖励、工具日志）、训练器（过滤/加权/拼接、mask loss、一致性审计）、失败分类与重试器、监控背压与 goodput。权重更新时原子切版并失效旧 KV；部分轨迹续写需重算/掩码旧前缀。

**5. 诊断：Agentic RL 训练中 GPU 利用率 40%、平均 episode 延迟持续上升、奖励 50 步后停滞，你会查什么？** 先按阶段分解墙钟：模型生成、工具等待、沙箱排队、验证、重试。检查沙箱并发是否成为上限（Little 定律估算 $E$ 与 $C$）、是否有长尾任务/工具超时堆积；检查 mask 是否正确覆盖动作 token、是否截断在错误位置；检查失败率与失败任务分布是否随训练变化；检查模板/tokenizer/logprob 一致性与 MoE 路由/精度差异；检查部分轨迹/权重同步造成的版本混合与滞后；检查奖励是否被测试泄漏或状态未重置污染。用固定批次对比引擎与训练器 logprob、按任务难度分桶看奖励与成功率，再决定扩沙箱、改调度、修 mask 还是先解决一致性。

## 参考资料

- [Agent Lightning: Train ANY AI Agents with Reinforcement Learning](source:agent-lightning-2025)：预印本（2025）；Agent 执行与 RL 训练解耦、轨迹存储与独立训练器。
- [SkyRL-Agent: Efficient RL Training for Multi-turn LLM Agent](source:skyrl-agent-2025)：预印本（2025）；多轮 Agent 的 RL 训练系统、环境与生成解耦。
- [IsoExec: Eliminating Training-Inference Mismatch in LLM Reinforcement Learning Systems](source:isoexec-2026)：预印本（2026）；训练—推理不一致问题。
- [AReaL: A Large-Scale Asynchronous Reinforcement Learning System for Language Reasoning](source:areal-2025)：预印本（2025）；异步生成/训练解耦与滞后控制。
- [HybridFlow: A Flexible and Efficient RLHF Framework](source:verl-2024)：预印本（2024）；资源池编排与混合引擎。
- [DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning](source:deepseek-r1-2025)：技术报告/预印本（2025）；大规模可验证奖励与长思维链 RL。
- [The Landscape of Agentic Reinforcement Learning for LLMs: A Survey](source:agentic-rl-survey-2025)：综述/预印本（2025）；Agentic RL 的任务、环境与系统视角。
- [DAPO: An Open-Source LLM Reinforcement Learning System at Scale](source:dapo-2025)：技术报告/预印本（2025）；token 级损失与超长奖励塑形。

## 覆盖检查与边界

本单元覆盖 `sys.train.rl-infra.agentic` 的全部要点：① 环境/沙箱/并发执行与可验证奖励的工程组织，给出三平面结构与沙箱容量下界；② partial rollout、轨迹拼接、截断与 loss mask，推导 mask 分母对梯度尺度与长度偏置的影响；③ 环境与推理/训练解耦的资源池、调度与失败重试，结合 Little 定律与 goodput 分析；④ 模板/tokenizer/logprob/MoE routing/精度导致的训练—推理不一致，给出来源表、序列累积偏差计算与缓解策略；⑤ Agent Lightning、SkyRL-Agent、IsoExec 等系统与轨迹级吞吐评估。边界：Agentic RL 的算法与任务定义归 [Agentic RL 算法](topic:core.rl.agentic) 与 [可验证奖励强化学习](topic:core.rl.rlvr)；沙箱隔离原语与容器/微虚拟机实现归 [Agent 基础设施运行时](topic:agt.infra.runtime) 与 [Agent 执行循环](topic:agt.harness.loop)；训练并行、通信归 [并行策略](topic:sys.train.parallel) 与 [集合通信与重叠](topic:sys.train.communication)；推理引擎内核与调度归 [推理引擎](topic:sys.inf.engine)，服务化 SLO 归 [推理服务系统](topic:sys.inf.serving)。本单元聚焦 RL 训练系统的环境编排与一致性；策略滞后与 IS 方差见 [异步 rollout 与策略滞后](unit:sys.train.rl-infra.async)，权重重排与版本切换见 [权重同步](unit:sys.train.rl-infra.weightsync)，生成容量与采样对齐见 [Rollout 生成与推理引擎](unit:sys.train.rl-infra.rollout)。本主题聚焦 RL 训练系统编排，不展开通用推理服务扩缩容与 Agent 应用层设计。

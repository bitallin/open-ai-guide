---
uid: sys.inf.serving.metrics
kind: unit
title: TTFT、TPOT 与 SLO
description: 厘清 TTFT、TPOT/TBT/ITL、端到端延迟与 goodput 的统计口径，说明分位数、长度分布与负载 trace 如何决定 SLO 报告的可信度。
order: 1
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

两个推理服务都宣称吞吐“每秒三千 token”，体验却可能完全不同：一个首 token 在 0.3 s 内到达、之后每 20 ms 稳定吐字；另一个先排队 2 s，再以 200 ms 的间隔缓慢输出。再比如，某接口的平均首 token 延迟只有 800 ms，但 P95 是 4 s——对多数请求可以接受，对最差的 5% 用户却意味着直接放弃。**服务指标的任务，是把“快”变成可复现、可比较、可写进合同的口径**；而 SLO 与 goodput 则把延迟、吞吐和业务目标放进同一个约束里。

本单元回答四个问题：TTFT/TPOT/TBT/E2E 各从哪里开始、到哪里结束；为什么必须同时看分位数与输入/输出长度分布；goodput 为什么比总吞吐更接近业务目标；如何用真实负载 trace 与基准生成可复现的报告。学完本单元，你应能：

1. 写出 TTFT、TBT/ITL、TPOT、端到端延迟的定义、测量边界与相互换算，并指出排队、prefill、decode 与网络各自进入哪一段。
2. 区分逐流 ITL 采样与逐请求 TPOT 平均，说明多 token 输出与统计权重如何让两者不同。
3. 用经验分位数定义 SLO，解释 P50 的不足、P95/P99 的样本量要求，以及多个 SLO 同时约束时的概率关系。
4. 定义并计算 goodput 曲线、SLO 达成率与 SLO 约束下的最大请求率。
5. 在报告中给出输入/输出长度分布、负载模型（BurstGPT 类 trace 或 MLPerf 场景）、统计窗口与冷/热状态，避免平均值掩盖长尾。

## 先修与直觉

先修来自推理引擎内部：[Prefill、Decode 与 KV cache 生成](unit:sys.inf.kv.decode)解释首 token 为什么慢、后续 token 为什么串行；[连续批处理](unit:sys.inf.batching.continuous)与 [Chunked Prefill 与混合批](unit:sys.inf.batching.chunked)解释一个请求的首 token 何时会被别的请求推迟；[Prefill-Decode 分离](unit:sys.inf.distributed.pd)说明 TTFT 与 TPOT 可以由不同资源池承担；[性能剖析、基准与能耗](topic:sys.hw.measure)提供测量可复现性与统计误差的基础。本单元不重复调度器与批处理的机制，只定义“怎么量、量到什么精度、报什么”。

一个不依赖公式的直觉：把一次请求想成在餐厅吃饭。进门后先等位（排队），厨师把整桌菜一次做好（prefill），之后服务员一道一道上菜（decode）。TTFT 是从进门到第一道菜上桌的时间，TBT 是相邻两道菜之间的间隔，TPOT 是上菜阶段的平均间隔，端到端时间是从进门到吃完离开。餐厅的“吞吐”是一小时上了多少道菜，而“goodput”只统计在承诺时间内吃完的顾客——如果顾客等到承诺时间就愤然离店，菜上得再多也不计入 goodput。

这个直觉有三个边界。第一，现代服务里“上菜”不是等间距的：chunked prefill 会把长提示的 prefill 切成多段插入 decode 步，某几个 TBT 会突然变长，平均值却未必明显变化。第二，投机解码或批量流式输出可能一次返回多个 token，流式事件间隔（ITL）与逐 token 间隔不是一回事。第三，客户端看到的 TTFT 还包含网络往返、网关排队与首包处理，而引擎内部指标通常从服务端接收请求开始计；不说明测量点，两个数字不能比较。

## 定义、符号与假设

设第 $i$ 个请求在服务端收到的时间为 $a_i$，第一个输出 token 产生（或首块流式响应发出）的时刻为 $t_{i,1}$，最后一个输出 token 的时刻为 $c_i$，输出 token 数为 $N_i^{\mathrm{out}}$，输入 token 数为 $N_i^{\mathrm{in}}$。本文要求所有时间戳来自同一时钟域；若在客户端测量，则 $a_i$ 取客户端发出时间、$t_{i,1}$ 取客户端收到首 token 的时间。

| 符号 | 含义 | 单位或边界 |
| --- | --- | --- |
| $a_i$ | 请求到达（服务端接收或客户端发出）时刻 | 时间戳，须注明 |
| $t_{i,1}$ | 第 1 个输出 token 就绪/首块发出时刻 | 时间戳 |
| $t_{i,j}$ | 第 $j$ 个输出 token 就绪时刻 | 时间戳 |
| $c_i$ | 最后一个输出 token 完成时刻 | 时间戳 |
| $W_{q,i}$ | 排队等待（含未被选中运行的时间） | s 或 ms |
| $T_{\mathrm{pref},i}$ | prefill 计算时间 | s 或 ms |
| $T_{\mathrm{sched},i}$ | 调度、采样、内核启动等附加时间 | s 或 ms |
| $N_i^{\mathrm{in}}, N_i^{\mathrm{out}}$ | 输入 token 数、输出 token 数 | 个 |
| $S_{\mathrm{TTFT}}, S_{\mathrm{TPOT}}$ | SLO 阈值 | s 或 ms |
| $\epsilon_T, \epsilon_P$ | 允许的违约比例 | 0–1 |

**定义（TTFT）**：首 token 延迟（time to first token）

$$
\mathrm{TTFT}_i = t_{i,1} - a_i .
$$

按服务端口径，它通常分解为

$$
\mathrm{TTFT}_i = W_{q,i} + T_{\mathrm{pref},i} + T_{\mathrm{sched},i} + \varepsilon_{\mathrm{net},i},
$$

其中 $\varepsilon_{\mathrm{net},i}$ 仅在客户端/网关口径出现；服务端排空型调度下，$W_{q,i}$ 是请求进入等待队列到第一次被调度之间的时间，但在 chunked prefill 下 prefill 会被切分，等待与部分 prefill 可能交错。

**定义（TBT/ITL）**：相邻输出事件间隔。第 $j$ 个间隔为

$$
\Delta_{i,j} = t_{i,j} - t_{i,j-1},\qquad j=2,\dots,N_i^{\mathrm{out}} .
$$

TBT（time between tokens）通常指逐 token 间隔；ITL（inter-token latency）在引擎里常按“相邻流式输出事件”记录。vLLM 的 Metrics 文档明确区分了两者：`vllm:inter_token_latency_seconds` 在每个流式输出事件上记录一个样本，而 `vllm:request_time_per_output_token_seconds` 每个完成请求只记录一次，且当一次输出捆绑多个 token（例如投机解码一次吐出多个草稿 token）时，两种统计会不同（[vLLM Metrics 文档](source:vllm-metrics-doc)，官方文档，2025）。

**定义（TPOT）**：每输出 token 平均时间（time per output token）。对输出超过 1 个 token 的请求，

$$
\mathrm{TPOT}_i = \frac{c_i - t_{i,1}}{N_i^{\mathrm{out}} - 1}
= \frac{1}{N_i^{\mathrm{out}} - 1}\sum_{j=2}^{N_i^{\mathrm{out}}} \Delta_{i,j} .
$$

vLLM 的逐请求 TPOT 正是按此式计算；输出不超过 1 个 token 时记为 0，而 `vllm bench serve` 会把这类请求排除在 TPOT 统计之外，因此 Prometheus 直方图与基准脚本的 TPOT 可能不一致（[vLLM Metrics 文档](source:vllm-metrics-doc)）。

**定义（端到端延迟）**：

$$
\mathrm{E2E}_i = c_i - a_i = \mathrm{TTFT}_i + \sum_{j=2}^{N_i^{\mathrm{out}}}\Delta_{i,j}
= \mathrm{TTFT}_i + \bigl(N_i^{\mathrm{out}}-1\bigr)\mathrm{TPOT}_i .
$$

**定义（SLO）**：服务等级目标（service level objective）是对某一统计量的分布约束，例如

$$
\Pr\!\left(\mathrm{TTFT} \le S_{\mathrm{TTFT}}\right) \ge 1-\epsilon_T,\qquad
\Pr\!\left(\mathrm{TPOT} \le S_{\mathrm{TPOT}}\right) \ge 1-\epsilon_P .
$$

若同时约束多个指标，记事件 $E_m$ 为第 $m$ 个约束成立，则联合成立概率满足

$$
\Pr\!\left(\bigcap_m E_m\right) \ge 1-\sum_m \Pr(E_m^c) .
$$

这条并集界只是保守下界（指标可能正相关，实际违约率通常低于各自违约率之和），但提醒我们：若三个 SLO 各允许 2% 违约，联合违约率可能高达 6%，需要给各分项分配违约预算。SLO 是内部目标，SLA 是对外合同；本单元讨论 SLO 的口径，服务可靠性相关的降级与重试归 [可靠性、容错与多租户](topic:sys.inf.reliability)。

**定义（分位数）**：对随机变量 $X$ 与 $p\in(0,1)$，$Q_X(p)=\inf\{x:F_X(x)\ge p\}$。用 $N$ 个样本估计时，常用最近秩法 $\hat Q(p)=x_{(\lceil Np\rceil)}$（升序第 $\lceil Np\rceil$ 个），也可在相邻两个次序统计量间插值；不同定义在样本少时差异明显，报告必须写明定义与样本数。

**定义（goodput）**：在固定测量窗口内，只计“成功完成且满足所有 SLO”的请求；对到达率为 $\lambda$ 的负载，

$$
G(\lambda)=\frac{1}{N}\sum_{i=1}^{N}\mathbf{1}\!\left[\text{请求 } i \text{ 满足全部 SLO}\right],\qquad
\mathrm{Goodput}(\lambda)=\lambda_{\mathrm{completed}}(\lambda)\,G(\lambda).
$$

DistServe 的“goodput”更接近“在给定 TTFT/TPOT 约束下、每 GPU 能服务的最大请求率”，其评测要求超过 90% 的请求同时满足两项约束（[DistServe](source:distserve)，OSDI 2024，同行评议）。两种用法相关但不完全相同：前者是某负载下的“达标完成率”，后者是对负载率取上界；下文会同时报告两者，避免“goodput”一词产生歧义。

本单元假设请求在统计窗口内到达过程与长度分布可描述，且对“超时/失败/被拒绝”的请求有明确标记；若服务端只记录成功完成、把失败请求丢弃，则吞吐与延迟都会被系统性美化。后续手算使用毫秒为单位，不依赖具体硬件型号；示例中的阈值只作演示。

## 指标分解、分位统计与测量流程

### TTFT 的三段来源

把 $\mathrm{TTFT}$ 拆成排队、prefill 与附加项，可以直接对应到不同的优化杠杆。若请求在队列中等待了 $W_q$，这部分受到达率、并发上限、优先级和调度策略支配，而不受注意力内核快慢支配；$T_{\mathrm{pref}}$ 随输入长度增长（注意力部分随 $N^{\mathrm{in}}$ 近似二次增长，MLP 部分近似线性）；$T_{\mathrm{sched}}$ 包含调度循环、采样器、内核启动与 Python/图提交开销。vLLM 暴露了 `request_queue_time_seconds`、`request_prefill_time_seconds`、`request_decode_time_seconds` 等直方图，正是为了把这三段分开观测（[vLLM Metrics 文档](source:vllm-metrics-doc)）。

由此可得一个诊断规则：若 TTFT 的 P99 升高而 TPOT 基本不变，优先看排队与输入长度分布；若 TTFT 与 TPOT 同时升高，可能是批次变大、显存吃紧或 prefill/decode 干扰；若所有请求的 TPOT 一起变差且与输入长度无关，先检查批组成、KV 读取与网络。注意 TTFT 的测量起点：网关或客户端口径还要加网络与首包处理时间，所以“服务端 TTFT 200 ms”与“客户端 TTFT 450 ms”并不矛盾。

### TPOT、TBT 与统计权重

一个常被忽略的细节是平均方式。请求级平均把每个请求视为同权，token 级平均让长输出占更大权重：

$$
\mathrm{TPOT}_{\mathrm{req}}=\frac{1}{N}\sum_{i=1}^{N}\mathrm{TPOT}_i,\qquad
\mathrm{TPOT}_{\mathrm{tok}}=\frac{\sum_{i=1}^{N}N_i^{\mathrm{out}}\mathrm{TPOT}_i}{\sum_{i=1}^{N}N_i^{\mathrm{out}}} .
$$

若长输出请求通常在高批大小下运行，$\mathrm{TPOT}_{\mathrm{tok}}$ 会比 $\mathrm{TPOT}_{\mathrm{req}}$ 更悲观。vLLM 文档也指出，ITL 按流式事件采样、逐请求 TPOT 按请求聚合，聚合权重不同会让两个均值不可直接互换（[vLLM Metrics 文档](source:vllm-metrics-doc)）。因此报告至少应写明：是请求级还是 token 级、是否包含首 token、样本量、统计窗口和分位口径。

TBT 的意义在于捕捉“抖动”。Sarathi-Serve 用 chunked prefill 把长提示切块，使新请求可以加入批次而不暂停正在 decode 的序列，从而在提高吞吐的同时控制输出 token 之间的停顿（[Sarathi-Serve](source:sarathi-serve)，OSDI 2024，同行评议）。在混批时，平均 TPOT 可能只从 20 ms 升到 23 ms，但个别 TBT 会跳到 100 ms 以上；如果 SLO 约束的是流式体验，就必须同时看 TBT 的 P95/P99，而不能只看 TPOT 平均。

### 分位数、样本量与尾部

P50 只说明“一半请求不慢”，无法描述另一半。若 SLO 写“95% 的请求 TTFT 不超过 1 s”，那么 5% 的长尾就是违约本身。P99 还需要足够的样本量：要让分位数尾部至少出现 $m$ 个样本，需要大致

$$
N \ge \frac{m}{1-p} .
$$

对 P99 想要 10 个尾部样本，需要 $N\ge 1000$；只有 100 个请求时，P99 本质上就是最大值，估计误差几乎不可控。实际报告应同时给出样本数、违约计数、最大超限倍数，必要时给出条件尾部均值

$$
\mathrm{CVaR}_p(X)=\mathbb{E}\!\left[X \mid X>Q_X(p)\right],
$$

因为“P99 超了 1 s”与“P99 超了 10 s”对业务的影响完全不同。多个 SLO 同时存在时，除了并集界，还要考虑相关性：排队会让 TTFT 与 TPOT 同向变差，但若排队只影响首 token，二者又可能解耦；不要用独立性假设去“计算”联合违约率，直接按请求打标统计联合满足率更可靠。

### goodput 曲线与 SLO 下最大 QPS

设系统在到达率 $\lambda$ 下的完成吞吐为 $\lambda_{\mathrm{completed}}(\lambda)$，达标比例为 $G(\lambda)$。当负载从低到高增加时，吞吐先随并发上升而增加；接近容量后排队与超时增加，$G$ 明显下降；如果再高，完成吞吐本身也会因为超时、取消或准入拒绝而下降。于是乘积 $\mathrm{Goodput}(\lambda)=\lambda_{\mathrm{completed}}G(\lambda)$ 通常呈单峰：它先升后降，峰值既不是“最大吞吐”也不是“最大到达率”。

DistServe 把优化目标定义为“在 TTFT 与 TPOT 约束下每 GPU 能服务的最大请求率”，并报告相对基线可多服务 7.4× 请求或在 SLO 收紧 12.6× 时仍保持 >90% 请求达标（[DistServe](source:distserve)，OSDI 2024，同行评议；数值取自论文评测，依赖模型、数据与硬件配置）。SLO 约束下的最大 QPS 可以写成

$$
\lambda^\star = \max\left\{\lambda : \Pr(\mathrm{TTFT}\le S_{\mathrm{TTFT}})\ge 1-\epsilon_T,\ \Pr(\mathrm{TPOT}\le S_{\mathrm{TPOT}})\ge 1-\epsilon_P\right\},
$$

一般情况下没有闭式解，需要用实测或仿真在候选 $\lambda$ 上扫描并取满足约束的最大值；若同时按“达标完成率最大”定义 goodput，则取 $\arg\max_\lambda \mathrm{Goodput}(\lambda)$。两者可能落在不同 $\lambda$：前者受尾约束限制，后者可能接受较低达标率换取更高达标总量。报告时把两条曲线都画出，读者才不会误读。

### 输入/输出长度分布与负载生成

TTFT 主要由 $N^{\mathrm{in}}$ 驱动，TPOT/E2E 主要由 $N^{\mathrm{out}}$ 驱动；一个只报“总平均”的报告，会把 90% 的短请求与 10% 的长请求混在一起。设定条件概率统计更有用：按 $N^{\mathrm{in}}$ 与 $N^{\mathrm{out}}$ 分桶后，分别报告桶内 P50/P95/P99、样本占比与权重，再给出总体加权值。若长度分布发生漂移（例如上线了长上下文功能或推理模型），历史 SLO 不能直接沿用。

真实负载通常比均匀/泊松假设更“尖”：BurstGPT 从区域 Azure OpenAI GPT 服务收集了 213 天、约 1,031 万条 trace，刻画了并发突发、会话内间隔、请求—响应长度统计关系以及服务失败（[BurstGPT](source:burstgpt-2024)，预印本，2024）。用它校准到达过程与长度分布，比自行假设“恒定 QPS、固定长度”更接近生产。标准基准方面，MLPerf Inference: Datacenter 定义 SingleStream、MultiStream、Server、Offline 四个场景，其中 Server 场景按到达模式发压并施加分位延迟约束，Offline 追求最大吞吐；用它比较单副本曲线时，必须同时报告模型、硬件、软件版本、精度、负载场景与延迟约束（[MLPerf Inference](source:mlperf-inference)，MLCommons 标准，2025）。

测量窗口也需要声明：按 1 分钟窗口聚合会抹平滑短于 1 分钟的突发；按小时聚合会把峰值稀释。建议同时给出稳态窗口与峰值窗口的 SLO 达成率，并把冷启动请求（模型加载、CUDA Graph 捕获、缓存为空）单独分组。压测工具若是闭循环（固定并发、收到响应才发下一条），它测到的是“给定并发下的延迟”，而不是“给定到达率下的 SLO”；分析排队与突发应使用开环到达或真实 trace 回放。

## 算法、伪代码与复杂度

下面的流程把原始日志变成可报告的指标。它假设日志包含每个输出 token 的时间戳；若只有聚合直方图，则只能得到近似分位数，且必须保留桶边界与计数。

```text
输入: 请求日志 L = {(a_i, t_i,1..N, c_i, n_in,i, n_out,i, status_i)},
      SLO 阈值 (S_TTFT, S_TPOT, S_TBT), 允许违约 (eps_T, eps_P),
      候选到达率集合 Lambda, 统计窗口 W
输出: 分桶分位指标、联合 SLO 达成率、goodput(λ)、SLO 约束下最大 QPS
1  for each 请求 i in L:
2      ttft_i ← t_i,1 - a_i
3      if n_out,i > 1:
4          tpot_i ← (c_i - t_i,1) / (n_out,i - 1)
5          tbt_i  ← max_{j ≥ 2}(t_i,j - t_i,j-1)
6      else: tpot_i ← 0, tbt_i ← 0          // 标记为不适用
7      e2e_i ← c_i - a_i
8      met_i ← (status_i = success) ∧ (ttft_i ≤ S_TTFT) ∧ (tpot_i ≤ S_TPOT) ∧ (tbt_i ≤ S_TBT)
9  按 (n_in 桶, n_out 桶) 与总体分别排序，计算 Q50/Q90/Q95/Q99 与样本量
10 对每个窗口 w:
11     through_w ← 完成数(w) / W;  good_w ← Σ_{i∈w} met_i / W;  reject_w ← 拒绝数(w) / W
12 对每个 λ in Lambda（回放或压测得到）:
13     G(λ) ← 满足全部 SLO 的完成数 / 完成数
14     记录 (λ, 完成吞吐, G(λ), goodput = 完成吞吐 × G(λ))
15 λ_star ← max{λ : G(λ) ≥ 1 - eps_T 且 G(λ) ≥ 1 - eps_P}
16 报告: 各桶与总体分位、λ_star、goodput 峰值、违约计数与置信区间、窗口与预热设置
```

复杂度：精确排序求分位数是 $O(N\log N)$；固定桶直方图是 $O(N)$ 时间、$O(B)$ 空间，但分位精度受桶宽限制；扫描 $\lambda$ 若用回放，每个候选负载重放一遍 trace，代价为 $O(|\Lambda|\cdot N)$，离线分析通常可接受。流式近似分位数（如 t-digest 类结构）可以在线维护，但需注明近似误差。计算 `G(λ)` 时必须统计被准入拒绝、超时、被取消的请求，否则 goodput 会被高估。

## 手算示例

### 示例一：从四条请求日志计算指标与分位

假设在一个 2 s 的观察窗口内完成以下 4 条请求（时间均从同一服务端时钟起算，单位 ms；`n_out` 为输出 token 数）：

| 请求 | $a_i$ | $t_{i,1}$ | $c_i$ | $n_{\mathrm{in}}$ | $n_{\mathrm{out}}$ | TTFT | E2E | TPOT |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A | 0 | 150 | 1050 | 256 | 10 | 150 ms | 1050 ms | 100 ms |
| B | 100 | 400 | 1200 | 128 | 5 | 300 ms | 1100 ms | 200 ms |
| C | 200 | 320 | 1520 | 512 | 11 | 120 ms | 1320 ms | 120 ms |
| D | 500 | 1500 | 1900 | 64 | 3 | 1000 ms | 1400 ms | 200 ms |

复算：A 的 TPOT $=(1050-150)/(10-1)=100$ ms；B 为 $(1200-400)/(5-1)=200$ ms；C 为 $(1520-320)/(11-1)=120$ ms；D 为 $(1900-1500)/(3-1)=200$ ms。TTFT 升序为 120、150、300、1000 ms，最近秩 P50 为第 2 个值 150 ms，P90 为第 $\lceil 4\times0.9\rceil=4$ 个值 1000 ms。若按中位数插值，中位数为 $(150+300)/2=225$ ms，两种口径都应标注。

设 SLO 为 TTFT P90 不超过 600 ms、TPOT P90 不超过 200 ms。TTFT 的 P90 是 1000 ms，违约；满足 TTFT 阈值的请求有 A、B、C 共 3 条，占 75%。TPOT 四个值 100、120、200、200 ms 均不超过 200 ms，4 条全满足；联合满足 3 条，达标率 75%。注意中位数 150 ms（或 225 ms）看起来很好，P50 完全掩盖了 D 的 1 s 头延迟——这就是为什么尾延迟 SLO 不能由中位数代理。样本只有 4 条，P95/P99 都只能等于 1000 ms，不能据此声称“P99 稳定在 1 s”。

### 示例二：goodput 曲线与“最大 QPS”的两种读法

对同一服务逐步提高到达率 $\lambda$，每次测 10 s 窗口，得到下表。完成吞吐只计正常结束的请求，$G(\lambda)$ 为其中同时满足 TTFT/TPOT SLO 的比例：

| 到达率 $\lambda$（req/s） | 完成吞吐（req/s） | 达标比例 $G$ | goodput（req/s） |
| ---: | ---: | ---: | ---: |
| 1 | 1.00 | 1.00 | 1.00 |
| 2 | 1.98 | 0.99 | 1.96 |
| 3 | 2.85 | 0.95 | 2.71 |
| 4 | 3.55 | 0.82 | 2.91 |
| 5 | 3.85 | 0.55 | 2.12 |

计算：$\lambda=4$ 时 goodput $=3.55\times0.82=2.911$ req/s，是这张表的单点最大值；但它的达标比例只有 82%。若按 DistServe 的“>90% 请求满足 SLO”的定义，最大可用到达率应落在 $\lambda=3$ 与 $4$ 之间：线性插值 $G=0.90$ 处约 $\lambda=3+(0.95-0.90)/(0.95-0.82)\approx3.385$ req/s，此时 goodput 约 $3.385\times0.90\times(\text{完成/到达}\approx0.92)\approx2.81$ req/s。两个数字都合理，但含义不同：2.91 是“达标完成率的最大值”，2.81 是“满足至少 90% 达标的约束下所能承诺的速率”。报告时必须写清选的是哪一个，不能只丢出一个“goodput=2.9”。

同时可见，原始完成吞吐在 $\lambda=5$ 仍有 3.85 req/s，比 $\lambda=3$ 的 2.85 高，但 goodput 已从 2.71 跌到 2.12——这正是“只看吞吐会鼓励过载”的例子。

### 示例三：长度分布、均值与加权

设 90% 的请求输出 100 个 token，10% 输出 1000 个 token；假设 TPOT 在短请求上为 50 ms、长请求上为 80 ms，TTFT 均为 0.3 s。短请求端到端为

$$
0.3 + 99\times0.05 = 5.25\ \text{s},
$$

长请求端到端为

$$
0.3 + 999\times0.08 = 80.22\ \text{s}.
$$

按 90/10 混合，平均端到端为 $0.9\times5.25+0.1\times80.22=12.75$ s，中位数接近 5.25 s，而 P95 落在长请求上，约 80.22 s。平均输出 token 数为 $0.9\times100+0.1\times1000=190$，也远低于 P95 的 1000：规划吞吐时可使用均值工作量，规划尾延迟与并发时必须使用高分位。若把短请求的 50 ms 与长请求的 80 ms 混合，请求级平均 TPOT 为 $0.9\times50+0.1\times80=53$ ms，而 token 级平均为

$$
\frac{0.9\times100\times50+0.1\times1000\times80}{0.9\times100+0.1\times1000}
=\frac{4500+8000}{190}\approx65.8\ \text{ms},
$$

两者相差 12.8 ms。若不说明权重，团队之间很容易对同一个“TPOT=55 ms”得出不同结论。

## 变体、对比与权衡

| 指标 | 起点 | 终点 | 包含什么 | 主要揭示 | 盲点 |
| --- | --- | --- | --- | --- | --- |
| TTFT | 请求到达 | 第 1 个输出 token | 排队、prefill、调度、网络（按口径） | 交互首响体验、prefill/排队压力 | 不反映生成阶段的卡顿 |
| TBT / ITL | 上一个输出事件 | 当前输出事件 | 相邻流式输出的间隔 | 流式抖动、chunked prefill 停顿 | 多 token 输出时与逐 token 间隔不一致 |
| TPOT | 第 1 个 token | 最后一个 token | 解码阶段平均速度 | decode 效率、批大小与带宽 | 平均掩盖 TBT 尖峰与首 token |
| E2E | 请求到达 | 最后一个 token | TTFT 与全部 decode 间隔 | 用户完成一次任务的体感 | 与长度强相关，不可脱离长度比较 |
| 完成吞吐 | 窗口起点 | 窗口终点 | 每秒正常结束的请求/token | 系统产能与饱和程度 | 不计 SLO 与超时、拒绝 |
| goodput | 窗口起点 | 窗口终点 | 只计满足 SLO 的完成 | 业务有效产出、SLO 下容量 | 定义（达标率 vs 约束下最大速率）需注明 |

| 报告统计量 | 回答的问题 | 样本量要求 | 容易误导之处 |
| --- | --- | --- | --- |
| 均值 | 平均体验如何 | 低 | 被长尾与极端值拉偏；无法描述分布形状 |
| P50 | 典型请求如何 | 低 | 一半请求可能很差；无法支撑尾 SLO |
| P90/P95 | 大多数体验如何 | 中 | 仍有 5%–10% 违约；阈值与样本量需披露 |
| P99 | 尾部体验如何 | 高（约需百倍以上样本） | 小样本时等于最大值；单点噪声大 |
| CVaR / 最大超限 | 违约时有多严重 | 高 | 需定义尾部集合与窗口；跨窗口不可混算 |

三个值得权衡的设计选择：

1. **请求级 SLO 还是 token 级 SLO**：请求级要求每个请求的 TTFT/TPOT 都在阈值内；token 级把每个 token 的间隔当样本，长请求的每一秒都被计量。请求级更接近“一次任务是否可接受”，token 级能更敏感地发现流式卡顿，但更容易被少数超长请求支配。
2. **P90 达标还是每请求截止时间**：DistServe 一类工作使用 P90 约束来定义 goodput（[DistServe](source:distserve)），实现简单、便于容量比较；但 P90 允许 10% 请求违约，若业务要求“每个付费请求都达标”，就需要按请求设置 deadline 或者独立队列，并接受更高容量成本。
3. **服务端口径还是客户端口径**：服务端口径适合定位引擎瓶颈；客户端口径才是用户体验。两者都要采集，报告时注明是否包含网络、网关排队与首包渲染。流式响应还应区分“首 token 生成”与“首段到达客户端”。

此外，吞吐与 goodput 既可按请求计，也可按输出 token 计。若长短请求的 SLO 达标率差异很大，按 token 计的 goodput 会显著高于按请求计——因为长请求贡献更多 token。两种口径的分子分母都不同，不能混用。

## 常见误区、反例与失效条件

1. **误区：吞吐高就代表服务好。** 原始完成吞吐会把超时、拒绝、低质量输出都排除在分母之外，且在过载时仍可能维持较高值；同一系统在 $\lambda=5$ 时完成吞吐 3.85 req/s、goodput 仅 2.12 req/s（示例二），按前者扩容会继续把用户推入违约区。应把 SLO 达标率与 goodput 作为对外指标，把吞吐作为诊断指标。
2. **误区：TTFT 只由 prefill 决定。** 只看到 prefill 内核慢而忽略排队，会在突发时误判：输入长度分布不变、内核不变，但队列从 0 涨到数十个请求，TTFT 照样从 200 ms 涨到数秒。必须同时看 `request_queue_time_seconds` 与 `request_prefill_time_seconds`（[vLLM Metrics 文档](source:vllm-metrics-doc)）；网络与网关延迟还要在客户端口径里另算。
3. **误区：TPOT 可以代表每一步的间隔。** TBT 是逐间隔分布，chunked prefill、抢占重算、投机解码验证失败都会造成某个间隔远大于平均；投机解码一次输出多个 token 时，流式 ITL 与逐 token TPOT 的样本权重也会不同（[vLLM Metrics 文档](source:vllm-metrics-doc)）。只报 TPOT 均值会让“平均不快但偶发卡 300 ms”的服务看起来合格。
4. **误区：P50 或平均值足以定义 SLO。** 示例一中 P50 是 150 ms（插值 225 ms），P90 却是 1000 ms；如果业务承诺“95% 请求在 1 s 内返回首 token”，P50 达标没有意义。反过来，也不能只报一个 P99 而忽略样本量与尾部严重程度。
5. **误区：不同报告的分位数可以直接比较。** 统计窗口、负载水平、输入/输出长度分布、测量点（服务端/网关/客户端）、是否包含冷启动、是否把失败与重试计入，都会改变分位数。两个都声称“P95 TTFT 800 ms”的系统，若一个包含 32K 输入长请求、另一个只测 256 输入，结论不可比。报告必须附带分布与配置。
6. **误区：平均输出长度可以代表容量与 SLO。** 示例三中平均输出 190 token、平均 E2E 12.75 s，但 P95 是 80.22 s；按均值规划并发与 KV 容量，长请求到来时会出现严重排队甚至显存不足。应按分位与桶规划，且明确桶的占比。
7. **误区：把未完成请求当作没发生。** 客户端超时后断开、服务端取消、准入拒绝的请求如果不出现在日志里，TTFT 与 TPOT 只统计了“幸运儿”，goodput 被高估。记录 `status`、取消原因、拒绝原因与到达时间，才能把失败计回分母。
8. **误区：goodput 一定等于吞吐乘以 SLO 达成率。** 若用“>90% 请求达标”定义 goodput，它是约束下的最大到达率，而不是把某次运行的吞吐乘上达标率；若用“达标完成数/秒”定义，则它是运营指标。两种定义都合理，但必须在同一份报告里保持一致。

**失效条件**：样本量不足（如 100 条请求硬算 P99）；观察窗口短于突发周期；负载为闭循环而非开环到达；模型/分词器/长度分布或系统版本发生变化；把预填充与解码、冷启动与稳态混在同一分位；SLO 阈值没有写清分位与违约预算。这些情况下，即使数字精度很高，结论也不可复现。

## 2024 年后的前沿与开放问题

- **以 goodput 与 SLO 约束为中心的评测。** DistServe（[DistServe](source:distserve)，OSDI 2024，同行评议）把 TTFT 与 TPOT 同时作为约束，以“满足约束的最大每 GPU 请求率”为优化目标，报告在 >90% 请求达标下相对基线可服务 7.4× 请求或收紧 SLO 12.6×（论文评测条件依赖模型与硬件）。它把社区从“最大吞吐”推向“有效 goodput”。
- **尾延迟约束下的调度指标。** Sarathi-Serve（[Sarathi-Serve](source:sarathi-serve)，OSDI 2024，同行评议）关注 TBT 停顿，用 chunked prefill 把长 prefill 切块并抬升批大小；其报告中 Mistral-7B 单 A100 的服务容量提升 2.6×、Yi-34B 双 A100 提升 3.7×（论文给定配置）。这提示指标设计必须能观测到“平均好、尖峰差”的调度行为。
- **真实负载 trace。** BurstGPT（[BurstGPT](source:burstgpt-2024)，预印本，2024）发布约 1,031 万条、跨 213 天的 Azure OpenAI GPT 服务 trace，显示并发突发、会话间隔、响应长度分布与失败；用真实 trace 生成到达与长度分布，比固定 QPS 假设更接近生产，也暴露了标准分位报告在突发下的局限。
- **标准化基准与口径。** MLPerf Inference: Datacenter（[MLPerf Inference](source:mlperf-inference)，MLCommons 标准，2025）用 SingleStream、MultiStream、Server、Offline 四个场景区分延迟约束与最大吞吐；Server 场景与业务 SLO 的关系最紧，但基准的固定模型、数据集与延迟目标仍不能替代业务自己的长度分布与阈值。
- **引擎侧指标可观测性。** vLLM 的 Metrics 文档（[vLLM Metrics 文档](source:vllm-metrics-doc)，官方文档，2025）给出 TTFT、ITL、逐请求 TPOT、E2E、queue/prefill/decode 时间、admission rejections、成功请求按 finish reason 计数的定义与直方图，并提醒 ITL 与 TPOT 的聚合差异；这让“按桶、按窗口、含拒绝”的报告成为可能。

开放问题（尚无统一答案）：① 如何为多轮 Agent 与工具调用定义端到端 SLO——工具等待、重试与会话级缓存使得“一次请求”边界模糊（与 [推理负载与 Test-Time Scaling 服务](topic:sys.inf.reasoning) 交叉）；② 推理模型的思考 token 与答案 token 是否应分开计量、分别设 SLO；③ P99 的置信区间与小样本下的尾部估计如何标准化；④ goodput 应该按请求、token、任务完成还是按质量加权；⑤ 多租户下按租户/适配器报告 SLO 时，如何避免长尾归属与噪声邻居造成的误判；⑥ PD 分离与路由层（请求可能先经过 prefill 池队列再进入 decode 池）下，TTFT/TPOT 的联合统计口径应如何定义。上述问题都依赖具体业务与负载，现有公开工作只给出了局部答案。

## 自测与面试追问

以下 5 题按概念、计算、统计到设计递进，供自测使用，并非企业真题。

**1. 概念：写出 TTFT、TPOT、TBT 与 E2E 的定义，并说明 chunked prefill 下 TBT 为什么会抖动。** TTFT 为到达至首 token 的时间，包含排队、prefill、调度与（客户端口径的）网络；TBT/ITL 为相邻流式输出事件的间隔；TPOT 为 $(c_i-t_{i,1})/(N_i^{out}-1)$；E2E 为到达至最后 token，等于 TTFT 加上全部间隔之和。chunked prefill 把长提示切成多段，每段可能插入 decode 批次，占用本应给 decode 的 step 时间或改变批组成，于是个别 TBT 变大；平均 TPOT 变化小，但 P99 TBT 可能显著上升。

**2. 计算：某 10 s 窗口内到达 50 条请求，完成 45 条，其中 36 条同时满足 TTFT/TPOT SLO；求吞吐、SLO 达成率与 goodput。** 完成吞吐 $=45/10=4.5$ req/s；以完成为分母的达标率 $=36/45=80\%$；以到达为分母的达标率 $=36/50=72\%$；goodput（达标完成率口径）$=36/10=3.6$ req/s。如果同时报告“≥90% 达标约束下最大到达率”，这里只有 72% 达标，说明当前负载已超出可承诺范围；必须先说明分母是到达还是完成，否则 80% 与 72% 会引发争论。

**3. 计算：4 个请求的 TTFT 为 0.12、0.15、0.30、1.00 s，按最近秩求 P50 与 P90；若 SLO 是 P90 ≤ 0.6 s，是否达标？需要多少样本才能稳定估计 P99 的 10 个尾部点？** 升序后 P50 为第 $\lceil4\times0.5\rceil=2$ 个值 0.15 s；P90 为第 $\lceil4\times0.9\rceil=4$ 个值 1.00 s，超过 0.6 s，不达标；满足阈值 3/4=75%。P99 要看到 10 个尾部样本约需 $10/(1-0.99)=1000$ 条请求；4 条样本的 P99 只是最大值。

**4. 诊断：某服务 P50 TTFT 200 ms、P90 TTFT 300 ms，但 P99 TTFT 3 s，且 TPOT 分位正常；列出三种可能原因与验证方法。** ① 队列突发：检查 `request_queue_time_seconds` 的 P99 与到达率时间序列，按窗口对比；② 长输入或特定桶：按 $n_{in}$ 分桶看 P99 是否集中在长提示，检查 prefill 时间直方图；③ 长请求 prefill 与 decode 混批、或请求在 decode 池等待：看 TBT P99、chunked prefill 配置、抢占/重算计数与 PD 队列指标；④ 客户端网络/网关慢：在网关与服务端分别采样对照；⑤ 冷启动或缓存未命中：排除刚启动/模型切换后的时间窗口。定位前不要先调内核。

**5. 设计：为一个 9:00–18:00 有明显峰值的 API 设计 SLO 与 goodput 报告，至少包含哪些字段？** 建议包括：服务端与客户端双口径的 TTFT、TBT/ITL（P50/P90/P95/P99）、逐请求 TPOT 与 E2E；按输入/输出长度桶与总体分布；按分钟与峰值窗口的完成吞吐、达标率、goodput 与准入拒绝/超时/取消计数；样本量、分位定义、冷/热状态、模型/引擎版本与负载生成方式（是否开环、是否使用 BurstGPT 类 trace）；以及 SLO 阈值、违约预算与对应最大到达率。若业务有多个租户或适配器，按租户/适配器分面报告，避免热点掩盖小租户违约。

## 参考资料

- [Metrics - vLLM](source:vllm-metrics-doc)：官方文档（2025）；TTFT、ITL、逐请求 TPOT、E2E、queue/prefill/decode 时间、准入拒绝与流式直方图的定义和差异说明。
- [DistServe](source:distserve)：同行评议（OSDI 2024）；以 TTFT 与 TPOT 约束定义 goodput，并给出满足 >90% 请求约束的最大请求率评测。
- [Sarathi-Serve](source:sarathi-serve)：同行评议（OSDI 2024）；chunked prefill、停顿控制与 TBT 尾延迟约束。
- [BurstGPT](source:burstgpt-2024)：预印本（2024）；约 1,031 万条、213 天真实 LLM 服务 trace，覆盖并发突发、会话间隔、响应长度与失败。
- [MLPerf Inference: Datacenter](source:mlperf-inference)：MLCommons 标准（2025）；SingleStream/MultiStream/Server/Offline 场景、负载生成与延迟约束的报告规范。
- [vLLM documentation](source:vllm-docs)：官方文档（2025）；引擎整体设计与指标采集的上下文。

## 覆盖检查与边界

本单元覆盖了本条目的全部要点：TTFT 的排队、prefill 与网络组成；TBT/ITL/TPOT/E2E 的定义与统计窗口，以及逐流采样与逐请求聚合的差异；输入/输出长度分布、P95/P99 尾延迟与样本量；goodput 只统计满足 SLO 的请求，并区分“达标完成率”和“约束下最大到达率”；用 BurstGPT 与 MLPerf Inference 说明负载与报告规范。边界如下：排队论、到达突发、队头阻塞、准入/限流/降级与延迟-吞吐曲线在 [排队、批处理与延迟-吞吐权衡](unit:sys.inf.serving.queue)；连续批处理、chunked prefill、抢占与显存预算的机制归 [连续批处理与内存管理](topic:sys.inf.batching)；Prefill-Decode 分离、KV 传输与路由归 [分布式推理与分离部署](topic:sys.inf.distributed)；故障、重试、降级与多租户配额归 [可靠性、容错与多租户](topic:sys.inf.reliability)；容量与成本估算见 [容量规划与成本估算](unit:sys.inf.serving.capacity)。测量工具、基准方法与统计误差的一般讨论见 [性能剖析、基准与能耗](topic:sys.hw.measure)，本单元不重复。

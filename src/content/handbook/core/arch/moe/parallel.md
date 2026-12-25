---
uid: core.arch.moe.parallel
kind: unit
title: 专家并行与系统工程
description: 从 all-to-all 通信、显存与流水重叠出发，解释专家并行为何成为 MoE 训练与推理的系统瓶颈，并给出可复算的估算方法。
order: 4
reviewed: "2026-12-24"
status: published
---

## 问题动机与学完应能

MoE 的参数量随专家数线性增长，但每个 token 每层只激活 k 个专家；若把所有专家放在同一张卡上，总参数与优化器状态会很快超过显存，而单卡算力也无法同时服务所有专家。自然的做法是**专家并行**（Expert Parallelism，EP）：把 E 个路由专家分散到 N_EP 个设备，每张卡只保存 E/N_EP 个专家的权重。代价是 token 不再在本地完成 FFN：路由器先决定每个 token 去哪些专家，系统必须把这些 token 的隐藏状态经由 **all-to-all dispatch** 发到持有目标专家的设备，算完再经 **combine** 送回原设备。每层至少两次全局交换，使专家并行从“显存拆分手段”变成“通信系统问题”。

这一点在规模上尤其突出。GShard 用分片注解把专家层自动切到多设备并训练超大稀疏模型（source:gshard）；DeepSeek-V3 在 2048 张 H800 上同时使用 16 路流水并行、64 路专家并行与 2 路数据并行，每个 MoE 层有 256 个路由专家加 1 个共享专家，并用 DualPipe 把通信与计算重叠（source:deepseek-v3-2024）。推理侧同样受放置影响：总参数决定显存，激活参数决定每 token 计算，小批量解码时 all-to-all 延迟与负载不均往往比算力更先成为瓶颈。

学完应能：

- 推导每层 all-to-all 的数据量、对称通信量，以及每卡 token 数随设备数与专家数的变化。
- 估算通信与计算的时间比，判断某配置是通信受限还是计算受限，并说明假设何时失效。
- 用总参数与激活参数估算显存与计算量，区分训练与推理的放置需求。
- 解释 GShard 自动分片、DeepSeek-V3 的 2048 卡并行组合与 DualPipe 重叠思路。
- 分析容量因子、路由分组、本地副本对负载与通信的影响，并识别常见误区。

## 先修直觉与适用边界

先修包括 [稀疏路由与门控](unit:core.arch.moe.routing)（token 如何选专家）、[负载均衡与容量因子](unit:core.arch.moe.balance)（如何衡量与缓解负载偏斜）、[专家切分与共享专家](unit:core.arch.moe.experts)（专家粒度与共享专家设计）以及 [MoE 缩放律](unit:core.arch.moe.scaling)（专家数、激活比与模型质量的关系）；系统侧可参考 [并行训练系统](topic:sys.train.parallel)。本单元不重复这些算法，只把它们作为 EP 的输入约束。

不依赖公式的直觉：把专家想成分布在多个仓库（设备）里的专用加工台，token 是待加工零件。路由器给每个零件开出至多 k 张工单；dispatch 是把零件连同工单装车、按目的地分拣并发往各仓库；combine 是把加工后的零件送回原发货地并加权拼装。容量因子是每个加工台预留的工位上限，分组是“只允许零件在若干片区之间流转”，本地副本是在需求高的片区多放一台同样的加工台。DualPipe 一类流水重叠，则像在两个方向同时发车，让装卸与加工尽量并行。

直觉的边界：当网络不是全双工无拥塞、跨节点带宽远低于节点内互联、路由高度相关导致热点、或解码阶段 token 很少时，“总数据量除以带宽”会严重低估实际耗时；此时延迟、同步、队列争用与落后者（straggler）比平均流量更重要。后文所有推导都先声明假设，再讨论失效条件。

## 定义、符号与假设

**定义（系统层面）**：

- 专家并行（EP）：把某层路由专家集合 E 划分到 N_EP 个 EP rank（通常对应 GPU）上，每个 rank 负责 E/N_EP 个专家的前向与反向计算。
- dispatch 与 combine：dispatch 将 token 表示发送到其被选专家所在 rank；combine 将各专家输出送回 token 原 rank 并按门控权重求和。二者各是一次 all-to-all；实现中可融合或分块，但数据搬运下界不变。
- 容量（capacity）：每个专家可接收的 token 数上限，通常写成 $C = \lceil c \cdot Tk/E\rceil$，c 为容量因子；溢出 token 可被丢弃、绕过或重排，取决于系统与 [均衡策略](unit:core.arch.moe.balance)。
- 分组（grouping）：对路由或交换施加的分组约束，包括把 token 划成组以限制瞬时缓冲与通信范围，以及把专家按节点分组并限制每个 token 可选的专家组数。后者影响跨节点 fan-out，前者影响峰值缓冲与尾部延迟。
- 本地副本（local replica）：把同一专家的权重在多个设备（通常邻近 token 来源）放置多份，按复制份数分担负载或就近服务。副本会增加权重显存、同步与放置管理成本。

为推导记号如下（表 1）：

| 符号 | 含义 | 默认单位或说明 |
| --- | --- | --- |
| T | 一个 MoE 层处理的 token 数（一个 microbatch） | 个 token |
| k | 每 token 激活的路由专家数 | 个 |
| d | 隐藏维度，即被搬运的 token 向量长度 | 个元素 |
| b | 每个元素的通信字节数，如 BF16 为 2 | 字节 |
| E | 每层路由专家总数 | 个 |
| N_EP | 专家并行度（EP rank 数） | 个设备 |
| c | 容量因子 | 无量纲 |
| E_dev | 每卡专家数，等于 E/N_EP | 个 |
| alpha | 单个专家 FFN 的线性投影矩阵数，普通 FFN 为 2，SwiGLU 为 3 | 个 |
| d_f | 专家 FFN 中间维度 | 个元素 |
| C_eff | 每卡有效算力 | FLOP/s |
| B_eff | 每卡参与 all-to-all 的有效单向带宽 | 字节/s |
| P_total、P_routed、P_active | 总参数、路由专家参数、每 token 激活参数 | 个参数 |
| N、P_PP、N_DP | 总设备数，以及流水并行度、数据并行度，N = P_PP × N_EP × N_DP | 个设备 |

**推导假设（A1–A6，后文逐条使用）**：

- A1：路由均匀且各 token 独立，每个 token 恰好选择 k 个互不相同的专家；忽略门控权重本身的通信。
- A2：专家大小一致，dispatch 与 combine 只搬运 d 维 BF16 向量，不压缩、不量化通信；忽略索引、偏移与元数据字节。
- A3：网络具有全双工、无阻塞的 bisection 带宽，每个 EP rank 的有效单向注入带宽为 B_eff；基准式不区分节点内与跨节点带宽，需要时另设分段带宽。
- A4：计算只计被选专家的 FFN 前向，每 token-专家对的浮点运算量为 $2\alpha d d_f$（乘加各计一次）；忽略注意力、激活函数、路由与归一化的计算。
- A5：所有专家实际负载等于期望 $Tk/E$，容量按期望设置，不讨论溢出与丢弃；需要讨论时单独引入容量因子。
- A6：训练中一个优化步的有效工作可由总 token 数 B 计算，流水气泡、启动延迟与同步等待暂不计入下界公式。

这些假设用于得到可复算的基准量级；真实系统的偏差通常来自跨节点带宽更低、路由相关、容量 padding、内核启动与流水气泡，后文会在误区与失效条件中逐项修正。

## 完整推导：从 all-to-all 到流水重叠

### 每层通信量、分组与每卡 token 数

在每个 MoE 层中，每个 token 的 d 维向量要发给 k 个专家，因此一次 dispatch 的全局发送数据量为

$$
V_{\text{dispatch}} = T k d b.
$$

每个专家算完后要返回一个 d 维输出，combine 的数据量与 dispatch 对称；若实现把每 token 的 k 个输出分别送回原 rank 再加权，则整个层往返的总通信量为

$$
V_{\text{comm}} = 2 T k d b.
$$

这是全局口径（所有 EP rank 的发送量之和），在 A1–A3 下每个 rank 发送（也接收）的数据量为 $V_{\text{comm}}/N_{\text{EP}} = 2Tkd b/N_{\text{EP}}$。注意它是“对称通信量”：dispatch 与 combine 各 1 份，不是 2 份 dispatch；若只算单程会低估一半。若系统在 dispatch 前对 token 做量化或只传路由后的压缩表示，b 会改变，但必须把反量化与精度损失计入。

**分组如何改变上述量**。把 token 分成大小为 $G_t$ 的组逐步处理时，单次 all-to-all 的瞬时数据量从 $Tkd b$ 降到 $G_t k d b$，峰值缓冲随 $G_t$ 缩小，但组数 $T/G_t$ 增加，启动延迟与同步次数随之增加；若每组独立设容量，则每专家每组容量为 $C_G=\lceil c\,G_t k/E\rceil$，组太小会让统计波动放大、溢出率上升。把专家按节点分为 G 组（每组 E/G 个专家）时，在均匀随机路由下，一个 token 的一条 token-专家边跨节点（目标专家不在源节点）的比例为 $1-1/G$；例如 8 个节点时为 7/8 = 87.5%。若限制每个 token 最多选择 M 个专家组，则它接触的远程节点数被压到至多 M（通常 M−1 个远程组，若选中本组），对 k 较大时可显著降低跨节点 fan-out；但同组内仍可能有多个专家，因此跨节点字节并非按 M/G 简单等比例缩小，还要看组内专家分布与每 token 选中的专家数。DeepSeek-V3 面对每 token 8 个路由专家、8 个节点、256 个专家的设置，采用节点受限路由（每 token 最多选 4 个节点）来压低跨节点通信，这是分组约束的直接工程动机（source:deepseek-v3-2024）。

**设备数、专家数与每卡 token 数**。在均匀路由（A1）下，每个专家平均收到

$$
\bar t_e = \frac{Tk}{E},
$$

每个 EP rank 平均持有的专家数与处理的 token-专家对数分别为

$$
E_{\text{dev}} = \frac{E}{N_{\text{EP}}}, \qquad \bar t_{\text{dev}} = \frac{Tk}{N_{\text{EP}}} = E_{\text{dev}}\,\bar t_e.
$$

这里 $\bar t_{\text{dev}}$ 是 token-专家对而不是去重后的 token 数；每个 token 会被计 k 次。由 $E_{\text{dev}}$ 可见，固定 E 时增大 N_EP 会减少每卡专家数，直到 $N_{\text{EP}}=E$ 时每卡只剩 1 个专家；若继续增大 N_EP 而不增加 E，就会出现无专家可放的 rank，除非复制专家或切分单个专家。反过来，固定每卡专家数而增大 E 时，必须同步扩大 N_EP；此时每专家 token 数 $\bar t_e$ 随 E 下降，容量与每 expert 的 GEMM 形状随之变小，系统可能从算力受限转为启动延迟与调度开销受限。容量因子通过 C 控制 padding：按期望负载设置容量会因二项波动造成溢出，放大 c 则用更多 padding 计算换稳定；实际负载若存在热点，容量与副本设计比平均公式更重要。

### 通信计算比与瓶颈判别

在 A1–A4 下，一个 rank 在一个 MoE 层上的计算量来自它负责的 $\bar t_{\text{dev}}=Tk/N_{\text{EP}}$ 个 token-专家对，每个对约 $2\alpha d d_f$ FLOPs。于是每卡计算与通信时间为

$$
t_{\text{comp,dev}} \approx \frac{2\alpha T k d d_f}{N_{\text{EP}} C_{\text{eff}}}, \qquad t_{\text{comm,dev}} \approx \frac{2T k d b}{N_{\text{EP}} B_{\text{eff}}}.
$$

两者相除，T、k、N_EP 全部消去：

$$
r \equiv \frac{t_{\text{comm,dev}}}{t_{\text{comp,dev}}} = \frac{b\,C_{\text{eff}}}{\alpha d_f B_{\text{eff}}}.
$$

这一步说明：在理想均匀、全双工、无气泡的模型里，通信与计算同比例随 token-专家对增长，因此**单卡通信计算比只由硬件比率（有效算力与有效带宽之比）与模型局部形状（b、alpha、d_f）决定**，与并行度无直接关系。它的实践含义是：设备算力与带宽之比越高、专家越“窄”（d_f 越小）、通信精度越高，系统越偏向通信受限；反之，增大 d_f 或用更低精度通信可以降低 r。用典型量级代入：取 b=2、alpha=3、d_f=2048、C_eff=300 TFLOP/s、B_eff=50 GB/s，有 r = 2×3e14/(3×2048×50e9) ≈ 1.95，即仅专家 FFN 的通信时间就接近计算时间的两倍（这些数值仅用于示意量级，不是特定硬件实测；B_eff 需按实际互联与 all-to-all 效率测量）。若 B_eff 提高到 200 GB/s，r 降到约 0.49，计算才成为主导。

真实系统还要加入固定延迟 $\tau_{\text{lat}}$（内核启动、同步、跳数与拥塞排队），可写成

$$
t_{\text{comm,dev}} \ge \tau_{\text{lat}} + \frac{2Tkd b}{N_{\text{EP}} B_{\text{eff}}}.
$$

当 T 很小时（例如解码阶段每卡只有几个 token），第二项变小而第一项不变，r 随 T 下降而迅速上升，因此“大 EP、小批量”推理常由延迟主导；训练中每个 microbatch 的 T 较大，可用流水与重叠隐藏一部分通信，但跨节点带宽若低于节点内带宽，公式中的 B_eff 应换成较小的跨节点有效值，r 随之恶化。分组约束正是通过减少跨节点边比例来改变实际 B_eff 的一项手段。

### 显存、激活参数与计算量的分离

MoE 的总参数由所有专家与共享、非专家部分构成；每 token 只激活 k/E 的路由专家，因此

$$
P_{\text{active}} = P_{\text{other}} + P_{\text{shared}} + \frac{k}{E}P_{\text{routed}}, \qquad P_{\text{total}} = P_{\text{other}} + P_{\text{shared}} + P_{\text{routed}}.
$$

其中 $P_{\text{other}}$ 包括注意力、嵌入、输出头与归一化等非 MoE 参数。以 DeepSeek-V3 为例，技术报告给出的总参数 671B、每 token 激活 37B（source:deepseek-v3-2024），激活比约 5.5%；每个 token 的计算约按 37B 参数的一次前向计（还取决于注意力等项），但**所有 671B 专家的权重都必须有地方存放**，不能因为每 token 只用 37B 就把显存按 37B 估算。显存权重下界可写为

$$
M_{\text{weights}} \approx \left(P_{\text{other,dev}} + P_{\text{shared,dev}} + \frac{P_{\text{routed}}}{N_{\text{EP}}}\right)b_w,
$$

其中 $b_w$ 是权重每参数字节数（BF16 为 2，FP8 为 1 等），下标 dev 表示已按 PP、TP 等切分到本卡的部分。训练时还需梯度与优化器状态，若用 BF16 权重与梯度加 FP32 Adam 的传统混合精度，每参数约需 $s_{\text{train}} \approx 2+2+4+4+4=16$ 字节（权重、梯度、FP32 主权重、一阶与二阶矩），于是

$$
M_{\text{train}} \approx s_{\text{train}}\left(P_{\text{other,dev}} + P_{\text{shared,dev}} + \frac{P_{\text{routed}}}{N_{\text{EP}}}\right) + M_{\text{act}} + M_{\text{comm}}.
$$

这里的 $M_{\text{act}}$ 是激活与 checkpoint 缓冲，$M_{\text{comm}}$ 是在途 token 与容量预留缓冲；它们与 $T k d b / N_{\text{EP}}$ 及流水在途 microbatch 数相关。实际训练用 FP8 权重、ZeRO 分片或重计算会改变各系数，但“总参数决定权重显存上界、EP 只切专家、非专家仍需 PP、TP、DP 或 ZeRO 分摊”的结构不变。以 671B 为量级：BF16 纯权重约 $671\times10^9\times2 \approx 1.34$ TB；即使 FP8 也约 671 GB，单卡 80 GB 无法容纳，必须把专家分散到 EP 组并用 PP 按层切分非专家部分；而每 token 只读与只算 37B 激活参数，计算侧远小于 671B 稠密模型。若进一步按 600B 路由专家、71B 非专家、EP=64、PP=16、BF16 粗算（仅示意、忽略共享专家与副本），每卡专家权重约 $600\text{B}/64\times2 \approx 18.8$ GB，非专家按 16 段流水切分后约 $71\text{B}/16\times2 \approx 8.9$ GB，合计约 27.7 GB 权重，尚未计梯度、优化器、激活与通信缓冲；这说明训练必须叠加多种并行，而推理即使只加载权重也依赖 EP 与 PP 的放置。

### 流水与专家并行的组合

令总设备数 $N=P_{\text{PP}} N_{\text{EP}} N_{\text{DP}}$，模型有 $L_{\text{MoE}}$ 个 MoE 层，一个优化步处理 B 个 token（含所有 DP 副本）。在理想均匀与完全重叠下，单卡在一个优化步中的计算量约为

$$
W_{\text{comp,dev}} \approx \frac{B\,L_{\text{MoE}}\,2\alpha k d d_f}{N},
$$

这是因为 PP 让每卡只负责 $L_{\text{MoE}}/P_{\text{PP}}$ 层，EP 让每层的 token-专家对分给 $N_{\text{EP}}$ 个 rank，DP 让不同数据副本并行；三项相乘正好是 N。类似地，单卡在一个优化步中需要发送的 all-to-all 字节约为

$$
W_{\text{comm,dev}} \approx \frac{B\,L_{\text{MoE}}\,2 k d b}{N},
$$

于是得到优化步时间下界（含流水气泡与同步项）：

$$
T_{\text{step}} \ge \max\left(\frac{W_{\text{comp,dev}}}{C_{\text{eff}}},\ \frac{W_{\text{comm,dev}}}{B_{\text{eff}}}\right) + T_{\text{bubble}} + T_{\text{sync}}.
$$

这个式子把“并行组合”说清楚：PP、EP、DP 都能把每卡平均工作量按 N 分摊，但方式不同——PP 切层并引入流水气泡，EP 切专家并引入 all-to-all 且对负载不均敏感，DP 复制权重与数据、在梯度同步时产生通信。流水气泡与 PP 段数 $P_{\text{PP}}$ 和 microbatch 数 m 相关：填充与排空阶段约有 $P_{\text{PP}}-1$ 个 stage 的空闲，microbatch 越多越能摊薄（常见写法以 $(P_{\text{PP}}-1)/m$ 或 $(P_{\text{PP}}-1)/(m+P_{\text{PP}}-1)$ 表示，取决于分母定义）；而通信能否被隐藏，取决于是否有足够的计算量与合适的调度把 all-to-all 放进计算空窗。DeepSeek-V3 的 DualPipe 通过成对方向上的前向与反向流水及 microbatch 重排，使跨节点 dispatch、combine 与专家计算、反向传播重叠，减少气泡并缩短暴露的通信时间（source:deepseek-v3-2024）。需要注意，重叠不改变数据量下界：若 $W_{\text{comm,dev}}/B_{\text{eff}}$ 大于 $W_{\text{comp,dev}}/C_{\text{eff}}$，再好的调度也只能把时间压到通信项附近，因此要同时优化路由局部性、EP 规模与通信精度。

GShard 的意义在于把这类并行从手写通信提升为“分片描述加自动布局”：用户用注解说明张量如何沿设备维度切分，系统自动插入必要的 all-to-all 与集合通信，并把专家分布到设备上，使 EP 能与其他并行维度组合（source:gshard）。它并不消除 all-to-all 的物理代价，而是让工程师能在编译器与运行时层面统一规划容量、分片与通信；后续系统在此基础上补上更细粒度的重叠、容量控制与跨节点内核优化。

## 算法流程与复杂度

下面的伪代码给出一个 MoE 层在 EP 组内的主流程，省略门控与均衡算法，详见 [路由与门控](unit:core.arch.moe.routing) 与 [负载均衡](unit:core.arch.moe.balance)：

```text
输入: 本地 token 表示 X[local_tokens, d], topk_expert[local_tokens, k],
      topk_weight[local_tokens, k], EP 通信域, 每专家容量 C,
      分组约束与本地副本映射
输出: 本层输出 Y[local_tokens, d]

1. 对本地每个 token 的 k 个目标专家按目标 EP rank 分桶;
   若启用分组约束, 只路由到允许组内的专家;
   若启用本地副本, 将目标专家映射到最近或负载较低的同权副本。
2. 打包 (source_rank, token_id, slot, x), 在 EP 组内执行
   all_to_all_v(dispatch), 把各桶发往目标 rank。
3. 目标 rank 按本地专家收集收到的 token, 按容量 C 截断或填充;
   对每个本地专家对其接收的 token 做 FFN (训练可重计算)。
4. 将专家输出按目标 rank 打包, 执行 all_to_all_v(combine),
   发回原 token 所在 rank。
5. 源 rank 收集同一 token 的 k 份输出, 按 topk_weight 加权求和
   得到 Y; 共享专家路径若在本地复制, 则与本地 token 直接计算后相加。
6. 可选: 用微批与流水调度把步骤 2-5 与相邻层注意力、反向计算或
   另一方向微批交错, 以隐藏通信; 记录每专家负载与跨节点字节。
```

**复杂度**（单 MoE 层、A1–A6 下）：

- 通信量：全局 $O(T k d)$ 元素，按字节为 $O(T k d b)$；每卡平均 $O(T k d b/N_{\text{EP}})$；需要两次 all-to-all，时间至少含带宽项 $O(T k d b/(N_{\text{EP}}B_{\text{eff}}))$ 与延迟项。
- 计算量：全局 $O(T k d d_f)$，每卡 $O(T k d d_f/N_{\text{EP}})$；容量填充会乘以与 c 相关的 padding 因子（均匀时约 c）。
- 显存：专家权重全局 $O(E d d_f)$，每卡 $O(E d d_f/N_{\text{EP}})$；在途 token 缓冲与 $O(T_{\text{micro}} k d)$ 相关，按组或微批处理时还应乘在途微批数，容量预留按 C 计算。
- 元数据与索引：每 token 的专家索引、偏移与重排缓冲为 $O(T k)$ 级别，通常小于 d 维隐藏状态的字节，但在小 d、小批量或大量小包时可能主导延迟。
- 路由重排：按目标 rank 分桶可用直方图与稳定分组做到 $O(T k)$，若需要全排序则 $O(T k \log(Tk))$；通信与计算仍是主项。

## 可复算手算示例

取 T=4096、k=2、d=7168、BF16（b=2）、N_EP=64，并设每层路由专家数 E=256（于是 E_dev=256/64=4 个专家每卡）。**明确假设**：单个 MoE 层、一个 microbatch 的 4096 个 token；top-2 路由；A1–A5 全部成立；均匀独立路由且无容量溢出；all-to-all 计入 dispatch 与 combine 两个方向；忽略索引与元数据；E=256 是额外设定，用于计算每卡专家数；不包含共享专家与注意力计算。题目给定 k=2，而 DeepSeek-V3 实际每 token 激活 8 个路由专家，此处跟随题设做简化，不混淆两者。

1. **dispatch 数据量**：

$$
V_{\text{dispatch}} = T k d b = 4096 \times 2 \times 7168 \times 2 = 117{,}440{,}512\ \text{bytes} = 117.44\ \text{MB} = 112\ \text{MiB}.
$$

2. **对称通信量（dispatch 加 combine）**：

$$
V_{\text{comm}} = 2 V_{\text{dispatch}} = 234{,}881{,}024\ \text{bytes} = 234.88\ \text{MB} = 224\ \text{MiB}.
$$

3. **每卡平均通信字节**：$234{,}881{,}024 / 64 = 3{,}670{,}016$ 字节 ≈ 3.67 MB = 3.5 MiB，其中 dispatch 与 combine 各 1.75 MiB 每卡。若再假设这 64 张卡组成 8 节点乘 8 卡，则每节点有 32 个专家；均匀随机路由下 7/8 的 token-专家边跨节点，dispatch 跨节点约 102.8 MB、往返约 205.5 MB，仅示意节点受限路由为何重要。

4. **每卡 token-专家对与每专家 token 数**：$\bar t_e = 4096\times2/256 = 32$ 个 token 每专家；$\bar t_{\text{dev}} = 4096\times2/64 = 128$ 个 token-专家对每卡，即 4 个专家乘 32。每个卡有 T/N_EP=64 个本地源 token，每个被送到 2 个专家，故有 128 个配对；去重后的 token 数是 64 而非 128。

5. **容量与 padding**：取 c=1.25，每专家容量 $C=\lceil1.25\times32\rceil=40$。每卡若按容量 padded，计算槽位从 128 增到 4×40=160，padding 浪费 25%；若取 c=1.0，容量恰为 32，任何正向波动都会溢出（均匀独立路由下每专家收到的 token 数近似二项分布，均值 32、标准差约 5.63，具体丢弃或重排规则见 [均衡单元](unit:core.arch.moe.balance)）。取 c=1.5 则容量 48、padding 50%，用更多算力换更少溢出。容量因子不是越大越好，它直接进入每卡 padded 计算量。

6. **通信与计算时间量级**：设每专家 FFN 用 SwiGLU（alpha=3）、中间维度 d_f=2048、每卡有效算力 C_eff=300 TFLOP/s、每卡有效单向带宽 B_eff=50 GB/s，均为示意性配置，不是硬件实测。每 token-专家对计算量

$$
2\alpha d d_f = 2\times3\times7168\times2048 = 88{,}080{,}384\ \text{FLOPs} \approx 88.08\ \text{MFLOPs}.
$$

每卡 128 对，合计 $11{,}274{,}289{,}152$ FLOPs ≈ 11.27 GFLOPs；按 300 TFLOP/s 得 $t_{\text{comp,dev}} \approx 37.6\ \mu\text{s}$。通信时间 $t_{\text{comm,dev}} \approx 3{,}670{,}016 / (50\times10^9) \approx 73.4\ \mu\text{s}$；比值约 1.95，与公式 $r=bC_{\text{eff}}/(\alpha d_f B_{\text{eff}})$ 一致。若计算与通信完全串行，耗时约 111 μs；完全重叠时暴露时间约 max(37.6, 73.4)=73.4 μs，仍是通信受限。若容量因子 1.25 且实际按 40 槽计算，计算时间增至约 $37.6\times1.25=47.0\ \mu\text{s}$，通信量不变，因为 padding 槽位不产生真实 token 往返。

7. **共享专家的量级补充**：DeepSeek-V3 每层另有 1 个共享专家且每 token 都会经过它。若某实现把共享专家在每个 EP rank 本地复制，则每卡只需对本地 64 个 token 多做一份同规模 FFN，增加 $64\times88.08\text{MFLOPs}\approx5.64$ GFLOPs，约 18.8 μs（按 300 TFLOP/s），但不增加 routed all-to-all 字节；这说明路由通信与本地共享计算要分开核算。

## 对比：EP、TP、DP、PP 的切分对象与通信模式

| 并行维度 | 切分对象 | 典型通信原语 | 通信位置与量级 | 主要收益 | 主要代价与适用条件 |
| --- | --- | --- | --- | --- | --- |
| 数据并行 DP | 输入数据与梯度，参数副本 | all-reduce 或 reduce-scatter 加 all-gather（ZeRO） | 每优化步按梯度桶同步，总量与参数量或梯度大小成正比 | 吞吐扩展、实现成熟 | 权重与优化器副本占显存，需同步梯度；常与 EP 组合 |
| 张量并行 TP | 单层内矩阵，如注意力头、FFN 维度 | all-reduce 或 all-gather | 每层多次，消息较小但频繁，依赖高带宽低延迟互联 | 单层权重与激活分片，降低单卡显存 | 通信频密，跨节点代价高，通常限制在节点内 |
| 流水并行 PP | 按层切成多个 stage | 相邻 stage 间点对点 send 与 recv 激活 | 每 microbatch 跨 stage 边界双向传输，气泡随 stage 数增大 | 降低每卡层数与显存，可与 EP 组合 | 流水气泡与调度复杂，DualPipe 等用于减少气泡并重叠 |
| 专家并行 EP | 每层路由专家参数 E | all-to-all dispatch 与 all-to-all combine | 每个 MoE 层两次，全局约 2Tkdb，每卡约 2Tkdb/N_EP | 大总参数下摊薄专家显存与计算 | 对负载不均、跨节点带宽与延迟敏感，需容量、分组、副本 |

选择并行方式时，先看要切的是什么：单层矩阵放不下用 TP，层数太多或跨节点显存不足用 PP，数据吞吐不足用 DP，专家总参数远大于激活参数用 EP。EP 不切单个专家的矩阵；若一个专家本身就放不下，需要把专家切分做得更细，或对专家内部使用 TP，这属于 [专家切分](unit:core.arch.moe.experts) 的范围。真实系统往往组合多种维度：DeepSeek-V3 在 2048 卡上采用 16 路 PP、64 路 EP（跨 8 个节点）与 2 路 DP，并配合 ZeRO-1 状态分片与 DualPipe；这让 671B 总参数的模型能按层和按专家分摊，同时让 EP 通信与计算重叠（source:deepseek-v3-2024）。但技术报告来自厂商预印本，具体吞吐与硬件配置相关，不能直接外推到其他集群。

## 误区、反例与失效条件

1. **误区：激活参数少，所以推理显存也小。** 反例：671B 总参、37B 激活的模型，BF16 权重仍需约 1.34 TB，FP8 约 671 GB；激活比决定每 token 的 FLOPs 与访存上限，不决定权重总容量。失效条件：使用极端量化把每参数压到 4 bit 以下，或按需从外部存储流式加载专家，才可能改变结论，但代价是 IO 延迟或精度。
2. **误区：EP 越大延迟越低、加速越线性。** 反例：每卡字节按 1/N_EP 下降，但延迟项 $\tau_{\text{lat}}$ 与跨节点跳数不降；当 N_EP 跨出节点边界、B_eff 从节点内高速互联降到跨节点网络，或 N_EP 大于 E 导致空 rank 与复制时，性能反而下降。固定 T=16 的解码批处理，每卡消息极小，64 路 EP 的 all-to-all 启动与同步可能比计算更贵。失效条件：batch 足够大、硬件支持高带宽跨节点 all-to-all 且内核实现低延迟时，增大 EP 才接近理想。
3. **误区：平均负载均匀就没有瓶颈。** 反例：均匀独立路由下每专家收到 token 数近似二项分布，均值 32、标准差约 5.63，c=1.0 时约一半专家会超过均值；热点路由（同领域或同序列）会让某些专家持续超载，慢 rank 拖住整个 all-to-all。容量因子、分组与副本只能缓解，不能使相关性消失。失效条件：路由经过显式负载均衡且负载方差受控、批量足够大时，尾部影响才小。
4. **误区：只算 dispatch 的通信量就够了。** 反例：专家输出必须返回原 token 所在 rank 再做加权求和，combine 与 dispatch 同量级，合计是单程的两倍（本单元公式中的 2 倍）；此外 padding、元数据和路由重排还会增加时间。若错误地只算 $Tkdb$，会把通信瓶颈低估一半。
5. **误区：DualPipe 或重叠可以消除通信。** 反例：重叠最多把总时间从 $t_{\text{comp}}+t_{\text{comm}}$ 降到 $\max(t_{\text{comp}},t_{\text{comm}})$ 加气泡与同步；本单元算例中 $t_{\text{comm}} \approx 73.4\ \mu\text{s} > t_{\text{comp}} \approx 37.6\ \mu\text{s}$，即使完美重叠仍受通信限制。重叠还需要足够的 microbatch 与计算填充，microbatch 太少时暴露的通信与气泡更大。
6. **误区：分组越细、容量越大、副本越多越好。** 反例：分组太小增加集合通信次数与溢出波动；容量 c 从 1.25 增到 1.5 会把 padding 计算从 25% 提到 50%；副本增加权重显存与训练同步，每步要保证多份权重一致或接受延迟更新，热点副本本身也可能变成新瓶颈。失效条件：只有当热点负载足够高且网络与显存余量充足时，复制才有净收益。

## 2024+ 前沿与开放问题

**DeepSeek-V3 技术报告**（技术报告，预印本，arXiv:2412.19437，2024）展示了规模化的系统组合：2048 张 H800 上使用 16 路 PP、64 路 EP 与 2 路 DP，每层 256 个路由专家加 1 个共享专家，节点受限路由限制每个 token 最多选 4 个节点，并用 DualPipe 重叠通信与计算（source:deepseek-v3-2024）。其工程价值在于把 EP、PP、DP、路由局部性与专用通信内核放在同一套训练配方里；需要强调的是，这是厂商技术报告而非同行评议的独立复现，吞吐与效率数字依赖具体集群、网络与实现，不能当作普适常数。开放问题包括：节点受限路由在更大节点数或异构网络下的最优 M 与专家分组如何选择；通信压缩到 FP8 或更低精度是否仍能保持训练稳定；EP 大组内单卡故障的恢复成本如何降低；以及重叠收益在真实拥塞下是否可持续。

**MegaScale-Infer**（预印本，arXiv:2504.02263，2025）关注推理侧的专家并行，提出把 attention 与 expert 解耦的分离式专家并行思路（source:megascale-infer）。动因是训练与推理对并行度的需求不同：attention 与 expert 的计算形状、显存占用和通信模式各异，用同一套 EP 放置会在小批量解码时留下大量空闲与 all-to-all 等待。该工作属于 2025 年预印本，尚未经过同行评议的独立复现；其分离架构的最优比例、突发流量下的 SLO、KV 缓存与专家副本的协同、以及跨不同 MoE 架构的可移植性仍是开放问题。对工程师的启示是：推理不能照搬训练的 EP 布局，需要把权重容量、每 token 激活计算、解码批大小和互联拓扑一起考虑。

**Upcycling MoE 缩放律**（预印本，arXiv:2502.03009，2025）研究从稠密检查点上循环构建 MoE 的缩放行为（source:upcycling-2025）。从系统视角看，upcycling 复用已有稠密训练、减少从零训练稀疏模型的前期算力，但会引入路由器与专家初始化、重新平衡以及专家放置等新问题；此外，其缩放拟合来自特定规模与数据分布，能否外推到万亿参数、跨节点 EP 与真实推理流量仍需验证。更早的 **GShard**（会议论文，ICLR 2021，arXiv:2006.16668）奠定了自动分片与专家并行的系统基础（source:gshard），但当时尚未面对今天千卡级集群的跨节点 all-to-all 与复杂重叠需求。

综合来看，2024 年以后的开放问题集中在四处：其一，规模扩展时“扩大 EP”与“限制跨节点 fan-out”的权衡，节点受限路由、专家分组与副本放置如何联合优化；其二，延迟敏感的推理场景中，如何把 attention 与 expert、prefill 与 decode 的并行与放置解耦，并在 SLO 下动态调度；其三，通信精度、量化与数值稳定性之间的边界，特别是低精度 all-to-all 对路由与训练的影响；其四，超大 EP 组的容错、弹性与独立可复现评测。现有前沿多为预印本或厂商报告，证据强度不同，工程选型应区分论文结论、技术报告声明与可复现实验。

## 自测与面试追问

**题 1（概念）**：EP 中为什么必须用 all-to-all 完成 dispatch 与 combine，而不能用 all-reduce 替代？

答案要点：每个 token 的目标专家不同，dispatch 需要把不同目的地的 token 子集发到不同 rank，是“按目的地分发”的 all-to-all；all-reduce 会把所有 rank 的张量聚合成相同形状，无法在不浪费大量带宽与显存的前提下形成每个专家所需的 token 集合。combine 需要把各专家输出送回原 token 所在 rank 再做加权求和，同样是 all-to-all。all-reduce 只有在所有 rank 都持有全部 token、并且愿意承担复制计算时才可能模拟，代价不可接受。

**题 2（计算）**：T=8192、k=2、d=4096、BF16、EP=32。求 dispatch 数据量、对称通信量与每卡平均往返字节，并说明依赖哪些假设。

答案要点：dispatch = 8192×2×4096×2 = 134,217,728 字节 = 128 MiB；对称通信量 = 268,435,456 字节 = 256 MiB；每卡平均 = 256 MiB/32 = 8 MiB，其中 dispatch 与 combine 各 4 MiB。依赖 A1–A3：均匀独立 top-2 路由、BF16 无压缩且忽略元数据、全双工无阻塞带宽；若存在容量溢出、分组跨节点或压缩，需修正。

**题 3（推导与失效）**：写出通信计算比 r 的表达式并解释为何在理想模型中与 N_EP 无关；若某集群实测 r 随 EP 增大而上升，可能原因有哪些？

答案要点：$r = bC_{\text{eff}}/(\alpha d_f B_{\text{eff}})$。因为每卡通信量与计算量都正比于 $Tk/N_{\text{EP}}$，N_EP 在比值中约去。实测上升的可能原因：EP 跨出节点导致 B_eff 下降；小 T 时固定延迟 $\tau_{\text{lat}}$ 主导；路由不均或容量 padding 造成慢 rank；跨节点 fan-out 与拓扑拥塞；all-to-all 内核效率随规模下降；副本同步或共享专家本地计算增加计算项不足等。

**题 4（应用与设计）**：671B 总参、37B 激活的模型要在 80 GB GPU 上推理，batch 较小时，你会如何做放置与并行选择？列出至少三点并说明代价。

答案要点：首先按总参数而非激活参数算容量，BF16 约 1.34 TB、FP8 约 671 GB，单卡放不下；用 EP 把路由专家分散到多卡、用 PP 按层切分非专家部分，必要时对权重做低精度量化。小 batch 解码时 all-to-all 延迟与负载不均突出，可避免过大的 EP 组、把热点与共享专家放在靠近 token 来源的副本上、按负载与拓扑做专家放置，或采用 attention 与 expert 解耦的分离式服务（如 MegaScale-Infer 预印本思路）。代价分别是：副本增加显存与同步成本，低精度带来精度风险，减小 EP 会增加每卡专家数与显存压力，分离式架构增加调度与系统复杂度；同时应按 37B 激活参数估算计算与访存带宽需求，而不是按 671B 计算每 token FLOPs。

## 参考资料

- [GShard: Scaling Giant Models with Conditional Computation and Automatic Sharding](source:gshard) — 会议论文（ICLR 2021，arXiv 2020）；自动分片与专家并行。
- [DeepSeek-V3 Technical Report](source:deepseek-v3-2024) — 技术报告（预印本，arXiv:2412.19437，2024）；671B 总参、37B 激活、256 路由加 1 共享专家、2048 卡并行与 DualPipe。
- [MegaScale-Infer: Serving Mixture-of-Experts at Scale with Disaggregated Expert Parallelism](source:megascale-infer) — 预印本（arXiv:2504.02263，2025）；推理侧 attention 与 expert 解耦的专家并行。
- [Scaling Laws for Upcycling Mixture-of-Experts Language Models](source:upcycling-2025) — 预印本（arXiv:2502.03009，2025）；稠密检查点上循环为 MoE 的缩放行为。
- [DeepSeekMoE: Towards Ultimate Expert Specialization in Mixture-of-Experts Language Models](source:deepseek-moe-2024) — 会议论文（ACL 2024，arXiv:2401.06066）；细粒度专家与共享专家，仅作背景，切分细节见专家单元。

## 覆盖边界

本单元覆盖知识数据中 `core.arch.moe.parallel` 的四个要点：专家分布在不同设备、每层经 all-to-all dispatch 与 combine 搬运 token；容量因子、路由分组与本地副本对负载和通信的影响；DeepSeek-V3 的 256 路由加 1 共享专家与 DualPipe 重叠；MoE 显存由总参数决定、计算由激活参数决定，推理需要专门放置。正文给出 all-to-all 数据量、每卡 token 数、通信计算比、显存与激活参数、流水与专家并行组合的推导，以及可复算手算示例、并行维度对比表、误区与前沿。

不覆盖的内容：门控函数、top-k 选择与噪声路由算法见 [路由与门控](unit:core.arch.moe.routing)；辅助负载均衡损失、容量因子与无辅助损失动态偏置路由见 [负载均衡与容量因子](unit:core.arch.moe.balance)；细粒度专家切分与共享专家设计见 [专家切分与共享专家](unit:core.arch.moe.experts)；MoE 缩放律与上循环拟合见 [MoE 缩放律](unit:core.arch.moe.scaling)；通用集合通信原语、ZeRO 与流水调度细节见 [并行训练系统](topic:sys.train.parallel)。本单元只讨论专家放置、token 搬运、通信与计算配平及由此产生的系统失效条件，不重复算法推导。

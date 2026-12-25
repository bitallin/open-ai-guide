---
uid: core.pretrain.scaling.corrections
kind: unit
title: MoE 缩放、其他维度与后续修正争议
description: 在 N、D、C 三元组之外，理解 MoE 稀疏缩放、词表与精度新维度、突现指标争议与缩放外推边界，并学会设计可复核实验。
order: 5
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

前序单元的稠密幂律为
$$
L(N,D)=L_\infty+\frac{A}{N^\alpha}+\frac{B}{D^\beta},\qquad C\approx 6ND .
$$
Kaplan 据此偏向扩大 $N$，Chinchilla 修正为约 $D/N=20$。但三类现象说明 $N,D,C$ 三元组不够：

- **稀疏化**：Mixtral 8x7B 约 47B 总参数、每 token 约 13B 激活；DeepSeek-V3 约 671B 总参数、37B 激活。FLOPs 由 $N_{\mathrm{act}}$ 决定，显存由 $N_{\mathrm{total}}$ 决定，直接套稠密律会误判成本与数据量。
- **新维度**：词表 $V$、数值精度 $b$、迁移与后训练改变损失曲面，最优配比不再是常数。
- **可预测性争议**：突现能力是能力相变还是指标不连续的假象？少量公开模型拟合的观测缩放律能否外推？重复与合成数据如何破坏外推？

学习目标：① 区分总参数、激活参数与专家参数，写出含专家数、激活比与粒度的 MoE 缩放律结构；② 推导固定算力下稀疏与容量的权衡并完成手算；③ 说明词表、精度、迁移如何移动最优 $N,D$；④ 解释突现指标假象与观测缩放律的假设风险；⑤ 识别外推误区与实验控制变量。

## 先修与直觉

先修：稠密幂律见 [Kaplan 幂律与早期缩放规范](unit:core.pretrain.scaling.kaplan)，三种验证见 [Chinchilla 与计算最优配比](unit:core.pretrain.scaling.chinchilla)，延长训练与推理成本见 [超越固定预算](unit:core.pretrain.scaling.horizon)，重复数据见 [数据受限缩放与重复训练](unit:core.pretrain.scaling.data-constrained)；架构与数据见 [MoE 与稀疏专家](topic:core.arch.moe)、[预训练数据混合](topic:core.pretrain.mixture)。

直觉：稠密模型像全员到齐的会议室，$N$ 同时决定房间大小与每次开会开销；MoE 像图书馆，$N_{\mathrm{total}}$ 决定馆舍面积，每处理一个 token 只请 $k$ 位专家，$N_{\mathrm{act}}$ 决定单次开销。边界：总参数仍占显存，激活参数也不能单独决定损失，且专家会因分到的 token 太少而欠训练。

## 定义、符号与假设

| 符号 | 英文 | 含义与口径 |
| --- | --- | --- |
| $N_{\mathrm{total}}$ | total parameters | 注意力、嵌入、路由与全部专家之和，决定显存 |
| $N_{\mathrm{act}}$ | activated parameters | 每 token 激活参数，决定训练 FLOPs 主体 |
| $r$ | activation ratio | $r=N_{\mathrm{act}}/N_{\mathrm{total}}$，稠密模型 $r=1$ |
| $E,k,G$ | experts, top-k, granularity | 专家数、激活专家数、粒度（如单专家 $P_e$ 或 FFN 宽度比） |
| $V,b$ | vocabulary size, bits | 词表大小与数值位宽，影响嵌入参数与量化误差 |
| $D,D_{\mathrm{eff}}$ | tokens, effective data | token 数及计重复折扣、迁移等效、污染后的口径 |

假设：处于幂律区间、架构族固定、数据分布平稳、训练充分。文中区分定义（如 $r$）、推导结论（玩具最优化一阶条件）与经验规律（论文拟合指数）；后者只在实验范围内成立。

## 推导与机制

### 稠密指数为何失效

MoE 的算力应写成
$$
C\approx 6N_{\mathrm{act}}D+C_{\mathrm{router}}+C_{\mathrm{comm}},\qquad
N_{\mathrm{act}}=P_0+\frac{k}{E}N_{\mathrm{exp}},\qquad
N_{\mathrm{total}}=P_0+N_{\mathrm{exp}}+P_{\mathrm{router}},
$$
其中 $P_0$ 含注意力、嵌入与共享专家，$C_{\mathrm{router}}=O(Ed)$。统一缩放律与细粒度专家缩放律均要求同时保留总参数项与激活参数项，并刻画 $E$、激活比与粒度。可采用结构分解（系数需拟合，不是普适定理）：
$$
L(N_{\mathrm{total}},N_{\mathrm{act}},E,G,D)=L_\infty+\frac{A}{N_{\mathrm{act}}^\alpha}+\frac{B}{N_{\mathrm{total}}^\beta}+\frac{K}{D^\gamma}+\Phi(E,G)+\text{交叉项}.
$$
稠密时 $N_{\mathrm{total}}=N_{\mathrm{act}}$，前两项合并为 Chinchilla 的一项。忽略总参数或专家数会在跨配置比较时产生系统偏差。Krajewski 等（2024，预印本）用受控实验拟合总参数、激活参数、专家数与粒度，给出最优专家数与粒度分配；具体函数形式与指数应回查原文。

### 固定算力下的最优激活比

固定 $C$ 与 $N_{\mathrm{total}}$，令 $N_{\mathrm{act}}=rN_{\mathrm{total}}$，则 $D=C/(6rN_{\mathrm{total}})$。忽略路由项与 $\Phi$，有
$$
L(r)=L_\infty+A(rN_{\mathrm{total}})^{-\alpha}+BN_{\mathrm{total}}^{-\beta}
+K\left(\frac{C}{6rN_{\mathrm{total}}}\right)^{-\gamma}.
$$
令导数为零：
$$
-\alpha A N_{\mathrm{total}}^{-\alpha}r^{-\alpha-1}
+\gamma K\left(\frac{C}{6N_{\mathrm{total}}}\right)^{-\gamma}r^{\gamma-1}=0,
$$
整理得
$$
r^{*}=\left(\frac{\alpha A}{\gamma K}\right)^{\frac{1}{\alpha+\gamma}}
N_{\mathrm{total}}^{-\frac{\alpha}{\alpha+\gamma}}
\left(\frac{C}{6N_{\mathrm{total}}}\right)^{\frac{\gamma}{\alpha+\gamma}}
=\text{const}\cdot\frac{C^{\frac{\gamma}{\alpha+\gamma}}}{N_{\mathrm{total}}}.
$$
且驻点处 $L''r^2=\alpha(\alpha+\gamma)a r^{-\alpha}>0$（$a=AN_{\mathrm{total}}^{-\alpha}$），故为极小。含义：总参数大而算力有限时最优 $r$ 更小（更稀疏）；算力增加使数据项权重上升，$r^{*}$ 增大。若 $r^{*}\ge1$ 或低于结构可实现的最小激活比，则取边界；路由惩罚 $\Phi$ 会把最优点推向更稠密并与粒度折中。粒度越细，专家特化与组合多样性越好，但每专家 token 更少、路由通信更重，故经验上呈 U 形最优粒度而非越细越好。

## 算法、机制与复杂度

```text
input : x in R^d, W_r in R^{E x d}, experts {f_i}, shared f_s, top-k, D, C_budget
output: y, N_total, N_act, r, D_max
1  g <- softmax(W_r x)                         # O(E*d)
2  S <- TopK(g, k)                             # O(E)
3  y <- f_s(x) + sum_{i in S} (g_i / sum_{j in S} g_j) * f_i(x)
4  N_act   <- P_0 + k * P_e
5  N_total <- P_0 + E * P_e + P_router
6  r <- N_act / N_total
7  C_step <- 6 * N_act + O(E*d)
8  D_max <- floor(C_budget / C_step)
9  if max_i load_i > tau * mean(load): adjust bias / drop / reroute
```

单 token 前向 $O(Ed+kP_e)$（另有注意力 $O(d^2)$ 等），训练显存 $\Theta(N_{\mathrm{total}})$，跨卡通信随 $k$ 与专家并行增长。失效条件：路由坍缩、负载失衡、容量因子丢 token、all-to-all 瓶颈；此时理想 FLOPs 计数会低估墙钟成本。观测缩放律流程则为：收集 $M$ 个公开模型在各基准上的得分矩阵，标准化后做 PCA 得少量潜变量 $z$，再拟合
$$
\text{score}_{m,j}\approx\sigma(a_j z_m+b_j),\qquad z_m\approx f(\log C_m,\text{配方 covariates}),
$$
用留出模型检验外推；其代价是依赖公开模型的代表性与基准可比性。

## 手算示例

**例 1（激活比与算力换算）** 取 $N_{\mathrm{total}}=8.0B$，$P_0=2.4B$，$E=8$，$P_e=0.7B$，$k=2$。则
$$
N_{\mathrm{act}}=2.4+2\times0.7=3.8B,\quad r=3.8/8=0.475,\quad N_{\mathrm{total}}=2.4+8\times0.7=8.0B.
$$
取 $C=10^{21}$：MoE 可训 $D=10^{21}/(6\times3.8\times10^9)=4.39\times10^{10}$ token（43.9B）；同算力稠密 8B 仅 $20.8$B token，MoE 多 2.1 倍。用玩具损失
$$
L=1.6+2.0N_{\mathrm{act}}^{-0.3}+1.5N_{\mathrm{total}}^{-0.1}+4.0D^{-0.25}
$$
（$N$ 以 B 计，$D$ 以 B 计）：MoE 各项 $2.0\times3.8^{-0.3}=1.340$、$1.5\times8^{-0.1}=1.218$、$4.0\times43.9^{-0.25}=1.554$，合计 $5.712$；稠密为 $2.0\times8^{-0.3}=1.072$、$1.218$、$4.0\times20.8^{-0.25}=1.873$，合计 $5.763$。本例 MoE 低 $0.051$，但换指数或计入通信惩罚后排序会翻转，故必须在同算力、同显存下比较。

**例 2（指标放大）** 四个算力档位下单步正确率 $p=0.55,0.65,0.75,0.85$ 平滑上升，而任务要求连续 8 步全对，精确匹配 $M=p^8$。手算得 $0.0084,0.0319,0.1001,0.2725$：能力仅提升 30 个百分点，指标却从不足 1% 跃升到 27%，看起来像突然开窍；改报逐 token 对数损失或 Brier 分数后曲线平滑。

## 变体、比较与权衡

| 维度 | 稠密 | 粗粒度 MoE | 细粒度 MoE |
| --- | --- | --- | --- |
| 参数口径 | $N_{\mathrm{act}}=N_{\mathrm{total}}$ | 专家少且大，top-$k$ 常 1–2 | 专家多且小，top-$k$ 较大 |
| 每 token 计算 | $6ND$ | 约 $6N_{\mathrm{act}}D$，$r$ 低 | 同为 $N_{\mathrm{act}}$，路由通信更高 |
| 主要收益 | 简单、通信少 | 同算力容量与 token 更多 | 组合多样、专家特化 |
| 主要风险 | 容量与算力绑定 | 粒度粗、利用不均 | 欠训练、路由坍缩、通信瓶颈 |
| 缩放变量 | $N,D$ | $N_{\mathrm{total}},N_{\mathrm{act}},E,D$ | 再加粒度 $G$、负载分布 |

| 新维度 | 机制 | 对最优配比的影响 | 证据状态与陷阱 |
| --- | --- | --- | --- |
| 词表 $V$ | 嵌入/输出约 $2Vd$，改变压缩率与长尾覆盖 | 最优 $V$ 随算力/规模上升；$V$ 改变 $D$ 计数口径 | 2024 预印本 IsoFLOPs 分析（如 Tao 等，arXiv:2407.13623）；跨分词器需按字节对齐 |
| 精度 $b$ | 低精度省带宽但引入量化误差 | 可容纳更大 $N$，低精度训练常需更多 token 补偿 | 精度感知缩放律仍早期（如 Kumar 等，arXiv:2411.04330）；强依赖硬件 |
| 迁移/后训练 | 预训练提供可迁移表示，后训练改变目标分布 | 目标数据少时预训练与迁移数据边际价值上升，可能负迁移 | 迁移缩放律域内有条件成立（Hernandez 等 2021），不可直接外推 |
| 评测指标 | 阈值或乘性组合放大微小进步 | 不改变真实损失，却决定何时“算突现” | 指标可制造也可掩盖突现，应并列报告连续与离散指标 |

## 成立条件、反例、误区与局限

1. **误区：MoE 总参数可当稠密 $N$。** 反例：Mixtral 8x7B 约 47B 总参数、13B 激活；同算力下比 47B 稠密多看数倍 token，显存却按 47B 计。正确做法是同时报告 $N_{\mathrm{total}},N_{\mathrm{act}},E,k,G,D$，并在同算力、显存、延迟下比较。
2. **误区：突现必为损失曲面相变。** 反例：$p^8$ 放大；但也不要走向另一极端，多步推理、工具调用等组合任务可能有真实阈值，需用多指标与细算力网格区分“指标假象”与“任务结构非线性”。
3. **误区：20 token/参数普适。** 它依赖稠密架构、固定日程、特定数据与只计训练算力的目标；推理成本、延长训练、数据受限、MoE、词表、精度都会移动工作点；Llama 3 等过训练以降低服务成本是理性权衡。
4. **误区：只加算力就能外推。** 分布漂移、重复与合成数据、污染、分词器、优化器与日程改变都会让外推失效；观测缩放律要求新模型落在已覆盖的模型族与配方范围内。
5. **局限**：幂律只在有限区间拟合；公开模型存在选择偏差与基准污染；2024 年许多结论来自预印本、缺少独立复现；幂律的因果来源仍缺解释。

## 前沿与开放问题

- **细粒度 MoE 缩放**：[Krajewski 等，2024](source:moe-scaling-2024)（预印本，arXiv:2402.07871）联合拟合总参数、激活参数、专家数与粒度，报告相对稠密的优势与最优粒度分配；局限是实验规模与架构范围有限，指数不可直接外推。
- **观测缩放律**：[Ruan 等，2024](source:observational-scaling-2024)（预印本，arXiv:2405.10938）以大量公开模型与基准做潜变量分析，主张用极少训练预测新模型及突现能力；风险是基准污染、模型族偏差以及后训练范式超出覆盖。
- **相邻修正**：[Hagele 等，2024](source:beyond-horizon-2024) 讨论延长训练，[Sardana 等，2024](source:inference-optimal-2024) 纳入推理成本，[Muennighoff 等，2023](source:data-constrained-2023)（NeurIPS 2023）刻画重复数据；指标争议源自 Schaeffer 等（2023，NeurIPS）“Mirage”论证；词表与精度另有 2024 预印本（Tao 等 arXiv:2407.13623；Kumar 等 arXiv:2411.04330）。以上均非已确立的普适定律。

开放问题：能否将数据质量、分布偏移、合成数据与 MoE 稀疏性纳入同一可外推缩放律？词表、精度、长上下文与推理成本如何联合优化？2025–2026 年的 MoE upcycling 缩放与门控理论线索能否解释专家数、粒度与优化稳定性？如何建立抗污染、可复现的评测标准？为何幂律成立仍缺第一性原理。

## 自测与面试追问

以下为自测题，不是企业真题。

1. 为什么 MoE 缩放律不能只用一个 $N$？要点：FLOPs 由 $N_{\mathrm{act}}$、显存由 $N_{\mathrm{total}}$ 决定，损失还依赖 $E,k,G,D$；同总参数不同 $r$ 的模型算力与可训 token 不同。
2. 设 $N_{\mathrm{total}}=16B$，$P_0=4B$，$E=16$，$P_e=0.75B$，$k=2$，$C=2\times10^{21}$，求 $N_{\mathrm{act}},r,D$。要点：$N_{\mathrm{act}}=4+2\times0.75=5.5B$，$r=5.5/16=0.344$，$D=2\times10^{21}/(6\times5.5\times10^9)=6.06\times10^{10}$。
3. 突现的两种解释及判别？要点：指标非线性放大 vs 真实能力阈值；报告连续指标、逐 token 损失、细算力网格与多任务，检查是否由子技能组合产生。
4. 用 20 个公开模型拟合观测缩放律并外推新架构，隐含哪些假设？要点：样本代表且无污染、少量潜变量足够、配方差异由协变量表示、新架构在支撑集内、分布平稳。
5. 固定推理预算下如何选稠密/MoE、词表与精度？要点：固定延迟、显存、请求量，总成本含训练与推理；对 $N_{\mathrm{total}},N_{\mathrm{act}},E,G,V,b$ 多维拟合并留出验证，计入通信均衡，报告假设与区间。

## 参考资料与覆盖检查

- [Krajewski 等，2024，Scaling Laws for Fine-Grained Mixture of Experts](source:moe-scaling-2024)（预印本，https://arxiv.org/abs/2402.07871）
- [Ruan 等，2024，Observational Scaling Laws and the Predictability of Language Model Performance](source:observational-scaling-2024)（预印本，https://arxiv.org/abs/2405.10938）
- [Hoffmann 等，2022，Training Compute-Optimal Large Language Models](source:chinchilla-2022)（NeurIPS 2022）
- [Kaplan 等，2020，Scaling Laws for Neural Language Models](source:kaplan-2020)（预印本，https://arxiv.org/abs/2001.08361）
- [Muennighoff 等，2023，Scaling Data-Constrained Language Models](source:data-constrained-2023)（NeurIPS 2023）

覆盖检查：本单元覆盖 MoE 需区分总参数、激活参数、专家数与最优粒度；词表、精度、迁移对最优配比的影响；指标选择与突现争议（Mirage）；数据分布、高质量与合成数据对外推可信度的影响；观测缩放律用少量模型预测能力的做法与风险。边界：稠密幂律与拟合协议见 kaplan、chinchilla 单元；延长训练与推理成本见 horizon 单元；重复数据见 data-constrained 单元。延伸阅读见 [MoE 与稀疏专家](topic:core.arch.moe)、[预训练数据混合](topic:core.pretrain.mixture)、[评测与资源缩放](topic:ev.res.scaling)。

## 版本

- 复核日期：2026-12-24。
- 说明：2024 年 MoE 与观测缩放结论来自预印本，未当作同行评议定论；指数与系数以原文为准，出现同行评议复现或新架构证据时更新。

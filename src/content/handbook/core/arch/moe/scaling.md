---
uid: core.arch.moe.scaling
kind: unit
title: MoE 缩放律与争议
description: 从参数化幂律与计算预算出发，推导 MoE 最优激活/总参比、专家粒度与 upcycling 成本，并澄清跨规模比较的口径与争议。
order: 5
reviewed: "2026-12-24"
status: published
---

## 问题动机与学完应能

稠密缩放律只面对一个参数总量，而 MoE 把“总容量”和“每 token 执行量”拆开了：Mixtral 8x7B 约 47B 总参数却只激活约 13B；DeepSeek-V3 报 671B 总参数、37B 激活。把总参数直接代进稠密律会犯方向性错误——训练算力随激活参数与 token 数增长，显存、通信与容量却随总参数增长。核心问题是：给定计算预算，扩充总容量、增加激活计算与增加数据如何取舍；是否存在最优激活/总参比与专家数；细粒度切分何时收益耗尽；把稠密检查点上循环（upcycling）成 MoE 能省多少、代价是什么。

学完应能：1）写出含激活参数、总参数、token、容量比与粒度的参数化损失，并区分定义、经验拟合与教学假设；2）从预算约束推导最优激活参数、数据配比及容量比、专家数与粒度的边际条件；3）复算“加总参、加激活、加数据”三种同成本方案；4）说明 upcycling 的初始化、额外预算与相对从零训练的判据及失效条件；5）阅读 2024 年后预印本与技术报告时辨明总参、激活、token、硬件与并行口径。

## 先修与直觉

先修是稠密 [Scaling Laws](topic:core.pretrain.scaling)（本单元只取 r=1、G=1 的退化情形，不重讲 Kaplan/Chinchilla 推导），相邻边界见 [稀疏路由与门控](unit:core.arch.moe.routing)、[专家专化、细粒度与共享专家](unit:core.arch.moe.experts)、[专家并行与系统工程](unit:core.arch.moe.parallel) 与 [Transformer 块与归一化](topic:core.arch.block)。

直觉像图书馆：激活参数是回答一次提问实际翻开的书页，决定阅读时间；总参数是馆藏，决定书架（显存）与找书、调度开销；token 是练习次数；路由器是管理员。加馆藏几乎不增加单次阅读时间，但边际收益递减、馆舍与调度变贵。细粒度专家像把大书拆成章节，组合更灵活，但管理员要挑更多本、每章被翻阅更少，难形成稳定专长。Upcycling 像把通才馆员复制成多位并新设调度台：不必从零培养，但复制品起初同质，需额外培训与打破对称。类比推不出幂律指数，也忽略路由塌缩、token 丢弃、负载不均、通信与 softmax 门控的统计性质。

## 符号、定义与假设

先约定口径：N_tot 为总参数（含嵌入、注意力、共享专家、全部路由专家与路由器）；N_act 为每 token 前向实际执行参数（未激活专家不计，是否含嵌入/共享专家各报告不一）；D 为训练 token 数（区分唯一与重复）；E 为路由专家总数，k 为每 token 激活的 top-k 数，G 为粒度；r=E/k 为专家级容量比；φ 为每 token 有效计算相对 6N_act 的放大因子。

设粗专家有 n0 个参数、细专家 n0/G 个参数，基础部分（嵌入、注意力、共享专家）记 N0，每 token 激活 k0 个“粗等价”专家，即 k=k0G，总路由专家 E=rk=rk0G。则

$$
N_{\mathrm{tot}} = N_0 + E\frac{n_0}{G}, \quad
N_{\mathrm{act}} = N_0 + k_0 n_0, \quad
E = r k = r k_0 G .
$$

参数级总/激活比与激活/总参比为

$$
r_{\mathrm{param}} \equiv \frac{N_{\mathrm{tot}}}{N_{\mathrm{act}}}
= 1+(r-1)\frac{k_0 n_0}{N_0+k_0 n_0}=1+(r-1)f_{\mathrm{routed}},
\quad \rho=\frac{1}{r_{\mathrm{param}}},
$$

f_routed 为激活参数中路由专家占比；只看专家总数不看 k 与共享部分，判断不了稀疏度。

训练计算主项为

$$
C \approx 6 N_{\mathrm{act}} D\,\phi(r,G), \quad
\phi(r,G)=1+c_r(r-1)+c_G(G-1),
$$

6 来自前向加反向约为前向三倍；c_r、c_G≥0 把路由、all-to-all、负载不均与小矩阵效率损失折成有效计算放大。该式省略注意力二次项与词表投影；推理单 token 浮点运算近似随 N_act，但权重读取与显存随 N_tot。

损失采用如下教学参数化：

$$
L(N_{\mathrm{act}},D,r,G)
= L_\infty + \frac{A}{N_{\mathrm{act}}^{\alpha}}\left(1+\kappa r^{-\gamma}+\nu G^{-\delta}\right)+\frac{B}{D^{\beta}},
\quad \alpha,\beta,\gamma,\delta>0 .
$$

L_∞ 为不可约损失，A、B、κ、ν 为拟合常数；r、G 越大参数项系数越小，体现容量与细粒度收益且边际递减，D 项惩罚数据不足。必须强调这是受稠密幂律与细粒度研究启发的局部现象学模型，不是普适定理或某篇论文的精确公式，不保证跨数量级外推；它假设容量与粒度收益可加分离，忽略路由质量、数据质量、token 丢弃与训练不稳定性。

## 推导：边际条件与最优容量

基准 r=1、G=1 时容量项把 A 放大为 A(1+κ+ν)，退化回稠密形式。以下默认 0<α,β<1。

### 固定容量比与粒度时的最优激活参数和数据

代入 D=C/[6φ(r,G)N_act]，记 A'=A(1+κr^{-γ}+νG^{-δ})：

$$
L(N_{\mathrm{act}})=L_\infty+\frac{A'}{N_{\mathrm{act}}^{\alpha}}+B\left(\frac{6\phi N_{\mathrm{act}}}{C}\right)^{\beta}.
$$

对 N_act 求导并同乘 N_act，得参数项与数据项弹性相等：

$$
-\frac{\alpha A'}{N_{\mathrm{act}}^{\alpha+1}}+\beta B\left(\frac{6\phi}{C}\right)^{\beta}N_{\mathrm{act}}^{\beta-1}=0
\;\Longrightarrow\;
\alpha\frac{A'}{N_{\mathrm{act}}^{\alpha}}=\beta\frac{B}{D^{\beta}}.
$$

解得

$$
N_{\mathrm{act}}^{*}=\left(\frac{\alpha A'}{\beta B(6\phi)^{\beta}}\right)^{\frac{1}{\alpha+\beta}}C^{\frac{\beta}{\alpha+\beta}},
\quad
D^{*}=\frac{C}{6\phi N_{\mathrm{act}}^{*}}\propto C^{\frac{\alpha}{\alpha+\beta}}.
$$

驻点二阶导 (α+β)αA'/N_act^{α+2}>0，是唯一极小点；α=β 时二者都按 C^{1/2} 增长，回到 Chinchilla 对称配比；φ 越大同算力下有效 token 越少，N_act* 越小。

### 容量比、激活/总参比与专家数的边际条件

固定 N_act、G、C，增加 r 改善参数项但经 φ 压缩 D：

$$
\mathcal{L}_r(r)=\kappa A N_{\mathrm{act}}^{-\alpha}r^{-\gamma}+B'\left[1+c_r(r-1)+c_G(G-1)\right]^{\beta},
\quad B'=B\left(\frac{6N_{\mathrm{act}}}{C}\right)^{\beta}.
$$

令导数为零：

$$
\gamma\kappa A N_{\mathrm{act}}^{-\alpha}r^{-\gamma-1}=\beta c_r\,B\left(\frac{6N_{\mathrm{act}}}{C}\right)^{\beta}\phi^{\beta-1}.
$$

左边是 +1 单位 r 的损失下降，右边是计算开销挤掉 token 的损失上升。若 c_r=0，左边恒正，r 增至显存或稳定性上限——“无限扩容”只是忽略了内存/通信代价；c_r>0 时通常有内部极小点，且右边含 C^{-β}，故 r* 随 C 增大。参数级激活/总参比由 r_param=1+(r-1)f_routed 给出；固定 k 时 E*=k·r*，条件与 r 同构；改变 G 时 k=k0G、E*=r*k0G*，专家数非独立自由度。离散 E 还需满足并行整除、负载均衡与容量因子，工程约束常比理论点更决定配置。

### 细粒度 G 与最优粒度

固定 N_act、r、C，G 的边际条件为

$$
\delta\nu A N_{\mathrm{act}}^{-\alpha}G^{-\delta-1}=\beta c_G\,B\left(\frac{6N_{\mathrm{act}}}{C}\right)^{\beta}\phi^{\beta-1}.
$$

左边是切分的专化收益，右边是调度与计算开销。该简化模型在 N_act、D、G 上近似齐次，G* 联合最优后可能对 C 不敏感；实证拟合则报告最优粒度随预算上升，重现该趋势需非齐次机制，如每激活专家的固定调度开销随 N_act 变便宜，或每专家 token 数 D/E 约束专化。本式给出的是边际框架，而非万能闭式解。

## 算法流程与复杂度

给定预算与参数化系数，用网格搜索求近似最优配置；内层 N_act 与 D 用闭式解。

```text
算法：预算约束下的 MoE 容量配置搜索
输入：C_total, alpha, beta, gamma, delta, A, B, kappa,
      nu, L_inf, c_r, c_G, 候选网格 R 与 G_grid
输出：(r*, G*, N_act*, D*, phi*, L*)
best <- (+inf, none)
for r in R:
  for G in G_grid:
    phi   <- 1 + c_r*(r-1) + c_G*(G-1)
    A_eff <- A*(1 + kappa*r^(-gamma) + nu*G^(-delta))
    N_act <- (alpha*A_eff*C_total^beta /
              (beta*B*(6*phi)^beta))^(1/(alpha+beta))
    D     <- C_total / (6*phi*N_act)
    L     <- L_inf + A_eff/N_act^alpha + B/D^beta
    if L < best.L: best <- (L, r, G, N_act, D, phi)
return best
```

每个候选只做 O(1) 次浮点运算；网格大小为 |R|、|G| 时，时间复杂度 O(|R|·|G|)，空间复杂度 O(1)；若用坐标下降细化 T 轮则为 O(T(|R|+|G|))。加入专家并行整除、显存上限 N_tot≤M_mem 与 token 丢弃时，只需在循环内加可行性过滤与惩罚，不改变渐近阶。算法只优化参数化预测损失；真实训练还要验证路由负载、梯度稳定性和吞吐。

## 手算示例：三种加预算方式与 upcycling 成本

以下数字均为教学假设，仅演示复算，不代表真实拟合。取 α=β=0.3，L_∞=1，A=4，B=5，κ=0.5，γ=0.5，固定 G=1；N_act、D 分别以十亿参数与十亿 token 计。基线 N_act=10、D=200、r=1、φ=1，C0=6×10×200=12,000（以 10^18 FLOPs 计）。中间量：10^{0.3}≈1.9953，4/1.9953≈2.0047；200^{0.3}≈4.9013，5/4.9013≈1.0201；容量因子 1.5，故参数项 3.0071，L0≈1+3.0071+1.0201=5.027。

三种方案各追加约 15% 计算（约 1,800）：

- A 加总参：N_act=10、D=200，r 从 1 提到 4；取 c_r=0.05，φ=1+0.05×3=1.15，计算量 13,800。容量因子 1+0.5×4^{-0.5}=1.25，参数项 2.0047×1.25=2.5059，L_A≈4.526，降 0.501。
- B 加激活：D=200、r=1，N_act 从 10 提到 11.5，计算量 6×11.5×200=13,800。11.5^{0.3}≈2.0807，4/2.0807≈1.9225，乘 1.5 得 2.8838，L_B≈4.904，降 0.123。
- C 加数据：N_act=10、r=1，D 从 200 提到 230，计算量 13,800。230^{0.3}≈5.1107，5/5.1107≈0.9783，L_C≈1+3.0071+0.9783=4.985，降 0.042。

| 方案（同为 +15% 计算） | 变化 | 计算量相对 C0 | 预测损失 | 损失下降 |
| --- | --- | --- | --- | --- |
| 基线 B0 | N_act=10，D=200，r=1 | 1.00 | 5.027 | — |
| A 加总容量 | r: 1→4，φ=1.15 | 1.15 | 4.526 | 0.501 |
| B 加激活计算 | N_act: 10→11.5 | 1.15 | 4.904 | 0.123 |
| C 加数据 | D: 200→230 | 1.15 | 4.985 | 0.042 |

本区间内加容量收益最大，但这是参数区间的结果：r^{-0.5} 收益递减而 c_r 线性增长，数据项主导时加数据会反超；例如 r=9 时容量因子约 1.167、参数项约 2.339、损失约 4.359，相对 r=4 只再降 0.167 却要把 φ 提到 1.40。

Upcycling：已有上述稠密检查点（N_act=10，D=200，C_pre=12,000），上循环为 r=4、φ=1.15 的 MoE 并额外训练 D_up=30 个十亿 token：

$$
C_{\mathrm{up}}=6\times10\times30\times1.15=2{,}070,
\quad C_{\mathrm{tot}}=C_{\mathrm{pre}}+C_{\mathrm{up}}=14{,}070.
$$

从零训练同配置 MoE 看 230B token 需 6×10×230×1.15=15,870，表面省 1,800（约 11.3%）。但口径不同：从零 MoE 的 230B token 都经路由专家，上循环 MoE 只额外见 30B，其余 200B 是稠密阶段见的。设一个稠密 token 对最终 MoE 等效于 K 个 MoE token（0≤K≤1），同总计算下上循环优于从零训练的简化判据为

$$
K D_{\mathrm{dense}}+D_{\mathrm{up}}>D_{\mathrm{scratch}}
\iff
K>\frac{N_{\mathrm{dense}}}{N_{\mathrm{act}}\phi}.
$$

代入 10、10、1.15 需 K>0.87，门槛很高；若 N_dense=2 则门槛约 0.17，更易回本；N_dense 接近或超过 N_act 时省下的相对算力有限，质量更依赖额外 token 与路由重训。该判据只比较数据项，未计稠密先验对优化/表征的好处与路由冷启动损失。

## 对比与权衡

| 维度 | 稠密模型 | 细粒度 MoE | Upcycling 得到的 MoE |
| --- | --- | --- | --- |
| 参数与算力 | N_act=N_tot，训练约 6ND | N_act 远小于 N_tot，训练约 6N_act D φ | 同 MoE，另计稠密预训练算力 |
| 显存与通信 | 显存随 N 增长，无 all-to-all | 显存随 N_tot，通信随 k 与并行策略 | 同 MoE，需保留稠密检查点与路由状态 |
| 数据需求 | 每个参数都接收梯度 | 每激活专家 token 减少，受每专家数据量约束 | 稠密 token 只训练稠密权重，MoE 阶段需额外 token 分化 |
| 主要风险 | 扩容必须同步扩算力 | 路由塌缩、负载不均、粒度收益饱和 | 专家初始同质、路由需重训、质量可能落后 |
| 适用直觉 | 算力与数据充足、追求稳定 | 大容量、高并发、可承受显存通信开销 | 已有高投入稠密检查点且额外预算可控 |

核心提醒：三者只有在明确“相同什么”后才能比较；相同激活 FLOPs、相同显存、相同训练 token、相同吞吐或相同推理延迟，会给出不同的最优点。

## 误区、反例与失效条件

1. **把总参数直接代入稠密缩放律。** 稠密律的 N 对应每 token 实际执行并接收梯度的参数；MoE 训练算力由 N_act 主导，N_tot 只通过容量、显存与通信起作用。把 671B 代入稠密律会严重高估算力并错配数据。必须同时写 N_act、N_tot（或 r、G），并注明嵌入与共享专家是否计入。

2. **认为按激活参数计费就等于推理更便宜。** 单 token 浮点运算近似随 N_act，但推理要读取或驻留全部专家权重，显存与带宽随 N_tot；小 batch 解码常带宽受限，路由与 all-to-all 增加延迟。相同激活 FLOPs 不等于相同延迟/吞吐，比较须注明硬件、batch、精度、并行切分与容量因子造成的 token 丢弃；同样 6N_act D 的理论 FLOPs，在辅助损失、FP8 与通信重叠不同时实际墙钟和稳定性也差异很大，DeepSeek-V3 的报告是特定集群与系统栈下的工程结果。

3. **把 upcycling 当作免费扩容或必然优于从零训练。** 复制稠密权重后各专家初始相同，必须靠足够的路由差异化与继续训练预算打破对称；预算太少或学习率/重加热不当，专家会停在近似同质。判据 K>N_dense/(N_act φ) 表明稠密检查点相对最终激活规模越大，同总计算下越难占优；已有研究也把稠密预训练与上循环算力分开建模，不能混成一个总 token 数套从零缩放律。

4. **认为专家数或粒度越多越好。** 固定激活参数与数据时，增加 E 提高 r，但受边际递减、显存、通信、容量因子与每专家 token 不足限制；过细 G 让每个小专家 token 太少、路由更难稳定。softmax 门控的统计学习理论显示，门控与专家参数的交互会造成可辨识性变差，专家重叠时参数估计收敛率可慢于标准一阶速率，并随专家数增加更明显；这解释了大 MoE 为何对初始化、学习率、辅助均衡或偏置敏感，但相关分析多在高斯混合或回归等简化设定下成立，不能直接预测真实 LLM 的最优专家数。

## 2024 年后的前沿、证据与争议

较早的 Unified Scaling Laws for Routed Language Models（Clark 等，ICML 2022）已联系路由损失、专家数、总参数与 token，指出固定预算下增加专家收益递减并预言最优配置；但其结构与数据不同于今日细粒度 MoE，不能替代新拟合。

- **细粒度 MoE 缩放律。** [Scaling Laws for Fine-Grained Mixture of Experts](source:moe-scaling-2024)（Krajewski 等，2024，arXiv 预印本）把损失写成激活参数、总参数/专家数与粒度 G 的函数，拟合显示固定计算下存在最优粒度与专家配置，细粒度切分可提高效率且最优配置随预算变化。预印本拟合受数据、分词器、路由与规模范围限制；“存在最优”比具体数值更稳健。
- **Upcycling 缩放行为。** [Scaling Laws for Upcycling Mixture-of-Experts Language Models](source:upcycling-2025)（Liew 等，2025，arXiv 预印本）区分稠密预训练消耗与上循环额外预算，研究不同预算分配的损失缩放；结果支持已有稠密检查点时以较少额外算力获得 MoE 收益，但依赖检查点规模、专家数、路由初始化与继续 token，不能解读为所有预算下都优于从零 MoE。
- **工业规模报告。** [DeepSeek-V3 Technical Report](source:deepseek-v3-2024)（DeepSeek-AI，2024，arXiv 技术报告）报告 671B 总参、37B 激活、256 路由专家加 1 共享、top-8 加共享、无辅助损失动态偏置、FP8 与多 token 预测，证明大规模稀疏 MoE 可稳定训练部署；但数据、系统与结构同时变化，不是受控缩放实验。旁证有 [Mixtral of Experts](source:mixtral-2024)（Mistral AI，2024，技术报告；8 专家 top-2、约 47B/13B）与 [DeepSeekMoE](source:deepseek-moe-2024)（Dai 等，ACL 2024，会议论文；细粒度与共享专家）。
- **Softmax 门控收敛理论。** 简化混合模型下的统计学习理论显示，门控与专家参数的乘积使似然面出现平坦方向，专家接近或门控饱和时参数估计收敛率可慢于标准速率并依赖专家数；近年工作还比较不同门控的统计效率。它警示路由并非免费可微，但依赖高斯/回归、固定混合数与渐近假设，不能直接推出 LLM 最优专家数；“何种门控在规模上最优”仍是开放问题。

**争议与开放问题。** 损失应按“激活参数+容量比”还是“总参数/专家数作独立幂律维度”参数化？不同拟合在各自区间成立，外推的最优专家数不同。upcycling 与从零 MoE 在相同最终算力下谁更优，现有预算区间与基线不一，缺少统一数据与评测。推理成本由显存、带宽与延迟决定，训练 FLOPs 口径的最优未必是部署最优。长上下文下注意力与 KV 缓存占比上升，MoE 稀疏收益被稀释，需与注意力稀疏、MLA 等路线联合评估。

## 自测与面试追问

以下为自测题，不是企业真题；先独立推导再对照要点。

1. **概念：为何不能把 MoE 总参数直接代入稠密缩放律？** 要点：稠密律的 N 是每 token 执行并接收梯度的参数；MoE 训练算力约 6N_act D，N_tot 只体现容量、显存与通信；还须报告激活/总参比、专家数、粒度、token 与硬件。
2. **推导：从 L 与 C=6N_act D φ 推导固定 r、G 时的 N_act* 与 D*。** 要点：代入 D 后对 N_act 求导得 α·参数项=β·数据项；N_act* ∝ C^{β/(α+β)}，D* ∝ C^{α/(α+β)}；二阶导为正，α=β 时二者同阶增长。
3. **计算：用示例参数，在 N_act=10、D=200 时把 r 从 1 提到 4（暂不计 c_r），损失降多少？再令 c_r=0.05，计算量与损失各为多少？** 要点：r=1 容量因子 1.5、r=4 为 1.25；参数项从 3.0071 降到 2.5059，损失从 5.027 降到 4.526，降约 0.501；φ=1.15，计算量 13,800（+15%）。
4. **设计：已有 N_dense=10B、训练 200B token 的稠密检查点，上循环为 N_act=10B、r=4、φ=1.15 的 MoE 并再训 30B token，是否比从零训练同配置 MoE（230B token）更省？何时质量更优？** 要点：上循环总计算 12,000+2,070=14,070，从零为 15,870，省约 11.3%；但数据等效判据需 K>10/(10×1.15)≈0.87，门槛高。检查点更小、路由重训与继续预算更充分时更可能回本，仍需实测路由负载与验证损失。
5. **判断：MoE 有 671B 总参、37B 激活，所以推理成本是 671B 稠密模型的 37/671≈5.5%，对吗？** 要点：不完整。激活参数只近似决定单 token 浮点运算；显存、带宽、batch、路由通信与并行策略同样决定成本，小 batch 常带宽主导，须报延迟、吞吐、显存、硬件与精度口径。

## 参考资料与覆盖边界

- [Scaling Laws for Fine-Grained Mixture of Experts](source:moe-scaling-2024) — Krajewski 等，2024，arXiv 预印本；细粒度 MoE 缩放律与最优粒度。
- [Scaling Laws for Upcycling Mixture-of-Experts Language Models](source:upcycling-2025) — Liew 等，2025，arXiv 预印本；上循环为 MoE 的缩放行为。
- [DeepSeek-V3 Technical Report](source:deepseek-v3-2024) — DeepSeek-AI，2024，arXiv 技术报告；671B 总参/37B 激活的工业实现。
- [Mixtral of Experts](source:mixtral-2024) — Jiang 等，2024，arXiv 技术报告；8 专家 top-2 的开放稀疏 MoE。
- [DeepSeekMoE](source:deepseek-moe-2024) — Dai 等，ACL 2024，会议论文；细粒度切分与共享专家。

覆盖边界：本单元覆盖用激活参数、总参数与专家数共同刻画路由模型；细粒度 MoE 的最优粒度与过度切分的通信/路由代价；upcycling 的初始化、额外预算、省算力与质量限制；以及同算力比较必须明确总参、激活、token、硬件与性能口径。不重讲稠密缩放律推导（见 [Scaling Laws](topic:core.pretrain.scaling)）、路由与容量因子（见 [稀疏路由与门控](unit:core.arch.moe.routing) 与 [负载均衡、容量因子与路由稳定性](unit:core.arch.moe.balance)）、细粒度结构（见 [专家专化、细粒度与共享专家](unit:core.arch.moe.experts)）及专家并行实现（见 [专家并行与系统工程](unit:core.arch.moe.parallel)）。

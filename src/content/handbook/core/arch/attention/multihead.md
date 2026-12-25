---
uid: core.arch.attention.multihead
kind: unit
title: 多头注意力与头维度
description: 拆解多头注意力的独立投影、拼接与输出混合，推导头数与头维对参数量、计算量及并行通信的影响，并说明注意力可视化为何不能直接当作因果贡献证据。
order: 2
reviewed: "2026-12-24"
status: published
---

## 问题动机与学完应能

单头注意力对每个查询只产生一组 softmax 权重和一个加权平均（见[Q/K/V 与缩放点积注意力](unit:core.arch.attention.qkv)）。当 token 需同时处理邻近搭配、句法支配和远距离指代时，这些关系要在同一分布里争夺概率质量。多头注意力把 d_model 维表示投影到 h 个 d_k 维子空间，每头独立打分、归一化与加权，再拼接并经 W_O 混合回残差流。

由此有两个问题：增加头数是免费增容还是把预算切成更多小块？注意力热力图的高权重是否等于因果贡献？本单元分开处理容量核算与证据边界，避免把结构可分解误读成独立可解释模块。

学完应能：

- 写出定义，说明各头独立投影与拼接后 W_O 混合的作用。
- 推导 d_k=d_v=d_model/h 时的投影参数量与前向 MACs，区分固定 d_model 与固定 d_k 两种增头。
- 复算 n=2、d_model=4、h=2 的算例，解释不同分布与 W_O 重组。
- 解释头数、头维与并行、KV 缓存、内核效率的权衡，说明权重不等于因果贡献。

## 先修与直觉：多个子空间、一次输出混合

先修是[Q/K/V 与缩放点积注意力](unit:core.arch.attention.qkv)的投影、缩放点积、行 softmax 与掩码；[自注意力、交叉注意力与掩码](unit:core.arch.attention.cross)负责 Q/K/V 来源与掩码，[MHA→MQA→GQA→MLA 的 KV 压缩路线](unit:core.arch.attention.variants)负责跨头共享键值。本单元只处理头如何组织、头维如何选择与结果如何合并。

直觉：单头像单通道加权平均器，每个查询只给一种混合比例；多头像 h 个并行的低维加权平均器，最后由共享线性混合台 W_O 重组为 d_model 维。两 token 序列中，不同头可把质量放在不同位置，W_O 再把它们的坐标送进同一输出坐标，后续层读到叠加信息。

边界：该直觉只说明多头允许多种关系共存，不保证头与语言功能一一对应；头共享输入、输出经 W_O 相加，移除一个头后其他头与后续层可能补偿；热力图只是中间量。

## 严格定义、符号与假设

考虑单个样本的同一序列自注意力。序列长度 n，模型维度 d_model，头数 h，单头维度 d_k、d_v，输入 X ∈ R^{n×d_model}；第 i 头投影 W_Q^(i)、W_K^(i) ∈ R^{d_model×d_k}，W_V^(i) ∈ R^{d_model×d_v}；输出投影 W_O ∈ R^{h d_v×d_model}，行块 W_O^(i) ∈ R^{d_v×d_model}；掩码 M 对所有头共享。

第 i 头的输出与多头输出定义为

$$
\mathrm{head}_i=\mathrm{softmax}\!\left(\frac{XW_Q^{(i)}(XW_K^{(i)})^\top}{\sqrt{d_k}}+M\right)XW_V^{(i)},
$$

$$
\mathrm{MHA}(X)=\mathrm{Concat}(\mathrm{head}_1,\ldots,\mathrm{head}_h)\,W_O,
$$

其中 softmax 按行进行，得到注意力权重矩阵 A_i。假设：h 整除 d_model，默认 d_k=d_v=d_model/h；省略偏置与 dropout；缩放因子与 softmax 基础沿用先修单元，不再推导；推导在理想实数下进行。

“各头独立投影”指每头有独立参数块，而非看到不同输入：所有头共享 X，可用一次宽矩阵乘 XW_Q 再按列切块得到 Q^(i)。独立只指参数与归一化分开，不表示统计独立，也不表示拼接后不需要 W_O。以上是定义与假设；参数恒等式由假设推出，而“头数有最优值”“头承担不同功能”是依赖模型、数据和训练设置的经验观察。

## 机制推导：块投影、输出混合与单头不可等价

### 块投影：一次 GEMM 承载 h 个头

把各头投影矩阵按列拼接：

$$
W_Q=\begin{bmatrix}W_Q^{(1)} & \cdots & W_Q^{(h)}\end{bmatrix}\in\mathbb{R}^{d_{\mathrm{model}}\times hd_k},
$$

W_K、W_V 同样按列拼接。令 Q=XW_Q、K=XW_K、V=XW_V，则 Q^(i)、K^(i)、V^(i) 分别是 Q、K、V 的第 i 个连续列块。工程上可写成一个宽线性层再 reshape 为 (n,h,d_k)，与逐头调用 h 次小矩阵乘等价；合并的只是计算，各头参数块仍不同。

### 输出混合：W_O 不是可有可无的拼接后处理

把 W_O 按行分块为 h 个 d_v×d_model 的块，则

$$
W_O=\begin{bmatrix}W_O^{(1)}\\ \vdots \\ W_O^{(h)}\end{bmatrix},\qquad \mathrm{MHA}(X)=\sum_{i=1}^{h}A_iV^{(i)}W_O^{(i)}.
$$

写成分量形式，第 t 个位置输出的第 r 个坐标为

$$
[\mathrm{MHA}(X)]_{t,r}=\sum_{i=1}^{h}\sum_{s=1}^{n}\alpha^{(i)}_{t,s}\left\langle V^{(i)}_{s,:},\,(W_O^{(i)})_{:,r}\right\rangle.
$$

这说明每个输出坐标都能接收所有头；W_O 的跨块条目使不同头写入同一残差坐标，可相加、相减或抵消。单头贡献秩不超过 d_v，总秩不超过 min(h d_v,d_model)=d_model，故增头不自动提高输出秩。W_O 若为分块对角，每个输出坐标只依赖一个头；标准多头依赖其稠密混合。

### 为什么不能等价为单头的分块实现

单头使用完整 d_model 维时，每个查询只有 n 个得分和一次行 softmax；多头第 i 头在 d_k 维子空间中算得分 s^(i)_{t,u}，再在头内单独归一化：

$$
\alpha^{\mathrm{single}}_{t,s}=\frac{\exp\left(\langle q_t,k_s\rangle/\sqrt{d_{\mathrm{model}}}\right)}{\sum_{u=1}^{n}\exp\left(\langle q_t,k_u\rangle/\sqrt{d_{\mathrm{model}}}\right)},\qquad \alpha^{(i)}_{t,s}=\frac{\exp(s^{(i)}_{t,s})}{\sum_{u=1}^{n}\exp(s^{(i)}_{t,u})}.
$$

单头分母覆盖 n 个键，多头有 h 个独立分母；单头先在全部 d_model 个坐标上求内积再归一化，多头先在每个 d_k 子空间内求内积并分别归一化。把得分矩阵堆成块对角并不能得到单头：逐块 softmax 与全行 softmax 的分母不同。因此除 h=1 或完全退化情形，多头不能写成单头注意力；参数预算相同不代表函数等价。

### 参数量

在 d_k=d_v=d_model/h、不含偏置下，h 个头的 Q、K、V 投影参数为 h d_model(2d_k+d_v)，W_O 参数为 (h d_v)d_model，因此

$$
P_{\mathrm{proj}}=h d_{\mathrm{model}}(2d_k+d_v)+h d_vd_{\mathrm{model}}=2h d_{\mathrm{model}}(d_k+d_v)=4d_{\mathrm{model}}^2.
$$

代入 d_k=d_v=d_model/h 后可见：固定 d_model 且保持 h d_k=d_model 时，参数总量与 h 无关。固定 d_k 增大 h 令 d_model=h d_k，参数按 4h²d_k² 增长，属于模型加宽；解耦 h d_k≠d_model 时参数由 2h d_model(d_k+d_v) 决定。

### 计算量：QK/AV 总量不变，softmax 与注意力图随头数增长

按一次乘加=2 FLOPs 数 MAC。Q、K、V 投影合计 3n d_model²；得分与加权各 n²d_model；输出投影 n d_model²。故全注意力下

$$
C_{\mathrm{MAC}}=4n d_{\mathrm{model}}^2+2n^2d_{\mathrm{model}},
$$

FLOPs 约为两倍，另有 O(h n²) 次 softmax 元素操作。因果掩码只覆盖约 n(n+1)/2 个位置，注意力部分常数约减半，渐近项不变。

注意力图元素有 h n² 个（单头 n²）。固定 d_model 时增 h 不改变 QK/AV 的 MAC 总数，却让 softmax 次数增至 h、物化图元素增长 h 倍。例如 n=8192、d_model=4096、h=32 时 h n²≈2.15×10⁹，显式物化为 FP16 约 4 GiB/层/样本，h=64 约 8 GiB；分块内核可避免完整物化（见[高效注意力与长上下文](topic:core.arch.efficient)），但 softmax 与访存开销仍在。

## 多头注意力流程、伪代码与复杂度

输入 X (n×d_model)、掩码 M (n×n)、h 与 d_k=d_v=d_model/h；输出 Y (n×d_model)。

```text
输入 X (n × d_model), M (n × n), h, d_k = d_v = d_model / h
输出 Y (n × d_model)
1  W_Q, W_K, W_V ← 拼接 h 个 d_model × d_k 投影块   // d_model × d_model
2  Q ← X W_Q;  K ← X W_K;  V ← X W_V               // n × d_model
3  for i = 1 .. h do
4      Q_i, K_i, V_i ← 第 i 个 d_k 列块             // n × d_k
5      S_i ← Q_i K_i^T / sqrt(d_k) + M              // n × n
6      A_i ← row_softmax(S_i)                       // 每行在 n 个键上归一化
7      O_i ← A_i V_i                                // n × d_v
8  C ← concat(O_1, ..., O_h);  return C W_O         // n × d_model
```

时间 O(n d_model²+n²d_model+h n²)，空间在同时保留所有注意力图时为 O(n d_model+h n²)，逐头或分块可降低。数值注意：行 softmax 减去每行最大值以防指数溢出；某查询行所有键都被掩码时分母为 0，需显式处理，否则出现 NaN；必须保证 h 整除 d_model，且 reshape 列块顺序与拼接顺序一致，否则不同头的 Q 与 K 错配。

## 手算算例：两头两维的完整复算

取 n=2、d_model=4、h=2、d_k=d_v=2，不加偏置、dropout 与掩码。输入为 X=[[1,0,1,0],[0,1,0,1]]。令第 1 头选择前两维，第 2 头选择后两维并交换键的后两维，即 W_Q^(1)=W_K^(1)=W_V^(1)=[I₂;0₂]，W_Q^(2)=W_V^(2)=[0₂;I₂]，W_K^(2)=[0₂;J]，其中 J=[[0,1],[1,0]]，0₂ 为 2×2 零阵。于是 Q^(1)=K^(1)=V^(1)=I₂，Q^(2)=V^(2)=I₂，K^(2)=J。

第 1 头得分 S₁=I₂/√2，对角元 0.70711；第 2 头 S₂=J/√2，非对角元 0.70711。由于 e^{0.70711}≈2.0281，行 softmax 中较大项为 2.0281/(1+2.0281)=0.66976，较小项为 0.33024，故

$$
A_1=\begin{bmatrix}0.66976&0.33024\\0.33024&0.66976\end{bmatrix},\qquad A_2=\begin{bmatrix}0.33024&0.66976\\0.66976&0.33024\end{bmatrix}.
$$

因 V 为单位阵，O₁=A₁、O₂=A₂，拼接得 C=[A₁ A₂]。取 W_O=[[1,0,0,0],[0,1,0,0],[0,0,1,0],[1,0,0,1]]，计算 Y=CW_O 得

$$
Y=\begin{bmatrix}1.33952&0.33024&0.33024&0.66976\\0.66048&0.66976&0.66976&0.33024\end{bmatrix}.
$$

复算 Y₁,₁=O¹₁,₁+O²₁,₂=0.66976+0.66976=1.33952，说明该坐标同时接收头 1 第 1 维和头 2 第 2 维，正是 W_O 的跨头混合；头 1 更关注自身，头 2 更关注另一位置。参数核对：每头 Q、K、V 共 3×4×2=24 个，两头 48 个，W_O 16 个，合计 64=4d_model²；图元素 2×2²=8，单头为 4。

## 变体与对比：头数、头维、并行与通信权衡

固定 d_model=512、d_k=d_v=d_model/h，忽略偏置，比较不同头数：

| 头数 h | 每头维度 d_k=d_v | 独立 softmax 次数 | 注意力图元素数 | 投影参数量 |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 512 | 1 | n² | 1,048,576 |
| 8 | 64 | 8 | 8n² | 1,048,576 |
| 32 | 16 | 32 | 32n² | 1,048,576 |

表 1：固定 d_model=512 时参数量 4×512²=1,048,576 不随 h 变化，变化的是单头维度、softmax 次数与图规模。

| 结构 | 维度条件 | 投影参数量（无偏置） | 每 token 分布数 | 输出混合 |
| --- | --- | --- | ---: | --- |
| 单头 | h=1, d_k=d_v=d_model | 4 d_model² | 1 | 单一 W_O |
| 标准多头 | h>1, h d_k=h d_v=d_model | 4 d_model² | h | 拼接后乘 d_model×d_model 的 W_O |
| 解耦宽头 | h d_k 或 h d_v 不等于 d_model | 2h d_model(d_k+d_v) | h | 拼接后乘 h d_v×d_model 的 W_O |

表 2：单头、标准多头与解耦宽头的对比。

两种增头必须分开：固定 d_model 增大 h 并令 d_k=d_model/h 减小时，投影参数与 QK/AV 的 MAC 总数不变，改变的是独立归一化数、低维相似度子空间和 h n² 的图规模；固定 d_k 增大 h 则 d_model=h d_k 增长，参数按 4h²d_k² 增长，是模型加宽。解耦宽头 h d_k≠d_model 用更多投影参数换取 Q/K 总宽度，W_O 再把 h d_v 压回 d_model。

张量并行中，Q/K/V 投影可按头列并行，每设备持 h/p 个头（p 整除 h）；输出投影按输入维行并行，再用 all-reduce 求部分和。固定 d_model 与 n 时，all-reduce 的激活元素数为 n d_model，与 h 无直接关系；但 p 增大使每卡计算按 1/p 缩小，通信延迟不同比下降，通信/计算比上升。增大 h 允许更大的 p，却令单头 d_k 更小、GEMM 更碎，内核效率可能下降；阈值取决于 GPU、精度、内核与序列长度。标准 MHA 每 token 每层 KV 缓存为 2d_model（K、V 各 d_model），固定 d_model 时与 h 无关；减少 KV 头压缩缓存属于 MQA/GQA/MLA，见[变体单元](unit:core.arch.attention.variants)。

原论文在固定 d_model=512 下对 1–32 头消融，报告多头优于单头但非越多越好，且依赖任务与设置。选择 h 与 d_k 应在目标硬件和任务上小规模消融，同时报告质量、吞吐、显存与通信。

## 误区、反例与失效边界

**误区 1：头越多，容量越大。** 固定 d_model 且 h d_k=d_model 时，参数量与 QK/AV 的 MAC 总数不变；增 h 只是重新划分预算，令每头 d_k、d_v 变小、单头输出秩上限降为 d_v，图元素数从 n² 增至 h n²。增 h 同时带来“更多独立归一化”与“每头更低维”两种相反效应，净效果须实测。

**误区 2：多头就是单头输出切成 h 块。** 单头只有一组 n 个权重和一次完整维度相似度；多头有 h 组权重、每组在 d_k 子空间单独 softmax。块对角堆叠仍要逐块归一化后再拼接，强行合并到同一行则要么扩展键槽、要么共享分母；除 h=1 等退化情形，两者不等价。

**误区 3：每个头对应一种可解释语言功能。** 头可能多义、冗余或随上下文变角色，移除一个头后其他头与后续层常能补偿。综述指出，从头可视化到电路级解释需干预与验证，现有电路解释多针对特定模型与任务（[Ferrando et al., 2024](source:mech-primer-2024)）。热力图“像句法”不构成功能证据。

**误区 4：注意力权重高，贡献就大。** 权重 α 只是 softmax 混合比例；贡献还取决于值向量幅度与方向、它与 W_O 对应列的内积，以及位置间、头间正负抵消。反例：两位置权重 0.9 与 0.1，前者值向量 (0,0)、后者 (0,10)，加权和为 (0,1)，权重 0.1 的位置贡献全部非零坐标；若 W_O 对应列为零，该贡献还会消失。权重不是因果边；评估因果贡献需消融或替换 token/头激活、反事实替换权重、激活修补，观察输出或损失变化。

失效条件：h 不整除 d_model 或 reshape 列块顺序错位会报维度错误或错配 Q/K，且未必立刻表现为 loss 异常；某查询行所有键被掩码时分母为 0，产生 NaN；低精度下未减最大值的指数、极大 logits 或极小概率会溢出/下溢；所有头学到相同或高度相关投影时头数冗余不报错但浪费容量；d_k 过小使相似度子空间过低且不利于硬件，d_k 过大则退回少数头、每头负担重。这些边界需用小例子、形状断言、验证集质量与效率指标共同检查。

## 前沿进展与开放问题

**机制可解释性。** 2024 年综述 [Ferrando et al. (2024)](source:mech-primer-2024)（证据类型：arXiv 预印本综述，非单一受控实验）整理探针、注意力分析、激活修补与电路分析：部分头有可复现行为模式（如归纳、复制），但头级/神经元级局部解释往往不唯一，电路级解释的忠实性与跨模型泛化仍是开放问题。拆头分析是有用工具，但头—功能映射不能只凭权重图建立。

**特征叠加与多义性。** Anthropic 工程博客 [Scaling Monosemanticity (2024)](source:monosemanticity-2024)（证据类型：机构工程博客，一手报告，未经同行评议，方法学存在争议）报告：用稀疏字典学习/稀疏自编码器从大规模模型残差流提取出大量可解释特征，单个特征可响应多语言、多模态或抽象概念；这支持“头或神经元未必单义”的谨慎态度。特征标签依赖人工判读，其完备性与因果充分性需独立验证。

**硬件感知的注意力实现。** 2024 年预印本 [FlashAttention-3 (2024)](source:flashattention-3)（证据类型：arXiv 预印本）面向 Hopper GPU 用异步执行与 FP8 低精度提升注意力内核利用率。它不改变数学定义，而说明 d_k、分块、精度与显存流量共同决定吞吐；结论依赖硬件、序列长度与精度设置，不能写成普适规律，低精度还带来舍入与溢出风险。

开放问题：给定 d_model 与显存/算力预算，是否存在可验证的 h 与 d_k 最优分配准则（现有做法靠消融、经验缩放与内核基准）；如何用因果指标定义“有效头数”并区分头冗余、协作与自修复；如何让注意力权重、稀疏特征与因果贡献建立可证伪联系；低精度、长上下文与并行切分下的架构—硬件联合设计。

## 自测与面试追问

以下 4 题为自测与面试讨论用，不是企业真题；答案要点供检查理解。

1. **概念题：** 为什么不能把多头注意力看成“单头输出切成 h 段”？
   答案要点：单头每个查询只有 n 个得分和一次行 softmax，相似度在完整 d_model 上求和；多头有 h 组独立投影与 h 次行 softmax，每组在 d_k 子空间归一化，拼接后还有 W_O 混合。h=1 时相同；一般 h>1 时归一化与相似度几何都不同，参数预算相同不代表函数等价。

2. **计算题：** 设 d_model=768、h=12、d_k=d_v=d_model/h、无偏置、n=256。求 d_k、投影参数量、前向 MACs，并说明注意力图元素数相对单头的变化。
   答案要点：d_k=d_v=64；参数量 4×768²=2,359,296；MACs=4n d_model²+2n²d_model=603,979,776+100,663,296=704,643,072（约 7.05×10⁸ MACs，1.41×10⁹ FLOPs，忽略 softmax）；图元素数从 n²=65,536 变为 h n²=786,432（12 倍），MACs 与头数无关。

3. **推导题：** 写出 W_O 的分块展开，并说明 W_O 为分块对角时多头失去什么。
   答案要点：W_O=[W_O^(1);…;W_O^(h)]，MHA(X)=Σ_i A_iV^(i)W_O^(i)；第 (t,r) 坐标为 Σ_iΣ_s α^(i)_{t,s}⟨V^(i)_{s,:},(W_O^(i))_{:,r}⟩。分块对角时每个输出坐标只接收固定一个头，头间不能在同一坐标相加/抵消，跨头混合与组合表达受限。

4. **解释题：** 两位置注意力权重为 0.9 和 0.1，能否断定权重 0.9 的位置贡献更大？给出反例与验证方法。
   答案要点：不能。权重只是混合比例；反例 v₁=(0,0)、v₂=(0,10)，0.9v₁+0.1v₂=(0,1)，权重 0.1 的位置贡献全部非零坐标，经 W_O 还可能放大、旋转或抵消。验证需干预：消融或替换 token/头输出、反事实替换权重、激活修补，观察输出或损失变化；仅热力图或注意力 rollout 不够。

## 参考资料与覆盖边界

参考资料（证据类型按来源元数据标注）：

- [Attention Is All You Need (Vaswani et al., 2017)](source:vaswani-2017)：同行评议会议论文（NeurIPS 2017）；多头定义、缩放点积、复杂度与头数/头维消融。
- [A Primer on the Inner Workings of Transformer-based Language Models (Ferrando et al., 2024)](source:mech-primer-2024)：2024 年 arXiv 综述（预印本）；注意力头分析、探针、激活修补与电路解释及其忠实性边界。
- [Scaling Monosemanticity (Templeton et al., 2024)](source:monosemanticity-2024)：Anthropic 工程博客（一手，非同行评议，存在方法学争议）；稀疏字典学习特征与多义性。
- [FlashAttention-3 (Shah et al., 2024)](source:flashattention-3)：2024 年 arXiv 预印本；Hopper 异步与低精度注意力内核，头维与硬件/精度共同影响效率。

覆盖边界：本单元覆盖 core.arch.attention.multihead 的四个要点——d_model=h·d_k 与各头共享输入、独立投影；拼接后 W_O 混合使不同关系模式在残差流重组；头数与 d_k 的容量、计算、并行通信权衡；权重可可视化与做探针，但高权重不等于因果贡献。Q/K/V 缩放与 softmax 饱和归[QKV 单元](unit:core.arch.attention.qkv)，掩码与交叉注意力归[掩码单元](unit:core.arch.attention.cross)，MQA/GQA/MLA 与 KV 压缩归[变体单元](unit:core.arch.attention.variants)，高效内核 IO 见[高效注意力与长上下文](topic:core.arch.efficient)。

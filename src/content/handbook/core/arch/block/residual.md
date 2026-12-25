---
uid: core.arch.block.residual
kind: unit
title: 残差流与块结构
description: 从子层更新方程推导残差连接的梯度恒等路径与跨层残差展开，据此估算 Transformer 块的参数量与计算量，并解释残差流为何成为探针与 logit lens 等可解释性方法的对象。
order: 1
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

若直接把 $L$ 个块写成 $x_{l+1}=F_l(x_l)$，每层既要完成当前变换，又要保留旧信息，反向传播还要连乘 $L$ 个雅可比矩阵，深层易梯度消失或爆炸。Transformer 让每个子层只计算增量，主状态沿加法通路传递，即残差连接与残差流。理解块结构要回答：$x+F(\mathrm{LN}(x))$ 与 $\mathrm{LN}(x+F(x))$ 结构上差在哪；残差为何缓解梯度消失、依赖什么条件；FFN 为何占参数与计算主要部分；层数、宽度、头数与 FFN 倍率如何决定成本；残差流为何成为 logit lens 与探针的基础。

学完本单元，应能：

- 写出 Pre-LN 与 Post-LN 更新，判断哪种保留精确加法恒等路径；
- 推导 $\partial\mathcal{L}/\partial x=\partial\mathcal{L}/\partial y\,(I+\partial F/\partial x)$ 与 $x_L=x_0+\sum_l F_l(x_l)$；
- 按 $d$、$L$、$h$、$r$、$T$ 粗算参数量与 FLOPs，说明省略项；
- 解释 logit lens、线性探针与 SAE 的读出及近似性；
- 指出残差失效条件。

## 先修与直觉

先修是矩阵求导、链式法则与[注意力机制](topic:core.arch.attention)的多头形状；QKV 形状见 [QKV 投影](unit:core.arch.attention.qkv)。本单元把注意力与 FFN 都看成 $d\to d$ 的子层 $F$。

直观上，宽度 $d$ 的残差流是一块共享白板：初始写入 token 嵌入与位置信息；每个子层经 LN 读取当前内容，算出同宽增量加回。注意力搬运 token 间信息，FFN 逐 token 加工通道信息。故 $x_l$ 是初值与各子层增量之和，反向有恒等路径把梯度原样送回。

边界：LayerNorm 使读入非线性，Post-LN 还在加法后立即归一化，纯累加等式不成立；存在恒等路径也不等于梯度必然不消失，子层雅可比可能抵消或放大它。

## 定义、符号与假设

| 符号 | 含义 | 形状或约定 |
| --- | --- | --- |
| $d$ | 宽度 $d_{\text{model}}$ | 正整数 |
| $L$ | 块数（每块 2 个子层） | 正整数 |
| $T$ | 序列长度 | token 数 |
| $h$ | 头数，$d_k=d/h$ | $h$ 整除 $d$ |
| $r$ | FFN 倍率 $d_{ff}=rd$，原始 $r=4$ | 正实数 |
| $x_l$ | 第 $l$ 块输入的残差流 | $T\times d$ |
| $F,\mathrm{LN}$ | 子层与逐 token 归一化 | $d\to d$ |
| $J_F$ | 子层雅可比 $\partial F/\partial x$ | $d\times d$ |

**定义 1（子层残差更新）**。对 $x\in\mathbb{R}^d$ 与子层 $F$，Pre-LN 为
$$
y=x+F(\mathrm{LN}(x)),
$$
Post-LN 为 $y=\mathrm{LN}(x+F(x))$。块级 Pre-LN 写成
$$
x'_l=x_l+\mathrm{Attn}_l(\mathrm{LN}_{l,1}(x_l)),\qquad
x_{l+1}=x'_l+\mathrm{FFN}_l(\mathrm{LN}_{l,2}(x'_l)).
$$
块级 Post-LN 即对注意力和 FFN 两次套用后一公式。其中 $\mathrm{LN}(z)=\gamma\odot(z-\mu)/\sqrt{\sigma^2+\epsilon}+\beta$，$\mu,\sigma^2$ 为单个 token 在 $d$ 个特征上的均值与方差；变体见[归一化类型](unit:core.arch.block.norm-type)。

**定义 2（残差流）**。Pre-LN 中 $x_l$ 是未归一化累加状态，子层经 $\mathrm{LN}(x_l)$ 读取并写回 $F(\mathrm{LN}(x_l))$，故为初值与所有前序增量之和。Post-LN 每次加法后归一化，累加被打断，“流”只是归一化后的隐藏状态，不是严格加法累积量。

**假设与约定**：A1 形状匹配，两个操作数均为 $T\times d$，子层输出须投影回 $d$；A2 残差路径不混合 token；A3 展开分析在推理/评估时忽略 Dropout，训练时增量随机；A4 计数采用 MHA 与两层稠密 FFN，省略偏置、LN、嵌入与输出头时记上标 $(0)$，$1$ 次乘加按 $2$ FLOPs；A5 logit lens 与线性探针是诊断读出，不是模型计算步骤。

残差展开与 $I$ 是代数恒等式；$r=4$ 与 Pre-LN 的流行是经验约定；残差流特征的因果可解释性是研究假设。

## 残差连接的梯度推导与残差展开

设 $y=x+F(x)$，标量损失为 $\mathcal{L}$，$y_i=x_i+F_i(x)$，则 $\partial y_i/\partial x_j=\delta_{ij}+\partial F_i/\partial x_j$。由链式法则，
$$
\begin{aligned}
\frac{\partial\mathcal{L}}{\partial x_j}
&=\sum_{i=1}^{d}\frac{\partial\mathcal{L}}{\partial y_i}\frac{\partial y_i}{\partial x_j}
=\frac{\partial\mathcal{L}}{\partial y_j}
+\sum_{i=1}^{d}\frac{\partial\mathcal{L}}{\partial y_i}\frac{\partial F_i}{\partial x_j},\\
\Longrightarrow\quad
\frac{\partial\mathcal{L}}{\partial x}
&=\frac{\partial\mathcal{L}}{\partial y}\left(I+\frac{\partial F}{\partial x}\right)
=\frac{\partial\mathcal{L}}{\partial y}\,(I+J_F).
\end{aligned}
$$
对 Pre-LN，把 $F$ 换成 $F\circ\mathrm{LN}$，括号内为 $I+(\partial F/\partial\mathrm{LN}(x))(\partial\mathrm{LN}(x)/\partial x)$，仍保留 $I$；对 Post-LN，有 $\frac{\partial\mathcal{L}}{\partial x}=\frac{\partial\mathcal{L}}{\partial y}J_{\mathrm{LN}}(x+F(x))(I+J_F)$，整个括号被 $J_{\mathrm{LN}}$ 左乘，恒等项不再独立保留。深层稳定性影响属于[归一化位置](unit:core.arch.block.norm-placement)，这里只作结构对比。

把单个残差步重复 $L$ 次，$x_{l+1}=x_l+F_l(x_l)$，逐层代入得
$$
x_L=x_0+\sum_{l=0}^{L-1}F_l(x_l),
\qquad\text{Pre-LN 时}\quad
x_L=x_0+\sum_{l=0}^{L-1}F_l\bigl(\mathrm{LN}(x_l)\bigr).
$$
若 $L$ 指块数，求和共 $2L$ 项；每个增量都在写入时的中间状态上求值，故为恒等式而非固定向量线性叠加（训练时 Dropout 使其随机）。Post-LN 代入产生嵌套归一化，无此干净求和。

记 $g_l=\partial\mathcal{L}/\partial x_l$、$J_l=\partial F_l/\partial x_l$，则 $g_l=g_{l+1}(I+J_l)$，于是
$$
g_0=g_L\prod_{l=L-1}^{0}(I+J_l)
=g_L\Bigl[I+\sum_l J_l+\sum_{l_1<l_2}J_{l_2}J_{l_1}+\cdots\Bigr].
$$
零阶 $I$ 表示梯度不经子层原样返回，一阶与高阶分别对应穿过一个子层与跨子层交互；矩阵不可交换，顺序不能重排。无残差时 $g_0=g_LJ_{L-1}\cdots J_0$，无保底 $I$；雅可比谱范数持续小于 $1$ 或大于 $1$ 时乘积趋于消失或爆炸。

残差展开也解释可解释性读出：中间状态作为共享向量，logit lens 用最终归一化与解嵌入读出
$$
\hat{p}_l=\mathrm{softmax}\bigl(W_U\,\mathrm{LN}_{\text{final}}(x_l)\bigr),
$$
线性探针拟合 $\hat{y}=\sigma(w^\top x_l+b)$；但后续子层仍改写 $x_l$，最终归一化统计量也未必适用中间层，故只是近似诊断。

## 块结构、参数量与计算量

一个 Pre-LN 块由注意力和 FFN 两个残差子层组成。注意力用 $h$ 个 $d_k=d/h$ 的头，$W_Q,W_K,W_V$ 为 $d\times d_k$，$W_O$ 为 $d\times d$；FFN 为 $W_2\phi(W_1z)$，$W_1$ 为 $d_{ff}\times d$、$W_2$ 为 $d\times d_{ff}$。参数主项为
$$
M_{\text{attn}}=4d^2+4d,\qquad
M_{\text{ffn}}=2rd^2+(r+1)d,\qquad
M_{\text{block}}^{(0)}=(4+2r)d^2.
$$
其中 $4d$ 为 Q、K、V、O 的偏置和，$(r+1)d=d_{ff}+d$ 为 FFN 偏置和；每个 LN 的 $\gamma,\beta$ 贡献 $2d$，Pre-LN 每块两个共 $4d$。$r=4$ 时 $M_{\text{block}}^{(0)}=12d^2$，FFN 占 $2/3$、注意力占 $1/3$。堆叠 $L$ 块并计入不共享嵌入与输出头（各 $Vd$）：
$$
M_{\text{stack}}^{(0)}=L(4+2r)d^2,\qquad
M_{\text{total}}\approx 2Vd+L(4+2r)d^2+O(Ld).
$$
若共享嵌入与输出头，$2Vd$ 变为 $Vd$；浅而词表大的模型不能只用块公式。MHA 固定 $d$ 改变头数不改变 $4d^2$ 主项，只改变 $d_k=d/h$ 与注意力形状；GQA 将 K/V 头数降为 $h_{kv}$，注意力参数约 $2d^2(1+h_{kv}/h)$（$h_{kv}=1$ 为 MQA），只有这类设计才显著减少 KV 成本。

前向每个 token 在每个块上的主项 FLOPs 为
$$
f_{\text{block}}^{\text{fwd}}
\approx\underbrace{8d^2}_{\text{QKV+O 投影}}
+\underbrace{4rd^2}_{\text{FFN}}
+\underbrace{4Td}_{QK^\top\ \text{与}\ AV}.
$$
四个投影共 $4d^2$ 参数，乘以 $2$ 得 $8d^2$；FFN 有 $2rd^2$ 参数，乘以 $2$ 得 $4rd^2$；$QK^\top$ 与 $AV$ 各为 $2T^2d$ FLOPs，分摊到每 token 为 $2Td$，共 $4Td$。softmax、激活、LN 与加法为低阶项。$r=4$ 时 $f_{\text{block}}^{\text{fwd}}\approx24d^2+4Td$，注意力二次项与线性项之比约 $T/(6d)$。训练时前向加反向约为前向的 $3$ 倍：
$$
C_{\text{train}}\approx 3N_{\text{tok}}L\bigl[(8+4r)d^2+4Td\bigr]
\approx 6M_{\text{stack}}^{(0)}N_{\text{tok}},
$$
第二式忽略 $4Td$，即常见 $6ND$ 口径，它还省略嵌入、输出头与逐元素操作。KV 缓存每 token 每层需 $2d$ 个元素（MHA）或 $2d\,h_{kv}/h$（GQA），随 $LT$ 线性增长。综合来看，宽度以平方进入、层数以线性进入、FFN 倍率只调整 FFN 份额；固定 $d$ 时标准 MHA 改头数不改变参数主项，只有 GQA/MQA 才显著减少 KV 成本。

## 伪代码、机制流程与复杂度

```text
输入: 初始残差流 X0 (T × d), 块数 L, 掩码 M
输出: 经 L 个块后的 X (T × d), 可选最终 LN
1  X ← X0
2  for l = 1 … L:
3      A ← Attn_l(LN_{l,1}(X); M)   # 读出并混合 token, 输出 T × d
4      X ← X + A                   # 残差写回
5      B ← FFN_l(LN_{l,2}(X))      # 逐 token 通道变换, 输出 T × d
6      X ← X + B                   # 残差写回
7  return LN_final(X)              # Pre-LN 常配最终归一化
# Post-LN 把第 3–4 行改为 X ← LN_{l,1}(X + Attn_l(X; M)),
# 第 5–6 行改为 X ← LN_{l,2}(X + FFN_l(X)), 第 7 行通常省略。
```

残差加法本身是 $O(Td)$ 逐元素操作，相对矩阵乘可忽略。每块时间 $O(Td^2+T^2d+Tdd_{ff})$，对固定 $r$ 为 $O(Td^2+T^2d)$，$L$ 层总计 $O\bigl(L(Td^2+T^2d)\bigr)$；训练朴素保存激活需 $O(LTd)$，若保存注意力矩阵再加 $O(LhT^2)$；推理 KV 缓存为 $O(LTd\,h_{kv}/h)$ 个元素。需要高精度累加的残差流若被舍入淹没会丢失小增量；子层输出未投影回 $d$ 或掩码形状错误会使加法直接失败。

## 手算示例：二层四维模型

取 $d=4$、$L=2$ 块（$4$ 个残差子层），初值 $x_0=(1,0,-1,2)$。四个子层在各自输入处算出的增量为
$$
u_1=(0,1,0,-0.5),\quad u_2=(-0.5,0,0.5,0),\quad
u_3=(0.25,-0.25,0,0.25),\quad u_4=(0,0.5,-0.25,0).
$$
逐次相加：
$$
\begin{aligned}
x_1&=x_0+u_1=(1,1,-1,1.5),&
x_2&=x_1+u_2=(0.5,1,-0.5,1.5),\\
x_3&=x_2+u_3=(0.75,0.75,-0.5,1.75),&
x_4&=x_3+u_4=(0.75,1.25,-0.75,1.75).
\end{aligned}
$$
核对残差展开：$\sum_{t=1}^{4}u_t=(-0.25,1.25,0.25,-0.25)$，于是 $x_4=x_0+\sum_t u_t=(0.75,1.25,-0.75,1.75)$，结果一致。注意 $u_t$ 是在对应输入状态求值的读数，换输入会变化。

再取 $r=4$、$T=8$、$h=2$（故 $d_k=2$）。不计偏置、LN、嵌入与输出头时：单块注意力 $4d^2=64$，FFN $8d^2=128$，单块 $192$，两块共 $384$ 个参数，FFN 占 $2/3$。每 token 每块前向为
$$
8d^2+4rd^2+4Td=128+256+128=512,
$$
两块为 $1024$ FLOPs/token，训练按 $3$ 倍约为 $3072$ FLOPs/token。用 $6ND$ 核对：$6\times384=2304$，差 $768=3\times2\times128$，正好是 $6ND$ 忽略的注意力二次项。若计入偏置与 LN，单块再加 $4d+(r+1)d+4d=52$ 个参数，两块加最终 LN 共 $496$。

## 对比：更新形式与块设计选择

表 2 只比较结构，不展开深层训练稳定性（见[归一化位置](unit:core.arch.block.norm-placement)）。

| 更新形式 | 子层公式 | 恒等项完整保留 | 可直接展开为初值加增量 | 结构特点 |
| --- | --- | --- | --- | --- |
| 无残差 | $x_{l+1}=F_l(x_l)$ | 否 | 否 | 梯度为雅可比连乘，无保底恒等路径 |
| Pre-LN | $y=x+F(\mathrm{LN}(x))$ | 是（加法路径恒等，读入经 LN） | 是，$x_L=x_0+\sum_l F_l(\mathrm{LN}(x_l))$ | 主流解码器主干，常配最终 LN |
| Post-LN | $y=\mathrm{LN}(x+F(x))$ | 否，整体被 $J_{\mathrm{LN}}$ 左乘 | 否，逐层嵌套 LN | 原始 Transformer，深层需 warmup、初始化或缩放 |

两者差别不在有无残差，而在归一化位于加法前还是后：Pre-LN 保住恒等结构，残差流可干净展开；Post-LN 的恒等项被 LN 雅可比调制。固定 $r=4$ 时参数与线性 FLOPs 正比于 $Ld^2$：宽度减半、层数增至四倍可维持主项，但串行深度、显存与总注意力项会变化；门控 FFN 的倍率关系见[前馈网络](unit:core.arch.block.ffn)。

## 误区、反例与失效条件

**误区一：有残差就一定不会梯度消失。** 残差只保证雅可比中出现 $I$，不保证 $I+J_F$ 不退化。取标量 $F(x)=-x$，则 $y=0$，$\partial y/\partial x=1-1=0$；若 $F_l(x)=-0.99x$，每步只剩 $0.01$ 倍，$L$ 步后按 $0.01^L$ 衰减。实际模型很少精确学成 $-I$，但初始化过大、子层雅可比近似抵消或 Post-LN 的 $J_{\mathrm{LN}}$ 持续压缩尺度时，残差无法挽救。

**误区二：每个维度对应独立特征，logit lens 的中间读出就是模型真正的内部步骤。** $W_O$、$W_1$、$W_2$ 与 LN 都混合通道，多个特征可叠加；探针或 SAE 找到的方向也可能依赖数据与读出方式。logit lens 直接用最终 LN 与 $W_U$ 读中间层，忽略了后续子层的改写和中间层尺度不匹配；Tuned Lens 等通过逐层学习仿射校准缓解偏差，但读出与最终输出相关不等于它是模型的因果计算步骤。

**误区三：FFN 永远为 $4d$、头数越多参数一定越多、$4d^2$ 与 $8d^2$ 普适。** $r=4$ 是原始 Transformer 的经验设置，不是定理；门控 FFN 需要调整中间维以保持参数量可比，MoE 把 FFN 换成多个专家。标准 MHA 固定 $d$ 时改变头数不改变 $4d^2$；只有 GQA/MQA 这类设计才改变参数与缓存。$4d^2$ 与 $8d^2$ 均是省略偏置、LN 等项的粗算。

**误区四：$L(4+2r)d^2$ 适用于任何模型。** 它只数块堆叠主项。取 $V=128{,}000$、$d=4096$、$L=1$、$r=4$ 且嵌入与输出头不共享，$2Vd\approx1.05$B，而单块仅 $12d^2\approx0.20$B，只引用块公式会严重低估。其他失效条件包括：形状不匹配；Post-LN 破坏纯加法展开；训练期 Dropout 使增量随机；子层雅可比接近 $-I$ 抵消恒等项；低精度累加吞掉小增量。

## 前沿与开放问题

2024 年以后，残差流作为可分析对象的研究增多，但证据类型差异很大：

- [Scaling and evaluating sparse autoencoders](source:sae-scaling-2024)（2024，预印本/技术报告，arXiv:2406.04093）在残差流激活上训练稀疏自编码器，考察重构、稀疏性与规模变化；特征的因果使用与评估协议仍有争议。
- [Scaling Monosemanticity](source:monosemanticity-2024)（2024，工程博客/技术报告，非同行评议）报告从 Claude 3 Sonnet 残差流中提取大量特征并做干预展示；方法学与可复现性有待检验，不能把最佳案例当作普遍规律。
- [A Primer on the Inner Workings of Transformer-based Language Models](source:mech-primer-2024)（2024，综述预印本，arXiv:2405.00208）整理残差流、注意力头与电路分析的地图，本身不提供新的独立实验。
- 读出方法的基础还包括 [Tuned Lens](source:tuned-lens-2023)（2023，预印本）与 [线性探针](source:probes-2016)（2016，预印本），它们不是 2024 年后的新证据。

开放问题：第一，SAE 或探针找到的特征是模型真正使用的单元，还是读出方法在激活空间中构造的相关方向？统一标准与干预验证仍缺失。第二，叠加、旋转与 LN 如何影响残差几何，宽度与深度增大时有效容量如何扩展，Post-LN 或混合架构是否还能沿用加法流假设？第三，残差缩放、初始化、GQA、MoE 与长上下文如何改变残差流统计量，现有读出能否跨模型迁移？代数上的“共享向量”是确定的，将其解释为可线性分解的特征空间仍依赖经验验证。

## 自测与面试追问

以下为自测题，不是企业面试真题。

**问题 1（概念）**：写出 Pre-LN 与 Post-LN 的子层更新，并说明哪一个保留精确加法恒等路径。  
**答案要点**：$y=x+F(\mathrm{LN}(x))$ 与 $y=\mathrm{LN}(x+F(x))$。Pre-LN 的雅可比为 $I+(\partial F/\partial\mathrm{LN}(x))(\partial\mathrm{LN}(x)/\partial x)$，括号中保留 $I$；Post-LN 为 $J_{\mathrm{LN}}(x+F(x))(I+J_F)$，整体被 $J_{\mathrm{LN}}$ 左乘，恒等项不再独立。

**问题 2（计算）**：取 $d=8,r=4,L=3,h=4,T=16$，不计偏置、LN、嵌入与输出头，求块堆叠参数量及每 token 前向、训练主项 FLOPs。  
**答案要点**：单块注意力 $4d^2=256$，FFN $8d^2=512$，单块 $768$，三块共 $2304$ 个参数；$d_k=2$，MHA 参数主项与头数无关。每 token 每块前向 $8d^2+4rd^2+4Td=512+1024+512=2048$，三块 $6144$ FLOPs/token，训练约 $3$ 倍得 $18{,}432$ FLOPs/token。$6ND=6\times2304=13{,}824$，差 $4608=3\times3\times512$，正是被忽略的注意力二次项。

**问题 3（可解释性）**：为什么 logit lens 与线性探针把残差流作为读出对象？它们忽略或假设了什么？  
**答案要点**：Pre-LN 的残差流是各子层增量的累加，可当作共享向量，用最终 LN 加 $W_U$ 读 logits，或拟合线性分类器读属性。logit lens 忽略后续子层对状态的改写与中间层尺度不匹配；探针假设属性线性可分，可能拟合数据偏差；两者都只给出相关或诊断证据，不能仅凭读出断言因果。Tuned Lens 用逐层仿射校准减小尺度偏差，SAE 用稀疏分解缓解叠加，但都仍需干预验证。

**问题 4（反例与设计）**：若每个子层写成 $F_l(x)=-x+0.1G_l(x)$，残差还能保证稳定吗？固定参数预算时应如何权衡宽度与深度？  
**答案要点**：此时 $x_{l+1}=0.1G_l(x_l)$，且 $I+J_{F_l}=0.1J_{G_l}$，恒等项被抵消，梯度约按 $0.1^L$ 衰减；残差只提供候选恒等项，是否保留取决于学到的 $F$。固定 $r=4$ 时参数与线性 FLOPs 都正比于 $Ld^2$，宽度减半、层数增至四倍可保住主项，但串行深度、激活显存以及按每块 $4Td$ 累加的注意力二次项会改变，还需考虑优化稳定性与推理 KV 缓存。

## 参考资料与覆盖边界

参考来源（均取自 `sources.json` 已有条目）：

- [Attention Is All You Need](source:vaswani-2017)：同行评议（NeurIPS 2017），原始 Transformer 的残差子层、多头注意力与 FFN 结构。
- [Layer Normalization](source:ba-2016)：预印本，LayerNorm 定义与序列模型应用；公式细节与变体见归一化类型单元。
- [Deep Residual Learning for Image Recognition](source:he-2016-resnet)：同行评议（CVPR 2016），残差学习在图像识别中的来源。
- [Eliciting Latent Predictions from Transformers with the Tuned Lens](source:tuned-lens-2023)：预印本，对逐层 logit 预测做校准与评估。
- [Scaling Monosemanticity](source:monosemanticity-2024)：2024 工程博客/技术报告（非同行评议），残差流激活上的大规模特征提取与干预展示。

覆盖检查：本单元覆盖四个要点——（1）子层更新 $x+F(\mathrm{LN}(x))$ 与 $\mathrm{LN}(x+F(x))$ 的结构对比及残差缓解深层梯度消失的机制；（2）FFN 先升维至约 $4d$ 再降回并占参数与计算主要部分；（3）层数、宽度、头数与 FFN 倍率对参数量与训练成本的影响；（4）残差流承载跨层累积信息，是 logit lens 与探针分析的基础。推导、伪代码、表格与 $d=4,L=2$ 算例给出可复算口径。

边界说明：Pre-LN/Post-LN 的深层稳定性、warmup 与 DeepNorm 等缩放属于[归一化位置](unit:core.arch.block.norm-placement)；LayerNorm、RMSNorm 与 QK-Norm 的公式和开销属于[归一化类型](unit:core.arch.block.norm-type)；FFN 激活、SwiGLU 门控、倍率调整与 MoE 属于[前馈网络](unit:core.arch.block.ffn)；QKV、多头划分与掩码细节属于[注意力机制](topic:core.arch.attention)。可解释性部分只解释残差流作为读出对象的代数基础与近似性，不展开具体电路或特征发现流程。

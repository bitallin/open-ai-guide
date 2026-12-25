---
uid: core.arch.families.llama-recipe
kind: unit
title: Llama 式解码器配方
description: 从残差流与参数预算出发，拆解 Pre-RMSNorm、SwiGLU、RoPE、无偏置线性层、BPE 与 GQA 如何组合为 Llama 式解码器基线，并用可复算的参数量与 KV 缓存估算比较 Llama、Llama 2 与 Llama 3 的取舍。
order: 2
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

2023 年发布的 Llama 没有为 decoder-only Transformer 发明全新的主干，而是把此前分散的工程改进——Pre-RMSNorm、SwiGLU 前馈层、RoPE 位置编码、无偏置线性层与 BPE 分词——放进同一个简洁的因果解码器，并公开训练到 7B–65B 规模（[LLaMA 报告](source:llama-2023)）。随后 Llama 2 在 70B 模型上引入分组查询注意力（GQA），Llama 3 把词表扩到 128K、训练语料扩到约 15T token，并把 GQA 与多阶段长上下文训练纳入配方（[Llama 2 报告](source:llama2-2023)、[Llama 3 报告](source:llama3-2024)）。由此出现一个值得辨析的现象：大量开源模型在主干上趋同，但能力差异仍然很大。本单元要回答的是：这套“配方”由哪些可核对的架构选择组成？每个选择改变多少参数、缓存与吞吐？哪些差异是配方贡献，哪些必须归因于数据与训练？

学完本单元应能：

1. 画出 Llama 式 decoder block 的数据流，说出每个组件在配方中的职责，并知道完整推导应去哪个单元查阅。
2. 写出参数量的分解公式并解释每一项的来源，判断共享权重、偏置或 GQA 如何改动公式。
3. 独立复算 7B 级模型的参数量、嵌入占比，以及 MHA 与 GQA 的 KV 缓存。
4. 复述 Llama、Llama 2 与 Llama 3 已核验的配方差异：GQA、128K 词表、约 15T token 与长上下文阶段。
5. 区分“配方趋同”与“性能趋同”，并为架构归因实验列出至少要控制的变量。

本单元是模型家族主题的第 2 单元：三类主干比较见[三类主干](unit:core.arch.families.taxonomy)，稠密与 MoE 的分化见[稠密与 MoE 家族](unit:core.arch.families.dense-vs-moe)，设计维度消融见[设计维度与消融证据](unit:core.arch.families.design)。这里只讨论各组件如何组合成配方，以及由此产生的参数量、缓存与吞吐账本。

## 先修与直觉：一张“删繁就简”的配方图

先修包括[残差流与块结构](unit:core.arch.block.residual)、[Pre-LN 与归一化位置](unit:core.arch.block.norm-placement)、[RMSNorm](unit:core.arch.block.norm-type)、[SwiGLU](unit:core.arch.block.ffn)、[RoPE](unit:core.arch.position.rope) 与[注意力变体](unit:core.arch.attention.variants)。

直觉上，decoder-only 模型是一条从 token 到下一 token 分布的流水线：查表得到向量，经过 $L$ 个结构相同的块，每个块在残差流上依次叠加“因果注意力子层”和“逐位置前馈子层”，最后归一化并投影回词表。Llama 配方的取舍是让这条流水线更适合深堆叠与高吞吐：子层前先归一化，残差路径保持直通；门控前馈层提供乘法交互；位置信息用旋转直接写进 Q/K；线性层去掉偏置；文本用 BPE 压成较短的 token 序列。可以把它记成“恒等高速公路 + 两个预归一化子层 + 少量高效算子”。

这个直觉有明确边界。Pre-Norm 改善梯度传播不假，但它不消除深层训练的 loss spike；SwiGLU、无偏置与 RoPE 都是经验选择，其收益依赖规模、数据和优化设置，并不是“数学上唯一正确”的 Transformer。不过，配方越简洁，复现时越容易把差异定位到数据、分词与训练流程，而不是把问题藏在结构复杂度里，这是它成为开源基线的重要工程原因。

## 定义、符号与假设

设输入 token 序列为 $x_1,\dots,x_T$，词表大小为 $V$，嵌入矩阵为 $E\in\mathbb{R}^{V\times d}$。一个 Llama 式块 $\ell$ 在隐藏状态 $h_\ell\in\mathbb{R}^{T\times d}$ 上做两次预归一化子层更新：

$$
\begin{aligned}
u_\ell &= h_\ell + \operatorname{Attn}_\ell\bigl(\operatorname{RMSNorm}_\ell^{a}(h_\ell)\bigr),\\
h_{\ell+1} &= u_\ell + \operatorname{SwiGLU}_\ell\bigl(\operatorname{RMSNorm}_\ell^{f}(u_\ell)\bigr).
\end{aligned}
$$

注意力子层内部对 Q、K 施加 RoPE，并按 GQA 规则把查询头分组共享 K/V 头；SwiGLU 子层逐位置独立计算。最后 $h_{L+1}$ 经最终 RMSNorm 与输出头 $W_{\mathrm{out}}\in\mathbb{R}^{V\times d}$ 得到 logits。SwiGLU 隐藏维按参数预算取

$$
d_{\mathrm{ff}}\approx\frac{8}{3}d,\qquad 3d\,d_{\mathrm{ff}}\approx 2d\cdot 4d=8d^2,
$$

其中右端是“两层、隐藏维 $4d$”的标准 FFN 参数量，左端是三个矩阵的 SwiGLU；取整到 256 的倍数后，$d=4096$ 对应 $d_{\mathrm{ff}}=11008$。GQA 用

$$
n_h=g\,n_{kv},\qquad g=\frac{n_h}{n_{kv}}\in\mathbb{Z}_{+}
$$

表示每个 KV 头被 $g$ 个查询头共享。常用符号与算例取值见下表。

| 符号 | 含义 | 约定与算例 |
| --- | --- | --- |
| `V` | 词表大小 | 算例 32000；Llama 3 为 128K |
| `d` | 残差流宽度 | 算例 4096 |
| `L` | 解码器块数 | 算例 32 |
| `d_ff` | SwiGLU 隐藏维 | 算例 11008 |
| `n_h`、`d_h` | 查询头数与每头维数 | `n_h * d_h = d`；算例 32 与 128 |
| `n_kv` | K/V 头数 | MHA 时 `n_kv = n_h`；GQA 时更小 |
| `g` | 查询头/KV 头之比 | `g = n_h / n_kv` |
| `T`、`B` | 序列长度与批大小 | 缓存估算使用 |
| `b` | 缓存元素字节数 | fp16/bf16 取 2 |

以下账本假设：因果注意力、RoPE 只作用于 Q/K、线性层无偏置、RMSNorm 带可学习缩放、嵌入与输出头不共享权重（Llama 公开实现如此；若共享则嵌入项从 $2Vd$ 改为 $Vd$）、缓存只存 K/V 且不做量化。实际模型若偏离这些约定（例如绑定权重、保留部分 bias、改用滑窗注意力或缓存量化），应按相应项修正公式。

## 配方结构、机制与推导要点

一次前向的数据流是：BPE 分词得到 token id → 嵌入查表 → $L$ 个 Pre-RMSNorm/SwiGLU 块（因果注意力内做 RoPE 与可选 GQA）→ 最终 RMSNorm → 线性输出头得到每个位置的词表 logits。下面只说明每个组件在配方中的职责和账本影响；完整数学推导见对应单元。

### 预归一化：RMSNorm 放在子层之前

每个子层先对残差流做 RMSNorm，再进入注意力或 FFN，子层输出加回残差。RMSNorm 省去均值中心化，只做均方根缩放与逐维可学习缩放 $\gamma$，计算与参数都少于标准 LayerNorm；其公式、梯度与数值性质见 [RMSNorm 与归一化类型](unit:core.arch.block.norm-type)，Pre-LN/Post-LN 的稳定性比较见[归一化位置](unit:core.arch.block.norm-placement)。在配方账本中，每个子层归一化只占 $d$ 个参数，每个块 $2d$，相对注意力和 FFN 可忽略；但块末尾的最终 RMSNorm 不能省，它防止残差尺度在深层累积后直接送入输出头。Pre-Norm 提供恒等梯度通路并不意味着训练必然稳定：初始化、学习率与数据顺序仍会触发 loss spike。

### 门控前馈层：SwiGLU

每个位置独立经过三个无偏置矩阵：gate 与 up 把 $d$ 维升到 $d_{\mathrm{ff}}$，对 gate 做 SiLU 后与 up 逐元素相乘，再由 down 投回 $d$。门控使特征交互带条件性，参数量为 $3d\,d_{\mathrm{ff}}$。这正是隐藏维不能照搬标准 FFN 的 $4d$ 的原因：如果 SwiGLU 也取 $d_{\mathrm{ff}}=4d$，参数量会变成 $12d^2$，比同预算的约 $8d^2$ 多出 50%。SwiGLU 的设计动机、推导与变体见 [SwiGLU 与门控前馈](unit:core.arch.block.ffn)。在账本上，FFN 是单层参数的最大来源：算例中每层约 1.35 亿，占每层参数约三分之二。

### 旋转位置编码：只作用于 Q 与 K

RoPE 按位置对每个头的 Q、K 分量做二维旋转，使注意力内积依赖相对位移，而不需要可学习的位置嵌入表。它不增加参数，且与 KV 缓存兼容：缓存里保存的是已经旋转过的 K，解码新 token 时只需按当前位置旋转新 Q 和 K。RoPE 的构造、频率底数与长度外推讨论见 [RoPE 旋转位置编码](unit:core.arch.position.rope)。在配方层面要记住：RoPE 提供的是相对位置归纳偏置，不是超过训练长度后的外推保证；Llama 3 的长上下文能力来自分阶段训练与数据，而不是“换上 RoPE 就自动得到 128K”。

### 无偏置线性层

注意力投影与 SwiGLU 的线性层都不加 bias，RMSNorm 的 $\gamma$ 保留（它是缩放而非偏置）。以 7B 算例计，若每层保留全部 bias，也只增加 $4\times 4096+(2\times 11008+4096)=42496$ 个参数，约占该层 2.02 亿参数的 0.02%。因此无偏置的主要价值是减少算子分支、统一内核与实现，而不是显著节省参数。它是公开配方中的经验选择，不是理论必需；删去 bias 的效果通常要在具体规模与优化设置下验证，不能反推“有 bias 一定更差”。

### BPE 词表与嵌入/输出头

Llama 1 与 Llama 2 使用约 32K 的 BPE 词表，Llama 3 扩至 128K（[llama-2023](source:llama-2023)、[llama2-2023](source:llama2-2023)、[llama3-2024](source:llama3-2024)）。BPE 把常见子词合并为一个 token，缩短序列长度 $T$，从而减少注意力的 $T^2$ 开销与缓存占用；代价是词嵌入和输出头各有 $V\times d$ 参数。若忽略低阶项并使用 $3d\,d_{\mathrm{ff}}\approx 8d^2$ 与 MHA 的每层 $4d^2$，嵌入与输出头在总参数中的占比近似为

$$
\frac{N_{\mathrm{emb}}}{N}\approx\frac{2Vd}{2Vd+12Ld^2}=\frac{V}{V+6Ld}.
$$

固定 $d=4096$、$L=32$ 时，$V$ 从 32K 增至 128K，该占比从约 3.9% 升至约 14.0%（精确值见手算示例）。词表选择因此是“序列长度 vs 嵌入/softmax 参数与尾部 token 训练”的联合权衡，更多指标见[词表、压缩率与多语言](topic:core.token.vocab)。

### 分组查询注意力：GQA 进入配方

GQA 让多个查询头共享一组 K/V 头，即 $n_{kv}<n_h$，每 $g$ 个查询头读同一个 K/V 头。它不改变注意力定义与位置编码，只改 K/V 投影矩阵的形状与缓存布局：$W_K$、$W_V$ 从 $d\times d$ 缩为 $d\times(n_{kv}d_h)$，KV 缓存按 $n_{kv}/n_h$ 缩小；$W_Q$、$W_O$ 的参数量不变。Llama 2 在 70B 模型（80 层）上使用 GQA 降低 80 层带来的缓存压力，Llama 3 继续采用 GQA（[llama2-2023](source:llama2-2023)、[llama3-2024](source:llama3-2024)）。GQA 的分组方式、与 MQA 的差别及质量证据见[注意力变体](unit:core.arch.attention.variants)，这里只使用其账本性质。

## 伪代码与执行流程

下面的伪代码把配方写成一次训练/预填充前向，忽略 dropout、并行化和算子融合；解码时可复用同一循环并只输入新 token，同时从缓存读取历史 K/V。

```text
input: token ids x[1..T], params E, {(Wq,Wk,Wv,Wo,Wg,Wu,Wd, gamma_a,gamma_f)[l]}, gamma_final, Wout
h = E[x]                                  # (T, d), no absolute positional embedding
for l in 1..L:
    a = RMSNorm(h, gamma_a[l])            # Pre-RMSNorm, derivation -> norm-type
    q = Wq[l] @ a                         # (T, n_h * d_h)
    k = Wk[l] @ a                         # (T, n_kv * d_h)
    v = Wv[l] @ a                         # (T, n_kv * d_h)
    q, k = RoPE(q, k, positions=1..T)     # rotate per head; V is not rotated
    k_rep, v_rep = repeat_kv(k, v, g=n_h // n_kv)   # GQA: share each KV head
    s = (q @ k_rep^T) / sqrt(d_h)         # causal mask: s[i,j]=-inf for j>i
    attn = softmax(s) @ v_rep
    h = h + Wo[l] @ attn                  # residual add, no bias
    f = RMSNorm(h, gamma_f[l])
    h = h + Wd[l] @ (SiLU(Wg[l] @ f) * (Wu[l] @ f))  # SwiGLU residual, no bias
h = RMSNorm(h, gamma_final)
logits = h @ Wout^T                       # (T, V); predict token t+1 from t
```

训练时目标是因果语言模型的下一个 token 交叉熵；预填充一次算完 $T$ 个位置并写入 KV 缓存，解码每步只算一个新位置。注意输出头与嵌入在账本中按不共享处理；若实现绑定权重，伪代码中的 `Wout` 复用 `E`，参数公式中的 $2Vd$ 也要改成 $Vd$。

## 复杂度、参数量与吞吐分析

对无偏置、不共享嵌入与输出头的标准配方，参数量可以拆成

$$
N = 2Vd + L\bigl(2d^2 + 2d\,n_{kv}d_h + 3d\,d_{\mathrm{ff}} + 2d\bigr) + d.
$$

各项依次是：嵌入与输出头 $2Vd$；查询投影与输出投影 $2d^2$；K/V 投影 $2d\,n_{kv}d_h$（MHA 时 $n_{kv}d_h=d$，合计 $4d^2$）；SwiGLU 的 $3d\,d_{\mathrm{ff}}$；每块两个 RMSNorm 的 $2d$；以及最终 RMSNorm 的 $d$。若保留 bias，按各线性层输出维度追加；若共享嵌入，首项减半。

KV 缓存只与序列长度、层数、KV 头数和缓存精度线性相关：

$$
C_{\mathrm{KV}}(B,T) = 2\cdot B\cdot T\cdot L\cdot n_{kv}\cdot d_h\cdot b,
$$

其中因子 2 对应 K 和 V 各存一份。比较 GQA 与 MHA 时，缓存比值为

$$
\frac{C_{\mathrm{KV,GQA}}}{C_{\mathrm{KV,MHA}}}=\frac{n_{kv}}{n_h}=\frac{1}{g}.
$$

每个 token 的前向浮点运算量（乘加计 2 次）可粗分为线性层与注意力两项。解码一个 token、复用长度为 $T$ 的缓存时约

$$
\mathrm{FLOPs}_{\mathrm{decode}}(T)\approx 2N+4LTd,
$$

预填充 $T$ 个 token 时约

$$
\mathrm{FLOPs}_{\mathrm{prefill}}(T)\approx 2NT+4LT^2d,
$$

其中 $4LT^2d$ 是 QK 内积与对 V 加权求和的粗略计数，未计因果掩码减半、softmax 与逐元素运算。解码每步需读取权重与缓存，若权重用 $b_w$ 字节存储，单序列的算术强度为

$$
I\approx\frac{2N}{N b_w + C_{\mathrm{KV}}}.
$$

据此可以读出三点吞吐含义。第一，解码通常是内存带宽受限的：6.74B 参数在 fp16 下权重约 13.5 GB，单 token 只对应约 13.5 GFLOPs，算术强度约 1 FLOP/byte，远低于现代加速器的计算/带宽拐点；因此理想单流吞吐上界近似为有效带宽除以每 token 读取字节数，增大 batch 可摊薄权重读取，但会线性放大 KV 缓存读取。GQA 直接减小 $C_{\mathrm{KV}}$ 项，提升可服务批大小与长上下文吞吐。第二，预填充在短 $T$ 时由 $2NT$ 主导，在长 $T$ 时由 $4LT^2d$ 主导：对算例 $L=32$、$T=131072$、$d=4096$，未计掩码时二次项约 $9.0\times10^{15}$ FLOPs，线性项约 $1.77\times10^{15}$ FLOPs，二次项已是线性项约 5 倍，所以长上下文预填充是注意力密集型。第三，KV 缓存线性增长，长上下文下单序列缓存可超过权重本身：下文算例中 7B 级 GQA 结构在 128K 上下文约 16 GiB，而 fp16 权重约 13.5 GB。以上均为数量级估算，忽略激活、softmax、归一化与内核效率；FlashAttention 一类方法改善的是 IO 与显存占用，不改变 $O(T^2)$ 的算术项。

## 手算示例：参数量与 KV 缓存

取一个 7B 级教学算例：$d=4096$、$L=32$、$d_{\mathrm{ff}}=11008$、$V=32000$、$n_h=32$、$d_h=128$，不做 GQA（MHA），无偏置、不共享嵌入与输出头，缓存用 fp16（$b=2$）。这些数字对应 Llama 1 7B 量级的常见公开配置，但算例只用于演示账本，不代表所有 7B 模型。

逐项计算：

1. 嵌入与输出头：$N_{\mathrm{emb+head}}=2Vd=2\times32000\times4096=262144000$。
2. 每层注意力投影：$W_Q,W_K,W_V,W_O$ 各 $d^2=16777216$，合计 $4d^2=67108864$。
3. 每层 SwiGLU：三个矩阵各 $d\cdot d_{\mathrm{ff}}=4096\times11008=45088768$，合计 $3d\,d_{\mathrm{ff}}=135266304$。
4. 每层 RMSNorm：$2d=8192$；因此每层合计 $202383360$。
5. 32 层合计 $202383360\times32=6476267520$；加嵌入/输出头与最终 norm 后得到
$$
   N = 6476267520+262144000+4096=6738415616\approx 6.74\text{B}.
$$
6. 结构占比：SwiGLU 共 $4328521728$，约 64.2%；注意力投影共 $2147483648$，约 31.9%；嵌入与输出头约 3.9%；RMSNorm 约 0.004%。fp16 权重约 13.5 GB。

再估算 KV 缓存。MHA 下 $n_{kv}=32$：每 token 每层缓存 $2\times32\times128\times2=16384$ B，即 16 KiB；32 层为 512 KiB/token；$T=2048$ 时单序列 $512\text{ KiB}\times2048=1$ GiB，$B=8$ 时为 8 GiB。若改为 GQA 且 $n_{kv}=8$，每 token 每层降为 $2\times8\times128\times2=4096$ B（4 KiB），32 层为 128 KiB/token；于是 $T=2048$ 时 256 MiB，$T=8192$ 时 1 GiB，$T=131072$ 时 16 GiB。

最后核对 Llama 2 70B 的缓存收益。该模型为 80 层，使用 64 个查询头与 8 个 KV 头，每头 128 维（[llama2-2023](source:llama2-2023)）：GQA 下每 token 每层 $2\times8\times128\times2=4$ KiB，80 层为 320 KiB/token，$T=4096$ 时单序列 1.25 GiB；若假设它有 64 个 KV 头（即 MHA），每 token 每层为 32 KiB，80 层为 2.5 MiB/token，$T=4096$ 时达到 10 GiB。GQA 把该场景的缓存压到八分之一，但 70B 的权重显存在 fp16 下已是百 GB 量级，缓存只是总显存的一部分。

实际配置差异需要特别小心：Llama 1 的公开尺寸均为多头注意力；Llama 2 仅在 70B（80 层）上使用 GQA，7B/13B 并未使用；Llama 3 的层数、宽度、FFN 维、词表（128K）与训练规模都与上面的 7B 教学算例不同（[llama-2023](source:llama-2023)、[llama2-2023](source:llama2-2023)、[llama3-2024](source:llama3-2024)）。若模型使用缓存量化、MQA、滑窗或混合注意力，应当按实际的 $n_{kv}$、$d_h$、$b$ 与参与缓存的层数重算，而不是套用算例常数。

## 家族配置对比与组件权衡

把 Llama、Llama 2 与 Llama 3 放在一起看，可以区分“主干配方延续”和“规模/数据/注意力改动”两条线。下表只列简报与来源元数据已核验的配置；“沿用”表示公开报告描述的同一核心选择，不意味着每个尺寸的所有细节相同。

| 维度 | Llama（2023，llama-2023） | Llama 2（2023，llama2-2023） | Llama 3（2024，llama3-2024） |
| --- | --- | --- | --- |
| 主干 | decoder-only | decoder-only | decoder-only |
| 归一化 | Pre-RMSNorm | 沿用 | 沿用 |
| 前馈 | SwiGLU | 沿用 | 沿用 |
| 位置编码 | RoPE | 沿用 | 沿用 |
| 线性层偏置 | 无偏置 | 沿用 | 沿用 |
| 分词 | BPE | BPE | 128K 词表 |
| 注意力 | 多头注意力 | 引入 GQA；70B（80 层）用 GQA 降低 KV 缓存 | 采用 GQA |
| 训练数据量 | 简报未列 | 约 2T token（来源元数据） | 约 15T token |
| 上下文与训练阶段 | 简报未列 | 简报未列 | 多阶段训练并扩展长上下文 |

从演化看，Llama 1→Llama 2 的主干组件基本延续，显式改动集中在 70B 的 GQA 与训练量（[llama2-2023](source:llama2-2023)）；Llama 1→Llama 3 的主轴则是词表扩至 128K、训练 token 升至约 15T、采用 GQA 以及多阶段长上下文训练（[llama3-2024](source:llama3-2024)）。这说明同一套主干可以承载非常不同的能力水平，但不能据此把能力提升简单归因于某一个组件。

| 组件 | 在配方中的作用 | 参数/计算量量级 | 误用或失效条件 |
| --- | --- | --- | --- |
| Pre-RMSNorm | 稳定深层残差流，降低归一化开销 | 每子层 d 个缩放参数，量级 O(Ld) | 不消除 loss spike；仍需最终 norm 与合适初始化 |
| SwiGLU | 门控非线性，增强特征交互 | 每层约 3·d·d_ff ≈ 8d²，占层参数约三分之二 | 若仍按 4d 设隐藏维，参数增至 12d² |
| RoPE | 给 Q/K 注入相对位置 | 无参数，旋转代价随 O(Td) 增长 | 不自动外推到训练长度之外 |
| 无偏置线性层 | 简化内核与参数表 | 算例中即使加回 bias 仅增约 0.02%/层 | 不是理论必需；RMSNorm 的 γ 仍是缩放参数 |
| GQA | 共享 K/V 头，压缩 KV 缓存与 K/V 投影 | 缓存与 K/V 投影约按 n_kv/n_h 缩小 | 分组过少（如 MQA）可能损失质量；不减少 Q/O 权重与二次注意力计算 |
| 大词表 BPE | 缩短序列长度，覆盖更多子词 | 嵌入/输出头 2Vd；算例 32K→128K 占比约 3.9%→13.9% | 尾部 token 训练不足；小模型嵌入占比过高 |

## 误区、反例与失效条件

**误区一：配方相同就能复现能力。** 反例是 Llama 1 与 Llama 3：主干组件延续，但 Llama 3 报告使用 128K 词表、约 15T token 与多阶段长上下文训练（[llama3-2024](source:llama3-2024)）。数据规模、数据配比、分词器、优化器与训练阶段都会改变结果；配方公开只降低结构复现门槛，不保证性能复现。OLMo 公开数据、代码、日志与检查点正是为了补上归因链条（[olmo-2024](source:olmo-2024)），也说明架构对比必须控制训练变量。

**误区二：Llama 2 全系列都使用 GQA。** 反例：Llama 2 只把 GQA 用于 70B（80 层），7B 与 13B 仍为多头注意力（[llama2-2023](source:llama2-2023)）。如果误以为 7B 也是 GQA，按 $n_{kv}=8$ 估算会把它的 KV 缓存低估为实际的四分之一（7B 的查询头为 32）。

**误区三：GQA 无损且只省显存。** GQA 用更少的 KV 头共享 K/V，极端情况下 $n_{kv}=1$ 即 MQA，会压缩 K/V 的表达与优化空间，质量未必无损；同时它主要压缩缓存与 K/V 投影，不减少 Q/O 投影参数，也不改变注意力 $T^2$ 项的量级。预填充阶段的计算瓶颈仍是 $4LT^2d$，GQA 的收益更多体现在解码带宽、长上下文容量与可服务批大小。

**误区四：RoPE 自动带来任意长度外推。** 失效条件：测试长度显著超出训练长度时，旋转频率未覆盖的区间会令注意力分布偏移，质量下降；Llama 3 采用分阶段长上下文训练而不是只更换位置编码（[llama3-2024](source:llama3-2024)）。这一边界的具体讨论见 [RoPE](unit:core.arch.position.rope) 与[设计维度](unit:core.arch.families.design)。

**误区五：SwiGLU 的隐藏维仍取 4d。** 若照搬两层 FFN 的 $4d$ 且使用三个矩阵，每层 FFN 参数为 $12d^2$，比约 $8d^2$ 的预算多 50%；$d_{\mathrm{ff}}=11008\approx2.69d$ 正是参数预算压缩后的结果。比较不同模型的“FFN 倍率”时必须先确认矩阵个数与是否门控。

**误区六：128K 大词表只有收益。** 同一 $d$ 下，$V$ 从 32K 增至 128K 使嵌入与输出头参数变为 4 倍；在算例中其占比从约 3.9% 升至约 13.9%，小模型会因此承担更高比例的嵌入参数与 softmax 成本，且尾部 token 可能训练不足。序列缩短的收益还依赖语言与领域；Qwen2 扩到 151K 词表是另一实例（[qwen2-2024](source:qwen2-2024)），不能把“大词表”当成无条件最优。

## 2024 年以后的前沿与开放问题

Llama 3 技术报告（2024，技术报告/预印本）把配方推进到 128K 词表、约 15T token、GQA 与多阶段长上下文训练（[llama3-2024](source:llama3-2024)）；报告中的结果基于其自有数据与工程栈，属于该模型的证据而非因果定律。Qwen2 技术报告（2024，技术报告/预印本）在开放系列中使用 151K 词表与 GQA（[qwen2-2024](source:qwen2-2024)），说明词表与注意力配置仍在分化；Qwen3 报告（2025，技术报告/预印本）进一步覆盖稠密与 MoE 系列以及思考模式（[qwen3-2025](source:qwen3-2025)），其中 MoE 路线属于[稠密与 MoE 家族](unit:core.arch.families.dense-vs-moe)的讨论范围。Mixtral（2024，技术报告/预印本）保留解码器主干但把稠密 FFN 换成稀疏专家，提示“配方”在 FFN 处可以分叉（[mixtral-2024](source:mixtral-2024)）。另一方面，OLMo（2024，预印本）开放数据、代码、训练日志与检查点，Pythia（2023，预印本）开放多规模训练检查点，为架构与训练动态的受控归因提供了基础设施（[olmo-2024](source:olmo-2024)、[pythia-2023](source:pythia-2023)）。

当前争议与开放问题主要有四类。第一，归因问题：配方趋同究竟反映了架构接近最优，还是共享硬件内核（如 FlashAttention、分页 KV 缓存）与开源生态的路径依赖？缺少同数据、同算力、同分词器的对照时，不能把观察到的相关性当作因果。第二，词表与上下文的联合设计：128K–151K 词表在多大模型与数据规模上最优，长上下文下序列缩短与嵌入/softmax 成本的净收益如何随语言变化，仍需联合实验。第三，GQA 的分组数与长上下文质量：在 128K 乃至更长上下文和 MoE 组合下，$n_{kv}$ 还能压到多小，何时需要滑窗或混合注意力，边界尚不清晰。第四，长度泛化：分阶段长上下文训练与位置编码修改、混合注意力、线性/SSM 层如何组合，仍取决于任务分布与评估口径（见[高效注意力与混合架构](unit:core.arch.efficient.hybrid)）。因此，“配方趋同降低复现门槛”是正确的工程观察，但“配方趋同意味着性能由配方唯一决定”不是成立的因果结论。

## 自测题与参考答案

以下为自测与面试追问，用于检查理解，不是企业真题。

1. **概念：为什么 Llama 式 SwiGLU 的隐藏维约为 $8d/3$，而不是 $4d$？**
   参考答案：SwiGLU 使用 gate、up、down 三个矩阵，参数为 $3d\,d_{\mathrm{ff}}$；令其等于两层标准 FFN 在 $4d$ 隐藏维下的参数 $2\times d\times 4d=8d^2$，得到 $d_{\mathrm{ff}}\approx8d/3$，再取 256 的倍数。

2. **计算：用 $d=4096$、$L=32$、$d_{\mathrm{ff}}=11008$、$V=32000$、32 个查询头、MHA、无偏置且不共享嵌入/输出，估算参数量与 FFN 占比。**
   参考答案：嵌入/头约 2.62 亿；每层注意力 $4d^2$ 约 0.671 亿，SwiGLU 约 1.353 亿，norm 8192，每层约 2.024 亿；32 层约 64.76 亿；总计约 67.38 亿（6.74B）。SwiGLU 约 43.29 亿，占 64.2%。

3. **计算：Llama 2 70B 有 80 层、64 个查询头、8 个 KV 头、头维 128，fp16 缓存；$T=4096$ 时单序列 KV 缓存多少？若改成 64 个 KV 头的 MHA 呢？**
   参考答案：GQA 每 token 每层 $2\times8\times128\times2=4$ KiB，80 层为 320 KiB/token，$T=4096$ 为 1.25 GiB；MHA 每 token 每层 32 KiB，80 层为 2.5 MiB/token，$T=4096$ 为 10 GiB，GQA 约为其 1/8。

4. **设计：把 7B 教学算例的词表从 32K 扩到 128K，其他结构不变，会发生什么？**
   参考答案：嵌入与输出头参数从 $2\times32000\times4096\approx2.62$ 亿增至 $2\times128000\times4096\approx10.49$ 亿，总量从约 6.74B 变为约 7.52B，嵌入/头占比从约 3.9% 升至约 13.9%；每个位置输出 logits 的投影成本也约增至 4 倍。若平均每段文本的 token 数下降，注意力的 $T^2$ 成本可能下降，但尾部 token 覆盖与小模型容量需重新评估。

5. **归因：两个采用相同 Llama 式配方的开源模型 A、B 在评测上相差 10 分，能否归因于 A 使用了 GQA？**
   参考答案：不能。GQA、参数量、词表、训练 token 数、数据配比、优化器、学习率、上下文长度与评测协议都可能同时变化；需要控制变量（同数据、同规模、同训练步数，仅切换 MHA/GQA），或借助开放检查点与日志做消融，才谈得上归因。

## 参考资料与覆盖边界

- [LLaMA: Open and Efficient Foundation Language Models](source:llama-2023) — 技术报告（预印本），2023；给出 Pre-RMSNorm、SwiGLU、RoPE、无偏置与 BPE 的配方。
- [Llama 2: Open Foundation and Fine-Tuned Chat Models](source:llama2-2023) — 技术报告（预印本），2023；约 2T token 训练与 70B 上的 GQA。
- [The Llama 3 Herd of Models](source:llama3-2024) — 技术报告（预印本），2024；128K 词表、约 15T token、GQA 与多阶段长上下文训练。
- [Qwen2 Technical Report](source:qwen2-2024) — 技术报告（预印本），2024；151K 词表与 GQA 的开放模型系列。
- [OLMo: Accelerating the Science of Language Models](source:olmo-2024) — 预印本，2024；开放数据、代码、日志与检查点，用于可复现归因。

覆盖边界：本单元覆盖了知识要点中的“Pre-RMSNorm + SwiGLU + RoPE + 无偏置线性层构成现代 decoder block”“Llama 2 70B 用 GQA 降低 80 层模型推理缓存”“Llama 3 词表扩至 128K、训练约 15T token 并采用 GQA 与长上下文阶段”以及“配方趋同降低复现门槛，但数据与训练细节仍决定性能差异”。RMSNorm 的数学推导留给 [norm-type](unit:core.arch.block.norm-type)，SwiGLU 推导留给 [ffn](unit:core.arch.block.ffn)，RoPE 推导留给 [rope](unit:core.arch.position.rope)，GQA/MQA 的结构与质量细节留给 [variants](unit:core.arch.attention.variants)；三类主干的系统比较、稠密与 MoE 的分化、以及设计维度的消融证据分别由同主题的其余单元承担。

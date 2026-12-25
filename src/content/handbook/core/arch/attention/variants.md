---
uid: core.arch.attention.variants
kind: unit
title: MHA→MQA→GQA→MLA 的 KV 压缩路线
description: 从自回归解码的显存与带宽瓶颈出发，推导 MHA、MQA、GQA 与 MLA 的 KV 缓存字节数、压缩比与算术强度，并说明它们与 RoPE、张量并行及注意力内核的协同和失效条件。
order: 4
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

自回归解码每步只生成少量 token，但当前查询要与全部历史位置交互。若每步重算历史 K/V，单步注意力代价随已生成长度平方增长；标准实现因此缓存每层历史 K/V，把单步注意力降为对 $S$ 个缓存位置的读取与加权。代价是缓存随层数 $L$、上下文 $S$、KV 头数 $H_{\mathrm{kv}}$、头维 $d_h$、批大小 $B$ 与精度字节 $b$ 线性增长。以 Llama 2 70B 为例（80 层、8 个 KV 头、$d_h=128$、BF16），每 token 缓存 $80\times2\times8\times128\times2=327{,}680$ B（320 KiB）；4K 单序列 1.25 GiB，批 32 就需 40 GiB，尚未计权重与激活。

更关键的是带宽：解码每步要把几乎全部 KV 读一遍；权重读取可按批摊薄，KV 不会。长上下文、较大批的解码通常受显存带宽限制，MHA 每读一字节只做常数次浮点运算。MQA、GQA、MLA 就是在尽量保住多头表达力的前提下，压缩“每个 token、每层必须保存并反复读取的 KV”。

学完应能：
- 写出四种机制的缓存字节公式，分清 2 个 K/V 张量、层数、上下文、头数与精度；
- 解释 MQA 全共享、GQA 分组共享、MLA 低秩联合压缩，并计算相对 MHA 的压缩比；
- 从算术强度判断瓶颈，估算容量与带宽下界；
- 说明 GQA 的 MHA 均值池化 uptraining，以及 MLA 的解耦 RoPE 与投影吸收；
- 分析 RoPE、张量并行、内核如何放大或抵消收益，并识别失效条件。

## 先修与直觉

需要 [Q/K/V 与缩放点积注意力](unit:core.arch.attention.qkv)、[多头注意力与头维度](unit:core.arch.attention.multihead) 与 [位置编码与外推](topic:core.arch.position) 的基础；分页与批处理等系统细节见 [KV 缓存与分页管理](topic:sys.inf.kv)。

直觉：MHA 每个查询头有专属 K/V，表达最自由但缓存最大；MQA 所有查询头共享 1 套 K/V，缓存最省但所有头只能从同一子空间检索；GQA 把查询头分 $G$ 组，组内共享、组间独立，$G=1$ 即 MQA、$G=H_q$ 即 MHA；MLA 不减少头数，而是把每层的 K/V 联合低秩压缩成一个共享潜向量，每个头再通过自己的上投影得到 K/V，位置信息由单独的小尺寸解耦键承载。概念上像“存压缩包、用时还原”，工程上常把上投影吸收进 Q/O，直接在潜空间计算。

直觉有边界：MLA 不总是比 MQA 省——DeepSeek-V2 配置下 MLA 每层每 token 缓存 576 个元素，同头维 MQA 只要 256 个；MLA 的优势是每字节换来的质量与相对 MHA/GQA 的压缩。缓存更小也不自动更快，还取决于内核是否只读一份共享 KV、TP 是否复制以及权重流量占比。

## 严格定义、符号与假设

符号：层数 $L$，查询头数 $H_q$，KV 头数 $H_{\mathrm{kv}}$，头维 $d_h$（一般可区分 $d_k,d_v$），上下文长度 $S$，批大小 $B$，每元素字节 $b$（BF16 时 $b=2$），张量并行度 $P$。**KV 缓存**指解码时每层保存、供后续 token 复用的 K/V 相关张量，不含注意力权重或 logits。

- MHA：$H_{\mathrm{kv}}=H_q$，每头独立 K、V。
- MQA：$H_{\mathrm{kv}}=1$，所有查询头共享一个 K/V 头。
- GQA：$H_{\mathrm{kv}}=G\mid H_q$，每组 $g=H_q/G$ 个查询头共享一个 K/V 头，组间独立。
- MLA：每层每 token 缓存 KV 联合潜向量 $c^{KV}\in\mathbb R^{d_c}$ 与跨头共享的解耦 RoPE 键 $k^R\in\mathbb R^{d_h^R}$，不直接缓存每头 K/V；查询可选压缩到 $d_c'$，但不进入历史缓存。

定义相对同配置 MHA 的压缩比 $\rho=M_{\mathrm{MHA}}/M_{\mathrm{variant}}$，节省比例 $1-1/\rho$。

假设（破坏后数字需重算）：序列间无前缀共享；所有层都缓存，无滑窗/稀疏淘汰/跨层共享；每元素等宽 $b$ 字节，忽略量化零点与分页元数据；默认每步每序列 1 个 query token；$M_{\mathrm{KV}}$ 先指逻辑缓存，TP 复制的物理冗余另算；质量与加速数字是带配置的实验报告，不是定理。

## 推导：缓存字节数、压缩比与算术强度

### 缓存字节数

每层每 token 缓存 K、V 两个张量，各 $H_{\mathrm{kv}}$ 个头，故
$$
M_{\mathrm{KV}}=L H_{\mathrm{kv}}(d_k+d_v)SBb,\qquad
m_{\mathrm{KV}}=2LH_{\mathrm{kv}}d_hb\ (d_k=d_v=d_h,\ B=1).
$$
因子 2 来自两个张量，漏算会把 MHA/GQA/MQA 都算小一半；$L,S,H_{\mathrm{kv}}$ 与 $B,b$ 均为线性乘子。预填充并行写入 $S$ 个 token，解码每步读历史并只追加当前 token。

### MQA 与 GQA 的压缩比

同 $L,d_h,b,S$ 下仅改 KV 头数：
$$
\rho_{\mathrm{GQA}}(G)=\frac{H_q}{G},\quad
M_{\mathrm{GQA}}=\frac{G}{H_q}M_{\mathrm{MHA}},\qquad
\rho_{\mathrm{MQA}}=H_q.
$$
$G=1$ 即 MQA，$G=H_q$ 即 MHA。$H_q/G$ 是一个 KV 头被多少查询头复用；复用越大，缓存与 KV 投影参数越省，但键值子空间自由度越少。QK/AV 仍按 $H_q$ 个查询头计算，省的不是全部注意力计算。

### MLA 的低秩联合压缩

令 $c_t^{KV}=W^{DKV}h_t\in\mathbb R^{d_c}$ 为联合潜向量，$q_t^C=W^{DQ}h_t\in\mathbb R^{d_c'}$ 为查询潜向量（$d_c'$ 只影响查询，不入缓存）。每头的无位置键值和共享位置键为
$$
k_t^C=W^{UK}c_t^{KV},\quad v_t^C=W^{UV}c_t^{KV},\quad
k_t^R=\mathrm{RoPE}(W^{KR}h_t,t)\in\mathbb R^{d_h^R},
$$
其中 $W^{UK},W^{UV}$ 是逐头上投影；分数为
$$
s_{tji}=\frac{\langle W_i^{UQ}q_t^C,k_{j,i}^C\rangle+\langle q_{t,i}^R,k_j^R\rangle}{\sqrt{d_h+d_h^R}},\qquad
q_{t,i}^R=\mathrm{RoPE}(W_i^{QR}q_t^C,t).
$$
缩放分母是 $d_h+d_h^R$（DeepSeek-V2 为 $\sqrt{192}$），不是 $d_c$。

$K^C,V^C$ 是 $c^{KV}$ 的线性上投影，可利用结合律移到查询侧和输出侧：
$$
\langle q_{t,i}^C,k_{j,i}^C\rangle=\bar q_{t,i}^\top c_j^{KV},\quad
\bar q_{t,i}=W_i^{UK\top}W_i^{UQ}q_t^C,\qquad
o_{t,i}=W_i^{UV}\sum_j a_{tji}c_j^{KV}.
$$
再把 $W_i^{UV}$ 并入输出投影 $W_i^O$ 对应块。因此缓存只需 $c_j^{KV}$ 与 $k_j^R$，还原上投影是精确线性重结合（除浮点舍入）。实现时先算 $q_{t,i}^C$ 再乘 $W_i^{UK\top}$，通常比构造稠密 $d_c\times d_c'$ 吸收矩阵更省算力。于是
$$
M_{\mathrm{MLA}}=L(d_c+d_h^R)SBb,\qquad
\rho_{\mathrm{MLA/MHA}}=\frac{2H_qd_h}{d_c+d_h^R}.
$$
**为何解耦 RoPE。** 若把位置旋转 $R_t$ 直接乘在 $k^C=W^{UK}c^{KV}$ 上，$R_t$ 夹在 $W^{UK}$ 与 $c^{KV}$ 之间，$W^{UK}$ 就不能吸收进位置无关的查询投影，每头键必须随位置按头缓存或重算。解耦后内容分支无位置，位置分支只用 $d_h^R$ 维共享键 $k^R$ 与每头 $q^R$，每层每 token 只多 $d_h^R$ 维（见 [RoFormer](source:rope-2021)、[DeepSeek-V2](source:deepseek-v2)）。

### 解码算术强度与带宽

单序列、单步 1 个 query token、$S$ 较大时，MHA/GQA/MQA 每层浮点运算约 $4H_qSd_h$（QK 与 AV 各 $2H_qSd_h$），读取 KV 为 $2H_{\mathrm{kv}}Sd_hb$ 字节：
$$
I_{\mathrm{MHA/GQA/MQA}}=\frac{2}{b}\frac{H_q}{H_{\mathrm{kv}}}.
$$
BF16 下即 $H_q/H_{\mathrm{kv}}$：$H_q=128$ 时 MHA 为 1、GQA-8 为 16、MQA 为 128 FLOP/字节。吸收式 MLA 每头每位置做 $2(d_c+d_h^R)$ 分数与 $2d_c$ 潜空间聚合：
$$
I_{\mathrm{MLA}}=\frac{H_q(4d_c+2d_h^R)}{(d_c+d_h^R)b}
=\frac{2H_q}{b}\Big(1+\frac{d_c}{d_c+d_h^R}\Big),
$$
DeepSeek-V2 配置下约 241.8 FLOP/字节。MLA 强度更高不等于总量更快：它每 token 运算更多，吸收查询投影也有额外开销。以 BF16 约 $10^3$ TFLOP/s、带宽约 3 TB/s 的加速器为参照，拐点约 300 FLOP/字节；上述方案都偏内存受限（小批时张量核心利用率更低）。因此压缩字节可直接降低带宽下界 $t_{\mathrm{step}}^{\mathrm{KV}}\ge M_{\mathrm{KV,read}}/\mathrm{BW}$；小批短上下文时权重读取占主导，收益小于缓存比例。

## 算法流程、复杂度与实现要点

### 解码伪代码与复杂度

统一伪代码（$G=H_q$ 为 MHA，$G=1$ 为 MQA，其余为 GQA；每步 1 个 query token）：

```text
输入: 当前隐状态 x; 每层缓存 C_K^l, C_V^l (H_kv × S × d_h); 组数 G
for l = 1..L:
    q = W_Q^l x; k_new = W_K^l x; v_new = W_V^l x   # H_q×d_h; H_kv×d_h
    (q, k_new) = RoPE(q, k_new, pos=t)
    C_K^l.append(k_new); C_V^l.append(v_new)
    for i = 0..H_q-1:
        g = floor(i / (H_q / G))
        a_i = softmax(q_i · C_K^l[g] / sqrt(d_h))   # 只看 0..t
        o_i = a_i · C_V^l[g]
    x = x + W_O^l concat(o_i)                        # 后接 MLP/Norm
return LM_head(Norm(x))
```

每步每序列：时间 $O(LH_qSd_h+Ld_{\mathrm{model}}^2)$，缓存 $O(LH_{\mathrm{kv}}Sd_h)$ 个元素；预填充仍为 $O(LH_qS^2d_h)$，MQA/GQA 不改变 $S^2$ 项。MLA 吸收式解码时间为 $O(LH_qS(d_c+d_h^R)+Ld_{\mathrm{model}}^2+\text{投影项})$，缓存 $O(LS(d_c+d_h^R))$；预填充/训练仍由 $O(LH_qS^2d_h)$ 主导。吸收省去缓存读取与每头上投影，代价是查询侧投影，短上下文时该开销占比上升。

### 与 RoPE、张量并行、内核的协同

**RoPE。** GQA/MQA 在键入缓存前旋转；同一 token 的 RoPE 旋转对各头相同，所以组内均值池化与 RoPE 对同一位置可交换，兼容 MHA→GQA 的均值池化初始化。MLA 必须把 RoPE 隔离到 $q^R,k^R$，内容键带位置旋转会使吸收失效；外推改 RoPE 频率时，MLA 只影响小位置分支，GQA 影响共享键，都需重评检索质量。

**张量并行。** 头并行 TP 把 $H_q$ 分到 $P$ 个 rank；设 $P\le H_q$、组连续均匀：
$$
r_{\mathrm{GQA,TP}}=\frac{H_q}{\max(H_{\mathrm{kv}},P)}.
$$
$P>H_{\mathrm{kv}}$ 时 KV 头不够分，同组被多个 rank 复制，每卡至少 1 个 KV 头，下降倍数被限制为 $H_q/P$。MLA 潜向量跨所有头共享；若每 rank 复制完整潜向量与 $k^R$，则
$$
r_{\mathrm{MLA,TP}}=\frac{2H_qd_h}{P(d_c+d_h^R)}.
$$
按 DeepSeek-V2 配置（60 层、128 头、$d_c=512,d_h^R=64,d_h=128$）、$P=8$：每卡每 token 全层缓存 MHA 480 KiB、GQA-8 30 KiB、MLA 67.5 KiB。GQA-8 每组恰好落在一个 rank，降 16 倍；MLA 复制后只降 7.1 倍，单卡反是 GQA-8 的 2.25 倍。若切分潜维度，需跨卡归约/收集，通信随 $S$ 增长；上下文并行沿 $S$ 切分并需环形/分块注意力（见 [高效序列建模](topic:core.arch.efficient)）。压缩比是单副本逻辑量，部署必须按 TP 度和复制策略重算。

**内核。** GQA/MQA 若先 `repeat_kv` 展开再算，会多存展开张量并按查询头重复读共享 KV，带宽收益消失；融合内核应把共享 KV 一次载入片上存储供组内查询头复用，并按分页块表只读有效块（如 [FlashInfer](source:flashinfer)）。MLA 需支持“潜向量 + 共享 RoPE 键 + 吸收投影”的专用内核，缩放用 $\sqrt{d_h+d_h^R}$ 而非 $\sqrt{d_c}$；回退通用 MHA 内核会显式展开每头 K/V，既多存又多算。KV 低比特量化（如 [KIVI](source:kivi) 的 2-bit 非对称分组量化）与头数/潜空间压缩正交，可叠加但引入反量化、缩放与误差累积。分页与调度详见 [KV 缓存与分页管理](topic:sys.inf.kv)。

## 手算示例：L=32, H=32, d_h=128, S=8K

取 $L=32,H_q=32,H_{\mathrm{kv}}=32,d_h=128,S=8192,B=1$，BF16（$b=2$），$d_k=d_v=d_h$，无前缀共享；MLA 取 $d_c=512,d_h^R=64$。先算 MHA：每层每 token $2\times32\times128=8{,}192$ 元素 $=16$ KiB；每 token（32 层）512 KiB；8K 为 $512\text{ KiB}\times8192=4$ GiB（恰好 $2^{32}$ B）。同理 GQA-8 为 $2{,}048$ 元素 $=4$ KiB/层、128 KiB/token、8K 1 GiB；MQA 为 256 元素 $=512$ B/层、16 KiB/token、8K 128 MiB；MLA 为 $512+64=576$ 元素 $=1{,}152$ B/层、36 KiB/token、8K 为 $36{,}864\times8192=301{,}989{,}888$ B $=288$ MiB（不是 $2d_c$：联合潜变量只存一份，另加共享位置键）。

| 方案 | 每层每 token | 每 token（32 层） | 单序列 8K | 相对 MHA |
|---|---:|---:|---:|---:|
| MHA（$H_{\mathrm{kv}}=32$） | 8,192 元素 / 16 KiB | 512 KiB | 4 GiB | 1× |
| GQA-8 | 2,048 元素 / 4 KiB | 128 KiB | 1 GiB | 4× |
| MQA | 256 元素 / 512 B | 16 KiB | 128 MiB | 32× |
| MLA（$d_c=512,d_h^R=64$） | 576 元素 / 1,152 B | 36 KiB | 288 MiB | 14.22× |

$B=16$ 时四者为 64 GiB、16 GiB、2 GiB、4.5 GiB。MLA 是 MHA 的 $1/14.22$，却比 MQA 大 2.25 倍，体现“质量更好但非绝对最小缓存”。在有效带宽 2 TB/s 下，单序列 MHA 每步读 4 GiB 至少约 2.15 ms，GQA-8 约 0.54 ms，MQA 约 0.067 ms（未计权重与计算）。

DeepSeek-V2 尺度（$L=60,H_q=128,d_h=128,d_c=512,d_h^R=64$，8K）：MHA、GQA-8、MQA、MLA 分别约 30 GiB、1.875 GiB、240 MiB、540 MiB；MLA 为 MHA 的 $1/56.89$、GQA-8 的 $1/3.56$，但比 MQA 大 2.25 倍。128K 时四者约 480 GiB、30 GiB、3.75 GiB、8.4375 GiB；但 TP=8 复制潜向量后每卡 MLA 67.5 KiB/token 反大于 GQA-8 的 30 KiB/token。

## 变体比较与权衡

| 方案 | 压缩方式 | 每层每 token 缓存 | 质量/训练 | 工程代价与典型采用 |
|---|---|---:|---|---|
| MHA | 每头独立 K/V | $2H_qd_h$ 元素 | 表达最完整、稳定基线 | 标准内核与 TP 完善；缓存最大 |
| MQA | KV 头数降为 1，全共享 | $2d_h$ 元素 | [GQA 论文](source:gqa-2023) 指出可能质量下降、训练不稳 | 实现最简单；TP 下 KV 在所有 rank 复制 |
| GQA | KV 头数降为 $G$，组内共享 | $2Gd_h$ 元素 | 接近 MHA；可均值池化 uptraining | 内核成熟；$G\mid H_q$，TP 度大于 $G$ 时复制；Llama 2/3、Qwen2 采用 |
| MLA | 联合低秩潜向量 + 解耦 RoPE 键 | $d_c+d_h^R$ 元素 | 报告接近或达到 MHA；需学习低秩投影 | 专用吸收内核；潜向量 TP 复制/切分需权衡；DeepSeek-V2/V3 采用 |

选型取决于约束。**GQA 是稳妥默认**：$G=8$ 在 32–128 个查询头上通常降 4–16 倍缓存，质量损失可控；[GQA 原论文](source:gqa-2023) 的 uptraining 把每组 K、V 投影矩阵取均值（等价于对同组头的 K/V 平均），其余权重不变，再继续预训练约原始步数的 5%，让查询头适应共享键；$G=1$ 时同一流程给出 MQA 初始化。**MQA 是压缩上限而非默认最优**：键值子空间只有一套，质量与稳定性风险更大。**MLA 适合大 $H_q$、长上下文且愿改内核与训练的模型**：单副本缓存仅为 GQA-8 的 $1/3.56$，保留每头不同上投影；但比 MQA 大 2.25 倍，吸收与专用内核复杂，通常需预训练期采用低秩结构，不能像 GQA 直接从 MHA 均值池化转换。各压缩轴（KV 量化、分页/前缀共享、滑窗、低秩/共享）可叠加但误差、通信与内核开销也叠加；比较宣传数字要核对基线、层数/头数、TP、上下文与量化。

## 误区、反例与失效条件

- **误区一：压缩缓存等于减少预填充/训练计算。** MHA/GQA/MQA 的 QK/AV 仍按 $H_q$ 计算，预填充仍是 $O(S^2)$；GQA/MQA 省的是缓存、KV 读取带宽与 KV 投影参数。长 prompt 预填充占主导时，换 GQA-8 对预填充 FLOPs 几乎无帮助。
- **误区二：只算一个 K/V 张量，或把 MLA 当 $2d_c$。** MHA/GQA/MQA 同时缓存 K 和 V，忽略因子 2 会把 4 GiB 误算成 2 GiB；MLA 只存一份联合潜变量加共享 $k^R$，DeepSeek-V2 正确值为 512+64=576，而非 1024。
- **误区三：把 MLA 当作“KV 头缩到 1”的 MQA 或 GQA 别名。** MLA 每头仍有不同 $W_i^{UK},W_i^{UV}$ 上投影，压缩的是共享特征潜空间；同配置下 MLA 576 元素比 MQA 256 元素更大，却报告更好的质量—缓存折中。把 GQA 共享 KV 头当潜向量也缺少上投影与 RoPE 解耦。
- **误区四：压缩比越高延迟一定越低。** 延迟还取决于内核是否重复读取共享 KV、吸收投影的额外计算、权重流量与并行复制。反例：GQA 先 `repeat_kv` 展开会把共享 KV 读 $g$ 次并多占显存；MLA 回退为显式每头 K/V 则失去缓存优势。短上下文、小批、大模型权重占主导时，缓存减半也可能只带来几个百分点改善。
- **误区五：对潜向量直接套 RoPE / 用 $\sqrt{d_c}$ 缩放；或 TP 度越高每卡缓存按压缩比下降。** 位置旋转夹在 $W^{UK}$ 与 $c^{KV}$ 间会破坏吸收，必须解耦 $q^R,k^R$；缩放应为 $\sqrt{d_h+d_h^R}$（DeepSeek-V2 的 $\sqrt{192}$），误用 $\sqrt{512}$ 会压平 softmax。$P>G$ 时 GQA 的 KV 头被多 rank 复制；MLA 潜向量跨头共享，复制后每卡不随 $P$ 缩小。DeepSeek-V2 配置、$P=8$ 时，MLA 每卡 67.5 KiB/token 反大于 GQA-8 的 30 KiB/token。
- **失效条件：** 前缀共享或多轮对话（唯一 KV token 少）、短序列、小批大模型（权重读取主导）会削弱缓存压缩收益；长上下文检索、复制或精确位置任务可能先受低秩瓶颈、RoPE 解耦或量化影响；缺少融合内核时硬件收益无法兑现；质量数字还受训练 token、数据与精度影响，不能把单一报告当普适定律。

## 前沿与开放问题

- **MLA 的规模化采用与争议。** [DeepSeek-V2](source:deepseek-v2)（2024，技术报告，arXiv:2405.04434，未经同行评议）提出 MLA 并报告显著缓存下降与吞吐提升；[DeepSeek-V3](source:deepseek-v3-2024)（2024，技术报告）在更大模型继续采用。证据是厂商技术报告与自身配置下的对照，不是独立同行评议或跨实验室复现。争议/开放点：端到端数字混合了基线（MHA 还是 GQA）、层数/头数、TP 复制与内核实现；同数据同预算下 MLA 对 GQA-8 的独立公平比较仍有限；$d_c,d_h^R,d_c'$ 最优取值及与稀疏/线性注意力、量化、投机解码的组合尚无定论。
- **GQA 主流但最优分组仍是经验参数。** [GQA 原论文](source:gqa-2023)（EMNLP 2023，同行评议）提出分组共享与 MHA 均值池化 uptraining；[Llama 3](source:llama3-2024)（2024，技术报告）在 8B–405B 普遍用 8 个 KV 头并扩到长上下文，[Qwen2](source:qwen2-2024)（2024，技术报告）也采用。这些是采用证据而非最优性证明；最优 $G$ 依 $H_q,d_h$、上下文、TP 拓扑、精度与带宽而变。开放问题：超长上下文与更大 $H_q$ 下最优分组是否漂移，能否按层/头非均匀分配 KV 预算，从头训练与 uptraining 的质量差距如何随规模变化。
- **KV 量化、内存分层与内核协同。** [KIVI](source:kivi)（ICML 2024，同行评议）提出无需微调的非对称 2-bit KV 缓存量化，说明降低 $b$ 与头压缩正交，但会带来质量损失、分组缩放开销与内核复杂度；[FlashInfer](source:flashinfer)（MLSys 2025，同行评议）把 GQA、分页 KV 与调度结合，[FlashAttention-3](source:flashattention-3)（2024，预印本）面向 Hopper 做异步与 FP8 优化。[The KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026)（2026，预印本 SoK，arXiv:2609.30854）从算术强度、Roofline 与五类压缩/分页/分层方法综述；它是预印本，尚不能当作同行评议共识，但强调算法压缩必须与内存层级、内核和硬件共同设计。

## 自测与面试追问

以下为自测练习（非企业真题），先独立作答再看要点。

1. **为什么解码需要 KV 缓存？缓存存了什么，MLA 又存什么？**
   要点：不缓存则每 token 都要重算历史 K/V，单步代价随长度平方增长；缓存后每步只读历史 K/V，代价是 $O(LH_{\mathrm{kv}}Sd_h)$ 存储。MHA/GQA/MQA 存每层 K、V 两个张量；MLA 存联合潜向量 $c^{KV}$ 与共享解耦 RoPE 键 $k^R$，每头 K/V 通过上投影获得，吸收形式下不显式还原。
2. **取 $L=24,H_q=16,G=4,d_h=64,S=4096,B=8$、BF16，求 GQA-4、MHA、MQA 的缓存与压缩比。**
   要点：MHA 每层每 token 2048 元素 $=4$ KiB，每 token 96 KiB，单序列 384 MiB，批 8 为 3 GiB；GQA-4 每层每 token 1 KiB，每 token 24 KiB，单序列 96 MiB，批 8 为 768 MiB，压缩比 4；MQA 每层每 token 512 B，每 token 6 KiB，单序列 24 MiB，批 8 为 192 MiB，压缩比 16。
3. **MLA 为什么解耦 RoPE？投影吸收吸收什么，缩放因子取多少？**
   要点：RoPE 旋转依赖位置，若加在低秩内容键上会阻止 $W^{UK}$ 吸收进位置无关查询投影，迫使每头键按位置缓存；解耦后内容分支无位置，位置分支仅用共享 $k^R$ 和每头 $q^R$。查询侧吸收 $W^{UK}$（分数写成 $\bar q^\top c^{KV}$，$\bar q=W^{UK\top}W^{UQ}q^C$），输出侧把 $W^{UV}$ 并入 $W^O$；均为精确线性重结合。缩放按 $d_h+d_h^R$（DeepSeek-V2 的 $\sqrt{192}$），不是 $\sqrt{d_c}$。
4. **$L=32,H_q=32,H_{\mathrm{kv}}=8,d_h=128$、8K、$B=64$、BF16、16 卡头并行 TP，预期“KV 比 MHA 降 8 倍”为何不对？如何调整？**
   要点：组大小 $32/8=4$，每卡 2 个查询头，同一组跨 2 个 rank，故每 rank 仍存所属组 1 个 KV 头，8 个头在 16 卡上各复制 2 份；MHA 每卡 2 个 KV 头。每卡 GQA 单序列 8K 为 128 MiB、$B=64$ 为 8 GiB；MHA 为 16 GiB，仅降 2 倍（总集群存储也只降 2 倍），公式 $r=H_q/\max(H_{\mathrm{kv}},P)=2$。调整：TP 降到不超过 $G$（如 8 卡，每组落在一个 rank，降 4 倍），或改用序列/上下文并行并承担通信，或调整分组使每组查询头集中在一个 rank。

## 参考资料与覆盖边界

### 参考资料

- [Vaswani et al. 2017](source:vaswani-2017)：NeurIPS 2017，同行评议；MHA 基线。
- [Shazeer 2019](source:mqa-2019)：预印本；提出 MQA（单写头）。
- [Ainslie et al. 2023](source:gqa-2023)：EMNLP 2023，同行评议；GQA、MHA 均值池化 uptraining 与 MQA 风险。
- [DeepSeek-V2](source:deepseek-v2)：2024，技术报告（未经同行评议）；MLA 设计、解耦 RoPE、吸收与配置。
- [Su et al. 2021](source:rope-2021)：预印本；RoPE 定义与旋转形式。
- 延伸：[Llama 3](source:llama3-2024)、[Qwen2](source:qwen2-2024)（GQA 规模采用）；[KIVI](source:kivi)（ICML 2024，KV 量化）；[FlashInfer](source:flashinfer)（MLSys 2025，内核）；[FlashAttention-3](source:flashattention-3)（2024 预印本）；[The KV Cache Is the New Memory Wall](source:kv-cache-memory-wall-2026)（2026 预印本综述）。

### 覆盖检查与边界

本单元覆盖：MQA 的 KV 头数 1、缓存/带宽收益与质量稳定性代价；GQA 的分组共享、$G/H_q$ 压缩比、MHA 均值池化 uptraining 与 Llama 2/3 等采用；MLA 的低秩联合压缩、latent 缓存、解耦 RoPE 与 DeepSeek-V2 配置压缩比；缓存与 RoPE、张量并行、内核的协同；L=32/H=32/$d_h=128$/8K/BF16 可复算算例与 DeepSeek-V2 尺度算例；两表对照、误区与失效条件。

边界：不重复 [Q/K/V 与缩放点积注意力](unit:core.arch.attention.qkv) 的投影与 $1/\sqrt{d_k}$ 推导，也不重复 [多头注意力与头维度](unit:core.arch.attention.multihead) 的拆分、拼接与 $W_O$ 混合；交叉注意力与掩码见 [自注意力、交叉注意力与掩码](unit:core.arch.attention.cross)。不展开 MoE 路由（[混合专家架构](topic:core.arch.moe)）、PagedAttention/连续批处理/调度（[KV 缓存与分页管理](topic:sys.inf.kv)）以及线性注意力、SSM、滑窗与稀疏注意力（[高效序列建模](topic:core.arch.efficient)）；KV 量化仅作为正交方向提及。质量、吞吐与压缩数字均为带条件的报告或可复算逻辑换算，不是任意部署的普遍保证。

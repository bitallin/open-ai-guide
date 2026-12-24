---
uid: fnd.math.linear.tensor-ops
kind: unit
title: 张量、爱因斯坦求和与线性映射复合
description: 用索引、爱因斯坦求和与张量积统一批量矩阵乘、注意力形状和自动微分，推导张量链式法则，并比较 CP、Tucker 与 TT/MPS 分解的压缩与计算代价。
order: 5
reviewed: "2026-12-23"
status: published
---

## 为什么需要张量运算

一个 Transformer 注意力块同时操作批量 $B$、头数 $H$、序列长度 $L$ 与每头维度 $d_k,d_v$：$Q,K,V$ 是四阶张量，logits 由 $QK^\top$ 收缩再逐元素 softmax 得到，输出按头拼接回 $d_{\text{model}}$。只要一个轴放错，代码可能因广播静默算错或在多个头之间串数据。张量运算用索引与爱因斯坦求和把“哪些轴相乘、哪些轴求和、输出保留哪些轴”写成可检查的表达式，并把批量矩阵乘、反向传播与低秩压缩统一到收缩与张量分解。

阶数升高后不能再用矩阵 SVD 直接压缩：CP、Tucker 与 Tensor Train（TT/MPS）的参数计数、唯一性与最优性保证各不相同，且多数张量问题 NP-hard，不能假设有类似矩阵 Eckart–Young 的全局最优分解。学完本单元，你应能

- 写出张量的阶、形状、索引、mode-$k$ 矩阵化与 $n$-mode 积，解释多线性映射；
- 用爱因斯坦求和表达批量矩阵乘、迹、注意力和梯度，检查自由与求和指标；
- 推导张量收缩的 VJP/JVP 形状与注意力的前向/反向形状演算；
- 解释广播、reshape/view、transpose/permute 与内存连续性的关系；
- 比较 CP、Tucker、TT/MPS/MPO 的参数与压缩权衡，说明张量秩问题的困难。

先修见 [向量空间、范数与内积](unit:fnd.math.linear.spaces-norms)、[特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd) 与 [矩阵求导、Jacobian 与 Hessian](unit:fnd.math.linear.matrix-calculus)；注意力机制见 [注意力机制](topic:core.arch.attention)，模块导航见 [线性代数与矩阵分析](topic:fnd.math.linear)。

## 先修与直觉：从数组到多重线性映射

标量是 0 阶张量，向量是 1 阶，矩阵是 2 阶，$d_1\times\cdots\times d_K$ 的数组是 $K$ 阶张量，元素记作 $T_{i_1\cdots i_K}$。从映射看，$K$ 阶张量是多重线性映射：固定其余 $K-1$ 个指标后，对剩下一个指标线性；矩阵是双线性映射，三阶张量可看成“矩阵值向量”。批量矩阵乘 $C_{bij}=\sum_k A_{bik}B_{bkj}$ 在每个批量指标 $b$ 上应用同一双线性映射，是把矩阵乘法推成带批量索引的收缩。

直觉的边界：数组不一定按张量变换规则变换；reshape 只改变形状与步幅，不保持多线性结构。softmax、ReLU、归一化是逐元素或按轴的非线性运算，不是多线性映射，必须作为收缩之间的独立步骤。下文默认实数域与行优先布局，公式索引从 $1$ 开始。

## 定义、符号与索引约定

**张量与形状。** 记 $X\in\mathbb{R}^{d_1\times\cdots\times d_K}$，形状 $(d_1,\dots,d_K)$，阶为 $K$，元素总数 $\prod_k d_k$。固定其余指标沿轴 $k$ 的切片称为 mode-$k$ 纤维。内积与 Frobenius 范数为

$$
\langle X,Y\rangle=\sum_{i_1,\dots,i_K}X_{i_1\cdots i_K}Y_{i_1\cdots i_K},\qquad
\|X\|_F=\sqrt{\langle X,X\rangle}.
$$

**Mode-$k$ 矩阵化与 $n$-mode 积。** 把除第 $k$ 轴外的指标合并为一个多重指标，得到 $X_{(k)}\in\mathbb{R}^{d_k\times(d_1\cdots d_{k-1}d_{k+1}\cdots d_K)}$。对 $M\in\mathbb{R}^{r\times d_k}$，$n$-mode 积 $Y=X\times_kM$ 的分量为

$$
Y_{i_1\cdots i_{k-1}\,j\,i_{k+1}\cdots i_K}
=\sum_{i_k=1}^{d_k}M_{j i_k}X_{i_1\cdots i_k\cdots i_K},
$$

即 $Y_{(k)}=M X_{(k)}$ 再重塑。mode-$k$ 展开的列顺序必须在实现中固定（如行优先），否则同一张量得到不同展开矩阵。

**CP、Tucker 与 TT。** 外积 $a^{(1)}\circ\cdots\circ a^{(K)}$ 的分量为 $\prod_ka^{(k)}_{i_k}$。常见分解为

$$
X\approx\sum_{r=1}^R a_r^{(1)}\circ\cdots\circ a_r^{(K)}\quad(\text{CP}),
$$

$$
X\approx G\times_1A^{(1)}\times_2\cdots\times_KA^{(K)}\quad(\text{Tucker}),
$$

$$
X_{i_1\cdots i_K}=G_1[i_1]\cdots G_K[i_K]\quad(\text{TT/MPS}),
$$

其中 CP 参数数 $R\sum_kd_k$；Tucker 核心 $G\in\mathbb{R}^{r_1\times\cdots\times r_K}$、因子 $A^{(k)}\in\mathbb{R}^{d_k\times r_k}$（列正交），参数 $\prod_kr_k+\sum_kd_kr_k$，逐 mode 截断 SVD 得到 HOSVD 初值但不保证联合最优；TT 中 $G_k\in\mathbb{R}^{r_{k-1}\times d_k\times r_k}$、$r_0=r_K=1$，$r_k$ 为 TT 秩/键维，参数 $\sum_kr_{k-1}d_kr_k$。TT 即矩阵乘积态（MPS），把算符写成 TT 得 MPO。CP 秩与最佳秩-$R$ 近似在一般阶数下 NP-hard（[Hillar & Lim 2013](source:hillar-lim-2013)），且最佳近似未必存在。

**爱因斯坦求和约定。** 右侧重复出现的指标默认求和；未在输出出现的指标为求和（收缩）指标，输出指标为自由指标。例如

$$
C_{ij}=\sum_kA_{ik}B_{kj}\ \leftrightarrow\ \texttt{"ik,kj->ij"},\qquad
O_{bhid}=\sum_jP_{bhij}V_{bhjd}\ \leftrightarrow\ \texttt{"bhij,bhjd->bhid"}.
$$

批量/头指标 $b,h$ 是自由指标，$k,j$ 是求和指标；同一输入内重复指标表示取对角/迹（如 `ii->`），输出指标不能重复。该约定把矩阵乘、批量矩阵乘、迹、双线性型与注意力统一为同一套指标。

## 推导：收缩、张量链式法则与注意力反向

**批量矩阵乘与复杂度。** 对 $C_{bij}=\sum_{k=1}^dU_{bik}W_{bkj}$（$U\in\mathbb{R}^{B\times n\times d}$、$W\in\mathbb{R}^{B\times d\times m}$），每个 $b$ 是一次矩阵乘，时间 $O(Bnmd)$，可映射到批量 GEMM；若错误合并批量与特征指标，会引入跨样本的无效交互并改变语义。多张量收缩的代价依赖括号化：矩阵链可用区间动态规划在 $O(K^3)$ 找最优顺序，一般张量网络的最优收缩顺序一般是 NP-hard，实际用贪心/启发式并结合峰值内存选路径。

**张量链式法则与 VJP/JVP。** 把 $X$ 拉直为向量，映射 $F$ 的 Jacobian 维数为 $\prod\operatorname{shape}(Y)\times\prod\operatorname{shape}(X)$；实现中不显式构造，而按张量收缩计算伴随。对 $C_{ij}=\sum_kA_{ik}B_{kj}$，设 $G_{ij}=\partial\ell/\partial C_{ij}$ 与 $C$ 同形，由

$$
\partial\ell=\sum_{i,j,k}G_{ij}(\partial A_{ik}B_{kj}+A_{ik}\partial B_{kj})
$$

得

$$
\bar A_{ik}=\sum_jG_{ij}B_{kj},\qquad
\bar B_{kj}=\sum_iA_{ik}G_{ij},
$$

即 $\bar A=\texttt{einsum("ij,kj->ik", G, B)}$、$\bar B=\texttt{einsum("ik,ij->kj", A, G)}$，形状与 $A,B$ 相同；批量形式给每个指标加 $b$。这就是张量版 VJP：上游伴随与输出同形，通过与其余输入收缩得到每个输入的伴随。JVP 则给输入切向量 $dA,dB$ 按同一表达式正向收缩 $dC$。与 [矩阵求导、Jacobian 与 Hessian](unit:fnd.math.linear.matrix-calculus) 一致：反向对应 VJP（$J^\top v$），前向对应 JVP（$Jv$），只是 $J$ 按张量形状隐式作用。

**广播、reshape 与转置的伴随。** 若 $Y=X+b$ 中 $X$ 形状 $(2,3,4)$、$b$ 形状 $(4,)$，前向按右对齐扩展 $b$ 的逻辑形状，扩展轴步幅为 $0$（通常不复制）；反向需沿广播轴求和得形状 $(4,)$ 的 $\bar b$。reshape 的伴随是逆 reshape（同元素顺序）；transpose/permute 的伴随是逆置换。忽略广播归约会得到形状不匹配或重复计数。

**注意力的前向与反向。** 设 $Q,K\in\mathbb{R}^{B\times H\times L\times d_k}$、$V\in\mathbb{R}^{B\times H\times L\times d_v}$，

$$
S_{bhij}=\frac{1}{\sqrt{d_k}}\sum_{c=1}^{d_k}Q_{bhic}K_{bhjc},\qquad
P_{bhij}=\frac{e^{S_{bhij}}}{\sum_{j'=1}^Le^{S_{bhij'}}},\qquad
O_{bhid}=\sum_{j=1}^LP_{bhij}V_{bhjd}.
$$

$S,P$ 形状 $(B,H,L,L)$，softmax 沿最后一维（key 位置 $j$），误在 query 轴归一化会改变语义。设 $\bar O=\partial\ell/\partial O$，由收缩公式

$$
\bar V_{bhjd}=\sum_iP_{bhij}\bar O_{bhid},\qquad
\bar P_{bhij}=\sum_d\bar O_{bhid}V_{bhjd},
$$

即 $\bar V=P^\top\bar O$、$\bar P=\bar O V^\top$（按头/批量转置）。对 softmax 逐行求导，固定 $(b,h,i)$ 令 $p_j=P_{bhij}$、$g_j=\bar P_{bhij}$，由 $\partial p_j/\partial s_{j'}=p_j(\delta_{jj'}-p_{j'})$ 得

$$
\bar S_{bhij}=p_j\Big(g_j-\sum_{j'}p_{j'}g_{j'}\Big),
$$

即 $\bar S=P\circ(\bar P-\text{rowsum}(\bar P\odot P))$（逐行广播）。最后

$$
\bar Q_{bhic}=\frac{1}{\sqrt{d_k}}\sum_j\bar S_{bhij}K_{bhjc},\qquad
\bar K_{bhjc}=\frac{1}{\sqrt{d_k}}\sum_i\bar S_{bhij}Q_{bhic}.
$$

形状检查：$\bar S$ 与 $K$ 收缩 $j$ 得 $B\times H\times L\times d_k$，与 $Q$ 同形；$\bar K$ 同理。实现用批量 GEMM，形状是第一道正确性检查，自定义算子可用小尺寸有限差分核对。注意力权重的行随机性与低秩倾向的经验条件见 [最小二乘、PCA 与注意力矩阵](unit:fnd.math.linear.least-squares-pca)；这里只关注张量形状与反向规则。

## 算法流程：einsum 路径与 TT-SVD

```text
输入: 张量 X ∈ R^(n1×...×nK)，目标 TT 秩 r_1,...,r_{K-1}
输出: 核心 G_1,...,G_K 使 X ≈ G_1 × ... × G_K
1. C ← X
2. for k = 1, ..., K-1:
3.     将 C 重塑为 (r_{k-1}·n_k) × (n_{k+1}···n_K)，其中 r_0 = 1
4.     计算截断 SVD: C ≈ U Σ V^T，保留前 r_k 个奇异值/向量
5.     存储 G_k ← U（形状 r_{k-1}×n_k×r_k）
6.     C ← Σ V^T（形状 r_k×n_{k+1}×...×n_K）
7. G_K ← C（形状 r_{K-1}×n_K×1）
8. 返回 G_1,...,G_K
```

复杂度：每步对规模约 $(r_{k-1}n_k)\times(\prod_{j>k}n_j)$ 的矩阵做 SVD；压缩后存储从 $\prod_kn_k$ 降为 $\sum_kr_{k-1}n_kr_k$。对固定键维，TT-SVD 满足 $\|X-X_{TT}\|_F^2\le\sum_{k=1}^{K-1}\varepsilon_k^2$，$\varepsilon_k$ 为第 $k$ 步截断丢弃的奇异值平方和；增大 $r_k$ 降低误差但增加参数。稠密输入可能已占满内存，此时需流式/稀疏访问或交替最小二乘；键维接近精确秩时压缩收益消失。分解不唯一（CP 有尺度/置换歧义，TT 核心依赖展开顺序与秩选择），不能把某一组核心当作唯一“真实结构”。

**einsum 实现注意。** 表达式应显式写出批量/头维与求和指标（如 `bhqd,bhkd->bhqk`），输出顺序决定张量轴顺序；交换输出轴却忘调后续 reshape 会混淆头与序列轴。连续布局利于带宽；`transpose/permute` 只改步幅，随后的 `reshape` 可能需要隐式复制。

## 手算示例：注意力形状、mode 积与 TT 计数

**例 1：注意力形状与 FLOPs。** 取 $B=2,H=4,L=3,d_k=d_v=2$，$d_{\text{model}}=Hd_v=8$。$Q,K$ 形状 $(2,4,3,2)$、各 $48$ 个元素；$S,P$ 形状 $(2,4,3,3)$、各 $72$ 个元素；$V,O$ 形状 $(2,4,3,2)$、各 $48$ 个元素。单头 $QK^\top$ 乘加次数 $L^2d_k=18$，$PV$ 为 $L^2d_v=18$；总计 $2\cdot4\cdot(18+18)=288$ 次乘加。四头输出拼接需先把 $O$ 从 $(B,H,L,d_v)$ 置换为 $(B,L,H,d_v)$ 再 reshape 为 $(2,3,8)$；直接 reshape 会按内存顺序混杂头和序列轴。

**例 2：mode-1 积与矩阵化。** 取三阶张量 $X\in\mathbb{R}^{2\times2\times2}$，切片为

$$
X_{1::}=\begin{pmatrix}1&2\\0&1\end{pmatrix},\qquad
X_{2::}=\begin{pmatrix}3&4\\1&0\end{pmatrix}.
$$

按 $(i_2,i_3)=(1,1),(1,2),(2,1),(2,2)$ 行优先展开 mode-1：

$$
X_{(1)}=\begin{pmatrix}1&2&0&1\\3&4&1&0\end{pmatrix}\in\mathbb{R}^{2\times4}.
$$

取 $M=\begin{pmatrix}1&1\\0&1\end{pmatrix}$，则 $Y=X\times_1M$ 满足 $Y_{(1)}=MX_{(1)}$：

$$
Y_{(1)}=\begin{pmatrix}4&6&1&1\\3&4&1&0\end{pmatrix},
$$

切片为 $\begin{pmatrix}4&6\\1&1\end{pmatrix}$ 与 $\begin{pmatrix}3&4\\1&0\end{pmatrix}$。核对 $Y_{1,1,1}=\sum_{i_1}M_{1i_1}X_{i_1,1,1}=1\cdot1+1\cdot3=4$。若展开列顺序改为 $(i_3,i_2)$，左乘后再重塑必须使用同一约定，否则结果位置会错。

**例 3：TT 参数计数。** 对形状 $(4,4,4)$ 的张量，稠密参数 $64$。取键维 $r_1=r_2=2$（边界 $r_0=r_3=1$），

$$
r_0\cdot4\cdot r_1+r_1\cdot4\cdot r_2+r_2\cdot4\cdot r_3
=8+16+8=32,
$$

压缩一半；对 $(8,8,8)$ 且 $r_1=r_2=2$，稠密 $512$，TT 参数 $16+32+16=64$，压缩 $8$ 倍。CP 秩 $R=2$ 的 $(4,4,4)$ 参数为 $2(4+4+4)=24$，更少，但 CP 优化与秩判定一般是 NP-hard；TT 参数更多却可用逐次 SVD 稳定计算，适合顺序收缩。

## 变体、比较与权衡

| 分解 | 形式与参数 | 计算与唯一性 | 优点 | 局限 |
| --- | --- | --- | --- | --- |
| CP | $\sum_{r=1}^Ra_r^{(1)}\circ\cdots\circ a_r^{(K)}$；$R\sum d_k$ | 迭代优化；尺度/置换歧义，秩判定 NP-hard | 参数最省、可解释为秩-$1$ 分量和 | 最佳近似可能不存在；优化非凸 |
| Tucker/HOSVD | $G\times_1A^{(1)}\cdots\times_KA^{(K)}$；$\prod r_k+\sum d_kr_k$ | 逐 mode SVD 给初值；核心不唯一 | 各模式独立压缩，适合多模态 | 核心随阶数指数增长；非联合最优 |
| TT / MPS | $G_1[i_1]\cdots G_K[i_K]$；$\sum r_{k-1}d_kr_k$ | TT-SVD 顺序分解 | 存储线性于阶数，可按轴部分收缩 | 键维可能爆炸；依赖轴顺序 |
| 稠密张量 | $\prod_kd_k$ 元素 | 直接索引/GEMM | 无近似误差 | 高阶存储指数爆炸 |

| 操作/接口 | 形状规则 | 是否复制内存 | 反向语义与常见错误 |
| --- | --- | --- | --- |
| 广播 broadcast | 右对齐；维相等或为 1 | 通常步幅 0，不复制 | 反向对广播轴求和；忘记归约或误以为复制 |
| reshape / view | 元素总数不变，按行优先重排 | view 要求连续；reshape 可能复制 | 反向为逆 reshape；转置后 reshape 可能隐式复制或报错 |
| transpose / permute | 交换/置换轴，形状随之置换 | 只改步幅，通常不复制 | 反向为逆置换；混淆头/序列轴是常见 bug |
| einsum | 显式自由/求和指标 | 可能生成中间张量 | 反向按收缩公式；输出指标顺序错或重复输出非法 |

选择：只要求低参数与秩-$1$ 叠加且阶数不高可用 CP，但优化困难；各模式有独立结构（多模态、图像高×宽）时 Tucker 自然；高阶且需顺序收缩时 TT/MPS 更可控；普通矩阵乘直接用 BLAS/GEMM，不要硬转高阶 TT。einsum 适合原型与形状验证，生产内核需检查收缩顺序、内存布局与融合。

## 成立条件、反例与误区

1. **“张量的秩就是某个矩阵展开的秩。”** 矩阵有唯一秩与 SVD 最优低秩近似；张量有 CP 秩、Tucker 秩与 TT 秩等不同量，CP 秩可大于所有展开矩阵的秩。一般 CP 秩与最佳秩-$R$ 近似 NP-hard（[Hillar & Lim 2013](source:hillar-lim-2013)），逐 mode 截断 SVD（HOSVD）不保证全局最优，只是好的初值。
2. **“reshape 和 transpose 可以随意交换。”** transpose 只改轴顺序与步幅，reshape 按当前内存顺序合并/拆分轴；先 transpose 后 reshape 与反序通常得到不同元素排列。例 1 中 $(B,H,L,d_v)$ 不先 permute 为 $(B,L,H,d_v)$ 就 reshape 会错位；非连续张量的 `view` 报错、`reshape` 隐式复制，“没报错”不代表语义正确。
3. **“广播免费，不影响梯度。”** 前向扩展轴步幅为 0 常不复制；反向必须沿广播轴求和（如 `(2,3,4)+(4,)` 的偏置梯度形状为 `(4,)`）。忘记归约会形状错或重复计数；形状不兼容（如 `(2,3,4)+(3,)`）应显式 `unsqueeze` 或调轴，不能依赖隐式广播。
4. **“einsum 指标顺序无所谓，重复就求和。”** 自由指标决定输出轴与顺序，`ik,kj->ij` 与 `ik,kj->ji` 互为转置；输出不能重复指标；同一输入同一指标重复表示对角/迹（如 `ii->`），三次以上按库文档核对。换操作数顺序或括号化，FLOPs 与峰值内存可差数量级；einsum 字符串不规定最优收缩路径。
5. **“softmax 也是张量收缩，可以并入 einsum。”** softmax 是逐元素指数后沿指定轴归一化，是非线性运算，必须单独成步；把归一化并入线性收缩或归错轴（在 query 轴而非 key 轴）会得到语义错误矩阵。
6. **“TT 总能把高阶张量压得很小。”** 任意张量精确 TT 存在，但键维可能达到展开满秩，压缩收益消失；低秩近似依赖奇异值衰减，TT-SVD 给误差界但非对所有范数/秩约束最优。CP 分量不唯一（尺度、排列、退化），键维选择与轴顺序改变结果。
7. **“autograd 自动处理所有 reshape/view/in-place。”** 就地修改反向所需前向张量会破坏计算图，PyTorch 会报视图/原地修改错误（[PyTorch Autograd 文档](source:pytorch-autograd)）；不支持的算子或离散索引需自定义 VJP 或显式复制。形状对但不满足伴随恒等式的自定义反向规则仍会给出错误梯度。

## 前沿与开放问题

- **结构化矩阵与注意力的统一。** 2024 年同行评议工作 [Mamba-2](source:mamba2-2024)（ICML 2024）提出状态空间对偶（State Space Duality），把一类结构化状态空间模型与注意力写成同一结构化矩阵/分块收缩的两种计算方式，并给出高效 GPU 实现。张量形状与收缩顺序会影响模型族设计与可扩展性；开放问题包括长序列下不同结构族的表达力/泛化比较与混合架构边界。
- **IO 感知的注意力内核。** 2024 年 arXiv 预印本 [FlashAttention-3](source:flashattention-3) 面向 Hopper 架构，通过异步指令与 FP8 分块计算加速精确注意力，核心是不物化完整 $L\times L$ 矩阵而按块重算/累加，体现“代数等价但收缩/访存顺序不同”的工程价值。开放问题包括低精度误差与可复现性、跨硬件可移植性、以及与稀疏/结构化注意力的结合。
- **张量网络在大模型中的边界。** TT/MPS/MPO 在量子多体与科学计算中成熟（[Oseledets 2011](source:oseledets-tt-2011)），但压缩 LLM 权重/激活需面对键维增长、误差累积与硬件友好性；CP/Tucker 的一般最优分解受 NP-hard 屏障（[Hillar & Lim 2013](source:hillar-lim-2013)）。哪些层真正具有可利用的低秩结构、如何在训练中联合分解与量化仍开放；经典综述见 [Kolda & Bader 2009](source:kolda-bader-2009)。

## 自测与面试追问

1. **概念题：** 写出批量矩阵乘、$QK^\top$ 与 $PV$ 的 einsum 表达式，指出自由与求和指标。  
   *要点：* `bik,bkj->bij`（$k$ 求和）；`bhqd,bhkd->bhqk`（$d$ 求和）；`bhqk,bhkd->bhqd`（$k$ 求和）。批量/头指标必须在输出中保留，否则跨头/跨样本混叠。
2. **推导题：** 对 $C_{ij}=\sum_kA_{ik}B_{kj}$，给定 $G_{ij}=\partial\ell/\partial C_{ij}$，推导 $\bar A,\bar B$ 并检查形状。  
   *要点：* $\bar A_{ik}=\sum_jG_{ij}B_{kj}\in\mathbb{R}^{n\times d}$，$\bar B_{kj}=\sum_iA_{ik}G_{ij}\in\mathbb{R}^{d\times m}$；由 $\partial\ell=\sum_{i,j,k}G_{ij}(\partial A_{ik}B_{kj}+A_{ik}\partial B_{kj})$ 读出。
3. **计算题：** $X\in\mathbb{R}^{2\times2\times2}$ 切片为 $X_{1::}=\begin{pmatrix}1&2\\0&1\end{pmatrix}$、$X_{2::}=\begin{pmatrix}3&4\\1&0\end{pmatrix}$；按 $(i_2,i_3)$ 行优先求 $X_{(1)}$，并对 $M=\begin{pmatrix}1&1\\0&1\end{pmatrix}$ 求 $Y=X\times_1M$ 的 $Y_{1,1,1}$ 与 $Y_{(1)}$。  
   *要点：* $X_{(1)}=\begin{pmatrix}1&2&0&1\\3&4&1&0\end{pmatrix}$；$Y_{(1)}=MX_{(1)}=\begin{pmatrix}4&6&1&1\\3&4&1&0\end{pmatrix}$；$Y_{1,1,1}=1\cdot1+1\cdot3=4$。
4. **比较与设计题：** 形状 $(8,8,8)$ 的张量，稠密与键维 $r_1=r_2=2$ 的 TT 各需多少参数？为什么不能直接用矩阵 SVD 得“张量最优低秩近似”？  
   *要点：* 稠密 $512$；TT 参数 $16+32+16=64$，压缩 $8$ 倍。矩阵有 Eckart–Young 全局最优；张量 CP 秩/最佳近似一般 NP-hard，Tucker 逐 mode 截断非联合最优，TT-SVD 给可控误差界但依赖轴顺序与键维。

## 参考资料与覆盖检查

- Gilbert Strang, *Introduction to Linear Algebra*（5th ed., 2016）（[strang-la](source:strang-la)）。
- Tamara G. Kolda & Brett W. Bader, *Tensor Decompositions and Applications*（SIAM Review, 2009）（[kolda-bader-2009](source:kolda-bader-2009)）。
- Ivan V. Oseledets, *Tensor-Train Decomposition*（SIAM J. Sci. Comput., 2011）（[oseledets-tt-2011](source:oseledets-tt-2011)）。
- Christopher J. Hillar & Lek-Heng Lim, *Most Tensor Problems are NP-hard*（J. ACM, 2013）（[hillar-lim-2013](source:hillar-lim-2013)）。
- Atılım Güneş Baydin et al., *Automatic Differentiation in Machine Learning: A Survey*（JMLR, 2018）（[baydin-2018-autodiff](source:baydin-2018-autodiff)）；PyTorch Team, *PyTorch Autograd Documentation*（2025）（[pytorch-autograd](source:pytorch-autograd)）。
- Ashish Vaswani et al., *Attention Is All You Need*（NeurIPS, 2017）（[vaswani-2017](source:vaswani-2017)）；Dao & Gu, *Transformers are SSMs*（ICML 2024）（[mamba2-2024](source:mamba2-2024)）；Shah et al., *FlashAttention-3*（2024，arXiv 预印本）（[flashattention-3](source:flashattention-3)）。

**覆盖检查。** 要点① 阶、形状、索引与多线性映射见定义与例 2；② 爱因斯坦求和与批量矩阵乘见定义、推导与例 1；③ 广播、reshape/transpose 与内存连续性见推导、比较表与误区 2–3；④ 张量链式法则与 Jacobian 形状见推导与自测 2；⑤ 注意力与自动微分的形状推导及常见错误见推导、例 1、误区 4–7。边界：矩阵导数与 VJP/JVP 归 [矩阵求导、Jacobian 与 Hessian](unit:fnd.math.linear.matrix-calculus)，谱分解与低秩归 [特征值、SVD 与低秩近似](unit:fnd.math.linear.eigen-svd)，注意力低秩经验现象归 [最小二乘、PCA 与注意力矩阵](unit:fnd.math.linear.least-squares-pca)，架构机制归 [注意力机制](topic:core.arch.attention)。

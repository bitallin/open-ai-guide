---
uid: fnd.dl.pytorch.autograd
kind: unit
title: 计算图、梯度记录与反向模式微分
description: 解释 PyTorch 如何在前向执行时动态记录计算图、按拓扑逆序用 VJP 累积梯度，并区分叶子张量、detach、no_grad、推理模式、前向模式与梯度检查点。
order: 2
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

反向传播的链式法则在 [神经网络与反向传播](topic:fnd.dl.neural) 中已经推导过：给定标量损失和参数化计算，梯度就是链式法则沿计算路径的乘积与求和。但当我们写下 `loss.backward()` 时，框架究竟做了什么？为什么同一段 Python 代码每次迭代会生成不同的图？为什么一个参数在模型中用了两次，梯度会自动相加，而多次调用 `backward()` 后梯度又会翻倍？为什么验证时只调用 `model.eval()` 并不等于关闭梯度？为什么显存会在反向传播前突然不够用，甚至在 `backward()` 之后依然不释放？

这些问题不是链式法则本身，而是**自动微分的执行语义**：程序中的哪些运算被记录、记录哪些中间值、在什么顺序执行反向函数、梯度累积到哪个张量、何时释放保存的状态、以及如何在不建图的情况下执行同一段代码。它们决定了一个训练程序是否正确、是否省显存、是否能做高阶导或前向模式求导，也决定了编译器和检查点工具能在哪里介入。本单元结束时，你应能

- 把一段前向 Python 代码展开成计算 DAG，指出节点、边、叶子张量、`grad_fn` 与保存的张量；
- 从链式法则出发推导反向模式的向量—Jacobian 积（VJP）与 fan-out 梯度累积，并证明拓扑逆序执行的正确性；
- 比较反向模式与前向模式的复杂度，判断多输入多输出时该用 VJP 还是 JVP；
- 准确区分 `detach()`、`torch.no_grad()`、`torch.inference_mode()`、`.requires_grad_(False)` 与 `eval()` 的语义；
- 解释梯度检查点、`saved_tensors_hooks`、hook 与高阶导（`create_graph`）的机制与代价，并知道何时用 `torch.autograd.grad` 而非 `backward()`。

本单元刻意不重复反向传播的逐层公式与激活函数导数，也不重复动态图框架的整体设计（见 [PyTorch 主题页](topic:fnd.dl.pytorch)）；它聚焦“框架把微分变成可执行调度”的部分。张量存储与视图语义是前提，见 [张量、广播与设备管理](unit:fnd.dl.pytorch.tensors)；矩阵求导与 VJP/JVP 的形状约定见 [矩阵求导、Jacobian 与 Hessian](unit:fnd.math.linear.matrix-calculus)；训练循环中的 `zero_grad`/优化器状态见 [nn.Module、损失与优化器](unit:fnd.dl.pytorch.modules-optim)。

## 先修与直觉

先修包括：标量链式法则与 Jacobian 矩阵的概念；能写出两层 MLP 的梯度传播（[计算图与反向传播](unit:fnd.dl.neural.backprop)）；熟悉张量形状相乘的规则。若对“反向模式计算的是 $J^\top v$ 还是 $Jv$”有疑问，请先回看 [矩阵求导、Jacobian 与 Hessian](unit:fnd.math.linear.matrix-calculus)：反向模式是向量—Jacobian 积（VJP），前向模式是 Jacobian—向量积（JVP），二者一个是行向量乘 Jacobian，一个是 Jacobian 乘列向量。

<figure class="theory-figure">
<svg viewBox="0 0 760 270" role="img" aria-labelledby="dag-title dag-desc" xmlns="http://www.w3.org/2000/svg">
<title id="dag-title">动态计算图与前向、反向流</title>
<desc id="dag-desc">输入 x、y 经过乘法得到 u，x 经过平方得到 v，u 与 v 相加得到 z，再经过 sin 得到损失 L。反向时从 L 的种子梯度 1 出发，沿拓扑逆序先到 z，再分别到 u 与 v，最后在 x 处把沿乘法与平方两条路径的梯度相加，y 只接收乘法路径的梯度。</desc>
<defs>
<marker id="dag-fwd" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker>
<marker id="dag-bwd" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#b04a3b"/></marker>
</defs>
<g font-family="sans-serif" font-size="13" fill="#152234" text-anchor="middle">
<circle cx="60" cy="70" r="26" fill="#eef4f2" stroke="#057465"/><text x="60" y="75">x</text>
<circle cx="60" cy="200" r="26" fill="#eef4f2" stroke="#057465"/><text x="60" y="205">y</text>
<circle cx="210" cy="110" r="26" fill="#f6f1e7" stroke="#8a6a2f"/><text x="210" y="115">u=xy</text>
<circle cx="210" cy="220" r="26" fill="#f6f1e7" stroke="#8a6a2f"/><text x="210" y="225">v=x²</text>
<circle cx="380" cy="165" r="26" fill="#f6f1e7" stroke="#8a6a2f"/><text x="380" y="170">z=u+v</text>
<circle cx="540" cy="165" r="32" fill="#fbebe7" stroke="#b04a3b"/><text x="540" y="170">L=sin z</text>
<circle cx="690" cy="165" r="24" fill="#fbebe7" stroke="#b04a3b"/><text x="690" y="170">1</text>
</g>
<g stroke="#586779" stroke-width="1.6" fill="none" marker-end="url(#dag-fwd)">
<path d="M85 60 C130 65, 160 90, 186 104"/>
<path d="M84 205 C130 195, 160 152, 186 128"/>
<path d="M84 80 C120 110, 150 190, 186 214"/>
<path d="M235 116 C280 130, 320 148, 356 160"/>
<path d="M235 214 C285 205, 330 185, 358 176"/>
<path d="M406 165 H502"/>
<path d="M572 165 H664"/>
</g>
<g stroke="#b04a3b" stroke-width="1.6" fill="none" stroke-dasharray="6 4" marker-end="url(#dag-bwd)">
<path d="M664 180 C610 198, 470 200, 398 180"/>
<path d="M362 184 C300 210, 250 220, 236 218"/>
<path d="M362 148 C300 125, 250 112, 236 110"/>
<path d="M186 130 C130 155, 100 185, 82 198"/>
<path d="M186 104 C130 90, 100 80, 84 72"/>
</g>
<text x="380" y="250" fill="#586779" font-size="12">实线：前向记录；虚线：反向 VJP（从标量种子 1 开始）。x 处两条路径的梯度相加。</text>
<text x="140" y="42" fill="#586779" font-size="11">fan-out：x 被使用两次</text>
</svg>
<figcaption>

图 1：函数 $u=xy$、$v=x^2$、$z=u+v$、$L=\sin z$ 的计算图。前向保存乘法因子与加法输出；反向按 $L\to z\to\{u,v\}\to\{x,y\}$ 的拓扑逆序进行，fan-out 节点 $x$ 累积两条路径的 VJP。

</figcaption>
</figure>

直觉可以概括为“**前向算值并留线索，反向倒着算梯度并汇总**”。前向每执行一个可微算子，就记录一个节点，保存反向公式所需的少量张量；反向从标量损失出发，把每个节点的局部导数作用到上游梯度上，产生传给输入节点的梯度。这个直觉的适用边界是：只有在 `requires_grad` 传播到输出的区域才记录；控制流按实际执行路径展开（动态图）；高阶导和原地修改会突破“局部导数只需前向数值”的简化假设；不保存中间值就必须重计算（检查点），是在时间与显存间做交换。

## 严格定义、符号与假设

**定义（计算图与动态图）。** 一次前向执行记录的计算图是有向无环图 $G=(V,E)$，节点是张量或作用于张量的函数，边表示数据依赖。对每个参与求导的运算 $y=f(x_1,\dots,x_k;\theta)$，图中保存一个反向节点（`grad_fn`），它持有对输入张量的引用或保存的前向值，以及局部导数映射。**动态图**指图在前向执行过程中按实际控制流逐次构建，执行结束后可立即反向，下一次迭代可因分支或数据不同而构造不同的图。

**定义（叶子张量、requires_grad 与梯度）。** 若张量 $x$ 没有 `grad_fn`（不是由前向运算产生），则它是叶子张量（leaf）。对浮点张量设置 `requires_grad=True` 表示需要计算关于它的梯度；若 $y=f(x)$ 且至少一个输入需要梯度且 $f$ 可微，则 $y.\text{requires\_grad}=True$ 且 $y.\text{grad\_fn}$ 指向 $f$ 的反向节点。对标量损失 $L$，调用 `L.backward()` 会在需要梯度的叶子上累积梯度：

$$
\Delta x.\text{grad} \mathrel{+}= \frac{\partial L}{\partial x},
\qquad x.\text{grad} \leftarrow x.\text{grad} + \Delta x.\text{grad},
$$

初始 `grad` 为 `None`。注意 `grad` 的形状与 $x$ 相同，dtype 通常为浮点类型且累积在叶子张量上；中间张量默认不保留 `.grad`（可用 `retain_grad()` 显式保留）。

**定义（VJP 与 JVP）。** 设 $f:\mathbb{R}^n\to\mathbb{R}^m$ 可微，在点 $x$ 的 Jacobian $J=\partial f/\partial x\in\mathbb{R}^{m\times n}$。对向量 $v\in\mathbb{R}^n$，**Jacobian—向量积（JVP）** 为 $Jv\in\mathbb{R}^m$；对余切向量（upstream gradient）$u\in\mathbb{R}^m$，**向量—Jacobian 积（VJP）** 为

$$
\operatorname{VJP}_f(u,x) = J^\top u \in \mathbb{R}^n,
\qquad (J^\top u)_i = \sum_{j=1}^{m} u_j \frac{\partial f_j}{\partial x_i}.
$$

反向模式对每个输出分量广播一个种子 $u$（标量损失只有 $m=1$，种子为 1），把 $J^\top u$ 沿链式法则传回；前向模式传播 $Jv$。二次型、Hessian-向量积可通过“反向再反向”或“前向套反向”构造，但每次仍只计算一个向量方向的乘积，不显式构造完整 $m\times n$ 矩阵。

**假设与约定。** ① 讨论的函数在记录点处足够可微，框架使用数值次梯度处理 ReLU、`abs`、`max` 等不可微点的默认选择（例如 ReLU 在 0 处梯度通常取 0）；② 反向模式默认输出是可微标量；若输出是向量，`backward(gradient=u)` 必须提供同形上游梯度 $u$；③ 浮点舍入使“数学梯度”与“实现梯度”存在误差，比较时需用相对/绝对容差；④ `retain_graph`/释放行为是 PyTorch 语义，不同框架（如函数式变换的 JAX）可能在实现上不同；⑤ 反向模式不计算 Hessian 等高阶量，除非显式启用高阶图（`create_graph=True`）或使用相应 transform。

## 推导与机制

### 1. 从标量链式法则到 DAG 上的 VJP 调度

考虑复合函数 $L = f_m(\dots f_2(f_1(x))\dots)$，其中每个 $f_k$ 可微，$L$ 为标量。记中间量 $a_0=x$，$a_k=f_k(a_{k-1})$，局部 Jacobian $J_k=\partial a_k/\partial a_{k-1}$。链式法则给出

$$
\frac{\partial L}{\partial a_0}
= J_1^\top J_2^\top \cdots J_m^\top \frac{\partial L}{\partial a_m}.
$$

这里 $\partial L/\partial a_m=1$ 是标量种子。反向模式不构造 $J=J_m\cdots J_1$，而是从右向左逐个应用 $J_k^\top$。对一般 DAG，一个节点 $v$ 的输出被多个下游节点 $w\in\operatorname{children}(v)$ 使用；因为 $L$ 对 $v$ 的依赖是各路径的和，故

$$
\bar v = \frac{\partial L}{\partial v} = \sum_{w\in\operatorname{children}(v)} J_{w\leftarrow v}^\top \bar w,
$$

其中 $\bar w=\partial L/\partial w$ 是已算出的上游梯度。VJP 沿边回传并在节点处**累加**，这正是 fan-out 节点必须求和的原因。

### 2. 拓扑逆序为什么正确

将图 $G$ 的节点按拓扑序排列：若存在边 $v\to w$，则 $v$ 排在 $w$ 之前。前向执行正是拓扑序的一个实例，因为每个节点只依赖已计算的输入。反向需要先知道所有消费者 $w$（它们使用 $v$ 的值或反向节点）对 $v$ 的梯度贡献，再把总和传给 $v$ 的输入。若按拓扑序的**逆序**处理节点，则当处理 $v$ 时，所有有边 $v\to w$ 的 $w$ 已在 $v$ 之前处理完，故 $\bar v$ 已完整；此时计算 $v$ 的反向函数，把 VJP 累加到各输入。归纳基础是：损失节点没有消费者，其上游梯度为种子 1。归纳步由上述累加公式保证。实现上，引擎为每个节点维护“还有多少未完成的下游贡献”的计数（入边/依赖计数），计数归零才入队执行，等价于 Kahn 拓扑排序的逆过程。这也解释了两个现象：某些图若有环或原地修改破坏依赖会报错；多次 `backward()` 需要重新执行或保留被释放的状态，否则没有足够的保存值。

### 3. 叶子、非叶子、梯度累积与图释放

`L.backward()` 默认只把梯度写入**叶子张量**的 `.grad`，因为优化器只持有参数的引用；非叶子张量的 `.grad` 默认不保留（若需要可 `x.retain_grad()`）。梯度采用“累加”而不是“覆盖”，目的是支持梯度累积与多损失求和：若一次迭代调用两次 `backward()` 而没有清零，梯度会变为两次之和。训练循环因此需要 `optimizer.zero_grad()`（或 `set_to_none=True`）；同样的机制使得 `loss = loss1 + loss2; loss.backward()` 与分别 `backward()` 等价（在线性区域内）。

图释放是另一条重要语义：为了节省显存，反向执行完一个节点后通常会释放其保存的前向张量，非叶子节点的中间图也随之销毁。若对同一图第二次调用 `backward()`，除非 `retain_graph=True` 保留了这些保存值，否则会报 “Trying to backward through the graph a second time”。`retain_graph=True` 的代价是显存峰值上升；更推荐用 `torch.autograd.grad` 一次返回多个输入的梯度，或在循环中把多个损失合并成一个标量再反传。

### 4. 前向模式与反向模式的代价对比

设前向一次求值的时间为 $C_f$，反向一次 VJP 的代价约为 $c C_f$（经验上通常为 2–3 倍前向，具体取决于算子与是否保存/重计算）；前向一次 JVP 的代价通常也是几倍于标量前向。对 $f:\mathbb{R}^n\to\mathbb{R}^m$：

- 反向模式计算完整 Jacobian 需要 $m$ 次 VJP（每个输出分量一个种子），总时间约 $O(m C_f)$，但若只需**标量损失**（$m=1$，如神经网络训练），只需 1 次反向，与输入维度 $n$ 无关——这是神经网络训练可行性的关键。
- 前向模式计算完整 Jacobian 需要 $n$ 次 JVP（每个输入方向一个种子），总时间约 $O(n C_f)$；若 $n\ll m$（例如少输入多输出、Jacobian 行乘积、每层局部 Jacobian 检查），前向模式更划算。
- 两者都需要存储中间量或重计算：反向模式通常保存前向中间激活（显存 $O(S_{\text{act}})$（$S_{\text{act}}$ 为激活大小）），前向模式可边算边传播方向导数，额外显存较小，适合需要大量输出方向或显存极紧的场景。
- 有限差分 $(\partial f/\partial x_i)\approx (f(x+\epsilon e_i)-f(x-\epsilon e_i))/(2\epsilon)$ 需要 $2n$ 次前向、存在截断与舍入误差，仅适合梯度检查的小规模验证，不适合训练。

| 方法 | 每步计算量 | 得到的方向 | 显存 | 适用场景 |
| --- | --- | --- | --- | --- |
| 反向模式（VJP） | 每次约 2–3× 前向，计算 $J^\top u$ | 标量损失对全部 $n$ 个输入的梯度，1 次反传 | 保存前向激活，$O(S_{\text{act}})$ | 神经网络训练（$m=1$，$n$ 很大） |
| 前向模式（JVP） | 每个方向约 1–2× 前向，计算 $Jv$ | 一个输入方向上的输出变化，需 $n$ 次才得完整 Jacobian | 额外存储少 | $n$ 小、$m$ 大、Hessian-向量积、雅可比检查 |
| 有限差分 | $2n$ 次前向 | 近似偏导 | 少 | 小规模梯度检查、黑盒函数 |
| 反向再反向（HVP） | 约 4–6× 前向 | $Hv$（对选定 $v$ 的二阶方向导） | 需保留一阶反传图 | 二阶优化、曲率诊断 |

### 5. detach、no_grad 与 inference_mode 的语义

三个工具常被混用，但目的与效果不同：

- `x.detach()` 返回一个**共享同一存储**但脱离当前计算图的新张量：`requires_grad=False`，没有 `grad_fn`。此后对它的运算不会回传到原图；它仍是普通张量，可在之后重新参与新的图（例如把目标值或缓存值 detached 后作为常量）。由于共享存储，对原张量或 detached 张量的原地修改互相可见，可能触发原图的版本计数错误；需要数值快照时用 `detach().clone()`。
- `with torch.no_grad():` 在作用域内**不记录新运算**，因此省去保存张量与建图开销；但它不改变已存在张量的 `requires_grad` 属性，也不禁止原地修改。适合参数更新、评估与推理计算（但评估还要调用 `model.eval()` 切换 Dropout/BatchNorm 行为）。
- `with torch.inference_mode():` 比 `no_grad` 更强：禁止自动微分记录，并关闭版本计数等跟踪开销，得到的“推理张量”不能再被保存用于后续 `backward()`（若之后需要在图中使用会报错或需要 `clone()`）。它适合纯推理与部署路径，性能最好但语义限制最严。
- `x.requires_grad_(False)` 直接修改张量属性（对叶子有效），并不清空已有图；`model.eval()` 只是递归设置模块的 `training` 标志，不影响梯度记录，二者都不是关闭梯度的开关。

### 6. 保存张量、hook 与梯度检查点

反向节点需要前向值。框架用 `saved_tensors_hooks(pack_hook, unpack_hook)` 允许在保存/恢复时介入：可以把保存张量转到 CPU 或低精度压缩，也可以记录哪些张量被保存用于显存分析。张量或模块上的 hook（`register_hook`、`register_full_backward_hook`）允许在不修改前向代码的情况下检查或修改梯度，但 hook 会增加 Python 开销，且在编译或 checkpoint 中可能不被捕获，训练热路径应谨慎使用。

**梯度检查点（activation checkpointing）** 用重计算换显存：前向只保存每段的输入，不保存段内所有中间激活；反向到某段时先用保存的输入重算该段前向，再计算反向并释放。设 $n$ 层网络每层激活大小为 $a$。朴素反向保存全部激活需 $O(na)$ 显存。把 $n$ 层分成 $k$ 段、每段约 $n/k$ 层，只保存 $k$ 个段输入（$O(ka)$），反向处理某段时重算最多 $n/k$ 层激活（$O((n/k)a)$ 峰值），总峰值约 $O((k+n/k)a)$。取 $k\approx\sqrt n$ 得 $O(\sqrt n\,a)$ 显存，时间增加约一次前向（忽略段内开销）。经典分析见 [Training Deep Nets with Sublinear Memory Cost](source:sublinear-memory)（2016），面向 Transformer 的选择性激活重计算见 [Reducing Activation Recomputation in Large Transformer Models](source:selective-activation-recompute)（2022/MLSys 2023）。检查点的边界是：随机算子（Dropout）重算时随机数必须一致或接受重采样差异；BatchNorm 的批次统计若在重算中变化会影响结果；计算换显存只在显存瓶颈而非算力瓶颈时有益。

### 7. 高阶导与 `create_graph`

`backward(create_graph=True)` 会保留反向计算本身的图，使梯度成为可再次求导的张量。例如对 $f(x)=x^3$，一次反传得 $g=3x^2$，若 `create_graph=True`，则对 $g$ 再调用 `backward()` 得 $6x$。不启用 `create_graph` 时，反向过程在 `no_grad` 语义下执行，得到的是普通数值。高阶导的代价是保留更多中间量并可能显著增加时间与显存；Hessian-向量积可用两次反向（reverse-over-reverse），但在很多情况下 forward-over-reverse（先反向得梯度函数，再对其做 JVP）更省内存且数值稳定，PyTorch 的 `torch.func` 变换提供了此类组合接口（见 [PyTorch Autograd 文档](source:pytorch-autograd)）。注意：非平滑算子、原地操作、部分自定义反向函数可能不支持或不正确支持二阶导。

### 8. 自定义反向与梯度检查

自定义 `torch.autograd.Function` 需要同时实现 `forward` 与 `backward`，`backward` 必须返回与输入数量相同的梯度（暂不需要梯度的返回 `None`）。正确性常用数值梯度检查：在 float64 下取 $\epsilon\approx10^{-6}$，比较

$$
\delta_i=\frac{L(x+\epsilon e_i)-L(x-\epsilon e_i)}{2\epsilon}
\quad\text{and}\quad
g_i=\frac{\partial L}{\partial x_i},
$$

用相对误差 $\|g-\delta\|_2/(\|g\|_2+\|\delta\|_2+\varepsilon)$ 判断，注意 ReLU/最大值等不可微点附近与混合精度下有限差分不可靠。检查应关闭 Dropout 等随机层或固定随机种子。

## 算法流程与复杂度

反向引擎的调度可概括为以下伪代码（忽略具体内存管理与并发）：

```text
输入: 标量输出 L，种子梯度 g_L = 1（或向量输出 L 与同形上游梯度）
1. 若 L.requires_grad == False: 报错或无事发生
2. 从 L 的 grad_fn 出发做拓扑排序，得到逆序待处理节点列表 nodes_rev
   （或按依赖计数：每个节点等待其所有下游节点的贡献）
3. 对每个节点 v 初始化 adj[v] = 0（上游梯度累加器）
4. adj[L] ← g_L
5. for v in nodes_rev:
       g = adj[v]                       # 该节点的总上游梯度已完整
       if v 是叶子且 requires_grad:
           v.grad ← (v.grad 或 0) + g   # 默认累加
       for (u, vjp_fn, saved) in v.inputs:
           contrib = vjp_fn(g, saved)   # 计算 J_{v←u}^T g
           adj[u] ← adj[u] + contrib    # fan-out 累加
           if v 执行完毕且无其他引用: 释放 saved
6. 若 retain_graph=False: 按引用计数释放图与保存张量
```

当需要多个输入的梯度但不想把梯度写进叶子 `.grad` 时，`torch.autograd.grad(L, inputs, retain_graph=..., create_graph=...)` 返回一组张量，语义更接近“求 $\partial L/\partial \text{inputs}$”而不污染 `.grad`。对同一图多次求不同输出的梯度，`retain_graph=True` 可以复用前向保存值，但显存峰值更高；合并成标量损失通常更省。

**复杂度。** 前向每个算子时间 $O(N_{\text{out}}\cdot c_{\text{local}})$（输出元素数乘以局部代价），反向每个节点的 VJP 通常与其前向同阶，总时间约为前向的 $c$ 倍（常见 2–3 倍，检查点重算则更高），空间为保存的前向激活与反向临时量之和。广播的 fan-out 归约、矩阵乘的转置乘法等都包含在局部 VJP 内；高阶导每增加一阶通常会再乘以一个常数倍的前向代价（具体依赖算子），且显存显著上升。

| 操作 | 效果 | 额外时间 | 额外显存 | 典型用途 |
| --- | --- | --- | --- | --- |
| `loss.backward()` | 累积梯度到叶子 `.grad` | 一次反向 | 保存前向激活 | 训练循环 |
| `torch.autograd.grad(loss, inputs)` | 返回指定输入的梯度，不写 `.grad` | 一次反向 | 同上 | 多个输入/高阶导/元学习 |
| `retain_graph=True` | 保留保存张量供再次反传 | 无/略增 | 显著增加 | 多次反传或共享子图 |
| `create_graph=True` | 反向过程可再求导 | 增加 | 显著增加 | Hessian、惩罚项梯度 |
| 梯度检查点 | 不保存段内激活、反传时重算 | 约 +1 次前向 | 从 $O(n)$ 降到 $O(\sqrt n)$（分 $k$ 段时 $O(k+n/k)$） | 大模型训练 |
| `saved_tensors_hooks` | 自定义保存/恢复（压缩、转 CPU） | 取决于 hook | 取决于策略 | 显存优化、调试 |
| 前向模式 JVP | 计算 $Jv$ | 约与一次 JVP 同阶 | 低 | 少输入多输出、HVP |

## 手算示例

**例 1（fan-out 与拓扑逆序）。** 设

$$
u = xy,\qquad v = x^2,\qquad z = u+v,\qquad L=\sin z,
$$

取 $x=2,y=3$。前向：$u=6$，$v=4$，$z=10$，$L=\sin 10\approx-0.5440$。反向种子 $\bar L=1$。按逆拓扑序：$L\to z\to\{u,v\}\to\{x,y\}$。

第一步对 $L=\sin z$：

$$
\bar z = \cos 10\cdot \bar L \approx -0.83907.
$$

第二步对 $z=u+v$：$\bar u=\bar z$，$\bar v=\bar z$。第三步分别对 $u=xy$ 与 $v=x^2$：

$$
\bar x^{(u)} = y\bar u = 3\times(-0.83907)\approx-2.5172,\qquad
\bar y = x\bar u = 2\times(-0.83907)\approx-1.67814,
$$
$$
\bar x^{(v)} = 2x\bar v = 4\times(-0.83907)\approx-3.3563.
$$

$x$ 被两条路径使用，在 $x$ 处累加：

$$
\bar x = \bar x^{(u)}+\bar x^{(v)} \approx -5.8735
= \cos 10\,(y+2x)=\cos 10\,(3+4).
$$

校验：直接对 $L=\sin(xy+x^2)$ 求导，$\partial L/\partial x=\cos(xy+x^2)(y+2x)$；在 $(2,3)$ 处为 $\cos10\times7\approx-5.8735$。若反向没有在 $x$ 处累加而只保留后写入的值，结果会错成 $-3.3563$ 或 $-2.5172$。

**例 2（VJP 与 JVP 不是同一个东西）。** 设 $f(x_1,x_2)=(x_1x_2,\ x_1+x_2^2)$，在 $x=(2,3)$ 处

$$
J=\begin{pmatrix}\partial f_1/\partial x_1 & \partial f_1/\partial x_2\\
\partial f_2/\partial x_1 & \partial f_2/\partial x_2\end{pmatrix}
=\begin{pmatrix}x_2 & x_1\\ 1 & 2x_2\end{pmatrix}
=\begin{pmatrix}3&2\\1&6\end{pmatrix}.
$$

前向模式取方向 $v=(1,0)^\top$，JVP 为

$$
Jv=\begin{pmatrix}3\\1\end{pmatrix};
$$

它回答“$x_1$ 增加一点、$x_2$ 不变时，两个输出各变化多少”。反向模式取上游余切 $u=(1,2)^\top$（即标量 $L=u^\top f$ 的梯度种子），VJP 为

$$
J^\top u=\begin{pmatrix}3&1\\2&6\end{pmatrix}\begin{pmatrix}1\\2\end{pmatrix}
=\begin{pmatrix}5\\14\end{pmatrix}.
$$

它回答“两个输出分别按权重 1 和 2 相加后，对每个输入的梯度是多少”。核对标量 $L=f_1+2f_2=x_1x_2+2x_1+2x_2^2$：$\partial L/\partial x_1=x_2+2=5$，$\partial L/\partial x_2=x_1+4x_2=2+12=14$，一致。一次 VJP 只需要一次反向就得到 $n=2$ 个输入的梯度；若用前向模式求同样这两个偏导，需要对两个输入方向各做一次 JVP（$n=2$ 次）；当输入维度为十亿参数而输出是标量时，反向模式的这一优势是决定性的。

**例 3（梯度累积与 `autograd.grad`）。** 设标量参数 $\theta=0.5$，损失 $L(\theta)=\theta^2+2\theta$。解析梯度 $L'(\theta)=2\theta+2=3$。第一次 `L.backward()` 后 $\theta.\text{grad}=3$；若以 `L.backward(retain_graph=True)` 在同一图上再反传一次，梯度累积为 $6$；更常见的情形是每次迭代重新前向后忘记清零，于是新梯度继续加到旧 `.grad` 上。若改在独立的一次前向中调用 `torch.autograd.grad(L, theta)`，它返回张量 `3` 而不改变 $\theta.\text{grad}$。在训练循环里，这对应“梯度累积”技巧：把 $K$ 个小批的损失各除 $K$ 后依次反传，梯度在 `.grad` 中累加为平均，最后只做一次 `optimizer.step()` 与 `zero_grad()`；若直接累加而不除 $K$，有效步长会放大 $K$ 倍。梯度累积的等价条件与批归一化差异在 [从最小实现理解训练到生成](unit:fnd.dl.pytorch.minimal-gpt) 中展开。

**例 4（检查点的显存核算）。** 设模型有 $n=100$ 层，每层激活占 1 个单位，朴素训练保存全部激活需 100 单位。若分成 $k=10$ 段，每段 10 层，只保存 10 个段边界输入（10 单位）；反向处理一段时重算该段前向，峰值额外需 10 单位（加当前段输入），故峰值约 20 单位。相较 100 单位降至约 $2\sqrt n=20$ 单位，代价是反向阶段多算一次前向。这个例子忽略了参数、梯度与优化器状态（见单元 3），实际显存配比需整体核算。

## 变体与对比

| 机制 | 是否记录新图 | 是否允许原图反传 | 是否共享存储 | 典型用途与注意点 |
| --- | --- | --- | --- | --- |
| 正常运算 | 是 | 是 | — | 训练前向；需保存激活 |
| `detach()` | 否（新张量无 `grad_fn`） | 原图仍可反传，但经 detached 的路径断流 | 是 | 截断梯度、构造目标；原地改会影响原张量 |
| `torch.no_grad()` | 否 | 作用域内新算结果不连图 | — | 参数更新、验证、评估；不改变 `model.training` |
| `torch.inference_mode()` | 否，且关闭版本跟踪 | 作用域内推理张量不能参与后续反传 | — | 部署推理；性能更好但限制更强 |
| `model.eval()` | 不涉及 | 不影响是否建图 | — | 只切换 Dropout/BN 行为；推理仍需配合 `no_grad` |
| `retain_graph=True` | 不额外建图 | 允许再次反传 | — | 多次反传/共享子图；显存不释放 |
| `create_graph=True` | 反向过程建图 | 可对梯度再次求导 | — | 高阶导、惩罚项；显存与时间增加 |
| `saved_tensors_hooks` | 不改变图的数学 | — | — | 重算/offload/压缩保存值；hook 必须可逆 |

**与静态图/函数式自动微分的比较。** 命令式动态图（PyTorch）用 Python 控制流天然支持变长、递归与条件分支，调试直观，但每次迭代要重新解释与调度，且图随数据变化；静态图先构图再优化，便于全局融合与部署，但动态控制流需要额外机制。函数式框架（如 JAX）把 `grad`、`jvp`、`vjp`、`jit` 做成可组合变换，对纯函数求导并借助 XLA 编译（[JAX 文档](source:jax-docs)），与之相比 PyTorch 保留可变状态与命令式对象，通过 `torch.compile` 在运行时捕获图（[torch.compile 文档](source:pytorch-compile)）。两种路线没有绝对优劣：动态图在图结构随样本变化、调试交互和自定义状态时更直接；编译路线在稳定图结构、算子融合和跨设备优化上收益更大。自动微分的完整家族与历史梳理见 [Baydin 等, 2018](source:baydin-2018-autodiff)。

## 误区、反例与边界

1. **“反向模式计算的是 Jacobian—向量积（$Jv$）。”** 错。反向模式计算向量—Jacobian 积 $J^\top u$（VJP）；只有一维输出时两者形式相近，但一般多输出时方向相反。前向模式计算 JVP。这个术语混淆会导致把“需要 $n$ 次前向”与“需要 $m$ 次反向”的复杂度判断颠倒。
2. **“每次 `backward()` 会自动把梯度清零。”** 错。梯度默认累加。忘记 `zero_grad()` 会让梯度不断累积、有效步长随迭代步数增长而失控；反过来，有意利用累加做梯度累积时，必须在正确位置清零且正确缩放损失。
3. **“`model.eval()` 等价于关闭梯度。”** 错。`eval()` 只改变 Dropout/BatchNorm 等模块的行为；若不配合 `no_grad()`/`inference_mode()`，验证仍会建图并占用显存。反过来，`no_grad()` 不会把 Dropout 关掉，验证时只加 `no_grad` 仍会得到随机输出。
4. **“非叶子张量也有 `.grad`，可以直接读。”** 默认没有；`y = x*2` 中 `y.grad` 是 `None`。需要时 `y.retain_grad()`，或者直接对 $x$ 求梯度；不应依赖读取中间梯度来做常规训练。
5. **“`retain_graph=True` 没有代价。”** 它阻止保存张量被释放，可能使显存随反传次数线性增长或长期保持峰值；多次反传优先考虑把损失合并、用 `autograd.grad` 一次性返回，或确认只在调试时使用。
6. **“原地修改只要数值没变就安全。”** 版本计数检查的是“是否被修改过”，即使写入相同值也会增加版本并可能报错；而且原地修改可能改变共享存储上的其他视图。安全写法见单元 1 的对比表。
7. **“`with torch.no_grad()` 里计算的结果可以拿来继续求导。”** 作用域内结果 `requires_grad=False` 且无 `grad_fn`，不能回传；如果只想冻结某段参数而保留输出到后续图的连接，应使用 `detach()` 或在参数上设置 `requires_grad=False`，而不是把所有运算放进 `no_grad()`。
8. **“梯度检查可以用 float32/FP16 的有限差分代替反向模式来验证。”** 有限差分在小规模、float64、平滑函数上可用于检查；在 FP16 下舍入误差会淹没差商，在 ReLU 拐点、max/argmax 等不可微点也会给出误导结果。反向模式的实现错误与数值病态需要分开排查。
9. **“扩散/Transformer 中所有参数都必须建图。”** 冻结参数、目标网络、EMA 权重、缓存键值通常不需要梯度；用 `requires_grad=False` 或 `no_grad()` 可减少图与显存。但注意 `requires_grad=False` 的参数若仍在优化器参数组中会被跳过，需同时管理优化器参数组。
10. **“检查点（重计算）没有语义副作用。”** 对 Dropout、BatchNorm、数据依赖的随机操作，重算可能产生不同随机流或批次统计；需要固定 RNG 状态或使用支持确定性重计算的实现，否则前向与重算不一致会污染梯度。

## 前沿与开放问题

自动微分本身是成熟技术，但在“动态图 + 编译 + 大规模显存”组合下仍有活跃问题。以下只列已核验来源：

- **函数式变换与可组合微分。** PyTorch 官方文档持续扩充 `torch.autograd` 与 `torch.func` 变换（`grad`、`vjp`、`jvp`、`vmap`）以及 `saved_tensors_hooks` 的语义（[PyTorch Autograd 文档](source:pytorch-autograd)，2025）；JAX 文档给出函数式 `grad`/`jvp`/`vjp` 与 XLA 编译的组合方式（[JAX 文档](source:jax-docs)，2025）。开放问题包括：高阶导、自定义反向与随机控制流在变换与编译组合下如何保持一致性；`vmap` 与性能优化、异常/调试信息保留之间的权衡。
- **图捕获与反向编译。** `torch.compile` 文档描述了图捕获、AOT 自动微分、后端代码生成以及图断点/动态形状的处理（[torch.compile 文档](source:pytorch-compile)，2025）。当反向图被整体捕获后，可以跨算子融合与规划内存，但保存张量、hook、数据依赖分支和自定义 `Function` 可能造成图断点或回退到 eager。开放问题：如何在不牺牲可调试性和语义的前提下编译包含复杂控制流、随机数与原地更新的反向图；动态形状与重编译的自动管理。
- **激活显存与重计算策略。** 从 [Training Deep Nets with Sublinear Memory Cost](source:sublinear-memory) 的分段检查点到 [Reducing Activation Recomputation in Large Transformer Models](source:selective-activation-recompute) 的选择性重计算，核心都是在时间—显存曲线（Pareto 前沿）上选点；Transformer 的序列并行、FlashAttention 的 IO 感知分块反向重计算与检查点组合（[FlashAttention-3](source:flashattention-3)，2024，预印本）让“哪些激活重算、哪些保留”成为模型与内核共同设计的问题。开放问题：自动求解给定显存预算下的最优重计算/offload 策略，以及对训练稳定性与数值一致性的影响。
- **精确性与低精度反向。** 混合精度下的梯度缩放、溢出跳过与低精度反向（见单元 4）改变了“VJP 精确计算”的假设；[Scaling Laws for Precision](source:precision-scaling-2024)（2024，预印本）研究低精度误差随规模累积。如何在低精度下保持梯度累积、检查点重算与二阶导的数值一致，仍是工程与理论交叉的开放问题。

## 自测与面试追问

以下为自测，不是企业真题；先独立作答再看要点。

1. **概念题**：`y = x**2` 中 $x$ 是叶子且 `requires_grad=True`，$y$ 的 `grad_fn` 是什么？调用 `y.sum().backward()` 后 `y.grad` 与 `x.grad` 分别是什么？  
   *要点*：`y` 由幂运算产生，非叶子，`grad_fn` 指向幂的反向节点；`y.grad` 默认 `None`（除非 `retain_grad()`）；`x.grad` 为上游梯度经 VJP 的累积，若上游全 1 则为 $2x$。
2. **推导题**：对图 $u=xy$、$v=x^2$、$z=u+v$、$L=\sin z$，在 $x=2,y=3$ 处按拓扑逆序手算 $\bar x,\bar y$，并说明为什么 $x$ 要累加两条路径。  
   *要点*：$\bar z=\cos10$，$\bar u=\bar v=\cos10$；$\bar x^{(u)}=3\cos10$，$\bar x^{(v)}=4\cos10$，合计 $7\cos10\approx-5.8735$；$\bar y=2\cos10\approx-1.6781$。因为 $L$ 对 $x$ 的依赖是两条路径之和，偏导可加。
3. **计算/对比题**：$f:\mathbb{R}^{1000}\to\mathbb{R}^{10}$。若要完整 Jacobian，反向模式需要多少次 VJP、前向模式需要多少次 JVP？若只要标量损失 $L=\sum_j c_j f_j(x)$ 对 $x$ 的梯度呢？  
   *要点*：完整 Jacobian 反向需 $m=10$ 次 VJP，前向需 $n=1000$ 次 JVP；标量损失反向只需 1 次 VJP（与 $n$ 无关），前向仍需大量方向或需利用线性组合结构，因此训练选反向。
4. **诊断题**：代码先 `y = x * 2`，再 `loss = (y**2).sum()`，反向前执行 `y.add_(1)`，会发生什么？给出两种正确修复。  
   *要点*：`loss` 的幂反向需要保存的 `y`，版本计数变化触发 RuntimeError。修复：改为非原地 `y = y + 1`（新张量、新版本、重建后续图），或在修改前 `y = y.clone()` 并重构图；不能在已保存的中间值上原地写。
5. **设计题**：一个 48 层模型在单卡训练时显存不足。你会按什么顺序尝试：梯度检查点、混合精度、冻结部分层、增大梯度累积？分别说明代价与语义影响。  
   *要点*：先确认显存构成（参数/梯度/优化器状态/激活，见单元 3）；AMP 减少激活与部分权重/计算显存但需处理溢出与主权重；检查点以约一次额外前向换 $O(\sqrt n)$ 激活显存，需注意随机与 BN 一致性；冻结层省梯度和优化器状态但改变模型容量与训练目标；梯度累积不降单样本激活峰值（microbatch 不变时），只影响优化动态。选择需结合瓶颈与精度要求。

## 参考资料与覆盖检查

- PyTorch 团队，*PyTorch Autograd Documentation*：`requires_grad`、叶子、`backward`、`grad`、`no_grad`/`inference_mode`、`torch.func` 与 hooks（[pytorch-autograd](source:pytorch-autograd)）。
- Baydin et al., *Automatic differentiation in machine learning: a survey*（JMLR 2018）：前向/反向模式、VJP/JVP 与自动微分家族（[baydin-2018-autodiff](source:baydin-2018-autodiff)）。
- Paszke et al., *PyTorch: An Imperative Style, High-Performance Deep Learning Library*（NeurIPS 2019）：动态图与命令式自动微分设计（[paszke-2019-pytorch](source:paszke-2019-pytorch)）。
- PyTorch 团队，*torch.compile Documentation*：图捕获、AOT 自动微分与后端（[pytorch-compile](source:pytorch-compile)）。
- JAX 文档：函数式自动微分变换与 XLA 编译对照（[jax-docs](source:jax-docs)）。
- Chen et al., *Training Deep Nets with Sublinear Memory Cost*（2016）：检查点显存分析（[sublinear-memory](source:sublinear-memory)）。
- Korthikanti et al., *Reducing Activation Recomputation in Large Transformer Models*（MLSys 2023）：选择性激活重计算（[selective-activation-recompute](source:selective-activation-recompute)）。

**覆盖检查。** 本单元对应知识要点：① `requires_grad`、叶子张量与 `grad` 累积——见“严格定义”“推导 3”“手算例 3”与误区 2–4；② 动态图构建与 backward 拓扑顺序——见“推导 1–2”、图 1 与手算例 1；③ `detach`/`no_grad` 与推理模式——见“推导 5”与对比表；④ 前向模式与反向模式复杂度对比——见“推导 4”“手算例 2”与误区 1。与 [神经网络与反向传播](topic:fnd.dl.neural) 的边界是：本单元不重复链式法则的逐层推导与激活导数，而解释框架如何记录、调度、累积与释放；与下一单元 [nn.Module、损失与优化器](unit:fnd.dl.pytorch.modules-optim) 的边界是：单元 3 负责参数与状态的持久化、清零与更新语义，不重复 VJP 机制。高阶导与函数式变换的进一步工程细节见 [PyTorch Autograd 文档](source:pytorch-autograd) 与 [计算图与编译器](topic:sys.hw.compilers)。

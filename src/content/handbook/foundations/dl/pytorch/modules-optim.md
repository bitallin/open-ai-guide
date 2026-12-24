---
uid: fnd.dl.pytorch.modules-optim
kind: unit
title: nn.Module、损失与优化器
description: 追踪参数与缓冲区注册、state_dict 序列化、优化器参数组与状态、Dropout 和 BatchNorm 的训练/评估语义，以及可精确续训的检查点与随机状态管理。
order: 3
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

一个能跑通的训练脚本和可复现、可恢复、正确的训练系统之间，差的不只是损失函数。实务中常见的事故包括：把掩码或位置索引放进普通属性，模型调用 `.to("cuda")` 后它们在 CPU 上导致设备不一致；保存了 `model.state_dict()` 就以为保存了全部训练状态，恢复后损失曲线突然跳变；在评估时只写了 `with torch.no_grad()` 却忘了 `model.eval()`，Dropout 还在随机丢弃激活、BatchNorm 还在用当前批统计；把 `weight_decay` 设在 Adam 上却误以为它等同于 AdamW 的解耦权重衰减；优化器已经创建后又替换了 `model.fc`，结果新层从未被更新；断点续训时漏了优化器的 `step` 计数或学习率调度器状态，导致偏差修正与学习率曲线从头开始。

这些问题的共同根源是：**训练不是一个“损失函数 + 梯度下降”的纯数学公式，而是一组有身份、有生命周期、需要序列化的对象状态。** `nn.Module` 是参数与子模块的命名容器，决定哪些张量会被注册、移动、保存和优化；`state_dict` 是模型可训练与持久状态的快照；优化器持有参数引用与逐参数累积状态（如 Adam 的一阶/二阶矩）；`train()`/`eval()` 改变随机层与统计层的计算语义；检查点要同时保存模型、优化器、调度器、缩放器与随机数生成器状态，才能让恢复后的下一步与未中断时一致。本单元结束时，你应能

- 说明 `nn.Parameter`、`register_buffer` 与普通属性在注册、设备移动、`state_dict` 与梯度上的区别；
- 写出一个模块的 `state_dict` 键与形状，解释 `load_state_dict` 的严格匹配、就地复制与 `persistent=False` 缓冲区；
- 解释 `optimizer.zero_grad()`、`step()`、参数组与惰性状态初始化，推导 Adam 与 AdamW 的一步更新并核算状态显存；
- 区分 `train()`/`eval()` 对 Dropout、BatchNorm、LayerNorm 的不同影响，解释倒置 Dropout 与 BatchNorm 运行统计的更新规则；
- 列出断点续训的完整状态清单，区分“模型权重恢复”与“训练轨迹精确恢复”，并诊断不可复现的来源。

本单元不重复自动微分机制（见 [计算图、梯度记录与反向模式微分](unit:fnd.dl.pytorch.autograd)），也不展开优化算法收敛理论（见 [机器学习与优化](topic:fnd.ml.optimization)）；分布式参数分片、全分片优化器状态与集合通信分别归 [并行策略](topic:sys.train.parallel) 与 [显存管理与重计算](topic:sys.train.memory)，本单元只说明状态语义与检查点边界。

## 先修与直觉

先修包括：`L.backward()` 与叶子梯度累积（[计算图、梯度记录与反向模式微分](unit:fnd.dl.pytorch.autograd)）；梯度下降、动量与 Adam 的基本定义（[优化基础](topic:fnd.ml.optimization)、[Adam 原始论文](source:kingma-2015-adam)）；输出层与损失函数（[输出层与损失函数](unit:fnd.dl.neural.loss-output)）；以及概率分布的基本概念（用于理解 Dropout 与 BatchNorm 的统计量）。

直觉上，把一个 `nn.Module` 想成**带名字的树**：每个叶子要么是可训练参数，要么是需要持久化但不求梯度的缓冲区，要么什么都不是；`state_dict` 把这棵树拍平成“路径名 → 张量”的字典，路径名由属性名逐层拼接。优化器则像一组“参数指针 + 每参数状态表”：它不复制参数，只持有引用，并在第一次 `step()` 时为每个参数建立动量、方差等状态。`train()`/`eval()` 是给树里所有节点发一个布尔开关，决定行为分支。检查点则是把模型字典、优化器字典、调度器字典和随机数状态一起打包。

<figure class="theory-figure">
<svg viewBox="0 0 760 300" role="img" aria-labelledby="ckpt-title ckpt-desc" xmlns="http://www.w3.org/2000/svg">
<title id="ckpt-title">模型、优化器与检查点状态范围</title>
<desc id="ckpt-desc">左侧 Module 树包含 fc1、fc2 子模块的参数与 scale 缓冲区，state_dict 把参数和持久缓冲区拍平为带路径的字典；中间优化器持有参数引用与逐参数状态 m、v、step；右侧检查点需要打包模型状态、优化器状态、调度器、GradScaler、数据迭代位置与各类 RNG 状态。</desc>
<defs><marker id="ck-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="12" fill="#152234">
<rect x="16" y="30" width="190" height="150" rx="8" fill="#eef4f2" stroke="#057465"/>
<text x="30" y="52" font-size="13">nn.Module（Block）</text>
<text x="34" y="76">_modules.fc1 → Parameter W,b</text>
<text x="34" y="98">_modules.fc2 → Parameter W,b</text>
<text x="34" y="120">_buffers.scale（persistent）</text>
<text x="34" y="142">plain attr: mask（未注册）</text>
<text x="34" y="164" fill="#b04a3b">eval()/train() → training 标志</text>
<rect x="240" y="30" width="200" height="150" rx="8" fill="#f6f1e7" stroke="#8a6a2f"/>
<text x="254" y="52" font-size="13">state_dict 字典</text>
<text x="258" y="76">"fc1.weight"   (4,3)</text>
<text x="258" y="98">"fc1.bias"     (4,)</text>
<text x="258" y="120">"fc2.weight"   (2,4)</text>
<text x="258" y="142">"fc2.bias"     (2,)</text>
<text x="258" y="164">"scale"        (4,)</text>
<rect x="474" y="30" width="270" height="150" rx="8" fill="#fbebe7" stroke="#b04a3b"/>
<text x="488" y="52" font-size="13">Optimizer（持有引用）</text>
<text x="492" y="76">param_groups: [{params, lr, wd}, ...]</text>
<text x="492" y="98">state[p] = {step, exp_avg, exp_avg_sq}</text>
<text x="492" y="120">AdamW：每参数约 2×FP32 状态</text>
<text x="492" y="142">step() 读 p.grad，不复制 p</text>
<rect x="180" y="212" width="400" height="66" rx="8" fill="#e9eef7" stroke="#3d5d8a"/>
<text x="196" y="234" font-size="13">完整检查点 =</text>
<text x="196" y="256">model · optimizer · scheduler · scaler · step · RNG(torch/cuda/numpy/python) · data 位置</text>
</g>
<g stroke="#586779" stroke-width="1.6" fill="none" marker-end="url(#ck-arrow)">
<path d="M206 80 H236"/>
<path d="M440 80 H470"/>
<path d="M380 180 V208"/>
</g>
</svg>
<figcaption>

图 1：`state_dict` 只覆盖注册的参数与持久缓冲区，不包含普通属性；优化器持有参数引用并维护独立状态；检查点需要把两者以及调度器、缩放器、迭代位置与随机状态一起保存。

</figcaption>
</figure>

直觉的适用边界：模块树是 Python 对象树与注册表的叠加，属性赋值、深拷贝、参数共享、动态新增子模块都会改变“树”的结构；优化器的状态是惰性建立的，参数组可以在训练中追加，但已建状态的键依赖参数身份；`train()`/`eval()` 只是一个布尔标志，是否真的影响数值取决于子模块是否读取 `self.training`。自定义层、函数式调用或 `torch.compile` 可能绕开 Python 层的部分约定，需要逐个核对。

## 严格定义、符号与假设

**定义（Module 与注册表）。** `nn.Module` 维护三个注册表：参数表 `_parameters`、缓冲区表 `_buffers`、子模块表 `_modules`。当执行 `self.name = value` 时，`__setattr__` 按类型分流：`Parameter` 进入 `_parameters`；`Module` 进入 `_modules`；名字已在参数/缓冲区表中且赋值为 `None` 或普通张量时按规则删除或报错；其他 Python 对象只作为普通属性保存，不参与 `.to()`、`.parameters()` 或 `state_dict()`。`Parameter` 是 `Tensor` 的子类，默认 `requires_grad=True`，但把张量包装成 `Parameter` 只表示“注册为可训练参数”，是否更新仍由优化器是否接收它决定。缓冲区用 `register_buffer(name, tensor, persistent=True)` 注册：它随 `.to(device)` 迁移，若 `persistent=True` 则出现在 `state_dict` 中，但不被 `parameters()` 返回、不要求梯度、不被优化器更新。BatchNorm 的 `running_mean`/`running_var` 和位置索引、因果掩码是典型缓冲区。

**定义（state_dict 与加载）。** `M.state_dict()` 返回 `OrderedDict[str, Tensor]`，键由模块属性路径与局部名递归拼接（如 `encoder.layers.0.attn.q_proj.weight`），值为参数的 detached 视图（默认共享存储，不是深拷贝）。`M.load_state_dict(S, strict=True)` 按当前模块的参数/缓冲区注册表匹配键：`strict=True` 要求键集合完全一致，缺失或多出键都报错；匹配到的张量通过复制数值写入当前参数（默认不替换 `Parameter` 对象身份），并检查形状；`strict=False` 返回 `missing_keys` 与 `unexpected_keys`，适合部分初始化但必须显式审查。`persistent=False` 的缓冲区不在状态字典中，加载后保持当前设备/初始化值。

**定义（优化器与参数组）。** 优化器类实现 `zero_grad`、`step`、`state_dict`、`load_state_dict`、`add_param_group`。构造时传入参数可迭代对象与默认超参数，`torch.optim.Optimizer.__init__` 把它们组织成 `param_groups` 列表；每个组是一个字典，包含 `params`（`Parameter` 对象引用列表）与逐组超参数（如 `lr`、`weight_decay`、`betas`、`eps`）。构造器调用 `add_param_group` 校验参数并检查同一参数不能重复加入；优化器**持有引用**而非复制。`state` 是一个以参数对象（或其索引）为键的字典，惰性初始化：标准 `step()` 实现通常在没有状态时创建零张量，`zero_grad(set_to_none=True)` 在每次迭代前把 `p.grad` 设为 `None`。

**定义（优化更新）。** 设参数 $\theta_{t-1}\in\mathbb{R}^d$，梯度 $g_t=\partial L_t/\partial\theta$，学习率 $\eta$，权重衰减 $\lambda$，Adam 超参数 $\beta_1,\beta_2\in[0,1)$、数值稳定 $\epsilon>0$。Adam 的逐坐标更新为

$$
m_t=\beta_1 m_{t-1}+(1-\beta_1)g_t,\qquad
v_t=\beta_2 v_{t-1}+(1-\beta_2)g_t^2,
$$
$$
\hat m_t=\frac{m_t}{1-\beta_1^t},\qquad
\hat v_t=\frac{v_t}{1-\beta_2^t},\qquad
\theta_t=\theta_{t-1}-\eta\frac{\hat m_t}{\sqrt{\hat v_t}+\epsilon}
\quad(\text{Adam, no }L_2).
$$

带耦合 $L_2$ 的 Adam 把 $g_t$ 替换为 $g_t+\lambda\theta_{t-1}$ 后再进矩估计；**AdamW** 把衰减解耦为

$$
\theta_t = (1-\eta\lambda)\theta_{t-1}-\eta\frac{\hat m_t}{\sqrt{\hat v_t}+\epsilon},
$$

即在参数上直接乘 $(1-\eta\lambda)$ 再做自适应步（[Loshchilov & Hutter, 2019](source:adamw-2017)）。二者在无自适应缩放时接近，但在 Adam 的自适应分母下，耦合 $L_2$ 会被 $1/\sqrt{\hat v}$ 缩放，因而大规模模型通常采用 AdamW。SGD（可选动量 $u_t=\mu u_{t-1}+g_t$，更新 $\theta_t=\theta_{t-1}-\eta u_t$）没有二阶矩状态，显存更省但通常需要更细的学习率与动量调参。

**定义（train 与 eval）。** `M.train(mode=True)` 递归设置 `M.training=mode` 及全部子模块；`M.eval()` 等价于 `train(False)`。它不改变 `requires_grad`、不关闭自动微分、不改变优化器状态；它只改变读取 `self.training` 的模块行为。标准层中：Dropout 在训练时使用倒置缩放（以概率 $p$ 置零，其余乘以 $1/(1-p)$），评估时恒等；BatchNorm 在训练时用当前批统计归一化并更新运行统计，评估时用运行统计归一化且不更新；LayerNorm/RMSNorm 对每个样本/位置独立归一化，训练与评估行为相同。

**假设与约定。** ① 参数默认为浮点张量；整数/布尔不能成为 `Parameter`；② 一个 `Parameter` 可被多个模块共享，`named_parameters(remove_duplicate=True)` 默认只输出一次；③ 优化器默认对每个参数使用同形梯度，若参数在反向中未使用则 `.grad=None` 被跳过；④ BatchNorm 的“批统计”依赖当前批次，极小的批大小会改变其行为甚至报错；⑤ 本章不讨论分布式优化器（如 ZeRO/FSDP）的分片细节，但届时状态字典会按分片保存与重分片；⑥ 所有关于“精确恢复”的陈述都以所有随机源与数据顺序都被保存并恢复为前提。

## 推导与机制

### 1. 参数注册与 state_dict 的递归拼接

`nn.Module` 的关键机制是 `__setattr__` 的拦截。设 `Sub` 是一个包含线性层的子模块，`Parent` 有属性 `self.sub = Sub()` 与 `self.gamma = nn.Parameter(torch.ones(d))`。访问 `Parent.parameters()` 时，模块先产出自身 `_parameters` 中的参数，再递归每个子模块；键名前缀来自 `_modules` 中的属性名。若把参数赋给普通列表（如 `self.weights = [nn.Parameter(...), ...]`），`__setattr__` 只看到 `list` 类型，不会递归展开，因此这些参数**既不会被优化器看到，也不会进入 `state_dict`**；应使用 `nn.ParameterList`/`nn.ModuleList` 注册。同理，`self.mask = torch.triu(...)` 只是普通属性，调用 `.to("cuda")` 时不会移动；写成 `self.register_buffer("mask", ...)` 才会随设备迁移并进入 `state_dict`（若不需要保存则 `persistent=False`）。

因为 `state_dict` 返回的是参数与缓冲区的 detached 张量引用，调用 `sd = model.state_dict(); optimizer.zero_grad(); ...` 后继续训练会改变 `sd` 中的数值。要保存一个稳定快照，应立即序列化到磁盘或显式 `clone()`；这也是“保存之前修改模型参数会影响已取出的字典”的原因。

### 2. load_state_dict 的匹配、复制与形状检查

`load_state_dict` 的目标是把文件中的数值装入当前模块。它遍历当前模块的 `state_dict()` 键：若文件缺少某键且 `strict=True`，记录到 `missing_keys` 并最终抛错；若文件多出键，记录到 `unexpected_keys`；两者非空且严格模式都会失败。匹配到的张量用 `copy_` 复制到当前参数的存储中，因此：

- 优化器在加载**之前或之后**创建都可能仍指向同一个 `Parameter` 对象（默认行为），但若你在加载时使用替换对象身份的选项（如较新版本的 `assign=True`）或直接给模块属性赋新 `nn.Linear`，优化器将保留旧对象引用，导致“加载成功但不更新”或“optimizer.step 更新的是孤立张量”。工程上最稳妥的顺序是：先恢复模型结构并 `load_state_dict`，再创建优化器，再装入优化器状态。
- 形状不匹配会报错；跨模型结构迁移时 `strict=False` 可以只加载公共部分，但必须打印并审查 `missing_keys`/`unexpected_keys`，否则可能初始化了未训练的新层或丢弃了关键缓冲区。
- 参数共享时，状态字典可能只含共享参数的一份键或按注册路径含多份别名；加载时两个模块若仍共享同一 `Parameter`，复制会作用于同一存储；若结构变化破坏共享，语义不再相同。

### 3. 优化器状态与参数组的更新语义

优化器的 `step()` 在 `torch.no_grad()` 语义下遍历每个参数组与参数：

```text
输入: 参数组列表 G（每组有 params、lr、betas、eps、weight_decay 等）
for group in G:
    for p in group.params:
        if p.grad is None: continue          # 未参与计算的参数跳过
        g = p.grad
        if 需要状态: 惰性初始化 state[p] = {step:0, m:0, v:0}
        t = state[p].step + 1
        ... 按优化器规则更新 m、v、p（原地写回 p 的存储）
        state[p].step = t
```

参数组允许不同子集使用不同学习率或权重衰减。例如常见做法是把二维权重矩阵放入衰减组，把 LayerNorm/Bias 放入 `weight_decay=0` 的组；这属于工程先验而非优化定理，需通过验证集消融确认。参数组在优化器构造后可用 `add_param_group` 追加，但追加的参数不应已在其他组中，否则会重复更新；追加时未指定超参数会复用 `defaults`。`zero_grad()` 把 `p.grad` 清零或设为 `None`：`set_to_none=True`（现代默认）避免写零 kernel 并让梯度内存可被重新分配，但读取 `.grad` 前必须判空；`set_to_none=False` 保留零张量，便于某些调试或自定义逻辑。`optimizer.step(closure)` 中的闭包仅少数优化器（如 LBFGS）使用，常规 SGD/Adam 不需要。

### 4. Adam 偏差修正的推导

从 $m_0=v_0=0$ 出发，递推展开：

$$
m_t=(1-\beta_1)\sum_{i=1}^{t}\beta_1^{t-i}g_i,\qquad
\mathbb{E}[m_t]=(1-\beta_1)\sum_{i=1}^{t}\beta_1^{t-i}\mathbb{E}[g_i].
$$

若梯度在局部近似平稳、$\mathbb{E}[g_i]\approx\mathbb{E}[g]$，则

$$
\mathbb{E}[m_t]\approx(1-\beta_1)\frac{1-\beta_1^t}{1-\beta_1}\mathbb{E}[g]=(1-\beta_1^t)\mathbb{E}[g].
$$

因此在早期 $t$ 小时 $m_t$ 被系统性地缩小（乘了 $1-\beta_1^t$），直接除以 $\sqrt{v_t}$ 会使步长失真；用 $\hat m_t=m_t/(1-\beta_1^t)$ 与 $\hat v_t=v_t/(1-\beta_2^t)$ 修正后，$\mathbb{E}[\hat m_t]\approx\mathbb{E}[g]$、$\mathbb{E}[\hat v_t]\approx\mathbb{E}[g^2]$。对二阶矩同理有 $1-\beta_2^t$ 因子。偏差修正依赖累积步数 $t$，所以断点续训时**必须恢复 `state[p].step`**；若恢复权重与矩状态却把 step 重置为 0，新的偏差修正因子会按 $t=1$ 使用，导致更新幅度瞬间异常。PyTorch 的 Adam 实现把步数存为状态字典中的张量 `step`，并在更新后自增；加载状态字典时应保证该字段随状态一起迁移。

### 5. Dropout 的倒置缩放与方差保持

Dropout 训练时对每个元素独立采样掩码 $m_i\sim\operatorname{Bernoulli}(1-p)$，输出

$$
\tilde x_i=\frac{m_i}{1-p}x_i,
\qquad
\mathbb{E}[\tilde x_i]=\frac{1-p}{1-p}x_i=x_i.
$$

如果不除以 $1-p$，训练阶段输出期望缩为 $(1-p)x_i$，而评估阶段不做丢弃，期望不匹配，需要推理时乘以 $1-p$（早期实现方式）；倒置 Dropout 把缩放放在训练阶段，使训练与评估的期望一致，评估路径只需恒等映射。方差为

$$
\operatorname{Var}(\tilde x_i)=\frac{p}{1-p}x_i^2,
$$

训练时引入的乘性噪声起正则化作用，评估时关闭。由于 $m_i$ 独立，Dropout 只作用于元素，不改变模型参数；但它改变了反向传播的梯度路径，因此训练与评估的损失量级天然不同，比较两者时不应把评估损失略低或略高简单归因于模型变好或变差。对 Transformer 的大规模训练，Dropout 往往设得较小或为 0，这是经验趋势而非“Dropout 无效”的定理。

### 6. BatchNorm 的批统计与运行统计

对一个批次 $\mathcal B$（每个通道有 $m$ 个样本/空间位置值 $x_1,\dots,x_m$），BatchNorm 训练时计算

$$
\mu_{\mathcal B}=\frac{1}{m}\sum_{i=1}^{m}x_i,\qquad
\sigma^2_{\mathcal B}=\frac{1}{m}\sum_{i=1}^{m}(x_i-\mu_{\mathcal B})^2,
\qquad
\hat x_i=\frac{x_i-\mu_{\mathcal B}}{\sqrt{\sigma^2_{\mathcal B}+\epsilon}},
$$

再应用可学习的仿射 $\gamma\hat x_i+\beta$。反向时 $\mu_{\mathcal B},\sigma^2_{\mathcal B}$ 也依赖输入，因此梯度会穿过它们，不能把批统计当常数。PyTorch 默认用**有偏**方差 $\sigma^2_{\mathcal B}$ 做归一化，同时以动量 $m_{\text{bn}}=0.1$ 更新运行统计，其中运行方差使用**无偏**估计 $\frac{m}{m-1}\sigma^2_{\mathcal B}$：

$$
\text{run\_mean}\leftarrow(1-m_{\text{bn}})\,\text{run\_mean}+m_{\text{bn}}\,\mu_{\mathcal B},
\qquad
\text{run\_var}\leftarrow(1-m_{\text{bn}})\,\text{run\_var}+m_{\text{bn}}\,\frac{m}{m-1}\sigma^2_{\mathcal B}.
$$

评估时改用固定的 `run_mean`/`run_var`，不再依赖当前批次，也不更新统计量。因此 BatchNorm 的 `train()`/`eval()` 行为差异比 Dropout 更隐蔽：评估时它不随机，但数值来自训练期累积的指数移动平均；若训练步数很少、批次分布漂移或动量设置不当，运行统计可能严重偏离当前数据。批大小 $m=1$ 且没有空间维度的 `BatchNorm1d` 无法得到方差，会报错；小批次时批统计噪声大，可改用 GroupNorm/LayerNorm 或同步批统计。微调时若想冻结 BN 统计但继续训练其他层，可以把 BN 子模块单独设为 `eval()`，同时保持其余模块 `train()`。

### 7. 优化器状态的显存核算

对 $N$ 个可训练参数，AdamW 的典型 FP32 训练内存为：参数 $4N$ 字节、梯度 $4N$ 字节、一阶矩 $m$ $4N$ 字节、二阶矩 $v$ $4N$ 字节，合计 **$16N$ 字节**（不含激活、激活梯度、临时缓冲与分配器开销）；若保留 FP32 master weights 且计算权重用 FP16 或 BF16，权重与 master 各占 $2N+4N$ 字节，总状态可到约 $18N$ 字节（梯度通常 FP32 累积）。SGD with momentum 为 $4N+4N+4N=12N$ 字节；无动量 SGD 为 $8N$ 字节；Adafactor 用分解的二阶矩显著降低状态，但改变优化行为。以 $N=7\times10^9$ 为例：

$$
16N=112\times10^9\ \text{bytes}\approx104.3\ \text{GiB},
$$

这还不含激活与通信缓冲，单卡无法容纳，必须使用 ZeRO/FSDP 分片优化器状态或低秩/量化状态；$N=1$ 亿时约 $1.6$ GB（GiB 约 1.49），这说明参数规模进入十亿级后“训练内存 ≠ 权重大小”。注意，梯度若用 `set_to_none=True` 且某步未使用某参数可为空，但常规稠密模型最终仍有完整梯度张量；激活显存通常在序列较长或批量较大时超过参数状态，需要单独核算（见 [显存管理与重计算](topic:sys.train.memory)）。

### 8. 检查点与随机状态

一个**可精确续训**的检查点至少包含：

| 组件 | 内容 | 遗漏后的症状 |
| --- | --- | --- |
| 模型 | `model.state_dict()`（参数 + 持久缓冲区） | 权重/BN 运行统计恢复错误；缓冲区仍为初值 |
| 优化器 | `optimizer.state_dict()`（`state` 的 step/m/v + `param_groups` 超参） | 动量/二阶矩与偏差修正重置，损失尖峰或收敛变慢；学习率/权重衰减分组丢失 |
| 调度器 | `scheduler.state_dict()` | 学习率曲线从头开始或错误跳变 |
| 梯度缩放器 | `scaler.state_dict()`（若用 AMP） | 动态 loss scale 重置，早期溢出风险或 scale 调整错位 |
| 迭代进度 | epoch、global step、已见 token 数、最佳验证指标 | 数据顺序/采样重复或遗漏、评估基准错误 |
| 随机状态 | Python `random`、NumPy、`torch` CPU、各 CUDA 设备 RNG；DataLoader worker 种子/采样器状态 | Dropout、数据打乱、增强、初始化不同，训练轨迹不可复现 |
| 分布式/并行元数据 | 分片策略、优化器分片、进程组视图（若适用） | 分片不匹配或重分片失败（见 `sys.train`） |

保存与加载应尽量原子化（先写临时文件再重命名），避免中途崩溃留下半个检查点；对超大模型使用 [Distributed Checkpoint](source:pytorch-dcp-docs) 等分片格式，以支持跨并行度重分片。`torch.load` 的安全性、`map_location` 与权重格式属于工程细节，这里只强调语义完整性：**只保存模型权重不足以恢复训练轨迹**，而只恢复训练轨迹中的一部分（如只恢复 Adam 的 $m,v$ 却漏掉 `step`）比完全不恢复更危险，因为参数与状态不一致会产生难以诊断的损失跳变。

## 算法流程与复杂度

下面给出一个语义完整的训练步与检查点流程（省略分布式与 AMP 细节，AMP 见单元 4）：

```text
输入: model, optimizer（已绑定参数）, loss_fn, dataloader, start_epoch=0
for epoch in range(start_epoch, num_epochs):
    model.train()                          # Dropout 开、BN 用批统计
    for batch_idx, (x, y) in enumerate(dataloader):
        optimizer.zero_grad(set_to_none=True)
        logits = model(x)                  # 前向建图并保存激活
        loss = loss_fn(logits, y)
        loss.backward()                    # 梯度累积到 leaf.grad
        optimizer.step()                   # 读 grad，更新参数与状态
    model.eval()
    with torch.no_grad():                  # 仍需 eval() 关掉 Dropout/BN 更新
        validate(model, val_loader)
    save_checkpoint(epoch, model, optimizer, scheduler, scaler, rng_states, step)

save_checkpoint:
    state = {
        "epoch": next_epoch, "step": global_step,
        "model": model.state_dict(),
        "optimizer": optimizer.state_dict(),
        "scheduler": scheduler.state_dict() if scheduler else None,
        "scaler": scaler.state_dict() if scaler else None,
        "rng": capture_rng_states(),       # python / numpy / torch / cuda / workers
        "dataloader": capture_sampler_state(dataloader),
    }
    写入临时文件 → 原子替换
```

复杂度与内存随参数规模 $N$ 线性增长：参数存储 $O(N)$，AdamW 状态 $O(N)$ 空间与每步 $O(N)$ 次逐元素运算；一次检查点的序列化时间与文件大小同为 $O(N)$（若用 FP32，约 $16N$ 字节的模型+优化器主状态需写入，实际还会存调度器等小对象）。`state_dict` 的字典构造本身是 $O(N)$ 浅引用遍历，不复制数据；真正复制/写盘是 $O(N)$ 字节。把优化器状态存为低精度或分片可以降低检查点大小，但可能改变恢复后的数值轨迹，需要验证。

| 对比项 | `Parameter` | `register_buffer` | 普通属性（张量） | 说明 |
| --- | --- | --- | --- | --- |
| 出现在 `parameters()` | 是 | 否 | 否 | 优化器只更新 `Parameter` |
| 出现在 `state_dict()` | 是 | 仅 `persistent=True` | 否 | 普通属性不会随权重保存 |
| 随 `.to(device)` 迁移 | 是 | 是（含非持久） | 否 | 常见设备不匹配来源 |
| 允许梯度 | 是（默认） | 否（`requires_grad=False`） | 若手工设置可为是但不被管理 | 缓冲区用于统计/掩码/索引 |
| 注册方式 | `nn.Parameter(...)` 赋值 | `register_buffer(...)` | 普通赋值 | 列表需 `ParameterList`/`ModuleList`；字典需 `ParameterDict`/`ModuleDict` |
| 加载时匹配 | 严格匹配键与形状 | 同左（仅持久） | 不参与 | `strict=False` 时需审查键 |

| 层/模式 | 训练（`train()`） | 评估（`eval()`） | 是否有可学习参数/缓冲区 |
| --- | --- | --- | --- |
| Dropout | 随机置零 + 倒置缩放 $1/(1-p)$ | 恒等 | 无参数/缓冲区 |
| BatchNorm | 用当前批有偏方差归一化，更新运行均值/无偏方差 | 用运行统计归一化，不更新 | $\gamma,\beta$ 参数；`running_mean`、`running_var`、`num_batches_tracked` 缓冲区 |
| LayerNorm / RMSNorm | 对单样本/位置的通道维归一化 | 相同 | 参数（无批统计缓冲区） |
| 自定义模块 | 按 `self.training` 分支 | 同左 | 取决于实现 |

| 优化器 | 每参数状态 | 额外状态（$N$ 参数） | 是否有权重衰减 | 适用与注意 |
| --- | --- | --- | --- | --- |
| SGD | 无（有动量则 1 个） | $0$ 或 $4N$ 字节 | 可选 L2 | 显存省；需学习率/动量调参 |
| Adam | $m,v,\text{step}$ | 约 $8N$ 字节 | 耦合 L2 | 自适应；与 AdamW 区分 |
| AdamW | $m,v,\text{step}$ | 约 $8N$ 字节 | 解耦衰减 | 大模型常用；状态占 $16N$ 总量含权重梯度 |
| Adafactor | 分解/因子化二阶矩 | 显著小于 $8N$ | 可选 | 省显存但更新近似，需调参验证 |
| 分布式分片优化器（ZeRO/FSDP） | 分片存储 | 单卡约 $8N/P$ | 依实现 | 跨卡语义与检查点分片见 `sys.train` |

## 手算示例

**例 1（模块注册与 `state_dict` 键）。** 定义一个模块：`fc1: Linear(3,4)`、`fc2: Linear(4,2)`、缓冲区 `scale`（形状 4，`persistent=True`），以及未注册属性 `mask = torch.ones(4)`。该模块的 `state_dict` 键为

```text
fc1.weight  (4,3)   fc1.bias  (4,)
fc2.weight  (2,4)   fc2.bias  (2,)
scale       (4,)
```

共 4 个参数张量 + 1 个缓冲区。若模型转至 GPU，`fc1`、`fc2`、`scale` 都会迁移，`mask` 仍在 CPU，与 GPU 输入相乘时会报设备不匹配。参数量为 $(4\cdot3+4)+(2\cdot4+2)=12+4+8+2=26$；若把 `mask` 误当作需要保存的状态，`state_dict` 中不会有它，恢复后也不会回到训练时的值。若把 `scale` 设为 `persistent=False`，它仍会随 `.to()` 迁移但不在状态字典中，加载后数值保持当前初始化。

**例 2（一步 Adam 与 AdamW）。** 取 $\theta_0=1.0$，$\eta=0.1$，$\beta_1=0.9$，$\beta_2=0.999$，$\epsilon=10^{-8}$，第一、二步梯度 $g_1=0.1$、$g_2=0.2$。

第一步：$m_1=0.9\cdot0+0.1\cdot0.1=0.01$，$v_1=0.999\cdot0+0.001\cdot0.01=10^{-5}$。偏差修正：

$$
\hat m_1=\frac{0.01}{1-0.9}=0.1,\qquad
\hat v_1=\frac{10^{-5}}{1-0.999}=0.01.
$$

Adam 更新：$\theta_1=1.0-0.1\cdot\frac{0.1}{\sqrt{0.01}+10^{-8}}\approx1.0-0.09999999=0.90000001$。第二步：

$$
m_2=0.9\cdot0.01+0.1\cdot0.2=0.029,\qquad
v_2=0.999\cdot10^{-5}+0.001\cdot0.04=4.999\times10^{-5},
$$
$$
\hat m_2=\frac{0.029}{1-0.9^2}=0.15263158,\qquad
\hat v_2=\frac{4.999\times10^{-5}}{1-0.999^2}=0.0250075,
$$
$$
\theta_2=0.90000001-0.1\cdot\frac{0.15263158}{\sqrt{0.0250075}+10^{-8}}
\approx0.90000001-0.09651820=0.80348181.
$$

若使用 AdamW 且 $\lambda=0.1$，第一步先做解耦衰减 $(1-0.1\cdot0.1)\cdot1.0=0.99$，再减 $0.09999999$，得 $\theta_1=0.89000001$；第二步先衰减 $0.99\cdot0.89000001=0.88110001$，再减 $0.09651820$，得 $\theta_2=0.78458181$。可见第一步 AdamW 比 Adam 多减了 $0.01$（权重衰减），此后路径因参数不同而分叉。若把 `step` 在续训时错误重置为 1，则第二步会误用 $\hat m=m_2/(1-\beta_1)$ 与 $\hat v=v_2/(1-\beta_2)$，步长会从约 0.0965 变成约 0.1297（数值上），损失曲线立刻异常。

**例 3（Dropout 与 BatchNorm 的数值）。** 设 Dropout 率 $p=0.5$，输入向量 $x=(2,4,6,8)$，训练掩码为 $m=(1,0,1,0)$（每个元素以概率 0.5 独立采样），则训练输出为

$$
\tilde x=\left(\frac{2}{0.5},0,\frac{6}{0.5},0\right)=(4,0,12,0),
$$

其元素期望与 $x$ 相同（在掩码随机性上求期望）；评估时输出直接为 $(2,4,6,8)$。考虑 BatchNorm 一维单通道，批次值 $(1,2,3,4)$，则

$$
\mu_{\mathcal B}=2.5,\qquad
\sigma^2_{\mathcal B}=\frac{(1.5)^2+(0.5)^2+(0.5)^2+(1.5)^2}{4}=1.25,
$$

归一化使用 $\hat x=(x-2.5)/\sqrt{1.25}$（忽略 $\epsilon$）；运行方差更新使用无偏值 $\frac{4}{3}\cdot1.25=1.6667$。若初始 `running_var=1.0`、动量 $0.1$，更新后 `running_var` $=0.9\cdot1.0+0.1\cdot1.6667=1.06667$；评估时用 $\sqrt{1.06667+10^{-5}}$ 而非当前批的 $\sqrt{1.25}$。若批次只含一个无空间维的样本（$m=1$），方差为 0，BatchNorm1d 训练会报错；GroupNorm/LayerNorm 则不依赖批统计。

**例 4（显存核算）。** 某模型有 $N=125\times10^6$ 参数。FP32 AdamW 训练的状态显存（不含激活）为

$$
16N = 16\times1.25\times10^8 = 2.0\times10^9\ \text{bytes}\approx1.86\ \text{GiB}.
$$

其中参数 0.5 GB、梯度 0.5 GB、$m$ 与 $v$ 各 0.5 GB。若改用无动量 SGD，$8N=1.0$ GB；若用 8 卡 ZeRO/FSDP 分片优化器状态，非参数部分分摊后单卡状态显著下降，但激活仍可能成为瓶颈。检查点按 FP32 存储模型 + 优化器状态，单份文件约含 $12N=1.5$ GB（模型 0.5 GB + $m,v$ 1.0 GB，不含 step 标量），加载时还需临时内存，应预留空间。

## 变体与对比

**权重衰减的实现差异。** L2 正则把 $\frac{\lambda}{2}\|\theta\|^2$ 加入损失，等价于梯度加 $\lambda\theta$；它在 SGD 上等价于权重衰减，但在 Adam 中会被自适应分母缩放，导致不同参数的衰减强度受梯度尺度影响。AdamW 直接在参数上乘 $(1-\eta\lambda)$ 解耦衰减，使衰减与自适应步分离，在 Transformer/LLM 中成为常见默认（[Loshchilov & Hutter, 2019](source:adamw-2017)）。实践中还会对不同参数组关闭衰减（偏置、归一化参数），这并非理论必然，需实验验证。

**参数的移动、冻结与共享。** 冻结参数可用 `p.requires_grad_(False)`（省去对应梯度与图）；若优化器已包含它们且 `.grad=None`，`step()` 会跳过。参数共享（如语言模型 embedding 与输出层权重绑定）要求两个模块引用同一个 `Parameter` 对象，否则优化器会看到两份并分别更新；共享时 `named_parameters()` 默认去重，但 `state_dict` 的键仍可能按路径出现多份别名，加载时需确认是否仍共享。调用 `.to(device)` 时默认原地替换参数的 `data`，使旧优化器仍指向同一 `Parameter`；更安全的顺序是先迁移/加载再建优化器，或加载后重建优化器，避免依赖内部实现。`eval()` 不冻结梯度，需要同时 `requires_grad=False` 或 `no_grad` 才真正省算力与显存。

**检查点格式。** 单文件 `torch.save` 适合研究原型；分布式大模型使用分片检查点（`state_dict` 按参数分片，支持重分片与异步保存），并需要记录并行度、分片元数据与优化器状态格式（[Distributed Checkpoint 文档](source:pytorch-dcp-docs)）。格式选择影响恢复速度、存储成本与跨拓扑迁移能力，但不改变“必须覆盖模型、优化器、调度器、缩放器与随机状态”的语义完整性。

| 续训目标 | 需要恢复的状态 | 说明 |
| --- | --- | --- |
| 只做推理 | 模型参数 + 持久缓冲区；不需要优化器 | `load_state_dict` 后 `eval()`；Dropout/BN 行为正确取决于是否用训练时统计 |
| 继续微调但可接受扰动 | 模型权重（可选优化器状态） | 优化器状态重置会改变早期更新轨迹；若换数据分布，重置甚至可能有益 |
| 精确续训 | 模型 + 优化器 + 调度器 + GradScaler + step/epoch + 全部 RNG + 数据迭代位置 | 任何遗漏都会使轨迹偏离；并行/硬件变化还可能引入数值非确定性 |

## 误区、反例与边界

1. **“`state_dict` 包含整个模型的所有状态，包括优化器和普通属性。”** 错。它只包含注册的参数与持久缓冲区；优化器状态、学习率调度器、随机状态、普通 Python 属性（如 `self.mask`、`self.cache`）都不在其中。需要保存自定义非张量状态时可实现 `get_extra_state`/`set_extra_state` 或显式打包；普通张量应改为缓冲区。
2. **“`load_state_dict` 会创建新参数对象替换旧的。”** 默认通过复制写入当前参数，保持参数对象身份；优化器若已绑定这些对象则可继续使用。但若使用替换对象身份的加载选项、或直接 `model.fc = nn.Linear(...)`，旧优化器仍指向旧对象，看似加载成功实则不更新新层。最稳妥是加载后重建优化器，或在替换后检查 `id`/`data_ptr`。
3. **“`model.eval()` 会关闭梯度或自动禁用 Dropout/BatchNorm 外的一切。”** 错。`eval()` 只切换 `self.training` 标志；验证时仍需 `torch.no_grad()` 或 `inference_mode()` 以省显存，而有些自定义模块可能忽略 `self.training`，需要自行检查。反过来 `no_grad()` 不会关闭 Dropout，验证时必须两者配合（除非模型没有随机层）。
4. **“`optimizer.zero_grad()` 可以放在 `backward()` 之后、`step()` 之前。”** 理论上若你只想清除已用梯度可以放，但常规循环中必须在 `backward()` 之前清零，否则下一次反传会累积旧梯度；若在 `step()` 前清零，参数更新仍使用旧梯度，但 `grad` 被清掉，调试时看不到梯度。梯度累积场景要明确何时清零与何时 step。
5. **“Adam 加 `weight_decay` 就是 AdamW。”** 错。PyTorch 的 `Adam(weight_decay=λ)` 是按 L2 方式把 $\lambda\theta$ 加到梯度后再做自适应缩放；AdamW 在参数上解耦乘 $(1-\eta\lambda)$。二者在相同 λ 下更新幅度与有效正则强度不同，切换优化器顺序或超参时需重新调 λ。
6. **“断点续训只需要保存模型权重，因为 adam 状态会自己恢复。”** 反例：AdamW 的 `state[p].step` 控制偏差修正，$m,v$ 控制动量与二阶矩；若只恢复权重而重置优化器，前期更新幅度与方向都变化；漏掉调度器则学习率跳回初始；漏掉 CUDA RNG 则 Dropout 掩码和打乱顺序不同。要“精确”续训，所有状态都要恢复，且需固定确定性算法、硬件/驱动与并行拓扑等环境因素。
7. **“BatchNorm 只是稳定的归一化层，训练与评估完全一样。”** 错。训练用批统计并更新运行统计，评估用运行统计；批大小过小（如 1 且无空间维）训练会报错；微调时冻结 BN 需显式将其设为 `eval()`；`running_mean`/`running_var` 是缓冲区，漏加载会使评估分布错位。LayerNorm 才不依赖批统计。
8. **“Dropout 在评估时应该乘以 $1-p$。”** 这是非倒置 Dropout 的旧约定；现代框架使用倒置 Dropout：训练阶段除以 $1-p$，评估阶段恒等。若自己实现时用了训练置零但不缩放，又不在评估时缩放，训练与评估期望不一致，会系统偏移。
9. **“把参数放进 Python list 并传给优化器也能被管理。”** 优化器可以接收任意可迭代的 `Parameter` 并更新它们，但 `Model` 的 `.to()`、`state_dict()`、`.eval()` 不会看到列表里的参数（除非是 `ParameterList`）；换设备或保存恢复时就会遗漏。注册表的完整性是框架自动管理的前提。
10. **“优化器状态和参数一起被清空后重新创建就等于恢复。”** 新建优化器只会重新初始化 $m,v$、重新分配状态内存，并把 `step` 从 0 开始；它不会继承权重文件中的任何优化动力学。若希望行为可预测地重置，应显式记录这是“重新开始优化器”，并重新调学习率/warmup，而不是宣称“续训”。

## 前沿与开放问题

状态管理在 2024 年后的核心矛盾从“正确性”转向“规模与可恢复性”：

- **分布式检查点与重分片。** [PyTorch Distributed Checkpoint 文档](source:pytorch-dcp-docs)（2025）描述按分片保存与加载状态字典、支持跨并行度重分片和异步保存的接口；[PyTorch FSDP 经验论文](source:fsdp)（2023）总结了全分片数据并行在大规模训练中的状态与通信权衡。开放问题：如何在异步检查点、故障恢复与优化器状态分片之间保证一致性；保存/恢复的元数据与版本兼容；降低检查点 I/O 对训练吞吐的干扰。
- **低精度与优化器状态压缩。** [Scaling Laws for Precision](source:precision-scaling-2024)（2024，预印本）讨论低精度误差与模型/数据规模的耦合；把优化器状态或检查点存为 FP16/BF16/量化格式可省显存与带宽，但可能改变动量更新与恢复轨迹。需要区分“主权重保持 FP32、仅激活/梯度低精度”与“优化器状态也低精度”的数值后果。
- **优化器状态的内存优化。** [GaLore](source:zhao-2024-galore)（2024，预印本）用梯度低秩投影降低 Adam 状态的内存占用，[AI and Memory Wall](source:ai-memory-wall)（2024）指出内存带宽/容量是扩展瓶颈；这些方法改变了状态表示（近似投影、分块、量化或分片），对模型质量与恢复语义的影响仍需在具体训练配方中验证。乐观的内存节省不能自动外推到所有层与任务。
- **可复现性工程。** [PyTorch 复现性文档](source:pytorch-randomness)（2024）系统列出了随机源、确定性算法开关、cuDNN 基准模式与跨设备差异；即使保存全部 RNG，GPU 原子操作、库版本变化与不同并行拓扑仍可能造成逐位不一致。开放问题：如何定义“统计可复现”与“逐位可复现”的分层契约，并在性能与确定性之间提供可配置保证。

## 自测与面试追问

以下为自测，不是企业真题。

1. **概念题**：为什么把掩码 `mask` 用 `self.register_buffer("mask", ...)` 而不是 `self.mask = ...`？如果 `persistent=False` 会有什么不同？  
   *要点*：缓冲区会随 `.to(device)` 迁移、进入 `state_dict`（若持久）并被 `eval/train` 递归管理；普通属性不会迁移也不保存。`persistent=False` 时仍迁移但不出现在 `state_dict`，加载后保持当前/初始化值，适合可从形状重建的常量缓冲。
2. **推导/计算题**：按上例参数，计算 AdamW（$\lambda=0.1$，$\eta=0.1$）在第一步梯度 $g_1=0.1$ 时的更新后参数，并解释 AdamW 与 Adam 更新顺序的差别。  
   *要点*：初始 $\theta_0=1$；解耦衰减后 $0.99$，自适应步约 $0.1\cdot0.1/(\sqrt{0.01}+10^{-8})\approx0.09999999$，得 $0.89000001$。Adam 是先更新（$0.90000001$）不单独衰减；若耦合 L2 则梯度加 $\lambda\theta$ 后进矩估计，结果不同于解耦。
3. **诊断题**：续训后第一步 loss 突然升高，随后缓慢恢复。列出至少四个可能原因，并给出检查清单。  
   *要点*：优化器 `step`/矩状态未恢复导致偏差修正错误；学习率调度器状态未恢复导致 lr 跳变；Dropout/数据 RNG 未恢复使批次/掩码不同；BN 运行统计未恢复；梯度缩放器状态未恢复导致 scale 不匹配；数据迭代位置/epoch 错误导致重复或跳过；模型与优化器参数对象不匹配（加载后新层未绑定）。检查清单需逐一核对 `state_dict` 内容、step 值、lr、RNG 与数据位置。
4. **设计题**：要在 8 卡上微调一个 70 亿参数模型，单卡 FP32 AdamW 状态已超显存。你会如何组合模型/优化器状态分片、混合精度与激活检查点？各方案影响哪些状态与续训要求？  
   *要点*：先按 $16N$ 估算状态显存（7B 约 104 GiB），用 FSDP/ZeRO 分片参数/梯度/优化器状态；用 BF16/FP16 计算 + FP32 主权重/状态权衡精度；激活检查点降激活显存并注意 RNG；检查点需保存分片元数据、支持重分片，并恢复优化器 step、调度器与 RNG；不能把“内存够了”当成训练正确的充分条件。
5. **面试追问**：为什么 `dropout` 的 `p` 在训练与推理的行为不同却保持期望一致？如果在训练时忘记除以 $1-p$，训练与推理结果会怎样偏移？  
   *要点*：倒置 Dropout 在训练乘 $1/(1-p)$ 使 $E[\tilde x]=x$，推理恒等；若不缩放，训练输出期望为 $(1-p)x$，推理为 $x$，相当于训练/推理之间存在尺度偏移，推理 logits 被系统性放大，需要额外校准或改用正确实现。

## 参考资料与覆盖检查

- PyTorch 团队，*Learn the Basics*：模型、参数、优化器与保存/加载流程（[pytorch-tutorial](source:pytorch-tutorial)）。
- Paszke et al., *PyTorch: An Imperative Style, High-Performance Deep Learning Library*（NeurIPS 2019）：`nn.Module` 与状态管理设计（[paszke-2019-pytorch](source:paszke-2019-pytorch)）。
- Kingma & Ba, *Adam: A Method for Stochastic Optimization*（ICLR 2015）：一阶/二阶矩与偏差修正（[kingma-2015-adam](source:kingma-2015-adam)）。
- Loshchilov & Hutter, *Decoupled Weight Decay Regularization*（ICLR 2019）：AdamW 与解耦权重衰减（[adamw-2017](source:adamw-2017)）。
- PyTorch 团队，*Reproducibility* 文档：随机性来源与确定性控制（[pytorch-randomness](source:pytorch-randomness)）。
- PyTorch 团队，*Distributed Checkpoint* 文档：分片检查点与重分片（[pytorch-dcp-docs](source:pytorch-dcp-docs)）。
- Zhao et al., *GaLore*（2024，预印本）：梯度低秩投影降低优化器状态内存（[zhao-2024-galore](source:zhao-2024-galore)）。

**覆盖检查。** 本单元对应知识要点：① Module 参数注册、缓冲区与 `state_dict`——见“严格定义”“推导 1–2”“手算例 1”与对比表；② 优化器 `zero_grad`/`step` 与参数组——见“推导 3–4”“手算例 2”与误区 4、5；③ `train()`/`eval()` 对 Dropout/BN 的影响——见“推导 5–6”“手算例 3”与误区 3、7、8；④ 检查点、随机状态与断点续训——见“推导 8”、检查点表格与误区 6、10。与 [计算图、梯度记录与反向模式微分](unit:fnd.dl.pytorch.autograd) 的边界：本单元不重复梯度图记录与 VJP，只说明参数注册、优化器读取 `.grad` 与状态持久化；与 [混合精度、数据加载与 torch.compile](unit:fnd.dl.pytorch.amp-data-compile) 的边界：AMP 的 `GradScaler` 状态与数据加载 worker RNG 的机制在单元 4 展开，本单元只列其检查点语义。分布式分片与检查点工程见 [并行策略](topic:sys.train.parallel) 与 [检查点与容错](topic:sys.train.cluster)。

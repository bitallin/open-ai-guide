---
uid: core.pretrain.objective.fim
kind: unit
title: 填充中间（FIM）与多 token 预测
description: 讲解填充中间的重排与概率分解、FIM 与常规样本的混合配比，以及多 token 预测的损失、参数代价与投机解码用途，并给出可复算示例与失效边界。
order: 4
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

标准自回归模型只根据左侧上下文预测下一个 token。代码补全、编辑器内插入、模板填充等场景中，待写内容往往同时依赖左侧前缀和右侧后缀。直接沿用[自回归语言建模](unit:core.pretrain.objective.ar)会使模型看不到右侧；[掩码语言模型与去噪目标](unit:core.pretrain.objective.masked)虽能用双向上下文，却破坏逐 token 生成接口。填充中间（fill-in-the-middle，FIM）通过重排文档并引入哨兵 token，在不改变因果架构的前提下，把“给定左右上下文的中间预测”转化为普通自回归任务。多 token 预测（multi-token prediction，MTP）则在每个位置额外训练对未来多个 token 的辅助预测，用于增加监督信号、塑造表示并支持投机解码。两者常出现在代码模型与基座的预训练配方中，但收益、代价与失效条件都强依赖实现。本单元把它们还原为可推导、可核算的训练目标。

学完应能：
- 写出 FIM 的 PSM/SPM 重排形式、对应条件概率分解与损失掩码位置。
- 解释随机切分、哨兵 token、常规样本混合比例、行级与多段切分的取舍。
- 推导 MTP 联合损失，说明深度与损失权重的作用，估算参数和计算增量。
- 识别典型误区与失效条件，区分单篇技术报告观测与一般结论。
- 为代码补全或推理加速场景设计带混合比例、掩码和评测的基线。

## 先修与直觉

需要先理解[自回归语言建模](unit:core.pretrain.objective.ar)的链式法则与因果掩码，以及[掩码语言模型与去噪目标](unit:core.pretrain.objective.masked)如何利用双向上下文；数学上需[信息论与交叉熵](topic:fnd.math.information)，工程背景可参考[自然语言处理基础](topic:fnd.nlp.lm)与[预训练与数据方向](branch:core.pretrain)。若关注范式争论，可对照[目标比较与 decoder-only 收敛](unit:core.pretrain.objective.comparison)。

FIM 的直觉：把文档看成按顺序排列的卡片，抽出中间一段移到末尾，再用三枚不同书签标出前缀、后缀与中段边界。模型看到的仍是普通 token 序列，因果注意力无需改动；读到“中段开始”书签后，此前出现的前缀与后缀都成为合法左侧上下文，模型便可同时参考两边续写中段。直觉边界：中段内部仍从左到右依次生成，FIM 不提供一次并行的双向填充；多个中段之间的依赖也要额外设计。

MTP 的直觉：普通训练只要求在读完前 $t$ 个 token 后预测第 $t+1$ 个；若再要求浅层辅助模块预测第 $t+2$、$t+3$ 个 token，表示被迫提前规划，梯度更密集。训练时未来 token 已知（教师强制），推理时额外模块可丢弃，也可作为投机解码草稿。边界：MTP 是辅助目标而非主目标的替代，不会让模型联合预测多个相互依赖的 token；收益受模型规模、数据、损失权重与深度共同影响，不能把某份报告的最佳结果当成普遍保证。

## 定义、符号与假设

设原始文档 token 序列为 $x_{1:n}=(x_1,\dots,x_n)$，$n\ge 3$，下标从 1 开始。默认 decoder-only 因果 Transformer，位置只能关注自身与左侧；训练用教师强制，忽略 padding。取切分点 $1\le i<j\le n-1$，得到非空前缀 $p=x_{1:i}$、中间 $m=x_{i+1:j}$、后缀 $s=x_{j+1:n}$。加入词表保留哨兵 $\langle\mathrm{PRE}\rangle$、$\langle\mathrm{SUF}\rangle$、$\langle\mathrm{MID}\rangle$ 与结束符 $\langle\mathrm{EOS}\rangle$。两种排列为：

$$
T_{\mathrm{PSM}}(p,m,s)=\langle\text{PRE}\rangle\,p\,\langle\text{SUF}\rangle\,s\,\langle\text{MID}\rangle\,m\,\langle\text{EOS}\rangle
$$

$$
T_{\mathrm{SPM}}(p,m,s)=\langle\text{PRE}\rangle\,\langle\text{SUF}\rangle\,s\,\langle\text{MID}\rangle\,p\,m\,\langle\text{EOS}\rangle
$$

PSM 把前缀、后缀都放在中间之前；SPM 在后缀之后再放前缀，使前缀紧邻待生成中间。设每个文档以概率 $r$ 做 FIM 变换，否则保留常规自回归样本；FIM 样本中再以概率 $\alpha$ 选 PSM，否则选 SPM。期望训练目标可写成：

$$
\mathcal{L}_{\text{mix}}=(1-r)\,\mathbb{E}[\mathcal{L}_{\mathrm{AR}}]+r\,\mathbb{E}\big[\alpha\,\mathcal{L}_{\mathrm{PSM}}+(1-\alpha)\,\mathcal{L}_{\mathrm{SPM}}\big]
$$

其中 FIM 损失只计目标为中间 token 与 $<\mathrm{EOS}>$ 的位置。MTP 方面，设主模型位置 $t$ 的隐藏状态为 $h_t^{(0)}\in\mathbb{R}^{d}$，深度为 $D$，每层模块含投影 $\mathrm{Proj}_d:\mathbb{R}^{2d}\to\mathbb{R}^{d}$ 与一个 Transformer 块：

$$
u_t^{(d)}=\mathrm{Proj}_d\!\left(\left[h_t^{(d-1)};\,\mathrm{Emb}(x_{t+d})\right]\right),\qquad h_t^{(d)}=\mathrm{Block}_d(u_t^{(d)})
$$

共享输出头 $W_o$ 预测 $x_{t+d+1}$。训练时 $x_{t+d}$ 为真实 token（教师强制）；尾部的无效位置需屏蔽。关键假设是：哨兵为独立特殊 token；切分不跨越 padding；MTP 的辅助模块与主模型共享词嵌入和输出头（DeepSeek-V3 采用这种共享设计，具体实现细节以其报告为准）。

| 符号 | 含义 | 约定 |
|---|---|---|
| $x_{1:n}$ | 原始文档 token 序列 | 长度 $n$，下标从 1 开始 |
| $i,j$ | 两个切分点 | $1\le i<j\le n-1$，使三段非空 |
| $p,m,s$ | 前缀、中间、后缀 | $p=x_{1:i}$，$m=x_{i+1:j}$，$s=x_{j+1:n}$ |
| $r,\alpha$ | 是否 FIM 的概率与 PSM 占比 | 先以 $r$ 决定 FIM，再以 $\alpha$ 选 PSM |
| $D,\lambda$ | MTP 深度与辅助损失权重 | $D$ 为额外预测步数，$\lambda\ge 0$ |
| PRE/SUF/MID | 哨兵 token | 加入词表的保留 token，不与普通文本混淆 |

## 推导：FIM 重排、概率与 MTP 损失

### FIM 分解与损失掩码

原始自回归分解为 $p(x_{1:n})=p(p)\,p(m\mid p)\,p(s\mid p,m)$。另一方面，按概率乘法把前缀与后缀分组：

$$
p(p,m,s)=p(p,s)\,p(m\mid p,s)=\prod_{j'=i+1}^{j} p\!\left(x_{j'}\mid p,s,x_{i+1:j'-1}\right)\cdot p(p,s)
$$

右端每个因子都能由因果模型在序列顺序 $p,s,m$ 上计算，因为预测中间第 $j'$ 个 token 时，前缀与后缀都已在左侧，更早的中间 token 也在左侧。因此 PSM 变换后的整条序列概率为：

$$
\log p_\theta(T_{\mathrm{PSM}})=\log p_\theta(p\mid \mathrm{PRE})+\log p_\theta(s\mid \mathrm{PRE},p,\mathrm{SUF})+\sum_{j'=i+1}^{j}\log p_\theta(x_{j'}\mid \mathrm{PRE},p,\mathrm{SUF},s,\mathrm{MID},x_{i+1:j'-1})+\log p_\theta(\mathrm{EOS}\mid \cdots)
$$

若把损失掩码限定在 $\mathrm{MID}$ 之后（预测目标为中间与 EOS 的位置），则训练信号正是 $-\log p_\theta(m,\mathrm{EOS}\mid p,s)$。若不计 EOS，只需删去最后一项。注意：完整序列的分布是 $p(p)\,p(s\mid p)\,p(m\mid p,s)$，与原分解 $p(p)\,p(m\mid p)\,p(s\mid p,m)$ 是同一联合分布的不同因子化；FIM 并未改变分布族，而是把优化容量导向“给定左右邻域预测中间”的条件。混合常规样本的目的，就是同时保留 $p(m\mid p)$ 这类常规条件。

SPM 的顺序为 $s,p,m$，因此：

$$
p(m\mid s,p)=\prod_{j'=i+1}^{j}p\!\left(x_{j'}\mid s,\mathrm{MID},p,x_{i+1:j'-1}\right)
$$

SPM 中前缀位于 MID 之后。如果朴素地把“MID 之后所有 token”都算作填充目标，前缀 $p$ 本身也会作为目标被训练；此时的损失对应 $p(p,m\mid s)$ 的分解，而非纯粹的 $p(m\mid p,s)$。若要得到纯填充目标，必须把前缀位置的损失屏蔽掉。论文报告的 SPM 训练通常使用掩码，但不同代码实现若掩码不同，损失归一化与有效样本权重也不同。

### MTP 联合损失与参数增量

主模型交叉熵为：

$$
\mathcal{L}_{\mathrm{CE}}=-\frac{1}{T}\sum_{t=1}^{T}\log p_\theta(x_{t+1}\mid x_{1:t})
$$

第 $d$ 层 MTP 模块以教师强制的 $x_{t+d}$ 为输入，预测 $x_{t+d+1}$，其损失为：

$$
\mathcal{L}^{(d)}=-\frac{1}{T-d}\sum_{t=1}^{T-d}\log p_\theta^{(d)}\!\left(x_{t+d+1}\mid h_t^{(d)}\right)
$$

总损失把各深度加权求和：

$$
\mathcal{L}=\mathcal{L}_{\mathrm{CE}}+\frac{\lambda}{D}\sum_{d=1}^{D}\mathcal{L}^{(d)}
$$

因词嵌入与输出头共享，新增参数只来自各深度的投影与 Transformer 块：

$$
\Delta\Theta=\sum_{d=1}^{D}\left(\lvert\Theta_{\mathrm{Block}}\rvert+2d^{2}\right)
$$

投影把两个 $d$ 维向量拼成的 $2d$ 维向量映到 $d$ 维，故权重数为 $2d^2$（忽略偏置与归一化参数）。对致密块，按注意力 $4d^2$ 与前馈 $2dd_{\mathrm{ff}}$ 估算，若 $d_{\mathrm{ff}}=4d$ 则每块约 $12d^2$。梯度上，$\lambda$ 控制辅助项相对主目标的比重；当 $D$ 增大时，新增块串行依赖前一深度的输出，显存需保存更多中间状态。需要注意，训练时模型看到真实 $x_{t+d}$，而推理草稿阶段若用采样 token 作为输入，条件分布会与训练存在差距（暴露偏差）。

## 算法、伪代码与复杂度

```text
function FIM(x, rng, r, alpha, PRE, SUF, MID, EOS):
    n = len(x);  i = rng.int(1, n-2);  j = rng.int(i+1, n-1)
    p = x[1..i];  m = x[i+1..j];  s = x[j+1..n]
    if rng.uniform() >= r: return x, mask_all_ones(n)
    if rng.uniform() < alpha:                      # PSM
        y = [PRE] + p + [SUF] + s + [MID] + m + [EOS]
        mask = 1 for targets in m and EOS, else 0
    else:                                          # SPM
        y = [PRE] + [SUF] + s + [MID] + p + m + [EOS]
        mask = 1 for targets in m and EOS, else 0   # 屏蔽 p 作为目标
    return y, mask

function MTP_LOSS(h[0..T], x, E, blocks[1..D], W_out, D, lam):
    L_ce = mean_t CE(W_out(h[t]), x[t+1])
    L_mtp = 0;  cur = h
    for d = 1 .. D:
        inp = concat(cur[t], E[x[t+d]])          # 仅 t <= T-d 有效
        cur = blocks[d](proj_d(inp))
        L_mtp += mean_{t<=T-d} CE(W_out(cur[t]), x[t+d+1])
    return L_ce + (lam / D) * L_mtp
```

FIM 变换每个文档为 $O(n)$ 时间与 $O(n)$ 空间；它给序列增加 3 个哨兵和 1 个 EOS，因果注意力的相对开销约为 $\left((n+4)/n\right)^2$：$n=2048$ 时约 0.4%，$n=16$ 时约 56%，短序列下不可忽略。混合配比不增加模型参数，只需按概率分支采样并调整损失掩码与归一分母。MTP 的每个深度增加一个块与一个 $2d^2$ 投影；若主网络有 $L$ 个块，单个额外块使参数约增 $(\lvert\Theta_{\mathrm{Block}}\rvert+2d^2)/(L\lvert\Theta_{\mathrm{Block}}\rvert)$，训练前向与反向也增加约 $D/L$ 的块计算以及额外输出头与损失计算。深度之间不能完全并行。推理时主模型接口不变；若启用投机解码，草案模块增加每步开销，实际加速取决于接受率与主模型验证成本。

## 手算示例

### 例一：四 token 文档的 FIM 重排与概率分解

取四 token 序列 $(A,B,C,D)$，令 $i=1$、$j=3$，则前缀 $p=(A)$、中间 $m=(B,C)$、后缀 $s=(D)$。PSM 序列为：

`<PRE> A <SUF> D <MID> B C <EOS>`

其填充条件概率分解为：

$$
p_\theta(B,C,\mathrm{EOS}\mid A,D,\mathrm{MID})=p_\theta(B\mid A,D,\mathrm{MID})\,p_\theta(C\mid A,D,\mathrm{MID},B)\,p_\theta(\mathrm{EOS}\mid A,D,\mathrm{MID},B,C)
$$

假设某模型给出 $p(B\mid\cdot)=0.6$、$p(C\mid\cdot,B)=0.7$、$p(\mathrm{EOS}\mid\cdot,B,C)=0.8$，则三项负对数似然分别为：

$$
-\ln 0.6=0.511,\qquad -\ln 0.7=0.357,\qquad -\ln 0.8=0.223
$$

合计 $1.091$ nats。若只对中间两个 token 求平均，损失为 $(0.511+0.357)/2=0.434$；若把 EOS 也算入并除以 3，则为 $1.091/3=0.364$。归一化口径必须在实验中固定。作为对照，设原序列的条件概率为 $p(A)=0.5$、$p(B\mid A)=0.4$、$p(C\mid AB)=0.5$、$p(D\mid ABC)=0.25$，则完整负对数似然为 $0.693+0.916+0.693+1.386=3.688$ nats，按 4 个 token 平均为 $0.922$ nats，困惑度 $e^{0.922}\approx 2.51$。两组数对应不同事件、不同上下文和不同归一化，不能直接比较大小；它们只演示如何按重排后的条件逐项分解并核算。原序列长度为 4，PSM 序列长度为 8（4 个内容 token、3 个哨兵与 1 个 EOS）。

同一组切分在 SPM 下为：

`<PRE> <SUF> D <MID> A B C <EOS>`

此时 MID 之后首先是前缀 $A$。若把 MID 后全部位置计入损失，$A$ 也被当作预测目标；纯填充只应对 $B$、$C$、EOS 计损失，需单独屏蔽 $A$。另外，若一批 1000 条文档取 $r=0.5$、$\alpha=0.5$，则期望约为 500 条常规样本、250 条 PSM、250 条 SPM；loss 的分母若随样本类型变化，需要先统一口径再比较。

### 例二：MTP 的参数与损失增量

考虑致密 Transformer，$d=1024$、$L=12$、$d_{\mathrm{ff}}=4096$、词表 $V=32000$ 且嵌入与输出头共享。每块参数近似为注意力 $4d^2=4{,}194{,}304$ 加前馈 $2\times1024\times4096=8{,}388{,}608$，共 $12d^2=12{,}582{,}912$。12 个块共 $150{,}994{,}944$；共享嵌入占 $Vd=32{,}768{,}000$，基座合计 $183{,}762{,}944$。取 $D=1$，MTP 增量为投影 $2d^2=2{,}097{,}152$ 加一个块 $12{,}582{,}912$，共 $14{,}680{,}064$。相对 12 个主块约增 $14/144=9.72\%$；相对含嵌入的基座总参数约增 $7.99\%$。

再设主交叉熵为 $2.2$ nats、额外预测头损失为 $2.8$ nats、$\lambda=0.3$，则总损失为 $2.2+0.3\times2.8=3.04$，其中辅助项占 $0.84/3.04\approx27.6\%$。若 $\lambda=1$，总损失 $5.0$，辅助项占 $56\%$，主目标会被明显稀释。以 $T=2048$ 计，主头覆盖 2047 个目标，$D=1$ 的辅助头覆盖 2046 个目标，监督项数接近翻倍，但每项权重只有 $\lambda$。上述数字是演示性假设；DeepSeek-V3 实际为 671B 总参数、37B 激活的 MoE，报告配置为 $D=1$、$\lambda=0.3$（并在训练过程中调整权重），不能把该比例直接套到其他模型上。

## 变体、比较与权衡

| 目标 | 每个位置的上下文 | 生成接口 | 典型结构 | 主要代价 |
|---|---|---|---|---|
| 常规自回归 | 仅左侧 | 逐 token 续写 | decoder-only | 缺少右侧信息，插入任务弱 |
| FIM | 中间可见前缀与后缀，内部仍从左到右 | 因果自回归，按哨兵提示补全 | decoder-only | 哨兵、切分与混合比例敏感 |
| MLM | 被遮位置双向 | 非自回归，不能直接连贯长生成 | encoder-only | 训练与生成推理不一致 |
| span corruption | 遮蔽连续片段并重建 | 条件生成 | encoder-decoder | 输入输出格式复杂 |

| 维度 | PSM | SPM |
|---|---|---|
| 序列顺序 | PRE $p$ SUF $s$ MID $m$ EOS | PRE SUF $s$ MID $p$ $m$ EOS |
| 紧邻中段左侧的上下文 | 后缀 | 前缀 |
| 掩码要点 | MID 前是 $p,s$，可直接屏蔽 | MID 后先出现 $p$，需屏蔽 $p$ 目标 |
| 可能优势 | 后缀较早进入上下文 | 前缀紧邻中段，贴近局部续写格式 |
| 风险 | 右侧信息位置较远 | 前缀目标混入填充损失 |

为什么选择其一而非另一：PSM 实现简单、掩码规则直接，适合作为代码或通用文本的默认基线；SPM 让前缀紧贴中段，更贴近“接着已有代码写”的局部模式，但需要更小心的掩码与归一化。原始 FIM 论文在其设置下同时比较了两种顺序，并报告混合使用能兼顾互补场景；没有理论保证某一种在所有任务上占优，因此常见做法是混合并在目标评测上消融。

| MTP 变体 | 预测方式 | 条件信息 | 参数与计算 | 用途与风险 |
|---|---|---|---|---|
| 并行辅助头 | 同一隐藏状态接多个头预测未来各 token | 仅 $h_t$，各头独立 | 每头一个投影（共享输出头时），无额外块 | 训练正则；草稿间不自洽，接受率受影响 |
| 顺序 MTP（DeepSeek-V3 风格） | 第 $d$ 块吃上一步表示与真实 $x_{t+d}$ 嵌入，预测 $x_{t+d+1}$ | 教师强制下逐步利用未来 token | 每深度一个 Transformer 块加 $2d^2$ 投影 | 训练与投机草案；串行依赖、显存与计算增加 |
| 推理期草稿模块 | 用 MTP 或独立小模型提出候选 token | 依赖主模型前缀 | 主模型验证仍是大头 | 投机解码；收益取决于接受率，不保证加速 |

| FIM 切分粒度 | 构造方式 | 模拟场景 | 优点 | 风险 |
|---|---|---|---|---|
| token 边界随机切分 | 在 token 序列随机选两点 | 通用补全与填空 | 简单、覆盖广 | 切在任意语义边界，可能偏离编辑器行/块结构 |
| 行级切分 | 在换行边界选切分点 | IDE 行间补全 | 边界自然、贴近真实补全提示 | 单行语言或压缩代码样本稀疏 |
| 多段切分 | 选多个互不相交片段并用多组哨兵标注 | 多处编辑、模板插入 | 监督更丰富 | 哨兵组合复杂、段间依赖与顺序歧义 |

切分点的采样分布也会影响中段长度分布：对 $1\le i<j\le n-1$ 均匀选点时，$j-i$ 的期望约为 $n/3$，且长度呈先升后降的形态；若希望模拟长短不一的编辑器选区，可按任务另行设计长度分布，不能假定“随机切分”天然均匀覆盖所有中段长度。

## 误区、反例与失效条件

1. **把 FIM 等同于 MLM 或双向编码。** FIM 的中间仍按从左到右顺序生成，只是条件同时包含前缀和后缀；因果掩码未变，也不会一次并行预测中间多个互相依赖的 token。反例：要求中段几个 token 满足联合约束时，FIM 仍按某一顺序自回归采样，需要多段设计、约束解码或非自回归模型。
2. **认为 FIM 比例越高越好。** FIM 样本会挤占常规自回归样本；当 $r\to1$ 时，模型少见过无哨兵的普通续写，常规似然和通用生成可能退化，且出现训练—推理提示格式偏移。原论文在其模型与评测中把 50% FIM、其中 50% SPM 作为折中配置报告；这不是对所有数据与任务的普适最优值。若只追求补全指标而忽略普通续写，很容易在综合评测上付出代价。
3. **忽略 SPM 前缀的目标混杂与归一化不一致。** SPM 中前缀在 MID 之后，若把 MID 后所有位置都算作填充损失，训练目标变成给定后缀生成前缀与中间；同时，按中间长度归一化与按全序列长度归一化会改变有效步长。反例：两种实现都宣称“SPM 损失”，但一个屏蔽了前缀目标、另一个没有，报告 nats 不可直接比较。
4. **把 MTP 当成稳定增益或深度越大越好。** MTP 增加参数、显存与串行计算，λ 过大压制主目标，过小则近乎无效；收益依赖模型规模、数据与任务。DeepSeek-V3 的 $D=1$、$\lambda=0.3$、671B/37B MoE、14.8T token 是特定技术报告的配置，不是“MTP 普遍提升若干点”的证据；也不要把它与多步自回归分解混为一谈，后者是 $p(x_{t+2}\mid x_{1:t+1})$ 的两步乘积，MTP 是共享主干上的辅助条件预测。
5. **认为哨兵与评测格式无关紧要。** 哨兵必须是词表中的保留特殊 token；若使用普通文本分隔符或与内容冲突的字符串，切分与生成边界会产生歧义。训练用 PSM，推理却用 SPM 或自然语言提示，属于分布外输入；扩展词表后若未同步保存新 token 的 ID 与嵌入初始化，补全质量会崩溃。评测还应分别报告常规续写与 FIM 补全（并可细分 PSM/SPM），否则容易掩盖退化。

## 前沿与开放问题

FIM 方面，原始论文 [Efficient Training of Language Models to Fill in the Middle](source:fim-2022)（2022，预印本）系统描述了 PSM/SPM、哨兵与混合训练，但最优切分分布、比例与行级/多段策略仍主要是经验选择；面向仓库级上下文、长上下文补全、多文件编辑与跨段依赖的 FIM 目标仍缺少统一理论。MTP 方面，[DeepSeek-V3 Technical Report](source:deepseek-v3-2024)（2024，技术报告）报告了 $D=1$、$\lambda=0.3$ 的顺序 MTP，在 671B/37B MoE 与 14.8T token 设置下用于训练，并讨论了基于额外模块的投机解码；但其结论是在特定架构、数据与采样设置下的厂商报告，尚未经过独立同行评议与跨模型复现，接受率与训练收益的具体数值随设置变化。

2024–2025 年的公开基座报告，如 [Llama 3 模型报告](source:llama3-2024) 与 [Qwen3 技术报告](source:qwen3-2025)，显示主流路线仍把常规下一 token 预测作为预训练基础目标，再以数据、架构与后训练扩展能力；FIM 与 MTP 更多是面向代码补全、训练信号和推理加速的扩展分支。教学材料 [CS336 语言建模课程](source:cs336) 给出实现层面的背景。开放问题包括：MTP 是提升了表示本身还是主要充当额外正则与草稿头；不同规模与稠密/MoE 架构下最优 $D$、$\lambda$ 如何变化；多 token 预测如何与长程依赖、验证成本和采样温度协同；FIM 的多段与仓库级目标怎样避免歧义并保持可验证性。以上均为开放问题，不能把某一报告的消融结果写成定论。

## 自测与面试追问

以下为自测题，不是企业真题。

1. **概念：** FIM 与 MLM 都在填补中间，本质区别是什么？为什么 FIM 能保留生成接口？  
   要点：FIM 通过重排把前后缀放到左侧，仍是因果自回归；中段内部仍从左到右生成，推理时用<PRE>/<SUF>/<MID>提示；MLM 用双向编码器、非自回归，生成接口不同，见[掩码语言模型与去噪目标](unit:core.pretrain.objective.masked)。

2. **推导与计算：** 对 $(A,B,C,D)$ 取 $i=1$、$j=3$，写出 PSM 序列并把 $p(m\mid p,s)$ 分解为逐项条件。若 $p(B\mid\cdot)=0.6$、$p(C\mid\cdot,B)=0.7$、$p(\mathrm{EOS}\mid\cdot,B,C)=0.8$，损失分别是多少？  
   要点：序列为 `<PRE> A <SUF> D <MID> B C <EOS>`；三项 NLL 为 0.511、0.357、0.223，总计 1.091；只按中间两个 token 平均为 0.434，按三个位置平均为 0.364；指出归一化口径。

3. **计算与设计：** 对 $d=1024$、$L=12$、$d_{\mathrm{ff}}=4096$、共享嵌入的稠密模型，增加 $D=1$ 的 MTP 后参数大约增加多少？若主损失 2.2、辅助损失 2.8、$\lambda=0.3$，总损失与辅助项占比是多少？  
   要点：块约 $12d^2$，辅助模块 $14d^2$，相对 12 块为 9.72%，相对含 $Vd$ 嵌入的基座为 7.99%；总损失 $2.2+0.84=3.04$，占比约 27.6%。

4. **应用与失效：** 代码补全模型上线后中间补全变好，但普通续写变差。你会检查哪些训练与评测问题？  
   要点：$r$ 是否过高、是否保留常规 AR 样本；SPM 是否屏蔽前缀目标、归一化口径是否一致；切分粒度（token 级与行级）是否匹配 IDE 场景；哨兵是否在词表中、推理提示顺序是否与训练一致；分别报告普通续写、PSM、SPM 的指标并做消融。若考虑 MTP，还需检查 $\lambda$、深度、显存开销与投机解码接受率，避免把训练损失下降误当成能力普遍提升。

## 参考资料与覆盖检查

- [Efficient Training of Language Models to Fill in the Middle](source:fim-2022)（2022，预印本）：FIM 重排、PSM/SPM、哨兵、混合比例与代码补全实验。
- [DeepSeek-V3 Technical Report](source:deepseek-v3-2024)（2024，技术报告）：顺序 MTP、$D=1$、$\lambda=0.3$、MotE 规模与投机解码讨论。
- [Language Models are Few-Shot Learners](source:gpt3-2020)（2020，NeurIPS）：自回归下一 token 预测基线与上下文学习背景。
- [Llama 3 模型报告](source:llama3-2024)（2024，技术报告）：大规模自回归预训练路线对照。
- [Qwen3 技术报告](source:qwen3-2025)（2025，技术报告）：近期基座模型训练与推理扩展对照。
- [CS336：Language Modeling from Scratch](source:cs336)（课程材料）：预训练目标与实现的教学参考。

覆盖检查：本单元覆盖 FIM 的随机切分、前缀/中间/后缀重排、PSM/SPM 哨兵格式、常规样本混合比例、代码补全与行级/多段切分、损失掩码与归一化；覆盖 MTP 预测未来 $k$ 个 token 的辅助头与顺序模块设计、损失权重、参数与计算代价、投机草案，以及 DeepSeek-V3 特定报告而非普遍保证的边界。手算覆盖四 token FIM 分解与 MTP 参数/损失增量，并含多张对照表、常见误区与自测。边界上与相邻单元分工如下：链式分解与一般自回归目标见[自回归语言建模](unit:core.pretrain.objective.ar)，MLM、span corruption 与 ELECTRA 见[掩码语言模型与去噪目标](unit:core.pretrain.objective.masked)，架构与目标之争见[目标比较与 decoder-only 收敛](unit:core.pretrain.objective.comparison)；本单元不展开 MLM 细节、数据清洗、缩放律与推理服务的完整投机解码工程实现。

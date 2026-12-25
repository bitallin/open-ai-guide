---
uid: core.rl.llm-rl.mdp
kind: unit
title: 把生成过程写成 MDP/bandit
description: 本页把自回归生成严格形式化为 token 级 MDP 与上下文 bandit，并说明终端奖励、token 级 KL 塑形和多轮工具扩展的适用边界。
order: 1
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标

大语言模型每次只生成一个 token：给定提示 $x$ 与已写出的前缀，策略输出下一个 token 的分布，采样后继续。表面上这是逐步分类，实际却带有序列决策结构：当前选择改变后续前缀，任务奖励往往在整段回答结束时才由奖励模型或验证器给出，策略还要在提升奖励与不偏离参考策略之间权衡。若只把整段回答当成一个动作，就无法分析 token 级信用分配与工具返回的中间观测。

本单元回答三个问题：如何把自回归生成精确写成 MDP；何时可以把整段回答粗粒化为上下文 bandit；多轮对话和工具调用如何扩展为环境包含观测的 MDP。理解这些边界，才能避免把 DPO 式序列比较的性质误当成 token 级强化学习的性质，也才能正确解释 KL 塑形和稀疏终端奖励。

学完应能：

- 给定提示 $x$、词表 $\mathcal V$ 和终止规则，写出生成对应的 MDP 五元组，区分状态、动作、转移、奖励和折扣；
- 证明自回归策略分布与 token MDP 的轨迹分布一致，并说明 Markov 性的前提；
- 推导序列 KL 展开为逐 token 对数比之和，说明 token 级 KL 塑形提供何种稠密信号；
- 说明 bandit 近似适用于 DPO 式整段比较、但丢失 token 级信用分配的原因；
- 将单回合 MDP 扩展为含历史轮次与环境观测的多轮 MDP，并识别部分可观测情形。

## 先修与直觉

阅读前应掌握 [强化学习基础与 MDP](topic:core.rl.foundations) 的状态、动作、回报与策略定义，[策略梯度](topic:core.rl.policy-gradient) 的对数概率加权回报，以及 [RLHF 与后训练流程](topic:core.posttrain.rlhf) 中参考策略、奖励模型和偏好数据的角色。KL 正则的闭式解放到 [KL 正则目标与奖励塑形](unit:core.rl.llm-rl.objective)，PPO/critic 与 GAE 实现放到 [策略梯度实现：PPO、critic 与优势](unit:core.rl.llm-rl.pg)。

直观上，把回答生成想成逐字走一条只能向前的走廊：当前位置是已经写出的前缀，下一步从词表中选字，写下后位置确定地移到新前缀。走廊没有随机门，随机性来自策略采样；直到 EOS 或长度上限，裁判才给整段回答打分。另一个图像是上下文 bandit：整段回答像一张一次性抽出的彩票，裁判只比较整张彩票。两种图像分别突出时序信用分配与整段偏好比较，但前者会掩盖状态数随长度指数增长，后者会掩盖 token 级结构与中途观测；它们只是帮助建立结构直觉，不能代替严格定义。

## 严格定义、符号与假设

### token 级 MDP

固定提示 $x$，词表 $\mathcal V$ 含终止符 $\langle\mathrm{eos}\rangle$，最大生成长度 $H$。第 $t$ 步状态是已生成前缀 $s_t=(x,y_{<t})$，动作为下一 token $a_t\in\mathcal V$。非终止时，转移确定性地拼接：

$$
s_{t+1}=T_x(s_t,a_t)=(x,y_{<t}\oplus a_t),\qquad T_x:\mathcal S_x\times\mathcal V\to\mathcal S_x .
$$

遇到 EOS 或达到长度上限时进入终止状态。策略是自回归条件分布 $\pi_\theta(a_t\mid s_t)$，整段回答 $y=(a_0,\dots,a_{T-1})$ 的概率为

$$
\pi_\theta(y\mid x)=\prod_{t=0}^{T-1}\pi_\theta(a_t\mid s_t).
$$

单回合形式化为 $\mathcal M_x=(\mathcal S_x,\mathcal V,T_x,r_x,\gamma)$。状态空间 $\mathcal S_x$ 是长度不超过 $H$ 的所有前缀；若每个深度允许任意 token，深度 $t$ 的状态数可达 $\lvert\mathcal V\rvert^t$，整棵前缀树约为 $1+\lvert\mathcal V\rvert+\cdots+\lvert\mathcal V\rvert^{H-1}$，无法枚举。动作空间每步只有 $\lvert\mathcal V\rvert$，但通常数万到十数万，且整个回答空间是 $\mathcal V^T$。转移已知、确定；在单回合无工具环境下，随机性全部来自策略采样和提示分布。

默认只把任务奖励放在终止步：$r_x(s_T)=r_\phi(x,y)$，此前 $r_t=0$，其中 $r_\phi$ 是奖励模型或可验证奖励。记 $T$ 为实际 token 数（含 EOS 或截断前的 token，不计 padding）。带 KL 正则的优化目标常写为

$$
J(\theta)=\mathbb E_{x\sim\mathcal D}\,\mathbb E_{y\sim\pi_\theta(\cdot\mid x)}
\left[r_\phi(x,y)-\beta\sum_{t=0}^{T-1}
\log\frac{\pi_\theta(a_t\mid s_t)}{\pi_{\mathrm{ref}}(a_t\mid s_t)}\right],
$$

其中 $\pi_{\mathrm{ref}}$ 冻结，$\beta\ge0$。单个 token 的对数比记为 $k_t=\log\frac{\pi_\theta(a_t\mid s_t)}{\pi_{\mathrm{ref}}(a_t\mid s_t)}$，对应塑形奖励 $r_t^{\mathrm{KL}}=-\beta k_t$；求和范围必须与序列概率定义一致，尤其不能把 padding 算进去。

| 符号 | 含义 | 约定 |
|---|---|---|
| $x$ | 提示 | 单回合内固定，可来自分布 $\mathcal D$ |
| $s_t$ | 状态 $(x,y_{<t})$ | 包含提示和全部已生成前缀 |
| $a_t$ | 动作（下一 token） | $a_t\in\mathcal V$，含 EOS |
| $T_x$ | 转移 | 确定性拼接；EOS 或上限触发终止 |
| $r_\phi(x,y)$ | 终端任务奖励 | 只在终止释放，可为标量或验证器结果 |
| $k_t$ | 逐 token 对数比 | $\log\pi_\theta(a_t\mid s_t)-\log\pi_{\mathrm{ref}}(a_t\mid s_t)$ |
| $\beta$ | KL 系数 | 控制对参考策略的偏离代价 |

### 上下文 bandit 近似

上下文 bandit 把提示 $x$ 当上下文、把整段回答 $y\in\mathcal Y$ 当一个宏动作、把 $r_\phi(x,y)$ 当一个标量奖励。它不要求算法访问中间 token 状态，策略仍可由同一自回归模型给出：

$$
\pi_\theta(y\mid x)=\prod_{t=0}^{T(y)-1}\pi_\theta(a_t\mid s_t),\qquad
J_{\mathrm{bandit}}(\theta)=\mathbb E_x\mathbb E_{y\sim\pi_\theta(\cdot\mid x)}[r_\phi(x,y)].
$$

因此 bandit 与 token MDP 并不是两套不同的策略分布，而是对同一分布的两种观察粒度。无 KL 项时两者的期望任务回报相同；有 KL 项时序列对数比也可展开成 $\sum_t k_t$。差别在于 bandit 优化器看不到中间状态，无法对“哪一个 token 造成奖励”做基于状态的信用分配，也无法自然容纳中途工具观测。DPO 式成对偏好只给出 $(y^+,y^-)$ 的整体排序，正是 bandit 视角的典型场景。

### 多轮 MDP 与工具观测

多轮场景把状态扩展为 $s_k=(h_k,o_k)$：$h_k$ 是截至第 $k$ 轮的对话、系统提示和模型历史，$o_k$ 是当前环境或用户观测。动作 $A_k$ 可以是一轮回复或一次结构化工具调用；环境按未知转移核 $P(s_{k+1}\mid s_k,A_k)$ 返回新观测，奖励可以在轮间出现，也可以在最后给出。每一轮动作内部仍由 token 级 MDP 生成，因此整体是“轮级 MDP 嵌套 token 级 MDP”的层级结构。

工具返回值是环境观测，必须进入下一状态，而不是当作模型自己生成的 token；真实用户的隐藏意图、未显示的系统状态若不在 $h_k,o_k$ 中，问题严格说是 POMDP。单回合是 $k=0$、无外部观测、转移确定性的特例。

### 成立条件与假设

- **前缀充分性**：状态包含决定下一 token 分布与奖励的全部信息；若截断历史、丢弃工具输出或压缩摘要遗漏关键信息，Markov 性被破坏。
- **有限时域**：存在最大长度与明确终止规则；自然 EOS 与长度截断应区分，截断不应被默认伪装成正常 EOS。
- **奖励定义在终止状态**：$r_\phi$ 只依赖完整序列 $(x,y)$；若奖励还依赖外部隐藏状态或中途观测，状态必须相应扩展。
- **参考策略固定**：$\pi_{\mathrm{ref}}$ 不接收梯度；KL 项在相同词表、相同 EOS 约定和有限 $T$ 下定义，且需处理 $\pi_{\mathrm{ref}}$ 概率为零时的支持集问题。
- **单回合环境确定性**：无工具时转移确定但策略采样仍带来探索；多轮时环境转移变为随机且未知。

以上 MDP 形式化属于定义；自回归分解和 KL 展开是在假设下的恒等式；关于 PPO/GRPO 稳定性、$\beta$ 选取、长度偏置的多数结论属于经验观察，不能当作普遍定理。

## 推导、证明或机制

### 命题一 自回归生成与 token MDP 的分布等价

给定固定 $x$，策略按链式法则产生序列分布 $\pi_\theta(y\mid x)=\prod_{t=0}^{T-1}\pi_\theta(a_t\mid s_t)$。在 token MDP 中，只要状态 $s_t$ 包含完整前缀，按确定性转移 $s_{t+1}=s_t\oplus a_t$ 前进时，第 $t$ 步策略条件仍是 $\pi_\theta(a_t\mid s_t)$。于是任意轨迹 $(a_0,\dots,a_{T-1})$ 在 MDP 中的概率正好是上述乘积，归纳步的唯一前提是 $s_t$ 完整包含 $y_{<t}$。终止状态包含整段 $y$，当 $\gamma=1$ 且只有终止奖励时，初始回报等于 $r_\phi(x,y)$，故两种写法的期望目标一致。这证明 token MDP 是精确表示，不只是类比；近似来自状态截断、奖励粗化或将截断当终止。

若用 $\gamma<1$ 且奖励在终止步释放，初始折扣回报为

$$
G_0=\sum_{t=0}^{T-1}\gamma^t r_t=\gamma^{T-1}r_\phi(x,y),
$$

它依赖长度 $T$：正奖励时偏好短回答，负奖励时偏好长回答。这是改变目标函数，不只是数值稳定技巧。LLM 实现常取 $\gamma=1$，并通过掩码或显式长度项控制长度，但任何长度归一化同样会改变有效目标，必须与任务定义对齐。

### 命题二 KL 正则从序列级展开到 token 级

从 KL 定义出发，并使用自回归分解与有限和交换：

$$
\begin{aligned}
\mathrm{KL}(\pi_\theta(\cdot\mid x)\parallel\pi_{\mathrm{ref}}(\cdot\mid x))
&=\sum_y\pi_\theta(y\mid x)\log\frac{\pi_\theta(y\mid x)}{\pi_{\mathrm{ref}}(y\mid x)}\\
&=\sum_y\pi_\theta(y\mid x)\sum_{t=0}^{T(y)-1}
\log\frac{\pi_\theta(a_t\mid s_t)}{\pi_{\mathrm{ref}}(a_t\mid s_t)}\\
&=\mathbb E_{y\sim\pi_\theta(\cdot\mid x)}
\left[\sum_{t=0}^{T(y)-1}k_t\right].
\end{aligned}
$$

第一步只使用 KL 定义，第二步使用两个策略在同一 token 序列上的链式分解，第三步在有限时域、有限期望下交换求和。因此期望序列 KL 等于逐 token 对数比期望之和，可以把 $-\beta k_t$ 作为每一步的即时塑形奖励 $r_t^{\mathrm{KL}}$。这提供了稠密但“正则性”的信号：它约束策略不要偏离 $\pi_{\mathrm{ref}}$，并不是任务奖励的 token 级分解。单个 $k_t$ 可正可负，采样到的塑形奖励也可正可负；只有期望总和保证 KL 非负。若 $\pi_{\mathrm{ref}}$ 在某些 token 上概率为零而 $\pi_\theta$ 赋予正概率，KL 会无穷大，实现中需保证支持一致并对 log-prob 做数值稳定处理。

### 命题三 值函数、优势与终端奖励的信用分配

从状态 $s$ 出发的折扣回报记为 $G_t=\sum_{j=t}^{T-1}\gamma^{j-t}r_j$，定义

$$
V^\pi(s)=\mathbb E_\pi[G_t\mid s_t=s],\qquad
Q^\pi(s,a)=\mathbb E_\pi[G_t\mid s_t=s,a_t=a],\qquad
A^\pi(s,a)=Q^\pi(s,a)-V^\pi(s).
$$

在只有终端奖励且 $\gamma=1$ 的无塑形情形，$V^\pi(s_t)=\mathbb E_\pi[r_\phi(x,Y)\mid s_t]$，$Q^\pi(s_t,a)=\mathbb E_\pi[r_\phi(x,Y)\mid s_t,a]$。策略梯度可写成

$$
\nabla_\theta J(\theta)
=\mathbb E\left[\sum_{t=0}^{T-1}
\nabla_\theta\log\pi_\theta(a_t\mid s_t)\,\hat A_t\right].
$$

对同一条已实现轨迹，若直接用终端回报作为权重且不减基线，则每个 token 的 $G_t$ 都是同一个标量 $r_\phi(x,y)$，所以所有 token 权重相同；减去仅依赖状态 $s_t$ 的基线 $b(s_t)$ 不改变梯度期望，却能让不同前缀的权重不同，critic 与 GAE 正是学习这种依赖状态的估计。需注意：改变权重不等于凭空创造 token 级任务信号；终端奖励本身仍稀疏，token 级 KL 只补充正则信号。引入 $r_t^{\mathrm{KL}}$ 后，$G_t$ 从 $t$ 往后累加 KL 塑形与最终奖励，早期 token 的 KL 惩罚不会出现在后期状态的 reward-to-go 中，这符合因果性。

### 从 bandit 粗粒化到多轮 MDP

若把中间 token 路径全部边际化，只在上下文 $x$ 与完整回答 $y$ 上看奖励，就得到上下文 bandit；当目标只依赖最终序列（如成对偏好排序）时，这种粗粒化对期望目标足够，但优化器失去状态级条件结构与信用分配。多轮则相反：环境观测必须插入状态，转移核变为随机，轮级动作内部仍可调用上述 token MDP。两种视角可以组合成层级形式化，不能把“忽略观测、把工具返回当生成 token”的多轮问题误写成单回合 MDP。

## 算法/机制与复杂度

一条轨迹的采样与奖励构造流程如下，输入、输出与终止标记均显式列出：

```text
输入：提示 x，当前策略 pi_theta，冻结参考策略 pi_ref，奖励函数 r_phi，最大长度 H，系数 beta
输出：token 序列 tokens，逐 token 对数比 ks，逐步塑形奖励 rewards，终止标志 done 或 truncated

s = x
tokens = []，ks = []，rewards = []，done = false，truncated = false
for t = 0, 1, ..., H - 1:
    由策略计算 pi_theta(. 在 s 下) 与 pi_ref(. 在 s 下) 的分布
    从 pi_theta(. 在 s 下) 采样 a_t
    计算 k_t = log pi_theta(a_t 在 s 下的概率) - log pi_ref(a_t 在 s 下的概率)
    将 a_t 追加到 tokens，将 k_t 追加到 ks
    r_t = -beta * k_t
    if a_t 是 EOS:
        将 r_t + r_phi(x, tokens) 追加到 rewards
        done = true
        break
    将 r_t 追加到 rewards
    if t == H - 1:
        truncated = true
        break
    s = 将 a_t 拼接到 s 之后
返回 tokens, ks, rewards, done, truncated
```

提示 token 与补齐位置不进入策略损失；若达到 $H$ 而未见 EOS，应保留 `truncated` 标志并按实验协议处理是否给奖励，不能与自然结束混淆。复杂度方面，单条长度 $T$ 的轨迹需要 $T$ 步串行决策，动作空间大小为 $\lvert\mathcal V\rvert$，状态空间上界为指数级，经典表格型动态规划不可行；时间代价约为 $O(T\cdot C_{\mathrm{LM}}(T)+C_{\mathrm{RM}}(T))$，若未预计算参考策略分数还要额外一次 $\pi_{\mathrm{ref}}$ 前向。标准 Transformer 自回归解码使用 KV 缓存时，累计 token 间注意力约 $O(T^2d)$，参数与词表投影约 $O(Td^2+T\lvert\mathcal V\rvertd)$，空间含 $O(Td)$ 的 KV 缓存与 $O(T)$ 轨迹记录；具体常数依赖模型和实现。失败条件包括：把截断当 EOS、padding 纳入 KL、参考策略未冻结、采样策略与训练策略不同步导致 on-policy 假设失效等。

## 手算示例

构造词表 $\{\text{甲},\text{乙},\mathrm{EOS}\}$，固定提示 $x$；按简化约定最多生成 2 个内容 token，达到上限后强制输出概率为 1 的 EOS。设策略在 $s_0$ 的分布为 $\pi_\theta(\text{甲})=0.5,\pi_\theta(\text{乙})=0.3,\pi_\theta(\mathrm{EOS})=0.2$；在前缀“甲”后为 $(0.6,0.4)$ 对应 $(\mathrm{EOS},\text{甲})$，在前缀“乙”后为 $(0.8,0.2)$ 对应 $(\mathrm{EOS},\text{乙})$。参考策略在 $s_0$ 为 $(0.4,0.4,0.2)$，在两个前缀后 EOS 与续写均为 $0.5$。各完整序列的奖励（空回答记 0）与概率如下，所有对数均为自然对数：

| 完整序列 $y$ | $\pi_\theta(y\mid x)$ | $\pi_{\mathrm{ref}}(y\mid x)$ | $r_\phi(x,y)$ | $\log\frac{\pi_\theta(y\mid x)}{\pi_{\mathrm{ref}}(y\mid x)}$ | $\pi_\theta(y\mid x)\log\frac{\pi_\theta(y\mid x)}{\pi_{\mathrm{ref}}(y\mid x)}$ |
|---|---:|---:|---:|---:|---:|
| EOS | 0.20 | 0.20 | 0 | 0 | 0 |
| 甲,EOS | 0.30 | 0.20 | 3 | 0.4055 | 0.1216 |
| 甲,甲,EOS | 0.20 | 0.20 | 4 | 0 | 0 |
| 乙,EOS | 0.24 | 0.20 | 1 | 0.1823 | 0.0438 |
| 乙,乙,EOS | 0.06 | 0.20 | -1 | -1.2040 | -0.0722 |
| 合计/期望 | 1.00 | 1.00 | 1.88 | — | 0.0932 |

逐项复算：$\mathbb E_\pi[r_\phi]=0.3\times3+0.2\times4+0.24\times1+0.06\times(-1)=1.88$。序列 KL 直接用加权对数比：$0.3\times0.4055+0.24\times0.1823-0.06\times1.2040\approx0.0932$。也可按 token 条件 KL 核对：在 $s_0$ 为 $0.5\ln(0.5/0.4)+0.3\ln(0.3/0.4)=0.0253$；到达“甲”的概率为 0.5，其后条件 KL 为 $0.6\ln(0.6/0.5)+0.4\ln(0.4/0.5)=0.0201$，贡献 0.0101；到达“乙”的概率为 0.3，其后条件 KL 为 $0.8\ln(0.8/0.5)+0.2\ln(0.2/0.5)=0.1928$，贡献 0.0578；合计 $0.0253+0.0101+0.0578=0.0932$。取 $\beta=0.5$，目标值为 $1.88-0.5\times0.0932=1.8334$。

仅看终端奖励的值函数与优势也能逐步算出：

$$
V^\pi(s_1^{\text{甲}})=0.6\times3+0.4\times4=3.4,\qquad
V^\pi(s_1^{\text{乙}})=0.8\times1+0.2\times(-1)=0.6,
$$

$$
V^\pi(s_0)=0.2\times0+0.5\times3.4+0.3\times0.6=1.88.
$$

在 $s_0$，$Q(s_0,\mathrm{EOS})=0$、$Q(s_0,\text{甲})=3.4$、$Q(s_0,\text{乙})=0.6$，故优势分别为 $-1.88$、$1.52$、$-1.28$；在前缀“甲”后，$Q(\mathrm{EOS})=3$、$Q(\text{甲})=4$，优势为 $-0.4$ 与 $+0.6$。虽然同一条轨迹的终端回报相同，状态依赖的优势已能区分不同前缀下的动作优劣。再看 token 级 KL 塑形：沿“乙,EOS”轨迹，第一个 token 的 $k_0=\ln(0.3/0.4)=-0.2877$，塑形奖励 $+0.1438$；EOS 的 $k_1=\ln(0.8/0.5)=0.4700$，塑形奖励 $-0.2350$。两者和为 $-0.0912$，加上终端奖励 1 得净回报 0.9088，说明逐 token 塑形只需逐步累加就能与序列 KL 对齐，但单个 token 的塑形项确实可正可负。用 bandit 看，本例就是 5 个宏动作、概率之和为 1、期望奖励同为 1.88；成对比较只排序整段序列，无法仅凭整体胜负指出是“乙”还是 EOS 造成差异。

## 变体、比较与权衡

| 维度 | token 级 MDP | 上下文 bandit | 多轮/工具 MDP |
|---|---|---|---|
| 状态 | 前缀 $(x,y_{<t})$ | 提示 $x$ | 历史轮次、模型动作与环境观测 |
| 动作 | 下一 token，$\lvert\mathcal V\rvert$ 个 | 整段回答，组合动作空间 | 一轮回复或工具调用，内部含 token MDP |
| 转移 | 确定性拼接 | 无中间转移 | 环境随机转移并返回观测 |
| 奖励 | EOS 处的 $r_\phi$ 与可选逐 token KL 塑形 | 整段标量奖励 | 轮级奖励、终端奖励与工具成本等 |
| 信用分配 | 可建模状态、值函数与 token 级未来回报 | 只有整段比较或整段权重 | 跨轮延迟且受观测影响 |
| 典型场景 | 在线 token 级 RL、KL 塑形、精细控制 | DPO 式成对偏好、整段评分 | 对话、工具调用、具身交互 |

选择原则不是“token MDP 总是更先进”。当监督只有整段偏好对、没有逐 token 标签、也不需要中途观测时，bandit 抽象更自然，且避免了估计中间值函数的困难；它的代价是无法细粒度分配信用。当需要逐 token KL、约束或值函数分析时，用 token MDP，但必须承受长序列、稀疏终端奖励和昂贵的 rollout。出现环境观测时，必须用多轮 MDP；若关键状态未进入 $h_k,o_k$，则升级为 POMDP。折扣 $\gamma<1$、长度归一化和格式奖励都会改变有效目标，应与建模选择一起审视。

## 成立条件、反例、误区与局限

1. **把终端奖励直接复制成逐 token 任务奖励**。若每步都加 $r_\phi(x,y)$，总回报变成约 $T r_\phi$，目标随长度改变；若改为每步加 $r_\phi/T$，生成时又不知道最终 $T$，不满足因果性。正确做法是把任务奖励留在终止，把 KL 正则、格式项等塑形写进逐 token 奖励，并明确它们改变了什么目标。
2. **认为 bandit 只是“表达能力更弱的策略”**。同一自回归策略在两种视角下分布完全相同，bandit 仍可表示 $\prod_t\pi_\theta(a_t\mid s_t)$。丢掉的是中间状态上的信用分配与观测条件结构，而不是策略分布本身。
3. **认为只要喂入文本历史就自动 Markov**。若状态只保留截断的前缀或压缩摘要，遗漏了决定奖励的早期信息，状态出现别名，问题变为部分可观测；错误的最小状态会导致值函数不一致。
4. **把长度截断当成 EOS**。截断并未满足任务完成条件，却发放完整终端奖励并作为正常终止，会诱导策略利用长度上限或提前结束；应显式标记 `truncated`，按协议决定 bootstrap、惩罚或丢弃。
5. **认为折扣 $\gamma<1$ 是免费稳定化**。它把回报改写为 $\gamma^{T-1}r_\phi$，产生长度偏置；正奖励任务会偏好短答案，负奖励任务可能偏好拖长。$\gamma=1$ 与长度归一化也不是等价操作。
6. **认为“终端奖励下所有 token 权重必相同”是绝对规律**。不用状态基线时，同一轨迹的原始回报确实相同；但状态相关基线、critic 与 GAE 会产生不同的优势估计。它们改善方差与信用分配，却不会把稀疏终端奖励变成真实 token 级标注。

局限性还包括：状态与动作规模使精确表格方法不可行；值函数拟合误差会传播；奖励模型本身也是学习到的近似，策略可能利用其盲区；单回合确定性转移假设忽略了用户反应、工具失败和外部环境；这些都是后续单元讨论的现实约束。

## 前沿与开放问题

本页仅使用简报中核验过的绑定来源。2024 年开源教材 [The RLHF Book](source:rlhf-book-2024)（开源教材，持续更新，非同行评议）系统整理了 RLHF 的组件、目标与实践，把生成视为序列决策并讨论 token 级目标与偏好方法之间的关系；2024 年预印本 [HybridFlow: A Flexible and Efficient RLHF Framework](source:verl-2024)（预印本，开源框架 verl/HybridFlow）聚焦高效灵活的 RLHF 训练与 rollout 组织。二者分别属于教材性总结与预印本框架报告，不能把其中工程报告的最佳结果当成普遍规律。

开放问题集中在三处。其一是**动作粒度**：agentic 场景应按 token MDP 还是“轮级/工具调用级 MDP”优化，工具返回的观测如何严格进入状态，目前没有统一标准。其二是**信用分配与奖励粒度**：终端可验证奖励稀疏，KL 塑形只是正则，不应替代任务信用；如何在高维值函数、组内相对优势与整段 bandit 方法之间比较，仍需按任务、规模和评估协议分别验证。其三是**长时域与异步 rollout**：尽管单回合转移确定，实际采样仍昂贵，多轮环境还引入随机与长尾延迟；异步产生旧策略轨迹时的 off-policy 偏差与稳定性仍是活跃的工程和理论研究问题。由于绑定来源只核验到 2024 年，本页不编造 2025 年之后的具体工作，后续版本应在重新核验来源后更新。

## 自测与面试追问

以下为自测题，不是企业真题。

1. **概念**：固定提示 $x$ 后，为什么“下一 token 预测”可以看成 MDP 的逐步动作？请写出状态、动作、转移与终止条件。提示：状态含完整前缀；转移是确定性拼接；EOS 或最大长度终止；转移确定不等于没有探索。
2. **推导**：证明序列 KL 等于逐 token 对数比期望之和。需要哪些前提？提示：链式分解、有限时域、交换求和；支持集为零时会出现无穷 KL。
3. **计算**：在题中示例的前缀“甲”后，EOS 得 3 分、续写“甲”后强制 EOS 得 4 分，且 $V(s_1^{\text{甲}})=3.4$。求两动作的优势并解释基线的作用。答案：$A(\mathrm{EOS})=3-3.4=-0.4$，$A(\text{甲})=4-3.4=+0.6$；状态基线不改变策略梯度期望但降低方差并区分前缀。
4. **设计**：若只有成对偏好 $(y^+,y^-)$ 且无逐 token 反馈，是否应采用 token 级 PPO？若之后加入工具调用观测，形式化要怎样修改？提示：前者可用 bandit 视角与偏好目标；后者需轮级 MDP，把工具返回纳入状态并处理随机转移，狭义的整段 bandit 不再足够。
5. **排错**：某实现对第 800 个 token 后截断的样本仍发放整段奖励，并把 padding 计入 KL。指出破坏了哪些定义以及如何修正。提示：混淆截断与 EOS、改变终止回报分布；只对真实 token 求 KL，显式记录 truncated 并按协议处理。

## 参考资料与覆盖检查

- [Training language models to follow instructions with human feedback](source:instructgpt-2022)：Ouyang et al.，2022，同行评议论文，RLHF 流程的重要奠基工作。
- [A Survey of Reinforcement Learning from Human Feedback](source:rlhf-survey-2023)：Kaufmann et al.，2023，综述/预印本，系统梳理 RLHF 组件与方法。
- [The RLHF Book](source:rlhf-book-2024)：Nathan Lambert，2024，开源教材（Web 版持续更新），整理 RLHF 与后训练实践。
- [HybridFlow: A Flexible and Efficient RLHF Framework](source:verl-2024)：Guangming Sheng et al.，2024，预印本，开源 RLHF 框架 verl/HybridFlow。

本单元覆盖了知识要点中的全部要求：状态是前缀、动作是词表 token、转移是确定性拼接，以及动作空间巨大和状态不可穷举；终端奖励 $r(x,y)$ 在 EOS 释放，KL 惩罚可按 token 逐步累加提供稠密正则信号；bandit 把整段回答当宏动作，适用于 DPO 式成对比较但丢失 token 级信用分配；对话与工具调用扩展为含历史轮次和环境观测的多轮 MDP。与相邻单元的边界是：本页只建立形式化、推导 KL 展开并辨析 bandit/多轮结构；KL 目标闭式最优解和估计器见 [KL 正则目标与奖励塑形](unit:core.rl.llm-rl.objective)，PPO/critic 与 GAE 实现见 [策略梯度实现：PPO、critic 与优势](unit:core.rl.llm-rl.pg)，长序列、奖励模型缺陷与 rollout 系统瓶颈见 [LLM RL 的特有困难](unit:core.rl.llm-rl.challenges)。

## 版本与维护

复核日期：2026-12-24（对应 frontmatter 的 `reviewed`）。本页依据主题简报与核验绑定来源撰写；参考文献状态按 2022–2024 年来源如实标注，不把预印本或开源教材写成同行评议共识。新增内容前应重新检查 MDP 假设与公式记号的一致性，并保持与后续单元的分工。

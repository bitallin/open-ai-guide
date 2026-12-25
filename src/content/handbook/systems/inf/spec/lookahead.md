---
uid: sys.inf.spec.lookahead
kind: unit
title: "Lookahead 与并行解码"
description: "比较不依赖草稿模型的并行解码路线：Lookahead 的 n-gram 池与 Jacobi 轨迹、REST 的检索、SuffixDecoding 的后缀树，以及长上下文/批大小下 MagicDec 的收益边界与自适应开关。"
order: 4
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

不是所有服务都能维护一个独立草稿模型：模型提供方可能只给权重、领域频繁变化、显存已被 KV 占用，或者希望“零训练、即插即用”。同时，很多真实负载含有大量重复模式：代码补全反复出现相同 API 调用，RAG 问答复制文档字段，Agent 多轮精炼/多智能体流水线反复生成相似片段。如果能从已生成的文本、提示词或历史请求中取出候选续写，再让目标模型一次验证，就不需要草稿模型。

这条路线有几种取候选的方式：Lookahead 用 n-gram 池与 Jacobi 轨迹；REST 从数据仓库按后缀检索并构造 Trie；SuffixDecoding 在历史请求上建后缀树、按计数自适应长度；MagicDec 分析长上下文/高批下投机仍可能有效，并用稀疏 KV 草稿降低草稿成本。它们共同不新增模型参数、不改变目标模型结构，但要用更多前向计算、候选池内存或检索/建树开销换取更少的串行步数。学完本单元，你应能：① 解释 Lookahead 的二维窗口、n-gram 池与 Jacobi 轨迹；② 计算 Lookahead 每步额外 token 数与盈亏平衡；③ 说明 REST/SuffixDecoding 的候选来源与自适应长度；④ 用 KV 字节与 FLOPs 分析长上下文、批大小下的收益边界；⑤ 判断何时启用、关闭或切换这些方法。

## 先修与直觉

先读 [草稿-验证与接受率](unit:sys.inf.spec.draft) 的验证与加速比公式，以及 [KV Cache 与自回归解码](topic:sys.inf.kv) 的 KV 字节与访存特征；批大小如何让 decode 从访存受限转为算力受限见 [连续批处理与内存管理](topic:sys.inf.batching)。若对 Jacobi 迭代不熟，可把它想成“同时填一张有多个空格的字谜”：先随机猜所有空格，再根据上下文同时改写每个空格的答案，直到整张表不再变化。

- Lookahead 像“在草稿纸上并行填字”：用二维窗口与 Jacobi 轨迹生成多个不相交 n-gram 放入池，验证以当前末 token 开头的候选。
- REST 像“查资料库”：用当前上下文的最长后缀检索相似片段，把续写建成 Trie、剪掉低频分支后送目标验证。
- SuffixDecoding 像“查自己写过的文本”：在当前与历史请求上建后缀树；命中越长越敢多猜，命中短则少猜。
- MagicDec 关注“长上下文 decode 由 KV 读取主导，多验证几个 token 未必增加访存，高吞吐区间也可能受益”。

直觉的边界：没有草稿模型不等于没有成本——Lookahead 每步要多算很多 token 位置，REST/SuffixDecoding 要花内存与 CPU 建 Trie/后缀树，验证仍要目标前向；“重复模式”只在有重复的负载上存在；输出分布是否保持取决于验证规则。

## 严格定义、符号与假设

**Lookahead 参数与 Jacobi 迭代**：窗口宽度 $W$（向前看的位置数）、n-gram 长度 $N$（回看 $N-1$ 步）、每步最多取回的候选数 $G$。Jacobi 贪心迭代定义为

$$
y^{(i)}_{1:m}
=\arg\max P_M\bigl(y^{(i)}_{1:m}\mid y^{(i-1)}_{1:m},x^0\bigr),
$$

反复迭代直到相邻两次结果相同（或停止条件）。对贪心解码，不动点 $y^{(i)}=y^{(i-1)}$ 表示每个位置都是其前缀下的 argmax，与逐 token 贪心链一致。Lookahead 维护固定大小的二维窗口（序列 × 最近 $N-1$ 步轨迹）：lookahead branch 对窗口 $W$ 个位置并行做一次更新，从轨迹抽取多个不相交 $N$-gram 放入池 $C$，淘汰最旧 token；verification branch 从 $C$ 中查找以当前末 token 开头的候选（最多 $G$ 个），与目标模型并行前向验证，保留匹配前缀；采样时使用论文的渐进验证/接受规则。

**REST**：给定数据仓库 $\mathcal D$（代码或对话），用当前上下文的最长后缀检索续写，合并为 Trie 并按频率剪枝，候选子树送目标模型以树注意力验证；从起点接受最长正确前缀，首个错误后拒绝。无草稿模型、无训练。

**SuffixDecoding**：在当前与历史请求的 token 上建后缀树（全局树 + 每请求树）。当前后缀 $x_{t-p+1:t}$ 从根走 $p$ 步到节点 $N_p$。对节点 $N$ 定义

$$
C(N)=\frac{\mathrm{COUNT}(N)}
{\sum_{M\in\mathrm{CHILDREN}(\mathrm{PARENT}(N))}\mathrm{COUNT}(M)},\qquad
D(N)=\begin{cases}D(\mathrm{PARENT}(N))\,C(N),&N\neq N_p\\ 1,&N=N_p.\end{cases}
$$

从 $T=\{N_p\}$ 开始，每次从叶子的子节点中选 $D$ 最大者加入，直到 $|T|=\mathrm{MAX\_SPEC}$；自适应长度取 $\mathrm{MAX\_SPEC}(p)=\alpha p$，$\alpha\in[1,4]$ 为经验取值。全局树与每请求树分别匹配，选评分最高树送目标验证。

**MagicDec 前提**：长上下文批量服务时，decode 每步要读取权重与所有序列的 KV。每序列每 token 的 KV 字节数为

$$
\mathrm{KV\_bytes}=2\cdot L\cdot H_{kv}\cdot d_h\cdot b,
$$

其中 $L$ 为层数、$H_{kv}$ 为 KV 头数、$d_h$ 为头维、$b$ 为每元素字节数（BF16 为 2）。MagicDec 用带稀疏 KV 的草稿模型降低草稿侧读取，并给出选择草稿策略的理论模型；在其设置下（Llama3.1-8B、batch 32–256、中长序列）报告最高 2.51 倍加速（预印本结果，依赖硬件与任务）。

**假设与背景**：目标为稠密 Transformer、BF16；Lookahead 需要 GPU 有富余 FLOPs；REST/Suffix 的仓库/树主要占 CPU 内存，查询与建树延迟可被计算掩盖；验证成本用第 1 单元模型；候选池/树越大，命中率与内存/维护成本同时上升；采样下的分布保证依赖正确验证实现。

## 推导与机制：候选来源、验证与收益边界

### Lookahead：用 FLOPs 换并行步数

普通 Jacobi 解码把未来多个位置一起猜、一起更新，但只利用上一轮轨迹（近似 2-gram），候选质量有限。Lookahead 保留最近 $N-1$ 轮窗口，沿时间轴读更长的 n-gram 放入池；窗口固定后每步只维护 $W\times N$ 个位置，旧 token 从时间与序列两维淘汰。池里的 n-gram 来自目标模型在轨迹上的输出（可选地用 prompt 构建），因此更接近目标分布；验证分支从池中挑与当前末 token 匹配的候选，一次前向并行检查多个不相交 n-gram，接受从起点匹配上的前缀。

每步参与的 token 位置约为 $(W+G)(N-1)$。论文在 $N=5$ 时给出的推荐配置为 7B/13B/34B 对应 $W=G=15,10,7$，即约 120、80、56 倍每步 FLOPs。若 GPU 访存受限（权重与 KV 读取是瓶颈），额外 FLOPs 只带来有限墙钟变慢，于是有机会用“更少步数”换出净加速；若已 compute-bound（大 batch、短上下文、算力饱和），每步时间近似随 FLOPs 增长，投机可能变慢。论文报告 A100 上 MT-Bench 最高约 1.8 倍、代码补全多卡强扩展最高约 4 倍；RTX 3090（算力较低）MT-Bench 收益约 30%，A100 超过 50%（$N=5$，特定设置）——同一算法在不同 GPU 上收益不同，本质是 FLOPs/带宽比不同。

池中候选越多、$G$ 越大，单步可验证 n-gram 越多，但每步位置数与验证成本也增加；论文消融显示只有 lookahead 或只有 verification 都不如平衡配置。贪心验证要求候选与目标贪心一致；采样用论文的渐进验证并丢弃不匹配前缀，报告保持分布；若改为近似接受则不保证。

### REST：检索候选与 Trie 剪枝

REST 用数据仓库取候选：检索与当前上下文后缀最长匹配的文档，取其后续 token；多个结果共享前缀，用 Trie 合并并按频率剪枝，剩余子树作为草稿树，用树注意力一次验证；从根开始接受匹配 token，遇到第一个不匹配停止。它把“检索质量”变成“草稿质量”：仓库与任务越接近（代码域用代码仓库、对话域用对话语料），命中率越高。论文用 CodeLlama 7B/13B + The Stack 2.7M 代码样本在 HumanEval 报告 2.12–2.36 倍；Vicuna 7B/13B + UltraChat 774K 对话在 MT-Bench 报告 1.62–1.77 倍（单批设置）。这些结果依赖仓库覆盖与命中率；仓库越大，检索、Trie 构建、存储与租户隔离成本越高。

### SuffixDecoding：后缀树、历史计数与自适应长度

SuffixDecoding 把检索做成在线结构：在当前与历史请求的 token 上建后缀树，当前后缀沿树走到 $N_p$，其子路径就是历史出现过的续写。直接用全部路径验证太贵，因此按历史条件频率构造小子树：$C(N)$ 估计父路径后出现 token $N$ 的条件概率，$D(N)$ 是路径条件概率乘积，近似“节点被接受”的历史概率；每次只加 $D$ 最大的子节点，直到预算 $\mathrm{MAX\_SPEC}$。匹配长度 $p$ 越长，历史续写通常越长、接受概率越高，因此 $\mathrm{MAX\_SPEC}=\alpha p$：匹配长则多猜，短则少猜。论文在 SWE-Bench、Text-to-SQL 等 Agent 基准报告最高 5.3 倍、比 EAGLE-2/3 快 2.8 倍、比 Token Recycling 快 1.9 倍（论文报告，依赖 Agent 负载与历史长度）。优势是无需模型、查询快、可利用跨请求重复；弱点是依赖历史重复、开放写作命中率低、全局树随请求增长占 CPU 内存，且需过期、隔离与隐私策略。

### 长上下文与批大小：MagicDec 的边界分析

“投机只适合小 batch”的常见理由是小 batch 时 decode 权重读取受限，投机把一次权重读取摊给多个 token；大 batch 时转为算力受限，多验证 token 增加 FLOPs。MagicDec 指出该判断忽略上下文长度：上下文很长时，每步 HBM 流量主要是 KV 读取，随 batch 与序列长度增长；验证多个 token 仍只读一遍前缀 KV 与权重（草稿侧读自己的 KV），只要草稿 KV 成本可控，额外 FLOPs 可能被“摊薄 KV 读取”抵消。MagicDec 用带稀疏 KV 的草稿模型降低草稿读取，并给出选择草稿策略的模型。

数量级算例（见手算）：Llama3.1-8B 的 BF16 KV 约 128 KiB/token；8k 上下文每序列约 1 GiB KV，batch 32 约 32 GiB，加权重约 16 GB，每步 HBM 流量约 48 GB；而 $2\times8\mathrm{B}\times32$ 的 FLOPs 约 512 GFLOPs。若假设带宽 3 TB/s、BF16 稠密 900 TFLOPS，访存约 16 ms、计算约 0.57 ms，decode 明显访存受限；即使 batch 较大，验证多 token 的额外 FLOPs 仍未触及算力上限，投机有机会正收益。上下文短、batch 大时，权重与 KV 流量占比小、FLOPs 占比高，$\beta$ 上升，投机可能变慢。实际启用应由引擎按当前 batch、上下文、接受率与 SLO 实测决定。

## 算法伪代码与复杂度

下面给出 Lookahead 风格的并行解码主循环（参数与数据结构的细节见论文/实现）。

```text
输入: 前缀 x, 目标模型 P, n-gram 长度 N, 窗口 W, 候选上限 G
输出: 生成的 token 序列
1  C ← 空 n-gram 池
2  window ← 初始 W×N 窗口（可由 prompt 或随机猜测填充）
3  while 未结束:
4      # lookahead branch：对窗口 W 个位置并行做一步 Jacobi 更新
5      for j in 1..W:
6          window[j] ← argmax/sample P(· | 前缀, window 轨迹)
7      # 从窗口轨迹收集新的 N-gram 到池 C，淘汰最旧项
8      C ← update_pool(C, window)
9      # verification branch：从池中取以当前末 token 开头的候选
10     candidates ← lookup(C, prefix=last_token, n=N, max=G)
11     对 candidates 并行前向验证（不相交 n-gram 掩码/树掩码）
12     accept ← 匹配前缀（贪心）或验证算法接受/重采（采样）
13     追加 accept，更新 window 与池；多轮未推进则回退/重置
14     if 继续投机无收益: 回退到普通解码
```

**复杂度**：每步参与计算的 token 位置约为 $(W+G)(N-1)$；注意力成本随前缀长度与窗口大小增长；池 $C$ 占内存约 $O(|C|\cdot N)$，需淘汰与冲突处理。REST 的仓库检索取决于索引结构，Trie 大小与候选数相关；SuffixDecoding 后缀树 $O(n)$ 空间（全局树随历史增长），每步查询约 $O(p)$ 走到节点，再展开 $O(\mathrm{MAX\_SPEC})$ 个候选；两棵树（全局/每请求）避免并发同步。MagicDec 的稀疏 KV 草稿降低草稿侧 KV 读取，但需管理稀疏索引/内存。

## 手算示例：Lookahead 开销、后缀树与长上下文

**1. Lookahead 每步 token 位置与盈亏平衡。** 取 $W=G=15$、$N=5$，则 $(W+G)(N-1)=30\times4=120$ 个输入 token 位置/步；若 $W=G=10$、$N=5$，为 80；若 $W=G=7$、$N=5$，为 56——正好对应论文报告的 7B/13B/34B 约 120/80/56 倍每步 FLOPs（忽略注意力随长度的增长）。若每步额外开销因子为 $f$（墙钟时间相对普通单步），每步平均接受 $b$ 个 token，则净加速约 $b/f$：$f=1.5$、$b=2$ 得 1.33 倍；要 4 倍则需 $b=6$；若 compute-bound 使 $f=20$，$b=2$ 只有 0.1 倍（显著变慢）。所以 Lookahead 的可行域是“有富余 FLOPs + 候选命中率高”。

**2. SuffixDecoding 的 $D$ 值与预算。** 设 $p=2$、$\alpha=2$，则 $\mathrm{MAX\_SPEC}=4$。匹配节点 $D=1$；子节点 A、B、C 计数 60、30、10（共 100），$C=0.6,0.3,0.1$；A 的子节点 A1、A2 计数 48、12（共 60），$C=0.8,0.2$，$D(A1)=0.6\times0.8=0.48$、$D(A2)=0.12$。匹配节点计入预算时，加入 A、A1、B：贡献和 $0.6+0.48+0.3=1.38$，期望接受草稿约 1.38 个（加目标 token 约 2.38 个）；预算更大时可继续展开低 $D$ 分支，但边际贡献递减。

**3. 长上下文 KV 与访存/计算比。** 取 Llama3.1-8B 的公开结构（$L=32$、$H_{kv}=8$、$d_h=128$、BF16 $b=2$）：每 token KV $=2\times32\times8\times128\times2=131{,}072$ B $=128$ KiB。8k 上下文每序列 KV 约 1 GiB，batch 32 约 32 GiB，加权重约 16 GB，每步约 48 GB HBM 流量。若假设 HBM 带宽 3 TB/s，访存约 16 ms；每 token 前向 $2N=16$ GFLOPs，batch 32 约 512 GFLOPs，假设 BF16 稠密 900 TFLOPS，计算约 0.57 ms；访存/计算比约 28 倍，decode 明显访存受限。验证 $\gamma$ 个 token 增加的 FLOPs 在余量内未必触及算力上限，而权重与前缀 KV 仍只读一遍，因此长上下文、中高 batch 下投机仍可能加速。带宽/算力数字为假设值，仅作量级判断。

**4. 短上下文对照。** 若上下文仅 1k、batch 32：每序列 KV 约 128 MiB，32 序列约 4 GiB；加权重 16 GB，总流量约 20 GB，访存约 6.7 ms；计算仍约 0.57 ms，访存/计算比约 12 倍；上下文越短，算力占比越高，验证额外 token 的边际成本越明显。若 batch 继续增大或上下文继续缩短，$\beta$ 进一步上升，Lookahead 或树验证可能变慢，应缩小草稿规模或关闭投机。

## 变体与设计对比

| 方法 | 候选来源 | 额外模型/训练 | 主要成本 | 最适合的负载 | 失效/风险 |
| --- | --- | --- | --- | --- | --- |
| Lookahead | Jacobi 轨迹 + n-gram 池 | 无 | 每步约 $(W+G)(N-1)$ 倍 FLOPs、池内存 | 小批、有算力余量、重复模式多 | 大 batch/算力受限变慢；池命中低；窗口/候选调参 |
| REST | 外部数据仓库按后缀检索 + Trie | 无 | 仓库存储/检索、Trie 构建 | 代码补全、领域语料充足 | 依赖仓库覆盖；开放域命中低；跨租户数据 |
| SuffixDecoding | 当前/历史请求后缀树 | 无 | 后缀树内存、查询/展开 | Agent、多轮精炼、跨请求重复 | 历史重复少则弱；树增长与过期/隔离 |
| MagicDec | 稀疏 KV 草稿模型 + 策略选择 | 有草稿模型 | 草稿权重/KV、稀疏索引 | 中长上下文、高吞吐 batch | 依赖长上下文访存受限；稀疏 KV 精度/实现复杂 |
| 独立草稿模型 | 小模型自回归 | 有 | 两套权重/KV | 通用、小中 batch | 高 batch 算力受限；维护成本（见第 1 单元） |

再看批大小与上下文的 regimes：

| 区间 | decode 主要瓶颈 | 投机/并行解码的预期 | 引擎动作 |
| --- | --- | --- | --- |
| 小 batch、短上下文 | 权重读取 | 单步摊薄明显，收益通常最大 | 可启用 Lookahead/树/草稿；按接受率调参 |
| 小 batch、长上下文 | KV 读取 + 权重 | 验证多 token 仍读一遍前缀 KV，收益取决于草稿成本 | 可用稀疏 KV 草稿；控制候选 KV 内存 |
| 大 batch、短上下文 | 算力（GEMM/注意力） | 额外验证 token 的 $\beta$ 高，可能变慢 | 缩小步数/树，或关闭投机 |
| 大 batch、长上下文 | KV 带宽 | 访存主导时仍可能受益（MagicDec 类） | 实测 accept、带宽/SLO 后决定；避免只看 batch |

这些区间不是硬阈值：模型大小、精度、GPU 带宽/算力比、上下文长度、输出长度与 SLO 都会移动边界；引擎应记录每次开关前后的延迟、吞吐与接受率。

## 常见误区、反例与失效条件

1. **误区：不用草稿模型就没有额外成本。** Lookahead 每步要多算约 $(W+G)(N-1)$ 个 token 位置，REST/SuffixDecoding 要建 Trie/后缀树、维护池、做检索与候选展开，验证仍要目标模型前向；候选 KV 还要显存。高批或算力受限时这些成本会直接暴露为变慢。判断标准是总时间，不是“有没有第二个模型”。

2. **误区：n-gram/检索/后缀候选一定无损。** 输出分布是否保持取决于验证规则：贪心匹配只在目标也是贪心时一致；采样需要按概率接受/残差重采或树感知的拒绝规则。若把“检索到候选”或“字符串匹配”当作接受条件并直接用于采样，分布会偏移；若使用典型接受，则明确是有损近似。还要确认候选的 tokenizer、位置编码与 mask 正确，避免把错误上下文送进目标模型。

3. **误区：Lookahead 适合所有负载，候选越多越好。** 论文自己指出主要限制是额外 FLOPs；需要 GPU 有富余算力，compute-bound 环境（大 batch）可能变慢。$G$、$W$、$N$ 增大都会增加每步位置数；当接受率不再上升时，更多候选只是浪费验证。论文不同 GPU 的结果（A100 与 RTX 3090）已经说明硬件算力/带宽比会改变收益。

4. **误区：投机在大 batch 下总没有收益。** 短上下文、大 batch 时可能成立；但长上下文时 KV 读取主导，验证多 token 仍读一遍前缀 KV，且稀疏 KV 草稿能降低草稿成本，MagicDec 报告 batch 32–256 的加速（特定模型、硬件、任务，预印本）。反之，小 batch 也不是必然加速：候选命中率低、每步 FLOPs 过高、池/树维护慢时仍可能负收益。



**失效条件**：候选池/树命中率低；验证 mask/位置编码错误；候选与目标 tokenizer 不一致；采样验证使用近似接受；候选 KV 未回滚；Lookahead 窗口在 compute-bound GPU 上过宽；REST 仓库包含敏感/过期数据；Suffix 全局树跨租户污染；长上下文候选 KV 超显存；候选验证与连续批处理/树注意力内核不兼容；CUDA Graph 因窗口/候选数变化重捕获。

## 2024 年后的前沿与开放问题

[Lookahead](source:lookahead)（预印本，2024）提出无辅助模型/数据仓库的精确并行解码，用二维窗口、n-gram 池与验证分支在单/多 GPU 上以 FLOPs 换步数；报告 MT-Bench 最高约 1.8 倍、多 GPU 代码补全约 4 倍，并明确说明主要限制是额外计算、compute-bound 大 batch 可能变慢。[REST](source:rest-2023)（会议，NAACL 2024）用外部数据仓库检索与 Trie 剪枝做即插即用投机，在代码与对话仓库上报告 1.62–2.36 倍（单批）。[SuffixDecoding](source:suffixdecoding-2024)（预印本，2024；来源标注为 NeurIPS 2025 Spotlight）用后缀树与自适应 $\mathrm{MAX\_SPEC}=\alpha p$，在 SWE-Bench、Text-to-SQL 等 Agent 基准报告最高 5.3 倍、比 EAGLE-2/3 快 2.8 倍。[MagicDec](source:magicdec-2024)（预印本，2024）分析 batch 与上下文长度下的瓶颈迁移，用稀疏 KV 草稿在 Llama3.1-8B、batch 32–256 上报告最高 2.51 倍。运行时侧，[SGLang 自适应投机文档](source:sglang-adaptive-spec-doc)（官方文档，2026）按 batch 分档调整草稿步数，说明“按负载自适应启停”已成为引擎特性；[EAGLE-3](source:eagle3-2025)（预印本，2025）则在模型侧继续提高接受长度，与本单元的无模型方法形成互补。

**开放问题**：① 如何在引擎内低开销地在线估计候选命中率/接受长度，并按负载切换 n-gram、后缀、模型草稿与关闭投机？② 窗口/候选参数如何按 GPU 算力/带宽比自动选择？③ 全局后缀树/检索仓库的过期、租户隔离、隐私与内存治理如何兼顾命中率与安全？④ 长上下文下稀疏 KV 草稿的分布偏差与索引维护如何平衡？⑤ 采样下如何为不相交 n-gram 与后缀树实现严格等价验证并保持低延迟？⑥ 在推理/Agent 长会话下，无模型方法与模型草稿、MTP/自适应如何组合？

## 自测与面试追问

以下题目用于自测。

**1. 概念：Lookahead 的 Jacobi 思想与贪心解码是什么关系？为什么它能一次接受多个 token？** Jacobi 迭代把未来多个位置一起猜、一起按模型输出更新；对贪心解码，若窗口收敛到固定点（本次预测与上一轮相同），每个位置都是其前缀下的 argmax，与逐 token 贪心链一致。Lookahead 用二维窗口从轨迹中抽取多个 n-gram 放入池，验证分支并行检查候选，能从当前末 token 匹配出超过 1 个 token 的前缀，因此一次推进多个 token。

**2. 计算：$W=G=15$、$N=5$ 时 Lookahead 每步约多少 token 位置？若每步墙钟开销因子 $f=1.5$、平均接受 $b=2$，净加速多少？** $(15+15)(5-1)=120$ 个位置；$f=1.5$、$b=2$ 时净加速约 $2/1.5=1.33$ 倍；要到 4 倍需 $b=6$；若 compute-bound 使 $f=20$，则只有 0.1 倍。

**3. 计算：SuffixDecoding 中 $p=2$、$\alpha=2$，节点 A/B/C 计数 60/30/10，A 的子节点 A1/A2 计数 48/12；求 $D$ 与预算内候选。** $\mathrm{MAX\_SPEC}=4$；$C(A)=0.6$、$C(B)=0.3$、$C(C)=0.1$；$D(A)=0.6$、$D(B)=0.3$、$D(C)=0.1$；$C(A1)=0.8$、$C(A2)=0.2$，$D(A1)=0.48$、$D(A2)=0.12$。若匹配节点计入预算，加 A、A1、B，贡献和 1.38。


## 参考资料

- [Lookahead](source:lookahead)：预印本（2024）；二维窗口、n-gram 池与验证分支。
- [REST](source:rest-2023)：会议（NAACL 2024）；检索、Trie 剪枝与树验证。
- [SuffixDecoding](source:suffixdecoding-2024)：预印本（2024）；后缀树与自适应草稿长度。
- [MagicDec](source:magicdec-2024)：预印本（2024）；长上下文/批大小边界与稀疏 KV 草稿。
- [Speculative Decoding](source:speculative-decoding)：同行评议（ICML 2023 Oral）；验证与加速比基线。
- [EAGLE-3](source:eagle3-2025)：预印本（2025）；模型侧草稿对照。

## 覆盖检查与边界

本单元覆盖简报第 4 单元全部要点：Lookahead 用 n-gram 池记录已生成片段、并行猜测并验证；不改变模型结构与输出分布（在严格验证与相同精度下），但需要更多前向计算换并行步数；Lookahead、REST、SuffixDecoding 均不依赖草稿模型，自投机/多 token 预测系统统一归入 [多 token 预测与自适应投机](unit:sys.inf.spec.mtp)；批大小与序列长度会改变投机收益，引擎需自适应启用或关闭。手算包含 Lookahead 开销、SuffixDecoding 的 $D$ 值、长上下文 KV 与访存/计算比。边界：拒绝采样与加速比推导见 [草稿-验证与接受率](unit:sys.inf.spec.draft)；模型草稿见 [Medusa 多头预测](unit:sys.inf.spec.medusa) 与 [EAGLE 特征级草稿](unit:sys.inf.spec.eagle)；KV 管理归 [KV Cache 与自回归解码](topic:sys.inf.kv)，调度/批处理归 [连续批处理与内存管理](topic:sys.inf.batching)，推理负载归 [推理负载与 Test-Time Scaling 服务](topic:sys.inf.reasoning)。

---
uid: sys.inf.spec.mtp
kind: unit
title: "多 token 预测与自适应投机"
description: "梳理 MTP 的训练目标与 DeepSeek-V3 的推理复用、EAGLE-3 的多层特征与 training-time test，以及引擎按接受率与批大小自适应调整草稿步数的监控与回退。"
order: 5
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

前四个单元的草稿器大多是“外挂”的：独立小模型、附加头、特征级 draft 头、n-gram/检索/后缀。外挂路线有两个长期问题：草稿与目标分布之间存在训练目标与领域差异，接受率受模型、领域、量化与模板影响；草稿步数通常是静态配置，而最优值随负载变化——低接受率时多走草稿浪费算力，高接受率时步数太小又吃不到收益；高批大小下浪费的草稿步还会乘上批内序列数。

多 token 预测（MTP）从训练侧回答第一个问题：预训练时就要求模型预测未来多个 token，让多步预测成为模型自身的一部分；推理时可丢弃这些模块按普通解码，也可把它们当作内置草稿做自投机。自适应投机从运行时回答第二个问题：引擎按 batch 分档跟踪接受长度，动态调整草稿步数与候选数。本单元讨论 MTP 的训练/推理收益、EAGLE-3 的 TTT 协同，以及 PD/批量/量化下的监控与回退。

学完本单元，你应能：① 写出 MTP 损失与 DeepSeek-V3 的 MTP 模块公式；② 解释训练期 MTP 与推理期复用；③ 说明自适应步数策略（按 BS 的 EMA、候选项、滞回、上限）；④ 手算净收益；⑤ 设计 PD/批量/量化下的监控与回退。

## 先修与直觉

先读 [草稿-验证与接受率](unit:sys.inf.spec.draft) 的 $\alpha,c,\beta,\gamma$ 成本模型与 [EAGLE 特征级草稿](unit:sys.inf.spec.eagle) 的 EAGLE-3；批量见 [连续批处理与内存管理](topic:sys.inf.batching)，PD 见 [分布式推理与分离部署](topic:sys.inf.distributed)，量化见 [量化与压缩](topic:sys.inf.quant)。

直觉上，普通语言模型像“只练下一步”的棋手；MTP 像训练时要求棋手同时给出后三步走法，多出来的预测头/模块共享主干表示，迫使主干学习更长计划；推理时这些头可当草稿，先猜几步再由主模型确认。自适应投机像根据棋手近期命中率与当前桌数决定“这步多算几步还是少算”：命中率高、桌数少时多算；命中率低、桌数多时少算或不算。

直觉的边界：MTP 增加训练目标、模块参数与训练计算，并非零；MTP 头不代表任意模型、量化与批大小下都能加速；自适应策略用 EMA、档位、滞回与上限做折中，可能滞后、振荡或在稳定负载上不如手工调参。

## 严格定义、符号与假设

**MTP 训练目标（多头并行）**：共享主干产生表示 $z_{t:1}$，第 $i$ 个头 $f_{h_i}$ 与共享 unembedding $f_u$ 并行预测未来 $n$ 个 token：

$$
\mathcal L_n=-\sum_t\log P_\theta(x_{t+n:t+1}\mid x_{t:1})
=-\sum_t\sum_{i=1}^{n}\log P_\theta(x_{t+i}\mid z_{t:1}),
$$

其中 $P_\theta(x_{t+i}\mid z)=\operatorname{softmax}(f_u(f_{h_i}(z)))$。论文用逐头交叉熵与重计算避免物化 $n\times V$ 的 logits，报告训练时间无显著额外开销。

**DeepSeek-V3 的 MTP 模块**：用 $D$ 个顺序模块预测额外 $D$ 个 token（配置 $D=1$）。第 $k$ 个模块含共享 Embedding、共享 OutHead、Transformer block $\mathrm{TRM}_k$ 与投影 $M_k\in\mathbb R^{d\times 2d}$：

$$
h_i^{\prime k}=M_k\bigl[\operatorname{RMSNorm}(h_i^{k-1});\operatorname{RMSNorm}(\operatorname{Emb}(t_{i+k}))\bigr],
$$

$$
h_{1:T-k}^{k}=\operatorname{TRM}_k\bigl(h_{1:T-k}^{\prime k}\bigr),\qquad
P_{i+k+1}^{k}=\operatorname{OutHead}(h_i^k),
$$

$k=1$ 时 $h_i^{0}$ 是主干表示。第 $k$ 深度损失 $\mathcal L_{\mathrm{MTP}}^k=\mathrm{CE}(P_{2+k:T+1}^k,t_{2+k:T+1})$，总损失 $\mathcal L_{\mathrm{MTP}}=\frac{\lambda}{D}\sum_{k=1}^{D}\mathcal L_{\mathrm{MTP}}^k$，与主模型下一 token 损失联合优化。**推理复用**：可丢弃 MTP 模块按普通模型服务，也可复用为投机草稿；报告第二 token 接受率约 85%–90%、约 1.8 倍 TPS（技术报告/预印本，2024）。

**自适应投机（SGLang 文档，2026）**：`speculative_num_steps` 控步数、`speculative_num_draft_tokens` 控候选 token 数；候选档位 $\mathcal S$，每个 BS 区间有独立槽位，保存 EMA、档位与 CUDA Graph；全局参数 `ema_alpha`（默认 0.2）、`warmup_batches`（10）、`update_interval`（5）、`up_hysteresis`（0）、`down_hysteresis`（-0.25）、`ceiling_coeff`（0，关闭）：

$$
m_t=\eta\,\ell_t+(1-\eta)m_{t-1},\qquad
g^\star=\operatorname{clamp}\bigl(\operatorname{round}(m_t)+1,\ \min\mathcal S,\ \max\mathcal S\bigr),
$$

$\ell_t$ 为当前验证批平均接受长度，$\eta$ 为 `ema_alpha`。自适应仅支持 `EAGLE`/`EAGLE3` 且 `speculative-eagle-topk=1`，否则退回静态设置。

## 推导与机制：MTP、EAGLE-3 与自适应控制

### MTP 训练与推理复用

MTP 让共享主干的 $n$ 个头并行预测未来 $n$ 个 token，主干必须支持不同偏移的预测，相当于增加多步监督；论文报告 13B 模型 HumanEval 多解 12%、MBPP 多解 17%，4-token 预训练在宽批范围内最多约 3 倍加速（预印本，2024）。共享主干与 unembedding 避免 $n$ 份模型，但仍增加输出头/模块、激活/logits 计算与 MTP 损失；DeepSeek-V3 的 MTP 模块是带 Transformer block 的完整模块（$D=1$），只是通过共享嵌入/输出头、流水线物理共享等工程手段压低。推理丢弃 MTP 时无额外成本；启用为草稿时每草稿 token 要多算模块与输出头，必须计入 $c$ 与 $\beta$。“无额外训练开销”依赖实现与配置；评估应分别报告训练成本、推理吞吐/延迟与质量。

Meta 的 MTP 用贪心自投机：额外头提出多个候选再由同一模型验证，报告 7B 4-token 代码 3.0 倍、平均 2.5/3 个建议被接受，文本 2.7 倍（预印本，2024）。DeepSeek-V3 把第二 token 预测作为草稿，报告接受率 85%–90%、约 1.8 倍 TPS。共同点是草稿来自模型自身多步表示、无需额外小模型；不同点是 Meta 多头共享主干、DeepSeek-V3 用顺序模块（$D=1$），且 MTP 首先是训练目标。自投机成本非零：$\gamma=1$、$\beta=0$ 时 $\mathbb E[N]=1+\alpha$、$S=(1+\alpha)/(1+c)$，需 $c<\alpha$；$\alpha=0.875$、$c=0.05$ 得 1.786，$c=0.15$ 时 1.63。

### EAGLE-3 的 training-time test

EAGLE 系列见 [EAGLE 特征级草稿](unit:sys.inf.spec.eagle)：EAGLE-3 去掉特征预测损失、融合低/中/高多层特征，并用 training-time test（TTT）在训练中模拟多步自回归、把草稿自身输出喂回，以对齐训练与推理输入。论文报告约 8 倍数据带来约 1.4 倍于 EAGLE-2 的延迟加速、最高 6.5 倍（预印本，2025）。这与 MTP 互补：MTP 在预训练目标中加多步监督，EAGLE-3 在外挂草稿中用训练时测试模拟推理。

### 自适应控制：按 batch 分档与开销结构

第 1 单元边际条件表明最优 $\gamma$ 随 $\alpha$ 上升、随 $c$、$\beta$ 上升；$\alpha$ 随负载变化，$\beta$ 随 batch 上升（decode 从访存受限转向算力受限），高 BS 时每个被浪费的草稿步都乘以批内序列数。因此全局静态 `num_steps` 无法同时服务低 BS 与高 BS；SGLang 文档按 BS 区间分别维护 EMA。默认保守配置在 BS 8–31 允许 `[0,1,3]`、BS 32–63 允许 `[0,1]`、BS≥64 锁定 step=0。策略用 $\operatorname{round}(m_t)+1$ 作为目标，接受长度高时多试探一步、低时收缩；`warmup_batches`、`update_interval`、滞回与 `ceiling_coeff` 分别处理噪声、切换频率、切换门槛与高 BS 过度投机。切换在 round 完成后发生；每个候选档位拥有自己的 CUDA Graph，切换是引用交换而非在线重捕获，因此只支持部分算法与 top-k 约束。

### 与 PD、批量、量化叠加及回退

batch 同时改变 $\alpha$ 的统计口径与 $\beta$；EMA 应按 BS 槽位聚合。PD 分离后 MTP/草稿只在 decode 池运行，decode 池的 batch、上下文与并发决定 $\beta$ 与接受率；KV 传输不改变 logits，但可能影响 KV 精度/布局与缓存命中，应按池与模型分别监控。量化目标改变 $p$ 与验证残差，量化草稿改变 $q$，量化 KV 改变注意力输出；草稿与目标量化配置不一致时接受率可能下降，典型接受的阈值与熵也需重标；应在量化前后测接受长度、吞吐与质量，必要时同步精度或重训/重标草稿。长 CoT 与多轮会话可能提高重复命中率，但长上下文与高并发也提高 $\beta$ 与 KV 压力（见 [推理负载与 Test-Time Scaling 服务](topic:sys.inf.reasoning)）。

监控：SGLang 通过 `/server_info` 查看 `speculative_num_steps` 与 `avg_spec_accept_length`；还应记录每深度接受率、草稿生成/接受 token、草稿与验证耗时、吞吐、TPOT/TTFT、OOM 与 BS 槽位切换次数。回退触发：接受长度持续低于阈值、开/关投机吞吐或延迟为负、OOM、质量/分布异常、草稿缺失或版本不匹配、量化后接受率显著下降、PD 池切换导致异常。回退动作：降为 [0] 或关闭投机、恢复静态保守配置、回滚草稿/量化配置、按 BS 槽位隔离；自动化策略须保留人工可审计的配置与回滚开关。

## 算法伪代码与复杂度

```text
输入: 候选档位 S(bs), 初始步数 g0, EMA 系数 η, warmup, update_interval,
      up/down hysteresis, ceiling_coeff, 当前 batch size B
每轮调度:
1  slot ← bs_slot(B); 状态 state ← slot.current_state
2  if round > warmup and round % update_interval == 0:
3      target ← clamp(round(slot.ema) + 1, min(S), max(S))
4      if ceiling_coeff > 0: target ← min(target, ceil_ratio(slot.ema))
5      if target > state.steps + up_hysteresis: 选择更大档位
6      if target < state.steps + down_hysteresis: 选择更小档位
7  # 切换只在轮次边界，引用交换对应 CUDA Graph/后端状态
8  用 state.steps 跑草稿与验证，得到 avg_accept_len 与耗时
9  slot.ema ← η * avg_accept_len + (1-η) * slot.ema
10 记录 avg_spec_accept_length/耗时/吞吐/OOM；若健康检查失败: 关闭投机或回退
```

**复杂度**：每轮自适应判断是 $O(1)$ 的档位比较与 EMA 更新；按 BS 槽位存储状态与候选档位 CUDA Graph 会占额外显存与捕获时间；档位越多、BS 档位越细，内存与启动成本越高。MTP 推理的每轮成本约为 $1+(c+\beta)\gamma$（第 1 单元模型），其中 $\gamma$ 由所选档位决定；训练侧 MTP 的成本是额外模块参数、激活与损失计算。PD/量化监控的采样与日志应有速率限制，避免监控本身成为瓶颈。

## 手算示例：DeepSeek-V3 接受率、SGLang 部署与 EMA

**1. DeepSeek-V3 MTP 的粗略加速核对。** 报告第二 token 接受率 85%–90%，取 $\alpha=0.875$；$D=1$ 即 $\gamma=1$，$\mathbb E[N]=1+\alpha=1.875$。若草稿模块相对主模型一步的成本 $c=0.05$、$\beta=0$，则 $S=1.875/1.05=1.786$，与报告约 1.8 倍 TPS 接近；若 $c=0.10$，$S=1.705$。训练侧 MTP 成本未体现在这个简单式子里，需单列训练 GPU 小时与推理吞吐。

**2. SGLang MTP 部署（DeepSeek-V3，H200）。** 案例 1：16 张 H200、每 rank 2 并发、输入 65,536、输出 4,096；基线（无 MTP、无 overlap）51.0 tok/s/rank；仅 overlap 60.4；MTP 3-token window、topk=1 为 81.5 tok/s/rank、接受长度 2.18；4-token window、topk=1 为 82.0 tok/s/rank、接受长度 2.44。相对基线，4-token 提升 $82.0/51.0=1.608$（约 +60.8%）；3-token 与 4-token 吞吐只差 0.5 tok/s，而接受长度增 0.26。用常数 $\alpha$ 模型由 $\mathbb E[N]=2.44$、$\gamma=4$ 反推，$(1-\alpha^5)/(1-\alpha)=2.44$ 得 $\alpha\approx0.632$；3-token 的 2.18 对应 $\alpha\approx0.60$。案例 2：128 张 H200、128 并发/rank、输入 2,000、输出 100、topk=1、draft_token_num=2，相对基线约 +14.2%；高并发下边际收益缩小。博客提示其时实现尚未支持 overlap scheduling，新版本需查文档。

**3. 自适应 EMA 与步数目标。** 设 `ema_alpha=0.2`、初始 EMA $m_0=2.0$、候选档位 `[1,3,7]`、当前步数 3：

| 轮次 | 观测 $\ell_t$ | 更新后 EMA $m_t$ | 目标 $\operatorname{round}(m_t)+1$ | 动作（示意） |
| ---: | ---: | ---: | ---: | --- |
| 1 | 2.8 | $0.2\times2.8+0.8\times2=2.16$ | 3 | 维持 3 |
| 2 | 1.0 | $0.2\times1+0.8\times2.16=1.928$ | 3 | 维持 3 |
| 3 | 0.6 | $0.2\times0.6+0.8\times1.928=1.6624$ | 3 | 维持 3 |
| 4 | 0.5 | $0.2\times0.5+0.8\times1.6624=1.4299$ | 2 | 低于 3 且越过下降滞回阈值，下调档位 |

目标 2 不在候选档位 `[1,3,7]` 中，具体取哪一档以实现为准；这里演示 EMA 平滑与“持续低观测才触发下调”。若只看单轮 0.6 就降档，容易在噪声中切换；`warmup_batches`、`update_interval` 与滞回正是为此。


## 变体与设计对比

| 方案 | 训练目标/来源 | 推理复用方式 | 草稿成本 | 报告收益与条件 | 代价/边界 |
| --- | --- | --- | --- | --- | --- |
| Meta MTP（2024） | 训练时 $n$ 个并行头共享主干，辅助损失 | 额外头一次提议多个 token，同模型贪心自投机 | 每个草稿 token 走一个头/层，低于目标模型 | 13B 代码提升；4-token 7B 代码约 3.0 倍、平均接受 2.5/3（特定设置） | 训练增加头/激活；自投机为贪心设置；高批需评估 |
| DeepSeek-V3 MTP（2024） | 顺序 MTP 模块 $D=1$，共享 Embedding/OutHead，加入预训练损失 | 可丢弃按普通模型服务，或复用为投机草稿 | 一个 MTP Transformer block + 投影/输出 | 第二 token 接受 85–90%，报告约 1.8 倍 TPS | 训练与部署成本需单列；接受率依赖模型/数据 |
| EAGLE-3（2025） | 外挂草稿、去特征预测、多层特征 + TTT | 外挂 draft 头 + 目标验证/树 | 单层 decoder 量级；训练数据约 8 倍 | 最高 6.5 倍、较 EAGLE-2 约 1.4 倍（批大小 1 等） | 需目标特征训练；换基座重训 |
| 静态投机（如固定 $\gamma$） | 与草稿器相同 | 固定步数/候选 | 配置简单 | 调好时稳定 | 负载变化时次优；高 BS 浪费；需人工调参 |
| 自适应投机（SGLang 2026） | 不改草稿训练 | 按 BS 槽位 EMA 选步数档位；切换 CUDA Graph | 额外档位图/状态显存 | 文档默认保守、可配置激进；适合接受率随时间变化 | 仅部分算法/topk；滞后/振荡；稳定负载未必优于手工调参 |

再看系统因素对接受率/成本的影响：

| 因素 | 对接受率 $\alpha$ 的影响 | 对成本 $c,\beta$ 的影响 | 监控/缓解 |
| --- | --- | --- | --- |
| 批大小增大 | 统计口径变化，可能下降 | 验证 $\beta$ 上升、浪费乘批大小 | 按 BS 槽位统计；缩小步数/关闭投机 |
| PD 分离 | decode 池接受率随池批/上下文变化 | 草稿/MTP 只在 decode 池；KV 传输与布局有成本 | 按池监控；预填与解码独立配置；回退开关 |
| 量化目标/草稿 | 分布变化，接受率可能下降 | 草稿成本降低，但可能需重标/重训 | 量化前后 A/B；对齐精度；典型接受阈值重标 |
| 长上下文 | 草稿/历史模式可能变好或变差 | KV 读取与候选 KV 内存增加；可能更访存受限 | 按上下文长度分层监控；限制树/候选 |

## 常见误区、反例与失效条件

1. **误区：MTP 训练“没有开销”，所以推理加速是纯赚。** Meta 论文用内存高效实现报告训练时间无显著额外开销；DeepSeek-V3 通过共享 Embedding/OutHead、DualPipe 放置降低额外开销。但这依赖实现与规模：MTP 仍增加模块参数、激活、logits 与损失计算；推理启用 MTP 时每草稿 token 要算模块与输出头。应分别报告训练成本与推理收益，不能把“无额外开销”当架构定律。

2. **误区：MTP 接受率高就等于同比例加速。** DeepSeek-V3 第二 token 接受率 85–90%、报告 1.8 倍 TPS，这已经是“高接受率 + 较低草稿成本”的结果；若草稿成本 $c$ 从 0.05 升到 0.15，$\alpha=0.875$ 时 $S=1.875/1.15=1.63$。高批下验证 $\beta$ 上升、失败草稿乘批大小，收益还会下降。SGLang 案例 1 中 4-token 比 3-token 接受长度增加 0.26，但吞吐几乎不变，说明接受长度只是中间量。

3. **误区：MTP 与 EAGLE-3 是同一件事。** MTP 是一种训练目标/架构（多头并行或顺序模块），可在推理时复用为草稿，也可丢弃；EAGLE-3 是外挂特征级草稿架构，使用多层特征与 training-time test，目标模型本身不因它而改变预训练目标。两者可组合（如目标模型带 MTP，再外挂 EAGLE 草稿），但训练成本、模块位置、共享方式与推理复用不同。阅读“多 token 预测”时应先问：是训练目标、草稿模型，还是二者兼有？

4. **误区：自适应投机总是更好，且不需要监控。** SGLang 文档明确：若负载稳定、单一静态配置已调好，自适应可能没有帮助；自适应仅支持 EAGLE/EAGLE3 且 topk=1，回退静态；EMA、候选档位、滞回与上限都需要调参，档位切换还占额外 CUDA Graph/显存。接受率指标有噪声，切换可能滞后或振荡；没有监控与回退的自适应可能把问题从“步数不合适”变成“频繁切换/显存不足”。



**失效条件**：模型无 MTP 模块或引擎不支持对应算法；自适应配置不满足时静默回退；高 BS/短上下文使 $\beta$ 上升；量化/PD/树分支导致接受率下降；EMA 被异常请求污染；候选档位图显存不足；草稿与目标版本不一致；训练 MTP 权重影响主模型质量。

## 2024 年后的前沿与开放问题

[DeepSeek-V3](source:deepseek-v3-2024)（技术报告/预印本，2024）把 MTP 作为预训练目标，给出顺序模块结构、共享嵌入/输出头与训练损失，报告第二 token 接受率 85%–90%、约 1.8 倍 TPS；MTP 只是其推理加速组合的一部分（另含 MLA、DeepSeekMoE、FP8、大规模 EP）。[MTP 论文](source:mtp-2024)（预印本，2024）提出多头共享主干的多 token 预测，报告 13B 模型代码任务提升、4-token 自投机在宽批范围内最高约 3 倍加速；其“无额外训练开销”依赖内存高效实现。[EAGLE-3](source:eagle3-2025)（预印本，2025）用多层特征融合与 training-time test 改进外挂草稿，报告最高 6.5 倍、较 EAGLE-2 约 1.4 倍（批大小 1 等）。运行时方面，[SGLang MTP 实践](source:sglang-mtp-blog)（官方博客，2025）报告 DeepSeek-V3 在 16/128 张 H200 的部署：小规模低并发下约 60% 吞吐提升、大规模 128 并发下 +14.2%，并给出 `draft_token_num` 最佳实践；[SGLang 自适应投机文档](source:sglang-adaptive-spec-doc)（官方文档，2026）给出按 BS 槽位的 EMA、候选档位、滞回、上限、CUDA Graph 切换、监控指标与默认保守配置。

**开放问题**：① MTP 的损失权重、深度 $D$、模块结构与推理草稿成本如何联合优化，给出可复现的训练-推理收益曲线？② 原生 MTP 与外挂 EAGLE/自适应如何组合，何时共享/独立训练？③ 自适应策略如何按请求类型/上下文/量化分层并避免振荡与冷启动？④ PD 与量化叠加下，跨池/跨精度接受率漂移如何建模、监控与自动回退？⑤ 长 CoT/Agent 长会话下，MTP/自适应与后缀缓存、KV 压缩、推理预算如何协同？⑥ 如何统一报告训练成本、吞吐、延迟、质量与接受率，避免只报最高加速倍数？

## 自测与面试追问

**1. 概念：MTP 的训练目标与推理复用是什么关系？为什么推理时可以丢弃 MTP 模块？** MTP 在训练时要求模型同时预测未来多个 token（多头并行或顺序模块），作为辅助/联合目标；推理时这些头/模块不是普通下一 token 预测所必需，因此可丢弃，仅用主模型按标准解码运行；也可复用它们作为草稿器，用目标模型验证。丢弃不改变主模型结构；复用则增加草稿成本 $c$，需按第 1 单元公式评估净收益。

**2. 计算：DeepSeek-V3 第二 token 接受率取 0.875、$\gamma=1$、$c=0.05$、$\beta=0$，求 $\mathbb E[N]$ 与加速比；若 $c=0.15$ 呢？** $\mathbb E[N]=1+\alpha=1.875$；$S=1.875/(1+0.05)=1.786$；$c=0.15$ 时 $S=1.875/1.15=1.630$。若 $D>1$ 或 $\gamma$ 增大，需用 $\mathbb E[N]=(1-\alpha^{\gamma+1})/(1-\alpha)$ 与 $(1+(c+\beta)\gamma)$ 重算。

**3. 计算：EMA 初始 2.0、$\eta=0.2$，连续观测 2.8、1.0、0.6，求每次更新后的 EMA 与目标步数。** 2.16、1.928、1.6624；目标 $\operatorname{round}(m)+1$ 分别为 3、3、3（round(1.6624)=2）。再观测 0.5 时 EMA=1.4299，目标为 2，可能触发下调（是否切换取决于候选档位与滞回）。


## 参考资料

- [DeepSeek-V3](source:deepseek-v3-2024)：技术报告（预印本，2024）；MTP 模块、损失与 85–90% 接受率/1.8 倍 TPS。
- [MTP 论文](source:mtp-2024)：预印本（2024）；多头并行 MTP 与贪心自投机。
- [EAGLE-3](source:eagle3-2025)：预印本（2025）；多层特征、training-time test 与数据扩展。
- [SGLang MTP 实践](source:sglang-mtp-blog)：官方博客（2025）；MTP 部署、接受长度与最佳实践。
- [SGLang 自适应投机](source:sglang-adaptive-spec-doc)：官方文档（2026）；按 BS 槽位的 EMA、档位、滞回与监控。
- [EAGLE-2](source:eagle2)：预印本（2024）；动态草稿树对照。

## 覆盖检查与边界

本单元覆盖简报第 5 单元全部要点：MTP 在训练中学习多步预测，推理时复用目标模型权重/特征作为草稿；EAGLE-3 融合多层特征并做 training-time test 提高接受长度；自适应步数按负载/接受率调整草稿深度与候选数；MTP 训练成本与推理收益需按模型与部署配置评估；与 PD、批量、量化叠加时接受率变化，需监控与回退。边界：拒绝采样与加速比见 [草稿-验证与接受率](unit:sys.inf.spec.draft)；EAGLE 草稿见 [EAGLE 特征级草稿](unit:sys.inf.spec.eagle)；Medusa 见 [Medusa 多头预测](unit:sys.inf.spec.medusa)；无模型并行见 [Lookahead 与并行解码](unit:sys.inf.spec.lookahead)。KV 管理归 [KV Cache 与自回归解码](topic:sys.inf.kv)，调度/批处理归 [连续批处理与内存管理](topic:sys.inf.batching)，推理负载归 [推理负载与 Test-Time Scaling 服务](topic:sys.inf.reasoning)。

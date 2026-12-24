# 写作简报 · 混合专家模型（MoE）

- 主题 ID：`core.arch.moe`
- 所属方向：`core.arch` · Transformer 与模型架构
- 主题页文件：`src/content/handbook/core/arch/moe.md`
- 单元目录：`src/content/handbook/core/arch/moe/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.arch.block, fnd.dl.neural
- 相关主题：core.pretrain.scaling, sys.train.parallel, core.arch.families, core.arch.efficient
- 方向调研笔记：`docs/core-theory/research/core.arch.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

混合专家（MoE）用稀疏路由让每个 token 只激活部分专家，在相同计算量下扩大总参数量。核心问题包括路由算法（top-k、expert choice）、负载均衡与容量因子、专家专化与细粒度切分、专家并行通信，以及如何稳定地缩放至千亿级参数。DeepSeek-V3、Mixtral、OLMoE 等代表展示了大模型稀疏化的不同路线。

## 本模块知识单元（按顺序写独立文件）

### 1. 稀疏路由与门控（`core.arch.moe.routing`）
- 文件：`src/content/handbook/core/arch/moe/routing.md`
- order：1
- 摘要：路由器为每个 token 计算专家分布并选择 top-k 专家，输出由被选专家按门控权重加权。稀疏门控源自 Shazeer 2017 的 noisy top-k，Switch Transformer 简化成 top-1，GShard 用 top-2；路由设计的核心是专化质量与训练稳定。
- 必须覆盖的要点：
  - 门控对 W_r·x 做 softmax，仅保留 top-k 个专家，其余不参与计算
  - 加入可学习噪声或负载项以鼓励探索，避免早期路由塌缩
  - Switch 用 top-1 降低通信与计算，GShard 用 top-2 提升质量
  - 路由器可与主干联合训练，也可在 upcycling 时从稠密模型初始化
- 绑定来源 ID：moe-shazeer-2017、switch-2021

### 2. 负载均衡、容量因子与路由稳定性（`core.arch.moe.balance`）
- 文件：`src/content/handbook/core/arch/moe/balance.md`
- order：2
- 摘要：稀疏路由若集中于少数专家，会造成计算不均与训练坍缩。常用辅助负载均衡损失、容量因子与 token 丢弃或重排；Switch、GShard 采用辅助损失，DeepSeek-V3 则提出无辅助损失的动态偏置路由，并配合序列级均衡以降低干扰。
- 必须覆盖的要点：
  - 辅助损失惩罚各专家实际负载与均匀分布的偏离，系数需权衡
  - 容量因子限制每专家最多接收 token 数，溢出 token 被丢弃或残差绕过
  - router z-loss 抑制路由 logits 过大，提升稀疏模型可迁移性
  - 无辅助损失动态偏置（DeepSeek-V3）用每专家偏置调节负载，不直接加梯度
- 绑定来源 ID：stmoe-2022、deepseek-v3-2024

### 3. 专家专化、细粒度与共享专家（`core.arch.moe.experts`）
- 文件：`src/content/handbook/core/arch/moe/experts.md`
- order：3
- 摘要：每个专家组独立 FFN，路由器决定 token 去向。DeepSeekMoE 提出细粒度专家切分与共享专家：更多小专家提升组合灵活性，共享专家吸收通用知识，缓解专化不足；Mixtral 与 OLMoE 展示了经典 top-2 稀疏 MoE 的开源实现。
- 必须覆盖的要点：
  - 细粒度专家将 FFN 切分为更多小块，增加路由组合数而不增加激活量
  - 共享专家始终激活，承担通用模式，减少路由专家冗余与专化冲突
  - Mixtral 8x7B 每层 8 个专家激活 2 个，约 47B 总参、13B 激活
  - OLMoE 提供全开放权重、数据与训练细节，便于复现研究
- 绑定来源 ID：deepseek-moe-2024、mixtral-2024

### 4. 专家并行与系统工程（`core.arch.moe.parallel`）
- 文件：`src/content/handbook/core/arch/moe/parallel.md`
- order：4
- 摘要：MoE 的专家分布在不同设备上，token 需经 all-to-all 路由到对应专家再返回，通信成为主要瓶颈。GShard 提出自动分片与专家并行，DeepSeek-V3 在 2048 卡上结合数据、专家、流水并行与通信重叠，并用高效 kernel 处理跨节点 dispatch。
- 必须覆盖的要点：
  - 专家并行把不同专家放在不同 GPU，每层需 all-to-all 交换 token
  - 容量因子、路由分组与本地专家副本决定负载均衡与通信量
  - DeepSeek-V3 使用 256 路由专家加 1 共享专家，并以 DualPipe 重叠通信
  - MoE 显存由总参数决定、计算由激活参数决定，推理需专门放置策略
- 绑定来源 ID：gshard、deepseek-v3-2024

### 5. MoE 缩放律与争议（`core.arch.moe.scaling`）
- 文件：`src/content/handbook/core/arch/moe/scaling.md`
- order：5
- 摘要：MoE 在固定激活计算下增加总容量，但缩放规律不同于稠密模型。Unified Scaling Laws 与细粒度 MoE 缩放律表明存在最优专家数与激活/总参比；2025 年的上循环（upcycling）研究则检验从稠密检查点扩成 MoE 的收益与限制，理论侧关注 softmax 门控的收敛率。
- 必须覆盖的要点：
  - 路由模型缩放律需同时刻画总参数、激活参数与专家数
  - 细粒度 MoE 存在最优粒度，过度切分受通信与路由负担限制
  - upcycling 复用稠密检查点可省算力，但需重训路由并付出质量代价
  - MoE 的稀疏性、推理显存与负载均衡使相同算力比较必须明确口径
- 绑定来源 ID：moe-scaling-2024、upcycling-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `switch-2021` · paper · 2021 · Switch Transformers: Scaling to Trillion Parameter Models with Simple and Efficient Sparsity — Fedus et al.；同行评议（JMLR 2022）；top-1 路由、容量因子与负载均衡损失 https://arxiv.org/abs/2101.03961
- `deepseek-moe-2024` · paper · 2024 · DeepSeekMoE: Towards Ultimate Expert Specialization in Mixture-of-Experts Language Models — Dai et al.；同行评议（ACL 2024）；细粒度专家切分与共享专家隔离 https://arxiv.org/abs/2401.06066
- `deepseek-v3-2024` · report · 2024 · DeepSeek-V3 Technical Report — DeepSeek-AI；技术报告（预印本）；671B 总参/37B 激活 MoE、无辅助损失负载均衡、多 token 预测 https://arxiv.org/abs/2412.19437

单元绑定来源：
- `deepseek-moe-2024` · paper · 2024 · DeepSeekMoE: Towards Ultimate Expert Specialization in Mixture-of-Experts Language Models — Dai et al.；同行评议（ACL 2024）；细粒度专家切分与共享专家隔离 https://arxiv.org/abs/2401.06066
- `deepseek-v3-2024` · report · 2024 · DeepSeek-V3 Technical Report — DeepSeek-AI；技术报告（预印本）；671B 总参/37B 激活 MoE、无辅助损失负载均衡、多 token 预测 https://arxiv.org/abs/2412.19437
- `gshard` · paper · 2020 · GShard: Scaling Giant Models with Conditional Computation and Automatic Sharding — Lepikhin et al.；同行评议（ICLR 2021）；专家并行与自动分片 https://arxiv.org/abs/2006.16668
- `mixtral-2024` · report · 2024 · Mixtral of Experts — Jiang et al.；技术报告（预印本）；开源稀疏 MoE（8x7B）代表 https://arxiv.org/abs/2401.04088
- `moe-scaling-2024` · paper · 2024 · Scaling Laws for Fine-Grained Mixture of Experts — Krajewski et al.；预印本；细粒度 MoE 的激活参数/总参数缩放律 https://arxiv.org/abs/2402.07871
- `moe-shazeer-2017` · paper · 2017 · Outrageously Large Neural Networks: The Sparsely-Gated Mixture-of-Experts Layer — Shazeer et al.；同行评议（ICLR 2017）；稀疏门控 MoE 原始论文 https://arxiv.org/abs/1701.06538
- `stmoe-2022` · paper · 2022 · ST-MoE: Designing Stable and Transferable Sparse Expert Models — Zoph et al.；预印本；router z-loss、稳定性与可迁移稀疏专家 https://arxiv.org/abs/2202.08906
- `switch-2021` · paper · 2021 · Switch Transformers: Scaling to Trillion Parameter Models with Simple and Efficient Sparsity — Fedus et al.；同行评议（JMLR 2022）；top-1 路由、容量因子与负载均衡损失 https://arxiv.org/abs/2101.03961
- `upcycling-2025` · paper · 2025 · Scaling Laws for Upcycling Mixture-of-Experts Language Models — Liew et al.；预印本（2025）；将稠密模型上循环为 MoE 的缩放行为 https://arxiv.org/abs/2502.03009

## 技术演进上下文

- 阶段「技术突破」：FlashAttention 以 IO 感知分块实现精确注意力加速；Pre-LN 与 RMSNorm 让深层训练稳定；RoPE 与 GQA 成为解码器标准配置；稀疏 MoE（Switch、GShard）在固定激活计算下扩大总容量；GPT-3 与 Llama 证明 decoder-only 自回归可扩展为通用基座。（局限：FlashAttention 不改变二次复杂度，MoE 引入通信与负载均衡难题，长上下文仍需外推方法。）
- 阶段「方法分化」：模型在架构上分化为多条路线：稠密 decoder（Llama、Qwen、Gemma）追求稳定配方与工程效率；MoE（Mixtral、DeepSeek-V2/V3）追求稀疏容量；长序列方向分化出滑窗与稀疏注意力、线性注意力、SSM（Mamba）与混合架构（Jamba），并探索 MLA 等 KV 压缩与无分词器字节模型。（局限：各路线评测口径不一，稀疏模型显存与通信成本高，线性与 SSM 在检索任务上仍有差距。）
- 阶段「当前主流」：当前开源与产业基座以 decoder-only 加 Pre-RMSNorm、SwiGLU、RoPE 为主干，配合 GQA 与 FlashAttention 内核；大模型广泛采用 MoE（DeepSeek-V3、Mixtral、Qwen3 MoE）与长上下文扩展（YaRN、长文档 mid-training）。稠密与 MoE 并存，按部署成本与任务选择。（局限：配方趋同但数据与训练细节不可比，长上下文与推理稳定性仍依赖大量工程调优。）
- 阶段「前沿探索」：前沿探索包括混合 SSM 与注意力架构、动态字节分块的无分词器模型、更大规模 MoE 与无辅助损失路由、FP8 训练、MLA 与多 token 预测，以及通过 QK-Norm、logit soft-capping 等提升稳定性。理论与可解释性研究尝试刻画长度泛化、归纳头与注意力电路，为架构搜索提供机制线索。（局限：多数新架构仅在有限规模验证，硬件效率与生态成熟度低，理论分析常依赖简化假设。）
- 阶段「开放问题」：开放问题包括：在固定训练与推理算力下，MoE、混合 SSM/注意力与稠密模型的最优边界是什么？如何在百万级上下文保持检索质量而不使成本失控？注意力能否被真正线性替代并保住复制与推理能力？Transformer 的表达力分析如何与规模化训练现实对齐、解释长度泛化与突现能力？（局限：现有基准、架构与理论假设不统一，跨路线比较缺少共同算力与任务口径。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：核心阶段 · 数据、混合与训练稳定性
- AI Infra 工程师（`ai-infra`）：进阶 · 集群运维与研究
- 推理优化工程师（`inference`）：进阶 · 模型架构与长上下文优化
- 对齐与可解释性研究员（`alignment-research`）：进阶 · 机制解释与模型内部

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

# 推理优化工程师岗位指南 · 统一创作简报

- 更新：2026-12-31
- 适用：`src/content/guides/inference-engineer/*.mdx` 全书 83 页
- 依据：`docs/careers/inference-engineer/guide-spec.json`、`src/data/careers/inference-*.json`、`docs/careers/inference-engineer/research-log.md`

## 1. 这本书要解决的问题

读者读完不是“知道 vLLM 有哪些参数”，而是能在给定模型、负载、硬件、SLO、质量与预算约束下：

1. 把症状写成可计算账本（时间、显存、质量/有效产出）；
2. 判断瓶颈在排队、prefill、decode、KV、内核、通信、调度还是冷启动；
3. 选出收益最大、失效条件清楚的优化组合；
4. 用可复现基准、质量回归、容量与灰度证明“可以上线”；
5. 在过载、故障、更新与成本压力下守住 SLO。

写作对象是从入门到专家的工程师。默认读者会 Python、线性代数与基础概率，但不需要预先会 CUDA 或某个引擎。

## 2. 统一表达约定

- 一页只回答一个核心问题。标题是问题或判断，不是名词堆。
- 开头 `<Insight>` 给出可直接复述的结论；随后用具体场景或数字展开，再给原理、例子、边界与练习。
- 使用“问题 → 直觉 → 原理 → 例子 → 边界 → 下一步”的节奏，但不要机械套小标题；根据内容选择最省认知负担的表达。
- 简洁但不浅薄：每页 1300–2200 个汉字（硬门槛 1100，超过 2600 会警告）。每个观点尽量配数字、公式、表、图或代码。
- 拒绝空话、套话、重复、流水账和明显的 AI 写作痕迹。不要写“在当今快速发展的时代”“总而言之”“综上所述”“值得注意的是”“不仅仅是……更是……”等填充句。
- 重要术语首次出现给中文与英文原名，并用一句话解释；不要连续抛出未经解释的缩写。
- 不编造论文结论、数字或引文。引用具体事实时给出来源（原始论文、官方文档、公开技术报告）。不确定的地方写清“取决于实现/负载，需要实测”。
- 区分经典理论（如 Little 定律、Roofline）、行业主流（如 PagedAttention、连续批处理、FP8）、试点/前沿（如 FP4、Agentic 会话调度）与未解决问题。

## 3. 页面结构与组件

每页必须满足：

- frontmatter 的 `title`、`summary`、`atoms`、`outcomes` 与 `guide-spec.json` 一致；`updated: 2026-12-31`。
- 正文恰有 1 个 `<Insight>`；至少 3 个 `##` 小节；至少 1 个 `<Warning>` 或 `<Compare>`。
- 末尾有 `<Reflection>`（2–3 个思考题）与 `<Exercise title="..." level="入门|中级|高级" time="...">`（可操作、可检验）。
- 末尾有 `<FurtherReading>`，列 2–4 条：优先 `topic:` 原子链接，加 1–2 条真实外部来源。
- 至少包含下列之一：`<Example>`、Markdown 表格、公式（`$...$`/`$$...$$`）、代码块、Mermaid 图。多数页面应同时有表格/公式与具体算例。
- 可以使用 `<Compare caption="..."><CompareSide title="...">…</CompareSide>…</Compare>`、`<Disclosure>`、`<Note>`、`<Tip>`、`<Term>`、`<AtomRef>`。
- 禁止：TODO/TBD/待补正文、Lorem ipsum、未闭合标签、正文中裸 `<`（写成 `$p<0.05$` 或 `&lt;`）、公式内中文自然语言、`/guides/inference-engineer/` 之外的虚构页面链接。
- 公式与代码中的符号要定义；单位（GB/GiB、ms、µs、tok/s）保持一致。

推荐骨架（可按内容调整）：

```mdx
---
title: ...
summary: ...
updated: 2026-12-31
atoms:
  - ...
outcomes:
  - ...
---

<Insight>
一句话结论。
</Insight>

## 具体场景

## 原理与公式

## 例子：算一笔账

<Warning title="常见误区">
...
</Warning>

## 边界与演进

<Reflection>
1. ...
</Reflection>

<Exercise title="..." level="中级" time="30 分钟">
...
</Exercise>

<FurtherReading>
- [原子标题](topic:...)
- [论文/文档](https://...)
</FurtherReading>
```

## 4. 贯穿案例与统一数字

**Aurora** 是 Orbis AI 的推理平台，承载以下模型（全部虚构，用于教学，不映射真实公司）：

| 模型 | 结构（教学设定） | BF16 权重 | KV（FP16） |
| --- | --- | ---: | ---: |
| Atlas-8B | 32 层，d=4096，32 Q heads / 8 KV heads，head dim 128 | 约 16 GB | 128 KiB/token |
| Atlas-70B | 80 层，d=8192，64 Q heads / 8 KV heads，head dim 128 | 约 140 GB | 320 KiB/token |
| Atlas-MoE | 64 专家，top-2 路由（教学设定） | 按需设定 | 与同规模稠密模型同量级 |
| Atlas-Reasoner | 长思维链与并行采样负载 | — | 随输出长度线性增长 |
| Atlas-VL | 视觉编码器 + LLM | — | 图像 token + 文本 token |

硬件锚点（公开标称，写作时注明“标称/可达上界”，不要当成实测）：

| 硬件 | 显存 | HBM 带宽 | BF16 稠密峰值 |
| --- | ---: | ---: | ---: |
| A100 SXM 80GB | 80 GB | 2.0 TB/s | 312 TFLOP/s |
| H100 SXM 80GB | 80 GB | 3.35 TB/s | 989 TFLOP/s |
| H200 SXM | 141 GB | 4.8 TB/s | 989 TFLOP/s |
| B200 | 192 GB | 8 TB/s | 约 2.25 PFLOP/s |

核心公式（全书务必一致）：

- KV 字节/token = $2 \times L \times H_{kv} \times d_h \times b_{kv}$。
- Atlas-8B：$2\times32\times8\times128\times2=131{,}072$ B = 128 KiB/token；4096 token ≈ 512 MiB/序列。
- Atlas-70B：$2\times80\times8\times128\times2=327{,}680$ B = 320 KiB/token；8192 token = 2.5 GiB/序列。
- Prefill FLOPs 近似 $2Ns$（权重矩阵乘；attention 项另计）；decode 每 token 近似 $2N$ + attention。
- Roofline：$P_{\text{attainable}}\le\min(P_{\text{peak}}, BW\cdot I)$，拐点 $I^*=P_{\text{peak}}/BW$；H100 BF16 约 295 FLOP/B。
- 排队：Little 定律 $L=\lambda W$；M/M/1 等待 $W_q=\frac{\rho}{1-\rho}E[S]$。
- 投机期望接受长度（i.i.d. 接受率 $\alpha$）：$E[L]=(1-\alpha^{\gamma+1})/(1-\alpha)$；加速比约 $E[L]/(c\gamma+v)$。
- 单位输出 token 成本 = 单卡/实例小时成本 ÷（每小时有效输出 token × 利用率）。

示例场景保持相对一致：Atlas-8B 单卡 H100、输入 2K/输出 300；长上下文 32K–128K；高峰流量为均值的 2–3 倍；Aurora 的目标如 P95 TTFT ≤ 800 ms、P95 TPOT ≤ 50 ms（不同页面可设不同案例值，但要说明）。

## 5. 事实与来源

- 直接使用 `src/data/knowledge/sources.json` 中已有来源的规范 URL；常用：
  - PagedAttention / vLLM: https://arxiv.org/abs/2309.06180
  - Orca: https://www.usenix.org/conference/osdi22/presentation/yu
  - DistServe: https://arxiv.org/abs/2401.09670
  - Mooncake: https://arxiv.org/abs/2407.00079
  - FlashAttention: https://arxiv.org/abs/2205.14135
  - FlashAttention-2: https://arxiv.org/abs/2307.08691
  - FlashAttention-3: https://arxiv.org/abs/2407.08608
  - SGLang: https://arxiv.org/abs/2312.07104
  - Sarathi-Serve / chunked prefill 可引用论文或 vLLM 文档；若不确定 URL，用 SGLang/vLLM 官方文档即可
  - EAGLE: https://arxiv.org/abs/2401.15077；EAGLE-3: https://arxiv.org/abs/2503.01840
  - Medusa: https://arxiv.org/abs/2401.10774
  - Speculative decoding: https://arxiv.org/abs/2211.17192；Speculative sampling: https://arxiv.org/abs/2302.01318
  - GPTQ: https://arxiv.org/abs/2210.17323；AWQ: https://arxiv.org/abs/2306.00978；SmoothQuant: https://arxiv.org/abs/2211.10438
  - KIVI: https://arxiv.org/abs/2402.02750；KVQuant: https://arxiv.org/abs/2401.18079
  - vLLM docs: https://docs.vllm.ai/en/latest/；SGLang docs: https://docs.sglang.ai/；TensorRT-LLM: https://github.com/NVIDIA/TensorRT-LLM
  - MLPerf Inference: https://mlcommons.org/benchmarks/inference-datacenter/
- 2026 年新来源以 `sources.json` 为准（如 `sglang-hicache-distributed-blog`、`sglang-nvfp4-kv-blog`、`kv-cache-memory-wall-2026`、`loomkv-2026` 等）；提到时注明“试点/公开报告/条件依赖”。
- 不把单篇论文的峰值加速比写成通用结论；至少写清硬件、batch、模型、上下文与基线条件。

## 6. 全书一致性

- 术语统一：KV Cache（不写 KV cache 混用）、TTFT、TPOT、TBT、goodput、PagedAttention、continuous batching、chunked prefill、PD 分离（Prefill-Decode disaggregation）、EP（Expert Parallelism）、投机解码（speculative decoding）、受限解码（constrained decoding）、量化（quantization）。
- 页码/章节前后呼应可以写“第 4 篇会展开”“见 KV 治理一篇”，但不要写具体页码（电子书页码会变）。
- 不重复整段其他页的推导；需要时用一句话回顾并链接 `topic:`。
- 文风示例请对照 `src/content/guides/ai-infra-engineer/roofline-and-bottleneck-modeling.mdx` 与 `src/content/guides/ai-infra-engineer/what-is-ai-infra-engineer.mdx`，但内容必须面向推理优化，不能照搬训练/集群段落。

## 7. 交付检查

写完每页后自检：

- `atoms` 与 spec 完全一致、`outcomes` 2–4 条、`summary` ≥ 20 字；
- 汉字数 1300–2200；
- 组件齐全且标签闭合；
- 无裸 `<`、无中文公式、无占位符；
- 有一个可手算例子或可运行/可复现实验；
- 结尾自然承接下一篇。

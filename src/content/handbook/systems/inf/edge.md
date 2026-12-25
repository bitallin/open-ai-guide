---
uid: sys.inf.edge
kind: topic
title: "端侧与边缘推理"
description: "端侧与边缘推理的模块导论：以内存、带宽、功耗与隐私约束为主线，连接模型压缩、offload、端侧运行时与端云协同四个单元，给出选型与部署路线。"
reviewed: "2026-12-25"
status: published
---

## 模块问题与学习目标

7B 模型 4-bit 权重约 3.5 GB，但加上 KV、激活、运行时与 32K 上下文，总内存可能超过 8 GB；decode 每 token 仍要读一遍权重，内存带宽、持续功耗与散热决定 token/s。模型更大时，需要把权重与 KV 分层到 CPU/闪存，或利用激活稀疏与专家缓存减少搬运。本模块回答：**在容量、带宽、功耗、算子覆盖与隐私约束下，如何选模型与压缩、组织内存层级、选择运行时，并在端云之间分工。**

端侧不是“更小的服务器”：它是单用户、电池供电、多厂商 NPU/GPU/CPU、存储有限、网络不稳定的环境。学完本模块，你应能：① 给定模型、量化、上下文与设备预算，算出权重/KV/运行时内存与 token/s 上界；② 解释层/专家 offload、闪存流式、热冷神经元、专家缓存与统一内存的收益条件；③ 比较 GGUF/MLC/WebGPU/ExecuTorch/ONNX Runtime GenAI 的格式、后端与回退；④ 用难度、隐私、网络与云端状态设计端云路由、云验证投机与离线降级。

## 知识树：四个单元的分工

四单元按“约束建模 → 内存放置 → 执行落地 → 端云分工”展开，回答“能不能跑、怎么放、在哪跑、谁来跑”。

<figure class="theory-figure">
<svg viewBox="0 0 700 220" role="img" aria-labelledby="edge-map-title edge-map-desc" xmlns="http://www.w3.org/2000/svg">
<title id="edge-map-title">端侧与边缘推理四单元关系</title>
<desc id="edge-map-desc">上方为资源约束与模型压缩、Offload 与内存层级，下方为端侧运行时与硬件适配、端云协同与隐私；箭头连接预算、放置、执行与协同。</desc>
<defs><marker id="edge-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0 L10 5 L0 10 z" fill="#586779"/></marker></defs>
<g font-family="sans-serif" font-size="13" fill="#152234">
<rect x="14" y="24" width="310" height="64" rx="8" fill="#eef6f4" stroke="#057465" stroke-width="1.5"/>
<text x="26" y="48">1 资源约束与模型压缩</text><text x="26" y="68" font-size="11" fill="#586779">内存 · 带宽 · 功耗 · 量化</text>
<rect x="376" y="24" width="310" height="64" rx="8" fill="#f6f8fb" stroke="#8aa0b3" stroke-width="1.5"/>
<text x="388" y="48">2 Offload 与内存层级</text><text x="388" y="68" font-size="11" fill="#586779">分层 · 预取 · 稀疏 · 统一内存</text>
<rect x="14" y="136" width="310" height="64" rx="8" fill="#fff7ea" stroke="#b57b22" stroke-width="1.5"/>
<text x="26" y="160">3 端侧运行时与硬件适配</text><text x="26" y="180" font-size="11" fill="#586779">GGUF · MLC-LLM · WebGPU · NPU</text>
<rect x="376" y="136" width="310" height="64" rx="8" fill="#f3f0fa" stroke="#5b4b9a" stroke-width="1.5"/>
<text x="388" y="160">4 端云协同与隐私</text><text x="388" y="180" font-size="11" fill="#586779">路由 · 云验证 · 脱敏 · 离线降级</text>
</g>
<g stroke="#586779" stroke-width="1.8" fill="none" marker-end="url(#edge-arr)">
<path d="M324 56 H374"/><path d="M169 88 V134"/><path d="M531 88 V134"/><path d="M324 168 H374"/>
</g>
</svg>
<figcaption>
图 1：1 先算预算，2 决定放不下的权重与 KV 如何分层，3 选择运行时执行，4 在端云之间分配请求、验证草稿并处理隐私与弱网。
</figcaption>
</figure>

| 序 | 知识单元 | 核心问题与产出 |
| --- | --- | --- |
| 1 | [资源约束与模型压缩](unit:sys.inf.edge.constraints) | 内存/KV/带宽/功耗账本、量化与压缩选择、算子回退 |
| 2 | [Offload 与内存层级](unit:sys.inf.edge.offload) | 层次与带宽、层间预取、FlexGen、闪存流式、热冷神经元、专家缓存、统一内存 |
| 3 | [端侧运行时与硬件适配](unit:sys.inf.edge.runtime) | GGUF/ggml、mmap、小批量、算子覆盖与回退、LoRA 热更新、运行时对比 |
| 4 | [端云协同与隐私](unit:sys.inf.edge.cloud) | 路由、云验证投机、脱敏上传、离线缓存与冷启动 |

## 在技术演进主线中的位置

早期端侧路线是“把模型缩小到能放进手机”：AWQ（MLSys 2024 最佳论文，同行评议）做激活感知的 W4A16，Qwen 等开源小模型提供 0.6B 起的规模。另一条是“模型不缩小、把内存层级用起来”：FlexGen（ICML 2023，同行评议）用 GPU/CPU/SSD 分层与线性规划，在单张 16 GB T4 上以有效 batch 144 跑 OPT-175B，达到约 1 token/s 总吞吐（单流延迟很高）；LLM in a flash（ACL 2024，同行评议）用 windowing 与 row-column bundling 从闪存按需取权重；PowerInfer（SOSP 2024，同行评议）把冷神经元留在 CPU，MoE-Infinity 与 PowerInfer-2（2024 预印本）把专家缓存与神经元簇带到个人设备与手机。

运行时从“一模型一后端”走向“多后端 + 回退”：llama.cpp 用 GGUF/ggml 与 CPU SIMD、Metal、CUDA 等后端；MLC-LLM 用 TVM 编译到多后端；WebLLM（2024 预印本）把 WebGPU 带进浏览器；ExecuTorch 与 ONNX Runtime GenAI 把 PyTorch/ONNX 模型导出到移动与边缘 NPU。端云则走向难度/隐私/网络路由、云端验证端侧草稿与离线降级，云端用 ServerlessLLM（OSDI 2024，同行评议）降低冷启动、用 FlexGen 式批量档承接延迟不敏感任务。完整脉络见 [LLM 推理系统演进主线](story:sys.inf)。

## 先修、关联与岗位路线

硬先修是 [量化与压缩](topic:sys.inf.quant)、[KV Cache 与自回归解码](topic:sys.inf.kv)、[存储层次与带宽/容量权衡](unit:sys.hw.storage.hierarchy) 与 [注意力机制](topic:core.arch.attention)。关联 [推理引擎架构](topic:sys.inf.engine)、[投机解码与并行解码](topic:sys.inf.spec)、[服务指标、调度与容量](topic:sys.inf.serving)、[隐私与安全](unit:app.product.safety.privacy) 与 [具身智能](topic:core.mm.embodied)。岗位上是推理优化与 AI Infra 工程师的进阶能力，也是多模态与具身岗位设备侧落地的先修，见 [推理优化岗位路径](path:inference) 与 [AI Infra 岗位路径](path:ai-infra)。

## 学习路线与学习成果

**路线 A**：1→2→3→4。先算 7B 4-bit 在 8 GB 设备的内存/KV/token/s/功耗账，再看 offload 的吞吐档与交互档、运行时选型与 LoRA 更新，最后设计端云路由。**路线 B**：从“token/s 上不去、OOM、NPU 回退变慢、更新后输出异常”四个症状回到 1（带宽/量化）、2（放置/预取）、3（覆盖/版本）、4（路由/缓存）。**路线 C**：精读 FlexGen、LLM in a flash、PowerInfer、WebLLM、ServerlessLLM、RouteLLM，核对模型、硬件、batch、输入输出长度与网络。

可观察成果：能给出可行配置表与 token/s 上界；能解释 offload 带宽条件与命中率敏感性；能比较至少三种运行时并写出 LoRA 热更新流程；能设计端云路由并估算云验证投机与脱敏上传的收益边界。

## 研究前沿与开放问题

前沿有三：**稀疏激活与 offload**（[PowerInfer](source:powerinfer-2023)，SOSP 2024，同行评议；[PowerInfer-2](source:powerinfer2-2024)，2024 预印本；收益取决于激活局部性、缓存命中率与预取）；**浏览器与移动运行时**（[WebLLM](source:webllm-2024) 用 WebGPU，评测中最多保留约 80% 原生性能，2024 预印本；[ExecuTorch](source:executorch-docs) 与 [ONNX Runtime GenAI](source:onnxruntime-genai-docs) 覆盖移动/边缘 NPU，算子覆盖与动态形状仍是瓶颈）；**端云协同与隐私**（[RouteLLM](source:route-llm-2024) 学习路由，特定设置下降低成本 2 倍以上，ICLR 2025，同行评议；[ServerlessLLM](source:serverlessllm) 降低冷启动，OSDI 2024，同行评议；[KV 缓存泄露](source:prompt-leakage-2026) 与 [DP-Prefix](source:dp-prefix-2026) 提示脱敏并非终点，2026 预印本）。

开放问题：NPU 的 4-bit/GQA/动态形状覆盖与回退建模；电量/温度/网络/队列联合的在线路由与漂移；浏览器/移动模型与 LoRA 更新的签名、版本与 KV 隔离；云验证投机的真实 RTT 边界；特征隐私与端侧基准。

## 单元阅读顺序与检查方式

1. [资源约束与模型压缩](unit:sys.inf.edge.constraints)——算清权重、KV、运行时与 token/s。
2. [Offload 与内存层级](unit:sys.inf.edge.offload)——FlexGen、闪存流式、热冷神经元、专家缓存与统一内存。
3. [端侧运行时与硬件适配](unit:sys.inf.edge.runtime)——GGUF/MLC/WebGPU/ExecuTorch/ORT GenAI 与 LoRA 热更新。
4. [端云协同与隐私](unit:sys.inf.edge.cloud)——路由、云验证投机、脱敏上传与离线缓存。

**检查方式**：独立完成四单元手算（7B 4-bit 账本、FlexGen 批大小与闪存命中率、Q4_K_M 加载与适配器、端云延迟交叉与云投机）；给定设备、模型与 SLO 写出可行配置与回退；为“量化倍数等于加速倍数”“FlexGen 1 token/s 是交互速度”“覆盖率高就接近全速”“脱敏特征一定安全”各举反例。

# 「大模型系统与基础设施」知识覆盖矩阵

> 由 `node scripts/theory-report.mjs --write-coverage` 于 2026-12-26 生成。状态以 handbook 内容文件与结构检查为准；独立审读与构建验收见 docs/systems-theory/qa-log.md。

## 总览

- 领域总览：已完成
- 方向导论：3 / 3
- 主题导论：31 / 31
- 知识单元正文：144 / 144
- 正文字符数（非空白）：2,222,655
- 报告问题数：0

## 分方向覆盖

| 方向 | 主题完成 | 单元完成 | 单元总数 |
| --- | ---: | ---: | ---: |
| AI 计算与硬件基础（sys.hw） | 8/8 | 38/38 | 38 |
| 大模型训练系统（sys.train） | 10/10 | 49/49 | 49 |
| 大模型推理系统（sys.inf） | 13/13 | 57/57 | 57 |

## 逐主题与单元

### GPU 架构与性能模型（sys.hw.gpu）

- 主题导论：完成（5077 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| SM 与线程执行模型（sys.hw.gpu.sm） | complete | 11121 | 4254 |  |
| 寄存器、共享内存与 HBM 层次（sys.hw.gpu.memory） | complete | 11266 | 4244 |  |
| Tensor Core 与矩阵单元（sys.hw.gpu.tensorcore） | complete | 11275 | 3819 |  |
| Roofline 与算术强度（sys.hw.gpu.roofline） | complete | 11023 | 3380 |  |
| Hopper/Blackwell 代际与异步执行（sys.hw.gpu.generations） | complete | 11193 | 3642 |  |

### 低精度数值格式与训练数值（sys.hw.precision）

- 主题导论：完成（4997 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 数值格式、舍入与硬件支持（sys.hw.precision.formats） | complete | 11098 | 3588 |  |
| FP8/FP4 训练配方与工程实现（sys.hw.precision.training） | complete | 10993 | 4366 |  |
| 块缩放数值稳定性与验证（sys.hw.precision.numerics） | complete | 11046 | 4813 |  |
| 精度感知缩放律与成本权衡（sys.hw.precision.scaling） | complete | 11085 | 4428 |  |

### 专用加速器与互联（sys.hw.accelerators）

- 主题导论：完成（5000 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| TPU 与脉动阵列（sys.hw.accelerators.tpu） | complete | 13770 | 5866 |  |
| NVLink 与 NVSwitch（sys.hw.accelerators.nvlink） | complete | 13712 | 4981 |  |
| InfiniBand、RoCE 与 RDMA（sys.hw.accelerators.rdma） | complete | 14487 | 6505 |  |
| 集群拓扑与通信域（sys.hw.accelerators.topology） | complete | 14705 | 6105 |  |

### GPU 编程与算子（sys.hw.kernels）

- 主题导论：完成（4997 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| CUDA 执行模型与访存组织（sys.hw.kernels.cuda） | complete | 17561 | 7292 |  |
| Triton 块级编程（sys.hw.kernels.triton） | complete | 15661 | 6102 |  |
| FlashAttention 与 IO-aware 分块（sys.hw.kernels.flash） | complete | 15321 | 5261 |  |
| 算子融合与推理内核（sys.hw.kernels.fusion） | complete | 14846 | 6927 |  |
| Decode 注意力、KV 布局与生成内核（sys.hw.kernels.decode） | complete | 22103 | 9201 |  |

### 计算图与编译器（sys.hw.compilers）

- 主题导论：完成（4988 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 计算图、IR 与 pass 管线（sys.hw.compilers.ir） | complete | 10986 | 5440 |  |
| XLA 与静态编译（sys.hw.compilers.xla） | complete | 10983 | 5237 |  |
| torch.compile 与 Inductor（sys.hw.compilers.torch） | complete | 10979 | 5138 |  |
| TVM、调度与异构后端（sys.hw.compilers.tvm） | complete | 10992 | 4388 |  |
| Inductor/Triton 代码生成与自动调优（sys.hw.compilers.codegen） | complete | 10978 | 4170 |  |

### 自动化内核生成与优化（sys.hw.autokernel）

- 主题导论：完成（4864 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 内核生成基准与评价（sys.hw.autokernel.bench） | complete | 11870 | 5815 |  |
| Agent 循环、反馈与强化学习（sys.hw.autokernel.agent） | complete | 12086 | 6020 |  |
| 正确性契约与形式化验证（sys.hw.autokernel.verify） | complete | 11793 | 6494 |  |
| 跨硬件 DSL 与可移植性（sys.hw.autokernel.crosshw） | complete | 12041 | 5031 |  |

### 性能剖析、基准与能耗（sys.hw.measure）

- 主题导论：完成（5204 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| Nsight 与性能剖析工具（sys.hw.measure.nsight） | complete | 9645 | 3560 |  |
| Roofline 分析与 MFU（sys.hw.measure.roofline） | complete | 11045 | 3426 |  |
| 基准与可复现对比（sys.hw.measure.benchmark） | complete | 10996 | 5219 |  |
| 能耗与成本度量（sys.hw.measure.energy） | complete | 10613 | 4692 |  |
| 数据中心电力、散热与可靠性度量（sys.hw.measure.power） | complete | 10980 | 4909 |  |
| 容量规划、功率/能源约束与 TCO 核算（sys.hw.measure.capacity） | complete | 10264 | 5570 |  |

### 存储层次与数据供给（sys.hw.storage）

- 主题导论：完成（4974 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 存储层次与带宽/容量权衡（sys.hw.storage.hierarchy） | complete | 15953 | 6211 |  |
| 数据加载管线与预取（sys.hw.storage.dataloading） | complete | 14506 | 5754 |  |
| 分片、流式与 WebDataset 格式（sys.hw.storage.sharding） | complete | 14566 | 6769 |  |
| 缓存、打包与预取调度（sys.hw.storage.caching） | complete | 16272 | 7221 |  |
| GPUDirect Storage、CXL 与分层 I/O（sys.hw.storage.gds） | complete | 18863 | 8102 |  |

### 并行策略（sys.train.parallel）

- 主题导论：完成（4994 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 数据并行（DP / FSDP）（sys.train.parallel.dp） | complete | 9698 | 3591 |  |
| 张量并行（TP）（sys.train.parallel.tp） | complete | 10847 | 3636 |  |
| 流水线并行（PP）（sys.train.parallel.pp） | complete | 10684 | 4476 |  |
| 序列并行与上下文并行（SP / CP）（sys.train.parallel.sp-cp） | complete | 10974 | 3410 |  |
| 专家并行（EP）（sys.train.parallel.ep） | complete | 10994 | 4160 |  |

### 混合专家（MoE）训练系统（sys.train.moe）

- 主题导论：完成（5079 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 专家并行与 All-to-All 通信（sys.train.moe.comm） | complete | 14340 | 5407 |  |
| 负载均衡、EPLB 与专家放置（sys.train.moe.balance） | complete | 16027 | 7409 |  |
| MoE 内核、token 置换与路由重放（sys.train.moe.kernels） | complete | 14298 | 5450 |  |
| MoE 训练配方、FP8 与吞吐（sys.train.moe.training） | complete | 17105 | 6085 |  |

### 显存管理与重计算（sys.train.memory）

- 主题导论：完成（4994 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 混合精度与优化器状态（sys.train.memory.mixed） | complete | 13681 | 5732 |  |
| 激活检查点与重计算（sys.train.memory.activation） | complete | 17708 | 6892 |  |
| CPU/NVMe 卸载与层级显存（sys.train.memory.offload） | complete | 15044 | 5923 |  |
| 内存分配、碎片与峰值控制（sys.train.memory.fragment） | complete | 17277 | 7039 |  |

### 长上下文训练系统（sys.train.longctx）

- 主题导论：完成（5000 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 上下文并行实现与选择（sys.train.longctx.cp） | complete | 15544 | 4819 |  |
| 长序列激活、重计算与显存（sys.train.longctx.memory） | complete | 16336 | 6131 |  |
| 长上下文数据、packing 与课程（sys.train.longctx.curriculum） | complete | 16132 | 7622 |  |
| 长上下文吞吐与成本核算（sys.train.longctx.throughput） | complete | 19694 | 6212 |  |

### 集合通信与重叠（sys.train.communication）

- 主题导论：完成（4973 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| AllReduce、AllGather 与 ReduceScatter（sys.train.communication.collectives） | complete | 11437 | 3714 |  |
| 计算-通信重叠（sys.train.communication.overlap） | complete | 12086 | 4920 |  |
| 通信域与拓扑感知调度（sys.train.communication.topology） | complete | 14389 | 5722 |  |
| 通信压缩与低精度同步（sys.train.communication.compression） | complete | 12721 | 5490 |  |
| NCCL 传输层、NVLS/SHARP 与 NVSHMEM（sys.train.communication.transport） | complete | 15132 | 4790 |  |

### 训练框架（sys.train.frameworks）

- 主题导论：完成（4984 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| Megatron-LM / Megatron-Core（sys.train.frameworks.megatron） | complete | 15508 | 6125 |  |
| DeepSpeed 与 ZeRO 体系（sys.train.frameworks.deepspeed） | complete | 16310 | 5936 |  |
| PyTorch FSDP 与原生分布式（sys.train.frameworks.fsdp） | complete | 18108 | 6959 |  |
| JAX/Pathways 与编译式训练（sys.train.frameworks.jax） | complete | 15653 | 6876 |  |
| TorchTitan、FSDP2 与 4D 并行组合（sys.train.frameworks.torchtitan） | complete | 17892 | 6241 |  |

### 集群调度、容错与检查点（sys.train.cluster）

- 主题导论：完成（5245 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 作业调度与拓扑放置（sys.train.cluster.scheduling） | complete | 10997 | 5504 |  |
| 故障、慢卡与长尾（sys.train.cluster.fault） | complete | 10952 | 4777 |  |
| 检查点、恢复与版本管理（sys.train.cluster.checkpoint） | complete | 10997 | 4782 |  |
| 弹性与异步训练（sys.train.cluster.elastic） | complete | 11000 | 4530 |  |
| 超大规模可靠性、checkpointless 与快速恢复（sys.train.cluster.resilience） | complete | 10999 | 4450 |  |
| GPU 集群生命周期、验收与可观测运营（sys.train.cluster.lifecycle） | complete | 11128 | 6599 |  |

### RL 训练系统与 Rollout（sys.train.rl-infra）

- 主题导论：完成（4999 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| Rollout 生成与推理引擎（sys.train.rl-infra.rollout） | complete | 13244 | 5510 |  |
| 权重同步与并行重排（sys.train.rl-infra.weightsync） | complete | 12025 | 5529 |  |
| 编排框架：verl 与 OpenRLHF（sys.train.rl-infra.orchestration） | complete | 14046 | 5646 |  |
| 异步 rollout 与策略滞后（sys.train.rl-infra.async） | complete | 14349 | 6256 |  |
| Agentic RL 训练系统（sys.train.rl-infra.agentic） | complete | 16780 | 7223 |  |

### 吞吐、MFU 与成本（sys.train.efficiency）

- 主题导论：完成（4963 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| MFU 与有效算力（sys.train.efficiency.mfu） | complete | 15198 | 5485 |  |
| 吞吐、时间到收敛与成本（sys.train.efficiency.throughput） | complete | 13269 | 5131 |  |
| 常见效率优化手段（sys.train.efficiency.optimizations） | complete | 13491 | 6082 |  |
| 容量规划与扩展效率（sys.train.efficiency.roofline） | complete | 16327 | 5769 |  |
| Goodput、时间到训练与故障/排队修正（sys.train.efficiency.goodput） | complete | 17174 | 6770 |  |

### 数据预处理与加载系统（sys.train.data）

- 主题导论：完成（5957 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 清洗、去重与过滤管线（sys.train.data.pipeline） | complete | 11251 | 5104 |  |
| 数据配比与课程（sys.train.data.mixture） | complete | 11335 | 4821 |  |
| Tokenize、打包与分片格式（sys.train.data.packing） | complete | 11366 | 4247 |  |
| 流式加载、预取与训练确定性（sys.train.data.loading） | complete | 11575 | 3926 |  |
| 语料处理平台：分布式执行、幂等回填与数据血统（sys.train.data.corpus-infra） | complete | 13679 | 7249 |  |
| 后训练数据管线：Schema、版本、合成与回放（sys.train.data.posttrain） | complete | 10960 | 5063 |  |

### KV Cache 与自回归解码（sys.inf.kv）

- 主题导论：完成（4972 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| Prefill、Decode 与 KV cache 生成（sys.inf.kv.decode） | complete | 15747 | 5734 |  |
| KV Cache 容量与压缩（sys.inf.kv.capacity） | complete | 15281 | 6265 |  |
| 分页 KV Cache 与内存管理（sys.inf.kv.paging） | complete | 13330 | 6992 |  |
| 前缀缓存与 KV 复用（sys.inf.kv.prefix） | complete | 16098 | 8322 |  |

### KV Cache 压缩、分层与生命周期（sys.inf.kvcache）

- 主题导论：完成（4999 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 压缩、驱逐与稀疏保留（sys.inf.kvcache.evict） | complete | 20036 | 9385 |  |
| 分层 KV 缓存与 Offload（sys.inf.kvcache.tiered） | complete | 21687 | 9858 |  |
| 缓存生命周期、会话与隔离（sys.inf.kvcache.lifecycle） | complete | 23222 | 12890 |  |

### 连续批处理与内存管理（sys.inf.batching）

- 主题导论：完成（4946 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 迭代级调度与连续批处理（sys.inf.batching.continuous） | complete | 11089 | 5105 |  |
| Chunked Prefill 与混合批（sys.inf.batching.chunked） | complete | 11000 | 3575 |  |
| 抢占、优先级与公平性（sys.inf.batching.scheduling） | complete | 11000 | 4460 |  |
| 显存预算与 KV 分配器（sys.inf.batching.memory） | complete | 10961 | 3629 |  |

### 推理引擎架构（sys.inf.engine）

- 主题导论：完成（4997 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 引擎分层与请求生命周期（sys.inf.engine.arch） | complete | 10999 | 4924 |  |
| 执行后端与内核优化（sys.inf.engine.runtime） | complete | 11052 | 4592 |  |
| SGLang 与结构化程序执行（sys.inf.engine.sglang） | complete | 11045 | 5495 |  |
| 模块化与硬件适配（sys.inf.engine.ecosystem） | complete | 10993 | 5419 |  |
| 注意力内核、图捕获与编译（sys.inf.engine.kernels） | complete | 10997 | 4054 |  |

### 量化与压缩（sys.inf.quant）

- 主题导论：完成（4999 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 后训练量化与 GPTQ（sys.inf.quant.ptq） | complete | 10997 | 3475 |  |
| 激活感知权重量化（AWQ）（sys.inf.quant.awq） | complete | 11126 | 4296 |  |
| SmoothQuant 与 W8A8（sys.inf.quant.smooth） | complete | 10990 | 3688 |  |
| FP8、KV Cache 量化与混合精度（sys.inf.quant.fp8kv） | complete | 10998 | 3621 |  |
| FP4、NVFP4 与 W4A8 系统协同（sys.inf.quant.lowbit） | complete | 10960 | 3333 |  |

### 投机解码与并行解码（sys.inf.spec）

- 主题导论：完成（5429 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 草稿-验证与接受率（sys.inf.spec.draft） | complete | 10996 | 4110 |  |
| Medusa 多头预测（sys.inf.spec.medusa） | complete | 10991 | 5412 |  |
| EAGLE 特征级草稿（sys.inf.spec.eagle） | complete | 10999 | 5359 |  |
| Lookahead 与并行解码（sys.inf.spec.lookahead） | complete | 10972 | 5084 |  |
| 多 token 预测与自适应投机（sys.inf.spec.mtp） | complete | 10999 | 4443 |  |
| 投机解码的生产集成、自适应与收益边界（sys.inf.spec.serving） | complete | 8788 | 4112 |  |

### 分布式推理与分离部署（sys.inf.distributed）

- 主题导论：完成（5000 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 推理的 TP/PP/EP（sys.inf.distributed.inference-tp） | complete | 16437 | 6188 |  |
| Prefill-Decode 分离（sys.inf.distributed.pd） | complete | 18678 | 6606 |  |
| KV 传输与缓存中心架构（sys.inf.distributed.kv-transfer） | complete | 19113 | 7885 |  |
| 路由、弹性与多实例调度（sys.inf.distributed.routing） | complete | 19805 | 8949 |  |
| 长上下文并行与分块流水（sys.inf.distributed.context） | complete | 24122 | 8796 |  |

### MoE 推理与专家并行（sys.inf.moe）

- 主题导论：完成（5000 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 专家并行与 all-to-all 推理（sys.inf.moe.ep） | complete | 15609 | 5145 |  |
| 专家负载均衡、冗余与迁移（sys.inf.moe.balance） | complete | 15718 | 7377 |  |
| Attention–Expert 解耦与专家分页（sys.inf.moe.disagg） | complete | 17826 | 6074 |  |

### 服务指标、调度与容量（sys.inf.serving）

- 主题导论：完成（5654 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| TTFT、TPOT 与 SLO（sys.inf.serving.metrics） | complete | 17497 | 7278 |  |
| 排队、批处理与延迟-吞吐权衡（sys.inf.serving.queue） | complete | 20256 | 8877 |  |
| 多模型复用与统计复用（sys.inf.serving.multiplex） | complete | 19965 | 10667 |  |
| 容量规划与成本估算（sys.inf.serving.capacity） | complete | 24445 | 10025 |  |
| 多 LoRA 与多适配器服务（sys.inf.serving.lora） | complete | 24745 | 11627 |  |
| 推理性能归因、优化实验与回归闭环（sys.inf.serving.attribution） | complete | 9174 | 5335 |  |

### 端侧与边缘推理（sys.inf.edge）

- 主题导论：完成（4975 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 资源约束与模型压缩（sys.inf.edge.constraints） | complete | 12883 | 5359 |  |
| Offload 与内存层级（sys.inf.edge.offload） | complete | 15433 | 6610 |  |
| 端侧运行时与硬件适配（sys.inf.edge.runtime） | complete | 14268 | 6142 |  |
| 端云协同与隐私（sys.inf.edge.cloud） | complete | 14171 | 6604 |  |

### 多模态与扩散推理服务（sys.inf.multimodal）

- 主题导论：完成（4985 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 多模态编码器与 EPD 分离（sys.inf.multimodal.encoder） | complete | 15576 | 5480 |  |
| 扩散/视频生成推理的并行与缓存（sys.inf.multimodal.diffusion） | complete | 16562 | 6838 |  |
| 全模态与流式服务（sys.inf.multimodal.omni） | complete | 17093 | 7943 |  |

### 可靠性、容错与多租户（sys.inf.reliability）

- 主题导论：完成（4999 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 故障检测、重试与降级（sys.inf.reliability.fault） | complete | 14282 | 6966 |  |
| 冷启动、模型加载与弹性（sys.inf.reliability.coldstart） | complete | 13871 | 6827 |  |
| 多租户隔离与配额（sys.inf.reliability.tenant） | complete | 15649 | 8622 |  |
| 模型更新、回滚与一致性（sys.inf.reliability.update） | complete | 16308 | 8846 |  |
| 确定性推理与训练-推理一致性（sys.inf.reliability.determinism） | complete | 18942 | 7666 |  |

### 推理负载与 Test-Time Scaling 服务（sys.inf.reasoning）

- 主题导论：完成（4997 字符）

| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |
| --- | --- | ---: | ---: | --- |
| 推理负载与 Test-Time Scaling 特征（sys.inf.reasoning.load） | complete | 18055 | 7986 |  |
| 并行采样、树搜索与验证服务（sys.inf.reasoning.parallel） | complete | 15801 | 8817 |  |
| Agent 工作流与会话级服务（sys.inf.reasoning.agent） | complete | 17168 | 9793 |  |
| 思考预算、压缩与尾延迟控制（sys.inf.reasoning.control） | complete | 20849 | 10102 |  |


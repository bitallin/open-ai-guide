#!/usr/bin/env python3
"""Apply the research-driven systems-domain expansion to data files.

- inserts 8 new topics / 45 new units into systems.json
- corrects selected existing unit summaries/keypoints
- binds 2024+ sources to units that lacked them
- updates branch summaries, storylines and career paths
Run after add-sources-batch.py. Idempotent for topics/units (skips existing ids).
"""
import json, re
from copy import deepcopy

P = 'src/data/knowledge/domains/systems.json'
S = 'src/data/knowledge/storylines.json'
PA = 'src/data/knowledge/paths.json'
d = json.load(open(P, encoding='utf-8'))
sources = json.load(open('src/data/knowledge/sources.json', encoding='utf-8'))
src_ids = {s['id'] for s in sources}
branch_by_id = {b['id']: b for b in d['branches']}
topic_by_id = {t['id']: t for b in d['branches'] for t in b['topics']}

# ---------------------------------------------------------------- new topics
NEW_TOPICS = {
'sys.hw': [
{
 'id':'sys.hw.precision','title':'低精度数值格式与训练数值',
 'summary':'从 FP32/FP16/BF16/TF32 到 FP8 E4M3/E5M2、FP6/FP4（E2M1）与 OCP Microscaling（MX）/NVFP4 块缩放格式，理解低精度如何映射到 Tensor Core 吞吐、HBM 容量与数值误差；覆盖 FP8/FP4 训练配方、缩放策略、误差传播与精度感知缩放律，并与推理侧的量化方法划清边界。',
 'aliases':['低精度','FP8','FP4','NVFP4','MXFP8','MXFP4','block scaling','microscaling','precision'],
 'requires':['sys.hw.gpu'],
 'related':['sys.hw.kernels','sys.train.memory','sys.inf.quant','sys.hw.autokernel'],
 'sources':['fp8-formats','deepseek-v3-2024','precision-scaling-2024','blackwell-blog','ptx-isa','fp4-moe-hopper-2026','quartet-fp4-2025'],
 'units':[
  {'id':'sys.hw.precision.formats','title':'数值格式、舍入与硬件支持',
   'summary':'比较 FP32/FP16/BF16/TF32、FP8 E4M3/E5M2、FP6 与 FP4（E2M1）的位宽、指数/尾数分配、动态范围与累加精度；说明 Tensor Core 对格式、块缩放（MX/NVFP4）与稠密/稀疏口径的支持，以及舍入、溢出与下溢对训练的影响。',
   'keypoints':['FP32/FP16/BF16/TF32/FP8(E4M3,E5M2)/FP4(E2M1) 的位宽、指数与尾数分配及动态范围—分辨率取舍','块缩放与微缩放：OCP MX 的共享指数与固定块大小、NVFP4 的微张量缩放与二级缩放','Tensor Core 的格式支持与累加精度（FP16/BF16/FP8/FP4、FP32 累加）及稠密/稀疏峰值口径','舍入模式（RN、RZ、随机舍入）、溢出/下溢与异常值对梯度与权重的影响','如何按 GPU 代际与 PTX 指令判断某种低精度格式是否有原生硬件支持'],
   'sources':['fp8-formats','blackwell-blog','ptx-isa','hopper-blog','cuda-guide']},
  {'id':'sys.hw.precision.training','title':'FP8/FP4 训练配方与工程实现',
   'summary':'讲 FP8 训练的主权重、延迟缩放与块级缩放、前向/反向格式选择、高精度累加与通信精度，以及 DeepSeek-V3、FP8-LM 的工程配方；介绍 FP4 训练（Quartet、MXFP4 MoE、NVFP4 残差/舍入）的 2025–2026 探索与回退边界。',
   'keypoints':['FP8 训练并非单一方言：per-tensor/per-block 缩放、延迟缩放与 amax 历史、E4M3 前向与 E5M2 反向等格式选择','主权重、梯度、优化器状态与累加器保持 BF16/FP32 的必要性，以及显存与通信的字节预算','DeepSeek-V3 的 FP8 混合精度训练与 FP8-LM 的缩放/延迟缩放实践，及它们依赖的硬件与内核条件','FP4 训练路线：Quartet 的缩放与量化选择、Hopper 上的 MXFP4 MoE 配方、NVFP4 的残差与舍入改进','什么时候必须回退到 BF16/FP32，如何用 loss/梯度监控与可复现实验决定切换'],
   'sources':['deepseek-v3-2024','fp8-lm-2023','fp8-formats','fp4-moe-hopper-2026','quartet-fp4-2025','nvfp4-resround-2026']},
  {'id':'sys.hw.precision.numerics','title':'块缩放数值稳定性与验证',
   'summary':'分析块缩放 GEMM/attention 的误差传播、离群值、随机舍入、Hadamard 旋转、按层/按张量敏感性分析与可复现评测；说明为什么 loss 曲线不足以发现长尾退化，以及数值验证的指标与契约。',
   'keypoints':['量化/块缩放误差如何在矩阵乘、attention 与优化器更新中传播，累加精度为何关键','离群值与异常通道的处理：分块、平滑、Hadamard 旋转与激活残差','随机舍入与确定性舍入对无偏性、可复现性与训练稳定性的取舍','长尾/罕见知识退化：loss 曲线看不出的能力变化需要哪些评测（事实召回、长上下文、生成质量）','数值验证契约：误差界、逐层敏感度、随机种子、跨硬件一致性与回退阈值'],
   'sources':['precision-scaling-2024','fp4-rare-facts-2026','nvfp4-resround-2026','fp4-memory-traffic-2026','precision-scaling-2024']},
  {'id':'sys.hw.precision.scaling','title':'精度感知缩放律与成本权衡',
   'summary':'从 Scaling Laws for Precision 出发，解释有效参数量与精度—数据—参数的最优配置，结合 HBM 流量、吞吐与能耗计算低精度收益；说明何时 FP8/FP4 值得、何时 BF16/FP32 回退更优，以及如何做实验与报告。',
   'keypoints':['精度感知缩放律：低精度等效于减少有效参数量，与数据量/模型规模联合最优化','低精度的收益来源：Tensor Core 吞吐、权重/激活/KV 字节、通信流量与能耗，需逐项核算','精度—质量—成本前沿：在不同模型规模与 token 预算下比较 BF16/FP8/FP4 的总训练成本','训练与推理精度不必一致：训练用 FP8、推理用 FP4/INT4 等组合的误差与一致性风险','报告规范：注明格式、缩放粒度、硬件代际、精度口径与失败回退，避免跨设置横比'],
   'sources':['precision-scaling-2024','deepseek-v3-2024','fp4-memory-traffic-2026','quartet-fp4-2025','energy-agent-blackwell-2026']}
 ],
 'outcomes':[
  {'capability':'格式与硬件判断','standard':'能区分 FP16/BF16/TF32/FP8/FP6/FP4 与块缩放格式的位宽、范围、累加精度和硬件支持，判断某 GPU 代际是否原生支持并说明口径。'},
  {'capability':'低精度训练设计','standard':'能设计 FP8/FP4 训练配方（缩放粒度、主权重、累加、通信精度与回退），并计算其显存、带宽与吞吐收益。'},
  {'capability':'数值验证与证据判断','standard':'能用精度感知缩放律、长尾评测与误差传播分析判断低精度是否值得，识别厂商宣称与单组实验的适用边界。'}
 ],
 'frontier':[
  {'title':'Blackwell 的 FP4/NVFP4 与块缩放训练','year':2026,'kind':'官方文档/预印本','summary':'Blackwell 原生 FP4 张量核心与 MX/NVFP4 微缩放把 4-bit 推向训练前沿；Quartet、MXFP4 MoE 与 ResRound 展示可行性与精度修补，但长尾退化和可复现性仍待验证。','sources':['blackwell-blog','ptx-isa','quartet-fp4-2025','fp4-moe-hopper-2026','nvfp4-resround-2026']},
  {'title':'精度感知缩放律与长尾能力代价','year':2024,'kind':'预印本','summary':'精度感知缩放律把低精度折算为有效参数量；2026 年工作指出 FP4 预训练会减慢罕见事实习得，说明仅看 loss 不足以判断低精度是否安全。','sources':['precision-scaling-2024','fp4-rare-facts-2026']}
 ]
},
{
 'id':'sys.hw.autokernel','title':'自动化内核生成与优化',
 'summary':'2025–2026 年 LLM/Agent 与编译器协同生成 GPU/加速器内核已形成独立方向：从 KernelBench/TritonBench/FlashInfer-Bench 的评测，到生成—编译—剖析—改写的 agent 循环、形式化验证与跨硬件 DSL（Triton/NKI/CuTile/CuTe）。核心张力是生成速度、正确性保障与可移植性能之间的取舍。',
 'aliases':['kernel generation','KernelBench','TritonBench','agentic kernel','kernel design agent','自动内核生成'],
 'requires':['sys.hw.kernels','sys.hw.compilers'],
 'related':['sys.hw.precision','sys.hw.measure','sys.inf.engine','sys.hw.gpu'],
 'sources':['kernelbench-2025','tritonbench-2025','flashinfer-bench-2026','kda-2026','cake-2026','veritile-2026','cuda-tile-2026'],
 'units':[
  {'id':'sys.hw.autokernel.bench','title':'内核生成基准与评价',
   'summary':'梳理 KernelBench（PyTorch 参考→CUDA 内核）、TritonBench（Triton 算子生成）、FlashInfer-Bench（推理系统闭环集成）等基准的任务定义、指标与陷阱；强调正确性、加速比、编译/搜索成本必须联合报告，并警惕 benchmark 过拟合与奖励黑客。',
   'keypoints':['任务定义：从 PyTorch 参考到 CUDA/Triton 内核，输入形状、精度、边界与测试覆盖','评价指标：正确性、相对基线的加速比、编译/搜索时间与失败率，不能只看最高分','FlashInfer-Bench 把内核放回推理系统闭环，验证端到端集成与动态形状','基准偏差来源：测试集泄露、过拟合 benchmark、选择性报告硬件/精度/基线','可复现要求：固定 GPU 型号、驱动/编译器版本、随机种子与测量协议'],
   'sources':['kernelbench-2025','tritonbench-2025','flashinfer-bench-2026']},
  {'id':'sys.hw.autokernel.agent','title':'Agent 循环、反馈与强化学习',
   'summary':'解释生成—编译—剖析—改写的 agent 循环：编译器报错、Nsight 计数器、微基准与测试反馈如何驱动多轮改写；比较 KDA、CAKE、KernelOPT 等 agent 设计与 DRTriton 的 RL 训练路线，并讨论搜索成本、验证器依赖与奖励黑客。',
   'keypoints':['agent 循环：任务分解、候选生成、编译/运行反馈、profiling 归因与迭代改写','编译器与 profiler 反馈接口：报错、性能计数器、roofline 与微基准如何进入上下文','搜索与训练路线：树搜索/多候选、持续学习调优、RL 训练 Triton 生成（DRTriton）','与经典自动调优（TVM/Triton autotune）的边界：搜索空间由谁定义、何时更优','奖励黑客与过拟合：如何用隐藏测试、分布外形状与端到端集成评估泛化'],
   'sources':['kda-2026','cake-2026','kernelopt-2026','drtriton-2026','autocomp-2025','tcl-2026']},
  {'id':'sys.hw.autokernel.verify','title':'正确性契约与形式化验证',
   'summary':'LLM 生成内核最大的风险是「跑得快但结果错」：需要浮点容差、边界形状、随机种子、确定性与多 ISA 验证；Revolta 与 VeriTile 展示多 ISA 与 Triton 内核的机器校验路径，说明形式化方法如何嵌入 CI 与 agent 回路。',
   'keypoints':['数值契约：浮点误差容差、累加顺序、非规格化数、NaN/Inf 与确定性要求','边界与形状：非对齐维度、空张量、极大/极小 batch、动态形状与内存越界','验证方法谱系：差分测试、属性测试、符号执行/翻译验证与机器校验证明（Revolta、VeriTile）','多 ISA 与多硬件：同一算子在 NVIDIA/AMD/其他加速器上的语义一致性与后端差异','把验证嵌入 CI 与 agent 闭环：失败即拒绝候选，报告验证覆盖率与未证明边界'],
   'sources':['veritile-2026','revolta-2026','kernelbench-2025','flashinfer-bench-2026']},
  {'id':'sys.hw.autokernel.crosshw','title':'跨硬件 DSL 与可移植性',
   'summary':'从 Triton、NKI（Trainium）、CUDA Tile、CuTe/CUTLASS 到 ThunderKittens，讨论块级/布局级抽象如何在不同加速器间迁移；可移植性带来覆盖与维护收益，但硬件特化（TMA、TMEM、WGMMA、Tensor Core 形状）仍是性能上限的关键。',
   'keypoints':['主流 DSL 的抽象层：Triton 块程序、NKI 显式片上内存、CUDA Tile 块级 Python、CuTe layout algebra、ThunderKittens tile 模型','可移植性的真实边界：相同代码在不同加速器上的性能差异来自 layout、指令与编译器后端','硬件特化：TMA/tcgen05/WGMMA、共享内存/张量内存与 warp 专用化如何决定上限','工具链与生态：Triton 多后端（AMD/MTIA 等）、CUTLASS/CuTe 模板、TVM/Relax 与手工 CUDA 的分工','迁移决策：模型覆盖、内核库复用、编译时间、调试难度与供应商锁定'],
   'sources':['cuda-tile-2026','cute-2026','triton-mtia-2026','nki-agent-2026','thunderkittens-2024','triton-docs']}
 ],
 'outcomes':[
  {'capability':'基准与方法判断','standard':'能解释 KernelBench/TritonBench/FlashInfer-Bench 的任务与指标，识别选择性报告、基准过拟合与不可复现比较。'},
  {'capability':'Agent 内核优化分析','standard':'能画出生成—编译—剖析—改写的反馈回路，比较 agent 搜索、RL 与经典自动调优的适用条件与成本。'},
  {'capability':'正确性与可移植性','standard':'能设计数值/边界/确定性验证契约，并说明 Triton/NKI/CuTile/CuTe 的可移植收益与硬件特化边界。'}
 ],
 'frontier':[
  {'title':'LLM/Agent 生成内核的评测与闭环','year':2026,'kind':'预印本','summary':'KernelBench 与 TritonBench 建立生成基准，FlashInfer-Bench 把内核放回推理系统闭环；KDA/CAKE/KernelOPT/DRTriton 探索 agent 与 RL 优化。','sources':['kernelbench-2025','tritonbench-2025','flashinfer-bench-2026','kda-2026','cake-2026','kernelopt-2026','drtriton-2026']},
  {'title':'生成内核的正确性验证','year':2026,'kind':'预印本','summary':'Revolta 与 VeriTile 分别从多 ISA 与 Triton 机器校验切入，说明验证正在成为 agentic 内核生成的必经环节。','sources':['revolta-2026','veritile-2026']},
  {'title':'跨硬件 DSL 与可移植性能','year':2026,'kind':'预印本/官方文档','summary':'Triton 向 MTIA/其他加速器扩展，NKI 面向 Trainium，CUDA Tile 与 CuTe 提升块级/布局级表达力；可移植性与硬件特化持续拉扯。','sources':['triton-mtia-2026','nki-agent-2026','cuda-tile-2026','cute-2026']}
 ]
},
],
'sys.train': [
{
 'id':'sys.train.moe','title':'混合专家（MoE）训练系统',
 'summary':'MoE 把每个 token 路由到少量专家，以稀疏激活扩展总参数量，但把训练系统变成「路由 + 全对全通信 + 负载均衡 + 专家放置 + 稀疏 GEMM」的协同问题；EP、容量因子、冗余专家、节点受限路由与 DeepEP/EPLB 等决定吞吐与稳定性。',
 'aliases':['MoE training','expert parallelism','EP','DeepEP','EPLB','all-to-all','专家并行'],
 'requires':['sys.train.parallel','sys.train.communication'],
 'related':['core.arch.moe','sys.train.memory','sys.train.frameworks','sys.train.efficiency'],
 'sources':['deepseek-v3-2024','deepseek-moe-2024','deepseek-v2','switch-2021','deepspeed-moe','deepep-repo','eplb-repo','dualpipe-repo','moe-scaling-2024','upcycling-2025','qwen3-2025','expert-coupling-2026','olmo-core-moe-2026'],
 'units':[
  {'id':'sys.train.moe.comm','title':'专家并行与 All-to-All 通信',
   'summary':'讲清 token dispatch/combine 两次 all-to-all 的流量与延迟模型、节点受限路由、DeepEP 的低延迟/高吞吐模式，以及与计算重叠的双向流水线（DualPipe）。',
   'keypoints':['dispatch 与 combine 两次 all-to-all 的方向、数据量与延迟模型，容量因子如何放大流量','两级路由：节点内 NVLink 域与机间 InfiniBand 的层次化 all-to-all','DeepEP 的 buffer、低延迟/高吞吐内核模式与通信-计算重叠方式','token 丢弃与 padding 对有效计算和通信的影响','如何用 NCCL/Nsight 指标定位 all-to-all 拥塞与负载不均'],
   'sources':['deepseek-v3-2024','deepep-repo','dualpipe-repo','switch-2021','deepspeed-moe','expert-coupling-2026']},
  {'id':'sys.train.moe.balance','title':'负载均衡、EPLB 与专家放置',
   'summary':'说明路由偏斜如何造成专家过载；对比辅助损失、无辅助损失偏置、容量因子、冗余专家与 EPLB 分层重排，并讨论专家放置如何匹配 NVLink 域与机架拓扑。',
   'keypoints':['专家负载指标、容量因子与 token 丢弃的定量关系','辅助负载均衡损失 vs DeepSeek-V3 的无辅助损失偏置更新','冗余专家与 EPLB 的分层重排（GPU/节点级）及其通信代价','专家放置匹配 NVLink 域、机架与网络轨道；动态路由/专家迁移的边界','负载均衡与吞吐、收敛稳定性的联合评估：不能只看最大负载'],
   'sources':['eplb-repo','deepseek-v3-2024','deepseek-moe-2024','switch-2021','gshard','expert-coupling-2026']},
  {'id':'sys.train.moe.kernels','title':'MoE 内核、token 置换与路由重放',
   'summary':'讲 grouped GEMM、token permutation/unpermutation、融合 dispatch/combine、路由重放与显存开销；说明这些内核如何决定 MoE 训练的有效效率与可复现性。',
   'keypoints':['token 排序/置换与分组 GEMM 的数据布局和索引开销','融合 dispatch/combine、共享专家与细粒度专家的内核组织','路由重放（routing replay）对训练-推理一致性与可复现性的作用','激活、路由表、通信 buffer 与工作区的显存峰值','用微基准定位 permute/index 与专家 GEMM 的实际开销占比'],
   'sources':['deepep-repo','deepgemm-repo','deepseek-v3-2024','deepseek-moe-2024','olmo-core-moe-2026']},
  {'id':'sys.train.moe.training','title':'MoE 训练配方、FP8 与吞吐',
   'summary':'从系统工程角度讲细粒度/共享专家、EP+TP+DP+PP 的 4D 组合、FP8 专家 GEMM 与通信缩放、容量因子、MFU 口径与大规模训练报告。',
   'keypoints':['EP/TP/DP/PP 的 4D 组合、每卡显存与专家放置的相互约束','FP8 专家 GEMM 与 all-to-all 的缩放/累加、精度与稳定性','MoE 的 FLOPs/MFU 必须按激活参数量与路由 token 数计算，不能直接套用总参数量','负载不均、路由抖动与 loss 稳定性：监控哪些指标与如何回滚','从稠密 upcycle 到 MoE 或持续预训练的系统约束与成本'],
   'sources':['deepseek-v3-2024','deepseek-moe-2024','moe-scaling-2024','upcycling-2025','qwen3-2025','olmo-core-moe-2026']}
 ],
 'outcomes':[
  {'capability':'MoE 通信与拓扑建模','standard':'能推导 dispatch/combine 流量与容量因子的影响，解释节点受限路由、DeepEP 与通信-计算重叠的收益条件。'},
  {'capability':'负载均衡与专家放置','standard':'能比较辅助损失、无辅助损失偏置、冗余专家与 EPLB 的机制，并针对拓扑设计专家放置与重排策略。'},
  {'capability':'MoE 效率与稳定性判断','standard':'能按激活参数计算 MoE FLOPs/MFU，解释 FP8 EP 的数值与通信风险，并设计监控与回退。'}
 ],
 'frontier':[
  {'title':'DeepEP/EPLB/DualPipe 与工业级 MoE 训练','year':2025,'kind':'技术报告/开源项目','summary':'DeepSeek-V3 用细粒度专家、无辅助损失均衡、FP8 与通信重叠训练 671B MoE；DeepEP、EPLB 与 DualPipe 将 dispatch/combine、负载均衡与双向流水线工程化。','sources':['deepseek-v3-2024','deepep-repo','eplb-repo','dualpipe-repo']},
  {'title':'专家放置、激活压缩与 all-to-all 降本','year':2026,'kind':'预印本','summary':'Expert Coupling 与激活压缩 EP 通过相关放置、token 重排与压缩降低 all-to-all 开销；Olmo-core 开源了可扩展 MoE 训练配方。','sources':['expert-coupling-2026','ep-activation-compression-2026','olmo-core-moe-2026']}
 ]
},
{
 'id':'sys.train.longctx','title':'长上下文训练系统',
 'summary':'长上下文训练把序列维推到数十万到百万 token，注意力计算/激活随长度增长，必须组合 CP/TP/PP、分块注意力、重计算、长序列数据与课程；系统目标是在可控通信与显存下训练并评估长上下文能力。',
 'aliases':['long context training','context parallelism','CP','Ring Attention','Ulysses','长上下文','序列并行'],
 'requires':['sys.train.parallel','sys.train.memory','sys.train.communication'],
 'related':['core.arch.position','core.arch.efficient','core.pretrain.midtrain','sys.train.data'],
 'sources':['ring-attention','deepspeed-ulysses','selective-activation-recompute','context-parallel-2024','composable-cp-2026','autosp-2026','lightning-cp-2026','nsp-2026','basp-2026','llama3-2024','packing-2021'],
 'units':[
  {'id':'sys.train.longctx.cp','title':'上下文并行实现与选择',
   'summary':'讲 Ring Attention、all-gather KV、Ulysses all-to-all 与混合 CP+TP/PP 的通信/显存取舍，以及因果掩码负载均衡（分块/ZigZag）与 CP 度的选择。',
   'keypoints':['Ring 分块传输 KV 与 all-gather KV 的通信量、显存与重叠方式','Ulysses 用 all-to-all 在序列维与头维间转换的代价与适用条件','因果注意力的负载均衡分块（如 ZigZag）与 block-wise 计算','CP 度与 NVLink/IB 拓扑、GQA/TP/PP 组合的约束','百万 token 训练中 CP 的报告口径与扩展效率'],
   'sources':['ring-attention','deepspeed-ulysses','context-parallel-2024','composable-cp-2026','lightning-cp-2026','autosp-2026']},
  {'id':'sys.train.longctx.memory','title':'长序列激活、重计算与显存',
   'summary':'估算长序列激活与注意力中间量，比较全量/选择性重计算、FlashAttention 分块、offload 与 CP 对峰值显存的影响，并给出容量规划方法。',
   'keypoints':['注意力 O(L²) 中间量为何不能物化，FlashAttention 分块如何把显存降到 O(L)','逐层检查点、√L 分段检查点与选择性重计算的显存—重算权衡','CP 后每卡 KV/激活分片与 all-gather 缓冲的显存核算','CP+PP 的微批大小、激活峰值与流水线气泡耦合','用显存公式反推最大序列长度、微批与并行度'],
   'sources':['selective-activation-recompute','ring-attention','deepspeed-ulysses','llama3-2024','flashattention-3']},
  {'id':'sys.train.longctx.curriculum','title':'长上下文数据、packing 与课程',
   'summary':'讲长序列数据构建、packing 与文档边界、长度课程与长上下文 mid-training 的数据系统实现，以及如何避免短序列能力回退。',
   'keypoints':['长序列 packing 与 attention mask：跨文档隔离与位置重置','文档边界、样本截断与数据配比对有效长度的决定作用','长度课程/退火与长上下文 mid-training 阶段的安排','长上下文评测集与短序列能力回退的检测','流式加载、分片与断点续训在长序列下的实现细节'],
   'sources':['packing-2021','llama3-2024','nsp-2026','context-parallel-2024','streaming-docs']},
  {'id':'sys.train.longctx.throughput','title':'长上下文吞吐与成本核算',
   'summary':'核算长上下文训练的 FLOPs（含注意力 L² 项）、通信、重算与 tokens/s，对比 CP/TP/PP 组合与不同长度下的成本，并解释 MFU/goodput 口径。',
   'keypoints':['线性层 FLOPs 与注意力 L² 项的占比随序列长度的变化','CP 通信与重算对步时间、MFU 与扩展效率的影响','长上下文训练的显存约束如何迫使重计算/CP 组合','长度—成本曲线与容量规划：每 token 成本随长度上升的来源','2024–2026 系统报告的对比口径：模型、序列长度、并行度与精度'],
   'sources':['context-parallel-2024','autosp-2026','basp-2026','llama3-2024','megascale']}
 ],
 'outcomes':[
  {'capability':'上下文并行机制','standard':'能比较 Ring、all-gather KV、Ulysses 与混合 CP 的通信/显存代价，解释因果掩码负载均衡与 CP 度选择。'},
  {'capability':'长序列显存与重算','standard':'能估算长序列激活、KV 分片与重计算开销，给出最大序列长度与微批的容量规划。'},
  {'capability':'数据与成本核算','standard':'能设计长上下文 packing/课程/评估，并计算含 L² 项的训练 FLOPs、通信与每 token 成本。'}
 ],
 'frontier':[
  {'title':'百万 token 的上下文并行','year':2024,'kind':'预印本','summary':'Context Parallelism 与 Ring/Ulysses 把序列切到多卡；Composable CP、Lightning CP 与 AutoSP 进一步降低通信与实现复杂度。','sources':['context-parallel-2024','composable-cp-2026','lightning-cp-2026','autosp-2026']},
  {'title':'变长序列并行与生产级长上下文训练','year':2026,'kind':'预印本','summary':'NSP/BASP 面向变长序列与批次感知的通信优化；生产报告显示长上下文训练常作为独立 mid-training 阶段。','sources':['nsp-2026','basp-2026']}
 ]
},
],
'sys.inf': [
{
 'id':'sys.inf.reasoning','title':'推理负载与 Test-Time Scaling 服务',
 'summary':'推理模型与 Agent 把计算从训练后移到推理期：更长的思维链、并行采样与验证、多轮工具调用使输出长度、KV 占用和请求形态显著偏离传统 chat。本主题覆盖负载建模、并行采样/树搜索、会话/程序级调度以及思考预算与压缩，目标是让服务在质量、尾延迟和成本之间按 SLO 取舍。',
 'aliases':['reasoning serving','long CoT serving','test-time scaling','thinking budget','agent serving','推理服务','长思维链'],
 'requires':['sys.inf.kv','sys.inf.serving'],
 'related':['sys.inf.batching','sys.inf.spec','sys.inf.quant','core.reasoning.tts','core.reasoning.search','core.rl.agentic'],
 'sources':['deepseek-r1-2025','s1-2025','snell-2024-tts','monkeys-2024','autellix-2025','symbiosys-2026','sglang-thinking-budget-doc','sglang-session-cache-doc','vllm-semantic-router-blog'],
 'units':[
  {'id':'sys.inf.reasoning.load','title':'推理负载与 Test-Time Scaling 特征',
   'summary':'推理模型把更多计算放到推理期：长链思考、并行采样与验证使输出长度与算力需求分布显著右移；服务系统需区分思考 token 与答案 token，按输出长度分布、样本数和验证成本建模容量与成本。',
   'keypoints':['长 CoT 把单请求 decode 步数推到千级甚至万级，输出 token 主导延迟、显存与能耗','test-time scaling 有串行长思考与并行采样/验证（best-of-N、树搜索）两条路线，资源形态不同','并行采样使 KV 与 decode 批按分支数放大，需要前缀共享与结果聚合','需按 reasoning/answer token 分账，并按 P50/P99 输出长度做容量规划','准确率随采样数的边际收益递减，系统应按边际收益决定采样预算'],
   'sources':['deepseek-r1-2025','s1-2025','snell-2024-tts','monkeys-2024','snell-2024-tts']},
  {'id':'sys.inf.reasoning.parallel','title':'并行采样、树搜索与验证服务',
   'summary':'best-of-N、beam search、树状推理（ToT/MCTS）在服务端表现为共享前缀的多分支 decode 与验证器调用；引擎需提供 fork/join 原语、分支 KV 管理与树形验证，调度要兼顾分支公平与尾延迟。',
   'keypoints':['并行采样 n>1 共享提示前缀 KV，分支按需复制，KV 预算随 n 增长','树搜索按节点扩展/剪枝，需要动态分支、取消与结果汇总原语','验证器/奖励模型可与生成同池或独立部署，避免验证尾延迟放大端到端 SLO','树注意力可一次验证多个草稿分支，与投机解码的树形候选统一','按请求组而非单序列计量 token 与缓存占用'],
   'sources':['monkeys-2024','sglang','eagle2','specinfer-2023','sequoia-2024']},
  {'id':'sys.inf.reasoning.agent','title':'Agent 工作流与会话级服务',
   'summary':'Agent 请求由多轮对话、工具调用、分支与重试组成的会话/程序构成；调度单元应从单请求上升到程序或会话，利用工具等待间隙切换请求，并复用会话前缀 KV、隔离租户与恢复中断。',
   'keypoints':['以程序/会话为调度单元，按依赖、优先级与 deadline 排队','工具调用等待期间释放或切换 GPU，避免占着显存空等','会话前缀 radix cache 用软引用保护活跃会话，可被紧急回收','多租户/多会话需缓存域隔离、取消、超时与幂等重试','端到端任务 SLO（完成时间/成功率）比单 token 延迟更贴近体验'],
   'sources':['autellix-2025','infercept-2024','symbiosys-2026','sglang-session-cache-doc','vllm-router-blog']},
  {'id':'sys.inf.reasoning.control','title':'思考预算、压缩与尾延迟控制',
   'summary':'推理模型输出长度不可预测，必须用思考预算、推理轨迹压缩/修剪与上下文压缩控制尾延迟与容量；这些机制需与准入、抢占和降级联动，避免单请求耗尽队列。',
   'keypoints':['thinking budget 分为提示软约束与 grammar/logit 硬约束，硬约束才能保证 token 上限','推理轨迹压缩/修剪减少重算与 KV 占用，但可能损伤准确率，需按任务校准','上下文压缩与会话摘要降低多轮/Agent 的 prefill 与 KV 增长','预算、最大输出长度应与队列长度和 SLO 联动，过载时降级','长尾输出需要单独监控 P95/P99 与输出 token 分布'],
   'sources':['sglang-thinking-budget-doc','sglang-rac-doc','reasoning-pruning-2025','deepseek-r1-2025','sglang-session-cache-doc']}
 ],
 'outcomes':[
  {'capability':'推理负载建模','standard':'能按输出长度分布、采样数、验证成本估算容量、KV 与成本，区分 reasoning/answer token 并做分位数规划。'},
  {'capability':'并行与树搜索服务','standard':'能设计 fork/join、分支 KV、验证器部署与请求组计量，说明树验证与投机解码的关系。'},
  {'capability':'预算与 Agent 调度','standard':'能设计思考预算、轨迹压缩与会话级缓存/调度，并定义任务级 SLO 与降级策略。'}
 ],
 'frontier':[
  {'title':'推理模型服务系统化','year':2026,'kind':'官方文档/预印本','summary':'thinking budget、reasoning-aware compression、语义路由把长 CoT 与输出预算变成引擎一等特性。','sources':['deepseek-r1-2025','sglang-thinking-budget-doc','sglang-rac-doc','vllm-semantic-router-blog']},
  {'title':'Agent 程序级调度与 KV 亚稳态','year':2026,'kind':'预印本','summary':'Autellix/InferCept/SymbioSys 把调度对象提升到程序/会话；KV 容量压力会使 Agent 服务出现亚稳态，需要准入、驱逐与告警。','sources':['autellix-2025','infercept-2024','symbiosys-2026','kv-metastability-2026']},
  {'title':'并行采样与验证服务','year':2024,'kind':'预印本','summary':'Large Language Monkeys 显示重复采样的覆盖扩展与边际收益；树形验证、约束 beam 与请求组计量成为服务原语。','sources':['monkeys-2024','specinfer-2023','sequoia-2024']}
 ]
},
{
 'id':'sys.inf.kvcache','title':'KV Cache 压缩、分层与生命周期',
 'summary':'当 KV cache 超出单卡显存或带宽预算，系统需要在序列之间、时间与存储层级上管理它：驱逐/稀疏保留降低每序列占用，分层 offload 把冷 KV 放到 DRAM/SSD/远端池，生命周期管理处理共享、固定、失效与租户隔离。本主题关注跨请求与跨层级的缓存治理，与单序列容量、分页和前缀机制互补。',
 'aliases':['KV cache management','KV eviction','KV offload','HiCache','LMCache','KV cache lifecycle','KV 驱逐','KV 分层'],
 'requires':['sys.inf.kv'],
 'related':['sys.inf.batching','sys.inf.distributed','sys.inf.quant','sys.inf.reliability','sys.hw.storage'],
 'sources':['h2o-2023','snapkv-2024','streamingllm-2023','quest-2024','minference-2024','nsa-2025','sglang-hicache-doc','lmcache-repo','cachegen-2024','cacheblend-2024','prompt-cache-2023','mooncake','kv-cache-memory-wall-2026','sglang-session-cache-doc','prompt-leakage-2026','dp-prefix-2026'],
 'units':[
  {'id':'sys.inf.kvcache.evict','title':'压缩、驱逐与稀疏保留',
   'summary':'当 KV 超过显存或带宽预算，需要按重要性保留子集：重击者/最近窗口/attention sink 驱逐与查询感知稀疏方法；本质是以精度换容量与带宽，且必须与共享前缀的引用计数协调。',
   'keypoints':['驱逐/保留策略：重击者、最近窗口、attention sink 与查询感知 top-k','稀疏注意力同时降低 prefill 与 decode 的 KV 读取（Quest/MInference/NSA/DSA）','压缩/驱逐会改变输出分布，需按任务与长上下文召回评估','被多个请求共享的前缀块不能随意驱逐，需锁/引用计数或版本','稀疏索引与分页分配的元数据开销需计入预算'],
   'sources':['h2o-2023','snapkv-2024','streamingllm-2023','quest-2024','minference-2024','nsa-2025','atrium-2026','kv-cheese-2026']},
  {'id':'sys.inf.kvcache.tiered','title':'分层 KV 缓存与 Offload',
   'summary':'把 GPU 放不下的 KV 缓存溢出到 CPU DRAM、SSD 或远端内存池，用预取、压缩和计算重叠隐藏传输延迟；HiCache、LMCache、InfiniGen、CacheGen 等以带宽换容量，适用于长上下文与多轮 Agent。',
   'keypoints':['层级：HBM→主机 DRAM→NVMe/远端存储，按热度与距离做预取/淘汰','传输必须与 prefill/decode 重叠，否则 PCIe/网络成为新瓶颈','前缀树/页面级元数据、压缩和一致性是系统关键','命中率与传输带宽决定收益，冷数据回填可能拖慢请求','可跨实例/跨节点池化，但需租户隔离与失效策略'],
   'sources':['sglang-hicache-doc','sglang-hicache-blog','sglang-hicache-distributed-blog','lmcache-repo','infinigen-2024','cachegen-2024','mooncake','monokv-2026','sluice-2026','loomkv-2026']},
  {'id':'sys.inf.kvcache.lifecycle','title':'缓存生命周期、会话与隔离',
   'summary':'KV cache 不是一次性分配：从写入、共享、固定（pin）、驱逐到回收，生命周期由调度器与内存管理器共同管理；会话缓存、非前缀复用、缓存键的作用域与淘汰策略决定命中率、尾延迟和多租户隔离。',
   'keypoints':['缓存键包含模型/tokenizer/租户/权限域，避免跨用户泄露','会话缓存用软引用保护活跃会话，但不阻止紧急回收','淘汰策略（LRU/LFU/优先级）影响命中率与公平性','非前缀/跨文档 KV 复用需验证一致性（CacheBlend/EPIC/代理上下文）','失效/版本更新需能批量回收，避免旧权重 KV 污染'],
   'sources':['sglang-session-cache-doc','sglang-radix-eviction-doc','cacheblend-2024','epic-2024','prompt-cache-2023','prompt-leakage-2026','dp-prefix-2026','prefix-metastability-2026']}
 ],
 'outcomes':[
  {'capability':'驱逐与稀疏机制','standard':'能比较重击者/窗口/sink/查询感知稀疏的保留策略，说明其精度代价、共享冲突与元数据开销。'},
  {'capability':'分层缓存设计','standard':'能设计 HBM→DRAM→SSD/远端的 KV 分层、预取与重叠方案，并计算命中率与传输瓶颈。'},
  {'capability':'生命周期与隔离','standard':'能解释缓存键作用域、软引用、淘汰与失效策略，识别跨租户泄露与旧版本污染风险。'}
 ],
 'frontier':[
  {'title':'KV 作为独立内存层级','year':2026,'kind':'预印本/官方文档','summary':'HiCache/LMCache/MonoKV/LoomKV 把 KV 从 GPU 扩展到主机、SSD 与机柜池，传输、预取与一致性成为核心。','sources':['sglang-hicache-blog','sglang-hicache-distributed-blog','lmcache-repo','monokv-2026','loomkv-2026','kv-cache-memory-wall-2026']},
  {'title':'稀疏与学习式 KV 管理','year':2026,'kind':'预印本','summary':'从 H2O/SnapKV 到 Quest/MInference/NSA，再到 KV-Cheese 与 Atrium 的学习式/近最优管理。','sources':['h2o-2023','snapkv-2024','quest-2024','nsa-2025','kv-cheese-2026','atrium-2026']},
  {'title':'KV 缓存安全与隐私','year':2026,'kind':'预印本','summary':'CPU-GPU KV 管理可泄露提示词，推动租户域隔离与差分隐私前缀共享。','sources':['prompt-leakage-2026','dp-prefix-2026']}
 ]
},
{
 'id':'sys.inf.moe','title':'MoE 推理与专家并行',
 'summary':'MoE 以稀疏激活降低每 token 计算，但专家权重总量与 all-to-all 通信成为推理新瓶颈；系统需在专家并行、冗余/迁移负载均衡、attention–expert 解耦与专家分页/卸载之间取舍，并支持超大 MoE 的多机部署与 SLO。',
 'aliases':['MoE inference','expert parallelism','EPLB','Paged Experts','Wide-EP','MoE 推理'],
 'requires':['sys.inf.distributed','sys.inf.kv'],
 'related':['core.arch.moe','sys.train.moe','sys.hw.accelerators','sys.inf.serving'],
 'sources':['megascale-infer','deepseek-v3-2024','deepep-repo','eplb-repo','deepgemm-repo','sglang-paged-experts-doc','vllm-large-scale-serving-blog','sglang-kimi-k2-ep-blog','moe-infinity-2024','qwen3-2025'],
 'units':[
  {'id':'sys.inf.moe.ep','title':'专家并行与 all-to-all 推理',
   'summary':'解释推理阶段专家如何分片到多卡、top-k 路由产生的 dispatch/combine 通信如何与专家 GEMM 重叠，以及 DeepEP/DeepGEMM 等内核与批量/序列长度对效率的影响。',
   'keypoints':['专家放置与 EP 度同显存、批大小和每卡权重量的关系','top-k 路由产生 all-to-all 通信，需与专家 GEMM 重叠以隐藏延迟','DeepEP/DeepGEMM 等库提供的 dispatch/combine 与 FP8 GEMM 内核','批大小、序列长度与专家热度如何改变 EP 的收益','attention 与 expert 的 KV/权重分片差异'],
   'sources':['megascale-infer','deepseek-v3-2024','deepep-repo','deepgemm-repo','vllm-large-scale-serving-blog']},
  {'id':'sys.inf.moe.balance','title':'专家负载均衡、冗余与迁移',
   'summary':'热点专家会造成长尾与吞吐下降；说明冗余专家、EPLB 分层重排、动态迁移与 wide-EP 的机制，以及如何度量负载均衡与尾延迟。',
   'keypoints':['专家负载分布与热点检测：按 rank/节点统计 token 数与排队','冗余专家与 EPLB 的 GPU/节点级重排，及其通信与切换成本','动态专家迁移/副本放置与拓扑（NVLink 域、机架）的匹配','wide-EP 与 PD 分离组合时负载均衡与容量的耦合','用 TPOT 尾延迟、专家等待与 all-to-all 时间评价均衡'],
   'sources':['eplb-repo','vllm-large-scale-serving-blog','sglang-kimi-k2-ep-blog','megascale-infer','deepseek-v3-2024']},
  {'id':'sys.inf.moe.disagg','title':'Attention–Expert 解耦与专家分页',
   'summary':'当专家权重总量超过 GPU 显存或 attention 与 expert 负载失配时，需要解耦部署、专家分页/卸载与预取；MegaScale-Infer、Paged Experts 与 MoE-Infinity 展示不同取舍。',
   'keypoints':['MegaScale-Infer 的 attention/expert 分离池与独立扩缩容','PD 分离 + EP 的部署拓扑与 KV/路由数据流','专家分页（Paged Experts）与主机内存/SSD 卸载的预取与命中','专家权重的冷热分离与容量规划，避免热点专家打满显存','解耦引入的传输延迟、一致性与故障域边界'],
   'sources':['megascale-infer','sglang-paged-experts-doc','sglang-paged-experts-blog','moe-infinity-2024','vllm-large-scale-serving-blog']}
 ],
 'outcomes':[
  {'capability':'MoE 推理通信建模','standard':'能解释 expert parallel 下的 all-to-all、与专家 GEMM 的重叠，以及批大小/序列长度对收益的影响。'},
  {'capability':'负载均衡与容量','standard':'能设计冗余专家/EPLB/迁移策略并度量热点与尾延迟，估算专家权重与 KV 的容量。'},
  {'capability':'解耦与专家分页','standard':'能比较 attention–expert 分离、PD+EP 与专家分页/卸载的适用场景与传输代价。'}
 ],
 'frontier':[
  {'title':'生产级 PD + Wide-EP','year':2025,'kind':'官方博客/开源项目','summary':'vLLM Wide-EP/EPLB 与 SGLang 在 128 H200 上部署 Kimi K2 的 PD+EP 实践显示大规模 MoE 服务需要专家并行与负载均衡协同。','sources':['vllm-large-scale-serving-blog','sglang-kimi-k2-ep-blog','deepseek-v3-2024']},
  {'title':'Attention–Expert 解耦与专家分页','year':2025,'kind':'预印本/官方文档','summary':'MegaScale-Infer 分离 attention 与 expert 池；Paged Experts 与 MoE-Infinity 用主机内存分页支持超出 GPU 的 MoE。','sources':['megascale-infer','sglang-paged-experts-doc','sglang-paged-experts-blog','moe-infinity-2024']}
 ]
},
{
 'id':'sys.inf.multimodal','title':'多模态与扩散推理服务',
 'summary':'多模态与生成模型推理不再以文本 decode 为中心：视觉/音频 encoder 计算集中在请求初始化，扩散模型按去噪步迭代且可并行/缓存，全模态模型含流式与双工输出。主题覆盖 encoder–prefill–decode 分离（EPD）、扩散并行与步缓存、全模态调度与多模态 SLO，强调与文本 LLM 服务不同的瓶颈与指标。',
 'aliases':['multimodal serving','diffusion serving','EPD','omni-modality','vLLM-Omni','多模态推理'],
 'requires':['sys.inf.engine','sys.inf.kv'],
 'related':['core.mm.vision','core.arch.diffusion','sys.hw.accelerators','sys.inf.distributed'],
 'sources':['vllm-omni-blog','vllm-epd-blog','sglang-epd-doc','sglang-diffusion-blog','distrifusion-2024','teacache-2024','parallel-sampling-diffusion-2023','deepcache-2023','qwen25omni-2025'],
 'units':[
  {'id':'sys.inf.multimodal.encoder','title':'多模态编码器与 EPD 分离',
   'summary':'视觉/音频 encoder 的请求初始化计算与文本 prefill/decode 特征不同；vLLM encoder disaggregation 与 SGLang EPD 用独立资源池、流水与 encoder 输出缓存降低干扰并提升吞吐。',
   'keypoints':['Encoder/Prefill/Decode 三阶段的算力、显存与延迟特征差异','ViT 动态分辨率、批处理与 encoder 输出缓存对成本的影响','vLLM encoder disaggregation 与 SGLang EPD 的资源池/流水设计','多模态请求与纯文本请求混部时的干扰与隔离','EPD 的传输开销与拓扑放置（图像特征/KV）'],
   'sources':['vllm-epd-blog','sglang-epd-doc','sglang-hetero-epd-blog','sglang-vlm-performance-tuning-doc','vllm-omni-blog']},
  {'id':'sys.inf.multimodal.diffusion','title':'扩散/视频生成推理的并行与缓存',
   'summary':'扩散模型按去噪步串行迭代，每步是完整网络前向；DistriFusion 等并行、DeepCache/TeaCache 等跨步缓存与步蒸馏减少步数或提高每步效率，指标是首帧/每张/每秒帧延迟与显存。',
   'keypoints':['去噪循环的串行依赖与每步计算特征，批处理与多请求调度','并行采样/分布式扩散（DistriFusion 等）的通信与延迟权衡','跨步缓存（DeepCache、TeaCache）与步蒸馏的加速机制及质量代价','视频扩散的时序冗余、帧间批处理与实时性指标','扩散推理服务与 LLM decode 服务的本质差异（迭代步 vs token）'],
   'sources':['distrifusion-2024','parallel-sampling-diffusion-2023','deepcache-2023','teacache-2024','sglang-diffusion-blog','vllm-omni-diffusion-cache-blog']},
  {'id':'sys.inf.multimodal.omni','title':'全模态与流式服务',
   'summary':'文本、图像、音频、视频任意输入与流式/双工输出需要统一 tokenizer/调度与音视频编解码；vLLM-Omni 等统一引擎的难点在阶段依赖、背压与实时性。',
   'keypoints':['全模态输入/输出的 token 化与模态编码器组织','流式/双工输出的阶段依赖、背压与取消','vLLM-Omni/SGLang 全模态引擎的组件与调度','实时性指标（首包/首帧/每秒帧/中断延迟）与容量规划','多模态会话缓存与阶段级 SLO 的监控'],
   'sources':['vllm-omni-blog','qwen25omni-2025','sglang-diffusion-blog','sglang-epd-doc','sglang-hetero-epd-blog']}
 ],
 'outcomes':[
  {'capability':'阶段特征建模','standard':'能区分 encoder、prefill、decode 与扩散去噪步的计算/显存/延迟特征，并据此设计资源池与 SLO。'},
  {'capability':'分离与缓存设计','standard':'能解释 EPD 分离、encoder 输出缓存、扩散跨步缓存与并行的收益和传输/质量代价。'},
  {'capability':'全模态调度','standard':'能描述全模态与流式服务的阶段依赖、背压、取消和实时性指标。'}
 ],
 'frontier':[
  {'title':'EPD 分离与多模态 encoder 调度','year':2025,'kind':'官方博客/文档','summary':'vLLM encoder disaggregation 与 SGLang EPD/异构 EPD 把视觉 encoder、prefill、decode 拆分到独立资源池，减少相互干扰。','sources':['vllm-epd-blog','sglang-epd-doc','sglang-hetero-epd-blog']},
  {'title':'扩散推理的并行与步缓存','year':2025,'kind':'预印本/官方博客','summary':'DistriFusion、DeepCache/TeaCache 与 SGLang Diffusion 从并行、缓存和步蒸馏三路加速扩散/视频生成推理。','sources':['distrifusion-2024','deepcache-2023','teacache-2024','sglang-diffusion-blog']},
  {'title':'全模态服务引擎','year':2025,'kind':'官方博客/技术报告','summary':'vLLM-Omni 与 Qwen2.5-Omni 等把文本、图像、音频、视频输入输出统一到一个服务栈，阶段依赖与实时性是核心挑战。','sources':['vllm-omni-blog','qwen25omni-2025']}
 ]
},
],
}

# Insert into branch topics at sensible positions (index, topic)
INSERT_AT = {
 'sys.hw.precision': ('sys.hw', 1),
 'sys.hw.autokernel': ('sys.hw', 5),
 'sys.train.moe': ('sys.train', 1),
 'sys.train.longctx': ('sys.train', 3),
 'sys.inf.kvcache': ('sys.inf', 1),
 'sys.inf.moe': ('sys.inf', 7),
 'sys.inf.reasoning': ('sys.inf', 9),
 'sys.inf.multimodal': ('sys.inf', 10),
}

def normalize_topic(spec):
    t = {k: spec[k] for k in ('id','title','summary','aliases','requires','related','sources','units','outcomes','frontier') if k in spec}
    t['status'] = 'pending'
    return t

for branch_id, topics in NEW_TOPICS.items():
    b = branch_by_id[branch_id]
    for spec in topics:
        if spec['id'] in topic_by_id:
            continue
        t = normalize_topic(spec)
        _, idx = INSERT_AT[spec['id']]
        b['topics'].insert(idx, t)
        topic_by_id[t['id']] = t
print('new topics:', [t['id'] for ts in NEW_TOPICS.values() for t in ts])

# ------------------------------------------------------- new units (existing topics)
NEW_UNITS = {
'sys.hw.gpu': [
 {'id':'sys.hw.gpu.generations','title':'Hopper/Blackwell 代际与异步执行',
  'summary':'从 Hopper 到 Blackwell/Blackwell Ultra，SM 增加 TMA、thread block cluster、warpgroup MMA（WGMMA）、warp specialization 与 Tensor Memory（TMEM）；Blackwell 的 5 代 Tensor Core（tcgen05）支持 2-CTA MMA 与块缩放 FP4/FP6/FP8，并配合 HBM3e 与双 die 封装。',
  'keypoints':['TMA 把多维张量搬运从线程指令解耦为异步引擎，配合 mbarrier 形成多级流水','thread block cluster 与 distributed shared memory 让多个 SM 协同共享数据','WGMMA/tcgen05 的异步、warpgroup/单线程发射模型与 2-CTA 协同；TMEM 与寄存器/共享内存的分工','代际吞吐口径（dense/sparse、FP16/FP8/FP4）必须注明，不能跨精度横比','HBM3e/双 die 封装对容量与带宽的影响，以及新的并行/放置约束'],
  'sources':['hopper-bench-2024','blackwell-blog','blackwell-tuning-guide','hopper-tuning-guide','ptx-isa','tma-characterization-2026']},
],
'sys.hw.kernels': [
 {'id':'sys.hw.kernels.decode','title':'Decode 注意力、KV 布局与生成内核',
  'summary':'自回归 decode 每步只生成一个 token，注意力从 prefill 的 compute-bound 转为 KV 读取的 memory-bound：块表/paged KV 布局、split-KV 并行、GQA/MQA/MLA 的 head 布局、FP8/FP4 KV 与片上反量化，以及 CUDA Graph 下的启动与调度开销。',
  'keypoints':['prefill 与 decode 的 Roofline 位置差异，以及 KV 读取流量的估算','paged/block-sparse KV 布局与解码内核调度（FlashInfer 的可组合模板）','split-KV/长上下文负载均衡，以及 GQA/MLA 头布局对内核的影响','FP8/FP4 KV 在 Hopper/Blackwell 上的反量化与带宽权衡','与 CUDA Graph、连续批处理的接口和内核启动开销'],
  'sources':['flashinfer','flashattention-3','fa4-2026','liminal-2025','fp4-kv-hopper-2026','vllm-docs']},
],
'sys.hw.compilers': [
 {'id':'sys.hw.compilers.codegen','title':'Inductor/Triton 代码生成与自动调优',
  'summary':'torch.compile/Inductor 与 Triton 编译器把高层算子降到 Triton/C++ 内核；理解 IR 下降（TTIR/TTGIR/LLVM）、layout/block size/num_warps/num_stages 搜索、编译缓存、CUDA Graph 捕获与自动调优，才能判断自动生成能否达到手写内核。',
  'keypoints':['Inductor 的 lowering、调度与 Triton/C++ 代码生成','Triton 编译流水线与 autotune 参数（BLOCK_SIZE、num_warps、num_stages）','编译缓存、形状特化、guard 失败与重编译代价；CUDA Graph 捕获的固定地址与形状约束','自动调优方法：TVM MetaSchedule、持续学习调优与跨硬件程序优化（TCL/Autocomp）','与 Agent 生成内核的分工：静态编译器 pass 与反馈式搜索的边界'],
  'sources':['pytorch-compiler-docs','triton-docs','anatomy-triton-attention-2025','autocomp-2025','tcl-2026','cuda-tile-2026']},
],
'sys.hw.measure': [
 {'id':'sys.hw.measure.power','title':'数据中心电力、散热与可靠性度量',
  'summary':'把 GPU 板卡功率扩展到整机、机架与数据中心：液冷、PUE、机架功率预算、功耗封顶与功率感知调度；同时把 GPU 故障率、降频、ECC 与慢卡纳入测量，说明可靠性与可观测性如何影响有效算力。',
  'keypoints':['功率测量边界：板卡（NVML/DCGM）、CPU（RAPL）、整机（如 DGX B200 约 14.3 kW）、机架与站点','PUE、风冷/液冷与功耗封顶对吞吐—延迟与容量规划的影响','GPU 故障、降频、ECC、row remap 与慢卡的统计与检测（H100/A100 大规模数据）','机密计算/TEE 的性能开销与对服务容量的影响','能耗/可靠性报告口径：采样窗口、空闲功耗、故障注入与每 token 归一化'],
  'sources':['power-hungry','dgx-b200-page','h200-page','energy-agent-blackwell-2026','power-limit-amd-2026','gpu-resilience-2025','megascale','blackwell-confidential-2026']},
],
'sys.hw.storage': [
 {'id':'sys.hw.storage.gds','title':'GPUDirect Storage、CXL 与分层 I/O',
  'summary':'GPUDirect Storage 在 GPU 显存与 NVMe/文件系统之间建立 DMA 直通路径，绕过主机内存 bounce buffer；结合 CXL 内存池、Grace Hopper 统一内存与 KV/权重 offload，说明存储层级如何改变检查点、模型加载与 KV 分层。',
  'keypoints':['GPUDirect Storage 的 DMA 路径、兼容文件系统/驱动要求，以及与 read()+H2D 的带宽/CPU 占用对比','训练检查点「本地 NVMe 暂存 + 异步上传对象存储」的 I/O 路径','CXL 内存扩展/池化与 Grace Hopper 统一页表的容量/带宽/延迟特征','KV/权重到 DRAM/SSD 的分层 offload：预取、命中率与一致性','与 O_DIRECT、pin memory、异步拷贝的配合，以及多租户隔离'],
  'sources':['gpudirect-storage-docs','zero-infinity','streaming-docs','loomkv-2026','cxl-consortium','grace-hopper-2024']},
],
'sys.train.frameworks': [
 {'id':'sys.train.frameworks.torchtitan','title':'TorchTitan、FSDP2 与 4D 并行组合',
  'summary':'以 PyTorch 原生栈讲 FSDP2/DTensor、TP、PP、CP 的组合与 TorchTitan 端到端预训练配置，并对比 Megatron 手工 4D 与 JAX/GSPMD 自动分片。',
  'keypoints':['FSDP2 以 per-parameter fully_shard/DTensor 替代 FSDP1 的 flat 参数','TorchTitan 的 4D 并行组合与配置方式','DTensor placement 与通信组映射、与 TP/PP/CP 的组合','手工 4D vs 编译式自动分片（GSPMD/Alpa）的调试与可移植性取舍','与 Megatron-Core、DeepSpeed 的接口与生态差异'],
  'sources':['torchtitan-2024','torchtitan-repo','fsdp2-tutorial','gspmd','alpa-2022','megatron-lm-repo']},
],
'sys.train.communication': [
 {'id':'sys.train.communication.transport','title':'NCCL 传输层、NVLS/SHARP 与 NVSHMEM',
  'summary':'讲 NCCL 的算法/协议/拓扑选择，NVSwitch/NVLS 多播、SHARP 网内归约与 NVSHMEM 单边通信，补齐「拓扑感知」的实现层，并说明围栏/持久内核通信如何与计算重叠。',
  'keypoints':['NCCL ring/tree/NVLS 算法与 NCCL_ALGO/PROTO/TOPO 等调优参数','NVLS multicast 与 SHARP 需要硬件/插件支持，并非自动启用的默认路径','NVSHMEM 的 GPU 发起单边通信与低延迟 all-to-all','rail-optimized/multi-rail 网络、拥塞与拓扑感知 rank 映射','持久内核/设备侧通信与计算重叠对 SM 与带宽的争用'],
  'sources':['nccl-docs','nvshmem-docs','megascale','llama3-2024','kosmos-2026','fsdp-comm-2026']},
],
'sys.train.cluster': [
 {'id':'sys.train.cluster.resilience','title':'超大规模可靠性、checkpointless 与快速恢复',
  'summary':'讲万卡故障分类、健康检查与故障注入、checkpointless/冗余状态与快速重启，以及 MTBF/MTTR/goodput 建模；把可靠性从「出故障再修」提升为可度量的系统目标。',
  'keypoints':['GPU/NVLink/IB/SDC 故障分类与检测（XID、ECC、RDMA 超时）','checkpointless/冗余状态/热备的一致性与适用边界','异步/增量检查点与恢复 RTO：从 DCP 到本地 NVMe 暂存','故障注入、自动隔离、根因定位与拓扑感知重启','MTBF/MTTR/goodput 的定量模型与检查点间隔优化'],
  'sources':['llama3-2024','megascale','byte-robust-2025','prism-2026','straggler-collective-2026','pytorch-dcp-docs','pytorch-elastic-docs']},
],
'sys.train.rl-infra': [
 {'id':'sys.train.rl-infra.agentic','title':'Agentic RL 训练系统',
  'summary':'讲多轮工具调用、代码执行与环境交互的 rollout：沙箱并发、部分轨迹与截断、可验证奖励、环境与训练解耦，以及模板/tokenizer/logprob/精度造成的训练-推理不一致。',
  'keypoints':['环境/沙箱/并发执行与可验证奖励的工程组织','partial rollout、轨迹拼接、截断与 loss mask','环境与推理/训练解耦的资源池、调度与失败重试','模板/tokenizer/logprob/MoE routing/精度导致的训练-推理不一致','Agent Lightning、SkyRL-Agent、IsoExec 等系统与轨迹级吞吐评估'],
  'sources':['agent-lightning-2025','skyrl-agent-2025','isoexec-2026','areal-2025','verl-2024','deepseek-r1-2025']},
],
'sys.train.efficiency': [
 {'id':'sys.train.efficiency.goodput','title':'Goodput、时间到训练与故障/排队修正',
  'summary':'把 MFU 之外的故障恢复、排队、检查点停顿与数据等待纳入有效吞吐，给出 goodput 与时间到训练的统计口径，并说明为什么 MFU 高不等于训练任务更快完成。',
  'keypoints':['goodput = 有效 token / 墙钟时间，含故障、排队与恢复损失','MTBF、检查点间隔、恢复时间与重算损失的定量关系','time-to-train 的分位数（P50/P95）而非只看平均步时间','成本包含失败重跑、存储与网络，不能只按 GPU 小时单价估算','MFU 与 goodput 的差异及联合报告规范'],
  'sources':['megascale','llama3-2024','byte-robust-2025','mlperf-training','pytorch-dcp-docs']},
],
'sys.inf.engine': [
 {'id':'sys.inf.engine.kernels','title':'注意力内核、图捕获与编译',
  'summary':'推理性能取决于内核与图执行：FlashAttention-2/3、FlashInfer、FlashMLA、PagedAttention kernel 分别优化长序列、推理服务、MLA 与分页访问；CUDA Graph/torch.compile 降低启动与调度开销，引擎需在可插拔内核与编译优化间平衡。',
  'keypoints':['IO 感知分块与 decode 专用内核如何减少 HBM 读写与启动开销','FlashInfer 的可定制 prefill/decode 内核与 MLA/稀疏注意力专用内核（FlashMLA、DeepGEMM）','CUDA Graph/piecewise graph 捕获静态 decode 图，降低 Python 与启动开销','torch.compile 与引擎集成对动态形状与重编译的约束','内核需支持分页 KV、变长序列与连续批处理，且依赖 GPU 架构与精度'],
  'sources':['flash-2022','flashattention-3','flashinfer','flashmla-repo','deepgemm-repo','vllm-v1-blog','vllm-cuda-graph-doc','vllm-deepseek32-blog']},
],
'sys.inf.quant': [
 {'id':'sys.inf.quant.lowbit','title':'FP4、NVFP4 与 W4A8 系统协同',
  'summary':'4bit 权重/激活从研究走向 Blackwell 等硬件：NVFP4/MXFP4 提供硬件格式，QServe 等以 W4A8KV4 做算法-内核协同，TensorBridge 在无 FP4 Tensor Core 的代际上桥接微缩放；需同时评估精度、内核支持与硬件代际。',
  'keypoints':['W4A8KV4 需要融合反量化内核，权重/激活/KV 的比特分配共同决定精度','NVFP4/MXFP4 为 Blackwell 原生低精度格式，Hopper 无 FP4 Tensor Core','微缩放组大小与缩放因子决定精度/开销；TensorBridge 把 FP4 权重桥接到 FP8 Tensor Core','低比特 KV 需处理异常值与精度退化，与 KV 量化/驱逐联合评估','跨硬件代际需准备回退路径，并按模型/任务测量精度损失'],
  'sources':['qserve-2024','tensorbridge-2026','fp4-kv-hopper-2026','sglang-nvfp4-kv-blog','sglang-quantized-kv-doc','kivi','kvquant-2024']},
],
'sys.inf.spec': [
 {'id':'sys.inf.spec.mtp','title':'多 token 预测与自适应投机',
  'summary':'多 token 预测（MTP）在训练时加入多步预测头或模块，推理时可作为内置草稿器；EAGLE-3 用 training-time test 融合多层特征，引擎按接受率动态调整草稿步数。MTP/自适应投机把投机从外挂加速变成模型与运行时协同设计。',
  'keypoints':['MTP 在训练中学习多步预测，推理时复用目标模型权重/特征作为草稿','EAGLE-3 融合多层特征并做 training-time test，提高接受长度','自适应步数按负载/接受率调整草稿深度与候选数','MTP 训练成本与推理收益需按模型与部署配置评估','与 PD、批量、量化叠加时接受率变化，需监控与回退'],
  'sources':['deepseek-v3-2024','mtp-2024','eagle3-2025','sglang-mtp-blog','sglang-adaptive-spec-doc','eagle2']},
],
'sys.inf.distributed': [
 {'id':'sys.inf.distributed.context','title':'长上下文并行与分块流水',
  'summary':'当序列长度超过单卡 KV 与算力预算，需要把序列维切分到多卡（context parallel），或把 prefill 切块并与 decode/其他阶段重叠；Ring/USP、LoongServe 弹性序列并行、prefill CP 与 chunked pipeline 是主要路线，代价是通信与调度复杂度。',
  'keypoints':['序列并行按 token/head 分片 KV，attention 需跨卡交换（all-gather/ring）','prefill CP 降低 TTFT，但通信量与上下文长度成正比','chunked pipeline PP 把长上下文分块跨阶段流水，平滑显存峰值','长上下文 PD 分离需传输更大 KV，需与稀疏注意力、KV offload 联合设计','CP 度受 NVLink/IB 拓扑与批大小约束，需要容量规划'],
  'sources':['ring-attention','usp-2024','loongserve-2024','context-parallel-2024','sglang-chunked-pipeline-blog','sglang-pd-doc']},
],
'sys.inf.serving': [
 {'id':'sys.inf.serving.lora','title':'多 LoRA 与多适配器服务',
  'summary':'多租户微调模型共享同一基座权重，只需加载小型 LoRA 适配器；Punica、S-LoRA 等通过批内多适配器 GEMM、统一分页与按需加载，把数千适配器放进同一服务，代价是适配器调度、显存与隔离复杂度。',
  'keypoints':['基座权重共享，适配器按请求动态选择，批内多适配器需要专用内核','适配器可按热度换入/换出并统一分页，显存与命中率权衡','多租户需按适配器配额、隔离与版本控制','与 prefix cache、量化基座组合时需验证兼容性','按适配器统计吞吐与延迟，避免热点适配器拖累全局'],
  'sources':['punica-2023','slora-2023','vllm-lora-doc','sglang-lora-doc']},
],
'sys.inf.reliability': [
 {'id':'sys.inf.reliability.determinism','title':'确定性推理与训练-推理一致性',
  'summary':'动态批大小与内核归约顺序导致即使 temperature=0 也可能输出不同；确定性推理要求 batch-invariant 内核、固定归约与一致的数据路径，是 RL rollout、回归测试与多厂商部署可信性的基础。',
  'keypoints':['批大小变化会改变 GEMM/attention 归约顺序，导致数值漂移','batch-invariant kernel 与固定算子顺序可实现逐位一致','确定性推理对 on-policy RL、调试与审计重要','跨 GPU 代际/厂商的确定性更困难，需要全栈固定（SamePath）','性能与确定性需权衡，按场景选择严格/近似模式并监控'],
  'sources':['samepath-2026','sglang-deterministic-doc','sglang-deterministic-blog','vllm-bitwise-blog']},
],
}

for tid, units in NEW_UNITS.items():
    t = topic_by_id[tid]
    have = {u['id'] for u in t['units']}
    for u in units:
        if u['id'] not in have:
            t['units'].append(u); have.add(u['id'])
    if len(t['units']) > 5:
        raise SystemExit(f'{tid} exceeds 5 units: {len(t["units"])}')

# ------------------------------------------------------------- corrections
def unit(tid, uid):
    for t in [topic_by_id[tid]]:
        for u in t['units']:
            if u['id'] == uid: return u
    raise KeyError(uid)

def rep(uid, needle, new):
    u = unit(uid.rsplit('.', 1)[0], uid)
    for i, k in enumerate(u['keypoints']):
        if needle in k:
            if k != new: u['keypoints'][i] = new
            return
    if new in u['keypoints']:
        return
    raise SystemExit(f'rep: needle not found in {uid}: {needle}')

def addkp(uid, text):
    u = unit(uid.rsplit('.', 1)[0], uid)
    if text in u['keypoints']: return
    if len(u['keypoints']) >= 6:
        raise SystemExit(f'too many keypoints in {uid}')
    u['keypoints'].append(text)

def sets(uid, text):
    unit(uid.rsplit('.', 1)[0], uid)['summary'] = text

rep('sys.hw.gpu.memory', '峰值带宽按代际约 2–8 TB/s', 'HBM 容量大但延迟数百周期；带宽按代际分别为 A100 约 1.5–2.0 TB/s、H100 SXM 3.35 TB/s、H200 4.8 TB/s、B200 约 8 TB/s/GPU（厂商规格口径，配置不同会变化）')
rep('sys.hw.gpu.tensorcore', '支持 FP16/BF16/TF32/FP8 输入与 FP32 累加', '支持 FP16/BF16/TF32/FP8 及 FP6/FP4（含 MXFP8/MXFP6/MXFP4/NVFP4 块缩放）输入与 FP32 累加；Hopper WGMMA 与 Blackwell 5 代 Tensor Core 的 tcgen05/TMEM 带来异步与 2-CTA 编程模型')
addkp('sys.hw.gpu.sm', 'NVIDIA warp 为 32 线程，AMD wavefront 为 64；Hopper 起 thread block cluster 可把多个 block 协同调度到同一 GPC')
rep('sys.hw.accelerators.nvlink', 'NVLink 代际带宽从 A100', 'NVLink 代际带宽：A100（NVLink 3）约 600 GB/s、H100（NVLink 4）约 900 GB/s、Blackwell（NVLink 5）约 1,800 GB/s、Vera Rubin（NVLink 6，preliminary）约 3,000 GB/s（双向/GPU，官方页口径）')
addkp('sys.hw.accelerators.nvlink', 'NVSwitch 将 8 卡全互联扩展为 NVL72 单域（聚合 130 TB/s，6 代 216 TB/s preliminary），把 scale-up 域从机内 8 卡扩展到 72 卡')
addkp('sys.hw.accelerators.tpu', 'TPUv5e/v5p、Trillium（v6e）与 Ironwood（v7）延续 ICI 环面 + OCS 路线；AWS Trainium/Inferentia、Groq LPU、Cerebras wafer-scale 与 SambaNova SN40L 代表不同数据流与容量取舍')
addkp('sys.hw.accelerators.rdma', 'UEC 1.0/1.1 以开放以太网承载 AI 网络，CXL 提供内存扩展/池化；GPUDirect RDMA 针对 NIC↔GPU HBM，GPUDirect Storage 针对存储↔GPU HBM，二者不要混淆')
rep('sys.hw.accelerators.topology', 'Llama 3 的 24K H100 RoCE 集群', 'Llama 3 的 24K H100 RoCE 集群采用三层 Clos 网络（每 pod 3,072 GPU，405B 预训练最多使用其中 16K 卡），并配合拓扑感知的 rank 划分')
rep('sys.hw.kernels.cuda', '共享内存分块配合双缓冲', '共享内存分块配合双缓冲：Ampere 用 cp.async，Hopper 起 TMA 为独立异步引擎；还需 thread block cluster、warp specialization 与 persistent kernel 协同')
addkp('sys.hw.kernels.cuda', '合并访存使 warp 请求落在连续 128B 扇区；结合 shared memory 分块与异步拷贝可隐藏 HBM 延迟')
rep('sys.hw.kernels.flash', 'FA-3 面向 Hopper', 'FA-3 面向 Hopper 使用 TMA、异步 WGMMA 与 FP8 进一步逼近算力峰值；FA-4（2026）面向 Blackwell 做算法与内核流水协同设计')
rep('sys.hw.kernels.fusion', 'FlashInfer/FlashDecoding 针对 decode', '本单元聚焦 elementwise、RMSNorm、SwiGLU、RoPE 与 GEMM epilogue 的融合；decode 注意力内核与 FlashInfer 见 sys.hw.kernels.decode 与推理系统')
rep('sys.hw.compilers.torch', '首次编译有开销', '动态形状通过 symbolic shapes 与 guard 机制处理；首次编译有开销，可用 mode="reduce-overhead" 捕获 CUDA Graph，但受固定地址与动态形状约束')
rep('sys.hw.compilers.tvm', 'Relay 图级优化', '早期 Relay/TE 与当前 TVM Unity/Relax+TIR 并存（版本需注明）；自动调度从 AutoTVM/Ansor 演进到 MetaSchedule')
addkp('sys.hw.compilers.xla', 'XLA/OpenXLA 生态含 Pallas 内核 DSL、PJRT 运行时与持久化编译缓存；静态形状特化收益与重编译代价需一并评估')
rep('sys.hw.measure.roofline', 'MFU = 模型所需 FLOPs', 'MFU = 模型所需 FLOPs /（峰值算力 × 墙钟时间），常用 6ND 估算训练 FLOPs；长上下文需加注意力二次项，MoE 按激活参数量，且必须注明精度与 dense/sparse 口径')
rep('sys.hw.measure.energy', '用 RAPL/DCGM/NVML 采样功率并积分', '用 NVML/DCGM 采 GPU 功率、RAPL 采 CPU、PDU/智能电表采整机；需区分采样窗口、空闲功耗与板卡/整机/站点边界')
addkp('sys.hw.measure.energy', '整机与机架功率（如 DGX B200 约 14.3 kW）、PUE 与液冷影响容量与碳排；功耗封顶会改变吞吐—延迟曲线')
rep('sys.hw.storage.hierarchy', 'NVMe 顺序读可达数 GB/s', '单盘 NVMe 顺序读数 GB/s、多盘可聚合到数十 GB/s，随机小块 IOPS 受限；CXL 内存池与 GPUDirect Storage 扩展了容量与直通路径')
rep('sys.hw.storage.caching', 'token packing 将多条短样本拼至上下文长度', '本单元聚焦 OS page cache、检查点暂存与预取/淘汰调度；token packing 属于数据管线（sys.train.data），KV 缓存管理属于推理系统（sys.inf.kv / sys.inf.kvcache）')
# train
rep('sys.train.parallel.tp', '每层两次 AllReduce', '每个 Transformer 层前向约 2 次 AllReduce（attention 输出投影、MLP 输出投影），反向对应再 2 次；配合 SP 改用 reduce-scatter/all-gather；TP 度需整除注意力头数（GQA 下受 KV 头数约束）')
rep('sys.train.parallel.pp', '气泡比例约 (p-1)/(m+p-1)', 'GPipe 同步调度的气泡比例约 (p-1)/(m+p-1)；1F1B 与 interleaved 1F1B 的气泡与显存不同，Zero Bubble/DualPipe 进一步拆分前后向以压缩气泡')
rep('sys.train.parallel.pp', 'PipeDream 允许权重陈旧', 'PipeDream 允许权重陈旧（weight staleness），需要版本控制或权重快照等校正手段（2BW 只是其中一种）；异步流水线需评估收敛与一致性')
rep('sys.train.parallel.dp', '分片带来 AllGather 与 ReduceScatter', 'ZeRO-3/FSDP 每步通信约 3× 模型字节（前向 all-gather、反向 all-gather、梯度 reduce-scatter；预取/重算会改变），ZeRO-2 约 2×；需区分 FSDP1/FSDP2 与 HSDP')
rep('sys.train.parallel.sp-cp', '上下文并行适用于超长上下文', 'SP 在归一化/Dropout 处沿序列切分以配合 TP；CP 把序列分块到多卡并在注意力中交换 KV（Ring/all-gather/Ulysses），需处理因果掩码负载均衡与 CP 度约束；详见 sys.train.longctx')
rep('sys.train.parallel.ep', 'GShard/DeepSpeed-MoE 用专家并行', 'GShard/Switch/DeepSpeed-MoE 确立专家并行与容量因子；2024–2026 的细粒度/共享专家、无辅助损失均衡、EPLB 与 DeepEP 见 sys.train.moe')
rep('sys.train.parallel.ep', '负载不均会导致部分专家过载与 token 丢弃', '负载不均导致专家过载、token 丢弃或长尾等待；可用辅助损失、无辅助损失偏置、冗余专家与 EPLB 重排缓解，详见 sys.train.moe')
rep('sys.train.memory.mixed', 'Adam 一阶/二阶矩加 FP32 主权重约每参数 12–16 字节', 'BF16 权重 2 + 梯度 2 + FP32 主权重 4 + Adam 一阶/二阶矩 8 = 每参数约 16 字节（不计激活与通信缓冲）；混合精度是显存预算的基线')
rep('sys.train.memory.mixed', 'FP8 训练需 per-tensor/per-block scaling', 'FP8/FP4 训练的格式、缩放与稳定性细节见 sys.hw.precision；本单元只保留字节预算与主权重必要性')
rep('sys.train.memory.offload', '适合低算力集群或单卡大模型微调', '收益取决于计算/搬运重叠、PCIe 带宽与 CPU 算力，不是普适结论；应用 profiler 验证，并考虑通信与并行组合')
addkp('sys.train.memory.fragment', 'caching allocator 区分 allocated 与 reserved；expandable_segments:True 可降低碎片，OOM 不一定是真显存不足')
rep('sys.train.communication.collectives', 'AllGather + ReduceScatter 是 FSDP/ZeRO 的核心', '对 N 卡 ring，AllReduce 每卡约 2(N-1)/N × 数据量；ZeRO-3/FSDP 每步约 3× 模型字节，ZeRO-2 约 2×；All-to-All 通信量随路由与容量因子变化')
rep('sys.train.communication.topology', 'NCCL 自动探测 NVLink 与 IB 拓扑', 'NCCL 基于探测拓扑选择 ring/tree/NVLS 等算法与 P2P/IB 传输；NVLS multicast 与 SHARP 需硬件/插件支持，是否启用取决于配置与版本')
rep('sys.train.communication.compression', 'BF16 梯度通信可将流量减半', '相对 FP32 基线，BF16 通信减半，但在 BF16 训练中属默认口径；量化、稀疏与误差反馈才是在 BF16 基础上进一步压缩')
rep('sys.train.communication.compression', 'ZeRO++ 节点内保持分片', 'ZeRO++ 用 qwZ（权重量化 AllGather）、hpZ（层级分区）与 qgZ（梯度量化 ReduceScatter）降低跨节点流量；还有 4-bit TP 通信与激活压缩等新路线')
addkp('sys.train.frameworks.fsdp', 'FSDP2 基于 per-parameter fully_shard/DTensor；DCP 按分片并行读写，避免 rank0 单点瓶颈')
addkp('sys.train.cluster.fault', '故障分类包括 GPU 计算/显存、NVLink、IB/RDMA、SDC 与主机问题；需健康检查、故障注入与自动根因定位')
rep('sys.train.efficiency.mfu', 'Megatron/MegaScale 报告中 MFU', 'Megatron/MegaScale 等公开报告给出的 MFU 处于数十个百分点量级，具体数值随模型、精度、并行配置与是否含重计算而变（引用须回到原文口径）')
# inf
rep('sys.inf.kv.decode', 'prefill 计算 O(n²) 注意力', 'prefill 并行处理整段提示，注意力 FLOPs 随 n²·d 增长，长提示/大 batch 时通常 compute-bound；短提示或小 batch 可能受启动/内存限制')
rep('sys.inf.kv.decode', '首 token 延迟 TTFT', 'TTFT 由排队、prefill、网络与调度共同决定；TPOT 由 decode 的 KV 读取、批大小与内核开销决定')
rep('sys.inf.kv.capacity', '7B 模型 32 层 32 头 FP16', '例：32 层、32 头、head_dim=128、MHA、FP16 时每 token KV 约 2×32×32×128×2 B = 524,288 B ≈ 0.5 MiB；头数/头维/精度改变则按同一公式变化')
rep('sys.inf.kv.capacity', 'DeepSeek MLA 将 KV 压缩为低维潜向量', 'DeepSeek MLA 把 KV 压缩为低维潜向量，推理时需将 W_UK/W_UV 吸收进 Q/O 投影以只缓存单份潜向量；否则仍会多份 KV 或增加计算')
rep('sys.inf.kv.paging', '碎片率从预留式的 60%–80%', 'vLLM（SOSP 2023）在其评测设置下报告预留式 KV 管理浪费约 60%–80% 显存，分页后降到个位数；该数字依赖模型与负载，不是普适常数')
rep('sys.inf.kv.prefix', '前缀缓存以 token 序列为键', '前缀缓存以 token IDs + 模型/tokenizer/版本为键，生产上还需租户/权限域；驱逐通常默认 LRU，可配置 LFU/优先级等策略')
addkp('sys.inf.kv.prefix', '前缀共享键与驱逐需按租户/权限域隔离，避免跨用户泄露；跨实例缓存需处理一致性与失效')
rep('sys.inf.batching.continuous', 'Orca 的选择性批处理', 'Orca 的选择性批处理让不同请求可处于 prefill/decode 不同阶段；vLLM V1 重构了调度与执行循环并引入 zero-overhead prefix caching 与 piecewise CUDA Graph')
rep('sys.inf.batching.memory', '以 profiling run 估算 KV 可用显存', '引擎按 profiling run 估算 KV 可用显存并推导 max_num_seqs/块数；块分配、引用计数与 copy-on-write 的细节归 sys.inf.kv.paging，本单元聚焦显存预算、CUDA Graph 静态缓冲、多模型/LoRA 共享与 sleep mode')
rep('sys.inf.engine.runtime', 'TensorRT-LLM 使用 TensorRT 编译', 'TensorRT-LLM 早期以 TensorRT 编译引擎为主，现已提供 PyTorch 后端与 in-flight batching，并支持 CUDA Graph/量化内核；vLLM/SGLang 也使用 torch.compile/CUDA Graph 与可插拔注意力后端（FlashAttention/FlashInfer/FlashMLA）')
rep('sys.inf.quant.ptq', '3/4-bit 权重量化可降显存约 4–8 倍', '权重量化相对 FP16 的显存压缩：4-bit 约 4×（加缩放/零点开销略低）、3-bit 约 5.3×、2-bit 约 8×；压缩收益与分组/元数据有关')
rep('sys.inf.quant.smooth', 'W8A8 能使用 Tensor Core 的 INT8 吞吐', 'W8A8 可调用 INT8 Tensor Core，但支持随 GPU 代际/SKU 与内核库而变化；Hopper/Blackwell 时代 FP8 成为更主流的低精度路径')
addkp('sys.inf.quant.fp8kv', 'Blackwell 的 NVFP4/MXFP4 与 QServe 的 W4A8KV4 把低比特扩展到权重+激活+KV，需要融合反量化内核与硬件代际判断（见 sys.inf.quant.lowbit）')
rep('sys.inf.spec.draft', '拒绝采样与修正分布保证输出与目标模型分布完全一致', '在精确拒绝采样与相同数值精度下，投机解码的输出分布等价于目标模型；实际内核/浮点差异、近似草稿与批量实现会引入偏差，需评测')
addkp('sys.inf.spec.eagle', 'EAGLE-3（2025）融合多层特征并引入 training-time test，提高接受长度；EAGLE 系列已成为 vLLM/SGLang 等引擎的生产级投机路线')
rep('sys.inf.spec.lookahead', '自投机复用模型层或量化分支做草稿', 'Lookahead 用 n-gram 池并行猜测并验证，REST 用检索、SuffixDecoding 用后缀缓存，均不依赖草稿模型；自投机/多 token 预测系统一归入 spec.mtp')
rep('sys.inf.distributed.inference-tp', 'MegaScale-Infer 把 attention 与 MoE expert 分离部署', 'TP 在 decode 阶段每层同步，通信延迟直接进入 TPOT，需机内 NVLink；MoE 的专家并行、EPLB 与 attention–expert 解耦见 sys.inf.moe')
rep('sys.inf.distributed.kv-transfer', 'KV cache 体积可达数 GB', 'KV cache 体积随层数、KV 头数、头维与上下文长度线性增长，长上下文/多并发可达数 GB 至数十 GB；需高带宽 RDMA/NVSHMEM 传输与流水重叠')
rep('sys.inf.distributed.routing', '路由可基于前缀缓存亲和性', '路由可基于前缀缓存亲和、队列长度、GPU 利用率与 SLO；vLLM Router/SGLang router 支持 PD 感知与缓存感知负载均衡，Llumnix 支持迁移/抢占')
rep('sys.inf.serving.metrics', 'TTFT 包含排队、prefill 与网络时间', 'TTFT 含排队、prefill 与网络；TPOT/TBT/ITL 需明确定义与统计窗口，报告需给输入/输出长度分布与 P95/P99 分位数')
rep('sys.inf.serving.queue', '利用率过高（约 70%–80% 以上）', '利用率接近 1 且无弹性扩缩时等待时间非线性增长；具体阈值依赖服务时间变异系数、批处理与扩容策略，不能当作普适量化常数')
rep('sys.inf.serving.multiplex', '统计复用按时间片或批次共享 GPU', '统计复用按时间片或批次共享 GPU（AlpaServe、MuxServe），路由层负责请求放置（sys.inf.distributed.routing）；vLLM sleep mode 可零重载切换模型')
addkp('sys.inf.serving.capacity', '容量需按输出长度分布与分位数估算，PD 分离应分别规划 prefill/decode 池；BurstGPT 等真实 trace 可校准到达与长度分布')
rep('sys.inf.edge.constraints', 'INT4 权重可将 7B 模型压到约 4 GB 内存', '仅权重：7B × 4 bit ≈ 3.5 GB，加缩放/元数据与运行时约 4 GB；还需 KV、激活与框架开销，端侧上下文与并发会显著增加总内存')
rep('sys.inf.edge.offload', 'offload 适合高吞吐离线任务', 'FlexGen 的取舍适合高吞吐离线任务；现代专家/层 offload 与统一内存（PowerInfer、LLM in a flash、MoE-Infinity）可在消费级设备做交互式推理，取决于命中率与预取')
addkp('sys.inf.edge.runtime', '除 llama.cpp 外，MLC-LLM（TVM 多后端）、WebLLM（WebGPU）、ExecuTorch 与 ONNX Runtime GenAI 覆盖移动/浏览器/边缘 NPU；需关注算子覆盖与回退')
addkp('sys.inf.reliability.fault', '除崩溃/掉卡外，KV 容量与前缀缓存可触发亚稳态：短请求也会排队恶化；需要准入、驱逐、告警与快速引擎恢复')
addkp('sys.inf.reliability.coldstart', '权重加载可用 R-Fork/快速恢复缓存与 sleep mode 零重载切换；预热需触发内核编译与 CUDA Graph 捕获')
rep('sys.inf.reliability.tenant', '前缀缓存键需包含租户或权限作用域', '前缀缓存键必须包含模型/tokenizer/租户/权限域，避免共享 KV 跨租户泄露；KV 管理侧信道与差分隐私前缀共享是新的隔离边界')
addkp('sys.inf.reliability.update', '模型更新需使旧版本 KV cache 全量失效/换命名空间，并绑定 tokenizer 与引擎版本；sleep mode/权重缓存可加速切换')
print('corrections applied')

# ---------------------------------------------------------- source bindings
ADD_UNIT_SRC = {
'sys.hw.gpu.tensorcore':['flashattention-3','blackwell-blog','cuda-guide'],
'sys.hw.accelerators.tpu':['ironwood-blog','ai-hw-survey-2026','trainium-page'],
'sys.hw.accelerators.nvlink':['nvlink-page','blackwell-blog'],
'sys.hw.accelerators.rdma':['rdma-docs','uec-spec','cxl-consortium'],
'sys.hw.kernels.flash':['flashattention-3','fa4-2026'],
'sys.hw.kernels.cuda':['cuda-guide','hopper-tuning-guide'],
'sys.hw.compilers.ir':['pytorch-compiler-docs','triton-docs'],
'sys.hw.compilers.xla':['jax-docs'],
'sys.hw.compilers.torch':['pytorch-compiler-docs'],
'sys.hw.compilers.tvm':['autocomp-2025','tcl-2026'],
'sys.hw.measure.roofline':['ai-memory-wall','kv-cache-memory-wall-2026'],
'sys.hw.measure.energy':['energy-agent-blackwell-2026','mlperf-inference'],
'sys.hw.storage.hierarchy':['gpudirect-storage-docs','cxl-consortium'],
'sys.train.parallel.dp':['megascale','fsdp2-tutorial'],
'sys.train.parallel.tp':['megatron-lm-repo','llama3-2024'],
'sys.train.parallel.pp':['llama3-2024','zero-bubble-pp'],
'sys.train.parallel.sp-cp':['context-parallel-2024','llama3-2024'],
'sys.train.parallel.ep':['deepseek-v3-2024','deepep-repo','eplb-repo'],
'sys.train.memory.activation':['llama3-2024','deepseek-v3-2024'],
'sys.train.memory.offload':['deepspeed-docs'],
'sys.train.communication.compression':['echo-4bit-tp-2026','ep-activation-compression-2026'],
'sys.train.communication.collectives':['nccl-docs','zero-pp'],
'sys.train.communication.topology':['nccl-docs','llama3-2024'],
'sys.train.frameworks.fsdp':['fsdp2-tutorial','torchtitan-2024'],
'sys.train.cluster.fault':['byte-robust-2025','prism-2026'],
'sys.train.rl-infra.rollout':['deepseek-r1-2025','verl-2024'],
'sys.train.rl-infra.async':['areal-2025','pipelinelr-2025'],
'sys.train.rl-infra.orchestration':['agent-lightning-2025','areal-2025'],
'sys.train.data.pipeline':['dclm-2024','fineweb-2024'],
'sys.train.data.mixture':['dolma-2024','llama3-2024'],
'sys.train.data.packing':['nsp-2026','dolma-2024'],
'sys.train.data.loading':['streaming-docs'],
'sys.train.efficiency.mfu':['megascale','llama3-2024'],
'sys.train.efficiency.optimizations':['megascale','deepseek-v3-2024'],
'sys.train.efficiency.roofline':['llama3-2024','megascale'],
'sys.inf.kv.decode':['kv-cache-memory-wall-2026','vllm-docs'],
'sys.inf.kv.capacity':['kivi','deepseek-v2'],
'sys.inf.kv.paging':['vllm-docs','vattention-2024'],
'sys.inf.kv.prefix':['sglang-docs','vllm-prefix-cache-doc'],
'sys.inf.batching.continuous':['vllm-v1-blog','vllm-docs'],
'sys.inf.batching.chunked':['vllm-docs','sarathi-serve'],
'sys.inf.batching.scheduling':['vllm-docs','burstgpt-2024'],
'sys.inf.batching.memory':['vllm-docs','vllm-sleep-doc'],
'sys.inf.engine.arch':['vllm-anatomy-blog'],
'sys.inf.engine.runtime':['vllm-v1-blog','flashinfer','vllm-cuda-graph-doc'],
'sys.inf.engine.sglang':['sglang-docs','sglang-v04-blog'],
'sys.inf.engine.ecosystem':['vllm-lora-doc','dynamo-docs'],
'sys.inf.quant.ptq':['vllm-docs','qserve-2024'],
'sys.inf.quant.awq':['vllm-docs','qserve-2024'],
'sys.inf.quant.smooth':['vllm-docs'],
'sys.inf.quant.fp8kv':['kivi','sglang-quantized-kv-doc','sglang-nvfp4-kv-blog'],
'sys.inf.spec.draft':['eagle3-2025','deepseek-v3-2024'],
'sys.inf.spec.medusa':['eagle2'],
'sys.inf.spec.eagle':['eagle3-2025'],
'sys.inf.spec.lookahead':['suffixdecoding-2024','rest-2023'],
'sys.inf.distributed.inference-tp':['megascale-infer','deepseek-v3-2024'],
'sys.inf.distributed.pd':['splitwise-2023','sglang-pd-doc','vllm-disagg-doc','sglang-pdmux-blog'],
'sys.inf.distributed.kv-transfer':['lmcache-repo','sglang-hicache-distributed-blog','vllm-large-scale-serving-blog'],
'sys.inf.distributed.routing':['vllm-router-blog','sglang-router-doc','llumnix-2024','muxserve-2024'],
'sys.inf.serving.metrics':['vllm-metrics-doc','burstgpt-2024','mlperf-inference'],
'sys.inf.serving.queue':['burstgpt-2024','distserve'],
'sys.inf.serving.multiplex':['muxserve-2024','vllm-sleep-blog'],
'sys.inf.serving.capacity':['burstgpt-2024','provisioning-disagg-2026','inference-optimal-2024'],
'sys.inf.edge.constraints':['llama-cpp-repo','qwen3-2025'],
'sys.inf.edge.offload':['llm-in-a-flash-2023','powerinfer-2023','llama-cpp-repo'],
'sys.inf.edge.runtime':['mlc-llm-repo','webllm-2024','executorch-docs','onnxruntime-genai-docs'],
'sys.inf.edge.cloud':['llama-cpp-repo','serverlessllm'],
'sys.inf.reliability.fault':['kv-metastability-2026','prefix-metastability-2026'],
'sys.inf.reliability.coldstart':['sglang-fast-recovery-blog','vllm-sleep-blog'],
'sys.inf.reliability.tenant':['prompt-leakage-2026','dp-prefix-2026','sglang-security-blog'],
'sys.inf.reliability.update':['vllm-sleep-blog','sglang-fast-recovery-blog','prefix-metastability-2026'],
}
ADD_TOPIC_SRC = {
'sys.hw.gpu':['blackwell-blog','hopper-bench-2024'],
'sys.hw.accelerators':['nvlink-page','ai-hw-survey-2026','trainium-page','uec-spec'],
'sys.hw.kernels':['flashinfer','fa4-2026'],
'sys.hw.compilers':['triton-docs','jax-docs'],
'sys.hw.measure':['power-hungry','mlperf-inference','gpu-resilience-2025'],
'sys.hw.storage':['gpudirect-storage-docs','cxl-consortium'],
'sys.train.parallel':['context-parallel-2024','deepseek-v3-2024','zero-bubble-pp'],
'sys.train.memory':['deepseek-v3-2024','selective-activation-recompute'],
'sys.train.communication':['nccl-docs','deepep-repo'],
'sys.train.frameworks':['torchtitan-2024','fsdp2-tutorial'],
'sys.train.cluster':['byte-robust-2025','prism-2026'],
'sys.train.rl-infra':['areal-2025','agent-lightning-2025'],
'sys.train.efficiency':['llama3-2024','megascale','mlperf-training'],
'sys.train.data':['dolma-2024','streaming-docs'],
'sys.inf.kv':['kv-cache-memory-wall-2026','vllm-docs','sglang-docs'],
'sys.inf.batching':['sarathi-serve','vllm-v1-blog','vllm-docs'],
'sys.inf.engine':['vllm-v1-blog','sglang-v04-blog','flashinfer','trtllm-quant-doc'],
'sys.inf.quant':['kivi','qserve-2024','sglang-quantized-kv-doc'],
'sys.inf.spec':['eagle3-2025','mtp-2024','suffixdecoding-2024'],
'sys.inf.distributed':['megascale-infer','llumnix-2024','splitwise-2023','vllm-router-blog'],
'sys.inf.serving':['burstgpt-2024','mlperf-inference','vllm-metrics-doc','alpaserve'],
'sys.inf.edge':['llama-cpp-repo','webllm-2024','mlc-llm-repo','powerinfer-2023'],
'sys.inf.reliability':['samepath-2026','sglang-deterministic-doc','prompt-leakage-2026'],
}
def add_sources(obj, ids):
    have = obj.setdefault('sources', [])
    for sid in ids:
        if sid not in src_ids:
            raise SystemExit(f'unknown source {sid}')
        if sid not in have: have.append(sid)

for uid, ids in ADD_UNIT_SRC.items():
    tid = uid.rsplit('.', 1)[0]
    u = unit(tid, uid)
    add_sources(u, ids)
for tid, ids in ADD_TOPIC_SRC.items():
    add_sources(topic_by_id[tid], ids)

# ensure every unit has >=1 2024+ source
byid = {s['id']: s for s in sources}
missing2024 = []
for t in topic_by_id.values():
    for u in t['units']:
        if not any(byid[x]['year'] >= 2024 for x in u.get('sources', []) if x in byid):
            missing2024.append(u['id'])
if missing2024:
    print('units without 2024+ source:', len(missing2024), missing2024)

# summaries
branch_by_id['sys.hw']['summary'] = '从 GPU 的 SM、存储层次、Tensor Core 与 Roofline，到低精度数值格式、TPU/Trainium 等加速器与 NVLink/InfiniBand 互联、CUDA/Triton 内核与自动化内核生成、编译栈、性能剖析、存储与电力，建立把硬件标称峰值还原为有效算力的性能模型。核心张力是硬件峰值与真实利用率之间的差距：带宽墙、访存层次、精度、编程抽象与能耗共同决定有效算力。'
branch_by_id['sys.train']['summary'] = '把不断增长的模型与算力拆分到多卡集群：并行维度从数据并行扩展到张量、流水线、序列、长上下文与专家并行，显存管理从重计算、分片发展到 offload 与低精度，通信、集群容错、RL rollout 系统、效率度量与数据管线共同决定有效算力。'
branch_by_id['sys.inf']['summary'] = '围绕自回归解码的串行性与 KV cache 的显存/带宽开销：从连续批处理、分页与分层 KV 管理、推理引擎、量化与投机解码，到分布式与 PD 分离、推理/Agent 负载、多模态服务、端侧与可靠性，按延迟、吞吐、goodput 与成本选择组合。'
topic_by_id['sys.hw.accelerators']['summary'] = '围绕 TPU/Trainium/Trillium/Ironwood 与 wafer-scale/LPU 等专用加速器，以及 NVLink/NVSwitch/NVL72、InfiniBand/RoCE/Ultra Ethernet 与 CXL 等互联，讨论加速器如何针对矩阵与稀疏负载定制数据通路，以及多卡拓扑、带宽与协议如何成为分布式训练与推理的瓶颈。'
topic_by_id['sys.hw.measure']['summary'] = '用 Nsight、CUDA 事件、Roofline 与 MFU 把“跑得慢”分解到算力、带宽、通信与同步；系统化基准（MLPerf）以及数据中心电力、散热、PUE 与 GPU 故障/降频测量，让不同硬件、实现与批大小之间的比较具备可复现口径，避免只报单点峰值。'

json.dump(d, open(P, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
open(P, 'a').write('\n')
print('systems.json written; topics', sum(len(b['topics']) for b in d['branches']), 'units', sum(len(t['units']) for b in d['branches'] for t in b['topics']))

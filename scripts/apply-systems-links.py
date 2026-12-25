#!/usr/bin/env python3
"""Bind remaining sources, update storylines and career paths for the systems domain."""
import json

D = 'src/data/knowledge/domains/systems.json'
ST = 'src/data/knowledge/storylines.json'
PA = 'src/data/knowledge/paths.json'
d = json.load(open(D, encoding='utf-8'))
story = json.load(open(ST, encoding='utf-8'))
paths = json.load(open(PA, encoding='utf-8'))
sources = json.load(open('src/data/knowledge/sources.json', encoding='utf-8'))
src_ids = {s['id'] for s in sources}
topic_by_id = {t['id']: t for b in d['branches'] for t in b['topics']}

def add(obj, ids):
    have = obj.setdefault('sources', [])
    for i in ids:
        if i not in src_ids: raise SystemExit('unknown source ' + i)
        if i not in have: have.append(i)

EXTRA_UNIT_SRC = {
 'sys.hw.accelerators.tpu': ['sambanova-sn40l-2024'],
 'sys.hw.kernels.decode': ['fp4-fa4-2026'],
 'sys.hw.precision.training': ['hifloat4-rl-2026', 'fp4-rl-moe-2026'],
 'sys.hw.measure.benchmark': ['amd-mi325x-2026'],
 'sys.hw.measure.power': ['confidential-hopper-2024'],
 'sys.train.rl-infra.weightsync': ['real-2024'],
 'sys.train.efficiency.goodput': ['energycal-2026'],
 'sys.train.efficiency.optimizations': ['chopper-2025'],
 'sys.train.parallel.tp': ['generalized-tp-2026'],
 'sys.train.communication.overlap': ['dmodel-2026'],
 'sys.inf.spec.lookahead': ['magicdec-2024'],
 'sys.inf.quant.lowbit': ['squeezellm-2023'],
 'sys.inf.edge.constraints': ['powerinfer2-2024'],
 'sys.inf.kvcache.evict': ['demandkv-2026'],
 'sys.inf.kvcache.tiered': ['infmem-2026'],
 'sys.inf.distributed.pd': ['trtllm-disagg-doc'],
}
EXTRA_TOPIC_SRC = {
 'sys.hw.gpu': ['cs149-2025'],
 'sys.train.frameworks': ['mlsysbook'],
 'sys.hw.compilers': ['dlsyscourse'],
}
for uid, ids in EXTRA_UNIT_SRC.items():
    t = topic_by_id[uid.rsplit('.', 1)[0]]
    for u in t['units']:
        if u['id'] == uid: add(u, ids); break
for tid, ids in EXTRA_TOPIC_SRC.items(): add(topic_by_id[tid], ids)

# ------------------------------------------------------------------ storylines
by_story = {s['id']: s for s in story}
def stage(sid, key): return next(x for x in by_story[sid]['stages'] if x['key'] == key)
def add_nodes(sid, key, nodes):
    st = stage(sid, key)
    for n in nodes:
        if n not in topic_by_id: raise SystemExit('unknown node ' + n)
        if n not in st['nodes']: st['nodes'].append(n)
def set_text(sid, key, summary=None, limitation=None):
    st = stage(sid, key)
    if summary is not None: st['summary'] = summary
    if limitation is not None: st['limitation'] = limitation

# sys.hw
add_nodes('story.sys.hw', 'breakthrough', ['sys.hw.precision'])
add_nodes('story.sys.hw', 'divergence', ['sys.hw.autokernel'])
add_nodes('story.sys.hw', 'mainstream', ['sys.hw.precision'])
add_nodes('story.sys.hw', 'frontier', ['sys.hw.autokernel', 'sys.hw.precision', 'sys.hw.gpu'])
add_nodes('story.sys.hw', 'open', ['sys.hw.autokernel', 'sys.hw.precision'])
set_text('story.sys.hw', 'mainstream',
 '当前主流是 Hopper（H100/H200）与 Blackwell（B200/GB200 NVL72）并存，配 NVLink 4/5 与 rail-optimized InfiniBand/RoCE 网络；FlashAttention-3/4、Triton/Inductor、CUDA Graph 与融合内核是默认组合，FP8 训练与推理普及、FP4 进入试点；用 Nsight、MFU 与 MLPerf 做系统化度量。',
 '主流方案依赖高端 GPU 供给、液冷与高昂能耗，真实工作负载下的利用率、精度口径与成本仍差异巨大。')
set_text('story.sys.hw', 'frontier',
 '前沿包括 Blackwell/Blackwell Ultra 的 FP4/NVFP4 与块缩放、TMA/WGMMA/tcgen05 异步内核与 FlashAttention-4、LLM/Agent 生成与验证内核（KernelBench、KDA、VeriTile）、光互联与 NVL72 机架级 scale-up、Ultra Ethernet/CXL、HBM3e/HBM4，以及功耗封顶、液冷与 GPU 可靠性度量。',
 '新硬件与低精度方案的软件生态仍不成熟，生成内核的正确性/可复现性缺乏统一契约，能效与碳排口径也尚未统一。')
set_text('story.sys.hw', 'open',
 '开放问题包括如何把真实负载上的 Roofline 与 MFU 损失逐项归因到内核、通信与数据供给；FP4/低精度训练的精度—吞吐—可复现契约如何验证；Agent 生成内核能否在稀疏、动态形状与真实系统中稳定替代手写实现；通用 GPU 与 TPU/Trainium/wafer-scale/LPU 在总拥有成本与能耗上的边界；功耗封顶与液冷约束下如何规划容量。')
br = by_story['story.sys.hw']
br['threads'] = [
 {'title':'并行路线：通用 GPU 与专用/新型加速器','summary':'GPU 以可编程性和生态取胜，TPU 以脉动阵列、XLA 静态编译与光互联追求规模效率，Trainium、wafer-scale、LPU 与数据流架构在特定负载上探索不同成本曲线；多路线长期并存并相互借鉴。','nodes':['sys.hw.gpu','sys.hw.accelerators','sys.hw.compilers']},
 {'title':'并行路线：手写内核 vs 编译器/DSL 生成 vs Agent 生成','summary':'CUDA/CUTLASS 与 FlashAttention 代表手工极致优化，Triton、TVM、torch.compile/Inductor 把优化自动化，2025–2026 的 Agent/LLM 内核生成（KernelBench、KDA、CAKE）在反馈式搜索与验证上开辟第三条路线。','nodes':['sys.hw.kernels','sys.hw.compilers','sys.hw.autokernel']},
 {'title':'并行路线：计算优化 vs 访存与数据供给优化','summary':'一条路径提升 Tensor Core 与低精度吞吐，另一条路径压缩 HBM 流量、改进分片存储与预取；实际系统必须同时推进，否则会撞上新的内存墙或数据瓶颈。','nodes':['sys.hw.storage','sys.hw.gpu','sys.hw.measure']},
 {'title':'并行路线：scale-up 机架域 vs scale-out 网络','summary':'NVLink/NVSwitch 把单域从 8 卡扩展到 NVL72，InfiniBand/RoCE/Ultra Ethernet 构成 scale-out；带宽、延迟与故障域的差异决定 TP/EP 与 DP 的放置。','nodes':['sys.hw.accelerators','sys.train.communication']},
 {'title':'并行路线：低精度吞吐 vs 数值保守回退','summary':'FP8/FP4 以吞吐、显存与带宽换收益，BF16/FP32 回退保证稳定性与可复现；如何验证长尾能力、跨硬件一致性与失败回退是持续张力。','nodes':['sys.hw.precision','sys.hw.gpu','sys.hw.measure']},
]
add(br, ['blackwell-blog','blackwell-tuning-guide','ptx-isa','nvlink-page','fa4-2026','kernelbench-2025','flashinfer-bench-2026','h200-page','dgx-b200-page','ai-hw-survey-2026','hopper-bench-2024'])

# sys.train
for k in ['background','theory','bottleneck','breakthrough','divergence','mainstream','frontier','open']:
    add_nodes('story.sys.train', k, ['sys.train.moe','sys.train.longctx'])
set_text('story.sys.train', 'mainstream',
 '当前主流是万卡同构集群上的 3D/4D 并行组合（DP/FSDP、TP、PP、SP/CP、EP），Megatron/DeepSpeed/FSDP/TorchTitan 与 NCCL 协同，以 MFU 和 goodput 监控效率，并用分布式检查点、自动化健康检查与快速恢复应对频繁故障；MoE 训练依赖 DeepEP/EPLB 与通信重叠，RL 训练系统（verl/OpenRLHF/AReaL）把 rollout 与权重同步纳入统一调度。',
 '万卡训练资本与能耗门槛极高，故障率和恢复时间仍决定实际有效算力；MoE 与长上下文的通信模式更难优化，异步 RL 的策略滞后需算法与系统共同控制。')
set_text('story.sys.train', 'frontier',
 '前沿方向包括 FP8/FP4 训练、MoE 专家并行与无辅助损失负载均衡、长上下文 CP（Composable/Lightning CP、AutoSP）与变长序列并行（NSP/BASP）、4D 并行自动搜索、异步/弹性训练与 RL 训练系统（Agentic RL、训练-推理一致性）、以及数据管线的可复现与配比实验。',
 '异步与弹性带来策略滞后与一致性难题，MoE 与长序列通信更难优化，低精度收敛与跨硬件可复现性仍需验证。')
set_text('story.sys.train', 'open',
 '开放问题包括如何把 MFU 与 goodput 损失逐项归因并自动搜索并行组合；MoE 的 all-to-all、专家放置与负载均衡如何随规模持续下降；长上下文训练中 CP/TP/PP 与重计算的最优组合；异步 RL rollout 的策略滞后如何用算法与系统手段共同控制；万卡故障恢复/检查点开销的帕累托边界；低精度训练在超大规模下的稳定性。')
bt = by_story['story.sys.train']
bt['threads'] = [
 {'title':'并行路线：手工 3D/4D 并行 vs 自动分片编译','summary':'Megatron-LM/DeepSpeed 通过显式并行配置追求极限 MFU，GSPMD/Pathways/Alpa 用编译器传播分片降低编程负担，TorchTitan/FSDP2 以原生 DTensor 组合 4D 并行；实际系统常混合两者。','nodes':['sys.train.frameworks','sys.hw.compilers','sys.train.parallel']},
 {'title':'并行路线：状态分片（ZeRO/FSDP）vs 模型并行（TP/PP）','summary':'前者以额外集合通信换显存，易于组合数据并行并保持单层计算完整；后者切分单层或按层切分模型，适合单卡放不下单层或需要超大规模参数量的场景。','nodes':['sys.train.memory','sys.train.parallel']},
 {'title':'并行路线：同步同构训练 vs 异步/弹性训练','summary':'同步训练保证收敛与可预测性，却浪费故障与慢卡时间；异步与弹性提高利用率，但引入权重陈旧、一致性维护与恢复复杂度，在 RL 与微调中更常见。','nodes':['sys.train.cluster','sys.train.rl-infra','sys.train.efficiency']},
 {'title':'并行路线：稠密并行 vs MoE 稀疏专家系统','summary':'稠密模型依靠 DP/TP/PP/CP 线性切分，MoE 额外引入专家并行、all-to-all 路由与负载均衡；两者在显存、通信与 MFU 口径上不可直接比较。','nodes':['sys.train.moe','sys.train.parallel','sys.train.communication']},
 {'title':'并行路线：短上下文预训练 vs 长上下文训练阶段','summary':'长上下文通常作为独立 mid-training 阶段，组合 CP、分块注意力、重计算与长度课程；其通信与显存代价随长度增长，需要与数据管线协同。','nodes':['sys.train.longctx','sys.train.memory','sys.train.data']},
]
add(bt, ['torchtitan-2024','context-parallel-2024','composable-cp-2026','autosp-2026','deepep-repo','eplb-repo','byte-robust-2025','areal-2025','agent-lightning-2025'])

# sys.inf
for k in ['bottleneck','breakthrough','divergence','mainstream','frontier','open']:
    add_nodes('story.sys.inf', k, ['sys.inf.kvcache','sys.inf.reasoning','sys.inf.moe'])
add_nodes('story.sys.inf', 'divergence', ['sys.inf.multimodal'])
add_nodes('story.sys.inf', 'frontier', ['sys.inf.multimodal'])
set_text('story.sys.inf', 'mainstream',
 '当前主流是 vLLM/SGLang/TensorRT-LLM 等引擎组合 continuous batching、prefix caching、分页/分层 KV、量化与投机/MTP，并以 PD 分离、Wide-EP、缓存感知路由、TTFT/TPOT/goodput 与容量模型指导扩缩；端侧有 llama.cpp/MLC 等轻量运行时；推理模型与 Agent 负载推动 thinking budget、reasoning-aware compression 与会话级缓存进入引擎。',
 '服务栈碎片化带来可观测性与运维复杂度，KV 容量与缓存隔离在长上下文/多租户下更易失稳，GPU 供给与成本仍是规模化瓶颈。')
set_text('story.sys.inf', 'frontier',
 '前沿方向包括 KV 中心/分层池化架构（HiCache、LMCache、MonoKV）、PD 分离与 PD 复用（GreenContext）的取舍、推理模型与 Agent 会话级调度、并行采样/树搜索验证服务、NVFP4/MXFP4 与 4-bit KV、逐位确定性推理与训练-推理一致、缓存侧信道与差分隐私，以及 EPD 分离的扩散/全模态服务。',
 'KV 传输与缓存隔离、冷启动、多租户公平与异构硬件适配仍缺乏统一抽象，系统收益强依赖具体负载与模型。')
set_text('story.sys.inf', 'open',
 '开放问题包括投机解码/MTP 在批量与长上下文下收益的量化边界；PD 分离与 PD 复用如何按负载选择；KV 分层/池化如何兼顾命中率、隔离与一致性；长 CoT/并行采样/Agent 会话如何定义与保障任务级 SLO；多租户共享前缀缓存的安全与公平；端侧与云端在质量、延迟、隐私间的路由准则。')
bi = by_story['story.sys.inf']
bi['threads'] = [
 {'title':'并行路线：vLLM vs SGLang vs TensorRT-LLM','summary':'vLLM 以 PagedAttention 与开源生态见长，SGLang 以 RadixAttention 和结构化 LLM 程序为核心，TensorRT-LLM 以编译优化和 NVIDIA 硬件深度适配追求极限性能；2025–2026 均演进为 V1/新调度器与可插拔内核。','nodes':['sys.inf.engine']},
 {'title':'并行路线：量化压缩 vs 投机解码/MTP','summary':'量化从表示层减少显存与带宽，投机/MTP 从并行性减少串行步数；二者可叠加，但量化可能降低接受率，投机在高批量下收益递减。','nodes':['sys.inf.quant','sys.inf.spec']},
 {'title':'并行路线：单实例扩展 vs PD 分离/PD 复用','summary':'单实例内优化批处理与显存适合中等规模，PD 分离与分布式推理可独立扩缩两阶段并按 goodput 优化，但引入 KV 传输、路由与缓存一致性成本；PD-Mux 用时分复用折中。','nodes':['sys.inf.distributed','sys.inf.serving']},
 {'title':'并行路线：分页驻留 vs 分层 KV 缓存/池化','summary':'PagedAttention 在 GPU 内按页管理 KV，HiCache/LMCache/MonoKV 把冷 KV 放到 DRAM/SSD/集群池；命中率、传输带宽与隔离决定收益。','nodes':['sys.inf.kv','sys.inf.kvcache']},
 {'title':'并行路线：独立请求调度 vs 会话/程序级调度','summary':'传统引擎以单请求为调度单元，Agent 工作流与会话需要程序级依赖、工具等待切换与任务级 SLO；Autellix/InferCept 等探索新的调度抽象。','nodes':['sys.inf.batching','sys.inf.reasoning']},
 {'title':'并行路线：文本 decode 服务 vs 多模态/扩散服务','summary':'文本服务围绕 KV 与逐 token decode，视觉 encoder、扩散去噪步与流式音视频改变阶段特征与指标；EPD 分离与统一引擎是两条应对路线。','nodes':['sys.inf.engine','sys.inf.multimodal']},
]
add(bi, ['vllm-v1-blog','sglang-hicache-blog','autellix-2025','samepath-2026','distserve','mooncake','kv-cache-memory-wall-2026','eagle3-2025','sglang-thinking-budget-doc','splitwise-2023','sglang-pd-doc'])

# --------------------------------------------------------------------- paths
by_path = {p['id']: p for p in paths['paths']}
def stage_add(pid, idx, tids):
    st = by_path[pid]['stages'][idx]
    for t in tids:
        if t not in st['topics']: st['topics'].append(t)
def group_add(pid, kind, title_sub, tids):
    for g in by_path[pid][kind]:
        if title_sub in g['title']:
            for t in tids:
                if t not in g['topics']: g['topics'].append(t)
            return
    raise SystemExit('group not found ' + title_sub)

stage_add('ai-infra', 1, ['sys.hw.precision', 'sys.hw.autokernel'])
stage_add('ai-infra', 2, ['sys.train.moe', 'sys.train.longctx'])
group_add('ai-infra', 'advanced', '推理引擎与内存优化', ['sys.inf.kvcache', 'sys.inf.reasoning'])
group_add('ai-infra', 'advanced', '分布式推理与边缘', ['sys.inf.moe', 'sys.inf.multimodal'])
stage_add('inference', 1, ['sys.inf.kvcache'])
stage_add('inference', 3, ['sys.inf.reasoning', 'sys.inf.multimodal'])
group_add('inference', 'advanced', '编译、量化与显存', ['sys.hw.precision', 'sys.hw.autokernel'])
group_add('inference', 'advanced', '模型架构与长上下文优化', ['sys.inf.moe'])
group_add('pretraining', 'advanced', '长上下文与训练系统扩展', ['sys.train.longctx', 'sys.train.moe'])
stage_add('rl', 3, ['sys.train.moe'])

# recompute prerequisites from closure
topic_map = {}
for f in ['foundations','core','systems','apps','agents','eval']:
    dd = json.load(open(f'src/data/knowledge/domains/{f}.json', encoding='utf-8'))
    for b in dd['branches']:
        for t in b['topics']: topic_map[t['id']] = t
def closure(ids):
    seen = set(ids); out = []
    def visit(i):
        for p in topic_map.get(i, {}).get('requires', []):
            if p in seen: continue
            seen.add(p); out.append(p); visit(p)
    for i in ids: visit(i)
    return out
for p in paths['paths']:
    core = p['stages'][:]; core = [t for s in p['stages'] for t in s['topics']]
    p['prerequisites'] = sorted(set(closure(core)) - set(core))

json.dump(d, open(D, 'w', encoding='utf-8'), ensure_ascii=False, indent=2); open(D, 'a').write('\n')
json.dump(story, open(ST, 'w', encoding='utf-8'), ensure_ascii=False, indent=2); open(ST, 'a').write('\n')
json.dump(paths, open(PA, 'w', encoding='utf-8'), ensure_ascii=False, indent=2); open(PA, 'a').write('\n')
print('links/storylines/paths updated')

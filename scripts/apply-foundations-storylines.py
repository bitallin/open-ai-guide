#!/usr/bin/env python3
import json

PATH = 'src/data/knowledge/storylines.json'
data = json.load(open(PATH, encoding='utf-8'))
sources = {s['id'] for s in json.load(open('src/data/knowledge/sources.json', encoding='utf-8'))}


def story(sid):
    return next(x for x in data if x['id'] == sid)


def add_nodes(sid, stage_key, nodes):
    s = story(sid)
    st = next(x for x in s['stages'] if x['key'] == stage_key)
    for n in nodes:
        if n not in st['nodes']:
            st['nodes'].append(n)


def add_sources(sid, ids):
    s = story(sid)
    for i in ids:
        if i not in s['sources']:
            s['sources'].append(i)


def set_stage(sid, stage_key, summary=None, limitation=None):
    s = story(sid)
    st = next(x for x in s['stages'] if x['key'] == stage_key)
    if summary: st['summary'] = summary
    if limitation: st['limitation'] = limitation


# ---------------- fnd.math
s = story('story.fnd.math')
s['summary'] = '数学基础并非孤立课程，而是围绕三个问题逐步汇合：如何表示高维数据（线性代数与概率）、如何度量误差与不确定性（微积分与信息论）、如何离散地组合与搜索（图论与组合）。本主线强调概率视角与优化视角的并行与张力，并指出高维集中、随机矩阵、非凸与过参数化如何挑战经典直觉。'
add_nodes('story.fnd.math', 'theory', ['fnd.math.highdim'])
add_nodes('story.fnd.math', 'bottleneck', ['fnd.math.highdim'])
add_nodes('story.fnd.math', 'frontier', ['fnd.math.highdim'])
set_stage('story.fnd.math', 'theory',
          '20 世纪中后期，测度论概率、凸优化、Fisher 信息与香农信息论相继成熟，学习问题得以统一表述为风险最小化、统计推断与编码问题。矩阵分解、梯度、KL 散度与高维集中不等式成为跨领域的共同语言。')
set_stage('story.fnd.math', 'bottleneck',
          '数据维度升高后，样本复杂度呈指数增长，协方差矩阵病态、估计方差大；高维球面几何使距离集中、最近邻失去区分度，而深度网络的非凸目标与过参数化行为又超出传统偏差-方差和容量界。理论家需要新的高维工具重新解释泛化。')
set_stage('story.fnd.math', 'frontier',
          '高维集中、随机矩阵、非凸优化动力学、神经正切核与信息几何成为新前沿，尝试为过参数化、训练动力学与泛化提供可检验解释。随机矩阵谱、Johnson–Lindenstrauss 嵌入与最优传输把经典线性代数、概率与生成建模连接起来。')
add_sources('story.fnd.math', ['vershynin-hdp', 'wainwright-hd', 'amari-2016-information-geometry', 'boucheron-concentration'])
s['open'].append('高维随机矩阵与集中不等式能否给出与真实网络规模匹配的非空洞泛化界？')
s['threads'].append({
    'title': '并行路线：经典渐近统计 vs 高维非渐近理论',
    'summary': '经典渐近理论在样本量趋于无穷时有效，高维非渐近理论让维数与样本同步增长，给出有限样本集中与谱极限；二者对“维度灾难”和“可学性”的解释不同。',
    'nodes': ['fnd.math.probability', 'fnd.math.highdim', 'fnd.ml.statistics'],
})

# ---------------- fnd.ml
s = story('story.fnd.ml')
s['summary'] = '机器学习的主线是对“泛化”的持续追问：统计学习用容量与风险界回答它，优化理论用随机梯度与自适应方法实现它，贝叶斯与因果推断处理不确定性与干预，经典模型与深度表示在不同数据规模下竞争，评估统计判断改进是否真实。过参数化、分布偏移与基础模型使旧理论失效，新理论仍在形成。'
add_nodes('story.fnd.ml', 'theory', ['fnd.ml.bayes'])
add_nodes('story.fnd.ml', 'bottleneck', ['fnd.ml.shift'])
add_nodes('story.fnd.ml', 'divergence', ['fnd.ml.bayes', 'fnd.ml.causal'])
add_nodes('story.fnd.ml', 'mainstream', ['fnd.ml.shift'])
add_nodes('story.fnd.ml', 'frontier', ['fnd.ml.causal', 'fnd.ml.shift'])
add_nodes('story.fnd.ml', 'open', ['fnd.ml.shift', 'fnd.ml.causal'])
set_stage('story.fnd.ml', 'bottleneck',
          '数据规模与维度同时上升后，经典模型受限于手工特征与核矩阵规模；深度网络虽能端到端学习，却面临非凸训练、梯度消失与泛化之谜。更关键的是，训练与部署分布不一致时，平均误差指标会掩盖子群与 OOD 失败。')
set_stage('story.fnd.ml', 'divergence',
          '方法沿推断范式分化：频率派优化路线、贝叶斯后验与不确定性路线、因果推断与实验设计路线，以及面向分布偏移的鲁棒学习路线。经典方法在小数据、表格与可解释场景仍占优势，深度模型转向大规模预训练与基础模型。')
set_stage('story.fnd.ml', 'frontier',
          '双下降、隐式偏置、神经正切核与 PAC-Bayes 重新激活学习理论；贝叶斯推断、因果表示学习与分布偏移/OOD 泛化成为可信机器学习的核心；自监督与基础模型探索无标注迁移；评估理论关注动态基准、污染、置信区间与不确定性。')
add_sources('story.fnd.ml', ['ben-david-2010-domains', 'pearl-2009-causality', 'rasmussen-williams-2006-gpml', 'bishop-prml'])
s['open'].append('在无标注目标域中，分布偏移的类型与强度能否被识别并转化为可靠的部署拒绝策略？')
s['open'].append('观测数据下的因果识别假设与大规模基础模型的泛化之间，能否建立可检验的联系？')
s['threads'].append({
    'title': '并行路线：频率派泛化界 vs 贝叶斯后验与 PAC-Bayes',
    'summary': '频率派用 VC/Rademacher/稳定性界控制最坏情况风险，贝叶斯用后验预测与先验结构表达不确定性，PAC-Bayes 则用 KL 复杂度桥接两者；三者的假设与可计算性不同。',
    'nodes': ['fnd.ml.learning', 'fnd.ml.bayes', 'fnd.ml.statistics'],
})
s['threads'].append({
    'title': '并行路线：相关预测 vs 因果干预',
    'summary': '大多数模型假设训练与测试同分布并学习相关性，因果推断追问干预与反事实；分布偏移与捷径学习暴露了相关性模型的脆弱性。',
    'nodes': ['fnd.ml.statistics', 'fnd.ml.causal', 'fnd.ml.shift'],
})

# ---------------- fnd.dl
s = story('story.fnd.dl')
s['summary'] = '深度学习的核心张力是“表达能力 vs 可训练性”：反向传播提供梯度，激活与初始化稳定信号，归一化与残差打通深层优化，卷积/循环/注意力/图网络提供不同归纳偏置。规模扩大后，训练工程、自动微分与生成建模（VAE/GAN/流/扩散/能量）共同把深度网络变为可扩展基座。'
add_nodes('story.fnd.dl', 'divergence', ['fnd.dl.gnn', 'fnd.dl.diffusion'])
add_nodes('story.fnd.dl', 'frontier', ['fnd.dl.diffusion', 'fnd.dl.theory', 'fnd.dl.gnn'])
add_nodes('story.fnd.dl', 'open', ['fnd.dl.theory', 'fnd.dl.diffusion', 'fnd.dl.gnn'])
set_stage('story.fnd.dl', 'divergence',
          '架构沿归纳偏置分化：CNN 强调局部平移，RNN/LSTM 强调时序递推，GNN 强调置换等变与消息传递，注意力与 Transformer 强调全局依赖；生成模型分化为自回归、VAE、GAN、归一化流、能量模型与扩散路线。')
set_stage('story.fnd.dl', 'frontier',
          '缩放律指导参数/数据/计算分配，长上下文、MoE、蒸馏与编译优化成为热点；扩散、score SDE 与流匹配在生成中崛起，图神经网络与几何深度学习拓展非欧结构；NTK、特征学习、双下降与 grokking 推动深度学习理论。')
add_sources('story.fnd.dl', ['ddpm-2020', 'jacot-2018-ntk', 'kipf-2017-gcn', 'chizat-2019-lazy'])
s['open'].append('扩散/流匹配的似然、采样质量与多样性是否能在固定计算预算下被统一优化？')
s['open'].append('图神经网络与 Transformer 的表达力、长程依赖和可扩展性边界在哪里，是否存在可证明的架构选择原则？')
s['threads'].append({
    'title': '并行路线：似然/能量 vs 对抗 vs 扩散/流',
    'summary': '自回归、VAE、流与能量模型显式建模概率，GAN 以博弈隐式学习分布，扩散/流匹配以多步去噪或连续传输换取稳定训练与样本质量；评估指标与训练稳定性各不相同。',
    'nodes': ['fnd.dl.generative', 'fnd.dl.diffusion', 'fnd.dl.theory'],
})

# ---------------- fnd.nlp
s = story('story.fnd.nlp')
s['summary'] = 'NLP 的主线是在稀疏数据下建模离散符号：规则与语言学提供结构，形式语言与句法理论提供分析工具，n-gram 与信息论提供概率，词向量提供连续语义，RNN/Seq2Seq 与注意力提供端到端序列学习。每一步都在缓解数据稀疏与长程依赖，同时把问题转移为可扩展性与评估可信度。'
add_nodes('story.fnd.nlp', 'background', ['fnd.nlp.formal'])
add_nodes('story.fnd.nlp', 'theory', ['fnd.nlp.formal'])
add_nodes('story.fnd.nlp', 'early', ['fnd.nlp.textclass'])
add_nodes('story.fnd.nlp', 'frontier', ['fnd.nlp.formal', 'fnd.nlp.textclass'])
add_nodes('story.fnd.nlp', 'open', ['fnd.nlp.formal', 'fnd.nlp.textclass'])
set_stage('story.fnd.nlp', 'early',
          'HMM/CRF 成为序列标注主力，统计机器翻译用噪声信道模型与对齐；词袋、TF-IDF/BM25 与主题模型支撑文本分类与检索，词向量与共现矩阵开始流行。大量任务依赖人工特征、标注语料与候选重排。')
set_stage('story.fnd.nlp', 'frontier',
          '长上下文、多语言与低资源迁移、检索增强、结构化输出与智能体使用成为前沿；形式语言理论重新用于分析 Transformer 的可计算能力与长度泛化，BM25 与稠密检索的互补、人工评估与对抗评测受到重视。')
add_sources('story.fnd.nlp', ['chomsky-1956', 'bm25-2009', 'blei-2003-lda', 'bengio-2003'])
s['open'].append('Transformer 等神经序列模型在形式语言层次上究竟能识别哪一类语言，理论结果与实际长度泛化如何对应？')
s['threads'].append({
    'title': '并行路线：稀疏词项检索 vs 稠密语义表示',
    'summary': 'BM25/TF-IDF 依赖显式词项匹配、可解释且是强基线，稠密向量检索依赖学习表示与近似最近邻；混合检索与重排成为现代 RAG 的主流。',
    'nodes': ['fnd.nlp.textclass', 'fnd.nlp.words', 'app.rag.hybrid'],
})

# ---------------- fnd.eng
s = story('story.fnd.eng')
s['summary'] = '工程基础的主线是让算法在真实机器上可靠扩展：算法与数据结构决定复杂度，数值计算与浮点决定正确性边界，操作系统管理内存/并发/I/O，网络与数据库支撑分布式状态，Python 生态与工具链保证实验可测试、可追踪。深度学习把向量化、自动微分与 GPU 推到前台，也放大了复现与性能瓶颈。'
add_nodes('story.fnd.eng', 'theory', ['fnd.eng.hpc'])
add_nodes('story.fnd.eng', 'bottleneck', ['fnd.eng.hpc'])
add_nodes('story.fnd.eng', 'breakthrough', ['fnd.eng.hpc'])
add_nodes('story.fnd.eng', 'mainstream', ['fnd.eng.hpc'])
add_nodes('story.fnd.eng', 'frontier', ['fnd.eng.hpc'])
add_nodes('story.fnd.eng', 'open', ['fnd.eng.hpc'])
set_stage('story.fnd.eng', 'bottleneck',
          'Python 循环与 GIL 拖慢计算，浮点舍入、内存带宽与显存容量限制模型规模；实验脚本随手改写、随机种子与数据版本缺失导致结果不可复现，调试成本随系统复杂性飙升。')
set_stage('story.fnd.eng', 'frontier',
          '编译化（torch.compile/MLIR）、低精度/量化、GPU 通信与分布式一致性的融合成为前沿；IO 感知算法、Roofline 性能建模与容器隔离/Agent 沙箱进入模型栈。')
add_sources('story.fnd.eng', ['goldberg-1991-float', 'roofline-2009', 'cuda-guide'])
s['open'].append('低精度/编译优化与数值可复现之间如何建立可验证的契约，使同一计算图在不同硬件上保持误差可控？')
s['threads'].append({
    'title': '并行路线：单机数值/内存优化 vs 分布式扩展',
    'summary': '单机路线通过缓存分块、向量化、低精度与算子融合逼近 Roofline 上界，分布式路线通过并行与通信掩盖扩展规模；两者在带宽、数值稳定性与复现性上相互制约。',
    'nodes': ['fnd.eng.hpc', 'fnd.eng.os', 'sys.train.cluster'],
})

for st in data:
    if st['domain'] == 'foundations':
        for sid in st['sources']:
            if sid not in sources:
                raise SystemExit('unknown source ' + sid)

json.dump(data, open(PATH, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
open(PATH, 'a').write('\n')
print('storylines updated')

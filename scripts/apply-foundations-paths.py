#!/usr/bin/env python3
import json

PATH = 'src/data/knowledge/paths.json'
data = json.load(open(PATH, encoding='utf-8'))
paths = data['paths']
domains = json.load(open('src/data/knowledge/domains/foundations.json', encoding='utf-8'))
all_topics = {}
for fn in ['foundations', 'core', 'systems', 'apps', 'agents', 'eval']:
    d = json.load(open(f'src/data/knowledge/domains/{fn}.json', encoding='utf-8'))
    for b in d['branches']:
        for t in b['topics']:
            all_topics[t['id']] = t


def closure(ids):
    seen = set(ids); out = []
    def visit(i):
        for p in all_topics[i]['requires']:
            if p in seen: continue
            seen.add(p); out.append(p); visit(p)
    for i in ids: visit(i)
    return out

foundation_path = {
    'id': 'foundations',
    'title': '数学与 AI 基础理论',
    'aliases': ['AI 基础理论', '数学基础', '机器学习基础', 'AI Foundations', '基础理论'],
    'icon': 'BookOpen',
    'tone': 'teal',
    'summary': '面向希望从第一性原理理解大模型与 Agent 的学习者：按先修顺序系统掌握线性代数、微积分、概率统计、信息论、高维概率，机器学习、优化、贝叶斯与因果推断，深度学习、生成与扩散模型、图网络与理论，以及 NLP 与数值计算基础。交付物是能独立推导、手算、比较与诊断模型现象的理论能力。',
    'responsibility': '在团队中承担“把现象翻译成数学问题”的角色：为训练崩溃、泛化异常、评估偏差或生成质量争议提供可检验的解释；在研究中判断一个结论依赖哪些假设、在什么尺度下成立。与算法工程师协作定位学习率/数值问题，与评估团队协作设计统计上可靠的比较，为其他岗位路径提供共同语言。',
    'entry': '能在不看笔记的情况下推导 SVD、梯度下降收敛率、交叉熵梯度与反向传播，并解释 AdamW、LayerNorm 与混合精度各自解决什么问题；能识别“相关不等于因果”“训练损失低不等于泛化好”等常见推理错误。',
    'stages': [
        {
            'key': 'math-computing',
            'title': '数学语言与计算基础',
            'topics': ['fnd.math.linear', 'fnd.math.calculus', 'fnd.math.discrete', 'fnd.math.probability', 'fnd.math.information', 'fnd.math.highdim', 'fnd.eng.python', 'fnd.eng.algorithms', 'fnd.eng.os'],
            'outcome': '能用线性代数、微积分、概率与信息论严格表述学习问题，理解高维集中与随机矩阵的基本结论，并能说明程序复杂度、内存与并发如何约束算法实现。',
            'criteria': [
                '能独立完成 SVD、最小二乘、KKT 条件与梯度下降下降引理的推导。',
                '能区分测度集中与维度灾难，并用 Hoeffding/Bernstein/McDiarmid 给出简单尾界。',
                '能解释熵、KL、互信息与交叉熵的关系，并计算一个语言模型的 perplexity。',
                '能分析一段 Python/NumPy 路径与算法的时间/空间复杂度。',
            ],
        },
        {
            'key': 'ml-inference',
            'title': '机器学习、优化与统计推断',
            'topics': ['fnd.ml.learning', 'fnd.ml.optimization', 'fnd.ml.statistics', 'fnd.ml.classical', 'fnd.ml.bayes', 'fnd.ml.causal', 'fnd.ml.shift'],
            'outcome': '能区分泛化界、优化收敛与统计推断的适用条件，比较经典模型与表示学习，并对不确定性、因果效应和分布偏移给出可验证的建模与评估方案。',
            'criteria': [
                '能说明 VC/Rademacher/PAC-Bayes 界各自假设，以及双下降为何挑战经典容量界。',
                '能推导 SGD、动量与 Adam 的更新并解释方差、批量与学习率的关系。',
                '能设计带置信区间与多重比较校正的模型比较实验。',
                '能区分后门准则、工具变量与随机实验的识别假设，并识别协变量/标签偏移。',
            ],
        },
        {
            'key': 'deep-generative',
            'title': '深度学习、生成建模与理论',
            'topics': ['fnd.dl.neural', 'fnd.dl.architecture', 'fnd.dl.generative', 'fnd.dl.training', 'fnd.dl.pytorch', 'fnd.dl.diffusion', 'fnd.dl.theory', 'fnd.dl.gnn', 'fnd.ml.representation'],
            'outcome': '能推导反向传播并诊断梯度流，比较架构归纳偏置，区分生成模型家族与扩散/流匹配目标，并评价 NTK、双下降与图网络表达力的理论边界。',
            'criteria': [
                '能写出反向传播 VJP、初始化方差保持与 Pre-LN 残差的梯度路径。',
                '能推导 DDPM 的 ELBO、简化噪声损失与 DDIM 确定性采样。',
                '能解释 VAE/GAN/归一化流/能量模型/扩散的似然与训练权衡。',
                '能用消息传递与 WL 测试解释 GNN 的表达力，并说明过平滑/过挤压。',
            ],
        },
        {
            'key': 'nlp-systems',
            'title': '自然语言处理与计算系统',
            'topics': ['fnd.nlp.lm', 'fnd.nlp.words', 'fnd.nlp.seq2seq', 'fnd.nlp.tasks', 'fnd.nlp.linguistics', 'fnd.nlp.textclass', 'fnd.nlp.formal', 'fnd.eng.networks', 'fnd.eng.hpc'],
            'outcome': '能比较统计/神经语言模型、词表示与经典文本分类/检索方法，理解形式语言与句法语义的形式化，并能从浮点、内存与网络语义解释系统性能与可靠性问题。',
            'criteria': [
                '能推导 n-gram 平滑、Word2vec 负采样与 Seq2Seq 注意力对齐。',
                '能解释 TF-IDF/BM25 与稠密检索的差异，并设计文本分类评估。',
                '能写出 CFG/CKY 与 PCFG inside 算法的复杂度，并解释乔姆斯基层级。',
                '能用 IEEE 754、Roofline 与 HTTP/2/3 语义诊断一个性能或可靠性问题。',
            ],
        },
    ],
    'advanced': [
        {'title': '大模型架构与训练理论', 'topics': ['core.arch.attention', 'core.arch.block', 'core.arch.theory', 'core.pretrain.scaling', 'core.pretrain.optim'], 'outcome': '把基础理论迁移到 Transformer、缩放律与大规模训练稳定性，能阅读原始论文并判断结论边界。'},
        {'title': '评估、因果与科学方法', 'topics': ['ev.eval.theory', 'ev.eval.stats', 'ev.res.experiment', 'ev.res.stats', 'ev.res.repro'], 'outcome': '能设计可复现的对照实验、统计检验与评估协议，并识别基准污染与不确定性。'},
        {'title': '强化学习与多模态基础', 'topics': ['core.rl.foundations', 'core.mm.generation', 'core.mm.vision'], 'outcome': '理解序列决策、策略梯度与生成/视觉模型的基础设定，能连接基础数学工具。'},
    ],
    'frontier': [
        {'title': '基础理论前沿', 'topics': ['core.pretrain.frontier', 'core.reasoning.limits', 'core.arch.efficient', 'ev.safe.interp', 'ev.res.method'], 'questions': ['高维概率与随机矩阵能否解释大模型的泛化、涌现与相变？', '特征学习理论（脱离 NTK）如何刻画真实网络的训练与表示？', '扩散/流匹配的理论统一能否给出更优的训练目标与采样器？']},
        {'title': '跨领域开放问题', 'topics': ['core.rl.theory', 'ev.safe.alignment', 'core.pretrain.eval', 'core.mm.unified'], 'questions': ['因果推断与分布偏移方法如何可靠地用于大模型评估与数据配比？', '图/几何归纳偏置与 Transformer 的全局注意能否在统一框架下比较？', '数值可复现性、低精度与可解释性之间如何建立可验证的契约？']},
    ],
    'interview': [
        {'question': '从 SVD 推导最小二乘与 PCA，并说明条件数如何影响数值稳定性。', 'focus': '线性代数与数值稳定性', 'topics': ['fnd.math.linear', 'fnd.ml.optimization']},
        {'question': '写出反向传播的 VJP 形式，并与前向模式 JVP 比较复杂度。', 'focus': '自动微分与计算图', 'topics': ['fnd.dl.neural', 'fnd.math.linear']},
        {'question': '推导 KKT 条件，并说明 SVM 对偶中的互补松弛如何产生稀疏支持向量。', 'focus': '凸优化与对偶', 'topics': ['fnd.math.calculus', 'fnd.ml.classical']},
        {'question': '证明偏差-方差分解，并解释为什么它不直接适用于 0-1 损失。', 'focus': '学习理论', 'topics': ['fnd.ml.learning']},
        {'question': '推导 ELBO，并比较变分推断与 MCMC 的近似方向、偏差与代价。', 'focus': '贝叶斯推断', 'topics': ['fnd.ml.bayes', 'fnd.dl.generative']},
        {'question': '给定因果图，用后门准则与 do-演算判断 ATE 是否可识别，并设计估计器。', 'focus': '因果识别与估计', 'topics': ['fnd.ml.causal']},
        {'question': '推导 DDPM 的简化噪声损失，并说明它与去噪分数匹配的关系。', 'focus': '扩散模型', 'topics': ['fnd.dl.diffusion']},
        {'question': '解释双下降、良性过拟合与 NTK，并说明各自依赖的假设。', 'focus': '深度学习理论', 'topics': ['fnd.dl.theory', 'fnd.ml.learning']},
    ],
    'mastery': [
        {'level': '入门', 'standard': '能复述核心定义与公式，完成课程作业级推导，并解释常见术语；遇到公式能指出每个符号与假设。'},
        {'level': '进阶', 'standard': '能独立完成单元中的推导与手算示例，对相邻方法做假设—代价—适用场景比较，并诊断简单训练/评估故障。'},
        {'level': '高级', 'standard': '能阅读原始论文并复现关键推导，识别结论的假设边界，为新的模型现象提出可检验的数学解释与实验设计。'},
        {'level': '专家', 'standard': '能提出新理论问题或统一框架，判断前沿预印本的证据强度，并将基础理论转化为可验证的算法或评估协议。'},
    ],
    'practice': ['train.decoder', 'train.experiment'],
    'sources': ['cs336', 'bishop-prml', 'goodfellow-dl', 'mohri-fml', 'vershynin-hdp', 'strang-la'],
    'prerequisites': [],
}
paths = [p for p in paths if p['id'] != 'foundations'] + [foundation_path]

# recompute prerequisites for every path using the hard-prerequisite closure
for p in paths:
    core = [t for s in p['stages'] for t in s['topics']]
    p['prerequisites'] = sorted(closure(core) and [x for x in closure(core) if x not in core])

data['paths'] = paths
# verify references
missing = set()
for p in paths:
    for s in p['stages']:
        for t in s['topics']:
            if t not in all_topics: missing.add(t)
    for g in p['advanced'] + p['frontier']:
        for t in g['topics']:
            if t not in all_topics: missing.add(t)
    for q in p['interview']:
        for t in q.get('topics', []):
            if t not in all_topics: missing.add(t)
if missing: raise SystemExit('missing topics: ' + ', '.join(sorted(missing)))
json.dump(data, open(PATH, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
open(PATH, 'a').write('\n')
print('paths', len(paths), 'foundations core', sum(len(s['topics']) for s in foundation_path['stages']), 'prereq', foundation_path['prerequisites'])

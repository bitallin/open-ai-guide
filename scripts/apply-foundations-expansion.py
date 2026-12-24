#!/usr/bin/env python3
"""Deterministically expand the foundations knowledge tree (topics, units, corrections)."""
import json

PATH = 'src/data/knowledge/domains/foundations.json'
SOURCES = {s['id'] for s in json.load(open('src/data/knowledge/sources.json', encoding='utf-8'))}
data = json.load(open(PATH, encoding='utf-8'))


def u(uid, title, summary, keypoints, sources):
    return {'id': uid, 'title': title, 'summary': summary, 'keypoints': keypoints, 'sources': sources}


def t(uid, title, summary, aliases, requires, related, sources, units):
    return {
        'id': uid, 'title': title, 'summary': summary, 'aliases': aliases, 'status': 'pending',
        'requires': requires, 'related': related, 'sources': sources, 'units': units,
    }


def branch(bid):
    return next(b for b in data['branches'] if b['id'] == bid)


def topic(tid):
    for b in data['branches']:
        for x in b['topics']:
            if x['id'] == tid:
                return x
    raise KeyError(tid)


def unit(tid, uid):
    return next(x for x in topic(tid)['units'] if x['id'] == uid)


# ---------------------------------------------------------------- corrections
# Linear: add tensor unit, correct VJP terminology.
linear = topic('fnd.math.linear')
unit('fnd.math.linear', 'fnd.math.linear.matrix-calculus')['keypoints'] = [
    '梯度、Jacobian 与 Hessian 的形状约定和布局',
    '链式法则在计算图上的矩阵形式',
    '二次型梯度与 Hessian 对称性的推导',
    '向量–Jacobian 积（VJP）与反向模式自动微分的对应；前向模式对应 JVP',
]
unit('fnd.math.linear', 'fnd.math.linear.matrix-calculus')['summary'] = (
    '矩阵微积分将标量对向量、向量对向量的导数写成统一记号，使链式法则可批量计算。它把反向传播、二阶优化与敏感度分析变成矩阵运算，而非逐元素的繁琐推导。'
)
linear['units'].append(u(
    'fnd.math.linear.tensor-ops', '张量、爱因斯坦求和与线性映射复合',
    '张量把标量、向量、矩阵与高阶数组统一为多线性映射；爱因斯坦求和与索引约定让批量矩阵乘、注意力和自动微分中的形状关系可追踪。本单元整理张量形状、广播、reshape/转置与链式法则，并给出注意力中的具体形状演算。',
    ['张量阶、形状、索引与多线性映射', '爱因斯坦求和约定与批量矩阵乘', '广播、reshape/transpose 与内存连续性', '张量链式法则与 Jacobian 形状', '注意力与自动微分中的形状推导及常见错误'],
    ['strang-la', 'baydin-2018-autodiff', 'pytorch-autograd'],
))
linear['summary'] = ('线性代数为机器学习提供表示空间、投影与谱结构的语言：向量与矩阵描述数据变换，特征值与 SVD 揭示低秩、条件数与数值稳定性，范数与内积定义几何关系。本主题覆盖向量空间、矩阵分解、矩阵微积分、张量运算，以及这些工具如何解释最小二乘、PCA 与注意力矩阵。')

# Probability: add stochastic processes.
prob = topic('fnd.math.probability')
prob['units'].append(u(
    'fnd.math.probability.stochastic', '随机过程、马尔可夫链与混合时间',
    '随机过程描述随时间演化的随机变量族；马尔可夫链的转移矩阵、平稳分布与混合时间刻画记忆衰减与采样收敛，是 MCMC、序列模型、排队与扩散过程的共同基础；连续时间还引出泊松过程与布朗运动。',
    ['随机过程、过滤与马尔可夫性', '转移矩阵、Chapman–Kolmogorov 与平稳分布', '不可约、周期、可逆与混合时间', '泊松过程、布朗运动与随机微分方程直觉', '在 MCMC、序列模型与扩散过程中的应用'],
    ['mackay-itila', 'vershynin-hdp', 'murphy-pml1'],
))
prob['summary'] = ('概率论用随机变量、分布与条件概率描述数据生成过程，统计推断从有限样本反推总体参数。本主题覆盖常见分布、贝叶斯推断、极大似然与估计性质、大数定律和集中不等式，以及随机过程与马尔可夫链，为损失函数、不确定性与泛化分析奠基。')

# Information: add information geometry.
info = topic('fnd.math.information')
info['units'].append(u(
    'fnd.math.information.geometry', '信息几何、Fisher 信息与自然梯度',
    '信息几何把概率分布族看作统计流形，Fisher 信息矩阵作为黎曼度量；KL 散度在局部是 Fisher 度量的二次近似，自然梯度用 Fisher 矩阵预条件实现参数化不变的下降方向，与镜像下降、变分推断和策略梯度相联系。',
    ['统计流形与 Fisher 信息矩阵', 'KL 散度的局部二次展开与 Fisher 度量', '自然梯度、参数化不变性与计算代价', '镜像下降、Bregman 散度与指数族', '在策略梯度、变分推断与扩散模型中的应用'],
    ['mackay-itila', 'amari-2016-information-geometry', 'murphy-pml2'],
))
info['summary'] = ('信息论用熵、条件熵与 KL 散度度量不确定性和分布差异，是交叉熵损失、语言模型困惑度、互信息与压缩极限的共同来源。本主题覆盖编码与熵、KL/JS 散度、最大熵、率失真与信息几何，并说明它们在训练与评估中的角色。')

# ML learning: correct risk decomposition / VC / Rademacher, narrow overparameterization, add PAC-Bayes.
lr = topic('fnd.ml.learning')
unit('fnd.ml.learning', 'fnd.ml.learning.risk-decomposition')['summary'] = (
    '学习问题被写为在数据分布上最小化期望风险，实际只能最小化经验风险；两者之差是泛化误差。近似误差与估计误差的分解刻画模型类与样本量的作用，而偏差-方差分解只在平方损失等特定设定下成立。'
)
unit('fnd.ml.learning', 'fnd.ml.learning.risk-decomposition')['keypoints'] = [
    '期望风险、经验风险与泛化差距的定义',
    '偏差-方差分解的平方损失前提与噪声项不可约',
    '近似误差（偏差）与估计误差（方差）的区分',
    '0-1 损失等非平方损失下不存在加性偏差-方差分解',
    '训练误差与测试误差曲线下的欠拟合/过拟合',
]
u_vc = unit('fnd.ml.learning', 'fnd.ml.learning.vc-pac')
u_vc['summary'] = 'PAC 框架要求算法以高概率学到近似正确的假设，分 realizable 与 agnostic 两种设定；VC 维度量假设空间打散样本的能力，给出与分布无关的泛化上界和样本复杂度上下界。无免费午餐定理则说明没有分布先验就不存在普适最优算法。'
u_vc['keypoints'] = [
    'PAC 可学习性的 (ε,δ) 定义与 realizable/agnostic 设定',
    '增长函数、打散与 VC 维的计算例子',
    'VC 泛化界、均匀收敛与结构风险最小化',
    'VC 维给出的样本复杂度上界与下界',
    '无免费午餐定理：分布先验不可避免',
]
u_rad = unit('fnd.ml.learning', 'fnd.ml.learning.rademacher-stability')
u_rad['summary'] = 'Rademacher 复杂度用独立随机符号与假设类的最大相关度量经验过程复杂度，可给出数据依赖的泛化界；算法稳定性从训练集扰动解释泛化，其界需要损失有界或替代损失等条件。'
u_rad['keypoints'] = [
    'Rademacher 复杂度的定义、对称化引理与经验过程解释',
    '与 VC 维、增长函数的比较及尺度差异',
    '假设类界与算法稳定性界的区别与所需假设',
    '稳定性界要求损失有界/替代损失，随机化算法需额外处理',
    '数据依赖界对深度网络应用时的松散之处',
]
u_over = unit('fnd.ml.learning', 'fnd.ml.learning.overparameterization')
u_over['summary'] = '深度网络参数远超样本仍能泛化，且测试误差随模型增大呈非单调的双下降曲线。本单元界定插值阈值、模型—样本双下降与最小范数解等条件，并把 NTK、良性过拟合与 grokking 的机制分析交叉到深度学习理论主题。'
u_over['keypoints'] = [
    '深度网络拟合随机标签与经典容量界的冲突',
    '双下降曲线、插值阈值与模型/样本规模效应',
    '梯度下降隐式偏置与最小范数解成立的条件',
    '插值解范数、数据几何与标签噪声的交互',
    '与深度学习理论的边界：NTK/良性过拟合/grokking 见 fnd.dl.theory',
]
lr['units'].append(u(
    'fnd.ml.learning.pac-bayes', 'PAC-Bayes、压缩界与最小描述长度',
    'PAC-Bayes 用对后验的 KL 复杂度与经验风险的权衡给出泛化界，适用于随机化预测器；压缩界与最小描述长度从“用多短的描述编码模型”解释泛化，与贝叶斯、信息论和算法信息论相连，但界常较松且依赖先验选择。',
    ['PAC-Bayes 定理与先验/后验 KL 复杂度', '随机化预测器与 Gibbs 风险', '压缩界、最小描述长度与 Kolmogorov 复杂度', '界紧致性、先验选择与数据依赖界', '与 VC/Rademacher 界及深度网络应用的比较'],
    ['mohri-fml', 'mackay-itila', 'mcallester-1999-pacbayes'],
))
lr['summary'] = '学习理论回答模型为何能从有限样本泛化，用假设空间、经验风险最小化与容量概念刻画偏差-方差权衡。本主题覆盖 PAC 学习、VC 维、Rademacher 复杂度、算法稳定性与 PAC-Bayes，并讨论过参数化时代经典泛化界与“记忆”现象的冲突。'
lr['related'] = ['fnd.ml.statistics', 'fnd.ml.optimization', 'ev.res.method', 'fnd.math.information']

# ML optimization: correct convergence wording, add large-scale optimizers, add linear prerequisite.
opt = topic('fnd.ml.optimization')
u_gd = unit('fnd.ml.optimization', 'fnd.ml.optimization.gd-convergence')
u_gd['summary'] = '梯度下降沿负梯度迭代；在 L-光滑、凸或强凸假设下分别给出 O(1/T)、O(1/T²)（加速）与线性收敛率，收敛速度由条件数决定。非凸情形只保证梯度范数趋近驻点。'
u_gd['keypoints'] = [
    'L-光滑、强凸与条件数的谱解释',
    '凸/强凸假设下的下降引理与 O(1/T)、O(ρ^T) 速率',
    'Nesterov 加速、O(1/T²) 速率与迭代下界',
    '固定步长、线搜索与回溯条件',
    '非凸情形仅保证 min‖∇f‖²→0 与驻点',
]
u_sgd = unit('fnd.ml.optimization', 'fnd.ml.optimization.sgd-variance')
u_sgd['keypoints'] = [
    'SGD 无偏估计与梯度噪声协方差',
    '步长衰减（如 1/√t、1/t）与对应的收敛速率',
    '批量大小、梯度方差与线性缩放的经验规则及失效条件',
    '临界批大小、噪声兜底与逃离鞍点的条件性结论',
    '噪声与泛化的经验争论：相关证据而非普遍规律',
]
opt['units'].append(u(
    'fnd.ml.optimization.large-scale', '大规模优化器：二阶近似与 LLM 优化器',
    '大规模训练中精确 Hessian 不可行，二阶信息被低秩/对角/块近似、拟牛顿与随机曲率估计利用；K-FAC、Shampoo、Adafactor、Lion、Muon 与 GaLore 在内存、通信、收敛与超参稳定性上取舍，理解它们的近似对象比记住名字更重要。',
    ['拟牛顿、L-BFGS 与有限内存', '高斯牛顿、K-FAC 与块对角近似', 'Shampoo、Adafactor 与矩阵预条件', 'Lion、Muon 等符号/正交化更新与证据边界', '内存/通信/稳定性权衡及 2024–2026 预印本证据'],
    ['shampoo-2018', 'adafactor-2018', 'lion-2023', 'martens-grosse-2015-kfac', 'liu-2025-muon', 'zhao-2024-galore'],
))
opt['requires'] = ['fnd.math.calculus', 'fnd.math.linear'] if 'fnd.math.linear' not in opt['requires'] else opt['requires']
opt['related'] = ['fnd.ml.classical', 'fnd.dl.training', 'core.pretrain.optim', 'core.pretrain.scaling']
opt['summary'] = '优化理论研究如何在大规模、非凸与随机环境下最小化经验风险。本主题覆盖梯度下降及随机/自适应变体、收敛率与条件数、动量与二阶近似、非凸景观与隐式偏置，以及大规模二阶预条件与 LLM 优化器，解释 AdamW、学习率调度与训练稳定性背后的原理。'

# Classical: rename HMM unit to avoid PGM overlap.
hmm = unit('fnd.ml.classical', 'fnd.ml.classical.probabilistic-hmm')
hmm['title'] = '朴素贝叶斯、HMM 与序列模型'
hmm['summary'] = '朴素贝叶斯用条件独立假设做生成式分类，HMM 用隐状态马尔可夫链建模观测序列，CRF 等判别式模型则直接条件建模。它们体现了生成式与判别式路线的经典对照，是序列标注与序列概率建模的入口。'

# Statistics: remove shift content from metrics-calibration.
mc = unit('fnd.ml.statistics', 'fnd.ml.statistics.metrics-calibration')
mc['summary'] = '不同指标对应不同错误代价：精确率/召回率权衡类别不平衡，PR-AUC 对正类稀少更敏感，校准衡量预测概率是否可信。本单元覆盖混淆矩阵、ROC/PR 曲线、Brier/ECE 与 proper scoring；分布偏移与选择性预测见分布偏移主题。'
mc['keypoints'] = [
    '混淆矩阵、精确率、召回率与 F1 的取舍',
    'ROC-AUC 与 PR-AUC 的性质差异及类别不平衡',
    '校准曲线、Brier 分数、ECE 与温度缩放',
    'proper scoring rule 与概率预测评估',
    '阈值选择、代价敏感决策与置信区间',
]
unit('fnd.ml.statistics', 'fnd.ml.statistics.hypothesis-multiple')['keypoints'] = [
    '原假设、p 值、第一/二类错误与检验功效',
    '配对 t 检验、McNemar、Wilcoxon 与 Nemenyi 检验',
    '效应量、置信区间与统计显著性的区别',
    'Holm/Bonferroni、FDR 与多重比较校正',
    '等价/非劣性检验、预注册与可复现性',
]
topic('fnd.ml.statistics')['summary'] = '模型评估决定“模型是否真的更好”，涉及数据划分、指标选择、重采样与不确定性量化。本主题覆盖交叉验证与自助法、假设检验与置信区间、效应量、多重比较与指标校准，为基准比较和 A/B 实验提供统计工具；分布偏移下的评估方法见相邻主题。'

# ---------------------------------------------------------------- new ML topics
bayes = t(
    'fnd.ml.bayes', '贝叶斯推断与概率建模',
    '贝叶斯推断以先验与似然构造后验，用后验预测量化不确定性。本主题覆盖概率图模型与层次贝叶斯、MCMC、变分推断、高斯过程与贝叶斯神经网络，讨论可计算性、近似误差、校准与 OOD 不确定性，并区分精确贝叶斯、近似推断与经验贝叶斯。',
    ['贝叶斯推断', 'Bayesian Inference', '概率图模型', 'Probabilistic Graphical Models', '变分推断', 'MCMC'],
    ['fnd.math.probability'],
    ['fnd.ml.learning', 'fnd.ml.classical', 'fnd.dl.generative', 'fnd.ml.statistics'],
    ['bishop-prml', 'murphy-pml1', 'murphy-pml2', 'blei-2017-vi'],
    [
        u('fnd.ml.bayes.foundations', '贝叶斯推断、概率图模型与证据',
          '从先验、似然到后验与预测分布的完整推导；有向/无向概率图模型、因子图与条件独立提供建模语言；共轭族（Beta-Binomial、Dirichlet-Categorical、Normal-Inverse-Wishart）给出闭式更新，边缘似然用于模型比较，但高维与非线性模型需要近似推断。',
          ['贝叶斯定理、后验预测分布与决策', '有向/无向图模型、因子图与 d-分离', '共轭先验与超参数更新', '边缘似然/证据、贝叶斯因子与模型比较', '层次先验、经验贝叶斯、收缩与先验敏感性'],
          ['bishop-prml', 'murphy-pml1', 'murphy-pml2']),
        u('fnd.ml.bayes.mcmc', '马尔可夫链蒙特卡洛：Metropolis–Hastings 到 HMC',
          'MCMC 构造以目标后验为平稳分布的马尔可夫链，用样本平均近似后验积分。Metropolis–Hastings、Gibbs、HMC/NUTS 在维度、混合时间与梯度代价间权衡；诊断依赖有效样本量、多链 R-hat 与散度。',
          ['平稳分布、细致平衡与混合时间', 'Metropolis–Hastings 接受率与提议分布', 'Gibbs 采样与条件共轭结构', 'HMC/NUTS 的哈密顿动力学与自适应路径', '收敛诊断、有效样本量、预热与偏差-方差'],
          ['metropolis-1953', 'hastings-1970', 'hoffman-2014-nuts', 'murphy-pml2']),
        u('fnd.ml.bayes.vi', '变分推断、ELBO 与黑盒变分',
          '变分推断用可优化分布族近似后验，最大化 ELBO 等价于最小化 KL(q||p)。平均场分解带来可计算性但低估后验方差；重参数化、控制变量与黑盒变分使梯度估计可扩展；与 MCMC 在近似方向、偏差和计算成本上形成两条路线。',
          ['ELBO 的 Jensen 与 KL 两种推导', '平均场分解与坐标上升 VI', '重参数化梯度与得分函数估计', '黑盒变分、归一化流与分层近似', '后验坍塌、mode-seeking 与贝叶斯深度学习'],
          ['blei-2017-vi', 'kingma-2014-vae', 'murphy-pml2']),
        u('fnd.ml.bayes.gp', '高斯过程、核函数与贝叶斯非参数',
          '高斯过程是函数空间上的贝叶斯模型，核函数编码先验，预测均值与方差有闭式解；边缘似然可用于核超参数学习。稀疏/诱导点近似把三次方复杂度降到可扩展规模，与核岭回归、SVM 和神经正切核共享核视角但推断语义不同。',
          ['高斯过程回归、预测均值与方差', '核函数、平稳性与超参数边缘似然', '高斯过程分类与拉普拉斯近似', '稀疏/诱导点 GP 与大规模近似', '与核岭回归、NTK 的联系及适用边界'],
          ['rasmussen-williams-2006-gpml', 'bishop-prml', 'murphy-pml2']),
        u('fnd.ml.bayes.bnn', '贝叶斯神经网络、不确定性分解与校准',
          '贝叶斯神经网络用分布权重刻画认知不确定性，可通过拉普拉斯近似、Bayes by Backprop、MC Dropout 与深度集成近似。认知/偶然不确定性分解、后验校准与 OOD 检测是核心目标，但后验近似质量与可扩展性仍是争议点。',
          ['贝叶斯神经网络与后验权重分布', '拉普拉斯近似、Bayes by Backprop 与变分 BNN', 'MC Dropout、深度集成及其贝叶斯解释', '认知/偶然不确定性分解与校准', 'OOD 检测、后验近似质量与证据边界'],
          ['blundell-2015-bayes-by-backprop', 'gal-2016-dropout-bayes', 'kendall-gal-2017', 'uncertainty-uq-2026']),
    ],
)
causal = t(
    'fnd.ml.causal', '因果推断与因果机器学习',
    '因果推断研究“如果干预会怎样”，区分相关与因果。本主题从因果图、d-分离与结构因果模型出发，覆盖潜在结果、识别假设、效应估计（元学习器、双重稳健/双重机器学习）与因果发现，并讨论因果表示学习及其假设边界。',
    ['因果推断', 'Causal Inference', '因果机器学习', 'Causal ML', 'do-演算'],
    ['fnd.math.probability', 'fnd.ml.statistics'],
    ['fnd.ml.classical', 'fnd.ml.shift', 'ev.res.experiment', 'ev.res.method'],
    ['pearl-2009-causality', 'peters-2017-causal-inference', 'hernan-robin-2020-whatif', 'kunzel-2019-metalearners'],
    [
        u('fnd.ml.causal.graphs', '因果图、d-分离与结构因果模型',
          '有向无环图编码条件独立与生成机制，d-分离给出图上的独立性判定；结构因果模型把每个变量写成外生噪声与父节点的函数，定义干预 do(X=x) 与反事实，为识别与估计提供语义。本单元聚焦因果图与 SCM，不展开通用概率图模型的推断算法。',
          ['有向无环图、贝叶斯网络与 d-分离', 'v-结构、马尔可夫等价类与忠实性', '结构因果模型、结构方程与外生噪声', '干预 do-算子、图手术与反事实', '无环假设、未观测混杂与模型可检验性'],
          ['pearl-2009-causality', 'peters-2017-causal-inference']),
        u('fnd.ml.causal.identification', '潜在结果、识别假设与 do-演算',
          'Neyman–Rubin 潜在结果把因果效应定义为同一单位不同处理的潜在结果之差，随机化保证可识别；观测数据下需后门/前门准则、工具变量、断点回归或双重差分等识别策略，且都依赖不可检验假设。',
          ['潜在结果、ATE/ATT/CATE 与 SUTVA', '随机实验、区组与整群随机化', '后门准则、前门准则与 do-演算', '工具变量、断点回归与双重差分', '一致性、正性、可忽略性与敏感性分析'],
          ['pearl-2009-causality', 'hernan-robin-2020-whatif', 'pearl-1995-causal-diagrams', 'rubin-1974']),
        u('fnd.ml.causal.estimation', '因果效应估计、元学习器与双重稳健',
          '识别之后要在有限样本估计处理效应。倾向得分、匹配、IPW、双重稳健与双重机器学习提供不同偏差-方差权衡；T/S/X-learner 与因果森林面向异质效应，交叉拟合避免过拟合偏差，正性/重叠与敏感性分析决定结论可信度。',
          ['倾向得分、匹配、分层与逆概率加权', '双重稳健与 Neyman 正交估计', '元学习器（S/T/X）与异质效应 CATE', '双重机器学习、交叉拟合与去偏', '因果森林、置信区间、重叠诊断与敏感性'],
          ['kunzel-2019-metalearners', 'chernozhukov-2018-dml', 'athey-wager-2017-causal-forest', 'rosenbaum-rubin-1983']),
        u('fnd.ml.causal.discovery', '因果发现、因果表示学习与稳健性',
          '因果发现从观测数据推断图结构，PC/FCI、GES 与函数因果模型依赖忠实性、无未观测混杂等假设；因果表示学习希望从高维观测中恢复潜在因果因子，用于分布外泛化与可解释性，但其可识别性条件与 LLM 时代的应用仍在快速发展。',
          ['约束型因果发现（PC/FCI）与条件独立检验', '分数型发现、GES 与马尔可夫等价类', '函数因果模型、非高斯/非线性可识别性', '因果表示学习、解耦与可识别性条件', '干涉数据、稳健性、LLM 因果评估与假设边界'],
          ['peters-2017-causal-inference', 'scholkopf-2021-causal-rep', 'frauen-2026-causal-llm', 'zheng-2026-dsreg']),
    ],
)
shift = t(
    'fnd.ml.shift', '分布偏移、鲁棒性与 OOD 泛化',
    '训练与部署分布不一致是机器学习最常见的失败来源。本主题系统区分协变量偏移、标签偏移、概念偏移与子群偏移，覆盖重要性加权、领域适应、不变表示/IRM、OOD 检测、选择性预测与长尾学习，强调可识别性假设与基准设计。',
    ['分布偏移', 'Distribution Shift', 'OOD 泛化', '领域适应', '长尾学习'],
    ['fnd.ml.learning', 'fnd.ml.statistics'],
    ['fnd.ml.representation', 'fnd.ml.causal', 'ev.eval.theory', 'core.posttrain.eval'],
    ['ben-david-2010-domains', 'sagawa-2020-group-dro', 'arjovsky-2019-irm', 'khan-2026-shift-survey'],
    [
        u('fnd.ml.shift.taxonomy', '分布偏移的类型、假设与可识别性',
          '按 P(X)、P(Y|X)、P(X|Y) 的变化区分协变量偏移、标签偏移、概念偏移与子群偏移；不同方法只在特定假设下有效，且从无标注目标域判断偏移类型本身往往不可识别。本单元给出统一分类、重要性权重来源与偏移检测的定位。',
          ['协变量/标签/概念/子群/领域偏移的定义', '联合分布分解与偏移的可识别性', '领域适应、领域泛化与持续学习设定', '重要性权重 w(x)=p_t(x)/p_s(x) 及其方差', '偏移检测、无标签性能估计与基准陷阱'],
          ['ben-david-2010-domains', 'quinonero-candela-2009-dataset-shift', 'khan-2026-shift-survey']),
        u('fnd.ml.shift.correction', '重要性加权、协变量偏移与领域适应',
          '协变量偏移下用密度比加权可得到无偏风险估计，密度比可通过分类器、核均值嵌入或概率模型估计；领域适应通过对齐特征分布（MMD、对抗、统计矩）学习域不变表示，但负迁移、支持重叠不足与标签偏移叠加会使对齐失败。',
          ['密度比估计与重要性加权风险', '核均值嵌入、MMD 与最优传输对齐', '对抗领域适应（DANN）与梯度反转', '特征对齐的负迁移、支持重叠与诊断', '测试时适应与无监督域适应'],
          ['ben-david-2010-domains', 'sugiyama-2012-density-ratio', 'ganin-2016-dann']),
        u('fnd.ml.shift.invariance', '不变风险最小化、因果不变性与领域泛化',
          'IRM 追求在各环境中同时最优的预测器，因果机制视角主张利用不变的因果特征而非伪相关；多环境数据、不变预测器与领域泛化的理论保证有限，实践中与 ERM 的对比结果不一，基准的域选择与超参搜索也常引发争议。',
          ['多环境风险、不变预测器与 IRM', '因果不变性、反因果与伪相关/shortcut', 'VREx、group DRO 与多环境训练', 'IRM 的优化困难、理论局限与失败案例', '领域泛化基准、DomainBed 式评估与争议'],
          ['arjovsky-2019-irm', 'sagawa-2020-group-dro', 'khan-2026-shift-survey']),
        u('fnd.ml.shift.ood-selective', 'OOD 检测、选择性预测与覆盖保证',
          'OOD 检测用置信度、能量、距离或密度估计判断输入是否来自训练分布；选择性预测用拒识阈值换取覆盖-精度权衡，保形预测提供分布无关的覆盖保证。校准、子群评估与部署阈值选择决定这些方法能否真正降低风险。',
          ['置信度阈值、温度缩放与校准', '基于能量/距离/密度的 OOD 检测', '选择性预测、覆盖-风险曲线与拒识', '保形预测与分布无关覆盖保证', '子群评估、OOD 基准与失败模式'],
          ['yang-2021-ood-survey', 'hendrycks-2019-corruptions', 'ye-2021-ood-bench']),
        u('fnd.ml.shift.longtail', '类别不平衡、长尾学习与子群公平性',
          '长尾学习面对类别频率极端不均，重采样、重加权、logit adjustment 与解耦训练各有权衡；平均准确率会掩盖尾部类别的失败，需要 per-class、最差组与校准指标。子群评估与公平性要求把数据偏差和部署风险纳入训练目标。',
          ['长尾分布、不平衡率与尾部风险', '重采样、重加权与 logit adjustment', '解耦训练、分类器校准与表征学习', '长尾指标、最差组与 per-class 评估', '子群公平性、数据偏差与基础模型长尾'],
          ['menon-2020-logit-adjust', 'yang-2022-longtail-survey', 'koh-2020-wilds', 'sagawa-2020-group-dro']),
    ],
)

# ---------------------------------------------------------------- DL corrections
neural = topic('fnd.dl.neural')
bp = unit('fnd.dl.neural', 'fnd.dl.neural.backprop')
bp['keypoints'] = [
    '链式法则在任意计算图上的逆序组织',
    '前向保存激活、反向累积伴随变量的过程',
    '向量–Jacobian 积（VJP）避免显式计算完整 Jacobian；前向模式对应 JVP',
    '数值梯度检验、有限差分与舍入误差',
]
mlp = unit('fnd.dl.neural', 'fnd.dl.neural.mlp')
mlp['keypoints'] = [
    '感知机的线性决策边界与 XOR 不可分反例',
    '隐藏层复合与特征重新表示',
    '前向传播的矩阵形式与批量维度',
    '万能逼近定理的连续函数假设与宽度代价',
    '输出层与损失：softmax/log-sum-exp、交叉熵、MSE 与校准',
]
neural['units'].append(u(
    'fnd.dl.neural.loss-output', '输出层、损失函数与概率校准',
    '输出层把隐藏表示映射为预测，损失函数定义优化目标。本单元比较回归与分类输出层、softmax 与 log-sum-exp 的数值稳定、交叉熵与最大似然的关系、MSE 与概率假设、类别不平衡下的重加权，以及 logits 校准与温度缩放。',
    ['回归/分类输出层与激活选择', 'softmax、log-sum-exp 与数值稳定性', '交叉熵、最大似然与前向梯度 p−y', 'MSE、Huber 与不同噪声假设', '类别不平衡、标签平滑、focal loss 与校准'],
    ['goodfellow-dl', 'bishop-dl', 'd2l'],
))
neural['summary'] = '神经网络通过多层非线性变换逼近复杂函数，反向传播用链式法则逆序复用中间梯度。本主题覆盖感知机到多层感知机、激活函数、反向传播、初始化与梯度流，以及输出层、损失函数和概率校准，解释深度网络为何可训练、何时出现梯度消失或爆炸。'

arch = topic('fnd.dl.architecture')
norm = unit('fnd.dl.architecture', 'fnd.dl.architecture.normalization')
norm['summary'] = '归一化层稳定激活尺度、改善优化条件，允许更大学习率与更深网络。BatchNorm 使用批统计量，训练/推理不同；LayerNorm 对单样本特征归一化，适配变长序列与 Transformer；后续研究认为其收益主要来自平滑优化景观，而非简单消除内部协变量偏移。'
norm['keypoints'] = [
    'BatchNorm 的批均值/方差与可学习缩放',
    '训练与推理阶段统计量不一致及移动平均',
    'LayerNorm 对通道维归一化、GroupNorm/RMSNorm 与序列长度无关',
    'Pre-LN/Post-LN 的稳定性取舍与核心边界',
    '归一化收益来源的再审视：ICS 解释的局限与优化景观',
]
reg = unit('fnd.dl.architecture', 'fnd.dl.architecture.regularization')
reg['keypoints'] = [
    'Dropout 的训练随机性与倒置 Dropout 的缩放',
    'Dropout 与模型集成的近似解释',
    'L2 权重衰减与高斯先验的对应',
    '数据增强、Mixup/CutMix、标签平滑与早停的适用边界',
    '大模型训练中 Dropout 作用下降的经验观察',
]
ba = unit('fnd.dl.architecture', 'fnd.dl.architecture.blocks-attention')
ba['summary'] = '残差块、瓶颈结构与注意力块代表不同的归纳偏置：CNN 利用局部性与平移等变，RNN 共享时序参数，注意力提供全局依赖与并行性。本单元比较架构谱系在参数效率、数据需求、并行性与长度外推上的取舍；注意力计算细节见 core.arch.attention。'
ba['keypoints'] = [
    'ResNet 残差/瓶颈块与深度可训练性的结构演化',
    'CNN 局部性、RNN 时序递推、Transformer 全局注意力的归纳偏置比较',
    '参数效率、数据需求、并行性与长度外推的权衡',
    '混合架构与模块化堆叠的设计空间',
    '架构选择取决于先验与数据规模的匹配，而非越通用越好',
]
arch['units'].append(u(
    'fnd.dl.architecture.sequence', '序列架构、状态空间模型与混合架构',
    '从 RNN 到线性注意力、状态空间模型（S4/Mamba）与混合 Transformer，序列架构在并行训练、长程记忆、推理状态与复杂度之间取舍；选择性状态空间与门控/卷积混合给出线性时间建模的不同路径。本单元只梳理架构谱系与归纳偏置，细节与工程实现分别见 fnd.nlp.seq2seq 与 core.arch.efficient。',
    ['序列建模的并行性、状态与复杂度谱系', '线性注意力、核化与循环化对偶', 'S4 的结构化状态空间与长卷积', '选择性状态空间、Mamba 与硬件感知扫描', '混合架构（Jamba/Transformer-Mamba）与长上下文评估边界'],
    ['hippo-2020', 's4-2021', 'mamba-2023', 'mamba2-2024', 'jamba-2024'],
))
arch['summary'] = '架构设计决定信息如何流动与复用：卷积利用局部性与平移不变性，循环模型共享时序参数，状态空间与注意力建模长程依赖。本主题覆盖卷积与池化、归一化层、正则化、残差与架构谱系、序列架构与混合模型，讨论归纳偏置、深度宽度与设计取舍。'

gen = topic('fnd.dl.generative')
gen['units'] = [x for x in gen['units'] if x['id'] != 'fnd.dl.generative.diffusion-flow']
gen['units'].append(u(
    'fnd.dl.generative.flows', '归一化流、可逆变换与变量替换',
    '归一化流用可逆变换把简单分布映射为复杂分布，借变量替换公式得到精确似然；耦合层、自回归流与连续流在可逆性、雅可比计算与表达能力间权衡，是理解生成建模、变分推断与扩散/流匹配的重要桥梁。',
    ['变量替换公式与精确对数似然', '可逆耦合层（RealNVP/Glow）与雅可比计算', '自回归流与掩码卷积（MAF/IAF）', '连续归一化流与神经常微分方程', '可逆性约束、维度压缩与生成质量权衡'],
    ['rezende-2015-flows', 'dinh-2016-realnvp', 'goodfellow-dl'],
))
gen['units'].append(u(
    'fnd.dl.generative.ebm', '能量模型、Hopfield 网络与生成建模统一视角',
    '能量模型用未归一化势函数定义概率分布，通过对比散度、分数匹配或 MCMC 采样学习；Hopfield 网络把记忆编码为能量极小点，现代连续 Hopfield 与注意力、扩散/score 模型存在深层联系，但配分函数不可解与采样慢是核心困难。',
    ['能量函数、配分函数与 Boltzmann 分布', '对比散度、受限 Boltzmann 机与训练困难', 'Hopfield 网络、能量极小点与记忆容量', '现代 Hopfield、注意力与能量视角', '与 score-based/diffusion 模型的统一与差异'],
    ['lecun-2006-ebm', 'hopfield-1982', 'hinton-2006-rbm', 'ramsauer-2020-hopfield', 'du-2019-ebm'],
))
gen['summary'] = '生成模型学习数据分布以便采样、密度估计与表征。本主题覆盖自回归分解、隐变量模型（VAE）、生成对抗网络（GAN）、归一化流与能量模型五条路线，比较似然、对抗、可逆变换与能量的优劣、训练稳定性与评估困难；扩散与流匹配的详细理论见“扩散模型与流匹配”主题。'
unit('fnd.dl.generative', 'fnd.dl.generative.autoregressive')['keypoints'] = [
    '链式分解 p(x)=∏p(x_t|x_<t)',
    '教师强制训练与时间步并行化',
    '自回归采样的顺序性与误差累积',
    'WaveNet 等离散序列生成例子；连续波形需量化或密度建模',
]
unit('fnd.dl.generative', 'fnd.dl.generative.vae-elbo')['summary'] = 'VAE 引入连续隐变量，用变分分布近似不可解的后验，最大化证据下界（ELBO=重建项−KL）。重参数化技巧使采样可导，ELBO 在重建质量与后验 KL 之间权衡；一般变分推断算法见 fnd.ml.bayes.vi。'

training = topic('fnd.dl.training')
unit('fnd.dl.training', 'fnd.dl.training.lr-warmup')['keypoints'] = [
    '学习率过大/过小的损失曲线特征',
    '线性缩放作为经验规则、临界批大小与失效条件',
    'warmup、余弦退火、WSD 与阶梯衰减',
    'AdamW 下学习率与权重衰减的解耦设置',
    'μP/超参迁移与不同规模训练的适配',
]

# ---------------------------------------------------------------- new DL topics
diffusion = t(
    'fnd.dl.diffusion', '扩散模型与流匹配',
    '扩散模型定义前向加噪的马尔可夫链并学习逆向去噪；从变分下界与去噪分数匹配出发，可统一到连续时间 SDE/ODE 与流匹配。本主题覆盖前向过程、训练目标、采样器与加速、条件生成与 guidance，以及概率流与流匹配，讨论似然、采样质量与理论联系。',
    ['扩散模型', 'Diffusion Models', '流匹配', 'Flow Matching', 'score matching', 'DDPM'],
    ['fnd.dl.generative', 'fnd.math.probability'],
    ['fnd.math.information', 'fnd.ml.bayes', 'core.mm.generation', 'core.arch.attention'],
    ['ddpm-2020', 'song-2021-sde', 'flowmatching-2022', 'mirafzali-2026-diffusion-survey'],
    [
        u('fnd.dl.diffusion.forward', '前向扩散、变分下界与闭式高斯转移',
          '前向过程逐步向数据加入高斯噪声，任意时刻边缘有闭式表达；逆向过程用神经网络参数化高斯转移，变分下界可分解为逐时刻 KL 与重建项。DDPM 原始 ELBO 的每一项含时间权重，去掉权重后的简化目标才是等权噪声 MSE。',
          ['前向马尔可夫链、β_t 调度与闭式边缘 q(x_t|x_0)', '逆过程参数化与变分下界分解', '原始加权 ELBO 与简化等权噪声 MSE 的区别', '噪声预测、x_0 预测与信噪比参数化', '连续时间极限、最初与 VAE 层次隐变量的关系'],
          ['sohl-dickstein-2015', 'ddpm-2020', 'dhariwal-2021-diffusion']),
        u('fnd.dl.diffusion.score', '去噪分数匹配、Score SDE 与概率流 ODE',
          '扩散模型可视为学习数据对数密度的梯度（score）。去噪分数匹配避免显式计算配分函数，噪声预测与 score 通过信噪比对应；连续时间下前向 SDE 的逆向 SDE 由 score 驱动，概率流 ODE 给出确定性采样，并与 DDPM 噪声预测建立等价关系。',
          ['score 函数 ∇_x log p_t(x) 与退火 Langevin', '去噪分数匹配与去噪自编码器', '噪声预测参数化与 score 的对应', 'score SDE、Fokker–Planck 与逆向 SDE', '概率流 ODE 与确定性采样'],
          ['song-2019-ncsn', 'song-2021-sde', 'vincent-2011-denoising', 'ddpm-2020']),
        u('fnd.dl.diffusion.sampling', '采样器、DDIM、高阶求解器与蒸馏加速',
          '从 DDPM 的数百步祖先采样到 DDIM 的确定性非马尔可夫采样，再到高阶 ODE 求解器、EDM 参数化、一致性模型与渐进蒸馏，采样加速在步数、质量与多样性之间取舍。误差分析需区分离散化误差与分数估计误差。',
          ['祖先采样与 DDPM 离散反向过程', 'DDIM 非马尔可夫族与确定性采样', '高阶 ODE 求解器、DPM-Solver 与 EDM 参数化', '渐进蒸馏、一致性模型与少步生成', '采样步数、FID/似然、多样性与误差来源'],
          ['ddpm-2020', 'song-2021-ddim', 'karras-2022-edm', 'song-2023-consistency', 'salimans-2022-progressive-distill']),
        u('fnd.dl.diffusion.guidance', '条件生成、分类器 Guidance 与 CFG',
          '条件生成通过分类器 guidance、classifier-free guidance 或交叉注意力注入条件；CFG 在条件与无条件噪声预测之间插值，以牺牲多样性换取条件一致性。本单元推导 guidance 的 score 解释、训练目标与条件 dropout，并讨论 guidance scale 的权衡。',
          ['条件扩散与 score 的 Bayes 分解', '分类器 guidance 的梯度修正', 'classifier-free guidance 与条件 dropout', '交叉注意力与条件注入架构', 'guidance scale、多样性-保真度权衡与评估'],
          ['cfg-2022', 'dhariwal-2021-diffusion', 'ddpm-2020']),
        u('fnd.dl.diffusion.flow', '流匹配、Rectified Flow 与概率路径',
          '流匹配直接回归沿概率路径的速度场，把噪声分布沿连续时间 ODE 传输到数据分布；条件流匹配、rectified flow 与随机插值给出不同路径设计，直线化可减少采样步数。与扩散的联系在于共享概率路径与 score/速度场对偶，区别在于目标与采样几何。',
          ['连续流、速度场与连续性方程', '条件流匹配与边际流匹配目标', '概率路径、最优传输耦合与直线化', 'Rectified Flow、随机插值与蒸馏', '与扩散/score 的对偶、训练稳定性与采样效率'],
          ['flowmatching-2022', 'rectifiedflow-2022', 'flow-matching-guide-2024', 'unified-diffusion-view-2026']),
    ],
)
dlt = t(
    'fnd.dl.theory', '深度学习理论',
    '深度学习理论研究深度网络为何能表达、优化与泛化。本主题覆盖函数逼近与深度分离、无限宽极限与神经正切核、特征学习与损失景观、过参数化下的双下降与良性过拟合，以及经验规律与严格理论之间的差距。',
    ['深度学习理论', 'Deep Learning Theory', 'NTK', '神经正切核', '双下降'],
    ['fnd.ml.learning', 'fnd.dl.neural'],
    ['fnd.ml.optimization', 'fnd.math.highdim', 'core.arch.theory'],
    ['jacot-2018-ntk', 'zhang-2017-rethinking', 'nakkiran-2020-double-descent', 'chizat-2019-lazy'],
    [
        u('fnd.dl.theory.approximation', '表示能力、万能逼近与深度分离',
          '万能逼近定理说明单隐层网络可逼近紧集上的连续函数，但所需宽度可能指数增长；深度网络通过组合与层次结构获得更高表达效率，深度分离结果刻画深度相对宽度的优势及其假设限制。表达存在性不等于可学习性。',
          ['万能逼近定理与激活函数、紧域条件', '宽度-深度权衡与参数计数', '深度分离与分层组合表达', '结构归纳偏置与等变表示', '表达存在性与梯度可学习性的差距'],
          ['cybenko-1989', 'hornik-1991', 'telgarsky-2016-depth', 'goodfellow-dl']),
        u('fnd.dl.theory.ntk', '无限宽极限、神经正切核与特征学习',
          '当网络宽度趋于无穷且学习率按比例缩放时，训练输出近似为关于初始参数的线性模型，其核为神经正切核（NTK）；NTK 给出核回归式收敛与泛化分析，但依赖“惰性训练”假设。有限宽的真实网络会进入特征学习（rich）区域，NTK 不能完整解释。',
          ['无限宽极限与高斯过程等价', '神经正切核定义与梯度流', '核回归视角、泛化界与 μP 缩放', '惰性（lazy）vs 丰富（rich）训练区域', 'NTK 的适用边界、特征学习与争议'],
          ['jacot-2018-ntk', 'chizat-2019-lazy', 'allen-zhu-2019-convergence', 'grokking-lazy-2024', 'layerwise-linear-2025']),
        u('fnd.dl.theory.landscape', '损失景观、隐式偏置与优化动力学',
          '深度学习损失非凸，但过参数化使大多局部极小具有相近或较低损失；损失景观的平坦/尖锐、模式连通性与 Hessian 谱刻画优化难度，梯度下降的隐式偏置与参数化对称性决定最终解。本单元聚焦深网特有几何，优化算法细节见 fnd.ml.optimization。',
          ['局部极小、鞍点与临界点几何', '平坦/尖锐极小与泛化的争议', '模式连通性与线性插值', '隐式偏置、最小范数解与参数化对称性', '边缘稳定性（edge of stability）与学习率动力学'],
          ['li-2018-loss-landscape', 'neyshabur-2017-generalization', 'jacot-2018-ntk']),
        u('fnd.dl.theory.generalization', '过参数化、双下降、良性过拟合与 Grokking',
          '经典容量界预测过参数化必过拟合，但深度网络可拟合随机标签仍泛化；双下降曲线在插值阈值处出现峰值后再次下降，良性过拟合与隐式正则解释部分现象，grokking 则展示延迟泛化的相变。本单元聚焦深网机制，双下降的现象定义与统计视角见 fnd.ml.learning.overparameterization。',
          ['随机标签记忆与经典容量界冲突', '插值解、最小范数与良性过拟合', '双下降的模型/样本/训练轮次维度', 'grokking 相变、延迟泛化与机制解释', '数据几何、标签噪声与样本复杂度'],
          ['zhang-2017-rethinking', 'nakkiran-2020-double-descent', 'belkin-2019-double-descent-weak', 'bartlett-2020-benign', 'power-2022-grokking', 'nanda-2023-grokking', 'modular-grokking-2026']),
    ],
)
gnn = t(
    'fnd.dl.gnn', '图神经网络与几何深度学习',
    '图神经网络在非欧几里得结构上学习节点、边与图的表示。本主题从消息传递范式与 WL 表达能力出发，覆盖谱图卷积、GCN、GraphSAGE/GAT、图 Transformer、过平滑与过挤压，并延伸到等变网络、几何深度学习与图生成。',
    ['图神经网络', 'Graph Neural Networks', 'GNN', '几何深度学习', 'GCN'],
    ['fnd.dl.neural', 'fnd.math.linear', 'fnd.math.discrete'],
    ['fnd.dl.architecture', 'fnd.ml.representation', 'app.rag.structured'],
    ['kipf-2017-gcn', 'hamilton-2017-graphsage', 'velickovic-2018-gat', 'bronstein-2021-geometric'],
    [
        u('fnd.dl.gnn.message-passing', '图表示、消息传递与 WL 表达能力',
          '图由节点、边与邻接结构组成；消息传递范式通过聚合邻居消息更新节点表示，GIN 证明在足够条件下其表达能力等价于 1-WL 测试，无法区分某些正则图，并受过度压缩与长程依赖限制。',
          ['图的表示、邻接矩阵与置换等变性', '消息传递框架与聚合/更新函数', 'WL 测试、GIN 与 1-WL 表达能力上界', '过度压缩（over-squashing）与长程信息瓶颈', '图级任务、读出函数与高阶结构'],
          ['gilmer-2017-mpnn', 'xu-2019-gin', 'battaglia-2018-relational', 'alon-yahav-2021-bottleneck']),
        u('fnd.dl.gnn.spectral', '谱图理论、谱卷积与过平滑',
          '图拉普拉斯矩阵的特征基给出图上的傅里叶变换，谱卷积通过截断多项式/Chebyshev 近似实现局部化；GCN 用一阶近似简化传播，深层堆叠导致节点表示趋同（过平滑），残差与归一化无法完全消除。',
          ['图拉普拉斯、特征值与谱图理论', '谱卷积与 Chebyshev 多项式近似', 'GCN 的一阶近似与重归一化', '过平滑、过压缩与深度限制', '谱与空间方法的等价与差异'],
          ['bruna-2014-spectral', 'defferrard-2016-chebnet', 'kipf-2017-gcn', 'oono-2020-oversmoothing', 'li-2018-gcn-oversmoothing']),
        u('fnd.dl.gnn.attention', 'GraphSAGE、GAT 与图 Transformer',
          '面向大图与归纳学习，GraphSAGE 采样邻居并聚合，GAT 用注意力加权邻居，图 Transformer 引入全局注意力并编码结构偏置；各方法在可扩展性、表达能力与位置/结构编码上权衡。',
          ['归纳学习、邻居采样与 GraphSAGE', '图注意力、多头与边特征', '图 Transformer 与结构/位置编码', '局部消息传递与全局注意力的混合架构', '大规模图、采样偏置与表达力争议'],
          ['hamilton-2017-graphsage', 'velickovic-2018-gat', 'ying-2021-graphormer', 'higher-order-graph-transformer-2024', 'gnn-global-readout-2026']),
        u('fnd.dl.gnn.geometric', '等变与不变网络、几何深度学习与图生成',
          '几何深度学习把对称群与等变性作为归纳偏置：CNN 对平移、GNN 对置换、群等变网络对旋转/反射；等变层通过群表示与特征场构造，图生成则需建模节点/边集合的分布与排列不变性。',
          ['群、群作用、等变与不变特征', '群等变卷积与 Steerable CNN', '几何图神经网络、流形与点云', '图生成、图匹配与置换不变性', '分子/蛋白质/物理应用与分布外泛化'],
          ['bronstein-2021-geometric', 'cohen-welling-2016-gconv', 'zaheer-2017-deepsets', 'scarselli-2009-gnn', 'gnn-modal-logic-2026']),
    ],
)

# ---------------------------------------------------------------- NLP additions
lm = topic('fnd.nlp.lm')
lm['units'].append(u(
    'fnd.nlp.lm.neural', '神经语言模型与上下文表示',
    '神经语言模型用分布式表示与神经网络估计条件概率。Bengio 的 NPLM 用词嵌入与共享隐藏层替代 n-gram 计数，RNN LM 进一步压缩历史状态；它们缓解数据稀疏并催生词向量，但仍面临顺序计算、长程依赖与训练不稳定。',
    ['神经概率语言模型、嵌入与共享隐藏层', '输入拼接、窗口大小与参数共享', 'RNN 语言模型、截断 BPTT 与隐藏状态', '困惑度、平滑与数据稀疏的缓解', '从静态嵌入到上下文表示（ELMo/BERT）的过渡'],
    ['bengio-2003', 'mackay-itila', 'slp3'],
))
lm['summary'] = '统计语言模型用概率分布描述词序列，是困惑度、平滑、解码与序列标注的经典基础，也孕育了现代自回归模型。本主题覆盖 n-gram 估计与平滑、困惑度、HMM/Viterbi、CRF 与神经语言模型，以及数据稀疏和回退插值的处理。'

words = topic('fnd.nlp.words')
words['units'].append(u(
    'fnd.nlp.words.subword', '子词、fastText 与形态感知表示',
    '子词表示把词拆成字符 n-gram 或子词单元，缓解未登录词与形态丰富语言的问题；fastText 用字符 n-gram 向量求和表示词，BPE/SentencePiece 则从数据学习子词词表，子词正则化在翻译中提供噪声增强，但也带来词义组合与评估歧义。',
    ['OOV、形态与词表覆盖问题', '字符 n-gram、fastText 与词向量合成', 'BPE/WordPiece/Unigram 与子词划分', '子词正则化与多语言/形态泛化', '子词表示的可解释性、分词歧义与评估'],
    ['fasttext-2016', 'bpe-2015', 'sentencepiece-2018', 'subword-reg-2018'],
))
words['summary'] = '词表示把离散词映射到连续向量空间，使语义相似性可计算。本主题覆盖分布语义假设、PMI 与共现矩阵分解、Word2vec 的 CBOW/Skip-gram 与负采样、GloVe 的全局共现目标、子词与 fastText，以及上下文相关表示与评估争议。'

textclass = t(
    'fnd.nlp.textclass', '文本特征、主题模型与经典分类',
    '在神经表示之前，文本分类与检索依赖词袋、n-gram、TF-IDF 与 BM25 等特征，以及朴素贝叶斯、逻辑回归、SVM 等线性模型；主题模型（LSA、pLSA、LDA）用低维潜在主题概括文档集合。本主题系统整理这些经典方法及其在 LLM/RAG 时代的定位与评估陷阱。',
    ['文本分类', 'Text Classification', 'TF-IDF', 'BM25', '主题模型', 'LDA'],
    ['fnd.nlp.lm', 'fnd.math.linear'],
    ['fnd.ml.classical', 'fnd.nlp.words', 'app.rag.ir', 'app.rag.hybrid'],
    ['bm25-2009', 'slp3', 'blei-2003-lda', 'salton-buckley-1988'],
    [
        u('fnd.nlp.textclass.features', '文本预处理、词袋、n-gram 与特征选择',
          '文本分类先要定义词项与特征：分词、归一化、停用词、词袋与 n-gram 捕获一元/多元搭配；高维稀疏特征需要特征选择（卡方、互信息、频率/文档频率）与稀疏表示，预处理选择会显著影响泛化与公平性。',
          ['分词、归一化、大小写与词形还原', '词袋表示、词项-文档矩阵与稀疏存储', 'n-gram、字符 n-gram 与词项位置', '特征选择：卡方、互信息、DF 与信息增益', '维数灾难、稀疏性与预处理偏差'],
          ['slp3', 'manning-schutze-1999', 'mccallum-nigam-1998']),
        u('fnd.nlp.textclass.tfidf-bm25', '向量空间模型、TF-IDF 与 BM25',
          '向量空间模型把文档与查询表示为加权词向量；TF-IDF 用逆文档频率抑制常见词，BM25 进一步用饱和度与长度归一化建模概率相关性，是稀疏检索与 RAG 的强基线，仍与语义相似度互补。',
          ['向量空间模型与余弦相似度', 'TF、IDF 与 TF-IDF 权重推导', 'BM25 的概率相关性框架与参数 k1/b', '倒排索引、查询处理与效率', 'BM25 的假设、局限与稠密检索互补性'],
          ['bm25-2009', 'salton-buckley-1988', 'slp3']),
        u('fnd.nlp.textclass.nb-linear', '朴素贝叶斯、逻辑回归与线性文本分类',
          '朴素贝叶斯以生成式条件独立假设实现快速分类，多项式/伯努利事件模型适合不同特征；逻辑回归以判别式最大熵建模，SVM 用间隔最大化处理高维稀疏文本，三者构成经典基线且与损失/假设紧密相关。',
          ['朴素贝叶斯条件独立假设与平滑', '多项式 vs 伯努利事件模型', '逻辑回归/最大熵与 L2 正则', '线性 SVM、软间隔与核', '类别不平衡、多标签与概率校准'],
          ['mccallum-nigam-1998', 'joachims-1998-svm', 'esl']),
        u('fnd.nlp.textclass.topic-models', 'LSA、pLSA 与 LDA 主题模型',
          'LSA 用截断 SVD 发现词-文档共现的低维语义空间，pLSA 引入潜在主题的概率模型，LDA 进一步给主题分布加 Dirichlet 先验。主题模型提供可解释的文档表示，但词袋假设、主题数指定与推断近似带来局限。',
          ['潜在语义分析（LSA）与截断 SVD', 'pLSA 的概率图模型与 EM', 'LDA 的 Dirichlet 主题先验与 Gibbs/变分推断', '主题数选择、困惑度与可解释性', '词袋假设、短文本与神经主题模型'],
          ['deerwester-1990-lsa', 'hofmann-1999-plsa', 'blei-2003-lda']),
    ],
)
formal = t(
    'fnd.nlp.formal', '形式语言、句法与语义',
    '形式语言理论用文法、自动机与计算模型刻画语言的结构与可判定性；句法分析从 CFG/PCFG 到依存语法恢复句子结构，形式语义则把句法组合映射为可计算的逻辑意义。本主题为理解语言学、解析算法与神经模型的表达能力提供理论框架。',
    ['形式语言', 'Formal Languages', '句法分析', 'Parsing', '形式语义', '计算语言学'],
    ['fnd.math.discrete'],
    ['fnd.nlp.linguistics', 'fnd.nlp.tasks', 'fnd.nlp.seq2seq'],
    ['chomsky-1956', 'hopcroft-ullman-1979', 'slp3', 'klein-manning-2003'],
    [
        u('fnd.nlp.formal.grammar', '形式文法、乔姆斯基层级与文法等价',
          '形式文法用产生式定义语言；乔姆斯基层级按产生式形式划分为正则、上下文无关、上下文有关与无限制文法，对应逐级增强的计算模型，为分析算法复杂度与神经网络表达能力提供标尺。',
          ['字母表、字符串、语言与产生式', '乔姆斯基层级与包含关系', '正则/上下文无关/上下文有关/递归可枚举', '文法歧义、左递归与范式转换', '形式语言与自然语言的边界'],
          ['chomsky-1956', 'hopcroft-ullman-1979']),
        u('fnd.nlp.formal.automata', '有限状态自动机、转导与形态分析',
          '有限状态自动机识别正则语言，确定化与最小化给出规范形式；有限状态转导器把输入串映射为输出串，用于词形分析、拼写纠错与序列标签，但无法捕获跨括号/远程依存的结构。',
          ['DFA/NFA 与子集构造、最小化', '正则表达式、泵引理与语言闭包', '有限状态转导、加权 FST 与 Viterbi', '形态分析、拼写纠错与分词', 'FST 的局限与上下文无关扩展'],
          ['hopcroft-ullman-1979', 'slp3']),
        u('fnd.nlp.formal.cfg', '上下文无关文法、CKY 与 PCFG',
          'CFG 用非终结符、终结符与产生式描述句法嵌套，CKY/Earley 算法在 O(n³) 时间做识别与解析；PCFG 为产生式加概率，用 inside 算法求边际、Viterbi 求最可能树，但独立性假设与标注不一致限制效果。',
          ['CFG、推导树与歧义', 'Chomsky 范式与 CKY 动态规划', 'Earley 算法与复杂度', 'PCFG、inside-outside 与 EM 估计', '语言模型化、标注不一致与结构监督'],
          ['manning-schutze-1999', 'klein-manning-2003', 'slp3']),
        u('fnd.nlp.formal.dependency-semantics', '依存句法、组合范畴文法与形式语义',
          '依存语法用词间有向关系表示句法结构，转移式/图式解析与投影性刻画其算法性质；组合范畴文法把句法与语义组合统一；形式语义（λ-演算、类型论、蒙塔古语法）说明意义如何由结构组合，为语义解析与组合泛化提供基础。',
          ['依存树、投影性与依存标注', '转移式/图式依存解析与复杂度', '组合范畴文法（CCG）与范畴类型', 'λ-演算、类型论与组合语义', '语义解析、组合泛化与神经符号'],
          ['kubler-2009-dependency', 'steedman-2000', 'montague-1970', 'heim-kratzer-1998']),
    ],
)

# ---------------------------------------------------------------- Engineering additions
os_topic = topic('fnd.eng.os')
os_topic['units'].append(u(
    'fnd.eng.os.containers', '虚拟化、容器与隔离',
    '虚拟化通过 Hypervisor 提供完整虚拟机，容器则利用命名空间、cgroups、seccomp 与文件系统隔离在共享内核上提供轻量执行环境；理解隔离边界、资源限制与逃逸面，是构建可靠 Agent 沙箱与多租户推理平台的基础。',
    ['虚拟机、Hypervisor、半虚拟化与硬件辅助虚拟化', 'Linux namespaces、cgroups 与文件系统视图', 'seccomp、能力集与最小权限', '容器镜像、联合文件系统与可复现环境', '隔离边界、安全逃逸与 Agent 沙箱'],
    ['linux-namespaces', 'linux-cgroups', 'linux-seccomp', 'oci-runtime-spec'],
))
os_topic['summary'] = '操作系统管理 CPU、内存、文件与调度，其抽象决定训练与推理程序的性能与正确性。本主题覆盖进程/线程、虚拟内存与页缓存、并发与同步、I/O 与系统调用、内存层次与性能分析，以及虚拟化、容器与隔离，帮助解释 Python 与 GPU 程序的瓶颈。'

net = topic('fnd.eng.networks')
net['units'].append(u(
    'fnd.eng.networks.rpc-messaging', 'RPC、消息队列与对象存储',
    '除了 HTTP 请求-响应，分布式系统还用 RPC、消息队列与对象存储解耦控制面与数据面；RPC 需要处理序列化、超时、重试与幂等，队列提供异步、削峰与至少一次投递，对象存储承担大规模不可变数据，理解语义边界才能避免重复与不一致。',
    ['RPC 语义、序列化、超时与重试', '幂等性、去重与至少一次/恰好一次', '消息队列、发布订阅与消费位点', '对象存储、不可变性与一致性模型', 'API 网关、请求限流与可观测性'],
    ['rfc9110', 'grpc-docs', 'kafka-docs', 's3-docs'],
))
net['summary'] = '模型系统运行在网络、存储与多副本之上：HTTP/TLS 承载 API，数据库保证事务，分布式协议处理一致性与故障，RPC、消息队列与对象存储支撑服务解耦。本主题覆盖网络分层与协议、关系数据库与索引/事务、缓存与存储、复制与共识，以及 CAP 与容错的实践权衡。'

hpc = t(
    'fnd.eng.hpc', '数值计算与高性能计算基础',
    '模型的训练与推理最终落在浮点运算、内存层次与并行硬件上。本主题解释 IEEE 754 浮点与误差分析、数据布局与缓存友好性、BLAS/向量化与并行分解、GPU 执行模型与 Roofline 性能模型，帮助定位数值不稳定与算力/带宽瓶颈。',
    ['高性能计算', 'HPC', '数值计算', 'Roofline', 'BLAS', 'GPU 性能'],
    ['fnd.eng.os', 'fnd.eng.algorithms', 'fnd.math.linear'],
    ['fnd.dl.training', 'fnd.dl.pytorch', 'sys.hw.gpu', 'sys.hw.measure', 'sys.hw.kernels'],
    ['goldberg-1991-float', 'goto-vandegeijn-2008', 'roofline-2009', 'cuda-guide'],
    [
        u('fnd.eng.hpc.floating', 'IEEE 754、舍入误差、条件数与数值稳定性',
          'IEEE 754 定义二进制浮点的符号位、指数与尾数，规定舍入模式与特殊值；浮点运算不满足结合律，灾难性抵消、溢出/下溢与累积误差会在长训练中放大，需要条件数、误差传播与稳定算法设计的分析。',
          ['二进制浮点格式、精度与动态范围', '舍入误差、机器 epsilon 与单位舍入', '灾难性抵消、稳定性与条件数', '非结合性、归约顺序与并行误差', 'FP16/BF16/TF32/FP8 与混合精度误差'],
          ['goldberg-1991-float', 'ieee754-2019', 'higham-2002']),
        u('fnd.eng.hpc.memory', '内存层次、数据布局与缓存友好性',
          '现代 CPU/GPU 的性能由数据移动而非算力主导。缓存行、局部性、行/列主序、分块（tiling）与 AoS/SoA 布局决定有效带宽；理解访存模型与带宽上界，才能解释为何转置、融合与批处理如此关键。',
          ['寄存器、缓存、DRAM 与带宽层次', '空间/时间局部性、缓存行与伪共享', '行主序/列主序、AoS/SoA 与转置代价', '分块、融合与数据复用', '带宽受限 vs 计算受限'],
          ['drepper-cpumem', 'csapp', 'roofline-2009']),
        u('fnd.eng.hpc.blas', '向量化、BLAS/LAPACK 与并行分解',
          '向量化、SIMD/多线程与缓存分块共同决定稠密线性代数性能；BLAS 分层（Level 1/2/3）与 LAPACK 把矩阵乘、分解与求解标准化，算术强度随分块提升；数据并行、任务并行与通信-计算重叠是扩展的关键。',
          ['SIMD/向量化与循环优化', 'BLAS Level 1/2/3 与算术强度', '矩阵乘分块、Strassen 与数值稳定', 'LAPACK 分解/求解与条件数', '线程并行、OpenMP 与通信开销'],
          ['goto-vandegeijn-2008', 'roofline-2009', 'trefethen-bau', 'demmel-1997']),
        u('fnd.eng.hpc.gpu-roofline', 'GPU 执行模型与 Roofline 性能建模',
          'GPU 通过大量线程、SIMT 执行、warp 调度与多级内存实现吞吐；Roofline 模型以峰值算力和带宽上界估计 kernel 可达性能，算术强度决定受限于记忆还是计算，指导算子融合、分块与精度选择。',
          ['SIMT、warp、线程块与占用率', 'GPU 内存层次、合并访存与共享内存', 'Roofline 模型、屋顶线与算术强度', 'kernel 融合、分块与 Tensor Core', '性能剖析、屋顶线建模与瓶颈定位'],
          ['cuda-guide', 'roofline-2009', 'flash-attention-napkin-2024']),
    ],
)

# ---------------------------------------------------------------- math highdim topic
highdim = t(
    'fnd.math.highdim', '高维概率与随机矩阵',
    '高维概率研究维数随样本增长时的集中、极限与谱现象：Hoeffding/McDiarmid/Bernstein 等不等式给出有限样本尾界，高维球面几何解释维度灾难与集中悖论，随机矩阵刻画经验协方差与核矩阵谱，随机投影与 Johnson–Lindenstrauss 引理支撑降维、素描与泛化分析。',
    ['高维概率', 'High-Dimensional Probability', '随机矩阵', 'Random Matrix Theory', '集中不等式'],
    ['fnd.math.probability', 'fnd.math.linear'],
    ['fnd.ml.learning', 'fnd.ml.statistics', 'fnd.math.information'],
    ['vershynin-hdp', 'wainwright-hd', 'boucheron-concentration'],
    [
        u('fnd.math.highdim.concentration', '集中不等式与有限样本尾界',
          '从 Markov/Chebyshev 到 Hoeffding、Bernstein、McDiarmid 与亚高斯/亚指数变量，建立独立和有界差分下的尾概率控制，并说明与泛化界、置信区间的联系；常数、有限样本性与独立性假设决定界的可用性。',
          ['Markov/Chebyshev 的矩方法与紧性边界', 'Hoeffding 引理与有界独立和的指数不等式', 'Bernstein 与方差自适应界、亚高斯/亚指数矩', 'McDiarmid 有界差分不等式与经验过程', '常数、有限样本性与独立性假设破坏'],
          ['vershynin-hdp', 'boucheron-concentration']),
        u('fnd.math.highdim.geometry', '高维几何、测度集中与维度灾难',
          '高维球面与高斯测度集中在赤道附近，欧氏距离与角度失去低维直觉；同时体积集中到边界、格点计数与覆盖数揭示了维度灾难和“集中—稀疏”张力，流形假设与低维结构则解释真实数据的可学性。',
          ['球面/高斯测度的测度集中与宽度 Poisson', '距离集中导致最近邻/最远邻比值趋近 1', '体积、球壳、立方体角与离散网格', '覆盖数、熵与维度灾难', '流形假设、稀疏结构与低维结构如何缓解'],
          ['vershynin-hdp', 'wainwright-hd']),
        u('fnd.math.highdim.random-matrix', '随机矩阵、Wigner 半圆律与 Marchenko–Pastur 分布',
          '大维随机矩阵的谱在极限下收敛到确定性分布：Wigner 矩阵给出半圆律，样本协方差给出 Marchenko–Pastur 律；离群特征值、谱范数界与自由概率为 PCA、核方法和深度学习谱分析提供工具。',
          ['Wigner 矩阵与半圆律、四阶矩条件', '样本协方差、Marchenko–Pastur 律与纵横比', '谱范数、算子范数与 Tracy–Widom 边缘涨落', '信号下的离群特征值与 BBP 相变', '随机矩阵在神经网络、注意力谱与泛化中的应用'],
          ['vershynin-hdp', 'wainwright-hd', 'free-decompression-2026']),
        u('fnd.math.highdim.projection', '随机投影、Johnson–Lindenstrauss 引理与高维回归',
          '随机线性映射以高概率近似保持有限点集的欧氏距离，JL 引理把维数压到 O(log n/ε²)；高维回归中最小二乘、岭回归与插值解的行为由样本-维度比、协方差谱和噪声结构共同决定，双下降与良性过拟合由此获得几何解释。',
          ['JL 引理与随机高斯/稀疏投影的证明', '子空间嵌入、素描与近似线性代数', '高维最小二乘/岭回归的偏差-方差与风险', '样本-维度比、插值阈值与双下降', '良性过拟合、协方差谱与样本复杂度相变'],
          ['vershynin-hdp', 'wainwright-hd', 'belkin-2019-double-descent-weak', 'benign-overfit-general-2026']),
    ],
)

# ---------------------------------------------------------------- insert new topics
def insert(branch_id, new_topics, after=None):
    b = branch(branch_id)
    if after:
        idx = next(i for i, x in enumerate(b['topics']) if x['id'] == after)
        for j, nt in enumerate(new_topics):
            b['topics'].insert(idx + 1 + j, nt)
    else:
        b['topics'].extend(new_topics)

insert('fnd.math', [highdim], after='fnd.math.information')
insert('fnd.ml', [bayes, causal, shift], after='fnd.ml.statistics')
insert('fnd.dl', [diffusion, dlt, gnn], after='fnd.dl.pytorch')
insert('fnd.nlp', [textclass, formal], after='fnd.nlp.linguistics')
insert('fnd.eng', [hpc], after='fnd.eng.networks')

# de-duplicate related lists and drop any requires/related overlap
for b in data['branches']:
    for x in b['topics']:
        x['requires'] = list(dict.fromkeys(x['requires']))
        x['related'] = [r for r in dict.fromkeys(x['related']) if r not in x['requires']]

# verify all source ids used exist
missing = set()
for b in data['branches']:
    for x in b['topics']:
        for s in x['sources']:
            if s not in SOURCES: missing.add(s)
        for un in x['units']:
            for s in un.get('sources', []):
                if s not in SOURCES: missing.add(s)
if missing:
    raise SystemExit('Missing source IDs: ' + ', '.join(sorted(missing)))

json.dump(data, open(PATH, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
open(PATH, 'a').write('\n')
print('topics', sum(len(b['topics']) for b in data['branches']), 'units', sum(len(t['units']) for b in data['branches'] for t in b['topics']))

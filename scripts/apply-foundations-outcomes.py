#!/usr/bin/env python3
import json

PATH = 'src/data/knowledge/domains/foundations.json'
d = json.load(open(PATH, encoding='utf-8'))

def T(tid):
    for b in d['branches']:
        for t in b['topics']:
            if t['id'] == tid: return t
    raise KeyError(tid)
def B(bid): return next(b for b in d['branches'] if b['id'] == bid)

def O(c, s): return {'capability': c, 'standard': s}
def F(title, year, kind, summary, sources): return {'title': title, 'year': year, 'kind': kind, 'summary': summary, 'sources': sources}

OUT = {
 'fnd.math.linear': [('矩阵分解与数值稳定', '能推导谱定理、SVD 与 Eckart–Young，并用条件数解释最小二乘/PCA 的数值行为。'), ('张量与矩阵微积分', '能写出 VJP/JVP、批量矩阵乘与注意力中的张量形状变化，并检查维度与内存布局。')],
 'fnd.math.calculus': [('多元微分与极值', '能推导梯度、Hessian、泰勒展开与无约束/约束最优性条件，并说明约束规范等假设。'), ('优化几何直觉', '能把梯度下降、牛顿法与 KKT 对偶联系到凸性、条件数与实际学习问题。')],
 'fnd.math.probability': [('概率建模与推断', '能选择合适分布族、推导共轭更新与 MLE/MAP，并区分估计量性质与假设。'), ('极限定理与随机过程', '能使用 LLN/CLT、集中不等式与马尔可夫链混合解释采样与统计误差。')],
 'fnd.math.information': [('熵与散度计算', '能推导熵、KL、互信息、交叉熵与 perplexity 的关系，并识别底数与 Markov 条件。'), ('信息几何与变分目标', '能解释最大熵/指数族、ELBO、率失真与 Fisher 几何如何连接损失与表示。')],
 'fnd.math.discrete': [('结构与计数证明', '能用集合、逻辑、组合计数与归纳法给出严格证明与复杂度界。'), ('图与组合算法分析', '能形式化图问题，区分最短路/生成树/匹配/流的适用条件与 NP 完全边界。')],
 'fnd.math.highdim': [('高维集中与谱分析', '能使用亚高斯/亚指数、Hoeffding/Bernstein/McDiarmid 与随机矩阵谱解释高维现象。'), ('降维与高维回归', '能解释 JL 引理、随机投影与插值阈值/双下降的几何机制及适用条件。')],
 'fnd.ml.learning': [('泛化界与假设判断', '能区分 VC/Rademacher/稳定性/PAC-Bayes 界及其假设，并说明它们何时空洞。'), ('过参数化现象分析', '能解释双下降、插值与最小范数解，并把机制问题交给深度学习理论。')],
 'fnd.ml.optimization': [('收敛与噪声分析', '能推导 GD/SGD/动量/Adam 的更新与收敛条件，解释批量、学习率与条件数。'), ('大规模优化器比较', '能比较二阶/预条件/符号方法与 AdamW 的内存、通信、稳定性和证据边界。')],
 'fnd.ml.classical': [('经典模型推导', '能推导线性/逻辑回归、SVM 对偶、树集成与 HMM/CRF 的目标与假设。'), ('模型选择与适用边界', '能根据数据规模、特征类型与可解释性选择经典模型并诊断过拟合/欠拟合。')],
 'fnd.ml.representation': [('自监督目标设计', '能解释对比、掩码、自回归目标的原理、坍塌风险与评估方法。'), ('表示性质评估', '能用线性探测、对齐/均匀性与数据增强消融诊断表示质量。')],
 'fnd.ml.statistics': [('评估与不确定性', '能选择交叉验证/重采样方案并给出置信区间、效应量与多重比较校正。'), ('指标与校准', '能解释 ROC/PR、F1、Brier/ECE 的差异并设计代价敏感评估。')],
 'fnd.ml.bayes': [('后验计算与近似', '能推导共轭更新、MCMC 与 ELBO，并比较 VI/MCMC 的近似方向与代价。'), ('不确定性建模', '能区分认知/偶然不确定性，解释 GP/BNN/MC Dropout/深度集成的校准与边界。')],
 'fnd.ml.causal': [('因果识别', '能写出因果图、潜在结果与识别假设，使用后门/前门/工具变量判断可识别性。'), ('效应估计与发现', '能选择元学习器/DML/因果森林估计 ATE/CATE，并识别因果发现的假设边界。')],
 'fnd.ml.shift': [('偏移诊断与校正', '能区分协变量/标签/概念/子群偏移并选择密度比、领域适应或不变学习方法。'), ('OOD 与长尾评估', '能设计 OOD 检测、选择性预测与长尾/子群评估，解释覆盖-风险与校准权衡。')],
 'fnd.dl.neural': [('反向传播与梯度流', '能推导计算图 VJP、初始化方差保持与残差梯度路径，诊断梯度消失/爆炸。'), ('损失与输出设计', '能解释 softmax/log-sum-exp、交叉熵/MSE、类别不平衡与校准对训练的影响。')],
 'fnd.dl.architecture': [('架构归纳偏置', '能比较 CNN/RNN/注意力/GNN/SSM 的局部性、等变性、并行性与数据需求。'), ('归一化与正则化', '能解释 BN/LN/RMSNorm、Dropout、权重衰减与数据增强的机制和边界。')],
 'fnd.dl.generative': [('生成模型家族', '能比较自回归、VAE、GAN、归一化流与能量模型的似然、训练稳定性与样本质量。'), ('目标函数推导', '能推导 ELBO、GAN 最优判别器、变量替换与对比散度并说明假设。')],
 'fnd.dl.training': [('训练诊断', '能用小批量过拟合、损失/梯度范数曲线与消融实验定位实现或优化问题。'), ('稳定扩展', '能解释学习率调度、混合精度/损失缩放、梯度裁剪与批大小缩放的适用条件。')],
 'fnd.dl.pytorch': [('自动微分机制', '能解释动态图、叶子张量、梯度累积、VJP 与推理模式。'), ('高效训练实现', '能说明 AMP、DataLoader、torch.compile、检查点与最小 GPT 的工程机制。')],
 'fnd.dl.diffusion': [('扩散目标推导', '能推导 DDPM ELBO、简化噪声损失与 score/去噪分数匹配的等价关系。'), ('采样与条件生成', '能比较 DDIM/高阶采样/蒸馏/CFG/流匹配的步数、质量与多样性权衡。')],
 'fnd.dl.theory': [('逼近与 NTK', '能区分万能逼近、深度分离与 NTK/惰性假设，并解释特征学习为何超出 NTK。'), ('泛化现象解释', '能用良性过拟合、双下降与 grokking 讨论过参数化下的泛化机制与争议。')],
 'fnd.dl.gnn': [('消息传递与表达力', '能用 WL 测试解释 GNN 的表达上界以及过平滑/过挤压的成因。'), ('图架构与几何先验', '能比较 GCN/GAT/图 Transformer 与等变几何网络的设计取舍。')],
 'fnd.nlp.lm': [('序列概率建模', '能推导 n-gram 平滑、HMM/Viterbi、CRF 与神经语言模型目标。'), ('困惑度与解码', '能计算并解释困惑度、回退/插值、束搜索与标注约束。')],
 'fnd.nlp.words': [('分布语义与词向量', '能推导 PMI/SVD、Word2vec 负采样与 GloVe 目标，并评价静态嵌入局限。'), ('子词与上下文表示', '能解释 fastText/BPE/子词正则化，以及从静态到上下文表示的转变。')],
 'fnd.nlp.seq2seq': [('循环网络与 BPTT', '能推导 RNN/LSTM/GRU 的梯度路径、门控机制与梯度消失/爆炸。'), ('编码器—解码器与注意力', '能推导 Seq2Seq 注意力对齐、教师强制、暴露偏差与 beam search。')],
 'fnd.nlp.tasks': [('任务形式化', '能把分类、标注、句法、问答、翻译与摘要写成明确输入输出与标签体系。'), ('评估指标诊断', '能使用并批判 BLEU/ROUGE/EM/F1，识别基准饱和、污染与人工评估角色。')],
 'fnd.nlp.linguistics': [('语言结构与歧义', '能解释音系/形态/句法/语义/语用层级与歧义消解的证据类型。'), ('语料与公平性', '能评价标注规范、一致性、低资源语言与数据偏差对模型的影响。')],
 'fnd.nlp.textclass': [('文本特征与检索', '能推导 TF-IDF/BM25、设计倒排索引并解释稀疏与稠密检索的互补。'), ('经典分类与主题模型', '能比较 NB/逻辑回归/SVM 与 LSA/pLSA/LDA 的假设、代价与评估。')],
 'fnd.nlp.formal': [('形式文法与自动机', '能把正则/CFG 语言与 DFA/NFA/PDA 对应，并解释乔姆斯基层级。'), ('句法与语义分析', '能运行 CKY/Viterbi/inside 推导并解释依存语法与组合语义。')],
 'fnd.eng.python': [('可复现工程', '能组织隔离环境、锁定依赖、编写测试与类型检查并记录实验。'), ('Python 并发与性能', '能解释 GIL/free-threaded、容器复杂度与向量化边界并定位性能瓶颈。')],
 'fnd.eng.algorithms': [('复杂度与结构选择', '能分析摊还/最坏/期望复杂度，并选择数组、哈希、树、堆或概率结构。'), ('图与动态规划', '能实现/分析 BFS/DFS/Dijkstra/最小生成树/最大流与 DP 状态设计。')],
 'fnd.eng.os': [('进程、内存与并发', '能解释虚拟内存/页表/TLB/缺页、调度、锁/原子与内存模型。'), ('持久化与隔离', '能解释 fsync/mmap、容器 namespaces/cgroups/seccomp 的语义与边界。')],
 'fnd.eng.networks': [('网络与协议语义', '能解释 HTTP/1.1-3、TCP、TLS 1.3、RPC 的超时/重试与幂等。'), ('存储与一致性', '能区分事务隔离级别、WAL/缓存、复制/共识与线性一致读。')],
 'fnd.eng.hpc': [('浮点与误差', '能分析舍入、灾难性抵消、条件数与混合精度对训练/推理的影响。'), ('性能建模', '能用缓存/带宽、BLAS 分块与 Roofline 定位计算/访存/通信瓶颈。')],
}

FRONTIER = {
 'fnd.math.linear': [F('低秩结构与谱方法在大模型中的复兴', 2026, '会议/预印本', '谱曲线、随机矩阵与低秩适配把经典 SVD 推向大模型权重分析与参数高效微调。', ['free-decompression-2026', 'ng-lora-2026'])],
 'fnd.math.calculus': [F('损失景观、层线性模型与优化动力学', 2025, '预印本/会议', '从非凸几何、层线性近似与边缘稳定性重新理解梯度下降的隐式偏置。', ['li-2018-loss-landscape', 'layerwise-linear-2025'])],
 'fnd.math.probability': [F('扩散前向过程与马尔可夫链的非渐近界', 2024, '同行评议/预印本', '有限样本 TV 界、矩阵鞅浓度与不依赖混合时间的马尔可夫链估计，把渐近理论推进到可计算保证。', ['bresar-mijatovic-2024', 'peng-matrix-concentration-2025', 'bensimon-mixing-2026'])],
 'fnd.math.information': [F('Fisher 几何与自然梯度', 2026, '会议/预印本', '用 Fisher 度量做激活 steering 与 LoRA 的闭式自然梯度初始化，探索参数化不变优化。', ['fishback-2026', 'ng-lora-2026', 'amari-1998-ng'])],
 'fnd.math.highdim': [F('随机矩阵谱进入大模型分析', 2026, '会议/预印本', '谱边、自由概率与渐近理论被用于分析上下文学习、灾难性遗忘与权重谱，推动可检验的高维预测。', ['takanami-pehlevan-2026', 'free-decompression-2026', 'kallel-forgetting-2026']), F('一般分布下的良性过拟合', 2026, '预印本', '超越线性/高斯设定，研究一般范数与分布下的插值与泛化。', ['benign-overfit-general-2026'])],
 'fnd.ml.learning': [F('PAC-Bayes 与大模型的非空洞界', 2024, '综述/预印本', '从友好教程到 LLM 评估的紧 PAC-Bayes 界，尝试把先验/后验复杂度与实际泛化对齐。', ['alquier-2024-pacbayes', 'lamb-2026-pacbayes-llm-judges']), F('grokking 与惰性—丰富训练转变', 2024, '会议', '把延迟泛化解释为从惰性核区域到特征学习区域的转变。', ['grokking-lazy-2024'])],
 'fnd.ml.optimization': [F('大规模二阶预条件与 LLM 优化器', 2025, '会议/预印本', 'Muon、GaLore 等内存友好/正交化方法在大规模训练中报告收益，但与 AdamW 的公平比较和理论保证仍存争议。', ['liu-2025-muon', 'zhao-2024-galore', 'lion-2023'])],
 'fnd.ml.classical': [F('经典模型在基础模型时代的定位', 2026, '预印本', '在同一文本分类任务上比较经典 ML、现代编码器与少样本 LLM，重新审视经典基线的价值。', ['nlp-textclass-llm-2026'])],
 'fnd.ml.representation': [F('表示几何、激活 steering 与低秩适配', 2026, '会议/预印本', '用 Fisher/几何分析表示空间与激活干预，连接表示学习与可控生成。', ['fishback-2026', 'ng-lora-2026'])],
 'fnd.ml.statistics': [F('评估误差棒与可信不确定性', 2024, '预印本/综述', '为 LLM 评估加入统计误差棒，并系统比较不确定性量化方法。', ['errorbars-2024', 'uncertainty-uq-2026'])],
 'fnd.ml.bayes': [F('语义熵、校准与可信不确定性', 2024, '同行评议/预印本', '语义熵用于检测幻觉，新综述比较贝叶斯/集成/拉普拉斯等不确定性方法。', ['farquhar-2024-semantic-entropy', 'uncertainty-uq-2026'])],
 'fnd.ml.causal': [F('因果方法用于 LLM 开发与评估', 2026, '预印本', '因果推断被用于数据配比、评估与潜在世界建模，因果 RL 综述连接序贯决策。', ['frauen-2026-causal-llm', 'zheng-2026-dsreg', 'causal-rl-survey-2025'])],
 'fnd.ml.shift': [F('从经典到基础模型的分布偏移统一视角', 2026, '预印本综述', '统一偏移术语、检测与适应方法，讨论基础模型时代的评估与部署挑战。', ['khan-2026-shift-survey'])],
 'fnd.dl.neural': [F('梯度流、层线性模型与模加法机制', 2026, '预印本', '用层线性近似、Fourier 特征与动力学分析反向传播训练中的特征出现。', ['layerwise-linear-2025', 'modular-grokking-2026'])],
 'fnd.dl.architecture': [F('状态空间模型与混合序列架构', 2024, '会议/预印本', 'Mamba-2 的结构化对偶与 Jamba 的 Transformer-Mamba 混合展示线性时间序列建模的工程取舍。', ['mamba2-2024', 'jamba-2024'])],
 'fnd.dl.generative': [F('生成路线与连续流/能量的统一', 2024, '预印本/经典', '流匹配指南、能量模型与现代 Hopfield 把生成、score 与注意力联系在同一几何视角下。', ['flow-matching-guide-2024', 'du-2019-ebm', 'ramsauer-2020-hopfield'])],
 'fnd.dl.training': [F('低精度训练与缩放律', 2024, '同行评议', '精度作为可预测变量进入缩放律，混合精度、损失缩放与数值稳定性成为规模训练核心。', ['precision-scaling-2024', 'pytorch-amp'])],
 'fnd.dl.pytorch': [F('编译、自动微分与性能工程', 2025, '官方文档', 'torch.compile、autograd 与 AMP 把动态图逐步编译为高效内核，同时保留可调试性边界。', ['pytorch-compile', 'pytorch-autograd'])],
 'fnd.dl.diffusion': [F('扩散/流匹配的几何与测度统一', 2026, '预印本综述', '从 SDE/ODE、概率路径与测度论统一扩散、score 与流匹配，梳理采样器与理论边界。', ['mirafzali-2026-diffusion-survey', 'unified-diffusion-view-2026', 'flow-matching-guide-2024'])],
 'fnd.dl.theory': [F('Grokking、特征学习与动力学理论', 2024, '会议/预印本', '从惰性到丰富训练、层线性模型与模加法机制，推进对延迟泛化与特征出现的研究。', ['grokking-lazy-2024', 'layerwise-linear-2025', 'modular-grokking-2026'])],
 'fnd.dl.gnn': [F('高阶图 Transformer 与全局读出表达力', 2024, '会议/预印本', '研究高阶图 Transformer 的设计空间、全局读出对 GNN 表达力的提升，以及 GNN 与模态逻辑的联系。', ['higher-order-graph-transformer-2024', 'gnn-global-readout-2026', 'gnn-modal-logic-2026'])],
 'fnd.nlp.lm': [F('神经模型与形式语言的边界', 2026, '预印本', '用形式语言层级系统测试网络的可计算能力，反思 n-gram/神经语言模型的表达边界。', ['formal-lang-bench-2026', 'bengio-2003'])],
 'fnd.nlp.words': [F('从静态词向量到上下文与子词表示', 2025, '课程', '子词、fastText 与上下文表示继续影响多语言分词与表示评估。', ['cs224n', 'fasttext-2016', 'bengio-2003'])],
 'fnd.nlp.seq2seq': [F('线性时间序列架构与注意力对偶', 2024, '会议', '状态空间/线性注意力与 Seq2Seq 注意力在长程依赖和并行性上形成新的对照。', ['s4-2021', 'mamba-2023', 'mamba2-2024'])],
 'fnd.nlp.tasks': [F('评估的可信度：误差棒与动态基准', 2024, '预印本/基准', '统计误差棒、动态基准与污染控制成为任务评估的必要组成。', ['errorbars-2024', 'livebench-2024'])],
 'fnd.nlp.linguistics': [F('类型学、依存树库与多语言覆盖', 2024, '项目/资源', 'Universal Dependencies 与 WALS 继续为多语言句法、类型学与低资源评估提供基础数据。', ['ud', 'wals'])],
 'fnd.nlp.textclass': [F('经典文本分类与少样本 LLM 的对照', 2026, '预印本', '在共享任务中比较经典 ML、现代编码器与少样本 LLM，提示经典强基线与成本考量仍重要。', ['nlp-textclass-llm-2026', 'bm25-2009'])],
 'fnd.nlp.formal': [F('神经网络的乔姆斯基层级基准', 2026, '预印本', '系统评测网络在不同形式语言类别上的学习与泛化，连接形式语言理论与深度学习。', ['formal-lang-bench-2026'])],
 'fnd.eng.python': [F('自由线程 Python 与官方支持状态', 2025, '标准/PEP', 'PEP 779 与 Python 自由线程文档明确无 GIL 构建的支持状态、迁移与兼容约束。', ['pep779-2025', 'python-free-threading-docs'])],
 'fnd.eng.algorithms': [F('IO 感知与缓存友好的算法分析', 2024, '预印本', 'FlashAttention 的图示分析把算法复杂度与内存层次/IO 结合，推动性能感知算法设计。', ['flash-attention-napkin-2024', 'mit-6172'])],
 'fnd.eng.os': [F('容器隔离与 Agent 沙箱安全', 2026, '预印本/手册', 'namespaces/cgroups/seccomp 的隔离原语与 Agent 代码执行沙箱的安全边界成为新焦点。', ['ai-code-sandboxes-2026', 'shielded-containers-2026', 'linux-namespaces'])],
 'fnd.eng.networks': [F('HTTP/3、TLS 1.3 与流式 RPC', 2022, '标准', 'QUIC、TLS 1.3 与 gRPC streaming 成为大模型 API 的低延迟传输基础。', ['rfc9113-http2', 'rfc9114-http3', 'rfc8446-tls13', 'grpc-docs'])],
 'fnd.eng.hpc': [F('确定性推理与内存墙', 2026, '预印本', 'SamePath 讨论跨 GPU 全栈确定性推理，KV Cache 被视作新的内存墙，IO 感知算子持续演进。', ['samepath-2026', 'kv-cache-memory-wall-2026', 'flash-attention-napkin-2024'])],
}

for tid, outs in OUT.items():
    T(tid)['outcomes'] = [O(c, s) for c, s in outs]
for tid, items in FRONTIER.items():
    T(tid)['frontier'] = items

# branch-level six-dimension data
BOUT = {
 'fnd.math': [
   O('严格推导与假设检验', '能独立完成 SVD、KKT、集中不等式、KL 链式法则等关键推导，并指出每一步依赖的假设。'),
   O('高维与谱直觉', '能用集中不等式、随机矩阵与高维几何解释泛化、谱现象与维度灾难，不把渐近结论外推到有限维。'),
   O('信息、概率与统计建模', '能区分熵/互信息/KL、估计量与检验，并把它们用于损失、困惑度、不确定性与评估。'),
   O('离散与计算结构', '能用图、组合、逻辑与形式化工具表达问题，并判断复杂度与可计算性边界。'),
 ],
 'fnd.ml': [
   O('泛化与容量判断', '能区分 VC/Rademacher/稳定性/PAC-Bayes 界及双下降现象，说明其适用条件与空洞风险。'),
   O('优化算法分析', '能推导 GD/SGD/动量/Adam 与预条件方法，解释收敛、方差、条件数与大规模优化权衡。'),
   O('统计评估与因果推断', '能设计带置信区间、多重比较校正的评估，并区分相关预测与因果干预的识别假设。'),
   O('不确定性、偏移与鲁棒性', '能选择贝叶斯/MCMC/VI/GP 或偏移校正/OOD/长尾方法，并评估校准与子群风险。'),
 ],
 'fnd.dl': [
   O('反向传播与可训练性', '能推导 VJP、初始化方差保持与残差梯度路径，诊断梯度消失/爆炸与训练故障。'),
   O('架构与归纳偏置', '能比较 CNN/RNN/注意力/GNN/SSM 的局部性、等变性、并行性与数据需求。'),
   O('生成建模与采样', '能区分自回归/VAE/GAN/流/能量/扩散的目标函数、训练稳定性与评估方法。'),
   O('理论边界判断', '能用逼近、NTK/特征学习、损失景观与双下降/grokking 讨论理论结论的适用范围。'),
 ],
 'fnd.nlp': [
   O('序列概率建模', '能推导 n-gram 平滑、HMM/Viterbi、CRF、神经语言模型与 Seq2Seq 注意力。'),
   O('表示、子词与语义', '能评价分布语义、Word2vec/GloVe/fastText、子词与上下文表示的性质与局限。'),
   O('形式语言与句法语义', '能把正则/CFG/依存/CCG 与自动机、CKY/PCFG、组合语义对应并分析复杂度。'),
   O('任务评估与数据', '能设计任务形式化、指标与人类评估，识别基准污染、低资源与数据偏差问题。'),
 ],
 'fnd.eng': [
   O('复杂度与结构选择', '能分析摊还/最坏/期望复杂度，选择适合的数据结构、图算法或概率结构。'),
   O('内存、并发与持久化语义', '能解释虚拟内存/TLB/缺页、锁与内存模型、fsync/mmap 与容器隔离的边界。'),
   O('网络与分布式正确性', '能解释 HTTP/2-3、TLS 1.3、RPC 失败语义、事务隔离与共识/线性一致读。'),
   O('数值与性能建模', '能分析浮点误差、混合精度、缓存/BLAS 分块与 Roofline 瓶颈。'),
 ],
}
BFRONT = {
 'fnd.math': [
   F('随机矩阵理论进入大模型分析', 2026, '会议/预印本', '谱边、自由概率与高维渐近被用于分析上下文学习、灾难性遗忘与权重谱，推动可检验的高维预测。', ['takanami-pehlevan-2026', 'free-decompression-2026', 'kallel-forgetting-2026']),
   F('信息几何与自然梯度', 2026, '会议/预印本', 'Fisher 度量被用于激活 steering 与 LoRA 闭式自然梯度初始化，探索参数化不变优化。', ['fishback-2026', 'ng-lora-2026', 'amari-1998-ng']),
   F('扩散与马尔可夫过程的非渐近分析', 2024, '同行评议/预印本', '扩散前向过程的有限时间 TV 界、矩阵鞅浓度与不依赖混合时间的链估计给出可计算保证。', ['bresar-mijatovic-2024', 'peng-matrix-concentration-2025', 'bensimon-mixing-2026']),
   F('一般分布下的良性过拟合', 2026, '预印本', '超越线性/高斯设定研究插值与泛化，挑战经典容量直觉。', ['benign-overfit-general-2026', 'belkin-2019-double-descent-weak']),
 ],
 'fnd.ml': [
   F('语义熵与可信不确定性', 2024, '同行评议/预印本', '语义熵用于幻觉检测，新综述比较贝叶斯、集成与拉普拉斯等不确定性量化方法。', ['farquhar-2024-semantic-entropy', 'uncertainty-uq-2026']),
   F('PAC-Bayes 与大模型的非空洞界', 2024, '综述/预印本', '从 PAC-Bayes 教程到 LLM 评估的紧界，尝试把先验/后验复杂度与真实泛化对齐。', ['alquier-2024-pacbayes', 'lamb-2026-pacbayes-llm-judges']),
   F('分布偏移统一理论', 2026, '预印本综述', '统一经典与基础模型时代的偏移术语、检测与适应方法。', ['khan-2026-shift-survey']),
   F('因果机器学习与 LLM 评估', 2026, '预印本', '因果方法被用于数据配比、评估与潜在世界建模，因果 RL 综述连接序贯决策。', ['frauen-2026-causal-llm', 'zheng-2026-dsreg', 'causal-rl-survey-2025']),
   F('大规模优化器', 2025, '会议/预印本', 'Muon、GaLore 等内存友好/正交化方法挑战 AdamW，证据边界与公平比较仍受关注。', ['liu-2025-muon', 'zhao-2024-galore', 'lion-2023']),
 ],
 'fnd.dl': [
   F('扩散与流匹配的理论统一', 2026, '预印本综述', '从 SDE/ODE、概率路径与测度论统一扩散、score 与流匹配。', ['mirafzali-2026-diffusion-survey', 'unified-diffusion-view-2026', 'flow-matching-guide-2024']),
   F('Grokking 与惰性—丰富训练转变', 2024, '会议/预印本', '延迟泛化被解释为从惰性核区域到特征学习区域的转变，层线性模型与模加法机制提供可分析案例。', ['grokking-lazy-2024', 'layerwise-linear-2025', 'modular-grokking-2026']),
   F('高阶图 Transformer 与 GNN 表达力', 2024, '会议/预印本', '高阶图 Transformer、全局读出与模态逻辑刻画 GNN 的表达边界。', ['higher-order-graph-transformer-2024', 'gnn-global-readout-2026', 'gnn-modal-logic-2026']),
   F('状态空间模型与混合架构', 2024, '会议/预印本', 'Mamba-2 的结构化对偶与 Jamba 的混合堆叠展示线性时间序列建模的工程取舍。', ['mamba2-2024', 'jamba-2024']),
 ],
 'fnd.nlp': [
   F('神经模型与形式语言层级', 2026, '预印本', '用形式语言类别系统评测网络的可计算能力，连接形式语言理论与深度学习。', ['formal-lang-bench-2026']),
   F('经典文本分类与少样本 LLM', 2026, '预印本', '共享任务比较经典 ML、现代编码器与少样本 LLM，重新评估经典基线的价值。', ['nlp-textclass-llm-2026']),
   F('稀疏检索与稠密检索的互补', 2024, '工程博客/综述', 'BM25 仍是强基线，上下文检索与稠密表示推动混合检索发展。', ['bm25-2009', 'anthropic-contextual-retrieval']),
   F('评估可信度与动态基准', 2024, '预印本/基准', '统计误差棒、动态基准与污染控制成为任务评估的必要组成。', ['errorbars-2024', 'livebench-2024']),
 ],
 'fnd.eng': [
   F('全栈确定性推理与数值可复现', 2026, '预印本', 'SamePath 讨论跨 GPU 全栈确定性推理，IO 感知算子持续演进。', ['samepath-2026', 'flash-attention-napkin-2024']),
   F('KV Cache 与内存墙', 2026, '预印本', 'KV Cache 成为长上下文推理的主要内存瓶颈，推动容量/带宽优化。', ['kv-cache-memory-wall-2026']),
   F('容器隔离与 Agent 沙箱', 2026, '预印本/手册', 'namespaces/cgroups/seccomp 隔离原语与 Agent 代码执行沙箱的安全边界成为新焦点。', ['ai-code-sandboxes-2026', 'shielded-containers-2026']),
   F('自由线程 Python 与并发模型', 2025, '标准/PEP', 'PEP 779 明确无 GIL 构建的官方支持状态，影响并发、C 扩展与性能。', ['pep779-2025', 'python-free-threading-docs']),
 ],
}
for bid, outs in BOUT.items():
    B(bid)['outcomes'] = outs
for bid, items in BFRONT.items():
    B(bid)['frontier'] = items

json.dump(d, open(PATH, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
open(PATH, 'a').write('\n')
print('outcomes/frontier applied')

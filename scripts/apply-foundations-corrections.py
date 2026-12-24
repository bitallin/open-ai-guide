#!/usr/bin/env python3
"""Second-pass corrections and source mapping after research reports."""
import json

PATH = 'src/data/knowledge/domains/foundations.json'
data = json.load(open(PATH, encoding='utf-8'))


def B(bid): return next(b for b in data['branches'] if b['id'] == bid)
def T(tid):
    for b in data['branches']:
        for t in b['topics']:
            if t['id'] == tid: return t
    raise KeyError(tid)
def U(uid):
    for b in data['branches']:
        for t in b['topics']:
            for u in t['units']:
                if u['id'] == uid: return u
    raise KeyError(uid)


def add_sources(uid, sources):
    target = U(uid) if uid.count('.') >= 3 else T(uid)
    for s in sources:
        if s not in target['sources']:
            target['sources'].append(s)


# ---------------- math precision fixes
spaces = U('fnd.math.linear.spaces-norms')
spaces['summary'] = '向量空间定义线性组合与基，范数度量大小，内积赋予角度与正交性；矩阵/算子范数、核范数与对偶范数把这一几何推广到线性映射，半正定锥与 Loewner 序支撑优化与核方法。这些概念把样本、参数与梯度放进同一几何框架，是理解距离、投影与正则化的起点。'
spaces['keypoints'] = [
    'L1、L2 与无穷范数的定义与单位球几何差异',
    '内积、夹角与余弦相似度在表示学习中的用法',
    '半正定矩阵、正定条件、二次型与 Mahalanobis 距离',
    '谱/算子范数、核范数、Frobenius 范数及其对偶关系',
    '正交基、Gram–Schmidt、子空间投影与半正定锥',
]
spaces['sources'] = list(dict.fromkeys(spaces['sources'] + ['strang-la', 'trefethen-bau']))

dist = U('fnd.math.probability.distributions')
dist['summary'] = '随机变量把试验结果映射为数值，分布描述取值的概率规律，期望方差与协方差刻画位置、离散度和线性关联。常见分布族（含 Beta、Dirichlet、Student-t、Laplace）与指数族为建模提供统一参数形式；协方差矩阵半正定，满秩时才正定。'
dist['keypoints'] = [
    'PMF、PDF、CDF 与期望、方差、协方差的定义',
    '伯努利、类别（categorical）、高斯、泊松、Beta/Dirichlet 与指数族',
    '边缘分布、条件分布与独立/条件独立',
    '协方差矩阵半正定；满秩/非退化时正定；相关性与高斯变换',
    '指数族的充分统计量、对数配分函数与自然参数',
]
conc = U('fnd.math.probability.concentration')
conc['summary'] = '本单元覆盖经典极限定理与标量浓度：大数定律保证样本均值收敛，中心极限定理给出渐近高斯波动，Markov/Chebyshev/Hoeffding/Chernoff 对独立有界和给出有限样本尾界。子高斯/次指数、矩阵浓度与高维几何在“高维概率与随机矩阵”主题展开，测度集中与维度灾难是不同现象。'
conc['keypoints'] = [
    '弱/强大数定律与依概率/几乎必然/依分布收敛',
    '中心极限定理与样本均值方差 1/n 缩放',
    'Markov、Chebyshev、Hoeffding 与 Chernoff 标量界',
    '经典界的假设、常数与有限样本紧性',
    '与高维/矩阵浓度的边界：维度无关与矩阵尾界见 fnd.math.highdim',
]
div = U('fnd.math.information.divergences')
div['keypoints'] = [
    'KL(p||q)=Σ p log(p/q) 及其非对称、非负性；KL 链式法则',
    '互信息 I(X;Y)=H(X)-H(X|Y) 与数据处理不等式的 Markov 链条件',
    'JS 散度使用混合分布 M=(p+q)/2 定义，不是 KL 的平均',
    'f-散度、Rényi 散度与 Wasserstein 距离的对比',
    '变分表示与 KL 应用示例（ELBO 推导见变分推断与生成模型）',
]
ent = U('fnd.math.information.entropy-coding')
ent['keypoints'] = [
    'H(X)=−Σ p(x) log p(x) 与比特/奈特单位；微分熵可为负',
    '联合熵、条件熵与链式法则 H(X,Y)=H(X)+H(Y|X)',
    '前缀码、Kraft 不等式与 Shannon 编码下界（二元/D 元）',
    '交叉熵 H(p,q) 作为平均编码长度与 NLL 损失',
    'perplexity 的底数：2^H（比特）或 exp(H_nat)',
]
rd = U('fnd.math.information.rate-distortion')
rd['keypoints'] = [
    '率失真函数 R(D) 与率失真曲线的含义',
    '数据处理不等式 I(X;Z)≤I(X;Y)，需 Markov 链 X→Y→Z',
    '互信息上界、压缩视角与泛化界的启发式联系',
    '困惑度/ bits-per-token 的底数换算',
]
lsp = U('fnd.math.linear.least-squares-pca')
lsp['summary'] = '最小二乘与 PCA 分别从回归和降维两个方向展示矩阵分解的威力：前者通过伪逆/QR/SVD 求解超定方程，后者提取协方差主轴；岭回归与白化进一步处理病态与特征相关。注意力矩阵的行随机与低秩倾向属于经验现象，需结合具体架构分析。'
lsp['keypoints'] = [
    '正规方程与用 QR/SVD/伪逆稳定求解最小二乘',
    '岭回归、白化与奇异值截断对病态的改善',
    'PCA 作为中心化数据协方差矩阵的谱分解',
    '数据缩放、主成分个数与重构误差的权衡',
    '注意力权重矩阵的行随机结构；低秩倾向是经验性、依赖架构的现象',
]
calc_constrained = U('fnd.math.calculus.constrained')
calc_constrained['keypoints'] = [
    '等式约束的拉格朗日函数与梯度条件',
    'KKT 条件：平稳性、原始可行、对偶可行与互补松弛',
    '约束规范（LICQ/线性约束等）、Slater 条件与强对偶',
    '对偶函数、弱对偶、对偶间隙与敏感性',
    '约束形式在 SVM 与 L2 正则化中的对应',
]
est = U('fnd.math.probability.estimation')
est['keypoints'] = [
    '对数似然、得分函数与 MLE 求解',
    '偏差-方差分解与估计量的一致性、渐近正态性',
    'MAP 与 L2/L1 正则的等价关系（高斯/Laplace 先验与尺度条件）',
    'Fisher 信息、Cramér–Rao 下界与有效估计',
    'M-估计、影响函数与稳健估计的边界',
]

# split highdim projection into projection + regression
hd = T('fnd.math.highdim')
proj = U('fnd.math.highdim.projection')
proj['title'] = '随机投影、Johnson–Lindenstrauss 引理与素描'
proj['summary'] = '随机线性映射以高概率近似保持有限点集的欧氏距离，Johnson–Lindenstrauss 引理把维数压到 O(log n/ε²)；子空间嵌入、矩阵素描与随机特征把这一思想用于近似线性代数、核方法与流式算法。'
proj['keypoints'] = [
    'JL 引理与随机高斯/稀疏投影的证明',
    '子空间嵌入、矩阵素描与近似线性代数',
    '随机特征、核近似与流式计算',
    '随机投影的失真-维数权衡与失效条件',
    '与确定性 SVD/PCA 的分界：近似与概率保证',
]
proj['sources'] = list(dict.fromkeys(proj['sources'] + ['vershynin-hdp', 'wainwright-hd', 'jl-1984', 'woodruff-sketching', 'blum-fods']))
reg = {
    'id': 'fnd.math.highdim.regression', 'title': '高维回归、稀疏恢复与相变',
    'summary': '高维回归中最小二乘、岭回归与插值解的行为由样本-维度比、协方差谱和噪声结构共同决定；稀疏性与压缩感知在 p≫n 下给出可恢复条件与 minimax 速率，双下降与良性过拟合则揭示插值阈值的几何机制。',
    'keypoints': ['高维最小二乘/岭回归的偏差-方差与风险', '样本-维度比、插值阈值与双下降', '稀疏性、Lasso 与压缩感知恢复条件', '受限特征值、minimax 下界与 log p/n 速率', '良性过拟合、协方差谱与样本复杂度相变'],
    'sources': ['wainwright-hd', 'belkin-2019-double-descent-weak', 'benign-overfit-general-2026', 'blum-fods'],
}
idx = next(i for i, x in enumerate(hd['units']) if x['id'] == 'fnd.math.highdim.projection')
hd['units'].insert(idx + 1, reg)
hd['units'] = [x for x in hd['units'] if x['id'] != 'fnd.math.highdim.projection' or True]
# update containment of concern: earlier summary said projection includes regression; fix
hd['summary'] = '高维概率研究维数随样本增长时的集中、极限与谱现象：Hoeffding/McDiarmid/Bernstein 等不等式给出有限样本尾界，高维球面几何解释维度灾难与集中悖论，随机矩阵刻画经验协方差与核矩阵谱，随机投影与 Johnson–Lindenstrauss 引理支撑降维与素描，高维回归与稀疏恢复揭示插值阈值与相变。'
hd['related'] = ['fnd.ml.learning', 'fnd.ml.statistics', 'fnd.math.information', 'fnd.ml.optimization', 'fnd.dl.theory', 'core.arch.theory']
hd['units'][0]['title'] = '高维集中不等式与矩阵尾界'
# enrich highdim unit sources
add_sources('fnd.math.highdim.concentration', ['tropp-matrix-concentration', 'peng-matrix-concentration-2025'])
add_sources('fnd.math.highdim.geometry', ['blum-fods'])
add_sources('fnd.math.highdim.random-matrix', ['tao-rmt', 'couillet-liao-rmm', 'marchenko-pastur-1967', 'kallel-forgetting-2026'])
add_sources('fnd.math.highdim', ['takanami-pehlevan-2026'])

# added units sources enrichment
add_sources('fnd.math.linear.tensor-ops', ['kolda-bader-2009', 'hillar-lim-2013', 'oseledets-tt-2011'])
add_sources('fnd.math.probability.stochastic', ['levin-mixing-2017', 'norris-markov-1997', 'karatzas-shreve-1991', 'bresar-mijatovic-2024', 'bensimon-mixing-2026'])
add_sources('fnd.math.information.geometry', ['amari-nagaoka-2000', 'amari-1998-ng', 'martens-2020-natural-gradient', 'ng-lora-2026', 'fishback-2026'])

# ---------------- engineering corrections
pycore = U('fnd.eng.python.python-core')
pycore['summary'] = 'Python 的对象模型、可变别名与迭代协议影响正确性；容器操作的均摊复杂度与解释器开销影响性能。默认 CPython 构建的 GIL 序列化字节码执行但不保证用户不变量与复合操作原子性，Python 3.13/3.14 提供可选 free-threaded 构建，C 扩展需声明 GIL 依赖。'
pycore['keypoints'] = [
    '可变对象的别名、浅拷贝与深拷贝',
    '生成器、迭代协议与惰性求值',
    'list/dict/set 的摊还复杂度',
    '默认 GIL 构建、自由线程构建（PEP 703/779）与 C 扩展声明',
    '解释器开销与 NumPy 向量化边界',
]
pycore['sources'] = list(dict.fromkeys(pycore['sources'] + ['pep779-2025', 'python-free-threading-docs']))

env = U('fnd.eng.python.env-deps')
env['keypoints'] = [
    '虚拟环境、解释器版本与隔离',
    'pyproject.toml（PEP 517/518/621）、依赖声明与锁文件哈希固定',
    'CUDA/cuDNN/驱动、系统库与构建依赖指纹',
    '项目布局、模块导入与入口点',
    '配置、环境变量与密钥管理边界',
]
env['sources'] = list(dict.fromkeys(env['sources'] + ['python-tut', 'numpy-docs']))

testing = U('fnd.eng.python.testing')
testing['keypoints'] = [
    '单元测试的结构、断言语义与边界样例',
    'pytest fixture 作用域与参数化',
    '属性测试、随机生成与最小反例收缩',
    '浮点容差（绝对/相对误差、ULP）与数值回归测试',
    'GPU 标记、慢测试分层、mock 与 CI 执行',
]
exp = U('fnd.eng.python.experiment-repro')
exp['keypoints'] = [
    'Git 快照模型、提交/引用更新与代码审查',
    '实验配置、种子、数据版本、容器镜像 digest 与结果归档',
    '代码/数据/配置/环境/指标/产物的绑定与实验追踪',
    'GPU 非确定性来源（归约顺序、原子加、cuDNN benchmark）',
    '可复现清单、从检查点恢复与硬件指纹',
]
exp['summary'] = 'Git 以快照与不可变对象模型记录代码演化；实验追踪系统记录参数、指标、产物与环境。两者结合代码哈希、数据版本、容器 digest、随机种子与硬件指纹，才能把一次结果追溯到可复现的运行；研究设计层面的统计复现见 ev.res 领域。'
q = U('fnd.eng.python.quality-types')
q['keypoints'] = [
    '类型提示、泛型、Protocol 与 mypy 严格模式',
    'Ruff 规则集、自动修复与格式化',
    'NumPy/PyTorch 类型 stub 与运行时 schema 校验',
    '未使用变量、可变默认参数等常见缺陷',
    'pre-commit/CI 质量门禁与增量迁移',
]

alg = T('fnd.eng.algorithms')
alg['summary'] = '算法与数据结构决定程序在时间、内存与 I/O 上的扩展性，也是理解优化器、索引与调度器的基础。本主题覆盖渐近复杂度、数组/哈希/树/堆、排序与分治、图算法与概率数据结构、动态规划，以及摊还分析与缓存友好的数据布局。'
asy = U('fnd.eng.algorithms.asymptotics')
asy['keypoints'] = [
    'O、Ω、Θ 的定义与最好/最坏/平均情况分析',
    '递归式与主定理的适用条件',
    '摊还分析（势能法）作为分析技术而非输入分布',
    'P、NP、NP-complete、NP-hard 与归约边界；P vs NP 开放',
    'RAM/字模型、位复杂度与随机算法的期望复杂度',
]
ds = U('fnd.eng.algorithms.data-structures')
ds['keypoints'] = [
    '动态数组扩容、摊还 O(1) 追加与连续布局',
    '哈希冲突、开放定址聚集、对抗性哈希与最坏情况',
    '二叉搜索树、平衡树、B 树与 B+ 树',
    '二叉堆、建堆 O(n) 与优先队列',
    '指针追逐、缓存行与内存布局对常数的影响',
]
sd = U('fnd.eng.algorithms.sorting-dp')
sd['keypoints'] = [
    '比较排序下界、计数/基数排序前提与 Timsort（自适应、稳定）',
    '快速排序、归并排序、堆排序的复杂度与稳定性',
    '分治策略、主定理与外部排序的多路归并',
    '最优子结构、状态定义、记忆化 vs 表格与空间压缩',
    '状态数×转移代价分析、伪多项式与 NP-hard 边界',
]
ga = U('fnd.eng.algorithms.graph-approximation')
ga['title'] = '图算法、图存储与概率数据结构'
ga['summary'] = '图遍历支撑拓扑排序与连通性，Dijkstra/Bellman-Ford 与最小生成树解决加权网络问题；邻接表/CSR/邻接矩阵的表示影响实际代价。布隆过滤器与局部敏感哈希用概率换空间与速度，是向量检索与去重的工程基础；近似算法比与 PTAS 属于算法设计拓展。'
ga['keypoints'] = [
    'BFS/DFS、拓扑排序、强连通分量与连通分量',
    'Dijkstra、Bellman–Ford、负权/负环与 A*',
    '最小生成树、并查集、最大流（Ford–Fulkerson/Dinic）',
    '邻接表/邻接矩阵/CSR 与缓存友好性',
    '布隆过滤器、LSH、HyperLogLog/Count-Min Sketch 与误报率',
]
ga['title'] = '图算法、图存储与概率数据结构'

os_t = T('fnd.eng.os')
pt = U('fnd.eng.os.processes-threads')
pt['keypoints'] = [
    '虚拟地址空间、进程隔离、fork/exec 与写时复制',
    '用户态/内核态、系统调用与中断；模式切换 vs 上下文切换',
    '线程共享内存、NPTL 1:1 模型与上下文切换成本',
    '调度策略：CFS 到 EEVDF、cgroup CPU 配额与亲和性/NUMA',
    '信号、并发模型与数据加载/服务并发的联系',
]
vm = U('fnd.eng.os.virtual-memory')
vm['keypoints'] = [
    '分页、多级页表与页表遍历（page walk）',
    'TLB 缓存地址翻译、TLB shootdown 与大页',
    '缺页类型：文件页、匿名页 swap、写时复制与零页',
    'overcommit/OOM、madvise 与 memory cgroup',
    '局部性、NUMA 与地址翻译对性能的影响（缓存层次见 fnd.eng.hpc.memory）',
]
vm['summary'] = '虚拟内存通过页表把虚拟地址翻译为物理帧，TLB 缓存翻译、多级页表节省空间但带来页表遍历；缺页处理按文件页、匿名页、写时复制等类型区分。地址翻译、大页、OOM 与 NUMA 共同决定内存访问代价，缓存层次与数据布局在数值计算与高性能计算基础中展开。'
cs = U('fnd.eng.os.concurrency-sync')
cs['keypoints'] = [
    '竞态条件、临界区与互斥锁',
    '条件变量、信号量、生产者-消费者与反压',
    '原子操作、CAS、内存序与 C++/CUDA 内存模型',
    '死锁四条件、活锁/饥饿、优先级反转与避免策略',
    'Python 默认 GIL 不保护用户不变量；复合操作非原子；free-threaded 与 asyncio 边界',
]
cs['summary'] = '并发共享状态需要同步：互斥锁保护临界区，条件变量等待事件，原子操作实现无锁计数。数据竞争、死锁与内存重排是正确性隐患；Python 的默认 GIL 只序列化字节码执行，不保证复合操作原子性或用户不变量，free-threaded 构建与事件循环提供不同并发模型。'
io = U('fnd.eng.os.io-fs-perf')
io['keypoints'] = [
    '页缓存、write-back、fsync/fdatasync 与设备缓存 flush',
    'inode、目录项、文件描述符与原子 rename/目录 fsync',
    'mmap 共享映射、缺页装入与 TLB shootdown 的反例',
    'O_DIRECT、epoll/io_uring 与异步 I/O',
    'strace/perf 采样、eBPF 与火焰图的定位及局限',
]
io['summary'] = '文件系统通过页缓存异步缓冲读写，write-back 不等于持久，fsync 的语义依赖设备缓存与 flush，创建/重命名后还需目录 fsync；mmap 把文件映射到地址空间减少拷贝但引入缺页与 TLB 代价。系统调用开销、页错误与缓存未命中需要采样剖析来定位。'
add_sources('fnd.eng.os.io-fs-perf', ['ostep', 'man-mmap'])

# networks corrections
nh = U('fnd.eng.networks.networking-http')
nh['summary'] = '网络协议分层把应用、传输、网络与链路职责分离。TCP 提供可靠字节流、拥塞控制与重传；HTTP/1.1、HTTP/2 多路复用与 HTTP/3（QUIC）演进应用语义，TLS 1.3 提供 1-RTT 握手与前向保密；流式 API（SSE/WebSocket/gRPC streaming）支撑 LLM 服务。'
nh['keypoints'] = [
    'OSI/TCP-IP 分层与封装；DNS/NAT',
    'TCP 三次握手、重传、CUBIC/BBR 拥塞控制',
    'HTTP/1.1 语义、HTTP/2 多路复用与 HTTP/3/QUIC',
    'TLS 1.3 握手、证书链与前向保密；0-RTT 重放风险',
    '连接池、超时/重试与 SSE/WebSocket/gRPC 流式接口',
]
nh['sources'] = list(dict.fromkeys(nh['sources'] + ['kurose-ross', 'rfc9113-http2', 'rfc9114-http3', 'rfc8446-tls13']))

db = U('fnd.eng.networks.db-index-tx')
db['keypoints'] = [
    '关系模型、键、范式与连接；nested loop/hash/sort-merge',
    'B+ 树索引、覆盖索引、统计信息与 EXPLAIN',
    'ACID、四种隔离级别与异常（lost update/write skew/phantom）',
    'PostgreSQL Repeatable Read 实为快照隔离，SSI 实现串行化',
    'MVCC 版本链、快照隔离与写冲突',
]
db['summary'] = '关系数据库用表与约束组织数据，B+ 树索引加速范围查询，查询优化器基于统计信息选择连接算法与顺序。事务通过 ACID 与锁/MVCC 隔离并发操作；ANSI 隔离级别与实际实现（如 PostgreSQL 的快照隔离与 SSI）并不一一对应，理解写偏斜、幻读与实现差异才是正确性关键。'
db['sources'] = list(dict.fromkeys(db['sources'] + ['postgres-isolation', 'postgres-mvcc']))

sw = U('fnd.eng.networks.storage-wal-cache')
sw['title'] = '存储布局、WAL 与缓存语义'
sw['summary'] = '存储引擎在 B+ 树与 LSM-tree/SSTable 之间权衡写放大与读延迟；WAL 先写日志再改页，检查点截断日志，redo/undo 与 fsync 决定崩溃恢复与持久性。应用缓存（cache-aside/write-through/write-behind）减少后端压力但引入失效与一致性难题；行存适事务、列存适分析。'
sw['keypoints'] = [
    '行存/列存、字典/RLE/bitpacking 与向量化执行',
    'B+ 树 vs LSM-tree/SSTable、compaction 与写放大',
    'WAL、redo/undo、检查点、fsync 与持久性边界',
    '应用缓存模式、TTL、失效、缓存击穿/雪崩',
    '副本复制延迟与读己之写（细节见复制与共识单元）',
]
sw['sources'] = list(dict.fromkeys(sw['sources'] + ['postgres-docs', 'sqlite-wal', 'sqlite-docs']))

rc = U('fnd.eng.networks.replication-consensus')
rc['summary'] = '复制提升可用性与读吞吐，但副本网络分区时需在一致性与可用性间选择。共识算法用多数派日志复制保证状态机复制，Raft 以领导者选举与日志匹配简化 Paxos；线性一致读需要 leader lease/ReadIndex 等协议，线性一致性（并发历史）与可串行化（事务）是不同概念，2PC、幂等与重试处理跨分区事务。'
rc['keypoints'] = [
    '主从/多主复制、数据分区与状态机复制',
    '线性一致性、顺序/因果/最终一致性、CAP 与 PACELC',
    'Raft 领导者选举、日志复制、安全性与线性一致读',
    'Paxos、FLP 不可能性、quorum 与 Byzantine 共识',
    '2PC/分布式事务、超时重试、幂等与 exactly-once 前提',
]
rc['sources'] = list(dict.fromkeys(rc['sources'] + ['paxos-simple', 'raft']))

# hpc rename and adjustments
hpc = T('fnd.eng.hpc')
hpc['title'] = '数值计算与性能基础'
hpc['summary'] = '模型的训练与推理最终落在浮点运算、内存层次与并行硬件上。本主题解释 IEEE 754 浮点与误差分析、数据布局与缓存友好性、BLAS/LAPACK 与向量化、Roofline 与并行性能建模，帮助定位数值不稳定与算力/带宽瓶颈；GPU 硬件与内核实现细节见系统领域。'
hpc['related'] = ['fnd.dl.training', 'fnd.dl.pytorch', 'fnd.eng.python', 'sys.hw.gpu', 'sys.hw.measure', 'sys.hw.kernels']
fl = U('fnd.eng.hpc.floating')
fl['keypoints'] = [
    'binary32/binary64 格式、精度与动态范围；次正规数、NaN/Inf',
    '舍入误差、单位舍入、ulp 与误差的 forward/backward 分析',
    '灾难性抵消、稳定性与条件数',
    '非结合性、归约顺序、并行误差与数值可复现性',
    'FP16/BF16/TF32/FP8 与混合精度、随机舍入与饱和语义',
]
fl['sources'] = list(dict.fromkeys(fl['sources'] + ['samepath-2026']))
mem = U('fnd.eng.hpc.memory')
mem['keypoints'] = [
    '寄存器、缓存、DRAM 与带宽/延迟层次',
    '空间/时间局部性、缓存行、伪共享与预取',
    '行/列主序、stride/padding、AoS/SoA 与转置代价',
    '分块、融合、数据复用与算术强度初步',
    '缓存受限 vs 带宽受限；NUMA 与访问代价',
]
mem['sources'] = list(dict.fromkeys(mem['sources'] + ['hennessy-patterson-2017', 'mit6172']))
blas = U('fnd.eng.hpc.blas')
blas['keypoints'] = [
    'SIMD/向量化与循环优化',
    'BLAS Level 1/2/3、访存模式与算术强度',
    '矩阵乘分块、打包、微内核与 Goto/BLIS 方法',
    'LAPACK 的 LU/QR/Cholesky/SVD、复杂度与稳定性',
    '线程级/块级并行分解与通信开销',
]
blas['sources'] = list(dict.fromkeys(blas['sources'] + ['blas-standard-2002', 'lapack-users-guide-1999']))
perf = U('fnd.eng.hpc.gpu-roofline')
perf['id'] = 'fnd.eng.hpc.perf-model'
perf['title'] = 'Roofline、算术强度与并行性能建模'
perf['summary'] = 'Roofline 模型以峰值算力和带宽上界估计 kernel 可达性能，算术强度决定受限于记忆还是计算；多级 Roofline 把缓存/HBM/网络纳入分析，Amdahl/Gustafson 与强/弱扩展刻画并行加速极限，GEMM、注意力与 decode 是典型计算/访存/通信受限案例。'
perf['keypoints'] = [
    'Roofline 公式、脊点（ridge point）与算术强度',
    '多级 Roofline：缓存、DRAM/HBM 与网络/通信',
    'Amdahl/Gustafson、强/弱扩展与加速比上界',
    'GPU 最小必要执行模型（SIMT、内存层次）作为案例',
    'GEMM/attention/decode 的计算/访存/通信受限分析',
]
perf['sources'] = list(dict.fromkeys(perf['sources'] + ['pmpp-4e', 'kv-cache-memory-wall-2026']))

# containers & rpc sources enrichment
add_sources('fnd.eng.os.containers', ['oci-image-spec', 'ai-code-sandboxes-2026', 'shielded-containers-2026'])
add_sources('fnd.eng.networks.rpc-messaging', ['kafka-paper-2011'])

json.dump(data, open(PATH, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
open(PATH, 'a').write('\n')
print('patched; topics', sum(len(b['topics']) for b in data['branches']), 'units', sum(len(t['units']) for b in data['branches'] for t in b['topics']))

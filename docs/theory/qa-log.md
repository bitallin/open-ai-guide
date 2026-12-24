# 基础理论领域质量验收记录（QA Log）

验收日期：2026-12-23。范围：`foundations` 领域 5 方向、34 主题、155 单元。验收分四级：单元 → 模块（主题）→ 方向 → 领域。本记录只记实际发现与修复，不用页面数量、字数或构建成功代替内容质量判断。

## 1. 验收标准

- **单元级**：frontmatter 与知识数据一致；问题动机、先修直觉、定义假设、推导、算法/复杂度、手算示例、对比、边界/误区、2024+ 前沿、自测与来源齐全；公式可渲染、示例可复算、来源可追溯；与相邻单元边界清晰。
- **模块级**：主题导论给出整体认知与单元分工，不机械拼接摘要；六维卡片完整；每个单元的要点被覆盖；先修/关联与数据一致。
- **方向级**：方向页知识树、九阶段演进、先修图层、学习路线、学习成果、研究前沿完整；无断层、无循环先修、无重复归属；岗位路径与跨领域链接真实可达。
- **领域级**：全部主题与单元存在且通过结构/事实审读；全站构建、内部链接、公式、搜索、导航、无障碍与窄屏验证通过；剩余缺口如实记录。

## 2. 结构性问题与修复记录

| 编号 | 阶段 | 发现 | 修复 | 状态 |
| --- | --- | --- | --- | --- |
| Q-001 | 架构 | `[unit].astro` 的 `getStaticPaths` 引用模块级 `prefixDomain` 导致构建报 `prefixDomain is not defined` | 在 `getStaticPaths` 内定义局部映射 | 已修复 |
| Q-002 | 架构 | 内容集合 entry 类型无 `render()` 方法声明，TS 检查报错 | 从 `astro:content` 导入 `render` 并在 `renderHandbook()` 包装 | 已修复 |
| Q-003 | 架构 | 自定义 `source:` 链接未知 ID 时静默生成坏链 | rehype 插件改为严格模式，构建期直接抛错 | 已修复 |
| Q-004 | 数据 | 扩展后出现 2 个校验错误（`rasmussen-williams-2006-gpml` 为 http、未知来源 `mit6172`）与 12 条未使用来源 | 修正 URL、替换为已有 `mit-6172`，将来源绑定到相关单元/主题并删除重复源 | 已修复 |
| Q-005 | 数据 | 重复来源 `song-2021-score-sde`、`goldberg-fp-1991`、`higham-asna-2002` | 保留更规范条目并去重 | 已修复 |
| Q-006 | 调研 | NLP 调研发现来源元数据错误：`hopcroft-ullman-1979` 的 DOI 实为 2001 年书评而非 1979 年教材；`slp3` 年份过期；fastText ACL 链接错误；文本分类对比论文 venue 未更新 | 删除错误 DOI 条目并改用 Kozen 1997/Mohri 1997；slp3 年份改 2026；fastText URL 改 ACL Anthology Q17-1010；venues 补 KONVENS 2026 | 已修复 |
| Q-007 | 内容 | `foundations.md` 中 9 处 `{topic:...}`/`{branch:...}` 花括号写法不是合法 Markdown 链接 | 替换为 `[标题](topic:...)`/`[标题](branch:...)` | 已修复 |
| Q-008 | 构建 | 新方向页 frontmatter `reviewed: 2026-12-23` 未加引号被 YAML 解析为 Date，内容集合 `z.iso.date()` 校验失败 | schema 预处理 Date 为 ISO 字符串，并统一新文件加引号 | 已修复 |
| Q-009 | 规范 | 部分章节标题含 LaTeX 公式，锚点可读性差，违反 content-brief | 全局扫描并把标题公式改为文字描述（如 Gram 矩阵、率失真函数、k 折） | 已修复 |
| Q-010 | 内容 | 范本 `eigen-svd` 的「前沿」仅引用 2021 年前工作，不满足 2024+ 代表工作要求 | 补充 Free Decompression (NeurIPS 2026) 与 NG-LoRA (KDD 2027 接收) 并保留开放问题 | 已修复 |
| Q-011 | 来源 | 扩散正文审读发现 `vincent-2011-denoising` 标题/URL 实为全局优化测试函数软件论文；`sohl-dickstein-2015` venue 误为 NeurIPS 2015 | 更正为 Vincent (2011) *A Connection Between Score Matching and Denoising Autoencoders*（Neural Computation 23(7)，DOI 已核对）与 ICML 2015 (PMLR 37)；删除正文中的免责语 | 已修复 |
| Q-012 | 数据/证据等级 | `precision-scaling-2024` 在 sources.json 为 arXiv 预印本，但 `fnd.dl.training.frontier` 的 kind 写为“同行评议” | frontier kind 改为“预印本”，正文按 sources.json 标注 | 已修复 |
| Q-013 | 链接 | 部分正文把链接写成 `source/...`、`unit/...` 或把 unit ID 写成 `topic:`（如 `topic:fnd.nlp.textclass.topic-models`、`topic:core.pretrain`），rehype 生成 `/undefined/` 或错层路径 | 全量扫描并修正 32 处标注错误与 2 处斜杠写法；严格按 topic/unit/branch/path/story/source 集合校验，当前 0 非法链接 | 已修复 |
| Q-014 | 公式 | 7 个文件中的 1,142 处行内公式使用 `\(...\)` 定界符，remark-math 不识别，页面会显示为原文；`ml/optimization/large-scale.md` 一处块公式以 `\]` 结束未闭合 | 统一转换为 `$...$`/`$$...$$`；重建后全站 `katex-error` 为 0 | 已修复 |
| Q-015 | 公式 | `ml/learning/rademacher-stability.md` 在 `\text{}` 内包含上标导致 KaTeX ParseError | 将公式内注释改为 `\text{(stability)}` 等纯文本标签，重建验证通过 | 已修复 |
| Q-016 | 内容 | `math/highdim/regression.md` 覆盖检查中一处 `unit/` 链接为普通文本渲染 | 修正为 `unit:fnd.math.highdim.random-matrix` 并核对 | 已修复 |


## 3. 学术准确性修正（来自调研与审读）

| 方向 | 修正内容 | 依据/落点 |
| --- | --- | --- |
| fnd.math | 明确 VJP（反向模式）与 JVP（前向模式）对应；拆分概率集中与高维集中；高维投影拆为 projection/regression；补充对偶范数、PSD 锥、张量运算、信息几何；精确化 JS、DPI、困惑度、MAP、KKT 条件 | `research/fnd.math.md`；相关单元与主题导论 |
| fnd.ml | 区分偏差–方差与近似–估计误差；VC 样本复杂度上下界与 NFL 假设；采用 Rademacher 经验过程；NTK 移至 dl.theory；`scale` 改为 `large-scale`；GP/BNN、OOD/选择性预测、长尾拆分 | `research/fnd.ml.md`；ML 数据与主题导论 |
| fnd.dl | 拆分 diffusion 主题与 theory/gnn；新增 sequence、ebm、loss-output；收窄 blocks-attention；纠正 ICS、Dropout、线性学习率缩放表述 | `research/fnd.dl.md`；DL 数据 |
| fnd.nlp | formal 拆为 dependency 与 semantics；收窄 lm.neural 与 words.subword；纠正层次 softmax、负采样、PPL 表述；划清 LSA/BLEU/HMM/CRF/BPE 归属 | `research/fnd.nlp.md`；NLP 数据、briefs |
| fnd.eng | GIL 更新至 Python 3.13/3.14 自由线程（PEP 703/779）；虚拟内存补 TLB/页表；并发澄清；fsync/mmap；HTTP/2/3、QUIC、TLS 1.3、CUBIC/BBR；PostgreSQL 隔离级别与 SSI；WAL/缓存/复制区分；共识边界；HPC 更名与 Roofline | `research/fnd.eng.md`；ENG 数据 |

## 4. 单元/模块审读记录

### 4.1 数学方向（独立审读者：子 Agent 审稿，2026-12-23）

**范围**：fnd.math.linear、calculus、discrete 共 3 个模块 16 个文件（另 3 个模块由第二位审稿人审查）。

**审读结论**：3 个模块均“修复后通过”；16 个条目 `theory-report` 零问题，站内与 `source:` 链接全部有效，标题无 LaTeX。

**发现并修复（摘要）**：
- `linear/eigen-svd`：条件数示例矩阵在 ε→0 时最小特征值不趋于 0，改为 `[[3,1],[1,1/3+ε]]`；修正“两个样本可得到满秩协方差”的说明（至少 3 个样本）；随机化 SVD 复杂度与伪代码统一为 $O(mn(k+p)+(m+n)(k+p)^2)$；前沿表述收紧到来源支持范围。
- `linear/spaces-norms`：MGS 正交性误差由 $O(\epsilon\kappa^2)$ 改为 $O(\epsilon\kappa)$ 并注明经典 GS 的 $\kappa^2$；修正 L1 约束对偶变量表述；核范数单位球改为“秩-1 谱范数 ≤1 矩阵的凸包”。
- `linear/matrix-calculus`、`calculus/*`、`linear.md`：统一梯度/Jacobian 布局约定（梯度 n×1、Jacobian m×n），修正“分母布局=Jacobian 布局”的术语混用；删除陈旧范本说明；修正 `tensor-ops` 的模棱两可复杂度写法。
- `calculus/gradient-chain`：修正非驻点被误称鞍点的例子；修正方向导数反例函数为 $xy/\sqrt{x^2+y^2}$；中心差分最优误差量级改为约 $10^{-10}$–$10^{-11}$。
- `calculus/taylor-convex`：下降条件改为 $0<\eta<2/L$（原 $\eta\le1/L$ 过严）；补充二阶必要性极限步骤；区分迭代误差与函数值间隙的收敛因子；回溯线搜索复杂度改为 $O(\log(\eta_0L))$ 加常数次；修正 $\kappa=100$ 迭代次数约 1513；修正批量 softmax 交叉熵 Hessian 为按样本块对角。
- `calculus/unconstrained`：牛顿法二次收敛需 Hessian Lipschitz（非仅连续）；自测步长范围改为 $(0,2/L)$；删除与上一单元重复的下降引理推导，改为引用。
- `calculus/constrained`：修正 MFCQ 表格中梯度转置记号。
- `discrete/logic-relations`：量词否定例子 $x^2\ge x$ 对所有整数成立，改为 $x^2\ge2x$；OR 常数项傅里叶系数改为 3/4。
- `discrete/counting`：生日界阈值公式修正为 $-\ln(1-\delta)$，$m=2^{32},\delta=0.01$ 约为 9.3e3 个键；自测 $m=2^{16}$ 的 1% 碰撞阈值改为约 36；最大割下界改为 $\lceil|E|/2\rceil$。
- `discrete/graphs`、`graph-algos`：删除拓扑序存在性重复证明并引用上一单元；修正 BFS 每条边扫描表述；补全 TSP 无常数近似归约逻辑；修正贪心着色近似比误区（无常数近似比，二部图坏序可需 Θ(log n) 色）。

**复核**：修复后重新运行报告与链接检查通过；建议持续复核 2026 年预印本表述。

**第二位审稿人（fnd.math.probability、information、highdim，15 单元）结论**：三个模块修复后通过；160 条 `source:` 引用与 251 条站内链接有效，标题无 LaTeX。主要修复：
- `probability/distributions`：高斯密度条件改为 $\Sigma\succ0$ 并注明奇异协方差无 Lebesgue 密度。
- `probability/bayes-conditioning`：修正“停止规则依赖数据就必须纳入似然”的错误；仅依赖已观测数据且不依赖参数的停止规则不改变似然（似然原理），频率派区间/检验才对可选停止敏感。
- `probability/stochastic`：Azuma–Hoeffding 取 $\lambda=t/\sum c_i^2$（原 $2t/\sum c_i^2$ 给出指数 0）；修正编号与可选停止反例引用。
- `probability/concentration` 与 `highdim/concentration`：修正 Hoeffding 引理中“关于 $p$ 在 $p=1/2$ 取最大”的错误证明，改为 $g''\le1/4$ 或 cosh 对称特例；experience-process McDiarmid 界修正为 $2e^{-2nt^2}$。
- `information/divergences`：修正 JS 不满足一般 Markov 核 DPI 的错误；用 $\mathrm{JS}(p\|q)=I(U;Y)$ 推导；Rényi 有界列表述修正。
- `information/maxent-softmax`：$T\to0^+$ 是最大 logit 集合上的均匀分布，非一定 one-hot。
- `information/rate-distortion`：奈特与 nats 差异写作 $1/\ln2\approx1.4427$。
- `highdim/geometry`：修正 $(100e/10)^{10}$ 数值与“小一个数量级”的表述。
- `highdim/random-matrix`：修正矩方法中 $O(1)$ 索引数与连通图顶点数；MP 律 $m(z)$ 在 0 处极点符号改为 $-(1-1/c)/z$。
- `highdim/projection`：修正 $\chi^2$ Chernoff 指数与 Taylor 余项；JL 维数数值改为 $5.5\times10^5$；子空间嵌入用 $\|A\|_E\le1+\eta+\eta\|A\|_E$ 自举；RFF 近似核 $ZZ^\top$ 必然半正定，改为秩亏/特征值失真表述。
- `highdim/regression`：Wishart 有限样本等式改为 $\frac{p}{n-p-1}=\frac{c}{1-c-1/n}$；插值阈值 $(\sqrt p-\sqrt n)^2$；岭回归 MP 极限补 $1-1/c$；修正良性过拟合有效秩条件方向（$k/n\to0$、$r_k(\Sigma)/n\to\infty$、$R_k(\Sigma)/n\to\infty$）；精确化风险尖峰位置 $p\to n\pm1$。

**审稿人保留的建议**：DPI 在 `divergences` 与 `rate-distortion` 两处完整证明重复（数据要点均要求 Markov 条件，未删）；若干单元篇幅超过 12k 字符建议区间但满足下限；部分高维经典结果缺专门来源条目，建议后续补库。

### 4.2 深度学习方向（独立审稿人，2026-12-23）

**范围**：dl 8 个主题 46 个 Markdown 文件（含方向页）、`fnd.dl` 数据条目与 `story.fnd.dl`。**结论**：8 个模块均“修复后通过”；1,716 条站内/来源链接 0 失效，标题无 LaTeX。主要修复：
- `neural/mlp`：统一线性可分的 $\{0,1\}$ 与 $\{-1,+1\}$ 编码；修正按列向量约定的 XOR 输出层矩阵维度。
- `architecture/normalization`：修正 $W\mapsto cW$ 对均值/标准差的表述；`conv-pooling` 修正填充边界公式、膨胀卷积等变条件、两个手算结果（卷积 -3、平均池化 `[[1,1.5],[1,1]]`）；`blocks-attention` 64→16→64 瓶颈参数量改为 4,352；`regularization` 区分保留概率 $p$ 与 PyTorch 构造参数丢弃概率。
- `generative`：修正“扩散讲究”笔误与 `source/song-2019-ncsn` 损坏链接；`ebm` 能量/梯度符号复核通过。
- `training/numeric-stability`：E4M3 最大有限值改为 $(2-2^{-2})2^8$ 并说明全 1 尾数 NaN；修正平均梯度夹角从约 45° 改为“5.7° 变成 45°”；`loop-debug` 统一梯度检查步长 $5\times10^{-3}$。
- `pytorch/amp-data-compile`：补 2 的幂边界间距；重算 FP16/BF16 在 $\theta=1$ 边界的舍入例子；`minimal-gpt` 修正 top-p 温度边界说明与笔误。
- `diffusion`：修正 `classifiers-free` 拼写；`forward` 修正 $x_0$ 误差权重 $\bar\alpha_t/(1-\bar\alpha_t)$ 及反向换算，线性 $\beta$ 调度终端说明，低/高噪声端误差放大表述；`flow` 重流耦合改为 $(\mathrm{id},T_{v_k})_\#p_{\mathrm{data}}$；`score` 补 Vincent 2011 Neural Computation 信息。
- `theory`：`generalization` 手算真实系数改为 $(1,1)$；`approximation` 删除 Cybenko 定理“有界且单调”的过强条件，改为原始连续条件并说明常见充分条件。
- `gnn`：`spectral` 修正二部图无自环交替特征向量为 $v_2\propto(1,-\sqrt2,1)^\top$（特征值 -1）；`attention` GAT 复杂度补 $H$ 因子；`geometric` 修正按标号图采样时无标号图权重为 $1/|\mathrm{Aut}(G)|$。
- 方向页 `dl.md` 与数据一致，微调架构单元边界表述。

### 4.3 机器学习与优化方向（独立审稿人，2026-12-23）

**范围**：ml 8 个主题 45 个文件（含方向页）、`fnd.ml` 数据条目与 `story.fnd.ml`。**结论**：8 个模块均“修复后通过”；1,466 条站内/来源链接 0 失效，标题无 LaTeX。主要修复（为数众多，完整清单见审读记录）：
- `learning/rademacher-stability`：修正 $f_2=1-f_1$ 时经验 Rademacher 复杂度为 $\frac14(\sigma_1+\sigma_4)$、数值 $0.25\to\frac{3}{16}$；稳定性定义扩展为替换与删除/增加一个样本；清理证明残留。
- `learning/vc-pac`：修正“零 Bayes 风险等价 realizable”（还需零风险函数属于 $\mathcal H$）；$\Pi_{\mathrm{th}}(n)<2^n$ 边界 $n\ge2$；NFL 说明限定 off-training-set；VC 界缩比与 $d=100,n=100$ 数值修正。
- `learning/overparameterization`、`risk-decomposition`、`pac-bayes`：补充样本级双下降导数条件；清理数值核对残留并区分硬分类器与软概率预测器；修正 Donsker–Varadhan 占位式、$KL$ 界条件、多数票变量与 Kolmogorov 复杂度表述。
- `optimization/gd-convergence`：$L$-光滑 Hessian 条件改为 $-LI\preceq\nabla^2f\preceq LI$；补凸情形平均步骤；修正强凸二次间隙因子 $(1-\eta m)^2$；Nesterov 复杂度 $O(\sqrt L\|x_0-x^*\|/\sqrt\varepsilon)$ 与精确系数递推；自测 $\eta=0.5$ 例子修正。
- `optimization/sgd-variance`、`adaptive-methods`、`nonconvex-landscape`、`large-scale`：修正噪声邻域缺少 $\kappa$ 的表述；AMSGrad 使用 $\tilde v_t=\max(\tilde v_{t-1},\hat v_t)$；二阶 Taylor $t^2/2$、$L$-光滑特征值区间 $[-L,L]$、临界点 $x^2+y^3$ 动力学、lazy/rich 判据方向、双阱与最小范数初值；Muon 更新与 Newton–Schulz 多项式补漏项。
- `classical`：多项式特征维数改为 $1+2d+d(d-1)/2$ 并说明 $c>0$；清理 trees 残留；修正朴素贝叶斯分解 $P(y)P(x\mid y)$。
- `representation/contrastive-infonce`：修正 InfoNCE 锚点梯度符号、MoCo 队列显存 $65536\times128\times4=32$ MiB 与年龄估算。
- `statistics`：修正 bootstrap 离差平方和样本序列、双侧备择 $H_1:p\ne0.5$。
- `bayes`：修正 HMC 跳蛙三步、步长减半与能量误差缩至约 1/4；VI 证据间隙表述、平均场高斯梯度与 CAVI 手算的 $1/2$ 因子；GP 分类似然补全 Bernoulli 表达与梯度。
- `causal`：重写道道德化判定；修正式 (14) ATT/基线选择偏差方向；修正干预 $\operatorname{do}(Y)$ 在链/反向链/叉下的响应；修正主题页 SVG 笔误。
- `shift`：修正标签偏移稳定的是 $P(X\mid Y)$；能量分解单调性；保形预测无需模型稳定性假设；logit adjustment 共同常数 $\log2$；以及若干错字/残留清理。
**未解决问题**：AMSGrad（Reddi 等 2018）等少数典据仅有正文归因、未新增来源条目（受不改 JSON 约束）；建议后续来源维护补充。

### 4.4 编程与计算基础方向（独立审稿人，2026-12-23）

**范围**：eng 5 个主题 29 个文件（含方向页）、`fnd.eng` 数据条目与 `story.fnd.eng`。**结论**：5 个模块均“修复后通过”；29 个文件 912 条站内/来源引用全部解析，98 个唯一 source ID 存在且语义匹配。主要修复：
- `python/env-deps`：修正 PEP 517 构建隔离是隔离全局包而非项目源码；`testing` 修正重试失败概率（至少一次失败 14.3% 与三次全失败 $1.25\times10^{-4}$ 的区分）；`quality-types` 注明 mypy `--strict` 不禁止显式 `Any`，需 `--disallow-any-explicit`。
- `algorithms/graph-approximation`：补全 Johnson 复杂度 $O(nm+n(m+n)\log n)$；修正 MST 环性质；补充最大割 Goemans–Williamson 0.878 近似与 UGC 边界；为 Dijkstra 懒删除伪代码补 `settled` 逻辑。
- `os/processes-threads`：区分 N:1 与 Go M:N 多核调度及 Python GIL/asyncio 边界；澄清切换率单核/整机口径；修正 EEVDF lag 符号。
- `os/virtual-memory`：纠正 `MAP_NORESERVE` 在模式 2 下被忽略的说明；TLB 延迟算例改为 81.8/85/89 ns。
- `os/concurrency-sync`：修正 `std::atomic_flag` 无锁保证；重算优先级反转时间线（无继承 11 ms、继承 3 ms）。
- `os/io-fs-perf`：mmap 仅偏移必须页对齐，长度向上取整到页。
- `networks/networking-http`：CUBIC $t<K$ 凹向下、$t>K$ 凹向上的曲线方向修正。
- `networks/db-index-tx`：B+ 树内部节点扇出分子由 $P+P_r$ 改为 $P+K$。
- `networks/replication-consensus`：明确 `matchIndex` 由 leader 根据 follower 成功回复更新；重写拜占庭 $N=6,f=2$ 的活性/安全性失效解释。
- `networks/rpc-messaging`：修正消费组容量为 $\min(C,P)\cdot\mu$；更新 S3 自 2024 年起支持单对象条件写（`If-None-Match`/`If-Match`），区分单对象条件写与跨对象事务。
- `networks/storage-wal-cache`：清理组提交段落编辑残留，澄清未落盘批次与已确认提交。
- `hpc/floating`：正规数指数范围改用指数字段位宽 $w_e$，随机舍入示例概率改为 1/4，补全大根公式。
- `hpc/perf-model`、`blas`、`memory`：避免带宽 $\beta$ 与 BLAS 系数符号混淆（用 $\beta_C$）；2D 分解网格边长改用 $g=\sqrt P$；修正通信占比与缓存行口径。
- 方向页 `eng.md` 标题统一为“编程与计算基础”，补充 `hpc` 对 `algorithms` 的先修，清理重复空格。
**记录未改**：`raft` 来源标题为缩略形式（正文用实际论文标题）；`precision-scaling-2024`、`flashattention-3` 的 sources venue 为预印本而正文标注会议接收；`story.fnd.eng` 两条并行主线文字相近，建议后续合并。

### 4.5 自然语言处理方向（独立审稿人，2026-12-23）

**范围**：nlp 7 个主题 39 个文件（含方向页）、`fnd.nlp` 数据条目与 `story.fnd.nlp`。**结论**：7 个模块均“修复后通过”；887 条站内链接与 476 处 `source:` 引用全部有效，标题无 LaTeX、`$` 成对。主要修复：
- `lm/neural`：BPTT 连乘上限改为 $k$，层次 softmax 改为“替代目标/不同参数化”；`crf-neural-tagging` 修正 CRF 伪代码梯度方向（期望计数减金标计数）与 BIO/BILOU 术语；`ngram-mle` 修正未见 bigram 示例、`</s>` 符号约定、KL 期望缺项与独立参数数；`hmm-viterbi` 限定转移计数 $t=2..T$ 并区分起始计数。
- `words/distributional-pmi`：SGNS 隐式矩阵去掉多余 $\max(0,\cdot)$，区分 shifted PMI/PPMI；`glove-contextual` 统一 PMI 联合概率口径；`negative-sampling` 下采样补 $\min(1,\cdot)$、限定近似条件、伪代码同步梯度；`word2vec` Huffman 界注明以 2 为底熵、修正伪代码更新顺序；`subword` 修正非法 n-gram、$G_w$ 定义、均值缩放、复杂度与伪代码一致、评估协议与 EMNLP 2024 状态。
- `seq2seq`：修正推理显存“线性增长”表述（RNN 状态固定，线性增长的是 Transformer KV 缓存）、BOS/EOS 下标、beam search 长度归一化 off-by-one、`kV` 复杂度、查询记号统一与训练/推理内存复杂度、S4 改 ICLR 2022。
- `tasks`：修正分类标签 P/R/F1 与宏 F1 手算、加权 F1 与宏/微关系；BERTScore 精确率/召回率角色互换；**交换写反的 LEFT-ARC/RIGHT-ARC 定义与示例**；修正 arc-eager/非投影行、MST/Chu–Liu、CEAF、B³ 单例、LAS 归因；修正 MCC 范围、SQuAD 段落/多答案、EM 标点、MNLI 双准确率、GLUE 聚合。
- `linguistics`：CoNLL-U HEAD 6 改为 2；修正 UD 形态特征、Cohen κ 下界条件；区分 Catalan 组合形状与 PP 两附着点模型、WALS 版本/编辑署名、fertility 量纲、负迁移参照基线、lift 负值、部署权重条件。
- `textclass`：重写 LSA 最优子空间论证、修正 $p(z\mid w)$ 与 Gibbs 条件分布、统一 token 下标；修正 TF-IDF 次线性 TF 增量、IDF `ln(10/3)`、BM25 长度惩罚方向、BIR 近似条件；修正“后验均值/MAP”混淆与若干笔误。
- `formal`：修正左递归定义、CFL 泵引理 $p/k$、间接左递归复杂度与 CNF 示例；修正对数半环运算顺序、FST ε 输出、最小化初始划分；arc-eager LEFT-ARC 补 $i\le n$ 与哑根/投影性反例；修正 E 步先验计数与闭包方向；区分一阶模型检测 data complexity 与 PSPACE 完全 combined complexity。
- 方向页 `nlp.md`：补音系学、统一 formal 标题、修正“记忆幻觉”→“状态幻觉”、补前沿来源、删除“LUNA/LSA”笔误、收窄 textclass 指标主责。
- 主 Agent 同步修订数据（审稿人按约束未改 JSON）：平滑/word2vec/attention-alignment/QA 单元摘要口径、words 与 textclass 学习成果边界、textclass 前沿改为 KONVENS 2026 同行评议并补 2026 来源、formal.automata 要点改为“形态切分”；来源库 `tokenization-compression-2024` 改 EMNLP 2024、`s4-2021` 改 ICLR 2022、补 fastText 作者与 WALS 编者。
**未解决问题**：NLP 与 `fnd.ml.classical`、`app.rag.ir`、`ev.eval` 仍存在部分结构性重复（已避免矛盾、保留；建议后续压缩）；若干经典来源（LSTM 原文、BiLSTM–CRF、MUC/B³/CEAF 等）未入库，正文未伪造引用，建议后续补库。


## 5. 方向级复核

五个方向均完成独立方向级复核（审读范围、记录与门禁结果见 4.1–4.5）：

| 方向 | 模块数/单元数 | 方向页与六维一致性 | 先修/演进/路径/来源 | 结论 |
| --- | --- | --- | --- | --- |
| fnd.math | 6 / 28 | 方向页 `math.md` 覆盖 6 个模块；知识树、高维与经典主线贯通；先修无环 | `story.fnd.math` 九阶段含新主题节点；`path:foundations` 第一阶段覆盖；来源均引用 | 通过（保留 2026 预印本复核建议、DPI 跨单元重复说明） |
| fnd.ml | 8 / 36 | 方向页 `ml.md` 覆盖 8 模块；学习理论—优化—经典—表示—统计—贝叶斯—因果—偏移主线清晰 | 16 条路径引用主题有效；`story.fnd.ml` threads/open 与方向页一致；514 条来源引用有效 | 通过（建议补 AMSGrad 等典据来源） |
| fnd.dl | 8 / 37 | 方向页 `dl.md` 与 8 模块、37 单元一致；架构单元边界微调 | 先修图与 `path:foundations` 第三阶段一致；`story.fnd.dl` 节点覆盖全部模块；无重复核心推导 | 通过 |
| fnd.nlp | 7 / 31 | 方向页 `nlp.md` 修正标题/音系/状态幻觉等并补前沿链接；拆分后的 formal 自洽 | 先修图无环；路径与主线引用有效；887 条站内链接与 476 处来源引用有效 | 通过（保留与 ML/检索/评估主题的部分重复说明与经典来源缺口） |
| fnd.eng | 5 / 23 | 方向页 `eng.md` 标题统一为“编程与计算基础”，补 `hpc` 先修说明 | 5 个模块、23 单元与 `fnd.eng.hpc`/`perf-model` 一致；912 条引用有效 | 通过（记录 `story.fnd.eng` 两条近似并行主线，建议后续合并） |

跨方向说明：`foundations` 是其余五个领域的共同底座，章节内以稳定 ID 与 `topic:`/`unit:` 链接连接，不在本领域重复其他领域核心正文；跨域关联在 theme units/evidence 中均有体现。

## 6. 领域级验收

### 6.1 内容与数据

- `node scripts/theory-report.mjs --strict`：`expected 195 / present 195 / missing 0 / issues 0`；34/34 主题、155/155 单元完成；非空白字符 **3,558,082**（本报告统计口径），所有 page kind 检查通过；
- `node scripts/knowledge-report.mjs`：0 errors、0 warnings；6 领域、25 方向、211 主题、893 单元、377 硬先修边、17 条路径、1,023 条来源；岗位路径覆盖 211/211（100%）；
- `foundations` 34 个主题状态全部为 `published`；`docs/theory/coverage.md`、`tasks.json` 与报告同步（`doneUnits: 155/155`）；`docs/design/10-knowledge-system.md` 已由 `npm run docs:sync` 同步；
- 全量脚本复核：站内链接 0 非法目标、0 错类型；`source:` 引用全部存在；标题 0 处 LaTeX；`\(...\)` 行内定界符 0 处；`$` 定界配对（report 检查）。

### 6.2 构建、测试与可访问性

- `npm run check`：0 errors、0 warnings（仅 16 条既有 TS hints）；
- `npm run build`：484 个页面构建成功；0 条“内容未找到”警告、0 条 KaTeX ParseError、0 个 `katex-error` 页面；
- `BASE_PATH=/guide/ npm run build`：构建成功，修复了 sitemap 在带基路径部署时未过滤旧路由的路径归一化问题；`BASE_PATH=/guide/ node --test tests/catalog.test.mjs` 13 项测试通过（含旧路由 noindex/不上 sitemap、全部目录链接与 fragment）；
- `npm test`（默认基路径）：21 项测试全部通过，包含知识与结构校验、内部链接、Pagefind 中文搜索、岗位路径、覆盖页，以及 195 个理论页面渲染测试（单元页 `.unit-layout`/`.toc-box`/无 KaTeX 错误、主题页六维、方向页 6 个区块与先修层）；
- `CHROMIUM_PATH=<Chromium 1148 可执行文件> npm run test:browser`：全部通过（主页/知识地图/方向页/主题页/单元页/岗位路径/资源/覆盖/搜索/工程实践/窄屏 320px 无横向溢出/axe WCAG 2A,2AA,2.1,2.2 零违规）；期间发现并修复 TOC 与同级单元链接点击目标不足 24px 的问题（CSS 增补 min-height/padding）。

### 6.3 验收结论与真实剩余缺口

**结论**：在「内容建设 + 四级审查 + 构建/测试」证据范围内，`foundations` 领域知识体系达到本轮任务验收标准，195 个页面全部可构建、可导航、公式正常、链接有效、结构完整并通过独立审读；未以页面数、字数或构建成功替代内容质量判断，审读过程实际修正了 100 余处数学/事实/数值/链接问题。

**真实剩余缺口（如实记录）**：

1. 其余五个领域理论正文未建设（177 个其他领域主题仍为未发布状态，其中 20 个为有配套实践状态）；
2. 部分经典来源未入库（LSTM 原始论文、Gers 2000、Huang 2015 BiLSTM–CRF、Lafferty 2001、MUC/B³/CEAF 原著、Artstein & Poesio 2008、SimSiam/VICReg、DomainBed、部分 GNN/图生成与高维经典结果等），正文未伪造引用；
3. 部分 2024–2026 专题来源覆盖有限（主题模型、EBM/Hopfield、数据库/共识新基础论文、容器内核隔离等），前沿以相邻工作/开放问题呈现；
4. 2025–2026 预印本尚未独立复现或正式发表，证据等级需持续复核；
5. 非 arXiv 来源仅做可达性与元数据抽查，部分站点限制自动抓取；arXiv 年份与会议/期刊年份口径差异保留（如 `s4-2021` 已改 ICLR 2022，其他条目按来源维护约定处理）；
6. 若干单元篇幅 2–3 万非空白字符，超过写作简报的 7,000–12,000 建议上限（均满足下限且无重复凑字）；`lm.hmm-viterbi`/`lm.crf-neural-tagging` 与 `ml.classical`、`textclass.nb-linear` 与 `ml.classical`、`tfidf-bm25` 与 `app.rag.ir`、`tasks.parsing-coref` 与 `formal.dependency`、`tasks` 与 `ev.eval` 仍有结构性重复；`information/divergences` 与 `rate-distortion` 的 DPI 证明重复；
7. 缺少真实读者试学、外部专家匿名评审与学习效果对照实验；
8. 浏览器测试仅用环境中既有 Chromium 1148 执行，未覆盖 Firefox/WebKit、真实移动设备及 Playwright 默认新版浏览器；
9. 按目标要求未建设工作实践/环境搭建/可运行代码/Demo。

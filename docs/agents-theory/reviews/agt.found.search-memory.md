# 搜索与树搜索（agt.found.search）与记忆机制（agt.found.memory）独立复核报告

- 复核日期：2026-12-25
- 复核范围：`agt.found.search`（主题页 + 5 个单元）与 `agt.found.memory`（主题页 + 5 个单元），共 12 个文件（10 个单元页 + 2 个主题页）。
- 复核方法：完整通读 + `node scripts/check-agents-topic.mjs` 自动门禁 + 全部手算示例用 node/python 复算 + `sources.json` 元数据逐条核对 + 联网抽查（arXiv API / ar5iv：ToT、LATS、rStar、rStar-Math、Agent Q、SEP、Generative Agents、MemoryAgentBench、Zep、A-MEM）。
- 统计：单元页 10 个；非空白字符约 142,950（单元 124,780 + 主题页 18,170）；汉字约 77,223（单元 69,828 + 主题页 7,395）。

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| `agt.found.search` | 5 | **Fail**（结构门禁通过，语义/数值需修复后复验） | 2 个 blocker：`llm-as-value.md:158` ECE 算例把 18 个失败写成 22 个；`tot.md:131` DFS 最坏复杂度误用 BFS 束公式。2 个 major：LATS arXiv 版本号引用反了；主题页把 rStar 写成用搜索轨迹训练策略/价值模型。 |
| `agt.found.memory` | 5 | **Fail**（结构门禁通过，语义/数值需修复后复验） | 2 个 blocker：`experience.md` 未覆盖 keypoint“选择性遗忘”而用“冲突消解”替代；`reflect-write.md` 逐轮写入算例输出 250 token 与 ρ=0.10 矛盾。1 个 major：MemoryAgentBench 四项能力在多个文件被误述为含“冲突消解”。 |

## 2. 逐单元发现

### agt.found.search.mcts 蒙特卡洛树搜索基础

- [minor] `src/content/handbook/agents/found/search/mcts.md:47,102` — 回传定义写“叶节点价值 $v\in[0,1]$”，而 AlphaZero 段使用 $z\in\{-1,0,1\}$ 的平方损失；AlphaZero 原论文的 $v_\theta$ 与 $z$ 实际在 $[-1,1]$。建议在 AlphaZero 段明确“AlphaZero 将价值归一到 $[-1,1]$（或把 $z$ 映射到 $[0,1]$）”，避免同一单元内价值尺度不一致。
- [minor] `src/content/handbook/agents/found/search/mcts.md:114-131` — 伪代码第 5 行（文件第 122 行）`argmax_a [ Q(s,a) + c*sqrt(ln N(s) / N(s,a)) ]` 在 $N(s,a)=0$ 时会除以零（正文定义第 39 行已说明未访问动作应直接选或给无穷探索项，但伪代码未写）；第 8 行（文件第 124 行）扩展条件 `s 未展开 且 depth(s) < D` 未排除终止状态；第 9 行（文件第 126 行）`v ← evaluate(s)` 对终止状态应改用终局回报。建议补上未访问动作分支、`s 非终止` 条件与终止状态的价值分支。
- 未发现 blocker/major。亮点：Hoeffding→UCB1→UCT 的推导完整，联合界 $2KN^{-4}$ 正确；手算 UCT 表（A 1.0492、B 1.1341、C 1.1286）、回传 $Q_B=0.5871$ 与下一步 1.1328 均复算一致；树规模 $(3^5-1)/(3-1)=121$ 正确；AlphaZero 24 小时/世界冠军程序与 rStar、rStar-Math 的数字均与 arXiv 摘要核对一致。覆盖核对：5/5 keypoints 实质覆盖。

### agt.found.search.tot Tree of Thoughts：思维作为搜索节点

- [blocker] `src/content/handbook/agents/found/search/tot.md:131` — 原文“DFS 最坏探索全部生成分支，最坏调用数同样为 $O(k[1+(L-1)b](1+m))$”。该式是 BFS 束宽公式，DFS 伪代码（第 120-128 行）没有束宽 $b$，最坏情况会探索整棵 $k$ 叉树至深度 $L$，候选数 $\sum_{t=1}^{L}k^t=O(k^L)$，调用数应为 $O(k^L(1+m))$（若受总预算 $B$ 限制则为 $O(B)$）；这也与同单元第 77 行“最坏情况下可能探索整棵树”及第 149 行表“最坏全树”一致。建议改为“DFS 最坏调用数 $O(k^L(1+m))$（或预算 $B$ 截断），空间按栈实现为 $O(kL)$ 条状态（只保存路径时为 $O(L)$）”。
- 未发现其他 blocker/major。亮点：候选数公式 $N_{\text{cand}}=k[1+(L-1)b]$ 与调用账本推导正确；手算 $k=5,b=2,L=3,m=3$ 得 25/100 次、30,000 token，$b=1$ 得 15/60 次、18,000 token，均复算一致；保留概率 $0.75^3=0.422$、$0.8125^3=0.536$、调用增加 66.7%、相对提升约 27.1% 均正确；ToT 论文 Table 7（5.5k vs 6.7k token、74% vs best-of-100 CoT 49%）与 Table 2（CoT 4%、CoT-SC 9%、ToT $b=1$ 45%、$b=5$ 74%）、每候选评估 3 次、$b\le5,T\le3$、创意写作约 5 倍 token 均已对照论文核验。覆盖核对：5/5 keypoints 实质覆盖。

### agt.found.search.lats LATS：语言 Agent 树搜索

- [major] `src/content/handbook/agents/found/search/lats.md:15,180` — 原文“v1 摘要为 92.7%、v2 摘要为 94.4%”/“v1 摘要报告 HumanEval pass@1 为 92.7%，v2 摘要为 94.4%”。2026-12-25 经 arXiv API 核对 `2310.04406v1` 与 `v2` 摘要均为 **94.4%**，`v3` 摘要为 **92.7%**。建议改为“v1/v2 摘要 94.4%，v3 摘要 92.7%”，并在主题页 `search.md:84` 同步修正。
- 未发现其他 blocker/major。亮点：UCT 公式 $V(s)+w\sqrt{\ln N(p)/N(s)}$ 与回传公式与论文一致；实验默认 $n=5,w=1$ 经论文核验；成本账本全部复算一致（$C_B=2{,}880$、$C_S^{\text{search}}=33{,}240$、$C_S=33{,}528$、盈亏平衡 $p_S\approx0.582$、$p_S=0.60$ 时 55,880 vs 57,600、$p_S=0.40$ 时 83,820 贵 45.5%、$p_B=0.20$ 阈值 2.33）；WebShop 75.9 与 Agent Q 18.6%→81.7%→95.4% 均与来源摘要一致。覆盖核对：5/5 keypoints 实质覆盖。

### agt.found.search.llm-as-value LLM 作为策略与价值函数

- [blocker] `src/content/handbook/agents/found/search/llm-as-value.md:158` — 原文“这 40 个状态里约 22 个其实会失败”。该箱 40 个状态、实际成功率 0.55，故成功 $40\times0.55=22$ 个、失败 $40\times0.45=18$ 个。应改为“约 18 个会失败（22 个成功）”。
- [minor] `src/content/handbook/agents/found/search/llm-as-value.md:83` — 原文“它不要求候选独立”。$\widehat{\text{pass@}k}=1-\binom{n-c}{k}/\binom{n}{k}$ 对“从 $n$ 条样本无放回抽 $k$ 条”做精确组合计算；但 $n$ 条样本本身仍需独立同分布来自模型，否则不是模型 pass@k 的无偏估计。建议改为“公式本身只对无放回抽样做组合计算；$n$ 条样本仍需 iid 来自模型，样本量小时方差大”。
- [minor] `src/content/handbook/agents/found/search/llm-as-value.md:118,235` — 覆盖检查称“价值模型可由过程偏好模型或搜索自对弈训练（rStar-Math）”；rStar-Math 是代码增强 MCTS + PPM 的**自演化**，不是自对弈训练；rStar 的互推理自对弈是推理时验证且不训练价值模型。建议把“搜索自对弈训练”改为“搜索数据/自演化训练”，或补充真正自对弈训练价值模型的来源；同时复核 `agents.json` `search.llm-as-value` keypoint 5 的同一措辞。
- 未发现其他 blocker/major。亮点：ECE 定义、选择期望推导与数值（$p=0.7$ 时 0.68、随机 0.50、兑现 60%）、温度概率（0.881/0.731/0.622）、pass@k 组合数（15/70=0.7857 与独立近似 0.6836）均复算一致；SEP 的“5–10 倍”成本经论文核验；明确写出“ToT/LATS 未把校准作为主要评估”是很好的证据克制。覆盖核对：5/5 keypoints 基本覆盖（第 5 点“搜索自对弈训练”仅部分覆盖，见上）。

### agt.found.search.learned-search 学习型价值模型与自演化搜索

- 未发现需修复问题。
- 实质评价：复合误差推导完整（$0.9^8=0.4305$、$0.95^8=0.6634$、相对提升 54.1%；$T=12$ 时 0.2824→0.5404、91.4% 均复算一致）；数据产出账本（$p=0.04,M=200$ 需 5,000 次 rollout、30M token、4.17 小时、每条成功 150,000 token）与训练摊销（30M/27k≈1,111 任务）均正确；rStar 的 GSM8K 三组数字（12.51→63.91、36.46→81.88、74.53→91.13）、rStar-Math 的 747k 题/4 轮/MATH 58.8→90.0 与 41.4→86.4/AIME 53.3%（8/15）、Agent Q 的 18.6→81.7→95.4 均经 arXiv 摘要核验；特别澄清“rStar 不微调”并与 rStar-Math/Agent Q 的训练闭环划界，是本主题最关键的防误读点。覆盖核对：5/5 keypoints 实质覆盖。

### agt.found.memory.types 短期、长期、情景与语义记忆

- [minor] `src/content/handbook/agents/found/memory/types.md:15` — 原文“留给历史的空间只有 112,000 token，也就是约 138 轮”。$112{,}000/800=140$ 轮；138 轮来自后文示例中“初始摘要 $s_0=1{,}000$”的 $\lfloor(112{,}000-1{,}000)/800\rfloor=138$。第 139 轮放不下也依赖该初始摘要（无摘要时第 139 轮 $139\times800=111{,}200$ 仍放得下）。建议在动机段补“在已有约 1,000 token 初始摘要时”，或改为“约 140 轮，第 141 轮超限”。
- [minor] `src/content/handbook/agents/found/memory/types.md:215` — 把 MemoryAgentBench 四能力写成“准确检索、测试时学习、长程理解与冲突消解”，应为“准确检索、测试时学习、长程理解与**选择性遗忘**”（详见 §6 第 5 项）。
- [minor] `src/content/handbook/agents/found/memory/types.md:245` — 覆盖检查写“四条误区”，正文实际有 5 条（第 200-206 行）。建议改为“五条误区”。
- 未发现其他 blocker/major。亮点：容量账本（112,000、138.75→138、第 139 轮超限）、递归摘要稳态 $s^*=\rho mu/(1-\rho)=2{,}823.53$、$\rho=0.10$ 时 1,777.78 与 137 轮、$\rho^k$ 衰减（0.15/0.0225/0.003375/$7.6\times10^{-5}$）、三层存储（900,000/125,000/80,000 token，3.60/0.50/0.32 MB，合计 4.42 MB，81.45%/11.31%/7.24%）均复算一致；四类记忆对比与边界清晰。覆盖核对：4/4 keypoints 实质覆盖。

### agt.found.memory.vector-store 向量记忆与检索式记忆

- [minor] `src/content/handbook/agents/found/memory/vector-store.md:128,208` — 原文“LoCoMo 用平均约 35 个会话、300 轮、9K token”。LoCoMo 摘要为“each encompassing 300 turns and 9K tokens on avg., over up to 35 sessions”，即 300 轮/9K token 是平均，35 个会话是**至多**。建议改为“至多 35 个会话、平均 300 轮与 9K token”。
- [minor] `src/content/handbook/agents/found/memory/vector-store.md:243` — 覆盖检查写“五条误区”，正文实际有 6 条（第 197-202 行）。建议改为“六条误区”。
- 未发现其他 blocker/major。亮点：余弦/内积关系与归一化解释正确；0.995 逐小时半衰期 $\ln(1/2)/\ln(0.995)=138.28$ 小时≈5.76 天、一周 0.4308、一个月 0.0271 均正确；四候选记忆流排序（m3 0.777、m2 0.757、m1 0.700、m4 0.650）与 importance 加权后（m2 0.793、m3 0.770、m4 0.725、m1 0.675）复算一致；覆盖率 0.8840/0.9865、噪声 390/780 token、10 万条存储 197.6 MB、嵌入占 77.73%、扫描 0.0768 ms、0.154 GFLOP/0.0015 ms、$10^7$ 时 15.36 GB、MemGPT 13 轮/13%/87% 均正确；Zep 的 cosine/BM25/BFS/RRF/MMR/node-distance 描述经论文核验；LongMemEval 500 题与五类能力正确；MemGPT“换页只是比喻”的澄清到位。覆盖核对：5/5 keypoints 实质覆盖。

### agt.found.memory.reflect-write 记忆写入、摘要与反思

- [blocker] `src/content/handbook/agents/found/memory/reflect-write.md:144,183,210` — 示例开头给定 $\rho=0.10$、$u=300$、$c_p=500$、$\kappa=3$，但逐轮写入（$m=1$）却写“每次窗口 300 token、输出 250 token”，并算得单次 1,550、总成本 1,550,000、节省 73.55%。按同一 $\rho=0.10$，逐轮输出应为 $0.10\times300=30$ token，单次 $300+500+3\times30=890$，总成本 $1{,}000\times890=890{,}000$，相对批量 410,000 的节省为 $1-410{,}000/890{,}000\approx53.93\%$。同时第 144 行“这个节省主要来自提示开销被 $m$ 摊薄，以及输出量受压缩比约束”在正确口径下不成立：两种方案的输出成本同为 90,000，节省全部来自提示开销（500,000→20,000）；若按 250 token 的写法，输出成本节省 660,000 反而大于提示节省 480,000，“主要来自提示开销”也不对。建议：要么改为 30 token、890,000、53.93%，并改写该句；要么明确“逐轮抽取模式 $\rho\approx0.83$”这一不同口径并重算/改写解释。第 183 行“1,550,000”与第 210 行自测答案需同步修改。
- [minor/需主代理复核] `src/content/handbook/agents/found/memory/reflect-write.md:15,41,177,195,207,221,228` — 多处写 A-MEM“双向链接”。arXiv 2502.12110 摘要与正文检索未见 `bidirectional`/`two-way` 表述，只写“establishing links / interconnected knowledge networks / link generation”。若附录或代码不能证实双向，建议改为“动态链接/互联笔记网络”；`agents.json` `memory.reflect-write` keypoint 4 同样写“双向链接”，请一并复核。
- 未发现其他 blocker/major。亮点：摘要成本 $C_w=(1+\kappa\rho)mu+c_p$ 与 $n^*=C_w/((1-\rho)L_w)$ 推导正确；批量 40 次×10,250=410,000、$n^*=10{,}250/6{,}750\approx1.52$、整批 410,000/6,750≈60.74 次均正确；反思成本 2×18,000=36,000、占 410,000 的 8.78%、存储 32,000/300,000 压缩 9.38 倍均正确；去重示例 144/129.6/6.72/343.68/14.4 正确；边界与遗忘、经验单元的划分清晰。覆盖核对：5/5 keypoints 实质覆盖（“双向链接”需复核）。

### agt.found.memory.forgetting 遗忘、冲突与记忆管理

- [major] `src/content/handbook/agents/found/memory/forgetting.md:15,238,266,271` — 多处把 MemoryAgentBench 的四项能力写成“准确检索、测试时学习、长程理解与冲突消解”。arXiv 2507.05257v4 摘要与正文明确四项核心能力为 **accurate retrieval、test-time learning、long-range understanding、selective forgetting**；冲突消解（FactConsolidation）是 Accurate Retrieval 下的一个任务（要求按最新事实解决冲突），不是与四项并列的独立能力。建议改为“准确检索（含 FactConsolidation 冲突消解任务）、测试时学习、长程理解、选择性遗忘”，第 238 行标题改为“冲突消解与选择性遗忘的评测”，第 266 行参考说明与第 271 行覆盖检查同步修正。`agents.json` `memory.forgetting` keypoint 5 的“冲突消解是记忆评测的独立能力维度”也建议主代理复核措辞。
- 未发现其他 blocker/major。亮点：指数衰减 $\lambda=\ln2/14\approx0.04951$、$w(30)=0.2264$、阈值 0.1/0.2 窗口 46.51/32.51 天、容量窗口 40 天、活跃条目 10,000/11,628/8,127 均复算一致；贝叶斯冲突 0.1094/0.8906 正确；双时间版本表 A0/A1/A2/B0/B1 与四个查询（150 天 τ=103→上海、τ=110→北京、130 天信 τ=103→北京、τ=50→上海）逻辑自洽；$R_0=Qqb$、$q^*=0.005$、$R_0=0.1/10$ 与删除残留 3/8=37.5%、3,750 均正确。覆盖核对：5/5 keypoints 按数据覆盖（第 5 点数据措辞需复核）。

### agt.found.memory.experience 经验记忆与工作流复用

- [blocker] `src/content/handbook/agents/found/memory/experience.md:23,106-113,185,195,213,220,225` — 本单元 keypoint 5 要求“MemoryAgentBench 将准确检索、测试时学习、长程理解与**选择性遗忘**列为独立能力”，但正文把第四个维度写成“冲突消解”（第 23 行学习目标、第 106-113 行整节、第 185 行误区 6、第 195 行前沿、第 213 行自测答案、第 220 行参考、第 225 行覆盖检查）。全文未出现“选择性遗忘”，该 keypoint 未实质覆盖；且与同域 `reflection/experience.md`（正确写“选择性遗忘”）互相矛盾。建议把第四维度改为“选择性遗忘”，重写第 106-113 行为“能否忘记过时/错误/不再需要的经验，同时保留重要经验；MemoryAgentBench 的 Selective Forgetting 任务；经验库需要过期、淘汰与版本管理”，并同步上述各行。
- 未发现其他 blocker/major。亮点：复用门槛 $p^*=(c_f+c_r)/(v+c_f)=0.60$、$p=0.8$ 净收益 2,100、$p=0.5$ 为 −1,050、$c_f=12{,}000$ 门槛 0.745 均复算一致；Wilson 区间 [0.584, 0.919] 的每一步（0.19208、0.89604、0.010401、0.1677）均正确；坏技能概率 0.488/0.0588、技能库 70 条/24,500 token/78,000 失败生成成本、ExpeL 抽取 160,000 token/1,200 token 库/100 任务 30,000 token 均正确；三种经验形态对比与边界清晰。覆盖核对：4/5 keypoints 覆盖（keypoint 5 未覆盖）。

## 3. 主题页发现

### agt.found.search 主题页

- [major] `src/content/handbook/agents/found/search.md:12`（并 `:22,36`）— 第 12 行写“用搜索轨迹训练策略与价值模型的 rStar、rStar-Math、Agent Q”，把 rStar 归入训练策略/价值模型；rStar 论文明确“without fine-tuning or superior models”，`learned-search.md:103,175` 与本页 `:86,:104` 也强调 rStar 是推理时自对弈验证、不更新参数。第 22 行“说明 rStar、rStar-Math 与 Agent Q 如何把搜索转成学习信号”与第 36 行“单元 5……把搜索输出转成参数更新”同样过度概括。建议改为“rStar 的推理时互推理验证，以及 rStar-Math/Agent Q 用搜索轨迹训练策略/价值模型”，与第 86、104 行保持一致。
- [major] `src/content/handbook/agents/found/search.md:84` — “v1 摘要 92.7%，v2 摘要 94.4%”与 arXiv 实际相反（v1/v2 94.4%，v3 92.7%）；与 `lats.md:15,180` 同源，需一并修正。
- [minor] `src/content/handbook/agents/found/search.md:64,66` — SVG 底部两个分组条的 x 范围为 6–450 与 458–754，分界落在单元 3/4 之间；但正文/desc 的分组是“前四个单元支撑推理时搜索，第五个单元把搜索转成训练信号”。建议第一条覆盖 x=6–584（单元 1–4），第二条覆盖 x=608–754（单元 5），使图示与正文一致。
- [nit] `src/content/handbook/agents/found/search.md:80` — “也把两个前提写得非常清楚：规则明确、可无限重置、算力充足”实际列了三个前提，建议改“三个前提”。
- [nit] `src/content/handbook/agents/found/search.md:82` — “组合开销与与 best-of-$n$ 采样”有重复“与”，建议删除一个。
- 结构核对：SVG 合法（viewBox 760×190，`role="img"`，`<title>`/`<desc>`/`aria-labelledby` 完整，figcaption 纯文本）；链接全部 5 个单元（且多次）；43 个站内链接、17 个 source 链接，目标均存在；含模块问题/学习目标、知识树、技术演进、先修与关联/岗位、学习路线与成果、研究前沿与开放问题、单元阅读顺序与检查方式；内容为综合与导航（四波演进、边界表、诊断路线、研究追问），不是单元摘要拼接。主题页 10,073 非空白字符，超过内容简报建议的 3,000–6,000 目标（硬门禁通过；可选择性压缩演进段与检查清单的重复）。

### agt.found.memory 主题页

- [major] `src/content/handbook/agents/found/memory.md:66,96` — 第 66 行“MemoryAgentBench……把准确检索、测试时学习、长程理解与冲突消解列为独立能力”，第 96 行“进一步把测试时学习与冲突消解独立出来”，均应为“选择性遗忘”；与 `experience.md`、`types.md`、`forgetting.md` 同源，需统一修正。
- [nit/可选] `src/content/handbook/agents/found/memory.md` 没有独立的“参考资料”小节（正文有 11 个 source 链接，硬性要求满足）；`search.md` 有独立参考资料列表，可选择性统一。主题页 8,097 非空白字符，超过建议的 3,000–6,000 目标（硬门禁通过）。
- 结构核对：SVG 合法（viewBox 760×170，`role="img"`，`<title>`/`<desc>`/`aria-labelledby` 完整，figcaption 纯文本；反馈箭头与反馈条一致）；链接全部 5 个单元；33 个站内链接、11 个 source 链接，目标均存在；含模块问题/学习目标、知识树、技术演进、先修与关联/岗位、学习路线与成果、研究前沿与开放问题、单元阅读顺序与检查方式；内容为综合（演进阶段、五单元边界表、诊断路线、四组张力），不是单元摘要拼接。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| `agt.found.search.mcts` | 无 | 无（九类齐全） | 与 `core.reasoning.search` 分工清晰；无越界；仅价值尺度/伪代码边界 minor |
| `agt.found.search.tot` | 无 | 无（九类齐全） | 与 `core.reasoning.search.tree` 分工清晰；DFS 最坏复杂度结论错误（blocker） |
| `agt.found.search.lats` | 无 | 无（九类齐全） | 与 `harness.loop`/`recovery`、`reflection` 分工清晰；LATS 版本引用错误（major） |
| `agt.found.search.llm-as-value` | keypoint 5 的“搜索自对弈训练价值模型”未实质展开（仅覆盖 PPM/搜索数据训练） | 无（九类齐全） | 与 `decision`/`reflection`/`core.rl` 分工清晰；ECE 算例错误（blocker） |
| `agt.found.search.learned-search` | 无 | 无（九类齐全） | 与 `core.rl.agentic` 分工清晰；rStar 不微调澄清到位 |
| `agt.found.memory.types` | 无 | 无（九类齐全） | 与 `vector-store`/`reflect-write` 分工清晰；138 vs 140 minor |
| `agt.found.memory.vector-store` | 无 | 无（九类齐全） | 与 `app.rag.ann`/`dense` 分工清晰；LoCoMo 35 sessions minor |
| `agt.found.memory.reflect-write` | 无 | 无（九类齐全） | 与 `forgetting`/`experience`/`reflection` 分工清晰；逐轮写入参数矛盾（blocker）；A-MEM“双向链接”需复核 |
| `agt.found.memory.forgetting` | 无（按数据 keypoint 覆盖；keypoint 5 的“冲突消解是独立能力维度”与 MemoryAgentBench 四能力不一致，需主代理复核数据） | 无（九类齐全） | 与 `app.product.memory` 分工清晰；MemoryAgentBench 四能力误述（major） |
| `agt.found.memory.experience` | **keypoint 5“选择性遗忘”未覆盖**（被“冲突消解”替代） | 无（九类齐全，但“评测”节第四维度错误） | 与 `reflection.experience` 分工清晰，但两者对 MemoryAgentBench 四能力的表述互相矛盾（`reflection.experience` 正确写选择性遗忘） |

## 5. 门禁输出

- `node scripts/check-agents-topic.mjs agt.found.search`：`count: 0`，`problems: []`；files 为 topic + 5 units，全部 `problems: []`。单元非空白字符 10,976–13,228，公式 96–144，表格 22–31，伪代码 1，source 链接 7–16，站内链接 12–15；主题页 10,073 字符、43 个站内链接、17 个 source 链接。
- `node scripts/check-agents-topic.mjs agt.found.memory`：`count: 0`，`problems: []`；files 为 topic + 5 units，全部 `problems: []`。单元非空白字符 11,599–14,462，公式 93–136，表格 22–35，伪代码 1，source 链接 13–22，站内链接 13–21；主题页 8,097 字符、33 个站内链接、11 个 source 链接。
- 说明：该门禁只覆盖结构、frontmatter、长度、公式/表格/伪代码、站内链接与 source ID、格式禁令；不校验来源语义、论文数字与 keypoint 覆盖，因此上述 blocker/major 不会被 `count: 0` 捕获。另手工核对：所有 frontmatter 的 `uid/kind/title/order/reviewed/status` 与 `agents.json` 一致；无 H1、标题无公式、无占位语、表格公式无裸 `|`、figcaption 纯文本；跨文件 28 字 shingle 仅命中 frontmatter 样板，无正文长段复制。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/agents/found/search/llm-as-value.md:158` — ECE 算例把 40×0.55=22 个成功/18 个失败写成“22 个其实会失败” — 改为“约 18 个会失败（22 个成功）”。
2. [blocker] `src/content/handbook/agents/found/search/tot.md:131` — DFS 最坏调用数误写成 BFS 束公式 $O(k[1+(L-1)b](1+m))$ — 改为 $O(k^L(1+m))$（或预算 $B$ 截断）；空间按栈实现为 $O(kL)$（只保存路径为 $O(L)$）。
3. [blocker] `src/content/handbook/agents/found/memory/experience.md:23,106-113,185,195,213,220,225` — keypoint 5“选择性遗忘”未覆盖，被“冲突消解”替代 — 第四维度改为“选择性遗忘”，重写第 106-113 行及自测/前沿/参考/覆盖检查；并与第 5 项同步。
4. [blocker] `src/content/handbook/agents/found/memory/reflect-write.md:144,183,210` — 逐轮写入输出 250 token 与 $\rho=0.10$ 矛盾 — 改为 30 token、$C_w=890$、总成本 890,000、节省 53.93%，并改写“节省主要来自提示开销”一句；若坚持 250 token，需明确逐轮模式 $\rho\approx0.83$ 并重算/改写解释。
5. [major] `src/content/handbook/agents/found/memory.md:66,96`、`src/content/handbook/agents/found/memory/types.md:215`、`src/content/handbook/agents/found/memory/forgetting.md:15,238,266,271`（及 `experience.md` 同步） — MemoryAgentBench 四项能力被误述为含“冲突消解” — 改为“准确检索、测试时学习、长程理解、选择性遗忘”；冲突消解是 Accurate Retrieval 下的 FactConsolidation 任务；建议同时复核 `agents.json` `memory.forgetting` keypoint 5 的措辞。
6. [major] `src/content/handbook/agents/found/search/lats.md:15,180`、`src/content/handbook/agents/found/search.md:84` — LATS arXiv 版本号反了 — v1/v2 摘要 94.4%，v3 摘要 92.7%。
7. [major] `src/content/handbook/agents/found/search.md:12`（并 `:22,36`） — 把 rStar 写成“用搜索轨迹训练策略与价值模型”/“转成学习信号”/“转成参数更新” — 改为“rStar 推理时互推理验证；rStar-Math/Agent Q 训练策略/价值模型”，与 `:86,:104` 及 `learned-search.md` 一致。
8. [minor] `src/content/handbook/agents/found/memory/vector-store.md:128,208` — LoCoMo 35 个会话是“至多”而非“平均” — 改为“至多 35 个会话、平均 300 轮与 9K token”。
9. [minor] `src/content/handbook/agents/found/memory/types.md:15` — 138 轮依赖 1,000 token 初始摘要 — 补“在已有约 1,000 token 初始摘要时”或改为 140/141。
10. [minor] `src/content/handbook/agents/found/search/mcts.md:47,102` — $v\in[0,1]$ 与 AlphaZero $z\in\{-1,0,1\}$ 尺度不一致 — 注明 AlphaZero 使用 $[-1,1]$ 或映射 $z$。
11. [minor] `src/content/handbook/agents/found/search/mcts.md:114-131` — 伪代码未处理 $N(s,a)=0$、终止状态扩展与终局价值 — 补未访问动作分支、`s 非终止` 条件与终止回报分支。
12. [minor] `src/content/handbook/agents/found/search/llm-as-value.md:83` — “不要求候选独立”表述不严谨 — 改为“公式对无放回抽样做组合计算；$n$ 条样本仍需 iid 来自模型”。
13. [minor] `src/content/handbook/agents/found/search/llm-as-value.md:118,235` — 把 rStar-Math 自演化写成“搜索自对弈训练价值模型” — 改为“搜索数据/自演化训练”，并复核 `agents.json` keypoint 5。
14. [minor/需复核] `src/content/handbook/agents/found/memory/reflect-write.md:15,41,177,195,207,221,228` — A-MEM“双向链接”未在论文摘要/正文找到 — 核对附录/代码，否则改为“动态链接/互联笔记网络”；同步复核数据 keypoint 4。
15. [minor] `src/content/handbook/agents/found/memory/types.md:245`、`src/content/handbook/agents/found/memory/vector-store.md:243` — 误区条数写错（4 实为 5；5 实为 6） — 改为五条/六条。
16. [minor] `src/content/handbook/agents/found/search.md:64,66` — SVG 底部分组条与“前四单元 vs 第五单元”不对齐 — 第一条改 x=6–584，第二条改 x=608–754。
17. [nit] `src/content/handbook/agents/found/search.md:80,82` — “两个前提”实为三个；“与与”重复 — 改为“三个前提”并删一个“与”。
18. [nit/可选] `src/content/handbook/agents/found/memory.md` — 无独立“参考资料”小节；两主题页均超过建议长度 — 可选择性统一/压缩，非阻断。

## 7. 亮点与总体判断

**亮点（可保留的优质内容）**

- 搜索主题的推导链完整且可复算：MCTS 的 Hoeffding→UCB1→UCT 推导与联合界、ToT 的候选/调用账本与保留概率 $p_{\text{retain}}$ 推导、LATS 的每成功任务盈亏平衡推导、LLM-as-value 的 ECE/选择期望/pass@k、learned-search 的复合误差与数据产出/摊销账本，全部通过了独立复算（除上述已列错误）。
- 记忆主题的量化账本扎实：128k 窗口的容量与递归摘要稳态、0.995 逐小时半衰期、top-k 覆盖率与噪声稀释、10 万条存储/扫描、摘要摊销与回本点、贝叶斯冲突后验、双时间版本表与四个查询、$R_0=Qqb$ 中毒放大、Wilson 区间与坏技能概率，均为可复算且中间量完整的好例子。
- 来源与证据类型总体规范：所有引用 source ID 存在，证据标签（预印本/同行评议/会议/期刊版）与 `sources.json` 一致；ToT、LATS、rStar、rStar-Math、Agent Q、SEP、LongMemEval、LoCoMo、Zep、A-MEM、Generative Agents 的关键数字均经 arXiv 摘要/正文核验（LATS 版本映射除外）；每单元均有 2024+ 来源支撑前沿讨论。
- 边界意识强：`learned-search.md` 明确 rStar 不微调；`vector-store.md` 明确 MemGPT“换页”只是比喻；`forgetting.md` 的双时间版本表把“事件时间/系统时间”讲透；各单元均有 5–6 条真反例与可核对的自测答案。
- 主题页承担了综合与导航职责：四波演进/演进阶段、单元边界表、诊断路线、学习成果、研究前沿、检查方式齐全，SVG 结构合法，链接覆盖全部单元，不是单元摘要拼接。自动门禁两主题均 `count: 0`，无正文长段复制。

**总体判断**

- 结构门禁全部通过，但存在 4 个 blocker、3 个 major 与若干 minor，主要集中在“手算数字/参数一致性”“MemoryAgentBench 四能力来源误读”“rStar 训练表述”与“LATS 版本引用”。建议结论为 **Fail，修复 §6 第 1–7 项后复验**；修复后预期可通过。
- 残余风险与数据层提示：`agents.json` 中 `memory.forgetting` keypoint 5（冲突消解为独立能力维度）、`search.llm-as-value` keypoint 5（搜索自对弈训练价值模型）、`memory.reflect-write` keypoint 4（A-MEM 双向链接）、`search.learned-search` keypoint 1（“借搜索数据提升推理”易被读成训练）均建议主代理一并复核；LATS 的 source 链接未固定 arXiv 版本，建议在正文保留“v1/v2/v3”说明或在来源元数据中标注版本。部分单元超过 7,000–11,000 字符目标（vector-store 14,462、forgetting 13,821、learned-search 13,228 等），但内容密度高、无注水，非阻断项。

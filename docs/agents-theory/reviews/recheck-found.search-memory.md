# 搜索与树搜索（agt.found.search）与记忆机制（agt.found.memory）修复复验报告

- 复验日期：2026-12-25
- 复验范围：针对 `docs/agents-theory/reviews/agt.found.search-memory.md` §6 的 18 项必须修复清单（含 §2 对应发现），逐项复验 `agt.found.search`（主题页 + 5 个单元）与 `agt.found.memory`（主题页 + 5 个单元）的修复，以及 `src/data/knowledge/domains/agents.json` 中被点名的 keypoint；未修改除本文件外的任何文件。
- 复验方法：逐项读取修复后的段落并核对措辞；用 node/python 复算 ECE、逐轮/批量摘要成本与节省比例；用 arXiv API 复核 LATS v1/v2/v3 摘要；用 arXiv 2507.05257v4 全文复核 MemoryAgentBench 的四项能力及 FactConsolidation 的数据集归属；运行 `node scripts/check-agents-topic.mjs agt.found.search` 与 `node scripts/check-agents-topic.mjs agt.found.memory`；全文检索残留错误措辞（`双向链接`、`1,550`、`73.55`、`250 token`、`两个前提`、`与与`），均无命中。

## 1. 复验总表

| 编号 | 原发现（级别） | 状态 | 证据（file:line） |
| --- | --- | --- | --- |
| 1 | [blocker] `llm-as-value.md` ECE 算例把 18 个失败写成 22 个 | fixed | `src/content/handbook/agents/found/search/llm-as-value.md:158` 已改为“约 18 个其实会失败（22 个成功）”；复算 $40\times0.45=18$、$40\times0.55=22$，ECE $=0.16+0.03+0.03=0.22$ |
| 2 | [blocker] `tot.md` DFS 最坏复杂度误用 BFS 束公式 | fixed | `src/content/handbook/agents/found/search/tot.md:131` 已改为候选数 $\sum_{t=1}^{L}k^t=O(k^L)$、最坏调用数 $O(k^L(1+m))$（预算截断 $O(B)$），空间 $O(kL)$（仅路径 $O(L)$），与第 77、149 行一致 |
| 3 | [blocker] `experience.md` keypoint 5“选择性遗忘”未覆盖 | fixed | `src/content/handbook/agents/found/memory/experience.md:23,106-115,187,197,214-215,222,227` 均改为“准确检索、测试时学习、长程理解与选择性遗忘”，并新增选择性遗忘触发/风险/评测要求（:113-115） |
| 4 | [blocker] `reflect-write.md` 逐轮写入输出 250 token 与 $\rho=0.10$ 矛盾 | fixed | `src/content/handbook/agents/found/memory/reflect-write.md:144,183,210` 已改为 30 token、$C_w=300+500+3\times30=890$、总成本 890,000、节省 53.93%；复算一致；输出成本两方案同为 90,000，提示成本减少 480,000，解释已同步改写 |
| 5 | [major] MemoryAgentBench 四项能力被误述为含“冲突消解” | partially fixed | 四能力列表已在 `memory.md:66,96`、`types.md:215`、`forgetting.md:15,93,240,268,273`、`experience.md:23,108,197,215,227`、`memory.md:118` 改为含“选择性遗忘”；**但修复新增/保留了“FactConsolidation 属于准确检索维度”的错误归属，见 §2 剩余问题 1** |
| 6 | [major] LATS arXiv 版本号引用反了 | fixed | `lats.md:15,180` 与 `search.md:84` 已改为“v1 与 v2 摘要均为 94.4%、v3 摘要为 92.7%”；2026-12-25 arXiv API 复核 v1=94.4%、v2=94.4%、v3=92.7%，一致 |
| 7 | [major] `search.md` 把 rStar 写成用搜索轨迹训练策略/价值模型 | fixed | `search.md:12,22,36` 已改为“rStar 的推理时互推理验证、rStar-Math 与 Agent Q 用搜索轨迹训练策略与价值模型”，与 `:86,104` 及 `learned-search.md` 一致 |
| 8 | [minor] `vector-store.md` LoCoMo 35 个会话写成“平均” | fixed | `src/content/handbook/agents/found/memory/vector-store.md:128,208` 已改为“至多 35 个会话、平均 300 轮与 9K token” |
| 9 | [minor] `types.md` 138 轮依赖 1,000 token 初始摘要 | fixed | `types.md:15,202` 已补“在已有约 1,000 token 初始摘要时”；$\lfloor(112{,}000-1{,}000)/800\rfloor=138$，第 139 轮 $138\times800+1{,}000+800=112{,}200>112{,}000$ 正确 |
| 10 | [minor] `mcts.md` $[0,1]$ 与 AlphaZero $[-1,1]$ 尺度不一致 | fixed | `mcts.md:47` 已注明经典 MCTS $[0,1]$、AlphaZero $[-1,1]$；`:104` 补充 $(z+1)/2$ 映射与“两种尺度不能混用” |
| 11 | [minor] `mcts.md` 伪代码未处理 $N(s,a)=0$、终止扩展与终局价值 | fixed | `mcts.md:121-130`：第 5-6 行先选未访问动作；第 4、10 行均含 `s 非终止` 与 `depth(s) < D`；第 12-13 行终止状态取 `terminal(s)`，其余取 `evaluate(s)` |
| 12 | [minor] `llm-as-value.md` “不要求候选独立”表述不严谨 | fixed | `llm-as-value.md:83` 已改为“对从 $n$ 条样本无放回抽 $k$ 条的精确组合计算；$n$ 条样本本身仍需 iid 来自模型，否则不是无偏估计，且 $n$ 太小时方差很大” |
| 13 | [minor] 把 rStar-Math 自演化写成“搜索自对弈训练价值模型” | fixed | `llm-as-value.md:118,235` 已改为“搜索数据/自演化训练（rStar-Math）”；`agents.json` `agt.found.search.llm-as-value` keypoint 5 同步为“过程偏好模型或搜索数据/自演化训练” |
| 14 | [minor] A-MEM“双向链接”未在论文证实 | fixed | `reflect-write.md:15,41,177,195,207,221,228` 已改为“动态链接/互联笔记网络”；`agents.json` `agt.found.memory.reflect-write` keypoint 4 同步为“动态链接”；全库检索 `双向链接` 无命中 |
| 15 | [minor] 误区条数写错（4 实为 5；5 实为 6） | fixed | `types.md:245` 改为“五条误区”（正文 `:202-206` 共 5 条）；`vector-store.md:243` 改为“六条误区”（正文 `:197-202` 共 6 条） |
| 16 | [minor] `search.md` SVG 底部分组条与“前四单元 vs 第五单元”不对齐 | fixed | `search.md:64` 第一条 `x=6 width=578`（6–584，对应单元 1–4 结束于 584）；`:66` 第二条 `x=608 width=146`（608–754，对应单元 5） |
| 17 | [nit] `search.md` “两个前提”实为三个；“与与”重复 | fixed | `search.md:80` 改为“三个前提”；`:82` 改为“组合开销与 best-of-$n$ 采样”，无重复“与” |
| 18 | [nit/可选] `memory.md` 无独立参考资料小节；两主题页超建议长度 | partially fixed（非阻断） | `memory.md:113-121` 已新增“参考资料”小节；门禁字符数 `search.md` 10,123、`memory.md` 8,589，仍高于 3,000–6,000 建议目标，但硬门禁通过，原报告已标为可选 |

## 2. 剩余问题

### 剩余问题 1（major，`agt.found.memory`）：FactConsolidation 被错误归属到“准确检索”，实为“选择性遗忘”数据集

- 位置：
  - `src/content/handbook/agents/found/memory/experience.md:110,197,215,227`
  - `src/content/handbook/agents/found/memory/types.md:215`
  - `src/content/handbook/agents/found/memory/forgetting.md:15,93,240,268,273`
  - `src/content/handbook/agents/found/memory.md:66`
  - `src/data/knowledge/domains/agents.json` `agt.found.memory.forgetting` keypoint 5
- 问题：第 5 项修复把四能力列表改对为“准确检索、测试时学习、长程理解、选择性遗忘”，但在括号/解释中反复写入“FactConsolidation 冲突消解任务属于准确检索维度”“冲突消解是准确检索下的 FactConsolidation 任务”“准确检索（含 FactConsolidation 冲突消解任务）”。核对 `sources.json` 指向的 arXiv `2507.05257v4` 全文：摘要四项核心能力为 accurate retrieval、test-time learning、long-range understanding、selective forgetting；§3.1 “Datasets for Selective Forgetting (SF)”明确写 “we construct a new dataset called FactConsolidation”；Table 2 将 FactConsolidation-SH/MH 列在 “Selective Forgetting” 下；Appendix B.1 的 Accurate Retrieval 数据集为 SH-Doc QA、MH-Doc QA、LongMemEval、EventQA，不含 FactConsolidation；Appendix B.4 写 “We evaluate the SF via two datasets: Single-Hop FactConsolidation and Multi-Hop FactConsolidation”。因此 FactConsolidation 是选择性遗忘（SF）维度的任务/数据集，不是准确检索维度。另注意 `src/content/handbook/agents/found/limits/context-rot.md:100` 已正确写“选择性遗忘以 FactConsolidation 任务评测事实冲突后的更新（早期版本曾用 conflict resolution 的表述，v4 改为 selective forgetting）”，当前 memory 文件与该文件互相矛盾。
- 说明：该错误源于原复核报告 §2/§6 第 5 项自身的表述（“冲突消解是 Accurate Retrieval 下的 FactConsolidation 任务”），主代理按报告落实后将其扩散到多个文件。
- 需要的修复：删除所有“FactConsolidation 属于准确检索/准确检索下”的表述，改为“FactConsolidation 是选择性遗忘（Selective Forgetting）维度下的任务/数据集”，或把括号移到“选择性遗忘”之后，例如“准确检索、测试时学习、长程理解与选择性遗忘（FactConsolidation 冲突消解任务）”。具体需改：
  - `experience.md:110` 改为“FactConsolidation 是选择性遗忘维度下的数据集（要求按最新事实覆盖旧事实），不是与四项并列的第五项能力”；`:197`、`:215` 同步把“准确检索下/属于这一维度”改为“选择性遗忘下/属于这一维度”；`:227` 把“准确检索（含 FactConsolidation 冲突消解任务）”改为“选择性遗忘（含 FactConsolidation 冲突消解任务）”。
  - `types.md:215` 括号改为“冲突消解是选择性遗忘下的 FactConsolidation 任务”。
  - `forgetting.md:15,240,268,273` 将括号从“准确检索”移到“选择性遗忘”；`:93` 删去“FactConsolidation 属于准确检索下的任务……不应与这四项并列”，改为“FactConsolidation 属于选择性遗忘维度（要求按最新事实回答）”。
  - `memory.md:66` 将括号移到“选择性遗忘”后。
  - `agents.json` `agt.found.memory.forgetting` keypoint 5 改为“选择性遗忘是记忆评测的独立能力维度（FactConsolidation 属于选择性遗忘任务）；时序知识图谱用双时间/有效期处理事实过期与更新”。

## 3. 门禁与复算记录

- `node scripts/check-agents-topic.mjs agt.found.search`：`count: 0`，`problems: []`（6 个文件均无问题）。
- `node scripts/check-agents-topic.mjs agt.found.memory`：`count: 0`，`problems: []`（6 个文件均无问题）。
- 手算复核：
  - ECE $= (40/100)\times0.40+(30/100)\times0.10+(30/100)\times0.10=0.22$；高置信箱失败 $40\times0.45=18$、成功 $40\times0.55=22$。
  - 逐轮写入：$300+500+3\times30=890$；总成本 $1{,}000\times890=890{,}000$；批量 $40\times10{,}250=410{,}000$；节省 $1-410{,}000/890{,}000=53.9326\%$；两方案输出成本均 $3\times30{,}000=90{,}000$；提示成本差 $1{,}000\times500-40\times500=480{,}000$。
  - LATS：arXiv API 摘要 v1=94.4%、v2=94.4%、v3=92.7%。
  - MemoryAgentBench v4：四能力为 accurate retrieval、test-time learning、long-range understanding、selective forgetting；FactConsolidation 归 Selective Forgetting（见 §2 剩余问题 1）。
- 残留措辞检索：`双向链接`、`1,550`、`73.55`、`250 token`、`两个前提`、`与与` 在 `found/search*` 与 `found/memory*` 中均无命中。

## 4. 最终结论

| 主题 | 结论 | 说明 |
| --- | --- | --- |
| `agt.found.search` | **Pass（修复已验证）** | §6 第 1、2、6、7、10–13、16、17 项全部修复且复算/来源核对一致；无剩余 blocker/major。 |
| `agt.found.memory` | **Fail（仍有 1 个 major）** | §6 第 3、4、8、9、14、15 项已修复；第 5 项四能力列表已改对，但修复新增/保留了“FactConsolidation 属于准确检索”的错误归属（4 个单元 + 主题页 + 数据 keypoint 共 11 处），与 arXiv 2507.05257v4 不符且与 `limits/context-rot.md:100` 矛盾，需按 §2 修正后复验。 |

剩余 blocker/major 统计：`agt.found.search` 0 个；`agt.found.memory` 1 个 major（FactConsolidation 归属错误）。合计 1 个。

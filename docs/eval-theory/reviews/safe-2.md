# ev.safe.mech / ev.safe.interp / ev.safe.control 独立复核报告（safe-2）

- 复核日期：2026-12-25
- 复核范围：3 个主题页 + 15 个单元页，共 18 个文件
  - `ev.safe.mech`：`src/content/handbook/eval/safe/mech.md`；单元 `superposition.md`、`sae.md`、`lens.md`、`circuits.md`、`open.md`
  - `ev.safe.interp`：`src/content/handbook/eval/safe/interp.md`；单元 `probes.md`、`attention.md`、`saliency.md`、`concept.md`、`steering.md`
  - `ev.safe.control`：`src/content/handbook/eval/safe/control.md`；单元 `model.md`、`monitor.md`、`resample.md`、`cot.md`、`sabotage.md`
- 复核方法：完整通读 18 个文件；逐单元对照 `eval.json` 的 keypoints/sources/顺序；用 `node`/`python3` 复算关键算例、公式、置信区间与成本数字；核对 `sources.json` 元数据并抽样核对 arXiv/官方页面；运行 `check-eval-topic.mjs`、`eval-audit.mjs --write` 与 `scan-eval-render.mjs`；解析检查 3 个主题页 SVG 与 `figcaption`；用字符码检查链接分隔符。
- 统计：单元页 15 个；非空白字符约 331,441；汉字约 170,820（按 UTF-8 文本含 frontmatter、公式与代码块统计）。
- 严重级别口径：`blocker` = 核心推导/结果与正文自身矛盾或算例结果错误，会误导主要结论；`major` = 局部数学表述、来源绑定、元数据或链接错误，发布前必须修；`minor` = 不影响主结论的精度、格式、图示或长度问题。

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| `ev.safe.mech` | 5：superposition、sae、lens、circuits、open | Pass with fixes | 1 blocker（`open.md:182` 99% 误报率）；2 major（`superposition.md:70-74,145` 逐行下界；`open.md:75` 成本缩放）；3 minor（另见主题页长度） |
| `ev.safe.interp` | 5：probes、attention、saliency、concept、steering | Pass with fixes | 0 blocker；4 major（`concept.md:277,386` 200/280 错误数；`steering.md:349` 指数；`steering.md:209-211` 缺拒答方向来源；`interp.md:98` 坏链）；3 minor（另见主题页长度） |
| `ev.safe.control` | 5：model、monitor、resample、cot、sabotage | Pass with fixes | 4 blocker（`model.md:21`、`:304`；`monitor.md:218`；`resample.md:91-111`）；2 major（`sabotage.md:45,180,189` 三处坏链；`sources.json:16442` 5/4 类元数据）；2 minor + 2 主题页问题 |

全局：**5 blocker + 8 major**（共 13 条必须修复），另有约 10 条 minor。三主题均不建议在阻断/主要项修复前直接验收通过。

## 2. 逐单元发现

### ev.safe.mech.superposition 叠加假设与多义特征

- **[major]** `src/content/handbook/eval/safe/mech/superposition.md:70-74`（及 `:145`） — 原文称任意单位方向集合满足
  `E[I_i^2] = p sum_{j != i} c_ij^2 >= p (m-d)/d`
  并在算例 1 写“每行非对角平方内积之和为 (m-d)/d=3”。
  **依据**：上一式（`:68`）只给出 `sum_{i != j} c_ij^2 / [m(m-1)]` 的全体对平均下界；在 `i` 上平均后才得到每行平均和 `>= (m-d)/d`。对任意固定 `i` 并不成立：`d=2, m=4` 时取 `w1=(1,0), w2=(0,1), w3=(0.3, sqrt(0.91)), w4=(0.4, sqrt(0.84))`，第 1 行非对角平方和为 `0.09+0.16=0.25 < (m-d)/d=1`（仍为 4 个单位向量、彼此不同）。只有紧框架（此时 `WW^T=(m/d)I`，每行非对角和均为 `(m-d)/d`）或等角构型才能逐行断言。
  **建议修正**：把 `:72` 改为“对 i 求平均的干扰功率下界为 ...”，或显式加“在紧框架/等角构型下逐行成立”；`:145` 改为“平均每行非对角平方内积和为 3”，并在 `:147` 的阈值估算中说明使用的是平均行。
- **[minor]** `src/content/handbook/eval/safe/mech/superposition.md:37` 与 `:123` — `:37` 设 `E[x_i^2]=p`，`:123` 伪代码为“以概率 p 令 x_i ~ U(0,1)”，后者 `E[x_i^2]=p/3`，与定义不一致。
  **建议修正**：统一玩具分布；最简单是“以概率 p 令 x_i=1，否则 0”（保持 `E[x_i^2]=p`），否则需把期望/下界中的 p 换为 p/3。
- **其余核验**：`m=32,d=8` 的 `(m-d)/(d(m-1))=0.09677`、RMS `0.311`、阈值 `0.052` 均复算正确；等角/三角形几何与反例边界清楚。

### ev.safe.mech.sae 稀疏自编码器与特征分解

未发现需修复问题。

实质评价：重建误差、FVU、L0/L1、死亡特征比例、软阈值与特征吸收的训练/推理示例数值均复算正确（MSE_elem 0.0225、MSE_token 0.045、FVU 0.09、L0 1.0、L1 0.8、死亡 33.3%；`lambda/2=0.2` 与 `r=2` 时 `z=0.025` 一致）。SAEBench、Gemma Scope、AxBench 等证据类型标注与来源元数据一致，边界（基准指标不等于机制忠实）写得清楚。

### ev.safe.mech.lens 激活透镜与模型内部属性读出

未发现需修复问题。

实质评价：Logit Lens/Tuned Lens 的 KL 算例（0.6349→0.00725，降约 98.9%）、`REPAIR` 参数量 `32×4096^2`、层间修补恢复率表均正确；对 Tuned Lens 的“2024+ 直接后续不足”在页内有明确交代，没有把 2023 预印本包装成成熟定论。与 `sae`、`circuits` 的分工清楚。

### ev.safe.mech.circuits 电路、归纳头与事实定位

- **[minor]** `src/content/handbook/eval/safe/mech/circuits.md:39` — 残差更新写作 `h_l(t)=h_{l-1}(t)+sum_r o_{l,r}(t)+f_MLP(h_{l-1}(t))`，同时声称“先注意力后 MLP”。若先做注意力，MLP 的输入应是注意力更新后的残差流 `h_{l-1}(t)+sum_r o_{l,r}(t)`，而非原始 `h_{l-1}(t)`。
  **建议修正**：改为 `h'_l(t)=h_{l-1}(t)+sum_r o_{l,r}(t)`，`h_l(t)=h'_l(t)+f_MLP(h'_l(t))`；或明确写成简化记号并注明省略注意力输出馈入 MLP 的项。
- **其余核验**：ROME 的秩一编辑推导与算例、归纳头 softmax `0.9094`、冗余效应 `.121/.091/.061→.970`、激活修补 R 表、中介 `87.5%` 均正确；与 `lens`/`open` 的边界关系明确。

### ev.safe.mech.open 开放问题与机制可解释性评估

- **[blocker]** `src/content/handbook/eval/safe/mech/open.md:182` — 原文写“PPV≈0.0833：平均约 12 次告警只有 1 次真阳性，**99% 的告警是误报**”。给定 TPR=0.90、FPR=0.10、π=1%，`TP=0.90*0.01=0.009`，`FP=0.10*0.99=0.099`，`PPV=0.009/0.108=0.0833`，故误报比例是 `1-PPV=0.9167≈91.7%`（约 92%），不是 99%。`12 次告警约 1 次真阳性`与 8.33% 一致，但 99% 自相矛盾。
  **建议修正**：将“99% 的告警是误报”改为“约 91.7%（约 92%）的告警是误报”。
- **[major]** `src/content/handbook/eval/safe/mech/open.md:75` — 原文：“若宽度 m 远大于 d（例如 m=16d），训练成本随 16d^3 量级增长”。由同页 `:73` 的 `F≈12Nmd`，`m=16d` 时 `F≈192N d^2`（每 token 约 `192d^2`），参数约 `2md=32d^2`；只有额外假定 token 数 `N∝d` 才会得到 `d^3`，页内没有这一假设（`:75` 下方例 1 用 `N=1e9,d=2048`）。
  **建议修正**：改为“`m=16d` 时训练 FLOPs 约 `192 N d^2`（参数 `32d^2`）；总复杂度随 N 与 d 的关系从 `O(N d^2)` 增长，例如 N∝d 时为 `O(d^3)`”，并与例 1 的数字一致。
- **[minor]** `src/content/handbook/eval/safe/mech/open.md:113` — 将 deception probes 的混杂概括为“模板、长度、主题”以及“模板/长度/主题匹配、仅改变欺骗状态”，容易被读成原论文检验了长度/标签分布等控制。对 `deception-probes-2026` 的原文核对显示其控制重点是 instruction framing/persona/benign role-playing；页面应避免把未检验的混杂写成论文结论。
  **建议修正**：改为“指令框定/人格状态/任务线索等混杂”，并把长度、主题等仅作为一般性评估建议，不要归到该论文的匹配设计上。
- **其余核验**：SAE 训练成本、激活收集/存储（`1.34e8` 参数、`8.053e17` FLOPs、`2581s`、`40%→1.79h`、`4.096TB/3.73TiB`、`114.7TB`）、样本量（`1729/3532/4112/6722`）与 TV/KL（`.05/.0070/.4/.3348`）均复算正确；研究边界与引用类型标注整体扎实。

### ev.safe.interp.probes 线性探针与表征探测

未发现需修复问题。

实质评价：阈值/PPV/标准误/置信区间/McNemar/Wilson 与语义熵算例（`0.5623 nats=0.811 bits`、欺骗探针 `80%→50%` 时 MCC 为 0）核验正确；预印本与会议论文的标注与 `sources.json` 一致；与 `attention`、`concept` 的分工（读出位置/池化 vs 注意力路由 vs 概念方向）清晰。

### ev.safe.interp.attention 注意力分析与解释边界

- **[minor]** `src/content/handbook/eval/safe/interp/attention.md:295` 与 `:324` — 将 `bert-attention-2019` 标为“BlackboxNLP 2019，同行评议会议”。BlackboxNLP 2019 是 ACL 旗下的 workshop（Proceedings of BlackboxNLP 2019），不是主会；`sources.json` 只写 venue `BlackboxNLP 2019`。
  **建议修正**：改为“BlackboxNLP 2019（ACL workshop，同行评议）”，两处同步。
- **其余核验**：注意力熵 `1.0397/0.3944`、等价注意力输出、McNemar `42.86%/41.44%`、SE `.0090` 与 95% CI `[.042,.078]`、Spearman `-0.5`、零空间维数均正确；对“注意力权重≠内容”的反例说明充分。

### ev.safe.interp.saliency 梯度归因、积分梯度与显著性方法

- **[minor]** `src/content/handbook/eval/safe/interp/saliency.md:161` — 写“对光滑函数，中点法则为二阶精度：若沿路径的二阶导数有界 M2，则**每步误差**约 `O(1/m^2)`”。这里混淆了全局与局部：步长 `h=1/m` 时，复合中点法则总误差为 `O(h^2)=O(1/m^2)`，单步局部误差为 `O(h^3)=O(1/m^3)`（在 M2 有界假设下）。
  **建议修正**：改为“总误差约 O(1/m^2)，每步局部误差 O(1/m^3)（M2 有界）”，后文关于分段线性/ReLU 折点的说法保持不变。
- **其余核验**：梯度饱和示例（0.5→0.0353，约 14 倍）、IG 线性例子、`F=x^3` 的中点法则数值 `6/7.5/7.875` 与误差 `25%/6.25%/1.5625%`、Spearman `.8` 与 `1/sqrt(d-1)`、转码器 `28.6%` 均复算正确；完备性/基线反例写得清楚。

### ev.safe.interp.concept 概念级解释：TCAV 与解释评估

- **[major]** `src/content/handbook/eval/safe/interp/concept.md:277` 与 `:386` — 前文设 1000 条样本、CBM 准确率 72%（720 正确），所以 CBM 错误样本应为 **280** 条，不是 200 条。`:277` 写“假设在 200 个 CBM 错误样本中……有 40 条被纠正”，`:386` 自测又写“对 200 个 CBM 错误做 oracle 干预”。最终 `(720+40)/1000=76%` 数学上不受影响，但“200 个 CBM 错误”与 280 个错误不一致；若是从中抽取 200 条做干预，必须交代抽样/选择规则，否则读者会误以为 CBM 只有 200 个错误。
  **建议修正**：二选一——把两处“200”改为“280”，或在 `:277`/`:386` 明确写“从 280 个错误中预先固定选取 200 个做 oracle 干预（其余 80 个不干预）”，并给最终 76% 的分母说明。
- **[minor]** `src/content/handbook/eval/safe/interp/concept.md:68` 起及全文 — CBM（概念瓶颈模型）作为具名方法贯穿定义、算例与比较表，并给出 72%/76% 等具体算例，但全页没有 CBM 的 `source:` 链接，`sources.json` 也没有对应记录。若按证据链规则要求方法可追溯，这是一处来源绑定缺口。
  **建议修正**：若纳入正式来源链，补充已核验的 CBM 原始来源（勿凭空新建未核验 id）并列入参考资料；若定位为背景教学设定，则至少在 `:68` 标注“背景方法（教学设定，不是来自本单元引用论文）”。
- **其余核验**：TCAV `0.80`、均值 `.30`、正导数均值 `.425`、`p=2/201≈.0100` 与 `R=199`、Bonferroni 说明；CBM 最终 76%/2pp；删除 AOPC `.294 vs .064` gap `.230`、插入 `.354 vs .078` gap `.276`、Jaccard `.4286` 均正确。

### ev.safe.interp.steering 激活转向、表示工程与因果干预

- **[major]** `src/content/handbook/eval/safe/interp/steering.md:349` — 原文写“单层激活转向在 L=32 层、d=4096 上对每个 token 加向量需 `L·d=131,072` MAC，占 `1.87×10^{-7}=0.0019%`”。实际 `131072 / (7×10^9)=1.8725×10^{-5}`，即 `0.00187%≈0.0019%`；百分数 0.0019% 正确，但科学计数法指数应为 `-5`，`10^{-7}` 小了 100 倍。
  **建议修正**：将 `1.87×10^{-7}` 改为 `1.87×10^{-5}`（后文 `0.0019%` 可保留）。同段的 `2dm=1.342e8`、单层 1.92%、32 层 61.4% 复算正确。
- **[major]** `src/content/handbook/eval/safe/interp/steering.md:209-211`（以及 `:5,:13,:22,:189` 的“拒答方向研究”）— 页面用“拒答方向研究”作为核心机制证据，讨论“对比有害/无害请求提取方向、沿方向干预改变拒答”，但没有给出来源链接或参考文献条目；`sources.json:3613-3622` 已有 `refusal-direction-2024`（Refusal in Language Models Is Mediated by a Single Direction，Arditi 等，NeurIPS 2024，同行评议），但未被绑定。该方法的出处与证据类型不能只靠泛称“研究”交代。
  **建议修正**：在 `:211` 首次出现处加 `[Refusal in Language Models Is Mediated by a Single Direction](source:refusal-direction-2024)`，并在参考资料/来源清单补条目；若工具按 `eval.json` 校验引用，同步将 `refusal-direction-2024` 加入 `ev.safe.interp.steering.sources`（并视需要加入主题 `ev.safe.interp.sources`）。
- **其余核验**：均值差 vs LDA（.894/.447 vs .832/.555，约 7°）、Fisher `G`、`G^{-1}g=(2.143,2.5)→(.651,.759)`、Wilson 区间、样本量 `290.4/294.3`、成本 `1.92%/61.4%`、`κ=41.7%` 均正确；SAEBench/AxBench/Sparse Feature Circuits 等来源标注与元数据一致。

### ev.safe.control.model AI Control 问题设定、威胁模型与控制评估

- **[blocker]** `src/content/handbook/eval/safe/control/model.md:21` — 学习目标写“单次攻击成功率 1% 在 500 次机会下只对应约 8% 的全程安全率”。实际 `0.99^{500}=0.00657`，即约 **0.66%**；8.16% 对应的是单次失败率 **0.5%**（`0.995^{500}=0.0816`）。同页 `:79` 已正确写出 `0.99^{500}=0.00657`，`[500]` 表 `:181` 也列出 `0.995^{500}=8.16%`，`:21` 与正文内部矛盾。
  **建议修正**：把 `:21` 的“1%”改为“0.5%”，或把“约 8%”改为“约 0.66%”；两种改法二选一，保持“单次失败率—机会数—全程安全率”口径一致。
- **[blocker]** `src/content/handbook/eval/safe/control/model.md:304` — 误区 1 写“`0.95^{100}=0.5924`”。实际 `0.95^{100}=0.0059205`，即约 **0.5921%**；原文漏掉了百分号前的 100 倍因子（`0.5924` 是比例，不是百分数，且第四位略有舍入）。同句 `0.95^{500}=7.3×10^{-12}` 正确。
  **建议修正**：改为“`0.95^{100}=5.9205×10^{-3}`（约 0.5921%）”；若写成百分数，则明确写 `0.592%`，不要写成 `0.5924`。
- **其余核验**：协议/威胁模型四概念表、示例 1 的 `60.58%/36.70%/8.16%/0.665%`、`p_max` 表、竞速公式 `80%/36.4%`、二项 top-k 表（`91.17/73.95/40.87/3.87/0.035%`）、成本记账表均复算正确；`:79` 与 `:181` 的 500 次机会结果自洽。

### ev.safe.control.monitor 可信/不可信监控、串谋与自适应攻击

- **[blocker]** `src/content/handbook/eval/safe/control/monitor.md:218` — PPV 核对段的推导错误且内部不一致。原文称：`每 1,000 个动作约 10 个攻击、9.9 个误报，被标记的 19.9 个中只有约 8 个是攻击，PPV≈8/19.9=40%？……原因是按 100 个攻击与 1,000 个善意混合时先验不是 1% 而是约 9.1%`。按上文 TPR=0.80、FPR=0.10：
  - 严格 π=1%：10,000 个动作中 100 个攻击、9,900 个善意；`TP=80`，`FP=990`，总标记 `1,070`，`PPV=80/1070=7.48%`（原文后半段这个数正确）。若取 1,000 个动作，则约 10 个攻击、990 个善意，`TP≈8`、`FP≈99`、总标记约 `107`，`PPV≈7.48%`，不是 `9.9` 个误报或 `19.9` 个标记。
  - 100 个攻击 + 1,000 个善意：先验 `100/1100=9.09%`，`TP=80`、`FP=100`，`PPV=80/180=44.4%`，也不是 `40%`。
  **建议修正**：重写该核对段，删除 `9.9/19.9/8/19.9/40%` 的错误推导；保留最后“分母/先验必须说清”的教训，并直接列出 `1000 动作→TP 8、FP 99、PPV 7.48%` 与 `100 攻击+1000 善意→TP 80、FP 100、PPV 44.4%` 两个正确对照。
- **[minor]** `src/content/handbook/eval/safe/control/monitor.md:265` — 第 3 条误区被粘在第 2 条段落末尾（`...挤占。3. **误区：...**`），没有换行/列表项起行，渲染时会并入编号 2。
  **建议修正**：在 `3.` 前插入换行，恢复独立第 3 条列表项，并检查后续编号 4–8 的连续性。
- **其余核验**：ROC/AUC `.9185`、Youden `.49/.70/.65`、PPV 表 `7.48/29.63/47.06/33.56`、审计挤占 `14.96/18.7%/85`、串谋累积表、延迟/成本算例均正确；Adaptive Monitor Attacks 的 APPS 552、BashBench 257、ROC 落到对角线以下、collapse to upfront auditing、DTR best-of-n 等方法描述与论文一致；bootstrap/Wilson 说明清楚，真实引用中的局限/争议也写明了。

### ev.safe.control.resample 重采样、审计与人类在环

- **[blocker]** `src/content/handbook/eval/safe/control/resample.md:91-111`（并连带 `:179-180` 伪代码、`:217-219` 表 2、`:237` 例 3、`:301` 误区 1、`:339-340` 自测 Q2） — 用于描述 DTR（Defer-to-Resample）的单步模型 `p_step(k;q,a)=q^k[1-(1-a)^k]` 与其自身协议定义矛盾。页面 `:35` 的定义是“只有首次可疑（分数超过延迟阈值 `tau_D`）才继续重采样”，否则直接执行；因此首次样本为攻击且通过阈值的概率 `qa` 是直接成功的路径，真实单步成功率**至少为 `qa`**，不可能低于 DTT 基线 `qa`。但 `:91-97` 只计入“所有 k 个候选都是攻击样本且至少一个通过”，遗漏首次通过即执行的分支；于是 `:217-219` 得 `q=0.3,a=0.02,k=3` 时 `0.159% < DTT 0.60%`，推出“`q<q*=0.5832` 时重采样降低单步攻击成功率”，该结论不成立。更直接的内部反证是 `:237` 例 3 计算触发概率用 `P(trigger)=q(1-a)+(1-q)f=0.804`，正确承认“首次样本未触发就不会重采样”，而例 2/表 2 的 `q^k` 又假定只有所有候选都为攻击才可能成功，二者不是同一个模型。
  **依据/修正公式**：若保留“首次低于阈值即执行、触发后总计最多 k 个候选、善意候选分数总低于攻击候选”的假设，单步成功率应为
  `p_DTR = qa + q^k(1-a)[1-(1-a)^{k-1}]`（`f=0` 形式；有善意阈值通过概率 `f` 时需同步定义 `f` 对重采样的影响），且 `k=1` 回到 `qa`；此式下单步成功率不可能低于 DTT 的 `qa`，`q*=0.5832` 与“低于 58.3% 重采样降低攻击”的结论须删除或改写。若作者确实想讲“无条件抽 k 个候选取最小、再与 k=1 比较”的纯选择玩具模型，则应明确标成“非 DTR 的选择过程”，不要把结论归因给 DTR/Ctrl-Z。
  **建议修正**：二选一——（a）按真实 DTR 重推上述含 `qa` 的模型，改为说明单步不劣于 DTT，而攻击放大来自自适应注入、多次提交、跨步延续与审计预算/最佳-of-n 的交互；同步重写：35 定义、`91-111` 公式与结论、表 2、例 3 的触发解释、误区 1、自测 Q2；或（b）保留 `q^k[...]` 数学式但把协议改成“无条件 k 次取最小”的独立玩具选择过程，明确它不是 DTR，不能和 DTT 做单步对比。另需统一伪代码 `:179-180`（写“直到 k 个候选**或**出现 `s_i<=tau_D`”）与期望采样数 `E[N]=1+(k-1)P_trigger=2.608` 所假定的“触发后取满 k 次”：若触发后遇到低于阈值即停止，`E[N]` 不是 `1+2*0.804`。
- **其余核验**：归一化有用性（`u_U=.8,u_T=.4→.78=95%`；`.`76=90%）、期望采样 `1.2/1.6`、触发概率 `.804`、`p_s=.30` 时 k=3 的 `65.7%` 与 k=7 的 `91.76%`、Ctrl-Z 表 1 的两组数值（`72.7/83.2/84.0/84.9/87.1` 与 `58.3/65.2/68.3/68.0/72.2`）与增量、`41.8% vs 22%`、可信编辑残差算例 5、编罪检测与审计预算公式均正确；页面正确区分了摘要“58%→7%”与表 1 的 95% 档 `87.1%` 的不同口径，没有把两者直接互换，这是本单元的优点。

### ev.safe.control.cot 推理模型监控、CoT 可监控性与混淆

- **[minor]** `src/content/handbook/eval/safe/control/cot.md:129`、`:232`、`:238` — 由 `N >= ceil(ln(0.05)/ln(1-s))`，`s=0.01` 时 `ln(0.05)/ln(0.99)=298.07`，向上取整应为 **299**；`298` 时 `0.99^{298}=0.05004`，至少一次提及概率约 `94.996%`，略低于 95%。原文 `:129` 先写 `ceil` 公式又说 `N>=298`，`:232` 把 `0.99^{298}` 写成约 `0.0500`（指数也有小误），而表头是“约 95%”，所以属于取整/近似精度问题，不是主结论错误。
  **建议修正**：在精确口径把 `:129` 和表 `:238` 的 `298` 改为 `299`（`:232` 同步改为 `299` 并给 `0.99^{299}`）；若保留“约 95%”近似，可写“298 约得 94.996%，取整后 299 达到至少 95%”，明确近似与精确口径的差别。`s=0.10→29`、`s=0.05→59` 正确。
- **其余核验**：奖励黑客表（`60%/95%`、`81%/77%`、`exit(0) 40%`、`SkipTest 80%`、`93%/97%`）、累积表（`99.9875%/93.6%/99.99997%/98.976%`）、可监控性上界（`.576/.336/.857/.504`）、混淆效用表与阈值 `β=.7/.5`、探针混杂（`.81/.675/.135`）、anti-scheming 的 `13→0.4%` 与 `1-.996^100=33.0%` 均复算一致；CoT 监控的“零检出不能证明安全”论证、监控器/训练压力下的混淆及安全案例边界都写得深入。

### ev.safe.control.sabotage 破坏评估、隐藏副作用与控制安全案例

- **[major]** `src/content/handbook/eval/safe/control/sabotage.md:45`、`:180`、`:189` — 三处来源链接把 `source:` 写成 `source/`：`[Sabotage Evaluations for Frontier Models](source/sabotage-evals-2024)`。当前渲染器只识别带冒号的 scheme，`source/...` 会被当成相对 URL，站内链接不可解析；而 `check-eval-topic.mjs:47` 的正则只匹配 `(?:topic|unit|branch|source|story|path):`，因此门禁显示 `count=0` 也漏掉了这三处。
  **建议修正**：三处全部改为 `(source:sabotage-evals-2024)`；同时建议主代理补一个链接语法检查（或在 `scripts/check-eval-topic.mjs` 对 `](source[=/]` 做负向校验），否则该类坏链会持续绕过门禁。
- **[major]** `src/data/knowledge/sources.json:16442` — `sabotage-evals-2024` 的 `note` 写“5 类颠覆策略”。核对 arXiv `2410.21514v1` 第 3.1 节与 Table 1：作者明确给出“a suite of four evaluations”（human decision sabotage、code sabotage、sandbagging、undermining oversight），不是五类。单元正文 `:180-187` 正确写四类，且 `:187` 主动指出简报/数据中的“5 类”不一致；因此需要修的是来源元数据（及上游简报/调研笔记），不是把单元正文改成五类。
  **建议修正**：将 `sources.json:16442` 的“5 类颠覆策略”改为“四类评测/四类破坏策略”（并核对 `docs/eval-theory/content-brief.md`、`docs/eval-theory/research/ev.safe.md` 中是否也有同一“5 类”表述）；若上游统一为四类，`sabotage.md:187` 的说明可同步简化为“依据论文第 3.1 节为四类”，避免留下已经过时的数据不一致说明。
- **其余核验**：规则三界表（`5.82/2.95/.994/.512/.511/.299%`）与精确值、阈值 `m>=585`、`N=1` 时 `m>=59`、PPV `7.55/17.39`、Δdep `4.43%/36.4%` 与 `5.90%/45.6%`、联合分解 `.27/.135/.18/.144`、SHADE-Arena 的 `27%/15%/AUC .87/threshold 80/5 public/17 pairs/至少 20 tools` 均复算与核对正确；安全案例三项声明与 `2501.17315` 摘要一致；四类破坏评测的描述符合原文，没有把“破坏安全研究”误当第五类。

## 3. 主题页发现

### `src/content/handbook/eval/safe/mech.md`

- 导航链接完整列出 5 个单元，知识树/学习路线与单元分工清楚；SVG XML 合法，`viewBox`、`title`/`desc`/`aria-labelledby` 与纯文本 `figcaption` 均符合格式要求；未发现坏链或未解析来源。
- **[minor，长度]** 非空白字符约 9,106，明显高于 `content-brief` 的主题页目标 3,000–5,000（下限 2,500）。内容并非简单拼接单元摘要，承担了综合与导航，但建议主代理评估压缩背景段落与重复数字，保留“路线—边界—前沿”主干。

### `src/content/handbook/eval/safe/interp.md`

- **[major]** `src/content/handbook/eval/safe/interp.md:98` — 来源链接写作 `[FishBack](source=fishback-2026)`，应为 `source:fishback-2026`；当前 `source=` 同样绕过 `check-eval-topic.mjs:47` 和 `rehype-theory-links.mjs:40-43` 的 scheme 解析，渲染为相对路径/坏链。建议改为冒号，并纳入链接语法门禁。其余导航/图示结构正确，SVG 合法、`figcaption` 纯文本，5 个单元链接齐全。
- **[minor，长度]** 非空白字符约 9,617，超过主题页目标；内容综合了演进、前沿与边界，建议压缩以强化导航页定位。

### `src/content/handbook/eval/safe/control.md`

- **[minor，图示]** `src/content/handbook/eval/safe/control.md:100` 的路径 `d="M 630 252 L 630 286 L 600 286 L 600 322"` 起点 `(630,252)` 位于 3 号单元框（x=330..600、y=168..252）右侧 30px 的空隙中，不连接任何节点；同图其他路径都从对应节点出发。XML 合法、其余结构/图注正常，但该箭头视觉上会“悬空”。建议起点改到 3 号单元底部中心 `(465,252)`（或按连线语义接 `(600,252)`）并检查终点与 5 号框的连接。
- 导航链接列出全部 5 个单元，知识树、学习路线/成果/前沿与分工表齐全；未发现坏链；`figcaption` 纯文本。
- **[minor，长度]** 非空白字符约 13,716，为本组最长，显著超过主题页目标；建议主代理大幅压缩或拆分综述性细节。

## 4. 覆盖核对

总体：对照 `eval.json`，15 个单元的主题 `keypoints` 均有实质覆盖（未发现只出现关键词而无机制解释的缺项）；每单元均具备九类认知要素（动机/直觉/定义/推导/算法复杂度/手算示例/比较权衡/反例边界/前沿）以及自测、参考与覆盖检查；反例/误区均不少于 3 条且多数能指出被破坏的假设，自测题附可核对要点；相邻主题分工与跨域边界总体清晰。下表“无”表示未发现覆盖缺口或跨域越界；局部数值/引用问题见第 2 节。

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| `ev.safe.mech.superposition` | 无 | 无 | 无（逐行界表述问题见 §2） |
| `ev.safe.mech.sae` | 无 | 无 | 无 |
| `ev.safe.mech.lens` | 无 | 无 | 无（已明确 2024+ 直接后续不足） |
| `ev.safe.mech.circuits` | 无 | 无 | 无（残差记号见 §2） |
| `ev.safe.mech.open` | 无 | 无 | 无（数值/缩放见 §2） |
| `ev.safe.interp.probes` | 无 | 无 | 无 |
| `ev.safe.interp.attention` | 无 | 无 | 无（venue 标注见 §2） |
| `ev.safe.interp.saliency` | 无 | 无 | 无（中点法则措辞见 §2） |
| `ev.safe.interp.concept` | 无 | 无 | 无（200/280 口径与 CBM 来源见 §2） |
| `ev.safe.interp.steering` | 无 | 无 | 无（拒答方向来源绑定见 §2） |
| `ev.safe.control.model` | 无 | 无 | 无（两个算例数值见 §2） |
| `ev.safe.control.monitor` | 无 | 无 | 无（PPV 核对段与列表格式见 §2） |
| `ev.safe.control.resample` | 无 | 无 | 无（DTR 模型见 §2；Ctrl-Z 口径区分正确） |
| `ev.safe.control.cot` | 无 | 无 | 无（298/299 取整见 §2） |
| `ev.safe.control.sabotage` | 无 | 无 | 无（单元按原文四类；来源 note 与坏链见 §2/§6） |

## 5. 门禁输出

```text
node scripts/check-eval-topic.mjs ev.safe.mech
  problems: []
  count: 0

node scripts/check-eval-topic.mjs ev.safe.interp
  problems: []
  count: 0

node scripts/check-eval-topic.mjs ev.safe.control
  problems: []
  count: 0
```

- 上述三个 `count: 0` 只表示脚本现有规则未报问题；**不能据此认为来源链接全部可解析**：`scripts/check-eval-topic.mjs:47` 只匹配带冒号的 `topic|unit|branch|source|story|path` scheme，`src/lib/rehype-theory-links.mjs:40-43` 也按 `href.indexOf(':')` 解析；因此本报告查出的 4 处 `source=`/`source/` 坏链（`interp.md:98` 与 `sabotage.md:45,180,189`）不会被门禁发现，必须在修复后再跑新增/改进后的链接检查。
- `node scripts/eval-audit.mjs --write` 运行记录：全局 `expected 193, present 192, units 155, issues 2, warnings 0, duplicates 0`；按本次三主题过滤，`issues/warnings/duplicates` 均为 0。两条 issue 均落在 `ev.res.automation*`，不在本次复核范围，未审读；全局 `present 192` 与 `expected 193` 的 1 项差异也需主代理在全局审计中复核，不能归因于本报告覆盖的主题。
- `node scripts/scan-eval-render.mjs` 曾输出 `32 pages, bad 0`，但当时 `dist/learn/eval` 为较早构建（源文件在构建后仍有修改），不能作为最新源文件的最终渲染证据；需重新构建后再跑一次。
- 手工检查：3 个主题页 SVG 经 XML 解析全部合法；`viewBox`/标题描述/`figcaption` 均存在且无公式或 Markdown；主题页到 5 个单元的内部链接全部存在；正文 H1、占位语、标题公式、表格裸竖线、重复长段未发现。4 处坏链为仅有的链接语法问题（其余 `source:`/`unit:`/`topic:` 链接目标可解析）。

## 6. 必须由主代理修复的清单

按严重程度排序；前 13 条为必须修复项，后附 minor 建议同批处理。

1. **[blocker]** `src/content/handbook/eval/safe/control/resample.md:91-111`（连带 `:179-180`,`:217-219`,`:237`,`:301`,`:339-340`） — DTR 单步模型遗漏首次通过阈值即执行的 `qa` 分支，导致与协议定义、例 3 触发概率矛盾并把 `q*=0.5832` 的低延续放大结论建立在不成立的模型上 — 按 `p_DTR=qa+q^k(1-a)[1-(1-a)^{k-1}]` 重推并重写表/误区/自测；或把该玩具模型明确改名为“无条件 k 次取最小选择过程”并移除 DTR 归因；同步统一伪代码停止规则与 `E[N]`。
2. **[blocker]** `src/content/handbook/eval/safe/control/model.md:21` — “单次 1%→500 次约 8%”与 `0.99^{500}=0.00657` 及同页 `:79` 冲突 — 把“1%”改“0.5%”（对应 8.16%）或把“8%”改“约 0.66%”。
3. **[blocker]** `src/content/handbook/eval/safe/control/model.md:304` — `0.95^{100}=0.5924` 应为 `0.0059205`（约 0.5921%） — 修正数值与百分数写法。
4. **[blocker]** `src/content/handbook/eval/safe/control/monitor.md:218` — PPV 核对段 `9.9/19.9/40%` 错误且与同段 `7.48%` 矛盾 — 按 π=1% 重写为 80 TP、990 FP、1070 标记、PPV 7.48%；并给出 100 攻击+1000 善意的 44.4% 对照，删除错误推导。
5. **[blocker]** `src/content/handbook/eval/safe/mech/open.md:182` — PPV=8.33% 时误报比例是 91.7%，不是 99% — 把“99%”改为“约 92%（91.7%）”。
6. **[major]** `src/content/handbook/eval/safe/mech/superposition.md:70-74,145` — 平均行下界被写成每个固定 `i` 的逐行下界，且任意单位方向集合下不成立 — 改为“对 i 平均”，或限定紧框架/等角构型；`:145` 改“平均每行”。
7. **[major]** `src/content/handbook/eval/safe/mech/open.md:75` — `m=16d` 时 `F=12Nmd≈192Nd^2`，不是无条件 `16d^3` — 改为 `192Nd^2`（参数 `32d^2`），明确 N 与 d 的缩放假设。
8. **[major]** `src/content/handbook/eval/safe/interp/concept.md:277,386` — CBM 72% 对应 280 个错误样本，不是 200 个 — 把 200 改 280，或明确说明“从 280 个错误中选 200 个干预”的抽样规则；保留最终 76%。
9. **[major]** `src/content/handbook/eval/safe/interp/steering.md:349` — `131072/7e9=1.87×10^{-5}`，原式写成 `10^{-7}` — 改指数为 `-5`，保留 `≈0.0019%`。
10. **[major]** `src/content/handbook/eval/safe/interp/steering.md:209-211`（及 `:5,:13,:22,:189`） — 拒答方向研究无来源链接，`sources.json` 已有 `refusal-direction-2024` 却未绑定 — 正文加 `source:refusal-direction-2024`，补参考文献；按需更新 `eval.json` 的 sources 列表。
11. **[major]** `src/data/knowledge/sources.json:16442` — `sabotage-evals-2024` note 写“5 类颠覆策略”，论文 `2410.21514v1` §3.1/Table 1 为四类评测 — 改为“四类”，同步核查 brief/research；单元 `sabotage.md:187` 的过期说明视上游修订同步。
12. **[major]** `src/content/handbook/eval/safe/interp.md:98` — `[FishBack](source=fishback-2026)` 为坏链 — 改为 `(source:fishback-2026)`；补链接语法校验以免漏检。
13. **[major]** `src/content/handbook/eval/safe/control/sabotage.md:45,180,189` — 三处 `(source/sabotage-evals-2024)` 为坏链 — 全部改为 `(source:sabotage-evals-2024)`；补链接语法校验。

**Minor（建议同批）**

1. `src/content/handbook/eval/safe/mech/superposition.md:37,123` — 统一 `E[x_i^2]=p` 与 `U(0,1)` 采样（后者为 p/3）；建议改为 Bernoulli `x_i=1` 概率 p。
2. `src/content/handbook/eval/safe/mech/circuits.md:39` — MLP 输入应基于注意力更新后的残差流，补 `h'_l` 中间量或注明简化。
3. `src/content/handbook/eval/safe/mech/open.md:113` — 欺骗探针混杂不要写成论文检验了长度/主题；按原文改为指令框定/人格状态等。
4. `src/content/handbook/eval/safe/interp/saliency.md:161` — 中点法则总误差 `O(1/m^2)`、单步局部 `O(1/m^3)`，改正“每步误差 O(1/m^2)”。
5. `src/content/handbook/eval/safe/interp/attention.md:295,324` — BlackboxNLP 2019 标为 ACL workshop（同行评议），不是主会。
6. `src/content/handbook/eval/safe/interp/concept.md:68` 起 — CBM 无来源记录；补已核验来源，或明确标注为背景教学设定。
7. `src/content/handbook/eval/safe/control/cot.md:129,232,238` — `s=.01` 精确 `ceil` 为 299，不是 298；修正或明确 298 仅近似到 94.996%。
8. `src/content/handbook/eval/safe/control/monitor.md:265` — 第 3 条误区粘在第 2 条末尾，插换行恢复列表项。
9. `src/content/handbook/eval/safe/control.md:100` — SVG 箭头起点 `(630,252)` 未连接任何节点，改到 3 号单元底部/侧边。
10. 主题页长度（`mech.md` 9,106、`interp.md` 9,617、`control.md` 13,716 非空白字符）均超 `content-brief` 3,000–5,000 目标，建议压缩导航页。

## 7. 亮点与总体判断

**可保留的亮点**

- **数值算例密度高且大多可复算**：`mech.sae` 的重建/FVU/稀疏/死亡特征、`mech.lens` 的 KL 与修补表、`mech.circuits` 的 ROME/归纳头/激活修补、`interp.probes` 的区间与检验、`interp.saliency` 的 IG 公理与中点算例、`control.model` 的竞速公式与二项 top-k 表、`control.cot` 的可监控性上界与 anti-scheming 累积效应，均经手算/脚本复算基本正确，具备可检验性，而不是只堆结论。
- **边界与争议意识强**：`mech.lens` 明确承认 2024+ Tuned Lens 直接后续不足；`interp.concept` 区分“人类可读”与“忠实”；`control.resample` 正确区分摘要 `58%→7%` 与表 1 `87.1%` 的口径；`control.cot` 和 `sabotage` 把监控器零检出、安全案例声明与部署限制写成条件性论证。
- **来源与证据类型大体严谨**：会议/预印本/工程博客/技术报告标注基本与 `sources.json` 一致（例外为 `sources.json` 的 sabotage note 与 BlackboxNLP 的 workshop 精度）；`sabotage` 单元还主动发现了上游“5 类 vs 4 类”的数据冲突，这种自我校验值得保留。
- **结构与分工好**：三个主题页均链接完整单元，有学习路线、边界表和前沿；各单元与相邻主题的分工明确，没有发现重复长段或摘要复制；SVG 结构（除 control 一处箭头）与 `figcaption` 达标。

**总体判断**

三主题均为 **Pass with fixes（有条件通过）**，不是 Fail，也不建议直接验收通过。核心问题集中在少数“手算数值/推导”与链接/元数据：`resample` 的 DTR 玩具模型是最严重的概念性错误，`model`/`monitor`/`open` 的 4 处数字错误和 4 处坏链会直接影响学习者的计算结论与可追溯性；`sources.json` 的 5/4 类不一致则需要在数据层修正。建议主代理先修复第 6 节前 13 条（尤其 5 个 blocker），再重跑 `check-eval-topic`、`eval-audit --write`、链接语法检查和最新构建后的 `scan-eval-render`；完成后本报告三个主题可通过验收。未核实的上游 brief/research 文本（如是否仍写“5 类”）已标注需主代理复核，本报告不作臆测。

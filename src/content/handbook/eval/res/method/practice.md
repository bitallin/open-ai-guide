---
uid: ev.res.method.practice
kind: unit
title: 常见方法谬误与迭代研究管理
description: 识别相关当因果、单次运行代表总体、训练指标冒充泛化、基准提升等同能力与摘要过度概括，并用实验登记、配置版本化、日志、harness 披露与 AI 使用责任支撑可审计的迭代研究。
order: 4
reviewed: "2026-12-25"
status: published
---

## 问题动机与学习目标

「改一个学习率，准确率涨 3 个点」「最佳种子比基线高 2 个点」「训练集 99%，模型学会了」「英文基准高 5 分，可推广多语言」「用 LLM 写代码和引用没问题」——这些常见说法分别对应相关当因果、单次运行代表总体、训练指标冒充泛化、基准提升等同能力、摘要过度概括与把责任外包给工具。共同机制是把一次观察、被选中的运行或代理指标当成普遍因果/部署能力。

迭代快不等于可以不留记录。实验登记、配置版本化、完整日志（含失败运行）、harness 披露与探索/确认标签，可把「试了什么、怎么试、结果如何」变成可审计的假设—证据链。学完应能：

1. 识别并形式化五类方法谬误，说明假设被破坏时的现象与信号。
2. 计算单次运行噪声、重复所需次数与「挑最好种子」的选择偏差。
3. 区分训练与泛化，用部署权重审计单语言、单领域与小模型的过度概括。
4. 设计实验登记、配置版本化、完整日志、探索标签与多重比较校正流程。
5. 说明 AI 辅助研究的披露、核验与责任边界，比较登记、harness 披露与多宇宙对传统预注册的替代与局限。

## 先修与直觉

本单元承接 [从现象到可回答的问题](unit:ev.res.method.question)、[假设、竞争解释与可证伪预测](unit:ev.res.method.hypothesis) 与 [可证伪性、反例与预注册](unit:ev.res.method.falsify)；统计基础见 [模型评估与统计推断](topic:fnd.ml.statistics) 与 [评估方差分解、多宇宙分析与稳健推断](unit:ev.res.stats.variance)；实验设计见 [对照实验、消融与混杂](topic:ev.res.experiment)；技术复现见 [可复现性与实验管理](topic:ev.res.repro) 与 [可复现性审计、确定性推理与能耗核算](unit:ev.res.repro.audit)。

直觉上，研究声明像证据链：想法 → 假设 → 配置 → 运行 → 指标 → 解释 → 结论。每个未记录的配置选择都是隐藏参数；迭代越快，事后挑好结果的自由度越大。实验登记像给决策盖时间戳，配置版本化像给参数拍照，完整日志像保留所有运行的账本，harness 披露像说明机器在什么支架上运转。边界是：记录提升可审计性，但不能替代随机化、对照与测量效度；完美日志仍可能来自坏设计，AI 辅助也不转移作者对内容、引用与数据的责任。

## 定义、符号与谬误分类

**相关与因果的分解。** 设 $T\in\{0,1\}$ 表示是否采用某方法/干预，$Y$ 是结果，潜在结果为 $Y(1),Y(0)$。在一致性（观测到的 $Y=Y(T)$）与 SUTVA（无干扰、无多版本）下，观察差异可分解为

$$
\mathbb{E}[Y\mid T=1]-\mathbb{E}[Y\mid T=0]
=\underbrace{\mathbb{E}[Y(1)-Y(0)]}_{\mathrm{ATE}}
+\underbrace{\mathbb{E}[Y(0)\mid T=1]-\mathbb{E}[Y(0)\mid T=0]}_{\text{选择/混杂偏差}}.
$$

左侧加减 $\mathbb{E}[Y(0)\mid T=1]$ 并使用一致性即得。若第二项不为零（如新方法同时用了更多算力、调参或不同数据），观察差异不是平均处理效应；该式假设无未观测混杂或已控制。观察关联与实验因果结论应分开报告，详见 [对照实验、消融与混杂](topic:ev.res.experiment) 与 [因果识别、准实验与干扰效应](unit:ev.res.experiment.causal)。

**单次运行的随机模型。** 设一次运行报告 $\hat\Delta_{\mathrm{run}}=\Delta+\epsilon$，$\epsilon$ 汇总种子、数据顺序、提示、解码、批处理与裁判波动，方差为

$$
\sigma_\epsilon^2=\sigma_{\mathrm{seed}}^2+\sigma_{\mathrm{prompt}}^2+\sigma_{\mathrm{judge}}^2+\cdots
$$

（假设分量独立；实际常相关，应直接估计总方差）。同设计 $R$ 次独立运行均值的标准误为

$$
\mathrm{SE}(\bar\epsilon)=\frac{\sigma_\epsilon}{\sqrt{R}}.
$$

两组各 $R$ 次运行、效应 $\Delta$、双侧 $\alpha$、功效 $1-\beta$ 的近似规划为

$$
R\approx\frac{2\left(z_{1-\alpha/2}+z_{1-\beta}\right)^2\sigma_\epsilon^2}{\Delta^2},
$$

假设独立、近似正态、运行间独立；同题集共享题目时配对运行或分层 bootstrap 通常更有效。

**训练指标与泛化。** 训练准确率 $\hat R_{\mathrm{train}}$ 估计拟合优度，不是目标分布上的泛化风险 $R_{\mathrm{test}}$；两者之差

$$
\mathrm{Gap}=\mathbb{E}[\hat R_{\mathrm{train}}]-\mathbb{E}[R_{\mathrm{test}}]
$$

在过拟合、数据泄漏或分布偏移时为正。报告泛化须说明测试集是否参与模型/提示/超参选择；反复使用测试集会产生选择偏差，需嵌套划分或独立锁定测试集。

**基准提升与能力。** 设 $B$ 为基准分数、$C$ 为目标能力。若两者近似线性相关，相关 $\rho_{CB}$，标准差 $\sigma_C,\sigma_B$，给定基准变化 $\Delta B$，目标能力的条件期望变化为

$$
\mathbb{E}[\Delta C\mid\Delta B]
=\frac{\mathrm{Cov}(\Delta C,\Delta B)}{\mathrm{Var}(\Delta B)}\Delta B
=\rho_{CB}\frac{\sigma_C}{\sigma_B}\Delta B.
$$

它只是线性关联下的条件预测，不是因果保证；基准受格式、题目选择、污染与测量噪声影响，目标能力也可能不线性跟随。$\rho_{CB}$ 低或关系不稳定时，+5 分基准可能对应很小的部署变化，甚至不变化。

**过度概括与部署权重。** 设分组 $g=1,\dots,G$ 准确率为 $\hat p_g$。基准等权均值与部署加权效用为

$$
U_{\mathrm{bench}}=\frac{1}{G}\sum_{g=1}^{G}\hat p_g,
\qquad
U_{\mathrm{dep}}=\sum_{g=1}^{G}w_g\hat p_g,
\quad \sum_g w_g=1,
$$

两者之差为

$$
U_{\mathrm{bench}}-U_{\mathrm{dep}}
=\sum_{g=1}^{G}\left(\frac{1}{G}-w_g\right)\hat p_g.
$$

当部署权重与基准分组权重不同（只测英语却面向多语言用户），两个平均就会分离。小模型、单一语言或领域只对应特定 $g$，推广到通用部署前需检验权重、任务与规模外部效度；相关讨论见 [代理指标、排名稳定性与外推误差](unit:ev.res.scaling.proxy) 与 [小规模实验与规模化外推](topic:ev.res.scaling)。

**可审计性与探索标签。** 对一组必须记录的产物 $a_j$（假设、配置哈希、数据/模型版本、运行日志、失败运行、主指标、分析代码、harness 说明、AI 使用披露等），定义完整度

$$
\mathrm{Trace}=\frac{\sum_{j=1}^{J}w_j\,\mathbb{1}[a_j\text{ 已记录}]}{\sum_{j=1}^{J}w_j}.
$$

$\mathrm{Trace}=1$ 只表示字段齐全，不表示结论正确或设计有效；缺失关键字段时，外部复核者无法判断差异来自方法、脚手架还是选择性。探索分析可以保留，但要声明为探索、报告全部尝试并做多重比较校正（如 $p_{\mathrm{adj}}=\min(1,m p)$ 或 FDR），不能把挑出的显著结果直接写成确认性发现。

## 推导、机制与迭代研究流程

### 五类谬误的共同机制

五类谬误都源于把一次观察、被选中的运行或代理指标当成普遍因果/能力。对应纠正：等预算/配对对照与识别假设（相关当因果）；预注册运行数、报告全部运行与失败、运行间方差（单次运行）；固定划分、锁测试集、去重审计（训练=泛化）；明确构念、外部任务与人工复核（基准=能力）；摘要写清对象、数据、规模与边界，做多语言/多领域/多规模验证（过度概括）。跨规模排名可能反转，见 [代理指标、排名稳定性与外推误差](unit:ev.res.scaling.proxy)。

### 从单次运行到可审计的迭代流程

迭代研究的目标不是阻止探索，而是让每个决策留下可追溯证据。至少记录：**实验登记**（时间戳、问题/假设、主指标、计划样本量/运行数、停止规则、调参预算、数据/模型版本与负责人；修改追加版本）；**配置版本化**（代码 commit、配置哈希、种子、提示模板、解码参数、裁判模型/版本、批处理、模型快照、tokenizer、数据版本/哈希）；**完整日志**（每次运行含失败/超时/拒答的输入输出、指标、资源、错误；不只保留最好的一次，过滤规则须事先声明）；**harness 披露**（Agent/工具研究的脚手架、工具集、重试次数、token/时间预算与环境；不披露无法区分模型能力与脚手架差异，见 [Stop Comparing LLM Agents Without Disclosing the Harness](source:harness-disclosure-2026)，预印本，2026-05）；**探索/确认标签与校正**（主假设、主指标、探索分析、事后子组分别标记；探索结果列全并校正）；**产物与披露**（版本与许可、AI 使用范围与人工核验）。

### 预注册与探索的折中：登记与多宇宙

传统预注册在看数据前冻结假设、主指标、样本量与分析计划，能控制确认偏差，但对快速迭代的 LLM 研究常过重：假设随 pilot 改变，基准会更新，模型/API 会漂移。折中包括：实验登记（记录运行前问题、计划、配置与预算，不冻结全部探索，发表时公开登记与偏离）；配置版本化与完整日志；harness 披露（保证工具、脚手架与预算可比）；多宇宙分析（预先定义选择空间并报告全部规格；若空间事后定，仍会偏差）；主分析预指定加探索性补充（最重要的确认比较预注册，其余标注并在新数据复核）。共同点是**减少隐藏自由度**而非消灭探索。

### AI 辅助研究：责任与诚信边界

LLM 可辅助文献检索、代码、数据分析、写作与审稿，但责任仍由人类作者承担。边界包括：引用、数字与事实须逐条回溯原文/数据库，不能把「检索不到」当不存在；生成代码须测试、版本化与独立复核；投稿、报告与数据发布应说明 AI 使用范围、模型/工具版本与人工修改程度；不得把未公开数据、受试者信息或敏感内容输入未经批准的服务；AI 辅助评审不能替代外部同行评审，也不能隐瞒利益冲突。IntegrityBench 把研究诚信纳入对 LLM co-scientist 的评估（[IntegrityBench](source:integritybench-2026)，NeurIPS 2026 Main，同行评议会议），说明诚信应作为独立维度而非只看产出数量。

下面的伪代码把迭代登记、配置冻结、完整日志与披露串成一个可审计流程：

```text
procedure RUN_ITERATIVE_STUDY(plan, registry, logger):
  entry = registry.append(timestamp=now(), hypothesis=plan.H,
                          primary=plan.M, planned_runs=plan.R,
                          budget=plan.budget, config_hash=hash(plan.config),
                          analysis=plan.analysis, tags=plan.tags)
  for run in plan.runs:
    cfg = freeze(code=plan.commit, config=plan.config,
                 seed=run.seed, prompt=plan.prompt, decode=plan.decode,
                 data=run.data_version, model=run.model_snapshot,
                 judge=plan.judge, harness=plan.harness)
    log = execute_and_record(cfg)      # 含失败、超时、拒答与资源消耗
    logger.append(entry.id, cfg.hash, log)
  result = analyze_all_runs(entry, plan.analysis)
  if result.from_exploratory:
    mark_exploratory(entry); result.p_adj = correct_multiple(result, plan.m)
  report(entry, result, deviations=diff(plan.analysis, actual),
         trace=TRACE_SCORE(entry), disclosure=AI_USE_AND_HARNESS)
  return evidence_bundle(entry)
```

复杂度上，执行成本是 $O(\sum_{r}\text{cost}(r))$；记录与哈希是 $O(\text{日志字节数})$，按运行数线性增长；若做多宇宙分析，分析成本为 $O(M\cdot\text{cost(fit)})$。开销主要来自运行本身与日志存储，登记与回查相对于运行成本通常很小；真正的代价是流程约束与激励，而不是计算。

## 手算示例：单次运行、泛化与过度概括

以下为教学设定，不代表具体论文实测。

**示例一：单次运行与种子噪声。** 设某任务的运行间标准差（汇总种子、提示与裁判）为 $\sigma_\epsilon=2.5$ 个百分点。某团队单次运行观察到新方法比基线高 $\hat\Delta=+1.8$ 个百分点。若真实差异为零、两组独立，则差值的标准误为

$$
\sqrt{2}\,\sigma_\epsilon=1.414\times2.5\approx3.54,
$$

$z=1.8/3.54\approx0.51$，双侧 $p\approx0.61$：这样的差异在纯噪声下很常见。若每组重复 $R=10$ 次，均值差标准误 $3.54/\sqrt{10}\approx1.12$，$z\approx1.61$，双侧 $p\approx0.11$，10 次/组对 1.8 个百分点的功效也只有约 36%。检出 1.8 个百分点、80% 功效约需

$$
R\approx\frac{2(1.96+0.8416)^2\times2.5^2}{1.8^2}
\approx\frac{2\times7.849\times6.25}{3.24}\approx30.3,
$$

即每组约 31 次运行。若从 10 个种子里挑最好，纯噪声下 10 个标准正态变量的最大值均值约 1.54，对应约 $1.54\times2.5=3.85$ 个百分点的选择抬升；拿「最佳种子」与单次基线比几乎必然高估。计算假设运行独立、方差已知、正态近似。

**示例二：训练指标不是泛化。** 训练集准确率 99.1%、留出测试集 71.2%，差 27.9 个百分点。把 99.1% 写成「模型能力」会误判泛化；应报告训练、验证与测试三条曲线，并说明测试集是否参与调参。若存在训练—测试泄漏，差距还会被抬高；去重与时间切分审计应前置（见 [从现象到可回答的问题](unit:ev.res.method.question)）。

**示例三：单语言评估的过度概括。** 设基准只测英语，准确率 78%；其他 29 种语言平均 55%。按 30 种语言等权平均，

$$
U_{\mathrm{bench}}=\frac{78+29\times55}{30}=\frac{1673}{30}\approx55.77\% .
$$

若部署用户 20% 使用英语、80% 使用其他语言，

$$
U_{\mathrm{dep}}=0.20\times78+0.80\times55=15.6+44=59.6\% .
$$

摘要中的 78% 既不是等权基准均值，也不是部署均值：它高估部署效用 18.4 个百分点，高估等权均值约 22.2 个百分点。这里假设其他语言均为 55%、部署只在语言维度变化；真实系统还需按领域、用户与任务加权。

**示例四：基准提升到目标能力。** 若基准与部署成功率相关 $\rho_{CB}=0.30$，标准差 $\sigma_C=15$、$\sigma_B=10$ 个百分点，基准提升 $\Delta B=5$ 个百分点，线性条件期望为

$$
\mathbb{E}[\Delta C\mid\Delta B]=0.30\times\frac{15}{10}\times5=2.25
$$

个百分点，而不是 5。该数仅是线性关联下的预测，依赖 $\rho$ 在目标人群中稳定；若基准提升来自格式或污染，部署可能不变。

## 对比、变体与权衡

**常见谬误总表。** 下表把谬误、机制、可观察信号与纠正措施对应起来，便于在内部评审时快速诊断。

| 谬误 | 核心机制 | 可观察信号 | 纠正与报告要求 |
| --- | --- | --- | --- |
| 相关当因果 | 混杂/选择偏差混入观察差异 | 比较预算不等、基线自选、无随机化 | 等预算/配对对照、消融、混杂清单、明确识别假设 |
| 单次运行代表总体 | 种子/提示/裁判方差与挑选 | 只报一个种子、挑最好运行、无区间 | 重复运行、报告全部运行与失败、运行间方差/区间 |
| 训练指标冒充泛化 | 过拟合、泄漏、测试集复用 | 只报训练准确率、测试集成调参集 | 固定划分、锁测试集、去重与泄漏审计 |
| 基准提升等同能力 | 代理构念、格式/污染、外部效度 | 只报总分、无人工复核、任务范围窄 | 构念与外部任务、人工抽检、等预算与敏感性 |
| 摘要过度概括 | 小模型/单语言/单领域外推 | 结论比实验范围宽、未写边界 | 摘要写清对象/数据/规模/边界；多语言多规模验证 |

**迭代管理方案。** 预注册、登记、版本化、多宇宙与 harness 披露各管一段，不能互相替代；下表给出适用场景与代价。

| 方案 | 固定/记录什么 | 适用场景 | 代价与局限 |
| --- | --- | --- | --- |
| 传统预注册 | 假设、主指标、样本量、分析计划 | 确认性检验、复制、高风险结论 | 不适合探索；依赖数据未泄漏；执行需核验 |
| 实验登记 | 时间戳、问题、配置、预算、计划运行数 | 快速迭代、内部实验管理 | 无强制力；需完整日志与偏离说明 |
| 多宇宙分析 | 预先定义的选择空间与全部规格 | 分析选择多、指标敏感 | 规格不独立；选择空间可争议；成本高 |
| harness 披露 | 工具、脚手架、重试、预算、环境 | Agent/工具型研究比较 | 仍难统一格式；私有系统难核验 |

## 成立条件、反例、误区与失效

1. **「模型更大所以分数更高，说明规模导致能力。」** 规模变化伴随数据、算力、训练时长、调参与架构变化，选择偏差不为零；同一家族中的差异可能在控制数据与调参预算后消失。观察比较应写「与规模相关」，并列出识别假设。
2. **「单次运行提升 1.8 个点，方法有效。」** 运行间标准差 2.5 个百分点时，$z\approx0.51$、$p\approx0.61$，纯噪声也能产生；从 10 个种子挑最好，选择抬升期望约 3.85 个百分点。应预注册运行数、报告全部运行（含失败）、用运行间方差算区间并说明是否配对。
3. **「训练准确率 99%，泛化很好。」** 99.1% 对 71.2% 的反例显示训练与留出可差近 28 个百分点；测试集参与调参或有泄漏时泛化估计更乐观。应报告留出测试集、划分与去重审计。
4. **「基准 +5 分，所以能力 +5 分。」** 基准是代理，受格式、任务选择、污染与裁判影响；线性模型下 $\rho=0.30$、$\sigma_C=15$、$\sigma_B=10$ 时 +5 分只对应约 +2.25 分条件期望，且非因果保证。
5. **「英语 78%，可以推广到所有语言。」** 30 种语言等权均值约 55.8%，20%/80% 部署权重约 59.6%，都远低于 78%。小模型、单领域不能自动外推；跨规模可能排名反转，应做多语言/多领域/多规模验证。
6. **「探索性结果标注一下就能当结论；预注册和探索不能共存。」** 标注不消除选择偏差；探索应保留但须报告全部尝试、做多重比较校正并在新数据上确认。可先 pilot 探索再冻结主分析，或用登记加多宇宙折中。
7. **「日志、登记和 harness 披露是行政负担。」** 缺记录时无法判断差异来自模型、提示、重试还是裁判；Agent 比较尤其如此。完整日志与 harness 披露是可复现和公平比较的前提（[Stop Comparing LLM Agents Without Disclosing the Harness](source:harness-disclosure-2026)，预印本，2026-05）。

## 前沿研究、争议与开放问题

- **可复现性调查**：Nature 对约 1,500 名研究者的调查显示，大量受访者经历过无法复现他人或自己实验（[1,500 scientists lift the lid on reproducibility](source:nature-repro-2016)，期刊新闻调查，2016；非同行评议研究）。它提供问题意识，不是具体方法的效应量。
- **预注册平台**：Center for Open Science 的预注册文档介绍流程、模板与时间戳（[Preregistration](source:cos-prereg)，平台文档，2024）。它帮助确认性计划前置，但不强制执行，也未解决 LLM 快速迭代与基准漂移。
- **agent 的 harness 披露**：Zhang 等主张比较 LLM Agent 必须披露 harness（脚手架、工具、预算、重试与环境），否则差异可能来自 harness 而非模型（[Stop Comparing LLM Agents Without Disclosing the Harness](source:harness-disclosure-2026)，预印本，2026-05；待同行评议）。
- **科研诚信基准**：IntegrityBench 评估 LLM co-scientist 的诚信表现（[IntegrityBench](source:integritybench-2026)，NeurIPS 2026 Main，同行评议会议）。它把诚信推进为可测量维度，但基准范围、任务与裁判影响结论，不能把一次高分当普遍可信。
- **多宇宙分析**：Simson 等展示多宇宙分析如何揭示设计决策对公平性分数的影响（[One Model Many Scores](source:multiverse-analysis-2024)，FAccT 2024，同行评议会议），为「摊开分析选择」提供示例。

开放问题：实验登记如何被激励和审计？如何为 LLM API 的版本漂移建立可追溯快照（模型/裁判/解码/工具）？AI 辅助写作与引用的披露应细到什么粒度？能否从完整日志自动检测选择性报告与 p-hacking？多宇宙的选择空间如何避免事后操纵？如何在保密/隐私与可审计日志间权衡？这些问题与 [元科学、泄漏与科研诚信](topic:ev.res.integrity)、[AI 驱动的科研自动化与自动发现](topic:ev.res.automation)、[可复现性与实验管理](topic:ev.res.repro) 及 [研究伦理、许可与审稿](topic:ev.res.ethics) 交叉。

## 自测与面试追问

以下用于自测，不是企业真题。

1. **诊断**：「改学习率、单个种子涨 3 个点」是什么问题？若运行间标准差 2.5 个百分点、观测差 1.8 个百分点，独立近似下 $z$ 与双侧 $p$ 约多少？应怎样补做？（要点：单次运行+选择偏差；SE $\approx3.54$，$z\approx0.51$，$p\approx0.61$；预注册运行数、报告全部运行、约 31 次/组可检测 1.8 个百分点。）
2. **计算**：英语 78%、其他 29 种语言 55%，30 种语言等权均值与 20%/80% 部署均值各是多少？（要点：55.77% 与 59.6%；单语言不能代表通用部署；摘要写边界。）
3. **设计**：为持续迭代的 LLM 研究写一套登记与日志方案，至少列出 8 个字段与 2 类探索性分析处置。（要点：时间戳、假设、主指标、计划运行数、配置哈希、版本、提示/解码、裁判、harness；探索标签、全部尝试、校正、新数据确认。）
4. **责任**：团队用 LLM 生成代码、统计脚本与参考文献，应如何披露与核验？（要点：披露工具/模型版本与范围；逐条核验引用、测试与版本冻结、分析选择；作者负责。）
5. **概念**：为什么「基准提升 5 分」不能直接写成「能力提升 5 分」？（要点：构念/格式/污染/裁判；线性模型 $\rho=0.30$、$\sigma_C=15$、$\sigma_B=10$ 时 +5 分只对应 +2.25 分条件期望。）

## 参考资料与覆盖检查

- [1,500 scientists lift the lid on reproducibility](source:nature-repro-2016)（Monya Baker，Nature 新闻调查，2016；非同行评议研究）。
- [Preregistration](source:cos-prereg)（Center for Open Science，平台文档，2024）。
- [Stop Comparing LLM Agents Without Disclosing the Harness](source:harness-disclosure-2026)（Zhang 等，2026，预印本）。
- [IntegrityBench: Can LLMs Be Trusted as Co-Scientists? A Research Integrity Benchmark](source:integritybench-2026)（Jayanthi 等，NeurIPS 2026 Main，同行评议会议）。
- [One Model Many Scores: Using Multiverse Analysis to Prevent Fairness Hacking](source:multiverse-analysis-2024)（Simson 等，FAccT 2024，同行评议会议；arXiv 2023）。

**覆盖检查与边界**：本单元覆盖 `ev.res.method.practice` 全部要点：相关当因果、单次运行代表总体、训练指标冒充泛化、基准提升等同能力；摘要过度概括；预注册与探索并存；实验登记、配置版本化与完整日志；登记、harness 披露与多宇宙作为预注册折中，以及 AI 辅助研究的责任与诚信边界。边界上，问题审计见 [问题](unit:ev.res.method.question)；假设见 [假设](unit:ev.res.method.hypothesis)；证伪与预注册见 [预注册](unit:ev.res.method.falsify)；对照与因果见 [对照实验、消融与混杂](topic:ev.res.experiment)；统计见 [统计推断与效应量](topic:ev.res.stats) 与 [方差分解](unit:ev.res.stats.variance)；复现审计见 [可复现性审计](unit:ev.res.repro.audit)；科研诚信见 [元科学、泄漏与科研诚信](topic:ev.res.integrity)；自动研究见 [AI 驱动的科研自动化与自动发现](topic:ev.res.automation)；署名与 AI 披露见 [研究伦理、许可与审稿](topic:ev.res.ethics) 的 [署名与同行评审伦理](unit:ev.res.ethics.review)。

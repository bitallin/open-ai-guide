# `app.prompt.basics` / `app.prompt.structured` 独立复核报告

- 复核日期：2026-12-25
- 复核范围：`app.prompt.basics`（主题页 + 5 个单元）与 `app.prompt.structured`（主题页 + 4 个单元），共 2 个主题页、9 个单元页；另核对 `src/data/knowledge/domains/apps.json` 的 keypoints/frontier/sources 与 `src/data/knowledge/sources.json` 相关条目
- 复核方法：完整通读 11 个 Markdown 文件 + `node scripts/check-apps-topic.mjs` 门禁 + `scripts/apps-audit.mjs` 对照 + Node/Python 复算关键手算示例 + arXiv API/官方文档/OpenReview 核对来源与数字（官方文档核验访问日期：2026-12-25）
- 统计：单元页 9 个；主题页 2 个；非空白字符约 130,387（单元 117,124；主题 13,263）；汉字约 66,693（单元 61,058；主题 5,635）

## 1. 结论总表

| 主题 | 单元 | 结论 | 主要问题 |
| --- | --- | --- | --- |
| `app.prompt.basics` | 主题页 | Pass with fixes | 无独立阻断；主题页“按六类归因失败”与单元七类不一致（minor） |
| `app.prompt.basics` | `instruction` | **Fail** | 冲突保留集定义逻辑反转且 LaTeX 损坏；算例二“少 720 token”算术错误 |
| `app.prompt.basics` | `roles` | Pass with fixes | 贝叶斯与 token 算例正确；仅样本量舍入与表头口径小问题 |
| `app.prompt.basics` | `fewshot` | **Fail** | 算例四/自测三删除错标示例后的归一化权重错误（写成 52.7%、32.0%、19.4%，合计 104.1%） |
| `app.prompt.basics` | `failures` | Pass with fixes | 压缩与知识外移推导正确；样本量近似值轻微偏差 |
| `app.prompt.basics` | `multimodal` | Pass with fixes | 官方文档数值核对通过；`s` 闭式公式与自身算例不一致且可超过 `N_max` |
| `app.prompt.structured` | 主题页 | Pass with fixes | 结构、导航与 SVG 正常；XGrammar 仍标“预印本”，且页面长度超目标（minor） |
| `app.prompt.structured` | `schema` | Pass with fixes | 误差累积与版本治理正确；XGrammar 来源类型误标 |
| `app.prompt.structured` | `decoding` | Pass with fixes | 掩码/内存/边界算例正确；`P_G` 条件化等价的假设不成立；XGrammar 来源类型误标 |
| `app.prompt.structured` | `tools` | **Pass** | 工具状态机、权限/幂等、MCP 事实与示例均核对通过，未发现需修复问题 |
| `app.prompt.structured` | `validation` | Pass with fixes | 重试/截断/审计算例正确；9.4% 截断概率的成功/条件口径混淆；XGrammar 来源类型误标 |

## 2. 逐单元发现

### `app.prompt.basics.instruction` 指令结构与验收标准

- [blocker] `src/content/handbook/apps/prompt/basics/instruction.md:78-80` — 原文：

  ```text
  保留集为
  $$
  C_{\mathrm{active}}=\{r_i:\ 
  exists\,r_j,\ r_j\succ r_i\ \land\ 
  eg\mathrm{Sat}(r_i,r_j)\}.
  $$
  ```
  
  问题与依据：第一，按当前集合条件，`C_active` 选中的是“与更高优先级规则不可同时满足”的规则，即应当被删除的集合，与紧随其后的“高优先级冲突时低优先级规则不再被要求”正好相反；正确保留集应为 `{r_i : ∀ r_j (r_j ≻ r_i → Sat(r_i,r_j))}`，或写成 `C \ {r_i : ∃ r_j, r_j ≻ r_i ∧ ¬Sat(r_i,r_j)}`。第二，公式里的 `\exists` 和 `\neg` 反斜杠缺失，实际源码是 `exists` 与 `eg\mathrm{Sat}`（Python repr 已确认），渲染后会出现裸 `exists`/`eg`，不是合法的 `\exists`/`\neg`。这会直接破坏“冲突与优先级”核心定义的可读性与正确性。建议改写为带 `\forall`/`\mathrm{Sat}` 的保留集定义并补齐反斜杠。
  
- [blocker] `src/content/handbook/apps/prompt/basics/instruction.md:147` — 原文：“可放证据与历史的空间从 `4096-940=3156` 降到 `4096-2260=1836`，若证据保持 540，则历史与检索片段少 720 token。”复算：`3156-1836=1320`；若证据保持 540，则历史与检索空间从 `3156-540=2616` 降到 `1836-540=1296`，差值为 `1320` token，不是 720。应改为“少 1,320 token”，并可在正文中写出 `2616→1296` 的中间量。

- [minor] `src/content/handbook/apps/prompt/basics/instruction.md:206` — 自测 3 的样本量估算：`2(2.8)^2×0.775×0.225/0.05^2=1093.68`，约为 1,094，原文写“≈1095”，建议改为“≈1094”。

- 其余核对：算例一 120 条样本的 `SE_0=0.0447`、`SE_1=0.0365`、差值标准误 `0.0577`、95% 区间 `[0.087, 0.313]` 均正确；算例三 `8/50=16%`、`25.6` 条、忠实通过率 `67.2%`、标准误 `0.052`、区间 `[0.059, 0.261]`（9 到 42 条）均正确。冲突优先级、证据覆盖 `cov` 定义与验收判定定义清晰，是亮点。

### `app.prompt.basics.roles` 角色设定与系统提示

- [minor] `src/content/handbook/apps/prompt/basics/roles.md:118-120` — 表头“相对 0.5 的变化”语义不够明确：对先验 0.20 行，后验 0.500 相对的是先验 0.50 时的后验基线 0.800，所以写 `-0.300` 是正确的；但读者容易理解为“相对 0.5 本身的差”。建议改为“相对基线（先验 0.5，后验 0.8）的后验变化”。

- [minor] `src/content/handbook/apps/prompt/basics/roles.md:136` — `2(1.96+0.84)^2×0.72×0.28/0.04^2=1975.7`，约 1,976 条；原文写“≈1978”，建议改为“≈1976”。

- 其余核对：贝叶斯后验 `0.5/0.8/0.941` 正确；算例二 `SE_Δ=0.0449`、区间 `[-0.048, 0.128]` 正确；算例三角色占比 `1.71%`、扩到 900 token 后 `10.99%`、8 回合 `6,080 token` 正确；自测 2 的似然比 9:1 后验 `0.75/0.964` 正确。系统层 `S=(P,R,T,O)` 分区与“角色不赋予新知识、系统提示不是访问控制”的边界写得很清楚。

### `app.prompt.basics.fewshot` 少样本示例与示例选择

- [blocker] `src/content/handbook/apps/prompt/basics/fewshot.md:129`（同时 `src/content/handbook/apps/prompt/basics/fewshot.md:189` 自测三重复） — 原文：“移出后其余三条归一化为 `52.7%、32.0%、19.4%`”。复算：原权重 `90.0, 70.1, 54.6, 33.1`，删除错标（`70.1`）后剩余 `90.0+54.6+33.1=177.7`，归一化为 `90.0/177.7=50.6%`、`54.6/177.7=30.7%`、`33.1/177.7=18.6%`（合计 100%）。原文三个百分比合计 `104.1%`，不可能是归一化权重；自测答案需同步改。

- [minor] `src/content/handbook/apps/prompt/basics/fewshot.md:103-105` — MMR 流程在 `S` 为空时使用 `max_{e'∈S} s(e,e')`，未定义空集情况；建议在伪代码补一句“首轮仅用相关性项或令空集 max 为 0”，并说明第 5 行“跳过并尝试下一候选”的候选优先级。

- 其余核对：算例一 `6/1/1` 多数占比 `75%`、偏置 `41.7pp`、`3/3/2` 偏置 `4.2pp`、12 条时多 `720 token` 均正确；算例二均值 `80.0%`、样本标准差 `4.57pp`、极差 `13pp` 正确；算例三 `φ=0.8`、风险 `20%`、删坏例省 `360 token` 正确；算例五预算 `7542`、`k≤41`、`k=8` 留 `6102`、`k=40` 留 `342` 正确。`φ(E)`、`cov_label` 与检索噪声的规则解释清楚，示例/检索/推理边界明确。

### `app.prompt.basics.failures` 提示失效模式与调试

- [minor] `src/content/handbook/apps/prompt/basics/failures.md:115`（自测 `failures.md:196` 同一数字） — 检测 5pp 提升的样本量：`2(2.8)^2×0.83×0.17/0.05^2=884.98`，约为 885，原文写“≈886”；建议改为“≈885”。

- 其余核对：算例一 `64/80` 与 `69/80` 的 `SE` 与区间 `[-0.053, 0.178]` 正确；算例二混合率 `45%`、`r=3` 误判概率 `25%`、`r=5` 为 `6.25%` 正确；算例三各块合计、保留比例、约束占比 `8.33%→12.5%` 正确；算例四收益上限 `25.5pp`、最高 `95.5%` 正确。误区分层与压缩优先级表可操作性强；`Chroma Context Rot` 的表述也保留了“依赖模型/任务”的边界。

### `app.prompt.basics.multimodal` 多模态输入的提示与约束

- [major] `src/content/handbook/apps/prompt/basics/multimodal.md:33-39` 与 `:92-96`、`:162` — 定义的闭式公式

  ```text
  s = min(1, S_max/max(W,H), sqrt(N_max/N_patch))
  N_vis = ceil(floor(sW)/p) * ceil(floor(sH)/p)
  ```

  不能保证 `N_vis ≤ N_max`，也不能复现本单元引用的官方表格数值。复算 1,920×1,080、28px patch、标准档 `S_max=N_max=1,568`：`N_patch=69×39=2,691`，`s=min(1,0.8167,sqrt(1568/2691))=0.7633`，得到 `floor(sW)=1465`、`floor(sH)=824`，`ceil(1465/28)=53`、`ceil(824/28)=30`，`N_vis=53×30=1,590>1,568`；正文算例却写“缩到 1,456×819（s≈0.758）为 52×30=1,560”。4K 图同档按公式得到 1,590，而正文/官方表为 1,560；4K 高分辨率档公式给出 `s=2/3`、2,560×1,440、4,784 token，正文写 2,576×1,449（token 恰因取整同为 4,784，但尺寸不一致）。建议二选一：将公式改为“在 `sW≤S_max`、`sH≤S_max` 且 `ceil(sW/p)·ceil(sH/p)≤N_max` 下取最大等比缩放 s”的整数 patch 网格规则（或直接写官方 resize reference），并让算例与公式同步；若保留闭式公式，则必须注明它只是连续近似、不能用于精确 token 预算。官方文档核验（2026-12-25 访问 Anthropic Vision 文档）：28×28 patch、标准档 1,568 px/1,568 token、高分辨率档 2,576 px/4,784 token、1,920×1,080→1,456×819/1,560、3,840×2,160→2576×1449/4,784，因此算例数值本身正确，问题在公式与数值/上限的推导关系。

- [minor] `src/content/handbook/apps/prompt/basics/multimodal.md:13` — 动机段称“10 分钟录音的原始音频 token 比转写大近一个数量级”，但 `r_a=25 token/s`、每分钟 120 词等假设在算例六才出现并标注为假设；建议在动机句写“在下文算例假设下”，或补一个指向算例六的限定。

- 其余核对：算例一 1,000×1,000 `36²=1,296`、200K 存放 `41` 张 4K 图余 `3,856 token` 正确；算例二 OpenAI 32px patch `50×38=1,900`、×1.2=`2,280`、`85+4×170=765`、比值 `2.98` 正确（OpenAI 文档核验：32×32 patch、1.2 倍乘数、30,000 patch 上限、base 85/tile 170、low 可能比 high 更耗 token）；算例三 CER=`2%`、`0.98^30=54.5%` 正确；算例四 IoU=`0.75` 正确；算例五 1 小时 `928,800 token`、最多 `775` 帧、`Δt≈4.65s`、6 段 2fps `92,880 token` 正确；算例六 `15,000/1,560≈9.6×` 正确。官方文档的坐标近似、计数近似、<200px 小图限制与 `Image 1:`/`Image 2:` 标签建议均与正文一致。

### `app.prompt.structured.schema` JSON Schema 与输出契约

- [major] `src/content/handbook/apps/prompt/structured/schema.md:208`、`:236`（同一来源类型问题还影响主题页及 `decoding`、`validation` 单元） — 原文把 `XGrammar` 标为“预印本（2024，arXiv:2411.15100v3）”。2026-12-25 通过 arXiv API 核对 `2411.15100v3` 的 comment 为 `MLSys '25`，即 XGrammar 已发表于 MLSys 2025（同行评议会议），不能再标为预印本。`sources.json` 的 `xgrammar-2024` 当前也为 `venue: arXiv 2024`、`note: 预印本`；`apps.json` 中 `app.prompt.structured` 的 frontier kind 同样为“预印本/官方文档”。建议统一改为“同行评议（MLSys 2025；arXiv:2411.15100v3，2024）”/`venue: MLSys 2025`，并保留“100 倍加速、近零端到端开销为论文自报、依赖配置”的限定（摘要核验：`up to 100x speedup`、`near-zero overhead`）。

- 其余核对：字段误差累积 `0.97^12=0.694`、`ε_max=0.00427`（0.43%）、嵌套 8 节点 `0.995^8=0.9607`、扁平 5 节点 `0.995^5=0.9752`、日 1 万次差约 145 次、`0.97×0.94=0.912`、`1.0×0.94=0.94`、模式 token `200/350/650` 与增幅 `14.3%/25%/46.4%`、`3.5×10^6 token/天`、自测 2 的 `0.985^10=0.8597` 与 `ε_max=0.00512` 均复算正确。业务层与模式层的分工、版本兼容性与“Schema 合法不等于业务正确”的边界写得扎实。

### `app.prompt.structured.decoding` 受限解码与语法约束

- [major] `src/content/handbook/apps/prompt/structured/decoding.md:93-99` — 原文把逐 token 掩码分布写成

  ```text
  P_G(y)=P(y)/sum_{y'∈L(G)}P(y')  (y∈L(G))
  ```

  并称“逐 token 掩码与对完整输出做条件化等价（对自左向右的语法和确定性 token 前缀通常成立……）”。该等价一般不成立：前者是“对 `y∈L(G)` 做全局条件化（拒绝采样后重归一化）”，后者是每一步按当前前缀分别归一化 `∏ p(y_t|y_{<t})/Z_t(y_{<t})`，不同前缀的 `Z_t` 不会自动等于全局条件化常数。可验证反例：语言 `L={ac, ad, bd}`（左到右、确定性前缀），模型 `p(a)=p(b)=0.5`、`p(c|a)=0.9`、`p(d|a)=0.1`、`p(d|b)=0.9`。逐步掩码时读到 `b` 后只允许 `d`，`P_step(bd)=0.5`；按文中公式做全局条件化则 `P(bd)=0.45/(0.45+0.05+0.45)=0.4737`，并不相等。建议删除“通常成立”的等价断言，明确区分 `P_G^{reject}`（全局条件化）与 `P_G^{step}=∏ p(y_t|y_{<t})/Z_t`（实际逐 token 受限解码），或给出等价成立的严格条件。

- [major] `src/content/handbook/apps/prompt/structured/decoding.md:231`、`:258` — 同 `schema` 单元，XGrammar 被标为“预印本（2024，arXiv:2411.15100v3）”；应按 MLSys 2025 同行评议论文修正来源类型（并同步 `sources.json`/`apps.json`/主题页）。

- 其余核对：状态机/下推自动机定义、掩码 `m_v` 与 softmax 重归一化手算（`p=(0.455,0.276,0.167,0.102)`、掩码后 `(0.731,0,0.269,0)`）正确；温度 `τ=0.5` 时 `0.881/0.119` 正确；位集 `32 MB`、`500 KiB/步`、`153.6 MB/300 步`、`4.816 MB/请求`、朴素 `7.68s` 与 5% 运行时 `0.384s` 均正确；截断上界 `1-0.995^300=0.777` 正确；自测 4 的 `0.86×0.91=0.7826`、`1.0×0.91=0.91`、`0.89` 分支均正确。词元边界（UTF-8/转义/跨符号 token）、`L_max` 截断与“合法不等于正确”的推理清晰。

### `app.prompt.structured.tools` 函数调用与工具参数

- 未发现需修复问题。

- 实质评价：工具作为“有权限边界的表单提交”直觉、`提议→校验→授权→执行→观察` 状态机、逐调用 `call_id`/`status`/`source_time`/`untrusted_flag` 回执，以及并行部分失败、流式参数与幂等键边界都写得具体。所有算例复算正确：K=40/4 轮 `16,000` 与省 `13,600 token`、`r_k>0.905` 盈亏平衡、`0.99^6=0.9415` 与 `0.997^6=0.9821`、并行 `16.9%` 部分失败与 3 轮 `0.573`、每日 `480` 次写调用与 `9.6` 次错误写。MCP 事实经 arXiv API `2503.23278v3` 摘要核验：四个阶段（创建/部署/运行/维护）、16 项关键活动、四类攻击者、16 类威胁场景，与正文一致；MCP 协议架构也正确留在 `agt.harness.protocols` 边界之外。

### `app.prompt.structured.validation` 解析、重试与容错

- [major] `src/content/handbook/apps/prompt/structured/validation.md:179` — 原文先算正态近似 `P(T>512)≈9.4%`（这是**全部请求**的无条件截断概率），随后却写“若首次失败的 `15%` 中有 `9.4%` 来自截断，把上限从 512 提到 600 就能把截断类失败压到约 `0.5%`”。这里把 9.4% 当成了“失败请求中的条件占比”。若真按“15% 失败中有 9.4% 来自截断”，无条件截断应为 `0.15×0.094≈1.41%`，与后文 `P(T>600)=0.51%`（无条件）也不在同一口径。建议改为“若首次尝试失败率约 15%，其中截断占全部请求约 9.4 个百分点（约占失败请求的 62.7%）；上限提到 600 后 `P(T>600)≈0.51%`”，或把该句改成与算例一 `8%` 截断一致的分解并重算；同时保留“截断由固定预算驱动、重试不独立”的提醒。

- [major] `src/content/handbook/apps/prompt/structured/validation.md:229`、`:257` — 同 `schema`/`decoding`，XGrammar 被标为“预印本（2024，arXiv:2411.15100v3）”，应改为 MLSys 2025 同行评议并同步来源元数据。

- [minor] `src/content/handbook/apps/prompt/structured/validation.md:114` — “设第 t 次失败后，继续重试的期望成本约为 `c_r+(1-q_t)` 倍的后续成本”中的 `q_t` 未定义（符号表只有 `p_t`、`R_K` 等），建议明确 `q_t=1-p_t` 或改用已定义符号，避免读者无法复算该阈值规则。

- 其余核对：`R_K=∏p_t`、`E[T]` 推导与示例数值正确；算例一 `8%` 与 `7.6%` 合并 `0.1499`、K=0/1/2 盲重残留 `15%/2.25%/0.3375%`、带反馈 `0.000045`（0.0045%）均正确；算例二 `E[T]=1.1545/1.1725`、`54.1/60.4` 万 token/天、省 6.3 万、33.75→0.45 次/天正确；算例三 z 值对应 9.4%/0.51%/0.08% 正确；自测 2 的 `0.2×0.05×0.02=0.0002`、1.21/1.24、2 次/80 次正确；自测 3 `z=2` 右尾 2.28%、`z=3` 约 0.135% 正确。流式提交的“元素级 provisional、最终顶层验收、写路径不自动落库”边界清楚；自审与外部校验器的区分引用了 ICLR 2024 论文，证据类型标注正确。

## 3. 主题页发现

### `app.prompt.basics`（`src/content/handbook/apps/prompt/basics.md`）

- 结构完整：模块问题与目标、五单元知识树、演进主线、先修与关联、学习路线/成果、前沿与开放问题、阅读顺序七个板块齐备；正文链接了全部 5 个单元（`instruction`、`roles`、`fewshot`、`failures`、`multimodal`），SVG 有 `role="img"`、`<title>`、`<desc>` 且 `figcaption` 为纯文本无公式/链接；无 H1、无占位语、无表格裸竖线。主题页承担了综合与导航而非单元摘要拼接。
- [minor] `src/content/handbook/apps/prompt/basics.md:84` — 写作“按六类归因失败”，但 `failures` 单元定义并列表了七类（任务理解、格式、知识、约束、上下文、随机、基础设施 `E_infra`）。建议改为“按七类（含基础设施）”或“按类型归因失败”，与单元一致。
- [nit] `apps.json` 的 `app.prompt.basics.sources` 包含 `openai-vision-docs`，主题页正文只链接了 `anthropic-vision-docs`（`openai-vision-docs` 在 `multimodal` 单元中有引用）；如要求主题页覆盖自身 source 列表，可在多模态段补一条 OpenAI 视觉文档链接。
- 来源标注抽查：主题页的 GPT-3（NeurIPS 2020）、InstructGPT（NeurIPS 2022）、Prompt Report（综述/预印本，2024）、Chroma（技术报告，2025）、Qwen2-VL/Gemini 1.5（技术报告/预印本，2024）与 `sources.json` 一致。

### `app.prompt.structured`（`src/content/handbook/apps/prompt/structured.md`）

- 结构完整：模块问题、四单元知识树、演进主线、先修/关联/岗位、学习路线 A/B/C、研究前沿、单元阅读顺序齐备；链接全部 4 个单元；SVG 的 `<defs>`、`<marker>`、`aria-labelledby`、`<title>/<desc>` 结构合法，反馈虚线箭头与文字说明一致；`figcaption` 为纯文本。主题页体现了“契约→解码→工具→容错”的边界与闭环。
- [major] `src/content/handbook/apps/prompt/structured.md:80`、`:104`（与 `schema.md:208/236`、`decoding.md:231/258`、`validation.md:229/257` 同一问题） — XGrammar 被标为“预印本，2024/自报结果”；应按 arXiv `2411.15100v3` 的 `MLSys '25` 会议记录改为同行评议（MLSys 2025），并在主题页前沿说明中保留“自报、依赖配置”的限定。`apps.json` 中该主题 frontier 的 `kind: "预印本/官方文档"` 也需改为同行评议/官方文档。
- [minor] 页面非空白字符约 8,357（`theory-report` 统计），高于 `content-brief.md` 给主题页的 3,000–6,000 目标；虽无自动门禁失败，但可压缩路线 C 与重复的边界说明以贴近目标长度。4 个单元页约 14,256–16,828 非空白字符，也高于单元 7,000–11,000 的目标（内容均为实质推导，非空话；若需严格遵循长度目标，优先压缩重复表格与背景段，而非删公式/算例）。
- 来源/链接抽查：`grammar-decoding-2023`（EMNLP 2023 主会，arXiv comment 已核）、`outlines-2023`（预印本）、`openai-structured-outputs`/`openai-function-calling`（官方文档）、`anthropic-tools`（工程博客）、`mcp-security-survey-2025`（综述）标注与元数据一致；除 XGrammar 外未发现会议/年份误标。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| `instruction` | 无（5/5 实质覆盖） | 无（定义/推导/算例/对比/误区/自测/前沿/来源齐全） | 边界清楚；核心冲突公式与 720 token 问题见 §2 |
| `roles` | 无（5/5 实质覆盖） | 无 | 系统层与指令/示例/注入边界清楚；无跨域冲突 |
| `fewshot` | 无（4/4 实质覆盖） | 无 | 示例层与检索/推理边界清楚；算例四归一化错误见 §2 |
| `failures` | 无（4/4 实质覆盖） | 无 | 与 optimization/eval/rag 边界清楚；主题页“六类”与七类不一致见 §3 |
| `multimodal` | 无（4/4 实质覆盖） | 无 | 仅输入构造、核心模型与 RAG 解析归属清楚；闭式公式问题见 §2 |
| `schema` | 无（4/4 实质覆盖） | 无 | 与解码/校验/工具/工作流边界清楚；XGrammar 来源类型见 §2 |
| `decoding` | 无（5/5 实质覆盖） | 无 | 与 Schema/工具/校验/SGLang 边界清楚；`P_G` 假设错误与 XGrammar 来源见 §2 |
| `tools` | 无（5/5 实质覆盖） | 无 | MCP 仅交叉引用，协议架构正确留给 `agt.harness.protocols`；无越界 |
| `validation` | 无（5/5 实质覆盖） | 无 | 与注入/工作流/Agent 无误边界清楚；9.4% 口径与 XGrammar 来源见 §2 |

补充：9 个单元均包含“问题动机与学习目标、先修与直觉、严格定义/符号/假设、推导/机制、伪代码（`text` 代码块）、手算示例、对比表、≥6 条误区、2024+ 前沿、5 道自测、参考资料与覆盖检查”，未发现缺失关键认知要素或模板化空话；各单元 keypoints 均非只出现关键词，而是展开机制、算例或反例。

## 5. 门禁输出

- `node scripts/check-apps-topic.mjs app.prompt.basics`：`files=6`（主题页 + 5 单元），全部 `problems: []`，合计 `count: 0`。字符/汉字统计：`instruction` 10,665/5,309、`roles` 10,615/5,382、`fewshot` 10,637/5,245、`failures` 10,725/5,193、`multimodal` 10,763/4,641、主题页 4,906/1,892；各文件公式、表格、伪代码块数量均满足最低要求。
- `node scripts/check-apps-topic.mjs app.prompt.structured`：`files=5`（主题页 + 4 单元），全部 `problems: []`，合计 `count: 0`。字符/汉字统计：`schema` 14,256/7,783、`decoding` 16,809/9,298、`tools` 15,826/8,770、`validation` 16,828/9,437、主题页 8,357/3,743；各文件公式、表格、伪代码块数量均满足最低要求。
- 附加：`node scripts/apps-audit.mjs` 当前全局 `issues=3`，样本显示 3 条均在 `app.product.delivery`（本报告范围外）；本报告两个主题及 9 个单元未出现在 issues/warnings 样本中，未发现占位语、H1、标题公式、表格裸 `|`、SVG/figcaption 违规或未解析站内链接。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/apps/prompt/basics/instruction.md:78-80` — 冲突保留集定义反转（把应删除的冲突规则写成 `C_active`），且 `\exists`/`\neg` 反斜杠丢失为 `exists`/`eg`；建议改为 `C_{\mathrm{active}}=\{r_i:\forall r_j\,(r_j\succ r_i\rightarrow\mathrm{Sat}(r_i,r_j))\}` 或 `C\setminus\{r_i:\exists r_j\succ r_i,\ \neg\mathrm{Sat}(r_i,r_j)\}` 并补全 LaTeX。
2. [blocker] `src/content/handbook/apps/prompt/basics/instruction.md:147` — “历史与检索片段少 720 token”算错；按 3156→1836 与证据保持 540 应为 **少 1,320 token**（历史/检索空间 2616→1296）。
3. [blocker] `src/content/handbook/apps/prompt/basics/fewshot.md:129,189` — 删除错标示例后剩余三条归一化权重写成 `52.7%、32.0%、19.4%`（合计 104.1%）；应改为 `50.6%、30.7%、18.6%`（基于 `90.0、54.6、33.1` 总和 `177.7`）。
4. [major] `src/content/handbook/apps/prompt/basics/multimodal.md:33-39,92-96,162` — `s=min(1,S_max/max,sqrt(N_max/N_patch))` 与整数 `ceil` 的 `N_vis` 公式可超过 `N_max`（1,920×1,080 标准档算得 1,590>1,568），且与正文/官方表的 1,456×819/1,560 及 4K 的 2,576×1,449 不一致；建议改为满足 `ceil(sW/p)·ceil(sH/p)≤N_max` 的整数 patch 网格最大等比缩放算法，或明确标注闭式公式仅为近似并统一算例与公式。
5. [major] `src/content/handbook/apps/prompt/structured/decoding.md:93-99` — 将逐 token 掩码分布等同于全局条件化 `P(y)/Σ_{y'∈L(G)}P(y')` 的假设错误（用 `L={ac,ad,bd}` 反例可证，逐步掩码 0.5 vs 全局条件化 0.4737）；应删除“对自左向右语法通常成立”，分别定义全局条件化与 `P_G^{step}(y)=∏p(y_t|y_{<t})/Z_t(y_{<t})`。
6. [major] `src/content/handbook/apps/prompt/structured/validation.md:179` — 把无条件 `P(T>512)=9.4%` 写成“首次失败的 15% 中有 9.4% 来自截断”（混淆分母/条件概率），且与后文 `P(T>600)=0.51%` 口径不一致；应改为占全部请求约 9.4 个百分点（占失败约 62.7%）或按算例一 8% 的分解重算。
7. [major] `src/data/knowledge/sources.json` 的 `xgrammar-2024` 及 `src/content/handbook/apps/prompt/structured.md:80,104`、`structured/schema.md:208,236`、`structured/decoding.md:231,258`、`structured/validation.md:229,257`、`apps.json` 的 `app.prompt.structured.frontier.kind` — 将 XGrammar 从“预印本/arXiv 2024”改为“同行评议（MLSys 2025；arXiv:2411.15100v3，2024）”；保留“100 倍加速/近零端到端开销为自报、依赖配置”的限定。依据：arXiv API `2411.15100v3` 的 `Comments: MLSys '25`。
8. [minor] `src/content/handbook/apps/prompt/basics/roles.md:118-120`、`roles.md:136`；`basics.md:84`；`instruction.md:206`；`failures.md:115,196`；`multimodal.md:13`；`structured/validation.md:114`；`structured.md`/`structured` 四个单元长度 — 分别修正表头口径、样本量舍入（1978→≈1976、1095→≈1094、886→≈885）、“六类→七类”、动机假设限定、`q_t` 定义与长度目标；这些不改变主结论，但建议随上述修复一并处理。

## 7. 亮点与总体判断

- **可保留的优质内容**：`basics.instruction` 把提示拆成 `T=(G,D,C,A)` 并用 `cov(y,D)`、程序/量表/人工三类验收与冲突报告组织全文；`basics.roles` 用贝叶斯先验/似然分解说明角色只改先验、不改知识，并用预算（8192/520/3000/2400）与角色扩容算例落到工程成本；`basics.failures` 的压缩优先级、保留约束 `R_safe=R_acc=1` 与知识外移上限 `Δp≤q_kρ_r` 结合 3,000→2,000 算例，适合教学；`basics.multimodal` 将 Anthropic/OpenAI 官方分辨率与 token 规则、OCR 字符错误率、IoU、视频帧预算和音频转写对比组合成完整输入构造课；`structured.schema` 的误差累积、版本兼容与业务层分工；`structured.decoding` 的状态机/掩码/内存/温度/截断推导；`structured.tools` 的权限—幂等—部分失败状态机；`structured.validation` 的错误路径反馈、期望尝试次数、流式暂定提交与审计，均具备可复算、可检查的工程判据。
- **来源核验结论（除 XGrammar 外）**：Anthropic Vision 与 OpenAI Vision 文档关键数值（28/32px patch、1,568/4,784、1.2 倍乘数、30,000 patch、85/170 tile、low 可能不低于 high、坐标/OCR 建议）与 2026-12-25 访问页面一致；MCP 综述 arXiv 2503.23278 摘要的四阶段/16 活动/四类攻击者/16 威胁与 `tools` 一致；GCD（EMNLP 2023 Main）、MIPRO（EMNLP 2024）、self-correct（ICLR 2024）、incontext-ngram（ICML 2025）、AgentDojo（NeurIPS 2024 D&B）、self-preference（NeurIPS 2024 oral）均经 arXiv API/OpenReview 核对，其余来源年份与类型与 `sources.json` 一致。
- **总体判断**：`app.prompt.basics` 需先修复 3 个 blocker 与 1 个 major（公式/算例层面），目前应判 **Fail**，修复后可按 Pass with fixes 复核；`app.prompt.structured` 无 blocker，但存在 3 个 major（`P_G` 条件化假设、9.4% 口径、XGrammar 会议标注），修复后为 **Pass with fixes**。两主题的边界划分、keypoints 覆盖与九要素总体达标，未发现模板化空话或跨域越界。
- **残余风险**：多模态 token 数值依赖官方文档 2026-12-25 版本，模型/档位升级后需重测；Schema 关键字支持与严格模式行为需按接入时供应商文档做契约测试；受限解码的“语法合法≠语义正确”和各单元的教学参数均只能作为量级模型，需在目标模型与自有评测集复验。

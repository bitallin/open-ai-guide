# app.product.api / app.product.architecture 独立复核报告

- 复核日期：2026-12-25
- 复核范围：`app.product.api`（主题页 + 4 个单元）、`app.product.architecture`（主题页 + 4 个单元），共 10 个 Markdown 文件。
- 复核方法：完整通读全部 10 个文件；运行 `node scripts/check-apps-topic.mjs app.product.api` 与 `node scripts/check-apps-topic.mjs app.product.architecture`；用 Python/Node 逐项复算手算示例与公式；对照 `src/data/knowledge/domains/apps.json` 与 `src/data/knowledge/sources.json`；通过 arXiv API/HTML 复核论文年份、接收 venue 与摘要事实，并抽查 Anthropic 官方文档（2026-12-25）。
- 统计：单元页 8 个、主题页 2 个；非空白字符合计 107,712，汉字约 46,836（`app.product.api` 50,344 / 21,353；`app.product.architecture` 57,368 / 25,483）。
- 说明：OpenAI 文档来源记录注明抓取 403，未独立 curl 核实，相关结论只能按 `sources.json` 与正文快照标注；Anthropic 文档于 2026-12-25 抽查，正文已明确以 2025 文档快照为基线，2026 年模型例外见第 7 节残余风险。

## 1. 结论总表

| 主题 | 单元 | 结论 | 主要问题 |
| --- | --- | --- | --- |
| app.product.api | 主题页 | Pass with fixes | 来源状态误标（Auditing 为 ICML 2025、CacheProbe 为研讨会论文、Prompt Cache 为 MLSys 2024）；结构与链接完好 |
| app.product.api | app.product.api.protocol | Pass with fixes | 工具循环伪代码逐调用交错 assistant/tool 历史（major）；来源状态误标；top-p 定义略不严谨 |
| app.product.api | app.product.api.streaming | Pass with fixes | 伪代码只覆盖 Anthropic 事件；来源状态误标；“生成中”界面状态仅提问未系统回答 |
| app.product.api | app.product.api.resilience | Pass with fixes | 熔断器检查放在调用之后，与“open 快速失败”语义矛盾（major）；529 引用页面不精确 |
| app.product.api | app.product.api.cost | Pass with fixes | TTL 建议与同页成本模型/表格矛盾（major）；来源状态误标；Prompt Cache 标注前后不一致 |
| app.product.architecture | 主题页 | Fail（待修 blockers 后复验） | 依赖 layers/cache 的两处 blocker；多处来源状态误标；FrugalGPT 表述略宽 |
| app.product.architecture | app.product.architecture.layers | Fail（1 blocker + 1 major） | p95 表数值与正态近似不符；可观测层“质量治理”未实质覆盖；成本公式单位不一致 |
| app.product.architecture | app.product.architecture.routing | Pass with fixes | 综述来源应为 TMLR 2026 而非预印本；LLM 打分偏差缺来源 |
| app.product.architecture | app.product.architecture.cache | Fail（1 blocker + 2 major） | 验证器条件漏项且算例 0.063 错误；容量例 3,600 s 数字假设未交代；来源状态误标 |
| app.product.architecture | app.product.architecture.fallback | Pass with fixes | FrugalGPT 表述略宽；与 resilience 重复推导重试/抖动；其余算例正确 |

## 2. 逐单元发现

### app.product.api.protocol 消息、工具与多模态请求协议

- [major] `src/content/handbook/apps/product/api/protocol.md:129-135` — 伪代码在遍历 `resp.tool_calls` 的循环体内逐次执行 `history.append(assistant_tool_call(call)); history.append(tool_result(call.id, result))`。这会把同一轮多个并行工具调用拆成多个 assistant 消息与结果交错的历史；按同页 `:54-58` 的配对规则，Anthropic 要求同一 assistant 消息中的多个 `tool_use` 由下一条 user 消息中全部 `tool_result` 回应，OpenAI Chat Completions 也要求先有一条含全部 `tool_calls` 的 assistant 消息、再逐条 `tool` 消息，否则配对/顺序可能 400 或改变模型所见历史。建议先校验全部调用，追加一条包含全部 `tool_use`/`tool_calls` 的 assistant 消息，再执行并追加全部结果（或调用 provider adapter 决定分组），且副作用执行失败时不要把半组结果写回。
- [minor] `src/content/handbook/apps/product/api/protocol.md:211-212,237`（另见 `api.md:52,72`）— `Prompt Cache` 标注为“预印本 2023/MLSys 2024”，其 `sources.json` 的 `venue` 已为 `MLSys 2024`，且 arXiv:2311.04934v2 注释为 “To appear at MLSys 2024”；`Auditing Prompt Caching` 标注“预印本，2025”，但 arXiv:2502.07776v2 注释为 “Accepted at ICML 2025”。统一改为“会议（MLSys 2024）”“同行评议（ICML 2025）”，并同步 `sources.json` 的 venue/note。
- [nit] `src/content/handbook/apps/product/api/protocol.md:73-75` — `$V_p=\min\{V:\sum_{i\in V}p_i(T)\ge p\}$` 未说明候选集需按概率降序取前缀；否则“最小集合”不唯一/不明确。建议写成“按概率降序排列后，取累计概率首次达到 $p$ 的最小前缀集合”。
- 亮点：温度三组分布（11.107/62.987/5.367 及 0.665/0.867 等）、Anthropic/OpenAI 图像 token（1,049 vs 765，合计 4,229/3,945，预算 5,253/4,969）及工具循环累计（14,067、13,317、25,745）均经复算一致；适配对照表具体，边界与安全提示（系统提示不是安全边界）清楚。

### app.product.api.streaming 流式输出与增量协议

- [minor] `src/content/handbook/apps/product/api/streaming.md:99-127` — 状态机伪代码只处理 Anthropic 事件（`message_start`、`content_block_delta`、`message_delta`、`message_stop`），没有 OpenAI `choices[0].delta`、`finish_reason`、`[DONE]` 或 Responses 具名事件分支；而同页 `:62-71` 已明确两家/两种端点解析器不同。建议标明“本伪代码为 Anthropic Messages 流示例”，并给出 provider adapter 或补充 OpenAI 分支；否则读者照此实现无法处理 OpenAI 流。
- [minor] `src/content/handbook/apps/product/api/streaming.md:214,235` — `Auditing Prompt Caching` 标注“预印本，2025”，实际 arXiv:2502.07776v2 为 ICML 2025；应改标同行评议（ICML 2025）。
- [minor] `src/content/handbook/apps/product/api/streaming.md:15,91,195,207,240` — keypoint 第 3 条包含“界面需提示生成中状态并支持停止”。正文对停止、取消、半截工具调用和“已停止”标态有覆盖，但“生成中”状态及其与协议状态的 UI 映射只在导语提问，未系统展开；第 240 行覆盖检查却写已覆盖。建议补一张简短状态—界面映射表（连接中/生成中/停止中/已停止/已中断/已完成）或收窄覆盖声明。
- 亮点：TTFT 8 分钟（0.8 s、25 ms、600 token）到 15.775 s、94.9% 缩减等四行全部复算一致；取消节省 380 token/0.0057 美元、12.7% 边界、断线额外 15/60 token 与 211 输入 token 均正确；“SSE 不能保证续传”“取消存在竞态”讨论具体。

### app.product.api.resilience 限流、重试与错误处理

- [major] `src/content/handbook/apps/product/api/resilience.md:128-148` — 伪代码在调用 `f(...)` 并分类失败后才检查 `if attempt ≥ R_max or Breaker(model).open(): return resp.error`（:141）。这不会在熔断器 open 时快速失败，与同页 `:108-115` “打开（直接失败或走降级）”及熔断目的矛盾；open 状态下每次仍会发起网络调用并等待失败。应在循环顶部、调用 `f` 之前检查熔断器（half-open 只放探针）；失败后再更新计数/状态。
- [minor] `src/content/handbook/apps/product/api/resilience.md:197,220` — 将 `529 overloaded_error` 归于 `Anthropic Rate limits` 来源；2026-12-25 抓取的该 rate-limits 页面未出现 529（API errors 页面明确列出 529），建议补引官方错误文档或注记该句是 2025 快照。
- [nit] `src/content/handbook/apps/product/api/resilience.md:170-176` — 前半段用 $D_0=0.5$ s（$d_0=0.5,1,2$）算出 $E[W]=0.147$ s，随后用“1,000 个客户端在 1 秒时重试、full jitter 在 [0,1] 秒”说明尖峰，切换了参数但未明示；建议标为独立示意或统一 $D_0=1$。
- 亮点：$P_{\rm succ}$、$E[A]$、$R=12$（$0.7^{13}\approx0.00969$）、$E[W]=0.147$、无抖动 0.294、p=0.4/R=3 自测、燃烧率 10/3 天/0.6 错误分钟等均经复算一致；错误分类表与“只读/写副作用”区分扎实。

### app.product.api.cost Token 计费、批处理与缓存

- [major] `src/content/handbook/apps/product/api/cost.md:144-150,175` — TTL 建议与同页成本模型矛盾。按本页 $m(\tau)=h\cdot0.1+(1-h)\alpha_w$、$h=1-e^{-\lambda\tau}$：$\lambda=20$ 次/小时时 5 分钟档 $m_5=0.317$、1 小时档 $m_{60}=0.100$（表内数值本身正确），但“建议”仍写“5 分钟档已足够”；$\lambda=12$ 时 $m_5=0.523$、$m_{60}=0.100$，却写“两者都可，按高峰选”。令 $m_5=m_{60}$ 得 $\lambda^*\approx0.55$ 次/小时；稳定前缀下 $\lambda>\lambda^*$ 时 1 小时档严格更便宜，而 5 分钟档仅在两者都高于不缓存的区域并不占优。第 175 行“高频交互用 5 分钟档……密集流量用短 TTL 减少写入溢价”同样与模型不符。应修改表“建议”和正文，或明确补充反向假设（如 $\lambda$ 是每前缀到达率且前缀频繁变更、供应商 1 小时档限制/合规约束等）。
- [major] `src/content/handbook/apps/product/api/cost.md:116,191,218-219`（另见 `api.md:52,72`）— `Auditing Prompt Caching in Language Model APIs` 在 `:116` 被写为“预印本，2025 …… 该文为预印本”，`:191` 又写“均为预印本”；但 arXiv:2502.07776v2 明确 “Accepted at ICML 2025”，且 CacheProbe 摘要直接引用 “Gu et al. (ICML 2025)”。同处 `CacheProbe`（arXiv:2605.30613v1）已被 SAGAI '26 workshop 接收，不再只是预印本。应改为同行评议（ICML 2025）/研讨会论文（SAGAI 2026），并同步 `sources.json` 与 `apps.json` frontier 的 kind。
- [minor] `src/content/handbook/apps/product/api/cost.md:189,217` — `Prompt Cache` 标注“预印本 2023/MLSys 2024”，与 `sources.json` 的 `type: paper, venue: MLSys 2024` 及 arXiv:2311.04934v2 注释不一致；建议统一为“MLSys 2024（arXiv 2023）”。另 `:37` 已说明模型例外倍率，但 2026-12-25 当前 Anthropic 文档对较新模型给出 0.025×/0.05× 读取价，建议将算例明确标为 2025 基准快照，避免读者把 0.1× 当现行通用价。
- 亮点：无缓存 1.575、5 分钟 0.3975、1 小时 0.51、分批 0.19875/0.255、单次反贵 23.8%/95.2%、盈亏平衡 $K>1.278$、$h>21.7\%$、$\lambda_{\min}$、算例三 0.0471/0.1275/63.1%、归因 4.6875/9.0/预测 5,400 均经复算正确；用量字段口径（`input_tokens` 仅非缓存输入）准确。

### app.product.architecture.layers 分层架构：网关、编排与数据层

- [blocker] `src/content/handbook/apps/product/architecture/layers.md:143-160` — 表头明确“p95 按正态近似”，但三行“单独 p95”与 `均值+1.645×标准差` 不符：网关 $8+1.645\times2=11.29$（表 12）、检索 $150+1.645\times40=215.8$（表 230，隐含 $z=2.0$）、TTFT $350+1.645\times80=481.6$（表 520，隐含 $z=2.125$）；其余行约符合。由此“各层 p95 相加 7,559 ms、高估约 213 ms（2.9%）”建立在混用分位数上：统一用 1.645 时各行之和约 7,505.4 ms，相对总 p95 7,346 ms 只高估约 159 ms（2.2%）。应统一按 `mean+1.645σ` 重算并同步表、合计与百分比，或明确这些是实测/给定 p95 并说明为何总 p95 仍用正态近似。总均值 7,141、方差 15,540、总 p95 7,346、相关情形 7,388 的算术本身正确。
- [major] `src/content/handbook/apps/product/architecture/layers.md:131-137,209` — `apps.json` 中 layers 的 keypoint 5 要求“可观测层通过统一 trace 与指标贯通网关、编排、检索与模型调用，支撑容量与质量治理”。单元 §可观测层覆盖了 trace 完整率、p95/容量与成本归因，但正文没有质量指标（任务成功率、引用/落地性、schema 通过率、用户反馈/裁判分数、在线/离线回归）或质量治理如何闭环的设计；`:37` 仅以“评估”一词带过，自测 4 的指标也只列 trace 完整率、p95、单位成本与删除传播延迟。建议补一段质量信号与观测层契约，或明确将“质量治理”边界交给 `app.product.eval` 并在覆盖检查中说明。
- [minor] `src/content/handbook/apps/product/architecture/layers.md:51,114` — 符号表定义 $c_{\mathrm{in}},c_{\mathrm{out}},c_{\mathrm{emb}}$ 为“成本单位/千 token”，但 $C_{\mathrm{req}}=c_{\mathrm{in}}n_{\mathrm{in}}+c_{\mathrm{out}}n_{\mathrm{out}}+c_{\mathrm{cache}}n_{\mathrm{cache}}+c_{\mathrm{emb}}n_{\mathrm{emb}}$ 未除 1000；`:137` 的例子实际用 0.8、0.3（千 token）才得到 4.0。应改为 $n$ 以千 token 计或显式除以 $1000$。
- 亮点：令牌桶 70/240、Little 定律 60/400、trace $0.98^5\approx0.9039$ 与 $0.995^5\approx0.9752$、成本 4.0/5.6 及 28.6% 漏记、相关方差 6,920 与总 p95 7,388、50 token 短回答 1,641 ms 均正确；层间契约与失效模式写得具体。

### app.product.architecture.routing 模型与提示路由

- [major] `src/content/handbook/apps/product/architecture/routing.md:13,188,213`、`src/content/handbook/apps/product/architecture.md:54,78` — `model-routing-survey-2026` 被反复写为“综述/预印本，2026”，但 arXiv:2603.04445v3 注释为 “Accepted by TMLR (2026)”。应改为“综述/同行评议（TMLR 2026）”，并同步 `sources.json` 的 venue/note 与 `apps.json` architecture frontier 的 kind。
- [minor] `src/content/handbook/apps/product/architecture/routing.md:58,211-213` — “LLM 打分路由可能受位置、冗长与自我偏好影响”未给出 `source:` 链接，参考文献仅有 RouteLLM/RouterBench/survey；建议引用 LLM-as-a-judge 偏差研究（或链接 `app.product.eval`）或明确标为一般工程风险。
- 亮点：混淆矩阵 $P(S)=0.325$、$C=3.925$、$Q=0.9175$、全强/全弱对比、边际 25.7 vs 150、预算 4 下 $Q\approx0.931$、目标 0.95 需 $C=6.85$、漂移 $\pi$ 与 $\beta$ 例、级联 $e=0.182$、$C=3.32$、$Q=0.9595$、延迟/ p95 915 vs 1,180 ms 均经复算正确；公式推导完整，边界（正常路由 vs 故障回退）清楚。

### app.product.architecture.cache 缓存、语义缓存与复用

- [blocker] `src/content/handbook/apps/product/architecture/cache.md:146,186` — 验证器结论与算例不一致。按页内公式 `S = h(c−ε) − r_FP L` 与 `S_ver = h_T(1−δ)(c−ε) − h c_v − r_FP(1−r_v)L` 比较，`S_ver > S` 的充要条件应为  
  `r_FP r_v L > h_T δ(c−ε) + r_FP(c−ε) + h c_v`；`${r_{\rm FP}}(c-\varepsilon)$` 项被漏掉（本例 0.01485，数值上仍满足 0.135 > 0.0304，结论不变，但“当且仅当”公式不成立；若另计入未捕获误命中的计算节省，条件还需相应改写）。算例 `:186` 取 $r_v=0.2$ 时，按页内 $S_{\mathrm{ver}}$ 得  
  `0.2125×0.98×0.99 − 0.2275×0.05 − 0.015×0.8×10 = 0.0748`，不是 `0.063`；若按更完整口径计入未捕获误命中的 $(c-\varepsilon)$ 节省约为 0.0867。0.0748 仍略低于不验证的 0.0752，故“接近不划算”的定性结论成立，但数字与条件必须更正。
- [major] `src/content/handbook/apps/product/architecture/cache.md:133` — 容量例先给 `$h≈0.184$、$T=600$` 得 9,792 条/49.7 MiB（正确），随后 `若 TTL 拉长到 3,600 s，条目约 56,700、内存约 288 MiB；若 $M_{\max}=20,000$，有效 TTL 约 1,270 s`。这组数字只在隐含 $h_\infty=0.2125$（若按 $h_\infty=q_D r+(1-q_D)f$ 则相当于 $f=0$）时成立；若沿用 $h=0.184$ 固定值会得 58,752 条/约 298 MiB/T_eff 1,226 s；若沿用后文 Example 2 的 $h_\infty=0.2275$（$q_D=0.25,r=0.85,f=0.02$）则得 55,620 条/282 MiB/1,295 s（后文 `:190` 已算出）。请明确本段的 $q_D,r,f,\mu,h_\infty$ 假设并与 Example 2 对齐，或改用后文数值。
- [major] `src/content/handbook/apps/product/architecture/cache.md:15,235,258-261`、`architecture.md:79` — `MeanCache` 应为 IPDPS 2025（arXiv:2403.02694v4 注释 “Accepted at 2025 IEEE 39th IPDPS”）、`vCache` 应为 ICLR 2026（arXiv:2502.03771v5 注释 “ICLR 2026 (accepted)”）、`Auditing Prompt Caching` 应为 ICML 2025（arXiv:2502.07776v2）、`CacheProbe` 应为 SAGAI '26 workshop（arXiv:2605.30613v1）；当前统一标“预印本”已过时，并影响 `sources.json` 与 `architecture.md:79` 的论述。
- [minor] `src/content/handbook/apps/product/architecture/cache.md:196-202` — “示例三：提示缓存的经济性”重推 `N*=(w−1)/(1−ρ)`，与 `api/cost.md:54-84` 的盈亏平衡公式重复；同页 `:268` 已声明“提示缓存计费与 token 口径见 cost”。建议压缩为边界示例并回链 cost，避免两处公式/口径漂移。
- 亮点：阈值表全部数值（$h=0.2975/0.2275/0.139$、$r_{\mathrm{FP}}$、FDP、$S$、$L^*$ 4.91/15.02/91.74）、验证器 $r_v=0.9$ 的 0.1798 与 18.0%、TTL $T_{0.8}=483$ s、新鲜度 1.54 天/8.6 小时、容量 49.7/282 MiB、删除 30 次、提示缓存单次回本 0.28 等均经复算正确；语义缓存键、隔离与侧信道讨论扎实。

### app.product.architecture.fallback 回退、降级与成本护栏

- [minor] `src/content/handbook/apps/product/architecture/fallback.md:15,249`、`architecture.md:54` — 称“FrugalGPT 组合级联、提示适配与缓存”略宽：arXiv:2305.05176 摘要明确 FrugalGPT 是 “an instantiation of LLM cascade”，论文把 prompt adaptation、LLM approximation（含 completion cache）与 LLM cascade 作为三类讨论策略。建议改为“论文讨论提示适配、LLM 近似（含 completion cache）与级联，FrugalGPT 实例化级联”。
- [minor] `src/content/handbook/apps/product/architecture/fallback.md:134-152,154-177` 与 `api/resilience.md:72-124` — 两单元重复推导同一重试公式 $\mathbb{E}[N]=(1-p^k)/(1-p)$、full jitter 与熔断/错误预算；且 `layers.md:87` 与 `fallback.md:144` 出现完全相同的 `p=0.1,k=3 → E[N]≈1.11、成功率 0.999` 算例。建议 fallback 只引用 resilience 的重试/退避公式，把篇幅集中在备用容量、故障切换风暴、降级阶梯与预算护栏；去掉重复算例或改用不同参数。
- 亮点：相关性可用性 0.9998 vs $c_{\mathrm{com}}=0.008$ 时 0.991976、质量/成本 0.9488/0.947 与 9.82、人工 162 件/h 及 $a\ge98.15\%$/$f\le0.37\%$、熔断 330→1.2 worker、窗口可用性 0.8333/0.829/0.9658、备用容量 70% 与 150→25% 过载、重试 1.75 倍、$p=0.5$ 三层 8 倍、预算 800/45.6/2.28 倍、5 步 40 单位均经复算正确；降级阶梯 L0–L5 与反例质量高。

## 3. 主题页发现

- `src/content/handbook/apps/product/api.md`
  - 结构完整：模块问题、知识树四单元分工、演进主线、先修/关联/岗位路线、学习路线 A/B/C 与可观察成果、研究前沿与开放问题、单元阅读顺序与检查方式；链接全部 4 个单元，12 个 `source:` 与 28 个站内链接均解析成功；SVG XML 合法（`api-map-title`/`api-map-desc` 可解析），`<figcaption>` 为纯文本。
  - 问题：`:52,72` 将 `Auditing Prompt Caching` 标为“预印本，2025”，`:72` 将 `CacheProbe` 标为“预印本，2026”、`Prompt Cache` 标为“预印本 2023/MLSys 2024”；需按 §6 修改为 ICML 2025 / SAGAI 2026 workshop / MLSys 2024，并更新 `apps.json` api frontier 的 kind（现为“预印本/官方文档”）。
  - 主题页自身不是单元摘要拼接；四个单元产物与边界表清楚，质量好。
- `src/content/handbook/apps/product/architecture.md`
  - 结构完整：四单元知识树、演进主线、先修与跨域边界、A/B/C 路线、成果、前沿、阅读顺序与检查方式；链接全部 4 个单元，13 个 `source:`、26 个站内链接均解析成功；SVG XML 合法（`arch-map-title`/`arch-map-desc` 可解析），`<figcaption>` 纯文本。
  - 问题：`:54,78` 将 `model-routing-survey-2026` 写为“综述/预印本，2026”（实际 TMLR 2026）；`:79` 将 `MeanCache`/`vCache`/`Auditing`/`CacheProbe` 全部标为预印本（实际分别 IPDPS 2025/ICLR 2026/ICML 2025/SAGAI 2026 workshop）；`:83` “预印本尚未经过长期同行检验”需按更新后的来源类型改写。`:54` FrugalGPT 表述见 §2 fallback。相关元数据见 §6。
  - 主题页的综合、边界与导航功能到位，SVG 与正文一致。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| app.product.api.protocol | 无 | 无（九类认知要素、伪代码、手算、6 条误区、4 道自测齐全） | 与 streaming/cost/resilience 边界清楚；推理内部 KV/调度、Agent 工具协议均正确外链；无越界 |
| app.product.api.streaming | keypoint 3 的“界面提示生成中状态”仅导语提问、未系统展开（minor） | 无 | 与 protocol/resilience/cost 分工清楚；无越界 |
| app.product.api.resilience | 无 | 无 | 与 architecture.fallback 存在重试/抖动/熔断重复推导（minor）；API 层失败语义与架构层容量/降级边界总体清楚 |
| app.product.api.cost | 无 | 无（TTL 建议需修，见 §2） | 与 architecture.cache 的提示缓存经济性有重复；cost/cache 计费边界在边界句中已写明但 cache 示例三仍越界（minor） |
| app.product.architecture.layers | **keypoint 5 “支撑容量与质量治理”中的质量治理未实质覆盖**（无质量指标/反馈/回归治理，major） | 质量治理闭环缺失（major） | 与 routing/cache/fallback 及 Agent/推理服务边界清楚；无越界 |
| app.product.architecture.routing | 无 | 无（LLM 打分偏差缺来源，minor） | 与 fallback 的正常路由/故障回退边界清楚；与 prompt/rag 引用准确 |
| app.product.architecture.cache | 无 | 无（公式/算例与 3,600 s 假设需修） | 与 cost 的提示缓存计费有重复（示例三，minor）；与 sys.inf KV/前缀缓存边界清晰 |
| app.product.architecture.fallback | 无 | 无 | 与 routing 的正常路由/级联区分清楚；与 resilience 重试推导重复（minor）；与 agt.harness 边界清楚 |

## 5. 门禁输出

- `node scripts/check-apps-topic.mjs app.product.api`：`count: 0`，`problems: []`；文件统计：protocol 11,052 字符/4,078 汉字/80 公式/27 表/1 代码块/8 来源/23 内部链接；streaming 11,020/4,964/63/31/1/12/15；resilience 11,082/5,054/124/28/1/12/17；cost 11,471/4,883/107/20/1/14/21；topic 5,719/2,374/0/6/0/12/28。全部 `problems: []`。
- `node scripts/check-apps-topic.mjs app.product.architecture`：`count: 0`，`problems: []`；文件统计：layers 9,681/4,445/71/29/1/12/17；routing 10,967/4,780/165/32/1/9/17；cache 14,679/6,516/209/33/1/14/23；fallback 16,357/7,561/195/40/1/10/23；topic 5,684/2,181/0/6/0/13/26。全部 `problems: []`。
- 结论：结构门禁通过（无未解析内部/来源链接、无占位语、无 H1、无标题公式、无表格裸 `|` 公式、无 figcaption Markdown/公式、无缺失证据类型标记）。数学复算、来源元数据与内容覆盖问题不在该脚本能力内，见 §2/§6。

## 6. 必须由主代理修复的清单

1. **[blocker]** `src/content/handbook/apps/product/architecture/layers.md:143-160` — p95 表三行与“p95 按正态近似”不符（网关 11.3 应非 12、检索 215.8 应非 230、TTFT 481.6 应非 520），导致合计 7,559 ms/高估 213 ms（2.9%）错误；统一重算为约 7,505.4 ms/约 159 ms（2.2%），或改称实测 p95 并解释尾部与总 p95 的口径差异。
2. **[blocker]** `src/content/handbook/apps/product/architecture/cache.md:146,186` — 补上 `r_FP(c−ε)` 项（按页内 S/S_ver 口径条件应为 `r_FP r_v L > h_T δ(c−ε) + r_FP(c−ε) + h c_v`）；`r_v=0.2` 的净节省应为 0.0748（不是 0.063；若计入未捕获误命中计算节省约 0.0867），并同步“验证反而接近不划算”的定量说明。
3. **[major]** `src/content/handbook/apps/product/api/cost.md:144-150,175` — 修正 TTL 建议：表格自身显示 $\lambda=20/h$ 时 1 小时档 0.100 优于 5 分钟 0.317、$\lambda=12/h$ 时 0.100 优于 0.523；交叉点约 0.55 次/小时。重写“高频/密集流量用短 TTL”的说法，或补充每前缀到达率、前缀变更频率与 1 小时档限制等缺失假设。
4. **[major]** `src/content/handbook/apps/product/api/cost.md:116,191,218-219`、`api.md:52,72`、`protocol.md:212`、`streaming.md:214,235`、`architecture.md:79`、`architecture/cache.md:15,235,260` — `auditing-prompt-caching-2025` 统一改为同行评议（ICML 2025；arXiv:2502.07776v2 注释与 CacheProbe 引用均证实），删除“该文为预印本/预印本结论仍需评审”等错误限定，并更新 `sources.json` 的 venue/note 与 `apps.json` api frontier 的 kind。
5. **[major]** `src/content/handbook/apps/product/architecture/routing.md:13,188,213`、`architecture.md:54,78` — `model-routing-survey-2026` 改为“综述/同行评议（TMLR 2026）”（arXiv:2603.04445v3 注释 “Accepted by TMLR (2026)”），更新 `sources.json` venue/note 与 `apps.json` architecture frontier 的 kind。
6. **[major]** `src/content/handbook/apps/product/architecture/cache.md:15,235,258-259`、`architecture.md:79`（以及 `cache.md:15,235,260` 的 Auditing、CacheProbe） — `mean-cache-2024` 改 IPDPS 2025、`vcache-2025` 改 ICLR 2026（arXiv:2403.02694v4、2502.03771v5 注释），并更新 `sources.json` 对应 venue/note/type 与正文所有“预印本”标签。
7. **[major]** `src/content/handbook/apps/product/api/resilience.md:128-148` — 将熔断器 open/half-open 检查移到调用 `f` 之前，补充 half-open 只放探针的流程；失败后再记录窗口计数/状态，避免 open 状态仍发请求。
8. **[major]** `src/content/handbook/apps/product/api/protocol.md:129-135` — 重写并行工具调用伪代码：先校验全部 `tool_calls`，追加一条包含全部调用的 assistant 消息，执行并统一追加对应结果（Anthropic 单条 user 消息的多个 `tool_result` / OpenAI 多条 `tool` 消息），不要逐调用交错 assistant/tool 历史。
9. **[major]** `src/content/handbook/apps/product/architecture/layers.md:131-137,209` — 补足 keypoint 5 的“质量治理”：加入任务成功率、引用/落地性、schema 通过率、用户反馈/裁判、在线离线回归与 trace 关联等质量指标或明确交给 `app.product.eval` 的边界；同步覆盖检查措辞。
10. **[major]** `src/content/handbook/apps/product/architecture/cache.md:133` — 明确容量例的 $q_D,r,f,\mu,h_\infty$ 假设；若使用 $h_\infty=0.2125$ 则注明，否则与 Example 2 的 $h_\infty=0.2275$ 对齐为 55,620 条/282 MiB/1,295 s，消除 56,700 与 `:190` 55,620 的冲突。
11. **[minor]** `cacheprobe-2026` 与 `prompt-cache-2023` 标签：`api.md:72`、`cost.md:118,191,219`、`architecture.md:79`、`cache.md:15,235,261` 的 CacheProbe 应标“研讨会论文（SAGAI 2026）/预印本”并更新 `sources.json`；`api.md:72`、`protocol.md:211,237`、`streaming.md:214,234`、`cost.md:189,217` 的 Prompt Cache 统一标“MLSys 2024（arXiv 2023）”。
12. **[minor]** `src/content/handbook/apps/product/architecture/layers.md:51,114` — 成本公式补 `/1000` 或改定义 $n$ 为千 token。
13. **[minor]** `src/content/handbook/apps/product/api/streaming.md:99-127` — 标明伪代码为 Anthropic 流示例并补 OpenAI/Responses 适配分支；`streaming.md:15,240` 补“生成中”UI 状态映射或收窄覆盖声明。
14. **[minor]** `src/content/handbook/apps/product/architecture/routing.md:58` — 为“位置、冗长与自我偏好”补来源（链接 `app.product.eval` 或 LLM-as-a-judge 文献）或标为一般风险。
15. **[minor]** `src/content/handbook/apps/product/architecture/cache.md:196-202` — 删除/压缩与 cost 重复的提示缓存经济性示例，保留回链。
16. **[minor]** `src/content/handbook/apps/product/api/resilience.md:72-124` 与 `src/content/handbook/apps/product/architecture/fallback.md:134-177`（另 `layers.md:87` 与 `fallback.md:144` 重复 `p=0.1,k=3` 算例） — 去重：fallback 引用 resilience 的重试/退避公式，仅保留架构级容量与降级推导。
17. **[minor]** `src/content/handbook/apps/product/api/protocol.md:73-75` — top-p 定义补“按概率降序取前缀集合”。
18. **[minor]** `src/content/handbook/apps/product/architecture.md:54`、`architecture/fallback.md:15,249` — FrugalGPT 改为“论文讨论 prompt adaptation、LLM approximation（含 completion cache）与 cascade，FrugalGPT 实例化 cascade”。
19. **[minor]** `src/content/handbook/apps/product/api/resilience.md:197` — 529 引用补 API errors 文档或注明 2025 快照；`resilience.md:170-176` 明确 1 s 尖峰示例与 $D_0=0.5$ s 参数不同。

## 7. 亮点与总体判断

- **亮点**：两个主题整体质量高，明显不是模板拼装。`api` 侧把温度分布、图像 token、工具循环累计、流式 TTFT/TPOT、取消与断线浪费、重试期望/抖动/燃烧率、缓存写读倍率与批处理成本都写成了可复算的模型；`architecture` 侧用混淆矩阵与预算约束推导路由，用条件概率推导语义缓存阈值/FDP/净节省，用泊松模型推导 TTL/容量，用相关故障与容量约束推导回退链与切换风暴，推导链条完整、边界意识强。互斥误区、自测答案、来源与前沿问题多数具体可查，SVG、链接与结构门禁全部通过。
- **已核实**：温度 logits、图像 1,049/765 与总预算、工具循环 14,067/13,317/25,745、TTFT 15.775/25.46/2.575/1.075、取消 380/0.0057/12.7%、断线 15/60/211、重试与抖动、burn rate、5 分钟/1 小时缓存与批处理成本、前缀盈亏平衡、阈值/FDP/S/L*、TTL/容量/新鲜度、验证器 0.1798/18.0%、路由混淆矩阵/预算/级联、容量与熔断 worker、预算 800/45.6/2.28 倍等均复算一致。
- **残余风险**：① 2025 官方文档快照与 2026-12-25 当前 Anthropic 文档存在差异（当前较新模型读取缓存价可低至 0.025×/0.05×、新增自动缓存等）；正文已注明快照与例外，但主代理可加一条 2026 更新提示。② OpenAI 文档来源记录注明 403，相关字段事实未独立 curl 核实，建议上线前用可访问官方页面复核。③ 论文接收状态是本次通过 arXiv 注释/摘要核出的，`sources.json` 若作正式来源页应同步更新 `verified` 日期与 venue。④ 部分结论依赖独立/平稳泊松/确定性延迟假设（路由、语义缓存、TTL、熔断），正文已多处声明，但读者仍应按自身流量校准。
- **总体判断**：内容底座和教学价值很好，但 **不建议直接验收**；修复 §6 的 **2 个 blocker** 与 **8 个 major**（其中来源状态为 3 项独立 major，建议同批更新 `sources.json`/`apps.json`）后再复验。其余 minor 可在同批修复；当前 `check-apps-topic` 为 0 问题，但这些结构门禁未覆盖数学、来源状态与覆盖深度的实质错误。

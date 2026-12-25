# Computer-Use 与浏览器 Agent / 子代理与任务委派 独立复核报告

- 复核日期：2026-12-25
- 复核范围：`agt.harness.computer`（主题页 1 + 单元 5：webarena、osworld、visual-grounding、benchmarks、cua）与 `agt.harness.subagent`（主题页 1 + 单元 4：context-isolation、parallel-delegation、failure-propagation、when-not），共 9 个单元页、2 个主题页
- 复核方法：完整通读 + 自动门禁（`check-agents-topic.mjs`、`agents-audit.mjs`）+ 数值复算（node）+ 来源元数据核对（`sources.json`、arXiv API/HTML、OpenAI/Anthropic 官方页面抽查）
- 统计：单元页 9 个；非空白字符约 133,655；汉字约 69,772。主题页 2 个；非空白字符约 18,136；汉字约 7,107。

## 1. 结论总表

| 主题 | 单元 | 结论 | 主要问题 |
| --- | --- | --- | --- |
| agt.harness.computer | 主题页 | Pass | 主题页数字与来源均核验通过；五单元分工、SVG、路线、前沿与阅读检查完整，不是单元摘要拼接 |
| agt.harness.computer | agt.harness.computer.webarena | Pass with fixes | Windows Agent Arena 误写为“11 领域”（应为 6 个领域 / 11 个程序应用），2 处 |
| agt.harness.computer | agt.harness.computer.osworld | Pass with fixes | 同上 2 处；其余任务数、置信区间、坐标容差、等待与重试算例复算通过 |
| agt.harness.computer | agt.harness.computer.visual-grounding | Pass with fixes | blocker：`0.736^10≈0.0469` 应为 `0.0466`；表 1 写“五种路线”实为 6 种 |
| agt.harness.computer | agt.harness.computer.benchmarks | Pass with fixes | Windows Agent Arena 误写“11 领域”2 处；WebVoyager 前沿条目缺证据类型/绑定来源 |
| agt.harness.computer | agt.harness.computer.cua | Pass with fixes | major：误读 OpenAI 表格，称 WebVoyager 人类也是 87.0%（表格 Human 列为“-”） |
| agt.harness.subagent | 主题页 | Pass with fixes | MAST 标注一致性表述与活锁预印本描述需微调；SVG 回流箭头指向需澄清 |
| agt.harness.subagent | agt.harness.subagent.context-isolation | Pass with fixes | blocker：H/F 定义、总成本公式与算例不一致；major：子代理不能嵌套（与当前官方文档矛盾）、1,000–2,000 token 摘要归属错误 |
| agt.harness.subagent | agt.harness.subagent.parallel-delegation | Pass with fixes | minor：`k^2` 对键措辞错误；活锁论文描述需精确 |
| agt.harness.subagent | agt.harness.subagent.failure-propagation | Pass with fixes | minor：MAST 标注一致性表述、活锁论文描述与证据标注 |
| agt.harness.subagent | agt.harness.subagent.when-not | Pass | 四道闸门、净收益、每次成功成本、强耦合反例复算通过；仅表格编号与“三组算例”表述为 nit |

## 2. 逐单元发现

### agt.harness.computer.webarena WebArena 与浏览器环境

- [major] `src/content/handbook/agents/harness/computer/webarena.md:206`、`:238` — “150+ 条任务、11 领域”/“150+ 条任务、11 个领域” → Windows Agent Arena 论文（arXiv:2409.08264）Table 3 “Task curation for Windows OS”列出 6 个 domain：Office、Web Browsing、Windows System、Coding、Media、Windows Utilities，合计 154 条任务；Figure 2 caption 写明 “across 11 programs/applications”。11 是程序/应用数，不是领域数 → 建议统一改为“150+ 条任务、6 个领域（11 个程序/应用）”或“154 条任务、11 个应用”。

除上述外未发现需修复问题。本单元算例与来源质量很高：`0.1441×812=117.0`、`0.7824×812=635.3`、SE 1.23/1.45 个百分点、95% 区间 `[12.0%,16.8%]`/`[75.4%,81.1%]`、`0.95^10/20/30=0.599/0.358/0.215`、`0.99^20≈0.818`、`p_obs` 公式与 FPR 示例（0.206、0.27、相对高估 35%）均经 node 复算一致；WebArena 812 任务、GPT-4 14.41%、人类 78.24%、Docker/reset、GPT-4 `fuzzy_match`、动作列表、Mind2Web/WebShop 数字均与论文一致。

### agt.harness.computer.osworld OSWorld 与桌面操作

- [major] `src/content/handbook/agents/harness/computer/osworld.md:190`、`:223` — “150+ 条任务、11 领域”/“150+ 条任务、11 个领域” → 同 webarena 单元：Windows Agent Arena 为 6 个领域、11 个程序/应用、154 条任务 → 建议改为“6 个领域（11 个程序/应用）”。

除上述外未发现需修复问题。OSWorld 369 任务、12.24%/72.36%、多应用 6.57%、15 步设置、截图+无障碍树/SoM 对比、分辨率/窗口扰动观察均与论文一致；`0.1224×369=45.2`、`0.7236×369=267.0`、SE 1.71/2.33 个百分点、CI `[8.9%,15.6%]`、坐标容差 `12/1920=0.625%`/`12/1080=1.111%`、缩放 1.875、等待 3.08 h/11.5 min/7.69 h/28.8 min、`0.8^3=0.512`、`p_eff=0.96/0.944`、`0.96^3≈0.885`/`0.944^3≈0.841`、平均 1.2 次尝试均复算通过。AndroidWorld 截图 2400×1080 亦经论文核对。

### agt.harness.computer.visual-grounding 视觉定位与动作空间

- [blocker] `src/content/handbook/agents/harness/computer/visual-grounding.md:192` — `p_{\text{step}}''=0.92\times0.80\times1.00=0.736,\qquad 0.736^{10}\approx0.0469` → 用 node 复算 `0.736^10 = 0.0466421…`，应写 `0.0466`（4.66%），不是 `0.0469` → 修正为 `0.736^{10}\approx0.0466`；第 194 行“从 4.2% 拉到 4.7%”在 4.66% 四舍五入下仍成立，无需改。
- [minor] `src/content/handbook/agents/harness/computer/visual-grounding.md:202` — “表 1 对比五种定位/动作路线。” → 表 1 实际有 6 行路线（DOM/无障碍树元素 ID、文本候选、Set-of-Mark、像素坐标、混合/SeeAct、端到端 GUI 模型）→ 改为“六种”。

其余推导与算例复算通过：`0.92×0.80×0.99=0.72864`、`^10≈0.0422`；`0.92×0.95×0.99=0.86526`、`^10≈0.2352`，约 5.6 倍；`0.8×0.95×0.99=0.7524`、`^10≈0.0581`；候选 token `120×28=3,360`、15 步 50,400、300 候选 126,000；成本 0.151/0.378 美元；坐标容差 `16/1920=0.833%`、`16/1080=1.481%`、`32×1024/1920=17.1`、`32×1280/1920=21.3`；均匀误差命中 `32/38.4=0.833`、联合 0.694；SoM/SeeAct/UI-TARS 数字（51.1%、RefCOCOg、24.6/22.7/46.6）与来源一致。另提示：`agents.json` 中 keypoint“SeeAct 结合截图与 HTML，先定位元素再决定动作”措辞与 SeeAct 实际“先规划、后定位”不完全一致；正文处理正确（plan → ground → action），无需改正文，数据措辞可由主代理酌情修正。

### agt.harness.computer.benchmarks 多模态 Web 基准与长程可靠性

- [major] `src/content/handbook/agents/harness/computer/benchmarks.md:219`、`:252` — “150+ 条、11 领域”/“150+ 条任务、11 个领域” → 同 webarena/osworld：Windows Agent Arena 为 6 个领域、11 个程序/应用 → 统一修改。
- [minor] `src/content/handbook/agents/harness/computer/benchmarks.md:250` — 研究前沿条目“**WebVoyager（2024，在线网页基准）**”未写“预印本/同行评议/技术报告/会议”之一，且本页明确未绑定其原论文 → 建议标注“预印本（2024，arXiv:2401.13919）”并加入来源，或明确写“转引自 AndroidWorld 对比表（未绑定原论文）”；否则该条目与同节其他条目的证据类型标注不一致。

其余未发现需修复问题。VisualWebArena 910/46（5.1%）/16.4%/88.7%、BrowserGym 6 LLM×6 基准与 39.1%/8.5%、WebVoyager 15 网站/643 任务、AndroidWorld 30.6%/80.0%、WAA 19.5%/74.5%、OSWorld 12.24%/72.36%/6.57% 均核对；`0.164×910=149.2`、`0.887×910=807.2`、SE 1.23/1.05 个百分点、CI `[14.0%,18.8%]`、`0.3^3=0.027`、`1-0.7^3=0.657`、`0.5^3=0.125`/`0.875`、`p_eff=0.99275`、`^20≈0.865`、`0.97375^20≈0.587`、平均 1.045 次、接管 `0.369/0.438`、人工 0.5/1 分钟、`0.87×643=559.4` 全部复算一致。pass^k 与 pass@k 的定义、正相关下界、检测—重试与接管模型写得清楚。

### agt.harness.computer.cua 商业 Computer-Use Agent 与安全

- [major] `src/content/handbook/agents/harness/computer/cua.md:156` — “WebVoyager `0.87\times643=559.4` 条，博客表格中人类也是 87.0%，两者在报告口径下持平。” → OpenAI CUA 博客（2025-01-23）表格列头为 `OpenAI CUA | Web browsing agents Previous SOTA | Previous SOTA | Human`；WebVoyager 行为 `87.0% | 56.0% | 87.0% | -`，Human 列是“-”（未报告），第二个 87.0% 是前 SOTA 浏览器 Agent，不是人类 → 建议改为“博客表格中 WebVoyager 的人类列为‘-’（未报告）；该行另一个 87.0% 是前 SOTA 浏览器 Agent 的成绩，不能据此说与人类持平”。

其余未发现需修复问题。CUA 博客的 38.1%/58.1%/87.0%/72.4%、Watch mode、敏感动作确认、任务限制、黑名单、监控模型、检测管线、instruction hierarchy、早期红队“除一例外”、test-time scaling 均经官方页面核对；ASR 算例 `0.1→0.651`、`0.005→0.049`、`0.001→0.010`、`M=30→0.030`、确认阈值 `2/2000=0.001`、`pL=20/0.2`、确认负担 3 次 6 秒（+10%）、7.5 次 15 秒（+25%）、token 22,500、0.0675 美元、10,000 任务 675 美元、2,000 次确认/4,000 秒均复算一致。证据边界（厂商自评、非独立审计）写得克制。需主代理复核：`cua.md:13,226` 关于 Anthropic Computer use 文档“beta/虚拟显示/提示注入提醒”的细节，本次 `curl docs.claude.com` 返回“App unavailable in region”，无法独立抓取核对；`sources.json` 记录 verified 2026-12-23，暂按一致处理。

### agt.harness.subagent.context-isolation 上下文隔离与子任务接口

- [blocker] `src/content/handbook/agents/harness/subagent/context-isolation.md:96`、`:114`、`:192`、`:198` — 第 96 行定义 `H_inline = H_0 + Δ_inline`、`H_deleg = H_0 + p + r`（不含固定开销 `F`），第 114 行总成本写 `[S F + S H_deleg + d S(S-1)/2] + C_sub`；但第 192/198 行算例却计算 `H_inline = 12,000 + 4,300 + 18,360 = 34,660`、`H_deleg = 12,000 + 4,300 + 700 + 900 = 17,900`（已含 `F=12,000`）。若按第 114 行公式代入第 198 行的 `H_deleg`，总成本为 `10×12,000 + 10×17,900 + 24,750 + 222,660 = 546,410`，与第 218 行报告的 `426,410` 不一致（多算了一次 `10×F=120,000`）。算例最终数字 371,350 / 203,750 / 426,410 本身正确，错在符号定义与总成本公式 → 建议统一为“H 含 F”：`H_inline = F + H_0 + Δ_inline`、`H_deleg = F + H_0 + p + r`（与 34,660/17,900 及 54.2%/28.0% 占用率一致），并把第 114 行改为 `[S H_deleg + d S(S-1)/2] + C_sub`；若坚持 H 不含 F，则算例的 H 应改为 22,660/5,900（占用率 35.4%/9.2%），不推荐。
- [major] `src/content/handbook/agents/harness/subagent/context-isolation.md:35`、`:175`、`:281` — “子代理完成任务后把结果返回主线程，且不能继续创建子代理（文档版本 2025）”“子代理没有嵌套委派能力”“不能再创建子代理” → 当前 Claude Code 官方文档（本次 2026-12-25 抓取 `https://code.claude.com/docs/en/sub-agents`）明确有 “Let subagents spawn their own subagents” 一节：“By default, a subagent can spawn subagents of its own, up to three layers below the main conversation… set `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH`… Set 1 to turn nesting off.” 该说法也与 `failure-propagation.md:13` 的“主代理→研究子代理→检索子代理”三层委派链及 `:35,:142` 的多层深度模型直接矛盾 → 建议改为“当前 Claude Code 默认允许子代理继续创建子代理，最多向下三层（可用 `CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` 调整）；因此深层委派需要深度上限、环检测、逐字约束传递与独立验证”，并同步修改 `:281` 的前沿描述；不要把“扁平”写成产品能力限制，可作为设计建议。
- [major] `src/content/handbook/agents/harness/subagent/context-isolation.md:15`、`:280` — “Anthropic 在 2025 年的多代理研究系统工程博客中称，子代理会把探索压缩成约 1,000–2,000 token 的摘要返回主代理（source:anthropic-multiagent）” → 本次抓取 `anthropic-multiagent` 博客全文不含 “1,000” 或 “2,000”；该数字实际出自 Anthropic 另一篇工程博客 “Effective context engineering for AI agents”（2025-09-29，https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents）：“returns only a condensed, distilled summary of its work (often 1,000-2,000 tokens)” → 建议补入该来源并把数字归到该文；或删去具体区间，改为“压缩成紧凑摘要”并保留 `anthropic-multiagent` 链接。

其余未发现需修复问题。重复历史模型推导（`in_t = F + Σ_{j<t} d_j`、交换求和、`T F + d T(T-1)/2`）、`S(Δ_inline-p-r)`、返工期望 `Nq c_rework` 与阈值 `c_schema < (q-q')c_rework`、任务契约/结果信封表、带幂等键/预算/超时/schema 校验/验收降级的伪代码都写得很扎实；`18×1,020=18,360`、`34,660/64,000=54.2%`、`17,900/64,000=28.0%`、`10×34,660+24,750=371,350`、`10×17,900+24,750=203,750`、`18×3,700+1,020×153=222,660`、`426,410`、`+14.8%`、`4×0.25×6,000=6,000`、`4×0.05×6,000+4×300=2,400`、净省 3,600（60%）、阈值 1,200 均复算一致（仅 H 定义/公式需按上修正）。

### agt.harness.subagent.parallel-delegation 并行委派与编排

- [minor] `src/content/handbook/agents/harness/subagent/parallel-delegation.md:133` — “对任意一对 worker，某个键同时被两者选中的概率约为 `(k/m)^2`，共有 `k^2` 对键，因此这对 worker 期望共享 `k^2/m` 个键” → 应为“共有 `m` 个键”：每个键同时被选中的概率 `(k/m)^2`，期望共享 `m·(k/m)^2 = k^2/m` 个键。另“`C(n,2)k^2/m` 即期望的重叠键对数”严格说是 (worker 对, 共享键) 的期望计数；`n=6,k=4,m=200` 时每对 worker 至少共享一键的概率约 0.078，受影响 worker 对期望约 `15×0.078≈1.17`，与“约 1.2 对”近似相符，建议措辞上区分“重叠键对数”与“受影响的 worker 对数”。
- [minor] `src/content/handbook/agents/harness/subagent/parallel-delegation.md:298` — 活锁描述“讨论委派链中的活锁：系统持续产生动作却无法收敛到终态。并行编排中的互相等待、重试风暴与重复分派是典型诱因” → 该预印本（arXiv:2612.09306）摘要的实际机制是外部受控 endpoint 把 harness 的完成阈值卡在不可达处，使 Agent 陷入验证循环（Adversarial delegation 把 pooled liveness failure 从 4.60% 提高到 41.79%，AILD 在 controller 强制阈值时超过 70%，D-MTD 可降至 0.0%）；“互相等待/重试风暴/重复分派”是本单元自拟的示意诱因，不是该论文的实证结论 → 建议区分“本单元示意模型”与“论文实际威胁模型”，并补上论文的关键数字（见 failure-propagation 条目）。

其余未发现需修复问题。`T(n)=T_fixed+W/n+bn`、`n*=sqrt(W/b)=sqrt(24)≈4.90`（取 5）、T(1/4/5/6/8)=39.5/17.0/16.7/17.0/18.5、加速比 2.37/2.32/2.14、Amdahl 上界、`C_m=180,000`（3.6 倍）、阈值 `1.3/200=0.0065`、时间项 `-0.004`、容斥 `30×3-6×3+2=74`、冗余率 17.8%、`16/74=21.6%`、重叠期望 `C(6,2)×16/200=1.2` 全部复算一致。Anthropic 的 90.2%、15×/4×、80%、3–5 个子代理与 Cognition 的反方观点均与来源一致，等预算基线与只读/写分区写得清楚。

### agt.harness.subagent.failure-propagation 失败传播与委派层级

- [minor] `src/content/handbook/agents/harness/subagent/failure-propagation.md:268` — “争议在于类别边界、标注一致性、跨框架可比性” → MAST 论文摘要明确报告高标注者一致性（“validated by high inter-annotator agreement (kappa = 0.88)”）；笼统说“标注一致性仍待检验”会误导学习者 → 建议改为“论文报告 κ=0.88 的内部标注一致性，但类别边界重叠、跨框架/外部复现与受控实验仍待检验”。
- [minor] `src/content/handbook/agents/harness/subagent/failure-propagation.md:168`、`:269` — “把这类现象称为委派诱导的活性失败…：委派结构本身会制造新的等待与循环”/“讨论委派结构导致的活性失败：系统持续有动作却无法收敛到终止” → 该论文摘要的核心是“攻击者控制一个 schema 合法的委派 endpoint，把完成阈值保持在刚好不可达，使 Agent 陷入验证循环并耗尽预算”，与 prompt injection 不同，不需要模型访问；并给出 4.60%→41.79%、AILD>70%、D-MTD 等量化结果。本单元的“澄清乒乓/重试风暴/重复分派”是自拟示意，不是论文发现 → 建议按摘要准确描述论文机制与数字；同时该论文 arXiv comment 写“Accepted to IEEE TPS 2026”，而 `sources.json` 与正文均标“预印本”，建议核对 TPS 全称与接收状态后统一更新来源与标签（至少注明已接收）。
- [nit] `src/content/handbook/agents/harness/subagent/failure-propagation.md:15`、`:72`、`:260`、`:268`、`:281` — 将 MAST 第三类写作“任务验证与终止”，论文官方类别名为 “FC3. Task Verification”（“过早终止”“无法终止”是其子模式）→ 可选对齐为“任务验证（含终止相关模式）”；该译名在 parallel-delegation、when-not、主题页中也有出现，若要统一可一并调整。

其余未发现需修复问题。贝叶斯后验 `P(R)=0.719`、`P(S|R)=0.8957`、虚假占比 `0.1043`、`0.8957^3≈0.7186`、至少一个虚假 28.1%、`p=0.5` 时 `0.585/0.7863/21.4%`、验证阈值 `0.9×0.1043×20,000=1,877`、约束保留 `0.9^3=0.729`、期望保留 3.645、`0.729^5≈0.2059`、`0.8574^5≈0.4633`、`0.512^5≈0.0352`、摘要 `1200→600→300→150`（12.5%）、一致概率 `2^{1-3}=0.25`、`0.25^3=0.0156`、`2^{-3}=0.125`、`4^{-2}=0.0625`、链成功率 `0.7787×0.729≈0.5677` 全部复算一致；进度/死锁/活锁定义与带深度上限、环检测、幂等键、进度窗口、独立验证、升级的伪代码质量很高。

### agt.harness.subagent.when-not 何时拆分与替代方案

- [nit] `src/content/handbook/agents/harness/subagent/when-not.md:122`、`:223`、`:278` — 正文引用“表 1”“表 2”，但第 124/225 行的两张表未在表上标注“表 1/表 2”；第 278 行“三组手算示例（净收益、每次成功成本、强耦合反例）”实际是 2 个 H3 示例（示例一内含强耦合反例）→ 可选补表格编号，并把“三组”改为“两组示例（含强耦合反例）”或拆分出第三个 H3。

未发现需修复的实质问题。四道闸门、`ΔU = VΔp - cΔT - λΔL - D_dbg`、盈亏平衡阈值 `Δp*`、每次成功成本 `T/p` 与条件 `T_m/T_s < p_m/p_s`、`C_success,s=81,081`、`C_success,m=265,823`、3.28 倍、`184,742 token≈1.85 元/成功`、`ΔU=10.6`、`Δp*=0.0288`、`Δp=0.02→-4.4`、`D_dbg=0→25.6`、`D_dbg=30→Δp*=0.0588`、强耦合 `-68` 全部复算一致；结构选择伪代码的缓存、特征检查、回退路径与复杂度说明合理。替代方案（工具化/分阶段提示/确定性工作流/混合结构）与“从简单开始、按测量升级、保留回退”的工程建议具体可执行。

## 3. 主题页发现

### agt.harness.computer 主题页

- 未发现需修复问题。SVG 经 XML 解析合法：`viewBox="0 0 780 132"`、`role="img"`、`aria-labelledby="cua-map-title cua-map-desc"`，含 `<title>`/`<desc>` 文字等价描述，5 个节点与 5 个单元一一对应，矩形均在画布内；`<figcaption>` 为纯文本。
- 导航与综合：链接全部 5 个 `unit:agt.harness.computer.*`，另有 19 个 topic/unit/branch/story/path 目标、9 个唯一 source 链接（10 个链接），全部可解析；包含模块问题与 4 条可观察成果、五单元分工表与依赖关系、演进主线位置（方法分化·专用 Agent 路线）、先修/关联/岗位路线、路线 A/B/C、研究前沿与开放问题、阅读顺序与检查方式，属于综合与导航而非单元摘要拼接。
- 数字核对：812/14.41%/78.24%、369/12.24%/72.36%、910/16.4%/88.7%、CUA OSWorld 38.1%（人类 72.4%）、WebShop 118 万商品/12,087 条指令、Mind2Web 137 网站/31 领域/2,350 任务、BrowserGym/AndroidWorld/WAA/UI-TARS 的证据类型标注均与来源一致；OSWorld-Verified 明确以官方发布为准、未引未经核验数字。
- 可选 nit：`computer.md:85` 写“能手算 812 条任务的置信区间与 `q^L` 连乘”，与单元内容一致；无问题。

### agt.harness.subagent 主题页

- [minor] `src/content/handbook/agents/harness/subagent.md:100` — “类别边界与标注一致性仍待检验” → MAST 报告 κ=0.88 的高内部标注一致性 → 改为承认高一致性，聚焦外部效度/跨框架复现（同 failure-propagation 条目）。
- [minor] `src/content/handbook/agents/harness/subagent.md:76`、`:100`、`:120` — 活锁预印本的描述“系统持续有动作却无法收敛到终止”“委派结构导致的活性失败”较宽泛，且标“预印本（2026）”；论文实际为外部受控 endpoint 卡住完成阈值的对抗性机制，arXiv comment 显示 Accepted to IEEE TPS 2026 → 与 failure-propagation 条目一并精确化并核对来源标签。
- [nit] `src/content/handbook/agents/harness/subagent.md:58-59`、`:67` — SVG 虚线回流箭头从第 4 个框（何时拆分）回到第 1 个框（上下文隔离与接口），而箭头旁文字与 figcaption 说“回退到单代理、工具化或工作流”（图中没有这些节点）→ 建议增加独立的“回退/替代方案”节点，或把箭头标签改为“回到起点重新评估”，避免读者误以为回退到单元 1；另 marker 填充色 `#586779` 与虚线描边 `#5b4b9a` 不一致，属外观 nit。
- 其余检查通过：SVG 经 XML 解析合法（`viewBox="0 0 760 158"`、`role="img"`、`aria-labelledby="subagent-map-title subagent-map-desc"`、marker id `subagent-arrow`），4 个节点与 4 个单元对应；链接全部 4 个 `unit:agt.harness.subagent.*`、14 个其他 topic/unit/branch/story/path 目标、7 个唯一 source 链接（18 个链接），全部可解析；含模块问题与 4 条成果、四单元分工与设计链、演进主线（方法分化→前沿探索）、先修/关联/岗位、路线 A/B/C、研究前沿、阅读顺序与检查、参考资料；不是单元摘要拼接。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| agt.harness.computer.webarena | 无（5 项全部实质覆盖） | 无（九类要素齐全，7 条误区，4 道自测带要点） | Windows Agent Arena“11 领域”来源事实错误；与 osworld/visual-grounding/benchmarks 边界清楚 |
| agt.harness.computer.osworld | 无 | 无（8 条误区，4 道自测） | 同上 WAA 错误；坐标容差与 visual-grounding 用不同按钮尺寸（24 vs 32 px）属有意分工，无矛盾 |
| agt.harness.computer.visual-grounding | 无；`agents.json` keypoint 2“先定位元素再决定动作”措辞不准确，正文正确写为“先规划、后定位” | 无（8 条误区，4 道自测） | 容差推导与 osworld 有重叠但数值设定不同，边界已声明；`0.736^10` 算例错误 |
| agt.harness.computer.benchmarks | 无 | 无（8 条误区，4 道自测） | WAA 错误；WebVoyager 前沿未标证据类型/未绑定原论文；与 eval.reliability 的 pass^k 边界已声明 |
| agt.harness.computer.cua | 无 | 无（8 条误区，4 道自测） | WebVoyager 人类 87.0% 误读；Anthropic 文档细节因区域限制未能独立抓取（需主代理复核）；与 permissions.untrusted/approval/sandbox-boundary/guardrails 边界清楚 |
| agt.harness.subagent.context-isolation | 无 | 无（6 条误区，3 道自测） | H/F 公式不一致；子代理不能嵌套与当前官方文档及 failure-propagation 三层链矛盾；1,000–2,000 token 归属错误；与 parallel-delegation/failure-propagation/when-not 边界清楚 |
| agt.harness.subagent.parallel-delegation | 无 | 无（6 条误区，3 道自测） | `k^2` 对键措辞错误；活锁论文描述宽泛；与 agt.multi.topology、patterns 边界清楚 |
| agt.harness.subagent.failure-propagation | 无 | 无（6 条误区，3 道自测） | MAST κ=0.88 表述、活锁论文描述与证据标注；与 agt.multi.failure.*、verification 边界清楚 |
| agt.harness.subagent.when-not | 无 | 无（6 条误区，3 道自测） | 仅表格编号/“三组算例”表述 nit；与 context-isolation/parallel-delegation/failure-propagation 边界清楚 |

补充核对结论：9 个单元均含问题动机、先修与直觉、定义/符号/假设、推导/机制、手算示例、对比/权衡、误区/反例/失效、前沿/开放问题、自测（3–4 题均带要点）、参考资料、覆盖检查与边界；每个单元至少 1 条 2024+ 来源且实质支撑前沿讨论；每个单元至少 6 条误区并说明假设被破坏后的现象；未发现跨单元长段复制（`agents-audit.mjs` 对本 9 个单元无 overlap 警告）。

## 5. 门禁输出

- `node scripts/check-agents-topic.mjs agt.harness.computer`：`count: 0`，`problems: []`。文件 6 个（5 单元 + 主题页）：单元 chars 13,459–14,639、cjk 6,828–8,066、formulas 105–127、tables 24–26、codeBlocks 1、sourceLinks 3–6、internalLinks 15–18；主题页 chars 9,060、cjk 3,267、sourceLinks 10、internalLinks 38。
- `node scripts/check-agents-topic.mjs agt.harness.subagent`：`count: 0`，`problems: []`。文件 5 个（4 单元 + 主题页）：单元 chars 15,460–16,740、cjk 8,120–9,182、formulas 94–219、tables 26–37、codeBlocks 1、sourceLinks 13–16、internalLinks 13–20；主题页 chars 9,076、cjk 3,840、sourceLinks 18、internalLinks 26。
- `node scripts/agents-audit.mjs`：全领域 `issues: 5`（均为 `agt.multi.learning` 及其实体文件缺失，超出本次范围），`warnings: 1`（`agt.harness.realtime.eval|agt.harness.realtime.tools` 8 个 28 字 shingle 重叠，超出本次范围）；本次 9 个单元无 issue/warning/overlap。
- 说明：门禁全部通过，但上述来源事实错误（WAA 11 领域、CUA 人类 87%、嵌套子代理、1k–2k 归属、0.736^10、公式一致性）不会被结构门禁捕获，已由人工复算与来源核对发现。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/agents/harness/computer/visual-grounding.md:192` — `0.736^{10}≈0.0469` 算错 — 改为 `0.0466`（4.66%）。
2. [blocker] `src/content/handbook/agents/harness/subagent/context-isolation.md:96,114,192,198` — H 定义与总成本公式/算例不一致（公式代入算例得 546,410，非 426,410）— 将 `F` 并入 H 定义（`H_inline=F+H_0+Δ_inline`、`H_deleg=F+H_0+p+r`），并删去第 114 行的 `S F` 项；或同步改算例数值。
3. [major] `src/content/handbook/agents/harness/subagent/context-isolation.md:35,175,281` — “子代理不能继续创建子代理”与当前 Claude Code 文档（默认支持嵌套最多三层，`CLAUDE_CODE_MAX_SUBAGENT_SPAWN_DEPTH` 可调）及 failure-propagation 三层委派链矛盾 — 按当前文档改写，把深度上限/环检测保留为设计约束。
4. [major] `src/content/handbook/agents/harness/computer/cua.md:156` — 误称“博客表格中人类也是 87.0%” — OpenAI 表格 WebVoyager 的 Human 列为“-”，第二个 87.0% 是前 SOTA 浏览器 Agent；改为“人类未报告”，删除持平结论。
5. [major] `src/content/handbook/agents/harness/computer/webarena.md:206,238`、`osworld.md:190,223`、`benchmarks.md:219,252` — Windows Agent Arena 写成“11 个领域” — 论文为 6 个领域（11 个程序/应用）、154 条任务；统一改为“6 个领域（11 个程序/应用）”。
6. [major] `src/content/handbook/agents/harness/subagent/context-isolation.md:15,280` — 1,000–2,000 token 摘要误归 `anthropic-multiagent` — 实际出自 Anthropic “Effective context engineering for AI agents”（2025-09-29）；补入该来源并正确归属，或删去具体数字。
7. [minor] `src/content/handbook/agents/harness/subagent/parallel-delegation.md:133` — “共有 `k^2` 对键”错误 — 改为“共有 `m` 个键”，期望共享 `m(k/m)^2=k^2/m`；并区分重叠键对数与受影响 worker 对数。
8. [minor] `src/content/handbook/agents/harness/subagent/failure-propagation.md:168,269`、`parallel-delegation.md:298`、`context-isolation.md:283`、`subagent.md:76,100,120` — 活锁论文实际为对抗性 endpoint 卡住完成阈值（4.60%→41.79%，AILD>70%，D-MTD），非泛化“委派结构本身”；arXiv comment 显示 Accepted to IEEE TPS 2026 — 精确描述机制与数字，核对 TPS 全称并更新 `sources.json`/正文标签（预印本 vs 已接收）。
9. [minor] `src/content/handbook/agents/harness/subagent.md:100`、`failure-propagation.md:268` — “标注一致性仍待检验”与 MAST 报告的 κ=0.88 不符 — 承认高内部一致性，聚焦类别边界、外部效度与跨框架复现。
10. [minor] `src/content/handbook/agents/harness/computer/visual-grounding.md:202` — “五种定位/动作路线”与表 1 的 6 行不符 — 改为“六种”。
11. [minor] `src/content/handbook/agents/harness/computer/benchmarks.md:250` — WebVoyager 前沿条目缺证据类型/绑定来源 — 标“预印本（2024）”并补来源，或明确“转引自 AndroidWorld 对比表”。
12. [nit] `src/content/handbook/agents/harness/subagent.md:58-59,67` — SVG 回流箭头指向 box 1 与文字“回退到单代理/工具化/工作流”不一致 — 增加回退节点或改标签为“回到起点重新评估”；顺带统一 marker 颜色。
13. [nit] `src/content/handbook/agents/harness/subagent/when-not.md:122,223,278` — 表 1/表 2 未在表上标注；“三组手算示例”实为 2 个 H3（含强耦合子例）— 可选补编号并改措辞。
14. [nit] `failure-propagation.md:15,72,260,268,281`、`parallel-delegation.md:297`、`when-not.md:250`、`subagent.md:76,100` — MAST 第三类官方名为 “Task Verification”，正文写“任务验证与终止” — 可选统一为“任务验证（含终止相关模式）”。

## 7. 亮点与总体判断

- 总体质量高：两个主题的 9 个单元均具备完整的九类认知要素、真实推导、可复算账本、带幂等/超时/异常路径的伪代码、6–8 条实质误区、3–4 道带答案要点的自测、2024+ 前沿来源与明确的单元边界；主题页承担综合、导航、路线与前沿，不是单元摘要拼接。两个主题均通过结构门禁（`count: 0`）。
- 可保留的优质解释/算例：webarena 的 FPR/FNR 观测成功率公式、置信区间与 `q^L` 连乘；osworld 的归一化坐标容差、分辨率缩放、等待/并行吞吐与检查点重试；visual-grounding 的均匀误差命中概率与 plan/ground/exec 分解；benchmarks 的 pass^k vs pass@k、检测—重试与人类接管；cua 的乘性防御 ASR、确认期望损失阈值与确认负担；context-isolation 的完整历史重发模型与返工期望；parallel-delegation 的 `n*=sqrt(W/b)`、成本阈值、容斥去重与写冲突期望；failure-propagation 的贝叶斯后验、验证阈值、`r^{dJ}` 约束衰减与 `m^{1-k}` 一致性；when-not 的四道闸门、净收益阈值、每次成功成本与等预算基线。
- 建议：修复第 6 节 blocker 与 major 后可通过验收；其余 minor/nit 可一并处理。残余风险：`docs.claude.com` 对本次抓取返回区域限制，Anthropic Computer use 文档的 beta/虚拟显示/提示注入细节需主代理按 `sources.json` 的 verified 记录再确认；Claude Code 文档为在线更新页面，嵌套子代理深度等行为应以抓取日期版本为准；`livelock-2026` 的 IEEE TPS 2026 接收信息与 `sources.json` 的预印本标注需核对；WebVoyager 原论文未绑定，643/15 来自 AndroidWorld 对比表；`agents.json` 中 SeeAct keypoint 措辞“先定位元素再决定动作”不准确，正文已正确处理，建议数据侧顺手修正；工程博客（Anthropic/Cognition/OpenAI）属一手厂商材料，正文已按“工程博客/厂商报告”标注并保留条件，未当作同行评议结论。

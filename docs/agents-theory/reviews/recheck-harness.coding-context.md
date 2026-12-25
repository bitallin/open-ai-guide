# Agent Harness · 编码/验证/上下文/协议 修复复验报告

- 复验日期：2026-12-25
- 复验范围：`agt.harness.coding`（主题页 + 5 单元）、`agt.harness.verification`（主题页 + 4 单元）、`agt.harness.context`（主题页 + 5 单元）、`agt.harness.protocols`（主题页 + 5 单元），共 22 个正文文件；复验对象为 `agt.harness.verification-coding.md` §6（1–15）与 `agt.harness.protocols-context.md` §6（1–15）两份独立复核报告的 must-fix 清单，并抽查相关 §2 发现与数据同步项。
- 复验方法：读取两份原报告 §2/§6；逐项读取当前受影响文件的相关段落（`repomap.md`、`patch-test.md`、`swebench.md`、`verification/tests.md`、`verification/critic.md`、`verification/feedback-loop.md`、`verification.md`、`coding/aci.md`、`coding/platforms.md`、`context/budget.md`、`context/cache.md`、`context/compaction.md`、`context/memory-handoff.md`、`context.md`、`protocols/a2a.md`、`protocols/mcp.md`、`protocols/mcp-trust.md`、`protocols/skills.md`、`protocols.md`）；用 python3 重算全部关键数字（背包最优解、`C_correct` 与返工阈值、步数 `ceil`、缓存节省、窗口数、ρ=0.85 压缩周期、flaky 重跑、10 s 轮询次数等）；核对 `agents.json` keypoints 与 `sources.json` 元数据；运行 4 个主题的 `node scripts/check-agents-topic.mjs`。
- 门禁结果：`agt.harness.coding`、`agt.harness.verification`、`agt.harness.context`、`agt.harness.protocols` 均为 `count: 0`、`problems: []`；各文件 chars/cjk/formulas/tables/codeBlocks/sourceLinks/internalLinks 均无问题。

## 1. 逐项修复核验表

### 1.1 `agt.harness.verification-coding.md` §6

| 编号/发现 | 状态 | 证据（文件:行）与复算 |
| --- | --- | --- |
| C1 [blocker] `repomap` 0-1 背包最优解与差值错误 | fixed | `coding/repomap.md:102,182,236`：改为最优 A+B+D（成本 100、收益 1.9），A+C+D（90，1.7）次优，贪心 1.5 差 0.4；预算 90 最优 A+C+D（90，1.7），预算 70 贪心 B+C+D=60/1.5 最优。python 枚举复核一致 |
| C2 [blocker] `patch-test` 返工后“弱测试总成本更高”与 `C_accept` 口径冲突 | fixed | `coding/patch-test.md:53-58` 新增每正确接受补丁成本定义；`:188-193` 按该口径重算强 431,333 / 弱 490,000 token，并给出每接受补丁口径阈值约 416,667 token；`:270` 自测同步。python 复核 431,333 / 490,000 / 416,667 一致 |
| C3 [major] `tests` 检测率 $d$ 定义为套件级，与符号表/后文冲突 | fixed | `verification/tests.md:46` 改为“单条测试的检测率 $d$”“套件检测率 $D(m,d)=1-(1-d)^m$”“$\alpha$ 为套件层面误放行率”；`:55` 符号表为“单条测试对特定缺陷的检测率”；`:89` 后文一致 |
| C4 [major] `swebench` “在容器化环境中复现验证”无来源支撑 | fixed | `coding/swebench.md:154` 改为标注问题描述是否欠定、F2P 测试是否误杀合法解、难度估计、3 人独立标注取最高严重度；容器化 Docker 评测 harness 另行表述；`:257` 覆盖检查同步；`agents.json:2737` keypoint 3 改为“人工筛选与问题描述/测试公平性/难度分层标注” |
| C5 [minor] `tests` 伪代码 `P` 未更新、回归失败取错对象 | fixed | `verification/tests.md:138` 输出含 `P, V` 与失败结论；`:142` `P ← diff(W)`；`:149-152` `r_fail ← r2` / `r_fail ← r` 后再 `extract_failure(r_fail)` |
| C6 [minor] `tests` “重跑 2 次”与公式错位 | fixed | `verification/tests.md:175` 改为“总共运行 2 次（重跑 1 次）”对应 $(1-0.9417)^2\approx0.0034$、“总共运行 3 次（重跑 2 次）”对应 $0.0002$；总测试时间 2 倍或 3 倍；复算一致 |
| C7 [minor] `tests` 似然比依赖 $\beta=0.05$ 未写明 | fixed | `verification/tests.md:81` 已写“在 $\beta=0.05$ 时似然比从 $(1-0.05)/0.10=9.5$ 掉到 $(1-0.05)/0.25=3.8$” |
| C8 [minor] `critic` 过程奖励段复用符号 $p$ | fixed | `verification/critic.md:58` 符号表新增 $p_e$；`:69-80` 公式与算例改用 $p_e$；`:170-173` 示例三改用 $p_e$；best-of-N 的 $p$（`:52,108,156`）保留不变 |
| C9 [minor] `feedback-loop` “连续出现”与伪代码累计计数不一致 | fixed | `verification/feedback-loop.md:41,65,119` 统一为“累计出现/累计阈值”；`:153-154` 伪代码 `seen[s] += 1` 累计计数与定义一致 |
| C10 [minor] `repomap` 单轮 $C_{\text{ret}}$ 不应乘 $p_k$ | fixed | `coding/repomap.md:59-63,109` 单轮改为 $C_{\text{ret}}=C_{\text{search}}+kLt$ 并说明不读无法确认命中；多轮式 $C_{\text{ret}}^{(m)}=C_{\text{search}}/p_k+kLt$ 保留（`:68`） |
| C11 [minor] `swebench` 四格对照表述有误且弱于审计原文 | fixed | `coding/swebench.md:211,226` 改为“两模型 × 两 harness”四格；9/17 与 8/13 可凑出四格，但没有任何一个四格的四个提交同时满足 30 天窗口与 harness 版本一致 |
| C12 [minor] `aci` 把审计未测量的结论写成审计结论 | fixed | `coding/aci.md:199,208` 改为“公开记录缺少合规四格对照，无法归因到模型，也无法判断 harness 增益是否 model-specific” |
| C13 [minor] `platforms` “分数可能差出几个百分点”无来源 | fixed | `coding/platforms.md:13` 改为“分数可能明显变化，排名随之改变” |
| C14 [minor] `verification.md` 2024 编排模式/SDK 未链来源、“上下文重置”非博客原意 | fixed | `verification.md:66` 补 `source:anthropic-agents-2024`、`source:anthropic-agent-sdk`、`source:openai-agents-sdk`；改为“跨上下文窗口的会话交接（特性清单、进度文件、git 提交）与端到端终态验证” |
| C15 [nit] `tests.md:81`、`swebench.md:222`、`repomap.md:27,210`、`aci.md:207`、`platforms.md:177`、`verification.md` 长度 | fixed | `tests.md:81` 已写前提；`swebench.md:222` 为“官方报告（OpenAI，2024）”；`repomap.md:27` 删除无关 `fnd.eng.os` 链接、`:210` 补“按每文件约 70 token 估算”；`aci.md:207` 删“Codex 类/普遍采用”；`platforms.md:177` 改“约 2.0 倍”；`verification.md` 门禁 chars 由 7,399 降至 6,000（达 3,000–6,000 目标上界）。残余：`aci.md:238` 覆盖检查仍写“Codex 类编码 Agent”，与 keypoint 4 措辞一致，属非阻塞 |

### 1.2 `agt.harness.protocols-context.md` §6

| 编号/发现 | 状态 | 证据（文件:行）与复算 |
| --- | --- | --- |
| P1 [blocker] `budget` 步数阈值 off-by-one（floor→ceil，15/20→16/21，+33.3%→+31.25%） | fixed | `context/budget.md:97-101` 公式改 `ceil`；`:226,229` 示例 $t=\lceil15.8\rceil=16$、第 17 步开始前触发；`:242,245` $t'=\lceil20.9\rceil=21$、+5 步（$5/16=31.25\%$）；`:326` 自测同步；与 `compaction` 的 `ceil` 口径一致。python 复核 16/21 |
| P2 [blocker] `cache` $\Delta C_{\text{total}}$ 多减 $D$ | fixed | `context/cache.md:133-142` 改为 $\Delta C_{\text{total}}=c_{\text{in}}[(N-1)S(1-\alpha)]$，并说明 $D$ 在两种方案中都按全价计、相减抵消；`:15` 示例 109,400、节省 65.8%；python 复核 320,000−109,400=210,600 |
| P3 [blocker] `memory-handoff` 147,000 与 141,000/99,000 不一致 | fixed | `context/memory-handoff.md:23` 改为“多开一个 141,000 容量的窗口，净增约 99,000（7×147,000=1,029,000 对 8×141,000=1,128,000）”；`:144` 同步；`:240` 用“净增约 99,000”；python 复核 99,000 |
| P4 [major] `budget` 伪代码重复扣 $B_{\text{out}}$ | fixed | `context/budget.md:85-91` 写明 $\rho W+B_{\text{out}}+B_{\text{margin}}\le W$ 另行约束；`:178-179` 先校验该不等式，`budget ← rho*W - F`；`:195` 解释不重复扣除 |
| P5 [major] `a2a` v1.0.0（2026-03-12）被标为 2025 | fixed | `protocols/a2a.md:55,240,262` 标注 v1.0.0（2026-03-12）；`sources.json:340-348` `a2a-spec` year 改 2026、note 注 v1.0.0/2026-03-12；`protocols.md:70,97` 改“2026 年 3 月 A2A v1.0.0”；全文无“2025 年 A2A/最新规范（2025）”残留 |
| P6 [major] `compaction` ρ=0.85 压缩次数/输入错误 | fixed | `context/compaction.md:276` 改为 $m_1=22$、$m_2=19$，第 22、41 步后压缩，任务结束前共 2 次（继续才需第 3 次）；首次压缩输入约 23,000+1,000+1,200=25,200；python 复核 $H_{\max}=22,200$、$m_1=22$、$m_2=19$ |
| P7 [minor] `mcp` Registry/Extensions 非 2025-11-25 规范章节 | fixed | `protocols/mcp.md:15,23,227,257` 改为 Tasks/URL Elicitation/Authorization 属 2025-11-25 修订，Registry（预览）与 Extensions 为独立文档；`agents.json:1977` keypoint 5 同步 |
| P8 [minor] `mcp-trust` 乘积下界缺少独立/非负相关条件 | fixed | `protocols/mcp-trust.md:82-91` 改为独立/非负相关时才有 $\prod(1-b_i)\le P_{\text{bypass}}$，一般只有上界 $\min_i(1-b_i)$、下界 0（Fréchet）；`:225` 自测同步；`:98` 补 `.well-known` 回退 |
| P9 [minor] `cache` 把稳定前缀/KV 归给 Anthropic 文章 | fixed | `context/cache.md:174,345` 与 `context.md:74` 改为稳定前缀/KV 经验归 Manus，Anthropic 只保留最小高信号 token、精简工具/示例、JIT；参考条目 `cache.md:368-369` 同步 |
| P10 [minor] `cache` 稳定前缀 240,000/复用 234,000 与“固定文档”冲突 | fixed | `context/cache.md:13` 改为稳定前缀共 240,000、其中 234,000 在后续 39 步复用；系统提示 2,000+工具 4,000=6,000 对应 $S$，每步变化检索证据与观测 2,000 对应 $D$，与 `:15` 一致 |
| P11 [minor] `a2a` 10 s 任务“轮询两次 4 KB”与公式不一致 | fixed | `protocols/a2a.md:160` 改为“按上式保守计数轮询 3 次约 6 KB（若第 10 s 查询直接拿到最终结果，则 2 次 4 KB）”；python 复核 $\lceil10/5\rceil+1=3$ |
| P12 [minor] `skills` 两篇综述早于 Agent Skills 却作为直接实证 | fixed | `protocols/skills.md:115,230` 改为两篇综述发表于 2025-03/06、早于 Agent Skills（2025-10），仅作结构类比证据、专项评测稀少；`protocols.md:98` 同步 |
| P13 [minor] `mcp` 92.3 人日阈值不含 $C_{\text{ops}}$ | fixed | `protocols/mcp.md:167` 加“在不计 $C_{\text{ops}}$ 的模型下”，并说明计入后阈值更低 |
| P14 [minor] 主题页长度超 3,000–6,000 目标 | not fixed（非阻塞） | 门禁 chars：`protocols.md` 9,688（原 9,379）、`context.md` 8,740（原 8,746），仍高于 6,000 目标；内容充实非空话，按原报告口径为可选压缩项，不构成 blocker/major |
| P15 [nit] `mcp.md:93,109`、`a2a.md:63`、`budget.md:108`、SVG 微调 | fixed（SVG 图注部分） | `mcp.md:93` 写“应（SHOULD）断开”、`:109` 写“只能写 stderr、不得向 stdout 写非 MCP 消息”；`a2a.md:63` 写“必须等到”；`budget.md:115` 注明“因果掩码……双向注意力则为 $L^2$”；`protocols.md:36-64` SVG 改为虚线外框“贯穿各层/贯穿边界”；`context.md:68` 图注写“二者共同支撑跨窗口交接”，未逐字提图中“压缩→工件”关系，属外观 nit |

## 2. 残余问题（均非 blocker/major）

1. [minor] `src/content/handbook/agents/harness/protocols.md`（9,688 非空白字符）与 `src/content/handbook/agents/harness/context.md`（8,740）仍超过主题页 3,000–6,000 的目标长度。要求：如需严格达标，压缩“学习路线/检查方式”与重复边界说明；否则可接受（结构与内容完整，门禁通过）。
2. [nit] `src/content/handbook/agents/harness/verification/feedback-loop.md:31` 直觉段仍写“连续两次错在同一处”，与 `:41` 正式定义“累计出现达到阈值”措辞不一致；建议改为“累计两次”。
3. [nit] `src/content/handbook/agents/harness/coding/aci.md:238` 覆盖检查仍写“Codex 类编码 Agent”，与 `:207` 已软化的正文及 `agents.json` keypoint 4 措辞一致；如需彻底收敛可同步改为“OpenHands 等受控循环平台”。
4. [nit] `src/content/handbook/agents/harness/verification/tests.md:138` 输出签名写“或失败结论”，而 `:154` 返回 `P, V, 失败(...)`；可写成 `输出: P, V, reason（或失败结论）` 以完全显式。
5. [nit] `src/content/handbook/agents/harness/context.md:68` 图注未逐字说明 SVG 中“压缩→工件”的箭头关系（现为“压缩……工件……二者共同支撑跨窗口交接”）；属外观项。

## 3. 最终结论

| 主题 | 结论 | 说明 |
| --- | --- | --- |
| `agt.harness.coding` | **Pass（修复已验证）** | §6 中 2 个 blocker（repomap 背包、patch-test 返工）、1 个 major（swebench 容器化）及全部 minor/nit 已修复；复算与门禁均通过；剩余 0 blocker、0 major |
| `agt.harness.verification` | **Pass（修复已验证）** | §6 中 1 个 major（tests 检测率定义）及全部 minor/nit 已修复；复算与门禁均通过；剩余 0 blocker、0 major |
| `agt.harness.context` | **Pass（修复已验证）** | §6 中 3 个 blocker（budget 步数、cache 公式、memory-handoff 147k）与 2 个 major（budget 伪代码、compaction ρ=0.85）及全部 minor/nit 已修复；复算与门禁均通过；剩余 0 blocker、0 major |
| `agt.harness.protocols` | **Pass（修复已验证）** | §6 中 1 个 major（a2a 版本/年份）及全部 minor/nit 已修复（`sources.json`、`agents.json` 同步）；剩余 0 blocker、0 major；仅主题页长度这一 minor 未压缩（非阻塞） |

统计：剩余 blocker 0 个、剩余 major 0 个；未修复的 minor 1 个（主题页长度，非阻塞）；残余 nit 4 个（措辞/图注，可选）。

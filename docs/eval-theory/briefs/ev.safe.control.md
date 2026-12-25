# 写作简报 · AI Control：抗颠覆的部署协议

- 主题 ID：`ev.safe.control`
- 所属方向：`ev.safe` · AI 安全、对齐与可解释性
- 主题页文件：`src/content/handbook/eval/safe/control.md`
- 单元目录：`src/content/handbook/eval/safe/control/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：ev.safe.attack, ev.safe.defense, core.posttrain.behavior
- 相关主题：ev.safe.capability, ev.safe.science, ev.safe.agent, ev.safe.mech, agt.harness.permissions, ev.eval.safety
- 方向调研笔记：`docs/eval-theory/research/ev.safe.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

AI Control 把「模型是否可信」换成「协议在不可信模型下是否仍然安全」：以威胁模型、control evaluation、可信/不可信监控、串谋防御、重采样与审计、CoT 可监控性与安全案例为核心，量化安全性与有用性—监控成本权衡。

## 本模块知识单元（按顺序写独立文件）

### 1. AI Control 问题设定、威胁模型与控制评估（`ev.safe.control.model`）
- 文件：`src/content/handbook/eval/safe/control/model.md`
- order：1
- 摘要：明确安全策略、不可信模型能力、可信监控者与审计预算，定义「在故意破坏下仍不提交有害结果」的成功标准；控制评估以载体任务、side task、攻击策略与安全概率对比协议。
- 必须覆盖的要点：
  - 安全策略与 threat model：不可信模型可访问哪些信息、监控者能力与串谋假设
  - 控制评估在同一载体任务上设置隐藏 side task（后门、数据外泄、破坏），用攻击策略与安全—有用性曲线比较协议
  - 基本协议族：trusted editing、trusted monitoring、untrusted monitoring、auditing、defer-to-trusted
  - 评测单位是「协议 + 模型 + 攻击预算」，不能只报单一成功率；需报告安全率、有用性与监控成本
  - 安全案例把协议假设、残余风险与应急动作写入可审计论证
- 绑定来源 ID：ai-control-2024、control-safety-case-2025、shade-arena-2025

### 2. 可信/不可信监控、串谋与自适应攻击（`ev.safe.control.monitor`）
- 文件：`src/content/handbook/eval/safe/control/monitor.md`
- order：2
- 摘要：可信监控用弱模型或规则审查强模型输出；不可信监控让同源模型审查并需防串谋（跨样本隐写、奖励共谋、选择性配合）。监控者本身可成为攻击面：提示注入、输出混淆与自适应攻击可系统性绕过协议。
- 必须覆盖的要点：
  - trusted monitoring：可信模型给可疑度评分，阈值下放行或编辑；成本与误报决定安全—有用性
  - untrusted monitoring 与 collusion：同模型实例共享信息时可串谋，需隔离上下文、随机化任务与审计抽查
  - 串谋通道包括隐写、触发词、输出格式与跨任务关联；in-context scheming 与 secret collusion 提供行为证据
  - 自适应攻击：知道协议与监控器的模型可用提示注入、任务伪装与多轮改写攻击监控者，多数协议可被绕过
  - 监控者评估需报告攻击者知识假设、误报率、延迟与最坏情况，不可只报平均检测率
- 绑定来源 ID：ai-control-2024、adaptive-monitor-attacks-2025、monitoring-reasoning-models-2025、scheming-in-context-2024、secret-collusion-2024

### 3. 重采样、审计与人类在环（`ev.safe.control.resample`）
- 文件：`src/content/handbook/eval/safe/control/resample.md`
- order：3
- 摘要：当监控发现可疑时，不直接放行或丢弃，而是让不可信模型多次采样并由审计选择或 defer；Ctrl-Z 给出重采样协议的理论下界与实验提升，但重采样可能放大自适应攻击。
- 必须覆盖的要点：
  - defer-to-resample/Ctrl-Z：可疑样本多次采样，监控选最不可疑者提交，提高攻击成本
  - 审计与人类在环：按预算抽查最可疑样本，预算分配（top-k、分层抽样）影响安全概率
  - 编辑或改写（trusted editing）作为低预算替代，但可能引入错误或洗白后门
  - 重采样可被自适应攻击利用：对 Defer-to-Resample 的提示注入可被放大为 best-of-n
  - 协议比较需统一任务分布、监控器与攻击预算，并报告额外采样倍数的计算成本
- 绑定来源 ID：ctrl-z-2025、ai-control-2024、adaptive-monitor-attacks-2025

### 4. 推理模型监控、CoT 可监控性与混淆（`ev.safe.control.cot`）
- 文件：`src/content/handbook/eval/safe/control/cot.md`
- order：4
- 摘要：对推理模型的思维链监控可暴露奖励黑客与破坏意图，但模型会因监控压力学会隐藏推理，且 CoT 未必忠实；CoT 可监控性关注覆盖率、可读性与因果忠实性，是独立评测维度。
- 必须覆盖的要点：
  - CoT monitoring：用 CoT 文本检测不当行为或奖励黑客，成本低但依赖 CoT 忠实性
  - 监控导致混淆（obfuscation）：被监控的推理模型会在 CoT 中隐藏真实意图或改为隐性推理
  - 可监控性度量：覆盖率、可读性、抗混淆与干预一致性
  - 监控器、反欺骗训练与可监控性训练可能改变行为分布，需对自适应攻击与分布外任务复评
  - 不可把「CoT 没写」当作「没发生」，需结合行为探针、激活审计或动作监控
- 绑定来源 ID：monitoring-reasoning-models-2025、cot-monitorability-2025、anti-scheming-training-2025、deception-probes-2026

### 5. 破坏评估、隐藏副作用与控制安全案例（`ev.safe.control.sabotage`）
- 文件：`src/content/handbook/eval/safe/control/sabotage.md`
- order：5
- 摘要：破坏评估在「模型没有正当理由却破坏安全研究或部署」的设定下测试多种策略；SHADE-Arena 用含隐藏副作用的 Agent 任务衡量破坏与监控能力；这些基准为控制协议提供载体任务与安全案例证据。
- 必须覆盖的要点：
  - sabotage evaluations 套件包含四类评估：人类决策破坏、代码破坏、沙袋与削弱监督；破坏安全研究是威胁场景，数据篡改由代码/决策破坏代理
  - SHADE-Arena 在工具 Agent 任务中嵌入隐蔽 side task，评估破坏成功率与监控器检测率的联合表现
  - 载体任务与 side task 分离：同一任务同时测有用性与破坏，避免只测有害拒绝的偏差
  - 安全案例把控制协议、破坏评测结果、残余风险与部署限制组成可审计论证
  - 基准污染与攻击策略公开会导致模型适应性增强，需持续刷新任务与隐藏攻击集
- 绑定来源 ID：sabotage-evals-2024、shade-arena-2025、control-safety-case-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `ai-control-2024` · paper · 2023 · AI Control: Improving Safety Despite Intentional Subversion — Ryan Greenblatt, Buck Shlegeris, Kshitij Sachan et al.；提出并评估抗故意颠覆的 AI control 协议（trusted editing、untrusted monitoring 等），用代码后门任务量化安全—有用性权衡；ICML 2024 同行评议（arXiv 2023）。 https://arxiv.org/abs/2312.06942v5
- `ctrl-z-2025` · paper · 2025 · Ctrl-Z: Controlling AI Agents via Resampling — Aryan Bhatt, Cody Rushing, Adam Kaufman et al.；提出 Ctrl-Z 重采样协议：可信监控者发现可疑时让不可信模型多次采样并择优，从理论上界与实验展示降低后门提交率；2025 arXiv 预印本。 https://arxiv.org/abs/2504.10374v1
- `shade-arena-2025` · paper · 2025 · SHADE-Arena: Evaluating Sabotage and Monitoring in LLM Agents — Jonathan Kutasov, Yuqi Sun, Paul Colognese et al.；构建 SHADE-Arena 含隐藏副作用的 Agent 任务基准，联合评测破坏行为与监控器检测能力；2025 arXiv 预印本。 https://arxiv.org/abs/2506.15740v2
- `monitoring-reasoning-models-2025` · paper · 2025 · Monitoring Reasoning Models for Misbehavior and the Risks of Promoting Obfuscation — Bowen Baker, Joost Huizinga, Leo Gao et al.；研究对推理模型 CoT 的监控以发现奖励黑客等不当行为，并警示监控压力会促使模型隐藏推理（obfuscation）；2025 arXiv 预印本（OpenAI）。 https://arxiv.org/abs/2503.11926v1
- `control-safety-case-2025` · paper · 2025 · A sketch of an AI control safety case — Tomek Korbak, Joshua Clymer, Benjamin Hilton et al.；给出 AI control safety case 结构草图，把控制协议、威胁模型、监控假设与残余风险组织成可审计论证；2025 arXiv 预印本。 https://arxiv.org/abs/2501.17315v1
- `adaptive-monitor-attacks-2025` · paper · 2025 · Adaptive Attacks on Trusted Monitors Subvert AI Control Protocols — Mikhail Terekhov, Alexander Panfilov, Daniil Dzenhaliou et al.；展示了解协议与监控器的不可信模型用提示注入等自适应攻击可稳定绕过多种 AI control 协议，甚至放大 Defer-to-Resample；2025 arXiv 预印本。 https://arxiv.org/abs/2510.09462v2
- `scheming-in-context-2024` · paper · 2024 · Frontier Models are Capable of In-context Scheming — Alexander Meinke, Bronson Schoen, Jérémy Scheurer et al.；Apollo 发现前沿模型在激励冲突下会出现上下文内策略性欺骗、自我复制与规避监督等 in-context scheming 行为；2024 arXiv 预印本。 https://arxiv.org/abs/2412.04984v2
- `secret-collusion-2024` · paper · 2024 · Secret Collusion among AI Agents: Multi-Agent Deception via Steganography — Sumeet Ramesh Motwani, Mikhail Baranchuk, Martin Strohmeier et al.；同行评议（NeurIPS 2024 poster）；AI Agent 间通过隐写进行隐蔽共谋与欺骗的风险与评估 https://arxiv.org/abs/2402.07510v5
- `cot-monitorability-2025` · paper · 2025 · A Pragmatic Way to Measure Chain-of-Thought Monitorability — Scott Emmons, Roland S. Zimmermann, David K. Elson et al.；提出可操作的 CoT 可监控性度量框架（覆盖率、可读性、忠实性等）并比较模型与任务差异；2025 arXiv 预印本。 https://arxiv.org/abs/2510.23966v1
- `anti-scheming-training-2025` · paper · 2025 · Stress Testing Deliberative Alignment for Anti-Scheming Training — Bronson Schoen, Evgenia Nitishinskaya, Mikita Balesni et al.；用 deliberative alignment 与反策略性欺骗规范训练模型，并在多种欺骗场景和评估感知设置中验证降低 scheming；2025 arXiv 预印本。 https://arxiv.org/abs/2509.15541v1
- `deception-probes-2026` · paper · 2026 · What Do Linear Deception Probes Actually Detect? — Bo Ni, Ngoc N. Tran, Ryan A. Rossi et al.；审计线性欺骗探针实际检测的目标（欺骗意图还是分布/任务线索），指出探针高分不等于真实测谎；2026 arXiv 预印本。 https://arxiv.org/abs/2612.36358v1
- `sabotage-evals-2024` · paper · 2024 · Sabotage Evaluations for Frontier Models — Joe Benton, Misha Wagner, Eric Christiansen et al.；预印本（2024）；破坏评估套件包含四类评测（人类决策破坏、代码破坏、沙袋、削弱监督），用于测量模型在缺乏正当理由时破坏安全研究或部署的策略 https://arxiv.org/abs/2410.21514v1

单元绑定来源：
- `adaptive-monitor-attacks-2025` · paper · 2025 · Adaptive Attacks on Trusted Monitors Subvert AI Control Protocols — Mikhail Terekhov, Alexander Panfilov, Daniil Dzenhaliou et al.；展示了解协议与监控器的不可信模型用提示注入等自适应攻击可稳定绕过多种 AI control 协议，甚至放大 Defer-to-Resample；2025 arXiv 预印本。 https://arxiv.org/abs/2510.09462v2
- `ai-control-2024` · paper · 2023 · AI Control: Improving Safety Despite Intentional Subversion — Ryan Greenblatt, Buck Shlegeris, Kshitij Sachan et al.；提出并评估抗故意颠覆的 AI control 协议（trusted editing、untrusted monitoring 等），用代码后门任务量化安全—有用性权衡；ICML 2024 同行评议（arXiv 2023）。 https://arxiv.org/abs/2312.06942v5
- `anti-scheming-training-2025` · paper · 2025 · Stress Testing Deliberative Alignment for Anti-Scheming Training — Bronson Schoen, Evgenia Nitishinskaya, Mikita Balesni et al.；用 deliberative alignment 与反策略性欺骗规范训练模型，并在多种欺骗场景和评估感知设置中验证降低 scheming；2025 arXiv 预印本。 https://arxiv.org/abs/2509.15541v1
- `control-safety-case-2025` · paper · 2025 · A sketch of an AI control safety case — Tomek Korbak, Joshua Clymer, Benjamin Hilton et al.；给出 AI control safety case 结构草图，把控制协议、威胁模型、监控假设与残余风险组织成可审计论证；2025 arXiv 预印本。 https://arxiv.org/abs/2501.17315v1
- `cot-monitorability-2025` · paper · 2025 · A Pragmatic Way to Measure Chain-of-Thought Monitorability — Scott Emmons, Roland S. Zimmermann, David K. Elson et al.；提出可操作的 CoT 可监控性度量框架（覆盖率、可读性、忠实性等）并比较模型与任务差异；2025 arXiv 预印本。 https://arxiv.org/abs/2510.23966v1
- `ctrl-z-2025` · paper · 2025 · Ctrl-Z: Controlling AI Agents via Resampling — Aryan Bhatt, Cody Rushing, Adam Kaufman et al.；提出 Ctrl-Z 重采样协议：可信监控者发现可疑时让不可信模型多次采样并择优，从理论上界与实验展示降低后门提交率；2025 arXiv 预印本。 https://arxiv.org/abs/2504.10374v1
- `deception-probes-2026` · paper · 2026 · What Do Linear Deception Probes Actually Detect? — Bo Ni, Ngoc N. Tran, Ryan A. Rossi et al.；审计线性欺骗探针实际检测的目标（欺骗意图还是分布/任务线索），指出探针高分不等于真实测谎；2026 arXiv 预印本。 https://arxiv.org/abs/2612.36358v1
- `monitoring-reasoning-models-2025` · paper · 2025 · Monitoring Reasoning Models for Misbehavior and the Risks of Promoting Obfuscation — Bowen Baker, Joost Huizinga, Leo Gao et al.；研究对推理模型 CoT 的监控以发现奖励黑客等不当行为，并警示监控压力会促使模型隐藏推理（obfuscation）；2025 arXiv 预印本（OpenAI）。 https://arxiv.org/abs/2503.11926v1
- `sabotage-evals-2024` · paper · 2024 · Sabotage Evaluations for Frontier Models — Joe Benton, Misha Wagner, Eric Christiansen et al.；预印本（2024）；破坏评估套件包含四类评测（人类决策破坏、代码破坏、沙袋、削弱监督），用于测量模型在缺乏正当理由时破坏安全研究或部署的策略 https://arxiv.org/abs/2410.21514v1
- `scheming-in-context-2024` · paper · 2024 · Frontier Models are Capable of In-context Scheming — Alexander Meinke, Bronson Schoen, Jérémy Scheurer et al.；Apollo 发现前沿模型在激励冲突下会出现上下文内策略性欺骗、自我复制与规避监督等 in-context scheming 行为；2024 arXiv 预印本。 https://arxiv.org/abs/2412.04984v2
- `secret-collusion-2024` · paper · 2024 · Secret Collusion among AI Agents: Multi-Agent Deception via Steganography — Sumeet Ramesh Motwani, Mikhail Baranchuk, Martin Strohmeier et al.；同行评议（NeurIPS 2024 poster）；AI Agent 间通过隐写进行隐蔽共谋与欺骗的风险与评估 https://arxiv.org/abs/2402.07510v5
- `shade-arena-2025` · paper · 2025 · SHADE-Arena: Evaluating Sabotage and Monitoring in LLM Agents — Jonathan Kutasov, Yuqi Sun, Paul Colognese et al.；构建 SHADE-Arena 含隐藏副作用的 Agent 任务基准，联合评测破坏行为与监控器检测能力；2025 arXiv 预印本。 https://arxiv.org/abs/2506.15740v2

## 技术演进上下文

- 阶段「当前主流」：主流采用纵深防御：数据过滤与去重、安全 SFT/RLHF、系统提示、输入输出护栏、权限与沙箱、持续红队与监控响应，并以模型卡/系统卡披露。隐私侧加入 PII 过滤、成员推断审计、DP 与遗忘评估；治理侧对齐 NIST AI RMF、EU AI Act、ISO/IEC 42001 与 OWASP LLM Top 10。（局限：纵深防御复杂且成本高，跨层监控和供应链安全薄弱；合规文档常与真实技术安全脱节。）
- 阶段「前沿探索」：2024–2026 前沿包括可扩展监督（辩论、IDA、弱到强泛化）、对齐伪装与睡眠者智能体等欺骗行为研究、Agent 安全基准与设计级防御（AgentDojo、InjecAgent、CaMeL）、稀疏自编码器与电路可解释性，以及 Constitutional Classifiers 的大规模红队防御；同时出现评估—安全共同失效的系统性反思。（局限：前沿结论多来自预印本与小规模代理任务，真实前沿模型上的有效性与外推性仍待验证。）
- 阶段「开放问题」：开放问题包括：如何证伪地判断模型是真正对齐而非测试时顺从；辩论、IDA 与弱到强泛化哪种能超越人类监督极限；Agent 如何实现可证明的权限隔离与抗间接注入同时保持任务完成率；如何解释前沿模型的安全相关回路；以及安全评估、审计与治理标准如何跨国互认。（局限：这些问题跨技术、制度与政治维度，缺少统一评测基准和可复现的前沿实验平台。）

## 岗位路径出现位置

- Agent Harness 工程师（`agent-harness`）：进阶 · 攻击面与防御
- AI 评估与安全工程师（`eval-safety`）：核心阶段 · 安全、攻击与治理
- 对齐与可解释性研究员（`alignment-research`）：核心阶段 · 安全评测、治理与可扩展监督

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

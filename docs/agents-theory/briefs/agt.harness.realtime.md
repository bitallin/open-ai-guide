# 写作简报 · 实时语音与全双工 Agent

- 主题 ID：`agt.harness.realtime`
- 所属方向：`agt.harness` · Agent Harness
- 主题页文件：`src/content/handbook/agents/harness/realtime.md`
- 单元目录：`src/content/handbook/agents/harness/realtime/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.harness.loop, agt.harness.tools, agt.harness.context
- 相关主题：core.mm.audio, agt.harness.eval, app.prompt.context, sys.inf.serving
- 方向调研笔记：`docs/agents-theory/research/agt.harness.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

实时语音 Agent 把音频采集、语音识别或端到端语音模型、对话决策、工具调用与流式合成组成低延迟闭环，并需处理轮次检测、用户打断、重叠语音与说话中的状态同步；本主题关注 harness 的实时控制与评测，不涉及声学模型训练。

## 本模块知识单元（按顺序写独立文件）

### 1. 流式语音循环与延迟预算（`agt.harness.realtime.arch`）
- 文件：`src/content/handbook/agents/harness/realtime/arch.md`
- order：1
- 摘要：实时语音 harness 把麦克风音频流、VAD/ASR（或端到端语音模型）、对话与工具决策、TTS 播放串成闭环；端到端延迟、并发与打断响应是核心设计约束。
- 必须覆盖的要点：
  - 两条路线：级联 VAD/ASR→LLM→TTS 与端到端 speech-to-speech（Moshi 等）
  - 延迟预算分解：VAD 判定、ASR 稳定、首 token、TTS 首包与网络
  - 流式部分结果、预生成与播放缓冲；用 filler/思考声覆盖等待
  - 音频 token、采样率与编解码；会话状态、断线重连与恢复
  - 全双工模式下模型可同时听与说，不能假设请求-响应轮次
- 绑定来源 ID：moshi-2024、full-duplex-bench-2025、slp3

### 2. 全双工、轮次与打断（`agt.harness.realtime.duplex`）
- 文件：`src/content/handbook/agents/harness/realtime/duplex.md`
- order：2
- 摘要：全双工语音允许用户与 Agent 同时说话、随时插话并即时响应；harness 需处理轮次检测、barge-in、重叠语音与打断后的状态恢复。
- 必须覆盖的要点：
  - 轮次检测结合 VAD、声学与语义信号；阈值权衡误切与响应延迟
  - Barge-in：检测打断→停止 TTS/取消生成→回听→决定丢弃或续接
  - 重叠语音、背景噪声、回声与双讲；未说完话语的恢复
  - 取消语义：工具调用是否继续、已发出动作是否补偿或回滚
  - 评测维度：turn-taking、barge-in、backchannel 等（Full-Duplex-Bench）
- 绑定来源 ID：full-duplex-bench-2025、moshi-2024、slp3

### 3. 语音场景的工具调用与状态同步（`agt.harness.realtime.tools`）
- 文件：`src/content/handbook/agents/harness/realtime/tools.md`
- order：3
- 摘要：语音交互中工具调用必须适配说话节奏与延迟：可在间隙异步执行、播报进度、被打断时取消或补偿，并维持对话状态与外部结果一致。
- 必须覆盖的要点：
  - 调用时机：先口头确认后执行、后台执行并播报完成、或并行执行
  - 打断下的取消/补偿与幂等；语音确认的歧义与二次确认
  - 长任务进度查询与主动播报；超时、失败与降级话术
  - 对话状态、用户身份与权限在语音通道中的绑定与确认
  - 端到端语音模型的工具调用协议尚未标准化，需 harness 适配
- 绑定来源 ID：full-duplex-bench-2025、moshi-2024、slp3

### 4. 实时语音评测、体验与安全（`agt.harness.realtime.eval`）
- 文件：`src/content/handbook/agents/harness/realtime/eval.md`
- order：4
- 摘要：实时语音 Agent 的评估不止文本正确率：还包括轮次自然度、打断响应、延迟分布、语音质量、噪声鲁棒性与语音通道特有安全风险。
- 必须覆盖的要点：
  - 指标：turn-taking 准确率、barge-in 响应延迟、打断后恢复、首音延迟 P50/P95
  - ASR 错词、口音/噪声/网络抖动下的鲁棒性与任务完成率
  - 脚本化或模拟用户对话与可回放音频，保证可复现
  - 语音注入、深度伪造与身份冒充；敏感动作确认与权限
  - 成本与容量：音频 token、并发连接与端到端延迟预算
- 绑定来源 ID：full-duplex-bench-2025、moshi-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `full-duplex-bench-2025` · paper · 2025 · Full-Duplex-Bench: A Benchmark to Evaluate Full-duplex Spoken Dialogue Models on Turn-taking Capabilities — Guan-Ting Lin, Jiachen Lian, Tingle Li et al.；同行评议（ASRU 2025）；全双工语音对话轮次转换能力评测 https://arxiv.org/abs/2503.04721v3
- `moshi-2024` · paper · 2024 · Moshi: a speech-text foundation model for real-time dialogue — Défossez et al.；技术报告/预印本；全双工语音对话、语义-声学双流与流式合成 https://arxiv.org/abs/2410.00037
- `slp3` · book · 2026 · Speech and Language Processing (3rd ed. draft) — Daniel Jurafsky, James H. Martin；教材草案（2026-08 更新）；NLP 经典方法、概率模型、文本分类、IR/RAG 与神经网络 https://web.stanford.edu/~jurafsky/slp3/

单元绑定来源：
- `full-duplex-bench-2025` · paper · 2025 · Full-Duplex-Bench: A Benchmark to Evaluate Full-duplex Spoken Dialogue Models on Turn-taking Capabilities — Guan-Ting Lin, Jiachen Lian, Tingle Li et al.；同行评议（ASRU 2025）；全双工语音对话轮次转换能力评测 https://arxiv.org/abs/2503.04721v3
- `moshi-2024` · paper · 2024 · Moshi: a speech-text foundation model for real-time dialogue — Défossez et al.；技术报告/预印本；全双工语音对话、语义-声学双流与流式合成 https://arxiv.org/abs/2410.00037
- `slp3` · book · 2026 · Speech and Language Processing (3rd ed. draft) — Daniel Jurafsky, James H. Martin；教材草案（2026-08 更新）；NLP 经典方法、概率模型、文本分类、IR/RAG 与神经网络 https://web.stanford.edu/~jurafsky/slp3/

## 技术演进上下文

- 阶段「前沿探索」：前沿包括代码模式工具调用与 MCP 网关、自动合成与演化 harness、协议化互操作（MCP、A2A、Skills）、轨迹级评估与错误定位（TRAIL），以及带故障注入的恢复测试。（局限：新协议与自动 harness 带来新的供应链、权限与可观测性挑战。）

## 岗位路径出现位置

- LLM 应用工程师（`llm-app`）：进阶 · Agent 化改造
- Agent 应用工程师（`agent-app`）：进阶 · 深度研究与实时交互 Agent
- Agent Harness 工程师（`agent-harness`）：核心阶段 · 领域 Harness 与委派

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

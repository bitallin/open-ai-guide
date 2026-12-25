# 写作简报 · Computer-Use 与浏览器 Agent

- 主题 ID：`agt.harness.computer`
- 所属方向：`agt.harness` · Agent Harness
- 主题页文件：`src/content/handbook/agents/harness/computer.md`
- 单元目录：`src/content/handbook/agents/harness/computer/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：agt.harness.tools, agt.harness.verification, core.mm.vlm
- 相关主题：ev.eval.agent, agt.harness.coding
- 方向调研笔记：`docs/agents-theory/research/agt.harness.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

Computer-Use Agent 通过截图、DOM 或无障碍树感知界面，以点击、输入、滚动等动作操作浏览器或桌面；本主题覆盖环境基准、视觉定位、动作空间与长程任务错误。

## 本模块知识单元（按顺序写独立文件）

### 1. WebArena 与浏览器环境（`agt.harness.computer.webarena`）
- 文件：`src/content/handbook/agents/harness/computer/webarena.md`
- order：1
- 摘要：WebArena 提供自托管的真实网站副本，用功能正确性而非字符串匹配评测网页任务，推动可执行、可复现的 Web Agent 研究。
- 必须覆盖的要点：
  - 可重置的自托管网站与真实工具，如地图与搜索
  - 基于程序化状态或功能断言的评测，而非参照答案匹配
  - 任务覆盖多站跳转、表单填写、信息检索与内容操作
  - Mind2Web 与 WebShop 补充真实网页与购物任务
  - 环境扩展到 Android（AndroidWorld）、Windows（Windows Agent Arena）与原生 GUI 模型（UI-TARS）
- 绑定来源 ID：webarena-2023、mind2web-2023、androidworld-2024、windowsagentarena-2024、ui-tars-2025

### 2. OSWorld 与桌面操作（`agt.harness.computer.osworld`）
- 文件：`src/content/handbook/agents/harness/computer/osworld.md`
- order：2
- 摘要：OSWorld 在真实操作系统中评测开放式计算机任务，Agent 通过截图观察并用鼠标键盘执行，覆盖文件、办公软件与开发工具。
- 必须覆盖的要点：
  - 真实 OS 环境与可执行评测脚本，支持多应用协作
  - 观测主要是截图，动作是坐标点击、键盘、滚动与拖拽
  - 任务包括跨应用信息搬运、格式转换与系统设置
  - 屏幕分辨率、等待时机与弹窗增加感知与执行难度
  - 移动/Windows 对照与长程 GUI 任务的状态检查；OSWorld-Verified 以官方发布为准
- 绑定来源 ID：osworld-2024、androidworld-2024、windowsagentarena-2024、ui-tars-2025

### 3. 视觉定位与动作空间（`agt.harness.computer.visual-grounding`）
- 文件：`src/content/handbook/agents/harness/computer/visual-grounding.md`
- order：3
- 摘要：把自然语言意图落到界面元素是核心难点；方法从 DOM 与无障碍树、Set-of-Mark 标记到视觉模型直接预测坐标，动作空间也从元素 ID 转向像素坐标。
- 必须覆盖的要点：
  - Set-of-Mark 在截图叠加编号掩码，让 VLM 选择元素
  - SeeAct 结合截图与 HTML，先定位元素再决定动作
  - 纯视觉模型可直接输出归一化坐标与动作类型
  - HTML 或 DOM 稀疏、动态渲染时，纯视觉定位是必要补充
  - 端到端 GUI 模型直接截图→坐标/动作（UI-TARS），减少对 DOM 与无障碍树依赖
- 绑定来源 ID：seeact-2024、set-of-mark-2023、ui-tars-2025

### 4. 多模态 Web 基准与长程可靠性（`agt.harness.computer.benchmarks`）
- 文件：`src/content/handbook/agents/harness/computer/benchmarks.md`
- order：4
- 摘要：VisualWebArena、WebVoyager、BrowserGym 等扩展了视觉网页与交互研究，发现细粒度视觉理解、长任务规划与错误恢复是主要短板。
- 必须覆盖的要点：
  - VisualWebArena 加入视觉依赖任务，如看图选品与视觉匹配
  - WebVoyager 用多模态模型驱动真实网站端到端任务
  - BrowserGym 统一多个浏览器环境与动作接口，便于对比
  - 长程 GUI 任务成功率低，需重试、状态检查与人类接管
  - AndroidWorld/Windows Agent Arena 与 OSWorld 系列统一对比；长程可靠性仍是短板
- 绑定来源 ID：visualwebarena-2024、browsergym-2024、androidworld-2024、windowsagentarena-2024

### 5. 商业 Computer-Use Agent 与安全（`agt.harness.computer.cua`）
- 文件：`src/content/handbook/agents/harness/computer/cua.md`
- order：5
- 摘要：OpenAI CUA、Anthropic Computer Use 等把视觉 GUI 操作做成通用工具；高风险在于点击外部内容可被提示注入利用，需要确认、沙箱与范围限制。
- 必须覆盖的要点：
  - 截屏-推理-点击循环，支持浏览器与桌面应用
  - OpenAI CUA 以强化学习训练，强调可中断与人类接管
  - Anthropic computer use 提供虚拟显示与受控工具接口
  - 屏幕内容是不可信输入，需防注入与敏感操作确认
  - 原生 GUI Agent（UI-TARS）与商业 CUA 并行；屏幕内容不可信→确认与沙箱
- 绑定来源 ID：openai-cua、claude-computer-use-docs、ui-tars-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `webarena-2023` · paper · 2023 · WebArena: A Realistic Web Environment for Building Autonomous Agents — Shuyan Zhou et al.；同行评议（ICLR 2024）；自托管真实网页环境 https://arxiv.org/abs/2307.13854
- `osworld-2024` · paper · 2024 · OSWorld: Benchmarking Multimodal Agents for Open-Ended Tasks in Real Computer Environments — Tianbao Xie et al.；同行评议（NeurIPS 2024）；真实操作系统任务基准 https://arxiv.org/abs/2404.07972
- `seeact-2024` · paper · 2024 · GPT-4V(ision) is a Generalist Web Agent, if Grounded — Boyuan Zheng et al.；同行评议（ICML 2024）；SeeAct 视觉定位网页 Agent https://arxiv.org/abs/2401.01614
- `androidworld-2024` · paper · 2024 · AndroidWorld: A Dynamic Benchmarking Environment for Autonomous Agents — Christopher Rawles, Sarah Clinckemaillie, Yifan Chang et al.；预印本/基准；Android 动态环境与任务基准 https://arxiv.org/abs/2405.14573v5
- `windowsagentarena-2024` · paper · 2024 · Windows Agent Arena: Evaluating Multi-Modal OS Agents at Scale — Rogerio Bonatti, Dan Zhao, Francesco Bonacci et al.；预印本/基准；Windows 多模态 OS Agent 大规模评测 https://arxiv.org/abs/2409.08264v2
- `ui-tars-2025` · paper · 2025 · UI-TARS: Pioneering Automated GUI Interaction with Native Agents — Yujia Qin, Yining Ye, Junjie Fang et al.；预印本/技术报告；端到端原生 GUI Agent 模型 https://arxiv.org/abs/2501.12326v1

单元绑定来源：
- `androidworld-2024` · paper · 2024 · AndroidWorld: A Dynamic Benchmarking Environment for Autonomous Agents — Christopher Rawles, Sarah Clinckemaillie, Yifan Chang et al.；预印本/基准；Android 动态环境与任务基准 https://arxiv.org/abs/2405.14573v5
- `browsergym-2024` · paper · 2024 · The BrowserGym Ecosystem for Web Agent Research — Alexandre Drouin et al.；预印本；统一浏览器环境与动作接口 https://arxiv.org/abs/2412.05467
- `claude-computer-use-docs` · docs · 2024 · Computer use — Anthropic；官方文档；截图-动作循环与虚拟显示接口 https://docs.claude.com/en/docs/agents-and-tools/computer-use
- `mind2web-2023` · paper · 2023 · Mind2Web: Towards a Generalist Agent for the Web — Xiang Deng et al.；同行评议（NeurIPS 2023）；真实网页通用 Agent 数据集 https://arxiv.org/abs/2306.06070
- `openai-cua` · blog · 2025 · Computer-Using Agent — OpenAI；官方博客；视觉 GUI 操作 CUA 与安全控制 https://openai.com/index/computer-using-agent/
- `osworld-2024` · paper · 2024 · OSWorld: Benchmarking Multimodal Agents for Open-Ended Tasks in Real Computer Environments — Tianbao Xie et al.；同行评议（NeurIPS 2024）；真实操作系统任务基准 https://arxiv.org/abs/2404.07972
- `seeact-2024` · paper · 2024 · GPT-4V(ision) is a Generalist Web Agent, if Grounded — Boyuan Zheng et al.；同行评议（ICML 2024）；SeeAct 视觉定位网页 Agent https://arxiv.org/abs/2401.01614
- `set-of-mark-2023` · paper · 2023 · Set-of-Mark Prompting Unleashes Extraordinary Visual Grounding in GPT-4V — Jianwei Yang et al.；预印本；截图上叠加编号标记辅助定位 https://arxiv.org/abs/2310.11441
- `ui-tars-2025` · paper · 2025 · UI-TARS: Pioneering Automated GUI Interaction with Native Agents — Yujia Qin, Yining Ye, Junjie Fang et al.；预印本/技术报告；端到端原生 GUI Agent 模型 https://arxiv.org/abs/2501.12326v1
- `visualwebarena-2024` · paper · 2024 · VisualWebArena: Evaluating Multimodal Agents on Realistic Visual Web Tasks — Jing Yu Koh et al.；同行评议（ACL 2024）；视觉依赖网页任务基准 https://arxiv.org/abs/2401.13649
- `webarena-2023` · paper · 2023 · WebArena: A Realistic Web Environment for Building Autonomous Agents — Shuyan Zhou et al.；同行评议（ICLR 2024）；自托管真实网页环境 https://arxiv.org/abs/2307.13854
- `windowsagentarena-2024` · paper · 2024 · Windows Agent Arena: Evaluating Multi-Modal OS Agents at Scale — Rogerio Bonatti, Dan Zhao, Francesco Bonacci et al.；预印本/基准；Windows 多模态 OS Agent 大规模评测 https://arxiv.org/abs/2409.08264v2

## 技术演进上下文

- 阶段「方法分化」：路线分化：一是持久化执行路线（Temporal、检查点、事件日志、幂等与对账）；二是安全边界路线（CaMeL、审批、沙箱与注入防御）；三是专用 Agent 路线（Coding Agent 与 Computer-Use Agent）；四是子代理隔离路线。（局限：不同路线的延迟、成本与实现复杂度不同，缺少统一评估口径。）

## 岗位路径出现位置

- Agent 应用工程师（`agent-app`）：进阶 · Coding 与 Computer Use 应用
- Agent Harness 工程师（`agent-harness`）：核心阶段 · 领域 Harness 与委派

## 写作要求

严格遵循 `docs/agents-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain agents` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

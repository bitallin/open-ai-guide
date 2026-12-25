# 写作简报 · 提示设计基础

- 主题 ID：`app.prompt.basics`
- 所属方向：`app.prompt` · Prompt Engineering 与 Context Engineering
- 主题页文件：`src/content/handbook/apps/prompt/basics.md`
- 单元目录：`src/content/handbook/apps/prompt/basics/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.arch.block, core.posttrain.sft
- 相关主题：app.prompt.context, app.prompt.structured, core.mm.vlm
- 方向调研笔记：`docs/apps-theory/research/app.prompt.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

提示设计是把任务目标、约束与示例转写为模型可执行输入的基础工程；涵盖指令分层、角色设定、few-shot 示例、多模态输入与失效模式，决定后续推理、工具与检索的输入端质量。

## 本模块知识单元（按顺序写独立文件）

### 1. 指令结构与验收标准（`app.prompt.basics.instruction`）
- 文件：`src/content/handbook/apps/prompt/basics/instruction.md`
- order：1
- 摘要：把模糊意图拆为目标、输入、约束与验收标准四部分写入系统或用户指令，使输出可被人工与程序检查。
- 必须覆盖的要点：
  - 指令应显式给出目标、可用输入、禁止行为与验收标准，避免“尽量准确”式空泛要求
  - 正向指令优先于连续否定约束，减少注意力分散与规则冲突
  - 系统消息、用户消息与上下文字段分区承载稳定规则、临时任务与证据材料
  - 多条指令冲突时声明优先级，并要求模型说明无法同时满足的部分
  - 指令中显式引用证据块、定义不确定或信息不足时的处理，并给出可检查的验收标准
- 绑定来源 ID：instructgpt-2022、anthropic-prompt-engineering、prompt-report-2024

### 2. 角色设定与系统提示（`app.prompt.basics.roles`）
- 文件：`src/content/handbook/apps/prompt/basics/roles.md`
- order：2
- 摘要：角色提示通过身份、受众与领域假设改变模型先验和输出风格；系统提示承担稳定边界与安全规则，需与用户指令分层。
- 必须覆盖的要点：
  - 角色设定改变词汇、语气与默认假设，但不自动赋予模型新的专业知识
  - 系统提示固化身份、禁区与输出规范，用户轮次中的覆盖指令应降权
  - 角色描述过载会挤占上下文并引入刻板回答，需以消融实验验证增益
  - 多轮对话中保持角色一致性，需与工具说明和政策约束统一编排
  - 系统提示应把角色设定、工具规则与安全边界分开，避免角色扮演覆盖权限与政策
- 绑定来源 ID：gpt3-2020、anthropic-prompt-engineering、prompt-report-2024

### 3. 少样本示例与示例选择（`app.prompt.basics.fewshot`）
- 文件：`src/content/handbook/apps/prompt/basics/fewshot.md`
- order：3
- 摘要：few-shot 用输入-输出示例把任务格式与隐含决策规则注入上下文，是无需微调实现格式对齐与任务定义的主要手段。
- 必须覆盖的要点：
  - 示例展示标签空间、输出格式和边界情况，格式一致性通常比数量更关键
  - 示例顺序、标签分布与多样性会改变性能，需防止多数标签偏置
  - 按语义相似度动态检索示例优于固定示例集，但检索噪声会误导模型
  - 示例不能替代检索与显式推理，新知识和高精度计算仍需外部信息
- 绑定来源 ID：gpt3-2020、prompt-report-2024

### 4. 提示失效模式与调试（`app.prompt.basics.failures`）
- 文件：`src/content/handbook/apps/prompt/basics/failures.md`
- order：4
- 摘要：提示失效常源于任务歧义、指令冲突、格式漂移与过度约束；系统化调试要把失败案例转成可回归的评测集，而非逐条打补丁。
- 必须覆盖的要点：
  - 区分任务理解错误、格式违规、知识缺失与随机波动，对应不同修复手段
  - 把失败样本、期望输出与评分规则沉淀为可重放用例，避免凭单次体感调提示
  - 提示过长会稀释关键约束，压缩时优先保留验收标准与安全边界
  - 提示层无法解决的知识时效问题应交给检索或工具，而非继续堆叠说明
- 绑定来源 ID：prompt-report-2024、anthropic-prompt-engineering、anthropic-develop-tests

### 5. 多模态输入的提示与约束（`app.prompt.basics.multimodal`）
- 文件：`src/content/handbook/apps/prompt/basics/multimodal.md`
- order：5
- 摘要：图像、文档页面、音频与视频以视觉/音频 token 进入上下文；分辨率与分块、指代顺序、结构化定位输出与隐式 OCR 局限共同决定模型能否可靠读取证据。
- 必须覆盖的要点：
  - 图像经缩放/分块转为视觉 token，分辨率档位同时改变成本、延迟与小字识别上限
  - 用明确的图号、区域与任务顺序组织多图比较或文档问答，避免模糊指代与无关画面干扰
  - 定位与计数任务应要求结构化坐标并尽量用工具校验，模型复述图像文字可能出现 OCR 错字与视觉幻觉
  - 视频与音频提示需时间戳、采样帧与转写对齐，长媒体先检索/切片再进入上下文
- 绑定来源 ID：anthropic-vision-docs、openai-vision-docs、gemini15-2024、qwen2vl-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `instructgpt-2022` · paper · 2022 · Training language models to follow instructions with human feedback — Ouyang et al.；同行评议；InstructGPT 论文，指令微调与 RLHF 奠定指令跟随行为 https://arxiv.org/abs/2203.02155
- `gpt3-2020` · paper · 2020 · Language Models are Few-Shot Learners — Brown et al.；同行评议（NeurIPS 2020）；175B 自回归预训练与上下文学习 https://arxiv.org/abs/2005.14165
- `prompt-report-2024` · survey · 2024 · The Prompt Report: A Systematic Survey of Prompt Engineering Techniques — Schulhoff et al.；综述；提示技术系统分类 https://arxiv.org/abs/2406.06608
- `anthropic-vision-docs` · docs · 2025 · Vision: Image and PDF Inputs with Claude — Anthropic；官方文档；多模态输入、分辨率与限制 https://platform.claude.com/docs/en/build-with-claude/vision
- `openai-vision-docs` · docs · 2025 · Images and Vision Guide — OpenAI；官方文档；图像输入、细节档位与计费 https://developers.openai.com/api/docs/guides/images-vision

单元绑定来源：
- `anthropic-develop-tests` · docs · 2025 · Create strong empirical evaluations — Anthropic；官方文档；评测设计与 LLM 裁判 https://docs.anthropic.com/en/docs/test-and-evaluate/develop-tests
- `anthropic-prompt-engineering` · docs · 2025 · Prompt engineering overview — Anthropic；官方文档；提示设计原则与技巧 https://docs.anthropic.com/en/docs/build-with-claude/prompt-engineering/overview
- `anthropic-vision-docs` · docs · 2025 · Vision: Image and PDF Inputs with Claude — Anthropic；官方文档；多模态输入、分辨率与限制 https://platform.claude.com/docs/en/build-with-claude/vision
- `gemini15-2024` · paper · 2024 · Gemini 1.5: Unlocking multimodal understanding across millions of tokens of context — Gemini Team；技术报告/预印本；百万级 token 上下文与长视频理解 https://arxiv.org/abs/2403.05530
- `gpt3-2020` · paper · 2020 · Language Models are Few-Shot Learners — Brown et al.；同行评议（NeurIPS 2020）；175B 自回归预训练与上下文学习 https://arxiv.org/abs/2005.14165
- `instructgpt-2022` · paper · 2022 · Training language models to follow instructions with human feedback — Ouyang et al.；同行评议；InstructGPT 论文，指令微调与 RLHF 奠定指令跟随行为 https://arxiv.org/abs/2203.02155
- `openai-vision-docs` · docs · 2025 · Images and Vision Guide — OpenAI；官方文档；图像输入、细节档位与计费 https://developers.openai.com/api/docs/guides/images-vision
- `prompt-report-2024` · survey · 2024 · The Prompt Report: A Systematic Survey of Prompt Engineering Techniques — Schulhoff et al.；综述；提示技术系统分类 https://arxiv.org/abs/2406.06608
- `qwen2vl-2024` · paper · 2024 · Qwen2-VL: Enhancing Vision-Language Model's Perception of the World at Any Resolution — Wang et al.；技术报告/预印本；原生动态分辨率与 M-RoPE https://arxiv.org/abs/2409.12191

## 技术演进上下文

- 阶段「问题背景」：通用预训练模型能写会答，却不天然知道应用要什么格式、遵循什么政策或何时不该回答；早期开发者只能用自然语言指令、示例与角色设定约束模型，提示由此成为连接用户意图与模型行为的第一层接口。（局限：手工提示依赖经验且难以复现，输出格式与事实正确性缺乏保证，模型版本变化即可让效果漂移。）
- 阶段「理论基础」：少样本 in-context learning 表明示例和指令可在不更新权重时指定任务与格式；指令微调与 RLHF 让模型学会遵循系统与用户消息结构，为提示分层、角色设定与示例选择提供行为基础。（局限：上下文学习对示例顺序、标签分布与长度敏感，其机制与鲁棒性仍未完全清楚，提示不是可证明的接口规范。）
- 阶段「早期方法」：少样本提示、角色设定与思维链成为主流：CoT 用推理示例激发多步推导，Self-Consistency 以多样本投票提升正确率，Self-Ask 与 Least-to-Most 把组合问题拆成子问题。（局限：人工模板覆盖不了长尾任务，推理链增加 token 与延迟，并可能为错误答案编造看似合理的步骤。）

## 岗位路径出现位置

- 推理优化工程师（`inference`）：先修知识
- RAG 与搜索算法工程师（`rag-search`）：先修知识
- LLM 应用工程师（`llm-app`）：核心阶段 · 提示、调用与结构化输出
- Agent 应用工程师（`agent-app`）：先修知识

## 写作要求

严格遵循 `docs/apps-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain apps` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

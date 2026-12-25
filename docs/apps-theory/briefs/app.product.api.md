# 写作简报 · 模型 API、流式与成本

- 主题 ID：`app.product.api`
- 所属方向：`app.product` · LLM 应用架构与产品工程
- 主题页文件：`src/content/handbook/apps/product/api.md`
- 单元目录：`src/content/handbook/apps/product/api/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：app.prompt.basics
- 相关主题：sys.inf.serving, app.product.architecture, app.product.safety
- 方向调研笔记：`docs/apps-theory/research/app.product.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

应用建立在模型 API 之上：需要理解消息协议、流式输出、重试与限流、批处理、缓存计费与 token 成本结构，才能设计稳定的调用层与容量计划。

## 本模块知识单元（按顺序写独立文件）

### 1. 消息、工具与多模态请求协议（`app.product.api.protocol`）
- 文件：`src/content/handbook/apps/product/api/protocol.md`
- order：1
- 摘要：模型 API 用消息角色、系统指令、工具定义与多模态内容组织请求，响应包含文本、工具调用与用量元数据。
- 必须覆盖的要点：
  - 系统、用户与助手消息构成对话历史，工具结果以特定角色或块回传
  - 温度、最大输出、停止序列与工具选择等参数直接改变模型行为
  - 不同供应商在字段、多模态块与工具格式上存在差异，需适配层
  - 记录请求 ID、模型版本与用量，便于复现与计费核对
  - 多模态内容块、工具定义与系统提示格式因供应商而异，网关需适配并记录模型版本与用量
- 绑定来源 ID：anthropic-tool-use、openai-function-calling、openai-vision-docs、anthropic-vision-docs

### 2. 流式输出与增量协议（`app.product.api.streaming`）
- 文件：`src/content/handbook/apps/product/api/streaming.md`
- order：2
- 摘要：流式 API 以 SSE 或事件流逐步返回 token 与工具参数增量，降低首字延迟并支持中断，但客户端需重组内容与处理错误。
- 必须覆盖的要点：
  - SSE 事件包含增量文本、工具参数片段、结束原因与用量统计
  - 客户端需按事件类型重组内容，并处理半截 JSON 与连接中断
  - 流式输出无法事后撤回，界面需提示生成中状态并支持停止
  - 缓存前缀、排队与首 token 延迟是体验指标，不只是总延迟
  - 取消、断线与幂等重试需配合服务端状态；半截 JSON 与工具参数需缓冲或增量解析
- 绑定来源 ID：anthropic-streaming-docs、openai-streaming-docs

### 3. 限流、重试与错误处理（`app.product.api.resilience`）
- 文件：`src/content/handbook/apps/product/api/resilience.md`
- order：3
- 摘要：模型调用受速率限制、容量波动与网络故障影响，需用退避、抖动、超时、幂等与熔断保证服务稳定。
- 必须覆盖的要点：
  - 区分 429/5xx 等可重试错误与 4xx 参数或权限错误，采用不同处理
  - 指数退避加抖动并尊重 Retry-After，避免惊群导致二次拥塞
  - 为请求设置超时、预算与幂等键，防止重复扣费或重复副作用
  - 降级到备用模型、缓存答案或排队队列，并监控错误预算
  - 超时、重试与幂等键需区分只读与有副作用调用；退避抖动与预算上限防止重试放大拥塞
- 绑定来源 ID：anthropic-rate-limits、openai-rate-limits

### 4. Token 计费、批处理与缓存（`app.product.api.cost`）
- 文件：`src/content/handbook/apps/product/api/cost.md`
- order：4
- 摘要：成本由输入与输出 token、缓存命中、批处理折扣与模型档位决定；优化的核心是减少无效上下文并让高价值任务用对模型。
- 必须覆盖的要点：
  - 区分输入、输出、缓存写入与缓存读取的计费倍率及有效期
  - Prompt caching 复用稳定前缀，降低长系统提示与文档的重复开销
  - Batch API 以更高延迟换取折扣，适合离线评测与批量处理
  - 通过用量日志把成本归因到功能与租户，设置配额与成本告警
  - 提示缓存命中计费、TTL 与批处理折扣共同决定单位任务成本；提示缓存还带来计时侧信道与隐私风险
- 绑定来源 ID：anthropic-prompt-caching、anthropic-batch-docs、prompt-cache-2023、auditing-prompt-caching-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `anthropic-streaming-docs` · docs · 2025 · Streaming messages — Anthropic；官方文档；SSE 流式事件协议 https://docs.anthropic.com/en/docs/build-with-claude/streaming
- `anthropic-prompt-caching` · docs · 2025 · Prompt caching — Anthropic；官方文档；前缀缓存与计费倍率 https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching
- `openai-function-calling` · docs · 2025 · Function calling guide — OpenAI；官方文档；工具定义与调用（站点对自动抓取返回 403，未做 curl 核验） https://platform.openai.com/docs/guides/function-calling
- `prompt-cache-2023` · paper · 2024 · Prompt Cache: Modular Attention Reuse for Low-Latency Inference — In Gim, Guojun Chen, Seung-seob Lee et al.；同行评议（MLSys 2024；arXiv 2023）；模块化前缀 KV 复用 https://arxiv.org/abs/2311.04934
- `auditing-prompt-caching-2025` · paper · 2025 · Auditing Prompt Caching in Language Model APIs — Chenchen Gu, Xiang Lisa Li, Rohith Kuditipudi et al.；同行评议（ICML 2025）；提示缓存侧信道审计 https://arxiv.org/abs/2502.07776v2
- `openai-vision-docs` · docs · 2025 · Images and Vision Guide — OpenAI；官方文档；图像输入、细节档位与计费 https://developers.openai.com/api/docs/guides/images-vision
- `anthropic-vision-docs` · docs · 2025 · Vision: Image and PDF Inputs with Claude — Anthropic；官方文档；多模态输入、分辨率与限制 https://platform.claude.com/docs/en/build-with-claude/vision

单元绑定来源：
- `anthropic-batch-docs` · docs · 2025 · Batch processing — Anthropic；官方文档；批处理折扣与异步提交 https://docs.anthropic.com/en/docs/build-with-claude/batch-processing
- `anthropic-prompt-caching` · docs · 2025 · Prompt caching — Anthropic；官方文档；前缀缓存与计费倍率 https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching
- `anthropic-rate-limits` · docs · 2025 · Rate limits — Anthropic；官方文档；速率限制与重试建议 https://docs.anthropic.com/en/api/rate-limits
- `anthropic-streaming-docs` · docs · 2025 · Streaming messages — Anthropic；官方文档；SSE 流式事件协议 https://docs.anthropic.com/en/docs/build-with-claude/streaming
- `anthropic-tool-use` · docs · 2025 · Tool use with Claude — Anthropic；官方文档；工具定义与调用协议 https://docs.anthropic.com/en/docs/build-with-claude/tool-use/overview
- `anthropic-vision-docs` · docs · 2025 · Vision: Image and PDF Inputs with Claude — Anthropic；官方文档；多模态输入、分辨率与限制 https://platform.claude.com/docs/en/build-with-claude/vision
- `auditing-prompt-caching-2025` · paper · 2025 · Auditing Prompt Caching in Language Model APIs — Chenchen Gu, Xiang Lisa Li, Rohith Kuditipudi et al.；同行评议（ICML 2025）；提示缓存侧信道审计 https://arxiv.org/abs/2502.07776v2
- `openai-function-calling` · docs · 2025 · Function calling guide — OpenAI；官方文档；工具定义与调用（站点对自动抓取返回 403，未做 curl 核验） https://platform.openai.com/docs/guides/function-calling
- `openai-rate-limits` · docs · 2025 · Rate limits guide — OpenAI；官方文档；限流与配额（站点对自动抓取返回 403，未做 curl 核验） https://platform.openai.com/docs/guides/rate-limits
- `openai-streaming-docs` · docs · 2025 · Streaming responses guide — OpenAI；官方文档；流式响应（站点对自动抓取返回 403，未做 curl 核验） https://platform.openai.com/docs/guides/streaming-responses
- `openai-vision-docs` · docs · 2025 · Images and Vision Guide — OpenAI；官方文档；图像输入、细节档位与计费 https://developers.openai.com/api/docs/guides/images-vision
- `prompt-cache-2023` · paper · 2024 · Prompt Cache: Modular Attention Reuse for Low-Latency Inference — In Gim, Guojun Chen, Seung-seob Lee et al.；同行评议（MLSys 2024；arXiv 2023）；模块化前缀 KV 复用 https://arxiv.org/abs/2311.04934

## 技术演进上下文

- 阶段「问题背景」：早期 LLM 应用只是把用户输入直接发给模型 API 并展示文本；缺少会话状态、错误恢复、成本计量与质量评估，体验和可靠性直接受供应商可用性与限流波动左右。（局限：单次调用无法完成多步任务，无状态无缓存使成本高，输出不可控且难以评估。）
- 阶段「理论基础」：应用工程需理解 token 计费、速率限制、流式协议、重试语义与幂等，并借用分层架构、缓存、路由与评估理论，把概率性模型能力纳入可控的服务系统。（局限：模型行为随机且存在版本漂移，传统确定性测试与固定 SLA 难以直接套用。）
- 阶段「技术突破」：模型路由与级联、提示缓存、语义缓存和降级策略显著降本；RAG 与结构化输出提升可控性；LLM 裁判与在线实验让评估规模化，护栏与审计支撑上线。（局限：多模型多缓存组合复杂度高，裁判偏置与隐私风险需持续校准，安全仍依赖纵深防御。）

## 岗位路径出现位置

- AI Infra 工程师（`ai-infra`）：进阶 · 分布式推理与边缘
- 推理优化工程师（`inference`）：核心阶段 · 分布式、边缘与服务可靠性
- LLM 应用工程师（`llm-app`）：核心阶段 · 提示、调用与结构化输出

## 写作要求

严格遵循 `docs/apps-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain apps` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

# 写作简报 · 经典模型与技术报告

- 主题 ID：`core.pretrain.reports`
- 所属方向：`core.pretrain` · 预训练与数据
- 主题页文件：`src/content/handbook/core/pretrain/reports.md`
- 单元目录：`src/content/handbook/core/pretrain/reports/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.pretrain.objective, core.pretrain.sources
- 相关主题：core.arch.families, core.pretrain.scaling, core.pretrain.frontier, ev.res.artifact
- 方向调研笔记：`docs/core-theory/research/core.pretrain.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

经典模型报告记录架构、数据、训练与评测细节，是大模型知识的主要一手来源。GPT-3、Gopher、PaLM、Chinchilla 确立规模与缩放规范；Llama、Qwen、Gemma、Mistral、Phi、DeepSeek-V2/V3 等推动开放配方与 MoE；GPT-4 报告揭示可预测性但隐藏细节。不同报告的披露程度、评测口径与复现条件差异很大，需批判性阅读与交叉验证。

## 本模块知识单元（按顺序写独立文件）

### 1. 早期规模化报告：GPT-3、Gopher、PaLM、Chinchilla（`core.pretrain.reports.early`）
- 文件：`src/content/handbook/core/pretrain/reports/early.md`
- order：1
- 摘要：GPT-3 展示 175B 自回归模型与少样本学习；Gopher 系统化数据规则与 280B 模型评测；PaLM 用 Pathways 训练 540B 并分析缩放；Chinchilla 以相等算力超越 Gopher 并重塑数据配比。这些报告建立了现代预训练报告的结构与基线。
- 必须覆盖的要点：
  - GPT-3 175B 展示少样本上下文学习与任务无关接口
  - Gopher 以 280B 模型与系统数据过滤规则建立评测基线
  - PaLM 用 Pathways 训练 540B 并分析模型规模与能力关系
  - Chinchilla 70B 在等算力下超过 Gopher，修正数据与参数配比
- 绑定来源 ID：palm-2022、gpt3-2020

### 2. 开放模型报告：Llama、Qwen、Gemma、Mistral、Phi（`core.pretrain.reports.open`）
- 文件：`src/content/handbook/core/pretrain/reports/open.md`
- order：2
- 摘要：开放模型报告提供权重、架构细节与部分数据或评测信息。Llama 系列披露无偏置、RMSNorm、SwiGLU、RoPE 与 GQA 配方；Qwen 公开多语言词表与 MoE/稠密系列；Gemma、Mistral、Phi 在混合注意力、蒸馏、小模型数据质量上各有侧重；开放程度与数据披露并不一致。
- 必须覆盖的要点：
  - Llama 2 报告公开 2T token 训练、GQA 与安全后训练细节
  - Qwen 系列一行多尺寸与多语言词表，含稠密与 MoE 变体
  - Gemma 强调蒸馏与工程效率，Mistral 使用滑动窗口与 GQA
  - Phi 系列以合成教材数据与小模型质量主张引发复现讨论
- 绑定来源 ID：llama2-2023、phi4-2024

### 3. MoE 与前沿开放模型：DeepSeek、Qwen3、Gemma 3（`core.pretrain.reports.moe`）
- 文件：`src/content/handbook/core/pretrain/reports/moe.md`
- order：3
- 摘要：DeepSeek-V2/V3 报告详细给出 MLA、细粒度 MoE、无辅助损失负载均衡、FP8 训练与多 token 预测，成为工程透明度标杆；Qwen3、Gemma 3 等展示 MoE/稠密、多模态与长上下文的新组合；报告中的性能对比常需核对评测设置与公平性。
- 必须覆盖的要点：
  - DeepSeek-V3 公开 671B 总参、37B 激活与 MLA/MoE/FP8 细节
  - 无辅助损失负载均衡与多 token 预测被详细消融
  - Qwen3 同时提供稠密与 MoE 系列，并报告思考模式效果
  - 比较表需核对评测版本、提示格式、污染与计算口径
- 绑定来源 ID：deepseek-v3-2024、qwen3-2025

### 4. 如何阅读技术报告：披露、口径与可复现性（`core.pretrain.reports.critique`）
- 文件：`src/content/handbook/core/pretrain/reports/critique.md`
- order：4
- 摘要：技术报告在数据和训练细节上披露不一：闭源报告常隐藏数据、超参与能耗，开源报告也未必给出完整语料。阅读需区分预训练与后训练、评测污染、计算口径（训练 FLOPs、token 数）、硬件与权重许可；关注消融是否受控、基线是否同条件、结果是否有置信区间。
- 必须覆盖的要点：
  - 闭源报告如 GPT-4 隐藏数据、架构与训练细节，只给能力描述
  - 需区分预训练、mid-training 与后训练贡献，避免归因混淆
  - 核对 token 数、FLOPs、硬件与评测提示，避免不可比排名
  - 开放权重不等于开放数据，许可与可复现程度需分别评估
- 绑定来源 ID：gpt4-2023、olmo-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `gpt3-2020` · paper · 2020 · Language Models are Few-Shot Learners — Brown et al.；同行评议（NeurIPS 2020）；175B 自回归预训练与上下文学习 https://arxiv.org/abs/2005.14165
- `llama3-2024` · report · 2024 · The Llama 3 Herd of Models — Grattafiori et al.；技术报告（预印本）；15T token、128K 词表、多阶段训练与长上下文 https://arxiv.org/abs/2407.21783
- `deepseek-v3-2024` · report · 2024 · DeepSeek-V3 Technical Report — DeepSeek-AI；技术报告（预印本）；671B 总参/37B 激活 MoE、无辅助损失负载均衡、多 token 预测 https://arxiv.org/abs/2412.19437

单元绑定来源：
- `deepseek-v3-2024` · report · 2024 · DeepSeek-V3 Technical Report — DeepSeek-AI；技术报告（预印本）；671B 总参/37B 激活 MoE、无辅助损失负载均衡、多 token 预测 https://arxiv.org/abs/2412.19437
- `gpt3-2020` · paper · 2020 · Language Models are Few-Shot Learners — Brown et al.；同行评议（NeurIPS 2020）；175B 自回归预训练与上下文学习 https://arxiv.org/abs/2005.14165
- `gpt4-2023` · report · 2023 · GPT-4 Technical Report — OpenAI；技术报告（预印本）；规模扩展与可预测性能讨论，未披露细节 https://arxiv.org/abs/2303.08774
- `llama2-2023` · report · 2023 · Llama 2: Open Foundation and Fine-Tuned Chat Models — Touvron et al.；技术报告（预印本）；2T token 训练与 GQA 大规模使用 https://arxiv.org/abs/2307.09288
- `olmo-2024` · paper · 2024 · OLMo: Accelerating the Science of Language Models — Groeneveld et al.；预印本；开放数据、代码、日志与检查点的端到端语言模型 https://arxiv.org/abs/2402.00838
- `palm-2022` · paper · 2022 · PaLM: Scaling Language Modeling with Pathways — Chowdhery et al.；技术报告（预印本）；540B 稠密模型与 Pathways 训练系统 https://arxiv.org/abs/2204.02311
- `phi4-2024` · report · 2024 · Phi-4 Technical Report — Abdin et al.；技术报告（预印本）；合成数据与数据课程驱动的 14B 模型 https://arxiv.org/abs/2412.08905
- `qwen3-2025` · report · 2025 · Qwen3 Technical Report — Qwen Team；技术报告（预印本）；2025 年开放模型，MoE/稠密系列与思考模式 https://arxiv.org/abs/2505.09388

## 技术演进上下文

- 阶段「技术突破」：Chinchilla 用等算力超越 Gopher，GPT-4 展示可预测的能力扩展；Llama 系列以开放权重和 RMSNorm、SwiGLU、RoPE 等现代配方降低复现门槛；DeepSeek-V3、Mixtral 用 MoE 稀疏扩展；Dolma、FineWeb、DCLM 等公开万亿 token 级语料与受控基线，把数据策略变成可比较的研究对象。（局限：开放数据仍以网页为主，长尾与多语言不足；MoE 与超大模型服务成本高，评测可比性受污染影响。）
- 阶段「方法分化」：预训练路线分化：目标上 decoder-only 自回归成为主流，但 encoder-only、encoder-decoder、FIM 与多 token 预测仍有空间；规模上稠密与 MoE、全精度与低精度、固定训练长度与过训练及推理最优并存；数据上网页过滤、精选高质量、合成数据与领域 mid-training 形成不同配比。（局限：各路线依赖不同数据与算力口径，最优方案随部署成本与任务变化，难以直接比较。）
- 阶段「当前主流」：当前基座训练通常包含：大规模清洗去重语料、数万亿 token 的自回归预训练、高质量与合成数据配比、长上下文 mid-training，以及 SFT 与 RLHF 后训练。缩放律（数据受限、推理感知、低精度）用于规划资源；开放模型报告（Llama 3、OLMo 2、DeepSeek-V3、Qwen3）成为可复现与审计的共同基础。（局限：高质量数据接近瓶颈，合成数据与低精度带来新风险，训练成本与能耗仍巨大。）

## 岗位路径出现位置

- 大模型预训练工程师（`pretraining`）：核心阶段 · 并行训练与评估交付
- 大模型数据工程师（`data`）：核心阶段 · 数据管线系统与效果验证
- 大模型算法研究员（`researcher`）：进阶 · 科学产出与伦理

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

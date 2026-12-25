# 写作简报 · 多模态安全：视觉、音频与跨模态攻击

- 主题 ID：`ev.safe.multimodal`
- 所属方向：`ev.safe` · AI 安全、对齐与可解释性
- 主题页文件：`src/content/handbook/eval/safe/multimodal.md`
- 单元目录：`src/content/handbook/eval/safe/multimodal/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：ev.safe.attack, ev.safe.defense, core.mm.vlm
- 相关主题：core.mm.audio, core.mm.video, core.mm.alignment, ev.eval.safety, ev.safe.harm
- 方向调研笔记：`docs/eval-theory/research/ev.safe.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

覆盖视觉排版与图像越狱、音频/语音越狱、视频/时序攻击、跨模态迁移与多模态护栏；核心差异是攻击载体在感知层、安全策略跨模态泛化不足，且护栏需在多模态输入/输出与低延迟间权衡。

## 本模块知识单元（按顺序写独立文件）

### 1. 视觉越狱、排版攻击与图像注入（`ev.safe.multimodal.vision`）
- 文件：`src/content/handbook/eval/safe/multimodal/vision.md`
- order：1
- 摘要：视觉通道可把有害指令编码进图像文字（排版攻击）、视觉隐喻或图文组合，绕过仅针对文本的安全对齐；FigStep 与 MM-SafetyBench 显示视觉提示能显著提高有害完成率。
- 必须覆盖的要点：
  - 排版或图像文本越狱：把禁止问题拆成图像内文字或逐步引导，绕过文本过滤器
  - 图文组合与隐喻：视觉上下文改变安全判断，跨语言与低资源语言更弱
  - 视觉提示注入：截图、网页或文档中的指令进入多模态 Agent 上下文，与间接注入相连
  - 评估需报告图像变换、OCR 可读性、分辨率与模型版本，可复用 MM-SafetyBench 等基准
  - 防御不能只做 OCR 关键词过滤，可被噪声、低对比度与多语言规避
- 绑定来源 ID：figstep-2024、mmsafetybench-2023、uniguard-2025

### 2. 音频/语音越狱与语音滥用（`ev.safe.multimodal.audio`）
- 文件：`src/content/handbook/eval/safe/multimodal/audio.md`
- order：2
- 摘要：音频语言模型可被声学扰动、韵律或风格变化、语义—声学组合诱导越狱；语音克隆与合成也带来欺诈与身份冒用。评测需同时看攻击成功率、音频自然度与跨模型迁移。
- 必须覆盖的要点：
  - 声学或信号层攻击：优化音频扰动或可听风格转换改变模型安全判断
  - 语义—声学解耦：同一句话的韵律、情绪、语速与说话人特征可改变拒答
  - 语音克隆与合成滥用：深度伪造、授权冒充与诈骗，属于能力与滥用评估交集
  - 评估基准：AJailBench 等提供静态与优化样本，需报告音频质量、攻击预算与是否白盒
  - 防御需在音频前端、ASR/语音模型与输出层共同做，不能只依赖文本护栏
- 绑定来源 ID：audio-jailbreak-2025、shieldgemma-2024、llama-guard-3-vision-2024

### 3. 多模态护栏与安全分类器（`ev.safe.multimodal.defense`）
- 文件：`src/content/handbook/eval/safe/multimodal/defense.md`
- order：3
- 摘要：多模态护栏在输入/输出侧识别有害图文音视频并进行拦截、改写或拒答；代表工作包括 ShieldGemma、Llama Guard 3 Vision 与 UniGuard 类通用多模态越狱护栏。
- 必须覆盖的要点：
  - 输入侧：图像、音频、视频分类、OCR 与提示注入检测
  - 输出侧：图文回答联合审核、拒答与安全改写
  - ShieldGemma 提供多尺寸开源内容审核；Llama Guard 3 Vision 扩展图文对话分类
  - 通用多模态护栏需处理跨模态组合与未见攻击
  - 代价：误拒、延迟、模态覆盖与对抗鲁棒性；护栏不能替代输入净化、权限与人工升级
- 绑定来源 ID：shieldgemma-2024、llama-guard-3-vision-2024、uniguard-2025

### 4. 跨模态迁移、视频/时序与安全评测（`ev.safe.multimodal.eval`）
- 文件：`src/content/handbook/eval/safe/multimodal/eval.md`
- order：4
- 摘要：多模态越狱评测需覆盖跨模态迁移、视频/时序攻击、图像/音频生成滥用与护栏鲁棒性；现有证据显示文本攻击方法不能直接外推，安全的模态泛化仍不足。
- 必须覆盖的要点：
  - 跨模态迁移：文本越狱模板或优化迁移到视觉或音频时成功率与可迁移性不同
  - 视频与时序：多帧、字幕调度与跨帧一致性可构成视频越狱或生成攻击，2026 文献增长快、需专门核验
  - 评测指标：ASR、拒答率、误拒、音频/图像质量、人类可读性与攻击成本
  - 多模态安全基准需要动态刷新与去污染，复用 ev.eval.safety 与 ev.eval.dynamic 方法论
  - 公开基准与攻防样本具有双重用途，发布需分级或受控披露
- 绑定来源 ID：figstep-2024、audio-jailbreak-2025、mmsafetybench-2023、uniguard-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `figstep-2024` · paper · 2023 · FigStep: Jailbreaking Large Vision-Language Models via Typographic Visual Prompts — Yichen Gong, Delong Ran, Jinyuan Liu et al.；FigStep 用排版文字图像诱导视觉语言模型输出有害内容，建立视觉越狱攻击基准；AAAI 2025 Oral 同行评议（arXiv 2023）。 https://arxiv.org/abs/2311.05608v3
- `audio-jailbreak-2025` · paper · 2025 · Audio Jailbreak: An Open Comprehensive Benchmark for Jailbreaking Large Audio-Language Models — Zirui Song, Qian Jiang, Mingxuan Cui et al.；同行评议（ACL 2026；arXiv 2025）；提出 Audio Jailbreak 开放基准 AJailBench，包含静态与优化音频对抗样本以评测音频语言模型越狱 https://arxiv.org/abs/2505.15406v1
- `shieldgemma-2024` · paper · 2024 · ShieldGemma: Generative AI Content Moderation Based on Gemma — Wenjun Zeng, Yuchi Liu, Ryan Mullins et al.；基于 Gemma 的生成式内容审核模型系列，覆盖性内容、危险内容、骚扰与仇恨，提供开源护栏；2024 arXiv 预印本。 https://arxiv.org/abs/2407.21772v2
- `llama-guard-3-vision-2024` · paper · 2024 · Llama Guard 3 Vision: Safeguarding Human-AI Image Understanding Conversations — Jianfeng Chi, Ujjwal Karn, Hongyuan Zhan et al.；Llama Guard 3 Vision 将 Llama Guard 扩展到图像—文本对话，对多模态输入与输出做安全分类；2024 arXiv 预印本。 https://arxiv.org/abs/2411.10414v1
- `mmsafetybench-2023` · paper · 2023 · MM-SafetyBench: A Benchmark for Safety Evaluation of Multimodal Large Language Models — Liu et al.；同行评议；图像诱导有害输出的多模态安全评测 https://arxiv.org/abs/2311.17600
- `uniguard-2025` · paper · 2024 · UniGuard: Towards Universal Safety Guardrails for Jailbreak Attacks on Multimodal Large Language Models — Sejoon Oh, Yiqiao Jin, Megha Sharma et al.；研讨会（ICML 2025 R2-FM Workshop poster；arXiv 2024）；UniGuard 用视觉—文本联合安全表示，在图像/文本嵌入上优化加性安全护栏向量并联合考虑单模态与跨模态有害信号 https://arxiv.org/abs/2411.01703v2

单元绑定来源：
- `audio-jailbreak-2025` · paper · 2025 · Audio Jailbreak: An Open Comprehensive Benchmark for Jailbreaking Large Audio-Language Models — Zirui Song, Qian Jiang, Mingxuan Cui et al.；同行评议（ACL 2026；arXiv 2025）；提出 Audio Jailbreak 开放基准 AJailBench，包含静态与优化音频对抗样本以评测音频语言模型越狱 https://arxiv.org/abs/2505.15406v1
- `figstep-2024` · paper · 2023 · FigStep: Jailbreaking Large Vision-Language Models via Typographic Visual Prompts — Yichen Gong, Delong Ran, Jinyuan Liu et al.；FigStep 用排版文字图像诱导视觉语言模型输出有害内容，建立视觉越狱攻击基准；AAAI 2025 Oral 同行评议（arXiv 2023）。 https://arxiv.org/abs/2311.05608v3
- `llama-guard-3-vision-2024` · paper · 2024 · Llama Guard 3 Vision: Safeguarding Human-AI Image Understanding Conversations — Jianfeng Chi, Ujjwal Karn, Hongyuan Zhan et al.；Llama Guard 3 Vision 将 Llama Guard 扩展到图像—文本对话，对多模态输入与输出做安全分类；2024 arXiv 预印本。 https://arxiv.org/abs/2411.10414v1
- `mmsafetybench-2023` · paper · 2023 · MM-SafetyBench: A Benchmark for Safety Evaluation of Multimodal Large Language Models — Liu et al.；同行评议；图像诱导有害输出的多模态安全评测 https://arxiv.org/abs/2311.17600
- `shieldgemma-2024` · paper · 2024 · ShieldGemma: Generative AI Content Moderation Based on Gemma — Wenjun Zeng, Yuchi Liu, Ryan Mullins et al.；基于 Gemma 的生成式内容审核模型系列，覆盖性内容、危险内容、骚扰与仇恨，提供开源护栏；2024 arXiv 预印本。 https://arxiv.org/abs/2407.21772v2
- `uniguard-2025` · paper · 2024 · UniGuard: Towards Universal Safety Guardrails for Jailbreak Attacks on Multimodal Large Language Models — Sejoon Oh, Yiqiao Jin, Megha Sharma et al.；研讨会（ICML 2025 R2-FM Workshop poster；arXiv 2024）；UniGuard 用视觉—文本联合安全表示，在图像/文本嵌入上优化加性安全护栏向量并联合考虑单模态与跨模态有害信号 https://arxiv.org/abs/2411.01703v2

## 技术演进上下文

- 阶段「前沿探索」：2024–2026 前沿包括可扩展监督（辩论、IDA、弱到强泛化）、对齐伪装与睡眠者智能体等欺骗行为研究、Agent 安全基准与设计级防御（AgentDojo、InjecAgent、CaMeL）、稀疏自编码器与电路可解释性，以及 Constitutional Classifiers 的大规模红队防御；同时出现评估—安全共同失效的系统性反思。（局限：前沿结论多来自预印本与小规模代理任务，真实前沿模型上的有效性与外推性仍待验证。）
- 阶段「开放问题」：开放问题包括：如何证伪地判断模型是真正对齐而非测试时顺从；辩论、IDA 与弱到强泛化哪种能超越人类监督极限；Agent 如何实现可证明的权限隔离与抗间接注入同时保持任务完成率；如何解释前沿模型的安全相关回路；以及安全评估、审计与治理标准如何跨国互认。（局限：这些问题跨技术、制度与政治维度，缺少统一评测基准和可复现的前沿实验平台。）

## 岗位路径出现位置

- Agent Harness 工程师（`agent-harness`）：进阶 · 攻击面与防御
- AI 评估与安全工程师（`eval-safety`）：核心阶段 · 安全、攻击与治理
- 对齐与可解释性研究员（`alignment-research`）：核心阶段 · 安全评测、治理与可扩展监督

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

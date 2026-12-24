# 写作简报 · 多模态评估、偏差与安全

- 主题 ID：`core.mm.eval`
- 所属方向：`core.mm` · 多模态与生成模型
- 主题页文件：`src/content/handbook/core/mm/eval.md`
- 单元目录：`src/content/handbook/core/mm/eval/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：core.mm.vlm, ev.eval.benchmarks
- 相关主题：core.mm.video, core.mm.audio, ev.safe.attack, ev.eval.generation
- 方向调研笔记：`docs/core-theory/research/core.mm.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

多模态评估既测综合能力（MMBench、MMMU），也诊断失效：物体幻觉（POPE）、语言幻觉与视觉错觉（HallusionBench）、人口统计偏差（Gender Shades）与图像诱导有害输出（MM-SafetyBench）；基准饱和、污染与裁判偏差使评估本身成为问题。

## 本模块知识单元（按顺序写独立文件）

### 1. 综合能力基准与评测设计（`core.mm.eval.bench`）
- 文件：`src/content/handbook/core/mm/eval/bench.md`
- order：1
- 摘要：MMBench 从感知、推理、知识等维度构建多选评测，并用 circular eval 缓解位置偏差；MMMU 覆盖多学科专家题；EasyARC 强调多图多步视觉推理。
- 必须覆盖的要点：
  - MMBench 采用能力分组与 circular eval，轮换选项位置以检测位置偏好
  - MMMU 含 30 学科、11.5k 题，强调图表、图示与专家知识推理
  - 静态基准面临饱和、污染与提示敏感性，需要私有/动态版本和人工抽检
  - 答案抽取与评分协议（精确匹配还是 LLM judge）会显著改变排名
- 绑定来源 ID：mmbench-2023、easyarc-2025

### 2. 物体幻觉与视觉错觉诊断（`core.mm.eval.halluc`）
- 文件：`src/content/handbook/core/mm/eval/halluc.md`
- order：2
- 摘要：POPE 以“图中是否存在该物体”的轮询式问答度量物体幻觉；HallusionBench 用成对问题分离语言先验幻觉与视觉错觉，揭示模型即便看见也可能被常识带偏。
- 必须覆盖的要点：
  - POPE 用随机/流行/对抗三类负样本探测模型是否盲答常见物体
  - HallusionBench 用反事实图像与成对问题区分视觉错觉与语言幻觉
  - 评测指标应控制肯定偏置，报告 precision、recall、F1 与校准
  - 缓解手段包括视觉对比解码、指令校正、数据增强与拒绝作答
- 绑定来源 ID：pope-2023、hallusionbench-2023

### 3. 偏差、公平与分布失衡（`core.mm.eval.bias`）
- 文件：`src/content/handbook/core/mm/eval/bias.md`
- order：3
- 摘要：多模态模型会继承并放大训练数据中的偏见。Gender Shades 证明商业人脸分类在深肤色女性上错误率显著更高；VLM 在人物属性、职业、地域与文化默认值上也可能输出刻板印象。
- 必须覆盖的要点：
  - 交叉群体分析（肤色 × 性别）比单一群体平均更能暴露系统性偏差
  - 评测需按人口统计与地域分层报告准确率、误报率与拒识率
  - 数据偏差、标注偏差与语言先验会共同导致输出刻板化
  - 缓解包括平衡数据、分层评估、提示去偏与人工审核，但难以彻底消除
- 绑定来源 ID：gender-shades-2018

### 4. 多模态安全、越狱与评估陷阱（`core.mm.eval.safety`）
- 文件：`src/content/handbook/core/mm/eval/safety.md`
- order：4
- 摘要：多模态输入扩大攻击面：恶意文字或诱导性图像可劫持模型生成有害信息。MM-SafetyBench 用图文组合测试安全边界；评估需区分能力缺陷与策略拒绝，防止过度拒绝与伪安全。
- 必须覆盖的要点：
  - 视觉提示注入可把有害指令藏进图片，绕过纯文本安全过滤
  - 评估应覆盖图文、视听等多通道组合攻击与跨模态对齐失效
  - 安全训练需平衡有用性与拒绝率，过度拒绝会损害正常任务体验
  - 应报告攻击成功率、误拒率与人类复核一致性，而非单一安全分数
- 绑定来源 ID：mmsafetybench-2023、lmr-survey-2025

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `mmbench-2023` · paper · 2023 · MMBench: Is Your Multi-modal Model an All-around Player? — Liu et al.；同行评议；多维度能力与循环评测（circular eval） https://arxiv.org/abs/2307.06281
- `mmmu-2023` · paper · 2023 · MMMU: A Massive Multi-discipline Multimodal Understanding and Reasoning Benchmark for Expert AGI — Yue et al.；同行评议；大学以上学科的多模态专家推理基准 https://arxiv.org/abs/2311.16502
- `mmsafetybench-2023` · paper · 2023 · MM-SafetyBench: A Benchmark for Safety Evaluation of Multimodal Large Language Models — Liu et al.；同行评议；图像诱导有害输出的多模态安全评测 https://arxiv.org/abs/2311.17600

单元绑定来源：
- `easyarc-2025` · paper · 2025 · EasyARC: Evaluating Vision Language Models on True Visual Reasoning — Unsal & Akkus；预印本；需多图多步与自我修正的真正视觉推理诊断 https://arxiv.org/abs/2506.11595
- `gender-shades-2018` · paper · 2018 · Gender Shades: Intersectional Accuracy Disparities in Commercial Gender Classification — Buolamwini & Gebru；同行评议；交叉群体偏差测量的奠基工作（非 arXiv） https://proceedings.mlr.press/v81/buolamwini18a.html
- `hallusionbench-2023` · paper · 2023 · HallusionBench: An Advanced Diagnostic Suite for Entangled Language Hallucination and Visual Illusion in Large Vision-Language Models — Guan et al.；同行评议；语言幻觉与视觉错觉纠缠的诊断集 https://arxiv.org/abs/2310.14566
- `lmr-survey-2025` · survey · 2025 · Perception, Reason, Think, and Plan: A Survey on Large Multimodal Reasoning Models — Li et al.；综述；多模态推理模型的能力阶段与开放问题 https://arxiv.org/abs/2505.04921
- `mmbench-2023` · paper · 2023 · MMBench: Is Your Multi-modal Model an All-around Player? — Liu et al.；同行评议；多维度能力与循环评测（circular eval） https://arxiv.org/abs/2307.06281
- `mmsafetybench-2023` · paper · 2023 · MM-SafetyBench: A Benchmark for Safety Evaluation of Multimodal Large Language Models — Liu et al.；同行评议；图像诱导有害输出的多模态安全评测 https://arxiv.org/abs/2311.17600
- `pope-2023` · paper · 2023 · Evaluating Object Hallucination in Large Vision-Language Models — Li et al.；同行评议；基于轮询式二元问句评测物体幻觉 https://arxiv.org/abs/2305.10355

## 技术演进上下文

- 阶段「核心瓶颈」：VLM 受限于视觉 token 接口与分辨率，高分辨率与长视频使 token 数爆炸；对比编码缺乏细粒度语义，模型依赖语言先验产生幻觉；理解与生成的表示目标冲突，多模态评估又缺少覆盖组合推理、幻觉与安全的可靠基准。（局限：token 成本、表示冲突、数据偏差与评测失真相互叠加，单靠增大模型或分辨率难以解决。）
- 阶段「前沿探索」：2025–2026 前沿包括：混合自回归/扩散的统一任意到任意模型（Transfusion、Janus、Qwen2.5-Omni）、可交互全双工语音（Moshi）、长视频与世界模型、多模态推理强化学习、VLA 基础模型（Gemini Robotics）以及面向幻觉、偏差与安全的新评估。（局限：统一多模态的训练数据与算力门槛极高，世界模型主张与多模态推理能力仍缺严格证据，安全防护落后于能力扩展。）
- 阶段「开放问题」：开放问题聚焦：统一模型能否同时达到专用模型的理解与生成水平；视频生成是否真正学到物理与因果；VLA 在跨形态与长程任务上的数据效率与安全性；多模态幻觉、人口统计偏差与视觉提示注入如何可靠度量与缓解。（局限：基准快速饱和且存在污染，真实世界部署的数据与安全反馈仍稀缺，结论对模型版本高度敏感。）

## 岗位路径出现位置

- 大模型数据工程师（`data`）：进阶 · 多模态与领域数据
- 大模型后训练工程师（`posttraining`）：进阶 · 多模态与领域后训练
- 多模态算法工程师（`multimodal`）：核心阶段 · 多模态评估、具身与端侧部署
- Agent Harness 工程师（`agent-harness`）：先修知识
- AI 评估与安全工程师（`eval-safety`）：核心阶段 · 专项与领域评估
- 对齐与可解释性研究员（`alignment-research`）：先修知识
- 具身智能算法工程师（`embodied`）：核心阶段 · 系统、评估与安全

## 写作要求

严格遵循 `docs/core-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain core` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-24`。

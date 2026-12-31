# 多模态算法工程师指南 · 写作简报（供分篇作者使用）

## 这本书是什么

面向从初学者到专家的《多模态算法工程师》在线技术书，共 10 篇 / 25 章 / 98 页。读者顺着目录从第 1 页读到最后即可建立完整多模态能力。不是论文综述，不是 API 手册，不是术语表。

贯穿案例：Vela Lab 的 **Prism**（多模态数据平台）、**Aperture**（分层评估系统）、**Relay**（多模态推理服务）；模型线 **Vela-M1 → Vela-M2 → Vela-M-Omni**，生成模型 **Mosaic**，实时语音 **Echo**，具身线 **Vela-VLA**。每页可自然引用，但不要每页都从头讲一遍。

写作风格参考：`src/content/guides/researcher/what-is-llm-researcher.mdx`、`src/content/guides/researcher/scaling-laws-and-compute-optimal.mdx`、`src/content/guides/rl-engineer/policy-optimization-and-group-advantages.mdx`（只学节奏与密度，不照抄内容）。目标：**简洁但不浅薄，专业但不晦涩，深入但不冗长**。每页只回答一个核心问题。

## 硬约束（校验器会检查）

1. 文件位置：`src/content/guides/multimodal-engineer/<slug>.mdx`，slug 必须与 `docs/careers/multimodal-engineer/guide-spec.json` 一致。
2. frontmatter 必填：`title`、`summary`（≥20 字符）、`updated: 2026-12-30`、`atoms`（照抄本页 spec，不要增删）、`outcomes`（2–4 条，照抄 spec）。
3. 正文 **1500–2100 汉字**（硬下限 1100，硬上限 2600；不要靠代码/英文凑字数），至少 3 个 `##` 二级标题（建议 4–6 个）。
4. `<Insight>` 恰好一次，放在开头，给可复述的核心结论（2–4 句）。
5. `<Reflection>`、`<Exercise title="..." level="..." time="...">`、`<FurtherReading>` 各一次；`<Warning>` 或 `<Compare>` 至少一次。
6. 每页至少一种具体材料：代码、公式、表格、最小例子、Mermaid 图或 `<Example>`；最好 2 种以上。
7. 公式用 `$...$` / `$$...$$`；**公式内部不能有中文**；正文不要出现裸 `<`（用“小于/高于”或反引号代码）；不要写 `$100` 这种非公式美元符号。
8. 只使用已注册的 MDX 组件：`Insight, Warning, Tip, Note, Callout, Example, Compare, CompareSide, Disclosure, Reflection, Exercise, Quote, Figure, FurtherReading, Term, AtomRef, Mermaid`。`<Term>` 的 atom 必须是真实知识 ID（可从 spec 的 atoms 或下方主题清单选）。
9. `FurtherReading` 用 3–5 条：至少 1 条站内 `[标题](topic:<id>)` 或 `[标题](unit:<id>)`，其余为真实外部论文/官方文档链接。**不要虚构链接、论文、编号或数字**；优先从下方“可引用来源”中选。
10. 文末自检：`GUIDE_ROLE=multimodal-engineer node scripts/guide-page-lint.mjs <本批所有slug>` 全部 ✅；整书 `node scripts/guide-report.mjs --role multimodal-engineer --strict` 0 issues / 0 warnings。

## 可引用的真实外部来源（优先从中选，不确定就不要放）

- 视觉主干与自监督：ViT https://arxiv.org/abs/2010.11929 ；DINO https://arxiv.org/abs/2104.14294 ；MAE https://arxiv.org/abs/2111.06377 ；Registers https://arxiv.org/abs/2309.16588 ；NaViT https://arxiv.org/abs/2307.06304 ；VideoMAE https://arxiv.org/abs/2203.12602 ；V-JEPA 2 https://arxiv.org/abs/2506.09985
- 对比对齐：CLIP https://arxiv.org/abs/2103.00020 ；ALIGN https://arxiv.org/abs/2102.05918 ；SigLIP https://arxiv.org/abs/2303.15343 ；SigLIP 2 https://arxiv.org/abs/2502.14786 ；DataComp https://arxiv.org/abs/2304.14108
- VLM：Flamingo https://arxiv.org/abs/2204.14198 ；BLIP-2 https://arxiv.org/abs/2301.12597 ；LLaVA https://arxiv.org/abs/2304.08485 ；LLaVA-1.5 https://arxiv.org/abs/2310.03744 ；LLaVA-OneVision https://arxiv.org/abs/2408.03326 ；Qwen-VL https://arxiv.org/abs/2308.12966 ；Qwen2-VL https://arxiv.org/abs/2409.12191 ；Qwen2.5-VL https://arxiv.org/abs/2502.13923 ；Qwen3-VL https://arxiv.org/abs/2511.21631 ；InternVL https://arxiv.org/abs/2312.14238 ；InternVL3 https://arxiv.org/abs/2504.10479 ；Cambrian-1 https://arxiv.org/abs/2406.16860 ；Molmo https://arxiv.org/abs/2409.17146 ；MiniCPM-V https://arxiv.org/abs/2408.01800
- 生成：DDPM https://arxiv.org/abs/2006.11239 ；LDM https://arxiv.org/abs/2112.10752 ；DiT https://arxiv.org/abs/2212.09748 ；Flow Matching https://arxiv.org/abs/2210.02747 ；Rectified Flow https://arxiv.org/abs/2209.03003 ；SD3 https://arxiv.org/abs/2403.03206 ；ControlNet https://arxiv.org/abs/2302.05543 ；LoRA https://arxiv.org/abs/2106.09685 ；DDPO https://arxiv.org/abs/2305.13301 ；DPOK https://arxiv.org/abs/2305.16381 ；DanceGRPO https://arxiv.org/abs/2505.07818 ；GenEval https://arxiv.org/abs/2310.11513
- 视频与世界模型：Video Diffusion Models https://arxiv.org/abs/2204.03458 ；CogVideoX https://arxiv.org/abs/2408.06072 ；Sora https://openai.com/index/video-generation-models-as-world-simulators/ ；HunyuanVideo https://arxiv.org/abs/2412.03603 ；Wan https://arxiv.org/abs/2503.20314 ；VBench https://arxiv.org/abs/2311.17982 ；Video-MME https://arxiv.org/abs/2405.21075 ；DreamerV3 https://arxiv.org/abs/2301.04104
- 音频语音：Whisper https://arxiv.org/abs/2212.04356 ；VALL-E https://arxiv.org/abs/2301.02111 ；AudioLM https://arxiv.org/abs/2209.03143 ；Moshi https://arxiv.org/abs/2410.00037 ；Qwen2.5-Omni https://arxiv.org/abs/2503.20215 ；Qwen3-Omni https://arxiv.org/abs/2509.17765 ；CosyVoice 3 https://arxiv.org/abs/2505.17589 ；Seed-TTS https://arxiv.org/abs/2406.02430 ；Kimi-Audio https://arxiv.org/abs/2504.18425
- 统一与多模态理解：Chameleon https://arxiv.org/abs/2405.09818 ；Emu3 https://arxiv.org/abs/2409.18869 ；Transfusion https://arxiv.org/abs/2408.11039 ；Janus https://arxiv.org/abs/2410.13848 ；Janus-Pro https://arxiv.org/abs/2501.17811 ；NExT-GPT https://arxiv.org/abs/2309.05519 ；BAGEL https://arxiv.org/abs/2505.14683 ；Unified-IO 2 https://arxiv.org/abs/2312.17172 ；Gemini 1.5 https://arxiv.org/abs/2403.05530 ；GPT-4o System Card https://arxiv.org/abs/2410.21276
- 推理与 RL：DeepEyes https://arxiv.org/abs/2505.14362 ；Vision-R1 https://arxiv.org/abs/2503.06749 ；Visual-RFT https://arxiv.org/abs/2503.01785 ；VLM-R1 https://arxiv.org/abs/2504.07615 ；R1-OneVision https://arxiv.org/abs/2503.10615 ；GRPO/DeepSeekMath https://arxiv.org/abs/2402.03300 ；DAPO https://arxiv.org/abs/2503.14476
- 评估与幻觉：MMMU https://arxiv.org/abs/2311.16502 ；MMBench https://arxiv.org/abs/2307.06281 ；MathVista https://arxiv.org/abs/2310.02255 ；POPE https://arxiv.org/abs/2305.10355 ；HallusionBench https://arxiv.org/abs/2310.14566 ；MMStar https://arxiv.org/abs/2403.20330 ；Error Bars https://arxiv.org/abs/2411.00640
- 安全：MM-SafetyBench https://arxiv.org/abs/2311.17600 ；FigStep https://arxiv.org/abs/2311.05608 ；Image Hijacks https://arxiv.org/abs/2309.00236 ；Llama Guard 3 Vision https://arxiv.org/abs/2411.10414 ；HarmBench https://arxiv.org/abs/2402.04249 ；AgentDojo https://arxiv.org/abs/2406.13352 ；VisualWebArena https://arxiv.org/abs/2401.13649 ；OSWorld https://arxiv.org/abs/2404.07972 ；SeeAct https://arxiv.org/abs/2401.01614
- 具身与 3D：RT-2 https://arxiv.org/abs/2307.15818 ；OpenVLA https://arxiv.org/abs/2406.09246 ；π0 https://arxiv.org/abs/2410.24164 ；π0.5 https://arxiv.org/abs/2504.16054 ；PaLM-E https://arxiv.org/abs/2303.03378 ；Gemini Robotics https://arxiv.org/abs/2503.20020 ；DUSt3R https://arxiv.org/abs/2312.14132 ；VGGT https://arxiv.org/abs/2503.11651
- 检索与文档：ColPali https://arxiv.org/abs/2407.01449 ；Docling https://arxiv.org/abs/2408.09869 ；VisRAG https://arxiv.org/abs/2410.10594 ；Nougat https://arxiv.org/abs/2308.13418
- 系统与 Serving：vLLM https://arxiv.org/abs/2309.06180 ；EAGLE https://arxiv.org/abs/2401.15077 ；Medusa https://arxiv.org/abs/2401.10774 ；GPTQ https://arxiv.org/abs/2210.17323 ；LLM.int8() https://arxiv.org/abs/2208.07339 ；vLLM EPD blog https://blog.vllm.ai/2025/12/15/vllm-epd.html ；SGLang VLM tuning https://docs.sglang.ai/docs/advanced_features/vlm_performance_tuning
- 其他：Adam https://arxiv.org/abs/1412.6980 ；Attention Is All You Need https://arxiv.org/abs/1706.03762 ；InstructGPT https://arxiv.org/abs/2203.02155 ；DPO https://arxiv.org/abs/2305.18290 ；LoRA https://arxiv.org/abs/2106.09685 ；HellaSwag 不需要

## 内容要求

- **先问题后定义**：从读者熟悉的真实多模态困境切入，再给直觉、原理与例子。避免“首先/其次/最后”的机械罗列和空泛套话。
- **准确**：区分经典结论、行业主流、前沿试点与观察项；涉及数字/论文结论必须可追溯；不要声称“所有模型”“必然”。教学数字标注“示意/算例/假设”。
- **边界**：每页写清适用条件、失败模式；`Warning` 要具体，不要“要注意安全”这种空话。
- **连贯**：结尾用一两句自然承接下一篇，但不要写“下一篇我们将”。不要写“本节将介绍”。
- **术语**：首次出现给英文与一句定义；可内联 `<Term>`，但不要每页堆很多。
- **数学**：推导简洁、符号定义清楚；复杂推导放 `<Disclosure>`。公式内禁止中文。
- **例子**：尽量给数字最小例子（如视觉 token 数、KV 显存、InfoNCE 手算、Δ_vis、奖励/人评相关性），数字应合理、可手算。
- **代码**：Python 优先，短而正确；不要伪代码却标 python；代码中不出现中文全角引号。
- **多样性**：不要每页都是同一个模板。按内容选择推导型、故障型、对照型、实现型、决策型结构。
- **原创与复讲**：共享知识结合多模态语境重讲，不复制站内原子正文或其它指南的段落。

## 一致性约定

- 组织与案例：**Vela Lab**；**Prism**（多模态数据平台）、**Aperture**（评估系统）、**Relay**（多模态推理服务）；模型线 **Vela-M1 → Vela-M2 → Vela-M-Omni**，生成模型 **Mosaic**，实时语音 **Echo**，具身线 **Vela-VLA**。
- 符号：视觉 token 数 $N_v$、视觉依赖度 $\Delta_{vis}$、温度 $\tau$、批大小 $B$、KL 系数 $\beta$、组大小 $G$、裁剪 $\epsilon$、引导系数 $s$（CFG）、时间步 $t$、噪声调度 $\bar\alpha_t$、显存 $M$。
- 统计口径：配对比较优先 McNemar 与配对 bootstrap；多重比较 Holm/BH；只报效应量+区间，不只报 p 值；准确率区间可用 Wilson。
- 交付闭环六步（MV1–MV6）：① 定义能力与约束 → ② 审计数据与配方 → ③ 选择编码器/连接器/生成路线 → ④ 训练与后训练 → ⑤ 分层评估与安全审计 → ⑥ 服务化、发布与监控。
- 六类面试题（F/P/D/S/SD/FU）与六维评分、六个综合挑战（PB1–PB6 对应 C1–C6）在相关页引用一致。
- 2025–2026 的工作标注为预印本/试点/观察，不写成定论；不编造未核实的论文编号或数字。
- 安全治理：工程师负责把假设、证据、权衡与风险显式化并可复核，不替代产品/政策/法务的最终决策。

## 建议节奏（每页结构，不必机械套用）

1. `<Insight>`：一句话结论 + 展开。
2. 问题场景（2–4 段）：读者熟悉的多模态困境或真实失败。
3. `## 机制/原理`：定义、公式、图或表；关键推导放正文或 Disclosure。
4. `## 例子/实践`：最小数值例、代码或故障案例。
5. `## 边界与误区`：Warning/Compare。
6. 小结与自然承接（1–2 句）。
7. `<Reflection>`、`<Exercise>`、`<FurtherReading>`。

## 本批页面的 spec 以 `docs/careers/multimodal-engineer/guide-spec.json` 为准：每页的 `atoms` 与 `outcomes` 必须原样照抄，`title` 与 `summary` 可直接沿用。

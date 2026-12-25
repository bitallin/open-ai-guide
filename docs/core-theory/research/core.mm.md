# core.mm · 多模态与生成模型 · 调研记录

调研日期：2026-12-24 · 范围：`core.mm`（9 个主题、36 个知识单元） · 方法：审查 `domains/core.json` 的主题/单元/先修与 `sources.json`；对照 `output/source-verification.json` 的 arXiv/会议/技术报告元数据；复核 2024–2026 视觉编码、VLM、语音/音乐、视频生成、扩散/流匹配、统一多模态、具身与评估安全来源。厂商技术报告、预印本与同行评议工作严格区分，厂商最佳成绩不写成普遍规律。

## 1. 知识树审计

方向覆盖从单模态表示到任意模态理解/生成与行动：

1. `vision`：ViT/CNN 视觉编码、patch/分辨率/纵横比、寄存器 token、原生动态分辨率与 token 数量—语义权衡。
2. `alignment`：CLIP/ALIGN/SigLIP 对比学习与 InfoNCE/sigmoid、数据规模、组合/否定/词袋偏差、跨模态检索。
3. `vlm`：Flamingo 门控交叉注意力、BLIP-2 Q-Former、LLaVA 投影+指令微调、Qwen-VL 高分辨率/定位、原生多模态（Gemini 1.5/GPT-4o）。
4. `audio`：Whisper 弱监督 ASR、AudioLM/VALL-E/Voicebox/CosyVoice 离散/连续 token、音频 LLM、Moshi 全双工、实时语音。
5. `video`：VideoMAE、长视频 VLM、3D 时空扩散/VDM/CogVideoX、离散视频 token、Sora 时空 patch、VBench 评估。
6. `generation`：DDPM、LDM、DiT/MMDiT、流匹配/Rectified Flow、CFG、蒸馏/少步采样。
7. `unified`：Chameleon/Emu3 离散早期融合、Janus 解耦编码、Show-o/Transfusion AR+扩散、NExT-GPT/Unified-IO 2 模块化任意到任意。
8. `embodied`：VLA（RT-1/2、OpenVLA、Octo、π0）、机器人数据、动作 token/流匹配、端侧模型（Phi-3、MiniCPM-V、SmolVLM）。
9. `eval`：MMBench/MMMU 综合、POPE/语言幻觉/HallusionBench 诊断、人口偏差、MM-SafetyBench、裁判偏差与污染。

审计认为九主题覆盖完整；需要强调边界：扩散/流的数学推导属于 `fnd.dl.diffusion`，本方向讲多模态生成架构、条件化与规模化；语言扩散在 `core.arch.diffusion`；语音/视频 tokenization 的表示细节在本方向，文本 BPE 在 `core.token`；VLA/具身与世界模型与 `agt.found.*` 有交叉，本方向侧重多模态感知—动作模型，不展开 Agent 规划/工具协议。未发现必须新增的独立主题，但“世界模型”可与 `agt.found.world` 明确互链。

## 2. 易错表述与核对要点

- **对比学习损失**：CLIP 是双向 InfoNCE（对称交叉熵），SigLIP 是成对 sigmoid loss（非 softmax 归一化）；两者都学共享嵌入，但梯度/负样本耦合不同。不要把 SigLIP 简单写成“换了个温度”。
- **VLM 架构**：Flamingo 门控交叉注意力保持冻结语言模型；BLIP-2 用 Q-Former 查询；LLaVA 用线性/MLP 投影把视觉 token 接到 LLM；Qwen-VL 的 M-RoPE/动态分辨率属于具体方案。不同架构的“视觉 token 数—分辨率—算力”权衡不可混谈。
- **扩散/流**：DDPM 的简化目标是无时间权重的噪声 MSE，与原始 ELBO 的加权目标不同；flow matching/rectified flow 学速度场/概率路径，不是“扩散的采样加速器”；CFG 是条件/无条件预测的外推，会牺牲多样性。DiT 用 adaLN/交叉注意力条件化；LDM 依赖自编码压缩潜空间，重构质量限制生成上限。
- **视频生成**：时空 patch、3D VAE、时间注意力/分解注意力各有成本；Sora 技术报告只说明时空潜变量 patch 与扩散 Transformer，未公开训练数据/全部细节，不能把其展示结果当开放复现。
- **音频**：Whisper 是弱监督 ASR 编码器—解码器（非流式默认）；AudioLM/VALL-E 将音频离散为语义/声学 token，Moshi 以双流（语义+声学）实现全双工；实时延迟与轮次控制涉及系统，不只是模型大小。
- **统一模型与任意到任意**：离散 token 早期融合 vs 解耦视觉编码 vs AR+扩散 vs 模块化管线各有能力/接口代价；“理解与生成统一”不等于同一目标函数对所有模态最优。
- **具身/VLA**：动作空间（离散 bin、连续 token、flow matching）、机器人数据异构、观测历史、控制频率与安全约束决定成败；OpenVLA/π0 等的报告数字依赖平台/任务，不能直接泛化为通用操作能力。
- **评估**：视觉幻觉、语言先验、标签/文化偏差与对抗鲁棒性需分解指标；LLM-as-judge/VLM 裁判与人类偏好可能不一致；生成模型 FID/CLIPScore 不等于感知质量/忠实度/安全。

## 3. 2024–2026 来源与前沿

- 视觉编码/VLM：`siglip2-2025`（多语言/定位/稠密特征，预印本）、`qwen2vl-2024`（动态分辨率、M-RoPE，技术报告）、`gemini15-2024`（百万 token 多模态，技术报告）、`qwen25omni-2025`（文本/图像/音频/视频任意输入+流式语音，技术报告）、`gemma3-2025`。
- 音频/视频/生成：`moshi-2024`（全双工语音，预印本）、`cogvideox-2024`（3D VAE+专家 Transformer，预印本）、`sora-2024`（工程报告，技术细节有限）、`sd3-2024`（MMDiT+rectified flow，ICML/会议）、`vjepa2-2025`（视频自监督表征与规划，预印本）。
- 统一模型：`chameleon-2024`（混合模态早期融合，预印本）、`emu3-2024`（统一下一 token 预测，预印本）、`janus-2024`（解耦视觉编码，会议）、`transfusion-2024`（AR+扩散混合，预印本）。
- 具身/端侧：`openvla-2024`（开源 VLA，会议）、`pi0-2024`（VLM+flow matching 动作专家，预印本）、`gemini-robotics-2025`（技术报告/预印本）、`minicpmv-2024`（端侧多模态，技术报告）。
- 评估/理论：`easyarc-2025`（视觉推理诊断，预印本）、`mirafzali-2026-diffusion-survey`、`unified-diffusion-view-2026`（扩散/score/流的测度论统一，2026 预印本综述/论文）。

证据状态：本方向技术报告与预印本占多数，且训练数据/算力/评测细节披露不一。正文需标注“技术报告/预印本/同行评议”，区分模型展示与受控评测，并指出多模态数据许可、隐私与安全风险。

## 4. 写作与审读提示

- 每个单元至少一个可复算例子：ViT patch 数/序列长度与 token 数、InfoNCE/SigLIP 梯度、VLM 投影维度/token 预算、音频 token 率/延迟、视频时空 token 数、扩散采样步数/噪声日程、流匹配速度场、统一模型因子化/动作空间或评估混淆矩阵；配 ≥2 表格、≥3 误区、3–5 自测。
- 数学符号与目标要准确：对比损失的温度与归一化方向、扩散 ELBO/简化损失、flow matching 条件流、CFG 公式 $\tilde\epsilon=\epsilon_\varnothing+s(\epsilon_c-\epsilon_\varnothing)$（或速度/score 等价形式）、VLA 动作流匹配损失；不要混用。
- 模型家族/配置数字（Qwen2-VL、SigLIP 2、Mochi/Moshi、CogVideoX、OpenVLA、π0 等）须带来源与条件；不把技术报告的展示/最佳结果写成通用能力。
- 岗位路径：多模态工程师、具身智能工程师、AI Infra/推理（视觉 token/KV/视频成本）、评估与安全（多模态幻觉/偏差/安全）、Agent（工具+视觉/语音交互）；与 `sys.inf.*`、`agt.found.*`、`ev.safe.*` 交叉链接，不重复系统/Agent 协议正文。

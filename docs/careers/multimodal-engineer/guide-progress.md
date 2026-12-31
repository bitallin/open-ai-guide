# 多模态算法工程师指南 · 建设进度与一致性记录

- 开始：2026-12-30
- 目标：10 篇 / 25 章 / 98 页；57/57 能力、100/100 职业主题、36/36 面试题、10/10 研究前沿覆盖。
- 机器规格：`guide-spec.json`；写作简报：`guide-brief.md`；课程设计：`guide-plan.md`。

## 1. 阶段与状态

| 阶段 | 内容 | 状态 |
| --- | --- | --- |
| S1 | 逆向设计、页面规格、覆盖校验（57/100/36/10） | 完成 |
| S2 | 注册 books.json、guide-report 配置、package.json 脚本 | 完成 |
| S3 | 第 1 篇 5 页（样例页，lint 通过） | 完成 |
| S4 | 第 2–3 篇（24 页） | 完成 |
| S5 | 第 4–5 篇（21 页） | 完成 |
| S6 | 第 6–7 篇（21 页） | 完成 |
| S7 | 第 8–10 篇（27 页） | 完成 |
| S8 | 全书 lint、guide-report、check、build、tests、browser | 完成 |
| S9 | 覆盖报告、最终报告、设计文档与 README 更新 | 完成 |
| S10 | 四视角全书审校与修复 | 完成 |

## 2. 分页写作批次（全部完成）

| 批次 | 篇 | 页面 |
| --- | --- | --- |
| A1 | foundations | linear-algebra-and-representation-geometry; probability-statistics-and-evaluation-inference; information-theory-contrastive-and-generative |
| A2 | foundations | optimization-training-dynamics-and-stability; generalization-shift-and-robustness; measurement-statistics-and-experiment-basics |
| A3 | foundations | image-video-audio-signal-foundations; diffusion-and-flow-foundations; compute-memory-and-parallelism-foundations |
| A4 | theory | vision-backbones-and-self-supervised-representation; resolution-position-encoding-and-token-budget; visual-token-compression-and-efficiency; speech-audio-representation-and-neural-codecs |
| B1 | theory | video-spatiotemporal-representation; connectors-and-multimodal-fusion-architectures; modality-gap-shared-and-disentangled-representations; contrastive-alignment-clip-siglip-and-infonce |
| B2 | theory | generative-alignment-captioning-and-description; alignment-data-noise-scale-and-compositionality; multimodal-data-collection-filtering-and-dedup; synthetic-captions-interleaved-data-and-mixture |
| B3 | theory | data-quality-attribution-and-licensing; multimodal-pretraining-objectives-and-stages; multimodal-scaling-stability-and-modality-imbalance; vlm-architecture-connectors-and-freezing |
| B4 | techniques | visual-instruction-tuning-and-training-stages; high-resolution-ocr-documents-and-charts; video-understanding-and-long-video-reasoning; spatial-3d-and-embodied-scene-understanding |
| B5 | techniques | vlm-hallucination-and-visual-faithfulness; multimodal-chain-of-thought-visual-search-and-tools; visual-reasoning-rlvr-rewards-and-blind-diagnostics; vlm-rl-and-visual-grounding; multimodal-posttraining-evaluation-and-regression |
| C1 | generation | diffusion-flow-matching-and-dit-objectives; conditional-control-editing-and-personalization; autoregressive-discrete-token-and-hybrid-generation |
| C2 | generation | video-generation-long-horizon-and-controllability; speech-and-audio-generation-full-duplex; world-models-interactive-generation-and-3d-simulation; audiovisual-generation-synchronization-and-evaluation |
| C3 | generation | unified-any-to-any-models; generation-model-rl-preference-and-reward-hacking; generation-quality-human-preference-and-judge-calibration; generation-diversity-controllability-and-safety |
| D1 | evaluation | multimodal-benchmarks-construct-validity-and-statistics; multimodal-eval-contamination-leakage-and-reproducibility; multimodal-judges-human-eval-and-agreement |
| D2 | evaluation | multimodal-safety-jailbreak-and-visual-prompt-injection; multimodal-red-teaming-and-threat-modeling; bias-fairness-privacy-and-provenance |
| D3 | evaluation | multimodal-safety-alignment-and-guardrails; multimodal-governance-model-cards-and-release; vertical-domain-multimodal-and-content-safety; content-provenance-watermarking-and-detection |
| E1 | systems | multimodal-data-pipeline-engineering; synthetic-data-flywheel-and-data-selection; multimodal-distributed-training-and-memory; multimodal-long-context-and-variable-resolution-training |
| E2 | systems | visual-token-budget-and-inference-efficiency; multimodal-serving-epd-caching-and-quantization; speculative-and-parallel-decoding-for-multimodal; edge-and-on-device-multimodal |
| E3 | systems | multimodal-serving-slos-and-capacity-planning; multimodal-observability-and-failure-analysis; multimodal-compute-budget-and-cost-modeling |
| F1 | advanced | vla-and-robotic-multimodal; generative-action-policies-diffusion-and-flow; sim2real-and-embodied-data; realtime-voice-and-full-duplex-agents |
| F2 | advanced | multimodal-agents-and-computer-use; multimodal-retrieval-document-and-rag; multimodal-tool-use-and-planning |
| F3 | advanced | 3d-spatial-intelligence-and-multiview; multimodal-vertical-domains-medical-automotive-and-education; multimodal-embodied-evaluation-and-safety |
| G1 | frontier | frontier-map; frontier-native-omni-unified; frontier-visual-reasoning-rl; frontier-long-video-and-world-models |
| G2 | frontier | frontier-multimodal-agents-computer-use; frontier-data-recipe-synthetic; frontier-visual-token-compression-epd |
| G3 | frontier | frontier-multimodal-safety-injection; frontier-realtime-voice; frontier-embodied-vla-and-eval-metascience |
| H1 | interview | interview-map; interview-foundations-and-derivations; interview-principles-and-scenarios; interview-system-design-and-followups |
| H2 | interview | capstone-challenges; career-growth; multimodal-writing-and-communication |

## 3. 术语、符号与事实约定（已执行）

- 贯穿实体：Vela Lab；Prism（数据平台）、Aperture（评估系统）、Relay（推理服务）；Vela-M1 → Vela-M2 → Vela-M-Omni；Mosaic（生成）、Echo（实时语音）、Vela-VLA（具身）。
- 符号：$N_v$ 视觉 token 数；$\Delta_{vis}$ 视觉依赖度；$\tau$ 温度；$B$ 批大小；$\beta$ KL 系数；$G$ 组大小；$\epsilon$ 裁剪；$s$ 引导系数；$t$ 时间步；$\bar\alpha_t$ 噪声累积系数。
- 统计口径：配对 McNemar / 配对 bootstrap；Holm/BH 多重比较；Wilson 区间；效应量 + 置信区间。
- 流程：MV1–MV6 六步闭环；六类面试题 F/P/D/S/SD/FU；六个综合挑战 C1–C6 对应 PB1–PB6。
- 证据分层：经典理论 / 行业主流 / 前沿试点 / 观察项；2025–2026 预印本明确标注。
- 所有外部链接均来自 `src/data/knowledge/sources.json` 或 guide-brief 已核验清单；不编造来源与数字。
- 模型版本统一为 Vela-M1 / Vela-M2 / Vela-M-Omni（审校中把 Vela-M2.x 的混用统一）。

## 4. 验收记录

- `node scripts/guide-report.mjs --role multimodal-engineer --strict --write`：98 页、199,445 汉字（平均 2,035；约 800 分钟）；57/57 能力、100/100 主题、36/36 面试题、10/10 前沿；issues 0、warnings 0。
- `GUIDE_ROLE=multimodal-engineer node scripts/guide-page-lint.mjs --all`：98/98 通过。
- `npm run guide:check`：21/21 通过。
- `npm run check`：0 errors / 0 warnings（346 files、49 hints）。
- `npm run build`：成功，2,381 个 HTML，Pagefind 完成。
- `npm test`：171/171 通过。
- `CHROMIUM_PATH=... npm run test:browser`：`browser checks passed`。
- 审校修复：2 处算例算术（数据污染示例、误拒成本反转点）；5 处模糊页码引用；4 页引号样式统一；Vela-M2.x 版本命名统一；补 EPD 释义；补 Quote/Callout/Tip 组件；压缩 frontier-map 至 2,099 字并消除超长警告。详见 `guide-final-report.md`。

## 5. 87 端口部署记录

- 部署时间：2026-12-31。旧站备份 `output/lan/previous-1798683255`，新站从 `dist/` 同步至 `output/lan/public/`，重启 `python3 -I output/lan/server.py`（`nobody`，PID 32643，PID 写入 `output/lan/server.pid`）。
- 抽查：`/guides/multimodal-engineer/` 200 且含“10 篇 · 25 章 · 98 页”；98/98 页面 HTTP 200；`/catalog.json` 含 `guide.multimodal-engineer`（`pages: 98`）与 98 条页面条目；未知路径 404；首页、`/guides/`、其余已上线指南与 `/careers/` 均 200。

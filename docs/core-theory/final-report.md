# 「大语言模型核心」领域理论体系建设 · 最终报告

完成日期：2026-12-24 · 范围：`core` 领域全部 7 个方向、61 个主题、251 个知识单元、7 个方向页、61 个主题页与 1 个领域页（共 320 个内容条目）。

## 1. 建成内容与覆盖

| 层级 | 数量 | 状态 |
| --- | ---: | --- |
| 领域导论（`src/content/handbook/core.md`） | 1 | 完成 |
| 方向导论（`core/*.md`） | 7 | 完成 |
| 主题导论（`core/*/*.md`） | 61 | 完成 |
| 知识单元（`core/*/*/*.md`） | 251 | 完成 |
| 内容合计（非空白字符） | 4,115,071 | 结构门 0 problems |

七个方向及规模：`core.arch` 8 主题/34 单元、`core.token` 5/21、`core.pretrain` 13/56、`core.posttrain` 8/32、`core.rl` 10/40、`core.reasoning` 8/32、`core.mm` 9/36。所有单元覆盖要求的知识要素：问题动机与学习目标、先修与直觉、严格定义/符号/假设、完整推导或机制、算法/伪代码与复杂度、手算示例、变体/比较/权衡表、成立条件/反例/误区/局限、2024+ 前沿与开放问题、自测/面试追问（附要点）、参考资料与边界检查；所有主题页包含知识树、演进位置、先修关联、学习路线、学习成果、前沿与阅读顺序；方向页覆盖六块结构（知识树、演进、先修、路线、成果、前沿）；领域页覆盖范围、七方向分工、学习路线、成果与研究前沿。

## 2. 知识树与六维数据建设

- **新增主题**：`core.arch.diffusion`（4 单元），补齐离散扩散语言模型这一重要新分支：掩码/离散扩散过程与训练目标、参数化与似然界、并行解码/重掩码/块扩散、规模化与系统开放问题；来源新增并核验 `d3pm-2021`、`sedd-2024`、`mdlm-2024`、`llada-2025`、`bd3lm-2025`、`mercury-2025`。
- **六维贯通**：`src/data/knowledge/domains/core.json` 中全部 61 个主题补齐 `status: published`、`outcomes`（能力—标准）、`frontier`（年份/类型/摘要/来源）与先修/相关/来源字段；7 个方向补齐 `outcomes`/`frontier`，与 `storylines.json` 九阶段演进、`paths.json` 岗位路径、`sources.json`（1,029 条，其中 2024+ 403 条）联动；`docs/design/10-knowledge-system.md` 经 `npm run docs:sync` 同步。知识数据校验无悬空引用、无先修环、全部主题被岗位路径覆盖。
- **内容审计**：`output/core-theory-report.json` 显示 320/320 条目通过、`issues: 0`；`output/core-audit.json` 显示 251 单元、`issues: 0`、`warnings: 0`；单元长度 min 6,769 / median 14,942 / p90 20,503 / max 27,905 非空白字符。

## 3. 重要新增研究与前沿覆盖

- **离散扩散语言模型**：D3PM/SEDD/MDLM/LLaDA/Block Diffusion/Mercury 的掩码扩散、比率估计、似然界、块扩散插值与并行去噪系统。
- **长上下文与高效架构**：MLA/GQA/FlashAttention/稀疏与滑窗/SSM/Mamba-2/Jamba、KV cache 成本与 KV 量化/分页/IO 感知内核。
- **缩放、数据与训练**：Kaplan/Chinchilla 之外的数据受限、重复训练/合成数据、推理感知缩放（inference-optimal）、精度缩放、数据混合律、mid-training、模型报告审计。
- **后训练与偏好优化**：RLHF/RLAIF、DPO 家族与在线/自博弈变体（SimPO/ORPO/KTO/SPO）、PEFT/量化/蒸馏、对齐理论/可扩展监督/宪法式对齐、行为安全与能力回退评估。
- **强化学习与 LLM RL**：GRPO、DAPO、Dr. GRPO、GSPO、Flat-RLVR、Group DRO RL、RLVR 动力学与 pass@k 覆盖争议、Agentic RL（Search-R1/ReTool）、信用分配/多轮/长程、稳定性与奖励失配理论。
- **推理与 Test-Time Scaling**：CoT/搜索/自洽、ORM/PRM 与人/自动过程监督、STaR/RFT、R1-Zero/Kimi k1.5、TTS 两条轴与预算分配、过度思考/高效推理、验证器/自我修正与 CriticGPT、忠实性/组合深度/监控、PoT/ReAct/ToRA/工具安全。
- **多模态与具身**：ViT/动态分辨率/寄存器/视觉 token 预算、CLIP/ALIGN/SigLIP/SigLIP 2、Flamingo/BLIP-2/LLaVA/Qwen2-VL/Gemini 1.5/GPT-4o、Whisper/VALL-E/Moshi/Qwen2.5-Omni、视频扩散/Sora/VBench、DDPM/LDM/DiT/MMDiT/流匹配、统一多模态（Chameleon/Emu3/Janus/Transfusion/NExT-GPT/Unified-IO 2）、VLA（RT-1/RT-2/OpenVLA/Octo/π0/Gemini Robotics）、多模态评估/幻觉/偏差/安全。

## 4. QA 证据（真实执行结果）

- `node scripts/theory-report.mjs --domain core --strict`：320/320 条目（domain 1、branches 7/7、topics 61/61、units 251/251），`issues: 0`，`problems: []`，`statusMismatch: []`，`totalChars: 4,115,071`。
- `node scripts/core-audit.mjs --write`：`units: 251`、`issues: 0`、`warnings: 0`。
- `npm run check`：0 errors、0 warnings（15 个既有未使用导入 hints）。
- `npm run build`：736 个页面构建成功，Pagefind 搜索索引建立成功。
- `npm test`：21 tests / 21 pass / 0 fail（知识数据、先修图、故事线、路径覆盖、来源可追溯、中文检索 Hit@3、全站内部链接/资源/锚点、Pagefind、legacy URL、实践实验等）；测试脚本已为全量内容增加 `--max-old-space-size=8192` 以避免 catalog 测试解析 736 个 HTML 时默认堆 OOM。
- `npm run test:browser`：`browser checks passed`（本机通过 `CHROMIUM_PATH` 指定已有 Chromium；覆盖首页、知识地图、方向/主题/单元、core 领域页导航、故事线、路径、资源、覆盖页与 axe 可访问性）。
- 核心成品扫描（321 个 HTML）：`badH1=0`、`katexErr=0`、`rawMath=0`。
- 详细问题与修复记录、方向级复核与缺口见 `docs/core-theory/qa-log.md`；调研与缺口分析见 `docs/core-theory/research-log.md` 与 `docs/core-theory/research/*.md`；覆盖矩阵见 `docs/core-theory/coverage.md`。

## 5. 真实剩余缺口

1. **外部专家逐单元复算**：尚未组织外部领域专家对全部 251 个单元逐段核对推导、手算与引用原文；已完成全部自动化结构/引用/渲染门禁和高风险/新主题抽读。部分预印本/2025–2026 技术报告的结论可能随版本更新而变化。
2. **浏览器覆盖范围**：浏览器测试覆盖代表性页面与 axe 检查，未对 320 个 core 页面做逐页视觉回归或移动端矩阵截图。
3. **文风与术语统一**：并行编写/修复留下少量风格差异与可能的表达冗余，后续可做人工润色；当前结构完整、公式可渲染、链接有效、来源可追溯。
4. **站点数据规模带来的测试内存**：`npm test` 的 catalog 测试需 8GB 堆；若在低内存环境运行，可进一步重构测试为流式/懒加载 HTML 解析以降低峰值内存。

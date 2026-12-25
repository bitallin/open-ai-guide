# 「大语言模型核心」调研记录（Research Log）

调研日期：2026-12-24 · 覆盖：`core` 全部 7 个方向、61 个主题、251 个知识单元（含新增主题） · 来源库：`src/data/knowledge/sources.json`（1029 条，2024+ 约 400 条）

## 方法与证据边界

- 先审查知识树（`domains/core.json`）的主题/单元/先修/来源绑定，再按方向阅读 `sources.json` 中的原始论文、综述、课程、教材、技术报告与官方文档元数据；核对 `output/source-verification.json` 中对 arXiv 标题/编号、出版页/官方页的自动核验记录（主体为 2026-12-23 核验，新增离散扩散来源于 2026-12-24 经 arXiv API 核对）。
- 本轮新增/复核的前沿来源覆盖 2024–2026：离散扩散语言模型（D3PM、SEDD、MDLM、LLaDA、Block Diffusion、Mercury）、长上下文 KV 缓存 SoK（2026）、GQA/MLA 与 Llama 3/Qwen3/DeepSeek-V3 技术报告、数据受限/混合律/推理感知缩放、RLVR/GRPO 家族与 Agentic RL、长 CoT/TTS/验证器/工具增强、SigLIP 2/Qwen2-VL/Qwen2.5-Omni/Moshi/CogVideoX/OpenVLA/π0 等。
- 证据分级：教材/多篇复现为成熟共识；模型报告中的最佳结果、预印本单组结果与 2026 新预印本只作为条件化证据，正文明确标注“预印本/技术报告/同行评议/会议”。不引用未入 `sources.json` 的论文；新增来源均经标题/编号核对后写入。
- 统计口径：token 数、参数与 FLOPs 的例算须在正文写清假设；不同模型/分词器/硬件的数字不直接横比。

## 发现的结构性问题与修订

1. **新增方向内主题 `core.arch.diffusion`（4 单元）**：原目录只把生成扩散放在 `core.mm.generation` 与连续扩散放在 `fnd.dl.diffusion`，缺少离散语言扩散的建模、目标、并行解码与规模化主线。新增“离散扩散、掩码过程与训练目标”“训练目标、参数化与似然界”“并行解码、重掩码与块扩散”“规模化、系统与开放问题”，并在 `storylines.core.arch` 增加并行路线与开放问题，关联到研究员/推理岗位路径。来源新增 `d3pm-2021`、`sedd-2024`、`mdlm-2024`、`llada-2025`、`bd3lm-2025`、`mercury-2025`。
2. **六维字段补齐**：原 `core.json` 无主题 `outcomes`/`frontier`（方向亦需补充）；已按每个已完成模块补充能力—标准与代表前沿（含证据类型/来源），并在分支页/领域页补全。所有主题状态在正文通过后改为 `published`。
3. **表述纠偏**：RoPE 相对性限定于旋转位置部分、非整个注意力平移不变；Pre-LN/Post-LN 与 DeepNorm 的稳定性依赖初始化/缩放条件；RMSNorm 不是 LayerNorm 的简单近似；MoE 总参/激活/容量因子/并行口径分开；GQA/MLA 与 KV 缓存关系；数据缩放中 Kaplan/Chinchilla/推理成本与 MoE 的差异；KTO/DPO 的离线偏好假设；RLVR pass@k 与 maj@k 的覆盖/选择区别；VLM/扩散/视频技术报告的展示结果不泛化。
4. **来源准确性**：修正 `kv-cache-memory-wall-2026` 等 ID 拼写；新增离散扩散来源均已核对 arXiv 标题；`sources.json` 与正文 source 链接通过 `scripts/theory-report.mjs` 校验。

## 分方向调研文件

- [core.arch](research/core.arch.md)：架构 8 主题 34 单元；新增扩散语言模型、长上下文 KV/稀疏/SSM 边界、家族报告口径。
- [core.token](research/core.token.md)：分词算法、词表/多语言、嵌入/输出头、评估、表示几何与可解释性。
- [core.pretrain](research/core.pretrain.md)：目标、数据来源/质量/去重、配比、缩放、优化、批次、合成、mid-training、评估与报告。
- [core.posttrain](research/core.posttrain.md)：SFT、奖励模型、RLHF/RLAIF、DPO 家族、PEFT/蒸馏、对齐理论、安全行为与评估。
- [core.rl](research/core.rl.md)：经典 RL、策略梯度、离线 RL、LLM RL、RLVR、策略优化家族、信用分配、Agentic RL 与理论。
- [core.reasoning](research/core.reasoning.md)：CoT、搜索/自洽、过程监督、推理 RL、TTS、验证器、自我修正、忠实性边界、工具增强。
- [core.mm](research/core.mm.md)：视觉编码、对比对齐、VLM、音频、视频、扩散/流生成、统一多模态、具身与多模态评估。

## 写作与验收约定

- 单元：≥6000 非空白字符、≥1200 汉字（实际完成多在 9k–20k 非空白字符）；≥5 公式环境、≥2 表格、1 个 fenced `text` 伪代码、≥2 站内链接、≥2 source 链接（实际多 7–20 个）；完整问题动机、定义/假设、推导、手算示例、比较、误区/反例、2024+ 前沿、3–5 自测题/答案、来源与覆盖边界。
- 主题：3000–5000 非空白字符（实际 3.4k–6.4k），说明模块问题、四/五单元分工、演进位置、先修/岗位路线、学习成果、前沿开放问题、阅读顺序；不复制单元正文。
- 自动化结构门：`node scripts/theory-report.mjs --domain core --strict`；内容审计：`node scripts/core-audit.mjs --write`（检查最近来源、占位语、链接 target、跨单元重复、H1/表格公式管道等）。人工/独立审读与修订记录见 `qa-log.md`。

## 最终 QA 复核与修订补记（2026-12-24）

- 全量完成 `theory-report --strict`：320/320 条目、0 problems、0 statusMismatch；`core-audit`：251 units、0 issues、0 warnings。
- 修复显示公式渲染：统一 `$$` 定界符为独立行，修复含 `&` 多行公式的 `aligned` 包裹、`\tag` 显示模式、`\text{##}` 的 `#` 转义、VLM frontier 的双重反斜杠、`circuits.md` 缺失数学定界符；321 个 core 成品页扫描 `katex-error=0`、`rawMath=0`、`badH1=0`。
- 补齐 2024+ 相关来源到 27 个旧单元及新生成单元；修复跨域/层级链接与标题一致性；补齐全部 24 个原待建主题的六维数据；校验数据 `requires`/`related`/`sources`/`frontier.sources` 全部可解析。
- 站点验证：`npm run check` 0 errors、`npm run build` 736 页成功、`npm test` 21/21 通过（test 脚本增加 8GB 堆以避免 catalog 测试解析全量 HTML OOM）、`npm run test:browser` 通过。
- 已知真实缺口：外部专家逐单元逐段复算/引用原文核对尚未完成；浏览器视觉回归未覆盖全部 320 页；并行写作留下的文风统一可继续人工润色。详见 `qa-log.md` 与 `final-report.md`。

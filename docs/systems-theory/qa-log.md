# `systems` 领域四级验收与质量记录

- 验收日期：2026-12-25
- 验收范围：`src/content/handbook/systems.md`、`systems/{hw,train,inf}.md`、31 个主题页、138 个单元页；对应 `src/data/knowledge/domains/systems.json`、`storylines.json`、`paths.json`、`sources.json`
- 验收方法：自动化门禁 + 逐主题写作自检 + 方向级独立审读（硬件/推理）+ 主 Agent 定向复核（训练，原因见下）+ 全站构建/测试/渲染扫描/浏览器测试
- 原则：页面数量、目录数量、字数、自动检查通过或构建成功只作为**必要证据**，不替代对学术准确性、推导、教学深度、边界与覆盖的人工判断。

## 1. 验收结论

**通过（带真实剩余缺口，见第 7 节）。** 31 个主题、138 个单元全部有实质正文，六个维度在领域/方向/主题三级数据中齐备，3 个方向与 1 个领域页、3 条演进主线、17 条岗位路径关联均验证一致；结构门禁、内容审计、渲染扫描、构建、单测、浏览器测试全部通过。方向级复核发现并修复了 29 处正文/数据问题（硬件 17、推理 12；训练另由主 Agent 修复 2 处数值错误 + 1 处来源年份口径）。

## 2. 四级验收记录

### 2.1 单元级（138/138）

- 每个单元均包含：问题动机、先修与直觉、定义/符号/假设、推导或机制、`text` 伪代码、手算示例、对比/变体、误区/失效边界、2024+ 前沿、自测与面试题、出处与「覆盖检查与边界」。
- `node scripts/check-systems-topic.mjs <topic>`：31/31 主题 `count: 0`、`problems: []`。单元硬门禁：≥6,000 非空白字符、≥1,200 汉字、≥5 公式环境、≥2 行表格、≥1 `text` 块、≥2 站内知识链接、≥2 `source:` 链接（含 ≥1 个 2024+ 并标注证据类型）。
- 实测长度：-unit 非空白字符 min 9,645 / p10 10,983 / median 14,046 / p90 18,942 / max 24,745（无需凑字数，全部显著高于 6,000 下限）。
- 教学构件计数：手算示例/手算小节 170 处；138/138 单元含自测与误区章节；138/138 含「覆盖检查与边界」；跨单元 28 字 shingle 重复告警 0。
- 来源：正文引用 327 个唯一 source id（全部存在于 `sources.json`），其中 258 个为 2024+、190 个为 2025+；关键数值（Llama 3、MegaScale、Megatron-LM、DeepSeek-V3、H100/B200/NVLink/TPU 规格等）均回到原始技术报告/官方页面核对口径。

### 2.2 模块/主题级（31/31）

- 每个主题页链接全部下属单元，含模块问题、单元分工表、演进位置、先修/关联/岗位路线、学习路线与成果、研究前沿、阅读顺序，且各有 1 张内联 SVG（31 张，XML 合法、`role="img"`、`title`/`desc`、纯文本 `figcaption`）。
- 主题摘要、keypoints、outcomes、frontier 与正文一致；主题级 `status` 统一为 `published`，`reviewed` 为 `2026-12-25`。
- 独立审读覆盖：
  - `sys.hw`（8 主题 / 37 单元）：独立复核 Agent 逐文件审读并复算手算，给出 17 项（阻断 4、重要 7、建议 6），全部修复并由主 Agent 二次验证（原复核 Agent 的二次确认因外部 API 限额中断）。问题集中在渲染公式损坏、Roofline batch=32 误用单序列 KV、Autocomp 描述矛盾、B200 FP4 dense/sparse 口径、7B 权重字节/occupancy 对齐/GEMM 字节多处手算错误；记录见 `reviews/sys.hw-review.md` 与文末「复核后修复验证」。
  - `sys.inf`（13 主题 / 55 单元）：独立复核 Agent 复核 60 余组公式，给出 12 项（阻断 0、重要 5、建议 7），全部修复并二次复核 12/12 通过。修复包括 decode 算术强度极限公式、连续批处理 56 条等待请求算例、容量规划平均 E2E、sleep 释放量、端侧 LoRA 字节与模型结构；另处理 AWQ/GPTQ 与 MoE 单元重复示例、厂商数字标注。记录见 `reviews/sys.inf-review.md`。
  - `sys.train`（10 主题 / 46 单元）：原独立复核 Agent 因 API 5 小时限额（HTTP 429）中断未产出报告；由主 Agent 完成定向复核（自动化门禁 + 跨页数字一致性 + 12 个单元高风险手算逐项复算 + 其余抽查），发现并修复 2 处数值错误（roofline 16,384 卡 43% MFU 工期 126→63 天；MoE 专家迁移 12.0→11.5 ms），并同步 PyTorch 稳定文档年份口径。记录见 `reviews/sys.train-review.md`（已明确标注为主 Agent 复核，非第二方独立审稿）。

### 2.3 方向级（3/3）

- 3 个方向页均覆盖六个维度（知识树、技术演进、先修图/岗位路线、学习路线、学习成果、研究前沿），链接全部主题；各含 1 张内联 SVG 知识关系图（共 3 张）。
- `node scripts/theory-report.mjs --domain systems --strict`：`expected 173 / present 173 / missing 0`，domainComplete=true，3/3 方向、31/31 主题、138/138 单元，总 issues=0。
- `node scripts/systems-audit.mjs`：issues=0，warnings=0。
- 三条演进主线（`story.sys.hw`、`story.sys.train`、`story.sys.inf`）9 个阶段节点与新增主题/单元同步，未出现悬空主题；17 条岗位路径仍覆盖全部 220 个主题（100%），先修闭包重算无误。

### 2.4 领域级（1/1）

- 领域页 `systems.md` 含领域范围、三大方向结构表、知识树 SVG、学习路线/阅读顺序、学习成果与达标方式、研究前沿与开放问题；`knowledge-report` 0 errors / 0 warnings。
- 全库数据：6 领域 / 25 方向 / 220 主题 / 942 单元；sources 1,227 条（1,177 条自动核验；584 条 2024+、362 条 2025+、144 条 2026+）；220/220 主题被至少 1 条路径覆盖。
- 渲染与构建：`npm run check` 0 errors；`npm run build` 成功（882 页，Pagefind 索引完成）；`node scripts/scan-systems-render.mjs` 扫描 173 个 systems 页面：h1Bad=0、katexBad=0、rawDollarBad=0、rawTexBad=0、bad=0。
- 测试：`npm test` 21/21 通过（含所有内部 href/资源/锚点解析、知识数据约束、路径/故事线约束、未使用来源约束）；`CHROMIUM_PATH=... npm run test:browser` 通过（浏览器/无障碍/窄屏检查）。
- `npm run docs:sync` 已同步设计文档快照。

## 3. 自动化门禁记录（最终轮）

| 命令 | 结果 |
| --- | --- |
| `node scripts/knowledge-report.mjs` | 0 errors / 0 warnings；220 主题 100% 覆盖 |
| `node scripts/theory-report.mjs --domain systems --strict` | 通过；173/173 页，issues 0 |
| `node scripts/systems-audit.mjs` | 173/173 页，issues 0，warnings 0，lengthStats 见 §2.1 |
| `node scripts/check-systems-topic.mjs <topic>` × 31 | 全部 0 problems |
| `node scripts/scan-systems-render.mjs` | 173 页，bad 0，各项 0 |
| `npm run check` | 0 errors，0 warnings（15 hints） |
| `npm run build` | 成功，882 页 |
| `npm test` | 21 pass / 0 fail |
| `npm run test:browser` | 浏览器检查通过 |

## 4. 本轮发现并修复的典型问题

- 数据/配置：`src/content.config.ts` 未放行 `sys.*` uid 导致构建失败，扩展正则；`systems-audit.mjs` 误读 `core.json` 已改读 `systems.json`；简报模板复核日期统一为 2026-12-25；`sys.hw.gpu.sm` 补绑 `hopper-bench-2024`/`hopper-blog`/`cs149-2025`。
- 术语与口径：MegaScale 为 multi-rail（原数据误写 multi-plane/rail-optimized 混用），Llama 3 为 24,576 GPU RoCE 三层 Clos 集群、405B 预训练至多 16,384 卡；B200 FP4 区分 18 PFLOPS 稀疏 / 9 PFLOPS 稠密；PyTorch stable 文档按 2026（2.16）标注。
- 正文与来源：修复 TMEM 公式 tab 破坏、Roofline batch=32 KV 口径、Autocomp 描述、7B/occupancy/GEMM/SM/nsight/hierarchy 等硬件手算错误；修复推理 decode 公式、continuous batching、容量规划、sleep 释放量、LoRA 结构、PD 单位、SGLang 换算、并行分支 KV、DeepSeek EP 通信等 12 项；修复训练 roofline 工期与 MoE 迁移时间；为 AWQ 改独立 13B 算例、MoE Kimi K2 去重；为厂商自报数字补限定并为 13 条博客来源 note 加「厂商自报性能数字，未独立复算」。
- 链接与内容规范：修复 `(source=fsdp2-tutorial)`、`(source/loongserve-2024)`、`(source/hopper-blog)` 等畸形链接；修复 `$2/GPU-h` 与 `$1,039/` 等货币美元符被 KaTeX 误解析的问题；修复 `storage.dataloading|sharding` 边界段重复；修复 `sys.inf.spec` 摘要条件化表述与「量化自投机」无来源说法。
- 研究前沿：为 8 个主题补充 2025–2026 前沿条目（spec、reliability、distributed、serving、accelerators、batching、quant、parallel）并绑定真实来源；storage outcome 与 token packing 边界对齐。

## 5. 数据与知识结构一致性

- 新增主题/单元：8 个新主题（precision、autokernel、train.moe、train.longctx、inf.kvcache、inf.reasoning、inf.moe、inf.multimodal）+ 45 个新单元，使 systems 从 23 主题/93 单元扩充到 31 主题/138 单元；来源由 1,029 增至 1,227（+198），其中大量 2024–2026 论文/官方文档。
- 先修与路径：用 `scripts/recompute-path-prereqs.mjs` 重算路径先修闭包；`ai-infra`、`inference`、`pretraining`、`rl` 等路径覆盖新增主题/单元；知识报告验证无环、无未覆盖主题、无未引用来源。
- 故事线：3 条 systems 故事线的 9 个阶段 node、正文、关联 thread 与 sources 同步更新，未出现悬空引用。

## 6. 中断与恢复记录

- 写作阶段并行子 Agent 分 7 批推进；其中 4 个主题（memory、measure、parallel、communication）因任务提示的单元 ID 与数据不一致而由原 Agent 返工修正，均以 `systems.json`/简报为准，最终单元名与数据完全一致；storage 亦修正为 `hierarchy/dataloading/sharding/caching/gds` 五单元。
- 方向复核阶段：硬件复核 Agent 的第一轮报告完成（17 项）；其二次验证以及训练复核 Agent 在 2026-12-25 因外部 API 5 小时限额（HTTP 429）中断。主 Agent 随后完成硬件修复验证、训练方向定向复核与文档记录，未因中断跳过验收。
- 构建曾因 `src/content.config.ts` uid 正则、货币 `$` 渲染、3 处畸形 `source` 链接失败，均定位修复后重新构建并通过全部测试（见 §3）。

## 7. 真实剩余缺口（不粉饰）

1. **训练方向缺少第二方独立审稿**：`sys.train` 46 个单元由主 Agent 定向复核（门禁 + 跨页一致性 + 高风险手算 + 抽查），不等同于独立外部专家逐页审阅；建议发布后补充。
2. **无外部领域专家/教材编委评审**：全部内容由 AI 子 Agent 与主 Agent 建设、复核；没有人类专家背书或正式同行评议。
3. **厂商规格与市场信息可能变化**：TPU Ironwood 4,614 TFLOPs 的精度/稀疏口径、Trillium 部分规格（32 GB/1.64/0.8 TB/s 为反推）、Trainium3「2.52 MXFP8 TFLOPs」疑为 PFLOPS、Trainium4 预告、各代 OCS 配置等在 `accelerators/tpu.md` 标注「待核验」；B200 容量存在 180 GB（DGX 折算）与 192 GB（部分公开规格）口径差异，已在文中注明。MLPerf 页面版本年份可能随季度更新。
4. **6 个 GitHub 仓库链接未完成自动核验**（DeepEP、EPLB、DeepGEMM、FlashMLA、LMCache、MLC-LLM）：本环境访问 GitHub 超时，`sources.json` 保留「链接检查超时或失败，未完成自动核验」note；正文只把它们作为开源项目引用，关键量化结论以论文/官方文档为准（例外处已注明条件）。
5. **2025–2026 预印本与厂商博客未独立复现**：如 Autocomp、KDA、CAKE、KernelOPT、DRTriton、VeriTile、Quartet、ResRound、HiFloat4、TensorBridge、MonoKV、Sluice、LoomKV、InfMem、SymbioSys、Autellix、SamePath、PRISM 等，以及 SGLang/vLLM/NVIDIA 官方博客的吞吐与成本数字（如 Kimi K2 的 224k/288k tok/s、$0.21/M）。正文多以条件化表述与「厂商自报，未独立复算」标注，但不能替代第三方复现或会议正式评审。
6. **无真实集群实测**：所有性能、带宽、故障与能耗数值来自公开规格/论文与手算复核，未在 H100/B200/TPU 真实集群上测量；采购或容量承诺前需现场基准。
7. **未覆盖的外部资源**：`mlperf-power`、`mxfp4-spec`、Trillium 官方博客在写作时不可达（403/404）并已标注；`sglang-rfork-blog` 等少数候选来源未入库，只在正文作方向性说明。
8. **工程实践未覆盖**（符合任务边界）：不包含环境搭建、可运行代码、Demo 与实验复现；正文仅保留理论推导、手算与伪代码。
9. **浏览器测试的覆盖范围**：`test:browser` 通过项目现有浏览器/无障碍/窄屏检查，未做人工逐页视觉审阅与全部 173 页截图回归（自动化扫描已覆盖渲染错误与结构问题）。

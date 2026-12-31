# 对齐与可解释性研究员岗位指南 · 建设进度

- 更新：2026-12-31
- 状态：**已完成**（10 篇 / 28 章 / 100 页；57/57 能力、45/45 主题、36/36 面试题、10/10 前沿；自动验收与四视角审校通过）
- 目标：在既有职业模型（`src/data/careers/alignment-*.json`）之上，交付一本从入门到专家的完整在线技术书。

## 阶段记录

| 阶段 | 状态 | 说明 |
| --- | --- | --- |
| 调研与职业模型 | 已完成（2026-12-27 既有资产） | 30 条 A 级岗位证据、57 能力、45 主题、36 面试题、10 前沿 |
| 课程设计与三份文档 | 已完成 | `guide-plan.md`、`guide-brief.md`、`guide-progress.md`；逆向设计 10 篇 28 章 100 页 |
| 清单与公共配置 | 已完成 | `books.json` 第 14 本书；`guide-report.mjs` config；`package.json` scripts；SVG 课程地图 |
| 第 1 篇（5 页） | 已完成 | 岗位定义、一天、演进主线、第一性原理、阅读地图 |
| 第 2 篇（10 页） | 已完成 | 可证伪问题、构念、因果识别、对照、功效、自助法、多重比较、预注册、外推、台账、科研诚信 |
| 第 3 篇（11 页） | 已完成 | 内外对齐、意图形式化、规范不确定、Goodhart、mesa-optimization、目标泛化、偏好聚合、谄媚/权力/欺骗、对齐伪装、证据边界、可修正性 |
| 第 4 篇（11 页） | 已完成 | 偏好数据、Bradley–Terry、RLHF 推导、DPO 推导、宪法/RLAIF、奖励评估、过程奖励、行为控制、窄微调、训练压力、隐藏信号 |
| 第 5 篇（10 页） | 已完成 | 可扩展监督、弱到强、辩论/IDA、监督实验、弱裁判、验证与选择、证据边界、监督器校准、监控对抗、PPV 基础设施 |
| 第 6 篇（11 页） | 已完成 | 线性表示、探针、TCAV、Logit/Tuned Lens、忠实性、注意力/显著性、解释基准、激活修补、必要/充分、转向、证据阶梯 |
| 第 7 篇（11 页） | 已完成 | 叠加、SAE、转码器/跨编码器、SAE 评估、归纳头/事实回忆、归因图、模型差分、自动可解释性、内省、机制安全案例、隐藏目标审计 |
| 第 8 篇（11 页） | 已完成 | 评估感知/沙袋、情境内谋划、共谋审计、欺骗评估、抗欺骗训练、CoT 可监控性、欺骗探针、AI Control、协议、破坏评估、人机预算 |
| 第 9 篇（7 页） | 已完成 | 双重用途、文献批判、研究品味、证据到安全案例、治理边界、跨团队协作、前沿跟踪 |
| 第 10 篇（13 页） | 已完成 | 前沿地图 + 5 组专题；4 页面试；2 个综合挑战；成长与沟通 |
| 组件与阅读体验 | 已完成 | 每页 1 Insight、Warning、Reflection、Exercise、FurtherReading；全书含 Mermaid、代码、表格、公式、Compare、Term、AtomRef、Figure、Quote、Disclosure、Note、Tip |
| 集成与测试 | 已完成 | guide-report、npm scripts、SVG、README/设计文档、Guide 测试、catalog 与浏览器检查 |
| 全书审校与验收 | 已完成 | 四视角审校、数值复算、92 个链接核验、构建/测试、浏览器/axe、最终报告 |

## 一致性与审校记录

- 贯穿案例：Kestrel Labs；模型 Kestrel-2（9B / 32 层 / d=4096）与 Prism 小模型族（12M / 85M / 410M / 1.3B）；工具链 PrismScope；Tidewater（600 情境 × 3 线索 = 1,800 episodes）；Project Lantern；Fieldnote；Alignment Review Panel（ARP）。
- 统一数字：240 个配对情境；训练线索 78% vs 部署线索 52%；PPV 基率 2% → 26.9%、0.2% → 3.5%；SAE d=512、d_sae=16,384、L0=48、CE 恢复 0.78；探针 AUC 0.92 → 反事实 0.63；功效每组 86/175/200；20 次检验 FWER 64.2%；PGR 算例 0.60；控制协议 10 次尝试、审计 10%、识别 80% → 至少一次发现 56.6%。
- 每页：1 个 Insight、≥3 个 H2、≥1 个 Warning/Compare、Reflection、Exercise、FurtherReading；正文 1,157–2,546 汉字，平均约 1,552；数据与公式已按页复核，教学设定均在文中标注。
- 公式与语言：公式中无中文；小于号使用 `\lt`/`&lt;`；金额未使用裸 `$`；正文无 TODO/TBD。
- 外部链接：来自 `sources.json` 的原始论文、官方文档与期刊；预印本在正文中标注“预印本”；链接核验结果见 `guide-final-report.md`。

## 最终验收记录（2026-12-31）

- 单页 lint：`GUIDE_ROLE=alignment-researcher node scripts/guide-page-lint.mjs --all`，100/100 通过。
- 结构/覆盖报告：`node scripts/guide-report.mjs --role alignment-researcher --strict --write`，10 篇 / 28 章 / 100 页、155,194 汉字、平均 1,552、约 519 分钟；57/57 能力、45/45 主题、36/36 面试题、10/10 前沿；问题 0、提示 0。
- 类型/内容检查：`npm run check`，346 files，0 errors / 0 warnings / 49 hints。
- 全站构建：`npm run build`，2,859 页，Complete；Guide 与文章页 KaTeX 错误 0。
- 测试：`npm test` 181/181 通过；`node --test tests/guides.test.mjs` 31/31 通过。
- 浏览器/无障碍：`CHROMIUM_PATH=… npm run test:browser`，exit 0，`browser checks passed`；覆盖对齐 Guide 落地页、文章页、Figure、Mermaid、收藏/继续阅读、320px 与 axe。
- 外部链接：92 个唯一 URL 批量核验，91 个返回 2xx/3xx；1 个 ACM DOI 返回 403（反爬，DOI 有效）。
- 最终报告：[guide-final-report.md](guide-final-report.md)。

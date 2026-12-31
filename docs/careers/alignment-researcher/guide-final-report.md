# 对齐与可解释性研究员岗位指南 · 验收报告

- 完成日期：2026-12-31
- 状态：**已完成**（10 篇 / 28 章 / 100 页）
- 入口：`/guides/alignment-researcher/`；参考手册：`/careers/alignment-researcher/`；路径：`/paths/alignment-research/`
- 依据：`docs/design/31-alignment-researcher-career-guide.md`、`docs/design/34-guide-system.md`、`src/data/careers/alignment-*.json` 与 `src/data/knowledge/`

## 1. 交付总览

| 维度 | 交付 | 规模 / 结果 |
| --- | --- | --- |
| 正文 | `src/content/guides/alignment-researcher/*.mdx` | 10 篇 / 28 章 / 100 页；155,194 个汉字；约 519 分钟阅读 |
| 课程设计 | `guide-plan.md` | 逆向教学设计、能力阶段映射、逐页清单、验收约定 |
| 创作简报 | `guide-brief.md` | Kestrel / Project Lantern 贯穿案例、统一数字、术语与来源原则 |
| 清单与导航 | `books.json`；`guide-report.mjs`；`package.json` | 第 14 本书；published；10 篇结构；`guide:report:alignment`、`guide:lint:alignment` |
| 阅读地图 | `public/guides/alignment-map.svg`；`how-to-read-this-book.mdx` | 10 篇先修关系与证据阶梯，作为 Guide 内 Figure |
| 能力覆盖 | 页面 atoms → 57 项能力、45 个主题 | 57/57 能力、45/45 主题、36/36 面试题、10/10 前沿 |
| 测试 | `tests/guides.test.mjs`、`tests/browser.mjs` | 清单、authoring primitives、100 页构建、catalog、浏览器/axe、320px |
| 文档 | `guide-plan.md`、`guide-brief.md`、`guide-progress.md`、`guide-coverage.md`、本报告 | 设计、进度、覆盖与验收可追溯；README 与设计文档同步为十四本书 |

## 2. 教学结构与内容

- **主线**：可证伪问题与规范 → 目标与偏好代理 → 训练压力下的泛化 → 监督者弱时的验证 → 内部表征与机制 → 特征、电路与模型差分 → 评估感知、欺骗与控制 → 道德、治理与决定 → 前沿综合。
- **十篇**：
  1. 入门 · 岗位、问题与研究地图（5 页）
  2. 研究科学：从问题到可辩护的证据（10 页）
  3. 对齐理论、规范与优化失配（11 页）
  4. 偏好学习、奖励建模与行为塑形（11 页）
  5. 可扩展监督、验证与监控（10 页）
  6. 可解释性基础：表征、探针与因果干预（11 页）
  7. 机制可解释性：叠加、SAE、电路与规模化（11 页）
  8. 欺骗、评估感知与 AI Control（11 页）
  9. 研究伦理、治理与技术判断（7 页）
  10. 前沿、面试与综合挑战（13 页）
- **贯穿案例**：Kestrel Labs；Kestrel-2（9B / 32 层 / d=4096）与 Prism 小模型族（12M / 85M / 410M / 1.3B）；Tidewater（600 情境 × 3 线索 = 1,800 episodes）；PrismScope、Fieldnote、Project Lantern 与 ARP。所有公司与数字为教学虚构；每页算例明确条件，不把教学设定写成实证结论。
- **教学品质**：每页 1 个 Insight、≥3 个 H2、至少 1 个 Warning/Compare、Reflection、Exercise、FurtherReading。全书包含 75 个 Example、69 张表、44 组块级公式、4 个可运行/可读代码块（Python/YAML）、1 个 Mermaid 流程图、1 个 Figure、1 个 Disclosure，以及 Compare、Callout、Quote、Term、AtomRef、Note、Tip。正文 1,157–2,546 汉字，平均 1,552，无过短/过长警告。
- **实践闭环**：每页练习分入门/中级/高级；第 2 篇有对照矩阵、功效与 bootstrap 脚本；第 4 篇补齐 RLHF/DPO 推导；第 5 篇有 PPV 与审计漏斗计算；第 6/7 篇有激活修补、SAE 指标与因果证据表；第 10 篇有两个综合调查（“安全提升”背后、控制安全案例）与完整面试四页。
- **范围纪律**：不提供越狱配方、监控规避步骤、危险能力训练数据或可运行攻击代码；欺骗/控制/审计内容只用于研究设计、测量、防御与治理讨论。

## 3. 覆盖与质量证据

`node scripts/guide-report.mjs --role alignment-researcher --strict --write`：

- 10 篇 / 28 章 / 100 页；155,194 个汉字；约 519 分钟；平均 1,552 汉字/页
- 57/57 能力、45/45 职业主题、36/36 面试题、10/10 前沿（F1–F10）
- 结构问题 0；提示 0；每页至少 2 个有效 atom，至少 2 条 outcomes，至少 1 个边界组件
- `GUIDE_ROLE=alignment-researcher node scripts/guide-page-lint.mjs --all`：100/100 通过

逐页统计、能力映射与前沿映射见 [`guide-coverage.md`](guide-coverage.md) 与 `output/guide-report-alignment.json`。

## 4. 四个视角的审校

- **初学者**：从“这个岗位对什么负责”和“一天做什么”开始，先建立问题链，再进入统计与理论；每页先给结论与场景，术语首次出现有解释；第 2 篇的统计先修与第 10 篇的面试/挑战形成闭环。避免把数学推导作为入门门槛，推导放在需要它的章节并提供最小算例。
- **资深工程师/研究员**：关键推导（RLHF 闭式解、DPO、Bradley–Terry、激活修补恢复率、SAE 损失恢复、PPV、best-of-N、审计概率）均给出假设与数值算例；系统设计题要求威胁模型、预算、错误与证据；控制与监督页面明确区分安全、有用性与成本。
- **领域专家**：对争议保持证据分级。明确标注预印本；不把 mesa-optimization/欺骗性对齐写成已证事实；不把探针 AUC 写成机制；不把 SAE 写成真实特征；不把对齐伪装/内省/审计模型生物结果直接外推到前沿部署；对 AI Control、可监控性、抗欺骗训练的边界均给出反证条件与未解问题。
- **技术编辑**：统一术语（外对齐/内对齐、可解码/被使用、必要性/充分性、可监控性、残余风险等）；标题避免营销词；删除填充句；公式中无中文、无裸小号；修复了初稿中一处金额裸 `$`、两页缺少边界组件/H2、三个缺失主题 atom，并替换了一条 404 出版社链接与被反爬阻断的 JSTOR 链接为可访问的权威替代来源。

## 5. 验收命令与结果

| 验收项 | 命令 / 位置 | 结果 |
| --- | --- | --- |
| 单页 lint | `GUIDE_ROLE=alignment-researcher node scripts/guide-page-lint.mjs --all` | 100/100 通过 |
| 结构/覆盖报告 | `node scripts/guide-report.mjs --role alignment-researcher --strict --write` | exit 0；10/28/100；57/57、45/45、36/36、10/10；issues 0；warnings 0 |
| 类型/内容检查 | `npm run check` | 0 errors / 0 warnings / 49 hints（346 files） |
| 全站构建 | `npm run build` | exit 0；2,859 页，Complete（5 分 36 秒） |
| Node 测试 | `npm test` | 181/181 通过，0 失败 |
| Guide 测试 | `node --test tests/guides.test.mjs` | 31/31 通过（含新增对齐指南清单、primitives、100 页构建、catalog 断言） |
| 浏览器/无障碍 | `CHROMIUM_PATH=… npm run test:browser` | exit 0；`browser checks passed`；覆盖新指南落地页、文章页、Figure、Mermaid、收藏/继续阅读、320px 与 axe；见 `output/playwright/guide-alignment-*.png` |
| 外部链接 | 92 个唯一 URL，`curl -L -m 15` 批量检查 | 91 个返回 2xx/3xx；1 个 ACM DOI 返回 403（出版社反爬，DOI 有效） |

## 6. 审校中修正的问题

- 统计功效锚点初稿（每组 200、d=0.3 → 0.52）有误；按正态近似复核为：每组 86 → 约 0.51，175 → 约 0.80，200 → 约 0.85，并同步到 `guide-brief.md` 与正文。
- `control-protocols-monitor-resample` 中金额 `$0.50` 改为“0.50 美元”，避免 MDX 将裸 `$` 当数学定界符。
- 补齐 `frontier-map` 的边界组件与 `interview-scenarios-system-design` 的第三个 H2。
- 为 `eval-awareness-sandbagging`、`attention-saliency-attribution`、`effect-size-power-bootstrap` 补充 `ev.eval.benchmarks`、`fnd.dl.architecture`、`fnd.ml.statistics` 主题 atom，使职业主题从 42/45 到 45/45。
- 将 `alignment-first-principles` 公式中的中文标签改为英文符号并在正文定义，满足 KaTeX 与 lint 规则。
- 为三页最短正文补充具体例子（跨团队结论升级、Logit Lens 早期读出被覆盖、转码器替代误差），提升可读性与深度。
- 替换 404 的出版社链接与不可达的 JSTOR 链接；新增链接复核为 200。

## 7. 剩余缺口与维护

1. **预印本与快速演进**：2025–2026 的归因图、内省、自动化审计、抗欺骗训练、控制协议等结果多为预印本或在快速演进；书中已标注证据状态与边界，后续应按季度复核 `alignment-frontier.json`、正文“前沿”五页与相关来源。
2. **教学数字为虚构**：Kestrel/Tidewater/Prism 的数字用于训练计算与判断，不代表任何真实模型或机构；读者不应把它们当行业基准。
3. **法律与治理**：`governance-frontier-research-boundaries` 只做研究设计层面的框架扫盲，不构成法律意见；具体义务须由组织法务/政策团队按司法辖区确认。
4. **外部链接**：ACM DOI 对自动请求返回 403，但 DOI 本身有效；其他链接均返回 2xx/3xx（核验时点 2026-12-31）。链接会随时间变化，维护时应重新批量核验。
5. **不提供攻击细节**：这是有意的范围边界；需要做红队实操的读者应结合所在机构的授权、安全审查与专门实验室规范。
6. **持续更新流程**：修改正文后依次运行 `npm run guide:lint:alignment`、`npm run guide:report:alignment`、`node --test tests/guides.test.mjs`、`npm run check`、`npm run build`、`npm test` 与浏览器检查；改动页数/章节时同步 `books.json`、`tests/guides.test.mjs` 断言、`guide-plan.md` 与 README 计数。

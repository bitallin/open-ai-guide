# 12 · 「数学与人工智能基础」领域理论体系建设方案

[评审入口](../../README.md) · 2026-12-23 · 范围：`foundations` 领域（5 个方向）

## 问题与目标

第四阶段完成了六域知识架构（211 主题、893 单元），但全部理论正文仍为「待建设」。本阶段只负责「数学与人工智能基础」领域，目标是把该领域从目录推进到**可独立学习的教材级知识体系**：

- 知识树递归到可独立学习的知识单元，并补齐现有目录缺失的重要分支；
- 每个方向与重要模块同步建设 Knowledge Tree、Technology Evolution、Prerequisite Graph、Learning Roadmap、Learning Outcomes、Research Frontier 六个维度；
- 每个知识单元有独立页面，按统一质量标准写出问题动机、严格定义、数学推导、算法/机制、手算示例、比较与局限、前沿、自测与来源；
- 六个维度与全站岗位路径、技术演进、先修图、检索和覆盖报告真实贯通。

## 页面层级与唯一归属

| 层级 | 页面 | 职责 | 内容源 |
| --- | --- | --- | --- |
| 领域 | `/learn/foundations/` | 领域总览、方向导航、领域学习路线、六维入口 | `src/content/handbook/foundations.md` + 结构化数据 |
| 方向 | `/learn/foundations/<branch>/` | 方向导论、知识树、演进主线、先修图、学习路线、学习成果、研究前沿 | `src/content/handbook/foundations/<branch>.md` + 结构化数据 |
| 模块（主题） | `/learn/foundations/<branch>/<topic>/` | 模块认知、分类体系、演进脉络、学习导航、单元列表 | `src/content/handbook/foundations/<branch>/<topic>.md` + 数据 |
| 知识单元 | `/learn/foundations/<branch>/<topic>/<unit>/` | 深入讲解具体知识、推导、示例、自测 | `src/content/handbook/foundations/<branch>/<topic>/<unit>.md` |

同一知识点的核心正文只存在于单元 Markdown；主题页、方向页不复制正文，只做导航、聚合与跨单元综合。知识 ID 保持稳定：领域 `foundations`、方向 `fnd.<branch>`、主题 `fnd.<branch>.<topic>`、单元 `fnd.<branch>.<topic>.<unit>`。

## 六个维度的落地

1. **Knowledge Tree**：`domains/foundations.json` 的领域→方向→主题→单元→要点；页面自动展开；新增主题必须挂在唯一父方向。
2. **Technology Evolution**：`storylines.json` 每个方向一条九阶段主线，新增主题进入相应阶段节点与并行路线，阶段文字同步修订。
3. **Prerequisite Graph**：主题 `requires`（硬先修，无环）/ `related`（软关联）；方向页展示方向内先修图与跨域依赖，主题/单元页展示直接与传递先修。
4. **Learning Roadmap**：新增 `foundations` 基础理论岗位路径（先修闭包自动计算），并在原有 16 条路径（现为 17 条，含新增 foundations 路径）中关联新增基础主题；方向页按主题拓扑序给出建议顺序与不同基础的进入点。
5. **Learning Outcomes**：方向 JSON 增加 `outcomes`（能力—可观察标准—验证方式），主题 JSON 增加 `outcomes`；单元正文的「学完应能」与自测题对应。
6. **Research Frontier**：方向 JSON 增加 `frontier`（代表工作、年份、来源 ID、开放问题），模块与单元正文的「前沿与开放问题」必须引用可追溯来源，区分预印本与同行评议。

## 正文事实源与构建

- 新 Astro 内容集合 `handbook`，以 `glob` loader 读取 `src/content/handbook/**/*.md`；frontmatter：`uid`、`kind`、`title`、`description`、`reviewed`、`order`。
- 主题页与单元页通过 `getCollection('handbook')` 按 `uid` 取内容并用 `render()` 输出；其他五个领域无内容时保持现有「待建设」展示。
- 自定义 rehype 插件把 `topic:<id>`、`unit:<id>`、`branch:<id>`、`path:<id>`、`story:<id>`、`source:<id>` 解析为带 `BASE_PATH` 的站内地址，避免正文写死部署路径。
- 数学公式走现有 `remark-math` + KaTeX；图示使用内联 SVG、Markdown 表格与 HTML 流程图，不引入运行时图表库，保持初始 JS 预算。
- 单元页提供多级目录、面包屑、先修/关联、前后单元、所属主题、来源、岗位路径与相关主线；目录使用原生 `<details>` 与锚点。

## 质量标准（对 11 号文档的具体化）

每个单元页面至少包含并可被读者识别：

1. 问题背景与学习目标（为什么需要这个概念，解决什么矛盾）；
2. 先修检查与直觉（与先修主题的衔接、无反例的直觉边界）；
3. 严格定义、符号与假设（区分定义、定理、经验规律）；
4. 数学推导或机制解释（关键步骤给出条件，不跳步）；
5. 算法流程/伪代码与复杂度（如适用）；
6. 手算示例（具体数值或可追踪的小例子）；
7. 变体、对比与设计权衡（至少一个表格或结构化对照）；
8. 成立条件、反例、常见误区与局限；
9. 前沿研究与开放问题（2024 年以后工作标注预印本/会议）；
10. 自测题、推导题与面试追问（附答案或提示）；
11. 可追溯来源（原始论文、教材、课程、官方文档）；
12. 单元覆盖检查与版本/复核日期。

禁止：名词堆砌、百科式定义罗列、无推导的公式堆叠、把目录或字数当质量、无来源支撑的结论、未经标注的预印本定论。教学结构可以因主题调整，但上述认知要素不得缺失。

## 验收机制

- **单元级**：自动化结构检查（`scripts/theory-report.mjs`）+ 同行/子 Agent 审读 + 主 Agent 抽查修订；检查数学正确性、推导完整性、示例可复算、来源可追溯。
- **模块级**：主题页六维完整、单元覆盖全部要点、无重复归属、先修与关联一致；每个模块完成一次独立审查并记录。
- **方向级**：方向页六维贯通、知识树无断层、演进主线与先修图一致、岗位路径关联正确、前沿覆盖；每个方向完成整体复核。
- **领域级**：全量构建、链接/公式/无障碍/搜索/窄屏测试、覆盖报告对照任务清单、真实剩余缺口如实记录。

执行记录与覆盖清单见 `docs/theory/README.md`、`docs/theory/research-log.md`、`docs/theory/qa-log.md`、`docs/theory/coverage.md` 与 `output/theory-report.json`。

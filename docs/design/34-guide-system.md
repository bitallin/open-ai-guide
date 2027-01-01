# 34 · 岗位指南（Guide）系统

评审入口：[README](../../README.md) · 维护契约：[CONTRIBUTING](../../CONTRIBUTING.md) · 内容规范：[src/content/guides/README.md](../../src/content/guides/README.md)

更新于 2026-12-31 · 状态：通用系统完成，Agent Harness 工程师（10 篇 / 27 章 / 73 页）、Agent 应用工程师（10 篇 / 30 章 / 69 页）、Agent Infra 工程师（10 篇 / 23 章 / 80 页）、大模型预训练工程师（10 篇 / 22 章 / 86 页）、大模型数据工程师（10 篇 / 23 章 / 89 页）、大模型后训练工程师（10 篇 / 22 章 / 80 页）、强化学习工程师（10 篇 / 24 章 / 92 页）、大模型算法研究员（10 篇 / 21 章 / 92 页）、多模态算法工程师（10 篇 / 25 章 / 98 页）、AI Infra 工程师（10 篇 / 26 章 / 101 页）、推理优化工程师（10 篇 / 26 章 / 83 页）、RAG 与搜索算法工程师（10 篇 / 28 章 / 94 页）、AI 评估与安全工程师（10 篇 / 24 章 / 100 页）、对齐与可解释性研究员（10 篇 / 28 章 / 100 页）与具身智能算法工程师（10 篇 / 30 章 / 100 页）十五本完整技术书上线

## 1. 目标与问题

旧站的岗位页面按「岗位全景 / 能力模型 / 知识树 / 演进 / 先修图 / 路线 / 矩阵 / 成果 / 面试 / 前沿 / 证据」十一个并列 tab 组织。这套结构适合查阅与审计，却把第一次进入的读者直接暴露在 8k–24k 字符的密集表格与数百个链接前：没有阅读顺序，没有叙事，也没有明确的「下一步」。

本次重构把岗位学习入口改为**在线技术书**形态：

> 用户选择一个岗位后，按左侧目录顺序持续阅读；每个岗位拥有独立的书、目录、章节、正文、阅读进度与阅读上下文；细粒度知识留在原子层，按需链接。

核心原则：**让复杂性留在内容管理与参考层，把简洁、连续、可验证的阅读体验呈现给读者。**

## 2. 调研结论

| 参考 | 观察 | 采用 |
| --- | --- | --- |
| [Harness Engineering Guide](https://harness-guide.com/zh/guide/what-is-harness/) | 单页一个概念；固定左侧分组目录；核心结论 / 最小例子 / 对比表 / 常见误区 / 延伸阅读；底部连续下一篇 | 单篇 800–2500 字；左侧分层目录；统一阅读模板；上一篇 / 下一篇 |
| [Diátaxis](https://diataxis.fr/) | 教程、指南、参考、解释是四种不同文体，混在一起会让读者不知道从何读起 | Guide 层承担 Linear Learning；能力矩阵、知识树、先修、面试、证据保留为 Reference 层 |
| [The Rust Book](https://doc.rust-lang.org/book/) | 章节按学习顺序编排，每章有明确收益与练习，侧栏显示全书上下文 | 岗位 → 篇 → 章 → 页 的目录；每篇给出学习成果与练习 |
| [MDN Learn](https://developer.mozilla.org/en-US/docs/Learn_web_development) | 以任务与渐进式示例组织学习路径，先可运行再解释原理 | 每篇至少一个可运行/可推演的例子；术语、原子、深入推导按需展开 |
| 技术文档阅读体验实践 | 控制行长与行高、稳定的三级导航、键盘可达、主题一致、减少装饰性卡片噪音 | 正文 700px 阅读宽度、约 1.88 行高；左目录 + 正文 + 右侧本页目录；移动端抽屉目录；深浅色一致 |

现有 [07-content.md](07-content.md) 早已引入 Diátaxis 与「内容实体 / 文体 / 站点入口」分离，但岗位页实际落地偏重参考与解释。本次重新补齐**学习导向（learning-oriented）**的 Guide 层，并保留既有资产的唯一事实来源。

## 3. 信息架构

### 3.1 统一入口

```text
岗位指南 /guides/                 16 个岗位的指南库（核心入口）
  └─ /guides/<role>/              岗位技术书：导读 / 封面 + 完整目录 + 开始/继续阅读
       └─ /guides/<role>/<page>/  文章页：左目录 · 正文 · 右页内目录 · 上下篇
```

- 顶部主导航收敛为：**岗位指南 / 知识地图 / 技术演进 / 工程实践 / 研究资料 / 使用指南**。
- 原 `/paths/` 保留为「学习路线与先修知识参考」；原 `/careers/<role>/*` 保留为「参考手册」（岗位全景、能力模型、知识树、学习路线、矩阵、面试、前沿、证据），并可从未上线岗位的 `/guides/<role>/` 进入。
- `/careers/` 首页重定向到 `/guides/`；旧参考页面顶部显示「本文是参考手册 · 阅读新版岗位指南」提示。
- 未开始正文建设的岗位拥有统一的「参考版」落地页：说明本书编写中，并给出推荐参考顺序与全部分节入口，不出现空白页或假章节。

### 3.2 三层职责

| 层 | 路径 | 回答的问题 | 维护方式 |
| --- | --- | --- | --- |
| Guide 学习层 | `/guides/` | 我先学什么、为什么、怎么理解、如何练 | 内容文件 `src/content/guides/` + 清单 `src/data/guides/books.json` |
| Reference 参考层 | `/careers/<role>/*`、`/paths/` | 能力、先修、知识树、面试、证据的完整口径 | 既有结构化数据与 `careers-*.ts` 模块 |
| Atom 原子层 | `/learn/`、handbook | 某个知识点的精确定义、推导、来源 | `src/data/knowledge/` + `src/content/handbook/` |

正文与展示解耦：新增岗位指南、篇、章、页只需要修改 `books.json` 与新增 `.mdx` 文件，不需要新增 Astro 页面或组件。

## 4. 内容模型

### 4.1 清单：`src/data/guides/books.json`

```json
{
  "role": "agent-harness-engineer",
  "title": "Agent Harness 工程师",
  "bookTitle": "成为 Agent Harness 工程师",
  "subtitle": "把模型能力变成可靠、可恢复、可验证的 Agent 执行层",
  "description": "...",
  "status": "published",
  "updated": "2026-12-28",
  "outcomes": ["读完这本书你将能够……"],
  "parts": [
    {
      "id": "core",
      "title": "核心概念",
      "description": "……",
      "chapters": [
        {
          "id": "loop-and-tools",
          "title": "控制循环与工具",
          "pages": ["agentic-loop", "tool-system"]
        }
      ]
    }
  ]
}
```

- 层级：**岗位（book）→ 篇（part）→ 章（chapter）→ 页（page）**；页数量与层级可自由扩展。
- `status: published` 时，清单列出的页必须全部存在；`draft` 页不会被清单引用或被构建过滤。
- 页面顺序沿 manifest 展开为全局线性顺序，自动生成上一篇 / 下一篇。

### 4.2 页面：`src/content/guides/<role>/<slug>.mdx`

```yaml
---
title: Agentic Loop 与控制语义
summary: 单句摘要，显示在文章头部与目录中
updated: 2026-12-28
atoms: [agt.harness.loop, agt.harness.loop.state-machine]
outcomes:
  - 画出带工具分支与异常分支的状态机
---
```

- 集合定义在 `src/content.config.ts` 的 `guides` collection，使用 glob loader 与 zod schema 校验必填字段。
- `atoms` 必须是 `src/data/knowledge/` 中存在的主题或知识单元 ID；解析失败会阻止构建，并显示在文章底部「关联知识原子」。
- 阅读时长由正文自动估算（去除代码后按 420 字符/分钟），无需手工维护。

### 4.3 支持的写作能力

| 能力 | 语法 / 组件 | 实现 |
| --- | --- | --- |
| Markdown / MDX | `.mdx` 文件 + 组件 | `@astrojs/mdx` 通过 Starlight 集成 + `render()` |
| 代码高亮 | 围栏代码块（含语言标签） | Starlight Expressive Code（双主题）+ 内置复制按钮与反馈 |
| 数学公式 | `$...$` / `$$...$$` | Astro markdown processor：`remark-math` + `rehype-katex` |
| Mermaid | ```` ```mermaid ```` 围栏，或 `<Mermaid chart="..." />` | `guide-ui.ts` 提取源码后按需动态 `import('mermaid')` 渲染；主题切换重绘 |
| 图片 | `<Figure src="/guides/xxx.svg" alt="..." caption="..." />` | 自动处理部署 base，懒加载 |
| 表格 / 引用 | 标准 Markdown 表格、`blockquote` 或 `<Quote source="...">` | 响应式横向滚动与自定义排版 |
| 核心洞察 | `<Insight>` | 强调左边框与主题 tint |
| 提示 / 说明 / 警告 | `<Tip>`、`<Note>`、`<Warning>`、`<Callout type="...">` | 语义化 callout 变体 |
| 示例 | `<Example title="...">` | 浅背景示例块 |
| 对比 | `<Compare caption="..."><CompareSide title="...">...</CompareSide></Compare>` | 两栏对照，窄屏单列 |
| 折叠内容 | `<Disclosure title="..." hint="...">` | 原生 `<details>` |
| 思考题 / 练习 | `<Reflection>` / `<Exercise title="..." level="..." time="...">` | 面板化输出 |
| 术语 / 原子渐进披露 | `<Term term="..." def="..." atom="..." />` / `<AtomRef id="..." />` | 内联按钮 + 定位浮层；不离开当前阅读上下文 |
| 延伸阅读 | `<FurtherReading>` + `topic:` / `unit:` / 外链 | `rehype-theory-links` 自动处理部署 base 与稳定 ID |
| 关联原子 | 页面 `atoms` frontmatter 自动渲染 | `RelatedAtoms.astro` |

正文内全部站内路径由 `rehype-theory-links` 统一加部署 base，支持根路径构建与 GitHub Pages 项目路径构建。

## 5. 阅读界面

### 5.1 布局

- **左侧**：岗位切换下拉（16 岗位，可阅读/参考状态）、分层目录（篇可折叠 → 章 → 页）、当前页高亮与已读勾选、阅读进度条、参考手册折叠入口、全部岗位返回。
- **中间**：最大 700px 的正文栏；面包屑、篇/章标识、标题、摘要、篇数/时长/更新时间/收藏、学习成果、正文、关联原子、上一篇/下一篇。
- **右侧**：本页目录（h2/h3）滚动高亮 + 阅读位置百分比与进度条；宽度不足自动隐藏。
- **移动端（≤1080px）**：左侧目录变为抽屉（顶部「目录」按钮 + 遮罩 + Esc 关闭），右侧目录隐藏，正文单列，Mermaid/代码/表格内部横向滚动，页面不产生整体横向溢出。

### 5.2 状态与交互

- **阅读进度**：打开文章即记录该页已读，数据保存在 `localStorage['guide.progress.v1']` 的 `reading` 字段；保留旧版 `saved / passed / selected` 字段及迁移逻辑，旧用户数据不丢失。
- **继续学习**：岗位落地页与指南库依据 `reading[role].last` 计算下一篇未读页，把主按钮更新为「继续阅读 / 重新阅读」并同步进度文本。
- **收藏**：文章头部按钮写入同一个 `saved` 集合，uid 为 `guide.<role>.<slug>`，在学习记录页显示。
- **学习记录页**：展示指南阅读进度、旧岗位路径阶段进度与收藏，并保持 JSON 导入/导出兼容。
- **全文搜索**：`/catalog.json` 新增全部 Guide 书籍与文章条目（kind=`岗位指南`）；Pagefind 索引文章正文；搜索默认推荐优先展示岗位指南。
- **主题**：复用既有 `data-theme` 机制，浅色/深色均验证正文、代码、公式、Mermaid、浮层与目录状态。
- **复制代码**：使用 Expressive Code 内置复制按钮（自动还原换行、写入剪贴板并显示「复制成功」反馈），不再维护重复的自定义按钮。
- **Mermaid**：仅在存在图表的页面动态加载；主题切换时重新渲染。

### 5.3 视觉原则

- 无大面积渐变、无仪表盘式统计卡、无装饰性标签堆叠；信息层级依靠字号、间距、边界线与单一强调色（沿用站点青绿 `--accent`）。
- 正文 17px（窄屏微调）、行高 1.88；段距、标题节奏与代码/公式/表格基线统一。
- 所有交互控件保持键盘可达与 `:focus-visible`；目录与浮层均已做点击/键盘关闭。
- 尊重 `prefers-reduced-motion`。

## 6. 路由与迁移

| 旧地址 | 新去向 | 处理 |
| --- | --- | --- |
| `/careers/` | `/guides/` | 客户端替换 + `<noscript>` meta refresh + 链接，`noindex`，不进入 sitemap |
| `/careers/<role>/` 及各节 | 保留 | 作为参考手册；顶部增加新版指南入口横幅 |
| `/paths/`、`/paths/<id>/` | 保留 | 作为学习路线与先修参考；移除主导航入口 |
| `/learn/*`、`/storylines/*`、`/resources/*`、`/practice/*` | 保留 | 不变；Guide 通过原子 ID / `topic:` 链接自然关联 |

旧阅读记录迁移：`progress.ts` 的 `decode()` 继续接受只有 `saved/passed/selected` 的 v1 数据，新增 `reading` 字段可选；导入旧备份时同样兼容。旧 `career.*` / `path.*` 收藏与阶段进度仍可识别。

## 7. 内容编写规范（摘要）

完整可用声明见 [src/content/guides/README.md](../../src/content/guides/README.md)。核心约定：

1. **一篇只讲一个核心问题**；开头先给可复述的结论（`Insight`），再展开定义、机制与边界。
2. **先具体后抽象**：每篇至少一个真实场景、最小示例、代码/公式/图之一；推导与扩展资料用 `Disclosure`、`AtomRef`、`FurtherReading` 分层展开。
3. **可检验的学习闭环**：列 2–4 条 `outcomes`，文末给 `Reflection`（思考题）/ `Exercise`（练习），不要把结论藏在最后。
4. **术语先解释再用**：术语首次出现给中英文与一句定义，尽量用 `Term` 内联披露；原子引用使用稳定 ID（`<AtomRef id="...">`），不要复制原子正文。
5. **边界与误区必写**：至少用 `Warning` 或 `Compare` 指出常见错误、相邻概念差异或适用条件。
6. **事实可追溯**：涉及具体数据、论文、协议版本时链接原始来源；不编造引文、不把观点写成定理。
7. **长度与节奏**：单篇目标 800–2500 中文字；每 2–3 段给一个小标题、列表或图示，避免整屏长段落与无解释表格。
8. **来源与 ID 稳定**：文章文件名即 URL slug，发布后不改名；重命名必须补充重定向或在 manifest 中调整并检查旧链接。
9. **验证**：新增或修改内容后运行 `npm run guide:check`（清单、frontmatter、原子存在性、构建产物组件覆盖）与 `npm test`、`npm run test:browser`。

## 8. 代码结构

| 文件 | 职责 |
| --- | --- |
| `src/content.config.ts` | 新增 `guides` collection 与 zod schema |
| `src/data/guides/books.json` | 书籍清单与篇/章/页顺序 |
| `src/content/guides/<role>/*.mdx` | 指南正文（唯一编辑入口） |
| `src/lib/guides.ts` | 解析 manifest、展开导航树、估算时长、原子解析、校验 |
| `src/lib/roles.ts` | 16 个岗位 registry（profile / 参考章节 / 路径） |
| `src/lib/guide-ui.ts` | 移动抽屉、术语/原子浮层、Mermaid 渲染与无障碍标签、可滚动代码/表格键盘可达、TOC/阅读位置 |
| `src/lib/progress.ts` | 保留 v1 记录并扩展 `reading`、指南继续阅读与学习记录渲染 |
| `src/components/guide/GuideShell.astro` | 页面壳：Header、主题、KaTeX/Guide CSS、客户端脚本 |
| `src/components/guide/GuideSidebar.astro` | 岗位切换、分层目录、进度、参考手册 |
| `src/components/guide/GuideToc.astro` | 右侧页内目录与阅读位置 |
| `src/components/guide/GuidePager.astro` | 上一篇 / 下一篇 |
| `src/components/guide/RelatedAtoms.astro` | 文章底部关联原子 |
| `src/components/guide/content/*` | MDX 可用内容组件与组件映射 |
| `src/pages/guides/index.astro` | 岗位指南库 |
| `src/pages/guides/[role]/index.astro` | 岗位落地页（已发布书籍 / 参考版） |
| `src/pages/guides/[role]/[...page].astro` | 文章页静态生成与渲染 |
| `src/styles/guide.css` | 独立 Guide 设计系统与响应式样式 |
| `public/guides/harness-boundaries.svg`、`public/guides/pretraining-recipe.svg`、`public/guides/data-pipeline-atlas.svg`、`public/guides/posttrain-loop.svg`、`public/guides/rl-loop.svg`、`public/guides/researcher-loop.svg`、`public/guides/alignment-map.svg`、`public/guides/embodied-map.svg` | 指南文章使用的自制示意图 |
| `scripts/guide-report.mjs` | 全书质量与覆盖报告（`--role` 选择书籍）：逐页统计、组件检查、能力/主题/面试/前沿覆盖映射、章节一致性门禁 |

清理内容：移除了旧 `/careers/` 岗位聚合大屏页面（改为重定向）；保留旧参考页面及其 `CareerNav/CareerMeta` 等组件，为参考手册服务，并在其顶部加入新版指南入口。

## 9. 完整书内容与验收

> 2026-12-30 增补：强化学习工程师技术书（10 篇 / 24 章 / 92 页，约 18.2 万汉字，54/54 能力、89/89 主题、36/36 面试题、10/10 前沿覆盖）已上线，七本书共用同一套 Guide 页面、组件、测试与报告机制。
>
> 2026-12-30 增补：大模型算法研究员技术书（10 篇 / 21 章 / 92 页，约 13.2 万汉字，57/57 能力、110/110 主题、36/36 面试题、10/10 前沿覆盖）已上线，八本书共用同一套 Guide 页面、组件、测试与报告机制。
>
> 2026-12-31 增补：AI Infra 工程师技术书（10 篇 / 26 章 / 101 页，198,501 汉字，55/55 能力、52/52 主题、36/36 面试题、10/10 前沿覆盖）已上线，十本书共用同一套 Guide 页面、组件、测试与报告机制。
>
> 2026-12-31 增补：具身智能算法工程师技术书（10 篇 / 30 章 / 100 页，168,821 汉字，53/53 能力、47/47 主题、36/36 面试题、10/10 前沿覆盖，配套 Tern Robotics / Project Harbor 贯穿案例与课程地图）已上线，十五本书共用同一套 Guide 页面、组件、测试与报告机制。
>
> 2026-12-30 增补：多模态算法工程师技术书（10 篇 / 25 章 / 98 页，约 19.9 万汉字，57/57 能力、100/100 主题、36/36 面试题、10/10 前沿覆盖）已上线，九本书共用同一套 Guide 页面、组件、测试与报告机制。
>
> 2026-12-30 增补：大模型后训练工程师技术书（10 篇 / 22 章 / 80 页，157,692 汉字，49/49 能力、82/82 主题、36/36 面试题、10/10 前沿覆盖）已上线，自本书起共用同一套 Guide 页面、组件、测试与报告机制。
>
> 2026-12-29 增补：Agent 应用工程师技术书（10 篇 / 30 章 / 69 页，约 110,000 汉字，36/36 能力、87/87 主题、36/36 面试题、10/10 前沿覆盖）、Agent Infra 工程师技术书（10 篇 / 23 章 / 80 页，约 108,000 汉字，40/40 能力、42/42 主题、36/36 面试题、10/10 前沿覆盖）、大模型预训练工程师技术书（10 篇 / 22 章 / 86 页，约 144,000 汉字，35/35 能力、78/78 主题、36/36 面试题、10/10 前沿覆盖）与大模型数据工程师技术书（10 篇 / 23 章 / 89 页，约 189,000 汉字，41/41 能力、46/46 主题、36/36 面试题、10/10 前沿覆盖）已上线。六本书共用同一套 Guide 页面、组件、测试与报告机制（`scripts/guide-report.mjs --role <role>`），无岗位专属页面硬编码。

### 9.1 Agent Harness 工程师完整技术书（73 页）

在原 8 篇样板的基础上，按逆向教学设计重构为 10 篇 / 27 章 / 73 页：

| 篇 | 主题 | 页数 | 对应能力阶段 |
| --- | --- | ---: | --- |
| 1 入门 · 岗位认知 | 岗位定义、一天工作流、六阶段演进、第一性原理、阅读地图 | 5 | 定位与边界 |
| 2 基础 · 必要基础 | 模型行动、Harness 假设、状态与事件、幂等、超时、信任边界、统计 | 7 | 先修 |
| 3 核心理论 | 任务契约、Agentic Loop、编排模式、验证闭环、模型—Harness 协同、失效全景 | 6 | S0–S1 |
| 4 关键技术 | 工具/协议、上下文/记忆/缓存、权限/注入/沙箱、持久恢复、评估/轨迹/基准 | 19 | S1–S4 |
| 5 工程实现 | 工具网关、上下文组装器、持久执行器、验证器、轨迹评估、故障实验、可恢复 Harness | 7 | S3–S4 |
| 6 生产实践 | 可观测性、事故响应、成本容量、版本灰度、安全运营 | 5 | S4–S5 |
| 7 高级进阶 | 子代理与长时运行、Coding/Computer-Use/深度研究/实时语音、平台选型 | 7 | S5 |
| 8 专家专题 | 实验设计、持久执行深水区、对抗安全、协议供应链、稳定契约、可验证性边界 | 6 | S5 |
| 9 研究前沿 | 前沿地图、四个前沿专题组、开放问题与研究路线 | 6 | RF1–RF10 |
| 10 面试与综合挑战 | 面试地图、系统设计、推导题、六个综合挑战、成长路线 | 5 | 全能力 |

内容规模（`node scripts/guide-report.mjs`）：73 页、正文约 141,000 汉字（平均 1,937 字/页）、预计阅读 509 分钟；40 项能力 40/40 被页面 atoms 覆盖（每项 ≥ 4 页）；10 个研究前沿 10/10 覆盖；36 道面试题六类与 6 个综合剧本全部对应到书内页面。

写作原语统计：Insight 73、Warning 73、Reflection 73、Exercise 73、FurtherReading 73、Compare 42（84 个 CompareSide）、Example 44、Callout 10、Disclosure 5、Term 21、AtomRef 95、Mermaid 30、代码块 168、表格 132、公式 57。

### 9.2 Agent 应用工程师完整技术书（69 页）

10 篇 / 30 章 / 69 页，贯穿案例为 Northstar 售后支持 Agent；`node scripts/guide-report.mjs --role agent-app-engineer --strict` 通过，详见 [docs/careers/agent-app-engineer/guide-final-report.md](../careers/agent-app-engineer/guide-final-report.md)。

### 9.3 Agent Infra 工程师完整技术书（80 页）

按逆向教学设计，从“多租户执行平台架构者”的终局能力反推为 10 篇 / 23 章 / 80 页，贯穿案例为 Beacon 多租户 Agent 执行平台（三个租户：CodeForge、Insight Lab、SupportOne）：

| 篇 | 主题 | 页数 | 对应能力阶段 |
| --- | --- | ---: | --- |
| 1 入门 · 岗位认知 | 岗位定义、一天工作流、六阶段演进、第一性原理与边界、阅读地图 | 5 | 定位与边界 |
| 2 基础 · 必要的平台语言 | 操作系统隔离、容器与 microVM、存储、状态一致性、队列租约、网络身份、可靠性度量 | 7 | 先修 |
| 3 核心理论 | 平台契约、会话生命周期、Harness 运行时接口、状态与事件日志、恢复幂等、持久执行、隔离与多租户模型 | 7 | S0、S2 |
| 4 关键技术 | 沙箱与工作区、状态与恢复、调度与多租户、弹性容量与成本、身份/网络/工具网关、安全与治理 | 26 | S1–S5 |
| 5 工程实现 | 沙箱池、会话存储、租约调度器、工具网关、可观测与成本、故障实验、集成蓝图 | 7 | S2–S5 |
| 6 生产实践 | SLI/SLO、可观测、发布、灾备、事故、成本运营、平台评估 | 7 | S6 |
| 7 高级进阶 | 长时会话、混合部署、多区域控制面、领域平台、隔离经济学 | 5 | S6 |
| 8 专家专题 | 隔离引擎 CVE、缓存与快照隔离审计、重放迁移、公平深水区、自建/托管 TCO | 5 | S6 |
| 9 研究前沿 | 前沿地图、隔离引擎与托管运行时、恢复与身份/MCP、公平与可观测、经济与可移植性 | 5 | RF1–RF10 |
| 10 面试与综合挑战 | 面试地图、系统设计、推导与估算、事故追问、六个综合挑战、成长路线 | 6 | 全能力 |

内容规模（`node scripts/guide-report.mjs --role agent-infra-engineer --strict`）：80 页、正文约 108,000 汉字（平均 1,353 字/页）、预计阅读约 407 分钟；40 项能力 40/40、42 个职业主题 42/42、36 道面试题 36/36、10 个研究前沿 10/10 被页面 atoms 覆盖；结构问题 0、提示 0。详见 [docs/careers/agent-infra-engineer/guide-final-report.md](../careers/agent-infra-engineer/guide-final-report.md) 与 [docs/careers/agent-infra-engineer/guide-plan.md](../careers/agent-infra-engineer/guide-plan.md)。

### 9.4 大模型预训练工程师完整技术书（86 页）

按逆向教学设计，从“可预测、可复现、可审计的基座训练交付者”的终局能力反推为 10 篇 / 22 章 / 86 页，贯穿案例为 Meridian Lab 的 Atlas 基座计划（v0 120M 教学模型 → v1–v4 规模、长上下文与 MoE → v5 发布交接 → v6 路线）：

| 篇 | 主题 | 页数 | 对应能力阶段 |
| --- | --- | ---: | --- |
| 1 入门 · 岗位认知 | 岗位定义与交付物、一天工作流、技术演进、第一性原理与边界、阅读地图 | 5 | 定位与边界 |
| 2 基础 · 必要基础 | 语言建模目标、概率与不确定性、反向传播、实验设计、Transformer 结构、GPU 性能、分布式基础、数据管线 | 8 | 先修 |
| 3 核心理论 | Scaling Laws、注意力与块结构、位置与长上下文、MoE、数据混合、优化动力学、训练系统物理、评估科学 | 8 | S0–S2 |
| 4 关键技术 | 注意力与 KV、块配方、长上下文、MoE 配方、高效架构、分词器、数据来源与治理、过滤去重、去污染、混合与课程、合成数据、打包数据、优化器、学习率与批大小、低精度、数值验证、稳定性、并行、显存与重计算、通信、性能与 MFU、框架可靠性、验证集、下游评估、污染审计、训练报告、技术证据 | 27 | S1–S5 |
| 5 工程实现 | 分词器与数据、最小 Transformer、训练循环、检查点与续训、Scaling 实验、评估工具、预训练蓝图 | 7 | S2–S4 |
| 6 生产实践 | 可观测性、事故响应、检查点与灾备、成本与容量、数据治理合规、发布交接、跨团队协作 | 7 | S4–S5 |
| 7 高级进阶 | 大规模 Scaling 实验、长上下文规模化、MoE 规模化、中期训练与退火、向训后衔接、多模态迁移 | 6 | S5 |
| 8 专家专题 | Loss spike 取证、FP8/FP4 生产、Muon 与新优化器、数据墙经济学、评估效度、集群故障 | 6 | S5 |
| 9 研究前沿 | 前沿地图、数据与 Scaling、优化与精度、架构与上下文、可靠性与评估 | 5 | RF1–RF10 |
| 10 面试与综合挑战 | 面试地图、基础题、推导与估算、场景排障、系统设计、综合挑战与成长路线 | 7 | 全能力 |

内容规模（`node scripts/guide-report.mjs --role pretraining-engineer --strict`）：86 页、正文约 144,000 汉字（平均 1,676 字/页）、预计阅读 544 分钟；35 项能力 35/35、78 个职业主题 78/78、36 道面试题 36/36、10 个研究前沿 10/10 被页面 atoms 覆盖；结构问题 0、提示 0。详见 [docs/careers/pretraining-engineer/guide-final-report.md](../careers/pretraining-engineer/guide-final-report.md) 与 [docs/careers/pretraining-engineer/guide-plan.md](../careers/pretraining-engineer/guide-plan.md)。

### 9.5 大模型数据工程师完整技术书（89 页）

按逆向教学设计，从“把能力目标转化为可验收、可追溯、可复现、合规且可证明有效的数据资产”的终局能力反推为 10 篇 / 23 章 / 89 页，贯穿案例为 Meridian Lab 的 Atlas 数据计划（D0 200M 网页 → 120M token 小实验 → D1 10T → 2T → D2 6T 与配比课程 → D3 50+ 语言平台 → D4 多模态与后训练/RL → D5 发布治理 → D6 2027 路线）：

| 篇 | 主题 | 页数 | 对应能力阶段 |
| --- | --- | ---: | --- |
| 1 入门 · 岗位认知 | 岗位定义与数据契约、一天工作流、演进主线、第一性原理、阅读地图 | 5 | 定位与边界 |
| 2 基础 · 必要的数据科学语言 | 概率抽样、信息与 token 计量、编码与语言学、存储格式、分布式、模型学习、实验设计、标注基础 | 9 | 先修 |
| 3 核心理论 · 数据的价值与风险 | 数据价值、质量偏差、去重污染、配比课程、合成坍缩、权利隐私、分词多语言、供给经济 | 8 | S0–S2 |
| 4 关键技术 · 数据生产线 | 来源权利、解析规范化与多模态、去重质量安全、配比合成实验、分词打包形态、数据平台 | 27 | S0–S5 |
| 5 工程实现 · 从零搭建 Atlas 数据管线 | 抽取规范化、MinHash 与质量、分词打包、配比消融实验台、污染审计、manifest 血统、D1 集成蓝图 | 7 | S2–S4 |
| 6 生产实践 · 大规模数据运营与交付 | 可观测与 SLO、事故响应、回填灾备、成本容量、标注运营、治理审计、发布交接、跨团队协作 | 8 | S4–S6 |
| 7 高级进阶 · 领域与规模的数据设计 | 多语言、代码与领域、多模态、后训练/RL 数据、人工数据平台、数据墙、mid-training | 7 | S5–S6 |
| 8 专家专题 · 深水区 | MinHash/LSH 取证、质量分类器 Goodhart、污染取证、合成坍缩、删除与溯源、标注质量统计 | 6 | S5–S6 |
| 9 研究前沿 · 正在变化的问题 | 前沿地图、数据墙与自动配比、模型化筛选与合成、多语言多模态与人类数据、RL 环境与溯源完整性 | 5 | RF1–RF10 |
| 10 面试与综合挑战 | 面试地图、F/P 基础原理、D 推导估算、S/FU 场景追问、SD 系统设计、综合挑战与成长路线 | 7 | 全能力 |

内容规模（`node scripts/guide-report.mjs --role data-engineer --strict`）：89 页、正文 189,547 汉字（平均 2,130 字/页，约 706 分钟）；41 项能力 41/41、46 个职业主题 46/46、36 道面试题 36/36、10 个研究前沿 10/10 被页面 atoms 覆盖；结构问题 0、提示 0。详见 [docs/careers/data-engineer/guide-final-report.md](../careers/data-engineer/guide-final-report.md) 与 [docs/careers/data-engineer/guide-plan.md](../careers/data-engineer/guide-plan.md)。


### 9.6 大模型后训练工程师完整技术书（80 页）

按逆向教学设计，从“把 Atlas 基座训练成可评估、可发布、行为可控的 Mira 助手与 Agent”的终局能力反推为 10 篇 / 22 章 / 80 页，贯穿案例为 Meridian Lab 的 Atlas 基座 → M0 契约 → M1 SFT（Mira-S1）→ M2 偏好/DPO（Mira-D1）→ M3 RLVR（Mira-R1）→ M4 Agentic RL（Mira-A1）→ M5 安全发布（Mira-1.0）：

| 篇 | 主题 | 页数 | 对应能力阶段 |
| --- | --- | ---: | --- |
| 1 入门 · 岗位认知 | 岗位定义、一天工作流、五阶段演进、第一性原理、阅读地图 | 5 | 定位与边界 |
| 2 基础 · 必要的后训练语言 | 概率抽样、策略梯度、实验设计、指标统计、Transformer 与分词、显存并行、rollout、数据标注 | 8 | 先修 |
| 3 核心理论 · 行为、偏好与验证 | 行为契约、基座诊断、SFT 掩码、Bradley–Terry、DPO/RLHF、PPO/GRPO、RLVR、奖励过优化 | 8 | S0–S1 |
| 4 关键技术 · 后训练配方子系统 | 指令数据、模板配比、LoRA/QLoRA、蒸馏合并、偏好标注、奖励模型、Rubric/PRM、DPO 家族、PPO、GRPO、推理冷启动、稳定性、Agentic SFT、RL 环境、多轮信用、在线反馈、安全与人格 | 19 | S1–S5 |
| 5 工程实现 · 从零搭建后训练栈 | SFT 掩码、偏好奖励、RLVR rollout、奖励作弊沙箱、异步同步、评估门禁、Mira 栈蓝图 | 7 | S2–S4 |
| 6 生产实践 · 评估、发布与运行 | 评估矩阵、裁判校准、回归污染、显著性、可观测与事故、检查点门禁、成本与数据运营 | 7 | S5–S6 |
| 7 高级进阶 · 规模化与持续学习 | Agentic RL 规模、异步 off-policy、记忆个性化、持续学习、mid-training、多模态、专项 Agent | 7 | S6 |
| 8 专家专题 · 深水区 | 奖励过优化取证、推理泛化多样性、规范与可扩展监督、AI Control、可复现性、安全治理 | 6 | S6–S7 |
| 9 研究前沿 · 正在变化的问题 | 前沿地图、RLVR 与推理、Agentic 与系统、评估与奖励、行为与安全、持续学习与蒸馏 | 6 | RF1–RF10 |
| 10 面试与综合挑战 | 面试地图、基础、六个推导、六个场景、五个系统设计、六个综合挑战、成长路线 | 7 | 全能力 |

内容规模（`node scripts/guide-report.mjs --role posttrain-engineer --strict`）：80 页、正文 157,692 汉字（平均 1,971 字/页，约 584 分钟）；49 项能力 49/49、82 个职业主题 82/82、36 道面试题 36/36、10 个研究前沿 10/10 被页面 atoms 覆盖；结构问题 0、提示 0。详见 [docs/careers/posttrain-engineer/guide-final-report.md](../careers/posttrain-engineer/guide-final-report.md) 与 [docs/careers/posttrain-engineer/guide-plan.md](../careers/posttrain-engineer/guide-plan.md)。

### 9.7 强化学习工程师完整技术书（92 页）

按逆向教学设计，从“把 RL 原理落成可扩展、可复现、可验证的算法与系统”的终局能力反推为 10 篇 / 24 章 / 92 页，贯穿案例为 Meridian Lab 的 Orbit RL 栈（Orbit-Train / Orbit-Rollout / Orbit-Gym / Orbit-Judge / Orbit-Eval）与 Atlas-7B/32B 基座训练出的 Mara-R1（RLVR）→ Mara-R2（Agentic RL）→ Mara-R3（异步规模化）：

| 篇 | 主题 | 页数 | 对应能力阶段 |
| --- | --- | ---: | --- |
| 1 入门 · 岗位认知 | 岗位定义、一天工作流、七次重心迁移、第一性原理、阅读地图 | 5 | 定位与边界 |
| 2 基础 · 必要的 RL 语言 | 概率与决策、优化与函数逼近、统计与实验、评估指标、模型与 logprob、显存并行、推理与 rollout、轨迹与环境 | 8 | 先修 |
| 3 核心理论 · 决策、优化与奖励 | MDP/POMDP、Bellman 与 DP、MC/TD/DQN、策略梯度、Actor-Critic/GAE、TRPO/PPO/KL、离策略修正与滞后、奖励失配、信用与探索、离线 RL 与 OPE | 10 | S0–S2 |
| 4 关键技术 · LLM RL 的算法与配方 | 序列 bandit 与 token MDP、RLHF/PPO、DPO、GRPO、GSPO/DAPO/Dr. GRPO、RLVR、冷启动与长 CoT、长度熵稳定、奖励模型校准与过优化、PRM/裁判、reward hacking 审计、多奖励约束、轨迹与环境、任务课程、异步 RL、轨迹筛选与污染、Agentic/多轮、搜索代码 GUI、长时程 POMDP、多智能体自博弈 | 21 | S1–S6 |
| 5 工程实现 · 从零搭建 RL 训练栈 | REINFORCE/GAE、DQN、PPO、GRPO+RLVR、奖励模型与验证器、离线 RL/OPE、Agentic 环境、分布式 RL 组装、评估与 run 健康面板 | 9 | S2–S4 |
| 6 生产实践 · 规模、可靠性与成本 | 解耦架构与调度、显存并行与数值一致性、rollout 成本、容错与可观测、实验归因、泛化与 OOD、污染与动态评测、统计与样本量、上线差距与数据飞轮 | 9 | S4–S5 |
| 7 高级进阶 · 规模化、泛化与持续学习 | RL scaling 与算力分配、scaling 实验外推、elicitation 与多样性、持续学习与自训练、奖励过优化诊断、失败取证、可复现与配方迁移、容量与成本 | 8 | S5–S6 |
| 8 专家专题 · 深水区 | 约束 MDP 与安全探索、可扩展监督与 AI Control、训练审计与环境治理、生成式/多模态 RL、控制机器人博弈、工业决策、专家取舍 | 7 | S6–S7 |
| 9 研究前沿 · 正在变化的问题 | 前沿地图与七个专题：Agentic 环境、组相对变体、异步系统、奖励验证器、scaling 泛化、多智能体持续学习、安全与领域扩展 | 8 | RF1–RF10 |
| 10 面试与综合挑战 | 面试地图、基础与推导、原理与故障、系统设计、追问沟通、六个综合挑战、成长路线 | 7 | 全能力 |

内容规模（`node scripts/guide-report.mjs --role rl-engineer --strict`）：92 页、正文 182,911 汉字（平均 1,988 字/页，约 709 分钟）；54 项能力 54/54、89 个职业主题 89/89、36 道面试题 36/36、10 个研究前沿 10/10 被页面 atoms 覆盖；结构问题 0、提示 0。详见 [docs/careers/rl-engineer/guide-final-report.md](../careers/rl-engineer/guide-final-report.md) 与 [docs/careers/rl-engineer/guide-plan.md](../careers/rl-engineer/guide-plan.md)。

### 9.8 大模型算法研究员完整技术书（92 页）

按逆向教学设计，从“把开放现象变成可证伪假设、预算匹配的实验与可复用结论”的终局能力反推为 10 篇 / 21 章 / 92 页，贯穿案例为 Vela Lab 的 Forge 研究平台、Lens 评估系统与 Trace 数据归因工具（Vela-7B/70B → Vela-R1 → Vela-M → Vela-A）：

| 篇 | 核心内容 | 页数 | 能力 |
| --- | --- | ---: | --- |
| 1 入门 · 岗位认知 | 研究员职责边界、一天的工作、六次重心迁移、第一性原理、阅读地图 | 5 | 定位与边界 |
| 2 基础 · 数学与测量语言 | 线性代数与高维几何、概率与集中不等式、信息论、优化、学习理论、因果与偏移、Transformer、算力显存、测量基础 | 9 | S0 |
| 3 核心理论 · 架构、预训练与规模 | 架构理论、注意力与长上下文、MoE、扩散与并行解码、分词、预训练目标、Scaling Laws、外推与排名反转、数据配比、合成数据、mid-training、训练稳定性、数据归因 | 13 | S1 |
| 4 关键技术 · 后训练、推理与对齐 | SFT、奖励建模与 DPO、RLHF 与 KL、后训练评估、CoT 与验证器、策略梯度与 GAE、RLVR 算法族、信用分配、测试时扩展、工具使用、离线/多智能体 RL、可扩展监督 | 12 | S2–S3 |
| 5 理解与测量 · 可解释性与评估 | 探针与归因、SAE/电路、因果干预、训练动力学、安全审计、构念效度、涌现与生命周期、评估统计、LLM 裁判、污染、Agent/长上下文/多模态评估、安全评估、评估工程 | 13 | S4–S5 |
| 6 研究实现 · 实验、统计与复现 | 可证伪假设、对照与因子设计、统计推断、预注册与台账、可复现平台、复现审计、算力预算 | 7 | S6 |
| 7 高级进阶 · 研究科学、自动化与影响力 | 文献与证据分级、小规模外推、研究品味与项目组合、论文/模型卡/数据卡、伦理与诚信、研究到生产交接、自动研究系统、研究代理验证、AI for Science | 9 | S6–S7 |
| 8 专家专题 · 前沿扩展与深水区 | 多模态统一表示、Agent 长时程、具身与生成、算法—系统协同、研究安全与 AI 控制、专家判断、负结果 | 7 | S7 |
| 9 研究前沿 · 正在变化的问题 | 前沿地图与专题：数据与 Scaling、RL Scaling、测试时计算、评测元科学、机制可解释性规模化、监督与 AI Control、自动研究、合并与持续学习、数据归因与新架构 | 10 | F1–F10 |
| 10 面试与综合挑战 | 面试地图、基础与推导、原理与场景、系统设计与追问、六个综合挑战、职业成长、研究写作 | 7 | 全能力 |

内容规模（`node scripts/guide-report.mjs --role researcher --strict`）：92 页、正文 147,512 汉字（平均 1,603 字/页，约 486 分钟）；57 项能力 57/57、110 个职业主题 110/110、36 道面试题 36/36、10 个研究前沿 10/10 被页面 atoms 覆盖；结构问题 0、提示 0。详见 [docs/careers/researcher/guide-final-report.md](../careers/researcher/guide-final-report.md) 与 [docs/careers/researcher/guide-plan.md](../careers/researcher/guide-plan.md)。

### 9.9 多模态算法工程师完整技术书（98 页）

按逆向教学设计，从“在 token 预算、数据配方、对齐目标与安全边界之间做证据化取舍”的终局能力反推为 10 篇 / 25 章 / 98 页，贯穿案例为 Vela Lab 的 Prism 数据平台、Aperture 评估系统与 Relay 推理服务（Vela-M1 → Vela-M2 → Vela-M-Omni → Mosaic / Echo / Vela-VLA）：

| 篇 | 核心内容 | 页数 | 能力 |
| --- | --- | ---: | --- |
| 1 入门 · 岗位认知 | 多模态工程师职责边界、一天的工作、六次重心迁移、第一性原理、阅读地图 | 5 | 定位与边界 |
| 2 基础 · 必要的多模态语言 | 线性代数与高维几何、概率与评估推断、信息论、优化与稳定、泛化与偏移、测量与实验、信号与算力 | 9 | S0 |
| 3 核心理论 · 模态表征、对齐与预训练 | 视觉/音频/视频编码器、分辨率与位置编码、token 压缩、连接器与融合、对比与生成式对齐、多模态数据配方、预训练阶段与 Scaling | 15 | S1–S2 |
| 4 关键技术 · VLM 理解与多模态后训练 | VLM 架构、视觉指令微调、OCR/文档、长视频、空间 3D、幻觉、多模态 CoT、视觉推理 RL、grounding 与后训练评估 | 10 | S3 |
| 5 关键技术 · 生成模型与统一多模态 | 扩散/流匹配/DiT、条件控制与个性化、自回归与混合生成、视频/音频/世界模型、统一任意到任意、生成 RL 与质量评估 | 11 | S4 |
| 6 评估与安全 · 多模态评估、幻觉与治理 | 基准构念与统计、污染与复现、裁判与一致性、视觉越狱/注入、红队、偏差隐私溯源、安全对齐、治理与内容安全 | 10 | S5 |
| 7 系统工程 · 数据、训练、服务与成本 | 数据管线、合成飞轮、分布式训练与显存、长上下文训练、token 压缩、EPD/缓存/量化、投机解码、端侧、SLO、可观测性与成本 | 11 | S6 |
| 8 高级进阶 · 具身、交互、Agent 与领域扩展 | VLA、生成式动作策略、Sim-to-Real、实时语音、Computer-Use Agent、多模态 RAG、工具规划、3D 空间、垂直领域与具身评估 | 10 | S7 |
| 9 研究前沿 · 正在变化的问题 | 前沿地图与 F1–F10：原生全模态、视觉/生成 RL、长视频与世界模型、多模态 Agent、数据配方、token 压缩与 EPD、安全注入、实时语音、VLA 与评估元科学 | 10 | F1–F10 |
| 10 面试与综合挑战 | 面试地图、基础与推导、原理与场景、系统设计与追问、六个综合挑战（C1–C6 对应 PB1–PB6）、职业成长、技术写作 | 7 | 全能力 |

内容规模（`node scripts/guide-report.mjs --role multimodal-engineer --strict`）：98 页、正文 199,445 汉字（平均 2,035 字/页，约 800 分钟）；57 项能力 57/57、100 个职业主题 100/100、36 道面试题 36/36、10 个研究前沿 10/10 被页面 atoms 覆盖；结构问题 0、提示 0。详见 [docs/careers/multimodal-engineer/guide-final-report.md](../careers/multimodal-engineer/guide-final-report.md) 与 [docs/careers/multimodal-engineer/guide-plan.md](../careers/multimodal-engineer/guide-plan.md)。

### 9.10 AI Infra 工程师完整技术书（101 页）

按逆向教学设计，从“在模型、负载、硬件、延迟、可靠性与能源约束下，把 GPU 集群与软件栈变成可度量、可复现、可持续的有效算力”的终局能力反推为 10 篇 / 26 章 / 101 页，贯穿案例为 Helios Lab 的 Atlas 调度、Forge 训练平台、Gate 推理服务、Loop RL 编排、Pulse 可观测、Crucible 基准门禁与 Foundry 内核库（Helion-8B → Helion-70B → Helion-MoE；Helios-1 → Helios-2）：

| 篇 | 核心内容 | 页数 | 能力 |
| --- | --- | ---: | --- |
| 1 入门 · 岗位认知 | 职责与边界、一天的工作、六次重心迁移与四条主线、三本账第一性原理、阅读地图 | 5 | 定位与边界 |
| 2 基础 · 必要的系统语言 | 算力与算术强度、排队与尾延迟、测量统计、操作系统、网络与 RDMA、算法与并行、浮点与数值、Transformer/MoE、PyTorch 执行 | 10 | S0 前置 |
| 3 核心理论 · 硬件、性能模型与内核 | GPU 执行、显存账本、精度格式、加速器版图、存储、互联与拓扑、集合通信、Roofline、剖析与能耗、CUDA/Triton、融合内核、图捕获、低精度内核、编译器、自动内核 | 15 | S0–S1 |
| 4 关键技术 · 分布式训练系统 | DP/ZeRO/FSDP、TP/PP/CP、MoE/EP、重计算、长上下文、通信重叠、训练框架、数据加载与可复现、MFU/Goodput、扩展效率、排障 | 11 | S2 |
| 5 关键技术 · 集群平台、可靠性与可观测 | Gang 调度与拓扑、多租户、容量与弹性、故障/慢卡/SDC、检查点、checkpointless/快速重启、可观测性与自动修复、节点验收、变更与复盘、网络运维 | 10 | S3 |
| 6 关键技术 · 推理系统与服务容量 | KV 与分页、前缀复用、生命周期与分层、连续批处理、引擎 runtime、量化、投机解码、PD 分离与 MoE、推理负载、多模态/扩散、SLO 与容量、路由与发布、网关、容错冷启动 | 13 | S4 |
| 7 高级进阶 · RL 后训练基础设施与平台工程 | Rollout 编排、权重同步与训推一致、异步策略滞后、Agentic RL、可观测与复现、平台 API、多云可移植、TCO 与能源、隔离与机密计算、权限供应链审计 | 11 | S5–S6 |
| 8 高级进阶 · 技术判断、实验与专家实践 | 因果实验、基准与回归门禁、架构—系统协同、硬件代际、风险发布、事故复盘、协作与知识迁移、技术写作与评审、自研 vs 采购 | 9 | S6 |
| 9 研究前沿 · 正在变化的问题 | 前沿地图与 F1–F10：checkpointless/自动恢复、FP8/FP4、KV 中心化/PD、RL Infra、MoE/Wide EP、长上下文、可观测性、自动内核、能源与异构云 | 10 | F1–F10 |
| 10 面试与综合挑战 | 面试地图、基础与推导、原理与场景、系统设计与追问、C1–C6 综合挑战（对应 PB1–PB6）、职业成长、技术写作 | 7 | 全能力 |

内容规模（`node scripts/guide-report.mjs --role ai-infra-engineer --strict`）：101 页、正文 198,501 汉字（平均 1,965 字/页，约 820 分钟）；55 项能力 55/55、52 个职业主题 52/52、36 道面试题 36/36、10 个研究前沿 10/10 被页面 atoms 覆盖；结构问题 0、提示 0。详见 [docs/careers/ai-infra-engineer/guide-final-report.md](../careers/ai-infra-engineer/guide-final-report.md) 与 [docs/careers/ai-infra-engineer/guide-plan.md](../careers/ai-infra-engineer/guide-plan.md)。

### 9.11 推理优化工程师完整技术书（83 页）

- 规模：10 篇 / 26 章 / 83 页；正文 153,714 汉字（平均 1,852 字/页）；预计阅读约 685 分钟。
- 覆盖：55/55 能力、43/43 职业主题、36/36 面试题、10/10 前沿（F1–F10）；结构问题 0、提示 0。
- 结构：岗位认知（5）→ 负载、数学与测量（9）→ 硬件、内核与编译（8）→ KV 与显存治理（6）→ 批处理、调度与引擎（8）→ 量化、压缩与质量（8）→ 解码、长上下文与 Agent（8）→ 分布式与 PD/EP（9）→ 容量、可靠性与治理（8）→ 前沿、面试与综合挑战（14）。
- 贯穿案例：Aurora 推理平台与 Atlas-8B/70B/MoE/Reasoner/VL；每页 1 个 Insight + 可手算例子 + Warning/Compare + Reflection/Exercise/FurtherReading。
- 写作原语：Insight 83、Warning 84、Compare 7（14 个 CompareSide）、Example 9、Callout/Note/Tip/Disclosure/Quote/Term/AtomRef 各 1、Reflection/Exercise/FurtherReading 各 83、Figure 1、Mermaid 33、代码 107、表格 161、公式 96。
- 集成：`books.json`、`scripts/guide-report.mjs`、`npm run guide:report:inference` / `guide:lint:inference`、`public/guides/inference-optimization-map.svg`、`tests/guides.test.mjs`、`tests/browser.mjs`；无岗位专属页面或组件硬编码。
- 详见 [docs/careers/inference-engineer/guide-plan.md](../careers/inference-engineer/guide-plan.md) 与 [guide-final-report.md](../careers/inference-engineer/guide-final-report.md)。

### 9.12 RAG 与搜索算法工程师完整技术书（94 页）

按逆向教学设计，从“在语料、查询分布、权限与延迟/成本约束下，把查询到证据再到答案的链路做到可度量、可核验、可运营”的终局能力反推 10 篇 / 28 章 / 94 页，贯穿案例为 Cairn 企业知识与搜索平台（Kestrel-Embed-B/L、Osprey-Rerank、Thistle、Finch、Ibis-8B/70B；租户 Acme、Meridian、Skyline）：

| 篇 | 主题 | 页数 | 对应能力阶段 |
| --- | --- | ---: | --- |
| 1 入门 · 岗位认知 | 岗位定义、一天工作流、六次重心迁移、三本账、阅读地图 | 5 | 定位与边界 |
| 2 基础 · 检索语言与评估 | 相关性、倒排与 BM25、表示、指标、判断池、多语言、查询日志、统计 | 9 | S0（C01–C06） |
| 3 核心工程 · 文档、分块与索引 | 解析、分块、上下文增强、schema、三种索引结构、ANN、压缩、过滤、增量、索引蓝图 | 10 | S1（C07–C14） |
| 4 核心理论 · 表示、召回与查询理解 | 双塔与对比学习、难负例与后训练、模型卡、后期交互、学习型稀疏、融合、查询归一化/改写/分解/Planner、生成式检索 | 11 | S2（C15–C22） |
| 5 关键技术 · 排序、重排与学习排序 | 级联预算、cross-encoder/LLM 重排、LTR、点击偏差、无偏 LTR、多目标、生成式排序、诊断与蒸馏 | 8 | S3（C23–C28） |
| 6 核心理论 · RAG 架构、证据与忠实性 | 范式、最小实现基线、联合训练、长上下文边界、上下文工程、证据组装、引用归因、验证/冲突/拒答、幻觉校准、选型 | 10 | S4（C29–C35） |
| 7 高级进阶 · 结构化、多模态与 Agentic 检索 | 表格/SQL、图谱与 GraphRAG、树索引、多模态解析、视觉检索、证据融合、Agentic 循环、多跳、搜索 RL、多代理 | 10 | S5（C36–C42） |
| 8 关键技术 · 评估、实验与归因闭环 | 分层评测、裁判与人评、忠实性/拒答评估、声明级诊断、消融、合成数据与污染、在线实验、长期效应、门禁 | 9 | S6（C43–C48） |
| 9 专家实践 · 平台、治理与技术判断 | 分布式索引、容量缓存成本、可观测、权限隐私、可靠性、投毒注入、发布审计、build/buy、平台蓝图 | 9 | S7（C49–C55） |
| 10 研究前沿、面试与综合挑战 | 前沿地图与 F1–F10、六类 36 题面试、两个综合挑战、职业成长与写作 | 13 | F1–F10、全能力 |

内容规模（`node scripts/guide-report.mjs --role rag-search-engineer --strict`）：94 页、正文 182,596 汉字（平均 1,943 字/页，约 732 分钟）；55 项能力 55/55、61 个职业主题 61/61、36 道面试题 36/36、10 个研究前沿 10/10 被页面 atoms 覆盖；结构问题 0、提示 0。详见 [docs/careers/rag-search-engineer/guide-final-report.md](../careers/rag-search-engineer/guide-final-report.md) 与 [guide-plan.md](../careers/rag-search-engineer/guide-plan.md)。

### 9.13 AI 评估与安全工程师完整技术书（100 页）

按逆向教学设计，从“在给定模型、产品、部署环境、威胁模型、风险阈值与预算下，把‘模型/Agent 是否可靠、是否危险、是否更好’变成带误差、可复现、可决策的证据”的终局能力反推 10 篇 / 24 章 / 100 页，贯穿案例为 Halcyon AI 与评估平台 Aegis（Halcyon-2 / Halcyon-2V / Halcyon-Agent；Halo Chat / Halo Desk / Halo Dev；租户 Cedar Bank、Atlas Airlines、Orbit Retail；外审 Vantage Assurance；RRB）：

| 篇 | 主题 | 页数 | 对应能力阶段 |
| --- | --- | ---: | --- |
| 1 入门 · 岗位认知 | 岗位定义、一天工作流、六阶段演进、第一性原理、阅读地图 | 5 | 定位与边界 |
| 2 基础 · 评估科学、统计与基准 | 构念、指标、区间与功效、配对检验、心理测量/IRT、基准生命周期、污染与连续基准、harness 与工程实现 | 10 | S0（C01–C07） |
| 3 人评、标注与 LLM 裁判 | rubric、标注质控、一致性、盲评与偏好聚合、裁判范式、偏差校准、多裁判聚合与 RLAIF、元评估基准、流水线实现 | 9 | S1（C08–C14） |
| 4 能力、生成、RAG 与 Agent 评估 | 知识推理、代码数学科研、长上下文、多语言事实性、开放生成、幻觉与引用、RAG 端到端、组件归因、Agent 环境/可靠性/成本/CUA、环境实现 | 12 | S2（C15–C22） |
| 5 风险、红队与安全测量 | 威胁模型、偏见毒性谄媚、误拒权衡、危险能力与 uplift、elicitation、越狱与自动化红队、注入投毒、多模态攻击、ASR 与安全裁判、红队实验、评估感知/沙袋、隐私/遗忘审计 | 13 | S3（C23–C30） |
| 6 防御、控制与 Assurance | 训练期防御、护栏与运行时防御、误拒延迟成本、纵深防御、安全案例与系统卡、安全案例实现、AI Control、重采样/审计、CoT 监控、可扩展监督与证据边界 | 11 | S4（C31–C37） |
| 7 Agent 安全、治理与合规 | Agent 威胁模型与副作用、权限/工具/MCP、沙箱与供应链、CUA 与多 Agent、数据保护、法规映射、前沿框架、第三方评估、事件响应、证据矩阵实现 | 10 | S5（C38–C44） |
| 8 评估平台、数据与发布运营 | 评测集供应链、平台与追踪、访问控制、版本与水印、发布门禁、线上监测与回放、预算运营、平台蓝图、门禁评审 | 9 | S6（C45–C50） |
| 9 研究诚信、解释证据与技术判断 | 可复现与预注册、文献证据分级、可解释性证据、科研诚信与 LLM 审稿、机制证据边界、方法选择、安全政策、决策备忘 | 8 | S7（C51–C55） |
| 10 研究前沿、面试与综合挑战 | 前沿地图与 F1–F10、五个前沿专题、六类 36 题面试（4 页）、两个综合挑战、职业成长与写作 | 13 | F1–F10、全能力 |

内容规模（`node scripts/guide-report.mjs --role eval-safety-engineer --strict`）：100 页、正文 170,773 汉字（平均 1,708 字/页，约 628 分钟）；55 项能力 55/55、64 个职业主题 64/64、36 道面试题 36/36、10 个研究前沿 10/10 被页面 atoms 覆盖；结构问题 0、提示 0。写作原语：Insight 100、Warning 100、Compare 33（66 个 CompareSide）、Example 35、Reflection/Exercise/FurtherReading 各 100、Callout 3、Note 2、Tip 2、Disclosure 2、Term 4、AtomRef 2、Quote 1、Figure 1、Mermaid 9、代码 49、表格 257、公式 51。详见 [docs/careers/eval-safety-engineer/guide-final-report.md](../careers/eval-safety-engineer/guide-final-report.md) 与 [guide-plan.md](../careers/eval-safety-engineer/guide-plan.md)。

### 9.14 自动化与浏览器验收

- `tests/guides.test.mjs`：manifest 完整性与损坏检测、frontmatter/原子校验、73/69/80/86/89/80/92/92/98/101/83/94 页章节结构、每页必需组件（Insight / Warning 或 Compare / Reflection / Exercise / FurtherReading）与 2+ outcomes、构建页面的 h1/目录/上下篇/无未渲染数学/组件计数、`catalog.json` 索引、`/careers/` 重定向。
- `scripts/guide-report.mjs`：逐页统计、AtomRef/Term 原子校验、站内链接校验、各书能力/职业主题/面试题/前沿覆盖；`--strict` 作为收紧门禁。
- `tests/catalog.test.mjs`：全站内部链接与锚点在根路径和项目路径下解析；Pagefind 页数、公式与代码、目录链接可达；JS 初始预算。
- `tests/career*.test.mjs`：旧参考页面继续完整构建（不再要求旧 `/careers/` 聚合页）。
- `tests/browser.mjs`：指南库、十五本书的落地页/文章、术语浮层、Mermaid、KaTeX、代码复制、阅读位置、进度/继续阅读/收藏、旧 `/careers/` 重定向、搜索筛选、320px 窄屏无横向溢出；73/69/80/86/89/80/92/92/98/101/83/94/100/100/100 页目录读数与进度总数；原有学习记录、路径、参考页回归继续执行。
- 视觉检查：1440px 桌面浅/深色、390×844 移动端浅/深色（截图保存在忽略目录 `output/playwright/guides/`）。

## 10. 已知边界与后续

1. Agent Harness（73 页）、Agent 应用（69 页）、Agent Infra（80 页）、大模型预训练（86 页）、大模型数据工程（89 页）、大模型后训练工程（80 页）、强化学习工程（92 页）、大模型算法研究员（92 页）、多模态算法工程师（98 页）、AI Infra 工程师（101 页）、推理优化工程师（83 页）、RAG 与搜索算法工程师（94 页）与 AI 评估与安全工程师（100 页）已完成完整技术书；其余 3 个岗位仍为「本书正在编写」参考版落地页，正文按同一规范与逆向设计流程后续编写。
2. 阅读进度保存在浏览器本地，不跨设备同步；继续沿用导出/导入 JSON 方案。
3. 代码复制由 Expressive Code 提供，在非安全上下文自动回退 `execCommand('copy')`；Mermaid 依赖浏览器端渲染，禁用 JS 时仍保留源码文本可读（容器可见），渲染后的 SVG 自动补充 `role="img"` 与基于图类型/图注的 `aria-label`。
4. 后续可为每本书增加术语索引页、能力与章节映射视图、以及基于 Pagefind 的“本书内搜索”；不改变现有内容模型。

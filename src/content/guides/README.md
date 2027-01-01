# 岗位指南内容编写规范

这里是岗位指南（Guide）的唯一内容入口。系统实现、架构与验收见 [docs/design/34-guide-system.md](../../../docs/design/34-guide-system.md)。

## 新增或修改一本书

1. 在 `src/content/guides/<role>/` 下新增 `<slug>.mdx` 正文；
2. 在 `src/data/guides/books.json` 的对应书籍 `parts[].chapters[].pages` 中登记 slug 与顺序；
3. 运行 `npm run guide:check` 与 `npm run build`，检查构建和链接。

`<role>` 必须是 `src/lib/roles.ts` 中的岗位 slug，例如 `agent-harness-engineer`。
每本书使用 `岗位 → 篇(part) → 章(chapter) → 页(page)` 四层组织；页 slug 决定 URL `/guides/<role>/<slug>/`。

```json
{
  "role": "agent-harness-engineer",
  "title": "Agent Harness 工程师",
  "bookTitle": "成为 Agent Harness 工程师",
  "subtitle": "一句话说明这本书会带读者到哪里",
  "description": "导读页简介",
  "status": "published",
  "updated": "2026-12-28",
  "outcomes": ["读完本书你将能够……"],
  "parts": [
    {
      "id": "start",
      "title": "入门",
      "description": "篇说明（可选）",
      "chapters": [
        { "id": "orientation", "title": "认识这个岗位", "pages": ["what-is-agent-harness", "a-day-in-harness"] }
      ]
    }
  ]
}
```

## 页面 frontmatter

```yaml
---
title: 文章标题
summary: 一句话摘要（会显示在目录与文章头部，至少 20 字符）
updated: 2026-12-28
atoms:
  - agt.harness.loop            # 主题 ID
  - agt.harness.loop.state-machine # 知识单元 ID（可选）
outcomes:
  - 读者读完本篇能够做到的具体结果
---
```

- `atoms` 至少一条，必须是 `src/data/knowledge/` 中存在的主题或单元 ID；构建时会解析并校验。
- 文章文件名（slug）发布后不要改名；必须改名时同步更新 manifest 并确认旧链接。
- 阅读时长自动计算，不需要手填。

## 可用的 MDX 组件

以下组件无需 import，直接在 `.mdx` 中使用：

| 组件 | 用途 | 示例 |
| --- | --- | --- |
| `<Insight>` | 开头核心结论 | `<Insight>一句话结论。</Insight>` |
| `<Tip>` / `<Note>` / `<Warning>` / `<Callout type="important">` | 提示、说明、警告 | `<Warning title="常见误区">...</Warning>` |
| `<Example title="...">` | 具体示例 | `<Example title="算一笔账">...</Example>` |
| `<Compare caption="..."><CompareSide title="...">...</CompareSide>...</Compare>` | 概念或方案对比 | 见 `tool-system.mdx` |
| `<Disclosure title="..." hint="...">` | 折叠的深入内容 | `<Disclosure title="展开推导" hint="证明">...</Disclosure>` |
| `<Reflection>` / `<Exercise title="..." level="..." time="...">` | 思考题 / 动手练习 | 见各篇末尾 |
| `<Quote source="...">` | 原则或引用 | `<Quote source="工程原则">...</Quote>` |
| `<Figure src="/guides/x.svg" alt="..." caption="..." />` | 图片（自动处理 base） | 见 `what-is-agent-harness.mdx` |
| `<Term term="..." def="..." atom="..." />` | 术语内联解释（点击浮层） | `<Term term="幂等键" def="..." />` |
| `<AtomRef id="agt.harness.loop" />` | 原子摘要浮层 + 跳转链接 | `<AtomRef id="agt.harness.loop" />` |
| `<FurtherReading>` | 篇末延伸阅读（配合 `topic:`/`unit:` 链接） | 见各篇末尾 |
| `<Mermaid chart="..." />` | 显式 Mermaid 组件；通常直接用围栏代码块 | 见下 |

### 链接、公式、图与代码

- **站内链接**：直接写 `/guides/.../`、`/learn/.../`（构建时自动加部署 base）；知识引用可写 `[标题](topic:agt.harness.loop)`、`[标题](unit:agt.harness.loop.state-machine)`、`[标题](path:agent-harness)`。
- **公式**：行内 `$...$`，块级 `$$...$$`；公式内不要放中文自然语言（LaTeX 只识别数学符号）。
- **Mermaid**：用围栏代码块，客户端按需渲染并跟随深浅主题：

  ````md
  ```mermaid
  flowchart TD
    A[输入] --> B[模型]
  ```
  ````

- **代码块**：标注语言（`python`、`ts`、`yaml`、`bash` 等），自动高亮并提供复制按钮。
- **表格**：标准 Markdown 表格，窄屏内部横向滚动。

## 写作要求

1. **一篇只解决一个问题**，开头先给结论（`Insight`），再展开为什么、怎么做、边界在哪。
2. **每篇 800–2500 字**，至少包含一个具体场景/例子/最小代码/公式/图之一；不要整篇只有概念定义和表格。
3. **先具体后抽象**：术语首次出现给中英文和一句定义（优先用 `<Term>` 内联），深入推导放进 `<Disclosure>`，原子概念用 `<AtomRef>` 或 `<FurtherReading>` 链接，不复制原子正文。
4. **写误区和边界**：每篇用 `<Warning>` 或 `<Compare>` 说明至少一个常见错误、相邻概念差异或适用条件。
5. **可检验闭环**：frontmatter 写 2–4 条 `outcomes`；篇末给 `<Reflection>` 思考题与 `<Exercise>` 动手练习（可按内容特点调整组合）。
6. **事实可追溯**：提到论文、协议版本、数据或外部事实时链接原始来源；不编造引文、不把个人观点写成定论。
7. **保持连贯**：按 manifest 顺序阅读时，上一篇的概念应能支撑下一篇；结尾自然承接下一篇。
8. **排版克制**：少用装饰性 emoji/大段粗体，标题层级清晰（`##` 为主要小节，`###` 为子节），段落避免过长。

## 验证

- `npm run guide:check`：清单、frontmatter、原子与构建页结构。
- `node scripts/guide-report.mjs --role <role> --strict`：整书质量门禁——逐页长度与组件（Insight / Warning 或 Compare / Reflection / Exercise / FurtherReading）、Term/AtomRef 原子、站内与原子链接，以及该书配置的能力 / 职业主题 / 面试题 / 前沿覆盖；`--write` 生成 `docs/careers/<role>/guide-coverage.md` 与对应 `output/guide-report*.json`。当前支持 `agent-harness-engineer`、`agent-app-engineer`、`agent-infra-engineer`、`pretraining-engineer`、`data-engineer`、`posttrain-engineer`、`rl-engineer`、`researcher`、`multimodal-engineer`、`ai-infra-engineer`、`inference-engineer`、`rag-search-engineer`、`eval-safety-engineer`、`alignment-researcher` 与 `embodied-ai-engineer`。
- 全书完成后同步更新 `src/data/guides/books.json`、`tests/guides.test.mjs` 的页数与章节断言、`tests/browser.mjs` 的目录/进度读数，并运行 `npm run check && npm run build && npm test && npm run test:browser`。
- 写完整本书时，用 `guide-plan.md` 式的逆向设计文档记录能力 → 知识 → 页面 → 验收映射，并用 `guide-progress.md` 持久化跨阶段的进度、术语与一致性约定。

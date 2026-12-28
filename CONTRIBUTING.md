# 站点维护指南

工程使用 Astro 7、Starlight、TypeScript 与 Pagefind。运行环境为 Node.js 24（至少 24.14）、npm 与 Python 3（打包实验），锁文件一并提交。构建产物在 `dist/`，不要手改或提交。项目没有运行时数据库、模型密钥或付费服务。

## 从哪里改

| 目的 | 源文件 | 自动更新范围 |
| --- | --- | --- |
| 编写岗位指南 | [src/content/guides](src/content/guides/)、[books.json](src/data/guides/books.json) | 岗位指南库、岗位落地页、文章页、目录、上下篇、阅读进度、搜索与指南测试 |
| 修改知识树（领域、方向、主题、单元、先修/关联、来源、状态） | [knowledge/domains](src/data/knowledge/domains/) | 知识地图、领域页、主题页、先修图、岗位路径先修闭包、搜索、覆盖报告 |
| 修改技术演进主线 | [storylines.json](src/data/knowledge/storylines.json) | 技术演进列表与详情、主题页相关主线、搜索 |
| 修改岗位学习路径 | [paths.json](src/data/knowledge/paths.json) | 岗位路径列表与详情、搜索、覆盖报告、学习记录 |
| 增补研究资料 | [sources.json](src/data/knowledge/sources.json) | 研究资料页、主题来源、搜索 |
| 修改旧地址映射 | [legacy.json](src/data/knowledge/legacy.json) | 旧 URL 重定向页、旧记录迁移 |
| 编写工程实践 | [practice](src/content/docs/practice/)、[practice.ts](src/lib/practice.ts)、[labs](labs/) | 实践页、主题页配套实践、下载包、检索 |
| 编写使用指南 | [guide](src/content/docs/guide/) | 文章、侧栏、本文目录、搜索与收藏 |
| 修改导航和页面布局 | [knowledge.ts](src/lib/knowledge.ts)、[组件](src/components/)、[样式](src/styles/site.css) | 所有页面共享标题栏、主题与检索 |
| 调整检索 | [rank.mjs](src/lib/rank.mjs)、[search.ts](src/lib/search.ts)、[测试查询](tests/queries.json) | 标题和别名排序、Pagefind 补充、按意图定位 |
| 调整 CI 或验收 | [verify.yml](.github/workflows/verify.yml)、[tests/](tests/) | 根路径与项目路径构建、静态测试与浏览器测试 |

知识数据按职责拆分为 `domains/*.json`、`storylines.json`、`paths.json`、`sources.json`，通过稳定 ID 共享同一套知识体系。运行 `npm run docs:sync` 更新[设计文档 10 的目录快照](docs/design/10-knowledge-system.md)，提交时一并带上；`npm test` 会拒绝过期快照。站点与搜索只读取 `src/data/knowledge/`，不读取设计文档。

## 本地开发与验收

```bash
npm ci
npm run dev
```

修改知识目录后先运行 `npm run docs:sync`。开发时可搜索目录、演进主线、岗位路径和别名。生产全文检索必须先构建。

```bash
npm run check
npm run build
npm test
npx playwright install chromium
npm run test:browser
npm run preview
```

有可用 Chromium 时可通过环境变量 `CHROMIUM_PATH` 指向可执行文件。浏览器测试自行启动和关闭 Astro 预览，截图保存在忽略的 `output/playwright/`。GitHub Pages 项目路径复验时，分别设置 `SITE_URL=https://bitallin.github.io` 与 `BASE_PATH=/open-ai-guide/`，根路径和项目路径都要验证。

## 岗位指南（Guide）维护

岗位指南是网站核心学习入口：每个岗位一本在线技术书，按「岗位 → 篇 → 章 → 页」组织，读者按左侧目录连续阅读。完整规范见 [docs/design/34-guide-system.md](docs/design/34-guide-system.md) 与 [src/content/guides/README.md](src/content/guides/README.md)。

- **新增岗位/章节/文章**：主要在 `src/data/guides/books.json` 登记结构，并在 `src/content/guides/<role>/<slug>.mdx` 编写正文，不需要新增页面或组件。
- **Frontmatter**：`title`、`summary`、`updated`、`atoms`（必须是已存在的主题或知识单元 ID）、可选 `outcomes`；`atoms` 与文末关联原子、稳定 ID 自动对齐。
- **写作模板**：开头 `Insight` 给结论；正文用具体场景/最小示例/代码/公式/图展开；用 `Warning`/`Compare` 写误区与边界；结尾给 `Reflection`/`Exercise` 与 `FurtherReading`。术语用 `Term`、原子用 `AtomRef` 渐进披露，不复制原子正文。
- **组件与语法**：支持 MDX、Expressive Code 代码高亮与复制、KaTeX 公式、Mermaid（围栏代码块）、`Figure` 图片、表格、`Compare`、`Disclosure`、`Quote` 等；清单见内容目录 README。
- **导航与进度**：目录顺序完全由 `books.json` 决定；阅读进度写入 `localStorage['guide.progress.v1']` 的 `reading` 字段，兼容旧 `saved/passed/selected` 数据。不要更改存储键名或破坏旧记录解码。
- **迁移规则**：`/guides/` 是核心入口；`/careers/<role>/*` 与 `/paths/*` 保留为参考手册/路线参考；`/careers/` 重定向到 `/guides/`。不要在指南正文中写死不符部署 base 的根路径链接，使用 `/guides/...`、`topic:`、`unit:` 或组件生成链接。
- **验收**：修改后运行 `npm run guide:check` 与 `npm test`；浏览器交互与窄屏/深色检查运行 `npm run test:browser`。

## 知识数据契约

- **ID 稳定**：领域 `core`、方向 `core.arch`、主题 `core.arch.attention`、知识单元 `core.arch.attention.qkv`；技术演进 `story.<branch-id>`；岗位路径使用语义 slug。ID 不编码顺序，不改名；新增主题必须挂在唯一父方向下。
- **主题字段**：`title`、`summary`（≥60 字）、`aliases`、`status`（`pending|practice|drafting|published`）、`requires`（硬先修，无环）、`related`（软关联）、`sources`（≥1）、`units`（3–5 个）。知识单元包含 `summary` 与 3–5 条具体 `keypoints`，知识单元 ID 以主题 ID 为前缀。
- **关系语义**：`requires` 只表示理解本主题前必须先掌握的内容；跨领域关联用 `related`。不得为了让路径顺序好看而反向修改先修关系。
- **技术演进**：每个方向恰好一条，九个阶段 key/title 固定为 `background/theory/early/bottleneck/breakthrough/divergence/mainstream/frontier/open`；每阶段写清方法、局限与关联主题，保留 `threads` 并行路线与 `open` 开放问题。
- **岗位路径**：核心 `stages` 有序且满足硬先修拓扑顺序；`prerequisites` 由核心主题的先修闭包自动计算并在合并脚本中写入；`advanced`、`frontier`、`interview`、`mastery` 给出进阶、前沿、面试重点与可观察掌握标准。路径之间可共享主题，但同一主题只在知识树中定义一次。
- **来源**：优先原始论文、权威课程、官方文档、标准与教材。所有 URL 使用 https；只引用 `sources.json` 中存在的 ID；`verified` 仅记录实际核对过的日期。删除来源前先移除所有引用。
- **建设状态**：未撰写理论正文的主题保持 `pending`；已有配套工程实践的主题为 `practice`。禁止批量生成占位正文冒充完成内容。新文章用 `uid` 与主题 ID 关联，`requires/related/next` 只能引用搜索目录中存在的 ID。

## 维护工程实践

- 工程实践文章用 `train.*` 或 `agent.*` 的固定 uid。`requires`/`related` 指向新主题 ID（如 `topic.core.arch.attention`），`next` 指向下一篇文章或岗位路径（`path.pretraining`、`path.agent-harness`）。
- 代码片段来自受测模块中成对的 snippet/end 注释。改动时同步检查 [LabCode](src/components/LabCode.astro)、[独立练习生成器](labs/practice.py)、[打包白名单](scripts/package-labs.py)与测试。修改 Python 后执行 `python3 scripts/package-labs.py`。
- 复验请使用新的解压目录，按[实验说明](labs/README.md)安装依赖，执行 `python -m pytest -q` 与 `python verify.py`。若修改实现，须在固定环境重新实测并复核 `labs/reference.json`。

## 提交检查

说明改动面向的读者、变更来源、受影响页面和复测结果。确认最窄屏无整页横向滚动，暗色正文、公式、代码与焦点清晰，站内链接可达。外部链接由维护者回查原文、版本与许可，内部链接由 CI 阻断。不要提交密钥、浏览器记录、自动抓取的招聘正文或未获授权的材料。

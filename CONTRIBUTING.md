# 站点维护指南

工程使用 Astro 7、Starlight、TypeScript 与 Pagefind。运行环境为 Node.js 24（至少 24.14）、npm 与 Python 3（打包实验），锁文件一并提交。站点构建产物在 `dist/`，不要手改或提交。项目没有运行时数据库、模型密钥或付费服务。

## 从哪里改

| 目的 | 源文件 | 自动更新范围 |
| --- | --- | --- |
| 修改领域、章节、知识点与先修 | [domains.json](src/data/domains.json) | 领域卡片、侧栏、主题锚点、先修关系、路线依赖图、搜索 |
| 调整路线阶段与推荐资料 | [routes.json](src/data/routes.json) | 路线列表、阶段时间线、时间估算、资源索引和反向链接 |
| 增补中英文检索词 | [aliases.json](src/data/aliases.json) | 从知识点 ID 定位到锚点。路线与专项用其自身的 aliases，文章用 frontmatter |
| 编写工程实践 | [章节](src/content/docs/practice/)、[顺序与专项](src/lib/practice.ts)、[实验](labs/) | 首页、章节、专项、知识点反向引用、检索、下载包和代码摘录 |
| 编写使用指南 | [guide/](src/content/docs/guide/) | 文章、侧栏、本文目录、上下篇、全文搜索和收藏 |
| 修改导航和页面布局 | [catalog.ts](src/lib/catalog.ts)、[组件](src/components/)、[样式](src/styles/site.css) | 首页与 Starlight 阅读页共享标题栏、主题和检索 |
| 调整检索 | [rank.mjs](src/lib/rank.mjs)、[search.ts](src/lib/search.ts)、[测试查询](tests/queries.json) | 标题和别名排序、Pagefind 补充、按知识点定位、按路线去重 |
| 调整 CI 或验收 | [verify.yml](.github/workflows/verify.yml)、[tests/](tests/) | 根路径与项目路径的构建、静态和浏览器测试 |

目录与阶段计划在 src/data 中维护。运行 `npm run docs:sync` 更新设计文档 03、04 的标记区，提交时一并带上。测试会拒绝过期快照。读者站点读取 `src/` 和 `labs/`，文档正文和导航数据均不读取 `docs/design/`。不要把设计稿、未完成章节或内部测试夹具作为学习内容发布。

## 本地开发与验收

```bash
npm ci
npm run dev
```

修改目录后先运行 `npm run docs:sync`。开发时可搜索目录、主题和别名。生产全文检索必须先构建。每次更改文章后重新构建再跑测试，避免验证旧的 dist。

```bash
npm run check
npm run build
npm test
npx playwright install chromium
npm run test:browser
npm run preview
```

有可用 Chromium 时可以跳过浏览器下载，通过环境变量 `CHROMIUM_PATH` 指向可执行文件。浏览器测试自行启动和关闭 Astro 预览，截图保存在忽略的 `output/playwright/`。预览含主题、收藏、搜索、导入导出。清空记录、导入等测试在隔离浏览器上下文内进行。

GitHub Pages 项目路径复验时，在以上构建、测试和预览命令中使用相同环境配置，根地址和项目路径分开设置。以下为 POSIX shell 示例，不会启用发布。

```bash
export SITE_URL=https://bitallin.github.io
export BASE_PATH=/open-ai-guide/
npm run build && npm test && npm run test:browser
npm run preview
```

切回根路径时取消 BASE_PATH 并重新构建。站内导航通过 url()、learn() 或 route() 生成。Starlight 侧栏配置自身会添加 base，勿重复添加。Markdown 文内优先使用相对链接。静态测试会检查子目录逃逸和片段 ID。托管前确认正式域名、授权和发布决策。

## 维护实验与引用

- 工程实践文章用 `train.*` 或 `agent.*` 的固定 uid。顺序在 `practice.ts`，同目录的 sidebar.order 保持一致。requires 指向硬先修，related 中的 topic 自动生成知识点反向入口，next 导向下一篇或返回对应路线专项。
- 代码片段来自受测模块中成对的 snippet/end 注释。改动时同步检查 [LabCode](src/components/LabCode.astro)、[独立练习生成器](labs/practice.py)、[打包白名单](scripts/package-labs.py)与测试。开发服务器启动时自动打包，修改 Python 后重新执行 `python3 scripts/package-labs.py` 并重启开发服务器。
- 复验请使用新的解压目录，按[实验说明](labs/README.md)安装依赖，执行 `python -m pytest -q` 与 `python verify.py`。审核 measurements 与原 reference 的差异，保留无提升和失败的结果。若修改实现，须在固定环境重新实测，复核异常断言、文章表格、代码摘要及讲解后再替换 `labs/reference.json`。不要把基线输出当作跨设备逐位相等的保证。
- 站点的 npm test 会验证章节串联、源码摘要和下载文件。CI 另外解压源码包，先在未装训练依赖时跑 Agent，再运行全套。禁止打包模型权重、运行数据库、编辑中的学生副本或虚拟环境。

## 内容契约

以 [使用指南](src/content/docs/guide/start.md) 为可运行范例。新文章用 Markdown，确需交互组件再使用 MDX。frontmatter 至少包含以下字段。

```yaml
uid: guide.example
title: 清晰的读者问题
description: 一句话说明能做出的决定或完成的任务。
reviewed: "2026-12-22"
aliases: [示例别名]
requires: [guide.start]
related: [guide.records]
next: []
sidebar:
  order: 4
draft: true
```

- 用真实核验日期，正式发布前去掉 draft。未发布的页面不能作为已发布页面的依赖。文档 ID 不跟标题变动。requires 为硬先修，不允许环。related 可双向，next 给出建议后续。文末链接自动解析 ID。文章使用 uid，领域与路线用 learn. 或 path. 加 slug，章节、知识点与专项分别用 chapter.transformer、topic.M2、focus.alignment.rl 这类 ID。
- 章节 ID、知识点 ID、slug 和阶段 key 保持稳定。一个主题只在所属领域编写一次。多个路线阶段用 topics 引用它。工时必须为正整数，当前路线按课程或指南、研究文献、源码三个位置各填一份 HTTPS 资料。领域和路线图标在 CatalogIcon 登记。路线由 start、focuses 和 finish 构成，所有专项各自拥有阶段 key、工时、知识点、验收目标和资料。optional 只关联选学知识点，不参与进度和工时。拓展阅读在 [reading.json](src/data/reading.json)。
- 浏览器按内容 ID 和阶段 key 保存记录。重排阶段保持 key 不变。若改变验收目标则递增 key 的版本，旧完成记录不再计入新目标。生成页旧址和旧阶段清单在 [legacy.json](src/data/legacy.json)，由静态跳转页和本地记录共享。改址时保留稳定锚点，补上重定向、收藏和进度回归测试。旧版完成项单列展示。
- 公式使用行内美元符或独立双美元符，代码块标语言。图形保留文字等价路径。普通正文无需 JS，MDX、内联 HTML 和新增依赖需作为可执行代码审阅。适用版本、证据和版权见[内容规范](docs/design/07-content.md)。
- 更新检索词先记录一次未命中的原始查询和预期主题，再核对别名、归一化、标题和正文。只将确实同义的表达列入别名，未收录概念不借别名伪装成已有答案。扩展新栏目时同步核查 catalog.json.ts 中的类别、搜索筛选和侧栏范围。

## 提交检查

说明改动面向的读者、变更来源、受影响页面和复测结果。确认最窄屏无整页横向滚动，暗色正文、公式、代码和焦点清晰，站内链接可达。对照已知正确的内容 ID 验证搜索。外部链接由维护者回查原文、版本和许可，内部链接由 CI 阻断。不要提交密钥、浏览器记录、自动抓取的招聘正文或未获授权的材料。

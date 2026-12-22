# Open AI Guide · LLM 与 Agent 工程学习指南

面向已有编程基础的学生、研究者和转向 AI 的开发者。计划用中文讲清模型如何学到能力、系统如何可靠地使用能力，以及怎样用可复核的实验说明自己做到了什么。独立社区项目，与模型厂商无隶属关系。

**第三阶段双样板已进入内网评审。** 五个领域和四条学习路线保持不变。工程实践以同一份受测代码贯穿原理、实验、故障定位、模拟面试和作品表达。可离线运行，读者独立试学与工时校准待进行。

| 方向 | 阅读入口 | 可以动手验证的问题 |
| --- | --- | --- |
| 预训练与数据 · 模型训练 | [预测下一个 token](src/content/docs/practice/train/decoder.mdx) | 训练损失下降，为什么换一个步长就比均匀预测还差？ |
| LLM 与 Agent 应用 · 工具与长任务 | [给 Agent 划定执行边界](src/content/docs/practice/agent/loop.mdx) | 工具已经提交但控制器退出，怎样确认是否可以重试？ |

先看[实验运行说明](labs/README.md)或[调研依据与实测报告](docs/engineering/phase-3.md)。站点构建后从 `/practice/` 进入，公式、交互练习和代码摘录请在站内阅读。

## 本地预览

使用 Node.js 24、npm 与 Python 3。站点打包只用 Python 标准库，无需安装训练环境。在项目目录中执行以下命令，可预览带中文全文索引的静态站点。

```bash
npm ci
npm run build
npm run preview
```

日常编辑使用 `npm run dev`。按 `Ctrl K`、`⌘ K` 或 `/` 搜索，开发模式仅提供目录与别名检索。收藏和进度在本机保存，支持 JSON 迁移。

- [内容维护、开发命令和测试方法](CONTRIBUTING.md)
- [第二阶段验收记录与未验证项](docs/engineering/phase-2.md)
- [项目状态和后续阶段边界](docs/design/09-delivery.md)

## 设计与评审文档

| 建议顺序 | 要决定的问题 |
| --- | --- |
| [01 产品与调研](docs/design/01-research.md) | 现有课程已经解决了什么？本站优先填补哪一段空白？ |
| [02 招聘证据](docs/design/02-jobs.md) | 哪些是招聘原名？哪些是我们从职责中拆出的能力？ |
| [03 知识地图与目录](docs/design/03-map.md) | 五个领域如何共用知识点？怎样跳过已经会的部分？ |
| [04 能力矩阵与路线](docs/design/04-routes.md) | 四条路线分别交付什么？时间不够时如何取舍？ |
| [05 项目与样板](docs/design/05-labs.md) | 小模型训练和可恢复 Agent 如何在普通电脑上验收？ |
| [06 面试与求职](docs/design/06-career.md) | 怎样从实验记录走到面试追问与真实简历？ |
| [07 内容模型与编辑标准](docs/design/07-content.md) | 如何维护依赖、证据、版本和跨栏目引用？ |
| [08 站点与技术决策](docs/design/08-platform.md) | 为什么选择 Starlight？中文搜索不达标怎么办？ |
| [09 执行计划与状态](docs/design/09-delivery.md) | 怎样验收、扩展、更新和交接？ |

---
uid: guide.contribute
title: 参与贡献
description: 如何提交勘误、更新知识目录与研究资料并检查本地修改。
aliases: [纠错, GitHub, 提交修改]
reviewed: "2026-12-23"
sidebar:
  order: 3
related: [guide.start]
---

## 报告问题

在 [GitHub Issues](https://github.com/bitallin/open-ai-guide/issues) 附上具体页面、复现步骤与预期结果。若涉及技术结论，请附论文段落、官方文档版本或可复查的实验记录。截图请先去除个人信息和密钥。

## 修改知识体系

岗位指南正文位于 `src/content/guides/`，书籍结构在 `src/data/guides/books.json`，编写规范见该目录的 `README.md`。知识目录、演进主线、岗位路径与研究资料分别位于 `src/data/knowledge/`。主题 ID、方向 ID 与知识单元 ID 是跨页面、搜索和进度记录的稳定引用，修改标题或描述时不要改变 ID；新增主题必须挂在唯一父方向下，并同步补充先修、关联、来源与至少一条岗位路径的引用。

文章页底部的编辑链接指向维护该页的源文件。修正术语时请同时检查中英文别名，移动文件时保留内容 ID 和旧地址。更新外部资源时，优先选择公开的一手材料并核实授权。

## 在本地验证

在仓库根目录使用 Node.js 24，首次运行前安装锁定依赖。

```bash
npm ci
npm run dev
```

开发模式适合检查排版和导航。完整的全文检索索引在静态构建时生成。调整知识目录后，先用第一条命令同步设计文档快照。

```bash
npm run docs:sync
npm run check
npm run build
npm test
npm run preview
```

提交前对照手机窄屏、深色模式和键盘操作检查修改，并在变更说明中列出已验证内容。

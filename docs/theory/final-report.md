# 「数学与人工智能基础」领域理论体系建设 · 最终报告

日期：2026-12-23 · 范围：`foundations` 领域（5 个方向）· 状态：正文与审读完成，构建与测试通过

## 1. 建设成果

### 1.1 知识树重构

在原有 5 个方向、24 个主题、98 个单元的基础上，依据五份独立调研报告与知识数据校验结果，重构并扩展为：

- **5 个方向**：数学基础、机器学习与优化理论、深度学习基础、自然语言处理基础、编程与计算基础；
- **34 个知识主题**（新增 10 个）：新增 `fnd.math.highdim`、`fnd.ml.bayes`、`fnd.ml.causal`、`fnd.ml.shift`、`fnd.dl.diffusion`、`fnd.dl.theory`、`fnd.dl.gnn`、`fnd.nlp.textclass`、`fnd.nlp.formal`、`fnd.eng.hpc`；
- **155 个知识单元**（新增 57 个），并为全部 34 个主题补齐 `outcomes`（学习成果）与 `frontier`（研究前沿），为 5 个方向补齐方向级学习成果与研究前沿；
- 修正与收窄了 10 余个既有主题的范围，明确唯一归属（例如 BPE 分词算法归 `core.token`、HMM/CRF 通用理论归 `fnd.ml.classical`、形式语义从 linguistics 拆出并单列 `formal.semantics`）。

### 1.2 页面与内容

- `src/content/handbook/` 下共 **195 个正文页面**：1 个领域页、5 个方向页、34 个主题页、155 个知识单元页；
- 正文非空白字符总量 **3,558,082**（以最终 `output/theory-report.json` 为准），所有单元通过结构与深度检查，内容包含问题动机、先修直觉、严格定义与假设、完整推导、算法/伪代码与复杂度、手算示例、比较表、边界/反例/误区、2024+ 前沿、自测/面试题与答案、参考来源与覆盖检查；
- 新增三个页面层级路由：
  - 方向页 `/learn/<domain>/<branch>/`：知识树、九阶段演进、分层先修图、学习路线、学习成果、研究前沿；
  - 主题页 `/learn/<domain>/<branch>/<topic>/`：模块导论、单元导航、六维卡片、关联路径/主线/实践与前后模块导航；
  - 单元页 `/learn/<domain>/<branch>/<topic>/<unit>/`：正文、多级目录、面包屑、先修与关联、同级单元导航、来源、前后单元与路径/主线关联；
- 新增 `handbook` Astro 内容集合、自定义 rehype 链接解析（`topic:`/`unit:`/`branch:`/`path:`/`story:`/`source:`，支持 BASE_PATH）、`src/lib/theory.ts`、理论样式与目录/导航组件；
- 知识树、主题页、目录 `catalog.json`、站内搜索、岗位路径页与覆盖报告均连接到新的方向/主题/单元页面。

### 1.3 六个维度贯通

- **Knowledge Tree**：`foundations.json` 的领域→方向→主题→单元→要点，页面自动展开；
- **Technology Evolution**：`storylines.json` 中 5 条方向主线补入新主题、2024–2026 节点、并行路线与开放问题；
- **Prerequisite Graph**：主题级 `requires`/`related` 无环、跨域可达，方向页展示分层先修图，主题/单元页展示直接与传递先修；
- **Learning Roadmap**：新增 `foundations` 岗位路径（17 条路径之一），覆盖全部 34 个基础主题并自动计算先修闭包；原有 16 条路径同步关联新增基础主题；
- **Learning Outcomes**：方向与主题均有能力—可观察标准，并与单元“学完应能”和自测题对应；
- **Research Frontier**：方向与主题均有带年份、类型和来源 ID 的前沿条目，单元正文引用经核验的 2024–2026 来源并区分预印本/同行评议。

## 2. 覆盖报告

### 2.1 知识数据统计

| 指标 | 数值 |
| --- | ---: |
| 领域 | 6 |
| 方向 | 25 |
| 知识主题 | 211（本领域 34） |
| 知识单元 | 893（本领域 155） |
| 硬先修边 | 377 |
| 关联合计 | 690 |
| 跨域先修边 | 106 |
| 演进主线 | 25 条（九阶段，225 个阶段） |
| 岗位路径 | 17 |
| 研究资料来源 | 1,023 |
| 知识数据校验 | 0 errors, 0 warnings |
| 岗位路径覆盖率 | 100%（211/211 主题被核心、进阶、前沿或先修闭包覆盖） |

### 2.2 理论正文覆盖（`output/theory-report.json`）

| 方向 | 主题 | 主题页 | 单元 | 单元页 | 状态 |
| --- | ---: | ---: | ---: | ---: | --- |
| fnd.math | 6 | 6/6 | 28 | 28/28 | 完成 |
| fnd.ml | 8 | 8/8 | 36 | 36/36 | 完成 |
| fnd.dl | 8 | 8/8 | 37 | 37/37 | 完成 |
| fnd.nlp | 7 | 7/7 | 31 | 31/31 | 完成 |
| fnd.eng | 5 | 5/5 | 23 | 23/23 | 完成 |
| **领域合计** | **34** | **34/34** | **155** | **155/155** | **195/195 页面，0 缺失，0 问题** |

知识数据中的 `foundations` 主题状态已全部更新为 `published`；覆盖页与目录统计由内容集合自动计算，不依赖手写数字。

### 2.3 数据与来源库修正

- NLP 结构修正：`formal.dependency-semantics` 拆分为 `formal.dependency` 与 `formal.semantics`；`lm.neural` 收窄为 NPLM/RNN LM；`words.subword` 收窄为子词/形态表示；
- 修正来源元数据：删除错误 DOI 的 `hopcroft-ullman-1979`（改用 Kozen 1997、Mohri 1997）；`slp3` 年份更新 2026；`fasttext-2016` URL 改为 ACL Anthology Q17-1010；`nlp-textclass-llm-2026` venue 改为 KONVENS 2026；`vincent-2011-denoising` 更正为 Neural Computation 23(7) 论文；`sohl-dickstein-2015` venue 改为 ICML 2015 (PMLR 37)；
- 去重并删除重复来源（`song-2021-score-sde`、`goldberg-fp-1991`、`higham-asna-2002`）；修复 `precision-scaling-2024` 的前沿证据等级标注；
- 来源库由 837 条增至 **1,023 条**，全部来源均被主题/单元/主线/路径引用（未使用警告为 0）。

## 3. 重要新增研究（2024–2026）

- **数学基础**：随机矩阵谱进入大模型动力学与权重分析（Marchenko–Pastur 谱边与遗忘、代数谱曲线、上下文学习渐近）；信息几何与自然梯度、低秩适配（NG-LoRA、FishBack）；扩散/马尔可夫过程非渐近界与一般分布下良性过拟合。
- **机器学习**：语义熵用于幻觉检测；PAC-Bayes 非空洞界与 LLM 裁判；分布偏移统一理论；因果机器学习与 LLM 评估、DSReg；大规模优化器（Muon、GaLore、Lion 等）的近似与比较。
- **深度学习**：扩散与流匹配理论统一、Flow Matching 指南；grokking 与惰性—丰富训练转变；高阶图 Transformer、GNN 全局读出与模态逻辑；Mamba-2 与混合状态空间架构；精度感知的缩放律与低精度训练。
- **自然语言处理**：神经模型形式语言层级基准；经典文本分类/稀疏检索与少样本 LLM 对比；上下文 n-gram、unigram surprisal 与状态空间模型记忆边界；基准泄漏、软指标与动态评估。
- **系统工程**：自由线程 Python（PEP 703/779）；KV Cache 与内存墙；容器隔离与 Agent 沙箱；全栈确定性推理与数值复现；HTTP/2、HTTP/3/QUIC、TLS 1.3、CUBIC/BBR 与数据库隔离/共识边界；Roofline 与 BLAS 性能模型。

全部新增研究均以 `sources.json` 中已核验条目为依据；预印本与同行评议在正文与数据中分别标注，未将预印本结论写成定论。详细记录见 `docs/theory/research-log.md` 与 `docs/theory/research/fnd.{math,ml,dl,nlp,eng}.md`。

## 4. 质量验收证据

### 4.1 自动化与结构验证

- `node scripts/theory-report.mjs`：`expected 195 / present 195 / missing 0 / issues 0`，34/34 主题、155/155 单元完成；页面结构、长度、公式定界、表格、伪代码、链接与来源检查全部通过；
- `node scripts/knowledge-report.mjs`：0 errors、0 warnings；路径覆盖 100%；
- `npm run check`：0 errors、0 warnings（仅既有 TS hints）；
- `npm run build`：成功构建 484 个页面，无缺失内容警告、无 KaTeX ParseError、无未知来源；全站 `katex-error` 为 0；
- `BASE_PATH=/guide/ npm run build` 与 `BASE_PATH=/guide/ node --test tests/catalog.test.mjs`：带部署基路径的构建成功，13 项目录/链接/旧路由/理论页面测试全部通过；期间修复了 sitemap 过滤在带基路径时漏删旧路由的归一化缺陷；
- `npm test`：21 项测试全部通过，包括内部链接/资源/fragment 校验、Pagefind 搜索与目录链接、知识数据校验、方向/路径/实践页面、以及新增的 195 个理论页面渲染测试（单元页 `.unit-layout`/`.toc-box`/无 KaTeX 错误、主题页六维、方向页六个区块、先修层）；
- 全量站内链接与 `source:` 链接专项扫描：0 非法链接；修复了 32 处链接类型标注错误与 2 处斜杠写法、7 个文件 1,142 处 TeX 行内定界符以及未闭合块公式；
- 浏览器/无障碍/窄屏测试：`npm run test:browser`（通过 CHROMIUM_PATH 使用环境既有 Chromium 1148）全部通过，包括页面交互、Pagefind 搜索、岗位路径进度、下载、320px 窄屏无横向溢出，以及各页面 axe WCAG 2A/2AA/2.1/2.2 检查零违规；过程中修复了 TOC 与同级单元链接的 24px 点击目标尺寸问题。

### 4.2 四级独立审读与实质修订

聘请独立子 Agent 对 5 个方向进行模块级审读与方向级复核；审稿人直接修订了发现的问题，完整清单见 `docs/theory/qa-log.md`。代表性修正：

- **数学**：条件数示例矩阵错误、随机化 SVD 复杂度、梯度/Jacobian 布局术语统一、Hoeffding 引理错误证明、JS 散度 DPI 结论、MP 律极点符号、JL 维数数值、高维回归有效秩条件方向、生日界阈值公式、TSP 归约逻辑、量词否定反例等；
- **机器学习**：经验 Rademacher 复杂度手算、稳定性定义范围、VC/PAC 边界与数值、$L$-光滑 Hessian 条件、Nesterov 复杂度与系数递推、AMSGrad 公式、InfoNCE 梯度符号、MoCo 显存、HMC 跳蛙步骤、GP 分类似然、CAVI 的 $1/2$ 因子、因果道德化与干预响应、保形预测假设表述、logit adjustment 常数等；
- **深度学习**：XOR 输出层维度、卷积填充边界与手算、GAT 复杂度、E4M3 最大有限值、FP16/BF16 舍入示例、扩散 $x_0$ 误差权重、重流耦合、GNN 二部图交替特征向量、采样权重 $1/|\mathrm{Aut}(G)|$ 等；
- **自然语言处理**：形式语义拆分、词向量/负采样/困惑度表述、HTML/UD 规范边界、各任务指标口径与来源元数据、语料一致性统计（κ/α/ICC）等；
- **系统工程**：GIL 与自由线程表述、虚拟内存 TLB/页表、fsync/mmap、HTTP/2 与 TCP 队头阻塞、PostgreSQL 隔离级别与 SSI、WAL/复制/共识、以及容器隔离、RPC/消息语义与网络/存储一致性边界等。

（完整的 5 个方向逐模块审读记录、修复清单与保留意见见 `docs/theory/qa-log.md` 第 4 节；方向级复核与领域验收见第 5、6 节。）

### 4.3 任务与覆盖清单

- `docs/theory/tasks.json`：由 `scripts/sync-theory-tasks.mjs` 与报告同步，记录 34 主题、155 单元的持久化状态与依赖；
- `docs/theory/coverage.md`：由 `node scripts/theory-report.mjs --write-coverage` 生成，列出每个主题/单元的页面状态、字数与检查项；
- `docs/theory/research-log.md` 与 `docs/theory/research/`：记录调研日期、经典/前沿来源、修正项与新主题依据；
- `docs/theory/qa-log.md`：记录结构性问题、学术修正、四级审读与最终验收结果。

## 5. 真实剩余缺口与限制

1. **范围限制**：本次只完成 `foundations` 领域；其余 5 个领域（`core`、`systems`、`apps`、`agents`、`eval`）仍是知识架构与部分工程实践，理论正文未建设，覆盖页已如实标注 177 个未发布主题。
2. **来源缺口**：部分教材级经典结果缺少独立 `source:` 条目（如 LSTM 原始论文、copy/pointer/coverage、SimSiam/VICReg、DomainBed、部分 GNN/图生成、经典高维良性过拟合具体论文等），正文以方法名或通用机制说明，未伪造引用；部分 2024+ 专题（主题模型、EBM/Hopfield、数据库/共识新论文、容器内核隔离）可用来源有限，前沿部分以相邻工作与开放问题呈现。
3. **证据等级**：若干 2025–2026 预印本（如部分扩散综述、基准泄漏、软指标、SamePath、模型压缩/谱分析）尚未经独立复现或正式发表，正文已标注预印本身份与适用限制。
4. **来源核验深度**：arXiv 条目通过 API 元数据核验，非 arXiv 链接做了可达性检查；部分出版社/课程站点限制自动抓取，未逐篇全文核对，存在元数据年份口径差异（arXiv 首次年份 vs 会议/期刊年份）。后续需人工抽查与季度复查。
5. **篇幅与重复**：部分单元正文约 2–3 万非空白字符，超过 `content-brief.md` 的 7,000–12,000 目标区间（均超过下限且无重复凑字）；`information/divergences` 与 `rate-distortion` 的互信息 DPI 证明存在跨单元重复，后续可压缩为引用式。
6. **教学效果验证**：已完成结构、链接、公式、构建与独立审读，但未开展真实读者试学、外部专家匿名评审或学习效果对照实验；自动化检查与字数不能替代教学效果验证。
7. **交互验证范围**：浏览器测试使用环境中既有 Chromium 1148 可执行文件（CHROMIUM_PATH）运行通过；尚未在 Firefox、WebKit 与真实移动设备上重复测试，`npx playwright install` 下载的默认版本也未执行；现代浏览器版本差异可能带来细微布局变化。
8. **不包含工程实践**：按目标要求未新增可运行代码、环境搭建教程或 Demo；`fnd.dl.pytorch`、`fnd.eng.python` 等仅从原理、语义与失效边界展开。

## 6. 主要产物索引

- 正文：`src/content/handbook/foundations.md`、`src/content/handbook/foundations/<branch>.md`、`<branch>/<topic>.md`、`<branch>/<topic>/<unit>.md`；
- 数据：`src/data/knowledge/domains/foundations.json`、`storylines.json`、`paths.json`、`sources.json`；
- 页面与库：`src/pages/learn/[domain]/[branch]/index.astro`、`[topic]/index.astro`、`[topic]/[unit].astro`、`src/pages/learn/[domain]/[branch]/[topic].astro`、`src/lib/theory.ts`、`src/lib/rehype-theory-links.mjs`、`src/components/KnowledgeTree.astro`、`src/pages/catalog.json.ts`、`src/pages/coverage.astro`；
- 脚本：`scripts/theory-report.mjs`、`scripts/theory-briefs.py`、`scripts/sync-theory-tasks.mjs`、`scripts/arxiv.py`、`scripts/add-sources.py`、`scripts/knowledge-report.mjs`；
- 文档：`docs/design/12-foundations-theory.md`、`docs/theory/README.md`、`research-log.md`、`qa-log.md`、`coverage.md`、`final-report.md`、`tasks.json`；
- 机器报告：`output/theory-report.json`；
- 测试：`tests/knowledge.test.mjs`、`tests/catalog.test.mjs`、`tests/browser.mjs`。

# RAG 与搜索算法工程师职业指南 · 知识缺口审计

## 1. 审计方法

- 以 `src/data/careers/rag-model.json` 的 55 项能力（`RSC-C01`–`RSC-C55`）为左表，逐项检查其 `topics` 是否指向已发布主题，以及主题下知识单元的数量与深度是否覆盖能力陈述、学习目标、检验任务和常见失败。
- 以 `rag-search` 岗位路径（6 个核心阶段 + 2 个进阶组 + 2 个前沿组 + 先修闭包）为右表，核对 61 个职业关联主题全部可解析、已发布、被路径覆盖或位于先修闭包。
- 再做内容质量审计：运行 `theory-report --domain apps --strict` 与 `apps-audit`，人工抽查是否“只有列表/索引、缺少机制推导/手算/边界”；对缺口回到知识唯一归属方向新增单元，并同步主题页、领域数据和路径。
- 所有能力保留“为什么学、顺序、深度、如何验证、如何组合”的岗位解释；知识正文只在所属主题/单元维护，岗位页不复制正文。

## 2. 能力 × 知识覆盖（55 项）

| 能力 | 领域 | 重要度 | 主题数 | 单元数 | 核心知识主题 |
| --- | --- | --- | --- | --- | --- |
| RSC-C01 检索问题与相关性建模 | 检索理论、语言与评估基础 | 必学 | 2 | 8 | app.rag.ir, fnd.nlp.tasks |
| RSC-C02 稀疏检索与概率排序（BM25） | 检索理论、语言与评估基础 | 必学 | 2 | 9 | app.rag.ir, fnd.math.information |
| RSC-C03 检索指标与离线评测 | 检索理论、语言与评估基础 | 必学 | 3 | 12 | app.rag.ir, ev.eval.rag, fnd.ml.statistics |
| RSC-C04 文本表示与语义相似性 | 检索理论、语言与评估基础 | 必学 | 2 | 9 | fnd.nlp.words, core.token.embedding |
| RSC-C05 查询语言现象与多语言检索 | 检索理论、语言与评估基础 | 重点 | 2 | 9 | fnd.nlp.linguistics, fnd.nlp.lm |
| RSC-C06 实验设计、显著性与不确定性 | 检索理论、语言与评估基础 | 必学 | 2 | 10 | ev.eval.stats, ev.res.experiment |
| RSC-C07 多格式文档解析与版面恢复 | 文档理解、分块与索引工程 | 必学 | 2 | 8 | app.rag.index, app.rag.multimodal |
| RSC-C08 文档分块、粒度与上下文增强 | 文档理解、分块与索引工程 | 必学 | 2 | 8 | app.rag.index, app.prompt.context |
| RSC-C09 元数据、权限与多字段索引设计 | 文档理解、分块与索引工程 | 必学 | 3 | 14 | app.rag.index, app.rag.production, app.product.safety |
| RSC-C10 倒排、正排与向量混合索引结构 | 文档理解、分块与索引工程 | 必学 | 2 | 9 | app.rag.ir, app.rag.ann |
| RSC-C11 ANN 索引选型与参数权衡 | 文档理解、分块与索引工程 | 必学 | 3 | 14 | app.rag.ann, fnd.eng.algorithms, sys.hw.storage |
| RSC-C12 增量索引、版本、删除与一致性 | 文档理解、分块与索引工程 | 必学 | 2 | 11 | app.rag.production, app.product.architecture |
| RSC-C13 图文页面与视觉检索索引 | 文档理解、分块与索引工程 | 重点 | 2 | 9 | app.rag.multimodal, core.mm.vision |
| RSC-C14 图、树与表格结构化索引 | 文档理解、分块与索引工程 | 重点 | 2 | 8 | app.rag.structured, app.rag.index |
| RSC-C15 双塔编码与对比学习 | 表示学习、召回与查询理解 | 必学 | 2 | 10 | app.rag.dense, core.token.repr |
| RSC-C16 负例、蒸馏与嵌入领域后训练 | 表示学习、召回与查询理解 | 必学 | 3 | 16 | app.rag.dense, core.posttrain.sft, core.posttrain.peft |
| RSC-C17 后期交互、多向量与学习型稀疏 | 表示学习、召回与查询理解 | 重点 | 2 | 10 | app.rag.dense, core.arch.attention |
| RSC-C18 多路召回、融合与路由 | 表示学习、召回与查询理解 | 必学 | 2 | 11 | app.rag.hybrid, app.rag.dense |
| RSC-C19 查询理解：纠错、归一化、意图与实体 | 表示学习、召回与查询理解 | 必学 | 2 | 9 | app.rag.hybrid, fnd.nlp.linguistics |
| RSC-C20 查询改写、扩展与假设文档 | 表示学习、召回与查询理解 | 必学 | 2 | 10 | app.rag.hybrid, app.prompt.optimization |
| RSC-C21 查询分解、规划与澄清 | 表示学习、召回与查询理解 | 重点 | 2 | 9 | app.rag.hybrid, app.rag.agentic |
| RSC-C22 生成式检索与端到端检索模型 | 表示学习、召回与查询理解 | 进阶 | 2 | 12 | app.rag.dense, app.rag.arch |
| RSC-C23 多阶段排序级联与延迟预算 | 排序、重排与搜索排序学习 | 必学 | 2 | 11 | app.rag.rerank, app.rag.production |
| RSC-C24 交叉编码器与 LLM 重排 | 排序、重排与搜索排序学习 | 必学 | 2 | 9 | app.rag.rerank, core.arch.attention |
| RSC-C25 学习排序目标、特征与样本 | 排序、重排与搜索排序学习 | 必学 | 2 | 10 | app.rag.rerank, fnd.ml.learning |
| RSC-C26 位置偏差、点击模型与无偏学习 | 排序、重排与搜索排序学习 | 重点 | 2 | 10 | app.rag.rerank, ev.eval.theory |
| RSC-C27 多目标排序与搜索体验约束 | 排序、重排与搜索排序学习 | 重点 | 2 | 9 | app.rag.rerank, app.product.eval |
| RSC-C28 生成式排序、校准与排序诊断 | 排序、重排与搜索排序学习 | 进阶 | 3 | 16 | app.rag.rerank, app.rag.arch, ev.eval.judge |
| RSC-C29 RAG 范式与架构选型 | RAG 架构、生成协同与证据核验 | 必学 | 2 | 11 | app.rag.arch, app.rag.eval |
| RSC-C30 检索-生成联合训练与适配 | RAG 架构、生成协同与证据核验 | 重点 | 2 | 11 | app.rag.arch, core.posttrain.peft |
| RSC-C31 长上下文与检索的边界及上下文工程 | RAG 架构、生成协同与证据核验 | 必学 | 3 | 13 | app.prompt.context, ev.eval.context, core.arch.efficient |
| RSC-C32 证据组装、压缩与位置设计 | RAG 架构、生成协同与证据核验 | 必学 | 2 | 8 | app.prompt.context, app.rag.grounded |
| RSC-C33 引用生成与句级/声明级归因 | RAG 架构、生成协同与证据核验 | 必学 | 2 | 8 | app.rag.grounded, ev.eval.generation |
| RSC-C34 事实验证、冲突处理与拒答 | RAG 架构、生成协同与证据核验 | 必学 | 2 | 8 | app.rag.grounded, ev.eval.rag |
| RSC-C35 不确定性、幻觉检测与校准 | RAG 架构、生成协同与证据核验 | 重点 | 2 | 9 | app.rag.grounded, ev.eval.judge |
| RSC-C36 图、树与数据库结构化检索路由 | 结构化、多模态与 Agentic 检索 | 重点 | 2 | 9 | app.rag.structured, app.product.architecture |
| RSC-C37 多模态文档解析与视觉检索 | 结构化、多模态与 Agentic 检索 | 必学 | 2 | 9 | app.rag.multimodal, core.mm.vlm |
| RSC-C38 多模态证据融合与长文档聚合 | 结构化、多模态与 Agentic 检索 | 重点 | 2 | 8 | app.rag.multimodal, core.mm.alignment |
| RSC-C39 推理-检索循环、工具接口与停止条件 | 结构化、多模态与 Agentic 检索 | 必学 | 2 | 8 | app.rag.agentic, core.reasoning.tools |
| RSC-C40 多跳分解、迭代检索与证据追踪 | 结构化、多模态与 Agentic 检索 | 必学 | 2 | 8 | app.rag.agentic, core.reasoning.cot |
| RSC-C41 搜索策略学习、RL 与信用分配 | 结构化、多模态与 Agentic 检索 | 进阶 | 2 | 8 | app.rag.agentic, core.reasoning.rl |
| RSC-C42 多代理编排、预算与安全边界 | 结构化、多模态与 Agentic 检索 | 重点 | 3 | 12 | app.rag.agentic, agt.multi.failure, app.prompt.injection |
| RSC-C43 分层评测集与检索/RAG 评测体系 | 评估、实验与持续改进闭环 | 必学 | 3 | 14 | app.rag.eval, ev.eval.rag, ev.eval.theory |
| RSC-C44 LLM 裁判、人评与标注质量 | 评估、实验与持续改进闭环 | 必学 | 2 | 9 | ev.eval.judge, ev.eval.human |
| RSC-C45 忠实性、幻觉、拒答与安全评估 | 评估、实验与持续改进闭环 | 必学 | 2 | 8 | ev.eval.generation, ev.eval.safety |
| RSC-C46 在线 A/B、Interleaving 与长期效应 | 评估、实验与持续改进闭环 | 必学 | 2 | 9 | ev.eval.stats, ev.eval.dynamic |
| RSC-C47 端到端失败归因与消融实验 | 评估、实验与持续改进闭环 | 必学 | 2 | 10 | ev.res.experiment, ev.res.repro |
| RSC-C48 合成数据、污染与鲁棒性压力测试 | 评估、实验与持续改进闭环 | 重点 | 3 | 14 | ev.eval.dynamic, fnd.ml.shift, ev.res.repro |
| RSC-C49 分布式索引与查询服务架构 | 搜索/RAG 平台、治理与技术判断 | 必学 | 2 | 12 | app.rag.production, sys.inf.serving |
| RSC-C50 容量规划、缓存与延迟/成本预算 | 搜索/RAG 平台、治理与技术判断 | 必学 | 3 | 16 | app.rag.production, sys.inf.engine, app.product.api |
| RSC-C51 多租户权限、隐私与访问隔离 | 搜索/RAG 平台、治理与技术判断 | 必学 | 2 | 11 | app.rag.production, ev.safe.privacy |
| RSC-C52 可靠性、容灾、新鲜度与一致性 | 搜索/RAG 平台、治理与技术判断 | 重点 | 2 | 11 | app.rag.production, sys.inf.reliability |
| RSC-C53 语料投毒、提示注入与供应链安全 | 搜索/RAG 平台、治理与技术判断 | 重点 | 3 | 14 | app.rag.production, app.prompt.injection, ev.safe.attack |
| RSC-C54 评测发布治理、审计与合规证据 | 搜索/RAG 平台、治理与技术判断 | 必学 | 2 | 11 | app.rag.production, ev.safe.governance |
| RSC-C55 技术路线、自建/采购与职业判断 | 搜索/RAG 平台、治理与技术判断 | 选修 | 3 | 16 | app.product.architecture, ev.res.method, app.rag.production |

## 3. 知识缺口与补齐记录

审计发现 6 处“能力有要求、主题有目录，但现有单元深度不足以支撑推导、实验与生产判断”的缺口，全部回补到 `apps` 域 `rag` 相关主题下，未新建主题：

| 新知识单元 | 所属主题 | 内容与补齐理由 |
| --- | --- | --- |
| `app.rag.dense.sparse` | `app.rag.dense` | 学习型稀疏（SPLADE）与多向量/后期交互（ColBERT/ColBERTv2）的表示、索引与延迟成本对比；支撑 RSC-C17 与混合召回判断。 |
| `app.rag.hybrid.planner` | `app.rag.hybrid` | 搜索 Planner 的结构化计划、约束解码、早停、SFT/DPO、意图保真与预算控制；支撑 RSC-C21 查询规划能力。 |
| `app.rag.rerank.bias` | `app.rag.rerank` | 位置偏差、点击模型、倾向性加权/IPS 无偏排序、随机化与反馈回路；支撑 RSC-C26 点击去偏与排序评估。 |
| `app.rag.eval.online` | `app.rag.eval` | 在线搜索 A/B、Interleaving、switchback、样本量、长期效应与多重比较；支撑 RSC-C46 在线实验能力。 |
| `app.rag.production.cluster` | `app.rag.production` | 分布式搜索索引/查询服务、分片副本、不可变段与合并、过滤下推、删除传播、fan-out 与容量模型；支撑 RSC-C49/C50。 |
| `app.rag.arch.generative` | `app.rag.arch` | 生成式检索与生成式排序、语义 ID、约束解码、更新/校准/成本边界；支撑 RSC-C22/C28 前沿判断。 |

除此之外，其余能力均有 2–3 个已发布主题支撑，主题下单元均满足理论结构门禁（≥6000 非空白字符、≥1200 汉字、≥5 公式、≥2 表格、≥1 代码块、≥2 内部链接、≥2 来源、九类标题与证据类型标记）。

## 4. 路径升级与覆盖验证

- `rag-search` 路径由 4 阶段 / 21 核心主题升级为 6 个核心阶段 / 47 核心主题，另有 2 个进阶组（6 主题）、2 个前沿组（3 主题）与 16 道面试重点。
- `node scripts/recompute-path-prereqs.mjs` 重算先修闭包；`validateKnowledge` errors 0 / warnings 0。
- 61/61 个职业关联主题被 `rag-search` 路径或先修闭包覆盖，全部状态为已发布。
- `node scripts/theory-report.mjs --domain apps --strict --write-coverage`：expected 149 / present 149、topics 26/26、units 119/119、issues 0；`node scripts/apps-audit.mjs --write`：issues 0 / warnings 0。

## 5. 剩余缺口与边界

- 本指南按任务要求只建设理论、分析、推导与判断能力，不包含可运行工程代码、Demo 或真实系统压测；能力检验任务以“可复现实验设计、手算、对比报告”的形式给出。
- 30 条官方岗位样本集中在 2026-12 可访问的英文与中文企业官方渠道；不能覆盖全部地区与公司，企业特定条件已在 `sources` 页与 `research-log.md` 中与行业通用能力分开。
- 生成式检索/排序、搜索 Agent RL、长上下文与检索边界等前沿仍处于快速演进期，以“观察/试点 + 开放问题 + 复评信号”标注，不写成稳定标准。

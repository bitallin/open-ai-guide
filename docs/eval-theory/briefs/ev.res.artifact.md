# 写作简报 · 论文、模型卡、数据卡与开源

- 主题 ID：`ev.res.artifact`
- 所属方向：`ev.res` · 科学研究方法与实验理论
- 主题页文件：`src/content/handbook/eval/res/artifact.md`
- 单元目录：`src/content/handbook/eval/res/artifact/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：ev.res.method, ev.res.repro
- 相关主题：ev.safe.defense, ev.res.ethics, core.pretrain.reports, ev.res.integrity
- 方向调研笔记：`docs/eval-theory/research/ev.res.md`（若存在，请先阅读其中的前沿、边界与来源建议）

## 主题摘要（来自知识数据）

研究产出不仅是分数，还包括可审计、可复用的文档与资产。主题覆盖论文报告规范、模型卡、数据卡、系统卡、开源许可与发布策略；核心问题是透明披露如何既让下游评估适用性、复现结果，又控制隐私、安全和双重用途风险。

## 本模块知识单元（按顺序写独立文件）

### 1. 论文结构与可审计报告（`ev.res.artifact.paper`）
- 文件：`src/content/handbook/eval/res/artifact/paper.md`
- order：1
- 摘要：论文应明确问题、方法、实验设置、结果、局限与伦理声明，偏离预注册要解释。需报告数据来源与许可、模型规模、训练预算、提示、解码和评测脚本；负结果、失败案例与计算成本同样重要；NeurIPS 等会议 checklist 可作为自查工具。
- 必须覆盖的要点：
  - 写清问题、方法、实验设置、结果、局限与伦理声明，说明预注册偏离
  - 报告数据来源/许可、模型规模、训练成本、提示、解码与评测脚本
  - 负结果、失败案例与计算成本同样应披露，避免只展示最佳曲线
  - 使用 NeurIPS 等论文清单做结构化自查，逐项说明或豁免
  - 论文报告应对齐 REFORMS：数据来源、划分、模型选择流程与失败运行；需披露 AI 使用范围
- 绑定来源 ID：neurips-paper-checklist、nature-repro-2016、reforms-2024、integritybench-2026

### 2. 模型卡：用途、性能、偏差与局限（`ev.res.artifact.model`）
- 文件：`src/content/handbook/eval/res/artifact/model.md`
- order：2
- 摘要：模型卡记录预期用途、训练数据、评估分群、偏差、风险与使用边界。它应报告整体指标之外的分组性能与校准，帮助下游判断适用性，并随模型版本更新。模型卡是披露工具，不能替代安全评估与外部审计。
- 必须覆盖的要点：
  - 记录预期用途、训练数据、评估指标、分组性能、偏差与局限
  - 报告整体与分群结果，帮助下游判断模型是否适合目标人群和场景
  - 随模型更新版本化，避免卡与权重/评测版本错配
  - 模型卡是透明披露工具，不替代红队、安全评估或第三方审计
  - 模型卡扩展到系统卡与模型版本/评测版本绑定；EU AI Act 透明度与版权披露要求纳入发布文档
- 绑定来源 ID：modelcards-2018、gpt4-2023、gpt4o-2024、model-openness-2024、eu-ai-act-2024

### 3. 数据卡与数据集文档（`ev.res.artifact.data`）
- 文件：`src/content/handbook/eval/res/artifact/data.md`
- order：3
- 摘要：Datasheets for Datasets 记录数据集动机、构成、采集流程、标注、清洗、用途与分发方式。数据卡应说明个人/敏感数据、同意、许可证与已知偏差，并记录版本、去重和污染检查，方便复现与风险审计；数据集的退役与更正也需文档化。
- 必须覆盖的要点：
  - 记录动机、构成、采集流程、标注过程、清洗规则、用途与分发方式
  - 说明个人数据、敏感信息、同意基础、许可证与已知群体偏差
  - 记录版本、去重、污染检查与基线划分，支持复现与风险审计
  - 建立数据集的更正、召回、退役与使用限制机制
  - 数据文档需记录 DCLM 式数据配方/许可、USCO 训练数据版权与 EU AI Act 数据治理，支持来源审计
- 绑定来源 ID：datasheets-2018、dclm-2024、usco-ai-copyright-2025、eu-ai-act-2024

### 4. 开源许可、发布策略与供应链（`ev.res.artifact.open`）
- 文件：`src/content/handbook/eval/res/artifact/open.md`
- order：4
- 摘要：开源发布要区分代码、权重、数据与文档的不同许可，明确商用、修改与再分发权限。发布前需评估双重用途、隐私与安全风险，可采用分级发布、受控访问或延迟发布；依赖声明、数据/模型来源与签名有助于供应链可信度。开放不等于零风险。
- 必须覆盖的要点：
  - 代码/权重/数据/文档可分别采用不同许可，需明确商用、修改与再分发权
  - 发布前评估双重用途、隐私泄露与安全风险，选择开放、受控或延迟策略
  - 使用许可选择工具与数据卡记录来源、许可证和限制
  - 依赖声明、版本锁定、签名与供应链审查提升下游可信度
  - 开源发布需用模型开放度分级、开放权重策略与训练数据版权/许可边界说明可复用范围与风险
- 绑定来源 ID：choosealicense、cc-licenses、model-openness-2024、usco-ai-copyright-2025、eu-ai-act-2024

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `modelcards-2018` · paper · 2018 · Model Cards for Model Reporting — Margaret Mitchell et al.；同行评议；Model Cards 原始论文 https://arxiv.org/abs/1810.03993
- `datasheets-2018` · paper · 2018 · Datasheets for Datasets — Timnit Gebru et al.；同行评议；Datasheets for Datasets 原始论文 https://arxiv.org/abs/1803.09010
- `neurips-paper-checklist` · docs · 2024 · NeurIPS Paper Checklist — NeurIPS；会议论文自查清单 https://neurips.cc/public/guides/PaperChecklist
- `reforms-2024` · paper · 2023 · REFORMS: Reporting Standards for Machine Learning Based Science — Sayash Kapoor, Emily Cantrell, Kenny Peng et al.；同行评议期刊（Science Advances 2024-05-03；arXiv 2023）；ML 科学研究报告清单 REFORMS https://arxiv.org/abs/2308.07832v2
- `gpt4o-2024` · report · 2024 · GPT-4o System Card — OpenAI；技术报告/系统卡；原生任意模态输入输出与实时语音（部分细节未公开） https://arxiv.org/abs/2410.21276
- `dclm-2024` · paper · 2024 · DataComp-LM: In search of the next generation of training sets for language models — Li et al.；同行评议（NeurIPS 2024 Datasets & Benchmarks Track Poster）；DCLM 数据筛选与开放数据集（DCLM-BASELINE）及缩放分析 https://arxiv.org/abs/2406.11794
- `usco-ai-copyright-2025` · report · 2025 · Copyright and Artificial Intelligence, Part 3: Generative AI Training (Pre-Publication Version) — U.S. Copyright Office；官方报告（2025-05-09 预发布版）；生成式 AI 训练与版权 https://www.copyright.gov/ai/
- `eu-ai-act-2024` · standard · 2024 · Regulation (EU) 2024/1689 laying down harmonised rules on artificial intelligence (Artificial Intelligence Act) — European Parliament and Council of the European Union；欧盟法规原文；风险分级与义务 https://eur-lex.europa.eu/eli/reg/2024/1689/oj
- `model-openness-2024` · paper · 2024 · The Model Openness Framework: Promoting Completeness and Openness for Reproducibility, Transparency, and Usability in Artificial Intelligence — Matt White, Ibrahim Haddad, Cailean Osborne et al.；预印本（2024-03）；模型开放度框架 MOF https://arxiv.org/abs/2403.13784v6
- `integritybench-2026` · paper · 2026 · IntegrityBench: Can LLMs Be Trusted as Co-Scientists? A Research Integrity Benchmark — Sai Sidhanth Manoharan Jayanthi, Yash Tripathi, Silu Sharma et al.；同行评议（NeurIPS 2026 Main，abs comment）；LLM 作为 co-scientist 的研究诚信基准 https://arxiv.org/abs/2608.12345v2
- `nature-repro-2016` · report · 2016 · 1,500 scientists lift the lid on reproducibility — Monya Baker；Nature 新闻调查（非同行评议研究）；可复现性危机证据 https://www.nature.com/articles/533452a
- `gpt4-2023` · report · 2023 · GPT-4 Technical Report — OpenAI；技术报告（预印本）；规模扩展与可预测性能讨论，未披露细节 https://arxiv.org/abs/2303.08774
- `choosealicense` · docs · 2024 · Choose an Open Source License — GitHub；开源许可证选择指南 https://choosealicense.com/
- `cc-licenses` · docs · 2024 · About CC Licenses — Creative Commons；开放许可说明 https://creativecommons.org/licenses/

单元绑定来源：
- `cc-licenses` · docs · 2024 · About CC Licenses — Creative Commons；开放许可说明 https://creativecommons.org/licenses/
- `choosealicense` · docs · 2024 · Choose an Open Source License — GitHub；开源许可证选择指南 https://choosealicense.com/
- `datasheets-2018` · paper · 2018 · Datasheets for Datasets — Timnit Gebru et al.；同行评议；Datasheets for Datasets 原始论文 https://arxiv.org/abs/1803.09010
- `dclm-2024` · paper · 2024 · DataComp-LM: In search of the next generation of training sets for language models — Li et al.；同行评议（NeurIPS 2024 Datasets & Benchmarks Track Poster）；DCLM 数据筛选与开放数据集（DCLM-BASELINE）及缩放分析 https://arxiv.org/abs/2406.11794
- `eu-ai-act-2024` · standard · 2024 · Regulation (EU) 2024/1689 laying down harmonised rules on artificial intelligence (Artificial Intelligence Act) — European Parliament and Council of the European Union；欧盟法规原文；风险分级与义务 https://eur-lex.europa.eu/eli/reg/2024/1689/oj
- `gpt4-2023` · report · 2023 · GPT-4 Technical Report — OpenAI；技术报告（预印本）；规模扩展与可预测性能讨论，未披露细节 https://arxiv.org/abs/2303.08774
- `gpt4o-2024` · report · 2024 · GPT-4o System Card — OpenAI；技术报告/系统卡；原生任意模态输入输出与实时语音（部分细节未公开） https://arxiv.org/abs/2410.21276
- `integritybench-2026` · paper · 2026 · IntegrityBench: Can LLMs Be Trusted as Co-Scientists? A Research Integrity Benchmark — Sai Sidhanth Manoharan Jayanthi, Yash Tripathi, Silu Sharma et al.；同行评议（NeurIPS 2026 Main，abs comment）；LLM 作为 co-scientist 的研究诚信基准 https://arxiv.org/abs/2608.12345v2
- `model-openness-2024` · paper · 2024 · The Model Openness Framework: Promoting Completeness and Openness for Reproducibility, Transparency, and Usability in Artificial Intelligence — Matt White, Ibrahim Haddad, Cailean Osborne et al.；预印本（2024-03）；模型开放度框架 MOF https://arxiv.org/abs/2403.13784v6
- `modelcards-2018` · paper · 2018 · Model Cards for Model Reporting — Margaret Mitchell et al.；同行评议；Model Cards 原始论文 https://arxiv.org/abs/1810.03993
- `nature-repro-2016` · report · 2016 · 1,500 scientists lift the lid on reproducibility — Monya Baker；Nature 新闻调查（非同行评议研究）；可复现性危机证据 https://www.nature.com/articles/533452a
- `neurips-paper-checklist` · docs · 2024 · NeurIPS Paper Checklist — NeurIPS；会议论文自查清单 https://neurips.cc/public/guides/PaperChecklist
- `reforms-2024` · paper · 2023 · REFORMS: Reporting Standards for Machine Learning Based Science — Sayash Kapoor, Emily Cantrell, Kenny Peng et al.；同行评议期刊（Science Advances 2024-05-03；arXiv 2023）；ML 科学研究报告清单 REFORMS https://arxiv.org/abs/2308.07832v2
- `usco-ai-copyright-2025` · report · 2025 · Copyright and Artificial Intelligence, Part 3: Generative AI Training (Pre-Publication Version) — U.S. Copyright Office；官方报告（2025-05-09 预发布版）；生成式 AI 训练与版权 https://www.copyright.gov/ai/

## 技术演进上下文

- 阶段「核心瓶颈」：可复现性危机集中暴露：代码与数据缺失、超参和随机种子未记录、依赖环境漂移、评测脚本不一致；同时 p-hacking、HARKing、只在最佳种子或最佳数据集上报告结果，以及 LLM 算力对比不公平（预算/数据/调参次数不匹配）使结论难以累积。（局限：补做复现成本高、激励不足；论文页数限制和激烈竞赛进一步压缩方法披露。）
- 阶段「技术突破」：制度化工具出现：NeurIPS ML 可复现性清单与论文 checklist、实验追踪（W&B）与配置版本化、PyTorch 随机性文档、OSF 预注册、开放数据与 artifact 评审。模型卡、数据卡与系统卡把用途、偏差、许可和版本记录标准化；bootstrap 与误差棒成为评估报告惯例。（局限：清单可能流于形式，私有模型/数据无法完全开放；模型卡和系统卡未必被下游真正阅读或验证。）
- 阶段「当前主流」：主流研究实践包括：预注册分析计划（或实验登记）、配对/分层 bootstrap 置信区间、效应量与功效报告、多重比较校正、固定随机种子与多次运行、公开代码/数据/提示、使用实验追踪和论文清单；AI 论文普遍附模型卡或系统卡，评估强调误差棒和污染控制。（局限：执行质量参差，计算与隐私限制让完全开放困难；统计规范在会议之间仍不统一。）
- 阶段「前沿探索」：2025–2026 前沿关注缩放律外推的可信度与拟合 uncertainties、LLM 辅助系统综述与文献筛选的风险、Agent 自动化实验的可审计性、模型评估的可复现性（私有 API 与版本漂移）、数据许可与双重用途审查，以及在开放科学与安全控制之间建立分级发布规范。（局限：自动化研究与 LLM 辅助综述带来幻觉引用、选择性综合与责任归属问题，尚无成熟标准。）
- 阶段「开放问题」：开放问题包括：小规模缩放律在何种区间、指标与数据分布下能可靠外推到前沿规模；如何为 LLM 驱动的研究自动化建立可审计的假设—证据链与复现标准；模型卡/数据卡是否真正改变下游风险决策；以及双重用途研究与开放科学之间如何制定可操作的发布阈值与审查流程。（局限：这些问题涉及方法学、激励结构与制度设计，缺少跨学科长期数据与统一评估。）

## 岗位路径出现位置

- 大模型数据工程师（`data`）：核心阶段 · 清洗、去重、隐私与合规
- 大模型算法研究员（`researcher`）：进阶 · 科学产出与伦理
- AI 评估与安全工程师（`eval-safety`）：进阶 · 研究质量与证据

## 写作要求

严格遵循 `docs/eval-theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain eval` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。

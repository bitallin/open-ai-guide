# 数学与 AI 基础理论研究员职业指南 · 知识缺口审计与补齐

- 日期：2026-12-27
- 目标：逐项核对 48 项能力所需知识主题/单元的支撑，复用全站唯一知识页面，不复制正文。
- 结果：职业模型 47 个去重知识主题全部被 `foundations` 路径或先修闭包覆盖；`knowledge-report` errors 0 / warnings 0；`theory-report --domain foundations --strict` issues 0（37 主题/167 单元）；`docs/theory/coverage.md` 已更新。

## 1. 审计前状态

- 全站知识基线：6 领域 / 25 方向 / 231 主题 / 1,064 单元 / 1,704 条来源；foundations 领域 34 主题 / 155 单元。
- `foundations` 路径原定位偏通识/传统 ML，缺少三个岗位核心方向：
  1. **博弈论、机制设计与社会选择**：偏好聚合/Arrow/Gibbard、激励相容/Myerson/VCG、均衡与多智能体，是理解 RLHF/偏好聚合、机制设计、多智能体对齐/合谋的基础；原仅零散提及，无独立主题/单元。
  2. **形式化数学与证明工程**：依赖类型/命题即类型、Lean 4/mathlib、自动形式化与神经证明器、形式规格/验证/安全案例，是 AI4Math、数学推理、可验证规格与安全论证的基础；原仅在 NLP 形式语言等零散覆盖，不足以支撑岗位能力。
  3. **学习动力学与特征学习**：平均场/Wasserstein 梯度流、NTK/lazy 与 feature learning、μP/参数化/宽度缩放、相变/grokking/edge-of-stability，是回答“优化找到哪个解、特征何时学到、scaling 如何外推”的核心；原 `fnd.dl.theory` 仅覆盖逼近/NTK/景观/泛化概览，缺少动力学专题。
- 面试体系与评估/安全岗位题中需要考察 `relu` 表达能力、ICL、推理时 scaling、RLVR、机制设计、形式化审计、评估统计；现有知识页缺少可链接的深度单元支撑。

## 2. 补齐内容（3 个新主题 + 12 个新单元 + 31 条来源）

| 主题 | 单元 | 页面 | 主要支撑能力 | 非空白字符 |
| --- | --- | --- | --- | ---: |
| `fnd.math.game`（新主题，4 单元） | `normal-form` 策略博弈、纳什均衡与混合策略 | `src/content/handbook/foundations/math/game/normal-form.md` | C06、C37、C38 | 6,975 |
| `fnd.math.game` | `mechanism` 机制设计、显示原理与激励相容 | `.../game/mechanism.md` | C06、C38、C39 | 8,957 |
| `fnd.math.game` | `social-choice` 社会选择、偏好聚合与 AI 对齐 | `.../game/social-choice.md` | C06、C37、C39 | 7,416 |
| `fnd.math.game` | `cooperative` 合作博弈、核与 Shapley 值 | `.../game/cooperative.md` | C06、C37、C38 | 7,575 |
| `fnd.math.proof`（新主题，4 单元） | `dependent-type` 依赖类型、命题即类型与证明项 | `.../proof/dependent-type.md` | C07、C42、C45 | 7,878 |
| `fnd.math.proof` | `lean-mathlib` Lean 4、mathlib 与证明工程 | `.../proof/lean-mathlib.md` | C07、C45、C36 | 6,192 |
| `fnd.math.proof` | `autoformalization` 自动形式化、神经证明器与 AI for Math | `.../proof/autoformalization.md` | C07、C36、C45 | 7,089 |
| `fnd.math.proof` | `verified-ai` 形式化规格、运行时监控与安全案例 | `.../proof/verified-ai.md` | C07、C42、C39、C40 | 7,707 |
| `fnd.dl.dynamics`（新主题，4 单元） | `mean-field` 平均场极限、Wasserstein 梯度流与特征演化 | `.../dl/dynamics/mean-field.md` | C18、C19、C20 | 7,500 |
| `fnd.dl.dynamics` | `parameterization` 参数化、宽度缩放与 μP/Tensor Programs | `.../dl/dynamics/parameterization.md` | C18、C19、C23 | 9,251 |
| `fnd.dl.dynamics` | `feature-regime` 惰性/丰富区、NTK 与特征学习 | `.../dl/dynamics/feature-regime.md` | C12、C18、C19 | 8,289 |
| `fnd.dl.dynamics` | `phase-stability` 边缘稳定性、Grokking、涌现与相变 | `.../dl/dynamics/phase-stability.md` | C17、C20、C23 | 8,179 |

同步更新：

- `src/data/knowledge/sources.json`：新增 31 条来源（1,704 → 1,735），覆盖博弈/机制/社会选择（von Neumann–Morgenstern、Nash、Myerson、Gibbard、Arrow、Shapley、Roughgarden、LLM 机制设计/代表性社会选择/对齐社会选择等）、Lean/形式化/AI4Math（Lean 4、mathlib、LeanDojo、DeepSeek-Prover-V2、Kimina、Goedel、AlphaProof、AI4Math 综述、AI 生成数学危机、验证器综述）、学习动力学（平均场、feature learning、kernel regime、edge of stability、μP 全局收敛、统计物理）等。
- `src/data/knowledge/domains/foundations.json`：`fnd.math` 方向 6 → 8 主题，`fnd.dl` 方向 8 → 9 主题；更新方向 `question`/`summary`/`outcomes`；`fnd.dl.dynamics` 的 `requires` 与 `related` 去重。
- 新主题页：`src/content/handbook/foundations/math/game.md`、`.../math/proof.md`、`.../dl/dynamics.md`；12 个单元页全部满足理论内容标准（≥6000 非空白字符、≥5 公式、≥2 来源链接、≥2 内部知识链接、代码/表格/自测/误区/前沿/参考）。
- `src/data/knowledge/storylines.json`：`story.fnd.math`、`story.fnd.dl` 增补 game/proof/dynamics 的主流/前沿/开放问题/2 条并行 thread。
- `paths.json`：`foundations` 路径升级为 6 个核心阶段共 49 个主题、2 个进阶组（7 主题）、3 个前沿组（3 主题）、16 条面试重点与 4 项 mastery；运行 `recompute-path-prereqs.mjs` 重算 17 条路径。
- `docs/theory/coverage.md`：由 `theory-report --write-coverage` 更新为 37 主题 / 167 单元 / issues 0。

## 3. 审计后状态

- 知识：6 领域 / 25 方向 / **234 主题 / 1,076 单元 / 1,735 条来源**；25 条演进主线；17 条岗位路径；`knowledge-report` errors 0 / warnings 0 / coverage 100% / reachable 232/234。
- foundations 理论：5 方向 / **37 主题 / 167 单元**，`theory-report --domain foundations --strict` issues 0；12 个新单元字符/汉字/公式/来源/内链全部合格。
- 职业指南：47 个去重职业主题、220 个关联单元（按能力主题并集计），47/47 被 `foundations` 路径或先修闭包覆盖，全部已发布。
- 语义/质量修正：清理“策略proof”等误写；修正 Myerson 手动示例、feature-regime 投影公式、dependent-type 自测题；修复 LaTeX 控制字符转义（`\frac`→formfeed 等）导致的 6 个 KaTeX 错误；修复 `source/` 链接为 `source:`；纠正 over-claim 引用边界（如 `no-free-checker-2026` 为机器人策略验证器综述，仅在安全/监控语境引用）。

## 4. 仍未补齐/观察项

- 高校课程（如具体学校课程编号/讲次）未作为独立知识单元纳入；指南以权威课程 track 与经典教材/论文为学习入口，具体课程清单在 `frontier.json` 的 sourceTracks 中列方向，后续可按季度补充 syllabus 链接。
- 部分 2025–2026 预印本（feature learning/edge-of-stability/社会选择/评估心理测量）证据仍在快速迭代；未新建独立单元的前沿工作通过 `mathai-frontier.json` 与已有主题页的“前沿”小节跟踪，后续如稳定可升级为主题/单元。
- 工程实战、运行代码与 Demo 按任务范围明确排除；评估/形式化/训练异常练习以纸面推导、证明/反例、审计与判别实验设计为主。

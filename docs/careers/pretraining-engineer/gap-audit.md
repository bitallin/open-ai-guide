# 岗位能力—知识覆盖与缺口审计

- 日期：2026-12-25
- 对象：35 项能力（PT-C01…PT-C35）映射到 78 个知识主题、352 个知识单元。
- 结论：35/35 项能力具备 ≥2 个已发布主题支撑；78/78 主题状态为 `published`，均有学习目标与检验任务。未发现“能力无知识支撑”的硬缺口；发现 2 处前沿深度不足并在所属知识方向补齐，另有 3 项属于边界/选修并记录理由。

## 1. 自动覆盖结果

| 检查 | 结果 |
| --- | --- |
| 能力映射到 ≥2 个主题 | 35 / 35 |
| 能力有可观察学习目标 | 35 / 35 |
| 能力有检验任务 | 35 / 35 |
| 能力映射到 ≥1 道面试题 | 35 / 35 |
| 能力归入唯一学习阶段 | 35 / 35 |
| 关联主题已发布 | 78 / 78 |
| 能力依赖/阶段顺序错误 | 0 |
| 悬空主题/来源/题号/阶段引用 | 0 |

## 2. 发现并补齐的缺口

### 缺口 A：Muon 只在综述性“前沿”中被提及，缺少单元级机制与边界

- **发现**：能力 C17（优化器）与 C32（新优化器）要求理解 Muon 类矩阵正交化更新和超参迁移；但 `core.pretrain.optim.optimizers` 原文覆盖 Adam/AdamW/Adafactor/LAMB，Muon 只在模块页与 frontier 一句话出现，深度不足。
- **处理**：在 `src/content/handbook/core/pretrain/optim/optimizers.md` 增加“Muon 与矩阵正交化路线”小节，说明 Newton–Schulz/正交化直觉、权重衰减和更新尺度调整、3B/16B MoE 与 5.7T token 的作者报告、以及不能直接外推与工程成本；同步知识单元摘要、keypoint 与来源 `liu-2025-muon`，并补参考文献。
- **边界**：该小节明确“特定配方/作者报告，需独立复现”，不写成 AdamW 的普适替代。

### 缺口 B：QK-clip / MuonClip 的稳定性机制没有在稳定性单元展开

- **发现**：能力 C20（稳定性诊断）与前沿 RF5 要求理解新优化器下的 loss spike 控制；`core.pretrain.optim.stability` 覆盖梯度裁剪、Pre-LN、QK-Norm、z-loss 等，但没有 Kimi K2 的 MuonClip/QK-clip 具体机制。
- **处理**：在 `src/content/handbook/core/pretrain/optim/stability.md` 增加 Kimi K2 作者报告：1T 总参数/32B 激活 MoE、15.5T token、监控注意力 logit 并在超阈值时缩放 Q/K 投影、报告零 loss spike；同时写清阈值、长上下文/表达力影响与独立复现缺口。更新单元 keypoint 与来源 `kimi-k2-2025`。
- **边界**：标记为技术报告/作者报告；不作为无条件稳定性方案。

## 3. 经审查不需新增主题的边界项

| 能力/要求 | 既有知识支撑 | 判断 |
| --- | --- | --- |
| C25 训练可靠性、可观测性、值班/事故复盘 | `sys.train.cluster`（故障、慢卡、检查点、弹性、resilience）、`sys.train.efficiency`（MFU/goodput）、`core.pretrain.reports`、`ev.res.repro` | 可靠性是跨主题的专业实践，已有理论与方法支撑；在能力模型/面试题中显式考察，无需重复造“运维”主题。 |
| C12 数据许可、隐私、删除与治理 | `core.pretrain.sources`（含 legality 单元）、`core.pretrain.dedup`（privacy 单元）、`ev.safe.privacy`、`ev.safe.governance`、`ev.res.ethics` | 覆盖来源、隐私、治理与合规；法务判断边界明确为不由预训练工程师单独负责。 |
| C35 多模态/领域预训练迁移 | `core.mm.*`、`core.arch.moe`、`core.pretrain.scaling` | 作为选修，不把完整多模态配方纳入本岗位必修；只要求迁移原则与差异判断。 |
| C34 研究议程/开放科学 | `ev.res.method`、`ev.res.repro`、`ev.res.integrity`、`ev.res.automation` | 作为选修/长期能力；与 C29 的判断力区分。 |
| 训练数据系统高吞吐实现 | `sys.train.data`、`sys.hw.storage`、`fnd.eng.os`、`fnd.eng.hpc` | 预训练工程师需能定义约束、定位瓶颈与验收，不要求替代数据平台工程师的全部实现。 |

## 4. 残余风险

1. 78 个主题覆盖的是“文本/通用基座”预训练；多模态/语音/视频仅做迁移判断，未作为主岗位完整覆盖。
2. 可靠性、许可与跨团队协作的“组织实践”难以由单一知识主题完全替代；本指南通过工作流、交付物、场景题与门禁检验，而非只靠阅读。
3. 2025–2026 新主题（Muon、FP4、扩散 LM、长上下文并行）证据多为预印本/技术报告，需在后续季度按 `frontier` 的观察信号复核。
4. 知识正文的覆盖不等于外部人类同行评议；本次只做了作者侧审计与自动校验，未组织外部专家审稿。

## 5. 复核方式

- `node scripts/career-report.mjs --strict --write`：能力/主题/题号/阶段/来源完整性。
- `node scripts/theory-report.mjs --domain core --strict`：修改后的核心领域页面与单元仍达标。
- `node scripts/core-audit.mjs`：修改单元的结构、长度、公式、表格、链接与重复检查。
- `npm run build && npm test`：渲染页面、内部链接与断言的最终验证。

# Agent 可观测性与工具控制面（agt.infra.observability / agt.infra.tools）独立复核报告

- 复核日期：2026-12-25
- 复核范围：`agt.infra.observability` 与 `agt.infra.tools` 两个主题页及全部 8 个单元页（各 4 个），共 10 个文件
- 复核方法：完整通读 + 自动门禁（`node scripts/check-agents-topic.mjs`）+ 数值复算（node/python3）+ 来源元数据核对（`sources.json`；联网核对 W3C Trace Context、OpenTelemetry GenAI 页面与 `semantic-conventions-genai` 仓库、MCP 2025-11-25 官方规范仓库、RFC 9728、MCP 安全综述与 MCP 故障注入论文摘要）
- 统计：单元页 8 个；非空白字符约 139,913（单元页 123,316 + 主题页 16,597）；汉字约 65,935（单元页 59,429 + 主题页 6,506）

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| agt.infra.observability | 主题整体 | Pass with fixes | cost 两处 blocker（缓存盈亏平衡、重试期望模型）；其余 minor/nit；修复后可通过 |
| agt.infra.observability | 主题页 | Pass | 未发现需修复问题；SVG、四单元导航、路线/成果/前沿完整；篇幅 6,470 略超 3,000–6,000 目标（nit） |
| agt.infra.observability | agt.infra.observability.tracing | Pass | 未发现需修复问题；55 字符解析、碰撞界、采样推导与算例全部复算正确 |
| agt.infra.observability | agt.infra.observability.genai-telemetry | Pass with fixes | 伪代码缓存属性/指标名落后于当前 `semantic-conventions-genai` 仓库（minor）；其余算例与推导正确 |
| agt.infra.observability | agt.infra.observability.audit | Pass with fixes | 碰撞算例中间分子 2.499975×10^9 应为 2.49995×10^9（minor）；最终 0.291/25.3% 正确 |
| agt.infra.observability | agt.infra.observability.cost | Pass with fixes | 缓存盈亏平衡推导/示例/自测口径错误（blocker）；重试期望模型表述与 1.998 不一致（blocker）；另有 2 处 minor、1 处 nit |
| agt.infra.tools | 主题整体 | Pass with fixes | MCP 规范归属（Registry/Extensions/Elicitation）、capabilities 方向性、RFC 8693 归属三处 major；修复后可通过 |
| agt.infra.tools | 主题页 | Pass with fixes | MCP Registry/Extensions/Elicitation 被写成 2025-11-25 规范章节（major）；篇幅 10,127 超目标（minor） |
| agt.infra.tools | agt.infra.tools.registry-schema | Pass with fixes | 同上 MCP 规范归属（major）；伪代码 active/deprecated 分支不可达（minor） |
| agt.infra.tools | agt.infra.tools.mcp-gateway | Pass with fixes | capabilities 协商混淆客户端/服务端能力（major）；MCP 规范归属（major）；1/p 口径（nit） |
| agt.infra.tools | agt.infra.tools.credential-broker | Pass with fixes | 把 RFC 8693 写成 MCP OAuth 模型组成部分（major）；“上限”应为“下界”（minor）；暴露量对比口径（nit） |
| agt.infra.tools | agt.infra.tools.policy-gate | Pass with fixes | 示例一“加 0.2 得 0.945”与阈值规则不一致（minor）；Registry 归属（minor，随 major 修正） |

## 2. 逐单元发现

### agt.infra.observability.tracing 分布式追踪与 Agent span 建模

- 未发现需修复问题。
- 实质评价：trace/span 定义、55 字符 `traceparent` 解析与校验、`tracestate` 最多 32 成员/512 字符（已对照 W3C Trace Context 原文核验）、128 位与 64 位碰撞界（5.9×10^-27、1.08×10^-7）、fan-out 串行 16.0 s/并行 2.1 s/加速比 7.62、运行级失败率 1-0.9^8=57.0%、头部采样 E[X]=5 与 CV=44.7%/p≥20%、尾部采样保留比例 8.77%/12.28 GB/天/30 天 368 GB、30 s 缓冲 48.6 MB、关键路径 5.2 s 全部复算正确。三张对比表（数据保留、并发结构、采样策略）边界清楚；8 条误区均能指出假设破坏后的现象；伪代码含上下文快照、异步 worker 与迟到 span 处理，异常路径完整。与 genai-telemetry 的边界（trace 结构/采样 vs 属性/指标）明确，无长段复制。

### agt.infra.observability.genai-telemetry GenAI 语义约定与指标

- [minor] `src/content/handbook/agents/infra/observability/genai-telemetry.md:143-144,152-154` — 伪代码写 `gen_ai.usage.cache_read_tokens`/`gen_ai.usage.cache_write_tokens` 与 `gen_ai.client.token.usage`/`ttft`。核验当前 `semantic-conventions-genai` 仓库（2026-12-25）：span 属性为 `gen_ai.usage.cache_read.input_tokens`、`gen_ai.usage.cache_write.input_tokens`；token 指标为 `gen_ai.client.inference.usage.input_tokens`、`...output_tokens`、`...cache_read.input_tokens`、`...cache_write.input_tokens`、`...reasoning.output_tokens`；TTFT 对应 `gen_ai.client.inference.time_to_first_chunk`（服务端 `gen_ai.server.time_to_first_token`）；`gen_ai.client.operation.duration` 仍存在。→ 建议按固定 schema 版本改为当前名称，或在伪代码明确标注为旧版（v1.30 时代）示例；正文已说明约定处于开发态，改后更自洽。
- 其余未发现需修复问题。亮点：TTFT/ITL 分解（`L_total = TTFT + (n_out-1)·ITL`）、重试期望尝试 1.11、直方图分位数插值 1.69/9.6、请求级/尝试级错误率 2%/6.67%、5 请求成本 0.06375 与最贵请求 2.35 倍全部复算正确；`gen_ai.provider.name`/`gen_ai.system` 演进、`semconv-genai-dev` 开发态与迁库表述与仓库 README 一致；8 条误区与 6 道自测质量高。
- 数据 minor：`agents.json` 中该单元 `sources` 未列正文引用的 `langfuse-docs`（正文 :256、:287）。

### agt.infra.observability.audit 审计日志、脱敏与合规留存

- [minor] `src/content/handbook/agents/infra/observability/audit.md:103` — 原文 `50,000×49,999/(2×2^32)=2.499975×10^9/8.5899×10^9`。复算：50,000×49,999 = 2,499,950,000 = 2.49995×10^9（不是 2.499975×10^9）。最终 λ≈0.291、P≈25.3% 正确。→ 把中间分子改为 `2.49995×10^9`。
- 其余未发现需修复问题。亮点：审计事件字段与“不可静默修改”的权限/WORM/哈希链/外部锚点组合讲得清楚；留存容量 6.4 GB/天、1.152/2.336 TB、4.57%、2.38 倍、32 位截断碰撞 0.291/25.3%、64 位 6.78×10^-11、玩具哈希链 337/522/530 → 523/561、Merkle 树高 20/证明 640 B 全部复算正确；EU AI Act 高风险适用范围与“至少六个月”表述克制，NIST SP 800-61r3/AI 600-1 的定位准确；9 条误区与 6 道自测扎实。与 tracing/genai 的边界（调试遥测 vs 合规证据）明确。

### agt.infra.observability.cost Token 计费、成本归因与预算控制

- [blocker] `src/content/handbook/agents/infra/observability/cost.md:74-82,236-238,306,335-336` — 缓存盈亏平衡推导、示例二、误区 3 与自测 3 的口径错误。原文以 `T p_cw + k T p_cr ≤ k T p_in` 推出 `k ≥ p_cw/(p_in-p_cr)=1.389`，并称“至少 2 次读取才回本”；示例二把“1 次读取”的缓存成本 4.05 与不缓存 3.00 比较、“2 次读取”的 4.35 与 6.00 比较。这把 `k+1` 次缓存调用（1 写 + k 读）与 `k` 次不缓存调用相比，少算了一次 `p_in`。按本单元示例一采用的计价口径（缓存写 3.75 替代普通输入 3.00，示例一 4,000 写 token 成本 0.015 即此口径），设前缀被使用 `N` 次（首次写、其余读）：缓存成本 `3.75+(N-1)×0.30`，不缓存 `N×3.00`；`N=1` 时 3.75>3.00（亏 0.75），`N=2` 时 4.05<6.00（省 1.95，32.5%），`N=3` 时 4.35<9.00（省 4.65，51.7%）。盈亏平衡为 `N ≥ (p_cw-p_cr)/(p_in-p_cr)=3.45/2.70=1.278`，即至少 2 次使用（1 写 + 1 读）；等价地，写入后至少 1 次读取：`k ≥ (p_cw-p_in)/(p_in-p_cr)=0.75/2.70=0.278`。→ 建议统一改为“至少 2 次使用（1 次写入 + 1 次读取）/写入后 1 次读取”，并把示例二改为 2 次使用省 1.95（32.5%），同步修正 :306 与 :336。若坚持“缓存写溢价叠加在输入价上”的模型，则应比较 `(p_in+p_cw)+k p_cr` 与 `(k+1)p_in`，示例二应改为 1 次读取 7.05 vs 6.00（亏 1.05）、2 次读取 7.35 vs 9.00（省 1.65，18.3%）；但这与示例一 0.015 的缓存写成本矛盾，故建议采用前者。
- [blocker] `src/content/handbook/agents/infra/observability/cost.md:112,118,242,338` — 重试期望模型表述与公式不一致。原文“若每步还有概率 r 触发一次重试，单步期望尝试次数在无上限时为 1/(1-r)”并按 `r=0.5` 得 1.998。按字面“每步 50% 概率重试一次”，期望尝试为 `1+r=1.5`，不是 1.998；1.998 对应的是“每次尝试独立失败概率 r、失败后重试直到成功或达到 K 次”的几何模型。示例三 :242 与自测 4 :338 沿用同一表述。→ 把机制段、示例三、自测 4 改为“每次尝试独立失败概率 r，失败后重试直到成功或最多 K 次”，公式与 1.998 即成立；若要保留“仅重试一次”的语义，则公式改为 `1+r`、数字改为 1.5、成本乘 1.5。
- [minor] `src/content/handbook/agents/infra/observability/cost.md:304` — “示例一若漏算缓存写或沙箱出网，估算会低 20%–40%”与示例一不符：缓存写 0.015/0.2845=5.3%，出网 0.045/0.2845=15.8%，两者合计 21.1%，全部非模型项 43.5%。→ 改为具体数字（如“漏算缓存写、缓存读与出网合计约低 24.9%；漏算全部非模型项低 43.5%”）。
- [minor] `src/content/handbook/agents/infra/observability/cost.md:319` — 用 `source:otel-genai` 支撑“定义输入/输出 token 等属性”；该页已标注 Moved（2026-12-25 核验，正文只剩迁移提示），当前属性定义在 `source:otel-genai-repo`。→ 补引 repo（并同步 unit sources）。
- [nit] `src/content/handbook/agents/infra/observability/cost.md:147` — `C_overshoot ≤ min(Kb, Kb-(B-C0))` 在 `C0>B` 时会低估超额（此时 min 取 Kb，而真实超额 `C0+Kb-B > Kb`）；下一句 `C0+Kb-B` 才是通用式。→ 写 `max(0, C0+Kb-B)` 或注明 `C0≤B`。
- 其余未发现需修复问题。亮点：示例一互斥 token 桶与成本 0.1608/0.255/36.9%、工具/沙箱成本 0.2845、单位成功成本 0.4064、上下文二次增长 135k/470k/3.48 倍、升级策略 0.3080/0.865/0.3561、并发预留 83 个/49.8/0.20/17 个全部复算正确；FOCUS 字段与 list/contracted/effective/billed 对账差异来源清楚；9 条误区质量高。

### agt.infra.tools.registry-schema 工具注册表与 schema 版本管理

- [major] `src/content/handbook/agents/infra/tools/registry-schema.md:23,74,221,245,251`（同源表述见 `mcp-gateway.md:68,92,226,251,258`、`policy-gate.md:231,256`、`tools.md:76,98`） — 原文称“MCP 2025-11-25 规范已包含 Registry、Extensions 与工具元数据相关章节”“规范已把 Registry、Extensions、工具元数据与授权等纳入章节”。核验 MCP 官方仓库 `docs/specification/2025-11-25/changelog.mdx`（2026-12-25）：2025-11-25 的 Key Changes 列出的是 experimental Tasks、Elicitation 增强（URL mode/枚举/默认值）、OAuth 发现对齐 RFC 9728/OIDC Discovery、icons/工具名指引等（`basic/authorization.mdx` 另要求 RFC 8707 资源指示器）；规范目录无 Registry/Extensions 章节。`docs/extensions/overview.mdx` 明确 Extensions 是可选扩展（experimental/beta/stable 生命周期），`docs/registry/about.mdx` 明确 MCP Registry 处于 preview；二者是 MCP 文档站的独立顶层栏目，不在 2025-11-25 规范正文。Elicitation 在 2025-06-18 已存在（`docs/specification/2025-06-18/client/elicitation.mdx`），2025-11-25 是增强而非新增；`tools/list` 自 2024-11-05 起已是协议能力，并非 2025-11-25 才“不再只是应用内约定”。→ 建议改为“2025-11-25 规范正文新增 experimental Tasks、增强 Elicitation、补齐 OAuth 发现与工具元数据（icons/工具名指引）；Registry（preview 元数据仓库）与 Extensions（可选扩展体系）是 MCP 文档站的独立栏目，引用时标注成熟度与文档位置”。同步修正 `agents.json` 该单元 keypoint 5、主题 frontier 与 `research/agt.infra.md:23,34,42,139-140,165`（研究笔记 :202 自己标注“MCP Registry 独立文档页”待核验，却仍在 :23/:42/:139/:165 将其写成规范章节）。
- [minor] `src/content/handbook/agents/infra/tools/registry-schema.md:138-141` — 伪代码第 3 行只选 `status=active`，第 4 行又说“弃用版仅在无稳定版时回退”，第 6 行检查 `E.status=deprecated 且 now > E.sunset`，后两者不可达。→ 第 3 行改为在 `{active, deprecated}` 中选版本（优先 active/最新稳定，弃用版仅作回退），或删去第 4/6 行的弃用分支。
- 其余未发现需修复问题。亮点：用实例集合 `L(S)` 定义向后/向前兼容，表 1 对新增可选/必填/删除/枚举/重命名/仅改描述的判定与推导一致；迁移 `ln(0.01)/ln(0.4)=5.03` 周→6 周、第 4 周 0.4^4=2.56%/1,280 次/天/3,072,000 token/天、第 6 周 205 次/491,520、第 8 周 33 次/78,643、150→32 工具节省 24,780/轮与 297,360/12 轮、暴露面 88.9%、摘要碰撞界 4.3×10^-66/4.31×10^-72 全部复算正确；7 条误区与 4 道自测扎实。

### agt.infra.tools.mcp-gateway MCP 网关与协议中介

- [major] `src/content/handbook/agents/infra/tools/mcp-gateway.md:43-51,90,92,258` — capabilities 协商把客户端能力与服务端能力混成一个集合 `C* = C_c ∩ C_g ∩ ⋂ C_s`，示例把 `Elicitation` 放进上游 server 能力、把 `Resources` 放进客户端能力，并得出“公共交集只有 {Resources}，客户端看不到 Tasks 与 Elicitation”。核验 MCP 2025-11-25 `basic/lifecycle.mdx` 能力表：客户端能力为 `roots/sampling/elicitation/tasks/experimental`；服务端能力为 `prompts/resources/tools/logging/completions/tasks/experimental`。Elicitation 是客户端能力，Resources/Prompts 是服务端能力，二者不能做同一集合交集；Tasks 在客户端和服务端都有但语义方向不同。版本协商原文也是 `initialize` 中客户端发送单个 `protocolVersion`、服务器回应其支持的版本、客户端不支持则断开，不是“集合交集取最大”（网关多版本建模需注明是代理抽象）。→ 建议按方向重写：下游会话分别协商“客户端能力（gateway 作为 server 支持哪些客户端能力，如 elicitation/tasks）”与“服务端能力（gateway 作为 client 向各 server 声明哪些能力，如 sampling/roots）”；统一会话对服务端能力取交集或按 server 暴露；示例改为客户端 `{elicitation, tasks}`、server A `{tools, resources, tasks}`、server B `{resources, prompts}`，统一会话服务端能力交集 `{resources}`、客户端能力仍保留 `{elicitation, tasks}`（若网关支持）；并注明 Tasks 为 experimental。
- [major] `src/content/handbook/agents/infra/tools/mcp-gateway.md:68,92,226,251,258`（及 `tools.md:76,98`、`registry-schema.md:23,74,221,245,251`、`policy-gate.md:231,256`） — 把 Registry/Extensions 以及 Elicitation 作为“2025-11-25 新原语”写成规范章节；核验同上：Registry 是 preview 独立栏目、Extensions 是可选扩展、Elicitation 在 2025-06-18 已存在（2025-11-25 增强）、Tasks 为 experimental。→ 统一改为“2025-11-25 规范正文新增 experimental Tasks、增强 Elicitation、补齐 OAuth 发现/RFC 9728/8707 与工具元数据；Registry/Extensions 是文档站独立栏目，引用时标注 preview/扩展生命周期”。同步数据层 keypoint/frontier 与研究笔记。
- [nit] `src/content/handbook/agents/infra/tools/mcp-gateway.md:128` — “每步平均尝试次数为 `1/p=1.0526`”是无上限重试的期望；前文讨论 `k=2` 时 `E=1+(1-p)=1.05`（20 步 21.0 次/42.0 s，而非 21.05 次/42.1 s）。→ 注明“无上限重试时”或用 `k=2` 的 1.05。
- 其余未发现需修复问题。亮点：命名空间碰撞期望 4.425/泊松近似 98.8%（精确无碰撞乘积为 99.06%，单元已注明 98.8% 为泊松近似）、6 token 前缀 10,800→11,160（+3.3%）、令牌桶 20 次/5 s/2 次/s/3 次/s 过载、截断 48,000→12,000/360,000、p=0.95 n=20 的 0.3585/0.9512/0.9975、写操作 c=4 的 10 次/1 次/s 全部复算正确；故障/Tasks/降级、熔断、只读降级与写操作“结果未知”边界清楚；7 条误区与 4 道自测扎实。

### agt.infra.tools.credential-broker 凭证代理与最小权限令牌

- [major] `src/content/handbook/agents/infra/tools/credential-broker.md:23,104,236`（及 `agents.json` keypoint 5） — 原文“MCP 的 OAuth 资源服务器模型把这些标准组合起来：RFC 9728...RFC 8707...RFC 8693 令牌交换...三者配合”，学习目标/覆盖检查也把 RFC 8693 列为 MCP OAuth 模型组成。核验 MCP 2025-11-25 `basic/authorization.mdx`：核心规范要求 RFC 8707（MUST）并对齐 RFC 9728，全文未出现 RFC 8693/token exchange；在 MCP 文档中 RFC 8693 出现在独立 `docs/extensions/auth/enterprise-managed-authorization.mdx`（ID-JAG 交换）中，属于扩展。→ 改为“MCP 2025-11-25 核心授权规范要求 RFC 8707 资源指示器并对齐 RFC 9728 受保护资源元数据发现；RFC 8693 令牌交换是凭证代理在下游受众受限委托令牌场景的可选 OAuth 标准（MCP enterprise-managed authorization 扩展也使用它做 ID-JAG 交换），不是核心规范要求”。同步 keypoint 5 与主题页 :99 的表述。
- [minor] `src/content/handbook/agents/infra/tools/credential-broker.md:112` — “$L$ 就是必须规划的上限”与 :51“$L$ 就是容量规划的下界”矛盾；`L=λT` 是期望活跃租约数，应为容量基线/下界并预留峰值余量。→ 改为“下界/基线”。
- [nit] `src/content/handbook/agents/infra/tools/credential-broker.md:157` — 300 token·秒/天（10 个令牌×30 s）与 3,888,000 token·秒（1 把静态密钥×45 天）口径不同；按单个泄露令牌比较应为 30 vs 3,888,000。→ 统一比较基准或注明。
- 其余未发现需修复问题。亮点：暴露窗口 129,600/8,640、L=1,200/6,000/18,000、审计 72,000 次/h/28.8 MB/h/691.2 MB/天、W_rev=90 s、scope 交集 2/并集 4、允许/拒绝判定全部复算正确；confused deputy、RFC 8693 交换与刷新的区别、SPIFFE/Vault 分工、占位符注入与吊销窗口、8 条误区与 4 道自测扎实。

### agt.infra.tools.policy-gate 调用策略、审批与风险分级

- [minor] `src/content/handbook/agents/infra/tools/policy-gate.md:173` — 原文“若大额退款再加 0.1 升级项，R=0.845 仍低于 0.85；若金额再超阈值加 0.2，则 R=0.945”。按 :96 规则第二档再加 0.1（累计 +0.2）才得 0.945；若在 0.845 上再加 0.2 应为 `min(1,1.045)=1.0`。→ 改为“再超一档再加 0.1（累计 +0.2），R=0.945”，或明确这是替代场景而非累加。
- [minor] `src/content/handbook/agents/infra/tools/policy-gate.md:231,256` — 把 Registry 与“MCP 2025-11-25 的工具元数据”并列；Registry 是独立 preview 文档栏目，不是 2025-11-25 规范章节。→ 改为“MCP 2025-11-25 的工具元数据（icons/工具名指引）与独立文档站的 MCP Registry（preview）”。
- 其余未发现需修复问题。亮点：风险分 0.205/0.745/0.98、大额 0.945、审批容量 4,000→800/100→25、ρ=0.8、日志 86.4M 条/34.56 GB/天/3.11 TB、rug pull 窗口 600/300 与 50/25、路径/金额约束、审批绑定与决策日志全部复算正确；8 条误区与 4 道自测扎实。

## 3. 主题页发现

### agt.infra.observability 主题页（`src/content/handbook/agents/infra/observability.md`）

- 图示：内联 SVG（760×170）XML 解析合法；顶部“一次 Agent 运行：模型/工具/沙箱/子代理”通过四条连线指向 4 个编号方框，与四个单元一一对应；含 `role="img"`、`aria-labelledby`、`<title>`/`<desc>`，`<figcaption>` 为纯文本。图文一致，未发现 SVG 结构或图文矛盾。
- 导航与结构：含模块问题与学习目标（4 条）、四单元分工表（回答的问题/边界与不覆盖）、技术演进位置（`story:agt.infra` 的“理论基础→核心瓶颈→当前主流”与主线一致）、先修/关联/岗位路线、学习路线 A/B/C、4 条可观察成果、研究前沿 3 组（含 2026 官方仓库、2026 开放规范、2025/2024 官方报告与法规）、开放问题、单元阅读顺序与检查方式。链接全部 4 个单元，另有 `topic:`/`unit:`/`branch:`/`path:`/`story:` 与 5 处 `source:` 链接，全部可解析。不是单元摘要拼接：开头的“证据链分层”和“同一 trace_id/同一份用量记录”综合了追踪、审计与成本的分工。
- 问题：未发现正文需修复问题。[nit] 非空白字符 6,470，略超 3,000–6,000 目标（内容质量高，可小幅精简演进/前沿段）。数据 note：`agents.json` 中该主题 `status` 为 `practice`，页面 frontmatter 为 `published`；unit sources 同步见 §4（tracing 缺 `otel-genai`、genai-telemetry 缺 `langfuse-docs`）。

### agt.infra.tools 主题页（`src/content/handbook/agents/infra/tools.md`）

- 图示：内联 SVG（760×286）XML 解析合法；包含 Agent 客户端→2 MCP 网关→上游工具、注册表↔网关、网关→策略门→凭证代理→上游、边界框，箭头与下方“读法”文字一致；含 `role="img"`、`aria-labelledby`、`<title>`/`<desc>`、marker `defs`，`<figcaption>` 为纯文本。未发现 SVG 结构或图文矛盾。
- 导航与结构：含模块问题与学习目标（5 条）、四单元分工表、技术演进位置（`story:agt.infra` 的“早期方法→当前主流”与主线一致）、四组张力（能力/可控性、集中/延迟、短期凭据/任务连续性、严格策略/审批容量）、先修/关联/岗位路线、学习路线 A/B/C、5 条可观察成果、研究前沿 4 组（含 2025 官方规范、2026 预印本、2025 综述、2025 社区安全清单）、开放问题、单元阅读顺序与检查方式。链接全部 4 个单元，另有 `topic:`/`unit:`/`branch:`/`path:`/`story:` 与 17 处 `source:` 链接，全部可解析。不是单元摘要拼接：四组张力与“按线上症状切入”提供了跨单元综合。
- 问题：[major] `tools.md:76,98` — 与 §2 registry-schema/mcp-gateway 同源的 MCP 规范归属错误（Registry/Extensions/Elicitation 被写成 2025-11-25 规范章节/新原语），按上述统一修正；[minor] 非空白字符 10,127，明显超过主题页 3,000–6,000 目标（约 2 倍），:105-110 的阅读顺序重复了大量单元数值，建议压缩或把数值清单留在单元内；[nit] :92 列出 5 条可观察成果，content-brief 建议 2–4 条。数据 note：`agents.json` 中该主题 `status` 为 `pending`，页面 frontmatter 为 `published`；keypoint/frontier 需同步修正（见 §4）。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| agt.infra.observability.tracing | 无 | 无 | unit `sources` 未列正文引用的 `otel-genai`（数据 minor）；与 genai-telemetry 的 trace/属性边界清楚 |
| agt.infra.observability.genai-telemetry | 无 | 无 | unit `sources` 未列正文引用的 `langfuse-docs`（数据 minor）；伪代码属性/指标名 minor；与 tracing/audit/cost 边界清楚 |
| agt.infra.observability.audit | 无 | 无 | 无；与 tracing/genai/cost 边界清楚 |
| agt.infra.observability.cost | 无 | 无 | 缓存盈亏平衡与重试模型 blocker；建议 unit sources 补 `otel-genai-repo`；与 harness loop budget-control/terminal-success 边界清楚 |
| agt.infra.tools.registry-schema | 无（按 keypoints 字面） | 无 | keypoint 5 的 MCP Registry/Extensions 表述需修正（major，数据+正文）；伪代码 active/deprecated minor |
| agt.infra.tools.mcp-gateway | 无（按 keypoints 字面） | 无 | keypoint 2 的 capabilities 方向性与 keypoint 5 的新原语表述需修正（major，数据+正文）；capabilities 协商 major |
| agt.infra.tools.credential-broker | 无（按 keypoints 字面） | 无 | keypoint 5 的 RFC 8693 归属需修正（major，数据+正文）；“上限/下界”minor |
| agt.infra.tools.policy-gate | 无 | 无 | Registry 表述 minor（随 major 修正）；与 registry/gateway/credential 边界清楚 |

补充核对结果：8 个单元均实质具备九类认知要素（问题动机、定义/假设/符号、推导/机制、手算示例、对比权衡、边界反例、前沿、自测、来源）；每单元至少 7 条误区、4–6 道带答案要点的自测、至少 1 个 2024+ 来源；所有 `source:`/`unit:`/`topic:`/`branch:`/`path:`/`story:` 链接均可解析；证据类型标注（预印本/综述/官方规范/官方文档/官方报告/法规/IETF 标准/社区清单）与 `sources.json` 的 `year`/`venue`/`note` 一致，未发现误标；2024+ 来源确实支撑前沿讨论（`otel-genai-repo` 2026、`focus-spec` 2026、`nist-sp-800-61r3` 2025、`eu-ai-act-2024`、`mcp-spec` 2025、`mcp-faults-2026`、`mcp-security-survey-2025`、`prompt-injection-protocol-2025`、`rfc9728` 2025、`spiffe-overview` 2026、`owasp-llm-top10-2025`）。伪代码的复杂度结论（如 O(S)、O(λWs)、O(Σn_s)、O(|S|)、O(|rules|)、O(B)、O(log B)）与输入规模一致，除 registry-schema 的 active/deprecated 死分支外未发现逻辑错误；手算示例除 §2 指出的缓存/重试/分子/0.2 问题外均已复算正确。跨单元无长段复制（仅参考资料列表有一行重复）。

数据层同步建议（供主代理）：① `agents.json` 中 `tracing` unit sources 补 `otel-genai`，`genai-telemetry` 补 `langfuse-docs`，`cost` 若采纳建议补 `otel-genai-repo`；② 修正 `registry-schema`/`mcp-gateway`/`credential-broker` 的 keypoint 5 与 `agt.infra.tools` frontier 的 MCP Registry/Extensions/Elicitation/RFC 8693 表述；③ 修正 `research/agt.infra.md:23,34,42,64,139-141,165,168` 的同一组表述；④ 更新 `otel-genai` source note 标注“页面已迁移至 semantic-conventions-genai 仓库”；⑤ 若验收后需要，更新两个主题的 `status`。

## 5. 门禁输出

```text
$ node scripts/check-agents-topic.mjs agt.infra.observability
count: 0
files: 5 (topic + 4 units), all problems: []
stats: chars 6,470–17,128; cjk 2,769–7,772; formulas 0–134; tables 6–52;
       codeBlocks 0–2; sourceLinks 5–12; internalLinks 10–20

$ node scripts/check-agents-topic.mjs agt.infra.tools
count: 0
files: 5 (topic + 4 units), all problems: []
stats: chars 10,127–15,951; cjk 3,737–8,036; formulas 0–111; tables 6–33;
       codeBlocks 0–1; sourceLinks 8–17; internalLinks 13–28
```

两个主题门禁均 `count: 0`；无未解析链接、未知 source id、H1、标题公式、占位语、表格裸 `|` 公式或 figcaption Markdown/公式。

## 6. 必须由主代理修复的清单

1. [blocker] `src/content/handbook/agents/infra/observability/cost.md:74-82,236-238,306,335-336` — 缓存盈亏平衡把 `k+1` 次缓存调用与 `k` 次不缓存调用相比，结论“至少 2 次读取/4.35 vs 6.00/省 1.65（27.5%）”错误 — 按本单元示例一口径改为“至少 2 次使用（1 写 + 1 读）/4.05 vs 6.00/省 1.95（32.5%）”，同步示例二、误区 3、自测 3（公式 `N ≥ (p_cw-p_cr)/(p_in-p_cr)=1.278`；或写入后 1 次读取）。
2. [blocker] `src/content/handbook/agents/infra/observability/cost.md:112,118,242,338` — “每步 50% 概率重试一次”按字面期望为 1.5，与 1.998 不符 — 改为“每次尝试独立失败概率 r、失败后重试直到成功或最多 K 次”，或改公式/数字为 1+r=1.5。
3. [major] `src/content/handbook/agents/infra/tools/registry-schema.md:23,74,221,245,251`；`mcp-gateway.md:68,92,226,251,258`；`policy-gate.md:231,256`；`tools.md:76,98` — 把 Registry/Extensions/Elicitation 写成 MCP 2025-11-25 规范章节/新原语 — 按官方 `docs/specification/2025-11-25/changelog.mdx`、`docs/extensions/overview.mdx`、`docs/registry/about.mdx` 改为“规范正文：experimental Tasks、Elicitation 增强、OAuth/RFC 9728/8707、工具元数据；Registry 为独立 preview 栏目、Extensions 为可选扩展”；同步 `agents.json` keypoint/frontier 与 `research/agt.infra.md`。
4. [major] `src/content/handbook/agents/infra/tools/mcp-gateway.md:43-51,90,92,258` — capabilities 协商混淆客户端/服务端能力（Elicitation 是客户端能力，Resources/Prompts 是服务端能力），示例“公共交集只有 {Resources}”不成立 — 按 `basic/lifecycle.mdx` 的方向性能力表重写，区分客户端能力与服务端能力；版本协商注明 `initialize` 单 `protocolVersion` 语义；Tasks 标注 experimental；同步 `agents.json` 该单元 keypoint 2 的裁剪表述。
5. [major] `src/content/handbook/agents/infra/tools/credential-broker.md:23,104,236` — 把 RFC 8693 写成 MCP OAuth 资源服务器模型的组成部分 — 核验 `basic/authorization.mdx`：核心规范要求 RFC 8707 并对齐 RFC 9728，未提 RFC 8693；改为“核心规范要求 vs 代理可选 RFC 8693 交换（MCP enterprise-managed authorization 扩展也使用）”，同步 keypoint 5。
6. [minor] `src/content/handbook/agents/infra/observability/genai-telemetry.md:143-144,152-154` — 伪代码缓存属性名与指标名落后于当前 `semantic-conventions-genai` 仓库 — 改为 `gen_ai.usage.cache_read.input_tokens`/`cache_write.input_tokens`、`gen_ai.client.inference.usage.input_tokens`/`output_tokens`、`gen_ai.client.inference.time_to_first_chunk`（或标注旧版）。
7. [minor] `src/content/handbook/agents/infra/observability/audit.md:103` — 中间分子 `2.499975×10^9` 应为 `2.49995×10^9` — 直接改数字（结论 0.291/25.3% 不变）。
8. [minor] `src/content/handbook/agents/infra/observability/cost.md:304` — “漏算缓存写或沙箱出网低 20%–40%”与示例一不符 — 改为 5.3%/15.8%/合计 21.1%/全部非模型 43.5%。
9. [minor] `src/content/handbook/agents/infra/observability/cost.md:319` — 用已迁移的 `otel-genai` 支撑 token 属性定义 — 补引 `otel-genai-repo`（2026）。
10. [minor] `src/content/handbook/agents/infra/tools/registry-schema.md:138-141` — 伪代码只选 active 却保留 deprecated 回退与 sunset 检查（不可达） — 允许 `{active, deprecated}` 回退或删除死分支。
11. [minor] `src/content/handbook/agents/infra/tools/credential-broker.md:112` — “$L$ 就是必须规划的上限”与 :51“下界”矛盾 — 改为“下界/基线（并留峰值余量）”。
12. [minor] `src/content/handbook/agents/infra/tools/policy-gate.md:173` — “在 0.845 上再加 0.2 得 0.945”与 :96 的 +0.1/+0.1 规则不一致 — 改为“再超一档再加 0.1（累计 +0.2）”。
13. [minor] `src/content/handbook/agents/infra/tools.md:105-110`（及 `observability.md:89-96`） — 主题页篇幅超目标（tools 10,127、obs 6,470 非空白字符） — 压缩重复的单元数值清单，保留导航/综合。
14. [nit] `src/content/handbook/agents/infra/observability/cost.md:147` — 超额上界在 `C0>B` 时低估 — 用 `max(0, C0+Kb-B)` 或注明 `C0≤B`。
15. [nit] `src/content/handbook/agents/infra/tools/mcp-gateway.md:128` — `1/p=1.0526` 是无上限重试期望；`k=2` 时为 1.05（21.0 次/42.0 s） — 注明假设或用 1.05。
16. [nit] `src/content/handbook/agents/infra/tools/credential-broker.md:157` — 300 token·秒/天（10 个令牌）与 3,888,000 token·秒（1 把静态密钥）口径不同 — 按单个令牌比较（30 vs 3,888,000）或注明。
17. [nit] `src/content/handbook/agents/infra/tools.md:92` — 5 条可观察成果超出 content-brief 建议的 2–4 条 — 合并或精简。
18. [data minor] `src/data/knowledge/domains/agents.json` — `tracing` unit sources 缺 `otel-genai`、`genai-telemetry` 缺 `langfuse-docs`（正文实际引用）；`cost` 若采纳第 9 项补 `otel-genai-repo`；`tools` 三个单元的 keypoint 5 与主题 frontier 需按第 3/5 项修正；`otel-genai` source note 建议补“页面已迁移”。研究笔记 `docs/agents-theory/research/agt.infra.md:23,34,42,64,139-141,165,168` 同步修正。
19. [data note] `src/data/knowledge/domains/agents.json` — `agt.infra.observability.status="practice"`、`agt.infra.tools.status="pending"`，页面 frontmatter 均为 `published`；若验收后需同步数据状态请主代理确认。

## 7. 亮点与总体判断

- 两个主题的正文质量高，尤其是手算账本与失效条件：tracing 的 traceparent 解析/生日界/头部采样 CV/尾部采样缓冲、genai-telemetry 的 TTFT/重试/直方图分位、audit 的留存容量/哈希截断/Merkle 证明、registry-schema 的 `L(S)` 兼容性/迁移窗口、mcp-gateway 的碰撞/令牌桶/成功率连乘、credential-broker 的 scope 交集/租约/吊销窗口、policy-gate 的风险分/审批容量/日志量/rug pull 窗口，绝大部分数字经复算正确，且都标注了“示意配置”或“假设与口径”，没有把厂商文档或预印本最佳结果写成普适规律。
- 边界与导航做得好：四个单元各自有“覆盖检查与边界”，主题页用“证据链分层”“四组张力”“按线上症状切入”做综合，不是单元摘要拼接；SVG 结构合法、图文一致、链接全部解析；九类认知要素齐全，误区普遍能指出“假设被破坏后会发生什么”，自测均有可核对要点。
- 来源与证据等级总体准确：预印本/综述/官方规范/官方文档/官方报告/法规/IETF 标准/社区清单的标注与 `sources.json` 一致；2024+ 来源确实支撑前沿讨论（GenAI 迁库与开发态、FOCUS、NIST SP 800-61r3/EU AI Act、MCP 2025-11-25、RFC 9728/SPIFFE、MCP 故障注入与安全综述）。本次联网核验确认 `otel-genai` 页面已 Moved、`semantic-conventions-genai` 仓库使用 `semconv-genai-dev`、W3C tracestate 32 成员/512 字符、RFC 9728 为 2025-04。
- 需要主代理优先处理的是：`cost` 的两处 blocker（缓存盈亏平衡口径、重试期望模型表述），以及 `tools` 的三处 major（MCP Registry/Extensions/Elicitation 的规范归属、capabilities 协商的客户端/服务端方向性、RFC 8693 与 MCP 核心授权规范的关系）。这些不改变两个主题的整体教学价值，但会直接误导读者对计价公式与 MCP 规范成熟度/协议语义的理解，建议修复后再验收。
- 残余风险：`semconv-genai-dev` 与 MCP 规范仍在演进，修复后仍应在文中保留“按固定 schema/规范版本核对”的提示；`agents.json` 的 unit sources、keypoint/frontier 与 research 笔记需与正文同步，否则数据与正文会再次分叉；主题页 `tools.md` 篇幅偏长，建议在修复 MCP 表述时一并压缩。
- 总体判断：两个主题均建议“Pass with fixes”；修复上述 2 个 blocker 与 3 个 major（含数据/研究笔记同步）后可通过验收。无需判 Fail。

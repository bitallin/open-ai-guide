# AI Infra 工程师指南 · 建设进度与一致性记录

- 开始：2026-12-31
- 目标：10 篇 / 26 章 / 101 页；55/55 能力、52/52 职业主题、36/36 面试题、10/10 研究前沿覆盖。
- 机器规格：`guide-spec.json`；写作简报：`guide-brief.md`；课程设计：`guide-plan.md`。

## 1. 阶段与状态

| 阶段 | 内容 | 状态 |
| --- | --- | --- |
| S1 | 逆向设计、页面规格、覆盖校验（55/52/36/10） | 完成 |
| S2 | 注册 books.json、guide-report 配置、package.json 脚本、测试与文档接入 | 完成 |
| S3 | 第 1 篇 5 页（样例页，lint 通过） | 完成 |
| S4 | 第 2–3 篇（25 页） | 完成 |
| S5 | 第 4–5 篇（21 页） | 完成 |
| S6 | 第 6–7 篇（24 页） | 完成 |
| S7 | 第 8–10 篇（26 页） | 完成 |
| S8 | 全书 lint、guide-report、check、build、tests、browser | 完成 |
| S9 | 覆盖报告、最终报告、设计文档与 README 更新 | 完成 |
| S10 | 四视角全书审校与修复 | 完成 |

## 2. 分页写作批次（全部完成）

| 批次 | 篇 | 页面 |
| --- | --- | --- |
| A0 | start | what-is-ai-infra-engineer; a-day-in-ai-infra; ai-infra-history; ai-infra-first-principles; how-to-read-this-book |
| B1 | foundations | compute-bytes-and-arithmetic-intensity; queueing-littles-law-and-tail-latency; measurement-statistics-and-benchmark-inference; operating-systems-processes-and-memory; networks-rdma-and-distributed-basics |
| B2 | foundations | algorithms-complexity-and-parallel-thinking; numerical-computing-and-floating-point; transformer-attention-and-compute; moe-and-efficient-architectures; pytorch-execution-and-training-basics |
| C1 | hardware-kernels | gpu-architecture-and-execution-model; memory-hierarchy-and-vram-accounting; precision-formats-and-numerical-correctness; accelerator-landscape-and-programmability; storage-hierarchy-and-data-supply |
| C2 | hardware-kernels | interconnects-and-cluster-topology; datacenter-networks-and-collective-communication; roofline-and-bottleneck-modeling; profiling-benchmarking-and-energy; cuda-and-triton-kernel-foundations |
| C3 | hardware-kernels | attention-moe-and-fused-kernels; graph-capture-layouts-and-allocators; low-precision-kernels-and-verification; compilers-ir-and-graph-optimization; autotuning-and-automatic-kernel-generation |
| D1 | distributed-training | data-parallel-zero-and-fsdp; tensor-pipeline-and-context-parallelism; moe-training-and-expert-parallelism; activation-checkpointing-and-memory-budget; long-context-and-multimodal-training |
| D2 | distributed-training | collective-communication-and-overlap; training-frameworks-and-composed-parallelism; data-loading-determinism-and-reproducibility; mfu-goodput-and-training-cost; scaling-efficiency-and-parallel-selection; distributed-training-debugging-and-regression |
| E1 | cluster-platform | job-scheduling-gang-and-topology-placement; multi-tenant-quotas-isolation-and-fairness; capacity-planning-elasticity-and-preemption; failure-taxonomy-slow-gpus-and-silent-errors; distributed-checkpointing-and-recovery |
| E2 | cluster-platform | checkpointless-elastic-reconfiguration-and-fast-restart; observability-attribution-and-auto-remediation; node-onboarding-burn-in-and-acceptance; change-management-fault-injection-and-postmortems; cluster-network-operations-and-fabric-debugging |
| F1 | inference-serving | kv-cache-paged-attention-and-prefix-reuse; kv-cache-lifecycle-compression-and-tiering; continuous-batching-and-inference-scheduling; inference-engine-runtime-and-hardware-adaptation; quantization-and-low-precision-serving |
| F2 | inference-serving | speculative-decoding-and-parallel-decoding; distributed-inference-pd-disaggregation-and-moe; reasoning-and-test-time-scaling-serving; multimodal-and-diffusion-serving; ttft-tpot-slos-and-capacity-planning |
| F3 | inference-serving | routing-multi-tenancy-and-release-reliability; inference-gateway-and-model-routing; serving-reliability-fault-tolerance-and-cold-start |
| G1 | rl-platform | rl-infrastructure-rollout-and-training-orchestration; weight-synchronization-and-training-inference-consistency; asynchronous-rl-and-policy-lag; agentic-rl-and-environment-execution; rl-platform-observability-and-reproducibility |
| G2 | rl-platform | platform-apis-self-service-and-developer-experience; multi-cluster-multicloud-and-portability; cost-attribution-tco-and-budget-governance; power-energy-and-capacity-economics |
| G3 | rl-platform | multi-tenant-isolation-confidential-computing-and-weight-protection; permissions-supply-chain-and-audit |
| H1 | judgment | performance-hypotheses-and-causal-inference; benchmarks-regression-gates-and-reproducibility; architecture-system-co-design-and-scaling-judgment |
| H2 | judgment | hardware-generation-and-roadmap-evaluation; reliability-risk-release-and-degradation-decisions; incident-response-and-blameless-postmortems |
| H3 | judgment | cross-team-collaboration-and-knowledge-transfer; technical-writing-runbooks-and-design-reviews; build-vs-buy-and-platform-boundaries |
| I1 | frontier | frontier-map; frontier-checkpointless-and-auto-recovery; frontier-low-precision-fp8-fp4; frontier-kv-centric-and-pd-disaggregation |
| I2 | frontier | frontier-rl-infra-training-inference-consistency; frontier-moe-and-wide-ep; frontier-long-context-and-million-token |
| I3 | frontier | frontier-observability-and-auto-remediation; frontier-automatic-kernels-and-agent-optimization; frontier-energy-economics-and-heterogeneous-cloud |
| J1 | interview | interview-map; interview-foundations-and-derivations; interview-principles-and-scenarios; interview-system-design-and-followups |
| J2 | interview | capstone-challenges; career-growth-and-portfolio; ai-infra-writing-and-communication |

## 3. 术语、符号与事实约定（已执行）

- 贯穿实体：Helios Lab；Atlas（调度/容量）、Forge（训练平台）、Gate（推理网关/服务）、Loop（RL 编排）、Pulse（可观测）、Crucible（benchmark/回归）、Foundry（内核库）；模型线 Helion-8B → Helion-70B → Helion-MoE；集群 Helios-1（1,024 GPU）→ Helios-2（8,192 GPU）。
- 符号：$N, D, L, h, s, d, P_{\text{peak}}, BW, I, M, T_{\text{step}}, \eta, \lambda, \mu, \rho, R$；详见 `guide-brief.md`。
- 流程：AI1–AI6 六步闭环；面试六类 F/P/D/S/SD/FU；六挑战 C1–C6 对应 PB1–PB6。
- 证据分层：经典理论 / 行业主流 / 前沿试点 / 观察项；2025–2026 预印本明确标注。
- 所有外部链接来自 `src/data/knowledge/sources.json` 已核验清单或 guide-brief 的核验来源；不编造来源与数字。

## 4. 验收记录

- `node scripts/guide-report.mjs --role ai-infra-engineer --strict --write`：101 页、198,501 汉字（平均 1,965；约 820 分钟）；55/55 能力、52/52 主题、36/36 面试题、10/10 前沿；issues 0、warnings 0。
- `GUIDE_ROLE=ai-infra-engineer node scripts/guide-page-lint.mjs --all`：101/101 通过（无过短、无超长、无 CJK 公式、无未知标签、无断链）。
- `npm run guide:check`：23/23 通过。
- `npm run check`：0 errors / 0 warnings（346 files、49 hints）。
- `npm run build`：成功，2,482 个 HTML，Pagefind 完成。
- `npm test`：173/173 通过。
- `CHROMIUM_PATH=... npm run test:browser`：`browser checks passed`。
- 审校修复：修正首篇三本账的 $T_{\min}$ 归一化与 goodput 回滚口径；统一 Transformer 配置与 GQA 参数口径；修正 TP 分片后的每卡计算与 64k 激活；统一检查点公式的有效时间占比；修正数据并行页 Warning 条数；将 frontier-observability 压到 2,090 汉字；补齐 Tip/Callout/Quote/Disclosure/Term/AtomRef 组件覆盖。详见 `guide-final-report.md`。

## 5. 87 端口部署记录

- 部署时间：2026-12-31。旧站备份 `output/lan/previous-1798690033`，新站从 `dist/` 同步至 `output/lan/public/`，重启 `python3 -I output/lan/server.py`（`nobody`，PID 4638，PID 写入 `output/lan/server.pid`）。
- 抽查：`/guides/ai-infra-engineer/` 200 且含“10 篇 · 26 章 · 101 页”；101/101 页面 HTTP 200；`/catalog.json` 含 `guide.ai-infra-engineer`（`pages: 101`）与 101 条页面条目；未知路径 404；首页、`/guides/`、其余已上线指南与 `/careers/` 均 200。

## 6. 后续维护

- 按 `guide-final-report.md` 第 8 节执行；每季度复核 `aiinfra-frontier.json` 与第 9 篇，新增外部链接需先核验并补入 `sources.json`。

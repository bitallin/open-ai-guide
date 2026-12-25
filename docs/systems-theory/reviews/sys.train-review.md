# `sys.train` 复核记录（主 Agent 复核）

- 复核日期：2026-12-25
- 复核对象：`src/content/handbook/systems/train.md`、`src/content/handbook/systems/train/` 下 10 个主题页与 46 个单元页
- 复核方式说明：原计划由独立子 Agent 完成训练方向复核，但该子 Agent 在完成前遭遇外部 API 5 小时限额（HTTP 429）中断，未产出报告。为不阻塞验收，由主 Agent 在完成硬件/推理方向复核修复后，对训练方向执行了定向复核：自动化门禁 + 跨页数值一致性扫描 + 高风险推导/手算逐项复算。**因此本文件是主 Agent 复核记录，不等同于第三方独立审稿。**

## 自动化门禁与一致性

| 检查 | 结果 |
| --- | --- |
| 10 个主题 `node scripts/check-systems-topic.mjs <topic>` | 全部 `count: 0`，`problems: []` |
| `node scripts/theory-report.mjs --domain systems --strict` | 通过，`issues: 0`，`expected/present = 173/173` |
| `node scripts/systems-audit.mjs` | `issues: 0`，`warnings: 0`，无跨单元重复告警 |
| `node scripts/scan-systems-render.mjs` | 173 页 0 bad（修复后重新构建） |
| 跨页数字核对 | Llama 3：405B / 15.6T token / 3.79e25 FLOPs（6ND 复算）/ 16,384 H100 / MFU 38%–43% / 54 天 466 次中断（419 意外）在所有出现页一致；Megatron-LM：1T / 3,072 A100 / 502 PFLOP/s / 52%；MegaScale：175B / 12,288 GPU / 55.2% MFU；DeepSeek-V3：671B 总参 / 37B 激活 / 14.8T token / 预训练 2.664M 与全流程 2.788M H800 GPU 小时 / 557.6 万美元；ByteRobust：9,600 卡 / 97% ETTR 口径一致 |

## 复算与抽查

逐项阅读并复算了以下高风险推导与手算示例：

- `sys.train.parallel.pp`：GPipe 气泡 $(p-1)/(m+p-1)$ 推导、8 stage/32 微批 17.95%、interleaved 5.19%、激活显存 $B_mSh$ 20.97 MB 与 16/4 微批 40.3/10.1 GB、1F1B 在途 $O(p)$；
- `sys.train.moe.comm`：dispatch/combine 字节 $2Tkdb$、每 rank 16 MiB、IB 0.671 ms / NVLink 0.210 ms、容量因子流量 1.25×、DualPipe 气泡 3.5 vs 1F1B 30；`sys.train.moe.balance`：容量因子/丢弃率、EPLB 分层 LPT 负载 183→156、单专家 44.04M 参数/FP8 44.0 MB、迁移时间；
- `sys.train.memory.offload`：13B 单卡容量 182 GB、$6ND$ 6.39e14、$T_{\text{comp}}$ 16.0 s、$T_{\text{copy}}$ 4.33 s、效率 78.7%、80% 目标带宽 13.0 GB/s、D=1024 时 104 GB/s；
- `sys.train.longctx.cp`：128K/8 卡每卡 16,384 token、$V=2.147$ GB、KV 536.9 MB/67.1 MB 每卡、ZigZag 伪代码与 ring/Ulysses 字节口径；
- `sys.train.cluster.checkpoint`：980 GB 检查点、1,024 rank 每 rank 0.957 GB、Young/Daly $T^*=\sqrt{2C\mu}$ 与 6.45%/7.34% 损失、带宽可行性与 RTO；
- `sys.train.efficiency.goodput`/`mfu`/`throughput`/`roofline`：MTBF 50,670/3.09 h、1,296/466=2.78 h、per-token 成本与 6ND 口径、131K 注意力二次项占比 133%、43%/41%/38% 工期回代、70B 网络平衡点 275.6 GB 与 bisection 1.6 TB/s；
- `sys.train.rl-infra.weightsync`：7B/70B 重排与全量 AllGather 字节、16→4 副本 3.75× 通信差、BF16→FP8 转换 70/117 ms；
- `sys.train.data.packing`：8 文档 BFD 装箱 U=91.15%、注意力平方 1.625M/3.146M/8.389M、varlen 元数据 36 B、128K 词表 17 bit、分片预算；
- 其余单元（parallel dp/tp/sp-cp/ep、memory activation/fragment、longctx memory/curriculum/throughput、communication 5 单元、frameworks 5 单元、cluster 其余 4 单元、rl-infra 其余 4 单元、efficiency optimizations、data 其余 3 单元）抽查定义、公式与门槛条件，未发现硬错误。

## 发现并修复的问题

1. `sys.train.efficiency.roofline`（原第 203 行）：16,384 卡回代时把 43% MFU 的工期误写为约 126 天（126 天是 8,192 卡、43% 的结果，见 `mfu.md` 表 4 复算）；已改为约 63 天，与 41%≈66 天、38%≈71 天自洽。
2. `sys.train.moe.balance`（迁移成本手算）：用 572.5 MB 训练状态除以 50 GB/s 时误用了 $2^{20}$ 换算出 12.0 ms；按十进制字节 572.5e6/50e9≈11.5 ms，32 个专家约 0.37 s；已修正。
3. 跨方向复核连带修正：`sys.train.memory.fragment` 中 PyTorch 文档年份随 `pytorch-compile` 元数据统一为 2026（`[PyTorch Team, 2026]`）；其余在本轮硬件/推理复核中修正的共享算例未影响训练数值口径。

## 独立复核缺口

- 未完成由第二方对 46 个训练单元的逐页独立审读；主 Agent 复核覆盖自动化门禁、跨页一致性、12 个单元的高风险手算逐项复算与其余单元抽查。
- 2025–2026 预印本（DualPipe、DeepEP、EPLB、ByteRobust、PRISM、verl/OpenRLHF 相关）仍为作者/工程报告口径，未独立复现。
- 训练侧的少量厂商/工程报告数字依赖其公开文档；无真实万卡集群实测验证。

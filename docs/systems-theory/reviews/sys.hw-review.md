# `sys.hw` 独立学术与编辑复核报告

- 复核日期：2026-12-25
- 复核对象：`src/content/handbook/systems/hw.md`、`src/content/handbook/systems/hw/` 下 8 个主题页与 37 个单元页（共 46 个内容文件）
- 输入数据：`src/data/knowledge/domains/systems.json`（`sys.hw` 分支）、`src/data/knowledge/sources.json`、`docs/systems-theory/research/sys.hw.md`、`research-log.md`、`docs/systems-theory/content-brief.md`
- 方式：只读审计；未修改正文、数据或脚本，未运行 `npm run build` / `test`
- 行号基准：2026-12-25 当前工作区

## 总体结论

**修改后发布。**

复核发现 **4 项阻断、7 项重要、6 项建议（合计 17 项）**。阻断项集中在渲染错误、核心手算错误、与来源及其他单元直接矛盾的表述，以及厂商规格的稠密/稀疏口径错误；这些都属于局部可修复问题，不推翻 `sys.hw` 的章节结构、知识树与教学框架。修正后即可发布。

## 证据与检查计数

- **页面规模**：46 个文件（1 个分支页 + 8 个主题页 + 37 个单元页），9,162 行、601,018 字符；`systems-audit` 的单元长度最小 9,602、中位 14,032、最大 24,745 字符。
- **教学构件**：37 个单元均含「自测与面试追问」；全部单元均有「常见误区」与手算/数值示例（其中 `gpu/sm.md` 以「手算 1/2」出现）；8 个主题页各含 1 张 SVG。
- **来源覆盖**：正文 `source:` 引用 627 次，对应 100 个唯一 source id（其中 83 个为 2024–2026 年来源），全部存在于 `sources.json`；37/37 个单元均至少引用 1 个 2024+ 来源；分支与 8 个主题的 `frontier.sources` 全部能在正文中找到引用。
- **脚本检查**：
  - 8 个主题逐个运行 `node scripts/check-systems-topic.mjs sys.hw.<topic>`，均 `problems: []`、`count: 0`。
  - `node scripts/systems-audit.mjs`：`expected 173 / present 173`、`units 138`、`issues 0`、`warnings 0`；`topicsComplete 31/31`、`unitsComplete 138/138`。
  - `node scripts/theory-report.mjs --domain systems`：`issues 0`、`missing 0`（当前工作区已无此前报告中的 `sys.train` 域外问题）。
  - 静态扫描：内部 `topic:` / `unit:` / `branch:` / `path:` / `story:` 链接与 `source:` id 均无断链；0 处占位语；0 处表格列数不一致；0 处 SVG 解析失败或 `aria-labelledby` 目标缺失；8/8 主题页含 `figure` / `figcaption`。
- **手算复核**：逐单元复核全部手算示例与推导；重点复算并确认了 SM/occupancy、寄存器配额、Tensor Core 吞吐、Roofline 拐点、FlashAttention 在线 softmax 与 IO 复杂度、decode KV 字节、TPU 脉动阵列与 OCS、NVLink 代际带宽、Llama 3 / MegaScale 拓扑、XLA/Inductor/TVM 编译开销、pass@k 与 autotune 盈亏平衡、检查点暂存/上传/重启、能耗与碳排放、置信区间、存储 offload 阈值等关键数值，绝大部分吻合。
- **外部核验**：用官方页面核对了 B200 FP4 dense/sparse 口径、DGX B200 系统的 1,440 GB / 64 TB/s / 14.3 kW 与 NVLink 6 的 3,000 GB/s、36 链路、216 TB/s；用 GitHub Release 核对了 PyTorch 2.16 的发布日期（2026-12-17）。

## 问题清单

### 阻断（4）

#### 1. `src/content/handbook/systems/hw/gpu/generations.md:29` — TMEM 公式被制表符破坏，无法正常渲染

- **位置**：`src/content/handbook/systems/hw/gpu/generations.md:29`
- **问题**：公式写成 `$128 [TAB]imes 512 [TAB]imes 4 = 262{,}144$ B`，两个 `\times` 的反斜杠与 `t` 被替换为字面制表符，留下 `imes`。KaTeX/Markdown 会渲染为乱码或解析失败，TMEM 容量公式不可读。
- **依据**：同一句已给出 128 lane × 512 column × 32 bit；正确结果 $128 \times 512 \times 4 = 262{,}144$ B（256 KB）。该式本身数值正确，仅命令损坏。
- **建议修复**：改为 `$128 \times 512 \times 4 = 262{,}144$ B`，并对该文件重新运行构建以确认渲染。

#### 2. `src/content/handbook/systems/hw/measure/roofline.md:130,169,217` — batch=32、8K decode 的算术强度与 MFU 上界使用了单序列 KV

- **位置**：`src/content/handbook/systems/hw/measure/roofline.md:130`（正文）、`:169`（decode 对照）、`:217`（自测第 4 题）
- **问题**：三处均写 batch=32、8K 上下文时 $I\approx31.4$、MFU 上界约 10.6%（自测写作 $I\approx31$、约 10%），但同一句又写「32 条序列 KV 已约 86 GB」。这两个数只使用了单条序列的 2.68 GB KV，与 86 GB 自相矛盾。
- **依据**：
  - 每 token KV：$2\times80\times8\times128\times2=327{,}680$ B；8K 单序列 $327{,}680\times8192=2.684$ GB；32 条序列 $85.9$ GB。
  - 读取字节：权重 $140$ GB + KV $85.9$ GB $=225.9$ GB。
  - 总 FLOPs：$2\times70\times10^9\times32=4.48\times10^{12}$；$I=4.48\times10^{12}/225.9\times10^9\approx19.8$ FLOP/Byte。
  - H100 BF16 稠密 989 TFLOPS、3.35 TB/s 下，算力时间 $4.48/989=4.53$ ms，带宽时间 $225.9/3350=67.4$ ms，MFU 上界约 $4.53/67.4=6.7\%$。
  - 原文 31.4 / 10.6% 恰好来自 $140+2.68=142.7$ GB 的分母，即漏算其余 31 条序列。
- **建议修复**：三处统一改为 $I\approx19.8$、MFU 上界约 6.7%，并把「KV 已约 86 GB」保留为同一口径；自测答案改为 $I\approx20$、约 6.7%。同时复核是否还有依赖这组数字的派生结论。

#### 3. `src/content/handbook/systems/hw/autokernel/agent.md:100` — 对 Autocomp 的描述与论文及其他单元直接矛盾

- **位置**：`src/content/handbook/systems/hw/autokernel/agent.md:100`；相关误导处 `src/content/handbook/systems/hw/autokernel/crosshw.md:99`
- **问题**：原文称「Autocomp 则走编译器式路线……它不依赖 LLM 生成，而是用可复用变换在多个加速器上寻找优化序列」。这与 Autocomp 原论文及本书 `compilers/tvm.md:165`、`compilers/codegen.md:137` 的描述（「LLM 两阶段提示 + 优化菜单 + 硬件反馈」）相反；`agent.md:109` 表格也把它归入「编译器—agent 协同」的语境。
- **依据**：来源 `autocomp-2025`（*Autocomp: A Powerful and Portable Code Optimizer for Tensor Accelerators*）的方法核心就是 LLM 规划/代码生成与硬件反馈搜索；`compilers/tvm.md:165` 明确写「把 LLM 与硬件反馈结合」「两阶段提示」「反馈式搜索/Agent 优化」，`compilers/codegen.md:137` 的对照表列其搜索空间为「LLM 两阶段提示 + 优化菜单 + 硬件反馈」，且明写「依赖 LLM 与反馈质量」。
- **建议修复**：将 `agent.md:100` 改为「Autocomp 用 LLM 两阶段提示（规划 + 代码生成）、优化菜单与硬件反馈在多个加速器上搜索可移植优化；它依赖 LLM，但把动作限制在可复用变换上，更适合作为 agent 的强基线/组件」。同时把 `crosshw.md:99` 的「TVM/Relax 与 Autocomp……编译器式路线」改为「TVM/Relax 的编译器式路线与 Autocomp 的 LLM 反馈式优化路线」；核对 `agent.md:109` 表格的归类表述。

#### 4. `src/content/handbook/systems/hw/precision/formats.md:128` 与 `precision/scaling.md:149` — B200「18 PFLOPS 稠密 FP4」把稀疏口径写成稠密

- **位置**：`src/content/handbook/systems/hw/precision/formats.md:128`；`src/content/handbook/systems/hw/precision/scaling.md:149`
- **问题**：两处写「单 B200 稠密 FP4 峰值约 18 PFLOPS」。按 NVIDIA 官方 DGX B200 规格，18 PFLOPS / GPU 是**稀疏**峰值，稠密约为 **9 PFLOPS / GPU**。该错误恰好发生在强调「峰值口径必须分代、分 dense/sparse」的段落，且被后续成本估算引用。
- **依据**：NVIDIA DGX B200 页面给出 8 卡系统 `FP4 Tensor Core: 144 PFLOPS | 72 PFLOPS*`，脚注为 `*Shown in sparse | dense`。故整机 144 PFLOPS（稀疏）/72 PFLOPS（稠密），折算每卡 18 PFLOPS（稀疏）/9 PFLOPS（稠密）；「FP4 峰值约为 FP8 的 2 倍」也与 9 vs 4.5 PFLOPS 稠密口径一致。`quartet-fp4-2025` 若转引了 18 PFLOPS，不能把它解释为稠密。
- **建议修复**：两处改为「单 B200 FP4 峰值约 18 PFLOPS（稀疏）/约 9 PFLOPS（稠密）」，并把直接来源改为 NVIDIA DGX B200 系统页而非 Quartet 的二次转引；检查前后文是否还有基于 18 PFLOPS 稠密的派生算例。

### 重要（7）

#### 5. `src/content/handbook/systems/hw/gpu/memory.md:13,220` — 7B 模型的 FP16 权重写成 16 GB，与 7B（14 GB）及同页 220 行矛盾

- **位置**：`src/content/handbook/systems/hw/gpu/memory.md:13`（问题动机）与 `:220`（误区 1）
- **问题**：13 行称「7B 模型 FP16 权重读取约 16 GB……4.8 ms；矩阵向量乘约 16 GFLOP……0.016 ms」；但 7B × 2 B = 14 GB、7B × 2 FLOP = 14 GFLOP。16 GB / 16 GFLOP / 4.8 ms / 0.016 ms 实际对应 8B 模型。220 行自己写「7B 模型 BF16 约 14 GB」，却仍沿用 4.8 ms/token。
- **依据**：$7\times10^9\times2\ \text{B}=14$ GB；$14/3.35\ \text{TB/s}\approx4.18$ ms；$2\times7\times10^9=14$ GFLOP；$14/989\ \text{TFLOP/s}\approx0.014$ ms。$16$ GB 与 $4.8$ ms 是 8B 的数字。
- **建议修复**：二选一并全文统一：① 保留 7B，改为 14 GB、约 4.2 ms、14 GFLOP、约 0.014 ms，同时把 220 行改为 4.2 ms；或 ② 把示例改为 8B，改为 16 GB、16 GFLOP、4.8 ms、0.016 ms，并同步 220 行的模型规模。建议补一句「字节数约为参数量 × 每元素字节」。

#### 6. `src/content/handbook/systems/hw/gpu/memory.md:75-84` — 寄存器 occupancy 表 40 寄存器一行未按 256 寄存器/warp 对齐

- **位置**：`src/content/handbook/systems/hw/gpu/memory.md:75-84`（表 1 第 80 行）
- **问题**：正文先说「每线程 40 个寄存器实际按 1,536 个/warp 计」，随后表 1 的 40 行却给出 51 warps、79.7%。51 warps 是把 $40\times32=1{,}280$ 直接除 $65{,}536$ 的结果（未对齐）；按正文规则应为 $65{,}536/1{,}536=42.67\to42$ warps，occupancy 65.6%。
- **依据**：$40\times32=1{,}280$，向上取 256 的倍数得 1,536；$\lfloor65{,}536/1{,}536\rfloor=42$；$42/64=65.6\%$。表中 48 寄存器行也给 42 warps（48×32=1,536），这正说明 40 与 48 按对齐后同档。
- **建议修复**：把 40 行的「51 / 79.7%」改为「42 / 65.6%」，并可加一句「因 256 寄存器粒度，40 与 48 寄存器同为 42 warp」；若表 1 本意是不含对齐的理论上限，则删去前述对齐句并明确表格假设，避免两种口径混用。同时核对 `gpu/memory.md:190` 的 5 block/62.5% 算例（该处按 8 warp/block 取整后为 40 warps，仍正确）。

#### 7. `src/content/handbook/systems/hw/gpu/memory.md:200` — GEMM 分块字节公式多乘了一个 2

- **位置**：`src/content/handbook/systems/hw/gpu/memory.md:200`
- **问题**：展示式为
  `$\text{Bytes} = 2\,M N K \cdot (1/T_M + 1/T_N) \cdot b = 2 \times 4096^3 \times (2/128) \times 2 = 2.147 \times 10^9$ B`。
  按字面计算 $2\times4096^3\times(2/128)\times2=4.295\times10^9$，与同式声明的 2.147×10^9 相差一倍。
- **依据**：A 块被加载 $N/T_N$ 次、B 块被加载 $M/T_M$ 次，元素总数 $MNK(1/T_M+1/T_N)$，乘 $b$ 得字节数；本文件 172 行的伪代码复杂度也写的是 $b\cdot MNK\cdot(1/T_M+1/T_N)$。$4096^3\times(2/128)\times2=2.147\times10^9$ 正确，前面的 `2` 是多余的。
- **建议修复**：删去公式开头的 `2`，写为 $\text{Bytes}=MNK(1/T_M+1/T_N)\,b$，数值 2.147×10^9、$I=64$ 与后文保持不变；建议顺手核对 201 行「tile=256 字节减半为 1.074 GB」是否与修正后的公式一致（一致）。

#### 8. `src/content/handbook/systems/hw/gpu/sm.md:146-149` — 共享内存扣除 1 KB 后仍用 5 个 block 得出 62.5%

- **位置**：`src/content/handbook/systems/hw/gpu/sm.md:146-149`
- **问题**：146 行按寄存器对齐得到 5 block；147 行明确写「每 block 还要扣约 1 KB 系统保留，按 33 KB 计仍为 4 个」；148 行线程槽 8 block；149 行却取 $b_{\text{res}}=5$、40 warp、62.5%。按其自己的保留规则应取 $\min(5,4,8)=4$，即 32 warp、50%。
- **依据**：A100 每个 SM 有 164 KB 共享内存；每 block 32 KB 请求 + 1 KB 系统保留 = 33 KB，$\lfloor164/33\rfloor=4$；寄存器上限 5 block，线程槽上限 8 block，因此驻留上限为 4 block = $4\times8=32$ warp，occupancy $32/64=50\%$。
- **建议修复**：将 149 行改为「$b_{\text{res}}=4$（共享内存受限），$w_{\text{res}}=4\times8=32$ 个 warp，occupancy $=32/64=50\%$」。如果本意是不计 1 KB 保留（即 32 KB 口径），则删去 147 行括号中的保留说明，用 5 block/62.5% 并注明假设；两者只能取一。

#### 9. `src/content/handbook/systems/hw/measure/nsight.md:127` — $s=16$ 的 bank 冲突算成 2 路，实际为 16 路

- **位置**：`src/content/handbook/systems/hw/measure/nsight.md:127`
- **问题**：原文写「$s=16$ 时 bank 只有 16 个不同值，形成 2 路冲突」。对 `smem[tid][k]`（字步长 $s$），访问 bank 为 $(s\cdot\text{tid}+k)\bmod32$。$s=16$ 时 tid 偶数落 bank $k$、tid 奇数落 bank $k+16$，只有 2 个不同 bank，每个 bank 被 16 个线程访问，即 16 路冲突；16 个不同 bank、2 路冲突对应的是 $s=2$（不是 $s=16$）。
- **依据**：$16\cdot\text{tid}\bmod32$ 仅取 0 与 16 两个值；32 线程中有 16 个落在同一 bank，故冲突度 16。$s=2$ 时 $2\cdot\text{tid}\bmod32$ 有 16 个值，每个 bank 2 线程，才是 2 路冲突。
- **建议修复**：改为「$s=16$ 时只有 2 个不同 bank（$k$ 与 $k+16$），形成 16 路冲突；$s=2$ 才是 16 个 bank、2 路冲突」，或直接删去该半句，保留 $s=32$ 与 $s=33$ 的对照。

#### 10. `src/content/handbook/systems/hw/measure/nsight.md:129` — 100 次重复测量的量化误差摊薄后写成 0.5%，实际约 0.17%

- **位置**：`src/content/handbook/systems/hw/measure/nsight.md:129`
- **问题**：原文写「0.5 µs 对 3 µs 内核约 17% 量化误差；连续执行 100 次再除以 100 可把量化误差摊到 0.5%」。若总时长为 $100\times3=300$ µs、单次事件误差仍为 0.5 µs，则相对误差 $0.5/300=0.167\%$，不是 0.5%。0.5% 需要重复约 33 次而非 100 次。
- **依据**：$0.5\ \mu\text{s}/(100\times3\ \mu\text{s})=0.5/300=0.00167=0.17\%$；17%/100 = 0.17%。原文 0.5% 既不是按 100 次摊销的结果，也不是 17% 的百分之一。
- **建议修复**：改为「约 0.17%（不到 0.2%）」，或改为「可把量化误差降到约 0.2%」；后面的「会混入内核间空隙」边界说明保留。

#### 11. `src/content/handbook/systems/hw/storage/hierarchy.md:51` — 共享内存/寄存器带宽写成「数 TB/s–数十 TB/s 每 SM」，高估约两个数量级

- **位置**：`src/content/handbook/systems/hw/storage/hierarchy.md:51`
- **问题**：层次表的「寄存器 / 共享内存」行带宽写「数 TB/s–数十 TB/s 每 SM」。按每 SM 128 B/cycle、约 1.8 GHz 计算，共享内存带宽仅约 0.23 TB/s（数百 GB/s）；数十 TB/s 是整颗 GPU（132 SM × 约 0.23 TB/s ≈ 30 TB/s）的聚合量级，不是每 SM。
- **依据**：Hopper 每 SM 共享内存带宽约 128 B/cycle；$128\times1.8\times10^9\approx2.30\times10^{11}$ B/s ≈ 230 GB/s/SM；全 GPU 132 SM 聚合约 30 TB/s。寄存器文件带宽也同数量级，不会是每 SM 数十 TB/s。
- **建议修复**：改为「每 SM 数百 GB/s（共享内存约 128 B/cycle）；全 GPU 聚合约数十 TB/s」，或按 H100 写「~0.23 TB/s 每 SM / ~30 TB/s 整卡」。这样也与 `gpu/memory.md` 的片内层次量级一致。

### 建议（6）

#### 12. `src/content/handbook/systems/hw/precision/numerics.md:94` — `fp4-memory-traffic-2026` 以行内代码出现，未使用 `source:` 链接

- **位置**：`src/content/handbook/systems/hw/precision/numerics.md:94`
- **问题**：正文写「`fp4-memory-traffic-2026` 的正面案例是……」；这里是反引号中的裸 id，不是可点击的来源链接，而同文件 153 行已用正常形式 `[Reducing Memory Traffic in FP4 LLM Training](source:fp4-memory-traffic-2026)`。
- **依据**：静态扫描显示这是 `sys.hw` 正文中唯一一处「已知 source id 以裸代码出现」的引用；来源条目存在且已核验。
- **建议修复**：改为 `[Reducing Memory Traffic in FP4 LLM Training](source:fp4-memory-traffic-2026)`，与 153 行及参考资料列表保持一致。

#### 13. `src/content/handbook/systems/hw/measure/power.md:83` — TEE 段落出现「，。」标点错误

- **位置**：`src/content/handbook/systems/hw/measure/power.md:83`
- **问题**：句子「……串行化并带来固定开销，。因此 TEE 容量评估必须测……」中「，。」重复，句子读起来断裂。
- **依据**：纯排版/编辑问题；该段数值（0.998 倍、13%–27%、约 1.15–1.37 倍容量等）与前后计算未受影响。
- **建议修复**：删除「，」或「。」其一，并在定稿前通读全文排查同类标点重复。

#### 14. `src/content/handbook/systems/hw/measure/benchmark.md:99` — 「保护检查失败」应为「守卫检查失败」

- **位置**：`src/content/handbook/systems/hw/measure/benchmark.md:99`
- **问题**：公式后的说明写「首次编译、保护检查失败后的重编译或 CUDA Graph 捕获」。在本书其他单元（如 `compilers/torch.md:71-73`、`compilers/codegen.md:54`）统一使用「守卫（guard）/守卫检查」；「保护检查」不是该语境的标准译法，易被误读为内存保护检查。
- **依据**：`torch.compile`/Dynamo 的 guard 在本书前后文均译作「守卫」；该处说的正是守卫失败导致的重编译。
- **建议修复**：改为「守卫检查失败后的重编译」或「guard 失败后的重编译」。

#### 15. `src/content/handbook/systems/hw/storage/gds.md:100-110,126-143` 与 `storage/caching.md:103-133,149,189` — 检查点与 KV 分层数值例在两单元重复

- **位置**：`src/content/handbook/systems/hw/storage/caching.md:103-133`（检查点大小/暂存/上传）、`:149` 与 `:189`（三层 KV 命中率）；`src/content/handbook/systems/hw/storage/gds.md:100-110`（检查点暂存 + 上传）、`:126-143`（KV 分层 offload）
- **问题**：两单元重复了同一组数值：980 GB 检查点、每节点 15.3 GB、4×NVMe 28 GB/s、约 0.55 s、980 GB/10 GB/s=98 s；以及 Llama-3-70B 每 token 327,680 B、128K 约 42 GB、HBM 12.5 ms/token、PCIe 0.67 s/token、NVMe 6 s/token。虽然两处分工不同（caching 讲暂存/命中/淘汰总流程，gds 讲直通路径与 CXL/KV 分层），但同一算例多处分叉，后续修改容易产生数值漂移。
- **依据**：章节职责与关键要点确实不同（`storage.md:25` 与 `:27` 的分工明确），交叉引用也齐全；问题是重复讲解而非越界。全文重复段落扫描仅发现公式 $I=\text{FLOPs}/\text{Bytes}$ 一块相同，其余无整段重复。
- **建议修复**：保留 caching 的完整算例作为「主推导」，gds 的检查点与 KV 段改为引用该结果（保留 GDS 特有的路径比较、对齐与 CXL 结论）；或反之，但只保留一处数字推导。可减少后续维护时两处数字失步的风险。

#### 16. `src/data/knowledge/domains/systems.json:1189,1233` — 存储主题 outcome/summary 承诺 token packing，但五个存储单元明确将其外包

- **位置**：`src/data/knowledge/domains/systems.json:1189`（topic summary「在数据侧做 token packing 减少 padding」）、`:1233`（outcome「能解释……token packing 与缓存命中率之间的权衡」）；正文边界见 `src/content/handbook/systems/hw/storage/caching.md:33,268`、`storage/sharding.md:33`、`storage.md:14`
- **问题**：`systems.json` 把 token packing 写进存储主题的学习成果与主题摘要，但 `storage` 的 5 个单元反复声明 token packing 归 `sys.train.data`（`storage.caching.md:33,268`、`storage.sharding.md:33`），只在游标/打包状态处提及；`storage.md:14` 的 4 条学习目标也不含 token packing。读者按 outcome 检查时会找不到对应讲解，属规格与正文的口径不一致。
- **依据**：`sys.hw.storage` 的 outcome 原文含「WebDataset/MDS 分片、按 rank 划分、epoch 打乱、token packing 与缓存命中率之间的权衡」；而 `storage.caching.md` 的 keypoint 与边界段只强调「token packing 属于数据管线」。这是精确的边界冲突，不是正文内容缺失。
- **建议修复**：二选一——① 把 `systems.json` 的存储 outcome 改为「能说明 token packing 与缓存/分片层的边界（算法归 `sys.train.data`）」，并同步 summary；或 ② 若希望存储主题真的覆盖 packing 对分片/页缓存/命中率的系统影响，则在 `storage.sharding` 或 `storage.caching` 中补一段明确从 I/O 与缓存角度讨论 packing，而非只写「不归本单元」。

#### 17. `src/data/knowledge/sources.json:1515` 与多处「2025 官方文档」标注 — PyTorch 文档来源年份与所引 2.16 版本不一致

- **位置**：`src/data/knowledge/sources.json:1515`（`pytorch-compiler-docs` 的 `"year": 2025`）；正文引用标注 `compilers/torch.md:73`（「以 PyTorch 2.16 文档为例」）、`compilers/torch.md:172,188`、`compilers.md:81`、`compilers/codegen.md:156,173`、`compilers/ir.md:208,226`（均标「2025，官方文档」）
- **问题**：PyTorch 2.16.0 于 2026-12-17 发布；当前 `docs.pytorch.org/docs/stable/torch.compiler.html` 已是 2.16.0 文档。正文既以 2.16 文档为默认值依据，又在多个单元把同一来源标为「2025，官方文档」，`sources.json` 年份也仍为 2025。来源元数据与引用内容存在时间口径不一致（不影响默认 `cache_size_limit=8` 等结论，但影响可核验性）。
- **依据**：PyTorch GitHub Release `v2.16.0` 的 `published_at` 为 2026-12-17T17:10:21Z；PyTorch 文档 stable 页面显示 2.16。若希望引用 2025 年文档，应固定到对应版本 URL，否则 stable 文档及其默认值已随版本变化。
- **建议修复**：把 `pytorch-compiler-docs` 的 `year` 改为 2026，并统一正文标注（或改为不写年份、只写「官方文档（stable，2026-12 访问）」）；若正文的 `cache_size_limit=8` 等默认值需要可复现，建议给出对应版本的固定文档链接/版本号并注明「随版本可能变化」（`torch.md:172` 已有类似提醒，可保留）。

## 专题边界与重复检查

- **`sys.hw.measure`（5 单元）**：`nsight`（工具与时间线）、`roofline`（MFU 口径与损失分解）、`benchmark`（MLPerf/统计）、`energy`（每 token/碳排）、`power`（容量/PUE/可靠性/TEE）分工清楚；`energy` 与 `power` 在 PUE、碳排、TEE 上有少量交叉重复，但各自落点不同（单位能耗计算 vs 站点容量/可靠性），未发现主题错位。`nsight:127,129` 是具体事实/算例错误，不是边界问题。
- **`sys.hw.storage`（5 单元）**：`hierarchy` / `dataloading` / `sharding` / `caching` / `gds` 分工完整；`caching` 与 `gds` 重复使用检查点与 KV 分层数字例（建议 15），但主旨分别偏缓存/淘汰与直通/CXL 路径，非整段重复；`token packing` 的规格冲突见建议 16。
- **`sys.hw.precision`（4 单元）**：`formats`（格式/舍入/硬件）、`training`（配方/字节预算）、`numerics`（误差传播/验证）、`scaling`（精度感知缩放律/成本）边界清晰；Quartet、ResRound、MXFP4 等例在多个单元重现，但均从不同角度切入（格式定义/配方/数值验证/成本），未见整段复制。
- **`sys.hw.autokernel`（4 单元）**：`bench` / `agent` / `verify` / `crosshw` 分别覆盖基准、闭环、验证、可移植 DSL；主线无重复。`agent.md:100` 对 Autocomp 的归类与 `crosshw.md:99` 的「编译器式」措辞见阻断 3。
- **跨单元重复扫描**：37 个单元之间唯一完全相同的段落是公式块 $I=\text{FLOPs}/\text{Bytes}$（`gpu/memory.md` 与 `gpu/roofline.md`），属于领域公式复述，可接受；未发现长段落复制。

## 已确认的优点与无需修改项

- **知识树与链接结构完整**：8 个主题、37 个单元、方向页分工与先修/关联关系齐全；每个主题页链接全部下属单元，方向页链接全部 8 个主题；内部链接、`path:`、`story:`、`source:` 目标均解析。8/8 主题 SVG 可解析且含 `role`/`title`/`desc`/有效 `aria-labelledby`；表格无裸竖线、无格式损坏；除阻断 1 外未发现其他被转义破坏的公式。
- **来源分级与前沿覆盖**：100 个 source id 全部可在 `sources.json` 找到，2024+ 来源占比高；MegaScale（NSDI 2025/2024 预印本）、Power Hungry（FAccT 2024/2023 预印本）、AI and Memory Wall（IEEE Micro 2024）、Triton for MTIA（IEEE Micro to appear/预印本）等易混条目的同行评议/预印本标注与元数据一致；未发现把预印本误标为同行评议的实质问题。所有主题 frontier 来源均在正文出现。
- **关键推导与手算正确**：A100/H100 Tensor Core 峰值与 per-cycle 推导、H100 989 TFLOPS、2000/4000 代际口径、SMEM bank 冲突（除 $s=16$ 的补充句）、Roofline 拐点表、FlashAttention 在线 softmax 的两块精确数值、FA IO 复杂度、decode KV 字节与 MLA 维度、TPUv1 92 TOPS 与 TPUv4 $2n^{2/3}$ 对角带宽、NVLink 3/4/5/6 与 NVL72 聚合、Llama 3 三层 Clos 与 mega-batch 计算、XLA AllReduce 16.31 µs、Inductor 盈亏平衡 1,500、TVM MetaSchedule、KernelBench pass@k、checkpoint 980 GB 的暂存/上传/重启、energy 0.8 J/token 与 309.7 MWh、power 67/83 节点与 PUE 容量、缓存命中率与 GDS 回退公式、benchmark 的 101/102.4 min 与 95% CI 等均已复算，结论成立。
- **教学结构**：手算、误区、反向边界、自测与覆盖检查在 37 个单元中保持一致；`待核验` 标记集中在 `accelerators/tpu.md`（9 行）与 `accelerators/nvlink.md`（1 行），并说明了原因与不可外推边界，不是占位式含糊表述。
- **厂商规格**：H100/H200/HBM、DGX B200 的 1,440 GB HBM3e / 64 TB/s / 约 14.3 kW、NVLink 6 的 3,000 GB/s、36 链路、216 TB/s（preliminary）与官方页面一致；`gpu/memory.md` 的 180 GB/GPU 口径是按 DGX B200 1,440 GB 折算，已注明。
- **可复现性提醒**：`torch.compile` 的版本差异、`待核验` 规格、预印本未独立复现的限定语总体诚实；未发现把单次厂商演示写成普遍结论的夸大段。

## 真实剩余缺口

1. **部分厂商规格仍缺一手核验**：`accelerators/tpu.md:146-148,156,181,187` 的 Ironwood 4,614 TFLOPs（精度/稀疏口径）、Trillium 的 32 GB / 1.64 TB/s / 0.8 TB/s 反推值、Trainium3「2.52 MXFP8 TFLOPs」疑为 PFLOPS、Trainium4 的「10× MXFP4」预告、以及各代 OCS 的具体配置，本次仍未获得完整规格书；这属于素材侧缺口，正文已正确标注待核验。
2. **2026 预印本结果尚未独立复现**：Autocomp、KDA、CAKE、KernelOPT、DRTriton、VeriTile、Quartet、ResRound、HiFloat4、猫头鹰/FP4 FA-4 等的加速比、通过率与数值结论主要来自作者报告；正文多数避免引用具体数值，但前沿与开放问题仍以这些工作为依据，需后续独立复现或会议同行评议确认。
3. **少量外部页面当时不可达**：`mlperf-power`（403）、`mxfp4-spec`（403）、Trillium 官方博客（404）在写作时未抓取成功并已标注待核验；发布前如要引用其数字，需补齐可访问的一手来源。
4. **未做构建/渲染实测**：按只读约束未运行 `npm run build` / `test`；本报告通过源文本扫描发现 `generations.md:29` 的公式破坏与其余数值问题，修复后仍应执行一次真实渲染检查（尤其 KaTeX 与 SVG）。
5. **无集群实测复核**：所有性能、带宽、故障与能耗数值来自公开规格/论文与本报告的手算复核，未在真实 H100/B200/TPU 集群上测量；正文已有「口径随负载变化」的限定，但读者如需用于采购/容量承诺，应补现场基准。
6. **`sys.train` / `sys.inf` 的跨方向引用**：本次核对了引用目标存在与语义方向（例如 `sys.inf.kvcache`、`sys.train.data.packing`、`sys.train.cluster.checkpoint` 均存在），但未重审这些下游主题的正文与 `sys.hw` 的数值一致性；若下游修改了共享算例（如 KV/检查点数字），需要同步复查本报告已确认的算例。

## 外部核验来源

- [NVIDIA DGX B200](https://www.nvidia.com/en-us/data-center/dgx-b200/)（FP4 144 PFLOPS | 72 PFLOPS*，脚注 `*Shown in sparse | dense`；1,440 GB HBM3e / 64 TB/s / 约 14.3 kW）
- [NVIDIA Blackwell Architecture](https://www.nvidia.com/en-us/data-center/technologies/blackwell-architecture/)
- [NVIDIA NVLink](https://www.nvidia.com/en-us/data-center/nvlink/)（NVLink 4/5/6 的 900/1,800/3,000 GB/s、18/18/36 链路、7.2/130/216 TB/s 与 preliminary 声明）
- [PyTorch v2.16.0 Release](https://github.com/pytorch/pytorch/releases/tag/v2.16.0)（2026-12-17 发布）
- [torch.compile documentation (stable)](https://docs.pytorch.org/docs/stable/torch.compiler.html)（当前 stable 为 2.16）

---

## 复核后修复验证（2026-12-25 追加）

本轮仅做只读复核：重读 17 项涉及位置，并对 46 个 `sys.hw` 文件做残留扫描；重跑 `check-systems-topic`（8/8）、`systems-audit`、`theory-report --domain systems`；未修改正文、数据或脚本，未运行 `npm run build` / `test`。

**结果：17 项中 16 项完全通过，1 项部分通过（第 16 项），0 项失败；未发现新的数值回归。** 复核后 `systems-audit` 仍为 `expected 173 / present 173`、`units 138`、`issues 0`、`warnings 0`；8 个主题检查均 `problems: []`；`theory-report` 为 `issues 0`；100 个 source id 仍全部可解析（630 次引用），37/37 单元至少 1 条 2024+ 来源；全库无 tab/控制字符公式，表格列数一致。逐项核验如下。

| # | 原问题 | 结果 | 核验依据 |
| ---: | --- | --- | --- |
| 1 | `generations.md:29` 的 `\times` 被制表符破坏 | 通过 | 现为 `$128 \times 512 \times 4 = 262{,}144$`；46 个文件扫描无控制字符/tab，无其他损坏公式 |
| 2 | `roofline.md:130,169,217` 的 batch=32 decode 算错 | 通过 | 三处均为 $I\approx19.8$、MFU 上界约 6.7%、总读取约 226 GB（140+86）；复算 $4.48\times10^{12}/225.9\times10^9=19.83$、$4.53/67.4=6.72\%$ |
| 3 | `agent.md:100` 称 Autocomp 不依赖 LLM | 通过 | `agent.md:100` 改为「LLM 两阶段提示 + 优化菜单 + 硬件反馈」；`:109` 归类改为「LLM 反馈式优化」；`crosshw.md:99` 区分 TVM/Relax 编译器式与 Autocomp LLM 反馈式 |
| 4 | B200 FP4「18 PFLOPS 稠密」 | 通过 | `formats.md:128`、`scaling.md:149` 均改为 18 PFLOPS（稀疏）/9 PFLOPS（稠密），引 `dgx-b200-page`；全库无「18 PFLOPS dense」残留 |
| 5 | `memory.md:13,220` 的 7B 权重 16 GB / 4.8 ms | 通过 | 改为 14 GB、约 4.2 ms、14 GFLOP、约 0.014 ms；220 行同步为约 4.2 ms；复算 $14/3.35=4.18$ ms、$14/989=0.0142$ ms |
| 6 | `memory.md:75-84` 40 寄存器行未对齐 | 通过 | 表 1 的 40 行改为 42 warp / 65.6%，并注明与 48 同档；正文说明 1,536 个/warp；$65536/1536=42.67\to42$ |
| 7 | `memory.md:200` GEMM 字节公式多一个 2 | 通过 | 现为 $MNK(1/T_M+1/T_N)b$，$4096^3\times(2/128)\times2=2.147\times10^9$，与 172 行伪代码及后文 $I=64$ 一致 |
| 8 | `sm.md:146-149` 共享内存保留后仍取 5 block | 通过 | 现为 $b_{\mathrm{res}}=\min(5,4,8)=4$、32 warp、50%，并说明 1 KB 保留把配额从 5 压到 4 |
| 9 | `nsight.md:127` 把 $s=16$ 算成 2 路冲突 | 通过 | 改为 2 个 bank（$k$ 与 $k+16$）、16 路冲突；$s=2$ 才是 16 个 bank、2 路 |
| 10 | `nsight.md:129` 100 次平均后写成 0.5% | 通过 | 改为约 0.17%（不到 0.2%）；$0.5/300=0.167\%$ |
| 11 | `hierarchy.md:51` 每 SM 带宽写成数–数十 TB/s | 通过 | 改为每 SM 数百 GB/s（约 0.23 TB/s）、全 GPU 聚合约数十 TB/s，并保留 128 B/cycle 依据 |
| 12 | `numerics.md:94` 裸 source id | 通过 | 改为 `[Reducing Memory Traffic in FP4 LLM Training](source:fp4-memory-traffic-2026)`；引用数由 627 增至 630，无断链 |
| 13 | `power.md:83` 的「，。」 | 通过 | 现为「……固定开销。因此……」；全库无双重标点残留 |
| 14 | `benchmark.md:99` 的「保护检查」 | 通过 | 改为「守卫检查失败后的重编译」，与 `compilers/torch.md` 等统一 |
| 15 | `caching.md` 与 `gds.md` 重复检查点/KV 数字例 | 通过（附 1 条措辞建议） | `gds.md:104,105` 的检查点数值改为引用 caching 算例；`:128` 的 KV 数值改为引用 caching 三层命中率算例；仍保留 GDS 特有路径与 LoomKV 0.47 s 补充。附注见下 |
| 16 | 存储主题 outcome/summary 承诺 token packing | **部分通过** | `systems.json:1233` 的 outcome 已改为「说明 token packing 归数据管线（sys.train.data）、本主题只讨论其存储/缓存边界」；但 `systems.json:1189` 的 caching 单元 summary 仍保留旧句（见下） |
| 17 | PyTorch 文档来源年份/标签不一致 | 通过（`sys.hw` 范围） | `sources.json:1515` 的 `year` 改为 2026、`:1519` note 注明 stable/2.16/版本会变；`compilers.md:81`、`compilers/torch.md:172,188`、`compilers/codegen.md:156,173`、`compilers/ir.md:208,226` 均改为 2026 |

### 未通过项与残留小项

- **第 16 项（部分通过）**：`src/data/knowledge/domains/systems.json:1189` 的 `sys.hw.storage.caching` 单元 summary 仍是「在显存与内存之间做页缓存与 LRU/LFU 淘汰，在数据侧做 token packing 减少 padding，并在训练中让检查点写入与计算重叠，都是存储层次优化的具体落点。」该句虽已写「在数据侧」，仍把 token packing 列为存储层次优化的落点；与新 outcome（`:1233`）和 `caching.md:33,268` 的边界口径不完全一致。建议改为「……在数据侧做 page cache/预取与检查点暂存；token packing 的算法归数据管线（sys.train.data），本主题只讨论其存储/缓存边界」。
- **第 15 项附注（非数值回归，建议顺手修）**：`src/content/handbook/systems/hw/storage/gds.md:128` 写「……已在 caching 的三层命中率算例中推导，本单元不重复」，但 `caching.md:149` 只把 12.5 ms / 0.67 s / 6 s 这三个延迟作为已知输入代入命中率公式，并未展示从 42 GB / 128K KV 的链路下界推导；该推导实际仍留在 `gds.md:168-172` 的自测第 5 题（且自测重列了 42 GB、0.667 s、6.0 s）。建议把 `gds.md:128` 改为「数值见 caching 的三层命中率算例；42 GB/128K 链路下界推导见本单元自测第 5 题」，或把 42 GB 推导补进 caching。
- **第 17 项的跨域残留（不属于 `sys.hw` 的 17 项）**：`sources.json` 将 `pytorch-compile` / `pytorch-compiler-docs` 年份改为 2026 后，`sys.hw` 内标签已全部同步，但其他目录仍有旧标：`src/content/handbook/systems/train/memory/fragment.md:189` 仍写 `[torch.compile 文档](source:pytorch-compile)（2025 官方文档）`（同文件 `:208` 已写 2026）；`src/content/handbook/foundations/dl/pytorch/amp-data-compile.md:261`、`tensors.md:275`、`autograd.md:306` 也仍以 2025 标注同源文档。若此次元数据升年要覆盖全库，建议一并扫掉这些标签；否则可在引用文案中去掉年份，避免未来再次漂移。

### 复核后仍存缺口（更新）

1. 原报告「真实剩余缺口」第 1–3 项不变：Ironwood 4,614 TFLOPs 的精度/稀疏口径、Trillium 反推值、Trainium3/4 预告值、各代 OCS 配置仍缺一手规格书；2026 预印本结果仍待独立复现；`mlperf-power`、`mxfp4-spec`、Trillium 官方博客等页面仍未取得。
2. 原缺口第 4 项不变：按只读约束未做 build/渲染实测；`generations.md:29` 的修复已通过源文本与全库扫描确认，最终仍建议在构建环境里检查 KaTeX/SVG 渲染。
3. 原缺口第 5–6 项不变：无真实集群测量；`sys.train` / `sys.inf` 下游共享算例未在本次范围内重审（本轮另发现上述 `fragment.md:189` 等跨域标签残留，未计入 `sys.hw` 的 17 项）。
4. 本轮复核未发现第 1–17 项之外的新增数值错误：重点复算 19.8 FLOP/B 与 6.7%、14 GB/4.2 ms、42 warp/65.6%、$4096^3\times(2/128)\times2=2.147\times10^9$、4 block/50%、$s=16$ 的 16 路冲突、0.17%、0.23 TB/s/SM、18/9 PFLOPS 与 29.8/63=0.473 s 均吻合。


## 复核后修复验证（主 Agent 自检）

> 说明：原复核 Agent 的二次验证任务因外部 API 5 小时限额（HTTP 429）中断，以下验证由主 Agent 逐条执行；`check-systems-topic`（8 个主题均 0 problems）、`theory-report --strict`（0 issues）、`systems-audit`（0/0）与修复后重新构建的 `scan-systems-render`（173 页 0 bad）均已复跑通过。

1. `gpu/generations.md`：TMEM 公式恢复为 `$128 \times 512 \times 4 = 262{,}144$ B`；全库扫描无其他 tab 破坏的 LaTeX 命令。
2. `measure/roofline.md`：三处统一为 batch=32、8K 时 I≈19.8、MFU 上界 6.7%（权重 140 GB + 32 条序列 KV 约 86 GB，合计约 226 GB）。
3. `autokernel/agent.md` 与 `crosshw.md`：Autocomp 统一描述为「LLM 两阶段提示 + 优化菜单 + 硬件反馈」，表格归类改为 LLM 反馈式优化；TVM/Relax 保留编译器式路线。
4. `precision/formats.md` 与 `precision/scaling.md`：B200 FP4 改为 18 PFLOPS（稀疏）/ 9 PFLOPS（稠密），引用 `dgx-b200-page`，并保留对 Quartet 等二次转引的口径提醒。
5. `gpu/memory.md`：7B FP16 示例统一为 14 GB、4.2 ms、14 GFLOP、0.014 ms，误区 1 同步。
6. `gpu/memory.md`：寄存器表 40 寄存器行改为 42 warp / 65.6%，并说明 40 与 48 因 256 寄存器/warp 对齐同档。
7. `gpu/memory.md`：GEMM 分块字节公式去掉多乘的 2（`MNK(1/T_M+1/T_N)b`），2.147e9 B 与 I=64 不变。
8. `gpu/sm.md`：共享内存按 33 KB 计得 4 个 block，最终 occupancy 改为 32 warp / 50%，并说明 1 KB 系统保留的影响。
9. `measure/nsight.md`：s=16 改为 2 个 bank、16 路冲突；补充 s=2 才是 16 bank、2 路冲突。
10. `measure/nsight.md`：100 次重复测量把量化误差摊到约 0.17%（不到 0.2%）。
11. `storage/hierarchy.md`：每 SM 带宽改为数百 GB/s（共享内存约 128 B/cycle，约 0.23 TB/s），全 GPU 聚合数十 TB/s。
12. `precision/numerics.md`：裸 `fp4-memory-traffic-2026` 改为可点击 `source:` 链接。
13. `measure/power.md`：「，。」标点修正为「。」。
14. `measure/benchmark.md`：「保护检查」改为「守卫检查」。
15. `storage/gds.md`：检查点与 KV 分层数值例改为引用 `storage/caching.md` 推导，保留 GDS 路径比较与 LoomKV 0.47 s 特例；两单元参与 `systems-audit` 的重复检查为 0 告警。
16. `systems.json`：`sys.hw.storage` 的 outcome 改为说明 token packing 归 `sys.train.data` 的边界，与正文五单元口径一致。
17. `sources.json`：`pytorch-compiler-docs` / `pytorch-compile` 年份改 2026，note 注明 stable 文档对应 PyTorch 2.16 与随版本变化；正文相关引用标签统一为 2026。

残余建议：复核报告第 12 条另提及的 `fp4-memory-traffic-2026` 已修复；6 个仓库链接未自动核验、TPU 部分规格待核验等仍列为本报告「真实剩余缺口」，不因本次修复而消除。

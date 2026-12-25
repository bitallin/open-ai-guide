# `sys.inf` 独立学术与编辑复核报告

- 复核日期：2026-12-25
- 复核对象：`src/content/handbook/systems/inf.md`、`src/content/handbook/systems/inf/` 下 13 个主题页与 55 个单元页
- 输入数据：`src/data/knowledge/domains/systems.json`（`sys.inf` 分支）、`sources.json`、`docs/systems-theory/research/sys.inf.md`、`research-log.md`、`docs/systems-theory/content-brief.md`
- 方式：只读审计；未修改正文、数据或脚本，未运行 `npm run build` / `test`

## 总体结论

**修复后通过（残余建议见下）。**

原报告 12 条（阻断 0、重要 5、建议 7）已按修改要点修复；修复后只读复核逐条确认 **12/12 通过**（见文末「复核后修复验证」）。原 5 处重要级计算/公式硬错误与 7 处建议级问题均已消除，未发现阻断级遗留问题。复核中新发现 1 条轻微数值表述回归（`edge/runtime.md:130` 的「约基座 BF16 权重的 9%」应约为 5.7%，不影响 LoRA 主要结论），列入残余建议；外部链接与厂商数字的独立核验缺口仍按文末说明保留。

## 证据与检查计数

- **页面规模**：68 个正文文件（13 主题 + 55 单元），加方向导论 `inf.md`；正文约 1,029,452 字符、14,953 行。
- **教学构件**：55 个「手算示例」章节、55 个「自测」章节、46 个「常见误区」章节、57 个 `text` 伪代码/流程块、13 张 SVG 图、1,147 处 `source:` 引用。
- **来源覆盖**：正文使用 171 个唯一 source id，全部存在于 `sources.json`；来源类型（同行评议、预印本、厂商博客、官方文档、仓库）在正文与来源条目中基本明确区分。
- **脚本检查**：
  - 13 个主题逐个运行 `node scripts/check-systems-topic.mjs sys.inf.<topic>`，均 `problems=0`。
  - `node scripts/systems-audit.mjs`：`issues=0`、`warnings=0`；单元长度最小 9,602、中位 14,032、最大 24,745 字符。
  - `node scripts/theory-report.mjs --domain systems --strict`：`expected 173 / present 173`，`unitsComplete 137/138`；报 2 项，其中 1 项为域外 `sys.train.longctx.throughput` 的 `unbalanced $ signs`，1 项为 `status mismatch`，均不属于 `sys.inf` 范围。
  - 静态扫描：内部 `topic:` / `unit:` / `branch:` / `path:` / `story:` 链接均可解析；0 处真正占位语；0 处表格数学裸竖线；0 处 SVG 缺少 `role` / `title` / `desc`；0 处 `figcaption` 内含 `$`、反引号或 Markdown 链接；0 处 `\(...\)` / `\[...\]` / `\tag`；0 处行内 `$$`。
- **手算复核**：覆盖全部 55 个手算示例章节，独立复算 60 余组关键公式与数值；另对 171 个来源中的重点条目、`systems.json` 的 13 个主题 keypoints/frontier/outcomes 与正文覆盖关系做了对照。

## 问题清单

### 阻断（0）

无。

### 重要（5）

#### 1. `kv/decode.md:118` — `B→∞` 的 decode 算术强度公式分母错误

- **位置**：`src/content/handbook/systems/inf/kv/decode.md:110-121`（公式在 118 行）
- **问题**：公式写成

  $$
  I_{\mathrm{decode}}(B\to\infty)\approx
  \frac{2P+4L n_q s d_h}{P b_w+s\,m_{\mathrm{KV}}},
  $$

  分母仍保留了权重项 $P b_w$。但当 $B\to\infty$ 时，单步 FLOPs 与 KV 字节都随 $B$ 增长、权重只读一次并被摊薄，取极限后分母应为 $s\,m_{\mathrm{KV}}$，权重项应消失。
- **依据**：由正文的
  $F_{\mathrm{step}}\approx 2PB+4BLn_qsd_h$、$V_{\mathrm{step}}\approx Pb_w+Bs\,m_{\mathrm{KV}}$，
  得
  $\lim_{B\to\infty}F_{\mathrm{step}}/V_{\mathrm{step}}=(2P+4Ln_qsd_h)/(s\,m_{\mathrm{KV}})$。
  按当前展示公式代入 8B、$s=4096$、BF16，结果约 1.1 FLOP/B，与紧接着写的「约为 34 FLOP/B」直接矛盾；用正确分母计算为 33.8 FLOP/B，恰好吻合。
- **建议修复**：将分母改为 $s\,m_{\mathrm{KV}}$，并补一句「$B\to\infty$ 时权重项 $Pb_w/B$ 被摊薄，故极限中只剩 KV 字节」；同时保留 $B=1$ 公式不动。

#### 2. `batching/continuous.md:114,118,168` — 56 条等待请求与 63 条完成数自相矛盾

- **位置**：`src/content/handbook/systems/inf/batching/continuous.md:114,118,168`
- **问题**：示例设定「另有 56 条 20-token 短请求在等待队列中」，但推导按第 20–200 轮共 180 轮、7 个槽位给出 $7\times180=1260$ 个槽位-迭代，完成 $1260/20=63$ 条新请求，总完成 $8+63=71$ 条、利用率 100%、吞吐 400 token/s。等待队列只有 56 条，最多只能补 8 批（56 条），无法完成 63 条。
- **依据**：56 条短请求、每批 7 条，共 8 批；分别在第 20、40、…、160 轮补入，并在第 40、…、180 轮完成，第 180 轮后已无等待请求。于是：
  - 有效输出 $=340+56\times20=1460$ token；
  - 槽位-迭代仍为 $8\times200=1600$，利用率 $=1460/1600=91.25\%$；
  - 完成请求数 $=8+56=64$；
  - 吞吐 $=1460/4.0=365$ token/s；
  - 相对静态批 $=1460/340\approx4.29$ 倍，而非 4.71 倍。
  若希望保留原文 63 条/71 条/100%/400 token/s，则等待队列应改为 63 条（第 20–180 轮共 9 批，最后一批在第 200 轮完成）。
- **建议修复**：二选一——把等待请求数改为 63 条并核对「第 20 到第 200 轮共 180 轮」的边界；或保留 56 条并同步改为 64 条完成、1460 token、91.25%、365 token/s、4.29 倍。两种改法都要同步更新 168 行自测答案。

#### 3. `serving/capacity.md:316` — 平均端到端延迟算错（3.18 s 应为 4.08 s）

- **位置**：`src/content/handbook/systems/inf/serving/capacity.md:316`
- **问题**：90% 短请求、10% 长请求的例子中，短请求 E2E 2.28 s、长请求 E2E 20.28 s，原文写
  $0.9\times2.28+0.1\times20.28=3.18$ s。实际 $2.052+2.028=4.08$ s。3.18 s 来自另一组 95%/5% 权重（383 行，$0.95\times2.28+0.05\times20.28=3.18$，那一处正确），此处混用了两组分布。
- **依据**：$0.9\times2.28=2.052$，$0.1\times20.28=2.028$，合计 4.08 s；原文随后又用「按平均端到端 3.18 s 算 Little 并发」，会把平均并发低估约 22%。P95 = 20.28 s 的判断不受影响，平均输出 190 token 的计算也正确。
- **建议修复**：平均 E2E 改为 4.08 s，并同步修改「按平均端到端 4.08 s」及任何由它推导的 Little 并发表述；或把例子改成与 383 行一致的 95%/5% 分布并重算平均输出长度（145 token）和相关数字。

#### 4. `batching/memory.md:147` — sleep level 1 释放量求和错误（72.0 GiB 写成 69.4 GiB）

- **位置**：`src/content/handbook/systems/inf/batching/memory.md:147`
- **问题**：原文写「level 1 卸载权重 14.9 GiB、丢弃 KV 52.0 GiB、释放激活/图/其他约 5.1 GiB，共约 69.4 GiB，占 80 GiB 的 86.8%」。三项实际相加为 $14.9+52.0+5.1=72.0$ GiB，占 80 GiB 的 90.0%；69.4 GiB 与 86.8% 均无法由给出的分项得到。
- **依据**：同页 135 行的账本为 $M_{\mathrm{GPU}}=80$ GiB、$u=0.90$ 预算 72 GiB，$14.9+52.0+2.6+2.0+0.5=72.0$ GiB。level 1 若把权重、KV、激活/图/其他全部释放，GPU 空出 72.0 GiB（90%），剩下 8.0 GiB；69.4 GiB 更接近漏加 2.6 GiB 激活或 2.0 GiB 图缓冲。
- **建议修复**：把「共约 69.4 GiB，占 80 GiB 的 86.8%」改为「共约 72.0 GiB，占 80 GiB 的 90%」；若实际语义是「保留 2.6 GiB 激活」或因安全余量只释放 69.4 GiB，则明确写出保留项与口径，不要与 135 行账本冲突。

#### 5. `edge/runtime.md:119-124,183` — 7B 模型的 LoRA 适配器按全 4096×4096 计算，且字节公式量纲错误

- **位置**：`src/content/handbook/systems/inf/edge/runtime.md:119-124,183`
- **问题**：本单元前面的运行时假设是 7B 稠密模型，但 119–124 行把 7 个投影矩阵都按 $4096\times4096$ 计算：
  $7\times32\times16\times(4096+4096)=29{,}360{,}128$，得 58.7 MB。对 Llama-2-7B 风格配置（$d_{\mathrm{ff}}=11008$，与 `serving/lora.md:229,328` 一致），每层系数为
  $4(4096+4096)+2(4096+11008)+(11008+4096)=78{,}080$，全模型 7 模块 $r=16$ 为 39.98M 参数、BF16 约 80 MB，不是 58.7 MB。另 `\frac{P_{\text{adapter}}\times2}{8\text{ bit/B}}` 量纲不成立：若按字面数值计算为 $29{,}360{,}128\times2/8=7.34$ MB，而非 58.7 MB；58.7 MB 实际来自 $P\times2$ 字节。
- **依据**：全 4096×4096 的 32 层 7 投影本身只对应约 3.76B 参数，不是 7B 模型；跨单元 `serving/lora.md` 已明确采用 11008 并把完整适配器估为约 80 MB。本单元 183 行按 58.7 MB 推出的「10 个约 587 MB、4K 总内存 5.77 GB、32K 9.53 GB」应分别为约 800 MB、5.98 GB、9.74 GB；「8 GB 可缓存 / 32K 放不下」的定性结论不变，但数字与同书另一单元不一致。
- **建议修复**：要么明确声明「为简化，假设所有投影均为 $4096\times4096$，不是实际 7B 结构」，并把 7B 表述改为「简化 7 模块算例」；要么改用 $d_{\mathrm{ff}}=11008$ 重算参数、显存与 183 行数字。同时把存储公式改为 $M=P\times2\ \text{B}$（或 $P\times16\ \text{bit}/(8\ \text{bit/B})$），去掉错误的 `/8 bit/B`。

### 建议（7）

#### 6. `distributed/pd.md:193` — GiB 与 GB 混加

- **位置**：`src/content/handbook/systems/inf/distributed/pd.md:193`
- **问题**：写「$704\times2304\times40\ \mathrm{KiB}=61.9$ GiB，加权重 17.5 GB 约 79.4 GB」。61.9 GiB 与 17.5 GB 单位不同，直接相加得 79.4 是混用单位。
- **依据**：61.9 GiB $=66.5$ GB；加 17.5 GB 得 84.0 GB（约 78.2 GiB）。仍小于 141 GB，结论不变。
- **建议修复**：统一为十进制 GB：「61.9 GiB ≈ 66.5 GB，加权重 17.5 GB 约 84.0 GB（78.2 GiB）」；或统一为 GiB。

#### 7. `engine/runtime.md:115` — `f_exp=0.1` 的 CUDA Graph 收益百分比不准确

- **位置**：`src/content/handbook/systems/inf/engine/runtime.md:115`
- **问题**：前文 $T_{\mathrm{gpu}}=12$ ms、$f_{\mathrm{exp}}=0.4$ 时，$T_{\mathrm{eager}}=13.382$ ms、$T_{\mathrm{graph}}=12.05$ ms，降约 9.9%，正确。随后写「若 $f_{\mathrm{exp}}=0.1$，收益降到约 2.6%」，但同一 $T_{\mathrm{gpu}}=12$ ms 下 $T_{\mathrm{eager}}=12+0.1\times3.456=12.3456$ ms，收益 $0.2956/12.3456\approx2.39\%$（相对 $T_{\mathrm{graph}}=12.05$ 为 2.45%）；若承接前句 $T_{\mathrm{gpu}}=60$ ms，则收益仅约 0.49%。
- **依据**：无论以 12 ms 还是 60 ms 为基线，2.6% 都不成立。
- **建议修复**：写明「仍在 $T_{\mathrm{gpu}}=12$ ms 下，$f_{\mathrm{exp}}=0.1$ 时收益约 2.4%」；若要接 60 ms，则改为约 0.5%。

#### 8. `engine/sglang.md:113,180` — 1500 MiB 写成 1.5 GiB、节省量换算不一致

- **位置**：`src/content/handbook/systems/inf/engine/sglang.md:113,180`
- **问题**：写 $8\times1500\times128\ \text{KiB}=1{,}536{,}000$ KiB $=1.5$ GiB；实际 $1{,}536{,}000$ KiB $=1500$ MiB $=1.4648$ GiB。有缓存为 450 MiB，节省 1050 MiB $=1.0254$ GiB，原文写约 1.05 GiB。按 1.5 GiB 与 450 MiB 相减则为 1.08 GiB，三处口径不一致。
- **依据**：1 GiB $=1024$ MiB；1500/1024 $=1.4648$，1050/1024 $=1.0254$。
- **建议修复**：统一用 MiB 表达（1500 MiB、450 MiB、节省 1050 MiB），或写 1.46 GiB、450 MiB、约 1.03 GiB。

#### 9. `reasoning/load.md:231` — 8 条并行分支的 KV 量高估为「9 GiB 以上」

- **位置**：`src/content/handbook/systems/inf/reasoning/load.md:231`
- **问题**：例 1 设定 $L_{\mathrm{in}}=1024$、输出 8192，并说「若再叠加并行采样的 8 条分支，单组就可能吃掉 9 GiB 以上（提示共享后）」。提示共享后总 token 为 $1024+8\times8192=66{,}560$，按 128 KiB/token 为 $8{,}320$ MiB $=8.125$ GiB，不到 9 GiB。
- **依据**：$66{,}560\times128$ KiB $=8{,}519{,}680$ KiB $=8{,}320$ MiB $=8.125$ GiB。若按不共享提示则约 10.125 GiB，但原文明确写「提示共享后」。
- **建议修复**：改为「约 8.1 GiB」；若希望保留「9 GiB 以上」，需把单条输出拉长到约 9,088 token 以上，或明确按提示不共享计算。

#### 10. `distributed/inference-tp.md:196,249` — DeepSeek-V3 EP 通信量的舍入不一致

- **位置**：`src/content/handbook/systems/inf/distributed/inference-tp.md:196,249`
- **问题**：写每层 $224$ KiB、58 层合计「约 13.0 MiB/token」，$B=32$ 时「约 415 MiB」。精确值：$224\times58=12{,}992$ KiB $=12.69$ MiB；$12.69\times32=406$ MiB。415 MiB 既不等于按 13.0 MiB 计算的 416 MiB，也不等于按 12.69 MiB 计算的 406 MiB。
- **依据**：$2\times8\times7168\times2=229{,}376$ B $=224$ KiB；$\times58=13{,}303{,}808$ B $=12.6875$ MiB；$\times32=425{,}721{,}856$ B $=405.99$ MiB。
- **建议修复**：写「约 12.7 MiB/token」与「$B=32$ 约 406 MiB」，或统一保留 13.0 MiB 并把乘 32 改为约 416 MiB，并注明四舍五入。

#### 11. `quant/awq.md` 与 `quant/ptq.md` 等单元存在模板化重复

- **位置**：`src/content/handbook/systems/inf/quant/awq.md:153-160` 与 `src/content/handbook/systems/inf/quant/ptq.md:165-175`；另见 `src/content/handbook/systems/inf/moe/balance.md:83` 与 `src/content/handbook/systems/inf/moe/disagg.md:81`
- **问题**：AWQ 与 GPTQ 单元共用了同一张 7B 有效位宽/显存表、同一组 $b_{\text{eff}}$ 与 7B 体积/带宽手算、以及高度相似的「长上下文稀释」与自测句式；MoE 的 `balance` 与 `disagg` 也重复了 Kimi K2 的 96 冗余/480 batch/224k/288k/0.21 美元整段数字。统计上，28 字符 shingle 的重叠对较高（如 `awq` vs `ptq` 456 对、`balance` vs `disagg` 437 对、`balance` vs `ep` 415 对）。这不是整段复制（未发现 ≥120 字符的完全相同段落），但读感偏模板化。
- **依据**：两门量化单元的知识目标不同（AWQ 通道缩放 vs GPTQ Hessian 补偿），却使用完全相同的算例；MoE 三个单元也反复复述同一部署数字，削弱各单元独立教学价值。
- **建议修复**：保留各自核心推导，但为 AWQ 换用不同模型规模/分组或直接用激活离群值算例，为 GPTQ 用 $2\times2$ 补偿与误差表；MoE 把 Kimi K2 结果集中在一处主讲，其他单元只链接并补各自机制示例。

#### 12. 来源核验状态未传递到正文与 `sources.json`

- **位置**：`docs/systems-theory/research/sys.inf.md:507,751`；`src/data/knowledge/sources.json:13564-14137`（6 个 `sys.inf` 仓库条目 note 写「链接检查超时或失败，未完成自动核验」）；正文示例 `src/content/handbook/systems/inf/moe/balance.md:83`、`src/content/handbook/systems/inf/multimodal/encoder.md:125`
- **问题**：研究笔记 507 行把 `sglang-kimi-k2-ep-blog` 标为「待核验」，751 行还列出 `sglang-hetero-epd-blog`、`sglang-hicache-distributed-blog`、`sglang-paged-experts-blog`、`sglang-diffusion-blog`、`sglang-fast-recovery-blog`、`sglang-rfork-blog`、`sglang-chunked-pipeline-blog`、`sglang-constrained-beam-blog`、`sglang-eagle3-vertex-blog`、`sglang-gb200-blog` 等 2026 博客 URL 未完成核验；6 个 `sys.inf` 仓库（DeepEP、EPLB、DeepGEMM、FlashMLA、LMCache、MLC-LLM）的 `sources.json` note 仍写「未完成自动核验」。但正文（如 Kimi 的 96 冗余/480 batch/224k/288k tok/s/$0.21/M、异构 EPD 的 P99 与吞吐倍数）以较确定口吻引用这些厂商自报数字，未逐处标「待核验」。Kimi 段落有「特定配置下」的限定，但未说明 URL/数字尚待独立复核。
- **依据**：复核人无法在不联网的条件下确认这些 2026 博客和仓库链接；研究笔记本身已标注待核验，说明这是已知边界，只是没有同步到发布面。
- **建议修复**：在 `sources.json` 对应条目 note 与正文括号中统一加「厂商自报，未独立复算/待核验」；优先补核 2026 博客 URL 与仓库链接。若无法核验，保留数字时应明确限定为「按该博客报告」并去掉确定性表述。

## 已确认的优点 / 无需改动

- **核心概念与公式**：KV 字节公式 $2L n_{\mathrm{kv}} d_h b$、GQA/MQA/MLA 的 KV 与 RoPE 解耦/投影吸收、paged attention 与块表、prefix caching 哈希链、continuous batching/chunked prefill、PD 分离与 goodput、TTFT/TPOT/TBT/ITL 定义与分位数、MoE EP/all-to-all、FP8 E4M3/E5M2 数值范围（含 E4M3FN ±448）、GPTQ Hessian 补偿、AWQ 通道缩放、SmoothQuant、投机解码拒绝采样与 $\alpha/\gamma/c/\beta$ 成本模型、EPD/多模态流式、端侧 offload 与可靠性指标等，均与主要文献一致，推导链条完整。
- **来源与证据类型**：1,147 处引用覆盖 171 个唯一来源，正文普遍标明「同行评议/预印本/厂商博客/官方文档/仓库」，能区分论文结论与厂商自报数字；DistServe、Orca/Sarathi、SGLang、vLLM、DeepSeek-V3、ServerlessLLM、SamePath 等关键来源在使用处有年份/会议或预印本限定。
- **新增主题与边界**：`kvcache`、`reasoning`、`moe`、`multimodal` 四个新增主题各 3–5 单元，体量与旧主题相当（新增单元约 15.6k–23.2k 字符），公式、表格、伪代码与手算齐备；与 `kv`、`batching`、`spec`、`distributed`、`serving`、`edge` 的边界清楚，没有把同一问题重复开成孤立单元。
- **结构与可访问性**：13 主题 / 55 单元与 `systems.json` 完全一一对应；全部 13 个主题 `check-systems-topic` 为 0 问题；`systems-audit` 0 issues / 0 warnings；13 张 SVG 均有 `role`、`title`、`desc`；没有断链、占位语、裸竖线表格或非法公式分隔符。
- **教学呈现**：每单元都有「问题动机—定义/假设—机制推导—手算—对比/变体—误区—自测—来源」闭环；小主题的 3 单元并不单薄，手算与误区数量充足；图注与正文分工明确。

## 真实剩余缺口

1. **未做联网独立核验**：本次按只读约束未访问外网，2026 年预印本、SGLang/vLLM 官方博客与 6 个仓库链接的可用性/版本内容未独立确认；研究笔记 751 行列出的 2026 博客 URL 待核，属于发布前应补齐的证据链。
2. **厂商数字的条件性**：224k/288k tok/s、$0.21/M、SGLang 495 s→0.63 s、SamePath 60–81% 等均为特定模型/GPU/负载下的厂商或预印本自报，正文虽多有「特定配置」限定，仍无法替代独立复现；报告未将其视为普适常数。
3. **未做渲染与构建验证**：按任务约束未运行 `npm run build` / `test`，因此只验证了 Markdown/公式/链接/SVG 的静态结构，未检查实际页面渲染、CSS 布局与移动端表现。
4. **域外脚本问题**：全局 `theory-report` 仍报告 `sys.train.longctx.throughput` 的 `unbalanced $ signs` 与 1 个 `status mismatch`；不属于 `sys.inf`，但会作为全站报告噪声存在，建议由训练方向负责人另修。
5. **重复度与示例多样性**：量化与 MoE 单元之间仍有模板化共享算例；不影响正确性，但建议后续迭代时降低重复度（见建议 11）。

## 复核后修复验证

复核时间：2026-12-25（修复后只读复核）。未修改正文、数据或脚本，未运行 `npm run build` / `test`。

### 原问题修复确认（12/12）

| 原编号 | 修复位置 | 复核结果 |
| --- | --- | --- |
| 1 | `kv/decode.md:118-122` | 通过。$B\to\infty$ 分母已改为 $s\,m_{\mathrm{KV}}$，并补权重被 $B$ 摊薄的说明；按 8B、$s=4096$ 复算为 33.8 FLOP/B。 |
| 2 | `batching/continuous.md:114,118,168` | 通过。56 条等待请求分 8 批、第 180 轮结束；总量 1460、槽位容量 1600、利用率 91.25%、完成 64 条、365 tok/s、4.29×；自测同步。 |
| 3 | `serving/capacity.md:316` | 通过。90/10 例平均 E2E 已改 4.08 s，Little 并发同步为 4.08；383 行 95/5 例的 3.18 s 仍正确。 |
| 4 | `batching/memory.md:147` | 通过。三项相加为 72.0 GiB、占 80 GiB 的 90.0%，并注明剩余约 8 GiB。 |
| 5 | `edge/runtime.md:119-130,186` | 通过。改用 $d_{\mathrm{ff}}=11008$，$P=39{,}976{,}960$、约 80.0 MB，公式改为 $P\times2\ \text{B}$；10 个 800 MB，预算 5.98/9.74 GB，自测同步。 |
| 6 | `distributed/pd.md:193` | 通过。已统一为 61.9 GiB≈66.5 GB，加 17.5 GB 约 84.0 GB（78.2 GiB）。 |
| 7 | `engine/runtime.md:115` | 通过。已明确在 $T_{\mathrm{gpu}}=12$ ms 下 $f_{\mathrm{exp}}=0.1$ 收益约 2.4%；60 ms 的情形仍约 2.2–2.3%。 |
| 8 | `engine/sglang.md:113,180` | 通过。1500 MiB（约 1.46 GiB）、450 MiB、节省 1050 MiB（约 1.03 GiB），前后一致。 |
| 9 | `reasoning/load.md:231` | 通过。已改 66,560 token、8,320 MiB、8.125 GiB（约 8.1 GiB）。 |
| 10 | `distributed/inference-tp.md:196,249` | 通过。已改 12.7 MiB/token、$B=32$ 约 406 MiB。 |
| 11 | `quant/awq.md:149-165,205`；`moe/disagg.md:81` | 通过。AWQ 改 13B 独立算例，6.91/7.31/8.13 GB、4k 2.86×、32k 1.57× 复算一致，自测同步；`disagg` 的 Kimi K2 段落已去重并指向 `balance`。 |
| 12 | `moe/balance.md:83`；`multimodal/encoder.md:125`；`sources.json` | 通过。正文厂商数字已加「厂商博客自报，未独立复算」；`sources.json` 13 条博客 note 已加说明；6 个 `sys.inf` 仓库 note 保留「未完成自动核验」。 |

### 复核后脚本与结构检查

- 13 个主题 `check-systems-topic` 均 `problems=0`。
- `systems-audit`：`expected=173`、`present=173`、`issues=0`、`warnings=0`。
- `theory-report --domain systems --strict`：`issues=0`（本轮复查中此前的域外 `sys.train.longctx.throughput` 问题不再出现）。
- `sources.json` 为合法 JSON；`systems.json` 13 主题 / 55 单元与文件仍一一对应。

### 新发现（1 条轻微，建议级）

- **`edge/runtime.md:130` — 「约基座 BF16 权重的 9%」算错**：7B 模型 BF16 权重约 14 GB（13.0 GiB），10 个适配器 800 MB 占约 **5.7%**，不是 9%。9% 若按 32K 总内存约 8.94 GB 计算才成立。建议改为「约 5.7%」或「约占 32K 总内存 9%」。该问题不影响 LoRA 大小、预算与自测的主要结论；列为本节唯一残余数值建议。

### 仍存在的外部核验缺口

1. **仓库链接**：`deepep-repo`、`eplb-repo`、`deepgemm-repo`、`flashmla-repo`、`lmcache-repo`、`mlc-llm-repo` 的 `sources.json` note 仍为「链接检查超时或失败，未完成自动核验」。
2. **厂商博客**：13 条博客 note 已标「厂商博客自报，未独立复算」，但 URL 可达性、发布日期与页面版本未在本轮只读复核中联网确认；Kimi 224k/288k tok/s、$0.21/M、SGLang 异构 EPD 等数字仍属特定配置下的厂商自报，不能当作通用常数。
3. **未做构建/渲染验证**：按约束未运行 `npm run build` / `test`，实际站点渲染、CSS 布局与移动端表现未验。

**结论**：原 12 条修复全部通过；整体状态更新为「修复后通过（残余建议见下）」。残余为上述 1 条轻微百分比表述与外部核验缺口，均不构成阻断。

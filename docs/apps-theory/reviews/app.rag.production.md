# `app.rag.production`（生产化与治理）独立复核报告

- 复核日期：2026-12-25
- 复核范围：`src/content/handbook/apps/rag/production.md`（主题页）与 `src/content/handbook/apps/rag/production/{permission,lifecycle,cost,security}.md`（4 个单元），共 5 个文件；同时核对 `src/data/knowledge/domains/apps.json` 中 `app.rag.production` 的 keypoints/sources、`src/data/knowledge/sources.json` 中被引用来源，并抽查 `app.product.api`/`app.product.architecture`/`app.product.safety`、`app.rag.index.metadata`、`app.rag.ann.filter` 等相邻主题的边界。
- 复核方法：完整通读 + `node scripts/check-apps-topic.mjs app.rag.production` + `node scripts/apps-audit.mjs` + Node/Python 逐步复算全部手算与关键推导 + arXiv abs 页、Crossref、EuroSys 2025、USENIX Security 2025 官方页面与官方文档 URL 可达性核对。
- 统计：4 个单元页 64,122 非空白字符、33,389 汉字；主题页 6,486 字符、2,575 汉字；5 页合计 70,608 字符、35,964 汉字（`check-apps-topic` 口径）。

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| `app.rag.production` | 主题页 | Pass with fixes | 2024–2026 前沿来源的会议/证据类型误标（major，系统性问题，见第 3 节）；结构与导航、SVG、链接、长度均合格 |
| `app.rag.production` | `permission` 权限、多租户与访问控制 | Pass with fixes（含 blocker） | 示例二“5% 跨租户匹配”与“20 个百分点命中率/120,000 次未命中”自相矛盾（blocker）；访问判定公式中公共语料与租户等式、`D(u)` 符号不一致（major）；CacheProbe 证据类型与边界声明为 minor |
| `app.rag.production` | `lifecycle` 增量索引、更新与删除传播 | Pass with fixes（含 blocker） | 阈值处额外查询时间写成 421 s/天，按公式应为 400 s/天（blocker）；伪代码先解析全部文档再“跳过解析”与成本模型矛盾（major）；与 `app.rag.index.metadata` 增量/删除内容大面积重叠（major） |
| `app.rag.production` | `cost` 缓存、成本与延迟优化 | Pass with fixes | p95“150 个慢请求中的中位位置”算错（major）；RAGCache/CacheBlend/vCache 等来源会议误标为预印本（major）；与 `app.product.api.cost`、`app.product.architecture.routing` 及 `security` 重复（major） |
| `app.rag.production` | `security` 投毒、隐私与安全治理 | Pass with fixes | 判别正确概率 `P_correct=Φ(z)` 公式与推导错误（major）；GraphRAG under Fire 的论文对象/结论被误述为社区摘要全局问答放大（major）；MIA-RAG 等来源会议/证据类型误标（major） |

## 2. 逐单元发现

### `app.rag.production.permission` 权限、多租户与访问控制

- **[blocker]** `src/content/handbook/apps/rag/production/permission.md:223` — 原文：“假设语义缓存不按租户隔离，且 5% 的查询能与另一租户的缓存条目相似度超过阈值 0.90。在 60 万次/天中，平均有 $0.05\times600{,}000=30{,}000$ 次跨租户命中/天……给缓存键加上 $\tau_u$ 与 $v_{\mathrm{acl}}$ 后，跨租户命中归零，但假设跨租户相似匹配原本贡献 20 个百分点命中率（从 55% 降到 35%），则每天多出 $0.20\times600{,}000=120{,}000$ 次未命中，按后文单查询成本约 ¥0.00918 计算，增加约 ¥1,102/天。”
  - 复算：5% 的查询能与另一租户条目相似 ⇒ 每天最多只有 `0.05×600,000=30,000` 次跨租户相似命中，对应命中率最多 5 个百分点；撤掉跨租户共享后最多损失 5pp，而不是 20pp。若坚持 20pp（120,000 次/天），前提中的 5% 必须改为至少 20%（若从 60 万次/天仍是 120,000 次）；若保留 5%，则 30,000 次未命中按 ¥0.00918 约为 ¥275.4/天，而不是 ¥1,102/天。两个假设不能同时成立。
  - 建议修正：统一假设为“20% 的查询可跨租户匹配”，并保留 120,000 次/天、¥1,102/天；或保留 5%，把命中率变化改为 55%→50%（或更小），把“每天多出”改为 30,000 次、¥275.4/天，并相应调整自测/误区中的引用。
- **[major]** `permission.md:35,40` — 原文：`permission.md:35` 定义“可选的显式拒绝集合 $D(c_i)$”；`:40` 的访问判定写为
  $\mathrm{auth}(u,c_i)=\mathbf{1}[\tau(c_i)=\tau_u]\cdot\mathbf{1}[\mathrm{pub}(c_i)\ \lor\ (A(c_i)\cap G_u\neq\varnothing\ \land\ c_i\notin D(u))]$。
  - 问题一：`D(u)` 未定义（前文定义的是块上的 $D(c_i)$），符号表也未列出；
  - 问题二：`pub(c_i)` 被放在 $\mathbf{1}[\tau(c_i)=\tau_u]$ 的外层 AND 里面，而示例三假设公共语料 $S=500{,}000$ 块只索引一份、由 100 个租户共享（`permission.md:229-243`）；按现式，租户 B 读共享公共块仍要求 $\tau(c_i)=\tau_B$，公开标记对跨租户公共语料无法生效，与隔离成本模型矛盾。
  - 建议修正：先明确拒绝集合的归属（如 `u\notin D(c_i)` 或 $D(c_i)\cap G_u=\varnothing$），并把访问谓词写成 `1[pub(c_i) ∨ (τ(c_i)=τ_u ∧ A(c_i)∩G_u≠∅ ∧ 未被显式拒绝)]`；或者在定义中明确 $S$ 的公共块采用什么全局租户标签/命名空间并让公式与之匹配。
- **[minor]** `permission.md:223` — “按后文单查询成本约 ¥0.00918 计算”在本单元并没有“后文”给出该数字；它来自下一单元 `cost.md:193` 的示例一（且未计检索与重排费用）。建议改为“按单查询成本示例约 ¥0.00918（见[缓存、成本与延迟优化](unit:app.rag.production.cost)）”，避免读者在本页找不到口径。
- **[minor]** `permission.md:276,304` — 把 `CacheProbe` 标为“预印本（2026）”；arXiv:2605.30613 的 Comments 写明“Accepted at SAGAI '26 (Workshop on Secure Agents for Generative AI)”。可改成“arXiv 预印本/研讨会论文（2026）”或按最终状态更新 `sources.json`。
- **[minor]** `permission.md:13-15,116,223,310` — 本单元对语义缓存跨租户命中、缓存键字段与租户隔离有较多展开，与 `src/content/handbook/apps/product/architecture/cache.md` 的缓存键/语义缓存/跨用户风险有主题重叠；`:310` 的边界只写“缓存成本、TTL 与 p95 归 cost”，未点名 `app.product.architecture.cache`。建议在边界句中补一句并链接。
- **复算通过**：`0.98^{10}=0.81707`（81.7%）；$N^*=782$ 时 $\Pr(\mathrm{Bin}(782,0.02)\ge10)=0.95005$；$782\times0.02=15.64$；$20{,}000\times768\times4=61.44$ MB，50 GB/s 为 1.23 ms，$2\times20{,}000\times768=30.72$ MFLOP，100 GFLOP/s 为 0.31 ms；$s=0.5$ 时 1.536 GB、30.72 ms；扫描阈值 $0.01\times50\times10^9/(768\times4)\approx162{,}760$；暴露窗口 $416.7\times5\times0.4\times0.08\approx66.7$ 次、$\varepsilon=10$ 时 $0.75$ 分钟；审计 1.2 GB/天、36 GB/30 天，10% 抽样为 120 MB/天、3.6 GB/30 天；隔离存储 $4.608$ GB 与 $156.672$ GB、比值 34.0；自测 2/3 的 0.3366、66.3%、$N=260$、2.1504 GB、62.976 GB、29.29 倍均与正文一致（`D(u)` 符号问题不影响这些数字）。自测 2 的 $P(X\ge1)$ 与二项尾概率计算、自测 3 的比值均正确。

### `app.rag.production.lifecycle` 增量索引、更新与删除传播

- **[blocker]** `src/content/handbook/apps/rag/production/lifecycle.md:199` — 原文：“按每天 0.3 个百分点累积，约 $4.76\%/0.3\%\approx15.9$ 天达到阈值；阈值处额外查询时间为 $421$ s/天，与重建 400 s 基本相当。”
  - 复算：$Q t_{\mathrm{ann}}=1{,}000{,}000\times0.008=8{,}000$ s/天；阈值解 $8{,}000\,r_t/(1-r_t)=400$ 得 $r_t/(1-r_t)=0.05$、$r_t^*=4.7619\%$，此时额外查询时间按定义恰为 **400 s/天**，不是 421 s/天。421 s/天对应 $r_t=5\%$ 时 $8{,}000\times0.05/0.95=421.05$，即把阈值 4.76% 粗化为 5% 后才出现；与前一句“$4.76\%$ 达到阈值”矛盾。
  - 建议修正：把“421 s/天”改为“400 s/天”（若要保留 5% 的口径，需先说明阈值取近似 5%，且天数也应改为约 16.7 天）。同一段的 10% 情形 $8{,}000\times0.1111\approx889$ s/天、2.2 倍计算正确。
- **[major]** `lifecycle.md:148-153`（伪代码） — 原文：
  ```text
  1  for d in B:
  2      parse(d, π) → 候选块 C_d；每块算 h(c)=H(text‖meta‖π‖κ‖m_e)
  3      Δ_doc ← 哈希发生变化的文档；其余文档跳过解析/嵌入
  ...
  6  若 m_e 或 π 变化: 标记全量迁移，禁止增量复用旧向量
  ```
  - 问题：伪代码对批次中每篇文档先 `parse(d, π)` 再判断“哈希发生变化的文档；其余文档跳过解析/嵌入”，若 `B` 包含未修改文档，则解析已经发生，无法达到正文和示例声称的“文档级/块级增量只解析 600 篇”（`lifecycle.md:170-174,179-180`）；且 `:153` 的版本变化条件漏掉 `κ`（分块配置），与 `:38` 把 `π,κ,m_e` 均纳入哈希、以及 `:91` 的说明不一致。若 `B` 本来就是上游筛过的变更文档，则 `Δ_doc` 的“其余文档跳过解析”也不应出现在循环内。
  - 建议修正：在解析前先用文档级指纹/清单（doc_id、版本、doc_hash）筛出 `Δ_doc`，只对 `Δ_doc` 调 `parse`；把步骤 3 移到循环外或改为“仅对 Δ_doc 解析”；步骤 6 写成“若 m_e、π 或 κ 变化”。
- **[major]** `lifecycle.md:76-100,103-125,203-207,280-282`（边界与重复） — 本单元的核心增量机制与 `src/content/handbook/apps/rag/index/metadata.md:58-84,115-129` 高度重叠：两者都用“哈希含解析器/分块配置/嵌入模型版本”、都对比文档级与块级重嵌入、都给删除顺序/级联（向量、倒排、父块、缓存）与蓝绿/影子切换；`metadata.md` 的 keypoints 也明确写“增量索引依据哈希与版本只重算变更块”“文档删除与权限变更必须级联到块、向量与缓存”，且已有自己的增量手算示例。当前 `lifecycle.md:282` 的边界句只把“文档解析、分块算法与元数据字段设计”归 `app.rag.index`，未明确增量/删除传播由谁主写。
  - 建议：把 `index.metadata` 定位为“记录字段、manifest 与索引侧 diff/过滤语义”，把生产级成本（解析/嵌入/批处理账）、墓碑经济性与重建阈值、跨存储删除级联与删除证明、影子迁移/回滚与图/PQ 漂移作为 `lifecycle` 的独有内容；对重复的哈希公式/文档级对块级示例改为引用 `index.metadata` 或压缩为一段衔接，并在边界句中明确主归属。与 `app.rag.ann.filter` 的墓碑/压缩/重建也有交叉，可一并说明。
- **[minor]** `lifecycle.md:15` — 原文：“某知识库有 5 万篇文档、约 200 万个块……重嵌入 2 亿 token 级别的语料”；而 `:168` 的示例给出每块 350 token、共 $2{,}000{,}000\times350=7\times10^8$（7 亿）token。两者不一致，建议把前文改为“7 亿 token 级别”，或让前文明确是较早的粗略参数。
- **[minor]** `lifecycle.md:187` — “加上 150 条引用元数据与受影响摘要，合计约 14,400 次清理操作”：$12{,}000+2{,}250+150=14{,}400$，这里只计了 150 条引用元数据，未计“受影响摘要”的重算/失效操作；建议写成“另计 150 条引用元数据（受影响摘要另估）”或给摘要估计数，避免把摘要当零成本。
- **[minor]** `lifecycle.md:76,82`（同见 `cost.md:39,101`） — 符号表把 `e_emb`/`p_in`/`p_out` 定义为“¥/百万 token”，但公式 `C_full=...+\sum\ell(c)e_emb+C_index`、`C_inc=...+|\Delta_new|\bar\ell e_emb+...` 与 `\mathcal C(k)=...+T_in p_in+T_o p_out` 直接以 token×“¥/百万 token”相加，缺少 `/10^6`（或把单价定义为“¥/token”）。手算示例都正确乘了 $10^{-6}$，建议在公式处补上归一化因子，并说明 `C_full` 若表示“时间”时 `e_emb` 已换算为时间，否则不要把“成本”和“耗时”写成同一符号。
- **复算通过**：全量 700,000,000 token、¥350、31,250 批、1,562.5 s（26.0 min）、解析 3,125 s（52.1 min）；文档级 24,000 块、8,400,000 token、¥4.2、18.75 s、37.5 s；块级 315,000 token、¥0.1575、15 批 0.75 s；边界位移 21,600 块、7,560,000 token、¥3.78、16.9 s；token 比 2,222 倍、40/1.5≈26.7 倍、7,560,000/8,400,000 的对比；墓碑 4.76%、15.9 天、10% 时 889 s/天与 2.2 倍；版本混合 $1-\binom{74}{10}/\binom{80}{10}=56.37\%$；去重 1.6M 唯一块、1.2288 GB、1.4×10^8 token/¥70、1.25 引用计数；迁移 6.144 GB/份、12.288 GB 峰值；自测 3 的 4.76%、23.8 天、556 s/天均正确（除本页 `:199` 的 421 以外）。

### `app.rag.production.cost` 缓存、成本与延迟优化

- **[major]** `cost.md:160` — 原文：“设 70% 快路径延迟 250 ms、30% 慢路径延迟 1,600 ms……150 个慢请求中的中位位置就是 p95 所在，所以‘平均成本降 60%’并不能推出‘p95 改善’。”
  - 复算：以 1,000 个请求为例（最近秩 p95 为第 950 个），快路径 700 个、慢路径 300 个；第 950 个是慢路径中的第 250 个（慢路径内约 83.3% 分位，按 300 个慢请求的中位数是第 150 个，对应总体第 850 个，即 p85），不是“150 个慢请求中的中位位置”。若慢路径占 10%（100 个/1000），p95 才恰好落在慢路径中位数；与给定 30% 矛盾。
  - 建议修正：改为“按 1,000 个请求计，p95 落在第 950 个请求，即 300 个慢请求中的第 250 个（慢路径约 83% 分位）”；或把慢路径比例改成 10% 后重新说明。p95≈1,600 ms 的结论本身仍成立。
- **[major]** `cost.md:142,277,279,304-308` — RAGCache、CacheBlend、vCache 的证据类型/会议误标为“预印本”：
  - `ragcache-2024`：`cost.md:142,277,304` 写“预印本，2024”；Crossref 记录（DOI 10.1145/3768628）显示该论文发表于 **ACM Transactions on Computer Systems, 2025-11-07**，作者 Chao Jin 等与正文引用一致；
  - `cacheblend-2024`：`:142,277,305` 写“预印本，2024”；EuroSys 2025 accepted-papers 页面列有 *CacheBlend: Fast Large Language Model Serving for RAG with Cached Knowledge Fusion*，应为 **EuroSys 2025**；
  - `vcache-2025`：`:279,307` 写“预印本，2025”；arXiv:2502.03771 的 Comments 为“ICLR 2026 (accepted)”，应为 **ICLR 2026**；
  - `cacheprobe-2026`：`:243,279,308` 写“预印本，2026”；arXiv:2605.30613 显示“Accepted at SAGAI '26 (Workshop on Secure Agents for Generative AI)”，宜标“研讨会论文/预印本”。
  - 建议：同步修正正文标注、参考资料条目与 `sources.json` 的 `venue`/`note`/`year`（保留 arXiv 年份时可写“arXiv 2024；EuroSys 2025”这类双标注），不要把同行评议论文写成“预印本声称”。
- **[major]** `cost.md:122-160,203-216,277-281,314`（与相邻主题边界） — 本单元“提示缓存 TTL 盈亏”与 `src/content/handbook/apps/product/api/cost.md:54-84,126-150` 高度重合：两边都给出 $m>(w-r)/(1-r)=1.278$、$w=1.25,r=0.1$、泊松命中率 $1-e^{-\lambda T}$、同一组稀疏流量亏损结论，并各自配有同构手算；而本单元 `:314` 又声明“API 计费与批处理口径归 [模型 API、流式与成本](topic:app.product.api)”。同样，路由混淆矩阵/成本与 p95 部分（`:150-160,227-237`）与 `src/content/handbook/apps/product/architecture/routing.md:60-111` 的“期望成本混淆矩阵、误路由、p95 由慢路径占比决定”重复。
  - 建议：本单元保留 RAG 特有成本（含 $k$ 个检索块的输入 token 结构、语义缓存错误代价、知识 KV 缓存/融合、检索与重排预算、按 RAG 管线分解的 CPQ 与告警），把通用提示缓存计费/倍率/TTL 推导与通用路由/p95 推导改为一句前提 + 链接到 `app.product.api.cost`、`app.product.architecture.routing`，避免两处并行维护同一模型。
- **[major]** `cost.md:243`（与 `security.md:137,205` 跨单元重复） — 原文在“示例五”重复给出 CacheProbe 时序探测：$z=180/40=4.5$、4 次平均 $z=9.0$、$\sigma=90$ 时单次 $z=2.0$/4 次 $z=4.0$；`security.md:137,205` 使用同一组 Δ=180 ms、σ=40/90 ms、z=4.5/9.0/2.0/4.0 并展开成攻击探测算例。`:243` 自己还写“本单元只做成本—侧信道权衡，攻击细节与治理归[投毒、隐私与安全治理]”。同一组数值和探测推导在相邻两单元重复。
  - 建议：把 z 推导与 180/40/90 ms 计算归入 `security` 的攻击模型（或统一归入 `cost` 的侧信道成本节），另一单元只保留结论、成本权衡与链接，避免双份维护和后续修改不一致。
- **[minor]** `cost.md:162` — 提到“上下文压缩（抽取式/摘要式/LLMLingua 类）”但未给 `source:` 链接或来源记录；建议补 `LLMLingua` 来源或删去具体方法名，改为“上下文压缩方法”。
- **复算通过**：单查询 3,840 输入 token、¥0.00768 输入 + ¥0.0015 输出 = ¥0.00918；20 万次/天 ¥1,836、30 天 ¥55,080；$k=5/8$ 的 2,090/3,140 token 与 -38.1%/-15.3%；每块边际 ¥0.0007；3,500/3,840=91.1%；加检索/重排 ¥0.00075 后 ¥0.00993、¥1,986、99.3%、¥1,600 对应 161,128 次；前缀 2,000 token 10 次复用（1 写+9 读）0.0086 元、省 78.5%、每查询省 ¥0.00314、20 万次 ¥628；$\lambda=0.04$ 时 $M=1.0415$；$\lambda=1$ 时 0.1077；表内 0.7975/0.5231/0.1077 与 $\lambda T$ 阈值 0.245、20.4 分钟；陈旧率 3.28%/1.97%/13.3%/6 小时；语义缓存两配置 0.01098（+19.6%）与 0.00827（-9.9%）、验证条件 $fdF>c_v$；路由期望 0.0096、误路由 0.01004（+4.6%）、1.5% 困难误送简单；知识 KV $0.4\times0.9=36\%$、1,260 token、$2\times8\times10^9\times1260\approx2.0\times10^{13}$ FLOP、312 TFLOP/s 约 65 ms；自测 2/3 的 75.6%、1.1406、14.1% 均正确。

### `app.rag.production.security` 投毒、隐私与安全治理

- **[major]** `security.md:67-75,205` — 原文定义“单次测量噪声标准差为 $\sigma$，重复 $n$ 次取平均的判别信噪比约为 $z=\Delta/(\sigma/\sqrt n)$，$P_{\mathrm{correct}}=\Phi(z)$”，`:205` 又用 $\Phi(2)\approx0.977$、$\Phi(4)\approx0.99997$、$\Phi(0.72)\approx0.764$ 作为判别正确概率。
  - 问题：对“命中 vs 未命中”两种均值（相差 $\Delta$、共同噪声 $\sigma/\sqrt n$）的对称二分类，最优阈值在中点 $\Delta/2$，每类的正确概率相同且为 $\Phi(z/2)$，不是 $\Phi(z)$。$\Phi(z)$ 只在“把阈值放在未命中均值 0、做单侧检出”时才对命中类成立，但此时未命中类的误判率为 50%，不能把 $\Phi(z)$ 称为两种状态的“判别正确概率”。按对称口径复算：$z=4.5$ 单次 $\Phi(2.25)\approx0.9878$；$z=9$ 时为 $\Phi(4.5)\approx0.999997$；$\sigma=90$ 时 $z=2.0$ 单次 $\Phi(1)\approx0.8413$（不是 0.977），4 次平均 $z=4.0$ 为 $\Phi(2)\approx0.9772$（不是 0.99997）；$\sigma=250$ 时 $z=0.72$ 单次 $\Phi(0.36)\approx0.6406$（不是 0.764）。
  - 建议修正：把公式与文字改为对称阈值下的 $P_{\mathrm{correct}}=\Phi(z/2)$ 并重算 `:205` 各数；若确实采用单侧检验，则明确“命中检出率 $\Phi(z)$、未命中误报率 50%”，并把“判别正确概率”改名为“命中检出率”。`cost.md:243` 只使用 z 作量级描述，需跟着统一口径。
- **[major]** `security.md:37-39,127-133,201,243,265,274`（及 `production.md:79`） — 原文 `:243`：“[GraphRAG under Fire](source:graphrag-under-fire-2025)……把攻击面扩展到图检索与社区摘要，说明局部文档注入可通过图结构影响全局问答”。`:37-39` 把图投毒定义为“注入文档让错误事实合并进社区摘要，经全局问答被放大”，`:127-133` 定义社区摘要放大倍数 $A$ 并给出 $A=5$ 示例，`:265` 自测 4 也要求用“社区摘要/全局问题”机制回答。
  - 来源核对：arXiv:2501.14050 的摘要与正文明确写“This work mainly focuses on GraphRAG's local reasoning capabilities”，且“existing RAG poisoning attacks are less effective under GraphRAG than conventional RAG”；论文提出的是 GragPoison，利用知识图中共享关系做 relation injection、relation enhancement 与 narrative generation，使同一投毒文本同时破坏多个查询（摘要报告最高 98% 成功率、使用少于 68% 的投毒文本），并没有证明社区摘要被污染进而放大全局问答，也没有把“社区摘要/全局查询”作为主要攻击对象。
  - 建议修正：按论文实际结果重写前沿与参考文献描述（局部推理/实体关系图、既有攻击在 GraphRAG 下反而更弱、GragPoison 的共享关系多次查询放大及 98%/68% 数值的条件），把 `:37-39,127-133,201,265` 的“社区摘要→全局问答放大”明确标为**未获该文验证的机制假设/开放问题**，或补充真正研究 GraphRAG 社区摘要/全局查询投毒的来源；不要用 GraphRAG under Fire 为 A=5 示例背书。
- **[major]** `security.md:245,273`（并 `:91,249`、`production.md:79`） — 原文 `:245`：“[MIA-RAG](source:mia-rag-2025)（预印本，2025）研究针对 RAG 的隐蔽成员推断……”。来源核对：arXiv:2502.00306 的 Comments 写“This is the full version (27 pages) of the paper ... published at **CCS 2025**”；论文方法名为 **Interrogation Attack (IA)**，不是“MIA-RAG”。`MIAs` 作为“成员推断攻击”类别的统称可以，但把来源论文/攻击直接叫“MIA-RAG”会误导；`security.md:91` 的“且预印本未经同行评议”与 `:249` “现有证据多来自预印本”也与 PoisonedRAG（USENIX Security 2025）、该文（CCS 2025）及下文 GraphRAG under Fire（IEEE S&P 2026）不符。
  - 建议修正：改称“RAG 成员推断（Interrogation Attack）”或“Riddle Me This! 的成员推断攻击”，保留 `source:mia-rag-2025` 链接；将证据类型改为“同行评议（CCS 2025；arXiv 2025）”；把 `:91`/`:249` 的统括句改为“其中预印本与研讨会论文未经正式同行评议，按来源区分”，并同步 `sources.json`。
- **[major]** `security.md:243,274`、`cost.md:142,277,304-308`、`production.md:79`、`permission.md:276,304` — 会议/年份误标（系统性问题）：除上一条 MIA-RAG 外，RAGCache 应为 ACM TOCS 2025，CacheBlend 应为 EuroSys 2025，vCache 应为 ICLR 2026，GraphRAG under Fire 应为 IEEE S&P 2026（`security.md:243,274` 仍写“预印本，2025”）；CacheProbe 为 SAGAI '26 研讨会（`security.md:137,247,275`、`cost.md:308`、`permission.md:276,304`）。建议主代理统一更新 `sources.json` 的 `venue`/`note`/`year` 与所有正文的标注，避免“预印本”与“同行评议”混用。
- **[minor]** `security.md:137,205` — 与 `cost.md:243` 重复的 CacheProbe 时序推导（见 cost 单元发现）；建议单一归属，另一处只留结论与链接。
- **复算通过**：$rs=0.1$ 时 $k=1/3/5/10$ 的成功率 0.100/0.271/0.40951/0.651；$k_{\mathrm{eff}}=5\times0.4\times0.5=1$ 后 0.10；$P_{\mathrm{corr}}(5,2)=1-0.59049-0.32805=0.08146$；抽检 1%、$k=5$ 为 4.9%、$K=69$、500 篇为 0.9934；MIA 例 $n=20,\tau=2$ 的 TPR 0.3395、FPR 0.0357、Adv 0.3038，$n=5$ 的 0.2661/0.0728/0.1933，$n=1$ 的 0.06/0.015/0.045；图放大 $2{,}000\times0.25=500$、$10{,}000\times0.01=100$、$A=5$；日志 1.5 GB/天、135 GB/90 天、2.25 GB（5% 采样 30 天）、10.5 GB（全量 7 天）；自测 2 的 0.5695、0.3439、0.226 与自测 3 的 135 GB、2.25 GB 均正确。OWASP LLM Top 10 2025 的 LLM01/02/03/04/08/10 编号映射正确；PoisonedRAG 的“每目标问题 5 篇、百万级语料”与 arXiv 摘要一致。

## 3. 主题页发现

- **[major]** `src/content/handbook/apps/rag/production.md:79,81` — 原文 `:79`：“[RAGCache](source:ragcache-2024)（预印本，2024）与 [CacheBlend](source:cacheblend-2024)（预印本，2024）……[vCache](source:vcache-2025)（预印本，2025）……[MIA-RAG](source:mia-rag-2025)（预印本，2025）……[GraphRAG under Fire](source:graphrag-under-fire-2025)（预印本，2025）把投毒扩展到图与社区摘要……[CacheProbe](source:cacheprobe-2026)（预印本，2026）……”；`:81`：“以上预印本结论均依赖其模型、数据集与配置，不能当成普适定律。”
  - 问题与单元相同：RAGCache（ACM TOCS 2025）、CacheBlend（EuroSys 2025）、vCache（ICLR 2026）、MIA-RAG/“Riddle Me This!”（CCS 2025）、GraphRAG under Fire（IEEE S&P 2026）均非预印本；CacheProbe 为 SAGAI '26 研讨会；只有真正未正式发表的论文（如 `graphrag-2024` 等）应称预印本。`:81` 用“以上预印本”统括所有前沿结论也不成立，且 GraphRAG under Fire 的内容描述与论文实际局部推理/共享关系结论不符（见 security 单元）。
  - 建议：重写 `:79` 的证据类型与简称（MIA 论文用其标题/Interrogation Attack），更新 `:81` 为“上述研究（同行评议论文、研讨会论文与预印本）的结论均依赖其模型、数据集与配置”，并与 `sources.json` 同步。
- **其余复核通过**：主题页 4 个单元全部在知识树、学习路线/阅读顺序中链接；模块问题、学习目标、知识树分工表、演进主线、先修/关联/岗位路线、三条学习路线与可观察成果、前沿开放问题、阅读顺序与检查方式齐全；SVG 含 `role="img"`、`aria-labelledby`、`<title>`、`<desc>`，坐标在 `viewBox` 内，`<figcaption>` 为纯文本且与图示一致；全部 `topic:`/`unit:`/`branch:`/`source:`/`path:`/`story:` 链接解析成功；frontmatter `uid`/`kind`/`title`/`reviewed: "2026-12-25"`/`status: published` 与数据一致；无 H1、占位语、标题公式或表格裸竖线。主题页 6,486 非空白字符/2,575 汉字，满足下限。

## 4. 覆盖核对

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| `app.rag.production.permission` | 无；5/5 实质覆盖（块/向量 ACL 与标签、强制服务端过滤、权限传播与缓存/预生成校验、物理/命名空间隔离选型、检索引用审计与异常检测） | 无；动机、直觉边界、定义/符号/假设、二项推导、手算、对比表、7 条误区、前沿与自测/答案齐全 | 访问判定公式的公共语料/租户语义与 `D(u)` 问题（major，`permission.md:35,40`）；与 `app.product.architecture.cache` 的语义缓存/缓存键主题有重叠但边界句未点名（minor）；CUDA/多租户基础隔离链接到 `agt.infra.scaling.tenancy`、注入到 `app.prompt.injection`/`ev.safe.attack` 正确 |
| `app.rag.production.lifecycle` | 无；5/5 实质覆盖（内容哈希增量、删除面与级联、版本化/原子切换、墓碑/图/PQ 漂移重建、跨向量/摘要/图/缓存回滚传播） | 无；九要素齐全（手算、伪代码、表、7 条误区、自测均具备） | 与 `app.rag.index.metadata` 的增量哈希/删除级联、`app.rag.ann.filter` 的墓碑/重建重叠明显（major，`lifecycle.md:76-100,280-282`）；边界句未说明主归属；与 `permission` 的权限传播共享版本概念，分工基本清楚 |
| `app.rag.production.cost` | 无；5/5 实质覆盖（查询/检索/回答分层缓存与失效权限、RAGCache 知识 KV、难度路由与 p95、单位成本与预算告警、陈旧/权限/侧信道） | 无；九要素齐全；p95 解释与 Φ(z) 关联需修（见发现） | 与 `app.product.api.cost`（提示缓存倍率/TTL 盈亏）、`app.product.architecture.routing`（混淆矩阵/p95）大面积重复（major，`cost.md:122-160,314`）；与 `security` 重复 CacheProbe 时序算例（major，`cost.md:243` vs `security.md:137,205`） |
| `app.rag.production.security` | 无；5/5 实质覆盖（PoisonedRAG 少量投毒、来源认证/去重/隔离/异常检测、MIA 与日志最小化、OWASP 清单/红队、图/缓存审计攻击面与最小权限） | 无；九要素齐全；但图投毒机制来源归属错误、判别概率公式错误 | 与 `app.product.safety.privacy`（MIA/隐私最小化）、`ev.safe.attack`（注入/投毒）的边界总声明清楚，具体与 `app.product.safety.governance` 的审计/红队流程有少量交叉；核心问题是 GraphRAG under Fire 归属（major）与预印本/会议误标（major） |

## 5. 门禁输出

`node scripts/check-apps-topic.mjs app.rag.production`：

- `count: 0`，`problems: []`（主题页与 4 个单元均无结构、链接、来源 ID、占位语、标题公式、表格裸竖线等问题；`check-apps-topic` 的逐文件统计：`permission` 14,300 字符/7,416 汉字/178 公式/33 表行/1 代码块/7 来源链接/19 内部链接；`lifecycle` 14,892/7,636/129/38/1/8/18；`cost` 18,094/8,665/232/41/1/11/25；`security` 16,836/9,672/147/39/1/11/33；主题页 6,486/2,575/0 公式/6 表行/0 代码块/12 来源链接/24 内部链接；各文件均无 problems）。
- `node scripts/apps-audit.mjs`：全领域 `issues: 3` 均在 `app.product.delivery`（缺失页面/证据标记），不在本主题；`warnings: 0`，未报告跨单元长段落重复（shingle）或主题未链接单元；全领域 `present 138/140`。本主题的 `check-apps-topic` 问题数为 0。
- 来源/文档 URL 抽查：Pinecone index/delete docs、LlamaIndex Production RAG、Anthropic Prompt caching、OWASP LLM Top 10 均返回 200（部分 301 重定向至新路径）；arXiv 2502.00306/2502.03771/2501.14050/2605.30613 的 API 返回/abs 页显示上述 Comments；EuroSys 2025 accepted-papers 页面与 USENIX Security 2025 页面可核对 CacheBlend/PoisonedRAG；Crossref 可核对 `rag-best-practices-2024` 为 EMNLP 2024（DOI 10.18653/v1/2024.emnlp-main.981）与 `ragcache-2024` 为 ACM TOCS 2025（DOI 10.1145/3768628）。

## 6. 必须由主代理修复的清单

1. **[blocker]** `src/content/handbook/apps/rag/production/lifecycle.md:199` — “阈值处额外查询时间为 421 s/天”算错。按 $8{,}000\,r/(1-r)=400$ 得 $r^*=4.76\%$，阈值处恰为 **400 s/天**；421 对应 $r=5\%$（$8{,}000\times0.05/0.95=421.05$），且 5% 累计需要约 16.7 天而非 15.9 天。改为 400 s/天并与前后文一致。
2. **[blocker]** `src/content/handbook/apps/rag/production/permission.md:223` — “5% 的查询能跨租户匹配（30,000 次/天）”与“跨租户匹配贡献 20 个百分点（120,000 次/天）”矛盾。统一为 20% 查询（并保留 120,000 次/天、¥1,102/天），或保留 5% 并把命中率变化改为 ≤5pp、费用改为约 ¥275.4/天；同步相关文字。
3. **[major]** `src/content/handbook/apps/rag/production/security.md:67-75,205`（关联 `cost.md:243`） — `P_correct=Φ(z)` 不适用于对称二状态判别；应为 $P_{\mathrm{correct}}=\Phi(z/2)$（或明确单侧检验下 Φ(z) 只是命中检出率且未命中误报 50%）。按新公式重算 `:205`：z=4.5→0.9878、z=9→约 1、z=2→0.8413、z=4→0.9772、z=0.72→约 0.6406；同步 cost 单元的信噪比解释。
4. **[major]** `security.md:37-39,127-133,201,243,265,274` 与 `production.md:79` — GraphRAG under Fire 被误写为“社区摘要/全局问答投毒放大”。论文主要研究局部推理/实体关系，报告既有 RAG 投毒在 GraphRAG 下反而更弱，并提出利用共享关系的 GragPoison（relation injection/relation enhancement/narrative generation；最高 98% 成功率、少于 68% 投毒文本）。按论文重写描述与引用；把社区摘要 $A$ 模型标为无该文验证的开放假设或补其他来源，不要把 A=5 归到该文。
5. **[major]** `production.md:79`、`cost.md:142,243,277,279,304-308`、`security.md:91,137,243,245,247,249,273-275`、`permission.md:276,304` 及 `src/data/knowledge/sources.json` — 批量修正来源证据类型/会议/年份：RAGCache→ACM TOCS 2025；CacheBlend→EuroSys 2025；vCache→ICLR 2026；MIA-RAG/“Riddle Me This!”→CCS 2025（方法名为 Interrogation Attack/IA）；GraphRAG under Fire→IEEE S&P 2026；CacheProbe→SAGAI '26 研讨会。同步正文“预印本”措辞、`:91`“预印本未经同行评议”、`:249`“多来自预印本”与 `:81`“以上预印本结论”等统括句。
6. **[major]** `permission.md:35,40` — 访问判定公式的 `D(u)` 未定义（应为块侧 $D(c_i)$ 或明确用户侧拒绝集），且 `pub(c_i)` 被外层 $\tau(c_i)=\tau_u$ 限制，无法表达示例三中 100 租户共享的公共语料 $S$。定义符号并把公开条件移到租户等式之外（或规定公共块的全局标签/命名空间），使公式与共享/物理隔离算例一致。
7. **[major]** `lifecycle.md:148-153` — 伪代码先 `parse(d,π)` 全部文档再写“其余文档跳过解析/嵌入”，与示例的“解析文档数 600”及成本模型矛盾；步骤 6 的版本变化条件漏掉分块配置 `κ`。先用文档级指纹/版本筛 `Δ_doc`，只解析 `Δ_doc`；步骤 6 补 `κ`。
8. **[major]** `cost.md:160` — “150 个慢请求中的中位位置就是 p95 所在”与 70/30 设定不符。按 1,000 个请求，p95 是第 950 个，即 300 个慢请求中的第 250 个（慢路径约 83% 分位；慢路径中位数是第 150 个，对应总体 p85）。改为正确分位说明，或把慢路径比例改为 10% 重算。
9. **[major]** `cost.md:122-160,203-216,243,277-281,314` — 与 `app.product.api.cost`（提示缓存倍率/TTL/盈亏、手算）、`app.product.architecture.routing`（混淆矩阵/p95）及本主题 `security`（CacheProbe 时序算例）多处重叠，且 `:314` 的边界声明与实际内容矛盾。保留 RAG 特有成本与检索/知识 KV 部分，通用计费/路由/p95 改为链接；CacheProbe 攻击推导只归 `security`（或只归 `cost`），另一端只留结论与链接。
10. **[major]** `lifecycle.md:76-100,203-207,280-282`（对照 `src/content/handbook/apps/rag/index/metadata.md:58-84,115-129` 与 `apps.json` 的 `app.rag.index.metadata` keypoints） — 与 `index.metadata` 的哈希增量、删除级联、蓝绿切换及手算示例大面积重叠，边界句只划走“文档解析/分块/元数据字段”。明确 `index.metadata`（字段/manifest/索引侧 diff）与 `production.lifecycle`（生产成本账、墓碑重建阈值、跨图/缓存删除传播与删除证明、迁移回滚/图与 PQ 漂移）的主分工，重复的基础推导改为引用。
11. **[minor]** `lifecycle.md:15` 的“2 亿 token 级别”与 `:168` 的 $7\times10^8$（7 亿）token 不一致，统一为 7 亿级或改参数；`lifecycle.md:187` 的 14,400 未计受影响摘要，需说明口径；`lifecycle.md:76,82` 与 `cost.md:39,101` 的公式缺 `/10^6`（或把单价定义为 ¥/token），并避免把耗时与成本写在同一符号中；`cost.md:162` 的“LLMLingua 类”补来源或去掉专名；`permission.md:223` 的“后文”补 `unit:app.rag.production.cost` 链接并注明 ¥0.00918 不含检索/重排；`permission.md:310` 补 `app.product.architecture.cache` 边界链接。

## 7. 亮点与总体判断

- **亮点**：本主题的工程判据与手算质量总体较高；权限单元的“二项尾概率求 $N^*$、扫描阈值、撤权暴露窗口与隔离复制因子”复算全部通过；生命周期单元的墓碑/重建阈值、版本混合概率与去重账、shadow 迁移双份存储推导完整；成本单元的语义缓存错误代价、TTL 泊松模型、路由误判矩阵与知识 KV 节省链条清楚；安全单元的 $P_{\mathrm{succ}}$、TPR/FPR/优势、投毒抽检检测率与日志预算可直接复算；伪代码均给出复杂度，误区各 6–7 条且多能落到数字反例，自测题附答案要点。主题页的模块问题、知识树、演进主线、学习路线、前沿与阅读顺序齐全，SVG 图示与文字一致；门禁结构检查 0 problems。
- **总体判断**：内容基础扎实、覆盖与可学习性达标，但当前**不建议直接验收**：确认 **2 个 blocker**（`lifecycle.md:199` 的 421/400、`permission.md:223` 的 5%/20pp）与 **8 个 major**（安全判别概率公式、GraphRAG under Fire 误述、来源会议/证据类型系统误标、p95 分位、权限访问谓词、生命周期伪代码、成本与 product.api/architecture/security 重复、生命周期与 index.metadata 重复等）。修复上述问题并同步 `sources.json` 后，可按 **Pass with fixes** 通过复核。
- **残余风险**：前沿来源状态仍在更新（RAGCache/CacheBlend/vCache/MIA/GraphRAG under Fire/CacheProbe 的最终版本、页码与会议信息需再核一次）；GraphRAG under Fire 的社区摘要放大假设在找到直接证据前只能作为开放问题；本主题没有量化的 RTO/RPO 演练数（仅有“回滚恢复时间远小于重建”的定性表述），若希望与“事故恢复”能力对接，可补一组别名切换/回滚的 RTO 与删除传播 RPO 示例；`app.product.api.cost` 与本主题 cost 的计费模型需在去重后保持两处口径一致。

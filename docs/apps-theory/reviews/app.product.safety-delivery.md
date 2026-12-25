# `app.product.safety` / `app.product.delivery` 独立复核报告

- 复核日期：2026-12-25
- 复核范围：`src/content/handbook/apps/product/safety.md` 与 `safety/{policy,guardrails,privacy,governance}.md`，`src/content/handbook/apps/product/delivery.md` 与 `delivery/{problem,ux,iteration,ops,observability}.md`，共 11 个文件（2 个主题页 + 9 个单元）；配套核对 `src/data/knowledge/domains/apps.json` 与 `src/data/knowledge/sources.json`。注：任务描述写 delivery 为“主题页 + 4 个单元”，但当前目录、`apps.json` 与写作简报均为 5 个单元（多出 `observability`），本报告覆盖全部 5 个单元。
- 复核方法：完整通读 11 个页面；运行 `node scripts/check-apps-topic.mjs app.product.safety`、`node scripts/check-apps-topic.mjs app.product.delivery` 与 `node scripts/apps-audit.mjs`（只读）；用 Node/Python 逐项复算所有手算示例与关键公式；核对 `keypoints`/`sources` 与 `sources.json` 元数据；通过 arXiv API、OpenReview、Crossref、EUR-Lex 与 NIST 官方页面核验论文年份/会议与法规时间点（2026-12-25）。
- 统计：单元页 9 个，非空白字符约 **116,859**，汉字约 **58,395**；连同 2 个主题页为 **129,753** 非空白字符、**63,524** 汉字。分主题：`app.product.safety` 4 个单元 67,747 字符/35,976 汉字 + 主题页 7,054/3,056；`app.product.delivery` 5 个单元 49,112 字符/22,419 汉字 + 主题页 5,840/2,073。

## 1. 结论总表

| 主题 | 单元 | 结论（Pass / Pass with fixes / Fail） | 主要问题 |
| --- | --- | --- | --- |
| `app.product.safety` | 主题页 | Pass with fixes | WildGuard、Guardrails 论文、MIA-RAG、训练数据抽取论文的证据等级/会议年份误标（major）；链接标签 minor；篇幅超建议上限 |
| `app.product.safety` | 风险分类与使用政策（policy） | Pass with fixes | “严格覆盖率 70%”由边际计数无法推出（major）；其余矩阵、阈值与成本算例正确 |
| `app.product.safety` | 输入输出护栏与内容过滤（guardrails） | Pass with fixes | WildGuard、Guardrails position paper、MIA-RAG 证据等级误标（major）；全部手算与推导通过 |
| `app.product.safety` | 隐私、数据最小化与合规（privacy） | Pass with fixes | MIA-RAG 与 Scalable Extraction 来源等级过时（major）；向量 KiB/KB 口径 nit；全部算例通过 |
| `app.product.safety` | 审计、事件响应与供应链（governance） | Pass（仅 minor 数据同步） | 未发现正文内容错误；`apps.json` 来源数组缺 5 个正文引用来源（minor） |
| `app.product.delivery` | 主题页 | Pass with fixes | 主体、图示与导航通过；`apps.json` 主题来源数组少 `anthropic-develop-tests`、多 `promptfoo-docs`（minor） |
| `app.product.delivery` | 需求定义与任务边界（problem） | Fail | 分层复核成本漏一位小数，`C_C` 应为 2.03 而非 0.788，月省 59,700 而非 72,120（blocker）；澄清伪代码判据方向错误且 `C_ask` 未定义（major）；α 公式与数值/文字矛盾（major） |
| `app.product.delivery` | 交互设计与期望管理（ux） | Pass with fixes | 恢复时间公式与算例的 $V$ 定义不一致（major）；抖动 $J$ 未定义（nit） |
| `app.product.delivery` | 原型、实验与上线节奏（iteration） | Pass with fixes | 样本量 3,532 与 3,530 不一致（nit）；α 记号与跨单元重复的预算算例（minor） |
| `app.product.delivery` | 运营、成本与持续改进（ops） | Fail | “10% 错误 3 小时耗尽预算”应为 7.2 小时，且与同页自测/前文矛盾（blocker） |
| `app.product.delivery` | 可观测性、追踪与事故响应（observability） | Pass with fixes | 598/599、5,980/5,990 舍入衔接及“月 100 个错误”口径（minor）；α 记号与跨单元重复算例 |

## 2. 逐单元发现

### `app.product.safety.policy` 风险分类与使用政策

- [major] `src/content/handbook/apps/product/safety/policy.md:193` — 原文：“若 10 类风险中 9 类有 owner、8 类有规则、7 类有测试，严格覆盖率为 70%；其余 30% 要补测试或由负责人签字接受残余风险。”
  - 问题：`policy.md:109-113` 定义的严格覆盖率是满足 $\mathrm{owner}\land\mathrm{rule}\land\mathrm{test}$ 三条件的交集大小除以 $|\mathcal K|$。仅给三个边际计数无法确定交集：按容斥，三集合交集至少 $9+8+7-2\times10=4$ 类（40%），至多 7 类（70%）；“70%”只有在默认“7 类有测试的风险项同时都有 owner 与规则”时才成立，正文未写该前提。
  - 建议：写明该包含关系（例如“若有测试的 7 类同时具备 owner 与规则，则严格覆盖率 7/10=70%”），或直接给出交集计数（如 $x/10$），也可给出上下界 4–7 类；不要由边际计数直接推出 70%。
- 其余复核通过：5×5 矩阵四档格数 8/7/4/6、严重度下限与示例一落位、示例二 $p^*=10/50{,}008\approx0.0200\%$ 与表内 9.26%/0.992%/0.0999%/0.0200%、示例三 $P_{\mathrm{exec}}=0.024$、相关情形 $0.09$（3.75 倍）、每百万成本 1,100+40+2,500=3,640 美元与人工占比 68.7%、示例四 $\Delta R/C$ 与 380k 净收益、自测 2–4 均复算一致。OWASP LLM01–LLM10（2025）条目与 NIST AI RMF 四功能引用准确；EU AI Act 第 113 条四个时间点已对照 EUR-Lex 原文核实。

### `app.product.safety.guardrails` 输入输出护栏与内容过滤

- [major] `src/content/handbook/apps/product/safety/guardrails.md:37,105,212,237,269` — 将 **WildGuard** 标为“预印本，2024”，`:237` 还写“预印本结论依赖其数据构建与基准”。OpenReview 显示 **NeurIPS 2024 Track Datasets and Benchmarks Poster**；Crossref 记录为 *Advances in Neural Information Processing Systems 37*（DOI `10.52202/079017-0261`），arXiv:2406.18495 v3 注释为 “NeurIPS 2024 Camera Ready”。应改为“同行评议，NeurIPS 2024（Datasets & Benchmarks）”，并同步 `sources.json:14595-14604`（当前 `venue: "arXiv 2024"`、`note: "预印本；开放安全护栏模型"` 过时）。
- [major] `src/content/handbook/apps/product/safety/guardrails.md:37,214,237,268` — 将 [Building Guardrails for LLMs](source:guardrails-2024) 称为“护栏构建综述（预印本，2024）”。OpenReview 记录（`GqscovIWtl`）与 arXiv:2402.01822 v2 注释均表明该文为 **ICML 2024 Position**，PMLR 235，发表标题为 *Position: Building Guardrails for Large Language Models Requires Systematic Design*；它是一篇 position paper，不是综述。应改为“ICML 2024 立场论文（position paper）”，把“综述/综述性论文”改为“立场论文/设计空间讨论”，并更新 `sources.json:14606-14615` 的 title/venue/note（当前 `arXiv 2024`、`预印本；LLM 护栏构建综述性论文`）。
- [major] `src/content/handbook/apps/product/safety/guardrails.md:241` — 将 MIA-RAG 标为“预印本，2025”。Crossref（DOI `10.1145/3719027.3744840`）与 arXiv:2502.00306 v2 注释均显示已发表于 **CCS 2025**（2025-11-19）；`sources.json:1059-1067` 已正确写为 CCS 2025，正文与之矛盾。应改为“同行评议，CCS 2025（arXiv 2025）”。另 `:121` 泛称“预印本与会议论文的差异”无碍，保留。
- 其余复核通过：基率表四行 8.3%/47.6%/82.6%/90.9%、精确率 90% 所需 FPR≈0.000100、似然比阈值 1.98/0.198/19.8、示例二 $q_1=0.059$、TPR/FPR 0.855/0.00025、$q_{\mathrm{final}}=0.0087975$、精确率 97.2%、成本 0.00478 美元/请求（4,776 美元/百万）、单级 12,450 美元/百万、示例四 7,620/2,740/420/340/700/900 美元、示例五 6%/18% 与 3 倍、自测 2（27.6%，FPR≈0.000476）与自测 3（$q_1=3.76\%$、$q_{\mathrm{final}}=1.5398\%$、成本 6,434 美元/百万）均复算一致。XSTest NAACL 2024、NeMo Guardrails EMNLP 2023 Demo、HarmBench ICML 2024、Llama Guard 2023 预印本的标注经核验正确。

### `app.product.safety.privacy` 隐私、数据最小化与合规

- [major] `src/content/handbook/apps/product/safety/privacy.md:104,260,294` — 将 MIA-RAG 标为“预印本，2025”，`:260` 还写“该工作尚待同行评议”。按 Crossref DOI `10.1145/3719027.3744840` 与 arXiv:2502.00306 v2 注释，该文已于 **CCS 2025** 发表（sources.json 也已标为“同行评议（CCS 2025；arXiv 2025）”）。应改为“同行评议，CCS 2025（arXiv 2025）”，保留对跨检索器/多文档复现的开放问题讨论，但删除“尚待同行评议”。
- [major] `src/content/handbook/apps/product/safety/privacy.md:96,262,293` — 将 [Scalable Extraction of Training Data from (Production) Language Models](source:scalable-extract-2023) 标为“预印本，2023”。OpenReview（`vjel3nWP2a`）显示同一作者群的发表版为 **ICLR 2025 Poster**，标题 *Scalable Extraction of Training Data from Aligned, Production Language Models*（作者与摘要对应 arXiv:2311.17035 v1；需主代理核对两版对应关系）。若确认为同一工作，应改为“同行评议，ICLR 2025（arXiv 2023）”，并更新 `sources.json:5677-5687` 的 `venue`/`note`（当前 `arXiv preprint`、`预印本`），保留 `year: 2023` 作为 arXiv 首次年份或按全站口径说明。
- [nit] `src/content/handbook/apps/product/safety/privacy.md:184,190` — 表列“大小 (KB)”但向量行写“4 块 × 1,536 维 × 4 B ≈ 24 KiB”。$4\times1{,}536\times4=24{,}576$ B $=24.576$ KB（按 1 KiB=1,024 B）；按 24 KB 计入总和得到 635.5 KB、残余 31.7%，按 24.576 KB 则为 636.08 KB、残余 31.68%，四舍五入后都约 31.7%。建议把列单位统一为 KB（写作约 24.6 KB）或明确“按 24 KB 近似”，避免 KiB/KB 混用。
- 其余复核通过：示例一 2.4/72/216 GB、0.8/24/72 GB、0.22 KB 与 0.44/13.2/39.6 GB；示例二字段判据 0.40+0.001、0.004+0.0005、1.00+0.002、0.45+0.001；示例三 635.5 KB 与 $201.5/635.5=31.7\%$、200.1/635.5≈31.5%、0.1/635.5≈0.016%；示例四探针表 0.199/0.328/0.639/0.991 与优势 0.149/0.278/0.589/0.941；示例五 576,000/57,600/432 美元；自测 2–4（96→42→8.4 GB、945/310/32.8%、0.011%、0.328/0.775 与 0.278/0.725）均一致。GDPR 条款号、EU AI Act 分期与第 50/73 条引用、NIST AI 600-1 与 NIST SP 800-61r3 说明均与官方文本一致。

### `app.product.safety.governance` 审计、事件响应与供应链

- 未发现需修复的正文内容问题（`apps.json` 来源数组同步见 §6）。可复算性亮点：示例一 5 个事件 $I\times U$ 与 SEV1–SEV4 映射（9/15/20/12/4）正确；示例二 720,000→240,000、净收益 300,000、回本期 0.33 年正确；示例三 $P_{\mathrm{recon}}=0.7673$、提升后 0.8991（+13.2pp）、仅补决策理由 0.844、日志 3 GB/天与 270 GB/90 天、0.16 KB 混合方案 0.8 GB/天与 72 GB 正确；示例四 40.95%/2.48%/9.61%/0.50% 与示例五 SE±7.8/±3.9/±2.5pp、样本量 902/组（合计 1,804）、门禁上界 0.137≤0.15 与 0.158>0.15 正确；自测 2–4（480,000→120,000、净 220,000、回本 0.353 年；0.6909→0.7966；0.92⁵→34.1%、1.19%）均复算一致。NIST SP 800-61r3（2025-04，CSF 2.0 Community Profile，取代 2012 Rev. 2）、EU AI Act 第 9–15/26/50/72/73/99 条、GDPR 第 30/32/33/34/35 条与 ISO/IEC 42001:2023 的引用准确。

### `app.product.delivery.problem` 需求定义与任务边界

- [blocker] `src/content/handbook/apps/product/delivery/problem.md:159` — 原文：“**C 分层复核**：$C_C=0.20+0.45+0.054+0.084=0.788$ 美元，月成本 7,880 美元，月省 72,120 美元；……若 $p_u$ 从 99% 掉到 97%，尾部损失变为 $0.7\times0.03\times120=2.52$ 美元，总成本升到 3.224 美元。”
  - 问题：按 `:88-89` 的公式与 `:155` 的参数（$C_r=1.5$、$\rho=0.3$、$p_r=0.85$、$r=0.9$、$p_u=0.99$、$L=120$），未复核部分损失为 $(1-\rho)(1-p_u)L=0.7\times0.01\times120=0.84$ 美元，不是 0.084；复核后漏检损失为 $\rho(1-p_r)(1-r)L=0.3\times0.15\times0.1\times120=0.54$ 美元，不是 0.054。两项都少写了一位小数（相当于按 $L=12$ 计算），但下一句 $p_u=97\%$ 的 $0.7\times0.03\times120=2.52$ 又按 $L=120$ 计算，内部不一致。
  - 复算改正：$C_C=0.20+0.45+0.84+0.54=2.03$ 美元/单；月成本 $10{,}000\times2.03=20{,}300$ 美元；相对人工 80,000 美元月省 **59,700** 美元（相对全复核 B 的 23,240 美元省 2,940 美元）。当 $p_u=97\%$ 时，$C_C=0.20+0.45+0.54+2.52=3.71$ 美元/单（高于全复核 B 的 2.324 美元），说明监控分流成功率更加必要。结论方向（分层复核仍优于全自动、需监控 $p_u$）不变，但所有数字、排序幅度与月节省额必须重算并同步正文/对比表述。
- [major] `src/content/handbook/apps/product/delivery/problem.md:118` — 伪代码规则：“若关键字段缺失且 $(1-\hat p)L\cdot r > C_{\mathrm{ask}}$: return 澄清”。按 `:49-54` 符号表，$r$ 是**复核检出错误比例**；若复核检出率越高，澄清的价值应越低而不是越高，把 $r$ 乘在收益上方向相反；且 $C_{\mathrm{ask}}$ 在本页符号表与输入参数中均未定义（仅在 `ux.md:86` 定义），$\rho$ 亦未列入 `:114-115` 输入。
  - 建议：若最终路径会复核，应比较澄清后避免的期望损失（约 $(1-\hat p)(1-r)L$，或按最终路由取 $(1-\hat p)L$）与 $C_{\mathrm{ask}}$（如需计入复核成本可再加 $C_r$）；把 $C_{\mathrm{ask}}$（及 $\rho$）加入符号表和输入行，或明确引用 `ux` 单元定义。
- [major] `src/content/handbook/apps/product/delivery/problem.md:136-142` — 原文：“要以 $1-\alpha$ 把握至少看到一个失败，所需样本约 $n_s\ge\frac{\ln(1-\alpha)}{\ln(1-f_s)}\approx\frac{-\ln(1-\alpha)}{f_s}$。$\alpha=0.05$、$f_s=0.02$ 时 $n_s\approx2.996/0.0202\approx148$”。
  - 问题：当 $\alpha=0.05$ 是允许漏掉概率、置信度为 $1-\alpha=95\%$ 时，正确公式为 $n_s\ge\frac{\ln\alpha}{\ln(1-f_s)}$；正文公式写成 $\ln(1-\alpha)$ 会得出 $\ln0.95/\ln0.98\approx2.54$，与数值 148（其分子 $2.996=-\ln0.05$）矛盾。近似式也应为 $-\ln\alpha/f_s$。建议统一写“置信度 $c=0.95$，$n_s\ge\ln(1-c)/\ln(1-f_s)$”或“$\alpha=0.05$，$n_s\ge\ln\alpha/\ln(1-f_s)$”，并同步 `iteration`/`observability` 的 α 记号（见 §6）。
- [minor] `src/content/handbook/apps/product/delivery/problem.md:158` — $p^*_{\mathrm{rev}}=1-6.3/12=0.475$，原文写“成功率过半即比人工便宜”；实际是 **47.5% 以上**（略低于一半）即可，建议改为“成功率约 47.5% 以上”。“每月约 500 小时复核（约 3 个全职岗）”与 `:159`“约 150 小时（约 0.94 全职岗）”隐含 3 分钟/单、约 160 小时/人月（$10{,}000\times3/60=500$，$3{,}000\times3/60=150$，$500/160\approx3.1$，$150/160\approx0.94$）；建议写明该工时假设，否则无法复算。
- 其余复核通过：A 全自动 6.44 美元/单、月 64,400 与省 15,600；B 全复核 2.324 美元/单、月 23,240 与省 56,760；$p^*_{\mathrm{auto}}=1-1.5/108\approx0.986$、$p^*_{\mathrm{rev}}=0.475$；错误预算 16.7 次与 $p\ge99.83\%$；分层失败率 5.7% 与成功率 94.3%；功效公式 293/组（合计 586）；回本期 3 个月；零失败上界 9.5% 与 59 条；自测 2（0.192、0.971）、3（0.039、148/.05≈3,000）、4（0.784、0.923）、5（9.5%、59）均一致。

### `app.product.delivery.ux` 交互设计与期望管理

- [major] `src/content/handbook/apps/product/delivery/ux.md:61,122-126` — 公式写 $E[T_{\mathrm{rec}}]=r_e t_e+(1-r_e)\bigl(r_g t_g+(1-r_g)(t_g+V)\bigr)$，其中 $V$ 在 `:58` 定义为“失败后放弃的流失成本”。但算例 `:122` 写“50% 一次改对、45 秒，其余放弃（按 60 秒流失计）”，并按 $120\times(0.5\times45+0.5\times60)=6{,}300$ 秒计算；这相当于把失败分支总耗时设为 60 秒（隐含 $V=15$ 秒），而不是公式中的 $t_g+V=45+60=105$ 秒。若按 $V=60$ 秒代入公式，$E_{\mathrm{regen}}=120\times(0.5\times45+0.5\times105)=9{,}000$ 秒，$E_{\mathrm{edit}}=120\times[0.8\times20+0.2\times(0.5\times45+0.5\times105)]=3{,}720$ 秒（若失败的编辑尝试也要花 20 秒，还需在失败分支加 $t_e$）。请统一 $V$ 的定义与公式：要么明确“失败分支总耗时 60 秒（生成 45 秒 + 放弃附加 15 秒）”，要么改写公式/数字；同时说明编辑失败分支是否计入 $t_e$。
- [nit] `src/content/handbook/apps/product/delivery/ux.md:52` — “中位 TBT 20 ms、p95 120 ms 时 $J=6$”未定义 $J$；读者只能猜是 $p95/中位=6$。建议补一句定义（或改为直接写 6 倍），避免与延迟分位口径混淆。
- 其余复核通过：TTFT/TPOT 公式 1.2+299×0.04=13.16 秒、$m\le171$、TPOT≤22.7 ms；ECE 三箱 0.6×0.2+0.3×0.2+0.1×0.1=0.19；披露阈值 4>1 与 0.8<1；澄清 $\Delta=0.27\times50-0.5-2=11>0$ 与 $1-2.5=-1.5$；恢复次数 60→12 与节省 3,120 秒（在“失败分支 60 秒”口径下）正确；自测 2（13.44 秒、109 token、32.7 ms）与自测 3–4 均一致。PAIR/HAX/Apple HIG 的证据类型与年份标注与 sources.json 一致。

### `app.product.delivery.iteration` 原型、实验与上线节奏

- [nit] `src/content/handbook/apps/product/delivery/iteration.md:93` 与 `:144` — 同一配对样本量先写“约 3,532”（`:93` 公式段），后写“约 3,530 对”（`:144` 手算段）。按 $q=0.18,\Delta=0.02,z_{1-\alpha/2}=1.96,z_{1-\beta}=0.8416$ 复算为 $(1.96\sqrt{0.18}+0.8416\sqrt{0.1796})^2/0.0004=3{,}529.7$，应统一为约 3,530。
- [minor] `src/content/handbook/apps/product/delivery/iteration.md:108-111` — 写作“取 $\alpha=0.95$、$r=1\%$”并代入 $n\ge\ln(1-\alpha)/\ln(1-r)$，实际是把 $\alpha$ 当置信度（$1-\alpha=0.05$）；同页自测 3（`:186`）写“95% 把握”用 $-\ln(0.05)/0.005$。数值 300/1,498/3,000 正确，但 α 的含义需统一为“置信度 $c=0.95$”或“允许漏掉概率 $\alpha=0.05$”（见 §6）。
- [minor] `src/content/handbook/apps/product/delivery/iteration.md:113` — 1.5M 请求/SLO 99.9%/1% 流量/20% 错误/3.6 小时耗尽的算例与 `ops.md:57,126`、`observability.md:113,136` 重复使用同一组数字；各页边界虽已说明，但需同时维护三处，建议保留一处主算例，其余改为引用或换参数（并修正 `ops.md:126` 的 3 小时错误）。
- 其余复核通过：影子示例 $\hat\Delta=0.02$、$T=2.22$、$p\approx0.136$、SE 0.0134、95% CI [-0.63%,4.63%]、样本量 3,530/14,125；金丝雀公式与 300/1,498/3,000 条、14.4h/2.9h/3.6h 与 6.7%；评测成本 5.25 美元；自测 2（2%、T=8、SE 0.00706、CI [0.62%,3.38%]）、3（598 条、400/天、35.9h）、4（14.4%、0.6%、3,000 条）均复算一致。来源类型标注（官方文档/设计指南/工程博客）与 sources.json 一致。

### `app.product.delivery.ops` 运营、成本与持续改进

- [blocker] `src/content/handbook/apps/product/delivery/ops.md:126` — 原文：“月 1.5M 请求、SLO 99.9% 时错误预算 1,500 条；错误率 3% 燃烧 30×、约 1 天耗尽，**10% 时 3 小时耗尽**。”
  - 问题：错误率 10% 相对允许错误率 0.1% 的燃烧速率为 $10\%/0.1\%=100\times$，耗尽时间为 $30\text{ 天}/100=0.3\text{ 天}=7.2$ 小时，不是 3 小时。同页 `:57` 已给出 5%→50×→14.4 小时，自测 2（`:162`）也明确写“10% 时 100×，约 7.2 小时耗尽”，三处自相矛盾。
  - 修复：将 `:126` 的“3 小时”改为“7.2 小时”；若“3 小时”想对应其他错误率，请重算（25% 错误率才约 2.9 小时）。
- 其余复核通过：复合 SLO $0.999\times0.97\times0.93\approx0.901$、错误预算 43.2 分钟/1,500 条、燃烧 10×/50×/100× 与 3 天/14.4 小时/7.2 小时；成本 200k×(1,200×3+300×15)/10⁶=1,620 美元、成功率 92%→$C_{\text{task}}=0.0088$、成本减半且成功率 85%→0.00476；缓存公式 0.3×(1,000+400)×3/10⁶ + 0.7×(80+400)×3/10⁶=0.002268、节省 37%、单成本 0.0081→0.006768（16.4%）、月 1,353.6 与 0.00736；反馈 300 条、SE 0.0121、±1pp 需 2,828；漂移 SE 0.00926、$z=3.24$、$p\approx0.0012$、辛普森 92.5%→87.5%、PSI≈0.044 全部一致。

### `app.product.delivery.observability` 可观测性、追踪与事故响应

- [minor] `src/content/handbook/apps/product/delivery/observability.md:70,78,136` — 采样/稀有错误示例有两处口径不一致：① `:64` 设定 $e=2\%$、$N=200{,}000$，错误数应为 4,000，纯 10% 头部采样可见约 400 个，而 `:70` 写“月 100 个错误会变成 10 个”（若另设小流量场景应说明）；② `:78` 写 $n\approx598$ 条保留样本、采样 10% 需约 5,990 条总请求，而精确 $n=\ln0.05/\ln0.995=597.65$，$597.65/0.1=5{,}976.5$，用 599 条才得到 5,990（`:136` 同时使用 599 与 5,990）。建议统一为约 598 条/5,980 条请求（或统一取整到 599/5,990），并把“月 100 个错误”改成“4,000→400”或标明是另一组假设。
- [minor] `src/content/handbook/apps/product/delivery/observability.md:72-78` — 文字“要以 $1-\alpha$ 把握至少看到一个”与“$\alpha=0.95$”矛盾：若 $\alpha=0.95$，$1-\alpha$ 只有 5%；数值 598 对应的是 95% 把握（$-\ln0.05/\ln0.995$）。应与 `iteration`/`problem` 统一 α 记号（建议“置信度 $c=0.95$，$n\ge\ln(1-c)/\ln(1-q)$”）。
- [minor] `src/content/handbook/apps/product/delivery/observability.md:113,136` — 与 `delivery/iteration.md:113`、`delivery/ops.md:57,126` 重复同一组 1.5M 请求/SLO 99.9%/1% 流量/20% 错误/3.6 小时算例；建议集中主算例并引用（见上节）。
- [nit] `src/content/handbook/apps/product/delivery/observability.md:64` — “正常头部采样 $p=10\%$、错误比例 $e=2\%$ 且错误全留时”实际描述的是尾部采样（错误需等请求结束后才能全留），与 `:35` 的定义及 `:147` 的“尾部采样保留 $p(1-e)+e$”一致，但称“头部采样”易混淆；建议改为“正常请求按 $p$ 头部采样、错误全留（尾部策略）”。
- 其余复核通过：指标基数 20×5×3×4=1,200、加 100,000 用户 ID 后 $1.2\times10^8$；$R_{\mathrm{keep}}=0.1\times0.98+0.02=0.118$、2.4 GB×0.118≈283 MB；200 条 trace 均值 932.5 ms、p95=1,500、p99=4,000（4.3 倍）；三调用成本 0.012+0.015=0.027 美元/任务、200k 任务 5,400 美元/月；残余 PII $200{,}000\times0.1\times0.01\times0.02=4$ 条/月；事故 100 条/天占 6.7%、全量 3.6 小时、330 分钟=7.6×43.2、6×7=42 分钟；自测 2–4 均一致。OTel GenAI、Langfuse、Anthropic 文档、SRE 教材与 NIST SP 800-61r3 的来源类型/年份与 sources.json 一致。

## 3. 主题页发现

### `src/content/handbook/apps/product/safety.md`

- [major] `src/content/handbook/apps/product/safety.md:60,78,80` — 主题页重复了与单元相同且已过时的来源标注：`:60` 的 WildGuard“预印本，2024”、Guardrails“护栏构建综述（预印本，2024）”、MIA-RAG“预印本，2025”；`:78` 的 WildGuard“预印本，2024”与“护栏综述（预印本，2024）”；`:80` 的 MIA-RAG“预印本，2025”及“训练数据抽取研究（同行评议，2020/2021；预印本，2023）”（Scalable Extraction 若为 ICLR 2025 则“预印本，2023”也需改）。请按 §6 第 3–6 项统一改为 NeurIPS 2024 D&B、ICML 2024 position paper、CCS 2025 与 ICLR 2025（arXiv 2023）；同时建议更新 `apps.json:3345` 的 frontier `kind`（当前“预印本/标准/报告”，改为“同行评议/标准/报告”）。
- [minor] `src/content/handbook/apps/product/safety.md:64` — 链接文本“[信息检索与 RAG](topic:app.rag.production) 的生产安全”指向 `topic:app.rag.production`，其标题是“生产化与治理”，不是“信息检索与 RAG”（`branch:app.rag` 才是“信息检索与 RAG”）；建议改为 `branch:app.rag`，或将文字改为“生产化与治理”/指向 `unit:app.rag.production.security`。
- [nit] `src/content/handbook/apps/product/safety.md` — 主题页 7,054 非空白字符，超过写作简报 3,000–5,000 与 content-brief 3,000–6,000 的目标上限；四个单元 14,318–19,384 字符也均高于 7,000–11,000 目标（但内容密度高，未见凑字数或空泛段落）。这属于篇幅建议，不是门禁问题。
- 导航与结构通过：七块结构（问题/目标、知识树、演进主线、先修关联岗位、学习路线成果、前沿、阅读顺序）齐全；知识树表与四单元分工一致，4 个单元在知识树、学习路线与阅读顺序中全部链接；SVG 有 `role="img"`、`title`、`desc`、`aria-labelledby`，`<figcaption>` 为纯文本；`description` 与数据一致；无 H1/占位语/标题公式/未解析链接。与 `ev.safe.*`、`app.prompt.injection`、`app.rag.production.security`、`agt.harness.permissions`、`agt.infra.security`、`app.product.delivery` 的边界句准确，法务免责声明完整。主题来源 `apps.json` 数组与正文引用需同步（见 §6 第 15 项）。

### `src/content/handbook/apps/product/delivery.md`

- [minor] `src/data/knowledge/domains/apps.json:3383-3393`（对应主题页 `delivery.md`） — 主题页正文引用了 `anthropic-develop-tests`（`:82`），但主题 `sources` 数组未列；数组中的 `promptfoo-docs` 在主题页未被直接引用（在 `iteration.md` 引用）。建议主题数组补 `anthropic-develop-tests`，或把 `promptfoo-docs` 移到 `iteration` 的上下文并保持主题数组与实际引用一致。
- 导航与结构通过：五单元知识树、递进 SVG（`role="img"`/`title`/`desc`、回流虚线）、主线位置、先修与岗位、学习路线与可观察成果、前沿与开放问题、阅读顺序齐全；5 个单元全部链接；无 H1/占位语/标题公式/未解析链接；与 `app.product.eval`、`app.product.safety`、`app.product.architecture`、`app.product.memory`、`app.rag`、`agt.infra.observability`、`ev.eval.stats` 的边界清晰。主题页 5,840 字符，在 content-brief 3,000–6,000 内。

## 4. 覆盖核对

9 个单元的 `keypoints` 均被正文**实质覆盖**（下列“未覆盖 keypoints”均为“无”），不是只出现关键词；九类认知要素（问题动机、先修直觉、定义假设、推导机制、算法/复杂度、手算示例、对比权衡、边界反例、前沿/自测/来源）均具备。跨域与边界问题如下：

| 单元 | 未覆盖 keypoints | 缺失认知要素 | 跨域/边界问题 |
| --- | --- | --- | --- |
| `app.product.safety.policy` | 无；风险矩阵/分档/全链路/OWASP+NIST/注入与过度代理及三拦截点均有公式、表格与算例 | 无 | 与 guardrails/privacy/governance 分工清楚；`apps.json:3269-3273` 来源数组缺 `nist-genai-600-1-2024`、`eu-ai-act-2024`、`gdpr`（minor）；§2 的交集推理缺口 |
| `app.product.safety.guardrails` | 无；Llama Guard/NeMo/多级过滤/漏检误报/HarmBench 均覆盖 | 无 | 与 policy/privacy/governance、`ev.eval.theory`、`ev.safe.attack/defense` 边界清楚；来源数组缺 `xstest-2023`、`mia-rag-2025`、`nist-genai-600-1-2024`、`eu-ai-act-2024`；三个来源等级误标（major） |
| `app.product.safety.privacy` | 无；第三方最小化/日志保留/抽取与 MIA/法规/删除传播均覆盖 | 无 | 与 `ev.safe.privacy`、`app.rag.production.security/permission` 边界清楚；来源数组缺 `scalable-extract-2023`；MIA-RAG/Scalable 标签过时（major） |
| `app.product.safety.governance` | 无；审计字段/供应链/事件分级与证据链/红队门禁均覆盖 | 无 | 与 delivery.observability、`agt.infra.security`、`agt.infra.observability` 边界清楚；来源数组缺 `nist-ai-rmf`、`gdpr`、`owasp-llm-top10`、`iso-42001-2023`、`slsa`（minor） |
| `app.product.delivery.problem` | 无；成功率/错误成本/容错度/缺失输入与长尾多语言/原型基线/人工接管均有覆盖 | 无（但伪代码判据与 α 公式需修） | 与 ux/iteration/ops/observability 边界清楚；伪代码使用 `ux` 单元的 `C_ask` 但未定义（major）；来源数组缺 `anthropic-develop-tests` |
| `app.product.delivery.ux` | 无；流式与停止/重生成/编辑、来源与置信、结构化澄清、错误恢复、PAIR/HAX 均覆盖 | 无（公式/算例的 $V$ 定义需统一） | 与 problem、`api.streaming`、`rag.grounded.citation`、`hitl`、`eval.online` 边界清楚；无来源数组问题 |
| `app.product.delivery.iteration` | 无；原型/影子/金丝雀/单变量/版本与回滚全部覆盖 | 无 | 与 `eval.gates`、`eval.online`、`ops`、`observability` 边界清楚；1.5M 错误预算算例与 ops/observability 重复（minor） |
| `app.product.delivery.ops` | 无；仪表盘四指标/成本归因与预算/反馈回流/供应商更新/SLO 与漂移均覆盖 | 无 | 与 `eval.gates`、`api.cost`、`architecture.fallback`、`observability` 边界清楚；`:126` 的 10% 耗尽时间错误（blocker），且与 iteration/observability 重复同一算例 |
| `app.product.delivery.observability` | 无；OTel GenAI 字段/脱敏与采样/仪表盘归因/反馈回流回放/告警回滚复盘均覆盖 | 无 | 与 `ops`、`iteration`、`agt.infra.observability`、`ev.eval.stats` 边界清楚；与 iteration/ops 重复错误预算算例；598/599 与 α 口径 minor |

## 5. 门禁输出

`node scripts/check-apps-topic.mjs app.product.safety`：`count: 0`，`problems: []`，5 个文件均无 problems。

- 文件指标（非空白字符/汉字/公式/表格行/代码块/来源链接/内部链接）：`governance` 19,384/10,878/102/49/1/17/24；`guardrails` 17,215/8,455/95/35/1/21/24；`policy` 14,318/7,399/116/46/1/15/20；`privacy` 16,830/9,244/94/62/1/17/20；主题 `safety` 7,054/3,056/1/6/0/11/28。

`node scripts/check-apps-topic.mjs app.product.delivery`：`count: 0`，`problems: []`，6 个文件均无 problems。

- 文件指标：`iteration` 9,662/4,800/67/18/1/9/21；`observability` 10,929/4,492/46/6/2/16/26；`ops` 10,048/4,307/65/7/1/15/26；`problem` 9,287/4,221/123/18/1/8/13；`ux` 9,186/4,599/78/9/1/12/20；主题 `delivery` 5,840/2,073/0/7/0/9/26。

`node scripts/apps-audit.mjs`（只读）：`issues: 0`、`warnings: 0`；`expected 140`、`present 140`、`units 110`；结构完整（domain/branches/topics/units 全部 complete，`missing: 0`）。

独立检查补充（Node 脚本）：11 个文件 frontmatter 的 `uid`/`kind`/`title`/`order`/`reviewed: "2026-12-25"`/`status: published` 与 `apps.json` 一致；无 H1、无占位语、标题无公式、`<figcaption>` 纯文本、SVG 均含 `role="img"`/`title`/`desc`；所有 `topic:`/`unit:`/`branch:`/`path:`/`story:` 内链与 `source:` ID 均可解析；表格公式无裸 `|`。门禁通过不代表学术结论正确，§2 的 blocker/major 仍需人工修复。

来源核验记录（2026-12-25，arXiv API/OpenReview/Crossref/EUR-Lex/NIST/USENIX 官方页面）：

- **MIA-RAG**：Crossref DOI `10.1145/3719027.3744840`，CCS '25 会议录（2025-11-19）；arXiv:2502.00306 v2 注释“published at CCS 2025”；sources.json 已正确写 CCS 2025，正文需改。
- **WildGuard**：OpenReview 显示 NeurIPS 2024 Track Datasets and Benchmarks Poster；Crossref DOI `10.52202/079017-0261`；arXiv:2406.18495 v3 注释“NeurIPS 2024 Camera Ready”。
- **Building Guardrails for LLMs**：OpenReview `GqscovIWtl` 为 ICML 2024 Poster，标题 *Position: Building Guardrails for Large Language Models Requires Systematic Design*；arXiv:2402.01822 v2 注释为 ICML 2024、PMLR 235。
- **Scalable Extraction**：OpenReview `vjel3nWP2a` 为 ICLR 2025 Poster（标题 *Scalable Extraction of Training Data from Aligned, Production Language Models*，作者/摘要与 arXiv:2311.17035 对应；请主代理确认是否为同一工作发表版）。
- **其余安全来源**：HarmBench 为 OpenReview ICML 2024 Poster；XSTest 为 arXiv 注释“NAACL 2024 (Main Conference)”；NeMo Guardrails 为 arXiv 注释“EMNLP 2023 - Demo track”；Llama Guard 仅检索到 CoRR 2023（预印本标注正确）；Extracting Training Data 经 USENIX Security 2021 页面确认；NIST SP 800-61r3 为 2025-04、CSF 2.0 Community Profile、Supersedes SP 800-61 Rev. 2 (08/06/2012)；EU AI Act 第 113 条四个日期在 EUR-Lex HTML 中确认；OWASP 页面为 2025 版；NIST AI 600-1 为 2024；NIST Taxonomy 预印本 arXiv:2601.22240 v2 发布于 2026-01-29。
- **交付来源**：Anthropic 《Building effective agents》页面显示 2024-12-19；PAIR Guidebook 页面显示 2019；其余 docs/standards URL 均返回 200。Microsoft HAX 页面本次 `curl` 超时（未能独立复核 2022 年份），`sources.json` 标 `verified: 2026-12-25`，建议主代理复核。

## 6. 必须由主代理修复的清单

1. **[blocker]** `src/content/handbook/apps/product/delivery/problem.md:159` — 分层复核成本把两项失败损失写成 0.084/0.054（少一位小数）：应为 0.84/0.54，$C_C=2.03$ 美元/单、月成本 20,300、相对人工月省 59,700；$p_u=97\%$ 时 $C_C=3.71$ 而非 3.224；同步改写结论与对比。
2. **[blocker]** `src/content/handbook/apps/product/delivery/ops.md:126` — “错误率 10% 时 3 小时耗尽”应为 **7.2 小时**（100×，30 天/100=0.3 天）；与同页 `:57`、`:162` 的 7.2 小时一致。
3. **[major]** `src/content/handbook/apps/product/safety.md:60,78`、`safety/guardrails.md:37,105,212,237,269`、`src/data/knowledge/sources.json:14595-14604` — WildGuard 实为 NeurIPS 2024 Datasets & Benchmarks，不是预印本；统一改为“同行评议，NeurIPS 2024（D&B）”，更新 `sources.json` 的 `venue`/`note`，并更新 `apps.json:3345` frontier `kind`。
4. **[major]** `src/content/handbook/apps/product/safety.md:60,78`、`safety/guardrails.md:37,214,237,268`、`src/data/knowledge/sources.json:14606-14615` — Guardrails 论文为 ICML 2024 Position（PMLR 235），不是预印本/综述；改为“ICML 2024 立场论文”，更新标题/venue/note 及正文“综述”措辞。
5. **[major]** `src/content/handbook/apps/product/safety.md:60,80`、`safety/guardrails.md:241`、`safety/privacy.md:104,260,294` — MIA-RAG 已发表于 CCS 2025，不是预印本；改为“同行评议，CCS 2025（arXiv 2025）”，删除“尚待同行评议”（sources.json 已正确，无需改该条）。
6. **[major]** `src/content/handbook/apps/product/safety.md:80`、`safety/privacy.md:96,262,293`、`src/data/knowledge/sources.json:5677-5687` — Scalable Extraction 的 ICLR 2025 Poster 发表版与 2023 arXiv 对应（请主代理核对后定稿）；若确认，改为“同行评议，ICLR 2025（arXiv 2023）”，更新 `venue`/`note`（可保留 `year: 2023` 并加说明）。
7. **[major]** `src/content/handbook/apps/product/delivery/problem.md:118` — 澄清伪代码判据 `(1-p̂)L·r > C_ask` 把复核检出率 $r$ 乘在收益上，方向相反；应使用未被复核兜住的期望损失 $(1-\hat p)(1-r)L$（或按路由用 $(1-\hat p)L$）与 $C_{\mathrm{ask}}$ 比较；补定义 `C_ask`（及输入中的 $\rho$）。
8. **[major]** `src/content/handbook/apps/product/safety/policy.md:193` — 严格覆盖率 70% 无法由 9/8/7 三个边际计数唯一推出（交集上下界 4–7 类）；写明“7 类有测试者同时具备 owner 与规则”的前提，或改用实际交集计数/上下界。
9. **[major]** `src/content/handbook/apps/product/delivery/ux.md:61,122-126` — 公式与算例的 $V$ 定义不一致：若失败分支总耗时 60 秒（$V=15$）则 6,300/3,180 秒成立；若 $V=60$ 秒为额外流失，按公式应为 9,000/3,720 秒；请统一 $V$ 定义/公式/数字，并说明编辑失败分支是否计入 $t_e$。
10. **[major]** `src/content/handbook/apps/product/delivery/problem.md:136-142` — “以 $1-\alpha$ 把握”且 $\alpha=0.05$ 时公式应为 $n_s\ge\ln\alpha/\ln(1-f_s)$（数值 148 才成立），当前写成 $\ln(1-\alpha)$ 会得 2.54；统一 α 记号（可写置信度 $c=0.95$，$n_s\ge\ln(1-c)/\ln(1-f_s)$）。
11. **[minor]** `src/content/handbook/apps/product/delivery/problem.md:158` — “成功率过半即比人工便宜”应为“约 47.5% 以上”；补写 500/150 小时复核对应的 3 分钟/单与约 160 小时/人月假设。
12. **[minor]** `src/content/handbook/apps/product/delivery/iteration.md:93,144` — 配对样本量统一为约 **3,530**（精确 3,529.7），删除 3,532。
13. **[minor]** `src/content/handbook/apps/product/delivery/iteration.md:108-111` 与 `delivery/observability.md:72-78` — α 记号统一：写作置信度 $c=0.95$ 并用 $\ln(1-c)$，或写允许漏掉概率 $\alpha=0.05$ 并用 $\ln\alpha$；当前“α=0.95”与“1-α 把握”混用。
14. **[minor]** `src/content/handbook/apps/product/delivery/observability.md:64-78,136` — 统一 598/599 与 5,980/5,990 的取整；把 `:70`“月 100 个错误”改为与 $e=2\%\times200{,}000=4{,}000$ 对应的“4,000→400”（或标明是另一假设）；澄清 `:64` 的“错误全留”是尾部采样。
15. **[minor]** 跨单元重复：`delivery/iteration.md:113`、`delivery/ops.md:57,126`、`delivery/observability.md:113,136` 重复同一 1.5M/SLO 99.9%/1% 流量/20% 错误/3.6 小时算例；建议保留一处主算例，其余引用或换参数。
16. **[minor]** `src/data/knowledge/domains/apps.json` 来源数组与正文引用对齐：`safety` 主题（`:3248-3256`）补 `llamaguard-2023`、`nemo-guardrails-2023`、`guardrails-2024`、`nist-genai-600-1-2024`、`eu-ai-act-2024`、`iso-42001-2023`；`policy`（`:3269-3273`）补 `nist-genai-600-1-2024`、`eu-ai-act-2024`、`gdpr`；`guardrails`（`:3286-3292`）补 `xstest-2023`、`mia-rag-2025`、`nist-genai-600-1-2024`、`eu-ai-act-2024`；`privacy`（`:3305-3311`）补 `scalable-extract-2023`；`governance`（`:3324-3328`）补 `nist-ai-rmf`、`gdpr`、`owasp-llm-top10`、`iso-42001-2023`、`slsa`；`delivery` 主题（`:3383-3393`）补 `anthropic-develop-tests`（并处理未引用的 `promptfoo-docs`）；`delivery.problem`（`:3406-3410`）补 `anthropic-develop-tests`。
17. **[minor]** `src/content/handbook/apps/product/safety.md:64` — “[信息检索与 RAG](topic:app.rag.production) 的生产安全”链接文本与目标标题“生产化与治理”不符；改为 `branch:app.rag` 或改文字/指向 `unit:app.rag.production.security`。
18. **[nit]** `src/content/handbook/apps/product/safety/privacy.md:184,190` — 统一 KiB/KB（24 KiB=24.576 KB，四舍五入后残余仍 31.7%）；`src/content/handbook/apps/product/delivery/ux.md:52` 定义 $J$；另安全主题页与安全单元篇幅超出写作目标，可酌情精简（不影响验收）。

## 7. 亮点与总体判断

**可保留的优质内容**：`app.product.safety.guardrails` 从基率精确率出发，把成本阈值、级联 AND/OR 逻辑、复核容量与 RAG 上下文脆化串成可复算链条，并用示例二/四/五把“精确率高不等于可用、过拒率需与成本联动”讲透；`safety.privacy` 的数据最小化判据、保留体积、删除残余 31.7% 与探针优势 $d'=\Delta\mu\sqrt n/\sigma$ 的推导完整，法规映射区分了 GDPR 与 AI Act 两套通知制度；`safety.governance` 的审计可重建率、哈希链外部锚定、供应链暴露概率与单侧红队门禁均给出可直接复算的数字与失效条件。交付侧 `delivery.iteration` 的影子配对检验/McNemar/样本量与金丝雀检测概率、`delivery.ops` 的单位成功成本、前缀缓存净收益与辛普森悖论、`delivery.observability` 的 trace 结构、指标基数爆炸、尾部采样与残余 PII 都具备真实工程判据；各页均给出明确边界链接与自测答案要点，SVG 图示与正文分工一致，门禁结构全部通过。

**总体判断**：`app.product.safety` 无 blocker，但存在跨主题/单元的 2024–2025 来源等级误标（WildGuard→NeurIPS 2024 D&B、Guardrails→ICML 2024 position paper、MIA-RAG→CCS 2025、Scalable Extraction→ICLR 2025）、policy 交集推理缺口与来源数组同步问题，建议按 §6 修复后通过（**Pass with fixes**）。`app.product.delivery` 有两个 blocker：`problem.md:159` 的成本量级错误使“分层复核”月成本与节省额全部失真，`ops.md:126` 的 10% 错误耗尽时间 3 小时与正确的 7.2 小时矛盾；另有澄清伪代码判据方向错误、$V$ 定义不一致与 α 公式问题，需修复并重新复算后再验收（**Fail**）。残余风险：delivery 前沿主要依赖官方文档/标准/工程博客而非同行评议实证，正文已如实标注，需在读前沿结论时保持同样口径；1.5M 错误预算算例在三页重复，后续修改容易再次漂移；Microsoft HAX 年份因页面超时未独立复核，需主代理确认。

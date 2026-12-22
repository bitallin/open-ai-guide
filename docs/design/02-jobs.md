# 02 · 从招聘原文到能力要求

[评审入口](../../README.md) · [路线与能力矩阵](04-routes.md)

**采样日 2026-12-22。** 从企业招聘官网、企业使用的 ATS、招聘公告检索中英文职位，组合公司名与 pretraining、inference、search、eval、agent、实习、校招等词，按职位 ID 或公司＋标题＋地点去重。选取能区分交付物的样本。覆盖中国和美国，偏向基础模型公司，缺乏中小企业、行业甲方和其他地区的代表性。搜索缓存从当日至约一个月前不等。采样日不代表发布日期或仍可投递，未提供发布时间的页面不臆测先后。

- **A** 企业或官方招聘系统中可读到具体职责。**B** 官方目录、项目公告或只能读取的职位标题。**C** 第三方转载，单独给出，不能据此设置硬门槛。
- “常规”表示未归入学生专场的职位，只有明确写出年限或级别才记录。不可把美国 Regular 等同中国社招年限。表中最后一列是本站的教学推论。按[四条主线与专项](04-routes.md)映射，跨路线能力单独说明。
- 对仍可见的岗位做定性分析，不用样本数推算行业热度、录取率、面试频率、学历比例或薪资。不同地点和批次不能互相替代。

## 学生与毕业生

| ID / 证据 | 招聘原名、渠道 | 可核验的工作与条件 | 课程转译 |
| --- | --- | --- | --- |
| J01 A | MiniMax [大模型训练框架工程师·日常实习](https://vrfi1sk8a0.jobs.feishu.cn/379481/position/7683006429335570697/detail)，北京/上海 | 并行、通信、显存、检查点、数值与恢复。从若干系统领域中展现深度，大集群经验列在加分项 | 训练系统专项用双进程证明等价和恢复，无须以千卡经验作为入门条件 |
| J02 A | MiniMax [大模型推理研发实习生](https://vrfi1sk8a0.jobs.feishu.cn/379481/position/7637054653180021038/detail)，北京/上海 | 算子、引擎或在线服务可择方向，要求算法和 OS 基础及 C++、Python、Go 至少一种。关注 TTFT、TPOT 和成本 | 推理服务专项从一次压测定位瓶颈，区分微基准和端到端收益 |
| J03 A | MiniMax [大模型算法工程师·后训练·2027 届](https://vrfi1sk8a0.jobs.feishu.cn/379481/position/7711268974563133734/detail)，校招正式 | SFT、RL、奖励、合成任务、工具调用和真实环境评估。要求相关专业本科及以上、ML 基础与项目经验，正文也提及实习 | 后训练与强化学习路线要求交出数据、训练和失败分析。以页面批次分类，资格以实时投递为准 |
| J04 A | MiniMax [大模型工程师·RL 框架与 RL 推理·2027 届](https://vrfi1sk8a0.jobs.feishu.cn/379481/position/7682701718954953011/detail)，校招正式 | 交互式 rollout、推理加速与系统效率，强调某一领域的深度 | 训练与 RL 系统专项区分采样系统与奖励算法，比较每分钟有效轨迹 |
| J05 A | 字节 [Student Researcher · Seed Model Vision](https://joinbytedance.com/search/7623543230203939077)，San Jose，2027 博士实习 | 视觉基础模型、图像或视频生成、表征学习与原型验证 | 多模态研究复现一种方法并按失败类型拆解。博士是该条目的条件 |
| J06 A | 字节 AML-Ark-US [视觉生成与多模态评测实习](https://joinbytedance.com/search/7672392998231050549) / [毕业生职位](https://joinbytedance.com/search/7672392998189959429)，2027，两个职位 | 图像视频评测、指令跟随、自动裁判和可复现人评，配合数据流程及调试 Agent | 多模态评测先校准评审，再做多维报告。此团队与 Seed 分列 |
| J07 B | [字节 Seed 高校项目](https://seed.bytedance.com/zh/seedearlycareer) | 页面区分 2026.09 至 2027.08 毕业的应届生和 2027.09 起毕业的在读实习生，列出视觉、系统、搜索、语音、具身等方向 | 按招聘批次展示资格。Seedance 是视频模型系列，此处不能据此宣称 J05 具体负责该产品 |
| J08 B | 月之暗面 [Kimi 校招目录](https://app.mokahr.com/campus-recruitment/moonshot/148507) · [全球招募公告](https://www.kimi.com/news/kimi-global-hiring)，公告 2026-09-09 | 可见 Product Infra 及 Harness 方向实习生、Plugin Harness、Agent 产品工程、行业 Eval 等名称。公告涵盖社招、2027/2028 届和实习 | Harness 和 Eval 可作检索词，不能单凭名称推断语言栈 |
| J09 B | [智谱 Z.ai 招聘](https://www.zhipuai.cn/zh/joinus) · [清华就业网公告](https://career.cic.tsinghua.edu.cn/xsglxt/f/jyxt/anony/showZwxx?zpxxid=513163205) | 官网校招研发提及 RL 训练框架，校招算法和社招研发提及训练效率。学校公告列出推理加速和评测等方向 | AI 系统和评测作为方向佐证。未取得稳定的逐岗直链，不推断年限、必用框架 |

## 常规招聘与专业分工

| ID / 证据 | 招聘原名、渠道 | 工作或门槛 | 课程转译 |
| --- | --- | --- | --- |
| J10 A | Anthropic [Research Engineer, Pretraining Scaling](https://job-boards.greenhouse.io/anthropic/jobs/4938432008) | 生产预训练的可靠性、效率与规模，研究和工程交叉 | 在训练曲线上同时标注故障与吞吐，供模型与系统团队复查 |
| J11 A | Anthropic [Data Infra Engineer, Pretraining](https://job-boards.greenhouse.io/anthropic/jobs/4973067008) | Staff 层级，从原始语料到训练数据，分词、去重、分块、质量与分布式容错 | 数据质量专项的数据管道要能重放和解释丢弃原因，不能把 Staff 要求套在实习生身上 |
| J12 A | Anthropic [RL Distributed Systems](https://job-boards.greenhouse.io/anthropic/jobs/5438030008) | 训练、采样、环境并发，硬件失败和负载变动时仍须推进 | 训练与 RL 系统用队列等待和策略版本解释训练瓶颈 |
| J13 A | Anthropic [Post-Training Model Evaluations](https://job-boards.greenhouse.io/anthropic/jobs/5198255008) | 监测生产训练质量，发现失效和缺失的测量，与研究团队协作 | 质量评测设计能推翻错误发布判断的反例 |
| J14 A | Anthropic [Software Engineer, Sandboxing](https://job-boards.greenhouse.io/anthropic/jobs/5440427008) | 不可信代码和 Agent 工作负载的隔离、启动与并发，涉及 Linux、容器、虚拟化 | Agent 平台把隔离边界和启动延迟同时列入设计 |
| J15 A | OpenAI [RE/RS, Post-Training](https://openai.com/careers/research-engineerresearch-scientist-post-training-san-francisco/) | 能力目标、训练信号、实验、评估到产品落地，重视 ML 工程与研究经历 | 后训练研究用可检验假设组织实验报告 |
| J16 A | OpenAI [Research Engineer, Codex](https://openai.com/careers/research-engineer-codex-san-francisco/) | 数据、环境、评分器、奖励和训练反馈共同改善 Agent | Agent 训练对比实际任务成功与代理奖励，和工具与长任务执行框架分开 |
| J17 A | OpenAI [Foundations, Search](https://openai.com/careers/research-scientist-research-engineer-foundations-search-san-francisco/) | 嵌入、相关性、语料索引、检索和模型系统接口 | 检索与 RAG 专项需要排序实验与检索误差分析，搭知识库仅是应用入口 |
| J18 A | OpenAI [Inference Services, Multicloud](https://openai.com/careers/software-engineer-inference-services-multicloud-san-francisco/) | 大规模分布式性能与可用性。具体云厂商、加速器与 LLM 推理经验在该条目中有帮助但非必需 | 推理服务把可迁移的剖析和服务能力独立列出 |
| J19 A | OpenAI [Forward Deployed Engineer, NYC](https://openai.com/careers/forward-deployed-engineer-%28fde%29-nyc-new-york-city/) | 与客户把技术落到生产，条目列出含客户协作的 5 年以上工程或部署经验 | LLM 与 Agent 应用路线增设需求澄清和交接支线。学生可练任务，不能因此宣称满足年限 |
| J20 A | 字节 Seed [Research Engineer · Pretraining Infrastructure](https://joinbytedance.com/search/7699908150601992453)，San Jose，Regular | 基础模型、多模态及视频模型并行训练、计算通信优化与瓶颈验证 | 训练系统专项以 profiler 证据论证优化，限定设备和负载 |
| J21 B | [DeepSeek 官方招聘目录](https://talent.deepseek.com/)，动态页搜索索引 | 可见预训练数据、前后训练研究、AI 搜索、算子/通信/编译器、Agent 平台、弹性计算、Harness 团队、Agent 训练框架等。列表未可靠给出各岗批次 | 四条路线都可用这些团队名作为中文检索入口，不能从团队名推定统一职级 |
| J22 A | OpenAI [Software Engineer, API Agents](https://openai.com/careers/software-engineer-api-agents-san-francisco/) | 共享 Harness、工具、上下文与记忆、长任务编排和安全执行，面向有经验的后端工程师 | 应用与系统团队以工具契约和跨任务复用作为交接点 |
| J23 A | OpenAI [AI Systems Engineer, Codex Agents](https://openai.com/careers/ai-systems-engineer-codex-agents-san-francisco/) | 设计 Harness，分离模型、系统提示和执行控制做消融，评估生产任务的质量、时延、成本与可靠性 | 执行控制和评测直接支撑可恢复任务和分层消融，岗位原名仍为 AI Systems Engineer |

**次级核对。** [Kimi 实习转载](https://xiaozhaobao.com.cn/job/37768673)（C）提及真实表现观测、上下文取舍和内部基础设施。[DeepSeek Harness 转载](https://tcs.surrienta.com/portal/eliu/2601)（C）区分研究、工程和产品，涉及记忆与长任务。两者与 J08/J21 的方向相符。具体职责、实习时长和资格仍需回到企业核实。智谱带内推参数的职位页未得到稳定无参数正文，未将其作为独立完整 JD。

## 哪些差异值得改变课程

1. **同名岗位不保证同一目标。** J10 偏生产效率，J15 偏能力实验。选路线先问绩效对象是模型质量、系统吞吐还是用户任务。J01 与 J20 都涉及通信，学生用等价性和测量设计证明潜力，生产岗位再谈规模和运维责任。
2. **不同名岗位可能共享同一任务。** J03 与 J16 都包含任务环境与反馈。Agent 训练把后训练、强化学习和 Agent 评测放在同一计划内，避免重写 RL 教材。J04 和 J12 另走采样系统支线。
3. **新名称保留检索价值。** Harness 在两家目录中已有明确信号，J22 与 J23 进一步证实它是具体工程职责，名称仍可指团队、实习方向或过程。展示为专项。Agent Infra 用 Sandboxing、环境平台、弹性计算等词搜索。RAG 与搜索研究只共享部分基础。
4. **补足容易遗漏的工作。** 从 J11 引出数据可靠性，从 J06/J13 引出人评运营，从 J19 引出面向客户的工程交付，从 J14 引出运行安全。语音、具身、编译器、研究工具和领域专家先作分支。只有任务、独立验收与持续招聘证据都充分才拆路线。
5. **投递决策先检查资格。** 地点、在读身份、毕业窗口、到岗时间、工作权和年限不与技能评分相抵。未写明的填“未知”。每次投递重新核验，项目经验与论文仅按该条原文判断是否必需。

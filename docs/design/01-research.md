# 01 · 读者要能独立完成什么

[返回评审入口](../../README.md) · 桌面调研截至 2026-12-22。以下“缺口”指从该来源走到本站学习目标还要补的环节，不评价整个平台的所有内容。尚未访谈读者或企业，也未实跑上游项目。

## 产品判断

一名学生能复述 Attention，照教程训过模型，却无法解释验证损失为何好得异常。另一名开发者能接工具，却无法判断请求超时后是否已经写入。两人缺少的都是一项能被检查的能力，即在约束明确的任务里提出假设、设计对照、从证据定位问题、说明改动代价。

本站的基本学习单元是一个可以独立验证的任务。每个任务串起原理、最小实现、失败案例、复验、答辩。知识库负责解释，路线负责取舍，项目负责产生证据，面试负责检验能否迁移到陌生场景。

| 读者情境（待验证） | 首次访问要做的决定 | 成功证据 | 可能劝退读者的设计 |
| --- | --- | --- | --- |
| 会 Python、数学薄弱的本科生，周末约 6 小时 | CPU 能否跟上，缺哪些基础 | 手算一批标签、修好错位测试，能说出为何训练会“作弊” | 先读完整本数学教材、默认有 GPU |
| 有深度学习课基础的研究生，每周约 12 小时 | 为复现选定可证伪的问题 | 锁定版本、控制预算、给出跨种子变化和负结果 | 把复跑脚本当成论文复现 |
| 后端开发者，每周约 5 小时 | 复用工程经验，补模型不确定性 | 用受控故障解释超时、重试、重复副作用 | 强制先学完预训练，或只给框架调用 |
| 近期面试者，剩两周 | 与一份 JD 相比，哪项证据最弱 | 现场修改既有项目并解释一个失败样本 | 无出处的频率榜、虚构业务收益 |

**边界。** 不承诺零起点速成、面试命中率或就业。个人学习记录默认本地保存。岗位样本服务于课程选题，投递回到企业原站。技术动态只收录会改变教学解释、工程取舍或实验设计的变化。暂缓 GPU 云平台、社交社区和自动判简历。

## 取样方法

按课程先修与作业、工程实现、研究原文、信息架构、招聘任务五类取样。看课程大纲与作业要求，区分给读者看的抽象与维护者要承担的成本。优先使用原作者、机构、项目仓库和招聘页。论文只在原实验条件内作为研究证据，厂商经验作为待迁移案例。动态页仅有索引时降级，见[招聘台账](02-jobs.md)。不按 Star、搜索顺序或厂商自报榜单排名。来源日期不统一，标注具体学期或报告名以便回查，链接失效按[维护规则](09-delivery.md)处理。

## 课程怎样组织难度

| 观察对象 | 值得借用的结构 | 迁移限制和本站处理 |
| --- | --- | --- |
| [Stanford CS336，2025](https://stanford-cs336.github.io/spring2025/) · [基础作业](https://github.com/stanford-cs336/assignment1-basics) | 从分词和模型实现进入系统优化、扩展规律、数据、对齐与推理，作业之间复用代码 | 预设 ML 基础和相应算力。把性能分析、数据污染前移到第一次训练，保留无加速卡方案，独立命题，不发布作业答案 |
| [Stanford CS224N](https://web.stanford.edu/class/cs224n/) | 从词表示、网络与语言任务连接到项目和论文 | 不要求所有读者按 NLP 发展史学习。用检索中的词义歧义引出向量表示，序列模型历史给研究支线 |
| [MIT 6.S191](https://introtodeeplearning.com/) | 短讲、跨模态实例与实验快速建立可运行直觉 | 短课难覆盖长期维护。增加复验、异常样本与迁移题 |
| [MIT 6.5840](https://pdos.csail.mit.edu/6.824/) | 用论文和实验讨论故障、复制、一致性 | 只把超时、持久化、幂等列入 Harness 的前置。共识、复制放平台路线 |
| [Hugging Face LLM](https://huggingface.co/learn/llm-course/chapter1/1) · [Agents](https://huggingface.co/learn/agents-course/unit0/introduction) | 组件操作、框架练习和任务挑战相连 | SDK 更迭影响复验。先约定输入输出和断言，再并排展示库适配器 |
| [DeepLearning.AI Agentic AI](https://www.deeplearning.ai/courses/agentic-ai) | 把工具、反思、规划、协作与误差分析并教 | 增加相同预算下固定流程对照，避免默认多智能体更好 |
| [Full Stack Deep Learning LLM Bootcamp](https://fullstackdeeplearning.com/llm-bootcamp/) | 从产品、交互、基础模型到部署与评估 | 保留跨职能决策，历史 API 示例需逐一复核，补充运行隔离、费用上限和回滚 |

## 学习平台和开源实现

| 样本 | 观察及可复用部分 | 需要独立解决的问题 |
| --- | --- | --- |
| [roadmap.sh](https://roadmap.sh/ai-engineer) | 目标导向、图上选点、标记进度降低选课成本 | 分支容易被读成全部必修。区分依赖与建议顺序，完成节点要有验收 |
| [JavaGuide](https://javaguide.cn/) | 基础与岗位问题交叉导航，适合临近面试查漏 | 同一问题多入口会漂移，答案链接到唯一原理页，题源独立核验 |
| [Hello 算法](https://www.hello-algo.com/) | 连续图解配合代码步骤帮助理解状态变化 | 动效制作昂贵。先做 mask 与任务恢复两个状态演示，保留等价表格 |
| [动手学深度学习](https://zh.d2l.ai/) | 推导、代码、习题连贯，从手写进入框架 | 多语言多框架维护量大。课程主线选 Python/PyTorch，C++/CUDA 按性能问题引入 |
| [人大《大语言模型》](https://github.com/LLMBook-zh/LLMBook-zh.github.io) | 系统术语和模型生命周期适合纵向查阅 | 增补横向排障入口、工程任务及岗位验收 |
| [nanoGPT](https://github.com/karpathy/nanoGPT) · [nanochat](https://github.com/karpathy/nanochat) | 短实现便于追踪完整训练链。前者 README 已说明过时并指向后者 | 保留历史代码阅读价值，避免把旧环境设为安装基线或照搬训练成本 |
| [Datawhale Hello-Agents](https://github.com/datawhalechina/hello-agents) | 原理到动手搭建、框架与应用的中文路径 | 补上结果未知、跨进程恢复、权限和人工接管的统一测试 |
| [AIInfra](https://github.com/Infrasys-AI/AIInfra) | 按软硬件栈拆解系统，能定位专项知识 | 来回跳层难。用一个慢请求串联算子、调度、服务指标 |
| [llm_interview_note](https://github.com/wdndev/llm_interview_note) | 适合发现算法与应用的题目线索 | 收录不能证明频率。独立出题，来源、版本和评分维度分开 |
| [vLLM](https://github.com/vllm-project/vllm) · [verl](https://github.com/verl-project/verl) | 分别提供服务与 RL 系统的真实实现边界 | 生产仓库不适宜逐文件讲解。固定提交追踪一条请求或一批轨迹，附可在 CPU 检查的不变量 |

## 从一手研究到教学决策

| 可追溯材料 | 采用的研究问题 | 需要保留的限定 |
| --- | --- | --- |
| Google DeepMind 团队 [Chinchilla](https://arxiv.org/abs/2203.15556) · [Gemma Scope](https://deepmind.google/discover/blog/gemma-scope-helping-the-safety-community-shed-light-on-the-inner-workings-of-language-models/) | 固定算力如何分给参数和 token？内部特征与行为怎样关联？ | 训练预算最优和部署总成本最优分开。稀疏特征可视化不自动给出因果解释 |
| [DeepSeek-V3](https://arxiv.org/abs/2412.19437) · [DeepSeek-R1](https://arxiv.org/abs/2501.12948) | 用 MoE、低精度和通信展示协同设计。对比 R1-Zero 与 R1 不同训练阶段 | 区分总参数与激活参数、训练和蒸馏。小实验无法验证大规模成本或涌现结论 |
| [Qwen3 技术报告](https://arxiv.org/abs/2505.09388) | 把思考模式、解码预算、稠密与稀疏模型纳入对照 | 同时记录提示模板、输出限制和延迟，避免把推理预算差异归功于训练 |
| [OpenAI Harness Engineering](https://openai.com/index/harness-engineering/) · [Codex](https://github.com/openai/codex) | 仓库文档、环境反馈和可自动执行的约束怎样帮助代码任务 | 区分团队过程、开源客户端能观察到的实现与未公开服务端 |
| Anthropic [Agent 模式](https://www.anthropic.com/engineering/building-effective-agents) · [长任务](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) · [评测](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) | 固定工作流对照动态决策，用进度记录跨会话，按环境终态判分 | 进度文本可能过时，须复查真实状态。单次成功无法说明重试可靠性 |
| [DataComp-LM](https://arxiv.org/abs/2406.11794) · [LLM-as-a-Judge](https://arxiv.org/abs/2306.05685) | 数据筛选和裁判本身也是实验变量 | 数据实验锁定训练预算，模型评审抽样做人评、换序和分域校准 |

## 目录复审的结论

[CS336](https://cs336.stanford.edu/) 把数据、系统、规模和对齐放进同一个模型构建过程。[CS234](https://web.stanford.edu/class/cs234/) 可作为策略与价值方法的独立理论来源。[CS329A](https://cs329a.stanford.edu/) 则从 Agent 的经验与反馈讨论能力改进。由此保留独立的强化学习知识章，工程学习按目标分流。选择奖励算法、提高 rollout 吞吐和处理工具失败分别进入后训练、系统和应用。

[Seed 招聘目录](https://seed.bytedance.com/zh/career) 仍能看到强化学习岗位用语。结合[岗位样本](02-jobs.md) J03/04/12/17/23，可见岗位职责存在交叉。搜索与排序有独立技术深度，RAG 是检索在生成场景的应用。目录合并是教学取舍，样本不支持推断某个职业已消失。算法研究、评测和多模态保留知识与资料入口。新主线要有独立交付物，不能只凭一个招聘名称新增。

## 如何推翻当前判断

第二阶段先做导航树测试，让三类目标读者各两人分别找“训练损失异常”“重复写入”“实习作品还缺什么”。记录第一点击、误入路径和退出原因。若多人把“训练系统”误认成“训练算法”，入口改用任务动词并重测。第三阶段安排陌生故障和一周后复答。若能跟做而不能定位问题，先改反馈和练习，再扩展目录。样本只用于发现问题，不能据此宣称学习效率或就业率提升。

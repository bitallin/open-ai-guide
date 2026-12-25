#!/usr/bin/env python3
"""Apply the research-driven apps-domain expansion to knowledge data.

- inserts 5 new units into apps.json (26 topics / 105 -> 110 units)
- appends 2024-2026 keypoints and source bindings to existing units
- updates topic summaries/aliases/related/sources
- updates app.* storylines (sources and frontier/open summaries)
Idempotent for units/topics/lists. Sources must already exist in sources.json.
"""
import json, sys
from pathlib import Path

ROOT = Path('.')
APPS = ROOT / 'src/data/knowledge/domains/apps.json'
STORY = ROOT / 'src/data/knowledge/storylines.json'
SOURCES = ROOT / 'src/data/knowledge/sources.json'

sources = {s['id'] for s in json.load(open(SOURCES, encoding='utf-8'))}
apps = json.load(open(APPS, encoding='utf-8'))
stories = json.load(open(STORY, encoding='utf-8'))

topic_by_id = {t['id']: t for b in apps['branches'] for t in b['topics']}
unit_by_id = {u['id']: u for t in topic_by_id.values() for u in t['units']}

def check_src(ids, where):
    missing = [i for i in ids if i not in sources]
    if missing:
        raise SystemExit(f'unknown source(s) in {where}: {missing}')

def add_unique(lst, items, where):
    for x in items:
        if x not in lst:
            lst.append(x)

# ---------- 1. new units ----------
new_units = {
    'app.prompt.basics': {
        'id': 'app.prompt.basics.multimodal',
        'title': '多模态输入的提示与约束',
        'summary': '图像、文档页面、音频与视频以视觉/音频 token 进入上下文；分辨率与分块、指代顺序、结构化定位输出与隐式 OCR 局限共同决定模型能否可靠读取证据。',
        'keypoints': [
            '图像经缩放/分块转为视觉 token，分辨率档位同时改变成本、延迟与小字识别上限',
            '用明确的图号、区域与任务顺序组织多图比较或文档问答，避免模糊指代与无关画面干扰',
            '定位与计数任务应要求结构化坐标并尽量用工具校验，模型复述图像文字可能出现 OCR 错字与视觉幻觉',
            '视频与音频提示需时间戳、采样帧与转写对齐，长媒体先检索/切片再进入上下文',
        ],
        'sources': ['anthropic-vision-docs', 'openai-vision-docs', 'gemini15-2024', 'qwen2vl-2024'],
    },
    'app.prompt.optimization': {
        'id': 'app.prompt.optimization.gepa',
        'title': '反思式提示进化与 GEPA',
        'summary': 'GEPA 用自然语言反思执行轨迹与多目标反馈来进化提示或程序，维护 Pareto 候选前沿；它把优化从标量搜索推进到可解释文本批评，但依赖可靠反馈并需要防过拟合。',
        'keypoints': [
            'GEPA 读取轨迹、失败原因与多目标反馈，生成自然语言修改并保留多个 Pareto 候选',
            '论文报告以显著更少的 rollout 在多项任务上优于 GRPO 等 RL 微调，但属于预印本结果、需独立复现',
            '反思信号取决于评测器或奖励质量，噪声与单一指标会被放大并导致提示过拟合',
            '适合提示与程序级迭代；需要独立留出集、预算上限、版本管理与回归门禁',
        ],
        'sources': ['gepa-2025', 'dspy-mipro-2024', 'textgrad-2024', 'prompt-report-2024'],
    },
    'app.rag.ann': {
        'id': 'app.rag.ann.disk',
        'title': '磁盘索引与内存层级（DiskANN 与 SPANN）',
        'summary': '十亿级向量超出内存时，索引须利用 SSD 与压缩编码做磁盘感知搜索；DiskANN 的 Vamana 图与 SPANN 的质心-倒排混合结构代表两条路线，核心是减少随机读并控制延迟。',
        'keypoints': [
            '内存索引容量受 RAM 约束；磁盘索引把完整向量与邻接放在 SSD，内存只保留压缩导航信息',
            'DiskANN/Vamana 用内存中的压缩编码导航、按需从 SSD 读邻居，以少量随机读换取高召回',
            'SPANN 在内存保留质心与剪枝信息、磁盘保存倒排列表，按质心邻近与边界剪枝减少访问',
            '页面缓存、分区与副本、更新合并及查询过滤都会改变延迟与召回，必须基准化而非只看复杂度',
        ],
        'sources': ['diskann-2019', 'spann-2021', 'filtered-ann-survey-2025', 'faiss-wiki'],
    },
    'app.rag.arch': {
        'id': 'app.rag.arch.finetune',
        'title': '检索增强微调（REPLUG 与 RAFT）',
        'summary': '检索增强不必只在推理时拼接上下文：REPLUG 把检索器视为黑盒并微调语言模型，RAFT 训练模型在含干扰文档的域内问答中忽略噪声并引用证据；需与纯 RAG、纯微调的收益与更新成本一起权衡。',
        'keypoints': [
            'REPLUG 由冻结检索器返回文档并用语言模型似然监督（微调模型或训练检索器），黑盒场景可集成多检索器',
            'RAFT 构造「问题 + 检索文档 + 思维链证据 + 答案」训练数据，让模型学会区分有用文档与干扰项',
            '检索增强微调改善领域格式、抗噪与引用行为，但知识固化进参数，更新与删除需重训或混合 RAG',
            '与纯 RAG、纯微调对比时需控制训练数据、检索召回与推理成本，避免把检索收益误归因于微调',
        ],
        'sources': ['replug-2023', 'raft-2024', 'rag-vs-finetune-2024', 'rag-survey-2024'],
    },
    'app.product.delivery': {
        'id': 'app.product.delivery.observability',
        'title': '可观测性、追踪与事故响应',
        'summary': '上线后的 LLM 应用需要以 trace、指标与日志刻画每次调用、检索与工具的质量、延迟和成本；可观测性把离线评测与线上反馈连接起来，并为模型、提示或索引变更的事故响应提供证据链。',
        'keypoints': [
            '按 OpenTelemetry GenAI 语义约定记录 span、模型、token 用量、工具调用与检索来源，敏感内容需脱敏与采样',
            '仪表盘覆盖 p95/p99 延迟、TTFT、错误率、token 成本、检索命中与任务成功率，并按功能与租户归因',
            '把用户反馈、低评分与失败轨迹回流为回归用例，用在线评测与影子回放监控质量漂移',
            '建立告警、降级、回滚与无责复盘流程，变更前后保留提示、模型与索引版本及审计日志',
        ],
        'sources': ['otel-genai', 'langfuse-docs', 'sre-book', 'anthropic-develop-tests', 'nist-sp-800-61r3'],
    },
}
for tid, unit in new_units.items():
    topic = topic_by_id[tid]
    check_src(unit['sources'], unit['id'])
    if unit['id'] not in unit_by_id:
        topic['units'].append(unit)
        unit_by_id[unit['id']] = unit
        print('added unit', unit['id'])
    else:
        # keep in sync if already inserted
        existing = unit_by_id[unit['id']]
        existing.update(unit)

# ---------- 2. topic-level updates ----------
topic_updates = {
    'app.prompt.basics': {
        'summary': '提示设计是把任务目标、约束与示例转写为模型可执行输入的基础工程；涵盖指令分层、角色设定、few-shot 示例、多模态输入与失效模式，决定后续推理、工具与检索的输入端质量。',
        'aliases_add': ['multimodal prompting', '多模态提示'],
        'related_add': ['core.mm.vlm'],
        'sources_add': ['anthropic-vision-docs', 'openai-vision-docs'],
    },
    'app.prompt.reasoning': {
        'sources_add': ['deepseek-r1-2025', 's1-2025', 'cot-faithfulness-2025', 'prompt-report-2024'],
    },
    'app.prompt.context': {
        'related_add': ['agt.harness.context'],
        'sources_add': ['ruler-2024', 'nolima-2025', 'chroma-context-rot', 'acon-2025', 'longcontext-survey-2025', 'manus-context-2025'],
    },
    'app.prompt.structured': {
        'sources_add': ['xgrammar-2024', 'anthropic-tools'],
    },
    'app.prompt.optimization': {
        'summary': '自动提示优化把提示当作可搜索、可学习的参数，用离散搜索、文本梯度、反思式进化（GEPA）或声明式程序编译改进指令与示例；关注泛化、成本与可复现，而非在测试集上过拟合。',
        'aliases_add': ['GEPA', 'reflective prompt evolution'],
        'sources_add': ['gepa-2025', 'promptwizard-2024'],
    },
    'app.prompt.injection': {
        'summary': '提示注入把恶意指令混入用户输入、网页、文档、工具结果或协议资源，诱导模型越权或泄露信息；防御需要隔离不可信内容、最小权限、设计级能力控制与系统监控，而非只靠提示词提醒。',
        'sources_add': ['camel-2025', 'prompt-injection-protocol-2025', 'nist-prompt-injection-taxonomy-2026'],
    },
    'app.prompt.workflow': {
        'sources_add': ['langgraph-interrupts', 'langgraph-persistence'],
    },
    'app.rag.ir': {
        'sources_add': ['cs276', 'bm25-scale-2026', 'cmu-anlp-2025'],
    },
    'app.rag.dense': {
        'sources_add': ['rag-survey-2024', 'qwen3-embedding-2025', 'bright-2024'],
    },
    'app.rag.ann': {
        'summary': '精确最近邻在大规模向量上代价过高，ANN 索引以少量召回损失换取亚线性查询；HNSW、IVF、PQ 及其组合、过滤器与磁盘索引（DiskANN/SPANN）构成向量库的核心数据结构。',
        'aliases_add': ['DiskANN', 'SPANN', '磁盘索引'],
        'related_add': ['sys.hw.storage'],
        'sources_add': ['diskann-2019', 'spann-2021', 'filtered-ann-survey-2025', 'faiss-wiki'],
    },
    'app.rag.hybrid': {
        'sources_add': ['bm25-scale-2026', 'fusion-tax-2026', 'rafe-2024'],
    },
    'app.rag.rerank': {
        'sources_add': ['rerank-survey-2025', 'rank-r1-2025', 'qwen3-embedding-2025'],
    },
    'app.rag.arch': {
        'summary': 'RAG 从朴素检索-拼接-生成起步，发展为含查询改写、多路召回、重排、核验与迭代的 Advanced 与 Modular RAG，并延伸到检索增强微调与 Agentic RAG；核心问题是如何编排检索与生成的时序、粒度与反馈。',
        'aliases_add': ['RAFT', 'REPLUG', '检索增强微调'],
        'related_add': ['core.posttrain.sft'],
        'sources_add': ['raft-2024', 'replug-2023', 'rag-vs-finetune-2024', 'rag-survey-2024'],
    },
    'app.rag.grounded': {
        'sources_add': ['citeguard-2025'],
    },
    'app.rag.structured': {
        'sources_add': ['lightrag-2024', 'hipporag2-2025', 'graphrag-under-fire-2025'],
    },
    'app.rag.multimodal': {
        'sources_add': ['mmrag-survey-2025'],
    },
    'app.rag.agentic': {
        'sources_add': ['r1-searcher-2025', 'deepresearcher-2025'],
    },
    'app.rag.eval': {
        'related_add': ['ev.eval.stats'],
        'sources_add': ['ragchecker-2024', 'ragtruth-2024', 'crag-benchmark-2024', 'rag-enterprises-2024'],
    },
    'app.rag.production': {
        'sources_add': ['cacheblend-2024', 'vcache-2025', 'graphrag-under-fire-2025', 'cacheprobe-2026'],
    },
    'app.product.api': {
        'sources_add': ['prompt-cache-2023', 'auditing-prompt-caching-2025', 'openai-vision-docs', 'anthropic-vision-docs'],
    },
    'app.product.architecture': {
        'sources_add': ['model-routing-survey-2026', 'cacheprobe-2026', 'otel-genai'],
    },
    'app.product.memory': {
        'related_add': ['agt.harness.context'],
        'sources_add': ['a-mem-2025', 'memory-survey-2024', 'awm-2024', 'llm-agents-mooc-2024'],
    },
    'app.product.eval': {
        'related_add': ['ev.eval.stats'],
        'sources_add': ['llm-judge-survey-2024', 'prometheus-2-2024', 'errorbars-2024', 'inspect-docs', 'arena-2024'],
    },
    'app.product.safety': {
        'sources_add': ['wildguard-2024', 'harmbench-2024', 'mia-rag-2025', 'nist-sp-800-61r3'],
    },
    'app.product.delivery': {
        'summary': '把 LLM 能力交付为产品，需要从真实问题定义需求、设计可纠错的交互、管理期望与不确定性，并以可观测性、评测门禁与迭代运营持续验证价值、可用性与成本。',
        'aliases_add': ['LLM observability', '应用可观测性', 'tracing'],
        'related_add': ['agt.infra.observability', 'ev.eval.stats'],
        'sources_add': ['pair-guidebook', 'microsoft-hax', 'otel-genai', 'langfuse-docs', 'sre-book', 'nist-sp-800-61r3'],
    },
}
for tid, upd in topic_updates.items():
    t = topic_by_id[tid]
    if 'summary' in upd:
        t['summary'] = upd['summary']
    for key, field in [('aliases_add', 'aliases'), ('related_add', 'related'), ('sources_add', 'sources')]:
        if key in upd:
            if key == 'sources_add':
                check_src(upd[key], f'topic {tid}')
            add_unique(t[field], upd[key], f'topic {tid}')
    if len(t['aliases']) < 1:
        raise SystemExit(f'topic {tid} has no aliases')

# ---------- 3. unit-level updates: append keypoints and sources ----------
K = 'keypoints'
S = 'sources'
unit_updates = {
    'app.prompt.basics.instruction': {
        K: ['指令中显式引用证据块、定义不确定或信息不足时的处理，并给出可检查的验收标准'],
        S: ['prompt-report-2024'],
    },
    'app.prompt.basics.roles': {
        K: ['系统提示应把角色设定、工具规则与安全边界分开，避免角色扮演覆盖权限与政策'],
        S: ['prompt-report-2024'],
    },
    'app.prompt.basics.failures': {
        S: ['anthropic-develop-tests'],
    },
    'app.prompt.reasoning.cot': {
        K: ['RL 内化的推理模型（如 DeepSeek-R1）会自行生成长思考，显式 CoT 提示收益变小，且思维链未必忠实反映内部计算'],
        S: ['deepseek-r1-2025', 'cot-faithfulness-2025', 's1-2025', 'prompt-report-2024'],
    },
    'app.prompt.reasoning.decompose': {
        K: ['分解子问题适合多跳检索与复杂计算，但每步子问题需可验证或由检索、工具闭环校验，否则误差沿链放大'],
        S: ['prompt-report-2024'],
    },
    'app.prompt.reasoning.search': {
        K: ['并行采样与测试时预算控制（如 s1 的 budget forcing）用更多推理计算换准确率，边际收益随任务与采样数递减'],
        S: ['s1-2025', 'prompt-report-2024'],
    },
    'app.prompt.reasoning.reflection': {
        K: ['缺少外部反馈时模型难以可靠纠正自身推理错误，自我反思需要测试、检索、验证器或人工反馈锚定'],
        S: ['self-correct-limits-2023', 'prompt-report-2024', 'agent-as-judge'],
    },
    'app.prompt.context.window': {
        K: ['窗口上限不等于有效利用率；长上下文的检索与推理性能随长度、干扰与任务类型下降，需按任务实测有效预算'],
        S: ['ruler-2024', 'nolima-2025', 'longcontext-survey-2025'],
    },
    'app.prompt.context.position': {
        K: ['RULER 与 NoLiMa 表明真实任务的位置利用更复杂，模型可能依赖字面匹配而非真正理解，关键证据仍应放在显眼位置'],
        S: ['ruler-2024', 'nolima-2025', 'chroma-context-rot'],
    },
    'app.prompt.context.compression': {
        K: ['上下文压缩与摘要需保留约束、数字与引用；ACON 等以反馈优化压缩策略，仍须按任务校准失真'],
        S: ['acon-2025', 'chroma-context-rot', 'manus-context-2025'],
    },
    'app.prompt.context.rag-vs-long': {
        K: ['长上下文不是 RAG 的免费替代：二者在成本、延迟、位置效应与可更新性上互补，常以检索筛选证据再用长上下文承载'],
        S: ['longcontext-survey-2025'],
    },
    'app.prompt.structured.decoding': {
        K: ['XGrammar 等语法引擎用预计算 token 掩码与持久化栈降低受限解码开销，但只保证语法合法，不保证语义正确'],
        S: ['xgrammar-2024'],
    },
    'app.prompt.structured.tools': {
        K: ['工具描述与参数模式是模型决策的一部分；MCP 等协议把发现、调用与权限边界标准化（协议架构归 Agent Harness 工具协议主题）'],
        S: ['anthropic-tools', 'mcp-security-survey-2025'],
    },
    'app.prompt.structured.validation': {
        K: ['解析失败需区分语法错误与业务约束错误，采用有上限的重试或修复，并保留原始输出用于审计'],
        S: ['anthropic-structured-outputs'],
    },
    'app.prompt.optimization.search': {
        K: ['离散搜索覆盖指令与示例空间；进化与反思式方法（PromptWizard、GEPA）在候选多样性、成本与评测过拟合间权衡'],
        S: ['promptwizard-2024', 'gepa-2025'],
    },
    'app.prompt.optimization.dspy': {
        K: ['DSPy 程序由签名、模块与优化器组成；换模型或任务需重新编译并回归评测，编译产物需版本管理'],
    },
    'app.prompt.optimization.gradient': {
        K: ['文本梯度依赖自然语言批评的质量、预算与回滚策略；与标量搜索、反思式进化在不同任务上各有适用面'],
        S: ['gepa-2025'],
    },
    'app.prompt.optimization.eval': {
        K: ['自动优化容易过拟合评测集；需独立留出集、成本预算、统计不确定性与回归门禁共同判定收益'],
        S: ['gepa-2025', 'prompt-report-2024'],
    },
    'app.prompt.injection.direct': {
        K: ['直接注入常与越狱、系统提示泄露组合；模型级拒答不可靠，需指令-数据分割、输出约束与行为监控共同使用'],
        S: ['prompt-injection-protocol-2025', 'agentdojo-2024'],
    },
    'app.prompt.injection.indirect': {
        K: ['检索文档、网页、邮件、工具返回与 MCP 资源都可能携带间接注入；2025 综述把威胁扩展到协议通道与工作流'],
        S: ['prompt-injection-protocol-2025', 'mcp-security-survey-2025'],
    },
    'app.prompt.injection.isolation': {
        K: ['CaMeL 用能力控制与信息流隔离实现设计级防御，StruQ 用结构化查询分离指令与数据；隔离会牺牲可用性与延迟'],
        S: ['camel-2025', 'struq-2024'],
    },
    'app.prompt.injection.monitoring': {
        K: ['动态基准（AgentDojo）与分类器监控需面对自适应攻击与误报成本；NIST 防御分类修订强调纵深防御而非单一检测器'],
        S: ['nist-prompt-injection-taxonomy-2026', 'agentdojo-2024'],
    },
    'app.prompt.workflow.hitl': {
        K: ['审批需与权限系统、幂等和审计日志结合；中断后的恢复依赖持久化检查点与明确状态'],
        S: ['langgraph-interrupts', 'langgraph-persistence'],
    },
    'app.rag.ir.foundations': {
        S: ['cs276', 'trec-rag'],
    },
    'app.rag.ir.tfidf': {
        K: ['TF-IDF 与向量空间模型是稀疏/稠密检索的共同语言，但不建模长度归一与词频饱和，常作为强基线对照'],
        S: ['cs276', 'bm25-scale-2026'],
    },
    'app.rag.ir.bm25': {
        K: ['BM25 的 $k_1$、$b$ 与 IDF 处理词频饱和与长度归一；2026 年预印本在大规模 RAG 对比中发现强稀疏基线仍具竞争力，条件依赖语料与嵌入模型'],
        S: ['bm25-scale-2026', 'cs276'],
    },
    'app.rag.ir.eval': {
        K: ['离线相关性指标（nDCG/MRR）与端到端生成收益不总一致，需用 eRAG 等下游效用评估检索质量'],
        S: ['cs276', 'erag-2024'],
    },
    'app.rag.dense.biencoder': {
        K: ['现代嵌入模型（如 BGE-M3、Qwen3-Embedding）支持多语言、多粒度与指令/任务前缀，选型需看 MTEB 与领域基准'],
        S: ['m3-embedding-2024', 'qwen3-embedding-2025'],
    },
    'app.rag.dense.dpr': {
        K: ['双塔依赖三元组与困难负例；域外与推理密集型查询（BRIGHT）仍是薄弱场景'],
        S: ['rag-survey-2024', 'bright-2024'],
    },
    'app.rag.dense.realm': {
        K: ['端到端检索增强预训练需刷新索引并承担训练成本；2024 后主流转向推理期 RAG 与轻量适配'],
        S: ['rag-survey-2024', 'rag-2020'],
    },
    'app.rag.dense.colbert': {
        K: ['后期交互保留 token 级多向量，以索引与存储换精度；ColPali 将同思路扩展到页面图像检索'],
        S: ['colpali-2024', 'late-chunking-2024'],
    },
    'app.rag.dense.training': {
        K: ['合成数据、困难负例、多任务蒸馏与指令微调是 2024–2025 嵌入训练主线，需同时评估检索任务与领域分布'],
        S: ['qwen3-embedding-2025', 'm3-embedding-2024'],
    },
    'app.rag.index.parsing': {
        S: ['mmrag-survey-2025'],
    },
    'app.rag.ann.graph': {
        K: ['HNSW 的 $M$、$efConstruction$、$efSearch$ 权衡图构建与查询；过滤条件会改变图导航的有效性'],
        S: ['filtered-ann-survey-2025', 'faiss-wiki'],
    },
    'app.rag.ann.ivf': {
        K: ['IVF 的 $nlist$/$nprobe$ 与 PQ 子空间数共同决定召回、内存与延迟，需按数据分布调参'],
        S: ['filtered-ann-survey-2025', 'faiss-wiki'],
    },
    'app.rag.ann.tradeoff': {
        K: ['没有普适最优索引；召回-延迟-内存-更新成本需在真实查询与硬件上画帕累托曲线'],
        S: ['faiss-wiki', 'filtered-ann-survey-2025'],
    },
    'app.rag.ann.filter': {
        K: ['过滤选择性从低到高会改变预过滤/后过滤/过滤图策略的最优选择，权限过滤必须早于生成'],
        S: ['filtered-ann-survey-2025', 'faiss-wiki'],
    },
    'app.rag.hybrid.lexical-dense': {
        K: ['稀疏擅长精确术语与编号，稠密擅长同义改写；混合不是单调增益，融合权重与查询分布决定收益'],
        S: ['bm25-scale-2026', 'fusion-tax-2026'],
    },
    'app.rag.hybrid.query': {
        K: ['多查询改写用排序反馈或多样性目标提升召回，但引入查询漂移、延迟与额外 token 成本'],
        S: ['rafe-2024', 'dmqr-rag-2024'],
    },
    'app.rag.hybrid.hyde': {
        K: ['HyDE 用模型生成的假设文档桥接查询-文档语义；假设文档可能幻觉并放大偏差，需与真实改写与重排对比'],
        S: ['revisiting-hyde-2025', 'rag-survey-2024'],
    },
    'app.rag.hybrid.fusion': {
        K: ['RRF 对分数尺度不敏感，但融合前召回质量与权重比公式更关键；多路噪声可能让混合检索变差（Fusion Tax）'],
        S: ['fusion-tax-2026', 'bm25-scale-2026'],
    },
    'app.rag.rerank.cross': {
        K: ['交叉编码器逐候选打分精度高但成本随候选数线性增长；现代重排模型支持多语言与指令，宜放在召回之后'],
        S: ['qwen3-embedding-2025', 'rerank-survey-2025'],
    },
    'app.rag.rerank.ltr': {
        K: ['学习排序从特征工程/LambdaMART 演进到预训练模型与生成式重排，训练目标从点式走向列表式与生成式'],
        S: ['rerank-survey-2025'],
    },
    'app.rag.rerank.llm': {
        K: ['LLM 重排与推理式重排（Rank-R1）提升复杂相关性判断，但延迟、成本与输出解析是瓶颈'],
        S: ['rank-r1-2025', 'rerank-survey-2025'],
    },
    'app.rag.rerank.pipeline': {
        K: ['多阶段管线需按预算分配候选数与模型，端到端召回上限由首阶段决定'],
        S: ['rerank-survey-2025'],
    },
    'app.rag.arch.naive': {
        K: ['Naive RAG 的分块、检索、生成三段误差会传播；单次检索无法处理多跳与需澄清查询'],
        S: ['rag-survey-2024', 'rag-2020'],
    },
    'app.rag.arch.advanced': {
        K: ['检索前改写与检索后重排/压缩提升精度，但增加延迟与组件耦合，需端到端评估'],
        S: ['rag-survey-2024'],
    },
    'app.rag.arch.modular': {
        K: ['模块化 RAG 将检索、路由、融合、记忆与生成解耦，编排灵活但引入接口与一致性成本'],
        S: ['rag-survey-2024'],
    },
    'app.rag.arch.adaptive': {
        K: ['自适应检索先判断是否需要检索、检索轮数与来源；路由错误会导致遗漏或多余调用'],
        S: ['agentic-rag-survey-2025'],
    },
    'app.rag.grounded.citation': {
        K: ['引用评估区分引用存在、引用正确与引用支持结论；CiteGuard 等后验校验提升句级归因可信度'],
        S: ['citeguard-2025', 'alce-2023'],
    },
    'app.rag.grounded.verify': {
        K: ['验证与纠错在检索错误或答案冲突时提升可靠性，但增加调用成本与误拒风险，需设定停止条件'],
        S: ['citeguard-2025', 'ragchecker-2024'],
    },
    'app.rag.grounded.conflict': {
        K: ['知识冲突需按时间、来源权威、证据一致性与用户上下文裁决；系统应记录元数据并支持拒答或并列证据'],
        S: ['rag-survey-2024'],
    },
    'app.rag.grounded.halluc': {
        K: ['RAG 幻觉可发生在检索缺失、证据误读与生成无依据三段，RAGTruth 等细粒度标注语料用于诊断'],
        S: ['ragtruth-2024'],
    },
    'app.rag.structured.kg': {
        K: ['知识图谱检索可沿关系路径推理，但三元组抽取、实体链接与图更新是工程瓶颈'],
        S: ['lightrag-2024', 'graphrag-under-fire-2025'],
    },
    'app.rag.structured.graphrag': {
        K: ['GraphRAG 用实体-关系图与社区摘要支持全局问题，索引成本高、增量难，且对图投毒敏感（GraphRAG under Fire 2025）'],
        S: ['lightrag-2024', 'graphrag-under-fire-2025'],
    },
    'app.rag.structured.tree': {
        K: ['层级树（RAPTOR）与图记忆（HippoRAG 2）用多粒度抽象连接局部证据与全局问题，代价是构建与更新成本'],
        S: ['hipporag2-2025'],
    },
    'app.rag.structured.rows': {
        K: ['表格与数据库问答需要 schema 链接、查询生成与结果校验，不能只把表格文本化'],
        S: ['rag-survey-2024'],
    },
    'app.rag.multimodal.parsing': {
        K: ['版面、表格与公式解析质量决定多模态 RAG 上限；OCR 错误会贯穿检索与生成'],
        S: ['mmrag-survey-2025'],
    },
    'app.rag.multimodal.visual': {
        K: ['页面图像直接嵌入（ColPali）保留版面与图表信息，避免解析损失，但存储与检索延迟更高'],
        S: ['mmrag-survey-2025'],
    },
    'app.rag.multimodal.longdoc': {
        K: ['长文档需分层摘要、检索或两者结合；全局摘要易丢细节，局部检索难回答跨章问题'],
        S: ['mmrag-survey-2025'],
    },
    'app.rag.multimodal.ragpipe': {
        K: ['多模态 RAG 管线需决定何时文本化、视觉检索或混合融合，按任务类型与成本预算选择'],
        S: ['mmrag-survey-2025'],
    },
    'app.rag.agentic.multihop': {
        K: ['多跳问题需分解子问题、跨轮维护证据与实体；错误子问题会级联污染后续检索'],
        S: ['deepresearcher-2025'],
    },
    'app.rag.agentic.learning': {
        K: ['RL 训练搜索策略（Search-R1、R1-Searcher、DeepResearcher）将检索决策内化到策略，依赖可验证奖励与稳定环境'],
        S: ['r1-searcher-2025', 'deepresearcher-2025'],
    },
    'app.rag.eval.retrieval': {
        K: ['检索评估覆盖 recall/hit/nDCG/MRR，但高召回不等于高生成收益；BRIGHT 展示推理密集型检索的失败'],
        S: ['bright-2024'],
    },
    'app.rag.eval.generation': {
        K: ['生成评估分开测忠实性、答案相关性与上下文利用；RAGChecker 与 RAGTruth 支持细粒度诊断'],
        S: ['ragchecker-2024', 'ragtruth-2024'],
    },
    'app.rag.eval.e2e': {
        K: ['端到端基准覆盖噪声、多跳、拒答与时效，需报告数据分布与评测器'],
        S: ['crag-benchmark-2024', 'multihop-rag-2024'],
    },
    'app.rag.eval.rubric': {
        K: ['企业 RAG 失败常来自数据质量、权限与流程而非模型；离线 rubric 与在线指标需相互校准'],
        S: ['rag-enterprises-2024'],
    },
    'app.rag.production.permission': {
        K: ['权限过滤需贯穿检索、重排、缓存与生成上下文，避免检索后截断与跨租户缓存泄露'],
        S: ['rag-best-practices-2024'],
    },
    'app.rag.production.lifecycle': {
        K: ['增量索引、删除与回滚需传播到向量、摘要、图与缓存，并支持重载与版本化'],
        S: ['llamaindex-production', 'pinecone-delete-docs'],
    },
    'app.rag.production.cost': {
        K: ['缓存检索结果、KV 前缀与答案可降本，但需处理陈旧、权限、失效与提示缓存侧信道'],
        S: ['cacheblend-2024', 'vcache-2025'],
    },
    'app.rag.production.security': {
        K: ['知识库投毒、成员推断、图投毒与缓存审计构成 RAG 特有攻击面；需来源认证、去重审查与最小权限'],
        S: ['graphrag-under-fire-2025', 'cacheprobe-2026'],
    },
    'app.product.api.protocol': {
        K: ['多模态内容块、工具定义与系统提示格式因供应商而异，网关需适配并记录模型版本与用量'],
        S: ['openai-vision-docs', 'anthropic-vision-docs'],
    },
    'app.product.api.streaming': {
        K: ['取消、断线与幂等重试需配合服务端状态；半截 JSON 与工具参数需缓冲或增量解析'],
        S: ['openai-streaming-docs', 'anthropic-streaming-docs'],
    },
    'app.product.api.resilience': {
        K: ['超时、重试与幂等键需区分只读与有副作用调用；退避抖动与预算上限防止重试放大拥塞'],
        S: ['anthropic-rate-limits', 'openai-rate-limits'],
    },
    'app.product.api.cost': {
        K: ['提示缓存命中计费、TTL 与批处理折扣共同决定单位任务成本；提示缓存还带来计时侧信道与隐私风险'],
        S: ['prompt-cache-2023', 'auditing-prompt-caching-2025'],
    },
    'app.product.architecture.layers': {
        K: ['可观测层通过统一 trace 与指标贯通网关、编排、检索与模型调用，支撑容量与质量治理'],
        S: ['otel-genai', 'langfuse-docs'],
    },
    'app.product.architecture.routing': {
        K: ['2024–2026 从偏好学习路由器扩展到多模型通用路由与级联；误判需兜底并记录决策以便回放'],
        S: ['model-routing-survey-2026'],
    },
    'app.product.architecture.cache': {
        K: ['语义缓存存在误命中、陈旧与跨用户风险；提示缓存侧信道与网关隔离审计要求缓存键包含权限、租户与版本'],
        S: ['auditing-prompt-caching-2025', 'cacheprobe-2026'],
    },
    'app.product.memory.short': {
        K: ['短期记忆是上下文预算与状态机问题；分层（工作记忆/会话状态/外部工件）比全量堆叠更可控'],
        S: ['memory-survey-2024', 'anthropic-context'],
    },
    'app.product.memory.longterm': {
        K: ['长期记忆写入需抽取、冲突消解、来源与置信度；Mem0 与 A-MEM 探索图化与自组织记忆，但评估与隐私仍不成熟'],
        S: ['a-mem-2025', 'memory-survey-2024'],
    },
    'app.product.memory.episodic': {
        K: ['情节记忆与经验复用（Generative Agents、Reflexion、AWM）支持跨任务迁移，但错误经验会固化，需要隔离、淘汰与验证'],
        S: ['awm-2024', 'a-mem-2025'],
    },
    'app.product.memory.eval': {
        K: ['记忆评估覆盖抽取、多会话推理、知识更新与时间推理（LongMemEval）；删除与更正需传播到摘要、索引与缓存'],
        S: ['memory-survey-2024', 'llm-agents-mooc-2024'],
    },
    'app.product.eval.dataset': {
        K: ['分层采样需考虑样本量与统计功效；评测集需版本化并定期审计污染'],
        S: ['errorbars-2024', 'arena-2024'],
    },
    'app.product.eval.judges': {
        K: ['LLM 裁判存在位置、冗长、自我偏好与对自家输出的识别偏差；可用开源裁判模型（Prometheus 2）、多裁判与人工抽检校准'],
        S: ['llm-judge-survey-2024', 'prometheus-2-2024', 'self-preference-2024', 'psychometric-judge-2026', 'se-judge-2025'],
    },
    'app.product.eval.gates': {
        K: ['门禁阈值需考虑抽样方差与置信区间，避免把噪声当回归；可用 Inspect/promptfoo 组织评测与回放'],
        S: ['errorbars-2024', 'inspect-docs'],
    },
    'app.product.eval.online': {
        K: ['在线实验（金丝雀/A-B）与用户反馈应回流离线集；质量、成本与延迟需联合约束，防指标博弈'],
        S: ['arena-2024', 'anthropic-develop-tests'],
    },
    'app.product.safety.policy': {
        K: ['风险矩阵需覆盖提示注入、过度代理、供应链与隐私；政策要落到入口、工具与输出三个拦截点'],
        S: ['nist-prompt-injection-taxonomy-2026'],
    },
    'app.product.safety.guardrails': {
        K: ['安全分类器与可编程护栏需应对越狱、RAG 上下文脆化与误杀；用 HarmBench 等对抗基准校准'],
        S: ['guardrails-2024', 'wildguard-2024', 'harmbench-2024'],
    },
    'app.product.safety.privacy': {
        K: ['RAG、记忆与日志增加泄露面；成员推断与抽取攻击要求数据最小化、权限隔离、保留期与删除传播'],
        S: ['mia-rag-2025', 'eu-ai-act-2024', 'nist-genai-600-1-2024'],
    },
    'app.product.safety.governance': {
        K: ['供应链（模型/数据/工具）审查与版本锁定、事件响应与审计证据链；高风险场景上线前红队与评估'],
        S: ['nist-sp-800-61r3'],
    },
    'app.product.delivery.problem': {
        K: ['问题定义需明确用户能力边界、失败代价与人工接管点，参照 People + AI Guidebook 的能力/置信度框架'],
        S: ['pair-guidebook'],
    },
    'app.product.delivery.ux': {
        K: ['参照 People + AI Guidebook 与 HAX 人机交互准则，明确能力、置信度与人工接管入口'],
        S: ['pair-guidebook', 'microsoft-hax'],
    },
    'app.product.delivery.iteration': {
        K: ['先影子模式与小流量验证，再灰度放量；每次变更保留提示、模型与索引版本及回滚点'],
        S: ['promptfoo-docs', 'pair-guidebook'],
    },
    'app.product.delivery.ops': {
        K: ['线上以 SLO 管理延迟与可用性，追踪 token 成本与质量漂移；模型更新需回归与回滚'],
        S: ['otel-genai', 'sre-book', 'langfuse-docs'],
    },
}
for uid, upd in unit_updates.items():
    if uid not in unit_by_id:
        raise SystemExit('unknown unit in updates: ' + uid)
    u = unit_by_id[uid]
    if K in upd:
        add_unique(u[K], upd[K], uid)
    if S in upd:
        check_src(upd[S], uid)
        add_unique(u[S], upd[S], uid)
    if len(u['keypoints']) > 6:
        raise SystemExit(f'unit {uid} has {len(u["keypoints"])} keypoints (>6)')
    if len(u['keypoints']) < 2:
        raise SystemExit(f'unit {uid} has too few keypoints')

# ---------- 4. storylines ----------
story_extra_sources = {
    'story.app.prompt': ['gepa-2025', 'acon-2025', 'chroma-context-rot', 'camel-2025', 'deepseek-r1-2025', 'cot-faithfulness-2025'],
    'story.app.rag': ['graphrag-2024', 'agentic-rag-survey-2025', 'ragchecker-2024', 'colpali-2024', 'bm25-scale-2026', 'fusion-tax-2026'],
    'story.app.product': ['llm-judge-survey-2024', 'mem0-2025', 'otel-genai', 'eu-ai-act-2024', 'model-routing-survey-2026', 'mia-rag-2025'],
}
story_additions = {
    'story.app.prompt': {
        'frontier': '2025–2026 年的 GEPA 反思式进化、ACON 上下文压缩、CaMeL 设计级隔离与 Context Rot 评测把上下文工程从经验技巧推进到可量化、可防御的系统问题。',
        'open': '2025 年后还须在真实 token 预算与推理模型条件下回答：自动优化如何避免过拟合评测器、上下文压缩如何保持引用忠实、以及设计级隔离的可用性代价。',
    },
    'story.app.rag': {
        'frontier': '2024–2026 年的 GraphRAG/LightRAG/HippoRAG 2、ColPali/VisRAG、Agentic RAG 与 RL 搜索、RAGChecker/RAGTruth 评估把检索增强推进到多模态、多跳与可验证引用；Fusion Tax 与 BM25 at Scale 同时提醒混合与稀疏基线必须条件化讨论。',
        'open': '仍需回答：模块化与自主检索的成本-成功率边界、图/多模态索引的维护成本、提示/知识库投毒与缓存隔离的防御下限，以及删除与权限在多层索引中的传播一致性。',
    },
    'story.app.product': {
        'frontier': '2024–2026 年 LLM-as-Judge 校准、动态模型路由综述、提示缓存侧信道审计、Mem0/A-MEM 记忆与 OpenTelemetry GenAI 可观测性，把应用工程推向评测统计化与运行可审计。',
        'open': '仍需回答：路由/缓存/级联在质量约束下能降低多少单位成本、裁判与在线指标的相关系数达到多少才可作门禁、记忆删除与缓存隔离如何在多端一致，以及开源与商业栈之间的语义与成本可比性。',
    },
}
for s in stories:
    if s.get('domain') != 'apps' and not s.get('id', '').startswith('story.app'):
        continue
    sid = s['id']
    if sid in story_extra_sources:
        check_src(story_extra_sources[sid], sid)
        add_unique(s['sources'], story_extra_sources[sid], sid)
    for st in s['stages']:
        add = story_additions.get(sid, {}).get(st['key'])
        if add and add not in st['summary']:
            st['summary'] = st['summary'].rstrip() + ' ' + add

# ---------- 5. write ----------
json.dump(apps, open(APPS, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
open(APPS, 'a', encoding='utf-8').write('\n')
json.dump(stories, open(STORY, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
open(STORY, 'a', encoding='utf-8').write('\n')
topics = sum(len(b['topics']) for b in apps['branches'])
units = sum(len(t['units']) for b in apps['branches'] for t in b['topics'])
print(f'apps expansion applied: topics={topics} units={units}')

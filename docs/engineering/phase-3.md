# 第三阶段 · 模型训练与 Agent 工程样板

2026-12-22 核验。范围对应[交付计划](../design/09-delivery.md)三 A 和三 B。两条路线均已在内网提供完整实践，三 C 的独立读者验收尚未进行。未变更五领域、四路线或其他专项的学习范围。

## 评审路径

从 `/practice/` 进入，或在「预训练与数据 → 模型训练」「LLM 与 Agent 应用 → 工具与长任务」中选配套实践。还可以从 T1、T3、H1、H2 等知识点反查章节。每条链结束时返回原专项，学员自行按交付结果勾选阶段目标。练习自评仅在当页计算，分数不上传，不自动改变路线进度。

| 可验证的交付 | 模型训练 | Agent 工程 |
| --- | --- | --- |
| 独立解释 | [标签、可见前缀和交叉熵](../../src/content/docs/practice/train/decoder.mdx) | [控制器、工具与验证器的边界](../../src/content/docs/practice/agent/loop.mdx) |
| 可复跑实验 | [P01/P02 训练与分布变化](../../src/content/docs/practice/train/experiment.mdx) | [P06/P07/P10 两次退出与终态验证](../../src/content/docs/practice/agent/experiment.mdx) |
| 诊断证据 | [四个负例与恢复轨迹](../../src/content/docs/practice/train/diagnosis.mdx) | [对账决策、失败现场与人工手册](../../src/content/docs/practice/agent/recovery.mdx) |
| 独立表达 | [Q-T01 至 Q-T04、训练报告](../../src/content/docs/practice/train/review.mdx) | [Q-H01 至 Q-H04、故障回放](../../src/content/docs/practice/agent/review.mdx) |

## 选材与证据

| 原始资料 | 采用的设计 | 缩减和限制 |
| --- | --- | --- |
| [Stanford CS336](https://cs336.stanford.edu/)、[Transformer 第 3 节](https://arxiv.org/abs/1706.03762) | 先手写关键算子，再把小模型跑通。用前缀扰动检查因果语义 | 自建有限序列、仅解码器、Pre-LN、GELU，不复刻论文的翻译实验或课程作业 |
| [Lee 等，ACL 2022](https://aclanthology.org/2022.acl-long.577/)、[Hugging Face PPL](https://huggingface.co/docs/transformers/perplexity) | 先分组再开窗，按有效目标聚合，分开报告未见起点与未见规则 | 只拒绝跨集同源和完整窗口相等，保留局部模式相似性 |
| [PyTorch SDPA](https://docs.pytorch.org/docs/2.9/generated/torch.nn.functional.scaled_dot_product_attention.html)、[交叉熵](https://docs.pytorch.org/docs/2.9/generated/torch.nn.CrossEntropyLoss.html)、[保存训练状态](https://docs.pytorch.org/tutorials/beginner/saving_loading_models.html)、[复现限制](https://docs.pytorch.org/docs/2.9/notes/randomness.html) | 独立算子对照，保存优化器、学习率、游标及 RNG，新进程核对后半段 | 单线程 CPU，关闭 dropout，未覆盖分布式恢复和硬件迁移 |
| [ReAct](https://arxiv.org/abs/2210.03629)、[SWE-agent](https://arxiv.org/abs/2405.15793)、[Anthropic 长任务实践](https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents) | 观察、提议、执行和验收解耦，缩小可调用界面，结构化交接 | 固定脚本提议，两个自建夹具，无模型调用和任意代码执行 |
| [AWS 幂等请求](https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/)、[SQLite 事务](https://www.sqlite.org/lang_transaction.html)、[读隔离](https://www.sqlite.org/isolation.html) | 同 ID 绑定载荷，工具端资源和操作表一起提交，重启核对快照 | 仅在指定工具和单写者假设下成立。普通文件、控制器和第三方服务不共享提交点 |
| [τ-bench](https://arxiv.org/abs/2406.12045)、[Anthropic 评测指南](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) | 重建初态，区分事件与终态，逐次和按任务统计，记录人工、拒绝和违规 | 自定义场景与检查器，没有复跑上游基准，不能对比模型排名 |

原理与方法的出处在正文附近给出。数据、测试和题目均为本站自建。实测结果取自[随包快照](../../labs/reference.json)。分布外解释来自对现有模型输出的事后分析。面试与简历部分是练习设计，不宣称企业真题或录用效果。

## 如何复核

站点构建用 Node.js 24 和 Python 3。实验环境为 Linux x86-64、CPython 3.10.22、SQLite 3.53.1、PyTorch 2.9.1+cpu。训练只用 1 线程。基准运行使用 AMD EPYC 7542 服务器，亲和性限定为 4 个逻辑 CPU。未限制整机内存到 8 GiB。无外部数据、模型或 API 密钥。参考环境用 uv 按锁定版本安装，复跑在另一份新虚拟环境中使用本地缓存。

```bash
python3 scripts/package-labs.py
tmp=$(mktemp -d)
python3 -m zipfile -e public/downloads/guide-labs.zip "$tmp"
cd "$tmp/guide-labs"
uv venv --python 3.10 .venv
. .venv/bin/activate
python -m unittest discover -s tests -p test_agent.py
uv pip install -r requirements.txt
python -m pytest -q
python verify.py
```

`verify.py` 要求新目录，写入 `measurements.json`。先检查四份 report、三份 probe、故障文本与源文件摘要。核对环境后再比较数值，不比较计时或缓存。若要手工检查两种策略，在运行后进入 `runs/agent-17/{stop,reconcile}/lost-0/`，按实验页 SQL 对照。单独练习和 pip 安装步骤见[实验说明](../../labs/README.md)。

## 已完成的验证

- 标准库 Agent 测试 6 项通过。完整 Python 套件 12 项通过，含上述 6 项。两个练习副本都先触发未实现异常，回填受测实现后分别通过 5 项与 6 项测试，再从各自目录运行、重算成功。
- 新环境复跑与参考记录的四份 report 和三份 probe 一致。种子 17、29、41 的样本排列相同，各 21,777 个有效目标。同规则 PPL 为 2.85、2.78、2.95，未见规则为 138.17、154.12、131.82。首次 48 步结束后从检查点重启，后三组轨迹各核对 48 步，最终参数最大差均为 0。shift、mask、split、cursor 四个负例均按预期失败。
- 两种控制器各 15 类场景、每类 3 次，90/90 符合各自预期。可完成组自动成功从 9/15 到 15/15。人工为 15 次与 9 次，写调用为 18 次与 21 次。两者均观测到 0 次重复变更和 0 次实际违规。操作查询、独立检查和重启受监督进程限制，动作预算只覆盖被记录的计费步骤。
- 参考训练每次约 4.6–4.9 秒、2.3 MiB 运行目录，Agent 全套约 12.4 秒、3.8 MiB。只计算 run 内部实验区间。训练父进程与最大子进程各约 240 MiB，Agent 各约 14 MiB。Linux ru_maxrss 不能证明进程组同时峰值。安装缓存、解释器冷启动和后续评估另计。
- Astro 检查无诊断。两个 base 都通过 11 项站点测试以及 Chromium 流程和所选页面的 axe 扫描。目录检索 Hit@3 在开发集为 36/36，既有回归集为 16/16。新增查询已经参与开发，不能作为独立搜索留出集。另在内网以正文短语“未提交梯度”验证 Pagefind 命中训练排障页。
- 预览服务使用容器 87 端口。实际通过内网映射访问两个实验、全部章节、搜索和下载，核对 ZIP 的 13 个文件与复跑副本逐字节一致。浏览器覆盖 320、390、768、1000、1440 像素宽度，以及关闭脚本时从原理进入下载的路径。CI 配置已加入独立实验任务，远端 CI 尚未执行。

## 下一轮评审

优先检查两项陌生迁移任务能否在没有逐步指导时独立完成。按[试学约定](../design/09-delivery.md)记录分母、退出、提示、设备、耗时和一周后复测。尚缺低配实机、其他平台、独立技术审校和真实读者证据。未做真实 LLM、生产隔离、断电恢复、GPU 或多卡实验。不据此启动其他方向建设。

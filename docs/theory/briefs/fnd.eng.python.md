# 写作简报 · Python、软件工程与实验工具

- 主题 ID：`fnd.eng.python`
- 所属方向：`fnd.eng` · 编程与计算基础
- 主题页文件：`src/content/handbook/foundations/eng/python.md`
- 单元目录：`src/content/handbook/foundations/eng/python/`
- 模块导论目标：3,000–5,000 非空白字符
- 先修主题：无
- 相关主题：fnd.dl.pytorch, ev.res.repro, fnd.eng.algorithms
- 方向调研笔记：`docs/theory/research/fnd.eng.md`（若存在，先阅读其中的前沿与来源建议）

## 主题摘要（来自知识数据）

研究代码需要可读、可测、可复现；Python 生态提供 NumPy、Jupyter、pytest 与实验追踪工具。本主题覆盖 Python 语义与性能陷阱、虚拟环境与依赖、测试与类型检查、代码质量与版本控制、实验记录与可复现性，以及 ML 实验管理工具。

## 本模块知识单元（按顺序写独立文件）

### 1. Python 语义、容器与性能陷阱（`fnd.eng.python.python-core`）
- 文件：`src/content/handbook/foundations/eng/python/python-core.md`
- order：1
- 摘要：Python 的对象模型、可变别名与迭代协议影响正确性；容器操作的均摊复杂度与解释器开销影响性能。默认 CPython 构建的 GIL 序列化字节码执行但不保证用户不变量与复合操作原子性，Python 3.13/3.14 提供可选 free-threaded 构建，C 扩展需声明 GIL 依赖。
- 必须覆盖的要点：
  - 可变对象的别名、浅拷贝与深拷贝
  - 生成器、迭代协议与惰性求值
  - list/dict/set 的摊还复杂度
  - 默认 GIL 构建、自由线程构建（PEP 703/779）与 C 扩展声明
  - 解释器开销与 NumPy 向量化边界
- 绑定来源 ID：python-tut、python-timecomplexity、pep779-2025、python-free-threading-docs

### 2. 环境、依赖管理与项目结构（`fnd.eng.python.env-deps`）
- 文件：`src/content/handbook/foundations/eng/python/env-deps.md`
- order：2
- 摘要：可复现实验从隔离环境与锁定依赖开始。虚拟环境、配置管理、包布局与命令行入口让代码可安装、可测试、可移交，避免“在我机器上能跑”的依赖漂移。
- 必须覆盖的要点：
  - 虚拟环境、解释器版本与隔离
  - pyproject.toml（PEP 517/518/621）、依赖声明与锁文件哈希固定
  - CUDA/cuDNN/驱动、系统库与构建依赖指纹
  - 项目布局、模块导入与入口点
  - 配置、环境变量与密钥管理边界
- 绑定来源 ID：missing-semester、software-carpentry、python-tut、numpy-docs

### 3. 单元测试、属性测试与测试夹具（`fnd.eng.python.testing`）
- 文件：`src/content/handbook/foundations/eng/python/testing.md`
- order：3
- 摘要：测试用可重复的断言保护实现正确性。单元测试覆盖边界与错误路径，属性测试用随机输入寻找反例并自动收缩，fixture 管理共享步骤与资源清理。
- 必须覆盖的要点：
  - 单元测试的结构、断言语义与边界样例
  - pytest fixture 作用域与参数化
  - 属性测试、随机生成与最小反例收缩
  - 浮点容差（绝对/相对误差、ULP）与数值回归测试
  - GPU 标记、慢测试分层、mock 与 CI 执行
- 绑定来源 ID：pytest-docs、hypothesis-docs

### 4. 静态检查、格式化与类型标注（`fnd.eng.python.quality-types`）
- 文件：`src/content/handbook/foundations/eng/python/quality-types.md`
- order：4
- 摘要：类型标注与静态检查在运行前暴露接口错误，linter/formatter 统一风格并捕获常见缺陷。它们降低大仓库协作成本，但不能替代测试，需与 CI 集成形成质量门禁。
- 必须覆盖的要点：
  - 类型提示、泛型、Protocol 与 mypy 严格模式
  - Ruff 规则集、自动修复与格式化
  - NumPy/PyTorch 类型 stub 与运行时 schema 校验
  - 未使用变量、可变默认参数等常见缺陷
  - pre-commit/CI 质量门禁与增量迁移
- 绑定来源 ID：ruff-docs、mypy-docs

### 5. 版本控制、实验记录与实验追踪（`fnd.eng.python.experiment-repro`）
- 文件：`src/content/handbook/foundations/eng/python/experiment-repro.md`
- order：5
- 摘要：Git 以快照与不可变对象模型记录代码演化；实验追踪系统记录参数、指标、产物与环境。两者结合代码哈希、数据版本、容器 digest、随机种子与硬件指纹，才能把一次结果追溯到可复现的运行；研究设计层面的统计复现见 ev.res 领域。
- 必须覆盖的要点：
  - Git 快照模型、提交/引用更新与代码审查
  - 实验配置、种子、数据版本、容器镜像 digest 与结果归档
  - 代码/数据/配置/环境/指标/产物的绑定与实验追踪
  - GPU 非确定性来源（归约顺序、原子加、cuDNN benchmark）
  - 可复现清单、从检查点恢复与硬件指纹
- 绑定来源 ID：git-book、mlflow

## 本主题绑定来源（正文用 `[文本](source:id)` 引用）

- `python-tut` · docs · 2025 · The Python Tutorial — Python Software Foundation；官方文档；语法、数据结构、模块与异常 https://docs.python.org/3/tutorial/
- `pytest-docs` · docs · 2025 · pytest Documentation — pytest maintainers；官方文档；fixture、参数化与断言改写 https://docs.pytest.org/en/stable/
- `missing-semester` · course · 2020 · The Missing Semester of Your CS Education — Anish Athalye et al.；课程；shell、版本控制、调试与自动化工具 https://missing.csail.mit.edu/

单元绑定来源：
- `git-book` · book · 2014 · Pro Git (2nd ed.) — Scott Chacon, Ben Straub；教材；Git 对象模型、分支与协作工作流 https://git-scm.com/book/en/v2
- `hypothesis-docs` · docs · 2025 · Hypothesis Documentation — Hypothesis contributors；官方文档；基于属性的随机测试与 shrink https://hypothesis.readthedocs.io/en/latest/
- `missing-semester` · course · 2020 · The Missing Semester of Your CS Education — Anish Athalye et al.；课程；shell、版本控制、调试与自动化工具 https://missing.csail.mit.edu/
- `mlflow` · docs · 2025 · MLflow Documentation — MLflow contributors；官方文档；实验追踪、模型注册与打包 https://mlflow.org/docs/latest/index.html
- `mypy-docs` · docs · 2025 · mypy Documentation — mypy contributors；官方文档；Python 静态类型检查 https://mypy.readthedocs.io/en/stable/
- `numpy-docs` · docs · 2025 · NumPy Documentation — NumPy Developers；官方文档；ndarray、广播、向量化与线性代数 https://numpy.org/doc/stable/
- `pep779-2025` · standard · 2025 · PEP 779 – Criteria for supported status for free-threaded Python — Thomas Wouters；Accepted（创建 2025-03-13）；Python 3.14 free-threaded 官方支持标准，仍非默认构建（200） https://peps.python.org/pep-0779/
- `pytest-docs` · docs · 2025 · pytest Documentation — pytest maintainers；官方文档；fixture、参数化与断言改写 https://docs.pytest.org/en/stable/
- `python-free-threading-docs` · docs · 2026 · Python support for free threading — Python Software Foundation；官方指南；free-threaded 构建、C 扩展声明与 GIL 状态（200） https://docs.python.org/3/howto/free-threading-python.html
- `python-timecomplexity` · docs · 2025 · TimeComplexity — Python Wiki；官方 Wiki；list/dict/set 操作的摊还复杂度 https://wiki.python.org/moin/TimeComplexity
- `python-tut` · docs · 2025 · The Python Tutorial — Python Software Foundation；官方文档；语法、数据结构、模块与异常 https://docs.python.org/3/tutorial/
- `ruff-docs` · docs · 2025 · Ruff Documentation — Astral；官方文档；快速 linter 与 formatter https://docs.astral.sh/ruff/
- `software-carpentry` · course · 2023 · Software Carpentry Lessons — The Carpentries；课程材料；科研软件与可复现实践 https://software-carpentry.org/lessons/

## 技术演进上下文

- 阶段「早期方法」：Python/NumPy 与脚本化实验降低了原型成本，Git 与测试工具开始用于科研协作。数据以文件与关系数据库组织，模型训练多为单机 CPU 与手工特征。（局限：解释执行与 Python 循环性能差，大规模计算与实验管理迅速成为瓶颈。）
- 阶段「核心瓶颈」：Python 循环与 GIL 拖慢计算，浮点舍入、内存带宽与显存容量限制模型规模；实验脚本随手改写、随机种子与数据版本缺失导致结果不可复现，调试成本随系统复杂性飙升。（局限：性能瓶颈从算法扩展到内存、I/O 与工程流程，复现性受到威胁。）
- 阶段「当前主流」：PyTorch、容器化环境、分布式文件存储与实验追踪成为事实标准；数据库/缓存提供状态，HTTP API 暴露服务，CI 与测试保障代码质量。工程实践强调可复现清单与成本核算。（局限：基础设施运维成本高，多租户隔离、安全与数据治理仍常被低估。）
- 阶段「前沿探索」：编译化（torch.compile/MLIR）、低精度/量化、GPU 通信与分布式一致性的融合成为前沿；IO 感知算法、Roofline 性能建模与容器隔离/Agent 沙箱进入模型栈。（局限：编译与低精度优化可能牺牲数值正确性，隔离与性能之间的张力仍未解决。）
- 阶段「开放问题」：开放问题包括：如何实现跨硬件可移植的高性能编译？如何在长周期实验中保证端到端可复现与审计？如何在共享基础设施上兼顾隔离、性能与成本？（局限：现有基准多聚焦单点性能，缺少覆盖正确性、复现性与运维成本的综合度量。）

## 岗位路径出现位置

- 大模型数据工程师（`data`）：核心阶段 · 语料来源、语言与分词基础
- 大模型算法研究员（`researcher`）：进阶 · 评估计量
- AI Infra 工程师（`ai-infra`）：核心阶段 · 训练效率与 RL 训练系统
- LLM 应用工程师（`llm-app`）：核心阶段 · 提示、调用与结构化输出
- 数学与 AI 基础理论（`foundations`）：核心阶段 · 数学语言与计算基础

## 写作要求

严格遵循 `docs/theory/content-brief.md` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-23`。

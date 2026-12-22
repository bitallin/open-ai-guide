# Open AI Guide · 两个离线实验

解压后进入包含本文件的目录。参考环境为 Linux x86-64、CPython 3.10.22、SQLite 3.53.1。训练使用 PyTorch 2.9.1+cpu。Agent 仅使用 Python 标准库，需要支持符号链接的本地文件系统。建议在 Linux 或 WSL2 的独立工作区运行。准备依赖需要联网，之后可以断网。样本都是这里的生成器自建，不下载模型、语料或外部仓库。不要以特权身份操作不可信目录或读取外部检查点。

## 只做 Agent

```bash
python3.10 -m venv .venv
. .venv/bin/activate
python -m lab prepare --track agent
python -m unittest discover -s tests -p test_agent.py
python -m lab run --track agent --seed 17
python -m lab evaluate --run runs/agent-17
```

## 模型训练或运行全部测试

在相同虚拟环境中安装 Linux CPU 依赖。已有 uv 时也可以用 `uv venv --python 3.10 .venv`、激活后 `uv pip install -r requirements.txt`。完整环境至少预留 2 GiB 磁盘，不含 pip 缓存。

```bash
python -m pip install -r requirements.txt
python -m lab prepare --track train
python -m pytest -q
python -m lab run --track train --seed 17
python -m lab evaluate --run runs/train-17
```

- 快速检查追加 `--preset smoke --run runs/quick`。正式配置为 cpu。第二次运行指定一个新的 `--run` 路径。评估从路径读取实验类型，保存的报告与重算不一致会报错。
- 训练故障练习依次运行 `python -m lab run --preset smoke --fault mask --run runs/bad-mask`，把 mask 换为 shift、split、cursor 时同时更改目录。非零退出符合预期，核对 failure.json。去掉故障参数并更换目录复验。
- 完整复验在**全新解压目录**用同一虚拟环境执行 `python verify.py`，自动准备数据、运行三组训练、两套恢复策略和四个负例，产生 measurements.json。reference.json 是站点展示的实测快照。平台、耗时和内存不参与逐字比较。
- 训练练习修改 lab/training.py 的 pair、attend、loss_parts。Agent 练习修改 lab/agent.py 的 decide。先写边界测试，再尝试从空函数重做。保留原始下载包作对照。
- 生成的 runs 目录包括源文件摘要、环境配置、轨迹和本次指标。不要上传个人路径、数据库和检查点。Agent 的逻辑写入只针对夹具数据库，工作区为投影，禁止把本例当作安全沙箱或远程写入保证。模拟策略没有调用模型。

## 独立练习

从本目录执行 `python practice.py train` 或 `python practice.py agent`。新目录 `work/train` 或 `work/agent` 只含所选模块、命令入口及原测试。要生成第二份，追加 `--dest work/second`。生成器拒绝覆盖旧目录。激活原虚拟环境，进入练习目录，执行 `python -m unittest discover -s tests`，第一次应看到 NotImplementedError。按异常提示补齐函数，重跑到通过后，在练习目录执行对应方向的 prepare、run、evaluate。不要修改测试来跳过失败。随包参考解只在外层目录中。

完成训练后，可从本目录运行 `python probe.py runs/train-17`，核对模型对已见步长候选和正确答案分配的概率。脚本只读取本地生成的权重和夹具。步长 7 的观测用于事后分析，不再是独立盲测。

---
uid: fnd.eng.networks.networking-http
kind: unit
title: 分层模型、TCP/IP 与 HTTP/TLS
description: 从分层封装与分组交换出发，推导 TCP 可靠字节流、CUBIC/BBR 拥塞控制、HTTP/1.1 到 HTTP/3 的演进以及 TLS 1.3 握手安全属性，并用 RTT 预算、BDP 与重传计时器手算核对，最后落到 LLM 流式 API 的连接复用与失败语义。
order: 1
reviewed: "2026-12-23"
status: published
---

## 问题动机与学习目标

设想客户端向一个 LLM 服务发送流式对话请求。用户看到第一枚 token 之前，系统已经完成或可能完成了这些事情：DNS 解析得到服务地址；客户端与网关建立 TCP 连接；双方执行 TLS 1.3 握手并验证证书链；HTTP 请求携带模型名、消息与流式选项；服务端返回 `text/event-stream`，token 事件逐条到达；代理、负载均衡器与客户端各自管理超时、连接复用和重试。如果链路丢包，TCP 会阻塞这条连接上的所有字节直到重传成功；如果客户端在响应丢失时重试 POST，可能重复扣费或重复生成；如果 TLS 会话恢复启用了 0-RTT，早发数据还可能被重放。

这些问题横跨多个协议层，但都可以用同一套问题框架理解：**每一层提供了什么保证、依赖什么假设、把哪些复杂性留给了上一层**。网络的发展史也是这一框架的演进史：ARPANET 的分组交换与 TCP/IP 在 1983 年的切换确立了“尽力而为的 IP + 端到端传输控制”；HTTP/1.1 在 1999 年标准化并沿用至今，RFC 9110 在 2022 年把其语义重新整理；HTTP/2（RFC 9113）用二进制帧与多路复用缓解应用层队头阻塞；HTTP/3（RFC 9114）把传输迁到基于 UDP 的 QUIC，以独立流消除 TCP 层队头阻塞；TLS 1.3（RFC 8446）把完整握手压缩到 1-RTT，并以临时密钥交换提供前向保密。本单元结束时，你应能：

- 解释 TCP/IP 分层、封装、DNS 与 NAT 的职责，并区分“可靠字节流”与“应用消息语义”；
- 推导 TCP 的 RTT/RTO 估计、三次握手作用与 CUBIC/BBR 的基本控制律；
- 比较 HTTP/1.1、HTTP/2、HTTP/3 在连接复用、队头阻塞、头部压缩与握手延迟上的差异；
- 说明 TLS 1.3 的 1-RTT 握手、证书链验证、前向保密与 0-RTT 重放风险；
- 为流式 LLM API 选择合适的传输接口，并设计连接池、超时、重试与幂等边界。

先修内容来自 [操作系统](topic:fnd.eng.os)：进程/线程与 socket 抽象、[文件系统与 I/O](unit:fnd.eng.os.io-fs-perf) 中的阻塞与非阻塞 I/O，以及 [并发与同步](unit:fnd.eng.os.concurrency-sync) 中的事件循环与超时。若对“系统调用把数据交给内核缓冲区”还没有直觉，建议先读 [虚拟内存与页表](unit:fnd.eng.os.virtual-memory)。

## 先修、直觉与适用边界

### 直觉：信封、邮局与回执

把一次请求想成寄挂号信。应用层写信（HTTP 消息），传输层负责把信拆成带编号的纸页并要求对方按顺序收齐（TCP），网络层写下源地址、目的地址并让每个路由器只负责下一步转发（IP），链路层把包塞进相邻设备的帧里（以太网、Wi-Fi）。每层只在首部增加自己需要的控制信息，这就是**封装**：接收端按相反顺序解封装，交给对应层的软件。

这个比喻有三个有用的推论。第一，每一层只能依赖下一层承诺的接口，而不应假设下一层的内部实现；第二，可靠性、顺序与重传可以集中在端到端传输层，路由器只需尽力转发，这让网络核心保持简单；第三，分层是**逻辑**边界，不是性能或部署的绝对屏障——NAT、防火墙、TLS 中间盒和 CDN 都会检查甚至改写高层信息。

### 先修检查与边界

读本单元前应能回答：阻塞式 `read` 与非阻塞 I/O 多路复用的差别是什么？一次系统调用如何把用户缓冲区数据复制到内核 socket 缓冲区？TCP 与 UDP 分别给应用提供什么接口？如果这些问题不熟，先回看 [操作系统](topic:fnd.eng.os) 中的 [进程与线程](unit:fnd.eng.os.processes-threads) 与 [文件系统与 I/O](unit:fnd.eng.os.io-fs-perf)。

直觉的适用边界也要写明：分层模型不保证端到端性能，TCP 的“可靠”只对**仍然存活的连接**成立；HTTP 的幂等性是语义约定，不是传输层自动去重；TLS 保护传输机密性与完整性，但不隐藏 IP 地址、流量大小与（未加密时）SNI，也不是应用层授权方案。后续单元 [RPC、消息队列与对象存储](unit:fnd.eng.networks.rpc-messaging) 会在这些边界上讨论应用层重试与幂等。

## 严格定义、符号与假设

### 分层与封装

**定义（协议与层）。** 协议是通信双方对消息格式、时序与错误处理的约定；层是只向相邻层提供抽象服务的模块集合。常见对照是 OSI 七层（物理、链路、网络、传输、会话、表示、应用）与 TCP/IP 四层（链路、网络、传输、应用）；教学中常把 TCP/IP 细化为五层，把物理层单列。互联网工程使用的 HTTP、TCP/UDP、IP、以太网分别属于应用层、传输层、网络层与链路层。

封装可用符号写成：应用消息 $M$ 加上传输层首部 $H_t$ 得到段，再加网络层首部 $H_n$ 得到分组，再加链路层首部与尾部 $H_l$ 得到帧：

$$
\text{frame} = H_l \,\|\, \bigl(H_n \,\|\, (H_t \,\|\, M)\bigr).
$$

若应用负载为 $P$ 字节、各层首部合计 $H$ 字节，则首部开销比例为

$$
\eta = \frac{H}{H+P}.
$$

小消息时 $\eta$ 不可忽略：例如 TCP 20 字节、IPv4 20 字节、以太网 14 字节加 4 字节 FCS 时，$H=58$ 字节，若 $P=42$ 字节则 $\eta=58/100=58\%$。这就是减少往返与合并小请求（batch、连接复用）的定量动机。

### 时延、带宽与窗口

设链路速率为 $R$（bit/s），分组长度为 $L$（bit），链路上传播时延为 $d_{\text{prop}}$，则总时延可分解为

$$
d = d_{\text{prop}} + d_{\text{trans}} + d_{\text{queue}} + d_{\text{proc}},\qquad d_{\text{trans}}=\frac{L}{R}.
$$

往返时延记为 $\mathrm{RTT}$（近似 $2 d_{\text{prop}}$ 加处理与排队）。**带宽时延积**定义为

$$
\mathrm{BDP} = R \cdot \mathrm{RTT}.
$$

它表示“管道里最多能装多少比特”。若发送方在收到确认前最多能发出 $W$ 比特，则稳态吞吐上界为

$$
\mathrm{Throughput} \le \min\!\left(R,\ \frac{W}{\mathrm{RTT}}\right).
$$

要让一条流打满带宽，必须 $W \ge \mathrm{BDP}$。这个不等式解释了高带宽长时延网络中窗口、慢启动与拥塞控制为何决定吞吐。

### 可靠字节流与 HTTP 语义

**定义（可靠字节流）。** TCP 向应用提供有序、无重复、无丢失的字节序列，但不保留应用写入边界：一次 `send` 可能被拆成多段，多次 `send` 也可能合并到达。连接失效时，已发送但未确认的字节不会自动跨连接恢复；应用看到的是错误或 EOF，而不是“上一条消息确定未执行”。

HTTP 的语义由 RFC 9110 定义。**安全方法**（safe）是不改变服务器状态的方法（如 GET、HEAD、OPTIONS）；**幂等方法**（idempotent）是同一请求执行一次或多次对服务器状态效果相同的方法（PUT、DELETE 以及安全方法）。POST 不是幂等方法。形式化地，对幂等操作 $f$ 有

$$
f(f(x)) = f(x),
$$

但网络传输可能重复**请求**，只有服务端实现了去重或操作本身幂等时，重复请求才安全。幂等性是**语义性质**，不表示 HTTP 库会自动重试或服务端自动去重。

### 拥塞控制与 TLS 概念

TCP 发送方维护拥塞窗口 `cwnd`、慢启动阈值 `ssthresh` 与接收窗口 `rwnd`，可发送但未确认字节数受

$$
\mathrm{inflight} \le \min(\mathrm{cwnd}, \mathrm{rwnd})
$$

约束。拥塞控制决定 `cwnd` 如何随时间变化；流量控制则由接收方 `rwnd` 决定，二者目标不同。

TLS 1.3 中，**前向保密**（forward secrecy）指长期私钥泄露不会使攻击者解密过去录制的会话：每次握手使用临时（EC）DHE 密钥，会话密钥由密钥派生函数（HKDF）从共享秘密与握手记录哈希导出。**0-RTT** 指客户端利用之前会话恢复的预共享密钥（PSK）在第一个飞行中就发送应用数据，代价是这些早发数据缺少前向保密且可被重放。

### 假设与记号

下文默认：网络是尽力而为的分组交换网；端主机可崩溃但通信主体诚实；TCP 接收方按序累积确认（选择性确认 SACK 作为扩展）；TLS 证书链能追溯到受信任根且主机名校验正确；除非特别说明，时间单位为毫秒、窗口单位为字节或报文段。HTTP/2 与 HTTP/3 的“流”彼此独立，但共享同一条连接或同一个 QUIC 连接，因此共享拥塞控制状态。

## 机制推导：从比特管道到安全流式 API

### 1. DNS、NAT 与封装路径

DNS 把域名解析为地址：客户端通常询问递归解析器，解析器按缓存与 TTL 逐级查询权威服务器；记录类型包括 A（IPv4）、AAAA（IPv6）、CNAME（别名）等。TTL 是缓存寿命，不是严格全局时钟：不同解析器和客户端可能持有不同版本的记录，因此域名切换需要提前降低 TTL 并接受传播窗口。DNS 的一次未命中解析通常增加约 1 个 RTT（递归解析器已缓存时更短），这是首包延迟的常见来源。

NAT（网络地址转换）让多个私有地址共享公网地址，通过（私有 IP，私有端口）到（公网 IP，公网端口）的映射表转发。它缓解了 IPv4 地址枯竭，却破坏了“任意主机可主动入站连接”的端到端可达性：外部主机无法直接连接 NAT 后的服务，映射表还有超时，长连接需要保活。P2P 与实时通信因此需要 STUN/TURN 等打洞或中继机制。NAT 也是分层泄漏的典型：网络层地址被传输层端口复用，传输层校验和与连接标识受中间盒影响。

### 2. TCP 三次握手与可靠传输

**为什么是三次。** 客户端发送 `SYN, seq=x`；服务端回复 `SYN-ACK, seq=y, ack=x+1`；客户端回复 `ACK, ack=y+1`。三次而非两次的原因是：双方都必须确认自己的初始序列号被对方收到，并且要拒绝网络中滞留的旧重复 `SYN` 建立伪连接。若只有两次，服务端无法知道客户端是否收到了自己的序列号；第三次确认让客户端也确认了服务端的发送能力。初始序列号需要不可预测（RFC 6528），否则攻击者可伪造连接或注入数据。握手同时完成窗口缩放、SACK、时间戳等选项协商。

**序号、累积确认与重传。** TCP 为每个字节编号。接收方用累积 ACK 表示“此序号之前的字节都已收到”，可用 SACK 报告离散区间。发送方为未被确认的最早字节维护重传计时器；计时器超时或收到 3 个重复 ACK（快速重传）时重发。拥塞控制与可靠性耦合：超时通常意味着严重拥塞，发送方会把 `ssthresh` 降到 `cwnd/2` 并把 `cwnd` 置为 1 个报文段（慢启动）或采用 CUBIC 的乘性减小；快速重传则触发快速恢复。

**RTT 估计与 RTO。** 网络排队使 RTT 变化，不能用单次测量设定超时。Jacobson/Karels 估计器保存平滑 RTT 与偏差：

$$
\begin{aligned}
\mathrm{SRTT} &\leftarrow (1-\alpha)\,\mathrm{SRTT} + \alpha\,\mathrm{RTT},\\
\mathrm{RTTVAR} &\leftarrow (1-\beta)\,\mathrm{RTTVAR} + \beta\,\lvert \mathrm{SRTT}-\mathrm{RTT}\rvert,\\
\mathrm{RTO} &= \mathrm{SRTT} + 4\,\mathrm{RTTVAR},
\end{aligned}
$$

其中常用 $\alpha=1/8$、$\beta=1/4$。RTTVAR 是绝对偏差的指数平均，4 倍偏差覆盖重尾波动。工程实现还会对 RTO 设下界、Karn 算法忽略重传样本、用时间戳避免重传歧义。

### 3. 拥塞控制：从丢包驱动到模型驱动

**AIMD 与公平性直觉。** 经典 Reno 在拥塞避免阶段每收到一个 ACK 增加约 $1/\mathrm{cwnd}$ 个报文段（每 RTT 约加 1），丢包时乘性减半：这就是加性增、乘性减（AIMD）。在同步丢包假设下，两条共享瓶颈的流会收敛到相近窗口，因为总和超过瓶颈后共同减半，再按相同速率增加。然而 Reno 的增长以 ACK 计数、按 RTT 计时，长 RTT 流在同一时间内增长更慢，存在 RTT 不公平；它还把“丢包”等同于“拥塞”，在随机无线丢包下会过度降速。

**CUBIC 的推导。** CUBIC 用时间的三次函数控制窗口，不依赖 RTT 计数。设上次拥塞事件时窗口为 $W_{\max}$，乘性减因子 $\beta$（Linux 默认 $0.7$），当前时间为 $t$，定义

$$
W_{\text{cubic}}(t) = C\,(t-K)^3 + W_{\max},
\qquad
K = \sqrt[3]{\frac{W_{\max}(1-\beta)}{C}},
$$

其中 $C=0.4$。为什么这样选 $K$：拥塞事件后窗口立即降为 $\beta W_{\max}$，要求在 $t=K$ 时窗口回到 $W_{\max}$，于是

$$
C(0-K)^3 + W_{\max} = \beta W_{\max}
\;\Longrightarrow\;
C K^3 = W_{\max}(1-\beta)
\;\Longrightarrow\;
K = \left(\frac{W_{\max}(1-\beta)}{C}\right)^{1/3}.
$$

在 $t<K$ 时 $W''(t)=6C(t-K)<0$（曲线凹向下），窗口从 $\beta W_{\max}$ 快速回升但增速逐渐放缓，于 $t=K$ 回到 $W_{\max}$；在 $t>K$ 时 $W''(t)>0$（曲线凹向上），从斜率为零开始缓慢加速探测新带宽。Linux 的 CUBIC 还维护一个“TCP-friendly 区域”：若 Reno 估计的窗口大于 CUBIC 当前窗口，则采用 Reno 窗口，避免短 RTT 流被 CUBIC 过度压制。CUBIC 不显式估计带宽，仍以丢包作为拥塞信号。

**BBR 的模型。** BBR（Bottleneck Bandwidth and RTT，Google 2016）不再把丢包当作唯一信号，而是估计瓶颈带宽 $\widehat{B}$ 与最小往返时延 $\widehat{T}_{\min}$，令

$$
\mathrm{BDP} = \widehat{B}\cdot \widehat{T}_{\min},
\qquad
\mathrm{pacing} = g_{\text{pacing}}\cdot \widehat{B},
\qquad
\mathrm{cwnd} = g_{\text{cwnd}}\cdot \mathrm{BDP}.
$$

Startup 阶段用较高增益（$g\approx 2/\ln 2\approx 2.89$，每 RTT 约翻倍）探测带宽，Drain 阶段排空队列，ProbeBW 周期性地以不同 pacing 增益探测带宽与睡眠，ProbeRTT 周期性把在途数据降到很小以刷新 $\widehat{T}_{\min}$。BBR 的优点是避免把随机丢包当拥塞、减少缓冲区膨胀（bufferbloat）；但模型假设与公平性仍是争议点：BBRv1 在浅缓冲、共享瓶颈与多流共存时被报告存在带宽分配不均、重传率上升等问题，BBRv2/BBRv3 等改进版继续调整丢包响应与公平性。**不要把 BBR 当作“无条件优于 CUBIC”**，部署时要看工作负载与竞争流。

### 4. HTTP 的演进：语义与传输的分离

HTTP/1.1 的核心是请求-响应语义：方法、目标 URI、状态码、首部、可选正文；支持持久连接（默认 keep-alive）与缓存语义（`Cache-Control`、`ETag`、`If-None-Match`、`Vary` 等）。流水线（pipelining）允许在等待响应时发送后续请求，但响应必须按序返回，前一个请求的慢响应会阻塞后面的响应；浏览器实际很少启用流水线，而是对同一源开多个连接（历史常见上限 6 条）。这带来两重成本：每个连接都有 TCP/TLS 握手与拥塞窗口，且同源并发受连接数限制。

**HTTP/2**（RFC 9113）把应用消息放入二进制帧，一条 TCP 连接上复用多条流。帧类型包括 `HEADERS`、`DATA`、`PRIORITY`（在新版规范中弃用/简化）、`RST_STREAM`、`SETTINGS`、`PUSH_PROMISE`、`PING`、`GOAWAY`、`WINDOW_UPDATE` 等；每个流有编号与状态机。头部压缩 HPACK 维护静态表与动态表，利用字段重复与 Huffman 编码降低首部开销；但动态表是**跨流共享、按顺序更新**的，头部块解码存在顺序依赖。流控由接收方通过 `WINDOW_UPDATE` 按流与按连接维护窗口。HTTP/2 解决了 HTTP/1.1 的应用层队头阻塞，却没有解决 TCP 层队头阻塞：所有流共享同一个 TCP 字节序列，任一分组丢失都会让后续所有流的字节在接收端等待重传。

**HTTP/3**（RFC 9114）把传输换成 QUIC。QUIC 在 UDP 上实现连接、流、可靠性、流控与拥塞控制，并把 TLS 1.3 集成进握手。每个 QUIC 流有独立的有序字节序列，丢包只影响包含该丢失数据的流（同一 QUIC 分组中复用的多个帧除外），从而在传输层消除跨流队头阻塞。QPACK 用独立流传输动态表更新，减少 HPACK 那种跨流顺序依赖，但需要流之间的同步与可能的阻塞控制。QUIC 支持连接 ID 与连接迁移（客户端 IP 变化时连接仍可继续），握手 1-RTT，恢复时可 0-RTT。代价是 UDP 在某些网络中被限速或阻断、需要回退到 TCP；用户态加密与处理也带来 CPU 成本，部署与可观测性比 TCP 复杂。

下面的图对比三条建立路径的首包往返预算。

<figure class="theory-figure">
<svg viewBox="0 0 760 250" role="img" aria-labelledby="hs-title hs-desc" xmlns="http://www.w3.org/2000/svg">
<title id="hs-title">TCP、TLS 1.3 与 QUIC 的连接建立 RTT 对比</title>
<desc id="hs-desc">第一条路径先进行 TCP 三次握手再执行 TLS 1.3 握手，共 2 个 RTT 后才能发送 HTTP 请求；第二条路径 QUIC 集成传输与 TLS 1.3，1 个 RTT 后即可发送 HTTP/3 请求；第三条路径会话恢复使用 0-RTT 早发数据，但早发数据可被重放。</desc>
<g font-family="sans-serif" font-size="13" fill="#152234">
<text x="24" y="34" font-weight="bold">新建连接（无缓存 DNS 之外的握手）</text>
<rect x="24" y="52" width="150" height="42" rx="6" fill="#dce9f5" stroke="#8aa0b3"/>
<text x="46" y="78">TCP 握手 1 RTT</text>
<rect x="174" y="52" width="170" height="42" rx="6" fill="#dce9f5" stroke="#8aa0b3"/>
<text x="192" y="78">TLS 1.3 握手 1 RTT</text>
<rect x="344" y="52" width="170" height="42" rx="6" fill="#057465" opacity="0.15" stroke="#057465"/>
<text x="366" y="78">HTTP 请求/响应</text>
<text x="540" y="78" fill="#586779">首字节前 2 RTT</text>
<rect x="24" y="122" width="320" height="42" rx="6" fill="#e3f2ee" stroke="#057465"/>
<text x="46" y="148">QUIC 握手（含 TLS 1.3）1 RTT</text>
<rect x="344" y="122" width="170" height="42" rx="6" fill="#057465" opacity="0.15" stroke="#057465"/>
<text x="366" y="148">HTTP/3 请求</text>
<text x="540" y="148" fill="#586779">新建连接 1 RTT</text>
<rect x="24" y="190" width="110" height="36" rx="6" fill="#f7efd8" stroke="#b08a2e"/>
<text x="38" y="213">0-RTT 早发数据</text>
<text x="150" y="213" fill="#586779">仅限幂等且服务端有反重放状态；可被重放</text>
</g>
</svg>
<figcaption>

图 1：新建连接时 TCP+TLS 1.3 需要 2 个 RTT 才可发送请求，QUIC/HTTP/3 集成握手后为 1 个 RTT；会话恢复的 0-RTT 可省去等待，但必须处理重放风险。此处不计 DNS 解析时间。

</figcaption>
</figure>

### 5. TLS 1.3 握手、证书链与前向保密

TLS 1.3 的完整握手可概括为：客户端发送 `ClientHello`（支持的版本、密码套件、签名算法、临时 DH 公钥 `key_share`、可选的 PSK）；服务端回复 `ServerHello`（选定的密码套件与 `key_share`），随后在派生出的握手密钥保护下发送 `EncryptedExtensions`、`Certificate`、`CertificateVerify`、`Finished`；客户端验证后发送 `Finished`，并可在此时发送应用数据。共享密钥由（EC）DHE 得到，经 HKDF 分阶段派生：

$$
\text{early secret} \rightarrow \text{handshake secret} \rightarrow \text{master secret}.
$$

`CertificateVerify` 用服务器长期私钥对握手记录哈希签名，证明其持有证书对应私钥；`Finished` 的消息认证码覆盖整个握手记录，以防中间人篡改。因为临时 DH 私钥在一次会话后销毁，长期私钥泄露无法解密历史流量，这就是前向保密。TLS 1.3 还移除了静态 RSA 密钥交换、压缩、重协商等易出错特性，只保留 AEAD 密码套件。

**证书链验证。** 客户端从服务器证书出发，按签发关系逐级验证到本地信任根：签名有效、有效期正确、用途约束正确、主体或 SAN 与目标主机名匹配、吊销状态可接受。任何一步失败都不应继续。证书链解决“公钥属于谁”，不解决“服务端行为可信”或“应用授权”；私有 CA、证书透明、mTLS（双向证书）是常见扩展。

**0-RTT 的重放风险。** 在恢复会话时，客户端用 PSK 派生早期密钥，在 `ClientHello` 中附带 `early_data`，无需等待服务器即可发送应用数据。这省了 1 个 RTT，却有两个安全代价：第一，早期密钥来自长期有效的 PSK，前向保密性弱于完整握手；第二，任何拿到该早发数据包的攻击者都可以重放它，TLS 本身无法区分原始发送与重放。RFC 8446 要求应用协议明确 0-RTT 的语义，服务端可使用单次票据、时间窗或状态缓存做反重放，但这些机制可能误拒正常重试，也无法在跨服务器部署时天然共享。工程原则是：**只对幂等且无副作用的请求启用 0-RTT**，或者直接在负载均衡层关闭 0-RTT 早发数据。

### 6. 流式接口、连接池、超时与重试

LLM 服务的输出是逐个 token 产生的，常见接口有三类。**SSE（Server-Sent Events）** 在 HTTP 响应上以 `text/event-stream` 持续发送事件，客户端用 `EventSource` 或手工解析器接收，支持自动重连与 `Last-Event-ID` 恢复游标，单向、文本、可穿过多数 HTTP 代理与 HTTP/2；Anthropic 等 LLM API 的事件流即采用 SSE（[Anthropic Streaming messages, 2025](source:anthropic-streaming-docs)）。**WebSocket** 通过 HTTP Upgrade 建立全双工帧连接，适合双向实时交互，但升级可能被代理阻断，且需要自行处理心跳、重连、背压与多路复用。**gRPC streaming** 基于 HTTP/2 流，支持一元、服务端流、客户端流和双向流，带 Protobuf 与 deadline；浏览器通常需要 gRPC-Web 代理。选择时应看方向性、消息类型、代理兼容性、恢复语义与生态，而不是只看吞吐。

**连接池**的目标是复用已建立的 TCP/TLS 连接，避免重复握手、慢启动与拥塞窗口清零。连接池需要限制每主机/全局连接数、空闲超时、健康检查、排队与取消；HTTP/2 下一条连接可承载多流，但 head-of-line 与流控共享仍会影响尾延迟，池化策略应从“每请求一连接”转为“每目的地少量长连接 + 并发流预算”。**超时**至少分连接超时、TLS 握手超时、请求/首字节超时、流空闲超时与总 deadline；超时应向调用链传播，避免上游已超时而下游继续消耗资源。**重试**只对可重试错误（连接建立失败、明确的 5xx、幂等请求的传输错误）执行；对可能已产生副作用的请求必须携带幂等键并在服务端去重。重试应使用指数退避加抖动，例如

$$
t_{\text{retry}} = \min\!\bigl(T_{\max},\; \text{base}\cdot 2^{k}\bigr)\cdot U(0,1),
$$

并设置总重试预算与熔断，避免故障时重试风暴。HTTP 的 `Retry-After`、状态码语义与缓存验证按 RFC 9110 处理。

## 算法流程与复杂度

### 可靠发送与 RTO 更新

下面伪代码展示简化的发送端计时器逻辑（忽略 SACK、窗口缩放与实现细节）。每次 ACK 只做常数次算术；每个报文段的排队与重传管理为 $O(\log n)$ 或 $O(1)$（按实现的数据结构）。

```text
输入: 新 RTT 样本 sample (毫秒), 当前 SRTT, RTTVAR
参数: α = 1/8, β = 1/4, K = 4, 最小 RTO RTO_min
输出: 更新后的 SRTT, RTTVAR, RTO

function update_rto(SRTT, RTTVAR, sample):
    if 首次样本:
        SRTT  ← sample
        RTTVAR ← sample / 2
    else:
        RTTVAR ← (1 - β) * RTTVAR + β * abs(SRTT - sample)
        SRTT   ← (1 - α) * SRTT + α * sample
    RTO ← max(RTO_min, SRTT + K * RTTVAR)
    return SRTT, RTTVAR, RTO

收到 ACK(ack_no):
    移除所有 seq < ack_no 的已确认段
    若存在未确认段: 重置重传计时器为当前 RTO
收到 3 个重复 ACK:
    立即重传最早未确认段并进入快速恢复
计时器超时:
    ssthresh ← max(2, inflight / 2)
    cwnd     ← 1 * MSS
    重传最早未确认段并重启慢启动
```

RTO 估计的时间复杂度为每个样本 $O(1)$，空间为 $O(1)$；连接状态本身需要维护未确认字节区间，典型为 $O(\text{inflight segments})$。CUBIC 每次拥塞避免更新也只涉及一次立方计算，$O(1)$；BBR 需要按窗口维护带宽与 RTT 采样（常用滑动窗口或分桶），空间与时间随采样窗口大小线性或近似常数。

### 握手与连接建立流程

建立一条 HTTPS 连接可写成：

```text
1. 解析域名: 查本地/递归 DNS 缓存, 未命中则递归查询 (典型 +0~1 RTT)
2. TCP: 三次握手 (1 RTT), 协商 MSS/窗口缩放/SACK/时间戳
3. TLS 1.3: ClientHello(key_share) -> ServerHello+Certificate+Finished (1 RTT)
4. 验证证书链与主机名; 校验 Finished; 派生应用流量密钥
5. 发送 HTTP 请求; 对 SSE/gRPC 流保持连接并处理背压
```

若使用 QUIC/HTTP/3，则第 2、3 步合并为一次 QUIC 握手（1 RTT，恢复可 0-RTT）；若复用已有连接，则第 1–4 步都省去，只承担请求-响应或流的 RTT。可见连接复用的收益不仅是省去握手字节，更是省去握手轮次并保留已学习的拥塞窗口。

## 手算示例：BDP、RTO、CUBIC 与握手预算

**例 1（带宽时延积与窗口）。** 链路速率 $R=100$ Mbps $=10^8$ bit/s，$\mathrm{RTT}=80$ ms $=0.08$ s。则

$$
\mathrm{BDP}=10^8\times 0.08 = 8\times 10^6\ \text{bit}=1{,}000{,}000\ \text{B}=1\ \text{MB}.
$$

若窗口只有 $W=64$ KiB $=65{,}536$ B，则最大吞吐为

$$
\frac{W}{\mathrm{RTT}}=\frac{65{,}536}{0.08}=819{,}200\ \text{B/s}\approx 6.55\ \text{Mbps},
$$

远低于 100 Mbps。把窗口提升到至少 1 MB 才能覆盖管道；实际还要扣除首部、ACK 延迟并考虑慢启动。对 LLM 流式响应，单条连接在长 RTT 下若被代理限制窗口或缓冲，首 token 与吞吐都会受损。

**例 2（RTO 更新）。** 初始 $\mathrm{SRTT}=100$ ms，$\mathrm{RTTVAR}=25$ ms；新样本 $\mathrm{RTT}=140$ ms，取 $\alpha=1/8$、$\beta=1/4$。按 RFC 6298 的顺序，先用旧 SRTT 更新偏差，再更新 SRTT：

$$
\mathrm{RTTVAR}=0.75\times25+0.25\times|100-140|=18.75+10=28.75\ \text{ms},
$$

$$
\mathrm{SRTT}=0.875\times100+0.125\times140=87.5+17.5=105\ \text{ms},
$$

$$
\mathrm{RTO}=105+4\times28.75=220\ \text{ms}.
$$

若 RTT 突然从 100 ms 跳到 400 ms，偏差项增大，RTO 会迅速抬升，避免过早重传造成重复；重传样本通常不用于更新 RTT（Karn 算法），否则会把重传后的往返时间误当作网络变慢。

**例 3（CUBIC 的 $K$ 与窗口）。** 取 $W_{\max}=100$ 个报文段，$\beta=0.7$，$C=0.4$，则

$$
K=\left(\frac{100\times(1-0.7)}{0.4}\right)^{1/3}=(75)^{1/3}\approx4.217\ \text{s}.
$$

事件后 $t=0$ 时窗口为 $W(0)=0.4\times(-4.217)^3+100=70$ 个报文段；$t=K$ 时为 100；$t=5$ s 时

$$
W(5)=0.4\times(5-4.217)^3+100\approx0.4\times0.480+100=100.19.
$$

即窗口在约 4.2 s 内回到丢包前水平，之后缓慢探测。若 RTT 为 100 ms，这相当于约 42 个 RTT 的恢复时间；因此 CUBIC 对长 RTT 路径更为友好，但在高丢包率下会频繁重置。

**例 4（握手与首字节预算）。** 假设 DNS 命中本地缓存（0 RTT），新建 TCP+TLS 1.3 连接需要 TCP 1 RTT + TLS 1 RTT = 2 RTT；若 RTT 为 80 ms，首字节前至少约 160 ms。若改用 QUIC/HTTP/3，新建连接 1 RTT 约 80 ms；若使用 0-RTT 会话恢复，可在第一个飞行发送请求，但必须满足幂等与反重放条件。若 DNS 未缓存再加约 1 个 RTT，则三种方案分别为 3、2、1（早发）个 RTT，这解释了为何边缘节点与连接预热对 LLM 首 token 延迟如此重要。

## 比较与权衡

### 协议版本对比

| 维度 | HTTP/1.1 | HTTP/2 | HTTP/3 |
| --- | --- | --- | --- |
| 传输承载 | TCP | TCP | QUIC（基于 UDP） |
| 连接复用 | 持久连接；同源多连接 | 单连接多流 | 单连接多流 |
| 应用层队头阻塞 | 有（流水线按序返回） | 缓解（流独立调度） | 消除跨流传输层阻塞 |
| 传输层队头阻塞 | TCP 层存在 | TCP 层仍存在 | 仅受影响流等待 |
| 头部编码 | 文本首部 | HPACK（动态表） | QPACK（动态表同步） |
| 连接建立 | TCP + TLS 分步 | 同左（通常 2 RTT） | 集成握手 1 RTT，恢复 0-RTT |
| 连接迁移 | 不支持 | 不支持 | 支持连接 ID 迁移 |
| 主要部署约束 | 简单、广泛 | 需代理/ALPN 支持 | UDP 可达性、CPU 与调试成本 |

### 拥塞控制对比

| 维度 | Reno（基线） | CUBIC | BBR |
| --- | --- | --- | --- |
| 拥塞信号 | 丢包/超时 | 丢包/超时 | 估计瓶颈带宽与最小 RTT |
| 窗口增长 | 每 RTT 加性增 | 时间三次函数，先快后慢 | pacing 与 cwnd 按 BDP 增益 |
| RTT 公平性 | 对长 RTT 不利 | 较好 | 依赖模型与竞争流，存在争议 |
| 随机丢包 | 易过度降速 | 仍受丢包影响 | 不直接视丢包为拥塞 |
| 队列占用 | 容易填满缓冲 | 依赖丢包时机 | 目标低队列，但模型失配时可能异常 |
| 主要风险 | 吞吐受限 | 高丢包下窗口骤降 | 公平性、重传与异构网络表现待调优 |

### 流式接口对比

| 接口 | 方向 | 典型消息 | 优势 | 主要限制 |
| --- | --- | --- | --- | --- |
| SSE | 服务端→客户端 | 文本事件流 | 简单、可自动重连、穿透 HTTP 生态 | 单向、文本、需处理代理缓冲与空闲超时 |
| WebSocket | 双向 | 二进制/文本帧 | 低延迟全双工、消息边界清晰 | 需自管心跳/重连/多路复用，升级可能被阻断 |
| gRPC streaming | 双向或单向 | Protobuf 消息流 | schema、deadline、流控、跨语言 | 需 HTTP/2，浏览器需代理，调试成本较高 |

## 成立条件、反例与常见误区

1. **“HTTP/2 多路复用消除了队头阻塞。”** 只消除了 HTTP/1.1 的应用层按序响应阻塞；所有流仍共享同一条 TCP 连接，丢包时 TCP 的按序交付会让所有流等待缺失字节。要消除跨流传输层阻塞，需要 HTTP/3/QUIC 的独立流，且同一 QUIC 分组中的多帧仍可能彼此牵连。
2. **“TCP 可靠，所以请求不会重复执行。”** TCP 保证的是单条连接内的字节有序可靠；若服务器已执行请求但响应丢失、连接被重置，客户端无法仅凭传输层判断结果，重试同一 POST 可能重复执行。可靠传输不等于 exactly-once 应用语义。
3. **“幂等方法可以无条件重试。”** PUT、DELETE 的幂等性是语义定义，前提是服务端行为符合规范且没有中间层副作用；若请求携带时间敏感参数、触发计费或审计事件，重复执行仍可能产生不同业务效果。POST 需要幂等键或服务端去重。
4. **“TLS 1.3 的 0-RTT 是免费加速。”** 0-RTT 早发数据可被重放，且不具备完整的前向保密；若用于非幂等操作，攻击者或网络故障可能造成重复写入。服务端反重放需要状态与时间假设，跨集群部署时还可能误拒合法重试。
5. **“TLS 加密后中间盒看不到任何字段。”** TLS 1.3 加密了证书与大部分握手，但 IP 地址、端口、流量大小与 DNS 查询（普通 DNS）仍可见，SNI 在未使用加密扩展时也可见；TLS 也不提供应用层认证授权，证书验证失败或私钥泄露时协议无法挽救错误的应用信任决策。
6. **“BBR 一定比 CUBIC 公平/快。”** BBRv1 的瓶颈带宽与最小 RTT 估计在共享瓶颈、ACK 压缩、浅缓冲与多流竞争下可能失准，已有测量报告其带宽分配与重传行为不理想；协议改进版与部署配置仍需按场景评估。把单次基准结论外推到所有网络是常见的经验错误。
7. **“DNS TTL 保证所有客户端同时切换。”** 递归解析器、操作系统缓存、应用缓存可能未严格遵守 TTL，切换期间新旧地址共存；长连接不会因 DNS 变化而自动迁移，需要重连策略与灰度。
8. **“QUIC 彻底没有队头阻塞或部署成本。”** QUIC 消除了跨流传输层阻塞，但单流内丢包仍需等待恢复；UDP 被中间盒丢弃、加密处理 CPU 开销、负载均衡器对 QUIC 的支持与可观测性都是实际约束。

## 前沿与开放问题

- **LLM 流式接口的标准化实践。** 2024–2026 年，主流 LLM API 以 SSE 承载 token 事件（[Anthropic Streaming messages, 2025](source:anthropic-streaming-docs)），事件协议强调增量事件、结束标记与错误事件；同时 Model Context Protocol 在 2025 年规范中用 JSON-RPC 承载工具调用与资源访问，并支持流式传输（[MCP Specification, 2025](source:mcp-spec)，官方规范）。开放问题包括：长连接的代理缓冲与空闲超时、流式工具调用的取消与幂等、SSE 重连后的游标恢复与重复事件去重。
- **数据中心高性能网络与 KV cache 传输。** 推理服务把 prefill 与 decode 分离，KV cache 需要跨节点传输或池化；Mooncake（[Qin et al., 2024](source:mooncake)，arXiv 预印本）提出以 KVCache 为中心的分离式架构，利用高速网络传输 KV 数据；RDMA/InfiniBand 提供内核旁路与低延迟传输能力（[NVIDIA RDMA Aware Programming Guide, 2025](source:rdma-docs)；[NVIDIA InfiniBand Networking, 2025](source:infiniband-page)，官方文档）。这些工作把传统 TCP/HTTP 之外的网络路径带入模型服务，开放问题包括：RDMA 的拥塞控制与多租户隔离、协议转换层的尾延迟、KV cache 压缩与传输的端到端校验。
- **传输协议的部署与安全边界。** HTTP/3/QUIC 的标准化已完成（RFC 9114, 2022），但实际部署仍受 UDP 可达性、负载均衡器与观测工具限制；TLS 1.3 的 0-RTT 反重放、加密握手中的元数据保护（如 SNI 加密）与后量子密钥交换带来的握手体积/延迟权衡，都是 2024 年以后网络与安全社区持续讨论的方向。本单元不对尚未在 sources.json 中列出的具体新标准作定论；读者应把它们作为开放问题跟踪。

## 自测与面试追问

1. **概念题：** 为什么 TCP 握手需要三次而不是两次？请从序列号同步与旧重复包角度回答。  
   *答案要点*：双方需确认各自初始序列号已被对方接收；两次时服务端无法确认客户端收到了自己的 `SYN-ACK`；三次可拒绝网络中滞留的旧 `SYN`，防止伪连接，并同步协商选项。
2. **推导/计算题：** 链路 1 Gbps、RTT 100 ms，窗口 512 KiB，理论最大吞吐是多少？要打满链路需要多大窗口？  
   *答案要点*：BDP $=10^9\times0.1/8=12.5$ MB；吞吐 $=512\times1024/0.1\approx5.24$ MB/s $\approx41.9$ Mbps，远低于 1 Gbps；需要至少 12.5 MB 窗口（忽略首部与协议开销）。
3. **机制题：** 为什么说 HTTP/2 仍有队头阻塞而 HTTP/3 能缓解？HPACK 的动态表在其中扮演什么角色？  
   *答案要点*：HTTP/2 多流共享一个 TCP 字节流，丢包导致 TCP 按序交付阻塞所有流；HTTP/3 用 QUIC 独立流，丢包只阻塞相关流（同分组多帧除外）。HPACK 动态表跨流共享且按序更新，头部块解码存在顺序依赖；QPACK 用独立流同步动态表以降低这种阻塞，但引入了同步等待。
4. **安全题：** TLS 1.3 如何提供前向保密？0-RTT 为什么危险，服务端可以采用哪些缓解措施？  
   *答案要点*：每次握手使用临时 (EC)DHE，长期私钥不参与会话密钥派生；0-RTT 使用 PSK 派生早期密钥，数据可被重放且缺乏完整前向保密。缓解：仅对幂等操作启用、单次票据/时间窗/IP 绑定等反重放状态、限制早发数据量，或在网关关闭 0-RTT。
5. **设计题：** 你要为一个流式 LLM API 设计客户端重试策略。哪些错误可以重试？如何避免重复生成与重试风暴？  
   *答案要点*：连接建立失败、明确的 5xx、幂等 GET 的传输错误可退避重试；POST 需幂等键或服务端去重，记录请求 ID 并查询状态；使用指数退避加抖动、总 deadline、重试预算与熔断；区分“未收到响应”与“服务端明确拒绝”；流式响应重连需游标（如 `Last-Event-ID`）与事件去重。

## 参考资料与覆盖检查

- James F. Kurose & Keith W. Ross, *Computer Networking: A Top-Down Approach*（8th ed., 2021）：分层、TCP、拥塞控制、DNS 与 HTTP 的系统讲解（[kurose-ross](source:kurose-ross)）。
- IETF RFC 9110, *HTTP Semantics*（2022）：HTTP 方法、幂等性、缓存与状态码语义（[rfc9110](source:rfc9110)）。
- IETF RFC 9113, *HTTP/2*（2022）：二进制帧、多路复用、HPACK 与流控（[rfc9113-http2](source:rfc9113-http2)）。
- IETF RFC 9114, *HTTP/3*（2022）：基于 QUIC 的流多路复用与低延迟连接建立（[rfc9114-http3](source:rfc9114-http3)）。
- IETF RFC 8446, *The Transport Layer Security (TLS) Protocol Version 1.3*（2018）：1-RTT 握手、前向保密与 0-RTT 重放风险（[rfc8446-tls13](source:rfc8446-tls13)）。
- Anthropic, *Streaming messages*（2025）：SSE 事件流在 LLM API 中的实际使用（[anthropic-streaming-docs](source:anthropic-streaming-docs)）。
- Model Context Protocol, *Specification 2025-11-25*（2025）：JSON-RPC 与流式工具调用语义（[mcp-spec](source:mcp-spec)）。

**覆盖检查。** 本单元对应知识要点：① OSI/TCP-IP 分层、封装与 DNS/NAT——见“严格定义”和“机制推导 1”；② TCP 三次握手、重传与 CUBIC/BBR——见“机制推导 2、3”及手算例 1–3；③ HTTP/1.1 语义、HTTP/2 多路复用与 HTTP/3/QUIC——见“机制推导 4”、SVG 图 1 与协议对比表；④ TLS 1.3 握手、证书链、前向保密与 0-RTT——见“机制推导 5”与安全反例；⑤ 连接池、超时/重试与 SSE/WebSocket/gRPC 流式接口——见“机制推导 6”和流式接口表。与相邻单元的边界：本单元只讲网络与 Web 传输协议；[关系模型、索引与事务](unit:fnd.eng.networks.db-index-tx) 负责数据库内部语义，[存储布局、WAL 与缓存](unit:fnd.eng.networks.storage-wal-cache) 负责本地持久化，[RPC、消息队列与对象存储](unit:fnd.eng.networks.rpc-messaging) 负责应用层接口契约与投递语义，[复制、共识与容错](unit:fnd.eng.networks.replication-consensus) 负责多副本一致性。跨层计算可继续阅读 [集合通信与重叠](unit:sys.train.communication.collectives) 与 [推理引擎架构](topic:sys.inf.engine)。

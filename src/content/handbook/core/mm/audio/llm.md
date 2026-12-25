---
uid: core.mm.audio.llm
kind: unit
title: 音频语言模型与统一理解
description: 解析音频编码器接入 LLM 的 soft prompt、多任务音频指令数据与 AudioPaLM 共享词表，核算 audio token 长度、注意力与推理成本。
order: 3
reviewed: "2026-12-24"
status: published
---

## 问题动机与学习目标
传统 ASR/分类/翻译流水线在中间文本截断声学信息,难以用统一指令覆盖语音/音乐/环境声;矛盾是波形连续高带宽,LLM 接口为离散 token 与文本语义空间。两条路线:连续 soft prompt(Qwen-Audio: encoder→重采样/投影→LLM 前缀)与共享词表(AudioPaLM: 文本/音频 token 同表自回归)。学完应能:(1)写出 soft prompt 接口并核对帧率/维度/掩码;(2)推导码率、下采样长度、注意力/KV 成本并手算;(3)比较级联/适配器/共享词表;(4)解释多任务指令数据、分层标签与采样权重;(5)识别失效条件、评测边界与安全风险。

## 先修与直觉
先修:[Transformer 块](topic:core.arch.block)、[深度学习架构基础](topic:fnd.dl.architecture);背景:[Whisper 与大规模弱监督语音识别](unit:core.mm.audio.asr)、[神经音频编解码与语音生成](unit:core.mm.audio.codec);所属:[语音与音频模型](topic:core.mm.audio)。直觉:LLM 是只读文字的脑,encoder 是耳,projector 把听觉信号译成可读前缀;AudioPaLM 把音频音节与文字放进同一词典,next-token 预测既可听也可说。边界:接口形状不保证语义对齐;下采样丢失细粒度信息,共享词表也不缩短序列。

## 严格定义、符号与假设
给定 $f_s=16$kHz、时长 $\tau$ 秒波形 $x\in\mathbb{R}^{L}$,$L=f_s\tau$。log-mel $M\in\mathbb{R}^{T_m\times F}$,帧移 $h$ms:$T_m=\lceil1000\tau/h\rceil$。encoder $H=E_\theta(M)\in\mathbb{R}^{T_e\times d_e}$,步长 $s$:$T_e=T_m/s$。projector $S=P_\phi(H)\in\mathbb{R}^{N\times d}$,$N=\lceil T_e/r\rceil$。文本嵌入 $E_{\text{tok}}\in\mathbb{R}^{V_T\times d}$。AudioPaLM:文本词表 $V_T$;codec 帧率 $f_c$、$K$ 码本、每本 $V_c$,$V_A=KV_c$,共享词表 $V=V_T\sqcup V_A$。假设:单段在上下文内,超长分块;soft prompt 默认因果掩码;固定码率为示例;基准提升仅为特定数据/规模/评测下的经验结果。

## 推导与机制
### 接口、重采样与投影
时间合并加投影:
$$
s_i=\mathrm{Norm}\left(\left(\frac1r\sum_{j=1}^{r}h_{(i-1)r+j}\right)W+b\right),\quad W\in\mathbb{R}^{d_e\times d}.
$$
输入序列:
$$
X=[E_{\text{tok}}(u_1),\ldots,E_{\text{tok}}(u_{L_p});\,S;\,E_{\text{tok}}(q_1),\ldots,E_{\text{tok}}(q_{L_q})]\in\mathbb{R}^{(L_p+N+L_q)\times d}.
$$
$S$ 是连续前缀,文本 query 经因果注意力读取音频前缀。不能直接拼接因维度、帧率、分布不匹配;冻结 encoder 省算力,联合训练提升适配但成本高。

### 序列长度、码率与注意力成本
$$
R_A=f_cK,\qquad B_A=f_cK\log_2V_c,\qquad T_{\rm raw}=f_cK\tau,\qquad N=\lceil f_e\tau/r\rceil,\qquad \rho=\frac{T_{\rm raw}}{N}\approx\frac{f_cKr}{f_e}.
$$
示例 $f_c=50$Hz,$K=8$,$V_c=1024$,$\tau=30$s: $R_A=400$tok/s,$B_A=4$kbps,$T_{\rm raw}=12000$;$f_e=50$Hz,$r=4\Rightarrow N=375$,压缩 32 倍;文本约 5tok/s(30s≈150token),音频密度约文本 80 倍。每层注意力 score 条目 $S^2$;KV 显存:
$$
\mathrm{KVbytes}=2L_{\rm layer}db_{\rm bytes}S.
$$
共享词表输出投影 $d\lvert V\rvert$ 每位置,语音生成按 audio token 率累积成本。若 $S_{\rm raw}/S=12150/525=23.14$,则注意力 score 条目降为 $1/535.6$,KV 降为 $1/23.14$;压缩长度同时降低二次与一次成本。

### AudioPaLM 共享词表自回归
拼接文本/音频 token:$z=(z_1,\ldots,z_T)$,$z_t\in V$,$p_\theta(z)=\prod_t p_\theta(z_t\mid z_{<t})$:
$$
p_\theta(z_t=v\mid z_{<t})=\frac{\exp(o_{t,v})}{\sum_{u\in V}\exp(o_{t,u})},\quad o_t=W_oh_t.
$$
条件损失:
$$
\mathcal{L}=-\mathbb{E}\sum_{t=1}^{\lvert y\rvert}\log p_\theta(y_t\mid x,y_{<t}).
$$
$x$ 可含文本与音频 token,$y$ 可为文本或音频 token,同一目标覆盖语音翻译与语音对话;音频 ID 可用 $\mathrm{offset}+kV_c+q$。共享词表统一输出空间但不压缩序列,还增大词表与输出头。

### 多任务音频指令与分层标签
指令样本=音频占位符+文本指令+目标;层级标签标注音频类型(语音/音乐/环境声/混合)、任务、语言,使一个模型按指令切换任务。混合损失:
$$
\mathcal{L}_{\rm multi}=\sum_{k=1}^{K_t}\lambda_k\mathcal{L}_k,\quad \lambda_k\ge0,\ \sum_k\lambda_k=1.
$$
loss 加权≠采样加权;应按目标配额重采样、去重、隔离评测集防污染。多轮对话提升上下文跟随,但拉长序列并增加过拟合与负迁移。Qwen-Audio 报告多类音频任务与多轮对话;AudioPaLM 报告共享词表的语音翻译与语音对话。

音频指令数据类别:
|类别|数据/任务|作用|风险|
|---|---|---|---|
|语音 Speech|ASR, translation, emotion|semantic and multilingual alignment|label noise, speaker bias|
|音乐 Music|caption, tagging, QA|rhythm/timbre understanding|copyright, long context|
|环境声 Environment|event classification, QA|robust acoustic scenes|rare events, domain shift|
|多轮 Multi-turn|contextual audio QA|instruction following|longer context, leakage|

## 算法与复杂度
```text
ALGORITHM AudioLLM(x, instr, E, P, LLM)
Input: waveform x (duration τ), instruction instr, encoder E, projector P, LLM
Output: answer tokens y
M <- LogMel(x, sr=16k, n_mels=80, hop=10ms)   # T_m≈100τ
H <- E(M)                                    # T_e=T_m/s
S <- P(H)                                    # N=ceil(T_e/r), N×d
U <- Tokenize(instr)                         # length L_p
X <- [Embed(U); S]                           # soft prompt prefix
repeat:
  h <- LLM(X, KV_cache)                      # causal attention
  y <- y + Sample(Softmax(W_out h[-1]))
until EOS or length limit
return y
```
复杂度:LogMel $O(T_mF\log F)$;encoder $O(L_E(T_e^2d_e+T_ed_e^2))$;projection $O(T_ed_ed)$;LLM prefill $O(L_{\rm LM}(S^2d+Sd^2))$;decode 每 token $O(L_{\rm LM}(Sd+d^2)+d\lvert V\rvert)$。数值注意:padding mask、bf16、log-mel 归一化、长音频重叠分块、projector 初始化与学习率、audio token 词表偏移;prefill 可缓存音频前缀 KV 供多轮复用,批处理按最长样本 padding 但成本应按各样本 $S_i$ 计。

## 手算示例
例1(对齐/注意力/KV):30s,16kHz→$L=480000$;10ms 帧移→$T_m=3000$,F=80;步长 2→$T_e=1500$,$d_e=1024$;$r=4\Rightarrow N=375$,$d=4096$;线性投影 $1024\times4096+4096=4{,}198{,}400$ 参数。150 文本 token→$S=525$;未压缩 $50\times8\times30=12000$,$S_{\rm raw}=12150$;score 条目比 $(12150/525)^2\approx535.6$。KV 每 token 每层 $2\times4096\times2=16$KiB,32 层=512KiB/token;$S=525$:262.5MiB,$S_{\rm raw}=12150$:5.93GiB。

例2(混合/共享词表):样本 $(10^6,10^5,5\times10^4,2\times10^4)$,总 1.17M,自然占比 $(0.8547,0.0855,0.0427,0.0171)$;目标 $\lambda=(0.40,0.25,0.20,0.15)$,重采样 $w_k=\lambda_k/p_k\approx(0.468,2.925,4.680,8.775)$。$V_T=32000,K=8,V_c=1024\Rightarrow V_A=8192,\lvert V\rvert=40192$;输出头 $4096\times40192=164{,}626{,}432$ 参数;正确概率 0.8 时 CE $0.223$,0.25 时 $1.386$。

## 变体、比较与权衡
路线与压缩手段对照:
|路线|接口|输出|优点|代价|场景|
|---|---|---|---|---|---|
|级联|ASR/分类→LLM|文本|成熟可解释|误差累积,丢声学信息|转写问答|
|连续适配器|encoder→投影→soft prompt|文本|保留声学细节,无需音频词表|需对齐训练,长音频压缩|音频理解/描述|
|共享词表|codec+text 同表|文本/语音|统一听说,跨模态迁移|序列长,词表与输出头大|语音翻译/对话|

|手段|N 变化|风险|成本|适用|
|---|---|---|---|---|
|时间池化 r|N↓r|事件边界模糊|低|语音长音频|
|线性/MLP 投影|不变|信息瓶颈|低|基线|
|Resampler/Q-Former|固定 M|细节丢失|中|长音频|
|语义 token/码本合并|速率↓|副语言丢失|高|理解/翻译|
|分块+检索|有效上下文↓|跨块不一致|中高|会议/播客|

选择依据:任务保真需求、延迟预算、是否有对齐数据;短音频不要盲目压缩。

## 成立条件、反例、误区与局限
误区与反例:(1)编码器直连 LLM 即可:维度/帧率/分布不匹配,需 projector 与训练;冻结 encoder 可能欠适配。(2)共享词表更省 token:只统一词表,不缩短序列;1s 音频可达 400token,文本约 5token,注意力仍二次增长。(3)码率越高理解越好:声学细节增冗余与长度;语义任务偏好语义 token,TTS/克隆需声学 token,须任务匹配。(4)数据越多越均匀越好:被 ASR 淹没,小任务过采样致负迁移、标注噪声与基准污染;需去重、源采样与独立测试。(5)音频 LLM 取代 ASR/TTS/分离/时间戳:精确转写、时间戳、说话人分离、长音频与低延迟流式仍受限,级联更可控;Qwen-Audio/AudioPaLM 多为技术报告/预印本,结论需独立复现。失效条件:域外口音/噪声/音乐、低资源语言、超上下文截断、下采样丢失事件边界、音频提示注入、隐私与版权(声纹/音乐)。

## 前沿与开放问题
2023:[Qwen-Audio](source:qwenaudio-2023)与 [AudioPaLM](source:audiopalm-2023) 确立两条路线(技术报告/预印本,非同行评议;结果依赖其数据与设置)。2024+:[Moshi](source:moshi-2024) 将语音-文本共享建模推进到流式全双工,报告语义-声学双流与文本前缀;[Qwen2.5-Omni](source:qwen25omni-2025) 扩展端到端多模态输入与流式语音输出。开放问题:语义/声学 token 层次与压缩、长时多说话人音频、任意到任意生成、实时首包延迟、数据许可与隐私、对抗/提示注入、音频推理与幻觉评测、低资源可复现性。

## 自测与面试追问
自测(非企业真题):1)为何需要 projector?答:对齐维度/帧率/分布,学习跨模态映射,soft prompt 供注意力读取。2)30s,16kHz,10ms 帧移,encoder 步长 2,r=4,150 文本 token:求 $T_m,T_e,N,S$ 及与 50Hz×8 码本未压缩的 score 比与 KV(32 层,d=4096,bf16)。答:3000,1500,375,525;$S_{\rm raw}=12150$,score 比 535.6,KV 262.5MiB vs 5.93GiB。3)写 AudioPaLM 损失并算 $V_T=32000,K=8,V_c=1024,d=4096$ 输出头参数;为何共享词表不省长度?答:见式;$\lvert V\rvert=40192$,164.6M;码率不变。4)1 小时会议摘要,8k 上下文如何设计?提示:级联或适配器+分块+说话人分离,分层压缩,评 WER/摘要/时延。5)设计多任务音频指令集:覆盖语音/音乐/环境/多轮,按 $w_k=\lambda_k/p_k$ 重采样,去重脱敏并留独立测试。

## 参考资料与覆盖检查
参考:[Qwen-Audio: Advancing Universal Audio Understanding via Unified Large-Scale Audio-Language Models](source:qwenaudio-2023)(2023,技术报告/预印本);[AudioPaLM: A Large Language Model That Can Speak and Listen](source:audiopalm-2023)(2023,预印本);[Moshi: a speech-text foundation model for real-time dialogue](source:moshi-2024)(2024,技术报告/预印本);[Qwen2.5-Omni Technical Report](source:qwen25omni-2025)(2025,技术报告)。覆盖检查:覆盖(1)encoder→重采样/投影→soft prompt 接入 LLM;(2)语音/音乐/环境声/多轮指令数据与分层标签、混合权重;(3)AudioPaLM 共享词表拼接文本/音频 token 做翻译与对话;(4)audio token 长度、码率、注意力/KV 成本与压缩分层表示。边界:弱监督 ASR 见 [ASR 单元](unit:core.mm.audio.asr),codec/AudioLM/VALL-E/Voicebox/CosyVoice 见 [codec 单元](unit:core.mm.audio.codec),全双工流式延迟见 [realtime 单元](unit:core.mm.audio.realtime)。复核:2026-12-24。

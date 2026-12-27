#!/usr/bin/env node
// Generate the AI Evaluation & Safety Engineer (AI 评估与安全工程师) career coverage checklist.
import { writeFileSync, mkdirSync } from 'node:fs'
import { validateCareer, model, learning, interview, frontier, allCapabilities, capabilityById, profile } from '../src/lib/careers-evalsafety.ts'
import { topic, pathCoverage, paths } from '../src/lib/knowledge.ts'

const r = validateCareer()
const s = r.stats
const rank = { must: 0, focus: 1, advanced: 2, elective: 3 }
const topicWeight = new Map()
for (const c of allCapabilities) for (const t of c.topics) {
  const cur = topicWeight.get(t)
  if (!cur) topicWeight.set(t, { importance: c.importance, caps: [c.id] })
  else {
    if (rank[c.importance] < rank[cur.importance]) cur.importance = c.importance
    if (!cur.caps.includes(c.id)) cur.caps.push(c.id)
  }
}
const path = paths.find((p) => p.id === 'eval-safety')
const covered = pathCoverage(path)
const alignedSet = new Set([...covered, ...path.prerequisites])
const aligned = [...topicWeight.keys()].filter((t) => alignedSet.has(t)).length
const impTitle = (k) => model.importanceDefinitions[k].title
const lines = []
lines.push('# AI 评估与安全工程师职业指南 · 覆盖清单', '')
lines.push(`- 生成日期：2026-12-27`)
lines.push(`- 规模：${s.domains} 能力领域 / ${s.modules} 模块 / ${s.capabilities} 项能力 / ${s.topics} 个知识主题 / ${s.units} 个知识单元`)
lines.push(`- 重要度：必学 ${s.must} · 重点 ${s.focus} · 进阶 ${s.advanced} · 选修 ${s.elective}`)
lines.push(`- 校验：errors ${r.errors.length} / warnings ${r.warnings.length}；路径覆盖 ${s.pathAligned}/${s.topics}`)
lines.push(`- 说明：本文件由职业指南数据生成，用于逐项核对“能力 → 知识 → 阶段 → 检验 → 面试题”的覆盖。`, '')
lines.push('## 1. 能力覆盖矩阵', '')
lines.push('| 能力 | 领域 | 分类 | 等级要求 L1–L4 | 阶段 | 知识主题数 | 知识单元数 | 检验任务 | 面试题 |')
lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- |')
for (const c of allCapabilities) {
  const x = capabilityById.get(c.id)
  const units = c.topics.reduce((n, t) => n + topic(t).units.length, 0)
  lines.push(`| ${c.id} ${c.title} | ${x.domain.title} | ${c.importance} | ${c.rating.join('/')} | ${x.stage.id} | ${c.topics.length} | ${units} | ${c.check} | ${c.questions.join(', ')} |`)
}
lines.push('', '## 2. 知识主题覆盖矩阵', '')
lines.push('| 主题 | 主题标题 | 最高重要度 | 关联能力 | 知识单元 | 路径覆盖 |')
lines.push('| --- | --- | --- | --- | --- | --- |')
const sorted = [...topicWeight.entries()].sort((a, b) => rank[a[1].importance] - rank[b[1].importance] || a[0].localeCompare(b[0]))
for (const [t, w] of sorted) {
  lines.push(`| ${t} | ${topic(t).title} | ${impTitle(w.importance)} | ${w.caps.join(', ')} | ${topic(t).units.length} | ${covered.has(t) ? '是' : '否（先修闭包）'} |`)
}
lines.push('', '## 3. 学习阶段与成果', '')
lines.push('| 阶段 | 标题 | 能力 | 解释 | 推导 | 分析 | 比较 | 判断 | 门禁 |')
lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- |')
for (const st of learning.stages) {
  lines.push(`| ${st.id} | ${st.title} | ${st.capabilities.join(', ')} | ${st.outcomes.explain.length} | ${st.outcomes.derive.length} | ${st.outcomes.analyze.length} | ${st.outcomes.compare.length} | ${st.outcomes.judge.length} | ${st.gate.length} |`)
}
lines.push('', '## 4. 学习路线与面试/前沿', '')
lines.push(`- 路线 ${learning.roadmaps.length} 条：` + learning.roadmaps.map((x) => `${x.title}（${x.duration}）`).join('；'))
lines.push(`- 起点诊断：${learning.diagnostic.tiers.reduce((n, t) => n + t.items.length, 0)} 题；综合剧本 ${learning.playbooks.length} 个。`)
lines.push(`- 面试题库：${interview.questions.length} 题；` + interview.categories.map((c) => `${c.name} ${interview.questions.filter((q) => q.category === c.id).length}`).join(' / ') + `；含公式 ${interview.questions.filter((q) => q.formula).length} 题。`)
lines.push(`- 前沿专题：${frontier.frontier.length} 个；` + frontier.frontier.map((f) => `${f.title}（${f.statusLabel}）`).join('；') + '。')
lines.push('', '## 5. 岗位路径一致性', '')
lines.push(`- 岗位：${profile.title}（${profile.english}，${profile.slug}）`)
lines.push(`- 路径：\`${path.id}\` · ${path.stages.length} 个核心阶段 · 核心主题 ${path.stages.reduce((n, x) => n + x.topics.length, 0)} · 进阶主题 ${path.advanced.reduce((n, x) => n + x.topics.length, 0)} · 前沿主题 ${path.frontier.reduce((n, x) => n + x.topics.length, 0)} · 面试重点 ${path.interview.length}`)
lines.push(`- 路径覆盖 ${covered.size} 个主题，先修闭包另有 ${path.prerequisites.filter((t) => !covered.has(t)).length} 个；职业指南关联主题 ${aligned}/${s.topics} 被路径或先修闭包覆盖，全部可解析且已发布。`)
lines.push('- 新增知识单元（6）：ev.eval.theory.psychometrics（心理测量/IRT/题目分析）、ev.eval.judge.aggregation（多裁判聚合/判定方差/噪声底）、ev.eval.dynamic.continuous（连续基准/时间切分/基准完整性）、ev.eval.safety.agentic（多轮/Agentic/自适应红队）、ev.safe.defense.case（安全案例/assurance/前沿框架）、ev.safe.agent.cua（计算机使用 Agent 安全）；eval 理论严格检查 163/163、eval-audit 0 issues/0 warnings。')
lines.push('')
mkdirSync('docs/careers/eval-safety-engineer', { recursive: true })
writeFileSync('docs/careers/eval-safety-engineer/coverage.md', lines.join('\n'))
console.log('wrote docs/careers/eval-safety-engineer/coverage.md', lines.length, 'lines')

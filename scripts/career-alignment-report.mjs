#!/usr/bin/env node
// Validate the Alignment & Interpretability Researcher (对齐与可解释性研究员) career guide against the knowledge graph.
import { writeFileSync, mkdirSync } from 'node:fs'
import { validateCareer, profile, model, learning, interview, frontier, capabilityById, questionById, stageById } from '../src/lib/careers-alignment.ts'

const args = new Set(process.argv.slice(2))
const report = validateCareer()
const summary = {
  generatedAt: '2026-12-27',
  role: profile.slug,
  title: profile.title,
  valid: report.errors.length === 0,
  errors: report.errors,
  warnings: report.warnings,
  stats: report.stats,
  coverage: report.coverage,
  levels: model.levels.map((l) => ({ id: l.id, name: l.name, alias: l.alias })),
  domains: model.domains.map((d) => ({
    id: d.id,
    title: d.title,
    modules: d.modules.length,
    capabilities: d.modules.reduce((n, m) => n + m.capabilities.length, 0),
    topics: [...new Set(d.modules.flatMap((m) => m.capabilities.flatMap((c) => c.topics)))].length,
  })),
  capabilities: [...new Set(model.domains.flatMap((d) => d.modules.flatMap((m) => m.capabilities)))].map((c) => ({
    id: c.id,
    title: c.title,
    importance: c.importance,
    rating: c.rating,
    stage: capabilityById.get(c.id)?.stage?.id,
    topics: c.topics.length,
    questions: c.questions,
    check: c.check,
  })),
  stages: learning.stages.map((s) => ({
    id: s.id,
    title: s.title,
    capabilities: s.capabilities,
    gates: s.gate.length,
    outcomeKinds: Object.keys(s.outcomes),
  })),
  roadmaps: learning.roadmaps.map((r) => ({ id: r.id, title: r.title, duration: r.duration, stages: r.stages.map((s) => s.stage) })),
  interview: {
    total: interview.questions.length,
    categories: interview.categories.map((c) => ({ id: c.id, name: c.name, count: interview.questions.filter((q) => q.category === c.id).length })),
    formulas: interview.questions.filter((q) => q.formula).length,
    derivations: interview.questions.filter((q) => q.category === 'D').length,
    ids: interview.questions.map((q) => q.id),
  },
  frontier: frontier.frontier.map((f) => ({ id: f.id, title: f.title, status: f.status, evidence: f.evidence.length, openQuestions: f.openQuestions.length })),
  danglingCapabilityQuestions: [...new Set(model.domains.flatMap((d) => d.modules.flatMap((m) => m.capabilities.flatMap((c) => c.questions))))].filter((id) => !questionById.has(id)),
  unreferencedStages: learning.stages.filter((s) => !s.id || !stageById.has(s.id)).map((s) => s.id),
}

console.log(`Career guide: ${summary.title}`)
console.log(`capabilities=${summary.stats.capabilities} topics=${summary.stats.topics} units=${summary.stats.units} questions=${summary.stats.questions} roadmaps=${summary.stats.roadmaps} frontier=${summary.stats.frontier}`)
console.log(`errors=${report.errors.length} warnings=${report.warnings.length}`)
for (const e of report.errors) console.error('ERROR', e)
for (const w of report.warnings) console.warn('WARN', w)
if (args.has('--write')) {
  mkdirSync('output', { recursive: true })
  writeFileSync('output/career-alignment-report.json', JSON.stringify(summary, null, 2) + '\n')
  console.log('wrote output/career-alignment-report.json')
}
if (args.has('--strict') && (report.errors.length || report.warnings.length || summary.danglingCapabilityQuestions.length)) process.exit(1)
if (report.errors.length) process.exit(1)

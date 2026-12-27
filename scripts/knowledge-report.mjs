import { writeFileSync, mkdirSync } from 'node:fs'
import {
  validateKnowledge, knowledgeStats, domains, storylines, paths, sources, allTopics,
  pathCoverage, pathPrerequisites,
} from '../src/lib/knowledge.ts'

const { errors, warn } = validateKnowledge()
const stats = knowledgeStats()
const required = ['pretraining', 'data', 'posttraining', 'rl', 'researcher', 'multimodal', 'ai-infra', 'inference', 'rag-search', 'llm-app', 'agent-app', 'agent-harness', 'agent-infra', 'eval-safety', 'alignment-research']
const covered = new Set()
for (const p of paths) for (const id of pathCoverage(p)) covered.add(id)
const reachable = new Set()
for (const p of paths) {
  for (const id of p.stages.flatMap((s) => s.topics)) reachable.add(id)
  for (const id of pathPrerequisites(p)) reachable.add(id)
}
const report = {
  generatedAt: new Date().toISOString().slice(0, 10),
  stats,
  errors,
  warnings: warn,
  requiredPathsPresent: required.every((id) => paths.some((p) => p.id === id)),
  domains: domains.map((d) => ({
    id: d.id, title: d.title, branches: d.branches.length,
    topics: d.branches.reduce((n, b) => n + b.topics.length, 0),
    units: d.branches.reduce((n, b) => n + b.topics.reduce((m, t) => m + t.units.length, 0), 0),
    storylines: storylines.filter((s) => s.domain === d.id).length,
  })),
  pathCoverage: {
    covered: covered.size,
    total: allTopics.length,
    uncovered: allTopics.filter((t) => !covered.has(t.id)).map((t) => t.id),
    reachableWithPrereqs: reachable.size,
  },
  sourcesByType: Object.fromEntries([...new Set(sources.map((s) => s.type))].map((t) => [t, sources.filter((s) => s.type === t).length])),
  verifiedSources: sources.filter((s) => s.verified).length,
  paths: paths.map((p) => ({
    id: p.id, title: p.title, stages: p.stages.length,
    core: p.stages.reduce((n, s) => n + s.topics.length, 0),
    advanced: p.advanced.reduce((n, g) => n + g.topics.length, 0),
    frontier: p.frontier.reduce((n, g) => n + g.topics.length, 0),
    prerequisites: p.prerequisites.length,
    interview: p.interview.length,
  })),
}
mkdirSync('output', { recursive: true })
writeFileSync('output/knowledge-report.json', JSON.stringify(report, null, 2) + '\n')
console.log(JSON.stringify({ stats, errors: errors.length, warnings: warn.length, requiredPathsPresent: report.requiredPathsPresent }, null, 2))
if (errors.length) {
  console.error(errors.slice(0, 80).join('\n'))
  process.exit(1)
}

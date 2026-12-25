#!/usr/bin/env node
// Run the structural report for the agents domain and print only one topic's problems,
// including unresolved internal knowledge links, unknown source ids and formatting bans.
// Usage: node scripts/check-agents-topic.mjs agt.harness.tools
import { readFileSync, readdirSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const topic = process.argv[2]
if (!topic) { console.error('usage: node scripts/check-agents-topic.mjs <topic-id>'); process.exit(2) }
execFileSync('node', ['scripts/theory-report.mjs', '--domain', 'agents'], { stdio: 'pipe' })
const report = JSON.parse(readFileSync('output/agents-theory-report.json', 'utf8'))
const mine = report.analyses.filter((a) => a.uid === topic || a.uid.startsWith(topic + '.'))

// Build id universes (mirrors agents-audit.mjs / rehype-theory-links.mjs).
const domainFiles = readdirSync('src/data/knowledge/domains').filter((f) => f.endsWith('.json'))
const topics = new Set(), units = new Set(), branches = new Set()
for (const file of domainFiles) {
  const d = JSON.parse(readFileSync('src/data/knowledge/domains/' + file, 'utf8'))
  for (const b of d.branches) {
    branches.add(b.id)
    for (const t of b.topics) {
      topics.add(t.id)
      for (const u of t.units) units.add(u.id)
    }
  }
}
const sources = new Set(JSON.parse(readFileSync('src/data/knowledge/sources.json', 'utf8')).map((s) => s.id))
const stories = new Set(JSON.parse(readFileSync('src/data/knowledge/storylines.json', 'utf8')).flatMap((s) => [s.id, s.id.replace(/^story\./, '')]))
const paths = new Set(JSON.parse(readFileSync('src/data/knowledge/paths.json', 'utf8')).paths.map((p) => p.id))

const probs = [
  ...report.problems.filter((p) => p.uid === topic || p.uid.startsWith(topic + '.')),
  ...(report.missingEntries || []).filter((m) => m.uid === topic || m.uid.startsWith(topic + '.')).map((m) => ({ uid: m.uid, problem: 'missing file' })),
]
const linkProblems = []
for (const a of mine) {
  const text = readFileSync(a.file, 'utf8')
  const body = text.startsWith('---') ? text.slice(text.indexOf('\n---', 3) + 4).replace(/^\n/, '') : text
  if (/^#\s+/m.test(body.replace(/```[\s\S]*?```/g, ''))) linkProblems.push({ uid: a.uid, problem: 'H1 found in body' })
  if (/^#{2,3}\s+.*\$/m.test(body)) linkProblems.push({ uid: a.uid, problem: 'heading contains math' })
  if (/待建设|待补充|TODO|TBD|此处展开|此处省略/.test(body)) linkProblems.push({ uid: a.uid, problem: 'placeholder text' })
  if (a.kind === 'unit' && !/(预印本|同行评议|技术报告|会议|NeurIPS|ICML|ICLR|ACL|EMNLP|MLSys|arXiv)/.test(body)) linkProblems.push({ uid: a.uid, problem: 'no evidence-type marker' })
  if (/<figcaption>[^\n]*(?:\$|`|\]\()/.test(body)) linkProblems.push({ uid: a.uid, problem: 'figcaption contains markdown/math' })
  for (const line of body.split('\n')) {
    if (/^\s*\|/.test(line) && [...line.matchAll(/\$(?!\$)([^$\n]+)\$(?!\$)/g)].some((m) => m[1].includes('|')))
      { linkProblems.push({ uid: a.uid, problem: 'table math contains raw pipe' }); break }
  }
  const links = [...body.matchAll(/\]\(((?:topic|unit|branch|source|story|path):[^)]+)\)/g)].map((m) => m[1])
  for (const raw of links) {
    const [scheme, rest] = raw.split(':')
    const [id] = rest.split('#')
    const ok =
      (scheme === 'topic' && topics.has(id)) ||
      (scheme === 'unit' && units.has(id)) ||
      (scheme === 'branch' && (branches.has(id) || ['foundations', 'core', 'systems', 'apps', 'agents', 'eval'].includes(id))) ||
      (scheme === 'source' && sources.has(id)) ||
      (scheme === 'story' && (stories.has(id) || stories.has('story.' + id))) ||
      (scheme === 'path' && paths.has(id))
    if (!ok) linkProblems.push({ uid: a.uid, problem: 'unresolved link ' + raw })
  }
}
const allProbs = [...probs, ...linkProblems]
console.log(JSON.stringify({
  topic,
  files: mine.map((a) => ({ uid: a.uid, chars: a.chars, cjk: a.cjk, formulas: a.formulas, tables: a.tables, codeBlocks: a.codeBlocks, sourceLinks: a.sourceLinks, internalLinks: a.internalLinks, problems: a.problems })),
  problems: allProbs,
  count: allProbs.length,
}, null, 2))
if (allProbs.length) process.exit(1)

#!/usr/bin/env node
// Content-quality diagnostics for the eval theory handbook.
// Complements scripts/theory-report.mjs (structural gate) with traceability,
// recency, cross-page navigation and duplication checks.
//
// Usage: node scripts/eval-audit.mjs [--write]
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'

const ROOT = process.cwd()
const DOMAIN = 'eval'
const domainData = JSON.parse(readFileSync(join(ROOT, 'src/data/knowledge/domains/eval.json'), 'utf8'))
const allDomains = ['foundations', 'core', 'systems', 'apps', 'agents', 'eval'].map((d) =>
  JSON.parse(readFileSync(join(ROOT, `src/data/knowledge/domains/${d}.json`), 'utf8')),
)
const sources = JSON.parse(readFileSync(join(ROOT, 'src/data/knowledge/sources.json'), 'utf8'))
const sourceById = new Map(sources.map((s) => [s.id, s]))
const pathData = JSON.parse(readFileSync(join(ROOT, 'src/data/knowledge/paths.json'), 'utf8'))
const paths = Array.isArray(pathData) ? pathData : pathData.paths
const storylines = JSON.parse(readFileSync(join(ROOT, 'src/data/knowledge/storylines.json'), 'utf8'))
const pathIds = new Set(paths.map((p) => p.id))
const storyIds = new Set(storylines.map((s) => (s.id?.startsWith('story.') ? s.id : `story.${s.branch}`)))

const prefixDomain = { fnd: 'foundations', core: 'core', sys: 'systems', app: 'apps', agt: 'agents', ev: 'eval' }
const topicIds = new Set()
const unitIds = new Set()
const branchIds = new Set()
for (const d of allDomains) {
  for (const b of d.branches) {
    if (b.id !== d.id) branchIds.add(b.id)
    for (const t of b.topics) {
      topicIds.add(t.id)
      for (const u of t.units) unitIds.add(u.id)
    }
  }
}

function walk(node, out) {
  for (const b of node.branches) {
    out.push({ uid: b.id, kind: 'branch', title: b.title, node: b })
    for (const t of b.topics) {
      out.push({ uid: t.id, kind: 'topic', title: t.title, node: t })
      for (const u of t.units) out.push({ uid: u.id, kind: 'unit', title: u.title, node: u, topic: t })
    }
  }
  return out
}
const expected = [
  { uid: domainData.id, kind: 'domain', title: domainData.title, node: domainData },
  ...walk(domainData, []),
]

function handbookFile(uid) {
  const [prefix, ...rest] = uid.split('.')
  if (uid === 'agents') return 'src/content/handbook/agents.md'
  if (uid === 'eval') return 'src/content/handbook/eval.md'
  const domain = prefixDomain[prefix] || prefix
  return `src/content/handbook/${domain}/${rest.join('/')}.md`
}
function parse(text) {
  if (!text.startsWith('---')) return { data: {}, body: text }
  const end = text.indexOf('\n---', 3)
  if (end < 0) return { data: {}, body: text }
  const data = {}
  for (const line of text.slice(4, end).split('\n')) {
    const m = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/)
    if (!m) continue
    let v = m[2].trim()
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1)
    data[m[1]] = v
  }
  return { data, body: text.slice(end + 4).replace(/^\n/, '') }
}
const stripProtected = (body) => body
  .replace(/```[\s\S]*?```/g, '')
  .replace(/\$\$[\s\S]*?\$\$/g, '')
  .replace(/\$[^$\n]+\$/g, '')
  .replace(/<svg[\s\S]*?<\/svg>/g, '')
  .replace(/<[^>]+>/g, '')
const norm = (s) => s.replace(/\s+/g, '').replace(/[，。；：、！？（）()“”"']/g, '')
const paragraphKey = (p) => norm(p).length >= 80 ? norm(p) : ''

const issues = []
const warnings = []
const rows = []
for (const e of expected) {
  const file = handbookFile(e.uid)
  const abs = join(ROOT, file)
  if (!existsSync(abs)) {
    issues.push({ uid: e.uid, kind: e.kind, severity: 'missing', message: 'content file missing' })
    continue
  }
  const { data, body } = parse(readFileSync(abs, 'utf8'))
  const prose = stripProtected(body)
  const chars = body.replace(/\s+/g, '').length
  const cjk = (body.match(/[㐀-鿿]/g) || []).length
  const h1 = (body.replace(/```[\s\S]*?```/g, '').match(/^#\s+/gm) || []).length
  const h2 = [...body.matchAll(/^##\s+(.+)$/gm)].map((m) => m[1])
  const headingMath = [...body.matchAll(/^#{2,3}\s+.*\$\$?|^#{2,3}\s+.*\\\(/gm)].length
  if (e.kind === 'unit') {
    if (data.uid !== e.uid) issues.push({ uid: e.uid, kind: e.kind, severity: 'error', message: `frontmatter uid=${data.uid}` })
    if (data.kind !== 'unit') issues.push({ uid: e.uid, kind: e.kind, severity: 'error', message: `frontmatter kind=${data.kind}` })
    if (data.order !== String(e.node.order ?? '')) {
      const topic = domainData.branches.flatMap((b) => b.topics).find((t) => t.units.includes(e.node))
      const idx = topic ? topic.units.indexOf(e.node) + 1 : ''
      if (Number(data.order) !== idx) issues.push({ uid: e.uid, kind: e.kind, severity: 'error', message: `order=${data.order}, expected ${idx}` })
    }
    if (data.title !== e.title) warnings.push({ uid: e.uid, message: `title differs from data: ${data.title}` })
  }
  if (e.kind === 'topic' && data.title !== e.title) warnings.push({ uid: e.uid, message: `title differs from data: ${data.title}` })
  if (e.kind === 'branch' && data.title !== e.title) warnings.push({ uid: e.uid, message: `title differs from data: ${data.title}` })
  if (h1) issues.push({ uid: e.uid, kind: e.kind, severity: 'error', message: 'body contains H1' })
  if (headingMath) issues.push({ uid: e.uid, kind: e.kind, severity: 'error', message: 'heading contains math' })
  if (!data.description || data.description.length < 20) issues.push({ uid: e.uid, kind: e.kind, severity: 'error', message: 'description shorter than 20 chars' })
  if (data.status !== 'published') issues.push({ uid: e.uid, kind: e.kind, severity: 'error', message: `status=${data.status}` })
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.reviewed || '')) issues.push({ uid: e.uid, kind: e.kind, severity: 'error', message: 'reviewed date invalid' })

  const sourceLinks = [...body.matchAll(/\]\(source:([a-z0-9-]+)\)/g)].map((m) => m[1])
  const recentSources = [...new Set(sourceLinks)].filter((id) => sourceById.has(id) && Number(sourceById.get(id).year) >= 2024)
  const internal = [...body.matchAll(/\]\(((?:topic|unit|branch|path|story):[^)]+)\)/g)].map((m) => m[1])
  for (const raw of internal) {
    const [scheme, rest] = raw.split(':')
    const [id] = rest.split('#')
    const ok =
      (scheme === 'topic' && topicIds.has(id)) ||
      (scheme === 'unit' && unitIds.has(id)) ||
      (scheme === 'branch' && (branchIds.has(id) || ['foundations', 'core', 'systems', 'apps', 'agents', 'eval'].includes(id))) ||
      (scheme === 'path' && pathIds.has(id)) ||
      (scheme === 'story' && (storyIds.has(id) || storyIds.has(`story.${id}`)))
    if (!ok) issues.push({ uid: e.uid, kind: e.kind, severity: 'error', message: `unresolved internal link ${raw}` })
  }
  const ownUnitLinks = e.kind === 'topic' ? [...new Set(e.node.units.filter((u) => internal.some((x) => x === `unit:${u.id}`)).map((u) => u.id))] : []
  const missingUnitLinks = e.kind === 'topic' ? e.node.units.filter((u) => !ownUnitLinks.includes(u.id)).map((u) => u.id) : []
  if (e.kind === 'topic' && missingUnitLinks.length) warnings.push({ uid: e.uid, kind: 'topic', message: `topic page does not link units: ${missingUnitLinks.join(', ')}` })
  const ownTopicLinks = e.kind === 'branch' ? e.node.topics.filter((t) => internal.some((x) => x === `topic:${t.id}`)).map((t) => t.id) : []
  const missingTopicLinks = e.kind === 'branch' ? e.node.topics.filter((t) => !ownTopicLinks.includes(t.id)).map((t) => t.id) : []
  if (e.kind === 'branch' && missingTopicLinks.length) warnings.push({ uid: e.uid, kind: 'branch', message: `branch page does not link topics: ${missingTopicLinks.join(', ')}` })
  const ownBranchLinks = e.kind === 'domain' ? domainData.branches.filter((b) => internal.some((x) => x === `branch:${b.id}`)).map((b) => b.id) : []
  const missingBranchLinks = e.kind === 'domain' ? domainData.branches.filter((b) => !ownBranchLinks.includes(b.id)).map((b) => b.id) : []
  if (e.kind === 'domain' && missingBranchLinks.length) warnings.push({ uid: e.uid, kind: 'domain', message: `domain page does not link branches: ${missingBranchLinks.join(', ')}` })

  const placeholders = (prose.match(/(待建设|待补充|TODO|TBD|此处展开|此处省略|占位页面|占位内容)/g) || []).length
  if (placeholders) issues.push({ uid: e.uid, kind: e.kind, severity: 'error', message: `placeholder text x${placeholders}` })
  if (e.kind === 'unit') {
    if (!recentSources.length) issues.push({ uid: e.uid, kind: 'unit', severity: 'error', message: 'no 2024+ source link' })
    if (!/(预印本|同行评议|技术报告|会议|NeurIPS|ICML|ICLR|ACL|EMNLP|MLSys|arXiv)/.test(body)) issues.push({ uid: e.uid, kind: 'unit', severity: 'error', message: 'no evidence-type marker for frontier' })
    const formulaEnvs = (body.match(/\$\$[\s\S]*?\$\$/g) || []).length + (body.replace(/\$\$[\s\S]*?\$\$/g, '').match(/\$[^$\n]+\$/g) || []).length
    if (formulaEnvs < 5) issues.push({ uid: e.uid, kind: 'unit', severity: 'error', message: `only ${formulaEnvs} formula environments` })
  }
  rows.push({
    uid: e.uid, kind: e.kind, file, chars, cjk,
    h2, sourceLinks: [...new Set(sourceLinks)].length, recentSources, internalLinks: internal.length,
    formulas: (body.match(/\$\$[\s\S]*?\$\$/g) || []).length + (body.replace(/\$\$[\s\S]*?\$\$/g, '').match(/\$[^$\n]+\$/g) || []).length,
    tables: (body.match(/^\|.*\|\s*$/gm) || []).length,
    codeBlocks: (body.match(/^```/gm) || []).length / 2,
    placeholders, proseParagraphs: body.split(/\n{2,}/).map((p) => p.trim()),
  })
}

// Cross-unit duplication: exact long prose paragraphs and heavily shared sentence sets.
const unitRows = rows.filter((r) => r.kind === 'unit')
const seen = new Map()
for (const r of unitRows) {
  for (const p of r.proseParagraphs) {
    if (/^[|#<`>-]/.test(p)) continue
    const k = paragraphKey(p)
    if (!k) continue
    if (seen.has(k)) {
      const prev = seen.get(k)
      if (prev !== r.uid) issues.push({ uid: r.uid, kind: 'unit', severity: 'error', message: `exact paragraph duplicated with ${prev}` })
    } else seen.set(k, r.uid)
  }
}
const shingles = new Map()
for (const r of unitRows) {
  const prose = r.proseParagraphs.filter((p) => !/^[|#<`>-]/.test(p)).join('\n')
  const clean = norm(stripProtected(prose))
  for (let i = 0; i + 28 <= clean.length; i += 14) {
    const sh = clean.slice(i, i + 28)
    if (!shingles.has(sh)) shingles.set(sh, new Set())
    shingles.get(sh).add(r.uid)
  }
}
const pairCounts = new Map()
for (const set of shingles.values()) {
  const arr = [...set].sort()
  if (arr.length < 2) continue
  // Avoid a dense paragraph producing huge pair explosion while keeping exact pair diagnostics.
  const cap = arr.slice(0, 12)
  for (let i = 0; i < cap.length; i++) for (let j = i + 1; j < cap.length; j++) {
    const k = cap[i] + '|' + cap[j]
    pairCounts.set(k, (pairCounts.get(k) || 0) + 1)
  }
}
const duplicates = [...pairCounts.entries()].filter(([, n]) => n >= 8).sort((a, b) => b[1] - a[1]).slice(0, 20)
for (const [pair, n] of duplicates) warnings.push({ uid: pair, kind: 'overlap', message: `${n} shared 28-char prose shingles` })

// Structural report for reference
let structure = null
try {
  execFileSync('node', ['scripts/theory-report.mjs', '--domain', DOMAIN], { cwd: ROOT, stdio: 'pipe' })
  structure = JSON.parse(readFileSync(join(ROOT, 'output/eval-theory-report.json'), 'utf8')).summary
} catch {
  warnings.push({ uid: 'structure', message: 'could not refresh theory report' })
}

const summary = {
  generatedAt: new Date().toISOString(),
  expected: expected.length,
  present: rows.length,
  units: unitRows.length,
  issues: issues.length,
  warnings: warnings.length,
  structure,
  lengthStats: unitRows.length ? (() => {
    const a = unitRows.map((r) => r.chars).sort((x, y) => x - y)
    const q = (p) => a[Math.min(a.length - 1, Math.floor(a.length * p))]
    return { min: a[0], p10: q(0.1), median: q(0.5), p90: q(0.9), max: a[a.length - 1] }
  })() : null,
}
const out = { summary, issues, warnings, duplicates, rows: rows.map(({ proseParagraphs, ...r }) => r) }
if (process.argv.includes('--write')) writeFileSync(join(ROOT, 'output/eval-audit.json'), JSON.stringify(out, null, 2) + '\n')
console.log(JSON.stringify(summary, null, 2))
if (issues.length) console.log('issues sample:', JSON.stringify(issues.slice(0, 15), null, 2))
if (warnings.length) console.log('warnings sample:', JSON.stringify(warnings.slice(0, 10), null, 2))
if (duplicates.length) console.log('overlap pairs:', JSON.stringify(duplicates.slice(0, 8)))

// Per-page lint for guide pages (mirrors scripts/guide-report.mjs checks + MDX pitfalls).
// Usage: GUIDE_ROLE=data-engineer node scripts/guide-page-lint.mjs [--all | --prefix <slug-prefix> | <slug> ...]
import { readFileSync, globSync, existsSync } from 'node:fs'
import { parse as parseYaml } from 'yaml'

const ROLE = process.env.GUIDE_ROLE || 'data-engineer'
const ROOT = process.cwd()
const books = JSON.parse(readFileSync(ROOT + '/src/data/guides/books.json', 'utf8')).books
const book = books.find((b) => b.role === ROLE)
const manifest = new Set(book.parts.flatMap((p) => p.chapters.flatMap((c) => c.pages)))
const validAtoms = new Set()
for (const f of globSync(ROOT + '/src/data/knowledge/domains/*.json')) {
  const d = JSON.parse(readFileSync(f, 'utf8'))
  for (const b of d.branches) for (const t of b.topics) {
    validAtoms.add(t.id)
    for (const u of t.units ?? []) validAtoms.add(u.id)
  }
}
const knownTags = new Set(['Insight','Callout','Note','Tip','Warning','Example','Compare','CompareSide','Disclosure','Reflection','Exercise','Quote','Figure','FurtherReading','Term','AtomRef','Mermaid'])
const args = process.argv.slice(2)
let slugs = args
if (!slugs.length || slugs[0] === '--all') slugs = [...manifest]
else if (slugs[0] === '--prefix') { const list = manifest; slugs = list.filter((s) => s.startsWith(slugs[1])) }
let totalIssues = 0
for (const slug of slugs) {
  const file = `${ROOT}/src/content/guides/${ROLE}/${slug}.mdx`
  const issues = [], warnings = []
  if (!existsSync(file)) { console.log(`❌ ${slug}: MISSING FILE`); totalIssues++; continue }
  if (!manifest.has(slug)) issues.push('slug not in manifest')
  const raw = readFileSync(file, 'utf8')
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  if (!m) { console.log(`❌ ${slug}: no frontmatter`); totalIssues++; continue }
  let data; try { data = parseYaml(m[1]) } catch (e) { console.log(`❌ ${slug}: YAML error ${e.message}`); totalIssues++; continue }
  const body = m[2]
  const han = (body.match(/[一-鿿]/g) || []).length
  if (data.title?.length < 2) issues.push('title missing')
  if (!data.summary || String(data.summary).length < 20) issues.push('summary<20')
  if (!Array.isArray(data.atoms) || data.atoms.length < 2) issues.push('atoms<2')
  else { for (const a of data.atoms) if (!validAtoms.has(a)) issues.push('unknown atom ' + a) }
  if (!Array.isArray(data.outcomes) || data.outcomes.length < 2) issues.push('outcomes<2')
  if (data.outcomes?.length > 4) warnings.push('outcomes>4')
  if (data.updated == null) issues.push('updated missing')
  if (han < 1100) issues.push('too short: ' + han)
  if (han > 2600) warnings.push('long page: ' + han)
  // Prose excludes fenced/inline code so literal examples of tags are not counted as components.
  const prose = body.replace(/```[\s\S]*?```/g, ' ').replace(/`[^`\n]*`/g, ' ')
  const count = (re) => (body.match(re) || []).length
  const pcount = (re) => (prose.match(re) || []).length
  if (pcount(/<Insight(?=[\s>])/g) !== 1) issues.push('Insight must be exactly 1, got ' + pcount(/<Insight(?=[\s>])/g))
  for (const c of ['Reflection','Exercise','FurtherReading']) if (pcount(new RegExp('<' + c + '(?=[\\s>])', 'g')) < 1) issues.push('missing ' + c)
  if (pcount(/<(Warning|Compare)(?=[\s>])/g) < 1) issues.push('missing Warning/Compare')
  const h2 = pcount(/^## /gm); if (h2 < 3) issues.push('h2 sections <3: ' + h2)
  if (/TODO|TBD|待补正文|Lorem ipsum/.test(body)) issues.push('placeholder text')
  for (const mm of prose.matchAll(/<Term\b[^>]*\batom="([^"]+)"/g)) if (!validAtoms.has(mm[1])) issues.push('unknown Term atom ' + mm[1])
  for (const mm of prose.matchAll(/<AtomRef\s+[^>]*id="([^"]+)"/g)) if (!validAtoms.has(mm[1])) issues.push('unknown AtomRef ' + mm[1])
  for (const mm of prose.matchAll(/\]\(topic:([a-z0-9.\-]+)/g)) if (!validAtoms.has(mm[1])) issues.push('broken topic link ' + mm[1])
  for (const mm of prose.matchAll(/\]\(unit:([a-z0-9.\-]+)/g)) if (!validAtoms.has(mm[1])) issues.push('broken unit link ' + mm[1])
  const pageLinkRe = new RegExp('/guides/' + ROLE + '/([a-z0-9-]+)/?', 'g')
  for (const mm of prose.matchAll(pageLinkRe)) if (mm[1] !== slug && !manifest.has(mm[1])) issues.push('broken page link ' + mm[1])
  // MDX pitfalls: raw < outside code and known tags
  let stripped = prose
  stripped = stripped.replace(/<\/?([A-Za-z][A-Za-z0-9]*)(\s[^>]*)?\/?>/g, (all, tag) => { if (!knownTags.has(tag)) issues.push('unknown tag <' + tag + '>'); return ' ' })
  for (const mm of stripped.matchAll(/<(?![A-Za-z/])/g)) { issues.push('raw < in prose near: ' + stripped.slice(Math.max(0, mm.index - 20), mm.index + 20).replace(/\n/g, ' ')); break }
  // math containing CJK (display + inline, excluding code spans)
  const mathSpans = []
  for (const mm of prose.matchAll(/\$\$([\s\S]*?)\$\$/g)) mathSpans.push(mm[1])
  const inlineSrc = prose.replace(/\$\$[\s\S]*?\$\$/g, ' ')
  for (const mm of inlineSrc.matchAll(/(?<!\$)\$([^$\n]+?)\$(?!\$)/g)) mathSpans.push(mm[1])
  for (const span of mathSpans) if (/[一-鿿]/.test(span)) { issues.push('CJK inside math: ' + span.slice(0, 40)); break }
  const counts = {
    code: count(/^```(?!mermaid)\w+/gm), mermaid: count(/^```mermaid/mg),
    table: count(/\n\|[^\n]+\|\n\|\s*---/g), math: count(/\$\$/g) / 2,
    Example: pcount(/<Example(?=[\s>])/g), Warning: pcount(/<Warning(?=[\s>])/g), Compare: pcount(/<Compare(?=[\s>])/g),
    Term: pcount(/<Term(?=[\s>])/g), AtomRef: pcount(/<AtomRef(?=[\s>])/g), Disclosure: pcount(/<Disclosure(?=[\s>])/g), Callout: pcount(/<Callout(?=[\s>])/g), Tip: pcount(/<Tip(?=[\s>])/g), Quote: pcount(/<Quote(?=[\s>])/g), Figure: pcount(/<Figure(?=[\s>])/g),
  }
  if (!issues.length) console.log(`✅ ${slug}: ${han} Han, h2=${h2}, ` + JSON.stringify(counts))
  else { console.log(`❌ ${slug}: ${han} Han -> ${issues.join('; ')}`); totalIssues++ }
  if (warnings.length) console.log(`   ⚠ ${warnings.join('; ')}`)
}
console.log(totalIssues ? `\n${totalIssues} page(s) with issues` : '\nAll checked pages OK')
process.exit(totalIssues ? 1 : 0)

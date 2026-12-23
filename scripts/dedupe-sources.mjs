// Merge source entries that point to the same URL, keeping the most-referenced ID.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
const sources = JSON.parse(readFileSync('src/data/knowledge/sources.json', 'utf8'))
const domains = readdirSync('src/data/knowledge/domains').filter((f) => f.endsWith('.json')).map((f) => ({
  file: 'src/data/knowledge/domains/' + f,
  data: JSON.parse(readFileSync('src/data/knowledge/domains/' + f, 'utf8')),
}))
const storylines = JSON.parse(readFileSync('src/data/knowledge/storylines.json', 'utf8'))
const pathsFile = JSON.parse(readFileSync('src/data/knowledge/paths.json', 'utf8'))
const refs = new Map()
const bump = (id) => refs.set(id, (refs.get(id) || 0) + 1)
for (const { data } of domains)
  for (const b of data.branches)
    for (const t of b.topics) {
      t.sources.forEach(bump)
      for (const u of t.units) u.sources.forEach(bump)
    }
for (const s of storylines) s.sources.forEach(bump)
for (const p of pathsFile.paths) p.sources.forEach(bump)
const byUrl = new Map()
for (const s of sources) {
  const key = s.url.replace(/\/$/, '')
  if (!byUrl.has(key)) byUrl.set(key, [])
  byUrl.get(key).push(s)
}
const map = new Map()
for (const group of byUrl.values()) {
  if (group.length === 1) continue
  group.sort((a, b) => (refs.get(b.id) || 0) - (refs.get(a.id) || 0) || (b.verified ? 1 : 0) - (a.verified ? 1 : 0) || a.id.length - b.id.length || a.id.localeCompare(b.id))
  const keep = group[0]
  for (const s of group.slice(1)) map.set(s.id, keep.id)
}
const fix = (list) => [...new Set(list.map((id) => map.get(id) || id))]
for (const { file, data } of domains) {
  for (const b of data.branches)
    for (const t of b.topics) {
      t.sources = fix(t.sources)
      for (const u of t.units) u.sources = fix(u.sources)
    }
  writeFileSync(file, JSON.stringify(data, null, 2) + '\n')
}
for (const s of storylines) s.sources = fix(s.sources)
for (const p of pathsFile.paths) p.sources = fix(p.sources)
writeFileSync('src/data/knowledge/storylines.json', JSON.stringify(storylines, null, 2) + '\n')
writeFileSync('src/data/knowledge/paths.json', JSON.stringify(pathsFile, null, 2) + '\n')
const kept = sources.filter((s) => !map.has(s.id))
writeFileSync('src/data/knowledge/sources.json', JSON.stringify(kept, null, 2) + '\n')
console.log(JSON.stringify({ before: sources.length, after: kept.length, merged: map.size }))

#!/usr/bin/env node
// Recompute each career path's prerequisite list from the hard-prerequisite closure.
import { readFileSync, writeFileSync } from 'node:fs'
const data = JSON.parse(readFileSync('src/data/knowledge/paths.json', 'utf8'))
const topicMap = new Map()
for (const f of ['foundations', 'core', 'systems', 'apps', 'agents', 'eval']) {
  const d = JSON.parse(readFileSync(`src/data/knowledge/domains/${f}.json`, 'utf8'))
  for (const b of d.branches) for (const t of b.topics) topicMap.set(t.id, t)
}
function closure(ids) {
  const seen = new Set(ids)
  const out = []
  const visit = (id) => {
    for (const p of topicMap.get(id)?.requires ?? []) {
      if (seen.has(p)) continue
      seen.add(p)
      out.push(p)
      visit(p)
    }
  }
  ids.forEach(visit)
  return out
}
for (const p of data.paths) {
  const core = p.stages.flatMap((s) => s.topics)
  p.prerequisites = [...new Set(closure(core).filter((x) => !core.includes(x)))].sort()
}
writeFileSync('src/data/knowledge/paths.json', JSON.stringify(data, null, 2) + '\n')
console.log('recomputed prerequisites for', data.paths.length, 'paths')

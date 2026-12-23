// Keep the human-authored design doc in sync with the canonical knowledge data.
import { readFileSync, writeFileSync } from 'node:fs'
import foundations from '../src/data/knowledge/domains/foundations.json' with { type: 'json' }
import core from '../src/data/knowledge/domains/core.json' with { type: 'json' }
import systems from '../src/data/knowledge/domains/systems.json' with { type: 'json' }
import apps from '../src/data/knowledge/domains/apps.json' with { type: 'json' }
import agents from '../src/data/knowledge/domains/agents.json' with { type: 'json' }
import evalDomain from '../src/data/knowledge/domains/eval.json' with { type: 'json' }

const domains = [foundations, core, systems, apps, agents, evalDomain]
const tree = domains
  .map((d) =>
    [
      d.title + '  /learn/' + d.id + '/',
      ...d.branches.flatMap((b) => [
        '  ' + b.title + '  #' + b.id.split('.')[1],
        ...b.topics.map(
          (t) => '    ' + t.id + ' ' + t.title + ' · ' + t.units.length + ' 单元' + (t.requires.length ? '  ← ' + t.requires.join('、') : ''),
        ),
      ]),
    ].join('\n'),
  )
  .join('\n\n')
const content = '```text\n' + tree + '\n```'
const path = 'docs/design/10-knowledge-system.md'
const current = readFileSync(path, 'utf8')
const start = '<!-- catalog:start -->',
  end = '<!-- catalog:end -->'
if (!current.includes(start) || !current.includes(end)) throw Error('Missing markers in ' + path)
const next =
  current.slice(0, current.indexOf(start) + start.length) + '\n\n' + content + '\n\n' + current.slice(current.indexOf(end))
if (next === current) process.exit(0)
if (process.argv.includes('--check')) throw Error(path + ' 已过期，请运行 npm run docs:sync')
writeFileSync(path, next)

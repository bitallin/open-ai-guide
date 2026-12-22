// Keep the human-authored rationale around the two read-only catalog snapshots.
import { readFileSync, writeFileSync } from 'node:fs'
import domains from '../src/data/domains.json' with { type: 'json' }
import routes from '../src/data/routes.json' with { type: 'json' }

const tree = domains
  .map((d) =>
    [
      d.title + '  /learn/' + d.slug + '/',
      ...d.chapters.flatMap((c) => [
        '  ' + c.title + '  #' + c.id,
        ...c.topics.map(
          (t) =>
            '    ' + t.id + ' ' + t.title + (t.requires.length ? '  ← ' + t.requires.join('、') : ''),
        ),
      ]),
    ].join('\n'),
  )
  .join('\n\n')
const plans = routes
  .map((r) =>
    [
      '### ' + r.title + '\n',
      r.summary + '\n',
      '**起点**　' + r.entry + '\n',
      '| 阶段 | 任务 | 知识点 | 净练习 | 验收 |',
      '| --- | --- | --- | --- | --- |',
      ...[r.start, ...r.focuses, r.finish].map(
        (s) =>
          '| ' +
          (s === r.start ? '① 起步' : s === r.finish ? '③ 复验' : '② ' + s.label) +
          ' | ' +
          s.title +
          ' | ' +
          s.topics.join('、') +
          ' | ' +
          s.hours +
          ' h | ' +
          s.goal +
          ' |',
      ),
      '\n**自测**　' + r.next,
      '\n**选学**　' + r.optional.join('、') + '。不计入必修工时。',
    ].join('\n'),
  )
  .join('\n\n')

for (const [name, content] of [
  ['03-map', '```text\n' + tree + '\n```'],
  ['04-routes', plans],
]) {
  const path = 'docs/design/' + name + '.md'
  const current = readFileSync(path, 'utf8')
  const start = '<!-- catalog:start -->',
    end = '<!-- catalog:end -->'
  if (!current.includes(start) || !current.includes(end)) throw Error('Missing markers in ' + path)
  const next =
    current.slice(0, current.indexOf(start) + start.length) +
    '\n\n' +
    content +
    '\n\n' +
    current.slice(current.indexOf(end))
  if (next === current) continue
  if (process.argv.includes('--check')) throw Error(path + ' 已过期，请运行 npm run docs:sync')
  writeFileSync(path, next)
}

import { getCollection } from 'astro:content'
import {
  domains,
  routes,
  learn,
  route,
  url,
  topics,
  chapters,
  stages,
  topic,
  groups,
} from '../lib/catalog'
import { validateGraph } from '../lib/graph.mjs'
import aliases from '../data/aliases.json'
import reading from '../data/reading.json'

export async function GET() {
  const docs = await getCollection('docs', ({ data }) => !data.draft)
  const entries = [
    ...domains.map((d) => ({
      uid: 'learn.' + d.slug,
      title: d.title,
      href: learn(d),
      kind: '知识地图',
      summary: d.summary,
      aliases: d.slug === 'foundations' ? ['基础知识', '先修课'] : [],
    })),
    ...routes.map((r) => ({
      uid: 'path.' + r.slug,
      title: r.title,
      href: route(r),
      kind: '学习路线',
      summary: r.summary,
      aliases: ['学习路线', ...r.aliases],
      stages: [r.start, ...r.focuses, r.finish].map((s) => s.key),
      focuses: r.focuses.map((f) => ({ id: f.id, label: f.label, key: f.key })),
      related: [
        ...r.optional.map((id) => 'topic.' + id),
        ...new Set(
          [r.start, ...r.focuses, r.finish].flatMap((s) => s.topics.map((id) => 'topic.' + id)),
        ),
      ],
    })),
    ...docs.map(({ id, data: d }) => {
      if (!d.reviewed || !d.uid || !d.description) throw Error('Missing publication fields: ' + id)
      return {
        uid: d.uid,
        title: d.title,
        href: url(id + '/'),
        kind: id.startsWith('practice/') ? '工程实践' : '使用指南',
        summary: d.description,
        aliases: d.aliases,
        requires: d.requires,
        related: d.related,
        next: d.next,
      }
    }),
  ]
  const nodes = [
    ...chapters.map((c) => ({
      uid: 'chapter.' + c.id,
      kind: '知识地图',
      title: c.title,
      context: c.domain,
      href: c.href,
      summary: c.question,
      aliases: [],
    })),
    ...topics.map((t) => ({
      uid: 'topic.' + t.id,
      kind: '知识地图',
      title: t.title,
      context: t.chapter,
      href: t.href,
      summary: t.items.join(' · '),
      aliases: aliases[t.id as keyof typeof aliases] || [],
      requires: t.requires.map((id) => 'topic.' + id),
    })),
    ...groups.flatMap((g) =>
      g.rows.map((row) => ({
        uid: 'reading.' + row.id,
        kind: '学习资源',
        title: row.title + ' · 参考资料',
        href: url('resources/#' + row.id),
        summary: row.sources.map((s) => s.title).join(' · '),
        aliases: row.sources.map((s) => s.title),
      })),
    ),
    ...routes.flatMap((r) =>
      r.focuses.map((f) => ({
        uid: 'focus.' + r.slug + '.' + f.id,
        kind: '学习路线',
        title: r.title + ' · ' + f.label,
        href: route(r, f.id),
        summary: f.goal,
        aliases: [f.label, ...f.aliases],
      })),
    ),
  ]
  validateGraph([...entries, ...nodes])
  for (const id of [...Object.keys(aliases), ...reading.map((x) => x.topic)]) topic(id)
  for (const r of routes) {
    const all = [r.start, ...r.focuses, r.finish]
    if (!r.focuses.length || new Set(all.map((s) => s.key)).size !== all.length)
      throw Error('Invalid stages: ' + r.slug)
    for (const s of all) {
      if (!s.topics.length || !s.key || !s.goal || !Number.isInteger(s.hours) || s.hours <= 0)
        throw Error('Invalid stage: ' + r.slug)
    }
    for (const f of r.focuses) {
      const ids = stages(r, f).flatMap((s) => s.topics)
      for (const [index, id] of ids.entries()) {
        if (ids.indexOf(id) !== index || topic(id).requires.some((p) => ids.indexOf(p) > index))
          throw Error('Repeated or out of order: ' + r.slug + '/' + f.id + '/' + id)
      }
    }
  }
  for (const { sources } of [...routes.flatMap((r) => r.focuses), ...reading]) {
    if (sources.length !== 3 || sources.some((s) => !s.title || new URL(s.url).protocol !== 'https:'))
      throw Error('Expected three HTTPS sources')
  }
  return Response.json({ entries, topics: nodes })
}

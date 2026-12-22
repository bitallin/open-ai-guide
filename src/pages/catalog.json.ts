import { getCollection } from 'astro:content'
import { domains, routes, learn, route, url, sections } from '../lib/catalog'
import { validateGraph } from '../lib/graph.mjs'
import aliases from '../data/aliases.json'

export async function GET() {
  const docs = await getCollection('docs', ({ data }) => !data.draft)
  const entries = [
    ...domains.map((d) => ({
      uid: 'learn.' + d.slug,
      title: d.title,
      href: learn(d),
      kind: '知识地图',
      summary: d.summary,
      aliases: [d.keywords],
      requires: d.requires.map((id) => 'learn.' + domains.find((x) => x.id === id)?.slug),
    })),
    ...routes.map((r) => ({
      uid: 'path.' + r.slug,
      title: r.title + ' · 学习路线',
      href: route(r),
      kind: '学习路线',
      summary: r.summary,
      aliases: [...(r.aliases || []), ...r.sources.map((s) => s.title)],
      stages: r.stages.map((s) => s.key),
      related: r.domains.map((id) => 'learn.' + domains.find((x) => x.id === id)?.slug),
    })),
    ...docs.map(({ id, data: d }) => {
      if (!d.reviewed || !d.uid || !d.description) throw Error('Missing publication fields: ' + id)
      return {
        uid: d.uid,
        title: d.title,
        href: url(id + '/'),
        kind: '使用指南',
        summary: d.description,
        aliases: d.aliases,
        requires: d.requires,
        related: d.related,
        next: d.next,
      }
    }),
  ]
  for (const route of routes) {
    const keys = new Set(route.stages.map((s) => s.key))
    if (!route.domains.length || !keys.size || keys.size !== route.stages.length)
      throw Error('Missing or duplicate stage: ' + route.slug)
    for (const s of route.stages) {
      if (!s.topics.length || !s.key || !s.goal || !Number.isInteger(s.hours) || s.hours <= 0)
        throw Error('Invalid stage: ' + route.slug)
    }
    if (
      route.sources.length !== 3 ||
      route.sources.some((source) => new URL(source.url).protocol !== 'https:')
    )
      throw Error('Expected three HTTPS sources: ' + route.slug)
  }
  validateGraph(entries)
  const ids = new Set(sections.map((s) => s.id))
  if (ids.size !== sections.length) throw Error('Duplicate topic')
  for (const id of [
    ...Object.keys(aliases),
    ...routes.flatMap((r) => r.stages.flatMap((s) => s.topics)),
  ]) {
    if (!ids.has(id)) throw Error('Missing topic: ' + id)
  }
  const topics = domains.flatMap((d) =>
    d.sections.map((s) => ({
      uid: 'learn.' + d.slug,
      kind: '知识地图',
      title: d.title + ' · ' + s.title,
      href: learn(d) + '#' + s.id,
      summary: s.items.join(' · '),
      aliases: aliases[s.id as keyof typeof aliases] || [],
    })),
  )
  return Response.json({ entries, topics })
}

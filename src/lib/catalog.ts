import reading from '../data/reading.json'
import domains from '../data/domains.json'
import routes from '../data/routes.json'
import legacy from '../data/legacy.json'
export { domains, routes }
export type Route = (typeof routes)[number]
export const core = domains.filter((d) => d.slug !== 'foundations')
export const foundations = domains.find((d) => d.slug === 'foundations')!
export const base = import.meta.env.BASE_URL.replace(/\/$/, '')
export const url = (path = '') => base + '/' + path.replace(/^\//, '')
export const repo = 'https://github.com/bitallin/open-ai-guide'
export const learn = (d: (typeof domains)[number]) => url('learn/' + d.slug + '/')
export const route = (r: Route, focus?: string) =>
  url('paths/' + r.slug + '/') + (focus ? '?focus=' + focus : '')
export const stages = (r: Route, f: Route['focuses'][number]) => [r.start, f, r.finish]
export function hours(r: Route) {
  const totals = r.focuses.map((f) => r.start.hours + f.hours + r.finish.hours)
  return [...new Set([Math.min(...totals), Math.max(...totals)])].join('–')
}
export const sidebar = [
  { label: '知识地图', link: '/learn/' },
  ...domains.map((d) => ({ label: d.title, link: '/learn/' + d.slug + '/' })),
]
export const routeSidebar = [
  { label: '全部学习路线', link: '/paths/' },
  ...routes.map((r) => ({ label: r.title, link: '/paths/' + r.slug + '/' })),
]
export const chapters = domains.flatMap((d) =>
  d.chapters.map((c) => ({
    ...c,
    domain: d.title,
    href: learn(d) + '#' + c.id,
  })),
)
export const topics = domains.flatMap((d) =>
  d.chapters.flatMap((c) =>
    c.topics.map((t) => ({
      ...t,
      chapter: c.title,
      href: learn(d) + '#' + t.id,
    })),
  ),
)
export function topic(id: string) {
  const t = topics.find((t) => t.id === id)
  if (!t) throw Error('Unknown topic: ' + id)
  return t
}
// Entry knowledge is the prerequisite closure minus the topics taught by this plan.
export function prerequisites(ids: string[]) {
  const seen = new Set<string>()
  const required: string[] = []
  function visit(id: string) {
    if (seen.has(id)) return
    seen.add(id)
    topic(id).requires.forEach(visit)
    if (!ids.includes(id)) required.push(id)
  }
  ids.forEach(visit)
  return required.map(topic)
}
export const links = [
  ['知识地图', 'learn/'],
  ['学习路线', 'paths/'],
  ['工程实践', 'practice/'],
  ['学习资源', 'resources/'],
  ['使用指南', 'guide/start/'],
]
export const redirects = Object.entries(legacy).flatMap(([uid, item]) => {
  if (uid === item.target) return []
  const [type, slug] = uid.split('.')
  const [dest, focus] = item.target.split('?focus=')
  const target = routes.find((r) => 'path.' + r.slug === dest)
  const href = target ? route(target, focus) : topic(dest.split('.')[1]).href
  const title = target?.title ?? topic(dest.split('.')[1]).chapter
  return [{ path: (type === 'path' ? 'paths/' : 'learn/') + slug, href, title }]
})

export const kinds = ['课程与指南', '研究论文', '源码仓库']
export const groups = [
  ...routes.map((r) => ({
    id: r.slug,
    title: r.title,
    rows: r.focuses.map((f) => ({
      id: r.slug + '-' + f.id,
      title: f.label,
      href: route(r, f.id),
      sources: f.sources,
    })),
  })),
  {
    id: 'more',
    title: '拓展阅读',
    rows: reading.map((s) => ({ ...s, id: 'more-' + s.topic, href: topic(s.topic).href })),
  },
]

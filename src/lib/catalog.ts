import domains from '../data/domains.json'
import routes from '../data/routes.json'
export { domains, routes }
export const categories = [...new Set(domains.map((d) => d.category))]
export const base = import.meta.env.BASE_URL.replace(/\/$/, '')
export const url = (path = '') => base + '/' + path.replace(/^\//, '')
export const repo = 'https://github.com/bitallin/open-ai-guide'
export const learn = (d: (typeof domains)[number]) => url('learn/' + d.slug + '/')
export const route = (r: (typeof routes)[number]) => url('paths/' + r.slug + '/')
export const total = (r: (typeof routes)[number]) => r.stages.reduce((a, s) => a + s.hours, 0)
export const domain = (id: string) => domains.find((d) => d.id === id)!
export const sidebar = [
  { label: '知识地图', link: '/learn/' },
  ...categories.map((label) => ({
    label,
    items: domains
      .filter((d) => d.category === label)
      .map((d) => ({ label: d.title, link: '/learn/' + d.slug + '/' })),
  })),
]
export const routeSidebar = [
  { label: '全部学习路线', link: '/paths/' },
  ...routes.map((r) => ({ label: r.title, link: '/paths/' + r.slug + '/' })),
]
export const sections = domains.flatMap((d) =>
  d.sections.map((s) => ({ ...s, href: learn(d) + '#' + s.id })),
)
export const links = [
  ['首页', ''],
  ['知识地图', 'learn/'],
  ['学习路线', 'paths/'],
  ['学习资源', 'resources/'],
  ['使用指南', 'guide/start/'],
]

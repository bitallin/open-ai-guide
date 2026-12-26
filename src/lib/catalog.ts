import { topic, topicHref, pathHref, legacy, domains as knowledgeDomains, paths, url, base } from './knowledge'
export * from './knowledge'
export const repo = 'https://github.com/bitallin/open-ai-guide'

export const links: [string, string][] = [
  ['知识地图', 'learn/'],
  ['技术演进', 'storylines/'],
  ['岗位路径', 'paths/'],
  ['岗位指南', 'careers/'],
  ['工程实践', 'practice/'],
  ['研究资料', 'resources/'],
  ['使用指南', 'guide/start/'],
]

/** Resolve an ID used by Markdown frontmatter (topic.*, path.*, chapter.* or docs uid). */
export function legacyTarget(id: string): { href: string; title: string } | null {
  if (id in legacy.topics) {
    const t = topic(legacy.topics[id])
    return { href: t.href, title: t.title }
  }
  if (id in legacy.paths) {
    const p = paths.find((p) => 'path.' + p.id === legacy.paths[id])
    if (p) return { href: pathHref(p), title: p.title }
  }
  return null
}

export const redirects: { path: string; href: string; title: string }[] = [
  ...(Object.entries(legacy.learnPages) as [string, string][]).map(([slug, target]) => {
    const isDomain = knowledgeDomains.some((d) => d.id === target)
    return isDomain
      ? { path: 'learn/' + slug, href: url('learn/' + target + '/'), title: knowledgeDomains.find((d) => d.id === target)!.title }
      : { path: 'learn/' + slug, href: topic(target).href, title: topic(target).title }
  }),
  ...Object.entries(legacy.pathPages)
    .filter(([slug, target]) => slug !== target)
    .map(([slug, target]) => {
      const p = paths.find((p) => p.id === target)
      return { path: 'paths/' + slug, href: p ? pathHref(p) : url('paths/'), title: p?.title ?? '岗位路径' }
    }),
]
export const legacyAnchors = Object.fromEntries(
  Object.entries(legacy.topics).map(([old, id]) => ['#' + old, topic(id).href]),
)

export { base, url, topicHref, pathHref }

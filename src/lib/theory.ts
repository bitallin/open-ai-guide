import { getCollection, getEntry, render } from 'astro:content'
import type { CollectionEntry } from 'astro:content'

export type HandbookEntry = CollectionEntry<'handbook'>

const domainByPrefix: Record<string, string> = {
  fnd: 'foundations',
  core: 'core',
  sys: 'systems',
  app: 'apps',
  agt: 'agents',
  ev: 'eval',
}
const handbookDomains = new Set(['foundations', 'core', 'systems', 'apps', 'agents', 'eval'])

/** Map a stable knowledge uid to the handbook content id (file path without extension). */
export function handbookId(uid: string): string {
  if (handbookDomains.has(uid)) return uid
  const [prefix, ...rest] = uid.split('.')
  const domain = domainByPrefix[prefix]
  if (!domain || rest.length === 0) return ''
  // fnd.math -> foundations/math; core.arch.attention -> core/arch/attention
  return domain + '/' + rest.join('/')
}

export async function getHandbook(uid: string): Promise<HandbookEntry | undefined> {
  const id = handbookId(uid)
  if (!id) return undefined
  const entry = await getEntry('handbook', id)
  if (!entry || entry.data.status === 'draft') return undefined
  return entry
}

export async function getHandbookEntries(): Promise<HandbookEntry[]> {
  return getCollection('handbook', ({ data }) => data.status !== 'draft')
}

export async function publishedHandbookUids(): Promise<Set<string>> {
  return new Set((await getHandbookEntries()).map((e) => e.data.uid))
}

/** Non-whitespace character count of the Markdown body. */
export function bodyLength(entry: HandbookEntry): number {
  return (entry.body ?? '').replace(/\s+/g, '').length
}

export function readingMinutes(entry: HandbookEntry): number {
  return Math.max(1, Math.round(bodyLength(entry) / 450))
}

export async function renderHandbook(entry: HandbookEntry) {
  return render(entry)
}

/** Build an ordered table of contents from render() headings (h2 and h3). */
export function tocFrom(headings: { depth: number; slug: string; text: string }[]) {
  return headings.filter((h) => h.depth === 2 || h.depth === 3)
}

import booksData from '../data/guides/books.json' with { type: 'json' }
import { url, topicById, unitById, topicHref } from './knowledge.ts'

export interface GuideChapter {
  id: string
  title: string
  pages: string[]
}

export interface GuidePart {
  id: string
  title: string
  description?: string
  chapters: GuideChapter[]
}

export interface GuideBook {
  role: string
  title: string
  bookTitle: string
  subtitle: string
  description: string
  status: 'published' | 'draft'
  updated: string
  outcomes: string[]
  parts: GuidePart[]
}

export interface GuideEntryLike {
  id: string
  body?: string
  data: {
    title: string
    summary: string
    updated: string
    atoms: string[]
    outcomes: string[]
    draft: boolean
  }
}

export interface ResolvedGuidePage {
  role: string
  slug: string
  entryId: string
  title: string
  summary: string
  updated: string
  atoms: string[]
  outcomes: string[]
  minutes: number
  part: Pick<GuidePart, 'id' | 'title'>
  chapter: Pick<GuideChapter, 'id' | 'title'>
  index: number
  href: string
  prev?: ResolvedGuidePage
  next?: ResolvedGuidePage
}

export interface ResolvedGuideChapter extends Omit<GuideChapter, 'pages'> {
  pages: ResolvedGuidePage[]
}

export interface ResolvedGuidePart extends Omit<GuidePart, 'chapters'> {
  chapters: ResolvedGuideChapter[]
}

export interface ResolvedGuideBook {
  book: GuideBook
  role: string
  parts: ResolvedGuidePart[]
  pages: ResolvedGuidePage[]
  pageBySlug: Map<string, ResolvedGuidePage>
}

export const guideBooks = (booksData as unknown as { books: GuideBook[] }).books
export const guideBookByRole = new Map(guideBooks.map((b) => [b.role, b]))

export const guideHref = (role = '', slug = '') =>
  url('guides/' + (role ? role + '/' : '') + (slug ? slug + '/' : ''))

export const guidePageUid = (role: string, slug: string) => `guide.${role}.${slug.replace(/\//g, '.')}`
export const guideBookUid = (role: string) => `guide.${role}`

export interface ResolvedAtom {
  id: string
  kind: 'topic' | 'unit'
  title: string
  summary: string
  context: string
  href: string
  topicId: string
  topicTitle: string
}

export function resolveAtom(id: string): ResolvedAtom | null {
  const topic = topicById.get(id)
  if (topic) {
    return {
      id,
      kind: 'topic',
      title: topic.title,
      summary: topic.summary,
      context: `${topic.domainTitle} · ${topic.branchTitle}`,
      href: topicHref(id),
      topicId: id,
      topicTitle: topic.title,
    }
  }
  const unit = unitById.get(id)
  if (unit) {
    return {
      id,
      kind: 'unit',
      title: unit.title,
      summary: unit.summary,
      context: `${unit.topic.title} · 知识单元`,
      href: topicHref(unit.topic.id) + '#' + unit.id,
      topicId: unit.topic.id,
      topicTitle: unit.topic.title,
    }
  }
  return null
}

export function resolveAtoms(ids: string[]): ResolvedAtom[] {
  return ids.map((id) => {
    const atom = resolveAtom(id)
    if (!atom) throw Error('Unknown guide atom: ' + id)
    return atom
  })
}

export function estimateMinutes(body = ''): number {
  const text = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*_`[\]()!-]/g, '')
    .replace(/\s+/g, '')
  return Math.max(1, Math.round(text.length / 420))
}

export function resolveGuideBook(book: GuideBook, entries: Map<string, GuideEntryLike>): ResolvedGuideBook {
  const seen = new Set<string>()
  const pages: ResolvedGuidePage[] = []
  const parts: ResolvedGuidePart[] = []
  for (const part of book.parts) {
    const chapters: ResolvedGuideChapter[] = []
    for (const chapter of part.chapters) {
      const chapterPages: ResolvedGuidePage[] = []
      for (const slug of chapter.pages) {
        if (seen.has(slug)) throw Error(`Duplicate guide page ${book.role}/${slug}`)
        seen.add(slug)
        const entryId = `${book.role}/${slug}`
        const entry = entries.get(entryId)
        if (!entry) throw Error(`Missing guide content file for ${entryId}`)
        if (entry.data.draft) continue
        for (const atomId of entry.data.atoms) resolveAtom(atomId)
        const page: ResolvedGuidePage = {
          role: book.role,
          slug,
          entryId,
          title: entry.data.title,
          summary: entry.data.summary,
          updated: entry.data.updated,
          atoms: entry.data.atoms,
          outcomes: entry.data.outcomes,
          minutes: estimateMinutes(entry.body),
          part: { id: part.id, title: part.title },
          chapter: { id: chapter.id, title: chapter.title },
          index: pages.length,
          href: guideHref(book.role, slug),
        }
        pages.push(page)
        chapterPages.push(page)
      }
      if (chapterPages.length) chapters.push({ id: chapter.id, title: chapter.title, pages: chapterPages })
    }
    if (chapters.length) parts.push({ ...part, chapters })
  }
  pages.forEach((page, i) => {
    page.prev = i > 0 ? pages[i - 1] : undefined
    page.next = i < pages.length - 1 ? pages[i + 1] : undefined
  })
  return { book, role: book.role, parts, pages, pageBySlug: new Map(pages.map((p) => [p.slug, p])) }
}

export function validateGuideManifest(
  books: GuideBook[],
  entries: Map<string, GuideEntryLike>,
): { errors: string[]; warnings: string[] } {
  const errors: string[] = []
  const warnings: string[] = []
  const roles = new Set<string>()
  const referenced = new Set<string>()
  for (const book of books) {
    if (roles.has(book.role)) errors.push(`Duplicate book role ${book.role}`)
    roles.add(book.role)
    if (!book.parts.length) errors.push(`${book.role}: no parts`)
    const seen = new Set<string>()
    for (const part of book.parts) {
      if (!part.chapters.length) errors.push(`${book.role}/${part.id}: no chapters`)
      for (const chapter of part.chapters) {
        if (!chapter.pages.length) errors.push(`${book.role}/${part.id}/${chapter.id}: no pages`)
        for (const slug of chapter.pages) {
          if (seen.has(slug)) errors.push(`${book.role}: duplicate page slug ${slug}`)
          seen.add(slug)
          const entryId = `${book.role}/${slug}`
          referenced.add(entryId)
          const entry = entries.get(entryId)
          if (!entry) {
            errors.push(`${book.role}: missing content file ${entryId}.mdx`)
            continue
          }
          if (entry.data.draft) errors.push(`${book.role}: published manifest references draft ${entryId}`)
          if (!entry.data.atoms.length) errors.push(`${entryId}: at least one atom is required`)
          for (const atom of entry.data.atoms) {
            if (!resolveAtom(atom)) errors.push(`${entryId}: unknown atom ${atom}`)
          }
          if (entry.data.summary.length < 20) errors.push(`${entryId}: summary shorter than 20 characters`)
        }
      }
    }
  }
  for (const id of entries.keys()) {
    if (!referenced.has(id)) warnings.push(`Orphan guide content file: ${id}.mdx`)
  }
  return { errors, warnings }
}

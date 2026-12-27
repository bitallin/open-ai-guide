import { catalog, root, type Entry } from './client'
import { rank } from './rank.mjs'
const modal = document.querySelector<HTMLDialogElement>('#search')!
const input = modal.querySelector('input')!
const hits = modal.querySelector<HTMLElement>('#hits')!
const status = modal.querySelector<HTMLElement>('#search-status')!
let generation = 0,
  active = -1
type Engine = {
  search: (
    q: string,
  ) => Promise<{ results: { data: () => Promise<{ url: string; excerpt: string }> }[] }>
}
let engine: Promise<Engine> | undefined

let filter = ''
const filters = modal.querySelectorAll<HTMLButtonElement>('.result-filter button')
filters.forEach((button, i) =>
  button.addEventListener('click', () => {
    filters.forEach((b) => b.setAttribute('aria-pressed', String(b === button)))
    filter = i ? button.textContent! : ''
    input.focus()
    search()
  }),
)
function highlight(target: HTMLElement, text: string, query: string) {
  const index = text.toLowerCase().indexOf(query.toLowerCase())
  if (index < 0 || !query) {
    target.textContent = text
    return
  }
  const mark = document.createElement('mark')
  mark.textContent = text.slice(index, index + query.length)
  target.append(text.slice(0, index), mark, text.slice(index + query.length))
}
function paint(rows: Entry[], query: string) {
  if (filter) rows = rows.filter((row) => row.kind === filter)
  hits.replaceChildren()
  active = -1
  status.textContent = !query
    ? '推荐阅读'
    : rows.length
      ? '搜索结果'
      : '未找到相关内容，试试较短的关键词或英文缩写。'
  for (const row of rows.slice(0, 15)) {
    const a = document.createElement('a')
    a.href = row.href
    const kind = document.createElement('small'),
      title = document.createElement('strong'),
      desc = document.createElement('span')
    kind.textContent = row.context || row.kind
    highlight(title, row.title, query)
    highlight(desc, row.summary, query)
    a.append(kind, title, desc)
    hits.append(a)
  }
}
async function search() {
  const query = input.value.trim()
  const token = ++generation
  hits.replaceChildren()
  status.textContent = '正在查找…'
  try {
    const { entries, topics } = await catalog()
    if (token !== generation) return
    if (!query)
      return paint(
        [...entries, ...topics].filter((x) =>
          [
            'learn.core',
            'learn.agents',
            'story.core.arch',
            'path.pretraining',
            'career.pretraining',
            'career.agent-app',
            'path.agent-app',
            'career.agent-harness',
            'path.agent-harness',
            'career.agent-infra',
            'path.agent-infra',
            'career.data',
            'path.data',
            'career.posttrain',
            'path.posttraining',
            'career.rl',
            'path.rl',
            'career.researcher',
            'path.researcher',
            'career.multimodal',
            'path.multimodal',
            'career.aiinfra',
            'path.ai-infra',
            'career.inference',
            'path.inference',
            'career.eval-safety',
            'path.eval-safety',
            'career.alignment',
            'path.alignment-research',
            'career.embodied',
            'path.embodied',
            'career.mathai',
            'path.foundations',
            'career.rag-search',
            'path.rag-search',
            'train.decoder',
            'agent.loop',
            'guide.start',
          ].includes(x.uid),
        ),
        '',
      )
    const found = new Map<string, Entry>()
    for (const item of rank([...entries, ...topics], query)) {
      if (!found.has(item.uid)) found.set(item.uid, item)
    }
    paint([...found.values()], query)
    if (import.meta.env.PROD) {
      const src = root + 'pagefind/pagefind.js'
      try {
        engine ??= import(/* @vite-ignore */ src)
        const results = await (await engine!).search(query)
        const docs = await Promise.all(results.results.slice(0, 12).map((x) => x.data()))
        for (const doc of docs) {
          const path = new URL(doc.url, location.origin).pathname
          const item = entries.find((x) => x.href === path)
          if (item && ![...found.values()].some((x) => x.href.split(/[?#]/)[0] === path))
            found.set(item.uid, { ...item, summary: doc.excerpt.replace(/<\/?mark>/g, '') })
        }
      } catch {
        engine = undefined
        if (token !== generation) return
        paint([...found.values()], query)
        status.textContent = '全文索引暂不可用，以下仅匹配目录和别名。'
        return
      }
    }
    if (token === generation && active === -1 && !hits.contains(document.activeElement))
      paint([...found.values()], query)
  } catch {
    if (token === generation) status.textContent = '索引载入失败，请重试。'
  }
}
function open() {
  if (!modal.open) modal.showModal()
  input.focus()
  input.select()
  search()
}
document.querySelector('[data-search]')!.addEventListener('click', open)
modal.querySelector('button')!.addEventListener('click', () => modal.close())
modal.addEventListener('click', (e) => {
  if (e.target === modal) modal.close()
})
document.addEventListener('keydown', (e) => {
  if (e.isComposing) return
  if (
    ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') ||
    (e.key === '/' && !modal.open && !/INPUT|TEXTAREA|SELECT/.test((e.target as Element).tagName))
  ) {
    e.preventDefault()
    open()
  }
})
input.addEventListener('input', (e) => {
  if (!(e as InputEvent).isComposing) search()
})
input.addEventListener('compositionend', search)
input.addEventListener('keydown', (e) => {
  if (e.isComposing) return
  const nodes = hits.querySelectorAll('a')
  if (!nodes.length) return
  if (e.key === 'Enter') {
    e.preventDefault()
    nodes[Math.max(0, active)].click()
  }
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault()
    active =
      (active < 0
        ? e.key === 'ArrowDown'
          ? 0
          : nodes.length - 1
        : active + (e.key === 'ArrowDown' ? 1 : -1) + nodes.length) % nodes.length
    nodes.forEach((a, i) => a.classList.toggle('selected', active === i))
    nodes[active].scrollIntoView({ block: 'nearest' })
  }
})

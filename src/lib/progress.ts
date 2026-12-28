import { catalog, type Entry } from './client'
import legacy from '../data/knowledge/legacy.json'
const key = 'guide.progress.v1'
type GuideReading = { last: string; visited: string[]; updatedAt: number }
type Progress = {
  version: 1
  saved: string[]
  passed: string[]
  selected: Record<string, string>
  reading: Record<string, GuideReading>
}
const routes: Record<string, string> = {
  pretraining: 'pretraining', alignment: 'posttraining', infrastructure: 'ai-infra', applications: 'llm-app',
  rl: 'rl', research: 'researcher', data: 'data', distributed: 'ai-infra', inference: 'inference',
  retrieval: 'rag-search', 'agent-apps': 'agent-app', harness: 'agent-harness', runtime: 'agent-infra',
  'agent-rl': 'rl', evaluation: 'eval-safety', multimodal: 'multimodal',
}
const oldTopics: Record<string, string> = legacy.topics
const oldLearn: Record<string, string> = legacy.learnPages
const oldPaths: Record<string, string> = legacy.pathPages
const focusRoutes: Record<string, string> = {
  'focus.pretraining.model': 'path.pretraining',
  'focus.pretraining.data': 'path.data',
  'focus.applications.harness': 'path.agent-harness',
  'focus.applications.retrieval': 'path.rag-search',
  'focus.infrastructure.runtime': 'path.agent-infra',
  'focus.infrastructure.distributed': 'path.ai-infra',
  'focus.infrastructure.inference': 'path.inference',
  'focus.alignment.rl': 'path.rl',
  'focus.alignment.preference': 'path.posttraining',
  'focus.alignment.agent-rl': 'path.rl',
}
function migrate(id: string) {
  if (focusRoutes[id]) return focusRoutes[id]
  if (id.startsWith('topic.')) {
    const old = id.slice(6)
    return oldTopics[old] ? 'topic.' + oldTopics[old] : id
  }
  if (id.startsWith('learn.')) {
    const old = id.slice(6)
    const target = oldLearn[old]
    if (!target) return id
    return target.includes('.') ? 'topic.' + target : 'learn.' + target
  }
  if (id.startsWith('path.')) {
    const old = id.slice(5)
    const target = oldPaths[old] ?? routes[old]
    return target ? 'path.' + target : id
  }
  return id
}
function decode(raw: string): Progress {
  const data = JSON.parse(raw)
  if (data?.version !== 1 || ![data.saved, data.passed].every((v) => Array.isArray(v) && v.every((x) => typeof x === 'string')))
    throw Error('invalid')
  const selected: Record<string, string> = {}
  for (const [id, value] of Object.entries(data.selected || {}))
    if (/^path\.[a-z-]+$/.test(id) && typeof value === 'string' && /^[a-z-]+$/.test(value)) selected[id] = value
  const saved: string[] = [...new Set<string>(data.saved.map((x: string) => migrate(x)))]
  const passed: string[] = [...new Set<string>(data.passed.map((x: string) => {
    const [p, ...rest] = x.split(':')
    const mp = migrate(p)
    return [mp, ...rest].join(':')
  }))]
  const reading: Record<string, GuideReading> = {}
  if (data.reading && typeof data.reading === 'object')
    for (const [role, value] of Object.entries(data.reading)) {
      if (!/^[a-z0-9-]+$/.test(role) || !value || typeof value !== 'object') continue
      const v = value as Partial<GuideReading>
      if (typeof v.last !== 'string' || !Array.isArray(v.visited)) continue
      const visited = [...new Set(v.visited.filter((x): x is string => typeof x === 'string'))]
      reading[role] = { last: v.last, visited, updatedAt: typeof v.updatedAt === 'number' ? v.updatedAt : 0 }
    }
  return { version: 1, saved, passed, selected, reading }
}
function empty(): Progress {
  return { version: 1, saved: [], passed: [], selected: {}, reading: {} }
}
function read(): Progress {
  try { return decode(localStorage.getItem(key) || '') } catch { return empty() }
}
let state = read()
function write() {
  try { localStorage.setItem(key, JSON.stringify(state)) } catch {
    if (!document.querySelector('.storage-warning')) {
      const warning = document.createElement('p')
      warning.className = 'storage-warning'
      warning.textContent = '当前浏览器无法保存进度，离开本页后记录会丢失。'
      document.querySelector('main')?.prepend(warning)
    }
  }
  sync()
}
function toggle(field: 'saved' | 'passed', id: string) {
  state[field] = state[field].includes(id) ? state[field].filter((x) => x !== id) : [...state[field], id]
  write()
}
const bookmark = document.querySelector<HTMLButtonElement>('[data-bookmark]')
const steps = document.querySelectorAll<HTMLInputElement>('[data-stage]')
bookmark?.addEventListener('click', () => toggle('saved', bookmark.dataset.bookmark!))
steps.forEach((step) => step.addEventListener('change', () => toggle('passed', step.dataset.stage + ':' + step.value)))
const library = document.querySelector('.library')
const stagesOf = (item: Entry) => (item.stages || []).map((k) => item.uid + ':' + k)

function roleOf(el: Element): string | undefined {
  return (
    el.closest<HTMLElement>('[data-guide-role]')?.dataset.guideRole ||
    el.closest<HTMLElement>('[data-guide-book]')?.dataset.guideBook ||
    (el as HTMLElement).dataset.guideRole ||
    (el as HTMLElement).dataset.role
  )
}
function syncGuide() {
  const visitedOf = (role?: string) => new Set(role ? state.reading[role]?.visited ?? [] : [])
  document.querySelectorAll<HTMLElement>('[data-guide-sidebar]').forEach((sidebar) => {
    const role = sidebar.dataset.guideRole
    const visited = visitedOf(role)
    sidebar.querySelectorAll<HTMLElement>('a[data-guide-link]').forEach((link) => {
      const read = visited.has(link.dataset.guideLink || '')
      link.classList.toggle('is-read', read)
      link.dataset.read = String(read)
    })
  })
  document.querySelectorAll<HTMLElement>('[data-guide-progress]').forEach((box) => {
    const role = roleOf(box)
    const visited = visitedOf(role)
    const total = Number(box.dataset.total || 0)
    const read = Math.min(visited.size, total)
    const pct = total ? Math.round((read / total) * 100) : 0
    box.querySelectorAll<HTMLElement>('[data-guide-progress-bar]').forEach((bar) => {
      bar.style.width = pct + '%'
    })
    box.querySelectorAll<HTMLElement>('[data-guide-read-count]').forEach((el) => {
      el.textContent = String(read)
    })
    box.querySelectorAll<HTMLElement>('[data-guide-progress-text]').forEach((el) => {
      if (el.dataset.defaultText === undefined) el.dataset.defaultText = el.textContent || ''
      el.textContent = read > 0 ? `已读 ${read} / ${total}${total && read === total ? ' · 已完成' : ''}` : el.dataset.defaultText
    })
  })
  document.querySelectorAll<HTMLAnchorElement>('a[data-guide-continue]').forEach((link) => {
    const role = link.dataset.role || roleOf(link)
    let pages: { slug: string; href: string; title?: string }[] = []
    try {
      pages = JSON.parse(link.dataset.pages || '[]')
    } catch {}
    if (!role || !pages.length) return
    const visited = visitedOf(role)
    const reading = state.reading[role]
    const label = link.querySelector<HTMLElement>('[data-guide-continue-label]')
    const defaults = link.dataset.defaultLabel ?? (label?.textContent || '开始阅读')
    link.dataset.defaultLabel = defaults
    if (!visited.size) {
      if (label) label.textContent = defaults
      return
    }
    const lastIndex = reading ? pages.findIndex((p) => p.slug === reading.last) : -1
    const ordered = lastIndex >= 0 ? [...pages.slice(lastIndex + 1), ...pages.slice(0, lastIndex + 1)] : pages
    const next = ordered.find((p) => !visited.has(p.slug))
    if (next) {
      link.href = next.href
      if (label) label.textContent = '继续阅读'
    } else {
      link.href = pages[0].href
      if (label) label.textContent = '重新阅读'
    }
  })
}
function sync() {
  if (bookmark) {
    const saved = state.saved.includes(bookmark.dataset.bookmark!)
    bookmark.setAttribute('aria-pressed', String(saved))
    const label = bookmark.querySelector('span')
    if (label) label.textContent = saved ? '已收藏' : '收藏'
  }
  steps.forEach((step) => (step.checked = state.passed.includes(step.dataset.stage + ':' + step.value)))
  syncGuide()
  if (library) renderLibrary().catch(() => { const m = document.getElementById('message'); if (m) m.textContent = '目录加载失败，请刷新后重试。' })
}
async function renderLibrary() {
  const { entries, topics } = await catalog()
  const all = [...entries, ...topics]
  for (const id of ['progress', 'saved']) {
    const panel = document.getElementById(id)!
    panel.replaceChildren()
    if (id === 'saved') {
      for (const uid of state.saved) {
        const item = all.find((x) => x.uid === uid)
        if (!item) continue
        const link = document.createElement('a')
        link.href = item.href
        link.textContent = item.title
        panel.append(link)
      }
    } else {
      for (const [role, info] of Object.entries(state.reading)) {
        const item = entries.find((x) => x.uid === 'guide.' + role)
        if (!item) continue
        const link = document.createElement('a')
        link.href = item.href
        const total = item.pages ? ' / ' + item.pages : ''
        link.textContent = item.title + ' · 已读 ' + info.visited.length + total
        panel.append(link)
      }
      for (const item of entries.filter((x) => x.kind === '岗位路径' || x.kind === '职业指南' || x.kind === '工程实践' || x.kind === '使用指南')) {
        const keys = stagesOf(item)
        const done = keys.filter((k) => state.passed.includes(k)).length
        if (!done) continue
        const link = document.createElement('a')
        link.href = item.href
        link.textContent = item.title + ' · ' + done + ' / ' + keys.length
        panel.append(link)
      }
    }
    if (!panel.childElementCount)
      panel.textContent = id === 'saved' ? '点击主题或指南页的收藏按钮，即可在这里找到它。' : '开始阅读岗位指南，或在岗位路径中勾选完成的阶段，这里会显示进度。'
  }
}
if (library) {
  const file = library.querySelector<HTMLInputElement>('#file')!
  const message = library.querySelector<HTMLElement>('#message')!
  library.querySelector('#export')!.addEventListener('click', () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }))
    a.download = 'open-ai-guide.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  })
  library.querySelector('#import')!.addEventListener('click', () => file.click())
  file.addEventListener('change', async () => {
    const f = file.files?.[0]
    if (!f) return
    try {
      if (f.size > 1000000) throw Error()
      const data = decode(await f.text())
      const { entries, topics } = await catalog()
      const all = [...entries, ...topics]
      const known = new Set([...entries.flatMap(stagesOf)])
      state.saved = [...new Set([...state.saved, ...data.saved.filter((id) => all.some((e) => e.uid === id))])]
      state.passed = [...new Set([...state.passed, ...data.passed.filter((id) => known.has(id))])]
      for (const [role, info] of Object.entries(data.reading)) {
        const cur = state.reading[role]
        if (!cur) state.reading[role] = info
        else {
          state.reading[role] = {
            last: cur.updatedAt >= info.updatedAt ? cur.last : info.last,
            visited: [...new Set([...cur.visited, ...info.visited])],
            updatedAt: Math.max(cur.updatedAt, info.updatedAt),
          }
        }
      }
      write()
      message.textContent = '已合并可识别的学习记录。'
    } catch {
      message.textContent = '无法导入，请检查备份文件与版本。'
    }
    file.value = ''
  })
  library.querySelector('#clear')!.addEventListener('click', () => {
    if (confirm('清空本机的收藏和学习进度？此操作无法撤销。')) {
      state = empty()
      write()
      message.textContent = '记录已清空。'
    }
  })
}
const article = document.querySelector<HTMLElement>('[data-guide-article]')
if (article?.dataset.guideRole && article.dataset.guidePage) {
  const role = article.dataset.guideRole
  const slug = article.dataset.guidePage
  const cur = state.reading[role] ?? { last: slug, visited: [], updatedAt: 0 }
  if (!cur.visited.includes(slug)) cur.visited.push(slug)
  cur.last = slug
  cur.updatedAt = Date.now()
  state.reading[role] = cur
  write()
}
sync()
window.addEventListener('pageshow', (e) => {
  if (e.persisted) { state = read(); sync() }
})
window.addEventListener('storage', (e) => {
  if (e.key === key) { state = read(); sync() }
})

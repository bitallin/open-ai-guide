import { catalog, type Entry } from './client'
import legacy from '../data/legacy.json'
import { plan } from './plan'
const migrated = new Map(
  Object.entries(legacy).map(([id, item]) => [
    id,
    item.target.replace(/^path\.(.+)\?focus=/, 'focus.$1.'),
  ]),
)
const historyRows = Object.entries(legacy).flatMap(([id, item]) =>
  'stages' in item ? [{ id, title: item.title, keys: item.stages.map((key) => id + ':' + key) }] : [],
)
const key = 'guide.progress.v1'
type Progress = { version: 1; saved: string[]; passed: string[]; selected: Record<string, string> }
function decode(raw: string): Progress {
  const data = JSON.parse(raw)
  if (
    data?.version !== 1 ||
    ![data.saved, data.passed].every((v) => Array.isArray(v) && v.every((x) => typeof x === 'string'))
  )
    throw Error('invalid')
  const selected: Record<string, string> = {}
  for (const [id, value] of Object.entries(data.selected || {})) {
    if (/^path\.[a-z-]+$/.test(id) && typeof value === 'string' && /^[a-z-]+$/.test(value))
      selected[id] = value
  }
  const saved: string[] = data.saved.map((id: string) => migrated.get(id) ?? id)
  return { version: 1, saved: [...new Set(saved)], passed: data.passed, selected }
}
function read(): Progress {
  try {
    return decode(localStorage.getItem(key) || '')
  } catch {
    return { version: 1, saved: [], passed: [], selected: {} }
  }
}
let state = read()
function write() {
  try {
    localStorage.setItem(key, JSON.stringify(state))
  } catch {
    if (!document.querySelector('.storage-warning')) {
      const warning = document.createElement('p')
      warning.className = 'storage-warning'
      warning.textContent = '当前浏览器无法保存进度，离开本页后记录将丢失。'
      document.querySelector('main')?.prepend(warning)
    }
  }
  sync()
}
function toggle(field: 'saved' | 'passed', id: string) {
  if (activeRoute && choice) state.selected[activeRoute] = choice()
  state[field] = state[field].includes(id) ? state[field].filter((x) => x !== id) : [...state[field], id]
  write()
}
const activeRoute = document.querySelector<HTMLElement>('[data-route]')?.dataset.route
const choice = activeRoute
  ? plan((id) => {
      state.selected[activeRoute] = id
      write()
    }, state.selected[activeRoute])
  : undefined
const bookmark = document.querySelector<HTMLButtonElement>('[data-bookmark]')
const steps = document.querySelectorAll<HTMLInputElement>('[data-stage]')
bookmark?.addEventListener('click', () => toggle('saved', bookmark.dataset.bookmark!))
steps.forEach((step) =>
  step.addEventListener('change', () => toggle('passed', step.dataset.stage + ':' + step.value)),
)
function sync() {
  if (bookmark) {
    const saved = state.saved.includes(bookmark.dataset.bookmark!)
    bookmark.setAttribute('aria-pressed', String(saved))
    bookmark.querySelector('span')!.textContent = saved ? '已收藏' : '收藏'
  }
  steps.forEach((step) => (step.checked = state.passed.includes(step.dataset.stage + ':' + step.value)))
  if (library)
    renderLibrary().catch(() => {
      document.getElementById('message')!.textContent = '目录加载失败，请刷新后重试。'
    })
}
const library = document.querySelector('.library')
const stages = (item: Entry) => (item.stages || []).map((key) => item.uid + ':' + key)
async function renderLibrary() {
  const { entries, topics } = await catalog()
  for (const id of ['progress', 'saved']) {
    const panel = document.getElementById(id)!
    panel.replaceChildren()
    for (const item of id === 'saved' ? [...entries, ...topics] : entries) {
      const focus = item.focuses?.find((f) => f.id === state.selected[item.uid]) ?? item.focuses?.[0]
      const applicable = stages(item).filter(
        (key) => !item.focuses?.some((f) => key === item.uid + ':' + f.key && f !== focus),
      )
      const done = applicable.filter((s) => state.passed.includes(s)).length
      if (
        id === 'saved'
          ? !state.saved.includes(item.uid)
          : !stages(item).some((s) => state.passed.includes(s))
      )
        continue
      const link = document.createElement('a')
      link.href = item.href + (focus ? '?focus=' + focus.id : '')
      link.textContent =
        item.title +
        (focus ? ' · ' + focus.label : '') +
        (id === 'progress' ? ' · ' + done + ' / ' + applicable.length : '')
      panel.append(link)
      if (id === 'saved' && !entries.includes(item)) {
        const remove = document.createElement('button')
        remove.textContent = '取消旧收藏'
        remove.addEventListener('click', () => toggle('saved', item.uid))
        panel.append(remove)
      }
    }
    if (id === 'progress') {
      for (const old of historyRows) {
        const done = old.keys.flatMap((k, i) => (state.passed.includes(k) ? [i + 1] : []))
        if (!done.length) continue
        const target = [...entries, ...topics].find((x) => x.uid === migrated.get(old.id))!
        const link = document.createElement('a')
        link.href = target.href
        link.textContent =
          '旧版记录 · ' + old.title + ' · 已完成阶段 ' + done.join('、') + '（单独保留）'
        panel.append(link)
      }
    }
    if (!panel.childElementCount)
      panel.textContent =
        id === 'saved'
          ? '点击文档标题旁的收藏按钮，即可在这里找到它。'
          : '在路线中勾选已完成的阶段，这里会显示进度。'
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
      const known = new Set([...entries.flatMap(stages), ...historyRows.flatMap((h) => h.keys)])
      state.selected = { ...data.selected, ...state.selected }
      state.saved = [
        ...new Set([
          ...state.saved,
          ...data.saved.filter((id) => [...entries, ...topics].some((e) => e.uid === id)),
        ]),
      ]
      state.passed = [...new Set([...state.passed, ...data.passed.filter((id) => known.has(id))])]
      write()
      message.textContent = '已合并可识别的学习记录。'
    } catch {
      message.textContent = '无法导入，请检查备份文件与版本。'
    }
    file.value = ''
  })
  library.querySelector('#clear')!.addEventListener('click', () => {
    if (confirm('清空本机的收藏和学习进度？此操作无法撤销。')) {
      state = { version: 1, saved: [], passed: [], selected: {} }
      write()
      message.textContent = '记录已清空。'
    }
  })
}
sync()
window.addEventListener('pageshow', (e) => {
  if (e.persisted) {
    state = read()
    sync()
  }
})
window.addEventListener('storage', (e) => {
  if (e.key === key) {
    state = read()
    sync()
  }
})

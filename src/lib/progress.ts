import { catalog, type Entry } from './client'
import legacy from '../data/knowledge/legacy.json'
const key = 'guide.progress.v1'
type Progress = { version: 1; saved: string[]; passed: string[]; selected: Record<string, string> }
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
  return { version: 1, saved, passed, selected }
}
function read(): Progress {
  try { return decode(localStorage.getItem(key) || '') } catch { return { version: 1, saved: [], passed: [], selected: {} } }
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
function sync() {
  if (bookmark) {
    const saved = state.saved.includes(bookmark.dataset.bookmark!)
    bookmark.setAttribute('aria-pressed', String(saved))
    const label = bookmark.querySelector('span')
    if (label) label.textContent = saved ? '已收藏' : '收藏'
  }
  steps.forEach((step) => (step.checked = state.passed.includes(step.dataset.stage + ':' + step.value)))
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
      panel.textContent = id === 'saved' ? '点击主题或路径页的收藏按钮，即可在这里找到它。' : '在岗位路径中勾选已完成的阶段，这里会显示进度。'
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
  if (e.persisted) { state = read(); sync() }
})
window.addEventListener('storage', (e) => {
  if (e.key === key) { state = read(); sync() }
})

import { catalog, type Entry } from './client'
const key = 'guide.progress.v1'
type Progress = { version: 1; saved: string[]; passed: string[] }
function decode(raw: string): Progress {
  const data = JSON.parse(raw)
  if (
    data?.version !== 1 ||
    ![data.saved, data.passed].every((v) => Array.isArray(v) && v.every((x) => typeof x === 'string'))
  )
    throw Error('invalid')
  return { version: 1, saved: data.saved, passed: data.passed }
}
function read(): Progress {
  try {
    return decode(localStorage.getItem(key) || '')
  } catch {
    return { version: 1, saved: [], passed: [] }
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
  state[field] = state[field].includes(id) ? state[field].filter((x) => x !== id) : [...state[field], id]
  write()
}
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
  const { entries } = await catalog()
  for (const id of ['progress', 'saved']) {
    const panel = document.getElementById(id)!
    panel.replaceChildren()
    for (const item of entries) {
      const done = stages(item).filter((s) => state.passed.includes(s)).length
      if (id === 'saved' ? !state.saved.includes(item.uid) : !done) continue
      const link = document.createElement('a')
      link.href = item.href
      link.textContent =
        item.title + (id === 'progress' ? ' · ' + done + ' / ' + item.stages?.length : '')
      panel.append(link)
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
      const { entries } = await catalog()
      const known = new Set(entries.flatMap(stages))
      state.saved = [
        ...new Set([...state.saved, ...data.saved.filter((id) => entries.some((e) => e.uid === id))]),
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
      state = { version: 1, saved: [], passed: [] }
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

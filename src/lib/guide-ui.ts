const body = document.body

/* ---------- Mobile navigation drawer ---------- */
const setNav = (open: boolean) => {
  body.classList.toggle('guide-nav-open', open)
  document.querySelectorAll<HTMLElement>('[data-guide-menu]').forEach((btn) => btn.setAttribute('aria-expanded', String(open)))
  const overlay = document.querySelector<HTMLElement>('[data-guide-overlay]')
  if (overlay) overlay.tabIndex = open ? 0 : -1
}
document.querySelectorAll<HTMLElement>('[data-guide-menu]').forEach((btn) =>
  btn.addEventListener('click', () => setNav(!body.classList.contains('guide-nav-open'))),
)
document.querySelectorAll<HTMLElement>('[data-guide-overlay]').forEach((overlay) =>
  overlay.addEventListener('click', () => setNav(false)),
)
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && body.classList.contains('guide-nav-open')) setNav(false)
})
document.querySelectorAll<HTMLAnchorElement>('#guide-sidebar a[href]').forEach((a) =>
  a.addEventListener('click', () => {
    if (window.matchMedia('(max-width: 1080px)').matches) setNav(false)
  }),
)

/* ---------- Progressive disclosure popovers (terms & atoms) ---------- */
let activePopover: { trigger: HTMLElement; panel: HTMLElement; openedAt: number } | null = null
const closePopovers = () => {
  if (!activePopover) return
  activePopover.panel.hidden = true
  activePopover.trigger.setAttribute('aria-expanded', 'false')
  activePopover = null
}
const positionPopover = (trigger: HTMLElement, panel: HTMLElement) => {
  panel.style.position = 'fixed'
  panel.style.top = '0px'
  panel.style.left = '0px'
  const rect = trigger.getBoundingClientRect()
  const gap = 8
  const margin = 12
  const width = panel.offsetWidth
  const height = panel.offsetHeight
  let left = Math.min(Math.max(margin, rect.left), Math.max(margin, window.innerWidth - width - margin))
  let top = rect.bottom + gap
  if (top + height > window.innerHeight - margin && rect.top - height - gap > margin) top = rect.top - height - gap
  panel.style.left = Math.max(margin, left) + 'px'
  panel.style.top = Math.max(margin, top) + 'px'
}
document.querySelectorAll<HTMLElement>('[data-guide-pop]').forEach((trigger) => {
  trigger.addEventListener('click', (e) => {
    e.preventDefault()
    const panel = trigger.nextElementSibling as HTMLElement | null
    if (!panel?.classList.contains('guide-popover')) return
    const open = activePopover?.trigger === trigger
    closePopovers()
    if (open) return
    panel.hidden = false
    trigger.setAttribute('aria-expanded', 'true')
    positionPopover(trigger, panel)
    activePopover = { trigger, panel, openedAt: performance.now() }
  })
})
document.addEventListener('click', (e) => {
  if (!activePopover) return
  const target = e.target as Node
  if (activePopover.trigger.contains(target) || activePopover.panel.contains(target)) return
  closePopovers()
})
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closePopovers()
})
window.addEventListener('resize', closePopovers)
window.addEventListener(
  'scroll',
  () => {
    if (!activePopover) return
    if (performance.now() - activePopover.openedAt < 180) return
    closePopovers()
  },
  { passive: true },
)

/* ---------- Mermaid rendering ---------- */
const codeLines = (pre: HTMLElement) => {
  const ecLines = pre.querySelectorAll<HTMLElement>('.ec-line')
  if (ecLines.length) return [...ecLines].map((l) => l.textContent ?? '').join('\n')
  return (pre.querySelector('code')?.textContent ?? pre.textContent ?? '').replace(/\n$/, '')
}
const upgradeMermaidBlocks = () => {
  document.querySelectorAll<HTMLElement>('.guide-prose pre').forEach((pre) => {
    const code = pre.querySelector('code')
    const isMermaid =
      pre.dataset.language === 'mermaid' ||
      pre.classList.contains('language-mermaid') ||
      !!code?.classList.contains('language-mermaid')
    if (!isMermaid) return
    const fig = document.createElement('figure')
    fig.className = 'guide-mermaid'
    const el = document.createElement('div')
    el.className = 'mermaid'
    el.dataset.source = codeLines(pre)
    fig.append(el)
    const wrapper = pre.closest('.expressive-code')
    const inner = pre.closest('figure.frame')
    if (wrapper && inner) inner.replaceWith(fig)
    else if (wrapper) wrapper.replaceWith(fig)
    else pre.replaceWith(fig)
  })
  document.querySelectorAll<HTMLElement>('.guide-prose .mermaid').forEach((el) => {
    if (!el.dataset.source) el.dataset.source = el.textContent ?? ''
  })
}
let mermaidRun = 0
const renderMermaid = async () => {
  const nodes = [...document.querySelectorAll<HTMLElement>('.guide-prose .mermaid')]
  if (!nodes.length) return
  const token = ++mermaidRun
  try {
    const mermaid = (await import('mermaid')).default
    if (token !== mermaidRun) return
    const theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'default'
    mermaid.initialize({
      startOnLoad: false,
      theme,
      securityLevel: 'strict',
      fontFamily: 'Inter, "PingFang SC", "Microsoft YaHei", sans-serif',
    })
    for (const node of nodes) {
      node.removeAttribute('data-processed')
      node.innerHTML = node.dataset.source ?? ''
    }
    await mermaid.run({ nodes: nodes.filter((n) => !n.querySelector('svg')) })
    for (const node of nodes) {
      const svg = node.querySelector('svg')
      if (!svg) continue
      node.classList.add('is-rendered')
      const source = node.dataset.source ?? ''
      const kind = /stateDiagram/i.test(source)
        ? '状态图'
        : /sequenceDiagram/i.test(source)
          ? '时序图'
          : /flowchart|graph\s/i.test(source)
            ? '流程图'
            : '结构图'
      const caption = node.closest('figure')?.querySelector('figcaption')?.textContent?.trim()
      svg.setAttribute('role', 'img')
      svg.setAttribute('aria-label', caption || 'Mermaid ' + kind)
    }
  } catch (error) {
    console.error('Mermaid render failed', error)
    for (const node of nodes) {
      if (!node.querySelector('svg')) node.classList.add('is-error')
    }
  }
}
upgradeMermaidBlocks()
if (document.querySelector('.guide-prose .mermaid')) {
  let mermaidPromise: ReturnType<typeof renderMermaid> | null = null
  const runMermaid = () => (mermaidPromise ??= renderMermaid())
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', runMermaid)
  else runMermaid()
  const observer = new MutationObserver(() => {
    mermaidPromise = null
    closePopovers()
    runMermaid()
  })
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
}

/* ---------- Scrollable code/table regions are keyboard focusable ---------- */
document.querySelectorAll<HTMLElement>('.guide-prose pre, .guide-prose table').forEach((el) => {
  if (!el.hasAttribute('tabindex')) el.tabIndex = 0
  if (el.tagName === 'TABLE' && !el.hasAttribute('aria-label')) el.setAttribute('aria-label', '数据表格')
})

/* ---------- On-page TOC active state & reading position ---------- */
if (document.querySelector('[data-guide-article]')) {
  const headings = [...document.querySelectorAll<HTMLElement>('.guide-prose :is(h2,h3)[id]')]
  const tocLinks = new Map<string, HTMLAnchorElement>()
  document.querySelectorAll<HTMLAnchorElement>('[data-toc-link]').forEach((a) => tocLinks.set(a.dataset.tocLink || '', a))
  let scheduled = false
  const update = () => {
    scheduled = false
    const scrollTop = window.scrollY
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
    const pct = Math.min(100, Math.max(0, Math.round((scrollTop / max) * 100)))
    document.querySelectorAll<HTMLElement>('[data-guide-scroll-progress]').forEach((el) => {
      el.style.width = pct + '%'
    })
    document.querySelectorAll<HTMLElement>('[data-guide-scroll-label]').forEach((el) => {
      el.textContent = pct + '%'
    })
    let current: HTMLElement | undefined
    for (const heading of headings) {
      if (heading.getBoundingClientRect().top <= 140) current = heading
      else break
    }
    tocLinks.forEach((link, id) => {
      const active = !!current && current.id === id
      link.classList.toggle('is-active', active)
      if (active) link.setAttribute('aria-current', 'location')
      else link.removeAttribute('aria-current')
    })
  }
  const schedule = () => {
    if (scheduled) return
    scheduled = true
    requestAnimationFrame(update)
  }
  window.addEventListener('scroll', schedule, { passive: true })
  window.addEventListener('resize', schedule)
  update()
}

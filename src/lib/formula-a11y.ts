// Make horizontally scrollable formulas keyboard-focusable only while they overflow.
// KaTeX display blocks and long inline formulas use overflow-x: auto on narrow screens;
// Axe's scrollable-region-focusable rule requires such regions to be reachable by Tab.
const selector = '.katex-display, .theory-prose .katex'
// KaTeX subpixel metrics report a 2px scrollWidth delta even when nothing is clipped.
const OVERFLOW_THRESHOLD = 4

function syncFormulaScroll() {
  for (const el of document.querySelectorAll<HTMLElement>(selector)) {
    const scrollable = el.scrollWidth > el.clientWidth + OVERFLOW_THRESHOLD
    const marked = el.dataset.formulaScroll === 'true'
    if (scrollable && !marked) {
      el.tabIndex = 0
      el.title = '可横向滚动查看完整公式'
      el.dataset.formulaScroll = 'true'
    } else if (!scrollable && marked) {
      el.removeAttribute('tabindex')
      el.removeAttribute('title')
      delete el.dataset.formulaScroll
    }
  }
}

let scheduled = 0
function scheduleSync() {
  if (scheduled) return
  scheduled = requestAnimationFrame(() => {
    scheduled = 0
    syncFormulaScroll()
  })
}

syncFormulaScroll()
window.addEventListener('load', scheduleSync)
window.addEventListener('resize', scheduleSync)
document.fonts?.ready.then(scheduleSync)

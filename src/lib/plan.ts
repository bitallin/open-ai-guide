// Specialty links are shareable. A direct link takes precedence over the last local choice.
export function plan(onSelect: (id: string) => void, previous?: string) {
  const options = [...document.querySelectorAll<HTMLButtonElement>('[data-option]')]
  const weekly = document.querySelector<HTMLSelectElement>('#weekly')!
  const params = new URL(location.href)
  const choice = params.searchParams.get('focus') || previous
  let selected = options.find((b) => b.dataset.option === choice) || options[0]
  function estimate() {
    const hours = Number(selected.dataset.hours)
    document.querySelector('#hours')!.textContent = String(hours)
    document.querySelector('#weeks')!.textContent = String(Math.ceil(hours / Number(weekly.value)))
  }
  function show() {
    for (const b of options) b.setAttribute('aria-pressed', String(b === selected))
    document.querySelectorAll<HTMLElement>('[data-focus]').forEach((el) => {
      el.hidden = el.dataset.focus !== selected.dataset.option
    })
    estimate()
  }
  weekly.addEventListener('change', estimate)
  for (const b of options)
    b.addEventListener('click', () => {
      selected = b
      const id = b.dataset.option!
      const next = new URL(location.href)
      next.searchParams.set('focus', id)
      history.replaceState(history.state, '', next)
      show()
      onSelect(id)
    })
  show()
  return () => selected.dataset.option!
}

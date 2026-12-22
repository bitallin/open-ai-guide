/** Resolve every published edge before indexing. Only hard prerequisites must be acyclic. */
export function validateGraph(entries) {
  const ids = new Map()
  const paths = new Set()
  for (const item of entries) {
    if (!item.uid || ids.has(item.uid)) throw Error('Missing or duplicate ID: ' + item.uid)
    if (!item.href || paths.has(item.href)) throw Error('Missing or duplicate URL: ' + item.href)
    ids.set(item.uid, item)
    paths.add(item.href)
  }
  const done = new Set()
  function visit(id, chain) {
    if (chain.includes(id)) throw Error('Cycle: ' + [...chain, id].join(' -> '))
    if (done.has(id)) return
    const item = ids.get(id)
    for (const to of [...(item.requires || []), ...(item.related || []), ...(item.next || [])]) {
      if (!ids.has(to)) throw Error('Broken link: ' + id + ' -> ' + to)
    }
    for (const to of item.requires || []) visit(to, [...chain, id])
    done.add(id)
  }
  for (const id of ids.keys()) visit(id, [])
}

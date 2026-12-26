export function normalize(text) {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s·_-]+/gu, '')
}
// Job names and "学习路线" are navigation requests. Plain technical terms favor the canonical topic.
export function rank(rows, query) {
  const normalized = normalize(query)
  if (!normalized) return []
  const suffix = /(?:学习路线|学习路径|路线|roadmap)$/
  const intent = suffix.test(normalized) || /(工程师|研究员)$/.test(normalized)
  const q = normalized.replace(suffix, '') || normalized
  const parts = query.trim().split(/\s+/).map(normalize).filter(Boolean)
  const seenRoutes = new Set()
  return rows
    .map((row) => {
      const title = normalize(row.title)
      const aliases = row.aliases.map(normalize)
      const body = normalize(row.summary)
      const terms = [title, ...aliases, body, normalize(row.context || '')]
      const isPath = row.kind === '岗位路径' || row.kind === '学习路线'
      const match =
        title === q
          ? 100
          : aliases.includes(q)
            ? 96
            : title.startsWith(q)
              ? 88
              : title.includes(q)
                ? 82
                : aliases.some((a) => a.includes(q))
                  ? 72
                  : body.includes(q)
                    ? 60
                    : parts.length > 1 && parts.every((p) => terms.some((t) => t.includes(p)))
                      ? 48
                      : 0
      return {
        row,
        score:
          match && match + (intent && isPath ? 60 : isPath ? -8 : row.kind === '学习资源' ? -12 : 0),
      }
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.row)
    .filter((row) => {
      // Keep the best matching specialty, without listing the same route for every option.
      const isPath = row.kind === '岗位路径' || row.kind === '学习路线'
      if (!isPath) return true
      const route = row.href.split('?')[0]
      if (seenRoutes.has(route)) return false
      seenRoutes.add(route)
      return true
    })
}

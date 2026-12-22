export function normalize(text) {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s·_-]+/gu, '')
}
// Prefer exact names and aliases. Rank a section ahead of a generic mention in a longer page.
export function rank(rows, query) {
  const q = normalize(query)
  if (!q) return []
  const parts = query.trim().split(/\s+/).map(normalize).filter(Boolean)
  return rows
    .map((row) => {
      const title = normalize(row.title)
      const aliases = row.aliases.map(normalize)
      const body = normalize(row.summary)
      const terms = [title, ...aliases, body]
      const score =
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
      return { row, score }
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((item) => item.row)
}

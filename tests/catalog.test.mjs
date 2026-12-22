import { readFileSync, existsSync, globSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { load } from 'cheerio'
import { gzipSync } from 'node:zlib'
import { validateGraph } from '../src/lib/graph.mjs'
import { rank } from '../src/lib/rank.mjs'
import queries from './queries.json' with { type: 'json' }

const base = process.env.BASE_PATH || '/'
const read = (p) => readFileSync('dist/' + p, 'utf8')
const { entries, topics } = JSON.parse(read('catalog.json'))
const catalog = [...entries, ...topics]
const html = new Map(globSync('**/*.html', { cwd: 'dist' }).map((f) => [f, load(read(f))]))
test('every internal href, resource and fragment resolves within base', () => {
  for (const [file, $] of html) {
    const source = 'https://example.org' + base + file.replace(/index\.html$/, '')
    assert.equal($('h1').length, 1, file)
    assert.equal($('html').attr('lang').toLowerCase(), 'zh-cn')
    const scripts = new Set()
    for (const el of $('a[href],script[src],img[src],link[href]')) {
      const raw = $(el).attr('href') ?? $(el).attr('src')
      const u = new URL(raw, source)
      if (u.origin !== 'https://example.org') continue
      assert.ok(u.pathname.startsWith(base), file + ' -> ' + u.pathname)
      const path =
        decodeURIComponent(u.pathname.slice(base.length)) +
        (u.pathname.endsWith('/') ? 'index.html' : '')
      assert.ok(existsSync('dist/' + path), file + ' -> ' + raw)
      if (u.hash)
        assert.ok(
          html
            .get(path)?.('[id]')
            .toArray()
            .some((node) => node.attribs.id === decodeURIComponent(u.hash.slice(1))),
          file + ' -> ' + u.hash,
        )
      if (el.name === 'script') scripts.add(path)
    }
    const bytes = [...scripts].reduce((n, path) => n + gzipSync(read(path)).byteLength, 0)
    assert.ok(bytes < 120 * 1024, file + ' exceeded initial JS budget')
  }
})
test('Pagefind Chinese collection, formulas, code and all catalog links', () => {
  assert.ok(
    JSON.parse(read('pagefind/pagefind-entry.json')).languages['zh-cn'].page_count >= entries.length,
  )
  for (const row of catalog) {
    const [path, slug] = row.href.slice(base.length).split('#')
    const $ = html.get(path + 'index.html')
    assert.ok($, path)
    if (slug) assert.equal($('#' + slug).length, 1, row.href)
  }
  assert.ok(html.get('guide/start/index.html')('math').length)
  assert.ok(html.get('guide/contribute/index.html')('pre code').length)
})
test('graph rejects dangling, duplicate and cyclic prerequisites but allows mutual suggestions', () => {
  const a = { uid: 'a', href: '/a', requires: ['b'] },
    b = { uid: 'b', href: '/b' }
  assert.throws(() => validateGraph([a]), /Broken link/)
  assert.throws(() => validateGraph([a, a]), /duplicate ID/)
  assert.throws(() => validateGraph([a, { ...b, requires: ['a'] }]), /Cycle/)
  assert.doesNotThrow(() =>
    validateGraph([
      { ...a, related: ['b'] },
      { ...b, related: ['a'] },
    ]),
  )
})
for (const name of ['development', 'regression']) {
  test(name + ' Chinese search Hit@3 and MRR', () => {
    const rows = Object.entries(queries[name])
    const misses = []
    let sum = 0
    for (const [q, target] of rows) {
      const ids = [...new Set(rank(catalog, q).map((x) => x.uid))]
      const pos = ids.indexOf(target) + 1
      if (pos) sum += 1 / pos
      if (pos < 1 || pos > 3) misses.push(q)
    }
    const n = rows.length
    console.log(name, 'Hit@3', n - misses.length, '/', n, 'MRR', (sum / n).toFixed(3), 'misses', misses)
    assert.ok((n - misses.length) / n >= 0.9)
  })
}
test('no fabricated matches', () =>
  queries.unanswered.forEach((q) => assert.deepEqual(rank(catalog, q), [])))

test('moving a referenced page preserves its ID and graph', () => {
  const moved = entries.map((item) =>
    item.uid === 'guide.start' ? { ...item, href: base + 'guide/new-start/' } : item,
  )
  validateGraph(moved)
  assert.ok(moved.some((item) => item.requires?.includes('guide.start')))
})

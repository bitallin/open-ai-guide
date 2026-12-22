import { readFileSync, existsSync, globSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { load } from 'cheerio'
import { gzipSync } from 'node:zlib'
import { validateGraph } from '../src/lib/graph.mjs'
import { rank } from '../src/lib/rank.mjs'
import legacy from '../src/data/legacy.json' with { type: 'json' }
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
    const [path, slug] = row.href.slice(base.length).split('?')[0].split('#')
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
  validateGraph([...moved, ...topics])
  assert.ok(moved.some((item) => item.requires?.includes('guide.start')))
})

test('one canonical map, four routes, and no orphaned redirects in the sitemap', () => {
  const map = html.get('learn/index.html')
  assert.equal(map('.directory .domain').length, 5)
  assert.equal(map('.chapter-link').length, 20)
  assert.equal(map('.foundation a').length, 4)
  assert.equal(html.get('paths/index.html')('.route-grid .path-card').length, 4)
  assert.equal(topics.filter((t) => t.uid.startsWith('topic.')).length, 56)
  const sitemap = read('sitemap-0.xml')
  for (const [id, item] of Object.entries(legacy)) {
    const target = item.target.replace(/^path\.(.+)\?focus=/, 'focus.$1.')
    assert.ok(
      catalog.some((e) => e.uid === target),
      id,
    )
    if (item.target === id) continue
    const path = id.replace(/^path\./, 'paths/').replace(/^learn\./, 'learn/') + '/'
    const page = html.get(path + 'index.html')
    assert.equal(page('meta[name=robots]').attr('content'), 'noindex')
    assert.equal(page('a').attr('href'), catalog.find((e) => e.uid === target).href, id)
    assert.ok(!sitemap.includes(base + path + '</loc>'), path)
  }
})
test('intent distinguishes a concept, a specialty and a route', () => {
  const rl = rank(catalog, '强化学习').filter((x) => x.kind === '学习路线')
  assert.deepEqual(
    rl.map((x) => x.uid),
    ['focus.alignment.rl'],
  )
  for (const [q, id] of Object.entries(queries.intent)) assert.equal(rank(catalog, q)[0]?.uid, id, q)
})

test('practice chapters lead to tested labs and return to the corresponding specialty', () => {
  for (const [track, steps, focus] of [
    ['train', ['decoder', 'experiment', 'diagnosis', 'review'], 'focus.pretraining.model'],
    ['agent', ['loop', 'experiment', 'recovery', 'review'], 'focus.applications.harness'],
  ]) {
    for (const [index, name] of steps.entries()) {
      const entry = entries.find((item) => item.uid === track + '.' + name)
      const $ = html.get(entry.href.slice(base.length) + 'index.html')
      assert.equal(entry.kind, '工程实践')
      assert.deepEqual(entry.next, [index < 3 ? track + '.' + steps[index + 1] : focus])
      assert.equal($('.lab-progress [aria-current=step]').attr('href'), entry.href)
      assert.equal($('.katex-error').length, 0)
      if (name === 'experiment')
        assert.equal($('.kit a').attr('href'), base + 'downloads/guide-labs.zip')
      if (name === 'review') assert.equal($('main details summary').length, 4)
      if (name === 'decoder') assert.ok($('math').length > 4)
    }
  }
})

test('the downloadable reference matches the current CPU implementation', async () => {
  const { createHash } = await import('node:crypto')
  const ref = JSON.parse(readFileSync('labs/reference.json', 'utf8'))
  for (const key of ['train-17', 'train-29', 'train-41', 'agent-17']) {
    const { manifest, report } = ref[key]
    assert.equal(report.passed, true)
    for (const [name, hash] of Object.entries(manifest.source)) {
      const actual = createHash('sha256')
        .update(readFileSync('labs/lab/' + name))
        .digest('hex')
      assert.equal(actual, hash, 'Regenerate and review the reference for ' + key + ': ' + name)
    }
    if (key.startsWith('train-')) {
      assert.equal(report.trained_tokens, ref['train-17'].report.trained_tokens)
      assert.equal(ref[key].probe.novel.count, 1622)
    }
  }
  assert.deepEqual(
    readFileSync('dist/downloads/guide-labs.zip'),
    readFileSync('public/downloads/guide-labs.zip'),
  )
})

import { readFileSync, existsSync, globSync, readdirSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { load } from 'cheerio'
import { gzipSync } from 'node:zlib'
import { validateGraph } from '../src/lib/graph.mjs'
import { rank } from '../src/lib/rank.mjs'
import legacy from '../src/data/knowledge/legacy.json' with { type: 'json' }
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
      const path = decodeURIComponent(u.pathname.slice(base.length)) + (u.pathname.endsWith('/') ? 'index.html' : '')
      assert.ok(existsSync('dist/' + path), file + ' -> ' + raw)
      if (u.hash)
        assert.ok(
          html.get(path)?.('[id]').toArray().some((node) => node.attribs.id === decodeURIComponent(u.hash.slice(1))),
          file + ' -> ' + u.hash,
        )
      if (el.name === 'script') scripts.add(path)
    }
    const bytes = [...scripts].reduce((n, path) => n + gzipSync(read(path)).byteLength, 0)
    assert.ok(bytes < 120 * 1024, file + ' exceeded initial JS budget')
  }
})

test('Pagefind Chinese collection, formulas, code and all catalog links', () => {
  const lang = JSON.parse(read('pagefind/pagefind-entry.json')).languages['zh-cn']
  assert.ok(lang.page_count >= 250, 'pagefind pages ' + lang.page_count)
  for (const row of catalog) {
    const [path, slug] = row.href.slice(base.length).split('?')[0].split('#')
    const $ = html.get(path + 'index.html')
    assert.ok($, path)
    if (slug) assert.equal($('[id="' + slug + '"]').length, 1, row.href)
  }
  assert.ok(html.get('practice/train/decoder/index.html')('math').length)
  assert.ok(html.get('guide/contribute/index.html')('pre code').length)
})

test('graph rejects dangling, duplicate and cyclic prerequisites but allows mutual suggestions', () => {
  const a = { uid: 'a', href: '/a', requires: ['b'] },
    b = { uid: 'b', href: '/b' }
  assert.throws(() => validateGraph([a]), /Broken link/)
  assert.throws(() => validateGraph([a, a]), /duplicate ID/)
  assert.throws(() => validateGraph([a, { ...b, requires: ['a'] }]), /Cycle/)
  assert.doesNotThrow(() => validateGraph([{ ...a, related: ['b'] }, { ...b, related: ['a'] }]))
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
      if (pos < 1 || pos > 3) misses.push(q + ' => ' + ids.slice(0, 3).join(','))
    }
    const n = rows.length
    console.log(name, 'Hit@3', n - misses.length, '/', n, 'MRR', (sum / n).toFixed(3), 'misses', misses)
    assert.ok((n - misses.length) / n >= 0.9)
  })
}
test('no fabricated matches', () => queries.unanswered.forEach((q) => assert.deepEqual(rank(catalog, q), [])))
test('intent distinguishes a concept, a storyline and a career path', () => {
  for (const [q, id] of Object.entries(queries.intent)) assert.equal(rank(catalog, q)[0]?.uid, id, q)
})

test('moving a referenced page preserves its ID and graph', () => {
  const moved = entries.map((item) => (item.uid === 'guide.start' ? { ...item, href: base + 'guide/new-start/' } : item))
  validateGraph([...moved, ...topics])
  assert.ok(moved.some((item) => item.requires?.includes('guide.start')))
})

test('knowledge tree, storylines, paths, resources and coverage are published', () => {
  const map = html.get('learn/index.html')
  assert.equal(map('details.tree-domain').length, 6)
  const topicEntries = topics.filter((t) => t.uid.startsWith('topic.'))
  assert.ok(topicEntries.length >= 180)
  const units = topics.filter((t) => t.uid.startsWith('unit.'))
  assert.ok(units.length >= 550)
  const storyEntries = topics.filter((t) => t.uid.startsWith('story.'))
  assert.ok(storyEntries.length >= 25)
  const storyPages = [...html.keys()].filter((f) => f.startsWith('storylines/') && f !== 'storylines/index.html')
  assert.ok(storyPages.length >= 25)
  for (const f of storyPages.slice(0, 5)) assert.equal(html.get(f)('.stage').length, 9, f)
  const domainPages = [...html.keys()].filter((f) => /^learn\/[a-z]+\/index\.html$/.test(f) && f !== 'learn/index.html' && !(f.split('/')[1] in legacy.learnPages))
  assert.equal(domainPages.length, 6)
  assert.ok(domainPages.every((f) => html.get(f)('.crumbs').length === 1))
  const topicPages = [...html.keys()].filter((f) => /^learn\/[a-z]+\/[a-z]+\/[a-z0-9-]+\/index\.html$/.test(f))
  assert.equal(topicPages.length, topicEntries.length)
  for (const f of topicPages.slice(0, 10)) {
    const $ = html.get(f)
    assert.equal($('.crumbs').length, 1, f)
    assert.ok($('.unit-card').length >= 3, f)
    assert.ok($('.relation-card').length >= 4, f)
  }
  const pathPages = [...html.keys()].filter((f) => /^paths\/[a-z0-9-]+\/index\.html$/.test(f) && f !== 'paths/index.html' && !(f.split('/')[1] in legacy.pathPages && f.split('/')[1] !== legacy.pathPages[f.split('/')[1]]))
  assert.ok(pathPages.length >= 14)
  for (const f of pathPages.slice(0, 4)) {
    const $ = html.get(f)
    assert.ok($('.prereq-panel').length === 1, f)
    assert.ok($('.path-stage').length >= 3, f)
    assert.ok($('.interview-list li').length >= 5, f)
    assert.ok($('.mastery-card').length >= 3, f)
  }
  const res = html.get('resources/index.html')
  assert.ok(res('.source-row').length >= 100)
  const cov = html.get('coverage/index.html')
  assert.ok(cov('.coverage-table').length >= 2)
  assert.ok(cov('.notice:not(.error)').length === 1)
})

test('foundations theory handbook renders every unit, topic and branch page', () => {
  const fndTopics = topics.filter((t) => t.uid.startsWith('topic.fnd.'))
  const fndUnits = topics.filter((t) => t.uid.startsWith('unit.fnd.'))
  const assertNoRawMath = ($, label) => {
    const prose = $('.theory-prose').clone()
    prose.find('.katex, code, pre, script, style, svg').remove()
    const text = prose.text()
    assert.ok(!text.includes('$'), `${label}: unrendered $ in visible text`)
    assert.doesNotMatch(text, /\\[A-Za-z]+/, `${label}: unrendered TeX command`)
  }
  assert.equal(fndTopics.length, 34)
  assert.equal(fndUnits.length, 155)
  for (const u of fndUnits) {
    const [path] = u.href.slice(base.length).split('#')
    const $ = html.get(path + 'index.html')
    assert.ok($, 'missing unit page ' + u.uid)
    assert.equal($('h1').length, 1, u.uid)
    assert.equal($('.unit-layout').length, 1, u.uid)
    assert.equal($('.toc-box').length, 1, u.uid)
    assert.equal($('.katex-error').length, 0, u.uid)
    assertNoRawMath($, u.uid)
    assert.ok($('.relation-card').length >= 2, u.uid)
  }
  for (const t of fndTopics) {
    const [path] = t.href.slice(base.length).split('#')
    const $ = html.get(path + 'index.html')
    assert.ok($, 'missing topic page ' + t.uid)
    assert.equal($('.six-dim').length, 1, t.uid)
    assert.equal($('.katex-error').length, 0, t.uid)
    assertNoRawMath($, t.uid)
  }
  for (const b of ['math', 'ml', 'dl', 'nlp', 'eng']) {
    const $ = html.get('learn/foundations/' + b + '/index.html')
    assert.ok($, 'missing branch page ' + b)
    assert.equal($('.six-block').length, 6, b)
    assert.ok($('.dep-layer').length >= 1, b)
    assert.equal($('.katex-error').length, 0, b)
    assertNoRawMath($, b)
  }
  const domain = html.get('learn/foundations/index.html')
  assert.ok(domain('.theory-domain-intro').length >= 1)
  assertNoRawMath(domain, 'foundations')
  const css = domain('link[rel=stylesheet]')
    .map((_, el) => domain(el).attr('href'))
    .get()
    .filter((href) => href && !/^https?:/.test(href))
    .map((href) => read(href.slice(base.length).replace(/^\//, '')))
    .join('\n')
  assert.match(css, /\.katex-mathml/, 'handbook pages must load KaTeX stylesheet')
})

test('legacy URLs redirect with noindex and stay out of the sitemap', () => {
  const sitemap = read('sitemap-0.xml')
  const oldLearn = Object.keys(legacy.learnPages).map((s) => 'learn/' + s + '/')
  const oldPaths = Object.entries(legacy.pathPages).filter(([s, t]) => s !== t).map(([s]) => 'paths/' + s + '/')
  for (const path of [...oldLearn, ...oldPaths]) {
    const page = html.get(path + 'index.html')
    assert.ok(page, 'missing legacy page ' + path)
    assert.equal(page('meta[name=robots]').attr('content'), 'noindex')
    assert.ok(page('script').text().includes('location.replace'))
    assert.ok(!sitemap.includes(base + path + '</loc>'), path)
  }
  for (const [old, target] of Object.entries(legacy.topics))
    assert.ok(catalog.some((e) => e.uid === 'topic.' + target), old)
})

test('practice chapters lead to tested labs and return to the corresponding path', () => {
  for (const [track, steps, target] of [
    ['train', ['decoder', 'experiment', 'diagnosis', 'review'], 'path.pretraining'],
    ['agent', ['loop', 'experiment', 'recovery', 'review'], 'path.agent-harness'],
  ]) {
    for (const [index, name] of steps.entries()) {
      const entry = entries.find((item) => item.uid === track + '.' + name)
      const $ = html.get(entry.href.slice(base.length) + 'index.html')
      assert.equal(entry.kind, '工程实践')
      assert.deepEqual(entry.next, [index < 3 ? track + '.' + steps[index + 1] : target])
      assert.equal($('.lab-progress [aria-current=step]').attr('href'), entry.href)
      assert.equal($('.katex-error').length, 0)
      if (name === 'experiment') assert.equal($('.kit a').attr('href'), base + 'downloads/guide-labs.zip')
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
      const actual = createHash('sha256').update(readFileSync('labs/lab/' + name)).digest('hex')
      assert.equal(actual, hash, 'Regenerate and review the reference for ' + key + ': ' + name)
    }
    if (key.startsWith('train-')) {
      assert.equal(report.trained_tokens, ref['train-17'].report.trained_tokens)
      assert.equal(ref[key].probe.novel.count, 1622)
    }
  }
  assert.deepEqual(readFileSync('dist/downloads/guide-labs.zip'), readFileSync('public/downloads/guide-labs.zip'))
})

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { load } from 'cheerio'
import { validateCareer, profile, model, learning, interview, frontier, allCapabilities, capabilityById, questionById, stageById, sections } from '../src/lib/careers.ts'

test('pretraining career guide data is complete and internally consistent', () => {
  const r = validateCareer()
  assert.deepEqual(r.errors, [])
  assert.deepEqual(r.warnings, [])
  assert.equal(r.stats.domains, 7)
  assert.equal(r.stats.modules, 21)
  assert.equal(r.stats.capabilities, 35)
  assert.equal(r.stats.topics, 78)
  assert.equal(r.stats.questions, 36)
  assert.equal(r.stats.roadmaps, 5)
  assert.equal(r.stats.frontier, 10)
  assert.equal(r.stats.pathAligned, 78)
  assert.equal(r.coverage.withTopics, 35)
  assert.equal(r.coverage.withQuestion, 35)
  assert.equal(r.coverage.allTopicsPublished, true)
})

test('every capability has knowledge, objective, check, stage and interview mapping', () => {
  for (const c of allCapabilities) {
    assert.ok(c.topics.length >= 2, c.id + ' topics')
    for (const t of c.topics) assert.ok(capabilityById.size > 0 && t.includes('.'), c.id + ' topic ' + t)
    assert.ok(c.objective.length >= 20, c.id + ' objective')
    assert.ok(c.check.length >= 20, c.id + ' check')
    assert.ok(c.stage, c.id + ' stage')
    assert.ok(c.questions.length >= 1, c.id + ' questions')
    for (const q of c.questions) assert.ok(questionById.has(q), c.id + ' dangling question ' + q)
  }
})

test('four levels and 4x rating scale are fully specified', () => {
  assert.deepEqual(model.levels.map((l) => l.id), ['L1', 'L2', 'L3', 'L4'])
  for (const l of model.levels) {
    for (const k of ['scope', 'autonomy', 'deliverable', 'evidence']) assert.ok(l[k].length > 20, l.id + ' ' + k)
    assert.ok(l.boundary.length > 10, l.id + ' boundary')
  }
  assert.equal(model.ratingScale.length, 5)
  for (const c of allCapabilities) {
    assert.equal(c.rating.length, 4)
    assert.ok(c.rating.every((x) => x >= 0 && x <= 4))
  }
})

test('seven learning stages cover all capabilities with five outcome kinds and gates', () => {
  assert.equal(learning.stages.length, 7)
  const seen = new Set()
  for (const s of learning.stages) {
    for (const c of s.capabilities) {
      assert.ok(!seen.has(c), c + ' duplicated across stages')
      seen.add(c)
    }
    for (const k of ['explain', 'derive', 'analyze', 'compare', 'judge']) {
      assert.ok(s.outcomes[k].length >= 2, s.id + ' outcome ' + k)
    }
    assert.ok(s.gate.length >= 2, s.id + ' gates')
  }
  assert.equal(seen.size, allCapabilities.length)
  for (const s of learning.stages) assert.equal(stageById.get(s.id).id, s.id)
})

test('five roadmaps have different entries and cover every stage', () => {
  assert.equal(learning.roadmaps.length, 5)
  const ids = new Set(learning.roadmaps.map((r) => r.id))
  assert.equal(ids.size, 5)
  const seen = new Set(learning.roadmaps.flatMap((r) => r.stages.map((s) => s.stage)))
  for (const s of learning.stages) assert.ok(seen.has(s.id), 'roadmap missing ' + s.id)
  assert.ok(learning.diagnostic.tiers.flatMap((t) => t.items).length >= 9)
})

test('interview bank has six categories, deep answers, followups and no orphan mappings', () => {
  assert.equal(interview.questions.length, 36)
  assert.equal(interview.categories.length, 6)
  for (const c of interview.categories) {
    const qs = interview.questions.filter((q) => q.category === c.id)
    assert.ok(qs.length >= 6, c.id + ' count ' + qs.length)
  }
  for (const q of interview.questions) {
    assert.ok(q.answer.join('').length >= 180, q.id + ' answer length')
    assert.ok(q.keyPoints.length >= 3, q.id + ' keypoints')
    assert.ok(q.followups.length >= 1, q.id + ' followups')
    assert.ok(q.pitfalls.length >= 1, q.id + ' pitfalls')
    assert.ok(q.topics.length >= 1, q.id + ' topics')
    for (const t of q.topics) assert.ok(capabilityById.size > 0 && t.includes('.'), q.id + ' topic')
  }
})

test('career directions map adjacent roles to capability growth and a path', () => {
  assert.equal(profile.careerDirections.length, 6)
  for (const d of profile.careerDirections) {
    assert.ok(d.next.length >= 4, d.id + ' capabilities')
    assert.ok(d.adjacent && d.evidence && d.risk, d.id)
    for (const c of d.next) assert.ok(capabilityById.has(c), d.id + ' ' + c)
  }
})

test('frontier covers current themes with evidence, open questions and capability links', () => {
  assert.equal(frontier.frontier.length, 10)
  for (const f of frontier.frontier) {
    assert.ok(f.evidence.length >= 2, f.id + ' evidence')
    assert.ok(f.openQuestions.length >= 2, f.id + ' open questions')
    assert.ok(f.signals.length >= 2, f.id + ' signals')
    assert.ok(f.capabilities.length >= 2, f.id + ' capabilities')
  }
})

test('career guide pages are built, accessible and expose all sections', (t) => {
  if (!existsSync('dist/careers/index.html')) return t.skip('dist not built')
  const pages = ['careers', ...sections.map((s) => 'careers/pretraining-engineer/' + (s.slug ? s.slug + '/' : ''))]
  for (const p of pages) {
    const file = 'dist/' + p + (p.endsWith('/') ? '' : '/') + 'index.html'
    const html = readFileSync(file, 'utf8')
    const $ = load(html)
    assert.equal($('h1').length, 1, p + ' h1')
    if (p.startsWith('careers/pretraining-engineer')) assert.equal($('.career-nav a').length, sections.length, p + ' nav')
    assert.ok($('main').text().length > (p === 'careers' ? 900 : 1500), p + ' content')
    assert.equal($('.katex-error').length, 0, p + ' katex')
    assert.ok(!$('main').text().includes('undefined'), p + ' undefined')
    assert.ok(!$('main').text().includes('[object Object]'), p + ' object')
  }
  const overview = load(readFileSync('dist/careers/pretraining-engineer/index.html', 'utf8'))
  assert.equal(overview('.career-boundary').length, profile.boundaries.length)
  assert.equal(overview('.career-flow > li').length, profile.workflow.length)
  const comp = load(readFileSync('dist/careers/pretraining-engineer/competency/index.html', 'utf8'))
  assert.equal(comp('.career-cap-card').length, 35)
  const interviewPage = load(readFileSync('dist/careers/pretraining-engineer/interview/index.html', 'utf8'))
  assert.equal(interviewPage('.career-question').length, 36)
  assert.equal(interviewPage('.katex-display').length, 6)
  const matrix = load(readFileSync('dist/careers/pretraining-engineer/matrix/index.html', 'utf8'))
  assert.equal(matrix('.career-matrix tbody tr:not(.matrix-group)').length, 35)
  const roadmap = load(readFileSync('dist/careers/pretraining-engineer/roadmap/index.html', 'utf8'))
  assert.equal(roadmap('.career-playbook-steps').length, 6)
  assert.equal(roadmap('.career-diag-tier').length, 3)
  const outcome = load(readFileSync('dist/careers/pretraining-engineer/outcomes/index.html', 'utf8'))
  assert.equal(outcome('.career-outcome').length, 7)
  assert.equal(outcome('input[data-stage="career.pretraining"]').length, 7)
})

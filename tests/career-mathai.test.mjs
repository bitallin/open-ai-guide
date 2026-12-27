import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { load } from 'cheerio'
import { validateCareer, profile, model, learning, evolution, interview, frontier, allCapabilities, capabilityById, questionById, stageById, sections } from '../src/lib/careers-mathai.ts'

test('Math & AI Foundations Researcher career guide data is complete and internally consistent', () => {
  const r = validateCareer()
  assert.deepEqual(r.errors, [])
  assert.deepEqual(r.warnings, [])
  assert.equal(r.stats.domains, 8)
  assert.equal(r.stats.modules, 16)
  assert.equal(r.stats.capabilities, 48)
  assert.equal(r.stats.must, 26)
  assert.equal(r.stats.focus, 19)
  assert.equal(r.stats.advanced, 3)
  assert.equal(r.stats.elective, 0)
  assert.equal(r.stats.topics, 47)
  assert.equal(r.stats.units, 220)
  assert.equal(r.stats.stages, 8)
  assert.equal(r.stats.questions, 36)
  assert.equal(r.stats.roadmaps, 5)
  assert.equal(r.stats.frontier, 10)
  assert.equal(r.stats.graphEdges, 97)
  assert.equal(r.stats.graphHard, 57)
  assert.equal(r.stats.pathAligned, 47)
  assert.equal(r.coverage.withTopics, 48)
  assert.equal(r.coverage.withObjective, 48)
  assert.equal(r.coverage.withCheck, 48)
  assert.equal(r.coverage.withQuestion, 48)
  assert.equal(r.coverage.withStage, 48)
  assert.equal(r.coverage.allTopicsPublished, true)
})

test('every mathai capability has knowledge, objective, check, stage and interview mapping', () => {
  for (const c of allCapabilities) {
    assert.ok(c.topics.length >= 2, c.id + ' topics')
    assert.ok(c.statement.length >= 20, c.id + ' statement')
    assert.ok(c.objective.length >= 20, c.id + ' objective')
    assert.ok(c.check.length >= 20, c.id + ' check')
    assert.ok(c.failure.length >= 15, c.id + ' failure')
    assert.ok(c.stage, c.id + ' stage')
    assert.ok(c.questions.length >= 1, c.id + ' questions')
    for (const q of c.questions) assert.ok(questionById.has(q), c.id + ' dangling question ' + q)
    assert.equal(Object.keys(stageById.get(c.stage.id).outcomes).length, 5)
  }
  assert.equal(capabilityById.size, 48)
})

test('four levels, 5-point rating scale and acyclic graph are fully specified', () => {
  assert.deepEqual(model.levels.map((l) => l.id), ['L1', 'L2', 'L3', 'L4'])
  for (const l of model.levels) {
    for (const k of ['scope', 'autonomy', 'deliverable', 'evidence']) assert.ok(l[k].length > 20, l.id + ' ' + k)
    assert.ok(l.boundary.length > 10, l.id + ' boundary')
  }
  assert.equal(model.ratingScale.length, 5)
  for (const c of allCapabilities) {
    assert.equal(c.rating.length, 4)
    assert.ok(c.rating.every((x) => x >= 0 && x <= 4))
    if (c.importance === 'must') assert.ok(c.rating[1] >= 2, c.id + ' must L2')
    if (c.importance === 'focus') assert.ok(c.rating[2] >= 2, c.id + ' focus L3')
    if (c.importance === 'advanced' || c.importance === 'elective') assert.ok(c.rating[3] >= 2, c.id + ' advanced L4')
  }
  const edges = model.graph.edges
  assert.equal(edges.length, 97)
  assert.equal(edges.filter((e) => e.type === 'hard').length, 57)
  const stageOrder = new Map(learning.stages.map((s, i) => [s.id, i]))
  const forward = edges.every((e) => {
    const a = capabilityById.get(e.from).stage.id
    const b = capabilityById.get(e.to).stage.id
    return stageOrder.get(a) <= stageOrder.get(b)
  })
  assert.ok(forward, 'all capability edges must move forward in capability/stage order')
  assert.ok(edges.every((e) => e.from !== e.to), 'capability graph has self loops')
})

test('eight learning stages cover all capabilities with five outcome kinds and gates', () => {
  assert.equal(learning.stages.length, 8)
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
    assert.ok(s.commonFailure.length > 10, s.id + ' commonFailure')
  }
  assert.equal(seen.size, allCapabilities.length)
  for (const s of learning.stages) assert.equal(stageById.get(s.id).id, s.id)
  assert.deepEqual(learning.stages.map((s) => s.id), ['S0', 'S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7'])
})

test('five roadmaps have different entries, 15 diagnostic items and six playbooks', () => {
  assert.equal(learning.roadmaps.length, 5)
  assert.equal(new Set(learning.roadmaps.map((r) => r.id)).size, 5)
  for (const r of learning.roadmaps) {
    assert.equal(r.stages.length, 8, r.id + ' stages')
    for (const st of r.stages) assert.ok(st.emphasis && st.skipIf && st.gate, r.id + ' stage fields')
    assert.ok(r.fitSignals.length >= 3, r.id + ' fit signals')
    assert.ok(r.pitfalls.length >= 2, r.id + ' pitfalls')
  }
  assert.equal(learning.diagnostic.tiers.flatMap((t) => t.items).length, 15)
  assert.equal(learning.playbooks.length, 6)
  for (const pb of learning.playbooks) {
    assert.ok(pb.steps.length >= 4, pb.id + ' steps')
    for (const st of pb.steps) assert.ok(st.capabilities.length >= 1, pb.id + ' step caps')
    assert.ok(pb.antiPatterns.length >= 2, pb.id + ' anti-patterns')
    assert.ok(pb.decision && pb.decision.length > 10, pb.id + ' decision')
  }
})

test('interview bank has six categories, deep answers, formulas, followups and no orphan mappings', () => {
  assert.equal(interview.questions.length, 36)
  assert.equal(interview.categories.length, 6)
  for (const c of interview.categories) {
    const qs = interview.questions.filter((q) => q.category === c.id)
    assert.equal(qs.length, 6, c.id + ' count ' + qs.length)
  }
  for (const q of interview.questions) {
    assert.ok(q.answer.join('').length >= 180, q.id + ' answer length')
    assert.ok(q.keyPoints.length >= 3, q.id + ' keypoints')
    assert.ok(q.followups.length >= 1, q.id + ' followups')
    assert.ok(q.pitfalls.length >= 1, q.id + ' pitfalls')
    assert.ok(q.topics.length >= 1, q.id + ' topics')
    for (const t of q.topics) assert.ok(t.includes('.'), q.id + ' topic')
  }
  const derivations = interview.questions.filter((q) => q.category === 'D')
  assert.equal(derivations.length, 6)
  for (const q of derivations) assert.ok(q.formula && q.formula.length > 10, q.id + ' formula')
  const referenced = new Set(allCapabilities.flatMap((c) => c.questions))
  assert.equal(referenced.size, 36, 'all 36 questions should be referenced by capabilities')
  assert.equal(interview.questions.filter((q) => q.formula).length, 14, '14 questions carry explicit formulas')
})

test('profile boundaries, workflow, directions, evolution and frontier are complete', () => {
  assert.equal(profile.responsibility.length, 8)
  assert.equal(profile.boundaries.length, 7)
  for (const b of profile.boundaries) assert.ok(b.mathaiOwns && b.theyOwn && b.handoff && b.confusion, b.role)
  assert.equal(profile.workflow.length, 8)
  for (const w of profile.workflow) assert.ok(w.capabilities.length >= 1 && capabilityById.has(w.capabilities[0]), w.title)
  assert.equal(profile.deliverables.length, 8)
  assert.equal(profile.metrics.length, 8)
  assert.equal(profile.trends.length, 8)
  assert.equal(profile.evidence.length, 32)
  assert.ok(profile.evidence.every((e) => e.grade === 'A' && e.url.startsWith('https://')))
  assert.equal(profile.careerDirections.length, 6)
  for (const d of profile.careerDirections) {
    assert.ok(d.next.length >= 3, d.id + ' capabilities')
    assert.ok(d.adjacent && d.evidence && d.risk, d.id)
    for (const c of d.next) assert.ok(capabilityById.has(c), d.id + ' ' + c)
  }
  assert.equal(evolution.eras.length, 6)
  assert.equal(evolution.threads.length, 4)
  assert.equal(frontier.frontier.length, 10)
  for (const f of frontier.frontier) {
    assert.ok(f.evidence.length >= 2, f.id + ' evidence')
    assert.ok(f.openQuestions.length >= 2, f.id + ' open questions')
    assert.ok(f.signals.length >= 2, f.id + ' signals')
    assert.ok(f.practice.length >= 1, f.id + ' practice')
    assert.ok(f.capabilities.length >= 2, f.id + ' capabilities')
  }
})

test('Math & AI Foundations Researcher career guide pages are built, accessible and expose all sections', (t) => {
  if (!existsSync('dist/careers/math-ai-foundations/index.html')) return t.skip('dist not built')
  const pages = ['careers', ...sections.map((s) => 'careers/math-ai-foundations/' + (s.slug ? s.slug + '/' : ''))]
  for (const p of pages) {
    const file = 'dist/' + p + (p.endsWith('/') ? '' : '/') + 'index.html'
    const html = readFileSync(file, 'utf8')
    const $ = load(html)
    assert.equal($('h1').length, 1, p + ' h1')
    if (p.startsWith('careers/math-ai-foundations')) assert.equal($('.career-nav a').length, sections.length, p + ' nav')
    assert.ok($('main').text().length > (p === 'careers' ? 1200 : 1500), p + ' content')
    assert.equal($('.katex-error').length, 0, p + ' katex')
    assert.ok(!$('main').text().includes('undefined'), p + ' undefined')
    assert.ok(!$('main').text().includes('[object Object]'), p + ' object')
  }
  const overview = load(readFileSync('dist/careers/math-ai-foundations/index.html', 'utf8'))
  assert.equal(overview('.career-boundary').length, profile.boundaries.length)
  assert.equal(overview('.career-flow > li').length, profile.workflow.length)
  const comp = load(readFileSync('dist/careers/math-ai-foundations/competency/index.html', 'utf8'))
  assert.equal(comp('.career-cap-card').length, 48)
  assert.equal(comp('.career-level-card').length, 4)
  assert.equal(comp('.career-domain-card').length, 8)
  const tree = load(readFileSync('dist/careers/math-ai-foundations/knowledge-tree/index.html', 'utf8'))
  assert.equal(tree('.career-tree-domain').length, 8)
  const prereq = load(readFileSync('dist/careers/math-ai-foundations/prerequisites/index.html', 'utf8'))
  assert.equal(prereq('.career-graph svg').length, 1)
  const interviewPage = load(readFileSync('dist/careers/math-ai-foundations/interview/index.html', 'utf8'))
  assert.equal(interviewPage('.career-question').length, 36)
  assert.equal(interviewPage('.katex-display').length, 14)
  const matrix = load(readFileSync('dist/careers/math-ai-foundations/matrix/index.html', 'utf8'))
  assert.equal(matrix('.career-matrix tbody tr:not(.matrix-group)').length, 48)
  const roadmap = load(readFileSync('dist/careers/math-ai-foundations/roadmap/index.html', 'utf8'))
  assert.equal(roadmap('.career-playbook-steps').length, 6)
  assert.equal(roadmap('.career-diag-tier').length, 3)
  assert.ok(roadmap('.career-route-card:not([id^="PB"])').length >= 5)
  const outcome = load(readFileSync('dist/careers/math-ai-foundations/outcomes/index.html', 'utf8'))
  assert.equal(outcome('.career-outcome').length, 8)
  assert.equal(outcome('input[data-stage="career.mathai"]').length, 8)
  const frontierPage = load(readFileSync('dist/careers/math-ai-foundations/frontier/index.html', 'utf8'))
  assert.equal(frontierPage('.career-frontier-card').length, 10)
  const evolutionPage = load(readFileSync('dist/careers/math-ai-foundations/evolution/index.html', 'utf8'))
  assert.equal(evolutionPage('.career-evolution > li').length, 6)
  const hub = load(readFileSync('dist/careers/index.html', 'utf8'))
  assert.equal(hub('.career-role-card').length, 16)
  const path = load(readFileSync('dist/paths/foundations/index.html', 'utf8'))
  assert.ok(path('main').text().includes('完整职业指南'))
})

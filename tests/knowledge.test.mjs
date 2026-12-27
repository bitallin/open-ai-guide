import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  domains, allBranches, allTopics, allUnits, storylines, paths, sources,
  validateKnowledge, knowledgeStats, topic, pathPrerequisites, pathCoverage, prereqClosure,
  storyHref, topicHref, domainHref, sourceUsage, sourcesGrouped, legacy, resolveTopicId,
} from '../src/lib/knowledge.ts'

test('knowledge data validates: ids, fields, graph, storylines, paths, sources', () => {
  const { errors, warn } = validateKnowledge()
  assert.deepEqual(errors, [])
  assert.deepEqual(warn, [])
})

test('six domains, deep hierarchy and concrete knowledge units', () => {
  assert.equal(domains.length, 6)
  assert.ok(allBranches.length >= 25)
  assert.ok(allTopics.length >= 180)
  assert.ok(allUnits.length >= 550)
  for (const t of allTopics) {
    assert.ok(t.units.length >= 3 && t.units.length <= 8, t.id)
    assert.ok(t.summary.length >= 40, t.id)
    assert.ok(t.aliases.length >= 1, t.id)
    assert.ok(t.sources.length >= 1, t.id)
    for (const u of t.units) {
      assert.ok(u.summary.length >= 30, u.id)
      assert.ok(u.keypoints.length >= 2, u.id)
    }
  }
  for (const d of domains) assert.ok(d.branches.length >= 3, d.id)
})

test('prerequisite graph is acyclic, connected across domains, and resolved', () => {
  const s = knowledgeStats()
  assert.ok(s.hardEdges >= 150, 'hard edges ' + s.hardEdges)
  assert.ok(s.crossDomainRequires >= 20, 'cross-domain requires ' + s.crossDomainRequires)
  assert.ok(s.crossDomainRelated >= 50, 'cross-domain related ' + s.crossDomainRelated)
  for (const t of allTopics) {
    for (const r of t.requires) {
      assert.ok(topic(r), t.id + ' -> ' + r)
      assert.notEqual(r, t.id)
    }
    const closure = prereqClosure([t.id])
    assert.ok(!closure.includes(t.id), 'cycle touching ' + t.id)
  }
})

test('every branch has one complete nine-stage storyline with parallel threads', () => {
  assert.equal(storylines.length, allBranches.length)
  const keys = ['background', 'theory', 'early', 'bottleneck', 'breakthrough', 'divergence', 'mainstream', 'frontier', 'open']
  for (const s of storylines) {
    assert.equal(s.stages.length, 9, s.id)
    assert.deepEqual(s.stages.map((x) => x.key), keys, s.id)
    assert.ok(s.threads.length >= 1, s.id)
    assert.ok(s.open.length >= 2, s.id)
    assert.ok(s.sources.length >= 2, s.id)
    for (const st of s.stages) {
      assert.ok(st.summary.length >= 45, s.id + '/' + st.key)
      assert.ok(st.limitation.length >= 15, s.id + '/' + st.key)
      assert.ok(st.nodes.length >= 1, s.id + '/' + st.key)
    }
  }
})

test('career paths cover required roles, respect prerequisites and cover all topics', () => {
  const required = ['pretraining', 'data', 'posttraining', 'rl', 'researcher', 'multimodal', 'ai-infra', 'inference', 'rag-search', 'llm-app', 'agent-app', 'agent-harness', 'agent-infra', 'eval-safety', 'alignment-research']
  for (const id of required) assert.ok(paths.some((p) => p.id === id), id)
  assert.ok(paths.length >= 17)
  const covered = new Set()
  for (const p of paths) {
    const core = p.stages.flatMap((s) => s.topics)
    assert.ok(core.length >= 12, p.id + ' core ' + core.length)
    assert.deepEqual([...pathPrerequisites(p)].sort(), [...p.prerequisites].sort(), p.id)
    for (const id of pathCoverage(p)) covered.add(id)
    assert.ok(p.interview.length >= 5, p.id)
    assert.ok(p.mastery.length >= 3, p.id)
    for (const s of p.stages) assert.ok(s.criteria.length >= 2, p.id + '/' + s.key)
  }
  for (const t of allTopics) assert.ok(covered.has(t.id), 'uncovered topic ' + t.id)
})

test('sources are traceable, typed, https and actually referenced', () => {
  assert.ok(sources.length >= 100, 'sources ' + sources.length)
  const types = new Set(['course', 'paper', 'survey', 'book', 'report', 'docs', 'blog', 'standard', 'project'])
  for (const s of sources) {
    assert.match(s.url, /^https:\/\//)
    assert.ok(types.has(s.type), s.id)
    assert.ok(s.title && s.authors && s.year, s.id)
    const use = sourceUsage(s.id)
    assert.ok(use.count + use.stories + use.paths > 0, 'unused ' + s.id)
  }
  const groups = sourcesGrouped()
  assert.ok(groups.length >= 4)
  assert.equal(groups.reduce((n, g) => n + g.rows.length, 0), sources.length)
})

test('legacy identifiers resolve to new canonical topics and paths', () => {
  assert.equal(resolveTopicId('topic.M2'), 'core.arch.attention')
  assert.equal(resolveTopicId('topic.S1'), 'sys.inf.kv')
  assert.ok(topic(legacy.topics.L2))
  assert.ok(legacy.pathPages.pretraining)
})

test('URL helpers encode domain prefixes and stable hierarchy', () => {
  assert.equal(topicHref('core.arch.attention').split('/').slice(-5, -1).join('/'), 'learn/core/arch/attention')
  assert.equal(topicHref('sys.inf.kv').split('/').slice(-5, -1).join('/'), 'learn/systems/inf/kv')
  assert.equal(domainHref('foundations').endsWith('/learn/foundations/'), true)
  assert.equal(storyHref(storylines[0]).includes('/storylines/'), true)
})

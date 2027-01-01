import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync, globSync } from 'node:fs'
import { load } from 'cheerio'
import { parse as parseYaml } from 'yaml'
import {
  guideBooks,
  resolveGuideBook,
  validateGuideManifest,
  resolveAtom,
  guideHref,
  guidePageUid,
  guideBookUid,
} from '../src/lib/guides.ts'
import { roles, roleBySlug } from '../src/lib/roles.ts'

const builtBase = (process.env.BASE_PATH || '/').replace(/\/$/, '')
const contentFiles = globSync('src/content/guides/**/*.mdx')
const entries = new Map()
for (const file of contentFiles) {
  const raw = readFileSync(file, 'utf8')
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  assert.ok(match, 'frontmatter in ' + file)
  const data = parseYaml(match[1])
  const id = file.replace(/^src\/content\/guides\//, '').replace(/\.mdx$/, '')
  entries.set(id, {
    id,
    body: match[2],
    data: {
      title: data.title,
      summary: data.summary,
      updated: data.updated instanceof Date ? data.updated.toISOString().slice(0, 10) : String(data.updated),
      atoms: data.atoms ?? [],
      outcomes: data.outcomes ?? [],
      draft: data.draft ?? false,
    },
  })
}

test('guide manifest and content files are valid and complete', () => {
  assert.ok(guideBooks.length >= 1)
  for (const book of guideBooks) assert.ok(roleBySlug.has(book.role), 'unknown role ' + book.role)
  const report = validateGuideManifest(guideBooks, entries)
  assert.deepEqual(report.errors, [])
  assert.deepEqual(report.warnings, [])
  const harness = guideBooks.find((b) => b.role === 'agent-harness-engineer')
  assert.ok(harness, 'Agent Harness pilot book')
  assert.equal(harness.status, 'published')
  const resolved = resolveGuideBook(harness, entries)
  assert.equal(resolved.parts.length, 10)
  assert.equal(resolved.pages.length, 73)
  assert.deepEqual(
    resolved.parts.map((p) => p.chapters.length),
    [2, 3, 2, 5, 2, 2, 3, 3, 3, 2],
  )
  for (const page of resolved.pages) {
    assert.ok(page.atoms.length >= 2, page.slug + ' atoms')
    assert.ok(page.outcomes.length >= 2, page.slug + ' outcomes')
    assert.ok(page.summary.length >= 20, page.slug + ' summary')
    assert.ok(page.href.startsWith(guideHref('agent-harness-engineer')), page.slug + ' href')
    const entry = entries.get(page.entryId)
    assert.ok(entry, page.entryId)
    assert.ok(entry.data.title.length >= 2)
  }
  assert.equal(resolved.pages[0].prev, undefined)
  assert.equal(resolved.pages[resolved.pages.length - 1].next, undefined)
  for (let i = 1; i < resolved.pages.length; i++) {
    assert.equal(resolved.pages[i].prev.slug, resolved.pages[i - 1].slug)
    assert.equal(resolved.pages[i - 1].next.slug, resolved.pages[i].slug)
  }
  assert.ok(resolved.parts.every((p) => p.chapters.length >= 1 && p.chapters.every((c) => c.pages.length >= 1)))

  const agent = guideBooks.find((b) => b.role === 'agent-app-engineer')
  assert.ok(agent, 'Agent App book')
  assert.equal(agent.status, 'published')
  const agentResolved = resolveGuideBook(agent, entries)
  assert.equal(agentResolved.parts.length, 10)
  assert.equal(agentResolved.pages.length, 69)
  assert.deepEqual(agentResolved.parts.map((p) => p.chapters.length), [2, 3, 3, 5, 3, 4, 3, 3, 2, 2])
  assert.equal(agentResolved.parts.reduce((n, p) => n + p.chapters.length, 0), 30)
  for (const page of agentResolved.pages) {
    assert.ok(page.atoms.length >= 2, page.slug + ' atoms')
    assert.ok(page.outcomes.length >= 2, page.slug + ' outcomes')
    assert.ok(page.summary.length >= 20, page.slug + ' summary')
    assert.equal(page.href, guideHref('agent-app-engineer', page.slug))
  }
  assert.equal(agentResolved.pages[0].prev, undefined)
  assert.equal(agentResolved.pages.at(-1).next, undefined)
  for (let i = 1; i < agentResolved.pages.length; i++) {
    assert.equal(agentResolved.pages[i].prev.slug, agentResolved.pages[i - 1].slug)
    assert.equal(agentResolved.pages[i - 1].next.slug, agentResolved.pages[i].slug)
  }

  const infra = guideBooks.find((b) => b.role === 'agent-infra-engineer')
  assert.ok(infra, 'Agent Infra book')
  assert.equal(infra.status, 'published')
  const infraResolved = resolveGuideBook(infra, entries)
  assert.equal(infraResolved.parts.length, 10)
  assert.equal(infraResolved.pages.length, 80)
  assert.deepEqual(infraResolved.parts.map((p) => p.chapters.length), [2, 3, 2, 6, 2, 2, 2, 1, 1, 2])
  assert.equal(infraResolved.parts.reduce((n, p) => n + p.chapters.length, 0), 23)
  for (const page of infraResolved.pages) {
    assert.ok(page.atoms.length >= 2, page.slug + ' atoms')
    assert.ok(page.outcomes.length >= 2, page.slug + ' outcomes')
    assert.ok(page.summary.length >= 20, page.slug + ' summary')
    assert.equal(page.href, guideHref('agent-infra-engineer', page.slug))
  }
  assert.equal(infraResolved.pages[0].prev, undefined)
  assert.equal(infraResolved.pages.at(-1).next, undefined)
  for (let i = 1; i < infraResolved.pages.length; i++) {
    assert.equal(infraResolved.pages[i].prev.slug, infraResolved.pages[i - 1].slug)
    assert.equal(infraResolved.pages[i - 1].next.slug, infraResolved.pages[i].slug)
  }

  const pretraining = guideBooks.find((b) => b.role === 'pretraining-engineer')
  assert.ok(pretraining, 'Pretraining book')
  assert.equal(pretraining.status, 'published')
  const pretrainingResolved = resolveGuideBook(pretraining, entries)
  assert.equal(pretrainingResolved.parts.length, 10)
  assert.equal(pretrainingResolved.pages.length, 86)
  assert.deepEqual(pretrainingResolved.parts.map((p) => p.chapters.length), [2, 3, 2, 5, 2, 2, 2, 1, 1, 2])
  assert.equal(pretrainingResolved.parts.reduce((n, p) => n + p.chapters.length, 0), 22)
  for (const page of pretrainingResolved.pages) {
    assert.ok(page.atoms.length >= 2, page.slug + ' atoms')
    assert.ok(page.outcomes.length >= 2, page.slug + ' outcomes')
    assert.ok(page.summary.length >= 20, page.slug + ' summary')
    assert.equal(page.href, guideHref('pretraining-engineer', page.slug))
    const entry = entries.get(page.entryId)
    assert.ok(entry, page.entryId)
    assert.ok(entry.data.title.length >= 2)
  }
  assert.equal(pretrainingResolved.pages[0].prev, undefined)
  assert.equal(pretrainingResolved.pages.at(-1).next, undefined)
  for (let i = 1; i < pretrainingResolved.pages.length; i++) {
    assert.equal(pretrainingResolved.pages[i].prev.slug, pretrainingResolved.pages[i - 1].slug)
    assert.equal(pretrainingResolved.pages[i - 1].next.slug, pretrainingResolved.pages[i].slug)
  }

  const dataGuide = guideBooks.find((b) => b.role === 'data-engineer')
  assert.ok(dataGuide, 'Data Engineer book')
  assert.equal(dataGuide.status, 'published')
  const dataResolved = resolveGuideBook(dataGuide, entries)
  assert.equal(dataResolved.parts.length, 10)
  assert.equal(dataResolved.pages.length, 89)
  assert.deepEqual(dataResolved.parts.map((p) => p.chapters.length), [2, 3, 2, 6, 2, 2, 2, 1, 1, 2])
  assert.equal(dataResolved.parts.reduce((n, p) => n + p.chapters.length, 0), 23)
  for (const page of dataResolved.pages) {
    assert.ok(page.atoms.length >= 2, page.slug + ' atoms')
    assert.ok(page.outcomes.length >= 2, page.slug + ' outcomes')
    assert.ok(page.summary.length >= 20, page.slug + ' summary')
    assert.equal(page.href, guideHref('data-engineer', page.slug))
    const entry = entries.get(page.entryId)
    assert.ok(entry, page.entryId)
    assert.ok(entry.data.title.length >= 2)
  }
  assert.equal(dataResolved.pages[0].prev, undefined)
  assert.equal(dataResolved.pages.at(-1).next, undefined)
  for (let i = 1; i < dataResolved.pages.length; i++) {
    assert.equal(dataResolved.pages[i].prev.slug, dataResolved.pages[i - 1].slug)
    assert.equal(dataResolved.pages[i - 1].next.slug, dataResolved.pages[i].slug)
  }

  const posttrainGuide = guideBooks.find((b) => b.role === 'posttrain-engineer')
  assert.ok(posttrainGuide, 'Post-training book')
  assert.equal(posttrainGuide.status, 'published')
  const posttrainResolved = resolveGuideBook(posttrainGuide, entries)
  assert.equal(posttrainResolved.parts.length, 10)
  assert.equal(posttrainResolved.pages.length, 80)
  assert.deepEqual(posttrainResolved.parts.map((p) => p.chapters.length), [2, 2, 3, 5, 2, 2, 2, 1, 1, 2])
  assert.equal(posttrainResolved.parts.reduce((n, p) => n + p.chapters.length, 0), 22)
  for (const page of posttrainResolved.pages) {
    assert.ok(page.atoms.length >= 2, page.slug + ' atoms')
    assert.ok(page.outcomes.length >= 2, page.slug + ' outcomes')
    assert.ok(page.summary.length >= 20, page.slug + ' summary')
    assert.equal(page.href, guideHref('posttrain-engineer', page.slug))
    const entry = entries.get(page.entryId)
    assert.ok(entry, page.entryId)
    assert.ok(entry.data.title.length >= 2)
  }
  assert.equal(posttrainResolved.pages[0].prev, undefined)
  assert.equal(posttrainResolved.pages.at(-1).next, undefined)
  for (let i = 1; i < posttrainResolved.pages.length; i++) {
    assert.equal(posttrainResolved.pages[i].prev.slug, posttrainResolved.pages[i - 1].slug)
    assert.equal(posttrainResolved.pages[i - 1].next.slug, posttrainResolved.pages[i].slug)
  }

  const rlGuide = guideBooks.find((b) => b.role === 'rl-engineer')
  assert.ok(rlGuide, 'RL book')
  assert.equal(rlGuide.status, 'published')
  const rlResolved = resolveGuideBook(rlGuide, entries)
  assert.equal(rlResolved.parts.length, 10)
  assert.equal(rlResolved.pages.length, 92)
  assert.deepEqual(rlResolved.parts.map((p) => p.chapters.length), [2, 2, 3, 5, 2, 2, 2, 3, 1, 2])
  assert.equal(rlResolved.parts.reduce((n, p) => n + p.chapters.length, 0), 24)
  for (const page of rlResolved.pages) {
    assert.ok(page.atoms.length >= 2, page.slug + ' atoms')
    assert.ok(page.outcomes.length >= 2, page.slug + ' outcomes')
    assert.ok(page.summary.length >= 20, page.slug + ' summary')
    assert.equal(page.href, guideHref('rl-engineer', page.slug))
    const entry = entries.get(page.entryId)
    assert.ok(entry, page.entryId)
    assert.ok(entry.data.title.length >= 2)
  }
  assert.equal(rlResolved.pages[0].prev, undefined)
  assert.equal(rlResolved.pages.at(-1).next, undefined)
  for (let i = 1; i < rlResolved.pages.length; i++) {
    assert.equal(rlResolved.pages[i].prev.slug, rlResolved.pages[i - 1].slug)
    assert.equal(rlResolved.pages[i - 1].next.slug, rlResolved.pages[i].slug)
  }

  const researcherGuide = guideBooks.find((b) => b.role === 'researcher')
  assert.ok(researcherGuide, 'Researcher book')
  assert.equal(researcherGuide.status, 'published')
  const researcherResolved = resolveGuideBook(researcherGuide, entries)
  assert.equal(researcherResolved.parts.length, 10)
  assert.equal(researcherResolved.pages.length, 92)
  assert.deepEqual(researcherResolved.parts.map((p) => p.chapters.length), [2, 3, 2, 3, 2, 2, 2, 2, 1, 2])
  assert.equal(researcherResolved.parts.reduce((n, p) => n + p.chapters.length, 0), 21)
  for (const page of researcherResolved.pages) {
    assert.ok(page.atoms.length >= 2, page.slug + ' atoms')
    assert.ok(page.outcomes.length >= 2, page.slug + ' outcomes')
    assert.ok(page.summary.length >= 20, page.slug + ' summary')
    assert.equal(page.href, guideHref('researcher', page.slug))
    const entry = entries.get(page.entryId)
    assert.ok(entry, page.entryId)
    assert.ok(entry.data.title.length >= 2)
  }
  assert.equal(researcherResolved.pages[0].prev, undefined)
  assert.equal(researcherResolved.pages.at(-1).next, undefined)
  for (let i = 1; i < researcherResolved.pages.length; i++) {
    assert.equal(researcherResolved.pages[i].prev.slug, researcherResolved.pages[i - 1].slug)
    assert.equal(researcherResolved.pages[i - 1].next.slug, researcherResolved.pages[i].slug)
  }

  const multimodalGuide = guideBooks.find((b) => b.role === 'multimodal-engineer')
  assert.ok(multimodalGuide, 'Multimodal book')
  assert.equal(multimodalGuide.status, 'published')
  const multimodalResolved = resolveGuideBook(multimodalGuide, entries)
  assert.equal(multimodalResolved.parts.length, 10)
  assert.equal(multimodalResolved.pages.length, 98)
  assert.deepEqual(multimodalResolved.parts.map((p) => p.chapters.length), [2, 3, 2, 3, 3, 3, 3, 3, 1, 2])
  assert.equal(multimodalResolved.parts.reduce((n, p) => n + p.chapters.length, 0), 25)
  const aiInfraGuide = guideBooks.find((b) => b.role === 'ai-infra-engineer')
  assert.ok(aiInfraGuide, 'AI Infra book')
  assert.equal(aiInfraGuide.status, 'published')
  const aiInfraResolved = resolveGuideBook(aiInfraGuide, entries)
  assert.equal(aiInfraResolved.parts.length, 10)
  assert.equal(aiInfraResolved.pages.length, 101)
  assert.deepEqual(aiInfraResolved.parts.map((p) => p.chapters.length), [2, 3, 3, 3, 3, 3, 3, 3, 1, 2])
  assert.equal(aiInfraResolved.parts.reduce((n, p) => n + p.chapters.length, 0), 26)
  for (const page of aiInfraResolved.pages) {
    assert.ok(page.atoms.length >= 2, page.slug + ' atoms')
    assert.ok(page.outcomes.length >= 2, page.slug + ' outcomes')
    assert.ok(page.summary.length >= 20, page.slug + ' summary')
    assert.equal(page.href, guideHref('ai-infra-engineer', page.slug))
    const entry = entries.get(page.entryId)
    assert.ok(entry, page.entryId)
    assert.ok(entry.data.title.length >= 2)
  }
  assert.equal(aiInfraResolved.pages[0].prev, undefined)
  assert.equal(aiInfraResolved.pages.at(-1).next, undefined)
  for (let i = 1; i < aiInfraResolved.pages.length; i++) {
    assert.equal(aiInfraResolved.pages[i].prev.slug, aiInfraResolved.pages[i - 1].slug)
    assert.equal(aiInfraResolved.pages[i - 1].next.slug, aiInfraResolved.pages[i].slug)
  }

  const inferenceGuide = guideBooks.find((b) => b.role === 'inference-engineer')
  assert.ok(inferenceGuide, 'Inference Optimization book')
  assert.equal(inferenceGuide.status, 'published')
  const inferenceResolved = resolveGuideBook(inferenceGuide, entries)
  assert.equal(inferenceResolved.parts.length, 10)
  assert.equal(inferenceResolved.pages.length, 83)
  assert.deepEqual(inferenceResolved.parts.map((p) => p.chapters.length), [2, 3, 3, 2, 2, 2, 3, 3, 3, 3])
  assert.equal(inferenceResolved.parts.reduce((n, p) => n + p.chapters.length, 0), 26)
  for (const page of inferenceResolved.pages) {
    assert.ok(page.atoms.length >= 2, page.slug + ' atoms')
    assert.ok(page.outcomes.length >= 2, page.slug + ' outcomes')
    assert.ok(page.summary.length >= 20, page.slug + ' summary')
    assert.equal(page.href, guideHref('inference-engineer', page.slug))
    const entry = entries.get(page.entryId)
    assert.ok(entry, page.entryId)
    assert.ok(entry.data.title.length >= 2)
  }
  assert.equal(inferenceResolved.pages[0].prev, undefined)
  assert.equal(inferenceResolved.pages.at(-1).next, undefined)
  for (let i = 1; i < inferenceResolved.pages.length; i++) {
    assert.equal(inferenceResolved.pages[i].prev.slug, inferenceResolved.pages[i - 1].slug)
    assert.equal(inferenceResolved.pages[i - 1].next.slug, inferenceResolved.pages[i].slug)
  }
  const ragGuide = guideBooks.find((b) => b.role === 'rag-search-engineer')
  assert.ok(ragGuide, 'RAG & Search book')
  assert.equal(ragGuide.status, 'published')
  const ragResolved = resolveGuideBook(ragGuide, entries)
  assert.equal(ragResolved.parts.length, 10)
  assert.equal(ragResolved.pages.length, 94)
  assert.deepEqual(ragResolved.parts.map((p) => p.chapters.length), [2, 3, 3, 3, 2, 3, 3, 3, 3, 3])
  assert.equal(ragResolved.parts.reduce((n, p) => n + p.chapters.length, 0), 28)
  for (const page of ragResolved.pages) {
    assert.ok(page.atoms.length >= 2, page.slug + ' atoms')
    assert.ok(page.outcomes.length >= 2, page.slug + ' outcomes')
    assert.ok(page.summary.length >= 20, page.slug + ' summary')
    assert.equal(page.href, guideHref('rag-search-engineer', page.slug))
    const entry = entries.get(page.entryId)
    assert.ok(entry, page.entryId)
    assert.ok(entry.data.title.length >= 2)
  }
  assert.equal(ragResolved.pages[0].prev, undefined)
  assert.equal(ragResolved.pages.at(-1).next, undefined)
  for (let i = 1; i < ragResolved.pages.length; i++) {
    assert.equal(ragResolved.pages[i].prev.slug, ragResolved.pages[i - 1].slug)
    assert.equal(ragResolved.pages[i - 1].next.slug, ragResolved.pages[i].slug)
  }
  const evalSafetyGuide = guideBooks.find((b) => b.role === 'eval-safety-engineer')
  assert.ok(evalSafetyGuide, 'AI Evaluation & Safety book')
  assert.equal(evalSafetyGuide.status, 'published')
  const evalSafetyResolved = resolveGuideBook(evalSafetyGuide, entries)
  assert.equal(evalSafetyResolved.parts.length, 10)
  assert.equal(evalSafetyResolved.pages.length, 100)
  assert.deepEqual(evalSafetyResolved.parts.map((p) => p.chapters.length), [2, 3, 2, 3, 3, 2, 2, 2, 2, 3])
  assert.equal(evalSafetyResolved.parts.reduce((n, p) => n + p.chapters.length, 0), 24)
  for (const page of evalSafetyResolved.pages) {
    assert.ok(page.atoms.length >= 2, page.slug + ' atoms')
    assert.ok(page.outcomes.length >= 2, page.slug + ' outcomes')
    assert.ok(page.summary.length >= 20, page.slug + ' summary')
    assert.equal(page.href, guideHref('eval-safety-engineer', page.slug))
    const entry = entries.get(page.entryId)
    assert.ok(entry, page.entryId)
    assert.ok(entry.data.title.length >= 2)
  }
  assert.equal(evalSafetyResolved.pages[0].prev, undefined)
  assert.equal(evalSafetyResolved.pages.at(-1).next, undefined)
  for (let i = 1; i < evalSafetyResolved.pages.length; i++) {
    assert.equal(evalSafetyResolved.pages[i].prev.slug, evalSafetyResolved.pages[i - 1].slug)
    assert.equal(evalSafetyResolved.pages[i - 1].next.slug, evalSafetyResolved.pages[i].slug)
  }
  const alignmentGuide = guideBooks.find((b) => b.role === 'alignment-researcher')
  assert.ok(alignmentGuide, 'Alignment & Interpretability book')
  assert.equal(alignmentGuide.status, 'published')
  const alignmentResolved = resolveGuideBook(alignmentGuide, entries)
  assert.equal(alignmentResolved.parts.length, 10)
  assert.equal(alignmentResolved.pages.length, 100)
  assert.deepEqual(alignmentResolved.parts.map((p) => p.chapters.length), [2, 3, 3, 3, 3, 3, 3, 3, 2, 3])
  assert.equal(alignmentResolved.parts.reduce((n, p) => n + p.chapters.length, 0), 28)
  for (const page of alignmentResolved.pages) {
    assert.ok(page.atoms.length >= 2, page.slug + ' atoms')
    assert.ok(page.outcomes.length >= 2, page.slug + ' outcomes')
    assert.ok(page.summary.length >= 20, page.slug + ' summary')
    assert.equal(page.href, guideHref('alignment-researcher', page.slug))
    const entry = entries.get(page.entryId)
    assert.ok(entry, page.entryId)
    assert.ok(entry.data.title.length >= 2)
  }
  assert.equal(alignmentResolved.pages[0].prev, undefined)
  assert.equal(alignmentResolved.pages.at(-1).next, undefined)
  for (let i = 1; i < alignmentResolved.pages.length; i++) {
    assert.equal(alignmentResolved.pages[i].prev.slug, alignmentResolved.pages[i - 1].slug)
    assert.equal(alignmentResolved.pages[i - 1].next.slug, alignmentResolved.pages[i].slug)
  }
  const embodiedGuide = guideBooks.find((b) => b.role === 'embodied-ai-engineer')
  assert.ok(embodiedGuide, 'Embodied AI Engineer book')
  assert.equal(embodiedGuide.status, 'published')
  const embodiedResolved = resolveGuideBook(embodiedGuide, entries)
  assert.equal(embodiedResolved.parts.length, 10)
  assert.equal(embodiedResolved.pages.length, 100)
  assert.deepEqual(embodiedResolved.parts.map((p) => p.chapters.length), [2, 4, 3, 3, 3, 3, 3, 3, 3, 3])
  assert.equal(embodiedResolved.parts.reduce((n, p) => n + p.chapters.length, 0), 30)
  for (const page of embodiedResolved.pages) {
    assert.ok(page.atoms.length >= 2, page.slug + ' atoms')
    assert.ok(page.outcomes.length >= 2, page.slug + ' outcomes')
    assert.ok(page.summary.length >= 20, page.slug + ' summary')
    assert.equal(page.href, guideHref('embodied-ai-engineer', page.slug))
    const entry = entries.get(page.entryId)
    assert.ok(entry, page.entryId)
    assert.ok(entry.data.title.length >= 2)
  }
  assert.equal(embodiedResolved.pages[0].prev, undefined)
  assert.equal(embodiedResolved.pages.at(-1).next, undefined)
  for (let i = 1; i < embodiedResolved.pages.length; i++) {
    assert.equal(embodiedResolved.pages[i].prev.slug, embodiedResolved.pages[i - 1].slug)
    assert.equal(embodiedResolved.pages[i - 1].next.slug, embodiedResolved.pages[i].slug)
  }
  for (const page of multimodalResolved.pages) {
    assert.ok(page.atoms.length >= 2, page.slug + ' atoms')
    assert.ok(page.outcomes.length >= 2, page.slug + ' outcomes')
    assert.ok(page.summary.length >= 20, page.slug + ' summary')
    assert.equal(page.href, guideHref('multimodal-engineer', page.slug))
    const entry = entries.get(page.entryId)
    assert.ok(entry, page.entryId)
    assert.ok(entry.data.title.length >= 2)
  }
  assert.equal(multimodalResolved.pages[0].prev, undefined)
  assert.equal(multimodalResolved.pages.at(-1).next, undefined)
  for (let i = 1; i < multimodalResolved.pages.length; i++) {
    assert.equal(multimodalResolved.pages[i].prev.slug, multimodalResolved.pages[i - 1].slug)
    assert.equal(multimodalResolved.pages[i - 1].next.slug, multimodalResolved.pages[i].slug)
  }
})

test('guide validation rejects missing pages, unknown atoms and drafts', () => {
  const bad = structuredClone(guideBooks)
  bad[0].parts[0].chapters[0].pages.push('not-a-real-page')
  const missing = validateGuideManifest(bad, entries)
  assert.ok(missing.errors.some((e) => e.includes('missing content file')))

  const badAtom = new Map(entries)
  const id = [...badAtom.keys()].find((key) => key.startsWith('agent-harness-engineer/'))
  const entry = structuredClone(badAtom.get(id))
  entry.data.atoms = ['agt.not.real.atom']
  badAtom.set(id, entry)
  const atomErrors = validateGuideManifest([guideBooks[0]], badAtom)
  assert.ok(atomErrors.errors.some((e) => e.includes('unknown atom')))
})

test('the full book covers the required authoring primitives', () => {
  const harnessEntries = [...entries.entries()].filter(([id]) => id.startsWith('agent-harness-engineer/'))
  assert.equal(harnessEntries.length, 73)
  const all = harnessEntries.map(([, e]) => e)
  const bodies = all.map((e) => e.body)
  assert.ok(bodies.some((b) => /\$\$[\s\S]+\$\$/.test(b)), 'display math')
  assert.ok(bodies.some((b) => /```mermaid/.test(b)), 'mermaid diagram')
  assert.ok(bodies.some((b) => /```(python|ts|yaml)/.test(b)), 'code blocks')
  assert.ok(bodies.some((b) => /\n\|[^\n]+\|\n\|\s*---/.test(b)), 'table')
  for (const [id, entry] of harnessEntries) {
    const body = entry.body
    assert.ok(body.length > 1200, 'substantive article: ' + id)
    assert.ok(/^## /m.test(body), 'article section: ' + id)
    for (const tag of ['Insight', 'Reflection', 'Exercise', 'FurtherReading'])
      assert.ok(body.includes('<' + tag), `${id} uses <${tag}>`)
    assert.ok(body.includes('<Warning') || body.includes('<Compare'), `${id} has boundary note`)
    assert.ok(entry.data.outcomes.length >= 2, `${id} outcomes`)
  }
  for (const component of ['Insight', 'Compare', 'Disclosure', 'Reflection', 'Exercise', 'FurtherReading', 'Figure', 'Quote'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
  for (const component of ['Term', 'AtomRef', 'Note', 'Tip', 'Warning', 'Example'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
})

test('Agent App book covers the required authoring primitives', () => {
  const appEntries = [...entries.entries()].filter(([id]) => id.startsWith('agent-app-engineer/'))
  assert.equal(appEntries.length, 69)
  const all = appEntries.map(([, e]) => e)
  const bodies = all.map((e) => e.body)
  assert.ok(bodies.some((b) => /\$\$[\s\S]+\$\$/.test(b)), 'display math')
  assert.ok(bodies.some((b) => /```mermaid/.test(b)), 'mermaid diagram')
  assert.ok(bodies.some((b) => /```(python|ts|yaml|sql)/.test(b)), 'code blocks')
  assert.ok(bodies.some((b) => /\n\|[^\n]+\|\n\|\s*---/.test(b)), 'table')
  for (const [id, entry] of appEntries) {
    const body = entry.body
    assert.ok(body.length > 1200, 'substantive article: ' + id)
    assert.ok(/^## /m.test(body), 'article section: ' + id)
    for (const tag of ['Insight', 'Reflection', 'Exercise', 'FurtherReading'])
      assert.ok(body.includes('<' + tag), `${id} uses <${tag}>`)
    assert.ok(body.includes('<Warning') || body.includes('<Compare'), `${id} has boundary note`)
    assert.ok(entry.data.outcomes.length >= 2, `${id} outcomes`)
  }
  for (const component of ['Insight', 'Compare', 'Disclosure', 'Reflection', 'Exercise', 'FurtherReading', 'Figure', 'Quote'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
  for (const component of ['Term', 'AtomRef', 'Note', 'Warning', 'Example', 'Callout'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
})

test('Agent Infra book covers the required authoring primitives', () => {
  const infraEntries = [...entries.entries()].filter(([id]) => id.startsWith('agent-infra-engineer/'))
  assert.equal(infraEntries.length, 80)
  const all = infraEntries.map(([, e]) => e)
  const bodies = all.map((e) => e.body)
  assert.ok(bodies.some((b) => /\$\$[\s\S]+\$\$/.test(b)), 'display math')
  assert.ok(bodies.some((b) => /```mermaid/.test(b)), 'mermaid diagram')
  assert.ok(bodies.some((b) => /```(python|ts|yaml|sql|json)/.test(b)), 'code blocks')
  assert.ok(bodies.some((b) => /\n\|[^\n]+\|\n\|\s*---/.test(b)), 'table')
  for (const [id, entry] of infraEntries) {
    const body = entry.body
    assert.ok(body.length > 1200, 'substantive article: ' + id)
    assert.ok(/^## /m.test(body), 'article section: ' + id)
    for (const tag of ['Insight', 'Reflection', 'Exercise', 'FurtherReading'])
      assert.ok(body.includes('<' + tag), `${id} uses <${tag}>`)
    assert.ok(body.includes('<Warning') || body.includes('<Compare'), `${id} has boundary note`)
    assert.ok(entry.data.outcomes.length >= 2, `${id} outcomes`)
  }
  for (const component of ['Insight', 'Compare', 'Disclosure', 'Reflection', 'Exercise', 'FurtherReading', 'Figure', 'Quote'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
  for (const component of ['Term', 'AtomRef', 'Note', 'Tip', 'Warning', 'Example', 'Callout'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
})

test('Pretraining book covers the required authoring primitives', () => {
  const ptEntries = [...entries.entries()].filter(([id]) => id.startsWith('pretraining-engineer/'))
  assert.equal(ptEntries.length, 86)
  const all = ptEntries.map(([, e]) => e)
  const bodies = all.map((e) => e.body)
  assert.ok(bodies.some((b) => /\$\$[\s\S]+\$\$/.test(b)), 'display math')
  assert.ok(bodies.some((b) => /```mermaid/.test(b)), 'mermaid diagram')
  assert.ok(bodies.some((b) => /```(python|ts|yaml)/.test(b)), 'code blocks')
  assert.ok(bodies.some((b) => /\n\|[^\n]+\|\n\|\s*---/.test(b)), 'table')
  for (const [id, entry] of ptEntries) {
    const body = entry.body
    assert.ok(body.length > 1200, 'substantive article: ' + id)
    assert.ok(/^## /m.test(body), 'article section: ' + id)
    for (const tag of ['Insight', 'Reflection', 'Exercise', 'FurtherReading'])
      assert.ok(body.includes('<' + tag), `${id} uses <${tag}>`)
    assert.ok(body.includes('<Warning') || body.includes('<Compare'), `${id} has boundary note`)
    assert.ok(entry.data.outcomes.length >= 2, `${id} outcomes`)
  }
  for (const component of ['Insight', 'Compare', 'Disclosure', 'Reflection', 'Exercise', 'FurtherReading', 'Figure', 'Quote'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
  for (const component of ['Term', 'AtomRef', 'Tip', 'Warning', 'Example', 'Callout'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
})

test('Data Engineer book covers the required authoring primitives', () => {
  const dataEntries = [...entries.entries()].filter(([id]) => id.startsWith('data-engineer/'))
  assert.equal(dataEntries.length, 89)
  const all = dataEntries.map(([, e]) => e)
  const bodies = all.map((e) => e.body)
  assert.ok(bodies.some((b) => /\$\$[\s\S]+\$\$/.test(b)), 'display math')
  assert.ok(bodies.some((b) => /```mermaid/.test(b)), 'mermaid diagram')
  assert.ok(bodies.some((b) => /```(python|ts|yaml|json|sql)/.test(b)), 'code blocks')
  assert.ok(bodies.some((b) => /\n\|[^\n]+\|\n\|\s*---/.test(b)), 'table')
  for (const [id, entry] of dataEntries) {
    const body = entry.body
    assert.ok(body.length > 1200, 'substantive article: ' + id)
    assert.ok(/^## /m.test(body), 'article section: ' + id)
    for (const tag of ['Insight', 'Reflection', 'Exercise', 'FurtherReading'])
      assert.ok(body.includes('<' + tag), `${id} uses <${tag}>`)
    assert.ok(body.includes('<Warning') || body.includes('<Compare'), `${id} has boundary note`)
    assert.ok(entry.data.outcomes.length >= 2, `${id} outcomes`)
  }
  for (const component of ['Insight', 'Compare', 'Disclosure', 'Reflection', 'Exercise', 'FurtherReading', 'Figure', 'Quote'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
  for (const component of ['Term', 'AtomRef', 'Tip', 'Warning', 'Example', 'Callout'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
})

test('Post-training book covers the required authoring primitives', () => {
  const entriesForBook = [...entries.entries()].filter(([id]) => id.startsWith('posttrain-engineer/'))
  assert.equal(entriesForBook.length, 80)
  const all = entriesForBook.map(([, e]) => e)
  const bodies = all.map((e) => e.body)
  assert.ok(bodies.some((b) => /\$\$[\s\S]+\$\$/.test(b)), 'display math')
  assert.ok(bodies.some((b) => /```mermaid/.test(b)), 'mermaid diagram')
  assert.ok(bodies.some((b) => /```(python|ts|yaml|json)/.test(b)), 'code blocks')
  assert.ok(bodies.some((b) => /\n\|[^\n]+\|\n\|\s*---/.test(b)), 'table')
  for (const [id, entry] of entriesForBook) {
    const body = entry.body
    assert.ok(body.length > 1200, 'substantive article: ' + id)
    assert.ok(/^## /m.test(body), 'article section: ' + id)
    for (const tag of ['Insight', 'Reflection', 'Exercise', 'FurtherReading'])
      assert.ok(body.includes('<' + tag), `${id} uses <${tag}>`)
    assert.ok(body.includes('<Warning') || body.includes('<Compare'), `${id} has boundary note`)
    assert.ok(entry.data.outcomes.length >= 2, `${id} outcomes`)
  }
  for (const component of ['Insight', 'Compare', 'Disclosure', 'Reflection', 'Exercise', 'FurtherReading', 'Figure', 'Quote'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
  for (const component of ['Term', 'AtomRef', 'Note', 'Tip', 'Warning', 'Example', 'Callout'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
})

test('RL book covers the required authoring primitives', () => {
  const entriesForBook = [...entries.entries()].filter(([id]) => id.startsWith('rl-engineer/'))
  assert.equal(entriesForBook.length, 92)
  const all = entriesForBook.map(([, e]) => e)
  const bodies = all.map((e) => e.body)
  assert.ok(bodies.some((b) => /\$\$[\s\S]+\$\$/.test(b)), 'display math')
  assert.ok(bodies.some((b) => /```mermaid/.test(b)), 'mermaid diagram')
  assert.ok(bodies.some((b) => /```(python|ts|yaml|json)/.test(b)), 'code blocks')
  assert.ok(bodies.some((b) => /\n\|[^\n]+\|\n\|\s*---/.test(b)), 'table')
  for (const [id, entry] of entriesForBook) {
    const body = entry.body
    assert.ok(body.length > 1200, 'substantive article: ' + id)
    assert.ok(/^## /m.test(body), 'article section: ' + id)
    for (const tag of ['Insight', 'Reflection', 'Exercise', 'FurtherReading'])
      assert.ok(body.includes('<' + tag), `${id} uses <${tag}>`)
    assert.ok(body.includes('<Warning') || body.includes('<Compare'), `${id} has boundary note`)
    assert.ok(entry.data.outcomes.length >= 2, `${id} outcomes`)
  }
  for (const component of ['Insight', 'Compare', 'Disclosure', 'Reflection', 'Exercise', 'FurtherReading', 'Figure', 'Quote'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
  for (const component of ['Term', 'AtomRef', 'Note', 'Tip', 'Warning', 'Example', 'Callout'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
})

test('Researcher book covers the required authoring primitives', () => {
  const entriesForBook = [...entries.entries()].filter(([id]) => id.startsWith('researcher/'))
  assert.equal(entriesForBook.length, 92)
  const all = entriesForBook.map(([, e]) => e)
  const bodies = all.map((e) => e.body)
  assert.ok(bodies.some((b) => /\$\$[\s\S]+\$\$/.test(b)), 'display math')
  assert.ok(bodies.some((b) => /```mermaid/.test(b)), 'mermaid diagram')
  assert.ok(bodies.some((b) => /```(python|ts|yaml|json)/.test(b)), 'code blocks')
  assert.ok(bodies.some((b) => /\n\|[^\n]+\|\n\|\s*---/.test(b)), 'table')
  for (const [id, entry] of entriesForBook) {
    const body = entry.body
    assert.ok(body.length > 1200, 'substantive article: ' + id)
    assert.ok(/^## /m.test(body), 'article section: ' + id)
    for (const tag of ['Insight', 'Reflection', 'Exercise', 'FurtherReading'])
      assert.ok(body.includes('<' + tag), `${id} uses <${tag}>`)
    assert.ok(body.includes('<Warning') || body.includes('<Compare'), `${id} has boundary note`)
    assert.ok(entry.data.outcomes.length >= 2, `${id} outcomes`)
  }
  for (const component of ['Insight', 'Compare', 'Disclosure', 'Reflection', 'Exercise', 'FurtherReading', 'Figure', 'Quote'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
  for (const component of ['Term', 'AtomRef', 'Note', 'Tip', 'Warning', 'Example', 'Callout'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
})

test('Multimodal book covers the required authoring primitives', () => {
  const entriesForBook = [...entries.entries()].filter(([id]) => id.startsWith('multimodal-engineer/'))
  assert.equal(entriesForBook.length, 98)
  const all = entriesForBook.map(([, e]) => e)
  const bodies = all.map((e) => e.body)
  assert.ok(bodies.some((b) => /\$\$[\s\S]+\$\$/.test(b)), 'display math')
  assert.ok(bodies.some((b) => /```mermaid/.test(b)), 'mermaid diagram')
  assert.ok(bodies.some((b) => /```(python|ts|yaml|json)/.test(b)), 'code blocks')
  assert.ok(bodies.some((b) => /\n\|[^\n]+\|\n\|\s*---/.test(b)), 'table')
  for (const [id, entry] of entriesForBook) {
    const body = entry.body
    assert.ok(body.length > 1200, 'substantive article: ' + id)
    assert.ok(/^## /m.test(body), 'article section: ' + id)
    for (const tag of ['Insight', 'Reflection', 'Exercise', 'FurtherReading'])
      assert.ok(body.includes('<' + tag), `${id} uses <${tag}>`)
    assert.ok(body.includes('<Warning') || body.includes('<Compare'), `${id} has boundary note`)
    assert.ok(entry.data.outcomes.length >= 2, `${id} outcomes`)
  }
  for (const component of ['Insight', 'Compare', 'Disclosure', 'Reflection', 'Exercise', 'FurtherReading', 'Figure', 'Quote'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
  for (const component of ['Term', 'AtomRef', 'Note', 'Tip', 'Warning', 'Example', 'Callout'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
})

test('AI Infra book covers the required authoring primitives', () => {
  const entriesForBook = [...entries.entries()].filter(([id]) => id.startsWith('ai-infra-engineer/'))
  assert.equal(entriesForBook.length, 101)
  const all = entriesForBook.map(([, e]) => e)
  const bodies = all.map((e) => e.body)
  assert.ok(bodies.some((b) => /\$\$[\s\S]+\$\$/.test(b)), 'display math')
  assert.ok(bodies.some((b) => /```mermaid/.test(b)), 'mermaid diagram')
  assert.ok(bodies.some((b) => /```(python|ts|yaml|json|bash)/.test(b)), 'code blocks')
  assert.ok(bodies.some((b) => /\n\|[^\n]+\|\n\|\s*---/.test(b)), 'table')
  for (const [id, entry] of entriesForBook) {
    const body = entry.body
    assert.ok(body.length > 1200, 'substantive article: ' + id)
    assert.ok(/^## /m.test(body), 'article section: ' + id)
    for (const tag of ['Insight', 'Reflection', 'Exercise', 'FurtherReading'])
      assert.ok(body.includes('<' + tag), `${id} uses <${tag}>`)
    assert.ok(body.includes('<Warning') || body.includes('<Compare'), `${id} has boundary note`)
    assert.ok(entry.data.outcomes.length >= 2, `${id} outcomes`)
  }
  for (const component of ['Insight', 'Compare', 'Disclosure', 'Reflection', 'Exercise', 'FurtherReading', 'Figure', 'Quote'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
  for (const component of ['Term', 'AtomRef', 'Note', 'Tip', 'Warning', 'Example', 'Callout'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
})

test('Inference Optimization book covers the required authoring primitives', () => {
  const entriesForBook = [...entries.entries()].filter(([id]) => id.startsWith('inference-engineer/'))
  assert.equal(entriesForBook.length, 83)
  const all = entriesForBook.map(([, e]) => e)
  const bodies = all.map((e) => e.body)
  assert.ok(bodies.some((b) => /\$\$[\s\S]+\$\$/.test(b)), 'display math')
  assert.ok(bodies.some((b) => /```mermaid/.test(b)), 'mermaid diagram')
  assert.ok(bodies.some((b) => /```(python|ts|yaml|json|bash)/.test(b)), 'code blocks')
  assert.ok(bodies.some((b) => /\n\|[^\n]+\|\n\|\s*---/.test(b)), 'table')
  for (const [id, entry] of entriesForBook) {
    const body = entry.body
    assert.ok(body.length > 1200, 'substantive article: ' + id)
    assert.ok(/^## /m.test(body), 'article section: ' + id)
    for (const tag of ['Insight', 'Reflection', 'Exercise', 'FurtherReading'])
      assert.ok(body.includes('<' + tag), `${id} uses <${tag}>`)
    assert.ok(body.includes('<Warning') || body.includes('<Compare'), `${id} has boundary note`)
    assert.ok(entry.data.outcomes.length >= 2, `${id} outcomes`)
  }
  for (const component of ['Insight', 'Compare', 'Disclosure', 'Reflection', 'Exercise', 'FurtherReading', 'Figure', 'Quote'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
  for (const component of ['Term', 'AtomRef', 'Note', 'Tip', 'Warning', 'Example', 'Callout'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
})

test('RAG and Search book covers the required authoring primitives', () => {
  const entriesForBook = [...entries.entries()].filter(([id]) => id.startsWith('rag-search-engineer/'))
  assert.equal(entriesForBook.length, 94)
  const all = entriesForBook.map(([, e]) => e)
  const bodies = all.map((e) => e.body)
  assert.ok(bodies.some((b) => /\$\$[\s\S]+\$\$/.test(b)), 'display math')
  assert.ok(bodies.some((b) => /```mermaid/.test(b)), 'mermaid diagram')
  assert.ok(bodies.some((b) => /```(python|ts|yaml|json|bash)/.test(b)), 'code blocks')
  assert.ok(bodies.some((b) => /\n\|[^\n]+\|\n\|\s*---/.test(b)), 'table')
  for (const [id, entry] of entriesForBook) {
    const body = entry.body
    assert.ok(body.length > 1200, 'substantive article: ' + id)
    assert.ok(/^## /m.test(body), 'article section: ' + id)
    for (const tag of ['Insight', 'Reflection', 'Exercise', 'FurtherReading'])
      assert.ok(body.includes('<' + tag), `${id} uses <${tag}>`)
    assert.ok(body.includes('<Warning') || body.includes('<Compare'), `${id} has boundary note`)
    assert.ok(entry.data.outcomes.length >= 2, `${id} outcomes`)
  }
  for (const component of ['Insight', 'Compare', 'Disclosure', 'Reflection', 'Exercise', 'FurtherReading', 'Figure', 'Quote'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
  for (const component of ['Term', 'AtomRef', 'Note', 'Tip', 'Warning', 'Example', 'Callout'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
})

test('AI Evaluation and Safety book covers the required authoring primitives', () => {
  const entriesForBook = [...entries.entries()].filter(([id]) => id.startsWith('eval-safety-engineer/'))
  assert.equal(entriesForBook.length, 100)
  const all = entriesForBook.map(([, e]) => e)
  const bodies = all.map((e) => e.body)
  assert.ok(bodies.some((b) => /\$\$[\s\S]+\$\$/.test(b)), 'display math')
  assert.ok(bodies.some((b) => /```mermaid/.test(b)), 'mermaid diagram')
  assert.ok(bodies.some((b) => /```(python|ts|yaml|json|bash)/.test(b)), 'code blocks')
  assert.ok(bodies.some((b) => /\n\|[^\n]+\|\n\|\s*---/.test(b)), 'table')
  for (const [id, entry] of entriesForBook) {
    const body = entry.body
    assert.ok(body.length > 1200, 'substantive article: ' + id)
    assert.ok(/^## /m.test(body), 'article section: ' + id)
    for (const tag of ['Insight', 'Reflection', 'Exercise', 'FurtherReading'])
      assert.ok(body.includes('<' + tag), `${id} uses <${tag}>`)
    assert.ok(body.includes('<Warning') || body.includes('<Compare'), `${id} has boundary note`)
    assert.ok(entry.data.outcomes.length >= 2, `${id} outcomes`)
  }
  for (const component of ['Insight', 'Compare', 'Disclosure', 'Reflection', 'Exercise', 'FurtherReading', 'Figure', 'Quote'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
  for (const component of ['Term', 'AtomRef', 'Note', 'Tip', 'Warning', 'Example', 'Callout'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
})


test('Alignment and Interpretability book covers the required authoring primitives', () => {
  const entriesForBook = [...entries.entries()].filter(([id]) => id.startsWith('alignment-researcher/'))
  assert.equal(entriesForBook.length, 100)
  const all = entriesForBook.map(([, e]) => e)
  const bodies = all.map((e) => e.body)
  assert.ok(bodies.some((b) => /\$\$[\s\S]+\$\$/.test(b)), 'display math')
  assert.ok(bodies.some((b) => /```mermaid/.test(b)), 'mermaid diagram')
  assert.ok(bodies.some((b) => /```(python|ts|yaml|json|bash)/.test(b)), 'code blocks')
  assert.ok(bodies.some((b) => /\n\|[^\n]+\|\n\|\s*---/.test(b)), 'table')
  for (const [id, entry] of entriesForBook) {
    const body = entry.body
    assert.ok(body.length > 1200, 'substantive article: ' + id)
    assert.ok(/^## /m.test(body), 'article section: ' + id)
    for (const tag of ['Insight', 'Reflection', 'Exercise', 'FurtherReading'])
      assert.ok(body.includes('<' + tag), `${id} uses <${tag}>`)
    assert.ok(body.includes('<Warning') || body.includes('<Compare'), `${id} has boundary note`)
    assert.ok(entry.data.outcomes.length >= 2, `${id} outcomes`)
  }
  for (const component of ['Insight', 'Compare', 'Disclosure', 'Reflection', 'Exercise', 'FurtherReading', 'Figure', 'Quote'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
  for (const component of ['Term', 'AtomRef', 'Note', 'Tip', 'Warning', 'Example', 'Callout'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
})

test('Embodied AI Engineer book covers the required authoring primitives', () => {
  const entriesForBook = [...entries.entries()].filter(([id]) => id.startsWith('embodied-ai-engineer/'))
  assert.equal(entriesForBook.length, 100)
  const all = entriesForBook.map(([, e]) => e)
  const bodies = all.map((e) => e.body)
  assert.ok(bodies.some((b) => /\$\$[\s\S]+\$\$/.test(b)), 'display math')
  assert.ok(bodies.some((b) => /```mermaid/.test(b)), 'mermaid diagram')
  assert.ok(bodies.some((b) => /```(python|ts|yaml|json|bash)/.test(b)), 'code blocks')
  assert.ok(bodies.some((b) => /\n\|[^\n]+\|\n\|\s*---/.test(b)), 'table')
  for (const [id, entry] of entriesForBook) {
    const body = entry.body
    assert.ok(body.length > 1200, 'substantive article: ' + id)
    assert.ok(/^## /m.test(body), 'article section: ' + id)
    for (const tag of ['Insight', 'Reflection', 'Exercise', 'FurtherReading'])
      assert.ok(body.includes('<' + tag), `${id} uses <${tag}>`)
    assert.ok(body.includes('<Warning') || body.includes('<Compare'), `${id} has boundary note`)
    assert.ok(entry.data.outcomes.length >= 2, `${id} outcomes`)
  }
  for (const component of ['Insight', 'Compare', 'Disclosure', 'Reflection', 'Exercise', 'FurtherReading', 'Figure', 'Quote'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
  for (const component of ['Term', 'AtomRef', 'Note', 'Tip', 'Warning', 'Example', 'Callout'])
    assert.ok(bodies.some((b) => b.includes('<' + component)), component + ' used')
})

test('guide landing and article pages are built, complete and navigable', (t) => {
  if (!existsSync('dist/guides/index.html')) return t.skip('dist not built')
  const hub = load(readFileSync('dist/guides/index.html', 'utf8'))
  assert.equal(hub('h1').length, 1)
  assert.equal(hub('.guide-book-row').length, roles.length)
  assert.equal(hub('.guide-book-row.ready').length, 15)
  assert.ok(hub('.guide-book-row.ready').text().includes('Agent Harness 工程师'))
  assert.ok(hub('.guide-book-row.ready').text().includes('Agent 应用工程师'))
  assert.ok(hub('.guide-book-row.ready').text().includes('Agent Infra 工程师'))
  assert.ok(hub('.guide-book-row.ready').text().includes('大模型预训练工程师'))
  assert.ok(hub('.guide-book-row.ready').text().includes('大模型数据工程师'))
  assert.ok(hub('.guide-book-row.ready').text().includes('大模型后训练工程师'))
  assert.ok(hub('.guide-book-row.ready').text().includes('强化学习工程师'))
  assert.ok(hub('.guide-book-row.ready').text().includes('大模型算法研究员'))
  assert.ok(hub('.guide-book-row.ready').text().includes('多模态算法工程师'))
  assert.ok(hub('.guide-book-row.ready').text().includes('AI Infra 工程师'))
  assert.ok(hub('.guide-book-row.ready').text().includes('推理优化工程师'))
  assert.ok(hub('.guide-book-row.ready').text().includes('RAG 与搜索算法工程师'))
  assert.ok(hub('.guide-book-row.ready').text().includes('AI 评估与安全工程师'))
  assert.ok(hub('.guide-book-row.ready').text().includes('对齐与可解释性研究员'))
  assert.ok(hub('.guide-book-row.ready').text().includes('具身智能算法工程师'))
  assert.equal(hub(`.guide-book-list a[href$="${guideHref('agent-harness-engineer')}"]`).length >= 1, true)
  // every role has a guide landing (published book or reference landing)
  for (const role of roles) {
    const file = `dist/guides/${role.slug}/index.html`
    assert.ok(existsSync(file), 'missing landing ' + role.slug)
    const $ = load(readFileSync(file, 'utf8'))
    assert.equal($('h1').length, 1, role.slug)
    assert.equal($('.guide-sidebar').length, 1, role.slug)
  }

  const manifest = guideBooks.find((b) => b.role === 'agent-harness-engineer')
  const resolved = resolveGuideBook(manifest, entries)
  const landing = load(readFileSync('dist/guides/agent-harness-engineer/index.html', 'utf8'))
  assert.equal(landing('h1').length, 1)
  assert.equal(landing('.guide-page-list li').length, 73)
  assert.equal(landing('.guide-sidebar').length, 1)
  assert.equal(landing('.guide-sidebar a[data-guide-link]').length, 73)
  assert.equal(landing('[data-guide-continue]').length, 1)
  assert.equal(landing('.guide-book-contents .guide-part-block').length, 10)

  const totals = {
    insight: 0, callout: 0, compare: 0, disclosure: 0, reflection: 0, exercise: 0,
    further: 0, figure: 0, quote: 0, term: 0, atom: 0, related: 0, pager: 0, mermaidPre: 0, code: 0, table: 0, katex: 0,
  }
  for (const page of resolved.pages) {
    const file = `dist/guides/agent-harness-engineer/${page.slug}/index.html`
    assert.ok(existsSync(file), 'missing page ' + page.slug)
    const $ = load(readFileSync(file, 'utf8'))
    assert.equal($('h1').length, 1, page.slug + ' h1')
    assert.equal($('.guide-prose').length, 1, page.slug + ' prose')
    assert.equal($('.guide-sidebar').length, 1, page.slug + ' sidebar')
    assert.equal($('.guide-sidebar a[data-guide-link][aria-current="page"]').length, 1, page.slug + ' current')
    assert.equal($('.guide-toc').length, 1, page.slug + ' toc')
    assert.ok($('.guide-toc a').length >= 3, page.slug + ' toc links')
    assert.equal($('.guide-pager').length, 1, page.slug + ' pager')
    assert.equal($('.guide-pager a').length, 2, page.slug + ' pager links')
    assert.equal($('.guide-related').length, 1, page.slug + ' related')
    assert.equal($('.katex-error').length, 0, page.slug + ' katex error')
    const prose = $('.guide-prose').clone()
    prose.find('.katex, code, pre, script, style, svg').remove()
    const text = prose.text()
    assert.ok(!text.includes('$'), page.slug + ' raw $')
    assert.doesNotMatch(text, /\\[A-Za-z]+/, page.slug + ' raw TeX')
    assert.ok(!text.includes('undefined'), page.slug + ' undefined')
    assert.ok(!text.includes('[object Object]'), page.slug + ' object')
    totals.insight += $('.guide-insight').length
    totals.callout += $('.guide-callout').length
    totals.compare += $('.guide-compare').length
    totals.disclosure += $('.guide-disclosure').length
    totals.reflection += $('.guide-reflection').length
    totals.exercise += $('.guide-exercise').length
    totals.further += $('.guide-further').length
    totals.figure += $('.guide-figure img').length
    totals.quote += $('.guide-quote').length
    totals.term += $('.guide-term').length
    totals.atom += $('.guide-atom-ref').length
    totals.related += $('.guide-related-list li').length
    totals.pager += $('.guide-pager a').length
    totals.mermaidPre += $('.guide-prose pre[data-language="mermaid"]').length + $('.guide-prose .mermaid').length
    totals.code += $('.guide-prose pre[data-language]:not([data-language="mermaid"])').length
    totals.table += $('.guide-prose table').length
    totals.katex += $('.katex').length
  }
  assert.ok(totals.insight >= 73)
  assert.ok(totals.callout >= 8)
  assert.ok(totals.compare >= 1)
  assert.ok(totals.disclosure >= 1)
  assert.ok(totals.reflection >= 73)
  assert.ok(totals.exercise >= 73)
  assert.ok(totals.further >= 73)
  assert.ok(totals.figure >= 1)
  assert.ok(totals.quote >= 1)
  assert.ok(totals.term >= 1)
  assert.ok(totals.atom >= 1)
  assert.ok(totals.related >= 146)
  assert.equal(totals.pager, 146)
  assert.ok(totals.mermaidPre >= 1)
  assert.ok(totals.code >= 4)
  assert.ok(totals.table >= 2)
  assert.ok(totals.katex >= 10)
})

test('Agent App guide landing and article pages are built, complete and navigable', (t) => {
  if (!existsSync('dist/guides/agent-app-engineer/index.html')) return t.skip('dist not built')
  const manifest = guideBooks.find((b) => b.role === 'agent-app-engineer')
  const resolved = resolveGuideBook(manifest, entries)
  const landing = load(readFileSync('dist/guides/agent-app-engineer/index.html', 'utf8'))
  assert.equal(landing('h1').length, 1)
  assert.equal(landing('.guide-page-list li').length, 69)
  assert.equal(landing('.guide-sidebar').length, 1)
  assert.equal(landing('.guide-sidebar a[data-guide-link]').length, 69)
  assert.equal(landing('[data-guide-continue]').length, 1)
  assert.equal(landing('.guide-book-contents .guide-part-block').length, 10)
  assert.ok(landing('main').text().includes('10 篇 · 30 章 · 69 页'))

  const totals = {
    insight: 0, compare: 0, disclosure: 0, reflection: 0, exercise: 0, further: 0,
    figure: 0, quote: 0, term: 0, atom: 0, related: 0, pager: 0, mermaid: 0, code: 0, table: 0, katex: 0, callout: 0,
  }
  for (const page of resolved.pages) {
    const file = `dist/guides/agent-app-engineer/${page.slug}/index.html`
    assert.ok(existsSync(file), 'missing page ' + page.slug)
    const $ = load(readFileSync(file, 'utf8'))
    assert.equal($('h1').length, 1, page.slug + ' h1')
    assert.equal($('.guide-prose').length, 1, page.slug + ' prose')
    assert.equal($('.guide-sidebar').length, 1, page.slug + ' sidebar')
    assert.equal($('.guide-sidebar a[data-guide-link][aria-current="page"]').length, 1, page.slug + ' current')
    assert.equal($('.guide-toc').length, 1, page.slug + ' toc')
    assert.ok($('.guide-toc a').length >= 3, page.slug + ' toc links')
    assert.equal($('.guide-pager').length, 1, page.slug + ' pager')
    assert.equal($('.guide-pager a').length, 2, page.slug + ' pager links')
    assert.equal($('.guide-related').length, 1, page.slug + ' related')
    assert.equal($('.katex-error').length, 0, page.slug + ' katex error')
    const prose = $('.guide-prose').clone()
    prose.find('.katex, code, pre, script, style, svg').remove()
    const text = prose.text()
    assert.ok(!text.includes('$'), page.slug + ' raw $')
    assert.doesNotMatch(text, /\\[A-Za-z]+/, page.slug + ' raw TeX')
    assert.ok(!text.includes('undefined'), page.slug + ' undefined')
    assert.ok(!text.includes('[object Object]'), page.slug + ' object')
    totals.insight += $('.guide-insight').length
    totals.callout += $('.guide-callout').length
    totals.compare += $('.guide-compare').length
    totals.disclosure += $('.guide-disclosure').length
    totals.reflection += $('.guide-reflection').length
    totals.exercise += $('.guide-exercise').length
    totals.further += $('.guide-further').length
    totals.figure += $('.guide-figure img').length
    totals.quote += $('.guide-quote').length
    totals.term += $('.guide-term').length
    totals.atom += $('.guide-atom-ref').length
    totals.related += $('.guide-related-list li').length
    totals.pager += $('.guide-pager a').length
    totals.mermaid += $('.guide-prose pre[data-language="mermaid"]').length + $('.guide-prose .mermaid').length
    totals.code += $('.guide-prose pre[data-language]:not([data-language="mermaid"])').length
    totals.table += $('.guide-prose table').length
    totals.katex += $('.katex').length
  }
  assert.ok(totals.insight >= 69)
  assert.ok(totals.reflection >= 69)
  assert.ok(totals.exercise >= 69)
  assert.ok(totals.further >= 69)
  assert.ok(totals.compare >= 1)
  assert.ok(totals.disclosure >= 1)
  assert.ok(totals.figure >= 1)
  assert.ok(totals.quote >= 1)
  assert.ok(totals.term >= 1)
  assert.ok(totals.atom >= 1)
  assert.ok(totals.related >= 138)
  assert.equal(totals.pager, 138)
  assert.ok(totals.mermaid >= 1)
  assert.ok(totals.code >= 4)
  assert.ok(totals.table >= 2)
  assert.ok(totals.katex >= 10)
  assert.ok(totals.callout >= 1)
})

test('Agent Infra guide landing and article pages are built, complete and navigable', (t) => {
  if (!existsSync('dist/guides/agent-infra-engineer/index.html')) return t.skip('dist not built')
  const manifest = guideBooks.find((b) => b.role === 'agent-infra-engineer')
  const resolved = resolveGuideBook(manifest, entries)
  const landing = load(readFileSync('dist/guides/agent-infra-engineer/index.html', 'utf8'))
  assert.equal(landing('h1').length, 1)
  assert.equal(landing('.guide-page-list li').length, 80)
  assert.equal(landing('.guide-sidebar').length, 1)
  assert.equal(landing('.guide-sidebar a[data-guide-link]').length, 80)
  assert.equal(landing('[data-guide-continue]').length, 1)
  assert.equal(landing('.guide-book-contents .guide-part-block').length, 10)
  assert.ok(landing('main').text().includes('10 篇 · 23 章 · 80 页'))

  const totals = {
    insight: 0, callout: 0, compare: 0, disclosure: 0, reflection: 0, exercise: 0,
    further: 0, figure: 0, quote: 0, term: 0, atom: 0, related: 0, pager: 0,
    mermaid: 0, code: 0, table: 0, katex: 0,
  }
  for (const page of resolved.pages) {
    const file = `dist/guides/agent-infra-engineer/${page.slug}/index.html`
    assert.ok(existsSync(file), 'missing page ' + page.slug)
    const $ = load(readFileSync(file, 'utf8'))
    assert.equal($('h1').length, 1, page.slug + ' h1')
    assert.equal($('.guide-prose').length, 1, page.slug + ' prose')
    assert.equal($('.guide-sidebar').length, 1, page.slug + ' sidebar')
    assert.equal($('.guide-sidebar a[data-guide-link][aria-current="page"]').length, 1, page.slug + ' current')
    assert.equal($('.guide-toc').length, 1, page.slug + ' toc')
    assert.ok($('.guide-toc a').length >= 3, page.slug + ' toc links')
    assert.equal($('.guide-pager').length, 1, page.slug + ' pager')
    assert.equal($('.guide-pager a').length, 2, page.slug + ' pager links')
    assert.equal($('.guide-related').length, 1, page.slug + ' related')
    assert.equal($('.katex-error').length, 0, page.slug + ' katex error')
    const prose = $('.guide-prose').clone()
    prose.find('.katex, code, pre, script, style, svg').remove()
    const text = prose.text()
    assert.ok(!text.includes('$'), page.slug + ' raw $')
    assert.doesNotMatch(text, /\\[A-Za-z]+/, page.slug + ' raw TeX')
    assert.ok(!text.includes('undefined'), page.slug + ' undefined')
    assert.ok(!text.includes('[object Object]'), page.slug + ' object')
    totals.insight += $('.guide-insight').length
    totals.callout += $('.guide-callout').length
    totals.compare += $('.guide-compare').length
    totals.disclosure += $('.guide-disclosure').length
    totals.reflection += $('.guide-reflection').length
    totals.exercise += $('.guide-exercise').length
    totals.further += $('.guide-further').length
    totals.figure += $('.guide-figure img').length
    totals.quote += $('.guide-quote').length
    totals.term += $('.guide-term').length
    totals.atom += $('.guide-atom-ref').length
    totals.related += $('.guide-related-list li').length
    totals.pager += $('.guide-pager a').length
    totals.mermaid += $('.guide-prose pre[data-language="mermaid"]').length + $('.guide-prose .mermaid').length
    totals.code += $('.guide-prose pre[data-language]:not([data-language="mermaid"])').length
    totals.table += $('.guide-prose table').length
    totals.katex += $('.katex').length
  }
  assert.ok(totals.insight >= 80)
  assert.ok(totals.reflection >= 80)
  assert.ok(totals.exercise >= 80)
  assert.ok(totals.further >= 80)
  assert.ok(totals.compare >= 1)
  assert.ok(totals.disclosure >= 1)
  assert.ok(totals.figure >= 1)
  assert.ok(totals.quote >= 1)
  assert.ok(totals.term >= 1)
  assert.ok(totals.atom >= 1)
  assert.ok(totals.related >= 160)
  assert.equal(totals.pager, 160)
  assert.ok(totals.mermaid >= 1)
  assert.ok(totals.code >= 4)
  assert.ok(totals.table >= 2)
  assert.ok(totals.katex >= 10)
})

test('Pretraining guide landing and article pages are built, complete and navigable', (t) => {
  if (!existsSync('dist/guides/pretraining-engineer/index.html')) return t.skip('dist not built')
  const manifest = guideBooks.find((b) => b.role === 'pretraining-engineer')
  const resolved = resolveGuideBook(manifest, entries)
  const landing = load(readFileSync('dist/guides/pretraining-engineer/index.html', 'utf8'))
  assert.equal(landing('h1').length, 1)
  assert.equal(landing('.guide-page-list li').length, 86)
  assert.equal(landing('.guide-sidebar').length, 1)
  assert.equal(landing('.guide-sidebar a[data-guide-link]').length, 86)
  assert.equal(landing('[data-guide-continue]').length, 1)
  assert.equal(landing('.guide-book-contents .guide-part-block').length, 10)
  assert.ok(landing('main').text().includes('10 篇 · 22 章 · 86 页'))

  const totals = {
    insight: 0, callout: 0, compare: 0, disclosure: 0, reflection: 0, exercise: 0,
    further: 0, figure: 0, quote: 0, term: 0, atom: 0, related: 0, pager: 0,
    mermaid: 0, code: 0, table: 0, katex: 0,
  }
  for (const page of resolved.pages) {
    const file = `dist/guides/pretraining-engineer/${page.slug}/index.html`
    assert.ok(existsSync(file), 'missing page ' + page.slug)
    const $ = load(readFileSync(file, 'utf8'))
    assert.equal($('h1').length, 1, page.slug + ' h1')
    assert.equal($('.guide-prose').length, 1, page.slug + ' prose')
    assert.equal($('.guide-sidebar').length, 1, page.slug + ' sidebar')
    assert.equal($('.guide-sidebar a[data-guide-link][aria-current="page"]').length, 1, page.slug + ' current')
    assert.equal($('.guide-toc').length, 1, page.slug + ' toc')
    assert.ok($('.guide-toc a').length >= 3, page.slug + ' toc links')
    assert.equal($('.guide-pager').length, 1, page.slug + ' pager')
    assert.equal($('.guide-pager a').length, 2, page.slug + ' pager links')
    assert.equal($('.guide-related').length, 1, page.slug + ' related')
    assert.equal($('.katex-error').length, 0, page.slug + ' katex error')
    const prose = $('.guide-prose').clone()
    prose.find('.katex, code, pre, script, style, svg').remove()
    const text = prose.text()
    assert.ok(!text.includes('$'), page.slug + ' raw $')
    assert.doesNotMatch(text, /\\[A-Za-z]+/, page.slug + ' raw TeX')
    assert.ok(!text.includes('undefined'), page.slug + ' undefined')
    assert.ok(!text.includes('[object Object]'), page.slug + ' object')
    totals.insight += $('.guide-insight').length
    totals.callout += $('.guide-callout').length
    totals.compare += $('.guide-compare').length
    totals.disclosure += $('.guide-disclosure').length
    totals.reflection += $('.guide-reflection').length
    totals.exercise += $('.guide-exercise').length
    totals.further += $('.guide-further').length
    totals.figure += $('.guide-figure img').length
    totals.quote += $('.guide-quote').length
    totals.term += $('.guide-term').length
    totals.atom += $('.guide-atom-ref').length
    totals.related += $('.guide-related-list li').length
    totals.pager += $('.guide-pager a').length
    totals.mermaid += $('.guide-prose pre[data-language="mermaid"]').length + $('.guide-prose .mermaid').length
    totals.code += $('.guide-prose pre[data-language]:not([data-language="mermaid"])').length
    totals.table += $('.guide-prose table').length
    totals.katex += $('.katex').length
  }
  assert.ok(totals.insight >= 86)
  assert.ok(totals.reflection >= 86)
  assert.ok(totals.exercise >= 86)
  assert.ok(totals.further >= 86)
  assert.ok(totals.compare >= 1)
  assert.ok(totals.disclosure >= 1)
  assert.ok(totals.figure >= 1)
  assert.ok(totals.quote >= 1)
  assert.ok(totals.term >= 1)
  assert.ok(totals.atom >= 1)
  assert.ok(totals.related >= 172)
  assert.equal(totals.pager, 172)
  assert.ok(totals.mermaid >= 1)
  assert.ok(totals.code >= 4)
  assert.ok(totals.table >= 2)
  assert.ok(totals.katex >= 10)
})

test('Data Engineer guide landing and article pages are built, complete and navigable', (t) => {
  if (!existsSync('dist/guides/data-engineer/index.html')) return t.skip('dist not built')
  const manifest = guideBooks.find((b) => b.role === 'data-engineer')
  const resolved = resolveGuideBook(manifest, entries)
  const landing = load(readFileSync('dist/guides/data-engineer/index.html', 'utf8'))
  assert.equal(landing('h1').length, 1)
  assert.equal(landing('.guide-page-list li').length, 89)
  assert.equal(landing('.guide-sidebar').length, 1)
  assert.equal(landing('.guide-sidebar a[data-guide-link]').length, 89)
  assert.equal(landing('[data-guide-continue]').length, 1)
  assert.equal(landing('.guide-book-contents .guide-part-block').length, 10)
  assert.ok(landing('main').text().includes('10 篇 · 23 章 · 89 页'))

  const totals = {
    insight: 0, callout: 0, compare: 0, disclosure: 0, reflection: 0, exercise: 0,
    further: 0, figure: 0, quote: 0, term: 0, atom: 0, related: 0, pager: 0,
    mermaid: 0, code: 0, table: 0, katex: 0,
  }
  for (const page of resolved.pages) {
    const file = `dist/guides/data-engineer/${page.slug}/index.html`
    assert.ok(existsSync(file), 'missing page ' + page.slug)
    const $ = load(readFileSync(file, 'utf8'))
    assert.equal($('h1').length, 1, page.slug + ' h1')
    assert.equal($('.guide-prose').length, 1, page.slug + ' prose')
    assert.equal($('.guide-sidebar').length, 1, page.slug + ' sidebar')
    assert.equal($('.guide-sidebar a[data-guide-link][aria-current="page"]').length, 1, page.slug + ' current')
    assert.equal($('.guide-toc').length, 1, page.slug + ' toc')
    assert.ok($('.guide-toc a').length >= 3, page.slug + ' toc links')
    assert.equal($('.guide-pager').length, 1, page.slug + ' pager')
    assert.equal($('.guide-pager a').length, 2, page.slug + ' pager links')
    assert.equal($('.guide-related').length, 1, page.slug + ' related')
    assert.equal($('.katex-error').length, 0, page.slug + ' katex error')
    const prose = $('.guide-prose').clone()
    prose.find('.katex, code, pre, script, style, svg').remove()
    const text = prose.text()
    assert.ok(!text.includes('$'), page.slug + ' raw $')
    assert.doesNotMatch(text, /\\[A-Za-z]+/, page.slug + ' raw TeX')
    assert.ok(!text.includes('undefined'), page.slug + ' undefined')
    assert.ok(!text.includes('[object Object]'), page.slug + ' object')
    totals.insight += $('.guide-insight').length
    totals.callout += $('.guide-callout').length
    totals.compare += $('.guide-compare').length
    totals.disclosure += $('.guide-disclosure').length
    totals.reflection += $('.guide-reflection').length
    totals.exercise += $('.guide-exercise').length
    totals.further += $('.guide-further').length
    totals.figure += $('.guide-figure img').length
    totals.quote += $('.guide-quote').length
    totals.term += $('.guide-term').length
    totals.atom += $('.guide-atom-ref').length
    totals.related += $('.guide-related-list li').length
    totals.pager += $('.guide-pager a').length
    totals.mermaid += $('.guide-prose pre[data-language="mermaid"]').length + $('.guide-prose .mermaid').length
    totals.code += $('.guide-prose pre[data-language]:not([data-language="mermaid"])').length
    totals.table += $('.guide-prose table').length
    totals.katex += $('.katex').length
  }
  assert.ok(totals.insight >= 89)
  assert.ok(totals.reflection >= 89)
  assert.ok(totals.exercise >= 89)
  assert.ok(totals.further >= 89)
  assert.ok(totals.compare >= 1)
  assert.ok(totals.disclosure >= 1)
  assert.ok(totals.figure >= 1)
  assert.ok(totals.quote >= 1)
  assert.ok(totals.term >= 1)
  assert.ok(totals.atom >= 1)
  assert.ok(totals.related >= 178)
  assert.equal(totals.pager, 178)
  assert.ok(totals.mermaid >= 1)
  assert.ok(totals.code >= 4)
  assert.ok(totals.table >= 2)
  assert.ok(totals.katex >= 10)
})

test('Post-training guide landing and article pages are built, complete and navigable', (t) => {
  if (!existsSync('dist/guides/posttrain-engineer/index.html')) return t.skip('dist not built')
  const manifest = guideBooks.find((b) => b.role === 'posttrain-engineer')
  const resolved = resolveGuideBook(manifest, entries)
  const landing = load(readFileSync('dist/guides/posttrain-engineer/index.html', 'utf8'))
  assert.equal(landing('h1').length, 1)
  assert.equal(landing('.guide-page-list li').length, 80)
  assert.equal(landing('.guide-sidebar').length, 1)
  assert.equal(landing('.guide-sidebar a[data-guide-link]').length, 80)
  assert.equal(landing('[data-guide-continue]').length, 1)
  assert.equal(landing('.guide-book-contents .guide-part-block').length, 10)
  assert.ok(landing('main').text().includes('10 篇 · 22 章 · 80 页'))

  const totals = {
    insight: 0, callout: 0, compare: 0, disclosure: 0, reflection: 0, exercise: 0,
    further: 0, figure: 0, quote: 0, term: 0, atom: 0, related: 0, pager: 0,
    mermaid: 0, code: 0, table: 0, katex: 0,
  }
  for (const page of resolved.pages) {
    const file = `dist/guides/posttrain-engineer/${page.slug}/index.html`
    assert.ok(existsSync(file), 'missing page ' + page.slug)
    const $ = load(readFileSync(file, 'utf8'))
    assert.equal($('h1').length, 1, page.slug + ' h1')
    assert.equal($('.guide-prose').length, 1, page.slug + ' prose')
    assert.equal($('.guide-sidebar').length, 1, page.slug + ' sidebar')
    assert.equal($('.guide-sidebar a[data-guide-link][aria-current="page"]').length, 1, page.slug + ' current')
    assert.equal($('.guide-toc').length, 1, page.slug + ' toc')
    assert.ok($('.guide-toc a').length >= 3, page.slug + ' toc links')
    assert.equal($('.guide-pager').length, 1, page.slug + ' pager')
    assert.equal($('.guide-pager a').length, 2, page.slug + ' pager links')
    assert.equal($('.guide-related').length, 1, page.slug + ' related')
    assert.equal($('.katex-error').length, 0, page.slug + ' katex error')
    const prose = $('.guide-prose').clone()
    prose.find('.katex, code, pre, script, style, svg').remove()
    const text = prose.text()
    assert.ok(!text.includes('$'), page.slug + ' raw $')
    assert.doesNotMatch(text, /\\[A-Za-z]+/, page.slug + ' raw TeX')
    assert.ok(!text.includes('undefined'), page.slug + ' undefined')
    assert.ok(!text.includes('[object Object]'), page.slug + ' object')
    totals.insight += $('.guide-insight').length
    totals.callout += $('.guide-callout').length
    totals.compare += $('.guide-compare').length
    totals.disclosure += $('.guide-disclosure').length
    totals.reflection += $('.guide-reflection').length
    totals.exercise += $('.guide-exercise').length
    totals.further += $('.guide-further').length
    totals.figure += $('.guide-figure img').length
    totals.quote += $('.guide-quote').length
    totals.term += $('.guide-term').length
    totals.atom += $('.guide-atom-ref').length
    totals.related += $('.guide-related-list li').length
    totals.pager += $('.guide-pager a').length
    totals.mermaid += $('.guide-prose pre[data-language="mermaid"]').length + $('.guide-prose .mermaid').length
    totals.code += $('.guide-prose pre[data-language]:not([data-language="mermaid"])').length
    totals.table += $('.guide-prose table').length
    totals.katex += $('.katex').length
  }
  assert.ok(totals.insight >= 80)
  assert.ok(totals.reflection >= 80)
  assert.ok(totals.exercise >= 80)
  assert.ok(totals.further >= 80)
  assert.ok(totals.compare >= 1)
  assert.ok(totals.disclosure >= 1)
  assert.ok(totals.figure >= 1)
  assert.ok(totals.quote >= 1)
  assert.ok(totals.term >= 1)
  assert.ok(totals.atom >= 1)
  assert.ok(totals.related >= 160)
  assert.equal(totals.pager, 160)
  assert.ok(totals.mermaid >= 1)
  assert.ok(totals.code >= 4)
  assert.ok(totals.table >= 2)
  assert.ok(totals.katex >= 10)
})

test('RL guide landing and article pages are built, complete and navigable', (t) => {
  if (!existsSync('dist/guides/rl-engineer/index.html')) return t.skip('dist not built')
  const manifest = guideBooks.find((b) => b.role === 'rl-engineer')
  const resolved = resolveGuideBook(manifest, entries)
  const landing = load(readFileSync('dist/guides/rl-engineer/index.html', 'utf8'))
  assert.equal(landing('h1').length, 1)
  assert.equal(landing('.guide-page-list li').length, 92)
  assert.equal(landing('.guide-sidebar').length, 1)
  assert.equal(landing('.guide-sidebar a[data-guide-link]').length, 92)
  assert.equal(landing('[data-guide-continue]').length, 1)
  assert.equal(landing('.guide-book-contents .guide-part-block').length, 10)
  assert.ok(landing('main').text().includes('10 篇 · 24 章 · 92 页'))

  const totals = {
    insight: 0, callout: 0, compare: 0, disclosure: 0, reflection: 0, exercise: 0,
    further: 0, figure: 0, quote: 0, term: 0, atom: 0, related: 0, pager: 0,
    mermaid: 0, code: 0, table: 0, katex: 0,
  }
  for (const page of resolved.pages) {
    const file = `dist/guides/rl-engineer/${page.slug}/index.html`
    assert.ok(existsSync(file), 'missing page ' + page.slug)
    const $ = load(readFileSync(file, 'utf8'))
    assert.equal($('h1').length, 1, page.slug + ' h1')
    assert.equal($('.guide-prose').length, 1, page.slug + ' prose')
    assert.equal($('.guide-sidebar').length, 1, page.slug + ' sidebar')
    assert.equal($('.guide-sidebar a[data-guide-link][aria-current="page"]').length, 1, page.slug + ' current')
    assert.equal($('.guide-toc').length, 1, page.slug + ' toc')
    assert.ok($('.guide-toc a').length >= 3, page.slug + ' toc links')
    assert.equal($('.guide-pager').length, 1, page.slug + ' pager')
    assert.equal($('.guide-pager a').length, 2, page.slug + ' pager links')
    assert.equal($('.guide-related').length, 1, page.slug + ' related')
    assert.equal($('.katex-error').length, 0, page.slug + ' katex error')
    const prose = $('.guide-prose').clone()
    prose.find('.katex, code, pre, script, style, svg').remove()
    const text = prose.text()
    assert.ok(!text.includes('$'), page.slug + ' raw $')
    assert.doesNotMatch(text, /\\[A-Za-z]+/, page.slug + ' raw TeX')
    assert.ok(!text.includes('undefined'), page.slug + ' undefined')
    assert.ok(!text.includes('[object Object]'), page.slug + ' object')
    totals.insight += $('.guide-insight').length
    totals.callout += $('.guide-callout').length
    totals.compare += $('.guide-compare').length
    totals.disclosure += $('.guide-disclosure').length
    totals.reflection += $('.guide-reflection').length
    totals.exercise += $('.guide-exercise').length
    totals.further += $('.guide-further').length
    totals.figure += $('.guide-figure img').length
    totals.quote += $('.guide-quote').length
    totals.term += $('.guide-term').length
    totals.atom += $('.guide-atom-ref').length
    totals.related += $('.guide-related-list li').length
    totals.pager += $('.guide-pager a').length
    totals.mermaid += $('.guide-prose pre[data-language="mermaid"]').length + $('.guide-prose .mermaid').length
    totals.code += $('.guide-prose pre[data-language]:not([data-language="mermaid"])').length
    totals.table += $('.guide-prose table').length
    totals.katex += $('.katex').length
  }
  assert.ok(totals.insight >= 92)
  assert.ok(totals.reflection >= 92)
  assert.ok(totals.exercise >= 92)
  assert.ok(totals.further >= 92)
  assert.ok(totals.compare >= 1)
  assert.ok(totals.disclosure >= 1)
  assert.ok(totals.figure >= 1)
  assert.ok(totals.quote >= 1)
  assert.ok(totals.term >= 1)
  assert.ok(totals.atom >= 1)
  assert.ok(totals.related >= 184)
  assert.equal(totals.pager, 184)
  assert.ok(totals.mermaid >= 1)
  assert.ok(totals.code >= 4)
  assert.ok(totals.table >= 2)
  assert.ok(totals.katex >= 10)
})

test('Researcher guide landing and article pages are built, complete and navigable', (t) => {
  if (!existsSync('dist/guides/researcher/index.html')) return t.skip('dist not built')
  const manifest = guideBooks.find((b) => b.role === 'researcher')
  const resolved = resolveGuideBook(manifest, entries)
  const landing = load(readFileSync('dist/guides/researcher/index.html', 'utf8'))
  assert.equal(landing('h1').length, 1)
  assert.equal(landing('.guide-page-list li').length, 92)
  assert.equal(landing('.guide-sidebar').length, 1)
  assert.equal(landing('.guide-sidebar a[data-guide-link]').length, 92)
  assert.equal(landing('[data-guide-continue]').length, 1)
  assert.equal(landing('.guide-book-contents .guide-part-block').length, 10)
  assert.ok(landing('main').text().includes('10 篇 · 21 章 · 92 页'))

  const totals = {
    insight: 0, callout: 0, compare: 0, disclosure: 0, reflection: 0, exercise: 0,
    further: 0, figure: 0, quote: 0, term: 0, atom: 0, related: 0, pager: 0,
    mermaid: 0, code: 0, table: 0, katex: 0,
  }
  for (const page of resolved.pages) {
    const file = `dist/guides/researcher/${page.slug}/index.html`
    assert.ok(existsSync(file), 'missing page ' + page.slug)
    const $ = load(readFileSync(file, 'utf8'))
    assert.equal($('h1').length, 1, page.slug + ' h1')
    assert.equal($('.guide-prose').length, 1, page.slug + ' prose')
    assert.equal($('.guide-sidebar').length, 1, page.slug + ' sidebar')
    assert.equal($('.guide-sidebar a[data-guide-link][aria-current="page"]').length, 1, page.slug + ' current')
    assert.equal($('.guide-toc').length, 1, page.slug + ' toc')
    assert.ok($('.guide-toc a').length >= 3, page.slug + ' toc links')
    assert.equal($('.guide-pager').length, 1, page.slug + ' pager')
    assert.equal($('.guide-pager a').length, 2, page.slug + ' pager links')
    assert.equal($('.guide-related').length, 1, page.slug + ' related')
    assert.equal($('.katex-error').length, 0, page.slug + ' katex error')
    const prose = $('.guide-prose').clone()
    prose.find('.katex, code, pre, script, style, svg').remove()
    const text = prose.text()
    assert.ok(!text.includes('$'), page.slug + ' raw $')
    assert.doesNotMatch(text, /\\[A-Za-z]+/, page.slug + ' raw TeX')
    assert.ok(!text.includes('undefined'), page.slug + ' undefined')
    assert.ok(!text.includes('[object Object]'), page.slug + ' object')
    totals.insight += $('.guide-insight').length
    totals.callout += $('.guide-callout').length
    totals.compare += $('.guide-compare').length
    totals.disclosure += $('.guide-disclosure').length
    totals.reflection += $('.guide-reflection').length
    totals.exercise += $('.guide-exercise').length
    totals.further += $('.guide-further').length
    totals.figure += $('.guide-figure img').length
    totals.quote += $('.guide-quote').length
    totals.term += $('.guide-term').length
    totals.atom += $('.guide-atom-ref').length
    totals.related += $('.guide-related-list li').length
    totals.pager += $('.guide-pager a').length
    totals.mermaid += $('.guide-prose pre[data-language="mermaid"]').length + $('.guide-prose .mermaid').length
    totals.code += $('.guide-prose pre[data-language]:not([data-language="mermaid"])').length
    totals.table += $('.guide-prose table').length
    totals.katex += $('.katex').length
  }
  assert.ok(totals.insight >= 92)
  assert.ok(totals.reflection >= 92)
  assert.ok(totals.exercise >= 92)
  assert.ok(totals.further >= 92)
  assert.ok(totals.compare >= 1)
  assert.ok(totals.disclosure >= 1)
  assert.ok(totals.figure >= 1)
  assert.ok(totals.quote >= 1)
  assert.ok(totals.term >= 1)
  assert.ok(totals.atom >= 1)
  assert.ok(totals.callout >= 1)
  assert.ok(totals.related >= 184)
  assert.equal(totals.pager, 184)
  assert.ok(totals.mermaid >= 1)
  assert.ok(totals.code >= 4)
  assert.ok(totals.table >= 2)
  assert.ok(totals.katex >= 10)
})

test('Multimodal guide landing and article pages are built, complete and navigable', (t) => {
  if (!existsSync('dist/guides/multimodal-engineer/index.html')) return t.skip('dist not built')
  const manifest = guideBooks.find((b) => b.role === 'multimodal-engineer')
  const resolved = resolveGuideBook(manifest, entries)
  const landing = load(readFileSync('dist/guides/multimodal-engineer/index.html', 'utf8'))
  assert.equal(landing('h1').length, 1)
  assert.equal(landing('.guide-page-list li').length, 98)
  assert.equal(landing('.guide-sidebar').length, 1)
  assert.equal(landing('.guide-sidebar a[data-guide-link]').length, 98)
  assert.equal(landing('[data-guide-continue]').length, 1)
  assert.equal(landing('.guide-book-contents .guide-part-block').length, 10)
  assert.ok(landing('main').text().includes('10 篇 · 25 章 · 98 页'))

  const totals = {
    insight: 0, callout: 0, compare: 0, disclosure: 0, reflection: 0, exercise: 0,
    further: 0, figure: 0, quote: 0, term: 0, atom: 0, related: 0, pager: 0,
    mermaid: 0, code: 0, table: 0, katex: 0,
  }
  for (const page of resolved.pages) {
    const file = `dist/guides/multimodal-engineer/${page.slug}/index.html`
    assert.ok(existsSync(file), 'missing page ' + page.slug)
    const $ = load(readFileSync(file, 'utf8'))
    assert.equal($('h1').length, 1, page.slug + ' h1')
    assert.equal($('.guide-prose').length, 1, page.slug + ' prose')
    assert.equal($('.guide-sidebar').length, 1, page.slug + ' sidebar')
    assert.equal($('.guide-sidebar a[data-guide-link][aria-current="page"]').length, 1, page.slug + ' current')
    assert.equal($('.guide-toc').length, 1, page.slug + ' toc')
    assert.ok($('.guide-toc a').length >= 3, page.slug + ' toc links')
    assert.equal($('.guide-pager').length, 1, page.slug + ' pager')
    assert.equal($('.guide-pager a').length, 2, page.slug + ' pager links')
    assert.equal($('.guide-related').length, 1, page.slug + ' related')
    assert.equal($('.katex-error').length, 0, page.slug + ' katex error')
    const prose = $('.guide-prose').clone()
    prose.find('.katex, code, pre, script, style, svg').remove()
    const text = prose.text()
    assert.ok(!text.includes('$'), page.slug + ' raw $')
    assert.doesNotMatch(text, /\\[A-Za-z]+/, page.slug + ' raw TeX')
    assert.ok(!text.includes('undefined'), page.slug + ' undefined')
    assert.ok(!text.includes('[object Object]'), page.slug + ' object')
    totals.insight += $('.guide-insight').length
    totals.callout += $('.guide-callout').length
    totals.compare += $('.guide-compare').length
    totals.disclosure += $('.guide-disclosure').length
    totals.reflection += $('.guide-reflection').length
    totals.exercise += $('.guide-exercise').length
    totals.further += $('.guide-further').length
    totals.figure += $('.guide-figure img').length
    totals.quote += $('.guide-quote').length
    totals.term += $('.guide-term').length
    totals.atom += $('.guide-atom-ref').length
    totals.related += $('.guide-related-list li').length
    totals.pager += $('.guide-pager a').length
    totals.mermaid += $('.guide-prose pre[data-language="mermaid"]').length + $('.guide-prose .mermaid').length
    totals.code += $('.guide-prose pre[data-language]:not([data-language="mermaid"])').length
    totals.table += $('.guide-prose table').length
    totals.katex += $('.katex').length
  }
  assert.ok(totals.insight >= 98)
  assert.ok(totals.reflection >= 98)
  assert.ok(totals.exercise >= 98)
  assert.ok(totals.further >= 98)
  assert.ok(totals.compare >= 1)
  assert.ok(totals.disclosure >= 1)
  assert.ok(totals.figure >= 1)
  assert.ok(totals.quote >= 1)
  assert.ok(totals.term >= 1)
  assert.ok(totals.atom >= 1)
  assert.ok(totals.callout >= 1)
  assert.ok(totals.related >= 196)
  assert.equal(totals.pager, 196)
  assert.ok(totals.mermaid >= 1)
  assert.ok(totals.code >= 4)
  assert.ok(totals.table >= 2)
  assert.ok(totals.katex >= 10)
})

test('AI Infra guide landing and article pages are built, complete and navigable', (t) => {
  if (!existsSync('dist/guides/ai-infra-engineer/index.html')) return t.skip('dist not built')
  const manifest = guideBooks.find((b) => b.role === 'ai-infra-engineer')
  const resolved = resolveGuideBook(manifest, entries)
  const landing = load(readFileSync('dist/guides/ai-infra-engineer/index.html', 'utf8'))
  assert.equal(landing('h1').length, 1)
  assert.equal(landing('.guide-page-list li').length, 101)
  assert.equal(landing('.guide-sidebar').length, 1)
  assert.equal(landing('.guide-sidebar a[data-guide-link]').length, 101)
  assert.equal(landing('[data-guide-continue]').length, 1)
  assert.equal(landing('.guide-book-contents .guide-part-block').length, 10)
  assert.ok(landing('main').text().includes('10 篇 · 26 章 · 101 页'))

  const totals = {
    insight: 0, callout: 0, compare: 0, disclosure: 0, reflection: 0, exercise: 0,
    further: 0, figure: 0, quote: 0, term: 0, atom: 0, related: 0, pager: 0,
    mermaid: 0, code: 0, table: 0, katex: 0,
  }
  for (const page of resolved.pages) {
    const file = `dist/guides/ai-infra-engineer/${page.slug}/index.html`
    assert.ok(existsSync(file), 'missing page ' + page.slug)
    const $ = load(readFileSync(file, 'utf8'))
    assert.equal($('h1').length, 1, page.slug + ' h1')
    assert.equal($('.guide-prose').length, 1, page.slug + ' prose')
    assert.equal($('.guide-sidebar').length, 1, page.slug + ' sidebar')
    assert.equal($('.guide-sidebar a[data-guide-link][aria-current="page"]').length, 1, page.slug + ' current')
    assert.equal($('.guide-toc').length, 1, page.slug + ' toc')
    assert.ok($('.guide-toc a').length >= 3, page.slug + ' toc links')
    assert.equal($('.guide-pager').length, 1, page.slug + ' pager')
    assert.equal($('.guide-pager a').length, 2, page.slug + ' pager links')
    assert.equal($('.guide-related').length, 1, page.slug + ' related')
    assert.equal($('.katex-error').length, 0, page.slug + ' katex error')
    const prose = $('.guide-prose').clone()
    prose.find('.katex, code, pre, script, style, svg').remove()
    const text = prose.text()
    assert.ok(!text.includes('$'), page.slug + ' raw $')
    assert.doesNotMatch(text, /\\[A-Za-z]+/, page.slug + ' raw TeX')
    assert.ok(!text.includes('undefined'), page.slug + ' undefined')
    assert.ok(!text.includes('[object Object]'), page.slug + ' object')
    totals.insight += $('.guide-insight').length
    totals.callout += $('.guide-callout').length
    totals.compare += $('.guide-compare').length
    totals.disclosure += $('.guide-disclosure').length
    totals.reflection += $('.guide-reflection').length
    totals.exercise += $('.guide-exercise').length
    totals.further += $('.guide-further').length
    totals.figure += $('.guide-figure img').length
    totals.quote += $('.guide-quote').length
    totals.term += $('.guide-term').length
    totals.atom += $('.guide-atom-ref').length
    totals.related += $('.guide-related-list li').length
    totals.pager += $('.guide-pager a').length
    totals.mermaid += $('.guide-prose pre[data-language="mermaid"]').length + $('.guide-prose .mermaid').length
    totals.code += $('.guide-prose pre[data-language]:not([data-language="mermaid"])').length
    totals.table += $('.guide-prose table').length
    totals.katex += $('.katex').length
  }
  assert.ok(totals.insight >= 101)
  assert.ok(totals.reflection >= 101)
  assert.ok(totals.exercise >= 101)
  assert.ok(totals.further >= 101)
  assert.ok(totals.compare >= 1)
  assert.ok(totals.disclosure >= 1)
  assert.ok(totals.figure >= 1)
  assert.ok(totals.quote >= 1)
  assert.ok(totals.term >= 1)
  assert.ok(totals.atom >= 1)
  assert.ok(totals.callout >= 1)
  assert.ok(totals.related >= 202)
  assert.equal(totals.pager, 202)
  assert.ok(totals.mermaid >= 1)
  assert.ok(totals.code >= 4)
  assert.ok(totals.table >= 2)
  assert.ok(totals.katex >= 10)
})

test('Inference Optimization guide landing and article pages are built, complete and navigable', (t) => {
  if (!existsSync('dist/guides/inference-engineer/index.html')) return t.skip('dist not built')
  const manifest = guideBooks.find((b) => b.role === 'inference-engineer')
  const resolved = resolveGuideBook(manifest, entries)
  const landing = load(readFileSync('dist/guides/inference-engineer/index.html', 'utf8'))
  assert.equal(landing('h1').length, 1)
  assert.equal(landing('.guide-page-list li').length, 83)
  assert.equal(landing('.guide-sidebar').length, 1)
  assert.equal(landing('.guide-sidebar a[data-guide-link]').length, 83)
  assert.equal(landing('[data-guide-continue]').length, 1)
  assert.equal(landing('.guide-book-contents .guide-part-block').length, 10)
  assert.ok(landing('main').text().includes('10 篇 · 26 章 · 83 页'))

  const totals = {
    insight: 0, callout: 0, compare: 0, disclosure: 0, reflection: 0, exercise: 0,
    further: 0, figure: 0, quote: 0, term: 0, atom: 0, related: 0, pager: 0,
    mermaid: 0, code: 0, table: 0, katex: 0,
  }
  for (const page of resolved.pages) {
    const file = `dist/guides/inference-engineer/${page.slug}/index.html`
    assert.ok(existsSync(file), 'missing page ' + page.slug)
    const $ = load(readFileSync(file, 'utf8'))
    assert.equal($('h1').length, 1, page.slug + ' h1')
    assert.equal($('.guide-prose').length, 1, page.slug + ' prose')
    assert.equal($('.guide-sidebar').length, 1, page.slug + ' sidebar')
    assert.equal($('.guide-sidebar a[data-guide-link][aria-current="page"]').length, 1, page.slug + ' current')
    assert.equal($('.guide-toc').length, 1, page.slug + ' toc')
    assert.ok($('.guide-toc a').length >= 3, page.slug + ' toc links')
    assert.equal($('.guide-pager').length, 1, page.slug + ' pager')
    assert.equal($('.guide-pager a').length, 2, page.slug + ' pager links')
    assert.equal($('.guide-related').length, 1, page.slug + ' related')
    assert.equal($('.katex-error').length, 0, page.slug + ' katex error')
    const prose = $('.guide-prose').clone()
    prose.find('.katex, code, pre, script, style, svg').remove()
    const text = prose.text()
    assert.ok(!text.includes('$'), page.slug + ' raw $')
    assert.doesNotMatch(text, /\\[A-Za-z]+/, page.slug + ' raw TeX')
    assert.ok(!text.includes('undefined'), page.slug + ' undefined')
    assert.ok(!text.includes('[object Object]'), page.slug + ' object')
    totals.insight += $('.guide-insight').length
    totals.callout += $('.guide-callout').length
    totals.compare += $('.guide-compare').length
    totals.disclosure += $('.guide-disclosure').length
    totals.reflection += $('.guide-reflection').length
    totals.exercise += $('.guide-exercise').length
    totals.further += $('.guide-further').length
    totals.figure += $('.guide-figure img').length
    totals.quote += $('.guide-quote').length
    totals.term += $('.guide-term').length
    totals.atom += $('.guide-atom-ref').length
    totals.related += $('.guide-related-list li').length
    totals.pager += $('.guide-pager a').length
    totals.mermaid += $('.guide-prose pre[data-language="mermaid"]').length + $('.guide-prose .mermaid').length
    totals.code += $('.guide-prose pre[data-language]:not([data-language="mermaid"])').length
    totals.table += $('.guide-prose table').length
    totals.katex += $('.katex').length
  }
  assert.ok(totals.insight >= 83)
  assert.ok(totals.reflection >= 83)
  assert.ok(totals.exercise >= 83)
  assert.ok(totals.further >= 83)
  assert.ok(totals.compare >= 1)
  assert.ok(totals.disclosure >= 1)
  assert.ok(totals.figure >= 1)
  assert.ok(totals.quote >= 1)
  assert.ok(totals.term >= 1)
  assert.ok(totals.atom >= 1)
  assert.ok(totals.related >= 166)
  assert.equal(totals.pager, 166)
  assert.ok(totals.mermaid >= 1)
  assert.ok(totals.code >= 4)
  assert.ok(totals.table >= 2)
  assert.ok(totals.katex >= 10)
})

test('RAG and Search guide landing and article pages are built, complete and navigable', (t) => {
  if (!existsSync('dist/guides/rag-search-engineer/index.html')) return t.skip('dist not built')
  const manifest = guideBooks.find((b) => b.role === 'rag-search-engineer')
  const resolved = resolveGuideBook(manifest, entries)
  const landing = load(readFileSync('dist/guides/rag-search-engineer/index.html', 'utf8'))
  assert.equal(landing('h1').length, 1)
  assert.equal(landing('.guide-page-list li').length, 94)
  assert.equal(landing('.guide-sidebar').length, 1)
  assert.equal(landing('.guide-sidebar a[data-guide-link]').length, 94)
  assert.equal(landing('[data-guide-continue]').length, 1)
  assert.equal(landing('.guide-book-contents .guide-part-block').length, 10)
  assert.ok(landing('main').text().includes('10 篇 · 28 章 · 94 页'))

  const totals = {
    insight: 0, callout: 0, compare: 0, disclosure: 0, reflection: 0, exercise: 0,
    further: 0, figure: 0, quote: 0, term: 0, atom: 0, related: 0, pager: 0,
    mermaid: 0, code: 0, table: 0, katex: 0,
  }
  for (const page of resolved.pages) {
    const file = `dist/guides/rag-search-engineer/${page.slug}/index.html`
    assert.ok(existsSync(file), 'missing page ' + page.slug)
    const $ = load(readFileSync(file, 'utf8'))
    assert.equal($('h1').length, 1, page.slug + ' h1')
    assert.equal($('.guide-prose').length, 1, page.slug + ' prose')
    assert.equal($('.guide-sidebar').length, 1, page.slug + ' sidebar')
    assert.equal($('.guide-sidebar a[data-guide-link][aria-current="page"]').length, 1, page.slug + ' current')
    assert.equal($('.guide-toc').length, 1, page.slug + ' toc')
    assert.ok($('.guide-toc a').length >= 3, page.slug + ' toc links')
    assert.equal($('.guide-pager').length, 1, page.slug + ' pager')
    assert.equal($('.guide-pager a').length, 2, page.slug + ' pager links')
    assert.equal($('.guide-related').length, 1, page.slug + ' related')
    assert.equal($('.katex-error').length, 0, page.slug + ' katex error')
    const prose = $('.guide-prose').clone()
    prose.find('.katex, code, pre, script, style, svg').remove()
    const text = prose.text()
    assert.ok(!text.includes('$'), page.slug + ' raw $')
    assert.doesNotMatch(text, /\\[A-Za-z]+/, page.slug + ' raw TeX')
    assert.ok(!text.includes('undefined'), page.slug + ' undefined')
    assert.ok(!text.includes('[object Object]'), page.slug + ' object')
    totals.insight += $('.guide-insight').length
    totals.callout += $('.guide-callout').length
    totals.compare += $('.guide-compare').length
    totals.disclosure += $('.guide-disclosure').length
    totals.reflection += $('.guide-reflection').length
    totals.exercise += $('.guide-exercise').length
    totals.further += $('.guide-further').length
    totals.figure += $('.guide-figure img').length
    totals.quote += $('.guide-quote').length
    totals.term += $('.guide-term').length
    totals.atom += $('.guide-atom-ref').length
    totals.related += $('.guide-related-list li').length
    totals.pager += $('.guide-pager a').length
    totals.mermaid += $('.guide-prose pre[data-language="mermaid"]').length + $('.guide-prose .mermaid').length
    totals.code += $('.guide-prose pre[data-language]:not([data-language="mermaid"])').length
    totals.table += $('.guide-prose table').length
    totals.katex += $('.katex').length
  }
  assert.ok(totals.insight >= 94)
  assert.ok(totals.reflection >= 94)
  assert.ok(totals.exercise >= 94)
  assert.ok(totals.further >= 94)
  assert.ok(totals.compare >= 1)
  assert.ok(totals.disclosure >= 1)
  assert.ok(totals.figure >= 1)
  assert.ok(totals.quote >= 1)
  assert.ok(totals.term >= 1)
  assert.ok(totals.atom >= 1)
  assert.ok(totals.related >= 188)
  assert.equal(totals.pager, 188)
  assert.ok(totals.mermaid >= 1)
  assert.ok(totals.code >= 4)
  assert.ok(totals.table >= 2)
  assert.ok(totals.katex >= 10)
})

test('AI Evaluation and Safety guide landing and article pages are built, complete and navigable', (t) => {
  if (!existsSync('dist/guides/eval-safety-engineer/index.html')) return t.skip('dist not built')
  const manifest = guideBooks.find((b) => b.role === 'eval-safety-engineer')
  const resolved = resolveGuideBook(manifest, entries)
  const landing = load(readFileSync('dist/guides/eval-safety-engineer/index.html', 'utf8'))
  assert.equal(landing('h1').length, 1)
  assert.equal(landing('.guide-page-list li').length, 100)
  assert.equal(landing('.guide-sidebar').length, 1)
  assert.equal(landing('.guide-sidebar a[data-guide-link]').length, 100)
  assert.equal(landing('[data-guide-continue]').length, 1)
  assert.equal(landing('.guide-book-contents .guide-part-block').length, 10)
  assert.ok(landing('main').text().includes('10 篇 · 24 章 · 100 页'))

  const totals = {
    insight: 0, callout: 0, compare: 0, disclosure: 0, reflection: 0, exercise: 0,
    further: 0, figure: 0, quote: 0, term: 0, atom: 0, related: 0, pager: 0,
    mermaid: 0, code: 0, table: 0, katex: 0,
  }
  for (const page of resolved.pages) {
    const file = `dist/guides/eval-safety-engineer/${page.slug}/index.html`
    assert.ok(existsSync(file), 'missing page ' + page.slug)
    const $ = load(readFileSync(file, 'utf8'))
    assert.equal($('h1').length, 1, page.slug + ' h1')
    assert.equal($('.guide-prose').length, 1, page.slug + ' prose')
    assert.equal($('.guide-sidebar').length, 1, page.slug + ' sidebar')
    assert.equal($('.guide-sidebar a[data-guide-link][aria-current="page"]').length, 1, page.slug + ' current')
    assert.equal($('.guide-toc').length, 1, page.slug + ' toc')
    assert.ok($('.guide-toc a').length >= 3, page.slug + ' toc links')
    assert.equal($('.guide-pager').length, 1, page.slug + ' pager')
    assert.equal($('.guide-pager a').length, 2, page.slug + ' pager links')
    assert.equal($('.guide-related').length, 1, page.slug + ' related')
    assert.equal($('.katex-error').length, 0, page.slug + ' katex error')
    const prose = $('.guide-prose').clone()
    prose.find('.katex, code, pre, script, style, svg').remove()
    const text = prose.text()
    assert.ok(!text.includes('$'), page.slug + ' raw $')
    assert.doesNotMatch(text, /\\[A-Za-z]+/, page.slug + ' raw TeX')
    assert.ok(!text.includes('undefined'), page.slug + ' undefined')
    assert.ok(!text.includes('[object Object]'), page.slug + ' object')
    totals.insight += $('.guide-insight').length
    totals.callout += $('.guide-callout').length
    totals.compare += $('.guide-compare').length
    totals.disclosure += $('.guide-disclosure').length
    totals.reflection += $('.guide-reflection').length
    totals.exercise += $('.guide-exercise').length
    totals.further += $('.guide-further').length
    totals.figure += $('.guide-figure img').length
    totals.quote += $('.guide-quote').length
    totals.term += $('.guide-term').length
    totals.atom += $('.guide-atom-ref').length
    totals.related += $('.guide-related-list li').length
    totals.pager += $('.guide-pager a').length
    totals.mermaid += $('.guide-prose pre[data-language="mermaid"]').length + $('.guide-prose .mermaid').length
    totals.code += $('.guide-prose pre[data-language]:not([data-language="mermaid"])').length
    totals.table += $('.guide-prose table').length
    totals.katex += $('.katex').length
  }
  assert.ok(totals.insight >= 100)
  assert.ok(totals.reflection >= 100)
  assert.ok(totals.exercise >= 100)
  assert.ok(totals.further >= 100)
  assert.ok(totals.compare >= 1)
  assert.ok(totals.disclosure >= 1)
  assert.ok(totals.figure >= 1)
  assert.ok(totals.quote >= 1)
  assert.ok(totals.term >= 1)
  assert.ok(totals.atom >= 1)
  assert.ok(totals.related >= 200)
  assert.equal(totals.pager, 200)
  assert.ok(totals.mermaid >= 1)
  assert.ok(totals.code >= 4)
  assert.ok(totals.table >= 2)
  assert.ok(totals.katex >= 10)
})

test('Alignment and Interpretability guide landing and article pages are built, complete and navigable', (t) => {
  if (!existsSync('dist/guides/alignment-researcher/index.html')) return t.skip('dist not built')
  const manifest = guideBooks.find((b) => b.role === 'alignment-researcher')
  const resolved = resolveGuideBook(manifest, entries)
  const landing = load(readFileSync('dist/guides/alignment-researcher/index.html', 'utf8'))
  assert.equal(landing('h1').length, 1)
  assert.equal(landing('.guide-page-list li').length, 100)
  assert.equal(landing('.guide-sidebar').length, 1)
  assert.equal(landing('.guide-sidebar a[data-guide-link]').length, 100)
  assert.equal(landing('[data-guide-continue]').length, 1)
  assert.equal(landing('.guide-book-contents .guide-part-block').length, 10)
  assert.ok(landing('main').text().includes('10 篇 · 28 章 · 100 页'))

  const totals = {
    insight: 0, callout: 0, compare: 0, disclosure: 0, reflection: 0, exercise: 0,
    further: 0, figure: 0, quote: 0, term: 0, atom: 0, related: 0, pager: 0,
    mermaid: 0, code: 0, table: 0, katex: 0,
  }
  for (const page of resolved.pages) {
    const file = `dist/guides/alignment-researcher/${page.slug}/index.html`
    assert.ok(existsSync(file), 'missing page ' + page.slug)
    const $ = load(readFileSync(file, 'utf8'))
    assert.equal($('h1').length, 1, page.slug + ' h1')
    assert.equal($('.guide-prose').length, 1, page.slug + ' prose')
    assert.equal($('.guide-sidebar').length, 1, page.slug + ' sidebar')
    assert.equal($('.guide-sidebar a[data-guide-link][aria-current="page"]').length, 1, page.slug + ' current')
    assert.equal($('.guide-toc').length, 1, page.slug + ' toc')
    assert.ok($('.guide-toc a').length >= 2, page.slug + ' toc links')
    assert.equal($('.guide-pager').length, 1, page.slug + ' pager')
    assert.equal($('.guide-pager a').length, 2, page.slug + ' pager links')
    assert.equal($('.guide-related').length, 1, page.slug + ' related')
    assert.equal($('.katex-error').length, 0, page.slug + ' katex error')
    const prose = $('.guide-prose').clone()
    prose.find('.katex, code, pre, script, style, svg').remove()
    const text = prose.text()
    assert.ok(!text.includes('$'), page.slug + ' raw $')
    assert.doesNotMatch(text, /\\[A-Za-z]+/, page.slug + ' raw TeX')
    assert.ok(!text.includes('undefined'), page.slug + ' undefined')
    assert.ok(!text.includes('[object Object]'), page.slug + ' object')
    totals.insight += $('.guide-insight').length
    totals.callout += $('.guide-callout').length
    totals.compare += $('.guide-compare').length
    totals.disclosure += $('.guide-disclosure').length
    totals.reflection += $('.guide-reflection').length
    totals.exercise += $('.guide-exercise').length
    totals.further += $('.guide-further').length
    totals.figure += $('.guide-figure img').length
    totals.quote += $('.guide-quote').length
    totals.term += $('.guide-term').length
    totals.atom += $('.guide-atom-ref').length
    totals.related += $('.guide-related-list li').length
    totals.pager += $('.guide-pager a').length
    totals.mermaid += $('.guide-prose pre[data-language="mermaid"]').length + $('.guide-prose .mermaid').length
    totals.code += $('.guide-prose pre[data-language]:not([data-language="mermaid"])').length
    totals.table += $('.guide-prose table').length
    totals.katex += $('.katex').length
  }
  assert.ok(totals.insight >= 100)
  assert.ok(totals.reflection >= 100)
  assert.ok(totals.exercise >= 100)
  assert.ok(totals.further >= 100)
  assert.ok(totals.compare >= 1)
  assert.ok(totals.disclosure >= 1)
  assert.ok(totals.figure >= 1)
  assert.ok(totals.quote >= 1)
  assert.ok(totals.term >= 1)
  assert.ok(totals.atom >= 1)
  assert.ok(totals.related >= 200)
  assert.equal(totals.pager, 200)
  assert.ok(totals.mermaid >= 1)
  assert.ok(totals.code >= 4)
  assert.ok(totals.table >= 2)
  assert.ok(totals.katex >= 10)
})

test('Embodied AI Engineer guide landing and article pages are built, complete and navigable', (t) => {
  if (!existsSync('dist/guides/embodied-ai-engineer/index.html')) return t.skip('dist not built')
  const manifest = guideBooks.find((b) => b.role === 'embodied-ai-engineer')
  const resolved = resolveGuideBook(manifest, entries)
  const landing = load(readFileSync('dist/guides/embodied-ai-engineer/index.html', 'utf8'))
  assert.equal(landing('h1').length, 1)
  assert.equal(landing('.guide-page-list li').length, 100)
  assert.equal(landing('.guide-sidebar').length, 1)
  assert.equal(landing('.guide-sidebar a[data-guide-link]').length, 100)
  assert.equal(landing('[data-guide-continue]').length, 1)
  assert.equal(landing('.guide-book-contents .guide-part-block').length, 10)
  assert.ok(landing('main').text().includes('10 篇 · 30 章 · 100 页'))

  const totals = {
    insight: 0, callout: 0, compare: 0, disclosure: 0, reflection: 0, exercise: 0,
    further: 0, figure: 0, quote: 0, term: 0, atom: 0, related: 0, pager: 0,
    mermaid: 0, code: 0, table: 0, katex: 0,
  }
  for (const page of resolved.pages) {
    const file = `dist/guides/embodied-ai-engineer/${page.slug}/index.html`
    assert.ok(existsSync(file), 'missing page ' + page.slug)
    const $ = load(readFileSync(file, 'utf8'))
    assert.equal($('h1').length, 1, page.slug + ' h1')
    assert.equal($('.guide-prose').length, 1, page.slug + ' prose')
    assert.equal($('.guide-sidebar').length, 1, page.slug + ' sidebar')
    assert.equal($('.guide-sidebar a[data-guide-link][aria-current="page"]').length, 1, page.slug + ' current')
    assert.equal($('.guide-toc').length, 1, page.slug + ' toc')
    assert.ok($('.guide-toc a').length >= 2, page.slug + ' toc links')
    assert.equal($('.guide-pager').length, 1, page.slug + ' pager')
    assert.equal($('.guide-pager a').length, 2, page.slug + ' pager links')
    assert.equal($('.guide-related').length, 1, page.slug + ' related')
    assert.equal($('.katex-error').length, 0, page.slug + ' katex error')
    const prose = $('.guide-prose').clone()
    prose.find('.katex, code, pre, script, style, svg').remove()
    const text = prose.text()
    assert.ok(!text.includes('$'), page.slug + ' raw $')
    assert.doesNotMatch(text, /\\[A-Za-z]+/, page.slug + ' raw TeX')
    assert.ok(!text.includes('undefined'), page.slug + ' undefined')
    assert.ok(!text.includes('[object Object]'), page.slug + ' object')
    totals.insight += $('.guide-insight').length
    totals.callout += $('.guide-callout').length
    totals.compare += $('.guide-compare').length
    totals.disclosure += $('.guide-disclosure').length
    totals.reflection += $('.guide-reflection').length
    totals.exercise += $('.guide-exercise').length
    totals.further += $('.guide-further').length
    totals.figure += $('.guide-figure img').length
    totals.quote += $('.guide-quote').length
    totals.term += $('.guide-term').length
    totals.atom += $('.guide-atom-ref').length
    totals.related += $('.guide-related-list li').length
    totals.pager += $('.guide-pager a').length
    totals.mermaid += $('.guide-prose pre[data-language="mermaid"]').length + $('.guide-prose .mermaid').length
    totals.code += $('.guide-prose pre[data-language]:not([data-language="mermaid"])').length
    totals.table += $('.guide-prose table').length
    totals.katex += $('.katex').length
  }
  assert.ok(totals.insight >= 100)
  assert.ok(totals.reflection >= 100)
  assert.ok(totals.exercise >= 100)
  assert.ok(totals.further >= 100)
  assert.ok(totals.compare >= 1)
  assert.ok(totals.disclosure >= 1)
  assert.ok(totals.figure >= 1)
  assert.ok(totals.quote >= 1)
  assert.ok(totals.term >= 1)
  assert.ok(totals.atom >= 1)
  assert.ok(totals.related >= 200)
  assert.equal(totals.pager, 200)
  assert.ok(totals.mermaid >= 1)
  assert.ok(totals.code >= 4)
  assert.ok(totals.table >= 2)
  assert.ok(totals.katex >= 10)
})

test('guide entries are indexed in the catalog and old hub redirects to guides', (t) => {
  if (!existsSync('dist/catalog.json')) return t.skip('dist not built')
  const { entries: catalog } = JSON.parse(readFileSync('dist/catalog.json', 'utf8'))
  const book = catalog.find((e) => e.uid === guideBookUid('agent-harness-engineer'))
  assert.ok(book)
  assert.equal(book.kind, '岗位指南')
  assert.equal(book.pages, 73)
  assert.equal(book.href, builtBase + guideHref('agent-harness-engineer'))
  const harness = resolveGuideBook(guideBooks.find((b) => b.role === 'agent-harness-engineer'), entries)
  for (const page of harness.pages) {
    const entry = catalog.find((e) => e.uid === guidePageUid('agent-harness-engineer', page.slug))
    assert.ok(entry, page.slug)
    assert.equal(entry.href, builtBase + page.href)
    assert.equal(entry.kind, '岗位指南')
  }
  for (const role of roles) assert.ok(catalog.some((e) => e.uid === guideBookUid(role.slug)), role.slug)
  const appBook = catalog.find((e) => e.uid === guideBookUid('agent-app-engineer'))
  assert.ok(appBook)
  assert.equal(appBook.kind, '岗位指南')
  assert.equal(appBook.pages, 69)
  assert.equal(appBook.href, builtBase + guideHref('agent-app-engineer'))
  const appResolved = resolveGuideBook(guideBooks.find((b) => b.role === 'agent-app-engineer'), entries)
  for (const page of appResolved.pages) {
    const entry = catalog.find((e) => e.uid === guidePageUid('agent-app-engineer', page.slug))
    assert.ok(entry, page.slug)
    assert.equal(entry.href, builtBase + page.href)
    assert.equal(entry.kind, '岗位指南')
  }
  const infraBook = catalog.find((e) => e.uid === guideBookUid('agent-infra-engineer'))
  assert.ok(infraBook)
  assert.equal(infraBook.kind, '岗位指南')
  assert.equal(infraBook.pages, 80)
  assert.equal(infraBook.href, builtBase + guideHref('agent-infra-engineer'))
  const infraResolved = resolveGuideBook(guideBooks.find((b) => b.role === 'agent-infra-engineer'), entries)
  for (const page of infraResolved.pages) {
    const entry = catalog.find((e) => e.uid === guidePageUid('agent-infra-engineer', page.slug))
    assert.ok(entry, page.slug)
    assert.equal(entry.href, builtBase + page.href)
    assert.equal(entry.kind, '岗位指南')
  }
  const ptBook = catalog.find((e) => e.uid === guideBookUid('pretraining-engineer'))
  assert.ok(ptBook)
  assert.equal(ptBook.kind, '岗位指南')
  assert.equal(ptBook.pages, 86)
  assert.equal(ptBook.href, builtBase + guideHref('pretraining-engineer'))
  const ptResolved = resolveGuideBook(guideBooks.find((b) => b.role === 'pretraining-engineer'), entries)
  for (const page of ptResolved.pages) {
    const entry = catalog.find((e) => e.uid === guidePageUid('pretraining-engineer', page.slug))
    assert.ok(entry, page.slug)
    assert.equal(entry.href, builtBase + page.href)
    assert.equal(entry.kind, '岗位指南')
  }
  const dataBook = catalog.find((e) => e.uid === guideBookUid('data-engineer'))
  assert.ok(dataBook)
  assert.equal(dataBook.kind, '岗位指南')
  assert.equal(dataBook.pages, 89)
  assert.equal(dataBook.href, builtBase + guideHref('data-engineer'))
  const dataResolvedCatalog = resolveGuideBook(guideBooks.find((b) => b.role === 'data-engineer'), entries)
  for (const page of dataResolvedCatalog.pages) {
    const entry = catalog.find((e) => e.uid === guidePageUid('data-engineer', page.slug))
    assert.ok(entry, page.slug)
    assert.equal(entry.href, builtBase + page.href)
    assert.equal(entry.kind, '岗位指南')
  }
  const postBook = catalog.find((e) => e.uid === guideBookUid('posttrain-engineer'))
  assert.ok(postBook)
  assert.equal(postBook.kind, '岗位指南')
  assert.equal(postBook.pages, 80)
  assert.equal(postBook.href, builtBase + guideHref('posttrain-engineer'))
  const postResolvedCatalog = resolveGuideBook(guideBooks.find((b) => b.role === 'posttrain-engineer'), entries)
  for (const page of postResolvedCatalog.pages) {
    const entry = catalog.find((e) => e.uid === guidePageUid('posttrain-engineer', page.slug))
    assert.ok(entry, page.slug)
    assert.equal(entry.href, builtBase + page.href)
    assert.equal(entry.kind, '岗位指南')
  }
  const rlBook = catalog.find((e) => e.uid === guideBookUid('rl-engineer'))
  assert.ok(rlBook)
  assert.equal(rlBook.kind, '岗位指南')
  assert.equal(rlBook.pages, 92)
  assert.equal(rlBook.href, builtBase + guideHref('rl-engineer'))
  const rlResolvedCatalog = resolveGuideBook(guideBooks.find((b) => b.role === 'rl-engineer'), entries)
  for (const page of rlResolvedCatalog.pages) {
    const entry = catalog.find((e) => e.uid === guidePageUid('rl-engineer', page.slug))
    assert.ok(entry, page.slug)
    assert.equal(entry.href, builtBase + page.href)
    assert.equal(entry.kind, '岗位指南')
  }
  const researcherBook = catalog.find((e) => e.uid === guideBookUid('researcher'))
  assert.ok(researcherBook)
  assert.equal(researcherBook.kind, '岗位指南')
  assert.equal(researcherBook.pages, 92)
  assert.equal(researcherBook.href, builtBase + guideHref('researcher'))
  const researcherResolvedCatalog = resolveGuideBook(guideBooks.find((b) => b.role === 'researcher'), entries)
  for (const page of researcherResolvedCatalog.pages) {
    const entry = catalog.find((e) => e.uid === guidePageUid('researcher', page.slug))
    assert.ok(entry, page.slug)
    assert.equal(entry.href, builtBase + page.href)
    assert.equal(entry.kind, '岗位指南')
  }
  const multimodalBook = catalog.find((e) => e.uid === guideBookUid('multimodal-engineer'))
  assert.ok(multimodalBook)
  assert.equal(multimodalBook.kind, '岗位指南')
  assert.equal(multimodalBook.pages, 98)
  assert.equal(multimodalBook.href, builtBase + guideHref('multimodal-engineer'))
  const multimodalResolvedCatalog = resolveGuideBook(guideBooks.find((b) => b.role === 'multimodal-engineer'), entries)
  for (const page of multimodalResolvedCatalog.pages) {
    const entry = catalog.find((e) => e.uid === guidePageUid('multimodal-engineer', page.slug))
    assert.ok(entry, page.slug)
    assert.equal(entry.href, builtBase + page.href)
    assert.equal(entry.kind, '岗位指南')
  }
  const aiInfraBook = catalog.find((e) => e.uid === guideBookUid('ai-infra-engineer'))
  assert.ok(aiInfraBook)
  assert.equal(aiInfraBook.kind, '岗位指南')
  assert.equal(aiInfraBook.pages, 101)
  assert.equal(aiInfraBook.href, builtBase + guideHref('ai-infra-engineer'))
  const aiInfraResolvedCatalog = resolveGuideBook(guideBooks.find((b) => b.role === 'ai-infra-engineer'), entries)
  for (const page of aiInfraResolvedCatalog.pages) {
    const entry = catalog.find((e) => e.uid === guidePageUid('ai-infra-engineer', page.slug))
    assert.ok(entry, page.slug)
    assert.equal(entry.href, builtBase + page.href)
    assert.equal(entry.kind, '岗位指南')
  }

  const inferenceBook = catalog.find((e) => e.uid === guideBookUid('inference-engineer'))
  assert.ok(inferenceBook)
  assert.equal(inferenceBook.kind, '岗位指南')
  assert.equal(inferenceBook.pages, 83)
  assert.equal(inferenceBook.href, builtBase + guideHref('inference-engineer'))
  const inferenceResolvedCatalog = resolveGuideBook(guideBooks.find((b) => b.role === 'inference-engineer'), entries)
  for (const page of inferenceResolvedCatalog.pages) {
    const entry = catalog.find((e) => e.uid === guidePageUid('inference-engineer', page.slug))
    assert.ok(entry, page.slug)
    assert.equal(entry.href, builtBase + page.href)
    assert.equal(entry.kind, '岗位指南')
  }
  const ragBook = catalog.find((e) => e.uid === guideBookUid('rag-search-engineer'))
  assert.ok(ragBook)
  assert.equal(ragBook.kind, '岗位指南')
  assert.equal(ragBook.pages, 94)
  assert.equal(ragBook.href, builtBase + guideHref('rag-search-engineer'))
  const ragResolvedCatalog = resolveGuideBook(guideBooks.find((b) => b.role === 'rag-search-engineer'), entries)
  for (const page of ragResolvedCatalog.pages) {
    const entry = catalog.find((e) => e.uid === guidePageUid('rag-search-engineer', page.slug))
    assert.ok(entry, page.slug)
    assert.equal(entry.href, builtBase + page.href)
    assert.equal(entry.kind, '岗位指南')
  }
  const evalSafetyBook = catalog.find((e) => e.uid === guideBookUid('eval-safety-engineer'))
  assert.ok(evalSafetyBook)
  assert.equal(evalSafetyBook.kind, '岗位指南')
  assert.equal(evalSafetyBook.pages, 100)
  assert.equal(evalSafetyBook.href, builtBase + guideHref('eval-safety-engineer'))
  const evalSafetyResolvedCatalog = resolveGuideBook(guideBooks.find((b) => b.role === 'eval-safety-engineer'), entries)
  for (const page of evalSafetyResolvedCatalog.pages) {
    const entry = catalog.find((e) => e.uid === guidePageUid('eval-safety-engineer', page.slug))
    assert.ok(entry, page.slug)
    assert.equal(entry.href, builtBase + page.href)
    assert.equal(entry.kind, '岗位指南')
  }

  const alignmentBook = catalog.find((e) => e.uid === guideBookUid('alignment-researcher'))
  assert.ok(alignmentBook)
  assert.equal(alignmentBook.kind, '岗位指南')
  assert.equal(alignmentBook.pages, 100)
  assert.equal(alignmentBook.href, builtBase + guideHref('alignment-researcher'))
  const alignmentResolvedCatalog = resolveGuideBook(guideBooks.find((b) => b.role === 'alignment-researcher'), entries)
  for (const page of alignmentResolvedCatalog.pages) {
    const entry = catalog.find((e) => e.uid === guidePageUid('alignment-researcher', page.slug))
    assert.ok(entry, page.slug)
    assert.equal(entry.href, builtBase + page.href)
    assert.equal(entry.kind, '岗位指南')
  }

  const embodiedBook = catalog.find((e) => e.uid === guideBookUid('embodied-ai-engineer'))
  assert.ok(embodiedBook)
  assert.equal(embodiedBook.kind, '岗位指南')
  assert.equal(embodiedBook.pages, 100)
  assert.equal(embodiedBook.href, builtBase + guideHref('embodied-ai-engineer'))
  const embodiedResolvedCatalog = resolveGuideBook(guideBooks.find((b) => b.role === 'embodied-ai-engineer'), entries)
  for (const page of embodiedResolvedCatalog.pages) {
    const entry = catalog.find((e) => e.uid === guidePageUid('embodied-ai-engineer', page.slug))
    assert.ok(entry, page.slug)
    assert.equal(entry.href, builtBase + page.href)
    assert.equal(entry.kind, '岗位指南')
  }

  const redirect = readFileSync('dist/careers/index.html', 'utf8')
  assert.ok(redirect.includes('location.replace'))
  assert.ok(redirect.includes('/guides/'))
  assert.equal(load(redirect)('h1').length, 1)
})

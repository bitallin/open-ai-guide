import profileData from '../data/careers/pretraining-profile.json' with { type: 'json' }
import modelData from '../data/careers/pretraining-model.json' with { type: 'json' }
import learningData from '../data/careers/pretraining-learning.json' with { type: 'json' }
import frontierData from '../data/careers/pretraining-frontier.json' with { type: 'json' }
import evolutionData from '../data/careers/pretraining-evolution.json' with { type: 'json' }
import interviewMeta from '../data/careers/interview/meta.json' with { type: 'json' }
import interviewF from '../data/careers/interview/foundations.json' with { type: 'json' }
import interviewP from '../data/careers/interview/principles.json' with { type: 'json' }
import interviewD from '../data/careers/interview/derivations.json' with { type: 'json' }
import interviewS from '../data/careers/interview/scenarios.json' with { type: 'json' }
import interviewSD from '../data/careers/interview/system-design.json' with { type: 'json' }
import interviewFU from '../data/careers/interview/followups.json' with { type: 'json' }
import { topic, sources, url, paths, pathCoverage } from './knowledge.ts'

export type Importance = 'must' | 'focus' | 'advanced' | 'elective'
export type QuestionCategory = 'F' | 'P' | 'D' | 'S' | 'SD' | 'FU'

export interface CareerProfile {
  id: string
  slug: string
  title: string
  english: string
  updated: string
  status: string
  tagline: string
  summary: string
  definition: string
  mission: string
  responsibility: string[]
  scope: { owns: string[]; collaborates: string[]; notOwns: string[] }
  boundaries: { role: string; theyOwn: string; pretrainOwns: string; handoff: string; confusion: string }[]
  workflow: { id: string; title: string; question: string; deliverables: string[]; capabilities: string[] }[]
  deliverables: { name: string; content: string; evidence: string }[]
  metrics: { name: string; definition: string; caution: string }[]
  trends: { title: string; summary: string; signal: string }[]
  evidence: { id: string; grade: string; org: string; role: string; url: string; signal: string; specific: string }[]
  careerDirections: { id: string; title: string; next: string[]; adjacent: string; evidence: string; risk: string; path: string }[]
}

export interface Level {
  id: string
  name: string
  alias: string
  scope: string
  autonomy: string
  deliverable: string
  evidence: string
  boundary: string
}

export interface Capability {
  id: string
  title: string
  importance: Importance
  rating: number[]
  topics: string[]
  statement: string
  objective: string
  check: string
  failure: string
  questions: string[]
}

export interface CapabilityModule {
  id: string
  title: string
  question: string
  capabilities: Capability[]
}

export interface CapabilityDomain {
  id: string
  title: string
  short: string
  question: string
  summary: string
  modules: CapabilityModule[]
}

export interface PrereqEdge {
  from: string
  to: string
  type: 'hard' | 'soft'
  why: string
}

export interface StageOutcomes {
  explain: string[]
  derive: string[]
  analyze: string[]
  compare: string[]
  judge: string[]
}

export interface LearningStage {
  id: string
  key: string
  title: string
  duration: string
  why: string
  capabilities: string[]
  outcomes: StageOutcomes
  gate: string[]
  commonFailure: string
}

export interface RoadmapStage {
  stage: string
  weeks: string
  emphasis: string
  skipIf: string
  gate: string
}

export interface Roadmap {
  id: string
  title: string
  audience: string
  fitSignals: string[]
  entryTest: string
  goal: string
  roleTarget: string
  duration: string
  hoursPerWeek: string
  stages: RoadmapStage[]
  pitfalls: string[]
}

export interface DiagnosticItem {
  id: string
  question: string
  pass: string
  capabilities: string[]
}

export interface DiagnosticTier {
  id: string
  title: string
  rule: string
  items: DiagnosticItem[]
}

export interface Playbook {
  id: string
  title: string
  situation: string
  question: string
  steps: { action: string; capabilities: string[]; output: string }[]
  decision: string
  antiPatterns: string[]
}

export interface Followup {
  q: string
  a: string
}

export interface InterviewQuestion {
  id: string
  category: QuestionCategory
  level: string
  title: string
  question: string
  intent: string
  answer: string[]
  formula?: string
  keyPoints: string[]
  followups: Followup[]
  pitfalls: string[]
  topics: string[]
  sources: string[]
}

export interface InterviewCategory {
  id: QuestionCategory
  name: string
  english: string
  goal: string
  strategy: string
  time: string
}

export interface FrontierEvidence {
  source: string
  claim: string
}

export interface EvolutionEra {
  id: string
  period: string
  title: string
  question: string
  driver: string
  shift: string
  roleImplication: string
  capabilities: string[]
  topics: string[]
  sources: string[]
}

export interface EvolutionThread {
  id: string
  title: string
  summary: string
  evidence: string
  capabilities: string[]
  topics: string[]
  sources: string[]
}

export interface FrontierItem {
  id: string
  title: string
  status: string
  statusLabel: string
  question: string
  whatChanged: string
  evidence: FrontierEvidence[]
  implications: string[]
  openQuestions: string[]
  signals: string[]
  practice: string[]
  capabilities: string[]
  topics: string[]
}

export const profile = profileData as unknown as CareerProfile
export const model = modelData as unknown as {
  updated: string
  importanceDefinitions: Record<Importance, { title: string; definition: string }>
  levels: Level[]
  ratingScale: { value: number; label: string; meaning: string }[]
  domains: CapabilityDomain[]
  graph: { edges: PrereqEdge[] }
}
export const learning = learningData as unknown as {
  updated: string
  principles: string[]
  stages: LearningStage[]
  diagnostic: { intro: string; tiers: DiagnosticTier[]; routing: { if: string; start: string; note: string }[] }
  roadmaps: Roadmap[]
  playbooks: Playbook[]
}
export const evolution = evolutionData as unknown as {
  updated: string
  premise: string
  eras: EvolutionEra[]
  threads: EvolutionThread[]
  readingMethod: string[]
}
export const frontier = frontierData as unknown as {
  updated: string
  thesis: string
  frontier: FrontierItem[]
  learningLoop: { step: string; detail: string; output: string }[]
  sourceTracks: { name: string; items: string; cadence: string }[]
}
export const interview = {
  ...interviewMeta,
  questions: [
    ...interviewF.questions,
    ...interviewP.questions,
    ...interviewD.questions,
    ...interviewS.questions,
    ...interviewSD.questions,
    ...interviewFU.questions,
  ],
} as unknown as {
  updated: string
  categories: InterviewCategory[]
  rubric: { dimension: string; weight: string; excellent: string; fail: string }[]
  answerStrategy: string[]
  commonMistakes: string[]
  questions: InterviewQuestion[]
}

export const careerBase = 'careers/pretraining-engineer/'
export const careerHref = (section = '') => url(careerBase + (section ? section + '/' : ''))

export const sections: { slug: string; title: string; short: string; question: string }[] = [
  { slug: '', title: '岗位全景', short: '全景', question: '这个岗位到底对什么负责、边界在哪、每天解决什么问题？' },
  { slug: 'competency', title: '能力模型', short: '能力', question: '岗位能力如何从领域、模块递归拆到可观察的具体能力？' },
  { slug: 'knowledge-tree', title: '知识树', short: '知识树', question: '需要哪些知识，哪些必学、重点、进阶或选修？' },
  { slug: 'evolution', title: '技术演进', short: '演进', question: '核心技术主线如何演化，哪些路线仍并行？' },
  { slug: 'prerequisites', title: '先修图', short: '先修', question: '先学什么、后学什么，跨领域能力如何依赖？' },
  { slug: 'roadmap', title: '学习路线', short: '路线', question: '不同基础应从哪进入，如何分阶段到达岗位要求？' },
  { slug: 'matrix', title: '能力矩阵', short: '矩阵', question: '每项能力在各资历层级达到什么程度，如何检验？' },
  { slug: 'outcomes', title: '学习成果', short: '成果', question: '每个阶段应能解释、推导、分析、比较和判断什么？' },
  { slug: 'interview', title: '面试体系', short: '面试', question: '六类题型如何考察原理、推导、场景、设计与判断？' },
  { slug: 'frontier', title: '研究前沿', short: '前沿', question: '2024–2026 的关键变化、开放问题与持续学习机制是什么？' },
  { slug: 'sources', title: '调研证据', short: '证据', question: '岗位要求、趋势与知识映射的证据是什么，局限在哪？' },
]

export const capabilityById = new Map<string, Capability & { domain: CapabilityDomain; module: CapabilityModule; stage?: LearningStage }>()
for (const domain of model.domains)
  for (const mod of domain.modules)
    for (const cap of mod.capabilities) capabilityById.set(cap.id, { ...cap, domain, module: mod })

for (const stage of learning.stages)
  for (const id of stage.capabilities) {
    const cap = capabilityById.get(id)
    if (cap) cap.stage = stage
  }

export const allCapabilities = [...capabilityById.values()]
export const questionById = new Map(interview.questions.map((q) => [q.id, q]))
export const categoryById = new Map(interview.categories.map((c) => [c.id, c]))
export const stageById = new Map(learning.stages.map((s) => [s.id, s]))
export const sourceById = new Map(sources.map((s) => [s.id, s]))

export function topicTitle(id: string) {
  return topic(id).title
}

export function capabilityUnitCount(cap: Capability) {
  return cap.topics.reduce((n, id) => n + topic(id).units.length, 0)
}

export function capabilityTopics(ids: string[]) {
  return [...new Set(ids)].map((id) => topic(id))
}

function unique<T>(xs: T[]) {
  return [...new Set(xs)]
}

export function prerequisiteClosure(ids: string[]) {
  const seen = new Set<string>(ids)
  const out: string[] = []
  const visit = (id: string) => {
    for (const cap of allCapabilities) {
      if (!cap.questions || cap.id !== id) continue
    }
    for (const e of model.graph.edges.filter((x) => x.to === id)) {
      if (seen.has(e.from)) continue
      seen.add(e.from)
      out.push(e.from)
      visit(e.from)
    }
  }
  ids.forEach(visit)
  return out
}

export function boundTopicsFor(ids: string[]) {
  const caps = ids.map((id) => capabilityById.get(id)).filter(Boolean) as (Capability & { domain: CapabilityDomain })[]
  const topics = unique(caps.flatMap((c) => c.topics))
  const units = topics.reduce((n, id) => n + topic(id).units.length, 0)
  return { caps, topics, units }
}

export function validateCareer() {
  const errors: string[] = []
  const warnings: string[] = []
  const err = (m: string) => errors.push(m)
  const warn = (m: string) => warnings.push(m)
  const topicIds = new Set<string>()
  // topic existence via the knowledge library; IDs are validated below by catching unknown topic() calls.
  const checkTopic = (id: string, where: string) => {
    try {
      const t = topic(id)
      if (t.status !== 'published') warn(`${where}: topic ${id} is not published`)
      topicIds.add(id)
      return t
    } catch {
      err(`${where}: unknown topic ${id}`)
      return null
    }
  }
  const sourceIds = new Set(sources.map((s) => s.id))
  const checkSource = (id: string, where: string) => {
    if (!sourceIds.has(id)) err(`${where}: unknown source ${id}`)
  }
  const capIds = new Set<string>()
  const importance = new Set<Importance>(['must', 'focus', 'advanced', 'elective'])
  if (profile.id !== 'pretraining' || !profile.title || profile.responsibility.length < 4) err('profile incomplete')
  if (model.levels.length < 3) err('expected at least 3 levels')
  for (const l of model.levels) if (!l.id || !l.name || !l.scope || !l.evidence) err('level incomplete ' + l.id)
  for (const e of profile.evidence) {
    if (!/^https:\/\//.test(e.url)) err('evidence url ' + e.id)
    if (!['A', 'B', 'C'].includes(e.grade)) err('evidence grade ' + e.id)
  }
  for (const t of profile.trends) if (!t.title || !t.summary || !t.signal) err('trend incomplete ' + t.title)
  for (const dir of profile.careerDirections ?? []) {
    if (!dir.id || !dir.title || !dir.adjacent || !dir.evidence || !dir.risk) err('career direction incomplete ' + dir.id)
    for (const c of dir.next) if (!capabilityById.has(c)) err(`career direction ${dir.id}: unknown capability ${c}`)
    if (!paths.some((p) => p.id === dir.path)) err(`career direction ${dir.id}: unknown path ${dir.path}`)
  }
  for (const w of profile.workflow) for (const c of w.capabilities) if (!capIds.has(c) && !capabilityById.has(c)) err(`workflow ${w.id}: unknown capability ${c}`)

  for (const domain of model.domains) {
    if (!domain.id || !domain.title || !domain.summary || !domain.question) err('domain incomplete ' + domain.id)
    if (domain.modules.length < 2) err(`domain ${domain.id}: too few modules`)
    for (const mod of domain.modules) {
      if (!mod.id || !mod.title || !mod.question) err('module incomplete ' + mod.id)
      if (mod.capabilities.length < 1) err(`module ${mod.id}: no capabilities`)
      for (const cap of mod.capabilities) {
        const w = `capability ${cap.id}`
        if (!/^PT-C\d{2}$/.test(cap.id)) err(`${w}: bad id`)
        if (capIds.has(cap.id)) err(`${w}: duplicate id`)
        capIds.add(cap.id)
        if (cap.title.length < 4 || cap.statement.length < 20 || cap.objective.length < 20 || cap.check.length < 20 || cap.failure.length < 10)
          err(`${w}: missing/short explanation`)
        if (!importance.has(cap.importance)) err(`${w}: bad importance`)
        if (!Array.isArray(cap.rating) || cap.rating.length !== 4 || cap.rating.some((x) => !Number.isInteger(x) || x < 0 || x > 4))
          err(`${w}: rating must be 4 integers in 0..4`)
        else {
          for (let i = 1; i < 4; i++) if (cap.rating[i] < cap.rating[i - 1]) err(`${w}: rating must be nondecreasing`)
          if (cap.importance === 'must' && cap.rating[1] < 2) err(`${w}: must capability must reach apply at L2`)
          if (cap.importance === 'focus' && cap.rating[2] < 2) err(`${w}: focus capability must reach apply at L3`)
          if ((cap.importance === 'advanced' || cap.importance === 'elective') && cap.rating[3] < 2) err(`${w}: advanced/elective must reach apply at L4`)
        }
        if (!Array.isArray(cap.topics) || cap.topics.length < 2) err(`${w}: needs at least 2 topics`)
        else for (const t of cap.topics) checkTopic(t, w)
        if (!Array.isArray(cap.questions) || cap.questions.length < 1) err(`${w}: no interview question mapping`)
      }
    }
  }
  if (capIds.size < 30) err('expected at least 30 capabilities')
  for (const e of model.graph.edges) {
    if (!capIds.has(e.from)) err(`graph: unknown from ${e.from}`)
    if (!capIds.has(e.to)) err(`graph: unknown to ${e.to}`)
    if (e.from === e.to) err(`graph: self edge ${e.from}`)
    if (!e.why || e.why.length < 12) err(`graph: missing why ${e.from}->${e.to}`)
    if (!['hard', 'soft'].includes(e.type)) err(`graph: bad type ${e.from}->${e.to}`)
  }
  const edgeKeys = model.graph.edges.map((e) => e.from + '>' + e.to)
  if (new Set(edgeKeys).size !== edgeKeys.length) err('graph: duplicate edge')
  // acyclic
  const state = new Map<string, number>()
  const visit = (id: string) => {
    if (state.get(id) === 2) return
    if (state.get(id) === 1) {
      err('graph cycle at ' + id)
      return
    }
    state.set(id, 1)
    for (const e of model.graph.edges.filter((x) => x.from === id)) visit(e.to)
    state.set(id, 2)
  }
  for (const id of capIds) visit(id)

  const stageCaps = new Map<string, string>()
  for (const stage of learning.stages) {
    if (!/^S\d$/.test(stage.id)) err('bad stage id ' + stage.id)
    if (!stage.title || !stage.why || stage.duration.length < 2) err('stage incomplete ' + stage.id)
    if (stage.capabilities.length < 1) err('stage empty ' + stage.id)
    for (const cap of stage.capabilities) {
      if (!capIds.has(cap)) err(`stage ${stage.id}: unknown capability ${cap}`)
      if (stageCaps.has(cap)) err(`stage: capability ${cap} appears in multiple stages`)
      stageCaps.set(cap, stage.id)
    }
    for (const key of ['explain', 'derive', 'analyze', 'compare', 'judge'] as const) {
      if (!Array.isArray(stage.outcomes[key]) || stage.outcomes[key].length < 2) err(`stage ${stage.id}: outcomes.${key} needs >=2`)
    }
    if (stage.gate.length < 2) err(`stage ${stage.id}: needs >=2 gates`)
    if (!stage.commonFailure) err(`stage ${stage.id}: missing commonFailure`)
  }
  const stageOrder = new Map(learning.stages.map((s, i) => [s.id, i]))
  for (const cap of capIds) if (!stageCaps.has(cap)) err(`capability ${cap}: not assigned to a learning stage`)
  for (const e of model.graph.edges) {
    const a = stageOrder.get(stageCaps.get(e.from) ?? '')
    const b = stageOrder.get(stageCaps.get(e.to) ?? '')
    if (a !== undefined && b !== undefined && a > b) err(`graph: ${e.from} (stage ${stageCaps.get(e.from)}) -> ${e.to} (stage ${stageCaps.get(e.to)}) violates stage order`)
  }

  if (learning.roadmaps.length < 4) err('expected at least 4 roadmaps')
  const seenRoadmapStages = new Set<string>()
  for (const r of learning.roadmaps) {
    if (!r.id || !r.title || !r.audience || !r.goal || !r.entryTest || r.stages.length < 5) err('roadmap incomplete ' + r.id)
    for (const s of r.stages) {
      if (!stageById.has(s.stage)) err(`roadmap ${r.id}: unknown stage ${s.stage}`)
      else seenRoadmapStages.add(s.stage)
      if (!s.emphasis || !s.gate || !s.skipIf) err(`roadmap ${r.id}/${s.stage}: incomplete`)
    }
    if (r.pitfalls.length < 2) err(`roadmap ${r.id}: pitfalls missing`)
  }
  for (const s of learning.stages) if (!seenRoadmapStages.has(s.id)) warn(`stage ${s.id} not covered by any roadmap`)

  for (const tier of learning.diagnostic.tiers) for (const item of tier.items) {
    for (const c of item.capabilities) if (!capIds.has(c)) err(`diagnostic ${item.id}: unknown capability ${c}`)
    if (!item.question || !item.pass) err(`diagnostic ${item.id}: incomplete`)
  }
  for (const p of learning.playbooks) {
    for (const st of p.steps) for (const c of st.capabilities) if (!capIds.has(c)) err(`playbook ${p.id}: unknown capability ${c}`)
  }

  // evolution
  if (evolution.eras.length < 5) err('evolution: expected at least 5 eras')
  for (const era of evolution.eras) {
    const w = `evolution ${era.id}`
    if (!era.period || !era.title || !era.question || !era.driver || !era.shift || !era.roleImplication) err(`${w}: incomplete`)
    for (const c of era.capabilities) if (!capIds.has(c)) err(`${w}: unknown capability ${c}`)
    for (const t of era.topics) checkTopic(t, w)
    for (const s of era.sources) checkSource(s, w)
  }
  for (const th of evolution.threads) {
    const w = `evolution thread ${th.id}`
    for (const c of th.capabilities) if (!capIds.has(c)) err(`${w}: unknown capability ${c}`)
    for (const t of th.topics) checkTopic(t, w)
    for (const s of th.sources) checkSource(s, w)
  }
  if (evolution.threads.length < 3) err('evolution: expected at least 3 threads')

  // interview
  const qIds = new Set<string>()
  const categories = new Set(interview.categories.map((c) => c.id))
  for (const c of interview.categories) {
    const n = interview.questions.filter((q) => q.category === c.id).length
    if (n < 5) err(`interview category ${c.id}: only ${n} questions`)
  }
  for (const q of interview.questions) {
    const w = `interview ${q.id}`
    if (qIds.has(q.id)) err(`${w}: duplicate id`)
    qIds.add(q.id)
    if (!categories.has(q.category)) err(`${w}: unknown category ${q.category}`)
    if (q.question.length < 15 || q.intent.length < 8) err(`${w}: missing prompt/intent`)
    if (!Array.isArray(q.answer) || q.answer.length < 2 || q.answer.join('').length < 180) err(`${w}: answer too short`)
    if (q.keyPoints.length < 3) err(`${w}: needs >=3 keyPoints`)
    if (q.followups.length < 1) err(`${w}: needs followups`)
    if (q.pitfalls.length < 1) err(`${w}: needs pitfalls`)
    if (q.topics.length < 1) err(`${w}: needs topics`)
    for (const t of q.topics) checkTopic(t, w)
    for (const s of q.sources ?? []) checkSource(s, w)
  }
  for (const cap of allCapabilities) for (const q of cap.questions) if (!qIds.has(q)) err(`capability ${cap.id}: unknown question ${q}`)

  // frontier
  for (const f of frontier.frontier) {
    const w = `frontier ${f.id}`
    if (f.evidence.length < 2) err(`${w}: needs >=2 evidence`)
    for (const e of f.evidence) checkSource(e.source, w)
    for (const t of f.topics) checkTopic(t, w)
    for (const c of f.capabilities) if (!capIds.has(c)) err(`${w}: unknown capability ${c}`)
    if (f.openQuestions.length < 2 || f.signals.length < 2 || f.practice.length < 1) err(`${w}: incomplete`)
  }

  // every core capability should appear in at least one profile workflow or frontier? soft check
  const used = new Set<string>()
  for (const dir of profile.careerDirections ?? []) {
    if (!dir.id || !dir.title || !dir.adjacent || !dir.evidence || !dir.risk) err('career direction incomplete ' + dir.id)
    for (const c of dir.next) if (!capabilityById.has(c)) err(`career direction ${dir.id}: unknown capability ${c}`)
    if (!paths.some((p) => p.id === dir.path)) err(`career direction ${dir.id}: unknown path ${dir.path}`)
  }
  for (const w of profile.workflow) for (const c of w.capabilities) used.add(c)
  for (const p of learning.playbooks) for (const st of p.steps) for (const c of st.capabilities) used.add(c)
  for (const f of frontier.frontier) for (const c of f.capabilities) used.add(c)
  for (const cap of allCapabilities) if (!used.has(cap.id)) warn(`capability ${cap.id} not used in workflow/playbook/frontier`)

  const path = paths.find((p) => p.id === 'pretraining')
  const pathTopics = new Set(path ? [...pathCoverage(path), ...path.prerequisites] : [])
  const missingFromPath = unique(allCapabilities.flatMap((c) => c.topics)).filter((id) => !pathTopics.has(id))
  for (const id of missingFromPath) err(`pretraining path does not cover career topic ${id}`)

  const must = allCapabilities.filter((c) => c.importance === 'must')
  const focus = allCapabilities.filter((c) => c.importance === 'focus')
  const advanced = allCapabilities.filter((c) => c.importance === 'advanced')
  const elective = allCapabilities.filter((c) => c.importance === 'elective')
  const topicIdsAll = unique(allCapabilities.flatMap((c) => c.topics))
  const units = topicIdsAll.reduce((n, id) => n + topic(id).units.length, 0)
  const usedSources = new Set<string>([
    ...allCapabilities.flatMap((c) => c.topics.flatMap((id) => topic(id).sources)),
    ...interview.questions.flatMap((q) => q.sources ?? []),
    ...frontier.frontier.flatMap((f) => f.evidence.map((e) => e.source)),
  ])
  const recentSources = [...usedSources].filter((id) => (sourceById.get(id)?.year ?? 0) >= 2024).length
  const stats = {
    domains: model.domains.length,
    modules: model.domains.reduce((n, d) => n + d.modules.length, 0),
    capabilities: capIds.size,
    must: must.length,
    focus: focus.length,
    advanced: advanced.length,
    elective: elective.length,
    topics: topicIdsAll.length,
    units,
    stages: learning.stages.length,
    roadmaps: learning.roadmaps.length,
    questions: interview.questions.length,
    categories: interview.categories.length,
    frontier: frontier.frontier.length,
    graphEdges: model.graph.edges.length,
    graphHard: model.graph.edges.filter((e) => e.type === 'hard').length,
    pathAligned: unique(allCapabilities.flatMap((c) => c.topics)).filter((id) => pathTopics.has(id)).length,
    sources: usedSources.size,
    recentSources,
  }
  const coverage = {
    topics: topicIdsAll.length,
    withTopics: allCapabilities.filter((c) => c.topics.length >= 2).length,
    withObjective: allCapabilities.filter((c) => c.objective.length >= 20).length,
    withCheck: allCapabilities.filter((c) => c.check.length >= 20).length,
    withQuestion: allCapabilities.filter((c) => c.questions.length >= 1).length,
    withStage: allCapabilities.filter((c) => c.stage).length,
    allTopicsPublished: topicIdsAll.every((id) => topic(id).status === 'published'),
  }
  return { errors, warnings, stats, coverage }
}

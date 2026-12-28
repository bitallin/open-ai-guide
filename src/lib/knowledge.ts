import foundations from '../data/knowledge/domains/foundations.json' with { type: 'json' }
import core from '../data/knowledge/domains/core.json' with { type: 'json' }
import systems from '../data/knowledge/domains/systems.json' with { type: 'json' }
import apps from '../data/knowledge/domains/apps.json' with { type: 'json' }
import agents from '../data/knowledge/domains/agents.json' with { type: 'json' }
import evalDomain from '../data/knowledge/domains/eval.json' with { type: 'json' }
import storylineData from '../data/knowledge/storylines.json' with { type: 'json' }
import pathData from '../data/knowledge/paths.json' with { type: 'json' }
import sourceData from '../data/knowledge/sources.json' with { type: 'json' }
import legacyData from '../data/knowledge/legacy.json' with { type: 'json' }

export type Status = 'pending' | 'practice' | 'drafting' | 'published'
export type SourceType =
  | 'course'
  | 'paper'
  | 'survey'
  | 'book'
  | 'report'
  | 'docs'
  | 'blog'
  | 'standard'
  | 'project'
export interface Source {
  id: string
  title: string
  authors: string
  org?: string
  year: number
  type: SourceType
  venue?: string
  url: string
  note?: string
  verified?: string
}
export interface Unit {
  id: string
  title: string
  summary: string
  keypoints: string[]
  sources: string[]
}
export interface Outcome {
  capability: string
  standard: string
}
export interface FrontierWork {
  title: string
  year: number
  summary: string
  sources: string[]
  kind?: string
}
export interface Topic {
  id: string
  title: string
  summary: string
  aliases: string[]
  status: Status
  requires: string[]
  related: string[]
  sources: string[]
  units: Unit[]
  outcomes?: Outcome[]
  frontier?: FrontierWork[]
}
export interface Branch {
  id: string
  title: string
  question: string
  summary: string
  topics: Topic[]
  outcomes?: Outcome[]
  frontier?: FrontierWork[]
}
export interface Domain {
  id: string
  title: string
  short: string
  icon: string
  tone: string
  question: string
  summary: string
  branches: Branch[]
}
export interface Stage {
  key: string
  title: string
  summary: string
  limitation: string
  nodes: string[]
}
export interface Storyline {
  id: string
  domain: string
  branch: string
  title: string
  question: string
  summary: string
  stages: Stage[]
  threads: { title: string; summary: string; nodes: string[] }[]
  open: string[]
  sources: string[]
}
export interface PathStage {
  key: string
  title: string
  topics: string[]
  outcome: string
  criteria: string[]
}
export interface PathGroup {
  title: string
  topics: string[]
  outcome?: string
  questions?: string[]
}
export interface InterviewItem {
  question: string
  focus: string
  topics: string[]
}
export interface Mastery {
  level: string
  standard: string
}
export interface LearningPath {
  id: string
  title: string
  aliases: string[]
  icon: string
  tone: string
  summary: string
  responsibility: string
  entry: string
  prerequisites: string[]
  stages: PathStage[]
  advanced: PathGroup[]
  frontier: PathGroup[]
  interview: InterviewItem[]
  mastery: Mastery[]
  practice: string[]
  sources: string[]
}

export const domains = [foundations, core, systems, apps, agents, evalDomain] as unknown as Domain[]
export const storylines = storylineData as unknown as Storyline[]
export const paths = (pathData as unknown as { paths: LearningPath[] }).paths
export const sources = sourceData as unknown as Source[]
export const legacy = legacyData as unknown as {
  topics: Record<string, string>
  paths: Record<string, string>
  domains: Record<string, string>
  routes: Record<string, string>
  learnPages: Record<string, string>
  pathPages: Record<string, string>
}

export const base = import.meta.env?.BASE_URL?.replace(/\/$/, '') ?? ''
export const url = (path = '') => base + '/' + path.replace(/^\//, '')
const seg = (id: string) => id.split('.').pop()!
const prefixDomain: Record<string, string> = {
  fnd: 'foundations', core: 'core', sys: 'systems', app: 'apps', agt: 'agents', ev: 'eval',
}
const domainPrefix: Record<string, string> = Object.fromEntries(
  Object.entries(prefixDomain).map(([prefix, domain]) => [domain, prefix]),
)
export const domainHref = (id: string) => url('learn/' + id + '/')
export const topicHref = (id: string) => {
  const [prefix, branch] = id.split('.')
  return url(`learn/${prefixDomain[prefix]}/${branch}/${seg(id)}/`)
}
export const branchPageHref = (id: string) => {
  const [prefix, branch] = id.split('.')
  return url(`learn/${prefixDomain[prefix]}/${branch}/`)
}
export const unitHref = (id: string) => {
  const [prefix, branch, topic, unit] = id.split('.')
  return url(`learn/${prefixDomain[prefix]}/${branch}/${topic}/${unit}/`)
}
export const branchHref = (id: string) => {
  const [prefix, branch] = id.split('.')
  return url(`learn/${prefixDomain[prefix]}/#${branch}`)
}
export const storyHref = (s: Storyline) => {
  const [prefix, branch] = s.branch.split('.')
  return url(`storylines/${prefixDomain[prefix]}/${branch}/`)
}
export const pathHref = (p: LearningPath) => url('paths/' + p.id + '/')

export const sourceById = new Map(sources.map((s) => [s.id, s]))
export const branchById = new Map<string, Branch & { domainId: string; domainTitle: string }>()
export const topicById = new Map<
  string,
  Topic & { domainId: string; domainTitle: string; branchId: string; branchTitle: string; href: string }
>()
export const domainById = new Map(domains.map((d) => [d.id, d]))
export const storylineByBranch = new Map(storylines.map((s) => [s.branch, s]))
export const pathById = new Map(paths.map((p) => [p.id, p]))

for (const d of domains)
  for (const b of d.branches) {
    branchById.set(b.id, { ...b, domainId: d.id, domainTitle: d.title })
    for (const t of b.topics)
      topicById.set(t.id, {
        ...t,
        domainId: d.id,
        domainTitle: d.title,
        branchId: b.id,
        branchTitle: b.title,
        href: topicHref(t.id),
      })
  }

export const allTopics = [...topicById.values()]
export const topicsAll = allTopics
export const allUnits = allTopics.flatMap((t) =>
  t.units.map((u) => ({ ...u, topic: t, href: t.href + '#' + u.id })),
)
export const unitById = new Map(allUnits.map((u) => [u.id, u]))
export const allBranches = [...branchById.values()]

export function resolveTopicId(id: string): string {
  return id.startsWith('topic.') ? legacy.topics[id.slice(6)] ?? id : id
}

export function topic(id: string) {
  const t = topicById.get(id)
  if (!t) throw Error('Unknown topic: ' + id)
  return t
}
export function storiesForTopic(id: string) {
  return storylines.filter(
    (s) => s.stages.some((st) => st.nodes.includes(id)) || s.threads.some((th) => th.nodes.includes(id)),
  )
}
export function pathsForTopic(id: string) {
  return paths.filter((p) =>
    [
      ...p.stages.flatMap((s) => s.topics),
      ...p.advanced.flatMap((s) => s.topics),
      ...p.frontier.flatMap((s) => s.topics),
      ...p.prerequisites,
    ].includes(id),
  )
}

/** All hard prerequisites (direct and transitive), nearest first, without the topic itself. */
export function prereqClosure(ids: string[]): string[] {
  const seen = new Set<string>(ids)
  const out: string[] = []
  const visit = (id: string) => {
    for (const p of topic(id).requires) {
      if (seen.has(p)) continue
      seen.add(p)
      out.push(p)
      visit(p)
    }
  }
  ids.forEach(visit)
  return out
}

/** Prerequisites a learner must already have before starting this path. */
export function pathPrerequisites(p: LearningPath) {
  const core = p.stages.flatMap((s) => s.topics)
  return prereqClosure(core).filter((id) => !core.includes(id))
}

export function pathCoverage(p: LearningPath) {
  return new Set([
    ...p.stages.flatMap((s) => s.topics),
    ...p.advanced.flatMap((s) => s.topics),
    ...p.frontier.flatMap((s) => s.topics),
  ])
}

export const stageMeta: Record<string, string> = {
  background: '问题背景',
  theory: '理论基础',
  early: '早期方法',
  bottleneck: '核心瓶颈',
  breakthrough: '技术突破',
  divergence: '方法分化',
  mainstream: '当前主流',
  frontier: '前沿探索',
  open: '开放问题',
}
export const stageOrder = Object.keys(stageMeta)

export const statusMeta: Record<Status, string> = {
  pending: '待建设',
  practice: '有配套实践',
  drafting: '撰写中',
  published: '已发布',
}

export function validateKnowledge() {
  const errors: string[] = []
  const warnings: string[] = []
  const err = (m: string) => errors.push(m)
  const warn = (m: string) => warnings.push(m)
  const ids = new Set<string>()
  const addId = (id: string, where: string) => {
    if (!id || !/^[a-z][a-z0-9]*(\.[a-z0-9-]+)*$/.test(id)) err(`${where}: invalid id ${id}`)
    if (ids.has(id)) err(`${where}: duplicate id ${id}`)
    ids.add(id)
  }
  const statuses = new Set(['pending', 'practice', 'drafting', 'published'])
  const sourceTypes = new Set(['course', 'paper', 'survey', 'book', 'report', 'docs', 'blog', 'standard', 'project'])
  const topicIds = new Set<string>()
  const branchIds = new Set<string>()
  const sourceIds = new Set(sources.map((s) => s.id))
  const usedSources = new Set<string>()

  if (sources.length === 0) err('no sources')
  const sids = new Set<string>()
  for (const s of sources) {
    if (sids.has(s.id)) err('duplicate source ' + s.id)
    sids.add(s.id)
    for (const k of ['title', 'authors', 'url'] as const) if (!s[k]) err(`source ${s.id}: missing ${k}`)
    if (!/^https:\/\//.test(s.url)) err(`source ${s.id}: url must be https`)
    if (!Number.isInteger(s.year) || s.year < 1900 || s.year > 2026) err(`source ${s.id}: bad year`)
    if (!sourceTypes.has(s.type)) err(`source ${s.id}: bad type ${s.type}`)
    if (s.verified && !/^\d{4}-\d{2}-\d{2}$/.test(s.verified)) err(`source ${s.id}: bad verified date`)
  }
  const checkSources = (list: string[], where: string, min = 0) => {
    if (!Array.isArray(list)) return err(`${where}: sources must be an array`)
    if (list.length < min) err(`${where}: expected at least ${min} source(s)`)
    if (new Set(list).size !== list.length) err(`${where}: duplicate source ref`)
    for (const id of list) {
      if (!sourceIds.has(id)) err(`${where}: unknown source ${id}`)
      usedSources.add(id)
    }
  }

  if (domains.length !== 6) err('expected 6 domains')
  for (const d of domains) {
    addId(d.id, 'domain')
    for (const k of ['title', 'short', 'icon', 'tone', 'question', 'summary'] as const)
      if (!d[k]) err(`domain ${d.id}: missing ${k}`)
    if (d.branches.length < 2) err(`domain ${d.id}: too few branches`)
    for (const b of d.branches) {
      if (!b.id.startsWith((domainPrefix[d.id] ?? d.id) + '.') || b.id.split('.').length !== 2) err(`branch ${b.id}: bad prefix`)
      branchIds.add(b.id)
      addId(b.id, `domain ${d.id}`)
      if (!b.title || b.title.length < 2) err(`branch ${b.id}: missing title`)
      for (const k of ['question', 'summary'] as const)
        if (!b[k] || b[k].length < 10) err(`branch ${b.id}: missing/short ${k}`)
      if (!Array.isArray(b.topics) || b.topics.length < 2) err(`branch ${b.id}: too few topics`)
      for (const t of b.topics) {
        if (!t.id.startsWith(b.id + '.') || t.id.split('.').length !== 3) err(`topic ${t.id}: bad prefix`)
        topicIds.add(t.id)
        addId(t.id, `branch ${b.id}`)
        if (!t.title || !t.summary || t.summary.length < 40) err(`topic ${t.id}: title/summary too short`)
        if (!Array.isArray(t.aliases) || t.aliases.length < 1) err(`topic ${t.id}: aliases missing`)
        if (!statuses.has(t.status)) err(`topic ${t.id}: bad status ${t.status}`)
        checkSources(t.sources, 'topic ' + t.id, 1)
        if (!Array.isArray(t.units) || t.units.length < 3 || t.units.length > 8)
          err(`topic ${t.id}: expected 3-8 units`)
        for (const u of t.units || []) {
          addId(u.id, `topic ${t.id}`)
          if (!u.id.startsWith(t.id + '.')) err(`unit ${u.id}: bad prefix`)
          if (!u.title || u.title.length < 2) err(`unit ${u.id}: title missing`)
          if (!u.summary || u.summary.length < 30) err(`unit ${u.id}: summary too short`)
          if (!Array.isArray(u.keypoints) || u.keypoints.length < 2 || u.keypoints.length > 6)
            err(`unit ${u.id}: expected 2-6 keypoints`)
          else if (u.keypoints.some((k) => typeof k !== 'string' || k.length < 6))
            err(`unit ${u.id}: keypoint too short`)
          checkSources(u.sources || [], 'unit ' + u.id)
        }
      }
    }
  }
  // graph refs
  for (const t of topicById.values()) {
    for (const key of ['requires', 'related'] as const) {
      const list = t[key] || []
      if (new Set(list).size !== list.length) err(`topic ${t.id}: duplicate ${key}`)
      for (const x of list) {
        if (x === t.id) err(`topic ${t.id}: self ${key}`)
        if (!topicIds.has(x)) err(`topic ${t.id}: unknown ${key} ${x}`)
      }
    }
    if (t.requires.some((x) => t.related.includes(x))) err(`topic ${t.id}: requires and related overlap`)
  }
  // cycles
  const state = new Map<string, number>()
  const stack: string[] = []
  const visit = (id: string) => {
    if (state.get(id) === 2) return
    if (state.get(id) === 1) {
      err('prerequisite cycle: ' + [...stack.slice(stack.indexOf(id)), id].join(' -> '))
      return
    }
    state.set(id, 1)
    stack.push(id)
    for (const p of topic(id).requires) if (topicIds.has(p)) visit(p)
    stack.pop()
    state.set(id, 2)
  }
  for (const id of topicIds) visit(id)

  // storylines
  const seenStory = new Set<string>()
  for (const s of storylines) {
    if (s.branch !== undefined && !branchIds.has(s.branch)) err(`storyline ${s.id}: unknown branch ${s.branch}`)
    if (seenStory.has(s.branch)) err(`storyline ${s.id}: duplicate branch ${s.branch}`)
    seenStory.add(s.branch)
    if (s.id !== 'story.' + s.branch) err(`storyline ${s.id}: id should be story.${s.branch}`)
    if (!s.title || !s.question || !s.summary || s.summary.length < 30) err(`storyline ${s.id}: meta too short`)
    checkSources(s.sources, 'storyline ' + s.id, 2)
    if (!Array.isArray(s.stages) || s.stages.length !== 9) err(`storyline ${s.id}: expected 9 stages`)
    s.stages?.forEach((st, i) => {
      if (st.key !== stageOrder[i]) err(`storyline ${s.id}: stage ${i} key ${st.key}`)
      if (st.title !== stageMeta[stageOrder[i]]) err(`storyline ${s.id}: stage ${i} title ${st.title}`)
      if (!st.summary || st.summary.length < 45) err(`storyline ${s.id}/${st.key}: summary too short`)
      if (!st.limitation || st.limitation.length < 15) err(`storyline ${s.id}/${st.key}: limitation too short`)
      if (!Array.isArray(st.nodes) || !st.nodes.length) err(`storyline ${s.id}/${st.key}: nodes empty`)
      for (const n of st.nodes || []) if (!topicIds.has(n)) err(`storyline ${s.id}/${st.key}: unknown node ${n}`)
    })
    if (!Array.isArray(s.threads) || s.threads.length < 1) err(`storyline ${s.id}: threads missing`)
    for (const th of s.threads || []) {
      if (!th.title || !th.summary) err(`storyline ${s.id}: thread incomplete`)
      for (const n of th.nodes || []) if (!topicIds.has(n)) err(`storyline ${s.id}: thread unknown node ${n}`)
    }
    if (!Array.isArray(s.open) || s.open.length < 2) err(`storyline ${s.id}: open questions missing`)
  }
  for (const b of branchIds) if (!seenStory.has(b)) err('missing storyline for branch ' + b)

  // paths
  const pathIds = new Set<string>()
  const requiredPaths = [
    'pretraining',
    'data',
    'posttraining',
    'rl',
    'researcher',
    'multimodal',
    'ai-infra',
    'inference',
    'rag-search',
    'llm-app',
    'agent-app',
    'agent-harness',
    'agent-infra',
    'eval-safety',
  ]
  const covered = new Set<string>()
  for (const p of paths) {
    if (pathIds.has(p.id)) err('duplicate path ' + p.id)
    pathIds.add(p.id)
    if (!p.title || p.title.length < 2) err(`path ${p.id}: missing title`)
    for (const k of ['summary', 'responsibility', 'entry'] as const)
      if (!p[k] || p[k].length < 10) err(`path ${p.id}: missing/short ${k}`)
    if (!Array.isArray(p.aliases) || !p.aliases.length) err(`path ${p.id}: aliases missing`)
    checkSources(p.sources, 'path ' + p.id, 1)
    const checkTopics = (list: string[], where: string) => {
      if (!Array.isArray(list) || !list.length) return err(`${where}: topics missing`)
      for (const id of list) {
        if (!topicIds.has(id)) err(`${where}: unknown topic ${id}`)
        covered.add(id)
      }
    }
    if (!Array.isArray(p.stages) || p.stages.length < 2 || p.stages.length > 6)
      err(`path ${p.id}: expected 2-6 core stages`)
    const core: string[] = []
    const stageIndex = new Map<string, number>()
    p.stages.forEach((s, i) => {
      if (!s.key || !s.title || !s.outcome || s.outcome.length < 20) err(`path ${p.id}/${s.key}: meta missing`)
      if (!Array.isArray(s.criteria) || s.criteria.length < 2) err(`path ${p.id}/${s.key}: criteria missing`)
      checkTopics(s.topics, `path ${p.id}/${s.key}`)
      for (const id of s.topics) {
        if (core.includes(id)) err(`path ${p.id}: duplicate core topic ${id}`)
        core.push(id)
        stageIndex.set(id, i)
      }
    })
    for (const [i, s] of p.stages.entries())
      for (const id of s.topics)
        for (const req of topic(id).requires)
          if (stageIndex.has(req) && stageIndex.get(req)! > i)
            err(`path ${p.id}: ${req} must precede ${id} (stage ${stageIndex.get(req)} > ${i})`)
    const other = new Set<string>()
    for (const [key, groups] of [
      ['advanced', p.advanced],
      ['frontier', p.frontier],
    ] as const) {
      if (!Array.isArray(groups) || !groups.length) err(`path ${p.id}: ${key} missing`)
      for (const g of groups || []) {
        if (!g.title) err(`path ${p.id}/${key}: group title missing`)
        if (key === 'advanced' && !g.outcome) err(`path ${p.id}/advanced/${g.title}: outcome missing`)
        if (key === 'frontier' && (!Array.isArray(g.questions) || !g.questions.length))
          err(`path ${p.id}/frontier/${g.title}: questions missing`)
        checkTopics(g.topics, `path ${p.id}/${key}/${g.title}`)
        for (const id of g.topics) {
          if (core.includes(id)) err(`path ${p.id}: ${key} topic ${id} also in core`)
          if (other.has(id)) err(`path ${p.id}: ${key} topic ${id} repeated`)
          other.add(id)
        }
      }
    }
    if (!Array.isArray(p.interview) || p.interview.length < 3) err(`path ${p.id}: interview missing`)
    for (const q of p.interview || []) {
      if (!q.question || !q.focus) err(`path ${p.id}: interview item incomplete`)
      for (const id of q.topics || []) if (!topicIds.has(id)) err(`path ${p.id}: interview unknown topic ${id}`)
    }
    if (!Array.isArray(p.mastery) || p.mastery.length < 3) err(`path ${p.id}: mastery missing`)
    for (const m of p.mastery || []) if (!m.level || !m.standard) err(`path ${p.id}: mastery incomplete`)
    const expected = pathPrerequisites(p).sort()
    const stored = [...(p.prerequisites || [])].sort()
    if (JSON.stringify(expected) !== JSON.stringify(stored))
      err(`path ${p.id}: prerequisites must equal core closure (${expected.length} vs ${stored.length})`)
  }
  for (const id of requiredPaths) if (!pathIds.has(id)) err('missing required path ' + id)
  for (const id of topicIds) if (!covered.has(id)) warn('topic not covered by any path: ' + id)
  for (const id of sourceIds) if (!usedSources.has(id)) warn('source never referenced: ' + id)

  return { errors, warn: warnings }
}

export function knowledgeStats() {
  const topicList = [...topicById.values()]
  const crossRequires = topicList.flatMap((t) =>
    t.requires.filter((r) => topic(r).domainId !== t.domainId).map((r) => [t.id, r]),
  )
  const crossRelated = topicList.flatMap((t) =>
    t.related.filter((r) => topic(r).domainId !== t.domainId).map((r) => [t.id, r]),
  )
  const covered = new Set<string>()
  for (const p of paths) for (const id of pathCoverage(p)) if (topicById.has(id)) covered.add(id)
  const requiredClosure = new Set<string>()
  for (const p of paths) {
    for (const id of p.stages.flatMap((s) => s.topics)) requiredClosure.add(id)
    for (const id of pathPrerequisites(p)) requiredClosure.add(id)
  }
  return {
    domains: domains.length,
    branches: allBranches.length,
    topics: allTopics.length,
    units: allUnits.length,
    keypoints: allUnits.reduce((n, u) => n + u.keypoints.length, 0),
    hardEdges: topicList.reduce((n, t) => n + t.requires.length, 0),
    relatedEdges: topicList.reduce((n, t) => n + t.related.length, 0),
    crossDomainRequires: crossRequires.length,
    crossDomainRelated: crossRelated.length,
    storylines: storylines.length,
    stages: storylines.reduce((n, s) => n + s.stages.length, 0),
    paths: paths.length,
    sources: sources.length,
    pending: topicList.filter((t) => t.status === 'pending').length,
    practice: topicList.filter((t) => t.status === 'practice').length,
    covered: covered.size,
    coverage: Math.round((covered.size / topicList.length) * 100),
    reachable: requiredClosure.size,
  }
}

export function sourceUsage(id: string) {
  const topics = new Set<string>()
  let count = 0
  for (const t of topicById.values()) {
    if (t.sources.includes(id)) { count++; topics.add(t.id) }
    for (const u of t.units) if (u.sources.includes(id)) { count++; topics.add(t.id) }
  }
  let storyCount = 0
  for (const s of storylines) if (s.sources.includes(id)) storyCount++
  let pathCount = 0
  for (const p of paths) if (p.sources.includes(id)) pathCount++
  const topicList = [...topics]
  const domainIds = [...new Set(topicList.map((t) => topicById.get(t)!.domainId))]
  return { count, stories: storyCount, paths: pathCount, topicCount: topics.size, domains: domainIds, topics: topicList }
}
export function sourcesGrouped() {
  const labels: Record<string, string> = {
    course: '课程与教学材料',
    paper: '原始论文',
    survey: '权威综述',
    book: '经典教材',
    report: '机构技术报告',
    docs: '官方文档与规范',
    blog: '一手工程博客',
    standard: '标准、法规与治理框架',
    project: '开源项目与工具',
  }
  const order = ['course', 'paper', 'survey', 'book', 'report', 'docs', 'blog', 'standard', 'project']
  return order
    .map((type) => ({
      type,
      label: labels[type],
      rows: sources.filter((s) => s.type === type),
    }))
    .filter((g) => g.rows.length)
}

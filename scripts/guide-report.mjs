// Book-level report & quality gate for a role Guide.
// Usage:
//   node scripts/guide-report.mjs --role agent-app-engineer
//   node scripts/guide-report.mjs --role agent-app-engineer --write --strict
//   node scripts/guide-report.mjs            # defaults to agent-harness-engineer
import { readFileSync, writeFileSync, mkdirSync, globSync, readdirSync } from 'node:fs'
import { parse as parseYaml } from 'yaml'
import {
  guideBooks,
  resolveGuideBook,
  validateGuideManifest,
  resolveAtom,
} from '../src/lib/guides.ts'

const CONFIG = {
  'agent-harness-engineer': {
    title: 'Agent Harness 工程师',
    model: 'src/data/careers/harness-model.json',
    interviewDir: 'src/data/careers/harness-interview',
    frontier: 'src/data/careers/harness-frontier.json',
    report: 'output/guide-report.json',
    coverage: 'docs/careers/agent-harness-engineer/guide-coverage.md',
  },
  'agent-app-engineer': {
    title: 'Agent 应用工程师',
    model: 'src/data/careers/agent-model.json',
    interviewDir: 'src/data/careers/agent-interview',
    frontier: 'src/data/careers/agent-frontier.json',
    report: 'output/guide-report-agent-app.json',
    coverage: 'docs/careers/agent-app-engineer/guide-coverage.md',
  },
  'agent-infra-engineer': {
    title: 'Agent Infra 工程师',
    model: 'src/data/careers/infra-model.json',
    interviewDir: 'src/data/careers/infra-interview',
    frontier: 'src/data/careers/infra-frontier.json',
    report: 'output/guide-report-agent-infra.json',
    coverage: 'docs/careers/agent-infra-engineer/guide-coverage.md',
  },
  'pretraining-engineer': {
    title: '大模型预训练工程师',
    model: 'src/data/careers/pretraining-model.json',
    interviewDir: 'src/data/careers/interview',
    frontier: 'src/data/careers/pretraining-frontier.json',
    report: 'output/guide-report-pretraining.json',
    coverage: 'docs/careers/pretraining-engineer/guide-coverage.md',
  },
  'data-engineer': {
    title: '大模型数据工程师',
    model: 'src/data/careers/data-model.json',
    interviewDir: 'src/data/careers/data-interview',
    frontier: 'src/data/careers/data-frontier.json',
    report: 'output/guide-report-data.json',
    coverage: 'docs/careers/data-engineer/guide-coverage.md',
  },
  'posttrain-engineer': {
    title: '大模型后训练工程师',
    model: 'src/data/careers/posttrain-model.json',
    interviewDir: 'src/data/careers/posttrain-interview',
    frontier: 'src/data/careers/posttrain-frontier.json',
    report: 'output/guide-report-posttrain.json',
    coverage: 'docs/careers/posttrain-engineer/guide-coverage.md',
  },
  'rl-engineer': {
    title: '强化学习工程师',
    model: 'src/data/careers/rl-model.json',
    interviewDir: 'src/data/careers/rl-interview',
    frontier: 'src/data/careers/rl-frontier.json',
    report: 'output/guide-report-rl.json',
    coverage: 'docs/careers/rl-engineer/guide-coverage.md',
  },
  researcher: {
    title: '大模型算法研究员',
    model: 'src/data/careers/researcher-model.json',
    interviewDir: 'src/data/careers/researcher-interview',
    frontier: 'src/data/careers/researcher-frontier.json',
    report: 'output/guide-report-researcher.json',
    coverage: 'docs/careers/researcher/guide-coverage.md',
  },
  'multimodal-engineer': {
    title: '多模态算法工程师',
    model: 'src/data/careers/multimodal-model.json',
    interviewDir: 'src/data/careers/multimodal-interview',
    frontier: 'src/data/careers/multimodal-frontier.json',
    report: 'output/guide-report-multimodal.json',
    coverage: 'docs/careers/multimodal-engineer/guide-coverage.md',
  },
  'ai-infra-engineer': {
    title: 'AI Infra 工程师',
    model: 'src/data/careers/aiinfra-model.json',
    interviewDir: 'src/data/careers/aiinfra-interview',
    frontier: 'src/data/careers/aiinfra-frontier.json',
    report: 'output/guide-report-ai-infra.json',
    coverage: 'docs/careers/ai-infra-engineer/guide-coverage.md',
  },
  'inference-engineer': {
    title: '推理优化工程师',
    model: 'src/data/careers/inference-model.json',
    interviewDir: 'src/data/careers/inference-interview',
    frontier: 'src/data/careers/inference-frontier.json',
    report: 'output/guide-report-inference.json',
    coverage: 'docs/careers/inference-engineer/guide-coverage.md',
  },
  'rag-search-engineer': {
    title: 'RAG 与搜索算法工程师',
    model: 'src/data/careers/rag-model.json',
    interviewDir: 'src/data/careers/rag-interview',
    frontier: 'src/data/careers/rag-frontier.json',
    report: 'output/guide-report-rag.json',
    coverage: 'docs/careers/rag-search-engineer/guide-coverage.md',
  },
  'eval-safety-engineer': {
    title: 'AI 评估与安全工程师',
    model: 'src/data/careers/eval-safety-model.json',
    interviewDir: 'src/data/careers/eval-safety-interview',
    frontier: 'src/data/careers/eval-safety-frontier.json',
    report: 'output/guide-report-eval-safety.json',
    coverage: 'docs/careers/eval-safety-engineer/guide-coverage.md',
  },
  'alignment-researcher': {
    title: '对齐与可解释性研究员',
    model: 'src/data/careers/alignment-model.json',
    interviewDir: 'src/data/careers/alignment-interview',
    frontier: 'src/data/careers/alignment-frontier.json',
    report: 'output/guide-report-alignment.json',
    coverage: 'docs/careers/alignment-researcher/guide-coverage.md',
  },
  'embodied-ai-engineer': {
    title: '具身智能算法工程师',
    model: 'src/data/careers/embodied-model.json',
    interviewDir: 'src/data/careers/embodied-interview',
    frontier: 'src/data/careers/embodied-frontier.json',
    report: 'output/guide-report-embodied.json',
    coverage: 'docs/careers/embodied-ai-engineer/guide-coverage.md',
  },
}

const argv = process.argv.slice(2)
const roleIdx = argv.indexOf('--role')
const ROLE = roleIdx >= 0 ? argv[roleIdx + 1] : 'agent-harness-engineer'
const config = CONFIG[ROLE]
if (!config) {
  console.error(`Unknown guide role: ${ROLE}. Expected one of: ${Object.keys(CONFIG).join(', ')}`)
  process.exit(2)
}
const args = new Set(argv)
const write = args.has('--write')
const strict = args.has('--strict')

const files = globSync(`src/content/guides/${ROLE}/*.mdx`)
const entries = new Map()
for (const file of files) {
  const raw = readFileSync(file, 'utf8')
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/)
  if (!m) throw new Error('Missing frontmatter: ' + file)
  const data = parseYaml(m[1])
  const slug = file.split('/').pop().replace(/\.mdx$/, '')
  entries.set(slug, {
    slug,
    file,
    data: {
      title: data.title,
      summary: data.summary,
      updated: data.updated instanceof Date ? data.updated.toISOString().slice(0, 10) : String(data.updated),
      atoms: data.atoms ?? [],
      outcomes: data.outcomes ?? [],
      draft: data.draft ?? false,
    },
    body: m[2],
  })
}

const book = guideBooks.find((b) => b.role === ROLE)
if (!book) throw new Error('Guide book not found: ' + ROLE)
const manifestReport = validateGuideManifest([book], new Map([...entries].map(([slug, e]) => [ROLE + '/' + slug, e])))
const resolved = resolveGuideBook(book, new Map([...entries].map(([slug, e]) => [ROLE + '/' + slug, e])))

const slugSet = new Set(resolved.pages.map((p) => p.slug))
const requiredComponents = ['Insight', 'Reflection', 'Exercise', 'FurtherReading']
const componentNames = [
  'Insight', 'Callout', 'Note', 'Tip', 'Warning', 'Example', 'Compare', 'CompareSide',
  'Disclosure', 'Reflection', 'Exercise', 'Quote', 'Figure', 'FurtherReading', 'Term', 'AtomRef',
]

const issues = []
const warnings = []
const pages = []
let totalHan = 0
let totalText = 0
const totals = Object.fromEntries(
  [...componentNames, 'mermaid', 'code', 'table', 'math'].map((k) => [k, 0]),
)

for (const page of resolved.pages) {
  const entry = entries.get(page.slug)
  if (!entry) continue
  const body = entry.body
  const han = (body.match(/[一-鿿]/g) || []).length
  totalHan += han
  const text = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, '')
  totalText += text.length
  const counts = {}
  for (const name of componentNames) {
    counts[name] = (body.match(new RegExp('<' + name + '(?=[\\s>])', 'g')) || []).length
    totals[name] += counts[name]
  }
  counts.mermaid = (body.match(/```mermaid/g) || []).length
  counts.code = (body.match(/```(?!mermaid)/g) || []).length
  counts.table = (body.match(/\n\|[^\n]+\|\n\|\s*---/g) || []).length
  counts.math = (body.match(/\$\$/g) || []).length / 2
  for (const k of ['mermaid', 'code', 'table', 'math']) totals[k] += counts[k]

  const pageIssues = []
  if (entry.data.atoms.length < 2) pageIssues.push('atoms<2')
  if (entry.data.outcomes.length < 2) pageIssues.push('outcomes<2')
  if (entry.data.summary.length < 20) pageIssues.push('summary<20')
  for (const c of requiredComponents) if (counts[c] < 1) pageIssues.push('missing ' + c)
  if (counts.Warning + counts.Compare < 1) pageIssues.push('missing Warning/Compare')
  if (han < 1100) pageIssues.push('too short: ' + han)
  if (counts.Insight > 1) pageIssues.push('multiple Insight')
  if (han > 2600) warnings.push(`${page.slug}: long page (${han} Han chars)`)
  for (const a of entry.data.atoms) if (!resolveAtom(a)) pageIssues.push('unknown atom ' + a)
  for (const m of body.matchAll(/atom="([^"]+)"/g)) if (!resolveAtom(m[1])) pageIssues.push('unknown Term atom ' + m[1])
  for (const m of body.matchAll(/<AtomRef\s+id="([^"]+)"/g)) if (!resolveAtom(m[1])) pageIssues.push('unknown AtomRef ' + m[1])
  const linkRe = new RegExp(`/guides/${ROLE}/([a-z0-9-]+)/`, 'g')
  for (const m of body.matchAll(linkRe)) {
    if (!slugSet.has(m[1])) pageIssues.push('broken page link ' + m[1])
  }
  for (const m of body.matchAll(/\]\((topic|unit):([a-z0-9.\-]+)/g)) {
    if (!resolveAtom(m[2])) pageIssues.push('broken atom link ' + m[2])
  }
  if (/TODO|TBD|待补正文|Lorem ipsum/.test(body)) pageIssues.push('placeholder text')
  if (pageIssues.length) issues.push(`${page.slug}: ${pageIssues.join(', ')}`)
  pages.push({
    slug: page.slug,
    part: page.part.title,
    chapter: page.chapter.title,
    title: page.title,
    han,
    text: text.length,
    minutes: page.minutes,
    atoms: page.atoms,
    outcomes: page.outcomes.length,
    counts,
  })
}

// Capability coverage via atoms → career capability topics
const model = JSON.parse(readFileSync(config.model, 'utf8'))
const capabilityPages = {}
for (const domain of model.domains) {
  for (const mod of domain.modules) {
    for (const cap of mod.capabilities) {
      const hit = pages
        .filter((p) => p.atoms.some((a) => cap.topics.some((t) => a === t || a.startsWith(t + '.'))))
        .map((p) => p.slug)
      capabilityPages[cap.id] = { title: cap.title, domain: domain.title, pages: hit }
      if (!hit.length) issues.push(`capability uncovered: ${cap.id} ${cap.title}`)
    }
  }
}
const careerTopics = [...new Set(model.domains.flatMap((d) => d.modules.flatMap((m) => m.capabilities.flatMap((c) => c.topics))))]
const coveredTopics = careerTopics.filter((t) =>
  pages.some((p) => p.atoms.some((a) => a === t || a.startsWith(t + '.'))),
)
const interviewQuestions = readdirSync(config.interviewDir)
  .filter((f) => f.endsWith('.json') && f !== 'meta.json' && f !== 'all.json')
  .flatMap((f) => JSON.parse(readFileSync(`${config.interviewDir}/${f}`, 'utf8')).questions ?? [])
const coveredQuestions = interviewQuestions.filter((q) =>
  (q.topics ?? []).some(
    (t) => t && pages.some((p) => p.atoms.some((a) => a === t || a.startsWith(t + '.'))),
  ),
)
const frontier = JSON.parse(readFileSync(config.frontier, 'utf8'))
const frontierPages = frontier.frontier.map((rf) => ({
  id: rf.id,
  title: rf.title,
  status: rf.status,
  pages: pages
    .filter((p) => p.atoms.some((a) => rf.topics.some((t) => a === t || a.startsWith(t + '.'))))
    .map((p) => p.slug),
}))
for (const rf of frontierPages) if (!rf.pages.length) issues.push(`frontier uncovered: ${rf.id}`)

const summary = {
  role: ROLE,
  title: config.title,
  updated: book.updated,
  parts: resolved.parts.length,
  chapters: resolved.parts.reduce((n, p) => n + p.chapters.length, 0),
  pages: resolved.pages.length,
  totalHan,
  totalText,
  avgHan: Math.round(totalHan / resolved.pages.length),
  minutes: resolved.pages.reduce((n, p) => n + p.minutes, 0),
  totals,
  manifest: manifestReport,
  capabilities: { total: Object.keys(capabilityPages).length, covered: Object.values(capabilityPages).filter((c) => c.pages.length).length },
  careerTopics: { total: careerTopics.length, covered: coveredTopics.length },
  interviewQuestions: { total: interviewQuestions.length, covered: coveredQuestions.length },
  frontier: { total: frontierPages.length, covered: frontierPages.filter((f) => f.pages.length).length },
  issues,
  warnings,
}

if (write) {
  mkdirSync('output', { recursive: true })
  writeFileSync(config.report, JSON.stringify({ summary, pages, capabilityPages, frontierPages }, null, 2))
  const lines = [
    `# ${config.title}指南 · 覆盖与质量报告`,
    '',
    `- 生成时间：${book.updated}`,
    `- 规模：${summary.parts} 篇 / ${summary.chapters} 章 / ${summary.pages} 页；正文 ${summary.totalHan.toLocaleString()} 个汉字（约 ${summary.minutes} 分钟）`,
    `- 平均每页：${summary.avgHan} 个汉字`,
    `- 能力覆盖：${summary.capabilities.covered}/${summary.capabilities.total}（按页面 atoms 与能力主题映射）`,
    `- 职业主题覆盖：${summary.careerTopics.covered}/${summary.careerTopics.total}（${summary.careerTopics.total} 个能力主题）`,
    `- 面试题覆盖：${summary.interviewQuestions.covered}/${summary.interviewQuestions.total}（按题目主题映射到页面 atoms）`,
    `- 前沿覆盖：${summary.frontier.covered}/${summary.frontier.total}`,
    `- 结构问题：${issues.length}；提示：${warnings.length}`,
    '',
    '## 逐页清单',
    '',
    '| # | 篇 | 章 | 页 | slug | 汉字 | atoms | 图 | 代码 | 表 | 公式 |',
    '| ---: | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |',
    ...pages.map((p, i) => `| ${i + 1} | ${p.part} | ${p.chapter} | ${p.title} | \`${p.slug}\` | ${p.han} | ${p.atoms.length} | ${p.counts.mermaid} | ${p.counts.code} | ${p.counts.table} | ${p.counts.math} |`),
    '',
    `## ${Object.keys(capabilityPages).length} 项能力覆盖`,
    '',
    '| 能力 | 标题 | 领域 | 覆盖页面数 | 代表页面 |',
    '| --- | --- | --- | ---: | --- |',
    ...Object.entries(capabilityPages).map(([id, c]) => `| ${id} | ${c.title} | ${c.domain} | ${c.pages.length} | ${c.pages.slice(0, 3).map((s) => '`' + s + '`').join(' ')} |`),
    '',
    `## ${frontierPages.length} 个研究前沿覆盖`,
    '',
    '| 编号 | 专题 | 状态 | 覆盖页面数 | 代表页面 |',
    '| --- | --- | --- | ---: | --- |',
    ...frontierPages.map((f) => `| ${f.id} | ${f.title} | ${f.status} | ${f.pages.length} | ${f.pages.slice(0, 3).map((s) => '`' + s + '`').join(' ')} |`),
    '',
    '## 结构问题与提示',
    '',
    ...(issues.length ? issues.map((i) => '- 问题：' + i) : ['- 无结构问题']),
    ...warnings.map((w) => '- 提示：' + w),
    '',
    `> 本报告由 \`node scripts/guide-report.mjs --role ${ROLE} --write\` 生成；逐页明细、组件计数与能力映射见 \`${config.report}\`。`,
    '',
  ]
  writeFileSync(config.coverage, lines.join('\n'))
}

console.log(JSON.stringify(summary, null, 2))
if (strict && (issues.length || manifestReport.errors.length || manifestReport.warnings.length || coveredTopics.length !== careerTopics.length || coveredQuestions.length !== interviewQuestions.length)) process.exit(1)

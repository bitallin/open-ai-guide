#!/usr/bin/env node
// Coverage and structural quality report for a theory handbook domain.
// Usage: node scripts/theory-report.mjs [--domain core] [--strict] [--write-coverage]
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'

const ROOT = process.cwd()
const HANDBOOK = join(ROOT, 'src/content/handbook')
const strict = process.argv.includes('--strict')
const writeCoverage = process.argv.includes('--write-coverage')
const domainIdx = process.argv.indexOf('--domain')
const domainArg = domainIdx >= 0 && process.argv[domainIdx + 1] ? process.argv[domainIdx + 1] : 'foundations'
const domainData = JSON.parse(readFileSync(join(ROOT, `src/data/knowledge/domains/${domainArg}.json`), 'utf8'))
const domainUid = domainData.id
const reportPath = domainArg === 'foundations' ? 'output/theory-report.json' : `output/${domainArg}-theory-report.json`
const docsDir = domainArg === 'foundations' ? 'docs/theory' : `docs/${domainArg}-theory`
const prefixByDomain = { foundations: ['foundations', 'fnd'], core: ['core'], systems: ['systems', 'sys'], apps: ['apps', 'app'], agents: ['agents', 'agt'], eval: ['eval', 'ev'] }
const domainPrefixes = prefixByDomain[domainArg] || [domainArg]
const sources = JSON.parse(readFileSync(join(ROOT, 'src/data/knowledge/sources.json'), 'utf8'))
const sourceIds = new Set(sources.map((s) => s.id))

function walk(dir) {
  if (!existsSync(dir)) return []
  const out = []
  for (const name of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, name.name)
    if (name.isDirectory()) out.push(...walk(p))
    else if (name.name.endsWith('.md')) out.push(p)
  }
  return out
}

function parseFrontmatter(text) {
  if (!text.startsWith('---')) return { data: {}, body: text }
  const end = text.indexOf('\n---', 3)
  if (end < 0) return { data: {}, body: text }
  const raw = text.slice(4, end)
  const body = text.slice(end + 4).replace(/^\n/, '')
  const data = {}
  for (const line of raw.split('\n')) {
    const m = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/)
    if (!m) continue
    let v = m[2].trim()
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1)
    data[m[1]] = v
  }
  return { data, body }
}

const entries = walk(HANDBOOK).map((file) => {
  const text = readFileSync(file, 'utf8')
  const { data, body } = parseFrontmatter(text)
  return { file, rel: relative(ROOT, file), data, body }
})
const scopedEntries = entries.filter((e) => {
  const uid = e.data.uid || ''
  return uid === domainUid || domainPrefixes.some((p) => uid.startsWith(p + '.'))
})
const byUid = new Map(scopedEntries.map((e) => [e.data.uid, e]))

const checks = {
  unit: {
    minChars: 6000,
    minCjk: 1200,
    sections: [
      ['motivation', /(问题|为什么|动机|背景|引入)/],
      ['definition', /(定义|假设|符号|概念)/],
      ['derivation', /(推导|证明|原理|机制|分解|流程)/],
      ['example', /(示例|例子|手算|案例|算例)/],
      ['comparison', /(对比|比较|变体|权衡|谱系|分类)/],
      ['limitation', /(误区|反例|局限|边界|失效|失败)/],
      ['frontier', /(前沿|开放问题|研究进展|争议)/],
      ['quiz', /(自测|面试|追问|思考|练习)/],
      ['reference', /(参考|来源|文献|延伸)/],
    ],
  },
  topic: { minChars: 2500, minCjk: 800, sections: [['intro', /(问题|为什么|导论|概览|背景)/], ['units', /(知识单元|知识树|模块结构|单元地图)/], ['outcomes', /(学习成果|学完|目标|应能)/], ['frontier', /(前沿|开放问题)/]] },
  branch: { minChars: 4000, minCjk: 1200, sections: [['tree', /(知识树|模块|结构)/], ['evolution', /(演进|发展|历史)/], ['prereq', /(先修|依赖)/], ['roadmap', /(学习路线|路线|顺序)/], ['outcomes', /(学习成果|能力|成果)/], ['frontier', /(前沿|开放问题)/]] },
  domain: { minChars: 2500, minCjk: 800, sections: [['scope', /(回答什么|范围|领域)/], ['directions', /(方向|分工|结构)/], ['roadmap', /(学习路线|路线|顺序)/]] },
}

function analyze(entry, kind) {
  const body = entry.body
  const nonWs = body.replace(/\s+/g, '').length
  const cjk = (body.match(/[㐀-鿿]/g) || []).length
  const h2 = [...body.matchAll(/^##\s+(.+)$/gm)].map((m) => m[1].trim())
  const h3 = [...body.matchAll(/^###\s+(.+)$/gm)].map((m) => m[1].trim())
  const headings = [...h2, ...h3].join(' ')
  const spec = checks[kind]
  const missing = spec ? spec.sections.filter(([, re]) => !re.test(headings)).map(([name]) => name) : []
  const noCode = body.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '')
  const dollars = (noCode.match(/\$/g) || []).length
  const formulas = (noCode.match(/\$\$[\s\S]*?\$\$/g) || []).length + (noCode.replace(/\$\$[\s\S]*?\$\$/g, '').match(/\$[^$\n]+\$/g) || []).length
  const tables = (body.match(/^\|.*\|\s*$/gm) || []).length
  const tableMathPipeRows = body.split('\n').filter((line) =>
    /^\s*\|/.test(line) && [...line.matchAll(/\$(?!\$)([^$\n]+)\$(?!\$)/g)].some((m) => m[1].includes('|')),
  ).length
  const rawCaptionMarkdown = /<figcaption>[^\n]*(?:\$|`|\]\()/.test(body)
  const codeBlocks = (body.match(/^```/gm) || []).length / 2
  const sourceLinks = [...body.matchAll(/\(source:([a-z0-9-]+)\)/g)].map((m) => m[1])
  const unknownSourceLinks = [...new Set(sourceLinks.filter((id) => !sourceIds.has(id)))]
  const internalLinks = [...body.matchAll(/\]\(((?:topic|unit|branch|path|story):[^)]+)\)/g)].map((m) => m[1])
  const problems = []
  if (!entry.data.uid) problems.push('missing uid')
  if (entry.data.kind !== kind) problems.push(`kind is ${entry.data.kind}, expected ${kind}`)
  if (!entry.data.reviewed) problems.push('missing reviewed date')
  if (spec) {
    if (nonWs < spec.minChars) problems.push(`too short: ${nonWs} < ${spec.minChars} chars`)
    if (cjk < spec.minCjk) problems.push(`too few Chinese chars: ${cjk} < ${spec.minCjk}`)
    if (missing.length) problems.push('missing section themes: ' + missing.join(', '))
  }
  if (kind === 'unit') {
    if (formulas < 5) problems.push(`too few formulas: ${formulas}`)
    if (tables < 2) problems.push(`too few tables/structured rows: ${tables}`)
    if (codeBlocks < 1) problems.push('no pseudocode/code block')
    if (internalLinks.length < 2) problems.push(`too few internal knowledge links: ${internalLinks.length}`)
  }
  if (kind === 'unit' && sourceLinks.length < 2) problems.push(`too few source: links: ${sourceLinks.length}`)
  if (unknownSourceLinks.length) problems.push('unknown source links: ' + unknownSourceLinks.join(', '))
  if (tableMathPipeRows) problems.push(`table math contains raw pipe: ${tableMathPipeRows} row(s)`)
  if (rawCaptionMarkdown) problems.push('figcaption contains inline Markdown inside raw HTML')
  if (dollars % 2) problems.push('unbalanced $ signs')
  if (entry.data.reviewed && !/^\d{4}-\d{2}-\d{2}$/.test(entry.data.reviewed)) problems.push('bad reviewed date')
  return { uid: entry.data.uid, kind, file: entry.rel, chars: nonWs, cjk, h2: h2.length, h3: h3.length, formulas, tables, codeBlocks, sourceLinks: sourceLinks.length, internalLinks: internalLinks.length, headings: h2, missing, problems }
}

const analyses = scopedEntries.filter((e) => e.data.uid).map((e) => analyze(e, e.data.kind))
const analysisByUid = new Map(analyses.map((a) => [a.uid, a]))

const expected = []
expected.push({ uid: domainUid, kind: 'domain', title: domainData.title })
for (const b of domainData.branches) {
  expected.push({ uid: b.id, kind: 'branch', title: b.title })
  for (const t of b.topics) {
    expected.push({ uid: t.id, kind: 'topic', title: t.title })
    for (const u of t.units) expected.push({ uid: u.id, kind: 'unit', title: u.title })
  }
}

const missingEntries = []
const itemRows = []
const directionStats = {}
for (const b of domainData.branches) {
  const stats = { topics: b.topics.length, units: 0, topicDone: 0, unitDone: 0 }
  for (const t of b.topics) {
    const ta = analysisByUid.get(t.id)
    const topicOk = ta && ta.problems.length === 0
    if (topicOk) stats.topicDone++
    const units = []
    for (const u of t.units) {
      stats.units++
      const ua = analysisByUid.get(u.id)
      const unitOk = ua && ua.problems.length === 0
      if (unitOk) stats.unitDone++
      if (!ua) missingEntries.push({ uid: u.id, kind: 'unit', title: u.title })
      units.push({ uid: u.id, title: u.title, status: ua ? (unitOk ? 'complete' : 'needs-work') : 'missing', chars: ua?.chars ?? 0, cjk: ua?.cjk ?? 0, problems: ua?.problems ?? ['missing file'] })
    }
    if (!ta) missingEntries.push({ uid: t.id, kind: 'topic', title: t.title })
    itemRows.push({ direction: b.id, topic: t.id, title: t.title, topicStatus: t.status, topicCheck: ta ? (topicOk ? 'complete' : 'needs-work') : 'missing', topicChars: ta?.chars ?? 0, topicProblems: ta?.problems ?? ['missing file'], units })
  }
  if (!analysisByUid.get(b.id)) missingEntries.push({ uid: b.id, kind: 'branch', title: b.title })
  directionStats[b.id] = { title: b.title, ...stats }
}

if (!analysisByUid.get(domainUid)) missingEntries.push({ uid: domainUid, kind: 'domain', title: domainData.title })
const problems = analyses.flatMap((a) => a.problems.map((p) => ({ uid: a.uid, kind: a.kind, problem: p })))
const allScoped = walk(HANDBOOK).map((file) => { const text = readFileSync(file, 'utf8'); const { data } = parseFrontmatter(text); return { data, rel: relative(ROOT, file) } }).filter((e) => { const uid = e.data.uid || ''; return uid === domainUid || domainPrefixes.some((p) => uid.startsWith(p + '.')) })
const unknownEntries = allScoped.filter((e) => e.data.uid && !expected.some((x) => x.uid === e.data.uid)).map((e) => ({ uid: e.data.uid, file: e.rel }))
const statusMismatch = itemRows.filter((r) => r.topicStatus === 'published' && (r.topicCheck !== 'complete' || r.units.some((u) => u.status !== 'complete')))
const unitsComplete = itemRows.flatMap((r) => r.units).filter((u) => u.status === 'complete').length
const unitsTotal = itemRows.reduce((n, r) => n + r.units.length, 0)
const topicsComplete = itemRows.filter((r) => r.topicCheck === 'complete').length
const report = {
  generatedAt: new Date().toISOString(),
  summary: {
    expected: expected.length,
    present: scopedEntries.length,
    missing: missingEntries.length,
    domainComplete: !!analysisByUid.get(domainUid),
    branchesComplete: domainData.branches.filter((b) => analysisByUid.get(b.id)?.problems.length === 0).length,
    branchesTotal: domainData.branches.length,
    topicsComplete,
    topicsTotal: domainData.topics ? domainData.topics.length : itemRows.length,
    unitsComplete,
    unitsTotal,
    totalChars: analyses.reduce((n, a) => n + a.chars, 0),
    issues: problems.length + missingEntries.length + statusMismatch.length + unknownEntries.length,
    problemsByKind: Object.fromEntries(['domain', 'branch', 'topic', 'unit'].map((k) => [k, analyses.filter((a) => a.kind === k).length])),
  },
  directions: directionStats,
  missingEntries,
  unknownEntries,
  statusMismatch: statusMismatch.map((r) => ({ topic: r.topic, status: r.topicStatus, topicCheck: r.topicCheck, incompleteUnits: r.units.filter((u) => u.status !== 'complete').map((u) => u.uid) })),
  problems,
  items: itemRows,
  analyses,
}
writeFileSync(join(ROOT, reportPath), JSON.stringify(report, null, 2) + '\n')

if (writeCoverage) {
  const lines = []
  lines.push(`# 「${domainData.title}」知识覆盖矩阵`)
  lines.push('')
  lines.push(`> 由 \`node scripts/theory-report.mjs --write-coverage\` 于 ${new Date().toISOString().slice(0, 10)} 生成。状态以 handbook 内容文件与结构检查为准；独立审读与构建验收见 ${docsDir.replace(/^docs\//, 'docs/')}/qa-log.md。`)
  lines.push('')
  lines.push('## 总览')
  lines.push('')
  lines.push(`- 领域总览：${report.summary.domainComplete ? '已完成' : '缺失'}`)
  lines.push(`- 方向导论：${report.summary.branchesComplete} / ${report.summary.branchesTotal}`)
  lines.push(`- 主题导论：${report.summary.topicsComplete} / ${report.summary.topicsTotal}`)
  lines.push(`- 知识单元正文：${report.summary.unitsComplete} / ${report.summary.unitsTotal}`)
  lines.push(`- 正文字符数（非空白）：${report.summary.totalChars.toLocaleString('zh-CN')}`)
  lines.push(`- 报告问题数：${report.summary.issues}`)
  lines.push('')
  lines.push('## 分方向覆盖')
  lines.push('')
  lines.push('| 方向 | 主题完成 | 单元完成 | 单元总数 |')
  lines.push('| --- | ---: | ---: | ---: |')
  for (const [bid, s] of Object.entries(directionStats)) {
    lines.push(`| ${s.title}（${bid}） | ${s.topicDone}/${s.topics} | ${s.unitDone}/${s.units} | ${s.units} |`)
  }
  lines.push('')
  lines.push('## 逐主题与单元')
  lines.push('')
  for (const r of itemRows) {
    lines.push(`### ${r.title}（${r.topic}）`)
    lines.push('')
    lines.push(`- 主题导论：${r.topicCheck === 'complete' ? '完成' : r.topicCheck}${r.topicProblems.length ? ' · ' + r.topicProblems.join('；') : ''}（${r.topicChars} 字符）`)
    lines.push('')
    lines.push('| 知识单元 | 状态 | 非空白字符 | 中文汉字 | 问题 |')
    lines.push('| --- | --- | ---: | ---: | --- |')
    for (const u of r.units) {
      lines.push(`| ${u.title}（${u.uid}） | ${u.status} | ${u.chars} | ${u.cjk} | ${u.problems.filter((p) => p !== 'missing file').join('；')} |`)
    }
    lines.push('')
  }
  writeFileSync(join(ROOT, docsDir, 'coverage.md'), lines.join('\n') + '\n')
}

console.log(JSON.stringify(report.summary, null, 2))
if (missingEntries.length) console.log('missing:', missingEntries.length, missingEntries.slice(0, 6).map((m) => m.uid).join(', '))
if (problems.length) console.log('problems:', problems.length, problems.slice(0, 8))
if (statusMismatch.length) console.log('status mismatch:', statusMismatch.length)
if (strict && (problems.length || missingEntries.length || statusMismatch.length || unknownEntries.length || !report.summary.domainComplete)) process.exitCode = 1

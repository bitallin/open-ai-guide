#!/usr/bin/env node
// Sync the persistent task list from the theory report and knowledge tree.
import { readFileSync, writeFileSync } from 'node:fs'
const domainIdx = process.argv.indexOf('--domain')
const domainArg = domainIdx >= 0 && process.argv[domainIdx + 1] ? process.argv[domainIdx + 1] : 'foundations'
const reportPath = domainArg === 'foundations' ? 'output/theory-report.json' : `output/${domainArg}-theory-report.json`
const docsDir = domainArg === 'foundations' ? 'docs/theory' : `docs/${domainArg}-theory`
const report = JSON.parse(readFileSync(reportPath, 'utf8'))
const domainData = JSON.parse(readFileSync(`src/data/knowledge/domains/${domainArg}.json`, 'utf8'))
const prefixes = { foundations: ['fnd'], core: ['core'], systems: ['sys'], apps: ['app'], agents: ['agt'], eval: ['ev'] }[domainArg] || [domainArg]
const researchEvidence = domainData.branches.map((b) => `${docsDir}/research/${b.id}.md`)
const byUid = new Map(report.analyses.map((a) => [a.uid, a]))
const milestones = [
  { id: 'M0-research', title: '方向调研、缺口分析与来源核验', status: 'done', evidence: researchEvidence },
  { id: 'M1-knowledge-tree', title: '知识树重构：主题、单元、先修、演进、路径与来源', status: 'done', evidence: [`src/data/knowledge/domains/${domainArg}.json`, 'src/data/knowledge/storylines.json', 'src/data/knowledge/paths.json', 'src/data/knowledge/sources.json'] },
  { id: 'M2-site-architecture', title: '理论正文站点架构：方向页、模块页、单元页、六维与检索', status: 'done', evidence: ['src/pages/learn/[domain]/[branch]/index.astro', 'src/pages/learn/[domain]/[branch]/[topic]/[unit].astro', 'src/lib/rehype-theory-links.mjs'] },
  { id: 'M3-theory-content', title: '领域/方向/模块/单元正文建设', status: report.summary.unitsComplete === report.summary.unitsTotal && report.summary.topicsComplete === report.summary.topicsTotal && report.summary.branchesComplete === report.summary.branchesTotal && report.summary.domainComplete ? 'done' : 'in_progress', evidence: [`src/content/handbook/${domainArg === 'foundations' ? 'foundations' : domainArg}.md`, `src/content/handbook/${domainArg === 'foundations' ? 'foundations' : domainArg}/`] },
  { id: 'M4-qa-acceptance', title: '单元/模块/方向/领域四级验收与构建验证', status: 'pending', evidence: [`${docsDir}/qa-log.md`, reportPath] },
]
const directions = domainData.branches.map((b) => {
  const topics = b.topics.map((t) => {
    const ta = byUid.get(t.id)
    const units = t.units.map((u) => {
      const ua = byUid.get(u.id)
      return { uid: u.id, title: u.title, status: !ua ? 'missing' : ua.problems.length ? 'needs-work' : 'complete', chars: ua?.chars ?? 0, file: ua?.file ?? null }
    })
    const done = units.every((u) => u.status === 'complete')
    return {
      uid: t.id, title: t.title, status: done && ta && ta.problems.length === 0 ? 'complete' : units.some((u) => u.status !== 'missing') ? 'in_progress' : 'pending',
      requires: t.requires, topicFile: ta ? (ta.problems.length ? 'needs-work' : 'complete') : 'missing', units,
    }
  })
  const done = topics.every((t) => t.status === 'complete') && byUid.get(b.id)?.problems.length === 0
  return { uid: b.id, title: b.title, status: done ? 'complete' : topics.some((t) => t.status !== 'pending') ? 'in_progress' : 'pending', topics }
})
const tasks = {
  goal: `完整建设「${domainData.title}」领域知识体系：递归知识树、六维贯通、教材级单元正文与四级验收`,
  updatedAt: new Date().toISOString(),
  progress: report.summary,
  milestones,
  directions,
  knownGaps: report.summary.issues ? [
    `${report.summary.missing} 个内容条目缺失或待建设`,
    `${report.summary.issues} 个结构/内容问题待修复`,
  ] : ['所有规划内容已通过结构检查；仍需人工审读与构建验证记录'],
}
writeFileSync(`${docsDir}/tasks.json`, JSON.stringify(tasks, null, 2) + '\n')
console.log('tasks synced', { topics: report.summary.topicsTotal, units: report.summary.unitsTotal, doneUnits: report.summary.unitsComplete })

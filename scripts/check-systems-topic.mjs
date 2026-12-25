#!/usr/bin/env node
// Run the structural report for the systems domain and print only one topic's problems.
// Usage: node scripts/check-systems-topic.mjs sys.hw.gpu
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
const topic = process.argv[2]
if (!topic) { console.error('usage: node scripts/check-systems-topic.mjs <topic-id>'); process.exit(2) }
execFileSync('node', ['scripts/theory-report.mjs', '--domain', 'systems'], { stdio: 'pipe' })
const report = JSON.parse(readFileSync('output/systems-theory-report.json', 'utf8'))
const mine = report.analyses.filter((a) => a.uid === topic || a.uid.startsWith(topic + '.'))
const probs = report.problems.filter((p) => p.uid === topic || p.uid.startsWith(topic + '.'))
console.log(JSON.stringify({
  topic,
  files: mine.map((a) => ({ uid: a.uid, chars: a.chars, cjk: a.cjk, formulas: a.formulas, tables: a.tables, codeBlocks: a.codeBlocks, sourceLinks: a.sourceLinks, internalLinks: a.internalLinks, problems: a.problems })),
  problems: probs,
  count: probs.length,
}, null, 2))
if (probs.length) process.exit(1)

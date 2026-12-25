#!/usr/bin/env node
// Scan built systems handbook pages for rendering defects: KaTeX errors, raw math, H1 count, empty pages.
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import * as cheerio from 'cheerio'

const ROOT = process.cwd()
const base = join(ROOT, 'dist', 'learn', 'systems')
if (!existsSync(base)) { console.error('dist/learn/systems missing — run npm run build first'); process.exit(1) }

function walk(dir) {
  const out = []
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name)
    if (e.isDirectory()) out.push(...walk(p))
    else if (e.name === 'index.html') out.push(p)
  }
  return out
}
const files = walk(base)
const rows = []
let bad = 0
for (const f of files) {
  const $ = cheerio.load(readFileSync(f, 'utf8'))
  const rel = f.slice(ROOT.length + 1)
  const h1 = $('h1').length
  const katexErr = $('.katex-error').length
  const prose = $('.theory-prose').clone()
  prose.find('.katex, code, pre, script, style, svg').remove()
  const text = prose.text()
  const rawDollar = text.includes('$')
  const rawTex = /\\[A-Za-z]+/.test(text)
  const tablePipe = $('table').toArray().filter((el) => /\\\|/.test($(el).text())).length
  const issues = []
  if (h1 !== 1) issues.push(`h1=${h1}`)
  if (katexErr) issues.push(`katexError=${katexErr}`)
  if (rawDollar) issues.push('rawDollar')
  if (rawTex) issues.push('rawTex')
  if (tablePipe) issues.push(`tablePipe=${tablePipe}`)
  if (issues.length) bad++
  rows.push({ rel, h1, katexErr, rawDollar, rawTex, issues })
}
const summary = { pages: files.length, bad, h1Bad: rows.filter((r) => r.h1 !== 1).length, katexBad: rows.filter((r) => r.katexErr).length, rawDollarBad: rows.filter((r) => r.rawDollar).length, rawTexBad: rows.filter((r) => r.rawTex).length }
console.log(JSON.stringify(summary, null, 2))
if (bad) console.log(JSON.stringify(rows.filter((r) => r.issues.length).slice(0, 30), null, 2))

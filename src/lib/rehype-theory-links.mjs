// Resolve author-friendly knowledge links in Markdown:
//   topic:fnd.math.linear  unit:fnd.math.linear.spaces-norms  branch:fnd.math
//   path:pretraining  story:fnd.math  source:vershynin-hdp
// All generated URLs respect the configured deployment base path.
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import foundations from '../data/knowledge/domains/foundations.json' with { type: 'json' }
import core from '../data/knowledge/domains/core.json' with { type: 'json' }
import systems from '../data/knowledge/domains/systems.json' with { type: 'json' }
import apps from '../data/knowledge/domains/apps.json' with { type: 'json' }
import agents from '../data/knowledge/domains/agents.json' with { type: 'json' }
import evalDomain from '../data/knowledge/domains/eval.json' with { type: 'json' }
import sources from '../data/knowledge/sources.json' with { type: 'json' }

const prefixDomain = { fnd: 'foundations', core: 'core', sys: 'systems', app: 'apps', agt: 'agents', ev: 'eval' }
const handbookPrefixes = new Set(['fnd', 'core', 'sys', 'app', 'agt', 'ev'])
const handbookRoot = fileURLToPath(new URL('../content/handbook/', import.meta.url))
const sourceById = new Map(sources.map((s) => [s.id, s]))

function hasUnitPage(domain, branch, topic, unit) {
  return existsSync(handbookRoot + `${domain}/${branch}/${topic}/${unit}.md`)
}

function segments(id) {
  const parts = String(id).split('.')
  return { prefix: parts[0], branch: parts[1], topic: parts[2], unit: parts[3], parts }
}

export default function rehypeTheoryLinks(options = {}) {
  const rawBase = options.base || '/'
  const base = rawBase.endsWith('/') ? rawBase : rawBase + '/'

  const hrefFor = (href, { strict = true } = {}) => {
    if (!href || /^(?:[a-z][a-z0-9+.-]*:)?\/\//i.test(href) || /^(?:mailto|tel|data):/i.test(href) || href.startsWith('#')) {
      if (href && /^(https?:)?\/\//i.test(href)) return href
    }
    if (href.startsWith('/') && !href.startsWith('//')) {
      return base.replace(/\/$/, '') + href
    }
    const i = href.indexOf(':')
    if (i < 0) return href
    const scheme = href.slice(0, i)
    const rest = href.slice(i + 1)
    const [id, frag] = rest.split('#')
    const anchor = frag ? '#' + frag : ''
    if (scheme === 'source') {
      const s = sourceById.get(id)
      if (!s) {
        if (strict) throw new Error('Unknown source link: ' + href)
        return href
      }
      return s.url
    }
    if (scheme === 'path') return base + 'paths/' + id + '/'
    if (scheme === 'topic') {
      const { prefix, branch, topic } = segments(id)
      const domain = prefixDomain[prefix]
      if (!domain) return href
      return base + 'learn/' + domain + '/' + branch + '/' + topic + '/' + anchor
    }
    if (scheme === 'branch') {
      const { prefix, branch } = segments(id)
      const domain = prefixDomain[prefix]
      if (!domain) return href
      return base + 'learn/' + domain + '/' + branch + '/' + anchor
    }
    if (scheme === 'unit') {
      const { prefix, branch, topic, unit } = segments(id)
      const domain = prefixDomain[prefix]
      if (!domain) return href
      if (handbookPrefixes.has(prefix) && unit && hasUnitPage(domain, branch, topic, unit)) {
        return base + 'learn/' + domain + '/' + branch + '/' + topic + '/' + unit + '/' + anchor
      }
      // No unit page yet: fall back to the topic page card for this unit.
      if (unit) return base + 'learn/' + domain + '/' + branch + '/' + topic + '/#' + id
      return base + 'learn/' + domain + '/' + branch + '/' + topic + '/' + anchor
    }
    if (scheme === 'story') {
      const { prefix, branch } = segments(id)
      const domain = prefixDomain[prefix]
      if (!domain) return href
      return base + 'storylines/' + domain + '/' + branch + '/' + anchor
    }
    return href
  }

  return function transformer(tree) {
    const visit = (node) => {
      if (!node || typeof node !== 'object') return
      if (node.type === 'element' && node.tagName === 'a' && node.properties && typeof node.properties.href === 'string') {
        node.properties.href = hrefFor(node.properties.href)
      }
      if (Array.isArray(node.children)) node.children.forEach(visit)
    }
    visit(tree)
  }
}

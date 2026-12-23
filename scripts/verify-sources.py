#!/usr/bin/env python3
"""Verify source URLs and arXiv identifiers against primary endpoints."""
import json, re, time, urllib.request, urllib.parse, xml.etree.ElementTree as ET, difflib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
NS = {'a': 'http://www.w3.org/2005/Atom'}
sources = json.loads(Path('src/data/knowledge/sources.json').read_text())
arxiv = {}
other = []
for s in sources:
    m = re.search(r'arxiv\.org/(?:abs|pdf)/([0-9]{4}\.[0-9]{4,5}|[a-z-]+/[0-9]{7})', s['url'])
    if m:
        arxiv[s['id']] = (m.group(1).replace('v', 'v') if 'v' in m.group(1) else m.group(1), s)
    else:
        other.append(s)
results = {'arxiv': {}, 'other': {}}

def fetch(url, timeout=25, tries=2):
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'open-ai-guide-source-check/1.0'})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.status, r.read().decode('utf-8', 'ignore')
        except Exception as e:
            if i == tries - 1: return 0, str(e)
            time.sleep(3)

ids = list(arxiv.keys())
# group by unique arXiv id
by_id = {}
for sid, (aid, s) in arxiv.items(): by_id.setdefault(aid, []).append(sid)
all_ids = list(by_id.keys())
meta = {}
for i in range(0, len(all_ids), 40):
    chunk = all_ids[i:i+40]
    url = 'https://export.arxiv.org/api/query?id_list=' + ','.join(chunk) + '&max_results=60'
    status, body = fetch(url, 45)
    if status == 200:
        try:
            root = ET.fromstring(body)
            for e in root.findall('a:entry', NS):
                aid = e.find('a:id', NS).text.rsplit('/', 1)[-1]
                base = re.sub(r'v\d+$', '', aid)
                title = ' '.join(e.find('a:title', NS).text.split())
                meta[base] = title
        except Exception as ex:
            print('parse error', ex)
    else:
        print('arxiv batch failed', status, body if isinstance(body, str) else '')
    if i + 40 < len(all_ids): time.sleep(4)
import unicodedata
def norm(t):
    return ''.join(c.lower() for c in unicodedata.normalize('NFKC', t) if c.isalnum() or c.isspace())
for sid, (aid, s) in arxiv.items():
    base = re.sub(r'v\d+$', '', aid)
    title = meta.get(base)
    if not title:
        results['arxiv'][sid] = {'id': aid, 'status': 'missing', 'url': s['url']}
    else:
        ratio = difflib.SequenceMatcher(None, norm(title), norm(s['title'])).ratio()
        results['arxiv'][sid] = {'id': aid, 'status': 'ok' if ratio > 0.72 else 'title_mismatch', 'ratio': round(ratio, 2), 'arxiv_title': title, 'source_title': s['title']}
    time.sleep(0.02)
def check_other(s):
    url = s['url']
    status, body = fetch(url, 8, 1)
    code = status if isinstance(status, int) else 0
    return s['id'], {'status': code, 'url': url}
with ThreadPoolExecutor(max_workers=24) as pool:
    for sid, res in pool.map(check_other, other):
        results['other'][sid] = res
summary = {
  'total': len(sources),
  'arxiv': len(results['arxiv']),
  'other': len(results['other']),
  'arxiv_ok': sum(1 for v in results['arxiv'].values() if v['status'] == 'ok'),
  'arxiv_missing': [k for k, v in results['arxiv'].items() if v['status'] == 'missing'],
  'arxiv_mismatch': [k for k, v in results['arxiv'].items() if v['status'] == 'title_mismatch'],
  'other_ok': sum(1 for v in results['other'].values() if 200 <= v['status'] < 400),
  'other_failed': [k for k, v in results['other'].items() if not (200 <= v['status'] < 400)],
}
Path('output').mkdir(exist_ok=True)
Path('output/source-verification.json').write_text(json.dumps({'summary': summary, 'results': results}, ensure_ascii=False, indent=2))
print(json.dumps(summary, ensure_ascii=False, indent=2))

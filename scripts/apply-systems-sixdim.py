#!/usr/bin/env python3
"""Apply branch/topic outcomes and frontier entries to systems.json from a JSON map."""
import json, sys
mapping = json.load(open(sys.argv[1] if len(sys.argv) > 1 else 'output/authoring/systems-sixdim-draft.json', encoding='utf-8'))
path = 'src/data/knowledge/domains/systems.json'
d = json.load(open(path, encoding='utf-8'))
srcs = {s['id'] for s in json.load(open('src/data/knowledge/sources.json', encoding='utf-8'))}
applied = 0
for b in d['branches']:
    if b['id'] in mapping:
        m = mapping[b['id']]
        if m.get('outcomes'): b['outcomes'] = m['outcomes']
        if m.get('frontier'): b['frontier'] = m['frontier']; applied += 1
    for t in b['topics']:
        if t['id'] in mapping:
            m = mapping[t['id']]
            if m.get('outcomes'): t['outcomes'] = m['outcomes']
            if m.get('frontier'): t['frontier'] = m['frontier']; applied += 1
for b in d['branches']:
    for t in b['topics']:
        for f in t.get('frontier', []):
            for s in f.get('sources', []):
                if s not in srcs: raise SystemExit(f'unknown frontier source {s} in {t["id"]}')
    for f in b.get('frontier', []):
        for s in f.get('sources', []):
            if s not in srcs: raise SystemExit(f'unknown frontier source {s} in {b["id"]}')
json.dump(d, open(path, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
open(path, 'a').write('\n')
print('applied six-dim to', applied, 'entries')

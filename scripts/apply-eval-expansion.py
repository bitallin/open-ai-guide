#!/usr/bin/env python3
"""Apply the research-driven eval-domain expansion to knowledge data.

Usage: python3 scripts/apply-eval-expansion.py [spec.json]
Default spec: output/authoring/eval-expansion.json

Spec schema (all keys optional; idempotent for lists):
{
  "newTopics": [ {"branch": "agt.harness", "topic": {...}, "units": [ {...} ]} ],
  "newUnits": { "<topic-id>": [ {...} ] },
  "unitUpdates": { "<unit-id>": {"addKeypoints": [], "addSources": [], "setSummary": ""} },
  "topicUpdates": { "<topic-id>": {"addRelated": [], "addSources": [], "addRequires": [], "setSummary": ""} },
  "storyUpdates": { "<branch-id>": {"addNodes": {"<stage-key>": ["topic-id"]}, "addSources": [], "setSummary": "", "addThread": {...}, "setOpen": [...] } },
  "pathUpdates": { "<path-id>": {"addStageTopics": {"<stage-key>": ["topic-id"]}, "addAdvancedTopics": {"<group-title>": ["topic-id"]}, "addFrontierTopics": {"<group-title>": ["topic-id"]}} }
}
Sources must already exist in sources.json.
"""
import json, sys
from pathlib import Path

ROOT = Path('.')
DOMAIN = ROOT / 'src/data/knowledge/domains/eval.json'
STORY = ROOT / 'src/data/knowledge/storylines.json'
PATHS = ROOT / 'src/data/knowledge/paths.json'
SOURCES = ROOT / 'src/data/knowledge/sources.json'

spec_path = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'output/authoring/eval-expansion.json'
spec = json.load(open(spec_path, encoding='utf-8'))
sources = {s['id'] for s in json.load(open(SOURCES, encoding='utf-8'))}
domain = json.load(open(DOMAIN, encoding='utf-8'))
stories = json.load(open(STORY, encoding='utf-8'))
paths_data = json.load(open(PATHS, encoding='utf-8'))

branches = {b['id']: b for b in domain['branches']}
topic_by_id = {t['id']: t for b in domain['branches'] for t in b['topics']}
unit_by_id = {u['id']: u for t in topic_by_id.values() for u in t['units']}


def check_src(ids, where):
    missing = [i for i in ids if i not in sources]
    if missing:
        raise SystemExit(f'unknown source(s) in {where}: {missing}')


def add_unique(lst, items, where):
    for x in items:
        if x not in lst:
            lst.append(x)


# ---------- 1. new topics ----------
for entry in spec.get('newTopics', []):
    branch = branches[entry['branch']]
    topic = entry['topic']
    if any(t['id'] == topic['id'] for t in branch['topics']):
        continue
    units = entry['units']
    topic = dict(topic)
    topic['units'] = units
    check_src(topic.get('sources', []), topic['id'])
    for u in units:
        check_src(u.get('sources', []), u['id'])
    branch['topics'].append(topic)
    topic_by_id[topic['id']] = topic
    for u in units:
        unit_by_id[u['id']] = u

# ---------- 2. new units into existing topics ----------
for tid, units in spec.get('newUnits', {}).items():
    topic = topic_by_id.get(tid)
    if not topic:
        raise SystemExit('unknown topic for newUnits: ' + tid)
    existing = {u['id'] for u in topic['units']}
    for u in units:
        if u['id'] in existing:
            continue
        if len(topic['units']) >= 5:
            raise SystemExit(f'topic {tid} would exceed 5 units')
        check_src(u.get('sources', []), u['id'])
        topic['units'].append(u)
        unit_by_id[u['id']] = u

# ---------- 3. unit updates ----------
for uid, upd in spec.get('unitUpdates', {}).items():
    u = unit_by_id.get(uid)
    if not u:
        raise SystemExit('unknown unit for update: ' + uid)
    if upd.get('setSummary'):
        u['summary'] = upd['setSummary']
    if upd.get('setTitle'):
        u['title'] = upd['setTitle']
    if upd.get('setKeypoints'):
        u['keypoints'] = list(upd['setKeypoints'])
    if upd.get('addKeypoints'):
        add_unique(u.setdefault('keypoints', []), upd['addKeypoints'], uid)
        if len(u['keypoints']) > 6:
            raise SystemExit(f'unit {uid} has more than 6 keypoints')
    if upd.get('removeSources'):
        u['sources'] = [x for x in u.get('sources', []) if x not in upd['removeSources']]
    if upd.get('addSources'):
        check_src(upd['addSources'], uid)
        add_unique(u.setdefault('sources', []), upd['addSources'], uid)

# ---------- 4. topic updates ----------
for tid, upd in spec.get('topicUpdates', {}).items():
    t = topic_by_id.get(tid)
    if not t:
        raise SystemExit('unknown topic for update: ' + tid)
    if upd.get('setSummary'):
        t['summary'] = upd['setSummary']
    if upd.get('setTitle'):
        t['title'] = upd['setTitle']
    for key, field in [('addRelated', 'related'), ('addSources', 'sources'), ('addRequires', 'requires'), ('addAliases', 'aliases')]:
        if upd.get(key):
            if key == 'addSources':
                check_src(upd[key], tid)
            add_unique(t.setdefault(field, []), upd[key], tid)
    for key, field in [('removeRelated', 'related'), ('removeRequires', 'requires'), ('removeSources', 'sources')]:
        if upd.get(key):
            t[field] = [x for x in t.get(field, []) if x not in upd[key]]

# ---------- 5. storyline updates ----------
story_by_branch = {s['branch']: s for s in stories}
for bid, upd in spec.get('storyUpdates', {}).items():
    s = story_by_branch.get(bid)
    if not s:
        raise SystemExit('unknown branch for story update: ' + bid)
    if upd.get('setSummary'):
        s['summary'] = upd['setSummary']
    if upd.get('addSources'):
        check_src(upd['addSources'], bid)
        add_unique(s.setdefault('sources', []), upd['addSources'], bid)
    stages = {st['key']: st for st in s['stages']}
    for key, nodes in upd.get('addNodes', {}).items():
        if key not in stages:
            raise SystemExit(f'unknown stage {key} in {bid}')
        add_unique(stages[key]['nodes'], nodes, bid + '/' + key)
    if upd.get('addThread'):
        s.setdefault('threads', []).append(upd['addThread'])
    for th in upd.get('addThreads', []):
        s.setdefault('threads', []).append(th)
    if upd.get('setOpen'):
        s['open'] = upd['setOpen']

# ---------- 6. path updates ----------
path_by_id = {p['id']: p for p in paths_data['paths']}
for pid, upd in spec.get('pathUpdates', {}).items():
    p = path_by_id.get(pid)
    if not p:
        raise SystemExit('unknown path for update: ' + pid)
    for stage_key, topics in upd.get('addStageTopics', {}).items():
        stage = next((st for st in p['stages'] if st['key'] == stage_key), None)
        if not stage:
            raise SystemExit(f'unknown stage {stage_key} in path {pid}')
        add_unique(stage['topics'], topics, pid)
    for group_title, topics in upd.get('addAdvancedTopics', {}).items():
        group = next((g for g in p['advanced'] if g['title'] == group_title), None)
        if not group:
            p['advanced'].append({'title': group_title, 'topics': list(topics), 'outcome': upd.get('advancedOutcome', '')})
        else:
            add_unique(group['topics'], topics, pid)
    for group_title, topics in upd.get('addFrontierTopics', {}).items():
        group = next((g for g in p['frontier'] if g['title'] == group_title), None)
        if not group:
            p['frontier'].append({'title': group_title, 'topics': list(topics), 'questions': upd.get('frontierQuestions', [])})
        else:
            add_unique(group['topics'], topics, pid)

json.dump(domain, open(DOMAIN, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
open(DOMAIN, 'a').write('\n')
json.dump(stories, open(STORY, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
open(STORY, 'a').write('\n')
json.dump(paths_data, open(PATHS, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
open(PATHS, 'a').write('\n')
print('applied eval expansion:', {
    'newTopics': len(spec.get('newTopics', [])),
    'newUnits': sum(len(v) for v in spec.get('newUnits', {}).values()),
    'unitUpdates': len(spec.get('unitUpdates', {})),
    'topicUpdates': len(spec.get('topicUpdates', {})),
    'storyUpdates': len(spec.get('storyUpdates', {})),
    'pathUpdates': len(spec.get('pathUpdates', {})),
})

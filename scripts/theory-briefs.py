#!/usr/bin/env python3
"""Generate per-topic authoring briefs for a theory domain from the knowledge data."""
import json, os, re, sys

domain = sys.argv[1] if len(sys.argv) > 1 else 'foundations'
root = os.getcwd()
found = json.load(open(f'src/data/knowledge/domains/{domain}.json', encoding='utf-8'))
prefix = 'foundations' if domain == 'foundations' else domain
out_dir = 'docs/theory' if domain == 'foundations' else f'docs/{domain}-theory'
standard = 'docs/theory/content-brief.md' if domain == 'foundations' else f'docs/{domain}-theory/content-brief.md'
sources = {s['id']: s for s in json.load(open('src/data/knowledge/sources.json', encoding='utf-8'))}
storylines = json.load(open('src/data/knowledge/storylines.json', encoding='utf-8'))
paths = json.load(open('src/data/knowledge/paths.json', encoding='utf-8'))['paths']
all_topics = {}
for f in os.listdir('src/data/knowledge/domains'):
    d = json.load(open('src/data/knowledge/domains/' + f, encoding='utf-8'))
    for b in d['branches']:
        for t in b['topics']:
            all_topics[t['id']] = t
os.makedirs(f'{out_dir}/briefs', exist_ok=True)

def src_line(sid):
    s = sources.get(sid)
    if not s: return f'- `{sid}`: **缺失，需要先加入 sources.json**'
    return f"- `{sid}` · {s['type']} · {s['year']} · {s['title']} — {s.get('authors','')}；{s.get('note','')} {s['url']}"

for b in found['branches']:
    branch_slug = b['id'].split('.')[1]
    for ti, t in enumerate(b['topics'], 1):
        slug = t['id'].split('.')[-1]
        lines = []
        lines.append(f"# 写作简报 · {t['title']}\n")
        lines.append(f"- 主题 ID：`{t['id']}`")
        lines.append(f"- 所属方向：`{b['id']}` · {b['title']}")
        lines.append(f"- 主题页文件：`src/content/handbook/{prefix}/{branch_slug}/{slug}.md`")
        lines.append(f"- 单元目录：`src/content/handbook/{prefix}/{branch_slug}/{slug}/`")
        lines.append(f"- 模块导论目标：3,000–5,000 非空白字符")
        lines.append(f"- 先修主题：{', '.join(t['requires']) or '无'}")
        lines.append(f"- 相关主题：{', '.join(t['related']) or '无'}")
        lines.append(f"- 方向调研笔记：`{out_dir}/research/{b['id']}.md`（若存在，请先阅读其中的前沿、边界与来源建议）\n")
        lines.append("## 主题摘要（来自知识数据）\n")
        lines.append(t['summary'] + "\n")
        lines.append("## 本模块知识单元（按顺序写独立文件）\n")
        for ui, u in enumerate(t['units'], 1):
            lines.append(f"### {ui}. {u['title']}（`{u['id']}`）")
            lines.append(f"- 文件：`src/content/handbook/{prefix}/{branch_slug}/{slug}/{u['id'].split('.')[-1]}.md`")
            lines.append(f"- order：{ui}")
            lines.append(f"- 摘要：{u['summary']}")
            lines.append("- 必须覆盖的要点：")
            for k in u['keypoints']:
                lines.append(f"  - {k}")
            if u.get('sources'):
                lines.append("- 绑定来源 ID：" + '、'.join(u['sources']))
            lines.append("")
        lines.append("## 本主题绑定来源（正文用 `[文本](source:id)` 引用）\n")
        for sid in t['sources']:
            lines.append(src_line(sid))
        unit_srcs = sorted({s for u in t['units'] for s in u.get('sources', [])})
        if unit_srcs:
            lines.append("\n单元绑定来源：")
            for sid in unit_srcs:
                lines.append(src_line(sid))
        lines.append("\n## 技术演进上下文\n")
        for s in storylines:
            if s['branch'] != b['id']: continue
            for st in s['stages']:
                if t['id'] in st['nodes']:
                    lines.append(f"- 阶段「{st['title']}」：{st['summary']}（局限：{st['limitation']}）")
        lines.append("\n## 岗位路径出现位置\n")
        for p in paths:
            where = None
            for st in p['stages']:
                if t['id'] in st['topics']: where = '核心阶段 · ' + st['title']
            for g in p['advanced']:
                if t['id'] in g['topics']: where = '进阶 · ' + g['title']
            for g in p['frontier']:
                if t['id'] in g['topics']: where = '前沿 · ' + g['title']
            if not where and t['id'] in p.get('prerequisites', []): where = '先修知识'
            if where: lines.append(f"- {p['title']}（`{p['id']}`）：{where}")
        lines.append("\n## 写作要求\n")
        lines.append(f"严格遵循 `{standard}` 与范本 `src/content/handbook/foundations/math/linear/eigen-svd.md`。每个单元独立成文，禁止复制粘贴或把多个单元写成内容重复的摘要。写作前先核对单元的 keypoints 与相邻单元边界；写完后运行 `node scripts/theory-report.mjs --domain {domain}` 检查本主题条目，并修正所有 problems。frontmatter 的 description 用一句话说明本页价值（≥20 字），reviewed 填 `2026-12-25`。")
        open(f'{out_dir}/briefs/{t["id"]}.md', 'w', encoding='utf-8').write('\n'.join(lines) + '\n')
print('briefs written:', len(os.listdir(f'{out_dir}/briefs')))

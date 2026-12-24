#!/usr/bin/env python3
"""Small arXiv API helper for research notes and source verification.

Usage:
  python3 scripts/arxiv.py search "query terms" [--max 8] [--sort relevance|date]
  python3 scripts/arxiv.py ids 1502.05767 1806.07572 [--json]
"""
import argparse, json, sys, time, urllib.parse, urllib.request
import xml.etree.ElementTree as ET

API = "https://export.arxiv.org/api/query"
NS = {"a": "http://www.w3.org/2005/Atom", "arxiv": "http://arxiv.org/schemas/atom"}

def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": "open-ai-guide-research/1.0"})
    for attempt in range(4):
        try:
            return urllib.request.urlopen(req, timeout=40).read()
        except Exception as exc:  # noqa: BLE001
            if attempt == 3:
                raise
            time.sleep(2 * (attempt + 1))

def parse(data):
    root = ET.fromstring(data)
    rows = []
    for e in root.findall("a:entry", NS):
        aid = e.find("a:id", NS).text.strip()
        rows.append({
            "id": aid.rsplit("/abs/", 1)[-1],
            "url": aid.replace("http://", "https://"),
            "title": " ".join(e.find("a:title", NS).text.split()),
            "authors": [a.find("a:name", NS).text for a in e.findall("a:author", NS)],
            "published": e.find("a:published", NS).text[:10],
            "updated": e.find("a:updated", NS).text[:10],
            "summary": " ".join(e.find("a:summary", NS).text.split()),
            "primary": (e.find("arxiv:primary_category", NS).attrib.get("term") if e.find("arxiv:primary_category", NS) is not None else ""),
            "comment": (e.find("arxiv:comment", NS).text if e.find("arxiv:comment", NS) is not None else ""),
            "journal_ref": (e.find("arxiv:journal_ref", NS).text if e.find("arxiv:journal_ref", NS) is not None else ""),
        })
    return rows

def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("search"); s.add_argument("query"); s.add_argument("--max", type=int, default=8); s.add_argument("--sort", choices=["relevance", "date"], default="relevance"); s.add_argument("--json", action="store_true")
    i = sub.add_parser("ids"); i.add_argument("ids", nargs="+"); i.add_argument("--json", action="store_true")
    a = ap.parse_args()
    if a.cmd == "search":
        query = a.query if ":" in a.query else "all:" + a.query
        url = API + "?" + urllib.parse.urlencode({
            "search_query": query, "start": 0, "max_results": a.max,
            "sortBy": "submittedDate" if a.sort == "date" else "relevance",
            "sortOrder": "descending" if a.sort == "date" else "ascending",
        })
        rows = parse(fetch(url))
        time.sleep(3)
    else:
        rows = parse(fetch(API + "?" + urllib.parse.urlencode({"id_list": ",".join(a.ids), "max_results": len(a.ids)})))
    if a.json:
        print(json.dumps(rows, ensure_ascii=False, indent=2))
    else:
        for r in rows:
            authors = ", ".join(r["authors"][:4]) + (" et al." if len(r["authors"]) > 4 else "")
            print(f'{r["published"]} | {r["id"]} | {r["title"]}\n    {authors} | {r["primary"]} {("| " + r["comment"][:90]) if r["comment"] else ""}')
            if a.cmd == "ids":
                print("    " + r["summary"][:300].replace("\n", " ") + "...")
            else:
                print("    " + r["summary"][:180].replace("\n", " ") + "...")
main()

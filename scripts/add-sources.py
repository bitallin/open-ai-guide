#!/usr/bin/env python3
"""Merge verified source specs into src/data/knowledge/sources.json.

Input JSON: [{ "id": "slug", "arxiv": "2102.11107", "venue": "arXiv", "note": "...", "type": "paper" },
             { "id": "book-id", "title": "...", "authors": "...", "year": 2016, "type": "book",
               "url": "https://...", "venue": "...", "note": "..." }]
arXiv metadata is fetched from the arXiv API; URLs are checked with an HTTP request.
Existing ids/urls are never overwritten or duplicated.
"""
import json, sys, time, urllib.parse, urllib.request, datetime
import xml.etree.ElementTree as ET

NS = {"a": "http://www.w3.org/2005/Atom", "arxiv": "http://arxiv.org/schemas/atom"}
TODAY = datetime.date.today().isoformat()

def get(url, timeout=40):
    req = urllib.request.Request(url, headers={"User-Agent": "open-ai-guide-source-check/1.0"})
    last = None
    for attempt in range(3):
        try:
            return urllib.request.urlopen(req, timeout=timeout)
        except Exception as exc:  # noqa: BLE001
            last = exc
            time.sleep(4 * (attempt + 1))
    raise last

def arxiv_meta(aid):
    data = get("https://export.arxiv.org/api/query?" + urllib.parse.urlencode({"id_list": aid, "max_results": 1})).read()
    root = ET.fromstring(data)
    e = root.find("a:entry", NS)
    if e is None:
        raise RuntimeError("no arXiv entry for " + aid)
    title = " ".join(e.find("a:title", NS).text.split())
    authors = [a.find("a:name", NS).text for a in e.findall("a:author", NS)]
    pub = e.find("a:published", NS).text[:10]
    url = e.find("a:id", NS).text.strip().replace("http://", "https://")
    return title, authors, int(pub[:4]), url

def check_url(url):
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "open-ai-guide-source-check/1.0"})
        r = urllib.request.urlopen(req, timeout=12)
        return 200 <= getattr(r, "status", 200) < 400
    except Exception:
        return False

def main():
    spec = json.load(open(sys.argv[1], encoding="utf-8"))
    path = "src/data/knowledge/sources.json"
    sources = json.load(open(path, encoding="utf-8"))
    ids = {s["id"] for s in sources}
    urls = {s["url"].rstrip("/") for s in sources}
    added, skipped = [], []
    for item in spec:
        sid = item.get("id")
        if not sid:
            raise SystemExit("missing id: " + json.dumps(item, ensure_ascii=False))
        if sid in ids:
            skipped.append((sid, "id exists")); continue
        if item.get("arxiv"):
            aid = item["arxiv"].split("v")[0]
            title, authors, year, url = arxiv_meta(aid)
            time.sleep(3)
            authors_s = ", ".join(authors[:3]) + (" et al." if len(authors) > 3 else "")
            entry = {
                "id": sid, "title": title, "authors": authors_s,
                "year": item.get("year", year), "type": item.get("type", "paper"),
                "venue": item.get("venue", "arXiv"), "url": item.get("url", url),
                "note": item.get("note", "预印本"),
                "verified": TODAY,
            }
        else:
            entry = {k: item[k] for k in ("id", "title", "authors", "year", "type", "url") if k in item}
            for k in ("org", "venue", "note"):
                if k in item: entry[k] = item[k]
            if not all(k in entry for k in ("title", "authors", "year", "url", "type")):
                raise SystemExit("incomplete non-arxiv item: " + sid)
            if check_url(entry["url"]):
                entry["verified"] = TODAY
        key = entry["url"].rstrip("/")
        if key in urls:
            skipped.append((sid, "url exists: " + entry["url"])); continue
        sources.append(entry); ids.add(sid); urls.add(key); added.append(sid)
    json.dump(sources, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    open(path, "a").write("\n")
    print("added", len(added), added)
    if skipped: print("skipped", skipped)

main()

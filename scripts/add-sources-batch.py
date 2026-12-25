#!/usr/bin/env python3
"""Batch-add verified sources from a JSON spec into src/data/knowledge/sources.json.

arXiv entries are verified in batches through the arXiv API; non-arXiv URLs are
checked with HTTP HEAD/GET. Existing ids or URLs are never overwritten.
Usage: python3 scripts/add-sources-batch.py docs/systems-theory/source-spec.json
"""
import json, sys, time, urllib.request, urllib.parse, xml.etree.ElementTree as ET, datetime, concurrent.futures, re, html

NS = {"a": "http://www.w3.org/2005/Atom"}
TODAY = datetime.date.today().isoformat()
API = "https://export.arxiv.org/api/query"

def get(url, timeout=40):
    req = urllib.request.Request(url, headers={"User-Agent": "open-ai-guide-source-batch/1.0"})
    last = None
    for attempt in range(4):
        try:
            return urllib.request.urlopen(req, timeout=timeout).read()
        except Exception as exc:
            last = exc
            time.sleep(4 * (attempt + 1))
    raise last

def arxiv_batch(ids):
    data = get(API + "?" + urllib.parse.urlencode({"id_list": ",".join(ids), "max_results": len(ids)}))
    root = ET.fromstring(data)
    out = {}
    for e in root.findall("a:entry", NS):
        aid = e.find("a:id", NS).text.strip().rsplit("/abs/", 1)[-1].split("v")[0]
        out[aid] = {
            "title": " ".join(e.find("a:title", NS).text.split()),
            "authors": [a.find("a:name", NS).text for a in e.findall("a:author", NS)],
            "year": int(e.find("a:published", NS).text[:4]),
            "url": "https://arxiv.org/abs/" + aid,
        }
    return out

def check_url(url):
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36"})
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
    added, skipped, failed = [], [], []
    todo_arxiv = [x for x in spec if x.get("arxiv") and x["id"] not in ids]
    meta = {}
    arxiv_ids = sorted({x["arxiv"].split("v")[0] for x in todo_arxiv})
    for i in range(0, len(arxiv_ids), 20):
        chunk = arxiv_ids[i:i+20]
        try:
            meta.update(arxiv_batch(chunk))
        except Exception as exc:
            failed.append(("arxiv batch", str(exc)))
        time.sleep(3)
    for item in todo_arxiv:
        sid = item["id"]
        if sid in ids:
            skipped.append((sid, "id exists")); continue
        aid = item["arxiv"].split("v")[0]
        m = meta.get(aid)
        if not m:
            failed.append((sid, "arxiv metadata missing")); continue
        authors = ", ".join(m["authors"][:3]) + (" et al." if len(m["authors"]) > 3 else "")
        entry = {
            "id": sid, "title": m["title"], "authors": authors,
            "year": item.get("year", m["year"]), "type": item.get("type", "paper"),
            "venue": item.get("venue", "arXiv"), "url": item["url"] if "url" in item else m["url"],
            "note": item.get("note", "预印本"), "verified": TODAY,
        }
        if entry["url"].rstrip("/") in urls:
            skipped.append((sid, "url exists")); continue
        sources.append(entry); ids.add(sid); urls.add(entry["url"].rstrip("/")); added.append(sid)

    non = [x for x in spec if not x.get("arxiv") and x["id"] not in ids]
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as ex:
        checks = list(ex.map(lambda x: (x["id"], check_url(x["url"])), non))
    okmap = dict(checks)
    for item in non:
        sid = item["id"]
        if sid in ids: skipped.append((sid, "id exists")); continue
        if item["url"].rstrip("/") in urls: skipped.append((sid, "url exists: " + item["url"])); continue
        entry = {k: item[k] for k in ("id", "title", "authors", "year", "type", "url") if k in item}
        for k in ("org", "venue", "note"):
            if k in item: entry[k] = item[k]
        if okmap.get(sid):
            entry["verified"] = TODAY
        else:
            entry["note"] = (entry.get("note", "") + "（链接检查超时或失败，未完成自动核验）").strip()
            failed.append((sid, "url check failed"))
        sources.append(entry); ids.add(sid); urls.add(entry["url"].rstrip("/")); added.append(sid)

    json.dump(sources, open(path, "w", encoding="utf-8"), ensure_ascii=False, indent=2)
    open(path, "a").write("\n")
    print("added", len(added), "skipped", len(skipped), "failed", len(failed))
    print("skipped", skipped[:20])
    print("failed", failed[:20])

main()

"""Find a public-domain (CC0 / Public domain) landscape photo on Wikimedia Commons for a place query and save it.
usage: fetchphoto.py "temple courtyard at night" -> backgrounds/photo/<slug>.jpg + entry in backgrounds/photo_sources.json
Only CC0 / Public domain files are used so no attribution is required; the source is still recorded."""
import sys, re, json, os, urllib.parse, urllib.request
UA = {"User-Agent": "cartoon-studio/1.0 (github.com/Destro0007)"}
q = sys.argv[1]; slug = re.sub(r"[^a-z0-9]+", "_", q.lower()).strip("_")[:40]
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
words = [w for w in re.findall(r"[a-z]+", q.lower()) if w not in ("at", "the", "a", "in", "on", "of")]
tm = [w for w in words if w in ("night", "dusk", "dawn", "sunset", "evening", "morning")]
for search in (q, " ".join(words), " ".join(w for w in words if w not in tm) or q):
    api = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode({"action": "query", "generator": "search", "gsrnamespace": 6, "gsrsearch": search + " filetype:bitmap", "gsrlimit": 30,
          "prop": "imageinfo", "iiprop": "url|size|mime|extmetadata", "iiurlwidth": 2000, "format": "json"})
    try: pages = json.loads(get(api)).get("query", {}).get("pages", {})
    except Exception as e: print("api error", e); continue
    best = None; used = (json.load(open('backgrounds/photo_sources.json')).get(slug + '.jpg', {}).get('title') if os.environ.get('REPLACE') == '1' and os.path.exists('backgrounds/photo_sources.json') else None)
    for p in pages.values():
        ii = (p.get("imageinfo") or [{}])[0]; md = ii.get("extmetadata", {}); lic = (md.get("LicenseShortName", {}).get("value", "") + " " + md.get("UsageTerms", {}).get("value", "")).lower()
        if not ("cc0" in lic or "public domain" in lic or "pdm" in lic): continue
        if ii.get("mime") not in ("image/jpeg", "image/png") or ii.get("width", 0) < 1600 or ii.get("width", 0) < ii.get("height", 1) * 1.3: continue
        if used and p['title'] == used: continue
        title = p["title"].lower(); score = sum(w in title for w in words) + (1 if any(t in title for t in tm) else 0)
        if best is None or score > best[0]: best = (score, p, ii, md)
    if best:
        _, p, ii, md = best; os.makedirs("backgrounds/photo", exist_ok=True)
        data = get(ii["thumburl"]); open(f"backgrounds/photo/{slug}.jpg", "wb").write(data)
        src = json.load(open("backgrounds/photo_sources.json")) if os.path.exists("backgrounds/photo_sources.json") else {}
        src[slug + ".jpg"] = {"query": q, "title": p["title"], "author": re.sub("<[^>]+>", "", md.get("Artist", {}).get("value", "")), "license": md.get("LicenseShortName", {}).get("value", ""), "page": ii.get("descriptionurl", "")}
        json.dump(src, open("backgrounds/photo_sources.json", "w"), indent=1); print("saved", slug, "<-", p["title"], src[slug + ".jpg"]["license"]); sys.exit(0)
print("no public-domain landscape photo found for:", q); sys.exit(2)

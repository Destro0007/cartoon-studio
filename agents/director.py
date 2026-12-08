"""Director agent: brief JSON -> shot list JSON using GitHub Models (free, GITHUB_TOKEN with models:read).
Falls back to a rule-based shot list if the model call fails. Usage: director.py briefs/x.json"""
import json, os, sys, urllib.request
src = sys.argv[1]; brief = json.load(open(src))
rules = open("STUDIO_STANDARDS.md").read()[:3000] if os.path.exists("STUDIO_STANDARDS.md") else ""
prompt = ("You are the Director of an anime studio. From the brief make a shot list as JSON only: "
  '{"shots":[{"n":1,"characters":["name"],"action":"","camera":"","background":"","dialogue":"","seconds":4}]}. '
  "Use only the given characters. Keep each shot under 8 seconds. Studio rules:\n" + rules + "\nBRIEF:\n" + brief.get("raw", json.dumps(brief)))
ENDPOINTS = [("https://models.github.ai/inference/chat/completions", "openai/gpt-4.1-mini"), ("https://models.inference.ai.azure.com/chat/completions", "gpt-4o-mini")]
def ask():
    last = None
    for url, model in ENDPOINTS:
        try:
            return ask1(url, model)
        except Exception as e:
            print("endpoint failed:", url, e); last = e
    raise last
def ask1(url, model):
    req = urllib.request.Request(url,
        data=json.dumps({"model": model, "messages": [{"role": "user", "content": prompt}]}).encode(),
        headers={"Authorization": "Bearer " + os.environ["GITHUB_TOKEN"], "Content-Type": "application/json", "Accept": "application/vnd.github+json"})
    resp = urllib.request.urlopen(req, timeout=90); body = resp.read()
    print("http", resp.status, "body:", body[:300])
    raw = json.loads(body)["choices"][0]["message"]["content"] or ""
    print("model reply:", raw[:300].replace("\n", " "))
    a, b = raw.find("{"), raw.rfind("}")
    return json.loads(raw[a:b + 1])
try:
    out = ask(); out["by"] = "github-models"
except Exception as e:
    print("model failed:", e)
    sys.path.insert(0, os.path.dirname(__file__)); from rules_director import plan
    out = {"by": "rules", "shots": plan(brief)}
    if not out["shots"]: out["shots"] = [{"n": 1, "characters": [c["name"] for c in brief.get("characters", [])][:2], "action": brief.get("story", ""), "camera": brief.get("camera", ""), "background": brief.get("background", ""), "dialogue": "", "seconds": 4}]
dst = src.replace("briefs/", "episodes/").replace(".json", ".shots.json")
os.makedirs(os.path.dirname(dst), exist_ok=True); json.dump(out, open(dst, "w"), indent=1); print("wrote", dst, len(out.get("shots", [])), "shots via", out["by"])

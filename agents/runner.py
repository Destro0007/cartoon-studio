"""Job runner: claims queued jobs in dependency order, runs the real handlers, QC is a separate agent identity.
usage: runner.py episodes/x.queue.json episodes/x.approved.json   -> episodes/x/<job>.json + episodes/x/report.json
Jobs without real code are marked STUB (completed, flagged) so the chain continues and QC reports them honestly."""
import json, sys, os, re, glob
sys.path.insert(0, os.path.dirname(__file__))
from contract import move, result, ticks
qf, sf = sys.argv[1], sys.argv[2]
Q = json.load(open(qf)); shots = {("SH%03d" % s["n"]): s for s in json.load(open(sf))["shots"]}
name = os.path.basename(qf).split(".")[0]; out = f"episodes/{name}"; os.makedirs(out, exist_ok=True)
jobs = {j["task_id"]: j for j in Q["jobs"]}; deps = {}
for a, b in Q["dependencies"]: deps.setdefault(b, []).append(a)
bgs = []
if os.path.exists("backgrounds/index.json"): bgs = [b["name"] for b in json.load(open("backgrounds/index.json"))["backgrounds"]]
WORDS = lambda t: set(re.findall(r"[a-z]+", t.lower()))

def h_scenes(j, s): return {"action": s["action"], "characters": s["characters"], "seconds": s["seconds"], "ticks": ticks(s["seconds"])}, 0.9
def h_camera(j, s):
    c = s.get("camera", "").lower(); mv = "push" if ("push" in c or "dolly" in c or "zoom" in c) else "drift" if ("drift" in c or "slow" in c and "pan" not in c) else "truck"
    d = s["seconds"]; return {"move": mv, "multiplane": True, "start": 0, "end": ticks(d), "ease": "inout", "travel": 0.045 if mv == "truck" else 0.012, "zoom": 0.06 if mv == "push" else 0.0, "note": s.get("camera", "")}, 0.7
def h_bg(j, s):
    w = WORDS(s.get("background", "")); best, sc = None, 0
    for b in bgs:
        n = len(w & WORDS(b.replace("_", " "))) + (0.1 if b.startswith("real_") else 0)
        if n > sc: best, sc = b, n
    return {"requested": s.get("background", ""), "matched": best, "match_score": round(sc, 2), "dir": f"backgrounds/out/{best}" if best else None}, 0.8 if best and sc >= 1 else 0.3
def h_body(j, s):
    t = " ".join([s.get("action", "")]).lower(); walk = any(k in t for k in ("walk", "run", "enter", "approach", "leave", "chase"))
    return {"per_character": {c: ("walk" if walk else "idle_breathe") for c in s["characters"]}}, 0.6
def h_voice(j, s):
    f = f"{out}/audio/{j['shot_id']}.json"
    if not os.path.exists(f): return {"audio": None, "note": "no audio file (voice.py has not run)"}, 0.3
    m = json.load(open(f)); return {"audio": f"episodes/{name}/audio/{j['shot_id']}.mp3", "duration": m["duration"], "speaker": m["speaker"], "voice": m["voice"], "engine": m["engine"],
        "needs_seconds": round(m["duration"] + 0.5, 1) if m["duration"] + 0.3 > s["seconds"] else None}, 0.8 if m["engine"] == "edge-tts" else 0.5
def h_lipsync(j, s):
    f = f"{out}/audio/{j['shot_id']}.cues.json"
    if not os.path.exists(f): return {"cues": None}, 0.3
    c = json.load(open(f)).get("mouthCues", []); return {"cues": f"episodes/{name}/audio/{j['shot_id']}.cues.json", "count": len(c)}, 0.85 if c else 0.3
def h_render(j, s, done):
    return {"shot": j["shot_id"], "seconds": s["seconds"], "ticks": ticks(s["seconds"]), "fps": 25, "frames": int(round(s["seconds"] * 25)),
            "needs": ["background layers", "camera keys", "body motion"], "video": None, "note": "manifest only: video render step not built yet"}, 0.5
H = {("voice", "phoneme_align"): h_voice, ("lipsync", "visemes"): h_lipsync, ("story", "scenes"): h_scenes, ("camera", "movement"): h_camera, ("background", "shot_layout"): h_bg, ("body", "locomotion"): h_body}

def h_qc(j, s, done):
    iss = []; sid = j["shot_id"]
    for k, r in done.items():
        if r["shot"] != sid or r["role"] == "technical": continue
        if r["stub"]: iss.append({"severity": "note", "evidence": f"{k} is a stub (no real code yet)"})
        elif r["confidence"] < 0.5: iss.append({"severity": "major", "evidence": f"{k} confidence {r['confidence']}"})
    cam = [r for r in done.values() if r["shot"] == sid and r["dept"] == "camera"]
    for r in cam:
        if r["out"].get("end") != ticks(s["seconds"]): iss.append({"severity": "blocker", "evidence": "camera length != shot length"})
    bg = [r for r in done.values() if r["shot"] == sid and r["dept"] == "background"]
    for r in bg:
        if not r["out"].get("matched"): iss.append({"severity": "major", "evidence": "no background matched: " + r["out"].get("requested", "")})
    if s["seconds"] < 1 or s["seconds"] > 30: iss.append({"severity": "blocker", "evidence": "shot length out of range"})
    ok = not any(i["severity"] in ("blocker", "major") for i in iss)
    return {"issues": iss, "passed": ok, "qc_agent": "qc-agent-1", "author_agents": "worker-agent"}, 0.9 if ok else 0.4

done, order, left = {}, [], set(jobs)
while left:
    ready = [t for t in sorted(left) if all(d in done for d in deps.get(t, []))]
    if not ready: print("dependency deadlock", sorted(left)); break
    for t in ready:
        j = jobs[t]; s = shots[j["shot_id"]]; move(j, "CLAIMED"); move(j, "RUNNING")
        if any(done[d]["state"] == "REJECTED" for d in deps.get(t, [])):
            move(j, "REJECTED", "blocked: upstream QC rejected"); done[t] = {"shot": j["shot_id"], "dept": j["department"], "role": j["role"], "stub": False, "confidence": 0, "out": {"blocked": True}, "state": "REJECTED"}
            json.dump({"job": j, "result": result(t, "blocked", {"blocked": True})}, open(f"{out}/{t}.json", "w"), indent=1); left.discard(t); continue
        key = (j["department"], j["role"]); stub = key not in H and j["department"] not in ("qc", "render")
        if j["department"] == "qc": o, c = h_qc(j, s, done)
        elif j["department"] == "render": o, c = h_render(j, s, done)
        elif stub: o, c = {"stub": True, "note": "no real implementation yet"}, 0.3
        else: o, c = H[key](j, s)
        move(j, "SUBMITTED"); move(j, "AUTOMATIC_QA")
        if j["department"] == "qc" and not o["passed"]: move(j, "REJECTED", "qc found problems")
        else: move(j, "APPROVED", "auto")
        r = result(t, "completed" if j["state"] == "APPROVED" else "needs_review", o, confidence=c, assumptions=["rule-based, no model"] if not stub else ["stub"])
        json.dump({"job": j, "result": r}, open(f"{out}/{t}.json", "w"), indent=1)
        done[t] = {"shot": j["shot_id"], "dept": j["department"], "role": j["role"], "stub": stub, "confidence": c, "out": o, "state": j["state"]}
        left.discard(t)
need = sorted({d['out']['requested'] for d in done.values() if d['dept'] == 'background' and not d['out'].get('matched') and d['out'].get('requested')})
json.dump(need, open(f'{out}/needs_backgrounds.json', 'w'))
rep = {"episode": name, "jobs": len(done), "approved": sum(d["state"] == "APPROVED" for d in done.values()), "rejected": [k for k, d in done.items() if d["state"] == "REJECTED"],
       "stubs": sorted(k for k, d in done.items() if d["stub"]), "real_done": sorted(k for k, d in done.items() if not d["stub"])}
json.dump(rep, open(f"{out}/report.json", "w"), indent=1); print(json.dumps({k: (v if not isinstance(v, list) else len(v)) for k, v in rep.items()}))

"""Studio Orchestrator: shots file -> job queue + dependency graph (spec v3 s1A, s19, s30). usage: orchestrator.py episodes/x.shots.json"""
import json, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from contract import task, move
from departments import is_real
src = sys.argv[1]; name = os.path.basename(src).split(".")[0]; shots = json.load(open(src))["shots"]
jobs, deps = [], []
def add(shot, dept, div, obj, after=()):
    t = task(name, shot, dept, div, obj, locked=["fps=25","timebase=48000"]); t["real"] = is_real(dept, div)
    move(t, "VALIDATED"); move(t, "QUEUED"); jobs.append(t)
    for a in after: deps.append([a, t["task_id"]])
    return t["task_id"]
for s in shots:
    sid = "SH%03d" % s["n"]
    sc = add(sid, "story", "scenes", "Scene contract: " + s.get("action", ""))
    sb = add(sid, "storyboard", "staging", "Blocking for " + ", ".join(s.get("characters", [])), [sc])
    vo = add(sid, "voice", "phoneme_align", "Phoneme timing for dialogue", [sc]) if s.get("dialogue") else None
    ls = add(sid, "lipsync", "visemes", "Mouth cues", [vo]) if vo else None
    bd = add(sid, "body", "locomotion", "Body motion", [sb])
    cm = add(sid, "camera", "movement", "Camera: " + s.get("camera", ""), [sb])
    bg = add(sid, "background", "shot_layout", "Layout: " + s.get("background", ""), [sb])
    qc = add(sid, "qc", "technical", "Independent QC (frame rate, sync, flicker)", [x for x in (ls, bd, cm, bg) if x])
    add(sid, "render", "proxy", "Proxy render", [qc])
os.makedirs("episodes", exist_ok=True)
json.dump({"jobs": jobs, "dependencies": deps}, open(f"episodes/{name}.queue.json", "w"), indent=1)
print(len(jobs), "jobs,", len(deps), "dependencies;", sum(j["real"] for j in jobs), "backed by real code")

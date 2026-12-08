"""episodes/<name>.approved.json + episodes/<name>/*.json (runner output) -> episodes/<name>.play.json + episodes/index.json"""
import json, glob, os, sys
eps = []
for f in sorted(glob.glob("episodes/*.approved.json")):
    n = os.path.basename(f).split(".")[0]; d = json.load(open(f)); shots = []
    for s in d["shots"]:
        sid = "SH%03d" % s["n"]; g = lambda k: (json.load(open(f"episodes/{n}/{sid}-{k}.json"))["result"]["result"] if os.path.exists(f"episodes/{n}/{sid}-{k}.json") else {})
        body = g("body-locomotion").get("per_character", {})
        shots.append({"n": s["n"], "seconds": s["seconds"], "action": s["action"], "dialogue": s.get("dialogue", ""), "camera": g("camera-movement"),
                      "background": g("background-shot_layout"), "characters": [{"name": c, "mode": body.get(c, "idle_breathe")} for c in s["characters"]]})
    json.dump({"episode": n, "shots": shots}, open(f"episodes/{n}.play.json", "w"), indent=1); eps.append({"name": n, "play": f"episodes/{n}.play.json"})
json.dump({"episodes": eps}, open("episodes/index.json", "w"), indent=1); print(len(eps), "episodes")

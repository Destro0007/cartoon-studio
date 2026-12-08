"""episodes/<name>.approved.json + episodes/<name>/*.json (runner output) -> episodes/<name>.play.json + episodes/index.json"""
import json, glob, os, sys
eps = []
for f in sorted(glob.glob("episodes/*.approved.json")):
    n = os.path.basename(f).split(".")[0]; d = json.load(open(f)); shots = []
    for s in d["shots"]:
        sid = "SH%03d" % s["n"]; g = lambda k: (json.load(open(f"episodes/{n}/{sid}-{k}.json"))["result"]["result"] if os.path.exists(f"episodes/{n}/{sid}-{k}.json") else {})
        body = g("body-locomotion").get("per_character", {})
        vo = g("voice-phoneme_align"); audio = None
        if vo.get("audio") and os.path.exists(vo["audio"]):
            cf = f"episodes/{n}/audio/{sid}.cues.json"; cues = [[c["start"], c["end"], c["value"]] for c in json.load(open(cf)).get("mouthCues", [])] if os.path.exists(cf) else []
            audio = {"file": vo["audio"], "cues": cues, "speaker": vo.get("speaker"), "duration": vo.get("duration")}
        secs = max(s["seconds"], vo.get("needs_seconds") or 0)
        shots.append({"n": s["n"], "seconds": secs, "audio": audio, "action": s["action"], "dialogue": s.get("dialogue", ""), "camera": g("camera-movement"),
                      "background": g("background-shot_layout"), "characters": [{"name": c, "mode": body.get(c, "idle_breathe")} for c in s["characters"]]})
    json.dump({"episode": n, "shots": shots}, open(f"episodes/{n}.play.json", "w"), indent=1); eps.append({"name": n, "play": f"episodes/{n}.play.json"})
json.dump({"episodes": eps}, open("episodes/index.json", "w"), indent=1); print(len(eps), "episodes")

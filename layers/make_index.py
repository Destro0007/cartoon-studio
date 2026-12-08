"""Write layers/index.json: the list of finished characters for the app (name, optional voice line)."""
import json, os
out = []
for n in sorted(os.listdir("layers/out")) if os.path.isdir("layers/out") else []:
    d = f"layers/out/{n}"
    if not os.path.exists(d + "/layers.json"): continue
    e = {"name": n, "talk": None}
    if os.path.exists(f"{d}/{n}.cues.json") and os.path.exists(f"{d}/{n}_voice.wav"):
        e["talk"] = {"label": "Voice line", "cues": f"{d}/{n}.cues.json", "audio": f"{d}/{n}_voice.wav"}
    out.append(e)
json.dump(out, open("layers/index.json", "w"), indent=1); print(len(out), "characters")

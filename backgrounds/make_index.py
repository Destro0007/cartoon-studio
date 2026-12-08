import json, os, glob
items = [{"name": os.path.basename(os.path.dirname(f)), "dir": "backgrounds/out/" + os.path.basename(os.path.dirname(f))} for f in sorted(glob.glob("backgrounds/out/*/layers.json"))]
json.dump({"backgrounds": items}, open("backgrounds/index.json", "w"), indent=1); print(len(items), "backgrounds")

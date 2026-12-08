"""Turnaround views from one front image via Pollinations image-edit (kontext). usage: turn.py mark_aryan -> chardocs/turn/<name>_{back,side}.png"""
import sys, io, time, urllib.parse, requests, os
from PIL import Image
name = sys.argv[1]; os.makedirs("chardocs/turn", exist_ok=True)
ref = f"https://raw.githubusercontent.com/Destro0007/cartoon-studio/master/layers/in/{name}.png"
VIEWS = {"back": "the same character seen from directly behind, back view, full body, same outfit, same hair, standing straight, plain white background",
         "side": "the same character in full side profile view facing left, full body, same outfit, same hair, standing straight, plain white background"}
for v, p in VIEWS.items():
    url = "https://image.pollinations.ai/prompt/" + urllib.parse.quote(p)
    prm = {"model": "kontext", "image": ref, "width": 832, "height": 1344, "seed": "5", "nologo": "true"}
    for i in range(5):
        try:
            r = requests.get(url, params=prm, timeout=240); ct = r.headers.get("content-type", ""); print(v, i, r.status_code, ct, len(r.content))
            if r.status_code == 200 and ct.startswith("image") and len(r.content) > 20000:
                Image.open(io.BytesIO(r.content)).convert("RGB").save(f"chardocs/turn/{name}_{v}.png"); break
        except Exception as e: print("err", repr(e)[:160])
        time.sleep(15)

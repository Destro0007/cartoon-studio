"""Prompt -> character image (free, no key) via Pollinations legacy endpoint. usage: python layers/gen.py <name> "<prompt>" [seed]"""
import sys, time, urllib.parse, requests, os
name, prompt = sys.argv[1], sys.argv[2]; seed = sys.argv[3] if len(sys.argv) > 3 else "7"
full = (prompt + ", full body, front view, standing straight, arms relaxed, plain white background, solo, one character, "
        "anime style, clean lineart, flat colors, character design sheet pose, high detail, masterpiece")
url = "https://image.pollinations.ai/prompt/" + urllib.parse.quote(full)
params = {"width": 832, "height": 1344, "model": "flux", "seed": seed, "nologo": "true", "enhance": "false"}
os.makedirs("layers/in", exist_ok=True); out = f"layers/in/{name}.png"
for i in range(8):
    try:
        r = requests.get(url, params=params, timeout=180)
        print("try", i, r.status_code, r.headers.get("content-type"), len(r.content))
        if r.status_code == 200 and r.headers.get("content-type", "").startswith("image") and len(r.content) > 20000:
            from PIL import Image; import io
            im = Image.open(io.BytesIO(r.content)).convert("RGB"); im.save(out); print("saved", out, im.size); sys.exit(0)
    except Exception as e: print("err", repr(e)[:200])
    time.sleep(20)
sys.exit("generation failed")

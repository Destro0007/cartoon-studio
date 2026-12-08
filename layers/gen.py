"""Prompt -> character image (free, no key) via Pollinations legacy endpoint. usage: python layers/gen.py <name> "<prompt>" [seed]"""
import sys, time, urllib.parse, requests, os
name, prompt = sys.argv[1], sys.argv[2]; seed = sys.argv[3] if len(sys.argv) > 3 else "7"
full = (prompt + ", full body, symmetrical front view, A-pose, arms hanging straight down away from the body, hands open and visible, feet shoulder width apart, pure flat white background, no shadow, no floor, solo, one character, "
        "anime style, clean lineart, flat colors, centered with wide empty margins on all sides, feet fully visible, 2d anime illustration, high detail, masterpiece")
url = "https://image.pollinations.ai/prompt/" + urllib.parse.quote(full)
params = {"width": 832, "height": 1344, "model": "flux", "seed": seed, "nologo": "true", "enhance": "false", "negative": "hands in pockets, crossed arms, leaning, contrapposto, shadow, gradient background, floor, grey bars, panels, frame, border, text, watermark, multiple people, cropped feet, realistic photo"}
os.makedirs("layers/in", exist_ok=True); out = f"layers/in/{name}.png"
for i in range(8):
    try:
        r = requests.get(url, params=params, timeout=180)
        print("try", i, r.status_code, r.headers.get("content-type"), len(r.content))
        if r.status_code == 200 and r.headers.get("content-type", "").startswith("image") and len(r.content) > 20000:
            from PIL import Image, ImageDraw; import io
            im = Image.open(io.BytesIO(r.content)).convert("RGB"); w, h = im.size
            bg = im.getpixel((w // 2 + 40, h - 6)) if False else (255, 255, 255)
            ImageDraw.Draw(im).rectangle((w - 190, h - 38, w, h), fill=bg)  # cover free-tier watermark
            im.save(out); print("saved", out, im.size); sys.exit(0)
    except Exception as e: print("err", repr(e)[:200])
    time.sleep(20)
sys.exit("generation failed")

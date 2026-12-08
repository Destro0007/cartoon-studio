"""Model sheet: figure with head-unit proportion grid, height in heads, palette chips, role line. usage: modelsheet.py layers/in/mark_x.png"""
import sys, os, json, numpy as np, cv2
from PIL import Image, ImageDraw
ROLE = {"aryan": "Lead, 17. Calm, red scarf. Carries the mark.", "raghav": "Rival, 18. Sharp, confident.", "dev": "Friend, 17. Easygoing, glasses.", "kabir": "Ally, 18. Tall, athletic, serious.", "grandmaster": "Elder master. Calm, wise, barefoot."}
src = sys.argv[1]; name = os.path.basename(src).rsplit(".", 1)[0]; key = name.replace("mark_", "")
im = cv2.imread(src); h, w = im.shape[:2]
side = np.concatenate([im[:, :14], im[:, -14:]], 1).astype(np.float32); rowbg = np.median(side, 1)
fg = (np.linalg.norm(im.astype(np.float32) - rowbg[:, None, :], axis=2) > 34).astype(np.uint8); fg[h - 40:, w - 195:] = 0
fg = cv2.morphologyEx(cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(fg)
if n > 1: fg = (lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
ys, xs = np.where(fg > 0); y0, y1 = ys.min(), ys.max(); H = y1 - y0
hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV); sk = (hsv[..., 0] >= 3) & (hsv[..., 0] <= 25) & (hsv[..., 1] >= 40) & (hsv[..., 1] <= 190) & (hsv[..., 2] >= 70) & (fg > 0)
band = sk[y0:int(y0 + .26 * H)]; rows = np.where(band.sum(1) > 6)[0]
chin = y0 + (rows.max() if len(rows) else int(.14 * H)); head = max(10, chin - y0); heads = H / head
fig = Image.open(src).convert("RGB"); fm = Image.fromarray(fg * 255); wb = Image.new("RGB", fig.size, "white"); wb.paste(fig, mask=fm)
x0, x1 = xs.min(), xs.max(); fig = wb.crop((x0, y0, x1, y1)); sc = 700 / H; fig = fig.resize((int(fig.width * sc), 700))
S = Image.new("RGB", (fig.width + 420, 780), "white"); S.paste(fig, (200, 40)); d = ImageDraw.Draw(S)
d.text((20, 10), key.upper() + "  -  model sheet (front)", fill=(20, 20, 20)); d.text((20, 24), ROLE.get(key, ""), fill=(80, 80, 80))
hp = 700 / 8.0; k = 0
while k <= 8: d.line((190, 40 + k * hp, 200 + fig.width + 10, 40 + k * hp), fill=(210, 60, 60)); d.text((150, 34 + k * hp), str(k), fill=(210, 60, 60)); k += 1
d.text((20, 750), "ruler: eighths of total height (not head units: proportions are not measured yet)", fill=(90, 90, 90))
pj = f"chardocs/out/{name}_colors.json"
if os.path.exists(pj):
    pal = json.load(open(pj))["palette"]; X = 200 + fig.width + 30
    for i, (b, v) in enumerate(pal.items()):
        d.text((X, 50 + i * 60), b, fill=(60, 60, 60))
        for j, kk in enumerate(("light", "base", "shadow")): d.rectangle((X + j * 60, 66 + i * 60, X + j * 60 + 54, 96 + i * 60), fill=v[kk], outline=(0, 0, 0))
S.save(f"chardocs/out/{name}_model.png"); print(name, "ok")

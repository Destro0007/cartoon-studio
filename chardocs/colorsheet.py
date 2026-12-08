"""Character colour reference sheet from a character image: foreground cut, per-body-band dominant colours (hair/face/top/bottom/shoes),
hex swatches, light/shadow variants. usage: colorsheet.py layers/in/mark_aryan.png -> chardocs/out/<name>_colors.png + .json"""
import sys, os, json, numpy as np, cv2
from PIL import Image, ImageDraw
src = sys.argv[1]; name = os.path.basename(src).rsplit(".", 1)[0]; os.makedirs("chardocs/out", exist_ok=True)
im = cv2.imread(src); h, w = im.shape[:2]
# foreground: per-row background colour (gradient/floor safe) from the 14px edge strips; watermark block masked out
side = np.concatenate([im[:, :14], im[:, -14:]], 1).astype(np.float32); rowbg = np.median(side, 1)       # h x 3
d = np.linalg.norm(im.astype(np.float32) - rowbg[:, None, :], axis=2); fg = (d > 34).astype(np.uint8)
fg[h - 40:, w - 195:] = 0
fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)); fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
n, lab, st, _ = cv2.connectedComponentsWithStats(fg)
if n > 1: fg = (lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
ys, xs = np.where(fg > 0); y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max(); H = y1 - y0
BANDS = {"hair": (0.00, 0.10), "face": (0.10, 0.20), "top": (0.25, 0.48), "bottom": (0.52, 0.80), "shoes": (0.90, 1.00)}
def dom(mask_img, k=3, dark=False):
    px = mask_img.reshape(-1, 3).astype(np.float32)
    if len(px) < k * 20: return None
    _, lb, c = cv2.kmeans(px, k, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1.0), 3, cv2.KMEANS_PP_CENTERS)
    cnt = np.bincount(lb.ravel(), minlength=k)
    if dark:   # hair: darkest cluster that holds at least 15% of the pixels (skips wall/shadow bleed)
        ok = [i for i in range(k) if cnt[i] >= .15 * cnt.sum()] or list(range(k)); return c[min(ok, key=lambda i: float(c[i].sum()))]
    return c[np.argmax(cnt)]
out = {}
for b, (a, z) in BANDS.items():
    ya, yz = int(y0 + a * H), int(y0 + z * H); m = fg[ya:yz] > 0; reg = im[ya:yz][m]
    if b == "face":   # skin: pick the dominant colour inside the central columns only
        hsv_i = cv2.cvtColor(im, cv2.COLOR_BGR2HSV); sk = (hsv_i[..., 0] >= 3) & (hsv_i[..., 0] <= 25) & (hsv_i[..., 1] >= 40) & (hsv_i[..., 1] <= 190) & (hsv_i[..., 2] >= 70)
        reg = im[(sk & (fg > 0))[:, :]][:0]; ya2, yz2 = int(y0 + .08 * H), int(y0 + .24 * H); m2 = (sk & (fg > 0))[ya2:yz2]; reg = im[ya2:yz2][m2]
    c = dom(reg.reshape(-1, 1, 3), 4 if b == 'hair' else 3, b == 'hair') if len(reg) else None
    if c is None: continue
    base = np.clip(c, 0, 255); hsv = cv2.cvtColor(base.reshape(1, 1, 3).astype(np.uint8), cv2.COLOR_BGR2HSV).astype(np.float32)[0, 0]
    sh = hsv.copy(); sh[2] *= .62; sh[0] = (sh[0] - 4) % 180; sh[1] = min(255, sh[1] * 1.12)       # shadow: darker, slightly cooler, richer
    hl = hsv.copy(); hl[2] = min(255, hl[2] * 1.22 + 10); hl[1] *= .88                              # light: brighter, softer
    f = lambda v: "#%02x%02x%02x" % tuple(int(x) for x in cv2.cvtColor(v.reshape(1, 1, 3).astype(np.uint8), cv2.COLOR_HSV2RGB)[0, 0])
    out[b] = {"base": f(hsv), "shadow": f(sh), "light": f(hl)}
json.dump({"name": name, "palette": out}, open(f"chardocs/out/{name}_colors.json", "w"), indent=1)
# sheet: figure on the left, swatch rows on the right
fig = Image.open(src).convert("RGB"); fm = Image.fromarray((fg * 255).astype('uint8')); wb = Image.new('RGB', fig.size, 'white'); wb.paste(fig, mask=fm); fig = wb.crop((x0, y0, x1, y1)); fig = fig.resize((int(fig.width * 560 / fig.height), 560))
S = Image.new("RGB", (fig.width + 520, 600), "white"); S.paste(fig, (20, 20)); dr = ImageDraw.Draw(S); X = fig.width + 50
dr.text((X, 12), name.replace("mark_", "").upper() + " - colour reference", fill=(20, 20, 20))
for i, (b, v) in enumerate(out.items()):
    y = 50 + i * 100; dr.text((X, y), b, fill=(60, 60, 60))
    for j, k in enumerate(("light", "base", "shadow")):
        dr.rectangle((X + j * 150, y + 18, X + j * 150 + 140, y + 70), fill=v[k], outline=(0, 0, 0)); dr.text((X + j * 150 + 4, y + 74), k + " " + v[k], fill=(60, 60, 60))
S.save(f"chardocs/out/{name}_colors.png"); print(name, {k: v["base"] for k, v in out.items()})

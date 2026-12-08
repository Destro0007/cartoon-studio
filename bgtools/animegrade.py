"""Photo -> painted anime-style background (studio method: grade away photo palette, haze by depth, bloom, edge light). CPU only.
usage: animegrade.py photo.jpg out.png [width]. Writes out.png and out_compare.jpg."""
import sys, numpy as np, cv2
from PIL import Image
src, dst = sys.argv[1], sys.argv[2]; Wt = int(sys.argv[3]) if len(sys.argv) > 3 else 1600
im = cv2.cvtColor(cv2.imread(src), cv2.COLOR_BGR2RGB); h, w = im.shape[:2]
im = cv2.resize(im, (Wt, int(h * Wt / w)), interpolation=cv2.INTER_AREA); H, W = im.shape[:2]
from transformers import pipeline
d = np.array(pipeline("depth-estimation", model="depth-anything/Depth-Anything-V2-Small-hf", device=-1)(Image.fromarray(im))["depth"], np.float32)
d = cv2.resize(d, (W, H)); d = (d - d.min()) / (d.max() - d.min() + 1e-6); d = cv2.GaussianBlur(d, (0, 0), 3)   # 1 = near
f = im.astype(np.float32) / 255
# 1 painterly flattening, keep structure
sm = f.copy()
for _ in range(2): sm = cv2.bilateralFilter(sm, 9, 0.12, 9)
f = 0.35 * f + 0.65 * sm
L = (0.299 * f[..., 0] + 0.587 * f[..., 1] + 0.114 * f[..., 2])[..., None]
# 2 colour grade: blue/cyan shadows, warm highlights
ws, wh = (1 - L) ** 2, L ** 2
f = f + ws * np.array([-0.05, 0.02, 0.11]) + wh * np.array([0.07, 0.035, -0.05])
f = np.clip(f, 0, 1).astype(np.float32)
hsv = cv2.cvtColor(f, cv2.COLOR_RGB2HSV); hsv[..., 1] = np.clip(hsv[..., 1] * 1.28, 0, 1); f = cv2.cvtColor(hsv, cv2.COLOR_HSV2RGB).astype(np.float32)
f = np.clip(f, 0, 1); f = f * f * (3 - 2 * f) * 0.6 + f * 0.4          # S-curve
Lc = (0.299 * f[..., 0] + 0.587 * f[..., 1] + 0.114 * f[..., 2])[..., None]
lift = np.clip(1 - Lc / 0.35, 0, 1) ** 1.5
f = f * (1 - 0.35 * lift) + 0.35 * lift * np.array([0.13, 0.17, 0.30], np.float32) * (0.6 + 0.8 * Lc / 0.35)
f = f.astype(np.float32)
# 3 sky mask (far + upper) and atmospheric haze driven by depth
sky = ((d < 0.10) & (np.arange(H)[:, None] < H * 0.62)).astype(np.float32); sky = cv2.GaussianBlur(sky, (0, 0), 4)[..., None]
hz_zone = sky[int(H * 0.25):int(H * 0.6)] > 0.5
hc = f[int(H * 0.25):int(H * 0.6)][hz_zone[..., 0]].mean(0) if hz_zone.any() else np.array([0.8, 0.6, 0.5], np.float32)
haze = np.clip(hc * 0.85 + 0.15 * np.array([1.0, 0.72, 0.45]), 0, 1).astype(np.float32)
lum0 = (0.299 * f[..., 0] + 0.587 * f[..., 1] + 0.114 * f[..., 2])
protect = np.clip((lum0 - 0.10) / 0.30, 0, 1)[..., None]   # dark foreground silhouettes stay dark; depth model can misjudge them
a = (0.45 * (1 - d) ** 2.0)[..., None] * (1 - sky) * protect
a = cv2.GaussianBlur(a.astype(np.float32), (0, 0), W / 60)[..., None]
f = f * (1 - a) + haze * a
# 4 bloom + edge light along sky/building boundary
lum = (0.299 * f[..., 0] + 0.587 * f[..., 1] + 0.114 * f[..., 2])
bloom = cv2.GaussianBlur(np.clip(lum - 0.62, 0, 1)[..., None] * f, (0, 0), W / 45)
f = 1 - (1 - f) * (1 - 0.7 * bloom)
sk = (sky[..., 0] > 0.5).astype(np.uint8); edge = cv2.dilate(sk, np.ones((9, 9))) - cv2.erode(sk, np.ones((9, 9))); edge = cv2.GaussianBlur(edge.astype(np.float32), (0, 0), 5)[..., None]
f = f + edge * 0.22 * np.array([1.0, 0.78, 0.55]) * (1 - sky)
# 5 soft vignette
yy, xx = np.mgrid[0:H, 0:W]; v = 1 - 0.22 * (((xx - W / 2) / (W / 2)) ** 2 + ((yy - H / 2) / (H / 2)) ** 2) / 2
f = np.clip(f * v[..., None], 0, 1)
out = (f * 255).astype(np.uint8); Image.fromarray(out).save(dst)
cmp = np.hstack([cv2.resize(im, (W // 2, H // 2)), cv2.resize(out, (W // 2, H // 2))]); Image.fromarray(cmp).save(dst.replace(".png", "_compare.jpg"), quality=88)
print("graded", W, H, "sky%", float(sky.mean()))

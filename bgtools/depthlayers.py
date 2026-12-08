"""Background -> depth layers for 2.5D parallax (Depth Anything V2 Small, CPU). usage: depthlayers.py in.png outdir [nlayers]
Outputs: layer_0..N-1.png (0 = farthest, opaque), depth.png, layers.json, preview.mp4 (camera truck test)."""
import sys, os, json, subprocess
import numpy as np, cv2
from PIL import Image
src, out = sys.argv[1], sys.argv[2]; N = int(sys.argv[3]) if len(sys.argv) > 3 else 5
os.makedirs(out, exist_ok=True)
img = cv2.cvtColor(cv2.imread(src), cv2.COLOR_BGR2RGB); H, W = img.shape[:2]
from transformers import pipeline
pipe = pipeline("depth-estimation", model="depth-anything/Depth-Anything-V2-Small-hf", device=-1)
d = np.array(pipe(Image.fromarray(img))["depth"], dtype=np.float32)
d = cv2.resize(d, (W, H), interpolation=cv2.INTER_CUBIC); d = (d - d.min()) / (d.max() - d.min() + 1e-6)  # 1 = near
d = cv2.GaussianBlur(d, (0, 0), 2)
cv2.imwrite(f"{out}/depth.png", (d * 255).astype(np.uint8))
# cluster depth values (1-D k-means) so layers follow real depth groups, not equal pixel counts
samp = d[::4, ::4].reshape(-1, 1).astype(np.float32)
_, _, cen = cv2.kmeans(samp, N, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 30, 0.001), 3, cv2.KMEANS_PP_CENTERS)
cen = np.sort(cen.ravel()); band = np.abs(d[..., None] - cen[None, None, :]).argmin(-1).astype(np.int32)
layers = []; K = 56   # camera moves only a few dozen px, so each layer needs just a thin fill ring around itself, not a full hidden area
for j in range(N):
    own = (band == j).astype(np.uint8) * 255
    if not own.any():
        Image.fromarray(np.zeros((H, W, 4), np.uint8)).save(f"{out}/layer_{j}.png"); layers.append(f"layer_{j}.png"); continue
    ring = cv2.dilate(own, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * K + 1, 2 * K + 1)))
    miss = (own == 0).astype(np.uint8) * 255   # fill every non-layer pixel from this layer's own pixels only; alpha below keeps just the K px ring
    rgb = cv2.inpaint(img, miss, 6, cv2.INPAINT_TELEA)
    ring = cv2.bitwise_and(ring, ((band >= j).astype(np.uint8) * 255))   # extend only UNDER nearer layers (hidden at rest, revealed when they move), never over farther ones
    alpha = cv2.GaussianBlur(ring, (0, 0), 1.5)
    Image.fromarray(np.dstack([rgb, alpha])).save(f"{out}/layer_{j}.png"); layers.append(f"layer_{j}.png")
fac = [round(0.15 + 0.85 * j / (N - 1), 3) for j in range(N)]  # parallax factor: far moves little, near moves most
json.dump({"w": W, "h": H, "layers": layers, "parallax": fac, "source_model": "depth-anything/Depth-Anything-V2-Small-hf"}, open(f"{out}/layers.json", "w"), indent=1)
# preview: camera trucks +-40px over 4s at 25fps
L = [np.array(Image.open(f"{out}/{n}")) for n in layers]; fr = []; sc = 1.08
back = L[0][..., :3][L[0][..., 3] > 128].mean(0).astype(np.float32) if (L[0][..., 3] > 128).any() else np.zeros(3, np.float32)
for i in range(100):
    t = np.sin(i / 100 * 2 * np.pi); canvas = np.tile(back, (H, W, 1))
    for j, a in enumerate(L):
        M = np.float32([[sc, 0, -40 * t * fac[j] + (1 - sc) * W / 2], [0, sc, (1 - sc) * H / 2]]); w = cv2.warpAffine(a, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        al = w[..., 3:4].astype(np.float32) / 255; c = w[..., :3].astype(np.float32)
        canvas = canvas * (1 - al) + c * al
    fr.append(canvas.astype(np.uint8))
p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", "25", "-i", "-", "-pix_fmt", "yuv420p", f"{out}/preview.mp4"], stdin=subprocess.PIPE)
p.stdin.write(b"".join(f.tobytes() for f in fr)); p.stdin.close(); p.wait(); print("done", N, "layers", W, "x", H)

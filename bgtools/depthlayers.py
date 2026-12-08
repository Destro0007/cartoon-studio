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
k = np.ones((3, 3), np.uint8); layers = []
for j in range(N):
    nearer = (band > j).astype(np.uint8) * 255
    nearer = cv2.dilate(nearer, np.ones((9, 9), np.uint8))
    rgb = cv2.inpaint(img, nearer, 5, cv2.INPAINT_TELEA) if nearer.any() else img.copy()  # fill what nearer layers hide
    if j == 0: alpha = np.full((H, W), 255, np.uint8)
    else:
        own = (band == j).astype(np.uint8) * 255
        farther_bleed = cv2.dilate(own, np.ones((25, 25), np.uint8)) & ((band < j).astype(np.uint8) * 255)  # extra pixels under the edge
        alpha = cv2.GaussianBlur(cv2.bitwise_or(own, farther_bleed), (0, 0), 1.2)
    Image.fromarray(np.dstack([rgb, alpha])).save(f"{out}/layer_{j}.png"); layers.append(f"layer_{j}.png")
fac = [round(0.15 + 0.85 * j / (N - 1), 3) for j in range(N)]  # parallax factor: far moves little, near moves most
json.dump({"w": W, "h": H, "layers": layers, "parallax": fac, "source_model": "depth-anything/Depth-Anything-V2-Small-hf"}, open(f"{out}/layers.json", "w"), indent=1)
# preview: camera trucks +-40px over 4s at 25fps
L = [np.array(Image.open(f"{out}/{n}")) for n in layers]; fr = []
for i in range(100):
    t = np.sin(i / 100 * 2 * np.pi); canvas = None
    for j, a in enumerate(L):
        M = np.float32([[1, 0, -40 * t * fac[j]], [0, 1, 0]]); w = cv2.warpAffine(a, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
        al = w[..., 3:4].astype(np.float32) / 255; c = w[..., :3].astype(np.float32)
        canvas = c if canvas is None else canvas * (1 - al) + c * al
    fr.append(canvas.astype(np.uint8))
p = subprocess.Popen(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", "25", "-i", "-", "-pix_fmt", "yuv420p", f"{out}/preview.mp4"], stdin=subprocess.PIPE)
p.stdin.write(b"".join(f.tobytes() for f in fr)); p.stdin.close(); p.wait(); print("done", N, "layers", W, "x", H)

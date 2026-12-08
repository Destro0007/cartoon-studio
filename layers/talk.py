"""Layers + voice -> talking MP4 (automatic lip sync).
usage: python layers/talk.py <name> <cues.json> <audio> [out.mp4]
  cues.json = Rhubarb Lip Sync output (-f json): {"mouthCues":[{"start":0,"end":.4,"value":"X"},...]}
  env TWOS=1 -> hold every pose for 2 frames (anime "on twos")
The See-through 'mouth' layer is the rest mouth (shapes X and A). The other Rhubarb shapes (B..H) are drawn by code
in the same lip colour and swapped in per cue. Body idles: breathing, head sway, blink."""
import json, math, os, sys, bisect, subprocess, numpy as np, cv2

name, cues_f, audio = sys.argv[1], sys.argv[2], sys.argv[3]
D = f"layers/out/{name}"
OUT = sys.argv[4] if len(sys.argv) > 4 else f"{D}/{name}_talk.mp4"
TWOS = os.environ.get("TWOS", "0") == "1"
meta = json.load(open(D + "/layers.json")); CW0, CH0 = meta["canvas"]
cues = json.load(open(cues_f))["mouthCues"]
starts = [c["start"] for c in cues]
dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", audio]).decode().strip())
dur = max(dur, cues[-1]["end"]) + 0.35

Ls = []
for l in meta["layers"]:
    im = cv2.imread(f"{D}/layers/{l['file']}", cv2.IMREAD_UNCHANGED)
    if im is None or im.shape[2] < 4: continue
    x0, y0, x1, y1 = l["bbox"]; full = np.zeros((CH0, CW0, 4), np.float32)
    h, w = im.shape[:2]; full[y0:y0 + h, x0:x0 + w] = im
    Ls.append({"n": l["name"], "im": full, "bb": (x0, y0, x0 + w, y0 + h)})
ux0 = min(L["bb"][0] for L in Ls); uy0 = min(L["bb"][1] for L in Ls); ux1 = max(L["bb"][2] for L in Ls); uy1 = max(L["bb"][3] for L in Ls)
m = 30; cx0, cy0, cx1, cy1 = max(0, ux0 - m), max(0, uy0 - m), min(CW0, ux1 + m), min(CH0, uy1 + m)
for L in Ls:
    L["im"] = L["im"][cy0:cy1, cx0:cx1]; b = L["bb"]; L["bb"] = (b[0] - cx0, b[1] - cy0, b[2] - cx0, b[3] - cy0)
H, W = Ls[0]["im"].shape[:2]; FH = uy1 - uy0; FX = (ux0 + ux1) / 2 - cx0; top = uy0 - cy0
def pm(a): return np.dstack([a[..., :3] * a[..., 3:] / 255., a[..., 3] / 255.]).astype(np.float32)
get = lambda *ns: [L for L in Ls if L["n"] in ns]

# ---- same two layer-gap fixes as walk.py (grey sleeve patch, V-neck notch) ----
tw = get("topwear"); hw = get("handwear"); nk = get("neck")
if tw and hw:
    a = tw[0]["im"]; msk = a[..., 3] > 200
    if msk.any():
        mean = a[..., :3][msk].mean(0); h = hw[0]["im"]; bgr = h[..., :3]; mx = bgr.max(2); mn = bgr.min(2); sat = (mx - mn) / (mx + 1)
        bad = (h[..., 3] > 20) & (sat < 0.12) & (mx < 232); bgr[bad] = bgr[bad] * 0.25 + mean * 0.75
if tw and nk:
    al = (tw[0]["im"][..., 3] > 30).astype(np.uint8); b = tw[0]["bb"]; k = max(15, int((b[2] - b[0]) * .35)) | 1
    cl = cv2.morphologyEx(al, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
    gap = (cl > 0) & (al == 0); gap[: int(b[1])] = False; gap[int(b[1] + .35 * (b[3] - b[1])):] = False
    n = nk[0]["im"]; nm = n[..., 3] > 200
    if nm.any():
        skin = n[..., :3][nm][-max(50, nm.sum() // 4):].mean(0) * 0.97
        fill = np.zeros_like(tw[0]["im"]); fill[..., :3] = skin; fill[..., 3] = cv2.GaussianBlur(gap.astype(np.float32), (0, 0), 1.5) * 255
        Ls.insert(Ls.index(tw[0]), {"n": "chestfill", "im": fill, "bb": b})
for L in Ls: L["pm"] = pm(L["im"])

# ---- mouth shapes ----
mo = get("mouth")
if not mo: sys.exit("no mouth layer in " + name)
mo = mo[0]; mb = mo["bb"]; mcx = (mb[0] + mb[2]) / 2; mcy = (mb[1] + mb[3]) / 2; mw = max(24, mb[2] - mb[0])
opq = mo["im"][..., 3] > 128
lip = mo["im"][..., :3][opq].mean(0) if opq.any() else np.array([90, 90, 190.])
lip = np.clip(lip * (0.75 if lip.mean() > 150 else 1.0), 0, 255)
SS = 4
SPEC = {"B": (.80, .10, 0, 1), "C": (.78, .26, 1, 1), "D": (.82, .42, 1, 1), "E": (.56, .34, 1, 0),
        "F": (.38, .26, 0, 0), "G": (.80, .18, 0, 2), "H": (.78, .24, 1, 1)}  # width, height (x mw), tongue, teeth mode
def shape_layer(code):
    wf, hf, tongue, teeth = SPEC[code]
    pw, ph = int(mw * 1.5), int(mw * 1.0); P = np.zeros((ph * SS, pw * SS, 4), np.float32)
    cx, cy = pw * SS / 2, ph * SS / 2; rx = wf * mw / 2 * SS; ry = max(hf * mw / 2 * SS, 2.5 * SS); t = max(2.0, .05 * mw) * SS
    outer = np.zeros(P.shape[:2], np.uint8); inner = outer.copy()
    cv2.ellipse(outer, (int(cx), int(cy)), (int(rx + t), int(ry + t)), 0, 0, 360, 255, -1, cv2.LINE_AA)
    cv2.ellipse(inner, (int(cx), int(cy)), (int(rx), int(ry)), 0, 0, 360, 255, -1, cv2.LINE_AA)
    P[..., :3] = lip; P[..., 3] = outer
    yy = np.arange(P.shape[0])[:, None]; ins = inner > 0
    P[ins, :3] = (45, 25, 55)
    if teeth == 1: sel = ins & (yy < cy - ry + .5 * 2 * ry) if code != "B" else ins; P[sel, :3] = (238, 238, 232)
    if teeth == 2: P[ins & (yy < cy + .15 * ry), :3] = (238, 238, 232); P[ins & (yy >= cy + .15 * ry), :3] = lip
    if code == "B": P[ins & (np.abs(yy - cy) < .06 * ry * 2 + SS), :3] = (150, 150, 150)
    if tongue:
        tm = np.zeros(P.shape[:2], np.uint8); ty = cy + (.2 if code != "H" else -.2) * ry
        cv2.ellipse(tm, (int(cx), int(ty)), (int(rx * .6), int(ry * .5)), 0, 0, 360, 255, -1, cv2.LINE_AA)
        P[(tm > 0) & ins, :3] = (105, 105, 205)
    P = cv2.resize(P, (pw, ph), interpolation=cv2.INTER_AREA)
    full = np.zeros((H, W, 4), np.float32); x0 = int(round(mcx - pw / 2)); y0 = int(round(mcy - ph / 2))
    sx0, sy0 = max(0, -x0), max(0, -y0); ex, ey = min(pw, W - x0), min(ph, H - y0)
    full[y0 + sy0:y0 + ey, x0 + sx0:x0 + ex] = P[sy0:ey, sx0:ex]
    return pm(full)
SH = {c: shape_layer(c) for c in SPEC}; SH["X"] = SH["A"] = mo["pm"]

def cue_at(t):
    i = bisect.bisect_right(starts, t) - 1
    return cues[i]["value"] if i >= 0 and t <= cues[i]["end"] + 1e-6 else "X"

# ---- rig (standing idle) ----
nb = (get("neck") or [None])[0]; neck = ((nb["bb"][0] + nb["bb"][2]) / 2, nb["bb"][3]) if nb else (FX, top + .17 * FH)
HEAD = {"face", "ears", "mouth", "nose", "eyelash", "eyewhite", "eyebrow", "irides", "front hair", "back hair"}
def aff(piv, ang, dx=0, dy=0, sx=1, sy=1):
    c, s = math.cos(math.radians(ang)), math.sin(math.radians(ang)); A = np.array([[c * sx, -s * sy], [s * sx, c * sy]]); p = np.array(piv, float)
    return np.hstack([A, (p - A @ p + [dx, dy])[:, None]]).astype(np.float32)
def comp3(M2, M1): return (np.vstack([M2, [0, 0, 1]]) @ np.vstack([M1, [0, 0, 1]]))[:2].astype(np.float32)
FPS = 25; N = int(dur * FPS)
OW = W + 160; OH = H + 90; GY = OH - 45; ox = (OW - W) // 2; oy = GY - H
os.makedirs("/tmp/tframes", exist_ok=True)
for f in os.listdir("/tmp/tframes"): os.remove("/tmp/tframes/" + f)
OPEN = {"X": 0, "A": 0, "B": .2, "C": .5, "D": 1, "E": .6, "F": .35, "G": .2, "H": .4}
bg = np.zeros((OH, OW, 3), np.float32); g = np.linspace(0, 1, OH)[:, None, None]
bg[:] = np.array([190, 215, 235.]) * (1 - g) + np.array([225, 238, 250.]) * g; bg[GY - 6:] = (135, 150, 140)
sh = np.zeros((OH, OW), np.float32); cv2.ellipse(sh, (OW // 2, GY - 4), (int(.2 * H), 10), 0, 0, 360, 1, -1); sh = cv2.GaussianBlur(sh, (0, 0), 5); bg *= (1 - .28 * sh[..., None])
for i in range(N):
    fi = (i // 2) * 2 if TWOS else i; t = fi / FPS
    code = cue_at(t); op = OPEN[code]
    br = math.sin(2 * math.pi * t / 3.2)
    G = aff((FX, GY - oy), 0, ox, oy, 1, 1 + .004 * br)  # breathing about the feet
    hrot = 1.0 * math.sin(2 * math.pi * t / 4.1) - 0.8 * op; hdy = .0012 * FH * op + .0006 * FH * br
    blink = 1.0; tb = t % 3.4
    if 3.0 < tb < 3.2: blink = abs((tb - 3.1) / .1) * .9 + .1
    canvas = bg.copy()
    for L in Ls:
        n = L["n"]; img = L["pm"]
        if n == "mouth": img = SH[code]
        M = G
        if n in HEAD:
            M = comp3(G, aff(neck, hrot, 0, hdy))
            if n in ("front hair", "back hair"): M = comp3(M, aff(neck, .9 * math.sin(2 * math.pi * t / 4.1 - .9)))
        if n in ("eyewhite", "irides", "eyelash") and blink < 1:
            b = L["bb"]; M = comp3(M, aff((0, (b[1] + b[3]) / 2), 0, 0, 0, 1, blink))
        w = cv2.warpAffine(img, M, (OW, OH), flags=cv2.INTER_CUBIC, borderValue=0)
        a = np.clip(w[..., 3:], 0, 1); canvas = canvas * (1 - a) + np.clip(w[..., :3], 0, 255)
    cv2.imwrite(f"/tmp/tframes/{i:04d}.png", np.clip(canvas, 0, 255).astype(np.uint8))
rc = os.system(f"ffmpeg -y -loglevel error -framerate {FPS} -i /tmp/tframes/%04d.png -i '{audio}' -c:v libx264 -pix_fmt yuv420p -vf 'pad=ceil(iw/2)*2:ceil(ih/2)*2' -crf 18 -c:a aac -shortest '{OUT}'")
print("done" if rc == 0 else "ffmpeg failed", OUT, f"twos={TWOS}", f"{N} frames")

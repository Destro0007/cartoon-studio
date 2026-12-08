"""Layers -> casual walk MP4 (automatic). usage: python layers/walk.py <name> [seconds]
Reads layers/out/<name>/layers.json (See-through layers), rigs: legs warp, body bob/sway, head+hair secondary motion, blink, arm swing."""
import json, math, os, sys, numpy as np, cv2
name = sys.argv[1]; secs = float(sys.argv[2]) if len(sys.argv) > 2 else 6
D = f"layers/out/{name}"; meta = json.load(open(D + "/layers.json")); CW0, CH0 = meta["canvas"]
Ls = []
for l in meta["layers"]:
    im = cv2.imread(f"{D}/layers/{l['file']}", cv2.IMREAD_UNCHANGED)
    if im is None or im.shape[2] < 4: continue
    x0, y0, x1, y1 = l["bbox"]; full = np.zeros((CH0, CW0, 4), np.float32)
    h, w = im.shape[:2]; full[y0:y0 + h, x0:x0 + w] = im
    Ls.append({"n": l["name"], "im": full, "bb": (x0, y0, x0 + w, y0 + h)})
# crop to figure
ux0 = min(L["bb"][0] for L in Ls); uy0 = min(L["bb"][1] for L in Ls); ux1 = max(L["bb"][2] for L in Ls); uy1 = max(L["bb"][3] for L in Ls)
m = 30; cx0, cy0, cx1, cy1 = max(0, ux0 - m), max(0, uy0 - m), min(CW0, ux1 + m), min(CH0, uy1 + m)
for L in Ls:
    L["im"] = L["im"][cy0:cy1, cx0:cx1]; b = L["bb"]; L["bb"] = (b[0] - cx0, b[1] - cy0, b[2] - cx0, b[3] - cy0)
H, W = Ls[0]["im"].shape[:2]; FH = uy1 - uy0; FX = (ux0 + ux1) / 2 - cx0; top = uy0 - cy0
def pm(a): return np.dstack([a[..., :3] * a[..., 3:] / 255., a[..., 3] / 255.]).astype(np.float32)
def fixes():
    # 1) sleeve grey patch: lighten low-saturation mid-grey pixels in the arm layer toward the shirt colour
    tw = get("topwear"); hw = get("handwear")
    if tw and hw:
        a = tw[0]["im"]; msk = a[..., 3] > 200; mean = a[..., :3][msk].mean(0)
        h = hw[0]["im"]; bgr = h[..., :3]; mx = bgr.max(2); mn = bgr.min(2); sat = (mx - mn) / (mx + 1)
        bad = (h[..., 3] > 20) & (sat < 0.12) & (mx < 232)
        bgr[bad] = bgr[bad] * 0.25 + mean * 0.75
    # 2) neckline gap: fill the V notch of the shirt with skin colour (closing minus original), drawn under the shirt
    nk = get("neck")
    if tw and nk:
        al = (tw[0]["im"][..., 3] > 30).astype(np.uint8); b = tw[0]["bb"]; k = max(15, int((b[2] - b[0]) * .35)) | 1
        cl = cv2.morphologyEx(al, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k)))
        gap = (cl > 0) & (al == 0); gap[: int(b[1])] = False; gap[int(b[1] + .35 * (b[3] - b[1])):] = False
        n = nk[0]["im"]; nm = n[..., 3] > 200
        skin = n[..., :3][nm][-max(50, nm.sum() // 4):].mean(0) * 0.97
        fill = np.zeros_like(tw[0]["im"]); fill[..., :3] = skin; fill[..., 3] = cv2.GaussianBlur(gap.astype(np.float32), (0, 0), 1.5) * 255
        i = Ls.index(tw[0]); Ls.insert(i, {"n": "chestfill", "im": fill, "bb": b})
get = lambda *ns: [L for L in Ls if L["n"] in ns]
fixes()
for L in Ls: L["pm"] = pm(L["im"])
get = lambda *ns: [L for L in Ls if L["n"] in ns]
def bbox(n): 
    L = get(n); return L[0]["bb"] if L else None
nb = bbox("neck"); neck = ((nb[0] + nb[2]) / 2, nb[3]) if nb else (FX, top + .17 * FH)
pb = bbox("bottomwear"); legc = (pb[0] + pb[2]) / 2 if pb else FX; hipy = pb[1] + 0.12 * (pb[3] - pb[1]) if pb else top + .47 * FH
legw = (pb[2] - pb[0]) if pb else .4 * FH * .5
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
ss = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
gL = 1 - ss(X, legc - .12 * legw, legc + .12 * legw); gR = 1 - gL
wy = np.clip((Y - hipy) / (uy1 - cy0 - hipy), 0, 1) ** 1.5
# --- arms: split the single 'handwear' layer by NEAREST BONE (shoulder->hand segment per side), skin each side ---
ARM = []; ARM_ROT = float(os.environ.get("ARM_ROT", 7)); ARM_FS = float(os.environ.get("ARM_FS", .05))
_hw = get("handwear")
if _hw:
    _al = _hw[0]["im"][..., 3] > 20; _ys, _xs = np.nonzero(_al)
    if len(xs := _xs) > 500:
        ys = _ys; y0a, y1a = ys.min(), ys.max(); alen = max(1, y1a - y0a); cxb = neck[0]; bones = []
        for side in (0, 1):
            sel = (xs < cxb) if side == 0 else (xs >= cxb)
            if sel.sum() < 100: continue
            sx_, sy_ = xs[sel], ys[sel]; tp = sy_ < y0a + .12 * alen; lw = sy_ > y1a - .2 * alen
            sh = (float(sx_[tp].mean()) if tp.sum() > 10 else float(sx_.mean()), float(y0a + .05 * alen))
            hd = (float(sx_[lw].mean()) if lw.sum() > 10 else float(sx_.mean()), float(sy_[lw].mean()) if lw.sum() > 10 else float(y1a))
            bones.append((sh, hd))
        if len(bones) == 2:
            ncc, _, stt, _ = cv2.connectedComponentsWithStats(_al.astype(np.uint8)); big = int((stt[1:, 4] > 500).sum())
            print(f"arms: {big} separate arm piece(s)", "-> swing" if big >= 2 else "-> arms joined (holding something): no swing")
            if big < 2: bones = []
        if len(bones) == 2:
            def segd(P, a, b):
                a = np.array(a, np.float32); b = np.array(b, np.float32); ab = b - a; L2 = float(ab @ ab) + 1e-6
                t = np.clip(((P[..., 0] - a[0]) * ab[0] + (P[..., 1] - a[1]) * ab[1]) / L2, 0, 1)
                return np.hypot(P[..., 0] - (a[0] + t * ab[0]), P[..., 1] - (a[1] + t * ab[1])), t
            _Y, _X = np.mgrid[0:H, 0:W].astype(np.float32); P = np.dstack([_X, _Y])
            (d0, t0), (d1, t1) = segd(P, *bones[0]), segd(P, *bones[1]); own = (d1 < d0)
            for k, (sh, hd) in enumerate(bones):
                Wm = cv2.GaussianBlur(((own == bool(k)) & _al).astype(np.float32), (0, 0), 2.0)
                tt = t0 if k == 0 else t1; sm = np.clip((tt - .1) / .5, 0, 1); sm = sm * sm * (3 - 2 * sm)
                ARM.append((sh, Wm, sm.astype(np.float32)))
def arm_flow(ph):
    dx = np.zeros((H, W), np.float32); dy = dx.copy()
    for k, (sh, Wm, sm) in enumerate(ARM):
        sg = 1 if k == 0 else -1; th = np.radians(ARM_ROT) * math.sin(ph) * sg * sm; sc = 1 - ARM_FS * math.sin(ph) * sg * sm
        rx = X - sh[0]; ry = (Y - sh[1]) * sc; c, s = np.cos(th), np.sin(th)
        dx += Wm * (c * rx - s * ry - (X - sh[0])); dy += Wm * (s * rx + c * ry - (Y - sh[1]))
    return dx, dy
def aff(piv, ang, dx=0, dy=0, sx=1, sy=1):
    c, s = math.cos(math.radians(ang)), math.sin(math.radians(ang)); A = np.array([[c * sx, -s * sy], [s * sx, c * sy]]); p = np.array(piv, float)
    return np.hstack([A, (p - A @ p + [dx, dy])[:, None]]).astype(np.float32)
def comp3(M2, M1):  # apply M1 then M2
    return (np.vstack([M2, [0, 0, 1]]) @ np.vstack([M1, [0, 0, 1]]))[:2].astype(np.float32)
HEAD = {"face", "ears", "mouth", "nose", "eyelash", "eyewhite", "eyebrow", "irides", "front hair", "back hair"}
LOW = {"bottomwear", "footwear"}
S = 540 / W if W < 540 else 1.0  # keep native
FPS = 25; T = 1.4; N = int(secs * FPS)
OW = int(W * 1.0) + 160; OH = H + 90; GY = OH - 45; ox = (OW - W) // 2; oy = GY - H
os.makedirs("/tmp/frames", exist_ok=True)
for f in os.listdir("/tmp/frames"): os.remove("/tmp/frames/" + f)
amp = 0.029 * FH
for i in range(N):
    t = ((i // 2) * 2 if os.environ.get("TWOS") == "1" else i) / FPS; ph = 2 * math.pi * t / T; la = max(0, math.sin(ph)); lb = max(0, -math.sin(ph))
    bob = -.0034 * FH * abs(math.sin(ph)) * 1.4; sway = .0095 * FH * math.sin(ph); rot = 1.3 * math.sin(ph + .4)
    G = aff((FX, hipy), rot, sway + ox, bob + oy)
    lift = la * gL + lb * gR
    fdx = ((la * gL * -1 + lb * gR) * .0065 * FH * wy).astype(np.float32); fdy = (-lift * wy * amp).astype(np.float32)
    hrot = -1.8 * math.sin(ph + .4) + .9 * math.sin(2 * ph); hdy = .0007 * FH * math.sin(2 * ph + 1)
    blink = 1.0; tb = t % 2.6
    if 2.3 < tb < 2.5: blink = abs((tb - 2.4) / .1) * .9 + .1
    bgc = np.zeros((OH, OW, 3), np.float32); g = np.linspace(0, 1, OH)[:, None, None]
    bgc[:] = (np.array([190, 215, 235.]) * (1 - g) + np.array([225, 238, 250.]) * g); bgc[GY - 6:] = (135, 150, 140)
    off = (t * 160) % 320
    for k in range(-1, 4):
        x = int(k * 320 - off); cv2.rectangle(bgc, (x, GY - int(.8 * H)), (x + 8, GY - 6), (90, 85, 80), -1); cv2.rectangle(bgc, (x - 18, GY - int(.8 * H) - 14), (x + 26, GY - int(.8 * H)), (70, 66, 62), -1)
    sh = np.zeros((OH, OW), np.float32); cv2.ellipse(sh, (OW // 2 + int(sway * .3), GY - 4), (int(.2 * H), 10), 0, 0, 360, 1, -1); sh = cv2.GaussianBlur(sh, (0, 0), 5); bgc *= (1 - .28 * sh[..., None])
    canvas = bgc
    for L in Ls:
        n = L["n"]; img = L["pm"]
        if n in LOW: img = cv2.remap(img, X - fdx, Y - fdy, cv2.INTER_CUBIC, borderValue=0)
        M = G
        if n in HEAD:
            M = comp3(G, aff(neck, hrot, 0, hdy))
            if n in ("front hair", "back hair"): M = comp3(M, aff(neck, 1.4 * math.sin(ph - .9)))
        if n == "handwear":
            if ARM: adx, ady = arm_flow(ph); img = cv2.remap(img, X - adx, Y - ady, cv2.INTER_CUBIC, borderValue=0)
            else: M = comp3(G, aff((FX, top + .22 * FH), -1.6 * math.sin(ph)))
        if n in ("eyewhite", "irides", "eyelash") and blink < 1:
            b = L["bb"]; cy = (b[1] + b[3]) / 2; M = comp3(M, aff((0, cy), 0, 0, 0, 1, blink))
        w = cv2.warpAffine(img, M, (OW, OH), flags=cv2.INTER_CUBIC, borderValue=0)
        a = np.clip(w[..., 3:], 0, 1); canvas = canvas * (1 - a) + np.clip(w[..., :3], 0, 255)
    cv2.imwrite(f"/tmp/frames/{i:04d}.png", np.clip(canvas, 0, 255).astype(np.uint8))
os.system(f"ffmpeg -y -loglevel error -framerate {FPS} -i /tmp/frames/%04d.png -c:v libx264 -pix_fmt yuv420p -vf 'pad=ceil(iw/2)*2:ceil(ih/2)*2' -crf 18 {D}/{name}_walk.mp4")
print("done", f"{D}/{name}_walk.mp4", OW, OH)

"""Automatic character -> layers. Drop an image in layers/in/, push, layers appear in layers/out/<name>/.
Uses the free hosted See-through demo (HF Space 24yearsold/see-through-demo, ZeroGPU) via gradio_client.
Optional env HF_TOKEN raises the free GPU quota (not required)."""
import os, sys, json, glob, shutil, time
from gradio_client import Client, handle_file
from psd_tools import PSDImage
SPACE = "24yearsold/see-through-demo"
RES = int(os.environ.get("RES", "768")); SEED = int(os.environ.get("SEED", "42")); LR = os.environ.get("LR", "0") == "1"
tok = os.environ.get("HF_TOKEN") or None

class QuotaOut(Exception): pass

def connect():
    for i in range(5):
        try:
            c = Client(SPACE, hf_token=tok) if tok else Client(SPACE)
            return c
        except Exception as e:
            print("connect retry", i, e); time.sleep(20)
    raise SystemExit("cannot reach space")

def call(c, img):
    args = (handle_file(img), RES, SEED, LR)
    last = None
    for kw in ({"api_name": "/inference"}, {"fn_index": 0}):
        for attempt in range(3):
            try:
                return c.predict(*args, **kw)
            except Exception as e:
                last = e; print("predict failed", kw, attempt, repr(e)[:300])
                if "quota" in str(e).lower(): raise QuotaOut(str(e))
                time.sleep(30)
    try: c.view_api()
    except Exception as e: print(e)
    raise last

def export(psd_path, outdir):
    psd = PSDImage.open(psd_path); meta = []; z = 0
    os.makedirs(outdir + "/layers", exist_ok=True)
    for L in psd.descendants():
        if L.is_group(): continue
        im = L.composite()
        if im is None: continue
        fn = f"{z:02d}_{L.name.replace('/', '_').replace(' ', '_')}.png"
        im.save(f"{outdir}/layers/{fn}")
        meta.append({"z": z, "name": L.name, "file": fn, "bbox": list(L.bbox), "size": [psd.width, psd.height]})
        z += 1
    json.dump({"canvas": [psd.width, psd.height], "layers": meta}, open(outdir + "/layers.json", "w"), indent=1)
    return len(meta)

c = connect()
for img in sorted(glob.glob("layers/in/*.*"), key=lambda p: (not os.path.basename(p).startswith("mark_"), p)):   # THE MARK characters first
    name = os.path.splitext(os.path.basename(img))[0]; out = f"layers/out/{name}"
    if os.path.exists(out + "/layers.json") and os.environ.get("FORCE") != "1": print("skip", name); continue
    print("processing", name)
    try: res = call(c, img)
    except QuotaOut as e:
        print("FREE GPU QUOTA USED UP - remaining images wait for the next scheduled run:", str(e)[:120]); break
    print("result:", type(res), str(res)[:200])
    psd, gallery = res[0], res[1]
    os.makedirs(out, exist_ok=True); shutil.copy(psd if isinstance(psd, str) else psd["path"], f"{out}/{name}.psd")
    n = export(f"{out}/{name}.psd", out); print(name, "layers:", n)

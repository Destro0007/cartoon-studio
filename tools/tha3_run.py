"""Head turn / expression / mouth frames from a layered character with Talking Head Anime 3 (CPU).
usage (cwd = THA3 repo with models in data/models): tha3_run.py <layers_dir> <out_dir>
Builds a 512x512 RGBA upper-body input (head in the 128px box), then renders yaw/pitch sweeps, mouth shapes and a blink."""
import sys, os, json, time, numpy as np, torch
from PIL import Image
sys.path.insert(0, os.getcwd())
from tha3.poser.modes.load_poser import load_poser
from tha3.util import extract_pytorch_image_from_PIL_image, rgba_to_numpy_image
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
meta = json.load(open(f"{src}/layers.json")); CW, CH = meta["canvas"] if isinstance(meta["canvas"], list) else (meta["canvas"]["w"], meta["canvas"]["h"]) if isinstance(meta["canvas"], dict) else (meta["canvas"], meta["canvas"])
comp = Image.new("RGBA", (CW, CH), (0, 0, 0, 0))
for l in meta["layers"]:
    im = Image.open(f"{src}/layers/{l['file']}").convert("RGBA"); x0, y0 = l["bbox"][0], l["bbox"][1]; comp.alpha_composite(im, (x0, y0)) if False else comp.paste(im, (x0, y0), im)
face = next(l for l in meta["layers"] if l["name"] == "face"); fx0, fy0, fx1, fy1 = face["bbox"]
hh = fy1 - fy0; sc = 118.0 / hh; hcx, hcy = (fx0 + fx1) / 2, (fy0 + fy1) / 2     # head height -> ~118 px, head centre -> (256, 128)
big = comp.resize((int(CW * sc), int(CH * sc)), Image.LANCZOS); ox, oy = int(256 - hcx * sc), int(128 - hcy * sc)
inp = Image.new("RGBA", (512, 512), (0, 0, 0, 0)); inp.paste(big, (ox, oy), big); inp.save(f"{out}/input.png")
dev = torch.device("cpu"); poser = load_poser("standard_float", dev); dt = poser.get_dtype()
groups = {g.get_group_name(): g for g in poser.get_pose_parameter_groups()}
img = extract_pytorch_image_from_PIL_image(inp).to(dev).to(dt)
def make(**kw):
    p = torch.zeros(poser.get_num_parameters(), device=dev, dtype=dt)
    for n, g in groups.items(): p[g.get_parameter_index()] = g.get_default_value() if n != "mouth_aaa" else 0.0
    for n, v in kw.items():
        g = groups[n]; i = g.get_parameter_index()
        for k in range(g.get_arity()): p[i + k] = v
    return p.unsqueeze(0)
def render(name, **kw):
    t = time.time()
    with torch.no_grad(): o = poser.pose(img, make(**kw), 0)[0].detach().cpu()
    a = rgba_to_numpy_image(o); a = np.clip(a if a.max() <= 1.5 else a / 255.0, 0, 1)
    Image.fromarray((a * 255).astype(np.uint8), "RGBA").save(f"{out}/{name}.png"); print(name, "%.1fs" % (time.time() - t), a.shape, flush=True)
render("neutral")
for i, v in enumerate((-1.0, -0.66, -0.33, 0.33, 0.66, 1.0)): render(f"yaw_{i}", head_y=v)
for i, v in enumerate((-1.0, 1.0)): render(f"pitch_{i}", head_x=v)
for m in ("aaa", "iii", "uuu", "eee", "ooo"): render(f"mouth_{m}", **{f"mouth_{m}": 1.0})
render("blink", eye_wink=1.0, eye_happy_wink=0.0); render("happy", eye_happy_wink=1.0, mouth_raised_corner=1.0, eyebrow_happy=1.0)
render("angry", eyebrow_angry=1.0, mouth_lowered_corner=1.0); render("surprised", eye_surprised=1.0, eyebrow_raised=1.0, mouth_ooo=1.0)
render("body_turn_l", body_y=-1.0); render("body_turn_r", body_y=1.0)

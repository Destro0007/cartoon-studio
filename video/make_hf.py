"""Layers -> HyperFrames HTML composition (test of the HTML -> MP4 route).
usage: python video/make_hf.py <name> [seconds]  -> video/hf_build/index.html + layers copied next to it.
Same idea as layers/walk.py but the rig is a GSAP timeline in HTML; `npx hyperframes render` turns it into an MP4."""
import json, os, shutil, sys
name = sys.argv[1]; secs = float(sys.argv[2]) if len(sys.argv) > 2 else 4
D = f"layers/out/{name}"; B = "video/hf_build"; meta = json.load(open(D + "/layers.json")); CW, CH = meta["canvas"]
shutil.rmtree(B, ignore_errors=True); os.makedirs(B + "/layers")
HEAD = {"face", "ears", "mouth", "nose", "eyelash", "eyewhite", "eyebrow", "irides", "front hair", "back hair"}
EYE = {"eyewhite", "irides", "eyelash"}
nb = next((l["bbox"] for l in meta["layers"] if l["name"] == "neck"), None)
neck = ((nb[0] + nb[2]) / 2, nb[3]) if nb else (CW / 2, CH * .2)
feet = max(l["bbox"][3] for l in meta["layers"])
imgs = []
for i, l in enumerate(meta["layers"]):
    shutil.copy(f"{D}/layers/{l['file']}", f"{B}/layers/{l['file']}")
    x0, y0, x1, y1 = l["bbox"]; cls = "head" if l["name"] in HEAD else "body"
    if l["name"] in EYE: cls += " eye"
    org = f"{neck[0]-x0:.0f}px {neck[1]-y0:.0f}px" if l["name"] in HEAD else "50% 50%"
    eorg = f"{(x1-x0)/2:.0f}px {(y1-y0)/2:.0f}px"
    imgs.append(f'<img class="{cls}" data-eo="{eorg}" data-ho="{org}" src="layers/{l["file"]}" style="left:{x0}px;top:{y0}px;width:{x1-x0}px;height:{y1-y0}px;z-index:{i}">')
S = 1080 / max(CW, CH)
html = f"""<!doctype html><html><head><meta charset="utf-8"><style>
html,body{{margin:0;background:#000}}
#root{{position:relative;width:1080px;height:1080px;overflow:hidden;background:linear-gradient(#bed7eb,#e1eefa)}}
#floor{{position:absolute;left:0;right:0;bottom:0;height:40px;background:#879690}}
#stage{{position:absolute;left:0;top:0;width:{CW}px;height:{CH}px;transform:scale({S:.5f});transform-origin:0 0}}
#stage img{{position:absolute}}
</style></head><body>
<div id="root" data-composition-id="hf" data-start="0" data-width="1080" data-height="1080">
<div id="floor"></div>
<div id="stage" class="clip" data-start="0" data-duration="{secs}" data-track-index="0"><div id="rig" style="position:absolute;left:0;top:0;width:{CW}px;height:{CH}px;transform-origin:{CW/2:.0f}px {feet:.0f}px">
{chr(10).join(imgs)}
</div></div>
<script src="https://cdn.jsdelivr.net/npm/gsap@3/dist/gsap.min.js"></script>
<script>
const tl = gsap.timeline({{ paused: true }});
const heads = gsap.utils.toArray("#rig img.head"), eyes = gsap.utils.toArray("#rig img.eye");
heads.forEach(e => gsap.set(e, {{ transformOrigin: e.dataset.ho }}));
eyes.forEach(e => gsap.set(e, {{ transformOrigin: e.dataset.eo }}));
tl.to("#rig", {{ y: -10, rotation: 0.6, duration: 0.7, ease: "sine.inOut", repeat: {int(secs/0.7)-1}, yoyo: true }}, 0);
tl.to(heads, {{ rotation: 2.2, duration: 1.3, ease: "sine.inOut", repeat: {int(secs/1.3)-1}, yoyo: true }}, 0);
tl.set({{}}, {{}}, {secs});
[1.1, 2.9].forEach(t => tl.to(eyes, {{ scaleY: 0.1, duration: 0.08, repeat: 1, yoyo: true }}, t));
window.__timelines = window.__timelines || {{}};
window.__timelines.hf = tl;
</script></div></body></html>"""
open(B + "/index.html", "w").write(html)
print("wrote", B + "/index.html", len(imgs), "layers")

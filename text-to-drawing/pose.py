"""Pose-controlled character drawing: code draws an OpenPose skeleton for each named pose, ControlNet(openpose)+IP-Adapter draws the character into it.
usage: python3 pose.py <pose> <ref|-> <name> "<prompt>"     (env: SKEL_ONLY=1 to only write the skeleton)"""
import sys, os, math, numpy as np, cv2
W, H = 384, 704
COL = [[255,0,0],[255,85,0],[255,170,0],[255,255,0],[170,255,0],[85,255,0],[0,255,0],[0,255,85],[0,255,170],[0,255,255],[0,170,255],[0,85,255],[0,0,255],[85,0,255],[170,0,255],[255,0,255],[255,0,170],[255,0,85]]
LIMBS = [(1,2),(1,5),(2,3),(3,4),(5,6),(6,7),(1,8),(8,9),(9,10),(1,11),(11,12),(12,13),(1,0),(0,14),(14,16),(0,15),(15,17)]
def d(a): r = math.radians(a); return (math.sin(r), math.cos(r))   # angle from straight-down, + = toward image right
def skeleton(p):
    cx, py = W / 2 + p.get('dx', 0), p.get('py', 330); sw, hw = p.get('sw', 60), p.get('hw', 28); lean = p.get('lean', 0)
    up = (math.sin(math.radians(lean)), -math.cos(math.radians(lean)))
    neck = (cx + up[0] * 135, py + up[1] * 135)
    perp = (math.cos(math.radians(lean)), math.sin(math.radians(lean)))
    P = {}
    P[1] = neck
    P[2] = (neck[0] - perp[0] * sw / 2, neck[1] - perp[1] * sw / 2); P[5] = (neck[0] + perp[0] * sw / 2, neck[1] + perp[1] * sw / 2)
    P[8] = (cx - perp[0] * hw / 2, py - perp[1] * hw / 2); P[11] = (cx + perp[0] * hw / 2, py - perp[1] * hw / 2)
    hl = p.get('head', 0); hd = (math.sin(math.radians(lean + hl)), -math.cos(math.radians(lean + hl)))
    P[0] = (neck[0] + hd[0] * 62, neck[1] + hd[1] * 62)
    hp = (math.cos(math.radians(lean + hl)), math.sin(math.radians(lean + hl))); sp = p.get('face', 1.0)
    P[14] = (P[0][0] - hp[0] * 16 * sp, P[0][1] - hp[1] * 16 * sp - 8); P[15] = (P[0][0] + hp[0] * 16 * sp, P[0][1] + hp[1] * 16 * sp - 8)
    P[16] = (P[0][0] - hp[0] * 38 * sp, P[0][1] - hp[1] * 38 * sp + 2); P[17] = (P[0][0] + hp[0] * 38 * sp, P[0][1] + hp[1] * 38 * sp + 2)
    def chain(j0, j1, j2, ang, l1, l2):
        a, b = ang; s = P[j0]; e = (s[0] + d(a)[0] * l1, s[1] + d(a)[1] * l1); w = (e[0] + d(b)[0] * l2, e[1] + d(b)[1] * l2); P[j1] = e; P[j2] = w
    chain(2, 3, 4, p['rarm'], 82, 76); chain(5, 6, 7, p['larm'], 82, 76); chain(8, 9, 10, p['rleg'], 128, 122); chain(11, 12, 13, p['lleg'], 128, 122)
    return P
def draw(P):
    img = np.zeros((H, W, 3), np.uint8)
    for i, (a, b) in enumerate(LIMBS):
        x0, y0 = P[a]; x1, y1 = P[b]; m = ((x0 + x1) / 2, (y0 + y1) / 2); L = math.hypot(x1 - x0, y1 - y0); ang = math.degrees(math.atan2(y1 - y0, x1 - x0))
        poly = cv2.ellipse2Poly((int(m[0]), int(m[1])), (int(L / 2), 4), int(ang), 0, 360, 1)
        cv2.fillConvexPoly(img, poly, [int(c * .6) for c in COL[i]])
    for i in range(18):
        cv2.circle(img, (int(P[i][0]), int(P[i][1])), 4, COL[i], -1)
    return img
def mir(p): return dict(p, rarm=tuple(-x for x in p['larm']), larm=tuple(-x for x in p['rarm']), rleg=tuple(-x for x in p['lleg']), lleg=tuple(-x for x in p['rleg']), lean=-p.get('lean', 0))
POSES = {
 'stand': dict(rarm=(-6, -4), larm=(6, 4), rleg=(-3, -1), lleg=(3, 1)),
 'walk1': dict(sw=26, hw=16, lean=4, rarm=(-26, -12), larm=(28, 40), rleg=(-24, -10), lleg=(22, 40), face=.6, py=336),
 'walk3': dict(sw=26, hw=16, lean=3, rarm=(-4, 8), larm=(6, 22), rleg=(2, 0), lleg=(8, -38), face=.6, py=326),
 'run1': dict(sw=28, hw=16, lean=16, rarm=(-52, -18), larm=(56, 118), rleg=(-36, -105), lleg=(50, 8), face=.6, py=320, dx=-8),
 'punch': dict(sw=34, hw=26, lean=10, rarm=(88, 92), larm=(-48, -118), rleg=(36, 8), lleg=(-30, -32), face=.7, py=330),
 'guard': dict(sw=50, hw=26, lean=5, rarm=(28, 152), larm=(18, 160), rleg=(-14, -5), lleg=(16, 10), face=.9),
 'hit': dict(sw=40, hw=24, lean=-22, rarm=(62, 74), larm=(-38, -30), rleg=(12, 26), lleg=(-16, -8), head=-14, face=.8),
 'fall': dict(sw=44, hw=26, lean=-68, rarm=(-110, -120), larm=(-96, -130), rleg=(20, 40), lleg=(36, 62), head=-20, py=420, face=.8),
 'jump': dict(sw=56, hw=28, lean=0, rarm=(150, 172), larm=(-150, -172), rleg=(26, -42), lleg=(-24, -76), py=360),
 'kick': dict(sw=36, hw=24, lean=-16, rarm=(-40, -72), larm=(58, 40), rleg=(84, 88), lleg=(-4, -2), face=.7, py=350),
}
POSES['walk2'] = mir(POSES['walk1']); POSES['walk4'] = mir(POSES['walk3']); POSES['run2'] = mir(POSES['run1'])
if __name__ == '__main__':
    pose, ref, name, prompt = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
    os.makedirs('text-to-drawing/outputs', exist_ok=True)
    sk = draw(skeleton(POSES[pose])); cv2.imwrite(f'text-to-drawing/outputs/skel_{pose}.png', sk[:, :, ::-1])
    if os.environ.get('SKEL_ONLY'): sys.exit()
    import torch
    from PIL import Image
    from diffusers import StableDiffusionControlNetPipeline, ControlNetModel, EulerAncestralDiscreteScheduler
    from diffusers.utils import load_image
    cn = ControlNetModel.from_pretrained('lllyasviel/control_v11p_sd15_openpose', torch_dtype=torch.float32)
    pipe = None
    for m in ['stablediffusionapi/anything-v5', 'Lykon/dreamshaper-8', 'runwayml/stable-diffusion-v1-5']:
        try: pipe = StableDiffusionControlNetPipeline.from_pretrained(m, controlnet=cn, torch_dtype=torch.float32, safety_checker=None); print('model', m); break
        except Exception as e: print('skip', m, str(e)[:100])
    pipe.scheduler = EulerAncestralDiscreteScheduler.from_config(pipe.scheduler.config); pipe.enable_attention_slicing()
    kw = {}
    if ref != '-' and os.path.exists(f'text-to-drawing/refs/{ref}.png'):
        pipe.load_ip_adapter('h94/IP-Adapter', subfolder='models', weight_name='ip-adapter_sd15.bin'); pipe.set_ip_adapter_scale(float(os.environ.get('REFSCALE', '0.5')))
        kw['ip_adapter_image'] = load_image(f'text-to-drawing/refs/{ref}.png'); print('reference', ref)
    neg = 'lowres, bad anatomy, bad hands, extra limbs, extra fingers, missing fingers, cropped, worst quality, low quality, text, watermark, blurry, multiple people, background scenery'
    g = torch.Generator().manual_seed(int(os.environ.get('SEED', '300')))
    img = pipe(prompt, negative_prompt=neg, image=Image.fromarray(sk), num_inference_steps=int(os.environ.get('STEPS', '26')), guidance_scale=7.5, controlnet_conditioning_scale=float(os.environ.get('CN', '1.0')), generator=g, width=W, height=H, **kw).images[0]
    img.save(f'text-to-drawing/outputs/{name}.png'); print('saved', name)

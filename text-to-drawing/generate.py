import sys, torch, os
from diffusers import StableDiffusionPipeline, EulerAncestralDiscreteScheduler
prompt, name = sys.argv[1], sys.argv[2]
pipe = None
order = ["stablediffusionapi/anything-v5", "Lykon/dreamshaper-8"] if os.environ.get("REF") else ["hakurei/waifu-diffusion", "stablediffusionapi/anything-v5", "Lykon/dreamshaper-8"]
for model in [os.environ.get("MODEL")] + order:
    if not model: continue
    try:
        pipe = StableDiffusionPipeline.from_pretrained(model, torch_dtype=torch.float32, safety_checker=None); print("model", model); break
    except Exception as e: print("skip", model, str(e)[:120])
pipe.scheduler = EulerAncestralDiscreteScheduler.from_config(pipe.scheduler.config)
neg = "2boys, multiple people, crowd, lowres, bad anatomy, bad hands, text, error, missing fingers, extra digit, cropped, worst quality, low quality, jpeg artifacts, signature, watermark, blurry"
ref = os.environ.get("REF")
kw = {}
if ref and os.path.exists(f"text-to-drawing/refs/{ref}.png"):
    from diffusers.utils import load_image
    pipe.load_ip_adapter("h94/IP-Adapter", subfolder="models", weight_name="ip-adapter_sd15.bin")
    pipe.set_ip_adapter_scale(float(os.environ.get("REFSCALE", "0.6")))
    kw["ip_adapter_image"] = load_image(f"text-to-drawing/refs/{ref}.png"); print("using reference", ref)
g = torch.Generator().manual_seed(int(os.environ.get("SEED", "7")))
img = pipe(prompt, negative_prompt=neg, num_inference_steps=int(os.environ.get("STEPS", "24")), guidance_scale=7.5, width=int(os.environ.get("W","704")), height=int(os.environ.get("H","384")), generator=g, **kw).images[0]
os.makedirs("text-to-drawing/outputs", exist_ok=True)
img.save(f"text-to-drawing/outputs/{name}.png"); print("saved", name)

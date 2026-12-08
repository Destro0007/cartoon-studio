import sys, torch, os
from diffusers import StableDiffusionPipeline, EulerAncestralDiscreteScheduler
prompt, name = sys.argv[1], sys.argv[2]
pipe = None
for model in [os.environ.get("MODEL"), "hakurei/waifu-diffusion", "stablediffusionapi/anything-v5", "Lykon/dreamshaper-8"]:
    if not model: continue
    try:
        pipe = StableDiffusionPipeline.from_pretrained(model, torch_dtype=torch.float32, safety_checker=None); print("model", model); break
    except Exception as e: print("skip", model, str(e)[:120])
pipe.scheduler = EulerAncestralDiscreteScheduler.from_config(pipe.scheduler.config)
neg = "lowres, bad anatomy, bad hands, text, error, missing fingers, extra digit, cropped, worst quality, low quality, jpeg artifacts, signature, watermark, blurry"
g = torch.Generator().manual_seed(int(os.environ.get("SEED", "7")))
img = pipe(prompt, negative_prompt=neg, num_inference_steps=int(os.environ.get("STEPS", "24")), guidance_scale=7.5, width=512, height=512, generator=g).images[0]
os.makedirs("text-to-drawing/outputs", exist_ok=True)
img.save(f"text-to-drawing/outputs/{name}.png"); print("saved", name)

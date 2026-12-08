Character documents (automatic). colorsheet.py makes a colour reference sheet and a JSON palette (base/shadow/light per hair, face, top, bottom, shoes) from layers/in/<name>.png.
Known limit: the figure cut uses edge colour, so cast shadows and wall texture can leak into the cut; palettes are checked by eye, not guaranteed.
modelsheet.py: front-view model sheet with an eighths ruler, role line and palette chips. Head-unit proportions are NOT measured (the skin-pixel estimate was unreliable and was removed).
Turnarounds: free Pollinations image-edit (kontext) returns 403 (needs an account key). Multi-view from one image needs an edit model (Qwen-Image-Edit HF Space, ZeroGPU quota) - retry after the quota resets.

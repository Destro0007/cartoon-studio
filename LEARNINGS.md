# Learnings (Cartoon Studio / THE MARK), verified unless marked

## Tools and limits
- Bash sandbox has no general internet; GitHub Actions runners DO have internet (pip, Hugging Face downloads work).
- The Draw workflow (.github/workflows/draw.yml, text-to-drawing/) runs a free anime Stable Diffusion model on CPU: about 3-8 min per 704x384 image; free plan runs about 20 jobs at once, so "100 at a time" is not possible.
- Linaqruf/anything-v3.0 is gated (401). hakurei/waifu-diffusion works but is SD2-based (1024 cross-attn), so IP-Adapter SD1.5 fails on it. stablediffusionapi/anything-v5 is SD1.5 and works with IP-Adapter (h94/IP-Adapter ip-adapter_sd15.bin).
- Parallel workflow runs that all commit to master sometimes fail on the push (race): always check which outputs are missing and redispatch them.
- gh CLI GraphQL is blocked here; use `gh api repos/.../actions/workflows/draw.yml/dispatches -f ref=master -f inputs[...]=...` (REST works).
- Creating a new repo is blocked by the permission checker; the Draw workflow lives inside cartoon-studio instead.
- ffmpeg zoompan + noise gives usable camera moves on stills; cv2/sklearn/scipy/PIL/rsvg-convert are installed (no pip installs).

## What works
- AI stills (workflow) look close to anime quality; a face-only reference at strength 0.6 forces close-ups. Use refscale 0.3 and portrait 384x704 with "full body, white background" to get usable full-body poses.
- IP-Adapter with one reference per shot keeps one character consistent; two-character shots keep only one.
- Cut-out of white background (colour distance + largest component) works for puppet swaps, but 2-pose walk looks stiff.
- Picture->SVG tracing (vector/vectorize.py): bodies/clothes trace well and become recolourable; faces and gradients do not.
- Shared parametric eye (parts/animeparts.js) gives consistent anime faces from parameters.
- App-side: wide pictures become scenes (IndexedDB), AI Draw panel dispatches the workflow with a GitHub token and polls raw.githubusercontent for the result.

## What does not work
- In-app procedural drawer cannot reach reference quality; the pasted "Procedural Art Studio" HTML is broken (generate() recursion) and weaker.
- Facebook reel links cannot be fetched (robots disallowed); user must send frames/files.
- OGAM / Local Dream cannot be called from the app (no documented API); only gallery import is possible.
- Colab LTX-Video notebook is untested (no GPU here).

## Code-driven character rules (user's direction)
- Same eye design for everyone; characters differ by colour, shape, hair, outfit, scars, glasses etc. (parameters in AnimeParts.CAST).
- Fighter sheet test (parts/fighter_sheet.png vs parts/fighter_reference.png): design elements reproduced (headband, vest + trim, belt, wraps, pants, boots, 5 expressions, palette); quality, proportions and shading are well below the reference; side/back views not done.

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

## Learned from the three vector character kits (woman with braid, businessman, young man; Adobe Illustrator EPS)
- EPS from Illustrator hides its vector paths in an ASCII85 + zlib block (%AI9_DataStream). vector/ai2svg.py decodes it and converts AI path operators (m l c v y h f s b n, Xa colours) to SVG. All three kits re-render EXACTLY from code (369 / 417 / 518 paths). Ghostscript is not installed; this decoder replaces it.
- A professional "character constructor" kit is: one big hero figure + 6-14 head expressions (smile, open smile, shock O-mouth, sad, kiss/neutral, face mask) + side-view heads + 5-6 arm poses (wave, point, crossed, open hand, etc.) + 14 hand shapes + leg poses (walk, run, kick) + views (front, 3/4, side, back, sitting). Parts are separate shapes so they can be swapped and rotated.
- Style numbers measured: 18-23 flat fill colours per character, ZERO outlines (pure filled shapes), about 8 bezier segments per path, more than half of all paths are exact repeats of another path (hair, hands, shoes reused across views). Skin has a 2nd darker tone for shadows (e.g. #fecbc6 + #f5a59d); hair has one flat colour; clothes use 1 base + 1 darker fold colour.
- Faces are tiny: eyes are two small dark ovals, one nose mark, a mouth path per expression; expression changes only mouth/brow paths, head shape stays identical.
- Quality here comes from clean simple shapes and consistent parts, not from detail. This confirms the part-swap puppet approach for movement (swap arm/leg/head parts, rotate around joints).
- Pixel-tracing the user's cel-shaded fighter sheet (28 colours) gave mean error 10/255 but broken faces and ragged outlines: vectorize.py is not good enough for fine line art; true vector source (like these EPS) is lossless.

## Learned from the three Cartoon Studio ZIP packs (cartoon-assets-1, cartoon-assets-2, cartoon-pack-1)
- cartoon-assets-1 and cartoon-assets-2 are byte-identical (same scene.json and file sizes): one pack uploaded twice.
- Pack format (the target of the app's ZIP importer): scene.json (fps 24, canvas 1024x576, ground_y 430, per scene: background, lighting overlay, duration_seconds, camera "eye-level"/"low-angle", characters[] with name, start_x, depth 0.85-1.0 for far/near scale, action, walk_to_x, face left/right, pose, optional delay_seconds), plus backgrounds/bg_sN.png (1024x576), lights/light_sN.png, characters/<name>/<name>_<pose>[_N].png, and characters/leo/mouth/*.png (4 mouth shapes).
- Assets-1/2 are AI hand-art (Leo boy in red tee/blue shorts, a fox): good character drawings and good painted forest backgrounds (4 scenes), but cut-outs are poor: the fox has a yellow halo/matting fringe and one fox pose is a ghost; Leo's pose sizes are inconsistent (stand much larger than walk/run), so swapping poses makes him jump in size. Fix needed: normalise every pose to one height/foot baseline when importing.
- Leo pose set: stand, idle, walk_1..4, run_1..2, trip, ground (+ mouth shapes). 4-frame walk and 2-frame run are the minimum the importer expects.
- cartoon-pack-1 is the output of the app's own procedural generator (lion Leo, frog Pip, monster Gorg) with story.txt and 14 flat procedural backgrounds. Each character has 17 poses: idle, stand, walk_1..4, run_1..2, trip, ground, talk, laugh_1..2, shock, angry, sad, vanish. Weakness: the poses reuse one body; only face, legs and a few marks change, so motion looks stiff and unlike the AI hand-art.
- story.txt shows how a story maps to scenes: one sentence of story -> one scene (forest sunset, castle, snow chase, rain, graveyard, storm beach, underwater).
- Conclusion: the quality ranking is AI hand-art assets > procedural. The existing ZIP + scene.json pipeline is the right place to plug in AI-drawn poses: generate the 17-pose set per character with the Draw workflow on white, cut out, normalise scale/baseline, zip with scene.json.

## 34 character-sheet templates (user upload, Dec 8) - what every one shares
- Fixed header: Name / Role / Mood / Visual Signature (one signature trait per character: scar, hair, colour, prop).
- Hero full-body + turnaround (front, side, back; 4-view adds 3/4) at SAME height and foot baseline.
- 4 expression heads: neutral, smile/wink, angry/determined, eyes-closed/surprised (same hair, same collar, same crop).
- Palette of 3-8 swatches; 4 "suit detail" close-ups; 4 accessory/prop cut-outs on plain background.
- Style range: flat anime (Elias, Kairo, Jae-Hyun), painterly (Kael, Silas), 3D-cartoon (Lila Hart). All are AI-rendered pictures, not vectors.
- Takeaway for our pipeline: one character = spec (signature + palette) -> turnaround + 4 expressions + pose set, all generated from the same reference with the same prompt skeleton; layout is a data record, so code can assemble the sheet.

## Character library (parts/library.json, 33 records)
Each of the 34 uploaded sheets (Kaelthar appears twice) is now a code record: id, name, role, mood, signature trait, type, style, palette, hair colour+style, skin, eye, outfit, props, expressions. buildlib.js maps a record to AnimePartsLib portrait params and renders parts/lib/<id>.svg (22 humanoids with hair; armour, beast and creature characters have no portrait yet).
Honest result: colour, hair colour/shape, skin, beard and scar carry over, but every face is the same template, so signatures (elf ears, tail, fur, crocodile hood, snakes) are NOT drawn. Next parts to add: ears (pointed/animal), tails, hair styles (braid, bun, dreads, bob), headwear, fur/scale skin, 3/4 and side heads.

## Matching the sheets: what worked (Dec 8)
- Hand-placing bezier coordinates by eye (3 tries on Elias Carter) never matched: wrong face proportions, generic mouth/hair.
- Tracing the reference WORKS for flat/cel art: vector/trace2.py = bilateral smooth x2 + median -> Lab k-means (14-28 colours) -> clusters painted largest-first (no gaps) -> speckle removal -> Catmull-Rom beziers -> thin-ink layer (dark pixels minus thick blobs). Elias head at 22 colours is clearly the same character; Mira (flat anime) good.
- Painterly/realistic sheets (Kael, Silas, bear, croc) trace speckled: need fewer colours + bigger smoothing, or are better made by the AI draw path.
- All 33 sheets traced to vector/sheets/<id>.svg.gz (17 MB). A traced character = code that can be recoloured by remapping its palette entries.

## "Agatha" 14-frame sprite set (user upload, Dec 8) - the layering system, measured by pixel diff
- All 14 frames are 3114x4341, same pose, same linework, same hair. Nothing shifts between frames.
- Expression changes touch ONLY the face box x1235-2008, y371-1028 (about 0.14-0.28% of pixels): 6 states = neutral, sad, smile, talking (open mouth), flirt (half-lid + blush), confused. Brow/eye/mouth/blush are swapped as one patch.
- Outfit changes touch ONLY the body below the chin, x656-2860, y1130-4113 (about 31-32% of pixels): 3 outfit layers (clothed, lingerie, undressed). Face box and outfit box do not overlap.
- So the production format is: 1 base body per pose x N outfit layers x N face patches, composited. 6 faces x 3 outfits = 18 combinations from 9 stored layers. This is exactly the structure our ZIP animator needs (shared body, swappable mouth/face), and talking = alternate neutral and talking patches.
- Action: store each character as base.png + outfits/<name>.png (below-chin) + faces/<state>.png (face box with coordinates), and composite at render time. For talking, use 2-3 mouth patches.

## Cloth motion on a still (Agatha test)
Skirt mask from colour (red hue + saturation, closed, largest contour), blurred weight x ramp from waist (0) to hem (1). Per frame: horizontal wave dx = 7px*ramp*(sin(t/1.8s - y/55) + .35 sin(t/.9s - y/28)), small vertical ripple, +/-3% hem flare, remap with cv2.remap. Face patches composited first, so mouth/expressions and cloth move independently. Limits: only works where the cloth is colour-separable; hair strands and sleeves over the body need their own layers to move without warping the body.

## Variations from a traced character (Elias, 2 passes)
Pipeline: trace (trace2.py) -> render -> region edits in code. Hair recolour = HSV mask (brown, dark, above y=330) with iris excluded, hue/sat/value remapped; iris recolour = circle mask at the 2 eye centres limited to brown pixels; mouth = cover patch in skin colour + 5 code-drawn mouths (neutral, sad, smirk, surprised, laugh) with lip fill, shadow under lip; brows = local rotation warp around each brow's outer end (sad: inner ends up; surprised: lift); closed eyes = skin patch + arcs.
Pass 1 mouths were thin lines and brows did not move; pass 2 added filled lips, shadow, brow warps. Still weak: iris recolour small, no teeth shading, flat skin patch around mouth, no blink animation yet.
Files: parts/variants/var.py, var2.py, elias_head_traced.svg, elias_variants.png

## Elias pass 3 (eyes + skin)
- Traced eyes are blotchy (iris/white lost in clustering), so recolouring them cannot work. Fix = inpaint the old eye away (cv2.inpaint TELEA from surrounding skin) and DRAW a clean eye in code at 4x supersample: sclera, clipped iris with radial gradient, pupil, 2 highlights, limbal ring, soft lid shadow, thick tapered upper lash + wing, thin lower lid, crease. Parameters: size, tilt, openness (blink 0-1), look direction, angry lid slant, happy arc.
- Mouth cover patch replaced by inpaint (natural skin shading) instead of a flat colour. 6 mouths now (added angry).
- Result: clean eyes with highlights, blink sequence works (5 frames), angry/sad/surprised read clearly.
- Remaining flaws: grey smudge from lid shadow outside the eye on blink, halo speckle where hair recolour meets brows, rectangular teeth on angry mouth, still front view only, ears/neck unchanged.
Files: parts/variants/var3.py, elias_variants_pass3.png, elias_blink.png

## Elias pass 4: mouth shape fix (user: "mouth shape is incorrect")
Cause: mouths were drawn horizontal on a head tilted ~9 degrees, with thin flat lips the colour of the skin. Fix: draw every mouth in the FACE's tilted frame (centre 361,358, tilt -9 deg, local u along the mouth, v perpendicular) at 4x supersample; build mouths from curves: lip line + upper lip (cupid bow dip) + fuller lower lip with highlight; separate shapes for neutral, sad (corners down, chin dimple), smirk (one corner up + cheek crease), angry (bared teeth, tooth gaps, corner tension lines), surprised (oval, teeth, tongue), laugh (open, upper teeth, tongue). Lip colour more saturated than the skin. Rule learnt: always measure head tilt/corner positions from the reference first and draw features in that rotated frame.
Files: parts/variants/var4.py, elias_variants_pass4.png, elias_mouths_zoom.png

## First full code-built character sheet: Marek Vale (from the Elias trace)
Layout = the template structure: name + 4 fields (Role, Mood, Visual Signature, Build) | traced full-body hero | 2x2 expression heads (calm, laughing, angry, surprised) | colour palette (sampled from the recoloured art) | 4 detail crops (neckline, cargo pocket, sleeve, sneaker). All built by parts/sheets/make_sheet.py from the traced hero (trace2.py at 2x) + var4 faces.
Changes from the source character (not a copy): hair brown -> navy, tee white -> teal, cargo brown -> olive, amber eyes, new mouths/expressions, new name/role.
Lessons: (1) recolouring by colour alone leaks into similarly-coloured background (paper beige = tee shadow). Flood fill bounded by the traced ink outline also leaks because the outline has gaps. A hand-placed silhouette polygon AND colour test works. (2) the eye-cover inpaint mask must stay clear of the brow (smudge). (3) detail crops should be cover-fit, not letterboxed. (4) Only the front view exists: no side/back turnaround, because there is no 3D or second drawing to trace.

## Casual walk from a single front drawing (Marek)
Cut-out puppet from one still: background removed by Lab distance to paper colour (cut.py), then layers legs (L/R, split at x=412), body (y<1180, feathered), head (y<345, feathered). Per-leg lift = shorten leg (scale y about hip) + 3.5 deg tilt; planted leg extends slightly; body bob 2x per step, sway, head counter-tilt/nod; scrolling lamp posts + hedges sell the motion. Cycle 1.3 s, 25 fps.
Limits: front view legs cannot really swing, so it reads as a casual shuffle-walk; arms stay in pockets; thin seam between legs when they separate. Real walk needs side view drawings.
Bug: premultiplied colour was multiplied by 255 twice -> white silhouette.

## Walk v2: warp, don't cut
Cutting a flat drawing into leg layers distorts it (hard seam, gap sliver, chopped edges, uneven leg thickness). Better: ONE image, one smooth displacement field (remap): foot lift = -lift * ((y-1050)/1050)^1.5 * 62px weighted by a smoothstep left/right mask; then one global affine for bob/sway/rotation. Premultiply alpha before remap, erode mask 2px to drop dashed trace halo.

## How code-driven / studio character generation really works (web research, Dec 2026)
- LLM-to-SVG (StarVector, CVPR 2025) writes SVG primitives from text or images; good for icons, logos, diagrams. Not for detailed anime characters. Optimisation methods (DiffVG, SVGFusion) are slow and mostly give simple art.
- Classic tracing (potrace, VTracer): colour quantise -> cluster -> trace boundaries -> bezier fit. Gives posterised/dashed edges on painterly art. That is what trace2.py does, and why our results look rough.
- Studio-style animation = LAYERS + MESH deformation (Live2D, Spine). Each part is an RGBA layer with a triangle mesh; moving mesh points deforms it. Hidden areas behind other parts must be painted in (occlusion completion).
- Newer pipelines generate that automatically: See-through (single anime image -> up to 23 semantic RGBA layers via SDXL LayerDiff + depth + SAM body parsing -> layered PSD), Textoon (text -> Live2D character in about a minute), Bunraku (single image -> layers + meshes + keypose offsets).
- So the winning recipe: diffusion makes the art, a layer-decomposition model splits it into parts with hidden regions filled, a mesh rig animates it. Hand-coded drawing or tracing alone will not reach studio level; our one-image warp walk lacks hidden-region layers and meshes.

## STANDING RULE (user, Dec 2026): research first, then build
Before ANY new generation/animation task: search the internet for the current best method and tools, then start. Goal is studio level, not best-effort code art.

## Studio pipeline chosen (researched)
1) image: strong generator or the user's real art (never my traced/code art as the source).
2) See-through (github.com/shitagaki-lab/see-through, Apache-2.0): 1 image -> up to 23 RGBA layers + depth order + PSD. VRAM: bf16 12-16 GB, group_offload ~10 GB, NF4 ~8 GB -> fits Colab T4. Models: layerdifforg/seethroughv0.0.2_layerdiff3d, 24yearsold/seethroughv0.0.1_marigold, 24yearsold/l2d_sam_iter2. Also a free HF Space demo (24yearsold/see-through-demo) and ComfyUI-See-through.
3) rig: StretchyStudio (browser auto-rig of the PSD), Anime2.5DRig (blink, lip-sync, hair physics), or Live2D.
4) turnaround: FLUX/SDXL + character LoRA or Kontext multi-view in ComfyUI.
Sandbox cannot reach huggingface (proxy 403) and has no GPU, so model steps run in colab/see_through_layers.ipynb (untested here).

## AUTOMATIC studio pipeline WORKS (Dec 2026)
Push an image to layers/in/ -> .github/workflows/layers.yml calls the free hosted See-through Space (24yearsold/see-through-demo, gradio_client, no key) -> layers/out/<name>/ gets the PSD, 15 RGBA layers (back hair, footwear, handwear, bottomwear, neck, topwear, ears, face, mouth, nose, eyelash, eyewhite, eyebrow, irides, front hair) + layers.json -> layers/walk.py rigs them into <name>_walk.mp4 automatically.
Space limits: output canvas is square-padded (768 default; 1280 worked), so a tall full-body figure only uses a narrow strip.
Rig tricks: pants+shoes = one smooth flow warp (foot lift); head group rotates about the neck bottom, hair lags; blink by squashing eyewhite/irides/eyelash; arm layer swings slightly.
Layer gaps to patch automatically: V-neck notch (fill skin colour under shirt from closing-minus-original), grey sleeve patch (lighten low-saturation grey in arm layer toward shirt mean).
Not yet: both arms are ONE layer and both legs ONE layer (use lr=1 split option for arms/eyes/ears), side/back views need extra input images.

## Research log (user-shared links, Dec 2026)
- PrivateLM (Flutter on-device GGUF LLM client): chat only, cloud needs keys. Not for art.
- Local Dream / FastSD CPU: offline Stable Diffusion (anime model Anything V5 supported) for phone/low-end PC; single images only.
- Open Higgsfield AI: UI over the muapi.ai API (key needed). Perchance: free, no API (browser only). Pollinations legacy endpoint: keyless GET image API, anonymous tier ~1 req/15 s, low-res, weak art -> layers/gen.py uses it as a fallback only; real art is better input for See-through.
- Free LLM API directories (cheahjs/free-llm-api-resources, awesome-freellm-apis): text for scripts only.
- "Full 3D cartoon with free AI (consistent characters + lip sync)": 4-step manual flow (ChatGPT master prompt -> images -> lip-sync clips -> CapCut). Same idea our app already has; consumer tools, not controllable.
- LIP SYNC for our pipeline: Rhubarb Lip Sync (free CLI, Win/Mac/Linux): audio -> timed mouth shapes A-F (+G,H,X); you must draw at least 6 shapes (Hanna-Barbera set). Plan: audio -> Rhubarb cues -> swap the See-through 'mouth' layer per cue (shapes drawn by code in parts/variants/var4.py) in layers/walk.py.
- "Create Long AI Animation Videos For Free (Consistent Characters)" (Mira AI): OpenArt-style flow: start frame -> video from timeline prompts -> grab last frame and extend. Consumer, credit-limited, not controllable. Takeaway we already follow: lock a character sheet first, then every shot reuses that same character (our layers/ parts do this exactly, with no drift).

## Lip sync (built, partly untested)
- `layers/talk.py`: Rhubarb cues JSON + audio -> standing idle video, mouth swapped per cue. Shapes X/A use the See-through mouth layer; B-H are drawn by code in the lip colour. `TWOS=1` holds every pose 2 frames (also in walk.py).
- `layers/say.py` + `.github/workflows/talk.yml`: put `layers/talk/<name>.txt` (optional first line `voice: en-US-GuyNeural`) -> edge-tts voice (fallback espeak-ng) -> Rhubarb -> video. Runs on push, in GitHub Actions.
- Verified locally: the renderer and all 9 mouth shapes with synthetic cues. NOT yet verified: Rhubarb download/run, edge-tts from the runner (unofficial service, can fail; the espeak fallback is robotic).

- Lip sync VERIFIED in Actions (2026-12-08): Rhubarb installed from the latest release, edge-tts voice worked (no fallback line in the log), 26 real cues over 5.9 s, `elias_carter_talk.mp4` committed.

## From the 4 tutorial videos (frames only, no transcript was possible)
- Turnaround sheets: front, side and back share the SAME horizontal guide lines (head top, chin, shoulders, waist, hips, knees, feet). Side view shows the spine as a ">" / "<" S-curve. So any turnaround we generate must be checked against shared guide lines.
- 360 head (Cartoon Animator): a head is NOT rotated, it is a set of pre-drawn angle sprites (front, 3/4, side, back) swapped per angle; a "4-angle setup" is the quick minimum. Plan: generate 4 head views per character, run See-through on each, swap by turn angle.
- 360 body (After Effects): the flat body is split into limbs/torso/head; turning = scale X of the parts plus re-ordering layers (far arm goes behind the torso). Our See-through layers can do the same, but arms/legs are single layers, so use the lr=1 split first.
- How cartoons are made: script -> storyboard -> voice recorded FIRST -> animatic -> rough animation -> clean-up -> colour -> sound -> edit. Animators match mouths to the recorded voice, which is exactly our order (voice -> Rhubarb -> mouth cues).

## Arm swing by nearest bone (built + verified on Elias, 2026-12-08)
- Idea taken from OCS (sleeeppy/OCS): split the single `handwear` layer by geometry, each pixel goes to the nearest shoulder->hand segment, then each side is skinned (rotation about its shoulder, falloff so the shoulder stays fixed) plus a small vertical foreshortening, opposite phase left/right. Env ARM_ROT (deg, default 7) and ARM_FS (default .05).
- Guard: if the arm layer is ONE connected piece (hands joined, e.g. Elara holding a bread/orb) the swing is skipped, otherwise the prop layer would stay behind.
- Tried-but-wrong guard: comparing hand gap to shoulder gap (Elara's hands measured wider than her shoulders).
- Rigby2D (public beta desktop/web app) shows no documented headless mode, so it can't be automated here; Stretchy Studio imports See-through PSDs in a hosted editor but only Spine JSON export is documented. Both stay manual tools for the user to try.

## In the app (2026-12-08)
- `rigplayer.js` + page `page-rigs` in index.html (button on the story page: "Character rigs"): JS canvas port of walk.py/talk.py. Loads `layers/out/<name>/layers.json` + PNGs, walk cycle, stand/idle, talk with Rhubarb cues + audio, or amplitude lip sync from ANY audio file (WebAudio analyser), blink, on-twos checkbox. Offline, no AI on the phone.
- Verified in headless Chrome (desktop): both characters load, walk 2-4 ms/frame, all 9 mouth shapes draw, cue playback and amplitude lip sync produce mouth codes. NOT verified on a real Android phone (speed, file picker, sound).
- APK build copies layers/index.json + each character's layers.json, PNGs, cues and voice wav into assets (no PSDs, no mp4). `layers/make_index.py` writes the index.
- Neckline fill must be drawn UNDER the neck layer (over it, it paints a flat block on the neck).
- WebView note: use XHR (not fetch) for local JSON; fetch does not support file://. getImageData works because the WebView has universal file access on.

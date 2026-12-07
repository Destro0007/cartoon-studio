# Anime Fight Animation -> Procedural 2D Engine Numbers

Basis: 24 fps timeline. Web sources (below) confirm the qualitative conventions (smear = ~1 frame,
impact frames = stylised monochrome accents, holds = "a few frames", timing = spacing of frames).
They give almost no frame tables, so the NUMBERS here are synthesized production heuristics
(commonly cited ranges from animation practice, fighting-game frame data, and anime on-2s/3s habits).
Treat as tunable defaults, not measured facts. Frame = 1/24 s = 41.7 ms. "t" = timeline frames at 24 fps.

## 1. Core timing model
- Anime shoots mostly on 3s (8 drawings/s) for normal action, on 2s (12 dps) for fast/hero action, on 1s (24 dps) only for peak moments (smear, hit frame, big camera move). Dialogue/idle often on 3s-4s.
- Engine rule: pose_hold = 3 for walk/idle/recovery, 2 for attacks/dodges, 1 for the 1-3 frames around contact.
- Mixed timing: slow in/out (long holds 3-4) then fast burst (1s-2s) gives "snap". Contrast matters more than raw speed.
- Hold frames: freeze on contact ("hit stop"/"impact hold") 2-6 frames; extreme finishers 8-12. Anticipation hold 1-3 extra frames before a big strike makes it read.
- Rule of thumb: anticipation 25-40% of action total, strike (fast part) 10-20%, follow-through+recovery 40-60%. Big/heavy attacks lengthen anticipation and recovery, NOT the strike.
- Strike is almost always 1-3 frames of travel; the readable "speed" is the smear + held end pose.

## 2. Frame counts per action (24 fps timeline frames)
Columns: Antic = windup, Act = fast strike/travel to contact, Hold = contact hitstop, Recov = follow-through + return.

| Action | Antic | Act | Hold | Recov | Total | Notes |
|---|---|---|---|---|---|---|
| Jab / light punch | 3-4 | 2 | 2-3 | 5-6 | 12-15 | arm extends over 1-2 frames, 1 smear |
| Straight / heavy punch | 6-8 | 2-3 | 3-5 | 8-12 | 19-28 | torso twist, rear foot pivots, 1-2 smears |
| Haymaker / finisher punch | 10-14 | 2-3 | 6-10 | 12-18 | 30-45 | big pull-back, impact frame, camera push |
| Kick (roundhouse, light) | 5-6 | 3 | 3 | 8-10 | 19-22 | arc sweep, smear 1-2 f |
| Kick (heavy/spin) | 8-12 | 3-4 | 4-6 | 12-16 | 27-38 | body rotation leads, leg arc smear |
| Sword slash (quick) | 4-6 | 2 | 2-3 | 6-9 | 14-20 | smear arc 1-2 f, blade trail 3-5 f fade |
| Sword slash (heavy/overhead) | 8-14 | 2-3 | 4-8 | 12-20 | 26-45 | hold sword high, drop-in, long settle |
| Thrust / stab | 4-6 | 2 | 3-4 | 6-8 | 15-20 | stretch/smear along axis |
| Jump (takeoff) | 4-6 (crouch) | 3 (launch) | - | - | 7-9 | squash 2-3 f, stretch on launch |
| Jump (air time) | - | 14-24 | apex hold 2-3 | - | 16-27 | parabola; apex slowest (on 3s) |
| Landing | - | 1-2 contact | - | 5-8 (squash+rise) | 6-10 | squash 2-3 f, dust puff, small shake |
| Heavy landing / crater | - | 1 | 3-6 | 10-16 | 14-23 | big squash, shockwave, shake 8-12 f |
| Dash / sidestep dodge | 2-3 | 3-4 (blur travel) | - | 5-8 | 10-15 | afterimage, 1 smear, low anticipation |
| Backflip / big evade | 4-5 | 10-14 | apex 2 | 6-8 | 22-29 | arc path, trail |
| Block (raise guard) | 1-2 | 2 | impact 2-3 | 6-8 | 11-15 | recoil slide back |
| Hit reaction (light) | 0 | 2-3 (snap away) | 2-3 | 6-9 (settle) | 10-15 | recoil 10-25% body height, flinch head first |
| Hit reaction (heavy) | 0 | 3-4 | 4-6 | 10-14 | 17-24 | body bends, hair/cloth overshoot |
| Knockdown (fly + slam) | 0 | 8-16 flight | 3-4 on ground | 12-20 (bounce+settle) | 25-45 | 1-2 bounces; flight on 2s; slam = shake |
| Get-up | 6-10 (roll/push) | 6-8 | - | 6-8 | 18-26 | slow start, fast finish |

Follow-through / overlap offsets (secondary motion): hair, cloth, scarf lag primary by 2-4 f, overshoot 10-20% then settle over 6-10 f. Weapon lags wrist 1-2 f.
Hitstop split: attacker and victim freeze together (global time scale 0 for N f); add 1-2 f tiny vibration (+/-1-3 px) on the victim during the hold.

## 3. Motion arcs and smears
- Limb/weapon paths follow arcs (quadratic/cubic Bezier through windup -> contact -> follow-through), never straight lines, except thrusts and projectiles.
- Arc radius = limb length; slash arc sweeps 90-200 deg in 1-2 frames; spin kicks 180-270 deg.
- Smear types: (a) elongation (stretch drawing along path 150-300% of normal length, tapering), (b) multiples (2-3 ghost copies at 30-50% opacity spaced along path), (c) arc streak/blade swoosh (crescent shaped, thick middle, tapered ends).
- Smear duration: 1 frame (max 2). Place it on the in-between of anticipation pose and contact pose; never on the contact pose itself.
- Engine recipe: for frame f_s, render the limb as stretched polygon from pos(t0) to pos(t1) with t1-t0 = 1 frame of travel plus 50%.
- Spacing: ease so travel per frame grows 1x, 2x, 4x(smear), then 0 at contact (instant stop). Overshoot 5-10% then 1-2 f settle back.

## 4. Impact frames (inverted / flash)
Used at contact of heavy hits, finishers, 1-3 frames at 24 fps; on 1s timing even when scene is on 2s/3s.

| Recipe | Frames | Description |
|---|---|---|
| Flash white | 1 | full white fill (or 90% white screen overlay) then straight back to scene |
| Invert flash | 1-2 | invert colours (R,G,B -> 255-x) of the whole frame, add high-contrast threshold |
| Hard B/W silhouette | 1-2 | threshold to 2 tones, black strokes on white (or reverse), speed lines emphasised along strike direction |
| Colour accent | 1-2 | flat saturated bg (red/yellow/magenta) + black silhouette |
| Sequence (heavy) | 3-5 total | e.g. [white 1][invert 1][black/white drawing 2][normal hit pose hold 3] |
| Drawing-swap impact | 1 | exaggerated hand-drawn pose (stretched, perspective-distorted fist/blade, cropped) replaces rig frame |

- Alternate flash/invert on consecutive frames for combos (max 3 flashes per second to avoid strobe discomfort; offer reduce-flash setting).
- Impact frame goes AT the first contact frame, followed by hitstop hold (2-6 f) with the normal pose.
- Screen-space radial lines (white on black or black on white) drawn from the contact point, 8-16 spokes, length varying 40-100% of screen diagonal.

## 5. Speed lines and impact effects
| Effect | Spec |
|---|---|
| Speed lines (linear) | 6-20 thin lines parallel to travel direction, length 20-60% screen, random offset, drawn for 2-4 f on 1s/2s, jitter position each frame (re-randomise on 2s) |
| Speed lines (radial/focus) | 20-60 lines from point outward (or inward converge), width tapering to 0 at the tail; 2-6 f; used for charges/powerups |
| Impact star/burst | spiky polygon 8-14 points, scale 0.2 -> 1.2 -> 1.0 in 3 f, fade 3-4 f, white core + coloured rim |
| Shock ring | circle/ellipse expanding scale 0.3 -> 2.0 over 6-10 f (ease-out), alpha 1 -> 0, stroke width 12 -> 1 |
| Dust/debris puff | 4-8 blobs, burst outward, ease-out 8-14 f, on 2s, fade last 4 f |
| Debris chunks | 6-20 shards, ballistic arc with gravity (~1.5-2.5 screen heights/s^2 in px scaled), spin, 20-40 f |
| Blade trail/slash arc | crescent 3-5 f life, alpha 1 -> 0 linear, white/cyan core + colour glow; thickness peak at middle |
| Afterimages (dash) | 3-5 ghosts spaced every 2 f, alpha 0.5 -> 0.1, tint to team colour |
| Screen vignette/colour pulse | 2-4 f of tint (red for damage, white for crit) at 20-35% alpha |
| Hit sparks | 3-8 short lines radiating, life 3-5 f, on 1s |
| Ground crack | line polygon growing outward over 3-4 f then static 10+ f |
| Onomatopoeia text (optional) | pop scale 0 -> 1.3 -> 1.0 in 3 f, rotate +/-5-12 deg, hold 8-12 f, fade 3 f |
- Effects are drawn on 2s even when characters are on 3s; impact-adjacent effects on 1s.
- Held effect shapes "boil" (wiggle +/-1-2 px or re-draw outline) every 2 f to look hand-drawn.

## 6. Camera moves (24 fps timeline)
| Move | Duration | Spec |
|---|---|---|
| Hit shake (light) | 4-6 f | amplitude 3-6 px (at 1080p), decay linear, mostly along strike axis |
| Hit shake (heavy) | 8-12 f | amplitude 10-24 px, decay exponential (x0.8/frame), add 1-2 deg roll |
| Landing/quake shake | 12-24 f | 6-16 px, low freq (every 2 f new offset), vertical-biased |
| Shake style | - | random offsets re-sampled every 1-2 f (on 2s feels anime), not smooth noise |
| Push-in (impact) | 6-12 f in, hold, 8-12 out | scale 1.0 -> 1.08-1.2, ease-out; or snap in 2 f (scale 1.1) at hit then slow drift |
| Slow push (tension) | 48-96 f | scale 1.0 -> 1.05-1.1, linear/ease-in-out |
| Pull-back/reveal | 12-24 f | 1.0 -> 0.85-0.9, ease-in-out |
| Whip pan | 4-8 f | pan 0.5-1.5 screen widths, ease-in-out (peak speed mid), add horizontal motion blur / speed streaks, 1-2 blurred frames at peak, cut/swap target at peak |
| Tracking pan (follow dash) | 8-16 f | camera x follows subject with 3-6 f lag, ease-out |
| Dutch angle (tilt) | snap 2-4 f in, hold 12-48 f | roll 5-15 deg (20 max), ease-out; return 6-10 f |
| Zoom punch (crash zoom) | 3-5 f | scale 1.0 -> 1.3-1.6, ease-in (accelerating), often cuts to impact frame |
| Freeze/hold camera | 2-6 f | zero movement during hitstop; resume with 2 f snap |
| Slow-mo | 12-36 f | time scale 0.25-0.5 on 3s-4s, then snap back to 1.0 |
- Always shake AFTER the impact frame, not before. Combine: impact frame (1-2 f) -> hitstop (3-5 f, camera frozen but shake begins) -> shake 8 f + push 8 f.
- Parallax: bg layers move 0.6-0.9x, fg 1.2x during pans/whip pans.

## 7. Easing curves
Cubic-Bezier control points (CSS convention x1,y1,x2,y2). t normalised 0..1.

| Use | Curve | Notes |
|---|---|---|
| Anticipation windup | ease-out (0.2, 0.7, 0.4, 1) | slow arrival at windup extreme |
| Strike | ease-in (0.7, 0, 1, 0.5) or nearly linear->instant | accelerate, hard stop at contact (no ease-out) |
| Overshoot settle | easeOutBack (0.34, 1.56, 0.64, 1) | 5-12% overshoot |
| Recovery | ease-in-out (0.45, 0, 0.55, 1) | gentle return |
| Jump up | ease-out quad (0.33, 1, 0.68, 1) | decelerate to apex |
| Fall | ease-in quad (0.32, 0, 0.67, 0) | gravity |
| Squash recover | easeOutElastic / damped spring: 2-3 oscillations, decay 0.5/cycle, 8-12 f | |
| Hit recoil | easeOutExpo (0.16, 1, 0.3, 1) | fast away, long slide |
| Camera push | easeOutCubic (0.33, 1, 0.68, 1) | |
| Camera whip pan | easeInOutQuart (0.76, 0, 0.24, 1) | sharp peak speed |
| Fades | linear or easeOutQuad | effects |
- Parabolic jump: y(t) = v0*t - 0.5*g*t^2; pick air time T (frames) and height H: g = 8H/T^2, v0 = 4H/T (T in seconds). Typical H = 1.0-1.5 body heights, T = 0.6-0.9 s (14-22 f).
- Step-quantise: sample curves only at drawing times (every 2 or 3 f) to get "on 2s/3s" feel; keep 1s for strike/camera snaps.
- Spring params (damped): freq 6-10 Hz, damping ratio 0.35-0.6 for squash/hair; 0.8-1.0 for UI-like settles.

## 8. Quick combo template (heavy punch, 24 fps, frame indices)
| f | Event |
|---|---|
| 0-7 (on 2s) | anticipation: lean back, fist pulled, squash 5% |
| 6-7 | hold last windup pose 2 f |
| 8 | smear frame (arm stretched 200%), speed lines start |
| 9 | impact frame (flash white or invert), 1 f |
| 10 | contact pose, victim hit pose, burst effect scale 0.3 |
| 10-14 | hitstop (both frozen, victim jitter +/-2 px, camera frozen) |
| 14 | camera shake 8 f (amp 14 px, x0.8 decay), push 1.0 -> 1.1 over 8 f |
| 14-20 | victim recoil, easeOutExpo slide 80 px, hair overshoot |
| 14-28 (on 3s) | attacker follow-through + recovery to stance |
| 28-40 (on 3s) | victim settle, dust puff, shock ring finished |

## 9. Safety / tuning
- Provide global scales: timeScale, shakeScale, flashEnabled (photosensitivity), effect density.
- Randomise within ranges per hit (+/-10%) to avoid mechanical repetition; keep strike length constant.

## Sources (read for qualitative support; numbers above are synthesized)
- Smear frames: Bloop Animation, "The Art of Smear Frames" https://www.bloopanimation.com/the-art-of-smear-frames/ (site content (c) Bloop; facts only, no text reused)
- Impact frames: 80.lv, "Learn how to add accents to your animations with impact frames" https://80.lv/articles/learn-how-to-add-accents-to-your-animations-with-impact-frames (c) 80 Level; description only
- Melee attacks: Slynyrd Pixelblog 9 https://slynyrd.com/blog/2018/9/8/pixelblog-9-melee-attacks (c) Raymond Schlitter; descriptions only
- Search hits consulted by title only (not fetched): Toon Boom timing principle https://learn.toonboom.com/modules/animation-principles/topic/timing-principle ; Game Developer "12 principles of animation in video games" https://www.gamedeveloper.com/production/the-12-principles-of-animation-in-video-games ; 80.lv Guilty Gear-style combo https://80.lv/articles/animating-guilty-gear-inspired-fighting-game-combo-in-maya/ ; Pluralsight timing & spacing https://www.pluralsight.com/resources/blog/software-development/character-animation-fundamentals-timing-spacing ; cg-wire https://blog.cg-wire.com/engaging-animation
- Easing curve values: standard easings.net / CSS cubic-bezier conventions (MIT-style, widely reimplemented; Penner easing functions are BSD).
- Licences: all pages above are (c) their authors; no text/images copied. Reproduced ideas are uncopyrightable techniques. Cite as inspiration only.

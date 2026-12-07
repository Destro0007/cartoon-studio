# 2D stick-skeleton pose numbers (web-sourced + labelled estimates)

CONVENTION: angles in degrees from vertical (down = 0). + = segment points forward (facing direction), - = backward.
Thigh angle = hip flexion (trunk upright). Shin angle = thigh angle - knee flexion.
Tags: [SRC] number taken from a fetched page; [DER] derived from [SRC] by the convention above; [EST] animation-convention guess, NO web source found. Treat [EST] as starting values to tune by eye.
Upper-arm: + = forward/up swing. Forearm given as absolute from vertical. Torso lean + = forward.

## 1. Walk cycle (leg numbers from gait biomechanics; arms/torso are EST)
| Frame | Thigh | Shin | Upper-arm | Forearm | Torso lean | Head | Notes |
|---|---|---|---|---|---|---|---|
| Contact (heel) | +30 [SRC hip 30 flex] | +30 [DER knee ~0] | -25 [EST] (opp. leg) | -10 [EST] | 2 [EST] | 0 | knee near full extension |
| Down/loading | +20 [DER] | +5 [DER knee flex 10-15 SRC] | -15 [EST] | -5 [EST] | 2 | 0 | body lowest |
| Passing (midstance) | 0 [DER] | 0 [DER] | 0 [EST] | +10 [EST] | 2 | 0 | body highest |
| Terminal stance | -12 [SRC hip ext 10-15] | -15 [DER] | +25 [EST] | +35 [EST] | 2 | 0 | heel rises, ankle plantarflex starts |
| Toe-off / pre-swing | -10 [SRC] | -50 [DER, knee ~40 EST] | +25 [EST] | +35 | 2 | 0 | ankle plantarflex 15-20 [SRC] |
| Mid swing | +15 [DER] | -45 [DER knee flex ~60 SRC max] | 0 | 10 | 2 | 0 | max knee flex ~60 [SRC] |
| Late swing | +30 [SRC] | +30 [DER] | -25 | -10 | 2 | 0 | returns to contact |
Whole-cycle hip range: ~30 flex to ~10 ext [SRC]. Walk torso lean is near-vertical.

## 2. Run cycle (leg numbers from running biomechanics page; torso/arms EST)
| Frame | Thigh | Shin | Upper-arm | Forearm | Torso lean | Head | Notes |
|---|---|---|---|---|---|---|---|
| Contact | +50 [SRC hip ~50] | +10 [DER knee ~40 SRC] | -40 [EST] | +60 [EST] | 8-12 [EST] | 0 | foot lands under/just ahead of hip |
| Midstance (down) | +10 [EST] | -20 [EST] | 0 | 80 [EST] | 10 | 0 | max knee bend |
| Toe-off | -10 [SRC hyperext ~10] | -50 [DER knee ~40 SRC] | +50 [EST] | 70 | 10 | 0 | |
| Mid swing (peak tuck) | +40 [EST] | -85 [DER knee max ~125 SRC] | +40 | 80 | 10 | 0 | heel near butt |
| Late swing | +55 [SRC hip ~55] | +10 [EST, extending] | -40 | 60 | 10 | 0 | |
Sprint = increase lean to 15-25 [EST]; jog = reduce thigh/shin ranges ~30% [EST].

## 3. Punch (jab / cross) - NO numeric source retrieved (boxing search returned papers, not fetched). All EST.
| Frame | Torso lean | Torso twist | Front upper-arm | Front forearm | Rear upper-arm | Rear forearm | Front thigh/shin | Rear thigh/shin | Head |
|---|---|---|---|---|---|---|---|---|---|
| Guard | 5 | 0 | -30 | 150 (fist at chin) | -30 | 150 | +15 / -5 | -20 / -30 | 0 |
| Jab windup | 8 | 5 | -20 | 160 | -30 | 150 | +20/-5 | -20/-30 | 0 |
| Jab extend | 10 | 15 shoulders | +85 (near horizontal) | +85 (straight) | -30 | 150 | +25/0 | -20/-30 | +5 |
| Cross windup | 5 | -10 | +20 | 150 | -40 | 160 | +15/-5 | -25/-35 | 0 |
| Cross extend | 12 | 40 hips+shoulders | +20 | 150 | +85 | +85 | +10/0 | -10 (heel up, pivot) | +5 |
| Recover | 5 | 0 | ->guard | | ->guard | | | | 0 |
Key rule [EST]: fully straight arm at impact, shoulder rotates forward, rear heel lifts for cross.

## 4. Roundhouse kick (impact values measured: Muay Thai / Karate / Taekwondo, PMC5571909)
Measured: max knee flexion in chamber 99/99/96; knee flex at impact 43/15/16; hip flexion at impact 25/39/35; hip abduction at impact 53/50/51; hip internal rot at impact 10/8/15.
| Frame | Kick thigh | Kick shin | Support thigh/shin | Torso lean | Arms | Head |
|---|---|---|---|---|---|---|
| Stance | +15 | -10 | -10/-20 | 5 | guard (upper-arm -30, forearm 150) | 0 |
| Chamber | +60-70 [EST, knee flex ~96-99 SRC] | -30 [DER] | 0/0, foot pivots 90-180 | 5-10 back | counter-balance | 0 |
| Extension / impact | +35-40 [SRC hip flex 35-39] sideways raised: abduction ~50 [SRC] | +20 [DER knee flex 15] (nearly straight, ~horizontal in side view) | 0 (heel up) | -15 to -25 (lean AWAY) [EST] | opposite arm back -60, other guard | 0 |
| Recoil | +60 | -30 | 0 | -5 | guard | 0 |
| Land | +15 | -10 | | 5 | guard | 0 |
Note: in 2D side view, impact thigh looks near-horizontal (+75..+90) because abduction ~50 + flex ~35 combine; use +80 for stick view [EST].

## 5. Flying kick (EST only; no web number found)
| Frame | Torso lean | Lead thigh | Lead shin | Rear thigh | Rear shin | Arms | Head |
|---|---|---|---|---|---|---|---|
| Crouch/takeoff | +20 | +60 | -60 | -10 | -40 | upper -40 swing back | 0 |
| Air tuck | 0 | +70 | -60 | +40 | -90 | forearm 90 near chest | 0 |
| Impact | -50 to -60 (reclined) | +85 (horizontal) | +85 (straight) | -20 | -40 (bent behind) | upper +50/-40 balance | -10 |
| Descent | -20 | +40 | +10 | -10 | -30 | | 0 |
| Land | +20 | +50 | -50 | knee flex 90 | | | |

## 6. Sword slash (EST only)
| Frame | Torso lean | Torso twist | Lead upper-arm | Lead forearm | Rear thigh/shin | Front thigh/shin | Sword angle |
|---|---|---|---|---|---|---|---|
| Ready | 5 | 0 | -20 | 120 | -15/-25 | +20/-5 | ~120 (point up-forward) |
| Windup (overhead) | -10 | -20 | +170 (up/back) | 200 | -20/-35 | +20/-5 | ~200 (behind head) |
| Mid-slash | +10 | +20 | +90 | 90 | -15/-20 | +30/0 | 90 (horizontal) |
| Follow-through | +25 | +45 | +20 (down/across) | 20 | -10/-30 | +40/+10 | ~0 to -30 (down-across) |
| Recover | 5 | 0 | -> ready | | | | |
Diagonal cut: rotate arc plane ~45 [EST].

## 7. Jump / land. Landing measured: peak knee flex ~70 to 98, peak hip flex ~54 to 83 (drop-jump landings, PMC4839612; no trunk/IC values on page).
| Frame | Thigh | Shin | Upper-arm | Torso lean | Head | Notes |
|---|---|---|---|---|---|---|
| Anticipation (crouch) | +60 [EST] | -30 | -40 (swing back) | +30 | +10 | knee flex ~90 [EST] |
| Takeoff | -5 | -5 (fully extended) | +150 (up) | 0 | 0 | |
| Apex | +40 | -40 (tuck) | +100 | 0 | 0 | |
| Landing contact | +10 | +5 | +40 | +10 | 0 | near-straight legs |
| Landing absorb | +55 [DER hip 54-83 SRC] | -30 [DER knee 70-98 SRC] | +30 | +35 [EST] | +10 | peak compress |
| Recover | 0 | 0 | -10 | 0 | 0 | |
Timing rule [EST]: anticipation 3-4 f, air 6-10 f, absorb 2 f, recover 3 f at 24 fps.

## 8. Fall / knockdown (EST only)
| Frame | Torso lean (from vert., - = back) | Thigh | Shin | Upper-arm | Forearm | Head | Notes |
|---|---|---|---|---|---|---|---|
| Hit | -15 | +10 | 0 | +60 | 60 | -25 (snaps back) | impact |
| Stagger | -30 | -20 | -30 | +80 | 90 | -15 | feet slide |
| Airborne | -70 | +20 | -40 | +120 | 100 | -20 | |
| Hit ground | -90 (horizontal) | +40 | -30 | +100 | 100 | -45 | bounce |
| Rest (lying) | -90 | +10 | +10 | +30 | +30 | -90 | |
Bounce: 10-15 deg lift of torso for 2 frames.

## 9. Body proportions (heads tall) - SRC: justcolor.net manga tutorial
| Type | Heads tall | Source |
|---|---|---|
| Chibi | ~3 | SRC justcolor |
| Child | ~4 | SRC justcolor |
| Pre-teen (12-16) | ~5 | SRC justcolor |
| Teen / young adult (16-30) | ~6 | SRC justcolor |
| Adult | ~7 (realistic; anime heroic 7.5-8.5 [EST]) | SRC justcolor |
Qualitative [SRC easydrawingguides, Clip Studio]: older = wider shoulders, proportionally taller; adult hands/feet bigger; male: V torso, shoulders wider than hips; female: hips wider than chest/waist curvier; female teen drawn like adult female; male teen like adult but slightly taller.
Numeric segment ratios (NO web source gave them; EST in head units, 7-head adult): chin to crotch/mid-body at 3.5 heads; shoulder width male 2.0-2.5 heads, female 1.5-2.0, teen 1.5-1.8, kid 1.0-1.2, muscular 2.5-3.0; upper arm 1.3, forearm 1.1, hand 0.75; thigh 1.8, shin 1.7, foot 1.0; torso (shoulder to crotch) 2.5. Kid: legs ~1.6 heads total each; limbs shorter relative to head; head wider relative to shoulders. Muscular: wider shoulders (3 heads), thicker limbs, same lengths.

## 10. Anime face rules (SRC animeoutline.com, all relative)
- Eyes: spacing = width of one eye between them; placed BELOW horizontal midpoint of head; irises vertically stretched; eye shape an oval.
- Nose halfway between top of eyes and chin bottom; mouth slightly above midpoint between nose and chin; brows just above eyes.
- Ears: top a little below eyes, bottom a little below nose; ear height = eye-top-to-nose distance.
- Head: three simple shapes; adjust face length by stretching first two shapes, third circle fixed. Jaw/chin: no numbers given (EST: pointed small chin for teen/female, wider squarer jaw for adult male; kid: round, chin high and short).
- Eye size EST: kid/chibi eye height ~ 1/4 of face height; teen ~1/5; adult male ~1/7-1/8 (narrower).
- Hair mass: build as a cap shape slightly larger than skull (EST ~1.1-1.2x); forehead clumps point down, side clumps wrap head and curve inward at bottom (short hair), hang straight (long hair); top hair follows skull then fans out at shoulders. Draw ears position first so hair volume is right.

## Source URLs
- https://en.wikipedia.org/wiki/Lower-limb_walking_pattern (walk hip/knee/ankle)
- https://www.physio-pedia.com/Running_Biomechanics (run angles)
- https://pmc.ncbi.nlm.nih.gov/articles/PMC5571909 (roundhouse impact/chamber angles)
- https://pmc.ncbi.nlm.nih.gov/articles/PMC4839612 (landing peak knee/hip flexion)
- https://www.justcolor.net/?p=9953 (heads tall by age)
- https://easydrawingguides.com/how-to-draw-anime-body-proportions/ (qualitative proportions)
- https://tips.clip-studio.com/ja-jp/articles/7059?org=1 (age proportions, qualitative)
- https://www.animeoutline.com/how-to-draw-anime-face-structure/ (face/hair rules)
- Found but not fetched (punch kinematics): https://clok.uclan.ac.uk/3757/1/piorkowski-et-al-2011-punch-kinematics.pdf , https://pmc.ncbi.nlm.nih.gov/articles/PMC7739747
GAPS: punch, flying kick, sword slash, fall, segment ratios, jaw, eye size have no numeric web source.

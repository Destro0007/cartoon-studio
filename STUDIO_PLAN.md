# Cartoon Studio: the product (as described by Gulzar, 2026-12-08)

Open the app -> **Log in with GitHub** (device flow: app shows a code, user approves on github.com, picks the account) -> paste a
**detailed story**: characters, art style, camera, backgrounds -> **agents** (departments) build the characters and the episode
-> studio-level result, **no frame-rate lag**. Free. The user does not do manual steps.

## Architecture
- Login: GitHub **device flow** with a GitHub App (client ID only, no secret in the app). Permissions on the studio repo only:
  Actions (write), Contents (write), Models (read). One-time: the owner creates the GitHub App and pastes its Client ID.
- Heavy work runs in the **user's own GitHub Actions** (their minutes; free on public repos). The app dispatches workflows,
  shows progress by polling runs, and gets results (mp4, layers, cues) from the repo.
- "Agents" = departments with roles and rules (Director, Casting, Art, Layers/Rig, Voice, Camera, Background, Editor, QA).
  Their brain = a language model via **GitHub Models** (free, rate limited, uses the GitHub token) + our rule-based
  departments (studio.js) + the learnings files (LEARNINGS.md, STUDIO_STANDARDS.md) as their written "training".
- Pipeline per character: art (uploaded or generated) -> See-through layers -> rig -> voice -> Rhubarb mouth cues.
- Pipeline per episode: story -> shot list (JSON) -> user approves -> render in cloud -> MP4 -> play in app.

## No-lag rule
- Final episodes are rendered in the cloud to MP4, so playback is a normal video (no live computation).
- Live preview (rig player) is low resolution and capped at 25 fps, with a frame-time budget; heavy pixel warps get cached.
- Test on a real phone before claiming smooth.

## Honest limits
- New characters on demand depend on free hosted GPU quota (small, slow) -> best quality comes from user-supplied art.
- No model training happens; "trained" means written knowledge the agents read.
- Fights/turns need turnaround views (CharacterGen idea) or a big GPU video model (Wan-Animate-2); not available yet.

# Agent system rules (from Gulzar's "Multi-Agent AI Animation Studio" spec v2.0, mapped to what runs free)

Spec text received was cut off at Department 12 (Effects); Departments 12-15 and later sections are not yet seen.

## Kept as-is (architecture)
- Hierarchy, never 1000 reports to one: Studio Director -> Department Director -> Sequence Supervisors -> Shot Leads -> Workers; 5-12 reports each.
- "Agent" = a temporary job instance, created when work exists, stopped when result is accepted/rejected. Not 1000 live models.
- Decide per shot / pose / phoneme / keyframe, never one agent per final frame (flicker).
- Structured in/out contract for every agent: ids, objective, locked constraints, expected schema, rubric, cost limit -> status, result,
  assumptions, confidence 0-1, scores, risks, follow-up jobs, version, seed, timestamps.
- Agents edit only their own fields; outputs are new versions; approved assets are never overwritten; agents never approve own work;
  separate QA agent verifies; low confidence -> review; repair only failed time ranges.
- One stage coordinate system; integer-tick timing (48,000/s); human gates at script, character, animatic, shot, final.
- Lip-sync: per line, viseme blending (not snapping), M/B/P closure, F/V teeth, jaw from vowel energy, no mouth motion in pauses.

## How it maps to free hardware (honest)
- Logical capacity can be large (jobs in a queue file). Real concurrency: GitHub Actions matrix = max 256 jobs per run, 20 concurrent on Free plan.
- LLM-backed agents (Directors, Leads, QA critics) share GitHub Models free limits (~15 requests/min on low tier) -> tens of LLM calls per episode, not thousands.
- Most "workers" must be deterministic code (Rhubarb phonemes, curves, rig math, ffmpeg) run in batches; many logical workers = one script over many items.
- 15,000+ workers with real AI each is not possible free. The structure, contracts and QA gates are what we build.

## Build order
1. Contract + job queue JSON (agents/contract.py)  2. Story/Director -> shot list (agents/director.py, done; model call still failing, rules fallback works)
3. Voice+lip-sync dept (Rhubarb, done for single character)  4. Camera dept (rule-based shot/camera plans)  5. QA agents (frame/lag/continuity checks)  6. Render.
GitHub Models from the Actions runner: both /catalog/models and /inference/chat/completions return HTTP 200 text/plain 'OK' with GITHUB_TOKEN (Models: read confirmed in the job permissions). The runner network appears to stub this host, so the Director keeps the rule-based fallback. Route to try: call models.github.ai from the phone with the user's own login token.

"""Rule-based Director (no model): story text -> shot list. Splits sentences and 'then/and then' beats, finds who is in each shot,
pulls quoted dialogue, picks a camera from the action verbs, tracks location changes, and sets duration from the words."""
import re
CAM = [(r"\b(run|runs|ran|chase|chases|chased|race|races|sprint|follow|follows)\b", "tracking truck"),
       (r"\b(fight|fights|punch|punches|kick|kicks|strike|strikes|clash|clashes|attack|attacks)\b", "fast drift, handheld"),
       (r"\b(find|finds|found|notice|notices|reveal|reveals|glow|glows|glowing|appear|appears|mark)\b", "slow push-in"),
       (r"\b(see|sees|saw|look|looks|stare|stares|watch|watches|realize|realizes)\b", "push-in close-up"),
       (r"\b(challenge|challenges|confront|confronts|argue|argues|face|faces|stand|stands)\b", "slow push-in, two-shot"),
       (r"\b(walk|walks|walked|enter|enters|arrive|arrives|leave|leaves|approach|approaches)\b", "slow truck")]
PLACES = r"\b(?:at|in|on|inside|outside|into|onto|to)\s+(?:the\s+|a\s+)?([a-z][a-z \-]{2,30}?)(?=\s+(?:at|when|while|as|and|then|but|with)\b|[,.;]|$)"
TIME = r"\b(dawn|morning|noon|afternoon|dusk|evening|sunset|night|midnight)\b"
def plan(brief):
    names = [c["name"] for c in brief.get("characters", []) if c.get("name")]
    story = re.sub(r"\s+", " ", brief.get("story", "")).strip(); default_bg = brief.get("background", "")
    beats = []
    for sent in re.split(r"(?:(?<=[.!?।])|(?<=[.!?।][\"”]))\s+(?=[A-Z\"“])", story):
        for part in re.split(r"\s*(?:;|,\s*then\s|\bthen\b|\band then\b)\s*", sent):
            if part.strip(" .!?"): beats.append(part.strip())
    shots, last_chars, bg = [], names[:1], default_bg
    for b in beats:
        dlg = " ".join(re.findall(r"[\"“]([^\"”]+)[\"”]", b)); action = re.sub(r"[\"“][^\"”]+[\"”]", "", b).strip(" ,.:") or b
        who = [n for n in names if re.search(r"\b" + re.escape(n) + r"\b", b, re.I)]
        if not who: who = last_chars
        pm = re.search(PLACES, b.lower()); tm = re.search(TIME, b.lower()); place = None; est = False
        if pm:
            pl = pm.group(1).strip()
            if not re.match(r"(his|her|their|my|its|your|our|him|them|it)\b", pl) and not any(pl.startswith(n.lower()) for n in names) and len(pl.split()) <= 4:
                place = re.sub(r"\s+(?:at|in)\s+" + (tm.group(1) if tm else "~~"), "", pl)
        if place: bg = place + ((" at " + tm.group(1)) if tm and tm.group(1) not in place else "")
        elif tm and bg: bg = re.sub(TIME, tm.group(1), bg) if re.search(TIME, bg) else bg + " at " + tm.group(1)
        if place and not [n for n in names if re.search(r"\b" + re.escape(n) + r"\b", b, re.I)] and re.search(r"\b(scene|moves?|cut|cuts|later|meanwhile|arrives? at)\b", b.lower()):
            est = True; who = []
        elif re.search(r"\b(him|her|them)\b", b.lower()):
            who = who + [n for n in last_chars if n not in who]
        cam = next((c for pat, c in CAM if re.search(pat, b.lower())), brief.get("camera") or "static")
        if est: cam = "wide establishing, slow drift"
        if dlg and "close" not in cam and not est: cam = "slow push-in, over-the-shoulder"
        spk = None
        if dlg:
            m = re.search(r"([A-Z][a-z]+)\s+(?:says?|said|shouts?|shouted|whispers?|whispered|asks?|asked|replies|replied|yells?|yelled)", b) or re.search(r"(?:says?|said|shouts?|asks?|replies)\s+([A-Z][a-z]+)", b)
            spk = next((n for n in names if m and n.lower() == m.group(1).lower()), None) or (who[0] if who else None)
        words = len(action.split()) + len(dlg.split()) * 1.2
        shots.append({"characters": who[:3], "action": action, "camera": cam, "background": bg, "dialogue": dlg, "speaker": spk, "seconds": 3 if est else int(round(max(3, min(8, 2 + words * 0.35))))})
        if who: last_chars = who
    for i, s in enumerate(shots): s["n"] = i + 1
    return shots
if __name__ == "__main__":
    import json, sys; print(json.dumps(plan(json.load(open(sys.argv[1]))), indent=1))

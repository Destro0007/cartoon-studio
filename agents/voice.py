"""Voice agent: dialogue lines of an approved shot list -> speech (edge-tts, espeak-ng fallback) -> Rhubarb mouth cues.
usage: voice.py episodes/<name>.approved.json  -> episodes/<name>/audio/SHnnn.mp3, SHnnn.cues.json, SHnnn.json (duration, speaker, voice, engine)
Needs ffmpeg and rhubarb on PATH. Each character keeps one voice so the cast sounds consistent."""
import asyncio, json, os, subprocess, sys, shutil, zlib
src = sys.argv[1]; name = os.path.basename(src).split(".")[0]; D = f"episodes/{name}/audio"; os.makedirs(D, exist_ok=True)
VOICES = {"aryan": "en-IN-PrabhatNeural", "raghav": "en-US-GuyNeural", "dev": "en-AU-WilliamNeural", "kabir": "en-GB-RyanNeural", "grandmaster": "en-GB-ThomasNeural"}
POOL = ["en-US-ChristopherNeural", "en-GB-RyanNeural", "en-IN-PrabhatNeural", "en-US-GuyNeural"]
def voice_for(n): return VOICES.get((n or "").lower()) or POOL[zlib.crc32((n or "x").encode()) % len(POOL)]
def dur(f): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).decode().strip())
for s in json.load(open(src))["shots"]:
    text = (s.get("dialogue") or "").strip()
    if not text: continue
    sid = "SH%03d" % s["n"]; spk = s.get("speaker"); v = voice_for(spk); raw, wav, mp3 = f"/tmp/{sid}_raw.mp3", f"/tmp/{sid}.wav", f"{D}/{sid}.mp3"; engine = "edge-tts"
    try:
        import edge_tts; asyncio.run(edge_tts.Communicate(text, v).save(raw)); ok = os.path.getsize(raw) > 1000
    except Exception as e: print(sid, "edge-tts failed:", repr(e)[:160]); ok = False
    if ok: subprocess.check_call(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-ar", "22050", "-ac", "1", wav])
    else: engine = "espeak-ng"; subprocess.check_call(["espeak-ng", "-v", "en-us", "-s", "150", "-w", wav, text])
    dlg = f"/tmp/{sid}.txt"; open(dlg, "w", encoding="utf-8").write(text); cues = f"{D}/{sid}.cues.json"
    subprocess.check_call(["rhubarb", "-f", "json", "-d", dlg, "--extendedShapes", "GHX", "-o", cues, wav])
    subprocess.check_call(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-b:a", "48k", mp3])
    json.dump({"duration": round(dur(wav), 2), "speaker": spk, "voice": v, "engine": engine, "text": text}, open(f"{D}/{sid}.json", "w"), indent=1); print(sid, spk, v, engine)

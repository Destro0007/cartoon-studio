"""Text line -> voice -> Rhubarb mouth cues -> talking video (automatic).
usage: python layers/say.py <name>      reads layers/talk/<name>.txt
  optional first line  'voice: en-GB-RyanNeural'  (edge-tts voice); the rest is the spoken text.
Voice: edge-tts (free, no key). If it fails (the service is unofficial), falls back to espeak-ng (robotic, but works).
Needs `rhubarb` on PATH (the workflow installs it). Output: layers/out/<name>/<name>_talk.mp4 (+ .wav, .cues.json)."""
import asyncio, os, subprocess, sys, shutil
name = sys.argv[1]; src = f"layers/talk/{name}.txt"; D = f"layers/out/{name}"
lines = open(src, encoding="utf-8").read().strip().splitlines()
voice = "en-US-GuyNeural"
if lines and lines[0].lower().startswith("voice:"): voice = lines[0].split(":", 1)[1].strip(); lines = lines[1:]
text = " ".join(l.strip() for l in lines if l.strip())
wav = f"{D}/{name}_voice.wav"; raw = f"/tmp/{name}_raw.mp3"
ok = False
try:
    import edge_tts
    asyncio.run(edge_tts.Communicate(text, voice).save(raw)); ok = os.path.getsize(raw) > 1000
except Exception as e:
    print("edge-tts failed:", repr(e)[:200])
if ok:
    subprocess.check_call(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-ar", "22050", "-ac", "1", wav])
else:
    print("falling back to espeak-ng")
    subprocess.check_call(["espeak-ng", "-v", "en-us", "-s", "150", "-w", wav, text])
dlg = f"/tmp/{name}_dialog.txt"; open(dlg, "w", encoding="utf-8").write(text)
cues = f"{D}/{name}.cues.json"
subprocess.check_call(["rhubarb", "-f", "json", "-d", dlg, "--extendedShapes", "GHX", "-o", cues, wav])
subprocess.check_call([sys.executable, "layers/talk.py", name, cues, wav])

"""Render an episode to MP4 (headless Chrome frames at 25 fps + voice lines mixed in with ffmpeg).
usage: render_episode.py <name> [width height]  -> renders/<name>.mp4   (env CHROME=/path/to/chrome to use a system browser)"""
import sys, os, json, base64, subprocess, shutil, http.server, threading, socketserver, functools
from playwright.sync_api import sync_playwright
name = sys.argv[1]; W = int(sys.argv[2]) if len(sys.argv) > 2 else 960; H = int(sys.argv[3]) if len(sys.argv) > 3 else 540; FPS = 25
os.makedirs("renders", exist_ok=True); fr = f"/tmp/frames_{name}"; shutil.rmtree(fr, ignore_errors=True); os.makedirs(fr)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
socketserver.TCPServer.allow_reuse_address = True
srv = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Q, directory=os.getcwd())); port = srv.server_address[1]; threading.Thread(target=srv.serve_forever, daemon=True).start()
with sync_playwright() as p:
    kw = {"executable_path": os.environ["CHROME"]} if os.environ.get("CHROME") else {}
    b = p.chromium.launch(args=["--no-sandbox"], **kw); pg = b.new_page(viewport={"width": 480, "height": 800}); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(f"http://127.0.0.1:{port}/index.html"); pg.evaluate("openEpisode()"); pg.wait_for_timeout(3000)
    pg.evaluate(f"EpisodePlayer.size = [{W}, {H}]")
    pg.evaluate(f"EpisodePlayer.pick('episodes/{name}.play.json')"); pg.wait_for_function("window.EpisodePlayer.info() !== null", timeout=120000); pg.wait_for_timeout(4000)
    info = pg.evaluate("EpisodePlayer.info()"); n = int(round(info["total"] * FPS)); print("frames", n, "seconds", info["total"])
    for i in range(n):
        d = pg.evaluate(f"EpisodePlayer.frame({i / FPS})"); open(f"{fr}/f{i:05d}.jpg", "wb").write(base64.b64decode(d.split(",", 1)[1]))
    b.close(); print("page errors:", errs[:3])
srv.shutdown()
# audio: delay each voice line to its shot start, mix
acc = 0.0; ins = []; flt = []
for sh in info["shots"]:
    if sh["audio"] and os.path.exists(sh["audio"]): ins += ["-i", sh["audio"]]; flt.append(f"[{len(flt) + 1}:a]adelay={int(acc * 1000)}|{int(acc * 1000)}[a{len(flt)}]")
    acc += sh["seconds"]
out = f"renders/{name}.mp4"; cmd = ["ffmpeg", "-y", "-loglevel", "error", "-framerate", str(FPS), "-i", f"{fr}/f%05d.jpg"] + ins
if flt: cmd += ["-filter_complex", ";".join(flt) + ";" + "".join(f"[a{i}]" for i in range(len(flt))) + f"amix=inputs={len(flt)}:normalize=0,apad[aout]", "-map", "0:v", "-map", "[aout]", "-c:a", "aac", "-b:a", "96k"]
cmd += ["-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-pix_fmt", "yuv420p", "-t", str(round(info["total"], 2)), out]
subprocess.check_call(cmd); print("wrote", out, os.path.getsize(out) // 1024, "KB")

# Cartoon Studio in-between server: RIFE (offline AI frame interpolation) behind a tiny HTTP API.
# POST /interpolate {keys:[dataURL,...], frames:N} -> MP4 (24 fps, N frames, 1024x576)
import os, io, base64, json, subprocess, tempfile, shutil, glob
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from PIL import Image
RIFE_DIR = os.environ.get('RIFE_DIR', '.')
GPU = os.environ.get('RIFE_GPU', 'auto')          # 'auto' or '-1' (CPU)
MODEL = os.environ.get('RIFE_MODEL', 'rife-v4.6')
W, H = 1024, 576                                   # RIFE needs sizes divisible by 32
def decode(d): return Image.open(io.BytesIO(base64.b64decode(d.split(',')[-1]))).convert('RGB').resize((W, H), Image.LANCZOS)
def interpolate(keys, frames):
    tmp = tempfile.mkdtemp(); ind, outd = os.path.join(tmp, 'in'), os.path.join(tmp, 'out'); os.makedirs(ind); os.makedirs(outd)
    try:
        for i, k in enumerate(keys): decode(k).save(os.path.join(ind, '%08d.png' % (i + 1)))
        cmd = [os.path.join(RIFE_DIR, 'rife-ncnn-vulkan'), '-i', ind, '-o', outd, '-m', MODEL, '-n', str(max(len(keys), frames))]
        if GPU != 'auto': cmd += ['-g', GPU]
        try: subprocess.run(cmd, cwd=RIFE_DIR, check=True, capture_output=True, timeout=900)
        except Exception:                              # no Vulkan GPU: fall back to CPU (slower)
            if '-g' in cmd: raise
            subprocess.run(cmd + ['-g', '-1'], cwd=RIFE_DIR, check=True, capture_output=True, timeout=1800)
        mp4 = os.path.join(tmp, 'o.mp4')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '24', '-i', os.path.join(outd, '%08d.png'), '-frames:v', str(frames), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', mp4], check=True)
        return open(mp4, 'rb').read()
    finally: shutil.rmtree(tmp, ignore_errors=True)
class H_(BaseHTTPRequestHandler):
    def _c(self): [self.send_header(k, v) for k, v in (('Access-Control-Allow-Origin', '*'), ('Access-Control-Allow-Headers', '*'), ('Access-Control-Allow-Methods', '*'))]
    def do_OPTIONS(self): self.send_response(200); self._c(); self.end_headers()
    def do_GET(self): self.send_response(200); self._c(); self.end_headers(); self.wfile.write(json.dumps({'ok': True, 'name': 'cartoon-studio-rife'}).encode())
    def do_POST(self):
        try:
            j = json.loads(self.rfile.read(int(self.headers['Content-Length'])))
            keys = j.get('keys') or [j['first'], j['last']]; d = interpolate(keys, int(j.get('frames', 48)))
            self.send_response(200); self._c(); self.send_header('Content-Type', 'video/mp4'); self.send_header('Content-Length', str(len(d))); self.end_headers(); self.wfile.write(d)
        except Exception as e:
            self.send_response(500); self._c(); self.end_headers(); self.wfile.write(str(e).encode())
    def log_message(self, *a): pass
def serve(port=5000): ThreadingHTTPServer(('0.0.0.0', port), H_).serve_forever()
if __name__ == '__main__': serve(int(os.environ.get('PORT', 5000)))

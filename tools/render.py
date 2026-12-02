#!/usr/bin/env python3
"""Frame renderer. Usage:
  python3 tools/render.py SCRIPT.json --stills 1.5,4,9 [--res 540x960] [--fast]
  python3 tools/render.py SCRIPT.json --video [--chunk 10] [--workers 2] [--from 0 --to 60] [--res 1080x1920]
  python3 tools/render.py SCRIPT.json --meta
Chunks are written to build/<id>/chunks/ and skipped when they already exist (resumable)."""
import sys, os, json, base64, threading, subprocess, time, functools, http.server, socketserver, argparse, math, random
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def serve():
    port = random.randint(20000, 40000)
    s = socketserver.ThreadingTCPServer(("127.0.0.1", port), functools.partial(Q, directory=ROOT))
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return port

def page(p, port, script, w, h, fast):
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    pg = b.new_page(viewport={"width": w, "height": h})
    logs = []
    pg.on("console", lambda m: logs.append(m.text)); pg.on("pageerror", lambda e: logs.append("ERR " + str(e)))
    pg.goto(f"http://127.0.0.1:{port}/index.html?w={w}&h={h}&script={script}" + ("&fast=1" if fast else ""))
    try: pg.wait_for_function("window.READY === true", timeout=120000)
    except Exception:
        print("\n".join(l for l in logs if 'GPU stall' not in l)); raise
    return b, pg, logs

GRAB = "() => document.querySelector('canvas').toDataURL('image/jpeg', 0.94).split(',')[1]"

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("script"); ap.add_argument("--stills"); ap.add_argument("--video", action="store_true"); ap.add_argument("--meta", action="store_true")
    ap.add_argument("--res", default="1080x1920"); ap.add_argument("--fast", action="store_true")
    ap.add_argument("--chunk", type=float, default=10); ap.add_argument("--workers", type=int, default=2)
    ap.add_argument("--from", dest="t0", type=float, default=0); ap.add_argument("--to", dest="t1", type=float)
    ap.add_argument("--worker", nargs=3)  # internal: t0 t1 out
    a = ap.parse_args()
    S = json.load(open(os.path.join(ROOT, a.script))); sid = S.get("id", "demo"); fps = S.get("fps", 30)
    W, H = map(int, a.res.split("x")); outdir = os.path.join(ROOT, "build", sid); os.makedirs(outdir, exist_ok=True)
    if a.video and not a.worker:
        t1 = a.t1 if a.t1 is not None else S["duration"]
        chunks = []; t = a.t0; i = int(round(a.t0 / a.chunk))
        while t < t1 - 1e-6:
            e = min(t1, t + a.chunk); out = os.path.join(outdir, "chunks", f"c{int(round(t*1000)):08d}.mp4")
            if not os.path.exists(out): chunks.append((t, e, out))
            t = e
        os.makedirs(os.path.join(outdir, "chunks"), exist_ok=True)
        print(f"{len(chunks)} chunks to render", flush=True)
        running = []; st = time.time()
        while chunks or running:
            while chunks and len(running) < a.workers:
                c0, c1, out = chunks.pop(0)
                cmd = [sys.executable, __file__, a.script, "--res", a.res, "--worker", str(c0), str(c1), out] + (["--fast"] if a.fast else [])
                running.append((subprocess.Popen(cmd), out))
            for pr, out in running[:]:
                if pr.poll() is not None:
                    running.remove((pr, out)); print(("ok " if pr.returncode == 0 else "FAIL ") + os.path.basename(out), f"{time.time()-st:.0f}s", flush=True)
            time.sleep(0.5)
        return
    port = serve()
    with sync_playwright() as p:
        b, pg, logs = page(p, port, a.script, W, H, a.fast)
        if a.meta or a.video:
            json.dump(pg.evaluate("window.META()"), open(os.path.join(outdir, "meta.json"), "w"))
        if a.stills:
            sd = os.path.join(outdir, "stills"); os.makedirs(sd, exist_ok=True)
            for ts in a.stills.split(","):
                pg.evaluate(f"window.renderAt({float(ts)})")
                open(os.path.join(sd, f"t{float(ts):07.2f}.jpg"), "wb").write(base64.b64decode(pg.evaluate(GRAB)))
            errs = [l for l in logs if l.startswith("ERR")]
            if errs: print("\n".join(errs))
            print("stills ->", sd)
        if a.worker:
            t0, t1, out = float(a.worker[0]), float(a.worker[1]), a.worker[2]
            n = round((t1 - t0) * fps); tmp = out[:-4] + ".part.mp4"
            ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(fps), "-c:v", "mjpeg", "-i", "-",
                                   "-vf", "scale=1080:1920:flags=lanczos,format=yuv420p" if (W, H) != (1080, 1920) and H > W else "format=yuv420p",
                                   "-c:v", "libx264", "-crf", "17", "-preset", "veryfast", "-r", str(fps), tmp], stdin=subprocess.PIPE)
            for i in range(n):
                t = t0 + (i + 0.5) / fps
                pg.evaluate(f"window.renderAt({t})"); ff.stdin.write(base64.b64decode(pg.evaluate(GRAB)))
            ff.stdin.close()
            if ff.wait() == 0: os.replace(tmp, out)
            else: sys.exit(1)
        b.close()

if __name__ == "__main__": main()

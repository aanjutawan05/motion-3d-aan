#!/usr/bin/env python3
"""Split one dialogue audio file (e.g. an ElevenLabs dialogue export) into N lines.
Usage: python3 tools/voice_split.py AUDIO N OUTDIR
Finds the N-1 longest pauses between speech, writes OUTDIR/seg_XX.wav and prints JSON [{start,end}] (seconds in the file)."""
import sys, os, json, subprocess
import numpy as np
from scipy.io import wavfile
SR = 48000

def load(path):
    tmp = '/tmp/_track.wav'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', path, '-ac', '1', '-ar', str(SR), tmp], check=True)
    _, x = wavfile.read(tmp); return x.astype(np.float32) / 32768

def split(x, n):
    hop = SR // 100
    e = np.array([np.sqrt(np.mean(x[i:i + hop] ** 2) + 1e-12) for i in range(0, len(x) - hop, hop)])
    db = 20 * np.log10(e + 1e-9); thr = max(np.percentile(db, 95) - 32, np.percentile(db, 10) + 6)
    sp = db > thr
    # close tiny holes (<120 ms) inside words
    k = 12; sp2 = sp.copy()
    for i in range(len(sp)):
        if not sp[i]:
            l = sp[max(0, i - k):i].any(); r = sp[i + 1:i + 1 + k].any()
            if l and r: sp2[i] = True
    idx = np.where(sp2)[0]
    if len(idx) == 0: raise SystemExit('tidak ada suara terdeteksi')
    first, last = idx[0], idx[-1]
    gaps = []; i = first
    while i <= last:
        if not sp2[i]:
            j = i
            while j <= last and not sp2[j]: j += 1
            gaps.append((j - i, i, j)); i = j
        else: i += 1
    if len(gaps) < n - 1: raise SystemExit(f'hanya {len(gaps)+1} bagian suara terdeteksi, naskah punya {n} dialog')
    cuts = sorted(sorted(gaps, reverse=True)[:n - 1], key=lambda g: g[1])
    bounds = [first] + [c for g in cuts for c in (g[1], g[2])] + [last + 1]
    segs = [(bounds[2 * i] / 100, bounds[2 * i + 1] / 100) for i in range(n)]
    return segs

def main():
    path, n, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
    os.makedirs(out, exist_ok=True)
    x = load(path); segs = split(x, n); res = []
    for i, (a, b) in enumerate(segs):
        a2 = max(0, a - 0.04); b2 = min(len(x) / SR, b + 0.08)
        y = x[int(a2 * SR):int(b2 * SR)].copy(); f = int(0.01 * SR); y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
        p = os.path.join(out, f'seg_{i:03d}.wav'); wavfile.write(p, SR, (y * 32767).astype(np.int16))
        res.append({'start': round(a2, 3), 'end': round(b2, 3), 'file': p})
    print(json.dumps(res))
    return res

if __name__ == '__main__': main()

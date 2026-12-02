#!/usr/bin/env python3
"""Soundtrack + final assembly.
Usage: python3 tools/mix.py scripts/X.json
Needs: build/<id>/chunks/*.mp4 (tools/render.py --video), build/<id>/meta.json, build/<id>/lipsync.json (tools/prepare.py)
Music moods: warm, sad, tense, upbeat, dreamy, none.  Ambience: city, night, none.
Script SFX events: {"t":..,"do":"sfx","name":"meow|purr|whoosh|click|chime|swish|pop|horn|birds","gain":1}"""
import sys, os, json, glob, subprocess
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 44100

def flt(x, kind, f, o=2): return sosfilt(butter(o, f, kind, fs=SR, output='sos'), x).astype(np.float32)
def sm(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)

class Bus:
    def __init__(s, N): s.N = N; s.x = np.zeros((2, N), np.float32)
    def add(s, sig, at, gain=1.0, pan=0.0):
        i = int(at * SR); j = min(s.N, i + len(sig))
        if i >= s.N or j <= 0 or i < 0: return
        sig = sig[:j - i] * gain
        s.x[0, i:j] += sig * np.sqrt(0.5 * (1 - pan)); s.x[1, i:j] += sig * np.sqrt(0.5 * (1 + pan))

def env(n, a, r):
    e = np.ones(n, np.float32); na = max(1, int(a * SR)); nr = max(1, int(r * SR)); e[:na] = np.linspace(0, 1, na); e[-nr:] *= np.linspace(1, 0, nr); return e
def midi(m): return 440 * 2 ** ((m - 69) / 12)
def pad(f, d):
    n = int(d * SR); t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * k * t + p) for k, p in [(1, 0), (1.003, 1.3), (0.997, 2.1), (2.0, 0.4)]) / 4 + 0.2 * np.sin(2 * np.pi * f * 3 * t)
    return (x * env(n, 0.35, 0.6)).astype(np.float32)
def ep(f, d, decay=2.6):
    n = int(d * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f * t + 0.6 * np.sin(2 * np.pi * f * 2 * t) * np.exp(-t * 6)) * np.exp(-t * decay) * env(n, 0.004, 0.08)).astype(np.float32)

MOODS = {
    'warm': dict(ch=[[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]], bass=[41, 40, 38, 36], bpm=96, drums=True),
    'upbeat': dict(ch=[[48, 52, 55, 60], [55, 59, 62, 67], [57, 60, 64, 69], [53, 57, 60, 65]], bass=[36, 43, 45, 41], bpm=112, drums=True),
    'sad': dict(ch=[[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 60], [55, 59, 62, 65]], bass=[45, 41, 36, 43], bpm=70, drums=False),
    'tense': dict(ch=[[50, 53, 57, 61], [50, 53, 56, 60], [49, 53, 56, 60], [50, 53, 57, 60]], bass=[38, 38, 37, 38], bpm=84, drums=True),
    'dreamy': dict(ch=[[53, 57, 60, 64, 67], [55, 59, 62, 66], [52, 55, 59, 62], [50, 53, 57, 60, 64]], bass=[41, 43, 40, 38], bpm=80, drums=False),
}

def music(N, dur, mood, bpm=None, cues=None):
    bus = Bus(N); M = MOODS.get(mood, MOODS['warm']); bpm = bpm or M['bpm']; beat = 60 / bpm; bar = beat * 4
    rng = np.random.default_rng(1)
    b = 0
    while b * bar < dur:
        st = b * bar; ci = b % 4; chs = M['ch'][ci]
        for m in chs: bus.add(pad(midi(m), bar + 0.5), st, 0.045)
        bus.add(pad(midi(M['bass'][ci]), bar), st, 0.085)
        if b >= 1:
            for k in range(8):
                m = chs[[0, 2, 1, 3, 2, 1, 3, 2][k] % len(chs)] + 12
                bus.add(ep(midi(m), 0.6), st + k * beat / 2, 0.03 * (1.0 if k % 2 == 0 else 0.8), -0.3 + 0.6 * (k % 2))
        if b >= 2 and b % 8 not in (6, 7):
            for k in range(3):
                m = chs[int(rng.integers(0, len(chs)))] + 24
                bus.add(ep(midi(m), 1.2), st + [0, 1.5, 2.5][k] * beat, 0.045, 0.15)
        b += 1
    if M['drums']:
        n = int(0.35 * SR); t = np.arange(n) / SR; kick = (np.sin(2 * np.pi * np.cumsum(50 + 70 * np.exp(-t * 30)) / SR) * np.exp(-t * 9)).astype(np.float32)
        n = int(0.06 * SR); hat = (flt(rng.standard_normal(n), 'high', 7000) * np.exp(-np.arange(n) / SR * 70)).astype(np.float32)
        n = int(0.25 * SR); t = np.arange(n) / SR; snare = ((flt(rng.standard_normal(n), 'band', [1200, 6000]) * 0.7 + np.sin(2 * np.pi * 190 * t) * 0.4) * np.exp(-t * 18)).astype(np.float32)
        tb = bar * 2; i = 0
        while tb < dur - 0.5:
            if i % 4 == 0 or i % 8 == 6: bus.add(kick, tb, 0.3)
            if i % 4 == 2: bus.add(snare, tb, 0.11)
            bus.add(hat, tb + beat / 2, 0.045, 0.4); bus.add(hat, tb, 0.025, 0.4)
            tb += beat; i += 1
    return bus.x

def sfx(name, rng):
    if name == 'meow':
        n = int(0.75 * SR); t = np.arange(n) / SR; u = t / 0.75
        f = np.where(u < 0.4, 520 + 260 * sm(u / 0.4), 780 - 300 * sm((u - 0.4) / 0.6)); ph = 2 * np.pi * np.cumsum(f) / SR
        src = sum(np.sin(k * ph) / k for k in range(1, 9))
        return (flt(src, 'band', [600, 1800]) * (1 - 0.5 * np.sin(np.pi * u)) + flt(src, 'band', [1800, 4000]) * (0.3 + 0.6 * np.sin(np.pi * u))) * np.sin(np.pi * u) ** 0.7 * 0.5
    if name == 'purr':
        n = int(1.6 * SR); t = np.arange(n) / SR; return flt(rng.standard_normal(n), 'low', 300) * (0.5 + 0.5 * np.sin(2 * np.pi * 25 * t)) * np.sin(np.pi * t / 1.6)
    if name == 'whoosh':
        n = int(3 * SR); t = np.arange(n) / SR; return (flt(rng.standard_normal(n), 'low', 900) + 0.4 * np.sin(2 * np.pi * 75 * t)) * np.exp(-((t - 1.5) / 0.6) ** 2) * 0.6
    if name == 'click': n = int(0.03 * SR); return flt(rng.standard_normal(n), 'high', 2500) * np.exp(-np.arange(n) / SR * 200)
    if name == 'swish': n = int(0.5 * SR); t = np.arange(n) / SR; return flt(rng.standard_normal(n), 'band', [800, 5000]) * np.sin(np.pi * t / 0.5) ** 2 * 0.5
    if name == 'pop': n = int(0.12 * SR); t = np.arange(n) / SR; return np.sin(2 * np.pi * (300 + 900 * t / 0.12) * t) * np.exp(-t * 30)
    if name == 'chime':
        n = int(1.5 * SR); t = np.arange(n) / SR; return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, d in [(1568, 3), (2093, 4), (2637, 5)]) * 0.3
    if name == 'sparkle':
        out = np.zeros(int(1.0 * SR))
        for k in range(8):
            n = int(0.3 * SR); t = np.arange(n) / SR; s = np.sin(2 * np.pi * (2000 + 300 * k) * t) * np.exp(-t * 14) * 0.25; i = int(k * 0.08 * SR); out[i:i + n] += s[:len(out) - i]
        return out
    if name == 'horn':
        n = int(0.4 * SR); t = np.arange(n) / SR; return flt(np.sign(np.sin(2 * np.pi * 330 * t)) * 0.5 + np.sign(np.sin(2 * np.pi * 415 * t)) * 0.5, 'low', 1500) * env(n, 0.02, 0.1) * 0.3
    if name == 'birds':
        out = np.zeros(int(1.2 * SR))
        for k in range(3):
            n = int(0.12 * SR); t = np.arange(n) / SR; f = 3200 + 1800 * np.sin(np.pi * t / 0.12); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / 0.12) ** 2 * 0.3; i = int(k * 0.35 * SR); out[i:i + n] += x
        return out
    return np.zeros(10)

def main():
    sp = sys.argv[1]; S = json.load(open(os.path.join(ROOT, sp))); sid = S.get('id', 'demo'); out = os.path.join(ROOT, 'build', sid)
    A = S.get('audio', {}); dur = S['duration']; N = int(dur * SR); rng = np.random.default_rng(3)
    meta = json.load(open(os.path.join(out, 'meta.json')))
    lip = json.load(open(os.path.join(out, 'lipsync.json'))) if os.path.exists(os.path.join(out, 'lipsync.json')) else {'lines': []}
    t = np.arange(N, dtype=np.float32) / SR
    # dialogue
    vox = Bus(N); duck = np.zeros(N, np.float32)
    for l in lip['lines']:
        r, x = wavfile.read(os.path.join(out, l['wav'])); x = x.astype(np.float32) / 32768
        if r != SR: idx = np.linspace(0, len(x) - 1, int(len(x) * SR / r)); x = np.interp(idx, np.arange(len(x)), x).astype(np.float32)
        vox.add(x, l['t'], 0.55 * l.get('gain', 1.0)); i0 = int(l['t'] * SR); i1 = min(N, int((l['t'] + l['dur']) * SR)); duck[max(0, i0 - SR // 5):i1 + SR // 3] = 1
    duck = np.convolve(duck, np.ones(SR // 4) / (SR // 4), mode='same').astype(np.float32)
    # music
    mood = A.get('music', 'warm')
    mus = music(N, dur, mood, A.get('bpm')) if mood != 'none' else np.zeros((2, N), np.float32)
    mus *= (sm(t / 2.0) * (1 - sm((t - dur + 0.8) / 0.8)) * (1 - 0.45 * duck) * A.get('musicGain', 1.0))
    # ambience
    amb = np.zeros((2, N), np.float32)
    if A.get('ambience', 'city') != 'none':
        for c in range(2):
            w = rng.standard_normal(N).astype(np.float32); br = flt(np.cumsum(w) * 0.02, 'low', 500, 1); br -= flt(br, 'low', 20, 1)
            amb[c] = br / (np.abs(br).max() + 1e-9) * 0.07 + flt(rng.standard_normal(N), 'band', [150, 900]) * 0.006
        if A.get('ambience') == 'night':
            for k in range(int(dur / 0.35)):  # crickets
                n = int(0.05 * SR); tt = np.arange(n) / SR; amb[k % 2, int(k * 0.35 * SR):int(k * 0.35 * SR) + n] += (np.sin(2 * np.pi * 4500 * tt) * np.hanning(n) * 0.01)[:max(0, N - int(k * 0.35 * SR))]
    fx = Bus(N)
    # footsteps
    for who, steps in meta['footsteps'].items():
        for i, ts in enumerate(steps):
            n = int(0.12 * SR); tt = np.arange(n) / SR
            x = flt(rng.standard_normal(n), 'band', [300, 3000]) * np.exp(-tt * 45) + np.sin(2 * np.pi * 90 * tt) * np.exp(-tt * 40) * 0.6
            fx.add(x, ts, 0.04 * rng.uniform(0.85, 1.1), -0.15 if i % 2 else 0.15)
    for e in S.get('timeline', []):
        if e.get('do') == 'sfx': fx.add(sfx(e['name'], rng).astype(np.float32), e['t'], 0.12 * e.get('gain', 1.0), e.get('pan', 0))
        if e.get('do') == 'outfit' and e.get('fx') == 'spin': fx.add(sfx('swish', rng).astype(np.float32), e['t'] - 0.45, 0.12); fx.add(sfx('sparkle', rng).astype(np.float32), e['t'] - 0.1, 0.12)
        if e.get('do') == 'headphones': fx.add(sfx('swish', rng).astype(np.float32), e['t'] + 0.3, 0.05); fx.add(sfx('click', rng).astype(np.float32), e['t'] + 1.5, 0.08)
        if e.get('do') in ('crouch', 'sit'): fx.add(sfx('swish', rng).astype(np.float32), e['t'], 0.05)
    mix = mus + amb + fx.x + vox.x
    mix = np.tanh(mix * 1.3) / 1.3; mix = mix / (np.abs(mix).max() + 1e-9) * 0.9
    wavfile.write(os.path.join(out, 'audio.wav'), SR, (mix.T * 32767).astype(np.int16))
    # assemble video
    chunks = sorted(glob.glob(os.path.join(out, 'chunks', 'c*.mp4')))
    chunks = [c for c in chunks if not c.endswith('.part.mp4')]
    open(os.path.join(out, 'list.txt'), 'w').write("".join(f"file '{c}'\n" for c in chunks))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', os.path.join(out, 'list.txt'), '-c', 'copy', os.path.join(out, 'video.mp4')], check=True)
    vf = "eq=saturation=1.1:contrast=1.04,colorbalance=rs=0.03:bs=-0.04:rh=0.02:bh=-0.02,vignette=PI/5"
    vf += f",fade=t=in:st=0:d=0.4,fade=t=out:st={dur-0.6}:d=0.6"
    if A.get('subtitles') and lip['lines']: vf += f",subtitles={os.path.join(out, 'subs.ass')}"
    title = S.get('title', sid).replace('/', '-')
    final = os.path.join(out, f"{title}.mp4")
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', os.path.join(out, 'video.mp4'), '-i', os.path.join(out, 'audio.wav'), '-map', '0:v', '-map', '1:a', '-vf', vf,
                    '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', final], check=True)
    print('final ->', final)

if __name__ == '__main__': main()

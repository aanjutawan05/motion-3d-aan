#!/usr/bin/env python3
"""Prepare dialogue: voice stems + lip-sync envelopes + subtitles.
Usage: python3 tools/prepare.py scripts/X.json
For each {"do":"say"} line:
  - if "audio" is given (wav/mp3/m4a, e.g. from ElevenLabs), it is used and its length sets "dur";
  - otherwise a cute babble voice is synthesized from the text (pitch from cast voice.pitch).
Writes build/<id>/lipsync.json, build/<id>/voices/line_XX.wav, build/<id>/subs.ass"""
import sys, os, json, re, subprocess
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

def bp(x, a, b, o=2): return sosfilt(butter(o, [a, b], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)

FORMANTS = {'a': (800, 1250), 'i': (300, 2300), 'u': (350, 900), 'e': (480, 1900), 'o': (520, 950)}
PRESET_PITCH = {'hero': 1.0, 'girl': 1.55, 'friend': 0.8, 'elder': 0.7}

def syllables(text):
    w = re.findall(r"[a-zA-Z]+|[?!.,…]", text.lower())
    out = []
    for tok in w:
        if tok in '?!.,…': out.append(('pause', tok)); continue
        for m in re.finditer(r"[^aiueo]*[aiueo]+[^aiueo]?(?![aiueo])", tok):
            sy = m.group(0); v = re.search(r"[aiueo]", sy).group(0)
            out.append(('syl', v, sy))
    return out

def babble(text, dur, pitch, rng):
    syl = syllables(text)
    n_s = sum(1 for s in syl if s[0] == 'syl'); n_p = sum(1 for s in syl if s[0] == 'pause')
    if n_s == 0: return np.zeros(int(dur * SR)), np.zeros(int(dur * 100) + 1)
    unit = dur / (n_s + n_p * 0.8)
    N = int(dur * SR) + SR // 10; out = np.zeros(N); env = np.zeros(int(dur * 100) + 12)
    t = 0.0; f0b = 120 * pitch; question = text.strip().endswith('?')
    k = 0
    for s in syl:
        if s[0] == 'pause': t += unit * 0.8; continue
        v = s[1]; L = unit * rng.uniform(0.85, 1.05); n = int(L * SR); tt = np.arange(n) / SR
        prog = (t + L / 2) / dur
        f0 = f0b * (1 + 0.12 * np.sin(k * 1.7) + (0.35 * max(0, prog - 0.75) / 0.25 if question else -0.12 * prog))
        f = f0 * (1 + 0.06 * np.sin(np.pi * tt / L))
        ph = 2 * np.pi * np.cumsum(f) / SR
        src = sum(np.sin(h * ph) / h ** 1.2 for h in range(1, 14))
        f1, f2 = FORMANTS[v]; f1 *= (1 + 0.25 * (pitch - 1)); f2 *= (1 + 0.2 * (pitch - 1))
        x = bp(src, f1 * 0.7, f1 * 1.3) * 1.0 + bp(src, f2 * 0.8, f2 * 1.2) * 0.6 + lp(src, 400) * 0.3
        a = np.sin(np.pi * np.clip(tt / L, 0, 1)) ** 0.6
        cons = s[2][0] if s[2][0] not in 'aiueo' else ''
        if cons in 'sczfhx': x[:int(0.05 * SR)] += bp(rng.standard_normal(int(0.05 * SR)), 3000, 8000) * 0.4
        elif cons in 'ptkbdg': x[:int(0.012 * SR)] += rng.standard_normal(int(0.012 * SR)) * 0.5
        x *= a
        i = int(t * SR); out[i:i + n] += x[:max(0, min(n, N - i))]
        open_amt = {'a': 1.0, 'o': 0.8, 'e': 0.7, 'u': 0.45, 'i': 0.5}[v]
        for j in range(int(L * 100)):
            idx = int(t * 100) + j
            if idx < len(env): env[idx] = max(env[idx], open_amt * np.sin(np.pi * j / max(1, L * 100)) ** 0.8)
        t += L; k += 1
    out = out / (np.abs(out).max() + 1e-9) * 0.8
    return out, env

def envelope_from_audio(x):
    hop = SR // 100; n = len(x) // hop
    e = np.array([np.sqrt(np.mean(x[i * hop:(i + 1) * hop] ** 2)) for i in range(n)])
    e = e / (np.percentile(e, 95) + 1e-9); e = np.clip(e, 0, 1.2)
    sm = np.convolve(e, np.ones(4) / 4, mode='same')
    return np.clip((sm - 0.08) * 1.25, 0, 1)

def load_audio(path):
    tmp = '/tmp/_voice.wav'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', path, '-ac', '1', '-ar', str(SR), tmp], check=True)
    sr, x = wavfile.read(tmp); x = x.astype(np.float32) / 32768
    return x

def ass_time(t): h = int(t // 3600); m = int(t % 3600 // 60); s = t % 60; return f"{h}:{m:02d}:{s:05.2f}"

def retime_from_track(sp, S, track, out):
    """One audio file for the whole script: split it into the say-lines (in order) and shift the timeline to match."""
    import voice_split
    orig_path = os.path.join(ROOT, sp[:-5] + '.orig.json')
    if os.path.exists(orig_path): S = json.load(open(orig_path))
    else: json.dump(S, open(orig_path, 'w'), indent=1)
    says = sorted([e for e in S['timeline'] if e.get('do') == 'say'], key=lambda e: e['t'])
    x = voice_split.load(os.path.join(ROOT, track)); segs = voice_split.split(x, len(says))
    t0 = S['audio'].get('trackStart', says[0]['t'] - segs[0][0])
    old = [(e['t'], e.get('dur', 0)) for e in says]
    from scipy.io import wavfile as wf
    for i, (e, (a, b)) in enumerate(zip(says, segs)):
        a2 = max(0, a - 0.04); b2 = min(len(x) / SR, b + 0.08)
        y = x[int(a2 * SR):int(b2 * SR)].copy(); p = os.path.join('build', S.get('id', 'demo'), 'voices', f'track_{i:03d}.wav')
        wf.write(os.path.join(ROOT, p), SR, (y * 32767).astype(np.int16))
        e['audio'] = p; e['t'] = round(t0 + a2, 3); e['dur'] = round(b2 - a2, 3)
    deltas = [(o[0], e['t'] - o[0]) for o, e in zip(old, says)]
    def shift(tt):
        d = 0
        for ot, dd in deltas:
            if ot <= tt + 1e-6: d = dd
        return d
    for e in S['timeline']:
        if e.get('do') != 'say': e['t'] = round(e['t'] + shift(e['t']), 3)
    for sh in S['shots']: sh['t'] = round(sh['t'] + shift(sh['t']), 3)
    if 'signalGreenAt' in S.get('world', {}): S['world']['signalGreenAt'] += shift(S['world']['signalGreenAt'])
    end_old = old[-1][0] + old[-1][1]; end_new = says[-1]['t'] + says[-1]['dur']
    S['duration'] = round(max(S['duration'] + (end_new - end_old), end_new + 1.0), 2)
    json.dump(S, open(os.path.join(ROOT, sp), 'w'), indent=1)
    print(f"dialog track dipecah jadi {len(says)} baris; timeline & shot digeser; durasi baru {S['duration']}s (asli disimpan di {os.path.basename(orig_path)})")
    return S

def main():
    sp = sys.argv[1]; S = json.load(open(os.path.join(ROOT, sp))); sid = S.get('id', 'demo')
    out = os.path.join(ROOT, 'build', sid); os.makedirs(os.path.join(out, 'voices'), exist_ok=True)
    track = S.get('audio', {}).get('dialogueTrack')
    if track:
        S = retime_from_track(sp, S, track, out)
    rng = np.random.default_rng(7)
    lines = []; changed = False
    for i, e in enumerate([e for e in S.get('timeline', []) if e.get('do') == 'say']):
        c = S['cast'][e['who']]
        pitch = (c.get('voice') or {}).get('pitch') or PRESET_PITCH.get(c.get('preset', 'hero'), 1.0)
        if e.get('audio'):
            x = load_audio(os.path.join(ROOT, e['audio'])); dur = len(x) / SR
            if abs(dur - e.get('dur', 0)) > 0.05: e['dur'] = round(dur, 2); changed = True
            env = envelope_from_audio(x)
        else:
            dur = e.get('dur') or max(0.8, len(e['text']) * 0.065); e['dur'] = dur
            x, env = babble(e['text'], dur, pitch, rng)
        wavfile.write(os.path.join(out, 'voices', f'line_{i:03d}.wav'), SR, (x * 32767).astype(np.int16))
        lines.append({'who': e['who'], 't': e['t'], 'dur': dur, 'text': e['text'], 'env': [round(float(v), 3) for v in env], 'still': e.get('still', False), 'gesture': e.get('gesture', 0.8), 'wav': f'voices/line_{i:03d}.wav', 'gain': e.get('gain', 1.0)})
    srt = sorted(lines, key=lambda l: l['t'])
    for a, b in zip(srt, srt[1:]):
        if a['t'] + a['dur'] + 0.1 > b['t']:
            print(f"PERINGATAN: dialog '{a['text'][:30]}' ({a['who']}) selesai {a['t']+a['dur']:.2f}s, menabrak dialog berikutnya di {b['t']:.2f}s -> geser timeline mulai baris itu.")
    json.dump({'lines': lines}, open(os.path.join(out, 'lipsync.json'), 'w'))
    if changed: json.dump(S, open(os.path.join(ROOT, sp), 'w'), indent=1); print('updated line durations from audio files in', sp)
    # subtitles
    colors = ['&H00FFFFFF', '&H0080E5FF', '&H00FFD6A0', '&H00B0FFB0', '&H00D0B0FF']
    who = list(S['cast'].keys())
    st = S.get('audio', {}).get('subStyle', {})
    hdr = f"""[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
""" + "".join(f"Style: {w},{st.get('font','DM Sans')},{st.get('size',66)},{colors[k % len(colors)]},&H000000FF,&H00000000,&H64000000,1,0,0,0,100,100,0,0,1,4,2,2,80,80,{st.get('marginV',430)},1\n" for k, w in enumerate(who)) + """
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    ev = ""
    for l in lines:
        name = (S['cast'][l['who']].get('name') or l['who'].capitalize())
        ev += f"Dialogue: 0,{ass_time(l['t'])},{ass_time(l['t'] + l['dur'] + 0.35)},{l['who']},,0,0,0,,{{\\fad(120,120)}}{l['text']}\n"
    open(os.path.join(out, 'subs.ass'), 'w').write(hdr + ev)
    print(f"{len(lines)} lines -> {out}")

if __name__ == '__main__': main()

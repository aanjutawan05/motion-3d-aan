// bunyi.js — background music and sound effects for motion-3D aan videos, synthesised with Web Audio (no sound files,
// so nothing to license). buildMix() renders one mono track at 24 kHz: the voice (already laid on the video timeline),
// a music bed that follows each scene's mood and ducks under speech, location ambience, and effects that follow the
// script (thunder, punches, footsteps, phone rings, crashes, fireworks, scene whooshes ...).
const SR = 24000;
const mtof = (n) => 440 * Math.pow(2, (n - 69) / 12);

// moods: chord roots as MIDI notes, tempo and texture
const MOOD = {
  warm: { bpm: 92, ch: [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]], bass: [48, 43, 45, 41], arp: 'mid', drum: 'soft' },
  upbeat: { bpm: 112, ch: [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]], bass: [48, 45, 41, 43], arp: 'mid', drum: 'pop' },
  sad: { bpm: 66, ch: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], bass: [45, 41, 36, 43], arp: 'sparse', drum: null },
  tense: { bpm: 100, ch: [[57, 60, 63], [57, 60, 63], [53, 56, 60], [55, 58, 62]], bass: [45, 45, 41, 43], arp: null, drum: 'tick', pulse: true },
  dreamy: { bpm: 78, ch: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [55, 59, 62, 65]], bass: [41, 40, 38, 43], arp: 'high', drum: null },
  romantis: { bpm: 72, ch: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]], bass: [48, 45, 41, 43], arp: 'sparse', drum: null },
  komedi: { bpm: 124, ch: [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67]], bass: [48, 53, 55, 48], arp: 'mid', drum: 'pop', pulse: true, stacc: true },
  epik: { bpm: 88, ch: [[50, 53, 57], [46, 50, 53], [48, 52, 55], [45, 49, 52]], bass: [38, 34, 36, 33], arp: null, drum: 'epic', saw: true },
  horor: { bpm: 60, ch: [[45, 46, 52], [44, 45, 51], [45, 48, 49], [43, 44, 50]], bass: [33, 32, 33, 31], arp: null, drum: 'heart', drone: true },
  lofi: { bpm: 76, ch: [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62]], bass: [45, 41, 43, 40], arp: 'sparse', drum: 'lofi', vinyl: true },
  tradisional: { bpm: 84, ch: [[60, 62, 67], [62, 64, 69], [60, 67, 69], [57, 60, 64]], bass: [48, 50, 48, 45], arp: 'gamelan', drum: 'kendang', gong: true },
};
export const GENRE = { otomatis: 'Otomatis (ikut suasana adegan)', warm: 'Hangat', upbeat: 'Ceria', sad: 'Sedih', tense: 'Tegang', dreamy: 'Melamun', romantis: 'Romantis', komedi: 'Komedi', epik: 'Epik / aksi', horor: 'Horor', lofi: 'Lo-fi santai', tradisional: 'Tradisional (gamelan & kendang)' };
const BEACH = new Set(['bawahlaut', 'pantai', 'pantaipadang', 'airmanis', 'carocok', 'pasumpahan', 'mandeh', 'komodo', 'rajaampat', 'telukbayur', 'batangarau', 'sitinurbaya']);
const WATER = new Set(['danautoba', 'danaudiatas', 'danaukembar', 'jembatan', 'pasarterapung', 'lembahanai']);
const CITY = new Set(['city', 'halte', 'ruko', 'spbu', 'bengkel', 'haltetranspadang', 'pasarraya', 'mall', 'monas', 'kotatua', 'malioboro', 'tugugempa', 'imambonjol', 'gor', 'klenteng', 'pasar', 'stasiun', 'rumahsakit', 'balaikota', 'kantorgubernur', 'perkantoran', 'bandara', 'gedungsate', 'tugujogja', 'ampera', 'minimarket', 'angkringan', 'rooftop']);

export async function buildMix(segs, total, voice, opt = {}) {
  const len = Math.max(1, Math.ceil((total + 0.5) * SR));
  const ctx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, len, SR);
  const master = ctx.createDynamicsCompressor(); master.threshold.value = -12; master.ratio.value = 6; master.attack.value = 0.003; master.release.value = 0.15; master.connect(ctx.destination);
  // white noise used by drums, effects and ambience
  const nb = ctx.createBuffer(1, SR * 2, SR); { const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const noise = (t, d, out, { lp, hp, bp, q = 1, vol = 0.3, a = 0.005, r = 0.1, sweep } = {}) => {
    const s = ctx.createBufferSource(); s.buffer = nb; s.loop = true; let n = s;
    const f = (type, fr) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = fr; b.Q.value = q; n.connect(b); n = b; return b; };
    if (hp) f('highpass', hp); if (lp) { const b = f('lowpass', lp); if (sweep) { b.frequency.setValueAtTime(sweep[0], t); b.frequency.exponentialRampToValueAtTime(sweep[1], t + d); } } if (bp) { const b = f('bandpass', bp); if (sweep && !lp) { b.frequency.setValueAtTime(sweep[0], t); b.frequency.exponentialRampToValueAtTime(sweep[1], t + d); } }
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setTargetAtTime(0, t + Math.max(a, d - r), r / 3 + 0.001); n.connect(g).connect(out);
    s.start(t, Math.random()); s.stop(t + d + r + 0.1);
  };
  const tone = (t, f, d, out, { type = 'sine', vol = 0.2, a = 0.01, r = 0.2, to, detune = 0 } = {}) => {
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); o.detune.value = detune;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + a); g.gain.setTargetAtTime(0, t + Math.max(a, d - r * 0.5), r / 3 + 0.001); o.connect(g).connect(out);
    o.start(t); o.stop(t + d + r + 0.1);
  };

  // ---------- voice ----------
  if (voice) { const vb = ctx.createBuffer(1, Math.min(voice.length, len), SR); vb.copyToChannel(voice.subarray(0, vb.length), 0); const s = ctx.createBufferSource(); s.buffer = vb; const g = ctx.createGain(); g.gain.value = 1; s.connect(g).connect(master); s.start(0); }

  // speech windows (for ducking the music)
  const speech = [];
  for (const g of segs) for (const e of g.script.timeline || []) if (e.do === 'say') speech.push([g.start + e.t, g.start + e.t + (e.dur || 2)]);

  // ---------- music ----------
  if (opt.musik !== false) {
    const vol = 0.45 * (opt.vol ?? 1), mus = ctx.createGain(); mus.gain.value = vol; mus.connect(master);
    if (voice || speech.length) { const duck = vol * 0.3; mus.gain.setValueAtTime(vol, 0); for (const [a, b] of speech) { mus.gain.setTargetAtTime(duck, Math.max(0, a - 0.15), 0.08); mus.gain.setTargetAtTime(vol, b + 0.25, 0.35); } }
    const echo = ctx.createDelay(1); echo.delayTime.value = 0.33; const fb = ctx.createGain(); fb.gain.value = 0.32; echo.connect(fb).connect(echo); const wet = ctx.createGain(); wet.gain.value = 0.35; echo.connect(wet).connect(mus);
    segs.forEach((g, si) => {
      const m = MOOD[opt.genre && opt.genre !== 'otomatis' ? opt.genre : opt.gamelan ? 'tradisional' : g.script.audio?.music] || MOOD.warm, beat = 60 / m.bpm, bar = beat * 4;
      const t0 = g.start + (si ? 0 : 0.2), t1 = g.start + g.dur + 0.4;
      const bus = ctx.createGain(); bus.gain.setValueAtTime(0, t0); bus.gain.linearRampToValueAtTime(1, t0 + 0.8); bus.gain.setValueAtTime(1, Math.max(t0 + 0.8, t1 - 0.8)); bus.gain.linearRampToValueAtTime(0, t1); bus.connect(mus);
      const arpOut = m.arp === 'high' ? echo : bus; if (m.arp === 'high') echo.connect(bus);
      let b = 0;
      for (let t = t0; t < t1; t += bar, b++) {
        const c = m.ch[b % 4];
        for (const n of c) tone(t, mtof(n), bar * 0.98, bus, { type: m.saw ? 'sawtooth' : 'triangle', vol: m.saw ? 0.03 : 0.05, a: 0.35, r: 0.8, detune: (n % 3) * 4 });
        if (m.drone) { tone(t, mtof(m.bass[b % 4] - 12), bar, bus, { type: 'sawtooth', vol: 0.05, a: 1, r: 1 }); tone(t + bar * 0.5, mtof(c[2] + 13), bar * 0.5, bus, { vol: 0.015, a: 0.8, r: 0.6 }); }
        if (m.vinyl) for (let k = 0; k < 6; k++) noise(t + Math.random() * bar, 0.01, bus, { hp: 3000, vol: 0.06, a: 0.001, r: 0.008 });
        if (m.gong && b % 4 === 0) { tone(t, mtof(36), bar * 1.5, bus, { vol: 0.16, a: 0.005, r: 2.2 }); tone(t, mtof(36) * 2.76, bar, bus, { vol: 0.04, a: 0.005, r: 1.6 }); }
        for (let k = 0; k < (m.pulse ? 8 : 4); k++) { const tt = t + k * (m.pulse ? beat / 2 : beat); if (tt < t1) tone(tt, mtof(m.bass[b % 4]), (m.pulse ? beat / 2 : beat) * 0.8, bus, { vol: m.pulse ? 0.13 : 0.11, a: 0.01, r: 0.12 }); }
        if (m.arp === 'gamelan') { const pent = [0, 2, 4, 7, 9]; for (let k = 0; k < 8; k++) { const tt = t + k * beat / 2; if (tt >= t1) break; const n = 72 + pent[(k * 3 + b) % 5]; tone(tt, mtof(n), beat * 0.9, bus, { vol: 0.045, a: 0.002, r: 0.6 }); tone(tt, mtof(n) * 2.92, beat * 0.4, bus, { vol: 0.012, a: 0.002, r: 0.3 }); } }
        else if (m.arp) { const step = m.arp === 'sparse' ? beat : beat / 2, notes = [...c, c[0] + 12, c[1] + 12]; for (let k = 0; k * step < bar - 0.01; k++) { const tt = t + k * step; if (tt < t1 && (m.arp !== 'sparse' || k % 2 === 0)) tone(tt, mtof(notes[k % notes.length] + (m.arp === 'high' ? 12 : 0)), step * 0.9, arpOut, { vol: m.arp === 'high' ? 0.035 : 0.05, a: 0.004, r: 0.25 }); } }
        if (m.drum) for (let k = 0; k < 8; k++) {
          const tt = t + k * beat / 2; if (tt >= t1) break;
          if (m.drum === 'heart') { if (k === 0 || k === 1) tone(tt + (k ? 0.06 : 0), 70, 0.14, bus, { vol: 0.4, a: 0.002, r: 0.1, to: 40 }); continue; }
          if (m.drum === 'epic') { if (k % 2 === 0) tone(tt, 90, 0.35, bus, { vol: 0.5, a: 0.002, r: 0.3, to: 45 }); if (k === 7) for (let z = 0; z < 4; z++) tone(tt + z * 0.05, 140 - z * 15, 0.12, bus, { vol: 0.25, a: 0.002, r: 0.1, to: 70 }); continue; }
          if (m.drum === 'kendang') { if ([0, 3, 5].includes(k)) tone(tt, 110, 0.18, bus, { vol: 0.35, a: 0.002, r: 0.15, to: 75 }); if ([2, 6, 7].includes(k)) tone(tt, 330, 0.08, bus, { vol: 0.18, a: 0.001, r: 0.06, to: 250 }); continue; }
          if (m.drum === 'lofi') { if (k === 0 || k === 5) tone(tt, 90, 0.2, bus, { vol: 0.3, a: 0.004, r: 0.15, to: 45 }); if (k === 2 || k === 6) noise(tt + 0.02, 0.14, bus, { bp: 1500, q: 0.6, vol: 0.1, a: 0.004, r: 0.1 }); noise(tt + (k % 2 ? 0.04 : 0), 0.03, bus, { hp: 6000, vol: 0.02, a: 0.001, r: 0.02 }); continue; }
          if (m.drum !== 'tick' && k % 4 === 0) tone(tt, 120, 0.16, bus, { vol: m.drum === 'pop' ? 0.45 : 0.28, a: 0.002, r: 0.12, to: 42 });
          if (m.drum === 'pop' && (k === 2 || k === 6)) noise(tt, 0.12, bus, { bp: 1800, q: 0.8, vol: 0.16, a: 0.002, r: 0.08 });
          noise(tt, 0.04, bus, { hp: 7000, vol: m.drum === 'tick' ? 0.05 : 0.035, a: 0.001, r: 0.03 });
        }
      }
    });
  }

  // ---------- effects and ambience ----------
  if (opt.sfx !== false) {
    const fx = ctx.createGain(); fx.gain.value = 0.9; fx.connect(master);
    const amb = ctx.createGain(); amb.gain.value = 0.85; amb.connect(master);
    const S = {
      whoosh: (t, v = 0.12) => noise(t, 0.45, fx, { bp: 600, q: 0.7, sweep: [400, 2600], vol: v, a: 0.18, r: 0.2 }),
      thunder: (t) => { noise(t, 0.18, fx, { hp: 1500, vol: 0.4, a: 0.002, r: 0.15 }); noise(t + 0.05, 2.8, fx, { lp: 700, sweep: [700, 120], vol: 0.8, a: 0.03, r: 1.8 }); },
      firework: (t) => { tone(t, 700, 0.8, fx, { vol: 0.05, to: 2600, a: 0.05, r: 0.05 }); noise(t + 0.85, 0.7, fx, { lp: 2500, vol: 0.6, a: 0.002, r: 0.5 }); for (let i = 0; i < 8; i++) noise(t + 1.0 + i * 0.07 + Math.random() * 0.05, 0.03, fx, { hp: 5000, vol: 0.12, a: 0.001, r: 0.02 }); },
      pop: (t) => { noise(t, 0.08, fx, { bp: 1200, vol: 0.35, a: 0.001, r: 0.06 }); tone(t, 320, 0.15, fx, { vol: 0.15, to: 90, a: 0.002, r: 0.1 }); for (let i = 0; i < 5; i++) noise(t + 0.1 + i * 0.06, 0.03, fx, { hp: 4000, vol: 0.08, a: 0.001, r: 0.02 }); },
      lightsOff: (t) => { tone(t, 1000, 0.02, fx, { type: 'square', vol: 0.1, a: 0.001, r: 0.01 }); tone(t + 0.02, 120, 0.9, fx, { type: 'sawtooth', vol: 0.05, to: 35, r: 0.3 }); },
      quake: (t, d = 2.6) => { tone(t, 38, d, fx, { vol: 0.35, a: 0.15, r: 0.8 }); noise(t, d, fx, { lp: 160, vol: 0.7, a: 0.1, r: 0.9 }); },
      sparkle: (t) => { [84, 88, 91, 96, 100].forEach((n, i) => tone(t + i * 0.08, mtof(n), 0.5, fx, { vol: 0.05, a: 0.003, r: 0.4 })); },
      wind: (t, d = 3) => noise(t, d, fx, { bp: 500, q: 0.6, sweep: [350, 900], vol: 0.22, a: 0.8, r: 1.2 }),
      rainStart: (t) => noise(t, 4, fx, { hp: 500, lp: 4000, vol: 0.2, a: 2.5, r: 1.5 }),
      screech: (t, d = 1.4) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(1100, t); o.frequency.linearRampToValueAtTime(820, t + d); const lfo = ctx.createOscillator(); lfo.frequency.value = 22; const lg = ctx.createGain(); lg.gain.value = 40; lfo.connect(lg).connect(o.frequency); const bpf = ctx.createBiquadFilter(); bpf.type = 'bandpass'; bpf.frequency.value = 1500; bpf.Q.value = 3; const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16, t + 0.08); g.gain.setTargetAtTime(0, t + d - 0.2, 0.08); o.connect(bpf).connect(g).connect(fx); o.start(t); lfo.start(t); o.stop(t + d + 0.3); lfo.stop(t + d + 0.3); noise(t, d, fx, { hp: 2500, vol: 0.06, a: 0.05, r: 0.2 }); },
      crash: (t) => { noise(t, 0.9, fx, { lp: 1800, vol: 0.9, a: 0.002, r: 0.7 }); [523, 740, 1180].forEach((f, i) => tone(t + i * 0.03, f, 0.5, fx, { type: 'square', vol: 0.04, a: 0.001, r: 0.4 })); tone(t, 90, 0.4, fx, { vol: 0.5, to: 40, a: 0.002, r: 0.3 }); },
      engine: (t, d) => { tone(t, 55, d, fx, { type: 'sawtooth', vol: 0.05, to: 95, a: 0.2, r: 0.4 }); noise(t, d, fx, { lp: 350, vol: 0.12, a: 0.2, r: 0.4 }); },
      steps: (t, d, gap) => { for (let x = 0; x < d; x += gap) noise(t + x, 0.06, fx, { lp: 420, vol: 0.22, a: 0.002, r: 0.05 }); },
      punch: (t) => { noise(t - 0.08, 0.1, fx, { bp: 900, q: 0.8, sweep: [500, 2000], vol: 0.08, a: 0.04, r: 0.04 }); noise(t, 0.07, fx, { lp: 1500, vol: 0.7, a: 0.001, r: 0.05 }); tone(t, 160, 0.12, fx, { vol: 0.5, to: 55, a: 0.001, r: 0.1 }); },
      block: (t) => { tone(t, 230, 0.08, fx, { vol: 0.35, a: 0.001, r: 0.06 }); noise(t, 0.05, fx, { bp: 900, q: 2, vol: 0.3, a: 0.001, r: 0.04 }); },
      thud: (t, v = 0.55) => { tone(t, 95, 0.22, fx, { vol: v, to: 38, a: 0.002, r: 0.18 }); noise(t, 0.12, fx, { lp: 400, vol: v * 0.8, a: 0.002, r: 0.1 }); },
      ring: (t) => { for (let i = 0; i < 8; i++) tone(t + i * 0.12, i % 2 ? 1600 : 1300, 0.1, fx, { type: 'square', vol: 0.025, a: 0.003, r: 0.03 }); },
      shutter: (t) => { noise(t, 0.025, fx, { hp: 2000, vol: 0.3, a: 0.001, r: 0.02 }); noise(t + 0.09, 0.03, fx, { hp: 1500, vol: 0.25, a: 0.001, r: 0.02 }); },
      claps: (t, n = 6) => { for (let i = 0; i < n; i++) noise(t + i * 0.24 + Math.random() * 0.03, 0.06, fx, { bp: 1400, q: 0.7, vol: 0.35, a: 0.001, r: 0.05 }); },
      boing: (t) => { const o = ctx.createOscillator(); o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(520, t + 0.12); o.frequency.exponentialRampToValueAtTime(260, t + 0.45); const g = ctx.createGain(); g.gain.setValueAtTime(0.18, t); g.gain.setTargetAtTime(0, t + 0.3, 0.06); o.connect(g).connect(fx); o.start(t); o.stop(t + 0.7); },
      // wayang: the dalang's keprak (metal plates kicked against the puppet box) and the cempala knock on the box
      keprak: (t, n = 3) => { for (let i = 0; i < n; i++) { const x = t + i * 0.11 + (i === n - 1 ? 0.06 : 0); noise(x, 0.07, fx, { bp: 3200, q: 3.5, vol: 0.32, a: 0.001, r: 0.06 }); tone(x, 2150 + i * 90, 0.06, fx, { type: 'square', vol: 0.03, a: 0.001, r: 0.05 }); } },
      dhodhog: (t, n = 1) => { for (let i = 0; i < n; i++) { tone(t + i * 0.16, 140, 0.12, fx, { vol: 0.45, a: 0.001, r: 0.09, to: 90 }); noise(t + i * 0.16, 0.04, fx, { lp: 900, vol: 0.25, a: 0.001, r: 0.03 }); } },
      sting: (t) => { [57, 60, 64].forEach((n) => tone(t, mtof(n), 0.6, fx, { type: 'sawtooth', vol: 0.05, a: 0.005, r: 0.5 })); noise(t, 0.1, fx, { lp: 900, vol: 0.3, a: 0.001, r: 0.08 }); },
      strum: (t) => { [52, 57, 62, 67, 71, 76].forEach((n, i) => tone(t + i * 0.02, mtof(n), 0.9, fx, { type: 'triangle', vol: 0.04, a: 0.002, r: 0.7 })); },
      slurp: (t) => noise(t, 0.35, fx, { bp: 700, q: 4, sweep: [500, 1200], vol: 0.12, a: 0.05, r: 0.1 }),
      honk: (t) => { tone(t, 420, 0.35, fx, { type: 'square', vol: 0.03, a: 0.01, r: 0.05 }); tone(t, 520, 0.35, fx, { type: 'square', vol: 0.025, a: 0.01, r: 0.05 }); },
    };
    const AMB = {
      waves: (t0, t1) => { for (let t = t0; t < t1; t += 4.5) noise(t, 3.2, amb, { lp: 900, sweep: [500, 1400], vol: 0.35, a: 1.4, r: 1.6 }); },
      water: (t0, t1) => { for (let t = t0; t < t1; t += 3) noise(t, 3.2, amb, { bp: 1200, q: 0.5, vol: 0.08, a: 1, r: 1 }); },
      traffic: (t0, t1) => { noise(t0, t1 - t0, amb, { lp: 320, vol: 0.28, a: 0.8, r: 0.8 }); for (let t = t0 + 3 + Math.random() * 4; t < t1; t += 6 + Math.random() * 8) (Math.random() < 0.35 ? S.honk : (x) => noise(x, 2.2, amb, { lp: 600, sweep: [300, 900], vol: 0.2, a: 0.9, r: 0.9 }))(t); },
      birds: (t0, t1) => { noise(t0, t1 - t0, amb, { bp: 900, q: 0.4, vol: 0.05, a: 1, r: 1 }); for (let t = t0 + 0.5 + Math.random(); t < t1; t += 1.2 + Math.random() * 2.2) { const f = 2600 + Math.random() * 1800, n = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) tone(t + i * 0.11, f, 0.08, amb, { vol: 0.05, to: f * (1.2 + Math.random() * 0.3), a: 0.005, r: 0.05 }); } },
      crickets: (t0, t1) => { for (let t = t0; t < t1; t += 0.9 + Math.random() * 0.6) for (let i = 0; i < 4; i++) tone(t + i * 0.045, 4600, 0.025, amb, { vol: 0.035, a: 0.002, r: 0.015 }); },
      rain: (t0, t1, v = 0.35) => noise(t0, t1 - t0, amb, { hp: 600, lp: 5000, vol: v, a: 0.8, r: 0.8 }),
      room: (t0, t1) => noise(t0, t1 - t0, amb, { lp: 200, vol: 0.05, a: 0.5, r: 0.5 }),
    };
    segs.forEach((g, si) => {
      let stung = false;
      const w = g.script.world || {}, set = w.set, at = w.atmos || {}, t0 = g.start, t1 = g.start + g.dur, night = w.time === 'night';
      if (si) S.whoosh(t0 - 0.2, 0.1);
      // ambience
      if (['hujan', 'gerimis', 'badai'].includes(at.suasana)) AMB.rain(t0, t1, at.inside ? 0.12 : at.suasana === 'gerimis' ? 0.2 : 0.38);
      if (at.inside) AMB.room(t0, t1);
      else if (BEACH.has(set)) AMB.waves(t0, t1);
      else if (WATER.has(set)) { AMB.water(t0, t1); AMB.birds(t0, t1); }
      else if (CITY.has(set)) AMB.traffic(t0, t1);
      else AMB.birds(t0, t1);
      if (night && !at.inside) AMB.crickets(t0, t1);
      // animals and machines placed in the scene make their own sounds now and then
      const props = w.sceneProps || [];
      const every = (gap, f) => { for (let t = t0 + 1 + Math.random() * gap; t < t1 - 0.5; t += gap * (0.7 + Math.random() * 0.6)) f(t); };
      if (props.includes('ayam')) every(4, (t) => { for (let i = 0; i < 4; i++) tone(t + i * 0.09, 700 + i * 40, 0.07, amb, { type: 'square', vol: 0.025, to: 500, a: 0.004, r: 0.04 }); });
      if (props.includes('sapi')) every(7, (t) => { tone(t, 150, 1.1, amb, { type: 'sawtooth', vol: 0.06, to: 110, a: 0.15, r: 0.4 }); tone(t, 300, 1.1, amb, { vol: 0.02, to: 220, a: 0.15, r: 0.4 }); });
      if (props.includes('kambing')) every(6, (t) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 420; const l = ctx.createOscillator(); l.frequency.value = 18; const lg = ctx.createGain(); lg.gain.value = 60; l.connect(lg).connect(o.frequency); const gg = ctx.createGain(); gg.gain.setValueAtTime(0, t); gg.gain.linearRampToValueAtTime(0.04, t + 0.05); gg.gain.setTargetAtTime(0, t + 0.6, 0.08); o.connect(gg).connect(amb); o.start(t); l.start(t); o.stop(t + 1); l.stop(t + 1); });
      if (props.includes('bebek')) every(3.5, (t) => { for (let i = 0; i < 2; i++) noise(t + i * 0.18, 0.12, amb, { bp: 1100, q: 6, vol: 0.12, a: 0.005, r: 0.06 }); });
      if (props.includes('kuda') || props.includes('bendi')) { every(8, (t) => tone(t, 600, 0.9, amb, { type: 'sawtooth', vol: 0.03, to: 300, a: 0.05, r: 0.3 })); for (let t = t0 + 0.5; t < t1; t += 0.42) noise(t, 0.04, amb, { bp: 1200, q: 3, vol: props.includes('bendi') ? 0.05 : 0, a: 0.001, r: 0.03 }); }
      if (props.includes('monyet')) every(5, (t) => { tone(t, 500, 0.3, amb, { type: 'triangle', vol: 0.04, to: 900, a: 0.02, r: 0.1 }); tone(t + 0.35, 900, 0.3, amb, { type: 'triangle', vol: 0.04, to: 500, a: 0.02, r: 0.1 }); });
      if (props.includes('kucing')) every(7, (t) => tone(t, 700, 0.6, amb, { type: 'triangle', vol: 0.035, to: 1000, a: 0.05, r: 0.2 }));
      if (props.includes('anjing')) every(6, (t) => { for (let i = 0; i < 2; i++) noise(t + i * 0.25, 0.1, amb, { bp: 600, q: 2, vol: 0.2, a: 0.004, r: 0.07 }); });
      if (props.includes('ikan') || props.includes('lumba')) every(3, (t) => noise(t, 0.35, amb, { bp: 1800, q: 0.8, vol: 0.12, a: 0.005, r: 0.25 }));
      if (props.includes('lumba')) every(5, (t) => { for (let i = 0; i < 6; i++) tone(t + i * 0.05, 3000, 0.02, amb, { vol: 0.03, a: 0.001, r: 0.01 }); });
      if (props.includes('burung')) every(1.4, (t) => tone(t, 3200, 0.1, amb, { vol: 0.04, to: 4200, a: 0.004, r: 0.05 }));
      if (['transpadang', 'bus', 'truk', 'angkot'].some(x => props.includes(x))) noise(t0, t1 - t0, amb, { lp: 220, vol: 0.12, a: 0.6, r: 0.6 });
      if (props.includes('pabrik')) noise(t0, t1 - t0, amb, { lp: 140, vol: 0.12, a: 0.6, r: 0.6 });
      // timed events (weather, fireworks, the crash shake ...)
      const evs = (at.events || []).map(e => ({ t: t0 + e.t, k: e.k }));
      for (const e of evs) ({ petir: S.thunder, kembang_api: S.firework, konfeti: S.pop, lampu_padam: S.lightsOff, angin: S.wind, gempa: S.quake, kilau: S.sparkle, hujan_mulai: S.rainStart })[e.k]?.(e.t);
      // wayang: the dalang knocks the box when a scene opens and when a new puppet starts speaking, keprak on every move
      if (opt.wayang) {
        S.dhodhog(t0 + 0.05, 3); S.keprak(t0 + 0.35, 4);
        let last = '';
        for (const e of g.script.timeline || []) {
          const t = t0 + e.t; if (t < t0 + 0.3 || t > t1 - 0.3) continue;
          if (e.do === 'say' && e.who !== last) { last = e.who; S.dhodhog(t - 0.22); }
          if (['walk', 'run', 'gesture', 'wave', 'point'].includes(e.do) || e.do === 'mood' && e.mood === 'surprised') S.keprak(t, e.do === 'run' || e.name === 'pukul' || e.mood === 'surprised' ? 5 : 2);
        }
      }
      // what the characters do
      for (const e of g.script.timeline || []) {
        const t = t0 + e.t; if (t < t0 - 0.5 || t > t1) continue;
        if (e.do === 'ride' && e.path) { const fast = (e.speed || 0) >= 8; if (e.vehicle !== 'sepeda' && e.vehicle !== 'skateboard') S.engine(t, fast ? 2.4 : 2); if (fast && evs.some(x => x.k === 'gempa' && x.t > t && x.t < t + 3.5)) { S.screech(t + 0.4); S.crash(evs.find(x => x.k === 'gempa' && x.t > t).t); } }
        else if (e.do === 'run') { if (!opt.wayang) S.steps(t, 1.8, 0.28); }
        else if (e.do === 'walk') { if (!opt.wayang) S.steps(t, 2.4, 0.5); }   // puppets glide: no footsteps
        else if (e.do === 'crouch' && evs.some(x => x.k === 'gempa' && Math.abs(x.t - t) < 0.3)) S.thud(t);
        else if (e.do === 'gesture') {
          if (e.name === 'pukul') { const d = e.dur || 1.2; for (let x = 0.25; x < d - 0.1; x += 0.7) S.punch(t + x); }
          else if (e.name === 'tendang') { S.whoosh(t + 0.1, 0.14); S.thud(t + 0.45, 0.6); }
          else if (e.name === 'tangkis') S.block(t + 0.3);
          else if (e.name === 'hindar') S.whoosh(t + 0.05, 0.12);
        } else if (e.do === 'hold') {
          ({ telepon: S.ring, selfie: (x) => S.shutter(x + 0.7), kamera: (x) => S.shutter(x + 0.6), tepuk_tangan: (x) => S.claps(x + 0.2), lompat: (x) => { S.boing(x + 0.05); S.boing(x + 0.75); }, main_gitar: (x) => { S.strum(x + 0.2); S.strum(x + 1.2); }, minum: (x) => S.slurp(x + 0.8) })[e.item]?.(t);
        }
        if (e.do === 'mood' && e.mood === 'surprised' && (e.dur || 0) < 2.5 && !stung && !(g.script.timeline || []).some(x => x.do === 'gesture' && Math.abs(x.t - e.t) < 0.6)) { stung = true; S.sting(t); }
      }
    });
  }
  const buf = await ctx.startRendering();
  return buf.getChannelData(0);
}

// director.js — turns a JSON script into per-frame states for characters and camera
import { THREE, V, clamp, lerp, smooth, ease, win, pulse, angLerp, noise1, deg } from './core.js';
import { STEP, PRESETS, mergeSpec } from './character.js';

export const MOODS = {
  neutral: { smile: 0.3 }, happy: { smile: 0.85, squint: 0.35, blush: 0.25 }, laugh: { smile: 1, open: 0.7, squint: 0.6, blush: 0.4 },
  surprised: { smile: 0.1, open: 0.45, brow: 1, wide: 1 }, sad: { smile: 0, sad: 1, brow: 0.3, squint: 0.15 }, angry: { smile: 0, angry: 1, squint: 0.3 },
  thinking: { smile: 0.1, brow: 0.5, squint: 0.2 }, shy: { smile: 0.55, blush: 0.9, squint: 0.2 }, awe: { smile: 0.15, open: 0.3, brow: 0.8, wide: 0.7 },
  determined: { smile: 0.75, brow: -0.3, squint: 0.25 }, worried: { smile: 0, sad: 0.6, brow: 0.6 }, smirk: { smile: 0.55, brow: -0.1, squint: 0.3 },
  sleepy: { smile: 0.15, squint: 0.85, brow: -0.2 }, love: { smile: 0.95, blush: 1, squint: 0.45, brow: 0.3 }, confused: { smile: 0.05, brow: 0.75, squint: 0.15, open: 0.1 },
  scared: { smile: 0, open: 0.35, wide: 1, sad: 0.6, brow: 1 }, proud: { smile: 0.7, brow: -0.4, squint: 0.45 }, disgust: { smile: 0, angry: 0.35, squint: 0.65, sad: 0.35 },
  cry: { smile: 0, sad: 1, squint: 0.55, open: 0.25, brow: 0.7, tears: 1 }, excited: { smile: 1, open: 0.5, wide: 0.6, brow: 0.7, blush: 0.35 }, bored: { smile: 0.1, squint: 0.5, brow: -0.25 },
};
const FACE_KEYS = ['smile', 'open', 'brow', 'squint', 'wide', 'blush', 'angry', 'sad', 'tears'];
const GEST_IN = 0.3;

export class Director {
  constructor(script, lip) {
    this.S = script; this.dur = script.duration;
    this.lip = lip || { lines: [] };
    this.ids = Object.keys(script.cast);
    this.plan = {};
    for (const id of this.ids) this.plan[id] = this.planChar(id);
    for (const id of this.ids) this.planYaw(id);
    // a narrated line (vo) is not spoken by anyone on screen, so nobody turns to look at its "speaker"
    this.lines = (script.timeline || []).filter(e => e.do === 'say' && !e.vo).map((e, i) => ({ ...e, idx: i }));
  }
  ev(id) { return (this.S.timeline || []).filter(e => e.who === id || (Array.isArray(e.who) && e.who.includes(id))).sort((a, b) => a.t - b.t); }

  // ---------- motion (walk segments) ----------
  planChar(id) {
    const c = this.S.cast[id];
    let pos = V(...(c.start || [0, 0, 0])); let tcur = 0;
    const segs = []; let sAcc = 0;
    for (const e of this.ev(id)) {
      if (e.do !== 'walk' && e.do !== 'run' && !(e.do === 'ride' && (e.path || e.to))) continue;
      const pts = e.path ? e.path.map(p => V(...p)) : [V(...e.to)];
      let v = e.speed || (e.do === 'run' ? 3.0 : e.do === 'ride' ? ({ sepeda: 4, motor: 7, skuter: 3.5, skateboard: 3.2 }[e.vehicle] || 4) : 1.25);
      let t0 = Math.max(e.t, tcur);
      // whole path as one move with accel/decel at its ends
      const poly = [pos.clone(), ...pts]; let Ltot = 0; for (let i = 1; i < poly.length; i++) Ltot += poly[i].distanceTo(poly[i - 1]);
      if (Ltot < 0.01) continue;
      let ta = 0.6, td = 0.7; if (Ltot < v * (ta + td) / 2) { v = Ltot / ((ta + td) / 2); }
      const cruise = (Ltot - v * (ta + td) / 2) / v; const T = ta + cruise + td;
      segs.push({ t0, t1: t0 + T, s0: sAcc, L: Ltot, v, ta, td, poly, run: e.do === 'run' });
      sAcc += Ltot; tcur = t0 + T; pos = pts[pts.length - 1].clone();
    }
    // path lookup over concatenated polylines
    const nodes = [V(...(c.start || [0, 0, 0]))]; for (const sg of segs) for (let i = 1; i < sg.poly.length; i++) nodes.push(sg.poly[i]);
    const cum = [0]; for (let i = 1; i < nodes.length; i++) cum.push(cum[i - 1] + nodes[i].distanceTo(nodes[i - 1]));
    const pathAt = (s) => {
      if (nodes.length < 2) return { p: nodes[0].clone(), dir: V(0, 0, 1) };
      let i = 1; while (i < nodes.length - 1 && cum[i] < s) i++;
      const a = nodes[i - 1], b = nodes[i]; const L = Math.max(1e-6, cum[i] - cum[i - 1]);
      const dir = b.clone().sub(a).normalize(); const u = (s - cum[i - 1]) / L;
      return { p: a.clone().lerp(b, u).add(u > 1 ? dir.clone().multiplyScalar(0) : V()), dir: dir.clone(), raw: a.clone().add(dir.clone().multiplyScalar(s - cum[i - 1])) };
    };
    const sAt = (t) => {
      let s = 0;
      for (const sg of segs) {
        if (t <= sg.t0) break;
        const tt = Math.min(t, sg.t1) - sg.t0; const { v, ta, td } = sg; const T = sg.t1 - sg.t0;
        let d;
        if (tt < ta) d = v * tt * tt / (2 * ta);
        else if (tt < T - td) d = v * ta / 2 + v * (tt - ta);
        else { const r = T - tt; d = sg.L - v * r * r / (2 * td); }
        s = sg.s0 + Math.min(sg.L, d);
      }
      return s;
    };
    const vAt = (t) => { for (const sg of segs) if (t > sg.t0 && t < sg.t1) { const tt = t - sg.t0, T = sg.t1 - sg.t0; if (tt < sg.ta) return sg.v * tt / sg.ta; if (tt > T - sg.td) return sg.v * (T - tt) / sg.td; return sg.v; } return 0; };
    const posAt = (t) => { const q = pathAt(sAt(t)); return q.raw || q.p; };
    return { segs, pathAt, sAt, vAt, posAt, run: (t) => segs.some(sg => t > sg.t0 && t < sg.t1 && sg.run) };
  }
  pos(id, t) { return this.plan[id].posAt(t); }
  headPos(id, t) { const c = this.S.cast[id]; const h = (c.height || PRESETS[c.preset || 'hero']?.height || 1); const sit = this.weight(id, t, 'sit'), cr = this.weight(id, t, 'crouch'); return this.pos(id, t).add(V(0, 0.12 + (1.62 - sit * 0.43 - cr * 0.47) * h, 0)); }
  target(id, t, tg) {
    if (tg === 'camera') return this._cam ? this._cam.clone() : this.headPos(id, t).add(V(0, 0, 2));
    if (Array.isArray(tg)) return V(...tg);
    if (typeof tg === 'string' && this.S.cast[tg]) return this.headPos(tg, t);
    if (tg === 'cat' && this.S.world.props) { const c = this.S.world.props.find(p => p.type === 'cat'); if (c) return V(c.pos[0], 0.55, c.pos[2]); }
    return null;
  }
  planYaw(id) {
    const P = this.plan[id]; const c = this.S.cast[id]; const evs = this.ev(id);
    const dt = 1 / 60, n = Math.ceil(this.dur / dt) + 2; const tab = new Float32Array(n);
    let y = deg(c.yaw || 0);
    let goal = y;
    for (let i = 0; i < n; i++) {
      const t = i * dt;
      const moving = P.segs.some(sg => t >= sg.t0 && t < sg.t1);
      if (moving) { const q = P.pathAt(P.sAt(t) + 0.15); goal = Math.atan2(q.dir.x, q.dir.z); }
      else {
        let last = null; for (const e of evs) { if (e.t > t) break; if (e.do === 'face' || e.do === 'turn') last = e; }
        if (last) {
          if (last.do === 'turn') goal = deg(last.yaw);
          else { const tp = this.target(id, t, last.target); if (tp) { const d = tp.clone().sub(this.pos(id, t)); if (d.lengthSq() > 1e-4) goal = Math.atan2(d.x, d.z); } }
        }
      }
      let spin = 0; for (const e of evs) if (e.do === 'outfit' && e.fx === 'spin') spin += 4 * Math.PI * smooth((t - e.t + 0.45) / 0.9);
      y = angLerp(y, goal, 1 - Math.exp(-dt * (moving ? 9 : 5)));
      tab[i] = y + spin;
    }
    P.yawTab = tab;
  }
  yaw(id, t) { const tab = this.plan[id].yawTab; const f = clamp(t, 0, this.dur) * 60; const i = Math.floor(f); return angLerp(tab[i], tab[Math.min(i + 1, tab.length - 1)], f - i); }

  weight(id, t, kind) {
    let w = 0;
    for (const e of this.ev(id)) if (e.do === kind) { const d = e.dur ?? 3; w = Math.max(w, pulse(t, e.t, e.t + 0.7, e.t + d - 0.7, e.t + d)); }
    return w;
  }

  // ---------- per-frame character state ----------
  charState(id, t, ch) {
    const P = this.plan[id]; const c = this.S.cast[id]; const evs = this.ev(id);
    const s = P.sAt(t), v = P.vAt(t);
    const pos = this.pos(id, t).setY(0.12);
    const st = { pos, yaw: this.yaw(id, t), s, w: clamp(v / 1.25, 0, 1), pathAt: (ss) => { const q = P.pathAt(ss); return { p: (q.raw || q.p).setY(0.12), dir: q.dir }; }, t };
    st.crouch = this.weight(id, t, 'crouch'); st.sit = this.weight(id, t, 'sit');
    // riding a vehicle: the body follows the path, the legs stop walking and ride instead
    st.ride = 0; for (const e of evs) if (e.do === 'ride') { const d = e.dur ?? 999; const w = t < e.t ? 0 : t > e.t + d ? 1 - clamp((t - e.t - d) / 0.4, 0, 1) : 1; if (w > st.ride) { st.ride = w; st.vehicle = e.vehicle || 'sepeda'; } }
    if (st.ride > 0) { st.rideS = s; st.rideV = v; st.w *= 1 - st.ride; }
    // holding an object / doing an action with the hands
    st.hold = 0; for (const e of evs) if (e.do === 'hold') { const d = e.dur ?? 3; const w = pulse(t, e.t, e.t + 0.35, e.t + d - 0.35, e.t + d); if (w > st.hold) { st.hold = w; st.item = e.item; } }
    if (st.hold > 0 && st.item === 'lompat') { const u = clamp((t - (evs.find(e => e.do === 'hold' && e.item === 'lompat' && t >= e.t && t <= e.t + (e.dur ?? 3))?.t ?? t)) / 0.7, 0, 3); st.jump = Math.max(0, Math.sin(Math.PI * (u % 1))) * (u < 2 ? 1 : 0); }
    // gestures
    const g = {};
    for (const e of evs) {
      if (e.do === 'gesture' || e.do === 'wave' || e.do === 'point') {
        const name = e.do === 'gesture' ? e.name : e.do; const d = e.dur ?? 1.5;
        let key = name; if (name === 'wave' || name === 'point' || name === 'hand') key = name + (e.hand || (name === 'wave' ? 'R' : 'R'));
        const wgt = pulse(t, e.t, e.t + GEST_IN, e.t + d - GEST_IN, e.t + d) * (e.amount ?? 1);
        g[key] = Math.max(g[key] || 0, wgt);
        if (name === 'point' && wgt > 0) st.pointAt = this.target(id, t, e.target) || pos.clone().add(V(0, 1.4, 3));
      }
      if (e.do === 'headphones') { const on = e.on !== false; g.headphones = Math.max(g.headphones || 0, pulse(t, e.t, e.t + 0.4, e.t + 1.6, e.t + 2.0)); }
      if (e.do === 'groove') g.groove = Math.max(g.groove || 0, pulse(t, e.t, e.t + 0.5, e.t + (e.dur ?? 999) - 0.5, e.t + (e.dur ?? 999)));
    }
    // headphones on/off state
    let hp = 0; for (const e of evs) if (e.do === 'headphones') hp = e.on !== false ? ease((t - e.t - 0.5) / 1.1) : 1 - ease((t - e.t - 0.5) / 1.1);
    if (!evs.some(e => e.do === 'headphones') && c.headphonesOn) hp = 1;
    st.hpOn = hp;
    // speaking
    const myLines = this.lip.lines.filter(l => l.who === id);
    let mouth = 0, talking = 0, emph = 0;
    for (const l of myLines) {
      if (t >= l.t && t < l.t + l.dur + 0.1) { const k = Math.floor((t - l.t) * 100), n = l.env.length; mouth = l.env[Math.min(Math.max(k, 0), n - 1)] || 0; let a = 0, c = 0; for (let j = Math.max(0, k - 14); j <= Math.min(n - 1, k + 4); j++) { a += l.env[j] || 0; c++; } emph = c ? a / c : 0; }
      talking = Math.max(talking, pulse(t, l.t - 0.15, l.t + 0.2, l.t + l.dur - 0.1, l.t + l.dur + 0.4) * (l.still ? 0 : (l.gesture ?? 0.8)));
    }
    st.mouth = mouth; st.emph = Math.min(1, emph * 1.6); g.talk = Math.max(g.talk || 0, talking);
    st.g = g;
    // face / mood
    const face = Object.assign({}, MOODS[c.mood || 'neutral']);
    for (const e of evs) if (e.do === 'mood') {
      const d = e.dur ?? 999; const wgt = pulse(t, e.t, e.t + 0.35, e.t + d - 0.35, e.t + d);
      if (wgt > 0) { const m = Object.assign({}, e.face || MOODS[e.mood] || {}); for (const k of FACE_KEYS) face[k] = lerp(face[k] ?? (k === 'smile' ? 0.3 : 0), m[k] ?? 0, wgt); }
    }
    if (talking > 0) face.brow = (face.brow || 0) + Math.sin(t * 5.3) * 0.25 * talking;
    st.face = face;
    // blinks: deterministic per character
    let bl = 0; const seed = id.length * 1.7 + id.charCodeAt(0) * 0.1; let b = 0.8 + (seed % 1.5);
    while (b < t + 0.3) { const d = t - b; if (d > 0 && d < 0.2) bl = Math.sin(Math.PI * d / 0.2); b += 2.6 + Math.abs(Math.sin(b * 3.7 + seed)) * 2.6; }
    st.blink = bl;
    // look target
    let look = null;
    for (const e of evs) if (e.do === 'lookAt' && t >= e.t && t < e.t + (e.dur ?? 2)) look = this.target(id, t, e.target);
    if (!look) {
      const speaker = this.lines.find(l => l.who !== id && t >= l.t - 0.2 && t < l.t + (l.dur || 1) + 0.3 && this.S.cast[l.who]);
      const mine = this.lines.find(l => l.who === id && t >= l.t - 0.2 && t < l.t + (l.dur || 1) + 0.3);
      if (st.w > 0.3) look = pos.clone().add(V(Math.sin(st.yaw) * 6, 1.5, Math.cos(st.yaw) * 6));
      else if (mine && mine.to) look = this.target(id, t, mine.to);
      else if (speaker && this.pos(speaker.who, t).distanceTo(pos) < 8) look = this.headPos(speaker.who, t);
      else if (mine) { const other = this.ids.filter(o => o !== id && !this.S.cast[o].figuran).sort((a, b2) => this.pos(a, t).distanceTo(pos) - this.pos(b2, t).distanceTo(pos))[0]; if (other && this.pos(other, t).distanceTo(pos) < 6) look = this.headPos(other, t); }
      if (!look) { let lf = null; for (const e of evs) { if (e.t > t) break; if (e.do === 'face') lf = e; } if (lf && st.w < 0.3) look = this.target(id, t, lf.target); }
      if (!look) look = pos.clone().add(V(Math.sin(st.yaw) * 6, 1.5, Math.cos(st.yaw) * 6));
    }
    st.look = look;
    // outfit
    let spec = mergeSpec(PRESETS[c.preset || 'hero'], c.outfit || c.spec || {});
    for (const e of evs) if (e.do === 'outfit' && t >= e.t) spec = mergeSpec(spec, e.set || {});
    st.spec = spec;
    return st;
  }

  // ---------- camera ----------
  shotAt(t) { const shots = this.S.shots; let k = 0; for (let i = 0; i < shots.length; i++) if (shots[i].t <= t) k = i; const sh = shots[k]; const t1 = k + 1 < shots.length ? shots[k + 1].t : this.dur; return { sh, t0: sh.t, t1, k }; }
  camera(t) {
    const { sh, t0, t1, k } = this.shotAt(t);
    let r = this.camFor(sh, t, t0, t1);
    if (sh.blend && t < t0 + sh.blend && k > 0) { const prev = this.shotAt(t0 - 0.001); const rp = this.camFor(prev.sh, t, prev.t0, prev.t1); const u = ease((t - t0) / sh.blend); r = { pos: rp.pos.lerp(r.pos, u), tgt: rp.tgt.lerp(r.tgt, u), fov: lerp(rp.fov, r.fov, u) }; }
    const hh = sh.handheld ?? 0.35;
    if (hh > 0) { r.pos.add(V(noise1(t * 0.7, 1), noise1(t * 0.6, 2), noise1(t * 0.5, 3)).multiplyScalar(0.012 * hh)); r.tgt.add(V(noise1(t * 0.8, 4), noise1(t * 0.9, 5), 0).multiplyScalar(0.02 * hh)); }
    this._cam = r.pos.clone();
    return r;
  }
  camFor(sh, t, t0, t1) {
    const u = clamp((t - t0) / Math.max(0.01, t1 - t0), 0, 1);
    const subj = sh.subject || sh.a || sh.from || this.ids[0];
    const H = this.headPos(subj, t); const P = this.pos(subj, t).setY(0.12); const yaw = this.yaw(subj, t);
    const hgt = (H.y - 0.12) / 1.62;
    const around = (ang, dist, height) => { const a = yaw + deg(ang); return P.clone().add(V(Math.sin(a) * dist, height, Math.cos(a) * dist)); };
    const push = sh.push ?? 0.12; const pu = ease(u);
    const ang = (sh.angle ?? 15) + (sh.arc ?? 0) * pu;
    let pos, tgt, fov = sh.fov ?? 40;
    const fit = (d) => d * (1 - push * pu);
    switch (sh.cam) {
      case 'crane': {
        const e = ease(u);
        const end = around(ang, sh.dist ?? 5.5, (sh.height ?? 1.55) * hgt);
        const start = sh.startPos ? V(...sh.startPos) : around(ang + 10, 28, 24);
        pos = start.clone().lerp(end, e); pos.y = lerp(start.y, end.y, Math.pow(e, 1.3));
        tgt = (sh.startTgt ? V(...sh.startTgt) : P.clone().add(V(0, 8, -4))).lerp(P.clone().add(V(0, 1.25 * hgt, 0)), ease((u - 0.05) / 0.95)); fov = sh.fov ?? 45; break;
      }
      case 'wide': pos = around(ang, fit(sh.dist ?? 9), sh.height ?? 3); tgt = P.clone().add(V(0, 1.2, 0)); fov = sh.fov ?? 48; break;
      case 'full': pos = around(ang, fit(sh.dist ?? 3.6), (sh.height ?? 1.25) * hgt); tgt = P.clone().add(V(0, 0.95 * hgt, 0)); break;
      case 'medium': case 'track': pos = around(ang, fit(sh.dist ?? 1.9), (sh.height ?? 1.45) * hgt); tgt = H.clone().add(V(0, -0.22 * hgt, 0)); break;
      case 'closeup': pos = around(ang, fit(sh.dist ?? 1.05), (sh.height ?? 1.0) * (H.y - 0.12)); tgt = H.clone().add(V(0, -0.04, 0)); fov = sh.fov ?? 36; break;
      case 'extreme': pos = around(ang, fit(sh.dist ?? 0.6), H.y - 0.12); tgt = H.clone().add(V(0, 0.0, 0)); fov = sh.fov ?? 34; break;
      case 'feet': pos = around(ang, sh.dist ?? 1.5, 0.22); tgt = P.clone().add(V(Math.sin(yaw) * 0.3, 0.1, Math.cos(yaw) * 0.3)); break;
      case 'feetToFace': { const e = ease((u - 0.3) / 0.6); pos = around(ang, lerp(1.5, 1.2, e), lerp(0.22, 1.3 * hgt, e)); tgt = P.clone().add(V(Math.sin(yaw) * 0.3, 0.1, Math.cos(yaw) * 0.3)).lerp(H, e); break; }
      case 'orbit': { const a = lerp(sh.a0 ?? 180, sh.a1 ?? 20, ease(u)); pos = around(a, sh.dist ?? 1.9, (sh.height ?? 1.45) * hgt); tgt = H.clone().add(V(0, -0.1, 0)); break; }
      case 'lookUp': { const e = ease(u); pos = around(180 - (sh.angle ?? 8), sh.dist ?? 1.75, lerp(1.45, 1.3, e) * hgt); tgt = H.clone().lerp(P.clone().add(V(Math.sin(yaw) * 30, 11, Math.cos(yaw) * 30)), 0.25 + 0.65 * e); break; }
      case 'twoShot': case 'ots': {
        const A = this.headPos(sh.a || sh.from, t), B = this.headPos(sh.b || sh.to, t);
        if (sh.cam === 'ots') {
          const dir = B.clone().sub(A).setY(0).normalize(); const side = V(dir.z, 0, -dir.x).multiplyScalar(sh.side ?? 1);
          pos = A.clone().add(dir.clone().multiplyScalar(-fit(sh.dist ?? 0.95))).add(side.multiplyScalar(sh.shoulder ?? 0.4)).add(V(0, 0.08, 0));
          tgt = B.clone().add(V(0, -0.06, 0)); fov = sh.fov ?? 38;
        } else {
          const M = A.clone().add(B).multiplyScalar(0.5); const ax = B.clone().sub(A).setY(0); const sep = ax.length(); ax.normalize();
          const perp = V(-ax.z, 0, ax.x).multiplyScalar(sh.side ?? 1);
          const a = deg(sh.angle ?? 30); const dir = perp.clone().multiplyScalar(Math.cos(a)).add(ax.clone().multiplyScalar(Math.sin(a)));
          const app = sep * Math.cos(a); const d = fit(clamp(app * 3.1 + 1.4, 2.2, 9) * (sh.zoom ?? 1));
          pos = M.clone().add(dir.multiplyScalar(d)); pos.y = (sh.height ?? M.y - 0.15); tgt = M.clone().add(V(0, -0.25, 0)); fov = sh.fov ?? 40;
        }
        break;
      }
      case 'custom': {
        const keys = sh.keys; let i = 0; while (i < keys.length - 2 && keys[i + 1].t <= t) i++;
        const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)]; const e = ease((t - a.t) / Math.max(0.01, b.t - a.t));
        pos = V(...a.pos).lerp(V(...b.pos), e); tgt = V(...a.tgt).lerp(V(...b.tgt), e); fov = lerp(a.fov ?? 40, b.fov ?? 40, e); break;
      }
      default: pos = around(ang, 2, 1.45); tgt = H.clone();
    }
    if (sh.offset) pos.add(V(...sh.offset));
    if (sh.lookOffset) tgt.add(V(...sh.lookOffset));
    if (sh.rise) pos.y += sh.rise * pu;
    return { pos, tgt, fov };
  }

  // ---------- meta for audio ----------
  footsteps() {
    const out = {};
    for (const id of this.ids) {
      const P = this.plan[id]; const arr = []; let last = Math.floor(P.sAt(0) / STEP);
      for (let i = 1; i <= this.dur * 200; i++) { const t = i / 200; const k = Math.floor(P.sAt(t) / STEP); if (k !== last) { arr.push(+t.toFixed(3)); last = k; } }
      out[id] = arr;
    }
    return out;
  }
}

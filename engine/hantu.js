// hantu.js — Indonesian ghosts as actors for motion-3D aan: they appear behind the characters, creep closer,
// and chase whoever runs. Twelve designs (pocong, kuntilanak, genderuwo, wewe gombel, tuyul, leak, sundel bolong,
// Nyi Roro Kidul, rangda, banaspati, hantu banyu, penunggu pohon) built from primitives, with strand hair
// (hundreds of thin ribbons that sway in a vertex shader) instead of a solid hair shell.
import { THREE, M, mesh, group, rng, canvasTex, clamp, smooth, lerp, V } from './core.js';

import { HANTU, HANTU_WORDS, hantuOf } from './hantu-data.js';
export { HANTU, HANTU_WORDS, hantuOf };

// ---------- strand hair ----------
const hairUniform = { value: 0 };
export function setHairTime(t) { hairUniform.value = t; }
function hairMaterial(color, o = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: o.rough ?? 0.55, metalness: 0, side: THREE.DoubleSide, vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uT = hairUniform;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; attribute float aK; attribute float aPh;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float k2 = aK * aK;
        transformed.x += sin(uT * ${(o.speed ?? 1.6).toFixed(2)} + aPh) * ${(o.amp ?? 0.05).toFixed(3)} * k2;
        transformed.z += cos(uT * ${((o.speed ?? 1.6) * 0.8).toFixed(2)} + aPh * 1.3) * ${((o.amp ?? 0.05) * 0.7).toFixed(3)} * k2;`);
  };
  m.customProgramCacheKey = () => 'hair' + (o.amp ?? 0.05) + '_' + (o.speed ?? 1.6);
  return m;
}
// roots on a head (centre c, radius r), strands that fall with gravity; o.len length, o.n count, o.spread how wild
export function hairStrands(parent, o) {
  const R = rng(o.seed || 7), n = o.n || 320, seg = o.seg || 9;
  const pos = [], col = [], aK = [], aPh = [], idx = [];
  const base = new THREE.Color(o.color || '#141010'), tip = new THREE.Color(o.tip || o.color || '#141010');
  let vi = 0;
  for (let i = 0; i < n; i++) {
    // root on the upper/back part of the head: azimuth all round except the face, elevation above the brow
    let az = o.az ? o.az[0] + R() * (o.az[1] - o.az[0]) : R() * Math.PI * 2; const F = o.front ?? 0.55; if (!o.az && Math.cos(az) > F && !o.fringe) { if (o.front != null) az = (R() < 0.5 ? 1 : -1) * (Math.acos(F) + R() * (Math.PI - Math.acos(F)) * 0.6); else az += Math.PI * (R() < 0.5 ? 0.4 : -0.4); }
    const el = (o.minEl ?? -0.15) + R() * ((o.maxEl ?? 1.45) - (o.minEl ?? -0.15));
    const dir = V(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az));
    // az measured so that +z is the face
    const root = dir.clone().multiplyScalar(o.r * 1.01).add(o.c);
    const len = o.len * (0.75 + R() * 0.5), w = (o.w || 0.012) * (0.7 + R() * 0.6), ph = R() * 6.28;
    const side = V(dir.z, 0, -dir.x).normalize(); if (side.lengthSq() < 0.1) side.set(1, 0, 0);
    let p = root.clone();
    const wild = o.spread ?? 0.25, out = o.out ?? 0.15, lay = 1.03 + R() * 0.07, back = o.fringe ? 0 : 0.35;
    const flare = V(dir.x, 0, dir.z); if (flare.lengthSq() < 1e-4) flare.set(R() - 0.5, 0, -0.5); flare.normalize();
    const jaw = o.c.y - o.r * (o.jaw ?? 0.45);
    for (let k = 0; k <= seg; k++) {
      const u = k / seg, ww = w * (1 - u * 0.75);
      const c = base.clone().lerp(tip, u).multiplyScalar(0.55 + 0.45 * Math.min(1, u * 2 + R() * 0.2));
      pos.push(p.x - side.x * ww, p.y - side.y * ww, p.z - side.z * ww, p.x + side.x * ww, p.y + side.y * ww, p.z + side.z * ww);
      col.push(c.r, c.g, c.b, c.r, c.g, c.b); aK.push(u, u); aPh.push(ph, ph);
      if (k < seg) idx.push(vi, vi + 1, vi + 2, vi + 1, vi + 3, vi + 2);
      vi += 2;
      const step = len / seg, rel = p.clone().sub(o.c);
      if (p.y > jaw && rel.length() < o.r * 1.35) {
        // lie on the scalp: slide down the head (and a little backwards, away from the face), staying just above it
        const nrm = rel.clone().normalize(); const down = V(0, -1, -back); const tan = down.sub(nrm.clone().multiplyScalar(down.dot(nrm)));
        if (tan.lengthSq() < 1e-4) tan.copy(flare); tan.normalize().add(V((R() - 0.5) * wild * 0.3, 0, (R() - 0.5) * wild * 0.3)).normalize();
        p.add(tan.multiplyScalar(step)); const r2 = p.clone().sub(o.c); p.copy(o.c).add(r2.setLength(o.r * (lay + u * 0.08)));
      } else {
        // below the head: fall, with a flare outwards and some wave
        const d = V(0, -1, 0).add(flare.clone().multiplyScalar(out * (1 - u * 0.5))).add(V((R() - 0.5) * wild, 0, (R() - 0.5) * wild)).normalize();
        p.add(d.multiplyScalar(step));
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aK', new THREE.Float32BufferAttribute(aK, 1)); g.setAttribute('aPh', new THREE.Float32BufferAttribute(aPh, 1));
  g.setIndex(idx); g.computeVertexNormals();
  const m = mesh(g, hairMaterial(o.color || '#141010', o), parent, [0, 0, 0], [0, 0, 0], [1, 1, 1], true); m.receiveShadow = false;
  // a scalp under the strands so no skin shows between them
  if (!o.noScalp) mesh(new THREE.SphereGeometry(o.r * 1.01, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5), M(o.color || '#141010', { roughness: 0.8 }), parent, [o.c.x, o.c.y, o.c.z], [-0.55, 0, 0]);
  return m;
}

// ---------- shared pieces ----------
const skinM = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.62, sheen: 0.4, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.8 });
const glowM = (c, k = 2.2) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: k, roughness: 0.4 });
function stainTex(base, spots, seed, rips) {
  return canvasTex(256, 256, (x, w, h) => {
    const R = rng(seed); x.fillStyle = base; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { x.fillStyle = `rgba(90,80,60,${0.05 + R() * 0.08})`; x.beginPath(); x.ellipse(R() * w, R() * h, 4 + R() * 18, 3 + R() * 10, R() * 3, 0, 7); x.fill(); }
    for (const [c, n, s] of spots) for (let i = 0; i < n; i++) { x.fillStyle = c; const cx = R() * w, cy = R() * h * 0.7; x.beginPath(); x.ellipse(cx, cy, 2 + R() * s, 2 + R() * s * 0.6, R() * 3, 0, 7); x.fill(); if (R() < 0.6) { x.fillRect(cx - 1, cy, 2 + R() * 2, 10 + R() * 40); } }
    if (rips) for (let i = 0; i < 40; i++) { x.strokeStyle = 'rgba(60,50,40,.25)'; x.lineWidth = 1; x.beginPath(); const a = R() * w; x.moveTo(a, R() * h); x.lineTo(a + (R() - 0.5) * 20, R() * h); x.stroke(); }
  });
}
// a flowing dress / cloth body: lathe profile [[radius, y]...], with a ragged hem
function robe(parent, prof, mat, o = {}) {
  const pts = prof.map(([r, y]) => new THREE.Vector2(r, y));
  const geo = new THREE.LatheGeometry(pts, o.seg || 28);
  if (o.rag) { const p = geo.attributes.position; const R = rng(o.seed || 3); const cut = {}; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < prof[0][1] + 0.02) { const a = Math.round(Math.atan2(p.getZ(i), p.getX(i)) * 40); cut[a] = cut[a] ?? R() * o.rag; p.setY(i, y + cut[a]); } } geo.computeVertexNormals(); }
  return mesh(geo, mat, parent);
}
function arm(parent, side, o) {
  const sh = group(parent, [side * o.sw, o.sy, o.sz || 0]);
  const up = group(sh); mesh(new THREE.CapsuleGeometry(o.r, o.ua, 4, 10), o.sleeve || o.skin, up, [0, -o.ua / 2, 0]);
  const lo = group(up, [0, -o.ua, 0]); mesh(new THREE.CapsuleGeometry(o.r * 0.85, o.fa, 4, 10), o.skin, lo, [0, -o.fa / 2, 0]);
  const hand = group(lo, [0, -o.fa - 0.02, 0]); mesh(new THREE.SphereGeometry(o.r * 1.15, 10, 8), o.skin, hand, [0, -0.02, 0], [0, 0, 0], [1, 1.25, 0.6]);
  // long fingers with nails
  for (let f = 0; f < 4; f++) { const fg = group(hand, [(-1.5 + f) * o.r * 0.5, -0.05, 0]); fg.rotation.x = 0.25; mesh(new THREE.CylinderGeometry(o.r * 0.18, o.r * 0.14, o.finger, 5), o.skin, fg, [0, -o.finger / 2, 0]); if (o.nail) mesh(new THREE.ConeGeometry(o.r * 0.14, o.finger * 0.45, 5), o.nail, fg, [0, -o.finger - o.finger * 0.18, 0], [Math.PI, 0, 0]); }
  return { sh, up, lo, hand };
}
// a face: eyes (sclera, iris, glow), brows, mouth with teeth; o.k scales
function face(head, o) {
  const k = o.k || 1, out = {};
  for (const sx of [-1, 1]) {
    const e = group(head, [sx * 0.042 * k, 0.012 * k, 0.088 * k]);
    mesh(new THREE.SphereGeometry(0.016 * k, 12, 10), o.sclera ? M(o.sclera, { roughness: 0.25 }) : glowM(o.glow || '#ff2a1a'), e, [0, 0, 0], [0, 0, 0], [1, 0.85, 0.6]);
    if (o.iris) mesh(new THREE.SphereGeometry(0.0085 * k, 10, 8), o.glow ? glowM(o.iris, 2.5) : M(o.iris, { roughness: 0.2 }), e, [0, 0, 0.008 * k]);
    // dark sockets for a gaunt look
    if (o.socket) mesh(new THREE.SphereGeometry(0.024 * k, 10, 8), M(o.socket, { roughness: 1 }), e, [0, 0.002 * k, -0.006 * k], [0, 0, 0], [1.2, 1, 0.5]);
    if (o.brow) { const b = mesh(new THREE.BoxGeometry(0.036 * k, 0.007 * k, 0.01 * k), M(o.brow), e, [0, 0.026 * k, 0.006 * k]); b.rotation.z = -sx * (o.browA ?? 0.35); }
  }
  const mo = group(head, [0, -0.05 * k, 0.088 * k]); out.mouth = mo;
  mesh(new THREE.SphereGeometry(0.03 * k, 14, 10), M(o.mouthC || '#2a0808', { roughness: 0.7 }), mo, [0, 0, 0], [0, 0, 0], [1.25, o.open ?? 0.5, 0.35]);
  if (o.teeth) { for (let i = -3; i <= 3; i++) mesh(new THREE.ConeGeometry(0.0055 * k, (o.fang && Math.abs(i) === 2 ? 0.03 : 0.013) * k, 5), M(o.teeth, { roughness: 0.4 }), mo, [i * 0.008 * k, 0.012 * k, 0.008 * k], [Math.PI, 0, 0]); }
  if (o.nose) mesh(new THREE.SphereGeometry(0.014 * k, 10, 8), o.skin, head, [0, -0.012 * k, 0.1 * k], [0, 0, 0], [1, 1.2, 1]);
  return out;
}
function crown(parent, y, r, gold = '#d9a62a') {
  const g = group(parent, [0, y, 0]); const gm = M(gold, { metalness: 0.85, roughness: 0.3 });
  mesh(new THREE.CylinderGeometry(r, r * 1.02, 0.03, 24, 1, true), gm, g, [0, 0, 0]);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; if (Math.cos(a) < -0.3) continue; const s = mesh(new THREE.ConeGeometry(0.018, 0.06 + (i === 0 ? 0.04 : 0), 4), gm, g, [Math.sin(a) * r, 0.04, Math.cos(a) * r]); s.rotation.x = Math.cos(a) * 0.2; }
  mesh(new THREE.OctahedronGeometry(0.014), glowM('#c4102a', 0.8), g, [0, 0.03, r + 0.01]);
  return g;
}
function frangipani(parent, p) { const g = group(parent, p); for (let i = 0; i < 5; i++) { const pt = mesh(new THREE.SphereGeometry(0.018, 8, 6), M('#fbf3dc', { roughness: 0.5 }), g, [Math.cos(i * 1.256) * 0.017, Math.sin(i * 1.256) * 0.017, 0], [0, 0, 0], [1, 0.55, 0.3]); pt.rotation.z = i * 1.256; } mesh(new THREE.SphereGeometry(0.008, 8, 6), M('#f2c14e'), g, [0, 0, 0.005]); return g; }

// ---------- the twelve designs ----------
function build(jenis) {
  const root = new THREE.Group(), body = group(root), R = rng(jenis.length * 31);
  const G = { root, body, arms: [], hair: [], fire: null, h: 1.7, reach: 1, float: 0, jenis };
  const H = (y, r = 0.115) => { const h = group(body, [0, y, 0]); G.head = h; G.headR = r; return h; };
  if (jenis === 'pocong') {
    const kain = M('#e9e4d6', { roughness: 0.95, map: stainTex('#ece7da', [['rgba(120,90,60,.35)', 14, 10]], 5) });
    robe(body, [[0.001, 0.02], [0.17, 0.03], [0.2, 0.3], [0.24, 0.75], [0.25, 1.1], [0.22, 1.32], [0.16, 1.4], [0.15, 1.48]], kain);
    for (const y of [0.12, 0.85, 1.42]) mesh(new THREE.TorusGeometry(y > 1.3 ? 0.155 : y > 0.5 ? 0.245 : 0.19, 0.015, 6, 22), M('#d6cfbd', { roughness: 1 }), body, [0, y, 0], [Math.PI / 2, 0, 0]);
    const h = H(1.6, 0.13); mesh(new THREE.SphereGeometry(0.15, 20, 16), kain, h, [0, 0, -0.01], [0, 0, 0], [1, 1.12, 1]);
    // the face opening in the shroud: grey dead skin, white eyes, open mouth
    const fz = group(h, [0, -0.01, 0.075]); mesh(new THREE.SphereGeometry(0.105, 18, 14), skinM('#6f6a64'), fz, [0, 0, 0.03], [0, 0, 0], [0.85, 1, 0.75]);
    face(fz, { k: 1.2, sclera: '#f0f0ec', iris: '#20201e', socket: '#2a2624', open: 0.9, mouthC: '#1a1010', skin: skinM('#6f6a64'), nose: 1 });
    const tie = group(h, [0, 0.19, 0]); mesh(new THREE.SphereGeometry(0.06, 12, 10), kain, tie, [0, 0, 0], [0, 0, 0], [1, 0.6, 1]); for (let i = 0; i < 6; i++) { const f = mesh(new THREE.ConeGeometry(0.035, 0.13, 6), kain, tie, [0, 0.06, 0]); f.rotation.set((R() - 0.5) * 1.2, 0, (R() - 0.5) * 1.2); }
    G.h = 1.85; G.reach = 0;
  } else if (jenis === 'kuntilanak' || jenis === 'sundelbolong' || jenis === 'hantubanyu') {
    const wet = jenis === 'hantubanyu', sb = jenis === 'sundelbolong';
    const dress = M(wet ? '#b7bcc0' : '#ece9e2', { roughness: wet ? 0.35 : 0.9, map: stainTex(wet ? '#b9bec2' : '#efebe3', wet ? [['rgba(40,60,70,.25)', 20, 18]] : [['rgba(150,20,20,.55)', sb ? 10 : 16, 9]], jenis.length, true), side: THREE.DoubleSide });
    robe(body, [[0.36, -0.05], [0.33, 0.25], [0.27, 0.7], [0.2, 1.05], [0.17, 1.25], [0.2, 1.36], [0.11, 1.45], [0.05, 1.47]], dress, { rag: 0.12, seed: 9 });
    if (sb) { const hole = mesh(new THREE.CircleGeometry(0.09, 16), new THREE.MeshStandardMaterial({ color: '#3a0606', roughness: 0.6, emissive: '#200000' }), body, [0.02, 1.05, -0.205], [0, Math.PI, 0]); hole.scale.set(1, 1.4, 1); mesh(new THREE.TorusGeometry(0.09, 0.02, 6, 18), M('#7a1010', { roughness: 0.5 }), body, [0.02, 1.05, -0.2], [0, 0, 0], [1, 1.4, 1]); }
    const skin = skinM(wet ? '#c8cfd2' : '#e8e2dc');
    mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.12, 10), skin, body, [0, 1.5, 0]);
    const h = H(1.64, 0.11); mesh(new THREE.SphereGeometry(0.11, 22, 18), skin, h, [0, 0, 0], [0, 0, 0], [0.9, 1.1, 0.98]);
    face(h, { k: 1.1, sclera: wet ? '#d9dde0' : '#f2e8e4', iris: wet ? '#2c2c2c' : '#8a1010', socket: '#4a3a3e', brow: '#1a1414', browA: -0.2, open: wet ? 0.3 : 0.7, mouthC: '#3a0a0a', skin, nose: 1, teeth: wet ? '' : '#d8d0c0' });
    if (!wet) for (const sx of [-1, 1]) mesh(new THREE.BoxGeometry(0.004, 0.06, 0.002), M('#8a0c0c', { roughness: 0.4 }), h, [sx * 0.045, -0.035, 0.103]);
    // long black hair down past the waist, some strands over the face
    G.hair.push(hairStrands(h, { c: V(0, 0.01, -0.01), r: 0.112, n: 620, len: wet ? 0.95 : 1.05, color: wet ? '#0d1012' : '#0c0a0a', tip: '#1a1616', w: 0.011, spread: 0.12, out: wet ? 0.04 : 0.12, gravity: 0.8, seed: 21, amp: wet ? 0.015 : 0.06, speed: 1.3, rough: wet ? 0.25 : 0.55 }));
    G.hair.push(hairStrands(h, { c: V(0, 0.02, 0.01), r: 0.112, n: 40, len: 0.5, color: '#0c0a0a', w: 0.009, fringe: true, minEl: 0.9, maxEl: 1.45, spread: 0.06, out: 0.03, gravity: 0.9, seed: 4, noScalp: true, amp: 0.03 }));
    const am = { sw: 0.2, sy: 1.36, r: 0.035, ua: 0.27, fa: 0.25, skin, sleeve: dress, finger: 0.075, nail: M('#1a1414', { roughness: 0.3 }) };
    G.arms = [arm(body, -1, am), arm(body, 1, am)];
    G.h = 1.78; G.float = wet ? 0.02 : 0.25;
    if (wet) G.drip = true;
  } else if (jenis === 'nyiroro') {
    const green = M('#0f6b4e', { roughness: 0.35, metalness: 0.1, sheen: 1 }), gold = M('#d9a62a', { metalness: 0.85, roughness: 0.3 });
    robe(body, [[0.45, -0.02], [0.38, 0.2], [0.27, 0.65], [0.19, 1.0], [0.17, 1.1], [0.21, 1.3], [0.17, 1.42], [0.06, 1.46]], green, { seg: 36 });
    mesh(new THREE.TorusGeometry(0.18, 0.025, 8, 28), gold, body, [0, 1.02, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 7; i++) mesh(new THREE.TorusGeometry(0.4 - i * 0.03, 0.01, 6, 30), gold, body, [0, 0.05 + i * 0.13, 0], [Math.PI / 2, 0, 0], [1, 1, 1]).scale.setScalar(1 - i * 0.07);
    const skin = skinM('#e2b28c');
    const h = H(1.63, 0.105); mesh(new THREE.SphereGeometry(0.105, 22, 18), skin, h, [0, 0, 0], [0, 0, 0], [0.92, 1.1, 0.98]);
    mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.12, 10), skin, body, [0, 1.5, 0]);
    face(h, { k: 1.05, sclera: '#f6efe8', iris: '#3a2412', brow: '#1a1210', browA: 0.15, open: 0.25, mouthC: '#9a2a3a', skin, nose: 1 });
    G.hair.push(hairStrands(h, { c: V(0, 0.01, -0.01), r: 0.107, n: 520, len: 0.95, color: '#0e0a08', tip: '#24160e', w: 0.011, spread: 0.08, out: 0.08, gravity: 0.75, seed: 11, amp: 0.05 }));
    crown(h, 0.1, 0.1); frangipani(h, [0.09, 0.06, 0.04]);
    const am = { sw: 0.21, sy: 1.37, r: 0.034, ua: 0.27, fa: 0.25, skin, sleeve: green, finger: 0.06 };
    G.arms = [arm(body, -1, am), arm(body, 1, am)]; G.reach = 0.6; G.h = 1.75;
  } else if (jenis === 'genderuwo' || jenis === 'penunggupohon' || jenis === 'wewe') {
    const big = jenis === 'genderuwo', tree = jenis === 'penunggupohon', wewe = jenis === 'wewe';
    const skin = skinM(big ? '#3e3430' : tree ? '#a7a69a' : '#8a6a52');
    const S = big ? 1.35 : tree ? 1.12 : 0.92;
    body.scale.setScalar(S);
    // torso, belly, legs
    mesh(new THREE.CapsuleGeometry(big ? 0.21 : 0.13, 0.42, 6, 14), skin, body, [0, 1.12, 0], [wewe ? 0.35 : big ? 0.18 : 0.12, 0, 0], [1, 1, big ? 0.85 : 0.7]);
    const cloth = big ? M('#2a2a2a', { map: canvasTex(64, 64, (x) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#e8e4da' : '#1a1a1a'; x.fillRect(i * 8, j * 8, 8, 8); } }) }) : M(tree ? '#6a6658' : '#6b5238', { roughness: 1, map: stainTex(tree ? '#6a6658' : '#6b5238', [], 8, true), side: THREE.DoubleSide });
    if (wewe || tree) robe(body, [[0.3, 0.05], [0.27, 0.4], [0.22, 0.8], [0.2, 1.2], [0.17, 1.38], [0.06, 1.42]], cloth, { rag: 0.18, seed: 2 });
    else robe(body, [[0.3, 0.5], [0.3, 0.75], [0.27, 0.95], [0.25, 1.0]], cloth, { rag: 0.06 });
    if (!wewe && !tree) for (const sx of [-1, 1]) { const lg = group(body, [sx * 0.13, 0.55, 0]); mesh(new THREE.CapsuleGeometry(0.075, 0.38, 4, 10), skin, lg, [0, -0.28, 0]); mesh(new THREE.SphereGeometry(0.08, 10, 8), skin, lg, [0, -0.52, 0.05], [0, 0, 0], [1, 0.5, 1.5]); G['leg' + sx] = lg; }
    const h = H(big ? 1.55 : tree ? 1.58 : 1.5, 0.12); h.position.z = wewe ? 0.12 : big ? 0.08 : 0.04;
    if (big) h.scale.setScalar(1.35); mesh(new THREE.SphereGeometry(0.12, 22, 18), skin, h, [0, 0, 0], [0, 0, 0], [big ? 1.05 : 0.88, 1.08, 1]);
    face(h, big ? { k: 1.2, glow: '#ff7a10', iris: '#ffd040', brow: '#0c0808', browA: 0.55, open: 0.75, mouthC: '#2a0606', teeth: '#e6dcc0', fang: true, skin, nose: 1 } : tree ? { k: 1.2, sclera: '#d8d6c6', iris: '#3a3a30', socket: '#2a2a22', open: 0.6, mouthC: '#1a1414', teeth: '#a89c80', skin, nose: 1 } : { k: 1.2, sclera: '#eae0c8', iris: '#2a1a10', socket: '#3a2a20', brow: '#d8d0c8', browA: 0.4, open: 0.55, mouthC: '#2a0c0c', teeth: '#c8b890', skin, nose: 1 });
    if (big) { // a thick black beard and body fur
      G.hair.push(hairStrands(h, { c: V(0, -0.06, 0.03), r: 0.1, n: 220, len: 0.32, color: '#0a0808', w: 0.013, minEl: -1.2, maxEl: -0.2, fringe: true, spread: 0.35, out: 0.5, gravity: 0.5, seed: 31, noScalp: true, amp: 0.02 }));
      G.hair.push(hairStrands(body, { c: V(0, 1.2, 0), r: 0.2, n: 260, len: 0.28, color: '#141010', w: 0.012, minEl: -0.6, maxEl: 1.0, spread: 0.4, out: 0.6, gravity: 0.4, seed: 32, noScalp: true, amp: 0.015 }));
    }
    G.hair.push(hairStrands(h, { c: V(0, 0.01, -0.01), r: 0.122, n: big ? 380 : 460, len: big ? 0.5 : tree ? 1.1 : 0.7, color: big ? '#0c0a0a' : tree ? '#8c8a80' : '#4a4440', tip: big ? '#1a1414' : tree ? '#5a584e' : '#a09890', w: 0.013, spread: 0.4, out: big ? 0.3 : 0.25, seed: 41, amp: 0.05, rough: 0.9 }));
    if (wewe) { const bun = group(h, [0, 0.12, -0.08]); G.hair.push(hairStrands(bun, { c: V(0, 0, 0), r: 0.07, n: 120, len: 0.18, color: '#4a4440', tip: '#a09890', w: 0.012, spread: 0.6, out: 0.8, gravity: 0.2, minEl: -1.4, seed: 42 })); }
    const am = { sw: big ? 0.25 : 0.17, sy: big ? 1.4 : 1.32, r: big ? 0.065 : 0.035, ua: big ? 0.34 : 0.3, fa: big ? 0.32 : 0.3, skin, finger: big ? 0.1 : 0.09, nail: M('#2a2420', { roughness: 0.4 }) };
    G.arms = [arm(body, -1, am), arm(body, 1, am)];
    if (wewe) { const baby = group(G.arms[0].lo, [0.06, -0.24, 0.1]); mesh(new THREE.SphereGeometry(0.11, 12, 10), M('#a58a68', { roughness: 1 }), baby, [0, 0, 0], [0, 0, 0], [1, 0.75, 1.5]); mesh(new THREE.SphereGeometry(0.055, 12, 10), skinM('#d8b090'), baby, [0, 0.03, 0.12]); G.baby = 1; }
    G.h = (big ? 1.75 : tree ? 1.75 : 1.65) * S; G.bend = wewe ? 0.3 : 0;
  } else if (jenis === 'tuyul') {
    const skin = skinM('#dcc2b0'); body.scale.setScalar(0.62);
    mesh(new THREE.CapsuleGeometry(0.16, 0.25, 6, 14), skin, body, [0, 1.0, 0], [0, 0, 0], [1, 1, 0.9]);
    robe(body, [[0.2, 0.72], [0.19, 0.85], [0.17, 0.95]], M('#6b5238', { roughness: 1, side: THREE.DoubleSide }), { rag: 0.08 });
    for (const sx of [-1, 1]) { const lg = group(body, [sx * 0.09, 0.78, 0]); mesh(new THREE.CapsuleGeometry(0.06, 0.4, 4, 10), skin, lg, [0, -0.3, 0]); mesh(new THREE.SphereGeometry(0.065, 10, 8), skin, lg, [0, -0.55, 0.04], [0, 0, 0], [1, 0.5, 1.5]); G['leg' + sx] = lg; }
    const h = H(1.48, 0.2); mesh(new THREE.SphereGeometry(0.2, 26, 20), skin, h, [0, 0, 0], [0, 0, 0], [0.95, 1.05, 1]);
    for (const sx of [-1, 1]) { const e = mesh(new THREE.ConeGeometry(0.05, 0.16, 8), skin, h, [sx * 0.2, 0.03, 0], [0, 0, -sx * 1.2]); e.scale.z = 0.4; }
    face(h, { k: 2.0, sclera: '#1a1414', iris: '#4a3020', open: 0.45, mouthC: '#3a1010', teeth: '#e0d8c8', skin, nose: 1 });
    const am = { sw: 0.2, sy: 1.18, r: 0.045, ua: 0.22, fa: 0.2, skin, finger: 0.05 };
    G.arms = [arm(body, -1, am), arm(body, 1, am)];
    const sack = group(G.arms[1].hand, [0, -0.12, -0.05]); mesh(new THREE.SphereGeometry(0.16, 12, 10), M('#a08a60', { roughness: 1 }), sack, [0, 0, 0], [0, 0, 0], [1, 1.1, 0.9]);
    G.h = 1.0; G.reach = 0.3;
  } else if (jenis === 'leak' || jenis === 'banaspati') {
    const fire = jenis === 'banaspati';
    const lava = () => canvasTex(128, 128, (x, w, hh) => { const Rr = rng(77); x.fillStyle = '#000'; x.fillRect(0, 0, w, hh); x.strokeStyle = '#fff'; for (let i = 0; i < 70; i++) { x.lineWidth = 1 + Rr() * 3; x.beginPath(); let px = Rr() * w, py = Rr() * hh; x.moveTo(px, py); for (let k2 = 0; k2 < 4; k2++) { px += (Rr() - 0.5) * 30; py += (Rr() - 0.5) * 30; x.lineTo(px, py); } x.stroke(); } });
    const skin = fire ? new THREE.MeshStandardMaterial({ color: '#1a0804', emissive: '#ff6a10', emissiveIntensity: 2.4, emissiveMap: lava(), roughness: 0.8 }) : skinM('#b8a090');
    if (fire) {
      // a burning body: dark charred skin with glowing cracks, flames rising off it
      mesh(new THREE.CapsuleGeometry(0.15, 0.4, 6, 12), skin, body, [0, 1.12, 0], [0.1, 0, 0], [1, 1, 0.75]);
      for (const sx of [-1, 1]) { const lg = group(body, [sx * 0.1, 0.82, 0]); mesh(new THREE.CapsuleGeometry(0.06, 0.45, 4, 10), skin, lg, [0, -0.3, 0]); G['leg' + sx] = lg; }
      const am = { sw: 0.2, sy: 1.36, r: 0.045, ua: 0.3, fa: 0.28, skin, finger: 0.09 };
      G.arms = [arm(body, -1, am), arm(body, 1, am)]; G.reach = 1;
    }
    const h = H(fire ? 1.58 : 1.55, 0.14); if (fire) h.scale.setScalar(0.85); mesh(new THREE.SphereGeometry(0.14, 24, 20), skin, h, [0, 0, 0], [0, 0, 0], [0.92, 1.1, 1]);
    face(h, fire ? { k: 1.4, glow: '#ffe060', iris: '#ffffff', socket: '#000000', brow: '#000000', browA: 0.6, open: 0.9, mouthC: '#ffb020', teeth: '#1a0600', fang: true, skin } : { k: 1.4, glow: '#ff2a10', iris: '#ffc0a0', socket: '#3a1010', brow: '#3a3030', browA: 0.5, open: 0.6, mouthC: '#3a0a0a', teeth: '#e0cc98', skin, nose: 1 });
    if (!fire) {
      G.hair.push(hairStrands(h, { c: V(0, 0.01, -0.01), r: 0.142, n: 560, len: 0.85, color: '#2a2628', tip: '#6a6064', w: 0.013, spread: 0.5, out: 0.55, seed: 51, amp: 0.09, speed: 2.2 }));
      crown(h, 0.13, 0.12); frangipani(h, [-0.12, 0.08, 0.06]); frangipani(h, [0.12, 0.05, 0.05]);
      for (const sx of [-1, 1]) { mesh(new THREE.SphereGeometry(0.014, 8, 6), M('#d9a62a', { metalness: 0.8, roughness: 0.3 }), h, [sx * 0.13, -0.04, 0.02]); mesh(new THREE.OctahedronGeometry(0.012), glowM('#c4102a', 0.8), h, [sx * 0.13, -0.075, 0.02]); }
      // glowing red tendrils hanging from the neck
      const tm = new THREE.MeshStandardMaterial({ color: '#a8162a', emissive: '#7a0a18', emissiveIntensity: 0.8, roughness: 0.35 });
      G.tend = [];
      for (let i = 0; i < 9; i++) { const pts = []; let p = V((R() - 0.5) * 0.08, -0.12, (R() - 0.5) * 0.06); for (let k = 0; k < 7; k++) { pts.push(p.clone()); p = p.clone().add(V((R() - 0.5) * 0.08, -0.1 - R() * 0.06, (R() - 0.5) * 0.08)); } const tg = group(h); mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.012 + R() * 0.01, 6), tm, tg); G.tend.push(tg); }
      const am = { sw: 0.16, sy: -0.12, r: 0.03, ua: 0.16, fa: 0.2, skin, finger: 0.08, nail: M('#1a1414', { roughness: 0.3 }) };
      G.arms = [arm(h, 1, am)]; G.reach = 1;
    } else {
      const pm = new THREE.PointsMaterial({ map: canvasTex(64, 64, (x) => { const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,240,180,1)'); g.addColorStop(0.4, 'rgba(255,140,30,.8)'); g.addColorStop(1, 'rgba(255,60,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); }), color: '#ffb040', size: 0.16, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
      const n = 700, pos = new Float32Array(n * 3); const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const pts = new THREE.Points(pg, pm); body.add(pts); G.fire = { pts, n, seed: Array.from({ length: n }, () => [R(), R(), R()]) };
      
      const lt = new THREE.PointLight('#ff7a20', 3, 7, 2); lt.position.set(0, 1.2, 0.4); body.add(lt);
    }
    G.h = 1.6; G.float = 0.1;
  } else if (jenis === 'rangda') {
    const red = M('#8a1a14', { roughness: 0.7, map: canvasTex(64, 64, (x) => { for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#e8e4da' : '#1a1a1a'; x.fillRect(i * 8, j * 8, 8, 8); } }) });
    const robeM = M('#7a1410', { roughness: 0.8 }), gold = M('#d9a62a', { metalness: 0.8, roughness: 0.35 });
    robe(body, [[0.36, 0.02], [0.33, 0.4], [0.26, 0.85], [0.24, 1.25], [0.19, 1.4], [0.06, 1.46]], red, { rag: 0.1 });
    mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.35, 18, 1, true), robeM, body, [0, 1.05, 0]);
    for (const y of [0.9, 1.22]) mesh(new THREE.TorusGeometry(0.27, 0.02, 6, 24), gold, body, [0, y, 0], [Math.PI / 2, 0, 0]);
    const h = H(1.68, 0.16); const mask = M('#d23a2a', { roughness: 0.45 });
    mesh(new THREE.SphereGeometry(0.16, 22, 18), mask, h, [0, 0, 0], [0, 0, 0], [1, 1.05, 0.95]);
    for (const sx of [-1, 1]) { const e = group(h, [sx * 0.065, 0.03, 0.13]); mesh(new THREE.SphereGeometry(0.045, 14, 12), M('#f4efe2', { roughness: 0.3 }), e, [0, 0, 0]); mesh(new THREE.SphereGeometry(0.022, 10, 8), M('#1a1010'), e, [0, 0, 0.032]); mesh(new THREE.TorusGeometry(0.047, 0.008, 6, 18), gold, e, [0, 0, 0.005]); }
    const jaw = group(h, [0, -0.08, 0.1]); mesh(new THREE.SphereGeometry(0.07, 14, 10), M('#3a0808'), jaw, [0, 0, 0], [0, 0, 0], [1.3, 0.6, 0.6]);
    for (const sx of [-1, 1]) mesh(new THREE.ConeGeometry(0.018, 0.14, 6), M('#f4efe2', { roughness: 0.3 }), jaw, [sx * 0.06, 0.02, 0.03], [Math.PI, 0, sx * 0.15]);
    const tongue = group(jaw, [0, -0.02, 0.04]); mesh(new THREE.CapsuleGeometry(0.03, 0.32, 4, 10), M('#c2303a', { roughness: 0.4 }), tongue, [0, -0.18, 0.02], [0.15, 0, 0], [1.2, 1, 0.45]); G.tongue = tongue;
    crown(h, 0.13, 0.15); frangipani(h, [0.14, 0.08, 0.06]);
    G.hair.push(hairStrands(h, { c: V(0, 0.02, -0.02), r: 0.165, n: 640, len: 1.25, color: '#efeae2', tip: '#c8c0b4', w: 0.016, spread: 0.45, out: 0.6, seed: 61, amp: 0.07, rough: 0.85 }));
    const skin = skinM('#c89a78');
    const am = { sw: 0.25, sy: 1.4, r: 0.04, ua: 0.28, fa: 0.27, skin, sleeve: robeM, finger: 0.12, nail: M('#1a1414', { roughness: 0.3 }) };
    G.arms = [arm(body, -1, am), arm(body, 1, am)]; G.h = 1.9;
  }
  root.traverse(o => { if (o.isMesh && o.material && !o.material.userData.base) o.material.userData.base = o.material.opacity ?? 1; });
  return G;
}

// ---------- animation ----------
function animate(G, t, st) {
  const { mode } = HANTU[G.jenis] || {};
  const chase = st.chase || 0, moving = st.speed > 0.2;
  hairUniform.value = t;
  // body motion by kind
  let y = G.float, tilt = 0;
  if (mode === 'hop') { const u = (t * (moving ? 2.4 : 0.9)) % 1; y = Math.max(0, Math.sin(u * Math.PI)) * (moving ? 0.28 : 0.06); G.body.scale.y = 1 - (u < 0.1 ? (0.1 - u) * 0.6 : 0); }
  else if (mode === 'float' || mode === 'glide') { y += Math.sin(t * 1.3) * 0.05; tilt = moving ? 0.25 : 0.05; }
  else if (mode === 'fly') { y += Math.sin(t * 2.1) * 0.08; tilt = moving ? 0.4 : 0; }
  else if (mode === 'walk' || mode === 'run') {
    const f = moving ? (mode === 'run' ? 9 : 5) : 0; y += moving ? Math.abs(Math.sin(t * f)) * 0.03 : 0;
    for (const sx of [-1, 1]) if (G['leg' + sx]) G['leg' + sx].rotation.x = moving ? Math.sin(t * f + (sx > 0 ? Math.PI : 0)) * 0.6 : 0;
    tilt = (G.bend || 0) + (moving ? 0.12 : 0);
  }
  G.body.position.y = y; G.body.rotation.x = tilt + Math.sin(t * 0.7) * 0.02;
  if (G.head) { G.head.rotation.z = Math.sin(t * 0.6) * 0.12 + (st.creep ? 0.25 : 0); G.head.rotation.x = -tilt * 0.6 + (st.creep ? -0.1 : 0); G.head.rotation.y = Math.sin(t * 0.43) * 0.15 * (1 - chase); }
  // arms: hanging, or reaching for the victim (claws spread), hand twitch
  G.arms.forEach((A, i) => {
    const sx = i ? 1 : -1, r = Math.max(chase, st.creep ? 0.6 : 0) * G.reach;
    A.sh.rotation.x = lerp(0.05, -1.35 - Math.sin(t * 6 + i * 2) * 0.12 * chase, r) + (G.baby && i === 0 ? -0.9 : 0);
    A.sh.rotation.z = lerp(sx * 0.08, sx * 0.25, r);
    A.lo.rotation.x = lerp(-0.15, -0.25, r) + (G.baby && i === 0 ? -1.2 : 0);
    A.hand.rotation.x = Math.sin(t * 8 + i) * 0.08 * r;
  });
  if (G.tend) G.tend.forEach((tg, i) => { tg.rotation.x = Math.sin(t * 2 + i) * 0.15 + (moving ? 0.5 : 0); tg.rotation.z = Math.cos(t * 1.7 + i * 1.3) * 0.15; });
  if (G.tongue) G.tongue.rotation.x = Math.sin(t * 2.4) * 0.15;
  if (G.fire) { const p = G.fire.pts.geometry.attributes.position; for (let i = 0; i < G.fire.n; i++) { const [a, b, c] = G.fire.seed[i]; const u = (t * (0.8 + a) + b) % 1; const ang = c * 6.28 + t; const rr = 0.16 * (1 - u) + 0.04; const yb = 0.2 + a * 1.45; const sp = yb > 1.45 ? 0.12 : 0.17 + 0.05 * Math.sin(yb * 4); p.setXYZ(i, Math.cos(ang) * sp * (1 - u * 0.5), yb + u * 0.45, Math.sin(ang) * sp * 0.7 * (1 - u * 0.5) - (moving ? u * 0.35 : 0)); } p.needsUpdate = true; }
}
function setVis(G, v) {
  G.root.visible = v > 0.01;
  G.root.traverse(o => { if (!o.isMesh || !o.material) return; const m = o.material; const b = m.userData.base ?? 1; const want = v < 0.999 || b < 1; if (m.transparent !== want) { m.transparent = want; m.needsUpdate = true; } m.opacity = b * v; m.depthWrite = v > 0.6 && b >= 1; });
}

// cfg: [{ jenis, ev: [{ t, aksi: 'muncul'|'kejar'|'hilang'|'mendekat', who, dur }] }]
// dir: the Director (pos(id,t), camera(t)); bounds: room half-size or null; groundAt(x,z)
export function addGhosts(scene, cfgs, dir, bounds, groundAt) {
  const list = (cfgs || []).filter(c => HANTU[c.jenis] && (c.ev || []).length).map(c => {
    const G = build(c.jenis); scene.add(G.root); G.root.visible = false;
    const ev = [...c.ev].sort((a, b) => a.t - b.t);
    return { G, ev, sim: null };
  });
  const lim = (v) => bounds ? clamp(v, -bounds + 0.5, bounds - 0.5) : v;
  const posOf = (id, t) => { try { return dir.pos(id, t); } catch (e) { return V(); } };
  function stepTo(g, t) {
    // deterministic: simulate from the start (or continue) at 30 steps per second
    const dt = 1 / 30;
    if (!g.sim || t < g.sim.t - 1e-6) g.sim = { t: 0, p: null, yaw: 0, speed: 0 };
    const S = g.sim;
    const appear = g.ev.find(e => e.aksi === 'muncul') || g.ev[0];
    while (S.t < t - 1e-6) {
      const tt = Math.min(t, S.t + dt), h = tt - S.t;
      if (tt >= appear.t) {
        const target = (() => { let w = appear.who; for (const e of g.ev) if (e.t <= tt && e.who) w = e.who; return w; })();
        const tp = posOf(target, tt);
        const ch = [...g.ev].reverse().find(e => e.aksi === 'kejar' && tt >= e.t && tt <= e.t + (e.dur || 4));
        const gone = g.ev.find(e => e.aksi === 'hilang' && tt >= e.t);
        let shotId = null; try { shotId = dir.shotAt(tt).sh; } catch (e) { }
        if (!S.p || (!ch && shotId !== S.shot)) {
          // at every cut it stands behind the victim as this camera sees them (the jump is hidden by the cut)
          const fid = shotId && shotId.subject && (dir.ids || []).includes(shotId.subject) ? shotId.subject : target; const fp = posOf(fid, tt);
          const cam = dir.camera(tt); const away = fp.clone().sub(cam.pos).setY(0); const camD = away.length(); if (camD < 1e-3) away.set(0, 0, -1); away.normalize();
          const side = V(away.z, 0, -away.x);
          const back = camD < 2.2 ? 1.6 : 2.2, offs = camD < 2.2 ? [0.42, -0.42, 0.8, -0.8] : [0.75, -0.75, 1.3, -1.3];
          // pick the spot behind the victim that no other character hides from this camera
          const others = (dir.ids || []).filter(id => id !== fid).map(id => posOf(id, tt).setY(0));
          const clear = (q) => { let m = 9; const c0 = cam.pos.clone().setY(0), d = q.clone().sub(c0); const L2 = d.lengthSq() || 1; for (const o of others) { const u = clamp(o.clone().sub(c0).dot(d) / L2, 0, 1); m = Math.min(m, o.distanceTo(c0.clone().add(d.clone().multiplyScalar(u)))); } return m; };
          let best = null, bs = -1; offs.forEach((off, i) => { const q = V(lim(fp.x + away.x * back + side.x * off), 0, lim(fp.z + away.z * back + side.z * off)); const sc = Math.min(0.7, clear(q)) - i * 0.01; if (sc > bs) { bs = sc; best = q; } });
          S.p = best; S.speed = 0;
          const yw = Math.atan2(tp.x - S.p.x, tp.z - S.p.z); S.yaw = yw;
        }
        S.shot = shotId;
        if (ch) {
          // chase: run the victim's own path half a second behind, never closer than an arm's length
          const lag = posOf(ch.who, Math.max(ch.t, tt - 0.55)); { const cp = dir.camera(tt).pos; const vw = lag.clone().sub(cp).setY(0).normalize(); const sd = V(vw.z, 0, -vw.x); lag.add(sd.multiplyScalar(0.6 * (S.cs || (S.cs = lag.clone().sub(cp).cross(V(0, 1, 0)).x >= 0 ? 1 : -1)))); }
          const d0 = tp.clone().sub(lag).setY(0);
          const goal = d0.length() < 0.9 ? tp.clone().sub(d0.lengthSq() > 1e-6 ? d0.setLength(0.9) : V(0, 0, 0.9)) : lag;
          const mv = goal.clone().sub(S.p).setY(0); const ml = mv.length(); const vmax = 4.5 * h;
          if (ml > 1e-4) S.p.add(mv.multiplyScalar(Math.min(1, vmax / ml)));
          S.speed = lerp(S.speed, Math.min(4, ml / Math.max(h, 1e-3)), Math.min(1, h * 6));
          const yw = Math.atan2(tp.x - S.p.x, tp.z - S.p.z); S.yaw += (((yw - S.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) * Math.min(1, h * 8);
        } else {
          const d = tp.clone().sub(S.p).setY(0), L = d.length();
          const want = gone ? 0 : 0.35, stop = 1.15;
          S.speed = lerp(S.speed, L > stop ? want : 0, Math.min(1, h * 4));
          if (L > 1e-3) { S.p.add(d.multiplyScalar(Math.min(L - Math.min(L, stop), S.speed * h) / L)); const yw = Math.atan2(tp.x - S.p.x, tp.z - S.p.z); S.yaw += (((yw - S.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) * Math.min(1, h * 6); }
        }
        S.p.x = lim(S.p.x); S.p.z = lim(S.p.z); S.chase = ch ? 1 : 0;
      }
      S.t = tt;
    }
    return S;
  }
  return {
    update(t) {
      for (const g of list) {
        const ap = g.ev.find(e => e.aksi === 'muncul') || g.ev[0], gone = g.ev.find(e => e.aksi === 'hilang');
        let v = smooth((t - ap.t) / 0.6); if (gone) v *= 1 - smooth((t - gone.t) / 0.7);
        // horror flicker while appearing
        if (t - ap.t < 0.9 && t > ap.t) v *= (Math.sin(t * 47) > -0.2 ? 1 : 0.35);
        if (v <= 0.01) { g.G.root.visible = false; continue; }
        const S = stepTo(g, t); if (!S.p) { g.G.root.visible = false; continue; }
        g.G.root.position.set(S.p.x, groundAt ? groundAt(S.p.x, S.p.z) : 0, S.p.z); g.G.root.rotation.y = S.yaw;
        animate(g.G, t, { speed: S.speed, chase: S.chase, creep: !S.chase && S.speed > 0.1 });
        setVis(g.G, v);
      }
    },
    ghosts: list,
  };
}
// a single ghost for previews and the gallery
export function ghostModel(jenis) { const G = build(jenis); return { root: G.root, pose: (t, st = {}) => animate(G, t, Object.assign({ speed: 0, chase: 0 }, st)) }; }

// suasana.js — atmosphere (weather, mood lighting) and timed events for motion-3D aan scenes
import { THREE, M, mesh, group, rng, canvasTex, clamp } from './core.js';

export const SUASANA = ['cerah', 'mendung', 'gerimis', 'hujan', 'badai', 'kabut', 'salju', 'daun', 'kelopak', 'kunang', 'pesta', 'romantis', 'seram', 'pelangi', 'bintang', 'gelembung', 'debu', 'emas', 'mistis', 'horor', 'horor_merah', 'mencekam'];
export const KEJADIAN = ['petir', 'kembang_api', 'konfeti', 'lampu_padam', 'hujan_mulai', 'angin', 'gempa', 'kilau', 'hantu_lewat', 'lampu_kedip', 'bayangan', 'jeritan'];

const glowTex = () => canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
const pulse = (t, a, b, c, d) => clamp((t - a) / Math.max(1e-3, b - a), 0, 1) * (1 - clamp((t - c) / Math.max(1e-3, d - c), 0, 1));

// falling particles in a box around the scene centre; kind sets look and motion
function particles(root, n, kind, C, seed = 1) {
  const r = rng(seed); const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), base = [];
  const pal = { salju: ['#ffffff'], daun: ['#d9822b', '#c0392b', '#e9b44c', '#8b5a3c'], kelopak: ['#f6b6c8', '#ffd6e0', '#ffffff'], konfeti: ['#e94b3c', '#f2c94c', '#3a8fd1', '#6b8f5a', '#e8577a'], kunang: ['#e9ff8a'], kilau: ['#fff3b0', '#ffffff'] }[kind] || ['#ffffff'];
  for (let i = 0; i < n; i++) { base.push([r() * 16 - 8, r() * 9, r() * 16 - 8, r() * 10, r()]); const c = new THREE.Color(pal[i % pal.length]); col.set([c.r, c.g, c.b], i * 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const glow = kind === 'kunang' || kind === 'kilau';
  const size = { salju: 0.07, daun: 0.11, kelopak: 0.08, konfeti: 0.07, kunang: 0.16, kilau: 0.12 }[kind] || 0.08;
  const mat = new THREE.PointsMaterial({ size, vertexColors: true, transparent: true, depthWrite: false, map: glow ? glowTex() : null, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: 1 });
  const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; root.add(pts);
  const fall = { salju: 0.6, daun: 0.9, kelopak: 0.7, konfeti: 1.6, kunang: 0, kilau: -0.5 }[kind] ?? 1;
  return {
    pts, update(t, amt = 1, wind = 0) {
      mat.opacity = amt;
      for (let i = 0; i < n; i++) {
        const [x, y, z, ph, s] = base[i];
        let px, py, pz;
        if (kind === 'kunang') { px = x * 0.8 + Math.sin(t * 0.4 + ph) * 0.8; py = 0.4 + (y / 9) * 2.4 + Math.sin(t * 0.9 + ph * 2) * 0.3; pz = z * 0.8 + Math.cos(t * 0.35 + ph) * 0.8; mat.opacity = amt * (0.6 + 0.4 * Math.sin(t * 3 + ph)); }
        else if (kind === 'kilau') { const u = ((t * 0.5 + s) % 1); px = x * 0.15; py = 0.3 + u * 2.6; pz = z * 0.15; }
        else { const h = 9; py = h - ((t * fall * (0.7 + s * 0.6) + y) % h); px = x + Math.sin(t * 1.3 + ph) * 0.4 + wind * (h - py) * 0.6; pz = z + Math.cos(t * 1.1 + ph) * 0.4; }
        pos[i * 3] = C[0] + px; pos[i * 3 + 1] = py; pos[i * 3 + 2] = C[1] + pz;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
function rain(root, n, C, heavy) {
  const r = rng(7); const pos = new Float32Array(n * 6), base = [];
  for (let i = 0; i < n; i++) base.push([r() * 20 - 10, r() * 10, r() * 20 - 10]);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({ color: '#c8d6e8', transparent: true, opacity: heavy ? 0.55 : 0.35, depthWrite: false });
  const ls = new THREE.LineSegments(geo, mat); ls.frustumCulled = false; root.add(ls);
  const sp = heavy ? 16 : 10, len = heavy ? 0.45 : 0.28;
  return {
    update(t, amt = 1, wind = 0) {
      mat.opacity = (heavy ? 0.55 : 0.35) * amt; ls.visible = amt > 0.02;
      for (let i = 0; i < n; i++) { const [x, y, z] = base[i]; const py = 10 - ((t * sp + y) % 10); const px = C[0] + x + wind * py * 0.2; const pz = C[1] + z; pos.set([px, py, pz, px + wind * 0.08, py - len, pz], i * 6); }
      geo.attributes.position.needsUpdate = true;
    },
  };
}
function fireworks(root, C) {
  const bursts = []; const tex = glowTex();
  for (let b = 0; b < 5; b++) {
    const n = 90, pos = new Float32Array(n * 3), dir = [];
    for (let i = 0; i < n; i++) { const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, s = Math.sqrt(1 - u * u); dir.push([s * Math.cos(a), u, s * Math.sin(a)]); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ size: 0.5, map: tex, color: ['#ff5a5a', '#ffd24a', '#6fd0ff', '#b48aff', '#7fff9a'][b], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const p = new THREE.Points(geo, mat); p.frustumCulled = false; root.add(p);
    bursts.push({ p, geo, pos, dir, mat, off: b * 0.55, at: [C[0] + Math.cos(b * 1.257) * 17, 6.5 + (b % 3) * 1.4, C[1] + Math.sin(b * 1.257) * 17] });
  }
  return (t, t0) => {
    for (const B of bursts) {
      const u = t - t0 - B.off; const on = u > 0 && u < 2.4; B.p.visible = on; if (!on) continue;
      const R = 3.2 * (1 - Math.exp(-u * 2.2)), fallY = -0.6 * u * u;
      B.dir.forEach((d, i) => B.pos.set([B.at[0] + d[0] * R, B.at[1] + d[1] * R + fallY, B.at[2] + d[2] * R], i * 3));
      B.geo.attributes.position.needsUpdate = true; B.mat.opacity = 1 - u / 2.4;
    }
  };
}
function partyLights(root, C, inside) {
  const g = group(root, [C[0], 0, C[1]]); const cols = ['#ff5a5a', '#ffd24a', '#6fd0ff', '#7fff9a', '#ff8ad8'];
  const bulbs = [];
  for (let k = 0; k < 2; k++) {
    const z = k ? 2.2 : -2.4, y = inside ? 2.7 : 3.0;
    for (let i = 0; i < 16; i++) { const x = -4 + i * 0.53, sag = Math.sin((i / 15) * Math.PI) * 0.35; bulbs.push(mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: cols[i % 5] }), g, [x, y - sag, z], [0, 0, 0], [1, 1, 1], false)); if (i % 2 === 0) { const f = mesh(new THREE.ConeGeometry(0.12, 0.25, 3), M(cols[(i / 2) % 5], { side: THREE.DoubleSide }), g, [x + 0.26, y - sag - 0.12, z], [Math.PI, 0, 0], [1, 1, 0.2], false); } }
  }
  const L = new THREE.PointLight('#ffd2a0', 1.2, 9, 2); L.position.set(0, 2.6, 0); g.add(L);
  return (t) => bulbs.forEach((b, i) => b.visible = Math.sin(t * 3 + i) > -0.6);
}

// world: S.world; light: from buildLighting; returns per-frame helpers
export function addAtmosphere(scene, W, light) {
  const A = W?.atmos || {}; const kind = A.suasana || 'cerah'; const inside = !!A.inside; const C = A.center || [0, 0];
  const ev = A.events || []; const root = group(scene); const ticks = [];
  let base = 1;
  const fogFar = scene.fog ? scene.fog.far : 230;
  if (['mendung', 'gerimis', 'hujan'].includes(kind)) base = inside ? 0.85 : 0.72;
  if (kind === 'badai') base = inside ? 0.7 : 0.55;
  if (kind === 'seram') base = 0.6;
  if (scene.fog) {
    if (kind === 'kabut') { scene.fog.near = 2; scene.fog.far = inside ? 22 : 28; scene.fog.color.set('#c9cfd6'); }
    if (kind === 'seram') { scene.fog.near = 3; scene.fog.far = 24; scene.fog.color.set('#2a3036'); }
    if (kind === 'romantis') { const gelap = scene.fog.color.r + scene.fog.color.g + scene.fog.color.b < 0.9; scene.fog.near = 8; scene.fog.far = gelap ? 90 : 60; scene.fog.color.set(gelap ? '#3b2a3c' : '#f2c7cf'); }
    if (['hujan', 'badai'].includes(kind) && !inside) { scene.fog.near = 10; scene.fog.far = 70; scene.fog.color.set('#9aa6b2'); }
  }
  if (light?.sun && ['mendung', 'gerimis', 'hujan', 'badai', 'kabut', 'seram'].includes(kind)) { light.sun.intensity *= 0.35; light.sun.castShadow = kind !== 'badai'; }
  if (kind === 'romantis') { const L = new THREE.PointLight('#ffb3c6', 1.4, 10, 2); L.position.set(C[0], 2.8, C[1]); root.add(L); }
  if (kind === 'seram') { const L = new THREE.PointLight('#7fd6a0', 0.9, 9, 2); L.position.set(C[0] - 1, 2.4, C[1] - 1.5); root.add(L); }
  const rainStart = ev.find(e => e.k === 'hujan_mulai');
  const wantsRain = !inside && (['gerimis', 'hujan', 'badai'].includes(kind) || rainStart);
  const rn = wantsRain ? rain(root, kind === 'badai' ? 1600 : kind === 'gerimis' ? 500 : 1100, C, kind !== 'gerimis') : null;
  const fall = !inside && ['salju', 'daun', 'kelopak'].includes(kind) ? particles(root, kind === 'salju' ? 900 : 260, kind, C, 3) : null;
  const pet = kind === 'romantis' && !inside ? particles(root, 140, 'kelopak', C, 4) : null;
  const ff = kind === 'kunang' ? particles(root, 70, 'kunang', C, 5) : null;
  const party = kind === 'pesta' ? partyLights(root, C, inside) : null;
  // ---- newer moods ----
  let extra = null;
  if (kind === 'pelangi' && !inside) {   // a rainbow arc across the sky after the rain
    for (const [dx, dz, ry] of [[10, -70, 0], [-70, 0, Math.PI / 2], [0, 70, Math.PI], [70, 10, -Math.PI / 2]]) { const arc = group(root, [C[0] + dx, -22, C[1] + dz]); arc.rotation.y = ry; const cols = ['#ff4b4b', '#ff9a3c', '#ffe14d', '#5fd36a', '#4da3ff', '#5a5bd6', '#a35bd6'];
    cols.forEach((c, i) => mesh(new THREE.TorusGeometry(48 - i * 1.6, 0.8, 6, 80, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.38, depthWrite: false, fog: false }), arc, [0, 0, 0], [0, 0, 0], [1, 1, 1], false)); }
  }
  if (kind === 'bintang') {   // a starry night sky with a shooting star now and then
    const n = 700, pos = new Float32Array(n * 3), r = rng(21); for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, e = 0.08 + r() * 1.3, R = 150; pos[i * 3] = C[0] + Math.cos(a) * Math.cos(e) * R; pos[i * 3 + 1] = Math.sin(e) * R; pos[i * 3 + 2] = C[1] + Math.sin(a) * Math.cos(e) * R; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const st = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.1, color: '#fffbe8', transparent: true, opacity: 0.95, fog: false, depthWrite: false })); root.add(st);
    const meteor = mesh(new THREE.CylinderGeometry(0.05, 0.5, 14, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8, fog: false }), root, [0, 0, 0], [0, 0, 0], [1, 1, 1], false);
    extra = (t) => { st.material.opacity = 0.75 + Math.sin(t * 3) * 0.15; const u = (t % 9) / 1.2; meteor.visible = u < 1; if (u < 1) { meteor.position.set(C[0] - 40 + u * 60, 70 - u * 25, C[1] - 90); meteor.rotation.z = 1.1; } };
    if (light?.sun) light.sun.intensity *= 0.6;
  }
  const bub = kind === 'gelembung' ? particles(root, 90, 'kunang', C, 13) : null;   // floating soap bubbles
  if (bub) { bub.pts.material.color?.set?.('#cfefff'); bub.pts.material.size = 0.35; bub.pts.material.blending = THREE.NormalBlending; bub.pts.material.opacity = 0.7; }
  if (kind === 'debu' && scene.fog) { scene.fog.near = 6; scene.fog.far = inside ? 30 : 55; scene.fog.color.set('#d8b98a'); base = 0.9; if (light?.sun) light.sun.color.set('#ffcf8a'); }
  const dust = kind === 'debu' ? particles(root, 260, 'daun', C, 14) : null;
  if (dust) { dust.pts.material.color?.set?.('#d8b98a'); dust.pts.material.size = 0.08; }
  if (kind === 'emas') { if (light?.sun) { light.sun.color.set('#ffb35a'); light.sun.intensity *= 1.15; } if (scene.fog) scene.fog.color.set('#ffc98a'); base = 1.05; const L = new THREE.PointLight('#ffb35a', 1.2, 14, 2); L.position.set(C[0] - 3, 3, C[1] + 2); root.add(L); }
  if (kind === 'mistis') { if (scene.fog) { scene.fog.near = 4; scene.fog.far = 40; scene.fog.color.set('#5a4a7a'); } base = 0.75; if (light?.sun) light.sun.intensity *= 0.4; const L = new THREE.PointLight('#b48aff', 1.6, 12, 2); L.position.set(C[0], 2.6, C[1]); root.add(L); }
  const myst = kind === 'mistis' ? particles(root, 110, 'kunang', C, 15) : null;
  // ---- horror moods ----
  const horror = ['horor', 'horor_merah', 'mencekam'].includes(kind);
  let hor = null;
  if (horror) {
    const red = kind === 'horor_merah', cold = kind === 'mencekam';
    base = red ? 0.62 : cold ? 0.7 : 0.5;
    if (scene.fog) { scene.fog.near = inside ? 2 : 2.5; scene.fog.far = inside ? 16 : red ? 30 : 22; scene.fog.color.set(red ? '#3a0e12' : cold ? '#2a3442' : '#15161c'); }
    if (light?.sun) { light.sun.intensity *= red ? 0.3 : 0.2; light.sun.color.set(red ? '#ff6a5a' : cold ? '#9ab8ff' : '#8a9ab8'); }
    if (light?.hemi) light.hemi.intensity *= 0.45;
    const L = new THREE.PointLight(red ? '#ff3a2a' : cold ? '#7fa8ff' : '#7fd6c0', 1.1, 10, 2); L.position.set(C[0] + 1.5, 2.6, C[1] - 1.5); root.add(L);
    if (red && !inside) { mesh(new THREE.SphereGeometry(9, 24, 18), new THREE.MeshBasicMaterial({ color: '#ff3a2a', fog: false }), root, [C[0] + 40, 70, C[1] - 120], [0, 0, 0], [1, 1, 1], false); }
    const wisp = particles(root, inside ? 40 : 90, 'kunang', C, 16); wisp.pts.material.color?.set?.(red ? '#ff8a7a' : '#cfe6ff'); wisp.pts.material.size = 0.12;
    const fogLeaves = cold && !inside ? particles(root, 160, 'daun', C, 17) : null;
    hor = { L, wisp, fogLeaves, flick: (t) => kind === 'horor' ? ((t * 0.9) % 6 > 5.4 ? (Math.sin(t * 60) > 0 ? 1 : 0.25) : 1) : 1 };
  }
  // drifting ghost for the 'hantu_lewat' event, a dark tall shadow for 'bayangan'
  const evK = (k) => ev.some(e => e.k === k);
  const ghost = evK('hantu_lewat') ? (() => { const g = group(root); const sm = new THREE.MeshBasicMaterial({ color: '#eef4ff', transparent: true, opacity: 0.7, depthWrite: false }); mesh(new THREE.SphereGeometry(0.3, 14, 10), sm, g, [0, 1.8, 0]); mesh(new THREE.ConeGeometry(0.45, 1.5, 14, 1, true), sm, g, [0, 1.0, 0], [0, 0, 0], [1, 1, 1], false); g.visible = false; return g; })() : null;
  const shade = evK('bayangan') ? (() => { const g = group(root); const m = new THREE.MeshBasicMaterial({ color: '#050507', transparent: true, opacity: 0.85 }); mesh(new THREE.CapsuleGeometry(0.35, 1.9, 6, 12), m, g, [0, 1.3, 0]); mesh(new THREE.SphereGeometry(0.28, 12, 10), m, g, [0, 2.6, 0]); for (const sx of [-1, 1]) mesh(new THREE.SphereGeometry(0.04, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff2a2a' }), g, [sx * 0.1, 2.65, 0.25]); g.visible = false; return g; })() : null;
  // events
  const conf = ev.some(e => e.k === 'konfeti') ? particles(root, 400, 'konfeti', C, 8) : null;
  const leaves = ev.some(e => e.k === 'angin') ? particles(root, 220, 'daun', C, 9) : null;
  const spark = ev.some(e => e.k === 'kilau') ? particles(root, 120, 'kilau', C, 10) : null;
  const fw = ev.some(e => e.k === 'kembang_api') ? fireworks(root, C) : null;
  const flash = new THREE.PointLight('#dfe8ff', 0, 60, 1); flash.position.set(C[0] + 4, 12, C[1] - 6); root.add(flash);
  const fwLight = new THREE.PointLight('#ffd2a0', 0, 40, 1); fwLight.position.set(C[0], 9, C[1]); root.add(fwLight);
  const at = (k) => ev.filter(e => e.k === k).map(e => e.t);
  const bolt = (t) => { let f = 0; for (const t0 of [...at('petir'), ...(kind === 'badai' ? [3, 11, 19, 27, 35, 43, 51].map(x => x + (A.seed || 0)) : [])]) { const u = t - t0; if (u > 0 && u < 0.6) f = Math.max(f, u < 0.08 ? 1 : u < 0.16 ? 0.2 : u < 0.24 ? 0.85 : Math.max(0, 1 - u / 0.6) * 0.4); } return f; };
  const out = {
    exposure(t) {
      let e = base;
      const b = bolt(t); e += b * 1.4;
      if (hor) e *= hor.flick(t);
      for (const t0 of at('lampu_kedip')) if (t > t0 && t < t0 + 3) e *= Math.sin(t * 40) > 0.1 ? 1 : 0.2;
      for (const t0 of at('jeritan')) e *= 1 - 0.6 * pulse(t, t0, t0 + 0.05, t0 + 0.5, t0 + 0.9);
      for (const t0 of at('lampu_padam')) e *= 1 - 0.85 * pulse(t, t0, t0 + 0.15, t0 + 2.6, t0 + 3.2) * (t - t0 < 0.4 ? (Math.sin((t - t0) * 60) > 0 ? 1 : 0.4) : 1);
      return e;
    },
    shake(t) {
      let s = 0; for (const t0 of at('gempa')) s = Math.max(s, pulse(t, t0, t0 + 0.3, t0 + 2.2, t0 + 2.8));
      for (const t0 of at('petir')) s = Math.max(s, 0.25 * pulse(t, t0, t0 + 0.05, t0 + 0.3, t0 + 0.6));
      for (const t0 of at('jeritan')) s = Math.max(s, 0.5 * pulse(t, t0, t0 + 0.05, t0 + 0.4, t0 + 0.8));
      return s ? new THREE.Vector3(Math.sin(t * 47) * 0.05 * s, Math.sin(t * 61) * 0.035 * s, Math.cos(t * 53) * 0.05 * s) : null;
    },
    update(t) {
      const wind = kind === 'badai' ? 1.2 : 0.2 + at('angin').reduce((a, t0) => Math.max(a, 2 * pulse(t, t0, t0 + 0.5, t0 + 3, t0 + 4)), 0);
      if (rn) rn.update(t, rainStart && !['gerimis', 'hujan', 'badai'].includes(kind) ? clamp((t - rainStart.t) / 1.5, 0, 1) : 1, wind);
      fall?.update(t, 1, wind * 0.5); pet?.update(t, 0.9); ff?.update(t, 1); party?.(t);
      if (hor) { hor.wisp.update(t * 0.5, 0.8); hor.fogLeaves?.update(t, 1, 0.8); hor.L.intensity = 1.1 * hor.flick(t); }
      if (ghost) { let u = -1; for (const t0 of at('hantu_lewat')) if (t >= t0 && t < t0 + 2.2) u = (t - t0) / 2.2; ghost.visible = u >= 0; if (u >= 0) { ghost.position.set(C[0] - 7 + u * 14, 0.3 + Math.sin(u * 9) * 0.2, C[1] - 6); ghost.children.forEach(m => m.material.opacity = 0.7 * Math.sin(u * Math.PI)); } }
      if (shade) { let a = 0; for (const t0 of at('bayangan')) a = Math.max(a, pulse(t, t0, t0 + 0.2, t0 + 1.6, t0 + 1.9)); shade.visible = a > 0.02; shade.position.set(C[0] + 2.5, 0, C[1] - 7); shade.children[0].material.opacity = 0.85 * a; }
      extra?.(t); bub?.update(t * 0.6, 1); dust?.update(t, 0.8, 0.6); myst?.update(t, 1);
      if (conf) { let a = 0, t0s = 0; for (const t0 of at('konfeti')) if (t >= t0 && t < t0 + 5) { a = 1 - clamp((t - t0 - 4) / 1, 0, 1); t0s = t0; } conf.pts.visible = a > 0; if (a > 0) conf.update(t - t0s + 4.5, a); }
      if (leaves) { let a = 0; for (const t0 of at('angin')) a = Math.max(a, pulse(t, t0, t0 + 0.6, t0 + 3.2, t0 + 4.2)); leaves.pts.visible = a > 0; if (a > 0) leaves.update(t, a, wind); }
      if (spark) { let a = 0; for (const t0 of at('kilau')) a = Math.max(a, pulse(t, t0, t0 + 0.4, t0 + 2.6, t0 + 3.4)); spark.pts.visible = a > 0; if (a > 0) spark.update(t, a); }
      if (fw) { let lit = 0; for (const t0 of at('kembang_api')) { fw(t, t0); for (let b = 0; b < 5; b++) { const u = t - t0 - b * 0.55; if (u > 0 && u < 0.5) lit = Math.max(lit, 1 - u / 0.5); } } fwLight.intensity = lit * 6; }
      flash.intensity = bolt(t) * 40;
    },
  };
  return out;
}

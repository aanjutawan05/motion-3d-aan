// laut.js — "Bawah laut": an underwater reef for motion-3D aan. Sandy floor with moving caustics, light rays from the
// surface, coral (branching, brain, tube, sea fan, anemone), swaying seaweed, rocks, fish schools, a sea turtle,
// jellyfish, a dolphin and rising bubbles. Characters get a diving mask, snorkel and air tank (diveGear).
// Same contract as the other set builders: the pair stands near the origin, floor at y=0.
import { THREE, group, rng } from './core.js';

const M = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.55 }, o));
function add(par, geo, mat, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], shadow = true) { const m = new THREE.Mesh(geo, mat); m.position.set(...p); m.rotation.set(...r); m.scale.set(...s); m.castShadow = shadow; m.receiveShadow = true; par.add(m); return m; }

function causticCanvas(seed) {
  const r = rng(seed), c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256);
  const pts = []; for (let i = 0; i < 40; i++) pts.push([r() * 256, r() * 256]);
  for (let y = 0; y < 256; y += 2) for (let x = 0; x < 256; x += 2) { let a = 1e9, b = 1e9; for (const [px, py] of pts) for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) { const d = Math.hypot(x - px - ox, y - py - oy); if (d < a) { b = a; a = d; } else if (d < b) b = d; } const e = b - a; if (e < 3) { g.fillStyle = `rgba(255,255,255,${(1 - e / 3) * 0.85})`; g.fillRect(x, y, 2, 2); } }
  return c;
}

export function buildLaut(scene, cfg = {}) {
  const root = group(scene); const dyn = []; const r = rng(17);
  const water = new THREE.Color('#0e6e9c');
  scene.background = water.clone(); scene.fog = new THREE.Fog(water, 3, 30);
  // turn the sky off and tint the scene's own lights to sea light
  scene.traverse(o => { if (o.isMesh && o.material?.isShaderMaterial && o.geometry?.parameters?.radius >= 300) o.visible = false;
    if (o.isDirectionalLight) { o.color.set('#d9f6ff'); o.intensity *= 0.6; }
    if (o.isHemisphereLight) { o.color.set('#a8ecff'); o.groundColor.set('#0b3a58'); } });
  // sand + caustics
  const cc = causticCanvas(5); const caus = new THREE.CanvasTexture(cc); caus.wrapS = caus.wrapT = THREE.RepeatWrapping; caus.repeat.set(10, 10); caus.colorSpace = THREE.SRGBColorSpace;
  const sandMat = M('#d8c08e', { roughness: 0.95, emissive: '#bfe9ff', emissiveMap: caus, emissiveIntensity: 0.4 });
  const sg = new THREE.PlaneGeometry(120, 120, 120, 120); { const p = sg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), d = Math.hypot(x, y), k = Math.min(1, Math.max(0, (d - 4) / 4)); p.setZ(i, k * (Math.sin(x * 0.35) * 0.2 + Math.cos(y * 0.27 + x * 0.1) * 0.25) + (d > 16 ? (d - 16) * 0.12 : 0)); } sg.computeVertexNormals(); }
  add(root, sg, sandMat, [0, 0, 0], [-Math.PI / 2, 0, 0], [1, 1, 1], false);
  // rays and the surface seen from below
  const rayMat = new THREE.MeshBasicMaterial({ color: '#dff8ff', transparent: true, opacity: 0.06, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  const rays = []; for (let i = 0; i < 14; i++) rays.push(add(root, new THREE.ConeGeometry(0.6 + r() * 1.2, 26, 12, 1, true), rayMat, [(r() - 0.5) * 26, 13, (r() - 0.5) * 22], [0.12 * (r() - 0.5), 0, 0.25 + r() * 0.15], [1, 1, 1], false));
  const sc = document.createElement('canvas'); sc.width = sc.height = 256; { const g = sc.getContext('2d'); g.fillStyle = '#4fbfe6'; g.fillRect(0, 0, 256, 256); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.55; g.filter = 'blur(3px)'; g.drawImage(cc, 0, 0); }
  const stx = new THREE.CanvasTexture(sc); stx.wrapS = stx.wrapT = THREE.RepeatWrapping; stx.repeat.set(8, 8); stx.colorSpace = THREE.SRGBColorSpace;
  add(root, new THREE.PlaneGeometry(240, 240), new THREE.MeshBasicMaterial({ color: '#9fdcf0', map: stx, side: THREE.DoubleSide }), [0, 18, 0], [Math.PI / 2, 0, 0], [1, 1, 1], false);
  // reef
  const sway = [];
  const CORAL = ['#ff6f91', '#ff9f43', '#a66cff', '#ffd23f', '#ff4d6d', '#3ddbd9', '#7bd389'];
  const branch = (p, col) => { const g = group(root, p); const mat = M(col, { roughness: 0.6 }); const grow = (o, len, rad, d) => { const s = add(o, new THREE.CylinderGeometry(rad * 0.7, rad, len, 7), mat, [0, len / 2, 0]); add(s, new THREE.SphereGeometry(rad * 0.75, 8, 6), mat, [0, len / 2, 0]); if (d > 0) for (let k = 0; k < 2; k++) { const c = new THREE.Group(); c.position.y = len / 2; c.rotation.set((r() - 0.5) * 1.3, r() * 6, (r() - 0.5) * 1.3); s.add(c); grow(c, len * 0.75, rad * 0.72, d - 1); } }; for (let i = 0; i < 5; i++) { const c = new THREE.Group(); c.rotation.set((r() - 0.5) * 0.9, r() * 6, (r() - 0.5) * 0.9); g.add(c); grow(c, 0.45, 0.07, 2); } };
  const brain = (p, col, s) => { const m = add(root, new THREE.SphereGeometry(1, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2), M(col, { roughness: 0.9 }), p, [0, 0, 0], [s, s * 0.7, s]); add(m, new THREE.TorusKnotGeometry(0.7, 0.05, 80, 6, 7, 3), M(new THREE.Color(col).multiplyScalar(0.75)), [0, 0.32, 0], [Math.PI / 2, 0, 0], [1, 1, 0.5]); };
  const tubes = (p, col) => { const g = group(root, p); for (let i = 0; i < 9; i++) { const h = 0.4 + r() * 0.7, a = r() * 6, d = r() * 0.35; const tm = add(g, new THREE.CylinderGeometry(0.08, 0.1, h, 10, 1, true), M(col, { side: THREE.DoubleSide }), [Math.cos(a) * d, h / 2, Math.sin(a) * d], [(r() - 0.5) * 0.3, 0, (r() - 0.5) * 0.3]); add(tm, new THREE.TorusGeometry(0.085, 0.022, 6, 14), M('#fff3b0'), [0, h / 2, 0], [Math.PI / 2, 0, 0]); } };
  const fan = (p, col) => { const g = group(root, p); g.rotation.y = r() * 3; add(g, new THREE.CircleGeometry(0.9, 24, 0, Math.PI), M(col, { side: THREE.DoubleSide, transparent: true, opacity: 0.92 }), [0, 0.15, 0], [0, 0, 0], [1, 1.15, 1]); sway.push({ o: g, a: 0.12, f: 0.7, ph: r() * 6, ax: 'z' }); };
  const anemone = (p, col) => { const g = group(root, p); add(g, new THREE.CylinderGeometry(0.22, 0.26, 0.2, 12), M('#c2577a'), [0, 0.1, 0]); for (let i = 0; i < 22; i++) { const a = r() * 6, d = r() * 0.2; const t = new THREE.Group(); t.position.set(Math.cos(a) * d, 0.2, Math.sin(a) * d); t.rotation.set((r() - 0.5) * 0.8, 0, (r() - 0.5) * 0.8); g.add(t); add(t, new THREE.CapsuleGeometry(0.025, 0.32, 4, 6), M(col, { emissive: col, emissiveIntensity: 0.25 }), [0, 0.18, 0]); sway.push({ o: t, a: 0.35, f: 1.4, ph: a + p[0], ax: 'x' }); } };
  const weed = (p, h) => { const g = group(root, p); const mat = M(r() > 0.5 ? '#3fae5a' : '#2f8f6a', { side: THREE.DoubleSide }); let par = g; const n = Math.round(h / 0.3); for (let i = 0; i < n; i++) { const s = new THREE.Group(); s.position.y = i ? 0.3 : 0; par.add(s); add(s, new THREE.PlaneGeometry(0.16, 0.32), mat, [0, 0.16, 0]); sway.push({ o: s, a: 0.13, f: 0.9, ph: p[0] * 0.7 + i * 0.5, ax: 'z' }); par = s; } };
  const rock = (p, s) => { const geo = new THREE.DodecahedronGeometry(1, 1); const q = geo.attributes.position; for (let i = 0; i < q.count; i++) q.setXYZ(i, q.getX(i) * (0.85 + r() * 0.3), q.getY(i) * (0.85 + r() * 0.3), q.getZ(i) * (0.85 + r() * 0.3)); geo.computeVertexNormals(); add(root, geo, M('#5d6b78', { roughness: 1, flatShading: true }), p, [r(), r(), r()], [s, s * 0.6, s]); };
  for (let i = 0; i < 90; i++) { const a = r() * 6.283, d = 3.2 + r() * 15; const x = Math.cos(a) * d, z = Math.sin(a) * d; const k = i % 7, col = CORAL[i % CORAL.length];
    if (k === 0) rock([x, 0, z], 0.6 + r() * 1.1); else if (k === 1) branch([x, 0, z], col); else if (k === 2) brain([x, 0, z], col, 0.4 + r() * 0.5); else if (k === 3) tubes([x, 0, z], col); else if (k === 4) fan([x, 0, z], col); else if (k === 5) anemone([x, 0, z], col); else weed([x, 0, z], 1.2 + r() * 2.2); }
  // animals
  const toon = (c, o = {}) => M(c, Object.assign({ roughness: 0.35 }, o));
  const eyes = (par, x, y, z, rad) => { for (const s of [-1, 1]) { const e = add(par, new THREE.SphereGeometry(rad, 10, 8), toon('#fff'), [x, y, z * s]); add(e, new THREE.SphereGeometry(rad * 0.55, 8, 6), toon('#111'), [rad * 0.45, 0, rad * 0.35 * s]); } };
  const fish = (col, stripe, size) => { const g = group(root); const b = add(g, new THREE.SphereGeometry(0.5, 14, 10), toon(col), [0, 0, 0], [0, 0, 0], [1, 0.62, 0.36]); if (stripe) for (const x of [0.18, -0.12]) add(b, new THREE.TorusGeometry(0.5, 0.06, 6, 20), toon(stripe), [x, 0, 0], [0, Math.PI / 2, 0], [0.6, 0.62, 1]);
    const tail = group(g, [-0.45, 0, 0]); add(tail, new THREE.ConeGeometry(0.22, 0.32, 3), toon(stripe || col), [-0.12, 0, 0], [0, 0, Math.PI / 2], [1, 1, 0.25]); add(g, new THREE.ConeGeometry(0.12, 0.25, 3), toon(stripe || col), [0, 0.3, 0], [0, 0, -0.4], [1, 1, 0.2]); eyes(g, 0.32, 0.06, 0.12, 0.07); g.scale.setScalar(size); g.userData.tail = tail; return g; };
  const FC = [['#ff8c2e', '#ffffff'], ['#2f6bff', '#ffd23f'], ['#ffd23f', null], ['#ff5fa2', null], ['#33d1c4', '#0b3c5d']];
  const school = []; for (let s = 0; s < 5; s++) { const c = FC[s]; const a = s * 1.3, cen = new THREE.Vector3(Math.cos(a) * 10, 2.6 + r() * 2.5, Math.sin(a) * 10 - 3); for (let i = 0; i < (s === 2 ? 30 : 8); i++) school.push({ f: fish(c[0], c[1], s === 2 ? 0.28 : 0.42 + r() * 0.25), cen, R: 1.2 + r() * 2.0 + (s === 2 ? 1.0 : 0), sp: (0.25 + r() * 0.25) * (s % 2 ? 1 : -1), ph: r() * 6.28, y: (r() - 0.5) * 1.4 }); }
  const tur = group(root); { add(tur, new THREE.SphereGeometry(0.55, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), toon('#4f8a3a'), [0, 0, 0], [0, 0, 0], [1, 0.55, 1.2]); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.28; add(tur, new THREE.CircleGeometry(0.13, 6), toon('#8cc06a', { side: THREE.DoubleSide }), [Math.cos(a) * 0.3, 0.24, Math.sin(a) * 0.36], [-Math.PI / 2 + Math.cos(a) * 0.5, 0, 0]); }
    add(tur, new THREE.SphereGeometry(0.55, 16, 8), toon('#e8d9a0'), [0, -0.02, 0], [0, 0, 0], [0.95, 0.12, 1.12]); const hd = add(tur, new THREE.SphereGeometry(0.2, 14, 10), toon('#9cc77a'), [0, 0.05, 0.72], [0, 0, 0], [1, 0.9, 1.15]); for (const s of [-1, 1]) { const e = add(hd, new THREE.SphereGeometry(0.075, 10, 8), toon('#fff'), [0.1 * s, 0.08, 0.13]); add(e, new THREE.SphereGeometry(0.045, 8, 6), toon('#111'), [0.01 * s, 0, 0.05]); }
    tur.userData.fl = [[0.48, 0.35, 1], [-0.48, 0.35, -1], [0.36, -0.45, 1], [-0.36, -0.45, -1]].map(([x, z, s], i) => { const g = group(tur, [x, -0.02, z]); add(g, new THREE.SphereGeometry(0.2, 10, 6), toon('#9cc77a'), [0.18 * s, 0, 0], [0, 0, 0], i < 2 ? [1.5, 0.18, 0.6] : [0.9, 0.18, 0.55]); g.userData.s = s; return g; }); tur.scale.setScalar(1.15); }
  const jel = []; for (let i = 0; i < 6; i++) { const g = group(root); const col = ['#ff9ad5', '#c9a7ff', '#9fe7ff'][i % 3]; const bell = add(g, new THREE.SphereGeometry(0.35, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.6, transparent: true, opacity: 0.72, roughness: 0.2 }), [0, 0, 0], [0, 0, 0], [1, 0.8, 1]); const tm = new THREE.LineBasicMaterial({ color: col, transparent: true, opacity: 0.8 }); const ts = []; for (let k = 0; k < 8; k++) { const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 10 }, (_, j) => new THREE.Vector3(Math.cos(k) * 0.2, -j * 0.09, Math.sin(k) * 0.2))), tm); g.add(l); ts.push(l); } const a = r() * 6.28; jel.push({ g, bell, ts, x: Math.cos(a) * (5 + r() * 6), z: Math.sin(a) * (5 + r() * 6), y: 3 + r() * 4, ph: r() * 6 }); }
  const dol = group(root); { const m = toon('#6fa8d6'), w = toon('#e6f2fb'); add(dol, new THREE.CapsuleGeometry(0.32, 1.3, 8, 16), m, [0, 0, 0], [0, 0, Math.PI / 2], [1, 1, 0.85]); add(dol, new THREE.CapsuleGeometry(0.25, 1.0, 8, 12), w, [0.05, -0.12, 0], [0, 0, Math.PI / 2], [1, 0.8, 0.75]); add(dol, new THREE.CapsuleGeometry(0.1, 0.25, 6, 10), m, [1.05, -0.08, 0], [0, 0, Math.PI / 2]); add(dol, new THREE.ConeGeometry(0.17, 0.4, 4), m, [0, 0.4, 0], [0, 0, -0.5], [1, 1, 0.25]); eyes(dol, 0.78, 0.08, 0.2, 0.06); const tail = group(dol, [-0.85, 0, 0]); add(tail, new THREE.ConeGeometry(0.35, 0.3, 3), m, [-0.12, 0, 0], [Math.PI / 2, 0, Math.PI / 2], [1, 1, 0.2]); dol.userData.tail = tail; for (const s of [-1, 1]) add(dol, new THREE.ConeGeometry(0.12, 0.35, 3), m, [0.3, -0.25, 0.25 * s], [0.9 * s, 0, 0.6], [1, 1, 0.25]); }
  const bubMat = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.45, roughness: 0.05, metalness: 0.1, emissive: '#bff3ff', emissiveIntensity: 0.3 });
  const bub = []; for (let i = 0; i < 80; i++) bub.push({ m: add(root, new THREE.SphereGeometry(1, 10, 8), bubMat, [0, 0, 0], [0, 0, 0], [1, 1, 1], false), x: (r() - 0.5) * 18, z: (r() - 0.5) * 18, sp: 0.6 + r() * 0.9, ph: r() * 30, s: 0.03 + r() * 0.07 });
  dyn.push((t) => {
    caus.offset.set(t * 0.03, t * 0.017); stx.offset.set(-t * 0.02, t * 0.012); sandMat.emissiveIntensity = 0.34 + 0.12 * Math.sin(t * 1.3);
    rays.forEach((m, i) => { m.rotation.z = 0.25 + Math.sin(t * 0.3 + i) * 0.04; });
    sway.forEach(s => { s.o.rotation[s.ax] = Math.sin(t * s.f + s.ph) * s.a; });
    school.forEach(o => { const a = o.ph + t * o.sp, d = 0.05 * Math.sign(o.sp); const x = o.cen.x + Math.cos(a) * o.R, z = o.cen.z + Math.sin(a) * o.R * 0.6, x2 = o.cen.x + Math.cos(a + d) * o.R, z2 = o.cen.z + Math.sin(a + d) * o.R * 0.6; o.f.position.set(x, o.cen.y + o.y + Math.sin(t * 0.8 + o.ph) * 0.25, z); o.f.rotation.set(0, Math.atan2(-(z2 - z), x2 - x), 0); o.f.userData.tail.rotation.y = Math.sin(t * 14 + o.ph) * 0.5; });
    const u = ((t * 0.55) % 24) - 12; tur.position.set(u, 2.4 + Math.sin(t * 0.7) * 0.3, -3.2); tur.rotation.set(0.1, Math.PI / 2, Math.sin(t) * 0.06);
    tur.userData.fl.forEach((f, i) => { f.rotation.z = Math.sin(t * 3 + (i > 1 ? 1.5 : 0)) * 0.45 * f.userData.s; f.rotation.y = Math.sin(t * 3 + 0.8) * 0.2; });
    jel.forEach(j => { const pu = Math.max(0, Math.sin(t * 2.2 + j.ph)); j.g.position.set(j.x + Math.sin(t * 0.3 + j.ph) * 0.4, j.y + ((t * 0.25 + j.ph) % 3) * 0.3 + pu * 0.15, j.z); j.bell.scale.set(1 - pu * 0.18, 0.8 + pu * 0.15, 1 - pu * 0.18); j.ts.forEach((l, k) => { l.rotation.x = Math.sin(t * 2.2 + j.ph + k) * 0.25; l.rotation.z = Math.cos(t * 1.8 + k) * 0.2; }); });
    { const a = ((t * 0.32) % 1) * Math.PI * 2; dol.position.set(Math.cos(a) * 8, 4.4 + Math.sin(a * 2) * 1.2, Math.sin(a) * 6 - 3); dol.rotation.set(0, -a + Math.PI / 2, Math.cos(a * 2) * 0.35); dol.userData.tail.rotation.z = Math.sin(t * 7) * 0.45; }
    bub.forEach(b => { const y = (t * b.sp + b.ph) % 16; b.m.position.set(b.x + Math.sin(t * 2 + b.ph) * 0.15, y, b.z); b.m.scale.setScalar(b.s * (1 + y * 0.04)); });
  });
  return { CURB: -1e9, ROADW: 0, cat: null, bounds: 0, groundAt: () => 0, gear: diveGear, update(t) { dyn.forEach(f => f(t)); } };
}

// diving mask, snorkel and air tank on a character (safe to call every frame)
export function diveGear(c) {
  if (!c?.head || c.head.getObjectByName('diveMask')) return;
  const e0 = c.eyes?.[0]?.e?.position; const mk = group(c.head, e0 ? [0, e0.y + 0.006, e0.z + 0.045] : [0, 0.04, 0.2]); mk.name = 'diveMask'; if (e0) mk.scale.setScalar(Math.max(0.55, Math.abs(e0.x) * 2 / 0.2));
  const fr = M('#1d2b36', { roughness: 0.4 }); for (const [w, h, x, y] of [[0.32, 0.022, 0, 0.065], [0.32, 0.022, 0, -0.065], [0.022, 0.15, 0.15, 0], [0.022, 0.15, -0.15, 0], [0.02, 0.06, 0, -0.04]]) add(mk, new THREE.BoxGeometry(w, h, 0.04), fr, [x, y, 0]);
  add(mk, new THREE.BoxGeometry(0.3, 0.13, 0.02), new THREE.MeshStandardMaterial({ color: '#bfefff', transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.2 }), [0, 0, 0.01]);
  add(mk, new THREE.CylinderGeometry(0.022, 0.022, 0.42, 8), M('#ff6f3c'), [0.2, 0.14, -0.25]);
  if (c.chest) { const tk = group(c.chest, [0, 0.15, -0.2]); tk.name = 'diveTank'; add(tk, new THREE.CapsuleGeometry(0.09, 0.32, 6, 12), M('#ffd23f', { metalness: 0.3, roughness: 0.3 }), [0, 0, 0]); }
}

// sets.js — extra locations for motion-3D aan: park, beach, living room, bedroom, cafe, classroom, office
// Floors sit at y=0. Walls are inward-facing planes, so a camera outside a room sees straight in.
import { THREE, RoundedBoxGeometry, M, mesh, group, rng, canvasTex } from './core.js';
import { buildPed, animPed } from './world.js';

const tex = (w, h, draw, rx = 1, ry = 1) => { const t = canvasTex(w, h, draw); t.repeat.set(rx, ry); return t; };
const planks = (c1, c2) => tex(256, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? c1 : c2; g.fillRect(0, i * 32, w, 32); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, i * 32, w, 2); g.fillRect(((i * 97) % 200) + 20, i * 32, 2, 32); } });
const tiles = (c1, c2, n = 4) => tex(256, 256, (g, w, h) => { const s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? c1 : c2; g.fillRect(i * s, j * s, s, s); } g.strokeStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); } });
const noiseTex = (base, dots, n = 900, seed = 3) => tex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); } });

function floor(root, size, mat) { const m = mesh(new THREE.PlaneGeometry(size, size), mat, root, [0, 0, 0], [-Math.PI / 2, 0, 0]); m.castShadow = false; return m; }
function wall(root, w, h, mat, pos, rotY) { const m = mesh(new THREE.PlaneGeometry(w, h), mat, root, pos, [0, rotY, 0]); m.castShadow = false; return m; }
function box(root, w, h, d, c, p, r = [0, 0, 0], o = {}) { return mesh(o.round ? new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.2) : new THREE.BoxGeometry(w, h, d), typeof c === 'string' ? M(c, o) : c, root, p, r); }
function cyl(root, r1, r2, h, c, p, seg = 20) { return mesh(new THREE.CylinderGeometry(r1, r2, h, seg), typeof c === 'string' ? M(c) : c, root, p); }

// a room: 4 inward walls, windows show the sky; returns helpers
function room(root, W, D, H, floorMat, wallColor, opts = {}) {
  floor(root, Math.max(W, D) + 0.02, floorMat);
  const wm = M(wallColor, { roughness: 0.92 });
  wall(root, W, H, wm, [0, H / 2, -D / 2], 0);
  wall(root, W, H, wm, [0, H / 2, D / 2], Math.PI);
  wall(root, D, H, wm, [-W / 2, H / 2, 0], Math.PI / 2);
  wall(root, D, H, wm, [W / 2, H / 2, 0], -Math.PI / 2);
  // skirting
  const sk = M(opts.trim || '#f2eee6');
  wall(root, W, 0.12, sk, [0, 0.06, -D / 2 + 0.01], 0); wall(root, W, 0.12, sk, [0, 0.06, D / 2 - 0.01], Math.PI);
  wall(root, D, 0.12, sk, [-W / 2 + 0.01, 0.06, 0], Math.PI / 2); wall(root, D, 0.12, sk, [W / 2 - 0.01, 0.06, 0], -Math.PI / 2);
  return wm;
}
// window: glass that glows with the outdoor light, plus frame
function windowOn(root, pos, rotY, w = 1.6, h = 1.3, time = 'noon') {
  const g = group(root, pos); g.rotation.y = rotY;
  const sky = { morning: ['#bcd6f2', '#ffd9a8'], noon: ['#a9cdf5', '#e6f1fb'], sunset: ['#6f6cb8', '#ffb070'], night: ['#0e1430', '#2b3260'] }[time] || ['#a9cdf5', '#e6f1fb'];
  const t = canvasTex(64, 64, (c, W, H) => { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(80,110,80,.55)'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(i * 13, H - 4, 10, 0, Math.PI * 2); c.fill(); } });
  mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }), g, [0, 0, 0.01], [0, 0, 0], [1, 1, 1], false);
  const fm = M('#f4f1ea'); for (const [x, y, ww, hh] of [[0, h / 2, w + 0.1, 0.06], [0, -h / 2, w + 0.16, 0.08], [-w / 2, 0, 0.06, h], [w / 2, 0, 0.06, h], [0, 0, 0.04, h]]) box(g, ww, hh, 0.06, fm, [x, y, 0.03]);
  // curtains
  const cm = M(time === 'night' ? '#5a4a7a' : '#d9c2a0', { roughness: 0.95 });
  for (const s of [-1, 1]) box(g, 0.32, h + 0.5, 0.05, cm, [s * (w / 2 + 0.22), 0.05, 0.08]);
}
function frame(root, pos, rotY, w, h, colors, seed = 1) {
  const g = group(root, pos); g.rotation.y = rotY;
  box(g, w + 0.08, h + 0.08, 0.04, '#3b2c22', [0, 0, 0.02]);
  const t = canvasTex(128, 96, (c, W, H) => { const r = rng(seed); c.fillStyle = colors[0]; c.fillRect(0, 0, W, H); for (let i = 1; i < colors.length; i++) { c.fillStyle = colors[i]; c.beginPath(); c.ellipse(r() * W, H * 0.4 + r() * H * 0.5, 20 + r() * 40, 10 + r() * 25, 0, 0, Math.PI * 2); c.fill(); } });
  mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }), g, [0, 0, 0.05], [0, 0, 0], [1, 1, 1], false);
}
function plant(root, x, z, s = 1) {
  const g = group(root, [x, 0, z]); g.scale.setScalar(s);
  cyl(g, 0.18, 0.14, 0.34, '#c9764a', [0, 0.17, 0]);
  const lm = M('#4f8f4a', { roughness: 0.8 }); const r = rng(Math.round(x * 13 + z * 7));
  for (let i = 0; i < 7; i++) { const a = i * 0.9, h = 0.45 + r() * 0.5; mesh(new THREE.SphereGeometry(0.16, 10, 8), lm, g, [Math.sin(a) * 0.12, h + 0.2, Math.cos(a) * 0.12], [0, 0, 0], [0.8, 1.4, 0.8]); }
}
function lamp(root, x, z, time) {
  const g = group(root, [x, 0, z]);
  cyl(g, 0.16, 0.2, 0.04, '#2a2a2e', [0, 0.02, 0]); cyl(g, 0.02, 0.02, 1.4, '#2a2a2e', [0, 0.72, 0]);
  const sh = cyl(g, 0.16, 0.24, 0.3, M('#f6e7c8', { emissive: '#ffd79a', emissiveIntensity: time === 'night' ? 0.9 : 0.25 }), [0, 1.5, 0]);
  const L = new THREE.PointLight('#ffd7a0', time === 'night' ? 3 : 0.8, 6, 2); L.position.set(0, 1.45, 0); g.add(L);
}
export function chair(root, p, yaw, c = '#7a5236', seat = 0.44) {
  const g = group(root, [p[0], 0, p[2]]); g.rotation.y = yaw;
  box(g, 0.46, 0.05, 0.44, c, [0, seat - 0.03, -0.04]);
  box(g, 0.46, 0.5, 0.05, c, [0, seat + 0.24, -0.26]);
  for (const [x, z] of [[-0.2, 0.14], [0.2, 0.14], [-0.2, -0.22], [0.2, -0.22]]) box(g, 0.04, seat - 0.05, 0.04, '#3a2a20', [x, (seat - 0.05) / 2, z]);
  return g;
}
function armchair(root, p, yaw, c) {
  const g = group(root, [p[0], 0, p[2]]); g.rotation.y = yaw;
  box(g, 0.78, 0.4, 0.7, c, [0, 0.2, -0.06], [0, 0, 0], { round: true, roughness: 0.95 });
  box(g, 0.78, 0.62, 0.18, c, [0, 0.62, -0.38], [0, 0, 0], { round: true, roughness: 0.95 });
  for (const s of [-1, 1]) box(g, 0.14, 0.3, 0.7, c, [s * 0.4, 0.52, -0.06], [0, 0, 0], { round: true, roughness: 0.95 });
  return g;
}
function table(root, p, top = '#e9e1d3', h = 0.72, r = 0.32) {
  const g = group(root, [p[0], 0, p[2]]);
  cyl(g, r, r, 0.04, top, [0, h, 0], 28); cyl(g, 0.035, 0.035, h, '#2d2d31', [0, h / 2, 0]); cyl(g, 0.2, 0.22, 0.03, '#2d2d31', [0, 0.015, 0]);
  return g;
}
function mug(root, p, c = '#f4f1ea') { cyl(root, 0.045, 0.04, 0.1, c, p, 14); }
function person(root, x, z, yaw, col, seed, sit = false) { // static background extra
  const P = buildPed(root, col, '#2d2d33', ['#d8a582', '#c98e6a', '#e8bfa0', '#b77a58'][seed % 4], '#1a1410', 0.97);
  animPed(P, x, z, yaw, 0, 0); if (sit) P.root?.position && (P.root.position.y -= 0.35); return P;
}
function tree(root, x, z, s = 1, seed = 1) {
  const g = group(root, [x, 0, z]); g.scale.setScalar(s); const r = rng(seed);
  cyl(g, 0.12, 0.18, 2.2, '#6b4a32', [0, 1.1, 0], 10);
  const lm = M(['#5d9a4a', '#4f8a43', '#6aa356'][seed % 3], { roughness: 0.85 });
  for (let i = 0; i < 5; i++) mesh(new THREE.SphereGeometry(0.75 + r() * 0.4, 14, 10), lm, g, [(r() - 0.5) * 1.1, 2.5 + r() * 0.9, (r() - 0.5) * 1.1]);
}
function palm(root, x, z, s = 1, lean = 0.2) {
  const g = group(root, [x, 0, z]); g.scale.setScalar(s); g.rotation.z = lean;
  const tm = M('#9a7a52', { roughness: 0.9 });
  for (let i = 0; i < 8; i++) cyl(g, 0.13 - i * 0.006, 0.15 - i * 0.006, 0.55, tm, [Math.sin(i * 0.2) * 0.1 * i * 0.15, 0.28 + i * 0.52, 0], 10);
  const lm = M('#3f8a45', { roughness: 0.8, side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) { const f = group(g, [0.15, 4.3, 0]); f.rotation.set(0, i * 0.9, -0.6); mesh(new THREE.BoxGeometry(2.2, 0.03, 0.42), lm, f, [1.0, 0, 0]); }
}

// ---------------------------------------------------------------- sets
export const SET_INFO = {
  taman: { sit: false }, pantai: { sit: false },
  rumah: { sit: true }, kamar: { sit: true }, kafe: { sit: true }, kelas: { sit: true }, kantor: { sit: true },
};

// seats: positions where the pair sits (A at P0, B at P1), so chairs can be placed under them
export function buildSet(scene, cfg = {}) {
  const kind = cfg.set, time = cfg.time || 'noon';
  const root = group(scene); const dyn = [];
  const seats = cfg.seats || [];
  const night = time === 'night';
  if (kind === 'taman') {
    floor(root, 160, M('#7fb35a', { map: noiseTex('#7fb35a', ['#6da34b', '#8cc066', '#79ad55'], 2600, 4), roughness: 1 })).material.map.repeat.set(30, 30);
    const path = mesh(new THREE.PlaneGeometry(2.6, 80), M('#d9c7a5', { map: noiseTex('#d9c7a5', ['#cbb893', '#e3d3b4'], 900, 8), roughness: 1 }), root, [0, 0.005, 0], [-Math.PI / 2, 0, 0.55]); path.material.map.repeat.set(1, 20); path.castShadow = false;
    // fountain
    const f = group(root, [4.2, 0, -3.6]);
    cyl(f, 1.5, 1.6, 0.45, '#c9c2b4', [0, 0.22, 0], 32); cyl(f, 1.35, 1.35, 0.02, M('#5aa6c9', { roughness: 0.1, metalness: 0.2 }), [0, 0.42, 0], 32);
    cyl(f, 0.18, 0.24, 1.2, '#c9c2b4', [0, 0.9, 0], 16); cyl(f, 0.55, 0.4, 0.12, '#c9c2b4', [0, 1.5, 0], 24);
    const drops = []; const dm = M('#bfe6f7', { transparent: true, opacity: 0.7, roughness: 0.1 });
    for (let i = 0; i < 24; i++) drops.push(mesh(new THREE.SphereGeometry(0.035, 6, 4), dm, f, [0, 0, 0], [0, 0, 0], [1, 1, 1], false));
    dyn.push((t) => drops.forEach((d, i) => { const u = (t * 0.9 + i / drops.length) % 1, a = i * 0.26; d.position.set(Math.sin(a) * u * 0.7, 1.6 + u * 0.6 - u * u * 1.6, Math.cos(a) * u * 0.7); }));
    for (const [x, z, s, k] of [[-5, -4, 1.1, 1], [-6.5, 3, 1.3, 2], [6.5, 4.5, 1.2, 3], [-3, 8, 1, 4], [8, -8, 1.4, 5], [-9, -9, 1.2, 6], [2, -10, 1.3, 7], [10, 2, 1.1, 8], [-11, 6, 1.4, 9], [4, 11, 1.2, 10]]) tree(root, x, z, s, k);
    const fm = ['#e8577a', '#f2c94c', '#ffffff', '#b06ad6'];
    for (let b = 0; b < 4; b++) { const bx = [-3.2, 3.4, -4.2, 2.6][b], bz = [-2.2, 2.4, 2.8, -5.5][b]; box(root, 1.6, 0.25, 0.8, '#7a5a3c', [bx, 0.12, bz]); const r = rng(b + 30); for (let i = 0; i < 14; i++) mesh(new THREE.SphereGeometry(0.07, 8, 6), M(fm[i % 4]), root, [bx - 0.7 + r() * 1.4, 0.32, bz - 0.3 + r() * 0.6]); }
    const bench = (x, z, yaw) => { const g = group(root, [x, 0, z]); g.rotation.y = yaw; box(g, 1.6, 0.06, 0.45, '#8b5a3c', [0, 0.45, 0]); box(g, 1.6, 0.4, 0.06, '#8b5a3c', [0, 0.72, -0.2]); for (const xx of [-0.7, 0.7]) box(g, 0.06, 0.45, 0.4, '#333', [xx, 0.22, 0]); };
    bench(-2.6, -0.4, 1.2); bench(2.4, 1.6, -1.9);
    for (const [x, z] of [[-1.8, -5], [1.8, 5.5]]) { cyl(root, 0.05, 0.06, 3, '#2a2a2e', [x, 1.5, z]); const L = new THREE.PointLight('#ffdca0', night ? 4 : 0, 9, 2); L.position.set(x, 3.1, z); root.add(L); mesh(new THREE.SphereGeometry(0.16, 12, 8), M('#fff3d0', { emissive: '#ffd890', emissiveIntensity: night ? 1.5 : 0.2 }), root, [x, 3.1, z]); }
    const ext = [person(root, 6, 7, 2.5, '#4f6d8f', 1), person(root, -7, -6, 0.6, '#c46a3c', 2)];
    const walker = buildPed(root, '#6b8f5a', '#2d2d33', '#c98e6a', '#1a1410', 0.95);
    dyn.push((t) => { const z = -14 + ((t * 1.1) % 28); animPed(walker, -z * 0.6 + 2, z, 2.6, z * 2.6, 1); });
  } else if (kind === 'pantai') {
    floor(root, 160, M('#ecd6a4', { map: noiseTex('#ecd6a4', ['#e2c993', '#f3e2b9', '#d9bd85'], 2600, 5), roughness: 1 })).material.map.repeat.set(30, 30);
    const sea = mesh(new THREE.PlaneGeometry(200, 120, 60, 30), M(night ? '#1c3156' : time === 'sunset' ? '#3f6fa0' : '#2f8fbf', { roughness: 0.25, metalness: 0.1 }), root, [0, 0.03, 66], [-Math.PI / 2, 0, 0]); sea.castShadow = false;
    const foam = mesh(new THREE.PlaneGeometry(200, 0.6), M('#f4fbff', { roughness: 0.6 }), root, [0, 0.035, 6.2], [-Math.PI / 2, 0, 0]); foam.castShadow = false;
    const pos = sea.geometry.attributes.position; const base = Float32Array.from(pos.array);
    dyn.push((t) => { for (let i = 0; i < pos.count; i++) { const x = base[i * 3], y = base[i * 3 + 1]; pos.array[i * 3 + 2] = Math.sin(x * 0.3 + t * 1.2) * 0.08 + Math.sin(y * 0.4 + t * 0.9) * 0.08; } pos.needsUpdate = true; foam.position.z = 6.2 + Math.sin(t * 0.8) * 0.4; });
    palm(root, -4.5, 1.5, 1.1, 0.18); palm(root, 5, -2.5, 1.2, -0.15); palm(root, -7, -5, 1.3, 0.1); palm(root, 8.5, 3, 1.0, -0.2); palm(root, -10, 4, 1.2, 0.22);
    const um = group(root, [3.2, 0, 2.2]); cyl(um, 0.03, 0.03, 2.3, '#eeeeee', [0, 1.15, 0]); const cone = mesh(new THREE.ConeGeometry(1.3, 0.5, 12, 1, true), M('#e94b3c', { side: THREE.DoubleSide }), um, [0, 2.3, 0]);
    for (const [x, z, y] of [[2.6, 2.9, 0.4], [3.9, 2.9, -0.3]]) { const g = group(root, [x, 0, z]); g.rotation.y = y; box(g, 0.6, 0.06, 1.6, '#f4f1ea', [0, 0.3, 0], [0.15, 0, 0]); box(g, 0.6, 0.06, 0.7, '#3a8fd1', [0, 0.55, -0.75], [-0.9, 0, 0]); }
    box(root, 0.5, 0.35, 0.5, '#7aa7d6', [-2.4, 0.17, 3.5]); mesh(new THREE.SphereGeometry(0.22, 16, 12), M('#ffffff'), root, [-1.6, 0.22, 4.2]);
    const ext = [person(root, -6, 5, 1.2, '#e8577a', 1), person(root, 7, 6, -1.4, '#f2c94c', 3)];
  } else {
    // interiors
    const W = 9, D = 9, H = 3.2;
    if (kind === 'rumah') {
      room(root, W, D, H, M('#ffffff', { map: planks('#b98a5e', '#a97c52'), roughness: 0.7 }), '#efe3cf');
      root.children[0].material.map.repeat.set(4, 4);
      mesh(new THREE.PlaneGeometry(3.2, 2.4), M('#b9483f', { roughness: 1 }), root, [0, 0.008, 0], [-Math.PI / 2, 0, 0.3], [1, 1, 1], false);
      windowOn(root, [-1.4, 1.65, -4.48], 0, 1.8, 1.4, time); windowOn(root, [4.48, 1.65, -0.8], -Math.PI / 2, 1.6, 1.3, time);
      frame(root, [1.8, 1.8, -4.47], 0, 1.1, 0.75, ['#f2d9a6', '#e07a5f', '#3d6b8f', '#81b29a'], 2);
      frame(root, [-4.47, 1.8, 1.2], Math.PI / 2, 0.9, 0.7, ['#cfe3f2', '#2f5d82', '#f2c94c'], 3);
      // sofa along back wall
      const s = group(root, [0, 0, -3.7]); box(s, 2.4, 0.42, 0.85, '#4f6d8f', [0, 0.21, 0], [0, 0, 0], { round: true, roughness: 0.95 }); box(s, 2.4, 0.6, 0.22, '#4f6d8f', [0, 0.6, -0.33], [0, 0, 0], { round: true }); for (const x of [-1.25, 1.25]) box(s, 0.22, 0.6, 0.85, '#45607f', [x, 0.32, 0], [0, 0, 0], { round: true }); for (const x of [-0.6, 0.6]) box(s, 0.5, 0.35, 0.14, '#f2c94c', [x, 0.62, -0.18], [0.2, 0, 0], { round: true });
      // tv cabinet on right wall
      const tv = group(root, [3.9, 0, 2.2]); tv.rotation.y = -Math.PI / 2; box(tv, 1.8, 0.5, 0.45, '#6b4a32', [0, 0.25, 0]); box(tv, 1.4, 0.8, 0.06, '#151518', [0, 1.05, -0.05]); box(tv, 0.1, 0.25, 0.1, '#151518', [0, 0.62, -0.05]);
      box(root, 1.2, 1.9, 0.4, '#8b6a4a', [-3.9, 0.95, -2.6], [0, Math.PI / 2, 0]); for (let i = 0; i < 4; i++) box(root, 0.3, 0.22, 0.25, ['#c0392b', '#2f5d82', '#e9b44c', '#6b8f5a'][i], [-3.85, 0.4 + i * 0.45, -2.9 + (i % 2) * 0.5]);
      plant(root, 3.7, -3.7, 1.1); plant(root, -3.7, 3.7, 0.9); lamp(root, -2.2, -3.6, time);
      if (seats.length) { seats.forEach((p, i) => armchair(root, p, Math.atan2(seats[1 - i][0] - p[0], seats[1 - i][2] - p[2]), ['#c46a3c', '#6b8f5a'][i])); const m = [(seats[0][0] + seats[1][0]) / 2, 0, (seats[0][2] + seats[1][2]) / 2]; table(root, [m[0] + 0.55, 0, m[2] - 0.35], '#8b6a4a', 0.42, 0.34); mug(root, [m[0] + 0.5, 0.49, m[2] - 0.3]); }
      else { box(root, 1.1, 0.4, 0.6, '#8b6a4a', [0.2, 0.2, -2.4]); mug(root, [0.1, 0.45, -2.4]); }
    } else if (kind === 'kamar') {
      room(root, W, D, H, M('#ffffff', { map: planks('#c9a27a', '#bb9470'), roughness: 0.75 }), '#d8e4ef');
      root.children[0].material.map.repeat.set(4, 4);
      windowOn(root, [1.2, 1.7, -4.48], 0, 1.6, 1.3, time); frame(root, [-4.47, 1.9, -1.2], Math.PI / 2, 0.8, 1.1, ['#1f2a44', '#e94b3c', '#f2c94c'], 7); frame(root, [-4.47, 1.9, 0.2], Math.PI / 2, 0.7, 0.9, ['#f6efe2', '#81b29a', '#3d405b'], 9);
      const bed = group(root, [-2.9, 0, -2.8]); box(bed, 1.6, 0.35, 2.2, '#8b6a4a', [0, 0.18, 0]); box(bed, 1.5, 0.2, 2.1, '#f6f3ee', [0, 0.45, 0], [0, 0, 0], { round: true }); box(bed, 1.55, 0.1, 1.3, '#5b7fb0', [0, 0.57, 0.38], [0, 0, 0], { round: true }); box(bed, 0.6, 0.14, 0.4, '#ffffff', [-0.35, 0.62, -0.8], [0, 0, 0], { round: true }); box(bed, 0.6, 0.14, 0.4, '#ffffff', [0.35, 0.62, -0.8], [0, 0, 0], { round: true }); box(bed, 1.6, 1.0, 0.1, '#6b4a32', [0, 0.6, -1.12]);
      const desk = group(root, [3.4, 0, -3.3]); box(desk, 1.6, 0.05, 0.7, '#e9e1d3', [0, 0.74, 0]); for (const [x, z] of [[-0.75, -0.3], [0.75, -0.3], [-0.75, 0.3], [0.75, 0.3]]) box(desk, 0.05, 0.74, 0.05, '#555', [x, 0.37, z]); box(desk, 0.7, 0.45, 0.04, '#1c1c20', [0, 1.02, -0.2]); box(desk, 0.45, 0.02, 0.15, '#2a2a2e', [0, 0.77, 0.1]);
      box(root, 1.2, 2.2, 0.6, '#f3efe8', [3.9, 1.1, 1.8], [0, Math.PI / 2, 0]); plant(root, 3.8, -1.9, 0.8); lamp(root, -1.8, -3.9, time);
      box(root, 2.4, 0.02, 1.6, '#e8c1a0', [0.2, 0.01, 0.4]);
      if (seats.length) seats.forEach((p, i) => chair(root, p, Math.atan2(seats[1 - i][0] - p[0], seats[1 - i][2] - p[2]), ['#e9b44c', '#5b7fb0'][i]));
    } else if (kind === 'kafe') {
      room(root, W, D, H, M('#ffffff', { map: tiles('#e9e1d3', '#3b3a3f', 6), roughness: 0.6 }), '#7a5a46', { trim: '#4a362a' });
      root.children[0].material.map.repeat.set(3, 3);
      windowOn(root, [-4.48, 1.6, -1.5], Math.PI / 2, 2.2, 1.6, time); windowOn(root, [-4.48, 1.6, 1.8], Math.PI / 2, 2.2, 1.6, time);
      // counter on back wall + shelves + menu board
      const c = group(root, [1.5, 0, -3.7]); box(c, 3.6, 1.05, 0.7, '#5b3b28', [0, 0.52, 0]); box(c, 3.7, 0.06, 0.8, '#e9e1d3', [0, 1.07, 0]); box(c, 0.5, 0.55, 0.4, '#b8b8bd', [-1.1, 1.38, -0.05], [0, 0, 0], { metalness: 0.6, roughness: 0.3 }); box(c, 0.4, 0.25, 0.35, '#2a2a2e', [0.6, 1.23, 0]); for (let i = 0; i < 5; i++) mug(c, [-0.4 + i * 0.16, 1.15, 0.2], ['#f4f1ea', '#c0392b'][i % 2]);
      const menu = canvasTex(256, 160, (g, w, h) => { g.fillStyle = '#1e2420'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f1ea'; g.font = 'bold 30px sans-serif'; g.fillText('MENU', 20, 40); g.font = '18px sans-serif'; ['Kopi susu   18', 'Americano   15', 'Teh tarik   14', 'Roti bakar  20'].forEach((s, i) => g.fillText(s, 20, 75 + i * 22)); });
      mesh(new THREE.PlaneGeometry(1.8, 1.1), new THREE.MeshStandardMaterial({ map: menu, roughness: 0.9 }), root, [1.5, 2.25, -4.47], [0, 0, 0], [1, 1, 1], false);
      for (let i = 0; i < 3; i++) box(root, 1.2, 0.04, 0.25, '#6b4a32', [-1.9, 1.5 + i * 0.45, -4.36]);
      for (let i = 0; i < 3; i++) { const x = -2 + i * 2; cyl(root, 0.01, 0.01, 0.8, '#222', [x, 2.8, 0.4]); const sh = cyl(root, 0.08, 0.28, 0.25, M('#2a2a2e'), [x, 2.3, 0.4]); mesh(new THREE.SphereGeometry(0.08, 10, 8), M('#fff3d0', { emissive: '#ffd890', emissiveIntensity: 1.2 }), root, [x, 2.2, 0.4]); const L = new THREE.PointLight('#ffcf8a', night ? 3 : 1.5, 6, 2); L.position.set(x, 2.1, 0.4); root.add(L); }
      for (const [x, z] of [[3.2, 2.6], [-2.8, 3.2]]) { table(root, [x, 0, z], '#e9e1d3'); chair(root, [x - 0.55, 0, z], Math.PI / 2, '#5b3b28'); chair(root, [x + 0.55, 0, z], -Math.PI / 2, '#5b3b28'); mug(root, [x, 0.79, z]); }
      person(root, 1.5, -4.2, 0, '#2a2a2e', 2);
      plant(root, 3.9, 3.9, 1); plant(root, -3.9, -3.9, 1);
      if (seats.length) { seats.forEach((p, i) => chair(root, p, Math.atan2(seats[1 - i][0] - p[0], seats[1 - i][2] - p[2]), '#5b3b28')); const m = [(seats[0][0] + seats[1][0]) / 2, 0, (seats[0][2] + seats[1][2]) / 2]; table(root, [m[0] + 0.45, 0, m[2] - 0.28], '#e9e1d3', 0.72, 0.3); mug(root, [m[0] + 0.4, 0.79, m[2] - 0.2]); mug(root, [m[0] + 0.55, 0.79, m[2] - 0.35], '#c0392b'); }
    } else if (kind === 'kelas') {
      room(root, W, D, H, M('#ffffff', { map: tiles('#d9d4c7', '#cbc5b6', 8), roughness: 0.7 }), '#e8ecd9');
      root.children[0].material.map.repeat.set(3, 3);
      box(root, 3.2, 1.3, 0.05, '#f7f7f4', [0, 1.6, -4.45]); box(root, 3.3, 1.4, 0.03, '#9a9a9f', [0, 1.6, -4.47]);
      const wt = canvasTex(256, 100, (g, w, h) => { g.fillStyle = '#f7f7f4'; g.fillRect(0, 0, w, h); g.fillStyle = '#2f5d82'; g.font = 'bold 22px sans-serif'; g.fillText('Selamat pagi!', 16, 34); g.fillStyle = '#c0392b'; g.font = '18px sans-serif'; g.fillText('Tugas: bab 3, hal. 42', 16, 70); });
      mesh(new THREE.PlaneGeometry(3.1, 1.2), new THREE.MeshStandardMaterial({ map: wt }), root, [0, 1.6, -4.42], [0, 0, 0], [1, 1, 1], false);
      for (const z of [-1.5, 1.5]) windowOn(root, [4.48, 1.7, z], -Math.PI / 2, 1.8, 1.3, time);
      frame(root, [-4.47, 2.0, 0], Math.PI / 2, 1.4, 0.9, ['#dbe9d0', '#3d6b8f', '#e9b44c', '#81b29a'], 11);
      const desk = (x, z) => { const g = group(root, [x, 0, z]); box(g, 1.0, 0.04, 0.55, '#c9a27a', [0, 0.72, 0]); for (const [a, b] of [[-0.45, -0.22], [0.45, -0.22], [-0.45, 0.22], [0.45, 0.22]]) box(g, 0.04, 0.72, 0.04, '#555', [a, 0.36, b]); chair(root, [x, 0, z + 0.5], Math.PI, '#2f5d82'); };
      for (const x of [-3, 3]) for (const z of [-1.2, 1.0, 3.0]) desk(x, z);
      box(root, 1.4, 0.75, 0.7, '#8b6a4a', [-2.4, 0.37, -3.4]);
      if (seats.length) seats.forEach((p, i) => chair(root, p, Math.atan2(seats[1 - i][0] - p[0], seats[1 - i][2] - p[2]), '#2f5d82'));
    } else { // kantor
      room(root, W, D, H, M('#ffffff', { map: noiseTex('#8e96a3', ['#848c99', '#98a0ad'], 1600, 6), roughness: 0.95 }), '#f1f1ee');
      root.children[0].material.map.repeat.set(6, 6);
      for (const x of [-2.4, 0, 2.4]) windowOn(root, [x, 1.7, -4.48], 0, 2.1, 1.6, time);
      const desk = (x, z, yaw) => { const g = group(root, [x, 0, z]); g.rotation.y = yaw; box(g, 1.5, 0.05, 0.75, '#f3efe8', [0, 0.74, 0]); box(g, 0.05, 0.74, 0.7, '#9a9a9f', [-0.7, 0.37, 0]); box(g, 0.05, 0.74, 0.7, '#9a9a9f', [0.7, 0.37, 0]); box(g, 0.6, 0.38, 0.03, '#1c1c20', [0, 1.0, -0.22]); box(g, 0.12, 0.2, 0.08, '#2a2a2e', [0, 0.85, -0.22]); box(g, 0.4, 0.02, 0.14, '#2a2a2e', [0, 0.77, 0.05]); mug(g, [0.5, 0.81, 0.1]); };
      desk(3.2, -2.4, -Math.PI / 2); desk(3.2, 0.6, -Math.PI / 2); desk(-3.2, 2.6, Math.PI / 2);
      box(root, 0.5, 1.1, 0.6, '#7d8590', [-3.9, 0.55, -3.6]); box(root, 2, 1.2, 0.04, '#ffffff', [-4.46, 1.6, -1.2], [0, Math.PI / 2, 0]);
      const bt = canvasTex(256, 140, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2f5d82'; g.lineWidth = 4; g.beginPath(); g.moveTo(20, 110); g.lineTo(80, 80); g.lineTo(140, 90); g.lineTo(220, 30); g.stroke(); g.fillStyle = '#c0392b'; g.font = 'bold 18px sans-serif'; g.fillText('Target Q4', 20, 28); });
      mesh(new THREE.PlaneGeometry(1.9, 1.1), new THREE.MeshStandardMaterial({ map: bt }), root, [-4.43, 1.6, -1.2], [0, Math.PI / 2, 0], [1, 1, 1], false);
      plant(root, 3.9, 3.9, 1.2); plant(root, -3.9, 3.9, 1.0);
      person(root, 3.7, 0.6, -Math.PI / 2, '#3e5a74', 1);
      if (seats.length) { seats.forEach((p, i) => chair(root, p, Math.atan2(seats[1 - i][0] - p[0], seats[1 - i][2] - p[2]), '#2a2a2e')); const m = [(seats[0][0] + seats[1][0]) / 2, 0, (seats[0][2] + seats[1][2]) / 2]; table(root, [m[0] + 0.45, 0, m[2] - 0.28], '#f3efe8', 0.72, 0.32); }
    }
    // soft interior fill
    const amb = new THREE.PointLight(night ? '#ffd2a0' : '#fff1de', night ? 3.5 : 2.2, 14, 1.6); amb.position.set(0, 2.9, 0); root.add(amb);
  }
  return { CURB: -1e9, ROADW: 0, cat: null, groundAt: () => 0, update(t) { dyn.forEach(f => f(t)); } };
}

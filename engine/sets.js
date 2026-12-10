// sets.js — extra locations for motion-3D aan: park, beach, living room, bedroom, cafe, classroom, office
// Floors sit at y=0. Walls are inward-facing planes, so a camera outside a room sees straight in.
import { THREE, RoundedBoxGeometry, M, mesh, group, rng, canvasTex } from './core.js';
import { buildPed, animPed } from './world.js';
import { angkot, sateCart } from './nusantara.js';
import { geoBuah, matKulit, jenisDariWarna, nasiGorengPiring, mangkukBakso, piringSate, mangkukBuah, cupcake, croissant, buah, kueTart } from './makanan.js';
import { pohon } from './alam.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const tex = (w, h, draw, rx = 1, ry = 1) => { const t = canvasTex(w, h, draw); t.repeat.set(rx, ry); return t; };
const planks = (c1, c2) => tex(256, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? c1 : c2; g.fillRect(0, i * 32, w, 32); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, i * 32, w, 2); g.fillRect(((i * 97) % 200) + 20, i * 32, 2, 32); } });
const tiles = (c1, c2, n = 4) => tex(256, 256, (g, w, h) => { const s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? c1 : c2; g.fillRect(i * s, j * s, s, s); } g.strokeStyle = 'rgba(0,0,0,.08)'; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, h); g.moveTo(0, i * s); g.lineTo(w, i * s); g.stroke(); } });
const noiseTex = (base, dots, n = 900, seed = 3) => tex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); } });

function floor(root, size, mat) { const m = mesh(new THREE.PlaneGeometry(size, size), mat, root, [0, 0, 0], [-Math.PI / 2, 0, 0]); m.castShadow = false; return m; }
function wall(root, w, h, mat, pos, rotY) { const m = mesh(new THREE.PlaneGeometry(w, h), mat, root, pos, [0, rotY, 0]); m.castShadow = false; return m; }
function box(root, w, h, d, c, p, r = [0, 0, 0], o = {}) { return mesh(o.round ? new RoundedBoxGeometry(w, h, d, 3, Math.min(w, h, d) * 0.2) : new THREE.BoxGeometry(w, h, d), typeof c === 'string' ? M(c, o) : c, root, p, r); }
function cyl(root, r1, r2, h, c, p, seg = 20) { return mesh(new THREE.CylinderGeometry(r1, r2, h, seg), typeof c === 'string' ? M(c) : c, root, p); }

// a room: 4 inward walls, windows show the sky; returns helpers
const sk0 = (o) => M(o.trim || '#f2eee6');
function room(root, W, D, H, floorMat, wallColor, opts = {}) {
  floor(root, Math.max(W, D) + 0.02, floorMat);
  const wm = M(wallColor, { roughness: 0.92 });
  wall(root, W, H, wm, [0, H / 2, -D / 2], 0);
  wall(root, W, H, wm, [0, H / 2, D / 2], Math.PI);
  wall(root, D, H, wm, [-W / 2, H / 2, 0], Math.PI / 2);
  wall(root, D, H, wm, [W / 2, H / 2, 0], -Math.PI / 2);
  // ceiling: seen from inside only (faces down), so shots from above still look in
  const ce = mesh(new THREE.PlaneGeometry(W, D), M(opts.ceil || '#f4f1ea', { roughness: 1, emissive: opts.ceil || '#f4f1ea', emissiveIntensity: 0.22 }), root, [0, H, 0], [Math.PI / 2, 0, 0], [1, 1, 1], false); ce.castShadow = false; ce.receiveShadow = false;
  // cornice where the walls meet the ceiling
  wall(root, W, 0.1, sk0(opts), [0, H - 0.05, -D / 2 + 0.01], 0); wall(root, W, 0.1, sk0(opts), [0, H - 0.05, D / 2 - 0.01], Math.PI);
  wall(root, D, 0.1, sk0(opts), [-W / 2 + 0.01, H - 0.05, 0], Math.PI / 2); wall(root, D, 0.1, sk0(opts), [W / 2 - 0.01, H - 0.05, 0], -Math.PI / 2);
  // skirting
  const sk = M(opts.trim || '#f2eee6');
  wall(root, W, 0.12, sk, [0, 0.06, -D / 2 + 0.01], 0); wall(root, W, 0.12, sk, [0, 0.06, D / 2 - 0.01], Math.PI);
  wall(root, D, 0.12, sk, [-W / 2 + 0.01, 0.06, 0], Math.PI / 2); wall(root, D, 0.12, sk, [W / 2 - 0.01, 0.06, 0], -Math.PI / 2);
  return wm;
}
// window: glass that glows with the outdoor light, plus frame
export function windowOn(root, pos, rotY, w = 1.6, h = 1.3, time = 'noon') {
  const g = group(root, pos); g.rotation.y = rotY;
  const sky = { morning: ['#bcd6f2', '#ffd9a8'], noon: ['#a9cdf5', '#e6f1fb'], sunset: ['#6f6cb8', '#ffb070'], night: ['#0e1430', '#2b3260'] }[time] || ['#a9cdf5', '#e6f1fb'];
  const t = canvasTex(64, 64, (c, W, H) => { const gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, sky[0]); gr.addColorStop(1, sky[1]); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(80,110,80,.55)'; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(i * 13, H - 4, 10, 0, Math.PI * 2); c.fill(); } });
  mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t }), g, [0, 0, 0.01], [0, 0, 0], [1, 1, 1], false);
  const fm = M('#f4f1ea'); for (const [x, y, ww, hh] of [[0, h / 2, w + 0.1, 0.06], [0, -h / 2, w + 0.16, 0.08], [-w / 2, 0, 0.06, h], [w / 2, 0, 0.06, h], [0, 0, 0.04, h]]) box(g, ww, hh, 0.06, fm, [x, y, 0.03]);
  // curtains
  const cm = M(time === 'night' ? '#5a4a7a' : '#d9c2a0', { roughness: 0.95 });
  for (const s of [-1, 1]) box(g, 0.32, h + 0.5, 0.05, cm, [s * (w / 2 + 0.22), 0.05, 0.08]);
}
export function frame(root, pos, rotY, w, h, colors, seed = 1) {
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
export function table(root, p, top = '#e9e1d3', h = 0.72, r = 0.32) {
  const g = group(root, [p[0], 0, p[2]]);
  cyl(g, r, r, 0.04, top, [0, h, 0], 28); cyl(g, 0.035, 0.035, h, '#2d2d31', [0, h / 2, 0]); cyl(g, 0.2, 0.22, 0.03, '#2d2d31', [0, 0.015, 0]);
  return g;
}
function mug(root, p, c = '#f4f1ea') { cyl(root, 0.045, 0.04, 0.1, c, p, 14); }
function person(root, x, z, yaw, col, seed, sit = false) { // static background extra
  const P = buildPed(root, col, '#2d2d33', ['#d8a582', '#c98e6a', '#e8bfa0', '#b77a58'][seed % 4], '#1a1410', 0.97);
  animPed(P, x, z, yaw, 0, 0); if (sit) P.root?.position && (P.root.position.y -= 0.35); return P;
}
function tree(root, x, z, s = 1, seed = 1) { return pohon(root, x, z, s * 0.85, seed % 4 === 3 ? 'pinus' : 'rindang', seed); }
function palm(root, x, z, s = 1, lean = 0.2) {
  const g = group(root, [x, 0, z]); g.scale.setScalar(s); g.rotation.z = lean;
  const tm = M('#9a7a52', { roughness: 0.9 });
  for (let i = 0; i < 8; i++) cyl(g, 0.13 - i * 0.006, 0.15 - i * 0.006, 0.55, tm, [Math.sin(i * 0.2) * 0.1 * i * 0.15, 0.28 + i * 0.52, 0], 10);
  const lm = M('#3f8a45', { roughness: 0.8, side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) { const f = group(g, [0.15, 4.3, 0]); f.rotation.set(0, i * 0.9, -0.6); mesh(new THREE.BoxGeometry(2.2, 0.03, 0.42), lm, f, [1.0, 0, 0]); }
}

// ---------------------------------------------------------------- sets
export const OUTDOOR = new Set(['taman', 'pantai', 'halte', 'pasar', 'stasiun', 'rooftop', 'sawah', 'lapangan', 'kemah', 'bengkel', 'spbu', 'rumahsakit', 'gang', 'ruko', 'jembatan', 'padepokan']);
export const SET_INFO = {
  taman: { sit: false }, pantai: { sit: false }, halte: { sit: false }, minimarket: { sit: false },
  bengkel: { sit: false }, spbu: { sit: false }, rumahsakit: { sit: false }, gang: { sit: false }, ruko: { sit: false }, jembatan: { sit: false }, padepokan: { sit: false },
  pasar: { sit: false }, stasiun: { sit: false }, rooftop: { sit: false }, sawah: { sit: false }, lapangan: { sit: false }, kemah: { sit: true },
  dapur: { sit: true }, perpustakaan: { sit: true }, klinik: { sit: true }, warung: { sit: true },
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
  } else if (kind === 'halte') {
    floor(root, 160, M('#8a8f96', { roughness: 1 }));
    const walk = mesh(new THREE.BoxGeometry(60, 0.12, 5), M('#d6d1c6', { map: tiles('#d6d1c6', '#cbc5b8', 4), roughness: 0.9 }), root, [0, 0.06, -0.5]); walk.material.map.repeat.set(15, 1.2);
    const road = mesh(new THREE.PlaneGeometry(60, 9), M('#3d3f44', { roughness: 0.95 }), root, [0, 0.01, 6.5], [-Math.PI / 2, 0, 0]); road.castShadow = false;
    for (let i = 0; i < 12; i++) box(root, 2, 0.01, 0.15, '#f2f2f2', [-25 + i * 5, 0.02, 6.5]);
    const sh = group(root, [-1.2, 0.12, -1.8]); for (const x of [-1.6, 1.6]) box(sh, 0.08, 2.4, 0.08, '#3a3d42', [x, 1.2, 0.6]); box(sh, 3.6, 0.08, 1.6, '#2f5d82', [0, 2.45, 0.2]); box(sh, 3.4, 2.0, 0.04, M('#cfe8f5', { transparent: true, opacity: 0.35, roughness: 0.05 }), [0, 1.2, -0.5]); box(sh, 2.6, 0.06, 0.45, '#8b5a3c', [0, 0.48, -0.2]); for (const x of [-1.1, 1.1]) box(sh, 0.06, 0.45, 0.4, '#3a3d42', [x, 0.24, -0.2]);
    const hs = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#2f5d82'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 34px sans-serif'; g.fillText('BUS', 32, 58); g.font = '20px sans-serif'; g.fillText('HALTE', 30, 95); });
    const pole = group(root, [1.8, 0.12, 1.4]); cyl(pole, 0.04, 0.04, 2.6, '#3a3d42', [0, 1.3, 0]); mesh(new THREE.PlaneGeometry(0.55, 0.55), new THREE.MeshStandardMaterial({ map: hs, side: THREE.DoubleSide }), pole, [0, 2.4, 0.03], [0, 0, 0], [1, 1, 1], false);
    const r = rng(12); for (let i = 0; i < 9; i++) { const w = 4 + r() * 4, h = 8 + r() * 16; box(root, w, h, 4, ['#d9c4a1', '#a9b8c9', '#e7d7c1', '#c9a98a', '#b5c4b1'][i % 5], [-22 + i * 5.4, h / 2, -7 - r() * 2]); }
    for (const x of [-6, 6]) tree(root, x, -2.4, 0.9, x > 0 ? 2 : 3);
    const bus = group(root, [0, 0, 5.2]); box(bus, 10, 2.6, 2.4, '#e9b44c', [0, 1.6, 0], [0, 0, 0], { round: true, roughness: 0.5 }); box(bus, 9, 0.8, 2.42, '#2b3440', [0, 2.1, 0], [0, 0, 0], { roughness: 0.15 }); for (const x of [-3.3, 3.3]) for (const z of [-1.2, 1.2]) cyl(bus, 0.45, 0.45, 0.3, '#1b1b1e', [x, 0.45, z]).rotation.x = Math.PI / 2;
    dyn.push((t) => { const u = (t % 26) / 26; bus.position.x = u < 0.35 ? -40 + u / 0.35 * 40 : u < 0.6 ? 0 : (u - 0.6) / 0.4 * 45; });
    const cars = [0, 1, 2].map(i => { const c = group(root, [0, 0, 8.2]); box(c, 3.8, 0.9, 1.7, ['#c0392b', '#2f5d82', '#e0d7c6'][i], [0, 0.6, 0], [0, 0, 0], { round: true, roughness: 0.4 }); box(c, 2, 0.6, 1.5, '#2b3440', [-0.2, 1.3, 0]); return c; });
    dyn.push((t) => cars.forEach((c, i) => { c.position.x = 30 - ((t * 7 + i * 20) % 60); }));
    person(root, 3.6, -1.0, Math.PI * 0.6, '#8a4f7d', 2);
  } else if (kind === 'pasar') {
    // a busy traditional market: stalls all round the actors, a covered hall and shophouses behind, tarps and bulbs overhead
    floor(root, 160, M('#a39a8a', { map: noiseTex('#a39a8a', ['#958c7d', '#b0a796', '#8c8476'], 2600, 14), roughness: 1 })).material.map.repeat.set(25, 25);
    const tarp = ['#e94b3c', '#3a8fd1', '#f2c94c', '#6b8f5a', '#e8577a', '#f08a3c', '#2e8b7a', '#7a3fb0'];
    const goods = [['#e94b3c', '#c0392b'], ['#f2c94c', '#e9b44c'], ['#7fb35a', '#4f8a43'], ['#f08a3c', '#d9822b'], ['#8a4f7d', '#6d3b63'], ['#f4f1ea', '#e0d7c6'], ['#b5371f', '#8c2a18'], ['#9bc53d', '#6a9a2a']];
    const signs = ['SAYUR SEGAR', 'BUAH', 'IKAN', 'BUMBU', 'TELUR', 'BERAS', 'KUE', 'AYAM', 'TAHU TEMPE', 'KELONTONG'];
    const pile = (g, x, y, z, cols, n, r, w = 0.5, d = 0.32) => { for (let k = 0; k < n; k++) { const lay = Math.floor(k / 9), u = (k % 9) / 9; const c = cols[k % cols.length], jn = jenisDariWarna(cols[0]); mesh(geoBuah(jn), matKulit(c, jn), g, [x + (u - 0.45) * w + (r() - 0.5) * 0.05, y + lay * 0.06 + r() * 0.02, z + ((k * 7) % 5 / 5 - 0.4) * d * (1 - lay * 0.3)], [0, 0, 0], [0.05 + r() * 0.02, 0.05, 0.05 + r() * 0.02]); } };
    const stall = (x, z, yaw, i) => {
      const g = group(root, [x, 0, z]); g.rotation.y = yaw; const r = rng(i + 40), tc = tarp[i % tarp.length];
      box(g, 2.4, 0.8, 1.1, '#8b5a3c', [0, 0.4, 0]); box(g, 2.5, 0.05, 1.2, '#a8784e', [0, 0.82, 0]);
      for (const [a, b] of [[-1.15, -0.55], [1.15, -0.55], [-1.15, 0.55], [1.15, 0.55]]) box(g, 0.06, 2.3, 0.06, '#5a3c28', [a, 1.15, b]);
      // a sagging tarp with a scalloped valance
      const tg = new THREE.PlaneGeometry(2.9, 1.8, 8, 4); tg.rotateX(-Math.PI / 2); const tp = tg.attributes.position; for (let k = 0; k < tp.count; k++) tp.setY(k, -Math.cos(tp.getX(k) / 1.45 * Math.PI / 2) * -0.06 - Math.abs(Math.sin(tp.getZ(k) * 2)) * 0.05 + tp.getZ(k) * 0.12); tg.computeVertexNormals();
      mesh(tg, M(tc, { roughness: 0.8, side: THREE.DoubleSide }), g, [0, 2.36, 0.1]);
      for (let k = 0; k < 7; k++) mesh(new THREE.CircleGeometry(0.21, 10, Math.PI, Math.PI), M(k % 2 ? '#f4f1ea' : tc, { side: THREE.DoubleSide }), g, [-1.26 + k * 0.42, 2.48, 1.0]);
      const sg = canvasTex(256, 48, (c, w, h) => { c.fillStyle = '#fbf6e9'; c.fillRect(0, 0, w, h); c.fillStyle = tc; c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.fillText(signs[i % signs.length], w / 2, 35); });
      mesh(new THREE.PlaneGeometry(1.4, 0.26), new THREE.MeshStandardMaterial({ map: sg, side: THREE.DoubleSide }), g, [0, 2.05, 0.56], [0, 0, 0], [1, 1, 1], false);
      const kind = i % 5;
      for (let c = 0; c < 4; c++) { box(g, 0.52, 0.12, 0.42, '#b88a5a', [-0.86 + c * 0.57, 0.9, 0.05]); pile(g, -0.86 + c * 0.57, 0.98, 0.05, goods[(i + c) % goods.length], kind === 3 ? 10 : 22, r, 0.42, 0.34); }
      if (kind === 0 || kind === 2) for (let k = 0; k < 5; k++) { const b = group(g, [-0.9 + k * 0.45, 1.9, 0.45]); for (let q = 0; q < 6; q++) mesh(new THREE.CapsuleGeometry(0.03, 0.16, 3, 6), M(kind ? '#f2d14a' : '#c0392b', { roughness: 0.6 }), b, [(q % 3 - 1) * 0.05, -0.12 - Math.floor(q / 3) * 0.1, (q % 2) * 0.04], [0.3, 0, (q % 3 - 1) * 0.3]); }
      for (let k = 0; k < 3; k++) { const kr = group(g, [-0.8 + k * 0.8, 0, 0.85]); cyl(kr, 0.24, 0.18, 0.3, '#c9a27a', [0, 0.15, 0], 14); pile(kr, 0, 0.32, 0, goods[(i + k + 3) % goods.length], 9, r, 0.3, 0.25); }
      box(g, 0.5, 0.45, 0.45, '#e9e1d3', [1.5, 0.23, -0.2]);
      mesh(new THREE.SphereGeometry(0.07, 8, 6), M('#fff3d0', { emissive: '#ffd890', emissiveIntensity: night ? 1.6 : 0.3 }), g, [0, 2.15, 0.2]);
      return g;
    };
    // the inner ring the actors stand in, then two long rows down the aisles
    [[-3.2, -3, 0.3], [0.2, -4.4, 0], [3.6, -3.2, -0.3], [-4.8, 0.8, 1.4], [5, 0.6, -1.4], [-3.4, 4.8, 2.8], [3.4, 5, -2.8]].forEach(([x, z, y], i) => stall(x, z, y, i));
    for (let i = 0; i < 7; i++) { stall(-7.5, -8 - i * 3.1, Math.PI / 2, i + 7); stall(7.5, -8 - i * 3.1, -Math.PI / 2, i + 14); stall(-7.5 - i * 3.1, 7.5, Math.PI, i + 21); stall(7.5 + i * 3.1, 7.5, Math.PI, i + 28); }
    for (let i = 0; i < 5; i++) { stall(-10 - i * 3.1, -1.5, Math.PI / 2 + 0.05, i + 35); stall(10 + i * 3.1, -1.5, -Math.PI / 2 - 0.05, i + 40); }
    // the market hall behind: long roof on columns, PASAR sign
    const hall = group(root, [0, 0, -32]);
    for (let i = 0; i < 9; i++) for (const zz of [-5, 5]) box(hall, 0.4, 5, 0.4, '#d9d2c2', [-16 + i * 4, 2.5, zz]);
    const rf = new THREE.CylinderGeometry(0.01, 1, 1, 4, 1); rf.rotateY(Math.PI / 4); mesh(rf, M('#8a3b2b', { roughness: 0.8 }), hall, [0, 6.4, 0], [0, 0, 0], [24, 3, 9]);
    box(hall, 34, 0.5, 11, '#e9e1d3', [0, 5.1, 0]);
    const ps = canvasTex(512, 96, (c, w, h) => { c.fillStyle = '#2f6b4f'; c.fillRect(0, 0, w, h); c.fillStyle = '#f7e9b0'; c.font = 'bold 58px sans-serif'; c.textAlign = 'center'; c.fillText('PASAR RAKYAT', w / 2, 70); });
    mesh(new THREE.PlaneGeometry(9, 1.6), new THREE.MeshStandardMaterial({ map: ps, emissive: '#ffffff', emissiveMap: ps, emissiveIntensity: night ? 0.6 : 0.1 }), hall, [0, 5.1, 5.6], [0, 0, 0], [1, 1, 1], false);
    for (let i = 0; i < 6; i++) stall(-12 + i * 4.8, -30.5, 0, i + 50);
    // shophouses all round the edge
    const shop = (x, z, yaw, i) => {
      const g = group(root, [x, 0, z]); g.rotation.y = yaw; const r = rng(i + 90), W = 5 + r() * 2, H = 7 + r() * 4;
      const wallC = ['#e8dcc0', '#d9c4a1', '#cfd8cf', '#e7c9b0', '#c9d3e0', '#efe4cf'][i % 6];
      const ft = canvasTex(128, 192, (c, w, h) => { c.fillStyle = wallC; c.fillRect(0, 0, w, h); for (let k = 0; k < 2; k++) { c.fillStyle = night ? '#ffd27a' : '#46566a'; c.fillRect(14 + k * 58, 30, 40, 46); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(14 + k * 58, 74, 40, 6); } c.fillStyle = 'rgba(0,0,0,.08)'; for (let k = 0; k < 30; k++) c.fillRect(r() * w, r() * h, 3, 3); c.fillStyle = night ? '#f2b85a' : '#5b4a3a'; c.fillRect(8, 120, w - 16, 72); c.fillStyle = '#7a7a7a'; for (let y = 122; y < 190; y += 6) c.fillRect(8, y, w - 16, 2); });
      box(g, W, H, 4, new THREE.MeshStandardMaterial({ map: ft, roughness: 0.9 }), [0, H / 2, 0]);
      box(g, W + 0.4, 0.15, 1.4, tarp[(i + 3) % tarp.length], [0, 3.1, 2.6], [-0.2, 0, 0]);
      const sn = canvasTex(256, 48, (c, w, h) => { c.fillStyle = ['#c0392b', '#1e5a8a', '#2e7a4a', '#7a3fb0'][i % 4]; c.fillRect(0, 0, w, h); c.fillStyle = '#fff'; c.font = 'bold 28px sans-serif'; c.textAlign = 'center'; c.fillText(['TOKO EMAS', 'GROSIR', 'TOKO KAIN', 'APOTEK', 'SEMBAKO', 'ELEKTRONIK'][i % 6], w / 2, 34); });
      mesh(new THREE.PlaneGeometry(W * 0.8, 0.75), new THREE.MeshStandardMaterial({ map: sn, emissive: '#ffffff', emissiveMap: sn, emissiveIntensity: night ? 0.5 : 0.05 }), g, [0, 4.0, 2.02], [0, 0, 0], [1, 1, 1], false);
    };
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2, R = 22 + (i % 3) * 2.5; if (Math.abs(Math.sin(a)) > 0.92 && Math.cos(a) > -0.2 && Math.sin(a) < 0) continue; shop(Math.cos(a) * R, Math.sin(a) * R, -a - Math.PI / 2, i); }
    // bunting and bulb strings over the aisles
    const bulbs = new THREE.MeshStandardMaterial({ color: '#fff1c8', emissive: '#ffcf70', emissiveIntensity: night ? 2.2 : 0.25 });
    for (const [x0, z0, x1, z1] of [[-6.5, -6, 6.5, -6], [-6.5, 6, 6.5, 6], [-6.5, -6, -6.5, 6], [6.5, -6, 6.5, 6], [-6.5, -14, 6.5, -14], [-6.5, -22, 6.5, -22]]) {
      for (let k = 0; k <= 16; k++) { const u = k / 16, sag = Math.sin(u * Math.PI) * 0.5; const p = [x0 + (x1 - x0) * u, 3.6 - sag, z0 + (z1 - z0) * u]; if (k % 2) mesh(new THREE.ConeGeometry(0.16, 0.3, 3), M(tarp[k % tarp.length], { side: THREE.DoubleSide }), root, [p[0], p[1] - 0.18, p[2]], [Math.PI, Math.atan2(x1 - x0, z1 - z0), 0], [1, 1, 0.1], false); else mesh(new THREE.SphereGeometry(0.06, 8, 6), bulbs, root, p, [0, 0, 0], [1, 1, 1], false); }
    }
    for (const [x, z] of [[-6.2, 2.5], [6.4, -4.5], [-9, -12], [9.5, -18]]) { const u = group(root, [x, 0, z]); cyl(u, 0.04, 0.04, 2.6, '#444', [0, 1.3, 0]); mesh(new THREE.ConeGeometry(1.6, 0.6, 10, 1, true), M(tarp[(x * 3 & 7 + 8) % 8], { side: THREE.DoubleSide, roughness: 0.8 }), u, [0, 2.7, 0]); }
    // sacks and crates on the ground
    const rr = rng(66); for (let i = 0; i < 26; i++) { const a = rr() * Math.PI * 2, R = 6 + rr() * 10, x = Math.cos(a) * R, z = Math.sin(a) * R; if (Math.abs(x) < 6.2 && z > -7 && z < 6) continue; if (i % 2) box(root, 0.5, 0.35, 0.4, '#b88a5a', [x, 0.18, z], [0, rr() * 3, 0]); else mesh(new THREE.SphereGeometry(0.3, 10, 8), M('#d8c9a0', { roughness: 1 }), root, [x, 0.25, z], [0, rr() * 3, 0], [1, 1.3, 0.8]); }
    if (night) for (let i = 0; i < 6; i++) { const L = new THREE.PointLight('#ffcf8a', 3, 10, 2); L.position.set(-5 + i * 2, 3, -3 + (i % 2) * 6); root.add(L); }
    [[-1.8, -1.9, 0.5, '#4f6d8f'], [2.2, -2.1, -0.6, '#c46a3c'], [-3.2, -2.3, 0, '#6b8f5a'], [3.6, -2.5, 0, '#8a4f7d'], [1.5, 3.6, 3, '#e5d8b8'], [-6.6, -9, 1.6, '#3a73c4'], [6.6, -12, -1.6, '#c0392b'], [-6.6, -15, 1.6, '#6b8f5a'], [6.6, -18, -1.6, '#e8577a'], [-2, -12, 0, '#7a5a3a'], [1.5, -16, 3, '#2e8b7a'], [-9, 6.8, 3.1, '#8a4f7d'], [9, 6.8, 3.1, '#c46a3c']].forEach(([x, z, y, c], i) => person(root, x, z, y, c, i));
    const walkers = [0, 1, 2, 3, 4].map(i => buildPed(root, ['#a93f3f', '#2f5d82', '#e9b44c', '#6b8f5a', '#7a3fb0'][i], ['#2d2d33', '#3a3a40', '#4a3a2a', '#20242c', '#5a4a3a'][i], ['#d8a582', '#c68e6a', '#e8b896', '#b07a58', '#d9a07a'][i], '#1a1410', 0.92 + (i % 3) * 0.04));
    // shoppers walking down the far aisle and across the front and back rows (never through the actors' ring)
    dyn.push((t) => walkers.forEach((w, i) => { if (i < 2) { const u = (t * 0.8 + i * 9) % 18, z = i ? -8 - u : -26 + u; animPed(w, i ? 1.3 : -1.3, z, i ? Math.PI : 0, u * 2.6, 1); } else { const u = (t * 0.85 + i * 9) % 32, dir = i === 3 ? -1 : 1, x = dir * (-16 + u); animPed(w, x, i === 2 ? 6.2 : i === 3 ? -6.6 : -11, dir * Math.PI / 2, u * 2.6, 1); } }));
  } else if (kind === 'stasiun') {
    floor(root, 160, M('#c9c4b8', { map: tiles('#c9c4b8', '#bdb7aa', 4), roughness: 0.8 })).material.map.repeat.set(30, 30);
    box(root, 60, 0.02, 0.35, '#f2c94c', [0, 0.01, 2.4]);
    const pit = mesh(new THREE.PlaneGeometry(60, 6), M('#5a5348', { roughness: 1 }), root, [0, 0.015, 5.6], [-Math.PI / 2, 0, 0]); pit.castShadow = false;
    for (const z of [4.8, 6.2]) box(root, 60, 0.06, 0.08, '#9a9a9f', [0, 0.05, z], [0, 0, 0], { metalness: 0.7, roughness: 0.3 });
    for (let i = 0; i < 40; i++) box(root, 0.22, 0.04, 1.8, '#6b4a32', [-30 + i * 1.5, 0.03, 5.5]);
    for (let i = 0; i < 6; i++) { box(root, 0.18, 3.4, 0.18, '#3a3d42', [-7.5 + i * 3, 1.7, 1.6]); box(root, 0.18, 3.4, 0.18, '#3a3d42', [-7.5 + i * 3, 1.7, -3.2]); }
    box(root, 18, 0.12, 5.6, '#2f5d82', [0, 3.45, -0.8]);
    const sign = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#1e3a5a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 30px sans-serif'; g.fillText('STASIUN KOTA', 22, 44); });
    mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshStandardMaterial({ map: sign, emissive: '#ffffff', emissiveMap: sign, emissiveIntensity: 0.25, side: THREE.DoubleSide }), root, [0, 2.9, 1.5], [0, 0, 0], [1, 1, 1], false);
    const ck = group(root, [3, 2.9, 1.5]); cyl(ck, 0.28, 0.28, 0.08, '#f4f1ea', [0, 0, 0], 24).rotation.x = Math.PI / 2; box(ck, 0.03, 0.18, 0.02, '#222', [0, 0.06, 0.05]);
    const bench = (x) => { box(root, 1.8, 0.06, 0.45, '#8b5a3c', [x, 0.45, -2.6]); box(root, 1.8, 0.4, 0.06, '#8b5a3c', [x, 0.72, -2.85]); for (const a of [-0.8, 0.8]) box(root, 0.06, 0.45, 0.4, '#333', [x + a, 0.22, -2.6]); };
    bench(-4); bench(4.2); person(root, -4, -2.4, 0, '#4f6d8f', 1); box(root, 0.5, 1.8, 0.5, '#c0392b', [6.5, 0.9, -2.4]);
    const r = rng(13); for (let i = 0; i < 10; i++) { const w = 4 + r() * 4, h = 8 + r() * 14; box(root, w, h, 4, ['#d9c4a1', '#a9b8c9', '#e7d7c1', '#c9a98a'][i % 4], [-24 + i * 5.2, h / 2, 14 + r() * 3]); }
    const train = group(root, [0, 0, 5.5]);
    for (let c = 0; c < 4; c++) { const car = group(train, [c * 7.4, 0, 0]); box(car, 7.2, 2.8, 2.6, '#e9e9ec', [0, 1.7, 0], [0, 0, 0], { round: true, roughness: 0.4 }); box(car, 7.22, 0.35, 2.62, '#c0392b', [0, 1.0, 0]); for (let w = 0; w < 5; w++) box(car, 0.9, 0.8, 2.64, '#2b3440', [-2.8 + w * 1.4, 2.1, 0]); }
    dyn.push((t) => { const u = (t % 30) / 30; train.position.x = u < 0.3 ? -60 + (1 - Math.pow(1 - u / 0.3, 2)) * 50 : u < 0.62 ? -10 : -10 + Math.pow((u - 0.62) / 0.38, 2) * 70; });
  } else if (kind === 'rooftop') {
    floor(root, 14, M('#8e8a82', { map: noiseTex('#8e8a82', ['#85817a', '#99958c'], 1200, 15), roughness: 1 })).material.map.repeat.set(3, 3);
    for (const [w, d, x, z] of [[14, 0.25, 0, -7], [14, 0.25, 0, 7], [0.25, 14, -7, 0], [0.25, 14, 7, 0]]) box(root, w, 1.0, d, '#b9b4aa', [x, 0.5, z]);
    box(root, 14, 60, 14, '#9a958c', [0, -30.01, 0]);
    const tank = group(root, [-4.5, 0, -4.5]); for (const [a, b] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) box(tank, 0.08, 1.4, 0.08, '#555', [a, 0.7, b]); cyl(tank, 0.9, 0.9, 1.6, '#3a8fd1', [0, 2.2, 0], 20);
    box(root, 1.2, 2.3, 1.2, '#b9b4aa', [4.8, 1.15, -4.8]); box(root, 0.8, 1.9, 0.04, '#6b4a32', [4.8, 0.95, -4.18]);
    for (const [x, z] of [[-5.8, 3.2], [-5.8, 5.2], [5.8, 4.8]]) plant(root, x, z, 1.1);
    const cols = ['#ffd24a', '#ffffff', '#ff8ad8', '#6fd0ff'];
    for (let i = 0; i < 18; i++) mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: cols[i % 4] }), root, [-6 + i * 0.7, 2.6 - Math.sin(i / 17 * Math.PI) * 0.4, 5.6], [0, 0, 0], [1, 1, 1], false);
    const r = rng(17); const win = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#20263a'; g.fillRect(0, 0, w, h); for (let y = 4; y < h; y += 10) for (let x = 4; x < w; x += 10) { g.fillStyle = Math.random() < (night ? 0.55 : 0.2) ? '#ffd98a' : '#3a4560'; g.fillRect(x, y, 6, 6); } });
    for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2, R = 30 + r() * 40, h = 20 + r() * 50, w = 6 + r() * 8; const t2 = win.clone(); t2.needsUpdate = true; t2.repeat.set(w / 6, h / 12); const m2 = M(night ? '#ffffff' : '#b8c2d0', { map: t2, emissive: night ? '#ffffff' : '#000000', emissiveMap: night ? t2 : null, emissiveIntensity: 0.6 }); box(root, w, h, w, m2, [Math.cos(a) * R, h / 2 - 40, Math.sin(a) * R]); }
    for (let i = 0; i < 2; i++) { const L = new THREE.PointLight('#ffd7a0', night ? 2.5 : 0.5, 10, 2); L.position.set(-3 + i * 6, 2.4, 4.5); root.add(L); }
  } else if (kind === 'sawah') {
    floor(root, 160, M('#6f9a3e', { map: noiseTex('#6f9a3e', ['#64903a', '#7aa648'], 2000, 16), roughness: 1 })).material.map.repeat.set(25, 25);
    const path = mesh(new THREE.PlaneGeometry(2.2, 80), M('#b89a6a', { roughness: 1 }), root, [0, 0.006, 0], [-Math.PI / 2, 0, 0.35]); path.castShadow = false;
    const rice = M('#8cc63f', { roughness: 0.9 }), water = M('#7fb3c9', { roughness: 0.15, metalness: 0.2 });
    for (const [x, z] of [[-6, -6], [6, -5], [-6.5, 5.5], [7, 6], [-14, -3], [14, 1], [-3, -14], [10, -14], [-11, 13], [3, 14]]) { mesh(new THREE.PlaneGeometry(6.5, 6.5), water, root, [x, 0.01, z], [-Math.PI / 2, 0, 0]).castShadow = false; for (let i = 0; i < 9; i++) box(root, 6.2, 0.28, 0.22, rice, [x, 0.14, z - 3 + i * 0.72]); }
    const hut = group(root, [4.2, 0, -2.2]); for (const [a, b] of [[-1, -0.8], [1, -0.8], [-1, 0.8], [1, 0.8]]) box(hut, 0.1, 1.9, 0.1, '#6b4a32', [a, 0.95, b]); box(hut, 2.2, 0.08, 1.8, '#a97c52', [0, 0.6, 0]); const roof = mesh(new THREE.ConeGeometry(1.8, 1.0, 4), M('#c9a24a', { roughness: 1 }), hut, [0, 2.4, 0], [0, Math.PI / 4, 0]);
    const sc = group(root, [-3.4, 0, -1.6]); box(sc, 0.06, 1.6, 0.06, '#6b4a32', [0, 0.8, 0]); box(sc, 1.0, 0.06, 0.06, '#6b4a32', [0, 1.3, 0]); box(sc, 0.5, 0.5, 0.2, '#c0392b', [0, 1.2, 0]); mesh(new THREE.SphereGeometry(0.16, 10, 8), M('#e9d8a6'), sc, [0, 1.65, 0]); mesh(new THREE.ConeGeometry(0.32, 0.2, 12), M('#c9a24a'), sc, [0, 1.85, 0]);
    for (let i = 0; i < 6; i++) { const a = i * 1.05, R = 45 + (i % 2) * 15; mesh(new THREE.ConeGeometry(14 + (i % 3) * 5, 18 + (i % 2) * 8, 6), M(['#5f7f8f', '#6f8f9a', '#7c9aa3'][i % 3], { roughness: 1 }), root, [Math.cos(a) * R, 8, Math.sin(a) * R - 20]); }
    for (const [x, z] of [[-8, 2], [8.5, 1.2], [-9, -9], [11, -8]]) palm(root, x, z, 1, 0.1);
    const ext = person(root, -6, -6, 0.8, '#e9d8a6', 2);
  } else if (kind === 'lapangan') {
    floor(root, 160, M('#5f9a45', { map: tiles('#5f9a45', '#6aa650', 8), roughness: 1 })).material.map.repeat.set(10, 10);
    const lm = M('#f4f4f2'); for (const [w, d, x, z] of [[30, 0.1, 0, -9], [30, 0.1, 0, 9], [0.1, 18, -15, 0], [0.1, 18, 15, 0], [0.1, 18, 0, 0]]) box(root, w, 0.01, d, lm, [x, 0.005, z]);
    mesh(new THREE.RingGeometry(2.9, 3.0, 40), lm, root, [0, 0.008, 0], [-Math.PI / 2, 0, 0]).castShadow = false;
    for (const x of [-14.6, 14.6]) { const gl = group(root, [x, 0, 0]); for (const z of [-1.8, 1.8]) box(gl, 0.1, 2.2, 0.1, '#f4f4f2', [0, 1.1, z]); box(gl, 0.1, 0.1, 3.7, '#f4f4f2', [0, 2.2, 0]); box(gl, 0.02, 2.1, 3.6, M('#ffffff', { transparent: true, opacity: 0.25 }), [Math.sign(x) * 0.6, 1.05, 0]); }
    const sch = group(root, [0, 0, -16]); box(sch, 30, 7, 4, '#f1e4c8', [0, 3.5, 0]); box(sch, 30.4, 0.5, 4.4, '#c0392b', [0, 7.2, 0]); for (let f = 0; f < 2; f++) for (let i = 0; i < 12; i++) box(sch, 1.2, 1.3, 0.05, '#6fa8d6', [-13 + i * 2.35, 1.8 + f * 3, 2.02]);
    const sn = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#1e3a5a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 28px sans-serif'; g.fillText('SMA NUSANTARA', 20, 42); }); mesh(new THREE.PlaneGeometry(5, 1.2), new THREE.MeshStandardMaterial({ map: sn }), sch, [0, 6.2, 2.05], [0, 0, 0], [1, 1, 1], false);
    const fp = group(root, [6, 0, -12]); cyl(fp, 0.05, 0.06, 7, '#cfcfd4', [0, 3.5, 0]); const flag = group(fp, [0, 6.6, 0]); box(flag, 1.4, 0.4, 0.02, '#e3262e', [0.72, 0.2, 0]); box(flag, 1.4, 0.4, 0.02, '#f4f4f2', [0.72, -0.2, 0]); dyn.push((t) => { flag.rotation.y = Math.sin(t * 2.3) * 0.15; });
    const bl = group(root, [-8, 0, 10.5]); for (let i = 0; i < 3; i++) box(bl, 10, 0.4, 0.8, '#9a9aa0', [0, 0.2 + i * 0.45, i * 0.8]);
    const ball = mesh(new THREE.IcosahedronGeometry(0.12, 1), M('#f4f1ea', { flatShading: true }), root, [0, 0.12, 0]); dyn.push((t) => { ball.position.set(-6 + Math.sin(t * 0.6) * 3, 0.12 + Math.abs(Math.sin(t * 2.4)) * 0.3, 4 + Math.cos(t * 0.6) * 2); });
    for (const [x, z, c] of [[-6.5, 3, '#3a8fd1'], [-4, 5.2, '#e94b3c']]) { const P = buildPed(root, c, '#2d2d33', '#c98e6a', '#1a1410', 0.9); dyn.push((t) => animPed(P, x + Math.sin(t * 0.6 + x) * 1.5, z + Math.cos(t * 0.6 + x) * 1.2, t * 0.6 + x, t * 8, 1)); }
  } else if (kind === 'kemah') {
    floor(root, 160, M('#4f6f3a', { map: noiseTex('#4f6f3a', ['#46633a', '#58793f', '#6b5a3c'], 2400, 18), roughness: 1 })).material.map.repeat.set(25, 25);
    const pine = (x, z, s) => { const g = group(root, [x, 0, z]); g.scale.setScalar(s); cyl(g, 0.15, 0.2, 1.4, '#5a3c28', [0, 0.7, 0], 8); for (let i = 0; i < 3; i++) mesh(new THREE.ConeGeometry(1.3 - i * 0.3, 1.6, 8), M(['#2f5d3a', '#356b41', '#3d7a4a'][i]), g, [0, 1.6 + i * 0.9, 0]); };
    const r = rng(19); for (let i = 0; i < 46; i++) { const a = r() * Math.PI * 2, R = 5.5 + r() * 18; pine(Math.cos(a) * R, Math.sin(a) * R, 0.9 + r() * 0.8); }
    const tent = group(root, [3.4, 0, -2.6]); tent.rotation.y = -0.5; const tm = M('#e9792b', { roughness: 0.8, side: THREE.DoubleSide }); mesh(new THREE.ConeGeometry(1.5, 1.7, 4, 1, true), tm, tent, [0, 0.85, 0], [0, Math.PI / 4, 0], [1, 1, 1.4]); box(tent, 0.5, 1.0, 0.02, '#3a2a20', [0, 0.5, 1.05]);
    const fire = group(root, [0.7, 0, -1.3]); for (let i = 0; i < 5; i++) box(fire, 0.08, 0.08, 0.6, '#5a3c28', [0, 0.06, 0], [0, i * 0.63, 0.15]); for (let i = 0; i < 8; i++) mesh(new THREE.SphereGeometry(0.1, 6, 4), M('#7d7a74'), fire, [Math.cos(i * 0.78) * 0.4, 0.06, Math.sin(i * 0.78) * 0.4]);
    const fl = []; const fm = new THREE.MeshBasicMaterial({ color: '#ffb347', transparent: true, opacity: 0.85 }); for (let i = 0; i < 6; i++) fl.push(mesh(new THREE.ConeGeometry(0.1, 0.4, 6), fm, fire, [Math.cos(i) * 0.08, 0.25, Math.sin(i) * 0.08], [0, 0, 0], [1, 1, 1], false));
    const fL = new THREE.PointLight('#ff9a3c', 4, 9, 2); fL.position.set(0, 0.6, 0); fire.add(fL);
    dyn.push((t) => { fl.forEach((f, i) => { f.scale.y = 1 + Math.sin(t * 13 + i * 2) * 0.35; f.position.y = 0.25 + Math.sin(t * 9 + i) * 0.03; }); fL.intensity = 3.5 + Math.sin(t * 17) * 0.6 + Math.sin(t * 7) * 0.4; });
    box(root, 0.5, 0.4, 0.35, '#2f5d82', [2.2, 0.2, -1.4]); cyl(root, 0.1, 0.1, 0.3, '#c0392b', [2.6, 0.15, -1.0], 10);
    if (seats.length) seats.forEach((p, i) => { const g = group(root, [p[0], 0, p[2]]); g.rotation.y = Math.atan2(seats[1 - i][0] - p[0], seats[1 - i][2] - p[2]) + Math.PI / 2; cyl(g, 0.2, 0.2, 1.1, '#6b4a32', [0, 0.2, 0], 12).rotation.z = Math.PI / 2; });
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
    } else if (kind === 'kantor') {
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
    } else if (kind === 'dapur') {
      room(root, W, D, H, M('#ffffff', { map: tiles('#f1ece2', '#d9d0c0', 6), roughness: 0.6 }), '#f6ead2');
      root.children[0].material.map.repeat.set(3, 3);
      windowOn(root, [0.2, 1.75, -4.48], 0, 1.4, 1.0, time);
      const cab = (x, z, yaw, w) => { const g = group(root, [x, 0, z]); g.rotation.y = yaw; box(g, w, 0.88, 0.62, '#6f8f6a', [0, 0.44, 0]); box(g, w + 0.04, 0.05, 0.66, '#efe9de', [0, 0.9, 0]); box(g, w, 0.7, 0.36, '#6f8f6a', [0, 1.95, -0.13]); for (let i = 0; i < Math.round(w / 0.6); i++) { box(g, 0.02, 0.5, 0.02, '#d9c9a0', [-w / 2 + 0.3 + i * 0.6, 0.6, 0.32]); } return g; };
      cab(0, -4.1, 0, 4.2); cab(-4.1, -1.6, Math.PI / 2, 2.6);
      box(root, 0.6, 0.02, 0.4, '#b8b8bd', [0.2, 0.93, -4.05], [0, 0, 0], { metalness: 0.7, roughness: 0.3 });
      box(root, 0.8, 1.9, 0.7, '#e9e9ec', [3.6, 0.95, -4.05], [0, 0, 0], { round: true, roughness: 0.4 }); box(root, 0.03, 0.4, 0.03, '#999', [3.25, 1.3, -3.68]);
      const stove = group(root, [-1.3, 0.93, -4.05]); for (const [x, z] of [[-0.18, -0.1], [0.18, -0.1], [-0.18, 0.12], [0.18, 0.12]]) cyl(stove, 0.08, 0.08, 0.02, '#222', [x, 0, z], 14);
      cyl(root, 0.16, 0.15, 0.16, '#c0392b', [-1.48, 1.03, -4.15], 18); cyl(root, 0.12, 0.12, 0.1, '#888', [-1.12, 1.0, -3.95], 16);
      for (let i = 0; i < 4; i++) cyl(root, 0.05, 0.05, 0.16, ['#e9b44c', '#c0392b', '#6b8f5a', '#f4f1ea'][i], [1.2 + i * 0.16, 1.0, -4.15], 10);
      for (let i = 0; i < 3; i++) buah(root, ['apel', 'jeruk', 'apel'][i], ['#c8281a', '#f08a1c', '#9ac03a'][i], [-3.95, 0.97, -0.9 - i * 0.14], 0.055);
      frame(root, [4.47, 1.8, 0], -Math.PI / 2, 0.8, 0.6, ['#f6efe2', '#e07a5f', '#81b29a'], 13); plant(root, 3.8, 3.6, 0.9);
      const clock = group(root, [-2.4, 2.4, -4.46]); cyl(clock, 0.22, 0.22, 0.04, '#f4f1ea', [0, 0, 0.02], 24).rotation.x = Math.PI / 2; box(clock, 0.02, 0.14, 0.01, '#222', [0, 0.05, 0.05]); box(clock, 0.1, 0.02, 0.01, '#222', [0.04, 0, 0.05]);
      const COL = '#a97c52';
      if (seats.length) { const m = [(seats[0][0] + seats[1][0]) / 2, 0, (seats[0][2] + seats[1][2]) / 2]; box(root, 0.8, 0.05, 0.8, '#c9a27a', [m[0] + 0.45, 0.72, m[2] - 0.3]); cyl(root, 0.05, 0.05, 0.7, '#6b4a32', [m[0] + 0.45, 0.36, m[2] - 0.3]); mug(root, [m[0] + 0.4, 0.79, m[2] - 0.2]); cyl(root, 0.14, 0.12, 0.03, '#f4f1ea', [m[0] + 0.6, 0.76, m[2] - 0.4], 18); if (seats.length) seats.forEach((p, i) => chair(root, p, Math.atan2(seats[1 - i][0] - p[0], seats[1 - i][2] - p[2]), COL)); }
      else { box(root, 1.6, 0.9, 0.8, '#6f8f6a', [1.6, 0.45, 1.6]); box(root, 1.66, 0.05, 0.86, '#efe9de', [1.6, 0.92, 1.6]); cyl(root, 0.14, 0.12, 0.03, '#f4f1ea', [1.4, 0.96, 1.6], 18); }
    } else if (kind === 'perpustakaan') {
      room(root, W, D, H, M('#ffffff', { map: planks('#8b6a4a', '#7d5e40'), roughness: 0.7 }), '#e9dfc9');
      root.children[0].material.map.repeat.set(4, 4);
      const shelf = (x, z, yaw, seed) => { const g = group(root, [x, 0, z]); g.rotation.y = yaw; box(g, 2.2, 2.6, 0.4, '#6b4a32', [0, 1.3, 0]); const r = rng(seed); for (let row = 0; row < 5; row++) { box(g, 2.1, 0.03, 0.36, '#5a3c28', [0, 0.25 + row * 0.5, 0.03]); let x0 = -1.0; while (x0 < 0.95) { const w = 0.05 + r() * 0.06, h = 0.28 + r() * 0.14; box(g, w, h, 0.26, ['#c0392b', '#2f5d82', '#e9b44c', '#6b8f5a', '#8a4f7d', '#d9c4a1', '#3e5a74'][Math.floor(r() * 7)], [x0 + w / 2, 0.27 + row * 0.5 + h / 2, 0.08]); x0 += w + 0.005; } } };
      shelf(-2.4, -4.2, 0, 1); shelf(0.2, -4.2, 0, 2); shelf(2.6, -4.2, 0, 3); shelf(4.2, -1.0, -Math.PI / 2, 4); shelf(4.2, 1.6, -Math.PI / 2, 5);
      windowOn(root, [-4.48, 1.8, 0], Math.PI / 2, 2.0, 1.5, time);
      const sign = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#2f5d82'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 30px sans-serif'; g.fillText('HARAP TENANG', 22, 44); });
      mesh(new THREE.PlaneGeometry(1.2, 0.3), new THREE.MeshStandardMaterial({ map: sign }), root, [4.46, 2.75, 1.6], [0, -Math.PI / 2, 0], [1, 1, 1], false);
      const desk = group(root, [2.6, 0, 3.4]); box(desk, 1.8, 1.0, 0.6, '#6b4a32', [0, 0.5, 0]); box(desk, 0.4, 0.3, 0.03, '#1c1c20', [-0.4, 1.18, 0]); person(root, 2.6, 3.9, Math.PI, '#6b8f5a', 2);
      box(root, 0.12, 0.04, 0.16, '#c0392b', [3.1, 1.02, 3.4]); lamp(root, -3.4, 3.6, time); plant(root, 3.8, -3.8, 1);
      const COL = '#6b4a32';
      if (seats.length) { const m = [(seats[0][0] + seats[1][0]) / 2, 0, (seats[0][2] + seats[1][2]) / 2]; table(root, [m[0] + 0.45, 0, m[2] - 0.28], '#c9a27a', 0.72, 0.36); for (let i = 0; i < 3; i++) box(root, 0.22, 0.05, 0.3, ['#2f5d82', '#c0392b', '#e9b44c'][i], [m[0] + 0.45, 0.77 + i * 0.05, m[2] - 0.28], [0, i * 0.3, 0]); if (seats.length) seats.forEach((p, i) => chair(root, p, Math.atan2(seats[1 - i][0] - p[0], seats[1 - i][2] - p[2]), COL)); }
      else { table(root, [1.4, 0, 0.6], '#c9a27a', 0.72, 0.4); box(root, 0.3, 0.06, 0.22, '#2f5d82', [1.4, 0.77, 0.6]); }
    } else if (kind === 'klinik') {
      room(root, W, D, H, M('#ffffff', { map: tiles('#eef2f4', '#dfe6ea', 6), roughness: 0.5 }), '#e6f0f2', { trim: '#7fb0b8' });
      root.children[0].material.map.repeat.set(3, 3);
      windowOn(root, [-1.8, 1.75, -4.48], 0, 1.6, 1.3, time);
      const bed = group(root, [2.6, 0, -2.6]); box(bed, 0.9, 0.06, 2.0, '#b8b8bd', [0, 0.6, 0], [0, 0, 0], { metalness: 0.5 }); box(bed, 0.86, 0.14, 1.96, '#ffffff', [0, 0.7, 0], [0, 0, 0], { round: true }); box(bed, 0.86, 0.08, 1.0, '#9fd3c7', [0, 0.79, 0.4]); box(bed, 0.5, 0.12, 0.3, '#ffffff', [0, 0.82, -0.8], [0, 0, 0], { round: true }); for (const [x, z] of [[-0.4, -0.9], [0.4, -0.9], [-0.4, 0.9], [0.4, 0.9]]) box(bed, 0.04, 0.6, 0.04, '#999', [x, 0.3, z]);
      const curtain = M('#9fd3c7', { roughness: 0.95, side: THREE.DoubleSide }); box(root, 0.03, 2.0, 2.4, curtain, [1.8, 1.2, -2.6]);
      const pole = group(root, [3.4, 0, -1.2]); cyl(pole, 0.02, 0.02, 1.9, '#bbb', [0, 0.95, 0]); box(pole, 0.15, 0.25, 0.04, '#e6f4ff', [0.08, 1.75, 0]); cyl(pole, 0.2, 0.22, 0.03, '#888', [0, 0.02, 0], 5);
      const cab = group(root, [-3.9, 0, -2.4]); cab.rotation.y = Math.PI / 2; box(cab, 1.6, 1.8, 0.5, '#f4f6f7', [0, 0.9, 0]); for (let i = 0; i < 3; i++) box(cab, 1.5, 0.02, 0.45, '#cfd8dc', [0, 0.4 + i * 0.5, 0.02]); for (let i = 0; i < 6; i++) cyl(cab, 0.05, 0.05, 0.14, ['#f4f1ea', '#e9b44c', '#c0392b'][i % 3], [-0.6 + i * 0.24, 0.5 + (i % 3) * 0.5, 0.1], 10);
      const poster = canvasTex(160, 220, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#c0392b'; g.fillRect(60, 30, 40, 110); g.fillRect(25, 65, 110, 40); g.fillStyle = '#2f5d82'; g.font = 'bold 18px sans-serif'; g.fillText('Jaga Sehat', 30, 185); });
      mesh(new THREE.PlaneGeometry(0.7, 0.95), new THREE.MeshStandardMaterial({ map: poster }), root, [0.6, 1.8, -4.46], [0, 0, 0], [1, 1, 1], false);
      box(root, 1.4, 0.05, 0.7, '#f3efe8', [-2.6, 0.74, 3.2]); box(root, 1.4, 0.72, 0.05, '#cfd8dc', [-2.6, 0.36, 3.5]); box(root, 0.4, 0.3, 0.03, '#1c1c20', [-2.6, 1.0, 3.4]); person(root, -2.6, 3.9, Math.PI, '#ffffff', 1);
      plant(root, 3.8, 3.8, 0.9);
      const COL = '#5aa6b0';
      if (seats.length) seats.forEach((p, i) => chair(root, p, Math.atan2(seats[1 - i][0] - p[0], seats[1 - i][2] - p[2]), COL));
      else { for (let i = 0; i < 3; i++) chair(root, [-3.9, 0, 0.6 + i * 0.6], Math.PI / 2, '#5aa6b0'); }
    } else if (kind === 'minimarket') {
      room(root, W, D, H, M('#ffffff', { map: tiles('#f4f4f2', '#e6e6e3', 5), roughness: 0.5 }), '#f7f7f5', { trim: '#c0392b' });
      root.children[0].material.map.repeat.set(3, 3);
      const rack = (x, z, yaw, seed) => { const g = group(root, [x, 0, z]); g.rotation.y = yaw; box(g, 2.4, 1.6, 0.5, '#e9e9ec', [0, 0.8, 0]); const r = rng(seed); for (let row = 0; row < 4; row++) { box(g, 2.4, 0.03, 0.56, '#cfd2d6', [0, 0.25 + row * 0.38, 0]); for (let i = 0; i < 9; i++) { const c = ['#c0392b', '#2f5d82', '#e9b44c', '#6b8f5a', '#e8577a', '#f4f1ea', '#8a4f7d'][Math.floor(r() * 7)]; if (r() < 0.5) box(g, 0.18, 0.24, 0.16, c, [-1.05 + i * 0.26, 0.4 + row * 0.38, 0.17]); else cyl(g, 0.06, 0.06, 0.22, c, [-1.05 + i * 0.26, 0.39 + row * 0.38, 0.17], 10); } } };
      rack(2.9, -1.5, -Math.PI / 2, 3); rack(2.9, 1.2, -Math.PI / 2, 1); rack(0.6, 3.6, Math.PI, 2);
      for (let i = 0; i < 3; i++) { const g = group(root, [-1.2 + i * 1.05, 0, -4.1]); box(g, 1.0, 2.0, 0.6, '#d8dde2', [0, 1.0, 0]); box(g, 0.94, 1.8, 0.02, M('#cfe8f5', { transparent: true, opacity: 0.45, roughness: 0.05 }), [0, 1.0, 0.31]); for (let k = 0; k < 4; k++) for (let j = 0; j < 4; j++) cyl(g, 0.05, 0.05, 0.22, ['#c0392b', '#2f5d82', '#6b8f5a', '#e9b44c'][(k + j + i) % 4], [-0.33 + j * 0.22, 0.35 + k * 0.42, 0.1], 10); }
      const k = group(root, [-2.6, 0, 3.0]); box(k, 1.8, 1.0, 0.7, '#c0392b', [0, 0.5, 0]); box(k, 1.84, 0.05, 0.74, '#f4f4f2', [0, 1.02, 0]); box(k, 0.35, 0.25, 0.3, '#2a2a2e', [0.4, 1.17, 0]); person(root, -2.6, 3.7, Math.PI, '#c0392b', 3);
      const sign = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#c0392b'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 34px sans-serif'; g.fillText('MINIMARKET 24', 12, 45); });
      mesh(new THREE.PlaneGeometry(1.8, 0.45), new THREE.MeshStandardMaterial({ map: sign, emissive: '#ffffff', emissiveMap: sign, emissiveIntensity: 0.3 }), root, [-2.6, 2.6, 4.46], [0, Math.PI, 0], [1, 1, 1], false);
      for (let i = 0; i < 2; i++) { const b = group(root, [1.9 + i * 0.5, 0, -3.6]); box(b, 0.45, 0.35, 0.6, M('#c0392b', { roughness: 0.6 }), [0, 0.6, 0]); for (const [x, z] of [[-0.18, -0.25], [0.18, -0.25], [-0.18, 0.25], [0.18, 0.25]]) box(b, 0.02, 0.4, 0.02, '#888', [x, 0.2, z]); }
      for (let i = 0; i < 3; i++) { const L = new THREE.PointLight('#ffffff', 1.5, 7, 2); L.position.set(-1 + i * 1.6, 3, 0); root.add(L); box(root, 1.2, 0.04, 0.2, M('#ffffff', { emissive: '#ffffff', emissiveIntensity: 1 }), [-1 + i * 1.6, 3.15, 0]); }
      person(root, 2.2, -0.2, Math.PI / 2, '#4f6d8f', 2);
    } else if (kind === 'warung') {
      room(root, W, D, H, M('#ffffff', { map: noiseTex('#b9b1a2', ['#a9a190', '#c7bfae'], 1600, 9), roughness: 0.95 }), '#e9d8a6', { trim: '#6b4a32' });
      root.children[0].material.map.repeat.set(5, 5);
      windowOn(root, [4.48, 1.7, 0], -Math.PI / 2, 2.8, 1.4, time);
      const etal = group(root, [0, 0, -3.9]); box(etal, 3.2, 0.9, 0.7, '#6b4a32', [0, 0.45, 0]); box(etal, 3.2, 0.7, 0.66, M('#dff0f7', { transparent: true, opacity: 0.4, roughness: 0.05 }), [0, 1.25, 0]);
      for (let i = 0; i < 8; i++) { cyl(etal, 0.16, 0.12, 0.05, '#f4f1ea', [-1.3 + i * 0.37, 1.0, 0], 16); mesh(new THREE.SphereGeometry(0.1, 10, 6), M(['#c0392b', '#e9b44c', '#6b8f5a', '#8b5a3c'][i % 4]), etal, [-1.3 + i * 0.37, 1.04, 0], [0, 0, 0], [1, 0.4, 1]); }
      const banner = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#e9b44c'; g.fillRect(0, 0, w, h); g.fillStyle = '#7a2a1a'; g.font = 'bold 30px sans-serif'; g.fillText('WARUNG BU SRI', 14, 44); });
      mesh(new THREE.PlaneGeometry(2.6, 0.6), new THREE.MeshStandardMaterial({ map: banner }), root, [0, 2.5, -4.46], [0, 0, 0], [1, 1, 1], false);
      person(root, 0.4, -4.3, 0, '#e8577a', 4);
      const bench = (x, z) => { box(root, 1.8, 0.05, 0.7, '#8b5a3c', [x, 0.74, z]); for (const [a, b] of [[-0.8, -0.3], [0.8, -0.3], [-0.8, 0.3], [0.8, 0.3]]) box(root, 0.05, 0.74, 0.05, '#5a3c28', [x + a, 0.37, z + b]); for (const d of [-0.6, 0.6]) box(root, 1.8, 0.05, 0.28, '#8b5a3c', [x, 0.44, z + d]); for (let i = 0; i < 2; i++) cyl(root, 0.12, 0.1, 0.04, '#f4f1ea', [x - 0.4 + i * 0.8, 0.79, z], 14); cyl(root, 0.04, 0.04, 0.14, '#c0392b', [x, 0.83, z], 8); };
      bench(-2.6, 2.6); bench(2.4, 3.0);
      const jar = (x) => cyl(root, 0.14, 0.14, 0.3, M('#f4e2b8', { transparent: true, opacity: 0.7 }), [x, 1.06, -3.6], 14); jar(-1.6); jar(1.6);
      const COL = '#8b5a3c';
      if (seats.length) { const m = [(seats[0][0] + seats[1][0]) / 2, 0, (seats[0][2] + seats[1][2]) / 2]; table(root, [m[0] + 0.45, 0, m[2] - 0.28], '#8b5a3c', 0.72, 0.36); cyl(root, 0.13, 0.1, 0.04, '#f4f1ea', [m[0] + 0.4, 0.77, m[2] - 0.22], 14); mesh(new THREE.SphereGeometry(0.09, 10, 6), M('#e9b44c'), root, [m[0] + 0.4, 0.8, m[2] - 0.22], [0, 0, 0], [1, 0.4, 1]); mug(root, [m[0] + 0.6, 0.79, m[2] - 0.38], '#e9d8a6'); if (seats.length) seats.forEach((p, i) => chair(root, p, Math.atan2(seats[1 - i][0] - p[0], seats[1 - i][2] - p[2]), COL)); }
    }
    // soft interior fill
    const amb = new THREE.PointLight(night ? '#ffd2a0' : '#fff1de', night ? 3.5 : 2.2, 14, 1.6); amb.position.set(0, 2.9, 0); root.add(amb);
  }
  // more furniture and life in the earlier sets
  if (kind === 'rumah') { const dt = group(root, [2.6, 0, 3.2]); box(dt, 1.4, 0.05, 0.8, '#8b6a4a', [0, 0.74, 0]); for (const [x, z] of [[-0.6, -0.3], [0.6, -0.3], [-0.6, 0.3], [0.6, 0.3]]) box(dt, 0.05, 0.74, 0.05, '#5a3c28', [x, 0.37, z]); chair(root, [2.2, 0, 3.8], Math.PI, '#8b6a4a'); chair(root, [3.0, 0, 3.8], Math.PI, '#8b6a4a'); mangkukBuah(root, [2.6, 0.765, 3.2], 0.17, 3); const ck = group(root, [0.8, 2.45, -4.46]); const f = cyl(ck, 0.2, 0.2, 0.04, '#f4f1ea', [0, 0, 0.02], 24); f.rotation.x = Math.PI / 2; box(ck, 0.02, 0.13, 0.01, '#222', [0, 0.05, 0.05]); PROPS.kucing(root, -3.2, 2.2, 0.8, dyn); PROPS.sandal(root, -1.8, 2.8, 0.4); }
  if (kind === 'kamar') { PROPS.gitar(root, 3.9, -0.6, -1.4); for (let i = 0; i < 4; i++) box(root, 0.3, 0.05, 0.22, ['#2f5d82', '#c0392b', '#e9b44c', '#6b8f5a'][i], [3.1, 0.79 + i * 0.05, -3.2], [0, i * 0.2, 0]); PROPS.sandal(root, -2.2, -1.4, 0.2); PROPS.bola(root, 2.6, 2.6, 0); const sh = group(root, [-4.3, 1.5, 2.2]); sh.rotation.y = Math.PI / 2; box(sh, 1.2, 0.04, 0.25, '#6b4a32', [0, 0, 0]); for (let i = 0; i < 6; i++) box(sh, 0.06, 0.24, 0.18, ['#c0392b', '#2f5d82', '#e9b44c'][i % 3], [-0.45 + i * 0.12, 0.14, 0]); }
  if (kind === 'kafe') { const d = group(root, [-0.3, 0, -3.6]); box(d, 0.9, 0.9, 0.5, '#5b3b28', [0, 0.45, 0]); box(d, 0.86, 0.4, 0.46, M('#dff0f7', { transparent: true, opacity: 0.12, depthWrite: false }), [0, 1.1, 0]); for (let i = 0; i < 4; i++) { if (i % 2) cupcake(d, [-0.3 + i * 0.2, 0.92, 0], 1.3, ['#ffc8d8', '#6a3a20'][(i >> 1) % 2]); else croissant(d, [-0.3 + i * 0.2, 0.92, 0], i); } person(root, 3.75, 2.6, -Math.PI / 2, '#8a4f7d', 1); person(root, -3.35, 3.2, Math.PI / 2, '#6b8f5a', 3); PROPS.laptop(root, 3.2, 2.6, 0, true); }
  if (kind === 'kelas') { const gl = group(root, [-2.4, 0.75, -3.4]); cyl(gl, 0.08, 0.1, 0.04, '#6b4a32', [0, 0.02, 0]); mesh(new THREE.SphereGeometry(0.18, 16, 12), M('#3a8fd1'), gl, [0, 0.24, 0]); const ck = group(root, [2.8, 2.6, -4.46]); const f = cyl(ck, 0.2, 0.2, 0.04, '#f4f1ea', [0, 0, 0.02], 24); f.rotation.x = Math.PI / 2; box(ck, 0.02, 0.13, 0.01, '#222', [0, 0.05, 0.05]); for (const [x, z] of [[-3, -1.2], [3, 1.0]]) for (let i = 0; i < 2; i++) box(root, 0.28, 0.04, 0.2, ['#2f5d82', '#e9b44c'][i], [x - 0.2 + i * 0.35, 0.76, z]); person(root, 3, 1.5, Math.PI, '#4f6d8f', 2); }
  if (kind === 'kantor') { box(root, 0.5, 0.35, 0.45, '#e9e9ec', [-3.9, 1.27, -3.6]); const dsp = group(root, [3.9, 0, 3.0]); box(dsp, 0.35, 1.0, 0.35, '#e9e9ec', [0, 0.5, 0]); cyl(dsp, 0.14, 0.14, 0.45, M('#9fd3f0', { transparent: true, opacity: 0.6 }), [0, 1.22, 0], 16); person(root, -3.7, 2.6, Math.PI / 2, '#8a4f7d', 3); }
  if (kind === 'taman') { const sw = group(root, [-6, 0, 4.5]); for (const x of [-1, 1]) { box(sw, 0.08, 2.4, 0.08, '#c0392b', [x, 1.2, -0.6], [0.25, 0, 0]); box(sw, 0.08, 2.4, 0.08, '#c0392b', [x, 1.2, 0.6], [-0.25, 0, 0]); } box(sw, 2.2, 0.08, 0.08, '#c0392b', [0, 2.35, 0]); const seat = group(sw, [0, 2.3, 0]); box(seat, 0.01, 1.8, 0.01, '#555', [-0.25, -0.9, 0]); box(seat, 0.01, 1.8, 0.01, '#555', [0.25, -0.9, 0]); box(seat, 0.6, 0.05, 0.25, '#2f5d82', [0, -1.8, 0]); dyn.push((t) => { seat.rotation.x = Math.sin(t * 1.6) * 0.35; }); PROPS.sepeda(root, 3.2, -1.2, 1.1); PROPS.anjing(root, 5.4, 1.2, -2.2, dyn); const kite = mesh(new THREE.PlaneGeometry(0.9, 0.9), M('#e94b3c', { side: THREE.DoubleSide }), root, [8, 9, -12], [0, 0, Math.PI / 4]); dyn.push((t) => { kite.position.y = 9 + Math.sin(t * 0.8) * 0.6; kite.rotation.x = Math.sin(t * 1.3) * 0.2; }); }
  if (kind === 'pantai') { const sc = group(root, [-1.8, 0, 3.2]); for (let i = 0; i < 3; i++) cyl(sc, 0.35 - i * 0.1, 0.4 - i * 0.1, 0.22, '#e2c993', [0, 0.11 + i * 0.22, 0], 4); box(root, 0.5, 0.06, 2.0, '#2f9fd1', [5.6, 0.9, 0.4], [0, 0.3, 1.3], { round: true }); const boat = group(root, [-12, 0, 22]); box(boat, 3, 0.6, 1.2, '#c0392b', [0, 0.4, 0], [0, 0, 0], { round: true }); cyl(boat, 0.04, 0.04, 3, '#eee', [0, 1.8, 0]); mesh(new THREE.PlaneGeometry(1.2, 2), M('#f4f1ea', { side: THREE.DoubleSide }), boat, [0.6, 2, 0]); dyn.push((t) => { boat.position.y = Math.sin(t * 1.1) * 0.12; boat.rotation.z = Math.sin(t * 0.9) * 0.05; }); for (let i = 0; i < 5; i++) mesh(new THREE.ConeGeometry(0.08, 0.06, 5), M(['#f4d1c4', '#e8577a', '#f2c94c'][i % 3]), root, [-3 + i * 1.3, 0.03, 4.6 - (i % 2)]); }
  // ---------- detailed buildings for the newer outdoor places ----------
  // a building with framed windows, sills, AC units, balconies, a parapet, a door, an optional awning and a sign
  const signTex = (text, bg, fg, w = 512, h = 128) => canvasTex(w, h, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 6; g.strokeRect(6, 6, W - 12, H - 12); g.fillStyle = fg; g.font = `bold ${Math.round(H * 0.46)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2 + 3); });
  const sign = (p, text, bg, fg, w, h, pos, rotY = 0) => { const m = mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: signTex(text, bg, fg), roughness: 0.6, emissive: night ? '#ffffff' : '#000000', emissiveIntensity: night ? 0.25 : 0, emissiveMap: signTex(text, bg, fg) }), p, pos, [0, rotY, 0]); m.castShadow = false; return m; };
  const building = (x, z, yaw, o) => {
    const g = group(root, [x, 0, z]); g.rotation.y = yaw;
    const W = o.w || 6, D = o.d || 5, F = o.floors || 2, FH = o.fh || 3.1, H = F * FH;
    box(g, W, H, D, o.color || '#e9dcc4', [0, H / 2, 0]);
    box(g, W + 0.25, 0.35, D + 0.25, o.trim || '#b9a98c', [0, H + 0.17, 0]);                       // parapet
    box(g, W + 0.1, 0.18, D + 0.1, o.trim || '#b9a98c', [0, FH, 0]);                                // floor band
    const glass = M(night ? '#ffd890' : '#7fa9c9', { roughness: 0.15, metalness: 0.3, emissive: night ? '#ffcf7a' : '#000', emissiveIntensity: night ? 0.6 : 0 });
    const nW = Math.max(1, Math.floor(W / 2.1));
    for (let f = o.shop ? 1 : 0; f < F; f++) for (let i = 0; i < nW; i++) {
      const wx = -W / 2 + (i + 0.5) * W / nW, wy = f * FH + 1.7;
      box(g, 1.1, 1.3, 0.06, o.frame || '#f4f1ea', [wx, wy, D / 2 + 0.02]); box(g, 0.94, 1.14, 0.05, glass, [wx, wy, D / 2 + 0.05]);
      box(g, 0.06, 1.14, 0.06, o.frame || '#f4f1ea', [wx, wy, D / 2 + 0.07]);
      box(g, 1.25, 0.08, 0.2, o.trim || '#b9a98c', [wx, wy - 0.7, D / 2 + 0.1]);                      // sill
      if ((i + f) % 3 === 1) { const ac = group(g, [wx + 0.85, wy - 0.25, D / 2 + 0.22]); box(ac, 0.7, 0.45, 0.3, '#e9e9ec', [0, 0, 0], [0, 0, 0], { round: true }); cyl(ac, 0.15, 0.15, 0.02, '#b9bcc4', [0.12, 0, 0.16]).rotation.x = Math.PI / 2; }
      if (o.balcony && f > 0 && i % 2 === 0) { box(g, 1.8, 0.1, 0.8, o.trim || '#b9a98c', [wx, f * FH + 0.05, D / 2 + 0.4]); for (let k = 0; k < 9; k++) box(g, 0.03, 0.8, 0.03, '#3a3a40', [wx - 0.85 + k * 0.21, f * FH + 0.45, D / 2 + 0.78]); box(g, 1.8, 0.05, 0.05, '#3a3a40', [wx, f * FH + 0.86, D / 2 + 0.78]); }
    }
    if (o.shop) {                                                                                    // open shop front with a rolling door
      box(g, W * 0.86, 2.5, 0.05, M(night ? '#ffe3a8' : '#3a3f47', { emissive: night ? '#ffcf7a' : '#000', emissiveIntensity: night ? 0.5 : 0 }), [0, 1.3, D / 2 + 0.03]);
      for (let k = 0; k < 10; k++) box(g, W * 0.86, 0.03, 0.04, '#9aa0a8', [0, 2.62 + k * 0.035, D / 2 + 0.06]);
    } else { box(g, 1.1, 2.1, 0.08, o.door || '#6b4a32', [o.doorX ?? 0, 1.05, D / 2 + 0.04]); cyl(g, 0.04, 0.04, 0.1, '#d8c27a', [(o.doorX ?? 0) + 0.38, 1.05, D / 2 + 0.1]).rotation.x = Math.PI / 2; }
    if (o.awning) { const aw = mesh(new THREE.BoxGeometry(W * 0.9, 0.06, 1.3), M(o.awning), g, [0, 2.95, D / 2 + 0.6], [0.22, 0, 0]); for (let k = 0; k < 8; k++) box(g, W * 0.9 / 8 - 0.02, 0.2, 0.02, k % 2 ? o.awning : '#f4f1ea', [-W * 0.45 + (k + 0.5) * W * 0.9 / 8, 2.72, D / 2 + 1.24]); }
    if (o.sign) sign(g, o.sign, o.signBg || '#1e3a5a', o.signFg || '#ffffff', Math.min(W * 0.8, 5), 0.9, [0, o.shop ? 3.35 : H - 0.55, D / 2 + 0.08]);
    cyl(g, 0.05, 0.05, H, '#9aa0a8', [W / 2 - 0.15, H / 2, D / 2 + 0.08], 8);                          // drain pipe
    return g;
  };
  const motorAt = (x, z, yaw) => PROPS.motor(root, x, z, yaw);
  const wires = (x0, x1, z, h = 6.2) => { for (let k = 0; k < 3; k++) { const c = new THREE.CatmullRomCurve3([V3(x0, h + k * 0.15, z), V3((x0 + x1) / 2, h - 0.6 + k * 0.15, z), V3(x1, h + k * 0.15, z)]); mesh(new THREE.TubeGeometry(c, 16, 0.012, 4), M('#1b1b1e'), root, [0, 0, 0], [0, 0, 0], [1, 1, 1], false); } };
  const pole = (x, z) => { cyl(root, 0.1, 0.12, 7, '#8a8f96', [x, 3.5, z], 10); box(root, 1.0, 0.08, 0.08, '#8a8f96', [x, 6.6, z]); };
  const asphalt = (w, d, x = 0, z = 0) => { const m = mesh(new THREE.PlaneGeometry(w, d), M('#4a4d53', { map: noiseTex('#4a4d53', ['#43464c', '#52555b'], 900, 12), roughness: 0.95 }), root, [x, 0.004, z], [-Math.PI / 2, 0, 0]); m.castShadow = false; return m; };
  if (kind === 'bengkel') {
    floor(root, 160, M('#bdb6aa', { map: noiseTex('#bdb6aa', ['#b1aa9e', '#c8c1b5', '#a59d90'], 2200, 21), roughness: 1 })).material.map.repeat.set(24, 24);
    asphalt(160, 7, 0, 8.5);
    const b = building(0, -6.2, 0, { w: 9, d: 5, floors: 2, color: '#f0e2c2', trim: '#3a5f8f', shop: true, sign: 'BENGKEL MOTOR', signBg: '#c0392b' });
    // inside the open front: a lift with a motorbike, tool board, tyres, oil drums, compressor
    box(root, 1.6, 0.35, 0.7, '#c0392b', [-2.2, 0.18, -3.4]); motorAt(-2.2, -3.4, Math.PI / 2);
    const tb = group(root, [1.6, 0, -3.62]); box(tb, 2.4, 1.3, 0.05, '#e9e1d3', [0, 1.6, 0]); for (let k = 0; k < 9; k++) box(tb, 0.05, 0.3 + (k % 3) * 0.08, 0.03, ['#c0392b', '#3a8fd1', '#2a2a2e'][k % 3], [-1.0 + k * 0.25, 1.65, 0.05]);
    for (let k = 0; k < 4; k++) mesh(new THREE.TorusGeometry(0.3, 0.11, 8, 18), M('#1b1b1e', { roughness: 0.9 }), root, [3.6, 0.11 + k * 0.22, -2.6], [Math.PI / 2, 0, 0]);
    for (const [x, c] of [[-4.0, '#2f6a3a'], [-3.4, '#e9b44c']]) cyl(root, 0.3, 0.3, 0.9, c, [x, 0.45, -2.4], 16);
    const comp = group(root, [3.0, 0, -1.6]); cyl(comp, 0.3, 0.3, 0.8, '#c0392b', [0, 0.4, 0], 14).rotation.z = Math.PI / 2; box(comp, 0.5, 0.35, 0.4, '#2a2a2e', [0, 0.95, 0]);
    sign(root, 'TAMBAL BAN', '#f2c94c', '#1b1b1e', 1.4, 0.6, [-4.6, 1.3, -0.8], 0.4); cyl(root, 0.04, 0.04, 1.0, '#555', [-4.6, 0.5, -0.82]);
    building(-11, -6, 0.1, { w: 7, d: 5, floors: 2, color: '#d9e6ef', trim: '#8aa0b2', balcony: true, awning: '#2f9fd1' });
    building(11, -6, -0.1, { w: 7, d: 5, floors: 3, color: '#f2d7c4', trim: '#b98a6a', shop: true, sign: 'TOKO SPAREPART', signBg: '#1e3a5a' });
    pole(-6.5, 4.8); pole(6.5, 4.8); wires(-6.5, 6.5, 4.8);
    motorAt(5.4, 2.2, 0.4); motorAt(6.3, 2.4, 0.3);
    const rider = buildPed(root, '#3a8fd1', '#2d2d33', '#c98e6a', '#1a1410', 0.95); dyn.push((t) => animPed(rider, -18 + ((t * 2.2) % 36), 10.5, Math.PI / 2, t * 9, 1));
  } else if (kind === 'spbu') {
    floor(root, 160, M('#c9c6bf', { map: tiles('#c9c6bf', '#bfbcb4', 6), roughness: 0.95 })).material.map.repeat.set(20, 20);
    asphalt(160, 8, 0, 11);
    // canopy on four pillars, three pump islands, price board, small shop
    const cp = group(root, [0, 0, -3.8]); box(cp, 14, 0.7, 7, '#f4f4f2', [0, 5.4, 0]); box(cp, 14.1, 0.35, 7.1, '#2f8f4e', [0, 5.0, 0]);
    for (const x of [-5, 5]) for (const z of [-2.4, 2.4]) box(cp, 0.5, 5, 0.5, '#e9e9ec', [x, 2.5, z]);
    for (let k = 0; k < 12; k++) mesh(new THREE.PlaneGeometry(0.8, 0.8), new THREE.MeshBasicMaterial({ color: '#fff8e0' }), cp, [-5 + (k % 4) * 3.3, 5.04, -2 + Math.floor(k / 4) * 2], [Math.PI / 2, 0, 0]);
    const pump = (x) => { const g = group(cp, [x, 0, 0]); box(g, 2.4, 0.2, 1.0, '#9aa0a8', [0, 0.1, 0]); box(g, 0.8, 1.7, 0.5, '#f4f4f2', [0, 1.05, 0], [0, 0, 0], { round: true }); box(g, 0.8, 0.35, 0.52, '#2f8f4e', [0, 1.75, 0]); box(g, 0.5, 0.3, 0.02, '#1b1b1e', [0, 1.3, 0.27]); cyl(g, 0.03, 0.03, 0.7, '#1b1b1e', [0.45, 1.0, 0.1]); };
    pump(-3.3); pump(0); pump(3.3);
    sign(root, 'SPBU 24 JAM', '#2f8f4e', '#ffffff', 3.2, 1.0, [-8.5, 6.2, 1.0], 0.2); box(root, 0.3, 5.5, 0.3, '#e9e9ec', [-8.5, 2.75, 0.85]);
    const pb = canvasTex(256, 320, (g, W, H) => { g.fillStyle = '#1b1b1e'; g.fillRect(0, 0, W, H); g.font = 'bold 30px sans-serif'; [['BENSIN', '#f2c94c'], ['SOLAR', '#7fd0ff'], ['PREMIUM', '#9fe08a']].forEach(([n, c], i) => { g.fillStyle = c; g.fillText(n, 16, 70 + i * 90); g.fillStyle = '#ff5a4a'; g.fillText('10.000', 140, 70 + i * 90); }); });
    mesh(new THREE.PlaneGeometry(1.4, 1.8), new THREE.MeshStandardMaterial({ map: pb, emissive: '#ffffff', emissiveMap: pb, emissiveIntensity: 0.4 }), root, [-8.5, 3.6, 1.01]);
    building(9, -9, -0.2, { w: 6, d: 4, floors: 1, color: '#f4f4f2', trim: '#2f8f4e', shop: true, sign: 'MINIMARKET' });
    car(root, -3.3, -2.4, Math.PI / 2, '#c0392b'); car(root, 3.3, -5.4, -Math.PI / 2, '#3a8fd1');
    motorAt(0.6, -2.0, Math.PI / 2);
    const att = buildPed(root, '#d93b30', '#2d2d33', '#c98e6a', '#1a1410', 0.95); dyn.push((t) => animPed(att, -1.8 + Math.sin(t * 0.4) * 1.2, -2.6, Math.sin(t * 0.4) > 0 ? Math.PI / 2 : -Math.PI / 2, t * 6, Math.abs(Math.cos(t * 0.4))));
    for (const x of [-14, 14]) tree(root, x, -2, 1.3, x > 0 ? 3 : 4);
  } else if (kind === 'rumahsakit') {
    floor(root, 160, M('#d8d4cc', { map: tiles('#d8d4cc', '#cdc9c1', 6), roughness: 0.95 })).material.map.repeat.set(20, 20);
    asphalt(10, 160, 9, 0);
    const rs = building(0, -10, 0, { w: 18, d: 6, floors: 4, color: '#f4f6f4', trim: '#3f9d7a', frame: '#dfe7e3', sign: 'RUMAH SAKIT UMUM', signBg: '#3f9d7a' });
    // emergency entrance with canopy, green cross, sliding glass doors, ramp, benches, ambulance, flag pole
    const ig = group(root, [-4.5, 0, -6.2]); box(ig, 5, 0.3, 3.6, '#f4f6f4', [0, 3.2, 0]); for (const x of [-2.2, 2.2]) box(ig, 0.25, 3.2, 0.25, '#dfe7e3', [x, 1.6, 1.6]);
    sign(ig, 'IGD 24 JAM', '#c0392b', '#ffffff', 2.6, 0.6, [0, 3.65, 1.82]);
    box(ig, 2.2, 2.4, 0.05, M('#a9d3e6', { transparent: true, opacity: 0.6, roughness: 0.1 }), [0, 1.2, -1.75]);
    const gc = group(root, [6, 9.4, -6.9]); box(gc, 1.4, 0.45, 0.1, '#2fbf71', [0, 0, 0]); box(gc, 0.45, 1.4, 0.1, '#2fbf71', [0, 0, 0]);
    box(root, 5, 0.08, 2.0, '#bcb8b0', [-4.5, 0.04, -3.6], [-0.03, 0, 0]);
    PROPS.ambulans(root, 3.2, -3.4, Math.PI / 2.4, dyn);
    const bench = (x, z, yaw) => { const g = group(root, [x, 0, z]); g.rotation.y = yaw; box(g, 1.6, 0.06, 0.45, '#3f9d7a', [0, 0.45, 0]); box(g, 1.6, 0.4, 0.06, '#3f9d7a', [0, 0.72, -0.2]); for (const xx of [-0.7, 0.7]) box(g, 0.06, 0.45, 0.4, '#333', [xx, 0.22, 0]); };
    bench(-8.5, -3.5, 0.3); bench(-10.6, -2.8, 0.5);
    for (const [x, z] of [[-12, 2], [12.5, -2], [-6, 6], [5, 7]]) tree(root, x, z, 1.2, Math.abs(x));
    person(root, -8.6, -3.5, 0.3, '#7a9fc9', 11, true); person(root, -2.4, -4.4, 2.4, '#f4f4f2', 12);
    const nurse = buildPed(root, '#9fd3c7', '#9fd3c7', '#c98e6a', '#1a1410', 0.92); dyn.push((t) => { const u = (t * 0.25) % 2, x = u < 1 ? -9 + u * 9 : 0 - (u - 1) * 9; animPed(nurse, x, -5.2, u < 1 ? Math.PI / 2 : -Math.PI / 2, t * 7, 1); });
  } else if (kind === 'gang') {
    floor(root, 160, M('#a9a59c', { map: noiseTex('#a9a59c', ['#9d998f', '#b4b0a7', '#8f8b82'], 2600, 31), roughness: 1 })).material.map.repeat.set(30, 30);
    const gutter = (x) => box(root, 0.35, 0.05, 60, '#6f6b63', [x, 0.02, 0]);
    gutter(-2.7); gutter(2.7);
    // row houses on both sides of a narrow alley (alley runs along z), fences, pots, clothesline, parked motorbikes
    const cols = ['#f2d7c4', '#d9e6ef', '#e8e2b0', '#cfe3c8', '#f0c9c9', '#e9dcc4'];
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) {
      const z = -15 + i * 6;
      building(s * 6.2, z, s > 0 ? -Math.PI / 2 : Math.PI / 2, { w: 5.4, d: 6, floors: (i + (s > 0 ? 1 : 0)) % 3 === 0 ? 2 : 1, fh: 3.0, color: cols[(i * 2 + (s > 0 ? 1 : 0)) % cols.length], trim: '#8a7a64', door: ['#3f7a5a', '#8b5a3c', '#3a5f8f'][i % 3], doorX: 1.2 });
      const fz = group(root, [s * 3.05, 0, z]); for (let k = 0; k < 11; k++) box(fz, 0.05, 1.0, 0.05, '#2a2a2e', [0, 0.5, -2.5 + k * 0.5]); box(fz, 0.06, 0.06, 5.2, '#2a2a2e', [0, 1.0, 0]); box(fz, 0.25, 0.4, 5.2, '#d8d4cc', [0, 0.2, 0]);
      for (let k = 0; k < 3; k++) { const pz = z - 1.8 + k * 1.6; cyl(root, 0.18, 0.13, 0.3, '#b5653c', [s * 2.9, 0.55, pz], 12); mesh(new THREE.SphereGeometry(0.25, 10, 8), M(['#3d7a4a', '#4f8f3a', '#5aa04a'][k]), root, [s * 2.9, 0.85, pz]); }
    }
    const cl = new THREE.CatmullRomCurve3([V3(-3.0, 2.3, 4.5), V3(0, 2.05, 4.5), V3(3.0, 2.3, 4.5)]); mesh(new THREE.TubeGeometry(cl, 12, 0.01, 4), M('#eee'), root, [0, 0, 0], [0, 0, 0], [1, 1, 1], false);
    ['#e94b3c', '#3a8fd1', '#f2c94c', '#f4f1ea'].forEach((c, k) => { const sh = box(root, 0.5, 0.65, 0.02, c, [-1.6 + k * 1.0, 1.75, 4.5]); dyn.push((t) => { sh.rotation.x = Math.sin(t * 1.4 + k) * 0.12; }); });
    motorAt(-2.2, -4.5, 0.1); motorAt(2.2, 6.5, Math.PI + 0.1);
    for (const z of [-9, 9]) { cyl(root, 0.08, 0.1, 6, '#8a8f96', [2.5, 3, z], 8); } wires(-2.5, 2.5, -9, 5.8);
    const kid = buildPed(root, '#f2c94c', '#3a5f8f', '#c98e6a', '#1a1410', 0.7); dyn.push((t) => { const u = (t * 0.12) % 1; animPed(kid, Math.sin(t * 0.5) * 0.8, 14 - u * 28, Math.PI, t * 9, 1); });
    PROPS.kucing(root, -1.8, 2.2, 0.8, dyn);
  } else if (kind === 'ruko') {
    floor(root, 160, M('#bdb8ae', { map: tiles('#bdb8ae', '#b2ada3', 5), roughness: 1 })).material.map.repeat.set(24, 24);
    asphalt(160, 8, 0, 7.5); box(root, 160, 0.18, 0.3, '#d8d4cc', [0, 0.09, 3.4]);
    // a row of three-storey shophouses with different shops, signs and awnings; parked motorbikes and a street vendor
    const shops = [['APOTEK', '#2f8f4e', '#e9e9ec'], ['FOTOKOPI', '#3a5f8f', '#f2d7c4'], ['TOKO EMAS', '#b8860b', '#f4ecd8'], ['LAUNDRY', '#2f9fd1', '#d9e6ef'], ['BAKSO', '#c0392b', '#f0e2c2'], ['CELULER', '#7a3fa0', '#e9e2f2']];
    shops.forEach(([n, bg, col], i) => building(-15 + i * 6, -5.5, 0, { w: 5.8, d: 6, floors: 3, color: col, trim: '#8a8578', shop: true, balcony: i % 2 === 0, awning: i % 2 ? '#c0392b' : '#2f8f4e', sign: n, signBg: bg }));
    for (let k = 0; k < 7; k++) motorAt(-9 + k * 1.1, 1.6, Math.PI / 2 + 0.15 * (k % 2));
    PROPS.gerobak ? PROPS.gerobak(root, 5.2, 1.8, 0.2) : null;
    pole(-12, 3.6); pole(12, 3.6); wires(-12, 12, 3.6);
    car(root, -6, 9, Math.PI / 2, '#f2c94c'); const bus = car(root, 20, 6.4, -Math.PI / 2, '#3a8fd1'); dyn.push((t) => { bus.position.x = 30 - ((t * 5) % 60); });
    const shopper = buildPed(root, '#e9577a', '#2d2d33', '#c98e6a', '#1a1410', 0.93); dyn.push((t) => { const u = (t * 0.06) % 1; animPed(shopper, -16 + u * 32, 2.6, Math.PI / 2, t * 7, 1); });
  } else if (kind === 'jembatan') {
    // no ground plane here: the river lies below y=0 and the banks rise to y=0 on both sides
    { const bed = mesh(new THREE.PlaneGeometry(200, 80), M('#3d5a3a', { roughness: 1 }), root, [0, -2.2, 0], [-Math.PI / 2, 0, 0]); bed.castShadow = false; }
    // the characters stand on a bridge deck crossing a river (river runs along x below)
    const river = mesh(new THREE.PlaneGeometry(200, 14, 40, 6), M(night ? '#1c3156' : '#4f86a8', { roughness: 0.2, metalness: 0.1 }), root, [0, -1.6, 0], [-Math.PI / 2, 0, 0]); river.castShadow = false;
    dyn.push((t) => { const p = river.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 0.4 + t * 1.6) * 0.06); p.needsUpdate = true; });
    for (const s of [-1, 1]) { const bank = mesh(new THREE.BoxGeometry(200, 2, 30), M('#6f9a4a', { map: noiseTex('#6f9a4a', ['#5f8a40', '#7aa655'], 2200, 41), roughness: 1 }), root, [0, -1.0, s * 22]); bank.material.map.repeat.set(30, 5); bank.receiveShadow = true; }
    box(root, 4.2, 0.4, 40, '#9a958c', [0, -0.2, 0]);                                                   // deck (y=0 top)
    for (const s of [-1, 1]) { box(root, 0.12, 1.05, 40, '#c0392b', [s * 2.0, 0.52, 0]); for (let k = 0; k < 40; k++) box(root, 0.06, 1.0, 0.06, '#c0392b', [s * 2.0, 0.5, -20 + k]); box(root, 0.18, 0.08, 40, '#e9e9ec', [s * 2.0, 1.06, 0]); }
    for (const z of [-7, 7]) { const pier = cyl(root, 0.6, 0.7, 3, '#8a857b', [0, -1.8, z], 16); }
    for (const z of [-12, 12]) { cyl(root, 0.08, 0.1, 4, '#2a2a2e', [1.9, 2, z]); mesh(new THREE.SphereGeometry(0.2, 10, 8), M('#fff3d0', { emissive: '#ffd890', emissiveIntensity: night ? 1.6 : 0.2 }), root, [1.9, 4.05, z]); }
    const boat = group(root, [-12, -1.55, 3]); box(boat, 3, 0.35, 0.9, '#8b5a3c', [0, 0.2, 0]); box(boat, 0.8, 0.6, 0.7, '#e9e1d3', [0.4, 0.6, 0]); dyn.push((t) => { boat.position.x = -30 + ((t * 1.2) % 60); boat.rotation.z = Math.sin(t * 1.5) * 0.04; });
    for (const [x, z, s] of [[-9, -16, 1.3], [8, -18, 1.2], [-14, 17, 1.4], [12, 16, 1.1], [-20, -14, 1.2], [20, 19, 1.3]]) tree(root, x, z, s, Math.abs(x + z));
    building(-14, 24, Math.PI, { w: 8, d: 6, floors: 3, color: '#e9dcc4', trim: '#8a7a64', balcony: true });
    building(14, -26, 0, { w: 9, d: 6, floors: 4, color: '#d9e6ef', trim: '#8aa0b2' });
    const cyc = buildPed(root, '#6b8f5a', '#2d2d33', '#c98e6a', '#1a1410', 0.95); dyn.push((t) => { const u = (t * 0.07) % 1; animPed(cyc, -1.2, -18 + u * 36, 0, t * 8, 1); });
  } else if (kind === 'padepokan') {
    floor(root, 160, M('#b49a72', { map: noiseTex('#b49a72', ['#a88e66', '#c0a77e', '#9a8260'], 2600, 51), roughness: 1 })).material.map.repeat.set(26, 26);
    // open pendopo (wooden pavilion) with a training mat, banners, weapon rack, drum and training dummies — for fight scenes
    const pd = group(root, [0, 0, 0]);
    box(pd, 11, 0.3, 9, '#8b5a3c', [0, 0.15, 0]);
    const mat = mesh(new THREE.PlaneGeometry(6.5, 6.5), M('#2f5d82', { roughness: 0.9 }), pd, [0, 0.31, 0], [-Math.PI / 2, 0, 0]); mat.castShadow = false;
    mesh(new THREE.RingGeometry(2.4, 2.55, 48), M('#f4f1ea'), pd, [0, 0.32, 0], [-Math.PI / 2, 0, 0]).castShadow = false;
    for (const x of [-5, -1.7, 1.7, 5]) for (const z of [-4, 4]) cyl(pd, 0.14, 0.16, 4.2, '#6b4a32', [x, 2.4, z], 10);
    const roof = mesh(new THREE.ConeGeometry(8.6, 2.6, 4), M('#7a3f2a', { roughness: 0.9 }), pd, [0, 5.8, 0], [0, Math.PI / 4, 0], [1, 1, 0.82]);
    box(pd, 11.6, 0.3, 9.6, '#5a3c28', [0, 4.55, 0]);
    for (const [x, c] of [[-3.2, '#c0392b'], [3.2, '#f2c94c']]) { const bn = box(pd, 0.9, 2.6, 0.02, c, [x, 3.0, -3.95]); dyn.push((t) => { bn.rotation.y = Math.sin(t * 1.1 + x) * 0.06; }); }
    sign(pd, 'PERGURUAN SILAT', '#5a3c28', '#f2c94c', 4.6, 0.8, [0, 4.15, -4.12]);
    const rack = group(pd, [-4.6, 0.3, -1.5]); box(rack, 0.1, 1.6, 1.6, '#5a3c28', [0, 0.8, 0]); for (let k = 0; k < 4; k++) { const st = cyl(rack, 0.03, 0.03, 1.7, '#c9a27a', [0.12, 0.9, -0.6 + k * 0.4], 6); st.rotation.x = 0.1; }
    const drum = group(pd, [4.4, 0.3, -2.6]); box(drum, 0.12, 1.2, 0.12, '#5a3c28', [-0.6, 0.6, 0]); box(drum, 0.12, 1.2, 0.12, '#5a3c28', [0.6, 0.6, 0]); cyl(drum, 0.5, 0.5, 1.0, '#8b5a3c', [0, 1.1, 0], 20).rotation.z = Math.PI / 2;
    const dummy = (x, z) => { const d = group(pd, [x, 0.3, z]); cyl(d, 0.08, 0.08, 1.0, '#5a3c28', [0, 0.5, 0], 8); cyl(d, 0.22, 0.22, 0.8, '#c9a27a', [0, 1.3, 0], 12); mesh(new THREE.SphereGeometry(0.17, 12, 10), M('#c9a27a'), d, [0, 1.85, 0]); for (const s of [-1, 1]) { const a = cyl(d, 0.04, 0.04, 0.45, '#5a3c28', [s * 0.3, 1.45, 0.05], 6); a.rotation.z = Math.PI / 2; } dyn.push((t) => { d.rotation.y = Math.sin(t * 2 + x) * 0.08; }); };
    dummy(4.6, 1.8); dummy(4.6, 3.0);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.6; cyl(root, 0.06, 0.06, 2.2, '#5a3c28', [Math.cos(a) * 7.5, 1.1, Math.sin(a) * 7.5]); const L = new THREE.PointLight('#ffb060', night ? 3 : 0, 8, 2); L.position.set(Math.cos(a) * 7.5, 2.4, Math.sin(a) * 7.5); root.add(L); const fl = mesh(new THREE.ConeGeometry(0.12, 0.35, 8), M('#ffb347', { emissive: '#ff8a00', emissiveIntensity: 1.5 }), root, [Math.cos(a) * 7.5, 2.35, Math.sin(a) * 7.5]); dyn.push((t) => { fl.scale.y = 1 + Math.sin(t * 13 + k) * 0.15; }); }
    for (const [x, z, s] of [[-10, -8, 1.4], [10, -9, 1.3], [-12, 7, 1.2], [11, 8, 1.5], [0, -13, 1.4]]) tree(root, x, z, s, Math.abs(x * 3 + z));
    person(root, -6.6, 2.5, 1.3, '#1b1b1e', 21); person(root, -6.8, 3.6, 1.6, '#1b1b1e', 22);
  }
  const halteGround = (x, z) => (z > -3 && z < 2 ? 0.12 : 0);
  const bounds = SET_INFO[kind] && !OUTDOOR.has(kind) ? 3.85 : 0;
  return { CURB: -1e9, ROADW: 0, cat: null, bounds, groundAt: kind === 'halte' ? halteGround : kind === 'padepokan' ? (x, z) => (Math.abs(x) < 5.5 && Math.abs(z) < 4.5 ? 0.3 : 0) : () => 0, update(t) { dyn.forEach(f => f(t)); } };
}

// ---------------------------------------------------------------- scene props (chosen per scene by the script)
const g0 = (root, x, z, yaw = 0, y = 0) => { const g = group(root, [x, y, z]); g.rotation.y = yaw; return g; };
export const PROPS = {
  angkot(root, x, z, yaw, dyn) { angkot(root, [x, 0, z], yaw + Math.PI / 2, dyn); },
  sate_padang(root, x, z, yaw, dyn) { sateCart(root, [x, 0, z], yaw, dyn); },
  bunga(root, x, z, yaw) { const g = g0(root, x, z, yaw); cyl(g, 0.2, 0.22, 0.6, '#6b4a32', [0, 0.3, 0]); cyl(g, 0.08, 0.1, 0.25, '#3a8fd1', [0, 0.72, 0], 14); for (let i = 0; i < 7; i++) { const a = i * 0.9; cyl(g, 0.006, 0.006, 0.3, '#4f8f4a', [Math.sin(a) * 0.04, 0.95, Math.cos(a) * 0.04], 4); mesh(new THREE.SphereGeometry(0.05, 8, 6), M(['#e8577a', '#f2c94c', '#ffffff', '#e94b3c'][i % 4]), g, [Math.sin(a) * 0.07, 1.1 + (i % 3) * 0.04, Math.cos(a) * 0.07]); } },
  kue(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw); cyl(g, 0.3, 0.3, 0.04, '#f4f1ea', [0, 0.7, 0], 24); cyl(g, 0.035, 0.035, 0.68, '#2d2d31', [0, 0.34, 0]); kueTart(g, [0, 0.72, 0], 0.2, { krim: '#ffd8e4' }); const fl = []; for (let i = 0; i < 5; i++) { const a = i * 1.256; cyl(g, 0.01, 0.01, 0.08, ['#3a8fd1', '#f2c94c', '#6b8f5a'][i % 3], [Math.sin(a) * 0.12, 0.95, Math.cos(a) * 0.12], 6); fl.push(mesh(new THREE.SphereGeometry(0.014, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffd27a' }), g, [Math.sin(a) * 0.12, 1.0, Math.cos(a) * 0.12], [0, 0, 0], [1, 1.6, 1], false)); } const L = new THREE.PointLight('#ffb347', 0.6, 2, 2); L.position.set(0, 1.05, 0); g.add(L); dyn && dyn.push((t) => fl.forEach((f, i) => f.scale.set(1, 1.4 + Math.sin(t * 17 + i) * 0.3, 1))); },
  balon(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw); box(g, 0.12, 0.08, 0.12, '#888', [0, 0.04, 0]); const bs = []; for (let i = 0; i < 4; i++) { const b = group(g, [0, 0, 0]); cyl(b, 0.004, 0.004, 1.5 + i * 0.12, '#eee', [(i - 1.5) * 0.08, 0.8 + i * 0.06, 0], 4); mesh(new THREE.SphereGeometry(0.17, 14, 12), M(['#e94b3c', '#f2c94c', '#3a8fd1', '#e8577a'][i], { roughness: 0.25 }), b, [(i - 1.5) * 0.16, 1.65 + i * 0.12, 0], [0, 0, 0], [1, 1.2, 1]); bs.push(b); } dyn && dyn.push((t) => bs.forEach((b, i) => { b.rotation.z = Math.sin(t * 1.2 + i) * 0.05; b.rotation.x = Math.cos(t + i) * 0.04; })); },
  gitar(root, x, z, yaw) { const g = g0(root, x, z, yaw); const b = group(g, [0, 0, 0]); b.rotation.x = -0.25; mesh(new THREE.SphereGeometry(0.2, 16, 12), M('#c98e4a', { roughness: 0.4 }), b, [0, 0.25, 0], [0, 0, 0], [1, 1.1, 0.35]); mesh(new THREE.SphereGeometry(0.15, 16, 12), M('#c98e4a', { roughness: 0.4 }), b, [0, 0.5, 0], [0, 0, 0], [1, 1, 0.35]); cyl(b, 0.05, 0.05, 0.01, '#2a1a10', [0, 0.4, 0.07], 16).rotation.x = Math.PI / 2; box(b, 0.06, 0.55, 0.03, '#5a3c28', [0, 0.9, 0]); box(b, 0.09, 0.14, 0.03, '#3a2a20', [0, 1.22, 0]); },
  laptop(root, x, z, yaw, onTable) { const g = g0(root, x, z, yaw, onTable ? 0.74 : 0); if (!onTable) { box(g, 0.6, 0.04, 0.45, '#e9e1d3', [0, 0.62, 0]); box(g, 0.04, 0.6, 0.04, '#555', [0, 0.3, 0]); g.position.y = 0; } const y = onTable ? 0.02 : 0.65; box(g, 0.36, 0.02, 0.25, '#b8b8bd', [0, y, 0], [0, 0, 0], { metalness: 0.6, roughness: 0.3 }); const sc = group(g, [0, y, -0.12]); sc.rotation.x = -0.35; box(sc, 0.36, 0.24, 0.015, '#b8b8bd', [0, 0.12, 0], [0, 0, 0], { metalness: 0.6 }); box(sc, 0.32, 0.2, 0.005, M('#9fd3f0', { emissive: '#6fb8e8', emissiveIntensity: 0.8 }), [0, 0.12, 0.009]); },
  buku(root, x, z, yaw) { const g = g0(root, x, z, yaw); cyl(g, 0.2, 0.2, 0.45, '#6b4a32', [0, 0.22, 0], 16); for (let i = 0; i < 6; i++) box(g, 0.26 - (i % 2) * 0.03, 0.05, 0.2, ['#c0392b', '#2f5d82', '#e9b44c', '#6b8f5a', '#8a4f7d', '#f4f1ea'][i], [0, 0.48 + i * 0.05, 0], [0, (i - 3) * 0.12, 0]); },
  sepeda(root, x, z, yaw) { const g = g0(root, x, z, yaw); const fm = M('#c0392b', { roughness: 0.4, metalness: 0.3 }); for (const zz of [-0.55, 0.55]) { const w = mesh(new THREE.TorusGeometry(0.33, 0.03, 8, 24), M('#1b1b1e'), g, [0, 0.35, zz], [0, Math.PI / 2, 0]); } box(g, 0.04, 0.04, 1.0, fm, [0, 0.62, 0], [0.2, 0, 0]); box(g, 0.04, 0.5, 0.04, fm, [0, 0.55, -0.2], [0.3, 0, 0]); box(g, 0.04, 0.55, 0.04, fm, [0, 0.6, 0.45], [-0.25, 0, 0]); box(g, 0.12, 0.04, 0.22, '#1b1b1e', [0, 0.86, -0.28]); box(g, 0.5, 0.03, 0.03, '#333', [0, 0.92, 0.5]); },
  payung(root, x, z, yaw) { const g = g0(root, x, z, yaw); const u = group(g, [0, 0, 0]); u.rotation.z = 0.25; cyl(u, 0.012, 0.012, 1.0, '#333', [0, 0.5, 0], 6); mesh(new THREE.ConeGeometry(0.55, 0.3, 10, 1, true), M('#3a8fd1', { side: THREE.DoubleSide }), u, [0, 1.05, 0]); },
  kado(root, x, z, yaw) { const g = g0(root, x, z, yaw); [[0, 0, 0.4, '#e94b3c'], [0.42, 0.05, 0.28, '#3a8fd1'], [0.15, 0.4, 0.24, '#f2c94c']].forEach(([a, b, s, c], i) => { const k = group(g, [a, i === 2 ? 0.4 : 0, b]); box(k, s, s, s, c, [0, s / 2, 0]); box(k, s + 0.01, s + 0.01, 0.05, '#f4f1ea', [0, s / 2, 0]); box(k, 0.05, s + 0.01, s + 0.01, '#f4f1ea', [0, s / 2, 0]); }); },
  belanja(root, x, z, yaw) { const g = g0(root, x, z, yaw); [['#e9b44c', 0], ['#6b8f5a', 0.35]].forEach(([c, xx]) => { box(g, 0.32, 0.4, 0.18, c, [xx, 0.2, 0]); mesh(new THREE.TorusGeometry(0.08, 0.01, 6, 12, Math.PI), M('#333'), g, [xx, 0.4, 0]); mesh(new THREE.SphereGeometry(0.06, 8, 6), M('#e94b3c'), g, [xx - 0.05, 0.42, 0.02]); }); cyl(g, 0.04, 0.04, 0.3, '#c98e4a', [0.38, 0.5, 0.02], 8); },
  bola(root, x, z, yaw) { const g = g0(root, x, z, yaw); mesh(new THREE.IcosahedronGeometry(0.13, 1), M('#f4f1ea', { flatShading: true }), g, [0, 0.13, 0]); for (let i = 0; i < 5; i++) { const a = i * 1.256; mesh(new THREE.SphereGeometry(0.035, 6, 4), M('#1b1b1e'), g, [Math.sin(a) * 0.12, 0.13 + Math.cos(a) * 0.05, Math.cos(a) * 0.05]); } },
  koper(root, x, z, yaw) { const g = g0(root, x, z, yaw); box(g, 0.42, 0.62, 0.24, '#2f5d82', [0, 0.36, 0], [0, 0, 0], { round: true, roughness: 0.4 }); box(g, 0.2, 0.04, 0.04, '#222', [0, 0.72, 0]); for (const xx of [-0.15, 0.15]) cyl(g, 0.03, 0.03, 0.03, '#111', [xx, 0.03, 0.08], 10); for (const yy of [0.2, 0.5]) box(g, 0.43, 0.02, 0.25, '#e9b44c', [0, yy, 0]); },
  kucing(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw); const c = M('#e08a3c', { roughness: 0.85 }); mesh(new THREE.SphereGeometry(0.13, 14, 10), c, g, [0, 0.14, 0], [0, 0, 0], [1, 1.1, 1.35]); mesh(new THREE.SphereGeometry(0.1, 14, 10), c, g, [0, 0.3, 0.12]); for (const s of [-1, 1]) { mesh(new THREE.ConeGeometry(0.035, 0.07, 4), c, g, [s * 0.05, 0.4, 0.12]); mesh(new THREE.SphereGeometry(0.013, 6, 4), M('#1b1b1e'), g, [s * 0.035, 0.32, 0.21]); } const tail = group(g, [0, 0.12, -0.16]); box(tail, 0.03, 0.03, 0.25, c, [0, 0.05, -0.1], [0.5, 0, 0]); dyn && dyn.push((t) => { tail.rotation.y = Math.sin(t * 2.2) * 0.5; }); },
  anjing(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw); const c = M('#c9a27a', { roughness: 0.85 }); mesh(new THREE.SphereGeometry(0.18, 14, 10), c, g, [0, 0.32, 0], [0, 0, 0], [0.9, 0.9, 1.5]); for (const [a, b] of [[-0.09, 0.18], [0.09, 0.18], [-0.09, -0.18], [0.09, -0.18]]) cyl(g, 0.04, 0.04, 0.25, '#b38b5f', [a, 0.12, b], 8); const h = group(g, [0, 0.48, 0.25]); mesh(new THREE.SphereGeometry(0.12, 14, 10), c, h, [0, 0, 0]); mesh(new THREE.SphereGeometry(0.06, 10, 8), c, h, [0, -0.03, 0.11]); mesh(new THREE.SphereGeometry(0.02, 6, 4), M('#1b1b1e'), h, [0, -0.01, 0.17]); for (const s of [-1, 1]) box(h, 0.05, 0.12, 0.03, '#8b6a4a', [s * 0.1, -0.02, 0], [0, 0, s * 0.3]); const tail = group(g, [0, 0.4, -0.26]); box(tail, 0.03, 0.03, 0.18, c, [0, 0.06, -0.06], [-0.7, 0, 0]); dyn && dyn.push((t) => { tail.rotation.y = Math.sin(t * 9) * 0.6; h.rotation.z = Math.sin(t * 0.7) * 0.15; }); },
  sandal(root, x, z, yaw) { const g = g0(root, x, z, yaw); for (const s of [-1, 1]) box(g, 0.1, 0.02, 0.26, '#3a8fd1', [s * 0.07, 0.01, 0], [0, s * 0.1, 0], { round: true }); },
  tanaman(root, x, z) { plant(root, x, z, 1); },
  lampu(root, x, z, yaw, dyn, time) { lamp(root, x, z, time); },
  meja(root, x, z) { table(root, [x, 0, z], '#e9e1d3'); mug(root, [x - 0.08, 0.79, z]); mug(root, [x + 0.1, 0.79, z + 0.05], '#c0392b'); },
  lilin(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw); box(g, 0.5, 0.04, 0.5, '#6b4a32', [0, 0.02, 0]); const fl = []; for (let i = 0; i < 5; i++) { const a = i * 1.26, h = 0.12 + (i % 3) * 0.08; cyl(g, 0.035, 0.035, h, '#f6efe2', [Math.cos(a) * 0.15, 0.04 + h / 2, Math.sin(a) * 0.15], 10); fl.push(mesh(new THREE.SphereGeometry(0.018, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffd27a' }), g, [Math.cos(a) * 0.15, 0.06 + h, Math.sin(a) * 0.15], [0, 0, 0], [1, 1.7, 1], false)); } const L = new THREE.PointLight('#ffb347', 1.2, 3, 2); L.position.set(0, 0.35, 0); g.add(L); dyn && dyn.push((t) => { fl.forEach((f, i) => f.scale.y = 1.5 + Math.sin(t * 15 + i) * 0.3); L.intensity = 1.1 + Math.sin(t * 11) * 0.15; }); },
  api_unggun(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw); for (let i = 0; i < 4; i++) box(g, 0.07, 0.07, 0.55, '#5a3c28', [0, 0.05, 0], [0, i * 0.8, 0.12]); const fm = new THREE.MeshBasicMaterial({ color: '#ffa23a', transparent: true, opacity: 0.85 }); const fl = []; for (let i = 0; i < 5; i++) fl.push(mesh(new THREE.ConeGeometry(0.09, 0.35, 6), fm, g, [Math.cos(i) * 0.07, 0.22, Math.sin(i) * 0.07], [0, 0, 0], [1, 1, 1], false)); const L = new THREE.PointLight('#ff9a3c', 3, 7, 2); L.position.set(0, 0.5, 0); g.add(L); dyn && dyn.push((t) => { fl.forEach((f, i) => f.scale.y = 1 + Math.sin(t * 13 + i * 2) * 0.35); L.intensity = 2.8 + Math.sin(t * 17) * 0.5; }); },
  tenda(root, x, z, yaw) { const g = g0(root, x, z, yaw); mesh(new THREE.ConeGeometry(1.1, 1.3, 4, 1, true), M('#3a8fd1', { side: THREE.DoubleSide, roughness: 0.8 }), g, [0, 0.65, 0], [0, Math.PI / 4, 0], [1, 1, 1.3]); box(g, 0.4, 0.8, 0.02, '#1e3a5a', [0, 0.4, 0.75]); },
  piano(root, x, z, yaw) { const g = g0(root, x, z, yaw); box(g, 1.4, 1.2, 0.55, '#1b1b1e', [0, 0.6, 0], [0, 0, 0], { roughness: 0.25, metalness: 0.2 }); box(g, 1.3, 0.05, 0.22, '#f4f4f2', [0, 0.74, 0.36]); for (let i = 0; i < 12; i++) box(g, 0.04, 0.03, 0.12, '#111', [-0.58 + i * 0.105, 0.78, 0.31]); box(g, 0.7, 0.45, 0.3, '#1b1b1e', [0, 0.22, 0.75]); },
  kipas(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw); cyl(g, 0.18, 0.2, 0.04, '#e9e9ec', [0, 0.02, 0]); cyl(g, 0.025, 0.025, 1.1, '#e9e9ec', [0, 0.57, 0], 8); const head = group(g, [0, 1.15, 0.05]); mesh(new THREE.TorusGeometry(0.24, 0.012, 6, 24), M('#cfd2d6'), head, [0, 0, 0]); const bl = group(head, [0, 0, 0]); for (let i = 0; i < 3; i++) box(bl, 0.08, 0.2, 0.01, '#6fb8e8', [Math.sin(i * 2.09) * 0.1, Math.cos(i * 2.09) * 0.1, 0], [0, 0, -i * 2.09]); dyn && dyn.push((t) => { bl.rotation.z = t * 20; head.rotation.y = Math.sin(t * 0.6) * 0.6; }); },
  akuarium(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw); box(g, 0.9, 0.7, 0.4, '#6b4a32', [0, 0.35, 0]); box(g, 0.86, 0.5, 0.36, M('#6fc3e8', { transparent: true, opacity: 0.45, roughness: 0.05 }), [0, 0.95, 0]); const fish = []; for (let i = 0; i < 4; i++) fish.push(mesh(new THREE.SphereGeometry(0.035, 8, 6), M(['#f08a3c', '#f2c94c', '#e94b3c'][i % 3]), g, [0, 0.95, 0], [0, 0, 0], [1.6, 1, 0.6])); for (let i = 0; i < 3; i++) box(g, 0.02, 0.15 + i * 0.05, 0.02, '#4f8a43', [-0.3 + i * 0.25, 0.8, 0.05]); dyn && dyn.push((t) => fish.forEach((f, i) => f.position.set(Math.sin(t * 0.7 + i * 1.6) * 0.33, 0.85 + i * 0.06, Math.cos(t * 0.9 + i) * 0.1))); },
  kardus(root, x, z, yaw) { const g = g0(root, x, z, yaw); [[0, 0, 0, 0.5], [0.05, 0.5, 0.02, 0.42], [0.55, 0, 0.1, 0.45]].forEach(([a, y, b, s]) => { box(g, s, s * 0.8, s, '#c9a27a', [a, y + s * 0.4, b], [0, a, 0]); box(g, s * 0.96, 0.01, 0.06, '#d9c49a', [a, y + s * 0.8, b], [0, a, 0]); }); },
  motor(root, x, z, yaw) { const g = g0(root, x, z, yaw); for (const zz of [-0.6, 0.6]) mesh(new THREE.TorusGeometry(0.24, 0.07, 8, 20), M('#1b1b1e'), g, [0, 0.3, zz], [0, Math.PI / 2, 0]); box(g, 0.32, 0.35, 1.0, '#c0392b', [0, 0.55, 0], [0, 0, 0], { round: true, roughness: 0.4 }); box(g, 0.3, 0.12, 0.6, '#1b1b1e', [0, 0.78, -0.15]); box(g, 0.08, 0.6, 0.08, '#555', [0, 0.8, 0.5], [-0.3, 0, 0]); box(g, 0.6, 0.04, 0.04, '#333', [0, 1.1, 0.58]); mesh(new THREE.SphereGeometry(0.07, 8, 6), M('#fff3d0', { emissive: '#ffd890', emissiveIntensity: 0.5 }), g, [0, 0.95, 0.66]); },
  gerobak(root, x, z, yaw) { const g = g0(root, x, z, yaw); box(g, 1.5, 0.9, 0.7, '#3a8fd1', [0, 0.75, 0]); box(g, 1.5, 0.5, 0.7, M('#dff0f7', { transparent: true, opacity: 0.4 }), [0, 1.45, 0]); box(g, 1.7, 0.06, 0.9, '#f2c94c', [0, 2.05, 0]); for (const a of [-0.72, 0.72]) box(g, 0.05, 0.6, 0.05, '#555', [a, 1.75, 0.3]); for (const a of [-0.55, 0.55]) mesh(new THREE.TorusGeometry(0.28, 0.05, 6, 18), M('#1b1b1e'), g, [a, 0.28, 0.38]); for (let i = 0; i < 4; i++) cyl(g, 0.1, 0.08, 0.05, '#f4f1ea', [-0.45 + i * 0.3, 1.23, 0], 12); },
  boneka(root, x, z, yaw) { const g = g0(root, x, z, yaw); const c = M('#b5835a', { roughness: 1 }); mesh(new THREE.SphereGeometry(0.16, 12, 10), c, g, [0, 0.16, 0], [0, 0, 0], [1, 1.1, 0.9]); mesh(new THREE.SphereGeometry(0.12, 12, 10), c, g, [0, 0.4, 0.02]); for (const s of [-1, 1]) { mesh(new THREE.SphereGeometry(0.045, 8, 6), c, g, [s * 0.09, 0.5, 0]); mesh(new THREE.SphereGeometry(0.06, 8, 6), c, g, [s * 0.15, 0.18, 0.06]); mesh(new THREE.SphereGeometry(0.06, 8, 6), c, g, [s * 0.08, 0.05, 0.12]); mesh(new THREE.SphereGeometry(0.014, 6, 4), M('#111'), g, [s * 0.04, 0.43, 0.12]); } mesh(new THREE.SphereGeometry(0.04, 8, 6), M('#e9d2b8'), g, [0, 0.38, 0.12]); box(g, 0.16, 0.05, 0.04, '#e94b3c', [0, 0.29, 0.1]); },
  tv(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw); box(g, 1.2, 0.5, 0.45, '#6b4a32', [0, 0.25, 0]); box(g, 1.1, 0.65, 0.05, '#151518', [0, 0.92, 0]); const scr = mesh(new THREE.PlaneGeometry(1.0, 0.56), new THREE.MeshBasicMaterial({ color: '#6fb8e8' }), g, [0, 0.92, 0.03], [0, 0, 0], [1, 1, 1], false); dyn && dyn.push((t) => scr.material.color.setHSL((t * 0.05) % 1, 0.5, 0.55 + Math.sin(t * 3) * 0.05)); },
  lampion(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw); cyl(g, 0.03, 0.03, 2.2, '#5a3c28', [0, 1.1, 0], 6); box(g, 0.5, 0.03, 0.03, '#5a3c28', [0.25, 2.2, 0]); const lp = mesh(new THREE.SphereGeometry(0.2, 14, 10), M('#e3262e', { emissive: '#ff5a3a', emissiveIntensity: 0.8 }), g, [0.48, 1.85, 0], [0, 0, 0], [1, 1.25, 1]); const L = new THREE.PointLight('#ff7a4a', 1.2, 4, 2); L.position.set(0.48, 1.85, 0); g.add(L); dyn && dyn.push((t) => { lp.rotation.z = Math.sin(t * 1.4) * 0.08; }); },
};
// ---- vehicles: land, sea, air ----
const wheelV = (g, x, z, r = 0.34) => { cyl(g, r, r, 0.26, '#1b1b1e', [x, r, z]).rotation.z = Math.PI / 2; cyl(g, r * 0.55, r * 0.55, 0.28, M('#c9ccd2', { metalness: 0.7 }), [x, r, z]).rotation.z = Math.PI / 2; };
function car(root, x, z, yaw, c, opt = {}) { const g = g0(root, x, z, yaw); const L = opt.len || 4.2; box(g, 1.8, 0.75, L, M(c, { roughness: 0.3, metalness: 0.4 }), [0, 0.72, 0], [0, 0, 0], { round: true }); box(g, 1.62, 0.62, L * 0.5, '#2b3440', [0, 1.38, -0.15], [0, 0, 0], { round: true }); box(g, 1.64, 0.5, L * 0.47, M(c, { roughness: 0.3, metalness: 0.4 }), [0, 1.42, -0.15]); for (const zz of [L * 0.32, -L * 0.32]) for (const xx of [-0.85, 0.85]) wheelV(g, xx, zz); for (const xx of [-0.6, 0.6]) box(g, 0.3, 0.12, 0.05, new THREE.MeshBasicMaterial({ color: '#fff4d6' }), [xx, 0.8, L / 2 + 0.01]); return g; }
Object.assign(PROPS, {
  mobil(root, x, z, yaw) { car(root, x, z, yaw + Math.PI / 2, '#2f5d82'); },
  taksi(root, x, z, yaw) { const g = car(root, x, z, yaw + Math.PI / 2, '#3a8fd1'); box(g, 0.6, 0.18, 0.25, '#f2c94c', [0, 1.92, -0.1]); },
  pickup(root, x, z, yaw) { const g = g0(root, x, z, yaw + Math.PI / 2); box(g, 1.8, 0.8, 4.6, M('#7a8a5a', { roughness: 0.4 }), [0, 0.75, 0], [0, 0, 0], { round: true }); box(g, 1.7, 0.7, 1.6, '#2b3440', [0, 1.45, 0.8]); box(g, 1.72, 0.55, 1.5, M('#7a8a5a'), [0, 1.42, 0.8]); for (let i = 0; i < 3; i++) box(g, 0.5, 0.4, 0.5, '#c9a27a', [-0.5 + i * 0.5, 1.35, -1.2]); for (const zz of [1.4, -1.4]) for (const xx of [-0.85, 0.85]) wheelV(g, xx, zz); },
  ambulans(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw + Math.PI / 2); box(g, 2.0, 2.2, 5.2, M('#f6f6f4', { roughness: 0.4 }), [0, 1.4, 0], [0, 0, 0], { round: true }); box(g, 2.02, 0.25, 5.22, '#e3262e', [0, 1.2, 0]); box(g, 1.8, 0.7, 0.05, '#2b3440', [0, 1.9, 2.61]); const sir = [box(g, 0.4, 0.15, 0.25, new THREE.MeshBasicMaterial({ color: '#ff2a2a' }), [-0.3, 2.6, 1.8]), box(g, 0.4, 0.15, 0.25, new THREE.MeshBasicMaterial({ color: '#2a6aff' }), [0.3, 2.6, 1.8])]; for (const zz of [1.7, -1.7]) for (const xx of [-0.95, 0.95]) wheelV(g, xx, zz, 0.4); dyn && dyn.push((t) => { sir[0].visible = Math.sin(t * 12) > 0; sir[1].visible = !sir[0].visible; }); },
  bus(root, x, z, yaw) { const g = g0(root, x, z, yaw + Math.PI / 2); box(g, 2.5, 2.8, 10, M('#e9b44c', { roughness: 0.4 }), [0, 1.8, 0], [0, 0, 0], { round: true }); box(g, 2.52, 0.9, 8.6, '#2b3440', [0, 2.3, -0.3]); box(g, 2.3, 1.2, 0.05, '#2b3440', [0, 2.2, 5.01]); for (const zz of [3.4, -3.4]) for (const xx of [-1.2, 1.2]) wheelV(g, xx, zz, 0.5); },
  truk(root, x, z, yaw) { const g = g0(root, x, z, yaw + Math.PI / 2); box(g, 2.3, 2.2, 2.2, M('#c0392b', { roughness: 0.4 }), [0, 1.6, 2.6], [0, 0, 0], { round: true }); box(g, 2.0, 0.8, 0.05, '#2b3440', [0, 2.1, 3.71]); box(g, 2.5, 2.8, 5.6, '#e9e5dc', [0, 2.0, -1.4]); for (const zz of [2.6, -0.6, -3.2]) for (const xx of [-1.1, 1.1]) wheelV(g, xx, zz, 0.48); },
  // ---------- real-world buildings (placed far behind the characters) ----------
  gedung_kaca(root, x, z, yaw) { const g = g0(root, x, z, yaw); const glass = M('#6f9cc4', { roughness: 0.08, metalness: 0.6 }); box(g, 9, 34, 9, glass, [0, 17, 0]); for (let f = 1; f < 12; f++) box(g, 9.05, 0.25, 9.05, '#dfe7ee', [0, f * 2.9, 0]); for (let i = -1; i <= 1; i++) box(g, 0.25, 34, 9.05, '#dfe7ee', [i * 3, 17, 0]); box(g, 4, 3, 4, '#c9ccd2', [0, 35.5, 0]); cyl(g, 0.15, 0.15, 6, '#9aa0a8', [1, 40, 1]); },
  apartemen(root, x, z, yaw) { const g = g0(root, x, z, yaw); box(g, 12, 26, 8, '#e9dcc4', [0, 13, 0]); for (let f = 0; f < 8; f++) for (let i = 0; i < 4; i++) { box(g, 1.8, 1.6, 0.1, M('#7fa9c9', { roughness: 0.2, metalness: 0.3 }), [-4.5 + i * 3, 2 + f * 3.1, 4.05]); box(g, 2.6, 0.1, 1.1, '#b9a98c', [-4.5 + i * 3, 0.9 + f * 3.1, 4.55]); for (let k = 0; k < 6; k++) box(g, 0.04, 0.8, 0.04, '#3a3a40', [-5.7 + i * 3 + k * 0.48, 1.3 + f * 3.1, 5.08]); if ((f + i) % 3 === 0) box(g, 0.7, 0.45, 0.35, '#e9e9ec', [-3.4 + i * 3, 1.6 + f * 3.1, 4.3]); } box(g, 12.3, 0.6, 8.3, '#b9a98c', [0, 26.3, 0]); },
  rumah_genteng(root, x, z, yaw) { const g = g0(root, x, z, yaw); box(g, 7, 3.2, 6, '#f2e6cf', [0, 1.6, 0]); const roof = mesh(new THREE.ConeGeometry(5.6, 2.6, 4), M('#b5482a', { roughness: 0.8 }), g, [0, 4.5, 0], [0, Math.PI / 4, 0], [1, 1, 0.82]); box(g, 1.1, 2.1, 0.1, '#6b4a32', [0, 1.05, 3.02]); for (const sx of [-1, 1]) { box(g, 1.4, 1.2, 0.08, '#cfe8f5', [sx * 2.2, 1.8, 3.02]); box(g, 1.6, 0.08, 0.2, '#8b5a3c', [sx * 2.2, 1.18, 3.1]); } box(g, 7.6, 0.9, 0.1, '#f4f1ea', [0, 0.45, 4.6]); for (let i = 0; i < 12; i++) box(g, 0.06, 0.9, 0.06, '#f4f1ea', [-3.7 + i * 0.67, 0.45, 4.6]); },
  masjid_kubah(root, x, z, yaw) { const g = g0(root, x, z, yaw); box(g, 12, 6, 12, '#f4f1ea', [0, 3, 0]); mesh(new THREE.SphereGeometry(4.2, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), M('#2f8f4e', { roughness: 0.4, metalness: 0.2 }), g, [0, 6, 0]); cyl(g, 0.12, 0.12, 1.5, '#c9a24a', [0, 10.9, 0]); for (const [mx, mz] of [[-7, -5], [7, -5]]) { cyl(g, 0.6, 0.7, 16, '#f4f1ea', [mx, 8, mz], 12); mesh(new THREE.ConeGeometry(0.75, 1.6, 12), M('#2f8f4e'), g, [mx, 16.8, mz]); } for (let i = 0; i < 5; i++) box(g, 1.2, 2.6, 0.1, '#2f8f4e', [-4.8 + i * 2.4, 2.5, 6.02]); },
  menara_air(root, x, z, yaw) { const g = g0(root, x, z, yaw); for (const [a, b] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) cyl(g, 0.12, 0.12, 9, '#8a8f96', [a, 4.5, b], 8); cyl(g, 2.2, 2.2, 3, '#4f86a8', [0, 10.5, 0], 20); mesh(new THREE.ConeGeometry(2.3, 1.2, 20), M('#3a6a88'), g, [0, 12.6, 0]); },
  sekolah(root, x, z, yaw) { const g = g0(root, x, z, yaw); box(g, 20, 7, 6, '#f1e4c8', [0, 3.5, 0]); box(g, 20.4, 0.5, 6.4, '#c0392b', [0, 7.2, 0]); for (let f = 0; f < 2; f++) for (let i = 0; i < 8; i++) box(g, 1.4, 1.4, 0.06, '#6fa8d6', [-8.4 + i * 2.4, 1.9 + f * 3.2, 3.03]); cyl(g, 0.05, 0.06, 7, '#cfcfd4', [11, 3.5, 4], 8); box(g, 1.2, 0.35, 0.02, '#e3262e', [11.62, 6.6, 4]); box(g, 1.2, 0.35, 0.02, '#f4f4f2', [11.62, 6.25, 4]); },
  pabrik(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw); box(g, 16, 7, 10, '#9aa0a8', [0, 3.5, 0]); for (let i = 0; i < 4; i++) { const r = mesh(new THREE.BoxGeometry(4, 1.4, 10.2), M('#7a7f87'), g, [-6 + i * 4, 7.6, 0], [0, 0, 0.35]); } const smoke = []; for (const sx of [-4, 4]) { cyl(g, 0.6, 0.8, 12, '#b5482a', [sx, 9, -3], 12); for (let k = 0; k < 5; k++) smoke.push({ m: mesh(new THREE.SphereGeometry(0.8, 10, 8), M('#cfcfd4', { transparent: true, opacity: 0.5 }), g, [sx, 15, -3]), sx, k }); } dyn && dyn.push((t) => smoke.forEach(({ m, sx, k }) => { const u = (t * 0.15 + k / 5) % 1; m.position.set(sx + u * 3, 15 + u * 8, -3); m.scale.setScalar(1 + u * 2.5); m.material.opacity = 0.5 * (1 - u); })); },
  // ---------- life in the sky ----------
  burung(root, x, z, yaw, dyn) { const g = group(root, [x, 0, z]); const bm = M('#2a2a30'); const birds = []; for (let i = 0; i < 9; i++) { const b = group(g, [0, 0, 0]); const w = [-1, 1].map(s => mesh(new THREE.PlaneGeometry(0.7, 0.2), bm, b, [s * 0.35, 0, 0], [-Math.PI / 2, 0, 0], [1, 1, 1], false)); w.forEach(m => m.material.side = THREE.DoubleSide); birds.push({ b, w, i }); } dyn && dyn.push((t) => birds.forEach(({ b, w, i }) => { const u = t * 0.12 + i * 0.07; b.position.set(Math.sin(u) * 26 + (i % 3) * 1.4, 16 + Math.sin(u * 2 + i) * 1.2 + (i % 2), Math.cos(u) * 10 - i * 0.8); b.rotation.y = -u; const f = Math.sin(t * 9 + i) * 0.6; w[0].rotation.z = f; w[1].rotation.z = -f; })); },
  kupu(root, x, z, yaw, dyn) { const g = group(root, [x, 0, z]); const fl = []; for (let i = 0; i < 6; i++) { const b = group(g, [0, 0, 0]); const c = M(['#ffb03a', '#4da3ff', '#ff6b9a', '#ffe14d'][i % 4], { side: THREE.DoubleSide }); const w = [-1, 1].map(s => mesh(new THREE.CircleGeometry(0.09, 10), c, b, [s * 0.08, 0, 0], [-Math.PI / 2, 0, 0], [1, 1.3, 1], false)); fl.push({ b, w, i }); } dyn && dyn.push((t) => fl.forEach(({ b, w, i }) => { b.position.set(Math.sin(t * 0.5 + i * 1.7) * 2.2, 1.0 + Math.sin(t * 1.3 + i) * 0.5, Math.cos(t * 0.4 + i * 2.1) * 2.2); const f = Math.sin(t * 16 + i) * 1.1; w[0].rotation.y = f; w[1].rotation.y = -f; })); },
  layangan(root, x, z, yaw, dyn) { const g = group(root, [x, 0, z]); const k = group(g, [0, 14, 0]); mesh(new THREE.PlaneGeometry(1.4, 1.4), M('#e3262e', { side: THREE.DoubleSide }), k, [0, 0, 0], [0, 0, Math.PI / 4]); mesh(new THREE.PlaneGeometry(0.06, 2.4), M('#f2c94c', { side: THREE.DoubleSide }), k, [0, -1.6, 0]); const str = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 13.2, 0), new THREE.Vector3(-2, 7, 2), new THREE.Vector3(-4, 0.6, 4)]); mesh(new THREE.TubeGeometry(str, 16, 0.01, 4), M('#eeeeee'), g, [0, 0, 0], [0, 0, 0], [1, 1, 1], false); dyn && dyn.push((t) => { k.position.x = Math.sin(t * 0.6) * 1.2; k.rotation.z = Math.sin(t * 1.1) * 0.25; }); },
  awan(root, x, z, yaw, dyn) { const g = group(root, [x, 0, z]); const cm = M('#ffffff', { roughness: 1, transparent: true, opacity: 0.92 }); const cl = []; for (let c = 0; c < 4; c++) { const cg = group(g, [c * 14 - 20, 22 + (c % 2) * 4, -c * 6]); for (let i = 0; i < 5; i++) mesh(new THREE.SphereGeometry(2 + (i % 3), 12, 10), cm, cg, [i * 2.2 - 4, Math.sin(i) * 0.8, 0], [0, 0, 0], [1.3, 0.8, 1], false); cl.push(cg); } dyn && dyn.push((t) => cl.forEach((c, i) => { c.position.x = ((i * 14 - 20 + t * 0.6) % 60) - 10; })); },
  // ---------- animals on land ----------
  ayam(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw); const hens = []; for (let i = 0; i < 3; i++) { const h = group(g, [i * 0.6 - 0.6, 0, (i % 2) * 0.5]); mesh(new THREE.SphereGeometry(0.18, 12, 10), M(i ? '#f4f1ea' : '#b5482a'), h, [0, 0.3, 0], [0, 0, 0], [1, 0.9, 1.3]); mesh(new THREE.SphereGeometry(0.1, 10, 8), M(i ? '#f4f1ea' : '#b5482a'), h, [0, 0.5, 0.18]); mesh(new THREE.ConeGeometry(0.03, 0.08, 6), M('#f2a03a'), h, [0, 0.5, 0.3], [Math.PI / 2, 0, 0]); mesh(new THREE.BoxGeometry(0.03, 0.06, 0.06), M('#e3262e'), h, [0, 0.6, 0.18]); mesh(new THREE.ConeGeometry(0.1, 0.2, 6), M('#2a2a30'), h, [0, 0.42, -0.24], [-0.8, 0, 0]); for (const sx of [-1, 1]) mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 5), M('#f2a03a'), h, [sx * 0.05, 0.08, 0]); hens.push(h); } dyn && dyn.push((t) => hens.forEach((h, i) => { const p = Math.max(0, Math.sin(t * 3 + i * 2)); h.rotation.x = p * 0.5; h.position.x = i * 0.6 - 0.6 + Math.sin(t * 0.3 + i) * 0.4; })); },
  kambing(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw); const c = M('#f2ece0', { roughness: 1 }); mesh(new THREE.CapsuleGeometry(0.22, 0.5, 6, 10), c, g, [0, 0.6, 0], [Math.PI / 2, 0, 0]); const hd = group(g, [0, 0.78, 0.42]); mesh(new THREE.SphereGeometry(0.15, 10, 8), c, hd, [0, 0, 0.05], [0, 0, 0], [0.8, 0.9, 1.3]); for (const sx of [-1, 1]) { mesh(new THREE.ConeGeometry(0.03, 0.18, 6), M('#8a7a5a'), hd, [sx * 0.07, 0.15, -0.02], [-0.5, 0, 0]); mesh(new THREE.BoxGeometry(0.12, 0.04, 0.06), c, hd, [sx * 0.15, 0.02, 0]); } mesh(new THREE.ConeGeometry(0.03, 0.1, 6), M('#d8d0c0'), hd, [0, -0.12, 0.12], [Math.PI, 0, 0]); for (const [a, b] of [[-0.12, 0.25], [0.12, 0.25], [-0.12, -0.25], [0.12, -0.25]]) mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.4, 6), c, g, [a, 0.2, b]); dyn && dyn.push((t) => { hd.rotation.x = Math.max(0, Math.sin(t * 0.8)) * 0.7; }); },
  sapi(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw); const c = M('#f4f1ea', { roughness: 1, map: canvasTex(64, 64, (q, w, h) => { q.fillStyle = '#f4f1ea'; q.fillRect(0, 0, w, h); q.fillStyle = '#2a2a30'; for (const [a, b, r] of [[14, 20, 10], [44, 40, 12], [30, 10, 7], [50, 14, 6]]) { q.beginPath(); q.arc(a, b, r, 0, 7); q.fill(); } }) }); mesh(new THREE.CapsuleGeometry(0.38, 0.9, 6, 12), c, g, [0, 0.95, 0], [Math.PI / 2, 0, 0]); const hd = group(g, [0, 1.1, 0.8]); mesh(new THREE.BoxGeometry(0.34, 0.36, 0.46), c, hd, [0, 0, 0.08]); mesh(new THREE.BoxGeometry(0.3, 0.2, 0.12), M('#f2b6b6'), hd, [0, -0.08, 0.34]); for (const sx of [-1, 1]) mesh(new THREE.ConeGeometry(0.04, 0.16, 6), M('#e9e1d3'), hd, [sx * 0.16, 0.24, -0.06]); for (const [a, b] of [[-0.2, 0.45], [0.2, 0.45], [-0.2, -0.45], [0.2, -0.45]]) mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.6, 8), c, g, [a, 0.3, b]); dyn && dyn.push((t) => { hd.rotation.x = Math.max(0, Math.sin(t * 0.5)) * 0.5; hd.rotation.y = Math.sin(t * 0.3) * 0.2; }); },
  monyet(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw); const c = M('#8a6a4a', { roughness: 1 }); const body = group(g, [0, 0, 0]); mesh(new THREE.SphereGeometry(0.2, 12, 10), c, body, [0, 0.35, 0], [0, 0, 0], [1, 1.2, 0.9]); mesh(new THREE.SphereGeometry(0.15, 12, 10), c, body, [0, 0.66, 0.04]); mesh(new THREE.SphereGeometry(0.09, 10, 8), M('#e2b48a'), body, [0, 0.63, 0.15], [0, 0, 0], [1.2, 0.9, 0.6]); for (const sx of [-1, 1]) mesh(new THREE.SphereGeometry(0.05, 8, 6), M('#e2b48a'), body, [sx * 0.15, 0.68, 0]); const tail = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.25, -0.18), new THREE.Vector3(0, 0.1, -0.45), new THREE.Vector3(0, 0.45, -0.6)]); mesh(new THREE.TubeGeometry(tail, 10, 0.025, 5), c, body, [0, 0, 0], [0, 0, 0], [1, 1, 1], false); dyn && dyn.push((t) => { body.position.y = Math.max(0, Math.sin(t * 4)) * 0.12; body.rotation.y = Math.sin(t * 0.7) * 0.6; }); },
  kuda(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw); const hm = M('#6b3f22', { roughness: 0.8 }); mesh(new THREE.CapsuleGeometry(0.3, 1.0, 6, 12), hm, g, [0, 1.3, 0], [Math.PI / 2, 0, 0]); const nk = group(g, [0, 1.55, 0.6]); nk.rotation.x = -0.6; mesh(new THREE.CapsuleGeometry(0.15, 0.55, 6, 10), hm, nk, [0, 0.32, 0]); mesh(new THREE.CapsuleGeometry(0.13, 0.38, 6, 10), hm, nk, [0, 0.66, 0.2], [1.4, 0, 0]); box(nk, 0.06, 0.55, 0.12, '#1b1210', [0, 0.38, -0.13]); const legs = []; for (const [lx, lz] of [[-0.18, 0.5], [0.18, 0.5], [-0.18, -0.5], [0.18, -0.5]]) { const L = group(g, [lx, 1.1, lz]); mesh(new THREE.CylinderGeometry(0.06, 0.05, 1.05, 8), hm, L, [0, -0.52, 0]); legs.push(L); } dyn && dyn.push((t) => { nk.rotation.x = -0.6 + Math.max(0, Math.sin(t * 0.6)) * 0.6; legs.forEach((L, i) => L.rotation.x = Math.sin(t * 0.8 + i) * 0.05); }); },
  // ---------- life in the water ----------
  bebek(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw); const ducks = []; for (let i = 0; i < 4; i++) { const d = group(g, [i * 0.7 - 1, 0, (i % 2) * 0.5]); mesh(new THREE.SphereGeometry(0.17, 12, 10), M(i ? '#f4f1ea' : '#7a5a3a'), d, [0, 0.16, 0], [0, 0, 0], [1, 0.8, 1.4]); mesh(new THREE.SphereGeometry(0.09, 10, 8), M(i ? '#f4f1ea' : '#2f6a3a'), d, [0, 0.36, 0.17]); mesh(new THREE.BoxGeometry(0.07, 0.03, 0.1), M('#f2a03a'), d, [0, 0.34, 0.28]); ducks.push(d); } dyn && dyn.push((t) => ducks.forEach((d, i) => { d.position.x = i * 0.7 - 1 + Math.sin(t * 0.4 + i) * 0.6; d.position.y = Math.sin(t * 2 + i) * 0.02; d.rotation.y = Math.cos(t * 0.4 + i) > 0 ? 0.3 : -0.3; })); },
  ikan(root, x, z, yaw, dyn) { const g = group(root, [x, 0, z]); const fish = []; for (let i = 0; i < 3; i++) { const f = group(g, [0, 0, 0]); mesh(new THREE.SphereGeometry(0.16, 10, 8), M(['#ff9a3c', '#c0c8d2', '#4da3ff'][i], { roughness: 0.3, metalness: 0.3 }), f, [0, 0, 0], [0, 0, 0], [0.5, 0.6, 1.4]); mesh(new THREE.ConeGeometry(0.1, 0.18, 4), M(['#ff9a3c', '#c0c8d2', '#4da3ff'][i]), f, [0, 0, -0.28], [-Math.PI / 2, 0, 0], [1, 1, 0.3]); fish.push({ f, i }); } dyn && dyn.push((t) => fish.forEach(({ f, i }) => { const u = ((t * 0.45 + i / 3) % 1); f.visible = u < 0.35; const v = u / 0.35; f.position.set(i * 1.6 - 1.6 + v * 1.4, Math.sin(Math.PI * v) * 1.3 - 0.2, 0); f.rotation.x = -Math.cos(Math.PI * v) * 1.1; })); },
  lumba(root, x, z, yaw, dyn) { const g = group(root, [x, 0, z]); const dol = []; for (let i = 0; i < 2; i++) { const d = group(g, [0, 0, 0]); const c = M('#6f8aa0', { roughness: 0.35 }); mesh(new THREE.CapsuleGeometry(0.35, 1.6, 6, 12), c, d, [0, 0, 0], [Math.PI / 2, 0, 0]); mesh(new THREE.ConeGeometry(0.12, 0.5, 6), c, d, [0, 0, 1.25], [Math.PI / 2, 0, 0]); mesh(new THREE.ConeGeometry(0.18, 0.45, 4), c, d, [0, 0.42, 0], [0, 0, 0], [0.3, 1, 1]); mesh(new THREE.BoxGeometry(0.8, 0.06, 0.3), c, d, [0, 0, -1.1]); dol.push({ d, i }); } dyn && dyn.push((t) => dol.forEach(({ d, i }) => { const u = ((t * 0.3 + i * 0.5) % 1); d.visible = u < 0.45; const v = u / 0.45; d.position.set(i * 3 - 2 + v * 5, Math.sin(Math.PI * v) * 2.4 - 0.6, i * 2); d.rotation.x = -Math.cos(Math.PI * v) * 0.9; d.rotation.y = Math.PI / 2; })); },
  penyu(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw); mesh(new THREE.SphereGeometry(0.4, 14, 10), M('#4f7a42', { roughness: 0.7 }), g, [0, 0.15, 0], [0, 0, 0], [1, 0.4, 1.2]); mesh(new THREE.SphereGeometry(0.13, 10, 8), M('#8aa86a'), g, [0, 0.15, 0.55]); const fl = []; for (const [a, b] of [[-0.4, 0.25], [0.4, 0.25], [-0.32, -0.3], [0.32, -0.3]]) fl.push(mesh(new THREE.BoxGeometry(0.32, 0.04, 0.14), M('#8aa86a'), g, [a, 0.1, b])); dyn && dyn.push((t) => { fl.forEach((f, i) => f.rotation.y = Math.sin(t * 2 + i) * 0.4); g.position.x = x + Math.sin(t * 0.15) * 1.5; }); },
  kapal_layar(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw); box(g, 1.6, 0.6, 5, '#f4f1ea', [0, 0.3, 0], [0, 0, 0], { round: true }); cyl(g, 0.06, 0.06, 6, '#8b5a3c', [0, 3.3, 0.2]); mesh(new THREE.PlaneGeometry(2.4, 4.2), M('#ffffff', { side: THREE.DoubleSide }), g, [0, 3.5, -0.7], [0, Math.PI / 2, 0]); dyn && dyn.push((t) => { g.rotation.z = Math.sin(t * 0.9) * 0.05; g.position.y = Math.sin(t * 1.1) * 0.08; }); },
  transpadang(root, x, z, yaw, dyn) { // city bus with a "TRANS PADANG" livery (generic shapes)
    const g = g0(root, x, z, yaw + Math.PI / 2); box(g, 2.5, 2.9, 11, M('#2f6fb8', { roughness: 0.35 }), [0, 1.85, 0], [0, 0, 0], { round: true }); box(g, 2.52, 0.5, 11.02, '#f2c94c', [0, 0.75, 0]);
    box(g, 2.54, 1.0, 9.4, M('#1f2a36', { roughness: 0.1, metalness: 0.4 }), [0, 2.35, -0.3]); box(g, 2.2, 1.2, 0.05, M('#1f2a36', { roughness: 0.1 }), [0, 2.3, 5.5]);
    const lt = canvasTex(512, 64, (c, w, h) => { c.fillStyle = '#2f6fb8'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffffff'; c.font = 'bold 44px sans-serif'; c.textAlign = 'center'; c.fillText('TRANS PADANG', w / 2, 48); });
    for (const sx of [-1, 1]) { const m = mesh(new THREE.PlaneGeometry(4.5, 0.55), new THREE.MeshStandardMaterial({ map: lt }), g, [sx * 1.27, 1.45, 0.5], [0, sx * Math.PI / 2, 0]); m.castShadow = false; }
    const rt = canvasTex(256, 48, (c, w, h) => { c.fillStyle = '#111'; c.fillRect(0, 0, w, h); c.fillStyle = '#ffb000'; c.font = 'bold 30px monospace'; c.fillText('KORIDOR 1', 20, 36); }); mesh(new THREE.PlaneGeometry(1.8, 0.32), new THREE.MeshBasicMaterial({ map: rt }), g, [0, 3.05, 5.53]);
    for (const zz of [3.6, -3.6]) for (const xx of [-1.15, 1.15]) wheelV(g, xx, zz, 0.5);
    box(g, 0.05, 1.9, 1.1, '#9fb7c9', [1.27, 1.6, 2.8]);
    for (const xx of [-0.8, 0.8]) box(g, 0.3, 0.15, 0.05, new THREE.MeshBasicMaterial({ color: '#fff4d6' }), [xx, 0.9, 5.52]);
  },
  bendi(root, x, z, yaw, dyn) { // horse-drawn cart (bendi)
    const g = g0(root, x, z, yaw); const cart = group(g, [0, 0, -1.2]);
    box(cart, 1.3, 0.12, 1.5, '#8b2a1a', [0, 0.9, 0]); box(cart, 1.3, 0.6, 0.08, '#8b2a1a', [0, 1.25, -0.72]); for (const sx of [-1, 1]) { mesh(new THREE.TorusGeometry(0.55, 0.05, 6, 20), M('#5a3c28'), cart, [sx * 0.75, 0.55, 0], [0, Math.PI / 2, 0]); box(cart, 0.05, 1.2, 0.05, '#f2c94c', [sx * 0.6, 1.5, 0.6]); }
    mesh(new THREE.BoxGeometry(1.5, 0.06, 1.7), M('#c0392b'), cart, [0, 2.1, 0]); for (let i = 0; i < 6; i++) mesh(new THREE.SphereGeometry(0.04, 8, 6), M('#f2c94c'), cart, [-0.6 + i * 0.24, 2.05, 0.85]);
    for (const sx of [-1, 1]) box(g, 0.05, 0.05, 1.8, '#5a3c28', [sx * 0.35, 0.95, 0.4]);
    const horse = group(g, [0, 0, 1.4]); const hm = M('#7a4a2a', { roughness: 0.8 });
    mesh(new THREE.CapsuleGeometry(0.28, 0.9, 6, 12), hm, horse, [0, 1.25, 0], [Math.PI / 2, 0, 0]); const neck = group(horse, [0, 1.45, 0.55]); neck.rotation.x = -0.6; mesh(new THREE.CapsuleGeometry(0.14, 0.5, 6, 10), hm, neck, [0, 0.3, 0]); mesh(new THREE.CapsuleGeometry(0.12, 0.35, 6, 10), hm, neck, [0, 0.62, 0.18], [1.4, 0, 0]);
    box(neck, 0.06, 0.5, 0.12, '#2a1a10', [0, 0.35, -0.12]); const legs = [];
    for (const [lx, lz] of [[-0.18, 0.45], [0.18, 0.45], [-0.18, -0.45], [0.18, -0.45]]) { const L = group(horse, [lx, 1.05, lz]); mesh(new THREE.CylinderGeometry(0.06, 0.05, 1.0, 8), hm, L, [0, -0.5, 0]); box(L, 0.12, 0.08, 0.14, '#1b1b1e', [0, -1.0, 0.02]); legs.push(L); }
    mesh(new THREE.ConeGeometry(0.08, 0.5, 8), M('#2a1a10'), horse, [0, 1.25, -0.7], [-2.4, 0, 0]);
    dyn && dyn.push((t) => { legs.forEach((L, i) => { L.rotation.x = Math.sin(t * 2 + (i % 2 ? Math.PI : 0) + (i > 1 ? 1 : 0)) * 0.12; }); neck.rotation.x = -0.6 + Math.sin(t * 1.3) * 0.05; });
  },
  kasir(root, x, z, yaw) { const g = g0(root, x, z, yaw); box(g, 1.6, 1.0, 0.6, '#e9e1d3', [0, 0.5, 0]); box(g, 1.7, 0.05, 0.7, '#8b5a3c', [0, 1.02, 0]); box(g, 0.35, 0.12, 0.3, '#2a2a2e', [-0.4, 1.1, 0]); box(g, 0.3, 0.22, 0.03, '#1b1b1e', [-0.4, 1.3, -0.08], [-0.3, 0, 0]); mesh(new THREE.PlaneGeometry(0.26, 0.17), M('#6fb8e8', { emissive: '#6fb8e8', emissiveIntensity: 0.5 }), g, [-0.4, 1.31, -0.06], [-0.3 + Math.PI, 0, 0]); box(g, 0.25, 0.08, 0.2, '#c9ccd2', [0.4, 1.08, 0]); },
  etalase(root, x, z, yaw) { const g = g0(root, x, z, yaw); box(g, 1.8, 0.5, 0.6, '#8b5a3c', [0, 0.25, 0]); box(g, 1.8, 0.7, 0.6, M('#dff0f7', { transparent: true, opacity: 0.35, roughness: 0.05 }), [0, 0.85, 0]); for (let i = 0; i < 8; i++) mesh(new THREE.SphereGeometry(0.08, 10, 8), M(['#e9b44c', '#c0392b', '#6b8f5a', '#f4f1ea'][i % 4]), g, [-0.7 + (i % 4) * 0.46, 0.6 + Math.floor(i / 4) * 0.3, 0]); },
  tong_sampah(root, x, z, yaw) { const g = g0(root, x, z, yaw); [['#2f8f4e', -0.3], ['#e9b44c', 0.3]].forEach(([c, xx]) => { cyl(g, 0.22, 0.2, 0.75, c, [xx, 0.38, 0], 14); cyl(g, 0.24, 0.24, 0.06, '#2a2a2e', [xx, 0.78, 0], 14); }); },
  lampu_lalu_lintas(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw); cyl(g, 0.07, 0.08, 3.4, '#2a2a2e', [0, 1.7, 0], 8); box(g, 0.35, 1.0, 0.3, '#1b1b1e', [0, 3.3, 0.15]); const ls = ['#ff3b30', '#ffcc00', '#34c759'].map((c, i) => mesh(new THREE.SphereGeometry(0.1, 12, 8), new THREE.MeshBasicMaterial({ color: c }), g, [0, 3.62 - i * 0.32, 0.31])); dyn && dyn.push((t) => { const k = Math.floor((t % 12) / 4); ls.forEach((l, i) => { l.material.color.set(i === [2, 1, 0][k] ? ['#ff3b30', '#ffcc00', '#34c759'][i] : '#333'); }); }); },
  bendera(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw); cyl(g, 0.04, 0.05, 4.5, '#cfcfd4', [0, 2.25, 0], 8); const f = group(g, [0, 4.1, 0]); box(f, 1.2, 0.35, 0.02, '#e3262e', [0.62, 0.17, 0]); box(f, 1.2, 0.35, 0.02, '#f4f4f2', [0.62, -0.18, 0]); dyn && dyn.push((t) => { f.rotation.y = Math.sin(t * 2) * 0.25; }); },
  tikar(root, x, z, yaw) { const g = g0(root, x, z, yaw); const m = mesh(new THREE.PlaneGeometry(1.8, 1.4), M('#e9c46a', { map: tex(64, 64, (c, w, h) => { c.fillStyle = '#e9c46a'; c.fillRect(0, 0, w, h); c.fillStyle = '#c0392b'; for (let i = 0; i < w; i += 8) c.fillRect(i, 0, 3, h); }, 3, 3) }), g, [0, 0.01, 0], [-Math.PI / 2, 0, 0]); m.castShadow = false; box(g, 0.35, 0.25, 0.25, '#8b5a3c', [0.5, 0.13, 0.3]); cyl(g, 0.12, 0.1, 0.1, '#f4f1ea', [-0.4, 0.05, -0.2], 14); },
  kursi_roda(root, x, z, yaw) { const g = g0(root, x, z, yaw); for (const sx of [-1, 1]) { mesh(new THREE.TorusGeometry(0.3, 0.025, 6, 20), M('#2a2a2e'), g, [sx * 0.3, 0.32, 0], [0, Math.PI / 2, 0]); box(g, 0.03, 0.5, 0.03, '#9aa0a8', [sx * 0.25, 0.75, -0.2]); } box(g, 0.5, 0.06, 0.45, '#2f5d82', [0, 0.5, 0]); box(g, 0.5, 0.45, 0.05, '#2f5d82', [0, 0.78, -0.22]); },
  tabung_gas(root, x, z, yaw) { const g = g0(root, x, z, yaw); [0, 0.38].forEach((xx) => { cyl(g, 0.15, 0.15, 0.45, '#5aa04a', [xx, 0.25, 0], 16); cyl(g, 0.05, 0.05, 0.1, '#c9ccd2', [xx, 0.53, 0], 8); }); },
  papan_tulis(root, x, z, yaw) { const g = g0(root, x, z, yaw); for (const sx of [-1, 1]) box(g, 0.05, 1.8, 0.05, '#9aa0a8', [sx * 0.75, 0.9, 0]); box(g, 1.6, 1.0, 0.04, '#f4f4f2', [0, 1.3, 0]); box(g, 1.66, 1.06, 0.03, '#9aa0a8', [0, 1.3, -0.02]); for (let i = 0; i < 4; i++) box(g, 0.6 + (i % 2) * 0.4, 0.03, 0.01, ['#2f5d82', '#c0392b'][i % 2], [-0.2, 1.6 - i * 0.18, 0.03]); },
  rak_buku(root, x, z, yaw) { const g = g0(root, x, z, yaw); box(g, 1.2, 1.9, 0.35, '#7a5236', [0, 0.95, 0]); for (let r = 0; r < 4; r++) { box(g, 1.1, 0.03, 0.32, '#5a3c28', [0, 0.25 + r * 0.45, 0.02]); for (let i = 0; i < 9; i++) box(g, 0.08, 0.3, 0.24, ['#c0392b', '#2f5d82', '#e9b44c', '#6b8f5a', '#f4f1ea'][(i + r) % 5], [-0.48 + i * 0.12, 0.42 + r * 0.45, 0.04]); } },
  kulkas(root, x, z, yaw) { const g = g0(root, x, z, yaw); box(g, 0.7, 1.7, 0.65, '#e9e9ec', [0, 0.85, 0], [0, 0, 0], { round: true }); box(g, 0.66, 0.02, 0.02, '#9aa0a8', [0, 1.15, 0.33]); box(g, 0.03, 0.3, 0.03, '#9aa0a8', [0.28, 1.4, 0.35]); box(g, 0.03, 0.4, 0.03, '#9aa0a8', [0.28, 0.75, 0.35]); },
  becak(root, x, z, yaw) { const g = g0(root, x, z, yaw); box(g, 1.0, 0.6, 0.8, '#c0392b', [0, 0.75, 0.3], [0, 0, 0], { round: true }); box(g, 1.0, 0.8, 0.1, '#c0392b', [0, 1.2, -0.05]); mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.0, 12, 1, true, 0, Math.PI), M('#1e3a5a', { side: THREE.DoubleSide }), g, [0, 1.45, 0.3], [0, 0, Math.PI / 2]); for (const s of [-0.5, 0.5]) mesh(new THREE.TorusGeometry(0.3, 0.03, 6, 16), M('#1b1b1e'), g, [s, 0.3, 0.3], [0, Math.PI / 2, 0]); mesh(new THREE.TorusGeometry(0.3, 0.03, 6, 16), M('#1b1b1e'), g, [0, 0.3, -1.0], [0, Math.PI / 2, 0]); box(g, 0.05, 0.05, 1.1, '#333', [0, 0.6, -0.5]); box(g, 0.25, 0.05, 0.25, '#1b1b1e', [0, 1.0, -0.9]); },
  kereta(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw + Math.PI / 2); for (let c = 0; c < 3; c++) { const car = group(g, [0, 0, c * -7.4]); box(car, 2.7, 3.0, 7.2, c ? '#e9e9ec' : '#c0392b', [0, 1.9, 0], [0, 0, 0], { round: true }); box(car, 2.72, 0.35, 7.22, c ? '#c0392b' : '#f4f1ea', [0, 1.1, 0]); for (let w = 0; w < 5; w++) box(car, 2.74, 0.8, 0.9, '#2b3440', [0, 2.3, -2.8 + w * 1.4]); } dyn && dyn.push((t) => { g.children.forEach(() => { }); g.position.z = z + Math.sin(t * 0.15) * 2; }); },
  perahu(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw, -0.15); box(g, 3.2, 0.5, 1.1, '#2f8f5a', [0, 0.25, 0], [0, 0, 0], { round: true }); for (const s of [-1, 1]) mesh(new THREE.ConeGeometry(0.55, 0.9, 4), M('#2f8f5a'), g, [s * 1.9, 0.35, 0], [0, 0, -s * Math.PI / 2], [1, 1, 0.9]); box(g, 0.08, 0.6, 0.08, '#6b4a32', [0.3, 0.8, 0]); dyn && dyn.push((t) => { g.position.y = -0.15 + Math.sin(t * 1.2 + x) * 0.05; g.rotation.z = Math.sin(t + x) * 0.04; }); },
  speedboat(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw, -0.15); box(g, 1.6, 0.6, 4.2, M('#f6f6f4', { roughness: 0.3 }), [0, 0.3, 0], [0, 0, 0], { round: true }); mesh(new THREE.ConeGeometry(0.8, 1.4, 4), M('#f6f6f4'), g, [0, 0.35, 2.7], [Math.PI / 2, Math.PI / 4, 0], [1, 1, 0.55]); box(g, 1.6, 0.1, 4.2, '#c0392b', [0, 0.45, 0]); box(g, 1.3, 0.4, 0.05, M('#9fd3f0', { transparent: true, opacity: 0.5 }), [0, 0.85, 0.7], [-0.4, 0, 0]); box(g, 0.4, 0.6, 0.4, '#2a2a2e', [0, 0.5, -2.2]); dyn && dyn.push((t) => { g.position.y = -0.15 + Math.sin(t * 1.5 + z) * 0.06; }); },
  jetski(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw, -0.1); box(g, 0.9, 0.45, 2.4, M('#f2c94c', { roughness: 0.3 }), [0, 0.3, 0], [0, 0, 0], { round: true }); box(g, 0.5, 0.25, 0.9, '#1b1b1e', [0, 0.6, -0.3]); box(g, 0.7, 0.06, 0.06, '#1b1b1e', [0, 0.95, 0.5]); box(g, 0.08, 0.4, 0.08, '#1b1b1e', [0, 0.75, 0.5]); dyn && dyn.push((t) => { g.position.y = -0.1 + Math.sin(t * 1.7 + x) * 0.05; }); },
  ferry(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw + Math.PI / 2, -0.4); box(g, 6, 2.2, 24, '#f6f6f4', [0, 1.1, 0], [0, 0, 0], { round: true }); box(g, 6.05, 0.5, 24.05, '#2f5d82', [0, 0.4, 0]); box(g, 5, 2.4, 14, '#f6f6f4', [0, 3.4, -2]); box(g, 5.05, 0.7, 13.6, '#2b3440', [0, 3.7, -2]); box(g, 3.6, 1.8, 5, '#f6f6f4', [0, 5.5, -4]); cyl(g, 0.6, 0.7, 2.4, '#c0392b', [0, 7.4, -6]); dyn && dyn.push((t) => { g.position.y = -0.4 + Math.sin(t * 0.7) * 0.08; }); },
  pinisi(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw + Math.PI / 2, -0.3); box(g, 3.2, 1.6, 12, '#6b4a32', [0, 0.8, 0], [0, 0, 0], { round: true }); mesh(new THREE.ConeGeometry(1.6, 3, 4), M('#6b4a32'), g, [0, 1.0, 7.2], [Math.PI / 2, Math.PI / 4, 0], [1, 1, 0.5]); box(g, 3.0, 0.3, 11.6, '#a97c52', [0, 1.65, 0]); box(g, 2.4, 1.2, 3.6, '#8b5a3c', [0, 2.3, -3.6]); for (const zz of [2.5, -1]) { cyl(g, 0.1, 0.12, 9, '#5a3c28', [0, 6, zz], 8); mesh(new THREE.PlaneGeometry(0.1, 1), M('#f4ecd8', { side: THREE.DoubleSide }), g, [0, 6, zz + 1.6], [0, Math.PI / 2, 0], [1, 1, 1]); const sail = new THREE.Shape(); sail.moveTo(0, 0); sail.lineTo(3.2, 0); sail.lineTo(0, 6); sail.closePath(); mesh(new THREE.ShapeGeometry(sail), M('#f4ecd8', { side: THREE.DoubleSide }), g, [0, 2.4, zz], [0, -Math.PI / 2, 0]); } dyn && dyn.push((t) => { g.position.y = -0.3 + Math.sin(t * 0.8) * 0.1; g.rotation.z = Math.sin(t * 0.6) * 0.03; }); },
  pesawat(root, x, z, yaw, dyn) { const g = g0(root, x, z, 0, 14); const w = M('#f4f4f2', { roughness: 0.3 }); cyl(g, 0.9, 0.9, 14, w, [0, 0, 0], 14, [Math.PI / 2, 0, 0]); mesh(new THREE.ConeGeometry(0.9, 2.4, 14), w, g, [0, 0, 8.2], [Math.PI / 2, 0, 0]); mesh(new THREE.ConeGeometry(0.9, 3, 14), w, g, [0, 0.2, -8.5], [-Math.PI / 2, 0, 0]); box(g, 16, 0.25, 2.6, w, [0, -0.2, 0.5]); box(g, 0.25, 3, 2, '#c0392b', [0, 1.8, -8]); box(g, 5, 0.2, 1.4, w, [0, 0.4, -8]); for (const s of [-1, 1]) cyl(g, 0.45, 0.45, 1.8, '#cfd2d6', [s * 4, -0.6, 1.2], 12, [Math.PI / 2, 0, 0]); dyn && dyn.push((t) => { const u = ((t * 0.04) % 1); g.position.set(x - 60 + u * 120, 8 + u * 4, z); g.rotation.set(-0.08, Math.PI / 2, 0); }); },
  helikopter(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw, 6); mesh(new THREE.SphereGeometry(1.1, 16, 12), M('#2f5d82', { roughness: 0.3 }), g, [0, 0, 0], [0, 0, 0], [1, 0.85, 1.5]); cyl(g, 0.15, 0.25, 3.2, '#2f5d82', [0, 0.2, -2.4], 10, [Math.PI / 2, 0, 0]); box(g, 0.1, 0.8, 0.5, '#2f5d82', [0, 0.6, -3.9]); for (const s of [-1, 1]) box(g, 0.08, 0.08, 2.2, '#333', [s * 0.6, -1.0, 0]); const rot = group(g, [0, 1.0, 0]); for (let i = 0; i < 2; i++) box(rot, 6.4, 0.04, 0.22, '#1b1b1e', [0, 0, 0], [0, i * Math.PI / 2, 0]); dyn && dyn.push((t) => { rot.rotation.y = t * 24; g.position.y = 6 + Math.sin(t * 0.8) * 0.4; g.rotation.y = yaw + Math.sin(t * 0.3) * 0.3; }); },
  balon_udara(root, x, z, yaw, dyn) { const g = g0(root, x, z, 0, 6.5); const env = mesh(new THREE.SphereGeometry(2.4, 18, 14), M('#e94b3c', { roughness: 0.6 }), g, [0, 2.6, 0], [0, 0, 0], [1, 1.15, 1]); for (let i = 0; i < 6; i++) box(g, 0.25, 5.6, 0.05, ['#f2c94c', '#3a8fd1'][i % 2], [Math.cos(i * 1.05) * 2.3, 2.6, Math.sin(i * 1.05) * 2.3], [0, -i * 1.05, 0]); box(g, 1, 0.8, 1, '#8b5a3c', [0, -0.4, 0]); for (const [a, b] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]]) box(g, 0.02, 1.4, 0.02, '#5a3c28', [a, 0.6, b]); dyn && dyn.push((t) => { g.position.y = 6.5 + Math.sin(t * 0.4) * 0.6; }); },
  drone(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw, 2.6); box(g, 0.25, 0.08, 0.25, '#2a2a2e', [0, 0, 0]); const ps = []; for (const [a, b] of [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]]) { box(g, 0.32, 0.02, 0.02, '#2a2a2e', [a / 2, 0, b / 2], [0, Math.atan2(a, b), 0]); const p = group(g, [a, 0.05, b]); box(p, 0.2, 0.005, 0.03, '#888', [0, 0, 0]); ps.push(p); } box(g, 0.06, 0.06, 0.06, '#111', [0, -0.07, 0.1]); dyn && dyn.push((t) => { ps.forEach(p => p.rotation.y = t * 40); g.position.y = 2.6 + Math.sin(t * 1.3) * 0.15; g.position.x = x + Math.sin(t * 0.5) * 0.4; }); },
});
export const PROP_NAMES = Object.keys(PROPS);
export const BG = new Set(['gedung_kaca', 'apartemen', 'rumah_genteng', 'masjid_kubah', 'menara_air', 'sekolah', 'pabrik']);
export const FAR = new Set(['lumba', 'kapal_layar', 'sapi', 'kuda', 'transpadang', 'bendi', 'mobil', 'taksi', 'pickup', 'ambulans', 'bus', 'truk', 'kereta', 'ferry', 'pinisi', 'speedboat', 'perahu', 'jetski']);
export const SKY = new Set(['burung', 'layangan', 'awan', 'pesawat', 'helikopter', 'balon_udara']);
export const TALL = new Set(['kambing', 'kupu', 'ikan', 'bebek', 'penyu', 'monyet', 'ayam', 'kasir', 'etalase', 'lampu_lalu_lintas', 'bendera', 'papan_tulis', 'rak_buku', 'kulkas', 'kursi_roda', 'drone', 'becak', 'angkot', 'sate_padang', 'balon', 'payung', 'gitar', 'lampu', 'tanaman', 'bunga', 'sepeda', 'tenda', 'piano', 'kipas', 'gerobak', 'motor', 'lampion', 'akuarium', 'tv']);
// place the chosen props around the characters: low ones in front/side, tall ones behind
export function addSceneProps(scene, names, P, groundY = 0, time = 'noon') {
  const list = (names || []).filter(n => PROPS[n]).slice(0, 5); if (!list.length) return () => { };
  const root = group(scene, [0, groundY, 0]); const dyn = [];
  const a = P[0], b = P[1] || [a[0] + 0.6, 0, a[2] + 1.0];
  const ax = [b[0] - a[0], b[2] - a[2]]; const L = Math.hypot(ax[0], ax[1]) || 1; ax[0] /= L; ax[1] /= L;
  const pp = [-ax[1], ax[0]], m = [(a[0] + b[0]) / 2, (a[2] + b[2]) / 2];
  // cameras mostly sit on the +pp / -ax side, so tall props go to the far side
  const at = (o, u, v) => [o[0] + ax[0] * u + pp[0] * v, o[1] + ax[1] * u + pp[1] * v];
  const A2 = [a[0], a[2]], B2 = [b[0], b[2]];
  const slots = { back: [at(m, 0.3, -1.4), at(B2, 0.9, -0.8)], low: [at(B2, 1.0, 0.35), at(m, 0.5, -1.0), at(A2, -0.7, -0.7)], far: [at(m, -1.5, -6.5), at(m, 5, -8), at(m, -7, -9)], bg: [at(m, -4, -30), at(m, 20, -36), at(m, -26, -34)], sky: [at(m, 2, -18), at(m, -8, -22)] };
  for (const n of list) {
    const pool = BG.has(n) ? slots.bg : SKY.has(n) ? slots.sky : FAR.has(n) ? slots.far : TALL.has(n) ? (slots.back.length ? slots.back : slots.low) : (slots.low.length ? slots.low : slots.back);
    const s = pool.shift(); if (!s) break;
    PROPS[n](root, s[0], s[1], Math.atan2(m[0] - s[0], m[1] - s[1]), dyn, time);
  }
  return (t) => dyn.forEach(f => f(t));
}

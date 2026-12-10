// dalam.js — insides of vehicles the characters can get into: tram/train car, city bus, car.
// The vehicle stands still at the origin (front at +z); the world outside the windows scrolls past.
// Walls are inward-facing, so a camera outside the shell still sees in.
import { THREE, RoundedBoxGeometry, M, mesh, group, rng, canvasTex } from './core.js';
import * as KD from './kendaraan.js';

export const DALAM_INFO = { dalamkereta: { inside: true, sit: true }, dalambus: { inside: true, sit: true }, dalammobil: { inside: true, sit: true } };

const PI = Math.PI;
const bx = (p, w, h, d, m, pos, rot = [0, 0, 0], r = 0) => mesh(r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d), typeof m === 'string' ? M(m) : m, p, pos, rot);
const cy = (p, r1, r2, h, m, pos, rot = [0, 0, 0], seg = 14) => mesh(new THREE.CylinderGeometry(r1, r2, h, seg), typeof m === 'string' ? M(m) : m, p, pos, rot);
const glowM = (c, k = 1) => M(c, { emissive: c, emissiveIntensity: k, roughness: 0.4 });
const kacaB = () => new THREE.MeshPhysicalMaterial({ color: '#cfe4ee', roughness: 0.04, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide });
// an inward-facing wall plane (seen from inside only)
function dinding(p, w, h, m, pos, rotY) { const o = mesh(new THREE.PlaneGeometry(w, h), m, p, pos, [0, rotY, 0]); o.castShadow = true; return o; }
// a side wall along z at x = sx*hw with window openings: bands below / above windows and pillars between
function sisiJendela(p, sx, hw, L, y0, y1, y2, H, n, mWall, mFrame, opt = {}) {
  const ry = sx > 0 ? -PI / 2 : PI / 2, x = sx * hw;
  dinding(p, L, y1 - y0, mWall, [x, (y0 + y1) / 2, 0], ry); dinding(p, L, H - y2, mWall, [x, (y2 + H) / 2, 0], ry);
  const step = L / n, wins = [];
  for (let i = 0; i <= n; i++) { const z = -L / 2 + i * step; bx(p, 0.06, y2 - y1, i === 0 || i === n ? 0.2 : 0.16, mWall, [x, (y1 + y2) / 2, z]); }
  for (let i = 0; i < n; i++) { const zc = -L / 2 + (i + 0.5) * step; mesh(new THREE.PlaneGeometry(step - 0.16, y2 - y1), kacaB(), p, [x - sx * 0.01, (y1 + y2) / 2, zc], [0, ry, 0], [1, 1, 1], false);
    bx(p, 0.05, 0.05, step - 0.16, mFrame, [x - sx * 0.03, y1 + 0.02, zc]); bx(p, 0.05, 0.03, step - 0.16, mFrame, [x - sx * 0.03, y1 + (y2 - y1) * 0.55, zc]); wins.push(zc);
    if (opt.tirai) { const t = mesh(new THREE.PlaneGeometry(step - 0.2, 0.28), M(opt.tirai, { side: THREE.DoubleSide, roughness: 0.9 }), p, [x - sx * 0.05, y2 - 0.16, zc], [0, ry, 0], [1, 1, 1], false); t.castShadow = true; } }
  return wins;
}

// ---------- the world outside, scrolling past along -z ----------
function pemandangan(root, dyn, o) {
  const { night, speed = 9, laut = false, kota = true, LEN = 160 } = o; const items = []; const r = rng(o.seed || 7);
  const add = (obj, z0) => { items.push({ obj, z0 }); return obj; };
  // ground strips both sides + road/ballast below
  const gm = M(night ? '#1d2418' : '#6f8f4f', { roughness: 1 }); for (const sx of [-1, 1]) { const g = mesh(new THREE.PlaneGeometry(60, 400), gm, root, [sx * 32, -0.02, 0], [-PI / 2, 0, 0]); g.castShadow = false; }
  const road = mesh(new THREE.PlaneGeometry(4.2, 400), M(night ? '#202226' : '#55575c', { roughness: 1 }), root, [0, -0.01, 0], [-PI / 2, 0, 0]); road.castShadow = false;
  if (laut) { const sea = mesh(new THREE.PlaneGeometry(400, 400), M(night ? '#0c1a33' : '#4f8fb8', { roughness: 0.15, metalness: 0.3 }), root, [-210, -0.3, 0], [-PI / 2, 0, 0]); sea.castShadow = false; const isl = mesh(new THREE.SphereGeometry(22, 24, 12, 0, PI * 2, 0, PI / 2), M(night ? '#122014' : '#4f7f3f', { roughness: 1 }), root, [-120, -2, 40], [0, 0, 0], [1, 0.5, 1]); isl.castShadow = false; }
  const winTex = (seed) => canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#c9c2b6'; g.fillRect(0, 0, w, h); const rr = rng(seed); for (let y = 6; y < h; y += 16) for (let x = 6; x < w; x += 14) { const on = rr() < (night ? 0.55 : 0.1); g.fillStyle = on ? '#ffd98a' : '#3b4656'; g.fillRect(x, y, 8, 10); } });
  for (let i = 0; i < 26; i++) { const sx = laut ? 1 : (i % 2 ? 1 : -1), z0 = -LEN / 2 + i * (LEN / 26) + r() * 3;
    const k = r(); const g = group(root, [sx * (6 + r() * 6), 0, z0]);
    if (kota && k < 0.45) { const h = 5 + r() * 12, w = 4 + r() * 4; const t = winTex(i * 13 + 1); t.repeat.set(Math.round(w / 2), Math.round(h / 3)); const bm = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8, emissive: night ? '#ffffff' : '#000000', emissiveMap: night ? t : null, emissiveIntensity: night ? 0.6 : 0 }); bx(g, w, h, 5, bm, [sx * 2.5, h / 2, 0]); bx(g, w + 0.3, 0.3, 5.3, '#8a8a86', [sx * 2.5, h + 0.15, 0]); }
    else if (k < 0.8) { const s = 0.9 + r() * 0.8; cy(g, 0.15 * s, 0.22 * s, 2.4 * s, '#5a4030', [0, 1.2 * s, 0], [0, 0, 0], 8); const fm = M(night ? '#1c3020' : ['#4f8f3a', '#5f9f44', '#3f7f30'][i % 3], { roughness: 0.9 }); for (let j = 0; j < 3; j++) mesh(new THREE.IcosahedronGeometry(1.1 * s, 1), fm, g, [(r() - 0.5) * s, (2.6 + j * 0.6) * s, (r() - 0.5) * s]); }
    else { const h = 2.2; bx(g, 3, h, 3, M(['#e9dcc4', '#d9c4a1', '#f2e6d0'][i % 3], { roughness: 0.9 }), [0, h / 2, 0]); mesh(new THREE.ConeGeometry(2.4, 1.2, 4), M('#8a3a2a'), g, [0, h + 0.6, 0], [0, PI / 4, 0]); bx(g, 0.6, 0.8, 0.05, glowM(night ? '#ffd98a' : '#3b4656', night ? 1.2 : 0.05), [0, 1.2, sx * -1.52 * 0 + 1.52]); }
    add(g, z0); }
  // poles with wires (both sides)
  for (let i = 0; i < 14; i++) { const z0 = -LEN / 2 + i * (LEN / 14); for (const sx of [-1, 1]) { const g = group(root, [sx * 3.6, 0, z0]); cy(g, 0.09, 0.12, 8, '#8a8680', [0, 4, 0], [0, 0, 0], 8); bx(g, 1.4, 0.08, 0.08, '#5a5650', [0, 7.4, 0]); if (night && i % 2 === 0) { bx(g, 0.5, 0.12, 0.25, glowM('#ffd98a', 2), [-sx * 0.6, 6.6, 0]); } add(g, z0); } }
  for (const sx of [-1, 1]) for (const y of [7.35, 6.9]) { const w = mesh(new THREE.CylinderGeometry(0.012, 0.012, 400, 4), M('#222'), root, [sx * 3.6, y, 0], [PI / 2, 0, 0]); w.castShadow = false; }
  dyn.push((t) => { for (const it of items) { let z = ((it.z0 - t * speed + LEN / 2) % LEN + LEN) % LEN - LEN / 2; it.obj.position.z = z; } });
}

// ---------- interiors ----------
function seatBench(p, pos, yaw, w, warna) { const g = group(p, pos); g.rotation.y = yaw; const sm = M(warna, { roughness: 0.85 });
  bx(g, w, 0.12, 0.48, sm, [0, 0.42, 0.02], [0, 0, 0], 0.04); bx(g, w, 0.5, 0.1, sm, [0, 0.72, -0.24], [-0.1, 0, 0], 0.04); bx(g, w, 0.36, 0.42, M('#5d6168', { metalness: 0.6, roughness: 0.4 }), [0, 0.18, 0]); return g; }
function penumpang(p, pos, yaw, seed) { const g = group(p, pos); g.rotation.y = yaw; const cols = ['#c0392b', '#2f5d82', '#e9b44c', '#6b8f5a', '#f4f1ea', '#8a4f7d', '#3b3b3b'];
  const kulit = ['#f1c9a5', '#d9a47c', '#a86d48'][seed % 3]; bx(g, 0.38, 0.52, 0.24, M(cols[seed % 7], { roughness: 0.9 }), [0, 0.78, -0.05], [0, 0, 0], 0.1); bx(g, 0.36, 0.14, 0.42, M(['#2a2d36', '#3a4a6a', '#5a5048'][seed % 3]), [0, 0.5, 0.12], [0, 0, 0], 0.06);
  for (const sx of [-1, 1]) bx(g, 0.13, 0.42, 0.13, M(['#2a2d36', '#3a4a6a', '#5a5048'][seed % 3]), [sx * 0.1, 0.22, 0.3], [0, 0, 0], 0.05);
  mesh(new THREE.SphereGeometry(0.12, 14, 10), M(kulit), g, [0, 1.16, -0.03]); mesh(new THREE.SphereGeometry(0.125, 14, 10, 0, PI * 2, 0, 1.6), M(['#1b1b1e', '#3b2618', '#2b2b2b'][seed % 3]), g, [0, 1.19, -0.05]);
  if (seed % 3 === 0) { const ph = group(g, [0.06, 0.9, 0.18]); bx(ph, 0.07, 0.12, 0.012, M('#1b1b1e'), [0, 0, 0], [-0.6, 0, 0]); } return g; }
function iklan(p, teks, warna, pos, rotY, w = 1.6) { const t = canvasTex(256, 64, (g, W, H) => { g.fillStyle = warna; g.fillRect(0, 0, W, H); g.fillStyle = '#ffffff'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillText(teks, W / 2, 42); }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshStandardMaterial({ map: t, roughness: 0.6 }), p, pos, [0, rotY, 0], [1, 1, 1], false); }

export function buildDalam(scene, cfg = {}) {
  const kind = cfg.set, time = cfg.time || 'noon', night = time === 'night' || time === 'evening';
  const root = group(scene); const dyn = []; const car = group(root); let bounds = [1.25, 5];
  const lampuIn = (x, z, H, k = 1) => { if (night) { const L = new THREE.PointLight('#fff1cf', 3.2 * k, 7, 2); L.position.set(x, H - 0.25, z); car.add(L); } };
  if (kind === 'dalamkereta') {
    const L = 12, hw = 1.45, H = 2.55, y1 = 0.95, y2 = 2.0; const wall = M('#efe2bf', { roughness: 0.8 }), lower = M('#2f7a5a', { roughness: 0.7 }), frame = M('#c9ccd2', { metalness: 0.8, roughness: 0.3 });
    const fl = mesh(new THREE.PlaneGeometry(hw * 2, L), M('#8a6a4a', { map: canvasTex(64, 256, (g, w, h) => { g.fillStyle = '#8a6a4a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, i * 16, w, 1); } }), roughness: 0.8 }), car, [0, 0.01, 0], [-PI / 2, 0, 0]); fl.receiveShadow = true;
    const ce = mesh(new THREE.PlaneGeometry(hw * 2, L), M('#f4efe2', { roughness: 0.9 }), car, [0, H, 0], [PI / 2, 0, 0]); ce.castShadow = false;
    for (const sx of [-1, 1]) { sisiJendela(car, sx, hw, L, 0, y1, y2, H, 6, wall, frame); dinding(car, L, 0.55, lower, [sx * (hw - 0.005), 0.28, 0], sx > 0 ? -PI / 2 : PI / 2); }
    for (const e of [-1, 1]) { const ez = e * L / 2; dinding(car, hw * 2, H, wall, [0, H / 2, ez], e > 0 ? PI : 0); const d = mesh(new THREE.PlaneGeometry(0.8, 1.9), M('#5d6168', { metalness: 0.4 }), car, [0, 0.95, ez - e * 0.01], [0, e > 0 ? PI : 0, 0], [1, 1, 1], false); mesh(new THREE.PlaneGeometry(0.5, 0.7), kacaB(), car, [0, 1.45, ez - e * 0.02], [0, e > 0 ? PI : 0, 0], [1, 1, 1], false); }
    // long benches under the windows, straps and poles, ceiling lights and fans, ads
    for (const sx of [-1, 1]) for (const zc of [-4.2, -1.0, 2.2]) seatBench(car, [sx * (hw - 0.3), 0, zc], sx > 0 ? -PI / 2 : PI / 2, 2.6, '#2f5d82');
    for (const sx of [-1, 1]) { bx(car, 0.04, 0.04, L - 0.4, frame, [sx * 0.75, H - 0.25, 0]); for (let i = 0; i < 14; i++) { const z = -L / 2 + 0.6 + i * 0.83; const s = group(car, [sx * 0.75, H - 0.25, z]); cy(s, 0.008, 0.008, 0.35, M('#e9e9ee'), [0, -0.18, 0], [0, 0, 0], 4); mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 14), M('#f2f2f0'), s, [0, -0.4, 0]); } }
    for (const z of [-5.4, 0.6, 5.4]) for (const sx of [-1, 1]) cy(car, 0.02, 0.02, H, frame, [sx * 0.75, H / 2, z], [0, 0, 0], 8);
    for (let i = 0; i < 4; i++) { const z = -4.5 + i * 3; bx(car, 0.3, 0.05, 1.6, glowM('#fff6dc', night ? 1.4 : 0.6), [0, H - 0.04, z]); lampuIn(0, z, H, 0.7); }
    for (const [i, t] of [['KOTA CERIA', '#c8202e'], ['MINUM AIR', '#2f8f5a'], ['JAGA KEBERSIHAN', '#2f5d82'], ['PANTAI 3 HALTE', '#e9b44c']].entries()) for (const sx of [-1, 1]) iklan(car, i === 0 ? t[0] : i === 1 ? t[0] : t[0], t[1], [sx * (hw - 0.02), 2.25, -4.5 + i * 3], sx > 0 ? -PI / 2 : PI / 2, 1.4);
    // other passengers on the benches (away from where the pair sits)
    const pos = [[-1, -4.6], [-1, 2.8], [1, -3.6], [1, 1.8], [1, 3.0], [-1, 4.0]]; pos.forEach(([sx, z], i) => penumpang(car, [sx * (hw - 0.3), 0, z], sx > 0 ? -PI / 2 : PI / 2, i + 2));
    pemandangan(root, dyn, { night, speed: 8, laut: true, seed: 3 }); bounds = [1.3, 5.6];
    dyn.push((t) => { car.rotation.z = Math.sin(t * 2.3) * 0.004 + Math.sin(t * 7.1) * 0.0015; car.position.y = Math.abs(Math.sin(t * 5.3)) * 0.004; });
  } else if (kind === 'dalambus') {
    const L = 10, hw = 1.25, H = 2.25, y1 = 0.95, y2 = 1.85; const wall = M('#ecebe6', { roughness: 0.7 }), frame = M('#2a2a2e', { roughness: 0.5 });
    const fl = mesh(new THREE.PlaneGeometry(hw * 2, L), M('#4a4a4e', { roughness: 0.95 }), car, [0, 0.01, 0], [-PI / 2, 0, 0]); fl.receiveShadow = true;
    mesh(new THREE.PlaneGeometry(hw * 2, L), M('#f4f4f2'), car, [0, H, 0], [PI / 2, 0, 0], [1, 1, 1], false);
    for (const sx of [-1, 1]) sisiJendela(car, sx, hw, L, 0, y1, y2, H, 7, wall, frame, { tirai: '#c8202e' });
    dinding(car, hw * 2, H, wall, [0, H / 2, -L / 2], 0);
    // windscreen end: dashboard, driver, big glass
    const fz = L / 2; bx(car, hw * 2, 0.9, 0.6, M('#2a2a2e', { roughness: 0.6 }), [0, 0.45, fz - 0.3]); mesh(new THREE.PlaneGeometry(hw * 2 - 0.1, 1.2), kacaB(), car, [0, 1.5, fz], [0, PI, 0], [1, 1, 1], false);
    const sw = group(car, [-0.7, 1.0, fz - 0.8]); sw.rotation.x = -1.0; mesh(new THREE.TorusGeometry(0.24, 0.025, 8, 24), M('#1b1b1e'), sw, [0, 0, 0]); penumpang(car, [-0.7, 0, fz - 1.3], 0, 1);
    // forward-facing double seats on both sides
    for (let i = 0; i < 6; i++) { const z = fz - 2.4 - i * 1.15; for (const sx of [-1, 1]) { seatBench(car, [sx * 0.72, 0, z], 0, 0.9, '#7a2a2a'); if ((i * 3 + (sx > 0 ? 1 : 0)) % 4 === 1 && !(sx < 0 && i === 1)) penumpang(car, [sx * (0.72 + (i % 2 ? 0.22 : -0.22)), 0, z], 0, i + 3); } }
    for (const sx of [-1, 1]) bx(car, 0.035, 0.035, L - 0.4, M('#e9b44c', { metalness: 0.4 }), [sx * 0.35, H - 0.2, 0]);
    for (let i = 0; i < 3; i++) { bx(car, 0.25, 0.04, 1.8, glowM('#f4fbff', night ? 1.2 : 0.5), [0, H - 0.03, -3 + i * 3]); lampuIn(0, -3 + i * 3, H, 0.6); }
    iklan(car, 'BUS KOTA', '#2f5d82', [0, 1.95, -L / 2 + 0.02], 0, 1.4);
    pemandangan(root, dyn, { night, speed: 7, kota: true, seed: 5 }); bounds = [1.1, 4.6];
    dyn.push((t) => { car.rotation.z = Math.sin(t * 1.7) * 0.006; car.position.y = Math.abs(Math.sin(t * 4.3)) * 0.006; });
  } else { // dalammobil
    const hw = 0.82, H = 1.25; const kab = group(car, [0, 0.3, 0]);
    const trim = M('#d9d2c4', { roughness: 0.8 }), dash = M('#2a2a2e', { roughness: 0.6 }), seat = M('#5a4a3a', { roughness: 0.85 });
    mesh(new THREE.PlaneGeometry(hw * 2, 3.2), M('#3a3a3e', { roughness: 1 }), kab, [0, -0.29, -0.2], [-PI / 2, 0, 0]);
    mesh(new THREE.PlaneGeometry(hw * 2, 2.2), trim, kab, [0, H, -0.4], [PI / 2, 0, 0], [1, 1, 1], false);
    for (const sx of [-1, 1]) { dinding(kab, 3.2, 0.85, trim, [sx * hw, 0.12, -0.2], sx > 0 ? -PI / 2 : PI / 2); mesh(new THREE.PlaneGeometry(2.6, 0.55), kacaB(), kab, [sx * hw, 0.85, -0.3], [0, sx > 0 ? -PI / 2 : PI / 2, 0], [1, 1, 1], false); bx(kab, 0.05, 0.6, 0.08, trim, [sx * hw, 0.85, 0.35]); bx(kab, 0.05, 0.6, 0.1, trim, [sx * hw, 0.85, -0.75]); }
    // dashboard, windscreen, steering wheel (right-hand drive), mirror, rear bench
    bx(kab, hw * 2, 0.35, 0.5, dash, [0, 0.45, 0.95], [0, 0, 0], 0.08); mesh(new THREE.PlaneGeometry(hw * 2 - 0.08, 0.65), kacaB(), kab, [0, 0.95, 1.25], [-0.55, PI, 0], [1, 1, 1], false);
    for (const sx of [-1, 1]) bx(kab, 0.06, 0.75, 0.08, trim, [sx * (hw - 0.03), 0.95, 1.22], [-0.55, 0, 0]);
    const sw = group(kab, [-0.38, 0.62, 0.62]); sw.rotation.x = -1.15; mesh(new THREE.TorusGeometry(0.18, 0.022, 8, 24), M('#1b1b1e'), sw, [0, 0, 0]); bx(sw, 0.3, 0.03, 0.03, M('#1b1b1e'), [0, 0, 0]);
    bx(kab, 0.25, 0.07, 0.02, M('#1b1b1e'), [0, 1.18, 0.95]); bx(kab, 0.5, 0.12, 0.02, glowM('#6fd0ff', 0.8), [0.1, 0.62, 0.71], [-0.3, 0, 0]);
    for (const sx of [-1, 1]) { const s = group(kab, [sx * 0.38, -0.3, -0.05]); bx(s, 0.5, 0.12, 0.5, seat, [0, 0.42, 0], [0, 0, 0], 0.05); bx(s, 0.5, 0.65, 0.12, seat, [0, 0.8, -0.28], [-0.12, 0, 0], 0.05); bx(s, 0.26, 0.16, 0.1, seat, [0, 1.2, -0.32], [0, 0, 0], 0.04); }
    bx(kab, hw * 2 - 0.1, 0.5, 0.55, seat, [0, -0.06, -1.15], [0, 0, 0], 0.06); bx(kab, hw * 2 - 0.1, 0.6, 0.12, seat, [0, 0.47, -1.45], [0, 0, 0], 0.05);
    if (night) { const L2 = new THREE.PointLight('#ffd9a8', 1.2, 3, 2); L2.position.set(0, 1.1, 0.2); kab.add(L2); }
    // the hood seen through the windscreen
    bx(car, 1.66, 0.14, 1.3, M(cfg.warna || '#e9e2cf', { roughness: 0.35, metalness: 0.2 }), [0, 0.72, 2.05], [0.06, 0, 0], 0.06);
    pemandangan(root, dyn, { night, speed: 11, kota: true, seed: 9 }); bounds = [0.7, 1.4];
    dyn.push((t) => { car.rotation.z = Math.sin(t * 2.1) * 0.006; car.position.y = Math.abs(Math.sin(t * 6.3)) * 0.005; });
  }
  root.traverse(o => { if (o.isMesh && o.receiveShadow === false) o.receiveShadow = true; });
  return { CURB: -1e9, ROADW: 0, cat: null, bounds: 0, boundsXZ: bounds, groundAt: () => 0, update(t) { dyn.forEach(f => f(t)); } };
}

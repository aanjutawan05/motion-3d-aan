// tambahan.js — more places for motion-3D aan: horror places (graveyard, dark forest, haunted house outside and in,
// old hospital ward, school at night, old warehouse) and everyday places (barbershop, gym, cinema, pool, night market,
// content studio, bank, police station, fire station, bus terminal, basketball court, village, bakery, canteen, mosque).
// Same contract as the other set builders: the pair stands near the origin, floors at y=0, indoor rooms are 9 x 9 m.
// It also adds horror props (ghosts, tombstones, dead tree, coffin, pumpkin, cobweb, bats, crow, creepy doll...).
import { kueTart, cupcake, mangkukBakso, nasiGorengPiring } from './makanan.js';
import { THREE, RoundedBoxGeometry, M, mesh, group, rng, canvasTex } from './core.js';
import { PROPS, TALL, FAR, SKY, chair, windowOn, frame, table } from './sets.js';
import { buildPed, animPed } from './world.js';
import { buildLaut } from './laut.js';
import { pohon, semak, petakBunga } from './alam.js';

export const EXTRA_INFO = {
  bawahlaut: {}, kuburan: {}, hutangelap: {}, rumahangker: {}, rumahangkerdalam: { inside: true, sit: true }, rstua: { inside: true }, sekolahmalam: { inside: true, sit: true }, gudangtua: { inside: true },
  barbershop: { inside: true, sit: true }, gym: { inside: true }, bioskop: { inside: true }, kolamrenang: {}, pasarmalam: {}, studiokonten: { inside: true, sit: true }, bank: { inside: true },
  kantorpolisi: {}, posdamkar: {}, terminal: {}, lapanganbasket: {}, kampung: {}, tokokue: { inside: true, sit: true }, kantin: { inside: true, sit: true }, masjiddalam: { inside: true, sit: true },
};
export const EXTRA_INSIDE = Object.keys(EXTRA_INFO).filter(k => EXTRA_INFO[k].inside);

const box = (p, w, h, d, c, pos, rot = [0, 0, 0], o = {}) => mesh(o.round ? new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.2) : new THREE.BoxGeometry(w, h, d), typeof c === 'string' ? M(c, o) : c, p, pos, rot);
const cyl = (p, r1, r2, h, c, pos, seg = 16, rot = [0, 0, 0]) => mesh(new THREE.CylinderGeometry(r1, r2, h, seg), typeof c === 'string' ? M(c) : c, p, pos, rot);
const ball = (p, r, c, pos, sc = [1, 1, 1]) => mesh(new THREE.SphereGeometry(r, 14, 10), typeof c === 'string' ? M(c) : c, p, pos, [0, 0, 0], sc);
const cone = (p, r, h, c, pos, seg = 12, rot = [0, 0, 0]) => mesh(new THREE.ConeGeometry(r, h, seg), typeof c === 'string' ? M(c) : c, p, pos, rot);
const glow = (c, k = 1) => new THREE.MeshBasicMaterial({ color: c, toneMapped: k > 1 ? false : true });
const g0 = (root, x, z, yaw = 0, y = 0) => { const g = group(root, [x, y, z]); g.rotation.y = yaw; return g; };
const tex = (w, h, draw, rx = 1, ry = 1) => { const t = canvasTex(w, h, draw); t.repeat.set(rx, ry); return t; };
const noise = (base, dots, n = 1600, seed = 3) => tex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); } });
const tiles = (c1, c2, n = 4) => tex(256, 256, (g, w, h) => { const q = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? c1 : c2; g.fillRect(i * q, j * q, q, q); } g.strokeStyle = 'rgba(0,0,0,.12)'; for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * q, 0); g.lineTo(i * q, h); g.moveTo(0, i * q); g.lineTo(w, i * q); g.stroke(); } });
const planks = (c1, c2) => tex(256, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? c1 : c2; g.fillRect(0, i * 32, w, 32); g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(0, i * 32, w, 2); g.fillRect(((i * 97) % 200) + 20, i * 32, 2, 32); } });
const label = (text, bg, fg, w = 512, font = 'bold 60px sans-serif') => canvasTex(w, 128, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H / 2 + 4); });
function sign(root, text, pos, rotY = 0, bg = '#1e3a5a', fg = '#ffffff', w = 3, lit = false) { mesh(new THREE.PlaneGeometry(w, w / 4), lit ? new THREE.MeshBasicMaterial({ map: label(text, bg, fg), side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ map: label(text, bg, fg), side: THREE.DoubleSide }), root, pos, [0, rotY, 0], [1, 1, 1], false); }
function ground(root, map, c, rep = 30) { const m = mesh(new THREE.PlaneGeometry(200, 200), M(c, { map, roughness: 1 }), root, [0, 0, 0], [-Math.PI / 2, 0, 0]); m.castShadow = false; if (map) map.repeat.set(rep, rep); return m; }
function room(root, W, D, H, floorMat, wallColor, ceil = true) {
  const f = mesh(new THREE.PlaneGeometry(W, D), floorMat, root, [0, 0, 0], [-Math.PI / 2, 0, 0]); f.castShadow = false;
  const wm = M(wallColor, { roughness: 0.92 });
  for (const [w, pos, ry] of [[W, [0, H / 2, -D / 2], 0], [W, [0, H / 2, D / 2], Math.PI], [D, [-W / 2, H / 2, 0], Math.PI / 2], [D, [W / 2, H / 2, 0], -Math.PI / 2]]) { const m = mesh(new THREE.PlaneGeometry(w, H), wm, root, pos, [0, ry, 0]); m.castShadow = false; }
  if (ceil) { const c = mesh(new THREE.PlaneGeometry(W, D), M('#e9e6df', { roughness: 1 }), root, [0, H, 0], [Math.PI / 2, 0, 0]); c.castShadow = false; }
  return wm;
}
function deadTree(p, x, z, s = 1, seed = 1) {
  const g = g0(p, x, z, seed); g.scale.setScalar(s); const bark = M('#2e2622', { roughness: 1 }); const r = rng(seed * 7);
  cyl(g, 0.12, 0.26, 3.2, bark, [0, 1.6, 0], 8);
  const branch = (par, len, rad, depth) => { if (depth > 3) return; for (let i = 0; i < 2 + (depth < 2 ? 1 : 0); i++) { const b = group(par, [0, len * (0.55 + r() * 0.4), 0]); b.rotation.set((r() - 0.5) * 1.6, r() * 6.28, (r() - 0.5) * 1.8); cyl(b, rad * 0.55, rad, len, bark, [0, len / 2, 0], 6); branch(b, len * 0.65, rad * 0.6, depth + 1); } };
  const top = group(g, [0, 2.4, 0]); branch(top, 1.3, 0.1, 1); return g;
}
let darkN = 0; function darkTree(p, x, z, s = 1, c = '#1f3324') { return pohon(p, x, z, s * 0.85, 'pinus', ++darkN); }
function tomb(p, x, z, yaw, kind = 0, seed = 1) {
  const g = g0(p, x, z, yaw); const st = M(['#8a8a86', '#7a7670', '#9a968d'][seed % 3], { roughness: 1 });
  if (kind === 0) { box(g, 0.5, 0.75, 0.12, st, [0, 0.37, 0], [0, 0, (seed % 5 - 2) * 0.04]); cyl(g, 0.25, 0.25, 0.12, st, [0, 0.75, 0], 16, [Math.PI / 2, 0, 0]); }
  else if (kind === 1) { box(g, 0.1, 0.9, 0.1, '#5a4636', [0, 0.45, 0]); box(g, 0.45, 0.1, 0.1, '#5a4636', [0, 0.62, 0]); }
  else { box(g, 0.14, 0.7, 0.1, st, [0, 0.35, 0]); ball(g, 0.1, st, [0, 0.74, 0]); }
  box(g, 0.6, 0.18, 1.5, M('#5a4b3a', { roughness: 1 }), [0, 0.09, 0.85]); return g;
}
function cobweb(p, pos, rotY = 0, s = 1) { const t = canvasTex(256, 256, (g, W, H) => { g.strokeStyle = 'rgba(235,235,235,.85)'; g.lineWidth = 2; for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI / 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * W, Math.sin(a) * H); g.stroke(); } for (let r = 30; r < 256; r += 34) { g.beginPath(); for (let i = 0; i <= 8; i++) { const a = i / 8 * Math.PI / 2, rr = r - Math.sin(i * 1.3) * 6; i ? g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.stroke(); } }); mesh(new THREE.PlaneGeometry(1.2 * s, 1.2 * s), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false }), p, pos, [0, rotY, Math.PI], [1, 1, 1], false); }
function candle(p, pos, dyn, s = 1) { const g = group(p, pos); g.scale.setScalar(s); cyl(g, 0.035, 0.04, 0.22, '#efe6cf', [0, 0.11, 0], 10); const f = cone(g, 0.022, 0.07, glow('#ffcf6a'), [0, 0.26, 0], 8); const L = new THREE.PointLight('#ffb35a', 1.2, 4, 2); L.position.set(0, 0.32, 0); g.add(L); dyn.push((t) => { const k = 0.8 + Math.sin(t * 13 + pos[0]) * 0.12 + Math.sin(t * 29) * 0.08; L.intensity = 1.2 * k; f.scale.set(1, k, 1); }); return g; }
function flickerLamp(p, pos, dyn, c = '#dfe8d8', seed = 0) { const L = new THREE.PointLight(c, 3, 9, 2); L.position.set(...pos); p.add(L); const tube = box(p, 1.1, 0.05, 0.12, M('#f4f4f0', { emissive: c, emissiveIntensity: 1 }), [pos[0], pos[1] + 0.12, pos[2]]); dyn.push((t) => { const u = (t * 0.7 + seed) % 5; const on = u < 3.6 ? 1 : (Math.sin(t * 70) > 0.2 ? 1 : 0.08); L.intensity = 3 * on; tube.material.emissiveIntensity = on; }); }
function fence(p, x0, x1, z, c = '#3a3028', broken = false) { for (let x = x0; x <= x1; x += 0.35) { if (broken && Math.sin(x * 9.1) > 0.75) continue; box(p, 0.08, 1.1 + Math.sin(x * 5) * 0.12, 0.05, c, [x, 0.55, z], [0, 0, Math.sin(x * 3) * (broken ? 0.12 : 0)]); } box(p, x1 - x0, 0.06, 0.06, c, [(x0 + x1) / 2, 0.8, z]); }
function stringLights(p, a, b, n, dyn, cols = ['#ffd35a', '#ff5a5a', '#5ad1ff', '#7dff6a']) { const bulbs = []; for (let i = 0; i <= n; i++) { const u = i / n; const y = a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * 0.5; bulbs.push(ball(p, 0.06, glow(cols[i % cols.length]), [a[0] + (b[0] - a[0]) * u, y, a[2] + (b[2] - a[2]) * u])); } dyn.push((t) => bulbs.forEach((m, i) => m.visible = Math.sin(t * 3 + i) > -0.6)); }
function people(root, spots, dyn, walk) {
  const cols = ['#4f6d8f', '#c46a3c', '#6b8f5a', '#8a4f7d', '#e5d8b8', '#a93f3f', '#3e5a74'];
  spots.forEach(([x, z, y], i) => { const P = buildPed(root, cols[i % 7], '#2d2d33', ['#d8a582', '#c98e6a', '#b77a58'][i % 3], '#1a1410', 0.95); animPed(P, x, z, y, 0, 0); });
  if (walk) { const P = buildPed(root, '#e9b44c', '#2d2d33', '#c98e6a', '#1a1410', 0.95); dyn.push((t) => { const u = ((t * 0.08) % 1) * 2 - 1; animPed(P, walk[0] + u * walk[2], walk[1], walk[2] > 0 ? Math.PI / 2 : -Math.PI / 2, t * 8, 1); }); }
}
function building(p, pos, rotY, w, h, d, wall, roof, txt, txtBg = '#1e3a5a', winC = '#7fa8c9', floors = 2) {
  const g = g0(p, pos[0], pos[2], rotY); box(g, w, h, d, wall, [0, h / 2, 0]); box(g, w + 0.4, 0.3, d + 0.4, roof, [0, h + 0.15, 0]);
  for (let f = 0; f < floors; f++) for (let i = 0; i < Math.floor(w / 2); i++) box(g, 1.1, 1.0, 0.06, M(winC, { roughness: 0.2, metalness: 0.3 }), [-w / 2 + 1.2 + i * 2, 1.6 + f * (h - 1) / floors, d / 2 + 0.02]);
  if (txt) sign(g, txt, [0, h - 0.6, d / 2 + 0.05], 0, txtBg, '#ffffff', Math.min(w * 0.8, 6));
  return g;
}
function car(p, x, z, yaw, c, stripe) { const g = g0(p, x, z, yaw); box(g, 1.8, 0.75, 4.2, M(c, { roughness: 0.3, metalness: 0.4 }), [0, 0.72, 0], [0, 0, 0], { round: true }); box(g, 1.62, 0.62, 2.1, '#2b3440', [0, 1.38, -0.15], [0, 0, 0], { round: true }); if (stripe) box(g, 1.82, 0.14, 4.0, stripe, [0, 0.8, 0]); for (const zz of [1.35, -1.35]) for (const xx of [-0.85, 0.85]) cyl(g, 0.34, 0.34, 0.26, '#1b1b1e', [xx, 0.34, zz], 14, [0, 0, Math.PI / 2]); return g; }
function truck(p, x, z, yaw, c) { const g = g0(p, x, z, yaw); box(g, 2.3, 1.9, 2.2, c, [0, 1.35, 3.0], [0, 0, 0], { round: true }); box(g, 2.0, 0.9, 2.0, '#2b3440', [0, 1.9, 3.3]); box(g, 2.3, 1.7, 5.4, c, [0, 1.25, -0.9]); box(g, 0.3, 0.3, 5.0, '#c9ccd2', [0, 2.3, -0.9], [0, 0, 0], { metalness: 0.7 }); box(g, 2.32, 0.18, 7.6, '#f2f2f0', [0, 0.95, 0.1]); for (const zz of [3.0, -1.0, -2.7]) for (const xx of [-1.05, 1.05]) cyl(g, 0.48, 0.48, 0.3, '#1b1b1e', [xx, 0.48, zz], 14, [0, 0, Math.PI / 2]); ball(g, 0.14, glow('#ff3b3b'), [0.6, 2.4, 3.6]); ball(g, 0.14, glow('#3b7bff'), [-0.6, 2.4, 3.6]); return g; }
function busV(p, x, z, yaw, c = '#e9b44c', txt = '') { const g = g0(p, x, z, yaw); box(g, 2.5, 2.8, 10, c, [0, 1.75, 0], [0, 0, 0], { round: true }); for (let i = 0; i < 5; i++) for (const sx of [-1, 1]) box(g, 0.04, 0.9, 1.5, '#2b3440', [sx * 1.26, 2.3, -3.8 + i * 1.9]); for (const zz of [3.2, -3.2]) for (const xx of [-1.15, 1.15]) cyl(g, 0.5, 0.5, 0.3, '#1b1b1e', [xx, 0.5, zz], 14, [0, 0, Math.PI / 2]); if (txt) sign(g, txt, [0, 3.0, 5.02], 0, '#1b1b1e', '#ffcf3a', 2.2, true); return g; }

export function buildExtra(scene, cfg = {}) {
  const kind = cfg.set, time = cfg.time || 'noon', night = time === 'night';
  if (kind === 'bawahlaut') return buildLaut(scene, cfg);
  const root = group(scene); const dyn = []; const seats = cfg.seats || [];
  const W = 9, D = 9, H = 3.2;
  const seatChairs = (c = '#7a5236') => { if (seats.length) seats.forEach((p, i) => chair(root, p, Math.atan2((seats[1 - i] || [0, 0, 0])[0] - p[0], (seats[1 - i] || [0, 0, 0])[2] - p[2]), c)); };
  const lamp = (x, z, h = 3, c = '#2a2a2e') => { cyl(root, 0.05, 0.07, h, c, [x, h / 2, z], 8); ball(root, 0.18, M('#fff3d0', { emissive: '#ffd890', emissiveIntensity: night ? 1.6 : 0.2 }), [x, h + 0.1, z]); if (night) { const L = new THREE.PointLight('#ffd7a0', 3, 9, 2); L.position.set(x, h, z); root.add(L); } };
  const ceilLight = (x, z, c = '#fff4dc', k = 2.2) => { const L = new THREE.PointLight(c, k, 10, 2); L.position.set(x, H - 0.3, z); root.add(L); box(root, 0.9, 0.05, 0.9, M('#ffffff', { emissive: c, emissiveIntensity: 0.9 }), [x, H - 0.03, z]); };

  // ===================== horror, outdoors =====================
  if (kind === 'kuburan') {
    ground(root, noise('#3c4a30', ['#33402a', '#46553a', '#2e3a26'], 2400, 31), '#ffffff', 34);
    const r = rng(5);
    for (let i = 0; i < 34; i++) { const x = 2 + (i % 7) * 1.7 + (r() - 0.5) * 0.4, z = -9 + Math.floor(i / 7) * 3.1 + (r() - 0.5) * 0.4; if (Math.abs(x) < 1.6 && Math.abs(z) < 2) continue; tomb(root, x, z, (r() - 0.5) * 0.3, i % 3, i); }
    for (let i = 0; i < 12; i++) { const x = -3.5 - (i % 3) * 1.8, z = -8 + Math.floor(i / 3) * 3.4; tomb(root, x, z, Math.PI + (r() - 0.5) * 0.3, (i + 1) % 3, i + 50); }
    // small roofed grave (cungkup) and a wall with an old gate
    const cg = g0(root, 7, -12); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(cg, 0.15, 2.2, 0.15, '#8a8478', [x, 1.1, z]); cone(cg, 1.9, 1.3, '#5a4a3a', [0, 2.8, 0], 4, [0, Math.PI / 4, 0]); box(cg, 1.6, 0.3, 2.2, '#9a968d', [0, 0.15, 0]);
    for (let x = -14; x < 16; x += 2) box(root, 2, 1.1, 0.35, M('#6f6a60', { roughness: 1 }), [x, 0.55, -16]);
    const gate = g0(root, -1, -16); for (const sx of [-1, 1]) { box(gate, 0.5, 2.6, 0.5, '#6f6a60', [sx * 1.6, 1.3, 0]); for (let i = 0; i < 6; i++) box(gate, 0.04, 2.0, 0.04, '#2a2a2e', [sx * (0.3 + i * 0.22), 1.0, 0.1], [0, 0, sx * 0.03]); }
    sign(root, 'TPU', [-1, 3.0, -15.7], 0, '#2a2a2e', '#d9d9d0', 1.6);
    deadTree(root, 5.5, -3.5, 1.2, 2); deadTree(root, -6, -6, 1.0, 3); deadTree(root, 10, 4, 1.4, 4); deadTree(root, -9, 5, 1.1, 5);
    for (let i = 0; i < 6; i++) PROPS.gagak?.(root, 5.5 + (i % 2) * 0.4, -3.5, 0, dyn);
    candle(root, [2.6, 0.18, -0.9], dyn, 1.2); candle(root, [3.4, 0.18, 2.2], dyn, 1.2);
    const lan = g0(root, -2.6, 2.6); cyl(lan, 0.04, 0.05, 2.4, '#2a2a2e', [0, 1.2, 0], 6); box(lan, 0.25, 0.32, 0.25, M('#fff0c0', { emissive: '#ffb84a', emissiveIntensity: 1.2 }), [0, 2.5, 0]); const LL = new THREE.PointLight('#ffb84a', night ? 3 : 0.6, 8, 2); LL.position.set(-2.6, 2.4, 2.6); root.add(LL);
  } else if (kind === 'hutangelap') {
    ground(root, noise('#2a3324', ['#232b1e', '#33402b', '#3a2f22'], 2600, 32), '#ffffff', 34);
    const r = rng(8);
    for (let i = 0; i < 70; i++) { const a = r() * Math.PI * 2, R = 3.2 + r() * 26; const x = Math.cos(a) * R, z = Math.sin(a) * R; if (Math.abs(x) < 2.6 && z > -2 && z < 6) continue; darkTree(root, x, z, 0.8 + r() * 0.7, ['#1f3324', '#18281c', '#25392a'][i % 3]); }
    const path = mesh(new THREE.PlaneGeometry(2.2, 60), M('#3a3226', { roughness: 1 }), root, [0, 0.004, 0], [-Math.PI / 2, 0, 0.2]); path.castShadow = false;
    const log = g0(root, 2.8, -1.8, 0.6); cyl(log, 0.28, 0.32, 3.2, '#3b2c20', [0, 0.3, 0], 10, [0, 0, Math.PI / 2]);
    for (let i = 0; i < 12; i++) { const x = (r() - 0.5) * 10, z = -6 + r() * 4; const m = g0(root, x, z); cyl(m, 0.02, 0.03, 0.14, '#e9e1d3', [0, 0.07, 0], 6); ball(m, 0.07, M('#7dff9a', { emissive: '#3aff7a', emissiveIntensity: 1.2 }), [0, 0.16, 0], [1, 0.55, 1]); }
    // glowing eyes in the dark between the trees
    const eyes = []; for (let i = 0; i < 4; i++) { const g = g0(root, -8 + i * 5, -9 - (i % 2) * 3); for (const sx of [-1, 1]) eyes.push(ball(g, 0.05, glow('#ffe14d'), [sx * 0.09, 1.6 + i * 0.3, 0])); }
    dyn.push((t) => eyes.forEach((e, i) => e.visible = Math.sin(t * 0.7 + Math.floor(i / 2) * 1.7) > -0.3 && (t * 3 + i) % 7 > 0.25));
    const L = new THREE.PointLight('#8fd6ff', 1.2, 14, 2); L.position.set(0, 4, 2); root.add(L);
  } else if (kind === 'rumahangker') {
    ground(root, noise('#3e4a34', ['#36412d', '#4a573e', '#2e3626'], 2400, 33), '#ffffff', 34);
    const h = g0(root, 5.5, -6, -0.35); const wood = M('#4a4038', { map: planks('#4a4038', '#3e352e'), roughness: 1 });
    box(h, 8, 3.2, 6, wood, [0, 1.8, 0]); box(h, 6, 3.0, 5.4, wood, [0.6, 4.8, 0]);
    const roof = M('#2a2422', { roughness: 1 }); for (const [y, w, d] of [[3.5, 8.8, 6.8], [6.5, 6.8, 6.2]]) { const rf = cone(h, Math.max(w, d) * 0.62, 2.0, roof, [0, y + 1, 0], 4, [0, Math.PI / 4, 0.06]); rf.scale.set(w / d, 1, 1); }
    for (const [x, y, lit] of [[-2.6, 2.0, 0], [2.6, 2.0, 0], [-1.2, 5.0, 1], [2.2, 5.0, 0]]) { box(h, 1.1, 1.3, 0.08, lit ? M('#ffcf6a', { emissive: '#ff9a2a', emissiveIntensity: 1.4 }) : '#0e0d10', [x, y, 3.02]); box(h, 0.1, 1.4, 0.06, '#2a2422', [x, y, 3.06], [0, 0, 0.5]); }
    box(h, 1.3, 2.2, 0.1, '#1b1614', [0, 1.3, 3.03], [0, 0.3, 0]);
    box(h, 9, 0.2, 2, '#3a322c', [0, 0.4, 4]); for (const x of [-4, -1.3, 1.3, 4]) box(h, 0.15, 2.6, 0.15, '#3a322c', [x, 1.6, 4.9], [0, 0, Math.sin(x) * 0.05]);
    fence(root, -12, 12, 6.5, '#2e2622', true);
    deadTree(root, -4.5, -3.5, 1.3, 6); const sw = g0(root, -4.2, -3.2); for (const sx of [-1, 1]) cyl(sw, 0.01, 0.01, 1.8, '#6b5a4a', [sx * 0.25, 2.6, 0], 4); box(sw, 0.6, 0.05, 0.25, '#4a3a2a', [0, 1.7, 0]); dyn.push((t) => sw.rotation.x = Math.sin(t * 1.1) * 0.25);
    const well = g0(root, 2.8, 2.4); cyl(well, 0.75, 0.8, 0.8, M('#6f6a60', { roughness: 1 }), [0, 0.4, 0], 18); cyl(well, 0.62, 0.62, 0.02, '#050505', [0, 0.79, 0], 18); for (const sx of [-1, 1]) box(well, 0.1, 1.6, 0.1, '#3a2c20', [sx * 0.7, 1.2, 0]); box(well, 1.6, 0.1, 0.1, '#3a2c20', [0, 2.0, 0]);
    for (let i = 0; i < 20; i++) { const r = rng(i + 3); cone(root, 0.18, 0.5 + r() * 0.4, '#3d5a2c', [(r() - 0.5) * 20, 0.25, -2 + r() * 8], 5); }
  // ===================== horror, indoors =====================
  } else if (kind === 'rumahangkerdalam') {
    room(root, W, D, H, M('#ffffff', { map: planks('#5a4636', '#4e3c2e'), roughness: 1 }), '#5a4f45');
    root.children[0].material.map.repeat.set(3, 3);
    const sofa = g0(root, -2.6, -3.2); box(sofa, 2.2, 0.5, 0.9, '#d9d4c7', [0, 0.35, 0], [0, 0, 0], { round: true }); box(sofa, 2.2, 0.8, 0.3, '#d9d4c7', [0, 0.8, -0.35], [0, 0, 0], { round: true }); // dust sheet
    const clock = g0(root, 3.6, -4.2); box(clock, 0.6, 2.2, 0.4, '#3a2418', [0, 1.1, 0]); cyl(clock, 0.22, 0.22, 0.04, '#e9e1c9', [0, 1.75, 0.21], 18, [Math.PI / 2, 0, 0]); const pend = group(clock, [0, 1.2, 0.21]); box(pend, 0.02, 0.5, 0.02, '#c9a24a', [0, -0.25, 0]); ball(pend, 0.07, '#c9a24a', [0, -0.5, 0]); dyn.push((t) => pend.rotation.z = Math.sin(t * 3) * 0.3);
    frame(root, [-4.47, 1.9, 0.6], Math.PI / 2, 1.0, 1.3, ['#2a2422', '#5a3a2a', '#8a6a4a', '#3a2c20'], 17);
    const mirror = mesh(new THREE.CircleGeometry(0.55, 24), M('#9aa7b0', { metalness: 0.9, roughness: 0.15 }), root, [0, 1.8, -4.47], [0, 0, 0], [0.8, 1.1, 1], false); mirror.castShadow = false;
    cobweb(root, [-4.4, 3.1, -4.4], Math.PI / 4); cobweb(root, [4.4, 3.1, -4.4], -Math.PI / 4, 1.3); cobweb(root, [4.4, 3.1, 4.4], -Math.PI * 0.75);
    table(root, [1.6, 0, -1.6], '#3a2418'); candle(root, [1.5, 0.74, -1.6], dyn); candle(root, [1.75, 0.74, -1.5], dyn, 0.8);
    windowOn(root, [4.48, 1.7, 1.2], -Math.PI / 2, 1.6, 1.4, 'night');
    seatChairs('#3a2418');
  } else if (kind === 'rstua') {
    room(root, W, D, H, M('#ffffff', { map: tiles('#a9b8a8', '#98a897', 6), roughness: 0.8 }), '#9fb3a6');
    root.children[0].material.map.repeat.set(3, 3);
    for (const [x, z] of [[-3, -2.8], [-3, 0.2], [3, -2.8], [3, 0.2]]) { const b = g0(root, x, z, x < 0 ? Math.PI / 2 : -Math.PI / 2); box(b, 0.9, 0.08, 1.9, '#c9ccd2', [0, 0.6, 0], [0, 0, 0], { metalness: 0.5 }); box(b, 0.85, 0.15, 1.8, '#e9e6dc', [0, 0.72, 0]); for (const [a, c] of [[-0.4, -0.9], [0.4, -0.9], [-0.4, 0.9], [0.4, 0.9]]) box(b, 0.04, 0.6, 0.04, '#9aa0a8', [a, 0.3, c]); box(b, 0.9, 0.5, 0.05, '#c9ccd2', [0, 0.95, -0.95]); }
    for (const x of [-1.8, 1.8]) { const c = mesh(new THREE.PlaneGeometry(2.6, 2.3), M('#c9d6c4', { transparent: true, opacity: 0.75, side: THREE.DoubleSide }), root, [x, 1.3, -1.3], [0, Math.PI / 2, 0]); c.castShadow = false; }
    PROPS.kursi_roda?.(root, 1.2, 2.4, -2.4, dyn);
    for (let i = 0; i < 6; i++) { const r = rng(i + 70); mesh(new THREE.CircleGeometry(0.2 + r() * 0.3, 10), M('#6a7a5e', { transparent: true, opacity: 0.5 }), root, [-4.47, 0.4 + r() * 2.4, -3 + r() * 6], [0, Math.PI / 2, 0], [1, 0.6, 1], false); }
    sign(root, 'BANGSAL 13', [0, 2.5, -4.46], 0, '#2a3a30', '#d9e6d0', 1.6);
    flickerLamp(root, [0, H - 0.25, -1], dyn, '#cfe8d0'); flickerLamp(root, [0, H - 0.25, 2.5], dyn, '#cfe8d0', 2.3);
    cobweb(root, [-4.4, 3.1, 4.4], Math.PI * 0.75);
  } else if (kind === 'sekolahmalam') {
    room(root, W, D, H, M('#ffffff', { map: tiles('#8f8b80', '#837f75', 8), roughness: 0.8 }), '#a9b09a');
    root.children[0].material.map.repeat.set(3, 3);
    box(root, 3.2, 1.3, 0.05, '#22302a', [0, 1.6, -4.45]);
    const bt = canvasTex(256, 100, (g, w, h) => { g.fillStyle = '#22302a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e9e6dc'; g.font = 'bold 24px sans-serif'; g.fillText('JANGAN MENOLEH...', 16, 40); g.fillStyle = '#c0392b'; g.font = '20px sans-serif'; g.fillText('hari ini piket: ???', 16, 78); });
    mesh(new THREE.PlaneGeometry(3.1, 1.2), new THREE.MeshStandardMaterial({ map: bt }), root, [0, 1.6, -4.42], [0, 0, 0], [1, 1, 1], false);
    const desk = (x, z, k) => { const g = g0(root, x, z, (k % 3 - 1) * 0.12); box(g, 1.0, 0.04, 0.55, '#8a6a4a', [0, 0.72, 0]); for (const [a, b] of [[-0.45, -0.22], [0.45, -0.22], [-0.45, 0.22], [0.45, 0.22]]) box(g, 0.04, 0.72, 0.04, '#444', [a, 0.36, b]); if (k % 4 !== 2) chair(root, [x, 0, z + 0.5], Math.PI + (k % 2) * 0.4, '#3a4a5a'); };
    let k = 0; for (const x of [-3, 3]) for (const z of [-1.2, 1.0, 3.0]) desk(x, z, k++);
    for (const z of [-1.5, 1.5]) windowOn(root, [4.48, 1.7, z], -Math.PI / 2, 1.8, 1.3, 'night');
    flickerLamp(root, [0, H - 0.25, 0], dyn, '#e8f0dc', 1.1);
    cobweb(root, [-4.4, 3.1, -4.4], Math.PI / 4);
    seatChairs('#3a4a5a');
  } else if (kind === 'gudangtua') {
    room(root, W, D, 4.2, M('#ffffff', { map: noise('#6a5f52', ['#5e5448', '#766a5c'], 1400, 40), roughness: 1 }), '#6a6258');
    const r = rng(9);
    for (let i = 0; i < 14; i++) { const x = (i % 2 ? 1 : -1) * (2.6 + r() * 1.4), z = -3.8 + Math.floor(i / 2) * 1.2; const s = 0.6 + r() * 0.5; box(root, s, s, s, M('#8a6a44', { map: planks('#8a6a44', '#7a5c3a'), roughness: 1 }), [x, s / 2 + (i % 3 === 0 ? s : 0) * 0, z], [0, r() * 0.5, 0]); }
    for (let i = 0; i < 3; i++) { const c = group(root, [-1.5 + i * 1.5, 4.2, -2]); for (let j = 0; j < 10; j++) ball(c, 0.05, M('#4a4a4e', { metalness: 0.8, roughness: 0.4 }), [0, -j * 0.12, 0], [0.7, 1.3, 0.7]); dyn.push((t) => c.rotation.z = Math.sin(t * 0.9 + i) * 0.1); }
    const sheet = g0(root, 1.6, -3.4); box(sheet, 1.4, 1.2, 0.9, '#d9d4c7', [0, 0.6, 0], [0, 0, 0], { round: true });
    PROPS.boneka_seram?.(root, -1.8, -3.6, 0.3, dyn);
    const L = new THREE.PointLight('#ffd7a0', 2.4, 10, 2); L.position.set(0, 3.6, 0); root.add(L); cyl(root, 0.01, 0.01, 0.6, '#222', [0, 3.9, 0], 4); ball(root, 0.1, glow('#ffe9b0'), [0, 3.55, 0]);
    cobweb(root, [-4.4, 4.1, -4.4], Math.PI / 4, 1.5); cobweb(root, [4.4, 4.1, -4.4], -Math.PI / 4, 1.2);
  // ===================== everyday, indoors =====================
  } else if (kind === 'barbershop') {
    room(root, W, D, H, M('#ffffff', { map: tiles('#f2f2f0', '#1b1b1e', 8), roughness: 0.6 }), '#2f4f5f');
    root.children[0].material.map.repeat.set(3, 3);
    for (const x of [-2.6, 0, 2.6]) { const c = g0(root, x, -3.4); cyl(c, 0.3, 0.35, 0.1, '#c9ccd2', [0, 0.05, 0], 16); cyl(c, 0.06, 0.06, 0.5, '#c9ccd2', [0, 0.3, 0], 8); box(c, 0.6, 0.12, 0.6, '#8a1f2b', [0, 0.6, 0], [0, 0, 0], { round: true }); box(c, 0.6, 0.8, 0.12, '#8a1f2b', [0, 1.05, -0.26], [0, 0, 0], { round: true }); mesh(new THREE.PlaneGeometry(1.0, 1.3), M('#b8c8d0', { metalness: 0.9, roughness: 0.1 }), root, [x, 1.6, -4.47], [0, 0, 0], [1, 1, 1], false); box(root, 1.2, 0.05, 0.4, '#e9e6dc', [x, 0.95, -4.3]); }
    const pole = g0(root, 4.3, 3.2); cyl(pole, 0.1, 0.1, 1.2, M('#ffffff', { map: tex(64, 64, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let i = -2; i < 4; i++) { g.fillStyle = i % 2 ? '#d7263d' : '#2a5ab0'; g.beginPath(); g.moveTo(i * 22, 0); g.lineTo(i * 22 + 14, 0); g.lineTo(i * 22 + 38, h); g.lineTo(i * 22 + 24, h); g.fill(); } }) }), [0, 1.8, 0], 16);
    dyn.push((t) => pole.children[0].material.map.offset.y = (t * 0.4) % 1);
    sign(root, 'BARBERSHOP', [0, 2.7, -4.46], 0, '#1b1b1e', '#f2c94c', 2.4);
    frame(root, [-4.47, 1.8, 1.2], Math.PI / 2, 1.0, 1.2, ['#e9e6dc', '#1b1b1e', '#8a1f2b', '#f2c94c'], 21);
    ceilLight(0, -1.5); ceilLight(0, 2);
    seatChairs('#1b1b1e');
  } else if (kind === 'gym') {
    room(root, W, D, H, M('#2a2a2e', { roughness: 0.9 }), '#3a3f47');
    for (const x of [-3, -1.5]) { const tm = g0(root, x, -3.4); box(tm, 0.8, 0.2, 1.8, '#1b1b1e', [0, 0.1, 0]); for (const sx of [-1, 1]) box(tm, 0.06, 1.2, 0.06, '#9aa0a8', [sx * 0.38, 0.7, 0.75]); box(tm, 0.8, 0.35, 0.1, '#1b1b1e', [0, 1.3, 0.8], [0.4, 0, 0]); box(tm, 0.4, 0.2, 0.02, glow('#3aff7a'), [0, 1.35, 0.86], [0.4, 0, 0]); }
    const rack = g0(root, 2.8, -4.0); box(rack, 2.4, 0.06, 0.5, '#9aa0a8', [0, 0.5, 0]); box(rack, 2.4, 0.06, 0.5, '#9aa0a8', [0, 0.95, 0]); for (let i = 0; i < 6; i++) for (const y of [0.6, 1.05]) { const db = group(rack, [-1 + i * 0.4, y, 0]); cyl(db, 0.02, 0.02, 0.3, '#c9ccd2', [0, 0, 0], 6, [0, 0, Math.PI / 2]); for (const sx of [-1, 1]) cyl(db, 0.07, 0.07, 0.06, '#1b1b1e', [sx * 0.13, 0, 0], 12, [0, 0, Math.PI / 2]); }
    const bench = g0(root, 3, 1.2, 0.3); box(bench, 0.4, 0.12, 1.4, '#c0392b', [0, 0.45, 0], [0, 0, 0], { round: true }); for (const sx of [-1, 1]) box(bench, 0.06, 1.3, 0.06, '#9aa0a8', [sx * 0.6, 0.65, -0.55]); cyl(bench, 0.025, 0.025, 1.6, '#c9ccd2', [0, 1.2, -0.55], 6, [0, 0, Math.PI / 2]); for (const sx of [-1, 1]) cyl(bench, 0.22, 0.22, 0.06, '#1b1b1e', [sx * 0.7, 1.2, -0.55], 16, [0, 0, Math.PI / 2]);
    mesh(new THREE.PlaneGeometry(6, 2), M('#b8c8d0', { metalness: 0.9, roughness: 0.08 }), root, [-4.47, 1.4, 0], [0, Math.PI / 2, 0], [1, 1, 1], false);
    box(root, 2.4, 0.03, 1.4, '#2a5ab0', [-1.8, 0.015, 2.2]);
    sign(root, 'FIT GYM', [1.5, 2.8, -4.46], 0, '#c0392b', '#ffffff', 2.4);
    for (const x of [-2.5, 2.5]) for (const z of [-2, 2]) ceilLight(x, z, '#f4f8ff', 1.4);
  } else if (kind === 'bioskop') {
    room(root, W, D, 4.0, M('#3a1a20', { roughness: 1 }), '#1b1418');
    const scr = mesh(new THREE.PlaneGeometry(7, 3), new THREE.MeshBasicMaterial({ color: '#cfe0ff' }), root, [0, 2.2, -4.45], [0, 0, 0], [1, 1, 1], false);
    const SL = new THREE.PointLight('#b8ccff', 3, 12, 2); SL.position.set(0, 2.2, -3); root.add(SL);
    dyn.push((t) => { const k = 0.75 + Math.sin(t * 2.1) * 0.15 + Math.sin(t * 5.3) * 0.08; scr.material.color.setRGB(0.7 * k, 0.8 * k, 1 * k); SL.intensity = 3 * k; });
    for (let row = 0; row < 4; row++) for (let i = 0; i < 7; i++) { const x = -3 + i, z = -3.4 + row * 1.1, y = row * 0.18; if (Math.abs(x) < 1.7 && z > -1.8) continue; const s = g0(root, x, z, Math.PI, y); box(s, 0.6, 0.12, 0.55, '#a3162b', [0, 0.45, 0], [0, 0, 0], { round: true }); box(s, 0.6, 0.7, 0.12, '#a3162b', [0, 0.8, 0.26], [0, 0, 0], { round: true }); if (y) box(root, 0.95, y, 1.2, '#2a1418', [x, y / 2, z]); }
    for (const x of [-4.4, 4.4]) for (const z of [-2, 1, 3.5]) ball(root, 0.06, glow('#ffcf6a'), [x, 0.3, z]);
    seatChairs('#a3162b');
  } else if (kind === 'studiokonten') {
    room(root, W, D, H, M('#2a2a30', { roughness: 0.8 }), '#2b2440');
    for (const [x, c] of [[-4.46, '#ff3bd2'], [4.46, '#3bd8ff']]) box(root, 0.04, 0.05, 8, glow(c), [x, H - 0.2, 0]);
    box(root, 8, 0.05, 0.04, glow('#8a5bff'), [0, H - 0.2, -4.46]);
    const rl = g0(root, 0.9, -1.4); cyl(rl, 0.015, 0.02, 1.6, '#1b1b1e', [0, 0.8, 0], 6); mesh(new THREE.TorusGeometry(0.28, 0.035, 10, 32), M('#ffffff', { emissive: '#ffffff', emissiveIntensity: 1.2 }), rl, [0, 1.7, 0], [0, 0, 0]); box(rl, 0.08, 0.15, 0.01, '#1b1b1e', [0, 1.7, 0.02]);
    const RL = new THREE.PointLight('#fff4ea', 2.2, 6, 2); RL.position.set(0.9, 1.7, -1.1); root.add(RL);
    const cam = g0(root, -1.2, -1.6, 0.3); for (let i = 0; i < 3; i++) cyl(cam, 0.012, 0.012, 1.4, '#1b1b1e', [Math.sin(i * 2.1) * 0.2, 0.7, Math.cos(i * 2.1) * 0.2], 4, [Math.cos(i * 2.1) * 0.15, 0, -Math.sin(i * 2.1) * 0.15]); box(cam, 0.22, 0.15, 0.3, '#1b1b1e', [0, 1.45, 0]); cyl(cam, 0.06, 0.06, 0.12, '#2a2a30', [0, 1.45, 0.2], 12, [Math.PI / 2, 0, 0]); ball(cam, 0.02, glow('#ff3b3b'), [0.08, 1.53, 0.12]);
    const mic = g0(root, 0.3, 1.0); cyl(mic, 0.015, 0.015, 0.9, '#1b1b1e', [0, 0.45, 0], 6); ball(mic, 0.05, '#2a2a30', [0, 0.95, 0.05], [1, 1.4, 1]);
    sign(root, 'LIVE', [-2.6, 2.4, -4.46], 0, '#d7263d', '#ffffff', 1.2, true);
    frame(root, [2.4, 1.8, -4.47], 0, 1.2, 0.8, ['#ff3bd2', '#3bd8ff', '#8a5bff', '#f2c94c'], 23);
    box(root, 2.2, 0.75, 0.9, '#3a3a44', [2.6, 0.37, 2.6], [0, 0, 0], { round: true });
    ceilLight(0, 0, '#f4ecff', 1.4);
    seatChairs('#1b1b1e');
  } else if (kind === 'bank') {
    room(root, W, D, H, M('#ffffff', { map: tiles('#e9e6dc', '#d9d4c7', 4), roughness: 0.35 }), '#e9edf2');
    const ctr = g0(root, 0, -3.2); box(ctr, 7, 1.1, 0.8, '#1f4f8a', [0, 0.55, 0]); box(ctr, 7, 0.06, 0.9, '#f2f2f0', [0, 1.12, 0]); for (let i = 0; i < 4; i++) { mesh(new THREE.PlaneGeometry(1.5, 1.0), M('#cfe6ff', { transparent: true, opacity: 0.35, roughness: 0.05 }), ctr, [-2.6 + i * 1.75, 1.65, 0.2], [0, 0, 0], [1, 1, 1], false); sign(ctr, 'TELLER ' + (i + 1), [-2.6 + i * 1.75, 2.35, 0.2], 0, '#1f4f8a', '#ffffff', 1.0); }
    for (let i = 0; i < 3; i++) people(root, [[-2.6 + i * 1.75, -3.8, 0]], dyn);
    for (let i = 0; i < 4; i++) { cyl(root, 0.05, 0.06, 0.95, '#c9ccd2', [-3 + i * 1.3, 0.47, 0.3], 8); if (i < 3) cyl(root, 0.015, 0.015, 1.3, '#a3162b', [-2.35 + i * 1.3, 0.85, 0.3], 6, [0, 0, Math.PI / 2]); }
    const atm = g0(root, 4.0, 2.4, -Math.PI / 2); box(atm, 0.9, 1.8, 0.7, '#2a2a30', [0, 0.9, 0]); box(atm, 0.5, 0.35, 0.02, glow('#3bd8ff'), [0, 1.35, 0.36]); sign(atm, 'ATM', [0, 1.95, 0.36], 0, '#c0392b', '#ffffff', 0.8);
    sign(root, 'BANK NUSANTARA', [0, 3.0, -4.46], 0, '#1f4f8a', '#f2c94c', 3.2);
    for (const x of [-2.5, 2.5]) for (const z of [-2, 2]) ceilLight(x, z, '#fbfbff', 1.6);
    PROPS.tanaman?.(root, -4, 3.6, 0, dyn);
  } else if (kind === 'tokokue') {
    room(root, W, D, H, M('#ffffff', { map: tiles('#f6e7d8', '#efd9c4', 6), roughness: 0.6 }), '#f2d6e0');
    const et = g0(root, 0, -3.2); box(et, 5, 0.9, 0.9, '#b07a5a', [0, 0.45, 0]); mesh(new THREE.BoxGeometry(5, 0.55, 0.9), M('#dff2ff', { transparent: true, opacity: 0.12, roughness: 0.05, depthWrite: false }), et, [0, 1.2, 0]);
    const r = rng(12); for (let i = 0; i < 12; i++) { const x = -2.2 + (i % 6) * 0.88, y = i < 6 ? 0.98 : 1.28; if (i % 3 === 2) for (let k = 0; k < 3; k++) cupcake(et, [x - 0.12 + k * 0.12, y - 0.06, (k % 2) * 0.1 - 0.05], 1.2, ['#ffc8d8', '#fff4ec', '#6a3a20'][k]); else kueTart(et, [x, y - 0.07, 0], 0.15, { rasa: i % 2 ? 'cokelat' : 'krim', krim: ['#fff8f0', '#ffd8e4', '#fff0c8'][i % 3] }); }
    const oven = g0(root, 3.4, -4.1); box(oven, 1.4, 1.6, 0.7, '#c9ccd2', [0, 0.8, 0], [0, 0, 0], { metalness: 0.6, roughness: 0.3 }); box(oven, 1.1, 0.6, 0.02, M('#ff9a3a', { emissive: '#ff7a1a', emissiveIntensity: 0.8 }), [0, 0.9, 0.36]);
    sign(root, 'TOKO KUE MANIS', [-0.4, 2.55, -4.46], 0, '#e8577a', '#ffffff', 2.6);
    table(root, [-2.6, 0, 2.2], '#f4f1ea'); table(root, [2.6, 0, 2.2], '#f4f1ea');
    windowOn(root, [-4.48, 1.7, 0], Math.PI / 2, 2, 1.4, time); ceilLight(0, 0);
    seatChairs('#e8577a');
  } else if (kind === 'kantin') {
    room(root, W, D, H, M('#ffffff', { map: tiles('#e2dccf', '#d4cdbd', 6), roughness: 0.7 }), '#f2e6c4');
    for (let i = 0; i < 3; i++) { const st = g0(root, -3 + i * 3, -3.8); box(st, 2.4, 1.0, 0.8, ['#3a8ad6', '#e9b44c', '#6b8f5a'][i], [0, 0.5, 0]); box(st, 2.6, 0.08, 1.2, '#f2f2f0', [0, 2.3, 0.2]); sign(st, ['BAKSO', 'NASI GORENG', 'ES TEH'][i], [0, 2.55, 0.6], 0, ['#1f4f8a', '#b0761a', '#3e6a2a'][i], '#ffffff', 1.8); for (let j = 0; j < 4; j++) { if (i === 0) mangkukBakso(st, [-0.8 + j * 0.5, 1.0, 0.1], 0.1, j); else if (i === 1) nasiGorengPiring(st, [-0.8 + j * 0.5, 1.0, 0.1], 0.12, j); else { const gl = cyl(st, 0.045, 0.04, 0.14, M('#c8803a', { transparent: true, opacity: 0.8, roughness: 0.1 }), [-0.8 + j * 0.5, 1.07, 0.1], 12); } } }
    for (const [x, z] of [[-2.4, 0.4], [2.4, 0.4], [-2.4, 2.8], [2.4, 2.8]]) { box(root, 1.8, 0.05, 0.8, '#c9a27a', [x, 0.72, z]); for (const sx of [-0.8, 0.8]) box(root, 0.05, 0.72, 0.7, '#555', [x + sx, 0.36, z]); for (const dz of [-0.6, 0.6]) box(root, 1.8, 0.05, 0.3, '#8a6a4a', [x, 0.45, z + dz]); }
    people(root, [[-2.4, 1.1, Math.PI], [2.4, 3.5, Math.PI]], dyn);
    ceilLight(-2, 0); ceilLight(2, 0);
    seatChairs('#8a6a4a');
  } else if (kind === 'masjiddalam') {
    room(root, W, D, 4.4, M('#ffffff', { map: tex(256, 256, (g, w, h) => { g.fillStyle = '#2f6b4a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d9b14a'; g.lineWidth = 4; for (let x = 0; x < w; x += 64) { g.beginPath(); g.moveTo(x + 8, h - 8); g.lineTo(x + 8, 50); g.quadraticCurveTo(x + 32, 6, x + 56, 50); g.lineTo(x + 56, h - 8); g.stroke(); } }), roughness: 1 }), '#f4f1ea');
    root.children[0].material.map.repeat.set(4, 4);
    const mih = g0(root, 0, -4.4); box(mih, 1.8, 2.8, 0.3, '#d9c9a3', [0, 1.4, 0]); mesh(new THREE.CircleGeometry(0.9, 24, 0, Math.PI), M('#c9b78f'), mih, [0, 2.8, 0.16], [0, 0, 0], [1, 1, 1], false); box(mih, 1.3, 2.2, 0.05, '#2f6b4a', [0, 1.1, 0.16]);
    const mimbar = g0(root, 2.0, -3.8); box(mimbar, 0.9, 1.0, 1.0, '#6b4a32', [0, 0.5, 0]); box(mimbar, 0.9, 1.6, 0.1, '#6b4a32', [0, 1.3, -0.45]);
    for (const x of [-4.46, 4.46]) for (const z of [-2.2, 0.6, 3.2]) { mesh(new THREE.PlaneGeometry(1.1, 2.0), M('#cfe6ff', { emissive: '#b8d8ff', emissiveIntensity: time === 'night' ? 0.1 : 0.6 }), root, [x, 2.2, z], [0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0], [1, 1, 1], false); }
    const chand = g0(root, 0, 0, 0, 3.4); mesh(new THREE.TorusGeometry(0.9, 0.04, 8, 32), M('#d9b14a', { metalness: 0.8, roughness: 0.3 }), chand, [0, 0, 0], [Math.PI / 2, 0, 0]); for (let i = 0; i < 8; i++) ball(chand, 0.08, glow('#fff0c0'), [Math.cos(i * 0.785) * 0.9, -0.08, Math.sin(i * 0.785) * 0.9]); const CL = new THREE.PointLight('#fff0d0', 3, 12, 2); CL.position.set(0, 3.2, 0); root.add(CL);
    sign(root, 'بسم الله', [0, 3.4, -4.4], 0, '#2f6b4a', '#d9b14a', 2);
  // ===================== everyday, outdoors =====================
  } else if (kind === 'kolamrenang') {
    ground(root, tiles('#c9d2cf', '#bcc6c3', 6), '#ffffff', 40);
    const pool = g0(root, 4.2, -2); box(pool, 8.4, 0.2, 12.4, '#f2f2f0', [0, 0.1, 0]);
    const wgeo = new THREE.PlaneGeometry(8, 12, 30, 30); const wtr = mesh(wgeo, M('#3fb4e6', { roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.9 }), pool, [0, 0.12, 0], [-Math.PI / 2, 0, 0]); wtr.castShadow = false;
    const P = wgeo.attributes.position, base = Float32Array.from(P.array); dyn.push((t) => { for (let i = 0; i < P.count; i++) P.array[i * 3 + 2] = Math.sin(base[i * 3] * 1.3 + t * 1.6) * 0.03 + Math.cos(base[i * 3 + 1] * 1.1 + t * 1.2) * 0.03; P.needsUpdate = true; });
    for (let i = 0; i < 5; i++) { const lane = group(pool, [-3.2 + i * 1.6, 0.16, 0]); for (let j = 0; j < 24; j++) ball(lane, 0.06, j % 2 ? '#d7263d' : '#ffffff', [0, 0, -5.8 + j * 0.5]); }
    const ladder = g0(root, 0.1, -6.5); for (const sx of [-0.3, 0.3]) mesh(new THREE.TorusGeometry(0.3, 0.025, 6, 16, Math.PI), M('#c9ccd2', { metalness: 0.8 }), ladder, [sx, 0.5, 0.2], [0, Math.PI / 2, 0]);
    for (const [x, z] of [[-2.8, -3], [-2.8, -0.5], [-2.8, 2]]) { const l = g0(root, x, z, Math.PI / 2); box(l, 0.7, 0.12, 1.8, '#ffffff', [0, 0.35, 0]); box(l, 0.7, 0.6, 0.1, '#ffffff', [0, 0.6, -0.85], [-0.6, 0, 0]); }
    const um = g0(root, -4, 0.8); cyl(um, 0.03, 0.03, 2.4, '#ffffff', [0, 1.2, 0], 6); cone(um, 1.3, 0.6, '#3a8ad6', [0, 2.5, 0], 12);
    const dive = g0(root, 4.2, -8.6); box(dive, 0.6, 0.1, 2.0, '#3a8ad6', [0, 1.0, 0.8]); box(dive, 0.6, 1.0, 0.4, '#c9ccd2', [0, 0.5, 0]);
    for (let i = 0; i < 8; i++) PROPS.tanaman?.(root, -6 + (i % 4) * 4, i < 4 ? -10 : 8, 0, dyn);
    people(root, [[6.5, 4.6, Math.PI], [-3.2, 3.6, 2.2]], dyn);
  } else if (kind === 'pasarmalam') {
    ground(root, noise('#5a5048', ['#4e463e', '#665c52'], 2400, 41), '#ffffff', 34);
    const fw = g0(root, 9, -10); for (const sx of [-1, 1]) { box(fw, 0.25, 9, 0.25, '#c9ccd2', [sx * 0.9, 4.5, 2], [0, 0, sx * -0.18]); box(fw, 0.25, 9, 0.25, '#c9ccd2', [sx * 0.9, 4.5, -2], [0, 0, sx * -0.18]); }
    const wheel = group(fw, [0, 8.5, 0]); wheel.rotation.y = Math.PI / 2; mesh(new THREE.TorusGeometry(6, 0.12, 8, 64), M('#e9e6dc', { emissive: '#ffcf6a', emissiveIntensity: night ? 0.8 : 0 }), wheel, [0, 0, 0]);
    const cars = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; box(wheel, 0.06, 6, 0.06, '#c9ccd2', [Math.cos(a) * 3, Math.sin(a) * 3, 0], [0, 0, a + Math.PI / 2]); ball(wheel, 0.12, glow(['#ff5a5a', '#ffd35a', '#5ad1ff', '#7dff6a'][i % 4]), [Math.cos(a) * 6, Math.sin(a) * 6, 0]); const c = group(fw, [0, 0, 0]); box(c, 0.9, 0.8, 0.9, ['#d7263d', '#2a5ab0', '#e9b44c', '#2e9a44'][i % 4], [0, -0.5, 0], [0, 0, 0], { round: true }); cars.push([c, a]); }
    dyn.push((t) => { const r = t * 0.12; wheel.rotation.x = r; cars.forEach(([c, a]) => c.position.set(0, 8.5 + Math.sin(a + r) * 6, Math.cos(a + r) * -6)); });
    for (let i = 0; i < 6; i++) { const s = g0(root, -7 + i * 2.6, -5.2); box(s, 2.2, 1.0, 1.1, ['#d7263d', '#2a5ab0', '#e9b44c', '#2e9a44', '#8a4f7d', '#e94b3c'][i], [0, 0.5, 0]); for (const sx of [-1, 1]) box(s, 0.06, 2.2, 0.06, '#c9ccd2', [sx * 1.05, 1.1, 0.5]); box(s, 2.4, 0.08, 1.4, ['#ffffff', '#ffd35a'][i % 2], [0, 2.25, 0.2], [0.15, 0, 0]); sign(s, ['GULALI', 'SOSIS BAKAR', 'LEMPAR GELANG', 'JAGUNG', 'MAINAN', 'TAHU BULAT'][i], [0, 1.9, 0.62], 0, '#1b1b1e', '#ffd35a', 1.6, true); const L = new THREE.PointLight('#ffd7a0', night ? 2 : 0, 5, 2); L.position.set(-7 + i * 2.6, 2, -4.6); root.add(L); }
    stringLights(root, [-9, 3.2, -3.5], [8, 3.2, -3.5], 30, dyn); stringLights(root, [-9, 3.4, 3.5], [8, 3.0, -3.0], 30, dyn);
    people(root, [[-4, -3, 0.3], [2, -3.4, -0.4], [5, 2, 2.4], [-6, 3, 1.4]], dyn, [0, 4.5, 7]);
  } else if (kind === 'kantorpolisi') {
    ground(root, noise('#9a9a96', ['#8e8e8a', '#a6a6a2'], 1800, 42), '#ffffff', 40);
    building(root, [7, 0, -6], -0.3, 12, 6.5, M('#efe9dc', { roughness: 0.9 }), M('#5a4a3a'), 'POLISI', '#3e3427', '#7fa8c9', 2);
    const ps = g0(root, 7, -1.4, -0.3); for (const sx of [-1, 1]) box(ps, 0.3, 2.8, 0.3, '#efe9dc', [sx * 1.6, 1.4, 0]); box(ps, 3.8, 0.25, 2.2, '#5a4a3a', [0, 2.9, -0.6]);
    car(root, 2.5, -3.6, 0.3, '#f2f2f0', '#1b1b1e'); const lb = g0(root, 2.5, -3.6, 0.3); const blue = box(lb, 0.25, 0.14, 0.25, glow('#3b7bff'), [0.3, 2.05, -0.1]), red = box(lb, 0.25, 0.14, 0.25, glow('#ff3b3b'), [-0.3, 2.05, -0.1]); dyn.push((t) => { const on = Math.floor(t * 4) % 2; blue.visible = !!on; red.visible = !on; });
    const fl = g0(root, -2.4, -4.5); cyl(fl, 0.05, 0.06, 7, '#c9ccd2', [0, 3.5, 0], 8); const flag = group(fl, [0, 6.6, 0]); box(flag, 1.4, 0.45, 0.02, '#d7263d', [0.7, 0.22, 0]); box(flag, 1.4, 0.45, 0.02, '#ffffff', [0.7, -0.22, 0]); dyn.push((t) => flag.rotation.y = Math.sin(t * 2) * 0.25);
    lamp(-3, 3); people(root, [[4.5, 0.4, -0.5]], dyn, [0, 6, 8]);
  } else if (kind === 'posdamkar') {
    ground(root, noise('#9a9a96', ['#8e8e8a', '#a6a6a2'], 1800, 43), '#ffffff', 40);
    const st = g0(root, 7, -6.5, -0.25); box(st, 13, 6.4, 7, '#c0392b', [0, 3.2, 0]); box(st, 13.4, 0.35, 7.4, '#2a2a2e', [0, 6.6, 0]); for (let i = 0; i < 3; i++) box(st, 3.4, 4, 0.1, '#e9e6dc', [-4.2 + i * 4.2, 2, 3.52]); sign(st, 'PEMADAM KEBAKARAN', [0, 5.2, 3.56], 0, '#1b1b1e', '#ffffff', 6);
    const tw = g0(root, 14, -9); box(tw, 2, 11, 2, '#c0392b', [0, 5.5, 0]); box(tw, 2.4, 0.3, 2.4, '#2a2a2e', [0, 11, 0]);
    truck(root, 3.5, -2.6, -0.25 + Math.PI, '#d7263d');
    for (let i = 0; i < 5; i++) { const h = g0(root, -2.6 + i * 0.8, -4.6); cyl(h, 0.22, 0.22, 0.3, '#d6a21a', [0, 0.15, 0], 16); }
    const hyd = g0(root, -1.6, 1.8); cyl(hyd, 0.14, 0.16, 0.7, '#d7263d', [0, 0.35, 0], 12); ball(hyd, 0.15, '#d7263d', [0, 0.72, 0]); cyl(hyd, 0.05, 0.05, 0.4, '#d7263d', [0, 0.45, 0], 8, [0, 0, Math.PI / 2]);
    lamp(-3, -2); people(root, [[1.4, -4.2, 0.5]], dyn, [0, 6, 8]);
  } else if (kind === 'terminal') {
    ground(root, noise('#7a7a76', ['#6e6e6a', '#86867f'], 1800, 44), '#ffffff', 40);
    const cn = g0(root, 0, -3.2); for (let i = 0; i < 6; i++) box(cn, 0.25, 3.8, 0.25, '#c9ccd2', [-10 + i * 4, 1.9, 0]); box(cn, 24, 0.25, 5, '#2a5ab0', [-0, 3.9, -1.2]); box(cn, 24, 0.3, 4, '#d9d4c7', [0, 0.15, -1.8]);
    sign(root, 'TERMINAL BUS ANTARKOTA', [0, 4.6, -0.8], 0, '#1f4f8a', '#ffffff', 7);
    for (let i = 0; i < 5; i++) box(root, 1.6, 0.08, 0.45, '#e9b44c', [-8 + i * 4, 0.75, -4.6]);
    busV(root, -10, 9, Math.PI / 2, '#e9b44c', 'PADANG - JAKARTA'); busV(root, 9, 10, -Math.PI / 2, '#2e9a44', 'BUKITTINGGI');
    const bus3 = busV(root, 20, -8, Math.PI / 2, '#d7263d', 'MEDAN'); dyn.push((t) => bus3.position.x = 30 - ((t * 3) % 60));
    const tk = g0(root, 8, -2); box(tk, 2.2, 2.2, 1.6, '#f2f2f0', [0, 1.1, 0]); sign(tk, 'LOKET TIKET', [0, 2.5, 0.82], 0, '#c0392b', '#ffffff', 2);
    people(root, [[-3, -2.6, 0.2], [-1.6, -3, -0.5], [3, -2.4, 0.4], [5, -3.6, 2]], dyn, [0, 1.6, 8]); lamp(-4, 2.4); lamp(4, 2.4);
  } else if (kind === 'lapanganbasket') {
    ground(root, noise('#7a8a6a', ['#6e7e5e', '#86967a'], 1800, 45), '#ffffff', 40);
    const crt = mesh(new THREE.PlaneGeometry(15, 26), M('#c96a3a', { roughness: 0.8 }), root, [3, 0.004, 0], [-Math.PI / 2, 0, 0]); crt.castShadow = false;
    const lm = M('#ffffff'); for (const z of [-12.9, 0, 12.9]) box(root, 15, 0.01, 0.08, lm, [3, 0.01, z]); for (const x of [-4.45, 10.45]) box(root, 0.08, 0.01, 26, lm, [x, 0.01, 0]); mesh(new THREE.TorusGeometry(1.8, 0.04, 4, 40), lm, root, [3, 0.01, 0], [Math.PI / 2, 0, 0]);
    for (const z of [-12.2, 12.2]) { const h = g0(root, 3, z, z > 0 ? Math.PI : 0); cyl(h, 0.08, 0.1, 3.4, '#2a2a2e', [0, 1.7, -0.6], 8); box(h, 1.8, 1.1, 0.06, '#ffffff', [0, 3.4, 0]); box(h, 0.6, 0.45, 0.065, M('#ffffff', { emissive: '#000000' }), [0, 3.25, 0.01]); mesh(new THREE.TorusGeometry(0.23, 0.02, 6, 20), M('#e0442b'), h, [0, 3.05, 0.3], [Math.PI / 2, 0, 0]); }
    PROPS.bola?.(root, 1.4, 1.2, 0, dyn);
    fence(root, -6, 12, -14, '#4a5a6a'); for (let i = 0; i < 6; i++) PROPS.tanaman?.(root, -6, -10 + i * 4, 0, dyn);
    people(root, [[6, -4, 2.6], [7, 3, -1]], dyn, null);
  } else if (kind === 'kampung') {
    ground(root, noise('#7fa35a', ['#6d934b', '#8cb066', '#7a6a4a'], 2600, 46), '#ffffff', 34);
    const rp = g0(root, 6.5, -5, -0.4); const wood = M('#8a6a44', { map: planks('#8a6a44', '#7a5c3a'), roughness: 1 });
    for (const [x, z] of [[-2.4, -2], [2.4, -2], [-2.4, 2], [2.4, 2], [0, -2], [0, 2]]) box(rp, 0.2, 1.4, 0.2, '#5a4030', [x, 0.7, z]);
    box(rp, 5.4, 2.6, 4.4, wood, [0, 2.7, 0]); const rf = cone(rp, 4.2, 2.2, '#8a3a2a', [0, 5.1, 0], 4, [0, Math.PI / 4, 0]); rf.scale.set(1.2, 1, 1);
    box(rp, 1.0, 1.6, 0.06, '#5a4030', [0.6, 2.4, 2.23]); box(rp, 0.9, 0.8, 0.06, '#2a2a2e', [-1.4, 2.8, 2.23]);
    for (let i = 0; i < 5; i++) box(rp, 1.0, 0.06, 0.25, '#5a4030', [0.6, 0.2 + i * 0.28, 2.6 + i * 0.25]);
    for (let i = 0; i < 7; i++) { const b = g0(root, -7 + (i % 4) * 1.6, -6 - Math.floor(i / 4) * 2.5); cyl(b, 0.1, 0.13, 2.6, '#7a8a4a', [0, 1.3, 0], 8); for (let j = 0; j < 5; j++) { const l = group(b, [0, 2.6, 0]); l.rotation.set(0.9, j * 1.25, 0); box(l, 0.35, 0.02, 1.8, M('#4f8f3a', { side: THREE.DoubleSide }), [0, 0, 0.8]); } }
    const well = g0(root, -3.2, 2.4); cyl(well, 0.6, 0.65, 0.7, M('#8a8478', { roughness: 1 }), [0, 0.35, 0], 16); for (const sx of [-1, 1]) box(well, 0.08, 1.4, 0.08, '#5a4030', [sx * 0.55, 1.05, 0]); box(well, 1.3, 0.08, 0.08, '#5a4030', [0, 1.75, 0]);
    for (let i = 0; i < 3; i++) PROPS.ayam?.(root, 2 + i * 0.8, 2.8 + (i % 2), i, dyn);
    fence(root, -10, 12, 6.5, '#8a6a44');
    for (const [x, z, s] of [[-11, -9, 1.4], [12, -12, 1.5], [-14, 3, 1.3], [10, 6, 1.2], [-4, -14, 1.6], [16, -2, 1.3]]) pohon(root, x, z, s, 'rindang', Math.round(x * 7 + z));
    for (const [x, z] of [[4.5, -2.5], [9.5, -3], [-5.5, -3.5], [-8, 4], [6, 5]]) semak(root, x, z, 1.1, { seed: Math.round(x * 5 + z), bunga: 'kecil', warna: ['#e94d8a', '#ffd23f', '#ffffff'] });
    petakBunga(root, 3.5, 4.2, 3, 1.2, ['kecil', 'mawar'], { seed: 31, dens: 40, soil: true });
    people(root, [[3, -1.8, 0.6]], dyn, [0, 4, 6]);
  }
  const ins = EXTRA_INFO[kind]?.inside;
  return { CURB: -1e9, ROADW: 0, cat: null, bounds: ins ? 3.85 : 0, groundAt: () => 0, update(t) { dyn.forEach(f => f(t)); } };
}

// ---------------- horror and other new props (placed by addSceneProps next to the pair) ----------------
const P2 = {
  hantu(root, x, z, yaw, dyn) { // a white sheet ghost that floats and sways
    const g = g0(root, x, z, yaw, 0); const sm = M('#f4f4f0', { transparent: true, opacity: 0.88, roughness: 0.6, emissive: '#cfe6ff', emissiveIntensity: 0.25 });
    ball(g, 0.32, sm, [0, 1.75, 0], [1, 1.05, 1]); const skirt = cyl(g, 0.32, 0.5, 1.1, sm, [0, 1.2, 0], 20); skirt.material.side = THREE.DoubleSide;
    for (const sx of [-1, 1]) ball(g, 0.06, '#141014', [sx * 0.11, 1.8, 0.28], [1, 1.4, 0.6]); ball(g, 0.07, '#141014', [0, 1.62, 0.3], [1, 1.3, 0.5]);
    dyn.push((t) => { g.position.y = 0.25 + Math.sin(t * 1.8 + x) * 0.15; g.rotation.z = Math.sin(t * 1.2) * 0.08; });
  },
  pocong(root, x, z, yaw, dyn) { // cartoon wrapped ghost that hops
    const g = g0(root, x, z, yaw); const cl = M('#ecebe4', { roughness: 0.95 }); mesh(new THREE.CapsuleGeometry(0.28, 1.2, 8, 16), cl, g, [0, 0.9, 0]); ball(g, 0.25, cl, [0, 1.75, 0]); cone(g, 0.08, 0.25, cl, [0, 2.05, 0], 8);
    for (const y of [1.55, 0.25]) mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 12), cl, g, [0, y === 1.55 ? 1.98 : 0.25, 0], [Math.PI / 2, 0, 0]); ball(g, 0.2, '#b8b3a6', [0, 1.75, 0.1], [0.9, 1, 0.5]);
    for (const sx of [-1, 1]) ball(g, 0.035, '#141014', [sx * 0.07, 1.78, 0.28]);
    dyn.push((t) => { g.position.y = Math.abs(Math.sin(t * 3.2)) * 0.3; });
  },
  kuntilanak(root, x, z, yaw, dyn) { // floating lady ghost in a long white dress with long black hair
    const g = g0(root, x, z, yaw); const dr = M('#f2f0ea', { transparent: true, opacity: 0.9, side: THREE.DoubleSide, emissive: '#d0e0ff', emissiveIntensity: 0.2 });
    cyl(g, 0.18, 0.55, 1.6, dr, [0, 1.0, 0], 20); ball(g, 0.17, M('#e9e2d6'), [0, 2.0, 0]); const hair = M('#0e0c0e', { roughness: 0.8 }); cyl(g, 0.2, 0.26, 1.2, hair, [0, 1.5, -0.05], 16); ball(g, 0.2, hair, [0, 2.06, -0.02], [1, 1, 1]); box(g, 0.32, 0.5, 0.05, hair, [0, 1.85, 0.15]);
    for (const sx of [-1, 1]) cyl(g, 0.04, 0.035, 0.6, dr, [sx * 0.25, 1.5, 0.15], 8, [-0.9, 0, sx * 0.3]);
    dyn.push((t) => { g.position.y = 0.4 + Math.sin(t * 1.3) * 0.12; g.position.x = x + Math.sin(t * 0.5) * 0.4; });
  },
  nisan(root, x, z, yaw) { tomb(root, x, z, yaw, 0, 2); },
  pohon_mati(root, x, z) { deadTree(root, x, z, 0.9, 9); },
  peti_mati(root, x, z, yaw) { const g = g0(root, x, z, yaw); const w = M('#3a2418', { roughness: 0.6 }); box(g, 0.75, 0.5, 2.0, w, [0, 0.25, 0]); box(g, 0.8, 0.12, 2.05, w, [0, 0.55, 0], [0, 0.04, 0.03]); box(g, 0.08, 0.02, 0.5, '#c9a24a', [0, 0.62, -0.3], [0, 0, 0], { metalness: 0.7 }); box(g, 0.3, 0.02, 0.08, '#c9a24a', [0, 0.62, -0.4], [0, 0, 0], { metalness: 0.7 }); },
  labu(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw); ball(g, 0.3, M('#e8771a', { roughness: 0.6 }), [0, 0.26, 0], [1.2, 0.85, 1.2]); cyl(g, 0.03, 0.04, 0.12, '#4a6a2a', [0, 0.55, 0], 6); for (const sx of [-1, 1]) cone(g, 0.06, 0.08, glow('#ffd35a'), [sx * 0.1, 0.32, 0.32], 3, [Math.PI / 2, 0, 0]); box(g, 0.2, 0.05, 0.02, glow('#ffd35a'), [0, 0.18, 0.35]); const L = new THREE.PointLight('#ff9a2a', 0.8, 3, 2); L.position.set(0, 0.3, 0.2); g.add(L); dyn.push((t) => L.intensity = 0.7 + Math.sin(t * 11) * 0.15); },
  jaring_laba(root, x, z, yaw) { const g = g0(root, x, z, yaw); box(g, 0.05, 2.0, 0.05, '#3a2c20', [-0.6, 1.0, 0]); box(g, 0.05, 2.0, 0.05, '#3a2c20', [0.6, 1.0, 0]); cobweb(g, [-0.55, 1.95, 0.03], 0, 1.1); ball(g, 0.05, '#141014', [-0.1, 1.5, 0.05]); },
  kelelawar(root, x, z, yaw, dyn) { const bats = []; for (let i = 0; i < 5; i++) { const b = group(root, [x, 3, z]); ball(b, 0.06, '#1b1418', [0, 0, 0]); const wl = [-1, 1].map(sx => box(b, 0.22, 0.01, 0.1, '#1b1418', [sx * 0.12, 0, 0])); bats.push([b, wl, i]); } dyn.push((t) => bats.forEach(([b, wl, i]) => { const a = t * 0.9 + i * 1.3; b.position.set(x + Math.cos(a) * (2 + i * 0.3), 3 + Math.sin(a * 2.3) * 0.5 + i * 0.2, z + Math.sin(a) * (2 + i * 0.3)); b.rotation.y = -a; wl.forEach((w, k) => w.rotation.z = (k ? -1 : 1) * Math.sin(t * 18 + i) * 0.7); })); },
  gagak(root, x, z, yaw, dyn) { const g = g0(root, x + 0.4, z, yaw, 2.6); const bk = M('#141218', { roughness: 0.5 }); ball(g, 0.12, bk, [0, 0, 0], [1, 0.9, 1.5]); ball(g, 0.08, bk, [0, 0.1, 0.14]); cone(g, 0.025, 0.08, '#3a3a40', [0, 0.1, 0.24], 6, [Math.PI / 2, 0, 0]); ball(g, 0.015, glow('#ff3b3b'), [0.04, 0.13, 0.19]); box(g, 0.1, 0.02, 0.2, bk, [0, -0.02, -0.18], [0.3, 0, 0]); dyn.push((t) => g.rotation.y = yaw + Math.sin(t * 0.9) * 0.6); },
  boneka_seram(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw); box(g, 0.5, 0.45, 0.45, '#5a4636', [0, 0.22, 0]); const d = group(g, [0, 0.45, 0]); ball(d, 0.14, '#e9d6c4', [0, 0.32, 0]); cyl(d, 0.1, 0.14, 0.25, '#7a1f2b', [0, 0.1, 0], 10); for (const sx of [-1, 1]) { ball(d, 0.03, '#141014', [sx * 0.05, 0.34, 0.12]); } box(d, 0.08, 0.01, 0.01, '#141014', [0, 0.27, 0.13], [0, 0, 0.3]); ball(d, 0.15, '#3a2418', [0, 0.38, -0.03], [1.05, 0.9, 1]); dyn.push((t) => d.rotation.y = Math.sin(t * 0.4) > 0.8 ? 0.8 : 0); },
  lentera(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw); cyl(g, 0.12, 0.14, 0.05, '#2a2a2e', [0, 0.03, 0], 10); box(g, 0.2, 0.3, 0.2, M('#fff0c0', { emissive: '#ffb84a', emissiveIntensity: 1.2, transparent: true, opacity: 0.85 }), [0, 0.2, 0]); cyl(g, 0.02, 0.02, 0.1, '#2a2a2e', [0, 0.4, 0], 6); const L = new THREE.PointLight('#ffb84a', 1.4, 5, 2); L.position.set(0, 0.25, 0); g.add(L); dyn.push((t) => L.intensity = 1.3 + Math.sin(t * 9) * 0.15); },
  rantai(root, x, z, yaw, dyn) { const c = group(root, [x, 3.2, z]); for (let j = 0; j < 14; j++) mesh(new THREE.TorusGeometry(0.04, 0.012, 6, 10), M('#5a5a60', { metalness: 0.8, roughness: 0.4 }), c, [0, -j * 0.07, 0], [0, j % 2 ? Math.PI / 2 : 0, 0]); dyn.push((t) => c.rotation.z = Math.sin(t * 1.1) * 0.12); },
  tengkorak(root, x, z, yaw) { const g = g0(root, x, z, yaw); ball(g, 0.14, '#e9e2d0', [0, 0.14, 0], [1, 0.95, 1.1]); box(g, 0.14, 0.06, 0.1, '#e9e2d0', [0, 0.04, 0.08]); for (const sx of [-1, 1]) ball(g, 0.035, '#141014', [sx * 0.05, 0.16, 0.13]); cone(g, 0.02, 0.04, '#141014', [0, 0.1, 0.15], 3, [Math.PI / 2, 0, 0]); },
  sumur(root, x, z, yaw) { const g = g0(root, x, z, yaw); cyl(g, 0.6, 0.65, 0.75, M('#6f6a60', { roughness: 1 }), [0, 0.37, 0], 16); cyl(g, 0.5, 0.5, 0.02, '#050505', [0, 0.74, 0], 16); for (const sx of [-1, 1]) box(g, 0.08, 1.4, 0.08, '#3a2c20', [sx * 0.55, 1.05, 0]); box(g, 1.3, 0.08, 0.08, '#3a2c20', [0, 1.75, 0]); },
  bianglala(root, x, z, yaw, dyn) { const g = g0(root, x, z, yaw); const w = group(g, [0, 5, 0]); mesh(new THREE.TorusGeometry(4, 0.1, 8, 48), M('#e9e6dc', { emissive: '#ffcf6a', emissiveIntensity: 0.5 }), w, [0, 0, 0]); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; ball(w, 0.1, glow(['#ff5a5a', '#ffd35a', '#5ad1ff'][i % 3]), [Math.cos(a) * 4, Math.sin(a) * 4, 0]); box(w, 0.5, 0.5, 0.5, ['#d7263d', '#2a5ab0', '#e9b44c'][i % 3], [Math.cos(a) * 4, Math.sin(a) * 4 - 0.4, 0]); } for (const sx of [-1, 1]) box(g, 0.15, 5.5, 0.15, '#c9ccd2', [sx * 0.8, 2.7, 0], [0, 0, sx * -0.15]); dyn.push((t) => w.rotation.z = t * 0.15); },
  ring_light(root, x, z, yaw) { const g = g0(root, x, z, yaw); cyl(g, 0.015, 0.02, 1.5, '#1b1b1e', [0, 0.75, 0], 6); mesh(new THREE.TorusGeometry(0.25, 0.03, 10, 28), M('#ffffff', { emissive: '#ffffff', emissiveIntensity: 1.2 }), g, [0, 1.6, 0]); },
  kamera_tripod(root, x, z, yaw) { const g = g0(root, x, z, yaw); for (let i = 0; i < 3; i++) cyl(g, 0.012, 0.012, 1.4, '#1b1b1e', [Math.sin(i * 2.1) * 0.2, 0.7, Math.cos(i * 2.1) * 0.2], 4, [Math.cos(i * 2.1) * 0.15, 0, -Math.sin(i * 2.1) * 0.15]); box(g, 0.22, 0.15, 0.3, '#1b1b1e', [0, 1.45, 0]); cyl(g, 0.06, 0.06, 0.12, '#2a2a30', [0, 1.45, 0.2], 12, [Math.PI / 2, 0, 0]); },
  mobil_polisi(root, x, z, yaw, dyn) { const g = car(root, x, z, yaw, '#f2f2f0', '#1b1b1e'); const b = box(g, 0.25, 0.14, 0.25, glow('#3b7bff'), [0.3, 2.05, -0.1]), r = box(g, 0.25, 0.14, 0.25, glow('#ff3b3b'), [-0.3, 2.05, -0.1]); dyn.push((t) => { const on = Math.floor(t * 4) % 2; b.visible = !!on; r.visible = !on; }); },
  mobil_damkar(root, x, z, yaw) { truck(root, x, z, yaw, '#d7263d'); },
  meja_operasi(root, x, z, yaw) { const g = g0(root, x, z, yaw); box(g, 0.7, 0.1, 1.9, '#9fd3c7', [0, 0.85, 0]); cyl(g, 0.08, 0.2, 0.8, '#c9ccd2', [0, 0.4, 0], 10); const lp = group(g, [0, 2.4, 0]); cyl(lp, 0.4, 0.3, 0.15, '#e9e6dc', [0, 0, 0], 16); cyl(lp, 0.3, 0.3, 0.02, glow('#ffffff'), [0, -0.08, 0], 16); },
  dumbel(root, x, z, yaw) { const g = g0(root, x, z, yaw); for (const dz of [0, 0.3]) { cyl(g, 0.02, 0.02, 0.3, '#c9ccd2', [0, 0.08, dz], 6, [0, 0, Math.PI / 2]); for (const sx of [-1, 1]) cyl(g, 0.08, 0.08, 0.06, '#1b1b1e', [sx * 0.13, 0.08, dz], 12, [0, 0, Math.PI / 2]); } },
  papan_skor(root, x, z, yaw) { const g = g0(root, x, z, yaw); for (const sx of [-1, 1]) box(g, 0.1, 2.4, 0.1, '#2a2a2e', [sx * 0.9, 1.2, 0]); box(g, 2.0, 1.0, 0.12, '#1b1b1e', [0, 2.6, 0]); sign(g, '12 : 10', [0, 2.6, 0.07], 0, '#1b1b1e', '#ffcf3a', 1.8, true); },
};
Object.assign(PROPS, P2);
for (const k of ['hantu', 'pocong', 'kuntilanak', 'pohon_mati', 'jaring_laba', 'boneka_seram', 'ring_light', 'kamera_tripod', 'meja_operasi', 'papan_skor', 'sumur']) TALL.add(k);
for (const k of ['mobil_polisi', 'mobil_damkar', 'bianglala']) FAR.add(k);
for (const k of ['kelelawar']) SKY.add(k);

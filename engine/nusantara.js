// nusantara.js — Indonesian landmark and regional sets for motion-3D aan.
// The pair stands near the origin; the landmark sits on the +x side (behind the second
// character in two-shots), local scenery and people fill the other directions. Floors at y=0.
import { pohon } from './alam.js';
import { THREE, RoundedBoxGeometry, M, mesh, group, rng, canvasTex } from './core.js';
import { PROPS } from './sets.js';
import { buildPed, animPed } from './world.js';

export const NUSANTARA_INFO = {
  monas: {}, kotatua: {}, gedungsate: {}, malioboro: {}, tugujogja: {}, borobudur: {}, prambanan: {}, bromo: {}, joglo: {}, angkringan: { sit: true },
  pantaipadang: {}, sitinurbaya: {}, masjidraya: {}, alhakim: {}, airmanis: {}, batangarau: {}, mandeh: {}, pasumpahan: {}, rumahmakan: { sit: true }, pasarraya: {},
  mall: {}, mallindoor: {}, miepedas: { sit: true }, kantorgubernur: {}, balaikota: {}, perkantoran: {}, unand: {}, bandara: {}, lembahanai: {}, bukitnobita: {}, carocok: {},
  istiqlal: {}, bundaranhi: {}, lawangsewu: {}, tanahlot: {}, kawahijen: {}, kelimutu: {}, suramadu: {}, keraton: {},
  telukbayur: {}, adityawarman: {}, tugugempa: {}, klenteng: {}, gor: {}, imambonjol: {}, haltetranspadang: {}, danaukembar: {}, danaudiatas: {}, ladangbawang: {}, kebunteh: {},
  jamgadang: {}, rumahgadang: {}, danautoba: {}, ampera: {}, pura: {}, pasarterapung: {}, toraja: {}, komodo: {}, rajaampat: {}, honai: {},
};

const box = (p, w, h, d, c, pos, rot = [0, 0, 0], o = {}) => mesh(o.round ? new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.15) : new THREE.BoxGeometry(w, h, d), typeof c === 'string' ? M(c, o) : c, p, pos, rot);
const cyl = (p, r1, r2, h, c, pos, seg = 18, rot = [0, 0, 0]) => mesh(new THREE.CylinderGeometry(r1, r2, h, seg), typeof c === 'string' ? M(c) : c, p, pos, rot);
const cone = (p, r, h, c, pos, seg = 16, rot = [0, 0, 0], sc = [1, 1, 1]) => mesh(new THREE.ConeGeometry(r, h, seg), typeof c === 'string' ? M(c) : c, p, pos, rot, sc);
const ball = (p, r, c, pos, sc = [1, 1, 1]) => mesh(new THREE.SphereGeometry(r, 14, 10), typeof c === 'string' ? M(c) : c, p, pos, [0, 0, 0], sc);
const tex = (w, h, draw, rx = 1, ry = 1) => { const t = canvasTex(w, h, draw); t.repeat.set(rx, ry); return t; };
const noise = (base, dots, n = 1600, seed = 3) => tex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); const r = rng(seed); for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.fillRect(r() * w, r() * h, 2 + r() * 3, 2 + r() * 3); } });
const paving = (c1, c2) => tex(256, 256, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); g.strokeStyle = c2; g.lineWidth = 3; for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (y / 32) % 2 ? 0 : 32; x < w; x += 64) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 32); g.stroke(); } } });
const planks = (c1, c2) => tex(256, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? c1 : c2; g.fillRect(0, i * 32, w, 32); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, i * 32, w, 2); } }, 3, 3);
const tiles = (c1, c2, n = 4) => tex(256, 256, (g, w, h) => { const q = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? c1 : c2; g.fillRect(i * q, j * q, q, q); } });
const label = (text, bg, fg, w = 256) => canvasTex(w, 64, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillText(text, W / 2, 44); });
function ground(root, map, c, rep = 30) { const m = mesh(new THREE.PlaneGeometry(200, 200), M(c, { map, roughness: 1 }), root, [0, 0, 0], [-Math.PI / 2, 0, 0]); m.castShadow = false; if (map) map.repeat.set(rep, rep); return m; }
function water(root, c, pos, size, dyn, y = -0.35) { const geo = new THREE.PlaneGeometry(size[0], size[1], 40, 40); const m = mesh(geo, M(c, { roughness: 0.15, metalness: 0.15 }), root, [pos[0], y, pos[1]], [-Math.PI / 2, 0, 0]); m.castShadow = false; const P = geo.attributes.position, base = Float32Array.from(P.array); dyn.push((t) => { for (let i = 0; i < P.count; i++) P.array[i * 3 + 2] = Math.sin(base[i * 3] * 0.35 + t * 1.1) * 0.05 + Math.cos(base[i * 3 + 1] * 0.3 + t * 0.8) * 0.05; P.needsUpdate = true; }); return m; }
function hills(root, cols, R0, n, h0, seed = 1, y = -2) { const r = rng(seed); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + r() * 0.3, R = R0 + r() * R0 * 0.4, s = 10 + r() * 14; ball(root, s, cols[i % cols.length], [Math.cos(a) * R, y, Math.sin(a) * R], [1.4, (h0 + r() * h0) / s, 1.1]); } }
let treeN = 0; function tree(root, x, z, s = 1, c = '#5d9a4a') { return pohon(root, x, z, s * 0.75, 'rindang', ++treeN); }
function palm(root, x, z, s = 1, lean = 0.15) { const g = group(root, [x, 0, z]); g.scale.setScalar(s); g.rotation.z = lean; for (let i = 0; i < 8; i++) cyl(g, 0.12, 0.14, 0.55, '#9a7a52', [0, 0.28 + i * 0.52, 0], 8); const lm = M('#3f8a45', { side: THREE.DoubleSide }); for (let i = 0; i < 7; i++) { const f = group(g, [0, 4.3, 0]); f.rotation.set(0, i * 0.9, -0.6); box(f, 2.2, 0.03, 0.42, lm, [1.0, 0, 0]); } }
function people(root, spots, dyn, walk) {
  const cols = ['#4f6d8f', '#c46a3c', '#6b8f5a', '#8a4f7d', '#e5d8b8', '#a93f3f', '#3e5a74'];
  spots.forEach(([x, z, y], i) => { const P = buildPed(root, cols[i % 7], '#2d2d33', ['#d8a582', '#c98e6a', '#b77a58'][i % 3], '#1a1410', 0.95); animPed(P, x, z, y, 0, 0); });
  if (walk) { const P = buildPed(root, '#e9b44c', '#2d2d33', '#c98e6a', '#1a1410', 0.95); dyn.push((t) => { const u = ((t * 0.08) % 1) * 2 - 1; animPed(P, walk[0] + u * walk[2], walk[1], walk[2] > 0 ? Math.PI / 2 : -Math.PI / 2, t * 8, 1); }); }
}
function sign(root, text, pos, rotY = 0, bg = '#1e3a5a', fg = '#ffffff', w = 3) { mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshStandardMaterial({ map: label(text, bg, fg), side: THREE.DoubleSide }), root, pos, [0, rotY, 0], [1, 1, 1], false); }
function stupa(p, x, y, z, s = 1, c = '#8f8a80') { const g = group(p, [x, y, z]); g.scale.setScalar(s); ball(g, 0.5, c, [0, 0.35, 0], [1, 0.9, 1]); cyl(g, 0.1, 0.16, 0.35, c, [0, 0.9, 0], 8); cyl(g, 0.55, 0.55, 0.12, c, [0, 0.04, 0], 16); return g; }
function gonjong(p, w, d, h, c, pos) { // curved horn roof (Minang): two stretched cones on each end + saddle
  const g = group(p, pos); box(g, w * 0.7, h * 0.35, d, c, [0, h * 0.18, 0], [0, 0, 0]);
  for (const s of [-1, 1]) { const horn = cone(g, d * 0.5, w * 0.55, c, [s * w * 0.42, h * 0.55, 0], 10, [0, 0, -s * 1.15], [1, 1, 0.6]); }
  for (const s of [-1, 1]) cone(g, d * 0.4, w * 0.35, c, [s * w * 0.18, h * 0.6, 0], 10, [0, 0, -s * 0.9], [1, 1, 0.55]);
  return g;
}
function boatShape(p, len, c, pos, rotY = 0) { const g = group(p, pos); g.rotation.y = rotY; box(g, len, 0.4, 0.9, c, [0, 0.2, 0], [0, 0, 0], { round: true }); for (const s of [-1, 1]) cone(g, 0.45, 0.7, c, [s * len / 2, 0.3, 0], 4, [0, 0, -s * Math.PI / 2], [1, 1, 0.9]); return g; }

// ---- Padang helpers
export function angkot(p, pos, rotY = 0, dyn) { // angkot Padang: loud colours, stickers, big rims, roof spoiler and lights
  const g = group(p, pos); g.rotation.y = rotY; const body = ['#e8577a', '#3a8fd1', '#f2c94c', '#7fd04a'][Math.abs(Math.round(pos[0] * 3 + pos[2])) % 4];
  box(g, 1.7, 1.5, 3.8, body, [0, 1.15, 0], [0, 0, 0], { round: true, roughness: 0.3, metalness: 0.3 }); box(g, 1.72, 0.55, 2.6, '#1b2430', [0, 1.55, -0.3]); box(g, 1.6, 0.5, 0.05, '#1b2430', [0, 1.55, 1.9]);
  box(g, 1.74, 0.12, 3.82, '#ffffff', [0, 0.75, 0]); box(g, 1.74, 0.08, 3.82, '#1b1b1e', [0, 0.95, 0]);
  const stk = canvasTex(256, 64, (c, w, h) => { c.fillStyle = body; c.fillRect(0, 0, w, h); c.font = 'bold 26px sans-serif'; c.fillStyle = '#ffffff'; c.strokeStyle = '#1b1b1e'; c.lineWidth = 4; c.strokeText('PADANG ★ BOSS', 14, 42); c.fillText('PADANG ★ BOSS', 14, 42); });
  for (const s of [-1, 1]) mesh(new THREE.PlaneGeometry(2.6, 0.5), new THREE.MeshStandardMaterial({ map: stk }), g, [s * 0.87, 0.55, 0], [0, s * Math.PI / 2, 0], [1, 1, 1], false);
  box(g, 1.5, 0.12, 0.6, '#1b1b1e', [0, 2.0, -1.7]); const lights = []; for (let i = 0; i < 6; i++) lights.push(ball(g, 0.06, new THREE.MeshBasicMaterial({ color: ['#ff3a3a', '#3affff', '#ffd23a'][i % 3] }), [-0.7 + i * 0.28, 1.95, 1.9]));
  for (const [a, b] of [[-0.85, 1.2], [0.85, 1.2], [-0.85, -1.2], [0.85, -1.2]]) { cyl(g, 0.4, 0.4, 0.28, '#1b1b1e', [a, 0.4, b], 16, [0, 0, Math.PI / 2]); cyl(g, 0.26, 0.26, 0.3, M('#d9d9de', { metalness: 0.8, roughness: 0.2 }), [a, 0.4, b], 12, [0, 0, Math.PI / 2]); }
  dyn && dyn.push((t) => lights.forEach((l, i) => l.visible = Math.sin(t * 8 + i) > 0));
  return g;
}
import { tusukSate, piringSate, laukPiring, mangkukMie } from './makanan.js';
export function sateCart(p, pos, rotY = 0, dyn) {
  const g = group(p, pos); g.rotation.y = rotY; box(g, 1.6, 0.9, 0.7, '#c0392b', [0, 0.75, 0]); box(g, 1.7, 0.06, 0.8, '#f4f1ea', [0, 1.22, 0]); for (const a of [-0.7, 0.7]) box(g, 0.05, 0.9, 0.05, '#555', [a, 1.7, 0.3]); box(g, 1.8, 0.4, 0.06, '#f2c94c', [0, 2.2, 0.32]);
  mesh(new THREE.PlaneGeometry(1.7, 0.36), new THREE.MeshStandardMaterial({ map: label('SATE PADANG', '#f2c94c', '#8b1a1a') }), g, [0, 2.2, 0.36], [0, 0, 0], [1, 1, 1], false);
  box(g, 0.9, 0.1, 0.3, '#2a2a2e', [0.2, 1.3, -0.1]); for (let i = 0; i < 7; i++) tusukSate(g, [-0.1 + i * 0.08, 1.4, -0.1], [0, Math.PI / 2, 0], 4, 1.15); for (let i = 0; i < 2; i++) piringSate(g, [-0.55 + i * 0.32, 1.25, 0.2], 4);
  const smoke = []; const sm = M('#e9e6e1', { transparent: true, opacity: 0.4 }); for (let i = 0; i < 5; i++) smoke.push(ball(g, 0.15, sm, [0.2, 1.5, -0.1]));
  dyn && dyn.push((t) => smoke.forEach((s, i) => { const u = (t * 0.4 + i / 5) % 1; s.position.set(0.2 + Math.sin(i + t) * 0.1, 1.45 + u * 1.2, -0.1); s.scale.setScalar(0.6 + u * 1.4); s.material.opacity = 0.4 * (1 - u); }));
  for (let i = 0; i < 2; i++) mesh(new THREE.TorusGeometry(0.28, 0.05, 6, 16), M('#1b1b1e'), g, [-0.5 + i * 1.0, 0.28, 0.38]);
  return g;
}
function roomN(root, W, D, H, floorMat, wallColor) { const f = mesh(new THREE.PlaneGeometry(W, D), floorMat, root, [0, 0, 0], [-Math.PI / 2, 0, 0]); f.castShadow = false; const ce = mesh(new THREE.PlaneGeometry(W, D), M('#f4f2ee', { roughness: 1 }), root, [0, H, 0], [Math.PI / 2, 0, 0], [1, 1, 1], false); ce.castShadow = false; const wm = M(wallColor, { roughness: 0.9 }); for (const [w, pos, ry] of [[W, [0, H / 2, -D / 2], 0], [D, [-W / 2, H / 2, 0], Math.PI / 2], [D, [W / 2, H / 2, 0], -Math.PI / 2], [W, [0, H / 2, D / 2], Math.PI]]) { const m = mesh(new THREE.PlaneGeometry(w, H), wm, root, pos, [0, ry, 0], [1, 1, 1], false); m.castShadow = false; } }
function gonjongBuilding(p, pos, rotY, w, d, h, wall, roof, floors = 2) { const g = group(p, pos); g.rotation.y = rotY; box(g, w, h, d, wall, [0, h / 2, 0]); for (let f = 0; f < floors; f++) for (let i = 0; i < Math.floor(w / 2.4); i++) box(g, 1.2, 1.6, 0.1, '#3f5a6a', [-w / 2 + 1.4 + i * 2.4, 1.6 + f * (h / floors), d / 2 + 0.03]); gonjong(g, w * 1.05, d * 0.9, h * 0.6, roof, [0, h, 0]); return g; }
function glassTower(p, pos, w, h, c = '#7fa8c9', seed = 1) { const t = canvasTex(64, 128, (g, W, H) => { g.fillStyle = c; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(255,255,255,.35)'; for (let y = 0; y < H; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } for (let x = 0; x < W; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); } }); t.repeat.set(w / 6, h / 12); return box(p, w, h, w, M('#ffffff', { map: t, roughness: 0.2, metalness: 0.4 }), [pos[0], h / 2, pos[1]]); }
function bigLetters(p, text, pos, rotY, cols, h = 1.6) { const g = group(p, pos); g.rotation.y = rotY; [...text].forEach((ch, i) => { const t = canvasTex(64, 80, (c, w, H) => { c.fillStyle = cols[i % cols.length]; c.fillRect(0, 0, w, H); c.fillStyle = '#ffffff'; c.font = 'bold 64px sans-serif'; c.textAlign = 'center'; c.fillText(ch, w / 2, 64); }); box(g, h * 0.75, h, 0.3, new THREE.MeshStandardMaterial({ map: t }), [(i - (text.length - 1) / 2) * h * 0.82, h / 2 + 0.3, 0]); }); box(g, text.length * h * 0.82 + 0.4, 0.3, 0.6, '#9a958c', [0, 0.15, 0]); return g; }
function mosqueAlHakim(p, pos, rotY = 0) { const g = group(p, pos); g.rotation.y = rotY; const w = M('#f6f4ef', { roughness: 0.6 }); box(g, 12, 6, 12, w, [0, 3, 0]); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) mesh(new THREE.PlaneGeometry(1.2, 3), M('#d4a017', { side: THREE.DoubleSide }), g, [-4.8 + i * 2.4, 3, s * 6.02], [0, 0, 0], [1, 1, 1], false); cyl(g, 3, 3, 1.4, w, [0, 6.7, 0], 24); ball(g, 3.2, w, [0, 8.2, 0], [1, 1.15, 1]); cone(g, 0.15, 1.4, '#d4a017', [0, 12.4, 0], 8); for (const [a, b] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) { ball(g, 1.3, w, [a, 6.6, b], [1, 1.1, 1]); const mn = group(g, [a * 1.4, 0, b * 1.4]); cyl(mn, 0.5, 0.6, 14, w, [0, 7, 0], 12); cyl(mn, 0.8, 0.8, 0.4, '#d4a017', [0, 11, 0], 12); ball(mn, 0.6, w, [0, 14.3, 0]); cone(mn, 0.08, 0.8, '#d4a017', [0, 15.2, 0], 6); } return g; }

export function buildNusantara(scene, cfg = {}) {
  const kind = cfg.set, time = cfg.time || 'noon', night = time === 'night';
  const root = group(scene); const dyn = []; const seats = cfg.seats || [];
  const lamp = (x, z, h = 3, c = '#2a2a2e') => { cyl(root, 0.05, 0.07, h, c, [x, h / 2, z], 8); ball(root, 0.18, M('#fff3d0', { emissive: '#ffd890', emissiveIntensity: night ? 1.6 : 0.2 }), [x, h + 0.1, z]); if (night) { const L = new THREE.PointLight('#ffd7a0', 3, 9, 2); L.position.set(x, h, z); root.add(L); } };

  if (kind === 'monas') {
    ground(root, paving('#d8d2c4', '#c4bdae'), '#ffffff', 40);
    const g = group(root, [26, 0, 6]);
    box(g, 26, 1.2, 26, '#e9e5dc', [0, 0.6, 0]); box(g, 18, 3.5, 18, '#e9e5dc', [0, 2.9, 0]); box(g, 19, 0.3, 19, '#cfc9bd', [0, 4.7, 0]);
    cyl(g, 1.6, 3.2, 46, '#f2efe8', [0, 27, 0], 4, [0, Math.PI / 4, 0]); box(g, 6, 1.2, 6, '#e9e5dc', [0, 50.4, 0]);
    cyl(g, 1.1, 1.4, 3, '#d4a017', [0, 52.5, 0], 12); cone(g, 1.4, 5, M('#ffcc33', { emissive: '#d4a017', emissiveIntensity: 0.5, metalness: 0.6, roughness: 0.3 }), [0, 56.5, 0], 10);
    for (let i = 0; i < 14; i++) tree(root, -14 + (i % 7) * 4.5, i < 7 ? -10 : 12, 1.1);
    lamp(-3, -3.2); lamp(3, 4); people(root, [[-5, 2, 1], [-6, 3, 2], [5, -5, 0.4], [9, 3, -1]], dyn, [0, -6, 8]);
    sign(root, 'MONAS', [-6, 2.5, -6], 0.6, '#c0392b');
  } else if (kind === 'kotatua') {
    ground(root, paving('#b9a88f', '#a79579'), '#ffffff', 40);
    const b = group(root, [22, 0, 4]); b.rotation.y = -Math.PI / 2;
    box(b, 34, 10, 9, '#f4f1ea', [0, 5, 0]); box(b, 35, 0.6, 9.6, '#e9e2d2', [0, 10.2, 0]); mesh(new THREE.ConeGeometry(25, 4, 4, 1), M('#b5482f'), b, [0, 12.4, 0], [0, Math.PI / 4, 0], [1, 1, 0.27]);
    for (let f = 0; f < 2; f++) for (let i = 0; i < 12; i++) { box(b, 1.2, 2.6, 0.2, '#2f5d3a', [-14.5 + i * 2.65, 2.2 + f * 4.4, 4.55]); box(b, 1.4, 0.2, 0.3, '#e9e2d2', [-14.5 + i * 2.65, 3.6 + f * 4.4, 4.6]); }
    const tw = group(b, [0, 12, 0]); box(tw, 3, 3, 3, '#f4f1ea', [0, 1.5, 0]); cyl(tw, 1.4, 1.6, 2, '#f4f1ea', [0, 4, 0], 8); cone(tw, 1.8, 2.2, '#b5482f', [0, 6.1, 0], 8); cyl(tw, 0.8, 0.8, 0.1, '#ffffff', [0, 1.7, 1.55], 20, [Math.PI / 2, 0, 0]);
    sign(root, 'MUSEUM FATAHILLAH', [17.3, 9.2, 4], -Math.PI / 2, '#3a2a20', '#f2d9a6', 6);
    const cols = ['#e94b3c', '#f2c94c', '#3a8fd1', '#e8577a', '#6b8f5a'];
    for (let i = 0; i < 7; i++) { const g = group(root, [6 + i * 1.1, 0, -3 + (i % 2) * 0.3]); g.rotation.y = 0.2; for (const z of [-0.55, 0.55]) mesh(new THREE.TorusGeometry(0.33, 0.03, 8, 20), M('#1b1b1e'), g, [0, 0.35, z], [0, Math.PI / 2, 0]); box(g, 0.05, 0.05, 1.0, cols[i % 5], [0, 0.62, 0], [0.2, 0, 0]); box(g, 0.05, 0.5, 0.05, cols[i % 5], [0, 0.55, -0.2]); cone(g, 0.3, 0.12, cols[(i + 2) % 5], [0, 1.15, -0.25], 12); }
    lamp(-4, -2, 3.2, '#1b1b1e'); lamp(4, 5, 3.2, '#1b1b1e'); people(root, [[8, -4.2, 0], [12, 2, -1.2], [-6, 4, 2]], dyn, [2, 7, 9]);
  } else if (kind === 'gedungsate') {
    ground(root, noise('#6aa650', ['#5f9a45', '#76b05a'], 2400, 4), '#ffffff', 30);
    const path = mesh(new THREE.PlaneGeometry(40, 3), M('#cfc8b8'), root, [10, 0.01, 0.6], [-Math.PI / 2, 0, 0]); path.castShadow = false;
    const b = group(root, [26, 0, 2]); b.rotation.y = -Math.PI / 2;
    box(b, 40, 8, 10, '#f4f1ea', [0, 4, 0]); for (let i = 0; i < 16; i++) box(b, 1.1, 3, 0.2, '#6b4a32', [-18 + i * 2.4, 3.5, 5.05]);
    box(b, 12, 4, 8, '#f4f1ea', [0, 10, 0]); for (let k = 0; k < 3; k++) mesh(new THREE.ConeGeometry(8 - k * 2.2, 2.2, 4), M('#5a5f66'), b, [0, 12.8 + k * 1.8, 0], [0, Math.PI / 4, 0], [1, 1, 0.75]);
    cyl(b, 0.12, 0.12, 5, '#2a2a2e', [0, 19.5, 0], 8); for (let i = 0; i < 6; i++) ball(b, 0.32, '#3a3d42', [0, 17.8 + i * 0.6, 0], [1, 0.7, 1]);
    for (let i = 0; i < 8; i++) tree(root, 10 + i * 3.2, i % 2 ? -8 : 9, 1.2); people(root, [[6, -3, 0.3], [-5, 3, 2.2]], dyn, [4, 6, 8]); lamp(-3, -3); sign(root, 'GEDUNG SATE', [-7, 1.6, -3], 0.7, '#2f5d3a');
  } else if (kind === 'malioboro') {
    ground(root, paving('#c9c0ae', '#b7ad99'), '#ffffff', 30);
    const road = mesh(new THREE.PlaneGeometry(200, 7), M('#3d3f44'), root, [0, 0.01, 7], [-Math.PI / 2, 0, 0]); road.castShadow = false;
    const r = rng(23); const shopCols = ['#e9b44c', '#e94b3c', '#3a8fd1', '#6b8f5a', '#f2efe8', '#e8577a'];
    for (let i = 0; i < 14; i++) { const x = -26 + i * 4.2; box(root, 4, 6 + r() * 3, 4, shopCols[i % 6], [x, 3.5, -5]); box(root, 4.1, 0.2, 1.6, '#f4f1ea', [x, 3.2, -2.6]); sign(root, ['BATIK', 'BAKPIA', 'OLEH-OLEH', 'KAOS', 'GUDEG', 'KERAJINAN'][i % 6], [x, 4.2, -2.95], 0, '#3a2a20', '#f2d9a6', 3.4); }
    const sg = group(root, [6, 0, 2.6]); cyl(sg, 0.08, 0.08, 3.6, '#2f5d3a', [0, 1.8, 0], 8); mesh(new THREE.PlaneGeometry(2.6, 0.55), new THREE.MeshStandardMaterial({ map: label('JL. MALIOBORO', '#2f5d3a', '#ffffff'), side: THREE.DoubleSide }), sg, [0, 3.4, 0], [0, 0.4, 0], [1, 1, 1], false);
    for (let i = 0; i < 5; i++) lamp(-12 + i * 6, 2.8, 3.4, '#2f5d3a');
    const becak = (x, z, c, yaw) => { const g = group(root, [x, 0, z]); g.rotation.y = yaw; box(g, 1.0, 0.6, 0.8, c, [0, 0.75, 0.3], [0, 0, 0], { round: true }); box(g, 1.0, 0.8, 0.1, c, [0, 1.2, -0.05]); mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.0, 12, 1, true, 0, Math.PI), M('#1e3a5a', { side: THREE.DoubleSide }), g, [0, 1.45, 0.3], [0, 0, Math.PI / 2]); for (const s of [-0.5, 0.5]) mesh(new THREE.TorusGeometry(0.3, 0.03, 6, 16), M('#1b1b1e'), g, [s, 0.3, 0.3], [0, Math.PI / 2, 0]); mesh(new THREE.TorusGeometry(0.3, 0.03, 6, 16), M('#1b1b1e'), g, [0, 0.3, -1.0], [0, Math.PI / 2, 0]); box(g, 0.05, 0.05, 1.1, '#333', [0, 0.6, -0.5]); };
    becak(4, 5.2, '#c0392b', Math.PI / 2); becak(-6, 4.8, '#2f5d82', -Math.PI / 2); becak(10, 4.6, '#e9b44c', Math.PI / 2);
    people(root, [[-3, -1.8, 0.2], [8, -1.6, -0.4], [11, -2, 0], [-8, 1, 1.5]], dyn, [0, 1.5, 12]);
  } else if (kind === 'tugujogja') {
    ground(root, paving('#cfc8b8', '#bcb4a2'), '#ffffff', 30);
    for (const [w, d, x, z] of [[200, 8, 0, 14], [8, 200, 14, 0]]) { const m = mesh(new THREE.PlaneGeometry(w, d), M('#3d3f44'), root, [x, 0.01, z], [-Math.PI / 2, 0, 0]); m.castShadow = false; }
    const t = group(root, [14, 0, 14]); cyl(t, 4.5, 4.5, 0.5, '#e9e5dc', [0, 0.25, 0], 24); box(t, 3, 2, 3, '#f4f1ea', [0, 1.5, 0]); box(t, 3.3, 0.3, 3.3, '#d4a017', [0, 2.6, 0]); cyl(t, 0.9, 1.2, 9, '#f4f1ea', [0, 7.2, 0], 12); for (let i = 0; i < 4; i++) box(t, 0.2, 9, 0.2, '#d4a017', [Math.cos(i * 1.57) * 1.0, 7, Math.sin(i * 1.57) * 1.0]); cone(t, 1.0, 2.2, '#d4a017', [0, 12.8, 0], 12); ball(t, 0.3, '#ffcc33', [0, 14.1, 0]);
    for (let i = 0; i < 6; i++) box(root, 5, 7 + i % 3 * 2, 5, ['#e9d8a6', '#d9c4a1', '#c9a98a'][i % 3], [-14 + i * 6, 4, -8]);
    lamp(-2, -3); lamp(4, 6); people(root, [[-4, 2, 1], [6, -3, 0], [9, 4, -2]], dyn, [0, 9, 10]); sign(root, 'TUGU JOGJA', [-6, 2.2, 3], 1.2, '#3a2a20', '#f2d9a6');
  } else if (kind === 'borobudur') {
    ground(root, noise('#6aa650', ['#5f9a45', '#76b05a'], 2400, 5), '#ffffff', 30);
    const stone = M('#8f8a80', { roughness: 1 });
    const b = group(root, [30, 0, 4]);
    for (let k = 0; k < 6; k++) { const s = 34 - k * 4.4; box(b, s, 2, s, stone, [0, 1 + k * 2, 0]); for (let i = 0; i < 8; i++) for (const sd of [-1, 1]) { stupa(b, -s / 2 + 1 + i * (s - 2) / 7, 2 + k * 2, sd * s / 2 * 0.98, 0.45, '#827d73'); } }
    for (let k = 0; k < 3; k++) { const R = 8 - k * 2.4, n = 16 - k * 4; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; stupa(b, Math.cos(a) * R, 12 + k * 0.8, Math.sin(a) * R, 1.1); } cyl(b, R + 1, R + 1.2, 0.8, stone, [0, 11.6 + k * 0.8, 0], 32); }
    stupa(b, 0, 14.4, 0, 2.6);
    hills(root, ['#4f7a52', '#5f8a5a', '#6b9a66'], 90, 14, 18, 3); for (const [x, z] of [[-6, -6], [-9, 4], [6, -8], [8, 9]]) palm(root, x, z, 1.1);
    people(root, [[8, -2, 1.4], [10, 2.5, 1.8]], dyn, [-2, 5, 8]);
  } else if (kind === 'prambanan') {
    ground(root, noise('#7fb35a', ['#6da34b', '#8cc066'], 2400, 6), '#ffffff', 30);
    const stone = M('#7d776d', { roughness: 1 });
    const temple = (x, z, s) => { const g = group(root, [x, 0, z]); g.scale.setScalar(s); box(g, 8, 2, 8, stone, [0, 1, 0]); box(g, 5.5, 5, 5.5, stone, [0, 4.5, 0]); for (let k = 0; k < 7; k++) { box(g, 5 - k * 0.65, 1.2, 5 - k * 0.65, stone, [0, 7.6 + k * 1.2, 0]); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) cone(g, 0.25, 0.7, stone, [a * (2.3 - k * 0.32), 8.5 + k * 1.2, b * (2.3 - k * 0.32)], 6); } cone(g, 0.6, 3, stone, [0, 17, 0], 8); box(g, 1.6, 2.4, 0.4, '#3a362f', [0, 3.2, 2.8]); };
    temple(28, 4, 1.6); temple(24, -12, 1.0); temple(24, 20, 1.0); temple(40, -6, 0.8); temple(40, 14, 0.8);
    hills(root, ['#5f7f8f', '#6f8f9a'], 110, 10, 22, 4); for (let i = 0; i < 6; i++) tree(root, -8 + i * 3, -9, 1.1);
    people(root, [[9, -3, 1.2], [12, 3, 2]], dyn, [0, 6, 8]);
  } else if (kind === 'bromo') {
    ground(root, noise('#8a7f74', ['#7d736a', '#978b7f', '#6f665e'], 3000, 7), '#ffffff', 40);
    const g = group(root, [40, 0, 0]);
    mesh(new THREE.CylinderGeometry(9, 26, 22, 28, 1, true), M('#6f665e', { roughness: 1, side: THREE.DoubleSide }), g, [0, 11, 0]); cyl(g, 9.5, 9.5, 0.6, '#3a332e', [0, 21.8, 0], 28);
    const smoke = []; const sm = M('#e9e6e1', { transparent: true, opacity: 0.55, roughness: 1 }); for (let i = 0; i < 9; i++) smoke.push(ball(g, 4 + i * 0.5, sm, [0, 24, 0]));
    dyn.push((t) => smoke.forEach((s, i) => { const u = (t * 0.06 + i / 9) % 1; s.position.set(Math.sin(i) * 2 + u * 6, 22 + u * 22, Math.cos(i) * 2); s.scale.setScalar(0.6 + u); s.material.opacity = 0.55 * (1 - u); }));
    const batok = group(root, [24, 0, -22]); mesh(new THREE.ConeGeometry(16, 20, 40, 1), M('#5f7a52', { roughness: 1 }), batok, [0, 10, 0]); for (let i = 0; i < 20; i++) box(batok, 0.6, 18, 0.4, '#4f6a46', [Math.cos(i * 0.314) * 8, 9, Math.sin(i * 0.314) * 8], [Math.sin(i * 0.314) * 0.6, 0, -Math.cos(i * 0.314) * 0.6]);
    hills(root, ['#7d736a', '#6f665e', '#8a7f74'], 120, 14, 30, 7);
    const jeep = (x, z, c, y) => { const j = group(root, [x, 0, z]); j.rotation.y = y; box(j, 1.8, 1.1, 3.8, c, [0, 0.95, 0], [0, 0, 0], { round: true }); box(j, 1.7, 0.7, 2, '#2b3440', [0, 1.75, -0.3]); for (const [a, b] of [[-0.85, 1.2], [0.85, 1.2], [-0.85, -1.2], [0.85, -1.2]]) cyl(j, 0.42, 0.42, 0.3, '#1b1b1e', [a, 0.42, b], 14, [0, 0, Math.PI / 2]); };
    jeep(-6, -5, '#c0392b', 0.6); jeep(8, -6, '#f4f1ea', -0.5); jeep(-9, 4, '#3a8fd1', 2.2);
    people(root, [[-5, -2.5, 0.5], [7, -3.5, 0]], dyn, null); sign(root, 'BROMO', [-4, 1.4, 5], 2.4, '#5a3c28', '#f2d9a6', 2);
  } else if (kind === 'joglo') {
    ground(root, paving('#b9a88f', '#a79579'), '#ffffff', 30);
    const j = group(root, [0, 0, 0]); box(j, 14, 0.25, 14, '#8b5a3c', [0, 0.12 - 0.13, 0]);
    for (const x of [-6, -2, 2, 6]) for (const z of [-6, -2, 2, 6]) if (Math.abs(x) === 6 || Math.abs(z) === 6 || (Math.abs(x) === 2 && Math.abs(z) === 2)) cyl(j, 0.18, 0.2, 4.4, '#6b4a32', [x, 2.2, z], 10);
    mesh(new THREE.ConeGeometry(11.5, 3.6, 4), M('#7a4a2a'), j, [0, 6.2, 0], [0, Math.PI / 4, 0]); mesh(new THREE.ConeGeometry(5, 3.5, 4), M('#6b3e22'), j, [0, 9.2, 0], [0, Math.PI / 4, 0]);
    box(j, 4, 0.08, 4, '#c9a24a', [0, 4.4, 0]); for (let i = 0; i < 5; i++) box(j, 0.08, 0.08, 4, '#8b5a3c', [-1.6 + i * 0.8, 4.36, 0]);
    const gm = group(root, [4.2, 0, -3.6]); for (let i = 0; i < 6; i++) { box(gm, 0.9, 0.35, 0.5, '#8b2a1a', [-2 + (i % 3) * 1.1, 0.2, Math.floor(i / 3) * 0.8]); for (let k = 0; k < 2; k++) ball(gm, 0.12, '#c9a24a', [-2.2 + (i % 3) * 1.1 + k * 0.4, 0.42, Math.floor(i / 3) * 0.8], [1, 0.5, 1]); }
    const gong = group(root, [-4.6, 0, -4.8]); box(gong, 0.1, 2, 0.1, '#6b4a32', [-1, 1, 0]); box(gong, 0.1, 2, 0.1, '#6b4a32', [1, 1, 0]); box(gong, 2.2, 0.15, 0.15, '#8b2a1a', [0, 2, 0]); cyl(gong, 0.6, 0.6, 0.15, '#c9a24a', [0, 1.2, 0], 24, [Math.PI / 2, 0, 0]);
    for (const [x, z] of [[-10, -9], [10, -9], [-11, 8], [11, 9]]) tree(root, x, z, 1.3, '#4f8a43');
    const L = new THREE.PointLight('#ffcf8a', night ? 3 : 1, 12, 2); L.position.set(0, 4, 0); root.add(L);
  } else if (kind === 'angkringan') {
    ground(root, paving('#7d7a74', '#6f6c66'), '#ffffff', 30);
    const road = mesh(new THREE.PlaneGeometry(200, 7), M('#34363b'), root, [0, 0.01, 6.5], [-Math.PI / 2, 0, 0]); road.castShadow = false;
    const g = group(root, [1.6, 0, -1.6]); g.rotation.y = -0.6; box(g, 1.8, 0.9, 0.9, '#8b5a3c', [0, 0.6, 0]); box(g, 1.9, 0.05, 1.0, '#c9a27a', [0, 1.08, 0]); for (const a of [-0.85, 0.85]) box(g, 0.05, 0.9, 0.05, '#5a3c28', [a, 1.5, -0.35]); mesh(new THREE.PlaneGeometry(2.4, 1.6), M('#2f5d82', { side: THREE.DoubleSide }), g, [0, 2.0, 0], [-Math.PI / 2 + 0.2, 0, 0]);
    for (let i = 0; i < 3; i++) cyl(g, 0.16, 0.18, 0.3, '#b8b8bd', [-0.6 + i * 0.4, 1.25, -0.1], 14); for (let i = 0; i < 6; i++) box(g, 0.14, 0.06, 0.1, ['#f4f1ea', '#c98e4a'][i % 2], [-0.7 + i * 0.25, 1.13, 0.3]);
    const lampu = ball(g, 0.1, M('#fff3d0', { emissive: '#ffb347', emissiveIntensity: 2 }), [0, 1.75, 0]); const L = new THREE.PointLight('#ffb347', 3.5, 8, 2); L.position.set(0, 1.7, 0); g.add(L); dyn.push((t) => { L.intensity = 3.3 + Math.sin(t * 9) * 0.2; });
    for (const [x, z, y] of [[-3.2, -2.6, 0.3], [3.8, 2.4, -0.5]]) { const m = group(root, [x, 0, z]); m.rotation.y = y; box(m, 2.2, 0.01, 1.6, M('#c9a24a', { map: tex(64, 64, (c, w, h) => { c.fillStyle = '#c9a24a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#a98a3a'; for (let i = 0; i < w; i += 6) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i, h); c.stroke(); } }) }), [0, 0.01, 0]); cyl(m, 0.08, 0.06, 0.1, '#f4f1ea', [0.4, 0.06, 0.2], 10); }
    for (const p of seats) { const b = group(root, [p[0], 0, p[2]]); box(b, 0.5, 0.05, 0.4, '#8b5a3c', [0, 0.42, 0]); for (const [a, c] of [[-0.2, -0.15], [0.2, -0.15], [-0.2, 0.15], [0.2, 0.15]]) box(b, 0.04, 0.42, 0.04, '#5a3c28', [a, 0.21, c]); }
    people(root, [[-3.4, -2.2, 1.2], [3.2, 1.0, -2], [2.4, -2.5, 0.4]], dyn, null); for (let i = 0; i < 4; i++) lamp(-10 + i * 7, 3, 3.6);
    for (let i = 0; i < 6; i++) box(root, 5, 6, 5, ['#c9a98a', '#a9b8c9', '#d9c4a1'][i % 3], [-15 + i * 6, 3, -9]);
  } else if (kind === 'pantaipadang') {
    ground(root, paving('#cfc8b8', '#bcb4a2'), '#ffffff', 30);
    const beach = mesh(new THREE.PlaneGeometry(200, 14), M('#d8c49a', { map: noise('#d8c49a', ['#cdb98c', '#e2d0a8'], 1600, 21), roughness: 1 }), root, [0, 0.005, 14], [-Math.PI / 2, 0, 0]); beach.castShadow = false;
    water(root, '#2f86b5', [0, 60], [240, 80], dyn, -0.25); box(root, 200, 0.5, 0.4, '#9a958c', [0, 0.25, 6.6]);
    bigLetters(root, 'PADANG', [14, 0, 4.8], -Math.PI / 2 + 0.4, ['#e3262e', '#f2c94c', '#3a8fd1', '#7fb35a', '#e8577a', '#f08a3c']);
    const md = group(root, [24, 0, -4]); cyl(md, 2, 2.4, 1.2, '#e9e5dc', [0, 0.6, 0], 20); cyl(md, 0.5, 0.7, 9, '#f4f1ea', [0, 5.5, 0], 12); const dove = group(md, [0, 10.4, 0]); ball(dove, 0.7, '#ffffff', [0, 0, 0], [1.6, 0.8, 0.8]); ball(dove, 0.35, '#ffffff', [1.1, 0.35, 0]); for (const s of [-1, 1]) box(dove, 1.2, 0.08, 1.8, '#ffffff', [-0.2, 0.5, s * 0.9], [s * 0.5, 0, 0]);
    for (let i = 0; i < 5; i++) { const x = -10 + i * 4.5, st = group(root, [x, 0, -4]); box(st, 2.4, 1.0, 1.0, '#8b5a3c', [0, 0.5, 0]); for (const a of [-1.1, 1.1]) box(st, 0.06, 2.4, 0.06, '#5a3c28', [a, 1.2, 0.45]); box(st, 2.8, 0.06, 1.4, ['#e94b3c', '#f2c94c', '#3a8fd1', '#7fb35a', '#e8577a'][i], [0, 2.4, 0.2], [0.15, 0, 0]); mesh(new THREE.PlaneGeometry(2.2, 0.4), new THREE.MeshStandardMaterial({ map: label(['JAGUNG BAKAR', 'KELAPA MUDO', 'PISANG BAKAR', 'ES TEBU', 'SATE PADANG'][i], '#fff3d6', '#8b1a1a') }), st, [0, 1.75, 0.52], [0, 0, 0], [1, 1, 1], false); }
    for (let i = 0; i < 6; i++) { const u = group(root, [-12 + i * 5, 0, 10 + (i % 2)]); cyl(u, 0.03, 0.03, 2.2, '#eee', [0, 1.1, 0], 6); mesh(new THREE.ConeGeometry(1.2, 0.5, 10, 1, true), M(['#e94b3c', '#3a8fd1', '#f2c94c'][i % 3], { side: THREE.DoubleSide }), u, [0, 2.2, 0]); box(u, 1.4, 0.08, 0.6, '#7fb3c9', [0, 0.3, 0.8]); }
    palm(root, -6, 7.8, 1.1, 0.2); palm(root, 6, 8.2, 1.2, -0.15); for (let i = 0; i < 4; i++) lamp(-9 + i * 6, 6.2, 3.4);
    people(root, [[-3, -2.8, 0], [4, 9.5, 2.6], [-8, 11, 1.4], [10, 9, -2]], dyn, [0, 3, 10]);
  } else if (kind === 'sitinurbaya') {
    ground(root, paving('#b9b1a2', '#a79f8f'), '#ffffff', 30); water(root, '#4f6f6a', [0, 34], [240, 50], dyn, -0.6); box(root, 200, 1.0, 0.4, '#9a958c', [0, 0.2, 9]);
    const br = group(root, [26, 0, 26]); br.rotation.y = 0; const deck = M('#9aa0a8'); box(br, 6, 0.8, 60, deck, [0, 6, 0]); for (const z of [-24, -8, 8, 24]) box(br, 2.4, 7, 2.4, '#7d838c', [0, 2.5, z]); for (const s of [-1, 1]) { for (let i = 0; i < 30; i++) box(br, 0.08, 1.0, 0.08, '#d4d4d8', [s * 2.9, 6.8, -29 + i * 2]); box(br, 0.1, 0.1, 60, '#d4d4d8', [s * 2.9, 7.3, 0]); }
    const lights = []; for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const b = ball(br, 0.18, new THREE.MeshBasicMaterial({ color: ['#ff5a5a', '#ffd24a', '#6fd0ff', '#ff8ad8'][i % 4] }), [s * 2.9, 7.6, -27 + i * 5]); lights.push(b); } dyn.push((t) => lights.forEach((b, i) => b.visible = !night || Math.sin(t * 3 + i * 0.7) > -0.5));
    const gp = group(root, [12, 0, 50]); ball(gp, 16, '#3f6a46', [0, -4, 0], [1.6, 1, 1]); hills(root, ['#4f7a52', '#5f8a5a'], 90, 10, 24, 21);
    for (let i = 0; i < 5; i++) { const b = boatShape(root, 6, ['#2f5d82', '#c0392b', '#2f8f5a', '#e9b44c', '#7d4fa0'][i], [-14 + i * 6, -0.6, 16 + (i % 2) * 3], Math.PI / 2 * 0); box(b, 2.6, 1.2, 0.9, '#f4f1ea', [0.4, 0.9, 0]); dyn.push((t) => { b.position.y = -0.6 + Math.sin(t + i) * 0.05; }); }
    for (let i = 0; i < 3; i++) { const st = group(root, [-6 + i * 3.6, 0, -3.6]); box(st, 1.6, 0.9, 0.8, '#5a3c28', [0, 0.45, 0]); cyl(st, 0.35, 0.35, 0.1, '#333', [0, 0.95, 0], 14); const L = new THREE.PointLight('#ff9a3c', night ? 2 : 0.5, 4, 2); L.position.set(0, 1.4, 0); st.add(L); for (let k = 0; k < 4; k++) cyl(st, 0.05, 0.05, 0.3, '#f2c94c', [-0.12 + k * 0.08, 1.05, 0], 8, [0, 0, Math.PI / 2]); }
    sign(root, 'JEMBATAN SITI NURBAYA', [-8, 2.2, 2], 0.8, '#1e3a5a', '#ffffff', 5); for (let i = 0; i < 4; i++) lamp(-9 + i * 6, 8.4, 3.4); people(root, [[-6, -2.4, 0], [6, 7, -1.2], [-2, 7.5, 2.8]], dyn, [0, 4, 9]);
  } else if (kind === 'masjidraya') {
    ground(root, paving('#e9e5dc', '#d8d2c4'), '#ffffff', 40);
    const m = group(root, [26, 0, 2]); const w = M('#f6f4ef'), tile = M('#3a3d42'), gold = M('#d4a017', { metalness: 0.5, roughness: 0.4 });
    for (let i = 0; i < 4; i++) box(m, 26 - i * 1.2, 0.35, 26 - i * 1.2, '#d8d2c4', [0, 0.17 + i * 0.35, 0]);
    box(m, 20, 8, 20, w, [0, 5.4, 0]); for (let i = 0; i < 6; i++) for (const [x, z, ry] of [[-10.02, 0, Math.PI / 2], [10.02, 0, -Math.PI / 2]]) mesh(new THREE.PlaneGeometry(1.6, 4), M('#2f5d82', { side: THREE.DoubleSide }), m, [x, 5.4, -7.5 + i * 3], [0, ry, 0], [1, 1, 1], false);
    const geo = new THREE.BufferGeometry(); const top = 9.4, peak = 18, half = 11.5; const v = [-half, top, -half, half, top, -half, half, top, half, -half, top, half, 0, top + 3, 0, -half * 1.35, peak, -half * 1.35, half * 1.35, peak, -half * 1.35, half * 1.35, peak, half * 1.35, -half * 1.35, peak, half * 1.35];
    geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.setIndex([0, 4, 1, 1, 4, 2, 2, 4, 3, 3, 4, 0, 0, 1, 5, 1, 6, 5, 1, 2, 6, 2, 7, 6, 2, 3, 7, 3, 8, 7, 3, 0, 8, 0, 5, 8]); geo.computeVertexNormals();
    mesh(geo, M('#4f5866', { side: THREE.DoubleSide, roughness: 0.45, metalness: 0.3 }), m, [0, 0, 0]); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) cone(m, 0.25, 1.6, gold, [a * half * 1.35, peak + 0.6, b * half * 1.35], 8);
    for (let i = 0; i < 8; i++) for (const s of [-1, 1]) mesh(new THREE.PlaneGeometry(2, 0.6), M('#d4a017', { side: THREE.DoubleSide }), m, [-8 + i * 2.3, 8.6, s * 10.03], [0, 0, 0], [1, 1, 1], false);
    for (let i = 0; i < 8; i++) tree(root, -12 + i * 3.4, i % 2 ? -10 : 11, 1.1); people(root, [[6, -4, 0.5], [-5, 3, 2], [9, 5, -1.6]], dyn, [0, -7, 8]); sign(root, 'MASJID RAYA SUMATERA BARAT', [-6, 1.8, -3], 0.8, '#2f5d3a', '#ffffff', 5.5);
  } else if (kind === 'alhakim') {
    ground(root, paving('#e9e5dc', '#d8d2c4'), '#ffffff', 30);
    const beach = mesh(new THREE.PlaneGeometry(200, 12), M('#d8c49a', { roughness: 1 }), root, [0, 0.005, 12], [-Math.PI / 2, 0, 0]); beach.castShadow = false; water(root, '#2f86b5', [0, 58], [240, 80], dyn, -0.25);
    mosqueAlHakim(root, [24, 0, 0], 0); for (const [x, z] of [[-6, 7], [8, 8], [-10, -6]]) palm(root, x, z, 1.1); people(root, [[6, -3, 0.5], [-4, 4, 2]], dyn, [0, -6, 8]); sign(root, 'MASJID AL-HAKIM', [-6, 1.6, -3], 0.8, '#d4a017', '#ffffff', 3.6);
  } else if (kind === 'airmanis') {
    ground(root, noise('#cdb487', ['#c0a678', '#d9c398', '#a89270'], 3000, 22), '#ffffff', 30); water(root, '#3f8fb5', [0, 62], [240, 90], dyn, -0.2);
    const rock = M('#6f6a62', { roughness: 1 }), rock2 = M('#5f5a54', { roughness: 1 });
    const mk = group(root, [14, 0, 4]); mk.rotation.y = -Math.PI / 2; mk.scale.setScalar(1.7); ball(mk, 1.4, rock, [0, 0.7, 0], [1, 0.6, 1.6]); ball(mk, 0.9, rock, [0, 1.5, 0.6], [1, 1.2, 0.9]); ball(mk, 0.5, rock, [0, 2.5, 1.1]); for (const s of [-1, 1]) ball(mk, 0.3, rock, [s * 0.7, 1.6, 1.2], [0.8, 1.6, 0.8]); ball(mk, 0.9, rock2, [0, 0.4, -1.6], [1.2, 0.5, 1.4]);
    for (let i = 0; i < 8; i++) box(root, 1.2 + (i % 3) * 0.6, 0.6 + (i % 2) * 0.5, 2.5, i % 2 ? rock : rock2, [18 + i * 1.6, 0.3, 8 + Math.sin(i) * 2], [0, i * 0.4, 0.1]);
    for (let i = 0; i < 3; i++) box(root, 0.3, 3 + i, 0.3, rock2, [21 + i * 2, 1.5, 12], [0.2, 0, 0.3 - i * 0.2]);
    const isl = group(root, [10, -1, 38]); ball(isl, 8, '#3f8a45', [0, 0, 0], [1.4, 0.6, 1]); palm(isl, -2, 0, 1.4); palm(isl, 3, -1, 1.2);
    hills(root, ['#4f7a52', '#5f8a5a'], 60, 8, 26, 22, -3); for (const [x, z] of [[-6, -4], [-9, 5], [5, -8]]) palm(root, x, z, 1.1); people(root, [[8, 2, -1.6], [-4, 4, 2]], dyn, null); sign(root, 'BATU MALIN KUNDANG', [-5, 1.6, -2], 0.8, '#5a3c28', '#f2d9a6', 4);
  } else if (kind === 'batangarau') {
    ground(root, paving('#a9a091', '#978e7f'), '#ffffff', 30); water(root, '#5a6f66', [0, 30], [240, 40], dyn, -0.6); box(root, 200, 1.0, 0.4, '#8a857c', [0, 0.2, 9]);
    const cols = ['#e9dcc2', '#d9c4a1', '#c9b8a0', '#f1e4c8'];
    for (let i = 0; i < 6; i++) { const b = group(root, [8 + i * 6.2, 0, -6]); box(b, 6, 7, 5, cols[i % 4], [0, 3.5, 0]); mesh(new THREE.ConeGeometry(4.5, 2, 4), M('#7a4a3a'), b, [0, 8, 0], [0, Math.PI / 4, 0], [1, 1, 0.8]); for (let f = 0; f < 2; f++) for (let k = 0; k < 3; k++) box(b, 0.9, 1.6, 0.1, '#3f5a4a', [-1.8 + k * 1.8, 2 + f * 3, 2.55]); }
    const kl = group(root, [-10, 0, -6]); box(kl, 7, 4, 5, '#c0392b', [0, 2, 0]); const rf = group(kl, [0, 4.6, 0]); box(rf, 8, 0.3, 6, '#2f6a3a', [0, 0, 0]); for (const s of [-1, 1]) cone(rf, 0.4, 1.4, '#2f6a3a', [s * 4.2, 0.5, 0], 6, [0, 0, -s * 1.2]); for (const x of [-2, 2]) { const ln = group(kl, [x, 3, 2.6]); cyl(ln, 0.01, 0.01, 0.4, '#222', [0, 0.4, 0], 4); ball(ln, 0.28, M('#e3262e', { emissive: '#ff3a2a', emissiveIntensity: 0.6 }), [0, 0, 0], [1, 1.2, 1]); }
    for (let i = 0; i < 3; i++) { const b = boatShape(root, 5, ['#2f5d82', '#c0392b', '#e9b44c'][i], [-6 + i * 8, -0.6, 14], 0); dyn.push((t) => { b.position.y = -0.6 + Math.sin(t + i) * 0.05; }); }
    for (let i = 0; i < 4; i++) lamp(-9 + i * 6, 8.4, 3.4, '#1b1b1e'); people(root, [[6, -2.8, 0], [-6, 2, 1.5]], dyn, [0, 5, 9]); sign(root, 'KOTA TUA PADANG', [-5, 1.8, 3], 0.8, '#3a2a20', '#f2d9a6', 3.6);
  } else if (kind === 'mandeh') {
    const top = mesh(new THREE.CircleGeometry(4.2, 32), M('#6f9a3e', { map: noise('#6f9a3e', ['#64903a', '#7aa648'], 1600, 23), roughness: 1 }), root, [0, 0, 0], [-Math.PI / 2, 0, 0]); top.castShadow = false;
    const deck = box(root, 7, 0.2, 5, '#a97c52', [0, -0.1, 0]); for (let i = 0; i < 14; i++) box(root, 0.08, 1.0, 0.08, '#6b4a32', [3.4, 0.5, -2.4 + i * 0.36]); box(root, 0.1, 0.08, 5, '#6b4a32', [3.4, 1.0, 0]);
    cyl(root, 4.3, 7, 40, M('#4f7a3e', { roughness: 1 }), [0, -20.05, 0], 28); cone(root, 30, 38, M('#4f7a3e', { roughness: 1 }), [-26, -21, 0], 24);
    water(root, '#2ec4c4', [80, 0], [160, 240], dyn, -40); const deep = mesh(new THREE.PlaneGeometry(240, 240), M('#1f8fb0'), root, [60, -41, 0], [-Math.PI / 2, 0, 0]); deep.castShadow = false;
    const r = rng(31); for (let i = 0; i < 16; i++) { const x = 30 + r() * 80, z = -60 + r() * 120, s = 3 + r() * 8; const g = group(root, [x, -40, z]); ball(g, s, '#3f8a45', [0, 0, 0], [1.4, 0.7, 1]); ball(g, s * 0.5, '#e9dcb0', [s * 0.8, -0.3 * s, 0], [1, 0.3, 1]); }
    hills(root, ['#4f7a52', '#5f8a5a'], 120, 10, 30, 23, -40);
    const sg = group(root, [-2, 0, -2.4]); for (const a of [-1.2, 1.2]) cyl(sg, 0.06, 0.06, 2.4, '#6b4a32', [a, 1.2, 0], 6); mesh(new THREE.PlaneGeometry(2.6, 0.6), new THREE.MeshStandardMaterial({ map: label('PUNCAK MANDEH', '#2f6a3a', '#ffffff'), side: THREE.DoubleSide }), sg, [0, 2.1, 0], [0, 0, 0], [1, 1, 1], false);
  } else if (kind === 'pasumpahan') {
    ground(root, noise('#f2ead6', ['#e9dfc6', '#fbf5e6'], 1600, 24), '#ffffff', 30);
    water(root, '#3fd0c8', [0, 40], [240, 60], dyn, -0.15); water(root, '#3fd0c8', [40, 0], [60, 240], dyn, -0.15); const deep = mesh(new THREE.PlaneGeometry(400, 400), M('#1f8fb0'), root, [0, -1.2, 0], [-Math.PI / 2, 0, 0]); deep.castShadow = false;
    for (const [x, z] of [[-6, -4], [-9, 2], [-4, -9], [-12, -8], [4, -8]]) palm(root, x, z, 1.1 + (x % 2) * 0.1, 0.12);
    hills(root, ['#3f8a45'], 30, 3, 14, 24, -4); const isl = group(root, [30, -1, 22]); ball(isl, 6, '#3f8a45', [0, 0, 0], [1.6, 0.7, 1]);
    for (let i = 0; i < 3; i++) { const b = boatShape(root, 4.5, ['#f4f1ea', '#3a8fd1', '#e9b44c'][i], [10 + i * 4, -0.3, 10 + i * 2], 0.4 + i * 0.3); dyn.push((t) => { b.position.y = -0.3 + Math.sin(t * 1.2 + i) * 0.05; }); }
    const hm = group(root, [-6, 0, -4]); box(hm, 2.6, 0.04, 0.6, '#e8577a', [2.5, 1.0, 0.2], [0, 0.3, 0.1]); sign(root, 'PULAU PASUMPAHAN', [-4, 1.4, 3], 0.8, '#2f5d82', '#ffffff', 3.6); people(root, [[6, 6, -1.6], [-3, 5, 2]], dyn, null);
  } else if (kind === 'rumahmakan') {
    const fl = mesh(new THREE.PlaneGeometry(10, 10), M('#ffffff', { map: paving('#e9e1d3', '#d8cfbe') }), root, [0, 0, 0], [-Math.PI / 2, 0, 0]); fl.castShadow = false;
    mesh(new THREE.PlaneGeometry(10, 10), M('#f4ede2', { roughness: 1 }), root, [0, 3.6, 0], [Math.PI / 2, 0, 0], [1, 1, 1], false).castShadow = false; const wm = M('#f1e4c8'); for (const [w, pos, ry] of [[10, [0, 1.8, -5], 0], [10, [-5, 1.8, 0], Math.PI / 2], [10, [5, 1.8, 0], -Math.PI / 2], [10, [0, 1.8, 5], Math.PI]]) mesh(new THREE.PlaneGeometry(w, 3.6), wm, root, pos, [0, ry, 0], [1, 1, 1], false);
    const front = group(root, [0, 0, -4.6]); box(front, 6, 1.0, 1.0, '#7a2a1a', [0, 0.5, 0]); box(front, 6, 1.3, 0.9, M('#dff0f7', { transparent: true, opacity: 0.12, depthWrite: false }), [0, 1.65, 0]);
    const dishes = [['#7a3a1a', 'rendang'], ['#e9b44c', 'gulai'], ['#c0392b', 'balado'], ['#6b8f5a', 'daun ubi'], ['#d4a017', 'ayam pop'], ['#8b5a3c', 'dendeng']];
    const LK = { rendang: 'rendang', gulai: 'gulai', balado: 'balado', 'daun ubi': 'daunubi', 'ayam pop': 'ayampop', dendeng: 'dendeng' }; for (let col = 0; col < 6; col++) for (let k = 0; k < 4; k++) { const x = -2.5 + col * 1.0, y = 1.05 + k * 0.28; laukPiring(front, [x, y - 0.02, 0], LK[dishes[col][1]], 0.3 - k * 0.04, col * 4 + k); }
    gonjong(root, 9, 1.2, 1.6, '#7a2a1a', [0, 3.2, -4.8]); mesh(new THREE.PlaneGeometry(3.6, 0.6), new THREE.MeshStandardMaterial({ map: label('RUMAH MAKAN SEDERHANA', '#7a2a1a', '#f2c94c', 384) }), root, [0, 3.05, -4.95], [0, 0, 0], [1, 1, 1], false);
    for (const [x, z] of [[3.2, 2.6], [-3.2, 2.8]]) { box(root, 1.6, 0.05, 0.8, '#8b5a3c', [x, 0.74, z]); for (const [a, b] of [[-0.7, -0.3], [0.7, -0.3], [-0.7, 0.3], [0.7, 0.3]]) box(root, 0.05, 0.74, 0.05, '#5a3c28', [x + a, 0.37, z + b]); for (let i = 0; i < 5; i++) laukPiring(root, [x - 0.6 + i * 0.3, 0.765, z], { rendang: 'rendang', gulai: 'gulai', balado: 'balado', 'daun ubi': 'daunubi', 'ayam pop': 'ayampop', dendeng: 'dendeng' }[dishes[i][1]], 0.11, i + 30); }
    people(root, [[1.2, -3.9, 0]], dyn, null); people(root, [[3.2, 3.3, Math.PI], [-3.2, 3.5, Math.PI]], dyn, null);
    for (const p of seats) { const c = group(root, [p[0], 0, p[2]]); box(c, 0.44, 0.05, 0.42, '#8b5a3c', [0, 0.42, 0]); for (const [a, b] of [[-0.18, -0.17], [0.18, -0.17], [-0.18, 0.17], [0.18, 0.17]]) box(c, 0.04, 0.42, 0.04, '#5a3c28', [a, 0.21, b]); }
    if (seats.length) { const m = [(seats[0][0] + seats[1][0]) / 2, (seats[0][2] + seats[1][2]) / 2]; box(root, 0.7, 0.05, 0.7, '#8b5a3c', [m[0] + 0.45, 0.72, m[1] - 0.28]); cyl(root, 0.05, 0.05, 0.7, '#5a3c28', [m[0] + 0.45, 0.36, m[1] - 0.28], 8); for (let i = 0; i < 4; i++) laukPiring(root, [m[0] + 0.3 + (i % 2) * 0.3, 0.745, m[1] - 0.4 + Math.floor(i / 2) * 0.25], { rendang: 'rendang', gulai: 'gulai', balado: 'balado', 'daun ubi': 'daunubi', 'ayam pop': 'ayampop', dendeng: 'dendeng' }[dishes[i][1]], 0.1, i + 50); }
    const L = new THREE.PointLight('#fff1de', 2.4, 14, 1.6); L.position.set(0, 3, 0); root.add(L);
  } else if (kind === 'pasarraya') {
    ground(root, paving('#9a958c', '#86817a'), '#ffffff', 30); const road = mesh(new THREE.PlaneGeometry(200, 8), M('#3d3f44'), root, [0, 0.01, 7], [-Math.PI / 2, 0, 0]); road.castShadow = false;
    const pr = group(root, [22, 0, -2]); pr.rotation.y = -Math.PI / 2; box(pr, 30, 9, 10, '#e9dcc2', [0, 4.5, 0]); for (let f = 0; f < 2; f++) for (let i = 0; i < 10; i++) box(pr, 2, 2.4, 0.1, '#5a6f7a', [-13 + i * 2.9, 2.2 + f * 4, 5.05]); gonjong(pr, 14, 6, 4, '#7a2a1a', [0, 9.4, 0]); sign(pr, 'PASAR RAYA PADANG', [0, 8.3, 5.1], 0, '#7a2a1a', '#f2c94c', 6);
    const tarp = ['#e94b3c', '#3a8fd1', '#f2c94c', '#6b8f5a']; for (let i = 0; i < 6; i++) { const st = group(root, [-10 + i * 3.4, 0, -3.8]); box(st, 2.6, 0.8, 1.0, '#8b5a3c', [0, 0.4, 0]); box(st, 3, 0.06, 1.6, tarp[i % 4], [0, 2.3, 0.2], [0.14, 0, 0]); for (const a of [-1.2, 1.2]) box(st, 0.06, 2.3, 0.06, '#5a3c28', [a, 1.15, 0.5]); for (let k = 0; k < 12; k++) ball(st, 0.08, ['#e94b3c', '#f2c94c', '#7fb35a', '#c0392b'][(k + i) % 4], [-1.0 + (k % 6) * 0.4, 0.88, -0.2 + Math.floor(k / 6) * 0.35]); }
    const a1 = angkot(root, [-4, 0, 6.2], Math.PI / 2, dyn); const a2 = angkot(root, [5, 0, 8.2], -Math.PI / 2, dyn); dyn.push((t) => { a2.position.x = 30 - ((t * 5) % 60); });
    people(root, [[-6, -2.2, 0], [3, -2.4, 0.4], [8, -1.5, -1], [-9, 1.5, 2]], dyn, [0, 2.8, 12]);
  } else if (kind === 'mall') {
    ground(root, paving('#cfc8b8', '#bcb4a2'), '#ffffff', 30);
    const m = group(root, [24, 0, 0]); m.rotation.y = -Math.PI / 2; box(m, 40, 14, 18, '#e9e5dc', [0, 7, 0]); box(m, 24, 10, 0.3, M('#9fc6e0', { roughness: 0.1, metalness: 0.5 }), [0, 6, 9.05]); for (let i = 0; i < 6; i++) box(m, 0.3, 10, 0.4, '#cfd2d6', [-12 + i * 4.8, 6, 9.2]);
    box(m, 26, 0.6, 4, '#cfd2d6', [0, 1.2 + 10, 10.5]); mesh(new THREE.PlaneGeometry(10, 2.2), new THREE.MeshStandardMaterial({ map: label('MALL', '#c0392b', '#ffffff'), emissive: '#ffffff', emissiveIntensity: night ? 0.5 : 0.1 }), m, [0, 12.4, 9.2], [0, 0, 0], [1, 1, 1], false);
    for (let i = 0; i < 4; i++) { const b = group(m, [-15 + i * 10, 0, 9.4]); mesh(new THREE.PlaneGeometry(3.6, 1.2), new THREE.MeshStandardMaterial({ map: label(['DISKON 50%', 'BIOSKOP', 'FOOD COURT', 'ARENA BERMAIN'][i], ['#e94b3c', '#2f5d82', '#e9b44c', '#7d4fa0'][i], '#ffffff') }), b, [0, 3.4, 0], [0, 0, 0], [1, 1, 1], false); }
    const carCols = ['#c0392b', '#2f5d82', '#e0d7c6', '#2a2a2e', '#6b8f5a']; for (let i = 0; i < 10; i++) { const c = group(root, [-12 + (i % 5) * 3, 0, i < 5 ? 8 : 11.5]); box(c, 1.8, 0.9, 3.8, carCols[i % 5], [0, 0.6, 0], [0, 0, 0], { round: true, roughness: 0.4 }); box(c, 1.6, 0.6, 2, '#2b3440', [0, 1.3, -0.2]); }
    for (let i = 0; i < 6; i++) palm(root, 8 + (i % 3) * 3, i < 3 ? -7 : 7, 0.9); people(root, [[6, -3, 1.2], [9, 2, -1.4], [-4, 3, 2], [12, -2, -1.6]], dyn, [4, -5, 8]); angkot(root, [-6, 0, 4.4], Math.PI / 2, dyn);
  } else if (kind === 'mallindoor') {
    roomN(root, 12, 12, 7, M('#ffffff', { map: tiles('#f1efe9', '#e2dfd6', 4) }), '#f4f2ee'); root.children[0].material.map && root.children[0].material.map.repeat.set(4, 4);
    const shop = (x, z, ry, name, c) => { const g = group(root, [x, 0, z]); g.rotation.y = ry; box(g, 3.4, 3, 0.2, M('#cfe8f5', { transparent: true, opacity: 0.35, roughness: 0.05 }), [0, 1.5, 0]); box(g, 3.6, 0.6, 0.3, c, [0, 3.3, 0]); mesh(new THREE.PlaneGeometry(3, 0.45), new THREE.MeshStandardMaterial({ map: label(name, c, '#ffffff'), emissive: '#ffffff', emissiveIntensity: 0.15 }), g, [0, 3.3, 0.16], [0, 0, 0], [1, 1, 1], false); for (let i = 0; i < 3; i++) box(g, 0.5, 1.4 + i * 0.2, 0.4, ['#e8577a', '#3a8fd1', '#f2c94c'][i], [-1 + i, 0.8, -0.6]); };
    shop(-4, -5.8, 0, 'FASHION', '#2a2a2e'); shop(0, -5.8, 0, 'SEPATU', '#c0392b'); shop(4, -5.8, 0, 'GADGET', '#2f5d82'); shop(5.8, -1.5, -Math.PI / 2, 'KOPI', '#6b4a32'); shop(5.8, 2.5, -Math.PI / 2, 'BUKU', '#2f6a3a'); shop(-5.8, 2.5, Math.PI / 2, 'MAINAN', '#e9b44c');
    box(root, 12, 0.3, 3, '#e9e5dc', [0, 3.8, -4.4]); for (let i = 0; i < 12; i++) box(root, 0.05, 0.9, 0.05, '#cfd2d6', [-5.5 + i, 4.4, -2.95]); box(root, 12, 0.05, 0.05, '#cfd2d6', [0, 4.85, -2.95]);
    const esc = group(root, [-4, 0, -1.2]); esc.rotation.y = Math.PI / 2; box(esc, 1.1, 0.25, 6.2, '#9a9aa0', [0, 1.9, 0], [-0.56, 0, 0]); for (const sd of [-0.55, 0.55]) box(esc, 0.08, 0.9, 6.2, M('#cfe8f5', { transparent: true, opacity: 0.4 }), [sd, 2.4, 0], [-0.56, 0, 0]);
    const ft = group(root, [2.4, 0, 2.6]); cyl(ft, 1.2, 1.3, 0.5, '#e9e5dc', [0, 0.25, 0], 24); cyl(ft, 1.05, 1.05, 0.05, M('#7fc8e8', { roughness: 0.1 }), [0, 0.48, 0], 24); const drops = []; for (let i = 0; i < 16; i++) drops.push(ball(ft, 0.04, M('#bfe6f7', { transparent: true, opacity: 0.7 }), [0, 1, 0])); dyn.push((t) => drops.forEach((d, i) => { const u = (t * 0.9 + i / 16) % 1, a = i * 0.39; d.position.set(Math.sin(a) * u * 0.6, 0.6 + u * 0.8 - u * u * 1.2, Math.cos(a) * u * 0.6); }));
    for (let i = 0; i < 3; i++) { const L = new THREE.PointLight('#ffffff', 2, 10, 1.6); L.position.set(-3 + i * 3, 6, 0); root.add(L); }
    people(root, [[3.4, -4.4, 0], [-1.2, 3.8, 2.6], [4.6, 0.6, -1.6]], dyn, [0, 4.6, 4]);
  } else if (kind === 'miepedas') {
    roomN(root, 11, 11, 3.6, M('#ffffff', { map: planks('#a97c52', '#8b6a4a') }), '#f4ede2');
    const ctr = group(root, [0, 0, -4.6]); box(ctr, 5, 1.1, 0.8, '#2a2a2e', [0, 0.55, 0]); box(ctr, 5.1, 0.06, 0.9, '#e9e1d3', [0, 1.13, 0]); box(ctr, 0.5, 0.35, 0.35, '#1c1c20', [-1.8, 1.33, 0]);
    const menu = canvasTex(256, 160, (g, w, h) => { g.fillStyle = '#1e1e22'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff5a3a'; g.font = 'bold 28px sans-serif'; g.fillText('MIE PEDAS', 16, 34); g.fillStyle = '#f4f1ea'; g.font = '16px sans-serif'; ['Level 0 ...... 10rb', 'Level 1-4 ... 11rb', 'Level 5-8 ... 12rb', 'Dimsum ....... 10rb', 'Es teh ........ 5rb'].forEach((t, i) => g.fillText(t, 16, 62 + i * 20)); });
    mesh(new THREE.PlaneGeometry(3, 1.9), new THREE.MeshStandardMaterial({ map: menu, emissive: '#ffffff', emissiveMap: menu, emissiveIntensity: 0.25 }), root, [0, 2.4, -5.45], [0, 0, 0], [1, 1, 1], false);
    const lvl = canvasTex(256, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#f2c94c'); gr.addColorStop(1, '#c0392b'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 26px sans-serif'; g.fillText('LEVEL PEDAS 0 - 8', 20, 42); });
    mesh(new THREE.PlaneGeometry(3, 0.75), new THREE.MeshStandardMaterial({ map: lvl }), root, [-5.45, 2.4, 0], [0, Math.PI / 2, 0], [1, 1, 1], false);
    people(root, [[0.6, -5.1, 0], [-1.2, -3.0, Math.PI], [-1.2, -2.2, Math.PI], [-1.2, -1.4, Math.PI]], dyn, null);
    const bowl = (x, y, z) => mangkukMie(root, [x, y - 0.035, z], 0.11, Math.round(x * 10 + z));
    for (const [x, z] of [[3.4, 3], [3.4, -1], [-3.4, 3.4]]) { box(root, 1.2, 0.05, 0.8, '#8b6a4a', [x, 0.74, z]); for (const [a, b] of [[-0.55, -0.35], [0.55, -0.35], [-0.55, 0.35], [0.55, 0.35]]) box(root, 0.05, 0.74, 0.05, '#2a2a2e', [x + a, 0.37, z + b]); bowl(x - 0.25, 0.8, z); bowl(x + 0.25, 0.8, z); cyl(root, 0.05, 0.05, 0.16, '#f2c94c', [x, 0.84, z + 0.25], 8); }
    people(root, [[3.4, 3.6, Math.PI], [-3.4, 4.0, Math.PI]], dyn, null);
    for (const p of seats) { const c = group(root, [p[0], 0, p[2]]); box(c, 0.42, 0.05, 0.42, '#2a2a2e', [0, 0.44, 0]); for (const [a, b] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) box(c, 0.04, 0.44, 0.04, '#2a2a2e', [a, 0.22, b]); }
    if (seats.length) { const m = [(seats[0][0] + seats[1][0]) / 2, (seats[0][2] + seats[1][2]) / 2]; box(root, 0.7, 0.05, 0.7, '#8b6a4a', [m[0] + 0.45, 0.72, m[1] - 0.28]); cyl(root, 0.05, 0.05, 0.7, '#2a2a2e', [m[0] + 0.45, 0.36, m[1] - 0.28], 8); bowl(m[0] + 0.3, 0.78, m[1] - 0.2); bowl(m[0] + 0.6, 0.78, m[1] - 0.4); }
    for (let i = 0; i < 3; i++) { cyl(root, 0.01, 0.01, 0.8, '#222', [-2 + i * 2, 3.2, 0.5], 4); const L = new THREE.PointLight('#ffd7a0', 1.6, 6, 2); L.position.set(-2 + i * 2, 2.7, 0.5); root.add(L); ball(root, 0.14, M('#fff3d0', { emissive: '#ffd890', emissiveIntensity: 1.2 }), [-2 + i * 2, 2.75, 0.5]); }
  } else if (kind === 'kantorgubernur') {
    ground(root, noise('#6aa650', ['#5f9a45', '#76b05a'], 2400, 25), '#ffffff', 30); const dr = mesh(new THREE.PlaneGeometry(40, 4), M('#cfc8b8'), root, [10, 0.01, 0.6], [-Math.PI / 2, 0, 0]); dr.castShadow = false;
    gonjongBuilding(root, [26, 0, 2], -Math.PI / 2, 30, 10, 9, '#f6f4ef', '#3a3d42', 2); gonjongBuilding(root, [22, 0, 18], -Math.PI / 2, 14, 8, 6, '#f6f4ef', '#3a3d42', 1);
    for (let i = 0; i < 3; i++) { const fp = group(root, [14, 0, -4 + i * 2.5]); cyl(fp, 0.05, 0.06, 7, '#cfcfd4', [0, 3.5, 0], 8); const f = group(fp, [0, 6.6, 0]); box(f, 1.4, 0.4, 0.02, i === 1 ? '#e3262e' : '#2f6a3a', [0.72, 0.2, 0]); box(f, 1.4, 0.4, 0.02, i === 1 ? '#f4f4f2' : '#f2c94c', [0.72, -0.2, 0]); dyn.push((t) => { f.rotation.y = Math.sin(t * 2.1 + i) * 0.15; }); }
    for (let i = 0; i < 8; i++) tree(root, 6 + i * 3, i % 2 ? -9 : 10, 1.1); people(root, [[6, -3, 0.3], [9, 3, -1.6]], dyn, [3, 5, 6]); sign(root, 'KANTOR GUBERNUR SUMATERA BARAT', [-6, 1.6, -3], 0.8, '#2f5d3a', '#ffffff', 6);
  } else if (kind === 'balaikota') {
    ground(root, paving('#d8d2c4', '#c4bdae'), '#ffffff', 30);
    gonjongBuilding(root, [26, 0, 2], -Math.PI / 2, 26, 12, 10, '#7a2a1a', '#2b2b2b', 2);
    const ft = group(root, [12, 0, 2]); cyl(ft, 2.6, 2.8, 0.6, '#e9e5dc', [0, 0.3, 0], 28); cyl(ft, 2.4, 2.4, 0.05, M('#7fc8e8', { roughness: 0.1 }), [0, 0.58, 0], 28); cyl(ft, 0.2, 0.3, 1.6, '#e9e5dc', [0, 1.3, 0], 10); const drops = []; for (let i = 0; i < 20; i++) drops.push(ball(ft, 0.05, M('#bfe6f7', { transparent: true, opacity: 0.7 }), [0, 1, 0])); dyn.push((t) => drops.forEach((d, i) => { const u = (t * 0.9 + i / 20) % 1, a = i * 0.31; d.position.set(Math.sin(a) * u * 1.4, 2.1 + u * 0.8 - u * u * 2.2, Math.cos(a) * u * 1.4); }));
    for (let i = 0; i < 8; i++) tree(root, 4 + i * 3.4, i % 2 ? -10 : 11, 1.1); for (let i = 0; i < 3; i++) lamp(-4 + i * 5, -3.4, 3.4); people(root, [[6, -3, 0.3], [-4, 4, 2]], dyn, [2, 6, 8]); sign(root, 'BALAI KOTA PADANG', [-6, 1.6, -3], 0.8, '#7a2a1a', '#f2d9a6', 4);
  } else if (kind === 'perkantoran') {
    ground(root, paving('#c9c4b8', '#b7b1a4'), '#ffffff', 30); const road = mesh(new THREE.PlaneGeometry(200, 8), M('#3d3f44'), root, [0, 0.01, 8], [-Math.PI / 2, 0, 0]); road.castShadow = false;
    glassTower(root, [22, -2], 9, 34, '#6f98bf'); glassTower(root, [32, 10], 8, 26, '#5f8aa8'); glassTower(root, [14, -16], 7, 22, '#8fb3cf'); glassTower(root, [-14, -14], 8, 18, '#9fbcd2'); gonjongBuilding(root, [6, 0, -12], 0, 14, 8, 7, '#f1e4c8', '#3a3d42', 2);
    for (let i = 0; i < 3; i++) { const b = group(root, [8 + i * 4, 0, -2.6]); box(b, 0.4, 2.2, 0.4, '#3a3d42', [0, 1.1, 0]); } mesh(new THREE.PlaneGeometry(4, 0.8), new THREE.MeshStandardMaterial({ map: label('MENARA PERKANTORAN', '#1e3a5a', '#ffffff') }), root, [12, 2.6, -2.4], [0, 0, 0], [1, 1, 1], false);
    for (let i = 0; i < 4; i++) lamp(-8 + i * 6, 4, 3.6); people(root, [[6, -1.2, 0.2], [9, 2, -1.6], [-10, -4, 1]], dyn, [0, 5, 10]); for (const x of [-10, 8]) { const c = group(root, [x, 0, 8.5]); box(c, 1.8, 0.9, 4, '#2a2a2e', [0, 0.6, 0], [0, Math.PI / 2, 0], { round: true }); }
  } else if (kind === 'unand') {
    ground(root, noise('#6aa650', ['#5f9a45', '#76b05a'], 2400, 26), '#ffffff', 30); const path = mesh(new THREE.PlaneGeometry(40, 3), M('#cfc8b8'), root, [10, 0.01, 0.6], [-Math.PI / 2, 0, 0]); path.castShadow = false;
    gonjongBuilding(root, [26, 0, 2], -Math.PI / 2, 28, 12, 11, '#f1e4c8', '#7a2a1a', 3); gonjongBuilding(root, [18, 0, -16], 0, 16, 8, 7, '#f1e4c8', '#7a2a1a', 2);
    const gate = group(root, [10, 0, 6]); for (const z of [-3, 3]) box(gate, 0.8, 5, 0.8, '#7a2a1a', [0, 2.5, z]); box(gate, 0.8, 0.8, 7, '#7a2a1a', [0, 5, 0]); mesh(new THREE.PlaneGeometry(6, 0.7), new THREE.MeshStandardMaterial({ map: label('KAMPUS UNIVERSITAS', '#7a2a1a', '#f2d9a6'), side: THREE.DoubleSide }), gate, [0.42, 5, 0], [0, Math.PI / 2, 0], [1, 1, 1], false);
    for (let i = 0; i < 6; i++) tree(root, -4 + i * 3.4, -8, 1.2); hills(root, ['#4f7a52', '#5f8a5a'], 80, 10, 26, 26); people(root, [[6, -3, 0.3], [7, -2.2, 0.6], [-4, 4, 2], [9, 4, -1.6]], dyn, [2, 5, 8]);
    for (let i = 0; i < 5; i++) { const g = group(root, [-6 + i * 1.1, 0, 6]); for (const zz of [-0.6, 0.6]) mesh(new THREE.TorusGeometry(0.24, 0.07, 8, 16), M('#1b1b1e'), g, [0, 0.3, zz], [0, Math.PI / 2, 0]); box(g, 0.3, 0.35, 1.0, ['#c0392b', '#2f5d82', '#2a2a2e', '#f4f1ea', '#6b8f5a'][i], [0, 0.55, 0], [0, 0, 0], { round: true }); }
  } else if (kind === 'bandara') {
    ground(root, paving('#cfc8b8', '#bcb4a2'), '#ffffff', 30); const ap = mesh(new THREE.PlaneGeometry(200, 60), M('#5a5d62'), root, [60, 0.01, 0], [-Math.PI / 2, 0, 0]); ap.castShadow = false;
    gonjongBuilding(root, [18, 0, -14], 0, 34, 12, 9, '#e9e5dc', '#4f5866', 1); box(root, 30, 6, 0.2, M('#9fc6e0', { roughness: 0.1, metalness: 0.5 }), [18, 4, -7.9]); sign(root, 'BANDARA INTERNASIONAL', [18, 8.4, -7.7], 0, '#1e3a5a', '#ffffff', 8);
    const plane = (x, z, ry) => { const g = group(root, [x, 0, z]); g.rotation.y = ry; cyl(g, 1.6, 1.6, 26, '#f4f4f2', [0, 3, 0], 18, [Math.PI / 2, 0, 0]); cone(g, 1.6, 4, '#f4f4f2', [0, 3, 15], 18, [Math.PI / 2, 0, 0]); cone(g, 1.6, 6, '#f4f4f2', [0, 3.4, -16], 18, [-Math.PI / 2, 0, 0]); box(g, 28, 0.4, 5, '#e9e9ec', [0, 2.4, 0]); box(g, 0.4, 6, 4, '#c0392b', [0, 6.5, -15]); box(g, 9, 0.3, 2.5, '#e9e9ec', [0, 4, -15]); for (const s of [-1, 1]) cyl(g, 0.9, 0.9, 3, '#cfd2d6', [s * 7, 1.6, 1], 14, [Math.PI / 2, 0, 0]); box(g, 26, 0.5, 0.05, '#2f5d82', [0, 3.2, 0], [0, Math.PI / 2, 0]); return g; };
    const p1 = plane(46, -6, -0.3); plane(60, 18, Math.PI / 2 + 0.2); dyn.push((t) => { const u = (t % 40) / 40; p1.position.set(46 + u * 80, Math.max(0, (u - 0.45) * 60), -6 + u * 10); p1.rotation.x = -Math.min(0.25, Math.max(0, (u - 0.45) * 1.2)); });
    for (let i = 0; i < 4; i++) box(root, 0.6, 0.9, 0.4, ['#2f5d82', '#c0392b', '#2a2a2e', '#e9b44c'][i], [4 + i * 1.6, 0.45, -3.4]); people(root, [[6, -3, 0], [9, -4, 0.4], [-10, -5, 1]], dyn, [2, -5, 9]); for (const x of [-6, 2]) palm(root, x, -7, 0.9);
  } else if (kind === 'lembahanai') {
    ground(root, noise('#6f8a4a', ['#5f7a40', '#7f9a55'], 2400, 27), '#ffffff', 30); const road = mesh(new THREE.PlaneGeometry(200, 7), M('#3d3f44'), root, [0, 0.01, -6], [-Math.PI / 2, 0, 0]); road.castShadow = false;
    const cliff = group(root, [26, 0, 4]); for (let i = 0; i < 7; i++) box(cliff, 8, 26 + (i % 3) * 6, 6, ['#5f6f52', '#6f7a5a', '#4f6a46'][i % 3], [0, 13 + (i % 3) * 3, -18 + i * 6], [0, (i % 2) * 0.2, 0]);
    const fall = mesh(new THREE.PlaneGeometry(3, 26), M('#dff3ff', { transparent: true, opacity: 0.85, roughness: 0.2, side: THREE.DoubleSide }), root, [21.9, 13, 4], [0, -Math.PI / 2, 0], [1, 1, 1], false); const ftx = canvasTex(32, 128, (g, w, h) => { for (let y = 0; y < h; y += 2) { g.fillStyle = `rgba(255,255,255,${0.4 + Math.random() * 0.6})`; g.fillRect(Math.random() * w, y, 2 + Math.random() * 4, 6); } }); ftx.wrapT = THREE.RepeatWrapping; fall.material.map = ftx; fall.material.needsUpdate = true; dyn.push((t) => { ftx.offset.y = t * 1.2; });
    water(root, '#8fd0e0', [18, 4], [8, 10], dyn, 0.02); const mist = []; const mm = M('#ffffff', { transparent: true, opacity: 0.35 }); for (let i = 0; i < 6; i++) mist.push(ball(root, 1, mm, [20, 0.8, 4])); dyn.push((t) => mist.forEach((m, i) => { const u = (t * 0.3 + i / 6) % 1; m.position.set(20 - u * 3, 0.6 + u * 2, 4 + Math.sin(i) * 2); m.material.opacity = 0.35 * (1 - u); }));
    const rg = group(root, [-8, 0, -12]); rg.rotation.y = 0; box(rg, 8, 3, 4, '#7a2a1a', [0, 2.6, 0]); for (const [a, b] of [[-3.5, -1.5], [3.5, -1.5], [-3.5, 1.5], [3.5, 1.5]]) cyl(rg, 0.15, 0.15, 1.2, '#5a3c28', [a, 0.6, b], 6); gonjong(rg, 9, 4, 3, '#2b2b2b', [0, 4, 0]);
    for (let i = 0; i < 6; i++) tree(root, -14 + i * 3, 8, 1.3, '#3f7a3a'); people(root, [[8, 1, -1.5], [10, 3, -1.8], [-4, 3, 2]], dyn, null); sign(root, 'LEMBAH ANAI', [-4, 1.6, -2], 0.8, '#2f5d3a', '#ffffff', 2.6);
  } else if (kind === 'bukitnobita') {
    ground(root, noise('#7fb35a', ['#6da34b', '#8cc066', '#9fcf6f'], 2400, 28), '#ffffff', 30);
    const t1 = group(root, [9, 0, 2]); cyl(t1, 0.25, 0.35, 3.4, '#6b4a32', [0, 1.7, 0], 10); ball(t1, 2.2, '#4f8a43', [0, 4.4, 0], [1.4, 0.8, 1.4]); ball(t1, 1.6, '#5d9a4a', [0.8, 5.2, 0.4], [1.2, 0.8, 1.2]);
    water(root, '#2f86b5', [60, 0], [100, 240], dyn, -6); const slope = cone(root, 40, 12, M('#7fb35a', { roughness: 1 }), [0, -6.05, 0], 32); slope.position.y = -6.05;
    for (let i = 0; i < 20; i++) ball(root, 0.06, ['#f2c94c', '#ffffff', '#e8577a'][i % 3], [Math.sin(i * 2.3) * 6, 0.08, Math.cos(i * 1.7) * 6], [1, 0.4, 1]);
    const sw = group(t1, [0, 0, 0]); const seat = group(t1, [1.6, 3.4, 0]); for (const z of [-0.25, 0.25]) box(seat, 0.01, 2.4, 0.01, '#5a3c28', [0, -1.2, z]); box(seat, 0.3, 0.05, 0.6, '#8b5a3c', [0, -2.4, 0]); dyn.push((t) => { seat.rotation.z = Math.sin(t * 1.4) * 0.25; });
    people(root, [[-4, 3, 2]], dyn, null); sign(root, 'BUKIT NOBITA', [-4, 1.4, -3], 0.8, '#2f6a3a', '#ffffff', 2.6);
  } else if (kind === 'carocok') {
    const sand = mesh(new THREE.PlaneGeometry(200, 30), M('#e2d0a8', { map: noise('#e2d0a8', ['#d8c49a', '#ead9b4'], 1600, 29), roughness: 1 }), root, [0, 0, -8], [-Math.PI / 2, 0, 0]); sand.castShadow = false;
    water(root, '#2fa8c4', [0, 50], [240, 90], dyn, -0.25);
    const br = group(root, [3, 0, 6]); box(br, 2.4, 0.3, 30, '#c0392b', [0, 0.6, 14], [0, 0, 0]); for (let i = 0; i < 10; i++) { cyl(br, 0.12, 0.12, 1.6, '#7a2a1a', [-1.1, 0, i * 3], 6); cyl(br, 0.12, 0.12, 1.6, '#7a2a1a', [1.1, 0, i * 3], 6); box(br, 0.06, 0.9, 0.06, '#f4f1ea', [-1.15, 1.2, i * 3]); box(br, 0.06, 0.9, 0.06, '#f4f1ea', [1.15, 1.2, i * 3]); } box(br, 0.08, 0.08, 30, '#f4f1ea', [-1.15, 1.6, 14]); box(br, 0.08, 0.08, 30, '#f4f1ea', [1.15, 1.6, 14]);
    const isl = group(root, [4, -1, 34]); ball(isl, 7, '#3f8a45', [0, 0, 0], [1.2, 1, 1]); palm(isl, -2, 4, 1); const lh = group(root, [26, 0, 22]); ball(lh, 14, '#4f7a52', [0, -2, 0], [1, 1.1, 1]);
    for (let i = 0; i < 4; i++) { const b = boatShape(root, 4, ['#f4f1ea', '#e94b3c', '#3a8fd1', '#f2c94c'][i], [-12 + i * 5, -0.3, 10 + (i % 2) * 3], 0.2); dyn.push((t) => { b.position.y = -0.3 + Math.sin(t + i) * 0.05; }); }
    for (const [x, z] of [[-6, -4], [-10, -8], [8, -6]]) palm(root, x, z, 1.1); people(root, [[6, -3, 0.4], [-9, -6, 1]], dyn, null); sign(root, 'PANTAI CAROCOK PAINAN', [7, 1.6, -5], -0.6, '#2f5d82', '#ffffff', 4.6);
  } else if (kind === 'jamgadang') {
    ground(root, paving('#d8d2c4', '#c4bdae'), '#ffffff', 40);
    const g = group(root, [16, 0, 3]); box(g, 7, 1, 7, '#e9e5dc', [0, 0.5, 0]); box(g, 5, 22, 5, '#f4f1ea', [0, 12, 0]); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; const cg = group(g, [Math.sin(a) * 2.52, 18.5, Math.cos(a) * 2.52]); cg.rotation.y = a; cyl(cg, 1.6, 1.6, 0.1, '#ffffff', [0, 0, 0], 28, [Math.PI / 2, 0, 0]); box(cg, 0.12, 1.1, 0.05, '#1b1b1e', [0, 0.45, 0.08]); box(cg, 0.8, 0.12, 0.05, '#1b1b1e', [0.35, 0, 0.08]); }
    gonjong(g, 8, 6, 4, '#3a3d42', [0, 23, 0]);
    for (let i = 0; i < 10; i++) { const a = i * 0.63; ball(root, 0.5, ['#e8577a', '#f2c94c', '#e94b3c', '#ffffff'][i % 4], [16 + Math.cos(a) * 6, 0.3, 3 + Math.sin(a) * 6], [1.4, 0.6, 1.4]); }
    hills(root, ['#4f7a52', '#5f8a5a'], 80, 12, 24, 9); lamp(-3, -3); lamp(4, 5); people(root, [[6, -3, 0.5], [9, 6, -2], [-5, 3, 2]], dyn, [0, -7, 9]); sign(root, 'BUKITTINGGI', [-6, 1.8, -2], 0.9, '#8b2a1a', '#f2d9a6');
  } else if (kind === 'rumahgadang') {
    ground(root, noise('#7fb35a', ['#6da34b', '#8cc066'], 2400, 10), '#ffffff', 30);
    const h = group(root, [14, 0, 2]); h.rotation.y = -Math.PI / 2;
    for (let i = 0; i < 6; i++) for (const z of [-2.5, 2.5]) cyl(h, 0.2, 0.2, 2.2, '#5a3c28', [-7.5 + i * 3, 1.1, z], 8);
    box(h, 18, 3.2, 6, '#7a2a1a', [0, 3.8, 0]); for (let i = 0; i < 9; i++) box(h, 1.2, 1.4, 0.1, '#e9b44c', [-8 + i * 2, 3.8, 3.05]); box(h, 18.4, 0.4, 6.4, '#c9a24a', [0, 5.6, 0]);
    gonjong(h, 20, 7, 6, '#2b2b2b', [0, 6, 0]); gonjong(h, 9, 5, 4, '#2b2b2b', [0, 9.4, 0]);
    for (let i = 0; i < 2; i++) { const r = group(root, [8 + i * 12, 0, -10]); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cyl(r, 0.12, 0.12, 1.8, '#5a3c28', [a, 0.9, b], 6); box(r, 2.4, 2, 2.4, '#7a2a1a', [0, 2.8, 0]); gonjong(r, 4, 2.8, 2.4, '#2b2b2b', [0, 3.8, 0]); }
    hills(root, ['#4f7a52', '#5f8a5a', '#3f6a46'], 70, 12, 30, 10); for (const [x, z] of [[-6, -6], [-8, 5], [5, -9]]) palm(root, x, z, 1); people(root, [[5, -3, 0.2], [-4, 4, 2]], dyn, null);
  } else if (kind === 'danautoba') {
    ground(root, noise('#7fb35a', ['#6da34b', '#8cc066'], 2400, 11), '#ffffff', 30);
    water(root, '#3f7fa8', [60, 0], [100, 200], dyn, -0.3); box(root, 0.5, 0.6, 200, '#8a7f6a', [9.9, -0.1, 0]);
    const isl = group(root, [55, -2, -4]); ball(isl, 18, '#4f7a52', [0, 0, 0], [2.2, 0.55, 1.2]); hills(root, ['#4f7a52', '#5f8a5a', '#6f8f9a'], 110, 12, 30, 11, -3);
    const bolon = group(root, [4, 0, -9]); for (let i = 0; i < 4; i++) for (const z of [-1.2, 1.2]) cyl(bolon, 0.18, 0.18, 1.6, '#5a3c28', [-2.4 + i * 1.6, 0.8, z], 8); box(bolon, 6, 1.8, 3, '#6b3e22', [0, 2.5, 0]); for (let i = 0; i < 5; i++) box(bolon, 0.8, 0.8, 0.05, ['#e94b3c', '#f4f1ea', '#1b1b1e'][i % 3], [-2 + i, 2.5, 1.53]); const roof = group(bolon, [0, 3.4, 0]); for (const s of [-1, 1]) box(roof, 4.5, 0.15, 2.4, '#3a3d42', [s * 1.6, 1.3, 0], [0, 0, s * -0.9]); cone(roof, 0.9, 3.2, '#3a3d42', [-3.6, 2.4, 0], 4, [0, 0, 1.15], [1, 1, 0.7]); cone(roof, 0.9, 3.2, '#3a3d42', [3.6, 2.4, 0], 4, [0, 0, -1.15], [1, 1, 0.7]);
    const boat = boatShape(root, 4, '#c0392b', [16, -0.2, 3], 0.3); dyn.push((t) => { boat.position.y = -0.2 + Math.sin(t * 1.1) * 0.06; boat.rotation.z = Math.sin(t * 0.8) * 0.04; });
    for (const [x, z] of [[-6, -4], [-8, 6], [5, 8]]) tree(root, x, z, 1.2, '#4f8a43'); people(root, [[8, -4, -1.2], [-4, 4, 2]], dyn, null); sign(root, 'DANAU TOBA', [-5, 1.6, -3], 0.8, '#5a3c28', '#f2d9a6');
  } else if (kind === 'ampera') {
    ground(root, paving('#c9c0ae', '#b7ad99'), '#ffffff', 30); water(root, '#6a7f72', [60, 0], [100, 200], dyn, -0.5); box(root, 0.4, 1.0, 200, '#9a958c', [9.9, 0.2, 0]);
    for (let i = 0; i < 20; i++) box(root, 0.08, 1.0, 0.08, '#3a3d42', [9.7, 0.5, -20 + i * 2]);
    const red = M('#c62828', { roughness: 0.5 }); const br = group(root, [40, 0, 0]);
    box(br, 4, 1, 220, red, [0, 9, 0]); for (const z of [-22, 22]) { const tw = group(br, [0, 0, z]); for (const x of [-2.2, 2.2]) box(tw, 1.4, 40, 1.4, red, [x, 20, 0]); box(tw, 6, 1.4, 1.6, red, [0, 39, 0]); box(tw, 6, 1, 1.4, red, [0, 30, 0]); for (let i = 0; i < 4; i++) box(tw, 0.5, 0.5, 0.05, '#ffcc33', [-1.5 + i, 34, 0.75]); } box(br, 1.0, 1.0, 44, red, [-2.2, 38, 0]); box(br, 1.0, 1.0, 44, red, [2.2, 38, 0]);
    for (const z of [-60, -30, 30, 60]) box(br, 3, 9, 3, '#9a958c', [0, 4, z]);
    for (const [x, z, c] of [[18, -8, '#2f5d82'], [26, 10, '#e9b44c']]) { const b = boatShape(root, 5, c, [x, -0.4, z], 0); box(b, 2, 0.9, 0.8, '#f4f1ea', [0, 0.8, 0]); dyn.push((t) => { b.position.y = -0.4 + Math.sin(t + x) * 0.07; b.position.z = z + Math.sin(t * 0.1 + x) * 6; }); }
    for (let i = 0; i < 4; i++) lamp(-6 + i * 5, 8.8, 3.4); people(root, [[-9, -1, 1.5], [-6, 6, 2]], dyn, [-3, 8, 6]); sign(root, 'JEMBATAN AMPERA', [-6, 1.6, -3], 0.8, '#8b1a1a', '#ffffff', 4);
  } else if (kind === 'pura') {
    ground(root, paving('#9a958c', '#86817a'), '#ffffff', 30);
    const stone = M('#6f6a60', { roughness: 1 }), brick = M('#a8553a', { roughness: 1 });
    const gate = group(root, [9, 0, 0]); gate.rotation.y = -Math.PI / 2;
    for (const s of [-1, 1]) { const h = group(gate, [s * 2.4, 0, 0]); for (let k = 0; k < 7; k++) box(h, 3 - k * 0.32, 1.4, 2.2 - k * 0.2, k % 2 ? stone : brick, [s * k * 0.16, 0.7 + k * 1.4, 0]); cone(h, 0.5, 1.4, stone, [s * 1.1, 10.6, 0], 6); }
    for (let i = 0; i < 6; i++) box(gate, 3.2, 0.25, 4, stone, [0, 0.12 + i * 0.25, 2.2 - i * 0.35]);
    const meru = (x, z, n) => { const g = group(root, [x, 0, z]); box(g, 3, 2.2, 3, brick, [0, 1.1, 0]); for (let k = 0; k < n; k++) { mesh(new THREE.ConeGeometry(2.6 - k * 0.22, 0.6, 4), M('#2b2b2b', { roughness: 1 }), g, [0, 2.6 + k * 0.9, 0], [0, Math.PI / 4, 0]); cyl(g, 0.3, 0.3, 0.3, '#6b4a32', [0, 2.95 + k * 0.9, 0], 6); } };
    meru(20, -4, 7); meru(24, 5, 5); meru(16, 8, 3);
    for (const [x, z] of [[-4, -4], [4, 5.5], [-5, 3]]) { const g = group(root, [x, 0, z]); cyl(g, 0.2, 0.3, 2.2, '#6b4a32', [0, 1.1, 0], 8); for (let i = 0; i < 6; i++) ball(g, 0.6, '#4f8a43', [Math.sin(i) * 0.7, 2.6 + (i % 2) * 0.3, Math.cos(i) * 0.7]); for (let i = 0; i < 10; i++) ball(g, 0.09, '#ffffff', [Math.sin(i * 1.9) * 1.0, 2.7 + (i % 3) * 0.3, Math.cos(i * 1.9) * 1.0], [1, 0.5, 1]); }
    for (let i = 0; i < 5; i++) { const c = group(root, [3 + i * 0.5, 0, -1.8]); box(c, 0.3, 0.05, 0.3, '#7fb35a', [0, 0.03, 0]); for (let k = 0; k < 3; k++) ball(c, 0.05, ['#e94b3c', '#f2c94c', '#ffffff'][k], [-0.08 + k * 0.08, 0.08, 0]); }
    const um = group(root, [6, 0, 3.4]); cyl(um, 0.03, 0.03, 3, '#d4a017', [0, 1.5, 0], 6); mesh(new THREE.ConeGeometry(0.9, 0.5, 14, 1, true), M('#f4f1ea', { side: THREE.DoubleSide }), um, [0, 3, 0]);
    for (const [x, z] of [[-8, -6], [-9, 6], [12, -10], [12, 12]]) palm(root, x, z, 1.1); people(root, [[6, -4, -1.2], [-4, 2, 1.7]], dyn, null);
  } else if (kind === 'pasarterapung') {
    box(root, 6, 0.3, 40, M('#8b6a4a', { map: tex(64, 64, (c, w, h) => { c.fillStyle = '#8b6a4a'; c.fillRect(0, 0, w, h); c.fillStyle = '#6b4a32'; for (let i = 0; i < w; i += 8) c.fillRect(i, 0, 1, h); }, 1, 6) }), [-1, -0.15, 0]);
    for (let i = 0; i < 10; i++) for (const x of [-3.8, 1.8]) cyl(root, 0.1, 0.1, 1.6, '#5a3c28', [x, -0.7, -18 + i * 4], 6);
    water(root, '#8a6f4a', [30, 0], [80, 200], dyn, -0.6); water(root, '#8a6f4a', [-34, 0], [60, 200], dyn, -0.6);
    const goods = ['#e94b3c', '#f2c94c', '#7fb35a', '#f08a3c', '#8a4f7d'];
    for (let i = 0; i < 7; i++) { const z0 = -10 + i * 3.4, x0 = 4 + (i % 3) * 3; const b = boatShape(root, 3.6, '#6b4a32', [x0, -0.6, z0], 0.3 + i * 0.2); for (let k = 0; k < 10; k++) ball(b, 0.12, goods[(i + k) % 5], [-1 + (k % 5) * 0.45, 0.5, -0.2 + Math.floor(k / 5) * 0.4]); const P = buildPed(b, ['#e9b44c', '#3a8fd1', '#e8577a'][i % 3], '#2d2d33', '#c98e6a', '#1a1410', 0.9); animPed(P, 1.2, 0, Math.PI / 2, 0, 0); cone(b, 0.45, 0.2, '#d9c49a', [1.2, 1.75, 0], 14); dyn.push((t) => { b.position.y = -0.6 + Math.sin(t * 1.2 + i) * 0.05; b.position.z = z0 + Math.sin(t * 0.15 + i) * 1.5; b.rotation.z = Math.sin(t + i) * 0.03; }); }
    for (let i = 0; i < 6; i++) { const h = group(root, [-12 - (i % 2) * 2, -0.6, -15 + i * 6]); for (const [a, c] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) cyl(h, 0.1, 0.1, 2, '#5a3c28', [a, 0.4, c], 6); box(h, 4, 2.4, 4, ['#e9d8a6', '#b9d6c2', '#f2c7a6'][i % 3], [0, 2.6, 0]); mesh(new THREE.ConeGeometry(3.3, 1.6, 4), M('#8b2a1a'), h, [0, 4.6, 0], [0, Math.PI / 4, 0]); }
    sign(root, 'PASAR TERAPUNG', [-3.6, 2.2, -4], 1.57, '#5a3c28', '#f2d9a6', 3.5);
  } else if (kind === 'toraja') {
    ground(root, noise('#7fb35a', ['#6da34b', '#8cc066'], 2400, 12), '#ffffff', 30);
    const tong = (x, z, s, rice) => { const g = group(root, [x, 0, z]); g.rotation.y = -Math.PI / 2; g.scale.setScalar(s); for (let i = 0; i < 3; i++) for (const zz of [-1.4, 1.4]) cyl(g, 0.2, 0.2, 2, '#3a2a20', [-2 + i * 2, 1, zz], 8); box(g, 6, rice ? 1.5 : 3, 3.2, '#5a2a1a', [0, rice ? 2.8 : 3.5, 0]); for (let i = 0; i < 6; i++) box(g, 0.7, 0.7, 0.05, ['#c0392b', '#f2c94c', '#1b1b1e', '#f4f1ea'][i % 4], [-2.4 + i * 0.95, rice ? 2.8 : 3.6, 1.62]); const roof = new THREE.Shape(); roof.moveTo(-6, 1.6); roof.quadraticCurveTo(0, -0.6, 6, 1.6); roof.lineTo(5.4, 2.2); roof.quadraticCurveTo(0, 0.4, -5.4, 2.2); roof.closePath(); const rg = new THREE.ExtrudeGeometry(roof, { depth: 4.2, bevelEnabled: false }); mesh(rg, M('#3a3d42', { roughness: 1 }), g, [0, rice ? 3.0 : 4.6, -2.1]); if (!rice) cyl(g, 0.18, 0.18, 4, '#3a2a20', [3.4, 3.2, 0], 8); };
    tong(14, 2, 1.3, false); tong(14, -10, 1.1, false); tong(6, -10, 0.8, true); tong(22, 12, 1.1, false);
    for (let i = 0; i < 6; i++) { const g = group(root, [8 + i * 1.2, 2.3, -6.3]); cone(g, 0.18, 0.5, '#e9e5dc', [0, 0, 0], 6, [0, 0, Math.PI / 2]); }
    hills(root, ['#4f7a52', '#5f8a5a', '#3f6a46'], 70, 14, 34, 12); for (const [x, z] of [[-6, -6], [-8, 5], [4, 9]]) tree(root, x, z, 1.3, '#3f7a3a'); people(root, [[5, -3, 0.2], [-4, 4, 2]], dyn, null);
  } else if (kind === 'komodo') {
    ground(root, noise('#c9b27a', ['#b8a06a', '#d4be88', '#9a8a5a'], 3000, 13), '#ffffff', 30);
    water(root, '#2f9fc0', [0, 70], [200, 100], dyn, -0.2); hills(root, ['#b8a06a', '#9aa064', '#a8a070'], 55, 10, 22, 13, -3);
    const kom = (x, z, yaw, ph) => { const g = group(root, [x, 0, z]); g.rotation.y = yaw; const c = M('#5f5a46', { roughness: 0.9 }); ball(g, 0.35, c, [0, 0.35, 0], [1, 0.7, 2.6]); const head = group(g, [0, 0.4, 1.1]); ball(head, 0.2, c, [0, 0, 0.1], [1, 0.75, 1.8]); const tongue = box(head, 0.03, 0.01, 0.25, '#e9b44c', [0, -0.05, 0.5]); const tail = group(g, [0, 0.3, -0.9]); box(tail, 0.18, 0.15, 1.6, c, [0, 0, -0.75], [0, 0, 0], { round: true }); for (const [a, b] of [[-0.3, 0.5], [0.3, 0.5], [-0.3, -0.5], [0.3, -0.5]]) box(g, 0.1, 0.3, 0.12, c, [a, 0.15, b]); dyn.push((t) => { tail.rotation.y = Math.sin(t * 1.2 + ph) * 0.35; head.rotation.y = Math.sin(t * 0.7 + ph) * 0.3; tongue.visible = Math.sin(t * 5 + ph) > 0.4; g.position.x = x + Math.sin(t * 0.08 + ph) * 1.2; }); };
    kom(5, 3.2, -1.9, 0); kom(10, 4, -2.2, 2); kom(-7, -6, 0.8, 4);
    for (const [x, z] of [[-6, 4], [8, -9], [12, 8]]) { const g = group(root, [x, 0, z]); cyl(g, 0.15, 0.2, 2.5, '#6b4a32', [0, 1.25, 0], 8); ball(g, 1.2, '#7a8a4a', [0, 3, 0], [1.4, 0.5, 1.4]); }
    const rangers = group(root, [2, 0, -7]); people(rangers, [[0, 0, 0.5]], dyn, null);
    sign(root, 'TAMAN NASIONAL KOMODO', [-5, 1.8, -3], 0.8, '#2f5d3a', '#ffffff', 5);
  } else if (kind === 'rajaampat') {
    box(root, 4, 0.3, 26, M('#a97c52', { map: tex(64, 64, (c, w, h) => { c.fillStyle = '#a97c52'; c.fillRect(0, 0, w, h); c.fillStyle = '#8b6a4a'; for (let i = 0; i < h; i += 6) c.fillRect(0, i, w, 1); }, 1, 8) }), [0, -0.15, 2]);
    for (let i = 0; i < 9; i++) for (const x of [-1.9, 1.9]) cyl(root, 0.08, 0.08, 2, '#6b4a32', [x, -0.9, -10 + i * 3], 6);
    const sea = water(root, '#2ec4c4', [0, 0], [240, 240], dyn, -0.8); const deep = mesh(new THREE.PlaneGeometry(240, 240), M('#1f8fb0'), root, [0, -2.5, 0], [-Math.PI / 2, 0, 0]); deep.castShadow = false; sea.material.transparent = true; sea.material.opacity = 0.8;
    const r = rng(29); for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2 + r() * 0.2, R = 18 + r() * 30, s = 2 + r() * 4; const g = group(root, [Math.cos(a) * R, -0.8, Math.sin(a) * R]); cyl(g, s * 0.6, s * 0.4, s * 1.2, '#8a8a7a', [0, s * 0.5, 0], 10); ball(g, s, '#3f8a45', [0, s * 1.3, 0], [1, 0.75, 1]); }
    const hut = group(root, [0, 0, 13]); box(hut, 3.4, 0.2, 3.4, '#a97c52', [0, 0, 0]); for (const [a, b] of [[-1.5, -1.5], [1.5, -1.5], [-1.5, 1.5], [1.5, 1.5]]) cyl(hut, 0.08, 0.08, 2.4, '#6b4a32', [a, 1.2, b], 6); mesh(new THREE.ConeGeometry(2.8, 1.6, 4), M('#c9a24a'), hut, [0, 3.2, 0], [0, Math.PI / 4, 0]);
    const boat = boatShape(root, 4.5, '#f4f1ea', [4, -0.7, 4], 0.1); box(boat, 0.1, 0.2, 0.9, '#2f5d82', [0, 0.45, 0]); dyn.push((t) => { boat.position.y = -0.7 + Math.sin(t * 1.3) * 0.06; boat.rotation.z = Math.sin(t) * 0.04; });
    sign(root, 'RAJA AMPAT', [-1.9, 1.3, -4], 1.57, '#2f5d82', '#ffffff', 2.6);
  } else if (kind === 'telukbayur') {
    // Teluk Bayur port: concrete quay, container stacks, a gantry crane, a cargo ship, green hills behind
    ground(root, paving('#b9b4a8', '#a8a397'), '#ffffff', 30);
    water(root, '#2f6f96', [40, 0], [60, 200], dyn, -0.6);
    box(root, 1.2, 1.2, 200, '#8a857b', [9.6, -0.1, 0]);
    const cols = ['#c0392b', '#2f6fb8', '#2f8f4e', '#e9b44c', '#7a3fa0', '#d96b2b'];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 2; k++) box(root, 2.4, 2.4, 6, cols[(i * 3 + j + k) % 6], [-14 + j * 2.6, 1.2 + k * 2.45, -34 + i * 6.4], [0, 0, 0], { round: true });
    const cr = group(root, [7, 0, 8]); for (const [x, z] of [[-2.5, -3], [2.5, -3], [-2.5, 3], [2.5, 3]]) box(cr, 0.6, 16, 0.6, '#d96b2b', [x, 8, z]); box(cr, 6, 1, 7, '#d96b2b', [0, 16, 0]); box(cr, 34, 0.9, 1.2, '#d96b2b', [12, 16.6, 0]); box(cr, 1.2, 1.4, 2, '#e9e9ec', [6, 15.5, 0]);
    const ship = group(root, [24, -0.5, 4]); box(ship, 9, 4, 46, '#1f3a5a', [0, 2, 0], [0, 0, 0], { round: true }); box(ship, 9.1, 0.8, 46.1, '#c0392b', [0, 0.3, 0]); box(ship, 7, 6, 7, '#f4f4f2', [0, 7, -17]); box(ship, 7.2, 0.8, 7.2, '#2a2a2e', [0, 10.4, -17]); cyl(ship, 0.8, 0.8, 4, '#e9b44c', [0, 12.5, -17]);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) box(ship, 2.4, 2.4, 6, cols[(i + j) % 6], [-1.3 + j * 2.6, 5.2, -6 + i * 6.4]);
    dyn.push((t) => { ship.position.y = -0.5 + Math.sin(t * 0.6) * 0.08; });
    hills(root, ['#3f7a3a', '#4f8a43', '#5f9a4a'], 70, 12, 30, 41);
    people(root, [[-6, -3, 0.5], [3, 6, -1.2]], dyn, [0, -9, 10]); sign(root, 'PELABUHAN TELUK BAYUR', [-6, 2.2, -4], 0.6, '#1e3a5a', '#ffffff', 5);
  } else if (kind === 'adityawarman') {
    // museum in a big Minang rumah gadang with rice barns (rangkiang) on a lawn
    ground(root, noise('#7fb35a', ['#6da34b', '#8cc066'], 2400, 42), '#ffffff', 30); const path = mesh(new THREE.PlaneGeometry(16, 2.4), M('#d9c7a5'), root, [8, 0.01, 0], [-Math.PI / 2, 0, 0]); path.castShadow = false;
    const rg = group(root, [20, 0, 1]); rg.rotation.y = -Math.PI / 2; box(rg, 18, 4, 7, '#7a3a1a', [0, 3.8, 0]); for (let i = 0; i < 8; i++) for (const z of [-3, 3]) cyl(rg, 0.22, 0.22, 1.8, '#5a3c28', [-8 + i * 2.3, 0.9, z], 8);
    const carv = tex(128, 64, (c, w, h) => { c.fillStyle = '#7a3a1a'; c.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { c.fillStyle = ['#f2c94c', '#c0392b', '#2f6a3a'][i % 3]; c.beginPath(); c.arc(8 + i * 16, 32, 6, 0, 7); c.fill(); } }, 8, 1); mesh(new THREE.PlaneGeometry(17.8, 3.6), M('#ffffff', { map: carv }), rg, [0, 3.8, 3.52]);
    gonjong(rg, 20, 8, 5, '#2b2b2b', [0, 7.2, 0]);
    for (const x of [6, 10]) { const rk = group(root, [x, 0, -7]); for (const [a, b] of [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]]) cyl(rk, 0.12, 0.12, 1.4, '#5a3c28', [a, 0.7, b], 6); box(rk, 2.2, 1.8, 2.2, '#8b4a2a', [0, 2.3, 0]); gonjong(rk, 2.8, 2.6, 2.2, '#2b2b2b', [0, 3.6, 0]); }
    for (let i = 0; i < 5; i++) tree(root, -6 + i * 4, 10, 1.2); lamp(2, -3); lamp(2, 4); people(root, [[6, 3, -1.4], [9, -3, -1], [-4, 3, 2]], dyn, [0, -6, 8]);
    sign(root, 'MUSEUM ADITYAWARMAN', [-3, 1.8, -3], 0.8, '#7a3a1a', '#f2d9a6', 4.2);
  } else if (kind === 'tugugempa') {
    // earthquake memorial monument in a city park
    ground(root, paving('#d8d2c4', '#c4bdae'), '#ffffff', 40);
    const m = group(root, [16, 0, 2]); box(m, 8, 0.6, 8, '#9a958c', [0, 0.3, 0]); box(m, 5, 0.6, 5, '#b9b4a8', [0, 0.9, 0]); box(m, 1.6, 13, 1.6, '#f4f1ea', [0, 7.5, 0]); cone(m, 1.2, 2.4, '#c9a24a', [0, 15.2, 0], 4, [0, Math.PI / 4, 0]);
    const pl = tex(256, 128, (c, w, h) => { c.fillStyle = '#2a2a2e'; c.fillRect(0, 0, w, h); c.fillStyle = '#f2d9a6'; c.font = 'bold 26px serif'; c.textAlign = 'center'; c.fillText('TUGU PERINGATAN', w / 2, 50); c.fillText('GEMPA 30.09.2009', w / 2, 92); }); mesh(new THREE.PlaneGeometry(2.6, 1.3), M('#ffffff', { map: pl }), m, [0, 2.2, 2.52], [0, 0, 0]);
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ball(root, 0.45, ['#e8577a', '#f2c94c', '#ffffff'][i % 3], [16 + Math.cos(a) * 6.5, 0.3, 2 + Math.sin(a) * 6.5], [1.5, 0.6, 1.5]); }
    for (const [x, z] of [[4, -8], [8, 10], [24, -9], [26, 11], [-6, 6]]) tree(root, x, z, 1.3); lamp(-3, -3); lamp(5, 5); people(root, [[6, -3, 0.5], [10, 5, -2], [-5, 3, 2]], dyn, [0, -6, 9]);
    sign(root, 'KOTA PADANG', [-6, 1.8, -2], 0.9, '#1e3a5a', '#ffffff');
  } else if (kind === 'klenteng') {
    // red Chinese temple in the old Chinatown (Kampung Pondok): curved roofs, lanterns, incense urn, guardian lions
    ground(root, paving('#cfc6b4', '#bdb39f'), '#ffffff', 30);
    const k = group(root, [16, 0, 2]); k.rotation.y = -Math.PI / 2; box(k, 14, 0.6, 9, '#9a958c', [0, 0.3, 0]); box(k, 12, 5, 7, '#b8281e', [0, 3.1, 0]);
    for (let i = 0; i < 6; i++) cyl(k, 0.25, 0.25, 5, '#d4352a', [-5 + i * 2, 3.1, 3.8], 12);
    const roof = (y, w, d) => { box(k, w, 0.5, d, '#2f6a3a', [0, y, 0]); for (const sx of [-1, 1]) { const tip = cone(k, 0.4, 1.4, '#2f6a3a', [sx * (w / 2 + 0.2), y + 0.5, 0], 6, [0, 0, -sx * 1.1]); } box(k, w * 0.7, 0.25, 0.3, '#e9b44c', [0, y + 0.4, 0]); };
    roof(5.9, 15, 9); box(k, 9, 1.6, 5, '#b8281e', [0, 7.0, 0]); roof(8.1, 11, 6);
    mesh(new THREE.PlaneGeometry(3.2, 0.9), M('#ffffff', { map: label('KLENTENG', '#1b1b1e', '#f2c94c') }), k, [0, 4.9, 3.56]);
    const lan = []; for (let i = 0; i < 7; i++) { const l = ball(k, 0.32, M('#e3262e', { emissive: '#ff3a2a', emissiveIntensity: night ? 1.2 : 0.25 }), [-6 + i * 2, 5.2, 4.4], [1, 1.25, 1]); lan.push(l); }
    dyn.push((t) => lan.forEach((l, i) => { l.rotation.z = Math.sin(t * 1.5 + i) * 0.08; }));
    const urn = group(root, [9, 0, 2]); cyl(urn, 0.7, 0.5, 0.9, '#7a5a2a', [0, 0.45, 0], 16); const smoke = []; for (let i = 0; i < 6; i++) smoke.push(ball(urn, 0.18, M('#dddddd', { transparent: true, opacity: 0.4 }), [0, 1, 0])); dyn.push((t) => smoke.forEach((s, i) => { const u = (t * 0.25 + i / 6) % 1; s.position.set(Math.sin(t + i) * 0.2, 1 + u * 2.5, 0); s.scale.setScalar(1 + u * 2); s.material.opacity = 0.4 * (1 - u); }));
    for (const z of [-2.6, 6.6]) { const lion = group(root, [11.5, 0, z]); box(lion, 0.9, 0.8, 0.9, '#9a958c', [0, 0.4, 0]); ball(lion, 0.45, '#8a857b', [0, 1.2, 0], [1, 1.1, 1]); ball(lion, 0.32, '#8a857b', [0.3, 1.8, 0]); }
    people(root, [[6, -3, 0.5], [-4, 3, 2]], dyn, [0, -7, 9]); lamp(-3, -3);
  } else if (kind === 'gor') {
    // sports hall complex: stadium stands, running track, floodlights
    ground(root, paving('#cfc8b8', '#bcb4a2'), '#ffffff', 30);
    const st = group(root, [22, 0, 2]); for (let i = 0; i < 6; i++) box(st, 3, 1 + i * 1.6, 40, ['#2f6fb8', '#e9e9ec'][i % 2], [-i * 2.2 + 6, (1 + i * 1.6) / 2, 0]);
    box(st, 14, 0.4, 42, '#e9e9ec', [-3, 11, 0]); for (const z of [-20, 0, 20]) box(st, 0.4, 11, 0.4, '#9aa0a8', [-9.5, 5.5, z]);
    const track = mesh(new THREE.RingGeometry(8, 11, 48), M('#b5482a', { roughness: 1 }), root, [30, 0.02, 2], [-Math.PI / 2, 0, 0], [1.6, 1, 1]); track.castShadow = false;
    for (const z of [-24, 26]) { const fl = group(root, [14, 0, z]); cyl(fl, 0.3, 0.4, 20, '#9aa0a8', [0, 10, 0], 8); box(fl, 3, 2, 0.4, '#e9e9ec', [0, 20, 0]); }
    sign(root, 'GELANGGANG OLAHRAGA', [-4, 2, -3], 0.8, '#2f6fb8', '#ffffff', 4.6);
    for (const [x, z] of [[-8, -8], [-10, 6], [4, 10]]) tree(root, x, z, 1.3); people(root, [[6, -3, 0.5], [8, 4, -2], [-5, 3, 2]], dyn, [2, -8, 10]);
  } else if (kind === 'imambonjol') {
    // city park with a statue of a national hero on horseback, fountain and lawns
    ground(root, noise('#7fb35a', ['#6da34b', '#8cc066'], 2400, 43), '#ffffff', 30); const plaza = mesh(new THREE.CircleGeometry(9, 40), M('#d8d2c4'), root, [16, 0.01, 2], [-Math.PI / 2, 0, 0]); plaza.castShadow = false;
    const p = group(root, [16, 0, 2]); box(p, 4, 3.5, 4, '#9a958c', [0, 1.75, 0]); box(p, 4.6, 0.4, 4.6, '#8a857b', [0, 3.7, 0]);
    const bronze = M('#5a4a2a', { metalness: 0.6, roughness: 0.45 }); const h = group(p, [0, 3.9, 0]);
    mesh(new THREE.CapsuleGeometry(0.55, 1.6, 6, 12), bronze, h, [0, 1.7, 0], [Math.PI / 2, 0, 0]); const nk = group(h, [0, 2.1, 1.1]); nk.rotation.x = -0.8; mesh(new THREE.CapsuleGeometry(0.28, 0.9, 6, 10), bronze, nk, [0, 0.5, 0]); mesh(new THREE.CapsuleGeometry(0.22, 0.6, 6, 10), bronze, nk, [0, 1.0, 0.3], [1.3, 0, 0]);
    for (const [lx, lz, r] of [[-0.3, 0.8, -0.5], [0.3, 0.8, 0.2], [-0.3, -0.8, 0], [0.3, -0.8, 0.1]]) { const L = group(h, [lx, 1.5, lz]); L.rotation.x = r; mesh(new THREE.CylinderGeometry(0.11, 0.09, 1.5, 8), bronze, L, [0, -0.75, 0]); }
    const rider = group(h, [0, 2.4, -0.1]); mesh(new THREE.CapsuleGeometry(0.28, 0.7, 6, 10), bronze, rider, [0, 0.4, 0]); ball(rider, 0.22, bronze, [0, 1.05, 0]); cone(rider, 0.3, 0.3, bronze, [0, 1.3, 0], 10); const arm = group(rider, [0.3, 0.7, 0]); arm.rotation.z = -2.3; mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.8, 6), bronze, arm, [0, 0.4, 0]);
    const f = group(root, [4, 0, -6]); cyl(f, 2, 2.1, 0.5, '#c9c2b4', [0, 0.25, 0], 32); cyl(f, 1.8, 1.8, 0.02, M('#5aa6c9', { roughness: 0.1 }), [0, 0.48, 0], 32); cyl(f, 0.2, 0.3, 1.6, '#c9c2b4', [0, 1.1, 0], 12);
    for (const [x, z] of [[2, 10], [8, -12], [26, -10], [28, 12], [-6, 7], [-8, -8]]) tree(root, x, z, 1.3); lamp(-3, -3); lamp(5, 5); people(root, [[6, -3, 0.5], [9, 6, -2], [-5, 3, 2]], dyn, [0, -6, 9]);
    sign(root, 'TAMAN IMAM BONJOL', [-6, 1.8, -2], 0.9, '#2f6a3a', '#ffffff', 3.6);
  } else if (kind === 'haltetranspadang') {
    // Trans Padang bus stop: raised platform with glass shelter, route map, passengers; buses arrive, open doors and leave
    ground(root, paving('#cfc8b8', '#bcb4a2'), '#ffffff', 30); const road = mesh(new THREE.PlaneGeometry(200, 8), M('#3d3f44'), root, [0, 0.01, 6.5], [-Math.PI / 2, 0, 0]); road.castShadow = false;
    for (let i = 0; i < 20; i++) box(root, 2, 0.02, 0.15, '#f4f4f2', [-40 + i * 4.2, 0.02, 6.5]);
    const hs = group(root, [11, 0, 1.5]); box(hs, 12, 0.9, 3.4, '#9a958c', [0, 0.45, 0]); box(hs, 12, 0.08, 3.6, '#e9b44c', [0, 0.92, 1.72]);
    for (const x of [-5.6, 0, 5.6]) box(hs, 0.2, 3, 0.2, '#9aa0a8', [x, 2.4, -1.4]); box(hs, 12.4, 0.25, 3.8, '#2f6fb8', [0, 3.95, 0]); box(hs, 11.2, 2.4, 0.05, M('#cfe8f5', { transparent: true, opacity: 0.4, roughness: 0.05 }), [0, 2.2, -1.5]);
    mesh(new THREE.PlaneGeometry(5, 0.6), M('#ffffff', { map: label('HALTE TRANS PADANG', '#2f6fb8', '#ffffff', 512) }), hs, [0, 4.3, 1.92]);
    const rm = tex(256, 128, (c, w, h) => { c.fillStyle = '#f4f4f2'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2f6fb8'; c.lineWidth = 6; c.beginPath(); c.moveTo(20, 90); c.lineTo(90, 40); c.lineTo(170, 70); c.lineTo(236, 30); c.stroke(); c.fillStyle = '#c0392b'; for (const [x, y] of [[20, 90], [90, 40], [170, 70], [236, 30]]) { c.beginPath(); c.arc(x, y, 8, 0, 7); c.fill(); } c.fillStyle = '#1b1b1e'; c.font = 'bold 18px sans-serif'; c.fillText('PETA RUTE', 80, 120); });
    mesh(new THREE.PlaneGeometry(1.6, 0.8), M('#ffffff', { map: rm }), hs, [-3.5, 2.2, -1.46]);
    for (let i = 0; i < 4; i++) box(hs, 1.4, 0.08, 0.45, '#5a5d62', [2 + i * 1.5 - 3, 1.4, -1.1]);
    const busG = group(root, [0, 0, 0]); const busP = { x: 0 }; PROPS.transpadang(busG, 0, 0, 0, dyn);
    dyn.push((t) => { const u = t % 26; const x = u < 6 ? -60 + u * 10.5 : u < 14 ? 6 : 6 + (u - 14) * (u - 14) * 0.8; busG.position.set(x, 0, 5.2); });
    people(root, [[9, -0.2, 2.6], [13, 0.4, 3], [15, -0.5, 2.2]], dyn, null); for (const x of [-6, 24]) tree(root, x, -4, 1.3);
  } else if (kind === 'danaukembar') {
    // Alahan Panjang: the twin lakes (Danau Diatas & Danau Dibawah) seen from a hilltop viewing deck, Gunung Talang behind
    const top = cyl(root, 11, 14, 6, M('#5f8f45', { map: noise('#5f8f45', ['#4f7f3a', '#6fa050', '#7a6a3c'], 2400, 44), roughness: 1 }), [-3, -3, 0], 40);
    const deck = group(root, [0, 0, 0]); box(deck, 7, 0.25, 6, '#8b5a3c', [3, 0.12, 0]); for (let i = 0; i < 12; i++) box(deck, 0.08, 1.0, 0.08, '#6b4a32', [6.4, 0.6, -2.8 + i * 0.5]); box(deck, 0.1, 0.08, 6, '#6b4a32', [6.4, 1.1, 0]);
    const drop = mesh(new THREE.PlaneGeometry(300, 300), M('#4f7f3a', { roughness: 1 }), root, [0, -6, 0], [-Math.PI / 2, 0, 0]); drop.castShadow = false;
    const lake = (x, z, sx, sz) => { const m = mesh(new THREE.CircleGeometry(1, 48), M(night ? '#1c3156' : '#3f86a8', { roughness: 0.15, metalness: 0.2 }), root, [x, -5.9, z], [-Math.PI / 2, 0, 0], [sx, sz, 1]); m.castShadow = false; };
    lake(40, -10, 13, 8); lake(46, 12, 11, 9);
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; const r = 30 + (i % 3) * 5; if (Math.cos(a) < -0.2) continue; cone(root, 10 + (i % 4) * 3, 16 + (i % 3) * 7, ['#3f6a3a', '#4f7a42', '#2f5a34'][i % 3], [44 + Math.cos(a) * r, 0, Math.sin(a) * r], 7); }
    const talang = group(root, [110, -6, -50]); cone(talang, 36, 50, '#4a5a44', [0, 25, 0], 24); cyl(talang, 5, 8, 3, '#6a6a5a', [0, 50, 0], 16);
    const smk = []; for (let i = 0; i < 6; i++) smk.push(ball(talang, 3, M('#eeeeee', { transparent: true, opacity: 0.5 }), [0, 52, 0])); dyn.push((t) => smk.forEach((s, i) => { const u = (t * 0.05 + i / 6) % 1; s.position.set(u * 8, 52 + u * 18, 0); s.scale.setScalar(1 + u * 2.5); s.material.opacity = 0.5 * (1 - u); }));
    const mist = []; for (let i = 0; i < 8; i++) mist.push(ball(root, 5, M('#ffffff', { transparent: true, opacity: 0.16 }), [30 + i * 6, -2, -16 + i * 5], [2, 0.5, 1.2])); dyn.push((t) => mist.forEach((m, i) => { m.position.x = 30 + ((i * 7 + t * 0.8) % 50); }));
    for (const [x, z] of [[-6, -5], [-8, 4], [-3, 8]]) tree(root, x, z, 1.2, '#3f7a3a'); people(root, [[-5, -3, 1.4], [-6, 2, 2]], dyn, null);
    sign(root, 'PANORAMA DANAU KEMBAR', [-3, 1.8, -3], 0.8, '#2f6a3a', '#ffffff', 4.2);
  } else if (kind === 'danaudiatas') {
    // lakeside at Danau Diatas: wooden jetty, swan pedal boats, fishing boats, onion fields on the slopes, morning mist
    ground(root, noise('#6f9a4a', ['#5f8a40', '#7aa655', '#8a7a4c'], 2400, 45), '#ffffff', 30);
    water(root, night ? '#1c3156' : '#4f8fae', [60, 0], [100, 200], dyn, -0.3);
    const jet = group(root, [9, 0, 2]); box(jet, 16, 0.25, 2.4, '#8b5a3c', [8, 0.3, 0]); for (let i = 0; i < 8; i++) for (const z of [-1.1, 1.1]) cyl(jet, 0.1, 0.1, 1.4, '#5a3c28', [i * 2.2, -0.3, z], 6);
    const swan = (x, z, c) => { const g = group(root, [x, -0.25, z]); box(g, 1.6, 0.5, 2.2, c, [0, 0.25, 0], [0, 0, 0], { round: true }); const nk = mesh(new THREE.TorusGeometry(0.4, 0.12, 8, 14, Math.PI), M(c), g, [0, 0.8, 0.9], [0, Math.PI / 2, 0]); ball(g, 0.18, '#f2a03a', [0, 0.95, 1.3]); mesh(new THREE.BoxGeometry(1.4, 0.06, 1.2), M('#e9e9ec'), g, [0, 1.1, -0.2]); dyn.push((t) => { g.position.y = -0.25 + Math.sin(t * 1.2 + x) * 0.05; g.rotation.y = Math.sin(t * 0.2 + z) * 0.3; }); };
    swan(20, -5, '#f4f4f2'); swan(26, 6, '#f2c94c'); swan(30, -2, '#e8577a');
    for (let i = 0; i < 2; i++) { const b = boatShape(root, 4, ['#3a8fd1', '#c0392b'][i], [36 + i * 6, -0.3, 10 - i * 14], 0.4); dyn.push((t) => { b.position.y = -0.3 + Math.sin(t + i) * 0.05; }); }
    for (let r = 0; r < 10; r++) { const m = mesh(new THREE.PlaneGeometry(30, 0.8), M(r % 2 ? '#5f8f3a' : '#7a6a42', { roughness: 1 }), root, [-20, 0.02 + r * 0.6, -8 - r * 1.6], [-Math.PI / 2 + 0.35, 0, 0]); m.castShadow = false; for (let k = 0; k < 14; k++) if (r % 2) ball(root, 0.15, '#4f8a3a', [-34 + k * 2, 0.2 + r * 0.6, -8 - r * 1.6], [1, 1.4, 1]); }
    const talang = group(root, [60, -2, -90]); cone(talang, 40, 55, '#4a5a44', [0, 27, 0], 24);
    hills(root, ['#3f6a3a', '#4f7a42'], 90, 12, 30, 45); people(root, [[6, -3, 0.5], [14, 1.2, -1.2]], dyn, null);
    sign(root, 'DANAU DIATAS', [-3, 1.8, -3], 0.8, '#2f5d82', '#ffffff', 3);
  } else if (kind === 'ladangbawang') {
    // Alahan Panjang highland farms: terraced rows of onions, cabbages and potatoes, a farm hut, farmers, Gunung Talang
    ground(root, noise('#7a6a42', ['#6a5a38', '#8a7a4c'], 2400, 46), '#ffffff', 30);
    for (let r = 0; r < 14; r++) { const z = -4 - r * 1.8, y = Math.max(0, (r - 2) * 0.45); box(root, 60, 0.3, 1.2, '#6a5a38', [10, y + 0.15, z]); const crop = r % 3; for (let k = 0; k < 40; k++) { const x = -18 + k * 1.4; if (crop === 0) cone(root, 0.06, 0.5, '#5f9a3a', [x, y + 0.55, z], 5); else if (crop === 1) ball(root, 0.32, '#8fc06a', [x, y + 0.45, z], [1, 0.75, 1]); else ball(root, 0.22, '#4f8a3a', [x, y + 0.42, z], [1.2, 0.7, 1.2]); } }
    const hut = group(root, [16, 0, 6]); for (const [a, b] of [[-1.4, -1], [1.4, -1], [-1.4, 1], [1.4, 1]]) cyl(hut, 0.1, 0.1, 2.2, '#5a3c28', [a, 1.1, b], 6); cone(hut, 2.6, 1.4, '#8a6a3a', [0, 2.9, 0], 4, [0, Math.PI / 4, 0]); box(hut, 3, 0.15, 2.2, '#8b5a3c', [0, 0.6, 0]);
    for (let i = 0; i < 4; i++) { const k = group(root, [14 + i * 0.7, 0, 3.2]); cyl(k, 0.3, 0.22, 0.4, '#a0703c', [0, 0.2, 0], 10); ball(k, 0.25, '#c0392b', [0, 0.45, 0]); }
    const talang = group(root, [20, -2, -80]); cone(talang, 36, 50, '#4a5a44', [0, 25, 0], 24); cyl(talang, 5, 7, 2, '#6a6a5a', [0, 50, 0], 16);
    hills(root, ['#3f6a3a', '#4f7a42', '#5f8a4a'], 80, 12, 26, 46); people(root, [[4, -6, 0.2], [8, -8, -0.4], [12, -5, 0.6]], dyn, null);
    sign(root, 'ALAHAN PANJANG', [-4, 1.8, -2], 0.8, '#2f6a3a', '#ffffff', 3.4);
  } else if (kind === 'kebunteh') {
    // tea plantation: rounded tea bushes in curving rows on the slopes, pickers with baskets, mist, mountains
    ground(root, noise('#5f8f45', ['#4f7f3a', '#6fa050'], 2400, 47), '#ffffff', 30);
    const tea = M('#3f8a3a', { roughness: 0.9 });
    for (let r = 0; r < 16; r++) { const z0 = -3 - r * 1.6, y = r * 0.35; for (let k = 0; k < 36; k++) { const x = -24 + k * 1.4, z = z0 + Math.sin(k * 0.25 + r * 0.4) * 0.6; ball(root, 0.62, tea, [x, y + 0.45, z], [1.1, 0.75, 0.9]); } }
    for (let r = 0; r < 6; r++) for (let k = 0; k < 14; k++) ball(root, 0.62, tea, [8 + k * 1.4, 0.45, 4 + r * 1.6], [1.1, 0.75, 0.9]);
    const path = mesh(new THREE.PlaneGeometry(2, 60), M('#a08a5a', { roughness: 1 }), root, [3, 0.01, 0], [-Math.PI / 2, 0, 0]); path.castShadow = false;
    const pickers = [[6, -4.5], [10, -7.8], [-6, -6.2]]; pickers.forEach(([x, z]) => { const P = group(root, [x, Math.max(0, (-z - 3) / 1.6) * 0.35, z]); cyl(P, 0.2, 0.25, 1.0, '#c0392b', [0, 0.9, 0], 8); ball(P, 0.15, '#c98e6a', [0, 1.55, 0]); cone(P, 0.35, 0.25, '#d8b56a', [0, 1.75, 0], 12); cyl(P, 0.22, 0.16, 0.35, '#a0703c', [0, 1.1, -0.28], 10); });
    const mist = []; for (let i = 0; i < 8; i++) mist.push(ball(root, 5, M('#ffffff', { transparent: true, opacity: 0.15 }), [-20 + i * 6, 6, -30], [2, 0.5, 1])); dyn.push((t) => mist.forEach((m, i) => { m.position.x = -30 + ((i * 8 + t * 0.6) % 60); }));
    hills(root, ['#3f6a3a', '#4f7a42', '#2f5a34'], 70, 14, 30, 47);
    sign(root, 'KEBUN TEH', [-4, 1.8, -2], 0.8, '#2f6a3a', '#ffffff', 2.6); people(root, [[-3, 3, 2]], dyn, null);
  } else if (kind === 'istiqlal') {
    // a great white mosque with a big dome and one tall minaret, wide plaza and courtyard
    ground(root, paving('#e4ded0', '#d2cbbb'), '#ffffff', 40);
    const g = group(root, [22, 0, 2]); const w = M('#f6f4ef', { roughness: 0.6 });
    box(g, 22, 10, 22, w, [0, 5, 0]); for (let i = 0; i < 9; i++) box(g, 1.2, 7, 0.4, M('#cfd6de', { roughness: 0.2, metalness: 0.4 }), [-9.5, 4, -8 + i * 2], [0, Math.PI / 2, 0]);
    mesh(new THREE.SphereGeometry(10, 36, 20, 0, Math.PI * 2, 0, Math.PI / 2), M('#c9ccd2', { roughness: 0.25, metalness: 0.6 }), g, [0, 10, 0]); cyl(g, 0.4, 0.4, 3, '#c9a24a', [0, 21, 0]);
    const mn = group(root, [8, 0, -14]); cyl(mn, 1.2, 1.4, 34, w, [0, 17, 0], 12); cyl(mn, 1.8, 1.8, 1.2, '#d8d2c4', [0, 26, 0], 12); mesh(new THREE.ConeGeometry(1.3, 5, 12), M('#c9ccd2', { metalness: 0.5, roughness: 0.3 }), mn, [0, 36.5, 0]);
    for (let i = 0; i < 6; i++) { cyl(root, 0.35, 0.35, 6, w, [4 + i * 3, 3, 13], 12); } box(root, 18, 0.6, 1.2, w, [11.5, 6.3, 13]);
    people(root, [[6, -3, 0.5], [9, 5, -2], [-4, 3, 2]], dyn, [0, -7, 9]); lamp(-3, -3); sign(root, 'MASJID ISTIQLAL', [-6, 1.8, -2], 0.9, '#2f6a3a', '#ffffff', 3.6);
  } else if (kind === 'bundaranhi') {
    // a roundabout with a fountain pool and a statue on a tall pillar, ringed by glass towers
    ground(root, paving('#cfc8b8', '#bcb4a2'), '#ffffff', 40); const ring = mesh(new THREE.RingGeometry(16, 26, 48), M('#3d3f44'), root, [20, 0.01, 2], [-Math.PI / 2, 0, 0]); ring.castShadow = false;
    const f = group(root, [20, 0, 2]); cyl(f, 14, 14.4, 0.8, '#d8d2c4', [0, 0.4, 0], 48); cyl(f, 13.5, 13.5, 0.05, M('#4fa6d0', { roughness: 0.1 }), [0, 0.8, 0], 48); cyl(f, 1.2, 1.5, 16, '#d8d2c4', [0, 8, 0], 16);
    const fig = group(f, [0, 16, 0]); for (const sx of [-1, 1]) { cyl(fig, 0.3, 0.25, 2.4, M('#5a4a2a', { metalness: 0.6, roughness: 0.4 }), [sx * 0.5, 1.2, 0], 8); const arm = cyl(fig, 0.15, 0.12, 1.8, M('#5a4a2a', { metalness: 0.6 }), [sx * 0.9, 2.9, 0], 8); arm.rotation.z = sx * -0.6; } ball(fig, 0.4, M('#5a4a2a', { metalness: 0.6 }), [0, 2.8, 0]);
    const jets = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; jets.push(mesh(new THREE.CylinderGeometry(0.08, 0.2, 3, 6), M('#e6f7ff', { transparent: true, opacity: 0.6 }), f, [Math.cos(a) * 9, 2.2, Math.sin(a) * 9])); } dyn.push((t) => jets.forEach((j, i) => { j.scale.y = 0.7 + Math.sin(t * 2 + i) * 0.3; }));
    for (let i = 0; i < 6; i++) glassTower(root, [-10 + i * 12, -34 - (i % 2) * 8], 8, 26 + (i % 3) * 10, ['#7fa8c9', '#9fbad0', '#6f9cc4'][i % 3], i);
    people(root, [[6, -3, 0.5], [-4, 3, 2]], dyn, [0, -7, 9]); lamp(-3, -3); lamp(4, 5); sign(root, 'JAKARTA', [-6, 1.8, -2], 0.9, '#c0392b', '#ffffff');
  } else if (kind === 'lawangsewu') {
    // a long colonial building with two towers, rows of arched doors and many windows
    ground(root, paving('#d8d2c4', '#c4bdae'), '#ffffff', 40);
    const g = group(root, [18, 0, 2]); g.rotation.y = -Math.PI / 2; const wl = M('#f3ece0', { roughness: 0.7 });
    box(g, 34, 10, 8, wl, [0, 5, 0]); box(g, 34.4, 0.6, 8.4, '#b5482a', [0, 10.3, 0]);
    for (let f = 0; f < 2; f++) for (let i = 0; i < 16; i++) { box(g, 1.2, 3, 0.1, '#5a3c28', [-15 + i * 2, 2 + f * 4.6, 4.05]); mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.1, 12, 1, false, 0, Math.PI), M('#5a3c28'), g, [-15 + i * 2, 3.5 + f * 4.6, 4.05], [Math.PI / 2, 0, Math.PI / 2]); }
    for (const sx of [-1, 1]) { box(g, 5, 16, 5, wl, [sx * 14, 8, 1]); mesh(new THREE.SphereGeometry(2.4, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), M('#4a3a2a'), g, [sx * 14, 16, 1]); }
    for (let i = 0; i < 4; i++) tree(root, -6 + i * 5, 10, 1.3); people(root, [[6, -3, 0.5], [-4, 3, 2]], dyn, [0, -7, 9]); sign(root, 'LAWANG SEWU', [-6, 1.8, -2], 0.9, '#5a3c28', '#f2d9a6');
  } else if (kind === 'tanahlot') {
    // a temple on a rock in the sea at sunset-like light, waves around it
    const sand = mesh(new THREE.PlaneGeometry(200, 34), M('#8a7a62', { map: noise('#8a7a62', ['#7a6a52', '#9a8a72'], 1600, 47), roughness: 1 }), root, [0, 0, -8], [-Math.PI / 2, 0, 0]); sand.castShadow = false;
    water(root, '#3a7fa0', [0, 50], [240, 90], dyn, -0.25);
    const rk = group(root, [16, 0, 16]); ball(rk, 6, '#5a5048', [0, 1, 0], [1.1, 1, 1]); ball(rk, 4.5, '#4f7a42', [0, 5.6, 0], [1, 0.5, 1]);
    const tp = group(rk, [0, 7, 0]); for (let k = 0; k < 5; k++) box(tp, 2.4 - k * 0.4, 0.5, 2.4 - k * 0.4, '#3a2a22', [0, k * 0.55, 0]); box(tp, 3, 2, 3, '#8a5a3a', [0, -1, 0]);
    const tp2 = group(rk, [-2.5, 6.5, 1.5]); for (let k = 0; k < 3; k++) box(tp2, 1.6 - k * 0.4, 0.4, 1.6 - k * 0.4, '#3a2a22', [0, k * 0.45, 0]);
    const foam = []; for (let i = 0; i < 6; i++) foam.push(ball(root, 1.2, M('#f4fbff', { transparent: true, opacity: 0.7 }), [16 + Math.cos(i) * 6.5, 0, 16 + Math.sin(i) * 6.5], [1.5, 0.3, 1])); dyn.push((t) => foam.forEach((f, i) => { f.scale.y = 0.2 + Math.max(0, Math.sin(t * 1.2 + i)) * 0.5; }));
    for (const [x, z] of [[-6, -6], [-10, -10], [6, -9]]) palm(root, x, z, 1.1); people(root, [[6, -3, 0.4], [-9, -6, 1]], dyn, null); sign(root, 'TANAH LOT, BALI', [-6, 1.6, -5], 0.8, '#8a2a1a', '#ffffff', 3);
  } else if (kind === 'kawahijen') {
    // a volcanic crater with a turquoise acid lake, sulphur smoke and blue flames at night
    ground(root, noise('#9a948a', ['#8a847a', '#aaa49a', '#c9b86a'], 2400, 48), '#ffffff', 30);
    const crater = group(root, [30, 0, 2]); mesh(new THREE.CircleGeometry(16, 40), M('#5fd0c0', { roughness: 0.15, metalness: 0.1 }), crater, [0, 0.06, 0], [-Math.PI / 2, 0, 0]).castShadow = false; mesh(new THREE.TorusGeometry(17.5, 1.6, 8, 48), M('#7a746a', { roughness: 1 }), crater, [0, 0, 0], [Math.PI / 2, 0, 0], [1, 1, 0.6]);
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; cone(root, 6 + (i % 3) * 2, 10 + (i % 4) * 3, ['#6a645a', '#7a746a', '#5a544a'][i % 3], [26 + Math.cos(a) * 34, 2, 2 + Math.sin(a) * 34], 7); }
    const smoke = []; for (let i = 0; i < 10; i++) smoke.push(ball(root, 2, M('#f2efe0', { transparent: true, opacity: 0.45 }), [18, 1, -4])); dyn.push((t) => smoke.forEach((s, i) => { const u = (t * 0.08 + i / 10) % 1; s.position.set(18 + u * 6 + Math.sin(t + i) * 0.6, 1 + u * 14, -4 + u * 2); s.scale.setScalar(1 + u * 3); s.material.opacity = 0.45 * (1 - u); }));
    const flames = []; for (let i = 0; i < 5; i++) flames.push(cone(root, 0.5, 1.6, new THREE.MeshBasicMaterial({ color: '#4fb8ff', transparent: true, opacity: night ? 0.9 : 0.15 }), [14 + i * 1.2, 0.8, -6 + (i % 2)], 8)); dyn.push((t) => flames.forEach((f, i) => { f.scale.y = 0.8 + Math.sin(t * 9 + i) * 0.3; }));
    for (let i = 0; i < 6; i++) box(root, 0.9, 0.5, 0.6, '#e9c94a', [8 + i * 0.7, 0.25, -3 - (i % 2) * 0.6]);
    people(root, [[6, -3, 0.5], [-4, 3, 2]], dyn, null); sign(root, 'KAWAH IJEN', [-4, 1.6, -2], 0.8, '#3a3a40', '#ffffff', 2.8);
  } else if (kind === 'kelimutu') {
    // three crater lakes of different colours on a mountain top
    ground(root, noise('#8a7a5a', ['#7a6a4a', '#9a8a6a', '#6a8a4a'], 2400, 49), '#ffffff', 30);
    const lk = (x, z, r, c) => { const g = group(root, [x, 0, z]); mesh(new THREE.CircleGeometry(r, 40), M(c, { roughness: 0.12, metalness: 0.1 }), g, [0, 0.06, 0], [-Math.PI / 2, 0, 0]).castShadow = false; mesh(new THREE.TorusGeometry(r + 1, 0.9, 8, 40), M('#6a5e4a', { roughness: 1 }), g, [0, 0, 0], [Math.PI / 2, 0, 0], [1, 1, 0.5]); };
    lk(30, -14, 10, '#3fbfa8'); lk(36, 12, 9, '#2f6f5a'); lk(56, -2, 9, '#2a2a32');
    const deck = group(root, [6, 0, 0]); box(deck, 5, 0.25, 4, '#8b5a3c', [0, 0.12, 0]); for (let i = 0; i < 9; i++) box(deck, 0.08, 1, 0.08, '#6b4a32', [2.4, 0.6, -1.8 + i * 0.45]);
    hills(root, ['#4f6a46', '#5f7a52'], 90, 12, 24, 49); people(root, [[-4, 3, 2], [-5, -3, 1]], dyn, null); sign(root, 'DANAU KELIMUTU', [-4, 1.6, -2], 0.8, '#2f5d82', '#ffffff', 3.2);
  } else if (kind === 'suramadu') {
    // a long cable-stayed bridge over the sea with two tall pylons
    const shore = mesh(new THREE.PlaneGeometry(200, 30), M('#cfc8b8', { map: paving('#cfc8b8', '#bcb4a2'), roughness: 1 }), root, [0, 0, -10], [-Math.PI / 2, 0, 0]); shore.castShadow = false;
    water(root, '#3a86b0', [0, 60], [260, 100], dyn, -0.3);
    const br = group(root, [18, 0, 30]); br.rotation.y = 0.15; box(br, 6, 0.8, 140, '#c9ccd2', [0, 5, 0]);
    for (const z of [-25, 25]) { for (const sx of [-1, 1]) box(br, 0.8, 30, 1.2, '#e9e9ec', [sx * 3.2, 15, z]); box(br, 7.2, 1, 1.2, '#e9e9ec', [0, 28, z]); for (let k = 1; k <= 8; k++) for (const sgn of [-1, 1]) { const c = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 27, z), new THREE.Vector3(0, 5.4, z + sgn * k * 3)]); mesh(new THREE.TubeGeometry(c, 2, 0.05, 4), M('#f4f4f2'), br, [-3, 0, 0], [0, 0, 0], [1, 1, 1], false); mesh(new THREE.TubeGeometry(c, 2, 0.05, 4), M('#f4f4f2'), br, [3, 0, 0], [0, 0, 0], [1, 1, 1], false); } }
    for (let i = 0; i < 12; i++) cyl(br, 0.8, 0.8, 6, '#9aa0a8', [0, 2, -60 + i * 11], 10);
    const car1 = group(br, [1, 5.6, 0]); box(car1, 1.4, 0.8, 3, '#c0392b', [0, 0.5, 0], [0, 0, 0], { round: true }); dyn.push((t) => { car1.position.z = -60 + ((t * 8) % 120); });
    people(root, [[6, -3, 0.5], [-4, -5, 2]], dyn, null); lamp(-6, -6); sign(root, 'SURAMADU', [-6, 1.6, -4], 0.9, '#2f5d82', '#ffffff', 3);
  } else if (kind === 'keraton') {
    // a royal Javanese palace pavilion (pendopo) with a joglo roof, white sand yard and guards
    ground(root, noise('#ece4d0', ['#e2d8c0', '#f2ead8'], 2400, 50), '#ffffff', 30);
    const pd = group(root, [16, 0, 2]); box(pd, 14, 0.6, 12, '#9a958c', [0, 0.3, 0]);
    for (const x of [-5, -1.7, 1.7, 5]) for (const z of [-4, 4]) cyl(pd, 0.22, 0.22, 4.4, '#2f5a3a', [x, 2.8, z], 10);
    const roof = mesh(new THREE.ConeGeometry(10, 3.2, 4), M('#5a4a3a', { roughness: 0.9 }), pd, [0, 6.4, 0], [0, Math.PI / 4, 0], [1, 1, 0.85]); mesh(new THREE.ConeGeometry(4, 3, 4), M('#4a3a2a'), pd, [0, 8.6, 0], [0, Math.PI / 4, 0]);
    box(pd, 13, 0.3, 0.3, '#c9a24a', [0, 5, 4.1]);
    for (const z of [-6, 10]) { const gate = group(root, [6, 0, z]); box(gate, 0.8, 4, 0.8, '#f4f1ea', [-2, 2, 0]); box(gate, 0.8, 4, 0.8, '#f4f1ea', [2, 2, 0]); box(gate, 5, 1, 1, '#f4f1ea', [0, 4.4, 0]); }
    for (const z of [-2.5, 6.5]) { const gd = group(root, [9, 0, z]); cyl(gd, 0.25, 0.3, 1.2, '#1b1b1e', [0, 0.6, 0], 8); ball(gd, 0.2, '#c98e6a', [0, 1.45, 0]); box(gd, 0.42, 0.18, 0.42, '#5a3a1e', [0, 1.62, 0]); cyl(gd, 0.02, 0.02, 2, '#8b5a3c', [0.3, 1, 0], 6); }
    for (const [x, z] of [[2, -9], [2, 13], [26, -10], [26, 14]]) tree(root, x, z, 1.4, '#3f7a3a');
    people(root, [[6, -3, 0.5], [-4, 3, 2]], dyn, [0, -7, 9]); sign(root, 'KERATON', [-6, 1.8, -2], 0.9, '#5a3a1e', '#f2d9a6', 2.6);
  } else if (kind === 'honai') {
    ground(root, noise('#6f8a4a', ['#5f7a40', '#7f9a55', '#6b5a3c'], 2600, 14), '#ffffff', 30);
    const honai = (x, z, s) => { const g = group(root, [x, 0, z]); g.scale.setScalar(s); cyl(g, 2, 2, 1.8, M('#6b4a32', { map: tex(64, 32, (c, w, h) => { c.fillStyle = '#6b4a32'; c.fillRect(0, 0, w, h); c.fillStyle = '#5a3c28'; for (let i = 0; i < w; i += 4) c.fillRect(i, 0, 1, h); }, 6, 1) }), [0, 0.9, 0], 20); mesh(new THREE.SphereGeometry(2.6, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), M('#a98a4a', { roughness: 1 }), g, [0, 1.6, 0], [0, 0, 0], [1, 0.9, 1]); box(g, 0.6, 1.1, 0.1, '#2b1a10', [0, 0.55, 1.98]); };
    honai(12, 2, 1.2); honai(14, -7, 1.0); honai(20, 8, 1.1); honai(6, -10, 0.9);
    for (let i = 0; i < 20; i++) box(root, 0.1, 1.2, 0.1, '#5a3c28', [4 + i * 0.6, 0.6, 12]); box(root, 12, 0.08, 0.08, '#5a3c28', [9.7, 1.0, 12]);
    hills(root, ['#3f5a3a', '#4f6a46', '#5f7a52'], 60, 14, 40, 14); for (let i = 0; i < 6; i++) { const a = i * 1.05; cone(root, 2, 6, '#2f5d3a', [Math.cos(a) * 22, 3, Math.sin(a) * 22], 8); }
    const fire = group(root, [4, 0, 5]); const fl = cone(fire, 0.3, 0.8, new THREE.MeshBasicMaterial({ color: '#ffa23a' }), [0, 0.4, 0], 8); const L = new THREE.PointLight('#ff9a3c', 2.5, 8, 2); L.position.set(0, 0.8, 0); fire.add(L); dyn.push((t) => { fl.scale.y = 1 + Math.sin(t * 13) * 0.25; });
    people(root, [[6, -3, 0.5], [-4, 4, 2]], dyn, null);
  }
  return { CURB: -1e9, ROADW: 0, cat: null, bounds: kind === 'rumahmakan' || kind === 'miepedas' ? 4.4 : kind === 'mallindoor' ? 5.2 : 0, groundAt: () => 0, update(t) { dyn.forEach(f => f(t)); } };
}
